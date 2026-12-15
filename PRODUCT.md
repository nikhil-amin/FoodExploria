# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Customers** who want to order food from local restaurants, mostly on their phones: they sign up, browse the Food Zone, build a cart and check out.
- **Restaurant managers** who register their restaurant, keep its menu up to date (dishes with photos) and follow incoming orders, including the customer's contact details.
- **Portfolio visitors** (recruiters, clients) who try the live demo with the demo accounts to judge the work.

## Product Purpose

An online food-ordering app connecting customers with local restaurants. Today it is a live showcase with made-up demo data; the intent is to run it for real later. Success means a customer can go from browsing to a placed order without friction, and a manager can run their menu and orders without help.

## Positioning

Food Exploria began in 2017 as a PHP and MySQL college project and has been rebuilt on a modern stack with every original feature kept, the security problems fixed and the half-built parts finished. The 2017 code is preserved at the `v1-php` tag.

## Operating Context

- Customers order on phones first; desktop must still work.
- A cart with dishes from several restaurants becomes one order per restaurant, each with its own order number.
- Payment is cash on delivery or a clearly labelled demo online payment.
- Demo accounts (password `demo1234`): customers `riya.customer`, `arjun.customer`; managers `meera.manager` (Spice Route Kitchen), `kabir.manager` (Coastal Grill), `tara.manager` (The Grand Thali House).

## Capabilities and Constraints

- Pages: home, about, contact (form saves messages), Food Zone, cart and checkout, sign up and log in for both roles, manager restaurant registration, dish add/view/edit/delete with photo upload, manager orders.
- Frontend: React 19, TypeScript, Vite, React Router, TanStack Query, React Hook Form with Zod, Zustand, Tailwind CSS 4, Radix UI. Backend: Spring Boot with PostgreSQL.
- Every 2017 feature must remain available.
- Undecided: what changes when it moves from demo to real use (real payments, real restaurants).

## Brand Commitments

- Name: **Food Exploria**. Slogan: **Good Food is Good Mood.** Both are kept.
- The current logo (`frontend/src/assets/logo.png`, `frontend/src/assets/logo-mark.png`) is kept.

## Evidence on Hand

- Screenshots in `docs/screenshots/`.
- Home slideshow photos and feature icons in `frontend/src/assets/`.
- All restaurants, dishes and people are made-up demo data. There are no real testimonials, ratings, order counts or press; do not invent any.

## Product Principles

1. Ordering comes first: browsing to a placed order should be short and clear, especially on a phone.
2. Keep every original feature; improve how it works rather than removing it.
3. Be honest about the demo: demo payment and demo data are always clearly labelled.
4. Managers are users too: their screens should be as dependable as the customer side.

## Accessibility & Inclusion

Phone-first: every customer flow must work well on small touch screens.
