const express = require('express');
const { getDb } = require('../db/database');
const { hashPassword, verifyPassword, signToken } = require('../utils/auth');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

function setAuthCookie(res, token) {
  res.cookie('velora_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

function mergeGuestCart(db, userId, guestItems) {
  if (!Array.isArray(guestItems) || guestItems.length === 0) return;
  const getProduct = db.prepare('SELECT id, stock FROM products WHERE id = ?');
  const getCartItem = db.prepare(
    'SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ? AND variant = ?'
  );
  const insertCart = db.prepare(
    'INSERT INTO cart_items (user_id, product_id, variant, quantity) VALUES (?, ?, ?, ?)'
  );
  const updateCart = db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?');

  for (const item of guestItems) {
    const productId = Number(item.product_id || item.productId);
    const qty = Math.max(1, Math.min(99, Number(item.quantity) || 1));
    const variant = String(item.variant || '').slice(0, 60);
    if (!productId) continue;

    const product = getProduct.get(productId);
    if (!product || product.stock <= 0) continue;

    const existing = getCartItem.get(userId, productId, variant);
    if (existing) {
      const mergedQty = Math.min(product.stock, existing.quantity + qty);
      updateCart.run(mergedQty, existing.id);
    } else {
      insertCart.run(userId, productId, variant, Math.min(product.stock, qty));
    }
  }
}

router.post('/register', (req, res) => {
  try {
    const { name, email, password, phone, guestCart } = req.body || {};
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

    const passwordHash = hashPassword(String(password));
    const result = db
      .prepare('INSERT INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, ?, ?)')
      .run(String(name).trim(), cleanEmail, passwordHash, 'customer', String(phone || '').trim());

    const userId = Number(result.lastInsertRowid);
    mergeGuestCart(db, userId, guestCart);

    const user = db
      .prepare('SELECT id, name, email, role, phone, created_at FROM users WHERE id = ?')
      .get(userId);

    const token = signToken({ id: user.id, email: user.email, role: user.role });
    setAuthCookie(res, token);

    res.status(201).json({ user, token });
  } catch (err) {
    res.status(500).json({ error: 'Registration failed: ' + err.message });
  }
});

router.post('/login', (req, res) => {
  try {
    const { email, password, guestCart } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const cleanEmail = String(email).trim().toLowerCase();
    const db = getDb();
    const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);

    if (!userRow || !verifyPassword(String(password), userRow.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    mergeGuestCart(db, userRow.id, guestCart);

    const user = {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      role: userRow.role,
      phone: userRow.phone,
      created_at: userRow.created_at,
    };

    const token = signToken({ id: user.id, email: user.email, role: user.role });
    setAuthCookie(res, token);

    res.json({ user, token });
  } catch (err) {
    res.status(500).json({ error: 'Login failed: ' + err.message });
  }
});

router.post('/logout', (_req, res) => {
  res.clearCookie('velora_token', { path: '/' });
  res.json({ ok: true });
});

router.get('/me', (req, res) => {
  if (!req.user) {
    return res.json({ user: null });
  }
  const db = getDb();
  const addresses = db
    .prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC')
    .all(req.user.id);
  res.json({ user: req.user, addresses });
});

router.put('/profile', requireAuth, (req, res) => {
  const { name, phone } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Name is required.' });
  }
  const db = getDb();
  db.prepare('UPDATE users SET name = ?, phone = ? WHERE id = ?').run(
    String(name).trim(),
    String(phone || '').trim(),
    req.user.id
  );
  const updated = db
    .prepare('SELECT id, name, email, role, phone, created_at FROM users WHERE id = ?')
    .get(req.user.id);
  res.json({ user: updated });
});

router.put('/password', requireAuth, (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword || String(newPassword).length < 6) {
    return res.status(400).json({ error: 'Valid current password and new password (6+ chars) required.' });
  }
  const db = getDb();
  const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
  if (!verifyPassword(String(currentPassword), row.password_hash)) {
    return res.status(400).json({ error: 'Current password is incorrect.' });
  }
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(
    hashPassword(String(newPassword)),
    req.user.id
  );
  res.json({ ok: true, message: 'Password updated successfully.' });
});

router.post('/addresses', requireAuth, (req, res) => {
  const { label, full_name, phone, street, city, state, postal_code, country, is_default } = req.body || {};
  if (!full_name || !street || !city || !state || !postal_code) {
    return res.status(400).json({ error: 'Full name, street, city, state, and postal code are required.' });
  }
  const db = getDb();
  if (is_default) {
    db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(req.user.id);
  }
  const result = db
    .prepare(
      `INSERT INTO addresses (user_id, label, full_name, phone, street, city, state, postal_code, country, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      req.user.id,
      String(label || 'Home').trim(),
      String(full_name).trim(),
      String(phone || '').trim(),
      String(street).trim(),
      String(city).trim(),
      String(state).trim(),
      String(postal_code).trim(),
      String(country || 'United States').trim(),
      is_default ? 1 : 0
    );

  const address = db.prepare('SELECT * FROM addresses WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({ address });
});

router.delete('/addresses/:id', requireAuth, (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM addresses WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user.id);
  res.json({ ok: true });
});

module.exports = router;
