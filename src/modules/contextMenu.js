/**
 * @typedef {{
 *   onNavigate?: (pageId: string) => void,
 *   onToggleTheme?: () => void,
 *   onResume?: () => void
 * }} ContextMenuOptions
 */

/**
 * Initializes the custom context menu, keyboard actions, and focus recovery.
 *
 * @param {ContextMenuOptions} [options] - Application callbacks for menu actions.
 * @returns {void}
 */
export function initContextMenu({ onNavigate, onToggleTheme, onResume } = {}) {
  const ctxMenu = document.getElementById('ctxMenu');
  if (!ctxMenu) return;

  const ctxThemeLabel = document.getElementById('ctxThemeLabel');
  let isOpen = false;
  let backdrop = null;
  let focusIdx = -1;
  let lastActiveElement = null;

  /** @returns {HTMLElement[]} All currently rendered menu choices. */
  function getItems() {
    return Array.from(ctxMenu.querySelectorAll('.ctx-item'));
  }

  function updateThemeLabel() {
    if (!ctxThemeLabel) return;
    const isDark = (document.documentElement.dataset.theme || 'light') === 'dark';
    ctxThemeLabel.textContent = isDark ? 'Switch to Light' : 'Switch to Dark';
  }

  function updateActiveNav() {
    const activePage = document.querySelector('.page-section.is-active');
    const activeId = activePage ? activePage.dataset.page : 'me';
    ctxMenu.querySelectorAll('.ctx-item[data-action="nav"]').forEach(item => {
      item.classList.toggle('ctx-active', item.dataset.page === activeId);
    });
  }

  let cachedMenuW = 0;
  let cachedMenuH = 0;

  function assignStagger() {
    const items = getItems();
    items.forEach((item, i) => {
      item.style.setProperty('--ctx-d', (i * 30) + 'ms');
    });
  }
  assignStagger();

  /** @returns {{width: number, height: number}} Cached menu dimensions. */
  function measureMenu() {
    if (cachedMenuW && cachedMenuH) return { width: cachedMenuW, height: cachedMenuH };
    ctxMenu.style.left = '-9999px';
    ctxMenu.style.top = '-9999px';
    ctxMenu.classList.add('is-open');
    const rect = ctxMenu.getBoundingClientRect();
    ctxMenu.classList.remove('is-open');
    cachedMenuW = rect.width || 240;
    cachedMenuH = rect.height || 300;
    return { width: cachedMenuW, height: cachedMenuH };
  }

  /**
   * Opens the menu at a viewport-clamped pointer position.
   *
   * @param {number} x - Requested horizontal viewport position.
   * @param {number} y - Requested vertical viewport position.
   */
  function open(x, y) {
    if (isOpen) close();

    lastActiveElement = document.activeElement;
    updateThemeLabel();
    updateActiveNav();

    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const { width: menuW, height: menuH } = measureMenu();
    const pad = 8;

    let finalX = x;
    let finalY = y;

    if (x + menuW + pad > vw) finalX = vw - menuW - pad;
    if (finalX < pad) finalX = pad;

    if (y + menuH + pad > vh) finalY = vh - menuH - pad;
    if (finalY < pad) finalY = pad;

    const originX = x >= finalX + menuW * 0.5 ? 'right' : 'left';
    const originY = y >= finalY + menuH * 0.5 ? 'bottom' : 'top';
    ctxMenu.style.setProperty('--ctx-origin', originY + ' ' + originX);

    ctxMenu.style.left = finalX + 'px';
    ctxMenu.style.top = finalY + 'px';

    backdrop = document.createElement('div');
    backdrop.className = 'ctx-backdrop';
    backdrop.addEventListener('mousedown', () => close());
    backdrop.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      close();
      requestAnimationFrame(() => {
        open(e.clientX, e.clientY);
      });
    });
    document.body.appendChild(backdrop);

    isOpen = true;
    focusIdx = -1;
    ctxMenu.classList.add('is-open');
    ctxMenu.focus();
  }

  function close(restoreFocus = true) {
    if (!isOpen) return;
    isOpen = false;
    focusIdx = -1;
    ctxMenu.classList.remove('is-open');

    getItems().forEach(item => item.classList.remove('ctx-focused'));

    if (backdrop) {
      backdrop.remove();
      backdrop = null;
    }

    if (restoreFocus && lastActiveElement && typeof lastActiveElement.focus === 'function' && document.body.contains(lastActiveElement)) {
      lastActiveElement.focus();
    }
    lastActiveElement = null;
  }

  // Do not preserve an open custom menu across reloads or back-forward cache restores.
  window.addEventListener('pagehide', close);
  window.addEventListener('pageshow', close);

  /** @param {number} idx - Index to focus, wrapping at both ends. */
  function setFocus(idx) {
    const items = getItems();
    if (!items.length) return;
    items.forEach(item => item.classList.remove('ctx-focused'));
    focusIdx = ((idx % items.length) + items.length) % items.length;
    items[focusIdx].classList.add('ctx-focused');
    items[focusIdx].scrollIntoView({ block: 'nearest' });
  }

  ctxMenu.addEventListener('keydown', (e) => {
    if (!isOpen) return;

    if (e.key === 'Escape' || e.key === 'Tab') {
      e.preventDefault();
      e.stopPropagation();
      close();
      return;
    }

    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      e.stopPropagation();
      return;
    }

    if (e.key === 't' || e.key === 'T') {
      e.preventDefault();
      e.stopPropagation();
      const themeItem = ctxMenu.querySelector('.ctx-item[data-action="theme"]');
      if (themeItem) themeItem.click();
      return;
    }

    if (e.key === '1' || e.key === '2' || e.key === '3') {
      e.preventDefault();
      e.stopPropagation();
      const pageMap = { '1': 'me', '2': 'projects', '3': 'experience' };
      const navItem = ctxMenu.querySelector(`.ctx-item[data-action="nav"][data-page="${pageMap[e.key]}"]`);
      if (navItem) navItem.click();
      return;
    }

    const items = getItems();
    if (!items.length) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      e.stopPropagation();
      setFocus(focusIdx + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      setFocus(focusIdx - 1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      if (focusIdx >= 0 && focusIdx < items.length) {
        items[focusIdx].click();
      }
    }
  });

  ctxMenu.addEventListener('click', (e) => {
    const item = e.target.closest('.ctx-item');
    if (!item) return;

    const action = item.dataset.action;

    if (action === 'nav') {
      const pageId = item.dataset.page;
      if (pageId && onNavigate) {
        onNavigate(pageId);
      } else if (pageId) {
        const navBtn = document.querySelector('#ldock .ld-item[data-page="' + pageId + '"]');
        if (navBtn) navBtn.click();
      }
      const inHiddenPage = lastActiveElement && typeof lastActiveElement.closest === 'function' && lastActiveElement.closest('.page-section');
      close(!inHiddenPage);
      if (inHiddenPage) {
        document.getElementById('page')?.focus({ preventScroll: true });
      }
    } else if (action === 'theme') {
      if (onToggleTheme) {
        onToggleTheme();
      } else {
        const themeHandle = document.getElementById('themeHandle');
        if (themeHandle) themeHandle.click();
      }
      close();
    } else if (action === 'resume') {
      if (onResume) {
        onResume();
      } else {
        const resumeBtn = document.getElementById('resumeBtn');
        if (resumeBtn) resumeBtn.click();
      }
      close();
    } else if (action === 'refresh') {
      close();
      window.location.reload();
    } else if (action === 'link') {
      close();
    }
  });

  document.addEventListener('contextmenu', (e) => {
    if (!window.__portfolioReady) return;
    if (e.target && e.target.closest && e.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    e.preventDefault();
    open(e.clientX, e.clientY);
  });

  window.addEventListener('scroll', () => { if (isOpen) close(); }, { passive: true, capture: true });
  window.addEventListener('resize', () => {
    cachedMenuW = 0;
    cachedMenuH = 0;
    if (isOpen) close();
  }, { passive: true });
  document.addEventListener('themechange', updateThemeLabel);
  if (typeof MutationObserver !== 'undefined' && document.documentElement) {
    new MutationObserver(updateThemeLabel).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) {
      e.preventDefault();
      close();
    }
  });
}
