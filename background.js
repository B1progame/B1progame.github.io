// Live background: stars at three depths over soft sunset and blue light, plus code
// that stays invisible until the mouse or a finger uncovers it.
// Written to be cheap: small pictures are painted once and only moved afterwards.
(() => {
  const canvas = document.getElementById('sky');
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return canvas.remove();

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const wrap = (v, max) => ((v % max) + max) % max;
  const picture = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

  let width = 0, height = 0, last = 0, frame = 0, ticks = 0;
  const target = { x: 0, y: 0 };
  const look = { x: 0, y: 0 };
  const mouse = { x: -999, y: -999 };

  /* ---------- colour glows: painted at 1/8 size, then stretched ---------- */
  const glows = [
    { x: .12, y: .12, size: .55, colour: '61,123,255', alpha: .50 },
    { x: .92, y: .22, size: .48, colour: '155,92,255', alpha: .48 },
    { x: .80, y: .88, size: .60, colour: '255,122,69', alpha: .46 },
    { x: .15, y: .78, size: .50, colour: '255,77,148', alpha: .40 },
    { x: .50, y: .45, size: .36, colour: '120,80,255', alpha: .26 },
  ];
  const haze = picture(1, 1);
  const hazePen = haze.getContext('2d');

  function paintGlows(seconds) {
    const w = haze.width, h = haze.height, long = Math.max(w, h);
    hazePen.globalCompositeOperation = 'source-over';
    hazePen.fillStyle = '#07060f';
    hazePen.fillRect(0, 0, w, h);
    hazePen.globalCompositeOperation = 'lighter';
    glows.forEach((g, i) => {
      const x = g.x * w + Math.sin(seconds * .11 + i * 1.9) * w * .12;
      const y = g.y * h + Math.cos(seconds * .09 + i * 2.6) * h * .09;
      const radius = g.size * long;
      const fade = hazePen.createRadialGradient(x, y, 0, x, y, radius);
      fade.addColorStop(0, `rgba(${g.colour},${g.alpha})`);
      fade.addColorStop(.55, `rgba(${g.colour},${g.alpha * .28})`);
      fade.addColorStop(1, `rgba(${g.colour},0)`);
      hazePen.fillStyle = fade;
      hazePen.fillRect(0, 0, w, h);
    });
  }

  /* ---------- stars ---------- */
  const dots = ['#ffffff', '#bcd2ff', '#ffd2b8', '#e3c8ff'].map((colour) => {
    const dot = picture(16, 16);
    const pen = dot.getContext('2d');
    const fade = pen.createRadialGradient(8, 8, 0, 8, 8, 8);
    fade.addColorStop(0, colour);
    fade.addColorStop(.35, colour);
    fade.addColorStop(1, 'rgba(255,255,255,0)');
    pen.fillStyle = fade;
    pen.fillRect(0, 0, 16, 16);
    return dot;
  });
  let stars = [], shot = null, nextShot = 4;

  function makeStars() {
    const count = Math.min(220, Math.round((width * height) / 5000));
    stars = Array.from({ length: count }, (_, i) => {
      const depth = i % 10 === 0 ? 1 : i % 3 === 0 ? .55 : .25;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        depth,
        size: 1.6 + depth * 4 * (.5 + Math.random() * .5),
        phase: Math.random() * 6.28,
        dot: dots[i % dots.length],
      };
    });
  }

  function drawStars(seconds) {
    for (const s of stars) {
      const x = wrap(s.x + seconds * s.depth * 4 + look.x * s.depth * 60, width);
      const y = wrap(s.y - scrollY * s.depth * .25 + look.y * s.depth * 60, height);
      ctx.globalAlpha = (.4 + s.depth * .55) * (.75 + .25 * Math.sin(seconds * 1.6 + s.phase));
      ctx.drawImage(s.dot, x, y, s.size, s.size);
    }
    // A shooting star now and then.
    if (!still.matches && !shot && seconds > nextShot) {
      shot = { born: seconds, x: width * (.2 + Math.random() * .7), y: height * Math.random() * .4 };
    }
    if (!shot) return;
    const age = seconds - shot.born;
    const x = shot.x - age * 620, y = shot.y + age * 300;
    const tail = ctx.createLinearGradient(x, y, x + 120, y - 58);
    tail.addColorStop(0, 'rgba(255,255,255,.95)');
    tail.addColorStop(1, 'rgba(255,170,120,0)');
    ctx.globalAlpha = Math.max(0, 1 - age / .9);
    ctx.strokeStyle = tail;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 120, y - 58);
    ctx.stroke();
    if (age > .9) { shot = null; nextShot = seconds + 4 + Math.random() * 6; }
  }

  /* ---------- hidden code: real lines from my public projects ---------- */
  const lines = [
    'pub fn detect() -> Style {', 'fn bridge_name(app: &AppHandle) -> String {', 'pub fn due(&mut self, now: Instant) -> Vec<String> {',
    'let payload = parse_json(&body)?;', 'def read_version() -> str:', 'def clear_uploads() -> None:',
    'const req = indexedDB.open(DB_NAME, 1);', 'const medal = medalOf(info, state.time);', 'function updateStorage() {',
    'let center = target_center(scene);', 'pub fn start(overlay: Overlay, handler: Handler) {', 'impl Default for Fire {',
    'pub fn parse_code(code: &str) -> CodeInfo {', 'for i in 0..zip.len() {', 'async fn get_state() -> install::State {',
    'let inst = install::discover();', 'let handle = app.handle().clone();',
  ];
  const keywords = /^(pub|fn|let|const|def|impl|for|async|function|in)$/;
  const LIGHT = 180;
  const layer = picture(LIGHT * 2, LIGHT * 2);
  const pen = layer.getContext('2d');
  const hole = picture(LIGHT * 2, LIGHT * 2); // soft round mask, painted once
  {
    const g = hole.getContext('2d');
    const fade = g.createRadialGradient(LIGHT, LIGHT, 0, LIGHT, LIGHT, LIGHT);
    fade.addColorStop(0, '#000');
    fade.addColorStop(.55, 'rgba(0,0,0,.75)');
    fade.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = fade;
    g.fillRect(0, 0, LIGHT * 2, LIGHT * 2);
  }
  let snippets = [], boxes = [], light = 0, lightTarget = 0;

  function paintLine(text, size) {
    const c = picture(1, 1);
    const g = c.getContext('2d');
    const font = `500 ${size}px ui-monospace, "Cascadia Code", Consolas, Menlo, monospace`;
    g.font = font;
    c.width = Math.ceil(g.measureText(text).width) + 4;
    c.height = Math.ceil(size * 1.6);
    g.font = font; // resizing a canvas clears its settings
    g.textBaseline = 'middle';
    let x = 2;
    for (const part of text.split(/(\W+)/)) {
      g.fillStyle = keywords.test(part) ? '#ff9d66' : /^\W+$/.test(part) ? '#ff8fc4' : '#cdd8ff';
      g.fillText(part, x, c.height / 2);
      x += g.measureText(part).width;
    }
    return c;
  }

  function makeCode() {
    const count = Math.max(34, Math.min(70, Math.round((width * height) / 18000)));
    snippets = Array.from({ length: count }, (_, i) => {
      const depth = i % 5 === 0 ? 1 : i % 2 ? .55 : .3;
      return {
        depth,
        x: Math.random() * (width + 200),
        y: ((i + Math.random() * .6) / count) * (height + 60),
        image: paintLine(lines[(i * 7) % lines.length], 9 + depth * 7),
      };
    });
  }

  function drawCode(seconds) {
    light += (lightTarget - light) * .15;
    if (light < .03) return;
    const left = mouse.x - LIGHT, top = mouse.y - LIGHT, side = LIGHT * 2;
    // Reading element positions is slow, so only do it a few times a second.
    if (ticks % 8 === 0 || !boxes.length) {
      boxes = [...document.querySelectorAll('header > *, #content h2, #content .card, .workshop')].map((n) => n.getBoundingClientRect());
    }
    pen.globalCompositeOperation = 'source-over';
    pen.clearRect(0, 0, side, side);
    for (const s of snippets) {
      const { width: w, height: h } = s.image;
      const x = wrap(s.x - seconds * s.depth * 14 + look.x * s.depth * 90, width + w) - w - left;
      const y = wrap(s.y - scrollY * s.depth * .35 + look.y * s.depth * 90, height + 60) - 30 - top;
      s.seen = { x: x + left, y: y + top, w, h }; // where it is in the window
      if (x > side || x + w < 0 || y > side || y + h < 0) continue;
      pen.globalAlpha = .5 + s.depth * .5;
      pen.drawImage(s.image, x, y);
    }
    pen.globalAlpha = 1;
    pen.globalCompositeOperation = 'destination-in';
    pen.drawImage(hole, 0, 0);
    // Nothing shows through behind text and cards, so they stay easy to read.
    pen.globalCompositeOperation = 'destination-out';
    pen.fillStyle = '#000';
    for (const r of boxes) {
      if (r.left > left + side || r.right < left || r.top > top + side || r.bottom < top) continue;
      pen.fillRect(r.left - left, r.top - top, r.width, r.height);
    }
    ctx.globalAlpha = light;
    ctx.drawImage(layer, left, top);
  }

  // The uncovered code line under this point, if there is one (for fun.js).
  window.codeAt = (x, y) => {
    if (light < .5 || boxes.some((r) => x > r.left && x < r.right && y > r.top && y < r.bottom)) return null;
    const hit = snippets.find((s) => s.seen && x > s.seen.x - 12 && x < s.seen.x + s.seen.w + 12 && y > s.seen.y - 12 && y < s.seen.y + s.seen.h + 12);
    if (!hit) return null;
    // Only lines with free room around them, so the visiting cursor never covers a card.
    const { x: left0, y: top0, w, h } = hit.seen;
    const covered = boxes.some((r) => left0 - 40 < r.right && left0 + Math.max(w + 90, 190) > r.left && top0 - 8 < r.bottom && top0 + h + 66 > r.top);
    return covered || left0 < 8 || left0 + w > innerWidth - 8 ? null : () => hit.seen;
  };

  /* ---------- loop ---------- */
  function draw(seconds) {
    look.x += (target.x - look.x) * .06;
    look.y += (target.y - look.y) * .06;
    if (ticks % 4 === 0 || still.matches) paintGlows(seconds);
    ticks++;
    ctx.globalAlpha = 1;
    ctx.drawImage(haze, 0, 0, width, height);
    drawStars(seconds);
    drawCode(seconds);
  }
  function loop(ms) {
    frame = requestAnimationFrame(loop);
    if (ms - last < 32) return; // about 30 frames a second
    last = ms;
    if (!document.querySelector('dialog[open]')) draw(ms / 1000); // rest while a window covers the page
  }
  function start() {
    cancelAnimationFrame(frame);
    if (still.matches) draw(0);
    else if (!document.hidden) frame = requestAnimationFrame(loop);
  }
  function resize() {
    const changed = canvas.clientWidth !== width;
    width = canvas.width = canvas.clientWidth;
    height = canvas.height = canvas.clientHeight;
    haze.width = Math.ceil(width / 8);
    haze.height = Math.ceil(height / 8);
    if (changed) { makeStars(); makeCode(); }
    boxes = [];
    ticks = 0;
    draw(still.matches ? 0 : last / 1000);
  }

  const move = (e) => {
    if (still.matches) return;
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    lightTarget = 1;
    target.x = .5 - e.clientX / innerWidth;
    target.y = .5 - e.clientY / innerHeight;
  };
  const dark = () => { lightTarget = 0; };
  addEventListener('pointermove', move, { passive: true });
  addEventListener('pointerdown', move, { passive: true });
  // A finger that scrolls stops sending pointer events, so follow touches too.
  addEventListener('touchstart', (e) => move(e.touches[0]), { passive: true });
  addEventListener('touchmove', (e) => move(e.touches[0]), { passive: true });
  addEventListener('touchend', dark, { passive: true });
  document.documentElement.addEventListener('pointerleave', dark);
  addEventListener('scroll', () => { boxes = []; }, { passive: true });
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', start);
  still.addEventListener('change', start);
  resize();
  start();
})();
