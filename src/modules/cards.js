import gsap from 'gsap';
import { easeSoft, easeAway, tokens } from './motion.js';

/**
 * @typedef {{ onToggle?: (card: Element, expanded: boolean) => void }} CardOptions
 * @typedef {{ toggle: (card: Element) => void, setExpanded: (card: Element, expanded: boolean) => void }} CardsController
 */

/**
 * Adds accessible disclosure behavior to the learning and program cards.
 *
 * @param {CardOptions} [options] - Optional change notification callback.
 * @returns {CardsController | undefined} Card controls, if cards are present.
 */
export function initCards({ onToggle } = {}) {
  const cards = document.querySelectorAll('.card');
  if (!cards.length) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /**
   * Animates the three visual parts of a card without changing its state.
   *
   * @param {Element} card - Card containing the disclosure elements.
   * @param {boolean} expanded - Whether the card is expanding.
   * @returns {void}
   */
  function animateCard(card, expanded) {
    const scope = card.querySelector('.scope');
    const impact = card.querySelector('.impact');
    const hint = card.querySelector('.expand-hint');
    const dur = reduced ? 0 : tokens.duration.disclosure;
    const exitDur = reduced ? 0 : tokens.duration.dismiss;

    if (scope) {
      gsap.to(scope, {
        height: expanded ? 'auto' : 0,
        duration: expanded ? dur : dur * 0.9,
        ease: expanded ? easeSoft : easeAway,
        overwrite: 'auto',
      });
    }

    if (impact) {
      if (expanded) {
        gsap.to(impact, {
          opacity: 1,
          y: 0,
          duration: dur,
          ease: easeSoft,
          overwrite: 'auto',
        });
      } else {
        gsap.to(impact, {
          opacity: 0,
          y: -4,
          duration: exitDur,
          ease: easeAway,
          overwrite: 'auto',
        });
      }
    }

    if (hint) {
      gsap.to(hint, {
        rotate: expanded ? 45 : 0,
        duration: dur,
        ease: easeSoft,
        overwrite: 'auto',
      });
    }
  }

  /**
   * Updates card state and notifies consumers before animating its contents.
   *
   * @param {Element} card - Card to update.
   * @param {boolean} expanded - New disclosure state.
   * @returns {void}
   */
  function setExpanded(card, expanded) {
    card.classList.toggle('is-expanded', expanded);
    card.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    onToggle?.(card, expanded);
    animateCard(card, expanded);
  }

  /**
   * Inverts the current disclosure state.
   *
   * @param {Element} card - Card to toggle.
   * @returns {void}
   */
  function toggle(card) {
    const expanded = !card.classList.contains('is-expanded');
    setExpanded(card, expanded);
  }

  cards.forEach((card) => {
    card.addEventListener('click', () => {
      toggle(card);
    });

    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggle(card);
      }
    });
  });

  return {
    toggle,
    setExpanded,
  };
}
