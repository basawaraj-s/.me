const SVG_NS = 'http://www.w3.org/2000/svg';
const SECTIONS = ['Overview', 'Research', 'Development'];

const FEATURED_PROJECT = {
  id: 'equiplease',
  name: 'EquipLease',
  type: 'Marketplace',
  pages: [
    {
      title: 'EquipLease.',
      lead: 'Roadside and bulk heavy-machinery rental platform.',
      heading: 'About',
      body: 'Built for roadside and bulk machinery rentals — the project that showed me how real-world stakeholders look for and buy the best product.',
      tech: 'Marketplace · B2B Rental · Bulk Orders',
    },
    {
      title: 'The problem.',
      lead: 'Getting machinery to a site quickly without middleman friction.',
      heading: 'Research',
      body: 'Contractors needed both single-unit roadside rentals and multi-unit bulk orders with clear availability and fast confirmation.',
      tech: 'Buyer flow · Stakeholder feedback',
    },
    {
      title: 'The build.',
      lead: 'Structured for bulk orders and direct dispatch.',
      heading: 'Development',
      body: 'Designed around unit selection, roadside or bulk order routing, and a clear approval flow for real-world buyers.',
      tech: 'Product design · Full-stack prototype',
    },
  ],
};

const ARCHIVE_PROJECTS = [
  {
    id: 'nearbynest',
    name: 'NearbyNest',
    type: 'Marketplace',
    snippets: [
      'Connecting local buyers with local vendors.',
      'My first college tech-competition entry.',
      'Buyer-to-vendor discovery flow.',
    ],
    pages: [
      {
        title: 'NearbyNest.',
        lead: 'An app connecting local buyers directly with local vendors.',
        heading: 'About',
        body: 'My first project, built to enter a college tech competition — focused on helping neighborhood buyers find and connect with nearby vendors.',
        tech: 'Marketplace · Local Commerce',
      },
      {
        title: 'First competition.',
        lead: 'Turning a local discovery idea into a competition build.',
        heading: 'Research',
        body: 'Mapped how local buyers search for everyday goods nearby and how small vendors can list without complex onboarding.',
        tech: 'College tech competition · Product UX',
      },
      {
        title: 'The app.',
        lead: 'Simple local vendor discovery and direct connection.',
        heading: 'Development',
        body: 'Designed the core screens for browsing nearby vendors, checking availability, and connecting directly.',
        tech: 'App design · Prototyping',
      },
    ],
  },
  {
    id: 'ticketing',
    name: 'Temple & Festival Ticketing',
    type: 'Booking',
    snippets: [
      'Online ticket booking for temples and festival places.',
      'Managing high-volume visits during festivals.',
      'Timed slots and entry-pass booking.',
    ],
    pages: [
      {
        title: 'Temple & Festival Ticketing.',
        lead: 'Online ticket booking built for temples and festival places.',
        heading: 'About',
        body: 'An online booking system designed to let visitors reserve timed entry passes for temples and festival gatherings ahead of time.',
        tech: 'Booking · Timed Slots',
      },
      {
        title: 'Crowd flow.',
        lead: 'Reducing bottlenecks during peak festival hours.',
        heading: 'Research',
        body: 'Looked at how peak-hour queues form at temples and festival venues, and how timed slot windows keep entry predictable.',
        tech: 'Slot scheduling · Queue flow',
      },
      {
        title: 'Booking flow.',
        lead: 'Pick a slot, book a pass, and arrive on time.',
        heading: 'Development',
        body: 'Built a straightforward booking flow for selecting dates, time slots, and generating entry passes.',
        tech: 'Web app · Booking system',
      },
    ],
  },
  {
    id: 'tech-tribe',
    name: 'Tech_Tribe — Robo Race Bot',
    type: 'Robotics',
    snippets: [
      'Our first robo-race bot built with team tech_tribe.',
      'Where my leadership journey started.',
      'Hardware build, tuning, and race runs.',
    ],
    pages: [
      {
        title: 'Tech_Tribe.',
        lead: 'Our first robo-race bot built with a small team that became tech_tribe.',
        heading: 'About',
        body: 'Built our first robo-race bot alongside a small crew — our team emerged as tech_tribe, and this is where my leadership journey started.',
        tech: 'Robotics · Team Lead',
      },
      {
        title: 'Leading a team.',
        lead: 'Coordinating hardware, testing, and race-day decisions.',
        heading: 'Research',
        body: 'Working as a small team taught me how to split responsibilities, troubleshoot under time pressure, and lead from the front.',
        tech: 'Leadership · Teamwork',
      },
      {
        title: 'The bot.',
        lead: 'Chassis, motor drive, and track tuning.',
        heading: 'Development',
        body: 'Iterated on traction, weight balance, and controller responsiveness to get our first bot through the robo-race course.',
        tech: 'Hardware · Robotics · Competition',
      },
    ],
  },
];

/**
 * Creates a DOM element with optional class name and text content.
 *
 * @param {string} tag
 * @param {string} [cls]
 * @param {string | null} [txt]
 * @returns {HTMLElement}
 */
function el(tag, cls, txt) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (txt != null) node.textContent = txt;
  return node;
}

/**
 * Creates an SVG element with attributes.
 *
 * @param {string} tag
 * @param {Record<string, string | number>} [attrs]
 * @returns {SVGElement}
 */
function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));
  return node;
}

/**
 * Computes a folder-tab SVG path in CSS pixel coordinates.
 *
 * @param {number} w
 * @param {number} h
 * @param {number} [r=14]
 * @param {number} [drop=22]
 * @returns {string}
 */
function pathFor(w, h, r = 14, drop = 22) {
  const rad = Math.min(r, w / 8, h / 5);
  const t = Math.min(w * 0.43, 185);
  const s = Math.min(13, w * 0.045);
  return `M${rad + 0.5} .5H${t - s}Q${t} .5 ${t + s * 0.35} ${drop * 0.5}Q${t + s * 0.7} ${drop + 0.5} ${t + s * 1.7} ${drop + 0.5}H${w - rad - 0.5}Q${w - 0.5} ${drop + 0.5} ${w - 0.5} ${drop + rad + 0.5}V${h - rad - 0.5}Q${w - 0.5} ${h - 0.5} ${w - rad - 0.5} ${h - 0.5}H${rad + 0.5}Q.5 ${h - 0.5} .5 ${h - rad - 0.5}V${rad + 0.5}Q.5 .5 ${rad + 0.5} .5Z`;
}

/**
 * Initializes the folder-stack project archive and full-screen project reader.
 *
 * @returns {{ openFeatured: () => void } | undefined}
 */
export function initProjects() {
  const grid = document.getElementById('projGrid');
  const featuredEl = document.getElementById('projFeatured');
  const featuredOpenBtn = document.getElementById('projFeaturedOpen');
  const countEl = document.getElementById('projCount');
  const dialog = document.getElementById('projectDialog');
  const reader = document.getElementById('projReader');
  const scroll = document.getElementById('projReaderScroll');
  const breadcrumb = document.getElementById('projBreadcrumb');
  const readerNav = document.getElementById('projReaderNav');
  const readingContent = document.getElementById('projReadingContent');
  const closeBtn = document.getElementById('projClose');

  if (!grid || !featuredEl || !dialog || !reader || !scroll || !readerNav || !readingContent || !closeBtn) {
    return undefined;
  }

  const reduce = () =>
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function outline(parent) {
    const svg = svgEl('svg', { class: 'proj-outline', 'aria-hidden': 'true' });
    const p = svgEl('path');
    svg.append(p);
    parent.prepend(svg);

    function draw() {
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      if (w > 40 && h > 40) {
        svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
        p.setAttribute('d', pathFor(w, h));
      }
    }
    draw();
    return draw;
  }

  const shapes =
    typeof ResizeObserver === 'function'
      ? new ResizeObserver((entries) => entries.forEach((entry) => entry.target._draw?.()))
      : null;

  function observeShape(parent) {
    parent._draw = outline(parent);
    shapes?.observe(parent);
  }

  function holder(id, front) {
    const node = el('div', front ? 'proj-sleeve' : 'proj-shell');
    node.setAttribute('aria-hidden', 'true');
    const svg = svgEl('svg');
    const defs = svgEl('defs');
    const pattern = svgEl('pattern', {
      id: `dot-${id}-${front ? 'f' : 'b'}`,
      width: 4,
      height: 4,
      patternUnits: 'userSpaceOnUse',
    });
    pattern.append(
      svgEl('circle', {
        cx: 2,
        cy: 2,
        r: 0.57,
        fill: 'var(--proj-dot)',
        opacity: front ? 0.35 : 0.7,
      }),
    );
    defs.append(pattern);
    svg.append(defs);
    const p = svgEl('path');
    const texture = svgEl('path');
    const seam = svgEl('path');
    svg.append(p, texture, seam);
    node.append(svg);

    node._draw = () => {
      const w = node.clientWidth;
      const h = node.clientHeight;
      if (!w || !h) return;
      const r = Math.min(34, w * 0.12, h * 0.17);
      const drop = Math.min(42, h * 0.19);
      const t = w * 0.38;
      const s = Math.min(22, w * 0.07);
      const y = h * 0.53;
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      const back = `M${r} .5H${t - s}Q${t} .5 ${t + s * 0.4} ${drop * 0.5}Q${t + s * 0.8} ${drop + 0.5} ${t + s * 1.8} ${drop + 0.5}H${w - r}Q${w - 0.5} ${drop + 0.5} ${w - 0.5} ${drop + r}V${h - r}Q${w - 0.5} ${h - 0.5} ${w - r} ${h - 0.5}H${r}Q.5 ${h - 0.5} .5 ${h - r}V${r}Q.5 .5 ${r} .5Z`;
      const face = `M.5 ${y}H${w - 0.5}V${h - r}Q${w - 0.5} ${h - 0.5} ${w - r} ${h - 0.5}H${r}Q.5 ${h - 0.5} .5 ${h - r}Z`;
      p.setAttribute('d', front ? face : back);
      p.setAttribute('fill', front ? 'var(--proj-sleeve)' : 'var(--proj-shell)');
      p.setAttribute('fill-opacity', front ? '0.9' : '1');
      p.setAttribute('stroke', 'var(--proj-sleeve-stroke)');
      p.setAttribute('stroke-width', '0.8');
      texture.setAttribute('d', front ? face : back);
      texture.setAttribute('fill', `url(#${pattern.id})`);
      texture.setAttribute('opacity', front ? '0.28' : '0.65');
      seam.setAttribute('d', front ? `M1 ${y + 0.8}H${w - 1}` : '');
      seam.setAttribute('stroke', 'var(--proj-seam)');
    };

    shapes?.observe(node);
    return node;
  }

  let current = null;
  let busy = false;
  let flight = null;
  let animation = null;
  let returnFocus = null;
  let source = null;
  let previousSection = 0;
  let flightSleeve = null;

  function showSection(index, focus = false) {
    if (!current) return;
    previousSection = index;
    const p = current.pages[index];
    readerNav.replaceChildren();
    SECTIONS.forEach((name, i) => {
      const b = el('button', '', name);
      b.type = 'button';
      b.id = `proj-section-tab-${i}`;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(i === index));
      b.setAttribute('aria-controls', 'projReadingContent');
      b.tabIndex = i === index ? 0 : -1;
      b.onclick = () => showSection(i, true);
      b.onkeydown = (e) => {
        const keys = ['ArrowRight', 'ArrowLeft', 'Home', 'End'];
        if (!keys.includes(e.key)) return;
        e.preventDefault();
        const next = e.key === 'Home' ? 0 : e.key === 'End' ? 2 : (i + (e.key === 'ArrowRight' ? 1 : 2)) % 3;
        showSection(next, true);
      };
      readerNav.append(b);
    });

    readingContent.setAttribute('aria-labelledby', `proj-section-tab-${index}`);
    readingContent.replaceChildren(
      el('h1', '', p.title),
      el('p', 'proj-lead', p.lead),
      el('hr'),
      el('h2', '', p.heading),
      el('p', 'proj-body-copy', p.body),
      el('hr'),
      el('p', 'proj-tech', p.tech),
    );
    if (focus) readerNav.children[index]?.focus({ preventScroll: true });
  }

  const box = (rect) => ({ left: rect.left, top: rect.top, width: rect.width, height: rect.height });
  const cssRect = (r) => ({ left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });

  function position(node, r) {
    Object.assign(node.style, cssRect(r));
    node._draw?.();
  }

  function makeFlight(rect, project, index) {
    const node = el('div', 'proj-flight');
    const text = el('div', 'proj-flight-copy');
    text.append(el('small', '', SECTIONS[index]), el('strong', '', project.pages[index].title));
    node.append(text);
    dialog.append(node);
    position(node, rect);
    observeShape(node);
    return node;
  }

  function move(node, from, to, duration) {
    position(node, from);
    if (reduce() || typeof node.animate !== 'function') {
      position(node, to);
      return Promise.resolve();
    }
    animation = node.animate([cssRect(from), cssRect(to)], {
      duration,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill: 'forwards',
    });
    return animation.finished
      .catch(() => {})
      .then(() => {
        position(node, to);
        animation?.cancel();
        animation = null;
      });
  }

  function overlaySleeve() {
    const original = source?.closest('.proj-stack')?.querySelector('.proj-sleeve');
    if (!original) return;
    flightSleeve = original.cloneNode(true);
    const r = original.getBoundingClientRect();
    Object.assign(flightSleeve.style, cssRect(box(r)), {
      position: 'fixed',
      right: 'auto',
      bottom: 'auto',
      zIndex: '11',
    });
    const ids = new Map();
    flightSleeve.querySelectorAll('[id]').forEach((n) => {
      const old = n.id;
      n.id = `${old}-flight`;
      ids.set(old, n.id);
    });
    flightSleeve.querySelectorAll('[fill]').forEach((n) => {
      const f = n.getAttribute('fill');
      ids.forEach((v, k) => {
        if (f === `url(#${k})`) n.setAttribute('fill', `url(#${v})`);
      });
    });
    dialog.append(flightSleeve);
  }

  function disposeFlight() {
    flightSleeve?.remove();
    flightSleeve = null;
    if (!flight) return;
    shapes?.unobserve(flight);
    flight.remove();
    flight = null;
  }

  const tick = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

  async function openProject(project, index, origin, trigger) {
    if (busy || current) return;
    busy = true;
    current = project;
    source = origin;
    returnFocus = trigger;
    const start = box(origin.getBoundingClientRect());
    showSection(index);
    if (breadcrumb) breadcrumb.textContent = `Projects / ${project.name}`;
    dialog.showModal();
    reader._draw?.();
    closeBtn.disabled = true;
    scroll.scrollTop = 0;
    flight = makeFlight(start, project, index);
    source.classList.add('proj-source-hidden');
    overlaySleeve();
    await tick();
    const target = box(reader.getBoundingClientRect());
    const extracted = { ...start, top: start.top - Math.min(90, Math.max(35, start.height * 0.33)) };
    await move(flight, start, extracted, 260);
    flightSleeve?.remove();
    flightSleeve = null;
    dialog.classList.add('reveal');
    flight.classList.add('fading');
    await move(flight, extracted, target, 430);
    disposeFlight();
    dialog.classList.add('ready');
    scroll.inert = false;
    closeBtn.disabled = false;
    closeBtn.focus({ preventScroll: true });
    busy = false;
  }

  function forceCloseDialog() {
    if (!dialog.open && !current) return;
    animation?.cancel();
    animation = null;
    source?.classList.remove('proj-source-hidden');
    disposeFlight();
    dialog.classList.remove('ready', 'reveal');
    scroll.inert = true;
    if (dialog.open) dialog.close();
    current = null;
    source = null;
    returnFocus = null;
    closeBtn.disabled = false;
    busy = false;
  }

  async function closeProject() {
    if (busy || !current) return;
    busy = true;
    closeBtn.disabled = true;
    const targetRect = source?.getBoundingClientRect?.();
    if (!source || !targetRect || (targetRect.width === 0 && targetRect.height === 0)) {
      const focus = returnFocus;
      forceCloseDialog();
      if (focus && typeof focus.focus === 'function' && focus.isConnected && focus.getBoundingClientRect?.().width > 0) {
        focus.focus({ preventScroll: true });
      }
      return;
    }
    const from = box(reader.getBoundingClientRect());
    const target = box(targetRect);
    flight = makeFlight(from, current, previousSection);
    flight.classList.add('fading');
    scroll.inert = true;
    dialog.classList.remove('ready');
    const lifted = { ...target, top: target.top - Math.min(90, Math.max(35, target.height * 0.33)) };
    await move(flight, from, lifted, 430);
    dialog.classList.remove('reveal');
    overlaySleeve();
    flight.classList.remove('fading');
    await move(flight, lifted, target, 260);
    source.classList.remove('proj-source-hidden');
    disposeFlight();
    dialog.close();
    const focus = returnFocus;
    current = null;
    source = null;
    returnFocus = null;
    busy = false;
    focus?.focus({ preventScroll: true });
  }

  grid.replaceChildren();
  const layerVars = ['var(--proj-layer-0)', 'var(--proj-layer-1)', 'var(--proj-layer-2)'];

  ARCHIVE_PROJECTS.forEach((project) => {
    const article = el('article', 'proj-case');
    const stack = el('div', 'proj-stack');
    const caption = el('div', 'proj-case-caption');
    article.setAttribute('aria-label', project.name);
    stack.append(holder(project.id, false));

    let selected = 0;
    const files = project.pages.map((page, i) => {
      const file = el('div', 'proj-file');
      observeShape(file);
      const tab = el('button', 'proj-file-tab', SECTIONS[i]);
      tab.type = 'button';
      tab.setAttribute('aria-label', `${project.name}: ${SECTIONS[i]}`);
      tab.onclick = () => select(i);

      const cover = el('button', 'proj-file-cover');
      cover.type = 'button';
      cover.setAttribute('aria-label', `Open ${project.name}: ${SECTIONS[i]}`);
      cover.append(el('h3', '', page.title), el('p', '', project.snippets?.[i] ?? page.lead));
      cover.onclick = () => openProject(project, i, file, cover);

      file.append(tab, cover);
      stack.append(file);
      return { file, tab, cover };
    });

    stack.append(holder(project.id, true));

    function select(i) {
      selected = i;
      [1, 2, 0]
        .filter((j) => j !== i)
        .concat(i)
        .forEach((j, k) => {
          const { file, tab, cover } = files[j];
          file.style.setProperty('--y', `${k * 29}px`);
          file.style.setProperty('--layer', `${k + 1}`);
          file.style.setProperty('--fill', layerVars[k]);
          file.classList.toggle('selected', j === i);
          tab.setAttribute('aria-pressed', String(j === i));
          cover.inert = j !== i;
        });
    }

    const button = el('button', 'proj-plain-link', `${project.name} ↗`);
    button.type = 'button';
    button.onclick = () => openProject(project, selected, files[selected].file, button);
    caption.append(button, el('span', 'proj-category', project.type));
    article.append(stack, caption);
    grid.append(article);
    select(0);
  });

  if (countEl) countEl.textContent = `${ARCHIVE_PROJECTS.length} projects`;
  observeShape(featuredEl);
  observeShape(reader);

  if (featuredOpenBtn) {
    featuredOpenBtn.onclick = () => openProject(FEATURED_PROJECT, 0, featuredEl, featuredOpenBtn);
  }

  closeBtn.onclick = closeProject;
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    closeProject();
  });
  document.addEventListener('portfolio:closedialog', forceCloseDialog);

  return {
    openFeatured: () => openProject(FEATURED_PROJECT, 0, featuredEl, featuredOpenBtn || featuredEl),
  };
}
