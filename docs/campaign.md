# The campaign arc: a long world that opens in eras, a Codex you learn from, and verbs you earn

*Design note for epic `ja-xolq` (eras `.6`, Codex links `.7`, Codex ahead and carry-across `.8`, the aim's words `.9`, and the new slices below). Written 2026-11-30, against code at `2007dad`. **Not research**: nothing here is about real fungi or ants (the biology is in the notes each verb cites: [last-walk](last-walk.md), [stranger-ground](stranger-ground.md)). It is a structure over what the game already does, built from a repo survey (named under "What exists"), the owner's brief, and what the Last walk measures taught us. Every new mechanic still goes through the `adding-mechanics` skill; this note plans the frame they sit in.*

**The brief (owner, 2026-11-28 and after):** a long, persistent world; a first play that introduces elements clearly and feeds a Pokédex-like Codex with Wikipedia-style links; the player learns the mechanics **before** they may change strategy; eras that move on from reliable **milestones** (not from unity); "some level of direct impact" (the verbs); the player **cannot see ahead**, and what the Codex has opened carries into the next game.

## What exists (the survey)

- **The Codex** (`ui/codex.ts`, `ui/useCodex.ts`, `ui/guide.ts`): about 36 entries open on a cue (the first host, a host carrying food, a host below ground, a death, a mutation, unity, a taken host), about 14 at the start. The `seen` set is **already a browser-global notebook** (`localStorage` `jev-ants:codex-seen`) that a new game keeps; `forgetSeen` is the only reset. A locked entry shows "Not yet seen. It opens with …": it is visible, not hidden. **There is no link syntax between entries**: a mention is plain prose.
- **The tutorial** (`ui/tutorial.ts`): one fixed run (landing, waiting, the first host, a watch at 4× that ends when the host is groomed clean, dies or after 240 s, then the aim), once per browser. It does not introduce elements one at a time.
- **Chapters** (`colony/chapters.ts`, `ui/goal.ts`): seven numbered steps, a pure function of the game, shown as the top bar's goal line: land, host, spread (a quarter of the colony), queen, new queen, daughter, open. The furthest step is remembered per game, in memory only. **There is no era, no stored progress across games.**
- **The upgrade tree** (`colony/evolution.ts`, `ui/UpgradeTree.tsx`): 17 upgrades in a tree with needs; **in play the fog (PRD §96) draws only the levels held and the one to keep now; the Lab sees all** (this line first said the whole tree was drawn, which was out of date).
- **Saves** (`ui/saves.ts`): three IndexedDB slots, an autosave every 60 s; `SAVE_VERSION` 17. There is no profile object across games.
- **The endless world** (`colony/endlessWorld.ts`, `sleep.ts`): wild colonies sleep until the fungus's body comes within 280 cells, an awake cap of 4–6, saved with the game. Nothing runs while the page is closed.
- **The verbs:** Last walk is built (the button, the Codex entry, the card's "how far from home" line). Its measures (PRD §99.5–§99.7) say the verb arrives late (the first host is taken about 150 s in), moves neither the quarter nor the queen, and works by carrying the body outward: **the host farthest from its own nest wakes 3 times the colonies** the host with the most fungus does, with no cue of any nest.

## The arc: five eras, each opened by a measured milestone

An **era** is a stage of the world the player has earned. It opens what the page shows and offers; it never changes how an ant behaves. Triggers are the game's own reliable checkpoints (the progression assay measures them over seeds): so an era arrives by a milestone and never by luck.

| Era | Opens when | What it teaches (the Codex entries it opens) | What it offers | Existing hook |
|---|---|---|---|---|
| **1. Spores** | the start | the fungus, its spores, the colony's first jobs | watching; the first mutation | `chapterOf`: land, host (chapters 1–2) |
| **2. The host** | the first host | a host, food trails, the nest below, what the fungus senses | the Mutations drawer, tier 1 | chapter 3 (built map: "Slice 1 built") |
| **3. The colony** | a quarter of the colony infected (`SPREAD_SHARE`) | spread, grooming, resistance, the queen | tier 2; the aim's menu | chapter 4 |
| **4. The queen** | the queen infected | the queen, brood, new queens, daughters | the royal upgrades; the aim's free words | chapters 5–7 |
| **5. The wild** | the first wild colony woken | strangers, the wild, the last walk | **Last walk and its card line**; the next verbs | `Game.wakeSite` (new trigger) |

- **A fallen colony knocks back, gently** (the brief of `ja-xolq.6`): if the world's colony dies, the era falls back to **Spores** for the new world, but **the profile keeps the furthest era reached**, so the Codex and the offers the player earned stay open. *Open for the owner: whether the knock-back should exist at all.*
- **Eras 1–4 are the chapters regrouped, so their triggers are measured already** (`progression.mjs`: time to a quarter and to the queen, seeds 1–20, worst seed 174–333 s). Era 5's trigger is the first wild colony woken, which Assay C measured: 2 colonies by the body alone and 30 with a far host over seeds 1–6, so it is **reachable by choice, not by luck** only once Last walk is kept. That is a **circle to break** (Last walk is the Era 5 verb, and Era 5 opens on a wake): so Era 5 opens on the first wild colony woken, and nothing else (owner, 2026-12-04, PRD §102.6): a wake is late and unreliable without the verb, and that is accepted.

## "Learn before you change": three rules, all views

1. **The tree shows only what its prerequisites open** (`ja-xolq.8`): a node is drawn when every need is kept; the rest are a `?` tile. A view change in `UpgradeTree.tsx`, no colony change.
2. **The aim's free words are locked until Era 4** (`ja-xolq.9`): the menu stays (Unite, Spread, Peace); the typed words wait. The pen already gates words to queens (`ui/policyLock.ts`).
3. **A verb's button appears when the upgrade is kept** (built for Last walk): the player cannot see ahead.

## The Codex that links and carries

- **Links** (`ja-xolq.7`): `[[entry]]` in an entry's text renders as a link; a locked target renders as a silhouette with its hint ("opens with the first taken host"); each entry lists "links here". A test makes every `[[id]]` resolve. No new state.
- **Carry-across** (`ja-xolq.8`): a single `jev-ants:profile` record, version-tagged, `{ seen, era, tutorialDone }`, read and written through the same `persisted` the Codex uses. `SAVE_VERSION` does not change. **Tiers** (seen, watched, used) and per-entry sightings are later.
- **The tutorial opens one entry at a time** (a later slice): each tutorial step forces one Codex cue (the host, then carrying, then below), so the first play is the Codex's first pages.

## Direct verbs, in the eras they belong to

Each verb goes through `adding-mechanics` first and is gated by an upgrade that sits behind the era's tree tier. Order, by what the measures say it is worth: **Last walk** (built; Era 5), then **Sporulate here** (`ja-xolq.2`, P1), **Fever** (`.3`), **Growth brush** (`.4`), **Lure scent** (`.5`). The Last walk's lesson for the others: **measure with a cue-free pick before building a cue**: `far` needed none of the cues the research had us building.

## Other species: now in scope (owner, 2026-11-30: "we are now in later time. We should add it")

*I first read "this is later" as parked and marked it so; the owner meant the later time has come. It is being planned as its own mechanic ([species-mix.md](species-mix.md), PRD §100, epic `ja-xolq.14`); what follows is the earlier reading of the options.*

*(Owner's question, 2026-11-30: should the woken colonies be another species?)* The project decided **one species per game, mixed worlds later** (PRD §62, 2026-11-12). The campaign fits that: **a later era is a new world with a new species** (the desert ant, the leafcutter, the termite, the vision's "ladder"), carrying the profile (the Codex, the furthest era), not a mix inside one world. Reasons: a second species in one world needs species-level recognition across the colony boundary (a new sense), its own policy and Jev lane with its own cost and shipped answers, and its map (desert heat and the sun, a leafcutter's garden); it also changes every fight and raid. Each of those is a mechanic with its own note. *Not now:* the woken colonies stay the game's species with their own odour.

## Slice 1 built: the profile and the eras (`ja-xolq.10`, 2026-12-04)

`ui/profile.ts`, `ui/useProfile.ts`, an era chip in the top bar. View only: no colony, save or golden change.

- **The profile** reads the Codex's seen set and the tutorial's done flag from the keys they always lived under (no one's notebook moves) and adds the furthest era, a versioned record `jev-ants:profile` (`{ version: 1, era }`). Per browser, as the Codex is (the open question of "per browser or per world" taken the cheap way: a world has no identity across games yet).
- **The era is the one the last finished chapter opened.** An era opens on a milestone and a chapter is the goal the player is working toward, so the map is: chapters 1 land and 2 host (landed, waiting for a host) are Era 1; 3 spread (a host exists) is Era 2; 4 queen (a quarter infected) is Era 3; 5 newQueen, 6 daughter and 7 open (the queen infected) are Era 4. Era 5 is not reached by chapters: it opens on the first wild colony woken (`eraOf`, PRD §102.6). The map is pinned by a test (`ui/tests/profile.test.ts`).
- **It never goes back.** A new game, a load and a fallen colony keep the furthest era (slice 1 has no per-world era, so nothing knocks back; the open question "does a fallen colony knock the world's era back" stays open for the owner, review D1).
- **The chip** reads "Era 2 · The host" on a wide screen and "Era 2" on a phone (the goal text beside it is a few characters shorter there), with the era's name and what opens it in its title. Browser check on desktop and phone: Era 1 at a landing, Era 2 once a host exists, the record `{"version":1,"era":2}`, and a fresh game after a reload still says Era 2.

## Slices, in order (cheapest and most reversible first)

1. **Profile and era state, view only** (`ja-xolq.10`, **built**: see above): the `profile` record; the era as the furthest chapter mapped to the table above; the era's name in the top bar. No sim change, goldens untouched.
2. **Codex links** (`ja-xolq.7`, **built**): `ui/codexLinks.ts` (parser, `linkTargets`, `linksHere`), the drawer's `Linked` text and "Linked from" line, `tests/codexLinks.test.ts` (every `[[id]]` resolves, none to itself); `[[id]]` and `[[id|words]]` in `guide.ts`. An opened target is a button that scrolls to it; a locked one a dotted silhouette whose tooltip says what it opens with; one the game's species doesn't show is its plain words. No new state, no Jev text.
3. **The tree reveals by prerequisite** (`ja-xolq.11`, **already built by PRD §96**, `ja-77si.14`): in play `UpgradeTree` draws only the levels held and the one to keep now (`ui/upgradeFog.ts`; the Lab sees all), and `tests/upgradeFog.test.ts` walks a greedy game to the top, so no hidden level is the only way to one that is shown. The survey line above that says the whole tree is drawn is out of date. What this slice added in the note, a `?` tile for what is hidden, was decided against in §96 D1 ("no box, no name, no curve"); it stays unbuilt unless the owner wants it back.
4. **The tutorial opens one entry at a time** (`ja-xolq.12`, **built, small**): the tutorial's cards already offered "more in the Codex" on the outcome cards; the first-play cards now do too: the landing card links to *The fungus* (open from the start) and the host card to *Jobs by age* (the entry the first host's cue opens). The cues themselves need no forcing: the tutorial follows the first host, so the host cue shows at that step; a test holds each first-play card's link to an entry that exists and is open by the time the card shows. The watch card has no entry of its own (grooming is not an entry yet) and links to none.
5. **The aim's words by era** (`ja-xolq.9`, **built**; owner 2026-12-04: **Era 4, The queen**): `profile.ts` `WORDS_ERA`, `wordsOpen`, `WORDS_CLOSED`; the aim bar's and the drawer's words box are disabled below it, saying when they open; the presets (Unite, Spread, Peace) are the aim until then. The Lab lifts the gate while it is open (it sees all, as for the tree and the map); the doctrine boxes and the queen's pen are not touched (the pen is already gated to queens). The tutorial's aim card no longer says "write your own". The e2e seeds the profile at era 4 where it types the words, and section 9a holds that a fresh browser cannot.
6. **Era 5's trigger, measured** (`ja-xolq.13`): which of "first wild colony woken" or "a sleeping site within W of the body" is reachable without the verb; an assay over seeds 1–20. **Decided (owner, 2026-12-04, PRD §102.6): the first wild colony woken, and nothing else.** No clock fallback: Era 5 may take a long time, not come within the measured window on a seed that never wakes one. Built (`ja-xolq.15`): `eraOf(step, woken)` gives 5 on the first wake.
7. **The verbs** (`ja-xolq.2` onward), each through `adding-mechanics`.
8. **A second species** (now in scope: `adding-mechanics` first; its note and epic are [species-mix.md](species-mix.md) and `ja-xolq.14`).

## Measures and risks

- **Reliability of the triggers:** eras 1–4 reuse the chapters, so the progression assay already gives their times; Era 5's needs slice 6 first.
- **P1 still holds:** a view-only era changes no quarter or queen time; a rule that changes what is offered must still be checked against the worst seed.
- **What could make it worse:** (1) gating makes a first play slower or confusing: the era text must say what to do next; (2) hiding the tree frustrates a returning player: the profile keeps what was earned; (3) a knock-back that wipes progress feels punishing: it should not touch the profile; (4) the circle in Era 5 (above).

## Open questions

- **Owner:** how many eras (five here), their names, and whether a fallen colony knocks the era back.
- **Owner:** does the profile belong to the browser (as the Codex does) or to a world?
- **To measure:** Era 5's trigger (slice 6).
- **Decided (owner, 2026-12-04):** the aim's free words wait for Era 4.

## Sources

The repo's own notes and code (listed above), and the measures in [PRD §99](PRD.md). No external source: this is a design over the game's own structure.
