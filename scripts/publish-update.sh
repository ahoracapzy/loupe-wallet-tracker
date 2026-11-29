#!/usr/bin/env bash
# Sends a finished Windows installer to OUR update server, from any computer. GitHub is not needed.
#
#   bash scripts/publish-update.sh <folder with the built *-setup.exe and *-setup.exe.sig>
#
# Where to get that folder: from GitHub (Actions run -> Artifacts, unzip) or from your own
# build (src-tauri/target/release/bundle/nsis). The version is read from src-tauri/tauri.conf.json.
# Settings (all optional):
#   UPDATE_SSH_KEY_FILE  private key of the upload user   (default: ~/.ssh/loupe_deploy)
#   UPDATE_BASE_URL      public address of the update folder (default: taken from tauri.conf.json)
#   UPDATE_HOST          server name or IP                (default: the host in the update address)
#   UPDATE_USER          upload user                      (default: deploy)
#   UPDATE_SSH_PORT      ssh port                         (default: 22)
#   UPDATE_REMOTE_DIR    folder on the server             (default: /var/www/updates/loupe)
#   NO_VERIFY=1          skip the final check over https
#   FORCE=1              allow publishing a version that is not newer than the one online
set -euo pipefail
cd "$(dirname "$0")/.."

FOLDER="${1:-}"
if [ -z "$FOLDER" ] || [ ! -d "$FOLDER" ]; then
  echo "Usage: bash scripts/publish-update.sh <folder with the built -setup.exe and .sig files>"; exit 1
fi
command -v node >/dev/null || { echo "Node.js is needed (nodejs.org)."; exit 1; }
command -v ssh  >/dev/null || { echo "ssh not found. Use Git Bash (it includes ssh and scp)."; exit 1; }

VERSION="$(node -p "require('./src-tauri/tauri.conf.json').version")"
ENDPOINT="$(node -p "require('./src-tauri/tauri.conf.json').plugins.updater.endpoints[0]")"
BASE_URL="${UPDATE_BASE_URL:-${ENDPOINT%/latest.json}}"
HOST="${UPDATE_HOST:-$(printf '%s' "$BASE_URL" | sed -E 's#^https?://([^/:]+).*#\1#')}"
USER_NAME="${UPDATE_USER:-deploy}"
KEY="${UPDATE_SSH_KEY_FILE:-$HOME/.ssh/loupe_deploy}"
PORT="${UPDATE_SSH_PORT:-22}"
REMOTE_DIR="${UPDATE_REMOTE_DIR:-/var/www/updates/loupe}"
[ -f "$KEY" ] || { echo "Upload key not found: $KEY"; echo "See docs/UPDATES.md, part \"Publishing without GitHub\"."; exit 1; }

SSH_OPTS=(-i "$KEY" -p "$PORT" -o BatchMode=yes -o StrictHostKeyChecking=accept-new -o ConnectTimeout=20)
SCP_OPTS=(-i "$KEY" -P "$PORT" -o BatchMode=yes -o StrictHostKeyChecking=accept-new -o ConnectTimeout=20)
REMOTE="$USER_NAME@$HOST"

echo "==> Version $VERSION  ->  $REMOTE:$REMOTE_DIR"
OUT="$(mktemp -d)"
trap 'rm -rf "$OUT"' EXIT
node scripts/make-update-manifest.mjs "$FOLDER" "v$VERSION" "$BASE_URL" "$OUT"

# Never go backwards by accident: the app would not offer an older version anyway.
if [ "${FORCE:-0}" != "1" ]; then
  ONLINE="$(curl -fsS --max-time 20 "$BASE_URL/latest.json" 2>/dev/null | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{console.log(JSON.parse(s).version||"")}catch{console.log("")}})' || true)"
  if [ -n "$ONLINE" ]; then
    NEWER="$(node -e 'const a=process.argv[1].split(".").map(Number),b=process.argv[2].split(".").map(Number);let r=0;for(let i=0;i<3;i++){if((a[i]||0)!==(b[i]||0)){r=(a[i]||0)>(b[i]||0)?1:-1;break}}console.log(r)' "$VERSION" "$ONLINE")"
    if [ "$NEWER" != "1" ]; then
      echo "The server already offers version $ONLINE. $VERSION is not newer. Raise the version number first (or use FORCE=1)."; exit 1
    fi
    echo "    online now: $ONLINE"
  fi
fi

echo "==> Checking the connection"
ssh "${SSH_OPTS[@]}" "$REMOTE" "test -d '$REMOTE_DIR' && test -w '$REMOTE_DIR'" \
  || { echo "Could not log in to $REMOTE or the folder is missing. Check the key, UPDATE_HOST (try the server IP) and UPDATE_SSH_PORT."; exit 1; }

INSTALLER="$(ls "$OUT"/*-setup.exe)"
NAME="$(basename "$INSTALLER")"
echo "==> Uploading the installer ($NAME)"
scp "${SCP_OPTS[@]}" "$INSTALLER" "$REMOTE:$REMOTE_DIR/$NAME.part"
ssh "${SSH_OPTS[@]}" "$REMOTE" "mv -f '$REMOTE_DIR/$NAME.part' '$REMOTE_DIR/$NAME'"

# latest.json goes last and is swapped in one step, so no app ever sees a version that is half uploaded.
echo "==> Publishing latest.json"
scp "${SCP_OPTS[@]}" "$OUT/latest.json" "$REMOTE:$REMOTE_DIR/latest.json.new"
ssh "${SSH_OPTS[@]}" "$REMOTE" "chmod a+r '$REMOTE_DIR/$NAME' '$REMOTE_DIR/latest.json.new' && mv -f '$REMOTE_DIR/latest.json.new' '$REMOTE_DIR/latest.json'"

if [ "${NO_VERIFY:-0}" != "1" ]; then
  echo "==> Checking from the internet"
  LIVE="$(curl -fsS --max-time 30 "$BASE_URL/latest.json" | node -p 'JSON.parse(require("fs").readFileSync(0,"utf8")).version')"
  [ "$LIVE" = "$VERSION" ] || { echo "latest.json online says $LIVE, expected $VERSION."; exit 1; }
  curl -fsSI --max-time 30 "$BASE_URL/$NAME" | head -1 | grep -q " 200" || { echo "The installer is not reachable at $BASE_URL/$NAME"; exit 1; }
fi
echo "DONE. Version $VERSION is live. Installed apps will offer it within 12 hours (or right away via Settings -> Check for updates)."
