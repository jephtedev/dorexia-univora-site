import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    product: "UNIVORA Music",
    modes: ["song", "instrumental"],
    limits: {
      minDurationSeconds: 30,
      maxDurationSeconds: 300,
      minTempoBpm: 50,
      maxTempoBpm: 200,
    },
    provider: { configured: false, generationEnabled: false },
    billing: { enabled: false, automaticCharges: false },
  }, { headers: { "Cache-Control": "no-store" } });
}
