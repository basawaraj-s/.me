import gsap from 'gsap';
import { copyCanvasSnapshots } from './canvasSnapshot.js';

/**
 * Initializes the theme toggle and draggable viewport-split transition.
 *
 * @returns {{ toggle: () => void }} Controller used by the context menu.
 */
export function initThemeSlider() {
  const themeSlider = document.getElementById('themeSlider');
  const themeHandle = document.getElementById('themeHandle');
  const themeSplitLine = document.getElementById('themeSplitLine');
  const stageEl = document.getElementById('stage') || document.body;
  if (!themeHandle) return { toggle: () => {} };

  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let isDragging = false;
  let didDrag = false;
  let handledByPointerUp = false;
  let startX = 0;
  let currentX = 0;
  let pendingX = 0;
  let targetTheme = 'light';
  let animating = false;
  let splitLayer = null;
  let stageRect = null;
  let maxDragW = 0;
  let rafId = null;

  function getTheme() {
    return document.documentElement.dataset.theme || 'light';
  }

  function getSide() {
    if (themeSlider && themeSlider.dataset.side) {
      return themeSlider.dataset.side;
    }
    return getTheme() === 'dark' ? 'left' : 'right';
  }

  /** @param {'light' | 'dark'} [theme] - Theme whose handle position is shown. */
  function updateSide(theme = getTheme()) {
    const side = theme === 'dark' ? 'left' : 'right';
    if (themeSlider) themeSlider.dataset.side = side;
  }

  function updateAriaState() {
    const isDark = getTheme() === 'dark';
    themeHandle.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
    themeHandle.setAttribute('aria-pressed', isDark ? 'true' : 'false');
  }

  updateSide();
  updateAriaState();

  let cachedHandleW = 24;
  let cachedMaxTravel = 100;

  /** @param {'light' | 'dark'} target - Theme previewed by the clone. */
  function createSplitLayer(target) {
    if (splitLayer) {
      splitLayer.remove();
      splitLayer = null;
    }

    stageRect = stageEl.getBoundingClientRect();
    const stageW = stageRect.width || window.innerWidth;
    cachedHandleW = themeHandle.offsetWidth || 24;
    maxDragW = Math.max(10, stageW - cachedHandleW);
    cachedMaxTravel = maxDragW;
    const side = getSide();

    splitLayer = document.createElement('div');
    splitLayer.className = 'theme-split-layer';
    splitLayer.dataset.theme = target;
    splitLayer.setAttribute('aria-hidden', 'true');
    splitLayer.inert = true;

    const clone = stageEl.cloneNode(true);
    clone.removeAttribute('id');
    clone.dataset.theme = target;

    const idMap = new Map();
    clone.querySelectorAll('[id]').forEach(el => {
      const nextId = 'split-clone-' + el.id;
      idMap.set(el.id, nextId);
      el.id = nextId;
    });

    clone.querySelectorAll('[fill^="url(#"]').forEach(el => {
      const ref = el.getAttribute('fill').slice(5, -1);
      if (idMap.has(ref)) el.setAttribute('fill', `url(#${idMap.get(ref)})`);
    });

    copyCanvasSnapshots(stageEl, clone);

    const origPage = document.getElementById('page');
    const clonePage = clone.querySelector('.page');

    splitLayer.appendChild(clone);

    if (side === 'left') {
      const initCut = stageRect.left;
      splitLayer.style.clipPath = 'inset(0 calc(100% - ' + initCut + 'px) 0 0)';
      if (themeSplitLine) {
        themeSplitLine.style.transform = 'translate3d(' + (initCut - 1) + 'px, 0, 0)';
      }
    } else {
      const initCut = stageRect.right;
      splitLayer.style.clipPath = 'inset(0 0 0 ' + initCut + 'px)';
      if (themeSplitLine) {
        themeSplitLine.style.transform = 'translate3d(' + (initCut - 1) + 'px, 0, 0)';
      }
    }

    document.body.appendChild(splitLayer);

    // Synchronize scroll position after DOM insertion (scrollTop on detached element is a no-op)
    if (origPage && clonePage) {
      clonePage.scrollTop = origPage.scrollTop;
    }

    if (themeSplitLine) {
      themeSplitLine.classList.add('is-active');
    }
  }

  /** @param {number} x - Horizontal travel from the handle's initial position. */
  function setSplitPosition(x) {
    currentX = x;
    const side = getSide();
    const handleW = cachedHandleW;
    const maxTravel = cachedMaxTravel;
    const progress = Math.max(0, Math.min(1, x / maxTravel));

    if (side === 'left') {
      themeHandle.style.transform = 'translate3d(' + x + 'px, -50%, 0)';
      const stageLeft = stageRect ? stageRect.left : 0;
      const cutX = stageLeft + x + handleW * progress;

      if (splitLayer) {
        splitLayer.style.clipPath = 'inset(0 calc(100% - ' + cutX + 'px) 0 0)';
      }
      if (themeSplitLine) {
        themeSplitLine.style.transform = 'translate3d(' + (cutX - 1) + 'px, 0, 0)';
      }
    } else {
      themeHandle.style.transform = 'translate3d(' + (-x) + 'px, -50%, 0)';
      const stageRight = stageRect ? stageRect.right : window.innerWidth;
      const cutX = stageRight - x - handleW * progress;

      if (splitLayer) {
        splitLayer.style.clipPath = 'inset(0 0 0 ' + cutX + 'px)';
      }
      if (themeSplitLine) {
        themeSplitLine.style.transform = 'translate3d(' + (cutX - 1) + 'px, 0, 0)';
      }
    }
  }

  function renderFrame() {
    rafId = null;
    if (!isDragging && !animating) return;
    setSplitPosition(pendingX);
  }

  function cleanUpSplit() {
    if (splitLayer) {
      splitLayer.remove();
      splitLayer = null;
    }
    if (themeSplitLine) {
      themeSplitLine.classList.remove('is-active');
      themeSplitLine.style.transform = '';
    }
    themeHandle.style.transition = '';
    themeHandle.style.transform = '';
    animating = false;
  }

  /** @param {'light' | 'dark'} target - Final theme to apply and persist. */
  function finishTransition(target) {
    document.documentElement.classList.add('no-theme-transition');
    document.documentElement.dataset.theme = target;
    try { localStorage.setItem('theme', target); } catch (e) { }

    updateSide(target);

    themeHandle.style.transition = 'none';
    themeHandle.style.transform = '';

    if (splitLayer) {
      splitLayer.remove();
      splitLayer = null;
    }
    if (themeSplitLine) {
      themeSplitLine.classList.remove('is-active');
      themeSplitLine.style.transform = '';
    }

    updateAriaState();

    const metaThemeColors = document.querySelectorAll('meta[name="theme-color"]');
    const color = target === 'dark' ? '#09090b' : '#ffffff';
    metaThemeColors.forEach(meta => meta.setAttribute('content', color));

    document.dispatchEvent(new CustomEvent('themechange', { detail: { theme: target } }));

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.documentElement.classList.remove('no-theme-transition');
        themeHandle.style.transition = '';
        animating = false;
      });
    });
  }

  /**
   * Animates the split seam between two handle positions.
   *
   * @param {number} fromX - Starting horizontal offset in pixels.
   * @param {number} toX - Target horizontal offset in pixels.
   * @param {number} duration - Transition time in milliseconds.
   * @param {string} easeStr - GSAP easing name.
   * @param {() => void} onComplete - Callback after the transition finishes.
   * @returns {void}
   */
  function animateSplit(fromX, toX, duration, easeStr, onComplete) {
    animating = true;
    if (REDUCED) {
      setSplitPosition(toX);
      animating = false;
      if (onComplete) onComplete();
      return;
    }
    const proxy = { x: fromX };
    gsap.to(proxy, {
      x: toX,
      duration: duration / 1000,
      ease: easeStr || 'power2.out',
      onUpdate: () => setSplitPosition(proxy.x),
      onComplete: () => {
        animating = false;
        if (onComplete) onComplete();
      }
    });
  }

  function triggerToggle() {
    if (animating || isDragging) return;
    const cur = getTheme();
    targetTheme = cur === 'dark' ? 'light' : 'dark';
    if (REDUCED) {
      finishTransition(targetTheme);
      return;
    }
    createSplitLayer(targetTheme);
    const stageW = stageRect ? stageRect.width : (stageEl.clientWidth || window.innerWidth);
    const handleW = themeHandle.offsetWidth || 24;
    const maxTravel = Math.max(1, stageW - handleW);
    animateSplit(0, maxTravel, 420, 'power2.inOut', () => finishTransition(targetTheme));
  }

  /** @param {PointerEvent} e - Active drag event. */
  function onPointerMove(e) {
    if (!isDragging || animating) return;
    const side = getSide();
    const dx = side === 'left' ? (e.clientX - startX) : (startX - e.clientX);
    const maxTravel = maxDragW || (stageEl.clientWidth - 24 || window.innerWidth - 40);
    pendingX = Math.max(0, Math.min(maxTravel, dx));
    if (pendingX > 4) {
      if (!splitLayer) {
        createSplitLayer(targetTheme);
      }
      didDrag = true;
    }
    if (!rafId) {
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  function onPointerEnd() {
    if (!isDragging) return;
    isDragging = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    // Apply the last pointer position in case pointerup arrived before the
    // pending animation frame could render it.
    if (splitLayer) {
      setSplitPosition(pendingX);
    }

    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerEnd);
    window.removeEventListener('pointercancel', onPointerCancel);

    themeHandle.classList.remove('is-dragging');
    document.body.classList.remove('is-theme-dragging');

    const maxTravel = maxDragW || (stageEl.clientWidth - 24 || window.innerWidth - 40);
    const threshold = Math.max(48, Math.min(180, maxTravel * 0.25));

    if (!didDrag || pendingX <= 4) {
      // A tap should use the button's native click event to toggle. This also
      // keeps keyboard and assistive-technology activation on the same path.
      cleanUpSplit();
      return;
    } else if (pendingX >= threshold) {
      handledByPointerUp = true;
      const remainingW = maxTravel - currentX;
      const dur = Math.max(180, Math.min(380, (remainingW / maxTravel) * 400));
      animateSplit(currentX, maxTravel, dur, 'power2.out', () => finishTransition(targetTheme));
    } else {
      handledByPointerUp = true;
      const dur = Math.max(160, Math.min(280, (currentX / threshold) * 260));
      animateSplit(currentX, 0, dur, 'power2.out', cleanUpSplit);
    }
  }

  function onPointerCancel() {
    if (!isDragging) return;
    isDragging = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }

    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerEnd);
    window.removeEventListener('pointercancel', onPointerCancel);
    themeHandle.classList.remove('is-dragging');
    document.body.classList.remove('is-theme-dragging');
    handledByPointerUp = false;
    didDrag = false;
    cleanUpSplit();
  }

  themeHandle.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    if (animating || isDragging) return;

    handledByPointerUp = false;
    isDragging = true;
    didDrag = false;
    startX = e.clientX;
    currentX = 0;
    pendingX = 0;

    const cur = getTheme();
    targetTheme = cur === 'dark' ? 'light' : 'dark';

    // createSplitLayer is deferred until drag movement exceeds threshold
    themeHandle.classList.add('is-dragging');
    themeHandle.style.transition = 'none';
    document.body.classList.add('is-theme-dragging');

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerEnd);
    window.addEventListener('pointercancel', onPointerCancel);
  });

  themeHandle.addEventListener('click', () => {
    // Prevent double-toggle: pointerup already handled this interaction
    if (handledByPointerUp) {
      handledByPointerUp = false;
      didDrag = false;
      return;
    }
    if (animating) return;
    if (didDrag) {
      didDrag = false;
      return;
    }
    triggerToggle();
  });

  themeHandle.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (animating) return;
      triggerToggle();
    }
  });

  /* Cancel active drag if viewport resizes so split geometry never goes stale */
  window.addEventListener('resize', () => {
    if (isDragging) onPointerCancel();
  }, { passive: true });

  /* Global 'T' keyboard shortcut to toggle theme */
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || !window.__portfolioReady) return;
    if (e.target && e.target.matches && e.target.matches('input, textarea, select, [contenteditable="true"]')) return;
    if (e.key === 't' || e.key === 'T') {
      if (animating || isDragging) return;
      triggerToggle();
    }
  });

  return {
    toggle: triggerToggle,
  };
}
