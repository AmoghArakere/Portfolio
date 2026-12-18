import { getSpotifyRecentTrack } from "@/lib/spotify";

export type MusicTrack = {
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

export type MusicRecentResult = {
  track: MusicTrack | null;
  status: "ok" | "unconfigured" | "empty" | "error";
};

/**
 * Spotify only. Player endpoints need Premium for the app owner;
 * once Premium is active, currently/recently played will show here.
 */
export async function getRecentMusic(): Promise<MusicRecentResult> {
  return getSpotifyRecentTrack();
}
