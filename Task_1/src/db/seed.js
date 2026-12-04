const { initDatabase, getDb } = require('./database');
const { hashPassword } = require('../utils/auth');

const PRODUCTS = [
  {
    slug: 'obsidian-anc-headphones',
    name: 'Obsidian ANC Studio Headphones',
    subtitle: '40mm beryllium drivers, hybrid 45dB noise cancellation & 48-hour battery.',
    description:
      'Engineered with CNC-milled anodized aluminum yokes and memory-foam lambskin ear cushions, the Obsidian Studio Headphones deliver reference-grade acoustic clarity with adaptive hybrid active noise cancellation and multipoint Bluetooth 5.4.',
    category: 'Audio & Tech',
    brand: 'VELORA Acoustics',
    price: 349.0,
    compare_at_price: 399.0,
    stock: 18,
    sku: 'VLR-AUD-001',
    image_url: '/images/prod-headphones.jpg',
    gallery: ['/images/prod-headphones.jpg', '/images/hero-banner.jpg'],
    variants: [
      { name: 'Matte Obsidian', hex: '#1F1F23' },
      { name: 'Brushed Silver', hex: '#D4D4D8' },
      { name: 'Warm Bronze', hex: '#9A6338' },
    ],
    specs: {
      Drivers: '40mm Custom Beryllium Dynamic',
      'Noise Cancellation': 'Hybrid Adaptive ANC (up to 45dB)',
      Battery: '48 Hours (ANC On) / USB-C Fast Charge',
      Connectivity: 'Bluetooth 5.4 + Lossless USB-C Audio',
      Weight: '285g',
      Warranty: '2-Year Studio Warranty',
    },
    badge: 'Bestseller',
    featured: 1,
  },
  {
    slug: 'kinetix-75-mechanical-keyboard',
    name: 'Kinetix 75% Aluminum Keyboard',
    subtitle: 'Gasket-mounted CNC space-gray chassis with hot-swap tactile switches & brass knob.',
    description:
      'Machined from a solid billet of 6063 space-gray aluminum, the Kinetix 75% combines a damped silicone gasket mount, dye-sub PBT keycaps, programmable knurled brass rotary encoder, and tri-mode wireless connectivity.',
    category: 'Workspace',
    brand: 'VELORA Input',
    price: 219.0,
    compare_at_price: null,
    stock: 15,
    sku: 'VLR-WRK-002',
    image_url: '/images/prod-keyboard.jpg',
    gallery: ['/images/prod-keyboard.jpg', '/images/hero-banner.jpg'],
    variants: [
      { name: 'Space Gray / Cream PBT', hex: '#52525B' },
      { name: 'Obsidian / Slate', hex: '#18181B' },
    ],
    specs: {
      Layout: '75% Compact (82 Keys + Rotary Encoder)',
      Chassis: 'CNC Anodized 6063 Aluminum',
      Switches: 'Hot-Swappable Tactile (Lubed)',
      Connectivity: '2.4GHz / Bluetooth 5.2 / USB-C',
      Battery: '4000mAh (Up to 180h Backlight Off)',
      Weight: '1.42 kg',
    },
    badge: 'Bestseller',
    featured: 1,
  },
  {
    slug: 'lumina-architectural-desk-lamp',
    name: 'Lumina Brass & Charcoal Desk Lamp',
    subtitle: 'High-CRI 97+ stepless dimming architectural light with brushed brass articulation.',
    description:
      'A sculptural study in balance and warm illumination. Lumina pairs a weighted matte charcoal aluminum base with precision-turned brushed brass joints and a flicker-free 2700K–4500K optical diffuser ideal for studio work or evening reading.',
    category: 'Lighting & Living',
    brand: 'VELORA Atelier',
    price: 245.0,
    compare_at_price: 285.0,
    stock: 9,
    sku: 'VLR-LGT-003',
    image_url: '/images/prod-lamp.jpg',
    gallery: ['/images/prod-lamp.jpg', '/images/hero-banner.jpg'],
    variants: [
      { name: 'Charcoal & Brass', hex: '#B47B38' },
      { name: 'Matte Black & Steel', hex: '#27272A' },
    ],
    specs: {
      Luminance: '850 Lumens Stepless Touch Dimmer',
      'Color Rendering': 'CRI 97+ Museum Grade',
      'Color Temp': '2700K Warm – 4500K Daylight',
      Materials: 'Anodized Aluminum & Solid Brass',
      Dimensions: '440mm H × 180mm Base',
    },
    badge: 'Limited',
    featured: 1,
  },
  {
    slug: 'atelier-ceramic-pourover-kettle',
    name: 'Atelier Ceramic Pour-Over Kettle',
    subtitle: 'Precision gooseneck spout, sculpted American walnut handle & matte stoneware glaze.',
    description:
      'Designed for deliberate morning rituals. The Atelier Kettle features a hand-finished matte ceramic-coated stainless body, balanced solid walnut handle, and tapered gooseneck spout for steady laminar flow.',
    category: 'Home & Kitchen',
    brand: 'VELORA Kitchen',
    price: 128.0,
    compare_at_price: null,
    stock: 22,
    sku: 'VLR-KIT-004',
    image_url: '/images/prod-kettle.jpg',
    gallery: ['/images/prod-kettle.jpg'],
    variants: [
      { name: 'Charcoal & Walnut', hex: '#27272A' },
      { name: 'Warm Sand & Oak', hex: '#D6CFC2' },
    ],
    specs: {
      Capacity: '900 ml',
      Material: '304 Stainless Steel (Matte Ceramic Coat)',
      Handle: 'Kiln-Dried American Walnut',
      Compatibility: 'Induction, Gas, Electric',
      Weight: '690g',
    },
    badge: '',
    featured: 1,
  },
  {
    slug: 'aether-cylindrical-hifi-speaker',
    name: 'Aether Cylindrical Hi-Fi Speaker',
    subtitle: '360-degree omnidirectional acoustic field wrapped in heather-oatmeal weave & walnut.',
    description:
      'Aether fills the room with effortless warmth via dual opposing subwoofers and a 360-degree silk-dome tweeter array. Wrapped in acoustically transparent Danish wool blend with a solid walnut crown.',
    category: 'Audio & Tech',
    brand: 'VELORA Acoustics',
    price: 289.0,
    compare_at_price: null,
    stock: 12,
    sku: 'VLR-AUD-005',
    image_url: '/images/prod-speaker.jpg',
    gallery: ['/images/prod-speaker.jpg'],
    variants: [
      { name: 'Oatmeal & Walnut', hex: '#D5CBB8' },
      { name: 'Charcoal & Ash', hex: '#3F3F46' },
    ],
    specs: {
      Output: '90W Class-D Bi-Amplified',
      Streaming: 'AirPlay 2, Spotify Connect, Bluetooth 5.3',
      Materials: 'Kvadrat Wool Fabric & Solid Walnut',
      Dimensions: '215mm H × 145mm Diameter',
    },
    badge: 'New',
    featured: 1,
  },
  {
    slug: 'nomad-architectural-backpack',
    name: 'Nomad Commuter Backpack 22L',
    subtitle: 'Weatherproof 1680D ballistic nylon with vegetable-tanned cognac leather trim.',
    description:
      'Built for daily transit and short flights alike. Features a suspended 16-inch laptop vault, magnetic quick-access top pocket, luggage pass-through, and water-resistant YKK AquaGuard zippers.',
    category: 'Carry & Timepieces',
    brand: 'VELORA Carry',
    price: 210.0,
    compare_at_price: null,
    stock: 11,
    sku: 'VLR-CRY-006',
    image_url: '/images/prod-backpack.jpg',
    gallery: ['/images/prod-backpack.jpg'],
    variants: [
      { name: 'Charcoal & Cognac', hex: '#7C4A2D' },
      { name: 'All-Black Ballistic', hex: '#18181B' },
    ],
    specs: {
      Volume: '22 Liters',
      'Laptop Fit': 'Up to 16-inch MacBook Pro',
      Exterior: '1680D Ballistic Nylon + Full-Grain Leather',
      Hardware: 'Brushed Gunmetal YKK AquaGuard',
      Weight: '1.15 kg',
    },
    badge: '',
    featured: 1,
  },
  {
    slug: 'bauhaus-titanium-field-watch',
    name: 'Bauhaus Titanium 38mm Watch',
    subtitle: 'Grade-5 brushed titanium case, domed sapphire crystal & Swiss automatic movement.',
    description:
      'Featherweight horology inspired by Dessau geometry. The 38mm Grade-5 titanium case houses a Sellita SW200-1 automatic caliber beneath anti-reflective sapphire glass, paired with quick-release Italian calfskin.',
    category: 'Carry & Timepieces',
    brand: 'VELORA Horology',
    price: 320.0,
    compare_at_price: null,
    stock: 6,
    sku: 'VLR-CRY-007',
    image_url: '/images/prod-watch.jpg',
    gallery: ['/images/prod-watch.jpg'],
    variants: [
      { name: 'Cream Dial / Olive Strap', hex: '#556B45' },
      { name: 'Slate Dial / Black Strap', hex: '#27272A' },
    ],
    specs: {
      Case: '38mm Grade-5 Titanium (9.2mm Thin)',
      Crystal: 'Domed Sapphire w/ AR Coating',
      Movement: 'Automatic Mechanical (40h Reserve)',
      'Water Resistance': '5 ATM / 50 Meters',
      Strap: '20mm Quick-Release Italian Leather',
    },
    badge: 'Limited',
    featured: 0,
  },
  {
    slug: 'mono-cnc-laptop-stand-tray',
    name: 'Mono CNC Laptop Stand & Desk Tray',
    subtitle: 'Precision-milled anodized aluminum riser & modular valets with merino felt inlays.',
    description:
      'Elevate your posture and clear visual clutter. Milled from recyclable aerospace aluminum and lined with soft German merino wool felt to cradle your laptop, phone, fountain pen, and daily essentials.',
    category: 'Workspace',
    brand: 'VELORA Input',
    price: 148.0,
    compare_at_price: null,
    stock: 20,
    sku: 'VLR-WRK-008',
    image_url: '/images/prod-stand.jpg',
    gallery: ['/images/prod-stand.jpg'],
    variants: [
      { name: 'Silver Aluminum / Charcoal Felt', hex: '#A1A1AA' },
      { name: 'Space Gray / Charcoal Felt', hex: '#3F3F46' },
    ],
    specs: {
      Compatibility: 'Laptops 13" to 17"',
      Materials: 'Bead-Blasted Anodized Aluminum & Merino Felt',
      'Elevation Angle': '16 Degrees Ergonomic Tilt',
      Included: 'Laptop Riser + 2-Slot Desk Organizer Tray',
    },
    badge: 'New',
    featured: 0,
  },
  {
    slug: 'kyoto-stoneware-espresso-duo',
    name: 'Kyoto Stoneware Espresso Cup Duo',
    subtitle: 'Set of two wheel-thrown matte stoneware cups with solid oiled walnut coasters.',
    description:
      'Crafted in small batches for thick-walled thermal retention. Each 90ml stoneware cup features a tactile raw-clay foot and comes with two precision-turned walnut coasters.',
    category: 'Home & Kitchen',
    brand: 'VELORA Kitchen',
    price: 54.0,
    compare_at_price: 68.0,
    stock: 32,
    sku: 'VLR-KIT-009',
    image_url: '/images/prod-espresso.jpg',
    gallery: ['/images/prod-espresso.jpg'],
    variants: [
      { name: 'Charcoal & Sand Duo', hex: '#D6CFC2' },
      { name: 'All Charcoal Duo', hex: '#27272A' },
    ],
    specs: {
      Capacity: '90 ml per cup (Set of 2)',
      Material: 'High-Fired Matte Stoneware & Walnut',
      Care: 'Cups Dishwasher Safe / Hand-wipe Coasters',
    },
    badge: 'Save',
    featured: 0,
  },
  {
    slug: 'walnut-magsafe-3in1-dock',
    name: 'Walnut 3-in-1 MagSafe Charging Dock',
    subtitle: 'Simultaneous 15W Qi2 magnetic phone stand, watch puck & earbuds valet.',
    description:
      'One grounded ritual for your nightstand or studio desk. Hand-finished solid American walnut anchors a weighted CNC aluminum arm with certified 15W Qi2 fast wireless charging.',
    category: 'Audio & Tech',
    brand: 'VELORA Studio',
    price: 135.0,
    compare_at_price: 159.0,
    stock: 24,
    sku: 'VLR-AUD-010',
    image_url: '/images/prod-dock.svg',
    gallery: ['/images/prod-dock.svg'],
    variants: [
      { name: 'American Walnut / Space Gray', hex: '#6F4E37' },
      { name: 'Smoked Oak / Matte Black', hex: '#27272A' },
    ],
    specs: {
      'Wireless Output': '15W Qi2 + 5W Watch + 5W Earbuds',
      Materials: 'Solid Walnut & Anodized Aluminum',
      Power: '35W GaN USB-C Adapter Included',
    },
    badge: 'Save',
    featured: 0,
  },
  {
    slug: 'solvay-merino-throw-blanket',
    name: 'Solvay Merino Wool Throw Blanket',
    subtitle: 'Double-faced 100% extrafine Australian merino wool woven in an oatmeal & slate palette.',
    description:
      'Breathable warmth for architectural living spaces. Loomed from cruelty-free extrafine merino fibers with hand-knotted fringe and a stitched vegetable-tanned leather monogram tab.',
    category: 'Lighting & Living',
    brand: 'VELORA Atelier',
    price: 165.0,
    compare_at_price: null,
    stock: 14,
    sku: 'VLR-LGT-011',
    image_url: '/images/prod-throw.svg',
    gallery: ['/images/prod-throw.svg'],
    variants: [
      { name: 'Oatmeal & Slate', hex: '#CFC3B2' },
      { name: 'Charcoal & Espresso', hex: '#3F3F46' },
    ],
    specs: {
      Material: '100% Extrafine Merino Wool (340 GSM)',
      Dimensions: '140 cm × 200 cm',
      Origin: 'Woven in Biella, Italy',
    },
    badge: '',
    featured: 0,
  },
  {
    slug: 'aroma-stone-ultrasonic-diffuser',
    name: 'Aroma Stone Ultrasonic Diffuser',
    subtitle: 'Hand-cast matte mineral vessel with whisper-quiet 2.4MHz essential oil misting.',
    description:
      'Transforms water and botanical essential oils into a cool micro-mist without heat. Features a hand-cast matte stone cover, brushed brass collar, and 4-hour / 8-hour intermittent timers.',
    category: 'Lighting & Living',
    brand: 'VELORA Atelier',
    price: 98.0,
    compare_at_price: null,
    stock: 4,
    sku: 'VLR-LGT-012',
    image_url: '/images/prod-diffuser.svg',
    gallery: ['/images/prod-diffuser.svg'],
    variants: [
      { name: 'Warm Travertine / Brass', hex: '#D2C7B8' },
      { name: 'Basalt Black / Brass', hex: '#27272A' },
    ],
    specs: {
      Reservoir: '180 ml (Up to 8h Intermittent)',
      Technology: '2.4MHz Ultrasonic (<22 dB)',
      Materials: 'Porous Matte Stone & Brushed Brass',
    },
    badge: 'Low Stock',
    featured: 0,
  },
];

const COUPONS = [
  { code: 'WELCOME15', type: 'percent', value: 15, min_order: 0, description: '15% off your first order' },
  { code: 'VELORA10', type: 'percent', value: 10, min_order: 50, description: '10% off orders $50+' },
  { code: 'SAVE25', type: 'fixed', value: 25, min_order: 200, description: '$25 off orders $200+' },
  { code: 'FREESHIP', type: 'shipping', value: 100, min_order: 0, description: 'Complimentary standard shipping' },
];

function seedIfEmpty(force = false) {
  const db = getDb();
  const productCount = db.prepare('SELECT COUNT(*) as c FROM products').get().c;
  if (productCount > 0 && !force) return;

  if (force) {
    db.exec('DELETE FROM order_items; DELETE FROM orders; DELETE FROM reviews; DELETE FROM cart_items; DELETE FROM wishlist_items; DELETE FROM products; DELETE FROM coupons; DELETE FROM addresses; DELETE FROM users;');
  }

  // Seed Users
  const adminRes = db
    .prepare('INSERT INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, ?, ?)')
    .run('Elena Vance (Admin)', 'admin@velora.studio', hashPassword('Admin123!'), 'admin', '+1 (415) 555-0100');

  const customerRes = db
    .prepare('INSERT INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, ?, ?)')
    .run('Alex Mercer', 'alex@velora.studio', hashPassword('Customer123!'), 'customer', '+1 (415) 555-0192');

  const customerId = Number(customerRes.lastInsertRowid);
  const adminId = Number(adminRes.lastInsertRowid);

  // Seed Default Address for Customer
  db.prepare(
    `INSERT INTO addresses (user_id, label, full_name, phone, street, city, state, postal_code, country, is_default)
     VALUES (?, 'Studio Loft', 'Alex Mercer', '+1 (415) 555-0192', '742 Valencia St, Apt 4B', 'San Francisco', 'CA', '94110', 'United States', 1)`
  ).run(customerId);

  // Seed Products
  const insertProduct = db.prepare(
    `INSERT INTO products
     (slug, name, subtitle, description, category, brand, price, compare_at_price, stock, sku,
      image_url, gallery, variants, specs, badge, featured)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const insertedIds = [];
  for (const p of PRODUCTS) {
    const res = insertProduct.run(
      p.slug,
      p.name,
      p.subtitle,
      p.description,
      p.category,
      p.brand,
      p.price,
      p.compare_at_price,
      p.stock,
      p.sku,
      p.image_url,
      JSON.stringify(p.gallery),
      JSON.stringify(p.variants),
      JSON.stringify(p.specs),
      p.badge,
      p.featured
    );
    insertedIds.push(Number(res.lastInsertRowid));
  }

  // Seed Coupons
  const insertCoupon = db.prepare(
    'INSERT INTO coupons (code, type, value, min_order, description, active) VALUES (?, ?, ?, ?, ?, 1)'
  );
  for (const c of COUPONS) {
    insertCoupon.run(c.code, c.type, c.value, c.min_order, c.description);
  }

  // Seed Sample Delivered Order for Alex
  const sampleOrder = db
    .prepare(
      `INSERT INTO orders
       (order_number, user_id, status, payment_method, payment_status, shipping_method,
        subtotal, discount, shipping_cost, tax, total, coupon_code, shipping_address, notes)
       VALUES (?, ?, 'Delivered', 'Card', 'Paid', 'Standard', ?, ?, 0, ?, ?, 'VELORA10', ?, 'Leave at studio reception')`
    )
    .run(
      'VLR-2026-A84F12',
      customerId,
      477.0,
      47.7,
      34.34,
      463.64,
      JSON.stringify({
        full_name: 'Alex Mercer',
        phone: '+1 (415) 555-0192',
        street: '742 Valencia St, Apt 4B',
        city: 'San Francisco',
        state: 'CA',
        postal_code: '94110',
        country: 'United States',
      })
    );

  const orderId = Number(sampleOrder.lastInsertRowid);
  db.prepare(
    `INSERT INTO order_items (order_id, product_id, product_name, product_image, variant, unit_price, quantity)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(orderId, insertedIds[0], PRODUCTS[0].name, PRODUCTS[0].image_url, 'Matte Obsidian', 349.0, 1);
  db.prepare(
    `INSERT INTO order_items (order_id, product_id, product_name, product_image, variant, unit_price, quantity)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(orderId, insertedIds[3], PRODUCTS[3].name, PRODUCTS[3].image_url, 'Charcoal & Walnut', 128.0, 1);

  // Seed Verified Reviews & sync product ratings
  const sampleReviews = [
    [insertedIds[0], customerId, 5, 'Studio-grade clarity & zero clamping fatigue', 'The anodized aluminum hinges feel indestructible and the ANC completely silences coffee shop chatter.', 1],
    [insertedIds[0], adminId, 5, 'Minimalist perfection', 'Worn on three transcontinental flights already—battery lasted the entire trip with room to spare.', 0],
    [insertedIds[1], customerId, 5, 'Typing sound is pure thock heaven', 'Solid aluminum weight keeps it planted on the desk, and the brass volume knob is addictive.', 0],
    [insertedIds[2], customerId, 5, 'Warm architectural glow', 'The CRI 97+ light makes evening sketching and reading effortless without harsh glare.', 0],
    [insertedIds[3], customerId, 5, 'Pour control is surgical', 'Walnut handle stays cool and balanced while pouring for V60.', 1],
    [insertedIds[4], customerId, 4, 'Rich room-filling bass', 'Looks like a piece of Scandinavian furniture and sounds remarkably balanced.', 0],
    [insertedIds[5], customerId, 5, 'My ideal 22L daily carry', 'Fits a 16-inch laptop, camera cube, and rain shell while keeping a clean architectural silhouette.', 0],
  ];

  const insertReview = db.prepare(
    `INSERT INTO reviews (product_id, user_id, rating, title, comment, verified_purchase)
     VALUES (?, ?, ?, ?, ?, ?)`
  );
  for (const r of sampleReviews) {
    insertReview.run(...r);
  }

  // Compute ratings for all products
  const allProducts = db.prepare('SELECT id FROM products').all();
  for (const p of allProducts) {
    const stats = db
      .prepare('SELECT AVG(rating) as avg_rating, COUNT(*) as cnt FROM reviews WHERE product_id = ?')
      .get(p.id);
    const avg = stats.cnt > 0 ? Math.round(stats.avg_rating * 10) / 10 : 4.8;
    db.prepare('UPDATE products SET rating_avg = ?, review_count = ? WHERE id = ?').run(
      avg,
      stats.cnt,
      p.id
    );
  }
}

if (require.main === module) {
  initDatabase();
  seedIfEmpty(true);
  console.log('Database seeded successfully with VELORA catalog, demo accounts, and coupons.');
}

module.exports = { seedIfEmpty, PRODUCTS, COUPONS };
