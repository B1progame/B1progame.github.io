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

  /* ---------- slingshot: keep scrolling at the bottom ---------- */
  const main = document.querySelector('main');
  let pull = 0, need = 1100, meter = null, relaxTimer = 0, launching = false, lastLaunch = -10000, touchY = null;
  const atBottom = () => scrollY + innerHeight >= document.documentElement.scrollHeight - 3 && scrollY > 200;
  const ready = () => !still.matches && !launching && !busy() && performance.now() - lastLaunch > 6000;

  function stretch(amount) {
    pull = Math.max(0, amount);
    const part = Math.min(1, pull / need);
    meter ||= make('sling');
    meter.textContent = german() ? (part < 1 ? 'Weiter ziehen …' : 'Loslassen!') : (part < 1 ? 'Keep pulling …' : 'Let go!');
    meter.style.setProperty('--p', part);
    main.style.translate = `0 ${-part * 110}px`; // the page stretches like a rubber band
  }

  function relax() {
    if (!pull) return;
    pull = 0;
    meter?.remove();
    meter = null;
    main.animate([{ translate: main.style.translate || '0 0' }, { translate: '0 14px' }, { translate: '0 0' }], { duration: 450, easing: 'ease-out' });
    main.style.translate = '';
  }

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

  // The page shoots back to the top, everything there drops, and the cursors lift it back.
  async function launch() {
    launching = true;
    meter?.remove();
    meter = null;
    pull = 0;
    document.dispatchEvent(new Event('redraw')); // finish the start animation if it still runs
    window.sounds?.play('open');
    main.style.translate = '';
    const from = scrollY, started = performance.now();
    await new Promise((done) => {
      const step = (now) => {
        const t = Math.min(1, (now - started) / 900);
        scrollTo(0, from * (1 - t) ** 4);
        if (t < 1) requestAnimationFrame(step);
        else done();
      };
      requestAnimationFrame(step);
      setTimeout(done, 1500); // frames stop in a hidden tab
    });
    scrollTo(0, 0);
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
    const parts = [...document.querySelectorAll('.portrait, h1, #bio, #stats, header .button, #content h2, #content .card')]
      .filter((node) => !node.parentElement.closest('.card'))
      .map((node) => ({ node, r: node.getBoundingClientRect() }))
      .filter(({ r }) => r.width && r.bottom > 0 && r.top < innerHeight)
      .map(({ node, r }) => {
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

    await Promise.all(parts.map((p) => anim(p.node, [p.up, p.down], { duration: 600 + Math.random() * 250, delay: Math.random() * 160, easing: 'cubic-bezier(.5, 0, .9, .6)' })));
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

  addEventListener('wheel', (e) => {
    if (!ready()) return;
    if (!atBottom() || e.deltaY <= 0) return relax();
    need = 1100;
    stretch(pull + Math.min(e.deltaY, 140));
    clearTimeout(relaxTimer);
    if (pull >= need) launch();
    else relaxTimer = setTimeout(relax, 450);
  }, { passive: true });
  addEventListener('touchstart', (e) => { touchY = ready() && atBottom() ? e.touches[0].clientY : null; }, { passive: true });
  addEventListener('touchmove', (e) => {
    if (touchY === null) return;
    need = 170;
    stretch(touchY - e.touches[0].clientY);
  }, { passive: true });
  const release = () => {
    if (touchY === null) return;
    touchY = null;
    if (pull >= need && ready()) launch();
    else relax();
  };
  addEventListener('touchend', release, { passive: true });
  addEventListener('touchcancel', release, { passive: true });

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
