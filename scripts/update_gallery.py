"""Rebuild web/data/gallery.json: links to pictures of planets, moons and other worlds. Standard library only. Run by hand, about once a year.

It asks NASA's image library what it has of each world, one question at a time, which takes about three minutes.
It keeps numbers, titles and credits, never a picture. Look through the result before you publish it, because the library's labels are not always right.
"""
import datetime as dt
import json
import re
import time
import urllib.parse
import urllib.request

import groups
from update_pictures import words

FILE = groups.WEB / "gallery.json"
ASK = "https://images-api.nasa.gov/search?"
HOME = "https://images-assets.nasa.gov/image/"  # the only place these may come from. web/src/pictures.js and index.html name it too
MOST = 24  # pictures for one world, so that the file stays small

# The one everybody should see first, chosen by hand.
ICON = {
    "Sun": "PIA18167", "Mercury": "PIA11245", "Venus": "PIA00104", "Earth": "as17-148-22727", "Mars": "PIA00407", "Jupiter": "PIA04866", "Saturn": "PIA11141",
    "Uranus": "PIA18182", "Neptune": "PIA01492", "Moon": "PIA00405", "Phobos": "PIA10368", "Deimos": "PIA11826", "Io": "PIA02308", "Europa": "PIA19048",
    "Ganymede": "PIA00716", "Callisto": "PIA03456", "Mimas": "PIA12570", "Enceladus": "PIA06254", "Tethys": "PIA07738", "Dione": "PIA12674", "Rhea": "PIA07763",
    "Titan": "PIA20016", "Iapetus": "PIA08384", "Miranda": "PIA18185", "Ariel": "PIA00041", "Umbriel": "PIA00040", "Titania": "PIA00036", "Oberon": "PIA00034",
    "Triton": "PIA00317", "Charon": "PIA19968", "Ceres": "PIA21906", "Pluto": "PIA19952", "Vesta": "PIA15678",
    "Andromeda": "PIA04921", "Triangulum": "PIA03033", "Large Magellanic Cloud": "PIA07137", "Small Magellanic Cloud": "PIA16884", "Orion Nebula": "PIA01322", "Pleiades": "PIA09262", "Milky Way": "iss074e0521637",
}
# Worlds with so many pictures that the first 300 are a poor sample. These find the good ones.
MORE = {
    "Mars": [{"title": t, "keywords": "Mars"} for t in ("Mars Hubble", "Valles Marineris", "Olympus Mons", "dunes", "polar cap", "Gale Crater", "sunset", "avalanche", "dust devil", "Victoria Crater", "Mars Viking")],
    "Earth": [{"title": "Earth", "keywords": "Galileo"}, {"title": "Earthrise"}, {"title": "Pale Blue Dot"}, {"title": "Earth and Moon"}, {"title": "Earth from", "center": "JPL"}, {"title": "Earth horizon", "center": "JSC"}],
    "Jupiter": [{"title": "Jupiter", "keywords": k} for k in ("Juno", "Voyager", "Hubble Space Telescope", "Cassini-Huygens")] + [{"title": "Great Red Spot"}],
}
LEFT_OUT = set()  # looked at, and not what the label says
FAR = {"Andromeda", "Triangulum", "Large Magellanic Cloud", "Small Magellanic Cloud", "Orion Nebula", "Pleiades", "Milky Way"}  # the library has few of these, so they are found by title
# Better words where the library's own title is a number, or lost some.
TITLES = {"PIA01492": "Neptune and its Great Dark Spot", "PIA12570": "Mimas and its giant crater", "PIA00104": "Venus by radar, through its clouds", "as17-148-22727": "The Blue Marble, from Apollo 17"}
# Everyone whose name may be in a credit: the teams that run NASA's cameras. Anyone else may have rules of their own.
TEAMS = {
    "nasa", "jpl", "jpl-caltech", "caltech", "caltech-jpl", "nasa-jpl", "gsfc", "goddard space flight center", "ames", "ames research center", "arc", "larc", "msfc", "jsc", "ksc", "johnson space center",
    "space science institute", "ssi", "university of arizona", "univ. of arizona", "ua", "lpl", "arizona state university", "asu", "cornell", "cornell university", "ucla", "mps", "dlr", "ida", "psi", "asi", "usgs", "u.s. geological survey",
    "johns hopkins university applied physics laboratory", "jhuapl", "apl", "jhu", "carnegie institution of washington", "southwest research institute", "swri", "lunar & planetary institute", "lunar and planetary institute", "lpi",
    "stsci", "cxc", "aura", "malin space science systems", "msss", "brown university", "brown univ.", "brown", "northwestern university", "university of iowa", "solar dynamics observatory", "sdo", "aia", "hmi", "university of colorado", "seti institute",
    "misr team", "larc", "usgs astrogeology science center", "universities space research association", "usra", "inaf", "texas a&m", "texas a&m univ.", "university of maryland", "umd", "university of idaho", "lowell observatory",
}
# Not a picture of the world itself: drawings, charts, maps, and pairs made for colored glasses.
NOT = re.compile(r"artist|artwork|concept|illustrat|diagram|chart|graph\b|graphic|plot\b|animat|movie|video|simulat|model|\bmaps?\b|mosaic map|atlas|anaglyph|stereo|3-?D|spectr|infographic|poster|logo|globes|"
                 r"interior of|cutaway|montage|\bNIMS\b|navigation|test (photo|image)|planned|flyby (path|geometry)|wavelengths|sibling|brother|comparison|compared|annotated|labeled|timeline|orbits? of|trajectory|landing site|rover|helicopter|lander|spacecraft in|engineer|clean ?room|launch|quadrangle|topograph|elevation|gravity|temperature|quiz|"
                 r"©|copyright|creative commons|\bCC\b", re.I)


def ask(**q):
    req = urllib.request.Request(ASK + urllib.parse.urlencode({"media_type": "image", "page_size": 100, **q}), headers={"User-Agent": "Asteria (asteria.awrylabs.com)"})
    with urllib.request.urlopen(req, timeout=60) as r:
        got = json.load(r)["collection"]
    time.sleep(1)
    return got["items"], got["metadata"]["total_hits"]


def free(credit):
    """True if everyone named in the credit is on the list."""
    names = [" ".join(p.split()).strip(" .").lower() for p in re.split(r"[/;,]", credit)]
    return "nasa" in " ".join(names) and all(n in TEAMS for n in names if n)


def size(item):
    """The address, width and height of the version about 640 across, if the picture is large enough and not a long strip."""
    links = {m[1]: x for x in item.get("links") or [] if (m := re.search(r"~(\w+)\.(jpe?g|png)$", x["href"]))}
    small, sized = links.get("small") or links.get("thumb"), [(x["width"], x["height"]) for x in links.values() if x.get("width") and x.get("height")]
    if not small or not sized or not small["href"].startswith(HOME):
        return None
    w, h = max(sized)
    return (small["href"], small.get("width") or w, small.get("height") or h) if min(w, h) >= 300 and .5 <= w / h <= 2.1 else None


def entry(item, world, chosen=False):
    """What the page needs to know about one picture, or None if it does not fit."""
    d = item["data"][0]
    title, text, credit = TITLES.get(d["nasa_id"]) or words(d.get("title", "")), words(re.sub(r"<br ?/?>", " ", d.get("description", "")), 5000), words(d.get("secondary_creator") or ("NASA" if d.get("center") == "JSC" else ""), 160)
    found = size(item)
    if not (title and found):
        return None
    src, w, h = found
    if not chosen and (not free(credit) or NOT.search(title) or NOT.search(text[:400]) or world.lower() not in (title + text[:300]).lower()):
        return None
    alt = words(re.sub(r"^(Click (on|here)[^.]*\.|Figure \d[^.]*\.|Full[- ]resolution[^.]*\.)\s*", "", text), 220)
    if len(alt) < 25:
        alt = f"{world}: {title}"
    return {"id": d["nasa_id"], "title": title, "date": d["date_created"][:10], "alt": alt, "credit": credit, "file": src.rsplit("/", 1)[1], "w": w, "h": h}


def spread(found, most):
    """An even pick from the whole list, so that one long series does not crowd out the rest."""
    return found if len(found) <= most else [found[int(i * len(found) / most)] for i in range(most)]


def candidates(name):
    """Everything the library labels as this world, best matches first. A long list is cut at 300."""
    if name in FAR:
        return ask(title=name)[0]
    if name in MORE:
        return [i for q in MORE[name] for i in ask(**q)[0][:12]]
    got, page = [], 1
    while page <= 3:
        items, total = ask(keywords=name, center="JPL", page=page)
        got += [i for i in items if (i["data"][0].get("keywords") or [""])[0].strip().lower() == name.lower()]
        if page * 100 >= total:
            break
        page += 1
    return got


def world(name, number):
    icon = next((e for i in ask(nasa_id=number)[0] if i["data"][0]["nasa_id"] == number and (e := entry(i, name, True))), None)
    if not icon:
        raise SystemExit(f"{name}: {number} is not there, or is too small")
    found, titles = [], {icon["title"]}
    for i in candidates(name):
        e = i["data"][0]["nasa_id"] != number and entry(i, name)
        if e and e["title"] not in titles:
            titles.add(e["title"])
            found.append(e)
    named = [e for e in found if name.lower() in e["title"].lower()]  # these mostly show the world, not one small patch of it
    pool = spread(named, MOST - 1)
    pool += spread([e for e in found if e not in named], MOST - 1 - len(pool))
    return [icon] + [e for e in pool if e["id"] not in LEFT_OUT]


def main():
    of = {}
    for name, number in ICON.items():
        of[name] = world(name, number)
        print(f"{name}: {len(of[name])}")
    FILE.write_text(json.dumps({"checked": dt.date.today().isoformat(), "of": of}, ensure_ascii=False, separators=(",", ":")).replace('{"id"', '\n{"id"') + "\n")


if __name__ == "__main__":
    main()
