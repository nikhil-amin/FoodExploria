# Food Exploria

[![CI](https://github.com/nikhil-amin/FoodExploria/actions/workflows/ci.yml/badge.svg)](https://github.com/nikhil-amin/FoodExploria/actions/workflows/ci.yml)
[![Deploy](https://github.com/nikhil-amin/FoodExploria/actions/workflows/deploy.yml/badge.svg)](https://github.com/nikhil-amin/FoodExploria/actions/workflows/deploy.yml)
[![Architecture diagram](https://gitdiagram.com/diagram-badge.svg)](https://gitdiagram.com/nikhil-amin/foodexploria?utm_source=readme&utm_medium=badge)

**Live at <https://foodexploria.nikhilamin.com>**

**Good Food is Good Mood.** An online food-ordering app where customers order from local restaurants
and restaurant managers run their menu and orders.

Food Exploria started in 2017 as a PHP and MySQL college project. This version rebuilds it on a modern
stack with every original feature kept, the security problems fixed and the half-built parts finished.
The 2017 code is preserved at the [`v1-php`](../../tree/v1-php) tag.

![Home page](docs/screenshots/home.jpg)

| Food Zone | Cart | Manager orders |
| --- | --- | --- |
| ![Food Zone](docs/screenshots/food-zone.jpg) | ![Cart](docs/screenshots/cart.jpg) | ![Manager orders](docs/screenshots/manager-orders.jpg) |

## Run it

You need Docker.

```bash
docker compose up --build
```

Open <http://localhost:8081> once the three containers are healthy. API docs are at
<http://localhost:8081/api/docs>.

All demo data is made up. Every demo account uses the password `demo1234`.

| Role | Usernames |
| --- | --- |
| Customer | `riya.customer`, `arjun.customer` |
| Restaurant manager | `meera.manager` (Spice Route Kitchen), `kabir.manager` (Coastal Grill), `tara.manager` (The Grand Thali House) |

## What it does

**Customers** sign up, browse the Food Zone, add dishes with a quantity, edit the cart and check out with
cash on delivery or a clearly labelled demo online payment. A cart with dishes from two restaurants
becomes one order per restaurant, each with its own order number.

**Managers** sign up, register their restaurant, then add, view, edit and delete dishes with photo
uploads and see the orders placed with their restaurant, including the customer's contact details.

**Everyone** gets the home, about and contact pages, and the contact form now saves messages.

## Stack

| Layer | Choice |
| --- | --- |
| Backend | Java 25, Spring Boot 4.2 (Web MVC, Security, Data JPA, Validation, Actuator), Flyway, springdoc-openapi |
| Database | PostgreSQL 18 |
| Images | Local disk in development, any S3-compatible bucket in production (AWS SDK v2) |
| Frontend | React 19, TypeScript, Vite 8, React Router 8, TanStack Query, React Hook Form with Zod, Zustand, Tailwind CSS 4, Radix UI |
| Tests | JUnit 5, MockMvc, Testcontainers; Vitest, Testing Library, MSW; Playwright |
| Delivery | Docker Compose, nginx, Caddy, GitHub Actions, GitHub Container Registry |
| Hosting | AWS Lightsail (Sydney), Amazon S3 for dish photos and database backups |

```
browser ──▶ nginx (frontend container, port 8081)
              ├── /            React single-page app
              └── /api, /images ──▶ Spring Boot (backend container) ──▶ PostgreSQL
                                                    └──▶ uploads volume or S3 bucket
```

The site and the API share one origin, so the session cookie and CSRF protection work without CORS.

## Deployment

The live site runs on one AWS Lightsail server with Docker Compose: PostgreSQL, the backend, the frontend
and [Caddy](https://caddyserver.com), which serves HTTPS with automatic Let's Encrypt certificates. Dish
photos are stored in an S3 bucket, and the database is backed up to the same bucket every night.

Every merge to `master` deploys itself. Once CI passes, the
[Deploy workflow](.github/workflows/deploy.yml) builds the backend and frontend images, pushes them to
GitHub Container Registry, restarts the app on the server over SSH and checks that the site answers
over HTTPS.

```
merge to master ──▶ CI ──▶ Deploy: build images ──▶ ghcr.io ──▶ server pulls and restarts ──▶ HTTPS check
```

Everything for the live site is in [`deploy/`](deploy): one command, `deploy/setup.sh`, builds the
whole AWS setup, and other scripts pause, restore or remove it and give or take away someone's access.
Start with [`deploy/README.md`](deploy/README.md).

## What changed from 2017

| 2017 | Now |
| --- | --- |
| Passwords stored as plain text | BCrypt hashes |
| Some SQL built straight from form and URL input | JPA queries with bound parameters |
| Prices sent from the browser and trusted | The server prices every order from the menu |
| A random order number shown but never saved | Saved, unique, readable order numbers (for example `FE261215AB2345`) |
| Adding a dish twice made two cart lines | One line with a higher quantity, editable in the cart |
| (new) | Each checkout has an idempotency key, so a double click or retry returns the same orders |
| Any logged-in user could change any dish | Managers can only change their own restaurant's dishes |
| Managers typed an image path by hand | Real uploads, checked by content and size |
| Contact form did nothing | Messages are saved |
| Admin links that went nowhere | Removed |
| "Live tracking" promise | Reworded to what the app does: an order number for every order |
| Card number form on the payment page | A demo payment page with no card fields |

## Develop

```bash
docker compose up -d db                      # PostgreSQL on localhost:5432
cd backend && ./gradlew bootRun              # http://localhost:8080
cd frontend && npm install && npm run dev    # http://localhost:5173, proxies /api and /images
```

### Tests

```bash
cd backend && ./gradlew test                 # needs Docker for Testcontainers
cd frontend && npm run lint && npm test && npm run build
docker compose up -d --build && cd frontend && npm run e2e   # Playwright against the running app
```

`npm run e2e:docker` runs the same browser tests inside the official Playwright image if you'd rather not
install browsers locally.

### Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | local PostgreSQL | Database connection |
| `STORAGE_TYPE` | `local` | `local` or `s3` |
| `STORAGE_LOCAL_DIR` | `./data/uploads` | Upload folder for local storage |
| `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, `S3_PATH_STYLE`, `S3_PUBLIC_BASE_URL` | | S3 storage settings |
| `COOKIE_SECURE` | `false` | Set to `true` behind HTTPS |
| `SUPPORT_EMAIL`, `SUPPORT_PHONE` | example values | Shown on the contact page |

## Project notes

The rebuild was planned with [GitHub Spec Kit](https://github.com/github/spec-kit). The specification,
plan, task list and a feature-parity checklist that maps every 2017 feature to its test are in
[`specs/001-foodexploria-rebuild`](specs/001-foodexploria-rebuild).

## License

See [LICENSE](LICENSE).
