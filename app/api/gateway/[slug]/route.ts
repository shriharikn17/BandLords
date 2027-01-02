import { gatewaySource } from "@/catalogue/metadata";
import { getBand } from "@/catalogue/client";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const query = new URL(request.url).searchParams;
  const gateway = (await getBand(slug))?.record.gateway;
  const headers = { "Cache-Control": "no-store" };
  if (!gateway || gateway.revision !== query.get("revision") || !gatewaySource(gateway.url)) {
    return new Response("This review is no longer available. Return to Explore for current tracks.", { status: 404, headers });
  }
  if (query.get("open") === "1") {
    return new Response(null, { status: 307, headers: { ...headers, Location: gateway.url } });
  }
  return Response.json(gateway, { headers });
}
