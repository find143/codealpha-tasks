// VELORA E-Commerce Application Controller
(() => {
  const { state } = VeloraStore;

  const appRoot = document.getElementById('appRoot');
  const modalBackdrop = document.getElementById('modalBackdrop');
  const modalContent = document.getElementById('modalContent');
  const cartDrawer = document.getElementById('cartDrawer');
  const cartBackdrop = document.getElementById('cartBackdrop');
  const mobileNavDrawer = document.getElementById('mobileNavDrawer');
  const mobileNavBackdrop = document.getElementById('mobileNavBackdrop');
  const searchInput = document.getElementById('globalSearchInput');
  const searchDropdown = document.getElementById('searchDropdown');

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function money(n) {
    return '$' + (Number(n) || 0).toFixed(2);
  }

  function starsHtml(rating) {
    const rounded = Math.round(Number(rating) || 0);
    return '★'.repeat(rounded) + '☆'.repeat(Math.max(0, 5 - rounded));
  }

  function toast(message, type = 'default') {
    const container = document.getElementById('toastContainer');
    const el = document.createElement('div');
    el.className = `toast ${type === 'error' ? 'toast-error' : type === 'success' ? 'toast-success' : ''}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 240);
    }, 3200);
  }

  function navigate(path, replace = false) {
    if (window.location.pathname + window.location.search === path) {
      renderRoute();
      return;
    }
    if (replace) {
      history.replaceState({}, '', path);
    } else {
      history.pushState({}, '', path);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    closeMobileNav();
    renderRoute();
  }

  function openModal(html) {
    modalContent.innerHTML = html;
    modalBackdrop.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    modalBackdrop.classList.add('hidden');
    modalContent.innerHTML = '';
    document.body.style.overflow = '';
  }

  function openCartDrawer() {
    renderCartDrawer();
    cartBackdrop.classList.remove('hidden');
    cartDrawer.classList.remove('hidden');
  }

  function closeCartDrawer() {
    cartBackdrop.classList.add('hidden');
    cartDrawer.classList.add('hidden');
  }

  function openMobileNav() {
    mobileNavBackdrop.classList.remove('hidden');
    mobileNavDrawer.classList.remove('hidden');
  }

  function closeMobileNav() {
    mobileNavBackdrop.classList.add('hidden');
    mobileNavDrawer.classList.add('hidden');
  }

  // Update Header & Global Badges on State Change
  function syncHeaderUI() {
    const cartBadge = document.getElementById('cartBadge');
    const wishlistBadge = document.getElementById('wishlistBadge');
    const compareBtn = document.getElementById('compareTriggerBtn');
    const compareBadge = document.getElementById('compareBadge');
    const accountLabel = document.getElementById('accountHeaderLabel');
    const adminLinks = document.querySelectorAll('.admin-only');

    cartBadge.textContent = state.cart.itemCount || 0;

    const wishCount = state.wishlist.length;
    wishlistBadge.textContent = wishCount;
    wishlistBadge.classList.toggle('hidden', wishCount === 0);

    compareBadge.textContent = state.compareIds.length;
    compareBtn.classList.toggle('hidden', state.compareIds.length === 0);

    if (state.user) {
      const firstName = state.user.name.split(' ')[0];
      accountLabel.textContent = firstName;
    } else {
      accountLabel.textContent = 'Sign In';
    }

    const isAdmin = state.user && state.user.role === 'admin';
    adminLinks.forEach((el) => el.classList.toggle('hidden', !isAdmin));

    // Theme icon state
    const theme = document.documentElement.getAttribute('data-theme') || 'light';
    document.querySelector('.sun-icon').classList.toggle('hidden', theme === 'dark');
    document.querySelector('.moon-icon').classList.toggle('hidden', theme === 'light');

    // Active nav links
    const currentPath = window.location.pathname;
    document.querySelectorAll('.main-nav .nav-link').forEach((link) => {
      const href = link.getAttribute('href');
      link.classList.toggle('active', href === currentPath || (href === '/' && currentPath === '/'));
    });

    if (!cartDrawer.classList.contains('hidden')) {
      renderCartDrawer();
    }
  }

  VeloraStore.subscribe(syncHeaderUI);

  // Reusable Product Card Renderer
  function renderProductCard(product) {
    const wished = VeloraStore.isWishlisted(product.id);
    const compared = state.compareIds.includes(product.id);
    const outOfStock = product.stock <= 0;
    const badgeClass =
      outOfStock
        ? 'badge-out'
        : product.badge === 'Save'
        ? 'badge-save'
        : '';
    const badgeText = outOfStock ? 'Sold Out' : product.badge;

    const variantsHtml = (product.variants || [])
      .slice(0, 4)
      .map(
        (v) =>
          `<span class="variant-dot" style="background:${esc(v.hex || '#333')}" title="${esc(v.name)}"></span>`
      )
      .join('');

    return `
      <article class="product-card" data-product-id="${product.id}">
        <div class="product-card-media">
          <a href="/product/${esc(product.slug)}" data-link="/product/${esc(product.slug)}">
            <img src="${esc(product.image_url)}" alt="${esc(product.name)}" loading="lazy" />
          </a>
          ${badgeText ? `<span class="product-badge ${badgeClass}">${esc(badgeText)}</span>` : ''}
          <div class="card-floating-actions">
            <button class="float-action-btn ${wished ? 'active-wish' : ''}" data-action="wish" data-id="${product.id}" title="${wished ? 'Remove from Wishlist' : 'Save to Wishlist'}">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="${wished ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
            </button>
            <button class="float-action-btn" data-action="quickview" data-id="${product.id}" title="Quick View">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            </button>
            <button class="float-action-btn ${compared ? 'active-compare' : ''}" data-action="compare" data-id="${product.id}" title="Compare">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5"/></svg>
            </button>
          </div>
          <div class="quick-add-bar">
            <button class="btn btn-primary btn-sm btn-block" data-action="add-cart" data-id="${product.id}" ${outOfStock ? 'disabled' : ''}>
              ${outOfStock ? 'Out of Stock' : '+ Quick Add to Bag'}
            </button>
          </div>
        </div>
        <div class="product-card-body">
          <div class="product-card-cat">${esc(product.category)}</div>
          <h3 class="product-card-title">
            <a href="/product/${esc(product.slug)}" data-link="/product/${esc(product.slug)}">${esc(product.name)}</a>
          </h3>
          <p class="product-card-sub">${esc(product.subtitle)}</p>
          ${variantsHtml ? `<div class="variant-dots">${variantsHtml}</div>` : ''}
          <div class="product-card-footer">
            <div class="price-group">
              <span class="price-current">${money(product.price)}</span>
              ${product.compare_at_price ? `<span class="price-compare">${money(product.compare_at_price)}</span>` : ''}
            </div>
            <div class="rating-chip">
              <span class="star-gold">★</span>
              <span>${Number(product.rating_avg || 4.8).toFixed(1)}</span>
              <span class="muted">(${product.review_count || 0})</span>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  // Cart Pricing Helper
  function calculateTotals(subtotal, shippingMethod = 'Standard', coupon = state.appliedCoupon) {
    const rateMap = { Standard: 12, Express: 24, Overnight: 39 };
    let shipping = subtotal === 0 ? 0 : rateMap[shippingMethod] ?? 12;
    if (shippingMethod === 'Standard' && subtotal >= 150) {
      shipping = 0;
    }

    let discount = 0;
    if (coupon && subtotal >= (coupon.min_order || 0)) {
      if (coupon.type === 'percent') {
        discount = Math.round(subtotal * (coupon.value / 100) * 100) / 100;
      } else if (coupon.type === 'fixed') {
        discount = Math.min(subtotal, Math.round(coupon.value * 100) / 100);
      } else if (coupon.type === 'shipping') {
        shipping = 0;
      }
    }

    const taxable = Math.max(0, subtotal - discount);
    const tax = Math.round(taxable * 0.08 * 100) / 100;
    const total = Math.round((taxable + shipping + tax) * 100) / 100;
    return { subtotal, discount, shipping, tax, total };
  }

  // Render Cart Drawer
  function renderCartDrawer() {
    const body = document.getElementById('cartDrawerBody');
    const footer = document.getElementById('cartDrawerFooter');
    const countEl = document.getElementById('drawerItemCount');
    const freeText = document.getElementById('freeShippingText');
    const freeFill = document.getElementById('freeShippingFill');

    const { items, subtotal, itemCount } = state.cart;
    countEl.textContent = `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`;

    const threshold = 150;
    const pct = Math.min(100, (subtotal / threshold) * 100);
    freeFill.style.width = `${pct}%`;
    if (subtotal >= threshold) {
      freeText.innerHTML = '<strong>Unlocked!</strong> You qualify for complimentary Standard Shipping.';
    } else {
      freeText.innerHTML = `Add <strong>${money(threshold - subtotal)}</strong> more for complimentary Standard Shipping.`;
    }

    if (items.length === 0) {
      body.innerHTML = `
        <div class="empty-state">
          <p class="muted">Your shopping bag is currently empty.</p>
          <button class="btn btn-primary btn-sm" id="drawerBrowseBtn">Explore Collection</button>
        </div>
      `;
      footer.innerHTML = '';
      document.getElementById('drawerBrowseBtn')?.addEventListener('click', () => {
        closeCartDrawer();
        navigate('/shop');
      });
      return;
    }

    body.innerHTML = items
      .map(
        (item) => `
      <div class="cart-item-row">
        <img src="${esc(item.image_url)}" alt="${esc(item.name)}" />
        <div>
          <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;">
            <div>
              <a href="/product/${esc(item.slug)}" data-link="/product/${esc(item.slug)}" style="font-weight:600;font-size:14px;">${esc(item.name)}</a>
              ${item.variant ? `<div class="muted small">${esc(item.variant)}</div>` : ''}
            </div>
            <button class="icon-btn" style="width:28px;height:28px;" data-cart-remove="${esc(item.id)}" title="Remove">&times;</button>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;">
            <div class="qty-stepper" style="height:32px;">
              <button data-cart-dec="${esc(item.id)}" data-qty="${item.quantity}">−</button>
              <span>${item.quantity}</span>
              <button data-cart-inc="${esc(item.id)}" data-qty="${item.quantity}" data-stock="${item.stock}">+</button>
            </div>
            <span class="mono" style="font-weight:600;">${money(item.price * item.quantity)}</span>
          </div>
        </div>
      </div>
    `
      )
      .join('');

    const totals = calculateTotals(subtotal, 'Standard');
    footer.innerHTML = `
      <div style="display:flex;justify-content:space-between;margin-bottom:6px;font-size:14px;">
        <span class="muted">Subtotal</span>
        <span class="mono">${money(totals.subtotal)}</span>
      </div>
      ${
        totals.discount > 0
          ? `<div style="display:flex;justify-content:space-between;margin-bottom:6px;font-size:14px;color:var(--success);">
              <span>Promo (${esc(state.appliedCoupon.code)})</span>
              <span class="mono">−${money(totals.discount)}</span>
            </div>`
          : ''
      }
      <div style="display:flex;justify-content:space-between;margin-bottom:14px;font-size:13px;" class="muted">
        <span>Estimated Shipping</span>
        <span>${totals.shipping === 0 ? 'Complimentary' : money(totals.shipping)}</span>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <button class="btn btn-outline btn-sm" id="drawerViewBagBtn">View Full Bag</button>
        <button class="btn btn-primary btn-sm" id="drawerCheckoutBtn">Checkout &rarr;</button>
      </div>
    `;

    document.getElementById('drawerViewBagBtn').addEventListener('click', () => {
      closeCartDrawer();
      navigate('/cart');
    });
    document.getElementById('drawerCheckoutBtn').addEventListener('click', () => {
      closeCartDrawer();
      navigate('/checkout');
    });
  }

  // Filter Products Helper
  function getFilteredProducts() {
    const f = state.filters;
    let list = [...state.products];

    if (f.q.trim()) {
      const q = f.q.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q)
      );
    }
    if (f.category && f.category !== 'All') {
      list = list.filter((p) => p.category === f.category);
    }
    if (f.priceBand === 'under100') {
      list = list.filter((p) => p.price < 100);
    } else if (f.priceBand === '100to250') {
      list = list.filter((p) => p.price >= 100 && p.price <= 250);
    } else if (f.priceBand === 'over250') {
      list = list.filter((p) => p.price > 250);
    }
    if (f.inStock) {
      list = list.filter((p) => p.stock > 0);
    }

    if (f.sort === 'price_asc') list.sort((a, b) => a.price - b.price);
    else if (f.sort === 'price_desc') list.sort((a, b) => b.price - a.price);
    else if (f.sort === 'rating') list.sort((a, b) => b.rating_avg - a.rating_avg);
    else if (f.sort === 'newest') list.sort((a, b) => b.id - a.id);
    else list.sort((a, b) => Number(b.featured) - Number(a.featured) || b.rating_avg - a.rating_avg);

    return list;
  }

  // ==================== VIEWS ====================

  function renderHomeOrShop(isCatalogOnly = false) {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.has('category')) {
      state.filters.category = urlParams.get('category') || 'All';
    }
    const filtered = getFilteredProducts();
    const recentProducts = state.recentIds
      .map((id) => state.products.find((p) => p.id === id))
      .filter(Boolean);

    const categoryTiles = state.categories
      .map(
        (cat) => `
      <button class="category-tile ${state.filters.category === cat.category ? 'active' : ''}" data-cat-filter="${esc(cat.category)}">
        <div>
          <h3>${esc(cat.category)}</h3>
          <span>${cat.count} curated ${cat.count === 1 ? 'object' : 'objects'}</span>
        </div>
        <span>&rarr;</span>
      </button>
    `
      )
      .join('');

    const categoryPills = ['All', ...state.categories.map((c) => c.category)]
      .map(
        (c) =>
          `<button class="pill-btn ${state.filters.category === c ? 'active' : ''}" data-cat-filter="${esc(c)}">${esc(c)}</button>`
      )
      .join('');

    appRoot.innerHTML = `
      ${
        isCatalogOnly
          ? `<section class="page-header container">
              <h1>Complete Studio Catalog</h1>
              <p class="muted">Explore all ${state.products.length} precision-crafted objects across audio, workspace, lighting, kitchen, and carry.</p>
            </section>`
          : `<section class="hero-section">
              <div class="container">
                <div class="hero-card">
                  <div class="hero-content">
                    <div class="hero-eyebrow">AUTUMN / STUDIO COLLECTION 2026</div>
                    <h1 class="hero-title">Objects Designed to Endure.</h1>
                    <p class="hero-subtitle">Architectural audio, tactile workspace tools, and enduring everyday carry — crafted from solid aluminum, walnut, and ceramic.</p>
                    <div class="hero-cta-row">
                      <a href="#catalogSection" class="btn btn-primary" id="heroShopBtn">Explore Collection</a>
                      <button class="btn btn-outline" id="heroFeaturedBtn">Filter Bestsellers</button>
                    </div>
                    <div class="hero-stats">
                      <div class="hero-stat"><strong>${state.products.length} Objects</strong><span>Curated Studio Line</span></div>
                      <div class="hero-stat"><strong>2-Year</strong><span>Studio Warranty</span></div>
                      <div class="hero-stat"><strong>Free Shipping</strong><span>Orders Over $150</span></div>
                    </div>
                  </div>
                  <div class="hero-media">
                    <img src="/images/hero-banner.jpg" alt="VELORA Curated Studio Collection" />
                  </div>
                </div>
              </div>
            </section>

            <section class="section">
              <div class="container">
                <div class="section-header">
                  <div>
                    <h2 class="section-title">Shop by Discipline</h2>
                  </div>
                  <button class="btn btn-outline btn-sm" data-cat-filter="All">View All Objects</button>
                </div>
                <div class="category-grid">${categoryTiles}</div>
              </div>
            </section>`
      }

      <section class="section" id="catalogSection">
        <div class="container">
          <div class="section-header">
            <div>
              <h2 class="section-title">${state.filters.category === 'All' ? 'Curated Collection' : esc(state.filters.category)}</h2>
              <p class="muted small" style="margin:4px 0 0;">Showing ${filtered.length} of ${state.products.length} products ${state.filters.q ? `for "${esc(state.filters.q)}"` : ''}</p>
            </div>
            ${
              state.filters.q || state.filters.category !== 'All' || state.filters.priceBand !== 'all' || state.filters.inStock
                ? `<button class="btn btn-outline btn-sm" id="resetFiltersBtn">Clear Filters</button>`
                : ''
            }
          </div>

          <div class="catalog-toolbar">
            <div class="filter-pills">${categoryPills}</div>
            <div class="toolbar-right">
              <select class="select-input" id="priceBandSelect" aria-label="Filter by price">
                <option value="all" ${state.filters.priceBand === 'all' ? 'selected' : ''}>All Prices</option>
                <option value="under100" ${state.filters.priceBand === 'under100' ? 'selected' : ''}>Under $100</option>
                <option value="100to250" ${state.filters.priceBand === '100to250' ? 'selected' : ''}>$100 – $250</option>
                <option value="over250" ${state.filters.priceBand === 'over250' ? 'selected' : ''}>$250+</option>
              </select>
              <label class="toggle-label">
                <input type="checkbox" id="inStockToggle" ${state.filters.inStock ? 'checked' : ''} />
                In Stock Only
              </label>
              <select class="select-input" id="sortSelect" aria-label="Sort products">
                <option value="featured" ${state.filters.sort === 'featured' ? 'selected' : ''}>Sort: Featured</option>
                <option value="price_asc" ${state.filters.sort === 'price_asc' ? 'selected' : ''}>Price: Low to High</option>
                <option value="price_desc" ${state.filters.sort === 'price_desc' ? 'selected' : ''}>Price: High to Low</option>
                <option value="rating" ${state.filters.sort === 'rating' ? 'selected' : ''}>Top Rated</option>
                <option value="newest" ${state.filters.sort === 'newest' ? 'selected' : ''}>Newest Arrivals</option>
              </select>
            </div>
          </div>

          ${
            filtered.length === 0
              ? `<div class="empty-state">
                  <h3>No matching products found</h3>
                  <p class="muted">Try clearing your search or adjusting the price &amp; category filters.</p>
                  <button class="btn btn-primary btn-sm" id="emptyResetBtn">Show All Products</button>
                </div>`
              : `<div class="product-grid">${filtered.map(renderProductCard).join('')}</div>`
          }
        </div>
      </section>

      ${
        recentProducts.length > 0
          ? `<section class="section">
              <div class="container">
                <div class="section-header">
                  <h2 class="section-title">Recently Viewed</h2>
                </div>
                <div class="product-grid">${recentProducts.slice(0, 4).map(renderProductCard).join('')}</div>
              </div>
            </section>`
          : ''
      }

      <section class="section">
        <div class="container">
          <div class="newsletter-banner">
            <div>
              <div class="hero-eyebrow" style="margin-bottom:8px;">STUDIO DISPATCH</div>
              <h2 class="section-title" style="margin-bottom:8px;">Receive 15% off your first acquisition.</h2>
              <p class="muted" style="margin:0;">Early access to limited studio runs, industrial design essays, and private member offers.</p>
            </div>
            <form class="newsletter-form" id="newsletterForm">
              <input type="email" id="newsletterEmail" placeholder="you@domain.com" required />
              <button type="submit" class="btn btn-accent">Subscribe</button>
            </form>
          </div>
        </div>
      </section>
    `;

    // Listeners
    document.querySelectorAll('[data-cat-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filters.category = btn.dataset.catFilter;
        renderHomeOrShop(isCatalogOnly);
        document.getElementById('catalogSection')?.scrollIntoView({ behavior: 'smooth' });
      });
    });

    document.getElementById('heroFeaturedBtn')?.addEventListener('click', () => {
      state.filters.category = 'All';
      state.filters.sort = 'featured';
      renderHomeOrShop(false);
      document.getElementById('catalogSection')?.scrollIntoView({ behavior: 'smooth' });
    });

    document.getElementById('priceBandSelect')?.addEventListener('change', (e) => {
      state.filters.priceBand = e.target.value;
      renderHomeOrShop(isCatalogOnly);
    });
    document.getElementById('inStockToggle')?.addEventListener('change', (e) => {
      state.filters.inStock = e.target.checked;
      renderHomeOrShop(isCatalogOnly);
    });
    document.getElementById('sortSelect')?.addEventListener('change', (e) => {
      state.filters.sort = e.target.value;
      renderHomeOrShop(isCatalogOnly);
    });

    const resetAction = () => {
      state.filters = { q: '', category: 'All', priceBand: 'all', inStock: false, sort: 'featured' };
      searchInput.value = '';
      renderHomeOrShop(isCatalogOnly);
    };
    document.getElementById('resetFiltersBtn')?.addEventListener('click', resetAction);
    document.getElementById('emptyResetBtn')?.addEventListener('click', resetAction);

    document.getElementById('newsletterForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('newsletterEmail').value;
      try {
        const res = await VeloraAPI.subscribeNewsletter(email);
        toast(res.message, 'success');
        e.target.reset();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }

  async function renderProductDetail(idOrSlug) {
    appRoot.innerHTML = `<div class="container loading-state"><div class="spinner"></div><p>Loading product specifications...</p></div>`;
    try {
      const data = await VeloraAPI.getProduct(idOrSlug);
      const { product, reviews, related } = data;
      VeloraStore.recordViewed(product.id);

      let selectedVariant = product.variants?.[0]?.name || '';
      let activeImage = product.image_url;
      let qty = 1;
      const gallery = product.gallery?.length ? product.gallery : [product.image_url];
      const wished = VeloraStore.isWishlisted(product.id);
      const discountPct = product.compare_at_price
        ? Math.round(((product.compare_at_price - product.price) / product.compare_at_price) * 100)
        : 0;

      const stockHtml =
        product.stock <= 0
          ? `<span class="stock-dot out"></span> <span style="color:var(--danger)">Currently Out of Stock</span>`
          : product.stock <= 6
          ? `<span class="stock-dot low"></span> <span style="color:var(--warning)">Low Stock — Only ${product.stock} left in studio vault</span>`
          : `<span class="stock-dot"></span> <span style="color:var(--success)">In Stock — ${product.stock} ready to dispatch within 24h</span>`;

      const specsRows = Object.entries(product.specs || {})
        .map(([k, v]) => `<tr><td>${esc(k)}</td><td><strong>${esc(v)}</strong></td></tr>`)
        .join('');

      appRoot.innerHTML = `
        <div class="container">
          <div class="breadcrumbs">
            <a href="/" data-link="/">Shop</a> <span>/</span>
            <a href="/shop?category=${encodeURIComponent(product.category)}" data-link="/shop?category=${encodeURIComponent(product.category)}">${esc(product.category)}</a> <span>/</span>
            <span>${esc(product.name)}</span>
          </div>

          <div class="pdp-grid">
            <div class="pdp-gallery">
              <div class="pdp-main-image">
                <img id="pdpMainImg" src="${esc(activeImage)}" alt="${esc(product.name)}" />
              </div>
              ${
                gallery.length > 1
                  ? `<div class="pdp-thumbs">
                      ${gallery
                        .map(
                          (img, idx) =>
                            `<button class="pdp-thumb ${idx === 0 ? 'active' : ''}" data-thumb-src="${esc(img)}">
                              <img src="${esc(img)}" alt="Thumbnail ${idx + 1}" />
                            </button>`
                        )
                        .join('')}
                    </div>`
                  : ''
              }
            </div>

            <div>
              <div class="product-card-cat">${esc(product.brand)} &bull; SKU ${esc(product.sku)}</div>
              <h1 class="pdp-title">${esc(product.name)}</h1>
              <p class="muted" style="font-size:16px;margin:0 0 12px;">${esc(product.subtitle)}</p>

              <div style="display:flex;align-items:center;gap:12px;">
                <span class="star-gold" style="font-size:16px;">${starsHtml(product.rating_avg)}</span>
                <span style="font-weight:600;">${Number(product.rating_avg || 4.8).toFixed(1)}</span>
                <a href="#reviewsAnchor" class="muted small">(${product.review_count} verified reviews)</a>
              </div>

              <div class="pdp-price-row">
                <span class="pdp-price">${money(product.price)}</span>
                ${product.compare_at_price ? `<span class="price-compare" style="font-size:17px;">${money(product.compare_at_price)}</span>` : ''}
                ${discountPct > 0 ? `<span class="save-badge">Save ${discountPct}%</span>` : ''}
              </div>

              <div class="stock-status">${stockHtml}</div>

              ${
                product.variants && product.variants.length > 0
                  ? `<div class="variant-selector">
                      <div class="small" style="font-weight:600;">Finish: <span id="selectedVariantLabel">${esc(selectedVariant)}</span></div>
                      <div class="variant-options">
                        ${product.variants
                          .map(
                            (v, idx) => `
                          <button class="variant-chip ${idx === 0 ? 'active' : ''}" data-variant-name="${esc(v.name)}">
                            <span class="variant-swatch" style="background:${esc(v.hex || '#333')}"></span>
                            ${esc(v.name)}
                          </button>`
                          )
                          .join('')}
                      </div>
                    </div>`
                  : ''
              }

              <div class="pdp-buy-row">
                <div class="qty-stepper">
                  <button id="pdpQtyDec">−</button>
                  <span id="pdpQtyVal">1</span>
                  <button id="pdpQtyInc">+</button>
                </div>
                <button class="btn btn-primary" style="flex:1;" id="pdpAddBtn" ${product.stock <= 0 ? 'disabled' : ''}>
                  ${product.stock <= 0 ? 'Out of Stock' : `Add to Bag — ${money(product.price)}`}
                </button>
                <button class="icon-btn" style="border:1px solid var(--border-strong);width:44px;height:44px;" id="pdpWishBtn" title="Save to Wishlist">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="${wished ? 'var(--danger)' : 'none'}" stroke="${wished ? 'var(--danger)' : 'currentColor'}" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
                </button>
              </div>

              <button class="btn btn-accent btn-block" id="pdpBuyNowBtn" ${product.stock <= 0 ? 'disabled' : ''}>
                Express Checkout Now
              </button>

              <div class="pdp-tabs">
                <div class="tab-headers">
                  <button class="tab-btn active" data-tab="overview">Overview &amp; Specs</button>
                  <button class="tab-btn" data-tab="shipping">Delivery &amp; Warranty</button>
                </div>
                <div id="tab-overview">
                  <p style="margin-top:0;color:var(--text-secondary);">${esc(product.description)}</p>
                  ${specsRows ? `<table class="specs-table">${specsRows}</table>` : ''}
                </div>
                <div id="tab-shipping" class="hidden">
                  <p style="margin-top:0;color:var(--text-secondary);">
                    <strong>Complimentary Standard Shipping</strong> on orders $150+ (3–5 business days). Express (1–2 days) and Overnight options available at checkout.
                  </p>
                  <div style="display:flex;gap:10px;align-items:center;margin-top:12px;">
                    <input type="text" class="text-input" id="zipEstimateInput" placeholder="Enter ZIP / Postal Code" style="max-width:190px;" />
                    <button class="btn btn-outline btn-sm" id="zipEstimateBtn">Estimate Arrival</button>
                  </div>
                  <p id="zipEstimateResult" class="small muted" style="margin-top:8px;"></p>
                </div>
              </div>
            </div>
          </div>

          <section class="reviews-section" id="reviewsAnchor">
            <h2 class="section-title" style="margin-bottom:20px;">Customer Reviews</h2>
            <div class="reviews-grid">
              <div class="panel">
                <div style="font-size:42px;font-weight:700;font-family:var(--font-mono);line-height:1;">${Number(product.rating_avg || 4.8).toFixed(1)}</div>
                <div class="star-gold" style="font-size:18px;margin:6px 0;">${starsHtml(product.rating_avg)}</div>
                <p class="muted small">Based on ${reviews.length} published ${reviews.length === 1 ? 'review' : 'reviews'}</p>
                <hr style="border:none;border-top:1px solid var(--border);margin:18px 0;" />
                <h3 style="font-size:16px;margin-bottom:12px;">Write a Review</h3>
                <form id="reviewForm">
                  <div class="form-field">
                    <label>Rating</label>
                    <select id="reviewRating">
                      <option value="5">5 Stars — Exceptional</option>
                      <option value="4">4 Stars — Very Good</option>
                      <option value="3">3 Stars — Solid</option>
                      <option value="2">2 Stars — Fair</option>
                      <option value="1">1 Star — Poor</option>
                    </select>
                  </div>
                  <div class="form-field">
                    <label>Headline</label>
                    <input type="text" id="reviewTitle" placeholder="Sum up your experience" required />
                  </div>
                  <div class="form-field">
                    <label>Review</label>
                    <textarea id="reviewComment" rows="3" placeholder="Share build quality, sound, comfort..." required></textarea>
                  </div>
                  <button type="submit" class="btn btn-primary btn-block btn-sm">Publish Review</button>
                </form>
              </div>

              <div>
                ${
                  reviews.length === 0
                    ? `<div class="panel"><p class="muted" style="margin:0;">Be the first to review ${esc(product.name)}.</p></div>`
                    : reviews
                        .map(
                          (r) => `
                        <div class="review-card">
                          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                            <div style="display:flex;align-items:center;gap:10px;">
                              <strong>${esc(r.author_name)}</strong>
                              ${r.verified_purchase ? `<span class="verified-pill">✓ Verified Buyer</span>` : ''}
                            </div>
                            <span class="muted small">${new Date(r.created_at).toLocaleDateString()}</span>
                          </div>
                          <div class="star-gold" style="margin-bottom:6px;">${starsHtml(r.rating)}</div>
                          <h4 style="margin:0 0 6px;">${esc(r.title)}</h4>
                          <p style="margin:0;color:var(--text-secondary);font-size:14px;">${esc(r.comment)}</p>
                        </div>`
                        )
                        .join('')
                }
              </div>
            </div>
          </section>

          ${
            related.length > 0
              ? `<section class="section">
                  <div class="section-header"><h2 class="section-title">Pairs Well With</h2></div>
                  <div class="product-grid">${related.map(renderProductCard).join('')}</div>
                </section>`
              : ''
          }
        </div>
      `;

      // Interactions
      document.querySelectorAll('.pdp-thumb').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.pdp-thumb').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          document.getElementById('pdpMainImg').src = btn.dataset.thumbSrc;
        });
      });

      document.querySelectorAll('.variant-chip').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.variant-chip').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          selectedVariant = btn.dataset.variantName;
          document.getElementById('selectedVariantLabel').textContent = selectedVariant;
        });
      });

      const qtyValEl = document.getElementById('pdpQtyVal');
      const addBtn = document.getElementById('pdpAddBtn');
      const syncBtnPrice = () => {
        if (product.stock > 0) addBtn.textContent = `Add to Bag — ${money(product.price * qty)}`;
      };
      document.getElementById('pdpQtyDec').addEventListener('click', () => {
        qty = Math.max(1, qty - 1);
        qtyValEl.textContent = qty;
        syncBtnPrice();
      });
      document.getElementById('pdpQtyInc').addEventListener('click', () => {
        qty = Math.min(product.stock || 1, qty + 1);
        qtyValEl.textContent = qty;
        syncBtnPrice();
      });

      addBtn.addEventListener('click', async () => {
        try {
          await VeloraStore.addToCart(product.id, qty, selectedVariant);
          toast(`Added ${qty} × ${product.name} to bag`, 'success');
          openCartDrawer();
        } catch (err) {
          toast(err.message, 'error');
        }
      });

      document.getElementById('pdpBuyNowBtn').addEventListener('click', async () => {
        try {
          await VeloraStore.addToCart(product.id, qty, selectedVariant);
          navigate('/checkout');
        } catch (err) {
          toast(err.message, 'error');
        }
      });

      document.getElementById('pdpWishBtn').addEventListener('click', async () => {
        const saved = await VeloraStore.toggleWishlist(product.id);
        toast(saved ? 'Saved to wishlist' : 'Removed from wishlist');
        renderProductDetail(idOrSlug);
      });

      document.querySelectorAll('.tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          document.getElementById('tab-overview').classList.toggle('hidden', btn.dataset.tab !== 'overview');
          document.getElementById('tab-shipping').classList.toggle('hidden', btn.dataset.tab !== 'shipping');
        });
      });

      document.getElementById('zipEstimateBtn')?.addEventListener('click', () => {
        const zip = document.getElementById('zipEstimateInput').value.trim();
        const resEl = document.getElementById('zipEstimateResult');
        if (!zip) {
          resEl.textContent = 'Enter a postal code to estimate arrival.';
          return;
        }
        const arrival = new Date(Date.now() + 4 * 86400000).toLocaleDateString(undefined, {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        });
        resEl.textContent = `Estimated arrival to ${zip}: ${arrival} via Carbon-Neutral Standard.`;
      });

      document.getElementById('reviewForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!state.user) {
          toast('Please sign in to publish a review.');
          openAuthModal('login');
          return;
        }
        try {
          await VeloraAPI.addReview(product.id, {
            rating: Number(document.getElementById('reviewRating').value),
            title: document.getElementById('reviewTitle').value,
            comment: document.getElementById('reviewComment').value,
          });
          toast('Thank you! Your review has been published.', 'success');
          await VeloraStore.refreshCatalog();
          renderProductDetail(idOrSlug);
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    } catch (err) {
      appRoot.innerHTML = `<div class="container empty-state"><h2>Product not found</h2><p class="muted">${esc(err.message)}</p><a href="/" data-link="/" class="btn btn-primary">Return to Shop</a></div>`;
    }
  }

  function renderCartPage() {
    const { items, subtotal } = state.cart;
    if (items.length === 0) {
      appRoot.innerHTML = `
        <div class="container empty-state">
          <h1 style="font-family:var(--font-serif);font-size:40px;font-weight:400;">Your Shopping Bag is Empty</h1>
          <p class="muted">Discover precision audio, studio lighting, and minimalist daily carry.</p>
          <a href="/shop" data-link="/shop" class="btn btn-primary">Browse Catalog</a>
        </div>
      `;
      return;
    }

    const totals = calculateTotals(subtotal, 'Standard');
    appRoot.innerHTML = `
      <div class="container">
        <div class="page-header">
          <h1>Shopping Bag</h1>
          <p class="muted">${state.cart.itemCount} items ready for dispatch</p>
        </div>

        <div class="two-col-layout">
          <div class="panel">
            ${items
              .map(
                (item) => `
              <div class="cart-item-row" style="grid-template-columns:96px 1fr;">
                <img src="${esc(item.image_url)}" alt="${esc(item.name)}" style="width:96px;height:96px;" />
                <div>
                  <div style="display:flex;justify-content:space-between;gap:12px;">
                    <div>
                      <a href="/product/${esc(item.slug)}" data-link="/product/${esc(item.slug)}" style="font-weight:600;font-size:16px;">${esc(item.name)}</a>
                      <div class="muted small">${esc(item.category)} ${item.variant ? `• ${esc(item.variant)}` : ''}</div>
                    </div>
                    <strong class="mono">${money(item.price * item.quantity)}</strong>
                  </div>
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-top:16px;">
                    <div class="qty-stepper" style="height:36px;">
                      <button data-cart-dec="${esc(item.id)}" data-qty="${item.quantity}">−</button>
                      <span>${item.quantity}</span>
                      <button data-cart-inc="${esc(item.id)}" data-qty="${item.quantity}" data-stock="${item.stock}">+</button>
                    </div>
                    <div style="display:flex;gap:12px;">
                      <button class="btn btn-outline btn-sm" data-move-wish="${esc(item.id)}" data-pid="${item.product_id}">Save for Later</button>
                      <button class="btn btn-outline btn-sm" data-cart-remove="${esc(item.id)}">Remove</button>
                    </div>
                  </div>
                </div>
              </div>
            `
              )
              .join('')}
          </div>

          <div class="panel">
            <h3>Order Summary</h3>
            <form id="cartCouponForm" style="display:flex;gap:8px;margin-bottom:16px;">
              <input type="text" class="text-input" id="cartCouponInput" placeholder="Promo code (e.g. WELCOME15)" value="${esc(state.appliedCoupon?.code || '')}" style="flex:1;" />
              <button type="submit" class="btn btn-outline btn-sm">Apply</button>
            </form>
            ${
              state.appliedCoupon
                ? `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;background:var(--success-soft);color:var(--success);border-radius:8px;font-size:13px;margin-bottom:14px;">
                    <span>Code <strong>${esc(state.appliedCoupon.code)}</strong> applied</span>
                    <button id="removeCouponBtn" style="border:none;background:none;color:inherit;font-weight:700;">&times;</button>
                  </div>`
                : ''
            }
            <div style="display:flex;flex-direction:column;gap:9px;font-size:14px;padding-bottom:14px;border-bottom:1px solid var(--border);">
              <div style="display:flex;justify-content:space-between;"><span class="muted">Subtotal</span><span class="mono">${money(totals.subtotal)}</span></div>
              ${totals.discount > 0 ? `<div style="display:flex;justify-content:space-between;color:var(--success);"><span>Discount</span><span class="mono">−${money(totals.discount)}</span></div>` : ''}
              <div style="display:flex;justify-content:space-between;"><span class="muted">Estimated Shipping</span><span class="mono">${totals.shipping === 0 ? 'FREE' : money(totals.shipping)}</span></div>
              <div style="display:flex;justify-content:space-between;"><span class="muted">Estimated Tax (8%)</span><span class="mono">${money(totals.tax)}</span></div>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:18px;font-weight:700;margin:16px 0;">
              <span>Total</span>
              <span class="mono">${money(totals.total)}</span>
            </div>
            <a href="/checkout" data-link="/checkout" class="btn btn-primary btn-block">Proceed to Checkout &rarr;</a>
          </div>
        </div>
      </div>
    `;

    document.getElementById('cartCouponForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      await applyCouponCode(document.getElementById('cartCouponInput').value, subtotal);
      renderCartPage();
    });
    document.getElementById('removeCouponBtn')?.addEventListener('click', () => {
      VeloraStore.setCoupon(null);
      renderCartPage();
    });
    document.querySelectorAll('[data-move-wish]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const pid = Number(btn.dataset.pid);
        if (!VeloraStore.isWishlisted(pid)) await VeloraStore.toggleWishlist(pid);
        await VeloraStore.removeCartItem(btn.dataset.moveWish);
        toast('Moved item to your wishlist');
        renderCartPage();
      });
    });
  }

  async function applyCouponCode(code, subtotal) {
    try {
      const res = await VeloraAPI.validateCoupon({ code, subtotal, shippingCost: 12 });
      VeloraStore.setCoupon(res.coupon);
      toast(`Promo ${res.coupon.code} applied: ${res.coupon.description}`, 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function renderCheckoutPage() {
    if (state.cart.items.length === 0) {
      appRoot.innerHTML = `
        <div class="container empty-state">
          <h2>Your bag is empty</h2>
          <p class="muted">Add at least one object before checking out.</p>
          <a href="/shop" data-link="/shop" class="btn btn-primary">Return to Shop</a>
        </div>
      `;
      return;
    }

    if (!state.user) {
      appRoot.innerHTML = `
        <div class="container empty-state">
          <h1 style="font-family:var(--font-serif);font-size:38px;font-weight:400;">Sign in to Complete Your Order</h1>
          <p class="muted">Your shopping bag will stay intact and sync automatically to your account.</p>
          <div style="display:flex;justify-content:center;gap:12px;margin-top:18px;">
            <button class="btn btn-primary" id="checkoutSignInBtn">Sign In / Create Account</button>
            <button class="btn btn-accent" id="checkoutDemoBtn">1-Click Demo Customer Login</button>
          </div>
        </div>
      `;
      document.getElementById('checkoutSignInBtn').addEventListener('click', () => openAuthModal('login'));
      document.getElementById('checkoutDemoBtn').addEventListener('click', async () => {
        await VeloraStore.login('alex@velora.studio', 'Customer123!');
        toast('Signed in as Alex Mercer', 'success');
        renderCheckoutPage();
      });
      return;
    }

    let shippingMethod = 'Standard';
    let paymentMethod = 'Card';
    const defaultAddr = state.addresses.find((a) => a.is_default) || state.addresses[0] || {};

    function drawCheckout() {
      const totals = calculateTotals(state.cart.subtotal, shippingMethod);
      appRoot.innerHTML = `
        <div class="container">
          <div class="page-header">
            <h1>Checkout</h1>
            <p class="muted">Signed in as <strong>${esc(state.user.name)}</strong> (${esc(state.user.email)})</p>
          </div>

          <form id="checkoutForm" class="two-col-layout">
            <div>
              <div class="panel">
                <h2>1. Shipping Destination</h2>
                ${
                  state.addresses.length > 0
                    ? `<div style="margin-bottom:16px;">
                        <p class="small muted" style="margin-top:0;">Saved Addresses (click to autofill):</p>
                        <div style="display:flex;flex-wrap:wrap;gap:8px;">
                          ${state.addresses
                            .map(
                              (a, idx) =>
                                `<button type="button" class="pill-btn" data-fill-addr="${idx}">${esc(a.label)}: ${esc(a.street)}, ${esc(a.city)}</button>`
                            )
                            .join('')}
                        </div>
                      </div>`
                    : ''
                }
                <div class="form-grid">
                  <div class="form-field">
                    <label>Full Name</label>
                    <input type="text" id="shipName" required value="${esc(defaultAddr.full_name || state.user.name)}" />
                  </div>
                  <div class="form-field">
                    <label>Phone</label>
                    <input type="tel" id="shipPhone" required value="${esc(defaultAddr.phone || state.user.phone || '+1 415 555 0199')}" />
                  </div>
                  <div class="form-field full">
                    <label>Street Address</label>
                    <input type="text" id="shipStreet" required placeholder="742 Valencia St, Apt 4B" value="${esc(defaultAddr.street || '')}" />
                  </div>
                  <div class="form-field">
                    <label>City</label>
                    <input type="text" id="shipCity" required value="${esc(defaultAddr.city || '')}" />
                  </div>
                  <div class="form-field">
                    <label>State / Province</label>
                    <input type="text" id="shipState" required value="${esc(defaultAddr.state || '')}" />
                  </div>
                  <div class="form-field">
                    <label>Postal / ZIP Code</label>
                    <input type="text" id="shipZip" required value="${esc(defaultAddr.postal_code || '')}" />
                  </div>
                  <div class="form-field">
                    <label>Country</label>
                    <input type="text" id="shipCountry" required value="${esc(defaultAddr.country || 'United States')}" />
                  </div>
                </div>
                <label class="toggle-label">
                  <input type="checkbox" id="saveAddrCheck" /> Save this address to my profile
                </label>
              </div>

              <div class="panel">
                <h2>2. Delivery Speed</h2>
                ${[
                  { id: 'Standard', desc: '3–5 business days • Carbon-neutral ground', price: state.cart.subtotal >= 150 ? 'FREE' : '$12.00' },
                  { id: 'Express', desc: '1–2 business days • Priority air courier', price: '$24.00' },
                  { id: 'Overnight', desc: 'Next business day • Signature required', price: '$39.00' },
                ]
                  .map(
                    (opt) => `
                  <label class="choice-card ${shippingMethod === opt.id ? 'selected' : ''}">
                    <div style="display:flex;gap:10px;align-items:flex-start;">
                      <input type="radio" name="shippingSpeed" value="${opt.id}" ${shippingMethod === opt.id ? 'checked' : ''} />
                      <div>
                        <strong>${opt.id} Shipping</strong>
                        <div class="muted small">${opt.desc}</div>
                      </div>
                    </div>
                    <strong class="mono">${opt.price}</strong>
                  </label>`
                  )
                  .join('')}
              </div>

              <div class="panel">
                <h2>3. Payment Method</h2>
                <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:16px;">
                  ${['Card', 'Apple Pay / UPI', 'Cash on Delivery']
                    .map(
                      (pm) =>
                        `<button type="button" class="pill-btn ${paymentMethod === pm ? 'active' : ''}" data-pay-method="${pm}">${pm}</button>`
                    )
                    .join('')}
                </div>
                ${
                  paymentMethod === 'Card'
                    ? `<div class="form-grid">
                        <div class="form-field full">
                          <label>Card Number (Simulated Sandbox)</label>
                          <input type="text" id="cardNum" value="4242 •••• •••• 4242" required />
                        </div>
                        <div class="form-field">
                          <label>Expiry</label>
                          <input type="text" value="08/29" required />
                        </div>
                        <div class="form-field">
                          <label>CVC</label>
                          <input type="text" value="842" required />
                        </div>
                      </div>`
                    : `<p class="muted small">${
                        paymentMethod === 'Cash on Delivery'
                          ? 'Pay via card or cash upon courier hand-off.'
                          : 'Instant encrypted digital wallet authorization upon confirmation.'
                      }</p>`
                }
                <div class="form-field" style="margin-top:12px;">
                  <label>Delivery Notes (Optional)</label>
                  <input type="text" id="orderNotes" placeholder="Gate code, concierge instructions..." />
                </div>
              </div>
            </div>

            <div class="panel" style="position:sticky;top:92px;">
              <h3>Order Summary</h3>
              <div style="max-height:240px;overflow-y:auto;margin-bottom:14px;">
                ${state.cart.items
                  .map(
                    (it) => `
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--border);font-size:13.5px;">
                    <div style="display:flex;align-items:center;gap:10px;">
                      <img src="${esc(it.image_url)}" style="width:44px;height:44px;border-radius:6px;object-fit:cover;" />
                      <div>
                        <div style="font-weight:600;">${esc(it.name)}</div>
                        <div class="muted small">Qty ${it.quantity} ${it.variant ? `• ${esc(it.variant)}` : ''}</div>
                      </div>
                    </div>
                    <span class="mono">${money(it.price * it.quantity)}</span>
                  </div>`
                  )
                  .join('')}
              </div>

              <div style="display:flex;gap:8px;margin-bottom:14px;">
                <input type="text" class="text-input" id="checkoutCouponInput" placeholder="Promo code" value="${esc(state.appliedCoupon?.code || '')}" style="flex:1;" />
                <button type="button" class="btn btn-outline btn-sm" id="checkoutCouponBtn">Apply</button>
              </div>

              <div style="display:flex;flex-direction:column;gap:8px;font-size:14px;padding-bottom:12px;border-bottom:1px solid var(--border);">
                <div style="display:flex;justify-content:space-between;"><span class="muted">Subtotal</span><span class="mono">${money(totals.subtotal)}</span></div>
                ${totals.discount > 0 ? `<div style="display:flex;justify-content:space-between;color:var(--success);"><span>Promo (${esc(state.appliedCoupon.code)})</span><span class="mono">−${money(totals.discount)}</span></div>` : ''}
                <div style="display:flex;justify-content:space-between;"><span class="muted">Shipping (${shippingMethod})</span><span class="mono">${totals.shipping === 0 ? 'FREE' : money(totals.shipping)}</span></div>
                <div style="display:flex;justify-content:space-between;"><span class="muted">Tax (8%)</span><span class="mono">${money(totals.tax)}</span></div>
              </div>
              <div style="display:flex;justify-content:space-between;font-size:20px;font-weight:700;margin:14px 0 18px;">
                <span>Total</span>
                <span class="mono">${money(totals.total)}</span>
              </div>
              <button type="submit" class="btn btn-accent btn-block" id="placeOrderBtn">Place Order — ${money(totals.total)}</button>
              <p class="muted small" style="text-align:center;margin:10px 0 0;">Atomic inventory lock • Instant confirmation</p>
            </div>
          </form>
        </div>
      `;

      document.querySelectorAll('[data-fill-addr]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const a = state.addresses[Number(btn.dataset.fillAddr)];
          if (!a) return;
          document.getElementById('shipName').value = a.full_name;
          document.getElementById('shipPhone').value = a.phone;
          document.getElementById('shipStreet').value = a.street;
          document.getElementById('shipCity').value = a.city;
          document.getElementById('shipState').value = a.state;
          document.getElementById('shipZip').value = a.postal_code;
          document.getElementById('shipCountry').value = a.country;
        });
      });

      document.querySelectorAll('input[name="shippingSpeed"]').forEach((rad) => {
        rad.addEventListener('change', (e) => {
          shippingMethod = e.target.value;
          drawCheckout();
        });
      });

      document.querySelectorAll('[data-pay-method]').forEach((btn) => {
        btn.addEventListener('click', () => {
          paymentMethod = btn.dataset.payMethod;
          drawCheckout();
        });
      });

      document.getElementById('checkoutCouponBtn').addEventListener('click', async () => {
        await applyCouponCode(document.getElementById('checkoutCouponInput').value, state.cart.subtotal);
        drawCheckout();
      });

      document.getElementById('checkoutForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('placeOrderBtn');
        btn.disabled = true;
        btn.textContent = 'Processing Order...';
        try {
          const res = await VeloraAPI.placeOrder({
            shippingAddress: {
              full_name: document.getElementById('shipName').value,
              phone: document.getElementById('shipPhone').value,
              street: document.getElementById('shipStreet').value,
              city: document.getElementById('shipCity').value,
              state: document.getElementById('shipState').value,
              postal_code: document.getElementById('shipZip').value,
              country: document.getElementById('shipCountry').value,
            },
            shippingMethod,
            paymentMethod,
            couponCode: state.appliedCoupon?.code || '',
            notes: document.getElementById('orderNotes').value,
            saveAddress: document.getElementById('saveAddrCheck').checked,
          });
          VeloraStore.setCoupon(null);
          await VeloraStore.hydrateSession();
          renderOrderConfirmation(res.order);
        } catch (err) {
          toast(err.message, 'error');
          btn.disabled = false;
          btn.textContent = `Place Order — ${money(totals.total)}`;
        }
      });
    }

    drawCheckout();
  }

  function renderOrderConfirmation(order) {
    appRoot.innerHTML = `
      <div class="container" style="max-width:760px;padding:44px 24px;">
        <div class="panel" style="text-align:center;padding:40px 32px;">
          <div style="width:62px;height:62px;border-radius:50%;background:var(--success-soft);color:var(--success);display:inline-flex;align-items:center;justify-content:center;font-size:28px;margin-bottom:16px;">✓</div>
          <div class="hero-eyebrow" style="justify-content:center;">ORDER CONFIRMED</div>
          <h1 style="font-family:var(--font-serif);font-size:42px;font-weight:400;margin:0 0 8px;">Thank you for your order.</h1>
          <p class="muted">Order Reference: <strong class="mono" style="color:var(--text);">${esc(order.order_number)}</strong></p>

          <div style="text-align:left;margin:28px 0;padding:20px;background:var(--bg-studio);border-radius:var(--radius-md);">
            <div style="display:flex;justify-content:space-between;margin-bottom:10px;">
              <span>Shipping via <strong>${esc(order.shipping_method)}</strong></span>
              <span class="mono"><strong>${money(order.total)}</strong></span>
            </div>
            <div class="muted small">
              Delivering to: ${esc(order.shipping_address.full_name)}, ${esc(order.shipping_address.street)}, ${esc(order.shipping_address.city)}, ${esc(order.shipping_address.state)} ${esc(order.shipping_address.postal_code)}
            </div>
          </div>

          <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:12px;">
            <button class="btn btn-outline" id="confirmInvoiceBtn">Print / View Invoice</button>
            <a href="/orders" data-link="/orders" class="btn btn-primary">Track Order Status</a>
            <a href="/" data-link="/" class="btn btn-outline">Continue Shopping</a>
          </div>
        </div>
      </div>
    `;
    document.getElementById('confirmInvoiceBtn').addEventListener('click', () => openInvoiceModal(order));
  }

  function openInvoiceModal(order) {
    openModal(`
      <div>
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:24px;">
          <div>
            <div class="brand-wordmark" style="font-size:20px;">VELORA STUDIO</div>
            <div class="muted small">742 Valencia St, San Francisco, CA 94110</div>
          </div>
          <div style="text-align:right;">
            <div style="font-weight:700;">INVOICE</div>
            <div class="mono small">${esc(order.order_number)}</div>
            <div class="muted small">${new Date(order.created_at).toLocaleDateString()}</div>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:20px;padding:14px;background:var(--bg-studio);border-radius:10px;font-size:13.5px;">
          <div>
            <div class="muted small">Billed &amp; Shipped To:</div>
            <strong>${esc(order.shipping_address.full_name)}</strong><br/>
            ${esc(order.shipping_address.street)}<br/>
            ${esc(order.shipping_address.city)}, ${esc(order.shipping_address.state)} ${esc(order.shipping_address.postal_code)}
          </div>
          <div>
            <div class="muted small">Payment &amp; Status:</div>
            Method: <strong>${esc(order.payment_method)}</strong> (${esc(order.payment_status)})<br/>
            Shipping: <strong>${esc(order.shipping_method)}</strong><br/>
            Status: <strong>${esc(order.status)}</strong>
          </div>
        </div>
        <table class="data-table">
          <thead><tr><th>Item</th><th>Qty</th><th>Unit</th><th style="text-align:right;">Total</th></tr></thead>
          <tbody>
            ${order.items
              .map(
                (i) => `<tr>
                  <td><strong>${esc(i.product_name)}</strong> ${i.variant ? `<span class="muted small">(${esc(i.variant)})</span>` : ''}</td>
                  <td class="mono">${i.quantity}</td>
                  <td class="mono">${money(i.unit_price)}</td>
                  <td class="mono" style="text-align:right;">${money(i.unit_price * i.quantity)}</td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>
        <div style="max-width:260px;margin:18px 0 0 auto;font-size:14px;display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;justify-content:space-between;"><span class="muted">Subtotal</span><span class="mono">${money(order.subtotal)}</span></div>
          ${order.discount > 0 ? `<div style="display:flex;justify-content:space-between;color:var(--success);"><span>Discount</span><span class="mono">−${money(order.discount)}</span></div>` : ''}
          <div style="display:flex;justify-content:space-between;"><span class="muted">Shipping</span><span class="mono">${money(order.shipping_cost)}</span></div>
          <div style="display:flex;justify-content:space-between;"><span class="muted">Tax</span><span class="mono">${money(order.tax)}</span></div>
          <div style="display:flex;justify-content:space-between;font-weight:700;font-size:17px;border-top:1px solid var(--border);padding-top:8px;"><span>Total</span><span class="mono">${money(order.total)}</span></div>
        </div>
        <div class="no-print" style="margin-top:24px;display:flex;justify-content:flex-end;gap:10px;">
          <button class="btn btn-primary btn-sm" onclick="window.print()">Print / Save PDF</button>
        </div>
      </div>
    `);
  }

  async function renderOrdersPage() {
    if (!state.user) {
      appRoot.innerHTML = `
        <div class="container empty-state">
          <h1 style="font-family:var(--font-serif);font-size:38px;font-weight:400;">Order History &amp; Live Tracking</h1>
          <p class="muted">Sign in to inspect your orders, tracking milestones, and downloadable invoices.</p>
          <button class="btn btn-primary" id="ordersSignInBtn">Sign In</button>
        </div>
      `;
      document.getElementById('ordersSignInBtn').addEventListener('click', () => openAuthModal('login'));
      return;
    }

    appRoot.innerHTML = `<div class="container loading-state"><div class="spinner"></div><p>Loading your orders...</p></div>`;
    const { orders } = await VeloraAPI.getOrders();

    if (orders.length === 0) {
      appRoot.innerHTML = `
        <div class="container empty-state">
          <h2>No orders placed yet</h2>
          <p class="muted">Explore our collection to place your first order.</p>
          <a href="/shop" data-link="/shop" class="btn btn-primary">Shop Collection</a>
        </div>
      `;
      return;
    }

    const stages = ['Confirmed', 'Packed', 'Shipped', 'Delivered'];
    appRoot.innerHTML = `
      <div class="container">
        <div class="page-header">
          <h1>My Orders &amp; Tracking</h1>
          <p class="muted">${orders.length} ${orders.length === 1 ? 'order' : 'orders'} associated with ${esc(state.user.email)}</p>
        </div>
        ${orders
          .map((o) => {
            const stageIdx = stages.indexOf(o.status);
            const canCancel = o.status === 'Confirmed' || o.status === 'Packed';
            return `
            <div class="order-card">
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;align-items:center;">
                <div>
                  <span class="mono" style="font-weight:700;font-size:16px;">${esc(o.order_number)}</span>
                  <span class="muted small" style="margin-left:10px;">Placed ${new Date(o.created_at).toLocaleDateString()}</span>
                </div>
                <div style="display:flex;align-items:center;gap:12px;">
                  <span class="status-pill status-${esc(o.status)}">${esc(o.status)}</span>
                  <strong class="mono" style="font-size:16px;">${money(o.total)}</strong>
                </div>
              </div>

              ${
                o.status !== 'Cancelled'
                  ? `<div class="tracking-stepper">
                      ${stages
                        .map(
                          (st, idx) => `
                        <div class="track-step ${idx <= stageIdx ? 'done' : ''}">
                          <div class="track-dot">${idx <= stageIdx ? '✓' : idx + 1}</div>
                          <div>${st}</div>
                        </div>`
                        )
                        .join('')}
                    </div>`
                  : `<p class="small" style="color:var(--danger);margin:12px 0;">This order was cancelled and inventory has been restored.</p>`
              }

              <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;margin:14px 0;">
                ${o.items
                  .map(
                    (it) => `
                  <div style="display:flex;gap:10px;align-items:center;padding:10px;border:1px solid var(--border);border-radius:10px;">
                    <img src="${esc(it.product_image)}" style="width:52px;height:52px;border-radius:8px;object-fit:cover;" />
                    <div>
                      <div style="font-weight:600;font-size:13.5px;">${esc(it.product_name)}</div>
                      <div class="muted small">Qty ${it.quantity} × ${money(it.unit_price)} ${it.variant ? `• ${esc(it.variant)}` : ''}</div>
                    </div>
                  </div>`
                  )
                  .join('')}
              </div>

              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;padding-top:12px;border-top:1px solid var(--border);">
                <div class="muted small">Ship to: ${esc(o.shipping_address.street)}, ${esc(o.shipping_address.city)} • ${esc(o.payment_method)}</div>
                <div style="display:flex;gap:8px;">
                  <button class="btn btn-outline btn-sm" data-order-invoice="${o.id}">View Invoice</button>
                  <button class="btn btn-outline btn-sm" data-order-reorder="${o.id}">Reorder</button>
                  ${canCancel ? `<button class="btn btn-danger btn-sm" data-order-cancel="${o.id}">Cancel Order</button>` : ''}
                </div>
              </div>
            </div>`;
          })
          .join('')}
      </div>
    `;

    orders.forEach((o) => {
      document.querySelector(`[data-order-invoice="${o.id}"]`)?.addEventListener('click', () => openInvoiceModal(o));
      document.querySelector(`[data-order-reorder="${o.id}"]`)?.addEventListener('click', async () => {
        for (const it of o.items) {
          try {
            await VeloraStore.addToCart(it.product_id, it.quantity, it.variant);
          } catch {
            // ignore out of stock
          }
        }
        toast('Items added back to your bag!', 'success');
        openCartDrawer();
      });
      document.querySelector(`[data-order-cancel="${o.id}"]`)?.addEventListener('click', async () => {
        try {
          await VeloraAPI.cancelOrder(o.id);
          await VeloraStore.refreshCatalog();
          toast('Order cancelled and stock restored.');
          renderOrdersPage();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  }

  function renderWishlistPage() {
    appRoot.innerHTML = `
      <div class="container">
        <div class="page-header">
          <h1>Saved Wishlist</h1>
          <p class="muted">${state.wishlist.length} curated ${state.wishlist.length === 1 ? 'object' : 'objects'} saved for later</p>
        </div>
        ${
          state.wishlist.length === 0
            ? `<div class="empty-state">
                <h3>Your wishlist is empty</h3>
                <p class="muted">Tap the heart icon on any product to save it here.</p>
                <a href="/shop" data-link="/shop" class="btn btn-primary">Discover Objects</a>
              </div>`
            : `<div class="product-grid">${state.wishlist.map(renderProductCard).join('')}</div>`
        }
      </div>
    `;
  }

  function renderAccountPage() {
    if (!state.user) {
      appRoot.innerHTML = `
        <div class="container empty-state">
          <h1 style="font-family:var(--font-serif);font-size:38px;font-weight:400;">Your VELORA Account</h1>
          <p class="muted">Manage your profile, saved shipping addresses, and order history.</p>
          <button class="btn btn-primary" id="acctSignInBtn">Sign In / Register</button>
        </div>
      `;
      document.getElementById('acctSignInBtn').addEventListener('click', () => openAuthModal('login'));
      return;
    }

    appRoot.innerHTML = `
      <div class="container">
        <div class="page-header" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:14px;">
          <div>
            <h1>${esc(state.user.name)}</h1>
            <p class="muted">${esc(state.user.email)} &bull; Role: <strong style="text-transform:capitalize;">${esc(state.user.role)}</strong></p>
          </div>
          <div style="display:flex;gap:10px;">
            ${state.user.role === 'admin' ? `<a href="/admin" data-link="/admin" class="btn btn-accent btn-sm">Open Admin Studio</a>` : ''}
            <button class="btn btn-outline btn-sm" id="logoutBtn">Sign Out</button>
          </div>
        </div>

        <div class="two-col-layout">
          <div>
            <div class="panel">
              <h3>Profile Information</h3>
              <form id="profileForm">
                <div class="form-grid">
                  <div class="form-field">
                    <label>Full Name</label>
                    <input type="text" id="profName" value="${esc(state.user.name)}" required />
                  </div>
                  <div class="form-field">
                    <label>Phone Number</label>
                    <input type="tel" id="profPhone" value="${esc(state.user.phone || '')}" />
                  </div>
                </div>
                <button type="submit" class="btn btn-primary btn-sm">Save Profile</button>
              </form>
            </div>

            <div class="panel">
              <h3>Saved Shipping Addresses</h3>
              ${
                state.addresses.length === 0
                  ? `<p class="muted small">No saved addresses yet.</p>`
                  : state.addresses
                      .map(
                        (a) => `
                    <div style="display:flex;justify-content:space-between;align-items:center;padding:12px;border:1px solid var(--border);border-radius:10px;margin-bottom:10px;">
                      <div>
                        <strong>${esc(a.label)}</strong> ${a.is_default ? '<span class="verified-pill">Default</span>' : ''}
                        <div class="small muted">${esc(a.full_name)} • ${esc(a.street)}, ${esc(a.city)}, ${esc(a.state)} ${esc(a.postal_code)}</div>
                      </div>
                      <button class="btn btn-outline btn-sm" data-del-addr="${a.id}">Delete</button>
                    </div>`
                      )
                      .join('')
              }
              <form id="addAddressForm" style="margin-top:16px;padding-top:16px;border-top:1px solid var(--border);">
                <h4 style="margin:0 0 12px;">Add New Address</h4>
                <div class="form-grid">
                  <div class="form-field"><label>Label</label><input type="text" id="addrLabel" value="Home" required /></div>
                  <div class="form-field"><label>Recipient</label><input type="text" id="addrFull" value="${esc(state.user.name)}" required /></div>
                  <div class="form-field full"><label>Street</label><input type="text" id="addrStreet" required /></div>
                  <div class="form-field"><label>City</label><input type="text" id="addrCity" required /></div>
                  <div class="form-field"><label>State</label><input type="text" id="addrState" required /></div>
                  <div class="form-field"><label>ZIP Code</label><input type="text" id="addrZip" required /></div>
                  <div class="form-field"><label>Phone</label><input type="tel" id="addrPhone" value="${esc(state.user.phone || '')}" /></div>
                </div>
                <button type="submit" class="btn btn-outline btn-sm">Save Address</button>
              </form>
            </div>
          </div>

          <div class="panel">
            <h3>Security &amp; Password</h3>
            <form id="passwordForm">
              <div class="form-field"><label>Current Password</label><input type="password" id="currPwd" required /></div>
              <div class="form-field"><label>New Password</label><input type="password" id="newPwd" minlength="6" required /></div>
              <button type="submit" class="btn btn-primary btn-sm">Update Password</button>
            </form>
          </div>
        </div>
      </div>
    `;

    document.getElementById('logoutBtn').addEventListener('click', async () => {
      await VeloraStore.logout();
      toast('Signed out');
      navigate('/');
    });

    document.getElementById('profileForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await VeloraAPI.updateProfile({
          name: document.getElementById('profName').value,
          phone: document.getElementById('profPhone').value,
        });
        state.user = res.user;
        VeloraStore.notify();
        toast('Profile updated', 'success');
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    document.querySelectorAll('[data-del-addr]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await VeloraAPI.deleteAddress(btn.dataset.delAddr);
        await VeloraStore.hydrateSession();
        renderAccountPage();
      });
    });

    document.getElementById('addAddressForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await VeloraAPI.addAddress({
          label: document.getElementById('addrLabel').value,
          full_name: document.getElementById('addrFull').value,
          street: document.getElementById('addrStreet').value,
          city: document.getElementById('addrCity').value,
          state: document.getElementById('addrState').value,
          postal_code: document.getElementById('addrZip').value,
          phone: document.getElementById('addrPhone').value,
        });
        await VeloraStore.hydrateSession();
        toast('Address added', 'success');
        renderAccountPage();
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    document.getElementById('passwordForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await VeloraAPI.updatePassword({
          currentPassword: document.getElementById('currPwd').value,
          newPassword: document.getElementById('newPwd').value,
        });
        toast('Password updated successfully', 'success');
        e.target.reset();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }

  async function renderAdminPage() {
    if (!state.user || state.user.role !== 'admin') {
      appRoot.innerHTML = `
        <div class="container empty-state">
          <h2>Admin Access Required</h2>
          <p class="muted">Sign in with an administrator account to access VELORA Operations Studio.</p>
          <button class="btn btn-accent" id="adminQuickSignIn">Sign In as Demo Admin</button>
        </div>
      `;
      document.getElementById('adminQuickSignIn').addEventListener('click', async () => {
        await VeloraStore.login('admin@velora.studio', 'Admin123!');
        toast('Signed in as Elena Vance (Admin)', 'success');
        renderAdminPage();
      });
      return;
    }

    appRoot.innerHTML = `<div class="container loading-state"><div class="spinner"></div><p>Loading Admin Studio...</p></div>`;
    const [stats, ordersRes, couponsRes] = await Promise.all([
      VeloraAPI.adminStats(),
      VeloraAPI.adminOrders(),
      VeloraAPI.adminCoupons(),
    ]);

    let activeTab = 'products';
    const maxRev = Math.max(1, ...stats.categoryBreakdown.map((c) => c.revenue));

    function drawAdmin() {
      appRoot.innerHTML = `
        <div class="container">
          <div class="page-header" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:12px;">
            <div>
              <div class="hero-eyebrow" style="margin-bottom:4px;">OPERATIONS STUDIO</div>
              <h1>Admin Console</h1>
            </div>
            <button class="btn btn-primary btn-sm" id="openNewProductBtn">+ Add New Product</button>
          </div>

          <div class="kpi-grid">
            <div class="kpi-card"><div class="muted small">Gross Revenue</div><div class="kpi-value">${money(stats.kpis.revenue)}</div><div class="small muted">Excluding cancelled</div></div>
            <div class="kpi-card"><div class="muted small">Total Orders</div><div class="kpi-value">${stats.kpis.total_orders}</div><div class="small muted">${stats.kpis.pending_orders} awaiting dispatch</div></div>
            <div class="kpi-card"><div class="muted small">Registered Customers</div><div class="kpi-value">${stats.kpis.total_customers}</div><div class="small muted">Active member profiles</div></div>
            <div class="kpi-card"><div class="muted small">Catalog &amp; Alerts</div><div class="kpi-value">${stats.kpis.total_products}</div><div class="small" style="color:${stats.kpis.low_stock_count > 0 ? 'var(--warning)' : 'var(--success)'};">${stats.kpis.low_stock_count} low-stock SKUs</div></div>
          </div>

          <div class="panel">
            <h3>Category Revenue Breakdown</h3>
            <div style="display:grid;gap:10px;">
              ${stats.categoryBreakdown
                .map(
                  (c) => `
                <div style="display:grid;grid-template-columns:160px 1fr 90px;gap:12px;align-items:center;font-size:13.5px;">
                  <strong>${esc(c.category)}</strong>
                  <div class="progress-track" style="height:10px;">
                    <div class="progress-fill" style="width:${Math.round((c.revenue / maxRev) * 100)}%;"></div>
                  </div>
                  <span class="mono" style="text-align:right;">${money(c.revenue)}</span>
                </div>`
                )
                .join('')}
            </div>
          </div>

          <div class="tab-headers">
            <button class="tab-btn ${activeTab === 'products' ? 'active' : ''}" data-admin-tab="products">Inventory (${state.products.length})</button>
            <button class="tab-btn ${activeTab === 'orders' ? 'active' : ''}" data-admin-tab="orders">Orders (${ordersRes.orders.length})</button>
            <button class="tab-btn ${activeTab === 'coupons' ? 'active' : ''}" data-admin-tab="coupons">Promo Codes (${couponsRes.coupons.length})</button>
          </div>

          <div class="panel data-table-wrap">
            ${
              activeTab === 'products'
                ? `<table class="data-table">
                    <thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
                    <tbody>
                      ${state.products
                        .map(
                          (p) => `<tr>
                          <td><strong>${esc(p.name)}</strong></td>
                          <td class="mono">${esc(p.sku)}</td>
                          <td>${esc(p.category)}</td>
                          <td class="mono">${money(p.price)}</td>
                          <td class="mono" style="color:${p.stock <= 5 ? 'var(--danger)' : 'inherit'};font-weight:700;">${p.stock}</td>
                          <td>
                            <button class="btn btn-outline btn-sm" data-edit-prod="${p.id}">Edit</button>
                            <button class="btn btn-outline btn-sm" data-del-prod="${p.id}">Delete</button>
                          </td>
                        </tr>`
                        )
                        .join('')}
                    </tbody>
                  </table>`
                : activeTab === 'orders'
                ? `<table class="data-table">
                    <thead><tr><th>Order #</th><th>Customer</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead>
                    <tbody>
                      ${ordersRes.orders
                        .map(
                          (o) => `<tr>
                          <td class="mono"><strong>${esc(o.order_number)}</strong></td>
                          <td>${esc(o.customer_name || o.shipping_address?.full_name)}</td>
                          <td class="mono">${money(o.total)}</td>
                          <td>${esc(o.payment_method)}</td>
                          <td>
                            <select class="select-input" data-admin-order-status="${o.id}">
                              ${['Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled']
                                .map((st) => `<option value="${st}" ${o.status === st ? 'selected' : ''}>${st}</option>`)
                                .join('')}
                            </select>
                          </td>
                        </tr>`
                        )
                        .join('')}
                    </tbody>
                  </table>`
                : `<div>
                    <form id="newCouponForm" style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:18px;">
                      <input type="text" class="text-input" id="cCode" placeholder="CODE (e.g. FLASH20)" required />
                      <select class="select-input" id="cType"><option value="percent">Percent %</option><option value="fixed">Fixed $</option></select>
                      <input type="number" class="text-input" id="cValue" placeholder="Value" required style="width:100px;" />
                      <input type="number" class="text-input" id="cMin" placeholder="Min Order $" value="0" style="width:120px;" />
                      <input type="text" class="text-input" id="cDesc" placeholder="Description" style="flex:1;" />
                      <button type="submit" class="btn btn-primary btn-sm">Create Promo</button>
                    </form>
                    <table class="data-table">
                      <thead><tr><th>Code</th><th>Type</th><th>Value</th><th>Min Order</th><th>Uses</th><th>Description</th></tr></thead>
                      <tbody>
                        ${couponsRes.coupons
                          .map(
                            (c) => `<tr>
                            <td class="mono"><strong>${esc(c.code)}</strong></td>
                            <td>${esc(c.type)}</td>
                            <td class="mono">${c.value}</td>
                            <td class="mono">${money(c.min_order)}</td>
                            <td class="mono">${c.usage_count}</td>
                            <td>${esc(c.description)}</td>
                          </tr>`
                          )
                          .join('')}
                      </tbody>
                    </table>
                  </div>`
            }
          </div>
        </div>
      `;

      document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeTab = btn.dataset.adminTab;
          drawAdmin();
        });
      });

      document.getElementById('openNewProductBtn').addEventListener('click', () => openAdminProductModal(null));
      document.querySelectorAll('[data-edit-prod]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const prod = state.products.find((p) => p.id === Number(btn.dataset.editProd));
          openAdminProductModal(prod);
        });
      });
      document.querySelectorAll('[data-del-prod]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          await VeloraAPI.adminDeleteProduct(btn.dataset.delProd);
          await VeloraStore.hydrateSession();
          toast('Product removed or archived');
          renderAdminPage();
        });
      });

      document.querySelectorAll('[data-admin-order-status]').forEach((sel) => {
        sel.addEventListener('change', async (e) => {
          await VeloraAPI.adminUpdateOrderStatus(sel.dataset.adminOrderStatus, e.target.value);
          toast('Order status updated', 'success');
          renderAdminPage();
        });
      });

      document.getElementById('newCouponForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await VeloraAPI.adminCreateCoupon({
            code: document.getElementById('cCode').value,
            type: document.getElementById('cType').value,
            value: Number(document.getElementById('cValue').value),
            min_order: Number(document.getElementById('cMin').value),
            description: document.getElementById('cDesc').value,
          });
          toast('Promo code created', 'success');
          renderAdminPage();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    }

    drawAdmin();
  }

  function openAdminProductModal(product) {
    const isEdit = Boolean(product);
    openModal(`
      <h2 style="margin-top:0;">${isEdit ? 'Edit Product' : 'Create New Product'}</h2>
      <form id="adminProdForm">
        <div class="form-grid">
          <div class="form-field full"><label>Product Name</label><input type="text" id="apName" required value="${esc(product?.name || '')}" /></div>
          <div class="form-field full"><label>Subtitle</label><input type="text" id="apSub" value="${esc(product?.subtitle || '')}" /></div>
          <div class="form-field">
            <label>Category</label>
            <select id="apCat">
              ${['Audio & Tech', 'Workspace', 'Lighting & Living', 'Home & Kitchen', 'Carry & Timepieces']
                .map((c) => `<option value="${c}" ${product?.category === c ? 'selected' : ''}>${c}</option>`)
                .join('')}
            </select>
          </div>
          <div class="form-field"><label>Price ($)</label><input type="number" step="0.01" id="apPrice" required value="${product?.price || ''}" /></div>
          <div class="form-field"><label>Stock Qty</label><input type="number" id="apStock" required value="${product?.stock ?? 15}" /></div>
          <div class="form-field"><label>Badge</label><input type="text" id="apBadge" placeholder="New, Bestseller, Save..." value="${esc(product?.badge || 'New')}" /></div>
          <div class="form-field full"><label>Image URL</label><input type="text" id="apImage" required value="${esc(product?.image_url || '/images/prod-headphones.jpg')}" /></div>
          <div class="form-field full"><label>Description</label><textarea id="apDesc" rows="3" required>${esc(product?.description || '')}</textarea></div>
        </div>
        <button type="submit" class="btn btn-primary btn-block">${isEdit ? 'Save Changes' : 'Create Product'}</button>
      </form>
    `);

    document.getElementById('adminProdForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        name: document.getElementById('apName').value,
        subtitle: document.getElementById('apSub').value,
        category: document.getElementById('apCat').value,
        price: Number(document.getElementById('apPrice').value),
        stock: Number(document.getElementById('apStock').value),
        badge: document.getElementById('apBadge').value,
        image_url: document.getElementById('apImage').value,
        description: document.getElementById('apDesc').value,
      };
      try {
        if (isEdit) await VeloraAPI.adminUpdateProduct(product.id, payload);
        else await VeloraAPI.adminCreateProduct(payload);
        closeModal();
        await VeloraStore.hydrateSession();
        toast(isEdit ? 'Product updated' : 'Product created', 'success');
        renderAdminPage();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }

  // Auth Modal (Login & Register + 1-Click Demo Credentials)
  function openAuthModal(initialTab = 'login') {
    let tab = initialTab;
    function draw() {
      openModal(`
        <div>
          <div class="tab-headers" style="justify-content:center;margin-bottom:22px;">
            <button class="tab-btn ${tab === 'login' ? 'active' : ''}" data-auth-tab="login">Sign In</button>
            <button class="tab-btn ${tab === 'register' ? 'active' : ''}" data-auth-tab="register">Create Account</button>
          </div>
          ${
            tab === 'login'
              ? `<form id="authLoginForm">
                  <div class="form-field"><label>Email</label><input type="email" id="loginEmail" required placeholder="alex@velora.studio" /></div>
                  <div class="form-field"><label>Password</label><input type="password" id="loginPassword" required placeholder="••••••••" /></div>
                  <button type="submit" class="btn btn-primary btn-block">Sign In</button>
                </form>
                <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border);">
                  <div class="small muted" style="margin-bottom:10px;text-align:center;">Quick Demo Accounts (for instant exploration)</div>
                  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                    <button class="btn btn-outline btn-sm" id="demoCustomerBtn">Demo Customer</button>
                    <button class="btn btn-outline btn-sm" id="demoAdminBtn">Demo Admin</button>
                  </div>
                </div>`
              : `<form id="authRegisterForm">
                  <div class="form-field"><label>Full Name</label><input type="text" id="regName" required placeholder="Jordan Lee" /></div>
                  <div class="form-field"><label>Email</label><input type="email" id="regEmail" required placeholder="jordan@example.com" /></div>
                  <div class="form-field"><label>Phone (Optional)</label><input type="tel" id="regPhone" placeholder="+1 415 555 0140" /></div>
                  <div class="form-field"><label>Password (6+ chars)</label><input type="password" id="regPassword" minlength="6" required placeholder="Create password" /></div>
                  <button type="submit" class="btn btn-accent btn-block">Create VELORA Account</button>
                </form>`
          }
        </div>
      `);

      document.querySelectorAll('[data-auth-tab]').forEach((b) => {
        b.addEventListener('click', () => {
          tab = b.dataset.authTab;
          draw();
        });
      });

      document.getElementById('authLoginForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const user = await VeloraStore.login(
            document.getElementById('loginEmail').value,
            document.getElementById('loginPassword').value
          );
          closeModal();
          toast(`Welcome back, ${user.name}!`, 'success');
          renderRoute();
        } catch (err) {
          toast(err.message, 'error');
        }
      });

      document.getElementById('demoCustomerBtn')?.addEventListener('click', async () => {
        const user = await VeloraStore.login('alex@velora.studio', 'Customer123!');
        closeModal();
        toast(`Signed in as ${user.name}`, 'success');
        renderRoute();
      });

      document.getElementById('demoAdminBtn')?.addEventListener('click', async () => {
        const user = await VeloraStore.login('admin@velora.studio', 'Admin123!');
        closeModal();
        toast(`Signed in as ${user.name}`, 'success');
        renderRoute();
      });

      document.getElementById('authRegisterForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const user = await VeloraStore.register(
            document.getElementById('regName').value,
            document.getElementById('regEmail').value,
            document.getElementById('regPassword').value,
            document.getElementById('regPhone').value
          );
          closeModal();
          toast(`Welcome to VELORA, ${user.name}!`, 'success');
          renderRoute();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    }
    draw();
  }

  function openQuickViewModal(productId) {
    const product = state.products.find((p) => p.id === productId);
    if (!product) return;
    openModal(`
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;align-items:center;">
        <div style="background:var(--bg-studio);border-radius:14px;overflow:hidden;aspect-ratio:1/1;">
          <img src="${esc(product.image_url)}" alt="${esc(product.name)}" style="width:100%;height:100%;object-fit:cover;" />
        </div>
        <div>
          <div class="product-card-cat">${esc(product.category)}</div>
          <h2 style="font-family:var(--font-serif);font-size:30px;font-weight:400;margin:4px 0 8px;">${esc(product.name)}</h2>
          <div class="mono" style="font-size:20px;font-weight:700;margin-bottom:10px;">${money(product.price)}</div>
          <p class="muted small" style="margin-bottom:18px;">${esc(product.description)}</p>
          <div style="display:flex;gap:10px;">
            <button class="btn btn-primary btn-sm" id="qvAddBtn" ${product.stock <= 0 ? 'disabled' : ''}>Add to Bag</button>
            <button class="btn btn-outline btn-sm" id="qvDetailsBtn">Full Details &rarr;</button>
          </div>
        </div>
      </div>
    `);
    document.getElementById('qvAddBtn').addEventListener('click', async () => {
      await VeloraStore.addToCart(product.id, 1);
      closeModal();
      toast(`Added ${product.name} to bag`, 'success');
      openCartDrawer();
    });
    document.getElementById('qvDetailsBtn').addEventListener('click', () => {
      closeModal();
      navigate(`/product/${product.slug}`);
    });
  }

  function openCompareModal() {
    const items = state.compareIds
      .map((id) => state.products.find((p) => p.id === id))
      .filter(Boolean);
    if (items.length === 0) return;

    openModal(`
      <h2 style="margin-top:0;">Compare Objects (${items.length}/3)</h2>
      <div class="data-table-wrap">
        <table class="compare-table">
          <thead>
            <tr>
              <th>Feature</th>
              ${items
                .map(
                  (p) => `<th>
                  <img src="${esc(p.image_url)}" style="width:84px;height:84px;object-fit:cover;border-radius:10px;margin-bottom:8px;" />
                  <div>${esc(p.name)}</div>
                </th>`
                )
                .join('')}
            </tr>
          </thead>
          <tbody>
            <tr><td class="muted">Price</td>${items.map((p) => `<td class="mono"><strong>${money(p.price)}</strong></td>`).join('')}</tr>
            <tr><td class="muted">Category</td>${items.map((p) => `<td>${esc(p.category)}</td>`).join('')}</tr>
            <tr><td class="muted">Rating</td>${items.map((p) => `<td>★ ${Number(p.rating_avg).toFixed(1)} (${p.review_count})</td>`).join('')}</tr>
            <tr><td class="muted">Availability</td>${items.map((p) => `<td>${p.stock > 0 ? `${p.stock} in stock` : 'Sold out'}</td>`).join('')}</tr>
            <tr><td class="muted">Brand</td>${items.map((p) => `<td>${esc(p.brand)}</td>`).join('')}</tr>
            <tr>
              <td></td>
              ${items
                .map(
                  (p) => `<td>
                  <button class="btn btn-primary btn-sm" data-cmp-add="${p.id}">Add to Bag</button>
                  <button class="btn btn-outline btn-sm" data-cmp-rem="${p.id}" style="margin-top:6px;">Remove</button>
                </td>`
                )
                .join('')}
            </tr>
          </tbody>
        </table>
      </div>
    `);

    document.querySelectorAll('[data-cmp-add]').forEach((b) => {
      b.addEventListener('click', async () => {
        await VeloraStore.addToCart(Number(b.dataset.cmpAdd), 1);
        toast('Added to bag', 'success');
      });
    });
    document.querySelectorAll('[data-cmp-rem]').forEach((b) => {
      b.addEventListener('click', () => {
        VeloraStore.toggleCompare(Number(b.dataset.cmpRem));
        if (state.compareIds.length === 0) closeModal();
        else openCompareModal();
      });
    });
  }

  // Router
  function renderRoute() {
    syncHeaderUI();
    const path = window.location.pathname;
    if (path === '/' || path === '') {
      renderHomeOrShop(false);
    } else if (path === '/shop') {
      renderHomeOrShop(true);
    } else if (path.startsWith('/product/')) {
      const slug = path.replace('/product/', '');
      renderProductDetail(slug);
    } else if (path === '/cart') {
      renderCartPage();
    } else if (path === '/checkout') {
      renderCheckoutPage();
    } else if (path === '/orders') {
      renderOrdersPage();
    } else if (path === '/wishlist') {
      renderWishlistPage();
    } else if (path === '/account') {
      renderAccountPage();
    } else if (path === '/admin') {
      renderAdminPage();
    } else {
      renderHomeOrShop(false);
    }
  }

  // Global Event Delegation
  document.addEventListener('click', async (e) => {
    const link = e.target.closest('a[data-link]');
    if (link) {
      e.preventDefault();
      navigate(link.getAttribute('data-link'));
      return;
    }

    const catLink = e.target.closest('[data-category-link]');
    if (catLink) {
      e.preventDefault();
      state.filters.category = catLink.getAttribute('data-category-link');
      navigate('/shop');
      return;
    }

    const copyBtn = e.target.closest('[data-copy-code]');
    if (copyBtn) {
      const code = copyBtn.getAttribute('data-copy-code');
      navigator.clipboard?.writeText(code).catch(() => {});
      toast(`Promo code ${code} copied! Apply at checkout.`, 'success');
      return;
    }

    const actionBtn = e.target.closest('[data-action]');
    if (actionBtn) {
      const id = Number(actionBtn.dataset.id);
      const act = actionBtn.dataset.action;
      if (act === 'add-cart') {
        try {
          await VeloraStore.addToCart(id, 1);
          toast('Added to your bag', 'success');
          openCartDrawer();
        } catch (err) {
          toast(err.message, 'error');
        }
      } else if (act === 'wish') {
        const saved = await VeloraStore.toggleWishlist(id);
        toast(saved ? 'Saved to wishlist' : 'Removed from wishlist');
        if (window.location.pathname === '/wishlist' || window.location.pathname === '/' || window.location.pathname === '/shop') {
          renderRoute();
        }
      } else if (act === 'quickview') {
        openQuickViewModal(id);
      } else if (act === 'compare') {
        const added = VeloraStore.toggleCompare(id);
        toast(added ? 'Added to comparison tray' : 'Removed from comparison');
        renderRoute();
      }
      return;
    }

    // Cart Drawer / Page Quantity Controls
    const incBtn = e.target.closest('[data-cart-inc]');
    if (incBtn) {
      const id = incBtn.dataset.cartInc;
      const qty = Number(incBtn.dataset.qty);
      const stock = Number(incBtn.dataset.stock);
      if (qty >= stock) {
        toast(`Only ${stock} available in stock.`);
        return;
      }
      await VeloraStore.updateCartQty(id, qty + 1);
      if (window.location.pathname === '/cart') renderCartPage();
      return;
    }

    const decBtn = e.target.closest('[data-cart-dec]');
    if (decBtn) {
      const id = decBtn.dataset.cartDec;
      const qty = Number(decBtn.dataset.qty);
      await VeloraStore.updateCartQty(id, qty - 1);
      if (window.location.pathname === '/cart') renderCartPage();
      return;
    }

    const remBtn = e.target.closest('[data-cart-remove]');
    if (remBtn) {
      await VeloraStore.removeCartItem(remBtn.dataset.cartRemove);
      if (window.location.pathname === '/cart') renderCartPage();
      return;
    }
  });

  // Search Bar Live Dropdown
  let searchTimer = null;
  searchInput.addEventListener('input', (e) => {
    const val = e.target.value.trim();
    clearTimeout(searchTimer);
    if (!val) {
      searchDropdown.classList.add('hidden');
      state.filters.q = '';
      if (window.location.pathname === '/' || window.location.pathname === '/shop') renderRoute();
      return;
    }
    searchTimer = setTimeout(() => {
      const matches = state.products
        .filter(
          (p) =>
            p.name.toLowerCase().includes(val.toLowerCase()) ||
            p.category.toLowerCase().includes(val.toLowerCase())
        )
        .slice(0, 5);
      if (matches.length === 0) {
        searchDropdown.innerHTML = `<div style="padding:12px 14px;" class="muted small">No matches for "${esc(val)}"</div>`;
      } else {
        searchDropdown.innerHTML = matches
          .map(
            (m) => `
          <a href="/product/${esc(m.slug)}" class="search-hit" data-search-slug="${esc(m.slug)}">
            <img src="${esc(m.image_url)}" alt="${esc(m.name)}" />
            <div class="search-hit-info">
              <div class="search-hit-name">${esc(m.name)}</div>
              <div class="search-hit-meta">${esc(m.category)} &bull; ${money(m.price)}</div>
            </div>
          </a>`
          )
          .join('');
      }
      searchDropdown.classList.remove('hidden');
    }, 150);
  });

  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      state.filters.q = searchInput.value.trim();
      searchDropdown.classList.add('hidden');
      navigate('/shop');
    }
  });

  searchDropdown.addEventListener('click', (e) => {
    const hit = e.target.closest('[data-search-slug]');
    if (hit) {
      e.preventDefault();
      searchDropdown.classList.add('hidden');
      navigate(`/product/${hit.dataset.searchSlug}`);
    }
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.header-search')) searchDropdown.classList.add('hidden');
  });

  // Header Controls
  document.getElementById('closeAnnouncement').addEventListener('click', () => {
    document.getElementById('announcementBar').classList.add('hidden');
  });
  document.getElementById('themeToggleBtn').addEventListener('click', () => VeloraStore.toggleTheme());
  document.getElementById('cartTriggerBtn').addEventListener('click', openCartDrawer);
  document.getElementById('closeCartDrawer').addEventListener('click', closeCartDrawer);
  cartBackdrop.addEventListener('click', closeCartDrawer);
  document.getElementById('mobileMenuBtn').addEventListener('click', openMobileNav);
  document.getElementById('closeMobileNav').addEventListener('click', closeMobileNav);
  mobileNavBackdrop.addEventListener('click', closeMobileNav);
  document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeModal();
  });
  document.getElementById('compareTriggerBtn').addEventListener('click', openCompareModal);
  document.getElementById('accountHeaderBtn').addEventListener('click', () => {
    if (state.user) navigate('/account');
    else openAuthModal('login');
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal();
      closeCartDrawer();
      closeMobileNav();
      searchDropdown.classList.add('hidden');
    }
    if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
      e.preventDefault();
      searchInput.focus();
    }
  });

  window.addEventListener('popstate', renderRoute);

  // Boot
  (async function init() {
    VeloraStore.initTheme();
    try {
      await VeloraStore.hydrateSession();
      renderRoute();
    } catch (err) {
      appRoot.innerHTML = `<div class="container empty-state"><h2>Unable to connect to VELORA server</h2><p class="muted">${esc(err.message)}</p></div>`;
    }
  })();
})();
