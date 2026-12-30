# Contributing to Asteria

Asteria is a free web page that shows curious people what is above them and what they can do with it. Fixes, better facts and well-made small additions are welcome. For anything larger, please [open an issue](https://github.com/rhoekstr/asteria/issues) before you build it, so that no work is wasted.

[docs/PRD.md](docs/PRD.md) says what the page is meant to be. [docs/DATA.md](docs/DATA.md) lists every source and its terms, and has steps for adding a satellite, probe, star, constellation or mountain range. The [README](README.md#find-your-way-around) says what each file does.

## Run it and test it
You need Python 3, and Node 22 or later for the tests. There is nothing to install or build.

- `npm start`, then open http://localhost:8000
- `npm test` runs every test
- `npm run release` runs the page tests with stricter rules, and fails when a claim that can change has not been checked for three months

The tests do not run by themselves on a pull request, so run both before you send one. They ask nothing of the live sources.

## What we hold to
**The page**
- **Calm first.** No more than 12 large named things on the first screen, plus small quiet dots. The full crowd shows only when someone asks. If a change makes a view busier, take something else out.
- The panel shows one thing at a time: a list, a topic or a card.
- On the picture, gold means you, or the thing you chose, and nothing else. Links beside it are underlined in the quiet lavender, never in gold.
- Everything on the picture can also be reached from the panel by keyboard.
- Show the age of the data. If a source fails, keep the last good file and say so.

**The code**
- No outside packages, no build step and no server. The page is plain modules in `web/src`, and a scheduled job refreshes the data files.
- Nothing loads from elsewhere, fonts included. The one exception today is pictures and daily maps, which come from NASA and NOAA only after someone presses the button and accepts the notice.
- No tracking. A person's location stays in the page, and any request that needs a place carries whole degrees only.

**The facts**
- Every claim about a satellite, probe, star, galaxy or constellation needs a source in its data file. If it can go out of date, it also needs the date you checked it.
- Do not copy from the Gaia, Hipparcos, Yale Bright Star or HYG catalogs, because of their terms. [docs/DATA.md](docs/DATA.md#stars-and-galaxies) says what to use instead.
- The orbit math is for watching the sky, not for safety decisions. Do not describe it as precise.

## Be a good guest
Other people pay to run the sources we use. Work from the files in `web/data`, and run a refresh script only when your change needs it.

- **CelesTrak:** no more than three refreshes a day.
- **Horizons:** one request at a time. Probes once a week, moons and small worlds about once a year, and the paths of the probes after a flyby.
- **SondeHub:** volunteers run it and pay for the traffic. The balloon view is switched off, so nothing should contact it. Please do not switch the view on, in a pull request or in a copy you put online, without talking to us first. The tests enforce its limits, so do not loosen them. Never store or show the names or positions of its volunteers or chase cars.

## What does not fit
- Flights. The worldwide feed needs written permission.
- Predicting when or where a satellite will fall. The page says it is losing height, and links to the official predictions.
- Accounts, ads, alerts and anything that follows people around.

## A good pull request
- Makes one change, and says what a visitor will notice.
- Passes both sets of tests, with a new test if it changes how something works.
- Gives a source for each new fact.
- Has a picture of the page at computer and phone width, if it changes the look.
- Updates the README or the files in `docs/` if they are no longer true.

## Style
Small files with one job each. Plain words in the page, the comments and the messages. Sentence case.

What you contribute is shared under the [MIT License](LICENSE).
