import { fetch as tauriFetch } from "@tauri-apps/plugin-http";

/**
 * All internet requests go through here.
 * - In the installed desktop app they are sent by the native (Rust) side,
 *   which is not blocked by browser "CORS" rules and works with any API.
 * - In a plain browser (preview/testing only) the normal fetch is used.
 */
const inTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

export interface RequestOptions {
  headers?: Record<string, string>;
  timeoutMs?: number;
  /** Minimum pause between two calls to the same website (be polite to free services). */
  minGapMs?: number;
}

const lastCall = new Map<string, number>();
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function throttle(url: string, gapMs: number): Promise<void> {
  if (gapMs <= 0) return;
  const host = new URL(url).host;
  const wait = (lastCall.get(host) ?? 0) + gapMs - Date.now();
  // Reserve our slot first so parallel callers queue up instead of bunching together.
  lastCall.set(host, Math.max(Date.now(), (lastCall.get(host) ?? 0) + gapMs));
  if (wait > 0) await sleep(wait);
}

async function send(url: string, init: RequestInit, opts: RequestOptions): Promise<unknown> {
  await throttle(url, opts.minGapMs ?? 250);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 20000);
  try {
    const doFetch = inTauri ? tauriFetch : fetch;
    const response = await doFetch(url, { ...init, signal: controller.signal });
    if (!response.ok) throw new HttpError(response.status, `HTTP ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

/** Calls the same address again once if the service says "slow down" or has a hiccup. */
async function withRetry(run: () => Promise<unknown>): Promise<unknown> {
  try {
    return await run();
  } catch (error) {
    const retryable = error instanceof HttpError && (error.status === 429 || error.status >= 500);
    if (!retryable) throw error;
    await sleep(1500);
    return run();
  }
}

export async function getJson<T>(url: string, opts: RequestOptions = {}): Promise<T> {
  return (await withRetry(() =>
    send(url, { method: "GET", headers: { Accept: "application/json", ...opts.headers } }, opts),
  )) as T;
}

export async function postJson<T>(url: string, body: unknown, opts: RequestOptions = {}): Promise<T> {
  return (await withRetry(() =>
    send(
      url,
      {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json", ...opts.headers },
        body: JSON.stringify(body),
      },
      opts,
    ),
  )) as T;
}
