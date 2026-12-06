import { SITE_CONFIG } from '../config.js';

/**
 * Renders a circular portrait with a pointer-controlled reveal of alternate art.
 *
 * @returns {{ resize: () => void } | undefined} Resize controller if DOM exists.
 */
export function initAvatar() {
  const wrap = document.getElementById('avatar');
  if (!wrap) return;
  const canvas = document.getElementById('art');
  if (!canvas) return;
  const fallbackImg = wrap.querySelector('.avatar-fallback');
  const ctx = canvas.getContext('2d');
  const note = document.getElementById('note');

  const CFG = {
    followSpeed: 18,
    morphIn: 9,
    morphOut: 6.5,
    feather: 0.38,
    holdTouch: 1600,
  };

  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (REDUCED) {
    CFG.morphIn = 40;
    CFG.morphOut = 40;
  }

  // Reuse the fallback <img> so the browser downloads and decodes the portrait once.
  const baseImg = fallbackImg || new Image();
  const hoverImg = new Image();
  let baseReady = false;
  let hoverReady = false;

  const layer = document.createElement('canvas');
  const lctx = layer.getContext('2d');

  // Pre-rendered circular image textures to avoid re-cropping and resizing in RAF loop
  const baseCanvas = document.createElement('canvas');
  const bctx = baseCanvas.getContext('2d');
  const hoverCanvas = document.createElement('canvas');
  const hctx = hoverCanvas.getContext('2d');
  if (!ctx || !lctx || !bctx || !hctx) return;

  const TAU = Math.PI * 2;
  let D = 0, DPR = 1;
  let isHovered = false;
  let tx = 0, ty = 0;
  let ox = 0, oy = 0;
  let h = 0;
  let rafId = null;
  let lastTime = 0;
  let touchHoldTimer = null;
  let initialized = false;
  let prevD = 0;
  let cachedRect = null;

  function updateCanvasRect() {
    if (canvas) cachedRect = canvas.getBoundingClientRect();
  }

  /** @param {string} text - Status text to display below the portrait. */
  function setNote(text) {
    if (!note) return;
    note.textContent = text || '';
    note.hidden = !text;
  }

  /**
   * Draws the center crop of an image into a square canvas area.
   *
   * @param {CanvasRenderingContext2D} targetCtx - Destination drawing context.
   * @param {HTMLImageElement} img - Source image.
   * @param {number} targetD - Target diameter in CSS pixels.
   */
  function drawCover(targetCtx, img, targetD) {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih || targetD <= 0) return;
    const side = Math.min(iw, ih);
    const sx = (iw - side) * 0.5;
    const sy = (ih - side) * 0.5;
    targetCtx.drawImage(img, sx, sy, side, side, 0, 0, targetD, targetD);
  }

  function updateBaseCache() {
    if (!baseReady || !D) return;
    const pixelSize = Math.max(1, Math.round(D * DPR));
    baseCanvas.width = baseCanvas.height = pixelSize;
    bctx.save();
    bctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    bctx.clearRect(0, 0, D, D);
    bctx.beginPath();
    bctx.arc(D * 0.5, D * 0.5, D * 0.5, 0, TAU);
    bctx.clip();
    drawCover(bctx, baseImg, D);
    bctx.restore();
  }

  function updateHoverCache() {
    if (!hoverReady || !D) return;
    const pixelSize = Math.max(1, Math.round(D * DPR));
    hoverCanvas.width = hoverCanvas.height = pixelSize;
    hctx.save();
    hctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    hctx.clearRect(0, 0, D, D);
    hctx.beginPath();
    hctx.arc(D * 0.5, D * 0.5, D * 0.5, 0, TAU);
    hctx.clip();
    drawCover(hctx, hoverImg, D);
    hctx.restore();
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    D = wrap.clientWidth;
    if (!D) return;

    cachedRect = null;
    const pixelSize = Math.max(1, Math.round(D * DPR));
    if (canvas.width !== pixelSize || canvas.height !== pixelSize) {
      canvas.width = canvas.height = pixelSize;
      layer.width = layer.height = pixelSize;
    }

    updateBaseCache();
    updateHoverCache();

    if (!initialized) {
      ox = tx = D * 0.5;
      oy = ty = D * 0.5;
      initialized = true;
    } else if (prevD && prevD !== D) {
      const scale = D / prevD;
      ox = Math.min(D, Math.max(0, ox * scale));
      oy = Math.min(D, Math.max(0, oy * scale));
      tx = Math.min(D, Math.max(0, tx * scale));
      ty = Math.min(D, Math.max(0, ty * scale));
    }
    prevD = D;

    render();
  }

  function render() {
    if (!D || !baseReady) return;

    // Fast clear in physical pixels
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. Draw pre-rendered, pre-clipped circular base photo directly
    ctx.drawImage(baseCanvas, 0, 0);

    // 2. Draw hover reveal (Joyboy) if active
    if (hoverReady && h > 0) {
      if (h >= 0.999) {
        // Fully revealed: blit directly
        ctx.drawImage(hoverCanvas, 0, 0);
      } else {
        const half = D * 0.5;
        const Rmax = Math.hypot(ox - half, oy - half) + half;
        const F = D * CFG.feather;
        const reach = h * (Rmax + F * 1.5);
        const pr = reach - F * 0.35;

        if (pr >= 0.5) {
          const gradRadius = Math.max(0.5, pr);
          lctx.clearRect(0, 0, layer.width, layer.height);

          // Draw pre-rendered hover image onto layer
          lctx.drawImage(hoverCanvas, 0, 0);

          // Apply soft radial iris mask
          lctx.save();
          lctx.setTransform(DPR, 0, 0, DPR, 0, 0);
          lctx.globalCompositeOperation = 'destination-in';
          const g = lctx.createRadialGradient(ox, oy, 0, ox, oy, gradRadius);
          const k = Math.max(0, Math.min(1, (gradRadius - F) / gradRadius));
          g.addColorStop(0, 'rgba(0,0,0,1)');
          g.addColorStop(k, 'rgba(0,0,0,1)');
          g.addColorStop(k + (1 - k) * 0.25, 'rgba(0,0,0,0.84)');
          g.addColorStop(k + (1 - k) * 0.50, 'rgba(0,0,0,0.50)');
          g.addColorStop(k + (1 - k) * 0.75, 'rgba(0,0,0,0.16)');
          g.addColorStop(1, 'rgba(0,0,0,0)');
          lctx.fillStyle = g;
          lctx.fillRect(0, 0, D, D);
          lctx.restore();

          // Composite layer onto main canvas 1:1 in physical pixels
          ctx.drawImage(layer, 0, 0);
        }
      }
    }
  }

  function startLoop() {
    if (!rafId) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  }

  /** @param {number} now - Animation-frame timestamp in milliseconds. */
  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    let continueLoop = false;

    if (isHovered) {
      const followK = 1 - Math.exp(-dt * CFG.followSpeed);
      ox += (tx - ox) * followK;
      oy += (ty - oy) * followK;

      const morphK = 1 - Math.exp(-dt * CFG.morphIn);
      h += (1 - h) * morphK;
      if (h > 0.998) {
        h = 1;
      } else {
        continueLoop = true;
      }

      if (Math.abs(tx - ox) > 0.2 || Math.abs(ty - oy) > 0.2) {
        continueLoop = true;
      }
    } else {
      const morphK = 1 - Math.exp(-dt * CFG.morphOut);
      h -= h * morphK;
      if (h < 0.003) {
        h = 0;
      } else {
        continueLoop = true;
      }
    }

    render();

    if (continueLoop) {
      rafId = requestAnimationFrame(loop);
    } else {
      rafId = null;
    }
  }

  /** @param {{clientX: number, clientY: number}} e - Pointer position. */
  function setPointerPos(e) {
    if (!cachedRect) updateCanvasRect();
    const scale = cachedRect && cachedRect.width ? D / cachedRect.width : 1;
    const left = cachedRect ? cachedRect.left : 0;
    const top = cachedRect ? cachedRect.top : 0;
    tx = (e.clientX - left) * scale;
    ty = (e.clientY - top) * scale;
    tx = Math.max(0, Math.min(D, tx));
    ty = Math.max(0, Math.min(D, ty));
  }

  /** @param {PointerEvent} e - Pointer entering the portrait. */
  function onPointerEnter(e) {
    updateCanvasRect();
    setPointerPos(e);
    if (h < 0.05) {
      ox = tx;
      oy = ty;
    }
    isHovered = true;
    startLoop();
  }

  /** @param {PointerEvent} e - Pointer moving over the portrait. */
  function onPointerMove(e) {
    setPointerPos(e);
    if (!isHovered) {
      if (h < 0.05) {
        ox = tx;
        oy = ty;
      }
      isHovered = true;
    }
    startLoop();
  }

  function onPointerLeave() {
    cachedRect = null;
    if (touchHoldTimer) return;
    isHovered = false;
    startLoop();
  }

  wrap.addEventListener('pointerenter', onPointerEnter);
  wrap.addEventListener('pointermove', onPointerMove, { passive: true });
  wrap.addEventListener('pointerleave', onPointerLeave);
  wrap.addEventListener('pointercancel', () => {
    if (touchHoldTimer) {
      clearTimeout(touchHoldTimer);
      touchHoldTimer = null;
    }
    isHovered = false;
    startLoop();
  });
  window.addEventListener('blur', () => {
    if (touchHoldTimer) {
      clearTimeout(touchHoldTimer);
      touchHoldTimer = null;
    }
    isHovered = false;
    startLoop();
  });

  wrap.addEventListener('focus', () => {
    isHovered = true;
    tx = ox = D * 0.5;
    ty = oy = D * 0.5;
    startLoop();
  });
  wrap.addEventListener('blur', () => {
    isHovered = false;
    startLoop();
  });

  wrap.addEventListener('touchstart', e => {
    if (e.touches && e.touches[0]) {
      setPointerPos(e.touches[0]);
      if (h < 0.05) {
        ox = tx;
        oy = ty;
      }
      isHovered = true;
      startLoop();

      clearTimeout(touchHoldTimer);
      touchHoldTimer = setTimeout(() => {
        touchHoldTimer = null;
        isHovered = false;
        startLoop();
      }, CFG.holdTouch);
    }
  }, { passive: true });

  const onBaseLoad = () => {
    if (baseReady) return;
    baseReady = true;
    wrap.classList.add('loaded');
    setNote('');
    resize();
  };
  const onBaseError = () => {
    setNote('Image failed to load');
  };
  baseImg.addEventListener('load', onBaseLoad, { once: true });
  baseImg.addEventListener('error', onBaseError, { once: true });
  if (!fallbackImg) {
    baseImg.src = SITE_CONFIG.basePhoto;
  } else if (baseImg.complete) {
    if (baseImg.naturalWidth) onBaseLoad();
    else onBaseError();
  }

  const onHoverLoad = () => {
    hoverReady = true;
    updateHoverCache();
    if (isHovered || h > 0) {
      render();
      startLoop();
    }
  };
  hoverImg.addEventListener("load", onHoverLoad, { once: true });
  hoverImg.addEventListener("error", () => {}, { once: true });
  hoverImg.src = SITE_CONFIG.hoverPhoto || './Joyboy.jpg';

  if (window.ResizeObserver) {
    new ResizeObserver(() => resize()).observe(wrap);
  }
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('scroll', () => { cachedRect = null; }, { passive: true });
  const pageEl = document.getElementById('page');
  if (pageEl) {
    pageEl.addEventListener('scroll', () => { cachedRect = null; }, { passive: true });
  }

  return {
    resize,
  };
}
