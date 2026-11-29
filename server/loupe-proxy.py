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
UPSTREAM_BLOCKSCOUT = os.environ.get("UPSTREAM_BLOCKSCOUT", "https://api.blockscout.com").rstrip("/")
UPSTREAM_SOLANA = os.environ.get("UPSTREAM_SOLANA", "").rstrip("/")  # tests only
RATE_PER_MINUTE = int(os.environ.get("LOUPE_PROXY_RATE", "240"))
CACHE_SECONDS_EVM = 45
CACHE_SECONDS_SOLANA = 30
CACHE_MAX_ENTRIES = 3000
MAX_BODY = 8 * 1024
MAX_RESPONSE = 6 * 1024 * 1024
UPSTREAM_TIMEOUT = 25

CHAIN_IDS = {"1", "10", "56", "137", "8453", "42161"}
EVM_ADDRESS = r"0x[0-9a-fA-F]{40}"
BLOCKSCOUT_ROUTE = re.compile(rf"^/blockscout/(\d+)/api/v2/addresses/({EVM_ADDRESS})(/tokens)?$")
SOLANA_ADDRESS = re.compile(r"^[1-9A-HJ-NP-Za-km-z]{32,44}$")
SOLANA_METHODS = {"getBalance", "getTokenAccountsByOwner"}
# Only these query parameters are passed on (Blockscout's own paging parameters).
ALLOWED_QUERY = {"type", "id", "value", "fiat_value", "items_count", "token_type", "address_hash", "block_number", "index", "inserted_at"}
QUERY_VALUE = re.compile(r"^[A-Za-z0-9_.:\-]{1,80}$")

_cache = {}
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


def fetch(url, data=None):
    request = urllib.request.Request(url, data=data, headers={"Accept": "application/json", "User-Agent": "LoupeProxy/1.0"})
    if data is not None:
        request.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(request, timeout=UPSTREAM_TIMEOUT) as response:
            return response.status, response.read(MAX_RESPONSE + 1)[:MAX_RESPONSE]
    except urllib.error.HTTPError as error:
        return error.code, error.read(MAX_RESPONSE)[:MAX_RESPONSE]


def solana_upstream():
    if UPSTREAM_SOLANA:
        return UPSTREAM_SOLANA
    if ANKR_KEY:
        return f"https://rpc.ankr.com/solana/{ANKR_KEY}"
    return "https://solana-rpc.publicnode.com"


def handle_blockscout(path, query):
    match = BLOCKSCOUT_ROUTE.match(path)
    if not match or match.group(1) not in CHAIN_IDS:
        return 404, {"error": "not_found"}
    if not BLOCKSCOUT_KEY:
        return 503, {"error": "not_configured"}
    chain_id, address, tokens = match.group(1), match.group(2).lower(), match.group(3) or ""
    params = {}
    for name, values in urllib.parse.parse_qs(query, keep_blank_values=False).items():
        if name not in ALLOWED_QUERY or len(values) != 1 or not QUERY_VALUE.match(values[0]):
            return 400, {"error": "bad_query"}
        params[name] = values[0]
    shown = urllib.parse.urlencode(sorted(params.items()))
    key = f"b:{chain_id}:{address}{tokens}?{shown}"
    hit = cache_get(key)
    if hit:
        return hit[0], hit[1]
    url = f"{UPSTREAM_BLOCKSCOUT}/{chain_id}/api/v2/addresses/{address}{tokens}?{urllib.parse.urlencode({**params, 'apikey': BLOCKSCOUT_KEY})}"
    try:
        status, body = fetch(url)
    except Exception:
        return 502, {"error": "upstream_unreachable"}
    if status == 200:
        cache_put(key, status, body, CACHE_SECONDS_EVM)
    elif status in (401, 402, 403):
        return 503, {"error": "upstream_key_rejected"}
    return status if status in (200, 404, 429) else 502, body if status in (200, 404, 429) else {"error": "upstream_error"}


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
            return self.reply(200, {"ok": True, "evm": bool(BLOCKSCOUT_KEY), "solana": True})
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
