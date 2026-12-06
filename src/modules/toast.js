let toastTimer = null;

/**
 * Displays a temporary status message, replacing any earlier toast timer.
 *
 * @param {string} msg - Message to display.
 * @param {number} [duration=2200] - Display time in milliseconds.
 * @returns {void}
 */
export function toast(msg, duration = 2200) {
  const toastEl = document.getElementById('toast');
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove('show');
  }, duration);
}
