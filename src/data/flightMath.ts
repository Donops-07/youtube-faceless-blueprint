export type FareBucketCode = 'Q' | 'K' | 'M' | 'B' | 'Y' | 'UNSOLD';
export type ActiveFareBucketCode = Exclude<FareBucketCode, 'UNSOLD'>;

export interface FixedCostItem {
  readonly id: 'fuel' | 'crew' | 'leaseMaintenance' | 'airportHandling' | 'navOverhead';
  readonly label: string;
  readonly shortLabel: string;
  readonly sharePct: number;
  readonly amountCents: number;
}

export interface FareBucket {
  readonly code: FareBucketCode;
  readonly label: string;
  readonly dayStart: number;
  readonly dayEnd: number;
  readonly seats: number;
  readonly seatStartIndex: number; // 1-based inclusive
  readonly seatEndIndex: number; // 1-based inclusive
  readonly priceCents: number;
  readonly revenueCents: number;
  readonly cumulativeSeats: number;
  readonly cumulativeRevenueCents: number;
  readonly pnlCents: number;
  readonly color: string;
}

export interface FlatStressTest {
  readonly id: 'fullCabin180' | 'typicalLoad153';
  readonly label: string;
  readonly seats: number;
  readonly fareCents: number;
  readonly revenueCents: number;
  readonly deltaCents: number;
}

export const TOTAL_SEATS = 180;
export const SEAT_ROWS = 30;
export const SEAT_COLUMNS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;
export const HOOK_SEAT_CHEAP = '14A';
export const HOOK_SEAT_EXPENSIVE = '14B';

export const FIXED_COST_CENTS = 3_240_000; // $32,400.00
export const AVG_COST_PER_SEAT_CENTS = 18_000; // $180.00
export const FLAT_FARE_CENTS = 14_000; // $140.00
export const HIGH_FARE_CENTS = 68_000; // $680.00

export const FIXED_COST_ITEMS: readonly FixedCostItem[] = [
  {
    id: 'fuel',
    label: 'Fuel',
    shortLabel: 'Fuel',
    sharePct: 35,
    amountCents: 1_134_000,
  },
  {
    id: 'crew',
    label: 'Crew',
    shortLabel: 'Crew',
    sharePct: 25,
    amountCents: 810_000,
  },
  {
    id: 'leaseMaintenance',
    label: 'Lease & Maintenance',
    shortLabel: 'Lease & Maint.',
    sharePct: 23,
    amountCents: 745_200,
  },
  {
    id: 'airportHandling',
    label: 'Airport, Gate & Handling',
    shortLabel: 'Airport & Gate',
    sharePct: 11,
    amountCents: 356_400,
  },
  {
    id: 'navOverhead',
    label: 'Navigation, Insurance & Overhead',
    shortLabel: 'Nav & Insurance',
    sharePct: 6,
    amountCents: 194_400,
  },
] as const;

export const FLAT_STRESS_TESTS: {
  readonly fullCabin180: FlatStressTest;
  readonly typicalLoad153: FlatStressTest;
  readonly breakEvenFlat153Cents: number;
} = {
  fullCabin180: {
    id: 'fullCabin180',
    label: '180 seats × $140',
    seats: 180,
    fareCents: FLAT_FARE_CENTS,
    revenueCents: 2_520_000,
    deltaCents: -720_000,
  },
  typicalLoad153: {
    id: 'typicalLoad153',
    label: '153 seats × $140',
    seats: 153,
    fareCents: FLAT_FARE_CENTS,
    revenueCents: 2_142_000,
    deltaCents: -1_098_000,
  },
  breakEvenFlat153Cents: Math.round(FIXED_COST_CENTS / 153), // 21176 (~$211.76)
};

export const DILUTION_PENALTY_CENTS = FLAT_FARE_CENTS - HIGH_FARE_CENTS; // -54000 (-$540.00)

export const FARE_BUCKETS: readonly FareBucket[] = [
  {
    code: 'Q',
    label: 'Deep Discount',
    dayStart: -90,
    dayEnd: -45,
    seats: 45,
    seatStartIndex: 1,
    seatEndIndex: 45,
    priceCents: 14_000,
    revenueCents: 630_000,
    cumulativeSeats: 45,
    cumulativeRevenueCents: 630_000,
    pnlCents: -2_610_000,
    color: '#38BDF8',
  },
  {
    code: 'K',
    label: 'Saver Fare',
    dayStart: -45,
    dayEnd: -21,
    seats: 50,
    seatStartIndex: 46,
    seatEndIndex: 95,
    priceCents: 17_500,
    revenueCents: 875_000,
    cumulativeSeats: 95,
    cumulativeRevenueCents: 1_505_000,
    pnlCents: -1_735_000,
    color: '#22D3EE',
  },
  {
    code: 'M',
    label: 'Standard',
    dayStart: -21,
    dayEnd: -10,
    seats: 30,
    seatStartIndex: 96,
    seatEndIndex: 125,
    priceCents: 23_000,
    revenueCents: 690_000,
    cumulativeSeats: 125,
    cumulativeRevenueCents: 2_195_000,
    pnlCents: -1_045_000,
    color: '#60A5FA',
  },
  {
    code: 'B',
    label: 'Flexible',
    dayStart: -10,
    dayEnd: -3,
    seats: 18,
    seatStartIndex: 126,
    seatEndIndex: 143,
    priceCents: 36_000,
    revenueCents: 648_000,
    cumulativeSeats: 143,
    cumulativeRevenueCents: 2_843_000,
    pnlCents: -397_000,
    color: '#F59E0B',
  },
  {
    code: 'Y',
    label: 'Last-Minute Full',
    dayStart: -3,
    dayEnd: 0,
    seats: 10,
    seatStartIndex: 144,
    seatEndIndex: 153,
    priceCents: 68_000,
    revenueCents: 680_000,
    cumulativeSeats: 153,
    cumulativeRevenueCents: 3_523_000,
    pnlCents: 283_000,
    color: '#FBBF24',
  },
  {
    code: 'UNSOLD',
    label: 'Spoiled (Empty)',
    dayStart: 0,
    dayEnd: 0,
    seats: 27,
    seatStartIndex: 154,
    seatEndIndex: 180,
    priceCents: 0,
    revenueCents: 0,
    cumulativeSeats: 180,
    cumulativeRevenueCents: 3_523_000,
    pnlCents: 283_000,
    color: '#1E293B',
  },
] as const;

export const ACTIVE_FARE_BUCKETS: readonly FareBucket[] = FARE_BUCKETS.filter(
  (b) => b.code !== 'UNSOLD'
);

export const SOLD_SEATS = 153;
export const UNSOLD_SEATS = 27;
export const BREAK_EVEN_SEAT_NUMBER = 149;

export const SEAT_143_REVENUE_CENTS = 2_843_000;
export const SEAT_143_PNL_CENTS = -397_000;
export const SEAT_148_REVENUE_CENTS = 3_183_000;
export const SEAT_148_PNL_CENTS = -57_000;
export const SEAT_149_REVENUE_CENTS = 3_251_000;
export const SEAT_149_PNL_CENTS = 11_000;
export const SEAT_153_REVENUE_CENTS = 3_523_000;
export const SEAT_153_PNL_CENTS = 283_000;

// Exact integer tenths of a percent: 283000 / 3523000 = 8.0329% -> 8.0%
export const PROFIT_MARGIN_PCT_TENTHS = 80;
export const Y_MINUS_Q_DELTA_CENTS = 50_000; // +$500.00

export function getBucketByCode(code: FareBucketCode): FareBucket {
  const found = FARE_BUCKETS.find((b) => b.code === code);
  if (!found) {
    throw new Error(`Unknown fare bucket code: ${code}`);
  }
  return found;
}

export function getBucketForSeatIndex(seatNum1Based: number): FareBucketCode {
  if (seatNum1Based < 1 || seatNum1Based > TOTAL_SEATS) {
    return 'UNSOLD';
  }
  for (const bucket of FARE_BUCKETS) {
    if (seatNum1Based >= bucket.seatStartIndex && seatNum1Based <= bucket.seatEndIndex) {
      return bucket.code;
    }
  }
  return 'UNSOLD';
}

export function getRevenueAtSeatCount(soldSeats: number): number {
  const clamped = Math.max(0, Math.min(SOLD_SEATS, Math.floor(soldSeats)));
  let remaining = clamped;
  let revenueCents = 0;

  for (const bucket of ACTIVE_FARE_BUCKETS) {
    if (remaining <= 0) {
      break;
    }
    const take = Math.min(remaining, bucket.seats);
    revenueCents += take * bucket.priceCents;
    remaining -= take;
  }

  return revenueCents;
}

export function getProfitAtSeatCount(soldSeats: number): number {
  return getRevenueAtSeatCount(soldSeats) - FIXED_COST_CENTS;
}

export function formatCents(
  cents: number,
  options?: {
    readonly showSign?: boolean;
    readonly showDecimals?: boolean;
  }
): string {
  if (!Number.isFinite(cents)) {
    throw new Error(`formatCents received non-finite value: ${String(cents)}`);
  }
  const intCents = Math.round(cents);
  const abs = Math.abs(intCents);
  const showDecimals = options?.showDecimals ?? true;
  const showSign = options?.showSign ?? false;

  const dollars = Math.floor(abs / 100);
  const rem = String(abs % 100).padStart(2, '0');
  const sign = intCents < 0 ? '-' : showSign && intCents > 0 ? '+' : '';

  if (!showDecimals && abs % 100 === 0) {
    return `${sign}$${dollars.toLocaleString('en-US')}`;
  }
  if (!showDecimals) {
    const roundedDollars = Math.round(abs / 100);
    return `${sign}$${roundedDollars.toLocaleString('en-US')}`;
  }
  return `${sign}$${dollars.toLocaleString('en-US')}.${rem}`;
}

export function getSeatLabelFromNumber(seatNum1Based: number): string {
  const clamped = Math.max(1, Math.min(TOTAL_SEATS, Math.floor(seatNum1Based)));
  const zeroIdx = clamped - 1;
  const row = Math.floor(zeroIdx / 6) + 1;
  const col = SEAT_COLUMNS[zeroIdx % 6] ?? 'A';
  return `${row}${col}`;
}

function assertInteger(value: number, name: string): void {
  if (!Number.isInteger(value)) {
    throw new Error(`Flight math invariant failed: ${name} must be an integer, got ${String(value)}`);
  }
}

function assertEqual(actual: number, expected: number, name: string): void {
  if (actual !== expected) {
    throw new Error(
      `Flight math invariant failed: ${name} expected ${String(expected)}, got ${String(actual)}`
    );
  }
}

export function assertFlightMathValid(): void {
  assertInteger(TOTAL_SEATS, 'TOTAL_SEATS');
  assertEqual(SEAT_ROWS * SEAT_COLUMNS.length, TOTAL_SEATS, 'SEAT_ROWS * SEAT_COLUMNS.length');
  assertInteger(FIXED_COST_CENTS, 'FIXED_COST_CENTS');
  assertEqual(FIXED_COST_CENTS, 3_240_000, 'FIXED_COST_CENTS');

  let costSum = 0;
  let pctSum = 0;
  for (const item of FIXED_COST_ITEMS) {
    assertInteger(item.amountCents, `cost.${item.id}.amountCents`);
    assertInteger(item.sharePct, `cost.${item.id}.sharePct`);
    costSum += item.amountCents;
    pctSum += item.sharePct;
  }
  assertEqual(costSum, FIXED_COST_CENTS, 'sum(FIXED_COST_ITEMS.amountCents)');
  assertEqual(pctSum, 100, 'sum(FIXED_COST_ITEMS.sharePct)');
  assertEqual(FIXED_COST_CENTS / TOTAL_SEATS, AVG_COST_PER_SEAT_CENTS, 'FIXED_COST_CENTS / TOTAL_SEATS');

  // Flat-price stress tests
  const full180 = FLAT_STRESS_TESTS.fullCabin180;
  assertEqual(full180.seats * full180.fareCents, 2_520_000, '180 * $140');
  assertEqual(full180.revenueCents, 2_520_000, 'full180.revenueCents');
  assertEqual(full180.revenueCents - FIXED_COST_CENTS, full180.deltaCents, 'full180.deltaCents');
  assertEqual(full180.deltaCents, -720_000, 'full180.deltaCents === -720000');

  const typ153 = FLAT_STRESS_TESTS.typicalLoad153;
  assertEqual(typ153.seats * typ153.fareCents, 2_142_000, '153 * $140');
  assertEqual(typ153.revenueCents, 2_142_000, 'typ153.revenueCents');
  assertEqual(typ153.revenueCents - FIXED_COST_CENTS, typ153.deltaCents, 'typ153.deltaCents');
  assertEqual(typ153.deltaCents, -1_098_000, 'typ153.deltaCents === -1098000');

  assertEqual(
    FLAT_STRESS_TESTS.breakEvenFlat153Cents,
    21_176,
    'Math.round(FIXED_COST_CENTS / 153)'
  );
  assertEqual(DILUTION_PENALTY_CENTS, -54_000, 'DILUTION_PENALTY_CENTS');

  // Fare buckets verification
  let cumSeats = 0;
  let cumRev = 0;
  let soldSeats = 0;
  let unsoldSeats = 0;

  for (const bucket of FARE_BUCKETS) {
    assertInteger(bucket.seats, `bucket.${bucket.code}.seats`);
    assertInteger(bucket.priceCents, `bucket.${bucket.code}.priceCents`);
    assertInteger(bucket.revenueCents, `bucket.${bucket.code}.revenueCents`);
    assertInteger(bucket.cumulativeRevenueCents, `bucket.${bucket.code}.cumulativeRevenueCents`);
    assertInteger(bucket.pnlCents, `bucket.${bucket.code}.pnlCents`);

    assertEqual(bucket.seats * bucket.priceCents, bucket.revenueCents, `bucket.${bucket.code}.revenueCents`);
    assertEqual(bucket.seatStartIndex, cumSeats + 1, `bucket.${bucket.code}.seatStartIndex`);
    cumSeats += bucket.seats;
    cumRev += bucket.revenueCents;
    assertEqual(bucket.seatEndIndex, cumSeats, `bucket.${bucket.code}.seatEndIndex`);
    assertEqual(bucket.cumulativeSeats, cumSeats, `bucket.${bucket.code}.cumulativeSeats`);
    assertEqual(bucket.cumulativeRevenueCents, cumRev, `bucket.${bucket.code}.cumulativeRevenueCents`);
    assertEqual(bucket.pnlCents, cumRev - FIXED_COST_CENTS, `bucket.${bucket.code}.pnlCents`);

    if (bucket.code === 'UNSOLD') {
      unsoldSeats += bucket.seats;
    } else {
      soldSeats += bucket.seats;
    }
  }

  assertEqual(cumSeats, TOTAL_SEATS, 'sum(bucket.seats)');
  assertEqual(soldSeats, SOLD_SEATS, 'SOLD_SEATS');
  assertEqual(unsoldSeats, UNSOLD_SEATS, 'UNSOLD_SEATS');

  // Exact seat-level milestone checks
  assertEqual(getRevenueAtSeatCount(143), SEAT_143_REVENUE_CENTS, 'rev@143');
  assertEqual(getProfitAtSeatCount(143), SEAT_143_PNL_CENTS, 'pnl@143');
  assertEqual(getRevenueAtSeatCount(148), SEAT_148_REVENUE_CENTS, 'rev@148');
  assertEqual(getProfitAtSeatCount(148), SEAT_148_PNL_CENTS, 'pnl@148');
  assertEqual(getRevenueAtSeatCount(149), SEAT_149_REVENUE_CENTS, 'rev@149');
  assertEqual(getProfitAtSeatCount(149), SEAT_149_PNL_CENTS, 'pnl@149');
  assertEqual(getRevenueAtSeatCount(153), SEAT_153_REVENUE_CENTS, 'rev@153');
  assertEqual(getProfitAtSeatCount(153), SEAT_153_PNL_CENTS, 'pnl@153');

  // Confirm #149 is the exact first seat crossing >= 0
  if (!(getProfitAtSeatCount(148) < 0 && getProfitAtSeatCount(149) > 0)) {
    throw new Error('Flight math invariant failed: seat #149 must be the exact break-even flip.');
  }

  // Bucket Y vs Q shock comparison
  const bucketQ = getBucketByCode('Q');
  const bucketY = getBucketByCode('Y');
  assertEqual(bucketY.revenueCents - bucketQ.revenueCents, Y_MINUS_Q_DELTA_CENTS, 'Y.rev - Q.rev');

  // Confirm margin rounds cleanly to 8.0%
  assertEqual(Math.round((SEAT_153_PNL_CENTS * 1000) / SEAT_153_REVENUE_CENTS), PROFIT_MARGIN_PCT_TENTHS, 'marginPctTenths');
}

// Validate immediately on import
assertFlightMathValid();
