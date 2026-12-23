---
project: meus-gastos
title: Meus Gastos — personal finance
summary: Case study of Meus Gastos, personal and family finance in Laravel with derived balances, duplicate-free imports and alerts through a swappable channel.
problem: Anyone who wants to know where every real (R$) goes ends up maintaining a spreadsheet by hand, pulling together accounts, cards and statements from several banks. Families who share household bills need all of this in one place, with different roles for each person.
solution:
  - Accounts, categories and transactions with paired transfers, duplicate-free OFX and CSV statement import and automatic categorization rules.
  - Credit cards with derived statements, installments of up to 48 payments, bill payment, refunds and credit limit.
  - Monthly budget with alerts at 80% and 100% (once per threshold), scheduled recurring transactions and savings goals.
  - Bank connection through an Open Finance aggregator, with an HMAC webhook and an offline demo bank.
  - Family with invitations and roles (member and read-only) and a v1 REST API with permission-scoped tokens.
diagram:
  src: /diagramas/en/meus-gastos.svg
  alt: Livewire screens, the API and the scheduler write through the Ledger, the single write path, which persists to PostgreSQL; the bank aggregator arrives via HMAC webhook to the queue, which runs the OFX/CSV importer; budget alerts go out by email or through notifica-api.
decisions:
  - A single write path (Ledger) — sign, category and both legs of a transfer in a single transaction.
  - Balances and card statements derived from transactions, never stored — there is no mismatched balance to fix.
  - Importing twice does not duplicate — the import key (FITID or hash) is unique per account in the database.
  - A budget alert goes out once — the event fires after commit and each threshold is reserved in a unique index.
  - Alerts behind a swappable channel (email or notifica-api, with Idempotency-Key) — without the service, nothing changes.
tests:
  - Pest 4 against PostgreSQL (some rules live in CHECKs and indexes), Larastan level 6 and Pint; one test pins the dashboard at 8 queries.
  - Playwright on the Docker stack — new account with an expense, transfer and income checking the balance, OFX imported twice, budget, API token and mobile.
  - Docker Compose smoke test, front-end build, development scripts and dependency auditing.
run:
  wsl: git clone https://github.com/Matheus-Henrique-Santos/meusGastosMensais.git meus-gastos && cd meus-gastos && ./dev.sh
  windows: git clone https://github.com/Matheus-Henrique-Santos/meusGastosMensais.git meus-gastos; cd meus-gastos; powershell -ExecutionPolicy Bypass -File .\dev.ps1
  url: http://localhost:8020
  login: Matheus / 123
  note: "Mailpit at http://localhost:8045"
---

The heart of it is the `Ledger`, the only code allowed to write transactions. Screens, API, importer and recurring transactions
all go through it, so the rules for sign, category and paired transfers apply to every entry path.
Account balances and card statements are always computed from the transactions.

Bank imports arrive in two ways — an OFX/CSV file uploaded by the user or an HMAC webhook from the aggregator —
and end up in the same importer, with deduplication guaranteed by a unique index. Budget alerts can go out
by email or through [notifica-api](https://github.com/Matheus-Henrique-Santos/notifica-api), selected by an
environment variable.
