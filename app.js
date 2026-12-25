// Builds the page from links.json. To add a link, edit that file, not this one.
const icons = {
  aim: '<circle cx="12" cy="12" r="7"/><path d="M12 2v7M12 15v7M2 12h7M15 12h7"/>',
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

// The big card: the listed project with the most commits lately (see main.json).
function featured(link, main) {
  // A Windows installer is no use on a phone, so phones get the project page.
  const download = /Windows/.test(navigator.userAgent) && main.download;
  const actions = el('div', { className: 'actions' },
    el('a', { className: 'button primary', href: download || link.url,
      textContent: download ? 'Download for Windows' : 'Open project' }));
  if (download) actions.append(el('a', { className: 'button', href: link.url, textContent: 'Project page' }));
  else if (main.website) actions.append(el('a', { className: 'button', href: main.website, textContent: 'Website' }));
  const count = main.commits >= 100 ? `${Math.floor(main.commits / 100) * 100}+` : main.commits;
  return el('section', { className: 'card featured' },
    el('p', { className: 'now', textContent: 'What I am working on now' }),
    el('div', { className: 'top' }, icon(link.icon), el('h2', { textContent: link.title })),
    el('p', { textContent: link.text }),
    el('p', { className: 'count', textContent: `${count} changes in the last 30 days` }),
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

const load = (file) => fetch(file, { cache: 'no-cache' })
  .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });

// Without main.json the page still works, just without the big card.
Promise.all([load('links.json'), load('main.json').catch(() => null)])
  .then(([{ profile, groups }, main]) => {
    for (const key of ['name', 'handle', 'bio']) document.getElementById(key).textContent = profile[key];
    const avatar = document.getElementById('avatar');
    if (avatar.getAttribute('src') !== profile.avatar) avatar.src = profile.avatar;
    const top = main && groups.flatMap((g) => g.links).find((l) => l.url === main.url);
    if (top) content.append(featured(top, main));
    const rest = groups.map((g) => ({ ...g, links: g.links.filter((l) => l !== top) }));
    content.append(...rest.map(group).filter(Boolean));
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
