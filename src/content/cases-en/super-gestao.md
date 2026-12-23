---
project: super-gestao
title: Super Gestão — purchasing and inventory
summary: Case study of Super Gestão, a multi-tenant Laravel SaaS for purchasing and inventory with balances computed from a ledger of immutable movements.
problem: Small businesses with several branches live with inventory balances that don't add up, restocking done by eye and purchase orders received twice. In a SaaS, it also has to be guaranteed that each company sees only its own data.
solution:
  - Suppliers with validated CNPJ (Brazilian company tax ID, including the new alphanumeric format) and products with SKU, price in cents, minimum, maximum, cost and lead time per supplier.
  - Inventory per branch with receipts, issues, transfers and stock-count adjustments, plus below-minimum alerts.
  - Purchase orders from draft to received, with idempotent partial receiving that posts stock in.
  - Restocking suggestions per branch and lowest-cost supplier, which become draft orders, plus a daily email alert.
  - Queued CSV product import with per-row errors, team with roles and invitations, audit log and a v1 REST API with tokens.
diagram:
  src: /diagramas/en/super-gestao.svg
  alt: The Laravel web app and API call the domain (StockLedger and ReorderPlanner), which writes to PostgreSQL; CSV import and invitations go to the queue, the scheduler triggers the daily restocking run and the queue sends emails.
decisions:
  - Single database with tenant_id and isolation that fails closed — with no company in context, no query returns data.
  - Inventory as a ledger of immutable movements, with StockLedger as the only writer and a trigger that blocks UPDATE and DELETE.
  - Idempotent receiving with a UUID key per order — a double click does not post stock twice, and an order is never received beyond its quantity.
  - PC-000001 numbering per company with the company row locked — simultaneous orders do not collide.
  - Append-only audit log with a snapshot of the name instead of a foreign key — history does not break when something is renamed.
tests:
  - Pest 4 (feature, unit and architecture) against PostgreSQL 16 on PHP 8.3 and 8.4, Larastan level 6 and Pint; one test compares the routes against the OpenAPI spec.
  - Playwright on the Docker stack — dev login, master data, purchase flow through to inventory, API with a token created in the UI and mobile layout.
  - Docker Compose smoke test, development scripts (ShellCheck, PSScriptAnalyzer, Pester) and dependency auditing.
run:
  wsl: git clone https://github.com/Matheus-Henrique-Santos/super-management-app.git && cd super-management-app && ./dev.sh
  windows: git clone https://github.com/Matheus-Henrique-Santos/super-management-app.git; cd super-management-app; powershell -ExecutionPolicy Bypass -File .\dev.ps1
  url: http://localhost:8010
  login: Matheus / 123
  note: "Mailpit at http://localhost:8035"
---

Laravel with Livewire for the UI and the same domain layer serving both the web app and the API. The core is
inventory: there is no editable balance column. Every receipt, issue, transfer or adjustment is an
immutable movement written by a single service (`StockLedger`) under `SELECT … FOR UPDATE`, and the balance is derived from them.

Multi-tenancy is column-based (`tenant_id`) with a global scope that fails closed, and another company's id
responds with 404. CSV import, invitations and the daily restocking alert run on the queue and scheduler, in the same
Docker image as the application.
