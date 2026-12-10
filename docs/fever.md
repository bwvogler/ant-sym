# Fever: the fungus bends one host's senses for a few seconds, and the biology says the slope is days, not seconds

*Research note for bead `ja-xolq.3` (stages 1 to 3 of `adding-mechanics`, PRD §106). Written 2026-12-05, against code at `2f33b439`. Searched through Europe PMC (REST and full-text XML), PubMed E-utilities, Semantic Scholar and Crossref; every DOI under Sources was checked in Crossref. **RFT** is a paper read in full text, **ABS** an abstract only (its numbers **unverified**), **TTL** the title only. Not reached: Trinh et al. 2021 and Bos et al. 2012 (publisher 403, no PMC copy: abstracts only), Leclerc & Detrain 2017 (no abstract indexed anywhere: title only), Mallon et al. 2003 (PMC behind a reCAPTCHA; listed under Sources). Metzler et al. 2023 and Li et al. 2026 are open access in Europe PMC but were read as abstracts only (review of #522, N1).*

The bead asks for a direct verb: the player has the fungus strengthen a trail one host smells, damp its alarm or blur its nestmate recognition for a few seconds, paid from the host with a cooldown, and the ant still chooses from what it perceives. The game already bends these senses: the fungus policy sets a level for each perception lever in every fungal situation (`levers.ts`; `Fungus.expressLevels` lerps each from "as is" by the host's load), so a host with little fungus in it is barely bent. The question this note answers: **what does an entomopathogenic or manipulating fungus do to an infected social insect's senses, which way, and how fast?** The short answer: **trail following, social response and recognition do change, over days (foraging already early in an *Ophiocordyceps* infection, the trail lost late), in both directions depending on the host; no paper shows a change within minutes, or one that reverses.** Fever's timescale is design.

## 1. Trail and food odour: infected ants forage worse early and lose the trail late, and their smell genes are dysregulated both ways

- During **early-stage** ("prebiting") infection, *Ophiocordyceps*-infected *Camponotus floridanus* in a foraging maze became arrhythmic, were "less likely to participate in effective foraging efforts" and "seemed less able to communicate with their nestmates"; ants with the non-manipulating *Beauveria bassiana* stayed rhythmic but also "seemed to lose their ability to forage optimally", so part of the effect is sickness, not manipulation. Trinh, Ouellette & de Bekker 2021. **ABS** (no numbers or days reached; **unverified**).
- In the field (*C. leonardi*, Thailand), healthy ants rarely come down to the forest floor and, when they do, always travel on defined trails; all 21 manipulated ants were found walking alone on low vegetation, between 09:30 and 12:45, their walking "random rather than directional", with convulsions that made them fall. They crossed a mean of 99 leaves (52–239) against 51 for trail ants put down on the ground, which went straight back to the canopy (median 28 min). Hughes et al. 2011. **RFT.** Late, pre-death stage; odour following was not tested.
- At the biting stage (hours before death, more than two weeks after infection) *C. castaneus* heads had down-regulated an odorant receptor (*or-1*, 4.37), *Orco* (4.03), a general odorant-binding protein (10.0) and a pheromone-binding protein (7.74) against healthy heads (values in the "down-regulated" table, read as fold changes). de Bekker et al. 2015. **RFT.**
- **Contrary:** in *C. floridanus* with *O. camponoti-floridani* (manipulation 19–23 days after infection), 13 odorant receptor and binding-protein genes differed between controls and live manipulation, **6 down and 7 up**, and one *Orco* gene was **up threefold** where its homologue was down in *C. castaneus*. Will et al. 2020. **RFT.** "Smell genes go down" is too simple: they are dysregulated both ways, and only measured at the end.
- The only direct recording of a fungus dulling smell is not in an ant: *Anopheles stephensi* mosquitoes exposed to *B. bassiana* flew upwind in a host-odour plume less from day 2, answered feeding cues less from day 4 (median lethal time 6.0 days), and their antennae answered less (EAG) already on days 1–3 in non-responders; single neurons on the palps answered 1-octen-3-ol less on days 3 and 5, while the palp recording showed no difference on days 1–3 (review of #522, N2). George et al. 2011. **RFT.**
- Healthy *Myrmica rubra* foragers did not avoid prey next to sporulating cadavers. Pereira, Willeput & Detrain 2021. **RFT.** (The environment, not an infected ant.)

**In the game:** a host that **loses the trail**, its food scent damped, is the shown direction: *Ophiocordyceps* and, in part, *Beauveria* hosts forage worse early in infection (Trinh 2021, ABS), and *Ophiocordyceps* hosts leave the trail and wander late, before biting (Hughes 2011, RFT). A host that smells the trail **more strongly** is not shown in any ant; the one up-regulated *Orco* (Will 2020) is a gene, not a behaviour. Both are the `food` lever's ends (`levers.ts`: 0.2 strongly damped, 2.5 strongly boosted). So Fever's "lost" kind (food strongly damped) rests on the biology's direction, and its "trail" kind (food strongly boosted) is **design**, kept because the bead asked for it and the measure (§ The mechanic, assay A) decides whether it earns its place.

## 2. Alarm and aggression: never measured as an alarm response, and the one fungal test went the other way

- **No study has measured the response to alarm pheromone in a fungus-infected or immune-challenged ant or bee.** Not found in any search; the main gap.
- **Contrary:** *C. aethiops* infected with *Metarhizium brunneum* had fewer social contacts, stopped tending brood, from day 3 after infection spent most of their time outside the nest until death, and were **more** aggressive to non-nestmates. Bos et al. 2012. **ABS** (**unverified**).
- *Cardiocondyla obscurior* males with *M. robertsii* lost fights from early infection but did **not** attack less: they lost by weakness and by workers' attacks. Metzler et al. 2023. **ABS.**
- A biting zombie ant ignored an ant of another species beside it ("provoked no responses"), where healthy trail ants were "very aggressive" at baits. Hughes et al. 2011. **RFT.** Video anecdote, at the moribund stage.
- Amines in *Ophiocordyceps* hosts point both ways: an octopamine receptor up sixfold in *C. castaneus* (de Bekker et al. 2015, **RFT**), another down twofold in *C. floridanus* (Will et al. 2020, **RFT**); metabolites hint at more dopamine turnover, no amine measured directly (Will et al. 2023, **RFT**). No alarm test goes with them.
- *Formica polyctena* injected with a bacterial elicitor (LPS) moved less and shared food less; their nestmates groomed them more and did not attack them. Aubert & Richard 2008. **ABS.**

**In the game:** a host whose **alarm is damped** is **design**: the biology has no alarm assay, and the one fungal aggression result (Bos 2012) runs the other way. The `alarm` lever already exists as design ("amine thresholds", `fungus-policy.md` §3, which cites pavement ants' octopamine and the lancet fluke, not a fungus). Fever's "hush" kind (alarm strongly damped, 0.25; named so as not to share a name with the emission lever `calm`) is kept as design and the Codex must say so.

## 3. Recognition: one fungus widens the perceiver's template and pacifies the ants it meets; *Metarhizium* is not shown to change an adult ant's odour

- *Myrmica scabrinodis* infected with the non-lethal *Rickia wasmannii* were **less aggressive** than healthy workers to infected non-nestmate corpses (p = 0.002), and to uninfected ones at p = 0.05 (the abstract counts it as not); aggression was least when both were infected (p = 0.0001); n-C23 makes up about 19 % of an infected worker's cuticle against about 14 % (13.8 ± 1.3 %) in an uninfected one, and n-C23 added to an uninfected corpse (to 22.4 ± 6.0 %, the infected level) lowered healthy ants' aggression (p = 0.001). Csata et al. 2023. **RFT.** The earlier study: infected workers less aggressive to non-nestmates and foreign queens, with a shifted, more variable hydrocarbon profile and a wider recognition template. Csata et al. 2017. **RFT.** The infection is chronic and non-lethal (it "can infect the entire colony without killing it"; old workers are the most infected); no onset time is measured.
- **Contrary for the game's fungus:** *C. aethiops* infected with *Metarhizium* did **not** change its cuticular profile. Bos et al. 2012. **ABS.**
- Fast odour changes come from immune challenge, not a growing fungus in an adult ant: honey bees injected with LPS had a different hydrocarbon profile **4 h** later, drew more antennation and grooming, and no significant extra aggression (2 of 12 attacked against 0 of 12 sham); bees coated with their cuticular extract drew significantly more aggression (P = 0.0001), the paper's own conclusion: an immune-changed odour draws attacks. Richard, Aubert & Grozinger 2008. **RFT.** Termites (*Reticulitermes flavipes*) injected with *M. robertsii* blastospores carried more of four long branched alkanes at **15 h**; nestmates groomed more at 2 h and 12 h and turned to cannibalism by 15 h. Esparza-Mora et al. 2023. **RFT.**
- Brood: *Metarhizium*-infected *Lasius neglectus* pupae raise C33–C35 dienes; washing them cut unpacking by 72 %; unpacking came 2–10 days after exposure. Pull et al. 2018. **RFT.**
- Perceivers and sick adults: *M. rubra* workers attacked isolated sick nestmates in arena pairs on day 3 after infection, but inside the nest and at the entrance did not tell them apart, and gatekeepers never rejected them (Leclerc & Detrain 2016, **ABS**); infected *M. rubra* "lose attraction for social cues" and withdraw from the nest (Leclerc & Detrain 2017, **TTL**: its numbers not reached).

**In the game:** the **perceiver** side, "strangers smell like nestmates", is the best-supported of the three: *Rickia*-infected workers fight non-nestmates and foreign queens less, with a wider recognition template (Csata 2017). That is the `strangers` lever (`tolerance` + 0.3 at "strongly damp", `fungus-policy.md` §11.3). Fever's "strangers" kind sets it for one host; it is the kind with a basis. The n-C23 *Rickia* adds works on the **other** ant (it pacifies those that meet the host), which is the emission lever `calm` (B1), not `strangers` (review of #522, S3); Fever does not use it. No onset time is measured for either.

## 4. How fast: hours at the quickest, never seconds, never reversed

| Effect | System | Onset | Source |
|---|---|---|---|
| Hydrocarbon shift | honey bee, LPS | 4 h | Richard 2008, RFT |
| Hydrocarbon shift; grooming, then cannibalism | termite, *Metarhizium* injected | 2–15 h | Esparza-Mora 2023, RFT |
| Antennal response lower | mosquito, *Beauveria* | days 1–3 | George 2011, RFT |
| Plume flight, then feeding response, fall | mosquito, *Beauveria* | day 2, day 4 | George 2011, RFT |
| Outside the nest; more aggressive to strangers | *C. aethiops*, *Metarhizium* | day 3 | Bos 2012, ABS |
| Workers attack isolated sick ants | *M. rubra*, *Metarhizium* | day 3 | Leclerc 2016, ABS |
| Manipulation; smell genes dysregulated | *Camponotus*, *Ophiocordyceps* | 19–23 days | Will 2020, RFT |
| Less aggression to strangers | *Myrmica*, *Rickia* | chronic; onset not measured | Csata 2017, 2023, RFT |

- Csata et al. 2023 (RFT) state that "several fungi … may elicit changes in the CHC profiles of their hosts within a few hours after infection", citing work not in ants (e.g. on *Beauveria*; not read): hours at the quickest, as here.
- **No fungal sensory change is shown to be transient or reversible.** The one reversible manipulation found is a trematode's: lancet-fluke wood ants grip vegetation for hours and let go, daily, with brain tyramine and serotonin lower in the release phase (Li, Goater & Wasmuth 2026, **ABS**). *Ophiocordyceps* hosts' 09:30–12:45 wandering (Hughes 2011) is a rhythm in when a late behaviour shows, not a lost sense that comes back.

**In the game:** the game compresses a day to about 7–10 seconds (`STALK.delay`, [sporulate-here §1](sporulate-here.md#1-outgrowth-waits-for-death-and-takes-days)), so the quickest shown change (hours) is a second or two, and the *Metarhizium* changes in adult ants (day 3: Bos 2012, Leclerc 2016; brood 2–10 days: Pull 2018) are about 20–30 seconds. The policy's load-scaled levers are that slope already: a host's senses bend as its load grows. Fever's **few seconds at the strongest level the host's load allows, then back** is **design**: it concentrates, for one host and a moment, the change the biology shows over days and for good. The Codex must say both halves.

## What was not found

- An alarm-pheromone bioassay in any infected or immune-challenged ant or bee.
- A trail-pheromone following bioassay (Y-maze, trail) in a fungus-infected ant; the trail claims are observational (Hughes 2011) or gene expression.
- Electrophysiology on an infected ant; the only one is the mosquito (George 2011).
- Smell-gene expression early in an *Ophiocordyceps* infection; both transcriptomes sample at the biting stage.
- Any change in an adult ant's senses or odour from *Metarhizium* or *Beauveria* within hours; any hydrocarbon change in an adult ant from them at all (Bos 2012 found none).
- A perceiver-side recognition change other than *Rickia*'s.
- Anything on *Pandora formicae* and sensing.
- Any sensory change that a fungus switches on and off.

## The mechanic

**A fevered host.** The player picks one host of the fungus they play, outside or in, and a kind. For `FEVER.length` seconds (design, 6 s) that host's lever for the kind is set to its strongest level **within the fungus's reach**, scaled by its load as the policy's levers are (owner 2026-12-06, D5); every other lever stays the policy's. It applies even to a lever the player took off the policy's menu (the menu is what the policy may pull; Fever is the player's own hand, review of #522 N6), but never past the fungus's reach. Then it returns to the policy's level for its situation. The ant's own policy still picks its mode from what it now perceives, and its steering reads the same bent senses (`fungus-policy.md` §2).

**The kinds**, each one end of a lever that exists (`levers.ts`), so Fever adds no new field to the host:

| Kind | Lever, level at full reach (at one step of reach) | The host | Basis |
|---|---|---|---|
| strangers | `strangers`, strongly damp: tolerance + 0.3 (+ 0.15) | takes other colonies' ants for nestmates: fights fewer, meets more | *Rickia* on the perceiver (Csata 2017, 2023; §3) |
| lost | `food`, strongly damp: × 0.2 (× 0.6) | trails fade; it leaves the route and explores | *Ophiocordyceps*, *Beauveria* hosts forage worse and wander (Hughes 2011, Trinh 2021; §1) |
| trail | `food`, strongly boost: × 2.5 (× 1.5) | piles onto routes | **design** (§1) |
| hush | `alarm`, strongly damp: × 0.25 (× 0.6) | calm under alarm | **design**; contrary Bos 2012 (§2) |

**Held to reach.** A kind pushes only as far as the fungus's reach on its lever (`levers.hold`): with Recognition at "none", the strangers kind would do nothing and is refused (in play this cannot happen, since Fever needs Recognition 1; only assay A's forced casts meet it). The full-reach values above come only with Recognition 2 and Senses "the full range" (which needs Trails 1); when Fever is first bought the kinds run at one step, the bracketed values (review of #522, S7). Fever is a way to *spend* what the tree has opened on one host at a time, never a way round it.

**Cost.** Paid from the host: `FEVER.cost` (design, 0.1) of its load, so a fevered host carries less fungus after: it sheds fewer spores and its policy levers bend it less. A host needs at least `FEVER.load` (design, 0.2) to be fevered, so it stays infected after paying. One fever at a time, then `FEVER.cooldown` (design, 12 s), as Last walk takes one host at a time.

**Gate.** An upgrade, `fever` ("Fever: one host at a time"), in the mutation tree, needing Recognition at one step (`needs: [[{ id: "recognition", level: 1 }]]`: the tree's needs are all-of, with no "or", and Senses starts at one step, review of #522 S6). `food` and `alarm` have reach 1 from the start, so lost, trail and hush work at one step as soon as Fever is kept; strangers too, since its upgrade needs Recognition 1. In play no kind's reach is ever none once Fever is kept (Recognition 1 is its price; levels only rise), so `whyNotFever`'s reach check matters only for assay A's forced casts. Priced like any non-free level (D3).

**Cue and response, sense-table rows.** No new sense: each kind bends a sense in the table (trail pheromones; alarm; cuticular hydrocarbons) through its existing lever. No scripted read: the player picks the host, as for Last walk and Commit, and the host never learns who picked it.

**Off:** no fever is ever cast, so main bit for bit; the goldens stay as recorded. The cooldown is longer than a fever, so at most one host is fevered at a time: the game holds that one fever (host, kind, level, end) and the time of the last cast, no per-host arrays. **Saved** as Last walk saves its clock, so a load keeps one fever at a time (review of #522, S8); a game that never fevered saves as before.

**Cost to play (Jev).** No new lane and no new situation field: Fever moves a host into situations its colony's mode lane already asks about (a host with a damped alarm can read a weaker alarm than the one around it). A fever can make a host meet a situation not yet asked, which is a miss like any other and is cached. The fungus lane is asked as before; for the fevered lever its answer is laid over, not re-asked. **Cost: none per hour beyond today's lanes**; the note in the PR states that.

**Retires:** nothing. It adds no gap row.

**Target and assays.** The literature gives directions, not numbers to fit (§4: no fast or reversible change exists to match). So the assays check the rule and its worth, cue-free first (the Last walk's lesson, `campaign.md`):
- **(A) Worth, by kind, cue-free.** A lab arm of `scripts/lab/progression.mjs` (`--fever <kind|price|none>`) plays Fever by a fixed rule with no cue: every cooldown, fever the eligible host nearest the rival colony's hole (strangers, trail, lost, hush in turn as separate arms), in the tree as `progression.mjs`'s order buys it, so each kind runs at the reach a player has then (one step until Recognition 2 or Senses' full range); the cast needs no purchase (`force`), so this measures the verb, not its price. Arms: no Fever; each kind; and a **price-only control** (the load is paid and nothing bends), as `--nohold` was for Commit. Measures over seeds 1–10, chosen by the worst seed, confirmed on 11–20: time to the first host in a second colony, contacts and fights across colonies per minute, and P1 (time to a quarter, `progression.mjs`). A kind that beats the price-only control on no measure on any seed is a candidate to drop (D2).
- **(B) The rule.** Unit tests: a fever sets only the kind's lever field on only that host, scaled by its load, for `FEVER.length`, then the policy's level returns; it is held to reach (reach 0: no change and a refusal); the load is paid once; the cooldown refuses; off is bit-exact (goldens).

## Play

- **What the player sees.** A fevered host glows for its seconds (a ring in the kind's colour on the canvas), and the Learn drawer's *Fever* entry explains the four kinds, what each does to the host's senses, which is biology and which is design. The player can watch the ant act on its bent senses: a strangers-fevered forager walking into a rival's crowd without a fight, a lost one leaving the trail.
- **The new choice.** *Which* host, *when*, and *which sense*: a forager at the border with strangers to slip it into the rival's traffic (contact, so spread); a host on a busy trail with lost to send it off exploring toward a sleeping colony; hush on a host in a skirmish. Today the policy's levers act on every host in a situation alike, and how hard they act follows the load; Fever is the first lever the player aims at one ant.
- **Progression.** Fever comes after Recognition and only spends the reach the tree has opened, so it cannot skip a tier. Its price is the host's own load and a cooldown, so it is a small push, not a war won: one host for six seconds in a colony of hundreds. The measure (A) says whether it is too weak to notice (the Commit result) or too strong.
- **Counterplay.** Grooming still works on a fevered host; paying load makes it *easier* to groom clean. A strangers-fevered host still smells of its own colony to the ants it meets (Fever bends what it perceives, not what it emits), so the rival's ants may still bite it.
- **Cost per hour.** No new Jev lane; a cached game spends nothing.
- **What could make it worse.** (1) Too weak to see: one host for six seconds may change nothing measurable, as Commit's hold did not (PRD §104). Assay A says so before any cue or tuning. (2) A click-fest: the cooldown caps it at one fever per 12 s. (3) Invisible: the ring and the Codex entry. (4) A free lever skipping the tree: held to reach. (5) The design kinds read as biology: the Codex marks trail and hush as design and strangers' timescale as design.

## Decisions

Taken by the agent under the owner's standing instruction (2026-12-05: "use your judgement; file beads for questions I should review later"); each has an "Owner review" bead.

- **D1. The kinds: four, from existing levers** (strangers, lost, trail, hush), not the bead's three: "lost" is added because it is the direction the biology shows for trails, "trail" kept as design because the bead asked for it. Assay A may drop any that does not beat the price-only control. For: one lever each, nothing new to sense or ask. Against: four buttons where three were asked.
- **D2. The timescale is design.** No paper shows a sensory change in seconds or one that reverses (§4). Kept because a verb that lasts days is not a verb. The Codex says so.
- **D3. Gate and price.** A priced (not free-pool) upgrade needing Recognition at one step (the review's option (a); "or" needs would change the tree's schema). Unlike option (b), no kind opens before Recognition 1, though lost, trail and hush need no reach upgrade of their own. For: it spends reach the tree opened. Against: a price on a verb that may prove weak (the Commit result).
- **D4. Paid from the host's load** (0.1; a host needs 0.2), not from the fungus's mass. For: the bead's "paid from host mass"; a cost the player sees on that ant. Against: a high-load host barely notices 0.1.
- **D5. Full strength, whatever the load.** For: that is what makes it a verb. Against: a barely infected host bent as hard as a dying one has no basis. **Owner (2026-12-06): scaled by load**, as the policy's levers are, after measuring typical loads (a one-off probe, not committed: seeds 1-10, 600 s, `--evolve --hyphae`, every infected host every 10 s: median 0.45 in the first 2 min, about 0.7 after; 97-99 % above the 0.2 floor after 2 min). A fever scales by the load left after the host pays 0.1, so a typical fever after 2 min is about 60 % of full at the cast (middle half 50-65 %) and still visible. Built in `ja-xolq.3.9`; assay A ran at full strength.

## Open questions

- Whether any kind beats the price-only control. Assay A (cast nearest the rival's hole) and assay B (aimed at a host with a rival ant within 6 cells, seeds 1-20, PRD §106) found none reliably sooner to the rival colony: lost and trail rescue the one seed where the colonies barely meet and are as often later elsewhere; strangers and hush leave the time unchanged on every seed. Which to drop is the owner's (`ja-xolq.3.13`).
- `FEVER.length`, `cost`, `load` and `cooldown` are design guesses until A.
- Whether the queen can be fevered (a queen's levers differ, `hosts: "queen"`; the first build allows workers only).
- The owner's review of D1–D5.

## Sources

- Trinh T, Ouellette R, de Bekker C (2021). Getting lost: the fungal hijacking of ant foraging behaviour in space and time. *Anim Behav* 181:165–184. https://doi.org/10.1016/j.anbehav.2021.09.003 (ABS)
- de Bekker C et al. (2015). Gene expression during zombie ant biting behavior reflects the complexity underlying fungal parasitic behavioral manipulation. *BMC Genomics* 16:620. https://doi.org/10.1186/s12864-015-1812-x · https://europepmc.org/article/PMC/PMC4545319 (RFT)
- Will I, Das B, Trinh T et al. (2020). Genetic underpinnings of host manipulation by *Ophiocordyceps* as revealed by comparative transcriptomics. *G3* 10:2275–2296. https://doi.org/10.1534/g3.120.401290 · https://europepmc.org/article/PMC/PMC7341126 (RFT)
- Will I, Attardo GM, de Bekker C (2023). Multiomic interpretation of fungus-infected ant metabolomes during manipulated summit disease. *Sci Rep* 13:14363. https://doi.org/10.1038/s41598-023-40065-0 · https://europepmc.org/article/PMC/PMC10474057 (RFT)
- Hughes DP et al. (2011). Behavioral mechanisms and morphological symptoms of zombie ants dying from fungal infection. *BMC Ecol* 11:13. https://doi.org/10.1186/1472-6785-11-13 · https://europepmc.org/article/PMC/PMC3118224 (RFT)
- George J, Blanford S, Domingue MJ, Thomas MB, Read AF, Baker TC (2011). Reduction in host-finding behaviour in fungus-infected mosquitoes is correlated with reduction in olfactory receptor neuron responsiveness. *Malar J* 10:219. https://doi.org/10.1186/1475-2875-10-219 · https://europepmc.org/article/PMC/PMC3162589 (RFT)
- Pereira H, Willeput R, Detrain C (2021). A fungus infected environment does not alter the behaviour of foraging ants. *Sci Rep* 11:23573. https://doi.org/10.1038/s41598-021-02817-8 · https://europepmc.org/article/PMC/PMC8651729 (RFT)
- Bos N, Lefèvre T, Jensen AB, d'Ettorre P (2012). Sick ants become unsociable. *J Evol Biol* 25:342–351. https://doi.org/10.1111/j.1420-9101.2011.02425.x (ABS)
- Metzler S, Kirchner J, Grasse AV, Cremer S (2023). Trade-offs between immunity and competitive ability in fighting ant males. *BMC Ecol Evol* 23:37. https://doi.org/10.1186/s12862-023-02137-7 · https://europepmc.org/article/PMC/PMC10405452 (ABS; open access, not read in full)
- Aubert A, Richard FJ (2008). Social management of LPS-induced inflammation in *Formica polyctena* ants. *Brain Behav Immun* 22:833–837. https://doi.org/10.1016/j.bbi.2008.01.010 (ABS)
- Richard FJ, Aubert A, Grozinger CM (2008). Modulation of social interactions by immune stimulation in honey bee, *Apis mellifera*, workers. *BMC Biol* 6:50. https://doi.org/10.1186/1741-7007-6-50 · https://europepmc.org/article/PMC/PMC2596086 (RFT)
- Csata E et al. (2017). Lock-picks: fungal infection facilitates the intrusion of strangers into ant colonies. *Sci Rep* 7:46323. https://doi.org/10.1038/srep46323 · https://europepmc.org/article/PMC/PMC5389342 (RFT)
- Csata E, Casacci LP, Ruther J, Bernadou A, Heinze J, Markó B (2023). Non-lethal fungal infection could reduce aggression towards strangers in ants. *Commun Biol* 6:183. https://doi.org/10.1038/s42003-023-04541-7 · https://europepmc.org/article/PMC/PMC9935638 (RFT)
- Esparza-Mora MA et al. (2023). Defensive behavior is linked to altered surface chemistry following infection in a termite society. *Sci Rep* 13:20606. https://doi.org/10.1038/s41598-023-42947-9 · https://europepmc.org/article/PMC/PMC10667546 (RFT)
- Pull CD et al. (2018). Destructive disinfection of infected brood prevents systemic disease spread in ant colonies. *eLife* 7:e32073. https://doi.org/10.7554/eLife.32073 · https://europepmc.org/article/PMC/PMC5760203 (RFT)
- Leclerc JB, Detrain C (2016). Ants detect but do not discriminate diseased workers within their nest. *Sci Nat* 103:70. https://doi.org/10.1007/s00114-016-1394-8 (ABS)
- Leclerc JB, Detrain C (2017). Loss of attraction for social cues leads to fungal-infected *Myrmica rubra* ants withdrawing from the nest. *Anim Behav* 129:133–141. https://doi.org/10.1016/j.anbehav.2017.05.002 (TTL)
- Mallon EB, Brockmann A, Schmid-Hempel P (2003). Immune response inhibits associative learning in insects. *Proc R Soc B* 270:2471–2473. https://doi.org/10.1098/rspb.2003.2456 (ABS; not used above)
- Li CH, Goater C, Wasmuth J (2026). Ant brain metabolomics reveals contrasting purine and amine dynamics in a reversible trematode-induced host manipulation. *R Soc Open Sci* 13:261298. https://doi.org/10.1098/rsos.261298 (ABS; a trematode)
