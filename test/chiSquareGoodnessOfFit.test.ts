import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import fc from 'fast-check';

import { chiSquareSurvival } from '../src/chiSquareCDF.js';
import {
  chiSquareGoodnessOfFit,
  chiSquareStatistic,
} from '../src/chiSquareGoodnessOfFit.js';
import { assertClose } from './assertClose.js';

describe('chiSquareStatistic', () => {
  it('calculates Pearson statistics for non-negative frequencies', () => {
    assertClose(chiSquareStatistic([8, 9, 11], [10, 10, 10]), 0.6);
    assertClose(chiSquareStatistic([0.5, 1.5], [1, 1]), 0.5);
    assert.strictEqual(chiSquareStatistic([1, 2, 3], [1, 2, 3]), 0);
  });

  it('accepts a single category without requiring matching totals', () => {
    assert.strictEqual(chiSquareStatistic([2], [1]), 1);
  });

  it('returns the expected count for a zero observation at any scale', () => {
    fc.assert(
      fc.property(
        fc.double({ min: Number.MIN_VALUE, max: Number.MAX_VALUE, noNaN: true }),
        (expected) => {
          assertClose(chiSquareStatistic([0], [expected]), expected, {
            absoluteTolerance: 0,
            relativeTolerance: 5e-15,
          });
        },
      ),
      {
        numRuns: 200,
        examples: [
          [Number.MIN_VALUE],
          [1e-200],
          [1e-160],
          [1e200],
          [Number.MAX_VALUE],
        ],
      },
    );
  });

  it('rejects sparse arrays in both public functions', () => {
    const sparseCounts = fc
      .sparseArray(fc.integer({ min: 1, max: 1000 }), {
        minNumElements: 1,
        maxLength: 20,
      })
      .filter((counts) => Object.keys(counts).length < counts.length);

    fc.assert(
      fc.property(sparseCounts, (sparse) => {
        const dense = Array.from(sparse, (count) => count ?? 1);
        for (const calculate of [chiSquareStatistic, chiSquareGoodnessOfFit]) {
          assert.throws(() => calculate(sparse, dense), {
            message: 'Every observed value must be finite and non-negative.',
          });
          assert.throws(() => calculate(dense, sparse), {
            message: 'Every expected value must be finite and greater than 0.',
          });
        }
      }),
    );
  });

  it('is non-negative, reversal invariant, and homogeneous', () => {
    const frequenciesArbitrary = fc.array(
      fc.record({
        observed: fc.double({ min: 0, max: 1e4, noNaN: true }),
        expected: fc.double({ min: 1e-3, max: 1e4, noNaN: true }),
      }),
      { minLength: 1, maxLength: 20 },
    );

    fc.assert(
      fc.property(
        frequenciesArbitrary,
        fc.double({ min: 0.1, max: 10, noNaN: true }),
        (frequencies, scale) => {
          const observed = frequencies.map(({ observed: value }) => value);
          const expected = frequencies.map(({ expected: value }) => value);
          const statistic = chiSquareStatistic(observed, expected);
          const reversed = chiSquareStatistic(
            observed.toReversed(),
            expected.toReversed(),
          );
          const scaled = chiSquareStatistic(
            observed.map((value) => scale * value),
            expected.map((value) => scale * value),
          );

          assert.ok(statistic >= 0);
          assertClose(reversed, statistic, {
            absoluteTolerance: 1e-12,
            relativeTolerance: 1e-14,
          });
          assertClose(scaled, scale * statistic, {
            absoluteTolerance: 1e-12,
            relativeTolerance: 1e-14,
          });
        },
      ),
      { numRuns: 200 },
    );
  });

  it('rejects invalid arrays', () => {
    assert.throws(
      () =>
        chiSquareStatistic('not an array' as unknown as readonly number[], [1]),
      { message: 'The observed and expected values must be arrays.' },
    );
    assert.throws(() => chiSquareStatistic([], []), {
      message: 'The observed and expected arrays must not be empty.',
    });
    assert.throws(() => chiSquareStatistic([1, 2], [1]), {
      message: 'The observed and expected arrays must have the same length.',
    });
  });

  it('rejects invalid observed and expected values', () => {
    for (const observed of [[-1], [Infinity], [Number.NaN]]) {
      assert.throws(() => chiSquareStatistic(observed, [1]), {
        message: 'Every observed value must be finite and non-negative.',
      });
    }

    for (const expected of [[0], [-1], [Infinity], [Number.NaN]]) {
      assert.throws(() => chiSquareStatistic([1], expected), {
        message: 'Every expected value must be finite and greater than 0.',
      });
    }
  });
});

describe('chiSquareGoodnessOfFit', () => {
  const observed = [8, 9, 11, 10, 12, 10];
  const expected = [10, 10, 10, 10, 10, 10];

  it('returns the statistic, default degrees of freedom, and p-value', () => {
    const result = chiSquareGoodnessOfFit(observed, expected);

    assert.strictEqual(result.statistic, 1);
    assert.strictEqual(result.degreesOfFreedom, 5);
    assertClose(result.pValue, 0.9625657732472964);
  });

  it('matches the closed form for three equally likely categories', () => {
    const counts = fc
      .integer({ min: 1, max: 500 })
      .chain((n) => fc.integer({ min: 0, max: n }).map((k) => ({ n, k })));

    fc.assert(
      fc.property(counts, ({ n, k }) => {
        const result = chiSquareGoodnessOfFit([n + k, n - k, n], [n, n, n]);
        assert.strictEqual(result.degreesOfFreedom, 2);
        assertClose(result.statistic, (2 * k ** 2) / n);
        assertClose(result.pValue, Math.exp(-(k ** 2) / n), {
          absoluteTolerance: 0,
          relativeTolerance: 2e-13,
        });
      }),
      { numRuns: 200, examples: [[{ n: 500, k: 500 }]] },
    );
  });

  it('subtracts estimated parameters from the degrees of freedom', () => {
    const result = chiSquareGoodnessOfFit(observed, expected, {
      estimatedParameters: 2,
    });

    assert.strictEqual(result.degreesOfFreedom, 3);
    assertClose(result.pValue, chiSquareSurvival(result.statistic, 3));
  });

  it('accepts explicit fractional degrees of freedom', () => {
    const result = chiSquareGoodnessOfFit(observed, expected, {
      degreesOfFreedom: 2.5,
    });

    assert.strictEqual(result.degreesOfFreedom, 2.5);
    assertClose(result.pValue, chiSquareSurvival(result.statistic, 2.5));
  });

  it('allows floating-point summation error in count totals', () => {
    const result = chiSquareGoodnessOfFit([1, 0, 0], [1 / 3, 1 / 3, 1 / 3]);

    assert.strictEqual(result.degreesOfFreedom, 2);
    assert.ok(Number.isFinite(result.statistic));
  });

  it('distinguishes matching and mismatched totals when both sums overflow', () => {
    const counts = fc.array(
      fc.double({ min: 1e308, max: Number.MAX_VALUE, noNaN: true }),
      { minLength: 2, maxLength: 10 },
    );

    fc.assert(
      fc.property(counts, (observed) => {
        const exact = chiSquareGoodnessOfFit(observed, observed);
        assert.strictEqual(exact.statistic, 0);
        assert.strictEqual(exact.pValue, 1);

        const fit = chiSquareGoodnessOfFit(observed, observed.toReversed());
        assert.ok(fit.pValue >= 0 && fit.pValue <= 1);

        // Even two minimum counts still overflow when summed after scaling.
        const reduced = observed.map((count) => count * 0.9);
        assert.throws(
          () => chiSquareGoodnessOfFit(observed, reduced),
          /total matches/,
        );
      }),
      { examples: [[[1e308, 1e308]]] },
    );
  });

  it('rejects inputs that are not category counts with matching totals', () => {
    assert.throws(
      () => chiSquareGoodnessOfFit([1, 1], [1e308, 1e308]),
      /total matches/,
    );
    assert.throws(
      () => chiSquareGoodnessOfFit([0, 0], [1e-20, 1e-20]),
      /total matches/,
    );
    assert.throws(() => chiSquareGoodnessOfFit([1], [1]), {
      message: 'Goodness-of-fit testing requires at least two categories.',
    });
    assert.throws(() => chiSquareGoodnessOfFit([0.5, 1.5], [1, 1]), {
      message: 'Every observed count must be an integer.',
    });
    assert.throws(() => chiSquareGoodnessOfFit([2, 2], [1, 1]), {
      message:
        'Expected values must be counts whose total matches the observed total; relative weights are not scaled automatically.',
    });
  });

  it('rejects invalid degrees-of-freedom options', () => {
    for (const estimatedParameters of [
      -1,
      0.5,
      Infinity,
      null as unknown as number,
    ]) {
      assert.throws(
        () =>
          chiSquareGoodnessOfFit(observed, expected, {
            estimatedParameters,
          }),
        {
          message:
            'The number of estimated parameters must be a non-negative integer.',
        },
      );
    }

    assert.throws(
      () =>
        chiSquareGoodnessOfFit([1, 1], [1, 1], {
          estimatedParameters: 1,
        }),
      { message: 'The resulting degrees of freedom must be greater than 0.' },
    );

    for (const degreesOfFreedom of [0, -1, Infinity]) {
      assert.throws(
        () => chiSquareGoodnessOfFit(observed, expected, { degreesOfFreedom }),
        { message: 'The explicit degrees of freedom must be greater than 0.' },
      );
    }

    assert.throws(
      () =>
        chiSquareGoodnessOfFit(observed, expected, {
          estimatedParameters: 1,
          degreesOfFreedom: 4,
        } as unknown as Parameters<typeof chiSquareGoodnessOfFit>[2]),
      {
        message:
          'Provide either "estimatedParameters" or "degreesOfFreedom", not both.',
      },
    );
    assert.throws(
      () =>
        chiSquareGoodnessOfFit(
          observed,
          expected,
          null as unknown as Parameters<typeof chiSquareGoodnessOfFit>[2],
        ),
      { message: 'The degrees-of-freedom options must be an object.' },
    );
  });
});
