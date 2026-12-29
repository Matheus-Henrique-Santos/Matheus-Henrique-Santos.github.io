---
project: notifica-api
title: notifica-api — notificações multicanal
summary: Estudo de caso do notifica-api, serviço em Go que entrega e-mail e WhatsApp com fila, deduplicação, preferências do destinatário e webhooks de status.
problem: Lembretes da oficina, alertas de orçamento e convites saíam cada um do seu jeito em cada projeto, sem deduplicação, sem respeitar o horário do destinatário e sem saber se a mensagem chegou.
solution:
  - POST /v1/messages com template versionado e dedupe_key — repetir o pedido devolve a mensagem original, sem novo envio.
  - Fila no PostgreSQL (River) com tentativas e backoff, e agendamento por send_at.
  - Preferências por destinatário, opt-out por link com List-Unsubscribe One-Click e horário de silêncio no fuso dele.
  - WhatsApp Cloud API com template aprovado e token cifrado; e-mail texto + HTML por SMTP.
  - Webhooks de status assinados com HMAC, SDK TypeScript e pacote Laravel.
  - "Fila justa por cliente com prioridade que envelhece (promoção em ~1 ms com 1 milhão de mensagens), varredura de mensagens presas sem envio duplicado, rastreio W3C do pedido ao envio e métricas Prometheus só na rede interna."
diagram:
  src: /diagramas/notifica-api.svg
  alt: O sistema cliente envia a mensagem com dedupe_key à API em Go; o pedido e o job da fila River são gravados na mesma transação no PostgreSQL, e os workers aplicam preferências e silêncio antes de entregar por e-mail ou WhatsApp e avisar o cliente por webhook HMAC.
decisions:
  - Go com net/http da biblioteca padrão — despacho é E/S concorrente e o binário final é pequeno.
  - PostgreSQL como fonte da verdade e fila (River), então pedido e job nascem na mesma transação, sem Redis.
  - Templates com missingkey=error — variável faltando é 422 na hora, nunca um e-mail com "no value".
  - Mesma dedupe_key com outro conteúdo é 422, para retentativa nunca virar mensagem diferente.
  - Chave de API por cliente com escopos, só o SHA-256 no banco e dados isolados entre clientes.
tests:
  - go test com PostgreSQL real (Testcontainers), cobrindo fila, dedupe, preferências, silêncio e webhooks.
  - Teste que confere a especificação OpenAPI contra as rotas do servidor e validação com Redocly no CI.
  - O Torque envia o lembrete de revisão por este serviço no job "Ecosystem e2e" e confere o e-mail no Mailpit do notifica.
run:
  wsl: git clone https://github.com/Matheus-Henrique-Santos/notifica-api.git && cd notifica-api && ./dev.sh
  windows: git clone https://github.com/Matheus-Henrique-Santos/notifica-api.git; cd notifica-api; powershell -ExecutionPolicy Bypass -File .\dev.ps1
  url: http://localhost:8090/docs
  login: nt_dev_matheus_123
  note: "chave dev; e-mails no Mailpit em http://localhost:8095"
---

Um binário Go com a API e os workers. O pedido de mensagem é validado e renderizado na hora (erro de template
volta 422 imediatamente) e entra na fila River na mesma transação que o grava, então não existe mensagem aceita
sem job nem job sem mensagem.

Os workers aplicam as preferências e o horário de silêncio do destinatário antes de entregar, registram o status e
avisam o sistema cliente por webhook assinado. Torque, Meus Gastos e os demais projetos falam com ele por adaptador.
