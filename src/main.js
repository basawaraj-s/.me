import './styles/main.css';

import { initIcons } from './modules/icons.js';
import { initAvatar } from './modules/avatar.js';
import { initGreeting } from './modules/greeting.js';
import { initNavigation } from './modules/navigation.js';
import { initThemeSlider } from './modules/themeSlider.js';
import { initContextMenu } from './modules/contextMenu.js';
import { initCards } from './modules/cards.js';
import { initProjects } from './modules/projects.js';
import { initGlitchGrid } from './modules/glitchGrid.js';
import { toast } from './modules/toast.js';

window.__portfolioReady = false;

/**
 * Initializes an optional feature without interrupting the greeting lifecycle.
 *
 * @template T
 * @param {string} name - Feature name for error diagnostics.
 * @param {() => T} initialize - Feature initialization function.
 * @returns {T | undefined} The initialized feature, or undefined on failure.
 */
function initSafely(name, initialize) {
  try {
    return initialize();
  } catch (error) {
    console.warn(`[${name}]`, error);
    return undefined;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  // Preserve this order: icons and interactive features before the greeting.
  initSafely('initIcons', initIcons);
  const avatar = initSafely('initAvatar', initAvatar);
  const navigation = initSafely('initNavigation', initNavigation);
  const theme = initSafely('initThemeSlider', initThemeSlider);
  initSafely('initCards', initCards);
  initSafely('initProjects', initProjects);
  const glitchGrid = initSafely('initGlitchGrid', initGlitchGrid);
  initSafely('initContextMenu', () =>
    initContextMenu({
      onNavigate: (pageId) => navigation?.setPage(pageId, true),
      onToggleTheme: () => theme?.toggle(),
      onResume: () => toast('Resume · soon'),
    }),
  );

  const enterStage = () => {
    navigation?.intro();
    avatar?.resize();
    glitchGrid?.resize();
    const hash = window.location.hash.replace('#', '') || 'me';
    navigation?.setPage(hash, false);
  };

  // Fail-safe: ensure the stage is never permanently hidden if greeting fails.
  const revealFallback = setTimeout(() => {
    if (!window.__portfolioReady) {
      window.__portfolioReady = true;
      document.body.classList.add('reveal', 'greeting-off');
      document.body.setAttribute('aria-busy', 'false');
      enterStage();
    }
  }, 9000);

  // The greeting controls the body's reveal and the keyboard/menu gate.
  try {
    initGreeting(() => {
      clearTimeout(revealFallback);
      enterStage();
    });
  } catch (error) {
    console.warn('[initGreeting]', error);
    clearTimeout(revealFallback);
    window.__portfolioReady = true;
    document.body.classList.add('reveal', 'greeting-off');
    document.body.setAttribute('aria-busy', 'false');
    enterStage();
  }
});
