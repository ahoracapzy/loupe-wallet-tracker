/**
 * Token names and symbols come from the blockchain, where anyone can write anything.
 * Before showing them (or putting them in a notification or a CSV) strip invisible and
 * direction-changing characters, squash odd letter styles and cut the length.
 */
const HIDDEN = /[\u0000-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\uFFF9-\uFFFB]/g;

export function cleanText(input: string | null | undefined, max = 32): string {
  const cleaned = String(input ?? "")
    .normalize("NFKC")
    .replace(HIDDEN, "")
    .replace(/\s+/g, " ")
    .trim();
  const letters = Array.from(cleaned);
  return letters.length > max ? `${letters.slice(0, max).join("")}…` : cleaned;
}
