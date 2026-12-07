# A colony turns on its queen or brood by how they smell

*Research note for bead `ja-gb3t` (the plan; PRD §97). Written 2026-11-30, against code at `8e1891a9`. Full text read: Inoue 2015, Eliyahu 2011, Zeng 2025, Abril 2018, Pull 2018, Dawson 2025, Csata 2017, Moore & Liebig 2024. Abstract only: Keller & Ross 1998 (no open copy), Endler 2004, Holman 2010, Smith 2008, Abril & Gomez 2020, Casillas-Perez 2022. Not fetched: Keller et al. 1989, Vargo & Passera. Europe PMC answered 500/503 for stretches, and some PMC pages were captcha-walled. Numbers from an abstract or a citing paper are marked **unverified**.*

The fungus's `crown` lever kills the queen, and the brood a host touches, by a chance a second (`CROWN_RATE` 0.05 × the host's load; PRD §37, §39). It has no basis: no note or paper says a fungus kills a queen. The owner (2026-11-30) asked for the same effect to come through **Queen's odour**. Question: *when do workers kill their own queen or brood because of how they smell, and what would a fungus have to change for that to happen?*

## 1. Workers do kill a queen on a cuticle cue, and it is a mismatch test

- **Fire ant, *Solenopsis invicta*.** In polygyne colonies workers execute reproductive queens that lack the *b* allele of Gp-9 (BB), and tolerate Bb queens. Aggression "escalates as these queens approach two weeks of adult age"; "ultimately, all sexually mature BB queens in polygyne colonies are executed or leave the nest" (Eliyahu et al. 2011, quoting Keller & Ross 1999; counts **unverified**). The cue is "a transferable queen signal on the cuticle" (Keller & Ross 1998, via Eliyahu; **the paper was not read**). Queen cuticular hydrocarbons and venom alkaloids differ by genotype and fertility (Eliyahu 2011, measured; the authors "speculate" what each signals).
- **Argentine ant, *Linepithema humile*.** "Up to 90 % of queens are usually killed by the workers" at the start of the season (Inoue et al. 2015, citing Keller et al. 1989; **unverified**, the primary not fetched). Inoue measured worker relatedness rising May to September: it infers execution and does not observe it or the cue. Queens that survived the window had more of three dimethyl alkanes (5,11-diMeC29, -C31, -C33; p < 0.05; Abril et al. 2018), but survivors were identified by sampling date, so this is **correlational**.
- **Odour manipulation flips the verdict.** BB fire-ant workers given 10 minutes of contact with polygyne workers accepted introduced Bb queens in 79 % of units, 90 % after 2 hours; a cuticle extract of polygyne workers on glass beads gave 26 %, solvent-rinsed beads 0 % (Zeng, Ross & Sasaki 2025). That is a change in how workers treat a *new* queen, and the workers' odour changed, not hers.
- **Contrary.** Execution is "relatively rare in ants" (Abril 2018). Keller et al. 2001 found workers no less related to executed queens than to survivors (as cited in Inoue), which argues against a simple kin-mismatch cue in the Argentine ant. Queenless colonies accept a replacement after a few days (Eliyahu 2011), so a threshold moves with context.

**In the game:** the cue is a *mismatch between the queen's odour and the nest's reference odour*, read by the ants at her side as the stranger scent they already perceive (`strangers` perception, sense-table row "nestmate or stranger by odour"). Today the queen has **no odour** (`Queen` in `colony.ts` holds load, strain, resist, show, signal, energy), and the nest's reference odour (`nestVec`, `recognition.ts`) already drifts toward the mean odour of the ants in the colony's royal chambers. Both facts are the hook: a queen whose odour is moved from `nestVec`, or a `nestVec` moved from her, is a stranger to her own nurses. **Design:** no paper shows a fungus doing either.

## 2. A few workers do it, quickly, by biting; no time to death was measured

- "Queen execution often involves just a few or even a single hostile worker", which "bit, pull and sting" (Zeng 2025, informal observation; **no count or time**). Their assay scores a queen as converted if unharmed at 48 hours.
- No paper opened reports a kill time in seconds or minutes. Observations of the Argentine-ant killing itself (grabbing, balling) were not found.

**In the game:** the response is local and per ant: a nurse or guard whose perceived stranger cue at the queen is past a threshold bites her; her harm builds from the bites and she dies after a number of them, over game minutes, not at once. The scale of that time is **design** and an assay sets it (§ "Assays"). Today a stranger count at her side kills her by a chance a second (`QUEEN_FIGHT`, `ENEMY`; `nestWork.ts` `nestLife`), a raid's rule, which the new rule sits beside.

## 3. Brood is culled on the brood's own odour, and that protects the colony

- *Lasius neglectus* workers open an infected pupa's cocoon, bite it and spray it with formic acid, 2 to 10 days after exposure; hazard ratio of unpacking against sham 18, 53 and 111 for low, medium and high dose (Pull et al. 2018). A pair of ants unpacked about 50 % of pupae within 4 hours (pilot); groups of three cut sporulation by 65 % at one day and 95 % at five; unpacked pupae were mostly dead a day later.
- The cue is the pupa's own hydrocarbons: pentane washing cut unpacking by 72 %; 85 % of unpacked pupae were infected against 25 % of the others; four hydrocarbons (C33:2, C33:1, C35:2 and a C35 peak) were higher; injecting fungal β-glucan raised C33:2 and C33:1 within two days (Pull 2018).
- The signal is **sent by the pupa and only by worker pupae**: infected worker pupae raise C33:2 and C33:1 only when workers are present; **queen pupae did not** (no change, p = 0.434; unpacking p = 0.115), with 35 % higher baseline immune expression and a nearly threefold fall in load (Dawson et al. 2025). A signal extract on healthy queen pupae raised unpacking (p = 0.0145, borderline). An infected, signalling queen has not been shown.
- Other odour culls: queen hydrocarbons put on worker-laid eggs cut their destruction (*Camponotus floridanus*, Endler 2004, abstract); workers destroy worker-laid eggs after learning plus an innate queen-pheromone response, scored at 24 h (Moore & Liebig 2024).

**In the game:** this is the colony's **social immunity**, not a weapon of the fungus: the culled brood is infected and the cull protects the nest. A brood item that carries a load would give off a cue that rises with the load; a nurse that meets it past a threshold destroys it. This is the sensed form of `ja-e668.5` (Pull 2018, built for *L. neglectus* only; today's brood carries no fungus). It is **counterplay**, and the fungus's stealth and evasion are what reduce it. A player who wants brood harmed gets it as a consequence (infected brood is destroyed), not a lever. Whether to build this for every species is an open question (§ Open).

## 4. An infection can also make nestmates *less* hostile, and the queen's signal falls under immune challenge

- *Myrmica scabrinodis* infected with *Rickia wasmannii*: workers' hydrocarbons changed, and infected workers were **less** aggressive to non-nestmates and to unrelated queens (Csata et al. 2017; 111 pairings, 3 minutes each).
- *Lasius niger*: production of the queen pheromone 3-methylhentriacontane, which lowers worker aggression toward objects bearing it, "is selectively reduced following an immune challenge" (Holman et al. 2010; **abstract only, unverified**). No paper reports workers then attacking her.

**In the game:** a falling queen signal is the existing `queenSignal` lever (damped: nurses rear new queens). It does not kill her. Tolerance-raising by infection is a different mechanic (the lock-pick strain family) and stays out of this one.

## What was not found

- A fungus (Metarhizium, Beauveria, Ophiocordyceps, Rickia) changing a *queen's* odour so her own workers kill her. Searched Europe PMC for queen, infection, fungus, workers kill and odour: none. The nearest hits are §3 (queen pupae do not signal), §4 and Holman's abstract.
- An infected adult queen being unpacked, isolated or culled, or rescued; the number of workers around a queen (retinue) in an ant, or how it changes with her odour.
- A kill time for a queen in seconds or minutes; the Keller & Ross 1998 transfer experiment and Keller et al. 1989 in text.

## The mechanic

**Replace `crown` with an odour route.** Keep `crown` and its upgrade until the new route plays at least as well (§ Assays).

1. **The queen gets an odour** (`Queen.odour`, the same axes as an ant's), at the nest's odour as she is, and it moves toward a fungal share with her load. She is read as a stranger by an ant at her side when her odour is outside that ant's tolerance of `nestVec`, the same test an ant applies to a nestmate (`recognition.ts`, `p.tolerance`). No new situation field: the cue is the existing stranger scent. **Off:** `Queen.odour` equals `nestVec` always, as today.
2. **A lever for it, under Queen's odour.** A new emission lever in a queen, `queenOdour` (design), how far her odour is moved from the nest's: as is, or a step, or the full range. It is an **upgrade of its own, after Queen's odour** (owner, 2026-11-30: it comes after the other scent laying; one reach array per upgrade could not hold it off as a third level): kept only once Queen's odour is at its full range, which needs Recognition and Trails at theirs, and **only in a species with a queen-turnover story** (owner, 2026-12-07; the invasive garden ant, by analogy with the Argentine ant: design). So `queenSignal` and `queenScent` stay and this is the third. **Off** at "as is".
3. **The nest template also moves.** With the Odour shift upgrade kept and hosts in the royal chamber, `nestVec` drifts toward their shifted odour, and a queen who did not move becomes the mismatch. Nothing to add: the drift exists (`recognition.ts`), the test is whether it is enough (an assay).
4. **The response.** A nurse or guard at the queen whose stranger cue is over the threshold bites her (a rate per second; `QUEEN_BITE` design), harm accumulates in a new `Queen.harm`, and she dies at 1. The few-workers and hours-not-seconds findings set the scale: bites by a handful, death over game minutes. A bite is a contact response through the mode policy where possible (`fight` against a stranger); a local rule stands in for Jev.
5. **Brood** (`ja-e668.5`): a load on a brood item, a cue that follows it, destruction by nurses past a threshold. Its own beads (§ Beads); it ships for *L. neglectus* first.
6. **Retire `crown`** (the lever, the `regicide` state, the Queen and brood upgrade, the "† n" brood counter and its Codex words) in one change once the assays pass, with a save migration and a re-shipped precache.

**Cost.** No new situation field. The fungus lane's legend gains one lever (`queenOdour`) and loses `crown`: about the same tokens a question, so the lane stays near 1,054 tokens and $0.038/h (to be measured; the PR says the new figure). Questions in the mode lane read the stranger scent as now, so its cost is unchanged; its *answers* move for a stranger at the queen.

## Play

- **See:** a knot of nurses at the queen and her "no queen" badge, the queen's odour on the ant card as "smells unlike the nest" for a host in the royal chamber, a Codex entry on how a colony judges its queen by smell (and says plainly that no study shows a fungus doing it). The existing "no queen" badge and the lens's queen row carry the rest.
- **Choose:** the lever `queenOdour` on the menu (the player's permission, as the lethal levers were), and the Queen's odour upgrade as the key to it. A player who wants an orphaned colony to merge (the unity aim) now has a route that must reach the royal chamber and the queen, and that the colony can stop.
- **Progression:** late, behind Recognition and Trails at their full range as the Queen's odour upgrade is; one level beyond today's. Not a first-hour tool.
- **Counterplay:** grooming of the queen (up to 8, `ja-lo8.12`), her resistance, the colony's own brood immunity (§3), and the biology's own limit that queens signal sickness less and clear infection better than workers (Dawson 2025).
- **Cost:** none while answers are cached; the lane figure above is measured in the change that adds the lever.
- **Risks:** an invisible death (a queen who dies for no visible cause: the knot of nurses and the ant card must say why); a runaway (a few shifted hosts orphan every colony in minutes, as `crown` first did, PRD §37 and §39: the bite rate and the threshold are set by the assay, not by feel); a dead lever (no host reaches the royal chamber: the royal-chamber drift in step 3 is measured first); a game worse for the species whose queens are tended less (the lever is `nest: true`, side view only, as today).

## Assays

`experiment.ts` measures, before any behaviour changes (baselines on seeds 1–10): the colony's queen lifetime and the share of games in which a colony is orphaned (today: starvation and raids only, no fungus), the royal-chamber drift (`nestVec` against the ants in the chamber, with Odour shift kept), and how many ants stand at the queen. Targets: **design**, none from the literature (no kill time exists): a colony shifted by one host is not orphaned within the game's first ten minutes; with the full lever and the full upgrade, a median orphaning within 10 to 40 game minutes; the worst seed chosen, confirmed on seeds 11–20. The few-workers-at-a-queen finding is checked as "orphaning needs three or fewer biting nurses."

## Open questions (the owner's)

- **Brood:** whether infected-brood culling (§3) should exist in every species, or only *L. neglectus* until a measured one is found. The biology measures one species.
- **Queen odour in the player's hands, or only through hosts?** The note recommends the lever (the owner's words, 2026-11-30); the alternative is step 3 alone.
- **A species table for the threshold:** fire ants kill on genotype mismatch, Argentine ants by year; most single-queen species never kill a queen. Whether the lever is limited to species that have a polygyne or turnover story.
- **Gating:** whether `queenOdour` should start on the menu (it is not lethal by label any more, PRD §96). Not made here.

## Sources

- Inoue MN, Ito F, Goka K (2015). Queen execution increases relatedness among workers of the invasive Argentine ant, *Linepithema humile*. *Ecol Evol* 5:4098. [PMC4588641](https://pmc.ncbi.nlm.nih.gov/articles/PMC4588641/)
- Abril S, Diaz M, Lenoir A, Paris CI, Boulay R, Gomez C (2018). Cuticular hydrocarbons correlate with queen reproductive status in native and invasive Argentine ants. *PLoS ONE* 13:e0193115. [PMC5823440](https://pmc.ncbi.nlm.nih.gov/articles/PMC5823440/)
- Abril S, Gomez C (2020). Reproductive inhibition among nestmate queens in the invasive Argentine ant. *Sci Rep* 10:20484. [PMC7687882](https://pmc.ncbi.nlm.nih.gov/articles/PMC7687882/) (abstract only)
- Keller L, Passera L, Suzzoni JP (1989). Queen execution in the Argentine ant, *Iridomyrmex humilis*. *Physiol Entomol* 14:157. [doi:10.1111/j.1365-3032.1989.tb00947.x](https://doi.org/10.1111/j.1365-3032.1989.tb00947.x) (**not fetched**)
- Keller L, Ross KG (1998). Selfish genes: a green beard in the red fire ant. *Nature* 394:573. [doi:10.1038/29064](https://doi.org/10.1038/29064) (**not read**)
- Eliyahu D, Ross KG, Haight KL, Keller L, Liebig J (2011). Venom alkaloid and cuticular hydrocarbon profiles are associated with social organization, queen fertility status, and queen genotype in the fire ant *Solenopsis invicta*. *J Chem Ecol* 37:1242. [PMC3800153](https://pmc.ncbi.nlm.nih.gov/articles/PMC3800153/)
- Zeng H, Ross KG, Sasaki T (2025). Conversion of social organization in fire ants induced by few colony members: unmasking indirect genetic effects. *PNAS*. [PMC12088393](https://pmc.ncbi.nlm.nih.gov/articles/PMC12088393/) (PMID 40327699; the DOI lookup failed)
- Pull CD, Ugelvig LV, Wiesenhofer F, et al. (2018). Destructive disinfection of infected brood prevents systemic disease spread in ant colonies. *eLife* 7:e32073. [PMC5760203](https://pmc.ncbi.nlm.nih.gov/articles/PMC5760203/)
- Dawson EH, Hoenigsberger M, Kampleitner N, et al. (2025). Altruistic disease signalling in ant colonies. *Nat Commun*. [PMC12672639](https://pmc.ncbi.nlm.nih.gov/articles/PMC12672639/), [doi:10.1038/s41467-025-66175-z](https://doi.org/10.1038/s41467-025-66175-z)
- Csata E, Timus N, Witek M, et al. (2017). Lock-picks: fungal infection facilitates the intrusion of strangers into ant colonies. *Sci Rep* 7:46323. [PMC5389342](https://pmc.ncbi.nlm.nih.gov/articles/PMC5389342/)
- Holman L, Jorgensen CG, Nielsen J, d'Ettorre P (2010). Identification of an ant queen pheromone regulating worker sterility. *Proc R Soc B* 277:3793. [doi:10.1098/rspb.2010.0984](https://doi.org/10.1098/rspb.2010.0984) (abstract only)
- Endler A, Liebig J, Schmitt T, et al. (2004). Surface hydrocarbons of queen eggs regulate worker reproduction in a social insect. *PNAS* 101:2945. [PMC365725](https://pmc.ncbi.nlm.nih.gov/articles/PMC365725/) (abstract only)
- Moore D, Liebig J (2024). Innate and learned components of egg recognition in the ant *Camponotus floridanus*. *R Soc Open Sci*. [PMC11295788](https://pmc.ncbi.nlm.nih.gov/articles/PMC11295788/)
