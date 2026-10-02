export function formatDuration(seconds: number | null) {
  if (seconds === null) return "—";
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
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
