import { getGig } from "@/catalogue/client";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return Response.json({ error: "invalid_slug" }, { status: 400 });
  const entry = await getGig(slug);
  if (!entry) return Response.json({ error: "not_found" }, { status: 404 });
  const { startsAt, status, city, region } = entry.record;
  return Response.json({ startsAt, status, city, region }, { headers: { "Cache-Control": "no-store" } });
}
