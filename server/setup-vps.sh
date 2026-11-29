#!/usr/bin/env bash
# One-time setup of the update server (Ubuntu / Debian). Run as root:
#     bash setup-vps.sh updates.yourdomain.com
# The domain must already point to this server (an "A" record with this server's IP).
# Safe to run twice: it skips anything that already exists.
set -euo pipefail

DOMAIN="${1:-}"
if [ -z "$DOMAIN" ]; then echo "Usage: bash setup-vps.sh updates.yourdomain.com"; exit 1; fi
if [ "$(id -u)" != "0" ]; then echo "Please run as root (sudo -i first)."; exit 1; fi
export DEBIAN_FRONTEND=noninteractive

KEYS=/root/loupe-keys
mkdir -p "$KEYS"; chmod 700 "$KEYS"

echo "==> 1/5 Web server (Caddy: gets the HTTPS certificate by itself)"
if ! command -v caddy >/dev/null 2>&1; then
  if ss -ltn | grep -qE ':(80|443)[[:space:]]'; then
    echo "Something else already uses port 80/443 on this server. Stop here and ask for help."; exit 1
  fi
  apt-get update -y
  apt-get install -y debian-keyring debian-archive-keyring apt-transport-https curl gpg rsync
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -y
  apt-get install -y caddy
fi
apt-get install -y rsync >/dev/null

echo "==> 2/5 Folder for the update files and a limited user for GitHub"
id deploy >/dev/null 2>&1 || adduser --disabled-password --gecos "" deploy
mkdir -p /var/www/updates/loupe
chown -R deploy:deploy /var/www/updates
chmod -R a+rX /var/www/updates

echo "==> 3/5 Key that lets GitHub upload new versions"
[ -f "$KEYS/github_deploy" ] || ssh-keygen -t ed25519 -N "" -C "github-actions" -f "$KEYS/github_deploy" >/dev/null
install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
touch /home/deploy/.ssh/authorized_keys
grep -qF "$(cut -d' ' -f2 "$KEYS/github_deploy.pub")" /home/deploy/.ssh/authorized_keys || cat "$KEYS/github_deploy.pub" >> /home/deploy/.ssh/authorized_keys
chown deploy:deploy /home/deploy/.ssh/authorized_keys; chmod 600 /home/deploy/.ssh/authorized_keys

echo "==> 4/5 Website settings"
cat > /etc/caddy/Caddyfile <<CADDY
$DOMAIN {
	root * /var/www/updates
	file_server
	header /loupe/latest.json Cache-Control "no-cache"
}
CADDY
if command -v ufw >/dev/null 2>&1 && ufw status | grep -q "Status: active"; then ufw allow 80/tcp; ufw allow 443/tcp; fi
systemctl enable caddy >/dev/null 2>&1 || true
systemctl restart caddy

echo "==> 5/5 Signing key (proves an update really comes from you)"
if [ ! -f "$KEYS/update-signing.key" ]; then
  if ! command -v node >/dev/null 2>&1 || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 20 ]; then
    curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
    apt-get install -y nodejs
  fi
  npx --yes @tauri-apps/cli@2 signer generate --ci -w "$KEYS/update-signing.key" -p ""
fi

echo
echo "=================================================================="
echo " DONE. Copy these 3 things (details are in docs/UPDATES.md)."
echo "=================================================================="
echo
echo "--- A) PUBLIC KEY (safe to share; goes into the app) ---"
cat "$KEYS/update-signing.key.pub"; echo; echo
echo "--- B) SECRET: TAURI_SIGNING_PRIVATE_KEY (GitHub secret; never share) ---"
cat "$KEYS/update-signing.key"; echo; echo
echo "--- C) SECRET: UPDATE_SERVER_SSH_KEY (GitHub secret; never share) ---"
cat "$KEYS/github_deploy"; echo
echo "Also keep a safe copy of B. If it is lost, installed apps can never be updated again."
echo "Website check (after the domain points here):  https://$DOMAIN/loupe/latest.json  (404 is normal until the first release)"
