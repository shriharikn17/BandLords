"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatDuration, gatewaySource } from "@/catalogue/metadata";
import type { Gateway } from "@/catalogue/types";
import { useHeard } from "./library-store";

type Player = { destroy(): void };
type Options = {
  videoId: string;
  playerVars: { origin: string; start: number; playsinline: number; autoplay: number };
  events: { onReady(): void; onError(): void; onStateChange(event: { data: number }): void };
};

declare global {
  interface Window {
    YT?: { Player: new (element: HTMLElement, options: Options) => Player };
    onYouTubeIframeAPIReady?: () => void;
  }
}

function loadYouTube(signal: AbortSignal) {
  if (window.YT?.Player) return Promise.resolve();
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    function cancel() {
      script.onerror = null;
      script.remove();
      delete window.onYouTubeIframeAPIReady;
      reject();
    }
    window.onYouTubeIframeAPIReady = () => {
      signal.removeEventListener("abort", cancel);
      resolve();
    };
    signal.addEventListener("abort", cancel, { once: true });
    script.onerror = cancel;
    document.head.append(script);
  });
}

let active: (() => void) | undefined;

export function GatewayPlayer({ band, track }: { band: string; track: Gateway }) {
  const source = gatewaySource(track.url);
  const { heard, toggle } = useHeard(track.revision);
  const host = useRef<HTMLDivElement>(null);
  const stop = useRef<() => void>(undefined);
  const [state, setState] = useState<"idle" | "loading" | "ready" | "playing" | "failed" | "expired">("idle");
  const [outbound, setOutbound] = useState(false);

  useEffect(() => () => stop.current?.(), [track.revision]);
  if (!source || !track.reason.trim()) return null;

  const endpoint = `/api/gateway/${encodeURIComponent(band)}?revision=${encodeURIComponent(track.revision)}`;

  async function play() {
    if (source?.provider !== "YouTube" || !host.current) return;
    active?.();
    setState("loading");
    const request = new AbortController();
    let player: Player | undefined;
    const timer = window.setTimeout(fail, 8000);

    function close() {
      request.abort();
      clearTimeout(timer);
      stop.current = undefined;
      if (active === close) active = undefined;
      player?.destroy();
      host.current?.replaceChildren();
      setState("idle");
    }
    function fail() {
      if (request.signal.aborted) return;
      close();
      setState("failed");
    }
    stop.current = active = close;

    try {
      const response = await fetch(endpoint, { signal: request.signal, cache: "no-store" });
      if (request.signal.aborted) return;
      if (response.status === 404) {
        close();
        setState("expired");
        return;
      }
      if (!response.ok) return fail();
      const current: Gateway = await response.json();
      if (request.signal.aborted) return;
      if (current.revision !== track.revision || current.url !== track.url || current.cue !== track.cue) return fail();
      await loadYouTube(request.signal);
      if (request.signal.aborted || !host.current) return;
      const element = document.createElement("div");
      host.current.append(element);
      player = new window.YT!.Player(element, {
        videoId: source.videoId,
        playerVars: { origin: location.origin, start: track.cue ?? 0, playsinline: 1, autoplay: 0 },
        events: {
          onReady() {
            if (request.signal.aborted) return;
            clearTimeout(timer);
            setState("ready");
          },
          onError: fail,
          onStateChange({ data }) {
            if (request.signal.aborted) return;
            if (data === 1) setState("playing");
            if (data === 0 || data === 2) setState("ready");
          }
        }
      });
    } catch {
      fail();
    }
  }

  const open = state === "loading" || state === "ready" || state === "playing";
  return <div className="workspace-row">
    <strong>Gateway Track · {track.title} · {track.version}</strong>
    {track.reference && <p>For fans of {track.reference} · {track.characteristic}</p>}
    <p>{track.reason}</p>
    {track.cue !== null && <p>{`Listen from ${formatDuration(track.cue)}`}</p>}
    {source.provider === "YouTube" && state !== "expired" && <p className="muted">
      Play loads YouTube and shares data with Google. By continuing you accept the{" "}
      <a className="inline-link" href="https://www.youtube.com/t/terms">YouTube terms</a> and{" "}
      <a className="inline-link" href="https://policies.google.com/privacy">Google privacy policy</a>.
    </p>}
    <div className="workspace-actions">
      {source.provider === "YouTube" && state !== "expired" && <button className="action" type="button"
        onClick={open ? stop.current : play}>
        {open ? "Close player" : state === "failed" ? "Retry" : "Play on YouTube"}
      </button>}
      {state !== "expired" && <a className="inline-link" href={endpoint + "&open=1"} target="_blank" rel="noopener noreferrer"
        onClick={() => setOutbound(true)}>Open on {source.provider} ↗</a>}
      <Link className="inline-link" href={{ pathname: "/submit",
        query: { kind: "playback", target: track.slug, source: track.url } }}>Report playback</Link>
      <button type="button" className="library-button" onClick={toggle}>
        {heard ? "Heard · Undo" : "Mark as Heard"}
      </button>
    </div>
    <p role="status">
      {state === "loading" && "Loading YouTube…"}
      {state === "ready" && "Use the player controls to listen."}
      {state === "playing" && "Playing on YouTube."}
      {state === "failed" && "Player unavailable. Retry or open the official link."}
      {state === "expired" && "This review has changed. Refresh for the latest track."}
      {outbound && " Official link requested."}
    </p>
    <div ref={host} />
  </div>;
}
