const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const auth = require('../src/middlewares/authMiddleware');

process.env.JWT_SECRET = 'test-secret';

const app = express();

app.get('/protected', auth, (req, res) => {
  res.status(200).json({ user: req.user });
});

describe('auth middleware', () => {
  it('should return 401 when no token is provided', async () => {
    const response = await request(app).get('/protected');

    expect(response.status).toBe(401);
    expect(response.body.error).toBe('No token');
  });

  it('should return 401 when the token has expired', async () => {
    const token = jwt.sign({ id: 1 }, process.env.JWT_SECRET, {
      expiresIn: -1,
    });

    const response = await request(app).get('/protected').set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body.error).toBe('Token expired');
  });

  it('should return 403 when the token is invalid', async () => {
    const response = await request(app)
      .get('/protected')
      .set('Authorization', 'Bearer invalid-token');

    expect(response.status).toBe(403);
    expect(response.body.error).toBe('Invalid token');
  });

  it('should allow access when the token is valid', async () => {
    const token = jwt.sign({ id: 1 }, process.env.JWT_SECRET);

    const response = await request(app).get('/protected').set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.user.id).toBe(1);
  });
});
