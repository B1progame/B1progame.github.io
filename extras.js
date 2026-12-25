// Start animation, gravity easter egg and sounds. The page works without this file.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (s) => document.querySelector(s);
  const make = (tag, className, text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
  const store = (area, key, value) => {
    try {
      if (value === undefined) return window[area].getItem(key);
      window[area].setItem(key, value);
    } catch { /* storage can be blocked, then nothing is remembered */ }
    return null;
  };

  /* ---------- sounds: made in the browser, off until switched on ---------- */
  let audio = null;
  let on = store('localStorage', 'sound') === 'on';

  function tone(from, to, length, volume = .06, type = 'sine') {
    if (!on) return;
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    const t = audio.currentTime;
    const note = audio.createOscillator();
    const gain = audio.createGain();
    note.type = type;
    note.frequency.setValueAtTime(from, t);
    note.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(.0001, t + length);
    note.connect(gain).connect(audio.destination);
    note.start(t);
    note.stop(t + length);
  }
  const sounds = {
    click: () => tone(660, 990, .08),
    open: () => tone(220, 880, .28, .05, 'triangle'),
    drop: (power) => tone(150, 60, .12, Math.min(.12, power / 120)),
  };
  window.sounds = {
    get on() { return on; },
    toggle() {
      on = !on;
      store('localStorage', 'sound', on ? 'on' : 'off');
      sounds.open();
      return on;
    },
    play: (name, value) => sounds[name](value),
  };
  document.addEventListener('click', (e) => {
    if (e.target.closest('a.card, .featured a')) sounds.open();
    else if (e.target.closest('button, a')) sounds.click();
  });

  /* ---------- start animation: cursors build the page ---------- */
  const wanted = () => !still.matches && document.body.animate
    && (location.search.includes('intro') || !store('sessionStorage', 'intro'));
  // Hide the page until the cursors are ready, but never for long.
  if (wanted()) {
    document.body.classList.add('pre-intro');
    setTimeout(() => document.body.classList.remove('pre-intro'), 2500);
  }

  const team = [['Design', '#ff6fae'], ['Code', '#ff9d66'], ['Glass', '#8fb4ff'], ['Motion', '#b48cff']];
  const ease = 'cubic-bezier(.4, 0, .15, 1)';
  const spot = (x, y) => `${x}px ${y}px`;
  let running = null, belowFold = null;

  function makeCursor(n) {
    const [name, colour] = team[n % team.length];
    const cursor = make('div', 'cursor');
    cursor.setAttribute('aria-hidden', 'true');
    cursor.style.setProperty('--c', colour);
    cursor.innerHTML = `<svg viewBox="0 0 16 22" width="18" height="24"><path d="M1 1v17l4.500-4 3 7 3.500-1.500-3-6.500h6z"/></svg><span>${name}</span>`;
    document.body.append(cursor);
    return cursor;
  }

  // One cursor flies to a part and drags it to its real place. Returns the animations.
  function drag(cursor, node, { from, to = [0, 0], at, start, approach = 130, time = 340, hidden = true }) {
    const r = node.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + Math.min(r.height / 2, 110);
    const fly = cursor.animate([{ translate: spot(...at) }, { translate: spot(x + from[0], y + from[1]) }],
      { delay: start, duration: approach, easing: ease, fill: 'forwards' });
    const pull = cursor.animate([{ translate: spot(x + from[0], y + from[1]) }, { translate: spot(x + to[0], y + to[1]) }],
      { delay: start + approach, duration: time, easing: ease, fill: 'forwards' });
    const part = node.animate([
      { translate: spot(...from), scale: hidden ? .7 : 1, rotate: `${hidden ? (Math.random() - .5) * 14 : 0}deg`, opacity: hidden ? 0 : 1 },
      { translate: spot(...from), scale: 1.05, opacity: 1, offset: .12 },
      { translate: spot(...to), scale: 1, rotate: '0deg', opacity: 1 },
    ], { delay: start + approach, duration: time, easing: ease, fill: hidden ? 'both' : 'forwards' });
    return { list: [fly, pull, part], end: [x + to[0], y + to[1]], done: start + approach + time };
  }

  const scatter = (rect) => {
    const reach = rect.width > 300 ? .35 : .6;
    return [(Math.random() - .5) * innerWidth * reach, (Math.random() - .35) * innerHeight * reach * .7];
  };

  /* Parts further down wait, and a cursor brings each one in when you scroll to it. */
  let count = 0;
  function waitFor(parts) {
    belowFold?.disconnect();
    belowFold = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach((entry, i) => {
        const node = entry.target;
        belowFold.unobserve(node);
        const cursor = makeCursor(count++);
        const rect = node.getBoundingClientRect();
        const at = [count % 2 ? -40 : innerWidth + 40, rect.top + Math.random() * 120];
        const move = drag(cursor, node, { from: scatter(rect), at, start: i * 110, approach: 220, time: 460 });
        node.classList.remove('waiting');
        const fade = cursor.animate([{ opacity: 1 }, { opacity: 0 }], { delay: move.done, duration: 250, fill: 'forwards' });
        fade.finished.then(() => { move.list.forEach((a) => a.cancel()); cursor.remove(); }).catch(() => {});
        sounds.click();
      });
    });
    parts.forEach((node) => { node.classList.add('waiting'); belowFold.observe(node); });
  }

  function buildIntro() {
    if (running) return;
    store('sessionStorage', 'intro', '1');
    scrollTo(0, 0);
    const body = document.body;
    belowFold?.disconnect();
    document.querySelectorAll('.waiting').forEach((n) => n.classList.remove('waiting'));
    document.querySelectorAll('.reveal').forEach((n) => n.classList.remove('reveal'));
    body.classList.add('building');
    body.classList.remove('pre-intro');

    // Every part of the page, outer parts before the things inside them.
    const all = [...document.querySelectorAll([
      '.langbar', '.portrait', '#name', '#handle', '#bio', '#stats', 'header .buttons .button',
      '#content h2:not(.featured h2)', '#content .card', '.featured .now', '.featured .top > *', '.featured .slides',
      '.featured > p:not(.now)', '.featured .actions > *', '#content .thumb', '#content .label > *', '.releases a',
    ].join(','))].filter((n) => n.getBoundingClientRect().width);
    const visible = all.filter((n) => n.getBoundingClientRect().top < innerHeight - 8);
    waitFor(all.filter((n) => !visible.includes(n) && n.matches('#content h2, #content .card')));

    const animations = [], nodes = [], timers = [];
    const add = (node) => { nodes.push(node); return node; };
    const later = (ms, fn) => timers.push(setTimeout(fn, ms));

    const boot = add(make('pre', 'boot'));
    boot.setAttribute('aria-hidden', 'true');
    body.append(boot);
    ['> npm run benji', '  loading links.json      ok', '  finding main project    ok', '  inviting 4 cursors      ok']
      .forEach((line, i) => later(i * 130, () => { boot.textContent += `${line}\n`; sounds.click(); }));
    animations.push(boot.animate([{ opacity: 1 }, { opacity: 0, translate: '-50% -20px' }], { delay: 700, duration: 260, fill: 'both' }));

    const cursors = team.map((_, i) => ({ cursor: add(makeCursor(i)), at: [innerWidth * (i + .5) / team.length, innerHeight + 40], free: 620 + i * 60 }));
    const landed = new Map();
    // The first two project cards are dropped in each other's place, then swapped back.
    const cards = visible.filter((n) => n.matches('li .card')).slice(0, 2);
    const gap = (a, b) => {
      const p = a.getBoundingClientRect(), q = b.getBoundingClientRect();
      return [q.left - p.left, q.top - p.top];
    };
    const swaps = cards.length === 2 ? [gap(cards[0], cards[1]), gap(cards[1], cards[0])] : [];

    for (const node of visible) {
      // Whoever is free first takes the next part, but never before its frame has landed.
      const c = cursors.reduce((a, b) => (b.free < a.free ? b : a));
      let after = c.free;
      for (let up = node.parentElement; up; up = up.parentElement) after = Math.max(after, landed.get(up) || 0);
      const n = cards.indexOf(node);
      const move = drag(c.cursor, node, { from: scatter(node.getBoundingClientRect()), to: swaps[n], at: c.at, start: after });
      animations.push(...move.list);
      c.at = move.end;
      c.free = move.done;
      landed.set(node, move.done);
    }
    let end = Math.max(...cursors.map((c) => c.free));
    if (swaps.length) {
      cards.forEach((node, n) => {
        const move = drag(cursors[n].cursor, node, { from: swaps[n], at: cursors[n].at, start: end + 80, time: 420, hidden: false });
        animations.push(...move.list);
        cursors[n].at = move.end;
      });
      end += 80 + 130 + 420;
    }
    cursors.forEach((c) => animations.push(c.cursor.animate([{ opacity: 1 }, { opacity: 0 }], { delay: end, duration: 300, fill: 'forwards' })));

    const skip = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
    const stop = () => {
      if (!running) return;
      running = null;
      timers.forEach(clearTimeout);
      animations.forEach((a) => a.cancel()); // everything is already at its real place
      nodes.forEach((n) => n.remove());
      skip.forEach((type) => removeEventListener(type, stop));
    };
    running = stop;
    later(end + 350, stop);
    // Any tap, key or scroll skips it. The tap still reaches the page.
    skip.forEach((type) => addEventListener(type, stop, { passive: true }));
  }

  document.addEventListener('built', () => { if (wanted()) buildIntro(); else document.body.classList.remove('pre-intro'); }, { once: true });
  document.addEventListener('replay', () => { if (!still.matches) { document.body.classList.add('pre-intro'); setTimeout(buildIntro, 50); } });

  /* ---------- easter egg: tap the logo 5 times and gravity switches on ---------- */
  let taps = [], world = null;

  $('.portrait').addEventListener('click', () => {
    const now = performance.now();
    taps = [...taps.filter((t) => now - t < 2500), now];
    sounds.click();
    $('.portrait').animate([{ scale: 1 }, { scale: 1 + taps.length * .05 }, { scale: 1 }], 220);
    if (taps.length >= 5 && !world) { taps = []; fall(); }
  });

  function fall() {
    running?.();
    const parts = [...document.querySelectorAll('.portrait, h1, #bio, #stats, header .button, #content h2, #content .card')]
      .filter((n) => !n.parentElement.closest('.card'))
      .map((node) => ({ node, rect: node.getBoundingClientRect() }))
      .filter(({ rect }) => rect.bottom > 0 && rect.top < innerHeight)
      .map(({ node, rect }) => ({ node, rect, x: 0, y: 0, vx: (Math.random() - .5) * 6, vy: -Math.random() * 5, a: 0, va: (Math.random() - .5) * 2, held: null }));
    const back = add('button', 'button primary putback', 'Put it back');
    document.body.classList.add('falling');
    document.documentElement.classList.add('locked');
    parts.forEach((p) => p.node.classList.add('loose'));
    let frame = 0;

    function step() {
      for (const p of parts) {
        if (!p.held) {
          p.vy += .7;
          p.x += p.vx;
          p.y += p.vy;
          p.a += p.va;
          const floor = innerHeight - p.rect.bottom, left = -p.rect.left, right = innerWidth - p.rect.right;
          if (p.y > floor) {
            p.y = floor;
            if (p.vy > 4) sounds.drop(p.vy);
            p.vy *= -.45;
            p.vx *= .92;
            p.va = p.va * .7 - p.a * .04;
            if (Math.abs(p.vy) < 1.2) p.vy = 0;
          }
          if (p.x < left || p.x > right) {
            p.x = Math.max(left, Math.min(right, p.x));
            p.vx *= -.6;
          }
        }
        p.node.style.translate = `${p.x}px ${p.y}px`;
        p.node.style.rotate = `${p.a}deg`;
      }
      frame = requestAnimationFrame(step);
    }

    // Grab, drag and throw.
    const down = (e) => {
      const p = parts.find((q) => q.node.contains(e.target));
      if (!p) return;
      e.preventDefault();
      p.held = { id: e.pointerId, x: e.clientX, y: e.clientY };
      p.vx = p.vy = p.va = 0;
    };
    const drag = (e) => {
      for (const p of parts) {
        if (p.held?.id !== e.pointerId) continue;
        p.vx = e.clientX - p.held.x;
        p.vy = e.clientY - p.held.y;
        p.x += p.vx;
        p.y += p.vy;
        p.va = p.vx * .08;
        p.held.x = e.clientX;
        p.held.y = e.clientY;
      }
    };
    const up = () => parts.forEach((p) => { p.held = null; });
    // Links must not open while you are throwing cards around.
    const block = (e) => { if (e.target !== back) { e.preventDefault(); e.stopPropagation(); } };
    const escape = (e) => { if (e.key === 'Escape') stop(); };
    const listeners = [['pointerdown', down], ['pointermove', drag], ['pointerup', up], ['pointercancel', up], ['click', block], ['keydown', escape]];

    function stop() {
      cancelAnimationFrame(frame);
      listeners.forEach(([type, fn]) => removeEventListener(type, fn, true));
      back.remove();
      for (const p of parts) {
        p.node.style.transition = 'translate .6s cubic-bezier(.2,.8,.2,1), rotate .6s';
        p.node.style.translate = p.node.style.rotate = '';
        setTimeout(() => { p.node.style.transition = ''; p.node.classList.remove('loose'); }, 650);
      }
      document.body.classList.remove('falling');
      document.documentElement.classList.remove('locked');
      world = null;
    }
    back.addEventListener('click', stop);
    listeners.forEach(([type, fn]) => addEventListener(type, fn, true));
    world = stop;
    step();
  }

  function add(tag, className, text) {
    const node = make(tag, className, text);
    document.body.append(node);
    return node;
  }
})();
