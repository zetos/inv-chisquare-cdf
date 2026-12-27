---
"inv-chisquare-cdf": patch
---

Improve inverse gamma and chi-square quantiles in both tails, including subnormal results. Correct probabilities for very small shapes and at zero. Avoid intermediate overflow and underflow in Pearson statistics and variance intervals, and reject sparse counts, mismatched totals, and invalid estimated-parameter counts.
