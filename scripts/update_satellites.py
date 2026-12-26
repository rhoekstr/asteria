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
import urllib.error
import urllib.request

import groups

BASE = "https://celestrak.org"
DATA = groups.WEB
ZERO = dt.datetime(2026, 12, 26)  # day zero, shared with web/src/orbit.js
HEAD = "id,name,epoch,inc,raan,ecc,argp,ma,mm,ndot".split(",")
FEWEST = {"satellites": 10000, "GPS satellites": 24, "catalog entries": 40000}  # fewer than this means a bad download
SHRINK = .9  # so does losing a tenth of the satellites since last time
REST = 7  # hours to leave CelesTrak alone after a good refresh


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


def table(head, rows):
    out = io.StringIO()
    w = csv.writer(out, lineterminator="\n")
    w.writerow(head)
    w.writerows(rows)
    return out.getvalue()


def write_all(files):
    """Write every file beside the old one first, then swap them in, so a crash cannot leave a mix."""
    for name, text in files.items():
        (DATA / (name + ".tmp")).write_text(text)
    for name in files:
        (DATA / (name + ".tmp")).replace(DATA / name)


def enough(what, count, least=0):
    if count < max(FEWEST[what], least):
        raise SystemExit(f"Only {count} {what} arrived. Keeping the old files.")


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--local", help="folder of saved downloads, for testing")
    a = a.parse_args()
    last = json.loads((DATA / "updated.json").read_text())
    now = dt.datetime.now(dt.timezone.utc)
    hours = (now - dt.datetime.fromisoformat(last["orbits"].replace("Z", "+00:00"))).total_seconds() / 3600
    if hours < REST and not a.local:
        print(f"Orbits are {hours:.1f} hours old. Leaving CelesTrak alone.")
        return
    gp = "/NORAD/elements/gp.php?"
    active = read(fetch(gp + "GROUP=active&FORMAT=csv", a.local))
    enough("satellites", len(active), last["count"] * SHRINK)
    gps = set(read(fetch(gp + "GROUP=gps-ops&FORMAT=csv", a.local)))
    enough("GPS satellites", len(gps))
    catalog = {int(r["NORAD_CAT_ID"]): r for r in csv.DictReader(io.StringIO(fetch("/pub/satcat.csv", a.local)))}
    enough("catalog entries", len(catalog))
    before, kept, refused = old_rows(), [], False
    for num in sorted((groups.STORIES | groups.HIGHLIGHTS) - set(active)):  # silent satellites are not in the active list
        try:
            if refused:
                raise OSError("CelesTrak has already turned us away")
            active.update(read(fetch(gp + f"CATNR={num}&FORMAT=csv", a.local)))
        except (OSError, ValueError) as e:
            refused = refused or isinstance(e, urllib.error.HTTPError) and e.code in (403, 429)
            if num in before:
                kept.append(num)
    today = dt.date.today() if not a.local else dt.date(2026, 12, 25)
    recent = (today - dt.timedelta(days=90)).isoformat()
    core, crowd = [], []
    for num, r in sorted(active.items()):
        c, v = catalog.get(num, {}), row(r)
        name, launched = v[1], c.get("LAUNCH_DATE", "")
        if groups.PART_OF_STATION.match(name) and num not in groups.STATIONS:
            continue  # modules of a station would pile up on one dot
        t = groups.topics(num, name, v[8], v[5], float(v[9]), launched, recent, gps, bool(groups.VISITOR.match(name)))
        if num in groups.HIGHLIGHTS:
            t = "l" + t
        if t:
            core.append(v + [t, launched, c.get("OWNER", "")])
        else:
            crowd.append(v + [groups.crowd_kind(name)])
    core += [list(before[n].values()) for n in kept]
    missing = groups.HIGHLIGHTS - {x[0] for x in core} - set(kept)
    if missing:
        print("Warning: these highlights are gone and need replacing in stories.json:", sorted(missing))
    write_all({
        "core.csv": table(HEAD + ["topics", "launched", "owner"], core),
        "crowd.csv": table(HEAD + ["kind"], crowd),
        "fell.json": json.dumps(came_down(catalog, today), indent=1) + "\n",
        "updated.json": json.dumps({"orbits": now.strftime("%Y-%m-%dT%H:%M:%SZ"), "count": len(core) + len(crowd)}) + "\n",
    })
    print(f"{len(core)} in core, {len(crowd)} in the crowd, {len(kept)} kept from last time")


if __name__ == "__main__":
    main()
