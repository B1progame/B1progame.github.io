# B1progame link page

All links and texts are in `links.json`. Add an entry to a group and save.

- An entry with an empty `"url"` is hidden. Paste an address to show it.
- German texts: `bio_de`, `title_de`, `text_de`, `about_de`. Start animation: add `?intro` to the address to see it again.
- Icons: aim, code, camera, note, play, link. A project can use its own `logo` instead.
- `color`, `about`, `shots`, `releases` and `website` fill the window that opens on a tap.
- The big card picks itself: the listed project with the most commits in the last 30 days.
  GitHub updates `main.json` once a day. By hand: `python scripts/update_main.py`.
- Name and sentence in `index.html` should match `links.json` (link previews read the HTML).

Visitors ask api.github.com for fresh numbers and releases (live.js); main.json is the fallback.

Links per video: add `?p=crocport` (the project name) to the address and that project is shown first. Visitors from Instagram or TikTok see the project of your newest video: `python scripts/set_video.py crocport`.

Language logos in `assets/languages` come from [Devicon](https://github.com/devicons/devicon) (MIT); the logos belong to their projects.

Test locally: `python -m http.server 4178`, then open http://127.0.0.1:4178

## Google search

After you change `links.json`, run `python scripts/seo.py`. It updates the plain links and the
structured data in `index.html`, `llms.txt` (for AI assistants), `sitemap.xml` and `robots.txt`.

After the page is public: add https://b1progame.github.io in Google Search Console, verify it,
submit `sitemap.xml` and press "Request indexing".
