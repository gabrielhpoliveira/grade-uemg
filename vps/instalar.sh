#!/usr/bin/env bash
# Prepara a VPS para seguir o GitHub. So o dono roda, uma vez, ou quando algo em vps/ mudar.
# As unidades ficam em /usr/local/lib para o modo Minecraft nao parar a atualizacao.
set -euo pipefail; cd "$(dirname "$0")"
tar -czf - atualizar.sh grade-uemg.service grade-uemg.timer grade-contas.service grade-copia.service grade-copia.timer -C ../servidor contas.py | ssh -o BatchMode=yes promo-vps 'set -e
T=$(mktemp -d); trap "rm -rf $T" EXIT; tar -xzf - -C $T; cd $T
id gradeuemg >/dev/null 2>&1 || sudo useradd --system --no-create-home --home-dir /nonexistent --shell /usr/sbin/nologin gradeuemg
sudo install -D -m 755 atualizar.sh /usr/local/lib/grade-uemg/atualizar.sh
sudo install -m 644 grade-uemg.service grade-uemg.timer /usr/local/lib/systemd/system/
sudo install -d /srv/grade-uemg; sudo chown -R gradeuemg: /srv/grade-uemg
id gradecontas >/dev/null 2>&1 || sudo useradd --system --no-create-home --home-dir /nonexistent --shell /usr/sbin/nologin gradecontas
sudo install -m 644 contas.py /usr/local/lib/grade-uemg/contas.py
sudo install -m 644 grade-contas.service grade-copia.service grade-copia.timer /usr/local/lib/systemd/system/
sudo systemctl daemon-reload; sudo systemctl enable -q grade-contas; sudo systemctl restart grade-contas
sudo systemctl daemon-reload; sudo systemctl enable -q --now grade-uemg.timer; sudo systemctl start grade-uemg.service
sudo systemctl enable -q --now grade-copia.timer; sudo systemctl start grade-copia.service
sudo journalctl -u grade-copia -n 1 --no-pager -o cat
sudo journalctl -u grade-uemg -n 5 --no-pager -o cat; cat /srv/grade-uemg/versao.txt'
