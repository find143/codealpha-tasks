const express = require('express');
const { getDb } = require('../db/database');
const { requireAuth } = require('../middleware/auth');
const { hydrateProduct } = require('./products');

const router = express.Router();

function getWishlistItems(db, userId) {
  const rows = db
    .prepare(
      `SELECT p.* FROM wishlist_items w
       JOIN products p ON p.id = w.product_id
       WHERE w.user_id = ?
       ORDER BY w.created_at DESC, w.id DESC`
    )
    .all(userId);
  return rows.map(hydrateProduct);
}

router.get('/', requireAuth, (req, res) => {
  const db = getDb();
  res.json({ items: getWishlistItems(db, req.user.id) });
});

router.post('/toggle', requireAuth, (req, res) => {
  const productId = Number(req.body?.productId);
  if (!productId) {
    return res.status(400).json({ error: 'Valid productId is required.' });
  }
  const db = getDb();
  const product = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
  if (!product) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const existing = db
    .prepare('SELECT id FROM wishlist_items WHERE user_id = ? AND product_id = ?')
    .get(req.user.id, productId);

  let saved;
  if (existing) {
    db.prepare('DELETE FROM wishlist_items WHERE id = ?').run(existing.id);
    saved = false;
  } else {
    db.prepare('INSERT INTO wishlist_items (user_id, product_id) VALUES (?, ?)').run(
      req.user.id,
      productId
    );
    saved = true;
  }

  res.json({ saved, items: getWishlistItems(db, req.user.id) });
});

module.exports = router;
