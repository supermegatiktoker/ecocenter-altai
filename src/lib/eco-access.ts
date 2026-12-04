import { cookies } from "next/headers";
import { connection } from "next/server";
import type { Collection, Role } from "./eco-model";
import { userFor, type Stored, type User } from "./eco-store";

export const sessionCookie = "eco-session";
export const sessionOptions = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", maxAge: 8 * 60 * 60 };

export async function currentUser() {
  await connection();
  return userFor((await cookies()).get(sessionCookie)?.value);
}

export function canReview(role: Role, kind: Collection) {
  return role === "admin" || (role === "smm" && kind === "news");
}

export function canWrite(user: User, kind: Collection, entry?: Stored) {
  if (kind === "applications") return false;
  if (canReview(user.role, kind)) return true;
  if (!user.unit || user.role !== "leader") return false;
  if (kind === "units") return entry?.id === user.unit;
  return ["events", "results"].includes(kind) && (!entry || entry.owner === user.unit);
}

