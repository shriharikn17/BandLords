"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getBand } from "@/catalogue/client";
import { identities } from "@/preview/model";
import { editPreview, PreviewError } from "@/preview/mutations";
import { createSession, endSession, identityFor, previewCookie, previewEnabled, sessionAge } from "@/preview/session";
import { readPreview, updatePreview } from "@/preview/store";

function safeDestination(path: string) {
  return /^\/(?!\/)[a-z0-9/?&=_%-]*$/.test(path) ? path : "/account";
}

function feedback(path: string, notice: string) {
  return `${path}${path.includes("?") ? "&" : "?"}notice=${encodeURIComponent(notice)}`;
}

export async function enterPreview(next: string, form: FormData) {
  const destination = safeDestination(next);
  if (!previewEnabled()) redirect("/account");
  const identity = identities.find(({ id }) => id === form.get("identity"));
  if (!identity) redirect(feedback("/account", "Choose a demo identity."));
  const jar = await cookies();
  const previous = jar.get(previewCookie)?.value;
  const token = updatePreview((state) => {
    if (previous) endSession(state, previous);
    return createSession(state, identity.id);
  });
  jar.set(previewCookie, token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: sessionAge });
  redirect(destination);
}

export async function leavePreview() {
  const jar = await cookies();
  const token = jar.get(previewCookie)?.value;
  if (token && previewEnabled()) updatePreview((state) => endSession(state, token));
  jar.delete(previewCookie);
  redirect("/account");
}

export async function mutatePreview(command: string, next: string, form: FormData) {
  const destination = safeDestination(next);
  if (!previewEnabled()) redirect("/account");
  const jar = await cookies();
  const token = jar.get(previewCookie)?.value;
  if (!token) redirect(`/account?next=${encodeURIComponent(destination)}`);

  let notice: string;
  try {
    if (command === "claim") {
      const band = form.get("band");
      if (typeof band === "string" && band.trim()) {
        const record = await getBand(band.trim().slice(0, 120));
        if (!record) throw new PreviewError("That band is unavailable.");
        form.set("band", record.record.slug);
        form.set("name", record.record.name);
        form.set("city", record.record.city);
        form.set("region", record.record.region);
        form.set("genre", record.record.genre);
      } else {
        const name = form.get("name");
        const slug = typeof name === "string" && name.trim().toLowerCase().normalize("NFKD")
          .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        if (slug && await getBand(slug)) throw new PreviewError("This band already has a page. Open it to submit a claim.");
      }
    }
    if (command === "correction" || command === "trivia") {
      const target = form.get("target");
      const record = typeof target === "string" ? await getBand(target.trim().slice(0, 120)) : null;
      if (!record) throw new PreviewError("Choose a published band slug from its page.");
      form.set("target", record.record.slug);
    }
    if (command === "review-report" && form.get("decision") === "approve") {
      const report = readPreview().reports.find((item) => item.id === form.get("id") && item.status === "Pending");
      const record = report?.kind === "correction" || report?.kind === "trivia" ? await getBand(report.target) : null;
      if (!record) throw new PreviewError("The band page is unavailable.");
      form.set("currentBiography", record.record.biography ?? "");
    }
    notice = updatePreview((state) => {
      const viewer = identityFor(state, token);
      if (!viewer) throw new PreviewError("Open a new demo session to continue.");
      return editPreview(state, viewer, command, form);
    });
  } catch (error) {
    if (!(error instanceof PreviewError)) throw error;
    notice = error.message;
  }
  revalidatePath(destination.split("?")[0]);
  redirect(feedback(destination, notice));
}
