const express = require('express');
const { getDb } = require('../db/database');
const { hashPassword, verifyPassword, signToken } = require('../utils/auth');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
const COLORS = ['#6366F1', '#10B981', '#F59E0B', '#EC4899', '#06B6D4', '#8B5CF6'];

function setAuthCookie(res, token) {
  res.cookie('strata_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

router.post('/register', (req, res) => {
  const { name, email, password, job_title = 'Product Builder' } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }
  const cleanEmail = String(email).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const color = COLORS[Math.floor(Math.random() * COLORS.length)];
  const result = db
    .prepare(
      'INSERT INTO users (name, email, password_hash, avatar_color, job_title) VALUES (?, ?, ?, ?, ?)'
    )
    .run(
      String(name).trim().slice(0, 60),
      cleanEmail,
      hashPassword(String(password)),
      color,
      String(job_title || 'Product Builder').trim().slice(0, 60)
    );

  const user = db
    .prepare('SELECT id, name, email, avatar_color, job_title, created_at FROM users WHERE id = ?')
    .get(Number(result.lastInsertRowid));

  const token = signToken({ id: user.id, email: user.email });
  setAuthCookie(res, token);
  res.status(201).json({ user, token });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const cleanEmail = String(email).trim().toLowerCase();
  const db = getDb();
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);
  if (!row || !verifyPassword(String(password), row.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const user = {
    id: row.id,
    name: row.name,
    email: row.email,
    avatar_color: row.avatar_color,
    job_title: row.job_title,
    created_at: row.created_at,
  };
  const token = signToken({ id: user.id, email: user.email });
  setAuthCookie(res, token);
  res.json({ user, token });
});

router.post('/logout', (_req, res) => {
  res.clearCookie('strata_token', { path: '/' });
  res.json({ ok: true });
});

router.get('/me', (req, res) => {
  res.json({ user: req.user || null });
});

router.get('/users', requireAuth, (_req, res) => {
  const db = getDb();
  const users = db
    .prepare('SELECT id, name, email, avatar_color, job_title FROM users ORDER BY name ASC')
    .all();
  res.json({ users });
});

module.exports = router;
