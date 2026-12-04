const express = require('express');
const { getDb } = require('../db/database');
const { hashPassword, verifyPassword, signToken } = require('../utils/crypto');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const AVATAR_COLORS = ['#6366F1', '#EC4899', '#10B981', '#F59E0B', '#06B6D4', '#8B5CF6'];

function setAuthCookie(res, token) {
  res.cookie('orbit_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

router.post('/register', (req, res) => {
  const { name, email, password, title = 'Collaborator' } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }
  const cleanEmail = String(email).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
  const result = db
    .prepare(
      'INSERT INTO users (name, email, password_hash, avatar_color, title) VALUES (?, ?, ?, ?, ?)'
    )
    .run(
      String(name).trim().slice(0, 60),
      cleanEmail,
      hashPassword(String(password)),
      color,
      String(title || 'Collaborator').trim().slice(0, 60)
    );

  const user = db
    .prepare('SELECT id, name, email, avatar_color, title, created_at FROM users WHERE id = ?')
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
    title: row.title,
    created_at: row.created_at,
  };

  const token = signToken({ id: user.id, email: user.email });
  setAuthCookie(res, token);
  res.json({ user, token });
});

router.post('/logout', (_req, res) => {
  res.clearCookie('orbit_token', { path: '/' });
  res.json({ ok: true });
});

router.get('/me', (req, res) => {
  res.json({ user: req.user || null });
});

router.put('/profile', requireAuth, (req, res) => {
  const { name, title, avatar_color } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Display name is required.' });
  }
  const db = getDb();
  db.prepare('UPDATE users SET name = ?, title = ?, avatar_color = ? WHERE id = ?').run(
    String(name).trim().slice(0, 60),
    String(title || req.user.title).trim().slice(0, 60),
    String(avatar_color || req.user.avatar_color).slice(0, 20),
    req.user.id
  );
  const user = db
    .prepare('SELECT id, name, email, avatar_color, title, created_at FROM users WHERE id = ?')
    .get(req.user.id);
  res.json({ user });
});

module.exports = router;
