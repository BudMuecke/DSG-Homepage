import type { MemberConfig } from "./config";

/** Steam's sign-in: OpenID 2.0, no app registration and no key needed. */

const NS = "http://specs.openid.net/auth/2.0";
const ANYONE = `${NS}/identifier_select`;
const CLAIMED_ID = /^https:\/\/steamcommunity\.com\/openid\/id\/(7656119\d{10})$/;
/** What Steam has to have signed for the answer to mean anything. */
const SIGNED = ["op_endpoint", "claimed_id", "identity", "return_to", "response_nonce"];

const returnTo = (config: MemberConfig, state: string) =>
  `${config.self}/api/mitglied/steam/callback?state=${encodeURIComponent(state)}`;

export function steamLoginUrl(config: MemberConfig, state: string): string {
  const params = new URLSearchParams({
    "openid.ns": NS,
    "openid.mode": "checkid_setup",
    "openid.return_to": returnTo(config, state),
    "openid.realm": config.self,
    "openid.identity": ANYONE,
    "openid.claimed_id": ANYONE,
  });
  return `${config.steamUrl}?${params}`;
}

/** The SteamID64 Steam vouches for, or null. Everything in `answer` came through the browser. */
export async function verifySteam(config: MemberConfig, answer: URLSearchParams, state: string): Promise<string | null> {
  const get = (name: string) => answer.get(`openid.${name}`) ?? "";
  const signed = get("signed").split(",");
  const steamId = CLAIMED_ID.exec(get("claimed_id"))?.[1];

  if (get("mode") !== "id_res" || !steamId || get("identity") !== get("claimed_id")) return null;
  if (get("op_endpoint") !== config.steamUrl || get("return_to") !== returnTo(config, state)) return null;
  if (!SIGNED.every((field) => signed.includes(field))) return null;

  // Steam itself says whether it signed this, and it says so only once per login.
  const check = new URLSearchParams();
  for (const [key, value] of answer) if (key.startsWith("openid.")) check.set(key, value);
  check.set("openid.mode", "check_authentication");
  const res = await fetch(config.steamUrl, {
    method: "POST",
    body: check,
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Steam answered ${res.status}`);
  return (await res.text()).split("\n").includes("is_valid:true") ? steamId : null;
}
