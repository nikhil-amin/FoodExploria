# FoodExploria Constitution

## Core Principles

### I. Feature Parity First (NON-NEGOTIABLE)
Every user-facing feature of the 2017 PHP application (git tag `v1-php`) MUST exist in the rebuild.
The parity checklist in `specs/001-foodexploria-rebuild/checklists/feature-parity.md` is the source of
truth: a feature is only "done" when its checklist item is ticked and backed by a test.
Behaviour changes are allowed only where the 2017 behaviour was broken or insecure, and each one is
recorded in the spec's "Deliberate changes" table.

### II. Secure by Default
- Passwords are stored only as adaptive hashes (BCrypt via Spring Security's delegating encoder).
- All database access goes through parameterised queries (Spring Data JPA); no string-built SQL.
- Prices, totals and ownership are decided on the server, never taken from the client.
- Every state-changing request is authenticated, authorised by role and ownership, and CSRF-protected.
- User text is never rendered as raw HTML; React escaping is never bypassed.
- No card data is ever collected. Secrets live in environment variables, never in the repository.

### III. Test-Backed Changes
Every requirement has at least one automated test: backend integration tests run against a real
PostgreSQL (Testcontainers), frontend logic has unit tests (Vitest), and the core journeys have
end-to-end tests (Playwright). CI MUST be green before merge.

### IV. Clear Boundaries
The backend is organised by feature package (`auth`, `restaurant`, `menu`, `order`, `contact`,
`storage`), each with controller, service and repository layers and DTOs at the API edge. The
frontend talks to the backend only through the typed API client in `frontend/src/api`.

### V. Simplicity
Prefer well-known open-source libraries and framework defaults over custom code. No feature is added
beyond the spec without updating the spec first (YAGNI).

## Technology Constraints

- Backend: Java 25 LTS, Spring Boot 4.2, Spring Security, Spring Data JPA, Flyway, PostgreSQL 18.
- Frontend: React 19, TypeScript (strict), Vite, React Router, TanStack Query, Tailwind CSS 4,
  shadcn/ui-style components on Radix primitives.
- Delivery: monorepo (`backend/`, `frontend/`), Docker Compose for local runs, GitHub Actions CI.

## Development Workflow

Spec Kit flow: constitution, spec, plan, tasks, implement. `tasks.md` is ticked as work lands, and
the parity checklist is reviewed before every pull request.

## Governance

This constitution supersedes ad-hoc practices. Amendments are made by pull request with a short
rationale and a version bump.

**Version**: 1.0.0 | **Ratified**: 2026-12-14 | **Last Amended**: 2026-12-14
