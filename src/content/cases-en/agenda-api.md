---
project: agenda-api
title: "agenda-api — pluggable scheduling and bookings"
summary: "Case study of agenda-api, a multi-tenant scheduling service with business hours, holidays, overlap-free bookings under concurrency, reminders and webhooks."
problem: "A repair shop and a clinic needed the same thing — resources with business hours, Brazilian holidays and bookings that never overlap, even with two staff members clicking the same time slot — and every system reimplemented scheduling from scratch."
solution:
  - "Resources (professional, service bay, room) with weekly business hours, date-specific exceptions, capacity and their own time zone."
  - "National and state-level holidays, with availability computed in slots."
  - "Bookings, rescheduling and cancellation with an Idempotency-Key and capacity enforced under concurrency."
  - "Reminders with configurable lead time and booking.* events delivered via HMAC-signed webhooks."
  - "Torque and controlador_agendas already use agenda-api through an adapter, tested against the real service in CI."
diagram:
  src: /diagramas/en/agenda-api.svg
  alt: "Torque and controlador_agendas call the Fastify API with their own ag_ keys; availability accounts for business hours, exceptions and holidays, the booking is stored in PostgreSQL without overlap, and the database-backed queue delivers reminders and HMAC webhooks back to the systems."
decisions:
  - "Node 24 + TypeScript + Fastify 5 + zod 4, with PostgreSQL 17 as the source of truth and no Redis."
  - "Each booking locks the resource's schedule with pg_advisory_xact_lock before counting existing bookings."
  - "Idempotency-Key reserved in the database before the operation — repeating it, even concurrently, returns the same result."
  - "The event is written in the same transaction as the booking; a rejected request produces no webhook."
  - "Times stored in minutes in each resource's IANA time zone, and ag_ keys with scopes and per-client isolation."
tests:
  - "Vitest with a real PostgreSQL (Testcontainers), including 20 simultaneous requests for the same time slot."
  - "Contract tests validating real responses against the OpenAPI schemas (ajv)."
  - "Torque and controlador_agendas spin up agenda-api from source in CI and verify booking, conflict and cancellation via webhook."
run:
  wsl: git clone https://github.com/Matheus-Henrique-Santos/agenda-api.git && cd agenda-api && ./dev.sh
  windows: git clone https://github.com/Matheus-Henrique-Santos/agenda-api.git; cd agenda-api; powershell -ExecutionPolicy Bypass -File .\dev.ps1
  url: http://localhost:8110/docs
  login: ag_dev_matheus_123
  note: dev key, rejected in production
---

The API computes availability from the resource's weekly business hours, date-specific exceptions and holidays, and
stores bookings in PostgreSQL with that resource's schedule locked for the duration of the transaction. That way capacity
holds even when several systems book at the same time.

The events (`booking.created`, `booking.moved`, `booking.cancelled`, `booking.reminder`) are created in the booking's
transaction and sent out via signed webhook. That is how Torque removes a booking cancelled in agenda-api from its own dashboard.
