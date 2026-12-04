jest.mock('../database/client', () => require('./helpers/mockDb')());

const request = require('supertest');
const { TEST_SECRET, userToken, adminToken } = require('./helpers/tokens');

process.env.JWT_SECRET = TEST_SECRET;

const app = require('../src/app');
const db = require('../database/client');

const ADMIN_ROUTES = [
  ['get', '/api/user/sorted_id'],
  ['post', '/api/purge'],
  ['get', '/api/tmdb/search'],
  ['get', '/api/admin/stats'],
  ['post', '/api/auth/user'],
  ['delete', '/api/director/1'],
  ['put', '/api/movie/1'],
];

const USER_ROUTES = [
  ['get', '/api/movies'],
  ['get', '/api/favorites'],
];

describe.each(ADMIN_ROUTES)('route admin %s %s', (method, url) => {
  it('should return 401 without a token', async () => {
    const response = await request(app)[method](url);

    expect(response.status).toBe(401);
  });

  it('should return 403 for a non-admin user', async () => {
    const response = await request(app)[method](url).set('Authorization', `Bearer ${userToken()}`);

    expect(response.status).toBe(403);
  });
});

describe.each(USER_ROUTES)('route utilisateur %s %s', (method, url) => {
  it('should return 401 without a token', async () => {
    const response = await request(app)[method](url);

    expect(response.status).toBe(401);
  });

  // Non-régression : un garde admin mal placé bloquait les favoris (403).
  it('should be accessible to a non-admin user', async () => {
    const response = await request(app)[method](url).set('Authorization', `Bearer ${userToken()}`);

    expect(response.status).toBe(200);
  });
});

describe('GET /api/user/sorted_id', () => {
  it('should never select password_hash', async () => {
    db.query.mockClear();

    const response = await request(app)
      .get('/api/user/sorted_id')
      .set('Authorization', `Bearer ${adminToken()}`);

    expect(response.status).toBe(200);
    expect(db.query).toHaveBeenCalled();

    const [sql] = db.query.mock.calls[0];

    expect(sql).not.toMatch(/password_hash|SELECT \*/i);
  });
});

describe('GET /api/movies - Xadulte filter', () => {
  it('should exclude X-only movies for non-admin users', async () => {
    db.query.mockClear();

    const response = await request(app)
      .get('/api/movies')
      .set('Authorization', `Bearer ${userToken()}`);

    expect(response.status).toBe(200);
    expect(db.query).toHaveBeenCalled();

    const [sql] = db.query.mock.calls[0];

    expect(sql).toMatch(/NOT IN/i);
    expect(sql).toMatch(/GROUP BY mg\.movieId/i);
    expect(sql).toMatch(/INNER JOIN genre g ON g\.id = mg\.genreId/i);
    expect(sql).toMatch(/MAX\(g\.name\) = 'Xadulte'/i);
  });
});

describe('GET /api/movies/:id - Xadulte filter', () => {
  it('should exclude X-only movies for non-admin users', async () => {
    db.query.mockClear();
    db.query.mockResolvedValueOnce([[{ id: 1, title: 'Test Movie' }], []]);

    const response = await request(app)
      .get('/api/movies/1')
      .set('Authorization', `Bearer ${userToken()}`);

    expect(response.status).toBe(200);
    expect(db.query).toHaveBeenCalled();

    const [sql] = db.query.mock.calls[0];

    expect(sql).toMatch(/HAVING NOT/i);
    expect(sql).toMatch(/COUNT\(DISTINCT genre\.id\) = 1/i);
    expect(sql).toMatch(/MAX\(genre\.name\) = 'Xadulte'/i);
  });
});

it('should return a generic 500 error when the database query fails', async () => {
  const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

  try {
    db.query.mockRejectedValueOnce(new Error('Sensitive SQL error'));

    const response = await request(app)
      .get('/api/user/sorted_id')
      .set('Authorization', `Bearer ${adminToken()}`);

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: 'Internal server error',
    });
    expect(JSON.stringify(response.body)).not.toContain('Sensitive SQL error');
  } finally {
    consoleErrorSpy.mockRestore();
  }
});

describe('POST /api/auth/login', () => {
  it('should block the sixth login attempt within the rate-limit window', async () => {
    const attempts = [];

    for (let i = 0; i < 6; i += 1) {
      attempts.push(
        request(app).post('/api/auth/login').send({
          name: '',
          password: '',
        })
      );
    }

    const responses = await Promise.all(attempts);

    responses.slice(0, 5).forEach((response) => {
      expect(response.status).toBe(401);
    });

    expect(responses[5].status).toBe(429);
    expect(responses[5].body).toEqual({
      error: 'Too many login attempts. Please try again later.',
    });
  });
});
