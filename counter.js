// Counts visits and link taps with GoatCounter. No cookies, nothing loaded from
// another server: each count is one small request.
(() => {
  const CODE = 'b1progame'; // GoatCounter site code; empty means nothing is sent
  if (!CODE || location.hostname !== 'b1progame.github.io') return;

  const send = (values) => fetch(`https://${CODE}.goatcounter.com/count?${new URLSearchParams({
    ...values, rnd: Math.random().toString(36).slice(2, 7),
  })}`, { method: 'POST', mode: 'no-cors', keepalive: true }).catch(() => {});

  const video = (new URLSearchParams(location.search).get('p') || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 30);
  send({ p: video ? `/?p=${video}` : '/', r: document.referrer });

  // One listener for every link, also the ones the page builds later.
  document.addEventListener('click', (event) => {
    const link = event.target.closest?.('a[href]');
    if (!link || !/^https?:/.test(link.href)) return;
    const name = link.href.replace(/^https?:\/\/(www\.)?/, '').replace(/[?#].*$/, '').replace(/\/$/, '');
    send({ p: `click-${name}`, e: 'true' });
  }, true);
})();
