# Setwise — Offline-First iOS Plan

*Reconciled 2026-07-23.*

Turning Setwise from a static web app into an iOS app that works with zero
connectivity once your data is loaded — the "I'm in the middle of the crowd
at Ranch Arena with one bar and 12% battery" case.

**Chosen approach: Capacitor.** Rationale and alternatives in [Appendix A](#appendix-a-why-capacitor).

---

## Status / what's done

Commits on local `main` (nothing pushed yet):

| Commit | What |
|---|---|
| `24f364d` | **Phase 0a — fold-in DONE.** Multi-festival picker merged; fixed two defects found along the way (a missing `describeDay()`, per-day validation false-positives). |
| `d29f831` | Dead flat JSONs deleted (`lineup.json`, `walk_times.json`, `crew_prefs.json`) — the seeder now has exactly one source. |
| `6a5ea38` | This plan doc salvaged out of a worktree into `docs/`. |
| `64f7e81` | **Phase 1 — IndexedDB storage DONE and tested.** `src/storage/{fingerprint,types,db,meta,festivals,seed,index}.ts`. Verified by `scripts/seed-test.ts` (`npm run test:seed`) against `fake-indexeddb` — **22 checks across all six branches, all pass**, including the money case (official times taken, ratings kept). |
| `0128b5d` | **Phase 2.5 — PWA checkpoint DONE.** `vite-plugin-pwa`, Vite base moved from `./` to `/setwise/`, manifest + icons, iOS Add-to-Home-Screen meta tags. |

Also done: both git worktrees removed and pruned (`git worktree list` shows only `main` now). Bundle ID **confirmed by the user: `io.github.bwiq.setwise`**.

**Still pending:**
- Phase 0b **folder rename** (`/Users/liammiddleton/Conflict Clasher ` → `/Users/liammiddleton/setwise`) — worktree cleanup is done, so only the `mv` itself remains. The user runs it after this session ends.
- Phase 2 (editing UI) — not started.
- Phase 3+ (Capacitor) — blocked on the Xcode download.

Tree is green: `npm run typecheck`, `npm run build`, `npm run smoke`, and `npm run test:seed` all pass.

---

## 0. The reframe: this was never a rewrite

The app has **no runtime network dependency at all.** A grep of `src/` for
`fetch(`, `XMLHttpRequest`, `axios`, `navigator.*`, and any `http(s)://` URL
returns nothing. As of Phase 1, the load path is:

- `App.tsx`'s first-launch effect calls `runSeed(FESTIVALS)`, then reads
  everything back from **on-device IndexedDB** — not from the bundled JSON
  directly (`App.tsx:39-66`)
- `src/lib/` computes conflicts, schedules, and the split map as pure
  TypeScript, exactly as before
- nothing here ever touches the network

So "requires internet 24/7" was always a **deployment** property (a browser
has to fetch the page once), not an architectural one. There's no GPS
anywhere either — walk times come from a static per-festival matrix — so
being deep in a crowd poses no location-lock problem.

The pivot is still two things, and the first is now **done**:

1. ~~Make the baked-in data editable and persisted on-device~~ → **storage
   layer shipped (Phase 1).** What's left is the *editing UI* on top of it
   (Phase 2) — persistence without a way to change what's persisted is still
   read-only.
2. **Get the code onto the phone** so loading it needs no network →
   Capacitor (Phase 3), blocked on the Xcode install.

---

## 1. Corrected phase sequence

Phase 0 (GitHub import) is gone — the repo is live at `github.com/bwiq/setwise`.

| # | Work | Blocked by | Toolchain | Status |
|---|---|---|---|---|
| 0a | Fold in multi-festival picker; delete dead flat JSONs; typecheck + smoke; commit | — | Browser-only | ✅ DONE |
| 0b | Remove + prune git worktrees; delete stale branches; `mv "/Users/liammiddleton/Conflict Clasher " /Users/liammiddleton/setwise` | 0a | Browser-only | ⚠️ Worktrees removed — only the `mv` remains |
| 1 | IndexedDB layer around `Festival`/`FestivalDay`; picker reads the DB, registry becomes seed-only | 0a | Browser-only | ✅ DONE |
| 2 | Editing + paste-JSON import; per-person recompute + debounce; optimizer input guard (§3) | 1 | Browser-only | ⬜ Not started |
| 2.5 | **PWA checkpoint**: `vite-plugin-pwa` + manifest on the existing Pages deploy; A2HS on real phones. Not the shipping vehicle (7-day eviction stands) | 1 | Browser-only | ✅ DONE |
| 3 | Capacitor wrap: `npx cap init Setwise io.github.bwiq.setwise --web-dir=dist` (§5) | Xcode + CocoaPods; 0b rename done | Gated | 🚫 Blocked on Xcode |
| 4 | Airplane-mode acceptance test (§6e, unchanged and still correct) | 3 | Gated | ⬜ Not started |
| 5 | Local notifications (needs a new `whoAmI` setting, §4) + AirDrop/share export carrying provenance | 4 | Gated | ⬜ Not started |
| 6 | Clashfinder import, `.ics` export | 2 | Browser-only except share-sheet | ⬜ Not started |

Phases 0b, 2, and 6 all proceed in a desktop browser — none of them need the
iOS toolchain. **Get the Xcode App Store download running now** if you
haven't; it's the sole critical path to the first device run, and CocoaPods
(`brew install cocoapods`) takes minutes once Xcode is in.

---

## 2. Blockers on this machine (verified 2026-07-23)

| Thing | Status | Action |
|---|---|---|
| **Xcode** | ❌ Only Command Line Tools installed (`xcode-select -p` → `/Library/Developer/CommandLineTools`) | Install full Xcode from the Mac App Store (~7–10 GB), then `sudo xcode-select -s /Applications/Xcode.app/Contents/Developer` |
| **CocoaPods** | ❌ `pod: command not found` | `brew install cocoapods` |
| **Node** | ✅ v20.20.2 | — |
| **Disk space** | ✅ ~522 GB free | — |
| **gh CLI** | ✅ authenticated as `bwiq` | — |
| **git remote** | ✅ `origin` → `github.com/bwiq/setwise.git` | — |
| **git worktrees** | ✅ removed and pruned | — |
| **Folder name** | ⚠️ `Conflict Clasher ` — trailing space, rename still pending | `mv "/Users/liammiddleton/Conflict Clasher " /Users/liammiddleton/setwise` — safe now that worktrees are gone |

> ⚠️ The rename only needed to wait on worktree cleanup, not anything else.
> Git registers worktrees by absolute path, so renaming the project folder
> while one still lived under `.claude/worktrees/` would have stranded it.
> That risk is gone; the `mv` is now a one-liner whenever the user wants to
> run it (outside this session, since a live session's cwd would be pulled
> out from under it).

Spaces plus a *trailing* space are a well-known source of breakage in Xcode
build phases and CocoaPods script phases, which pass paths through shell
without quoting in places. Do the rename before `cap add ios`.

---

## 3. Storage layer (Phase 1 — as built)

The flat `{ lineup, walkTimes, prefs }` record this plan originally proposed
is superseded. What actually shipped: **the `Festival` document is the
aggregate root; `FestivalDay` never gets its own store.** Days are
meaningless without festival-level `walkTimes`/`crewPrefs`, real festivals
run 2–60 KB, and the app already wants the whole festival for validation
(`App.tsx:92`, `festival.days.flatMap(...)`). One `put()` per edit, no
cross-store transactions, no over-normalization.

### Schema

DB `setwise`, **IndexedDB version 1**, two object stores (`src/storage/db.ts`):

```ts
// store "festivals", keyPath "id"
export interface StoredFestival {
  id: string                        // festival slug
  schemaVersion: number             // shape of `festival` below — see SCHEMA_VERSION
  festival: Festival                // domain object, verbatim
  origin: 'bundled' | 'imported' | 'created'
  seedFingerprint: string | null    // fingerprint of the bundled JSON this was seeded from
  factsModifiedAt: number | null    // set when the user edits lineup/stages/walkTimes/times
  prefsModifiedAt: number | null    // set when the user edits crewPrefs
  createdAt: number
}

// store "meta", keyPath "key" — { key, value } records:
//   "lastSelection"      → { festivalId, dayId }, restored on next launch
//   "pendingSeed:<id>"   → { fingerprint, detectedAt, declined? }
//   (eventually "whoAmI" — see §4, Risks)
```

**Two version numbers, deliberately distinct:**

- The **IDB database version** (`DB_VERSION = 1` in `db.ts`) governs stores
  and indexes, and only matters inside `onupgradeneeded`.
- **`SCHEMA_VERSION`** (`storage/types.ts`, currently `1`) governs the shape
  of the `Festival` object stashed inside each record, and would drive a
  lazy migration on read if it ever changes.

They're separate on purpose: you can reshape what a festival looks like
without touching how the database is opened, and vice versa. No indexes are
needed at this scale — the picker list is `getAll()` (`festivals.ts`, wrapped
by `loadFestivals()`).

### Seeding + bundled-vs-edited divergence

The scenario that forced this design is already sitting in the repo:
`src/data/festivals/edc-orlando-2026.json` ships today `dataStatus:
"lineup-only"` with a `roster` but no real set times. One day an app update
will ship it `confirmed`, with the actual schedule — quite possibly *after*
the crew has already rated every artist on their phones. "Seed only if
missing" would never deliver the real times. "Always overwrite" would nuke
the ratings.

The domain hands over a clean ownership split, and it's the whole design:
**`crewPrefs` is the user's data; everything else is festival *facts*.**
`runSeed()` (`src/storage/seed.ts`) walks every bundled festival on every
launch and picks one of six outcomes per festival, comparing a content
fingerprint (`fingerprint()`, FNV-1a over stably key-sorted JSON —
`src/storage/fingerprint.ts`) of the bundle against what was last stored:

1. **No stored copy** → seed it fresh: `origin: 'bundled'`, fingerprint
   recorded, both edit stamps `null`.
2. **Stored, pristine, and the bundle changed** → fast-forward silently:
   replace `festival` with the bundle wholesale, update the fingerprint. The
   ordinary app-update path — nothing to tell the user.
3. **Ratings edited, facts pristine** → take the bundle's facts, keep the
   stored `crewPrefs`, update the fingerprint, emit `facts-updated-prefs-kept`
   for a one-time banner ("EDC Orlando updated to official set times — your
   ratings kept."). **This is the money case**, and it's fully automatic —
   no prompt, no user action.
4. **Facts edited** (someone hand-fixed a time, or entered walk times by
   hand) → **never auto-overwrite.** Record a `pendingSeed:<id>` entry in
   `meta` once per new fingerprint and emit `update-pending`. No snapshot or
   diff UI needed — the stored copy *is* its own undo.
5. **Id collision with `origin: 'imported'` or `'created'`** (a friend
   AirDropped `edc-orlando-2026` before the app ever bundled it) → treated
   identically to case 4 — `factsAreProtected()` (`seed.ts:30-33`) returns
   true for *any* non-bundled origin, not just edited facts.
6. **Bundled festival removed from the registry** → not really a branch at
   all — it's simply never visited by the loop, and its stored copy lives on
   because the picker reads the database (`loadFestivals()`), never
   `FESTIVALS` directly.

`acceptPendingSeed(festivalId, bundled)` and `declinePendingSeed(festivalId)`
(also in `seed.ts`) are the two actions a pending-update banner needs:
accept takes the bundle's facts, keeps the stored `crewPrefs`, clears the
pending flag, and re-marks facts pristine so future bundle updates flow
automatically again; decline just marks the pending record `declined` so the
same fingerprint doesn't nag on the next launch. **Neither is wired to a
button yet** — `App.tsx` currently renders the notice text only
(`App.tsx:146-154`); wiring `[Take official data, keep my ratings]` /
`[Keep mine]` to these two functions is Phase 2 work.

All six branches — plus idempotence (re-running against an unchanged bundle
is a silent no-op) and the accept/decline paths — are exercised against a
real in-memory IndexedDB in `scripts/seed-test.ts`, run with `npm run
test:seed`. Current count, verified today: **22 checks, all pass.**

Architectural consequence, already true as-built: `src/data/festivals/`
(`FESTIVALS`) is now *input to the seeder only*. `App.tsx` never renders
`FESTIVALS` directly — it renders whatever `loadFestivals()` returns from
the database, which is why an edited or imported festival shows up, and why
a festival dropped from the registry doesn't disappear.

---

## 4. What breaks when data becomes editable (Phase 2)

**Done in Phase 1, ahead of the editor existing:**

- **`FestivalSelection` no longer holds object references.** It's
  `{ festivalId, dayId }` (`lib/types.ts:160-163`), resolved against the live
  festival list on every render (`App.tsx:75-80`). This was the one change
  that had to land *before* an editor could exist at all — otherwise every
  editor save would need to rebuild the selection and re-find the day by
  hand, and any stale reference would silently show pre-edit data.
- **The stale `useMemo(..., [])` problem is moot.** The old plan worried
  about a memo that "only ever runs once" needing its deps fixed once data
  became loadable. Since Phase 1 already loads asynchronously, `App.tsx`'s
  `result` memo correctly depends on `[selected]`, which itself depends on
  `[festivals, selection]` — there was never a stale, empty dep array to fix
  by the time this shipped.

**Still open, for Phase 2:**

- **Optimizer input is currently unbounded — this is correctness, not just
  jank.** `optimizePersonSchedule` is 2ⁿ over *rated* sets
  (`optimizer.ts:18-46`, `combinations.ts`). Baked data kept n small by
  authorship; an editable confirmed day (Shaky Knees Saturday already runs
  24 sets) with an enthusiastic rater hits 2²⁰⁺ combinations — hundreds of ms
  to outright hangs, per keystroke, per crew member, since the whole crew
  recomputes together. The API is already shaped for the fix
  (`optimizeCrew` just maps `optimizePersonSchedule` over each person), so
  the mitigations in order: recompute only the edited person; debounce
  ~250 ms during slider drags; a hard candidate cap (warn above ~22 rated
  sets). An O(n²) weighted-interval DP is the documented future fix, not
  something to build preemptively.
- **`warnAboutData` still runs over the whole weekend on every recompute**
  (`App.tsx:92`, `validate.ts`, O(people × ratings)). Once editing exists,
  live typing would fire the misspelling check mid-word ("Subtro…" flagged
  as unrecognized while typing "Subtronics"). Validate on commit/blur, not
  per keystroke.
- **`key={warning}` in the warnings list can still collide** (`App.tsx`,
  the `result.warnings.map(...)` block) — two identical warning strings
  would share a React key. Not yet exercised by real data, but worth fixing
  alongside the validate-on-commit change.
- **Set identity is still content-derived**: `id = artist__stage__start`
  (`time.ts:53`). Editing a start time changes the set's id, which would
  invalidate anything keyed on it — edit-form focus, future pins, eventual
  notification bookkeeping. Lineup entries need a real uid once editable.
- **`lib/` is pure but the app has shared references to guard against.**
  `PersonSchedule.sets` aliases the normalized lineup objects — safe only
  while nothing mutates in place. Rule for Phase 2: storage returns fresh
  objects (IndexedDB's own structured-clone-on-read already helps here), the
  editor does immutable updates, and every edit is a whole-document `put()`.
  An in-place `festival.crewPrefs[p][a] = 4` would both dodge the memo (same
  object reference) and race the IDB structured clone mid-write.
- **The roster-only branch and its copy.** Adding the first set to an empty
  day flips `App.tsx`'s `day.lineup.length === 0` branch
  (`App.tsx:168-190`) — the editor has to be reachable from *both* states.
  The picker's "Somewhere missing? Drop a JSON file in
  `src/data/festivals/`" hint (`FestivalPicker.tsx:72-75`) is still accurate
  today (editing the registry does change what a fresh device seeds from)
  but will read as incomplete the moment in-app editing exists — plan to add
  a second sentence there in Phase 2, not replace it.

---

## 5. Risks the old plan got wrong or missed

- **The 64-notification cap gets materially worse under multi-day — and
  exposes a missing concept.** Two alerts per set (set-start + leave-now) ×
  ~8 sets/day × 3 days ≈ 48–60 pending for *one person, one festival* — near
  the cap before a second festival's stale alerts or any crew view enters
  the picture. iOS silently drops the overflow past 64. Required design:
  schedule only a rolling window (next 24 h), cancel-all + reschedule on
  every app open and selection change, scope to the active festival — and
  scope to **"me"** specifically. The app has no notion of which crew member
  the device belongs to (`crewPrefs` is symmetric across everyone). A
  `whoAmI` entry in the `meta` store (already scaffolded — see the comment
  in `storage/meta.ts`, not yet written) is a hard prerequisite for Phase 5.
- **`DataStatus` provenance already survives storage, by construction — but
  don't let it get mutated, and it still has to survive export.**
  `dataStatus`/`dataNote` live inside `Festival`, so as-built they persist
  for free every time a `StoredFestival` is written. The open gap: once a
  user hand-enters set times on a `lineup-only` festival, showing either
  `confirmed` or "Set times not announced" would be a lie either way. Don't
  extend the authored `DataStatus` union — keep it as *authored* provenance
  and render a second "edited" badge off `factsModifiedAt` instead.
  `DataStatusBadge.tsx`'s exhaustive `Record<DataStatus, string>`
  (`DataStatusBadge.tsx:14-18`) makes any future union change compile-checked
  either way, which is a nice guardrail already in place. Critically,
  provenance has to ride along on **export** too (Phase 5/6): an
  AirDrop/QR/file payload must carry `dataStatus` + `dataNote` + the edited
  flags, or a recipient's app presents hand-guessed times as official — the
  exact failure this field exists to prevent.
- **Registry-vs-DB duality — already resolved correctly as-built, but worth
  guarding as a regression.** Pre-Phase-1 this was a risk; post-Phase-1 it's
  an invariant that already holds: `App.tsx` never reads `FESTIVALS`
  directly for rendering, only `loadFestivals()` (the DB). The one way to
  break this later is a careless `festivals={FESTIVALS}` creeping back into
  a component prop during Phase 2 work — worth a lint rule or at least a
  code-review note, since a silent regression here would resurrect deleted
  festivals on every launch.
- **QR sizing under multi-festival** — still open, not built. A prefs sync
  payload of `{festivalId, person, ratings}` (~1 KB) fits a QR code; a full
  confirmed 3-day `Festival` (7.5 KB for the current sample data,
  realistically 30–60 KB for a real 3-day lineup) does not — AirDrop/file
  transfer only for whole-festival sharing.
- **Belt-and-suspenders for the acceptance test** — still just an idea, not
  built: Capacitor's container IndexedDB is the right call (Appendix A
  stands), but a periodic JSON dump of the DB to the app's Documents
  directory via Capacitor Filesystem would be ~20 lines, would double as the
  AirDrop export format, and would make the overnight airplane-mode test
  (§6e) survivable even if WKWebView storage ever misbehaves.

---

## 6. PWA checkpoint (Phase 2.5 — done)

Built in `0128b5d`, ahead of the Capacitor wrap, specifically because a
persistence layer already existed to test against (an installed shell with
nowhere to put data would prove nothing).

- **`vite-plugin-pwa`**, `registerType: 'autoUpdate'` — the service worker
  updates itself silently on the next launch, which is fine for a personal
  tool with no auth or user-facing update flow to protect
  (`vite.config.ts`).
- **Vite `base` moved from `'./'` to `/setwise/`** — an *absolute* base,
  not the old relative one. This was required, not cosmetic:
  `vite-plugin-pwa` computes the service worker's scope and its precache
  URLs from `base`, and a relative base produces a worker scoped to the
  wrong directory with precache entries that don't resolve. The app is
  deployed to GitHub Pages at `https://bwiq.github.io/setwise/`, so
  `/setwise/` is also just correct for where it actually lives.
  > ⚠️ This has a real consequence for Phase 3 — see the note in §5 (Capacitor
  > wrap) below. The old plan's claim that the Vite config needs nothing
  > changed for a WebView is no longer true.
- **Manifest + icons**: `theme_color`/`background_color` `#0b0b10`,
  `display: 'standalone'`, `orientation: 'portrait'`, icons at
  `public/{pwa-192,pwa-512}.png`. `start_url`/`scope` are both `'.'`, which
  resolves against the manifest's own URL so they stay correct on the
  project subpath without hard-coding `/setwise/` a second time.
- **iOS Add-to-Home-Screen meta tags** in `index.html`:
  `apple-mobile-web-app-capable` (launches fullscreen, no Safari chrome),
  `apple-mobile-web-app-status-bar-style`, `apple-mobile-web-app-title`, and
  a real `apple-touch-icon` PNG so iOS doesn't fall back to a screenshot of
  the page as the icon.
- **Precaches the static shell** (13 entries per the `globPatterns` in
  `vite.config.ts`) so a cold, offline launch has every asset it needs. The
  app's actual *data* lives in IndexedDB, not in the precache — the
  precache is the shell, the DB is the content.

**On-device install, for testing today:** push to `main`, open
`https://bwiq.github.io/setwise/` in mobile Safari, Share → **Add to Home
Screen**. That's a real installed app icon backed by the Phase 1 storage
layer, usable right now, with zero iOS toolchain required.

> ⚠️ **This is a checkpoint, not the shipping vehicle.** iOS evicts an
> unused PWA's storage — including IndexedDB — after roughly 7 days of
> non-use. A festival app opened a handful of weekends a year is exactly the
> usage pattern that eviction targets. The PWA is genuinely useful for
> testing the storage layer and the UI on a real phone right now, but the
> durability win still requires Capacitor (Phase 3) — see Appendix A.

---

## 7. Capacitor wrap (Phase 3 — blocked on Xcode)

Only after Phase 2 (editing) works well in a desktop browser and Phase 0b
(the rename) is done.

```bash
npm i @capacitor/core
npm i -D @capacitor/cli
npx cap init Setwise io.github.bwiq.setwise --web-dir=dist

npm i @capacitor/ios
npm run build          # must run before cap add — it needs dist/ to exist
npx cap add ios

npx cap doctor         # verifies Xcode/CocoaPods/versions — run this if anything is off
npx cap open ios       # opens Xcode
```

**Bundle ID: `io.github.bwiq.setwise`, now decided.** The original draft of
this plan proposed `com.liammiddleton.conflictclasher`, which was doubly
stale — wrong app name, and it re-embeds the personal name the "Trim
identifying details" commit deliberately scrubbed from the repo. Bundle IDs
are visible in TestFlight/App Store metadata, so that would have undone the
scrub. `io.github.bwiq` is a namespace the user demonstrably controls (it's
the GitHub org/user the repo lives under); swap to a real reverse-domain
only if one is owned before the first TestFlight upload — **after** that,
the bundle ID is effectively permanent. Changing it later means a
brand-new app as far as iOS is concerned: a fresh provisioning record and a
fresh App Store listing, and the crew's already-installed apps (with their
on-device IndexedDB) are orphaned rather than upgraded. The display name
(`Setwise`) stays cheap to change anytime — it isn't the thing TestFlight
and the App Store key off of.

> ⚠️ **New wrinkle from the PWA checkpoint: `base` is no longer `'./'`.**
> The old plan's Appendix B said the existing Vite config needed nothing
> changed for a `capacitor://` WebView, on the strength of `base: './'`
> emitting relative asset paths. That's no longer the config — Phase 2.5
> moved `base` to the absolute `/setwise/` (§6, required for the PWA's
> service worker scope). A production `dist/` built with that base emits
> `index.html` referencing `/setwise/assets/...`, but `cap sync` copies
> `dist/`'s contents to the *root* of the app's local web server
> (`ios/App/App/public/`) — so the physical files sit at `/assets/...`
> while the HTML asks for `/setwise/assets/...`, a 404 in the WebView.
> Resolve this **before** the first `cap sync`, not after debugging a blank
> screen: either build for Capacitor with `--base=./` (a second build
> target/script, since GitHub Pages still needs `/setwise/`) or configure
> Capacitor's `webDir` output layout to match. This didn't exist as a
> problem when the original plan was written, because the base hadn't moved
> yet.

**The one config that still matters for offline:** in
`capacitor.config.ts`, leave `server.url` **unset** for real builds. Setting
it points the WebView at a remote URL, which reintroduces exactly the
network dependency this whole project removes. It's only for live reload
(§8d), and it must not ship.

### Storage durability — the concrete win over the PWA checkpoint

In a Capacitor app, IndexedDB lives in the app's own container. It is
**not** subject to the ~7-day eviction Safari applies to unused
website/PWA storage (§6). For an app opened a handful of weekends a year,
that difference is the whole ballgame — it's the reason Capacitor exists in
this plan at all, not just the PWA checkpoint.

---

## 8. Testing on your device, with real dev tools

This was a specific ask, so: **you get full Safari DevTools attached to the
app running on your actual iPhone.** Not a simulator approximation — the
real thing. Nothing here changed from the original plan; it's still correct.

### 8a. One-time device setup

1. **iPhone:** Settings → Privacy & Security → **Developer Mode** → On. The
   device restarts. (Required on iOS 16+ to run development builds; it's easy
   to miss and the failure message is unhelpful.)
2. **iPhone:** Settings → Apps → Safari → Advanced → **Web Inspector** → On.
3. **Mac:** Safari → Settings → Advanced → check **"Show features for web
   developers"**.
4. Plug the phone in via USB and trust the Mac.

### 8b. Signing (free vs paid)

In Xcode → target **App** → Signing & Capabilities → add your Apple ID as a
Personal Team.

- **Free:** works immediately, but the build **expires after 7 days** and
  the app stops launching until you re-deploy from Xcode. Fine for
  development.
- **$99/yr Apple Developer Program:** removes the expiry, and is required
  for TestFlight (the sane way to get builds onto your crew's phones) and
  the App Store.

For a personal crew tool, free provisioning may honestly be enough — but if
you want your friends running it at a festival, you want TestFlight, which
means paying.

### 8c. Attach DevTools

With the app running on the connected phone: **Safari → Develop → [your
iPhone] → Setwise**. You get the full inspector — console, network,
elements, sources, breakpoints, **and the Storage tab where you can watch
IndexedDB directly.** That last one is how you'll actually debug the
persistence layer.

### 8d. Live reload during development

```bash
npx cap run ios --livereload --external
```

This points the WebView at the Vite dev server on your Mac's LAN IP, so
edits hot-reload on the device. Both must be on the same Wi-Fi.

> ⚠️ **Live reload mode is online by definition** — the app is loading from
> your Mac. It masks precisely the failure you care about. Never treat a
> passing live-reload session as evidence that offline works.

### 8e. The acceptance test that actually matters

This is the one that proves the project succeeded:

1. `npm run build && npx cap sync && npx cap run ios` — a **production**
   build, no live reload, installed on the phone
2. Import your festival data
3. **Force-quit the app**
4. Put the phone in **airplane mode**
5. Relaunch

Everything must work: schedules, conflicts, split map, all of it. Then leave
it in airplane mode overnight and relaunch again — that catches storage that
was only ever sitting in memory.

Worth doing on a phone at low battery in Low Power Mode too, since that's
the actual field condition.

---

## 9. Offline-specific features worth building (Phase 5)

These become possible once native, and they're what make it feel like an
app rather than a bookmarked page.

### Local notifications — the killer feature

You already compute walk times. "Leave The Observatory **now** or you won't
make Subtronics" is the single most valuable thing this app could do at a
festival.

- Use `@capacitor/local-notifications`. **Local**, not push — push requires
  a network and is therefore disqualified.
- Schedule the whole night's alerts at import time, while you still have
  data.
- ⚠️ **iOS caps pending local notifications at 64 per app**, and multi-day
  makes this worse than the original estimate — see §5 for the math and the
  `whoAmI` prerequisite this now needs.

### Crew sharing must stay offline

Your origin story is the group-chat nightmare. If sharing a plan requires a
backend, you've reintroduced the dependency this whole project exists to
remove. Offline-capable options:

- `@capacitor/share` → the iOS share sheet → **AirDrop** works with no
  infrastructure whatsoever and is perfect at a festival
- QR display/scan for direct device-to-device pref sync (mind the size
  limit — §5)
- Export `.ics` (already on the roadmap) and AirDrop the file

Whatever ships here has to carry `dataStatus`/`dataNote`/edited-flags along
with the schedule — see §5.

### Other native affordances

- **Keep-awake** while the split map is on screen, so you're not fighting
  the lock screen at the rail
- **Haptics** on the "leave now" alert — you will not hear a notification in
  front of a bass stack
- A **high-contrast / max-brightness** mode. Reading a dark-themed schedule
  in direct sun is genuinely hard, and the current theme is `#0b0b10`.

---

## Appendix A: Why Capacitor

| | Capacitor ✅ | PWA | React Native |
|---|---|---|---|
| Code reuse | Ships your exact Vite build unchanged | Same | `lib/` ports; **all** components + CSS rewritten |
| Storage durability | App container — no eviction | ⚠️ iOS evicts after ~7 days unused | Native |
| Local notifications | Full support | Limited on iOS | Full support |
| Distribution | TestFlight / App Store | Add to Home Screen | TestFlight / App Store |
| Cost | $99/yr for real distribution | Free | $99/yr |
| Effort here | Low | Lowest — already built (§6) | High |

The deciding factor is **storage eviction**. A festival app gets opened a
few weekends a year; iOS clearing a PWA's IndexedDB after 7 days of non-use
means your crew re-imports everything at the gate with no signal — the exact
scenario this project exists to prevent. The PWA checkpoint (§6) is real and
useful for testing, but it's a waypoint, not the destination.

React Native is overkill: it would rewrite ~400 lines of working UI for a
mostly-cosmetic gain, and `src/lib/` — the only part worth protecting —
ports cleanly either way.

---

## Appendix B: What does *not* need to change

- **Seven of the eight pure resolver modules in `src/lib/`** —
  `time.ts`, `conflicts.ts`, `walk.ts`, `combinations.ts`, `scoring.ts`,
  `optimizer.ts`, `splitMap.ts`, `validate.ts`. Pure functions over plain
  data, no DOM, no network — genuinely untouched through Phase 1. This is
  the payoff for the architecture chosen at the start.
- **Almost all of `src/lib/types.ts`** — the one honest exception:
  `FestivalSelection` changed shape in Phase 1 (object refs → ids, §4),
  a 13-line diff. Every other type in that file — `Festival`, `FestivalDay`,
  `RawSet`, `ScheduleSet`, `WalkTimes`, `CrewPrefs`, `DataStatus`, and the
  rest — is unchanged.
- **All of `src/components/`** — they only format what `lib/` computes.
  `FestivalPicker.tsx` and `DataStatusBadge.tsx` are new *since* the original
  plan (added in the 0a fold-in) but are themselves presentational; they
  don't touch storage.
- **Compute cost** — the brute-force optimizer runs on data change, not
  continuously. It is not a battery concern; don't optimize it preemptively.
- **`vite.config.ts`'s plugin list and dev server settings** — only `base`
  moved (§6), and that was a deliberate, necessary change, not something
  left to fix later.

**New since the original plan, all real and all shipped:**
`src/storage/` (the persistence layer, §3), `src/data/festivals/` (the
multi-festival registry that replaced the three flat JSONs),
`src/components/FestivalPicker.tsx` and `DataStatusBadge.tsx`, and the PWA
plumbing in `vite.config.ts` + `index.html` (§6).
