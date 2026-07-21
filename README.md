# Conflict Clasher 🔊

**Never miss a must-see set again.** Conflict Clasher is a Python tool that takes a festival lineup, your crew's artist preferences, and stage walk times — then detects schedule conflicts, builds an optimized personal schedule for every member of your crew, and maps out where the group splits and reconverges throughout the night.

Built by a bass music fan who got tired of choosing between Of The Trees and Subtronics at 10 PM.

## What It Does

- **Conflict detection** — scans the full lineup and flags every pair of overlapping sets, including how many minutes they clash.
- **Personal schedule optimization** — each crew member rates artists 1–5, and the resolver brute-forces the highest-value non-conflicting schedule for each person. Must-sees (5s) are weighted quadratically, so the algorithm fights hard to keep them.
- **Walk-time awareness** — schedules are penalized when the gap between sets isn't long enough to physically get from one stage to the next. No more "we can totally make it across the festival in 4 minutes" delusions.
- **Crew split map** — a timeline showing where everyone in the group is at each point in the night, so you know exactly when the crew splits for different stages and when to rally back up.

## Quick Start

```bash
npm install
npm run dev      # http://localhost:5173
```

Everything runs in the browser — there is no server, no database, and nothing
to pay for. `npm run build` emits a static `dist/` you can drop on GitHub Pages,
Netlify, or Cloudflare Pages for free.

Prefer the terminal? `npm run smoke` prints the same conflicts, schedules, and
split map as plain text.

## Project Layout

```
src/
├── data/          the three JSON files below — edit these to plan your night
├── lib/           the resolver: pure TypeScript, no React, no DOM
│   ├── time.ts          parsing + the post-midnight rule
│   ├── conflicts.ts     overlap detection
│   ├── walk.ts          stage-to-stage walk times
│   ├── combinations.ts  non-overlapping set selections
│   ├── scoring.ts       rating² minus rushed-transition penalties
│   ├── optimizer.ts     picks the best night per person
│   ├── splitMap.ts      where the crew is, minute by minute
│   └── validate.ts      warns about typos in the data
└── components/    presentational React — they only format what lib/ computes
```

The split keeps the interesting part (`lib/`) readable and testable on its own.

## Configuration

Three JSON files in `src/data/` drive everything:

**`lineup.json`** — the festival schedule. Each set has an artist, stage, start, and end time. Times past midnight (before 6 AM) are automatically treated as belonging to the same festival night.

**`walk_times.json`** — a stage-to-stage matrix of walk times in minutes. Unknown pairs default to 10 minutes.

**`crew_prefs.json`** — each person's artist ratings on a 1–5 scale. Only rated artists are considered for that person's schedule. A 5 means "I will riot if I miss this."

## Example Output

```
=== CONFLICTS IN LINEUP ===
  Of The Trees (Tripolee) vs Subtronics (Ranch Arena) — 45 min overlap

=== OPTIMIZED SCHEDULES ===
Liam:
  21:00–22:15  Jade Cicada @ The Observatory
  22:00–23:15  Of The Trees @ Tripolee

=== CREW SPLIT MAP ===
22:30  Tripolee: Liam, Maya | Ranch Arena: Tyler
```

## How the Optimizer Works

For each person, the resolver considers every possible combination of the sets they rated, filters out combinations with overlapping times, and scores the rest:

- **+rating²** for each set attended (a 5-rated set is worth 25 points, so must-sees dominate)
- **−3** for each transition where the walk time exceeds the gap between sets

Brute force is fine for realistic inputs (under ~20 rated sets per person). If you're rating an entire 100-act lineup, swap in weighted interval scheduling — see the roadmap.

## Roadmap

- [x] Web UI so the crew can enter preferences from their phones — built in
      React/TypeScript rather than Streamlit, so it deploys as a free static
      site with no backend. Currently reads baked-in JSON; in-browser editing
      is the next step.
- [ ] Lineup import from Clashfinder
- [ ] "Togetherness" scoring — bonus points for sets the whole crew attends
- [ ] Multi-day festival support
- [ ] Export schedules to Google Calendar / .ics
- [ ] Partial-set support ("catch the first 30 min of X, then run to Y")

## License

MIT. Take it, remix it, bring it to the rail.
