---
project: torque
title: Torque — auto repair shop management
summary: Case study of Torque, a Laravel auto repair shop system integrated with three in-house services through adapters and tested end to end in CI.
problem: Small and mid-sized repair shops track quotes, the shop floor, inventory and cash on paper, spreadsheets or WhatsApp. The quote changes after the customer has accepted it, a part leaves inventory twice, a service bay gets double-booked and the car leaves without being paid for.
solution:
  - Numbered quote with a PDF, approved by the customer item by item through a signed link, no login required (time, IP and browser are recorded).
  - Work order containing only the approved items, a Livewire shop-floor board and parts deducted when work starts; with no stock, the work order is set to "waiting for parts".
  - Scheduling of service bays and lifts with no double booking.
  - Payments by payment method, refunds, PDF receipts and a daily cash register; the car is only handed over once fully paid.
  - Warranty and service reminders by date or mileage, a dashboard, an audit log and an API with narrowly scoped permission tokens.
  - "W3C tracing that follows a reminder to the notifica-api send with the same trace_id, an optional dashboard (Prometheus + Grafana) with requests, latency, errors and queues of the three services, moving a vehicle to another customer and quotes with an expiry date."
diagram:
  src: /diagramas/en/torque.svg
  alt: The Laravel web app and API write to PostgreSQL; the queue and scheduler send emails; through configurable drivers, scheduling goes to agenda-api (which sends back signed webhooks), PDFs to doc-forge and reminders to notifica-api.
decisions:
  - Per-shop isolation that fails closed — with no shop in context, queries return nothing, and another shop's data responds with 404.
  - Inventory as an append-only ledger with SELECT … FOR UPDATE and triggers — the balance is never overwritten and never goes negative.
  - Double booking prevented by the database itself, with an exclusion constraint (btree_gist, tsrange per bay).
  - Idempotent parts deduction keyed by work order line — a double click or rework never deducts the same part twice.
  - Scheduling, PDF and notifications behind contracts with a default local driver — without the external services, nothing changes.
tests:
  - Pest 4 against PostgreSQL 16 on PHP 8.3 and 8.4, Larastan level 6, Pint and dependency auditing.
  - Playwright on the Docker stack — login, quote → approval via link → work order → inventory → payment → handover, API token and every screen on mobile; `./dev.sh validate video` records each flow to watch later.
  - An "Ecosystem e2e" job builds agenda-api, notifica-api and doc-forge from source and verifies booking, cancellation via webhook, PDF and reminders for real.
run:
  wsl: git clone https://github.com/Matheus-Henrique-Santos/mechanical_project.git torque && cd torque && ./dev.sh
  windows: git clone https://github.com/Matheus-Henrique-Santos/mechanical_project.git torque; cd torque; powershell -ExecutionPolicy Bypass -File .\dev.ps1
  url: http://localhost:8030
  login: Matheus / 123
  note: "Mailpit at http://localhost:8055"
---

A Laravel monolith with three roles in the same Docker image: web application (Blade + Livewire) with the v1 REST API,
queue worker and scheduler. The repair shop domain — quotes, work orders, inventory, cash — lives entirely in PostgreSQL,
with the rules that cannot fail (balance, booking, numbering) enforced by constraints, triggers or locks in the database itself.

Scheduling, PDF and notifications sit behind contracts (`BayScheduler`, `DocumentRenderer`, notification driver).
The default is the local driver; by changing an environment variable, Torque switches to
[agenda-api](https://github.com/Matheus-Henrique-Santos/agenda-api),
[doc-forge](https://github.com/Matheus-Henrique-Santos/doc-forge) and
[notifica-api](https://github.com/Matheus-Henrique-Santos/notifica-api). The adapter is tested against the
real service in CI, not just against a fake: that test is what caught a mismatched PDF contract that had
previously been masked by the local fallback.
