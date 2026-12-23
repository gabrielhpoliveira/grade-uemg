#!/usr/bin/env bash
# Guarda na VPS o Gmail que envia os links de senha nova. So o dono roda, uma vez, ou quando trocar a senha de app.
# A senha vai pela entrada do ssh: nao fica no historico, na lista de processos nem no Git.
set -euo pipefail
read -rp "Gmail do site: " email
read -rsp "Senha de app (16 letras, não aparece na tela): " senha; echo
email=${email//[[:space:]]/}; senha=${senha//[[:space:]]/}
[[ $email =~ ^[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+$ ]] || { echo "Confira o e-mail."; exit 1; }
[[ $senha =~ ^[A-Za-z]{16}$ ]] || { echo "A senha de app tem 16 letras. Não é a senha normal do Gmail."; exit 1; }
printf 'GRADE_EMAIL=%s\nGRADE_EMAIL_SENHA=%s\n' "$email" "$senha" | ssh -o BatchMode=yes promo-vps 'set -e
T=$(mktemp); trap "rm -f $T" EXIT; cat > $T
set -a; . $T; set +a
python3 - <<"PY" || { echo "O Gmail recusou. Nada foi mudado."; exit 1; }
import os, smtplib, sys
try:
    with smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=20) as s:
        s.login(os.environ["GRADE_EMAIL"], os.environ["GRADE_EMAIL_SENHA"])
except (OSError, smtplib.SMTPException) as e:
    sys.exit(type(e).__name__)
PY
sudo install -D -m 600 -o root -g root $T /etc/grade-contas/email.env
sudo systemctl restart grade-contas; systemctl is-active grade-contas'
echo "Pronto. Peça um link em Esqueci a senha para conferir."
