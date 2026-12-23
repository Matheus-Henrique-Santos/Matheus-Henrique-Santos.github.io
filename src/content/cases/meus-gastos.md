---
project: meus-gastos
title: Meus Gastos — finanças pessoais
summary: Estudo de caso do Meus Gastos, finanças pessoais e da família em Laravel com saldos derivados, importação sem duplicar e avisos por canal trocável.
problem: Quem quer saber para onde vai cada real acaba mantendo planilha à mão, juntando contas, cartões e extratos de vários bancos. Famílias que dividem as contas da casa precisam disso num lugar só, com papéis diferentes para cada pessoa.
solution:
  - Contas, categorias e lançamentos com transferências em par, importação de extratos OFX e CSV sem duplicar e regras de categorização automática.
  - Cartão de crédito com fatura derivada, parcelamento em até 48 vezes, pagamento, estorno e limite.
  - Orçamento mensal com aviso em 80% e 100% (uma vez por limite), recorrências agendadas e metas de economia.
  - Conexão bancária por agregador no padrão Open Finance, com webhook HMAC e um banco de demonstração offline.
  - Família com convite e papéis (membro e leitura) e API REST v1 com tokens por permissão.
diagram:
  src: /diagramas/meus-gastos.svg
  alt: Telas Livewire, API e agendador escrevem pelo Ledger, único ponto de escrita, que grava no PostgreSQL; o agregador bancário chega por webhook HMAC à fila, que roda o importador OFX/CSV; os alertas de orçamento saem por e-mail ou pelo notifica-api.
decisions:
  - Um único ponto de escrita (Ledger) — sinal, categoria e as duas pontas da transferência numa só transação.
  - Saldo e fatura derivados dos lançamentos, nunca armazenados — não existe saldo desencontrado para corrigir.
  - Importar duas vezes não duplica — a chave de importação (FITID ou hash) é única por conta no banco.
  - Alerta de orçamento sai uma vez — evento depois do commit e cada limite reservado num índice único.
  - Avisos atrás de um canal trocável (e-mail ou notifica-api, com Idempotency-Key) — sem o serviço, nada muda.
tests:
  - Pest 4 contra PostgreSQL (parte das regras mora em CHECKs e índices), Larastan nível 6 e Pint; um teste fixa em 8 as queries do painel.
  - Playwright na stack Docker — conta nova com despesa, transferência e receita conferindo o saldo, OFX importado duas vezes, orçamento, token de API e celular.
  - Smoke do Docker Compose, build do front-end, scripts de desenvolvimento e auditoria de dependências.
run:
  wsl: git clone https://github.com/Matheus-Henrique-Santos/meusGastosMensais.git meus-gastos && cd meus-gastos && ./dev.sh
  windows: git clone https://github.com/Matheus-Henrique-Santos/meusGastosMensais.git meus-gastos; cd meus-gastos; powershell -ExecutionPolicy Bypass -File .\dev.ps1
  url: http://localhost:8020
  login: Matheus / 123
  note: "Mailpit em http://localhost:8045"
---

O coração é o `Ledger`, o único código autorizado a gravar lançamentos. Telas, API, importador e recorrências
passam por ele, então as regras de sinal, categoria e transferência em par valem para todo caminho de entrada.
Saldos de conta e faturas de cartão são sempre calculados a partir dos lançamentos.

A importação bancária chega de duas formas — arquivo OFX/CSV enviado pela pessoa ou webhook HMAC do agregador —
e termina no mesmo importador, com deduplicação garantida por índice único. Os alertas de orçamento podem sair
por e-mail ou pelo [notifica-api](https://github.com/Matheus-Henrique-Santos/notifica-api), escolhido por
variável de ambiente.
