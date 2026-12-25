// Builds the page from links.json. To add a link, edit that file, not this one.
const icons = {
  gamepad: '<path d="M7 7h10a5 5 0 0 1 5 5v2a3 3 0 0 1-5.4 1.8L15.5 14h-7l-1.1 1.8A3 3 0 0 1 2 14v-2a5 5 0 0 1 5-5zM7 9.5v3M5.500 11h3M16 10h.01M18 12h.01"/>',
  share: '<path d="M4 9a12 12 0 0 1 16 0M7 13a8 8 0 0 1 10 0M10 16.5a3.500 3.500 0 0 1 4 0M12 20h.01"/>',
  transfer: '<path d="M4 8h15m-4-4 4 4-4 4M20 16H5m4-4-4 4 4 4"/>',
  library: '<path d="M4 4h4v16H4zM10 4h4v16h-4zM16.500 5l3.500-1 2 15.500-3.500.5z"/>',
  jet: '<path d="M12 2l2 7 8 5v2l-8-2-.5 4 2.500 2v2l-4-1-4 1v-2l2.500-2-.5-4-8 2v-2l8-5z"/>',
  disc: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.500"/><path d="M12 6a6 6 0 0 1 6 6"/>',
  code: '<path d="m8 7-5 5 5 5m8-10 5 5-5 5M14 4l-4 16"/>',
  camera: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17 7h.01"/>',
  note: '<path d="M14 3v12.500a4 4 0 1 1-4-4M14 3c.5 3 2.500 4.500 5 5"/>',
  play: '<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z"/>',
  link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1m2 4a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
};

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

function icon(name) {
  const holder = el('span');
  holder.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.link}</svg>`;
  return holder.firstChild;
}

// Sample crosshair shapes for the preview box in the big card.
const sights = [
  ['Cross', '<path d="M32 14v12M32 38v12M14 32h12M38 32h12"/>'],
  ['Dot and ring', '<circle cx="32" cy="32" r="14"/><circle cx="32" cy="32" r="2.5" fill="currentColor"/>'],
  ['Chevron', '<path d="m20 42 12-12 12 12M32 14v8"/>'],
  ['Brackets', '<path d="M22 18h-6v28h6M42 18h6v28h-6M30 32h4"/>'],
];
const colours = ['#67d4ae', '#ffc846', '#ff7a90', '#8fb4ff'];

function range() {
  let at = 0;
  const sight = el('span', { className: 'sight' });
  const label = el('span', { className: 'sight-name' });
  const box = el('button', { type: 'button', className: 'range' }, sight, label);
  const show = () => {
    const [name, shape] = sights[at];
    sight.innerHTML = `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shape}</svg>`;
    sight.style.color = colours[at];
    label.textContent = `${name}. Tap to change`;
  };
  box.addEventListener('click', () => { at = (at + 1) % sights.length; show(); });
  show();
  return box;
}

function featured(f) {
  // A Windows installer is no use on a phone, so phones get the release page.
  const onWindows = /Windows/.test(navigator.userAgent);
  const actions = el('div', { className: 'actions' },
    el('a', { className: 'button primary', href: onWindows ? f.windows : f.all,
      textContent: onWindows ? 'Download for Windows' : 'See downloads' }));
  if (onWindows) actions.append(el('a', { className: 'button', href: f.all, textContent: 'Other systems' }));
  return el('section', { className: 'card featured' },
    el('div', { className: 'top' },
      el('img', { src: f.icon, alt: '', width: 56, height: 56 }),
      el('h2', { textContent: f.title })),
    range(),
    el('p', { textContent: f.text }),
    actions);
}

function group(g) {
  const links = g.links.filter((l) => l.url); // an empty url hides the entry
  if (!links.length) return '';
  return el('section', {},
    el('h2', { textContent: g.title }),
    el('ul', {}, ...links.map((l) => el('li', {},
      el('a', { className: 'card row', href: l.url },
        icon(l.icon),
        el('span', {}, el('strong', { textContent: l.title }), el('small', { textContent: l.text })))))));
}

const content = document.getElementById('content');

fetch('links.json', { cache: 'no-cache' })
  .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then(({ profile, featured: f, groups }) => {
    for (const key of ['name', 'handle', 'bio']) document.getElementById(key).textContent = profile[key];
    const avatar = document.getElementById('avatar');
    if (avatar.getAttribute('src') !== profile.avatar) avatar.src = profile.avatar;
    content.append(featured(f), ...groups.map(group).filter(Boolean));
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

// Pointer light, card tilt and the desktop crosshair.
const still = matchMedia('(prefers-reduced-motion: reduce)');
const aim = document.querySelector('.aim');

function track(e) {
  if (still.matches) return;
  if (e.pointerType === 'mouse') {
    aim.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
    aim.style.opacity = '.85';
  }
  const stage = e.target.closest?.('.range');
  if (stage) {
    const r = stage.getBoundingClientRect();
    stage.style.setProperty('--sx', `${e.clientX - r.left - r.width / 2}px`);
    stage.style.setProperty('--sy', `${e.clientY - r.top - r.height / 2}px`);
  }
  const card = e.target.closest?.('.card');
  if (!card) return;
  const box = card.getBoundingClientRect();
  const x = (e.clientX - box.left) / box.width;
  const y = (e.clientY - box.top) / box.height;
  card.style.setProperty('--x', `${x * 100}%`);
  card.style.setProperty('--y', `${y * 100}%`);
  if (card.classList.contains('featured')) {
    card.style.setProperty('--rx', `${(0.5 - y) * 5}deg`);
    card.style.setProperty('--ry', `${(x - 0.5) * 5}deg`);
  }
}

addEventListener('pointermove', track, { passive: true });
addEventListener('pointerdown', track, { passive: true });
content.addEventListener('pointerout', (e) => {
  const card = e.target.closest('.featured');
  if (card && !card.contains(e.relatedTarget)) {
    card.style.removeProperty('--rx');
    card.style.removeProperty('--ry');
  }
});
document.documentElement.addEventListener('pointerleave', () => { aim.style.opacity = '0'; });
