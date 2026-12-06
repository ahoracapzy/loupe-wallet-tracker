#!/usr/bin/env python3
"""
Loupe read-only proxy (Python 3, standard library only).

Why it exists: the free public blockchain websites are slow or refuse desktop apps.
This small program runs on the update server, holds the OPERATOR's API keys (the keys never leave
this server and are never inside the app), forwards only a few harmless read-only requests and
remembers answers for a short time so one key can serve many people.

Privacy: it keeps no log of wallet addresses (nothing from the request is ever printed or stored on disk).
Listens on 127.0.0.1 only; nginx exposes it as https://<domain>/api/.
"""
import hashlib
import json
import os
import re
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HOST = os.environ.get("LOUPE_PROXY_HOST", "127.0.0.1")
PORT = int(os.environ.get("LOUPE_PROXY_PORT", "18787"))
BLOCKSCOUT_KEY = os.environ.get("BLOCKSCOUT_KEY", "").strip()
ANKR_KEY = os.environ.get("ANKR_KEY", "").strip()
ALCHEMY_KEY = os.environ.get("ALCHEMY_KEY", "").strip()
UPSTREAM_ALCHEMY = os.environ.get("UPSTREAM_ALCHEMY", "https://api.g.alchemy.com").rstrip("/")
UPSTREAM_ANKR = os.environ.get("UPSTREAM_ANKR", "https://rpc.ankr.com").rstrip("/")
UPSTREAM_BLOCKSCOUT = os.environ.get("UPSTREAM_BLOCKSCOUT", "https://api.blockscout.com").rstrip("/")
UPSTREAM_SOLANA = os.environ.get("UPSTREAM_SOLANA", "").rstrip("/")  # tests only
RATE_PER_MINUTE = int(os.environ.get("LOUPE_PROXY_RATE", "240"))
CACHE_SECONDS_EVM = 45
CACHE_SECONDS_SOLANA = 30
CACHE_MAX_ENTRIES = 3000
MAX_BODY = 8 * 1024
MAX_RESPONSE = 6 * 1024 * 1024
UPSTREAM_TIMEOUT = 25
ALCHEMY_TIMEOUT = 10
ALCHEMY_MAX_PAGES = 3
ALCHEMY_MAX_TOKENS = 250
# How long to remember that a network is not available on the Blockscout plan (saves a pointless request each time).
SKIP_BLOCKSCOUT_SECONDS = 600

CHAIN_IDS = {"1", "10", "56", "137", "8453", "42161"}
ANKR_CHAIN = {"1": "eth", "10": "optimism", "56": "bsc", "137": "polygon", "8453": "base", "42161": "arbitrum"}
ALCHEMY_NETWORK = {"1": "eth-mainnet", "10": "opt-mainnet", "56": "bnb-mainnet", "137": "matic-mainnet", "8453": "base-mainnet", "42161": "arb-mainnet"}
EVM_ADDRESS = r"0x[0-9a-fA-F]{40}"
BLOCKSCOUT_ROUTE = re.compile(rf"^/blockscout/(\d+)/api/v2/addresses/({EVM_ADDRESS})(/tokens)?$")
SOLANA_ADDRESS = re.compile(r"^[1-9A-HJ-NP-Za-km-z]{32,44}$")
SOLANA_METHODS = {"getBalance", "getTokenAccountsByOwner"}
# Only these query parameters are passed on (Blockscout's own paging parameters).
ALLOWED_QUERY = {"type", "id", "value", "fiat_value", "items_count", "token_type", "address_hash", "block_number", "index", "inserted_at"}
QUERY_VALUE = re.compile(r"^[A-Za-z0-9_.:\-]{1,80}$")

_cache = {}
_skip_blockscout = {}
_cache_lock = threading.Lock()
_buckets = {}
_bucket_lock = threading.Lock()


def cache_get(key):
    with _cache_lock:
        hit = _cache.get(key)
        if hit and hit[0] > time.time():
            return hit[1], hit[2]
        _cache.pop(key, None)
    return None


def cache_put(key, status, body, seconds):
    with _cache_lock:
        if len(_cache) >= CACHE_MAX_ENTRIES:
            now = time.time()
            for k in [k for k, v in _cache.items() if v[0] <= now][:CACHE_MAX_ENTRIES // 2]:
                _cache.pop(k, None)
            while len(_cache) >= CACHE_MAX_ENTRIES:
                _cache.pop(next(iter(_cache)))
        _cache[key] = (time.time() + seconds, status, body)


def allowed(ip):
    """Simple per-visitor limit (requests per minute)."""
    now = time.time()
    with _bucket_lock:
        window = [t for t in _buckets.get(ip, []) if t > now - 60]
        if len(window) >= RATE_PER_MINUTE:
            _buckets[ip] = window
            return False
        window.append(now)
        _buckets[ip] = window
        if len(_buckets) > 20000:
            for k in [k for k, v in _buckets.items() if not v or v[-1] < now - 60]:
                _buckets.pop(k, None)
    return True


def fetch(url, data=None, timeout=None):
    request = urllib.request.Request(url, data=data, headers={"Accept": "application/json", "User-Agent": "LoupeProxy/1.0"})
    if data is not None:
        request.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(request, timeout=timeout or UPSTREAM_TIMEOUT) as response:
            return response.status, response.read(MAX_RESPONSE + 1)[:MAX_RESPONSE]
    except urllib.error.HTTPError as error:
        return error.code, error.read(MAX_RESPONSE)[:MAX_RESPONSE]


def solana_upstream():
    if UPSTREAM_SOLANA:
        return UPSTREAM_SOLANA
    if ANKR_KEY:
        return f"https://rpc.ankr.com/solana/{ANKR_KEY}"
    return "https://solana-rpc.publicnode.com"


class ProviderError(Exception):
    pass


def _hex_to_int(value):
    try:
        text = str(value or "0x0")
        return int(text, 16) if text.lower().startswith("0x") else int(text)
    except ValueError:
        return 0


def alchemy_load(chain_id, address):
    """Reads one wallet on one network from Alchemy's multi-chain portfolio API: the coin and the biggest tokens."""
    native = {"raw": 0, "price": None}
    tokens = {}
    page_key, seen = None, set()
    deadline = time.time() + 14
    for _ in range(ALCHEMY_MAX_PAGES):
        if tokens and time.time() > deadline:
            break  # the first page is already here; do not keep the app waiting for more
        request = {
            "addresses": [{"address": address, "networks": [ALCHEMY_NETWORK[chain_id]]}],
            "withMetadata": True,
            "withPrices": True,
            "includeNativeTokens": True,
            "includeErc20Tokens": True,
        }
        if page_key:
            request["pageKey"] = page_key
        try:
            status, raw = fetch(f"{UPSTREAM_ALCHEMY}/data/v1/{ALCHEMY_KEY}/assets/tokens/by-address", json.dumps(request).encode(), timeout=ALCHEMY_TIMEOUT)
            if status != 200:
                raise ProviderError(status)
            answer = json.loads(raw)
        except ProviderError:
            raise
        except Exception:
            raise ProviderError(502)
        data = answer.get("data") or {}
        items = data.get("tokens") or []
        if answer.get("error") and not items and not tokens and not native["raw"]:
            raise ProviderError(502)
        for item in items:
            balance = _hex_to_int(item.get("tokenBalance"))
            if balance <= 0:
                continue
            meta = item.get("tokenMetadata") or {}
            price = None
            for quote in item.get("tokenPrices") or []:
                if str(quote.get("currency", "")).lower() == "usd":
                    try:
                        price = float(quote.get("value"))
                    except (TypeError, ValueError):
                        price = None
            contract = item.get("tokenAddress")
            if not contract:
                native = {"raw": balance, "price": price}
                continue
            decimals = meta.get("decimals")
            decimals = decimals if isinstance(decimals, int) and 0 <= decimals <= 36 else 18
            tokens[str(contract).lower()] = {
                "address": str(contract).lower(),
                "raw": balance,
                "decimals": decimals,
                "symbol": str(meta.get("symbol") or "")[:32] or None,
                "name": str(meta.get("name") or "")[:64] or None,
                "price": price,
            }
        page_key = data.get("pageKey")
        if not page_key or page_key in seen:
            break
        seen.add(page_key)
    return native, tokens


def ankr_load(chain_id, address):
    """Reads one wallet on one network from Ankr's multi-chain API (coin and tokens with prices)."""
    native = {"raw": 0, "price": None}
    tokens = {}
    page_token, seen = None, set()
    deadline = time.time() + 14
    for _ in range(ALCHEMY_MAX_PAGES):
        if tokens and time.time() > deadline:
            break
        params = {"blockchain": [ANKR_CHAIN[chain_id]], "walletAddress": address, "onlyWhitelisted": False, "pageSize": 100}
        if page_token:
            params["pageToken"] = page_token
        request = {"jsonrpc": "2.0", "id": 1, "method": "ankr_getAccountBalance", "params": params}
        try:
            status, raw = fetch(f"{UPSTREAM_ANKR}/multichain/{ANKR_KEY}", json.dumps(request).encode(), timeout=ALCHEMY_TIMEOUT)
            if status != 200:
                raise ProviderError(status)
            answer = json.loads(raw)
        except ProviderError:
            raise
        except Exception:
            raise ProviderError(502)
        if answer.get("error") or not isinstance(answer.get("result"), dict):
            raise ProviderError(502)
        result = answer["result"]
        for item in result.get("assets") or []:
            if item.get("blockchain") != ANKR_CHAIN[chain_id]:
                continue
            try:
                balance = int(str(item.get("balanceRawInteger") or "0"))
            except ValueError:
                balance = 0
            if balance <= 0:
                continue
            try:
                price = float(item.get("tokenPrice"))
            except (TypeError, ValueError):
                price = None
            if price is not None and price <= 0:
                price = None
            if str(item.get("tokenType")).upper() == "NATIVE" or not item.get("contractAddress"):
                native = {"raw": balance, "price": price}
                continue
            decimals = item.get("tokenDecimals")
            decimals = decimals if isinstance(decimals, int) and 0 <= decimals <= 36 else 18
            contract = str(item["contractAddress"]).lower()
            tokens[contract] = {
                "address": contract,
                "raw": balance,
                "decimals": decimals,
                "symbol": str(item.get("tokenSymbol") or "")[:32] or None,
                "name": str(item.get("tokenName") or "")[:64] or None,
                "price": price,
            }
        page_token = result.get("nextPageToken")
        if not page_token or page_token in seen:
            break
        seen.add(page_token)
    return native, tokens


def multi_ready():
    return bool(ANKR_KEY or ALCHEMY_KEY)


def wallet_load(chain_id, address):
    """Second data source: tries Ankr, then Alchemy, whichever has a key. The answer is shared by the coin and token requests."""
    cached = cache_get(f"w:{chain_id}:{address}")
    if cached:
        return cached[1]
    last = None
    for name, available, loader in (("ankr", ANKR_KEY, ankr_load), ("alchemy", ALCHEMY_KEY, alchemy_load)):
        if not available:
            continue
        try:
            native, tokens = loader(chain_id, address)
        except ProviderError as error:
            last = error
            continue
        ranked = sorted(tokens.values(), key=lambda t: (t["price"] is None, -(t["raw"] / 10 ** t["decimals"]) * (t["price"] or 0)))[:ALCHEMY_MAX_TOKENS]
        result = {"native": native, "tokens": ranked}
        cache_put(f"w:{chain_id}:{address}", 200, result, CACHE_SECONDS_EVM)
        return result
    raise last or ProviderError(502)


def wallet_answer(chain_id, address, tokens_route):
    """Answers in the same shape as Blockscout so the app does not need to know the difference."""
    try:
        wallet = wallet_load(chain_id, address)
    except ProviderError as error:
        return (429 if error.args and error.args[0] == 429 else 502), {"error": "upstream_error"}
    if not tokens_route:
        price = wallet["native"]["price"]
        return 200, {"coin_balance": str(wallet["native"]["raw"]), "exchange_rate": None if price is None else str(price)}
    items = []
    for t in wallet["tokens"]:
        items.append({
            "token": {
                "address_hash": t["address"],
                "decimals": str(t["decimals"]),
                "name": t["name"],
                "symbol": t["symbol"],
                "exchange_rate": None if t["price"] is None else str(t["price"]),
                "type": "ERC-20",
            },
            "value": str(t["raw"]),
        })
    return 200, {"items": items, "next_page_params": None}


def handle_blockscout(path, query):
    match = BLOCKSCOUT_ROUTE.match(path)
    if not match or match.group(1) not in CHAIN_IDS:
        return 404, {"error": "not_found"}
    chain_id, address, tokens = match.group(1), match.group(2).lower(), match.group(3) or ""
    params = {}
    for name, values in urllib.parse.parse_qs(query, keep_blank_values=False).items():
        if name not in ALLOWED_QUERY or len(values) != 1 or not QUERY_VALUE.match(values[0]):
            return 400, {"error": "bad_query"}
        params[name] = values[0]
    if not BLOCKSCOUT_KEY and not multi_ready():
        return 503, {"error": "not_configured"}
    shown = urllib.parse.urlencode(sorted(params.items()))
    key = f"b:{chain_id}:{address}{tokens}?{shown}"
    hit = cache_get(key)
    if hit:
        return hit[0], hit[1]

    # A wallet that was just read from the second source answers both the coin and the token request at once.
    if multi_ready() and cache_get(f"w:{chain_id}:{address}"):
        return wallet_answer(chain_id, address, bool(tokens))

    skip_until = _skip_blockscout.get(chain_id, 0)
    if BLOCKSCOUT_KEY and skip_until < time.time():
        url = f"{UPSTREAM_BLOCKSCOUT}/{chain_id}/api/v2/addresses/{address}{tokens}?{urllib.parse.urlencode({**params, 'apikey': BLOCKSCOUT_KEY})}"
        timeout = 6 if multi_ready() else None
        try:
            status, body = fetch(url, timeout=timeout)
        except Exception:
            status, body = 0, b""
        if status == 200:
            cache_put(key, status, body, CACHE_SECONDS_EVM)
            return 200, body
        unsupported = status == 402 or (status == 404 and b"not supported" in body.lower())
        if unsupported:
            _skip_blockscout[chain_id] = time.time() + SKIP_BLOCKSCOUT_SECONDS
        if status == 404 and not unsupported:
            return 404, body  # a real "nothing found": the wallet is empty on this network
        if not multi_ready():
            if status in (401, 402, 403) or unsupported:
                return 503, {"error": "upstream_key_rejected"}
            return (429, body) if status == 429 else (502, {"error": "upstream_error"})
    if not multi_ready():
        return 503, {"error": "not_configured"}
    answer_status, answer_body = wallet_answer(chain_id, address, bool(tokens))
    return answer_status, answer_body


def handle_solana(raw):
    try:
        request = json.loads(raw)
        method = request["method"]
        params = request["params"]
        if method not in SOLANA_METHODS or not isinstance(params, list) or not params or not SOLANA_ADDRESS.match(str(params[0])):
            raise ValueError
        if len(json.dumps(params)) > 400:
            raise ValueError
    except Exception:
        return 400, {"error": "bad_request"}
    clean = {"jsonrpc": "2.0", "id": 1, "method": method, "params": params}
    payload = json.dumps(clean, separators=(",", ":")).encode()
    key = "s:" + hashlib.sha256(payload).hexdigest()
    hit = cache_get(key)
    if hit:
        return hit[0], hit[1]
    try:
        status, body = fetch(solana_upstream(), payload)
    except Exception:
        return 502, {"error": "upstream_unreachable"}
    if status == 200:
        cache_put(key, status, body, CACHE_SECONDS_SOLANA)
        return 200, body
    return (429 if status == 429 else 502), {"error": "upstream_error"}


class Handler(BaseHTTPRequestHandler):
    server_version = "LoupeProxy"
    sys_version = ""

    def log_message(self, *args):  # never log anything (no addresses, no visitors)
        pass

    def reply(self, status, body):
        data = body if isinstance(body, (bytes, bytearray)) else json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def visitor(self):
        return self.headers.get("X-Real-IP") or self.client_address[0]

    def do_GET(self):
        parsed = urllib.parse.urlsplit(self.path)
        if parsed.path == "/health":
            return self.reply(200, {"ok": True, "evm": bool(BLOCKSCOUT_KEY or multi_ready()), "multichain": multi_ready(), "solana": True})
        if not allowed(self.visitor()):
            return self.reply(429, {"error": "slow_down"})
        status, body = handle_blockscout(parsed.path, parsed.query)
        self.reply(status, body)

    def do_POST(self):
        if urllib.parse.urlsplit(self.path).path != "/solana":
            return self.reply(404, {"error": "not_found"})
        if not allowed(self.visitor()):
            return self.reply(429, {"error": "slow_down"})
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = -1
        if length <= 0 or length > MAX_BODY:
            return self.reply(400, {"error": "bad_request"})
        status, body = handle_solana(self.rfile.read(length))
        self.reply(status, body)


if __name__ == "__main__":
    ThreadingHTTPServer.daemon_threads = True
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
