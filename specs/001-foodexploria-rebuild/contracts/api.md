# REST API contract

Base path `/api`. JSON in and out (multipart for dish create/update). Errors are RFC 9457 problem
details: `{ "type", "title", "status", "detail", "errors": { field: message } }`.
State-changing requests need the `X-XSRF-TOKEN` header (value of the `XSRF-TOKEN` cookie).
Interactive docs: `/api/docs` (Swagger UI), spec at `/api/docs/openapi.json`.

## Auth
| Method | Path | Who | Body / result |
| --- | --- | --- | --- |
| GET | `/api/auth/csrf` | anyone | sets the CSRF cookie |
| POST | `/api/auth/signup` | guest | `{role, fullName, username, email, phone, address, password}` → 201 `User` |
| POST | `/api/auth/login` | guest | `{role, username, password}` → 200 `User` (session cookie); 401 "Username or password is invalid" |
| POST | `/api/auth/logout` | signed in | 204 |
| GET | `/api/auth/me` | anyone | 200 `User` or 401 |

`User` = `{id, username, fullName, email, phone, address, role}`

## Public
| GET | `/api/menu-items` | anyone | `[MenuItem]` ordered by id |
| POST | `/api/contact` | anyone | `{name, email, mobile, subject, message}` → 201 |
| GET | `/api/site` | anyone | contact details and social links |

`MenuItem` = `{id, name, description, price, imageUrl, restaurantId, restaurantName}`

## Customer (role CUSTOMER)
| POST | `/api/orders/checkout` | `Idempotency-Key: <uuid>` header; `{items:[{menuItemId, quantity}], paymentMethod, deliveryAddress}` → 201 `{orders:[Order], grandTotal}` |
| GET | `/api/orders/{orderNumber}` | own order → `Order`; otherwise 404 |

`Order` = `{orderNumber, restaurantName, status, paymentMethod, paymentStatus, deliveryAddress, total, createdAt, items:[{menuItemId, name, unitPrice, quantity, lineTotal}], customerUsername}`

## Manager (role MANAGER)
| GET | `/api/manager/restaurant` | 200 `Restaurant` or 404 |
| POST | `/api/manager/restaurant` | `{name, email, phone, address}` → 201; 409 "You already have a restaurant" |
| GET | `/api/manager/menu-items` | own dishes |
| POST | `/api/manager/menu-items` | multipart `name, price, description, image` → 201; 409 if no restaurant |
| PUT | `/api/manager/menu-items/{id}` | multipart `name, price, description, image?` → 200 |
| DELETE | `/api/manager/menu-items` | `{ids:[...]}` → 204 (only own ids; others → 404) |
| GET | `/api/manager/orders` | own restaurant's orders, newest first |

## Static
`/images/seed/**` (bundled demo photos), `/images/uploads/**` (local storage).
