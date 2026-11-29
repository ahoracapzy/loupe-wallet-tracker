import { detectAddressKind, normalizeAddress } from "@/lib/chains";
import { CHAINS } from "@/lib/chains";
import type { ChainId } from "@/types";
import { InvalidAddressError } from "./checker";
import { getJson } from "./http";

/**
 * "Is this address safe to send to?" Asks GoPlus's public database of reported scam addresses.
 * Docs: https://docs.gopluslabs.io (Malicious Address API). Not being listed never proves an address is safe.
 */
export const GOPLUS_V1 = "https://api.gopluslabs.io/api/v1";

/** Every kind of report GoPlus can attach to an address ("1" = reported). */
export const ADDRESS_FLAGS = [
  "phishing_activities",
  "stealing_attack",
  "honeypot_related_address",
  "blackmail_activities",
  "cybercrime",
  "money_laundering",
  "financial_crime",
  "darkweb_transactions",
  "sanctioned",
  "mixer",
  "blacklist_doubt",
  "fake_kyc",
  "malicious_mining_activities",
  "gas_abuse",
  "fake_standard_interface",
  "reinit",
] as const;

export type AddressFlag = (typeof ADDRESS_FLAGS)[number];

export interface AddressReport {
  chain: ChainId;
  address: string;
  flags: AddressFlag[];
  /** How many malicious contracts this address has created. */
  maliciousContracts: number;
  /** null when GoPlus does not say. */
  isContract: boolean | null;
}

export class AddressCheckError extends Error {
  constructor() {
    super("addressCheckFailed");
    this.name = "AddressCheckError";
  }
}

export function parseAddressSecurity(json: unknown): Pick<AddressReport, "flags" | "maliciousContracts" | "isContract"> {
  const body = (typeof json === "object" && json !== null ? json : {}) as { code?: unknown; result?: unknown };
  if (body.code !== undefined && Number(body.code) !== 1) throw new AddressCheckError();
  const result = (typeof body.result === "object" && body.result !== null && !Array.isArray(body.result) ? body.result : {}) as Record<string, unknown>;
  const flags = ADDRESS_FLAGS.filter((name) => String(result[name] ?? "") === "1");
  const created = Number(result.number_of_malicious_contracts_created);
  const contract = String(result.contract_address ?? "");
  return {
    flags,
    maliciousContracts: Number.isFinite(created) && created > 0 ? Math.floor(created) : 0,
    isContract: contract === "1" ? true : contract === "0" ? false : null,
  };
}

type Getter = <T>(url: string, opts?: { minGapMs?: number; timeoutMs?: number }) => Promise<T>;

export async function checkAddress(chain: ChainId, rawAddress: string, get: Getter = getJson): Promise<AddressReport> {
  if (detectAddressKind(rawAddress) !== "evm") throw new InvalidAddressError();
  const address = normalizeAddress(rawAddress, "evm");
  const evmId = CHAINS[chain].evmId;
  const query = evmId ? `?chain_id=${evmId}` : "";
  const json = await get<unknown>(`${GOPLUS_V1}/address_security/${address}${query}`, { minGapMs: 1500, timeoutMs: 20000 });
  return { chain, address, ...parseAddressSecurity(json) };
}

export const isFlagged = (report: Pick<AddressReport, "flags" | "maliciousContracts">): boolean =>
  report.flags.length > 0 || report.maliciousContracts > 0;
