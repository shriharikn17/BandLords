import type { Band } from "./types";

export function referenceArtists(bands: Band[]) {
  const names = new Set(bands.flatMap(band => band.gateway?.reference ? [band.gateway.reference] : []));
  return [...names].slice(0, 5);
}

export function formatDuration(seconds: number | null) {
  if (seconds === null) return "—";
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function gatewaySource(url: string) {
  if (/^https:\/\/open\.spotify\.com\/track\/[a-zA-Z0-9]+$/.test(url)) {
    return { provider: "Spotify" } as const;
  }
  const video = /^https:\/\/(?:www\.youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})$/.exec(url);
  return video ? { provider: "YouTube", videoId: video[1] } as const : null;
}

export function listeningLink(value: string | null, provider: "spotify" | "youtube") {
  if (!value) return null;

  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;

    const spotify = url.hostname === "open.spotify.com" && /^\/track\/[A-Za-z0-9]+\/?$/.test(url.pathname);
    const youtube = url.hostname === "www.youtube.com" && url.pathname === "/watch"
      && /^[A-Za-z0-9_-]{11}$/.test(url.searchParams.get("v") ?? "");
    const youtubeShort = url.hostname === "youtu.be" && /^\/[A-Za-z0-9_-]{11}\/?$/.test(url.pathname);
    return (provider === "spotify" ? spotify : youtube || youtubeShort) ? url.href : null;
  } catch {
    return null;
  }
}
