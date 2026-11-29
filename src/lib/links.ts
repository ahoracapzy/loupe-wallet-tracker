import { openUrl } from "@tauri-apps/plugin-opener";

const inTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

/** Only normal web addresses are ever opened outside the app. */
export function isWebUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

/** Opens a web address in the person's normal browser (inside the installed app) or a new tab (browser preview). */
export async function openExternal(url: string): Promise<void> {
  if (!isWebUrl(url)) return;
  try {
    if (inTauri) await openUrl(url);
    else window.open(url, "_blank", "noopener,noreferrer");
  } catch {
    /* nothing useful to do if the system has no browser */
  }
}

/**
 * The installed app's window silently ignores links that want a new window (target="_blank"),
 * so every click on an outside link is caught here and sent to the real browser instead.
 */
export function installExternalLinkHandler(): () => void {
  if (!inTauri) return () => {};
  const onClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0) return;
    const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
    if (!link) return;
    const href = link.getAttribute("href") ?? "";
    if (!isWebUrl(href)) return;
    event.preventDefault();
    void openExternal(href);
  };
  document.addEventListener("click", onClick);
  return () => document.removeEventListener("click", onClick);
}
