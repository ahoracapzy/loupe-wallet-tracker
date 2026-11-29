import { getSettings, updateSettings } from "@/lib/db";

/**
 * App-lock PIN. Only a salted hash (PBKDF2-SHA256) is stored — never
 * the PIN itself. This keeps casual snooping out; it is not a replacement
 * for disk encryption.
 */
const ITERATIONS = 150_000;

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function hashPin(pin: string, saltHex: string): Promise<string> {
  const salt = new Uint8Array(saltHex.match(/.{2}/g)!.map((h) => parseInt(h, 16)));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: ITERATIONS },
    key,
    256,
  );
  return toHex(bits);
}

export async function setPin(pin: string): Promise<void> {
  const saltHex = toHex(crypto.getRandomValues(new Uint8Array(16)).buffer);
  await updateSettings({ pinSalt: saltHex, pinHash: await hashPin(pin, saltHex) });
}

export async function verifyPin(pin: string): Promise<boolean> {
  const { pinHash, pinSalt } = await getSettings();
  if (!pinHash || !pinSalt) return true;
  return (await hashPin(pin, pinSalt)) === pinHash;
}

export async function clearPin(): Promise<void> {
  await updateSettings({ pinHash: undefined, pinSalt: undefined });
}
