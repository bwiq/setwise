# Setwise 🔊

**Never miss a must-see set again.** Setwise is a TypeScript web app that takes a festival lineup, your crew's artist preferences, and stage walk times — then detects schedule conflicts, builds an optimized personal schedule for every member of your crew, and maps out where the group splits and reconverges throughout the night.

Built by a bass music fan who got tired of choosing between Of The Trees and Subtronics at 10 PM.

## What It Does

- **Conflict detection** — scans the full lineup and flags every pair of overlapping sets, including how many minutes they clash.
- **Personal schedule optimization** — each crew member rates artists 1–5, and the resolver brute-forces the highest-value non-conflicting schedule for each person. Must-sees (5s) are weighted quadratically, so the algorithm fights hard to keep them.
- **Walk-time awareness** — schedules are penalized when the gap between sets isn't long enough to physically get from one stage to the next. No more "we can totally make it across the festival in 4 minutes" delusions.
- **Crew split map** — a timeline showing where everyone in the group is at each point in the night, so you know exactly when the crew splits for different stages and when to rally back up.
- **Multi-festival, multi-day** — pick a festival, pick a day, and every part of the app plans around just that day (you can't walk from a Friday set to a Saturday one). Your picks persist on-device, so relaunching the app lands you right back where you left off.

## Quick Start

```bash
npm install
npm run dev      # http://localhost:5173/setwise/
```

Everything runs in the browser — there is no server, no database, and nothing
to pay for. `npm run build` emits a static `dist/` you can drop on GitHub
Pages, Netlify, or Cloudflare Pages for free. `npm run preview` serves that
build locally at http://localhost:4173/setwise/.

Setwise is also installable straight to a phone's home screen (it's a PWA) —
open the deployed site in mobile Safari and use Share → Add to Home Screen
for a real full-screen app icon. See `docs/IOS_PLAN.md` for the details and
for the eventual native-app plan.

Prefer the terminal? `npm run smoke` prints the same conflicts, schedules,
and split map as plain text, for every festival and every day. Point it at
one: `npm run smoke -- <festival-id> <day-id>` (or just `npm run smoke --
<festival-id>` for every day of that festival). `npm run test:seed`
exercises the on-device storage reconciliation logic (see Configuration
below) against a fake IndexedDB — useful if you're touching `src/storage/`.

## Project Layout

```
src/
├── data/
│   └── festivals/       the festival registry — one JSON file per festival,
│                         used to seed on-device storage on first run
├── storage/              on-device persistence + first-run seeding
├── lib/                  the resolver: pure TypeScript, no React, no DOM
│   ├── time.ts               parsing + the post-midnight rule
│   ├── conflicts.ts          overlap detection
│   ├── walk.ts                stage-to-stage walk times
│   ├── combinations.ts       non-overlapping set selections
│   ├── scoring.ts             rating² minus rushed-transition penalties
│   ├── optimizer.ts           picks the best night per person
│   ├── splitMap.ts            where the crew is, minute by minute
│   └── validate.ts            warns about typos in the data
└── components/            presentational React — they only format what
                            lib/ computes
    ├── FestivalPicker.tsx      pick a festival, then a day
    ├── DataStatusBadge.tsx     shows how trustworthy a festival's data is
    └── ...
```

The split keeps the interesting part (`lib/`) readable and testable on its
own, with `storage/` as the one layer that's allowed to know about
IndexedDB.

## Configuration

The unit of data is a **`Festival`** (`src/lib/types.ts`): `id`, `name`,
`year`, `location`, `dateRange`, `blurb`, `emoji`, `dataStatus`, `dataNote`,
`stages`, `walkTimes`, `crewPrefs`, and a list of `days`. Each
**`FestivalDay`** (`id`, `label`, `date`, `lineup`, and an optional `roster`
for days without set times yet) is the unit the resolver actually plans
around — conflicts, schedules, and the split map only make sense *within* a
single day, since you can't walk from a Friday set to a Saturday one.
`walkTimes` and `crewPrefs` live at the festival level, because the venue
map and your ratings hold for the whole weekend.

**`dataStatus`** is one of `confirmed`, `lineup-only`, or `sample`, and it's
shown everywhere the schedule is — the optimizer will happily and
confidently plan a night around invented set times, so the honest thing is
to keep the provenance visible rather than let a guess masquerade as fact.
`dataNote` is the human-readable explanation shown alongside it.

**Adding or editing a festival**: drop a JSON file in `src/data/festivals/`
shaped like the ones already there and add it to the registry in
`src/data/festivals/index.ts`. That file becomes the **first-run seed** for
that festival, not a live source the app re-reads every launch — once a
festival exists on-device (in the browser's IndexedDB), the app reconciles
against the registry on every launch rather than blindly overwriting:

- If nothing's stored yet, or the stored copy is untouched, an updated
  registry file takes over automatically.
- If a crew has already rated artists but the schedule facts are still
  original, an updated registry file's facts (lineup, times, walk times) are
  taken and the ratings are kept — no prompt, it just happens.
- If someone's hand-edited the facts themselves (fixed a time, entered a
  walk time), the registry is **never** allowed to silently overwrite that —
  it's offered as an update instead.

That reconciliation is the most interesting piece of engineering in this
repo; the full six-case algorithm, the concrete scenario that forced it, and
how it's tested are all in [`docs/IOS_PLAN.md`](docs/IOS_PLAN.md).

## Example Output

```
$ npm run smoke -- shaky-knees-2026 fri

==================================================================
Shaky Knees 2026 — Friday (2026-09-18)
data: confirmed — Lineup, stages and set times are the official schedule published by the festival on 2026-06-16. Times are subject to change — re-check shakykneesfestival.com/schedule closer to the weekend. Walk times between stages are estimates, not official.
==================================================================

=== CONFLICTS IN LINEUP ===
  Ben Howard (Piedmont) vs Cartel (Ponce de Leon) — 60 min overlap
  Hot Mulligan (Peachtree) vs GoldFord (Criminal Records) — 60 min overlap
  Turnstile (Peachtree) vs Alice Phoebe Lou (Criminal Records) — 60 min overlap
  Fontaines D.C. (Piedmont) vs Danny Elfman (Ponce de Leon) — 60 min overlap
  Geese (Piedmont) vs Snow Strippers (Ponce de Leon) — 50 min overlap

=== OPTIMIZED SCHEDULES ===
Liam:  (57 pts)
  18:30–19:30  Geese @ Piedmont
  19:30–20:30  Turnstile @ Peachtree
  20:30–21:30  Fontaines D.C. @ Piedmont
  21:30–23:00  The Strokes @ Peachtree
Maya:  (54 pts)
  16:30–17:30  Ben Howard @ Piedmont
  19:30–20:30  Alice Phoebe Lou @ Criminal Records
  20:30–21:30  Fontaines D.C. @ Piedmont
Tyler:  (54 pts)
  16:30–17:30  Cartel @ Ponce de Leon
  17:30–18:30  Hot Mulligan @ Peachtree
  19:30–20:30  Turnstile @ Peachtree

=== CREW SPLIT MAP ===
16:30  Piedmont: Maya | Ponce de Leon: Tyler
17:30  Peachtree: Tyler | (roaming): Maya
18:30  Piedmont: Liam | (roaming): Maya, Tyler
19:30  Criminal Records: Maya | Peachtree: Liam, Tyler
20:30  Piedmont: Liam, Maya   [together]
21:30  Peachtree: Liam
```

(That's a real run against the bundled Shaky Knees data — not a made-up
example.)

## How the Optimizer Works

For each person, the resolver considers every possible combination of the
sets they rated, filters out combinations with overlapping times, and scores
the rest:

- **+rating²** for each set attended (a 5-rated set is worth 25 points, so
  must-sees dominate)
- **−3** for each transition where the walk time exceeds the gap between sets

Brute force is fine for realistic inputs (under ~20 rated sets per person).
If you're rating an entire 100-act lineup, swap in weighted interval
scheduling — see the roadmap.

## Roadmap

- [x] Web UI so the crew can enter preferences from their phones — React and
      TypeScript, so it deploys as a free static site with no backend.
- [x] Multi-day, multi-festival support — pick a festival, pick a day, and
      switch between both.
- [x] On-device persistence (IndexedDB) with a reconciliation layer that
      lets official updates land without clobbering your crew's ratings. The
      registry JSON is now first-run seed data, not the live source.
- [ ] In-browser editing UI for ratings, stages, and walk times — the
      storage layer above is the prerequisite and it's done; the editor
      itself is next.
- [ ] Lineup import from Clashfinder
- [ ] "Togetherness" scoring — bonus points for sets the whole crew attends
- [ ] Export schedules to Google Calendar / .ics
- [ ] Partial-set support ("catch the first 30 min of X, then run to Y")
- [ ] Native iOS app via Capacitor, for real offline durability and local
      "leave now" notifications — see [`docs/IOS_PLAN.md`](docs/IOS_PLAN.md)
      for the full plan, including where the PWA install above fits in as a
      testing checkpoint on the way there.

## License

MIT. Take it, remix it, bring it to the rail.
