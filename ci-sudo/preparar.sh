#!/bin/bash
# No runner: usuário de teste, servidor WireGuard local e um Discord falso. Sem Proton e sem Discord.
set -euo pipefail
sudo apt-get update -qq
sudo apt-get install -y -qq --no-install-recommends wireguard-tools nftables curl xvfb dbus-user-session \
  libgtk-3-0t64 libnss3 libgbm1 libasound2t64 libnotify4 libxss1 libxtst6 >/dev/null
echo "sudo: $(sudo -V | head -1), $(readlink -f /usr/bin/sudo)"

sudo useradd -m -s /bin/bash pessoa
echo 'pessoa:senha-de-teste' | sudo chpasswd
if [ "$MODO" = livre ]; then regra='pessoa ALL=(ALL:ALL) NOPASSWD: ALL'; else regra='pessoa ALL=(ALL:ALL) ALL'; fi
echo "$regra" | sudo tee /etc/sudoers.d/99-pessoa >/dev/null; sudo chmod 440 /etc/sudoers.d/99-pessoa
sudo visudo -cq && echo "regra do sudo: $regra"
sudo loginctl enable-linger pessoa
if sudo -u pessoa -H sudo -n true 2>/tmp/recusa; then echo "sudo -n: aceito"; else echo "sudo -n: $(cat /tmp/recusa)"; fi

sudo modprobe wireguard
umask 077; mkdir -p /tmp/wg; cd /tmp/wg
wg genkey > srv.key; wg pubkey < srv.key > srv.pub; wg genkey > cli.key; wg pubkey < cli.key > cli.pub
IPR="$(ip -4 route get 1.1.1.1 | sed -nE 's/.* src ([0-9.]+).*/\1/p')"
sudo ip link add wgsrv type wireguard
sudo wg set wgsrv private-key srv.key listen-port 51820 peer "$(cat cli.pub)" allowed-ips 10.2.0.2/32
sudo ip addr add 10.2.0.1/32 dev wgsrv; sudo ip link set wgsrv up; sudo ip route add 10.2.0.2/32 dev wgsrv
sudo sysctl -qw net.ipv4.ip_forward=1
# O Docker do runner deixa o encaminhamento fechado.
sudo iptables -I FORWARD -i wgsrv -j ACCEPT; sudo iptables -I FORWARD -o wgsrv -j ACCEPT
sudo nft -f - <<NFT
table ip teste {
  chain pre { type nat hook prerouting priority dstnat; iifname "wgsrv" ip daddr 10.2.0.1 udp dport 53 dnat to 1.1.1.1; iifname "wgsrv" ip daddr 10.2.0.1 tcp dport 53 dnat to 1.1.1.1; }
  chain pos { type nat hook postrouting priority srcnat; ip saddr 10.2.0.2 oifname != "wgsrv" masquerade; }
}
NFT
cat > cliente.conf <<CONF
[Interface]
PrivateKey = $(cat cli.key)
Address = 10.2.0.2/32
DNS = 10.2.0.1
[Peer]
PublicKey = $(cat srv.pub)
AllowedIPs = 0.0.0.0/0, ::/0
Endpoint = $IPR:51820
PersistentKeepalive = 10
CONF
umask 022
cd "$GITHUB_WORKSPACE"
C=/home/pessoa
sudo install -d -o pessoa -g pessoa -m 700 $C/.config $C/.local $C/.local/share $C/.local/share/GoLiveBypass
sudo install -o pessoa -g pessoa -m 600 /tmp/wg/cliente.conf $C/.local/share/GoLiveBypass/wireguard.conf
echo '{"vpnMode":"custom","routeMode":"wireguard","wgConfOriginalName":"teste.conf"}' > /tmp/settings.json
sudo install -o pessoa -g pessoa -m 600 /tmp/settings.json $C/.local/share/GoLiveBypass/settings.json
gcc -static -O2 -o /tmp/Discord ci-sudo/discord-falso.c
A=$C/.config/discord/app-1.0.176
sudo install -d -o pessoa -g pessoa $C/.config/discord $A $A/resources
sudo install -o pessoa -g pessoa -m 755 /tmp/Discord $A/Discord
sudo install -o pessoa -g pessoa -m 644 /dev/null $A/resources/app.asar
# O Chromium do Electron precisa criar namespaces de usuário, que o Ubuntu fecha por padrão.
sudo sysctl -qw kernel.apparmor_restrict_unprivileged_userns=0 || true
sudo mkdir -p /opt/golive
sudo cp -a golive-gui standalone ci-sudo /opt/golive/
sudo chmod -R a+rX /opt/golive
