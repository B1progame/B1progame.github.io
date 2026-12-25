"""Set the project of the newest video: python scripts/set_video.py crocport  (or: none)"""
import json
import re
import sys
from pathlib import Path

file = Path(__file__).resolve().parent.parent / "links.json"
text = file.read_text(encoding="utf-8")
slug = lambda name: re.sub(r"[^a-z0-9]", "", name.lower())
projects = {slug(l["title"]): l["title"] for g in json.loads(text)["groups"] for l in g["links"] if l.get("about")}
wanted = slug(sys.argv[1]) if len(sys.argv) == 2 else ""
if wanted != "none" and wanted not in projects:
    sys.exit("Use one of: none, " + ", ".join(projects))
value = "" if wanted == "none" else wanted
text, count = re.subn(r'"latest": "[^"]*"', f'"latest": "{value}"', text, count=1)
if not count:
    sys.exit('links.json has no "latest" line')
file.write_text(text, encoding="utf-8", newline="\n")
print(f"Newest video: {projects.get(value, 'none')}")
if value:
    print(f"Link for this video: https://b1progame.github.io/?p={value}")
