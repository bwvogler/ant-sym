# Lichen and ants: a lichen that rides on ants, feeds them a little, is grazed and is carried to new rock

*Research and design note for epic `ja-j390` (PRD §105). Written 2026-12-05 against code at `6617f7f4`, from four literature searches made that day through Europe PMC, PubMed, OpenAlex and Crossref.*
- *Read status:* every source is marked full text (**FT**), abstract only (**ABS**, its numbers **unverified**) or not read (**NR**, cited from another paper or by title).
- *Not reachable:* Wiley, Elsevier, Springer, Cambridge and most society journals answered with bot walls, so many numbers are abstract-only. Gressitt's monographs on lichen-carrying weevils (*Pacific Insects* 1966, 1977) and the full text of Heinken et al. 2007 were not reached.
- *Every DOI under Sources was checked against Crossref.*

**The ask** (owner, 2026-12-05): an epic on four things the lichen and the ants could do together: the lichen getting into ants; ants getting energy from light through it; ants eating lichen off rocks; ants seeding lichen on new rocks. Each is a new mechanism and needs research first.

**Today** (main at `6617f7f4`):
- **Lichen:** the fungus takes an alga on rock and the lichen spreads over rock from its rim (L1, `lichen.ts`, PRD §90). Light income (L2), weathering (L3), a bitter crust (L4) and ant carriers (L5, `ja-vlla.11.8`) are planned in `docs/lichen.md`.
- **Ants:** each ant has energy that drains (twice as fast outside the nest) and is refilled from stored food or by mouth from a nestmate (`hunger.ts`, `body.ts`). Ants carry food, soil, corpses, brood and spores. Nothing an ant senses or does involves lichen.
- **Light:** a day exists only where a world turns it on (`heat.ts`, `heatDay`; the desert ant). Spores fade faster in sun (`FungusParams.sunNoon`).

**The question:** what does any animal, and an ant in particular, do with a lichen or its alga: carry it, eat it, wear it, live on its light, plant it? Which of that is biology and which would be **design**?

## TL;DR

- **A lichen can grow on a living insect, outside it.** Flightless New Guinea weevils (*Gymnopholus*) carry gardens of lichens, algae and mosses in pits on their backs, with mites living in them (§1). Nothing grows inside an insect.
- **The rock lichens' nearest relatives already live with ants as partners.** The black yeasts that ants farm for carton walls and traps (Chaetothyriales) are the sister order of the rock lichens (Verrucariales); their common ancestor lived on rock (§2). The game's fungus (*Metarhizium*) is not of this lineage: its lichen is design.
- **No insect is shown to live on light.** Animals that take photosynthate from a partner are corals, flatworms, sea slugs (contested) and salamander embryos (small, contested); none is an insect, and a 1991 review argues why (§3). Insects use sunlight as heat (§3).
- **Ants are not known to eat lichen.** One turtle ant carries "lichen" home with nitrogen-rich scraps; termites are the social insects that graze it. Lichen is poor food and defends itself chemically (§4).
- **Red wood ants gather lichen fragments from the ground round their mounds** as nest material. How far they carry them is not measured; animals (not named) moved fragments up to 9.7 m, wind at most 0.68 m. Regrowth from them is inferred, not seen. Transplanted fragments mostly fell apart in their first year (§5).
- **So:** carrying and seeding are biology; grazing is a stretch (low-value food); a lichen on an ant's body is supported only as an outside crust (the weevils) and a non-lethal fungus on ant cuticle (*Rickia*); energy from light is **design**. The owner's decisions are listed under Open questions.

## 1. A lichen grows on a living insect, outside it

- **Weevils with gardens.** *Gymnopholus* weevils of New Guinea moss forest are large and flightless. Fungi and algae grew on 11 of their species, lichens on 6, a liverwort on 1. "Specialized scales or hairs, and a secretion, in depressions on the weevils' backs, appear to be associated with encouragement of the plant growth." Oribatid mites of a new family live in the growth and "may spread the plants from beetle to beetle" (Gressitt, Sedlacek & Szent-Ivany 1965, *Science*, ABS). The authors call it mutualism; no benefit was measured. A 2017 species shows the same algal back-garden (Riedel & Kilmaskossu 2017, *Zootaxa*, ABS).
- **Insects carrying living lichen.** Lacewing larvae carry soredia and fragments on their backs, which photosynthesise normally (Slocum & Lawrey 1976, *Can J Bot*, ABS).
- **A fungus living on ant cuticle.** The Laboulbeniales fungus *Rickia wasmannii* lives permanently on *Myrmica scabrinodis*: no mycelium inside, a thallus on the cuticle, over half of colonies infected and up to every worker. It does not kill. Infected workers carry more tricosane, a hydrocarbon that makes nestmates **less aggressive** to strangers; infected colonies more often accepted parasites (Csata et al. 2017, *Sci Rep*, FT; Csata et al. 2023, *Commun Biol*, FT). Workers from infected colonies are smaller (Csősz et al. 2021, *Sci Rep*, FT).
- **Inside an animal: one vertebrate, not as a lichen.** The green alga *Oophila amblystomatis* enters the cells of spotted salamander embryos, where it is stressed and often dies (Kerney et al. 2011, *PNAS*, ABS; Burns et al. 2017, *eLife*, FT).
- **Lichen survives a gut.** Lichen regrew from 29 % and 41 % of snail droppings (Boch et al. 2011, *PLoS One*, FT); mite droppings held live cells of both partners (Meier et al. 2002, NR).
- **Not found:** an alga or lichen on any ant's body; an insect with an algal symbiont inside it; a lichen fungus that infects insects.

**In the game:** "the lichen gets into ants" becomes **the lichen grows on ants**: a crust on the cuticle, not an infection inside. It is the fungus's lichen strain riding on a host: it does not kill, it is carried wherever the ant walks, and it can be left on rock (§5). Two supported side effects are available to choose from: a cost to the host (*Rickia*'s smaller workers) and a change to how the host is sensed (*Rickia*'s tricosane: less aggression). The crust on an ant is **design** for ants; the weevils and *Rickia* are the nearest real cases.

## 2. The rock lichens' nearest relatives already live with ants as partners

- **Black yeasts in carton and traps.** *Lasius* (*Dendrolasius*, *Chthonolasius*) grow ascomycete fungi to build nest walls and probably protect them against competitors (Schlick-Steiner et al. 2008, *PNAS*, ABS). *Azteca* carton galleries hold many Chaetothyriales (Mayer & Voglmayr 2009, ABS; Nepel et al. 2014, *PLoS One*, FT). *Allomerus* reinforce their trap galleries with one chosen fungus, not as food (Ruiz-González et al. 2011, *Biol Lett*, ABS), and the fungus passes nitrogen into the host plant within a day (Leroy et al. 2017, *Ann Bot*, ABS). In African ant-plants the fungus is fed to larvae (Mayer et al. 2023, *Front Fungal Biol*, FT).
- **Sister to the rock lichens.** Verrucariales (mostly lichens on rock) and Chaetothyriales (animal pathogens, saprophytes, the ant fungi) are sister orders; their common ancestor was a **non-lichenised rock dweller** (Gueidan et al. 2008, *Stud Mycol*, FT). Nepel et al. 2014 root their ant-fungus tree with *Verrucaria*.
- **Pathogens that turned partner.** Yeast-like symbionts descended from cicada-killing *Ophiocordyceps* replaced a lost bacterial symbiont in 15 of 24 Japanese cicada species (Matsuura et al. 2018, *PNAS*, FT). *Wolbachia* in Californian *Drosophila simulans* went from a 15–20 % fecundity cost to a 10 % gain in about 20 years (Weeks et al. 2007, *PLoS Biol*, ABS).
- ***Metarhizium* trades with plants, not insects.** It kills insects and passes their nitrogen into plants (Behie, Zelisko & Bidochka 2012, *Science*, ABS); the plant pays it in carbon (Behie et al. 2017, *Nat Commun*, FT).
- **Not found:** an ant fungus called lichen-like by its authors; a pathogen of ants that became a partner.

**In the game:** a lichen that lives with ants is the kind of turn real fungi of this lineage have taken (to rock, to lichen, to ant partners), and real pathogens have become partners. That is a story for the Learn drawer and the case for an upgrade line in which the player's fungus chooses to ride, not kill. The game's fungus is an insect pathogen made lichen by design (`docs/lichen.md`, What was not found); this stays **design**.

## 3. No insect is shown to live on light; insects use it as heat

- **Insect claims measure no energy budget.** Pea aphids' ATP and NADH fall in the dark and recover in light (Valmalette et al. 2012, *Sci Rep*, FT); a later study found 2.4 times the ATP under strong light, with the host plants under the same lights, a confound (Miao et al. 2025, FT). The Oriental hornet's yellow pigment is photoactive in a lab solar cell, not shown to feed the hornet (Plotkin et al. 2010, *Naturwissenschaften*, ABS). Neither is replicated or refuted.
- **Why so few animals.** No intracellular photosynthetic partner is known in animals more complex than cnidarians and flatworms; such partners rarely give a balanced diet, cost the host and need a large sunlit surface (Smith 1991, *Phil Trans R Soc B*, ABS; the surface argument, Rauch et al. 2017, *Front Plant Sci*, FT).
- **Animals that do take photosynthate, and how much:**
  - Corals: algal carbon covers about 88–112 % of healthy *Stylophora pistillata*'s respiration (Tremblay et al. 2016, *Sci Rep*, FT). The upper bound.
  - The acoel worm *Symsagittifera roscoffensis*: adults do not feed; juveniles that never take up algae die within about 20 days (Bailly et al. 2014, *Front Microbiol*, FT).
  - Sea slugs (*Elysia*), contested: starving slugs survive months in the dark without losing weight faster (Christa et al. 2014, *Proc R Soc B*, ABS), and measured fixation gives about 0.25 % of *E. timida*'s carbon (Rauch et al. 2017, FT); but fed *E. timida* lay about 1.8 times more eggs in light, 238 against 129 a slug a week (Cartaxana et al. 2021, *Proc R Soc B*, FT).
  - Salamander embryos: about 6.5 % of the alga's fixed carbon reaches the embryo at its peak (Graham et al. 2014, *BMC Res Notes*, FT), disputed because the embryo fixes carbon itself (Burns et al. 2020, *Front Microbiol*, FT).
- **What ants do with light: heat.** Red wood ants (*Formica polyctena*) bask in spring; that they carry the heat into the nest is the hypothesis the study starts from, and in the lab under a heat lamp it found no sustained rise in their respiration (Kadochová, Frouz & Roces 2017, *PLoS One*, FT). *Cataglyphis* forage in midday heat (Boulay et al. 2017, *Annu Rev Entomol*, ABS).
- **Not found:** any ant with a photosynthetic partner; any measured share of an insect's energy from light.

**In the game:** energy from light through a lichen on the body is **design**, with no insect precedent; the player should be told so in the Learn drawer. If built, the biology bounds it: **partial** (the sea slugs and salamanders, not the coral), **conditional** (worth most to a starving ant, as in the slugs), **costly** (Smith 1991) and **only while lit**. The game form: a lichen-crusted ant on a lit plane cell loses energy more slowly; it is never fed by light alone. The supported alternative is light as heat (basking), which would be its own mechanic (Open questions).

## 4. Ants are not known to eat lichen; termites and snails are its grazers

- **The one ant record.** The Mexican turtle ant *Cephalotes goniodontus* carries "lichen" back to the nest, listed with bird and lizard faeces and caterpillar frass, all nitrogen-rich; no amount, no lichen species, no proof it is eaten (Gordon 2012, *PLoS One*, FT). No diet study of *Formica*, *Lasius*, *Camponotus*, *Myrmica* or harvester ants records lichen as food.
- **Ants use lichen as building material.** *Colobopsis truncata* and *Temnothorax italicus* bring moss and lichen fragments into oak-gall nests, perhaps to narrow the entrance (Giannetti et al. 2025, *Front Zool*, FT). Red wood ants bring fragments to their mounds (§5). *Azteca brevis* clears lichens off its host tree (Nepel et al. 2014, FT).
- **Termites graze it.** The Brazilian *Constrictotermes cyphergaster* eats lichen as a supplement to wood, 0.032 mg a gram of termite a day in the lab and about 105 g a hectare a year in the field, choosing lichens by their nitrogen (Barbosa-Silva & Vasconcellos 2019, *Insects*, FT). The South-East Asian *Hospitalitermes umbrinus* eats up to 50 kg of lichen and moss a hectare a year (Collins 1979, NR, as quoted there).
- **Poor food.** Lichen is low in protein and its cell walls need gut microbes to digest; reindeer on lichen lose nitrogen and weight (Yildirim et al. 2021, *PeerJ*, FT, citing older work).
- **It defends itself.** Washing out its compounds made many lichens palatable to snails (Gauslaa 2005, *Oecologia*, ABS); snails avoid the reproductive parts, which hold five times the compounds (Asplund, Solhaug & Gauslaa 2010, *Ecology*, ABS). Snails keep some compounds for at least 28 days and pass them to their eggs (Hesbacher et al. 1995, *J Chem Ecol*, ABS).
- **Grazing strips cover; it grows back.** Snails grazed the cyanobacterial crust off transplanted stones within 19 months; where snails were absent it returned (Fröberg et al. 2011, *Ecosphere*, ABS).
- **Not found:** usnic acid's effect on ants; field rates of lichen regrowth after grazing.

**In the game:** grazing is **scraping a fragment**: an ant beside a lichen cell may scrape a fragment, which it carries home as low-value food or building material, and the lichen cell is lost. Its food value is small and **design** (lichen is poor food; ants are not known to eat it). The bitter crust (L4, `docs/lichen.md` §5) lowers a nearby host's resistance to the fungus; D5 would give it a second effect, a lower scrape chance, by analogy with lichen compounds that deter snails (Gauslaa 2005; **design** for ants, since usnic acid's effect on ants was not found).

## 5. Ants gather fragments for their mounds; a fragment rarely takes

- **Red wood ants.** On 25 mounds of the *Formica rufa* group in German forests, fragments of 10 lichen and 20 moss species, matching the ground round the nests; reindeer lichens over-represented. Regrowth where fragments are dropped "over several metres" or on an abandoned mound is inferred, not observed (Heinken, Rohner & Hoppert 2007, *Nova Hedwigia Beiheft* 131:147, ABS). Near introduced *F. paralugubris* nests, asexually reproducing lichens rose (Di Nuzzo et al. 2022, *iForest*, FT; correlational).
- **Animals carry farther than wind.** *Cladonia* fragments moved at most 0.68 m by wind, mostly under 20 cm, but up to 9.7 m when animals moved them (Heinken 1999, *Lichenologist*, ABS). Mites carry soredia 0.1–7.1 cm (Stubbs 1995, *Mycologia*, ABS); gull trampling is credited with much of the first lichen colonisation of Surtsey's lava (Kristinsson & Heiðmarsson 2009, *Surtsey Research*, ABS).
- **A fragment carries both partners.** Fragments, soredia and isidia hold the fungus and its alga together; a spore must find its alga on site (Armstrong & Bradwell 2016, *Geogr Ann A*, FT).
- **A transplanted fragment rarely takes.** In epiphytic lichens sown on gauze discs on bark, propagules grew anchoring threads within the first month and first lobes at 8–16 months; 19–29 % were still attached at 16 months, and transplanted fragments mostly fell apart in their first year (Zoller, Frey & Scheidegger 2000, *Plant Biol*, ABS). The authors put the limit on dispersal and competition, not on juvenile growth; the numbers are from bark, not rock. Natural colonisation of new rock: first lichens after about 3 to 18 years (Armstrong & Bradwell 2016, FT; Kristinsson & Heiðmarsson 2009, ABS).
- **Grazers eat juvenile lichens** (Asplund & Gauslaa 2008, *Oecologia*, ABS).
- **Not found:** an ant other than the *Formica rufa* group carrying lichen; an ant carrying soredia; a success rate for soredia sown on rock.

**In the game:** this is L5 of `docs/lichen.md` (`ja-vlla.11.8`), moved into this epic: a carried fragment dropped on a rock cell beside open ground **may** start a lichen, **rarely** and after a **delay**, never at once; a crust on an ant (§1) seeds the same way where the ant rests or dies beside rock. Odds and delay are **design**, scaled from "months and mostly failing" to game minutes.

## What was not found

- Any ant with an alga, lichen or photosynthetic partner, inside or out.
- Any measured share of an insect's energy from light.
- Any ant eating lichen as a measured part of its diet; usnic acid's effect on ants.
- An ant carrying soredia; a success rate for propagules sown on rock; a viability curve for a dry carried fragment.
- An insect pathogen of ants that became a partner.

## The mechanic

Each milestone is its own PR behind a setting whose off is main bit for bit, and needs the L1 lichen (built). **Body, not choice**, except the scrape, which is a pickup (a choice: the `get` response hook; a local rule stands in until the response lanes are asked).

| Milestone | Cue (sensed) | Response | Local rule (design) | Off | Bead |
|---|---|---|---|---|---|
| Assay | none | a read-only probe: ant-seconds beside lichen cells, lichen cells made and lost, ants on lit cells, energy drained and eaten | none | main | `ja-j390.3` |
| Sense | a lichen cell beside the ant (touch, the owner's "beside", 2026-11-24) | a field on `Touch`, no lane keys on it | none | absent | `ja-j390.4` |
| G scrape | lichen beside the ant | `get`: scrape a fragment, carried as load; the lichen cell is lost | a pickup chance per second beside lichen; lower beside a bitter crust (L4) | chance 0 | `ja-j390.5` |
| S seed | (body) a fragment dropped on a rock cell beside open ground | a lichen may start there, after a delay | odds and delay, design | odds 0 | `ja-vlla.11.8` (moved here) |
| C crust on ants | (body) an ant in contact with lichen or a crusted nestmate, once the fungus keeps the upgrade | the ant carries a lichen crust: no infection, no death; seeds rock where it rests or dies (as S); a small cost | an upgrade in the free pool after Lichen; a transfer chance; a cost (design) | no upgrade | `ja-j390.6` |
| L light | (body) a crusted ant on a lit plane cell | it loses energy more slowly | a share of the outside drain saved while lit, never above the drain (design) | share 0 | `ja-j390.7` |

A lit cell is a plane cell under a sun that is up (`sunSeenBy`, `heat.ts`) or, in a world with no day, any plane cell. Nothing reads state an ant or the fungus could not sense, so the vision gap table gains no row. The fragment eaten as food is design: its value is a small share of a food item. Learn entries follow each milestone (`ja-j390.8`).

**Cost.** No new situation field, but the page asks the response lanes (`PAGE_ASKS_RESPONSE_LANES`, PRD §87): a scrape through `get` adds a value to `offered` (and to `carrying` for `carry` and `drop`), so the response legend gains a line, `RESPONSE_BRAIN_VERSION` is bumped, those lanes' bundles are re-shipped with `--import`, and their $/h is measured in `ja-j390.5` (D6 decides whether the scrape goes through Jev at all). The sense, seed, crust and light are body and ask Jev nothing. Cached games spend nothing.

## Play

- **See:** ants on rock edges beside lichen, scraping; a fragment carried in an ant's jaws; a new lichen speck on a far rock some minutes later; ants with a grey-green crust on their backs; crusted ants lingering in the sun. Each needs a drawing and a Learn entry that says plainly which parts are biology (carrying, the weevil gardens, *Rickia*) and which are design (energy from light).
- **Choose (the fungus's levers):**
  - **Defend or share:** grazing costs the fungus lichen; the bitter crust (L4) could also deter it (D5), at the price of mutations.
  - **Ride, don't kill:** the crust upgrade makes the lichen a passenger on hosts that live; the fungus trades kills for spread of lichen to new rock, and (with L) longer-lived foragers that carry it farther. A different path through the game than infection, a stealth-and-spread strategy.
- **Counterplay and progression:** colonies push back by grazing (and grooming could take a crust off, if built). Everything sits after the Lichen upgrade (after the borer), so the start is untouched (P1 by the worst seed).
- **Pace:** minutes. A seeded lichen appears minutes after the drop, not seconds.
- **Risks:**
  - **A runaway lichen** seeded everywhere by every forager: the seeding odds must keep lichen rare; measure lichen cells per game and the share made by ants.
  - **Immortal ants:** light energy must never refill; measure energy drained against eaten, and worker deaths of hunger, with and without L.
  - **Grazing wipes the lichen** before it pays: measure lichen cells lost to scraping against made.
  - **Invisible effects:** the crust and the saved energy need drawings before they ship.
- **Owner decisions needed:** below.

## Open questions

- **Owner (`ja-j390.1`):**
  - **D1, light:** build energy from light as **design** (partial, only while lit, never a refill), or replace it with **light as heat** (ants bask; that it warms the nest is a hypothesis, and Kadochová 2017 found no sustained rise in respiration)? Only the desert ant's world has a day, so elsewhere "while lit" means "whenever a crusted ant is on the surface", offsetting part of the doubled outside drain all game. *Recommended:* design, bounded as above, labelled design in Learn.
  - **D2, grazing:** a scraped fragment is **food** (small, design), **building material** only (Giannetti 2025, Heinken 2007), or both? *Recommended:* both, food value small.
  - **D3, crust on ants:** an upgrade of the player's fungus (the lichen rides the host), or a wild lichen the colonies pick up? Which side effect: a cost only, or also *Rickia*'s pacifying smell? *Recommended:* the player's upgrade; a cost only at first.
  - **D4:** move L5 (`ja-vlla.11.8`) into this epic. *Done in the plan; undo by re-parenting.*
  - **D5:** the bitter crust (L4, `ja-vlla.11.7`), which today lowers a host's resistance, gains a second effect: a lower scrape chance (by analogy with snails, design). *Recommended:* yes.
  - **D6, does the scrape go through Jev?** (a) a new `offered` value in the `get` lane: a legend line, a version bump, re-shipped `get`/`carry`/`drop` bundles and a small new $/h; or (b) a body rule outside the lanes: no Jev cost, but a scripted choice against "behaviour from the policy". *Recommended:* (a).
- **To read** (`ja-j390.2`): Gressitt 1966 and 1977 (*Pacific Insects*), Heinken et al. 2007 in full, Christa et al. 2014 in full, Kerney et al. 2011 in full, Fröberg 2006 (regrowth after grazing; not yet in Sources), Collins 1979 (*Hospitalitermes*), any work on usnic acid and ants.
- **To measure:** ant-seconds beside lichen; lichen made by ants and lost to scraping; energy saved by light against eaten; worker deaths of hunger; P1 by the worst seed with each milestone.

## Sources

- Armstrong RA, Bradwell T (2016). Lichenometric dating (lichenometry) and the biology of the lichen genus *Rhizocarpon*: challenges and future directions. *Geografiska Annaler A* 98. **FT** [doi:10.1111/geoa.12130](https://doi.org/10.1111/geoa.12130)
- Asplund J, Gauslaa Y (2008). Mollusc grazing limits growth and early development of the old forest lichen *Lobaria pulmonaria* in broadleaved deciduous forests. *Oecologia* 155:93–99. **ABS** [doi:10.1007/s00442-007-0891-z](https://doi.org/10.1007/s00442-007-0891-z)
- Asplund J, Solhaug KA, Gauslaa Y (2010). Optimal defense: snails avoid reproductive parts of the lichen *Lobaria scrobiculata* due to internal defense allocation. *Ecology* 91:3100–3105. **ABS** [doi:10.1890/09-1829.1](https://doi.org/10.1890/09-1829.1)
- Bailly X, Laguerre L, Correc G, et al. (2014). The chimerical and multifaceted marine acoel *Symsagittifera roscoffensis*: from photosymbiosis to brain regeneration. *Front Microbiol* 5:498. **FT** [doi:10.3389/fmicb.2014.00498](https://doi.org/10.3389/fmicb.2014.00498)
- Barbosa-Silva AM, Vasconcellos A (2019). Consumption rate of lichens by *Constrictotermes cyphergaster* (Isoptera): effects of C, N, and P contents and ratios. *Insects* 10:23. **FT** [doi:10.3390/insects10010023](https://doi.org/10.3390/insects10010023)
- Behie SW, Moreira CC, Sementchoukova I, et al. (2017). Carbon translocation from a plant to an insect-pathogenic endophytic fungus. *Nat Commun* 8:14245. **FT** (abstract and introduction) [doi:10.1038/ncomms14245](https://doi.org/10.1038/ncomms14245)
- Behie SW, Zelisko PM, Bidochka MJ (2012). Endophytic insect-parasitic fungi translocate nitrogen directly from insects to plants. *Science* 336:1576–1577. **ABS** [doi:10.1126/science.1222289](https://doi.org/10.1126/science.1222289)
- Boch S, Prati D, Werth S, Rüetschi J, Fischer M (2011). Lichen endozoochory by snails. *PLoS One* 6:e18770. **FT** [doi:10.1371/journal.pone.0018770](https://doi.org/10.1371/journal.pone.0018770)
- Boulay R, Aron S, Cerdá X, et al. (2017). Social life in arid environments: the case study of *Cataglyphis* ants. *Annu Rev Entomol* 62:305–321. **ABS** [doi:10.1146/annurev-ento-031616-034941](https://doi.org/10.1146/annurev-ento-031616-034941)
- Burns JA, Kerney R, Duhamel S (2020). Heterotrophic carbon fixation in a salamander-alga symbiosis. *Front Microbiol* 11:1815. **FT** [doi:10.3389/fmicb.2020.01815](https://doi.org/10.3389/fmicb.2020.01815)
- Burns JA, Zhang H, Hill E, Kim E, Kerney R (2017). Transcriptome analysis illuminates the nature of the intracellular interaction in a vertebrate-algal symbiosis. *eLife* 6:e22054. **FT** [doi:10.7554/eLife.22054](https://doi.org/10.7554/eLife.22054)
- Cartaxana P, Rey F, LeKieffre C, et al. (2021). Photosynthesis from stolen chloroplasts can support sea slug reproductive fitness. *Proc R Soc B* 288:20211779. **FT** [doi:10.1098/rspb.2021.1779](https://doi.org/10.1098/rspb.2021.1779)
- Christa G, Zimorski V, Woehle C, et al. (2014). Plastid-bearing sea slugs fix CO₂ in the light but do not require photosynthesis to survive. *Proc R Soc B* 281:20132493. **ABS** [doi:10.1098/rspb.2013.2493](https://doi.org/10.1098/rspb.2013.2493)
- Collins NM (1979), on *Hospitalitermes* lichen grazing, is **NR**: quoted by Barbosa-Silva & Vasconcellos 2019; read it before building on its number (`ja-j390.2`).
- Csata E, Casacci LP, Ruther J, Bernadou A, Heinze J, Markó B (2023). Non-lethal fungal infection could reduce aggression towards strangers in ants. *Commun Biol* 6:183. **FT** [doi:10.1038/s42003-023-04541-7](https://doi.org/10.1038/s42003-023-04541-7)
- Csata E, Timuş N, Witek M, et al. (2017). Lock-picks: fungal infection facilitates the intrusion of strangers into ant colonies. *Sci Rep* 7:46323. **FT** [doi:10.1038/srep46323](https://doi.org/10.1038/srep46323)
- Csősz S, Rádai Z, Tartally A, Ballai LE, Báthori F (2021). Ectoparasitic fungi *Rickia wasmannii* infection is associated with smaller body size in *Myrmica* ants. *Sci Rep* 11:14355. **FT** [doi:10.1038/s41598-021-93583-0](https://doi.org/10.1038/s41598-021-93583-0)
- Di Nuzzo L, et al. (2022). Red wood ants shape epiphytic lichen assemblages in montane silver fir forests. *iForest* 15:71–76. **FT** [doi:10.3832/ifor3897-014](https://doi.org/10.3832/ifor3897-014)
- Fröberg L, Stoll P, Baur A, Baur B (2011). Snail herbivory decreases cyanobacterial abundance and lichen diversity along cracks of limestone pavements. *Ecosphere* 2:art38. **ABS** [doi:10.1890/es10-00197.1](https://doi.org/10.1890/es10-00197.1)
- Gauslaa Y (2005). Lichen palatability depends on investments in herbivore defence. *Oecologia* 143:94–105. **ABS** [doi:10.1007/s00442-004-1768-z](https://doi.org/10.1007/s00442-004-1768-z)
- Giannetti D, et al. (2025). Dispersion and new shelters offered by ants: myrmecophoresy of tardigrades. *Front Zool* 22. **FT** [doi:10.1186/s12983-025-00581-3](https://doi.org/10.1186/s12983-025-00581-3)
- Gordon DM (2012). The dynamics of foraging trails in the tropical arboreal ant *Cephalotes goniodontus*. *PLoS One* 7:e50472. **FT** [doi:10.1371/journal.pone.0050472](https://doi.org/10.1371/journal.pone.0050472)
- Graham ER, McKie-Krisberg ZM, Sanders RW (2014). Photosynthetic carbon from algal symbionts peaks during the latter stages of embryonic development in the salamander *Ambystoma maculatum*. *BMC Res Notes* 7:764. **FT** [doi:10.1186/1756-0500-7-764](https://doi.org/10.1186/1756-0500-7-764)
- Gressitt JL, Sedlacek J, Szent-Ivany JJH (1965). Flora and fauna on backs of large Papuan moss-forest weevils. *Science* 150:1833–1835. **ABS** [doi:10.1126/science.150.3705.1833](https://doi.org/10.1126/science.150.3705.1833)
- Gueidan C, Ruibal Villaseñor C, de Hoog GS, Gorbushina AA, Untereiner WA, Lutzoni F (2008). A rock-inhabiting ancestor for mutualistic and pathogen-rich fungal lineages. *Stud Mycol* 61:111–119. **FT** [doi:10.3114/sim.2008.61.11](https://doi.org/10.3114/sim.2008.61.11)
- Heinken T (1999). Dispersal patterns of terricolous lichens by thallus fragments. *Lichenologist* 31:603–612. **ABS** [doi:10.1006/lich.1999.0219](https://doi.org/10.1006/lich.1999.0219)
- Heinken T, Rohner M-S, Hoppert M (2007). Red wood ants (*Formica rufa* group) disperse bryophyte and lichen fragments on a local scale. *Nova Hedwigia Beiheft* 131:147–163. **ABS**, no DOI [record](https://publishup.uni-potsdam.de/frontdoor/index/index/docId/30639)
- Hesbacher S, Baur B, Baur A, Proksch P (1995). Sequestration of lichen compounds by three species of terrestrial snails. *J Chem Ecol* 21:233–246. **ABS** [doi:10.1007/bf02036654](https://doi.org/10.1007/bf02036654)
- Kadochová Š, Frouz J, Roces F (2017). Sun basking in red wood ants *Formica polyctena*: individual behaviour and temperature-dependent respiration rates. *PLoS One* 12:e0170570. **FT** [doi:10.1371/journal.pone.0170570](https://doi.org/10.1371/journal.pone.0170570)
- Kerney R, Kim E, Hangarter RP, Heiss AA, Bishop CD, Hall BK (2011). Intracellular invasion of green algae in a salamander host. *PNAS* 108:6497–6502. **ABS** [doi:10.1073/pnas.1018259108](https://doi.org/10.1073/pnas.1018259108)
- Kristinsson H, Heiðmarsson S (2009). Colonization of lichens on Surtsey 1970–2006. *Surtsey Research* 12. **ABS** [doi:10.33112/surtsey.12.9](https://doi.org/10.33112/surtsey.12.9)
- Leroy C, Jauneau A, Martinez Y, et al. (2017). Exploring fungus–plant N transfer in a tripartite ant–plant–fungus mutualism. *Ann Bot* 120:417–426. **ABS** [doi:10.1093/aob/mcx064](https://doi.org/10.1093/aob/mcx064)
- Matsuura Y, Moriyama M, Łukasik P, et al. (2018). Recurrent symbiont recruitment from fungal parasites in cicadas. *PNAS* 115:E5970–E5979. **FT** [doi:10.1073/pnas.1803245115](https://doi.org/10.1073/pnas.1803245115)
- Mayer VE, Voglmayr H (2009). Mycelial carton galleries of *Azteca brevis* (Formicidae) as a multi-species network. *Proc R Soc B* 276:3265–3273. **ABS** [doi:10.1098/rspb.2009.0768](https://doi.org/10.1098/rspb.2009.0768)
- Mayer VE, Voglmayr H, Blatrix R, Orivel J, Leroy C (2023). Fungi as mutualistic partners in ant-plant interactions. *Front Fungal Biol* 4:1213997. **FT** [doi:10.3389/ffunb.2023.1213997](https://doi.org/10.3389/ffunb.2023.1213997)
- Meier FA, Scherrer S, Honegger R (2002). Faecal pellets of lichenivorous mites contain viable cells of the lichen-forming ascomycete *Xanthoria parietina* and its green algal photobiont. *Biol J Linn Soc* 76:259–268. **NR** [doi:10.1111/j.1095-8312.2002.tb02087.x](https://doi.org/10.1111/j.1095-8312.2002.tb02087.x)
- Miao J, Li H, Duan Y, et al. (2025). Horizontally transferred carotenoid genes associated with light-driven ATP synthesis to promote cold adaptation in pea aphid. *Insects* 16:1013. **FT** [doi:10.3390/insects16101013](https://doi.org/10.3390/insects16101013)
- Nepel M, Voglmayr H, Schönenberger J, Mayer VE (2014). High diversity and low specificity of chaetothyrialean fungi in carton galleries in a Neotropical ant–plant association. *PLoS One* 9:e112756. **FT** [doi:10.1371/journal.pone.0112756](https://doi.org/10.1371/journal.pone.0112756)
- Plotkin M, Hod I, Zaban A, et al. (2010). Solar energy harvesting in the epicuticle of the oriental hornet (*Vespa orientalis*). *Naturwissenschaften* 97:1067–1076. **ABS** [doi:10.1007/s00114-010-0728-1](https://doi.org/10.1007/s00114-010-0728-1)
- Rauch C, Jahns P, Tielens AGM, Gould SB, Martin WF (2017). On being the right size as an animal with plastids. *Front Plant Sci* 8:1402. **FT** [doi:10.3389/fpls.2017.01402](https://doi.org/10.3389/fpls.2017.01402)
- Riedel A, Kilmaskossu A (2017). Revision of the subgenus *Niphetoscapha* of *Gymnopholus*, with a new species with epizoic symbiosis from West New Guinea. *Zootaxa* 4254:339–356. **ABS** [doi:10.11646/zootaxa.4254.3.3](https://doi.org/10.11646/zootaxa.4254.3.3)
- Ruiz-González MX, Malé P-JG, Leroy C, et al. (2011). Specific, non-nutritional association between an ascomycete fungus and *Allomerus* plant-ants. *Biol Lett* 7:475–479. **ABS** [doi:10.1098/rsbl.2010.0920](https://doi.org/10.1098/rsbl.2010.0920)
- Schlick-Steiner BC, Steiner FM, Konrad H, et al. (2008). Specificity and transmission mosaic of ant nest-wall fungi. *PNAS* 105:940–943. **ABS** [doi:10.1073/pnas.0708320105](https://doi.org/10.1073/pnas.0708320105)
- Slocum RD, Lawrey JD (1976). Viability of the epizoic lichen flora carried and dispersed by green lacewing (*Nodita pavida*) larvae. *Can J Bot* 54:1827–1831. **ABS** [doi:10.1139/b76-196](https://doi.org/10.1139/b76-196)
- Smith DC (1991). Why do so few animals form endosymbiotic associations with photosynthetic microbes? *Phil Trans R Soc B* 333:225–230. **ABS** [doi:10.1098/rstb.1991.0071](https://doi.org/10.1098/rstb.1991.0071)
- Stubbs CS (1995). Dispersal of soredia by the oribatid mite, *Humerobates arborea*. *Mycologia* 87:454–458. **ABS** [doi:10.1080/00275514.1995.12026554](https://doi.org/10.1080/00275514.1995.12026554)
- Tremblay P, Gori A, Maguer JF, Hoogenboom M, Ferrier-Pagès C (2016). Heterotrophy promotes the re-establishment of photosynthate translocation in a symbiotic coral after heat stress. *Sci Rep* 6:38112. **FT** [doi:10.1038/srep38112](https://doi.org/10.1038/srep38112)
- Valmalette JC, Dombrovsky A, Brat P, et al. (2012). Light-induced electron transfer and ATP synthesis in a carotene synthesizing insect. *Sci Rep* 2:579. **FT** [doi:10.1038/srep00579](https://doi.org/10.1038/srep00579)
- Weeks AR, Turelli M, Harcombe WR, Reynolds KT, Hoffmann AA (2007). From parasite to mutualist: rapid evolution of *Wolbachia* in natural populations of *Drosophila*. *PLoS Biol* 5:e114. **ABS** [doi:10.1371/journal.pbio.0050114](https://doi.org/10.1371/journal.pbio.0050114)
- Yildirim E, Ilina L, Laptev G, et al. (2021). The structure and functional profile of ruminal microbiota in young and adult reindeers consuming natural winter-spring and summer-autumn seasonal diets. *PeerJ* 9:e12389. **FT** [doi:10.7717/peerj.12389](https://doi.org/10.7717/peerj.12389)
- Zoller S, Frey B, Scheidegger C (2000). Juvenile development and diaspore survival in the threatened epiphytic lichen species *Sticta fuliginosa*, *Leptogium saturninum* and *Menegazzia terebrata*. *Plant Biol* 2:496–504. **ABS** [doi:10.1055/s-2000-5954](https://doi.org/10.1055/s-2000-5954)
