const path = require('node:path');
const express = require('express');
const { initDatabase } = require('./db/database');
const { seedIfEmpty } = require('./db/seed');
const { attachUser } = require('./middleware/auth');

const authRoutes = require('./routes/auth');
const { router: productRoutes } = require('./routes/products');
const { router: cartRoutes } = require('./routes/cart');
const wishlistRoutes = require('./routes/wishlist');
const { router: orderRoutes } = require('./routes/orders');
const adminRoutes = require('./routes/admin');
const newsletterRoutes = require('./routes/newsletter');

function createApp(options = {}) {
  initDatabase(options.dbPath);
  if (options.seed !== false) {
    seedIfEmpty();
  }

  const app = express();
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(attachUser);

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'velora-ecommerce', timestamp: new Date().toISOString() });
  });

  // API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/cart', cartRoutes);
  app.use('/api/wishlist', wishlistRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/newsletter', newsletterRoutes);

  // Static frontend assets
  const publicDir = path.resolve(__dirname, '..', 'public');
  app.use(express.static(publicDir));

  // Clean multi-route SPA fallback for direct URL navigation
  const pageRoutes = [
    '/',
    '/shop',
    '/product/:id',
    '/cart',
    '/checkout',
    '/orders',
    '/wishlist',
    '/account',
    '/admin',
  ];

  app.get(pageRoutes, (_req, res) => {
    res.sendFile(path.join(publicDir, 'index.html'));
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  return app;
}

if (require.main === module) {
  const PORT = Number(process.env.PORT) || 3000;
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`VELORA E-Commerce server running at http://localhost:${PORT}`);
  });
}

module.exports = { createApp };
