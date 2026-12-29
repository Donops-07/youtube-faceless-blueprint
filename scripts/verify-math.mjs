import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';

const FLIGHT_MATH_PATH = path.join(process.cwd(), 'src', 'data', 'flightMath.ts');

function loadFlightMathModule() {
  const source = fs.readFileSync(FLIGHT_MATH_PATH, 'utf8');
  const transpiled = ts.transpileModule(source, {
    fileName: FLIGHT_MATH_PATH,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      strict: true,
    },
  });

  const mod = {exports: {}};
  const sandbox = {
    module: mod,
    exports: mod.exports,
    require: () => {
      throw new Error('Unexpected runtime import inside flightMath.ts');
    },
    console,
  };
  vm.runInNewContext(transpiled.outputText, sandbox, {filename: FLIGHT_MATH_PATH});
  return mod.exports;
}

function main() {
  const math = loadFlightMathModule();
  math.assertFlightMathValid();

  const fmt = math.formatCents;
  const rows = [
    ['Fixed Cost Total', `${fmt(math.FIXED_COST_CENTS)} (${math.FIXED_COST_CENTS}¢)`],
    ['Avg Cost / Seat (180)', `${fmt(math.AVG_COST_PER_SEAT_CENTS)} (${math.AVG_COST_PER_SEAT_CENTS}¢)`],
    [
      'Flat Stress 180 × $140',
      `${fmt(math.FLAT_STRESS_TESTS.fullCabin180.revenueCents)} | P&L ${fmt(math.FLAT_STRESS_TESTS.fullCabin180.deltaCents, {showSign: true})}`,
    ],
    [
      'Flat Stress 153 × $140',
      `${fmt(math.FLAT_STRESS_TESTS.typicalLoad153.revenueCents)} | P&L ${fmt(math.FLAT_STRESS_TESTS.typicalLoad153.deltaCents, {showSign: true})}`,
    ],
    [
      'Break-Even Flat @ 153',
      `${fmt(math.FLAT_STRESS_TESTS.breakEvenFlat153Cents)} (${math.FLAT_STRESS_TESTS.breakEvenFlat153Cents}¢)`,
    ],
    [
      'After Bucket B (143 seats)',
      `${fmt(math.getRevenueAtSeatCount(143))} | P&L ${fmt(math.getProfitAtSeatCount(143), {showSign: true})}`,
    ],
    [
      'Seat #148 (5th Y)',
      `${fmt(math.getRevenueAtSeatCount(148))} | P&L ${fmt(math.getProfitAtSeatCount(148), {showSign: true})}`,
    ],
    [
      'Seat #149 (6th Y - Flip!)',
      `${fmt(math.getRevenueAtSeatCount(149))} | P&L ${fmt(math.getProfitAtSeatCount(149), {showSign: true})}`,
    ],
    [
      'Final (153 sold / 27 unsold)',
      `${fmt(math.getRevenueAtSeatCount(153))} | P&L ${fmt(math.getProfitAtSeatCount(153), {showSign: true})} (~${(math.PROFIT_MARGIN_PCT_TENTHS / 10).toFixed(1)}%)`,
    ],
    [
      '10 Y vs 45 Q Revenue Delta',
      `${fmt(math.getBucketByCode('Y').revenueCents)} vs ${fmt(math.getBucketByCode('Q').revenueCents)} (${fmt(math.Y_MINUS_Q_DELTA_CENTS, {showSign: true})})`,
    ],
  ];

  console.log('=== flightMath.ts Integer-Cent Verification ===');
  for (const [label, value] of rows) {
    console.log(`  [PASS] ${label.padEnd(28)} -> ${value}`);
  }
  console.log('PASS: All flightMath invariants verified (zero floating-point dollar math).');
}

main();
