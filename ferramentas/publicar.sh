#!/usr/bin/env bash
# Publica o que esta commitado: testa, envia para o GitHub e espera a VPS atualizar.
# Fazer so "git push" tem o mesmo efeito; isto apenas acompanha ate o fim.
set -euo pipefail; cd "$(dirname "$0")/.."
[ -z "$(git status --porcelain)" ] || { echo "Ha mudancas sem commit. Faca o commit antes."; exit 1; }
node --test ferramentas/testes.mjs >/dev/null || { echo "Os testes falharam, nada foi enviado."; exit 1; }
git push origin HEAD:main; V=$(git rev-parse HEAD)
for _ in $(seq 40); do
  [ "$(curl -s -m 8 https://grade.gabrielhpo.duckdns.org/versao.txt)" = "$V" ] && { echo "No ar: $V"; exit 0; }; sleep 5
done
echo "Ainda nao apareceu no ar. Veja a aba Actions do repositorio no GitHub."; exit 1
