/**
 * Margins at or above this read as healthy (green), below it as low (red).
 * Placeholder: each business sets its own threshold.
 */
export const TARGET_MARGIN = 0.25

/**
 * The sales goal: last year's sales for the same weeks, plus this growth.
 * Placeholder: each business sets its own (or loads goals from a table).
 */
export const TARGET_GROWTH = 0.1

/**
 * ABC (Pareto) cut-offs on cumulative sales share, best sellers first:
 * A until 80 %, B until 95 %, C for the rest. The classic split; each
 * business tunes it.
 */
export const ABC_LIMITS = { A: 0.8, B: 0.95 } as const
