// State-machine, boundary, and serialization invariant tests for us-ss-breakeven.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const SSCalc = require('../calc.js');

// 1. Parameter clamping & corrupt input resilience
const corrupt = SSCalc.normalizeParams({
  pia: 'NaN',
  horizon: 999,
  realReturn: -5,
  spousal: 1,
  spousePia: 99999,
  primaryEndAge: 12,
  spouseEndAge: 140
});
assert.equal(corrupt.pia, 2500);
assert.equal(corrupt.horizon, 100);
assert.equal(corrupt.realReturn, 0);
assert.equal(corrupt.spousal, true);
assert.equal(corrupt.spousePia, 5000);
assert.equal(corrupt.primaryEndAge, 70);
assert.equal(corrupt.spouseEndAge, 100);

// 2. Monotonicity of cumulative series across all months
for (const spousal of [false, true]) {
  for (const ret of [0, 3.5, 8]) {
    const sim = SSCalc.simulate({
      pia: 2800,
      horizon: 90,
      realReturn: ret,
      spousal,
      spousePia: 900,
      primaryEndAge: 80,
      spouseEndAge: 92
    });
    for (const age of SSCalc.CLAIM_AGES) {
      const arr = sim.series[age];
      assert.equal(arr[0], 0);
      for (let m = 1; m < arr.length; m++) {
        assert.ok(Number.isFinite(arr[m]) && arr[m] >= arr[m - 1], `Non-monotonic at age ${age} month ${m}`);
      }
    }
  }
}

// 3. Serialization round-trip
const saved = { schemaVersion: 1, ...SSCalc.normalizeParams({ pia: 3250, horizon: 84, realReturn: 2.5, spousal: true, spousePia: 1100, primaryEndAge: 79, spouseEndAge: 91 }) };
const restored = SSCalc.normalizeParams(JSON.parse(JSON.stringify(saved)));
assert.deepEqual(restored, {
  pia: 3250,
  horizon: 84,
  realReturn: 2.5,
  spousal: true,
  spousePia: 1100,
  primaryEndAge: 79,
  spouseEndAge: 91
});

console.log('PASS state-test: clamping, monotonicity, and round-trip invariants verified.');
