-- FoodExploria 2.0 schema. Replaces the 2017 customer, manager, restaurants, food and orders tables.

create table users (
    id            bigint generated always as identity primary key,
    username      varchar(30)  not null,
    email         varchar(254) not null,
    password_hash varchar(100) not null,
    full_name     varchar(100) not null,
    phone         varchar(20)  not null,
    address       varchar(255) not null,
    role          varchar(20)  not null check (role in ('CUSTOMER', 'MANAGER')),
    created_at    timestamptz  not null default now()
);
create unique index users_username_uk on users (lower(username));
create unique index users_email_uk on users (lower(email));

create table restaurants (
    id         bigint generated always as identity primary key,
    owner_id   bigint       not null unique references users (id) on delete cascade,
    name       varchar(100) not null,
    email      varchar(254) not null,
    phone      varchar(20)  not null,
    address    varchar(255) not null,
    created_at timestamptz  not null default now()
);

create table menu_items (
    id            bigint generated always as identity primary key,
    restaurant_id bigint         not null references restaurants (id) on delete cascade,
    name          varchar(100)   not null,
    description   varchar(500)   not null,
    price         numeric(10, 2) not null check (price >= 1 and price <= 100000),
    image_url     varchar(500)   not null,
    created_at    timestamptz    not null default now(),
    updated_at    timestamptz    not null default now()
);
create index menu_items_restaurant_idx on menu_items (restaurant_id);

create table orders (
    id               bigint generated always as identity primary key,
    order_number     varchar(20)    not null unique,
    customer_id      bigint         not null references users (id),
    restaurant_id    bigint         not null references restaurants (id),
    status           varchar(20)    not null check (status in ('PLACED')),
    payment_method   varchar(20)    not null check (payment_method in ('CASH_ON_DELIVERY', 'ONLINE_DEMO')),
    payment_status   varchar(20)    not null check (payment_status in ('PENDING', 'PAID_DEMO')),
    delivery_address varchar(255)   not null,
    total            numeric(12, 2) not null check (total >= 0),
    checkout_key     uuid           not null,
    created_at       timestamptz    not null default now(),
    constraint orders_checkout_uk unique (customer_id, checkout_key, restaurant_id)
);
create index orders_restaurant_idx on orders (restaurant_id, created_at desc);

create table order_items (
    id           bigint generated always as identity primary key,
    order_id     bigint         not null references orders (id) on delete cascade,
    menu_item_id bigint         references menu_items (id) on delete set null,
    item_name    varchar(100)   not null,
    unit_price   numeric(10, 2) not null,
    quantity     integer        not null check (quantity between 1 and 25),
    line_total   numeric(12, 2) not null
);
create index order_items_order_idx on order_items (order_id);

create table contact_messages (
    id         bigint generated always as identity primary key,
    name       varchar(100) not null,
    email      varchar(254) not null,
    mobile     varchar(20)  not null,
    subject    varchar(150) not null,
    message    varchar(140) not null,
    created_at timestamptz  not null default now()
);
