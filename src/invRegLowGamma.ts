import { logGamma, logGamma1pOverX, SMALL_SHAPE } from './logGamma.js';
import { regLowGamma, regUpperGamma } from './regLowGamma.js';

const HALLEY_ITERATIONS = 12;
const BISECTION_ITERATIONS = 52;

/**
 * Approximates the inverse of the lower regularized incomplete gamma function.
 *
 * For `0 < p < 1`, returns `x` such that `regLowGamma(a, x)` is approximately
 * `p`. Values of `p <= 0` return 0; values of `p >= 1` return a finite upper
 * sentinel because the mathematical inverse approaches infinity.
 *
 * @param p - Regularized probability. Use a value between 0 and 1 for an inverse.
 * @param a - Positive shape parameter of the gamma function.
 * @returns The approximate inverse value for `p`, or the boundary value described above.
 * @throws {Error} If an argument is not a number or is `NaN`.
 *
 * @example
 * ```js
 * import { invRegLowGamma } from 'inv-chisquare-cdf';
 *
 * const x = invRegLowGamma(0.5, 2); // ~1.678346990016661
 * ```
 */
export function invRegLowGamma(p: number, a: number): number {
  if (typeof p !== 'number' || Number.isNaN(p)) {
    throw new Error('The value in param "p" is not an number.');
  }

  if (typeof a !== 'number' || Number.isNaN(a)) {
    throw new Error('The value in param "a" is not an number.');
  }

  if (p >= 1) {
    return Math.max(100, a + 100 * Math.sqrt(a));
  }

  if (p <= 0 || a === 0) {
    return 0;
  }

  if (a === 1) return -Math.log1p(-p);

  const logGammaOfA = logGamma(a);
  let x = initialEstimate(p, a, logGammaOfA);

  // The omitted relative correction is O(x). Refinement here can overflow
  // both the density and its logarithmic derivative for subnormal quantiles.
  if (x < Number.EPSILON) return x;

  const a1 = a - 1;
  const logMode = a > 1 ? Math.log(a1) : 0;
  const peakDensity = a > 1 ? Math.exp(a1 * (logMode - 1) - logGammaOfA) : 1;
  let lower = 0;
  let upper = Infinity;

  const limit = HALLEY_ITERATIONS + BISECTION_ITERATIONS;
  for (let iteration = 0; iteration < limit; iteration++) {
    const error =
      p > 0.5 ? 1 - p - regUpperGamma(a, x) : regLowGamma(a, x) - p;
    if (error === 0) return x;

    if (error < 0) lower = x;
    else upper = x;

    // Try Halley's method first. If it leaves the bracket or stalls in a
    // distant tail, expand the bracket or bisect it to guarantee progress.
    if (iteration < HALLEY_ITERATIONS) {
      const density =
        a > 1
          ? peakDensity * Math.exp(-(x - a1) + a1 * (Math.log(x) - logMode))
          : Math.exp(-x + a1 * Math.log(x) - logGammaOfA);
      const correction = error / density;
      const step =
        correction / (1 - 0.5 * Math.min(1, correction * (a1 / x - 1)));
      const candidate = x - step;
      if (Math.abs(step) < 1e-8 * x) return candidate;
      if (candidate > lower && candidate < upper) {
        x = candidate;
        continue;
      }
    }

    const midpoint = upper === Infinity ? 2 * x : lower + (upper - lower) / 2;
    if (midpoint === x) return x;
    x = midpoint;
  }

  return x;
}

function initialEstimate(p: number, a: number, logGammaOfA: number): number {
  if (a > 1) {
    const t = Math.sqrt(-2 * Math.log(Math.min(p, 1 - p)));
    const approximation =
      (p < 0.5 ? -1 : 1) *
      ((2.30753 + t * 0.27061) / (1 + t * (0.99229 + t * 0.04481)) - t);
    const estimate =
      a * (1 - 1 / (9 * a) - approximation / (3 * Math.sqrt(a))) ** 3;
    if (estimate >= 0.1 * a) return estimate;
  } else {
    const threshold = 1 - a * (0.253 + a * 0.12);
    if (p >= threshold) return 1 - Math.log((1 - p) / (1 - threshold));
  }

  // Invert P(a, x) ~ x^a / Gamma(1 + a) in log space.
  return a < SMALL_SHAPE
    ? Math.exp(Math.log(p) / a + logGamma1pOverX(a))
    : Math.exp((Math.log(p) + logGammaOfA + Math.log(a)) / a);
}
