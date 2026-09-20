"use client";

import { useEffect } from "react";

export function ProfileVisit({ slug }: { slug: string }) {
  useEffect(() => {
    try {
      const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
      const key = `bandlords:visit:${slug}`;
      if (sessionStorage.getItem(key) === date) return;
      const tokenKey = "bandlords:visit-tab";
      const token = sessionStorage.getItem(tokenKey) ?? crypto.randomUUID();
      sessionStorage.setItem(tokenKey, token);
      sessionStorage.setItem(key, date);
      void fetch(`/api/preview/visit?band=${encodeURIComponent(slug)}`, {
        method: "POST", keepalive: true, headers: { "x-bandlords-tab": token }
      })
        .then((response) => { if (!response.ok) sessionStorage.removeItem(key); })
        .catch(() => { try { sessionStorage.removeItem(key); } catch {} });
    } catch {
      // The profile remains available when session storage is disabled.
    }
  }, [slug]);
  return null;
}
