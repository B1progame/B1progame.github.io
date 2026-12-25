// Live background: stars at three depths over soft sunset and blue light.
// Stars move with the mouse, the finger and scrolling, so near ones pass the far ones.
(() => {
  const canvas = document.getElementById('sky');
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas.remove();

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  // x and y are positions in the window (0 to 1), size is relative to the longer side.
  const glows = [
    { x: .12, y: .12, size: .55, colour: '61,123,255', alpha: .50 },
    { x: .92, y: .22, size: .48, colour: '155,92,255', alpha: .48 },
    { x: .80, y: .88, size: .60, colour: '255,122,69', alpha: .46 },
    { x: .15, y: .78, size: .50, colour: '255,77,148', alpha: .40 },
    { x: .50, y: .45, size: .36, colour: '120,80,255', alpha: .26 },
  ];
  const tints = ['#ffffff', '#ffffff', '#bcd2ff', '#ffd2b8', '#e3c8ff'];
  let stars = [], width = 0, height = 0, last = 0, frame = 0, shot = null, nextShot = 4;
  const target = { x: 0, y: 0 };
  const look = { x: 0, y: 0 };

  function makeStars() {
    const count = Math.min(320, Math.round((width * height) / 3800));
    stars = Array.from({ length: count }, (_, i) => {
      const depth = i % 10 === 0 ? 1 : i % 3 === 0 ? .55 : .25;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        depth,
        r: .4 + depth * 1.3 * Math.random() + depth * .4,
        phase: Math.random() * 6.28,
        colour: tints[i % tints.length],
      };
    });
  }

  const wrap = (v, max) => ((v % max) + max) % max;

  // Real lines from my public projects, drifting at three depths.
  const lines = [
    'pub fn detect() -> Style {', 'fn bridge_name(app: &AppHandle) -> String {', 'pub fn due(&mut self, now: Instant) -> Vec<String> {',
    'let payload = parse_json(&body)?;', 'def read_version() -> str:', 'def clear_uploads() -> None:',
    'const req = indexedDB.open(DB_NAME, 1);', 'const medal = medalOf(info, state.time);', 'function updateStorage() {',
    'let center = target_center(scene);', 'pub fn start(overlay: Overlay, handler: Handler) {', 'impl Default for Fire {',
    'pub fn parse_code(code: &str) -> CodeInfo {', 'for i in 0..zip.len() {', 'async fn get_state() -> install::State {',
    'let inst = install::discover();', 'let handle = app.handle().clone();',
  ];
  const keywords = /^(pub|fn|let|const|def|impl|for|async|function|in)$/;
  let snippets = [];
  const mouse = { x: -999, y: -999 };

  // Each line is painted once into its own small picture, which is cheap to move.
  function paint(text, size, colour) {
    const c = document.createElement('canvas');
    const g = c.getContext('2d');
    const font = `500 ${size}px ui-monospace, "Cascadia Code", Consolas, Menlo, monospace`;
    g.font = font;
    const w = Math.ceil(g.measureText(text).width) + 4, h = Math.ceil(size * 1.6), ratio = 1.5;
    c.width = w * ratio;
    c.height = h * ratio;
    g.scale(ratio, ratio);
    g.font = font;
    g.textBaseline = 'middle';
    let x = 2;
    for (const part of text.split(/(\W+)/)) {
      g.fillStyle = colour || (keywords.test(part) ? '#ff9d66' : /^\W+$/.test(part) ? '#ff8fc4' : '#cdd8ff');
      g.fillText(part, x, h / 2);
      x += g.measureText(part).width;
    }
    return { c, w, h };
  }

  function makeCode() {
    const count = Math.max(34, Math.min(80, Math.round((width * height) / 15000)));
    snippets = Array.from({ length: count }, (_, i) => {
      const depth = i % 5 === 0 ? 1 : i % 2 ? .55 : .3;
      const size = 9 + depth * 7;
      const text = lines[(i * 7) % lines.length];
      return {
        depth,
        x: Math.random() * (width + 200),
        y: ((i + Math.random() * .6) / count) * (height + 60),
        plain: paint(text, size),
      };
    });
  }

  // The code is invisible. A circle around the mouse or finger uncovers it.
  const LIGHT = 190;
  const layer = document.createElement('canvas');
  const pen = layer.getContext('2d');
  let light = 0, lightTarget = 0;

  function drawCode(seconds) {
    light += (lightTarget - light) * .12;
    if (light < .02) return;
    if (layer.width !== width || layer.height !== height) {
      layer.width = width;
      layer.height = height;
    }
    pen.globalCompositeOperation = 'source-over';
    pen.clearRect(0, 0, width, height);
    for (const s of snippets) {
      const { w, h } = s.plain;
      const x = wrap(s.x - seconds * s.depth * 14 + look.x * s.depth * 90, width + w) - w;
      const y = wrap(s.y - scrollY * s.depth * .35 + look.y * s.depth * 90, height + 60) - 30;
      pen.globalAlpha = .5 + s.depth * .5;
      pen.drawImage(s.plain.c, x, y, w, h);
    }
    pen.globalAlpha = 1;
    pen.globalCompositeOperation = 'destination-in';
    const circle = pen.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, LIGHT);
    circle.addColorStop(0, '#000');
    circle.addColorStop(.55, 'rgba(0,0,0,.75)');
    circle.addColorStop(1, 'rgba(0,0,0,0)');
    pen.fillStyle = circle;
    pen.fillRect(0, 0, width, height);
    // Nothing shows through behind text and cards, so they stay easy to read.
    pen.globalCompositeOperation = 'destination-out';
    pen.fillStyle = '#000';
    for (const node of document.querySelectorAll('header > *, #content h2, #content .card')) {
      const r = node.getBoundingClientRect();
      pen.beginPath();
      if (pen.roundRect) pen.roundRect(r.left, r.top, r.width, r.height, 22);
      else pen.rect(r.left, r.top, r.width, r.height);
      pen.fill();
    }
    ctx.globalAlpha = light;
    ctx.drawImage(layer, 0, 0, width, height);
  }

  function draw(seconds) {
    look.x += (target.x - look.x) * .06;
    look.y += (target.y - look.y) * .06;
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#07060f';
    ctx.fillRect(0, 0, width, height);

    ctx.globalCompositeOperation = 'lighter';
    const long = Math.max(width, height);
    glows.forEach((g, i) => {
      const x = g.x * width + Math.sin(seconds * .11 + i * 1.9) * width * .12 + look.x * 24;
      const y = g.y * height + Math.cos(seconds * .09 + i * 2.6) * height * .09 + look.y * 24;
      const radius = g.size * long * (1 + Math.sin(seconds * .13 + i) * .08);
      const fade = ctx.createRadialGradient(x, y, 0, x, y, radius);
      fade.addColorStop(0, `rgba(${g.colour},${g.alpha})`);
      fade.addColorStop(.55, `rgba(${g.colour},${g.alpha * .28})`);
      fade.addColorStop(1, `rgba(${g.colour},0)`);
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, width, height);
    });

    drawCode(seconds);

    for (const s of stars) {
      const x = wrap(s.x + seconds * s.depth * 4 + look.x * s.depth * 60, width);
      const y = wrap(s.y - scrollY * s.depth * .25 + look.y * s.depth * 60, height);
      ctx.fillStyle = s.colour;
      ctx.globalAlpha = (.35 + s.depth * .55) * (.75 + .25 * Math.sin(seconds * 1.6 + s.phase));
      ctx.beginPath();
      ctx.arc(x, y, s.r, 0, 6.2832);
      ctx.fill();
      if (s.depth === 1) { // near stars get a soft halo
        ctx.globalAlpha *= .14;
        ctx.beginPath();
        ctx.arc(x, y, s.r * 4, 0, 6.2832);
        ctx.fill();
      }
    }

    // A shooting star now and then.
    if (!still.matches && !shot && seconds > nextShot) {
      shot = { born: seconds, x: width * (.2 + Math.random() * .7), y: height * Math.random() * .4 };
    }
    if (shot) {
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
  }

  function loop(ms) {
    frame = requestAnimationFrame(loop);
    if (ms - last < 32) return; // about 30 frames a second
    last = ms;
    draw(ms / 1000);
  }
  function start() {
    cancelAnimationFrame(frame);
    if (still.matches) draw(0);
    else if (!document.hidden) frame = requestAnimationFrame(loop);
  }
  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    const changed = canvas.clientWidth !== width;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (changed) { makeStars(); makeCode(); }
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
  addEventListener('pointermove', move, { passive: true });
  addEventListener('pointerdown', move, { passive: true });
  // A finger that scrolls stops sending pointer events, so follow touches too.
  addEventListener('touchmove', (e) => move(e.touches[0]), { passive: true });
  addEventListener('touchstart', (e) => move(e.touches[0]), { passive: true });
  addEventListener('touchend', () => { lightTarget = 0; }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { lightTarget = 0; });
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', start);
  still.addEventListener('change', start);
  resize();
  start();
})();
