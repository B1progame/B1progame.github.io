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

  async function launch() {
    launching = true;
    lastLaunch = performance.now();
    meter?.remove();
    meter = null;
    pull = 0;
    window.sounds?.play('open');
    // Everything on screen falls off while the page shoots back up.
    const parts = [...document.querySelectorAll('.portrait, h1, #bio, #stats, header .button, #content h2, #content .card')]
      .filter((n) => !n.parentElement.closest('.card'))
      .filter((n) => { const r = n.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
    const falls = parts.map((node) => node.animate(
      [{ translate: '0 0', rotate: '0deg' }, { translate: `${(Math.random() - .5) * 200}px ${innerHeight * 1.2}px`, rotate: `${(Math.random() - .5) * 90}deg` }],
      { duration: 650 + Math.random() * 300, delay: Math.random() * 180, easing: 'cubic-bezier(.5, -.2, .9, .6)', fill: 'forwards' }));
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
    document.dispatchEvent(new CustomEvent('replay', { detail: { mishap: true } }));
    falls.forEach((a) => a.cancel());
    launching = false;
  }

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
    const cursor = make('build-extra cursor');
    cursor.style.setProperty('--c', colour);
    cursor.innerHTML = `<svg viewBox="0 0 16 22" width="20" height="27"><path d="M1 1v17l4.500-4 3 7 3.500-1.500-3-6.500h6z"/></svg><span>${name}</span>`;
    const select = make('build-extra codemark');
    select.style.setProperty('--c', colour);
    const side = visits % 2 ? -60 : innerWidth + 60;
    let at = [side, scrollY + line().y + 80];
    const fly = async (x, y, duration) => {
      const a = cursor.animate([{ translate: `${at[0]}px ${at[1]}px` }, { translate: `${x}px ${y}px` }], { duration, easing: 'cubic-bezier(.45, 0, .2, 1)', fill: 'forwards' });
      at = [x, y];
      await a.finished.catch(() => {});
    };
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    let box = line();
    await fly(box.x + scrollX, box.y + scrollY, 600);
    // Drag a selection over the line.
    box = line();
    Object.assign(select.style, { left: `${box.x + scrollX - 4}px`, top: `${box.y + scrollY}px`, height: `${box.h}px` });
    select.animate([{ width: '0px' }, { width: `${box.w + 8}px` }], { duration: 500, fill: 'forwards' });
    await fly(Math.min(box.x + scrollX + box.w, document.documentElement.clientWidth - 40), box.y + scrollY + box.h - 4, 500);
    window.sounds?.play('click');
    const list = remarks[german() ? 'de' : 'en'];
    const bubble = make('build-extra say', list[Math.floor(Math.random() * list.length)]);
    Object.assign(bubble.style, { left: `${Math.min(at[0] + 24, document.documentElement.clientWidth - 180)}px`, top: `${at[1] - 36}px` });
    await wait(1300);
    bubble.remove();
    select.remove();
    await fly(visits % 2 ? innerWidth + 60 : -80, at[1] - 120, 700);
    cursor.remove();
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
