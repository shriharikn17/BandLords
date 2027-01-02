import { AuthClient } from "@supabase/auth-js";
import type { Pool, PoolClient } from "pg";

export function provider() {
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) return null;
  const url = new URL(SUPABASE_URL);
  if (url.protocol !== "https:" || url.username || url.password) return null;
  return new AuthClient({
    url: url.origin + "/auth/v1",
    headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false
  });
}

type Check = (user: string, session: string) => Promise<boolean>;
export type Identity = {
  getClaims(token: string): Promise<{ data: { claims: {
    sub: string; session_id?: string; role?: string; exp: number;
  } } | null; error: unknown }>;
};
const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;

export async function moderator(auth: Identity, check: Check, token: string) {
  if (!token || token.length > 4096) return null;
  const { data, error } = await auth.getClaims(token);
  const claims = data?.claims;
  if (error || !claims || claims.role !== "authenticated" || !uuid.test(claims.sub) ||
      !claims.session_id || !uuid.test(claims.session_id) || !(claims.exp > Date.now() / 1000)) return null;
  return await check(claims.sub, claims.session_id) ? claims.sub : null;
}

export async function signIn(auth: Identity & {
  signInWithPassword(credentials: { email: string; password: string }): Promise<{
    data: { session: { access_token: string } | null }; error: unknown;
  }>;
}, check: Check, email: string, password: string) {
  const { data, error } = await auth.signInWithPassword({ email, password });
  const token = data.session?.access_token;
  return !error && token && await moderator(auth, check, token) ? token : null;
}

export function membership(db: Pool | PoolClient): Check {
  return async (user, session) => {
    const result = await db.query(`
      SELECT 1 FROM curation.moderators m
      JOIN auth.sessions s ON s.user_id = m.user_id
      WHERE m.user_id = $1 AND s.id = $2 AND (s.not_after IS NULL OR s.not_after > now())
      FOR SHARE OF m`, [user, session]);
    return result.rowCount === 1;
  };
}

// One small curator team shares a limit across instances. No email or IP is stored.
export async function allowLogin(db: Pool) {
  const result = await db.query(`
    INSERT INTO curation.login_limit DEFAULT VALUES
    ON CONFLICT (singleton) DO UPDATE SET
      attempts = CASE WHEN login_limit.started <= now()-interval '1 minute' THEN 1 ELSE login_limit.attempts+1 END,
      started = CASE WHEN login_limit.started <= now()-interval '1 minute' THEN now() ELSE login_limit.started END
    WHERE login_limit.attempts < 10 OR login_limit.started <= now()-interval '1 minute'`);
  return result.rowCount === 1;
}
