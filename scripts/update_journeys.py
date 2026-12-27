"""Rebuild web/data/journeys.json: the way each probe has come since launch, and what it flew past. Standard library only.

Run it by hand, after a flyby or about once a year. The past does not change, so it is not on a schedule.
It asks NASA/JPL Horizons for one path at a time, then for the closest approach to each planet. About 40 requests, one after another.
"""
import datetime as dt
import json
import time
import urllib.parse
import urllib.request

import groups
from update_probes import PROBES

LAUNCHED = {"Voyager 1": "1977-09-05", "Voyager 2": "1977-08-20", "Pioneer 10": "1972-03-03", "Pioneer 11": "1973-04-06", "New Horizons": "2006-01-19", "Lucy": "2021-10-16",
            "Psyche": "2023-10-13", "Europa Clipper": "2024-10-14", "JUICE": "2023-04-14", "Parker Solar Probe": "2018-08-12", "Starman's Tesla": "2018-02-06"}
# The month is enough: the day is worked out from the path itself. A full date is a small world that Horizons cannot be asked about this way.
PASSED = {"Voyager 1": [("Jupiter", "1979-03"), ("Saturn", "1980-11")], "Voyager 2": [("Jupiter", "1979-07"), ("Saturn", "1981-08"), ("Uranus", "1986-01"), ("Neptune", "1989-08")],
          "Pioneer 10": [("Jupiter", "1973-12")], "Pioneer 11": [("Jupiter", "1974-12"), ("Saturn", "1979-09")],
          "New Horizons": [("Jupiter", "2007-02"), ("Pluto", "2015-07"), ("Arrokoth", "2019-01-01")],
          "Lucy": [("Earth", "2022-10"), ("Dinkinesh", "2023-11-01"), ("Earth", "2024-12"), ("Donaldjohanson", "2025-04-20")], "Psyche": [("Mars", "2026-05")],
          "Europa Clipper": [("Mars", "2025-03"), ("Earth", "2026-12")], "JUICE": [("Earth", "2024-08"), ("Venus", "2025-08"), ("Earth", "2026-09")],
          "Parker Solar Probe": [("Venus", m) for m in ("2018-10", "2019-12", "2020-07", "2021-02", "2021-10", "2023-08", "2024-11")]}
PLANETS = {"Venus": 299, "Earth": 399, "Mars": 499, "Jupiter": 599, "Saturn": 699, "Uranus": 799, "Neptune": 899, "Pluto": 999}
ZERO = dt.datetime(2026, 12, 26)
NEAR = 3e6  # km. Farther off than this is not a flyby


def ask(number, center, start, stop, step, units):
    """Rows of (time, x, y, z) for a probe as seen from a center."""
    q = {"format": "text", "COMMAND": f"'{number}'", "OBJ_DATA": "'NO'", "EPHEM_TYPE": "'VECTORS'", "CENTER": f"'500@{center}'", "START_TIME": f"'{start:%Y-%m-%d %H:%M}'",
         "STOP_TIME": f"'{stop:%Y-%m-%d %H:%M}'", "STEP_SIZE": f"'{step}'", "VEC_TABLE": "'1'", "OUT_UNITS": f"'{units}'", "CSV_FORMAT": "'YES'"}
    with urllib.request.urlopen("https://ssd.jpl.nasa.gov/api/horizons.api?" + urllib.parse.urlencode(q), timeout=120) as r:
        text = r.read().decode()
    time.sleep(1)
    if "$$SOE" not in text:
        raise ValueError("Horizons sent no path: " + text[-300:])
    rows = [line.split(",") for line in text.split("$$SOE")[1].split("$$EOE")[0].strip().splitlines()]
    return [(dt.datetime(2000, 1, 1, 12) + dt.timedelta(days=float(r[0]) - 2451545), *map(float, r[2:5])) for r in rows]


def closest(number, planet, month):
    start = dt.datetime.strptime(month, "%Y-%m") - dt.timedelta(days=2)
    rows = ask(number, PLANETS[planet], start, start + dt.timedelta(days=35), "10m", "KM-S")
    when, *at = min(rows, key=lambda r: r[1] ** 2 + r[2] ** 2 + r[3] ** 2)
    far = sum(x * x for x in at) ** .5
    if far > NEAR:
        raise ValueError(f"No flyby of {planet} in {month}: the closest it came was {far:,.0f} km")
    return f"{when:%Y-%m-%d}"


def thin(p, slack):
    """Leave out points that a straight line between their neighbors would hit anyway."""
    keep, todo = {0, len(p) - 1}, [(0, len(p) - 1)]
    while todo:
        a, b = todo.pop()
        (_, ax, ay), (_, bx, by) = p[a], p[b]
        n = ((bx - ax) ** 2 + (by - ay) ** 2) ** .5 or 1e-9
        worst, off = max(((i, abs((bx - ax) * (ay - p[i][2]) - (ax - p[i][1]) * (by - ay)) / n if n > 1e-6 else abs(p[i][1] - ax) + abs(p[i][2] - ay)) for i in range(a + 1, b)), key=lambda t: t[1], default=(0, 0))
        if off > slack * max(.3, (p[worst][1] ** 2 + p[worst][2] ** 2) ** .5):
            keep.add(worst)
            todo += [(a, worst), (worst, b)]
    return [p[i] for i in sorted(keep)]


def main():
    now, out = dt.datetime.now(dt.timezone.utc).replace(tzinfo=None), {}
    for name, number in PROBES.items():
        start = dt.datetime.fromisoformat(LAUNCHED[name]) + dt.timedelta(days=2)
        rows = ask(number, 10, start, now, "2d" if name == "Parker Solar Probe" else "5d", "AU-D")
        path = thin([((t - ZERO).days, round(x, 3), round(y, 3)) for t, x, y, z in rows], .005)
        stops = [[what, when if len(when) > 7 else closest(number, what, when)] for what, when in PASSED.get(name, [])]
        out[name] = {"from": LAUNCHED[name], "stops": stops, "path": path}
        print(name, len(rows), "->", len(path), stops)
    text = json.dumps({"source": "NASA/JPL Horizons, seen from above the Sun's north. Days from 2026-12-26, then AU.", "checked": f"{now:%Y-%m-%d}", "probes": out}, separators=(",", ":"))
    (groups.WEB / "journeys.json").write_text(text.replace('"from"', '\n"from"') + "\n")


if __name__ == "__main__":
    main()
