const express = require('express');
const crypto = require('node:crypto');
const { getDb } = require('../db/database');
const { requireAuth } = require('../middleware/auth');
const { computeCouponDiscount } = require('./cart');

const router = express.Router();

const SHIPPING_RATES = {
  Standard: { cost: 12, freeThreshold: 150, eta: '3–5 business days' },
  Express: { cost: 24, freeThreshold: null, eta: '1–2 business days' },
  Overnight: { cost: 39, freeThreshold: null, eta: 'Next business day' },
};

function generateOrderNumber() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `VLR-${year}-${suffix}`;
}

function hydrateOrder(db, orderRow) {
  if (!orderRow) return null;
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderRow.id);
  let shippingAddress = {};
  try {
    shippingAddress = JSON.parse(orderRow.shipping_address);
  } catch {
    shippingAddress = {};
  }
  return {
    ...orderRow,
    shipping_address: shippingAddress,
    items,
  };
}

router.get('/', requireAuth, (req, res) => {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC, id DESC')
    .all(req.user.id);

  const orders = rows.map((row) => hydrateOrder(db, row));
  res.json({ orders });
});

router.get('/:idOrNumber', requireAuth, (req, res) => {
  const db = getDb();
  const key = req.params.idOrNumber;
  const row = /^\d+$/.test(key)
    ? db.prepare('SELECT * FROM orders WHERE id = ?').get(Number(key))
    : db.prepare('SELECT * FROM orders WHERE order_number = ?').get(key);

  if (!row || (row.user_id !== req.user.id && req.user.role !== 'admin')) {
    return res.status(404).json({ error: 'Order not found.' });
  }

  res.json({ order: hydrateOrder(db, row) });
});

router.post('/', requireAuth, (req, res) => {
  const {
    shippingAddress,
    shippingMethod = 'Standard',
    paymentMethod = 'Card',
    couponCode = '',
    notes = '',
    items: directItems,
    saveAddress = false,
  } = req.body || {};

  if (
    !shippingAddress ||
    !shippingAddress.full_name ||
    !shippingAddress.street ||
    !shippingAddress.city ||
    !shippingAddress.state ||
    !shippingAddress.postal_code
  ) {
    return res.status(400).json({ error: 'Complete shipping address is required.' });
  }

  const rateConfig = SHIPPING_RATES[shippingMethod] || SHIPPING_RATES.Standard;
  const normalizedShippingMethod = SHIPPING_RATES[shippingMethod] ? shippingMethod : 'Standard';
  const db = getDb();

  try {
    db.exec('BEGIN IMMEDIATE');

    // Use cart items from DB if present, or fallback to directItems if passed
    let lineSource = db
      .prepare(
        `SELECT c.product_id, c.variant, c.quantity
         FROM cart_items c WHERE c.user_id = ?`
      )
      .all(req.user.id);

    if (lineSource.length === 0 && Array.isArray(directItems) && directItems.length > 0) {
      lineSource = directItems.map((it) => ({
        product_id: Number(it.product_id || it.productId),
        variant: String(it.variant || ''),
        quantity: Math.max(1, Number(it.quantity) || 1),
      }));
    }

    if (lineSource.length === 0) {
      db.exec('ROLLBACK');
      return res.status(400).json({ error: 'Your cart is empty.' });
    }

    const validatedLines = [];
    let subtotal = 0;

    for (const line of lineSource) {
      const product = db.prepare('SELECT * FROM products WHERE id = ?').get(line.product_id);
      if (!product) {
        db.exec('ROLLBACK');
        return res.status(404).json({ error: `Product #${line.product_id} no longer exists.` });
      }
      if (product.stock < line.quantity) {
        db.exec('ROLLBACK');
        return res.status(400).json({
          error: `Insufficient stock for "${product.name}". Only ${product.stock} available.`,
        });
      }

      validatedLines.push({
        product_id: product.id,
        product_name: product.name,
        product_image: product.image_url,
        variant: String(line.variant || ''),
        unit_price: product.price,
        quantity: line.quantity,
      });

      subtotal += product.price * line.quantity;
    }

    subtotal = Math.round(subtotal * 100) / 100;

    let shippingCost =
      rateConfig.freeThreshold && subtotal >= rateConfig.freeThreshold ? 0 : rateConfig.cost;

    let discount = 0;
    let appliedCode = '';
    const cleanCode = String(couponCode || '').trim().toUpperCase();
    if (cleanCode) {
      const coupon = db.prepare('SELECT * FROM coupons WHERE code = ? AND active = 1').get(cleanCode);
      if (coupon && subtotal >= coupon.min_order) {
        const calc = computeCouponDiscount(coupon, subtotal, shippingCost);
        discount = calc.discount || 0;
        if (calc.freeShipping) shippingCost = 0;
        appliedCode = coupon.code;
        db.prepare('UPDATE coupons SET usage_count = usage_count + 1 WHERE id = ?').run(coupon.id);
      }
    }

    const taxableAmount = Math.max(0, subtotal - discount);
    const tax = Math.round(taxableAmount * 0.08 * 100) / 100;
    const total = Math.round((taxableAmount + shippingCost + tax) * 100) / 100;

    const orderNumber = generateOrderNumber();
    const addressSnapshot = {
      full_name: String(shippingAddress.full_name).trim(),
      phone: String(shippingAddress.phone || '').trim(),
      street: String(shippingAddress.street).trim(),
      city: String(shippingAddress.city).trim(),
      state: String(shippingAddress.state).trim(),
      postal_code: String(shippingAddress.postal_code).trim(),
      country: String(shippingAddress.country || 'United States').trim(),
    };

    const orderRes = db
      .prepare(
        `INSERT INTO orders
         (order_number, user_id, status, payment_method, payment_status, shipping_method,
          subtotal, discount, shipping_cost, tax, total, coupon_code, shipping_address, notes)
         VALUES (?, ?, 'Confirmed', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        orderNumber,
        req.user.id,
        String(paymentMethod).slice(0, 40),
        paymentMethod === 'Cash on Delivery' ? 'Pending on Delivery' : 'Paid',
        normalizedShippingMethod,
        subtotal,
        discount,
        shippingCost,
        tax,
        total,
        appliedCode,
        JSON.stringify(addressSnapshot),
        String(notes || '').slice(0, 500)
      );

    const orderId = Number(orderRes.lastInsertRowid);
    const insertItem = db.prepare(
      `INSERT INTO order_items (order_id, product_id, product_name, product_image, variant, unit_price, quantity)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    const decrementStock = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?');

    for (const item of validatedLines) {
      insertItem.run(
        orderId,
        item.product_id,
        item.product_name,
        item.product_image,
        item.variant,
        item.unit_price,
        item.quantity
      );
      decrementStock.run(item.quantity, item.product_id);
    }

    // Clear user's cart
    db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user.id);

    if (saveAddress) {
      const hasDefault = db
        .prepare('SELECT id FROM addresses WHERE user_id = ? AND is_default = 1')
        .get(req.user.id);
      db.prepare(
        `INSERT INTO addresses (user_id, label, full_name, phone, street, city, state, postal_code, country, is_default)
         VALUES (?, 'Saved', ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        req.user.id,
        addressSnapshot.full_name,
        addressSnapshot.phone,
        addressSnapshot.street,
        addressSnapshot.city,
        addressSnapshot.state,
        addressSnapshot.postal_code,
        addressSnapshot.country,
        hasDefault ? 0 : 1
      );
    }

    db.exec('COMMIT');

    const createdOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    res.status(201).json({ order: hydrateOrder(db, createdOrder) });
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore rollback error
    }
    res.status(500).json({ error: 'Order placement failed: ' + err.message });
  }
});

router.post('/:id/cancel', requireAuth, (req, res) => {
  const orderId = Number(req.params.id);
  const db = getDb();

  try {
    db.exec('BEGIN IMMEDIATE');
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    if (!order || (order.user_id !== req.user.id && req.user.role !== 'admin')) {
      db.exec('ROLLBACK');
      return res.status(404).json({ error: 'Order not found.' });
    }
    if (order.status === 'Cancelled') {
      db.exec('ROLLBACK');
      return res.status(400).json({ error: 'Order is already cancelled.' });
    }
    if (order.status === 'Shipped' || order.status === 'Delivered') {
      db.exec('ROLLBACK');
      return res.status(400).json({ error: `Cannot cancel an order that is already ${order.status}.` });
    }

    const items = db.prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ?').all(orderId);
    const restoreStock = db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?');
    for (const item of items) {
      restoreStock.run(item.quantity, item.product_id);
    }

    db.prepare(
      "UPDATE orders SET status = 'Cancelled', payment_status = 'Refunded', updated_at = CURRENT_TIMESTAMP WHERE id = ?"
    ).run(orderId);

    db.exec('COMMIT');
    const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    res.json({ order: hydrateOrder(db, updated) });
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore
    }
    res.status(500).json({ error: 'Failed to cancel order: ' + err.message });
  }
});

module.exports = { router, hydrateOrder };
