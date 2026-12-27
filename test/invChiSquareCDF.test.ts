import assert from 'node:assert/strict';
import {describe, it} from 'node:test';

import {invChiSquareCDF} from '../src/invChiSquareCDF.js';
import {assertClose} from './assertClose.js';

describe('invChiSquareCDF', () => {
  it('returns the inverse chi-square CDF', () => {
    assertClose(invChiSquareCDF(0.05, 2), 0.10258658877510105);
    assertClose(invChiSquareCDF(0.95, 10), 18.307038053275143);
  });

  it('resolves both extreme tails', () => {
    // Invert the integer-shape Erlang CDF with high-precision arithmetic.
    assertClose(invChiSquareCDF(1e-15, 16), 0.10096138957660207);
    assertClose(invChiSquareCDF(1e-14, 14), 0.06788767122764313);
    const p = 1 - Number.EPSILON / 2;
    assertClose(invChiSquareCDF(p, 2), -2 * Math.log1p(-p));
  });

  it('returns a representable subnormal quantile for fractional degrees of freedom', () => {
    assertClose(invChiSquareCDF(0.025, 0.01), 4.37e-321, {
      absoluteTolerance: Number.MIN_VALUE,
    });
  });

  it('rejects non-numeric inputs', () => {
    assert.throws(
      () => invChiSquareCDF('Not a number' as unknown as number, 6),
      {message: 'The value in param "probability" is not an number.'},
    );
    assert.throws(
      () => invChiSquareCDF(true as unknown as number, 6),
      {message: 'The value in param "probability" is not an number.'},
    );
    assert.throws(
      () => invChiSquareCDF(0.05, 'Not a number' as unknown as number),
      {message: 'The value in param "degreeOfFreedom" is not an number.'},
    );
  });

  it('rejects values outside the valid domain', () => {
    for (const probability of [0, -1, 1, 666]) {
      assert.throws(
        () => invChiSquareCDF(probability, 2),
        {message: 'The number in param "probability" must lie in the interval [0 1].'},
      );
    }

    for (const degreeOfFreedom of [0, -2]) {
      assert.throws(
        () => invChiSquareCDF(0.05, degreeOfFreedom),
        {message: 'The number in param "degreeOfFreedom" must be greater than 0.'},
      );
    }
  });
});
