"""Refresh web/data/pictures.json: links to the newest pictures from a few satellites, and the newest day of NASA's daily maps. Standard library only.

It reads NASA's own news feeds, one for each satellite, once a day. It keeps addresses, titles and credits, never a picture.
A feed that fails, or has nothing that fits, leaves that satellite as it was.
"""
import datetime as dt
import email.utils
import html
import http.client
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request

import groups

FILE = groups.WEB / "pictures.json"
FEED = "https://science.nasa.gov/category/missions/{}/feed/"
HOST = "https://assets.science.nasa.gov/dynamicimage/"  # the only place pictures may come from. web/src/pictures.js and index.html name it too
MOST = 4  # pictures for one satellite, one from each article
OLD = 430  # days. A new article may use a picture taken long before, which is not recent
REST = 20  # hours between refreshes
# Each satellite's feed, and what its own pictures have in their address. Names like _oli2_20261213 say which camera took them.
FROM = {
    20580: ("hubble", r"/missions/hubble/"),
    49260: ("landsat-9", r"_oli2_\d{8}"),
    39084: ("landsat", r"_oli_\d{8}"),
    27424: ("aqua", r"_amo_\d{8}"),
    25867: ("chandra", r"/missions/chandra/"),
    58928: ("pace", r"_pace_\d{6}"),
    65053: ("nisar", r"_nisar_\d{8}"),
}
# The daily maps in web/src/pictures.js, by the part that comes from the satellite. A day still being made comes back as a small, nearly empty picture.
MAPS = "https://wvs.earthdata.nasa.gov/api/v1/snapshot?REQUEST=GetSnapshot&TIME={}&BBOX=-90,-180,90,180&CRS=EPSG:4326&LAYERS={}&FORMAT=image/jpeg&WIDTH=400&HEIGHT=200"
LAYERS = {
    27424: "MODIS_Aqua_CorrectedReflectance_TrueColor",
    54234: "VIIRS_NOAA21_CorrectedReflectance_TrueColor",
    58928: "OCI_PACE_Chlorophyll_a",
    39574: "IMERG_Precipitation_Rate",
    40376: "SMAP_L4_Analyzed_Surface_Soil_Moisture",
}
FULL = 17_000  # bytes. An empty map is under 1,000, half a day about 14,000 at most, and a whole one over 19,000
DRAWN = re.compile(r"artist|artwork|illustration|concept|diagram|animation|©|copyright", re.I)  # not something the satellite saw, or not free to use


def fetch(name):
    req = urllib.request.Request(FEED.format(name), headers={"User-Agent": "Asteria (asteria.awrylabs.com)"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read(20_000_000).decode("utf-8", "replace")


def weigh(layer, day):
    """How large one day's map is, in bytes."""
    req = urllib.request.Request(MAPS.format(day, layer), headers={"User-Agent": "Asteria (asteria.awrylabs.com)"})
    with urllib.request.urlopen(req, timeout=15) as r:
        return len(r.read(5_000_000))


def whole_day(layer, today, known):
    """The newest day with a whole map, from yesterday back. It stops at the day already known, so it asks for as little as it can.
    One that has not moved for ten days may have stopped for good, so it is asked less."""
    stuck = known and known < (today - dt.timedelta(days=10)).isoformat()
    for back in range(1, 5 if stuck else 11):
        day = (today - dt.timedelta(days=back)).isoformat()
        if day <= known:
            break
        if weigh(layer, day) >= FULL:
            return day
        time.sleep(1)
    if stuck:
        print(f"::warning::The newest whole map from {layer} is from {known}. The satellite may have stopped.")
    return known


def words(text, most=300):
    """Plain words, without tags, cut at the end of a sentence or a word if they run on."""
    text = re.sub(r"<!\[CDATA\[(.*?)\]\]>", r"\1", text, flags=re.S)
    text = " ".join(html.unescape(re.sub(r"<[^>]+>", " ", text)).split())
    if len(text) <= most:
        return text
    cut = text[:most]
    return cut[: cut.rfind(". ") + 1] or cut[: cut.rfind(" ")] + "…"


def inside(pattern, text):
    found = re.search(pattern, text, re.S)
    return found.group(1) if found else ""


def free(credit):
    """True if every part of a picture came from NASA. A part like "Radio: LOFAR" belongs to someone else, who may not allow this."""
    parts = [p for p in credit.split(";") if not re.match(r"\s*image processing", p, re.I)]
    return bool(parts) and all("NASA" in p for p in parts)


def picture(item, fits):
    """The first picture in one article that the satellite took itself, or None."""
    title, page = words(inside(r"<title>(.*?)</title>", item)), words(inside(r"<link>(.*?)</link>", item))
    if not title or not re.match(r"https://(science|www)\.nasa\.gov/", page):
        return None
    for part in item.split("<figure")[1:]:  # each picture, with the caption and credit that follow it
        image = inside(r"(<img[^>]*>)", part)
        src = html.unescape(inside(r'src="([^"]+)"', image)).split("?")[0]
        alt, caption = words(inside(r'alt="([^"]*)"', image)), words(inside(r"<figcaption(.*?)</figcaption>", part), 5000)
        credit = re.sub(r"\s*Release Date.*", "", words(inside(r'class="hds-credits">(.*?)</div>', part), 5000))
        credit = re.sub(r"^\s*(Image )?Credits?:\s*", "", credit, flags=re.I)
        if not credit and "/esd/eo/" in src:
            credit = "NASA Earth Observatory"
        if not (src.startswith(HOST) and re.search(fits, src) and len(alt) >= 10 and free(credit)) or DRAWN.search(caption + alt + credit) or "labeled" in src:
            continue
        day, taken = email.utils.parsedate_to_datetime(inside(r"<pubDate>(.*?)</pubDate>", item)).date(), re.search(r"_(20\d\d)(0[1-9]|1[0-2])", src)
        if taken and (day - dt.date(int(taken[1]), int(taken[2]), 1)).days > OLD:
            continue
        return {"title": title, "date": day.isoformat(), "alt": alt, "credit": words(credit, 160), "src": urllib.parse.quote(src, safe="/:%~,'") + "?w=800&h=800&fit=clip", "page": page}
    return None


def newest(feed, fits):
    found = {}
    for item in re.findall(r"<item>(.*?)</item>", feed, re.S):
        try:
            got = picture(item, fits)
        except (ValueError, TypeError):  # one odd article, such as a day that cannot be read
            continue
        if got:
            found.setdefault(got["src"], got)
    return sorted(found.values(), key=lambda p: p["date"], reverse=True)[:MOST]


def main():
    old = json.loads(FILE.read_text()) if FILE.exists() else {"updated": "2026-01-01T00:00:00Z", "of": {}}
    now = dt.datetime.now(dt.timezone.utc)
    hours = (now - dt.datetime.fromisoformat(old["updated"].replace("Z", "+00:00"))).total_seconds() / 3600
    if hours < REST:
        print(f"The pictures are {hours:.0f} hours old. Leaving NASA alone.")
        return
    of, fresh = dict(old["of"]), 0
    for num, (name, fits) in FROM.items():
        try:
            got = newest(fetch(name), fits)
        except (OSError, http.client.HTTPException, ValueError, TypeError) as e:
            print(f"::warning::No new pictures from {name}: {e}")
            got = []
        if got:
            of[str(num)], fresh = got, fresh + 1
        time.sleep(1)
    days = dict(old.get("days", {}))
    for num, layer in LAYERS.items():
        try:
            days[str(num)] = whole_day(layer, now.date(), days.get(str(num), ""))
        except (OSError, http.client.HTTPException) as e:
            print(f"::warning::No newer map from {layer}: {e}")
            if not isinstance(e, urllib.error.HTTPError):  # nobody answers there, so do not wait for the others as well
                break
    days = {num: day for num, day in days.items() if day}
    if not fresh and days == old.get("days", {}):
        raise SystemExit("No feed had pictures. Keeping the old file.")
    spare = FILE.with_suffix(".tmp")
    spare.write_text(json.dumps({"updated": now.strftime("%Y-%m-%dT%H:%M:%SZ") if fresh else old["updated"], "days": days, "of": of}, ensure_ascii=False, indent=1) + "\n")
    spare.replace(FILE)
    print(f"Pictures for {len(of)} satellites, {fresh} of them fresh")


if __name__ == "__main__":
    main()
