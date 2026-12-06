# Basawaraj — Portfolio

Modern, high-performance personal portfolio built with a modular architecture powered by **Vite**, **GSAP**, **Lucide Icons**, and native **Vanilla ES Modules & CSS**.

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Development Server (Instant HMR)
```bash
npm run dev
```

### 3. Build for Production
```bash
npm run build
```
The optimized, minified bundle will be generated into the `dist/` directory ready for deployment on GitHub Pages (`basawaraj.me`), Vercel, Netlify, or Cloudflare Pages.

### 4. Preview Production Build Locally
```bash
npm run preview
```

---

## 📁 Architecture Overview

The portfolio uses single-responsibility JavaScript modules and CSS partials under `src/`.

```
.
├── public/                   # Static assets (copied verbatim to dist/)
│   ├── CNAME                 # Custom domain configuration (basawaraj.me)
│   ├── photo.webp            # Optimized base avatar portrait
│   └── Joyboy.jpg            # Iris aperture reveal artwork
├── src/
│   ├── main.js               # Central bootstrap & orchestration
│   ├── config.js             # Avatar image paths
│   ├── data/
│   │   └── hellos.js         # Multilingual greetings list & timing constants
│   ├── styles/
│   │   ├── main.css          # Master stylesheet importing all modular partials
│   │   ├── variables.css     # CSS custom properties, light & dark theme tokens
│   │   ├── base.css          # Resets, typography & accessibility helpers
│   │   ├── greeting.css      # Splash sequence & particle explosion physics
│   │   ├── stage.css         # Full-viewport surface & footer
│   │   ├── navigation.css    # Floating glassmorphic navigation pill & indicator
│   │   ├── me.css            # Hero quality band, Canvas avatar & bio
│   │   ├── pages.css         # Page sheets (Selected Works, Experience, etc.)
│   │   ├── slider.css        # Real-time dual-theme split line & draggable handle
│   │   ├── contextMenu.css   # Frosted glass custom right-click shortcut menu
│   │   ├── toast.css         # Floating toast notifications
│   │   └── responsive.css    # Responsive breakpoints & reduced-motion queries
│   └── modules/
│       ├── icons.js          # Tree-shaken Lucide SVG icons (ultra-lean bundle)
│       ├── toast.js          # Toast notification trigger
│       ├── avatar.js         # Canvas Joyboy iris aperture reveal with physics & DPR
│       ├── greeting.js       # Multilingual greeting animation & particle exit
│       ├── cards.js          # Expandable learning and program cards
│       ├── motion.js         # Shared timing and easing values
│       ├── textSplitter.js   # Accessible hero-text animation units
│       ├── canvasSnapshot.js # Preserves canvas drawings during theme wipes
│       ├── navigation.js     # Hash navigation, transitions & keyboard shortcuts
│       ├── themeSlider.js    # Interactive dual-theme drag slider & split screen
│       └── contextMenu.js    # Keyboard-accessible context menu with shortcuts
├── index.html                # Clean HTML entry point with instant theme guard
├── package.json              # Project scripts & versioned dependencies
└── vite.config.js            # Production-optimized Vite configuration
```

---

## 🎨 Editing Content

Page copy and links currently live in `index.html`. Avatar image paths are set in `src/config.js`; greeting copy and timing are in `src/data/hellos.js`.

---

## ⌨️ Shortcuts & Micro-Interactions

- **Page 1 / 2 / 3**: Direct tab navigation (`Me`, `Projects`, `Experience`)
- **ArrowLeft / ArrowRight**: Previous / Next section
- **Right Click**: Frosted glass context menu
- **Theme Handle**: Drag across the screen or click for a dual-theme split sweep transition
- **Avatar**: Hover or focus on the circular avatar to open the iris reveal to Joyboy
- **T**: Shortcut in context menu to toggle light and dark themes

## Code maintenance

- Run `npm test` for the built-in Node test suite, including navigation text splitting,
  card interaction, context menu, and canvas snapshot logic.
- Run `npm run build` to verify the production bundle.
- Public JavaScript APIs use JSDoc types and `@param` / `@returns` documentation.
  Keep new code in vanilla JavaScript, as required by `AGENTS.md`.
- The release ZIP excludes generated `dist/`, local caches, dependencies, and Git history.

See `AUDIT_REPORT.md` for the cleanup summary and verification results.
