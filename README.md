# Asteria

What is above you right now, and what you can do with it. It is one long zoom: your own sky, the satellites around Earth, then the planets, moons, dwarf planets and probes beyond. Point your phone at the sky to see what is there, or ride along on a satellite and watch the others go by. Free, with no account and no tracking.

**Open it: https://asteria.awrylabs.com**

## Run it
There is nothing to install or build. You need Python 3, and Node 20 or later for the tests.

- `npm start`, then open http://localhost:8000
- `npm test` checks the math and the rules against independent reference values, and drives the real page in a pretend browser (`tests/browser.js`)
- `npm run release` checks it is ready to launch. It also fails when a claim that can change has not been checked for three months

## Find your way around
- `web/`: the site itself, as plain files. `src/main.js` holds what you are looking at, `panel.js` writes the panel, `things.js` handles anything that can be tapped, `draw.js` draws the picture, `scale.js` zooms from one view to the next, `system.js`, `deep.js` and `draw-solar.js` are the solar system, `surface.js`, `craft.js`, `journey.js` and `bubble.js` draw faces of planets, spacecraft, the way each probe came and the heliosphere, `browse.js` sorts and narrows the satellites, `ride.js` and `draw-ride.js` are the view from a satellite, `compass.js` and `north.js` work out where a phone points, `route.js` writes the page's address, `place.js` works out where you are, `onward.js` picks where to go next, `motion.js` moves the picture, and `balloons.js` keeps to SondeHub's limits
- `scripts/`: refresh the satellites and probes, and by hand the moons and small worlds (once a year) and the paths of the probes
- `.github/workflows/site.yml`: runs the refresh three times a day and publishes to GitHub Pages
- `docs/PRD.md`: what to build and in what order
- `docs/DATA.md`: every data source, its rules and its quirks
- `CLAUDE.md`: working rules

## Thank you, SondeHub
The balloon view is switched off while we look for a way to use less of SondeHub's service. It exists because of [SondeHub](https://sondehub.org/). Volunteers around the world put up radio receivers, listen for weather balloons, and pay to share what they hear. If you enjoy it, please support them: [give a little](https://sondehub.org/go/donate), or [build a receiver](https://github.com/projecthorus/radiosonde_auto_rx/wiki) and add your own patch of sky.

If you copy this code, keep its limits on how often it asks SondeHub for data. Those limits are there to protect them.

## License
The code is under the [MIT License](LICENSE). These parts keep their own terms:

- Balloon data, including `web/data/balloons-sample.json`: SondeHub, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/)
- Fonts in `web/fonts/`: Marcellus and Alegreya Sans, SIL Open Font License, with a copy beside each
- Orbits from CelesTrak, probe and moon positions from NASA/JPL Horizons, dwarf planets and asteroids from JPL's Small-Body Database, and the map from Natural Earth
