# Feature Specification: FoodExploria rebuild on a modern stack

**Feature Branch**: `rebuild/modern-stack`

**Created**: 2026-12-14

**Status**: Approved (all 12 stack and behaviour decisions accepted by the owner on 2026-12-14)

**Input**: Owner request: "Revive FoodExploria. Retain the same functionalities and features, rebuilt
with the latest tech, modern coding standards and a clean structure." Source of truth for existing
behaviour: the 2017 PHP code at git tag `v1-php`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Customer orders food (Priority: P1)

A hungry visitor creates a customer account, logs in, browses every dish from every restaurant in the
Food Zone, adds dishes to the cart, adjusts quantities, checks out, pays by cash on delivery or with the
demo online payment, and gets an order number they can quote later.

**Why this priority**: Ordering food is the reason the app exists.

**Independent Test**: With the seeded restaurants and dishes, a new customer can sign up, order two
dishes from two restaurants and see two saved order numbers on the confirmation page.

**Acceptance Scenarios**:

1. **Given** a guest, **When** they submit the sign-up form with full name, username, email, contact
   number, address and password, **Then** an account is created and a welcome page links to login.
2. **Given** a registered customer, **When** they log in with username and password, **Then** they land
   in the Food Zone; wrong credentials show "Username or password is invalid".
3. **Given** a logged-in customer in the Food Zone, **When** they pick a quantity (1 to 25) and press Add
   to Cart, **Then** the dish is in the cart and the navbar cart count updates.
4. **Given** a dish already in the cart, **When** it is added again, **Then** its quantity increases
   (capped at 25) instead of being refused.
5. **Given** a cart, **When** the customer changes a quantity, removes a line or empties the cart,
   **Then** line totals and the grand total update immediately.
6. **Given** a cart, **When** the customer checks out and chooses Cash on Delivery or completes the demo
   online payment, **Then** one order per restaurant is saved with server-side prices, the cart is
   emptied and the confirmation page shows each order number and total.
7. **Given** the confirmation page, **When** it is reloaded, **Then** the same orders show again and no
   duplicate orders are created.

---

### User Story 2 - Manager runs a restaurant (Priority: P1)

A restaurant manager signs up, logs in, registers their one restaurant, adds dishes with a photo,
views, edits and deletes dishes, and sees every order placed with their restaurant.

**Why this priority**: Without managers there is no menu to order from.

**Independent Test**: A new manager can register a restaurant, add a dish with an uploaded image, see it
in the public Food Zone, edit it, delete it, and see orders that customers placed for it.

**Acceptance Scenarios**:

1. **Given** a guest, **When** they use Manager Sign-up, **Then** a manager account is created.
2. **Given** a logged-in manager with no restaurant, **When** they submit name, email, contact and
   address on My Restaurant, **Then** the restaurant is saved; a second attempt shows "You already have
   a restaurant".
3. **Given** a manager without a restaurant, **When** they try to add a dish, **Then** they are told to
   enter restaurant details first.
4. **Given** a manager with a restaurant, **When** they add a dish with name, price, description and an
   image file, **Then** it appears in View Food Items and in the customer Food Zone.
5. **Given** a manager, **When** they edit a dish's name, price, description or image, **Then** the full
   values are saved (multi-word text is never truncated).
6. **Given** a manager, **When** they tick several dishes and press Delete, **Then** those dishes are
   removed; dishes of other restaurants can never be changed or deleted.
7. **Given** orders for the restaurant, **When** the manager opens View Order Details, **Then** each order
   shows order number, date, dish, price, quantity, customer and total.

---

### User Story 3 - Visitor learns about FoodExploria and gets in touch (Priority: P2)

A visitor reads the home page, About Us and Contact Us pages and sends a message through the contact
form.

**Why this priority**: Brand and trust pages are part of the original product but not the core flow.

**Independent Test**: A guest can open every public page and submit the contact form, and the message
is stored.

**Acceptance Scenarios**:

1. **Given** a guest on Home, **When** the page loads, **Then** it shows the logo, tagline "Good Food is
   Good Mood", the Order Now call to action, three selling points, the welcome story and the three-step
   "How to order" guide.
2. **Given** a guest on Contact Us, **When** they submit name, email, mobile, subject and a message of up
   to 140 characters, **Then** the message is saved and a thank-you notice shows; a live counter shows
   the characters left.

---

### User Story 4 - Navigation adapts to who is signed in (Priority: P2)

The navbar shows Sign Up and Login menus to guests (each with User and Manager options), Welcome,
Food Zone, Cart (count) and Log Out to customers, and Welcome, Manager Control Panel and Log Out to
managers. A back-to-top button appears on long pages.

**Independent Test**: Render the app as guest, customer and manager and check the navbar items.

**Acceptance Scenarios**:

1. **Given** each role, **When** any page renders, **Then** the navbar matches the role as described.
2. **Given** a customer or manager, **When** they open a page for the other role, **Then** they are sent
   to that role's login page.
3. **Given** a logged-in user, **When** they log out, **Then** the session ends and the cart is cleared.

### Edge Cases

- Food Zone with no dishes shows "Oops! No food is available. Stay hungry!".
- Empty cart shows an empty state with a link back to the Food Zone; checkout is not possible.
- A dish deleted after it was added to a cart is rejected at checkout with a clear message.
- Quantities outside 1 to 25, unknown dishes and tampered prices are rejected or ignored by the server.
- Duplicate usernames or emails at sign-up show a field error.
- Image uploads that are not JPEG, PNG or WebP, or larger than 5 MB, are rejected.
- A manager can never read or change another restaurant's dishes or orders (404).

## Requirements *(mandatory)*

### Functional Requirements

Public pages
- **FR-001**: Home page MUST show logo, tagline, "Feeling Hungry? Order Now" call to action, three
  selling points (no minimum order, an order number for every order, superfast delivery), the welcome
  story and the three-step "How to order" guide.
- **FR-002**: About Us page MUST show the team values and mission content.
- **FR-003**: Contact Us page MUST show support contact details, social links and a contact form (name,
  email, mobile, subject, message up to 140 characters with a live counter) whose submissions are saved.
- **FR-004**: The navbar MUST adapt to guest, customer and manager as in User Story 4; a back-to-top
  button and a common footer appear on every page; the layout MUST work on phones.

Accounts
- **FR-010**: Customers and managers MUST be able to sign up with full name, username, email, contact
  number, address and password, and see a welcome page with a link to their login page.
- **FR-011**: Customers and managers MUST log in with username and password on their own login pages
  and log out; logged-in users visiting a login page are redirected to their home area.
- **FR-012**: Passwords MUST be stored as BCrypt hashes; usernames and emails MUST be unique.

Customer ordering
- **FR-020**: Food Zone (customers only) MUST show a three-slide image carousel, a banner and every dish
  with image, name, restaurant, description, price in rupees, a quantity input (1 to 25) and Add to Cart.
- **FR-021**: The cart MUST list dish, quantity (editable), unit price and line total, allow removing a
  line, show the grand total, and offer Empty Cart, Continue Shopping and Check Out.
- **FR-022**: Adding a dish already in the cart MUST increase its quantity (max 25).
- **FR-023**: Checkout MUST show the grand total ("including all service charges, no delivery charge"),
  the delivery address (prefilled from the profile, editable) and two choices: Pay Online and Cash on
  Delivery.
- **FR-024**: Pay Online MUST be a clearly labelled demo with no card fields; Pay Now completes the order
  and Cancel returns to checkout.
- **FR-025**: Placing an order MUST reprice every line from the database, create one order per
  restaurant with a saved unique order number, and be idempotent for a repeated submission.
- **FR-026**: The confirmation page MUST show each order number and total with the original
  guidance text, empty the cart, and survive a reload.

Manager control panel
- **FR-030**: The panel MUST have six sections: My Restaurant, View Food Items, Add Food Item, Edit Food
  Items, Delete Food Items, View Order Details.
- **FR-031**: A manager MUST be able to register exactly one restaurant (name, email, contact, address).
- **FR-032**: Add Food Item MUST take name, price, description and an uploaded image, and MUST require a
  registered restaurant first.
- **FR-033**: Edit Food Items MUST let the manager pick a dish and change name, price, description and
  optionally the image.
- **FR-034**: Delete Food Items MUST allow selecting several dishes and deleting them together.
- **FR-035**: View Order Details MUST list the restaurant's orders with order number, date, dish, unit
  price, quantity, customer username and order total.
- **FR-036**: Every manager action MUST be limited to the manager's own restaurant.

Platform
- **FR-040**: Food images MUST be stored through a storage interface with a local-disk implementation
  for development and an S3-compatible implementation selectable by configuration.
- **FR-041**: The API MUST be documented with OpenAPI and return RFC 9457 problem details for errors.
- **FR-042**: The database schema MUST be created by versioned migrations and seeded with made-up demo
  data only.

### Deliberate changes from the 2017 behaviour

| 2017 behaviour | Rebuild | Reason |
| --- | --- | --- |
| Plain-text passwords | BCrypt hashes | Security |
| Price and name sent from hidden form fields | Server reprices from the database | Price tampering |
| Orders saved when the payment page opens | Saved once, on Pay Now or Cash on Delivery, idempotent | Duplicate orders |
| Random order number shown, never saved | Saved, unique order number per order | Lookup |
| One database row per dish, no total | Order with order items and a total | Data model |
| Adding a dish twice refused | Quantity increases | Owner decision 8 |
| Cart with several restaurants saved as loose rows | One order per restaurant | Owner decision 8 |
| Card number form | Labelled demo, no card fields | Never collect card data |
| Image path typed by hand | Image upload | Owner decision 7 |
| Contact form did nothing | Messages saved | Owner decision 9 |
| "Admin" login and sign-up links led nowhere | Removed | Owner decision 9 |
| "Live order tracking" promise | Reworded to "an order number for every order" | Owner decision 9 |
| Edit form truncated multi-word values | Full values kept | Bug |
| Delete and edit worked without login or ownership | Authenticated, owner-only | Security |

### Key Entities

- **User**: a customer or manager; username, email, full name, contact number, address, role.
- **Restaurant**: owned by exactly one manager; name, email, contact number, address.
- **Menu item (dish)**: belongs to a restaurant; name, description, price, image.
- **Order**: placed by a customer with one restaurant; order number, status, payment method, delivery
  address, total, created time.
- **Order item**: a dish line in an order with the dish name and unit price as they were at order time.
- **Contact message**: name, email, mobile, subject, message, received time.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every item in the feature-parity checklist is ticked and covered by an automated test.
- **SC-002**: A new customer can go from sign-up to a confirmed order in under 2 minutes.
- **SC-003**: `docker compose up` starts the whole app with demo data on a clean machine with one command.
- **SC-004**: No known issue from the 2017 security review remains (see Deliberate changes).
- **SC-005**: Pages are usable on a 375 px wide phone screen.

## Assumptions

- The app is a live portfolio piece; there are no real payments or real restaurants.
- Delivery fee, taxes, order status changes and customer order history are out of scope for this
  rebuild (listed as optional extras in the analysis).
- Contact details and social links are configuration with placeholder defaults.
- All seed people, restaurants, emails and phone numbers are made up.
