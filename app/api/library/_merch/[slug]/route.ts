import { getMerchItem } from "@/catalogue/client";
import { isLibrarySlug } from "@/catalogue/browse";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isLibrarySlug(slug)) return Response.json({ error: "invalid_slug" }, { status: 400 });
  const entry = await getMerchItem(slug);
  if (!entry) return Response.json({ error: "not_found" }, { status: 404 });
  const { title, band, pricePaise, availability, externalUrl } = entry.record;
  return Response.json({ title, band, pricePaise, availability, destination: externalUrl ? "Band merch site" : "Coming Soon" },
    { headers: { "Cache-Control": "no-store" } });
}
