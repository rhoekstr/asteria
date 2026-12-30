# Data sources

Checked December 25 and 26, 2026, unless a line says otherwise.

| What | Source | How | How often | License or terms |
| --- | --- | --- | --- | --- |
| Satellite orbits | [CelesTrak](https://celestrak.org/NORAD/elements/) | `scripts/update_satellites.py` | Scheduled 3 times a day. GitHub often starts late, so expect 1 to 3 | Free. Asks people not to download the same data more often than it changes |
| Launch and decay dates | CelesTrak `satcat.csv` | Same script | Same | Same |
| Links to recent pictures | NASA's [mission feeds](https://science.nasa.gov/category/missions/hubble/feed/) | `scripts/update_pictures.py` | Daily | [Free to use for information](https://www.nasa.gov/nasa-brand-center/images-and-media/), with credit |
| Recent pictures | NASA, [SDO](https://sdo.gsfc.nasa.gov/data/rules.php) and [NOAA GOES](https://www.star.nesdis.noaa.gov/goes/), straight to the visitor's browser | `web/src/pictures.js` | When someone asks | Free, with credit. No logos, and nothing that hints at an endorsement |
| Pictures of planets, moons and galaxies | [NASA's image library](https://images.nasa.gov/), straight to the visitor's browser | `scripts/update_gallery.py`, by hand | About once a year | [Free](https://www.jpl.nasa.gov/jpl-image-use-policy/), with credit |
| Maps of Earth for one day | NASA's [Worldview Snapshots](https://wvs.earthdata.nasa.gov/), straight to the visitor's browser | `scripts/update_pictures.py` finds the newest whole day | Daily | [Free](https://www.nasa.gov/nasa-brand-center/images-and-media/). Asks for a sentence of credit, which is in the README |
| Probe positions | [NASA/JPL Horizons](https://ssd-api.jpl.nasa.gov/doc/horizons.html) | `scripts/update_probes.py` | Weekly | Free, no key |
| The way each probe came | [NASA/JPL Horizons](https://ssd-api.jpl.nasa.gov/doc/horizons.html) | `scripts/update_journeys.py`, by hand | After a flyby | Free, no key |
| Moons, dwarf planets, asteroids, belts | [NASA/JPL Horizons](https://ssd-api.jpl.nasa.gov/doc/horizons.html) and [Small-Body Database](https://ssd-api.jpl.nasa.gov/doc/sbdb_query.html) | `scripts/update_solar.py`, by hand | About once a year | Free, no key |
| Planets, Moon, Jupiter's moons on its card | Worked out in `web/src/deep.js` | None needed | Never | Published formulas from JPL and Meeus |
| Magnetic north | [IGRF-14](https://www.ngdc.noaa.gov/IAGA/vmod/coeffs/igrf14coeffs.txt), first six degrees | Written into `web/src/north.js` | Good until 2030, then replace the numbers | Published by the IAGA working group and hosted by NOAA |
| Weather balloons | [SondeHub](https://sondehub.org/) | `web/src/balloons.js`, from the visitor's browser | Never, while Balloons is switched off. Otherwise when it opens, at most once per place per 10 minutes | CC BY-SA 2.0. Credit is on the page |
| Stars that are named, and bright ones in Sky | [Wikidata](https://www.wikidata.org/wiki/Wikidata:Licensing), checked against each star's own page | `web/data/stars.json` and `constellations.json`, once | Never | CC0 for the data, free for any use |
| Stars with planets | [NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/docs/acknowledge.html) | The same file, once | When a planet count on a card changes | Free. Asks for its own sentence of credit, which is in the README, and to have Christiansen and others, 2025, cited |
| Galaxies | The pages each card links to | `web/data/galaxies.json`, by hand | Never | Facts only |
| The arms of the Milky Way | [Reid and others, 2019](https://arxiv.org/abs/1910.03357), table 2 | Written into `web/src/draw-galaxies.js` | Never | Published measurements |
| Places on other worlds | [USGS Gazetteer of Planetary Nomenclature](https://planetarynames.wr.usgs.gov/) for where and how wide, and the pages each card links to | `web/data/spots.json`, by hand | When a claim changes | Public domain, and facts only |
| Mountains, forests, deserts, ice, rivers, the sea floor and city lights | Placed by hand for this page | `web/data/terrain.json` | Never | Ours |
| Coastlines, borders, lakes | [Natural Earth](https://www.naturalearthdata.com/) | `web/data/map.json` | Never | Public domain |

## CelesTrak
- Use the CSV form. The old two-line form cannot hold catalog numbers above 99,999, which passed in July 2026.
- The active list leaves out silent satellites, so the script asks for each of those by number.
- The scripts have run live from GitHub's machines since December 26, 2026. They ask at most three times a day and leave at least five hours between good refreshes. They keep the last good files if CelesTrak refuses, sends too little or sends orbits more than three days old. A row with an impossible number is left out.
- A push never asks CelesTrak for anything. It uses the newest data already collected, or the files in the repository if those are newer.

## Claims
- Every claim in `stories.json`, `bodies.json`, `stars.json`, `galaxies.json`, `constellations.json`, `spots.json` and `skies.json` has a `source`, which the cards link to. If it can go out of date, it also has a `checked` date. Read the source again before you change that date.
- Drawings of satellites, probes and moons are cartoons after published pictures. Satellites of one kind share a drawing. A moon or dwarf planet gets a portrait only if a spacecraft has seen it close up. Haumea is the exception: its long shape and ring were measured as it passed in front of a star.

## Recent pictures
- The repository never holds a picture. The daily job keeps addresses, titles, descriptions and credits in `web/data/pictures.json`, and the visitor's browser asks NASA or NOAA for the picture itself, only after a yes. No cookies are sent where the site allows that. The browser never sends the address of the card, but NASA's picture site, its map service and NOAA can see that the request came from asteria.awrylabs.com.
- Only pictures from articles about that satellite. For the Earth satellites, the camera's code in the file name says which one took it, and one taken more than about 14 months before its article is left out. Hubble and Chandra file names rarely give a date, so their pictures may be older than the article, and some Chandra pictures include light seen by other NASA telescopes. The date under a picture is the day its article came out. Drawings are left out, and so is any picture with a part from outside NASA, because its owner may not allow this.
- Terms read on December 29, 2026: [NASA](https://www.nasa.gov/nasa-brand-center/images-and-media/), [SDO](https://sdo.gsfc.nasa.gov/data/rules.php), [Chandra](https://chandra.si.edu/photo/image_use.html), [NOAA](https://www.nesdis.noaa.gov/content/satellite-maps-frequently-asked-questions). None of them mentions showing a picture straight from its own address, neither for nor against. If one ever objects, take its line out of `SOURCES`.
- ESA's own Hubble feed was left out: its newest picture was a year old.

## Pictures of planets, moons and galaxies
- `web/data/gallery.json` holds up to 24 for each world, only as numbers, titles, words and credits. The page loads it when someone asks for images. It shows the famous one first with two others picked at random, and "3 more" brings the next three until all have been seen.
- The famous ones are chosen by hand, in `ICON`. The rest are whatever NASA's library labels with that world's name, minus drawings, charts and maps, spread evenly over the list. We looked at every one on December 30, 2026, and `LEFT_OUT` holds the ones that did not fit.
- Only pictures whose credit names nobody but the teams in `TEAMS`. Others, such as ESA or people who worked on Juno's pictures at home, may have rules of their own.
- To refresh it: `python3 scripts/update_gallery.py`, which takes about three minutes and asks one question at a time. **Look at every new picture before you push**, because the labels are not always right.
- Screen readers read our own words for the famous one, in `ICON`. For the others they read the first sentences of NASA's description, or only the world's name where NASA wrote no more than a title.
- Dwarf planets and asteroids that no spacecraft has reached say so instead. When one is visited, add it to `ICON` and to `SEEN` in `web/src/pictures.js`.

## Places on other worlds
- `web/data/spots.json` holds each place: its world, a word for its kind, where it is, how wide, a few words, a source and, for most, one NASA picture that waits for a yes like all the others.
- Positions and widths are from the [USGS Gazetteer of Planetary Nomenclature](https://planetarynames.wr.usgs.gov/), which is in the public domain. All longitudes here run east, from -180 to 180. The gazetteer counts west on some worlds, so check before you copy one.
- Jupiter's Great Red Spot drifts, so its longitude is only where our painting has it.
- The maps in `web/src/worlds.js` are painted by hand, in the shapes and places published maps give. Small craters are scattered for looks and are not real ones.

## Maps of Earth for one day
- NASA draws a map of the whole Earth for each day from Aqua, NOAA-21, PACE, GPM and SMAP. `DAILY` in `web/src/pictures.js` names them. A day still being made is nearly empty, so the daily job weighs small copies and keeps the newest whole day in `pictures.json`. It asks only about days it does not know yet, usually one for each map. If a map does not move for ten days, the run prints a warning: the satellite may have stopped.
- People can step back 30 days. NASA sometimes lacks a day, and then that map is black.
- **Your area:** NOAA-21's map is sharp enough for one. It has its own button, which says that it tells NASA roughly where the person is. The request holds whole degrees only, for an area about 400 miles across, and choosing another place takes the picture away until the button is pressed again. It is not offered on days without daylight there.
- Landsat and Sentinel-2 were tried for this on December 30, 2026. They cover a place every few days, so most days were black.
- Terra stopped in December 2026, and its maps with it, so it was left out.

## Horizons
- GitHub's machines have reached it since December 26, 2026. The script asks for the 11 probes one at a time.
- Between updates the page carries each probe forward using the Sun's gravity alone. That is good for weeks, but not through a planet flyby or an engine burn.

## Moons and small worlds
- `web/data/solar.json` holds one steady circle for each moon, fitted to a few years of Horizons positions. The worst is Miranda, up to 5° off. Good for a picture, not for pointing a telescope. Phases and shadows on the cards come from the same positions, so a small moon may enter its planet's shadow a little before or after the page says.
- Dwarf planets, asteroids and Halley's Comet follow their published paths around the Sun, with the pull of the planets left out. Refresh the file about once a year. Apophis needs it most, and its path changes for good when it passes Earth on April 13, 2029.
- `web/data/belt.csv` holds 1,260 of the largest and brightest, by brightness at a standard distance: 900 in the main belt, 140 Jupiter Trojans and 220 beyond Neptune. The page loads it only when someone opens the solar system.
- `web/data/journeys.json` holds the way each probe came since launch and the days it passed something, all from Horizons. The far part is thinned to a few points, good for a small map. Refresh it with `python3 scripts/update_journeys.py` after a flyby, or when a probe is added. It takes about a minute, one question at a time.
- To refresh the moons and small worlds: `python3 scripts/update_solar.py`. It takes about a minute, asks Horizons one question at a time, and is not on a schedule.

## The sky from other worlds
- `web/data/skies.json` has a few words, the source for them, where to stand, and the color of the day, for each planet and moon. `"floor":"cloud"` means that the person floats above clouds.
- How each planet is turned comes from the International Astronomical Union's 2009 report, as [NASA's navigators keep it](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00010.tpc). A moon keeps one side to its planet.
- `python3 scripts/check_skies.py` asks Horizons where things stand in nine of these skies, and `tests/skies.test.js` compares. Most are within 1.5°, and the worst, from Enceladus, is within 7°. Times of rising and crossing can be some minutes off, and more for a small moon.
- Published pages say that Phobos crosses the sky of Mars in 5.5 hours. Our own sums say about 4, so the page gives no number.

## Stars and galaxies
- **Not used, because of their terms:** ESA's Gaia and Hipparcos catalogs are CC BY-NC 3.0 IGO, which is for non-commercial use. NASA's HEASARC page for the Yale Bright Star Catalogue limits it to scientific research. The HYG list is CC BY-SA 4.0. We copied none of these. Some single figures in Wikidata and the planet archive began there.
- Wikidata mixes kinds of brightness, so some faint red stars look bright because they were measured in infrared. The list of 164 quiet stars in Sky was cleaned by hand, and Adhara was missing from it. It goes down to magnitude 3, plus two fainter ones that finish the Big Dipper and the W of Cassiopeia.
- The planet archive places the 311 quiet dots in Stars. Its distance was wrong for a few of the nearest, by up to twice as far, so a measured parallax from Wikidata replaces it where there is one.
- Planets around Tau Ceti and Pollux are in the archive, but astronomers doubt them, and their cards say so.
- Star places are for the year 2000. The sky's slow wobble has moved them about a third of a degree since, too little to matter for finding one by eye.
- **Constellations:** `web/data/constellations.json` holds 33 of the 88, the ones people know or can find. No set of lines is official, so we drew our own, star by star, and copied nobody's. The places of the stars come from Wikidata. Three brightness figures there were for the wrong star or color, and were corrected by hand. `dots` are the faint stars a figure needs that `stars.json` does not have. The stories were checked against the page each card links to on December 29, 2026.
- The Milky Way in Sky is a plain soft band along its middle line. The real one is patchy.
- The bar in the middle of the Milky Way is drawn 5 kiloparsecs long each way, at 30 degrees, after [Wegg, Gerhard and Portail, 2015](https://arxiv.org/abs/1504.01401). The arms on the far side are the same curves carried on, not measurements.
- Andromeda and Triangulum lean the way they really do. If one is close to edge-on, it is drawn a little fuller, or it would shrink to a line. The smallest galaxies are drawn larger than they are.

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

- **A satellite that shares its pictures or data:** add it to `useful` in `web/data/stories.json` with a name, `text`, source, `checked`, a few words in `gives` for the list, and a way there: `do` and `link` for the main button, and `links` for others. That puts it in the "Pictures & data" kind at the next refresh. Prefer the pages of the people who run it, and check that they are free to use.
- **A place that pictures come from:** add it to `SOURCES` in `web/src/pictures.js` and to `img-src` in `web/index.html`. The warning names it by itself, and everyone is asked again. Tell whoever keeps the privacy page before it goes live. A picture with one address that always shows the latest goes in `LIVE` in the same file. Others come from a feed in `scripts/update_pictures.py`.
- **A satellite's story:** add it to `satellites` in `web/data/stories.json` with a name, year, story, source and, if it can go out of date, `checked`. `scripts/groups.py` reads the list from there, so it shows up at the next refresh. To make it one of the named ones, add its number to `highlights` in the same file, with an entry in `useful` if it needs something to do, and take another out, because 12 is the limit. It needs a drawing in `web/src/craft-near.js` too.
- **A probe:** add it to `web/data/bodies.json`, to `scripts/update_probes.py` and to `scripts/update_journeys.py`, run both scripts, and give it a drawing in `web/src/craft.js`.
- **A moon, dwarf planet or asteroid:** add it to `web/data/bodies.json` and to `scripts/update_solar.py`, and run that script. A moon also needs an entry in `web/data/skies.json`. If a spacecraft has seen it close up, draw it in `web/src/portrait.js`.
- **A place on another world:** add it to `web/data/spots.json`. Its world needs a map in `web/src/worlds.js`, with something painted at that spot. Nine places on one world is the limit.
- **A mountain range, a forest, a desert, a river or a ridge on the sea floor:** add a line to `web/data/terrain.json`: a name for us, `wide` (degrees from the middle to the edge, not for a river) and `line` (longitude and latitude, in turn). `low` is for ranges without snow. `cities` holds longitude and latitude in turn. It is all a sketch, good to about a degree. Single peaks, trees, dunes and waves are made up from these, and peaks are drawn far taller than they are. The tests check that it lies on land and that the whole thing stays small.
- **A constellation:** add it to `web/data/constellations.json`, with `is` (what it means), `text`, `source`, `stars` (the ones in it that have cards, by the official boundaries), `lines` (each a row of places in degrees) and `dots` (place and brightness). Draw the lines yourself. The tests check that every corner has a star.
- **A star or galaxy:** add it to `web/data/stars.json` or `web/data/galaxies.json`, with its place in degrees, its distance in light-years, some words and a source. A star needs `in`, the letters of the lists it belongs to, which are in `web/src/far.js`. If it is also one of the quiet dots, take that dot out.
- **Balloons:** ask Robert first. Set `balloons` to `true` in `web/data/feeds.json`, let the page reach SondeHub by adding two addresses to `connect-src` in `web/index.html` (`https://api.v2.sondehub.org`, and the `wss://` one it hands out at `/sondes/websocket`), and update `tests/off.test.js`.
- **Anything loaded from elsewhere:** the browser refuses it until `web/index.html` allows it. That is on purpose.

## Left out
- **Flights:** [OpenSky's terms](https://opensky-network.org/about/terms-of-use) require a written agreement for any live site, even a non-profit one.
- **Official reentry predictions:** they need a Space-Track account. The page links to [Aerospace Corporation](https://aerospace.org/reentries) instead.
