import { getGig } from "@/catalogue/client";
import { gigActions, reviewedLink } from "@/catalogue/gigs";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const gig = (await getGig((await params).slug))?.record;
  const revision = new URL(request.url).searchParams.get("revision");
  const headers = { "Cache-Control": "no-store" };
  const location = gig && revision === gig.revision && gigActions(gig).tickets && reviewedLink(gig.ticketUrl);
  if (!location) return new Response("Tickets unavailable. Reopen the gig for the latest details.", { status: 404, headers });
  return new Response(null, { status: 307, headers: { ...headers, Location: location } });
}
