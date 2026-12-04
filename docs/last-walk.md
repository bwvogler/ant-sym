# Last walk: a dying host goes where the fungus takes it, and where it dies decides what grows

*Research note for bead `ja-xolq.1` (epic `ja-xolq`, PRD §99). Written 2026-11-28, against code at `a72381f`. Two literature passes through PubMed E-utilities and the PMC full-text XML (Europe PMC answered 503 throughout). **RFT** is a paper read in full text, **ABS** is an abstract only (numbers **unverified**), **MEM** is from memory. Not reached: Andersen et al. 2009 (paywalled), the 92 % figure in Heinze & Walter 2010, Chung et al. 2017's abstract, Kramm 1982, Tragust 2013's numbers. Every DOI under Sources was checked in Crossref; a first draft's author for the Csata paper was wrong and is corrected here.*

Today the fungus never kills a worker by itself (PRD §64, "N1's target, revised"): a host dies of age, a fight or a lethal lever (`cull`, `crown`). Where it dies is then an accident. A host that dies outside on the plane is rooted at once where it lies (`Game` `onDie`); one that dies inside is carried to the midden and buried there (`onBury`); after `STALK.delay` a corpse outside grows a stalk. So the place of death already decides what grows, and nothing the player does reaches it. **Measured (assay A, PRD §99.1, seeds 1–20, 300 s): this already happens on most seeds.** Hosts die (0 to 64 a game, median 13), every one in a fight on the plane, mostly far from the web (the median distance to the nearest hypha is 2 to 88 cells, and a median of 0 % of deaths fall inside the web's 2-cell sight), and each is rooted where it falls, for free. Two seeds had none. The new thing is not an outpost beyond the web. It is *choosing where*, and when.

The question: when a manipulated host is near death, what decides where it dies, and what does the place give the fungus? And the game's question: can the player decide it without deciding for an ant?

## 1. In the specialist fungi, the host is taken somewhere, and the place matters

- *Camponotus leonardi* killed by *Ophiocordyceps*: ants die biting the underside of a leaf vein, never the blade, edge or upper face, at about 25 ± 3 cm above the soil. Hughes et al. 2011 (BMC Ecol 11:13). **RFT.** They die where earlier cadavers are dense (more than 25 a m²).
- The approach is short. Ants seen before the bite were walking alone, usually under 50 cm up, and bit less than 3 m from where they were first seen. Healthy ants on the same trails went up towards the canopy. Convulsions made them fall, and they then resumed walking and climbed the nearest sapling (n = 12). Hughes 2011. **RFT.**
- Time of day: all biting was around solar noon (n = 16, 09:30–12:45). Ants stayed alive up to about 6 h after biting; hyphae came out 2–3 days after death, then a stalk. Hughes 2011. **RFT.** In the lab the phase differs: *C. castaneus* bit 3 h after lights-on (de Bekker 2015, **RFT**), *C. floridanus* before dawn, 0.5–2 h from manipulation to death (Will 2020, **RFT**). The cue is not identified in any of them.
- The graveyards sit where it is warm and humid. At the 4 m² scale, dead-ant density correlated with temperature (ρ 0.56), absolute humidity (ρ 0.61) and vegetation cover (ρ 0.47); nothing correlated at the largest scale. Pontoppidan et al. 2009. **RFT.** Andersen et al. 2009 say the site's climate suits the fungus and that moving cadavers off it lowered fungal fitness. **ABS.**
- The nest is the wrong place. Of 28 *O. camponoti-rufipedis* cadavers put in nest material, none developed a stroma that could make spores. With live ants present, 9 of 14 were removed from their leaf and broken up, and the other 5 did not grow it correctly; without ants, 8 of 14 did not grow at all and 6 grew a short, corkscrew-shaped stroma, which the paper says could not form spores. Loreto et al. 2014. **RFT** (read in full; an earlier draft here said "none grew", which the paper's own details do not bear out).
- The control is in the body, not the head. Fungal cells fill the body and the muscle fibres but not the brain (Fredericksen et al. 2017, **RFT**); the jaw muscles hypercontract while motor neurons and junctions stay intact (Mangold et al. 2019, **RFT**, abstract and start of the text).

**In the game:** the place of death is a real lever in the biology. What the ant senses at the grip is **not known**, and the fungus acts through the body late in life. That is the one place the vision lets the fungus act on a host directly ("the body of a host near the end", [vision goal 2](vision.md#the-goal)).

## 2. The game's fungus, *Metarhizium*, is not shown to do this

- *Temnothorax unifasciatus* dying of fungal infection, of CO₂, or spontaneously all left the nest and isolated themselves days or hours before death; the authors read this as refuting manipulation. Heinze & Walter 2010. **ABS.** The 92 % figure quoted in `fungus-policy.md` is **not in the abstract and was not verified**.
- *Camponotus aethiops* with *M. brunneum* spent most of their time outside from day 3 until death, with no change in cuticular profile (they do not signal status). Bos et al. 2012. **ABS.** *Myrmica rubra*: gatekeepers never rejected returning sick nestmates, which "spontaneously isolated themselves outside the nest". Leclerc & Detrain 2016. **ABS.** *T. crassispinus*: lethally infected workers left and died away; infected queens never left. Giehr & Heinze 2018. **ABS.**
- *Beauveria* in *C. floridanus* kills in days "without the induction of obvious fungus-adaptive behaviors"; *Ophiocordyceps* in the same host takes about 3 weeks. Vermeulen et al. 2025. **RFT.** Zombie-ant fungi descend from non-manipulating beetle fungi. Araújo & Hughes 2019. **ABS.**
- **Not found:** any paper where *Metarhizium* or *Beauveria* moves a host to a chosen site, or raises it.

**In the game:** the Last walk is **design**, a trick the game borrows from *Ophiocordyceps* and *Pandora* for a *Metarhizium*-like fungus. The Codex entry must say so. What real generalists do, leave the nest to die, is the part that is shown; the player's choice of *where* is not.

## 3. Where the corpse lies decides who finds it and whether spores form

- Sporulation needs wet air and days. *M. acridum* on locust cadavers made over 10⁹ conidia at above 96 % RH and 20–30 °C, under 4 × 10⁶ at 40 °C, none at 10 or 45 °C; yield was highest on a damp substrate. Arthurs & Thomas 2001. **ABS.** *B. bassiana* on *Rhodnius* needed at least 96.5 % RH and took 4–5 days. Luz & Fargues 1998. **ABS.** For ant brood, *Metarhizium* grew out of the corpse 1–3 days after death, and destructive disinfection cut that. Pull et al. 2018. **RFT** (intro and results only).
- Sporulating corpses draw a faster, larger response. In *Myrmica rubra* with *Beauveria*, 35.1 % of tagged workers that met a sporulating corpse displaced it against 13.6 % for an uninfected one; specialist carriers did most of it; 90.3 % of sampled cadavers had died of infection and workers in contact with them died more. Avanzi et al. 2024. **RFT.** In *Solenopsis invicta*, *Metarhizium* pupal corpses were discarded faster (73.8 % against 47.5 % by day 1); oleic and linoleic acid drove removal. Qiu et al. 2015. **ABS.**
- Placing decides discovery. *Formica exsecta* corpses pinned on grass at the nest edge had been discovered by 2 h in 58.75 % of trials, against 35 % for those 0.5 m off and 25 % for dummies; by days 3–4, 92.5 %, 85 % and 32.5 % were removed. **Raised on grass, a corpse was discovered 15 % of the time against 90 % on the ground, and removed 10 % against 75 %.** Natural *Pandora* prevalence was low (2 of 512 mounds). Csata et al. 2026 (BMC Ecol Evol). **RFT.** Caveat: the corpses were fresh and uninfected, so this tests placement, not sporulating corpses. The paper's frame is ants "blade-running" to remove summit-disease corpses.
- When ants cannot remove corpses they end up in the most remote corners, at over 0.75 of the distance to the larvae (Diez et al. 2014, **RFT**); corpse carriers walk away from the entrance and scatter them (Diez et al. 2012, **ABS**).
- *Ophiocordyceps*: dead-ant counts near the nest did **not** follow the number of trails (χ² 2.1, P = 0.147). Loreto 2014. **RFT.** No paper measures new infections by death site.

**In the game:** a death site's worth is (a) whether the corpse grows (wet, out of the nest) and (b) whether the colony finds and removes it. A corpse raised out of reach is found far less. The game has no height and today leaves no corpse to find outside, so (b) is an option, not part of the first build (Decisions, D6).

## What was not found

- The cue an ant senses at the grip (Hughes 2011 says it does not know; Will 2020 finds the phase differs between lab and field).
- Measured temperature and humidity at death sites against random sites (Andersen 2009 is paywalled).
- *Metarhizium* conidia per ant cadaver by place (nest, midden, buried, open ground), or any sporulation study on ant cadavers under controlled humidity (a second pass, 2026-11-28, found none). **A correction to the code, made:** `fungus.ts` cited "Khun et al. 2021 … about 1.3 × 10⁸ conidia a cadaver" without a host. The paper (Sci Rep, [PMC7838307](https://pmc.ncbi.nlm.nih.gov/articles/PMC7838307/), **RFT**) counts 1.27 × 10⁸ (*M. anisopliae*) and 1.35 × 10⁸ (*B. bassiana*) conidia per conidiated **weevil** (*Kuschelorhynchus macadamiae*) cadaver, lab-incubated, with no effect of place or humidity: right as a weevil figure, not an ant one. The comment now says so.
- Andersen et al. 2009 beyond its abstract (the open copy was refused by the proxy). Secondary and **unverified**: relocated cadavers on the forest floor disappeared within days and ones in the top bushes developed abnormally, and 25 cm had the least variation in humidity and temperature (Andriolli 2019, doi:10.1016/j.funeco.2019.100871, not read).
- Chung et al. 2017's result: its abstract is not reachable. Secondary and **unverified**: the host in it is *Dolichoderus thoracicus* with *O. pseudolloydii* in Taiwan, not *Camponotus*, so it is not cited here.
- The 92 % figure for *Temnothorax* (Heinze & Walter 2010) is in no citing paper checked (six in PMC); it stays unverified in `fungus-policy.md`. The commentary in Curr Biol 20:R104–5 (doi:10.1016/j.cub.2009.12.037) is the next place to look.
- A minutes-to-discard figure for a sporulating adult ant corpse; whether a *Metarhizium*-killed ant lying far from the nest is ever collected; the distance a sick ant walks before dying, beyond "from day 3 outside" and "within 3 m" (*Ophiocordyceps*).
- Any ant-scale meaning of summit height on a flat map; whether slope is a sense an ant uses on the surface.

## The mechanic

**A taken host.** The player takes one host, outside on the plane, and it enters three phases. This is a body takeover at the end of life, not a policy, and costs the ant.

| Phase | What the host does | Biology | Rule (all **design** unless marked) |
|---|---|---|---|
| Loosen | stops its task and wanders, as sick ants do | Hughes 2011; Bos 2012; Heinze & Walter 2010 | for `loosen` seconds a random walk at half pace; it lays no trail and takes nothing up (a taken ant leaves the tick's stages for its own step) |
| Walk | goes to the site | Hughes 2011 (under 3 m from first seen) | at its own pace for `walk` seconds, steered by its site (below), or the way it faces for `ahead`; rock turns it aside (but `rock` holds there); the **reach** is pace × time |
| Grip | stops, holds, dies | Hughes 2011 (alive up to 6 h after the bite; hyphae 2–3 days) | holds `hold` seconds, then dies; `onDie` roots the fungus there (today's rule), the stalk follows (`STALK`) |

**The site**, in two forms (D1):
1. **A kind, by sensed cue, no coordinates.** *By a trail* (stop where a food or home trail is strongest), *at the nest margin* (the colony's own mound smell strongest, [nest-search](nest-search.md)), *against rock* (walls, the wall-following sense), *away* (leave the trail network: the generalist's self-isolation). Each reads a row already in [the sense table](vision.md#what-an-ant-can-sense); none is new. *Against rock* is the stand-in for a summit.
2. **A point the player picks**, within the reach. It reads a coordinate no ant could sense. Bounded by the reach and on a host that is already lost, it is the one such read, recorded as a gap row in `vision.md` (design licence, D1).

**The kinds, as built** (`ja-xolq.1.5`, `lastWalk.ts` `steerBySite`). The player picks one with the button; each reads only a sense the host has, never the target's coordinate. All thresholds are **design**.

| Kind | Cue (sense) | The host | Holds |
|---|---|---|---|
| to a trail | food and home trail levels at its cell and the six beside it (the antennae's reach) | turns to the strongest neighbour | where none is stronger and at least `trailFelt` (0.25) is felt |
| to the nest's mound | its own vector's belief of where its hole is (`believePlane`) and the spoil underfoot (`onOwnMound`) | walks toward the believed hole | on feeling its colony's mound |
| to rock | touch | walks the way it faces | when a step is into rock or the edge |
| away from trails | trail levels, as the first | turns to the weakest neighbour | where none is weaker and under `trailFelt / 4` is felt, which is at once on ground with none (it is already away) |
| straight on | none | the way it faces | at the end of its walk |

A host that arrives holds at once (so it dies after its hold alone); one that does not holds at the end of its walk. A trail it cannot feel leaves its heading as it was, so *to a trail* with nothing to smell is *straight on* step for step (tested). `trailFelt` is read from the game: under ants walking 90 s into a game the food trail is 0 at the median (90th percentile 0.56) and the home trail 0.55 (90th percentile 2.5). *To rock* has no sense of rock beyond touch (none is in the sense table), so it finds rock only in the way it faces; the first build does not follow a wall.

**Gate.** Strain-gated and lethal, like `cull` and `crown` (`fungus-policy.md` §9.3): a lever upgrade in the mutation tree, off until kept (D2). A host must carry at least `LAST_WALK_LOAD` of the fungus (D3).

**Off:** no host is taken, so main bit for bit. It adds no situation field and no Jev lane (a verb on a chosen host, not a question every ant asks): **cost none**.

**Retires:** nothing. It narrows `vision.md`'s gap "no choice of where or when to sporulate, such as summiting" (`ja-k4k.8`) and adds the one gap above.

**Target and assays.** The literature gives shapes, not numbers to match: a short walk (under 3 m in the field), a hold of minutes to hours, a stalk 2–3 days on (the game's `STALK.delay` is its scale), and "a corpse in the nest does not grow" (the game roots a midden corpse regardless: a known difference, kept). So the assays check the rules and the cost, not a fitted number: (A) a death-site census with no behaviour change; (B) a taken host never moves beyond its reach and a host that cannot arrive dies where it stands; (C) the new start roots six tips and the stalk follows; (D) progression P1 (§63.4) by the worst seed, seeds 1–20, with Last walk used at the cheapest rate it allows.

## Play

- **See:** a host leaves its task and walks away on its own, stops, and a new patch of hyphae and a stalk rise where it fell, perhaps beyond the web's reach. Under the fog the host is an observer, so its walk uncovers the ground it crosses ([fog-of-war](fog-of-war.md)). The Codex entry says what real fungi do and that *Metarhizium* does not.
- **Choose:** which host (one with a high load, at a good moment), and where. The first real way to *place* the fungus: a start at litter, at rock for the lichen partner, at a trail for foragers to carry. Starts already appear wherever hosts happen to die in fights (assay A), so the verb's value is *where and when*, not that a start exists. The cost is an ant (the host is already dying often, so that is a weak brake) and the mass the new start must earn back (the fungus is hungry, §93).
- **Counterplay:** a taken host is a lost worker; the colony keeps its own grooming and recognition until the walk; options for more (D6): corpses outside that ants can find, and found faster at the nest margin than far off (Csata 2026).
- **Progression:** gated by a lever upgrade and the host's load, so a weak start cannot jump the web across the map. The reach is the host's walk, not the player's cursor.
- **Pace:** seconds to a minute per use; a use every few minutes at best.
- **Cost:** none in Jev. The cached game still spends nothing.
- **Risks:** (1) a free outpost skips the web's growth (the brush went for this, §50.15). Assay A shows outposts are already free and numerous, so the brakes that matter are the reach, the lever, the load and a cooldown, not the lost ant, and P1 must show it; (1b) the verb may add little, because fights already seed starts: assay D compares a chosen site with the random ones the fights give; (2) an invisible effect: the walk and the new patch must show on the field, at 4×; (3) a cliff: many hosts taken at once would hollow a colony, so the first build allows one at a time; (4) spending a host that a clean ant's groomer would have saved; (5) it reads as cruelty to a colony of ants that did nothing: the Codex should say what the fungus is.
- **Measure:** hyphae cells and spore cells at 600 s with and without it (the progression table, `ja-kura`), time to a quarter by the worst seed, workers lost.

## Decisions

- **D1: the form of the choice. Decided (owner, 2026-11-28): both, the kind built first.** The kind of site is the local rule (by a sensed cue, no coordinate); the player's point is a later override on the same walk (`ja-xolq.1.6` waits on `.5`).

**Approved as recommended (owner, 2026-11-28: "Decisions are reasonable"). What the sources say for and against each is in the line:**

- **D2: the gate. Recommend a new upgrade, *Last walk*, in the ant-facing pool (a host pays for it), two levels: the kind, then the point. Level 1 needs Infectivity·strong (and, as first approved, Stalks·a stalk: dropped 2026-11-29 after the play measure, PRD §99.5); level 2 needs level 1 and Mycelium·a web. No menu chip.**
  - *For:* the lethal levers come late in the tree (the odour weapon needs Infectivity·strong, the crown is last: `mutation-tree.md`). The real manipulation pays through the stalk (Hughes 2011: hyphae 2–3 days after death, then a stalk), so a taken host is worth little before a stalk exists, and the gate follows the payoff. The point is the first time the player moves an organism, so it should come after the kind has been used.
  - *Against:* no source orders these upgrades (the tree is design, `mutation-tree.md`); two deep needs may mean most players never see the verb, which cuts against "more fun now". The menu chip is the player's permission for a *policy* lever (`idle`, `ColonyApp.tsx`); a verb the player triggers by hand needs no second permission.
- **D3: the cost. (Revised after assay A: fights already kill dozens of hosts in a few minutes, so "the host is the cost" is a weak brake and the cooldown and load gate carry the weight; the recommendation stands, for a different reason.) Recommend the host only, one taken at a time, a cooldown of its walk plus hold; no mass cost. The host must carry advanced infection: start at half the load range (design), tuned by assay A.**
  - *For:* in every source the cost of the manipulation is the host's life; none puts a number on a cost to the fungus (not found). A taken host already dies, the new start is paid by the cadaver (`CORPSE.spores`, `CORPSE.mass`), and the hungry fungus (§93) already makes growth earn its place. Real manipulation appears late: 16–24 days after infection (de Bekker 2015), 19–23 (Will 2020), against `INFECTED = 0.05` here, which a host passes in seconds.
  - *Against:* a mass cost would also stop the verb being free where the ground is rich. Whether a cooldown or the load gate is the better brake is for assay D, not for the literature.
- **D4: plane only, workers only. Recommend yes.**
  - *For:* *Ophiocordyceps* cadavers in a nest made no stroma that could form spores (0 of 28; 6 of 14 grew a stunted one, Loreto 2014); generalists' sick ants already leave the nest on their own (Heinze & Walter 2010 and Bos 2012, abstracts; Giehr & Heinze 2018 found *queens* never left), so a host below walking out first is the shown behaviour, and the walk needs no global read of the hole. The queen and alates already have the crown lever.
  - *Against:* a high-load host below ground is common, so the player must wait for it to come up; the "away" kind covers the nest leaving later.
- **D5: the Codex states the borrowed trick. Recommend yes: one entry, "Last walk", with a plain line that *Metarhizium* is not shown to do this and the game borrows it from *Ophiocordyceps* and *Pandora*; it opens on the first use (a new cue) and, with the tree hidden ahead, not before.**
  - *For:* every other entry keeps "real ants" apart from "in game", and the repo marks anything invented **design**. The fungus's likeness to real manipulators is the game's selling point; stating the licence costs a sentence.
  - *Against:* a line that says "real fungi don't do this" can read as a confession in a learning tool; keep it short and put it under the real-ants heading with the citations.
- **D6: findable outside corpses. Recommend not in the first build; file it as a follow-up to be taken up if assay D shows outposts are too free.**
  - *For building it:* it is the one counterplay the literature supports. A raised corpse was discovered 15 % of the time against 90 % on the ground, and a corpse at the nest edge was found sooner than one 0.5 m off (58.75 % against 35 % at 2 h; Csata 2026). Sporulating corpses draw more workers (35.1 % against 13.6 %; Avanzi 2024) and are discarded faster (73.8 % against 47.5 % by day 1, *Solenopsis* pupae; Qiu 2015, abstract). It would also make the *kind* a real choice: the nest margin is found, a far site is not.
  - *Against, for now:* the generic ant has no researched corpse odour, so this needs a new sense and a note first (`vision.md` "Not yet researched", `ja-k4k.5.1`). Csata's corpses were fresh and uninfected; the discard figures are *Myrmica* and *Solenopsis*; no minutes-to-discard figure for a sporulating adult ant corpse was found. It also reworks how deaths outside work, which moves the golden masters.

## Open questions

- The owner's calls D1–D6 above; each is a bead (`ja-xolq.1.1`).
- To measure first: where hosts die today (assay A), and how far a host walks in its own tick count, so the reach (pace × `WALK`) is a number the field can show. LOOSEN, WALK, HOLD and `LAST_WALK_LOAD` are all **design** until then.
- To read: Andersen 2009 in full, *Metarhizium* sporulation on ant cadavers by place, the Khun 2021 citation in `fungus.ts` (`ja-xolq.1.2`).
- Whether the *kind* rule alone is fun enough to ship before the point exists: a play question for the owner once assay D has numbers.

## Sources

- Hughes et al. 2011, *Behavioral mechanisms and morphological symptoms of zombie ants dying from fungal infection*, BMC Ecol 11:13. [PMC3118224](https://pmc.ncbi.nlm.nih.gov/articles/PMC3118224/) · doi:10.1186/1472-6785-11-13. RFT.
- Pontoppidan et al. 2009, *Graveyards on the Move: the spatio-temporal distribution of dead* Ophiocordyceps*-infected ants*, PLoS ONE. [PMC2652714](https://pmc.ncbi.nlm.nih.gov/articles/PMC2652714/) · doi:10.1371/journal.pone.0004835. RFT.
- Loreto et al. 2014, *Long-term disease dynamics for a specialized parasite of ant societies: a field study*, PLoS ONE. [PMC4136743](https://pmc.ncbi.nlm.nih.gov/articles/PMC4136743/) · doi:10.1371/journal.pone.0103516. RFT.
- de Bekker et al. 2015, BMC Genomics. [PMC4545319](https://pmc.ncbi.nlm.nih.gov/articles/PMC4545319/) · doi:10.1186/s12864-015-1812-x. RFT. Will et al. 2020, G3. [PMC7341126](https://pmc.ncbi.nlm.nih.gov/articles/PMC7341126/) · doi:10.1534/g3.120.401290. RFT.
- Fredericksen et al. 2017, PNAS. [PMC5703306](https://pmc.ncbi.nlm.nih.gov/articles/PMC5703306/) · doi:10.1073/pnas.1711673114. RFT. Mangold et al. 2019, J Exp Biol. [PMC6679347](https://pmc.ncbi.nlm.nih.gov/articles/PMC6679347/) · doi:10.1242/jeb.200683. RFT (part).
- Andersen et al. 2009, Am Nat · doi:10.1086/603640. ABS. Araújo & Hughes 2019, Curr Biol · doi:10.1016/j.cub.2019.09.004. ABS.
- Vermeulen et al. 2025, *Consequences of "zombie-making" and generalist fungal pathogens on carpenter ant microbiota*, Curr Res Insect Sci. [PMC11665668](https://pmc.ncbi.nlm.nih.gov/articles/PMC11665668/) · doi:10.1016/j.cris.2024.100102. RFT.
- Heinze & Walter 2010, Curr Biol · doi:10.1016/j.cub.2009.12.031. ABS. Bos et al. 2012, J Evol Biol · doi:10.1111/j.1420-9101.2011.02425.x. ABS. Leclerc & Detrain 2016, Naturwissenschaften · doi:10.1007/s00114-016-1394-8. ABS. Giehr & Heinze 2018, BMC Evol Biol. [PMC6307282](https://pmc.ncbi.nlm.nih.gov/articles/PMC6307282/) · doi:10.1186/s12862-018-1320-0. ABS.
- Arthurs & Thomas 2001, J Invertebr Pathol · doi:10.1006/jipa.2001.5050. ABS. Luz & Fargues 1998 · doi:10.1006/jipa.1998.4774. ABS. Pull et al. 2018, eLife · doi:10.7554/eLife.32073. RFT (part). Khun et al. 2021, Sci Rep (weevils) · doi:10.1038/s41598-021-81647-0. ABS.
- Avanzi et al. 2024, *Social organization of necrophoresis*, R Soc Open Sci. [PMC11632371](https://pmc.ncbi.nlm.nih.gov/articles/PMC11632371/) · doi:10.1098/rsos.240764. RFT. Qiu et al. 2015, Bull Entomol Res · doi:10.1017/S0007485315000528. ABS.
- Diez, Lejeune & Detrain 2014, Biol Lett. [PMC4126623](https://pmc.ncbi.nlm.nih.gov/articles/PMC4126623/) · doi:10.1098/rsbl.2014.0306. RFT. Diez et al. 2012, Naturwissenschaften · doi:10.1007/s00114-012-0965-6. ABS.
- Csata et al. 2026, *Blade-running: an efficient yet simple behaviour to potentially combat summit disease in ants*, BMC Ecol Evol. [PMC13020244](https://pmc.ncbi.nlm.nih.gov/articles/PMC13020244/) · doi:10.1186/s12862-026-02508-w. RFT.
