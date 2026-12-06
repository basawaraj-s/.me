# AGENTS.md — AI contributor guide, architecture contract & code review

> **Read this before writing code for this repo.**
> Last reviewed: 2026-10-26. Baseline: the Vite refactor is currently **uncommitted**.
> `script.js` and `style.css` are intentionally deleted. Do **not** restore them.
> The source of truth is `index.html` + `src/` + `public/`.

---

## 0. TL;DR for the next AI

This is a **vanilla ES-module single-page portfolio** built with Vite, GSAP, and Lucide.
There is **no React/Vue/Svelte, no Tailwind, no TypeScript, no router library**.
Pages are hidden `<section>` elements toggled by `src/modules/navigation.js`, and the URL is a hash (`#me`, `#projects`, `#experience`).

When you are asked to add a component, produce **four coordinated pieces**:

1. **HTML** — static markup inside the correct `.page-section` in `index.html`.
2. **CSS** — a new partial in `src/styles/`, imported from `src/styles/main.css`.
3. **JS** — a new `src/modules/<name>.js` exporting `init<Name>()`, wired in `src/main.js`.
4. **Tests / verification** — at minimum a manual checklist; add `node:test` coverage for pure logic.

Do not invent a new architecture. Match the existing patterns exactly.

---

## 1. Project facts

| Item | Value |
|---|---|
| Entry HTML | `index.html` |
| JS entry | `src/main.js` (loaded as `<script type="module">`) |
| CSS entry | `src/styles/main.css` (imports partials) |
| Build tool | Vite 6 (`vite.config.js`, `base: './'`) |
| Animation | GSAP 3 (core only, no plugins registered) |
| Icons | `lucide` package, tree-shaken in `src/modules/icons.js` |
| Tests | `node --test`, covering cards, context menu, motion, canvas snapshots, and text splitting |
| Deploy target | GitHub Pages custom domain `basawaraj.me` (`public/CNAME`) |
| Public assets | `public/` copied verbatim to `dist/` |
| Browser target | Modern evergreen browsers; uses `:has()`, `color-mix()`, `100dvh`, `backdrop-filter` |

### Commands

```bash
npm install
npm run dev       # Vite dev server, http://localhost:3000
npm run build     # dist/
npm run preview   # preview production build
npm test          # node --test
```

`dist/` is git-ignored. Do not commit it.

---

## 2. Boot lifecycle (critical to understand)

`src/main.js` runs on `DOMContentLoaded`, in this order:

1. `initIcons()` — replaces `<i data-lucide="...">` with inline SVGs.
2. `initAvatar()` — canvas avatar / Joyboy iris reveal.
3. `initNavigation()` — page routing, transitions, pill indicator, keyboard shortcuts.
4. `initThemeSlider()` — draggable dual-theme split transition.
5. `initCards()` — learning/program disclosure cards.
6. `initContextMenu({ onNavigate, onToggleTheme, onResume })`.
7. `initGreeting(callback)` — splash sequence; on finish/skip it:
   - sets `window.__portfolioReady = true`
   - adds `body.reveal` (this is what makes `.stage` and `.theme-slider` visible)
   - calls `navigation.intro()`
   - calls `navigation.setPage(currentHash || 'me', false)`

### The global gate

`window.__portfolioReady` is `false` until the greeting ends or is skipped.
These features **must not run** before it is true:

- custom context menu (`contextmenu` listener checks it)
- global keyboard shortcuts (`1`/`2`/`3`, arrows, `T`)
- anything that assumes the stage is visible

Any new global shortcut or overlay must check `window.__portfolioReady`.

### Visibility chain

```
body.reveal  ->  .stage visible (opacity/visibility/transform)
             ->  .theme-slider visible
greeting-off ->  .greeting hidden after 1.5s
```

If you break `body.reveal`, the entire site stays invisible. Do not add a code path that bypasses `initGreeting` without also adding `body.reveal` and setting `__portfolioReady`.

---

## 3. File map and module contracts

```
index.html
src/
  main.js                  bootstrap only; no component logic
  config.js                SITE_CONFIG { basePhoto, hoverPhoto }
  data/
    hellos.js              HELLOS, NICE_MESSAGE, GREETING_TIMINGS
  modules/
    icons.js               initIcons()
    toast.js               toast(msg, duration = 2200)
    avatar.js              initAvatar() -> { resize } | undefined
    greeting.js            initGreeting(onEnter)
    cards.js               initCards()
    motion.js              reusable easing functions/tokens
    textSplitter.js        splitText() for accessible hero animations
    canvasSnapshot.js      copyCanvasSnapshots() for theme preview
    navigation.js          initNavigation() -> { intro, setPage }
    themeSlider.js         initThemeSlider() -> { toggle } | undefined
    contextMenu.js         initContextMenu({ onNavigate, onToggleTheme, onResume })
  styles/
    main.css               imports all partials, in order
    variables.css          design tokens + light/dark themes
    base.css               reset, body, .sr-only
    greeting.css           splash + char fade/drift exit
    stage.css              full-bleed stage + footer
    navigation.css         pill nav + labeled tabs + sliding thumb
    me.css                 editorial Me hero, portrait, bio, split text
    pages.css              page scroll container + Projects/Experience sheets
    cards.css              learning/program accordion cards
    slider.css             theme split layer, split line, handle
    contextMenu.css        custom right-click menu
    toast.css              toast
    responsive.css         breakpoints + reduced motion
test/
  cards.test.js
  contextMenu.test.js
  motion.test.js
  canvasSnapshot.test.js
  textSplitter.test.js
public/
  CNAME, photo.webp, Joyboy.jpg
```

### Module rules

- Every module exports a single `init...` function.
- `init...` must **guard missing DOM** and return early rather than throw.
- Prefer returning a small API object (`{ toggle }`, `{ setPage }`) over exposing internals.
- No top-level DOM access or side effects at import time.
- No global variables except the documented `window.__portfolioReady`.
- Use `const`/`let`, ES modules, no CommonJS.
- Event listeners are added once in `init`; this app is not re-initialized.

### Key DOM IDs (do not rename without updating JS)

| ID | Owner | Purpose |
|---|---|---|
| `greeting`, `hellos` | greeting | splash |
| `themeSlider`, `themeHandle`, `themeSplitLine` | themeSlider | theme control |
| `stage` | stage/layout | visible app surface |
| `pill`, `pillThumb` | navigation | nav |
| `page` | navigation | scroll container |
| `page-me`, `page-projects`, `page-experience` | navigation | route panels |
| `tab-me`, `tab-projects`, `tab-experience` | navigation | tabs |
| `resumeBtn` | navigation | toast stub |
| `avatar`, `art`, `note` | avatar | canvas portrait |
| `ctxMenu`, `ctxThemeLabel` | contextMenu | menu |
| `toast` | toast | status |
| `learning-heading` | cards | Learning disclosure section |

---

## 4. DOM contract

### Page section shape

```html
<section id="page-projects" class="page-section" data-page="projects"
         role="tabpanel" aria-labelledby="tab-projects">
  <header class="sheet__head">
    <h1 data-enter>Selected Works</h1>
    <p data-enter>…</p>
  </header>

  <div class="exp-section" data-enter>
    <!-- content -->
  </div>
</section>
```

Rules:

- `id` must be `page-<route>`; `data-page` must equal `<route>`.
- `navigation.js` has a hard-coded `PAGES = ['me', 'projects', 'experience']`.
  Adding a page requires updating **all** of: `PAGES`, the nav button, the section,
  the context-menu item, and `aria-controls`/`aria-labelledby`.
- `[data-enter]` elements are the units animated by `enterGeneric()`.
  Put `data-enter` on top-level blocks, not every paragraph.
- The `.page` element is the scroll container. **Do not scroll `window`/`body`**
  (`body { overflow: hidden }`); use `.page`.
- Only one `.page-section` has `.is-active` at a time. CSS controls display:
  `.page-section { display: none }`, `.is-active { display: grid }`,
  `#page-me.is-active { display: flex }`.

### Tab/nav shape

```html
<button class="item" style="--i:1" data-page="projects"
        aria-label="Projects section" role="tab"
        aria-selected="false" id="tab-projects"
        aria-controls="page-projects">
  <i data-lucide="folder"></i>
</button>
```

`--i` controls the intro stagger (`transition-delay: calc(var(--i) * 55ms)`).
`navigation.js` finds tabs via `.item[data-page]`; the resume button is
`.item--resume` and deliberately has no `data-page`.

### Context-menu item shape

```html
<button class="ctx-item" role="menuitem" data-action="nav" data-page="me" tabindex="-1">
  <span class="ctx-icon"><i data-lucide="user"></i></span>
  <span class="ctx-label">Me</span>
  <span class="ctx-shortcut">1</span>
</button>
```

Supported `data-action` values: `nav`, `refresh`, `theme`, `resume`, `link`.
The click handler in `contextMenu.js` is the single source of truth for actions.
New actions must be added there **and** wired through `initContextMenu` callbacks
in `main.js` if they need app state.

---

## 5. Styling system

### Import order

`src/styles/main.css` imports partials in this order:

```
variables -> base -> greeting -> stage -> navigation -> me -> pages
-> slider -> contextMenu -> toast -> responsive
```

Add a new partial **before `responsive.css`** so responsive overrides win.
Never put component CSS in `index.html` or in JS.

### Design tokens (`variables.css`)

Brand:

- `--stamp: #ff1205` (red accent; cursor, greeting, favicon)
- `--blue: #5a5de6` (text selection)
- `--size: clamp(180px, 26vw, 300px)` (avatar diameter)

Typography:

- `--font`: Inter
- `--font-mono`: JetBrains Mono

Motion:

- `--ease`, `--ease-out`, `--spring`, `--burst`
- `--fast: 180ms`, `--normal: 280ms`, `--slow: 420ms`

Layout:

- `--footer-h: 46px`
- `--stage-inset: 0px`, `--stage-radius: 0px` (full-bleed stage)
- `--page-bg: var(--bg)` (the stage and page share the paper background)

Theme tokens (defined **twice**, under `[data-theme="dark"]` and `[data-theme="light"]`):

`--bg`, `--page-bg`, `--stage-border`, `--stage-shadow`, `--overlay-shadow`,
`--text`, `--text-muted`, `--pill-bg`, `--pill-bg-fallback`, `--pill-border`,
`--pill-shadow`, `--icon-bg-hover`, `--fg`, `--fg-hover`, `--toast-bg`,
`--toast-fg`, `--toast-shadow`, `--footer-text`, `--footer-text-hover`.

**Rule:** if you add a theme-dependent token, add it to **both** theme blocks.
If you use a raw color, use a brand token (`--stamp`, `--blue`) or a token above.
Do not use `prefers-color-scheme` directly in component CSS; the app sets
`html[data-theme]`.

### Naming

- Page/layout: `stage`, `page`, `page__inner`, `page-section`, `sheet__head`
- Nav: `pill`, `pill__tabs`, `pill__thumb`, `item`, `item__label`, `item--resume`
- Me: `me-layout`, `me-intro`, `me-eyebrow`, `quality-band`, `quality-band-name`,
  `quality-band-quote`, `quality-avatar`, `avatar`, `disc`, `quality-bio`
- Theme: `theme-slider`, `theme-handle`, `theme-split-layer`, `theme-split-line`, `theme-icon`
- Menu: `ctx-menu`, `ctx-menu__inner`, `ctx-group`, `ctx-item`, `ctx-label`, `ctx-shortcut`, `ctx-badge`
- Text effects: `split-unit`, `split-mask`, `type-char`, `type-cursor`, `type-visual`

Use a component prefix for new components (e.g. `project-card`, `exp-item`).
Follow the existing flat/BEM-ish convention; do not introduce CSS Modules or scoped styles.

### Z-index map (do not exceed without a reason)

| Layer | z-index |
|---|---|
| `.site-footer` | 90 |
| `.greeting` | 99 |
| `.pill` | 100 |
| `.theme-split-layer` | 9970 |
| `.theme-split-line` | 9975 |
| `.theme-slider` / `.theme-handle` | 9980 |
| `.toast` | 9985 |
| `.ctx-backdrop` | 9990 |
| `.ctx-menu` | 9995 |

Note: toast is **above** the theme split layer (so it survives a theme wipe) but
**below** the context-menu backdrop and menu, so an open menu cannot be covered.

### Layout / responsive

- `.stage` is `position: fixed; inset: 0; overflow: hidden` with no inset,
  radius, border, or shadow — the page is full-bleed warm paper.
- `.page` is the only scroll container:
  `position: absolute; inset: 0; overflow-y: auto; overscroll-behavior: contain`.
- `.page` padding accounts for the pill and footer:
  `padding: clamp(96px, 13vh, 128px) clamp(24px, 5vw, 64px) calc(var(--footer-h) + 40px)`.
- Footer content aligns with the page content, not the viewport:
  `padding: 0 max(clamp(24px, 5vw, 64px), calc((100vw - 76rem) / 2))`,
  with a `clamp(48px, 6vw, 96px)` variant at `min-width: 960px` to match the
  wider page padding.
- The Me hero is a two-column editorial grid (`intro/avatar`, `bio/avatar`);
  it stacks at `max-width: 900px`. Nav labels hide at `max-width: 460px`.
- Use `clamp()` for fluid type/spacing.
- Breakpoints: `900px` (me), `520px`, `460px` (nav labels), `380px`, `320px`,
  `min-width: 960px`, plus `prefers-reduced-motion: reduce`.
- Respect `env(safe-area-inset-*)` on mobile; the current CSS already does for the pill/footer/page.
- Do not use fixed pixel heights for content that contains text; the page must scroll.

### Accessibility baseline

- Keep `:focus-visible` outlines.
- Use `aria-hidden="true"` on decorative elements.
- Use `.sr-only` for text that is split into visual spans.
- `prefers-reduced-motion` is honored globally in `responsive.css`; new JS animations
  should also check `matchMedia('(prefers-reduced-motion: reduce)').matches`.
- The resume action is outside the tablist; tabs still use the global arrow-key
  page navigation rather than roving `tabindex` (M2 partial).

---

## 6. Integration recipes

### 6.1 Add a content block to Projects or Experience (most common)

**HTML** — inside the relevant `.page-section`, add a `[data-enter]` block:

```html
<div class="exp-section" data-enter>
  <h2 class="sheet__subhead">Selected project</h2>
  <p>Description…</p>
</div>
```

**CSS** — add to `src/styles/pages.css` (or a new partial):

```css
.sheet__subhead {
  font-size: clamp(1.1rem, 1.6vw, 1.35rem);
  font-weight: 560;
  letter-spacing: -0.015em;
  color: var(--text);
  margin-bottom: 10px;
}
```

**JS** — usually none. The existing `enterGeneric()` animates `[data-enter]` on route entry.

**Checklist**

- Both themes look correct.
- Mobile at 320/380/520 px.
- Content scrolls inside `.page`, not the window.
- Keyboard focus order is logical.
- No new IDs that collide with the clone logic (see 6.10).

### 6.2 Add a new page/tab (full checklist)

1. `index.html`: add a nav button with `data-page="<id>"`, `id="tab-<id>"`,
   `aria-controls="page-<id>"`, and `--i` index.
2. `index.html`: add `<section id="page-<id>" class="page-section" data-page="<id>"
   role="tabpanel" aria-labelledby="tab-<id>">`.
3. `src/modules/navigation.js`: add `<id>` to `PAGES`.
4. `index.html`: add a context-menu `data-action="nav"` item.
5. Update the `1/2/3` shortcut map in `navigation.js` **and** `contextMenu.js`
   if the new page should have a numeric shortcut.
6. Add the page title logic in `setPage()` if the default capitalization is not enough.
7. Add `data-enter` to the new page's top-level blocks.
8. If the page needs an interactive card, follow `cards.js` and `cards.css`.
9. Test direct load at `#<id>`, back/forward, and mobile.

### 6.3 Add a standalone JS module

```js
// src/modules/example.js
export function initExample() {
  const root = document.getElementById('example');
  if (!root) return;

  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let rafId = null;

  function render() { /* ... */ }

  function onPointerMove() { /* ... */ }

  root.addEventListener('pointermove', onPointerMove, { passive: true });

  return { render };
}
```

Wire it in `src/main.js` **inside** the `DOMContentLoaded` callback, in the
appropriate order (icons first; greeting last):

```js
import { initExample } from './modules/example.js';
// ...
const example = initExample();
```

Rules:

- No framework.
- No `innerHTML` with dynamic content; use `textContent` / `createElement`.
- Use `requestAnimationFrame` for animation; cancel when done.
- Batch DOM reads before writes (see `greeting.js` for the pattern).
- Return a public API if other modules need to call it.
- If it adds a global shortcut, gate on `window.__portfolioReady` and ignore
  `input, textarea, select, [contenteditable="true"]`.

### 6.4 Add a context-menu item

Add markup in `index.html`:

```html
<button class="ctx-item" role="menuitem" data-action="example" tabindex="-1">
  <span class="ctx-icon"><i data-lucide="star"></i></span>
  <span class="ctx-label">Example</span>
  <span class="ctx-shortcut">E</span>
</button>
```

Add a branch in `contextMenu.js`:

```js
} else if (action === 'example') {
  if (onExample) onExample();
  close();
}
```

Pass the callback from `main.js`:

```js
initContextMenu({
  // ...
  onExample: () => toast('Example'),
});
```

If you add a keyboard shortcut, add it to the menu's keydown handler and call
`e.stopPropagation()` / `e.preventDefault()` so the global page shortcuts do not
also fire. See review finding M3.

### 6.5 Add a Lucide icon

1. Import the icon in `src/modules/icons.js`.
2. Add it to `requiredIcons`.
3. Use `<i data-lucide="icon-name"></i>` in `index.html`.

Icons are rendered **once** by `initIcons()` before the greeting. If you inject
icons dynamically later, call `createIcons` again or build the SVG yourself.
The theme split clone copies already-rendered SVGs, so static icons are fine.

### 6.6 Add an image/asset

- Put runtime assets in `public/`; they are copied to `dist/` verbatim.
- Reference them in HTML with a root-relative URL (`/photo.webp`) **or** use
  `import.meta.env.BASE_URL` for subpath-safe URLs.
- In JS, prefer `new URL('...', import.meta.url)` or `import.meta.env.BASE_URL`.
- Current caveat: `src/config.js` and `index.html` use absolute `/photo.webp` and
  `/Joyboy.jpg`; this works on `basawaraj.me` but not on a subpath deploy. See
  review finding M4.
- Optimize images (WebP/AVIF where possible); keep the avatar square.

### 6.7 Add a theme token

In `variables.css`, add the token to **both** blocks:

```css
[data-theme="dark"] {
  --card-bg: rgba(255, 255, 255, .06);
}
[data-theme="light"] {
  --card-bg: rgba(0, 0, 0, .04);
}
```

Use it in component CSS:

```css
.project-card { background: var(--card-bg); }
```

Do not add a token only to `:root` if it changes between themes.

### 6.8 Show a toast

```js
import { toast } from './modules/toast.js';
toast('Saved');
```

The toast is a singleton; a new message replaces the previous one and resets the
timer. Duration defaults to 2200 ms.

### 6.9 Add interactive cards

Use `.card` elements with `aria-expanded="false"`. `initCards()` manages click
and keyboard activation, while `cards.css` controls the appearance. For new
cards, preserve `.scope`, `.impact`, and `.expand-hint` where applicable.

### 6.10 Add a canvas / visual that must survive the theme split

`themeSlider.js` clones the entire `#stage` into a fixed overlay for the 420 ms
theme wipe. Important consequences:

- `cloneNode(true)` **does not copy canvas bitmaps**. `copyCanvasSnapshots()`
  matches canvases by their IDs and copies their drawings into the clone.
- If you add another canvas, assign it a unique ID so the snapshot helper can
  preserve its pixels during a theme transition.
- The clone is a **static snapshot**: JS state, timers, event listeners, and
  animations are not cloned. CSS animations restart in the clone.
- The clone currently has accessibility problems; see finding H1.

If your component is purely CSS/DOM, it will appear correctly in the split.
If it is canvas/WebGL/video, handle it explicitly.

---

## 7. Hard rules for generated code

1. **No new framework/runtime dependency** without explicit approval.
   Allowed: existing `gsap`, `lucide`, browser APIs.
2. **No TypeScript, JSX, Tailwind, CSS-in-JS, or CSS Modules.**
3. **No `script.js` / `style.css` resurrection.** The old files are deleted.
4. **Do not change the boot order** in `main.js` unless the change is required
   and explained. Greeting must stay last so the reveal happens after all modules init.
5. **Do not bypass `window.__portfolioReady`** for global shortcuts/overlays.
6. **Do not scroll the window/body.** Use `.page`.
7. **Do not add fixed overlays above `9995`** without updating the z-index map and
   checking the theme split, context menu, and toast.
8. **Do not put component CSS in `index.html` or JS.**
9. **Do not use `innerHTML` for user/content text.** Use `textContent`.
10. **Do not animate layout properties** (`width`, `height`, `top`, `left`) when
    `transform`/`opacity` will do. The codebase already follows this.
11. **Respect `prefers-reduced-motion`** in both CSS and JS.
12. **Keep accessibility**: focus-visible, aria labels, `aria-hidden` on decoration,
    keyboard operability, no focus traps that cannot be escaped.
13. **Keep the bundle lean**: import only the Lucide icons used; avoid large libraries.
14. **Do not rename existing IDs/classes** without updating every JS selector and CSS rule.
15. **Do not commit `dist/`, `node_modules/`, or local backups.**

---

## 8. Code review findings

Severity: **H** = should fix before more features; **M** = fix when touching that area;
**L** = polish / nice to have. Line numbers are from the reviewed revision.

### H1 — Theme split clone duplicates landmarks and focusable elements — resolved

**Where:** `src/modules/themeSlider.js:68-75`, `src/styles/slider.css`

`createSplitLayer()` does `stageEl.cloneNode(true)`. The clone contains `<main>`,
`<nav>`, `<footer>`, tabpanels, buttons, links, and the `tabindex="0"` avatar.
The clone root used to keep `id="stage"` (querySelectorAll does not include the
root), `aria-controls` / `aria-labelledby` still pointed at the original IDs,
and focusable elements in the clone remained focusable for the 420 ms the layer
existed.

**Fix applied:**

```js
splitLayer.setAttribute('aria-hidden', 'true');
splitLayer.inert = true;
const clone = stageEl.cloneNode(true);
clone.removeAttribute('id');
```

`pointer-events: none` is not enough to remove keyboard focus.

### H2 — Greeting fallback leaves the site invisible — resolved

**Where:** `src/modules/greeting.js:11-18`

If `#hellos` is missing/renamed, the callback used to run without adding
`body.reveal` or setting `window.__portfolioReady`. The stage remained
`opacity: 0; visibility: hidden`, so the site appeared blank and shortcuts/menu
stayed disabled.

**Fix applied:** the fallback now performs the same visibility work as
`enterPortfolio()` without touching the later-declared `skipEvents` const (TDZ):

```js
if (!hellos) {
  window.__portfolioReady = true;
  body.classList.add('reveal');
  body.setAttribute('aria-busy', 'false');
  if (onEnter) onEnter();
  return;
}
```

### M1 — Toast can be hidden by the theme split layer — resolved

**Where:** `src/styles/toast.css` (`z-index: 9985`) vs `src/styles/slider.css` (`9970`)

The toast used to sit at `200`, below the theme split layer and handle, so a
toast shown during a theme transition was covered. It now sits at `9985`:
above the split layer (`9970`), split line (`9975`), and handle (`9980`), but
below the context-menu backdrop (`9990`) and menu (`9995`). A toast survives a
theme wipe and cannot cover an open menu.

### M2 — Tablist ARIA is not fully valid — partially resolved

**Where:** `index.html` nav

The tab buttons now live in `.pill__tabs` (`role="tablist"`); the resume action
is a sibling `role="button"` outside the tablist, so a screen reader no longer
announces "Resume" as a tab. The tabs still do not implement roving `tabindex`
or arrow-key focus movement; all are tabbable and arrow keys are handled
globally as page navigation. Treat the global arrow-key behavior as an
intentional shortcut, or add roving tabindex when touching the nav again.

### M3 — Context-menu arrow keys leak to page navigation

**Where:** `src/modules/contextMenu.js:120-159`, `src/modules/navigation.js:261-272`

When the context menu is open and focused, `ArrowLeft`/`ArrowRight` are not
handled by the menu. The event bubbles to the window handler in
`navigation.js`, which changes the page behind the open menu.

**Fix:** in the menu keydown handler, call `e.stopPropagation()` for every key
the menu handles (and for `ArrowLeft`/`ArrowRight` either handle them or stop
them), or make `navigation.js` ignore keys when
`document.getElementById('ctxMenu')?.classList.contains('is-open')`.

### M4 — Asset URLs are not base-aware

**Where:** `src/config.js:1-4`, `index.html:20`, `index.html:128`, `vite.config.js:4`

`vite.config.js` sets `base: './'`, but `SITE_CONFIG` uses absolute
`/photo.webp` / `/Joyboy.jpg`, and HTML uses absolute `/photo.webp`. This works
on the custom domain root (`basawaraj.me`) but breaks if the site is deployed
under a subpath (e.g. GitHub Pages project pages). Vite rewrites HTML asset URLs
in the build, but **does not rewrite strings inside JS**.

**Fix:** use `import.meta.env.BASE_URL` in `config.js`:

```js
const base = import.meta.env.BASE_URL;
export const SITE_CONFIG = {
  basePhoto: `${base}photo.webp`,
  hoverPhoto: `${base}Joyboy.jpg`,
};
```

and make the HTML fallback/preload base-aware or let Vite handle them
consistently. Keep `public/CNAME` for the custom domain.

### M5 — Avatar rect cache is not invalidated by `.page` scroll

**Where:** `src/modules/avatar.js:59-63`, `src/modules/avatar.js:239-248`, `src/modules/avatar.js:366`

`cachedRect` is invalidated on `window` scroll, but the actual scroll container
is `.page`. On short viewports the Me page can scroll; after scrolling, pointer
coordinates can be offset until the pointer leaves/re-enters the avatar.

**Fix:** listen to the `.page` scroll event (or recompute `cachedRect` on each
`pointermove`, which is cheap enough for this element), e.g.:

```js
const page = document.getElementById('page');
page?.addEventListener('scroll', () => { cachedRect = null; }, { passive: true });
```

### M6 — Context menu does not restore focus on close

**Where:** `src/modules/contextMenu.js:93-105`

`close()` hides the menu but leaves focus on a hidden element (or on `<body>`).
Keyboard users lose their place.

**Fix:** store `document.activeElement` in `open()`, and in `close()` restore it
if it is still connected and focusable. If the user chose a nav item, focus the
new page's heading or the corresponding tab instead.

### M7 — Theme slider can swallow the first tap after a drag

**Where:** `src/modules/themeSlider.js:248-284`, `src/modules/themeSlider.js:328-341`

`handledByPointerUp` is set to `true` when a drag ends with a threshold crossing.
It is only reset by a subsequent `click` on the handle or by `pointercancel`.
If the drag ends outside the handle and no `click` is dispatched on the handle,
the next tap's `click` is swallowed (the handler resets the flag and returns
without toggling).

**Fix:** reset `handledByPointerUp = false` at the start of `pointerdown`, or
reset it in a `setTimeout(..., 0)` after `pointerup`.

### M8 — `initThemeSlider` can return `undefined`, and the callback assumes it won't — resolved

**Where:** `src/modules/themeSlider.js:11`, `src/main.js:31-40`

If `#themeHandle` is missing, `initThemeSlider()` used to return `undefined`.
`main.js` passes `onToggleTheme: () => theme.toggle()`, so opening the menu and
choosing Theme would throw.

**Fix applied:** the module now returns a no-op API:

```js
if (!themeHandle) return { toggle: () => {} };
```

Do the same for any new module whose API is called from another module.

### M9 — `theme-color` meta does not follow the manual theme

**Where:** `index.html:10-11`, `src/modules/themeSlider.js:168-196`

The two `<meta name="theme-color">` tags use `prefers-color-scheme`, not the
saved/manual theme. Their colors are now the warm palette (`#f4f1ea` /
`#0c0c0d`), but after a manual toggle the mobile browser chrome can still
disagree with the page.

**Fix:** in `finishTransition`, update a single theme-color meta (or both) to the
current `--bg` value. Keep the media-query pair for no-JS fallback if desired.

### M10 — Canvas clone is hard-coded to the first canvas — resolved

**Where:** `src/modules/themeSlider.js:75-82`

The split preview copies `document.getElementById('art')` into
`clone.querySelector('canvas')` (the first canvas in the clone). If a new
canvas is added earlier in the DOM, the avatar preview will copy the wrong
bitmap. This is an integration trap for new visual components.

**Fix applied:** `canvasSnapshot.js` matches canvases by ID after the clone
renames its IDs, and includes a regression test. Earlier suggested pseudocode:

```js
clone.querySelectorAll('canvas[id]').forEach(cloneCanvas => {
  const orig = document.getElementById(cloneCanvas.id.replace(/^split-clone-/, ''));
  if (!orig) return;
  cloneCanvas.width = orig.width;
  cloneCanvas.height = orig.height;
  cloneCanvas.getContext('2d')?.drawImage(orig, 0, 0);
});
```

Do this **after** the ID rewrite, or build a map before rewriting.

### L1 — Global context menu blocks native menus on future inputs

**Where:** `src/modules/contextMenu.js:201-205`

`contextmenu` is prevented globally after the greeting. If a future component
adds an `<input>`/`<textarea>` and users expect native copy/paste, the custom
menu will replace it.

**Fix:** skip `preventDefault`/`open` when
`e.target.closest('input, textarea, select, [contenteditable="true"]')`.

### L2 — `initThemeSlider` does not guard `isDragging`

**Where:** `src/modules/themeSlider.js:219-232`

The global `T` shortcut checks `animating || isDragging`, but
`contextMenu`'s `onToggleTheme` calls `triggerToggle()` directly. A theme toggle
during a drag can replace the split layer mid-drag. Add
`if (animating || isDragging) return;` inside `triggerToggle()`.

### L3 — Theme split snapshot can capture mid-transition state

**Where:** `src/modules/themeSlider.js:52-113`

`createSplitLayer()` clones the stage at whatever moment the theme toggle starts.
If a navigation transition is running, the clone captures half-faded content.
The 420 ms wipe may show a visual glitch. Consider disabling the theme control
while `navigation` is animating, or waiting for the transition to finish.

### L4 — No resize handling during a theme drag

**Where:** `src/modules/themeSlider.js:115-146`

`stageRect`/`maxDragW` are computed at `createSplitLayer()` time. A resize
during a drag uses stale geometry. Low impact on desktop; add a resize listener
that cancels/cleans the split if needed.

### L5 — `hoverImg` has no error handling

**Where:** `src/modules/avatar.js:352-360`

If `Joyboy.jpg` fails to load, `hoverReady` stays false and hover silently does
nothing. The base portrait still works. Consider a fallback or a one-time
console warning.

### L6 — Boot is not fault-isolated

**Where:** `src/main.js:20-49`

If any `init...()` throws, later modules (including `initGreeting`) never run,
so the stage stays hidden. Consider wrapping each init in a small `try/catch`
that logs and continues, or start the greeting first and let other modules
initialize independently. At minimum, keep the boot order documented.

### L7 — `body[aria-busy]` can stay `true` if JS fails

**Where:** `index.html:52`, `src/modules/greeting.js:180-208`

`aria-busy="true"` is only cleared in `finish()`/`skip()`. A JS error before
that leaves the page marked busy. A defensive `setTimeout` or a top-level
`try/finally` in `main.js` could clear it.

### L8 — Typewriter references — no longer applicable

This revision uses informational sections and interactive disclosure cards;
there is no `typewriter.js` module.

### L9 — Duplicate root assets and config source of truth

**Where:** repo root (`photo.png`, `Joyboy.jpg`) vs `public/`

The root images are leftovers; the app serves from `public/`. Also
`index.html` hard-codes `/photo.webp` while `src/config.js` has `basePhoto`.
Pick one source of truth (config or HTML) and remove the duplicates to avoid
deploying stale assets.

### L10 — No lint/format/typecheck step

`package.json` has only `dev`, `build`, `preview`, `test`. For AI-generated
contributions, add at least a formatter/linter or a `npm run check` script.
This is optional but will catch many of the issues above earlier.

---

## 9. Verification checklist for any contribution

Run:

```bash
npm test
npm run build
```

Manual (required for visual changes):

- [ ] First load: greeting plays, skip works (pointer/key/wheel/touch).
- [ ] After greeting: stage and theme handle are visible.
- [ ] `#me`, `#projects`, `#experience` direct loads work.
- [ ] Nav click, back/forward, `1`/`2`/`3`, `ArrowLeft`/`ArrowRight`.
- [ ] Light and dark themes; theme handle click and drag; `T` shortcut.
- [ ] Right-click menu: open, keyboard arrows, Enter, Escape, Tab, all actions.
- [ ] Project disclosure cards expand/collapse; Experience text remains readable.
- [ ] Avatar hover/focus/touch reveals Joyboy; resizing keeps it centered.
- [ ] No horizontal scroll; content scrolls inside `.page`.
- [ ] 320/380/520/720/960 px widths.
- [ ] `prefers-reduced-motion: reduce` (no greeting drift, no typing animation, no split animation).
- [ ] Keyboard-only: focus visible, no focus lost after menu close, no duplicate
      focus stops from the theme clone.
- [ ] Screen-reader spot check: nav tabs, menu items, toast, avatar label.
- [ ] Both themes: all new colors come from tokens; no invisible text.
- [ ] No console errors/warnings.

---

## 10. Copy-paste prompt for another AI agent

Use this when delegating a component:

```text
You are contributing to a vanilla ES-module portfolio built with Vite, GSAP,
and Lucide. Read AGENTS.md at the repo root first. Also read:
- index.html
- src/main.js
- src/styles/main.css
- src/styles/variables.css
- src/modules/navigation.js
- the module/CSS closest to the component you are adding

Task: <describe the component and where it goes>.

Constraints:
- No React/Vue/Svelte/Tailwind/TypeScript/CSS-in-JS. No new dependencies.
- Add static HTML inside the correct .page-section in index.html.
- Add a new CSS partial in src/styles/ and import it in main.css before responsive.css.
- If JS is needed, add src/modules/<name>.js exporting init<Name>(), guard
  missing DOM, and call it from src/main.js inside DOMContentLoaded.
- Use existing design tokens; add new theme tokens to both [data-theme] blocks.
- Respect prefers-reduced-motion and window.__portfolioReady.
- Do not scroll the window; use .page.
- Do not put CSS in HTML/JS; do not use innerHTML for content.
- Keep accessibility: focus-visible, aria labels, keyboard operation.
- If you add icons, register them in src/modules/icons.js.
- If you add a canvas, update the theme split clone logic or explain why not.
- Match the existing naming and formatting style.

Return:
1. A unified diff or exact file-by-file changes with paths.
2. A short explanation of integration points and any assumptions.
3. A verification checklist, including npm test / npm run build results.
Do not modify unrelated files.
```

---

## 11. Design intent / non-obvious behavior

- The **greeting is a gate**, not decoration. It exists to hide font/image loading
  and to create a deliberate entrance. Do not remove it casually.
- The **theme slider is a physical metaphor**: a handle docked on the current
  theme's side; dragging across the viewport wipes a cloned snapshot of the
  stage. It is intentionally not a simple CSS color transition.
- The **avatar is a canvas iris**, not a CSS hover swap. It tracks the pointer,
  opens a soft radial aperture, and reveals Joyboy. Performance relies on
  pre-rendered circular canvases and a DPR cap of 2.
- The **Me page is an editorial index**, not a centered hero: an eyebrow, a huge
  name, a serif pull quote, and a left-ruled bio sit in an asymmetric
  `intro/avatar` + `bio/avatar` grid, with the portrait offset to the right.
  The incoming page uses a top-down clip reveal; the name and quote use
  split-text masks. The band is `pointer-events: none` except the name.
- The **visual language is warm paper, near-black ink, and one red accent**.
  Surfaces are solid paper, not frosted glass; the theme handle, split seam,
  footer dot, and name punctuation all use `--stamp`.
- The **context menu replaces the native menu** with the same solid paper
  surface. It is keyboard-navigable and includes shortcuts.
- The **page transitions are GSAP timelines**, not CSS page transitions. The
  outgoing page fades/slides out, then `swap()` activates the next page and
  `playMe()` or `enterGeneric()` animates the incoming content.
- The site is intentionally **dependency-light**: one animation library, one
  icon library, no framework.

When in doubt, preserve the existing visual language and the boot/visibility
contract. A small, consistent component is better than a clever new abstraction.
