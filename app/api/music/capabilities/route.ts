import { NextResponse } from "next/server";
import { getMusicProvider } from "@/lib/music/provider";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const provider = getMusicProvider();
  return NextResponse.json({
    product: "UNIVORA Music",
    modes: ["song", "instrumental"],
    limits: {
      minDurationSeconds: 30,
      maxDurationSeconds: 300,
      minTempoBpm: 50,
      maxTempoBpm: 200,
    },
    provider: { configured: Boolean(provider), id: provider?.id ?? null, generationEnabled: false },
    billing: { enabled: false, automaticCharges: false },
  }, { headers: { "Cache-Control": "no-store" } });
}
