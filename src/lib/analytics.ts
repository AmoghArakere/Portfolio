import posthog from "posthog-js";

type AnalyticsProps = Record<string, string | number | boolean>;

let posthogReady = false;

export function markPostHogReady() {
  posthogReady = true;
}

export function track(event: string, props?: AnalyticsProps) {
  if (typeof window === "undefined") return;
  if (!process.env.NEXT_PUBLIC_POSTHOG_KEY) return;
  if (!posthogReady) return;

  posthog.capture(event, props);
}
