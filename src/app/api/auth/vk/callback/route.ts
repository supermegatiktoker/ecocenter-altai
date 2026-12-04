import { NextResponse, type NextRequest } from "next/server";
import { currentUser, sessionCookie, sessionOptions } from "@/lib/eco-access";
import { closeSession, sessionFor } from "@/lib/eco-store";
import { connectVk, exchangeVk, readVkFlow, vkConfig, vkCookie } from "@/lib/eco-vk";

export async function GET(request: NextRequest) {
  const config = vkConfig();
  const params = request.nextUrl.searchParams;
  const flow = readVkFlow(request.cookies.get(vkCookie)?.value, params.get("state"));
  const finish = (path: string) => {
    const response = NextResponse.redirect(new URL(path, config?.callback ?? request.url), 303);
    response.cookies.set(vkCookie, "", { path: "/api/auth/vk/callback", maxAge: 0 });
    return response;
  };
  if (!config) return finish("/login?vk=disabled");
  const code = params.get("code"), device = params.get("device_id");
  const home = flow?.user ? "/account" : flow?.unit ? "/register" : "/login";
  if (!flow || !code || !device || code.length > 2048 || device.length > 512 || params.has("error")) return finish(home + "?vk=failed");
  const user = await currentUser();
  if ((flow.user && user?.id !== flow.user) || (!flow.user && user)) return finish(home + "?vk=denied");
  try {
    const profile = await exchangeVk(config, flow, code, device);
    const outcome = connectVk(profile, user, flow.unit ?? null);
    if (outcome.error === "unit") return finish("/register?vk=unit");
    if (!outcome.user) return finish(home + "?vk=" + outcome.error);
    const response = finish("/account" + (flow.user ? "?vk=connected" : ""));
    closeSession(request.cookies.get(sessionCookie)?.value);
    response.cookies.set(sessionCookie, sessionFor(outcome.user), sessionOptions);
    return response;
  } catch {
    return finish(home + "?vk=failed");
  }
}
