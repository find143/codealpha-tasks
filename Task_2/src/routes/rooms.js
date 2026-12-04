const express = require('express');
const crypto = require('node:crypto');
const { getDb } = require('../db/database');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

function generateRoomCode() {
  const part1 = crypto.randomBytes(2).toString('hex').toUpperCase();
  const part2 = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `ORB-${part1}-${part2}`;
}

router.get('/', requireAuth, (req, res) => {
  const db = getDb();
  const rooms = db
    .prepare(
      `SELECT r.*, u.name as host_name
       FROM rooms r
       LEFT JOIN users u ON u.id = r.host_id
       ORDER BY r.last_active_at DESC, r.id DESC
       LIMIT 20`
    )
    .all();

  const liveStats = req.app.locals.getRoomLiveStats ? req.app.locals.getRoomLiveStats() : {};
  const enriched = rooms.map((r) => ({
    ...r,
    is_locked: Boolean(r.is_locked),
    e2ee_enabled: Boolean(r.e2ee_enabled),
    active_participants: liveStats[r.code] || 0,
  }));

  res.json({ rooms: enriched });
});

router.post('/', requireAuth, (req, res) => {
  const { title = 'Team Collaboration Room', e2ee_enabled = true, customCode } = req.body || {};
  const db = getDb();

  let code = customCode
    ? String(customCode)
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9-]/g, '')
        .slice(0, 24)
    : generateRoomCode();

  if (!code || code.length < 4) {
    code = generateRoomCode();
  }

  const existing = db.prepare('SELECT id FROM rooms WHERE code = ?').get(code);
  if (existing) {
    code = generateRoomCode();
  }

  const result = db
    .prepare('INSERT INTO rooms (code, title, host_id, is_locked, e2ee_enabled) VALUES (?, ?, ?, 0, ?)')
    .run(code, String(title).trim().slice(0, 100), req.user.id, e2ee_enabled ? 1 : 0);

  const room = db.prepare('SELECT * FROM rooms WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({
    room: {
      ...room,
      is_locked: Boolean(room.is_locked),
      e2ee_enabled: Boolean(room.e2ee_enabled),
      active_participants: 0,
    },
  });
});

router.get('/:code', requireAuth, (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const db = getDb();
  let room = db
    .prepare(
      `SELECT r.*, u.name as host_name
       FROM rooms r
       LEFT JOIN users u ON u.id = r.host_id
       WHERE r.code = ?`
    )
    .get(code);

  if (!room) {
    // Allow joining valid ad-hoc room codes by creating it automatically
    if (!/^[A-Z0-9-]{4,24}$/.test(code)) {
      return res.status(400).json({ error: 'Invalid room code format.' });
    }
    const resIns = db
      .prepare('INSERT INTO rooms (code, title, host_id, is_locked, e2ee_enabled) VALUES (?, ?, ?, 0, 1)')
      .run(code, `Room ${code}`, req.user.id);
    room = db.prepare('SELECT * FROM rooms WHERE id = ?').get(Number(resIns.lastInsertRowid));
  }

  const liveStats = req.app.locals.getRoomLiveStats ? req.app.locals.getRoomLiveStats() : {};
  res.json({
    room: {
      ...room,
      is_locked: Boolean(room.is_locked),
      e2ee_enabled: Boolean(room.e2ee_enabled),
      active_participants: liveStats[room.code] || 0,
    },
  });
});

module.exports = router;
