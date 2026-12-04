import { currentUser } from "@/lib/eco-access";
import { database } from "@/lib/eco-store";

export async function GET(_request: Request, { params }: RouteContext<"/api/avatars/[id]">) {
  const { id } = await params;
  if (!/^[\da-f-]{36}$/.test(id)) return new Response(null, { status: 404 });
  const result = database().prepare(`SELECT a.mime,a.data,u.unit,u.profile_public AS visible FROM avatars a
    JOIN users u ON u.id=a.user WHERE a.user=? AND u.disabled=0`).get(id);
  if (!result || (!(result.visible && result.unit) && (await currentUser())?.id !== id)) return new Response(null, { status: 404 });
  return new Response(Buffer.from(result.data as Uint8Array), { headers: {
    "Content-Type": String(result.mime), "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store",
  } });
}
