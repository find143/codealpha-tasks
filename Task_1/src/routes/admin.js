const express = require('express');
const { getDb } = require('../db/database');
const { requireAdmin } = require('../middleware/auth');
const { hydrateProduct } = require('./products');
const { hydrateOrder } = require('./orders');

const router = express.Router();

router.use(requireAdmin);

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
}

router.get('/stats', (_req, res) => {
  const db = getDb();

  const totals = db
    .prepare(
      `SELECT
         COALESCE(SUM(CASE WHEN status != 'Cancelled' THEN total ELSE 0 END), 0) as revenue,
         COUNT(*) as total_orders,
         SUM(CASE WHEN status = 'Confirmed' OR status = 'Packed' THEN 1 ELSE 0 END) as pending_orders
       FROM orders`
    )
    .get();

  const customers = db
    .prepare("SELECT COUNT(*) as total_customers FROM users WHERE role = 'customer'")
    .get();

  const products = db
    .prepare(
      `SELECT
         COUNT(*) as total_products,
         SUM(CASE WHEN stock <= 5 THEN 1 ELSE 0 END) as low_stock_count
       FROM products`
    )
    .get();

  const categoryBreakdown = db
    .prepare(
      `SELECT p.category,
         COALESCE(SUM(oi.unit_price * oi.quantity), 0) as revenue,
         COALESCE(SUM(oi.quantity), 0) as units_sold
       FROM products p
       LEFT JOIN order_items oi ON oi.product_id = p.id
       LEFT JOIN orders o ON o.id = oi.order_id AND o.status != 'Cancelled'
       GROUP BY p.category
       ORDER BY revenue DESC`
    )
    .all();

  const lowStockProducts = db
    .prepare('SELECT id, name, sku, stock, price, category FROM products WHERE stock <= 8 ORDER BY stock ASC LIMIT 6')
    .all();

  res.json({
    kpis: {
      revenue: Math.round((totals.revenue || 0) * 100) / 100,
      total_orders: totals.total_orders || 0,
      pending_orders: totals.pending_orders || 0,
      total_customers: customers.total_customers || 0,
      total_products: products.total_products || 0,
      low_stock_count: products.low_stock_count || 0,
    },
    categoryBreakdown,
    lowStockProducts,
  });
});

router.get('/orders', (_req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT o.*, u.name as customer_name, u.email as customer_email
       FROM orders o
       JOIN users u ON u.id = o.user_id
       ORDER BY o.created_at DESC, o.id DESC`
    )
    .all();

  res.json({ orders: rows.map((r) => hydrateOrder(db, r)) });
});

router.patch('/orders/:id', (req, res) => {
  const orderId = Number(req.params.id);
  const { status } = req.body || {};
  const allowed = ['Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: `Status must be one of: ${allowed.join(', ')}` });
  }

  const db = getDb();
  const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  if (!existing) {
    return res.status(404).json({ error: 'Order not found.' });
  }

  if (status === 'Cancelled' && existing.status !== 'Cancelled') {
    const items = db.prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ?').all(orderId);
    const restore = db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?');
    for (const item of items) {
      restore.run(item.quantity, item.product_id);
    }
  }

  db.prepare('UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(
    status,
    orderId
  );
  const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  res.json({ order: hydrateOrder(db, updated) });
});

router.post('/products', (req, res) => {
  const {
    name,
    subtitle = '',
    description,
    category,
    brand = 'VELORA Studio',
    price,
    compare_at_price = null,
    stock = 10,
    sku,
    image_url,
    badge = 'New',
    featured = false,
    variants = [],
    specs = {},
  } = req.body || {};

  if (!name || !description || !category || price === undefined || !image_url) {
    return res.status(400).json({
      error: 'Name, description, category, price, and image_url are required.',
    });
  }

  const db = getDb();
  const baseSlug = slugify(name) || `product-${Date.now()}`;
  const existingSlug = db.prepare('SELECT id FROM products WHERE slug = ?').get(baseSlug);
  const finalSlug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
  const finalSku = String(sku || `VLR-${Date.now().toString().slice(-6)}`).trim().toUpperCase();

  try {
    const result = db
      .prepare(
        `INSERT INTO products
         (slug, name, subtitle, description, category, brand, price, compare_at_price, stock, sku,
          image_url, gallery, variants, specs, badge, featured)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        finalSlug,
        String(name).trim(),
        String(subtitle).trim(),
        String(description).trim(),
        String(category).trim(),
        String(brand).trim(),
        Number(price),
        compare_at_price ? Number(compare_at_price) : null,
        Math.max(0, Number(stock) || 0),
        finalSku,
        String(image_url).trim(),
        JSON.stringify([String(image_url).trim()]),
        JSON.stringify(Array.isArray(variants) ? variants : []),
        JSON.stringify(typeof specs === 'object' && specs !== null ? specs : {}),
        String(badge || ''),
        featured ? 1 : 0
      );

    const created = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(result.lastInsertRowid));
    res.status(201).json({ product: hydrateProduct(created) });
  } catch (err) {
    res.status(400).json({ error: 'Could not create product: ' + err.message });
  }
});

router.put('/products/:id', (req, res) => {
  const productId = Number(req.params.id);
  const db = getDb();
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
  if (!existing) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const {
    name = existing.name,
    subtitle = existing.subtitle,
    description = existing.description,
    category = existing.category,
    brand = existing.brand,
    price = existing.price,
    compare_at_price = existing.compare_at_price,
    stock = existing.stock,
    image_url = existing.image_url,
    badge = existing.badge,
    featured = Boolean(existing.featured),
  } = req.body || {};

  db.prepare(
    `UPDATE products SET
       name = ?, subtitle = ?, description = ?, category = ?, brand = ?,
       price = ?, compare_at_price = ?, stock = ?, image_url = ?, badge = ?, featured = ?
     WHERE id = ?`
  ).run(
    String(name).trim(),
    String(subtitle).trim(),
    String(description).trim(),
    String(category).trim(),
    String(brand).trim(),
    Number(price),
    compare_at_price ? Number(compare_at_price) : null,
    Math.max(0, Number(stock)),
    String(image_url).trim(),
    String(badge || ''),
    featured ? 1 : 0,
    productId
  );

  const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
  res.json({ product: hydrateProduct(updated) });
});

router.delete('/products/:id', (req, res) => {
  const productId = Number(req.params.id);
  const db = getDb();
  const hasOrders = db
    .prepare('SELECT 1 FROM order_items WHERE product_id = ? LIMIT 1')
    .get(productId);

  if (hasOrders) {
    // Soft-archive by setting stock to 0 and badge to Archived so historical order items remain valid
    db.prepare("UPDATE products SET stock = 0, featured = 0, badge = 'Discontinued' WHERE id = ?").run(
      productId
    );
    return res.json({ ok: true, archived: true });
  }

  db.prepare('DELETE FROM products WHERE id = ?').run(productId);
  res.json({ ok: true, deleted: true });
});

router.get('/coupons', (_req, res) => {
  const db = getDb();
  const coupons = db.prepare('SELECT * FROM coupons ORDER BY id DESC').all();
  res.json({ coupons });
});

router.post('/coupons', (req, res) => {
  const { code, type = 'percent', value, min_order = 0, description = '' } = req.body || {};
  if (!code || value === undefined) {
    return res.status(400).json({ error: 'Code and discount value are required.' });
  }
  const db = getDb();
  try {
    const result = db
      .prepare(
        'INSERT INTO coupons (code, type, value, min_order, description, active) VALUES (?, ?, ?, ?, ?, 1)'
      )
      .run(
        String(code).trim().toUpperCase(),
        type,
        Number(value),
        Number(min_order) || 0,
        String(description).trim()
      );
    const coupon = db.prepare('SELECT * FROM coupons WHERE id = ?').get(Number(result.lastInsertRowid));
    res.status(201).json({ coupon });
  } catch (err) {
    res.status(400).json({ error: 'Coupon creation failed: ' + err.message });
  }
});

module.exports = router;
