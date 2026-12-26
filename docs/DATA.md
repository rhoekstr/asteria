# Data sources

Checked December 25 and 26, 2026, unless a line says otherwise.

| What | Source | How | How often | License or terms |
| --- | --- | --- | --- | --- |
| Satellite orbits | [CelesTrak](https://celestrak.org/NORAD/elements/) | `scripts/update_satellites.py` | 3 times a day | Free. Asks people not to download the same data more often than it changes |
| Launch and decay dates | CelesTrak `satcat.csv` | Same script | Same | Same |
| Probe positions | [NASA/JPL Horizons](https://ssd-api.jpl.nasa.gov/doc/horizons.html) | `scripts/update_probes.py` | Weekly | Free, no key |
| Planets, Moon, Jupiter's moons | Worked out in `web/src/deep.js` | None needed | Never | Published formulas from JPL and Meeus |
| Weather balloons | [SondeHub](https://sondehub.org/) | `web/src/balloons.js`, from the visitor's browser | Once per visit | CC BY-SA 2.0. Credit is on the page |
| Coastlines, borders, lakes | [Natural Earth](https://www.naturalearthdata.com/) | `web/data/map.json` | Never | Public domain |

## CelesTrak
- Use the CSV form. The old two-line form cannot hold catalog numbers above 99,999, which passed in July 2026.
- The active list leaves out silent satellites, so the script asks for each of those by number.
- The scripts were tested on saved copies of real downloads, not on a live request. Step 0 covers that.

## Horizons
- A shell in the cloud could not reach it, but a browser could. The 11 positions in the kit came from it on December 25, 2026.
- Between updates the page carries each probe forward using the Sun's gravity alone. That is good for weeks, but not through a planet flyby or an engine burn.

## SondeHub
Its [access page](https://github.com/projecthorus/sondehub-infra/wiki/3rd-party-predictor-access) says AI-written apps have pushed its costs above its donations. It limits rates, blocks offenders and has closed its landing prediction service to other apps.

**What we do**
1. One `GET /sondes` when someone opens Balloons, for the area around them, covering three hours. Kept for 10 minutes.
2. If someone taps Follow, open one live connection for that balloon: `sondes/{id}` and `prediction/{id}`. Landing estimates are free on this feed.
3. Hang up when they stop, leave the view or hide the tab.
4. If refused, show the last answer or the sample. Do not retry.

**What it recommends instead:** a shared mirror, so that visitors do not each connect. Asteria has no server, so it keeps traffic tiny. Ask SondeHub before launch (step 0), and move to a mirror if they prefer one.

**Reading the data**
- `vel_v` is up or down speed in meters a second. Some instruments leave it out.
- A failed temperature sensor reports numbers like -250. The page drops anything below -100°C.
- The last report often comes from up to a mile up, so the balloon lies farther along.
- Launches are listed at 00:00 and 12:00 Greenwich time, but balloons leave up to an hour before.
- Coverage depends on volunteers. An empty map does not mean an empty sky.

## Left out
- **Flights:** [OpenSky's terms](https://opensky-network.org/about/terms-of-use) require a written agreement for any live site, even a non-profit one.
- **Official reentry predictions:** they need a Space-Track account. The page links to [Aerospace Corporation](https://aerospace.org/reentries) instead.
