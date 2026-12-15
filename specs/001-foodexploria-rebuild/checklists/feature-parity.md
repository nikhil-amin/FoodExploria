# Feature parity checklist

Every 2017 feature (tag `v1-php`) and where the rebuild covers and tests it.
Tick an item only when the feature works and its test passes.

## Public pages
- [x] P01 Home: logo, tagline, Order Now, three selling points, welcome story, how-to-order (FR-001)
- [x] P02 About Us content (FR-002)
- [x] P03 Contact Us details, social links and working contact form with 140-character counter (FR-003)
- [x] P04 Role-aware navbar for guest, customer, manager (FR-004)
- [x] P05 Back-to-top button and common footer (FR-004)

## Customer
- [x] C01 Customer sign-up with full name, username, email, contact, address, password + welcome page (FR-010)
- [x] C02 Customer login, redirect when already logged in, logout (FR-011)
- [x] C03 Food Zone: carousel, banner, all dishes with image, name, description, price, quantity 1-25, Add to Cart (FR-020)
- [x] C04 Food Zone empty state (FR-020)
- [x] C05 Cart table with line totals, Remove, grand total, Empty Cart, Continue Shopping, Check Out (FR-021)
- [x] C06 Cart empty state (FR-021)
- [x] C07 Navbar cart count (FR-004)
- [x] C08 Checkout page with grand total and Pay Online / Cash on Delivery (FR-023)
- [x] C09 Online payment page with Pay Now and Cancel (demo, no card fields) (FR-024)
- [x] C10 Order confirmation with order number and guidance; cart emptied (FR-026)

## Manager
- [x] M01 Manager sign-up + welcome page (FR-010)
- [x] M02 Manager login, redirect when already logged in, logout (FR-011)
- [x] M03 Control panel with six sections (FR-030)
- [x] M04 My Restaurant: add one restaurant; second attempt refused (FR-031)
- [x] M05 View Food Items table (FR-030)
- [x] M06 Add Food Item; blocked until restaurant exists (FR-032)
- [x] M07 Edit Food Items: pick a dish, change name, price, description (FR-033)
- [x] M08 Delete Food Items: multi-select delete (FR-034)
- [x] M09 View Order Details for own restaurant (FR-035)

## Fixed or finished (deliberate changes)
- [x] F01 Passwords hashed (FR-012)
- [x] F02 Server-side prices; tampered prices ignored (FR-025)
- [x] F03 Orders saved once, idempotent, one per restaurant, saved order numbers (FR-025)
- [x] F04 Adding a dish twice increases quantity; editable quantity (FR-021, FR-022)
- [x] F05 Owner-only edit and delete; unauthenticated writes refused (FR-036)
- [x] F06 Image upload with type and size checks (FR-032, FR-040)
- [x] F07 Contact messages saved (FR-003)
- [x] F08 Admin placeholder links removed; tracking claim reworded (FR-001, FR-004)

## Verification (2026-12-15)

All items above were checked against these runs on the `rebuild/modern-stack` branch:

- Backend: 44 JUnit tests passing (MockMvc and Testcontainers PostgreSQL 18, plus an S3 mock).
- Frontend: 47 Vitest tests passing; type check, lint and production build clean.
- End to end: 14 Playwright tests passing against `docker compose up` (desktop and mobile smoke).
