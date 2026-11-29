# Updates (self-update from our own server)

The app has a **Check for updates** button (Settings) and a bar at the top when a new version exists.
It reads `latest.json` from our update server, **not from GitHub**, downloads the installer,
checks the signature and installs it. GitHub is only one way to *build* the installer; it is never needed to *deliver* it.

## How a release works
1. Raise the version number in 3 places: `package.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` (and the `loupe` entry in `src-tauri/Cargo.lock`, which `cargo` updates by itself).
2. Write what is new, in one or two sentences, in `release-notes.txt` (people see it in the update bar).
3. Build and publish with **either** way below.

### Way 1: GitHub builds and publishes (one run)
Push a tag with the same number, e.g. `v1.3.1`. GitHub builds the Windows installer, signs it and uploads it plus `latest.json` to the update server.
Only push the tag once: every tag is one run, and a commit without a tag builds nothing.

### Way 2: publish without GitHub (from any computer with Git Bash)
You only need the built installer (`*-setup.exe`) and its `.sig` file in one folder. Get them from a GitHub run (Artifacts) or from your own build
(`src-tauri/target/release/bundle/nsis`). Then:
```bash
bash scripts/publish-update.sh path/to/that/folder
```
It reads the version from the code, refuses to go backwards, uploads the installer first and `latest.json` last, and finally checks the public address.
One-time preparation on that computer: save the upload key (secret C from the server setup) as `~/.ssh/loupe_deploy`. It is the file `/root/loupe-keys/github_deploy` on the server:
```bash
# on the server (PuTTY):   cat /root/loupe-keys/github_deploy
# on your computer (Git Bash): paste it into the file, then press Ctrl+D
mkdir -p ~/.ssh && cat > ~/.ssh/loupe_deploy && chmod 600 ~/.ssh/loupe_deploy
```
If the domain does not accept ssh (for example it sits behind a proxy), use the server IP: `UPDATE_HOST=1.2.3.4 bash scripts/publish-update.sh folder`.

### Building the installer yourself (no GitHub at all)
Needs Node.js, Rust and Visual Studio Build Tools on a Windows computer, plus the signing key (secret B, the file `/root/loupe-keys/update-signing.key` on the server):
```bash
export TAURI_SIGNING_PRIVATE_KEY="$(cat path/to/update-signing.key)"
export TAURI_SIGNING_PRIVATE_KEY_PASSWORD=""
npm ci && npm run check && npm run tauri build
```

## One-time setup
1. **Domain**: point a name (e.g. `updates.yourdomain.com`) at the VPS IP.
2. **VPS**: copy a setup script to the VPS and run it as root. It prints three things (A public key, B signing key, C upload key).
   - Server already runs nginx: `server/setup-updates-nginx.sh` (adds one separate site, touches nothing else, undoes itself on error).
   - Fresh server with nothing on ports 80/443: `server/setup-vps.sh` (installs Caddy).
   Run: `bash <script> updates.yourdomain.com`
3. **App**: in `src-tauri/tauri.conf.json` replace
   - `REPLACE_WITH_PUBLIC_KEY` with A
   - `https://updates.example.com/loupe/latest.json` with `https://updates.yourdomain.com/loupe/latest.json`
4. **GitHub** (only for Way 1; repository -> Settings -> Secrets and variables -> Actions):
   - Secrets: `TAURI_SIGNING_PRIVATE_KEY` = B, `UPDATE_SERVER_SSH_KEY` = C,
     `UPDATE_SERVER_HOST` = domain or IP, `UPDATE_SERVER_USER` = `deploy`
   - Variable: `UPDATE_BASE_URL` = `https://updates.yourdomain.com/loupe`

## Anyone who takes this code
Make your own keys and your own server with the steps above (the app only trusts updates signed by the key it was built with, and only from the address in `tauri.conf.json`). Then your users get your updates, independent of this project and of GitHub.

## Rules that must never be broken
- **The update address and public key are baked into every installed app.** Keep the domain forever. The folder name `loupe` on the server is part of that address; do not rename it.
- **Never lose key B.** Without it, installed apps cannot be updated again (people would have to reinstall by hand). Keep a copy somewhere safe and offline.
- Never share B or C. The public key A is safe to share.
- The very first version people install must already contain this feature (it is built in from v1.0.0).
- Do not rename the app (the product name) after people have installed it: Windows then treats it as a different program and the new installer sits next to the old one instead of replacing it.
