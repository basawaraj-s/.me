/**
 * @typedef {'chars' | 'words'} SplitMode
 * @typedef {{ units: HTMLElement[] }} SplitResult
 * @typedef {HTMLElement & { _split?: SplitResult }} SplitElement
 */

/**
 * Wraps heading text in animation units while retaining accessible copy.
 * A result is cached on the element so repeated page visits do not split twice.
 *
 * @param {SplitElement | null} element - Heading or paragraph to split.
 * @param {SplitMode} mode - Whether to animate characters or words.
 * @param {boolean} masked - Whether each unit needs an overflow mask.
 * @returns {SplitResult} Cached or newly created animation units.
 */
export function splitText(element, mode, masked) {
  if (!element) return { units: [] };
  if (element._split) return element._split;

  const text = element.textContent.replace(/\s+/g, ' ').trim();
  element.textContent = '';
  const accessible = document.createElement('span');
  accessible.className = 'sr-only';
  accessible.textContent = text;
  const visual = document.createElement('span');
  visual.setAttribute('aria-hidden', 'true');
  element.append(accessible, visual);

  const parts = mode === 'chars' ? [...text] : text.split(' ');
  const units = parts.map((part, index) => {
    const unit = document.createElement('span');
    unit.className = 'split-unit';
    unit.textContent = part === ' ' ? '\u00A0' : part;
    if (masked) {
      const mask = document.createElement('span');
      mask.className = 'split-mask';
      mask.appendChild(unit);
      visual.appendChild(mask);
    } else {
      visual.appendChild(unit);
    }
    if (mode === 'words' && index < parts.length - 1) {
      visual.appendChild(document.createTextNode(' '));
    }
    return unit;
  });

  element._split = { units };
  return element._split;
}
