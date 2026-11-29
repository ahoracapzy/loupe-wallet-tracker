import { useSyncExternalStore } from "react";
import { getVersion } from "@tauri-apps/api/app";
import { check, type Update } from "@tauri-apps/plugin-updater";
import { relaunch } from "@tauri-apps/plugin-process";

/**
 * Self-update. Everything about updating lives here so the screens stay simple.
 * The app asks OUR update server (address in src-tauri/tauri.conf.json) whether a
 * newer version exists. Downloads are checked against the public key in the same
 * file, so a file that was not signed by us is refused.
 */

const inTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export type UpdateState =
  | { status: "idle" }
  | { status: "unavailable" } // normal browser preview: no updater there
  | { status: "checking" }
  | { status: "upToDate" }
  | { status: "available"; version: string; notes: string }
  | { status: "downloading"; version: string; percent: number | null }
  | { status: "installing"; version: string }
  | { status: "error" };

let state: UpdateState = inTauri ? { status: "idle" } : { status: "unavailable" };
let pending: Update | null = null;
const listeners = new Set<() => void>();

function setState(next: UpdateState) {
  state = next;
  listeners.forEach((l) => l());
}

// Development only (used to take documentation screenshots): pretend a new version was found.
if (import.meta.env.DEV) {
  (window as unknown as { __loupeShowUpdate?: (version: string) => void }).__loupeShowUpdate = (version) =>
    setState({ status: "available", version, notes: "" });
}

export function useUpdateState(): UpdateState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
  );
}

export async function appVersion(): Promise<string> {
  if (!inTauri) return "dev";
  try {
    return await getVersion();
  } catch {
    return "?";
  }
}

/** `silent` = background check: never shows an error, only reports a real update. */
export async function checkForUpdates(silent = false): Promise<void> {
  if (!inTauri) return;
  if (state.status === "checking" || state.status === "downloading" || state.status === "installing") return;
  if (!silent) setState({ status: "checking" });
  try {
    const update = await check();
    if (update) {
      pending = update;
      setState({ status: "available", version: update.version, notes: update.body ?? "" });
    } else if (!silent) {
      setState({ status: "upToDate" });
    } else if (state.status !== "available") {
      setState({ status: "idle" });
    }
  } catch {
    if (!silent) setState({ status: "error" });
  }
}

export async function installUpdate(): Promise<void> {
  if (!pending || state.status !== "available") return;
  const version = state.version;
  let total = 0;
  let received = 0;
  setState({ status: "downloading", version, percent: null });
  try {
    await pending.downloadAndInstall((event) => {
      if (event.event === "Started") {
        total = event.data.contentLength ?? 0;
      } else if (event.event === "Progress") {
        received += event.data.chunkLength;
        setState({
          status: "downloading",
          version,
          percent: total > 0 ? Math.min(100, Math.round((received / total) * 100)) : null,
        });
      } else if (event.event === "Finished") {
        setState({ status: "installing", version });
      }
    });
    // On Windows the installer closes the app by itself; elsewhere we restart it.
    await relaunch();
  } catch {
    setState({ status: "error" });
  }
}

/** Start-up check (after a short delay) and then again every 12 hours. */
export function startAutoCheck(): () => void {
  if (!inTauri) return () => {};
  const first = setTimeout(() => void checkForUpdates(true), 4000);
  const repeat = setInterval(() => void checkForUpdates(true), 12 * 60 * 60 * 1000);
  return () => {
    clearTimeout(first);
    clearInterval(repeat);
  };
}
