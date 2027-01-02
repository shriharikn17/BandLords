import assert from "node:assert/strict";
import { test } from "node:test";
import { moderator, signIn } from "../curator/auth";
import { AuthClient } from "@supabase/auth-js";
import { readForm, submission, source } from "../curator/input";

const origin = "https://archive.example";
const user = "c0df9f58-997d-4623-8493-00b491b5f494";
const session = "91ac6368-a0ec-462d-a78c-e6ad96675281";

test("Supabase rejects forged tokens before a database lookup", async () => {
  const provider = new AuthClient({
    url: "https://example.org/auth/v1", persistSession: false, autoRefreshToken: false,
    fetch: async () => Response.json({ message: "Invalid token" }, { status: 401 })
  });
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const token = [encode({ alg: "HS256" }), encode({ sub: user, session_id: session, role: "authenticated",
    exp: Date.now() / 1000 + 300 }), "invalid"].join(".");
  assert.equal(await moderator(provider, async () => assert.fail("Unexpected database lookup"), token), null);
});

test("only verified Supabase identities with a live session and moderator membership pass", async () => {
  const claims = { sub: user, session_id: session, role: "authenticated", exp: Date.now() / 1000 + 300 };
  const provider = {
    getClaims: async () => ({ data: { claims }, error: null }),
    signInWithPassword: async () => ({ data: { session: { access_token: "token" } }, error: null })
  };
  const check = async (id: string, sid: string) => id === user && sid === session;
  assert.equal(await moderator(provider, check, ""), null);
  assert.equal(await moderator(provider, check, "token"), user);
  assert.equal(await moderator(provider, async () => false, "token"), null);
  assert.equal(await signIn(provider, async () => false, "user@example.org", "password"), null);
  assert.equal(await signIn(provider, check, "user@example.org", "password"), "token");
  for (const change of [{ sub: session }, { role: "anon" }, { session_id: "" }, { exp: 0 }]) {
    const invalid = { ...provider, getClaims: async () => ({ data: { claims: { ...claims, ...change } }, error: null }) };
    assert.equal(await moderator(invalid, check, "token"), null);
  }
  assert.equal(await moderator({ getClaims: async () => ({ data: null, error: new Error() }) }, check, "forged"), null);
});

test("form posts require the configured origin, bounded urlencoded data and unique fields", async () => {
  const post = (body: string, from = origin) => new Request(origin + "/api/admin", {
    method: "POST", headers: { origin: from, "content-type": "application/x-www-form-urlencoded" }, body
  });
  assert.equal((await readForm(post("name=R%26B"), origin)).get("name"), "R&B");
  for (const req of [post("x", "https://evil.example"), post("x", ""), post("x=1&x=2"), post("x".repeat(17000))]) {
    await assert.rejects(readForm(req, origin));
  }
  await assert.rejects(readForm(post("x"), ""));
});

test("guest reports validate target, claim, source, contact and honeypot", () => {
  const valid = { kind: "playback", target: "undertow", claim: "Unavailable", source: "https://youtu.be/Fixture0001" };
  assert.equal(submission(new URLSearchParams(valid)).target, "undertow");
  for (const invalid of [
    { kind: "publish" }, { target: "../private" }, { claim: " " }, { contact: "bad" }, { website: "spam" },
    { source: "http://example.org" }, { source: "https://user@example.org" }, { source: "https://127.0.0.1" },
    { source: "https://www.youtube.com.evil.example/watch?v=Fixture0001" }
  ] as Record<string, string>[]) {
    const form = new URLSearchParams(valid);
    for (const [key, value] of Object.entries(invalid)) form.set(key, value);
    assert.throws(() => submission(form));
  }
  assert.throws(() => source("https://localhost/private"));
  assert.throws(() => source("javascript:alert(1)"));
});
