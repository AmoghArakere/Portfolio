import { NextResponse } from "next/server";
import { getRecentMusic } from "@/lib/music";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const result = await getRecentMusic();
  return NextResponse.json(result, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
