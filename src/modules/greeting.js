import { HELLOS, NICE_MESSAGE, GREETING_TIMINGS } from '../data/hellos.js';

/**
 * Runs the multilingual greeting and reveals the portfolio after it finishes.
 *
 * @param {() => void} [onEnter] - Callback once the main stage becomes visible.
 * @returns {void}
 */
export function initGreeting(onEnter) {
  const { WORD_STEP, WORD_OUT, NICE_LEAD, NICE_HOLD } = GREETING_TIMINGS;
  const body = document.body;
  const hellos = document.getElementById('hellos');
  if (!hellos) {
    window.__portfolioReady = true;
    body.classList.add('reveal');
    body.setAttribute('aria-busy', 'false');
    if (onEnter) onEnter();
    return;
  }

  hellos.replaceChildren();

  const items = HELLOS.map(word => {
    const el = document.createElement('div');
    el.className = 'hello-item';
    el.textContent = word;
    hellos.appendChild(el);
    return el;
  });

  const nice = document.createElement('div');
  nice.className = 'nice-message';
  nice.textContent = NICE_MESSAGE;
  hellos.appendChild(nice);

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** @type {Array<ReturnType<typeof setTimeout>>} */
  const timers = [];
  let dead = false;
  /**
   * Runs a callback after a delay unless the greeting has been cancelled.
   *
   * @param {number} ms - Delay in milliseconds.
   * @param {() => void} fn - Work to run after the delay.
   * @returns {ReturnType<typeof setTimeout>} Scheduled timer handle.
   */
  const after = (ms, fn) => {
    const id = setTimeout(() => { if (!dead) fn(); }, ms);
    timers.push(id);
    return id;
  };
  const killTimers = () => {
    dead = true;
    timers.forEach(clearTimeout);
    timers.length = 0;
  };

  /**
   * Makes visible characters independently animatable for the exit burst.
   *
   * @param {HTMLElement} el - Currently visible greeting element.
   * @returns {HTMLElement[]} Individual character spans.
   */
  function splitChars(el) {
    const text = el.textContent;
    el.textContent = '';
    const frag = document.createDocumentFragment();
    const chars = [];
    for (const ch of text) {
      const span = document.createElement('span');
      span.className = 'char';
      if (ch === ' ') span.textContent = '\u00A0';
      else span.textContent = ch;
      frag.appendChild(span);
      chars.push(span);
    }
    el.appendChild(frag);
    return chars;
  }

  function showOnlyNice() {
    for (const el of items) el.classList.remove('visible');
    nice.classList.add('visible');
  }

  function startGreeting() {
    if (reduce) {
      showOnlyNice();
      after(1800, exitGreeting);
      return;
    }

    let i = 0;
    (function step() {
      if (i >= items.length) {
        after(NICE_LEAD, () => {
          nice.classList.add('visible');
          after(NICE_HOLD, exitGreeting);
        });
        return;
      }
      const cur = items[i++];
      cur.classList.add('visible');
      after(WORD_STEP, () => {
        cur.classList.remove('visible');
        after(WORD_OUT, step);
      });
    })();
  }

  let burst = false;
  function exitGreeting() {
    if (burst) return;
    burst = true;

    if (reduce) {
      body.classList.add('greeting-skip');
      body.classList.add('greeting-off');
      setTimeout(enterPortfolio, 300);
      return;
    }

    const visible = hellos.querySelectorAll('.hello-item.visible, .nice-message.visible');
    const all = [];
    for (const el of visible) all.push(...splitChars(el));

    if (!all.length) {
      body.classList.add('greeting-off');
      setTimeout(enterPortfolio, 300);
      return;
    }

    const cx = window.innerWidth * 0.5;
    const cy = window.innerHeight * 0.5;

    // Read geometry before writing styles to avoid layout thrashing.
    const coords = new Array(all.length);
    for (let n = 0; n < all.length; n++) {
      const r = all[n].getBoundingClientRect();
      coords[n] = {
        mx: r.left + r.width * 0.5,
        my: r.top + r.height * 0.5,
      };
    }

    for (let n = 0; n < all.length; n++) {
      const ch = all[n];
      const { mx, my } = coords[n];

      let dx = mx - cx, dy = my - cy;
      const len = Math.hypot(dx, dy);
      if (len >= 1) {
        dx /= len;
        dy /= len;
      } else {
        const angle = (n / Math.max(1, all.length)) * Math.PI * 2;
        dx = Math.cos(angle);
        dy = Math.sin(angle);
      }

      const a = (Math.random() - 0.5) * 0.9;
      const ca = Math.cos(a), sa = Math.sin(a);
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isNarrow = vw <= 640;
      const push = isNarrow
        ? Math.min(vw * 0.28, vh * 0.22) * (0.55 + Math.random() * 0.45)
        : 300 + Math.random() * 520;

      let tx = (dx * ca - dy * sa) * push;
      let ty = (dx * sa + dy * ca) * push - (isNarrow ? 16 : 40);

      if (isNarrow) {
        const pad = 20;
        tx = Math.max(pad - mx, Math.min(vw - pad - mx, tx));
        ty = Math.max(pad - my, Math.min(vh - pad - my, ty));
      }

      ch.style.setProperty('--tx', tx.toFixed(0) + 'px');
      ch.style.setProperty('--ty', ty.toFixed(0) + 'px');
      ch.style.setProperty('--rot', ((Math.random() - 0.5) * 720).toFixed(0) + 'deg');
      ch.style.setProperty('--delay', (Math.random() * 200).toFixed(0) + 'ms');
    }

    requestAnimationFrame(() => {
      hellos.classList.add('explode');
      body.classList.add('greeting-off');
    });

    setTimeout(enterPortfolio, 180);
  }

  const skipEvents = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
  function removeSkipListeners() {
    skipEvents.forEach(ev => window.removeEventListener(ev, skip));
  }

  function enterPortfolio() {
    if (window.__portfolioReady) return;
    window.__portfolioReady = true;
    removeSkipListeners();
    body.classList.add('reveal');
    if (onEnter) onEnter();
  }

  let finished = false;
  function finish() {
    if (finished) return;
    finished = true;
    body.setAttribute('aria-busy', 'false');
    startGreeting();
  }

  let skipped = false;
  function skip() {
    if (skipped || window.__portfolioReady) return;
    skipped = true;
    removeSkipListeners();
    killTimers();
    finished = true;
    burst = true;
    body.setAttribute('aria-busy', 'false');
    body.classList.add('greeting-skip');
    body.classList.add('greeting-off');
    setTimeout(enterPortfolio, 250);
  }

  skipEvents.forEach(ev =>
    window.addEventListener(ev, skip, { passive: true })
  );

  // Start after the first paint; font downloads must not delay the intro.
  requestAnimationFrame(() => requestAnimationFrame(finish));
}
