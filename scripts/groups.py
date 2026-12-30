"""Which satellites belong to which topic. Plain rules on names and numbers, no outside packages."""
import json
import pathlib
import re

WEB = pathlib.Path(__file__).resolve().parent.parent / "web" / "data"
_TEXT = json.loads((WEB / "stories.json").read_text())
STORIES = {int(k) for k in _TEXT["satellites"]}
HIGHLIGHTS = set(_TEXT["highlights"])
OPEN = {int(k) for k, u in _TEXT["useful"].items() if u.get("gives")}  # their pictures or data are there for anyone
STATIONS = {25544, 48274}
WEATHER = re.compile(r"(GOES \d|NOAA \d|METOP|METEOSAT|MTG|HIMAWARI|METEOR-M|FENGYUN|ELEKTRO|ARKTIKA|INSAT-3D|GEO-KOMPSAT-2A|DMSP|SUOMI|EWS)")
PART_OF_STATION = re.compile(r"(ISS|CSS)\b")
VISITOR = re.compile(r"(SHENZHOU|SOYUZ-MS|SZ-\d+$|CREW DRAGON|TIANZHOU|PROGRESS|DRAGON|CYGNUS)")


def topics(num, name, mean_motion, eccentricity, ndot, launched, recent, gps, visitor=False):
    """Return the letters of every topic this satellite belongs to. Empty means it is only in the crowd."""
    out = ""
    if num in gps:  # CelesTrak's list of working GPS satellites; retired ones share the same names
        out += "g"
    if name.startswith("GLOBALSTAR"):
        out += "p"
    if WEATHER.match(name):
        out += "w"
    a = (398600.4418 / (mean_motion * 2 * 3.141592653589793 / 86400) ** 2) ** (1 / 3)
    lowest = a * (1 - eccentricity) - 6378.137
    # Low and sinking. New launches are skipped because they start low and climb.
    if lowest < 260 and ndot > 0 and launched and launched < recent and num not in STATIONS and not visitor:
        out += "f"
    if num in STORIES:
        out += "h"
    if num in OPEN:
        out += "d"
    return out


def crowd_kind(name):
    if name.startswith("STARLINK"):
        return "s"
    return "o"
