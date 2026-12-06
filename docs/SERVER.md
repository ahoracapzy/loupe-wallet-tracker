# The Loupe server (update site + read-only proxy)

One small server does two jobs for the app. Both live behind the same nginx and domain.

| Job | Address | Needs |
| --- | --- | --- |
| App updates | `https://<domain>/loupe/latest.json` | nothing (static files) |
| Read-only proxy | `https://<domain>/api/` | a free Blockscout key (Ethereum-style networks) and optionally an Ankr key (Solana) |

## Why a proxy
The free public blockchain websites are slow or refuse desktop apps from some networks.
The proxy reads with the project's own keys, so **people never need to get keys**, and the keys are never inside the app.
It keeps answers for a few seconds (one key serves many people), allows only a few harmless read-only requests,
limits each visitor, and **keeps no log of wallet addresses**.
If the proxy is down or has no key, the app falls back to the free public websites by itself.
A person can still add their own Blockscout key in Settings; then the app talks to Blockscout directly.

## Set up (once)
1. Update site first: `server/setup-updates-nginx.sh <domain>` (see UPDATES.md).
2. Create ONE free Blockscout key at dev.blockscout.com (starts with `proapi_`). Never put it in the app or GitHub.
3. On the server, as root: paste `server/setup-proxy.sh` and run `bash setup-proxy.sh`.
   It asks for the keys (hidden while typing) and stores them only in `/etc/loupe-proxy.env` (root and the proxy user can read it).
   Run it again any time to change a key or update the program.
4. Check: `https://<domain>/api/health` shows `{"ok": true, "evm": true, ...}`.

## Files
- `server/loupe-proxy.py` – the program (Python 3, standard library only, listens on 127.0.0.1:8787).
- `server/setup-proxy.sh` – one-paste installer (contains the program; generated).
- `server/test_loupe_proxy.py` – tests (`python3 server/test_loupe_proxy.py`).

## Limits worth knowing
Blockscout's free key allows about 10 requests per second. The proxy caches for 45 seconds and limits each visitor
to 240 requests per minute. If the project grows a lot, create more keys (3 are free) or move to a paid plan.


## Keys the server can use
- `BLOCKSCOUT_KEY` (free): Ethereum, Optimism and Arbitrum. Base and Polygon need a paid Blockscout plan, and BNB Chain is not offered at all.
- `ANKR_KEY` (Ankr account, key or the whole link): covers every Ethereum-style network through Ankr's multi-chain API, takes over when Blockscout is slow or unavailable, and is also used for Solana.
- `ALCHEMY_KEY` (optional, free account at dashboard.alchemy.com): a second backup for the same networks.

`setup-proxy.sh` asks for the three keys; pressing Enter keeps what is already saved. The health address (`/api/health`) shows which sources are active.
