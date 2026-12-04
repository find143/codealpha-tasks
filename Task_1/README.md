# VELORA — Full-Stack E-Commerce Store

A modern, curated e-commerce platform built with **HTML5, CSS3, Vanilla JavaScript**, **Express.js (Node.js)**, and **SQLite** (`node:sqlite`). Designed with an editorial studio aesthetic, dark/light theme support, atomic inventory transactions, and a full operations admin console.

---

## Core & Bonus Features

### Storefront & Discovery
- **Editorial Hero & Discipline Showcase:** Curated landing experience with high-resolution studio product imagery.
- **Multi-Facet Catalog Filtering:** Filter by category, price bands (`Under $100`, `$100–$250`, `$250+`), `In Stock Only`, and sort by Featured, Price, Rating, or Newest.
- **Instant Global Search:** Live dropdown suggestions as you type + `/` keyboard shortcut.
- **Product Quick View & Side-by-Side Comparison:** Inspect details in a modal or compare up to 3 objects side-by-side.
- **Recently Viewed Strip:** Automatically tracks recently explored items.

### Product Details Page (PDP)
- **Interactive Gallery & Finish Variants:** Switch between studio imagery and finish/color swatches with live variant labeling.
- **Real-Time Stock & Delivery Estimator:** Live inventory indicators, 2-column specification table, and postal code arrival estimator.
- **Verified Customer Reviews:** Rating summary, verified-buyer badges, and interactive review publishing (automatically updates product rating average).

### Shopping Bag, Checkout & Order Processing
- **Persistent Slide-Over Bag & Full Bag View:** Free-shipping progress bar (`$150` threshold), quantity steppers capped at live stock, and "Save for Later" to Wishlist.
- **Seamless Guest-to-User Cart Merge:** Add items as a guest; upon login or registration, your guest bag automatically merges into your database-backed cart.
- **Promo / Coupon Engine:** Pre-seeded codes (`WELCOME15`, `VELORA10`, `SAVE25`, `FREESHIP`) validated server-side.
- **Multi-Step Checkout & Atomic Transactions:** Saved address autofill, delivery speed options (`Standard`, `Express`, `Overnight`), payment simulation, and SQLite `BEGIN IMMEDIATE / COMMIT` stock deduction.
- **Order Tracking & Printable Invoices:** Visual 4-stage order tracker (`Confirmed → Packed → Shipped → Delivered`), 1-click Reorder, Order Cancellation (with automatic stock restoration), and print-ready invoice modal.

### Accounts, Wishlist & Admin Studio
- **Secure Authentication:** Password hashing with per-user salts (`crypto.scryptSync` + `timingSafeEqual`) and signed HTTP-only JWT cookies.
- **Account Hub:** Edit profile, manage saved shipping addresses, and update password.
- **Admin Operations Dashboard (`/admin`):**
  - Revenue, Orders, Customers, and Low-Stock KPI cards
  - Category Revenue breakdown chart
  - Full Product CRUD (Create, Edit, Delete/Archive)
  - Order status management (`Confirmed`, `Packed`, `Shipped`, `Delivered`, `Cancelled`)
  - Promo code manager

---

## Tech Stack

- **Frontend:** Semantic HTML5, Custom CSS Design System (Light & Dark Themes), Modular Vanilla JS (`api.js`, `store.js`, `app.js`)
- **Backend:** Node.js (`v24+`), Express.js (`^5.1.0`)
- **Database:** Built-in SQLite (`node:sqlite` `DatabaseSync`) with WAL mode & foreign keys
- **Testing:** Node built-in test runner (`node --test`)

---

## Getting Started

### Prerequisites
- **Node.js v22.5+ / v24+** (uses native `node:sqlite`)

### Installation & Run
```bash
npm install
npm start
```
The server automatically initializes and seeds the SQLite database (`data/velora.db`) on first boot and starts at:
`http://localhost:3000`

### Run Automated Tests
```bash
npm test
```

### Demo Accounts (Seeded Automatically)
| Role | Email | Password |
| :--- | :--- | :--- |
| **Customer** | `alex@velora.studio` | `Customer123!` |
| **Admin** | `admin@velora.studio` | `Admin123!` |

*(You can also use the 1-click Demo Login buttons inside the Sign In modal.)*

---

## Project Structure

```text
├── public/
│   ├── index.html          # Main application shell
│   ├── css/styles.css      # Editorial light/dark design system
│   ├── js/
│   │   ├── api.js          # Fetch API client
│   │   ├── store.js        # Reactive client store & guest/server sync
│   │   └── app.js          # SPA router, views, drawers & modals
│   └── images/             # Studio product photography & custom SVGs
├── src/
│   ├── server.js           # Express app & static/API routing
│   ├── db/
│   │   ├── database.js     # SQLite schema & connection
│   │   └── seed.js         # Initial catalog, coupons, reviews & demo users
│   ├── middleware/
│   │   └── auth.js         # Cookie/Bearer JWT auth & RBAC guards
│   ├── routes/
│   │   ├── auth.js         # Register, login, profile, addresses
│   │   ├── products.js     # Catalog query, PDP & reviews
│   │   ├── cart.js         # Cart CRUD & coupon validation
│   │   ├── wishlist.js     # Wishlist toggle & fetch
│   │   ├── orders.js       # Atomic checkout, tracking & cancellation
│   │   ├── admin.js        # Stats, product CRUD, order & coupon admin
│   │   └── newsletter.js   # Dispatch subscription
│   └── utils/
│       └── auth.js         # scrypt hashing & HMAC-SHA256 tokens
└── tests/
    └── api.test.js         # End-to-end API integration test suite
```
