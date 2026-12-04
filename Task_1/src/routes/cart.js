const express = require('express');
const { getDb } = require('../db/database');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

function computeCouponDiscount(coupon, subtotal, shippingCost) {
  if (!coupon || !coupon.active) return { discount: 0, freeShipping: false };
  if (subtotal < coupon.min_order) return { discount: 0, freeShipping: false };

  if (coupon.type === 'percent') {
    return {
      discount: Math.round(subtotal * (coupon.value / 100) * 100) / 100,
      freeShipping: false,
    };
  }
  if (coupon.type === 'fixed') {
    return {
      discount: Math.min(subtotal, Math.round(coupon.value * 100) / 100),
      freeShipping: false,
    };
  }
  if (coupon.type === 'shipping') {
    return {
      discount: 0,
      freeShipping: true,
      shippingSavings: shippingCost,
    };
  }
  return { discount: 0, freeShipping: false };
}

function getCartSnapshot(db, userId) {
  const items = db
    .prepare(
      `SELECT
         c.id,
         c.product_id,
         c.variant,
         c.quantity,
         p.name,
         p.slug,
         p.price,
         p.compare_at_price,
         p.image_url,
         p.stock,
         p.category,
         p.brand
       FROM cart_items c
       JOIN products p ON p.id = c.product_id
       WHERE c.user_id = ?
       ORDER BY c.created_at DESC, c.id DESC`
    )
    .all(userId);

  const subtotal =
    Math.round(items.reduce((sum, item) => sum + item.price * item.quantity, 0) * 100) / 100;
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return { items, subtotal, itemCount };
}

router.get('/', requireAuth, (req, res) => {
  const db = getDb();
  res.json(getCartSnapshot(db, req.user.id));
});

router.post('/items', requireAuth, (req, res) => {
  const { productId, quantity = 1, variant = '' } = req.body || {};
  const pid = Number(productId);
  const qty = Math.max(1, Math.min(99, Number(quantity) || 1));
  const cleanVariant = String(variant || '').trim().slice(0, 60);

  if (!pid) {
    return res.status(400).json({ error: 'Valid productId is required.' });
  }

  const db = getDb();
  const product = db.prepare('SELECT id, name, stock FROM products WHERE id = ?').get(pid);
  if (!product) {
    return res.status(404).json({ error: 'Product not found.' });
  }
  if (product.stock <= 0) {
    return res.status(400).json({ error: 'This product is currently out of stock.' });
  }

  const existing = db
    .prepare('SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ? AND variant = ?')
    .get(req.user.id, pid, cleanVariant);

  if (existing) {
    const nextQty = Math.min(product.stock, existing.quantity + qty);
    db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(nextQty, existing.id);
  } else {
    db.prepare(
      'INSERT INTO cart_items (user_id, product_id, variant, quantity) VALUES (?, ?, ?, ?)'
    ).run(req.user.id, pid, cleanVariant, Math.min(product.stock, qty));
  }

  res.status(201).json(getCartSnapshot(db, req.user.id));
});

router.patch('/items/:id', requireAuth, (req, res) => {
  const itemId = Number(req.params.id);
  const qty = Number(req.body?.quantity);

  const db = getDb();
  const item = db
    .prepare(
      `SELECT c.id, c.product_id, p.stock
       FROM cart_items c
       JOIN products p ON p.id = c.product_id
       WHERE c.id = ? AND c.user_id = ?`
    )
    .get(itemId, req.user.id);

  if (!item) {
    return res.status(404).json({ error: 'Cart item not found.' });
  }

  if (!Number.isFinite(qty) || qty <= 0) {
    db.prepare('DELETE FROM cart_items WHERE id = ?').run(itemId);
    return res.json(getCartSnapshot(db, req.user.id));
  }

  const clampedQty = Math.min(item.stock, Math.max(1, Math.round(qty)));
  db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(clampedQty, itemId);

  res.json(getCartSnapshot(db, req.user.id));
});

router.delete('/items/:id', requireAuth, (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM cart_items WHERE id = ? AND user_id = ?').run(
    Number(req.params.id),
    req.user.id
  );
  res.json(getCartSnapshot(db, req.user.id));
});

router.delete('/', requireAuth, (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user.id);
  res.json(getCartSnapshot(db, req.user.id));
});

router.post('/coupon', (req, res) => {
  const { code, subtotal = 0, shippingCost = 0 } = req.body || {};
  const cleanCode = String(code || '').trim().toUpperCase();
  if (!cleanCode) {
    return res.status(400).json({ error: 'Please enter a promo code.' });
  }

  const db = getDb();
  const coupon = db.prepare('SELECT * FROM coupons WHERE code = ? AND active = 1').get(cleanCode);
  if (!coupon) {
    return res.status(404).json({ error: 'Invalid or expired promo code.' });
  }
  const numericSubtotal = Number(subtotal) || 0;
  if (numericSubtotal < coupon.min_order) {
    return res.status(400).json({
      error: `Code ${coupon.code} requires a minimum order of $${coupon.min_order.toFixed(2)}.`,
    });
  }

  const calc = computeCouponDiscount(coupon, numericSubtotal, Number(shippingCost) || 0);
  res.json({
    coupon: {
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      description: coupon.description,
      min_order: coupon.min_order,
    },
    ...calc,
  });
});

module.exports = { router, computeCouponDiscount, getCartSnapshot };
