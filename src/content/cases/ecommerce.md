---
project: ecommerce
title: Loja virtual em Laravel
summary: Estudo de caso da loja virtual em Laravel que trata a concorrência do checkout, cupons com limite e webhooks de pagamento idempotentes.
problem: Uma loja virtual de referência para vender sem os erros clássicos do comércio eletrônico — a última unidade vendida duas vezes, o cupom estourando o limite de usos, o pedido duplicado no clique duplo e o pagamento confirmado duas vezes pelo gateway.
solution:
  - Vitrine com busca, filtro e ordenação pela URL, página de produto e carrinho (sessão para visitante, banco para cliente) com merge no login.
  - Checkout transacional com cupons (percentual, valor fixo, valor mínimo, limite de usos e uso por cliente).
  - Pagamento atrás de um contrato de gateway, com webhook HMAC processado em fila; pedidos não pagos em 30 minutos são cancelados e o estoque volta.
  - E-mails do ciclo do pedido em fila e back office com cadastro de produtos e upload de imagem.
  - API REST v1 de catálogo e pedidos com tokens.
  - "Devolução total ou por item: o estoque volta só do que foi escolhido (com opção de avaria), o reembolso é proporcional com o desconto do cupom rateado em centavos, e o valor só conta como devolvido depois de confirmado."
diagram:
  src: /diagramas/ecommerce.svg
  alt: Loja, admin e API chamam os casos de uso de carrinho e pedido, que gravam no PostgreSQL e publicam eventos depois do commit para a fila; o gateway de pagamento chega por webhook HMAC à fila; a fila envia e-mails e o agendador expira pedidos não pagos.
decisions:
  - Checkout com SELECT … FOR UPDATE nos produtos em ordem de id — sem deadlock, e a última unidade nunca é vendida duas vezes.
  - Cupom travado depois dos produtos e revalidado no pedido — o limite de usos não estoura com compras simultâneas.
  - Webhook com HMAC-SHA256 (hash_equals, falha fechado) e idempotente em duas camadas (índice único e processed_at no mesmo commit).
  - Eventos de domínio disparados só depois do commit — nenhum e-mail sai sobre um pedido desfeito.
  - Preço congelado no pedido e número público AAAAMMDD-XXXXXX — editar o produto não altera pedidos antigos, e a URL não expõe o id.
tests:
  - Cerca de 370 testes Pest (feature, unit e arquitetura) contra PostgreSQL 16 em PHP 8.3 e 8.4, Larastan nível 6 sem baseline e Pint.
  - Playwright na stack Docker — cadastro de produto no back office, visitante que se cadastra e compra com cupom até o pagamento aprovado, API de catálogo e celular.
  - Um teste compara as rotas da API com o OpenAPI, além do smoke do Docker Compose e dos scripts de desenvolvimento.
run:
  wsl: git clone https://github.com/Matheus-Henrique-Santos/ecommerceLaravel.git && cd ecommerceLaravel && ./dev.sh
  windows: git clone https://github.com/Matheus-Henrique-Santos/ecommerceLaravel.git; cd ecommerceLaravel; powershell -ExecutionPolicy Bypass -File .\dev.ps1
  url: http://localhost:8050
  login: Matheus / 123
  note: "entre em /admin; Mailpit em http://localhost:8075"
---

Laravel com Livewire na loja e no back office, e casos de uso explícitos (carrinho, fechar pedido, cancelar
pedido) chamados pela web e pela API. O checkout é uma única transação que trava os produtos em ordem de id,
depois o cupom, e só então grava o pedido com o preço congelado.

O pagamento entra por um contrato de gateway (o driver padrão é um gateway falso para desenvolvimento). A
confirmação chega por webhook assinado, é processada em fila e é idempotente por evento; um agendador cancela
os pedidos não pagos e devolve o estoque. Os e-mails saem de eventos disparados só depois do commit.
