---
project: ledger-api
title: "ledger-api — double-entry ledger for digital accounts"
summary: "Case study of ledger-api, a double-entry ledger in Java and Spring Boot with idempotent transfers, safe concurrency and a transactional outbox to Kafka."
problem: "Digital account systems keep failing in the same places: money stored as floating point, balances updated without a lock, duplicate transfers when the client retries the request, and events published even when the transaction was rolled back."
solution:
  - "Immutable double-entry accounts and entries; a reversal is an opposite entry, never an UPDATE."
  - "Transfers modeled on Pix (Brazil's instant payment system), with a mandatory Idempotency-Key, daily limits and a configurable nighttime Pix rule."
  - "Materialized balance and a daily snapshot, so the statement never has to scan the entire history."
  - "Events published through a transactional outbox and a relay to Kafka, with poison-message handling."
  - "Cursor-paginated statement, reconciliation (debits = credits) and multi-tenant API keys with an admin scope."
diagram:
  src: /diagramas/en/ledger-api.svg
  alt: "The client system calls the Spring Boot API with an Idempotency-Key; the application uses the pure domain, locks the accounts in PostgreSQL in id order and writes the event to the outbox in the same transaction, which a relay publishes to Kafka."
decisions:
  - "Cents as long with Math.*Exact arithmetic — overflow is an error and never wraps around; BigDecimal only for rates."
  - "SELECT … FOR UPDATE on the accounts involved, always in id order, so A→B and B→A never deadlock each other."
  - "The same Idempotency-Key returns the same result (200 + Idempotent-Replayed); with a different body, 422."
  - "The event exists if, and only if, the transfer was committed — the outbox is written in the same transaction as the entry."
  - "api → application → domain layers, with a domain free of Spring and the database, enforced by ArchUnit in the build."
tests:
  - "JUnit against a real PostgreSQL 17 (Testcontainers), including 50 simultaneous withdrawals from an account holding R$ 10 with no negative balance."
  - "ArchUnit enforces the dependencies between layers; dev.sh and dev.ps1 go through ShellCheck, PSScriptAnalyzer and Pester."
  - "The CI smoke test brings up the stack with the same ./dev.sh used locally, makes a transfer, repeats it with the same key (200) and reads the event from Kafka."
run:
  wsl: git clone https://github.com/Matheus-Henrique-Santos/ledger-api.git && cd ledger-api && ./dev.sh
  windows: git clone https://github.com/Matheus-Henrique-Santos/ledger-api.git; cd ledger-api; powershell -ExecutionPolicy Bypass -File .\dev.ps1
  url: http://localhost:8060/swagger-ui.html
  login: lg_dev_matheus_123
  note: dev key, development profile only
---

A layered Spring Boot 4 service: the API translates HTTP, the application layer orchestrates the use cases, and the domain —
`Money`, account, entry — knows nothing about the framework or the database. Infrastructure is just adapters.

Every money movement goes through PostgreSQL with the accounts locked in order; the entry, the materialized balance and
the outbox event are written in the same transaction. A relay reads the outbox and publishes to Kafka, so consumers
never see an event for a transfer that didn't happen.
