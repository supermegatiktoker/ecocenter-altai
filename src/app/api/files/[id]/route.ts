import { currentUser, canReview } from "@/lib/eco-access";
import { database, record } from "@/lib/eco-store";
import type { RecordData } from "@/lib/eco-model";

export async function GET(_request: Request, { params }: RouteContext<"/api/files/[id]">) {
  const { id } = await params;
  if (!/^[\da-f-]{36}$/.test(id)) return new Response(null, { status: 404 });
  const file = database().prepare("SELECT record,mime FROM files WHERE id=?").get(id) as { record: string; mime: string } | undefined;
  const entry = file && record(file.record);
  if (!file || !entry) return new Response(null, { status: 404 });
  const live = entry.live ? JSON.parse(entry.live) as RecordData : undefined;
  if (![live?.image, live?.document, live?.cleanup?.participantsPhoto, live?.cleanup?.sitePhoto].includes(id)) {
    const user = await currentUser();
    if (!user || !(canReview(user.role, entry.kind) || (user.unit && (user.unit === entry.owner || user.unit === entry.id)))) return new Response(null, { status: 404 });
  }
  const row = database().prepare("SELECT data FROM files WHERE id=?").get(id);
  return new Response(Buffer.from(row?.data as Uint8Array), { headers: {
    "Content-Type": file.mime, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store",
    ...(file.mime === "application/pdf" ? { "Content-Disposition": 'attachment; filename="material.pdf"' } : {}),
  } });
}

