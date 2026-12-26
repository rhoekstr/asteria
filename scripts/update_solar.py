"""Rebuild web/data/solar.json and web/data/belt.csv from NASA/JPL. Standard library only.

Run it by hand, about once a year. Orbits this large and steady barely change, so it is not on a schedule. Apophis is the exception: Earth will bend its path in 2029.
It asks Horizons once for each moon, one request at a time, and JPL's small-body database for the rest.
With --check FILE it also saves positions that were kept out of the fit, for the tests.
"""
import argparse
import datetime as dt
import json
import math
import time
import urllib.parse
import urllib.request

import groups

ZERO = 2461400.5  # the page's day zero, 2026-12-26
MOONS = {"Phobos": (401, "Mars", .3189), "Deimos": (402, "Mars", 1.2624), "Io": (501, "Jupiter", 1.7691), "Europa": (502, "Jupiter", 3.5512),
         "Ganymede": (503, "Jupiter", 7.1546), "Callisto": (504, "Jupiter", 16.689), "Mimas": (601, "Saturn", .9424), "Enceladus": (602, "Saturn", 1.3702),
         "Tethys": (603, "Saturn", 1.8878), "Dione": (604, "Saturn", 2.7369), "Rhea": (605, "Saturn", 4.5182), "Titan": (606, "Saturn", 15.945),
         "Iapetus": (608, "Saturn", 79.32), "Miranda": (705, "Uranus", 1.4135), "Ariel": (701, "Uranus", 2.5204), "Umbriel": (702, "Uranus", 4.1442),
         "Titania": (703, "Uranus", 8.7059), "Oberon": (704, "Uranus", 13.463), "Triton": (801, "Neptune", 5.8769), "Charon": (901, "Pluto", 6.3872)}
CENTER = {"Mars": 499, "Jupiter": 599, "Saturn": 699, "Uranus": 799, "Neptune": 899, "Pluto": 999}
SMALL = {"Ceres": "1", "Pallas": "2", "Vesta": "4", "Hygiea": "10", "16 Psyche": "16", "Apophis": "99942", "Pluto": "134340", "Haumea": "136108",
         "Eris": "136199", "Makemake": "136472", "Quaoar": "50000", "Gonggong": "225088", "Sedna": "90377", "Halley's Comet": "1P"}
BELTS = [("b", "IMB,MBA,OMB", 900), ("t", "TJN", 140), ("k", "TNO", 220)]  # the brightest of each: main belt, Jupiter's Trojans, Kuiper belt


def get(url, q):
    with urllib.request.urlopen(url + "?" + urllib.parse.urlencode(q), timeout=90) as r:
        return r.read().decode()


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def cross(a, b):
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]


def one(a):
    n = math.sqrt(dot(a, a))
    return [x / n for x in a]


def track(number, center, days):
    """Where a moon is, as seen from the middle of its planet, on several days. Kilometers, ecliptic J2000."""
    q = {"format": "text", "COMMAND": f"'{number}'", "OBJ_DATA": "'NO'", "EPHEM_TYPE": "'VECTORS'", "CENTER": f"'500@{center}'", "VEC_TABLE": "'2'",
         "TLIST": " ".join(f"'{ZERO + d}'" for d in days), "OUT_UNITS": "'KM-D'", "CSV_FORMAT": "'YES'"}
    text = get("https://ssd.jpl.nasa.gov/api/horizons.api", q)
    if "$$SOE" not in text:
        raise ValueError("Horizons sent no position: " + text[-300:])
    rows = [[float(x) for x in line.split(",")[2:8]] for line in text.split("$$SOE")[1].split("$$EOE")[0].strip().splitlines()]
    if len(rows) != len(days):
        raise ValueError(f"Horizons sent {len(rows)} days, not {len(days)}")
    return rows


def circle(days, rows, period):
    """The steady circle that fits best: its size, two directions that span it, the angle on day zero and degrees a day."""
    up = one([sum(x) for x in zip(*(one(cross(r[:3], r[3:])) for r in rows))])
    u = one(cross([0, 1, 0], up))
    w = cross(up, u)
    size = sum(math.sqrt(dot(r[:3], r[:3])) for r in rows) / len(rows)
    rate, start = 360 / period, None
    for reach in (3, 12, 50, 200, 1e9):  # from days close together outward, so that no turn is miscounted
        near = [(d, math.degrees(math.atan2(dot(r[:3], w), dot(r[:3], u)))) for d, r in zip(days, rows) if d <= reach]
        guess = near[0][1] - rate * near[0][0] if start is None else start
        pts = [(d, a + 360 * round((guess + rate * d - a) / 360)) for d, a in near]
        md, ma = sum(d for d, _ in pts) / len(pts), sum(a for _, a in pts) / len(pts)
        rate = sum((d - md) * (a - ma) for d, a in pts) / sum((d - md) ** 2 for d, _ in pts)
        start = ma - rate * md
    return {"a": round(size), "u": [round(x, 5) for x in u], "w": [round(x, 5) for x in w], "at": round(start % 360, 2), "rate": round(rate, 7)}


def carry(ma, a, epoch):
    """The mean anomaly on the page's day zero."""
    return (float(ma) + .9856076686 / abs(float(a)) ** 1.5 * (ZERO - float(epoch))) % 360


def small(name):
    o = json.loads(get("https://ssd-api.jpl.nasa.gov/sbdb.api", {"sstr": name, "full-prec": "1"}))["orbit"]
    e = {x["name"]: float(x["value"]) for x in o["elements"] if x["value"] is not None}
    return [round(e["a"], 6), round(e["e"], 6), round(e["i"], 4), round(e["om"], 4), round(e["w"], 4), round(carry(e["ma"], e["a"], o["epoch"]), 4)]


def belt(classes, most):
    q = {"fields": "a,e,i,om,w,ma,epoch,H", "sb-class": classes, "sort": "H", "limit": most, "sb-cdata": json.dumps({"AND": ["H|DF", "e|LT|0.9"]})}
    return [(f"{float(a):.3f},{float(e):.3f},{float(i):.1f},{float(om):.0f},{float(w):.0f},{carry(ma, a, ep):.0f}")
            for a, e, i, om, w, ma, ep, _ in json.loads(get("https://ssd-api.jpl.nasa.gov/sbdb_query.api", q))["data"]]


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--check")
    p = p.parse_args()
    fit = [0, .1, .25, .5, .8, 1.3, 2.1, 3, 5, 8, 12, 19, 31, 50, 81, 120, 200, 290, 410, 530, 640, 760, 870, 990, 1100, 1213, 1330, 1460, 1590, 1710, 1825]
    kept = [7.3, 101.7, 333.3, 702.9, 1255.5, 1777.7]
    moons, check = {}, {}
    for name, (number, planet, period) in MOONS.items():
        rows = track(number, CENTER[planet], sorted(fit + kept))
        by = dict(zip(sorted(fit + kept), rows))
        moons[name] = {"of": planet, **circle(fit, [by[d] for d in fit], period)}
        check[name] = [[d, *(round(x) for x in by[d][:3])] for d in kept]
        time.sleep(1)
    worlds = {}
    for name, number in SMALL.items():
        worlds[name] = small(number)
        time.sleep(1)
    lines = ["a,e,i,node,peri,m,belt"]
    for letter, classes, most in BELTS:
        lines += [f"{x},{letter}" for x in belt(classes, most)]
        time.sleep(1)
    made = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d")
    out = {"made": made, "source": "NASA/JPL Horizons and Small-Body Database", "frame": "Ecliptic J2000. Kilometers and degrees for moons. AU and degrees for the rest, on 2026-12-26.", "moons": moons, "worlds": worlds}
    text = json.dumps(out, indent=1)
    (groups.WEB / "solar.json").write_text(text + "\n")
    (groups.WEB / "belt.csv").write_text("\n".join(lines) + "\n")
    if p.check:
        with open(p.check, "w") as f:
            json.dump(check, f)
    print(len(moons), "moons,", len(worlds), "small worlds,", len(lines) - 1, "dots")


if __name__ == "__main__":
    main()
