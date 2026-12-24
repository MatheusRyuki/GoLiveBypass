#!/bin/bash
# No runner: roda o app como o usuário de teste e conta o que o sudo escreveu no journal.
set -uo pipefail
U="$(id -u pessoa)"; O=/tmp/saida; sudo install -d -o pessoa -g pessoa -m 755 $O
D=/home/pessoa/.local/share/GoLiveBypass; S=/opt/golive/standalone/golivebypass-standalone.sh
(Xvfb :99 -screen 0 1280x1000x24 -ac >/tmp/xvfb.txt 2>&1 &); sleep 2
como() { sudo -u pessoa -H env -i HOME=/home/pessoa USER=pessoa LOGNAME=pessoa SHELL=/bin/bash LANG=C.UTF-8 \
  PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin DISPLAY=:99 XDG_RUNTIME_DIR=/run/user/$U \
  DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/$U/bus "$@"; }
echo "== o que o app vê antes de ativar"
como env GOLIVE_GUI=1 sh $S --preflight --json 2>/dev/null | cut -c1-600
echo "== $VERSAO, sudo $MODO, $MINUTOS min em segundo plano"
como "$(command -v node)" /opt/golive/ci-sudo/app.mjs "$MODO" "$MINUTOS" $O; rc=$?
if [ $rc -ne 0 ]; then
  echo "== log do app"; tail -n 25 $O/app.log | cut -c1-260
  echo "== gui.log"; sudo sh -c "tail -n 40 $D/logs/gui.log" | sed 's/\x1b\[[0-9;]*m//g' | cut -c1-300
fi
[ -f $O/marcas ] && . $O/marcas
sudo journalctl --flush 2>/dev/null; sudo journalctl --sync 2>/dev/null
linhas() { sudo journalctl -t sudo --since "@$1" --until "@$2" -o cat --no-pager "${@:3}" | grep -E '^ *pessoa : '; }
mostrar() { # nome, de, até
  local total; total="$(linhas "$2" "$3" | grep -c .)"
  echo "-- $1 ($(awk "BEGIN{printf \"%.0f\", $3-$2}") s): $total linhas do sudo, $(linhas "$2" "$3" | grep -c 'a password is required') recusas, $(linhas "$2" "$3" -p err | grep -c .) com prioridade de erro"
  linhas "$2" "$3" | sed -E 's/^ *pessoa : //; s/PWD=[^;]*; //; s/USER=root ; //; s/TTY=[^;]*; //' | sort | uniq -c | sort -rn | head -n 8 | cut -c1-170
}
echo "== o que o sudo escreveu no journal"
[ -n "${fim_espera:-}" ] && mostrar "em segundo plano" "$feito_ativar" "$fim_espera"
[ -n "${fim:-}" ] && mostrar "depois da segunda senha" "$feito_reativar" "$fim"
[ -n "${feito_ativar:-}" ] && mostrar "da abertura até ativar" "$aberto" "$feito_ativar"
if [ -n "${fim_espera:-}" ]; then
  r="$(linhas "$feito_ativar" "$fim_espera" | grep -c 'a password is required')"
  echo "== RESULTADO $VERSAO, sudo $MODO: $r recusas em $MINUTOS min, cerca de $((r * 60 / MINUTOS)) por hora"
fi
echo "== o que o app anotou sobre o túnel"
sudo sh -c "cat $D/logs/gui.log" | sed 's/\x1b\[[0-9;]*m//g' | grep -E 'tunel\.|wgstats|wg\.stats|handshake|health' | cut -c1-220 | tail -n 12
echo "== diagnóstico do script"; sudo sh -c "tail -n 4 $D/logs/wireguard-diagnostics.log" | cut -c1-260
exit $rc
