-- Made-up demo data. Every person, address, email and phone number here is fictional.
-- All demo accounts use the password: demo1234

insert into users (username, email, password_hash, full_name, phone, address, role) values
('meera.manager', 'meera.manager@example.com', '{bcrypt}$2a$10$j9D4hPiiA1pSX9No1AHNPOBjm9NUJTcfPpA7YgA3xmqZC1vO8pjxm', 'Meera Iyer',     '+91 90000 00001', '12 Demo Street, Bengaluru',   'MANAGER'),
('kabir.manager', 'kabir.manager@example.com', '{bcrypt}$2a$10$j9D4hPiiA1pSX9No1AHNPOBjm9NUJTcfPpA7YgA3xmqZC1vO8pjxm', 'Kabir Shah',     '+91 90000 00002', '34 Sample Road, Mangaluru',   'MANAGER'),
('tara.manager',  'tara.manager@example.com',  '{bcrypt}$2a$10$j9D4hPiiA1pSX9No1AHNPOBjm9NUJTcfPpA7YgA3xmqZC1vO8pjxm', 'Tara Fernandes', '+91 90000 00003', '56 Example Lane, Udupi',      'MANAGER'),
('riya.customer', 'riya.customer@example.com', '{bcrypt}$2a$10$j9D4hPiiA1pSX9No1AHNPOBjm9NUJTcfPpA7YgA3xmqZC1vO8pjxm', 'Riya Kapoor',    '+91 90000 00004', '78 Test Avenue, Bengaluru',   'CUSTOMER'),
('arjun.customer','arjun.customer@example.com','{bcrypt}$2a$10$j9D4hPiiA1pSX9No1AHNPOBjm9NUJTcfPpA7YgA3xmqZC1vO8pjxm', 'Arjun Nair',     '+91 90000 00005', '90 Placeholder Park, Mysuru', 'CUSTOMER');

insert into restaurants (owner_id, name, email, phone, address)
select id, 'Spice Route Kitchen', 'hello@spiceroute.example.com', '+91 90000 10001', '1 Demo Market, Bengaluru'
from users where username = 'meera.manager';
insert into restaurants (owner_id, name, email, phone, address)
select id, 'Coastal Grill', 'hello@coastalgrill.example.com', '+91 90000 10002', '2 Sample Beach Road, Mangaluru'
from users where username = 'kabir.manager';
insert into restaurants (owner_id, name, email, phone, address)
select id, 'The Grand Thali House', 'hello@grandthali.example.com', '+91 90000 10003', '3 Example Circle, Udupi'
from users where username = 'tara.manager';

insert into menu_items (restaurant_id, name, description, price, image_url)
select r.id, d.name, d.description, d.price, d.image_url
from (values
  ('Spice Route Kitchen', 'Juicy Masala Paneer Kathi Roll', 'Juicy Masala Paneer Kathi Roll loaded with Masala Paneer chunks, onion & Mayo.', 40, '/images/seed/masala-paneer-kathi-roll.jpg', 1),
  ('Coastal Grill', 'Meurig Fish', 'Try Meurig - A whole Pomfret fish grilled with tangy marination & served with grilled onions and tomatoes.', 60, '/images/seed/meurig.jpg', 2),
  ('The Grand Thali House', 'Chocolate Hazelnut Truffle', 'Lose all senses over this very delicious chocolate hazelnut truffle.', 99, '/images/seed/chocolate-hazelnut-truffle.jpg', 3),
  ('Spice Route Kitchen', 'Happy Happy Choco Chip Shake', 'Happy Happy Choco Chip Shake - a perfect party sweet treat.', 80, '/images/seed/happy-happy-choco-chip-shake.jpg', 4),
  ('Coastal Grill', 'Spring Rolls', 'Crispy golden Spring Rolls packed with vegetables and served with a sweet chilli dip.', 65, '/images/seed/spring-rolls.jpg', 5),
  ('The Grand Thali House', 'Baahubali Thali', 'Baahubali Thali is accompanied by Kattapa Biriyani, Devasena Paratha, Bhalladeva Patiala Lassi', 75, '/images/seed/baahubali-thali.jpg', 6),
  ('Spice Route Kitchen', 'Cheese Blast Sandwich', 'A toasted sandwich bursting with three cheeses, sweet corn and capsicum.', 90, '/images/seed/cheese-blast-sandwich.jpg', 7),
  ('Spice Route Kitchen', 'Shot Gun Chicken Burger', 'A crunchy fried chicken burger with a smoky peri-peri sauce.', 120, '/images/seed/shot-gun-chicken-burger.jpg', 8),
  ('Coastal Grill', 'Crispy Pakoras', 'Hot onion and spinach pakoras, best with mint chutney and a cup of chai.', 50, '/images/seed/pakoras.jpg', 9),
  ('Coastal Grill', 'Farmhouse Pizza', 'A hand-tossed pizza topped with mushrooms, tomatoes, onions and capsicum.', 199, '/images/seed/pizza.jpg', 10),
  ('The Grand Thali House', 'Chocolate Golgappe', 'Crisp golgappe filled with chocolate mousse and topped with sprinkles.', 70, '/images/seed/chocolate-golgappe.jpg', 11),
  ('The Grand Thali House', 'Magnum Upside Down', 'A chocolate ice cream dessert with a crunchy upside-down twist.', 110, '/images/seed/magnum-upside-down.jpg', 12)
) as d(restaurant, name, description, price, image_url, sort)
join restaurants r on r.name = d.restaurant
order by d.sort;

-- Two sample orders so the manager's View Order Details page has something to show.
insert into orders (order_number, customer_id, restaurant_id, status, payment_method, payment_status,
                    delivery_address, total, checkout_key, created_at)
select 'FE261201DEMO01', u.id, r.id, 'PLACED', 'CASH_ON_DELIVERY', 'PENDING', u.address, 160,
       '00000000-0000-4000-8000-000000000001', timestamptz '2026-12-01 13:05:00+05:30'
from users u, restaurants r where u.username = 'riya.customer' and r.name = 'Spice Route Kitchen';
insert into orders (order_number, customer_id, restaurant_id, status, payment_method, payment_status,
                    delivery_address, total, checkout_key, created_at)
select 'FE261203DEMO02', u.id, r.id, 'PLACED', 'ONLINE_DEMO', 'PAID_DEMO', u.address, 210,
       '00000000-0000-4000-8000-000000000002', timestamptz '2026-12-03 20:40:00+05:30'
from users u, restaurants r where u.username = 'arjun.customer' and r.name = 'Spice Route Kitchen';

insert into order_items (order_id, menu_item_id, item_name, unit_price, quantity, line_total)
select o.id, m.id, m.name, m.price, 2, m.price * 2
from orders o join menu_items m on m.name = 'Happy Happy Choco Chip Shake'
where o.order_number = 'FE261201DEMO01';
insert into order_items (order_id, menu_item_id, item_name, unit_price, quantity, line_total)
select o.id, m.id, m.name, m.price, 1, m.price
from orders o join menu_items m on m.name in ('Cheese Blast Sandwich', 'Shot Gun Chicken Burger')
where o.order_number = 'FE261203DEMO02';
