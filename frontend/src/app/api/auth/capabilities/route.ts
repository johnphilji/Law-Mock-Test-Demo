import { NextResponse } from "next/server";
import { capabilities } from "@/lib/auth/capabilities";

/** GET /api/auth/capabilities: which sign-in / verification channels are switched on. */
export async function GET() {
  return NextResponse.json(capabilities(), {
    headers: { "Cache-Control": "public, max-age=60, s-maxage=300" },
  });
}
