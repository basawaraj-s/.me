import gsap from 'gsap';
import { toast } from './toast.js';
import { easeOut, easeAway, tokens } from './motion.js';
import { splitText } from './textSplitter.js';

/**
 * @typedef {{ onPageChange?: (label: string, direction: number) => void }} NavigationOptions
 * @typedef {{ intro: () => void, setPage: (id: string, push: boolean) => void }} NavigationController
 */

/**
 * Connects hash navigation, transitions, and keyboard shortcuts to page sections.
 *
 * @param {NavigationOptions} [options] - Callback for changes to the visible page.
 * @returns {NavigationController} Navigation controls used at application startup.
 */
export function initNavigation(options = {}) {
  const { onPageChange } = options;
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const BASE_TITLE = document.title;

  const dock = document.getElementById('ldock');
  const trigger = document.getElementById('ldTrigger');
  const rail = document.getElementById('ldRail');
  const pageEl = document.getElementById('page');
  const navItems = dock ? Array.from(dock.querySelectorAll('.ld-item[data-page]')) : [];
  const resumeBtn = document.getElementById('resumeBtn');

  const PAGES = ['me', 'projects', 'experience'];
  const PAGE_LABELS = { me: 'Me', projects: 'Projects', experience: 'Experience' };
  let currentPage = null;
  let targetId = null;
  let flow = null;
  let dockHover = false;
  let dockKeyboard = false;
  const animate = !REDUCED;

  function setDockOpen(open, restoreFocus = false) {
    if (!dock || !trigger || !rail) return;
    dock.dataset.open = String(open);
    trigger.setAttribute('aria-expanded', String(open));
    trigger.tabIndex = open ? -1 : 0;
    rail.inert = !open;
    rail.setAttribute('aria-hidden', String(!open));
    if (!open && restoreFocus) {
      trigger.focus({ preventScroll: true });
    }
  }

  function intro() {}

  const heroEls = {
    band: document.querySelector('.quality-band'),
    name: document.querySelector('.quality-band-name'),
    quote: document.querySelector('.quality-band-quote'),
    bio: document.querySelector('.quality-bio'),
    avatar: document.querySelector('.quality-avatar'),
  };
  let heroReady = false;

  if (animate && heroEls.name && heroEls.quote && heroEls.bio) {
    splitText(heroEls.name, 'chars', true);
    splitText(heroEls.quote, 'words', true);
    splitText(heroEls.bio, 'words', false);
  }

  /** @param {boolean} first - Whether this is the first portfolio page reveal. */
  function playMe(first) {
    const { band, name, quote, bio, avatar } = heroEls;
    if (!band || !name || !quote || !bio || !avatar) return;
    const nameU = splitText(name, 'chars', true).units;
    const quoteU = splitText(quote, 'words', true).units;
    const bioU = splitText(bio, 'words', false).units;
    heroReady = false;
    band.classList.remove('is-done');

    gsap.set(band, { clipPath: 'inset(0 50% 0 50%)' });
    gsap.set([nameU, quoteU], { yPercent: 115 });
    gsap.set(bioU, { autoAlpha: 0, y: 14 });
    gsap.set(avatar, { autoAlpha: 0, scale: .9 });

    return gsap.timeline({
      delay: first ? .5 : 0,
      defaults: { ease: 'power3.out' },
      onComplete: () => {
        band.classList.add('is-done');
        gsap.set(band, { clearProps: 'clipPath' });
        heroReady = true;
      },
    })
      .to(avatar, { autoAlpha: 1, scale: 1, duration: .9, ease: 'expo.out' }, 0.05)
      .to(band, { clipPath: 'inset(0 0% 0 0%)', duration: 1, ease: 'expo.inOut' }, 0.15)
      .to(nameU, { yPercent: 0, duration: .8, stagger: .04, ease: 'power4.out' }, 0.8)
      .to(quoteU, { yPercent: 0, duration: .8, stagger: .06, ease: 'power4.out' }, 0.9)
      .to(bioU, { autoAlpha: 1, y: 0, duration: .6, stagger: .018 }, 1.0);
  }

  /** @param {Element} section - Newly activated page section. */
  function enterGeneric(section) {
    const els = section.querySelectorAll('[data-enter]');
    if (!els.length) return null;
    return gsap.fromTo(els,
      { autoAlpha: 0, y: tokens.shift.tabs },
      {
        autoAlpha: 1, y: 0, duration: tokens.duration.panelIn, stagger: 0.05, ease: easeOut,
        clearProps: 'opacity,visibility,transform',
      });
  }

  /**
   * Replaces the active page and starts its entrance animation.
   *
   * @param {HTMLElement} next - Page section to display.
   * @param {boolean} first - Whether this is the initial page.
   */
  function swap(next, first) {
    if (currentPage) {
      currentPage.classList.remove('is-active');
      gsap.set(currentPage, { clearProps: 'opacity,visibility,transform' });
      const els = currentPage.querySelectorAll('[data-enter]');
      if (els.length) gsap.set(els, { clearProps: 'opacity,visibility,transform' });
    }
    document.querySelectorAll('.page-section.is-active').forEach(section => {
      if (section !== next) section.classList.remove('is-active');
    });
    next.classList.add('is-active');
    currentPage = next;
    if (pageEl) pageEl.scrollTop = 0;
    if (onPageChange) {
      onPageChange(PAGE_LABELS[next.dataset.page] || 'Me', 0);
    }
    if (!animate) return;
    flow = (next.id === 'page-me' && heroEls.band) ? playMe(first) : enterGeneric(next);
  }

  /**
   * Updates the active page and optionally records it in browser history.
   *
   * @param {string} id - Page identifier from a tab, menu, or URL hash.
   * @param {boolean} push - Whether to create a browser history entry.
   */
  function setPage(id, push) {
    if (PAGES.indexOf(id) === -1) {
      id = 'me';
      if (!push && window.location.hash !== '#me') {
        try { history.replaceState(null, '', '#me'); } catch (e) { }
      }
    }
    if (id === targetId) return;
    const next = document.getElementById('page-' + id);
    if (!next) return;

    const first = targetId === null;
    const prevIdx = first ? 0 : PAGES.indexOf(targetId);
    const dir = PAGES.indexOf(id) >= prevIdx ? 1 : -1;
    targetId = id;

    const activeIdx = Math.max(0, PAGES.indexOf(id));
    if (dock) {
      dock.style.setProperty('--ld-index', String(activeIdx));
    }
    navItems.forEach((btn, idx) => {
      const isCur = idx === activeIdx;
      btn.setAttribute('aria-selected', isCur ? 'true' : 'false');
      if (isCur) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
    if (trigger && navItems[activeIdx]) {
      const icon = navItems[activeIdx].querySelector('svg');
      if (icon) trigger.replaceChildren(icon.cloneNode(true));
      trigger.setAttribute('aria-label', `Open navigation — ${PAGE_LABELS[id] || 'Me'}`);
    }

    document.title = id === 'me'
      ? BASE_TITLE
      : 'Basawaraj — ' + id.charAt(0).toUpperCase() + id.slice(1);

    if (push) {
      try { history.pushState(null, '', '#' + id); } catch (e) { }
    }

    if (onPageChange) {
      onPageChange(PAGE_LABELS[id] || 'Me', dir);
    }

    if (flow) { flow.kill(); flow = null; }
    const outgoing = currentPage;
    if (!outgoing || !animate) {
      swap(next, first);
      return;
    }

    if (next === outgoing) {
      flow = gsap.to(outgoing, {
        autoAlpha: 1,
        y: 0,
        duration: tokens.duration.panelOut,
        ease: easeOut,
        clearProps: 'opacity,visibility,transform',
      });
      return;
    }

    flow = gsap.to(outgoing, {
      autoAlpha: 0,
      y: -tokens.shift.handoff,
      duration: tokens.duration.panelOut,
      ease: easeAway,
      onComplete: () => swap(next, false),
    });
  }

  if (heroEls.name) {
    heroEls.name.addEventListener('pointerover', (e) => {
      if (!heroReady || !animate || !heroEls.name._split) return;
      const u = e.target.closest('.split-unit');
      if (!u) return;
      const units = heroEls.name._split.units;
      const i = units.indexOf(u);
      if (i === -1) return;
      const lift = [-22, -11, -5];
      units.forEach((el, j) => {
        const d = Math.abs(j - i);
        if (d > 2) return;
        gsap.fromTo(el, { yPercent: 0 },
          {
            yPercent: lift[d], duration: .18, delay: d * .04, ease: 'power2.out',
            yoyo: true, repeat: 1, overwrite: 'auto',
            onComplete: () => gsap.set(el, { yPercent: 0 }),
          });
      });
    });
  }

  if (dock && trigger) {
    trigger.addEventListener('click', () => {
      setDockOpen(true);
      const idx = Number(dock.style.getPropertyValue('--ld-index')) || 0;
      navItems[idx]?.focus({ preventScroll: true });
    });

    dock.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse' || (e.pointerType === 'pen' && e.buttons === 0)) {
        dockHover = true;
        setDockOpen(true);
      }
    });

    dock.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'touch') return;
      dockHover = false;
      const hasFocus = dock.contains(document.activeElement);
      if (!(dockKeyboard && hasFocus)) setDockOpen(false, hasFocus);
    });

    dock.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && dock.dataset.open === 'true') {
        e.preventDefault();
        setDockOpen(false, true);
      }
    });

    document.addEventListener('pointerdown', (e) => {
      dockKeyboard = false;
      if (e.target instanceof Node && !dock.contains(e.target)) {
        dockHover = false;
        setDockOpen(false, dock.contains(document.activeElement));
      }
    }, true);

    document.addEventListener('keydown', () => {
      dockKeyboard = true;
    }, true);
  }

  navItems.forEach((item, index) => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const pageId = item.dataset.page;
      if (pageId) setPage(pageId, true);
      if (!dockHover && !dockKeyboard) setDockOpen(false, true);
    });

    item.addEventListener('keydown', (e) => {
      let nextIdx = -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') nextIdx = (index + 1) % navItems.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') nextIdx = (index + navItems.length - 1) % navItems.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = navItems.length - 1;
      if (nextIdx === -1) return;
      e.preventDefault();
      e.stopPropagation();
      navItems[nextIdx]?.focus({ preventScroll: true });
      const pageId = navItems[nextIdx]?.dataset.page;
      if (pageId) setPage(pageId, true);
    });
  });

  const syncHash = () => {
    if (!window.__portfolioReady) return;
    const hash = window.location.hash.replace('#', '') || 'me';
    setPage(hash, false);
  };

  window.addEventListener('popstate', syncHash);
  window.addEventListener('hashchange', syncHash);

  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || !window.__portfolioReady) return;
    if (document.querySelector('dialog[open]')) return;
    if (e.target && e.target.matches && e.target.matches('input, textarea, select, [contenteditable="true"]')) return;
    const ctxMenu = document.getElementById('ctxMenu');
    if (ctxMenu && ctxMenu.classList.contains('is-open')) return;
    const cur = currentPage ? PAGES.indexOf(currentPage.dataset.page) : 0;
    let next = -1;
    if (e.key === '1') next = 0;
    else if (e.key === '2') next = 1;
    else if (e.key === '3') next = 2;
    else if (e.key === 'ArrowRight') next = Math.min(cur + 1, PAGES.length - 1);
    else if (e.key === 'ArrowLeft') next = Math.max(cur - 1, 0);
    if (next > -1 && next !== cur) setPage(PAGES[next], true);
  });

  if (resumeBtn) {
    resumeBtn.addEventListener('click', () => {
      toast('Resume · soon');
      if (REDUCED) return;
      resumeBtn.classList.remove('nudge');
      void resumeBtn.offsetWidth;
      resumeBtn.classList.add('nudge');
      resumeBtn.addEventListener('animationend', () => resumeBtn.classList.remove('nudge'), { once: true });
    });
  }

  return {
    intro,
    setPage,
  };
}
