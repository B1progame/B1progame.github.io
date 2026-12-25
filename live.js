// Fresh numbers and releases straight from GitHub. main.json is shown first, and
// this replaces it when GitHub answers. A visitor gets 60 free requests an hour,
// so the answer is kept for 10 minutes. If anything fails, main.json simply stays.
window.liveData = async (groups) => {
  const KEY = 'live';
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && Date.now() - saved.at < 600000) return saved.data;
  } catch { /* nothing saved */ }

  const api = (path) => fetch(`https://api.github.com/repos/${path}`, {
    headers: { Accept: 'application/vnd.github+json' }, referrerPolicy: 'no-referrer',
  });
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const projects = groups.flatMap((g) => g.links)
    .map((link) => ({ link, repo: /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/?$/.exec(link.url)?.[1] }))
    .filter((p) => p.repo);

  const found = await Promise.all(projects.map(async ({ link, repo }) => {
    // One commit per page: the number of the last page is the number of commits.
    const [commits, release] = await Promise.all([
      api(`${repo}/commits?since=${since}&per_page=1`), api(`${repo}/releases/latest`)]);
    if (!commits.ok || (!release.ok && release.status !== 404)) throw new Error('GitHub said no');
    const last = /[?&]page=(\d+)>; rel="last"/.exec(commits.headers.get('link') || '');
    return {
      link, repo,
      commits: last ? Number(last[1]) : (await commits.json()).length,
      release: release.ok ? await release.json() : null,
    };
  }));

  const top = found.reduce((a, b) => (b.commits > a.commits ? b : a));
  const data = {
    url: top.link.url,
    commits: top.commits,
    download: top.release?.assets.find((a) => a.name.toLowerCase().endsWith('.exe'))?.browser_download_url || '',
    website: top.link.website || '',
    total: found.reduce((sum, p) => sum + p.commits, 0),
    releases: found.filter((p) => p.release)
      .map((p) => ({ title: p.link.title, version: p.release.tag_name, date: p.release.published_at, url: p.release.html_url }))
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 4),
    live: true,
  };
  try { localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), data })); } catch { /* not kept */ }
  return data;
};
