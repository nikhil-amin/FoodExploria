---
description: "Tasks for the FoodExploria rebuild"
---

# Tasks: FoodExploria rebuild on a modern stack

**Input**: `spec.md`, `plan.md`, `data-model.md`, `contracts/api.md`
**Tests**: required by the constitution (principle III).

## Phase 1: Setup
- [x] T001 Remove the 2017 PHP files from the branch (kept at tag `v1-php`); keep images as assets
- [x] T002 Create `backend/` Gradle project (Java 25, Spring Boot 4.2) with wrapper
- [x] T003 [P] Create `frontend/` Vite + React + TypeScript project with Tailwind, ESLint, Vitest
- [x] T004 [P] Add `docker-compose.yml`, backend and frontend Dockerfiles, nginx config
- [x] T005 [P] Add GitHub Actions CI, `.gitignore`, `.editorconfig`, README

## Phase 2: Foundational
- [x] T010 Flyway V1 schema per data-model.md; V2 made-up demo seed with bundled photos
- [x] T011 Security config: session auth, CSRF cookie, role rules, JSON 401/403
- [x] T012 ProblemDetail error handling and validation messages
- [x] T013 OpenAPI docs at `/api/docs`; actuator health
- [x] T014 Frontend API client with CSRF header, auth context, route guards, layout (navbar, footer, back-to-top)
- [x] T015 Frontend UI kit (button, input, label, card, alert, dropdown, checkbox, toast)

## Phase 3: US1 Customer ordering (P1)
- [x] T020 Auth endpoints (signup, login, logout, me) + tests
- [x] T021 Public menu endpoint + tests
- [x] T022 Checkout service: reprice, split per restaurant, idempotency, order numbers + tests
- [x] T023 Get own order by number + tests
- [x] T024 Sign-up, login and welcome pages (customer)
- [x] T025 Food Zone page with carousel and dish cards
- [x] T026 Cart store + Cart page + unit tests
- [x] T027 Checkout, demo online payment and confirmation pages

## Phase 4: US2 Manager (P1)
- [x] T030 Restaurant endpoints + tests
- [x] T031 Image storage (local + S3) + upload validation + tests
- [x] T032 Manager menu CRUD with ownership + tests
- [x] T033 Manager orders endpoint + tests
- [x] T034 Manager sign-up/login pages and control panel layout
- [x] T035 My Restaurant, View, Add, Edit, Delete Food Items, View Order Details pages

## Phase 5: US3 and US4 public pages and navigation (P2)
- [x] T040 Contact endpoint + site info endpoint + tests
- [x] T041 Home, About, Contact pages
- [x] T042 Role-aware navbar tests

## Phase 6: Polish
- [x] T050 Playwright end-to-end journeys (customer order, manager flow) against Docker Compose
- [ ] T051 Responsive and accessibility pass
- [x] T052 Verify `docker compose up` from clean, all tests green, tick parity checklist

## Status (2026-12-15)

All tasks are done except T051: the layout was checked on a phone-sized screen (mobile smoke test and
screenshot) and pages use labelled fields, landmarks and keyboard-reachable controls, but no automated
accessibility audit (for example axe) has been run yet.
