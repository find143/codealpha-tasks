// Reactive State Store (handles Guest + Authenticated Cart, Wishlist, Compare, Recently Viewed, Theme)
window.VeloraStore = (() => {
  const LS_CART = 'velora_guest_cart_v1';
  const LS_WISHLIST = 'velora_guest_wishlist_v1';
  const LS_RECENT = 'velora_recent_products_v1';
  const LS_COMPARE = 'velora_compare_v1';
  const LS_COUPON = 'velora_applied_coupon_v1';
  const LS_THEME = 'velora_theme_v1';

  const state = {
    user: null,
    addresses: [],
    products: [],
    categories: [],
    cart: { items: [], subtotal: 0, itemCount: 0 },
    wishlist: [],
    compareIds: JSON.parse(localStorage.getItem(LS_COMPARE) || '[]'),
    recentIds: JSON.parse(localStorage.getItem(LS_RECENT) || '[]'),
    appliedCoupon: JSON.parse(localStorage.getItem(LS_COUPON) || 'null'),
    filters: {
      q: '',
      category: 'All',
      priceBand: 'all',
      inStock: false,
      sort: 'featured',
    },
  };

  const listeners = new Set();

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function notify() {
    listeners.forEach((fn) => fn(state));
  }

  function getGuestCartRaw() {
    try {
      return JSON.parse(localStorage.getItem(LS_CART) || '[]');
    } catch {
      return [];
    }
  }

  function saveGuestCartRaw(items) {
    localStorage.setItem(LS_CART, JSON.stringify(items));
  }

  function recomputeGuestCart() {
    const raw = getGuestCartRaw();
    const items = raw
      .map((entry) => {
        const product = state.products.find((p) => p.id === entry.product_id);
        if (!product) return null;
        return {
          id: `${entry.product_id}::${entry.variant || ''}`,
          product_id: product.id,
          variant: entry.variant || '',
          quantity: Math.min(product.stock || 1, Math.max(1, entry.quantity)),
          name: product.name,
          slug: product.slug,
          price: product.price,
          compare_at_price: product.compare_at_price,
          image_url: product.image_url,
          stock: product.stock,
          category: product.category,
          brand: product.brand,
        };
      })
      .filter(Boolean);

    const subtotal =
      Math.round(items.reduce((sum, i) => sum + i.price * i.quantity, 0) * 100) / 100;
    const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
    state.cart = { items, subtotal, itemCount };
  }

  async function hydrateSession() {
    // Load products first so guest cart / wishlist can hydrate
    const catalog = await VeloraAPI.getProducts({ limit: 100 });
    state.products = catalog.products;
    state.categories = catalog.categories;

    try {
      const meData = await VeloraAPI.me();
      state.user = meData.user;
      state.addresses = meData.addresses || [];
    } catch {
      state.user = null;
      state.addresses = [];
    }

    if (state.user) {
      const [cartData, wishData] = await Promise.all([
        VeloraAPI.getCart(),
        VeloraAPI.getWishlist(),
      ]);
      state.cart = cartData;
      state.wishlist = wishData.items || [];
    } else {
      recomputeGuestCart();
      const guestWishIds = JSON.parse(localStorage.getItem(LS_WISHLIST) || '[]');
      state.wishlist = state.products.filter((p) => guestWishIds.includes(p.id));
    }

    notify();
  }

  async function refreshCatalog(params = {}) {
    const data = await VeloraAPI.getProducts(params);
    if (!params.q && (!params.category || params.category === 'All') && !params.minPrice && !params.maxPrice) {
      state.products = data.products;
      state.categories = data.categories;
    }
    return data;
  }

  async function addToCart(productId, quantity = 1, variant = '') {
    const product = state.products.find((p) => p.id === productId);
    const defaultVariant =
      variant || (product && product.variants && product.variants[0] ? product.variants[0].name : '');

    if (state.user) {
      state.cart = await VeloraAPI.addToCart({ productId, quantity, variant: defaultVariant });
    } else {
      if (!product || product.stock <= 0) {
        throw new Error('This product is currently out of stock.');
      }
      const raw = getGuestCartRaw();
      const existing = raw.find(
        (r) => r.product_id === productId && (r.variant || '') === defaultVariant
      );
      if (existing) {
        existing.quantity = Math.min(product.stock, existing.quantity + quantity);
      } else {
        raw.push({
          product_id: productId,
          variant: defaultVariant,
          quantity: Math.min(product.stock, quantity),
        });
      }
      saveGuestCartRaw(raw);
      recomputeGuestCart();
    }
    notify();
    return state.cart;
  }

  async function updateCartQty(itemId, quantity) {
    if (state.user) {
      state.cart = await VeloraAPI.updateCartItem(itemId, quantity);
    } else {
      const [pidStr, ...vParts] = String(itemId).split('::');
      const pid = Number(pidStr);
      const variant = vParts.join('::');
      let raw = getGuestCartRaw();
      if (quantity <= 0) {
        raw = raw.filter((r) => !(r.product_id === pid && (r.variant || '') === variant));
      } else {
        const target = raw.find((r) => r.product_id === pid && (r.variant || '') === variant);
        if (target) target.quantity = quantity;
      }
      saveGuestCartRaw(raw);
      recomputeGuestCart();
    }
    notify();
  }

  async function removeCartItem(itemId) {
    if (state.user) {
      state.cart = await VeloraAPI.removeCartItem(itemId);
    } else {
      const [pidStr, ...vParts] = String(itemId).split('::');
      const pid = Number(pidStr);
      const variant = vParts.join('::');
      const raw = getGuestCartRaw().filter(
        (r) => !(r.product_id === pid && (r.variant || '') === variant)
      );
      saveGuestCartRaw(raw);
      recomputeGuestCart();
    }
    notify();
  }

  async function toggleWishlist(productId) {
    if (state.user) {
      const res = await VeloraAPI.toggleWishlist(productId);
      state.wishlist = res.items || [];
      notify();
      return res.saved;
    } else {
      let ids = JSON.parse(localStorage.getItem(LS_WISHLIST) || '[]');
      let saved;
      if (ids.includes(productId)) {
        ids = ids.filter((id) => id !== productId);
        saved = false;
      } else {
        ids.push(productId);
        saved = true;
      }
      localStorage.setItem(LS_WISHLIST, JSON.stringify(ids));
      state.wishlist = state.products.filter((p) => ids.includes(p.id));
      notify();
      return saved;
    }
  }

  function isWishlisted(productId) {
    return state.wishlist.some((p) => p.id === productId);
  }

  function toggleCompare(productId) {
    if (state.compareIds.includes(productId)) {
      state.compareIds = state.compareIds.filter((id) => id !== productId);
    } else {
      if (state.compareIds.length >= 3) {
        state.compareIds = [...state.compareIds.slice(1), productId];
      } else {
        state.compareIds = [...state.compareIds, productId];
      }
    }
    localStorage.setItem(LS_COMPARE, JSON.stringify(state.compareIds));
    notify();
    return state.compareIds.includes(productId);
  }

  function recordViewed(productId) {
    const next = [productId, ...state.recentIds.filter((id) => id !== productId)].slice(0, 6);
    state.recentIds = next;
    localStorage.setItem(LS_RECENT, JSON.stringify(next));
  }

  function setCoupon(couponObj) {
    state.appliedCoupon = couponObj;
    if (couponObj) {
      localStorage.setItem(LS_COUPON, JSON.stringify(couponObj));
    } else {
      localStorage.removeItem(LS_COUPON);
    }
    notify();
  }

  async function login(email, password) {
    const guestCart = getGuestCartRaw();
    const res = await VeloraAPI.login({ email, password, guestCart });
    saveGuestCartRaw([]);
    await hydrateSession();
    return res.user;
  }

  async function register(name, email, password, phone) {
    const guestCart = getGuestCartRaw();
    const res = await VeloraAPI.register({ name, email, password, phone, guestCart });
    saveGuestCartRaw([]);
    await hydrateSession();
    return res.user;
  }

  async function logout() {
    await VeloraAPI.logout();
    state.user = null;
    state.addresses = [];
    state.cart = { items: [], subtotal: 0, itemCount: 0 };
    state.wishlist = [];
    notify();
  }

  function initTheme() {
    const saved = localStorage.getItem(LS_THEME) || 'light';
    document.documentElement.setAttribute('data-theme', saved);
    return saved;
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(LS_THEME, next);
    notify();
    return next;
  }

  return {
    state,
    subscribe,
    notify,
    hydrateSession,
    refreshCatalog,
    addToCart,
    updateCartQty,
    removeCartItem,
    toggleWishlist,
    isWishlisted,
    toggleCompare,
    recordViewed,
    setCoupon,
    login,
    register,
    logout,
    initTheme,
    toggleTheme,
  };
})();
