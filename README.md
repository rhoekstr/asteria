# Asteria

What is above you right now, and what you can do with it. It is one long zoom: your own sky, the satellites around Earth, then the planets, moons and probes, the nearest and brightest stars, and our own galaxy among its neighbors. Draw the constellations over your sky, point your phone at it to see what is there, or ride along on a satellite and watch the others go by. Free, with no account and no tracking.

**Open it: https://asteria.awrylabs.com**

By [awryLabs](https://awrylabs.com/). [About Asteria](https://awrylabs.com/asteria.html) · [Where the data comes from](docs/DATA.md) · [What it is meant to be](docs/PRD.md)

## Run it
There is nothing to install or build. You need Python 3, and Node 22 or later for the tests.

- `npm start`, then open http://localhost:8000
- `npm test` checks the math and the rules against independent reference values, and drives the real page in a pretend browser (`tests/browser.js`)
- `npm run release` runs the page tests with stricter rules, and fails when a claim that can change has not been checked for three months. It leaves out the tests of the refresh scripts, so run both

## Put it online
Push to `main`. GitHub runs the tests and publishes `web/` to GitHub Pages, which takes about two minutes. If a test fails, the site that is already up stays up. The same job refreshes the satellites. It is scheduled three times a day, but GitHub often starts it hours late, so expect one to three refreshes a day. If the satellites have not been refreshed for two days, the job fails and GitHub sends an email.

[docs/DATA.md](docs/DATA.md) says how to change what the page shows.

## Find your way around
**What you are looking at**, in `web/src/`
- `main.js`: starts the page, listens for taps and keys, and draws each frame
- `panel.js`: writes the lists and cards beside the picture
- `far-panel.js`: the lists and cards for stars and galaxies
- `sky-panel.js`: the buttons for what is drawn on your sky, and the card for a constellation
- `spot-panel.js`: the list of places on another world, and the card of one
- `stand-panel.js`: the page for the sky of another world
- `things.js`: anything that can be tapped, in any view, and search
- `browse.js`: sorts and narrows the satellites
- `onward.js`: picks where to go next at the end of a card
- `pictures.js`: pictures on a card, from satellites, of Earth for one day, and of planets, moons and galaxies, and the yes they wait for
- `split.js`: the line between the picture and the panel, which makes either one bigger
- `scale.js`: zooms from one view to the next
- `motion.js`: moves the picture and sets it straight again
- `route.js`: writes the page's address
- `words.js`: times, distances and directions in plain words

**Drawing**
- `draw.js`: Globe and Sky, and the labels everywhere
- `shown.js`: which types of things Sky shows, and the switches for them
- `paths.js`: lines in Sky that show where things are headed
- `layers.js`: the constellations, the Milky Way and the path of the planets, drawn over Sky when someone asks
- `terrain.js`: mountains, forests, deserts and ice, for the globe and the view from a satellite
- `ahead.js`: which mountains or desert a satellite flies over next in daylight
- `draw-ground.js`: what stands on the ground when riding along, from peaks to city lights
- `draw-ride.js`: the view from a satellite
- `draw-stand.js`: the sky from another world, with its ground or clouds
- `draw-solar.js`: the solar system
- `draw-stars.js`: the Sun among the stars
- `draw-galaxies.js`: the Milky Way and its neighbors
- `camera.js`: the camera those three share
- `draw-visit.js`: one world close up, with its famous places
- `worlds.js`, `brush.js`: the painted maps of planets and moons, and the brushes for them
- `surface.js`: wraps a map round a ball
- `rings.js`: Saturn's rings
- `portrait.js`: small portraits of moons and dwarf planets
- `far-portrait.js`: small pictures of stars and galaxies
- `craft.js`, `craft-near.js`, `parts.js`: drawings of probes, drawings of satellites, and the shapes they share
- `journey.js`: the small map of the way a probe came
- `bubble.js`: the heliosphere

**Working things out**
- `data.js`: loads the data files
- `orbit.js`: where satellites are and when they pass over
- `deep.js`: where planets, moons and probes are
- `far.js`: where stars and galaxies are, and which can be seen without help
- `phase.js`: how much of a moon is lit, seen from its planet
- `system.js`: which things belong to the solar system, and how they are related
- `ride.js`: what is near a satellite
- `stand.js`: what is in the sky of another world, and what is coming
- `place.js`: where you are
- `compass.js`, `north.js`: where a phone points, and magnetic north

**Balloons, switched off and not loaded**
- `balloon-view.js`: its list, card and picture
- `balloons.js`: asks SondeHub for readings, and keeps to its limits
- `mqtt.js`: the live connection for one followed balloon

**Everything else**
- `scripts/update_satellites.py`, `scripts/update_probes.py` and `scripts/update_pictures.py` run on the schedule. `scripts/groups.py` says which satellites belong to which kind
- `scripts/update_solar.py` (moons and small worlds), `scripts/update_journeys.py` (the paths of the probes), `scripts/update_gallery.py` (the list of pictures of each world), `scripts/update_spots.py` (the pictures of places) and `scripts/check_skies.py` (positions from NASA to test the skies of other worlds against) are run by hand
- `.github/workflows/site.yml`: tests, refreshes and publishes
- [docs/PRD.md](docs/PRD.md): what to build and in what order
- [docs/DATA.md](docs/DATA.md): every data source, its rules and its quirks
- [CONTRIBUTING.md](CONTRIBUTING.md): how to help, and what we hold to

## Thank you, SondeHub
The balloon view is switched off while we look for a way to use less of SondeHub's service. It exists because of [SondeHub](https://sondehub.org/). Volunteers around the world put up radio receivers, listen for weather balloons, and pay to share what they hear. If you enjoy it, please support them: [give a little](https://sondehub.org/go/donate), or [build a receiver](https://github.com/projecthorus/radiosonde_auto_rx/wiki) and add your own patch of sky.

If you copy this code, keep its limits on how often it asks SondeHub for data. Those limits are there to protect them.

## License
The code is under the [MIT License](LICENSE). These parts keep their own terms:

- Balloon data, including `web/data/balloons-sample.json`: SondeHub, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/)
- Fonts in `web/fonts/`: Marcellus and Alegreya Sans, SIL Open Font License, with a copy beside each
- Orbits from CelesTrak, probe and moon positions from NASA/JPL Horizons, dwarf planets and asteroids from JPL's Small-Body Database, the map from Natural Earth, and stars from Wikidata (CC0)
- Pictures are not in this repository, only their addresses. They come straight from NASA, SDO and NOAA, and each carries its own credit. We acknowledge the use of imagery provided by services from NASA's Global Imagery Browse Services (GIBS), part of NASA's Earth Observing System Data and Information System (EOSDIS)
- Stars with planets: this research has made use of the NASA Exoplanet Archive, which is operated by the California Institute of Technology, under contract with the National Aeronautics and Space Administration under the Exoplanet Exploration Program
