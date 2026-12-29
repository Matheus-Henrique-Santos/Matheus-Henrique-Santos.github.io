---
project: torque
title: Torque — gestão de oficina
summary: Estudo de caso do Torque, sistema de oficina mecânica em Laravel integrado a três serviços próprios por adaptadores e testado de ponta a ponta no CI.
problem: Oficinas pequenas e médias controlam orçamento, pátio, estoque e caixa em papel, planilha ou WhatsApp. O orçamento muda depois que o cliente aceitou, a peça sai do estoque duas vezes, o box é reservado em dobro e o carro sai sem estar pago.
solution:
  - Orçamento numerado com PDF, aprovado pelo cliente item a item por link assinado, sem login (horário, IP e navegador gravados).
  - Ordem de serviço só com os itens aprovados, quadro do pátio em Livewire e baixa de peças ao iniciar; sem saldo, a OS fica "aguardando peça".
  - Agenda de boxes e elevadores sem dupla reserva.
  - Recebimentos por forma de pagamento, estorno, recibo em PDF e caixa do dia; o carro só é entregue quitado.
  - Garantia e lembrete de revisão por data ou km, painel, auditoria e API com tokens de permissão restrita.
  - "Rastreio W3C que segue o lembrete até o envio pelo notifica-api com o mesmo trace_id, painel opcional (Prometheus + Grafana) com requisições, latência, erros e filas dos três serviços, transferência de veículo e orçamento com validade."
diagram:
  src: /diagramas/torque.svg
  alt: App web e API Laravel gravam no PostgreSQL; fila e agendador enviam e-mails; por drivers configuráveis, a agenda vai para a agenda-api (que devolve webhooks assinados), os PDFs para o doc-forge e os lembretes para o notifica-api.
decisions:
  - Isolamento por oficina que falha fechado — sem oficina no contexto, a consulta devolve nada, e o dado de outra oficina responde 404.
  - Estoque como razão append-only com SELECT … FOR UPDATE e triggers — o saldo nunca é sobrescrito nem fica negativo.
  - Dupla reserva impedida pelo próprio banco, com exclusion constraint (btree_gist, tsrange por box).
  - Baixa de peças idempotente pela linha da OS — clique duplo ou retrabalho nunca baixa a peça duas vezes.
  - Agenda, PDF e notificação atrás de contratos com driver local padrão — sem os serviços externos, nada muda.
tests:
  - Pest 4 contra PostgreSQL 16 em PHP 8.3 e 8.4, Larastan nível 6, Pint e auditoria de dependências.
  - Playwright na stack Docker — login, orçamento → aprovação por link → OS → estoque → pagamento → entrega, token de API e todas as telas no celular; `./dev.sh validate video` grava cada fluxo para assistir depois.
  - Job "Ecosystem e2e" sobe agenda-api, notifica-api e doc-forge a partir do código-fonte e confere reserva, cancelamento por webhook, PDF e lembrete de verdade.
run:
  wsl: git clone https://github.com/Matheus-Henrique-Santos/mechanical_project.git torque && cd torque && ./dev.sh
  windows: git clone https://github.com/Matheus-Henrique-Santos/mechanical_project.git torque; cd torque; powershell -ExecutionPolicy Bypass -File .\dev.ps1
  url: http://localhost:8030
  login: Matheus / 123
  note: "Mailpit em http://localhost:8055"
---

Um monólito Laravel com três papéis na mesma imagem Docker: aplicação web (Blade + Livewire) com a API REST v1,
fila e agendador. O domínio da oficina — orçamento, OS, estoque, caixa — mora inteiro no PostgreSQL, com as
regras que não podem falhar (saldo, reserva, numeração) garantidas por constraint, trigger ou lock no próprio banco.

Agenda, PDF e notificações ficam atrás de contratos (`BayScheduler`, `DocumentRenderer`, driver de notificação).
O padrão é o driver local; trocando a variável de ambiente, o Torque passa a usar a
[agenda-api](https://github.com/Matheus-Henrique-Santos/agenda-api), o
[doc-forge](https://github.com/Matheus-Henrique-Santos/doc-forge) e o
[notifica-api](https://github.com/Matheus-Henrique-Santos/notifica-api). O adaptador é testado contra o
serviço real no CI, e não só contra um fake: foi esse teste que encontrou um contrato de PDF divergente,
antes mascarado pelo fallback local.
