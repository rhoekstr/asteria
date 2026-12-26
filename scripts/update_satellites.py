"""Refresh web/data/core.csv, crowd.csv, fell.json and updated.json from CelesTrak. Standard library only.

Run a few times a day at most. CelesTrak updates every two hours and blocks people who ask more often.
Uses the CSV form, because the old two-line form ran out of catalog numbers in July 2026.
If anything looks wrong it stops and leaves the old files alone.
"""
import argparse
import csv
import datetime as dt
import io
import json
import pathlib
import time
import urllib.request

import groups

BASE = "https://celestrak.org"
DATA = groups.WEB
ZERO = dt.datetime(2026, 12, 26)  # day zero, shared with web/src/orbit.js
HEAD = "id,name,epoch,inc,raan,ecc,argp,ma,mm,ndot".split(",")
FEWEST = 10000  # far fewer than this means a bad download


def fetch(path, local):
    if local:
        return (pathlib.Path(local) / path.split("/")[-1].replace("?", "_").replace("&", "_").replace("=", "-")).read_text()
    req = urllib.request.Request(BASE + path, headers={"User-Agent": "Asteria (asteria.awrylabs.com)"})
    with urllib.request.urlopen(req, timeout=90) as r:
        text = r.read().decode("utf-8")
    time.sleep(2)
    return text


def read(text):
    if not text.startswith("OBJECT_NAME"):
        raise ValueError("CelesTrak did not send orbit data: " + text[:120])
    return {int(r["NORAD_CAT_ID"]): r for r in csv.DictReader(io.StringIO(text))}


def row(r):
    epoch = (dt.datetime.fromisoformat(r["EPOCH"]) - ZERO).total_seconds() / 86400
    f = lambda k, n: round(float(r[k]), n)
    ndot = float(r["MEAN_MOTION_DOT"])
    return [int(r["NORAD_CAT_ID"]), r["OBJECT_NAME"].replace(",", " ").replace(" [DTC]", "").strip(), round(epoch, 5), f("INCLINATION", 3), f("RA_OF_ASC_NODE", 3),
            f("ECCENTRICITY", 6), f("ARG_OF_PERICENTER", 3), f("MEAN_ANOMALY", 3), f("MEAN_MOTION", 7), f"{ndot:.8f}".rstrip("0") if abs(ndot) > 1e-7 else 0]


def old_rows():
    """Yesterday's rows for the historic satellites, in case one request fails."""
    with open(DATA / "core.csv", newline="") as f:
        return {int(r["id"]): r for r in csv.DictReader(f)}


def came_down(catalog, today, days=21, most=8):
    """What fell back recently, newest first. Loose fragments are left out."""
    since = (today - dt.timedelta(days=days)).isoformat()
    rows = [r for r in catalog.values() if since <= r["DECAY_DATE"] <= today.isoformat() and r["OBJECT_TYPE"] in ("PAY", "R/B") and not r["OBJECT_NAME"].startswith("OBJECT ")]
    rows.sort(key=lambda r: (r["DECAY_DATE"], int(r["NORAD_CAT_ID"])), reverse=True)
    return [{"name": r["OBJECT_NAME"], "kind": "rocket" if r["OBJECT_TYPE"] == "R/B" else "satellite", "date": r["DECAY_DATE"], "launched": r["LAUNCH_DATE"]} for r in rows[:most]]


def write(path, head, rows):
    tmp = path.with_suffix(".tmp")
    with open(tmp, "w", newline="") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(head)
        w.writerows(rows)
    tmp.replace(path)


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--local", help="folder of saved downloads, for testing")
    a = a.parse_args()
    gp = "/NORAD/elements/gp.php?"
    active = read(fetch(gp + "GROUP=active&FORMAT=csv", a.local))
    if len(active) < FEWEST:
        raise SystemExit(f"Only {len(active)} satellites arrived. Keeping the old files.")
    gps = set(read(fetch(gp + "GROUP=gps-ops&FORMAT=csv", a.local)))
    catalog = {int(r["NORAD_CAT_ID"]): r for r in csv.DictReader(io.StringIO(fetch("/pub/satcat.csv", a.local)))}
    before, kept = old_rows(), []
    for num in sorted(groups.STORIES - set(active)):  # silent satellites are not in the active list
        try:
            active.update(read(fetch(gp + f"CATNR={num}&FORMAT=csv", a.local)))
        except (OSError, ValueError):
            if num in before:
                kept.append(num)
    today = dt.date.today() if not a.local else dt.date(2026, 12, 25)
    recent = (today - dt.timedelta(days=90)).isoformat()
    stories = json.loads((DATA / "stories.json").read_text())
    core, crowd = [], []
    for num, r in sorted(active.items()):
        c, v = catalog.get(num, {}), row(r)
        name, launched = v[1], c.get("LAUNCH_DATE", "")
        if groups.PART_OF_STATION.match(name) and num not in groups.STATIONS:
            continue  # modules of a station would pile up on one dot
        t = groups.topics(num, name, v[8], v[5], float(v[9]), launched, recent, gps, bool(groups.VISITOR.match(name)))
        if num in stories["highlights"]:
            t = "l" + t
        if t:
            core.append(v + [t, launched, c.get("OWNER", "")])
        else:
            crowd.append(v + [groups.crowd_kind(name)])
    core += [list(before[n].values()) for n in kept]
    missing = set(stories["highlights"]) - {x[0] for x in core} - set(kept)
    if missing:
        print("Warning: these highlights are gone and need replacing in stories.json:", sorted(missing))
    write(DATA / "core.csv", HEAD + ["topics", "launched", "owner"], core)
    write(DATA / "crowd.csv", HEAD + ["kind"], crowd)
    (DATA / "fell.json").write_text(json.dumps(came_down(catalog, today), indent=1) + "\n")
    stamp = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    (DATA / "updated.json").write_text(json.dumps({"orbits": stamp, "count": len(core) + len(crowd)}) + "\n")
    print(f"{len(core)} in core, {len(crowd)} in the crowd, {len(kept)} kept from last time")


if __name__ == "__main__":
    main()
