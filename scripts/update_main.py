"""Writes main.json: the listed project with the most commits in the last 30 days.

Runs on GitHub once a day (.github/workflows/main-project.yml). By hand:
    python scripts/update_main.py
"""
import json
import os
import re
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REPO_URL = re.compile(r"^https://github\.com/([\w.-]+)/([\w.-]+)/?$")


def get(path):
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "link-page"}
    if os.environ.get("GITHUB_TOKEN"):
        headers["Authorization"] = "Bearer " + os.environ["GITHUB_TOKEN"]
    request = urllib.request.Request("https://api.github.com/" + path, headers=headers)
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.load(response)


def commits_since(repo, since):
    total = 0
    for page in range(1, 11):
        found = len(get(f"repos/{repo}/commits?since={since}&per_page=100&page={page}"))
        total += found
        if found < 100:
            break
    return total


def latest_release(repo):
    try:
        return get(f"repos/{repo}/releases/latest")
    except urllib.error.HTTPError as error:
        if error.code != 404:  # 404 means there is no release yet
            raise
        return None


def main():
    links = json.loads((ROOT / "links.json").read_text(encoding="utf-8"))
    since = (datetime.now(timezone.utc) - timedelta(days=30)).strftime("%Y-%m-%dT%H:%M:%SZ")
    counts, releases = {}, []
    for group in links["groups"]:
        for link in group["links"]:
            match = REPO_URL.match(link["url"])
            if not match:
                continue
            repo = "/".join(match.groups())
            release = latest_release(repo)
            counts[link["url"]] = (commits_since(repo, since), repo, release)
            if release:
                releases.append({"title": link["title"], "version": release["tag_name"],
                                 "date": release["published_at"], "url": release["html_url"]})

    url, (commits, repo, release) = max(counts.items(), key=lambda item: item[1][0])
    download = next((a["browser_download_url"] for a in (release or {}).get("assets", [])
                     if a["name"].lower().endswith(".exe")), "")
    result = {
        "url": url,
        "commits": commits,
        "download": download,
        "website": get(f"repos/{repo}").get("homepage") or "",
        "total": sum(item[0] for item in counts.values()),
        "releases": sorted(releases, key=lambda r: r["date"], reverse=True)[:4],
    }
    (ROOT / "main.json").write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(result)


if __name__ == "__main__":
    main()
