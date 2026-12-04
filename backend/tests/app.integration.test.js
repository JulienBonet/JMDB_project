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
