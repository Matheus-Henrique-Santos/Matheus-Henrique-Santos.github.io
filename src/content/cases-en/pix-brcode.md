---
project: pix-brcode
title: "pix-brcode — Pix BR Code"
summary: "Case study of pix-brcode, a Clojure library and API that generates and parses the Pix copy-and-paste code (Brazil's Central Bank EMV format) with CRC16 and per-field errors."
problem: "The copy-and-paste code of Pix (Brazil's instant payment system) is a rigid text format (EMV QRCPS-MPM) with nested fields, fixed lengths and a checksum. Generating it with a non-compliant field makes the bank app reject the QR code; parsing it without validation opens the door to untrusted external data."
solution:
  - "Static and dynamic BR Code generation, with amount, txid and the PSP URL."
  - "Parsing and validation that return 422 with every problem, field by field, instead of stopping at the first one."
  - "QR code PNG in a configurable size, ready to display at checkout."
  - "Warnings when the name or city must be truncated or normalized to fit the standard."
  - "OpenAPI 3.1 with Swagger UI and a request body limit (8 KB → 413) for hostile input."
diagram:
  src: /diagramas/en/pix-brcode.svg
  alt: "The client system calls the Reitit API to generate, parse or render the QR code; input goes through malli validation and reaches the pure EMV TLV library with CRC16, which returns the copy-and-paste code or the PNG."
decisions:
  - "Pure functions and plain data — the API is a thin shell over the library, which can be used without HTTP."
  - "TLV encoding and CRC16-CCITT implemented in-house and property-tested, with no third-party library in the core."
  - "Per-field errors with a stable code and Portuguese messages (malli), all reported at once."
  - "No state and no key — generating and parsing a BR Code stores nothing, so it scales horizontally without a database."
  - "Input capped at 8 KB and a 422 per problem type, never a 500 for malformed data."
tests:
  - "Property-based tests (test.check) — decode(encode(x)) = x and the CRC is always valid for generated inputs."
  - "Examples from the Bacen (Brazil's Central Bank) manual as fixed cases, plus HTTP API tests covering the error codes (Kaocha + clj-kondo)."
  - "The CI smoke test brings up the image with the same ./dev.sh used locally and generates, parses and renders a BR Code through the API."
run:
  wsl: git clone https://github.com/Matheus-Henrique-Santos/pix-brcode.git && cd pix-brcode && ./dev.sh
  windows: git clone https://github.com/Matheus-Henrique-Santos/pix-brcode.git; cd pix-brcode; powershell -ExecutionPolicy Bypass -File .\dev.ps1
  url: http://localhost:8070/docs
  login: no key
  note: stateless API; nothing is stored
---

The core is a Clojure library of pure functions: building and parsing the TLV structure of the EMV standard, computing
the CRC16 and applying each field's rules. The HTTP API (Reitit + malli) only validates the input, calls the library and
translates the result into JSON, PNG or `application/problem+json`.

Since nothing is stored, there is no database or session: the same jar runs as a library inside another JVM service or
as a standalone API behind a load balancer.
