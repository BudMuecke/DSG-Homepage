/**
 * Settings of the members' area ("Meine DSG-Coins", "Mein Clan" on dsg-gaming.de).
 *
 * Null as long as one is missing: the area then answers 503 and the rest of the API,
 * which needs none of this, is unaffected.
 */
export interface MemberConfig {
  /** Origin of the website. The only page allowed to call these routes. */
  frontend: string;
  /** Public origin of this API; Steam sends people back to it. */
  self: string;
  auth: { url: string; key: string };
  whitelister: { url: string; key: string };
  sessionSecret: string;
  steamUrl: string;
}

const STEAM_OPENID = "https://steamcommunity.com/openid/login";

export function memberConfig(): MemberConfig | null {
  const e = process.env;
  const { API_PUBLIC_URL, AUTH_INTERNAL_URL, AUTH_SERVICE_KEY, WHITELISTER_API_URL, WHITELISTER_WEB_KEY } = e;
  const sessionSecret = e.MEMBER_SESSION_SECRET;
  if (!API_PUBLIC_URL || !AUTH_INTERNAL_URL || !AUTH_SERVICE_KEY || !WHITELISTER_API_URL || !WHITELISTER_WEB_KEY) return null;
  if (!sessionSecret || sessionSecret.length < 32) return null;

  return {
    frontend: e.CORS_ALLOWED_ORIGIN ?? "https://dsg-gaming.de",
    self: API_PUBLIC_URL,
    auth: { url: AUTH_INTERNAL_URL, key: AUTH_SERVICE_KEY },
    whitelister: { url: WHITELISTER_API_URL, key: WHITELISTER_WEB_KEY },
    sessionSecret,
    // Whoever answers here decides who somebody is on Steam, so only a dev server may change it.
    steamUrl: (e.NODE_ENV !== "production" && e.STEAM_OPENID_URL) || STEAM_OPENID,
  };
}
