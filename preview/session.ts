import { createHash, randomBytes } from "node:crypto";
import { identities, type PreviewState } from "./model";

export const previewCookie = "bandlords-preview";
export const sessionAge = 60 * 60 * 12;
export const previewEnabled = () => process.env.NODE_ENV === "development" && !process.env.DATABASE_URL;
const digest = (value: string) => createHash("sha256").update(value).digest("hex");

export function identityFor(state: PreviewState, token?: string) {
  const session = token && state.sessions[digest(token)];
  if (!session || session.expires <= Date.now()) return null;
  return identities.find(({ id }) => id === session.identity) ?? null;
}

export function createSession(state: PreviewState, identity: string) {
  for (const [key, session] of Object.entries(state.sessions)) {
    if (session.expires <= Date.now()) delete state.sessions[key];
  }
  const token = randomBytes(32).toString("base64url");
  state.sessions[digest(token)] = { identity, expires: Date.now() + sessionAge * 1000 };
  return token;
}

export function endSession(state: PreviewState, token: string) {
  delete state.sessions[digest(token)];
}
