/**
 * Copies the visible pixels of named canvases into a cloned DOM subtree.
 * The theme transition renames clone IDs to `split-clone-<original ID>` before
 * calling this helper; cloning the DOM alone does not copy canvas pixels.
 *
 * @param {Element} sourceRoot - Original stage containing the live canvases.
 * @param {Element} clonedRoot - Stage clone with prefixed element IDs.
 * @returns {number} Number of canvases whose contents were copied.
 */
export function copyCanvasSnapshots(sourceRoot, clonedRoot) {
  const sourceCanvases = new Map(
    Array.from(sourceRoot.querySelectorAll('canvas[id]'), (canvas) => [canvas.id, canvas]),
  );
  let copied = 0;

  clonedRoot.querySelectorAll('canvas[id]').forEach((clone) => {
    const source = sourceCanvases.get(clone.id.replace(/^split-clone-/, ''));
    if (!source) return;

    const context = clone.getContext('2d');
    if (!context) return;

    clone.width = source.width;
    clone.height = source.height;
    context.drawImage(source, 0, 0);
    copied++;
  });

  return copied;
}
