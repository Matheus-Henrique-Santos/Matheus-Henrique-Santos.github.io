---
project: controlador-agendas
title: controlador_agendas — physical therapy clinic
summary: Case study of controlador_agendas, physical therapy clinic management in NestJS and React with concurrent scheduling, immutable clinical records and AI that cites its sources.
problem: Physical therapy clinics need a schedule with controlled overlap (group Pilates), session packages and Brazilian public holidays, plus clinical records with legal validity — and each clinic must only see its own data.
solution:
  - Interactive drag-and-drop schedule, concurrent capacity per practitioner and search for the next open slots, respecting working hours, absences and holidays.
  - Session packages with preview, confirmation and "this and following" changes.
  - SOAP clinical notes with a SHA-256 signature that locks the record; corrections only via addendum, plus an access trail for LGPD (Brazil's data protection law).
  - AI assistant, enabled only with the clinic owner's consent and never for a patient who opted out, that proposes corrections as a diff with personal data masked, searches PubMed for evidence validating each PMID and answers questions about patient history citing the source excerpt.
  - Daily dashboard, email reminders 24 h in advance, session receipts in PDF (local or through doc-forge) and reports in Excel and PDF.
  - "AI spend under control: a daily cap per clinic checked before every call, every use recorded (including the ones that failed but were billed), and closing the clinic from the screen, with 30 days to reopen it."
diagram:
  src: /diagramas/en/controlador-agendas.svg
  alt: The React web app calls the NestJS API over REST with JWT; the API writes to PostgreSQL with pgvector, queues reminders in Redis for jobs that send email directly or through notifica-api, sends masked text to the AI provider, queries PubMed and, optionally, delegates bookings to agenda-api, which sends back signed webhooks.
decisions:
  - A single availability rule in pure functions for both searching and booking — every slot offered can actually be booked.
  - Capacity checked under pg_advisory_xact_lock in the same transaction as the INSERT — two simultaneous requests never take the last slot.
  - Signed clinical records immutable in the database too (SHA-256 hash and a trigger that rejects UPDATE and DELETE).
  - AI as an aid, never as the author — proposals as a diff, personal data masked before leaving the server, citations verified on the server.
  - Holidays computed from Easter, with no external API, and an IANA time zone per clinic.
tests:
  - API with Jest and Supertest, e2e on real PostgreSQL and Redis (isolation between clinics, scheduling, clinical records) and migration:check against the entities.
  - Web with oxlint, Vitest, Testing Library and axe-core.
  - Playwright in the browser — login, patient, signing a progress note, front-desk permissions and scheduling in the clinic's time zone; the API e2e builds the real agenda-api from source.
run:
  wsl: git clone https://github.com/Matheus-Henrique-Santos/clinica.git controlador-agendas && cd controlador-agendas && ./dev.sh
  windows: git clone https://github.com/Matheus-Henrique-Santos/clinica.git controlador-agendas; cd controlador-agendas; powershell -ExecutionPolicy Bypass -File .\dev.ps1
  url: http://localhost:8041
  login: Matheus / 123
  note: "requires Node 22+ and Docker; API at http://localhost:8040/docs"
---

A classic SPA/API split: React 19 with Vite in the browser, NestJS 11 on the server, TypeORM with migrations
checked in CI, Redis with Bull for reminders. Role-based permissions with CASL; every query is filtered by the
user's clinic, and isolation between clinics has its own test against the real database.

AI is a product feature with explicit boundaries: text leaves the server with personal data
masked, the suggestion comes back as a diff for the practitioner to accept or reject, and every citation (a PubMed PMID or
an excerpt of the history retrieved with pgvector) is verified on the server before it appears on screen. The schedule can
delegate bookings to [agenda-api](https://github.com/Matheus-Henrique-Santos/agenda-api), with a sweep for
orphaned bookings, and reminder, confirmation and cancellation emails can go out through
[notifica-api](https://github.com/Matheus-Henrique-Santos/notifica-api) (`NOTIFY_DRIVER=notifica-api`), with a
deduplication key per appointment — the API e2e checks in the service's Mailpit that the reminder arrives only once.
