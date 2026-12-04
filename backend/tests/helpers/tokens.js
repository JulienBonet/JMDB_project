const jwt = require('jsonwebtoken');

const TEST_SECRET = 'test-secret';

const userToken = () =>
  jwt.sign({ id: 2, name: 'Test User', isAdmin: 0 }, TEST_SECRET, { expiresIn: '8h' });

const adminToken = () =>
  jwt.sign({ id: 1, name: 'Test Admin', isAdmin: 1 }, TEST_SECRET, { expiresIn: '8h' });

const expiredToken = () =>
  jwt.sign({ id: 2, name: 'Test User', isAdmin: 0 }, TEST_SECRET, { expiresIn: -1 });

const forgedToken = () =>
  jwt.sign({ id: 2, name: 'Test User', isAdmin: 0 }, 'different-test-secret');

module.exports = {
  TEST_SECRET,
  userToken,
  adminToken,
  expiredToken,
  forgedToken,
};
