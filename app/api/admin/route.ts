import { NextRequest, NextResponse } from "next/server";
import { allowLogin, membership, provider, signIn } from "@/curator/auth";
import { cookie, database, origin, secure } from "@/curator/config";
import { field, readForm } from "@/curator/input";
import { decide, Forbidden } from "@/curator/service";

const denied = () => new Response("Access denied", { status: 403 });

export async function POST(request: NextRequest) {
  if (!origin || request.headers.get("origin") !== origin || !database) return denied();
  try {
    const auth = provider();
    if (!auth) return denied();
    const form = await readForm(request, origin);
    const action = field(form, "action");
    const token = request.cookies.get(cookie)?.value ?? "";
    const response = NextResponse.redirect(new URL("/admin", origin), 303);
    const options = { httpOnly: true, secure, sameSite: "strict" as const, path: "/" };
    if (action === "login") {
      const password = form.get("password");
      if (!password || password.length > 1024) return denied();
      if (!await allowLogin(database)) return new Response("Try again in one minute.", { status: 429 });
      const access = await signIn(auth, membership(database), field(form, "email", 254), password);
      if (!access) return denied();
      response.cookies.set(cookie, access, { ...options, maxAge: 900 });
    } else if (action === "logout") {
      const result = token && await auth.admin.signOut(token, "local").catch(() => null);
      if (!result || result.error) response.headers.set("Location", new URL("/admin?logout=failed", origin).href);
      response.cookies.set(cookie, "", { ...options, maxAge: 0 });
    } else {
      await decide(database, auth, token, form);
    }
    return response;
  } catch (error) {
    if (error instanceof Forbidden) return denied();
    return new Response("Request failed. Check the fields and reload the review.", { status: 400 });
  }
}
