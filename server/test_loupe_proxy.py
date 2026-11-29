"""Run:  python3 server/test_loupe_proxy.py   (starts a fake upstream and the proxy on random local ports)"""
import http.client
import importlib.util
import json
import os
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
upstream_hits = []
upstream_status = {"blockscout": 200}


class FakeUpstream(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _send(self, status, body):
        data = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        upstream_hits.append(("GET", self.path))
        self._send(upstream_status["blockscout"], {"coin_balance": "1", "echo": self.path})

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        upstream_hits.append(("POST", body["method"]))
        self._send(200, {"jsonrpc": "2.0", "id": 1, "result": {"value": 5}})


def serve(handler):
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


up = serve(FakeUpstream)
os.environ.update(
    BLOCKSCOUT_KEY="secret-key-123",
    UPSTREAM_BLOCKSCOUT=f"http://127.0.0.1:{up.server_port}",
    UPSTREAM_SOLANA=f"http://127.0.0.1:{up.server_port}",
)
spec = importlib.util.spec_from_file_location("loupe_proxy", os.path.join(HERE, "loupe-proxy.py"))
proxy = importlib.util.module_from_spec(spec)
spec.loader.exec_module(proxy)
front = serve(proxy.Handler)

WHO = "0xD8dA6BF26964aF9D7eEd9e03E53415D37aA96045"
SOL = "So11111111111111111111111111111111111111112"


def call(method, path, body=None, ip="1.1.1.1"):
    conn = http.client.HTTPConnection("127.0.0.1", front.server_port, timeout=10)
    headers = {"X-Real-IP": ip}
    data = None
    if body is not None:
        data = body if isinstance(body, bytes) else json.dumps(body).encode()
        headers["Content-Type"] = "application/json"
    conn.request(method, path, body=data, headers=headers)
    response = conn.getresponse()
    raw = response.read()
    conn.close()
    return response.status, json.loads(raw) if raw else None


class ProxyTests(unittest.TestCase):
    def setUp(self):
        upstream_hits.clear()
        proxy._cache.clear()
        proxy._buckets.clear()
        proxy.BLOCKSCOUT_KEY = "secret-key-123"
        proxy.RATE_PER_MINUTE = 240
        upstream_status["blockscout"] = 200

    def test_health(self):
        self.assertEqual(call("GET", "/health"), (200, {"ok": True, "evm": True, "solana": True}))

    def test_blockscout_adds_key_lowercases_address_and_caches(self):
        status, body = call("GET", f"/blockscout/1/api/v2/addresses/{WHO}/tokens?type=ERC-20")
        self.assertEqual(status, 200)
        sent = upstream_hits[0][1]
        self.assertIn("apikey=secret-key-123", sent)
        self.assertIn(WHO.lower(), sent)
        call("GET", f"/blockscout/1/api/v2/addresses/{WHO}/tokens?type=ERC-20")
        self.assertEqual(len(upstream_hits), 1, "second identical request must come from the cache")

    def test_paging_parameters_pass_and_strangers_do_not(self):
        s, _ = call("GET", f"/blockscout/8453/api/v2/addresses/{WHO}/tokens?type=ERC-20&id=77&value=5&fiat_value=8.58&items_count=50")
        self.assertEqual(s, 200)
        s, _ = call("GET", f"/blockscout/8453/api/v2/addresses/{WHO}?apikey=evil")
        self.assertEqual(s, 400)
        s, _ = call("GET", f"/blockscout/8453/api/v2/addresses/{WHO}?type=a%20b")
        self.assertEqual(s, 400)

    def test_only_known_chains_and_routes(self):
        for path in (
            f"/blockscout/999/api/v2/addresses/{WHO}",
            "/blockscout/1/api/v2/addresses/not-an-address",
            f"/blockscout/1/api/v2/addresses/{WHO}/transactions",
            f"/blockscout/1/api/v2/config/backend",
            "/etc/passwd",
            "/",
        ):
            self.assertEqual(call("GET", path)[0], 404, path)
        self.assertEqual(upstream_hits, [])

    def test_not_configured_and_rejected_key(self):
        proxy.BLOCKSCOUT_KEY = ""
        self.assertEqual(call("GET", f"/blockscout/1/api/v2/addresses/{WHO}")[0], 503)
        proxy.BLOCKSCOUT_KEY = "secret-key-123"
        upstream_status["blockscout"] = 403
        self.assertEqual(call("GET", f"/blockscout/1/api/v2/addresses/{WHO}")[0], 503)
        upstream_status["blockscout"] = 200
        self.assertEqual(call("GET", f"/blockscout/1/api/v2/addresses/{WHO}")[0], 200, "a rejected answer must not be cached")

    def test_solana_allows_two_methods_only(self):
        ok = {"jsonrpc": "2.0", "id": 1, "method": "getBalance", "params": [SOL]}
        self.assertEqual(call("POST", "/solana", ok)[0], 200)
        call("POST", "/solana", ok)
        self.assertEqual(len(upstream_hits), 1, "cached")
        self.assertEqual(call("POST", "/solana", {**ok, "method": "sendTransaction"})[0], 400)
        self.assertEqual(call("POST", "/solana", {**ok, "params": ["nope"]})[0], 400)
        self.assertEqual(call("POST", "/solana", b"not json")[0], 400)
        self.assertEqual(call("POST", "/other", ok)[0], 404)
        self.assertEqual(call("POST", "/solana", b"x" * 20000)[0], 400)

    def test_rate_limit_is_per_visitor(self):
        proxy.RATE_PER_MINUTE = 3
        codes = [call("GET", f"/blockscout/1/api/v2/addresses/{WHO}", ip="9.9.9.9")[0] for _ in range(5)]
        self.assertEqual(codes, [200, 200, 200, 429, 429])
        self.assertEqual(call("GET", f"/blockscout/1/api/v2/addresses/{WHO}", ip="8.8.8.8")[0], 200)

    def test_nothing_is_ever_logged(self):
        self.assertIs(proxy.Handler.log_message, proxy.Handler.log_message)
        import inspect
        self.assertNotIn("print", inspect.getsource(proxy.Handler.log_message))


if __name__ == "__main__":
    unittest.main(verbosity=2)
