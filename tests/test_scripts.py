"""The refresh scripts, run on made-up downloads. Nothing here touches the network."""
import contextlib
import csv
import datetime as dt
import io
import json
import pathlib
import shutil
import sys
import tempfile
import unittest
import urllib.error
from unittest import mock

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
sys.dont_write_bytecode = True
import groups  # noqa: E402
import update_probes  # noqa: E402
import update_satellites as sats  # noqa: E402

FILES = ["core.csv", "crowd.csv", "fell.json", "updated.json"]


def orbit(num, name="THING"):
    return {"OBJECT_NAME": name, "EPOCH": "2026-12-26T00:00:00", "MEAN_MOTION": 15, "ECCENTRICITY": 0, "INCLINATION": 50, "RA_OF_ASC_NODE": 0,
            "ARG_OF_PERICENTER": 0, "MEAN_ANOMALY": 0, "NORAD_CAT_ID": num, "MEAN_MOTION_DOT": 0}


def as_csv(rows):
    out = io.StringIO()
    w = csv.DictWriter(out, rows[0])
    w.writeheader()
    w.writerows(rows)
    return out.getvalue()


class Refresh(unittest.TestCase):
    def setUp(self):
        self.dir = pathlib.Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.dir)
        for f in FILES + ["probes.json"]:
            shutil.copy(ROOT / "web/data" / f, self.dir / f)
        self.set_age(hours=20, count=12000)
        self.gone, self.asked = set(), []
        self.active = [orbit(n) for n in range(100000, 112000)] + [orbit(n, f"STORY {n}") for n in groups.STORIES | groups.HIGHLIGHTS]
        self.gps = [orbit(100000 + n, f"NAVSTAR {n}") for n in range(30)]
        self.catalog = [{"OBJECT_NAME": "THING", "NORAD_CAT_ID": n, "OBJECT_TYPE": "PAY", "OWNER": "US", "LAUNCH_DATE": "2020-01-01", "DECAY_DATE": ""} for n in range(70000, 112000)]

    def set_age(self, hours, count):
        stamp = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=hours)).strftime("%Y-%m-%dT%H:%M:%SZ")
        (self.dir / "updated.json").write_text(json.dumps({"orbits": stamp, "count": count}))

    def fetch(self, path, local):
        self.asked.append(path)
        if "CATNR" in path:
            raise urllib.error.HTTPError(path, 403, "no", None, None)
        rows = self.gps if "gps-ops" in path else self.catalog if "satcat" in path else [r for r in self.active if r["NORAD_CAT_ID"] not in self.gone]
        return as_csv(rows)

    def run_it(self):
        with mock.patch.object(sats, "DATA", self.dir), mock.patch.object(sats, "fetch", self.fetch), mock.patch.object(sys, "argv", ["x"]), contextlib.redirect_stdout(io.StringIO()):
            sats.main()

    def files(self):
        return {f: (self.dir / f).read_text() for f in FILES}

    def test_good_refresh(self):
        self.run_it()
        core = {int(r["id"]): r for r in csv.DictReader(io.StringIO(self.files()["core.csv"]))}
        self.assertTrue(all("l" in core[n]["topics"] for n in groups.HIGHLIGHTS))
        self.assertEqual(list(self.dir.glob("*.tmp")), [])

    def test_missing_highlight_keeps_its_last_row(self):
        self.gone = {49260, 60133}
        self.run_it()
        ids = {int(r["id"]) for r in csv.DictReader(io.StringIO(self.files()["core.csv"]))}
        self.assertLessEqual(self.gone, ids)
        self.assertEqual(sum("CATNR" in p for p in self.asked), 1, "stop asking after a refusal")

    def test_bad_downloads_change_nothing(self):
        before = self.files()
        good = dict(active=self.active, gps=self.gps, catalog=self.catalog)
        no_dates = [{k: v for k, v in r.items() if k != "DECAY_DATE"} for r in self.catalog]
        for bad in (dict(active=self.active[:10500]), dict(gps=self.gps[:1]), dict(catalog=self.catalog[:1]), dict(catalog=no_dates)):
            self.__dict__.update({**good, **bad})
            with self.assertRaises((SystemExit, KeyError)):
                self.run_it()
            self.assertEqual(self.files(), before)

    def test_leaves_celestrak_alone_when_fresh(self):
        self.set_age(hours=2, count=12000)
        self.run_it()
        self.assertEqual(self.asked, [])


class Probes(Refresh):
    test_good_refresh = test_missing_highlight_keeps_its_last_row = test_bad_downloads_change_nothing = test_leaves_celestrak_alone_when_fresh = None

    def ask_all(self, ask, *args):
        with mock.patch.object(groups, "WEB", self.dir), mock.patch.object(update_probes, "ask", ask), mock.patch.object(update_probes.time, "sleep"), mock.patch.object(sys, "argv", ["x", *args]), contextlib.redirect_stdout(io.StringIO()):
            update_probes.main()
        return json.loads((self.dir / "probes.json").read_text())

    def test_one_lost_probe_does_not_hold_up_the_rest(self):
        old = json.loads((self.dir / "probes.json").read_text())

        def ask(number, day):
            if number == update_probes.PROBES["Lucy"]:
                raise ValueError("No ephemeris")
            return [1, 2, 3, 0, 0, 0]
        new = self.ask_all(ask)
        self.assertEqual(new["probes"]["Lucy"], old["probes"]["Lucy"])
        self.assertEqual(new["behind"], {"Lucy": old["epoch"]})
        self.assertEqual(new["probes"]["Voyager 1"], [1, 2, 3, 0, 0, 0])

    def test_no_network_changes_nothing(self):
        before = (self.dir / "probes.json").read_text()
        with self.assertRaises(OSError):
            self.ask_all(mock.Mock(side_effect=OSError("down")))
        self.assertEqual((self.dir / "probes.json").read_text(), before)

    def test_a_new_probe_is_fetched_at_once(self):
        with mock.patch.dict(update_probes.PROBES, {"New one": 1}):
            self.assertIn("New one", self.ask_all(lambda n, d: [1, 2, 3, 0, 0, 0], "--if-older", "99999")["probes"])

    def test_rejects_a_broken_line(self):
        with self.assertRaises(ValueError):
            update_probes.parse("$$SOE\n1, a, 2.0, 3.0\n$$EOE")


if __name__ == "__main__":
    unittest.main()
