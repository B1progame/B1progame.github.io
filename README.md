# B1progame link page

All links and texts are in `links.json`. Add an entry to a group and save.

- An entry with an empty `"url"` is hidden. Paste an address to show it.
- Icons: gamepad, share, transfer, library, jet, disc, code, camera, note, play, link.
- A new CCrosshair version: change `title` and `windows` under `featured`.
- Name and sentence in `index.html` should match `links.json` (link previews read the HTML).

Test locally: `python -m http.server 4178`, then open http://127.0.0.1:4178
