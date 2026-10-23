/**
 * Example compute engine — the CONVENTION every calculator tool follows.
 *
 * Rules (mirror the mortgage/debt exemplars):
 * - Pure TypeScript, NO I/O, no React, no Date.now() baked into results — every
 *   number is derived live from inputs so nothing can drift and it's trivially
 *   unit-testable.
 * - The compute engine is the whole "backend": no Supabase, no server. The URL
 *   (see `use-url-state`) is the only persistence.
 *
 * Replace this with your tool's real engine, e.g. `src/lib/payoff-engine.ts` or
 * `src/lib/mortgage.ts`. This one models a single-loan payoff for illustration.
 */

export interface LoanInput {
  /** Current balance owed. */
  balance: number;
  /** Annual percentage rate, e.g. 19.99 for 19.99%. */
  apr: number;
  /** Fixed amount paid each month. */
  monthlyPayment: number;
}

export interface LoanResult {
  /** Months until the balance hits zero (Infinity if the payment can't cover interest). */
  months: number;
  /** Total interest paid over the life of the loan. */
  totalInterest: number;
  /** Whether the monthly payment is too small to ever pay it off. */
  feasible: boolean;
}

/** Amortize a fixed-payment loan to payoff. Pure — same inputs, same output. */
export function computePayoff({ balance, apr, monthlyPayment }: LoanInput): LoanResult {
  const monthlyRate = apr / 100 / 12;
  let remaining = balance;
  let totalInterest = 0;
  let months = 0;

  // If the first month's interest meets or exceeds the payment, it never amortizes.
  if (monthlyPayment <= remaining * monthlyRate) {
    return { months: Infinity, totalInterest: Infinity, feasible: false };
  }

  while (remaining > 0 && months < 12_000) {
    const interest = remaining * monthlyRate;
    totalInterest += interest;
    remaining = remaining + interest - monthlyPayment;
    months += 1;
  }

  return {
    months,
    totalInterest: Math.round(totalInterest * 100) / 100,
    feasible: true,
  };
}

/** Add `months` to a base date, returning a new Date (caller supplies "now"). */
export function payoffDate(from: Date, months: number): Date {
  const d = new Date(from);
  d.setMonth(d.getMonth() + months);
  return d;
}
