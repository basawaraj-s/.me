/**
 * Creates a cubic-bezier easing evaluator for motion transitions.
 *
 * @param {number} x1 - First control point's x coordinate.
 * @param {number} y1 - First control point's y coordinate.
 * @param {number} x2 - Second control point's x coordinate.
 * @param {number} y2 - Second control point's y coordinate.
 * @returns {(progress: number) => number} A normalized easing function.
 */
export function cubicBezier(x1, y1, x2, y2) {
  /** @param {number} t - Normalized transition progress. */
  return function (t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let u = t;
    for (let i = 0; i < 8; i++) {
      const x = (3 * (1 - u) * (1 - u) * u * x1) + (3 * (1 - u) * u * u * x2) + (u * u * u);
      const dx = (3 * (1 - u) * (1 - u) * x1) + (6 * (1 - u) * u * (x2 - x1)) + (3 * u * u * (1 - x2));
      if (Math.abs(x - t) < 1e-6) break;
      if (Math.abs(dx) < 1e-6) break;
      u = u - (x - t) / dx;
    }
    return (3 * (1 - u) * (1 - u) * u * y1) + (3 * (1 - u) * u * u * y2) + (u * u * u);
  };
}

export const easeSoft = cubicBezier(0.215, 0.61, 0.355, 1);
export const easeOut = cubicBezier(0.23, 1, 0.32, 1);
export const easeAway = cubicBezier(0.33, 0.17, 0.67, 0.5);

/** @type {Readonly<{duration: Record<string, number>, scale: Record<string, number>, shift: Record<string, number>}>} */
export const tokens = {
  duration: {
    press: 0.12,
    disclosure: 0.35,
    menu: 0.22,
    dismiss: 0.2,
    fade: 0.2,
    panelOut: 0.18,
    panelIn: 0.35,
  },
  scale: {
    press: 0.97,
    choice: 0.985,
    menu: 0.9,
    toast: 0.96,
  },
  shift: {
    tabs: 10,
    handoff: 6,
  },
};

