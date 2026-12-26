"""Write what search engines read, from links.json: plain links and structured data in
index.html, llms.txt, sitemap.xml and robots.txt. Run it after you change links.json."""
import json
import re
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = 'https://b1progame.github.io/'

data = json.loads((ROOT / 'links.json').read_text(encoding='utf-8'))
profile = data['profile']
groups = [(g['title'], [link for link in g['links'] if link.get('url')]) for g in data['groups']]
projects = [link for _, links in groups for link in links if link.get('about')]
social = [link['url'] for _, links in groups for link in links if not link.get('about')]

# The same links as plain HTML. The page replaces them as soon as its script runs.
plain = ['<div class="plain">']
for title, links in groups:
    if not links:
        continue
    plain.append(f'  <section><h2>{escape(title)}</h2><ul>')
    for link in links:
        text = link.get('about') or link.get('text', '')
        site = f' <a href="{escape(link["website"])}">{escape(link["title"])} website</a>' if link.get('website') else ''
        plain.append(f'    <li><a href="{escape(link["url"])}">{escape(link["title"])}</a> {escape(text)}{site}</li>')
    plain.append('  </ul></section>')
plain.append('</div>')

person = {'@type': 'Person', '@id': SITE + '#benji', 'name': profile['name'], 'alternateName': [profile['handle'], 'b1progame_code'],
          'url': SITE, 'image': SITE + profile['avatar'], 'description': profile['bio'], 'sameAs': social,
          'knowsAbout': profile.get('languages', [])}
graph = {'@context': 'https://schema.org', '@graph': [
    {'@type': 'WebSite', '@id': SITE + '#site', 'url': SITE, 'name': profile['handle'], 'inLanguage': ['en', 'de']},
    {'@type': 'ProfilePage', 'url': SITE, 'isPartOf': {'@id': SITE + '#site'}, 'mainEntity': person},
    {'@type': 'ItemList', 'name': 'Projects', 'itemListElement': [
        {'@type': 'ListItem', 'position': i, 'name': p['title'], 'description': p['about'], 'url': p.get('website') or p['url']}
        for i, p in enumerate(projects, 1)]},
]}
ld = json.dumps(graph, ensure_ascii=False, indent=1).replace('<', '\\u003c')

page = (ROOT / 'index.html').read_text(encoding='utf-8')
for name, block in (('data', f'<script type="application/ld+json">\n{ld}\n  </script>'), ('links', '\n'.join(plain))):
    pattern = re.compile(f'(<!-- seo:{name} -->).*?(<!-- /seo:{name} -->)', re.S)
    page, found = pattern.subn(lambda m: f'{m[1]}\n  {block}\n  {m[2]}', page)
    if not found:
        raise SystemExit(f'index.html has no seo:{name} markers')
(ROOT / 'index.html').write_text(page, encoding='utf-8', newline='\n')

# A plain summary for AI assistants, in the llms.txt format.
text = [f'# {profile["name"]} ({profile["handle"]})', '', f'> {profile["bio"]}', '',
        f'{profile["handle"]} is {profile["name"]} on GitHub and b1progame_code on Instagram. '
        f'Programming languages: {", ".join(profile.get("languages", []))}.']
for title, links in groups:
    if not links:
        continue
    text += ['', f'## {title}', '']
    for link in links:
        site = f' Website: {link["website"]}' if link.get('website') else ''
        text.append(f'- [{link["title"]}]({link["url"]}): {link.get("about") or link.get("text", "")}{site}')
(ROOT / 'llms.txt').write_text('\n'.join(text) + '\n', encoding='utf-8', newline='\n')

urls = [SITE] + [p['website'] for p in projects if (p.get('website') or '').startswith(SITE)]
(ROOT / 'sitemap.xml').write_text(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + ''.join(f'  <url><loc>{u}</loc></url>\n' for u in urls) + '</urlset>\n', encoding='utf-8', newline='\n')
(ROOT / 'robots.txt').write_text(f'# Everyone may read this page, search engines and AI assistants too.\nUser-agent: *\nAllow: /\n\nSitemap: {SITE}sitemap.xml\n', encoding='utf-8', newline='\n')
print(f'{len(projects)} projects, {len(urls)} pages in the sitemap')
