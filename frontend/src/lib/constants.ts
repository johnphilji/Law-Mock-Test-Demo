/**
 * Application-wide constants.
 *
 * Business values are defined here on the SERVER side.
 * The browser must never be trusted to determine prices, durations,
 * or other business-critical values.
 *
 * To change pricing or subscription terms: change here and redeploy.
 * Never hard-code these values in API handlers or services.
 */

// =============================================================================
// SUBSCRIPTION
// =============================================================================

/**
 * The plans a student can buy. Prices are in paise and are set only here, on
 * the server: the browser sends just the plan id. Every plan unlocks every
 * published test; plans differ only in how long access lasts.
 */
export const PLANS = [
  { id: "30d", name: "30 days", durationDays: 30, pricePaise: 5900 },
  { id: "90d", name: "90 days", durationDays: 90, pricePaise: 9900 },
] as const;

export type Plan = (typeof PLANS)[number];
export type PlanId = Plan["id"];

export const DEFAULT_PLAN: Plan = PLANS[0];

/** The plan with this id, or undefined for anything else. */
export function findPlan(id: unknown): Plan | undefined {
  return PLANS.find((p) => p.id === id);
}

/** Cheapest plan price, for "from ₹59" style labels. */
export const LOWEST_PLAN_PRICE_PAISE = Math.min(...PLANS.map((p) => p.pricePaise));

/**
 * How many days a captured payment of this amount unlocks. The amount was set
 * by the server when the order was created, so it identifies the plan. Orders
 * from the earlier single ₹49 plan still unlock 30 days.
 */
export function durationDaysForAmount(amountPaise: number): number {
  const plan = PLANS.find((p) => p.pricePaise === amountPaise);
  if (plan) return plan.durationDays;
  if (amountPaise === LEGACY_PLAN_PRICE_PAISE) return 30;
  return DEFAULT_PLAN.durationDays;
}

/** The single plan offered before December 2026 (₹49 for 30 days). */
export const LEGACY_PLAN_PRICE_PAISE = 4900;

/** Currency code. */
export const PAYMENT_CURRENCY = "INR" as const;

// =============================================================================
// EXAM / ATTEMPT
// =============================================================================

/**
 * Grace period in seconds after `expiresAt` during which the server will
 * still accept a submission.
 *
 * This accounts for genuine network latency between the client detecting
 * expiry and the server receiving the submission request.
 * It does NOT extend the exam — answers recorded after `expiresAt` are ignored.
 */
export const ATTEMPT_SUBMISSION_GRACE_SECONDS = 30 as const;

/**
 * How often the client should sync with server time (in milliseconds).
 * 60 seconds is a reasonable interval that balances accuracy vs. API load.
 */
export const TIMER_SYNC_INTERVAL_MS = 60_000 as const;

/**
 * Maximum number of concurrent active attempts per user per test.
 * Enforced by database constraint + service check.
 */
export const MAX_ACTIVE_ATTEMPTS_PER_TEST = 1 as const;

/**
 * Debounce delay for answer autosave (milliseconds).
 * Prevents excessive API calls when a student rapidly changes answers.
 */
export const ANSWER_AUTOSAVE_DEBOUNCE_MS = 1_500 as const;

// =============================================================================
// PAGINATION
// =============================================================================

/** Default page size for admin list endpoints. */
export const DEFAULT_PAGE_SIZE = 20 as const;

/** Maximum allowed page size (prevents someone requesting 10,000 records). */
export const MAX_PAGE_SIZE = 100 as const;

// =============================================================================
// AUTHENTICATION
// =============================================================================

/** Password minimum length. */
export const PASSWORD_MIN_LENGTH = 8 as const;

/** Password reset token validity duration in hours. */
export const PASSWORD_RESET_TOKEN_EXPIRY_HOURS = 1 as const;

// =============================================================================
// SUPPORT TICKETS
// =============================================================================

/** Maximum message length in characters for a support message. */
export const SUPPORT_MESSAGE_MAX_LENGTH = 5_000 as const;

// =============================================================================
// RAZORPAY ENVIRONMENT VALIDATION
// =============================================================================

/**
 * Key prefixes used to validate Razorpay credentials match the environment.
 * Production must use rzp_live_, everything else must use rzp_test_.
 */
export const RAZORPAY_LIVE_KEY_PREFIX = "rzp_live_" as const;
export const RAZORPAY_TEST_KEY_PREFIX = "rzp_test_" as const;
