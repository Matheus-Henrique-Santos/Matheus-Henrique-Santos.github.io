---
project: doc-forge
title: doc-forge — API de documentos e PDF
summary: Estudo de caso do doc-forge, serviço multi-cliente que gera PDF com navegador real, manipula PDFs e entrega por fila, armazenamento S3 e webhooks.
problem: Gerar PDF bonito é um problema repetido em todo projeto. Bibliotecas como o dompdf não suportam CSS moderno, cada sistema acaba com a própria gambiarra e ninguém isola o HTML de terceiros que chega para virar documento.
solution:
  - HTML ou template versionado + dados viram PDF no Chromium, síncrono ou em fila com webhook de conclusão.
  - Juntar, dividir, carimbar e comprimir PDFs e converter imagens em PDF.
  - Arquivos em armazenamento S3 com URL assinada que expira, ou baixados pela própria API quando o cliente não alcança o S3.
  - Chave de API por sistema com escopos, cota por cliente e tipo de arquivo conferido pelo conteúdo.
  - SDK TypeScript e pacote Laravel; o Torque e a clínica já geram PDFs por ele.
  - "Fila justa entre clientes (escolher o próximo trabalho com 1 milhão na fila caiu de ~97 ms para ~1,4 ms), conversões em worker threads com tempo-limite que não travam o /health e limpeza de payloads antigos e arquivos órfãos."
diagram:
  src: /diagramas/doc-forge.svg
  alt: O sistema cliente envia HTML, template ou PDFs à API Fastify; o render síncrono ou o worker da fila no PostgreSQL usa o Chromium isolado, grava o resultado no RustFS ou S3 e avisa o cliente por webhook assinado com HMAC.
decisions:
  - Chromium via Playwright, porque CSS moderno (grid, flex, fontes) precisa sair igual ao navegador.
  - Render isolado — JavaScript desligado, rede bloqueada, timeout e limite de páginas, contra SSRF e travamento.
  - Fila no PostgreSQL com FOR UPDATE SKIP LOCKED e lease por job, sem Redis; job envenenado vira failed.
  - Tipo de arquivo pelos magic bytes, não pelo nome — nota.pdf com HTML dentro é recusado com 415.
  - Erros RFC 9457 com code estável, para o cliente tratar por código e não por texto.
tests:
  - Vitest com PostgreSQL e RustFS reais (Testcontainers), incluindo render, fila, webhooks e isolamento entre clientes.
  - Testes dos SDKs contra o mesmo contrato e da especificação OpenAPI gerada dos schemas.
  - O job "Ecosystem e2e" do Torque gera o PDF do orçamento por este serviço, sem fallback local.
run:
  wsl: git clone https://github.com/Matheus-Henrique-Santos/doc-forge.git && cd doc-forge && ./dev.sh
  windows: git clone https://github.com/Matheus-Henrique-Santos/doc-forge.git; cd doc-forge; powershell -ExecutionPolicy Bypass -File .\dev.ps1
  url: http://localhost:8100/docs
  login: df_dev_matheus_123
  note: chave dev, recusada em produção
---

Um serviço Node 24 + TypeScript com Fastify 5 e zod 4: a API valida, grava metadados e jobs no PostgreSQL 17 e
guarda os arquivos num armazenamento compatível com S3 (RustFS no ambiente local). O render síncrono e o worker da
fila usam o mesmo Chromium isolado.

Cada sistema tem a própria chave e só enxerga os próprios arquivos, templates e jobs. Os projetos falam com o
doc-forge por um adaptador com driver local padrão — continuam funcionando sem ele.
