export class Invalid extends Error {}

export async function readForm(request: Request, origin: string) {
  if (!origin || request.headers.get("origin") !== origin ||
      request.headers.get("content-type")?.split(";")[0] !== "application/x-www-form-urlencoded" ||
      !request.body) throw new Invalid();
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let body = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 16384) {
      await reader.cancel();
      throw new Invalid();
    }
    body += decoder.decode(value, { stream: true });
  }
  const form = new URLSearchParams(body + decoder.decode());
  if (new Set(form.keys()).size !== form.size) throw new Invalid();
  return form;
}

export function field(form: URLSearchParams, key: string, limit = 160, optional = false) {
  const value = form.get(key)?.trim() ?? "";
  if ((!value && !optional) || value.length > limit || value.includes("\0")) throw new Invalid();
  return value;
}

export function source(value: string) {
  if (!value.startsWith("https://") || !URL.canParse(value) || /[\s\\]/.test(value)) throw new Invalid();
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password || url.port ||
      !/^(?:[a-z0-9-]+\.)+[a-z]{2,63}$/.test(url.hostname) ||
      /\.(?:local|localhost|internal|test|invalid)$/.test(url.hostname)) throw new Invalid();
  return url.href;
}

export function submission(form: URLSearchParams) {
  const kind = field(form, "kind");
  const target = field(form, "target", 160, kind === "gig");
  const contact = field(form, "contact", 254, true);
  const link = source(field(form, "source", 1000));
  if (!["band", "gig", "playback"].includes(kind) || (target && !/^[\p{L}\p{N}][\p{L}\p{N}_-]*$/u.test(target)) ||
      form.get("website") || (contact && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact))) throw new Invalid();
  if (kind === "playback" && !["open.spotify.com", "www.youtube.com", "youtu.be"].includes(new URL(link).hostname)) {
    throw new Invalid();
  }
  if (!target) {
    const date = field(form, "date", 10);
    const event = field(form, "event");
    const city = field(form, "city");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) throw new Invalid();
    const details = field(form, "claim", 1000, true);
    return { kind, target, contact: contact || null, claim: [date, city, event, details].join("\n"), source: link };
  }
  return { kind, target, contact: contact || null, claim: field(form, "claim", 1500), source: link };
}
