const express = require('express');
const request = require('supertest');
const healthRouter = require('../src/routes/healthRoute');

const app = express();

app.use(healthRouter);

describe('GET /health', () => {
  it('should return 200 and a valid health status', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
    expect(response.body.timestamp).toBeDefined();
    expect(new Date(response.body.timestamp).toISOString()).toBe(response.body.timestamp);
  });
});
