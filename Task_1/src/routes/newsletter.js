const express = require('express');
const { getDb } = require('../db/database');

const router = express.Router();

router.post('/', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM subscribers WHERE email = ?').get(email);
  if (existing) {
    return res.json({
      ok: true,
      alreadySubscribed: true,
      message: 'You are already on the VELORA dispatch list. Use code WELCOME15 at checkout!',
    });
  }

  db.prepare('INSERT INTO subscribers (email) VALUES (?)').run(email);
  res.status(201).json({
    ok: true,
    message: 'Welcome to VELORA! Enjoy 15% off your first order with code WELCOME15.',
  });
});

module.exports = router;
