export type SpotifyMusicTrack = {
  title: string;
  artist: string;
  album: string;
  albumImageUrl: string;
  trackUrl: string;
  isNowPlaying: boolean;
  playedAtMs?: number;
  progressMs?: number;
  durationMs?: number;
};

export type SpotifyRecentResult = {
  track: SpotifyMusicTrack | null;
  status: "ok" | "unconfigured" | "empty" | "error";
};

const SPOTIFY_TOKEN_URL = "https://accounts.spotify.com/api/token";
const SPOTIFY_NOW_PLAYING_URL = "https://api.spotify.com/v1/me/player/currently-playing";
const SPOTIFY_RECENTLY_PLAYED_URL =
  "https://api.spotify.com/v1/me/player/recently-played?limit=1";

async function getAccessToken(): Promise<string | null> {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  const refreshToken = process.env.SPOTIFY_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    return null;
  }

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const response = await fetch(SPOTIFY_TOKEN_URL, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    // Common when SPOTIFY_REFRESH_TOKEN was revoked/expired — re-run /api/spotify/login.
    return null;
  }
  const data = (await response.json()) as { access_token?: string };
  return data.access_token ?? null;
}

type SpotifyApiTrack = {
  name: string;
  duration_ms?: number;
  external_urls?: { spotify?: string };
  album?: {
    name?: string;
    images?: Array<{ url: string }>;
  };
  artists?: Array<{ name: string }>;
};

function mapPlaying(payload: {
  is_playing?: boolean;
  progress_ms?: number;
  item?: SpotifyApiTrack | null;
}): SpotifyMusicTrack | null {
  const item = payload.item;
  if (!item?.name) return null;

  return {
    title: item.name,
    artist: item.artists?.map((a) => a.name).join(", ") ?? "Unknown artist",
    album: item.album?.name ?? "",
    albumImageUrl: item.album?.images?.[0]?.url ?? "",
    trackUrl: item.external_urls?.spotify ?? "https://open.spotify.com",
    isNowPlaying: Boolean(payload.is_playing),
    progressMs: payload.progress_ms,
    durationMs: item.duration_ms,
  };
}

export async function getSpotifyRecentTrack(): Promise<SpotifyRecentResult> {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  const refreshToken = process.env.SPOTIFY_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    return { track: null, status: "unconfigured" };
  }

  try {
    const accessToken = await getAccessToken();
    if (!accessToken) return { track: null, status: "error" };

    const nowPlaying = await fetch(SPOTIFY_NOW_PLAYING_URL, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });

    // 204 = nothing currently playing
    if (nowPlaying.status === 204) {
      const recent = await fetch(SPOTIFY_RECENTLY_PLAYED_URL, {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      });
      if (!recent.ok) return { track: null, status: "error" };

      const recentData = (await recent.json()) as {
        items?: Array<{ played_at?: string; track?: SpotifyApiTrack }>;
      };
      const entry = recentData.items?.[0];
      const track = entry?.track;
      if (!track?.name) return { track: null, status: "empty" };

      return {
        track: {
          title: track.name,
          artist: track.artists?.map((a) => a.name).join(", ") ?? "Unknown artist",
          album: track.album?.name ?? "",
          albumImageUrl: track.album?.images?.[0]?.url ?? "",
          trackUrl: track.external_urls?.spotify ?? "https://open.spotify.com",
          isNowPlaying: false,
          playedAtMs: entry?.played_at ? Date.parse(entry.played_at) : undefined,
          durationMs: track.duration_ms,
        },
        status: "ok",
      };
    }

    if (!nowPlaying.ok) return { track: null, status: "error" };

    const data = (await nowPlaying.json()) as {
      is_playing?: boolean;
      progress_ms?: number;
      item?: SpotifyApiTrack | null;
      currently_playing_type?: string;
    };

    // Ads / episodes without a track item
    if (!data.item) {
      const recent = await fetch(SPOTIFY_RECENTLY_PLAYED_URL, {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      });
      if (!recent.ok) return { track: null, status: "empty" };
      const recentData = (await recent.json()) as {
        items?: Array<{ played_at?: string; track?: SpotifyApiTrack }>;
      };
      const entry = recentData.items?.[0];
      const track = entry?.track;
      if (!track?.name) return { track: null, status: "empty" };
      return {
        track: {
          title: track.name,
          artist: track.artists?.map((a) => a.name).join(", ") ?? "Unknown artist",
          album: track.album?.name ?? "",
          albumImageUrl: track.album?.images?.[0]?.url ?? "",
          trackUrl: track.external_urls?.spotify ?? "https://open.spotify.com",
          isNowPlaying: false,
          playedAtMs: entry?.played_at ? Date.parse(entry.played_at) : undefined,
          durationMs: track.duration_ms,
        },
        status: "ok",
      };
    }

    const mapped = mapPlaying(data);
    if (!mapped) return { track: null, status: "empty" };
    return { track: mapped, status: "ok" };
  } catch {
    return { track: null, status: "error" };
  }
}
