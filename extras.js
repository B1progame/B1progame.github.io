// Start animation, gravity easter egg and sounds. The page works without this file.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (s) => document.querySelector(s);
  const make = (tag, className, text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
  const add = (tag, className, text) => {
    const node = make(tag, className, text);
    document.body.append(node);
    return node;
  };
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
    key: () => tone(1500, 900, .03, .025, 'square'),
    open: () => tone(220, 880, .28, .05, 'triangle'),
    wrong: () => tone(300, 140, .3, .07, 'sawtooth'),
    drop: (power) => tone(150, 60, .12, Math.min(.12, power / 120)),
  };
  window.sounds = {
    get on() { return on; },
    play: (name, value) => sounds[name](value),
    toggle() {
      on = !on;
      store('localStorage', 'sound', on ? 'on' : 'off');
      sounds.open();
      return on;
    },
  };
  document.addEventListener('click', (e) => {
    if (e.target.closest('a.card, .featured a')) sounds.open();
    else if (e.target.closest('button, a')) sounds.click();
  });

  /* =========================================================================
     Start animation: a team of cursors builds the page. Each one takes the next
     unbuilt part that is on screen. Parts further down are built when you
     scroll to them. Nothing is really searched or downloaded, it is a show.
     ========================================================================= */
  // Every visit and every refresh builds the page again, starting at the top.
  const robot = /bot|crawl|spider|lighthouse|inspectiontool/i.test(navigator.userAgent);
  const wanted = () => !robot && !still.matches && !!document.body.animate && 'ResizeObserver' in window;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  // Hide the page until the cursors are ready, but never for long.
  if (wanted()) {
    document.body.classList.add('pre-intro');
    setTimeout(() => document.body.classList.remove('pre-intro'), 3000);
  }

  const team = [['Design', '#ff6fae'], ['Code', '#ff9d66'], ['Glass', '#8fb4ff'], ['Motion', '#b48cff'],
    ['Pixel', '#5fe0b8'], ['Sound', '#ffd166'], ['Bugfix', '#ff8080']];
  const chatter = {
    en: ['nice!', 'ship it', 'looks good', 'one pixel left', 'love this', 'wow', 'done!'],
    de: ['schön!', 'fertig!', 'sieht gut aus', '1 px nach links', 'gefällt mir', 'wow', 'passt!'],
  };
  const ease = 'cubic-bezier(.45, 0, .2, 1)';
  let stopBuild = null;

  function buildIntro() {
    stopBuild?.();
    scrollTo(0, 0);
    document.querySelectorAll('.reveal').forEach((n) => n.classList.remove('reveal'));
    document.body.classList.add('building');

    const running = new Set(), extras = new Set(), undo = new Set(), timers = new Set();
    let dead = false;
    const STOP = Symbol('stop');
    const alive = () => { if (dead) throw STOP; };
    const sleep = (ms) => new Promise((resolve) => timers.add(setTimeout(resolve, ms))).then(alive);
    // Some animations are awaited a little later. Mark them handled, so skipping is quiet.
    function anim(node, frames, options) {
      const playing = play(node, frames, options);
      playing.catch(() => {});
      return playing;
    }
    async function play(node, frames, options) {
      alive();
      const a = node.animate(frames, { easing: ease, fill: 'both', ...options });
      running.add(a);
      await a.finished.catch(() => {});
      alive();
      return a;
    }
    const extra = (className, text) => {
      const node = add('div', `build-extra ${className}`, text);
      node.setAttribute('aria-hidden', 'true');
      extras.add(node);
      return node;
    };
    const drop = (node) => { node.remove(); extras.delete(node); };

    // Positions are on the page, not the window, so scrolling keeps everything lined up.
    const box = (node) => {
      const r = node.getBoundingClientRect();
      return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height };
    };
    const place = (node, x, y) => { node.style.left = `${x}px`; node.style.top = `${y}px`; };

    function cursorFor(n) {
      const [name, colour] = team[n];
      const node = extra('cursor');
      node.style.setProperty('--c', colour);
      node.innerHTML = `<svg viewBox="0 0 16 22" width="20" height="27"><path d="M1 1v17l4.500-4 3 7 3.500-1.500-3-6.500h6z"/></svg><span>${name}</span>`;
      const c = { node, colour, x: innerWidth * (n + .5) / team.length, y: scrollY + innerHeight + 40 };
      node.style.translate = `${c.x}px ${c.y}px`;
      return c;
    }
    async function moveTo(c, x, y, duration = 420) {
      x = Math.max(4, Math.min(x, document.documentElement.clientWidth - 30));
      const a = await anim(c.node, [{ translate: `${c.x}px ${c.y}px` }, { translate: `${x}px ${y}px` }], { duration });
      c.x = x;
      c.y = y;
      c.node.style.translate = `${x}px ${y}px`;
      a.cancel();
    }
    async function click(c) {
      sounds.click();
      const ring = extra('ring');
      ring.style.setProperty('--c', c.colour);
      place(ring, c.x, c.y);
      anim(ring, [{ scale: .2, opacity: 1 }, { scale: 1.4, opacity: 0 }], { duration: 380 }).then(() => drop(ring)).catch(() => {});
      await sleep(110);
    }
    // A small speech bubble next to the cursor, for "Ctrl+V" and "oops".
    async function say(c, text, ms = 650, bad = false) {
      const bubble = extra(`say${bad ? ' bad' : ''}`, text);
      place(bubble, Math.min(c.x + 26, document.documentElement.clientWidth - 190), c.y - 34);
      await anim(bubble, [{ opacity: 0, scale: .7 }, { opacity: 1, scale: 1 }], { duration: 180 });
      await sleep(ms);
      drop(bubble);
    }
    const show = (node) => node.classList.remove('waiting');
    // Text only appears under a cursor: keep its tip at the end of what is written.
    function tip(c, node) {
      const range = document.createRange();
      range.selectNodeContents(node);
      const rects = range.getClientRects();
      const r = rects.length ? rects[rects.length - 1] : node.getBoundingClientRect();
      c.x = Math.max(4, Math.min(r.right + scrollX, document.documentElement.clientWidth - 30));
      c.y = r.top + scrollY + r.height * .6;
      c.node.style.translate = `${c.x}px ${c.y}px`;
    }

    /* ---------- the ways a part can be made ---------- */

    // Drag it in from the side.
    async function drag(c, node, fromX, fromY) {
      const b = box(node);
      const x = b.x + b.w / 2, y = b.y + Math.min(b.h / 2, 100);
      const dx = fromX ?? (Math.random() - .5) * 240, dy = fromY ?? 70 + Math.random() * 90;
      await moveTo(c, x + dx, y + dy);
      await click(c);
      show(node);
      const part = anim(node, [
        { translate: `${dx}px ${dy}px`, scale: .7, rotate: `${(Math.random() - .5) * 16}deg`, opacity: 0 },
        { translate: `${dx}px ${dy}px`, scale: 1.06, opacity: 1, offset: .2 },
        { translate: '0px 0px', scale: 1, rotate: '0deg', opacity: 1 },
      ], { duration: 620 });
      await sleep(124);
      await moveTo(c, x, y, 496);
      (await part).cancel();
    }

    // Draw its outline like in a design tool, then fill it.
    async function draw(c, node) {
      const b = box(node);
      await moveTo(c, b.x, b.y);
      await click(c);
      const frame = extra('frame');
      frame.style.setProperty('--c', c.colour);
      frame.style.borderRadius = getComputedStyle(node).borderRadius;
      place(frame, b.x, b.y);
      const tag = make('span', '', '0 × 0');
      frame.append(tag);
      const grow = anim(frame, [{ width: '0px', height: '0px' }, { width: `${b.w}px`, height: `${b.h}px` }], { duration: 750 });
      const size = setInterval(() => { tag.textContent = `${Math.round(frame.offsetWidth)} × ${Math.round(frame.offsetHeight)}`; }, 60);
      timers.add(size);
      await moveTo(c, b.x + b.w, b.y + b.h, 750);
      await grow;
      clearInterval(size);
      tag.textContent = `${Math.round(b.w)} × ${Math.round(b.h)}`;
      await click(c);
      show(node);
      (await anim(node, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 })).cancel();
      drop(frame);
    }

    // Type the text letter by letter. With a typo, it goes back and fixes it.
    async function type(c, node, typo) {
      if (node.children.length) return drag(c, node);
      const text = node.textContent;
      const done = make('span', '', ''), caret = make('span', 'caret'), rest = make('span', 'unseen', text);
      const restore = () => { node.textContent = text; };
      undo.add(restore);
      const b = box(node);
      await moveTo(c, b.x, b.y + 8);
      await click(c);
      node.replaceChildren(done, caret, rest);
      show(node);
      const speed = Math.max(16, Math.min(70, 1300 / text.length));
      const at = typo ? text.indexOf(typo[0]) : -1;
      const write = async (value, hidden) => {
        done.textContent = value;
        rest.textContent = hidden;
        tip(c, value ? done : caret);
        sounds.key();
        await sleep(speed + Math.random() * speed * .6);
      };
      for (let i = 1; i <= text.length; i++) {
        await write(text.slice(0, i), text.slice(i));
        if (at >= 0 && i === at) {
          const wrong = typo[1];
          for (let k = 1; k <= wrong.length; k++) await write(text.slice(0, at) + wrong.slice(0, k), text.slice(at + k));
          sounds.wrong();
          await say(c, 'typo!', 450, true);
          for (let k = wrong.length - 1; k >= 0; k--) await write(text.slice(0, at) + wrong.slice(0, k), text.slice(at + k));
        }
      }
      restore();
      undo.delete(restore);
    }

    // Write the picture as code first, then "run" it.
    async function code(c, node) {
      const b = box(node);
      await moveTo(c, b.x + b.w, b.y + b.h / 2);
      const chip = extra('chip');
      place(chip, Math.max(8, Math.min(b.x + b.w / 2 - 110, document.documentElement.clientWidth - 232)), b.y + b.h / 2 - 20);
      const line = '<img src="logo.jpg">';
      for (let i = 1; i <= line.length; i++) {
        chip.textContent = line.slice(0, i);
        tip(c, chip);
        sounds.key();
        await sleep(45);
      }
      await sleep(280);
      await say(c, 'Ctrl + Enter', 420);
      drop(chip);
      show(node);
      sounds.open();
      (await anim(node, [{ scale: .2, rotate: '-200deg', opacity: 0 }, { scale: 1.15, rotate: '10deg', opacity: 1 }, { scale: 1, rotate: '0deg' }], { duration: 700 })).cancel();
    }

    // "Search the internet" for a picture and drag the chosen one in.
    async function search(c, node) {
      const b = box(node);
      const pictures = [...document.querySelectorAll('.thumb:not(.blank) img')].slice(0, 2).map((i) => i.src);
      const right = node.querySelector('img')?.src;
      if (!right) return drag(c, node);
      const name = node.closest('.card')?.querySelector('h2, strong')?.textContent || 'app';
      const panel = extra('finder');
      const width = Math.min(300, document.documentElement.clientWidth - 16);
      panel.style.width = `${width}px`;
      const px = Math.max(8, Math.min(b.x + b.w / 2 - width / 2, document.documentElement.clientWidth - width - 8));
      place(panel, px, b.y + 12);
      const field = make('p', 'query'), results = make('div', 'results');
      panel.append(field, results);
      await anim(panel, [{ opacity: 0, translate: '0 16px' }, { opacity: 1, translate: '0 0' }], { duration: 300 });
      await moveTo(c, px + 30, b.y + 36);
      await click(c);
      const query = `${name.toLowerCase()} screenshot`;
      for (let i = 1; i <= query.length; i++) {
        field.textContent = query.slice(0, i);
        tip(c, field);
        sounds.key();
        await sleep(38);
      }
      field.textContent = `${query}  ·  searching`;
      await sleep(450);
      field.textContent = query;
      const tiles = [pictures[0], right, pictures[1]].filter(Boolean).map((src) => {
        const image = make('img');
        image.src = src;
        image.alt = '';
        results.append(image);
        return image;
      });
      await sleep(350);
      const pick = tiles.find((tile) => tile.src === right);
      const p = box(pick);
      await moveTo(c, p.x + p.w / 2, p.y + p.h / 2);
      await click(c);
      pick.classList.add('picked');
      await sleep(250);
      drop(panel);
      await fly(c, right, p, box(node));
      show(node);
    }

    // A copy of a picture travels with the cursor and grows into its place.
    async function fly(c, src, from, to) {
      const ghost = extra('ghost');
      ghost.style.backgroundImage = `url("${src}")`;
      place(ghost, to.x, to.y);
      ghost.style.width = `${to.w}px`;
      ghost.style.height = `${to.h}px`;
      const start = `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${from.w / to.w}, ${from.h / to.h})`;
      const travel = anim(ghost, [{ transform: start }, { transform: 'none' }], { duration: 700 });
      await moveTo(c, to.x + to.w / 2, to.y + to.h / 2, 700);
      await travel;
      drop(ghost);
    }

    // Paste the wrong picture, notice it, undo, paste the right one.
    async function mistake(c, node) {
      const right = node.querySelector('img')?.src;
      const wrong = [...document.querySelectorAll('.thumb:not(.blank) img')].map((i) => i.src).reverse().find((src) => src !== right);
      if (!right || !wrong) return drag(c, node);
      const b = box(node);
      const corner = { x: b.x + b.w * .7, y: b.y + b.h + 30, w: b.w * .3, h: b.h * .3 };
      await moveTo(c, corner.x, corner.y);
      await say(c, 'Ctrl + V', 350);
      await fly(c, wrong, corner, b);
      const oops = extra('ghost wrong');
      oops.style.backgroundImage = `url("${wrong}")`;
      place(oops, b.x, b.y);
      oops.style.width = `${b.w}px`;
      oops.style.height = `${b.h}px`;
      sounds.wrong();
      anim(oops, [{ translate: '0' }, { translate: '-9px' }, { translate: '9px' }, { translate: '-5px' }, { translate: '0' }], { duration: 350 }).catch(() => {});
      await say(c, 'Oops, wrong app', 800, true);
      await say(c, 'Ctrl + Z', 380);
      await anim(oops, [{ opacity: 1, scale: 1 }, { opacity: 0, scale: .6, rotate: '8deg' }], { duration: 320 });
      drop(oops);
      await say(c, 'Ctrl + V', 300);
      await fly(c, right, corner, b);
      show(node);
    }

    // Copy the card next to it, paste it here.
    async function paste(c, node, source) {
      const b = box(node), s = box(source);
      await moveTo(c, s.x + s.w / 2, s.y + s.h / 2);
      await click(c);
      await say(c, 'Ctrl + C', 420);
      const copy = extra('frame filled');
      copy.style.setProperty('--c', c.colour);
      copy.style.borderRadius = getComputedStyle(node).borderRadius;
      copy.style.width = `${b.w}px`;
      copy.style.height = `${b.h}px`;
      place(copy, b.x, b.y);
      const travel = anim(copy, [{ translate: `${s.x - b.x}px ${s.y - b.y}px`, opacity: .4 }, { translate: '0px 0px', opacity: 1 }], { duration: 650 });
      await moveTo(c, b.x + b.w / 2, b.y + b.h / 2, 650);
      await travel;
      await say(c, 'Ctrl + V', 320);
      show(node);
      (await anim(node, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 })).cancel();
      drop(copy);
    }

    /* ---------- the list of parts ---------- */
    const jobs = [], byNode = new Map();
    function job(selector, run) {
      document.querySelectorAll(selector).forEach((node, i) => {
        if (byNode.has(node) || !node.getBoundingClientRect().width) return;
        const item = { node, run: (c) => run(c, node, i), taken: false, done: false };
        jobs.push(item);
        byNode.set(node, item);
      });
    }
    job('.langbar', (c, n) => drag(c, n, 0, 60));
    job('.portrait', code);
    job('#name', (c, n) => drag(c, n, -160, 40));
    job('#handle', (c, n) => type(c, n));
    job('#bio', (c, n) => type(c, n, ['game', 'gmae']));
    job('#stats', (c, n) => type(c, n));
    job('#tags li', (c, n) => drag(c, n));
    job('header .buttons .button', (c, n) => drag(c, n));
    job('#content .featured', draw);
    job('.featured .now', (c, n) => type(c, n));
    job('.featured .top > *', (c, n) => (n.matches('h2') ? type(c, n) : drag(c, n)));
    job('.featured .slides', search);
    job('.featured > p:not(.now)', (c, n) => type(c, n));
    job('.featured .actions > *', (c, n) => drag(c, n));
    job('#content section > h2', (c, n) => type(c, n));
    const cards = [...document.querySelectorAll('#content li .card')];
    job('#content .card', (c, n) => (n === cards[1] && byNode.get(cards[0])?.done ? paste(c, n, cards[0]) : draw(c, n)));
    job('#content .thumb', (c, n, i) => (i === 0 ? mistake(c, n) : i === 3 ? search(c, n) : drag(c, n)));
    job('#content .label > .logo, #content .label > span:not(.logo) > .logo', (c, n) => drag(c, n, -90, 40));
    job('#content .label strong', (c, n) => type(c, n));
    job('#content .label small', (c, n) => type(c, n));
    job('.releases a', (c, n) => drag(c, n, 140, 0));
    jobs.forEach((j) => j.node.classList.add('waiting'));
    document.body.classList.remove('pre-intro');

    // A part is free once the frames around it are built.
    const ready = (j) => {
      for (let up = j.node.parentElement; up; up = up.parentElement) {
        const outer = byNode.get(up);
        if (outer && !outer.done) return false;
      }
      return true;
    };
    function next() {
      for (const j of jobs) {
        if (j.taken || !ready(j)) continue;
        const r = j.node.getBoundingClientRect();
        if (r.bottom < 0) { // scrolled past it already
          j.taken = j.done = true;
          show(j.node);
        } else if (r.top < innerHeight - 20) return j;
      }
      return null;
    }

    // After the work the team stays a little: clicks around, nudges things, comments.
    async function hangOut(c, n) {
      const until = performance.now() + 5000 + n * 350;
      const words = chatter[document.documentElement.lang] || chatter.en;
      while (performance.now() < until && !next()) {
        const spots = jobs.filter((x) => {
          if (!x.done) return false;
          const r = x.node.getBoundingClientRect();
          return r.width && r.top > 0 && r.bottom < innerHeight;
        });
        const target = spots[Math.floor(Math.random() * spots.length)];
        if (!target) break;
        const b = box(target.node);
        await moveTo(c, b.x + b.w * (.2 + Math.random() * .6), b.y + b.h * (.3 + Math.random() * .5), 700 + Math.random() * 400);
        const what = Math.random();
        if (what < .35) await say(c, words[Math.floor(Math.random() * words.length)], 900);
        else if (what < .55 && b.w < 260) {
          await click(c);
          const nudge = anim(target.node, [{ translate: '0px 0px' }, { translate: '14px -8px' }, { translate: '0px 0px' }], { duration: 700, fill: 'none' });
          await moveTo(c, c.x + 14, c.y - 8, 350);
          await moveTo(c, c.x - 14, c.y + 8, 350);
          await nudge;
        } else await click(c);
        await sleep(200 + Math.random() * 500);
      }
    }

    // The name and the logo are broken while the page is being built. Bugfix keeps trying.
    const portrait = $('.portrait'), title = $('#name');
    title.dataset.text = title.textContent;
    portrait.style.setProperty('--picture', `url("${$('#avatar').src}")`);
    const broken = [portrait, title];
    broken.forEach((n) => n.classList.add('glitch'));
    const mend = () => broken.forEach((n) => n.classList.remove('glitch', 'calm'));
    const busyBuilding = () => !!next() || jobs.some((j) => j.taken && !j.done);
    async function fixer() {
      const german = document.documentElement.lang === 'de';
      const L = (en, de) => (german ? de : en);
      // Wait until the logo and the name have been built.
      while (broken.some((n) => !byNode.get(n)?.done && byNode.has(n))) await sleep(200);
      const c = cursorFor(team.length - 1);
      const letters = [...title.querySelectorAll('.letter')];
      const middle = (node, dx = 0, dy = 0) => {
        const q = box(node);
        return [q.x + q.w / 2 + dx, q.y + q.h / 2 + dy];
      };
      const go = (node, duration = 450, dx = 0, dy = 0) => moveTo(c, ...middle(node, dx, dy), duration);
      const room = () => Math.max(60, document.documentElement.clientWidth - box(title).x - box(title).w - 30);
      const at = (x, y, turn = 0, size = 1) => ({ translate: `${x}px ${y}px`, rotate: `${turn}deg`, scale: String(size) });
      const home = at(0, 0);
      const grab = async () => { await click(c); sounds.click(); };

      // Each breakage has its own way of being repaired.
      const breakages = [
        // The name flies away, dodges once, and has to be dragged home.
        async () => {
          const far = at(Math.min(room(), 420), -30, 340, .7);
          sounds.wrong();
          let held = await anim(title, [home, far], { duration: 900 });
          await say(c, L('hey, come back!', 'hey, komm zurück!'), 500, true);
          const b = box(title);
          const dodge = at(Math.min(room(), 260), 210, 700, .7);
          await moveTo(c, b.x + b.w / 2 - 20, b.y + b.h / 2, 550);
          const away = anim(title, [far, dodge], { duration: 420 });
          await say(c, L('too slow', 'zu langsam'), 350);
          held.cancel();
          held = await away;
          await go(title, 500);
          await grab();
          const q = box(title), from = [q.x + q.w / 2, q.y + q.h / 2];
          const back = anim(title, [dodge, at(0, 0, 720)], { duration: 900 });
          await moveTo(c, from[0] - 260, from[1] - 210, 900);
          held.cancel();
          (await back).cancel();
          await say(c, L('got you', 'hab dich'), 450);
        },
        // The logo turns upside down; the cursor winds it back.
        async () => {
          sounds.wrong();
          const over = await anim(portrait, [home, at(0, 0, 180)], { duration: 500, easing: 'cubic-bezier(.3, 1.8, .5, 1)' });
          await go(portrait, 450, 56, 0);
          await say(c, L('that is not right', 'das ist falsch herum'), 500);
          await grab();
          const [x, y] = middle(portrait);
          const turning = anim(portrait, [at(0, 0, 180), at(0, 0, 360)], { duration: 1000, easing: 'linear' });
          for (let k = 1; k <= 8; k++) {
            const angle = (k / 8) * Math.PI;
            await moveTo(c, x + 56 * Math.cos(angle), y + 56 * Math.sin(angle), 125);
          }
          over.cancel();
          (await turning).cancel();
        },
        // The letters drop out; they are picked up one by one.
        async () => {
          const spots = letters.map((l) => middle(l));
          sounds.wrong();
          const down = await Promise.all(letters.map((l, i) => {
            const lying = at((i - 2) * 16, 110 + Math.random() * 40, (Math.random() - .5) * 170);
            return anim(l, [home, lying], { duration: 550, delay: i * 70, easing: 'cubic-bezier(.4, 0, .7, 1.6)' })
              .then((a) => ({ a, lying }));
          }));
          await say(c, L('oh no, the letters', 'oh nein, die Buchstaben'), 500, true);
          for (let i = 0; i < letters.length; i++) {
            await go(letters[i], 220);
            sounds.click();
            const lift = anim(letters[i], [down[i].lying, home], { duration: 330 });
            await moveTo(c, ...spots[i], 330);
            down[i].a.cancel();
            (await lift).cancel();
          }
        },
        // The name turns into nonsense and is typed again.
        async () => {
          const real = letters.map((l) => l.textContent);
          const restore = () => letters.forEach((l, i) => { l.textContent = real[i]; });
          undo.add(restore);
          const junk = '#$%&@?!01<>/';
          sounds.wrong();
          for (let k = 0; k < 9; k++) {
            letters.forEach((l) => { l.textContent = junk[Math.floor(Math.random() * junk.length)]; });
            await sleep(70);
          }
          await go(title, 400, -box(title).w / 2, 10);
          await say(c, L('let me type it', 'ich tippe es neu'), 450);
          await grab();
          for (let i = 0; i < letters.length; i++) {
            await go(letters[i], 160, 0, 4);
            letters[i].textContent = real[i];
            sounds.key();
            await sleep(110);
          }
          undo.delete(restore);
        },
        // Squashed flat: pull it back into shape by the corner.
        async () => {
          sounds.wrong();
          const squashed = { scale: '1.9 .35' };
          const flat = await anim(title, [{ scale: '1 1' }, squashed], { duration: 420, easing: 'cubic-bezier(.3, 1.8, .5, 1)' });
          const q = box(title);
          await moveTo(c, q.x + q.w, q.y + q.h, 450);
          await grab();
          const shape = anim(title, [squashed, { scale: '.8 1.35' }, { scale: '1.1 .92' }, { scale: '1 1' }], { duration: 900 });
          await moveTo(c, q.x + q.w * .65, q.y + q.h * 4, 450);
          await moveTo(c, q.x + q.w * .75, q.y + q.h * 2.2, 450);
          flat.cancel();
          (await shape).cancel();
        },
        // The logo rolls off and is rolled back.
        async () => {
          const far = at(Math.min(room(), 340), 0, 720);
          sounds.wrong();
          const gone = await anim(portrait, [home, far], { duration: 1000, easing: 'ease-in' });
          await say(c, L('where are you going?', 'wohin rollst du?'), 450, true);
          await go(portrait, 500, 50, 0);
          await grab();
          const [x, y] = middle(portrait);
          const roll = anim(portrait, [far, home], { duration: 1000 });
          await moveTo(c, x + 50 - Math.min(room(), 340), y, 1000);
          gone.cancel();
          (await roll).cancel();
        },
      ];

      // The name always flies first; the rest come in a new order on every visit.
      const rest = breakages.splice(1).sort(() => Math.random() - .5);
      breakages.push(...rest);
      for (let i = 0; i < 4 || (busyBuilding() && i < breakages.length * 2); i++) {
        await sleep(700); // glitching quietly before the next thing breaks
        broken.forEach((n) => n.classList.add('calm'));
        await breakages[i % breakages.length]();
        broken.forEach((n) => n.classList.remove('calm'));
      }
      await go(title, 450);
      await click(c);
      mend();
      sounds.open();
      broken.forEach((n) => anim(n, [{ scale: 1 }, { scale: 1.08 }, { scale: 1 }], { duration: 420, fill: 'none' }).catch(() => {}));
      await say(c, L('fixed!', 'repariert!'), 900);
      await anim(c.node, [{ opacity: 1 }, { opacity: 0 }], { duration: 400 });
    }

    const skip = add('button', 'button skip', 'Skip animation');
    extras.add(skip);
    // A part with pictures is only built once they are there (on a very slow line: after 6 seconds).
    const loaded = (node) => Promise.race([
      Promise.all([...node.querySelectorAll('img')].map((image) => image.decode().catch(() => {}))),
      sleep(6000),
    ]).then(alive);

    async function worker(n) {
      await sleep(250 + n * 260);
      const c = cursorFor(n);
      let idle = false, stayed = false;
      for (;;) {
        const j = next();
        if (!j) {
          if (!stayed && !jobs.some((x) => x.taken && !x.done)) {
            stayed = true;
            await hangOut(c, n);
            continue;
          }
          if (jobs.every((x) => x.done)) break;
          if (!idle) { idle = true; c.node.style.opacity = '0'; }
          await sleep(200);
          continue;
        }
        if (idle || c.y < scrollY - 40 || c.y > scrollY + innerHeight + 60) {
          idle = false;
          c.node.style.opacity = '';
          c.x = n % 2 ? document.documentElement.clientWidth - 30 : 10;
          c.y = scrollY + innerHeight * (.25 + (n % 5) * .13);
        }
        j.taken = true;
        j.node.classList.add('busy');
        await loaded(j.node);
        await j.run(c);
        show(j.node);
        j.node.classList.remove('busy');
        j.done = true;
      }
      await anim(c.node, [{ opacity: 1 }, { opacity: 0 }], { duration: 400 });
    }

    function stop() {
      if (dead) return;
      dead = true;
      stopBuild = null;
      timers.forEach((t) => { clearTimeout(t); clearInterval(t); });
      running.forEach((a) => a.cancel());
      undo.forEach((restore) => restore());
      extras.forEach((node) => node.remove());
      jobs.forEach((j) => { show(j.node); j.node.classList.remove('busy'); });
      mend();
      removeEventListener('keydown', escape);
      removeEventListener('resize', resized);
    }
    const escape = (e) => { if (e.key === 'Escape') stop(); };
    const width = innerWidth;
    const resized = () => { if (innerWidth !== width) stop(); };
    skip.addEventListener('click', stop);
    addEventListener('keydown', escape);
    addEventListener('resize', resized);
    stopBuild = stop;

    // Hide the skip button while the cursors have nothing to do on screen.
    timers.add(setInterval(() => { skip.hidden = !next() && !jobs.some((j) => j.taken && !j.done); }, 300));
    // Fewer cursors on small screens, so they do not cover everything.
    // The last one of the team does not build: it is busy with the glitch.
    Promise.all([...team.slice(0, innerWidth < 600 ? 4 : team.length - 1).map((_, n) => worker(n)), fixer()]).then(stop).catch((error) => {
      if (error === STOP) return;
      console.error(error);
      stop(); // never leave the page half built
    });
  }

  document.addEventListener('built', () => { if (wanted()) buildIntro(); else document.body.classList.remove('pre-intro'); }, { once: true });
  document.addEventListener('replay', () => { if (!still.matches) buildIntro(); });
  // The page is about to be redrawn (language change): finish the show first.
  document.addEventListener('redraw', () => stopBuild?.());

  // A card that is still being built cannot be opened, also not with the keyboard.
  document.addEventListener('click', (e) => {
    const target = e.target.closest('.card, a, button');
    if (target && !target.classList.contains('skip') && (target.closest('.waiting, .busy') || target.querySelector('.waiting, .busy'))) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);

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
    stopBuild?.();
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
})();
