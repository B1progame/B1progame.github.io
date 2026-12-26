// Builds the page from links.json. To add a link, edit that file, not this one.
const icons = {
  aim: '<circle cx="12" cy="12" r="7"/><path d="M12 2v7M12 15v7M2 12h7M15 12h7"/>',
  code: '<path d="m8 7-5 5 5 5m8-10 5 5-5 5M14 4l-4 16"/>',
  camera: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17 7h.01"/>',
  note: '<path d="M14 3v12.500a4 4 0 1 1-4-4M14 3c.5 3 2.500 4.500 5 5"/>',
  play: '<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z"/>',
  link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1m2 4a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
};

// Page texts in English and German. Project texts come from links.json (text_de, about_de).
const words = {
  en: { video: 'From my video', now: 'What I am working on now', look: 'Look inside', site: 'Website', windows: 'Download for Windows',
    download: 'Download', downloads: 'See downloads', close: 'Close', more: 'Swipe or scroll sideways for more pictures',
    changes: (n) => `${n} changes in the last 30 days`, releases: 'Newest releases', share: 'Share this page',
    copied: 'Link copied', copy: 'Copy this link:', on: 'Sound on', off: 'Sound off', replay: 'Replay intro',
    stats: (p, c) => `${p} projects, ${c} changes this month`, live: 'live from GitHub' },
  de: { video: 'Aus meinem Video', now: 'Daran arbeite ich gerade', look: 'Ansehen', site: 'Webseite', windows: 'Für Windows laden',
    download: 'Download', downloads: 'Zu den Downloads', close: 'Schließen', more: 'Wischen oder seitlich scrollen für mehr Bilder',
    changes: (n) => `${n} Änderungen in den letzten 30 Tagen`, releases: 'Neueste Versionen', share: 'Seite teilen',
    copied: 'Link kopiert', copy: 'Diesen Link kopieren:', on: 'Ton an', off: 'Ton aus', replay: 'Intro nochmal',
    stats: (p, c) => `${p} Projekte, ${c} Änderungen in diesem Monat`, live: 'live von GitHub' },
};
let lang = 'en';
try { lang = localStorage.getItem('lang') || (navigator.language.startsWith('de') ? 'de' : 'en'); } catch { /* keep English */ }
let t = words[lang];
const local = (item, key) => (lang === 'de' && item[`${key}_de`]) || item[key];
const rounded = (n) => (n >= 100 ? `${Math.floor(n / 100) * 100}+` : n);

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
  if (link.releases) add(onWindows ? t.download : t.downloads, link.releases);
  if (link.website) add(t.site, link.website);
  add('GitHub', link.url);

  const close = el('button', { type: 'button', className: 'close', textContent: t.close });
  close.addEventListener('click', () => sheet.close());

  const body = el('div', { className: 'sheet-body' },
    el('div', { className: 'top' }, icon(link), el('h2', { id: 'sheet-title', textContent: link.title }), close));
  if (link.shots) {
    body.append(el('div', { className: 'gallery', tabIndex: 0 },
      ...link.shots.map((src, i) => picture(src, `${link.title} screenshot ${i + 1}`))));
    if (link.shots.length > 1) body.append(el('p', { className: 'hint', textContent: t.more }));
  }
  body.append(el('p', { textContent: local(link, 'about') || local(link, 'text') }), actions);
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
function featured(link, main, heading = t.now) {
  const download = onWindows && main.download;
  const actions = el('div', { className: 'actions' },
    download
      ? el('a', { className: 'button primary', href: download, textContent: t.windows })
      : opens(el('a', { className: 'button primary', href: link.url, textContent: t.look }), link));
  if (main.website) actions.append(el('a', { className: 'button', href: main.website, textContent: t.site }));
  else if (download) actions.append(opens(el('a', { className: 'button', href: link.url, textContent: t.look }), link));

  const box = el('section', { className: 'card featured reveal' },
    el('p', { className: 'now', textContent: heading }),
    el('div', { className: 'top' }, icon(link), el('h2', { textContent: link.title })));
  if (link.shots) box.append(slideshow(link.shots));
  box.append(
    el('p', { textContent: local(link, 'text') }));
  if (main.commits) box.append(el('p', { className: 'count', textContent: t.changes(rounded(main.commits)) }));
  box.append(actions);
  return colour(box, link);
}

function card(link) {
  const label = el('span', { className: 'label' }, icon(link),
    el('span', {}, el('strong', { textContent: link.title }), el('small', { textContent: local(link, 'text') })));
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
  return el('section', {}, el('h2', { className: 'reveal', textContent: local(g, 'title') }), el('ul', {}, ...links.map(card)));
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
  title.dataset.text = name;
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
const byId = (id) => document.getElementById(id);
const load = (file) => fetch(file, { cache: 'no-cache' })
  .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
let data = null;
let rendered = false;

function releases(list) {
  const date = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short' });
  return el('section', {}, el('h2', { className: 'reveal', textContent: t.releases }),
    el('div', { className: 'card releases reveal' }, ...list.map((r) => el('a', { href: r.url },
      el('strong', { textContent: r.title }), el('span', { textContent: r.version }),
      el('time', { dateTime: r.date, textContent: date.format(new Date(r.date)) })))));
}

function labels() {
  t = words[lang];
  document.documentElement.lang = lang;
  byId('share').textContent = t.share;
  document.querySelector('.langbar').dataset.on = lang;
  for (const b of document.querySelectorAll('.langbar button')) b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
  byId('replay').textContent = t.replay;
  byId('sound').textContent = window.sounds?.on ? t.on : t.off;
  byId('sound').setAttribute('aria-pressed', String(!!window.sounds?.on));
}

const statsText = (count, main) => t.stats(count, main.live ? main.total : rounded(main.total))
  + (main.live ? `, ${t.live}` : '');

// Fresh numbers arrive later. Change only the texts, so nothing jumps.
function update(main) {
  const before = data[1];
  data[1] = main;
  const { groups } = data[0];
  if (!before || before.url !== main.url) {
    document.dispatchEvent(new Event('redraw'));
    render();
    return;
  }
  const whenBuilt = (node, fill) => {
    if (!node) return;
    // Wait while the cursors are still typing this part.
    if (node.classList.contains('waiting') || node.querySelector('.unseen')) setTimeout(whenBuilt, 700, node, fill);
    else fill(node);
  };
  const count = groups.flatMap((g) => g.links).filter((l) => l.about).length;
  whenBuilt(byId('stats'), (n) => { n.textContent = statsText(count, main); });
  whenBuilt(document.querySelector('.featured .count'), (n) => { n.textContent = t.changes(main.commits); });
  whenBuilt(document.querySelector('.releases'), (n) => {
    const same = JSON.stringify(before.releases) === JSON.stringify(main.releases);
    if (!same && !n.querySelector('.waiting')) n.replaceChildren(...releases(main.releases).querySelector('.releases').children);
  });
}

// Which project did the visitor come for? A link like ?p=crocport says it. Without one,
// people coming from Instagram or TikTok get the project of the newest video (links.json).
const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, '');
const fromVideoApp = /Instagram|musical_ly|Bytedance|TikTok/i.test(navigator.userAgent)
  || /(instagram|tiktok)\.com/.test(document.referrer);
function videoProject({ groups, latest }) {
  const name = slug(new URLSearchParams(location.search).get('p') || (fromVideoApp && latest) || '');
  return name && groups.flatMap((g) => g.links).find((l) => l.about && slug(l.title) === name);
}

function render() {
  labels();
  if (!data) return;
  const [{ profile, groups }, main] = data;
  byId('handle').textContent = profile.handle;
  byId('bio').textContent = local(profile, 'bio');
  const avatar = byId('avatar');
  if (avatar.getAttribute('src') !== profile.avatar) avatar.src = profile.avatar;
  const projects = groups.flatMap((g) => g.links).filter((l) => l.about);
  byId('stats').textContent = main?.total ? statsText(projects.length, main) : '';
  byId('tags').replaceChildren(...(profile.tags || []).map((tag) => el('li', { textContent: `#${tag}` })));
  content.replaceChildren();
  const top = main && groups.flatMap((g) => g.links).find((l) => l.url === main.url);
  const video = videoProject(data[0]);
  if (video && video !== top) content.append(featured(video, { website: video.website }, t.video));
  if (top) content.append(featured(top, main, video === top ? t.video : t.now));
  const rest = groups.map((g) => ({ ...g, links: g.links.filter((l) => l !== top && l !== video) }));
  const sections = rest.map(group).filter(Boolean);
  // Releases go before the last group (social links).
  if (main?.releases?.length) sections.splice(-1, 0, releases(main.releases));
  content.append(...sections);
  // Slide the cards in the first time only, not when the language changes.
  if (rendered) content.querySelectorAll('.reveal').forEach((n) => n.classList.remove('reveal'));
  else reveal();
  rendered = true;
}

// Without main.json the page still works, just without the big card and releases.
Promise.all([load('links.json'), load('main.json').catch(() => null)])
  .then((result) => {
    data = result;
    const name = result[0].profile.name;
    if (name !== byId('name').getAttribute('aria-label') && !still.matches) intro(name);
    render();
    document.dispatchEvent(new Event('built'));
    window.liveData?.(result[0].groups).then(update).catch(() => { /* main.json stays */ });
  })
  .catch(() => {
    document.body.classList.remove('pre-intro');
    content.append(el('p', { className: 'note' }, 'The links did not load. They are all on ',
      el('a', { href: 'https://github.com/B1progame', textContent: 'GitHub' }), '.'));
  });

// Fade out, swap the texts, fade back in.
let switching = false;
async function setLanguage(next) {
  if (next === lang || switching) return;
  switching = true;
  lang = next;
  document.dispatchEvent(new Event('redraw'));
  try { localStorage.setItem('lang', lang); } catch { /* not remembered */ }
  document.querySelector('.langbar').dataset.on = lang; // the pill starts sliding at once
  const main = document.querySelector('main');
  const fade = (from, to) => (still.matches || !main.animate ? null
    : main.animate([{ opacity: from, filter: `blur(${(1 - from) * 6}px)` }, { opacity: to, filter: `blur(${(1 - to) * 6}px)` }],
      { duration: 220, easing: 'ease', fill: 'forwards' }));
  const out = fade(1, 0);
  await out?.finished.catch(() => {});
  render();
  const back = fade(0, 1);
  out?.cancel();
  await back?.finished.catch(() => {});
  back?.cancel();
  switching = false;
}
for (const button of document.querySelectorAll('.langbar button')) {
  button.addEventListener('click', () => setLanguage(button.dataset.lang));
}
byId('sound').addEventListener('click', () => { window.sounds?.toggle(); labels(); });
byId('replay').addEventListener('click', () => {
  // Keep this tap from skipping the animation it starts.
  setTimeout(() => document.dispatchEvent(new Event('replay')), 60);
});

byId('share').addEventListener('click', async () => {
  const status = byId('status');
  const shared = { title: document.title, url: location.href };
  status.textContent = '';
  try {
    if (navigator.share) await navigator.share(shared);
    else {
      await navigator.clipboard.writeText(shared.url);
      status.textContent = t.copied;
    }
  } catch (error) {
    if (error.name !== 'AbortError') status.textContent = `${t.copy} ${shared.url}`;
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
