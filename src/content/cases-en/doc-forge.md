---
project: doc-forge
title: "doc-forge — document and PDF API"
summary: "Case study of doc-forge, a multi-tenant service that renders PDFs with a real browser, manipulates PDFs and delivers them via a queue, S3 storage and webhooks."
problem: "Generating good-looking PDFs is a recurring problem in every project. Libraries like dompdf don't support modern CSS, every system ends up with its own workaround, and nobody isolates the third-party HTML that arrives to be turned into a document."
solution:
  - "HTML or a versioned template plus data becomes a PDF in Chromium, synchronously or through a queue with a completion webhook."
  - "Merge, split, stamp and compress PDFs, and convert images to PDF."
  - "Files kept in S3 storage with expiring signed URLs, or downloaded through the API itself when the client can't reach S3."
  - "Per-system API keys with scopes, per-tenant quotas and file types verified by content."
  - "TypeScript SDK and Laravel package; Torque and the clinic already generate PDFs through it."
  - "Fair queueing across clients (picking the next job with 1 million queued went from ~97 ms to ~1.4 ms), conversions in worker threads with a time limit that never stall /health, and cleanup of old payloads and orphaned files."
diagram:
  src: /diagramas/en/doc-forge.svg
  alt: "The client system sends HTML, a template or PDFs to the Fastify API; the synchronous renderer or the PostgreSQL queue worker uses the isolated Chromium, stores the result in RustFS or S3 and notifies the client via an HMAC-signed webhook."
decisions:
  - "Chromium via Playwright, because modern CSS (grid, flex, fonts) has to come out exactly as it does in the browser."
  - "Isolated rendering — JavaScript disabled, network blocked, timeout and page limit, against SSRF and hangs."
  - "Queue in PostgreSQL with FOR UPDATE SKIP LOCKED and a per-job lease, no Redis; a poison job is marked failed."
  - "File type detected from magic bytes, not the name — nota.pdf with HTML inside is rejected with 415."
  - "RFC 9457 errors with a stable code, so clients handle them by code rather than by message text."
tests:
  - "Vitest with real PostgreSQL and RustFS (Testcontainers), covering rendering, the queue, webhooks and tenant isolation."
  - "SDK tests against the same contract, plus tests of the OpenAPI spec generated from the schemas."
  - "Torque's \"Ecosystem e2e\" job generates the estimate PDF through this service, with no local fallback."
run:
  wsl: git clone https://github.com/Matheus-Henrique-Santos/doc-forge.git && cd doc-forge && ./dev.sh
  windows: git clone https://github.com/Matheus-Henrique-Santos/doc-forge.git; cd doc-forge; powershell -ExecutionPolicy Bypass -File .\dev.ps1
  url: http://localhost:8100/docs
  login: df_dev_matheus_123
  note: dev key, rejected in production
---

A Node 24 + TypeScript service with Fastify 5 and zod 4: the API validates requests, stores metadata and jobs in PostgreSQL 17 and
keeps files in S3-compatible storage (RustFS in the local environment). The synchronous renderer and the queue
worker use the same isolated Chromium.

Each system has its own key and only sees its own files, templates and jobs. Projects talk to
doc-forge through an adapter with a default local driver — they keep working without it.
