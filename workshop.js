// The corner where the cursors build their own things, one after another. Just for fun.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !document.body.animate) return;

  // Every drawing is a list of strokes on a 100 x 70 sheet, plus a colour.
  const things = [
    ['a house', 'ein Haus', '#ff9d66', ['M22 34 L50 10 L78 34', 'M28 30 V62 H72 V30', 'M44 62 V46 H56 V62', 'M33 38 H41 V46 H33 Z', 'M59 38 H67 V46 H59 Z']],
    ['some software', 'eine App', '#8fb4ff', ['M16 12 H84 V60 H16 Z', 'M16 22 H84', 'M22 17 h2 M28 17 h2 M34 17 h2', 'M24 30 H50 M24 37 H62 M30 44 H56', 'M62 49 H76 V55 H62 Z']],
    ['a rocket', 'eine Rakete', '#ff6fae', ['M50 6 C62 16 62 36 58 48 H42 C38 36 38 16 50 6', 'M50 22 a6 6 0 1 0 0.1 0', 'M42 36 L32 52 L43 48', 'M58 36 L68 52 L57 48', 'M45 52 L50 66 L55 52']],
    ['a controller', 'ein Controller', '#b48cff', ['M30 22 H70 C86 22 90 56 80 56 C72 56 70 44 62 44 H38 C30 44 28 56 20 56 C10 56 14 22 30 22', 'M28 33 h12 M34 27 v12', 'M64 29 a2.5 2.5 0 1 0 0.1 0', 'M72 35 a2.5 2.5 0 1 0 0.1 0']],
    ['a crosshair', 'ein Fadenkreuz', '#67d4ae', ['M50 14 a21 21 0 1 0 0.1 0', 'M50 6 V26', 'M50 44 V64', 'M21 35 H41', 'M59 35 H79']],
    ['a little robot', 'ein kleiner Roboter', '#5fe0b8', ['M32 18 H68 V44 H32 Z', 'M50 18 V8 M46 8 H54', 'M41 27 v5 M59 27 v5', 'M42 37 Q50 42 58 37', 'M38 44 V62 M62 44 V62', 'M32 28 L22 40 M68 28 L78 16']],
    ['coffee', 'Kaffee', '#e0a86a', ['M32 28 H64 V50 C64 64 32 64 32 50 Z', 'M64 34 C78 32 78 50 63 48', 'M40 20 c-4 -5 4 -7 0 -12', 'M52 20 c-4 -5 4 -7 0 -12', 'M24 66 H74']],
    ['a fast car', 'ein schnelles Auto', '#ff6b6b', ['M14 48 V38 L30 36 L40 22 H64 L74 36 L88 40 V48 H78', 'M62 48 H40', 'M22 48 H14', 'M31 42 a8 8 0 1 0 0.1 0', 'M70 42 a8 8 0 1 0 0.1 0', 'M44 27 H60 L67 36 H38 Z']],
  ];

  const box = Object.assign(document.createElement('div'), { className: 'workshop' });
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML = '<svg viewBox="0 0 100 82" preserveAspectRatio="xMinYMid meet"><g></g><image x="22" y="7" width="56" height="56"/><text x="50" y="79" text-anchor="middle"></text></svg>';
  const svg = box.firstChild, sheet = svg.querySelector('g'), logo = svg.querySelector('image'), label = svg.querySelector('text');
  const wide = matchMedia('(min-width: 940px)');
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));

  // Big screens: the empty corner under your name. Phones: a spot at the end of the page.
  function place() {
    const home = wide.matches ? document.body : document.querySelector('main');
    if (box.parentElement !== home) home.append(box);
    box.classList.toggle('corner', wide.matches);
    if (!wide.matches) { box.style.cssText = ''; return true; }
    const last = document.querySelector('header .buttons').getBoundingClientRect();
    const height = Math.min(135, innerHeight - last.bottom - 24);
    box.style.height = `${height}px`;
    box.style.width = `${height * 1.3}px`;
    box.hidden = height < 80;
    return !box.hidden;
  }

  const cursors = [['Design', '#ff6fae'], ['Code', '#ff9d66']].map(([name, colour]) => {
    const node = Object.assign(document.createElement('div'), { className: 'mini' });
    node.style.setProperty('--c', colour);
    node.innerHTML = `<svg viewBox="0 0 16 22" width="10" height="14"><path d="M1 1v17l4.500-4 3 7 3.500-1.500-3-6.500h6z"/></svg><span>${name}</span>`;
    box.append(node);
    return { node, at: null };
  });

  // Where a point of the sheet is inside the box, in pixels.
  function spot(x, y) {
    const scale = Math.min(box.clientWidth / 100, box.clientHeight / 82);
    return `${x * scale}px ${y * scale + (box.clientHeight - 82 * scale) / 2}px`;
  }

  const SVG = 'http://www.w3.org/2000/svg';
  const shape = (tag, attributes, parent) => {
    const node = document.createElementNS(SVG, tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    parent.append(node);
    return node;
  };

  async function move(cursor, frames, duration) {
    const a = cursor.node.animate(frames, { duration, fill: 'forwards', easing: 'linear' });
    await a.finished.catch(() => {});
    cursor.at = frames.at(-1).translate;
    cursor.node.style.translate = cursor.at;
    a.cancel();
  }

  // The cursor travels to the start of a line and pulls it out behind itself.
  async function follow(cursor, path, travel, time) {
    path.setAttribute('pathLength', '1');
    path.style.strokeDashoffset = '1';
    const length = path.getTotalLength();
    const points = Array.from({ length: 13 }, (_, i) => path.getPointAtLength(length * i / 12));
    await move(cursor, [{ translate: cursor.at || spot(0, 82) }, { translate: spot(points[0].x, points[0].y) }], travel);
    path.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: time, fill: 'forwards' });
    await move(cursor, points.map((p) => ({ translate: spot(p.x, p.y) })), time);
    path.style.strokeDashoffset = '0';
  }

  function stroke(cursor, d, colour) {
    const path = shape('path', { d }, sheet);
    path.style.stroke = colour;
    return follow(cursor, path, 300, 200 + path.getTotalLength() * 7);
  }

  // Both cursors take jobs from one list until it is empty.
  const together = (list, work) => {
    const queue = [...list];
    return Promise.all(cursors.map(async (cursor, i) => {
      await wait(i * 160);
      for (let job; (job = queue.shift()) !== undefined;) await work(cursor, job);
    }));
  };

  /* ---------- drawing a logo: first its lines, then its colour ---------- */

  // Find the outlines in a picture and turn them into lines a cursor can draw.
  async function outlines(src) {
    const image = new Image();
    image.src = src;
    await image.decode();
    const N = 112;
    const canvas = Object.assign(document.createElement('canvas'), { width: N, height: N });
    const pen = canvas.getContext('2d', { willReadFrequently: true });
    pen.drawImage(image, 0, 0, N, N);
    const px = pen.getImageData(0, 0, N, N).data;
    const value = (x, y, c) => {
      if (x < 0 || y < 0 || x >= N || y >= N) return 0;
      const i = (y * N + x) * 4;
      return c === 3 ? px[i + 3] : px[i + c] * px[i + 3] / 255;
    };
    const differs = (x, y, u, v) => Math.abs(value(x, y, 0) - value(u, v, 0)) + Math.abs(value(x, y, 1) - value(u, v, 1))
      + Math.abs(value(x, y, 2) - value(u, v, 2)) + Math.abs(value(x, y, 3) - value(u, v, 3)) > 90;
    const edge = new Uint8Array(N * N);
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) if (differs(x, y, x + 1, y) || differs(x, y, x, y + 1)) edge[y * N + x] = 1;
    }
    // Walk from edge pixel to neighbouring edge pixel to get long lines.
    const near = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];
    const walk = (x, y) => {
      const line = [];
      for (;;) {
        const next = near.map(([dx, dy]) => [x + dx, y + dy]).find(([u, v]) => u >= 0 && v >= 0 && u < N && v < N && edge[v * N + u]);
        if (!next) return line;
        [x, y] = next;
        edge[y * N + x] = 0;
        line.push(next);
      }
    };
    const lines = [];
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        if (!edge[y * N + x]) continue;
        edge[y * N + x] = 0;
        const line = [...walk(x, y).reverse(), [x, y], ...walk(x, y)];
        if (line.length > 6) lines.push(line);
      }
    }
    // Longest lines first (at most 36), drawn from top to bottom.
    return lines.sort((a, b) => b.length - a.length).slice(0, 36)
      .sort((a, b) => a[0][1] - b[0][1])
      .map((line) => `M${line.filter((_, i) => i % 3 === 0 || i === line.length - 1)
        .map(([x, y]) => `${(22 + x * 56 / N).toFixed(1)} ${(7 + y * 56 / N).toFixed(1)}`).join(' L')}`);
  }

  // Three ways to bring in the colour, taken in turns. Each uncovers the picture through a mask.
  const paints = [
    // A wide brush going back and forth.
    async (mask) => {
      const d = Array.from({ length: 8 }, (_, i) => `${i ? 'L' : 'M'}${i % 2 ? 80 : 20} ${9 + i * 7.6}`).join(' ');
      const brush = shape('path', { d }, mask);
      brush.style.stroke = '#fff';
      brush.style.strokeWidth = '11';
      await follow(cursors[0], brush, 250, 1600);
    },
    // Little blocks, placed one by one.
    async (mask) => {
      const blocks = [];
      for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) blocks.push([22 + x * 8, 7 + y * 8, Math.random()]);
      blocks.sort((a, b) => a[2] - b[2]);
      await together(Array.from({ length: 10 }, (_, i) => i), async (cursor, i) => {
        const group = blocks.slice(i * 5, i * 5 + 5);
        if (!group.length) return;
        await move(cursor, [{ translate: cursor.at || spot(0, 82) }, { translate: spot(group[0][0] + 4, group[0][1] + 4) }], 150);
        for (const [x, y] of group) {
          shape('rect', { x, y, width: 8.4, height: 8.4, fill: '#fff' }, mask);
          await wait(45);
        }
      });
    },
    // Spray cans: round splashes that grow.
    async (mask) => {
      await together([[34, 20], [66, 50], [66, 20], [34, 50], [50, 35], [50, 8], [50, 62]], async (cursor, [x, y]) => {
        await move(cursor, [{ translate: cursor.at || spot(0, 82) }, { translate: spot(x, y) }], 220);
        const dot = shape('circle', { cx: x, cy: y, r: 0, fill: '#fff' }, mask);
        for (let r = 2; r <= 23; r += 3) {
          dot.setAttribute('r', r);
          await wait(35);
        }
      });
    },
  ];
  let painting = 0;

  async function drawLogo(src, colour) {
    let lines = [];
    try { lines = await outlines(src); } catch { /* then it only gets painted */ }
    await together(lines, (cursor, d) => {
      const path = shape('path', { d, class: 'sketch' }, sheet);
      path.style.stroke = colour;
      return follow(cursor, path, 45, 30 + path.getTotalLength() * 9);
    });
    const defs = shape('defs', {}, sheet);
    const mask = shape('mask', { id: 'paint', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 100, height: 82 }, defs);
    logo.setAttribute('mask', 'url(#paint)');
    logo.setAttribute('href', src);
    await paints[painting++ % paints.length](mask);
    logo.removeAttribute('mask');
    logo.animate([{ opacity: .6 }, { opacity: 1 }], 300);
    // The pencil lines fade away once the colour is in.
    sheet.querySelectorAll('.sketch').forEach((path) => { path.style.opacity = 0; });
  }

  const onScreen = () => {
    const r = box.getBoundingClientRect();
    return !document.hidden && r.height > 0 && r.bottom > 0 && r.top < innerHeight;
  };

  // The frame colour for each language in links.json. Logos: assets/languages (from Devicon).
  const colours = { Rust: '#ffb38a', Python: '#ffd166', TypeScript: '#5aa9ff', JavaScript: '#f7df4a', Svelte: '#ff7a59', Java: '#e0a86a' };

  async function addLanguages() {
    try {
      const { profile, groups } = await (await fetch('links.json')).json();
      // Your apps with their real logos, inside a frame the cursors draw first.
      const frame = ['M34 3 H20 Q17 3 17 7 V23', 'M66 3 H80 Q83 3 83 7 V23', 'M17 47 V63 Q17 67 20 67 H34', 'M83 47 V63 Q83 67 80 67 H66'];
      const apps = groups.flatMap((g) => g.links).filter((l) => l.about && l.logo)
        .map((l) => [l.title, l.title, l.color || '#b48cff', frame, l.logo]);
      const drawn = (profile.languages || []).filter((name) => colours[name]).map((name) => [`I code in ${name}`, `Ich code in ${name}`,
        colours[name], frame, `assets/languages/${name.toLowerCase()}.svg`]);
      // An app, then a language or a little drawing, and so on.
      const others = drawn.flatMap((d, i) => [d, things[i % things.length]]);
      const mixed = others.flatMap((other, i) => (i < apps.length ? [apps[i], other] : [other]));
      things.splice(0, things.length, ...mixed);
    } catch { /* only the things then */ }
  }

  async function run() {
    await addLanguages();
    let n = 0;
    for (;;) {
      const building = !!document.querySelector('.glitch');
      box.classList.toggle('sleeping', building);
      if (building || !place() || !onScreen()) { await wait(1000); continue; }
      const [en, de, colour, strokes, picture] = things[n++ % things.length];
      logo.removeAttribute('href');
      logo.removeAttribute('mask');
      logo.getAnimations().forEach((a) => a.cancel());
      sheet.replaceChildren();
      label.textContent = '';
      await together(strokes, (cursor, d) => stroke(cursor, d, colour));
      if (picture) await drawLogo(picture, colour);
      // One cursor writes the name, letter under its tip; the other steps aside.
      const step = (cursor, aside, duration = 450) => {
        cursor.node.animate([{ translate: cursor.at }, { translate: aside }], { duration, easing: 'ease-in-out' });
        cursor.node.style.translate = cursor.at = aside;
      };
      const [other, writer] = cursors;
      step(other, spot(96, 8));
      const name = document.documentElement.lang === 'de' ? de : en;
      const end = () => {
        const r = label.getBoundingClientRect(), frame = box.getBoundingClientRect();
        return `${r.right - frame.left}px ${r.top - frame.top + r.height * .6}px`;
      };
      for (let i = 1; i <= name.length; i++) {
        label.textContent = name.slice(0, i);
        if (i === 1) {
          step(writer, end(), 250);
          await wait(250);
        }
        writer.node.style.translate = writer.at = end();
        await wait(70);
      }
      await wait(300);
      step(writer, spot(96, 38));
      sheet.classList.add('done');
      await wait(2600);
      await box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'forwards' }).finished.catch(() => {});
      sheet.replaceChildren();
      sheet.classList.remove('done');
      logo.removeAttribute('href');
      label.textContent = '';
      box.getAnimations().forEach((a) => a.cancel());
      await wait(400);
    }
  }

  addEventListener('resize', place);
  document.addEventListener('built', run, { once: true });
})();
