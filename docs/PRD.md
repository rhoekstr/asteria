# Asteria: product requirements

**The name:** Asteria is the Greek Titaness of the stars. NASA also flew a small satellite called ASTERIA. No trademark search has been done.
**Status:** ready to build from a working draft, December 26, 2026
**Owner:** Robert Hoekstra, Awry Labs
**Lives at:** asteria.awrylabs.com

Items marked **(default)** were chosen while writing this, not by Robert. Follow them, and change them freely if he says so.

## 1. What it is

A free web page for curious people. It answers two questions: what is above me right now, and what can I do with it?

The field is crowded, and other trackers show more. Asteria wins by being calm, plain and useful in the first ten seconds. It should stay small.

**What matters most, in order**
1. The first screen is calm. A few named things, not a cloud of dots.
2. Everything offers something to do: look up, open a picture, go and find it.
3. What it says is true, dated and sourced.
4. It costs nothing to run and is a good guest of the people who supply the data.

**Not included:** flights, accounts, alerts, ads, an iPhone app, collision or reentry predictions.

## 2. The four views

| View | What people see | What they can do |
| --- | --- | --- |
| Globe | About 10 named satellites with short trails | Tap one for its story, or open a topic |
| Sky | The dome over them, with the Moon, planets and the same few satellites | Turn it to match the way they face |
| Balloons | A regional map with a stem showing each balloon's height | Follow one live, see where it may land, go and find it |
| Probes | The solar system from above, with 11 spacecraft | See how long a hello takes to arrive |

The panel beside the picture shows one thing at a time: a list, a topic or a card. A Back button leads out.

The page opens with the next thing they can see with their own eyes, such as "Look up today at 6:53 AM."

## 3. Topics on the globe

| Topic | Shows | Why it is there |
| --- | --- | --- |
| What finds your phone | GPS, with a line from each one in reach | People use it daily and never see it |
| What answers with no signal | Globalstar, which carries iPhone emergency messages | Tells you which way to face |
| What watches the weather | GOES, NOAA, Metop and others | Links to live pictures |
| What is losing height | The lowest satellites still sinking, and what came down lately | Robert's firm ask |
| What has a story | 21 historic satellites | Robert's ask |
| Everything at once | All of them, loaded only when chosen | One moment of awe, then back to calm |

Starlink has no topic of its own **(default)**. It is the blue in "Everything at once", which says how much of the sky it fills.

## 4. Balloons

Weather services launch together twice a day. Each balloon climbs for about two hours, pops, and comes down on a parachute. People go and find them.

- A round shape is climbing, a half-round one is falling, and a hollow dot is down.
- Following shows new readings and the likely landing spot as SondeHub works them out.
- Safety and manners come with it: a balloon with gas left in it is a fire risk, land has owners, and power lines, roads and railways are never worth it.
- The rules for using SondeHub are in `docs/DATA.md`. They are firm.
- When the live service cannot be reached, the page shows real readings from December 25, 2026, and says so.

## 5. Probes

- Voyager 1 leads, because it is just over one light-day away.
- Distance is squeezed so that Mercury and Voyager both fit. The page says so.
- Only the outer probes and large planets carry labels until someone taps or zooms. That keeps the crowded middle quiet.
- Statuses change. Voyager 1 stopped returning data on November 14, 2026, so check its card before launch and every month after.

## 6. What already works

All four views, on desktop and phone, by touch, mouse and keyboard. Pass times, planet positions, balloon following, search, saved place and the refresh scripts.

| Checked against | Result |
| --- | --- |
| Standard satellite model, three days out | Typically about 10 km off |
| Space Station pass times | Within a minute |
| PyEphem planets | Within 0.1° |
| NASA Horizons, Voyager 1 a month on | Matches |
| Live balloon feed | Works against a local stand-in, **not yet against SondeHub itself** |

Satellites that are about to fall drift faster, so their positions are good for about half a day.

## 7. Order of work

**Step 0. Prove the live sources.** Do this before any polish.
1. Put the kit in a new repository and run the workflow by hand. Confirm that CelesTrak and Horizons answer GitHub's machines.
2. Open the page locally during a launch wave, around 7 AM or 7 PM Eastern. Load balloons, follow one, and confirm that readings and a landing spot arrive.
3. Draft a short email for Robert to send to support@sondehub.org: what Asteria is, its address, how little it asks for, and whether they would prefer something else.

**Gate:** all three sources work, and Robert has sent the email. If CelesTrak refuses GitHub, run the scripts on the Mac mini and push the files.

**Step 1. The phone in your hand.**
1. A "Use my location" button beside the city list. It asks only when tapped and stays in the page.
2. A "Point my phone" button in Sky that turns the dome with the compass. iPhones need permission from a tap.

**Gate:** Robert stands outside with an iPhone, and the Moon or a planet is where the page says.

**Step 2. Your picture from space.** Test whether the page can load a recent Sentinel-2 image of the area directly, with no server. If it can, show it on the Sentinel-2 card with its date. If not, keep the link.

**Step 3. Get the facts right.** Give every story and probe a source, fix what does not hold up, and pass `npm run release`.

**Step 4. Launch.** Point asteria.awrylabs.com at GitHub Pages, add a page to awrylabs.com, and check it on an iPhone, an Android phone and with VoiceOver.

## 8. Done means

- The first screen shows 12 things or fewer, all with readable names, at phone width.
- It loads under 300 KB before "Everything at once", not counting fonts.
- Everything on the picture can be reached from the panel by keyboard.
- With every source switched off, it still opens, shows its last data and says how old that is.
- `npm run release` passes.

## 9. Risks

| Risk | What to do |
| --- | --- |
| SondeHub closes its service to outside apps | The balloon view falls back to a link. Nothing else depends on it |
| GitHub pauses scheduled jobs after 60 quiet days in a public repository | It emails first. The page also shows the age of its data |
| A highlighted satellite dies or falls | The script warns when one is missing. Check statuses monthly |
| Someone gets hurt chasing a balloon | Keep the safety note on the balloon view, not behind a link |

## 10. Open questions for Robert

1. Is the list of 10 highlights right? They are the Space Station, Tiangong, Hubble, BlueBird 6, GOES-19, Sentinel-2C, Landsat 9, NOAA-21, AO-7 and Vanguard 1.
2. Should Starlink get its own topic?
3. Public or private repository? GitHub Pages needs a paid plan for a private one.
