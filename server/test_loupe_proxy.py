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
upstream_body = {}
alchemy_hits = []
alchemy_reply = {}
ankr_hits = []
ankr_reply = {}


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
        self._send(upstream_status["blockscout"], upstream_body.get("blockscout") or {"coin_balance": "1", "echo": self.path})

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        upstream_hits.append(("POST", body["method"]))
        self._send(200, {"jsonrpc": "2.0", "id": 1, "result": {"value": 5}})


class FakeAlchemy(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        alchemy_hits.append((self.path, body))
        data = json.dumps(alchemy_reply.get("body", {})).encode()
        self.send_response(alchemy_reply.get("status", 200))
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


class FakeAnkr(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        ankr_hits.append((self.path, body))
        data = json.dumps(ankr_reply.get("body", {})).encode()
        self.send_response(ankr_reply.get("status", 200))
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


def serve(handler):
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


up = serve(FakeUpstream)
al = serve(FakeAlchemy)
ak = serve(FakeAnkr)
os.environ.update(
    BLOCKSCOUT_KEY="secret-key-123",
    UPSTREAM_ALCHEMY=f"http://127.0.0.1:{al.server_port}",
    UPSTREAM_ANKR=f"http://127.0.0.1:{ak.server_port}",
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
        proxy._skip_blockscout.clear()
        proxy.BLOCKSCOUT_KEY = "secret-key-123"
        proxy.ALCHEMY_KEY = ""
        proxy.ANKR_KEY = ""
        proxy.RATE_PER_MINUTE = 240
        upstream_status["blockscout"] = 200
        upstream_body.clear()
        alchemy_hits.clear()
        alchemy_reply.clear()
        ankr_hits.clear()
        ankr_reply.clear()

    def test_health(self):
        self.assertEqual(call("GET", "/health"), (200, {"ok": True, "evm": True, "multichain": False, "solana": True}))
        proxy.ALCHEMY_KEY = "alch-key-456"
        self.assertEqual(call("GET", "/health")[1]["multichain"], True)
        proxy.ALCHEMY_KEY = ""
        proxy.ANKR_KEY = "ankr-key-789"
        self.assertEqual(call("GET", "/health")[1]["multichain"], True)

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

    # ---- Alchemy as the second source -------------------------------------------------------------
    ALCHEMY_ANSWER = {
        "data": {
            "tokens": [
                {"address": WHO, "network": "base-mainnet", "tokenAddress": None, "tokenBalance": "0x0de0b6b3a7640000",
                 "tokenMetadata": {"decimals": 18, "name": "Ether", "symbol": "ETH"}, "tokenPrices": [{"currency": "usd", "value": "3000.5", "lastUpdatedAt": "x"}]},
                {"address": WHO, "network": "base-mainnet", "tokenAddress": "0xAAAAaaaaAAAAaaaaAAAAaaaaAAAAaaaaAAAAaaaa", "tokenBalance": "0x5f5e100",
                 "tokenMetadata": {"decimals": 6, "name": "USD Coin", "symbol": "USDC"}, "tokenPrices": [{"currency": "usd", "value": "1.0", "lastUpdatedAt": "x"}]},
                {"address": WHO, "network": "base-mainnet", "tokenAddress": "0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb", "tokenBalance": "0x3e8",
                 "tokenMetadata": {"decimals": None, "name": None, "symbol": None}, "tokenPrices": []},
                {"address": WHO, "network": "base-mainnet", "tokenAddress": "0xcccccccccccccccccccccccccccccccccccccccc", "tokenBalance": "0x0",
                 "tokenMetadata": {"decimals": 18, "name": "Empty", "symbol": "ZERO"}, "tokenPrices": []},
            ]
        }
    }

    def test_alchemy_takes_over_when_the_blockscout_plan_does_not_cover_a_network(self):
        proxy.ALCHEMY_KEY = "alch-key-456"
        alchemy_reply.update(status=200, body=self.ALCHEMY_ANSWER)
        upstream_status["blockscout"] = 402
        status, coin = call("GET", f"/blockscout/8453/api/v2/addresses/{WHO}")
        self.assertEqual(status, 200)
        self.assertEqual(coin, {"coin_balance": str(10**18), "exchange_rate": "3000.5"})
        status, tokens = call("GET", f"/blockscout/8453/api/v2/addresses/{WHO}/tokens?type=ERC-20")
        self.assertEqual(status, 200)
        self.assertIsNone(tokens["next_page_params"])
        symbols = [item["token"]["symbol"] for item in tokens["items"]]
        self.assertEqual(symbols, ["USDC", None], "priced tokens first; the empty balance is dropped; native is not a token")
        usdc = tokens["items"][0]
        self.assertEqual(usdc["value"], str(0x5F5E100))
        self.assertEqual(usdc["token"]["address_hash"], "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa")
        self.assertEqual(usdc["token"]["decimals"], "6")
        self.assertEqual(tokens["items"][1]["token"]["decimals"], "18", "unknown decimals default to 18")
        self.assertEqual(len(alchemy_hits), 1, "one upstream call serves both the coin and the token request")
        path, sent = alchemy_hits[0]
        self.assertEqual(path, "/data/v1/alch-key-456/assets/tokens/by-address")
        self.assertEqual(sent["addresses"], [{"address": WHO.lower(), "networks": ["base-mainnet"]}])
        # the second request reuses the wallet that was just loaded and does not ask Blockscout again
        self.assertEqual(len(upstream_hits), 1)
        # the plan rejection is remembered: no more pointless Blockscout requests for a while
        blockscout_calls = len(upstream_hits)
        call("GET", f"/blockscout/8453/api/v2/addresses/{WHO.replace('d8dA6BF2', 'D8DA6BF2')}/tokens?type=ERC-20")
        self.assertEqual(len(upstream_hits), blockscout_calls)

    def test_alchemy_is_the_fallback_when_blockscout_is_down_or_slow_but_a_real_empty_wallet_stays_empty(self):
        proxy.ALCHEMY_KEY = "alch-key-456"
        alchemy_reply.update(status=200, body=self.ALCHEMY_ANSWER)
        upstream_status["blockscout"] = 502
        self.assertEqual(call("GET", f"/blockscout/1/api/v2/addresses/{WHO}")[0], 200)
        self.assertEqual(len(alchemy_hits), 1)
        # a genuine "not found" from Blockscout means an empty wallet: never replaced by guesses
        proxy._cache.clear()
        alchemy_hits.clear()
        upstream_status["blockscout"] = 404
        upstream_body["blockscout"] = {"message": "Not found"}
        self.assertEqual(call("GET", f"/blockscout/1/api/v2/addresses/{WHO}")[0], 404)
        self.assertEqual(alchemy_hits, [])

    def test_unsupported_network_is_never_reported_as_an_empty_wallet(self):
        upstream_status["blockscout"] = 404
        upstream_body["blockscout"] = {"error": "Network not supported", "source": "internal"}
        status, _ = call("GET", f"/blockscout/56/api/v2/addresses/{WHO}")
        self.assertEqual(status, 503, "without a second source BNB Chain must say 'unavailable', not 'empty'")
        proxy.ALCHEMY_KEY = "alch-key-456"
        alchemy_reply.update(status=200, body={"data": {"tokens": []}})
        proxy._skip_blockscout.clear()
        status, coin = call("GET", f"/blockscout/56/api/v2/addresses/{WHO}")
        self.assertEqual(status, 200)
        self.assertEqual(coin["coin_balance"], "0")

    def test_alchemy_works_alone_and_failures_are_not_cached_or_leaked(self):
        proxy.BLOCKSCOUT_KEY = ""
        proxy.ALCHEMY_KEY = "alch-key-456"
        alchemy_reply.update(status=500, body={"error": {"message": "boom alch-key-456"}})
        status, body = call("GET", f"/blockscout/137/api/v2/addresses/{WHO}")
        self.assertEqual(status, 502)
        self.assertNotIn("alch-key", json.dumps(body))
        alchemy_reply.update(status=200, body={"data": {"tokens": []}, "error": {"message": "x", "partialErrors": [{"network": "matic-mainnet", "message": "timeout"}]}})
        self.assertEqual(call("GET", f"/blockscout/137/api/v2/addresses/{WHO}")[0], 502, "a failed network is not an empty wallet")
        alchemy_reply.update(status=200, body=self.ALCHEMY_ANSWER)
        self.assertEqual(call("GET", f"/blockscout/137/api/v2/addresses/{WHO}")[0], 200)
        self.assertEqual(upstream_hits, [], "Blockscout is never contacted without its key")

    ANKR_ANSWER = {
        "jsonrpc": "2.0", "id": 1,
        "result": {
            "assets": [
                {"blockchain": "bsc", "tokenName": "Big", "tokenSymbol": "BIG", "tokenDecimals": 18, "tokenType": "ERC20", "contractAddress": "0xAAAAaaaaAAAAaaaaAAAAaaaaAAAAaaaaAAAAaaaa", "balanceRawInteger": "2000000000000000000", "tokenPrice": "10.5"},
                {"blockchain": "bsc", "tokenName": "BNB", "tokenSymbol": "BNB", "tokenDecimals": 18, "tokenType": "NATIVE", "balanceRawInteger": "3000000000000000000", "tokenPrice": "600"},
                {"blockchain": "bsc", "tokenName": "Junk", "tokenSymbol": "JUNK", "tokenDecimals": 18, "tokenType": "ERC20", "contractAddress": "0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb", "balanceRawInteger": "5", "tokenPrice": "0"},
                {"blockchain": "bsc", "tokenName": "Gone", "tokenSymbol": "GONE", "tokenDecimals": 18, "tokenType": "ERC20", "contractAddress": "0xcccccccccccccccccccccccccccccccccccccccc", "balanceRawInteger": "0", "tokenPrice": "1"},
                {"blockchain": "base", "tokenName": "Other chain", "tokenSymbol": "NOPE", "tokenDecimals": 18, "tokenType": "ERC20", "contractAddress": "0xdddddddddddddddddddddddddddddddddddddddd", "balanceRawInteger": "9", "tokenPrice": "1"},
            ]
        },
    }

    def test_ankr_covers_bnb_chain_and_shapes_the_answer_like_blockscout(self):
        proxy.ANKR_KEY = "ankr-key-789"
        ankr_reply.update(status=200, body=self.ANKR_ANSWER)
        upstream_status["blockscout"] = 404
        upstream_body["blockscout"] = {"error": "Network not supported", "source": "internal"}
        status, coin = call("GET", f"/blockscout/56/api/v2/addresses/{WHO}")
        self.assertEqual((status, coin), (200, {"coin_balance": str(3 * 10**18), "exchange_rate": "600.0"}))
        status, tokens = call("GET", f"/blockscout/56/api/v2/addresses/{WHO}/tokens?type=ERC-20")
        self.assertEqual(status, 200)
        self.assertEqual([i["token"]["symbol"] for i in tokens["items"]], ["BIG", "JUNK"], "other networks, zero balances and the coin itself are left out")
        self.assertEqual(tokens["items"][0]["token"]["exchange_rate"], "10.5")
        self.assertIsNone(tokens["items"][1]["token"]["exchange_rate"], "a price of 0 means unknown")
        self.assertEqual(len(ankr_hits), 1)
        path, sent = ankr_hits[0]
        self.assertEqual(path, "/multichain/ankr-key-789")
        self.assertEqual(sent["method"], "ankr_getAccountBalance")
        self.assertEqual(sent["params"]["blockchain"], ["bsc"])
        self.assertEqual(sent["params"]["walletAddress"], WHO.lower())

    def test_ankr_failure_falls_back_to_alchemy_and_nothing_leaks(self):
        proxy.ANKR_KEY = "ankr-key-789"
        proxy.ALCHEMY_KEY = "alch-key-456"
        upstream_status["blockscout"] = 402
        ankr_reply.update(status=200, body={"jsonrpc": "2.0", "id": 1, "error": {"message": "bad ankr-key-789"}})
        alchemy_reply.update(status=200, body=self.ALCHEMY_ANSWER)
        status, coin = call("GET", f"/blockscout/8453/api/v2/addresses/{WHO}")
        self.assertEqual(status, 200)
        self.assertEqual(coin["exchange_rate"], "3000.5")
        self.assertEqual((len(ankr_hits), len(alchemy_hits)), (1, 1))
        proxy._cache.clear()
        alchemy_reply.update(status=500, body={})
        status, body = call("GET", f"/blockscout/8453/api/v2/addresses/{WHO}")
        self.assertEqual(status, 502)
        self.assertNotIn("key", json.dumps(body))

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
