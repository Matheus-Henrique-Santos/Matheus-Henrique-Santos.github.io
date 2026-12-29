---
project: ecommerce
title: Laravel online store
summary: Case study of a Laravel online store that handles checkout concurrency, usage-limited coupons and idempotent payment webhooks.
problem: A reference online store built to sell without the classic e-commerce bugs — the last unit sold twice, a coupon exceeding its usage limit, a duplicate order on a double click and a payment confirmed twice by the gateway.
solution:
  - Storefront with search, filtering and sorting via the URL, product page and cart (session for guests, database for customers) merged on login.
  - Transactional checkout with coupons (percentage, fixed amount, minimum order value, usage limit and per-customer usage).
  - Payment behind a gateway contract, with an HMAC webhook processed on a queue; orders unpaid after 30 minutes are cancelled and the stock is returned.
  - Queued order lifecycle emails and a back office with product management and image upload.
  - v1 REST API for catalog and orders with tokens.
  - "Full or per-item returns: stock comes back only for what was chosen (with a damaged option), the refund is proportional with the coupon discount split to the cent, and it only counts as refunded once confirmed."
diagram:
  src: /diagramas/en/ecommerce.svg
  alt: Store, admin and API call the cart and order use cases, which write to PostgreSQL and publish events to the queue after commit; the payment gateway arrives via HMAC webhook to the queue; the queue sends emails and the scheduler expires unpaid orders.
decisions:
  - Checkout with SELECT … FOR UPDATE on products in id order — no deadlocks, and the last unit is never sold twice.
  - Coupon locked after the products and revalidated on the order — the usage limit is not exceeded by simultaneous purchases.
  - Webhook with HMAC-SHA256 (hash_equals, fails closed) and idempotent at two layers (unique index and processed_at in the same commit).
  - Domain events dispatched only after commit — no email goes out about a rolled-back order.
  - Price frozen on the order and a public YYYYMMDD-XXXXXX number — editing the product does not change past orders, and the URL does not expose the id.
tests:
  - Around 370 Pest tests (feature, unit and architecture) against PostgreSQL 16 on PHP 8.3 and 8.4, Larastan level 6 with no baseline and Pint.
  - Playwright on the Docker stack — product creation in the back office, a guest who signs up and buys with a coupon through to approved payment, catalog API and mobile.
  - One test compares the API routes against the OpenAPI spec, plus the Docker Compose smoke test and the development scripts.
run:
  wsl: git clone https://github.com/Matheus-Henrique-Santos/ecommerceLaravel.git && cd ecommerceLaravel && ./dev.sh
  windows: git clone https://github.com/Matheus-Henrique-Santos/ecommerceLaravel.git; cd ecommerceLaravel; powershell -ExecutionPolicy Bypass -File .\dev.ps1
  url: http://localhost:8050
  login: Matheus / 123
  note: "sign in at /admin; Mailpit at http://localhost:8075"
---

Laravel with Livewire in the store and the back office, and explicit use cases (cart, place order, cancel
order) called by both the web app and the API. Checkout is a single transaction that locks the products in id order,
then the coupon, and only then writes the order with the frozen price.

Payment comes in through a gateway contract (the default driver is a fake gateway for development). The
confirmation arrives via a signed webhook, is processed on a queue and is idempotent per event; a scheduler cancels
unpaid orders and returns the stock. Emails go out from events dispatched only after commit.
