#!/usr/bin/env bash
# Loupe update server for a VPS that ALREADY runs nginx.
# It adds ONE separate website (only for the update domain). Your other sites, ports
# and system programs are not changed. If anything fails, it undoes its change.
#   Run as root:   bash setup-updates.sh updates.yourdomain.com
set -euo pipefail

DOMAIN="${1:-}"
if [ -z "$DOMAIN" ]; then echo "Usage: bash setup-updates.sh updates.yourdomain.com"; exit 1; fi
if [ "$(id -u)" != "0" ]; then echo "Please run as root."; exit 1; fi
export DEBIAN_FRONTEND=noninteractive

KEYS=/root/loupe-keys
WEBROOT=/var/www/updates
ACME=/var/www/certbot-updates
mkdir -p "$KEYS"; chmod 700 "$KEYS"

echo "==> 0/6 Checks"
command -v nginx >/dev/null 2>&1 || { echo "nginx not found. Stop here."; exit 1; }
nginx -t >/dev/null 2>&1 || { echo "nginx already has a config error. Nothing was changed. Stop here."; nginx -t || true; exit 1; }
getent hosts "$DOMAIN" >/dev/null 2>&1 || { echo "$DOMAIN does not resolve yet. Wait a few minutes after adding the DNS record and run again."; exit 1; }

NGINX_DUMP="$(nginx -T 2>/dev/null)"
LINK=""
if echo "$NGINX_DUMP" | grep -qE 'include[[:space:]]+/etc/nginx/conf\.d/\*\.conf'; then
  CONF=/etc/nginx/conf.d/loupe-updates.conf
elif echo "$NGINX_DUMP" | grep -qE 'include[[:space:]]+/etc/nginx/sites-enabled/\*'; then
  CONF=/etc/nginx/sites-available/loupe-updates
  LINK=/etc/nginx/sites-enabled/loupe-updates
else
  echo "Could not find where this nginx loads its sites. Stop here and ask for help."; exit 1
fi

apply_conf() {
  local new="$1" had=0
  if [ -f "$CONF" ]; then cp -a "$CONF" "$CONF.prev"; had=1; fi
  cp "$new" "$CONF"
  if [ -n "$LINK" ]; then ln -sf "$CONF" "$LINK"; fi
  if nginx -t >/dev/null 2>&1; then
    (systemctl reload nginx 2>/dev/null || nginx -s reload)
    rm -f "$CONF.prev"
  else
    echo "nginx rejected the new config. Undoing it. Nothing else was changed."; nginx -t || true
    if [ "$had" = 1 ]; then mv "$CONF.prev" "$CONF"; else rm -f "$CONF"; if [ -n "$LINK" ]; then rm -f "$LINK"; fi; fi
    exit 1
  fi
}

echo "==> 1/6 Small helper programs (certificate tool, file copy tool)"
apt-get update -y >/dev/null
apt-get install -y --no-install-recommends certbot rsync openssh-client xz-utils curl ca-certificates >/dev/null

echo "==> 2/6 Folder for update files and a limited user for GitHub"
id deploy >/dev/null 2>&1 || adduser --disabled-password --gecos "" deploy
mkdir -p "$WEBROOT/loupe" "$ACME"
echo ok > "$WEBROOT/loupe/health.txt"
chown -R deploy:deploy "$WEBROOT"
chmod -R a+rX "$WEBROOT" "$ACME"

echo "==> 3/6 Key that lets GitHub upload new versions"
[ -f "$KEYS/github_deploy" ] || ssh-keygen -t ed25519 -N "" -C "github-actions" -f "$KEYS/github_deploy" >/dev/null
install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
touch /home/deploy/.ssh/authorized_keys
grep -qF "$(cut -d' ' -f2 "$KEYS/github_deploy.pub")" /home/deploy/.ssh/authorized_keys || cat "$KEYS/github_deploy.pub" >> /home/deploy/.ssh/authorized_keys
chown deploy:deploy /home/deploy/.ssh/authorized_keys
chmod 600 /home/deploy/.ssh/authorized_keys

echo "==> 4/6 Website for $DOMAIN (port 80 first, only to get the certificate)"
cat > /tmp/loupe-http.conf <<'NGINX'
server {
    listen 80;
    server_name __DOMAIN__;
    location /.well-known/acme-challenge/ {
        root /var/www/certbot-updates;
    }
    location / {
        return 301 https://$host$request_uri;
    }
}
NGINX
sed -i "s/__DOMAIN__/$DOMAIN/g" /tmp/loupe-http.conf
apply_conf /tmp/loupe-http.conf

if [ ! -d "/etc/letsencrypt/live/$DOMAIN" ]; then
  certbot certonly --webroot -w "$ACME" -d "$DOMAIN" --non-interactive --agree-tos --register-unsafely-without-email \
    --deploy-hook "systemctl reload nginx || nginx -s reload"
fi

echo "==> 5/6 Website with HTTPS"
cat /tmp/loupe-http.conf > /tmp/loupe-full.conf
cat >> /tmp/loupe-full.conf <<'NGINX'

server {
    listen 443 ssl;
    server_name __DOMAIN__;
    ssl_certificate /etc/letsencrypt/live/__DOMAIN__/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/__DOMAIN__/privkey.pem;
    root /var/www/updates;
    autoindex off;
    location = /loupe/latest.json {
        add_header Cache-Control "no-cache";
        try_files $uri =404;
    }
    location / {
        try_files $uri =404;
    }
}
NGINX
sed -i "s/__DOMAIN__/$DOMAIN/g" /tmp/loupe-full.conf
apply_conf /tmp/loupe-full.conf

echo "==> 6/6 Signing key (proves an update really comes from you)"
if [ ! -f "$KEYS/update-signing.key" ]; then
  case "$(uname -m)" in x86_64) NA=x64 ;; aarch64) NA=arm64 ;; *) echo "Unsupported CPU type."; exit 1 ;; esac
  NV=v22.12.0
  # Node is unpacked inside $KEYS only. The Node/npm already on this server are not touched.
  mkdir -p "$KEYS/node"
  curl -fsSL "https://nodejs.org/dist/$NV/node-$NV-linux-$NA.tar.xz" | tar -xJ -C "$KEYS/node" --strip-components=1
  PATH="$KEYS/node/bin:$PATH" npm_config_cache="$KEYS/npm-cache" npx --yes @tauri-apps/cli@2 signer generate --ci -w "$KEYS/update-signing.key" -p ""
fi

echo
echo "Test from this server:"
curl -fsS --max-time 20 "https://$DOMAIN/loupe/health.txt" && echo " <- the website works" || echo "WARNING: could not open https://$DOMAIN/loupe/health.txt (check DNS / Cloudflare cloud is grey)"
echo
echo "=================================================================="
echo " DONE. Copy these 3 things."
echo "=================================================================="
echo
echo "--- A) PUBLIC KEY (safe to share; send it to Claude) ---"
cat "$KEYS/update-signing.key.pub"; echo; echo
echo "--- B) SECRET: TAURI_SIGNING_PRIVATE_KEY (GitHub secret; never share) ---"
cat "$KEYS/update-signing.key"; echo; echo
echo "--- C) SECRET: UPDATE_SERVER_SSH_KEY (GitHub secret; never share) ---"
cat "$KEYS/github_deploy"; echo
echo "Keep a safe copy of B. If it is lost, installed apps can never be updated again."
