const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createApp } = require('../src/server');
const { closeDb } = require('../src/db/database');

describe('VELORA E-Commerce Full-Stack API Integration Tests', () => {
  let server;
  let baseUrl;

  before(async () => {
    const app = createApp({ dbPath: ':memory:', seed: true });
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    closeDb();
  });

  async function api(path, options = {}) {
    const res = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data, headers: res.headers };
  }

  it('returns health status and seeded 12-product catalog', async () => {
    const health = await api('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.status, 'ok');

    const catalog = await api('/api/products');
    assert.equal(catalog.status, 200);
    assert.equal(catalog.data.products.length, 12);
    assert.ok(catalog.data.categories.length >= 5);
  });

  it('filters and searches products accurately and fetches PDP', async () => {
    const search = await api('/api/products?q=Keyboard');
    assert.equal(search.status, 200);
    assert.equal(search.data.products.length, 1);
    assert.equal(search.data.products[0].slug, 'kinetix-75-mechanical-keyboard');

    const pdp = await api('/api/products/obsidian-anc-headphones');
    assert.equal(pdp.status, 200);
    assert.equal(pdp.data.product.sku, 'VLR-AUD-001');
    assert.ok(Array.isArray(pdp.data.reviews));
    assert.ok(pdp.data.reviews.length >= 1);
  });

  it('registers a user, merges guest cart, validates coupon, places & cancels order with stock tracking', async () => {
    const catalog = await api('/api/products');
    const headphones = catalog.data.products.find((p) => p.sku === 'VLR-AUD-001');
    const initialStock = headphones.stock;

    // Register new customer with a guest cart item
    const reg = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Maya Lin',
        email: 'maya@example.com',
        password: 'Password123',
        guestCart: [{ product_id: headphones.id, variant: 'Matte Obsidian', quantity: 2 }],
      }),
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.data.token);
    const authHeader = { Authorization: `Bearer ${reg.data.token}` };

    // Verify guest cart merged into DB
    const cart = await api('/api/cart', { headers: authHeader });
    assert.equal(cart.status, 200);
    assert.equal(cart.data.itemCount, 2);
    assert.equal(cart.data.subtotal, headphones.price * 2);

    // Validate coupon WELCOME15
    const coupon = await api('/api/cart/coupon', {
      method: 'POST',
      body: JSON.stringify({ code: 'WELCOME15', subtotal: cart.data.subtotal }),
    });
    assert.equal(coupon.status, 200);
    assert.equal(coupon.data.coupon.code, 'WELCOME15');
    assert.ok(coupon.data.discount > 0);

    // Place Order (atomic transaction)
    const orderRes = await api('/api/orders', {
      method: 'POST',
      headers: authHeader,
      body: JSON.stringify({
        shippingAddress: {
          full_name: 'Maya Lin',
          phone: '415-555-0188',
          street: '100 Market St',
          city: 'San Francisco',
          state: 'CA',
          postal_code: '94105',
        },
        shippingMethod: 'Standard',
        paymentMethod: 'Card',
        couponCode: 'WELCOME15',
      }),
    });
    assert.equal(orderRes.status, 201);
    assert.match(orderRes.data.order.order_number, /^VLR-\d{4}-/);
    assert.equal(orderRes.data.order.status, 'Confirmed');

    // Verify cart was cleared & stock decremented
    const cartAfter = await api('/api/cart', { headers: authHeader });
    assert.equal(cartAfter.data.itemCount, 0);

    const pdpAfterOrder = await api(`/api/products/${headphones.id}`);
    assert.equal(pdpAfterOrder.data.product.stock, initialStock - 2);

    // Cancel order & verify stock restored
    const cancelRes = await api(`/api/orders/${orderRes.data.order.id}/cancel`, {
      method: 'POST',
      headers: authHeader,
    });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.data.order.status, 'Cancelled');

    const pdpAfterCancel = await api(`/api/products/${headphones.id}`);
    assert.equal(pdpAfterCancel.data.product.stock, initialStock);
  });

  it('supports wishlist toggle, reviews, and enforces admin RBAC', async () => {
    const custLogin = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'alex@velora.studio', password: 'Customer123!' }),
    });
    assert.equal(custLogin.status, 200);
    const custHeaders = { Authorization: `Bearer ${custLogin.data.token}` };

    // Customer cannot access admin stats
    const forbidden = await api('/api/admin/stats', { headers: custHeaders });
    assert.equal(forbidden.status, 403);

    // Wishlist toggle
    const wish1 = await api('/api/wishlist/toggle', {
      method: 'POST',
      headers: custHeaders,
      body: JSON.stringify({ productId: 2 }),
    });
    assert.equal(wish1.status, 200);
    assert.equal(wish1.data.saved, true);

    // Admin login & product CRUD
    const adminLogin = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@velora.studio', password: 'Admin123!' }),
    });
    assert.equal(adminLogin.status, 200);
    const adminHeaders = { Authorization: `Bearer ${adminLogin.data.token}` };

    const stats = await api('/api/admin/stats', { headers: adminHeaders });
    assert.equal(stats.status, 200);
    assert.ok(stats.data.kpis.total_products >= 12);

    const createdProd = await api('/api/admin/products', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        name: 'Test Studio Tray',
        description: 'Machined brass valet tray.',
        category: 'Workspace',
        price: 75,
        stock: 10,
        image_url: '/images/prod-stand.jpg',
      }),
    });
    assert.equal(createdProd.status, 201);
    const newId = createdProd.data.product.id;

    const delProd = await api(`/api/admin/products/${newId}`, {
      method: 'DELETE',
      headers: adminHeaders,
    });
    assert.equal(delProd.status, 200);
  });

  it('handles newsletter subscription cleanly', async () => {
    const sub1 = await api('/api/newsletter', {
      method: 'POST',
      body: JSON.stringify({ email: 'studio@velora.test' }),
    });
    assert.equal(sub1.status, 201);

    const sub2 = await api('/api/newsletter', {
      method: 'POST',
      body: JSON.stringify({ email: 'studio@velora.test' }),
    });
    assert.equal(sub2.status, 200);
    assert.equal(sub2.data.alreadySubscribed, true);
  });
});
