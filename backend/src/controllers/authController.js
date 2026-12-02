/* eslint-disable consistent-return */
require('dotenv').config();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { findByName, createUser, updatePassword, deleteUserById } = require('../models/userModel');

const MIN_PASSWORD_LENGTH = 12;

// LOGIN
const login = async (req, res) => {
  const body = req.body ?? {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!name || !password) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const [rows] = await findByName(name);
  const user = rows[0];

  if (!user || !user.password_hash) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const valid = await bcrypt.compare(password, user.password_hash);

  if (!valid) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = jwt.sign(
    { id: user.id, name: user.name, isAdmin: user.isAdmin },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
  );

  return res.json({ token });
};

// REGISTER (Admin only)
const register = async (req, res) => {
  if (!req.user.isAdmin) {
    return res.status(403).json({ error: 'Only admin can create users' });
  }
  const body = req.body ?? {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const { isAdmin } = body;

  if (!name || password.length < MIN_PASSWORD_LENGTH || typeof isAdmin !== 'boolean') {
    return res.status(400).json({ error: 'Invalid user data' });
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  await createUser(name, hashedPassword, isAdmin);

  return res.status(201).json({ message: 'User created' });
};

// CHANGE PASSWORD (Admin only)
const changePassword = async (req, res) => {
  if (!req.user.isAdmin) {
    return res.status(403).json({ error: 'Only admin can change passwords' });
  }
  const body = req.body ?? {};
  const password = typeof body.password === 'string' ? body.password : '';

  if (password.length < MIN_PASSWORD_LENGTH) {
    return res.status(400).json({ error: 'Invalid password' });
  }

  const hashed = await bcrypt.hash(password, 10);

  await updatePassword(req.params.id, hashed);

  return res.json({ message: 'Password updated' });
};

// DELETE USER (Admin only)
const deleteUser = async (req, res) => {
  const userId = req.params.id;
  await deleteUserById(userId);
  return res.json({ message: 'User deleted' });
};

module.exports = {
  login,
  register,
  changePassword,
  deleteUser,
};
