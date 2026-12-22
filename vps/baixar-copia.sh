#!/usr/bin/env bash
# Baixa a copia mais nova das contas para este computador e confere se esta inteira. So o dono roda.
# O arquivo tem dados dos alunos: fica fora do repositorio.
set -euo pipefail; cd "$(dirname "$0")"
umask 077; D="$HOME/copias-grade-uemg"; mkdir -p "$D"
N=$(ssh -o BatchMode=yes promo-vps "sudo -u gradecontas ls /var/lib/grade-contas/copias" | grep -E '^contas-[0-9]{4}-[0-9]{2}-[0-9]{2}\.db$' | tail -1) || { echo "Nenhuma copia na VPS."; exit 1; }
ssh -o BatchMode=yes promo-vps "sudo -u gradecontas cat /var/lib/grade-contas/copias/$N" > "$D/baixando.db"
PY=python3; "$PY" -c "" 2>/dev/null || PY=python
"$PY" ../servidor/contas.py conferir "$D/baixando.db"
mv -f "$D/baixando.db" "$D/$N"; echo "guardada em $D/$N"
