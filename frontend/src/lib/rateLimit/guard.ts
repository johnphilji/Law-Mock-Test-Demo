import { NextResponse } from "next/server";
import { applyRateLimit, type RateLimitConfig } from "@/lib/rateLimit";
import { RateLimitError } from "@/lib/errors";

/**
 * Route-handler helper: returns a 429 response if the caller is over the limit,
 * or null if the request may proceed.
 */
export async function rateLimitOr429(identifier: string, config: RateLimitConfig): Promise<NextResponse | null> {
  try {
    await applyRateLimit(identifier, config);
    return null;
  } catch (err) {
    if (err instanceof RateLimitError) {
      return NextResponse.json({ error: err.message }, { status: 429 });
    }
    throw err;
  }
}
