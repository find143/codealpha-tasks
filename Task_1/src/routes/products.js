const express = require('express');
const { getDb } = require('../db/database');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

function hydrateProduct(row) {
  if (!row) return null;
  return {
    ...row,
    gallery: safeJsonParse(row.gallery, []),
    variants: safeJsonParse(row.variants, []),
    specs: safeJsonParse(row.specs, {}),
    featured: Boolean(row.featured),
  };
}

function safeJsonParse(str, fallback) {
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

router.get('/', (req, res) => {
  const db = getDb();
  const {
    q = '',
    category = '',
    minPrice,
    maxPrice,
    inStock,
    featured,
    sort = 'featured',
    limit = 50,
    offset = 0,
  } = req.query;

  const conditions = [];
  const params = [];

  if (q && String(q).trim()) {
    const term = `%${String(q).trim()}%`;
    conditions.push('(name LIKE ? OR subtitle LIKE ? OR description LIKE ? OR category LIKE ? OR brand LIKE ?)');
    params.push(term, term, term, term, term);
  }
  if (category && category !== 'All') {
    conditions.push('category = ?');
    params.push(category);
  }
  if (minPrice !== undefined && minPrice !== '') {
    conditions.push('price >= ?');
    params.push(Number(minPrice));
  }
  if (maxPrice !== undefined && maxPrice !== '') {
    conditions.push('price <= ?');
    params.push(Number(maxPrice));
  }
  if (inStock === 'true' || inStock === '1') {
    conditions.push('stock > 0');
  }
  if (featured === 'true' || featured === '1') {
    conditions.push('featured = 1');
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const sortMap = {
    featured: 'featured DESC, rating_avg DESC, id ASC',
    price_asc: 'price ASC',
    price_desc: 'price DESC',
    rating: 'rating_avg DESC, review_count DESC',
    newest: 'created_at DESC, id DESC',
  };
  const orderBy = sortMap[sort] || sortMap.featured;

  const rows = db
    .prepare(`SELECT * FROM products ${whereClause} ORDER BY ${orderBy} LIMIT ? OFFSET ?`)
    .all(...params, Number(limit) || 50, Number(offset) || 0);

  const countRow = db
    .prepare(`SELECT COUNT(*) as total FROM products ${whereClause}`)
    .get(...params);

  const categories = db
    .prepare('SELECT category, COUNT(*) as count FROM products GROUP BY category ORDER BY category ASC')
    .all();

  res.json({
    products: rows.map(hydrateProduct),
    total: countRow.total,
    categories,
  });
});

router.get('/:idOrSlug', (req, res) => {
  const db = getDb();
  const key = req.params.idOrSlug;
  const row = /^\d+$/.test(key)
    ? db.prepare('SELECT * FROM products WHERE id = ?').get(Number(key))
    : db.prepare('SELECT * FROM products WHERE slug = ?').get(key);

  if (!row) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const product = hydrateProduct(row);
  const reviews = db
    .prepare(
      `SELECT r.*, u.name as author_name
       FROM reviews r
       JOIN users u ON u.id = r.user_id
       WHERE r.product_id = ?
       ORDER BY r.created_at DESC, r.id DESC`
    )
    .all(product.id);

  const relatedRows = db
    .prepare(
      'SELECT * FROM products WHERE category = ? AND id != ? ORDER BY featured DESC, rating_avg DESC LIMIT 4'
    )
    .all(product.category, product.id);

  res.json({
    product,
    reviews,
    related: relatedRows.map(hydrateProduct),
  });
});

router.post('/:id/reviews', requireAuth, (req, res) => {
  const productId = Number(req.params.id);
  const { rating, title, comment } = req.body || {};
  const numericRating = Number(rating);

  if (!numericRating || numericRating < 1 || numericRating > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5.' });
  }
  if (!title || !String(title).trim() || !comment || !String(comment).trim()) {
    return res.status(400).json({ error: 'Review title and comment are required.' });
  }

  const db = getDb();
  const product = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
  if (!product) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const purchased = db
    .prepare(
      `SELECT 1 FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       WHERE o.user_id = ? AND oi.product_id = ? AND o.status != 'Cancelled'
       LIMIT 1`
    )
    .get(req.user.id, productId);

  const result = db
    .prepare(
      `INSERT INTO reviews (product_id, user_id, rating, title, comment, verified_purchase)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(
      productId,
      req.user.id,
      Math.round(numericRating),
      String(title).trim().slice(0, 120),
      String(comment).trim().slice(0, 1000),
      purchased ? 1 : 0
    );

  const stats = db
    .prepare('SELECT AVG(rating) as avg_rating, COUNT(*) as cnt FROM reviews WHERE product_id = ?')
    .get(productId);

  db.prepare('UPDATE products SET rating_avg = ?, review_count = ? WHERE id = ?').run(
    Math.round((stats.avg_rating || 0) * 10) / 10,
    stats.cnt,
    productId
  );

  const review = db
    .prepare(
      `SELECT r.*, u.name as author_name FROM reviews r
       JOIN users u ON u.id = r.user_id WHERE r.id = ?`
    )
    .get(Number(result.lastInsertRowid));

  res.status(201).json({
    review,
    rating_avg: Math.round((stats.avg_rating || 0) * 10) / 10,
    review_count: stats.cnt,
  });
});

module.exports = { router, hydrateProduct };
