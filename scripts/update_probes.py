"""Refresh web/data/probes.json from NASA/JPL Horizons. Standard library only. Once a week is plenty.

Horizons asks people to send one request at a time.
"""
import argparse
import datetime as dt
import json
import math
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
    state = [round(float(x), 7) for x in line.replace("\n", " ").split(",")[2:8]]
    if len(state) != 6 or not all(math.isfinite(x) for x in state):
        raise ValueError("Horizons sent a line we cannot read: " + line[:200])
    return state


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
    same = set(old["probes"]) == set(PROBES)  # a new probe needs a position now, not next week
    age = (midnight - dt.datetime.fromisoformat(old["epoch"].replace("Z", ""))).days
    if same and age < a.if_older:
        print(f"Probe positions are {age} days old. Nothing to do.")
        return
    out, behind = {}, {}
    for name, number in PROBES.items():
        try:
            out[name] = ask(number, julian)  # no answer at all stops here, and the old file stays
        except ValueError as e:  # an answer without a position: this probe keeps its last one, with its own date
            if name not in old["probes"]:
                raise
            print(f"Warning: {name} keeps its old position. {e}")
            out[name], behind[name] = old["probes"][name], old.get("behind", {}).get(name, old["epoch"])
        time.sleep(1)
    if len(behind) == len(PROBES):
        raise SystemExit("Horizons sent no positions at all. Keeping the old file.")
    old.update(epoch=midnight.strftime("%Y-%m-%dT00:00:00Z"), behind=behind, probes=out)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(old, indent=1) + "\n")
    tmp.replace(path)
    print(len(out) - len(behind), "probes updated")


if __name__ == "__main__":
    main()
