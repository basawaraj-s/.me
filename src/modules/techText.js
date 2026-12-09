const LABEL_FONT = '10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
const FALLOFF_STEPS = 8;
const SPRING = 320;
const INHERIT = /^(currentcolor|inherit)$/i;
const INTRO_DELAY = 0.04;
const AUTO_INTERVAL_MS = 7000;

const QUOTES = [
  'Be a yardstick of quality.',
  'Less, but better.',
  'Details are not the details.',
  'Simplicity is the ultimate sophistication.'
];

const approach = (current, target, dt, seconds) =>
  current + (target - current) * (1 - Math.exp(-dt / seconds));

const clamp01 = value => Math.min(1, Math.max(0, Number(value) || 0));

const smoothstep = (edge0, edge1, value) => {
  const t = clamp01((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

const noise = (...values) => {
  let h = 2166136261;
  for (const value of values) {
    h = Math.imul(h ^ (value | 0), 16777619);
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995);
    h ^= h >>> 15;
  }
  return (h >>> 0) / 4294967296;
};

const signed = value => (value > 0 ? `+${value}` : value < 0 ? `−${-value}` : '0');

const DEFAULTS = {
  text: QUOTES[0],
  fontFamily: '',
  fontWeight: 400,
  fontSize: 32,
  lineHeight: 1.1875,
  letterSpacing: 0,
  insetLeft: 24,
  color: 'currentColor',
  accentColor: 'currentColor',
  align: 'left',
  reach: 160,
  softness: 0.7,
  dashLength: 4,
  dashGap: 2,
  strokeWidth: 1.35,
  lineStyle: 'dashed',
  reveal: 'letter',
  specks: 15,
  selection: true,
  labels: true,
  draggable: true,
  bounce: 0,
  sweep: true,
  speed: 0.9,
  clickKick: false,
  intro: 'none',
  introDuration: 0.95,
  guides: false
};

/**
 * Initializes the container-scoped TechText typography canvas and 4-quote cycle inside #tech-text.
 */
export function initTechText() {
  const container = document.getElementById('tech-text');
  const canvas = container?.querySelector('.tech-text-canvas');
  const ctx = canvas?.getContext?.('2d');
  const scratch = document.createElement?.('canvas');
  const scratchCtx = scratch?.getContext?.('2d');
  if (!container || !canvas || !ctx || !scratchCtx) return undefined;

  const meSection = document.getElementById('page-me');
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const s = { ...DEFAULTS };

  let quoteIndex = 0;
  let idleMs = 0;
  let width = 1;
  let height = 1;
  let canvasPadX = 0;
  let canvasPadY = 0;
  let dpr = 1;
  let raf = 0;
  let last = performance.now();
  let visible = true;
  let alive = true;
  let layoutKey = '';
  let sizeDirty = true;
  let requestedFont = '';
  let activeText = s.text;
  let word = null;
  let glyphs = [];
  let presence = 0;
  let clock = 0;
  let pulse = 0;
  let placed = false;
  let dragging = -1;
  let cursor = '';
  let introClock = 0;
  let introKind = s.intro;
  let introducing = false;
  let fontsReady = !document.fonts;
  let guideAlpha = 0;
  let hasMovingGlyphs = false;
  let cycleTimer = 0;

  const pointer = { x: 0, y: 0, inside: false };
  const grab = { x: 0, y: 0 };
  const lens = { x: 0, y: 0 };
  const frame = { x1: 0, y1: 0, x2: 0, y2: 0, alpha: 0, index: -1 };

  const isBusy = () => pointer.inside || dragging >= 0 || introducing || hasMovingGlyphs;

  const wake = () => {
    if (raf || !visible || !alive) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };

  const invalidateLayout = () => {
    layoutKey = '';
    wake();
  };

  const fontsLoaded = () => {
    fontsReady = true;
    invalidateLayout();
  };

  const family = () => s.fontFamily || getComputedStyle(container).fontFamily || 'sans-serif';
  const weight = () => parseInt(getComputedStyle(container).fontWeight, 10) || s.fontWeight;
  const fontFor = size => `${weight()} ${size}px ${family()}`;

  const palette = () => {
    const current = getComputedStyle(container).color || '#0b0b0c';
    const pick = value => (!value || INHERIT.test(String(value).trim()) ? current : value);
    return { ink: pick(s.color), accent: pick(s.accentColor) };
  };

  const setFont = (target, size) => {
    target.font = fontFor(size);
    if ('letterSpacing' in target) target.letterSpacing = `${s.letterSpacing * size}px`;
    target.textAlign = 'left';
    target.textBaseline = 'alphabetic';
  };

  const sprite = (size, glyph, stroke, ink) => {
    const pad = Math.ceil(s.strokeWidth * 2 + 4);
    const left = glyph.box.x1 - pad;
    const top = glyph.box.y1 - pad;
    const w = glyph.box.x2 - glyph.box.x1 + pad * 2;
    const h = glyph.box.y2 - glyph.box.y1 + pad * 2;
    const image = document.createElement('canvas');
    image.addEventListener('contextrestored', invalidateLayout);
    image.width = Math.max(1, Math.ceil(w * dpr));
    image.height = Math.max(1, Math.ceil(h * dpr));
    const c = image.getContext('2d');
    if (!c) return { image, left, top };
    c.setTransform(dpr, 0, 0, dpr, -left * dpr, -top * dpr);
    setFont(c, size);
    if (stroke) {
      c.lineJoin = 'round';
      c.lineWidth = s.strokeWidth * 2;
      c.lineCap = 'butt';
      c.strokeStyle = ink;
      if (s.lineStyle !== 'solid') {
        c.setLineDash([Math.max(1, s.dashLength), Math.max(1, s.dashGap)]);
      }
      c.strokeText(glyph.char, glyph.x, glyph.baseline);
      c.setLineDash([]);
      c.globalCompositeOperation = 'destination-out';
      c.fillStyle = '#000000';
      c.fillText(glyph.char, glyph.x, glyph.baseline);
      c.globalCompositeOperation = 'source-over';
    } else {
      c.fillStyle = ink;
      c.fillText(glyph.char, glyph.x, glyph.baseline);
    }
    return { image, left, top };
  };

  const wrapLines = (probe, value, maxWidth) => {
    const explicit = String(value).split('\n');
    const out = [];
    for (const para of explicit) {
      const words = para.trim().split(/\s+/).filter(Boolean);
      if (!words.length) continue;
      let current = words[0];
      for (let i = 1; i < words.length; i++) {
        const candidate = `${current} ${words[i]}`;
        const m = probe.measureText(candidate);
        if (m.actualBoundingBoxLeft + m.actualBoundingBoxRight <= maxWidth) {
          current = candidate;
        } else {
          out.push(current);
          current = words[i];
        }
      }
      out.push(current);
    }
    return out.length ? out : [' '];
  };

  const ensureLayout = ink => {
    const stageMargin = container.parentElement
      ? Math.abs(parseFloat(getComputedStyle(container.parentElement).marginLeft))
      : NaN;
    const margin = Number.isFinite(stageMargin) && stageMargin > 0 ? stageMargin : s.insetLeft;
    const targetSize = parseFloat(getComputedStyle(container).fontSize) || s.fontSize;
    const key = [
      s.text,
      family(),
      weight(),
      targetSize,
      s.lineHeight,
      s.letterSpacing,
      s.align,
      margin,
      ink,
      s.dashLength,
      s.dashGap,
      s.strokeWidth,
      s.lineStyle,
      width,
      height,
      dpr
    ].join('|');
    if (key === layoutKey && word) return word;
    layoutKey = key;

    const wanted = fontFor(64);
    if (document.fonts && wanted !== requestedFont) {
      requestedFont = wanted;
      document.fonts.load(wanted, s.text).then(invalidateLayout, invalidateLayout);
    }

    const probe = scratchCtx;
    const availableWidth = Math.max(120, width - margin - 16);
    const availableHeight = Math.max(40, height - 40);

    setFont(probe, targetSize);
    const singleMeasure = probe.measureText(s.text);
    const singleInkW = Math.max(singleMeasure.actualBoundingBoxLeft + singleMeasure.actualBoundingBoxRight, 1);
    const singleFitSize = targetSize * Math.min(1, availableWidth / singleInkW);

    let lines = [String(s.text)];
    const baseSize = targetSize;
    if ((singleFitSize < targetSize || String(s.text).includes('\n')) && /\s/.test(s.text)) {
      lines = wrapLines(probe, s.text, availableWidth);
    }

    setFont(probe, baseSize);
    let maxLineW = 1;
    const baseMeasures = lines.map(line => {
      const m = probe.measureText(line);
      const inkW = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
      if (inkW > maxLineW) maxLineW = inkW;
      return m;
    });
    const baseStep = baseSize * s.lineHeight;
    const baseBlockH =
      baseMeasures[0].actualBoundingBoxAscent +
      (lines.length - 1) * baseStep +
      baseMeasures[baseMeasures.length - 1].actualBoundingBoxDescent;

    const fit = Math.min(1, availableWidth / maxLineW, availableHeight / Math.max(baseBlockH, 1));
    const size = baseSize * fit;

    setFont(probe, size);
    const step = size * s.lineHeight;
    const measures = lines.map(line => probe.measureText(line));
    const firstAscent = measures[0].actualBoundingBoxAscent;
    const lastDescent = measures[measures.length - 1].actualBoundingBoxDescent;
    const blockHeight = firstAscent + (lines.length - 1) * step + lastDescent;
    const firstBaseline = (height - blockHeight) / 2 + 6 + firstAscent;

    const xAscent = probe.measureText('x').actualBoundingBoxAscent;
    const capAscent = probe.measureText('H').actualBoundingBoxAscent;
    const ascAscent = probe.measureText('d').actualBoundingBoxAscent;
    const descDescent = probe.measureText('p').actualBoundingBoxDescent;

    let minLeft = Infinity;
    let maxRight = -Infinity;
    let minTop = Infinity;
    let maxBottom = -Infinity;

    const previous = glyphs;
    glyphs = [];
    let globalIndex = 0;

    const rows = lines.map((line, rowIdx) => {
      const m = measures[rowIdx];
      const inkWidth = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
      const start =
        s.align === 'right'
          ? width - 16 - inkWidth
          : s.align === 'center'
            ? (width - inkWidth) / 2
            : margin;
      const x = start + m.actualBoundingBoxLeft;
      const baseline = firstBaseline + rowIdx * step;
      const xHeight = baseline - xAscent;
      const capHeight = baseline - capAscent;
      const ascender = baseline - ascAscent;
      const descender = baseline + descDescent;
      const top = baseline - m.actualBoundingBoxAscent;
      const bottom = baseline + m.actualBoundingBoxDescent;
      const left = x - m.actualBoundingBoxLeft;
      const right = x + m.actualBoundingBoxRight;

      minLeft = Math.min(minLeft, left);
      maxRight = Math.max(maxRight, right);
      minTop = Math.min(minTop, top);
      maxBottom = Math.max(maxBottom, bottom);

      let prefix = '';
      Array.from(line).forEach(char => {
        prefix += char;
        const own = probe.measureText(char);
        const gx = x + probe.measureText(prefix).width - own.width;
        const idx = globalIndex++;
        if (!char.trim()) return;
        const base = {
          char,
          x: gx,
          baseline,
          row: rowIdx,
          box: {
            x1: gx - own.actualBoundingBoxLeft,
            y1: baseline - own.actualBoundingBoxAscent,
            x2: gx + own.actualBoundingBoxRight,
            y2: baseline + own.actualBoundingBoxDescent
          }
        };
        const kept = previous[glyphs.length];
        const sameGlyph = kept?.char === char && kept.index === idx;
        glyphs.push({
          ...base,
          offset: sameGlyph ? kept.offset : { x: 0, y: 0 },
          velocity: sameGlyph ? kept.velocity : { x: 0, y: 0 },
          outline: sameGlyph ? kept.outline : 0,
          shown: sameGlyph ? kept.shown : 1,
          index: idx,
          fill: sprite(size, base, false, ink),
          dashes: sprite(size, base, true, ink)
        });
      });

      return {
        baseline,
        left,
        right,
        top,
        bottom,
        lines: [
          { y: baseline, label: 'baseline' },
          { y: xHeight, label: 'x-height' },
          { y: capHeight, label: 'cap height' },
          ...(capHeight - ascender > Math.max(11, size * 0.06) ? [{ y: ascender, label: 'ascender' }] : []),
          { y: descender, label: 'descender' }
        ]
      };
    });

    word = {
      size,
      left: minLeft,
      right: maxRight,
      top: minTop,
      bottom: maxBottom,
      rows
    };

    if (dragging >= 0 && glyphs[dragging]?.index !== previous[dragging]?.index) dragging = -1;
    if (frame.index >= 0 && glyphs[frame.index]?.char !== previous[frame.index]?.char) frame.index = -1;
    return word;
  };

  const glyphAt = (x, y) => {
    if (!word || y < word.top - 28 || y > word.bottom + 28) return -1;
    let best = -1;
    let bestDistance = Infinity;
    glyphs.forEach((glyph, i) => {
      const x1 = glyph.box.x1 + glyph.offset.x;
      const y1 = glyph.box.y1 + glyph.offset.y;
      const x2 = glyph.box.x2 + glyph.offset.x;
      const y2 = glyph.box.y2 + glyph.offset.y;
      const dx = x < x1 ? x1 - x : x > x2 ? x - x2 : 0;
      const dy = y < y1 ? y1 - y : y > y2 ? y - y2 : 0;
      const d = Math.hypot(dx, dy);
      if (d < bestDistance) {
        bestDistance = d;
        best = i;
      }
    });
    return bestDistance < 28 ? best : -1;
  };

  const falloff = (target, cx, cy, radius, strength, softness) => {
    const inner = Math.min(1, Math.max(0, 1 - softness));
    const gradient = target.createRadialGradient(cx, cy, 0, cx, cy, radius);
    gradient.addColorStop(0, `rgba(0, 0, 0, ${strength})`);
    if (inner > 0.995) {
      gradient.addColorStop(0.995, `rgba(0, 0, 0, ${strength})`);
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
      return gradient;
    }
    for (let i = 0; i <= FALLOFF_STEPS; i++) {
      const t = i / FALLOFF_STEPS;
      const eased = t * t * (3 - 2 * t);
      gradient.addColorStop(inner + (1 - inner) * t, `rgba(0, 0, 0, ${strength * (1 - eased)})`);
    }
    return gradient;
  };

  const blit = (target, art, dx, dy, originX, originY) => {
    target.drawImage(
      art.image,
      Math.round((art.left + dx) * dpr - originX),
      Math.round((art.top + dy) * dpr - originY)
    );
  };

  const drawReveal = () => {
    const radius = s.reach * dpr;
    const cx = (lens.x + canvasPadX) * dpr;
    const cy = (lens.y + canvasPadY) * dpr;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = falloff(ctx, cx, cy, radius, presence, s.softness);
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    ctx.globalCompositeOperation = 'source-over';

    const x0 = Math.max(0, Math.floor(cx - radius));
    const y0 = Math.max(0, Math.floor(cy - radius));
    const x1 = Math.min(canvas.width, Math.ceil(cx + radius));
    const y1 = Math.min(canvas.height, Math.ceil(cy + radius));
    if (x1 <= x0 || y1 <= y0) return;
    const w = x1 - x0;
    const h = y1 - y0;
    if (scratch.width < w || scratch.height < h) {
      scratch.width = Math.max(scratch.width, w);
      scratch.height = Math.max(scratch.height, h);
    }
    scratchCtx.setTransform(1, 0, 0, 1, 0, 0);
    scratchCtx.globalCompositeOperation = 'source-over';
    scratchCtx.clearRect(0, 0, w, h);
    for (const glyph of glyphs) {
      blit(scratchCtx, glyph.dashes, glyph.offset.x, glyph.offset.y, x0 - canvasPadX * dpr, y0 - canvasPadY * dpr);
    }
    scratchCtx.globalCompositeOperation = 'destination-in';
    scratchCtx.fillStyle = falloff(scratchCtx, cx - x0, cy - y0, radius, 1, s.softness);
    scratchCtx.fillRect(0, 0, w, h);
    scratchCtx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = presence;
    ctx.drawImage(scratch, 0, 0, w, h, x0, y0, w, h);
    ctx.globalAlpha = 1;
  };

  const crisp = value => (Math.round(value * dpr) + 0.5) / dpr;

  const perimeterPoint = (distance, w, h) => {
    let d = ((distance % (2 * (w + h))) + 2 * (w + h)) % (2 * (w + h));
    if (d < w) return [frame.x1 + d, frame.y1, 0, -1];
    d -= w;
    if (d < h) return [frame.x2, frame.y1 + d, 1, 0];
    d -= h;
    if (d < w) return [frame.x2 - d, frame.y2, 0, 1];
    d -= w;
    return [frame.x1, frame.y2 - d, -1, 0];
  };

  const drawSpecks = (a, accent) => {
    const w = frame.x2 - frame.x1;
    const h = frame.y2 - frame.y1;
    if (w < 2 || h < 2) return;
    const perimeter = 2 * (w + h);
    const seed = frame.index + 1;
    const grid = 3;
    ctx.fillStyle = accent;
    ctx.strokeStyle = accent;

    for (let k = 0; k < s.specks; k++) {
      const period = 0.5 + noise(seed, k, 11) * 1.2;
      const t = pulse / period + noise(seed, k, 17);
      const cycle = Math.floor(t);
      const life = t - cycle;
      if (life > 0.7) continue;
      const [px, py, nx, ny] = perimeterPoint(noise(seed, k, cycle) * perimeter, w, h);
      const pick = noise(seed, k, cycle, 2);
      const size = pick < 0.46 ? 2 : pick < 0.7 ? 3 : pick < 0.84 ? 5 : pick < 0.94 ? 8 : 11;
      const large = size >= 8;
      const out = (large ? 9 : 4) + Math.floor(noise(seed, k, cycle, 1) * 5) * grid;
      const x = frame.x1 + Math.round((px + nx * out - frame.x1) / grid) * grid;
      const y = frame.y1 + Math.round((py + ny * out - frame.y1) / grid) * grid;
      const tone = noise(seed, k, cycle, 3);
      const blink = life < 0.06 || (life > 0.32 && life < 0.36) ? 0.35 : 1;
      const alpha = a * (large ? 0.3 + 0.4 * tone : 0.3 + 0.6 * tone) * blink;
      const left = Math.round(x - size / 2);
      const top = Math.round(y - size / 2);
      ctx.globalAlpha = alpha;
      if (tone < 0.26 || (large && tone < 0.78)) {
        ctx.strokeRect(left + 0.5, top + 0.5, size, size);
        if (large && tone > 0.5) ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2);
      } else {
        ctx.fillRect(left, top, size, size);
      }
    }

    for (let j = 0; j < 2; j++) {
      const head = (pulse * 0.42 * s.speed + j * 0.5) * perimeter;
      for (let i = 0; i < 4; i++) {
        const [x, y] = perimeterPoint(head - i * 6, w, h);
        const size = i === 0 ? 3 : 2;
        ctx.globalAlpha = a * [0.95, 0.55, 0.32, 0.16][i];
        ctx.fillRect(Math.round(x - size / 2), Math.round(y - size / 2), size, size);
      }
    }
    ctx.globalAlpha = 1;
  };

  const drawFrame = accent => {
    const glyph = glyphs[frame.index];
    if (!glyph || frame.alpha < 0.01) return;
    const a = frame.alpha;
    const x1 = crisp(frame.x1);
    const y1 = crisp(frame.y1);
    const x2 = crisp(frame.x2);
    const y2 = crisp(frame.y2);
    ctx.setTransform(dpr, 0, 0, dpr, canvasPadX * dpr, canvasPadY * dpr);
    ctx.fillStyle = accent;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1;

    const moved = Math.hypot(glyph.offset.x, glyph.offset.y);
    if (moved > 1) {
      const hx = (glyph.box.x1 + glyph.box.x2) / 2;
      const hy = (glyph.box.y1 + glyph.box.y2) / 2;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(hx + glyph.offset.x, hy + glyph.offset.y);
      ctx.setLineDash([3, 4]);
      ctx.globalAlpha = 0.45 * a;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.rect(Math.round(hx) - 2, Math.round(hy) - 2, 4, 4);
      ctx.globalAlpha = 0.7 * a;
      ctx.fill();
    }

    ctx.beginPath();
    ctx.rect(x1, y1, x2 - x1, y2 - y1);
    ctx.globalAlpha = 0.5 * a;
    ctx.stroke();

    ctx.beginPath();
    for (const [cx, cy] of [[x1, y1], [x2, y1], [x2, y2], [x1, y2]]) {
      ctx.rect(Math.round(cx) - 2, Math.round(cy) - 2, 5, 5);
    }
    ctx.globalAlpha = 0.95 * a;
    ctx.fill();
    ctx.globalAlpha = 1;

    if (s.specks > 0) drawSpecks(a, accent);

    if (!s.labels) return;
    ctx.font = LABEL_FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.62 * a;
    const label = moved > 1
      ? `${signed(Math.round(glyph.offset.x))}, ${signed(Math.round(-glyph.offset.y))}`
      : `${glyph.char}  ${Math.round(glyph.box.x2 - glyph.box.x1)} × ${Math.round(glyph.box.y2 - glyph.box.y1)}`;
    ctx.fillText(label, Math.round(frame.x1), Math.round(frame.y1) - 7);
    ctx.globalAlpha = 1;
  };

  const drawLines = (view, row, accent, alpha) => {
    if (!row) return;
    const pad = Math.max(12, view.size * 0.12);
    const x1 = Math.round(row.left - pad);
    const x2 = Math.round(row.right + pad);
    const room = width - x2 > 90;
    ctx.setTransform(dpr, 0, 0, dpr, canvasPadX * dpr, canvasPadY * dpr);
    ctx.strokeStyle = accent;
    ctx.fillStyle = accent;
    ctx.lineWidth = 1;
    ctx.font = LABEL_FONT;
    ctx.textBaseline = 'middle';
    ctx.textAlign = room ? 'left' : 'right';
    row.lines.forEach(line => {
      const y = crisp(line.y);
      ctx.globalAlpha = alpha * 0.4;
      ctx.beginPath();
      ctx.moveTo(x1, y);
      ctx.lineTo(x2, y);
      ctx.stroke();
      ctx.globalAlpha = alpha * 0.9;
      ctx.fillRect(x1 - 1, Math.round(line.y) - 1, 3, 3);
      ctx.fillRect(x2 - 1, Math.round(line.y) - 1, 3, 3);
      if (s.labels) {
        ctx.globalAlpha = alpha * 0.62;
        ctx.fillText(line.label, room ? x2 + 8 : x1 - 8, Math.round(line.y));
      }
    });
    ctx.textAlign = 'left';
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
  };

  const tick = now => {
    raf = 0;
    if (!visible || !alive) return;

    if (s.text !== activeText) {
      activeText = s.text;
      dragging = -1;
      frame.index = -1;
      frame.alpha = 0;
      clock = 0;
      placed = false;
      introKind = s.intro;
      introClock = 0;
      layoutKey = '';
    }

    if (sizeDirty) {
      sizeDirty = false;
      width = Math.max(1, container.clientWidth);
      height = Math.max(1, container.clientHeight);
      canvasPadX = -canvas.offsetLeft || 0;
      canvasPadY = -canvas.offsetTop || 0;
      const canvasWidth = Math.max(width, canvas.clientWidth || width);
      const canvasHeight = Math.max(height, canvas.clientHeight || height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pixelWidth = Math.round(canvasWidth * dpr);
      const pixelHeight = Math.round(canvasHeight * dpr);
      if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
      if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    }

    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    const { ink, accent } = palette();
    const view = ensureLayout(ink);
    const damping = 2 * Math.sqrt(SPRING) * (1 - clamp01(s.bounce) * 0.96);

    if (s.intro !== introKind) {
      introKind = s.intro;
      introClock = 0;
    }
    const introOn = introKind !== 'none' && !reducedMotion && glyphs.length > 0;
    if (introOn && fontsReady) introClock += dt;
    const progress = introOn ? clamp01((introClock - INTRO_DELAY) / Math.max(0.3, s.introDuration)) : 1;
    introducing = introOn && progress < 1;

    const sweeping = !introducing && s.sweep && !reducedMotion && !pointer.inside && dragging < 0;
    if (sweeping) clock += dt * s.speed;
    pulse += dt;

    let targetX = pointer.x;
    let targetY = pointer.y;
    if (sweeping && glyphs.length) {
      const cycle = 0.5 - 0.5 * Math.cos(clock * 0.45);
      const pos = cycle * Math.max(0, glyphs.length - 1);
      const idx = Math.floor(pos);
      const nextIdx = Math.min(glyphs.length - 1, idx + 1);
      const frac = pos - idx;
      const gA = glyphs[idx];
      const gB = glyphs[nextIdx];
      const ax = (gA.box.x1 + gA.box.x2) / 2;
      const ay = (gA.box.y1 + gA.box.y2) / 2;
      const bx = (gB.box.x1 + gB.box.x2) / 2;
      const by = (gB.box.y1 + gB.box.y2) / 2;
      targetX = ax + (bx - ax) * frac;
      targetY = ay + (by - ay) * frac;
    }

    const active = !introducing && (pointer.inside || sweeping || dragging >= 0);
    if (active && !placed) {
      lens.x = targetX;
      lens.y = targetY;
    }
    if (active) {
      const lag = pointer.inside ? 0.05 : 0.18;
      lens.x = approach(lens.x, targetX, dt, lag);
      lens.y = approach(lens.y, targetY, dt, lag);
    }
    placed = active;
    presence = approach(presence, s.reveal === 'area' && active && dragging < 0 ? 1 : 0, dt, 0.16);

    let moving = false;
    glyphs.forEach((glyph, i) => {
      if (i === dragging) {
        glyph.offset.x = approach(glyph.offset.x, pointer.x - grab.x, dt, 0.03);
        glyph.offset.y = approach(glyph.offset.y, pointer.y - grab.y, dt, 0.03);
        glyph.velocity.x = 0;
        glyph.velocity.y = 0;
        moving = true;
        return;
      }
      const { offset, velocity } = glyph;
      if (Math.abs(offset.x) < 0.05 && Math.abs(offset.y) < 0.05 && Math.hypot(velocity.x, velocity.y) < 0.5) {
        offset.x = 0;
        offset.y = 0;
        velocity.x = 0;
        velocity.y = 0;
        return;
      }
      if (s.bounce <= 0) {
        offset.x = approach(offset.x, 0, dt, 0.12);
        offset.y = approach(offset.y, 0, dt, 0.12);
        velocity.x = 0;
        velocity.y = 0;
      } else {
        velocity.x += (-SPRING * offset.x - damping * velocity.x) * dt;
        velocity.y += (-SPRING * offset.y - damping * velocity.y) * dt;
        offset.x += velocity.x * dt;
        offset.y += velocity.y * dt;
      }
      moving = true;
    });
    hasMovingGlyphs = moving;

    let typing = -1;
    if (introducing && introKind === 'type') {
      const step = 0.86 / glyphs.length;
      const cursorAt = Math.min(glyphs.length - 1, Math.floor(progress / step));
      typing = progress < 0.93 ? cursorAt : -1;
      glyphs.forEach((glyph, i) => {
        glyph.shown = i < cursorAt ? 1 : i === cursorAt ? smoothstep(0, step * 0.3, progress - i * step) : 0;
      });
    } else {
      glyphs.forEach(glyph => {
        glyph.shown = 1;
      });
    }

    const focus = introducing ? typing : dragging >= 0 ? dragging : active ? glyphAt(lens.x, lens.y) : -1;
    if (focus >= 0 && s.selection) {
      const glyph = glyphs[focus];
      const bx1 = glyph.box.x1 + glyph.offset.x - 6;
      const by1 = glyph.box.y1 + glyph.offset.y - 6;
      const bx2 = glyph.box.x2 + glyph.offset.x + 6;
      const by2 = glyph.box.y2 + glyph.offset.y + 6;
      if (frame.index < 0 || frame.alpha < 0.02) {
        frame.x1 = bx1;
        frame.y1 = by1;
        frame.x2 = bx2;
        frame.y2 = by2;
      }
      const glide = focus === dragging ? 0.02 : 0.08;
      frame.x1 = approach(frame.x1, bx1, dt, glide);
      frame.y1 = approach(frame.y1, by1, dt, glide);
      frame.x2 = approach(frame.x2, bx2, dt, glide);
      frame.y2 = approach(frame.y2, by2, dt, glide);
      frame.index = focus;
    }
    frame.alpha = approach(frame.alpha, focus >= 0 && s.selection ? 1 : 0, dt, 0.1);

    glyphs.forEach((glyph, i) => {
      const target = introducing
        ? introKind === 'type' && (i === typing || (typing >= 0 && i > typing))
          ? 1
          : 0
        : s.reveal === 'letter' && i === focus && i !== dragging
          ? 1
          : 0;
      if (introducing && glyph.shown === 0) glyph.outline = target;
      glyph.outline = approach(glyph.outline, target, dt, 0.09);
      if (Math.abs(glyph.outline - target) > 0.002) moving = true;
      else glyph.outline = target;
    });

    guideAlpha = approach(guideAlpha, s.guides && !introducing && focus >= 0 ? 1 : 0, dt, 0.14);

    const hovering = !introducing && focus >= 0 && pointer.inside;
    const nextCursor = dragging >= 0 ? 'grabbing' : hovering && s.draggable ? 'grab' : '';
    if (nextCursor !== cursor) {
      cursor = nextCursor;
      container.style.cursor = nextCursor;
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const blitOriginX = -canvasPadX * dpr;
    const blitOriginY = -canvasPadY * dpr;

    for (const glyph of glyphs) {
      const moved = Math.hypot(glyph.offset.x, glyph.offset.y);
      if (moved > 1) {
        ctx.globalAlpha = Math.min(1, moved / 24) * 0.55;
        blit(ctx, glyph.dashes, 0, 0, blitOriginX, blitOriginY);
        ctx.globalAlpha = 1;
      }
    }

    if (guideAlpha > 0.005 && frame.index >= 0 && glyphs[frame.index]) {
      drawLines(view, view.rows[glyphs[frame.index].row], accent, guideAlpha * 0.6);
    }

    glyphs.forEach(glyph => {
      if (glyph.shown < 0.001) return;
      if (glyph.outline < 0.999) {
        ctx.globalAlpha = (1 - glyph.outline) * glyph.shown;
        blit(ctx, glyph.fill, glyph.offset.x, glyph.offset.y, blitOriginX, blitOriginY);
      }
      if (glyph.outline > 0.001) {
        ctx.globalAlpha = glyph.outline * glyph.shown;
        blit(ctx, glyph.dashes, glyph.offset.x, glyph.offset.y, blitOriginX, blitOriginY);
      }
      ctx.globalAlpha = 1;
    });

    if (presence > 0.001) drawReveal();
    drawFrame(accent);

    const settling =
      moving ||
      introducing ||
      (guideAlpha > 0.005 && guideAlpha < 0.995) ||
      Math.abs(presence - (s.reveal === 'area' && active && dragging < 0 ? 1 : 0)) > 0.002 ||
      (frame.alpha > 0.01 && frame.alpha < 0.99);

    if ((active || settling) && visible && alive) raf = requestAnimationFrame(tick);
  };

  const setQuote = (nextIdx, withIntro = true) => {
    quoteIndex = ((nextIdx % QUOTES.length) + QUOTES.length) % QUOTES.length;
    idleMs = 0;
    s.intro = withIntro ? 'type' : 'none';
    s.text = QUOTES[quoteIndex];
    container.setAttribute('aria-label', s.text);
    invalidateLayout();
  };

  const resize = () => {
    sizeDirty = true;
    wake();
  };

  const locate = e => {
    const rect = container.getBoundingClientRect();
    pointer.x = e.clientX - rect.left;
    pointer.y = e.clientY - rect.top;
  };

  const onMove = e => {
    locate(e);
    pointer.inside = true;
    idleMs = 0;
    wake();
  };

  const onLeave = () => {
    if (dragging >= 0) return;
    pointer.inside = false;
    wake();
  };

  const onDown = e => {
    locate(e);
    pointer.inside = true;
    idleMs = 0;
    const primary = e.pointerType !== 'mouse' || e.button === 0;
    const index = introducing || !primary ? -1 : glyphAt(pointer.x, pointer.y);
    if (s.draggable && index >= 0) {
      dragging = index;
      grab.x = pointer.x - glyphs[index].offset.x;
      grab.y = pointer.y - glyphs[index].offset.y;
      try {
        container.setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore capture errors on synthetic pointers.
      }
    }
    wake();
  };

  const onUp = e => {
    if (dragging >= 0) {
      dragging = -1;
      try {
        container.releasePointerCapture?.(e.pointerId);
      } catch {
        // Ignore capture errors on synthetic pointers.
      }
      const rect = container.getBoundingClientRect();
      pointer.inside =
        e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
    }
    wake();
  };

  const onKeyDown = e => {
    if (!window.__portfolioReady || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    e.stopPropagation();
    setQuote(quoteIndex + (e.key === 'ArrowRight' ? 1 : -1), true);
  };

  container.addEventListener('pointermove', onMove, { passive: true });
  container.addEventListener('pointerenter', onMove, { passive: true });
  container.addEventListener('pointerdown', onDown, { passive: true });
  container.addEventListener('pointerup', onUp, { passive: true });
  container.addEventListener('pointercancel', onUp, { passive: true });
  container.addEventListener('pointerleave', onLeave, { passive: true });
  container.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('contextrestored', invalidateLayout);

  const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  resizeObserver?.observe(container);
  window.addEventListener('resize', resize, { passive: true });

  const intersectionObserver = typeof IntersectionObserver !== 'undefined'
    ? new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) {
        pointer.inside = false;
        dragging = -1;
        placed = false;
        frame.alpha = 0;
        cursor = '';
        container.style.cursor = '';
      } else {
        wake();
      }
    })
    : null;
  intersectionObserver?.observe(container);

  const themeObserver = typeof MutationObserver !== 'undefined'
    ? new MutationObserver(invalidateLayout)
    : null;
  if (themeObserver) {
    for (const node of [document.documentElement, document.body]) {
      if (node) themeObserver.observe(node, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] });
    }
  }

  if (document.fonts?.ready) document.fonts.ready.then(fontsLoaded, fontsLoaded);

  if (!reducedMotion) {
    cycleTimer = window.setInterval(() => {
      const pageVisible = !meSection || meSection.classList.contains('is-active');
      if (document.hidden || !visible || !pageVisible || isBusy()) {
        idleMs = 0;
        return;
      }
      idleMs += 250;
      if (idleMs >= AUTO_INTERVAL_MS) {
        idleMs = 0;
        setQuote(quoteIndex + 1, true);
      }
    }, 250);
  }

  resize();

  return {
    setQuote,
    destroy() {
      alive = false;
      cancelAnimationFrame(raf);
      if (cycleTimer) clearInterval(cycleTimer);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', resize);
      intersectionObserver?.disconnect();
      themeObserver?.disconnect();
      container.style.cursor = '';
      container.removeEventListener('pointermove', onMove);
      container.removeEventListener('pointerenter', onMove);
      container.removeEventListener('pointerdown', onDown);
      container.removeEventListener('pointerup', onUp);
      container.removeEventListener('pointercancel', onUp);
      container.removeEventListener('pointerleave', onLeave);
      container.removeEventListener('keydown', onKeyDown);
      canvas.removeEventListener('contextrestored', invalidateLayout);
    }
  };
}
