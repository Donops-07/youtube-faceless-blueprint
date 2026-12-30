// Integer-cent financial contract for Drawn Logic: spotify-payout-math.
// All currency values are integer cents so on-screen math can never drift.

export const SUBSCRIPTION_CENTS = 1199; // $11.99
export const SPOTIFY_CUT_CENTS = 360; // $3.60 (~30%)
export const POOL_CONTRIBUTION_CENTS = 839; // $8.39 (~70%)

// Scene 1 Mobile Banking App Checking Constants
export const BANK_START_BALANCE_CENTS = 41250; // $412.50
export const BANK_END_BALANCE_CENTS = 40051; // $400.51
export const BANK_GROCERIES_CENTS = -4820; // -$48.20
export const BANK_TRANSIT_CENTS = -3500; // -$35.00

// Two-Listener Real-World Proof (You vs. Marcus)
export const COMBINED_POOL_CENTS = 1678; // $16.78
export const EMINEM_STREAMS = 15;
export const SHAKIRA_STREAMS = 15;
export const YOUR_TOTAL_STREAMS = 30; // 3%
export const MARCUS_STREAMS = 970; // Taylor Swift — 97%
export const TOTAL_STREAMS = 1000;
export const YOUR_SHARE_PCT = 3;
export const MARCUS_SHARE_PCT = 97;

export const EMINEM_PAYOUT_CENTS = 25; // $0.25
export const SHAKIRA_PAYOUT_CENTS = 25; // $0.25
export const YOUR_ARTISTS_TOTAL_CENTS = 50; // $0.50
export const SUPERSTAR_PAYOUT_CENTS = 1628; // $16.28
export const DIVERTED_FROM_YOU_CENTS = 789; // $7.89
export const DIVERTED_PCT_OF_YOUR_POOL = 94; // 789 / 839 = 94.04%

// Song-Length Race Constants
export const LOSE_YOURSELF_SECONDS = 326; // 5:26
export const LOSE_YOURSELF_STREAMS_PER_HOUR = 11;
export const VIRAL_POP_SECONDS = 120; // 2:00
export const VIRAL_POP_STREAMS_PER_HOUR = 30;
export const STREAM_THRESHOLD_SECONDS = 30;

// 2024 Minimum Threshold Rule
export const FRIEND_TRACK_STREAMS = 50;
export const MIN_MONETIZED_STREAMS = 1000;
export const FRIEND_PAYOUT_CENTS = 0;

export function formatCents(cents: number): string {
  if (!Number.isFinite(cents)) {
    throw new Error(`formatCents received non-finite number: ${String(cents)}`);
  }
  const rounded = Math.round(cents);
  const abs = Math.abs(rounded);
  const dollars = Math.floor(abs / 100);
  const rem = String(abs % 100).padStart(2, '0');
  const formattedDollars = dollars.toLocaleString('en-US');
  return rounded < 0 ? `-$${formattedDollars}.${rem}` : `$${formattedDollars}.${rem}`;
}

export function formatDurationMmSs(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function assertSpotifyMathValid(): void {
  const assertEq = (label: string, actual: number, expected: number): void => {
    if (actual !== expected) {
      throw new Error(
        `[spotify-payout-math] Math invariant failed: ${label} (got ${actual}, expected ${expected})`
      );
    }
  };

  assertEq('SPOTIFY_CUT + POOL_CONTRIBUTION === SUBSCRIPTION', SPOTIFY_CUT_CENTS + POOL_CONTRIBUTION_CENTS, SUBSCRIPTION_CENTS);
  assertEq('BANK_START_BALANCE - SUBSCRIPTION === BANK_END_BALANCE', BANK_START_BALANCE_CENTS - SUBSCRIPTION_CENTS, BANK_END_BALANCE_CENTS);
  assertEq('POOL_CONTRIBUTION * 2 === COMBINED_POOL', POOL_CONTRIBUTION_CENTS * 2, COMBINED_POOL_CENTS);
  assertEq('EMINEM_STREAMS + SHAKIRA_STREAMS === YOUR_TOTAL_STREAMS', EMINEM_STREAMS + SHAKIRA_STREAMS, YOUR_TOTAL_STREAMS);
  assertEq('YOUR_TOTAL_STREAMS + MARCUS_STREAMS === TOTAL_STREAMS', YOUR_TOTAL_STREAMS + MARCUS_STREAMS, TOTAL_STREAMS);
  assertEq('YOUR_SHARE_PCT + MARCUS_SHARE_PCT === 100', YOUR_SHARE_PCT + MARCUS_SHARE_PCT, 100);
  assertEq('EMINEM_PAYOUT + SHAKIRA_PAYOUT === YOUR_ARTISTS_TOTAL', EMINEM_PAYOUT_CENTS + SHAKIRA_PAYOUT_CENTS, YOUR_ARTISTS_TOTAL_CENTS);
  assertEq('SUPERSTAR_PAYOUT - POOL_CONTRIBUTION === DIVERTED_FROM_YOU', SUPERSTAR_PAYOUT_CENTS - POOL_CONTRIBUTION_CENTS, DIVERTED_FROM_YOU_CENTS);
  assertEq('YOUR_ARTISTS_TOTAL + SUPERSTAR_PAYOUT === COMBINED_POOL', YOUR_ARTISTS_TOTAL_CENTS + SUPERSTAR_PAYOUT_CENTS, COMBINED_POOL_CENTS);
  assertEq(
    'SPOTIFY_CUT + EMINEM_PAYOUT + SHAKIRA_PAYOUT + DIVERTED_FROM_YOU === SUBSCRIPTION',
    SPOTIFY_CUT_CENTS + EMINEM_PAYOUT_CENTS + SHAKIRA_PAYOUT_CENTS + DIVERTED_FROM_YOU_CENTS,
    SUBSCRIPTION_CENTS
  );
  assertEq(
    'Math.round(DIVERTED_FROM_YOU / POOL_CONTRIBUTION * 100) === 94',
    Math.round((DIVERTED_FROM_YOU_CENTS / POOL_CONTRIBUTION_CENTS) * 100),
    DIVERTED_PCT_OF_YOUR_POOL
  );
  assertEq('Math.floor(3600 / LOSE_YOURSELF_SECONDS) === 11', Math.floor(3600 / LOSE_YOURSELF_SECONDS), LOSE_YOURSELF_STREAMS_PER_HOUR);
  assertEq('Math.floor(3600 / VIRAL_POP_SECONDS) === 30', Math.floor(3600 / VIRAL_POP_SECONDS), VIRAL_POP_STREAMS_PER_HOUR);
  assertEq('LOSE_YOURSELF_SECONDS === 326 (5:26)', 5 * 60 + 26, LOSE_YOURSELF_SECONDS);
  assertEq('VIRAL_POP_SECONDS === 120 (2:00)', 2 * 60, VIRAL_POP_SECONDS);
  assertEq('FRIEND_TRACK_STREAMS < MIN_MONETIZED_STREAMS', FRIEND_TRACK_STREAMS < MIN_MONETIZED_STREAMS ? 1 : 0, 1);
}

// Run assertions at module load so invalid math fails immediately.
assertSpotifyMathValid();
