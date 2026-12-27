![Benji / B1progame: apps, tools and game mods](assets/preview.png)

# B1progame link page

One link to everything I make: **https://b1progame.github.io**

Apps, tools and game mods on one page, built in plain HTML, CSS and JavaScript. No framework, no
build step, no cookies. Visits and link taps are counted with GoatCounter.

[Website](https://b1progame.github.io) · [GitHub](https://github.com/B1progame) · [Instagram](https://www.instagram.com/b1progame_code/)

## What the page does

- **Cursors build it.** A team of cursors draws, types and drags every part into place, while one
  of them repairs the glitching name and logo. "Skip animation" or Escape jumps to the end.
- **It knows what I work on.** The big card is the project with the most commits in the last 30
  days. Numbers and releases come from GitHub.
- **A link for every video.** `?p=crocport` puts that project first.
- **English and German**, switched at the top.
- **Extras.** Pull past the bottom of the page for a slingshot. Tap the logo five times.
- **Calm if you want it.** With "reduce motion" turned on, the start animation does not play.

## Change the content

Everything on the page is in [`links.json`](links.json).

| You want to | Do this |
|---|---|
| Add a project | Add an entry to a group |
| Hide a link | Leave its `url` empty |
| Add German text | Use `bio_de`, `title_de`, `text_de`, `about_de` |
| Fill the window that opens on a tap | Set `color`, `about`, `shots`, `releases`, `website` |
| Pick an icon | `aim`, `code`, `camera`, `note`, `play`, `link`, or your own `logo` picture |

The name and first sentence in `index.html` should match `links.json`, because link previews read
the HTML.

## Commands

```sh
python scripts/set_video.py crocport   # the newest video is about this project (or: none)
python scripts/update_main.py          # pick the main project now (GitHub also does it daily)
python scripts/seo.py                  # run after changing links.json, for search and AI
```

## Files

| File | What is in it |
|---|---|
| `index.html`, `style.css` | The page and its look |
| `app.js` | Cards, languages, sharing, per-video links |
| `extras.js` | The cursors, the glitch and the logo easter egg |
| `fun.js` | The slingshot |
| `workshop.js` | The drawings in the corner |
| `background.js` | Stars and the hidden code |
| `live.js` | Fresh numbers from GitHub |
| `llms.txt`, `sitemap.xml`, `robots.txt` | For search engines and AI assistants |

## License

All rights reserved, see [LICENSE](LICENSE). You are welcome to look and learn, but please do not
copy the design, the code or the pictures.

The language logos in `assets/languages` come from [Devicon](https://github.com/devicons/devicon)
(MIT). Logos and game pictures belong to their owners.
