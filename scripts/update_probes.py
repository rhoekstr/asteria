"""Refresh web/data/probes.json from NASA/JPL Horizons. Standard library only. Once a week is plenty.

Horizons asks people to send one request at a time.
"""
import argparse
import datetime as dt
import json
import time
import urllib.parse
import urllib.request

import groups

PROBES = {"Voyager 1": -31, "Voyager 2": -32, "Pioneer 10": -23, "Pioneer 11": -24, "New Horizons": -98, "Lucy": -49, "Psyche": -255,
          "Europa Clipper": -159, "JUICE": -28, "Parker Solar Probe": -96, "Starman's Tesla": -143205}


def parse(text):
    """The position and velocity from the one data line between the $$SOE and $$EOE marks."""
    if "$$SOE" not in text:
        raise ValueError("Horizons sent no position: " + text[-300:])
    line = text.split("$$SOE")[1].split("$$EOE")[0]
    return [round(float(x), 7) for x in line.replace("\n", " ").split(",")[2:8]]


def ask(number, day):
    q = {"format": "text", "COMMAND": f"'{number}'", "OBJ_DATA": "'NO'", "EPHEM_TYPE": "'VECTORS'", "CENTER": "'500@10'",
         "TLIST": f"'{day}'", "VEC_TABLE": "'2'", "OUT_UNITS": "'AU-D'", "CSV_FORMAT": "'YES'"}
    with urllib.request.urlopen("https://ssd.jpl.nasa.gov/api/horizons.api?" + urllib.parse.urlencode(q), timeout=90) as r:
        return parse(r.read().decode())


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--if-older", type=int, default=0, help="do nothing unless the file is at least this many days old")
    a = a.parse_args()
    midnight = dt.datetime.combine(dt.datetime.now(dt.timezone.utc).date(), dt.time())
    julian = (midnight - dt.datetime(2000, 1, 1, 12)).total_seconds() / 86400 + 2451545
    path = groups.WEB / "probes.json"
    old = json.loads(path.read_text())
    age = (midnight - dt.datetime.fromisoformat(old["epoch"].replace("Z", ""))).days
    if age < a.if_older:
        print(f"Probe positions are {age} days old. Nothing to do.")
        return
    out = {}
    for name, number in PROBES.items():
        out[name] = ask(number, julian)  # any failure stops here, and the old file stays
        time.sleep(1)
    old.update(epoch=midnight.strftime("%Y-%m-%dT00:00:00Z"), probes=out)
    path.write_text(json.dumps(old, indent=1) + "\n")
    print(len(out), "probes updated")


if __name__ == "__main__":
    main()
