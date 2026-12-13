# Nest restructuring: ants put spoil back underground, but no study shows what makes one fill an unused passage

*Research note for bead `ja-ksqx.9` (stage: plan, PRD §110). Written 2026-12-13, against code at `f27388ee` (#554). Searched through Europe PMC, PubMed and PMC E-utilities, Crossref, Semantic Scholar and OpenAlex; every DOI under Sources was checked with Crossref. **Not reached** (publisher bot walls, hosts not allowed): Römer & Roces 2015, Rasse & Deneubourg 2001, Buhl et al. 2005, Franks et al. 1992, Aleksiev et al. 2007, Tschinkel 2017, Bollazzi & Roces 2007 and 2010, and the full texts of Halfen & Hasiotis 2010, Su & Lee 2009 and Tucker et al. 2004. Numbers read only in an abstract or a citing sentence are marked **unverified**.*

Today the nest is dug and almost never undone. One rule fills: a soil carrier fills a **dead end** beside it that smells far fainter than its own path (`dig.ts` `backfill`, `staleBelow`), or any dead end once it has stalled for 60 s (`BACKFILL.stall`). In the nest lab's 80 seeds at 200 workers the old digging put back 250 of 2,362 dug loads (11 %); tip digging, the default since #553, puts back 8 of 862 (1 %). Nothing ever closes a loop, since a loop has no dead end: the default still has 47 loops at 600 workers (PRD §103). The question: **what does an ant sense that makes it fill part of its nest, and do real ants remodel a nest at all?**

## 1. Ants do put excavated soil back underground, as a by-product of digging somewhere else

- *Pogonomyrmex badius* (Tschinkel, Rink & Kwapich 2015, full text): 2.5 % of excavated sand stays below ground. By weight 42 % of it is backfill of existing chambers, 40 % lines chamber floors, 1 % fills shafts. About 20 % of the uppermost chamber's area (210 of 1,009 cm²) was backfilled. A chamber was backfilled within 1–3 days of marked sand being placed deeper, and a chamber the authors part-filled was being dug out again "one or two days later": "backfilling and re-excavation seem to occur frequently". One deposit held sand from 6 to 8 source depths, so a chamber is filled over many trips from many dig sites.
- *Trachymyrmex septentrionalis* (Tschinkel & Seal 2016, full text): of 911 g excavated per colony, 153 g (17 %; range 46–330 g) was left below ground, "mostly as backfill in chambers"; "many of these chambers had been partially or completely backfilled", and "shafts were often backfilled as well". The chambers filled are the shallow ones the fungus garden has left for the season; the fill is the spoil of the deeper summer chambers. The authors' reading, not a test: it "offers a savings in time and energy during soil transport".
- *Pogonomyrmex occidentalis* in a glass-sided lab nest: sediment "used to reinforce walls and backfill galleries and chambers" (Halfen & Hasiotis 2010, abstract, **unverified**); "about half" of the soil stayed below ground (as cited by Tschinkel 2015, **unverified**).
- The cue is unknown in all three. Tschinkel et al. suggest deposition leaks out of relay transport: "individual pellets or seeds may stimulate carrying, but piles of each may stimulate deposition". Soil matters too: in clay (*Atta*) they think it "less probable".
- In every ant case the fill is spoil from a dig going on elsewhere. No ant was found fetching soil in order to fill.

**In the game:** the grounded part is the outcome: a few per cent to a fifth of dug soil ends up back underground, in existing chambers and shafts, while digging goes on elsewhere, and what was filled may be dug out again within days. The cue is the sense table's *fresh spoil* row (pellets where it stands, `pelletScent`) and *encounter rate*: a carrier may put its load down where loose spoil already lies. That is today's relay (`sensed-digging.md` §5) with a wider choice of where a pellet may stay. The target band for the lab is **2.5–17 % of dug soil refilled**; the default's 1 % is below it. Which cell is chosen, and every rate, is **design**.

## 2. No ant study shows "unused" as the cue; the nearest evidence is termites and the inverse of the digging cue

- Searched for and not found in any ant: a measurement of traffic, footprint marking or encounter rate in a tunnel related to that tunnel being narrowed, sealed or filled.
- Walls do carry a use mark: *Lasius niger* nest walls are coated with passively laid footprint hydrocarbons (Lenoir et al. 2009, abstract, **unverified**). Against it as a cue for putting a load down: *Myrmica rubra* corpse carriers "did not avoid dropping corpses at a location where they perceived area marking" (Diez et al. 2012, abstract, **unverified**).
- The digging cue is ant density round brood and fungus (*Acromyrmex lundii*, Römer & Roces 2014, full text: 23.4 cm³ dug with brood and fungus against 14.2 cm³ without brood). Its inverse (a cavity with no brood, no stores and few ants is not needed) is plausible and untested. Römer & Roces 2015 (not reached) is cited as showing pellets "deposited at the walls of underground tunnels or chambers" and enlargement adjusted to the space available (citing sentences, **unverified**).
- **Termites, not ants:** *Reticulitermes flavipes* keeps its tunnel volume by "filling unused tunnels with sand excavated from newly dug tunnels", while *Coptotermes formosanus* simply stops digging (Su & Lee 2009, abstract, **unverified**); *R. flavipes* loses about 2 % of tunnel length in 13 days to "backfilling of seldom-used tunnels" (Tucker et al. 2004, abstract, **unverified**). "Unused" is the authors' word; how a termite tells was not measured. Termites cannot carry spoil to a surface, so they always deposit inside; near the face, and more in wide tunnels than narrow ones (*C. formosanus*, Lee et al. 2020, full text).

**In the game:** "this passage is unused" is **design**. If built, the cue is the one `staleBelow` already uses: the home and food scent of the cell beside the carrier against the scent where it stands (trail pheromones row), with no brood odour (brood row) and no nestmate met (encounter rate row). No new sense is needed. Wide space taking more deposit (termites; *P. badius* chamber floors) is the better-grounded half.

## 3. Nests are not shrunk: a colony with too much room stops digging, or moves

- *Camponotus fellah* (Rajendran et al. 2026, full text): each ant digs toward a target area per ant. With area above target, filling was "extremely rare", and the authors' model clips negative digging to zero. After 25–30 % of a nest was collapsed, ants re-dug to 93 ± 3 % of the area lost. So lost space is restored and excess space is left.
- *P. badius* relocates about once a year: a new nest of the same design 4 m away, dug in 4–6 days; the old nest is left standing and stays recognisable for months to years; the trigger is unknown (Tschinkel 2014, full text).
- *Pogonomyrmex barbatus* did not repair chambers laid open by a collapsed entrance within 12 days; one closed a chamber and reopened it (Gordon 2025, full text).
- *Solenopsis invicta* tunnels do not narrow over 72 h (Gravish et al. 2012, in `sensed-digging.md` §7).
- The one nest that is resized by a per-ant deposit rule is a wall of loose grains in a rock crevice, not a dug nest: *Temnothorax albipennis* rebuilds its wall after the cavity is made smaller as well as larger (Franks & Deneubourg 1997, abstract; Aleksiev et al. 2007, not reached; both **unverified**).

**In the game:** fill offsets digging; it does not shrink the nest. A rule that makes the dug volume fall while nothing is being dug would be **design** against *C. fellah*. The mechanic below fills only with spoil in a carrier's jaws, so a colony that has stopped digging stops filling, and a shrinking colony keeps its nest, as real ones do.

## 4. Sealing: the measured cues close openings to the outside; sealing a passage inside is termite behaviour

- Leaf-cutters close openings to the outside when dry air moves through them (*Acromyrmex heyeri*: thatch openings closed when humidity falls from 98 % to 50 %, Bollazzi & Roces 2010, abstract, **unverified**) and in rain (*Atta vollenweideri*, as cited by Halboth & Roces 2017). CO2 does the opposite: at 5–10 % *A. vollenweideri* builds turrets with 5–6 openings against 1 (Halboth & Roces 2017, full text).
- *Forelius pusillus* closes its entrance at sunset (Tofilski et al. 2008, abstract, **unverified**); *Novomessor cockerelli* plugs a rival's entrance with sand (Gordon 1988, abstract, **unverified**).
- **Termites, not ants:** where two *Coptotermes* species' tunnels met, both "quickly buried the connected tunnel", and cadavers "induced sand deposition" (Li, Yang & Su 2010, abstract, **unverified**); *C. formosanus* buries nestmates killed by *Metarhizium* where they lie, more as mortality rises to 75–80 % (Chouvenc & Su 2012, full text).
- Not found: an ant sealing a waste, corpse or infected-brood chamber, or walling in a live nestmate.

**In the game:** nothing here is proposed for building. It is recorded because a corpse or an enemy as a cue to put soil down is the one named cue for filling a passage in any social insect, and would be a fungus-facing lever later (the game's termite corpse-burial rule already exists, `termites.md`). For ants it is **design**.

## What was not found

- No cue an individual ant senses that releases the filling of a tunnel, loop or chamber.
- No ant experiment that removes workers, brood or stores from a dug nest and measures the volume going down (Römer & Roces 2015 may be one; not reached).
- No count of loops or dead ends closed over time in any ant nest, and nothing showing an ant choosing a loop or a second route to fill.
- No model of ant nest remodelling by filling; the one model that meets the question clips it away (Rajendran et al. 2026).
- No primary source fetched for nightly entrance closing in *Pogonomyrmex*, *Messor* or *Cataglyphis*.
- Corrections to leads held from memory: no Pielström & Roces paper on "excess excavation" exists in Crossref (the comment in `dig.ts` that cites them for refilling older galleries is unsupported and should cite Tschinkel instead); Murdock & Tschinkel 2015 is a *Pheidole morrisi* life history.

## The mechanic

Three slices, best grounded first. Each is a **body rule on a carrier's drop**, never a policy question: no situation field is added and **the Jev cost is none** ($0/h in every lane). Each sits behind a setting whose off value is today's game bit for bit. All cues are in the sense table already (fresh spoil, encounter rate, brood odour, trail scent, touch at its own cell); none reads the chamber table, a loop count or the colony's size.

1. **R0, the measures (no behaviour change).** The nest lab gains: the share of dug soil refilled (target 2.5–17 %, §1), cells re-dug after a fill, loops closed per hour, and a **stranding guard**: no ant, brood, food or chamber is ever cut off from the hole by a fill (target 0). `idleTunnelCells` and `idleChambers` exist.
2. **R1, silting (outcome grounded, cue inferred).** A carrier may put its pellet into a cell beside it **that does not close the way**: by touch, the open cells round that cell stay joined to each other without it (a cell at the edge of a wide space, never a corridor cell). It does so where loose spoil already lies or the space is wide, and where it senses no brood, no food and no nestmate. This is §1's "piles stimulate deposition" and the termite "more in wide tunnels". It narrows wide spaces and quiet chamber edges, and can never strand anything.
3. **R2, plugging a quiet corridor (design).** A carrier fills a corridor cell beside it, though that closes the way, when the cell smells far fainter than its own path (`staleBelow`), no brood or food is sensed beyond it and it has met no nestmate there. This is what removes a loop. It is the only slice that can strand something, so the stranding guard gates it; a blocked ant digs out by the tip rule, as *P. badius* re-digs within days. Marked **design**: no ant study shows it (§2), two termite abstracts describe it.

Not proposed: soil fetched in order to fill, and net shrinkage (§3: against *C. fellah*); sealing at a corpse or an enemy (§4: termites).

**Assays and targets.** Nest lab, 300 and 600 workers, 80 seeds, against the default, judged by the owner's carrier criterion (PRD §103) plus: refilled share inside 2.5–17 %; stranding 0; food stored and workers not below the default; loops down for R2. Whole game with `--set both.`.

## Play

- **What the player sees.** A nest that is kept: quiet side passages silt up and close, wide spaces narrow, and a closed branch may be opened again when the colony needs it. Filled cells are already drawn as soil; the Learn guide gets a paragraph ("ants put some of what they dig back underground").
- **What the player chooses.** Nothing new directly: this is the colony's nature. It makes the fungus's choices matter more: hyphae and spores in a branch the colony stops using get walled off, so where the fungus grows relative to traffic matters. Whether a fill kills, buries or preserves a hypha is an open decision below.
- **Progression and counterplay.** A fill is slow (one pellet a cell) and only happens while the colony digs, so it is a slope. Risk: a free defence if fills bury the fungus's early foothold.
- **Cost.** $0/h; no lane's words change; a cached game still spends nothing.
- **What could make it worse.** Brood or the queen entombed (the stranding guard); carriers shuttling pellets in and out (`ja-lft`: over 90 % of loose mound pellets taken down come back up); a nest that silts faster than it is dug and starves porters of routes (food stored against the default); an effect the player cannot see (fills are single cells: a brief highlight may be needed).

## Open questions

- **Owner:** build R2 although it is design? R1 alone is the grounded part and removes no loop.
- **Owner:** what happens to hyphae, spores and corpses in a cell that is filled (buried and kept, or destroyed)?
- **Owner:** is the 2.5–17 % refilled share the right band, given it comes from sandy-soil species?
- **To fetch by hand:** Römer & Roces 2015 (the one ant paper likely to hold a refilling number) and Rasse & Deneubourg 2001; the owner may have access.
- **To measure:** how often a plugged corridor is re-dug, and whether R1 alone brings the refilled share into the band.

## Sources

- Tschinkel WR, Rink WJ, Kwapich CL (2015). Sequential subterranean transport of excavated sand and foraged seeds in nests of the harvester ant, *Pogonomyrmex badius*. *PLoS ONE* 10:e0139922. [doi:10.1371/journal.pone.0139922](https://doi.org/10.1371/journal.pone.0139922)
- Tschinkel WR, Seal JN (2016). Bioturbation by the fungus-gardening ant, *Trachymyrmex septentrionalis*. *PLoS ONE* 11:e0158920. [doi:10.1371/journal.pone.0158920](https://doi.org/10.1371/journal.pone.0158920)
- Tschinkel WR (2014). Nest relocation and excavation in the Florida harvester ant, *Pogonomyrmex badius*. *PLoS ONE* 9:e112981. [doi:10.1371/journal.pone.0112981](https://doi.org/10.1371/journal.pone.0112981)
- Tschinkel WR (2015). Biomantling and bioturbation by colonies of the Florida harvester ant, *Pogonomyrmex badius*. *PLoS ONE* 10:e0120407. [doi:10.1371/journal.pone.0120407](https://doi.org/10.1371/journal.pone.0120407)
- Halfen AF, Hasiotis ST (2010). Neoichnological study of the traces and burrowing behaviors of the western harvester ant *Pogonomyrmex occidentalis*. *Palaios* 25:703–720. [doi:10.2110/palo.2010.p10-005r](https://doi.org/10.2110/palo.2010.p10-005r) (abstract)
- Rajendran H, Weinberger R, Fonio E, Feinerman O (2026). Colony demographics shape nest construction in *Camponotus fellah* ants. *eLife* 13:RP100706. [doi:10.7554/eLife.100706](https://doi.org/10.7554/eLife.100706)
- Römer D, Roces F (2014). Nest enlargement in leaf-cutting ants: relocated brood and fungus trigger the excavation of new chambers. *PLoS ONE* 9:e97872. [doi:10.1371/journal.pone.0097872](https://doi.org/10.1371/journal.pone.0097872)
- Römer D, Roces F (2015). Available space, symbiotic fungus and colony brood influence excavation and lead to the adjustment of nest enlargement in leaf-cutting ants. *Insectes Sociaux* 62:401–413. [doi:10.1007/s00040-015-0419-1](https://doi.org/10.1007/s00040-015-0419-1) (not reached)
- Halboth F, Roces F (2017). The construction of ventilation turrets in *Atta vollenweideri* leaf-cutting ants. *PLoS ONE* 12:e0188162. [doi:10.1371/journal.pone.0188162](https://doi.org/10.1371/journal.pone.0188162)
- Bollazzi M, Roces F (2010). Leaf-cutting ant workers (*Acromyrmex heyeri*) trade off nest thermoregulation for humidity control. *J Ethol* 28:399–403. [doi:10.1007/s10164-010-0207-3](https://doi.org/10.1007/s10164-010-0207-3) (abstract)
- Gordon DM (2025). Nest entrance architecture and the regulation of foraging activity in desert harvester ants. *Ecol Evol* 15:e72122. [doi:10.1002/ece3.72122](https://doi.org/10.1002/ece3.72122)
- Gordon DM (1988). Nest-plugging: interference competition in desert ants. *Oecologia* 75:114–118. [doi:10.1007/BF00378823](https://doi.org/10.1007/BF00378823) (abstract)
- Tofilski A et al. (2008). Preemptive defensive self-sacrifice by ant workers. *Am Nat* 172:E239–E243. [doi:10.1086/591688](https://doi.org/10.1086/591688) (abstract)
- Lenoir A et al. (2009). Hydrocarbons in the ant *Lasius niger*: from the cuticle to the nest and home range marking. *J Chem Ecol* 35:913–921. [doi:10.1007/s10886-009-9669-6](https://doi.org/10.1007/s10886-009-9669-6) (abstract)
- Franks NR, Deneubourg JL (1997). Self-organizing nest construction in ants: individual worker behaviour and the nest's dynamics. *Anim Behav* 54:779–796. [doi:10.1006/anbe.1996.0496](https://doi.org/10.1006/anbe.1996.0496) (abstract)
- Aleksiev AS, Sendova-Franks AB, Franks NR (2007). Nest 'moulting' in the ant *Temnothorax albipennis*. *Anim Behav* 74:567–575. [doi:10.1016/j.anbehav.2006.12.023](https://doi.org/10.1016/j.anbehav.2006.12.023) (not reached)
- Su N-Y, Lee S-H (2009). Tunnel volume regulation and group size of subterranean termites. *Ann Entomol Soc Am* 102:1158–1164. [doi:10.1603/008.102.0626](https://doi.org/10.1603/008.102.0626) (abstract; termites)
- Tucker CL, Koehler PG, Oi FM (2004). Influence of soil compaction on tunnel network construction by the eastern subterranean termite. *J Econ Entomol* 97:89–94. [doi:10.1093/jee/97.1.89](https://doi.org/10.1093/jee/97.1.89) (abstract; termites)
- Lee S-B, Su N-Y, Song H-S, Lee S-H (2020). Minimizing moving distance in deposition behavior of the subterranean termite. *Ecol Evol* 10:2145–2152. [doi:10.1002/ece3.6051](https://doi.org/10.1002/ece3.6051) (termites)
- Li H-F, Yang R-L, Su N-Y (2010). Interspecific competition and territory defense mechanisms of *Coptotermes formosanus* and *Coptotermes gestroi*. *Environ Entomol* 39:1601–1607. [doi:10.1603/EN09262](https://doi.org/10.1603/EN09262) (abstract; termites)
- Chouvenc T, Su N-Y (2012). When subterranean termites challenge the rules of fungal epizootics. *PLoS ONE* 7:e34484. [doi:10.1371/journal.pone.0034484](https://doi.org/10.1371/journal.pone.0034484) (termites)
- Diez L, Deneubourg JL, Detrain C (2012). Social prophylaxis through distant corpse removal in ants. *Naturwissenschaften* 99:833–842. [doi:10.1007/s00114-012-0965-6](https://doi.org/10.1007/s00114-012-0965-6) (abstract)
