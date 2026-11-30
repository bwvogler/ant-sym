# Mixed worlds: a second species on the same map

*Planning note for the mechanic "wild colonies of another species" (epic `ja-xolq.14`, extends `ja-wfw0` and `ja-fnd.5.4`). Written 2026-11-30 after three research passes (a code survey; interspecific ant interactions; the fungus against species-level defences). **The owner's call (2026-11-30): "we are now in later time. We should add it."** Earlier decision it replaces: "one species per game, mixed worlds later" (PRD §62, 2026-11-12). Tool limits: Europe PMC was down for part of the search; most papers below were read as abstracts only and are marked so. A number read only in an abstract is **unverified**.*

**The question, in biology:** when a colony meets a colony of another species, what does it do (recognise, fight, ignore, share a trail), and does the fungus meet a host whose defences differ?

## 1. What the game does today (the survey)

- A game has **one species**: `GameParams.species`, read in about a dozen places in `colony/game.ts`, the page (`useColony`, `useColonyJev`, `StartScreen`, the Codex's `guideFor`) and the saves (`GameSave.species`). Three exist: `generic`, `desert` (`desertAnt.ts`), `neglectus` (`neglectus.ts`). The leafcutter, termite, Pharaoh and army-ant notes are research only.
- **Most of what a species sets is already per colony at the point of building one.** `ColonySpec.policy`, `.responses` and `.colony` are applied per colony in `addColony`; `#ownSituation(c)` takes a species; the Jev lane is keyed by lane words, not by colony. What is per game and must change: the recognition tolerance (one `Recognition` per layer, built from the game's tolerance), `wildOdour` (a pure hash with no species), `wakeSite` and `Founding` (no species field), the page's one `ColonyJev.#species`, `awakeCapFor` (reads start colonies' ant count), the save's `species` id, the Codex and colony names.
- **Recognition has no notion of "another species".** A stranger is an ant whose odour vector is farther than the tolerance (0.35) from yours. A woken wild colony gets a uniform-random odour (`wildOdour`), so it is a stranger exactly when the gap exceeds the tolerance. `neverStranger` (the desert and neglectus choice) sets the tolerance to the diameter of the odour space, which cannot coexist with a species that does recognise strangers in the same game.
- **The fungus reads nothing of the species.** Resistance is a per-ant array; grooming and priming rates are game-wide (`FungusParams`); `census(c)` is already per colony. No metapleural gland or similar trait exists in code.
- Cost is per (lane words, doctrine), shared across colonies of that species: a second species adds one lane set, and its precache bundles (`mode-<id>-*`), not one per colony.

## 2. Findings

### 2.1 Species are told apart by smell, and the label is learned

- *Tetramorium immigrans* vs *T. caespitum* and their hybrids: species' cuticular profiles are well separated and interspecific aggression is high; **aggression between heterospecific workers was lower when they came from sympatric areas than from allopatric ones** (Cordonnier et al., Insect Science 2021; abstract only, no numbers read).
- Labels can be exchanged: in one *Formica sanguinea* nest with *F. rufa* slaves, alkenes and methyl-branched alkanes were shared but the species' profiles were not homogenised, and the mixed nest's ants were attacked by conspecifics from pure nests (Włodarczyk & Szczepaniak 2014; abstract only; one nest).
- Aggression can follow a **chemotype category**, not colony: in the *Camponotus maculatus* complex, workers fight the opposite chemotype and accept the same one "irrespective of colony" (Pohl et al. 2026; abstract only).
- Tolerance across species is evolved and rare: 37 *Camponotus* species, the ones in close association (parabiosis) had longer hydrocarbons and more methyl-branched alkenes (Menzel et al. 2011; abstract only); two parabiotic species' profiles overlap in only 3 regular compounds yet they accept each other (Menzel & Blüthgen 2008; abstract only).
- **Not found:** a hydrocarbon distance for heterospecific pairs against conspecific strangers in one assay. That is the number an odour space would need. Whether a species is "farther" than a conspecific stranger is not measured.

**In the game:** a species is a **region of the odour space**, not a bigger gap. Each species gets a base odour vector and a spread; a woken colony draws its odour inside its species' region (the cheap route: the one game-wide tolerance stays, the regions are placed farther apart than the tolerance, so another species is always a stranger and its own kind is not). *Design:* the region sizes and separation are design numbers (the literature gives the ordering only). A dear-enemy analogue between species (aggression eased by familiarity, Cordonnier 2021) is **not** built first: it is a lever for later.

### 2.2 Who wins: colony size and numbers, not the single fight

- *Linepithema humile* against seven natives (Holway 1999; abstract only): the invader found and held baits as fast or faster than natives; **individual workers had mixed success** but colonies displaced natives anyway, so "numerical advantages are key". At invasion edges natives were displaced from baits in 60 % of encounters, the range grew 12–13 ha a year, and the invader preyed on winged native queens (Human & Gordon 1996; abstract only; volume and page from memory).
- Counter-evidence: in a lab test *Tapinoma nigerrimum* (about 346 workers a nest) held baits against *L. humile* (mean 39 workers) in 4 of 5 trials, and the lethal-fight rate was 26.3–32.5 % whatever the pair, native-native as high as native-invader (Zina et al., Insects 2024; **full text read**).
- Dominance hierarchies and a discovery-dominance trade-off are *not* general: positive for behavioural dominance in one 5-taxon study, absent across a 54-response meta-analysis, little in a Mexican mountain forest (Nelson & Mooney 2025, Castillo-Guevara 2019; abstract sections only). A review lists the "nasty neighbour" pattern (Champer & Schlenoff 2024; secondary, read).
- A concrete heterospecific action: *Novomessor cockerelli* plugs *Pogonomyrmex barbatus* nest entrances with sand at dawn, delaying their activity 1–3 h, and the victim does not compensate (Gordon 1988; abstract only).

**In the game:** the existing fights (`Recognition` strangers fight at contact, losers die, more ants win) already express "numbers win"; a second species needs **no new fight rule**, only its own body and policy (the desert ant's heat and the neglectus's never-fighting policy exist). The nest-plugging raid is a candidate **response** for later, not part of this mechanic.

### 2.3 How communities are arranged

- Three desert ant species' nests were overdispersed within a species but **aggregated between species**, less so where diets overlap most (Ryti & Case, Oecologia 1984; abstract only; seed-eaters, so the cause may not carry to other diets).
- Heterospecific trails: *L. niger*, *C. modoc* and *M. rubra* sensed trail pheromones of community members, and mostly did **not** recognise those of allopatric species (Chalissery et al., Insects 2019; abstract only; lab bioassays).

**In the game:** wild sites of different species are placed by the existing site hash; a **min spacing within a species** is already how `endlessWorld` works. Aggregating species is not modelled. Foreign-trail reading is **not** built: the species' channel sets differ (the desert ant has no trail), so a foreign trail is simply a mark the other species' ants do not read. *Design.*

### 2.4 The fungus meets a different host

- One head-to-head: **twelve ant species, one fungus pair** (Bos et al., Insects 2019; **full text read**; 3 colonies a species, dip 10^8 conidia/mL, 14 days). *Beauveria* was more lethal than *Metarhizium brunneum* in every species. *Camponotus ligniperdus* was "extremely susceptible", the two *Myrmica* the least, *Formica* s. str. very alike, *Lasius platythorax* the one species *M. brunneum* did not significantly reduce. Survival is in figures only, **so the ranking is ordinal; no LD50 across species exists in what was found.** Camponotus has lost the metapleural gland, but blocking it in *F. sanguinea* did not change survival much (borderline), so the loss alone does not explain it.
- The defence mix is species-specific: *Formica selysi* grooms every returning nestmate and shows no immune priming against *Beauveria* (Reber & Chapuisat 2012, full text; Reber 2011, abstract); *L. neglectus* adjusts care to risk and disinfects brood (already in `lasius-neglectus.md`); leafcutters use gland acid and farm bacteria (`leafcutter.md`; Fernández-Marín 2006, 2015, abstracts); *Camponotus pennsylvanicus* has trophallactic antimicrobial droplets (Hamilton 2011, abstract) and sheds spores to the environment (Kurze 2020, abstract); *Solenopsis invicta* carries infected corpses out faster (73.8 % against 47.5 % of pupae by day 1; Qiu 2015, abstract).
- *Metarhizium* runs from narrow specialists to generalists (Hu et al., PNAS 2014; abstract only); no ant-specialist lineage was found. Strain differences within one host are large (Rojas 2018 on *S. invicta*: one *Beauveria* strain killed 84 % against 51–57 % for two others; abstract). Early death is not reliably fungal.

**In the game:** the fungus keeps its one set of numbers (so no new fungus mechanic); **the host species changes what the existing levers cost**, through per-colony ordinal settings: a **susceptibility** (infection chance per contact, ordinal by Bos 2019: higher, equal or lower than the generic ant), a **grooming** pace and an **undertaking** rule (the desert ant has none already). The values are **design**, marked ordinal; the generic ant stays the baseline and the first pair uses only what the notes already measured or built (the desert ant's parameters).

## 3. The mechanic

1. **A species per colony.** `addColony` and `wakeSite` take a species; `Founding` carries its id; the start colonies keep the game's species; a woken colony takes the species its site's hash picks from the world's mix (`GameParams.mix`, off by default, so every golden stays bit-exact).
2. **Recognition by regions.** Each species has an odour base and spread; the tolerance stays game-wide; regions are farther apart than the tolerance. `neverStranger` species are not mixable with a recognising species in the first build (the diameter trick); the first pair uses recognising species only.
3. **Per-colony lanes.** `ColonyJev` holds one species per colony (`colonyLanes(words, species, …)` per colony); precache bundles per species already exist (`mode-desert-*`); the cost is one extra `mode` context per species, no more.
4. **Wake rule.** `awakeCapFor` reads the start colonies' size; a woken colony of a bigger species could cost more than the cap assumes: keep the cap by colonies, measure the time per step in the first build.
5. **Saves and Codex.** `Founding.species` and `SAVE_VERSION` +1 (saves are not migrated, by the owner's rule); `guideFor` accepts a set of species ids; names and tones stay by colony index.
6. **A world day and night (owner, 2026-11-30: "for mix, we'll need day and night").** Today the day is a **species parameter** (`heatDay`, `heatNight`, `heatStart`, the dawn and noon heat on `ColonyParams`; the generic ant has `heatDay: 0`, no day) and the field's dark and warm washes read `colonies[0]`'s params. With a generic start colony the desert ant's colonies would have a sun but the map would show none. So the day becomes a **world clock**: `GameParams.day` (length, night share, start, dawn and noon heat; null = today's no-day game), read by every colony's heat step and by the renderer, so all colonies share one sky. The desert ant's own `heat*` numbers move to the world default for a mixed game (600 s, last third night, start 60 s: PRD §60.5). A species without heat (the generic ant) **ignores the day, as today**: whether the generic ant should also rest at night is a **design question** (no source was read for it; many ants forage at night, so it is left off until the owner asks). The page's sun readout (`ui/sun.ts`) reads the world day.
7. **First pair (recommendation):** the **generic ant for the start colonies with desert-ant wild colonies**. No recognition rework is needed (both recognise strangers), the desert ant's parameters, policy, lane words and precache already exist, and the research is in `desert-ant.md`. *L. neglectus* in a mixed world (`ja-e668.11`) follows once a species-pair tolerance and budding are settled. *The owner chooses.*

**Off setting:** `GameParams.mix = null` and `GameParams.day = null` are today's one-species, no-day game, bit for bit.

**Assays** (`experiment.ts` and `progression.mjs`): (a) goldens bit-exact with `mix` off; (b) a mixed world over seeds 1–10: quarter and queen times not worse than the one-species game on the worst seed (P1), the woken colonies' size by species, fights between species, the fungus's reach into the other species' colonies; (c) cost: `colony-cost.mjs --species` for each lane, noted per lane in the PR.

## Play

- **What the player sees.** A wild colony that is not their own kind: a different body colour and name, other numbers on its card, and a reason in the Codex ("a different smell: it fights you on sight"). The home line and Last walk work as built; the new part is **what the woken colony is**.
- **What changes in the choice.** The fungus's strain meets a host that is more or less susceptible; the aim and Last walk pick **which** species to reach. This is the first time the choice of host *colony* matters beyond distance. It is a lever the player can learn (the Codex opens an entry on the first mixed contact) and is not a free skip of progress: a harder host slows the spread, an easier one does not change the start.
- **Progression and cost.** The campaign stays in the eras of `campaign.md`; a mixed world arrives with Era 5 (the wild), when a woken colony is first met. Precached answers keep a cached game at no spend; a live game adds one lane set per species (a few cents an hour at the measured token counts, to be noted).
- **What could make it worse.** (1) A second species' colonies that the start colonies cannot beat at all, so the quarter stalls: gated by the worst-seed P1 check. (2) Colour and name collisions on a crowded map. (3) The odour regions mis-set so own-kind colonies fight each other (a recognition test per pair). (4) The Codex gets longer before the player has seen both species: entries open on contact only. (5) A mixed world costing more per step than the awake cap allows.

## Open questions

- **Owner:** the first pair (generic start plus desert wild colonies is the recommendation). **Owner:** whether the mix is the default at Era 5 or a start-screen choice.
- **Settled by the owner:** the mix has day and night as a world clock (§3 item 6). **Open:** whether generic ants should react to night; the time per step of a mixed world; fights between species at the same body counts.
- **Design numbers, not biology:** odour region sizes and separation; the susceptibility ordering's size (only ordinal in Bos 2019).
- **Not read:** Binz et al. 2014 and Wüst & Menzel 2017 (closed access); the full texts of Holway 1999, Human & Gordon 1996, Gordon 1988, Hughes 2002 (**unverified** numbers); Cerdá 1997 and Savolainen 1988 hierarchies (titles only).

## Sources

- Bos N et al. (2019) Comparison of twelve ant species and their susceptibility to fungal infection. Insects 10:271. https://doi.org/10.3390/insects10090271 (full text read)
- Zina V et al. (2024) Do dominant native ants outcompete the invasive Argentine ant in Mediterranean citrus ecosystems? Insects 15:333. https://doi.org/10.3390/insects15050333 (full text read)
- Reber A, Chapuisat M (2012) No evidence for immune priming in ants exposed to a fungal pathogen. PLoS ONE 7:e35372. https://doi.org/10.1371/journal.pone.0035372 (full text read)
- Holway DA (1999) Competitive mechanisms underlying the displacement of native ants by the invasive Argentine ant. Ecology 80:238. https://doi.org/10.1890/0012-9658(1999)080[0238:cmutdo]2.0.co;2 (abstract only)
- Human KG, Gordon DM (1996) Exploitation and interference competition between the invasive Argentine ant and native ant species. Oecologia 105:405. https://doi.org/10.1007/bf00328744 (abstract only)
- Cordonnier M et al. (2021) Discrimination of conspecifics from heterospecifics in a hybrid zone. Insect Science. https://doi.org/10.1111/1744-7917.12915 (abstract only)
- Menzel F et al. (2011) Tolerance requires the right smell. Evolution. https://doi.org/10.1111/j.1558-5646.2011.01489.x (abstract only)
- Gordon DM (1988) Nest-plugging: interference competition in desert ants. Oecologia 75:114. https://doi.org/10.1007/bf00378823 (abstract only)
- Ryti RT, Case TJ (1984) Spatial arrangement and diet overlap between colonies of desert ants. Oecologia. https://doi.org/10.1007/bf00384274 (abstract only)
- Chalissery JM et al. (2019) Ants sense, and follow, trail pheromones of ant community members. Insects 10:383. https://doi.org/10.3390/insects10110383 (abstract only)
- Hu X et al. (2014) Trajectory and genomic determinants of fungal-pathogen speciation and host adaptation. PNAS 111:16796. https://doi.org/10.1073/pnas.1412662111 (abstract only)
- Rojas MG et al. (2018) Mortality of *Solenopsis invicta* workers after indirect exposure to spores of three entomopathogenic fungi. J Insect Sci 18:20. https://doi.org/10.1093/jisesa/iey050 (abstract only)
- Nelson & Mooney (2025) Ecol Evol 15:e72207. https://doi.org/10.1002/ece3.72207; Champer & Schlenoff (2024) J Insect Sci 24:ieae064. https://doi.org/10.1093/jisesa/ieae064
- The repo's own notes: [species.md](species.md), [desert-ant.md](desert-ant.md), [lasius-neglectus.md](lasius-neglectus.md), [leafcutter.md](leafcutter.md), [odour-space.md](odour-space.md), [campaign.md](campaign.md); PRD §62.
