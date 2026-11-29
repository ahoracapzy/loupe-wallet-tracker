import { CHAINS } from "@/lib/chains";
import { cleanText } from "@/lib/text";
import type { ChainId } from "@/types";
import { getJson } from "./http";

/**
 * Token approvals: apps (contracts) a wallet has allowed to move its tokens.
 * Source: GoPlus "Approval Security API v2" (https://docs.gopluslabs.io). Read-only: this app can only
 * show approvals, never remove them (removing needs the wallet's own keys, which this app never has).
 */
export const GOPLUS_V2 = "https://api.gopluslabs.io/api/v2";

export type ApprovalLevel = "danger" | "caution" | "ok";
export type ApprovalReasonCode = "maliciousSpender" | "maliciousToken" | "walletSpender" | "unlimitedUntrusted" | "notOpenSource";

export interface Approval {
  chain: ChainId;
  tokenAddress: string;
  tokenSymbol: string;
  tokenName: string;
  spender: string;
  /** Contract name or the app that uses it, when GoPlus knows it. */
  spenderName: string | null;
  unlimited: boolean;
  /** When the approval was last changed (milliseconds since 1970), if known. */
  approvedAt: number | null;
  level: ApprovalLevel;
  reasons: ApprovalReasonCode[];
}

export class ApprovalsApiError extends Error {
  constructor(message = "approvalsFailed") {
    super(message);
    this.name = "ApprovalsApiError";
  }
}

type Raw = Record<string, unknown>;
const isObject = (value: unknown): value is Raw => typeof value === "object" && value !== null && !Array.isArray(value);
const flag = (value: unknown) => String(value ?? "") === "1";
const textOf = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/** "Unlimited", or an amount so large nobody could mean it (about 1e28 units and above). */
export function isUnlimitedAmount(value: unknown): boolean {
  const text = String(value ?? "").trim();
  if (!text) return false;
  if (/^unlimited$/i.test(text)) return true;
  if (/^\d+$/.test(text)) return text.replace(/^0+/, "").length >= 29;
  const n = Number(text);
  return Number.isFinite(n) && n >= 1e28;
}

/** GoPlus gives times in seconds; accept milliseconds too. */
function toMillis(value: unknown): number | null {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n < 1e12 ? n * 1000 : n;
}

export function assessApproval(input: { unlimited: boolean; info: Raw | null; tokenMalicious: boolean }): { level: ApprovalLevel; reasons: ApprovalReasonCode[] } {
  const { unlimited, info, tokenMalicious } = input;
  const reasons: ApprovalReasonCode[] = [];
  const trusted = info !== null && flag(info.trust_list);
  const behaviors = info && Array.isArray(info.malicious_behavior) ? info.malicious_behavior : [];

  if (info && (flag(info.doubt_list) || behaviors.length > 0)) reasons.push("maliciousSpender");
  if (tokenMalicious) reasons.push("maliciousToken");
  if (info && String(info.is_contract ?? "") === "0") reasons.push("walletSpender");
  if (!trusted && unlimited) reasons.push("unlimitedUntrusted");
  if (info && !trusted && String(info.is_open_source ?? "") === "0") reasons.push("notOpenSource");

  const danger = reasons.includes("maliciousSpender") || reasons.includes("maliciousToken") || (reasons.includes("walletSpender") && unlimited);
  return { level: danger ? "danger" : reasons.length > 0 ? "caution" : "ok", reasons };
}

const RANK: Record<ApprovalLevel, number> = { danger: 0, caution: 1, ok: 2 };

/** Turns the GoPlus answer into a sorted list (risky first, then newest). */
export function parseApprovals(chain: ChainId, json: unknown): Approval[] {
  const body = (isObject(json) ? json : {}) as Raw;
  if (body.code !== undefined && Number(body.code) !== 1) throw new ApprovalsApiError();
  const tokens = Array.isArray(body.result) ? body.result : [];
  const out: Approval[] = [];

  for (const token of tokens) {
    if (!isObject(token)) continue;
    const tokenAddress = textOf(token.token_address).toLowerCase();
    if (!tokenAddress) continue;
    const tokenMalicious = flag(token.malicious_address);
    // The list of approved contracts sits under "approved_list"; a flat entry is accepted too.
    const entries: Raw[] = Array.isArray(token.approved_list)
      ? token.approved_list.filter(isObject)
      : token.approved_contract
        ? [token]
        : [];
    for (const entry of entries) {
      const spender = textOf(entry.approved_contract).toLowerCase();
      if (!spender) continue;
      const amount = entry.approved_amount;
      // An allowance of exactly zero means it was already removed.
      if (/^0+(\.0+)?$/.test(String(amount ?? "").trim())) continue;
      const info = isObject(entry.address_info) ? entry.address_info : null;
      const unlimited = isUnlimitedAmount(amount);
      const { level, reasons } = assessApproval({ unlimited, info, tokenMalicious });
      out.push({
        chain,
        tokenAddress,
        tokenSymbol: cleanText(textOf(token.token_symbol), 16) || "???",
        tokenName: cleanText(textOf(token.token_name), 40),
        spender,
        spenderName: cleanText(textOf(info?.tag) || textOf(info?.contract_name), 40) || null,
        unlimited,
        approvedAt: toMillis(entry.approved_time ?? entry.initial_approval_time),
        level,
        reasons,
      });
    }
  }
  return out.sort((a, b) => RANK[a.level] - RANK[b.level] || (b.approvedAt ?? 0) - (a.approvedAt ?? 0));
}

type Getter = <T>(url: string, opts?: { minGapMs?: number; timeoutMs?: number }) => Promise<T>;

export async function fetchApprovals(chain: ChainId, owner: string, get: Getter = getJson): Promise<Approval[]> {
  const evmId = CHAINS[chain].evmId;
  if (!evmId) throw new ApprovalsApiError("unsupportedNetwork");
  const json = await get<unknown>(`${GOPLUS_V2}/token_approval_security/${evmId}?addresses=${encodeURIComponent(owner)}`, {
    minGapMs: 2500,
    timeoutMs: 30000,
  });
  return parseApprovals(chain, json);
}

/** The place where the wallet's owner can remove approvals (this app never can). */
export function revokeUrl(chain: ChainId, owner: string): string {
  const id = CHAINS[chain].evmId;
  return `https://revoke.cash/address/${owner}${id ? `?chainId=${id}` : ""}`;
}
