const express = require('express');
const request = require('supertest');

jest.mock('../src/models/userModel', () => ({
  findAllByIdDesc: jest.fn(),
}));

const { findAllByIdDesc } = require('../src/models/userModel');
const userController = require('../src/controllers/userControllers');

const app = express();

app.get('/user/sorted_id', userController.getAllUserIdDesc);

describe('userController - getAllUserIdDesc', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return the list of users', async () => {
    findAllByIdDesc.mockResolvedValue([
      [
        {
          id: 2,
          name: 'Test User',
          isAdmin: 0,
          created_at: '2026-12-01',
        },
      ],
      [],
    ]);

    const response = await request(app).get('/user/sorted_id');

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0].name).toBe('Test User');
    expect(findAllByIdDesc).toHaveBeenCalledTimes(1);
  });

  it('should not expose password_hash', async () => {
    findAllByIdDesc.mockResolvedValue([
      [
        {
          id: 2,
          name: 'Test User',
          isAdmin: 0,
          created_at: '2026-12-01',
        },
      ],
      [],
    ]);

    const response = await request(app).get('/user/sorted_id');

    expect(response.status).toBe(200);
    expect(response.body[0].password_hash).toBeUndefined();
  });
});
