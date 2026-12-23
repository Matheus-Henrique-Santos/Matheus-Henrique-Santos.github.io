---
project: pix-brcode
title: pix-brcode — BR Code do Pix
summary: Estudo de caso do pix-brcode, biblioteca e API em Clojure para gerar e ler o copia e cola do Pix (EMV do Bacen) com CRC16 e erro por campo.
problem: O copia e cola do Pix é um formato textual rígido (EMV QRCPS-MPM) com campos aninhados, tamanhos fixos e checksum. Gerar com um campo fora do padrão faz o app do banco recusar o QR Code; ler sem validar abre a porta para dados de fora não confiáveis.
solution:
  - Geração de BR Code estático e dinâmico, com valor, txid e URL do PSP.
  - Leitura e validação que devolve 422 com todos os problemas, campo a campo, em vez de parar no primeiro.
  - PNG do QR Code em tamanho configurável, pronto para exibir no checkout.
  - Avisos quando nome ou cidade precisam ser truncados ou normalizados para caber no padrão.
  - OpenAPI 3.1 com Swagger UI e limite de corpo (8 KB → 413) para entradas hostis.
diagram:
  src: /diagramas/pix-brcode.svg
  alt: O sistema cliente chama a API Reitit para gerar, ler ou desenhar o QR Code; a entrada passa pela validação malli e chega à biblioteca pura de TLV EMV com CRC16, que devolve o copia e cola ou o PNG.
decisions:
  - Funções puras e dados simples — a API é uma casca fina sobre a biblioteca, que pode ser usada sem HTTP.
  - Codificação TLV e CRC16-CCITT implementadas e testadas por propriedade, sem biblioteca de terceiros no núcleo.
  - Erros por campo com código estável e mensagens em português (malli), todos de uma vez.
  - Sem estado e sem chave — gerar e ler BR Code não guarda nada, então escala horizontalmente sem banco.
  - Entrada limitada a 8 KB e 422 por tipo de problema, nunca 500 para dado malformado.
tests:
  - Testes por propriedade (test.check) — decode(encode(x)) = x e CRC sempre válido para entradas geradas.
  - Exemplos do manual do Bacen como casos fixos e testes da API HTTP com os códigos de erro (Kaocha + clj-kondo).
  - Smoke do CI sobe a imagem com o mesmo ./dev.sh do PC e gera, lê e desenha um BR Code pela API.
run:
  wsl: git clone https://github.com/Matheus-Henrique-Santos/pix-brcode.git && cd pix-brcode && ./dev.sh
  windows: git clone https://github.com/Matheus-Henrique-Santos/pix-brcode.git; cd pix-brcode; powershell -ExecutionPolicy Bypass -File .\dev.ps1
  url: http://localhost:8070/docs
  login: sem chave
  note: API sem estado; nada é gravado
---

O núcleo é uma biblioteca Clojure de funções puras: montar e desmontar a estrutura TLV do padrão EMV, calcular
o CRC16 e aplicar as regras de cada campo. A API HTTP (Reitit + malli) só valida a entrada, chama a biblioteca e
traduz o resultado em JSON, PNG ou `application/problem+json`.

Como nada é gravado, não há banco nem sessão: o mesmo jar roda como biblioteca dentro de outro serviço JVM ou
como API independente atrás de um balanceador.
