// Liquid glass edges: bend the background near the rim of each glass piece, like a lens.
// Only Chromium can run an SVG filter inside backdrop-filter. Safari and Firefox
// keep the plain clear glass from style.css.
(() => {
  if (!/Chrome\//.test(navigator.userAgent)) return;

  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.position = 'absolute';
  document.body.append(svg);

  const RIM = 22;    // width of the bending edge in px
  const BEND = 46;   // how far the edge pulls the background
  let count = 0;

  // Red says how far to move sideways, green up or down. 128 means "leave it".
  function lensMap(w, h, radius) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    const image = ctx.createImageData(w, h);
    const r = Math.min(radius, w / 2, h / 2);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = x + .5 - w / 2, dy = y + .5 - h / 2;
        const qx = Math.abs(dx) - (w / 2 - r), qy = Math.abs(dy) - (h / 2 - r);
        let inside, nx = 0, ny = 0;
        if (qx > 0 && qy > 0) {
          const length = Math.hypot(qx, qy);
          inside = r - length;
          nx = qx / length;
          ny = qy / length;
        } else if (qx > qy) {
          inside = r - qx;
          nx = 1;
        } else {
          inside = r - qy;
          ny = 1;
        }
        const strength = Math.max(0, 1 - Math.max(0, inside) / RIM) ** 2;
        const i = (y * w + x) * 4;
        image.data[i] = 128 - Math.sign(dx) * nx * strength * 127;
        image.data[i + 1] = 128 - Math.sign(dy) * ny * strength * 127;
        image.data[i + 2] = 128;
        image.data[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    return c.toDataURL();
  }

  function fit(node) {
    const w = Math.round(node.offsetWidth), h = Math.round(node.offsetHeight);
    if (!w || !h) return;
    if (!node.lens) {
      const filter = document.createElementNS(NS, 'filter');
      filter.id = `lens-${++count}`;
      filter.setAttribute('color-interpolation-filters', 'sRGB');
      filter.innerHTML = `<feImage x="0" y="0" preserveAspectRatio="none" result="map"/>
        <feDisplacementMap in="SourceGraphic" in2="map" scale="${BEND}" xChannelSelector="R" yChannelSelector="G"/>`;
      svg.append(filter);
      node.lens = filter;
    }
    const map = node.lens.firstElementChild;
    map.setAttribute('width', w);
    map.setAttribute('height', h);
    map.setAttribute('href', lensMap(w, h, parseFloat(getComputedStyle(node).borderTopLeftRadius)));
    node.style.backdropFilter = `url(#${node.lens.id}) blur(2.5px) saturate(1.7)`;
  }

  const sizes = new ResizeObserver((entries) => entries.forEach((e) => fit(e.target)));
  const watch = () => document.querySelectorAll('.card, header .button').forEach((n) => sizes.observe(n));
  // app.js adds the cards after links.json has loaded.
  new MutationObserver(watch).observe(document.getElementById('content'), { childList: true });
  watch();
})();
