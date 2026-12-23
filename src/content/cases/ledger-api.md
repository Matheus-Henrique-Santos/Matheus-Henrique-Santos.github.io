---
project: ledger-api
title: ledger-api — razão contábil de contas digitais
summary: Estudo de caso do ledger-api, razão em partida dobrada em Java e Spring Boot com transferências idempotentes, concorrência segura e outbox para Kafka.
problem: Sistemas de conta digital erram sempre nos mesmos pontos — dinheiro em ponto flutuante, saldo atualizado sem trava, transferência duplicada quando o cliente repete a requisição e evento publicado mesmo quando a transação deu rollback.
solution:
  - Contas e lançamentos em partida dobrada, imutáveis; estorno é um lançamento inverso, nunca um UPDATE.
  - Transferências estilo Pix com Idempotency-Key obrigatória, limites diários e regra de Pix noturno configurável.
  - Saldo materializado e snapshot diário, para o extrato não varrer o histórico inteiro.
  - Eventos publicados por outbox transacional e relay para Kafka, com tratamento de mensagem envenenada.
  - Extrato paginado por cursor, conciliação (débitos = créditos) e chave de API multi-cliente com escopo admin.
diagram:
  src: /diagramas/ledger-api.svg
  alt: O sistema cliente chama a API Spring Boot com Idempotency-Key; a aplicação usa o domínio puro, trava as contas no PostgreSQL em ordem de id e grava o evento no outbox na mesma transação, que um relay publica no Kafka.
decisions:
  - Centavos em long com aritmética Math.*Exact — estouro é erro, nunca dá a volta; BigDecimal só para taxas.
  - SELECT … FOR UPDATE nas contas envolvidas, sempre em ordem de id, para A→B e B→A não travarem entre si.
  - Mesma Idempotency-Key devolve o mesmo resultado (200 + Idempotent-Replayed); com outro corpo, 422.
  - O evento existe se, e só se, a transferência foi confirmada — outbox na mesma transação do lançamento.
  - Camadas api → application → domain com o domínio sem Spring nem banco, verificado por ArchUnit no build.
tests:
  - JUnit com PostgreSQL 17 real (Testcontainers), incluindo 50 saques simultâneos numa conta com R$ 10 sem saldo negativo.
  - ArchUnit garante as dependências entre camadas; dev.sh e dev.ps1 passam por ShellCheck, PSScriptAnalyzer e Pester.
  - Smoke do CI sobe a stack com o mesmo ./dev.sh do PC, transfere, repete com a mesma chave (200) e lê o evento no Kafka.
run:
  wsl: git clone https://github.com/Matheus-Henrique-Santos/ledger-api.git && cd ledger-api && ./dev.sh
  windows: git clone https://github.com/Matheus-Henrique-Santos/ledger-api.git; cd ledger-api; powershell -ExecutionPolicy Bypass -File .\dev.ps1
  url: http://localhost:8060/swagger-ui.html
  login: lg_dev_matheus_123
  note: chave dev, só no perfil de desenvolvimento
---

Um serviço Spring Boot 4 em camadas: a API traduz HTTP, a aplicação orquestra os casos de uso e o domínio —
`Money`, conta, lançamento — não conhece framework nem banco. A infraestrutura é só adaptador.

Toda movimentação passa pelo PostgreSQL com as contas travadas em ordem; o lançamento, o saldo materializado e
o evento no outbox são gravados na mesma transação. Um relay lê o outbox e publica no Kafka, então quem consome
nunca vê um evento de transferência que não aconteceu.
