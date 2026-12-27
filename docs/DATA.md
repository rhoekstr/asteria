# Data sources

Checked December 25 and 26, 2026, unless a line says otherwise.

| What | Source | How | How often | License or terms |
| --- | --- | --- | --- | --- |
| Satellite orbits | [CelesTrak](https://celestrak.org/NORAD/elements/) | `scripts/update_satellites.py` | Scheduled 3 times a day. GitHub often starts late, so expect 1 to 3 | Free. Asks people not to download the same data more often than it changes |
| Launch and decay dates | CelesTrak `satcat.csv` | Same script | Same | Same |
| Probe positions | [NASA/JPL Horizons](https://ssd-api.jpl.nasa.gov/doc/horizons.html) | `scripts/update_probes.py` | Weekly | Free, no key |
| The way each probe came | [NASA/JPL Horizons](https://ssd-api.jpl.nasa.gov/doc/horizons.html) | `scripts/update_journeys.py`, by hand | After a flyby | Free, no key |
| Moons, dwarf planets, asteroids, belts | [NASA/JPL Horizons](https://ssd-api.jpl.nasa.gov/doc/horizons.html) and [Small-Body Database](https://ssd-api.jpl.nasa.gov/doc/sbdb_query.html) | `scripts/update_solar.py`, by hand | About once a year | Free, no key |
| Planets, Moon, Jupiter's moons on its card | Worked out in `web/src/deep.js` | None needed | Never | Published formulas from JPL and Meeus |
| Magnetic north | [IGRF-14](https://www.ngdc.noaa.gov/IAGA/vmod/coeffs/igrf14coeffs.txt), first six degrees | Written into `web/src/north.js` | Good until 2030, then replace the numbers | Published by the IAGA working group and hosted by NOAA |
| Weather balloons | [SondeHub](https://sondehub.org/) | `web/src/balloons.js`, from the visitor's browser | Never, while Balloons is switched off. Otherwise when it opens, at most once per place per 10 minutes | CC BY-SA 2.0. Credit is on the page |
| Coastlines, borders, lakes | [Natural Earth](https://www.naturalearthdata.com/) | `web/data/map.json` | Never | Public domain |

## CelesTrak
- Use the CSV form. The old two-line form cannot hold catalog numbers above 99,999, which passed in July 2026.
- The active list leaves out silent satellites, so the script asks for each of those by number.
- The scripts have run live from GitHub's machines since December 26, 2026. They ask at most three times a day and leave at least five hours between good refreshes. They keep the last good files if CelesTrak refuses, sends too little or sends orbits more than three days old. A row with an impossible number is left out.
- A push never asks CelesTrak for anything. It uses the newest data already collected, or the files in the repository if those are newer.

## Claims
- Every claim in `stories.json` and `bodies.json` has a `source`, which the cards link to. If it can go out of date, it also has a `checked` date. Read the source again before you change that date.
- Drawings of satellites, probes and moons are cartoons after published pictures. Satellites of one kind share a drawing. A moon or dwarf planet gets a portrait only if a spacecraft has seen it close up. Haumea is the exception: its long shape and ring were measured as it passed in front of a star.

## Horizons
- GitHub's machines have reached it since December 26, 2026. The script asks for the 11 probes one at a time.
- Between updates the page carries each probe forward using the Sun's gravity alone. That is good for weeks, but not through a planet flyby or an engine burn.

## Moons and small worlds
- `web/data/solar.json` holds one steady circle for each moon, fitted to a few years of Horizons positions. The worst is Miranda, up to 5° off. Good for a picture, not for pointing a telescope. Phases and shadows on the cards come from the same positions, so a small moon may enter its planet's shadow a little before or after the page says.
- Dwarf planets, asteroids and Halley's Comet follow their published paths around the Sun, with the pull of the planets left out. Refresh the file about once a year. Apophis needs it most, and its path changes for good when it passes Earth on April 13, 2029.
- `web/data/belt.csv` holds 1,260 of the largest and brightest, by brightness at a standard distance: 900 in the main belt, 140 Jupiter Trojans and 220 beyond Neptune. The page loads it only when someone opens the solar system.
- `web/data/journeys.json` holds the way each probe came since launch and the days it passed something, all from Horizons. The far part is thinned to a few points, good for a small map. Refresh it with `python3 scripts/update_journeys.py` after a flyby, or when a probe is added. It takes about a minute, one question at a time.
- To refresh the moons and small worlds: `python3 scripts/update_solar.py`. It takes about a minute, asks Horizons one question at a time, and is not on a schedule.

## SondeHub
**Balloons is switched off, so nothing contacts SondeHub.** The rules below apply if it comes back.

Its [access page](https://github.com/projecthorus/sondehub-infra/wiki/3rd-party-predictor-access) says AI-written apps have pushed its costs above its donations. It [limits rates](https://github.com/projecthorus/sondehub-infra/wiki/Rate-Limiting), blocks offenders and has closed its landing prediction service to other apps.

**What we do**
1. One `GET /sondes` when someone opens Balloons, or stops there for more than a second while zooming, for the area around their city, covering three hours. Kept for 10 minutes for the whole browser, not just one tab. Someone using their own location is asked about by the nearest listed city, or by a point rounded to 10 degrees when no city is within 500 miles.
2. If someone taps Follow, open one live connection for that balloon: `sondes/{id}` and `prediction/{id}`. Landing estimates are free on [this feed](https://github.com/projecthorus/sondehub-infra/wiki/MQTT-Websockets). Opening it takes one small request first.
3. Hang up when they stop, leave the view or hide the tab.
4. If it fails, show the last answer while it is under three hours old, then the saved evening of December 25, 2026, and always say why. Leave SondeHub alone for 10 minutes, then an hour if it fails again. If it says "slow down", an hour. If it says no, a day.
   An answer the page cannot read counts as a failure, so a changed format never looks like an empty sky.
   **The off switch:** set `balloons` to `false` in `web/data/feeds.json` and push. Within about ten minutes, every page opened has no Balloons view, does not load its code, does not contact SondeHub, and clears the readings it had saved. It is off now. "Changing what the page shows" says how to bring it back.
5. Thank the volunteers wherever their readings appear, and link to [their donation page](https://sondehub.org/go/donate) and [how to build a receiver](https://github.com/projecthorus/radiosonde_auto_rx/wiki).

**What it recommends instead:** a shared mirror, so that visitors do not each connect. Asteria has no server, so it keeps traffic tiny. If visitor numbers grow, or SondeHub asks, move to a mirror.

**Reading the data**
- `vel_v` is up or down speed in meters a second. Some instruments leave it out.
- A failed temperature sensor reports numbers like -250. The page drops anything below -100°C or above 60°C.
- The last report often comes from up to a mile up, so the balloon lies farther along.
- Launches are listed at 00:00 and 12:00 Greenwich time, but balloons leave up to an hour before.
- Coverage depends on volunteers. An empty map does not mean an empty sky.

## Changing what the page shows
Run `npm test` after any of these.

- **A satellite's story:** add it to `satellites` in `web/data/stories.json` with a name, year, story, source and, if it can go out of date, `checked`. Add its catalog number to `STORIES` in `scripts/groups.py`. To make it one of the named ones, add it to `highlights` and `useful` in the same file and to `HIGHLIGHTS` in `groups.py`, and take another out, because 12 is the limit. It needs a drawing in `web/src/craft-near.js` too.
- **A probe:** add it to `web/data/bodies.json`, to `scripts/update_probes.py` and to `scripts/update_journeys.py`, run both scripts, and give it a drawing in `web/src/craft.js`.
- **A moon, dwarf planet or asteroid:** add it to `web/data/bodies.json` and to `scripts/update_solar.py`, and run that script. If a spacecraft has seen it close up, draw it in `web/src/portrait.js`.
- **Balloons:** ask Robert first. Set `balloons` to `true` in `web/data/feeds.json`, let the page reach SondeHub by adding two addresses to `connect-src` in `web/index.html` (`https://api.v2.sondehub.org`, and the `wss://` one it hands out at `/sondes/websocket`), and update `tests/off.test.js`.
- **Anything loaded from elsewhere:** the browser refuses it until `web/index.html` allows it. That is on purpose.

## Left out
- **Flights:** [OpenSky's terms](https://opensky-network.org/about/terms-of-use) require a written agreement for any live site, even a non-profit one.
- **Official reentry predictions:** they need a Space-Track account. The page links to [Aerospace Corporation](https://aerospace.org/reentries) instead.
