---
project: super-gestao
title: Super Gestão — compras e estoque
summary: Estudo de caso do Super Gestão, SaaS multiempresa de compras e estoque em Laravel com saldo calculado por um razão de movimentos imutáveis.
problem: Pequenas empresas com várias filiais convivem com saldo de estoque que não bate, reposição feita "no olho" e pedido de compra recebido duas vezes. Num SaaS, ainda é preciso garantir que cada empresa enxergue só os próprios dados.
solution:
  - Fornecedores com CNPJ validado (inclusive o alfanumérico) e produtos com SKU, preço em centavos, mínimo, máximo, custo e prazo por fornecedor.
  - Estoque por filial com entrada, saída, transferência e ajuste de inventário, e alerta abaixo do mínimo.
  - Pedidos de compra de rascunho a recebido, com recebimento parcial idempotente que dá entrada no estoque.
  - Sugestões de reposição por filial e fornecedor de menor custo, que viram pedido rascunho, e alerta diário por e-mail.
  - Importação de produtos por CSV em fila com erro por linha, equipe com papéis e convites, auditoria e API REST v1 com tokens.
diagram:
  src: /diagramas/super-gestao.svg
  alt: App web e API Laravel chamam o domínio (StockLedger e ReorderPlanner), que grava no PostgreSQL; importação de CSV e convites vão para a fila, o agendador dispara a reposição diária e a fila envia e-mails.
decisions:
  - Banco único com tenant_id e isolamento que falha fechado — sem empresa no contexto, nenhuma consulta retorna dados.
  - Estoque como razão de movimentos imutáveis, com o StockLedger como único escritor e trigger que bloqueia UPDATE e DELETE.
  - Recebimento idempotente com chave UUID por pedido — clique duplo não dá duas entradas, e nunca se recebe acima do pedido.
  - Numeração PC-000001 por empresa com a linha da empresa travada — pedidos simultâneos não colidem.
  - Auditoria append-only com retrato do nome em vez de chave estrangeira — o histórico não quebra quando algo é renomeado.
tests:
  - Pest 4 (feature, unit e arquitetura) contra PostgreSQL 16 em PHP 8.3 e 8.4, Larastan nível 6 e Pint; um teste compara as rotas com o OpenAPI.
  - Playwright na stack Docker — login dev, cadastros, fluxo de compra até o estoque, API com token criado na tela e layout no celular.
  - Smoke do Docker Compose, scripts de desenvolvimento (ShellCheck, PSScriptAnalyzer, Pester) e auditoria de dependências.
run:
  wsl: git clone https://github.com/Matheus-Henrique-Santos/super-management-app.git && cd super-management-app && ./dev.sh
  windows: git clone https://github.com/Matheus-Henrique-Santos/super-management-app.git; cd super-management-app; powershell -ExecutionPolicy Bypass -File .\dev.ps1
  url: http://localhost:8010
  login: Matheus / 123
  note: "Mailpit em http://localhost:8035"
---

Laravel com Livewire na interface e a mesma camada de domínio atendendo a web e a API. O ponto central é o
estoque: não existe coluna de saldo editável. Toda entrada, saída, transferência ou ajuste é um movimento
imutável gravado por um único serviço (`StockLedger`) sob `SELECT … FOR UPDATE`, e o saldo é derivado deles.

O multi-tenant é por coluna (`tenant_id`) com um escopo global que falha fechado, e o id de outra empresa
responde 404. Importação de CSV, convites e o alerta diário de reposição rodam em fila e agendador, na mesma
imagem Docker da aplicação.
