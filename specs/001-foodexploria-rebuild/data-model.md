# Data model

PostgreSQL schema created by Flyway (`backend/src/main/resources/db/migration`).

| Table | Columns | Rules |
| --- | --- | --- |
| `users` | id bigserial PK, username varchar(30) unique, email varchar(254) unique, password_hash varchar(100), full_name varchar(100), phone varchar(20), address varchar(255), role varchar(20) (`CUSTOMER`, `MANAGER`), created_at timestamptz | username 3-30 chars `[A-Za-z0-9_.]`; email stored lower-case |
| `restaurants` | id bigserial PK, owner_id FK users unique, name varchar(100), email varchar(254), phone varchar(20), address varchar(255), created_at | one restaurant per manager |
| `menu_items` | id bigserial PK, restaurant_id FK restaurants (cascade), name varchar(100), description varchar(500), price numeric(10,2) > 0, image_url varchar(500), created_at, updated_at | price 1 to 100000 rupees |
| `orders` | id bigserial PK, order_number varchar(20) unique, customer_id FK users, restaurant_id FK restaurants, status varchar(20) (`PLACED`), payment_method varchar(20) (`CASH_ON_DELIVERY`, `ONLINE_DEMO`), payment_status varchar(20) (`PENDING`, `PAID_DEMO`), delivery_address varchar(255), total numeric(12,2), checkout_key uuid, created_at | unique (customer_id, checkout_key, restaurant_id) |
| `order_items` | id bigserial PK, order_id FK orders (cascade), menu_item_id FK menu_items (set null), item_name varchar(100), unit_price numeric(10,2), quantity int 1-25, line_total numeric(12,2) | snapshot of dish at order time |
| `contact_messages` | id bigserial PK, name varchar(100), email varchar(254), mobile varchar(20), subject varchar(150), message varchar(140), created_at | |

Mapping from 2017 tables: `customer` + `manager` → `users`; `restaurants` → `restaurants`;
`food` → `menu_items`; `orders` → `orders` + `order_items`.
