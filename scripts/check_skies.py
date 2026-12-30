"""Ask NASA/JPL Horizons where things stand in the sky of other worlds, for tests/skies.test.js. Standard library only.

Run it by hand, only when the sums in stand.js change. It asks one thing at a time and writes tests/fixtures/skies.json.
What the file already has is not asked for again, so delete the file to start over.
"""
import json
import time
import urllib.parse
import urllib.request

ZERO = 2461400.5  # the page's day zero, 2026-12-26
DAYS = [0, .37, 1.9, 5.25, 11.6, 48.3, 200.7]
# a world: its number, a point on it (degrees north, degrees east) and what to look for from there
FROM = {"Moon": (301, 20.19, 30.77, {"Earth": 399, "Sun": 10, "Jupiter": 599}), "Mars": (499, 18.4, 77.5, {"Phobos": 401, "Deimos": 402, "Sun": 10, "Earth": 399}),
        "Io": (501, 20, 58, {"Jupiter": 599, "Europa": 502, "Sun": 10}), "Enceladus": (602, 20, 50, {"Saturn": 699, "Titan": 606, "Sun": 10}),
        "Mercury": (199, 20, 0, {"Sun": 10}), "Venus": (299, 20, 0, {"Sun": 10}), "Pluto": (999, 20, 40, {"Charon": 901, "Sun": 10}),
        "Triton": (801, 20, 60, {"Neptune": 899, "Sun": 10}), "Titania": (703, 20, 60, {"Uranus": 799, "Sun": 10})}
WEST = {199, 499, 501, 602}  # Horizons counts longitude to the west here, so a point to the east is a negative number


def look(center, lat, lon, target):
    q = {"format": "text", "COMMAND": f"'{target}'", "OBJ_DATA": "'NO'", "EPHEM_TYPE": "'OBSERVER'", "CENTER": f"'coord@{center}'", "COORD_TYPE": "'GEODETIC'",
         "SITE_COORD": f"'{-lon if center in WEST else lon},{lat},0'", "QUANTITIES": "'4,13'", "TLIST": " ".join(f"'{ZERO + d}'" for d in DAYS), "CSV_FORMAT": "'YES'", "ANG_FORMAT": "'DEG'"}
    with urllib.request.urlopen("https://ssd.jpl.nasa.gov/api/horizons.api?" + urllib.parse.urlencode(q), timeout=90) as r:
        text = r.read().decode()
    if "$$SOE" not in text:
        raise ValueError("Horizons sent no position: " + text[-400:])
    out = []
    for line in text.split("$$SOE")[1].split("$$EOE")[0].strip().splitlines():
        numbers = []
        for x in line.split(",")[1:]:
            try:
                numbers.append(float(x))
            except ValueError:
                pass
        az, el, wide = numbers[:3]
        out.append([round(az, 2), round(el, 2), round(wide / 3600, 4)])
    return out


if __name__ == "__main__":
    try:
        with open("tests/fixtures/skies.json") as f:
            found = json.load(f)["from"]
    except FileNotFoundError:
        found = {}
    for world, (center, lat, lon, targets) in FROM.items():
        found.setdefault(world, {"lat": lat, "lon": lon, "see": {}})
        for name, number in targets.items():
            if name in found[world]["see"]:
                continue
            try:
                found[world]["see"][name] = look(center, lat, lon, number)
            except ValueError as e:
                print(world, name, e)
            time.sleep(1)
    with open("tests/fixtures/skies.json", "w") as f:
        json.dump({"source": "NASA/JPL Horizons, azimuth, elevation and width in degrees", "days": DAYS, "from": found}, f, separators=(",", ":"))
