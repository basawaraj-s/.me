/**
 * Renders a subtle, pointer-reactive glitch grid background inside `#stage`.
 *
 * @returns {{ resize: () => void } | undefined} Resize handle when canvas is active.
 */
export function initGlitchGrid() {
  const canvas = document.getElementById('glitchCanvas');
  if (!canvas) return undefined;

  const reduced =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return undefined;

  const ctx = canvas.getContext('2d');
  if (!ctx) return undefined;

  const cellSize = 30;
  const decayRate = 0.045;
  const maxAlpha = 0.06;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = null;
  let accentRgb = '255, 18, 5';
  const activeCells = [];

  function readAccentRgb() {
    const val = getComputedStyle(document.documentElement).getPropertyValue('--accent-rgb').trim();
    if (val) {
      accentRgb = val;
    } else {
      accentRgb = document.documentElement.dataset.theme === 'dark' ? '255, 77, 66' : '255, 18, 5';
    }
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function schedule() {
    if (!rafId && activeCells.length > 0 && !document.hidden) {
      rafId = requestAnimationFrame(draw);
    }
  }

  /**
   * Activates or refreshes a grid cell at `(col, row)`.
   *
   * @param {number} col - Grid column index.
   * @param {number} row - Grid row index.
   */
  function activateCell(col, row) {
    if (col < 0 || row < 0) return;
    const existing = activeCells.find((cell) => cell.col === col && cell.row === row);
    if (existing) {
      existing.life = 1;
    } else {
      activeCells.push({ col, row, life: 1 });
    }
    schedule();
  }

  function onPointerMove(e) {
    if (!window.__portfolioReady) return;
    const col = Math.floor(e.clientX / cellSize);
    const row = Math.floor(e.clientY / cellSize);
    activateCell(col, row);
  }

  function draw() {
    rafId = null;
    ctx.clearRect(0, 0, width, height);

    for (let i = activeCells.length - 1; i >= 0; i--) {
      const cell = activeCells[i];
      cell.life -= decayRate;

      if (cell.life <= 0) {
        activeCells.splice(i, 1);
        continue;
      }

      if (Math.random() > 0.15) {
        ctx.fillStyle = `rgba(${accentRgb}, ${(cell.life * maxAlpha).toFixed(3)})`;
        const numLines = Math.floor(Math.random() * 2) + 2;
        const cellX = cell.col * cellSize;
        const cellY = cell.row * cellSize;

        for (let j = 0; j < numLines; j++) {
          const lineHeight = 1;
          const lineY = Math.random() * (cellSize - lineHeight);
          const lineWidth = (Math.random() * 0.45 + 0.15) * cellSize;
          const lineX = Math.random() * (cellSize - lineWidth);
          ctx.fillRect(cellX + lineX, cellY + lineY, lineWidth, lineHeight);
        }
      }
    }

    if (activeCells.length > 0 && !document.hidden) {
      rafId = requestAnimationFrame(draw);
    }
  }

  readAccentRgb();
  resize();
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  if (typeof MutationObserver !== 'undefined') {
    const themeObserver = new MutationObserver(readAccentRgb);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    } else {
      schedule();
    }
  });

  return { resize };
}
