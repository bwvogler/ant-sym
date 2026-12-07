# Finding the way out of the nest: floor marks, a few remembered goals, and loads handed on

*Research note for bead `ja-ksqx.6.22` (under `ja-ksqx.6.21`, PRD §103). Written 2026-12-07 against code at `46157965`. Heyman et al. 2017 and 2019, Pielström & Roces 2013 and Tschinkel et al. 2015 were read in full text. The fire-ant papers, Wystrach et al. 2013 and Freas & Spetch 2024 were read as abstracts only, and their numbers are **unverified**.*

**What the game does today.** A soil carrier leaving the nest through a tree of tunnels can stall on a wall for minutes. In the lab's thin-tunnel arms, up to 0.06–0.33 of soil loads on the worst seed are held over 120 s (PRD §103). Two fixes have been tried and not kept:
- a release when home scent rises;
- a release when the carrier climbs higher than its best (PRD §103).

The bead proposed a third fix: an ant stores places on its way in, and a lost carrier walks back through them. **The question this note answers:** how does a real ant inside a dark nest find its way out, and does a soil carrier retrace the way it came?

## Ants in the dark nest steer by floor marks at junctions and a memory of a few goals, not by replaying a route

*Camponotus fellah* (lab nests, 60–110 workers):
- **Floor sections keep their residents.** Workers that spend at least 75 % of their time inside (N = 228) spend 71 % of it in one chamber. Heyman et al. moved the floor papers into a new nest, rotated about 90°. Ants went back to their old floor segment, not to their old chamber's position (P < 4 × 10⁻⁶). Rinsing the floors in hexane removed the effect. Chambers carry hydrocarbon signatures:
  - a "light" one (Dufour's gland) at the entrance and the foragers' areas;
  - a "heavy" one (cuticular) in the queen's and brood chambers;
  - ants respond to at least three: the queen chamber, the entrance and the refuse.
  - The authors' Introduction calls spatial memory "unlikely" in the nest's "complex architecture", but their Discussion says the marks are "complemented by other subterranean navigational tools such as spatial memory" (the next finding shows it in use). Source: Heyman et al. 2017.
- **Two stages: memory picks the approach, marks pick the corridor.** Ants carried brood into a dark nest through one junction with four corridors (three chambers, one dead end):
  - Errors were below 0.9 % (N = 794).
  - Rotating the arena, or its floor, changed nothing: no external trail and no magnetic cue.
  - The corridor an ant first approached was set by memory of where the chambers lie (idiothetic). In 52 % of return trips it was the one the ant had left by (chance 25 %, N = 763). The other trips almost never approached the dead end, so ants hold several goals, not one vector.
  - Whether it then entered was set by surface marks (p < 10⁻²⁰): unmarked corridors were entered about 5 % of the time. Volatile cues had no effect.
  - After the cues were dissociated, errors were 8 %. They fell within about an hour through each ant's own learning.
  - **Gravity sets up and down:** brood went to the lower chamber. Flipping the shaft cut success from about 84 % to 64 % and slowed trips from 13.5 s to 20.9 s, but gravity did not override the marks.
  - The authors reject route replay: trajectories "of different trips by the same individual" are not "almost identical".
  - Source: Heyman, Vilk & Feinerman 2019 (one junction only; multi-junction trees were not tested).
- On the surface, ants that lose their way walk back the way they came, which implies a memory of the current trip (Wystrach et al. 2013, **unverified**, abstract). Foragers also home along the separate legs of their inbound route by stored vectors (*Veromessor pergandei*, Freas & Spetch 2024). Both use a sky compass, which a nest does not have.

**In the game:** "walk back through places stored on the way in" has no support underground, so it is not built (`ja-ksqx.6.22`). The game already has the marks half of the scheme: floor marks ("road signs", sense table, nest-and-home §1) that an ant lays from the last chamber it was in, read at junctions by returners with weight `SIGN_WEIGHT` 4. **But a soil carrier reads the wrong marks.** In a tunnel it homes through `walkTunnel` (RETURN), which follows the marks of `destMark`, and for an ant carrying no food that is the royal chamber's. The marks it follows lead down to the queen; the way out has no mark of its own (the game lays none at the entrance). Measured as `soilSigns` (below): taking those marks away changed nothing over 40 seeds, so it was not kept. The entrance's own signature (Heyman 2017's "light" fraction) would be the sensed way out: a new floor mark laid by ants coming in from the surface, fading with time since the hole, as chamber marks fade with time since the chamber. That is a new mark channel and a mechanic: it waits for the bug's measurement.

## Soil carriers hand loads on rather than make the whole trip

- **Leaf-cutter ants pass soil along.** In *Atta vollenweideri* (lab, 2 m tube), up to 12 workers handled one pellet:
  - excavators carried it a median 9.5 cm (N = 133) and dropped it in clusters;
  - short-distance carriers took it 9.0 cm (N = 281);
  - last carriers took it 168 cm to the dump (N = 133);
  - the share of last carriers rose from 18 % to 45 % in the first 5 h.
  - The authors suggest that handing loads on helps orientation where the way "may involve several tunnel forks". Source: Pielström & Roces 2013.
- **Harvester ants drop sand and pick it up again.** In *Pogonomyrmex badius* (field, coloured-sand layers to 2 m):
  - pellets reaching the surface held sand from several layers, so sand is "dropped and picked up more than once";
  - 2.5 % of the excavated sand stayed underground, about 75 % of it in the top 30 cm;
  - excavators "are not faced with the problem of finding their way back to the work site".
  - Source: Tschinkel, Rink & Kwapich 2015.
- Fire-ant tunnels are about one body wide; antennae touch the walls about every 82 ms; carriers reverse out of clogs (Gravish et al. 2013; Aguilar et al. 2018; **unverified**). None of these measures orientation.

**In the game:** the game's backfill already puts a pellet into an unused dead end (`backfill`, `staleStep`: Pielström & Roces). A carrier that is lost could do the same where it stands: put its load into the dead end it is in and go back unloaded. A later digger takes that soil out again, which hands the load on. That is a candidate if the sign fix is not enough. It also refills dead ends, which the nest lacks. The trigger, "lost" (no gain on its own way home), is **design**: no paper ties dropping to being lost.

## What was not found

- No soil carrier reported lost underground, and no measured underground trip time in a natural nest.
- No ant shown retracing its inbound route underground.
- No count of places stored in a nest with many branches, and no test of recovery after displacement underground.
- No paper on how an ant knows its depth (see sensed-digging §3); gravity's direction, yes (Heyman 2019).

## The mechanic

Cheapest first; each behind a setting whose "off" is today's game bit for bit.
1. **Tried, not kept: soil carriers stop reading the royal chamber's marks** (`soilSigns` 0). Home scent alone led soil and corpse carriers in tunnels. Over 40 seeds (nest lab, 200 workers, 30 minutes) the share of soil loads over 120 s did not move beyond the noise: mean 0.030 against 0.029 with default digging, 0.046 against 0.049 with the tip rule, 0.040 against 0.042 with all three gate changes (PRD §103). The code is commit 2228f0b6 on PR #530's branch.
2. **The entrance's floor mark.** Ants coming in from the surface lay an "entrance" mark fading with time since the hole; soil and corpse carriers read it as returners read their chamber's marks. It uses the existing floor-marks row (Heyman 2017: the entrance has its own signature). It adds a mark channel, so it needs memory and a speed check. Steering only: no Jev cost.
3. **A lost carrier backfills where it stands.** Past `NO_GAIN`, it puts its pellet into the dead end it is in (Pielström & Roces 2013; Tschinkel et al. 2015, with a **design** trigger). It also refills dead ends. Steering only.

Not built: retracing stored places (no support underground).

## Play

- **See:** soil streams out of the hole steadily instead of in bursts, with fewer ants circling deep tunnels holding a pellet. With item 3, dead ends fill back in, so the nest looks kept rather than overgrown. The Learn drawer can say: "ants follow smells on the floor to find their way; the entrance smells different from the queen's room".
- **Choose:** a colony's wayfinding is its nature, not the player's lever. It does make the fungus's existing marks levers matter more (`gainMarks`, `swapMarks` muddle road signs): with the entrance mark (item 2), a muddled host could carry soil the wrong way.
- **Progression and counterplay:** unchanged. No new lever.
- **Cost:** steering only; no situation field; $0/h in every lane. A cached game spends nothing.
- **Worse to play:** fewer stalls could let a colony dig a thinner net with no penalty, which is the goal (the owner: "a nest that is maintained, not wide open spaces"). We would notice a runaway if `tunnelCells` or `deadEnds` grew without bound on long runs (nest lab, 60 min).

## Open questions

- How much the carrier tail matters: the default game itself has seeds where 0.1–0.2 of soil loads are held over 120 s (PRD §103, 40 seeds), so a target on the worst of a few seeds cannot be met by any of these. A target on the mean and the share of seeds over 0.05 is proposed.
- The entrance mark: whether a sixth mark channel costs too much memory on the endless map (to measure).
- Whether a lost carrier should backfill, or hand its pellet on as a loose pellet on the floor (the game has no loose pellets underground).

## Sources

- Heyman Y, Shental N, Brandis A, Hefetz A, Feinerman O (2017). Ants regulate colony spatial organization using multiple chemical road-signs. *Nat. Commun.* 8:15414. [doi:10.1038/ncomms15414](https://doi.org/10.1038/ncomms15414), [PMC5461491](https://pmc.ncbi.nlm.nih.gov/articles/PMC5461491/)
- Heyman Y, Vilk Y, Feinerman O (2019). Ants use multiple spatial memories and chemical pointers to navigate their nest. *iScience* 14:211–223. [doi:10.1016/j.isci.2019.04.003](https://doi.org/10.1016/j.isci.2019.04.003), [PMC6476803](https://pmc.ncbi.nlm.nih.gov/articles/PMC6476803/)
- Pielström S, Roces F (2013). Sequential soil transport and its influence on the spatial organisation of collective digging in leaf-cutting ants. *PLoS ONE* 8:e57040. [doi:10.1371/journal.pone.0057040](https://doi.org/10.1371/journal.pone.0057040), [PMC3574050](https://pmc.ncbi.nlm.nih.gov/articles/PMC3574050/)
- Tschinkel WR, Rink WJ, Kwapich CL (2015). Sequential subterranean transport of excavated sand and foraged seeds in nests of the harvester ant, *Pogonomyrmex badius*. *PLoS ONE* 10:e0139922. [doi:10.1371/journal.pone.0139922](https://doi.org/10.1371/journal.pone.0139922), [PMC4624972](https://pmc.ncbi.nlm.nih.gov/articles/PMC4624972/)
- Gravish N, Monaenkova D, Goodisman MAD, Goldman DI (2013). Climbing, falling, and jamming during ant locomotion in confined environments. *PNAS* 110:9746. [doi:10.1073/pnas.1302428110](https://doi.org/10.1073/pnas.1302428110) (unverified)
- Aguilar J, Monaenkova D, et al. (2018). Collective clog control: optimizing traffic flow in confined biological and robophysical excavation. *Science* 361:672. [doi:10.1126/science.aan3891](https://doi.org/10.1126/science.aan3891) (abstract; unverified)
- Freas CA, Spetch ML (2024). Route retracing: way pointing and multiple vector memories in trail-following ants. *J. Exp. Biol.* 227:jeb246695. [doi:10.1242/jeb.246695](https://doi.org/10.1242/jeb.246695)
- Wystrach A, Schwarz S, Baniel A, Cheng K (2013). Backtracking behaviour in lost ants: an additional strategy in their navigational toolkit. *Proc. R. Soc. B* 280:20131677. [doi:10.1098/rspb.2013.1677](https://doi.org/10.1098/rspb.2013.1677) (abstract; unverified)
