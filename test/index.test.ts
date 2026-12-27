import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import * as api from 'inv-chisquare-cdf';

describe('public API', () => {
  it('exposes only the documented functions through the package entry point', () => {
    assert.deepStrictEqual(Object.keys(api), [
      'chiSquareCDF',
      'chiSquareGoodnessOfFit',
      'chiSquareStatistic',
      'chiSquareSurvival',
      'invChiSquareCDF',
      'invRegLowGamma',
      'logGamma',
      'normalVarianceConfidenceInterval',
      'regLowGamma',
    ]);
    for (const [name, value] of Object.entries(api)) {
      assert.strictEqual(typeof value, 'function', name);
    }
  });
});
