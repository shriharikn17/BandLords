import { NextResponse } from "next/server";
import { database, origin } from "@/curator/config";
import { Invalid, readForm } from "@/curator/input";
import { submit } from "@/curator/service";

export async function POST(request: Request) {
  if (!origin || request.headers.get("origin") !== origin) return new Response(null, { status: 403 });
  if (!database) return new Response("Submissions are unavailable.", { status: 503 });
  try {
    const receipt = await submit(database, await readForm(request, origin));
    return NextResponse.redirect(new URL("/submit?receipt=" + receipt, origin), 303);
  } catch (error) {
    if (error instanceof Invalid) return new Response("Check the listing, source and details, or try again later.", { status: 400 });
    return new Response("Submissions are unavailable.", { status: 503 });
  }
}
