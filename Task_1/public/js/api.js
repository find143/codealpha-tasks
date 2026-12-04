// API Client for VELORA E-Commerce Backend
window.VeloraAPI = (() => {
  async function request(path, options = {}) {
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      credentials: 'same-origin',
      ...options,
    };

    const res = await fetch(path, config);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  return {
    // Auth & Account
    me: () => request('/api/auth/me'),
    login: (payload) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
    register: (payload) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
    logout: () => request('/api/auth/logout', { method: 'POST' }),
    updateProfile: (payload) => request('/api/auth/profile', { method: 'PUT', body: JSON.stringify(payload) }),
    updatePassword: (payload) => request('/api/auth/password', { method: 'PUT', body: JSON.stringify(payload) }),
    addAddress: (payload) => request('/api/auth/addresses', { method: 'POST', body: JSON.stringify(payload) }),
    deleteAddress: (id) => request(`/api/auth/addresses/${id}`, { method: 'DELETE' }),

    // Products & Reviews
    getProducts: (params = {}) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.set(k, v);
      });
      const query = qs.toString();
      return request(`/api/products${query ? '?' + query : ''}`);
    },
    getProduct: (idOrSlug) => request(`/api/products/${encodeURIComponent(idOrSlug)}`),
    addReview: (productId, payload) =>
      request(`/api/products/${productId}/reviews`, { method: 'POST', body: JSON.stringify(payload) }),

    // Cart & Coupons
    getCart: () => request('/api/cart'),
    addToCart: (payload) => request('/api/cart/items', { method: 'POST', body: JSON.stringify(payload) }),
    updateCartItem: (id, quantity) =>
      request(`/api/cart/items/${id}`, { method: 'PATCH', body: JSON.stringify({ quantity }) }),
    removeCartItem: (id) => request(`/api/cart/items/${id}`, { method: 'DELETE' }),
    clearCart: () => request('/api/cart', { method: 'DELETE' }),
    validateCoupon: (payload) =>
      request('/api/cart/coupon', { method: 'POST', body: JSON.stringify(payload) }),

    // Wishlist
    getWishlist: () => request('/api/wishlist'),
    toggleWishlist: (productId) =>
      request('/api/wishlist/toggle', { method: 'POST', body: JSON.stringify({ productId }) }),

    // Orders
    getOrders: () => request('/api/orders'),
    getOrder: (idOrNumber) => request(`/api/orders/${encodeURIComponent(idOrNumber)}`),
    placeOrder: (payload) => request('/api/orders', { method: 'POST', body: JSON.stringify(payload) }),
    cancelOrder: (id) => request(`/api/orders/${id}/cancel`, { method: 'POST' }),

    // Newsletter
    subscribeNewsletter: (email) =>
      request('/api/newsletter', { method: 'POST', body: JSON.stringify({ email }) }),

    // Admin
    adminStats: () => request('/api/admin/stats'),
    adminOrders: () => request('/api/admin/orders'),
    adminUpdateOrderStatus: (id, status) =>
      request(`/api/admin/orders/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    adminCreateProduct: (payload) =>
      request('/api/admin/products', { method: 'POST', body: JSON.stringify(payload) }),
    adminUpdateProduct: (id, payload) =>
      request(`/api/admin/products/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
    adminDeleteProduct: (id) => request(`/api/admin/products/${id}`, { method: 'DELETE' }),
    adminCoupons: () => request('/api/admin/coupons'),
    adminCreateCoupon: (payload) =>
      request('/api/admin/coupons', { method: 'POST', body: JSON.stringify(payload) }),
  };
})();
