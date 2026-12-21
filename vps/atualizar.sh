#!/bin/bash
# Roda na VPS a cada minuto (grade-uemg.timer), como usuario sem privilegio.
# Copia a pasta site/ do ramo "publicado" para o ar. Nunca executa codigo do repositorio.
set -euo pipefail
REPO=https://github.com/gabrielhpoliveira/grade-uemg.git
G=/var/lib/grade-uemg/repo; T=/var/lib/grade-uemg/novo; AR=/srv/grade-uemg
[ -d "$G" ] || git init -q --bare "$G"
git -C "$G" fetch -q --depth 1 "$REPO" +refs/heads/publicado:refs/heads/publicado
V=$(git -C "$G" rev-parse refs/heads/publicado)
[ "$(cat "$AR/versao.txt" 2>/dev/null)" = "$V" ] && exit 0
nega(){ echo "RECUSADO $V: $1"; exit 1; }
# So arquivos comuns: um atalho (symlink) poderia expor outros arquivos da VPS
git -C "$G" ls-tree -r publicado -- site | awk '$1!="100644" && $1!="100755"{r=1} END{exit r}' || nega "ha atalho ou submodulo em site/"
rm -rf "$T"; mkdir -p "$T"
git -C "$G" archive publicado site | tar -x -C "$T"
for f in index.html app.js dados/curriculo.json dados/semestres.json; do [ -s "$T/site/$f" ] || nega "falta $f"; done
[ "$(du -sm "$T/site" | cut -f1)" -le 50 ] || nega "site com mais de 50 MB"
echo "$V" > "$T/site/versao.txt"
rsync -r --checksum --delete --delay-updates --chmod=D755,F644 "$T/site/" "$AR/"
rm -rf "$T"; echo "no ar: $V"
