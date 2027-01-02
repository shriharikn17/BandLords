import assert from "node:assert/strict";
import type { TestContext } from "node:test";
import type { Pool } from "pg";
import { NextRequest } from "next/server";

export async function checkRoutes(t: TestContext, db: Pool, user: string, session: string, ordinary: string) {
  const origin = "https://archive.example";
  const { host, user: login, database } = db.options;
  assert.match(host!, /^\/tmp\/bandlords-pg-/);
  const settings = {
    DATABASE_URL: `postgresql://${login}@localhost/${database}?host=${encodeURIComponent(host!)}`,
    BANDLORDS_ORIGIN: origin, SUPABASE_URL: "https://auth.example", SUPABASE_PUBLISHABLE_KEY: "fixture"
  };
  for (const [key, value] of Object.entries(settings)) {
    const original = process.env[key];
    process.env[key] = value;
    t.after(() => { if (original === undefined) delete process.env[key]; else process.env[key] = original; });
  }
  const config = await import("../curator/config");
  t.after(() => config.database!.end());
  const admin = await import("../app/api/admin/route");
  const guest = await import("../app/api/submit/route");
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const token = (id: string) => [encode({ alg: "HS256" }), encode({
    sub: id, role: "authenticated", session_id: session, exp: Math.floor(Date.now()/1000)+600
  }), "fixture"].join(".");
  // Only the remote Auth service is simulated. Exercise the SDK, request and database boundaries.
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    const path = new URL(url);
    assert.equal(path.origin, settings.SUPABASE_URL);
    if (path.pathname.endsWith("/token")) {
      const id = JSON.parse(String(init.body)).email === "curator@example.org" ? user : ordinary;
      return Response.json({ user: { id }, access_token: token(id), refresh_token: "fixture", expires_in: 600 });
    }
    if (path.pathname.endsWith("/user")) {
      const bearer = new Headers(init.headers).get("authorization");
      for (const id of [user, ordinary]) if (bearer === "Bearer " + token(id)) return Response.json({ id });
      return Response.json({ message: "Denied" }, { status: 401 });
    }
    assert.equal(path.pathname, "/auth/v1/logout");
    assert.equal(path.searchParams.get("scope"), "local");
    await db.query("DELETE FROM auth.sessions WHERE id=$1", [session]);
    return new Response(null, { status: 204 });
  });
  const post = (form: Record<string, string>, cookie = "", from = origin) => new NextRequest(origin + "/api/admin", {
    method: "POST", headers: { origin: from, cookie }, body: new URLSearchParams(form)
  });
  const credentials = { action: "login", email: "curator@example.org", password: "fixture" };
  const publish = { action: "publish", slug: "new-act", reason: "Checked", source: "https://example.org/new" };
  const denied = await admin.POST(post({ ...credentials, email: "ordinary@example.org" }));
  assert.equal(denied.status, 403);
  assert.equal(denied.headers.get("set-cookie"), null);
  const loginResult = await admin.POST(post(credentials));
  assert.equal(loginResult.status, 303);
  const cookie = loginResult.headers.get("set-cookie")!;
  for (const flag of ["__Host-", "Secure", "HttpOnly", "SameSite=strict", "Max-Age=900"]) assert.ok(cookie.includes(flag));
  const sessionCookie = cookie.split(";")[0];
  assert.equal((await admin.POST(post(publish, sessionCookie, "https://other.example"))).status, 403);
  assert.equal((await admin.POST(post(publish, sessionCookie))).status, 303);
  const report = await guest.POST(post({ kind: "band", target: "new-act", source: publish.source, claim: "Check" }));
  assert.equal(report.status, 303);
  assert.match(report.headers.get("location")!, /\/submit\?receipt=[a-f0-9-]{36}$/);
  const logout = await admin.POST(post({ action: "logout" }, sessionCookie));
  assert.match(logout.headers.get("set-cookie")!, /Max-Age=0/);
  assert.equal((await admin.POST(post({ ...publish, action: "withdraw" }, sessionCookie))).status, 403);
}
