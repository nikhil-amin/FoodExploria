# Research and decisions

All decisions were proposed in the "FoodExploria revival analysis" and accepted by the owner on
2026-12-14.

| # | Topic | Decision | Alternatives considered |
| --- | --- | --- | --- |
| 1 | Goal | Live portfolio piece, production-grade quality | Real product; learning sandbox |
| 2 | Backend | Java 25 LTS + Spring Boot 4.2 | Kotlin + Spring; NestJS; Laravel |
| 3 | Frontend | React 19 + TypeScript + Vite SPA | Next.js; Thymeleaf + HTMX |
| 4 | Database | PostgreSQL 18 | MySQL 8.4 |
| 5 | Auth | Spring Security server session (HttpOnly cookie) + CSRF cookie, roles CUSTOMER and MANAGER | JWT |
| 6 | Payment | Cash on delivery + labelled demo online payment, no card fields | Razorpay test mode |
| 7 | Images | Upload through the API; `ImageStorage` with local-disk and S3 implementations | Typed paths |
| 8 | Cart | Quantity increases on re-add, editable quantities, saved order numbers, one order per restaurant | Copy 2017 exactly |
| 9 | Half-built parts | Contact form saves messages, Admin links removed, tracking promise reworded | Build admin + tracking now |
| 10 | Repository | Same repo, tag `v1-php`, monorepo on branch `rebuild/modern-stack` | New repo |
| 11 | Hosting | Docker Compose locally; host chosen before launch | Choose now |
| 12 | Look and data | Keep name, logo, green theme, tagline; made-up seed data | Fresh brand |

## Technical notes

- **Cart location**: the cart lives in the browser (Zustand, persisted to localStorage, keyed by user)
  and holds only dish ids and quantities for pricing purposes; the server reprices at checkout, so the
  client cannot change what is charged.
- **Idempotent checkout**: the checkout page creates a UUID key once; the server stores it on each order
  (unique per customer) and returns the existing orders when the same key is submitted again.
- **CSRF for an SPA**: `CookieCsrfTokenRepository` with a readable `XSRF-TOKEN` cookie; the client sends
  it back in `X-XSRF-TOKEN`.
- **Order number**: `FE` + date + 6 random base32 characters, unique constraint, retried on collision.
- **Deleting dishes with past orders**: order items keep a snapshot of name and price and reference the
  dish with `ON DELETE SET NULL`, so history stays intact.
- **Build environment**: Playwright runs from the official Playwright container image in CI and locally.
