---
project: controlador-agendas
title: controlador_agendas — clínica de fisioterapia
summary: Estudo de caso do controlador_agendas, gestão de clínicas de fisioterapia em NestJS e React com agenda concorrente, prontuário imutável e IA que cita a fonte.
problem: Clínicas de fisioterapia precisam de agenda com sobreposição controlada (Pilates em grupo), pacotes de sessões e feriados brasileiros, além de um prontuário com validade jurídica — e cada clínica só pode enxergar os próprios dados.
solution:
  - Agenda interativa com arrastar e soltar, capacidade simultânea por profissional e busca dos próximos horários livres, respeitando jornada, ausências e feriados.
  - Pacotes de sessões com prévia, confirmação e alteração de "esta e as seguintes".
  - Prontuário SOAP com assinatura SHA-256 que trava o registro; correção só por adendo e trilha de acesso para a LGPD.
  - Assistente de IA, ligado só com o aceite do dono da clínica e nunca para o paciente que recusou, que propõe correções em diff com dados pessoais mascarados, busca evidências no PubMed validando cada PMID e responde sobre o histórico citando o trecho de origem.
  - Painel do dia, lembretes por e-mail 24 h antes, recibo da sessão em PDF (local ou pelo doc-forge) e relatórios em Excel e PDF.
  - "Gasto de IA sob controle: teto diário por clínica conferido antes de cada chamada, todo uso registrado (inclusive o que falhou e foi cobrado) e encerramento da clínica pela tela, com 30 dias para reabrir."
diagram:
  src: /diagramas/controlador-agendas.svg
  alt: A web React chama a API NestJS por REST com JWT; a API grava no PostgreSQL com pgvector, enfileira lembretes no Redis para jobs que enviam e-mail direto ou pelo notifica-api, envia texto mascarado ao provedor de IA, consulta o PubMed e, opcionalmente, delega reservas à agenda-api, que devolve webhooks assinados.
decisions:
  - Uma única regra de disponibilidade em funções puras para buscar e para marcar — todo horário oferecido pode de fato ser marcado.
  - Capacidade checada sob pg_advisory_xact_lock na mesma transação do INSERT — duas requisições simultâneas nunca ocupam a última vaga.
  - Prontuário assinado imutável também no banco (hash SHA-256 e trigger que recusa UPDATE e DELETE).
  - IA como apoio, nunca como autora — proposta em diff, dados pessoais mascarados antes de sair do servidor, citações conferidas no servidor.
  - Feriados calculados a partir da Páscoa, sem API externa, com fuso IANA por clínica.
tests:
  - API com Jest e Supertest, e2e em PostgreSQL e Redis reais (isolamento entre clínicas, agenda, prontuário) e migration:check contra as entidades.
  - Web com oxlint, Vitest, Testing Library e axe-core.
  - Playwright no navegador — login, paciente, assinatura de evolução, permissões da recepção e agenda no fuso da clínica; o e2e da API sobe a agenda-api real a partir do código-fonte.
run:
  wsl: git clone https://github.com/Matheus-Henrique-Santos/clinica.git controlador-agendas && cd controlador-agendas && ./dev.sh
  windows: git clone https://github.com/Matheus-Henrique-Santos/clinica.git controlador-agendas; cd controlador-agendas; powershell -ExecutionPolicy Bypass -File .\dev.ps1
  url: http://localhost:8041
  login: Matheus / 123
  note: "precisa de Node 22+ e Docker; API em http://localhost:8040/docs"
---

Separação clássica entre SPA e API: React 19 com Vite no navegador, NestJS 11 no servidor, TypeORM com migrations
conferidas no CI, Redis com Bull para os lembretes. Permissões por papel com CASL; cada consulta é filtrada pela
clínica do usuário, e o isolamento entre clínicas tem teste próprio contra o banco real.

A IA é uma funcionalidade do produto, com limites explícitos: o texto sai do servidor com os dados pessoais
mascarados, a sugestão volta como diff para o profissional aceitar ou não, e toda citação (PMID do PubMed ou
trecho do histórico recuperado com pgvector) é conferida no servidor antes de aparecer na tela. A agenda pode
delegar as reservas à [agenda-api](https://github.com/Matheus-Henrique-Santos/agenda-api), com varredura de
reservas órfãs, e os e-mails de lembrete, confirmação e cancelamento podem sair pelo
[notifica-api](https://github.com/Matheus-Henrique-Santos/notifica-api) (`NOTIFY_DRIVER=notifica-api`), com chave de
deduplicação por atendimento — o e2e da API confere no Mailpit do serviço que o lembrete chega uma vez só.
