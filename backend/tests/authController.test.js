const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../src/models/userModel', () => ({
  findByName: jest.fn(),
  createUser: jest.fn(),
  updatePassword: jest.fn(),
  deleteUserById: jest.fn(),
}));

jest.mock('bcrypt', () => ({
  compare: jest.fn(),
  hash: jest.fn(),
}));

const { findByName, createUser, updatePassword } = require('../src/models/userModel');
const bcrypt = require('bcrypt');
const authController = require('../src/controllers/authController');

const app = express();
app.use(express.json());
app.post('/login', authController.login);
app.post(
  '/user',
  (req, res, next) => {
    req.user = { id: 1, isAdmin: req.headers['x-test-admin'] === 'true' };
    next();
  },
  authController.register
);

app.put(
  '/user/:id/password',
  (req, res, next) => {
    req.user = { id: 1, isAdmin: req.headers['x-test-admin'] === 'true' };
    next();
  },
  authController.changePassword
);

// REGISTER
describe('authController - register', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should reject registration from a non-admin user', async () => {
    const response = await request(app).post('/user').send({
      name: 'New User',
      password: 'secure-password-123',
      isAdmin: false,
    });

    expect(response.status).toBe(403);
    expect(response.body.error).toBe('Only admin can create users');
  });

  it('should reject a password shorter than 12 characters', async () => {
    const response = await request(app).post('/user').set('x-test-admin', 'true').send({
      name: 'New User',
      password: 'short',
      isAdmin: false,
    });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Invalid user data');
    expect(bcrypt.hash).not.toHaveBeenCalled();
  });

  it('should reject an empty username', async () => {
    const response = await request(app).post('/user').set('x-test-admin', 'true').send({
      name: '   ',
      password: 'secure-password-123',
      isAdmin: false,
    });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Invalid user data');
    expect(bcrypt.hash).not.toHaveBeenCalled();
    expect(createUser).not.toHaveBeenCalled();
  });

  it.each([1, 0, 'true', 'false', null])('should reject isAdmin value: %p', async (isAdmin) => {
    const response = await request(app).post('/user').set('x-test-admin', 'true').send({
      name: 'New User',
      password: 'secure-password-123',
      isAdmin,
    });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Invalid user data');
    expect(bcrypt.hash).not.toHaveBeenCalled();
    expect(createUser).not.toHaveBeenCalled();
  });

  it('should reject a missing isAdmin value', async () => {
    const response = await request(app).post('/user').set('x-test-admin', 'true').send({
      name: 'New User',
      password: 'secure-password-123',
    });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Invalid user data');
    expect(bcrypt.hash).not.toHaveBeenCalled();
    expect(createUser).not.toHaveBeenCalled();
  });

  it('should create a user when data is valid', async () => {
    bcrypt.hash.mockResolvedValue('hashed-new-password');

    const response = await request(app).post('/user').set('x-test-admin', 'true').send({
      name: '  New User  ',
      password: 'secure-password-123',
      isAdmin: false,
    });

    expect(response.status).toBe(201);
    expect(response.body.message).toBe('User created');

    expect(bcrypt.hash).toHaveBeenCalledWith('secure-password-123', 10);

    expect(createUser).toHaveBeenCalledWith('New User', 'hashed-new-password', false);
  });

  it('should create an admin user when isAdmin is true', async () => {
    bcrypt.hash.mockResolvedValue('hashed-admin-password');

    const response = await request(app).post('/user').set('x-test-admin', 'true').send({
      name: 'New Admin',
      password: 'secure-password-123',
      isAdmin: true,
    });

    expect(response.status).toBe(201);
    expect(createUser).toHaveBeenCalledWith('New Admin', 'hashed-admin-password', true);
  });
});

// CHANGE PASSWORD
describe('authController - changePassword', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should reject a password change from a non-admin user', async () => {
    const response = await request(app)
      .put('/user/2/password')
      .send({ password: 'secure-password-123' });

    expect(response.status).toBe(403);
    expect(response.body.error).toBe('Only admin can change passwords');
    expect(bcrypt.hash).not.toHaveBeenCalled();
  });

  it('should reject a password shorter than 12 characters', async () => {
    const response = await request(app)
      .put('/user/2/password')
      .set('x-test-admin', 'true')
      .send({ password: 'short' });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Invalid password');
    expect(bcrypt.hash).not.toHaveBeenCalled();
  });

  it('should update the password when data is valid', async () => {
    bcrypt.hash.mockResolvedValue('hashed-new-password');

    const response = await request(app)
      .put('/user/2/password')
      .set('x-test-admin', 'true')
      .send({ password: 'secure-password-123' });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Password updated');

    expect(bcrypt.hash).toHaveBeenCalledWith('secure-password-123', 10);

    expect(updatePassword).toHaveBeenCalledWith('2', 'hashed-new-password');
  });
});

// LOGIN
describe('authController - login', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should reject missing credentials', async () => {
    const response = await request(app).post('/login').send({});

    expect(response.status).toBe(401);
    expect(response.body.error).toBe('Invalid credentials');
    expect(findByName).not.toHaveBeenCalled();
  });

  it('should reject an unknown user', async () => {
    findByName.mockResolvedValue([[], []]);

    const response = await request(app)
      .post('/login')
      .send({ name: 'Unknown', password: 'some-password' });

    expect(response.status).toBe(401);
    expect(response.body.error).toBe('Invalid credentials');
    expect(findByName).toHaveBeenCalledWith('Unknown');
    expect(bcrypt.compare).not.toHaveBeenCalled();
  });

  it('should reject an incorrect password', async () => {
    findByName.mockResolvedValue([
      [
        {
          id: 2,
          name: 'Test User',
          password_hash: 'hashed-password',
          isAdmin: 0,
        },
      ],
      [],
    ]);

    bcrypt.compare.mockResolvedValue(false);

    const response = await request(app)
      .post('/login')
      .send({ name: 'Test User', password: 'wrong-password' });

    expect(response.status).toBe(401);
    expect(response.body.error).toBe('Invalid credentials');
    expect(bcrypt.compare).toHaveBeenCalledWith('wrong-password', 'hashed-password');
  });

  it('should return a JWT when credentials are valid', async () => {
    process.env.JWT_SECRET = 'test-secret';

    findByName.mockResolvedValue([
      [
        {
          id: 2,
          name: 'Test User',
          password_hash: 'hashed-password',
          isAdmin: 0,
        },
      ],
      [],
    ]);

    bcrypt.compare.mockResolvedValue(true);

    const response = await request(app)
      .post('/login')
      .send({ name: 'Test User', password: 'correct-password' });

    expect(response.status).toBe(200);
    expect(response.body.token).toBeDefined();

    const decoded = jwt.verify(response.body.token, 'test-secret');

    expect(decoded.id).toBe(2);
    expect(decoded.name).toBe('Test User');
    expect(decoded.isAdmin).toBe(0);
    expect(decoded.exp - decoded.iat).toBe(8 * 60 * 60);

    expect(response.body.password_hash).toBeUndefined();
  });

  it('should trim the username before searching', async () => {
    findByName.mockResolvedValue([[], []]);

    await request(app).post('/login').send({ name: '  Unknown  ', password: 'some-password' });

    expect(findByName).toHaveBeenCalledWith('Unknown');
  });
});
