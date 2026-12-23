---
project: agenda-api
title: agenda-api — agenda e reservas plugáveis
summary: Estudo de caso da agenda-api, serviço de agenda multi-cliente com expediente, feriados, reservas sem sobreposição sob concorrência, lembretes e webhooks.
problem: Oficina e clínica precisavam da mesma coisa — recursos com expediente, feriados brasileiros e reservas que nunca se sobrepõem, mesmo com dois atendentes clicando no mesmo horário — e cada sistema reimplementava a agenda do zero.
solution:
  - Recursos (profissional, box, sala) com expediente semanal, exceções por data, capacidade e fuso próprio.
  - Feriados nacionais e por UF e disponibilidade calculada em slots.
  - Reservas, remarcação e cancelamento com Idempotency-Key e capacidade respeitada sob concorrência.
  - Lembretes por antecedência configurável e eventos booking.* entregues por webhook assinado com HMAC.
  - Torque e controlador_agendas já usam a agenda-api por adaptador, testados contra o serviço real no CI.
diagram:
  src: /diagramas/agenda-api.svg
  alt: Torque e controlador_agendas chamam a API Fastify com chaves ag_ próprias; a disponibilidade considera expediente, exceções e feriados, a reserva é gravada no PostgreSQL sem sobreposição e a fila no banco entrega lembretes e webhooks HMAC de volta aos sistemas.
decisions:
  - Node 24 + TypeScript + Fastify 5 + zod 4, com o PostgreSQL 17 como fonte da verdade e sem Redis.
  - Cada reserva trava a agenda do recurso com pg_advisory_xact_lock antes de contar as ocupações.
  - Idempotency-Key reservada no banco antes da operação — repetir, mesmo ao mesmo tempo, devolve o mesmo resultado.
  - Evento gravado na mesma transação da reserva; pedido recusado não gera webhook.
  - Horários em minutos no fuso IANA de cada recurso, e chave ag_ com escopos e isolamento por cliente.
tests:
  - Vitest com PostgreSQL real (Testcontainers), incluindo 20 pedidos simultâneos no mesmo horário.
  - Teste de contrato das respostas reais contra os schemas da OpenAPI (ajv).
  - Torque e controlador_agendas sobem a agenda-api do código-fonte no CI e conferem reserva, conflito e cancelamento por webhook.
run:
  wsl: git clone https://github.com/Matheus-Henrique-Santos/agenda-api.git && cd agenda-api && ./dev.sh
  windows: git clone https://github.com/Matheus-Henrique-Santos/agenda-api.git; cd agenda-api; powershell -ExecutionPolicy Bypass -File .\dev.ps1
  url: http://localhost:8110/docs
  login: ag_dev_matheus_123
  note: chave dev, recusada em produção
---

A API calcula a disponibilidade a partir do expediente semanal, das exceções por data e dos feriados do recurso, e
grava as reservas no PostgreSQL com a agenda daquele recurso travada durante a transação. Assim a capacidade vale
mesmo quando vários sistemas reservam ao mesmo tempo.

Os eventos (`booking.created`, `booking.moved`, `booking.cancelled`, `booking.reminder`) nascem na transação da
reserva e saem por webhook assinado. É por eles que o Torque remove do próprio painel uma reserva cancelada na agenda.
