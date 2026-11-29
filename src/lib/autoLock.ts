import { useEffect } from "react";

export const AUTO_LOCK_CHOICES = [0, 1, 5, 15, 30] as const;

/** Fired by the lock button in the top bar. */
export const LOCK_NOW_EVENT = "loupe:lock-now";

/** True when the app should ask for the PIN again because nobody used it for long enough. */
export function shouldAutoLock(input: { hasPin: boolean; minutes: number | undefined; lastActivity: number; now: number }): boolean {
  const minutes = input.minutes ?? 0;
  if (!input.hasPin || !(minutes > 0)) return false;
  return input.now - input.lastActivity >= minutes * 60_000;
}

/**
 * Watches for inactivity while the app is unlocked. Any click, key press or mouse move counts as activity,
 * but if the idle time was already long enough (for example the computer slept), the app locks instead.
 */
export function useAutoLock(active: boolean, hasPin: boolean, minutes: number | undefined, onLock: () => void) {
  useEffect(() => {
    if (!active || !hasPin || !(minutes && minutes > 0)) return;
    let last = Date.now();
    const check = () => {
      if (shouldAutoLock({ hasPin, minutes, lastActivity: last, now: Date.now() })) {
        onLock();
        return true;
      }
      return false;
    };
    const onActivity = () => {
      if (!check()) last = Date.now();
    };
    const events = ["mousemove", "mousedown", "keydown", "wheel", "touchstart", "focus"] as const;
    for (const name of events) window.addEventListener(name, onActivity, { passive: true });
    document.addEventListener("visibilitychange", onActivity);
    const timer = setInterval(check, 10_000);
    return () => {
      for (const name of events) window.removeEventListener(name, onActivity);
      document.removeEventListener("visibilitychange", onActivity);
      clearInterval(timer);
    };
  }, [active, hasPin, minutes, onLock]);
}
