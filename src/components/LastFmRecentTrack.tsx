"use client";

import { useEffect, useRef, useState } from "react";
import type { MusicRecentResult } from "@/lib/music";

const TICK_MS = 250;
const LIVE_POLL_MS = 30000;

function toClock(ms?: number) {
  if (ms === undefined || ms === null || ms < 0) return "--:--";
  const totalSec = Math.floor(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = `${totalSec % 60}`.padStart(2, "0");
  return `${min}:${sec}`;
}

function formatRelativeTime(playedAtMs: number, nowMs: number) {
  const diffSec = Math.max(0, Math.floor((nowMs - playedAtMs) / 1000));
  if (diffSec < 60) return "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hr ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay} day${diffDay === 1 ? "" : "s"} ago`;
  const diffWeek = Math.floor(diffDay / 7);
  return `${diffWeek} wk${diffWeek === 1 ? "" : "s"} ago`;
}

function trackProgressKey(title: string, artist: string) {
  return `music:${title}:${artist}`;
}

function SpotifyProfileLink({ className = "" }: { className?: string }) {
  return (
    <a
      href="https://open.spotify.com/user/31p6h4vkptimlg56ltan444dyaue"
      target="_blank"
      rel="noreferrer"
      className={`inline-flex items-center gap-1 whitespace-nowrap text-[10px] font-medium text-[var(--muted)] !no-underline transition-colors hover:text-[#1ed760] hover:!no-underline ${className}`}
    >
      on spotify
      <svg viewBox="0 0 12 12" className="size-2.5" fill="none" aria-hidden>
        <path
          d="M3.5 2.5H9.5V8.5M9.5 2.5L2.5 9.5"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </a>
  );
}

function AudioVisualizer() {
  return (
    <svg width="16" height="14" viewBox="0 0 16 14" className="shrink-0" aria-hidden>
      <rect className="lastfm-eq-bar" x="0" y="5" width="3" height="9" rx="1.5" fill="#1ed760" />
      <rect
        className="lastfm-eq-bar"
        x="6.5"
        y="2"
        width="3"
        height="12"
        rx="1.5"
        fill="#1ed760"
        style={{ animationDelay: "120ms" }}
      />
      <rect
        className="lastfm-eq-bar"
        x="13"
        y="4"
        width="3"
        height="10"
        rx="1.5"
        fill="#1ed760"
        style={{ animationDelay: "240ms" }}
      />
    </svg>
  );
}

type LastFmRecentTrackProps = {
  result: MusicRecentResult;
};

export default function LastFmRecentTrack({ result }: LastFmRecentTrackProps) {
  const [live, setLive] = useState(result);
  const { track, status } = live;
  const isNowPlaying = Boolean(track?.isNowPlaying);
  const durationMs = track?.durationMs;
  const hasDuration = Boolean(durationMs && durationMs > 0);
  const trackKey = track ? trackProgressKey(track.title, track.artist) : "";
  const progressSeed = track?.progressMs;

  const [elapsedMs, setElapsedMs] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const finishedRefreshRef = useRef(false);

  useEffect(() => {
    setLive(result);
  }, [result]);

  useEffect(() => {
    finishedRefreshRef.current = false;
  }, [trackKey]);

  useEffect(() => {
    let cancelled = false;

    const refresh = async () => {
      try {
        const response = await fetch("/api/music/recent", { cache: "no-store" });
        if (!response.ok || cancelled) return;
        const next = (await response.json()) as MusicRecentResult;
        if (!cancelled) setLive(next);
      } catch {
        // Keep last good payload on transient failures.
      }
    };

    const id = window.setInterval(refresh, LIVE_POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, []);

  useEffect(() => {
    if (!track || !isNowPlaying || !hasDuration || !durationMs) {
      setElapsedMs(0);
      return;
    }

    const storageKey = trackProgressKey(track.title, track.artist);
    let startedAt = Number(sessionStorage.getItem(storageKey));

    if (!startedAt || Number.isNaN(startedAt)) {
      if (typeof progressSeed === "number" && progressSeed >= 0) {
        startedAt = Date.now() - progressSeed;
      } else if (track.playedAtMs && !Number.isNaN(track.playedAtMs)) {
        startedAt = track.playedAtMs;
      } else {
        startedAt = Date.now();
      }
      sessionStorage.setItem(storageKey, String(startedAt));
    }

    const update = () => {
      const next = Math.min(Date.now() - startedAt, durationMs);
      setElapsedMs(next);

      if (next >= durationMs && !finishedRefreshRef.current) {
        finishedRefreshRef.current = true;
        void fetch("/api/music/recent", { cache: "no-store" })
          .then((response) => (response.ok ? response.json() : null))
          .then((nextResult: MusicRecentResult | null) => {
            if (nextResult) setLive(nextResult);
          })
          .catch(() => {});
      }
    };

    update();
    const id = window.setInterval(update, TICK_MS);
    return () => window.clearInterval(id);
  }, [trackKey, isNowPlaying, hasDuration, durationMs, track, progressSeed]);

  useEffect(() => {
    if (isNowPlaying) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 60000);
    return () => window.clearInterval(id);
  }, [isNowPlaying, track?.playedAtMs]);

  const isActive = isNowPlaying && (!hasDuration || !durationMs || elapsedMs < durationMs);

  const elapsedLabel = toClock(elapsedMs);
  const totalLabel = toClock(durationMs);
  const progressPct = hasDuration && durationMs ? Math.min(100, (elapsedMs / durationMs) * 100) : 0;

  const lastPlayedWhen =
    track?.playedAtMs && !isActive
      ? formatRelativeTime(track.playedAtMs, nowMs)
      : "just now";

  const statusLabel = isActive ? "Now listening to" : `Last played · ${lastPlayedWhen}`;

  const art = track?.albumImageUrl;
  const coverSize = track && !isActive ? 68 : 56;
  const vinylPeek = Math.round(coverSize * 0.38);
  const artWrapWidth = coverSize + vinylPeek;

  return (
    <div className={`flex min-w-0 gap-3 ${track && !isActive ? "items-start" : "items-center"}`}>
      <div
        className="lastfm-vinyl-wrap group/vinyl relative shrink-0"
        data-spinning={isActive ? "true" : undefined}
        style={{ width: artWrapWidth, height: coverSize }}
        aria-hidden={!art}
      >
        <div
          className="lastfm-vinyl absolute top-1/2 left-0"
          style={{ width: coverSize, height: coverSize }}
        >
          <div
            className={`lastfm-vinyl-disc ${isActive ? "lastfm-vinyl-spin" : ""}`}
            aria-hidden
          >
            <span className="lastfm-vinyl-sheen" />
            <span className="lastfm-vinyl-label" />
            <span className="lastfm-vinyl-hole" />
          </div>
        </div>

        <div
          className="relative z-10 overflow-hidden rounded-[9px] bg-black/25 shadow-[0_10px_22px_rgba(0,0,0,0.4)] ring-1 ring-white/12"
          style={{ width: coverSize, height: coverSize }}
        >
          {art ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={art}
              alt={track?.title ?? "Album art"}
              className="h-full w-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[#1ed760]/15">
              <span className="text-xs font-bold tracking-tight text-[#1ed760]">fm</span>
            </div>
          )}
          {isActive ? (
            <span
              className="absolute bottom-0.5 right-0.5 h-2 w-2 rounded-full bg-[#1ed760] ring-2 ring-[var(--surface)]"
              aria-hidden
            />
          ) : null}
        </div>
      </div>

      <div className="min-w-0 flex-1">
        {!track ? (
          <>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
              Last played
            </p>
            <p className="font-semibold">Waiting for Spotify</p>
            <p className="text-[var(--muted)]">
              {status === "unconfigured"
                ? "Add SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, and SPOTIFY_REFRESH_TOKEN"
                : status === "empty"
                  ? "Play something on Spotify, then refresh"
                  : "Spotify needs Premium on the app-owner account — then restart and play a track"}
            </p>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 truncate text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)] transition-colors duration-200 group-hover:text-[var(--muted-hover)]">
                {statusLabel}
              </p>
              <SpotifyProfileLink className="shrink-0" />
            </div>
            <p className="truncate font-semibold">{track.title}</p>
            <p className="truncate text-[var(--muted)] transition-colors duration-200 group-hover:text-[var(--muted-hover)]">
              {track.artist}
            </p>

            {isActive && hasDuration ? (
              <div className="mt-1.5 grid grid-cols-[auto_auto_minmax(2rem,1fr)_auto] items-center gap-x-2 text-xs font-mono text-[var(--muted)]">
                <AudioVisualizer />
                <span className="shrink-0 tabular-nums text-white">{elapsedLabel}</span>
                <div
                  className="relative h-[3px] overflow-hidden rounded-full bg-white/15"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={durationMs}
                  aria-valuenow={elapsedMs}
                  aria-label={`Playback progress: ${elapsedLabel} of ${totalLabel}`}
                >
                  <span
                    className="absolute left-0 top-0 h-full rounded-full bg-[#1ed760] transition-[width] duration-150 ease-linear"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <span className="shrink-0 tabular-nums">{totalLabel}</span>
              </div>
            ) : isActive ? (
              <div className="mt-1.5">
                <AudioVisualizer />
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
