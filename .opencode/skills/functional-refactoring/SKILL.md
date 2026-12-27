---
name: functional-refactoring
description: Use when refactoring or reviewing mutation, loops, folds, or recursion.
---

# Functional Refactoring

Prefer pure functions and immutable data when they improve clarity.

## Choosing a Construct

- **Fold:** Prefer `reduce` when processing every element of an existing
  array with a simple accumulator.
- **Recursion:** Use only when you can establish a small maximum depth.
  Node.js does not guarantee tail-call optimization.
- **Loop:** Keep loops for convergence, input-dependent bounds, early
  exits, or calculations where repeated allocations are costly.

Avoid building ranges or copying state on every step just to remove mutation.
For examples of functional numerical algorithms, the `haskell/math-functions` package is a useful reference.

## Preserving Behavior

- Preserve evaluation order, initial values, index offsets, and early exits.
- Check sparse arrays: `reduce` skips holes that indexed loops visit.
- Preserve validation order, error messages, and boundary behavior.
- Check time, memory, and stack costs before changing the control flow.
- Load `numerical-accuracy` when changing floating-point calculations.
