---
name: numerical-accuracy
description: Use when changing or testing floating-point calculations.
---

# Numerical Accuracy

## Implementation

- Preserve coefficient precision, arithmetic grouping, and accumulation
  order during refactors.
- For small `x`, use `Math.log1p(x)` for `log(1 + x)` and `Math.expm1(x)`
  for `exp(x) - 1`.
- Compute tiny upper tails directly with `chiSquareSurvival` or
  `regUpperGamma`. Subtracting a rounded CDF from one can erase the tail.
- Use log space when intermediate products risk overflow or underflow.
- Ensure iterative algorithms terminate even when convergence stalls.

## Verification

- Test endpoints, extreme inputs, and both sides of each affected branch.
- Check independent formulas or trusted reference values. Round trips
  alone can hide errors shared by a function and its inverse.
- Follow the repository's `test/numericalProperties.test.ts` for checks
  of monotonicity, continuity, probability bounds, and inverse identities.
- For tiny nonzero probabilities, set `absoluteTolerance: 0` in `assertClose`
  and choose a justified `relativeTolerance`. The default can accept zero.
- After arithmetic changes, compare old and new results on deterministic
  inputs. Report the largest discrepancy and the input that produced it.
