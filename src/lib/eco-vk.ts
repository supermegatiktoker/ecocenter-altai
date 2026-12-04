import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { database, passwordHash, registrationUnit, transaction, type User } from "./eco-store";
import { isStaff } from "./eco-model";

export const vkCookie = "eco-vk-flow";
const callbackPath = "/api/auth/vk/callback";
const issuer = "https://id.vk.ru";
export type VkFlow = { state: string; verifier: string; user: string | null; unit: string | null };
type VkConfig = { app: string; callback: string };

export function vkConfig(): VkConfig | undefined {
  const app = process.env.VK_ID_CLIENT_ID ?? "";
  const configured = process.env.VK_ID_REDIRECT_URI ?? "";
  if (!/^\d+$/.test(app)) return;
  try {
    const url = new URL(configured);
    const local = url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname);
    if ((url.protocol === "https:" || local) && url.pathname === callbackPath && !url.search && !url.hash && !url.username && !url.password) {
      return { app, callback: url.href };
    }
  } catch { /* Missing or invalid redirect URI. */ }
}

export function startVk(config: VkConfig, user: string | null, unit: string | null) {
  const flow: VkFlow = { state: randomBytes(32).toString("base64url"), verifier: randomBytes(48).toString("base64url"), user, unit };
  const query = new URLSearchParams({
    response_type: "code", client_id: config.app, redirect_uri: config.callback,
    code_challenge_method: "S256", code_challenge: createHash("sha256").update(flow.verifier).digest("base64url"),
    scope: "email", state: flow.state,
  });
  const response = NextResponse.redirect(issuer + "/authorize?" + query, 303);
  response.cookies.set(vkCookie, Buffer.from(JSON.stringify(flow)).toString("base64url"), {
    httpOnly: true, secure: new URL(config.callback).protocol === "https:", sameSite: "lax", path: callbackPath, maxAge: 600,
  });
  return response;
}

export function readVkFlow(cookie: string | undefined, state: string | null): VkFlow | undefined {
  if (!cookie || !state || !/^[\w-]{43}$/.test(state)) return;
  try {
    const flow = JSON.parse(Buffer.from(cookie, "base64url").toString("utf8")) as VkFlow;
    if (!/^[\w-]{43}$/.test(flow.state) || !/^[\w-]{64}$/.test(flow.verifier) ||
        (flow.user !== null && !/^[a-f0-9-]{36}$/.test(flow.user)) ||
        (flow.unit != null && !/^[a-f0-9-]{36}$/.test(flow.unit))) return;
    if (timingSafeEqual(Buffer.from(state), Buffer.from(flow.state))) return flow;
  } catch { /* Invalid state cookie. */ }
}

function avatarUrl(value: unknown) {
  if (typeof value !== "string" || value.length > 2000) return null;
  try {
    const url = new URL(value);
    const domains = ["userapi.com", "vk.com", "vk.ru", "vkuserphoto.ru", "vkcdn.ru", "vk-cdn.net", "vkid.ru"];
    return url.protocol === "https:" && !url.username && !url.password &&
      domains.some((domain) => url.hostname === domain || url.hostname.endsWith("." + domain)) ? url.href : null;
  } catch { return null; }
}

async function vkRequest(path: string, values: Record<string, string>, fields: Record<string, string>) {
  const query = new URLSearchParams(values);
  const response = await fetch(issuer + path + "?" + query, {
    method: "POST", body: new URLSearchParams(fields), signal: AbortSignal.timeout(8000), cache: "no-store", redirect: "error",
  });
  if (!response.ok) throw new Error("VK ID отклонил запрос.");
  const result = await response.json();
  if (result.error) throw new Error("VK ID отклонил запрос.");
  return result;
}

export async function exchangeVk(config: VkConfig, flow: VkFlow, code: string, deviceId: string) {
  const token = await vkRequest("/oauth2/auth", {
    grant_type: "authorization_code", client_id: config.app, redirect_uri: config.callback,
    device_id: deviceId, state: flow.state, code_verifier: flow.verifier,
  }, { code });
  if (token.state !== flow.state || typeof token.access_token !== "string") throw new Error("Ответ VK ID не подтверждён.");
  const result = await vkRequest("/oauth2/user_info", { client_id: config.app }, { access_token: token.access_token });
  const data = result.user;
  const id = String(data?.user_id ?? "");
  if (!/^\d{1,24}$/.test(id) || (token.user_id && String(token.user_id) !== id)) throw new Error("Профиль VK ID не подтверждён.");
  const name = (value: unknown) => typeof value === "string" ? value.trim().slice(0, 80) : "";
  const email = typeof data.email === "string" ? data.email.trim().toLowerCase().slice(0,254) : "";
  return { id, given: name(data.first_name), family: name(data.last_name), email, avatar: avatarUrl(data.avatar) };
}

export function connectVk(profile: Awaited<ReturnType<typeof exchangeVk>>, signedIn: User | undefined, requestedUnit: string | null) {
  return transaction(() => {
    const db = database();
    const linked = db.prepare("SELECT id,email,role,unit,disabled FROM users WHERE vk_id=?").get(profile.id) as (User & { disabled: number }) | undefined;
    if (signedIn) {
      if (isStaff(signedIn.role) || (linked && linked.id !== signedIn.id)) return { error: "linked" } as const;
      const changed = db.prepare(`UPDATE users SET vk_id=?,vk_avatar=?,
          given_name=CASE WHEN given_name='' THEN ? ELSE given_name END,
          family_name=CASE WHEN family_name='' THEN ? ELSE family_name END
        WHERE id=? AND disabled=0 AND role IN ('leader','participant') AND (vk_id IS NULL OR vk_id=?)`)
        .run(profile.id,profile.avatar,profile.given,profile.family,signedIn.id,profile.id);
      if (!changed.changes) return { error: "linked" } as const;
      return { user: signedIn } as const;
    }
    if (linked) {
      if (linked.disabled || isStaff(linked.role)) return { error: "denied" } as const;
      db.prepare("UPDATE users SET vk_avatar=? WHERE id=?").run(profile.avatar,linked.id);
      return { user: linked } as const;
    }
    if (!requestedUnit || !registrationUnit(requestedUnit)) return { error: "unit" } as const;
    const email = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(profile.email) && !profile.email.endsWith(".invalid")
      ? profile.email : `vk-${profile.id}@accounts.invalid`;
    if (db.prepare("SELECT 1 FROM users WHERE email=?").get(email)) return { error: "email" } as const;
    const user: User = { id: randomUUID(), email, role: "participant", unit: null };
    db.prepare(`INSERT INTO users (id,email,password,role,given_name,family_name,vk_id,vk_avatar,requested_unit)
      VALUES (?,?,?,'participant',?,?,?,?,?)`).run(user.id,email,passwordHash(randomBytes(32).toString("hex")),
      profile.given,profile.family,profile.id,profile.avatar,requestedUnit);
    return { user } as const;
  });
}
