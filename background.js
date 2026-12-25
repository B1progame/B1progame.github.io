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
    if (changed) makeStars();
    draw(still.matches ? 0 : last / 1000);
  }

  const move = (e) => {
    if (still.matches) return;
    target.x = .5 - e.clientX / innerWidth;
    target.y = .5 - e.clientY / innerHeight;
  };
  addEventListener('pointermove', move, { passive: true });
  addEventListener('pointerdown', move, { passive: true });
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', start);
  still.addEventListener('change', start);
  resize();
  start();
})();
