import { detectAddressKind, normalizeAddress, shortAddress } from "@/lib/chains";
import { cleanText } from "@/lib/text";
import type { AddressKind } from "@/types";

export interface ImportEntry {
  label: string;
  address: string;
  kind: AddressKind;
}

export interface ImportParse {
  entries: ImportEntry[];
  /** Lines that could not be used: no valid address, or already followed / repeated. */
  skipped: number;
}

/** Most addresses added in one go (keeps the free data services happy). */
export const MAX_IMPORT = 100;

const HEADER_WORDS = new Set(["label", "name", "address", "wallet", "network", "networks", "note", "notes"]);
const isHeader = (parts: string[]) => parts.length > 0 && parts.every((part) => HEADER_WORDS.has(part.toLowerCase()));

const strip = (value: string) => value.trim().replace(/^["']+|["']+$/g, "").trim();

/**
 * Reads a pasted list or a CSV file. One address per line; an optional name can come before or after it,
 * separated by a comma, semicolon or tab ("Whale 1, 0x…"). A header line such as "label,address" is ignored.
 */
export function parseImportList(text: string, alreadyFollowed: ReadonlySet<string> = new Set()): ImportParse {
  const seen = new Set(alreadyFollowed);
  const entries: ImportEntry[] = [];
  let skipped = 0;

  for (const rawLine of text.replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const parts = line.split(/[,;\t]+/).map(strip).filter(Boolean);
    // Without separators an address and a name may only be split by spaces.
    const pieces = parts.length > 1 ? parts : strip(line).split(/\s+/);

    const found = pieces.find((piece) => detectAddressKind(piece) !== null);
    if (!found) {
      if (!isHeader(parts)) skipped += 1; // a header line such as "label,address" is not an error
      continue;
    }
    const kind = detectAddressKind(found)!;
    const address = normalizeAddress(found, kind);
    if (seen.has(address) || entries.length >= MAX_IMPORT) {
      skipped += 1;
      continue;
    }
    seen.add(address);
    const label = cleanText(pieces.filter((piece) => piece !== found).join(" "), 60);
    entries.push({ label: label || shortAddress(address), address, kind });
  }
  return { entries, skipped };
}
