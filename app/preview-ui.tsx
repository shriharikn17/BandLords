import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { identityFor, previewCookie, previewEnabled } from "@/preview/session";
import { readPreview } from "@/preview/store";
import { mutatePreview } from "./preview-actions";

export type Search = Promise<Record<string, string | string[] | undefined>>;

export async function getPreview() {
  if (!previewEnabled()) return null;
  const jar = await cookies();
  const state = readPreview();
  return { state, viewer: identityFor(state, jar.get(previewCookie)?.value) };
}

export async function previewPage() {
  const preview = await getPreview();
  if (!preview) notFound();
  return preview;
}

export function PageIntro({ title, children }: { title: string; children?: ReactNode }) {
  return <section className="archive-hero"><div className="hero-copy"><h1>{title}</h1>{children && <p>{children}</p>}</div></section>;
}

export function Notice({ value }: { value: unknown }) {
  return typeof value === "string" && value.length <= 230 ? <p role="status" className="workspace-notice">{value}</p> : null;
}

export function AccessLink({ path, children = "Open a demo session" }: { path: string; children?: ReactNode }) {
  return <Link className="inline-link" href={`/account?next=${encodeURIComponent(path)}`}>{children}</Link>;
}

export function Field({ label, name, type = "text", value, required, max = 120 }: {
  label: string; name: string; type?: string; value?: string; required?: boolean; max?: number
}) {
  return <label className="form-field"><span>{label}</span>
    {type === "textarea" ? <textarea name={name} defaultValue={value} required={required} maxLength={max} />
      : <input type={type} name={name} defaultValue={value} required={required} maxLength={max} />}
  </label>;
}

export function Select({ label, name, options, value, required }: {
  label: string; name: string; options: ReadonlyArray<readonly [string, string]>; value?: string; required?: boolean
}) {
  return <label className="form-field"><span>{label}</span><select name={name} defaultValue={value} required={required}>
    {options.map(([key, text]) => <option value={key} key={key}>{text}</option>)}
  </select></label>;
}

export function MutationForm({ command, path, fields = {}, button, children }: {
  command: string; path: string; fields?: Record<string, string>; button: string; children?: ReactNode
}) {
  return <form className={children ? "workspace-form" : "workspace-inline-form"} action={mutatePreview.bind(null, command, path)}>
    {Object.entries(fields).map(([key, value]) => <input type="hidden" key={key} name={key} value={value} />)}
    {children}
    <button className={children ? "action" : "library-button"}>{button}</button>
  </form>;
}

export const previewMetadata = (title: string) => ({ title, robots: { index: false, follow: false } });
