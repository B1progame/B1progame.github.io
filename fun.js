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

  const loose = () => [...document.querySelectorAll('.portrait, h1, #bio, #stats, header .button, #content h2, #content .card')]
    .filter((node) => !node.parentElement.closest('.card'))
    .map((node) => ({ node, r: node.getBoundingClientRect() }))
    .filter(({ r }) => r.width && r.bottom > 0 && r.top < innerHeight);

  // Let go: everything flies up, the page shoots to the top, it all falls down, the cursors tidy up.
  async function launch() {
    launching = true;
    document.dispatchEvent(new Event('redraw')); // finish the start animation if it still runs
    const thrown = loose().map(({ node, r }) => {
      node.classList.remove('reveal');
      return node.animate([{ translate: '0 0' }, { translate: `${(Math.random() - .5) * 160}px ${-r.bottom - 80}px`, rotate: `${(Math.random() - .5) * 60}deg` }],
        { duration: 300 + Math.random() * 150, easing: 'cubic-bezier(.3, 0, .8, .5)', fill: 'forwards' });
    });
    band?.remove();
    band = null;
    raw = part = 0;
    window.sounds?.play('open');
    main.style.translate = '';
    await wait(420);
    scrollTo(0, 0);
    thrown.forEach((a) => a.cancel());
    await rescue();
    lastLaunch = performance.now();
    launching = false;
  }

  async function rescue() {
    const running = [], cursors = [];
    let dead = false;
    const anim = (node, frames, options) => {
      const a = node.animate(frames, { easing: ease, fill: 'forwards', ...options });
      running.push(a);
      return a.finished.catch(() => {});
    };
    const parts = loose().map(({ node, r }) => {
      node.classList.remove('reveal');
      // Each part lands at the bottom of the screen, still peeking out.
      const dx = (Math.random() - .5) * 50;
      const dy = Math.max(0, innerHeight - r.top - Math.min(r.height, 40 + Math.random() * 60));
      const turn = (Math.random() - .5) * (r.width > 300 ? 10 : 40);
      return { node, r, dx, dy, down: { translate: `${dx}px ${dy}px`, rotate: `${turn}deg` }, up: { translate: '0px 0px', rotate: '0deg' } };
    });
    const stop = () => {
      dead = true;
      endRescue = null;
      running.forEach((a) => a.cancel());
      cursors.forEach((c) => c.remove());
      removeEventListener('resize', resized);
    };
    const width = innerWidth;
    const resized = () => { if (innerWidth !== width) stop(); };
    addEventListener('resize', resized);
    endRescue = stop;

    // Flying in from below, over the top of the arc, down to the floor, one bounce.
    await Promise.all(parts.map((p) => {
      const top = -p.r.top * (.3 + Math.random() * .6);
      return anim(p.node, [
        { translate: `0px ${innerHeight - p.r.top + 60}px`, rotate: '0deg', easing: 'cubic-bezier(.2, .7, .5, 1)' },
        { translate: `${p.dx / 2}px ${top}px`, rotate: `${(Math.random() - .5) * 50}deg`, offset: .42, easing: 'cubic-bezier(.5, 0, .9, .6)' },
        { ...p.down, offset: .82, easing: 'ease-out' },
        { translate: `${p.dx}px ${p.dy - 24}px`, rotate: p.down.rotate, offset: .91, easing: 'ease-in' },
        p.down,
      ], { duration: 1500 + Math.random() * 350 });
    }));
    if (dead) return;
    window.sounds?.play('drop', 14);
    await wait(500);

    const queue = [...parts];
    let slip = parts[Math.floor(Math.random() * parts.length)]; // one gets dropped once
    const team = [['Design', '#ff6fae'], ['Code', '#ff9d66'], ['Glass', '#8fb4ff'], ['Motion', '#b48cff'], ['Pixel', '#5fe0b8'], ['Sound', '#ffd166'], ['Bugfix', '#ff8080']];
    async function worker([name, colour], n) {
      await wait(n * 130);
      if (dead) return;
      const node = cursorAt(name, colour);
      cursors.push(node);
      const max = document.documentElement.clientWidth - 30;
      let at = `${n % 2 ? max : 0}px ${scrollY + innerHeight * .4}px`;
      node.style.translate = at;
      const fly = async (x, y, duration) => {
        const next = `${Math.max(4, Math.min(x, max))}px ${y}px`;
        await anim(node, [{ translate: at }, { translate: next }], { duration });
        at = next;
      };
      for (let p; !dead && (p = queue.shift());) {
        const x = p.r.left + scrollX + p.r.width / 2, y = p.r.top + scrollY + Math.min(p.r.height / 2, 60);
        await fly(x + p.dx, y + p.dy, 500);
        if (dead) return;
        window.sounds?.play('click');
        if (p === slip) {
          slip = null;
          const half = { translate: `${p.dx / 2}px ${p.dy * .45}px`, rotate: '-6deg' };
          await Promise.all([anim(p.node, [p.down, half], { duration: 450 }), fly(x + p.dx / 2, y + p.dy * .45, 450)]);
          if (dead) return;
          window.sounds?.play('wrong');
          const bubble = make('build-extra say bad', german() ? 'Hoppla!' : 'Oops!');
          cursors.push(bubble);
          Object.assign(bubble.style, { left: `${Math.min(x + 30, max - 80)}px`, top: `${y + p.dy * .45 - 30}px` });
          await anim(p.node, [half, p.down], { duration: 420, easing: 'cubic-bezier(.5, 0, .9, .6)' });
          await fly(x + p.dx, y + p.dy, 400);
          bubble.remove();
          if (dead) return;
        }
        await Promise.all([anim(p.node, [p.down, p.up], { duration: 800 }), fly(x, y, 800)]);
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
