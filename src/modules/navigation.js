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

  const pill = document.getElementById('pill');
  const thumb = document.getElementById('pillThumb');
  const pageEl = document.getElementById('page');
  const items = pill ? pill.querySelectorAll('.item') : [];
  const navItems = pill ? Array.from(pill.querySelectorAll('.item[data-page]')) : [];
  const resumeBtn = document.getElementById('resumeBtn');

  const PAGES = ['me', 'projects', 'experience'];
  const PAGE_LABELS = { me: 'Me', projects: 'Projects', experience: 'Experience' };
  let currentPage = null;
  let targetId = null;
  let flow = null;
  const animate = !REDUCED;

  // Staggered intro for nav items
  function intro() {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      items.forEach(t => t.classList.add('in'));
      setTimeout(() => pill && pill.classList.add('settled'), 700);
    }));
  }

  items.forEach(item => {
    item.addEventListener('pointerenter', (e) => {
      const r = item.getBoundingClientRect();
      const fromLeft = e.clientX < r.left + r.width / 2;
      item.style.setProperty('--fill-origin', fromLeft ? 'left center' : 'right center');
    });
  });

  let activeNav = null;
  /**
   * Aligns the selection indicator with a navigation button.
   *
   * @param {HTMLElement | null} item - Currently selected navigation item.
   * @param {boolean} withTransition - Whether to animate the movement.
   */
  function moveThumb(item, withTransition) {
    if (!item || !thumb) return;
    const place = () => {
      thumb.style.width = item.offsetWidth + 'px';
      thumb.style.height = item.offsetHeight + 'px';
      thumb.style.top = item.offsetTop + 'px';
      thumb.style.transform = 'translateX(' + item.offsetLeft + 'px)';
    };
    if (withTransition) {
      place();
    } else {
      thumb.style.transition = 'none';
      place();
      void thumb.offsetWidth;
      thumb.style.transition = '';
    }
    thumb.classList.add('ready');
  }

  window.addEventListener('resize', () => moveThumb(activeNav, false));

  /** @param {Element | null} el - Navigation button receiving feedback. */
  function pop(el) {
    if (!el || REDUCED) return;
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
    el.addEventListener('animationend', () => el.classList.remove('pop'), { once: true });
  }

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
    requestAnimationFrame(updateFooterParallax);
    if (onPageChange) {
      onPageChange(PAGE_LABELS[next.dataset.page] || 'Me', 0);
    }
    if (!animate) return;
    flow = next.id === 'page-me' ? playMe(first) : enterGeneric(next);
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

    navItems.forEach(i => {
      const isCur = i.dataset.page === id;
      i.classList.toggle('is-active', isCur);
      i.setAttribute('aria-selected', isCur ? 'true' : 'false');
    });
    activeNav = navItems.find(i => i.dataset.page === id) || null;
    moveThumb(activeNav, !first);
    if (!first) pop(activeNav);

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

  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const pageId = item.dataset.page;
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

  const siteFooter = document.getElementById('siteFooter');
  const footerInner = document.getElementById('footerInner');
  let footerRaf = null;

  function updateFooterParallax() {
    footerRaf = null;
    if (!pageEl || !siteFooter || !footerInner) return;
    if (REDUCED || window.innerHeight <= 520) {
      footerInner.style.transform = '';
      return;
    }
    const footerH = siteFooter.offsetHeight;
    if (!footerH) return;
    const maxScroll = Math.max(0, pageEl.scrollHeight - pageEl.clientHeight);
    if (maxScroll <= 0) {
      footerInner.style.transform = '';
      return;
    }
    const remaining = Math.max(0, maxScroll - pageEl.scrollTop);
    const progress = 1 - Math.min(1, remaining / footerH);
    const offset = Math.round((1 - progress) * -24);
    footerInner.style.transform = progress >= 1 ? '' : `translate3d(0, ${offset}px, 0)`;
  }

  function scheduleFooterParallax() {
    if (!footerRaf) {
      footerRaf = requestAnimationFrame(updateFooterParallax);
    }
  }

  if (pageEl && siteFooter && footerInner) {
    pageEl.addEventListener('scroll', scheduleFooterParallax, { passive: true });
    window.addEventListener('resize', scheduleFooterParallax, { passive: true });
  }

  const footerTopBtn = document.getElementById('footerTopBtn');
  if (footerTopBtn && pageEl) {
    footerTopBtn.addEventListener('click', () => {
      pageEl.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' });
    });
  }

  document.querySelectorAll('[data-footer-nav]').forEach(link => {
    link.addEventListener('click', (e) => {
      const pageId = link.getAttribute('data-footer-nav');
      if (!pageId) return;
      e.preventDefault();
      if (pageId === targetId && pageEl) {
        pageEl.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' });
      } else {
        setPage(pageId, true);
      }
    });
  });

  return {
    intro,
    setPage,
  };
}
