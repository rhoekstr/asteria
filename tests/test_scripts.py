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
import update_gallery as gallery  # noqa: E402
import update_pictures as pics  # noqa: E402
import update_probes  # noqa: E402
import update_satellites as sats  # noqa: E402

FILES = ["core.csv", "crowd.csv", "fell.json", "updated.json"]


def orbit(num, name="THING"):
    return {"OBJECT_NAME": name, "EPOCH": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S"), "MEAN_MOTION": 15, "ECCENTRICITY": 0, "INCLINATION": 50, "RA_OF_ASC_NODE": 0,
            "ARG_OF_PERICENTER": 0, "MEAN_ANOMALY": 0, "NORAD_CAT_ID": num, "MEAN_MOTION_DOT": 0}


def as_csv(rows):
    out = io.StringIO()
    w = csv.DictWriter(out, rows[0])
    w.writeheader()
    w.writerows(rows)
    return out.getvalue()


class Copy(unittest.TestCase):
    """Works on a copy of the data files."""
    def setUp(self):
        self.dir = pathlib.Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.dir)
        for f in FILES + ["probes.json", "pictures.json"]:
            shutil.copy(ROOT / "web/data" / f, self.dir / f)


class Refresh(Copy):
    def setUp(self):
        super().setUp()
        self.set_age(hours=20, count=12000)
        self.gone, self.asked = set(), []
        self.active = [orbit(n) for n in range(100000, 112000)] + [orbit(n, f"STORY {n}") for n in groups.STORIES | groups.HIGHLIGHTS]
        self.gps = [orbit(100000 + n, f"NAVSTAR {n}") for n in range(30)]
        self.catalog = [{"OBJECT_NAME": "THING", "NORAD_CAT_ID": n, "OBJECT_TYPE": "PAY", "OWNER": "US", "LAUNCH_DATE": "2020-01-01", "DECAY_DATE": ""} for n in range(70000, 112000)]

    def set_age(self, hours, count):
        stamp = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=hours)).strftime("%Y-%m-%dT%H:%M:%SZ")
        (self.dir / "updated.json").write_text(json.dumps({"orbits": stamp, "count": count}))

    def fetch(self, path):
        self.asked.append(path)
        if "CATNR" in path:
            raise urllib.error.HTTPError(path, 403, "no", None, None)
        rows = self.gps if "gps-ops" in path else self.catalog if "satcat" in path else [r for r in self.active if r["NORAD_CAT_ID"] not in self.gone]
        return as_csv(rows)

    def run_it(self):
        with mock.patch.object(sats, "DATA", self.dir), mock.patch.object(sats, "fetch", self.fetch), contextlib.redirect_stdout(io.StringIO()):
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

    def test_a_row_with_a_bad_number_is_left_out(self):
        self.active[0].update(ECCENTRICITY="nan")
        self.active[1].update(ECCENTRICITY="1.2")
        self.active[2].update(MEAN_ANOMALY="")
        self.run_it()
        ids = {int(r["id"]) for f in ("core.csv", "crowd.csv") for r in csv.DictReader(io.StringIO(self.files()[f]))}
        self.assertFalse(ids & {100000, 100001, 100002})
        self.assertIn(100003, ids)

    def test_bad_downloads_change_nothing(self):
        before = self.files()
        stale = [{**r, "EPOCH": "2026-09-01T00:00:00"} for r in self.active]
        good = dict(active=self.active, gps=self.gps, catalog=self.catalog)
        no_dates = [{k: v for k, v in r.items() if k != "DECAY_DATE"} for r in self.catalog]
        for bad in (dict(active=self.active[:10500]), dict(active=stale), dict(gps=self.gps[:1]), dict(catalog=self.catalog[:1]), dict(catalog=no_dates)):
            self.__dict__.update({**good, **bad})
            with self.assertRaises((SystemExit, KeyError)):
                self.run_it()
            self.assertEqual(self.files(), before)

    def test_leaves_celestrak_alone_when_fresh(self):
        self.set_age(hours=2, count=12000)
        self.run_it()
        self.assertEqual(self.asked, [])


def article(title, src, credit="NASA, ESA", alt="A spiral galaxy", caption="", day="Tue, 15 Dec 2026 10:00:00 +0000"):
    return (f"<item><title>{title}</title><link>https://science.nasa.gov/x/</link><pubDate>{day}</pubDate><content><figure><img src=\"{src}?w=9&amp;h=9\" alt=\"{alt}\"></figure>"
            f"<figcaption>{caption}<div class=\"hds-credits\">{credit}</div></figcaption></content></item>")


class Pictures(Copy):
    ours = pics.HOST + "assets/science/missions/hubble/a.jpg"

    def pick(self, *args, **more):
        return pics.newest(article(*args, **more), r"/missions/hubble/")

    def test_keeps_what_the_satellite_took(self):
        got = self.pick("A &amp; B", self.ours)[0]
        self.assertEqual((got["title"], got["date"], got["credit"]), ("A & B", "2026-12-15", "NASA, ESA"))
        self.assertEqual(got["src"], self.ours + "?w=800&h=800&fit=clip")

    def test_leaves_out_what_it_should(self):
        for more in ({"alt": "Artist's concept"}, {"caption": "An illustration."}, {"credit": "X-ray: NASA; Radio: LOFAR"}, {"credit": ""}, {"credit": "© Someone, NASA"}, {"alt": ""}):
            self.assertEqual(self.pick("T", self.ours, **more), [], more)
        for src in ("https://example.com/missions/hubble/a.jpg", pics.HOST + "missions/other/a.jpg", pics.HOST + "missions/hubble/a_20140906.jpg"):
            self.assertEqual(self.pick("T", src), [], src)

    def test_odd_articles_do_no_harm(self):
        self.assertEqual(self.pick("<![CDATA[Two galaxies]]>", self.ours, credit="Credit: NASA")[0]["title"], "Two galaxies")
        self.assertEqual(self.pick("T", self.ours, credit="Credit: NASA")[0]["credit"], "NASA")
        for args, more in ((("", self.ours), {}), (("T", self.ours), {"alt": "Stars"}), (("T", self.ours), {"day": "some day"}), (("T", self.ours), {"credit": "NASA " * 40 + "; Radio: LOFAR"})):
            self.assertEqual(self.pick(*args, **more), [], (args, more))

    def run_it(self, fetch, weigh=mock.Mock(side_effect=OSError)):
        with mock.patch.object(pics, "FILE", self.dir / "pictures.json"), mock.patch.object(pics, "fetch", fetch), mock.patch.object(pics, "weigh", weigh), mock.patch.object(pics.time, "sleep"), contextlib.redirect_stdout(io.StringIO()):
            pics.main()

    def test_one_lost_feed_keeps_its_old_pictures(self):
        file = self.dir / "pictures.json"
        old = json.loads(file.read_text())
        old["updated"] = "2026-01-01T00:00:00Z"
        file.write_text(json.dumps(old))
        self.run_it(lambda name: article("New", self.ours) if name == "hubble" else "<html>gone</html>")
        now = json.loads(file.read_text())["of"]
        self.assertEqual(now["20580"][0]["title"], "New")
        self.assertEqual(now["49260"], old["of"]["49260"])
        self.assertEqual(json.loads(file.read_text())["days"], old["days"], "a lost map service keeps the days it knew")
        self.run_it(lambda name: self.fail("asked again too soon"))

    def test_finds_the_newest_whole_day(self):
        today, sizes, asked = dt.date(2026, 12, 30), {"2026-12-29": 771, "2026-12-28": 14_000, "2026-12-27": 21_000}, []
        with mock.patch.object(pics, "weigh", lambda layer, day: asked.append(day) or sizes.get(day, 0)), mock.patch.object(pics.time, "sleep"):
            self.assertEqual(pics.whole_day("x", today, ""), "2026-12-27")
            asked.clear()
            self.assertEqual(pics.whole_day("x", today, "2026-12-28"), "2026-12-28", "never goes back")
            self.assertEqual(asked, ["2026-12-29"], "asks only for days it does not know")

    def test_new_days_are_kept_even_without_feeds(self):
        file, lost = self.dir / "pictures.json", mock.Mock(side_effect=OSError)
        file.write_text(json.dumps({"updated": "2026-01-01T00:00:00Z", "of": {}}))
        self.run_it(lost, lambda layer, day: 20_000)
        now = json.loads(file.read_text())
        self.assertEqual(set(now["days"]), {str(n) for n in pics.LAYERS})
        self.assertEqual(now["updated"], "2026-01-01T00:00:00Z", "the feeds are asked again next time")

    def test_a_map_service_that_hangs_is_asked_once(self):
        file, lost = self.dir / "pictures.json", mock.Mock(side_effect=TimeoutError)
        file.write_text(json.dumps({"updated": "2026-01-01T00:00:00Z", "of": {}}))
        self.run_it(lambda name: article("New", self.ours), lost)
        self.assertEqual(lost.call_count, 1)

    def test_a_map_that_stopped_is_asked_less(self):
        weigh = mock.Mock(return_value=771)
        with mock.patch.object(pics, "weigh", weigh), mock.patch.object(pics.time, "sleep"), contextlib.redirect_stdout(io.StringIO()) as out:
            self.assertEqual(pics.whole_day("x", dt.date(2026, 12, 30), "2026-12-01"), "2026-12-01")
        self.assertEqual(weigh.call_count, 4)
        self.assertIn("may have stopped", out.getvalue())

    def test_no_feeds_changes_nothing(self):
        file = self.dir / "pictures.json"
        file.write_text(json.dumps({"updated": "2026-01-01T00:00:00Z", "of": {}}))
        was = file.read_text()
        with self.assertRaises(SystemExit):
            self.run_it(mock.Mock(side_effect=OSError))
        self.assertEqual(file.read_text(), was)


class Gallery(unittest.TestCase):
    def item(self, **more):
        links = [{"href": f"{gallery.HOME}PIA1/PIA1~{k}.jpg", "width": w, "height": w} for k, w in (("small", 640), ("orig", 1200))]
        return {"links": links, "data": [{"nasa_id": "PIA1", "title": "Io in color", "description": "A picture of Io taken by Galileo.", "date_created": "1997-01-01T00:00:00Z", "secondary_creator": "NASA/JPL", **more}]}

    def test_keeps_a_good_picture(self):
        self.assertEqual(gallery.entry(self.item(), "Io")["file"], "PIA1~small.jpg")

    def test_leaves_out_what_it_should(self):
        for more in ({"secondary_creator": "NASA/JPL/Someone Else"}, {"secondary_creator": "ESA/DLR"}, {"secondary_creator": ""}, {"title": "Io, artist's concept"}, {"title": "Map of Io"}, {"title": "Europa", "description": "Europa up close."}, {"description": "Io. " * 200 + "Copyright Someone."}, {"photographer": "A Person"}):
            self.assertIsNone(gallery.entry(self.item(**more), "Io"), more)
        small = self.item()
        small["links"] = [{"href": f"{gallery.HOME}PIA1/PIA1~orig.jpg", "width": 200, "height": 200}]
        self.assertIsNone(gallery.entry(small, "Io"))


class Saying(unittest.TestCase):
    def test_words_for_people_who_cannot_see_it(self):
        self.assertEqual(gallery.saying("Io in color http://photojournal.jpl.nasa.gov/catalog/PIA1", "Io in color", "Io"), "A picture of Io.")
        self.assertEqual(gallery.saying("The Sun https://x.gov/a", "The Sun", "Sun"), "A picture of the Sun.")
        long = "This picture of Io was taken on Nov. 6, 1996 by a probe. " + "It shows volcanoes and " * 20
        self.assertEqual(gallery.saying(long, "Io", "Io"), "This picture of Io was taken on Nov. 6, 1996 by a probe.")


class Probes(Copy):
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
