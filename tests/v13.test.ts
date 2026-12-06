import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { assessApproval, fetchApprovals, isUnlimitedAmount, parseApprovals, revokeUrl } from "@/services/approvals";
import { checkAddress, isFlagged, parseAddressSecurity } from "@/services/addressCheck";
import { InvalidAddressError } from "@/services/checker";
import { MAX_IMPORT, parseImportList } from "@/lib/importList";
import { shouldAutoLock } from "@/lib/autoLock";
import { isWebUrl } from "@/lib/links";
import { isBackupApp } from "@/lib/db";
import { EXAMPLE_WALLETS } from "@/lib/examples";
import { detectAddressKind } from "@/lib/chains";
import { parseAddressInfo, parseTokenBalances } from "@/services/blockscout";

const OWNER = "0xd8da6bf26964af9d7eed9e03e53415d37aa96045";
const SPENDER_OK = "0x000000000022d473030f116ddee9f6b43ac78ba3";
const SPENDER_BAD = "0x1111111111111111111111111111111111111111";
const SPENDER_EOA = "0x2222222222222222222222222222222222222222";

const approvalsAnswer = {
  code: 1,
  message: "OK",
  result: [
    {
      token_address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
      token_name: "USD Coin",
      token_symbol: "USDC",
      malicious_address: 0,
      approved_list: [
        {
          approved_contract: SPENDER_OK,
          approved_amount: "Unlimited",
          approved_time: 1730000000,
          address_info: { contract_name: "Permit2", tag: "Uniswap", is_contract: 1, is_open_source: 1, trust_list: 1, doubt_list: 0, malicious_behavior: [] },
        },
        {
          approved_contract: SPENDER_BAD,
          approved_amount: "115792089237316195423570985008687907853269984665640564039457584007913129639935",
          approved_time: 1735000000,
          address_info: { contract_name: "", is_contract: 1, is_open_source: 0, trust_list: 0, doubt_list: 1, malicious_behavior: ["phishing_activities"] },
        },
        {
          approved_contract: SPENDER_EOA,
          approved_amount: "Unlimited",
          approved_time: 1736000000,
          address_info: { is_contract: 0, trust_list: 0, doubt_list: 0, malicious_behavior: [] },
        },
        { approved_contract: "0x3333333333333333333333333333333333333333", approved_amount: "0", approved_time: 1700000000 },
      ],
    },
    {
      token_address: "0xdac17f958d2ee523a2206206994597c13d831ec7",
      token_symbol: "USDT",
      approved_list: [
        { approved_contract: "0x4444444444444444444444444444444444444444", approved_amount: "5000000", approved_time: 1737000000, address_info: { is_contract: 1, is_open_source: 1, trust_list: 0, doubt_list: 0, malicious_behavior: [] } },
      ],
    },
  ],
};

describe("approvals", () => {
  it("tells unlimited allowances apart from real amounts", () => {
    expect(isUnlimitedAmount("Unlimited")).toBe(true);
    expect(isUnlimitedAmount("115792089237316195423570985008687907853269984665640564039457584007913129639935")).toBe(true);
    expect(isUnlimitedAmount("5000000")).toBe(false);
    expect(isUnlimitedAmount("1000.5")).toBe(false);
    expect(isUnlimitedAmount("")).toBe(false);
  });

  it("sorts risky approvals first and drops allowances that are already zero", () => {
    const list = parseApprovals("ethereum", approvalsAnswer);
    expect(list).toHaveLength(4);
    expect(list.map((a) => a.level)).toEqual(["danger", "danger", "ok", "ok"]);
    expect(list.find((a) => a.spender === SPENDER_BAD)?.reasons).toContain("maliciousSpender");
    const eoa = list.find((a) => a.spender === SPENDER_EOA)!;
    expect(eoa.level).toBe("danger");
    expect(eoa.reasons).toContain("walletSpender");
    const ok = list.find((a) => a.spender === SPENDER_OK)!;
    expect(ok.level).toBe("ok");
    expect(ok.unlimited).toBe(true);
    expect(ok.spenderName).toBe("Uniswap");
    expect(ok.approvedAt).toBe(1730000000 * 1000);
    expect(list.find((a) => a.tokenSymbol === "USDT")?.level).toBe("ok");
  });

  it("accepts a flat entry without approved_list and an empty answer", () => {
    const flat = { code: 1, result: [{ token_address: "0xabc0000000000000000000000000000000000000", token_symbol: "AAA", approved_contract: SPENDER_BAD, approved_amount: "Unlimited", address_info: { doubt_list: 1 } }] };
    expect(parseApprovals("base", flat)[0]?.level).toBe("danger");
    expect(parseApprovals("base", { code: 1, result: [] })).toEqual([]);
    expect(parseApprovals("base", { code: 1, result: null })).toEqual([]);
    expect(parseApprovals("base", {})).toEqual([]);
  });

  it("refuses an error answer and never reads random junk as a result", () => {
    expect(() => parseApprovals("ethereum", { code: 4012, message: "rate limited" })).toThrow();
    expect(parseApprovals("ethereum", "nonsense")).toEqual([]);
  });

  it("only flags an unlimited allowance to a trusted app as normal", () => {
    expect(assessApproval({ unlimited: true, info: { trust_list: 1 }, tokenMalicious: false }).level).toBe("ok");
    expect(assessApproval({ unlimited: true, info: null, tokenMalicious: false }).level).toBe("caution");
    expect(assessApproval({ unlimited: false, info: { trust_list: 0 }, tokenMalicious: true }).level).toBe("danger");
  });

  it("asks the right network and gives a Revoke.cash link", async () => {
    let asked = "";
    const list = await fetchApprovals("base", OWNER, (async (url: string) => {
      asked = url;
      return approvalsAnswer;
    }) as never);
    expect(asked).toBe(`https://api.gopluslabs.io/api/v2/token_approval_security/8453?addresses=${OWNER}`);
    expect(list[0]?.chain).toBe("base");
    expect(revokeUrl("arbitrum", OWNER)).toBe(`https://revoke.cash/address/${OWNER}?chainId=42161`);
    await expect(fetchApprovals("solana", OWNER)).rejects.toThrow();
  });
});

describe("address safety check", () => {
  it("collects the reports GoPlus attaches to an address", () => {
    const report = parseAddressSecurity({ code: 1, result: { phishing_activities: "1", honeypot_related_address: "1", cybercrime: "0", number_of_malicious_contracts_created: "3", contract_address: "0", data_source: "x" } });
    expect(report.flags).toEqual(["phishing_activities", "honeypot_related_address"]);
    expect(report.maliciousContracts).toBe(3);
    expect(report.isContract).toBe(false);
    expect(isFlagged(report)).toBe(true);
  });

  it("treats an empty answer as not reported, but a failed answer as a failure", () => {
    const clean = parseAddressSecurity({ code: 1, result: {} });
    expect(isFlagged(clean)).toBe(false);
    expect(clean.isContract).toBeNull();
    expect(() => parseAddressSecurity({ code: 0, message: "bad" })).toThrow();
  });

  it("rejects anything that is not an Ethereum-style address before asking the network", async () => {
    await expect(checkAddress("ethereum", "not an address")).rejects.toBeInstanceOf(InvalidAddressError);
    await expect(checkAddress("ethereum", "So11111111111111111111111111111111111111112")).rejects.toBeInstanceOf(InvalidAddressError);
  });

  it("normalises the address and sends the network id", async () => {
    let asked = "";
    const mixed = "0xD8dA6BF26964aF9D7eEd9e03E53415D37aA96045";
    const report = await checkAddress("polygon", mixed, (async (url: string) => {
      asked = url;
      return { code: 1, result: {} };
    }) as never);
    expect(asked).toBe(`https://api.gopluslabs.io/api/v1/address_security/${OWNER}?chain_id=137`);
    expect(report.address).toBe(OWNER);
  });
});

describe("import list", () => {
  const A = "0xd8da6bf26964af9d7eed9e03e53415d37aa96045";
  const B = "0x28c6c06298d514db089934071355e5743bf21d60";
  const SOL = "So11111111111111111111111111111111111111112";

  it("reads names before or after the address, with commas, tabs or spaces", () => {
    const { entries, skipped } = parseImportList(`Whale 1, ${A}\n${B};Exchange\n"Sol wallet"\t${SOL}\n`);
    expect(skipped).toBe(0);
    expect(entries.map((e) => [e.label, e.address, e.kind])).toEqual([
      ["Whale 1", A, "evm"],
      ["Exchange", B, "evm"],
      ["Sol wallet", SOL, "solana"],
    ]);
  });

  it("ignores a header line, skips junk and repeats, and respects what is already followed", () => {
    const text = `label,address\nhello world\n${A}\n${A.toUpperCase().replace("0X", "0x")}\n${B}\n\n`;
    const { entries, skipped } = parseImportList(text, new Set([B]));
    expect(entries.map((e) => e.address)).toEqual([A]);
    expect(skipped).toBe(3); // junk line, the repeat, the one already followed
  });

  it("gives an unnamed address a short label and caps very long lists", () => {
    expect(parseImportList(A).entries[0]?.label).toMatch(/^0xd8da/);
    const many = Array.from({ length: MAX_IMPORT + 20 }, (_, i) => `0x${(i + 1).toString(16).padStart(40, "0")}`).join("\n");
    const result = parseImportList(many);
    expect(result.entries).toHaveLength(MAX_IMPORT);
    expect(result.skipped).toBe(20);
  });

  it("strips a byte-order mark and Windows line endings", () => {
    expect(parseImportList(`\uFEFFlabel,address\r\nA,${A}\r\n`).entries).toHaveLength(1);
  });

  it("ships example wallets that are valid addresses", () => {
    for (const w of EXAMPLE_WALLETS) expect(detectAddressKind(w.address)).toBe("evm");
  });
});

describe("auto-lock", () => {
  const base = { hasPin: true, minutes: 5, lastActivity: 1_000_000, now: 1_000_000 };
  it("locks only after the chosen idle time and only with a PIN", () => {
    expect(shouldAutoLock({ ...base, now: base.lastActivity + 4 * 60_000 })).toBe(false);
    expect(shouldAutoLock({ ...base, now: base.lastActivity + 5 * 60_000 })).toBe(true);
    expect(shouldAutoLock({ ...base, hasPin: false, now: base.lastActivity + 60 * 60_000 })).toBe(false);
    expect(shouldAutoLock({ ...base, minutes: 0, now: base.lastActivity + 60 * 60_000 })).toBe(false);
    expect(shouldAutoLock({ ...base, minutes: undefined, now: base.lastActivity + 60 * 60_000 })).toBe(false);
  });
});

describe("links and backups", () => {
  it("only opens normal web addresses outside the app", () => {
    expect(isWebUrl("https://etherscan.io/address/0x1")).toBe(true);
    expect(isWebUrl("http://example.com")).toBe(true);
    expect(isWebUrl("file:///C:/Windows/System32/cmd.exe")).toBe(false);
    expect(isWebUrl("javascript:alert(1)")).toBe(false);
    expect(isWebUrl("ms-settings:")).toBe(false);
    expect(isWebUrl("/watchlist")).toBe(false);
    expect(isWebUrl("")).toBe(false);
  });

  it("recognises only its own backup files", () => {
    expect(isBackupApp("loupe")).toBe(true);
    expect(isBackupApp("something-else")).toBe(false);
    expect(isBackupApp(undefined)).toBe(false);
  });
});

describe("translations", () => {
  const dir = path.resolve(import.meta.dirname, "../src/locales");
  const flatten = (obj: Record<string, unknown>, prefix = ""): string[] =>
    Object.entries(obj).flatMap(([k, v]) => (typeof v === "object" && v !== null ? flatten(v as Record<string, unknown>, `${prefix}${k}.`) : [`${prefix}${k}`]));
  const load = (code: string) => JSON.parse(fs.readFileSync(path.join(dir, `${code}.json`), "utf8")) as Record<string, unknown>;
  const codes = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => f.replace(".json", ""));
  const english = flatten(load("en")).sort();

  it("has the same texts in every language", () => {
    expect(codes.length).toBeGreaterThanOrEqual(10);
    for (const code of codes) expect(flatten(load(code)).sort(), code).toEqual(english);
  });

  it("keeps {{placeholders}} intact in every language", () => {
    const get = (obj: Record<string, unknown>, key: string) => key.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], obj) as string;
    const en = load("en");
    for (const code of codes) {
      const lang = load(code);
      for (const key of english) {
        const want = (get(en, key).match(/{{\w+}}/g) ?? []).sort();
        const have = (get(lang, key).match(/{{\w+}}/g) ?? []).sort();
        expect(have, `${code}:${key}`).toEqual(want);
      }
    }
  });

  it("never mentions the old product name anywhere people can read it", () => {
    const oldName = new RegExp(["zi", "mo"].join(""), "i");
    for (const code of codes) expect(fs.readFileSync(path.join(dir, `${code}.json`), "utf8"), code).not.toMatch(oldName);
  });
});

describe("answers the Loupe server builds from a second data source", () => {
  it("the app reads them exactly like Blockscout answers", () => {
    const coin = parseAddressInfo({ coin_balance: "1000000000000000000", exchange_rate: "3000.5" });
    expect(coin).toEqual({ nativeAmount: 1, nativePriceUsd: 3000.5 });
    expect(parseAddressInfo({ coin_balance: "0", exchange_rate: null })).toEqual({ nativeAmount: 0, nativePriceUsd: null });
    const { tokens, nextPage } = parseTokenBalances({
      items: [
        { token: { address_hash: "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", decimals: "6", name: "USD Coin", symbol: "USDC", exchange_rate: "1.0", type: "ERC-20" }, value: "100000000" },
        { token: { address_hash: "0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb", decimals: "18", name: null, symbol: null, exchange_rate: null, type: "ERC-20" }, value: "1000" },
      ],
      next_page_params: null,
    });
    expect(nextPage).toBeNull();
    expect(tokens[0]).toMatchObject({ symbol: "USDC", amount: 100, priceUsd: 1 });
    expect(tokens[1]).toMatchObject({ symbol: "???", priceUsd: null });
  });
});
