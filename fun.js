// Two games: the slingshot at the bottom of the page, and cursors that visit the hidden code.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  if (!document.body.animate) return;
  const german = () => document.documentElement.lang === 'de';
  const make = (className, text = '') => {
    const node = Object.assign(document.createElement('div'), { className, textContent: text });
    node.setAttribute('aria-hidden', 'true');
    document.body.append(node);
    return node;
  };
  const busy = () => document.body.classList.contains('falling') || !!document.querySelector('dialog[open]');

  /* ---------- slingshot: pull past the bottom, then let go ---------- */
  const main = document.querySelector('main');
  let raw = 0, part = 0, band = null, releaseTimer = 0, launching = false, lastLaunch = -10000, touchY = null;
  const atBottom = () => scrollY + innerHeight >= document.documentElement.scrollHeight - 3 && scrollY > 200;
  const ready = () => !still.matches && !launching && !busy() && performance.now() - lastLaunch > 3000;
  const ARMED = .82;
  // A fast scroll that only just arrived at the bottom is not a pull yet.
  let arrived = 0, lastWheel = 0;
  addEventListener('scroll', () => { if (!atBottom()) arrived = 0; else arrived ||= performance.now(); }, { passive: true });

  // The further you pull, the less it gives: it gets harder and harder.
  function stretch(amount) {
    raw = Math.max(0, amount);
    part = 1 - Math.exp(-raw / 650);
    if (!band) {
      band = make('sling');
      band.innerHTML = '<svg preserveAspectRatio="none" viewBox="0 0 100 100"><path/></svg><span></span>';
    }
    const armed = part >= ARMED;
    band.classList.toggle('armed', armed);
    band.lastChild.textContent = armed ? (german() ? 'Loslassen!' : 'Let go!') : (german() ? 'Fester ziehen …' : 'Pull harder …');
    band.querySelector('path').setAttribute('d', `M0 100 Q50 ${100 - part * 185} 100 100`);
    main.style.translate = `0 ${-part * 170}px`;
  }

  function relax() {
    if (!raw) return;
    raw = part = 0;
    band?.remove();
    band = null;
    main.animate([{ translate: main.style.translate || '0 0' }, { translate: '0 22px' }, { translate: '0 -8px' }, { translate: '0 0' }], { duration: 550, easing: 'ease-out' });
    main.style.translate = '';
  }

  function letGo() {
    clearTimeout(releaseTimer);
    if (part >= ARMED && ready()) launch();
    else relax();
  }

  addEventListener('wheel', (e) => {
    if (!ready() || e.ctrlKey) return;
    if (e.deltaY < 0 || !atBottom()) return relax();
    const now = performance.now(), rolling = now - lastWheel < 180;
    lastWheel = now;
    if (!raw && (rolling || now - arrived < 250)) return;
    stretch(raw + Math.min(e.deltaY, 120));
    // Letting go of a mouse wheel or touchpad means: no more scrolling for a moment.
    clearTimeout(releaseTimer);
    releaseTimer = setTimeout(letGo, 350);
  }, { passive: true });
  addEventListener('touchstart', (e) => { touchY = ready() && atBottom() ? e.touches[0].clientY : null; }, { passive: true });
  addEventListener('touchmove', (e) => {
    if (touchY !== null) stretch((touchY - e.touches[0].clientY) * 6);
  }, { passive: true });
  const release = () => {
    if (touchY === null) return;
    touchY = null;
    letGo();
  };
  addEventListener('touchend', release, { passive: true });
  addEventListener('touchcancel', release, { passive: true });

  const arrow = '<svg viewBox="0 0 16 22" width="20" height="27"><path d="M1 1v17l4.500-4 3 7 3.500-1.500-3-6.500h6z"/></svg>';
  function cursorAt(name, colour) {
    const node = make('build-extra cursor');
    node.style.setProperty('--c', colour);
    node.innerHTML = `${arrow}<span>${name}</span>`;
    return node;
  }
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const ease = 'cubic-bezier(.45, 0, .2, 1)';
  let endRescue = null;

  const PIECES = '.portrait, h1, #bio, #stats, #tags li, header .button, #content h2, #content .card';

  // Scroll up slowly with a soft start and end.
  function glideTop(duration) {
    const from = scrollY, started = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - started) / duration);
      scrollTo(0, from * (t < .5 ? 1 - 4 * t ** 3 : 4 * (1 - t) ** 3));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    setTimeout(() => scrollTo(0, 0), duration + 400); // frames stop in a hidden tab
  }

  // While it flies and falls, scrolling would drag the page away under it.
  const hold = (e) => { if (launching && !e.ctrlKey) e.preventDefault(); };
  addEventListener('wheel', hold, { passive: false });
  addEventListener('touchmove', hold, { passive: false });
  addEventListener('keydown', (e) => { if (launching && /^(Arrow|Page|Home|End| )/.test(e.key)) e.preventDefault(); });

  // Every part of the page becomes a piece with its own speed and spin.
  function cutLoose(lift) {
    const small = innerWidth < 600;
    const found = [...document.querySelectorAll(PIECES)]
      .filter((node) => !node.parentElement.closest('.card') && node.getBoundingClientRect().width);
    found.forEach((node) => { node.classList.remove('reveal'); node.style.transition = 'none'; });
    return found.map((node) => {
      const parent = node.parentElement, r = node.getBoundingClientRect(), from = parent.getBoundingClientRect();
      // Text elements are as wide as their column; use the words themselves, or others rest on thin air.
      let seenBox = r;
      if (node.matches('h1, h2, #bio, #stats')) {
        const range = document.createRange();
        range.selectNodeContents(node);
        const words = range.getBoundingClientRect();
        if (words.width) seenBox = words;
      }
      node.style.transformOrigin = `${seenBox.left - r.left + seenBox.width / 2}px ${seenBox.top - r.top + seenBox.height / 2}px`;
      const dx = seenBox.left - from.left + seenBox.width / 2, dy = seenBox.top - from.top + seenBox.height / 2;
      // Where the piece belongs right now, in the window.
      const home = () => { const q = parent.getBoundingClientRect(); return { x: q.left + dx, y: q.top + dy }; };
      const start = home();
      // Big pieces shrink while they fly, so they all fit into one pile.
      const size = Math.min(1, (small ? 130 : 210) / seenBox.width, (small ? 90 : 140) / seenBox.height);
      return { node, r: seenBox, home, size, scale: 1, x: start.x, y: Math.max(-500, start.y - lift), vx: 0, vy: 0, a: 0, va: 0 };
    });
  }

  const GRAVITY = 2200;
  function fling(p) {
    const peak = -(40 + Math.random() * 260); // above the top of the window
    p.vy = p.y > peak ? -Math.sqrt(2 * GRAVITY * (p.y - peak)) : -Math.random() * 250;
    p.vx = (Math.random() - .5) * 520;
    p.va = (Math.random() - .5) * 420;
  }

  // One small step of gravity, bouncing off the floor, the walls and each other.
  function step(pieces, dt, t) {
    const floor = innerHeight, wall = document.documentElement.clientWidth;
    for (const p of pieces) {
      p.scale = 1 + (p.size - 1) * Math.min(1, t / .6);
      // A piece that lies on something tips over until it is flat, so it never stands on one corner.
      if (p.rest) {
        p.a += (Math.round(p.a / 180) * 180 - p.a) * .07;
        p.va *= .88;
        p.rest = false;
      }
      const cos = Math.abs(Math.cos(p.a * Math.PI / 180)), sin = Math.abs(Math.sin(p.a * Math.PI / 180));
      p.w = (p.r.width * cos + p.r.height * sin) * p.scale / 2;
      p.h = (p.r.width * sin + p.r.height * cos) * p.scale / 2;
      p.vy += GRAVITY * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.a += p.va * dt;
      if (p.x < p.w) { p.x = p.w; p.vx = Math.abs(p.vx) * .65; }
      if (p.x > wall - p.w) { p.x = wall - p.w; p.vx = -Math.abs(p.vx) * .65; }
      if (p.y > floor - p.h) {
        p.y = floor - p.h;
        p.rest = true;
        if (p.vy > 350) window.sounds?.play('drop', p.vy / 80);
        p.vy = p.vy > 140 ? -p.vy * .48 : 0;
        p.vx *= .9;
        p.va = p.va * .55 - p.a * 2;
      }
    }
    if (t < 1) return; // let them fly apart before they start to collide
    for (let i = 0; i < pieces.length; i++) {
      for (let j = i + 1; j < pieces.length; j++) bump(pieces[i], pieces[j]);
    }
    for (const p of pieces) {
      p.vx = Math.max(-900, Math.min(900, p.vx));
      p.vy = Math.max(-2200, Math.min(2200, p.vy));
      if (p.y > floor - p.h) p.y = floor - p.h;
    }
  }

  // Two pieces touch: push them apart and share the speed by their size, never adding energy.
  function bump(p, q) {
    const ox = p.w + q.w - Math.abs(p.x - q.x), oy = p.h + q.h - Math.abs(p.y - q.y);
    if (ox <= 0 || oy <= 0) return;
    const axis = ox < oy ? 'x' : 'y';
    const [a, b] = p[axis] < q[axis] ? [p, q] : [q, p]; // a is left of, or above, b
    const grounded = axis === 'y' && b.y >= innerHeight - b.h - 2; // the floor holds the lower one
    const ia = 1 / (a.w * a.h), ib = grounded ? 0 : 1 / (b.w * b.h);
    const push = (axis === 'x' ? ox : oy) * .35 / (ia + ib);
    a[axis] -= push * ia;
    b[axis] += push * ib;
    const v = axis === 'x' ? 'vx' : 'vy';
    const closing = a[v] - b[v];
    if (closing <= 0) return; // already moving apart
    const impulse = (closing > 220 ? 1.3 : 1) * closing / (ia + ib); // a little bounce on hard hits
    a[v] -= impulse * ia;
    b[v] += impulse * ib;
    if (axis === 'y') {
      a.rest = true;
      a.vx *= .97;
      a.va *= .92;
    }
  }

  function paint(p) {
    const h = p.home();
    p.node.style.translate = `${p.x - h.x}px ${p.y - h.y}px`;
    p.node.style.rotate = `${p.a}deg`;
    p.node.style.scale = p.scale;
  }

  // Let go: everything is shot into the air and falls while the page slowly goes back up.
  async function launch() {
    launching = true;
    document.dispatchEvent(new Event('redraw')); // finish the start animation if it still runs
    band?.remove();
    band = null;
    const lift = part * 170; // how far the page is stretched right now
    raw = part = 0;
    window.sounds?.play('open');
    main.style.translate = '';
    document.body.classList.add('rescuing');
    await rescue(lift);
    document.body.classList.remove('rescuing');
    lastLaunch = performance.now();
    launching = false;
  }

  async function rescue(lift) {
    const running = [], cursors = [];
    let dead = false;
    const anim = (node, frames, options) => {
      const a = node.animate(frames, { easing: ease, fill: 'forwards', ...options });
      running.push(a);
      return a.finished.catch(() => {}).then(() => a);
    };
    const pieces = cutLoose(lift);
    const settle = (p) => { p.node.style.translate = p.node.style.rotate = p.node.style.scale = p.node.style.transition = p.node.style.transformOrigin = ''; };
    const stop = () => {
      dead = true;
      endRescue = null;
      running.forEach((a) => a.cancel());
      pieces.forEach(settle);
      cursors.forEach((c) => c.remove());
      removeEventListener('resize', resized);
    };
    const width = innerWidth;
    const resized = () => { if (innerWidth !== width) stop(); };
    addEventListener('resize', resized);
    endRescue = stop;

    pieces.forEach(fling);
    pieces.forEach(paint);
    glideTop(2200);
    // Gravity stays on until a cursor takes a piece. Lift one, and whatever lay on it drops.
    let last = performance.now(), t = 0;
    const advance = (steps) => {
      const free = pieces.filter((p) => !p.held);
      while (steps-- > 0) step(free, 1 / 120, t += 1 / 120);
      free.forEach(paint);
      return free.length;
    };
    const frame = (now) => {
      if (dead) return;
      // Fixed small steps, so the physics is the same on fast and slow screens.
      const steps = Math.min(12, Math.round((now - last) / (1000 / 120)));
      last = now;
      if (advance(steps)) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    await wait(4200);
    if (dead) return;
    if (t < 3) advance(Math.round((5 - t) * 120)); // frames stopped in a hidden tab: finish the fall at once
    scrollTo(0, 0);

    // The cursors carry everything home, top of the page first.
    const queue = [...pieces].sort((p, q) => p.home().y - q.home().y);
    const seen = queue.filter((p) => p.home().y < innerHeight);
    let slip = seen[Math.floor(Math.random() * seen.length)]; // one gets dropped once
    const team = [['Design', '#ff6fae'], ['Code', '#ff9d66'], ['Glass', '#8fb4ff'], ['Motion', '#b48cff'], ['Pixel', '#5fe0b8'], ['Sound', '#ffd166'], ['Bugfix', '#ff8080']];
    async function worker([name, colour], n) {
      await wait(n * 130);
      if (dead) return;
      const node = cursorAt(name, colour);
      cursors.push(node);
      const max = document.documentElement.clientWidth - 30;
      let at = `${n % 2 ? max : 0}px ${innerHeight * .4}px`;
      node.style.translate = at;
      const fly = async (x, y, duration) => {
        const next = `${Math.max(4, Math.min(x, max))}px ${Math.min(y, innerHeight - 30)}px`;
        await anim(node, [{ translate: at }, { translate: next }], { duration });
        at = next;
      };
      for (let p; !dead && (p = queue.shift());) {
        await fly(p.x, p.y, 420);
        if (dead) return;
        p.held = true;
        window.sounds?.play('click');
        const lying = { translate: p.node.style.translate, rotate: p.node.style.rotate, scale: p.node.style.scale };
        const up = { translate: '0px 0px', rotate: '0deg', scale: '1' };
        const home = p.home();
        if (p === slip) {
          slip = null;
          const half = { translate: `${(p.x - home.x) / 2}px ${(p.y - home.y) / 2}px`, rotate: '-8deg', scale: String((p.scale + 1) / 2) };
          const [lifted] = await Promise.all([anim(p.node, [lying, half], { duration: 500 }), fly((p.x + home.x) / 2, (p.y + home.y) / 2, 500)]);
          if (dead) return;
          window.sounds?.play('wrong');
          const bubble = make('build-extra say bad', german() ? 'Hoppla!' : 'Oops!');
          cursors.push(bubble);
          Object.assign(bubble.style, { left: `${Math.min((p.x + home.x) / 2 + 30, max - 80)}px`, top: `${(p.y + home.y) / 2 - 30}px` });
          const back = await anim(p.node, [half, lying], { duration: 480, easing: 'cubic-bezier(.5, 0, .9, .6)' });
          await fly(p.x, p.y, 380);
          lifted.cancel();
          bubble.remove();
          if (dead) return;
          p.undo = back;
        }
        const [carried] = await Promise.all([anim(p.node, [lying, up], { duration: 750 }), fly(home.x, home.y, 750)]);
        if (dead) return;
        settle(p);
        p.undo?.cancel();
        carried.cancel();
      }
      await anim(node, [{ opacity: 1 }, { opacity: 0 }], { duration: 350 });
      node.remove();
    }
    await Promise.all(team.slice(0, innerWidth < 600 ? 5 : team.length).map(worker));
    if (!dead) stop();
  }
  document.addEventListener('redraw', () => endRescue?.());

  /* ---------- hover the hidden code and a cursor comes to check it ---------- */
  const remarks = {
    en: ['found a bug?', 'who wrote this?', 'ship it', 'TODO: coffee', 'works on my PC', 'nice line', 'do not touch'],
    de: ['ein Bug?', 'wer war das?', 'ab damit', 'TODO: Kaffee', 'bei mir geht es', 'schöne Zeile', 'nicht anfassen'],
  };
  const team = [['Bugfix', '#ff8080'], ['Code', '#ff9d66'], ['Pixel', '#5fe0b8']];
  let visits = 0, visiting = 0, lastVisit = 0;

  async function visit(line) {
    visiting++;
    const [name, colour] = team[visits++ % team.length];
    let box = line();
    const x = box.x + scrollX, y = box.y + scrollY;
    const cursor = cursorAt(name, colour);
    const select = make('build-extra codemark');
    const list = remarks[german() ? 'de' : 'en'];
    const bubble = make('build-extra say', list[Math.floor(Math.random() * list.length)]);
    const nodes = [cursor, select, bubble];
    nodes.forEach((n) => n.classList.add('low'));
    select.style.setProperty('--c', colour);
    Object.assign(select.style, { left: `${x - 4}px`, top: `${y}px`, height: `${box.h}px` });
    Object.assign(bubble.style, { left: `${x}px`, top: `${y + box.h + 30}px`, opacity: 0 });
    const move = (from, to, duration) => cursor.animate([{ translate: from }, { translate: to }], { duration, easing: ease, fill: 'forwards' }).finished.catch(() => {});
    cursor.animate([{ opacity: 0 }, { opacity: 1 }], 250);
    await move(`${x - 30}px ${y + 50}px`, `${x}px ${y + box.h / 2}px`, 450);
    select.animate([{ width: '0px' }, { width: `${box.w + 8}px` }], { duration: 500, fill: 'forwards' });
    await move(`${x}px ${y + box.h / 2}px`, `${x + box.w}px ${y + box.h - 4}px`, 500);
    window.sounds?.play('click');
    bubble.style.opacity = 1;
    await wait(1300);
    await Promise.all(nodes.map((n) => n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).finished.catch(() => {})));
    nodes.forEach((n) => n.remove());
    visiting--;
  }

  function look(x, y) {
    if (still.matches || busy() || launching || visiting >= 2 || performance.now() - lastVisit < 2200) return;
    const line = window.codeAt?.(x, y);
    if (!line) return;
    lastVisit = performance.now();
    visit(line);
  }
  addEventListener('pointermove', (e) => look(e.clientX, e.clientY), { passive: true });
  addEventListener('pointerdown', (e) => look(e.clientX, e.clientY), { passive: true });
})();
