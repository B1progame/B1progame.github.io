// Builds the page from links.json. To add a link, edit that file, not this one.
const icons = {
  aim: '<circle cx="12" cy="12" r="7"/><path d="M12 2v7M12 15v7M2 12h7M15 12h7"/>',
  code: '<path d="m8 7-5 5 5 5m8-10 5 5-5 5M14 4l-4 16"/>',
  camera: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17 7h.01"/>',
  note: '<path d="M14 3v12.500a4 4 0 1 1-4-4M14 3c.5 3 2.500 4.500 5 5"/>',
  play: '<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z"/>',
  link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1m2 4a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
};

const still = matchMedia('(prefers-reduced-motion: reduce)');
const onWindows = /Windows/.test(navigator.userAgent);

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

function icon(link) {
  if (link.logo) return el('img', { className: 'logo', src: link.logo, alt: '', width: 48, height: 48 });
  const holder = el('span');
  holder.innerHTML = `<svg class="logo" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[link.icon] || icons.link}</svg>`;
  return holder.firstChild;
}

const picture = (src, alt = '') => el('img', { src, alt, loading: 'lazy', decoding: 'async' });

const colour = (node, link) => {
  if (link.color) node.style.setProperty('--accent', link.color);
  return node;
};

/* ---------- the window that opens when you tap a project ---------- */
const sheet = el('dialog', { className: 'sheet' });
sheet.setAttribute('aria-labelledby', 'sheet-title');
document.body.append(sheet);
sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });

function open(link) {
  const actions = el('div', { className: 'actions' });
  const add = (text, href) => actions.append(el('a', {
    className: actions.children.length ? 'button' : 'button primary', href, textContent: text }));
  if (link.releases) add(onWindows ? 'Download' : 'See downloads', link.releases);
  if (link.website) add('Website', link.website);
  add('GitHub', link.url);

  const close = el('button', { type: 'button', className: 'close', textContent: 'Close' });
  close.addEventListener('click', () => sheet.close());

  const body = el('div', { className: 'sheet-body' },
    el('div', { className: 'top' }, icon(link), el('h2', { id: 'sheet-title', textContent: link.title }), close));
  if (link.shots) {
    body.append(el('div', { className: 'gallery', tabIndex: 0 },
      ...link.shots.map((src, i) => picture(src, `${link.title} screenshot ${i + 1}`))));
    if (link.shots.length > 1) body.append(el('p', { className: 'hint', textContent: 'Swipe or scroll sideways for more pictures' }));
  }
  body.append(el('p', { textContent: link.about || link.text }), actions);
  colour(sheet, link);
  sheet.replaceChildren(body);
  sheet.showModal();
}

// A tap opens the window. Ctrl or middle click still goes straight to GitHub.
function opens(anchor, link) {
  if (link.about && sheet.showModal) {
    anchor.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      open(link);
    });
  }
  return anchor;
}

/* ---------- cards ---------- */

// Pictures that change on their own, for the big card.
function slideshow(shots) {
  const images = shots.map((src, i) => {
    const image = picture(src);
    if (i === 0) Object.assign(image, { className: 'on', loading: 'eager' }); // first picture shows at once
    return image;
  });
  let at = 0;
  if (images.length > 1) setInterval(() => {
    if (still.matches || document.hidden) return;
    images[at].classList.remove('on');
    at = (at + 1) % images.length;
    images[at].classList.add('on');
  }, 4500);
  return el('div', { className: 'slides' }, ...images);
}

// The big card: the listed project with the most commits lately (see main.json).
function featured(link, main) {
  const download = onWindows && main.download;
  const actions = el('div', { className: 'actions' },
    download
      ? el('a', { className: 'button primary', href: download, textContent: 'Download for Windows' })
      : opens(el('a', { className: 'button primary', href: link.url, textContent: 'Look inside' }), link));
  if (main.website) actions.append(el('a', { className: 'button', href: main.website, textContent: 'Website' }));
  else if (download) actions.append(opens(el('a', { className: 'button', href: link.url, textContent: 'Look inside' }), link));
  const count = main.commits >= 100 ? `${Math.floor(main.commits / 100) * 100}+` : main.commits;

  const box = el('section', { className: 'card featured reveal' },
    el('p', { className: 'now', textContent: 'What I am working on now' }),
    el('div', { className: 'top' }, icon(link), el('h2', { textContent: link.title })));
  if (link.shots) box.append(slideshow(link.shots));
  box.append(
    el('p', { textContent: link.text }),
    el('p', { className: 'count', textContent: `${count} changes in the last 30 days` }),
    actions);
  return colour(box, link);
}

function card(link) {
  const label = el('span', { className: 'label' }, icon(link),
    el('span', {}, el('strong', { textContent: link.title }), el('small', { textContent: link.text })));
  const anchor = el('a', { className: 'card reveal', href: link.url }, label);
  if (link.shots) {
    anchor.classList.add('pictured');
    anchor.prepend(el('span', { className: 'thumb' }, picture(link.shots[0])));
  }
  else if (link.about && link.logo) {
    // No screenshot yet: show the logo large, so the card is not half empty.
    anchor.classList.add('pictured');
    anchor.prepend(el('span', { className: 'thumb blank' }, picture(link.logo)));
  }
  return el('li', {}, colour(opens(anchor, link), link));
}

function group(g) {
  const links = g.links.filter((l) => l.url); // an empty url hides the entry
  if (!links.length) return '';
  return el('section', {}, el('h2', { className: 'reveal', textContent: g.title }), el('ul', {}, ...links.map(card)));
}

/* ---------- motion ---------- */

// Cards slide into place when they scroll into view.
const seen = 'IntersectionObserver' in window && new IntersectionObserver((entries) => {
  let delay = 0;
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.style.transitionDelay = `${delay}ms`;
    entry.target.classList.add('in');
    setTimeout((n) => { n.style.transitionDelay = ''; n.classList.remove('reveal', 'in'); }, 900 + delay, entry.target);
    delay += 70;
    seen.unobserve(entry.target);
  }
}, { rootMargin: '0px 0px -5% 0px' });

function reveal() {
  for (const node of document.querySelectorAll('.reveal')) {
    if (seen && !still.matches) seen.observe(node);
    else node.classList.remove('reveal');
  }
}

// The name arrives one letter after the other.
function intro(name) {
  const title = document.getElementById('name');
  if (still.matches) { title.textContent = name; return; }
  title.setAttribute('aria-label', name);
  title.replaceChildren(...[...name].map((letter, i) => {
    const span = el('span', { className: 'letter', textContent: letter });
    span.setAttribute('aria-hidden', 'true');
    span.style.animationDelay = `${.15 + i * .07}s`;
    return span;
  }));
}
intro(document.getElementById('name').textContent);

/* ---------- content ---------- */
const content = document.getElementById('content');
const load = (file) => fetch(file, { cache: 'no-cache' })
  .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });

// Without main.json the page still works, just without the big card.
Promise.all([load('links.json'), load('main.json').catch(() => null)])
  .then(([{ profile, groups }, main]) => {
    if (profile.name !== document.getElementById('name').textContent) intro(profile.name);
    for (const key of ['handle', 'bio']) document.getElementById(key).textContent = profile[key];
    const avatar = document.getElementById('avatar');
    if (avatar.getAttribute('src') !== profile.avatar) avatar.src = profile.avatar;
    const top = main && groups.flatMap((g) => g.links).find((l) => l.url === main.url);
    if (top) content.append(featured(top, main));
    const rest = groups.map((g) => ({ ...g, links: g.links.filter((l) => l !== top) }));
    content.append(...rest.map(group).filter(Boolean));
    reveal();
  })
  .catch(() => {
    content.append(el('p', { className: 'note' }, 'The links did not load. They are all on ',
      el('a', { href: 'https://github.com/B1progame', textContent: 'GitHub' }), '.'));
  });

document.getElementById('share').addEventListener('click', async () => {
  const status = document.getElementById('status');
  const data = { title: document.title, url: location.href };
  status.textContent = '';
  try {
    if (navigator.share) await navigator.share(data);
    else {
      await navigator.clipboard.writeText(data.url);
      status.textContent = 'Link copied';
    }
  } catch (error) {
    if (error.name !== 'AbortError') status.textContent = `Copy this link: ${data.url}`;
  }
});

/* ---------- pointer light, 3D tilt, desktop crosshair ---------- */
const aim = document.querySelector('.aim');
let tilted = null;

function flatten() {
  tilted?.style.removeProperty('--rx');
  tilted?.style.removeProperty('--ry');
  tilted = null;
}

function track(e) {
  if (still.matches) return;
  if (e.pointerType === 'mouse') {
    aim.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
    aim.style.opacity = '.85';
  }
  const node = e.target.closest?.('.card');
  if (node !== tilted) flatten();
  if (!node) return;
  tilted = node;
  const box = node.getBoundingClientRect();
  const x = (e.clientX - box.left) / box.width;
  const y = (e.clientY - box.top) / box.height;
  const strength = node.classList.contains('featured') ? 7 : 12;
  node.style.setProperty('--x', `${x * 100}%`);
  node.style.setProperty('--y', `${y * 100}%`);
  node.style.setProperty('--rx', `${(0.5 - y) * strength}deg`);
  node.style.setProperty('--ry', `${(x - 0.5) * strength}deg`);
}

addEventListener('pointermove', track, { passive: true });
addEventListener('pointerdown', track, { passive: true });
addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') flatten(); }, { passive: true });
addEventListener('pointercancel', flatten, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { aim.style.opacity = '0'; flatten(); });

// Phones that report their angle without asking (mostly Android) lean the cards a little.
addEventListener('deviceorientation', (e) => {
  if (still.matches || e.gamma === null) return;
  const clamp = (v) => Math.max(-4, Math.min(4, v));
  content.style.setProperty('--lean-x', `${clamp((45 - e.beta) / 8)}deg`);
  content.style.setProperty('--lean-y', `${clamp(e.gamma / 6)}deg`);
}, { passive: true });
