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

  let running = null;

  function buildIntro() {
    if (running) return;
    store('sessionStorage', 'intro', '1');
    scrollTo(0, 0);
    const body = document.body;
    body.classList.add('building');
    body.classList.remove('pre-intro');
    document.querySelectorAll('.reveal').forEach((n) => n.classList.remove('reveal'));

    const animations = [], nodes = [], timers = [];
    const animate = (node, frames, options) => animations.push(node.animate(frames, { fill: 'both', ...options }));
    const add = (node) => { body.append(node); nodes.push(node); return node; };
    const later = (ms, fn) => timers.push(setTimeout(fn, ms));

    // 1. code boot
    const boot = add(make('pre', 'boot'));
    boot.setAttribute('aria-hidden', 'true');
    ['> npm run benji', '  loading links.json      ok', '  finding main project    ok', '  inviting 3 cursors      ok']
      .forEach((line, i) => later(i * 170, () => { boot.textContent += `${line}\n`; sounds.click(); }));
    animate(boot, [{ opacity: 1 }, { opacity: 0, translate: '0 -20px' }], { delay: 900, duration: 300 });

    // 2. three cursors drag the parts into place
    const visible = (n) => n && n.getBoundingClientRect().top < innerHeight;
    const cards = [...document.querySelectorAll('#content li .card')];
    const parts = [$('.portrait'), $('#content .featured'), $('h1'), cards[0], $('#bio'), cards[1], $('#content section h2'), $('header .buttons')]
      .filter(visible);
    const rects = parts.map((n) => n.getBoundingClientRect());
    const cursors = [['Design', '#ff6fae'], ['Code', '#ff9d66'], ['Glass', '#8fb4ff']].map(([name, colour]) => {
      const cursor = add(make('div', 'cursor'));
      cursor.setAttribute('aria-hidden', 'true');
      cursor.style.setProperty('--c', colour);
      cursor.innerHTML = `<svg viewBox="0 0 16 22" width="18" height="24"><path d="M1 1v17l4.500-4 3 7 3.500-1.500-3-6.500h6z"/></svg><span>${name}</span>`;
      return { cursor, at: [innerWidth * Math.random(), innerHeight + 40], time: 800 };
    });
    // The two first project cards are dropped in each other's place, then swapped back.
    const swap = cards.slice(0, 2).every((c) => parts.includes(c));
    const centre = (r) => [r.left + r.width / 2, r.top + Math.min(r.height / 2, 120)];
    const spot = ([x, y]) => `${x}px ${y}px`;
    const ease = 'cubic-bezier(.5, 0, .2, 1)';

    function move(c, to, duration) {
      animate(c.cursor, [{ translate: spot(c.at) }, { translate: spot(to) }], { delay: c.time, duration, easing: ease, fill: c.time === 800 ? 'both' : 'forwards' });
      c.at = to;
      c.time += duration;
    }
    function drag(c, node, rect, from, to, first) {
      const home = centre(rect);
      move(c, [home[0] + from[0], home[1] + from[1]], 220);
      animate(node, [
        { translate: spot(from), scale: first ? .6 : 1.03, rotate: first ? `${(Math.random() - .5) * 16}deg` : '0deg', opacity: first ? 0 : 1 },
        { translate: spot(from), scale: 1.05, opacity: 1, offset: .15 },
        { translate: spot(to), scale: 1, rotate: '0deg', opacity: 1 },
      ], { delay: c.time, duration: 520, easing: ease, fill: first ? 'both' : 'forwards' });
      move(c, [home[0] + to[0], home[1] + to[1]], 520);
    }

    const between = (a, b) => [rects[b].left - rects[a].left, rects[b].top - rects[a].top];
    parts.forEach((node, i) => {
      const c = cursors[i % cursors.length];
      const from = [(Math.random() - .5) * innerWidth * .7, (Math.random() - .3) * innerHeight * .5];
      let to = [0, 0];
      const other = swap && node === cards[0] ? parts.indexOf(cards[1]) : swap && node === cards[1] ? parts.indexOf(cards[0]) : -1;
      if (other >= 0) to = between(i, other);
      drag(c, node, rects[i], from, to, true);
    });
    if (swap) {
      const start = Math.max(...cursors.map((c) => c.time)) + 120;
      cards.slice(0, 2).forEach((node, n) => {
        const i = parts.indexOf(node), other = parts.indexOf(cards[1 - n]);
        cursors[n].time = start;
        drag(cursors[n], node, rects[i], between(i, other), [0, 0], false);
      });
    }
    const end = Math.max(...cursors.map((c) => c.time));
    cursors.forEach((c) => animate(c.cursor, [{ opacity: 1 }, { opacity: 0 }], { delay: end, duration: 350, fill: 'forwards' }));

    const stop = () => {
      if (!running) return;
      running = null;
      timers.forEach(clearTimeout);
      animations.forEach((a) => a.cancel()); // everything is already at its real place
      nodes.forEach((n) => n.remove());
      ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((t) => removeEventListener(t, stop));
    };
    running = stop;
    later(end + 400, stop);
    // Any tap, key or scroll skips it. The tap still reaches the page.
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((t) => addEventListener(t, stop, { passive: true }));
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
