import { gigDay } from "@/catalogue/gigs";
import { previewEnabled } from "@/preview/session";
import { updatePreview } from "@/preview/store";

export async function POST(request: Request) {
  if (!previewEnabled()) return new Response(null, { status: 404 });
  if (request.headers.get("sec-fetch-site") !== "same-origin") return new Response(null, { status: 403 });
  const slug = new URL(request.url).searchParams.get("band") ?? "";
  const token = request.headers.get("x-bandlords-tab") ?? "";
  if (!/^[a-z0-9-]{1,120}$/.test(slug) || !/^[0-9a-f-]{36}$/.test(token)) {
    return new Response(null, { status: 400 });
  }
  const day = gigDay(new Date());

  updatePreview((state) => {
    if (state.bands.some((band) => band.slug === slug)) {
      const metrics = state.metrics ??= {};
      const band = metrics[slug] ??= { views: 0 };
      if (band.day !== day) {
        band.day = day;
        band.seen = [];
      }
      const seen = band.seen ??= [];
      if (!seen.includes(token)) {
        seen.push(token);
        band.views++;
      }
    }
  });
  return new Response(null, { status: 204 });
}
