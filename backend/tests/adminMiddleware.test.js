const express = require('express');
const request = require('supertest');
const adminOnly = require('../src/middlewares/adminMiddleware');

const app = express();

// Simulation d'un utilisateur authentifié pour les tests.
app.use((req, res, next) => {
  const isAdmin = req.headers['x-test-admin'] === 'true';

  if (req.headers['x-test-user'] === 'true') {
    req.user = { id: 1, isAdmin };
  }

  next();
});

app.get('/admin', adminOnly, (req, res) => {
  res.status(200).json({ message: 'Access granted' });
});

describe('adminOnly middleware', () => {
  it('should return 403 when no user is defined', async () => {
    const response = await request(app).get('/admin');

    expect(response.status).toBe(403);
    expect(response.body.error).toBe('Admin access only');
  });

  it('should return 403 when the user is not an admin', async () => {
    const response = await request(app).get('/admin').set('x-test-user', 'true');

    expect(response.status).toBe(403);
    expect(response.body.error).toBe('Admin access only');
  });

  it('should allow access when the user is an admin', async () => {
    const response = await request(app)
      .get('/admin')
      .set('x-test-user', 'true')
      .set('x-test-admin', 'true');

    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Access granted');
  });
});
