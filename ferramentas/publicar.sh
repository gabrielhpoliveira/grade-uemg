#!/usr/bin/env bash
# Publica a pasta site/ na VPS. Uso (Git Bash):
#   bash ferramentas/publicar.sh --conferir   so confere, nao muda nada no ar
#   bash ferramentas/publicar.sh              publica
# So mexe em /srv/grade-uemg e, na 1a vez, acrescenta um bloco no fim do Caddyfile (com backup).
set -euo pipefail
cd "$(dirname "$0")/.."
SSH="ssh -o BatchMode=yes -o ConnectTimeout=15 promo-vps"
node --test ferramentas/testes.mjs >/dev/null || { echo "Os testes falharam, nada foi enviado."; exit 1; }
B64=$(base64 -w0 ferramentas/bloco-caddy.txt)
$SSH "set -e; t=\$(mktemp /tmp/caddy-grade.XXXX); sudo cat /etc/caddy/Caddyfile > \$t
  grep -q '^grade\.gabrielhpo' \$t || echo $B64 | base64 -d >> \$t
  if caddy validate --adapter caddyfile --config \$t >/dev/null 2>\$t.log; then echo 'Caddy: configuracao valida'; else tail -3 \$t.log; rm -f \$t \$t.log; exit 1; fi
  rm -f \$t \$t.log"
[ "${1:-}" = "--conferir" ] && { echo "Conferido. Nada foi publicado."; exit 0; }
tar -C site -czf - . | $SSH "set -e; d=/srv/grade-uemg; n=\$d.novo; sudo rm -rf \$n; sudo mkdir -p \$n; sudo tar -xzf - -C \$n --no-same-owner
  sudo chmod -R a+rX \$n; sudo rm -rf \$d.anterior; [ -d \$d ] && sudo mv \$d \$d.anterior; sudo mv \$n \$d
  if ! sudo grep -q '^grade\.gabrielhpo' /etc/caddy/Caddyfile; then
    b=/etc/caddy/Caddyfile.before-grade-\$(date +%Y%m%d-%H%M); sudo cp -p /etc/caddy/Caddyfile \$b
    echo $B64 | base64 -d | sudo tee -a /etc/caddy/Caddyfile >/dev/null
    sudo systemctl reload caddy || { sudo cp -p \$b /etc/caddy/Caddyfile; sudo systemctl reload caddy; echo 'Caddy recusou, configuracao restaurada'; exit 1; }
  fi"
echo "Publicado em https://grade.gabrielhpo.duckdns.org"
