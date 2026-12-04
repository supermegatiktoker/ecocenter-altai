import { NextResponse, type NextRequest } from "next/server";
import { currentUser } from "@/lib/eco-access";
import { isStaff } from "@/lib/eco-model";
import { registrationUnit } from "@/lib/eco-store";
import { startVk, vkConfig } from "@/lib/eco-vk";

export async function GET(request: NextRequest) {
  const config = vkConfig();
  const link = request.nextUrl.searchParams.get("link") === "1";
  const unit = link ? null : request.nextUrl.searchParams.get("unit");
  if (!config) return NextResponse.redirect(new URL("/login?vk=disabled", request.url), 303);
  const user = await currentUser();
  if (!link && user) return NextResponse.redirect(new URL(isStaff(user.role) ? "/admin" : "/account", config.callback), 303);
  if (link && (!user || isStaff(user.role))) return NextResponse.redirect(new URL("/login?vk=denied", config.callback), 303);
  if (unit !== null && !registrationUnit(unit)) return NextResponse.redirect(new URL("/register?vk=unit", config.callback), 303);
  return startVk(config, link && user ? user.id : null, unit);
}
