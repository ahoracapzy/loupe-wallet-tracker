/** The name shown in the window, notifications and the tray. One place, so a rename is easy. */
export const APP_NAME = "Loupe";

/**
 * The Loupe server (the same one that hands out app updates). It reads blockchain data for the app
 * with the project's own keys, so people never need to get API keys themselves.
 * The address is baked into every installed app, so keep this domain for good.
 */
export const LOUPE_API = "https://updates.nettfreedaily.xyz/api";
