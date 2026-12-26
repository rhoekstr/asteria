# Asteria

Starter kit for Claude Code, December 26, 2026. A working draft, not a mockup.

- `CLAUDE.md`: working rules
- `docs/PRD.md`: what to build, in what order, and the gates
- `docs/DATA.md`: every data source, its rules and its quirks
- `web/`: the site itself. Plain files, no build step
- `scripts/`: refresh the satellites and probes
- `tests/`: checks against independent reference values
- `.github/workflows/site.yml`: refresh three times a day and deploy to GitHub Pages, the way WOPR does

Run it: `npm start`, then open http://localhost:8000
Test it: `npm test`
Check it is ready to launch: `npm run release` (fails until every story has a source)

Start with: "Read CLAUDE.md and the docs, then do step 0."
