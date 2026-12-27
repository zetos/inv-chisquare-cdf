import assert from 'node:assert/strict';
import {describe, it} from 'node:test';

import {invRegLowGamma} from '../src/invRegLowGamma.js';
import {assertClose} from './assertClose.js';

describe('invRegLowGamma', () => {
  it('returns the inverse lower regularized incomplete gamma function', () => {
    assertClose(invRegLowGamma(0.5, 5.75), 5.420322349497806);
    assertClose(invRegLowGamma(0.5, 2), 1.678346990016661);
    assertClose(invRegLowGamma(0.5, 0.666), 0.3759413598815398);
    assert.strictEqual(invRegLowGamma(Number.MIN_VALUE, 0.5), 0);
  });

  it('returns zero or a finite sentinel at and beyond the probability bounds', () => {
    assert.strictEqual(invRegLowGamma(-1, 2), 0);
    assert.strictEqual(invRegLowGamma(0, 2), 0);
    assertClose(invRegLowGamma(1, 5), 228.60679774997897);
    assertClose(invRegLowGamma(5, 0), 100);
  });

  it('inverts extreme probabilities across shape scales', () => {
    // Reference values from scipy.special.gammaincinv.
    for (const [p, a, expected] of [
      [1e-100, 5, 2.6051710846973624e-20],
      [1e-178, 500, 99.66657834652558],
      [1e-300, 500, 51.63284908792161],
      [1 - Number.EPSILON / 2, 5, 49.22743194583805],
      [1 - Number.EPSILON, 1e-18, 2.07286856982216e-97],
      [1 - 2 ** -24, 1e-8, 0.001449943202395999],
    ] as const) {
      assertClose(invRegLowGamma(p, a), expected, {
        absoluteTolerance: 0,
        relativeTolerance: 1e-10,
      });
    }
  });

  it('rejects non-numeric inputs', () => {
    assert.throws(
      () => invRegLowGamma('Not a number' as unknown as number, 6),
      {message: 'The value in param "p" is not an number.'},
    );
    assert.throws(
      () => invRegLowGamma(6, 'Not a number' as unknown as number),
      {message: 'The value in param "a" is not an number.'},
    );
  });
});
