import { asCollection } from "@/lib/eco-model";
import { publicEntries } from "@/lib/eco-store";

export async function GET(_request: Request, { params }: RouteContext<"/api/v1/[collection]">) {
  const kind = asCollection((await params).collection);
  if (!kind || kind === "applications") return Response.json({ error: "Раздел недоступен." }, { status: 404 });
  return Response.json({ items: publicEntries(kind) }, { headers: { "Cache-Control": "no-store" } });
}

