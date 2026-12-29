---
project: notifica-api
title: "notifica-api — multichannel notifications"
summary: "Case study of notifica-api, a Go service that delivers email and WhatsApp messages with a queue, deduplication, recipient preferences and status webhooks."
problem: "Repair-shop reminders, estimate alerts and invitations were each sent a different way in each project, with no deduplication, no respect for the recipient's local time and no way of knowing whether the message arrived."
solution:
  - "POST /v1/messages with a versioned template and a dedupe_key — repeating the request returns the original message, with no new send."
  - "Queue in PostgreSQL (River) with retries and backoff, plus scheduling via send_at."
  - "Per-recipient preferences, link-based opt-out with List-Unsubscribe One-Click and quiet hours in the recipient's time zone."
  - "WhatsApp Cloud API with an approved template and an encrypted token; plain-text + HTML email over SMTP."
  - "HMAC-signed status webhooks, a TypeScript SDK and a Laravel package."
  - "Fair queueing per client with aging priority (promotion in ~1 ms with 1 million messages), a sweep for stuck messages that never sends twice, W3C tracing from request to send and Prometheus metrics on the internal network only."
diagram:
  src: /diagramas/en/notifica-api.svg
  alt: "The client system sends the message with a dedupe_key to the Go API; the request and the River queue job are written in the same PostgreSQL transaction, and workers apply preferences and quiet hours before delivering by email or WhatsApp and notifying the client via an HMAC webhook."
decisions:
  - "Go with the standard library's net/http — dispatching is concurrent I/O and the final binary is small."
  - "PostgreSQL as both source of truth and queue (River), so the request and the job are created in the same transaction, with no Redis."
  - "Templates with missingkey=error — a missing variable is an immediate 422, never an email saying \"no value\"."
  - "The same dedupe_key with different content is a 422, so a retry never turns into a different message."
  - "Per-client API keys with scopes, only the SHA-256 hash stored in the database, and data isolated between clients."
tests:
  - "go test against a real PostgreSQL (Testcontainers), covering the queue, dedupe, preferences, quiet hours and webhooks."
  - "A test that checks the OpenAPI spec against the server's routes, plus Redocly validation in CI."
  - "Torque sends its service reminder through this service in the \"Ecosystem e2e\" job and checks the email in notifica's Mailpit."
run:
  wsl: git clone https://github.com/Matheus-Henrique-Santos/notifica-api.git && cd notifica-api && ./dev.sh
  windows: git clone https://github.com/Matheus-Henrique-Santos/notifica-api.git; cd notifica-api; powershell -ExecutionPolicy Bypass -File .\dev.ps1
  url: http://localhost:8090/docs
  login: nt_dev_matheus_123
  note: "dev key; emails in Mailpit at http://localhost:8095"
---

A single Go binary with the API and the workers. A message request is validated and rendered immediately (a template error
returns 422 right away) and enters the River queue in the same transaction that stores it, so there is never an accepted
message without a job or a job without a message.

The workers apply the recipient's preferences and quiet hours before delivering, record the status and
notify the client system via a signed webhook. Torque, Meus Gastos and the other projects talk to it through an adapter.
