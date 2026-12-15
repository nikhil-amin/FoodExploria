# Implementation Plan: FoodExploria rebuild on a modern stack

**Branch**: `rebuild/modern-stack` | **Date**: 2026-12-14 | **Spec**: [spec.md](./spec.md)

## Summary

Rebuild the 2017 PHP/MySQL FoodExploria app as a Spring Boot REST API and a React single-page app,
keeping every feature in the parity checklist and fixing the security and data problems listed in the
spec. Both apps live in one repository and run together with Docker Compose.

## Technical Context

**Language/Version**: Java 25 (backend), TypeScript 7 strict (frontend)

**Primary Dependencies**: Spring Boot 4.2 (Web MVC, Security, Data JPA, Validation, Actuator), Flyway,
springdoc-openapi 3, AWS SDK v2 S3 (optional storage); React 19, Vite 8, React Router 8, TanStack Query 5,
React Hook Form + Zod, Zustand, Tailwind CSS 4, Radix UI, lucide-react, Embla carousel, Sonner toasts

**Storage**: PostgreSQL 18; images on local disk (dev/Docker volume) or an S3-compatible bucket

**Testing**: JUnit 5, Spring Boot Test, MockMvc, Testcontainers (PostgreSQL); Vitest + Testing Library;
Playwright end-to-end against Docker Compose

**Target Platform**: Linux containers; modern desktop and mobile browsers

**Project Type**: Web application (backend + frontend)

**Performance Goals**: Menu and cart pages interactive in under 2 s on a mid-range phone

**Constraints**: Same-origin deployment (nginx proxies `/api` and `/images` to the backend) so session
cookies and CSRF work without CORS

**Scale/Scope**: Portfolio scale: tens of restaurants, hundreds of dishes, ~20 screens

## Constitution Check

| Principle | How the plan meets it |
| --- | --- |
| I. Feature parity | Parity checklist maps every 2017 feature to an FR and a test |
| II. Secure by default | BCrypt, JPA only, server-side pricing, role + ownership checks, CSRF cookie, no card fields, env-based secrets |
| III. Test-backed | Testcontainers integration tests, Vitest, Playwright journeys, CI on every push |
| IV. Clear boundaries | Feature packages with controller/service/repository; typed API client in the frontend |
| V. Simplicity | Framework defaults, no extra services beyond PostgreSQL |

Result: PASS (no violations).

## Project Structure

### Documentation (this feature)

```text
specs/001-foodexploria-rebuild/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/api.md
├── checklists/feature-parity.md
└── tasks.md
```

### Source Code (repository root)

```text
backend/
├── build.gradle.kts, settings.gradle.kts, gradlew
├── Dockerfile
└── src/
    ├── main/java/com/foodexploria/
    │   ├── FoodExploriaApplication.java
    │   ├── config/          # security, web, OpenAPI, app properties
    │   ├── common/          # errors (ProblemDetail), shared helpers
    │   ├── auth/            # User, sign-up, login, logout, current user
    │   ├── restaurant/      # manager's restaurant
    │   ├── menu/            # dishes: public list, manager CRUD
    │   ├── order/           # checkout, orders, manager order list
    │   ├── contact/         # contact messages
    │   └── storage/         # ImageStorage: local disk and S3
    ├── main/resources/
    │   ├── application.yml
    │   ├── db/migration/    # Flyway V1 schema, V2 demo seed
    │   └── static/images/seed/  # seed dish photos
    └── test/java/com/foodexploria/  # integration + unit tests

frontend/
├── package.json, vite.config.ts, tsconfig*.json, eslint.config.js
├── Dockerfile, nginx.conf
├── e2e/                     # Playwright journeys
└── src/
    ├── api/                 # fetch client, CSRF, typed endpoints
    ├── components/          # layout (navbar, footer), ui (button, input, ...)
    ├── features/            # auth, menu, cart, checkout, manager, contact
    ├── pages/               # route pages
    ├── lib/                 # utils, money formatting
    └── assets/              # logo, slides, feature icons

docker-compose.yml           # postgres + backend + frontend (nginx)
.github/workflows/ci.yml
```

**Structure Decision**: Web application layout with `backend/` and `frontend/` in one repository, as
agreed in owner decision 10. The 2017 code is preserved at tag `v1-php` and removed from the branch.

## Complexity Tracking

None.
