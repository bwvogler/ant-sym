# Desert heat: the body sets the limit, the sun's height sets the day

*Research note for bead `ja-rf5.5` (the desert ant's heat, PRD §60.5). Written 2026-11-13 against code at `d290294` (heat built as a work in progress on the branch: body heat only). The session's network reached only PubMed Central: Amor et al. 2011, Wehner & Wehner 2011, Cerdá et al. 1998, Christian & Morton 1992, Wehner, Marsh & Wehner 1992 and Ruchty et al. 2010 (J Neurophysiol) were seen only as abstracts in search results, and every number from them is marked **unverified**. Five papers were read in full (PMC).*

The game's desert ant has heat as a body rule (heat.ts, `docs/desert-ant.md` §4): the plane's ground heats over a 10-minute day (20 minutes since PRD §107.1), an ant's body heats with it while out and cools in the nest, it senses its own heat (`hot`) and dies past its critical heat. Measured with D5 (two days, seeds 1–10), the ant's own heat is not enough: an ant inside the nest is always cool, so it sets out at noon, and on 4 of 10 seeds heat kills 17–30 % of the colony a day (best setting: noon 56 °C, a 30 s body, hot from 45 °C until back under 34 °C). The ants that die are already on their way home. The question: **what does a desert ant sense, at or near the nest, that tells it the day has become too hot to set out?**

## 1. Their heat limit is their body's, and the hottest-adapted forage close to it

- *Cataglyphis* forage close to their critical limits; their lethal temperature was above 50 °C in every species studied (Cerdá, Retana & Cros 1998, *Funct Ecol* 12:45, cited by later papers; **unverified**). Thermophilic species "only leave the nest during the warmest hours" to scavenge heat-killed insects with less competition and predation (de Souza Araujo et al. 2023, *Ecol Evol* 13:e10438, full text, citing Cerdá 1998 and Wehner 1992). Their median lethal temperature after 3 h was 44.8 °C for *C. bombycina* and 46.0 °C for *C. holgerseni* (de Souza Araujo et al. 2023, full text).
- In Doñana, *C. floricola* and *C. tartessica* had the highest optimal foraging temperatures of the community, a mean of 54.4 °C on the ground at baits; *C. tartessica*'s bait occupation rose linearly with the ground's temperature (R² 0.55) over the range recorded, which reached 65 °C in dry scrubland, with no fall-off (Sánchez-García, Cerdá & Angulo 2022, *PLoS ONE* 17:e0267547, full text).
- *Cataglyphis* and *Ocymyrmex* forage in two peaks a day in summer (one, or none, in winter), with afternoon activity highest at a surface 60–63 °C (Wehner & Wehner 2011, *Physiol Entomol* 36:271; **unverified**). Two peaks means a midday dip.
- *Melophorus bagoti* kept going at midday with the soil surface above 70 °C and the air at ant height above 50 °C, surviving about 2.5 min without a cooler break (Christian & Morton 1992, *Physiol Zool* 65:885; **unverified**).

**In the game:** the limit stays a body rule (the sense table's own-body row): body heat moving toward the ground's out on the plane, death past the critical heat. The game's desert ant is meant to work near that limit, so some heat deaths are its nature, not a fault. **Design:** every rate (the day's heat curve, how fast a body heats and cools); the papers give windows and limits.

## 2. The sun's height, seen at the entrance, sets when the nest opens and closes

- In *C. floricola* (south-west Spain), ant traffic at the nest entrance was explained better by the sun's elevation than by the ground's temperature, on both seasonal and daily scales. The ground's temperature when the nest opened rose as opening came later in the year, which a fixed temperature threshold would not give; and raising the apparent elevation of the sun over the nest entrance delayed the nest's closing. The authors conclude that light, not temperature, sets the daily rhythm (Amor, Ortega, Cerdá & Boulay 2011, *Ethology* 117:1031; **unverified**: the abstract only; the method of the manipulation, the times, temperatures and sample sizes were not reached).
- The start and stop temperatures of *Cataglyphis* and *Ocymyrmex* foraging shift by day and season, lower in winter and in the morning (Wehner & Wehner 2011; **unverified**): no single temperature threshold, consistent with a cue of light or time of day.
- Against it: *M. bagoti* began its activity only once the soil's mean temperature reached about 56 °C (air about 43.9 °C), which its authors read as avoiding the cool (Christian & Morton 1992; **unverified**). That is a start cue at the cool end, in another genus.

**In the game:** a new sensed field, **`sun`**: the sun's height, seen from the plane or from the top of the ant's own shaft, where the sky is in view (the sense table's sight); deeper in the nest the sky is out of sight (`unseen`), and the ant goes up to look. It is not a thermometer: it says how high the sun stands. **The direction follows the papers** (owner, review of #155 D1): a high sun is the desert ant's time, when the hot-adapted *Cataglyphis* of §1 forage, close to their limit, and Amor's raised sun kept the nest open; a low sun (morning, evening) and a set sun keep it in. Its own heat (§1) still sends a hot forager home, so the noon itself brings a dip as the foragers cool (the two summer peaks of Wehner & Wehner 2011, unverified). The game's noon (the air at ant height) stays just under the critical heat. **Design:** the elevation at which the sun counts as high (tuned on D5), and that a low sun keeps it in (the papers say when the nest opens and closes, not why). In a world with other species (`ja-wfw0`), they go in at the hot hours: the desert ant's noon is its advantage over them.

## 3. Ants have antennal thermoreceptors, but none measured covers desert heat

- *Camponotus rufipes*: the resting activity of the neuron that tracks temperature change was stable at 21–35 °C and ceased below 21 °C and above 38 °C; the neuron that reports absolute temperature works only between about 25 and 32 °C, the range of brood care (Nagel & Kleineidam 2015, *Front Behav Neurosci* 9:240, full text).
- *Atta vollenweideri*: a cold receptor in the sensilla coeloconica detects a 0.005 °C warming, working at ambient 18–30 °C (Ruchty, Roces & Kleineidam 2010, *J Neurophysiol* 104:1249; **unverified**); stimuli in the anatomy study were 15 and 30 °C only (Ruchty et al. 2010, *Front Behav Neurosci*, full text).
- None of these was a desert ant, and nothing found covers 40–60 °C.

**In the game:** no reading of the ground's or the air's temperature at the hole. A thermometer at desert heat is not supported; the ant's own body heat (§1) is the only temperature it senses.

## 4. In harvester ants, conditions outside reach the ants inside through those coming back

- *Pogonomyrmex barbatus*: patrollers go out first, soon after sunrise; their safe return, about one every 10 s, sends the first foragers out; patrollers stay in the entrance chamber from late morning "when it is hot and dry"; a forager's decision to go out again depends on the water it lost on earlier trips (Gordon 2025, *Ecol Evol*, full text, citing Pagliara et al. 2018). Foragers inside the entrance leave only after contacts carrying both forager and seed odour (Greene, Pinter-Wollman & Gordon 2013, *PLoS ONE*, full text).

**In the game:** not used for the desert ant (a harvester ant's mechanism moved to *Cataglyphis* would be design). It stays the generic ant's activation rule (`docs/activation.md`), and a candidate if the sun's cue fails.

## What was not found

- No study of *Cataglyphis* checking conditions at the entrance ("peeking") before setting out.
- No measured surface temperature at which *C. fortis* or *C. bicolor* foragers stop; one unsourced snippet has *C. fortis* starting at about 08:30 solar time and peaking at solar noon (**unverified**, not used).
- No antennal thermoreceptor measured in a desert ant, or at 40–60 °C.
- No study showing desert ants time foraging by neither temperature nor light.

## The mechanic

Cheapest first:
1. **Body heat** (built on the branch, `heat.ts`): ground heat over a day (`heatDay`, 0 = none: the generic ant, goldens bit-exact), body heat toward the ground's on the plane and the nest's inside, felt hot from `heatFelt` until back below `heatCool`, death past `heatDeath` (53.6 °C, *C. bombycina*, Gehring & Wehner 1995 through later papers: a borrowing, unverified). Sensed: the `hot` field (own body).
2. **The sun's height** (this note, §2): a `sun` field: unseen (deeper in), low, high, down (night, as built: see What was built), seen on the plane and at the top of the ant's own shaft. Response: the mode policy (return: stay in, or turn back at the top). Local rule: return when hot, at a low sun and at night; out under a high sun, and up to look when unseen. "Off": a species without the field (the generic ant), and no day (`heatDay` 0).
- **Cost** (as built, PRD §60.5): the desert lane has 128 situations (mode × tired × hot × sun × enemy); its shipped answers were asked four times, $0.0081 in all; about 690 tokens a question, $0.004 an hour while a doctrine is new. A cached game spends nothing.
- **Assay:** D5 (`experiment.ts`, two days, seeds 1–10 by the worst seed, confirmed on 11–20): more out on the plane at noon than in the low sun; at night no more setting out than a tenth of noon's; heat deaths ≤ 16 % of the colony a day (*C. bicolor*'s all-cause forager loss, Schmid-Hempel & Schmid-Hempel 1984, a summary: a borrowing, unverified); food picked up in every 30 s while the sun is high (a cliff would be a high sun with no intake).
- **Gaps:** none opened. The sun is read by the ant where it can see the sky; no global read.

## Play

- **See:** the warm wash over the plane deepens toward noon and a dark one covers the night (built); the desert colony stays in through the low morning sun, pours out as the sun climbs, comes in to cool at noon and goes out again, then is in for the evening and the night. The Learn drawer's desert-ant entry (`ja-rf5.8`) says why: the sun's height, and the ant's own heat.
- **Choose:** nothing new for the player now: the fungus's levers on this host are host odour and contact at an invitation (`ja-rf5.7`), not heat (owner, desert-ant.md Open questions 4). A later lever could blind the host to the sky (a host that can't see the sun's height sets out at noon and cooks): it would reach the fungus through a sense, not a script. Not built; the owner's call.
- **Progression:** a weak start is kept: a game opens as the sun turns high, a minute after sunrise (`heatStart`), and the colony grows through the first day. The noon dip is short, and the low sun and night are the colony's quiet hours.
- **Cost:** $0.0081 once for the shipped answers (four asks, PRD §60.5); a cached game spends nothing.
- **Worse to play:** a colony that stays in under a high sun (seen as a 30-s window with no intake: D5's cliff check); a colony that cooks at noon (D5's deaths); or the whole colony in step (all out, all in together at noon), which is what a game's start gives today: watched, not yet measured.

## Open questions

- **Owner (decided 2026-11-13):** a day cycle; a sensed field, re-asking Jev; heat kills; the cue at the hole is the sun's height, not the ground's heat (this note §2–3).
- **To measure:** the sun's threshold (design), and whether intake keeps running outside the high-sun window.
- **To read:** Amor et al. 2011 in full (or Amor's 2011 thesis, its chapter on nest opening and closing) for the manipulation and the times; Wehner & Wehner 2011 for the start and stop temperatures.

## What ja-rf5.5 and ja-rf5.12 built (PRD §60.5)

Body heat and the sun's height, plus a night the owner added after this note: the sun is down for the last third of each day (10 minutes then; the world's 20 since PRD §107.1), and the `sun` field reads unseen, low, high or down. The first build kept its ants in at a high sun, against the papers; the owner chose to follow them (review of #155 D1), so the desert ant is out under the high sun and in at a low or set one. Noon's air is just under the critical heat, so **heat paces the day and never kills** (owner, review of #155 D2): a body can't pass the air around it, and 52 °C is under 53.6 °C. No heat deaths on seeds 1–20 follows from that, not from the ants' choices; what the ants' own heat does is bring each forager home to cool, the noon dip. D5 passes on all of seeds 1–20 with the local rule (on the 10-minute day, and again on the world's 20-minute day: PRD §107.1). The death rule stays for a hotter world or species. What the measurements overturned: the ant's own heat alone was not enough to keep a colony alive when the noon was above its limit (the body-only build, PRD §60.5), and Jev drew no consequence from the sun's words until the answer itself named it. The sun's threshold (0.2 of its noon height), the night's length and the noon's heat are design.

## Sources

- Amor F, Ortega P, Cerdá X, Boulay R (2011). Solar elevation triggers foraging activity in a thermophilic ant. *Ethology* 117:1031–1039. [doi:10.1111/j.1439-0310.2011.01955.x](https://doi.org/10.1111/j.1439-0310.2011.01955.x) (abstract only)
- Wehner R, Wehner S (2011). Parallel evolution of thermophilia: daily and seasonal foraging patterns of heat-adapted desert ants: *Cataglyphis* and *Ocymyrmex* species. *Physiol Entomol* 36:271–281. [doi:10.1111/j.1365-3032.2011.00795.x](https://doi.org/10.1111/j.1365-3032.2011.00795.x) (abstract only)
- Christian KA, Morton SR (1992). Extreme thermophilia in a Central Australian ant, *Melophorus bagoti*. *Physiol Zool* 65:885–905. [doi:10.1086/physzool.65.5.30158548](https://doi.org/10.1086/physzool.65.5.30158548) (abstract only)
- Cerdá X, Retana J, Cros S (1998). Critical thermal limits in Mediterranean ant species: trade-off between mortality risk and foraging performance. *Funct Ecol* 12:45–55. [doi:10.1046/j.1365-2435.1998.00160.x](https://doi.org/10.1046/j.1365-2435.1998.00160.x) (through citing papers)
- de Souza Araujo N, Perez R, Willot Q et al. (2023). Facing lethal temperatures: heat-shock response in desert and temperate ants. *Ecol Evol* 13:e10438. [PMC10500329](https://pmc.ncbi.nlm.nih.gov/articles/PMC10500329/) (full text)
- Sánchez-García D, Cerdá X, Angulo E (2022). Temperature or competition: which has more influence on Mediterranean ant communities? *PLoS ONE* 17:e0267547. [doi:10.1371/journal.pone.0267547](https://doi.org/10.1371/journal.pone.0267547), [PMC9053807](https://pmc.ncbi.nlm.nih.gov/articles/PMC9053807/) (full text)
- Nagel M, Kleineidam CJ (2015). Two cold-sensitive neurons within one sensillum code for different parameters of the thermal environment in the ant *Camponotus rufipes*. *Front Behav Neurosci* 9:240. [doi:10.3389/fnbeh.2015.00240](https://doi.org/10.3389/fnbeh.2015.00240), [PMC4558426](https://pmc.ncbi.nlm.nih.gov/articles/PMC4558426/) (full text)
- Ruchty M, Roces F, Kleineidam CJ (2010). Detection of minute temperature transients by thermosensitive neurons in ants. *J Neurophysiol* 104:1249–1256. [doi:10.1152/jn.00390.2010](https://doi.org/10.1152/jn.00390.2010) (abstract only)
- Ruchty M, Helmchen F, Wehner R, Kleineidam CJ (2010). Representation of thermal information in the antennal lobe of leaf-cutting ants. *Front Behav Neurosci* 4:174. [doi:10.3389/fnbeh.2010.00174](https://doi.org/10.3389/fnbeh.2010.00174), [PMC2991144](https://pmc.ncbi.nlm.nih.gov/articles/PMC2991144/) (full text)
- Gordon DM (2025). Nest entrance architecture and the regulation of foraging activity in desert harvester ants. *Ecol Evol* 15:e72122. [doi:10.1002/ece3.72122](https://doi.org/10.1002/ece3.72122), [PMC12413562](https://pmc.ncbi.nlm.nih.gov/articles/PMC12413562/) (full text)
- Greene MJ, Pinter-Wollman N, Gordon DM (2013). Interactions with combined chemical cues inform harvester ant foragers' decisions to leave the nest in search of food. *PLoS ONE* 8:e52219. [doi:10.1371/journal.pone.0052219](https://doi.org/10.1371/journal.pone.0052219), [PMC3540075](https://pmc.ncbi.nlm.nih.gov/articles/PMC3540075/) (full text)
