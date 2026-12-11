// Offline: how the fungus game paces (ja-lo8.12, PRD §50.12). The app's setup (one world, 600 + 600 ants, regrowth,
// gameRng(seed)), the landing by colony 0's hole, and the fungus policy from the page's shipped answers under a preset aim
// (web/public/precache/fungus-<aim>.json; a situation not shipped plays the strain's default, as on the page while Jev
// is asked). With --evolve the game's fungus starts weak and chooses upgrades as a player might: the first in the
// order it has the mutations for, as soon as it has them. Reports when each chapter is reached (first host, a quarter of the colony, the
// queen), each purchase, and the colony's infected share and resistance every minute. Seeds run in parallel.
//
// It plays one world as the page does (ui/useColony.ts buildGame: generateOneWorld, no auto-founding); the earlier PRD
// sections (§50.12–14) measured on the side world, which is gone. --hyphae grows the mycelium as
// hyphae (docs/hyphal-growth.md, ja-2bw.2). --growth plays the growth lane's shipped answers for the aim (public/precache/
// growth-<aim>.json, ja-2bw.5); a situation with none plays the tip's own rule, as on the page.
//
// Usage: node scripts/lab/progression.mjs [--seeds 1-3] [--seconds 900] [--aim unite|spread|peace] [--evolve]
//          [--order stealth,infectivity,...] [--strain garden] [--no-buy] [--hyphae] [--growth]
//          [--grant knots,...] [--nohold] [--sun 4] [--flow] [--price 3,1.38] [--split] [--traffic] [--no-hungry] [--hungry] [--litter]
//          [--bias count|levels] [--radius 3] [--tropism N] [--no-foci]
// The flower patches are behind the Foci upgrade (fungus.ts fociGate, on by default since 2026-11-25, PRD §92, docs/foci.md): until
// it is kept no flower becomes a patch. The default --order ends knots,foci (arm C, the late order); an --order without them forms no flower (arm E). --no-foci runs the ungated game (flowers as before). --bias, --radius and --tropism set the tips' traffic lean (fungus.ts trafficBias, trafficRadius, trafficTropism, PRD §88, ja-ogph.3): bias count (more ants within --radius cells of a side), levels (the higher level of occupied cells) or off; tropism N (a growing tip leans toward ants on every N-th cell, 0 never). Unset, the fungus's own defaults (count, 3, 4 since 2026-11-23).
// --traffic only reads (the game is the same bit for bit): every 5 s it samples the ants' occupancy round each hypha tip on
// the plane, for docs/hyphal-traffic.md (ja-ogph.2, PRD §88): the share of cells occupied in three distance bands (1, 2-3, 4-6),
// how often the two cells a tip could turn into differ in the ants round them, and the share of hyphae near ant traffic.
// --corpses only reads (the game is the same bit for bit; PRD §104, ja-xolq.2.2): it notes when the fungus colonises each corpse and reports how many would be held and ripe at
// once under Commit's numbers (ripe from +11 s, opening itself at +40 s), whether or not the upgrade is kept: how often the player has more ripe corpses than openings.
// --nohold (with Commit kept: --grant commit, or commit in --order): Commit's level is kept but a corpse opens at once with all its spores, the price-matched control for the hold.
// --split reports where the growth that mutations come from was made: the mycelium on the ground, corpses, and hosts (PRD §85 M3).
// --grant gives the named upgrades' first levels at landing, paid with mutations granted for them (ja-2bw.9: a
// worst-case "bought at once" that the order can't force, since a cheaper upgrade is bought while one waits).
// --landing R sets the landing's radius for the first spores and the patch alike (game.ts LANDING.radius, 1 by default: a hex and its six neighbours, 7 cells, PRD §85; 2 is the old landing, 19 cells); --root-radius R only the patch's (the base cells and the first tips), the spores still painted at 2.
// --price base,ratio sets the one price every level costs, round(base · ratio^kept) (evolution.ts PRICE, ja-52ui).
// The game's default is a hungry fungus on litter (FungusParams.hungry and .litter, PRD §93). --no-hungry: the free logistic term, as before
// 2026-12-05 (the comparison arm). --hungry alone: hungry on the 110 landing reserve, no litter (slice 4a). --hungry --litter: the default,
// said outright. --litter-set rich=3,patchOdds=0.15 sets the litter's numbers (LITTER).
// --lichen only reads (the game is the same bit for bit; ja-vlla.11.2, docs/lichen.md, PRD §90): every 5 s it counts the plane's rock cells
// beside a hypha cell (the cells an alga film or a wild lichen would sit on, so the chance a hypha meets one), the first time
// a hypha touched rock, and mutations earned a minute in the last three minutes (the light-income runaway gate, L2).
// --deaths only reads (the game is the same bit for bit; ja-xolq.1.3, docs/last-walk.md, PRD §99): the death-site census. Every death of an
// ant with load >= INFECTED, in the two colonies the game starts with (a colony founded later is not counted): the layer, the cause (a fight,
// or age, hunger and heat), whether the fungus is rooted there at once (a plane death of the evolving strain, game.ts onDie) or the body was
// buried at the midden (onBury), and, with --hyphae, the distance in cells to the nearest hypha on that layer at the moment of death.
// --lastwalk <none|trail|mound|rock|away|ahead> plays the Last walk verb as a player might (ja-xolq.1.8, docs/last-walk.md, PRD §99.5): the
// upgrade is kept like any other (put `stalks,lastwalk` in --order where it should come; with neither in the order, they are added at its end),
// and once it is kept, every second the host carrying the most of the player's fungus (outside, at LAST_WALK.load or more) is taken for its last
// walk to that place when the cooldown allows. `none` keeps the upgrade and never uses it (the price of buying it, alone). Implies the deaths probe,
// which then also says where the taken hosts died against where the fights' hosts did (the web's reach before the fungus rooted there).
// --endless plays the page's default world instead of the bounded one (ja-xolq.1.10, PRD §99.6): the endless plane (generateEndlessWorld) with the awake rule
// on (Game.enableSleep, the cap by colony size as the page sets it), so a wild colony can be woken by the fungus's body within W of its hole or by an awake host in its
// nest ground. The seed's line then ends with `  wild colonies: N woken (first at S s)`. --walk N sets the Last walk's walk phase to N seconds (LAST_WALK.walk, design 8:
// at 7 cells a second the reach is 56, which the oracle's aim turned out not to need: run 104, PRD §99.6). --lastwalk near and steer split that oracle (ja-xolq.1.13): near only picks the host nearest a wild site and sends it straight on; steer picks the host with the most fungus and steers it; toward does both. Under --endless the seed's lines also give `  fights @T s: colonies (awake), ants, ants with the fungus, losses` at 300 s, 450 s and the end (ja-xolq.1.12; reads only). --known (with --endless; Assay A, ja-xolq.1.14.1, PRD §99.7; reads only) counts the wild sites within 2 W of a start nest whose hole the fungus has sensed, as the page's fog would know it: a site is known once a host's disc (the hosts' sight, ui/fog/observers.ts) or the living body's reaches its hole. It prints `  known @T s: K of N sites known (A asleep), by hosts H and by the body B` at 150 s, 300 s, 600 s and the end, and one line `  woken, known before: X of Y` for the colonies that woke. --lastwalk known (Assay B', ja-xolq.1.14.2, docs/stranger-ground.md; implies --known) plays the player's verb with a stranger-ground cue of radius R (--known-radius R, default 0): a site is known once a host's disc or the body's comes within R of its hole, and the pick is the host nearest a known, still sleeping site, sent straight on (the game's own `ahead`); until one is known, the host with the most fungus as in the game. R = 16 is the nest ground (the page's rule since ja-xolq.1.14.7), the 32 near a plume's reach, 64 and 128 have no measured scale. --lastwalk far takes the host farthest from its own colony's hole and sends it straight on (the game's `ahead`): a pick a player can make from what the page shows. --lastwalk toward is a lab oracle, not a game rule: it takes the host nearest a wild site (not the one with the
// most fungus) and steers it at that site every tick of its walk, to ask how far a directed host could carry the fungus before deciding whether the player's point is worth building.
// --mix desert[:share] (with --endless; ja-xolq.14.2, docs/species-mix.md) wakes that share (default 0.5) of the wild sites as a second species, in its own odour region; --day gives
// the game a world day and night (GameParams.day, DEFAULT_DAY). The seed's line then adds `  species: …`, the woken colonies, their ants, hosts and fight losses by species.
// --day and --night also work without --mix (PRD §107: the one-species game under the world day, as the page plays it). --night (with --day; ja-xolq.14.9, docs/species-mix.md §2.5) adds the night rule (GameParams.night, DEFAULT_NIGHT): spores on the plane fading with the sun's height (the trail rule it first had was removed, PRD §101.4).
// --sun sets how many times faster spores fade on one world's sunlit plane (FungusParams.sun, ja-6ip); unset, the default.
// --fever <none|price|strangers|lost|trail|hush> plays the Fever verb by a cue-free rule (assay A, ja-xolq.3.2, docs/fever.md, PRD §106): from the start
// (no upgrade bought: Game.fever with force, the cooldown kept by the script), every FEVER.cooldown seconds the eligible host on the plane nearest colony 1's
// hole is fevered with that kind (a kind the fungus's reach leaves inert is refused, as on the page, and tried again a second later). `price` picks the same host
// and takes FEVER.cost of its load with nothing bent: the price-matched control. `none` never casts (the plain game). The seed's line then adds the casts and the losses.
// --lean <none|price|rival|litter> plays the Growth brush by an oracle (assay A, ja-xolq.4.3, docs/growth-brush.md, PRD §108; needs --hyphae): one mark at a time, every
// --lean-life seconds (30) when the mycelium holds --lean-cost mass (1) plus one: a disc --lean-reach cells wide (3) fading over its life, centred reach-1 cells from the tip
// nearest the target, set through Fungus.setMark. rival: the target is colony 1's hole; litter: the nearest rich litter to any tip (it reads the map, as no player could unaided).
// `price` pays the same mass at the same times (aimed at the rival's hole) and marks nothing: the price-matched control. `none` never marks.
// --fever-aim contact[:R] (assay B, ja-xolq.3.11) aims as a player watching where colonies meet might: the eligible host with a colony-1 ant nearest it, cast only
// when that ant is within R cells (default 6, design); no host that near, no cast that second. The default `hole` is assay A's rule.
// --fever-measure (reads only; ja-xolq.3.14, PRD §106.3; with --fever) counts what strangers and hush act on through the game's own headless hook, the combat observer
// (combatObservation.ts: "observers never participate"): `exposure` is called for every ant in reach of a stranger each tick (pressure >= ENEMY: in a fight; killed: a fight loss) and
// `contact` for every ant with a stranger in reach with the answer it took (attack, ignore, withdraw, continue) and the alarm level it smelt. Counted per second, colonies 0 and 1 (the
// start colonies; one world has no others): fight ant-seconds, fight losses, contacts by answer, contacts smelling alarm by answer, in the whole run, inside the union of the 60 s after each
// cast and outside it; and for the fevered host alone, while fevered: its contacts by answer, those smelling alarm, its fight seconds and whether it died in a fight. Off, the output is
// byte for byte as before; on, the game is unchanged (the seed's other fields match).
import { readFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const k = args.indexOf(`--${name}`);
  return k < 0 ? fallback : args[k + 1];
};
const flag = (name) => args.includes(`--${name}`);
// Knots and Foci last (owner 2026-11-25, PRD §92): the flower patches need Foci, so the default arm buys it once the rest has been bought.
const DEFAULT_ORDER =
  "mycelium,infectivity,persistence,infectivity,fruiting,recognition,trails,stealth,senses,mycelium,persistence,evasion,infectivity,recognition,trails,royal,fruiting,evasion,royal,stealth,knots,foci";

if (isMainThread) {
  if (flag("litter") && !flag("hungry"))
    console.error("--litter does nothing without --hungry (no flag at all is the game's default: hungry, with litter)");
  if (flag("no-hungry") && (flag("hungry") || flag("litter"))) console.error("--no-hungry wins over --hungry and --litter");
  if (flag("nohold") && !`${opt("grant", "")},${opt("order", "")}`.split(",").includes("commit"))
    console.error("--nohold does nothing unless commit is kept (--grant commit, or commit in --order)");
  const [a, b = a] = opt("seeds", "1-3").split("-").map(Number);
  const seeds = Array.from({ length: b - a + 1 }, (_, k) => a + k);
  const job = {
    seconds: Number(opt("seconds", 900)),
    aim: opt("aim", "unite"),
    evolve: flag("evolve"),
    buy: !flag("no-buy"),
    order: opt("order", DEFAULT_ORDER).split(","),
    strain: opt("strain", "garden"),
    hyphae: flag("hyphae"),
    growth: flag("growth"),
    grant: opt("grant", "").split(",").filter(Boolean),
    sun: opt("sun", null) === null ? null : Number(opt("sun", null)),
    flow: flag("flow"),
    hungry: flag("no-hungry") ? "off" : flag("hungry") ? (flag("litter") ? "litter" : "reserve") : "default",
    litterSet: opt("litter-set", null),
    price: opt("price", null),
    landing: opt("landing", null) === null ? null : Number(opt("landing", null)),
    rootRadius: opt("root-radius", null) === null ? null : Number(opt("root-radius", null)),
    split: flag("split"),
    trace: flag("trace"),
    traffic: flag("traffic"),
    lichen: flag("lichen"),
    deaths: flag("deaths"),
    corpses: flag("corpses"),
    nohold: flag("nohold"),
    lastwalk: opt("lastwalk", null),
    fever: opt("fever", null),
    feverAim: opt("fever-aim", "hole"),
    feverMeasure: flag("fever-measure"),
    lean: opt("lean", null),
    leanReach: Number(opt("lean-reach", 3)),
    leanLife: Number(opt("lean-life", 30)),
    leanCost: Number(opt("lean-cost", 1)),
    endless: flag("endless"),
    mix: opt("mix", null),
    day: flag("day"),
    night: flag("night"),
    known: flag("known"),
    knownRadius: opt("known-radius", null),
    walk: opt("walk", null),
    ledger: flag("ledger"),
    sporeCost: opt("spore-cost", null),
    earnedShare: opt("earned-share", null),
    freeBudget: opt("free-budget", null),
    bias: opt("bias", null),
    radius: opt("radius", null) === null ? null : Number(opt("radius", null)),
    tropism: opt("tropism", null) === null ? null : Number(opt("tropism", null)),
    noFoci: flag("no-foci"),
  };
  const width = Math.min(seeds.length, Math.max(1, availableParallelism() - 1));
  const results = [];
  let next = 0;
  await new Promise((done) => {
    let running = 0;
    const launch = () => {
      if (next >= seeds.length) return running === 0 && done();
      const seed = seeds[next++];
      running++;
      const w = new Worker(fileURLToPath(import.meta.url), {
        workerData: { ...job, seed },
        argv: [],
      });
      w.on("message", (r) => results.push(r));
      w.on("error", (e) => console.error(`seed ${seed}:`, e));
      w.on("exit", () => (running--, launch()));
    };
    for (let k = 0; k < width; k++) launch();
  });
  results.sort((x, y) => x.seed - y.seed);
  console.log(
    `one world${job.hyphae ? ", hyphae" : ""}${job.growth ? " (growth answers)" : ""}${job.flow ? ", mass flow" : ""}${job.bias === null && job.radius === null && job.tropism === null ? "" : `, traffic bias ${job.bias ?? "default"} r ${job.radius ?? "default"} tropism ${job.tropism ?? "default"}`}${job.sun === null ? "" : `, sun ×${job.sun}`}${job.price ? `, price ${job.price}` : ""}${job.landing !== null ? `, landing radius ${job.landing}` : ""}${job.rootRadius !== null ? `, patch radius ${job.rootRadius}` : ""}, aim ${job.aim}, ${job.evolve ? `evolving (${job.buy ? "buys" : "buys nothing"})` : "as listed"}, ${job.strain}, ${job.seconds} s`,
  );
  for (const r of results) {
    console.log(
      `seed ${r.seed}: first host ${fmt(r.first)}, quarter ${fmt(r.quarter)}, half ${fmt(r.half)}, queen ${fmt(r.queen)}, rival's first ${fmt(r.rivalFirst)} · mutations earned ${r.earned} (growth ${r.growth}), kept ${r.spent}, mycelium ${r.mass}, patches ${r.patches} (flowers ${r.flowers}, spread ${r.spread}, mat cells ${r.mat}), first flower ${fmt(r.flowerFirst)} · hyphae ${r.cells} cells, spores on ${r.spores} cells · traffic leans ${r.leans}${r.lichenCells ? ` · lichen ${r.lichenCells} cells, first ${fmt(r.lichenFirst)}` : ""}`,
    );
    if (r.corpses) console.log(`  corpses ${r.corpses}`);
    if (r.traffic) for (const [name, t] of Object.entries(r.traffic)) if (t) console.log(trafficLine(name, t));
    if (job.split)
      console.log(
        `  growth made: ground ${r.split.ground.toFixed(0)} · corpses ${r.split.corpses.toFixed(0)} · hosts ${r.split.hosts.toFixed(0)}${r.split.litter ? ` · litter ${r.split.litter.toFixed(0)}` : ""}`,
      );
    if (r.bought.length) console.log(`  bought: ${r.bought.join(" · ")}`);
    if (r.trace?.length) console.log(`  trace: ${r.trace.join(" · ")}`);
    if (r.ledger) for (const line of r.ledger) console.log(line);
    if (r.lichen)
      console.log(
        `  lichen probe: rock cells touched ${r.lichen.touched} (of ${r.lichen.edge} rock cells beside open ground), first touch ${fmt(r.lichen.first)}, mutations a minute in the last 3 min ${r.lichen.lateRate.toFixed(1)}`,
      );
    if (r.wild)
      console.log(
        `  wild colonies: ${r.wild.woken} woken${r.wild.first >= 0 ? ` (first at ${r.wild.first} s)` : ""}, from ${r.wild.start} to start with`,
      );
    if (r.species && job.mix)
      console.log(
        `  species: ${Object.entries(r.species)
          .map(([id, s]) => `${id} ${s.colonies} colonies (${s.wild} wild), ${s.ants} ants, ${s.hosts} hosts, ${s.losses} lost in fights`)
          .join(" · ")}`,
      );
    if (r.speciesTimeline) for (const line of r.speciesTimeline) console.log(line);
    if (r.contact)
      for (const c of r.contact)
        console.log(
          `  desert contact: colony ${c.q} woke ${c.born} s, ${c.exposed >= 0 ? `first fungus on an ant at ${c.exposed} s (${c.layer}, ${c.fromHole} cells from its hole, an infected foreign ant within 12: ${c.foreigner ? "yes" : "no"})` : "never exposed"}, ${c.host >= 0 ? `first host at ${c.host} s` : "no host"}`,
        );
    if (r.known) for (const line of r.known) console.log(line);
    if (r.fights)
      for (const f of r.fights)
        console.log(
          `  fights @${f.t}s: ${f.colonies} colonies (${f.awake} awake), ${f.living} ants, ${f.infected} with the fungus, ${f.losses} lost in fights`,
        );
    if (r.lean)
      console.log(
        `  lean (${r.lean.kind}): ${r.lean.casts} marks (first at ${r.lean.first} s), ${r.lean.spent.toFixed(1)} mass paid; a mark was read at ${r.lean.choices} grow steps and turned ${r.lean.veers}`,
      );
    if (r.fever)
      console.log(
        `  fever (${r.fever.kind}): ${r.fever.casts} casts${r.fever.first >= 0 ? ` (first at ${r.fever.first} s)` : ""}; losses in fights: colony 0 ${r.fever.losses[0] ?? 0}, colony 1 ${r.fever.losses[1] ?? 0}`,
      );
    if (r.measure) console.log(measureLine(r.measure));
    if (r.walk)
      console.log(
        `  last walk (${r.walk.site}): ${r.walkKept ? `kept at ${r.walkKept.split(" ")[0]}` : "not kept"}, ${r.walk.takes} hosts taken${r.walk.first >= 0 ? ` (first at ${r.walk.first} s)` : ""}; losses in fights: colony 0 ${r.walk.losses[0] ?? 0}, colony 1 ${r.walk.losses[1] ?? 0}`,
      );
    if (r.deaths) console.log(deathsLine(r.deaths));
    console.log(`  per minute (share%/resist): ${r.minutes.join("  ")}`);
  }
  const worst = (k) => (results.some((r) => r[k] < 0) ? "never (some seed)" : `${Math.max(...results.map((r) => r[k]))} s`);
  console.log(`worst seed: quarter ${worst("quarter")}, queen ${worst("queen")}`);
} else {
  const { Game, GAME_REGROW, gameRng } = await import("../../web/src/colony/game.ts");
  const { INFECTED, STRAINS, askedLevers } = await import("../../web/src/colony/fungus.ts");
  const { fungalKey } = await import("../../web/src/colony/fungusBrain.ts");
  const { LAST_WALK } = await import("../../web/src/colony/lastWalk.ts");
  const { FEVER } = await import("../../web/src/colony/fever.ts");
  const { combatObservers } = await import("../../web/src/colony/combatObservation.ts");
  const { STRAIN_DEFAULT } = await import("../../web/src/colony/fungalPolicy.ts");
  const { generateOneWorld } = await import("../../web/src/colony/oneWorld.ts");
  const { generateEndlessWorld } = await import("../../web/src/colony/endlessWorld.ts");
  const { awakeCapFor } = await import("../../web/src/colony/sleep.ts");
  const { DEFAULT_DAY, DEFAULT_NIGHT } = await import("../../web/src/colony/heat.ts");
  await import("../../web/src/colony/desertAnt.ts"); // registers the desert ant
  const { isEndless, PLANE } = await import("../../web/src/colony/index.ts");
  const { hostSight, bodySight } = await import("../../web/src/ui/fog/observers.ts");
  const {
    seed,
    seconds,
    aim,
    evolve,
    buy,
    order,
    strain,
    hyphae,
    growth,
    grant,
    sun,
    flow,
    hungry,
    price,
    landing,
    rootRadius,
    split: wantSplit,
    trace,
    traffic: wantTraffic,
    bias,
    radius,
    tropism,
    noFoci,
  } = workerData;
  if (landing !== null) (await import("../../web/src/colony/game.ts")).LANDING.radius = landing;
  if (workerData.walk) LAST_WALK.walk = Number(workerData.walk);
  if (price) {
    const { PRICE } = await import("../../web/src/colony/evolution.ts");
    [PRICE.base, PRICE.ratio] = price.split(",").map(Number);
  }
  const answers = new Map(JSON.parse(readFileSync(new URL(`../../web/public/precache/fungus-${aim}.json`, import.meta.url), "utf8")));
  const g = new Game(
    workerData.endless ? generateEndlessWorld(seed) : generateOneWorld(seed),
    {
      regrow: GAME_REGROW,
      autoFound: false,
      ...(workerData.day ? { day: DEFAULT_DAY } : {}),
      ...(workerData.night ? { night: DEFAULT_NIGHT } : {}),
      ...(workerData.mix
        ? {
            mix: {
              species: workerData.mix.split(":")[0],
              share: Number(workerData.mix.split(":")[1] ?? 0.5),
            },
          }
        : {}),
      fungus: {
        hyphae,
        flow,
        // The game's default is a hungry fungus on litter (PRD §93); the flags pick the other arms.
        ...(hungry === "off" ? { hungry: false, litter: false } : {}),
        ...(hungry === "reserve" ? { hungry: true, litter: false } : {}),
        ...(hungry === "litter" ? { hungry: true, litter: true } : {}),
        ...(sun === null ? {} : { sun }),
        ...(bias === null ? {} : { trafficBias: bias }),
        ...(radius === null ? {} : { trafficRadius: radius }),
        ...(tropism === null ? {} : { trafficTropism: tropism }),
        ...(noFoci ? { fociGate: false } : {}),
      },
    },
    gameRng(seed, 0),
    [{ antCount: 600 }, { antCount: 600 }],
  );
  if (workerData.endless) g.enableSleep({ cap: awakeCapFor(600) }); // as ui/useColony.ts buildGame does for the endless plane
  const menu = g.fungus.menu;
  g.fungus.bindPolicy("fungus", (s) => answers.get(fungalKey(s, askedLevers(menu, s.task === "queen"))) ?? STRAIN_DEFAULT);
  if (growth) {
    const { growthKey } = await import("../../web/src/colony/growthBrain.ts");
    const grows = new Map(JSON.parse(readFileSync(new URL(`../../web/public/precache/growth-${aim}.json`, import.meta.url), "utf8")));
    g.fungus.bindPolicy("growth", (s) => grows.get(growthKey(s)) ?? null);
  }
  if (rootRadius !== null) {
    const root = g.fungus.root.bind(g.fungus);
    g.fungus.root = (x, y, _r, ...rest) => root(x, y, rootRadius, ...rest);
  }
  g.land(
    0,
    STRAINS.findIndex((s) => s.id === strain),
    { evolve },
  );
  // --corpses: when each corpse is colonised (the game's own calls and the tips' reach the instance's method, so wrapping it reads them all).
  const corpseLog = [];
  if (workerData.corpses) {
    const colonise = g.fungus.colonise.bind(g.fungus);
    g.fungus.colonise = (layer, x, y, ...rest) => {
      corpseLog.push({ t: g.time, layer, x, y });
      return colonise(layer, x, y, ...rest);
    };
  }
  // --split: where the growth that mutations come from was made (evolution.ts): the mycelium on the ground (grow), a corpse's
  // substance (feed), load passed on in hosts (replicate) and litter drawn from the ground (forage). The four methods are wrapped on this game's evolution only.
  const split = { ground: 0, corpses: 0, hosts: 0, litter: 0 };
  if (wantSplit && g.fungus.evolution) {
    const e = g.fungus.evolution;
    const wrap = (name, key) => {
      const f = e[name].bind(e);
      e[name] = (...a) => {
        const before = e.growth;
        const out = f(...a);
        split[key] += e.growth - before;
        return out;
      };
    };
    wrap("grow", "ground");
    wrap("feed", "corpses");
    wrap("replicate", "hosts");
    wrap("forage", "litter");
  }
  // --spore-cost C and --free-budget K: lab overrides of BODY.sporeCost (the mass a spore costs) and BODY.freeBudget (the most
  // mass the free term pays out in a game, a stand-in for a start reserve), to test a cheap spore on a small earned income
  // (ja-a2no, docs/energy.md §7). Absent: the game as it is.
  if (workerData.litterSet !== null) {
    // --litter-set k=v,k=v: lab overrides of LITTER's numbers.
    const { LITTER } = await import("../../web/src/colony/litter.ts");
    for (const kv of String(workerData.litterSet).split(",")) {
      const [k, v] = kv.split("=");
      if (!Object.hasOwn(LITTER, k) || !Number.isFinite(Number(v)) || v === "")
        throw new Error(`--litter-set: ${kv} is not a LITTER number`);
      LITTER[k] = Number(v);
    }
  }
  if (workerData.earnedShare !== null) {
    // --earned-share S: the free pool's share of earned mass when hungry (EARNED.share), a lab override (PRD §93).
    const { EARNED } = await import("../../web/src/colony/evolution.ts");
    EARNED.share = Number(workerData.earnedShare);
  }
  if (workerData.nohold) {
    // --nohold: Commit kept but holding nothing (a corpse opens at once with all its spores): the control that has Commit's kept level,
    // and so its rise in the free pool's price, without the hold (PRD §104, ja-xolq.2.2).
    const { COMMIT } = await import("../../web/src/colony/fungus.ts");
    Object.assign(COMMIT, { latency: 0, window: 0, dry: 1 });
  }
  if (workerData.sporeCost !== null || workerData.freeBudget !== null) {
    const { BODY } = await import("../../web/src/colony/evolution.ts");
    if (workerData.sporeCost !== null) BODY.sporeCost = Number(workerData.sporeCost);
    if (workerData.freeBudget !== null) BODY.freeBudget = Number(workerData.freeBudget);
  }
  const { MUTATION, pathTo, poolOf } = await import("../../web/src/colony/evolution.ts");
  // A granted level comes with what it needs (the tree, ja-52ui): each is paid for at the price then, from its own pool (PRD §85 M3).
  for (const id of grant) {
    const e = g.fungus.evolution;
    if (!e || e.cost(id) === null) continue;
    for (const x of pathTo(e.save().levels, id)) {
      const made = e.cost(x) / MUTATION;
      e.growth += made;
      if (poolOf(x) === "free") e.ground += made;
      g.fungus.upgrade(x);
    }
  }
  const DT = 1 / 30;
  const r = {
    seed,
    first: -1,
    quarter: -1,
    half: -1,
    queen: -1,
    rivalFirst: -1,
    bought: [],
    minutes: [],
    earned: 0,
    spent: 0,
    growth: 0,
    mass: 0,
    flowers: 0,
    spread: 0,
    patches: 0,
    mat: 0,
    cells: 0,
    spores: 0,
    leans: "",
    lichenCells: 0,
    lichenFirst: -1,
    flowerFirst: -1,
    split,
    trace: [],
  };
  let seen = [0, 0];
  const share = (c) => {
    const f = g.fungus.census(c);
    return {
      s: f.living ? f.infected / f.living : 0,
      n: f.infected,
      resist: f.meanResist,
    };
  };
  const probe = wantTraffic ? await trafficProbe(g) : null;
  const lichen = workerData.lichen ? await lichenProbe(g, seconds) : null;
  // --lastwalk: the player's use of the verb (below), and the ids it took, which the deaths probe tells from the fights' hosts.
  const walkSite = workerData.lastwalk && workerData.lastwalk !== "none" ? workerData.lastwalk : null;
  // `toward` is the lab oracle (header): the game's own site is `ahead`, and the harness aims the host at the nearest wild site every tick of its walk.
  // `near` and `steer` split the oracle in two (ja-xolq.1.13): `near` only picks the host nearest a wild site and sends it straight on, `steer` picks the host with the most
  // fungus (as the game's player would) and steers it; `toward` does both.
  const pickNear = walkSite === "toward" || walkSite === "near";
  const steerOn = walkSite === "toward" || walkSite === "steer";
  const pickKnown = walkSite === "known";
  // `far` (PRD §99.7): the host farthest from its own colony's hole, straight on: a pick a player can make from what the page shows, with no cue of any nest.
  const pickFar = walkSite === "far";
  const takeSite = pickNear || steerOn || pickKnown || pickFar ? "ahead" : walkSite;
  const directed = [];
  const nearestSite = (x, y) => {
    let best = null;
    let bd = Infinity;
    for (const t of g.sites ?? []) {
      const d = Math.hypot(t.x - x, t.y - y);
      if (d < bd) {
        bd = d;
        best = t;
      }
    }
    return best ? { site: best, d: bd } : null;
  };
  const walkIds = new Set();
  const walk = { takes: 0, first: -1 };
  // --endless: the colonies the game started with, and the wild ones woken since (Game.wakeSite adds a colony), with when the first woke.
  const wild = { start: g.colonies.length, woken: 0, first: -1 };
  let wildSeen = g.colonies.length;
  // By species (ja-xolq.14.2): each colony's species is its founding's (the game's when it names none), so the start colonies are the game's.
  const speciesNow = () => {
    const by = {};
    g.colonies.forEach((c, k) => {
      const f = g.founded[k - wild.start];
      const id = (k >= wild.start && f?.species) || g.params.species.id;
      const s = (by[id] ??= {
        colonies: 0,
        ants: 0,
        hosts: 0,
        losses: 0,
        wild: 0,
      });
      s.colonies++;
      s.wild += k >= wild.start ? 1 : 0;
      s.losses += c.losses;
      for (let i = 0; i < c.n; i++)
        if (c.alive[i]) {
          s.ants++;
          if (c.load[i] >= INFECTED) s.hosts++;
        }
    });
    return by;
  };
  // --mix: hosts by species over time (ja-xolq.14.10): does the fungus ever get into the second species' colonies?
  const speciesMarks = [300, 400, 500, 600, 800, 1000, 1200, 1500, 1800].filter((x) => x < seconds);
  const speciesTimeline = [];
  // --mix, first contact (ja-xolq.14.11): for each colony of the second species, the first moment any of its ants carries the fungus (load above 0), the first host
  // (load at INFECTED), and for the first carrier where it was (layer, cells from its own hole) and whether an infected ant of another colony was within 12 cells.
  const contact = new Map();
  const sampleContact = () => {
    for (let q = wild.start; q < g.colonies.length; q++) {
      if (!g.founded[q - wild.start]?.species) continue;
      const c = g.colonies[q];
      let rec = contact.get(q);
      if (rec?.host >= 0) continue;
      if (!rec) contact.set(q, (rec = { born: Math.round(g.time), exposed: -1, host: -1 }));
      for (let i = 0; i < c.n; i++) {
        if (!c.alive[i] || c.load[i] <= 0) continue;
        if (rec.exposed < 0) {
          rec.exposed = Math.round(g.time);
          const h = c.layers[PLANE].nest;
          rec.layer = c.layer[i] === PLANE ? "plane" : "below";
          rec.fromHole = Math.round(Math.hypot(c.x[i] - h.x, c.y[i] - h.y));
          rec.foreigner = g.colonies.some(
            (o, j) =>
              j !== q &&
              Array.from({ length: o.n }, (_, m) => m).some(
                (m) =>
                  o.alive[m] && o.layer[m] === c.layer[i] && o.load[m] >= INFECTED && Math.hypot(o.x[m] - c.x[i], o.y[m] - c.y[i]) <= 12,
              ),
          );
        }
        if (c.load[i] >= INFECTED && rec.host < 0) rec.host = Math.round(g.time);
      }
    }
  };
  // --endless: what the woken colonies cost (ja-xolq.1.12): at these times, the colonies, how many are awake, their ants, the ants carrying the fungus and the fights' losses. Reads only.
  // --known (Assay A): the wild sites within 2 W of a start nest, and when and by whom each one's hole was first sensed. The page's fog knows a colony by its hole once
  // a host's disc or the living body has reached it (ui/fog/known.ts); this reads the same two sights with the page's reach margin (1), from the sites themselves.
  const knownSites = [];
  const knownR = Number(workerData.knownRadius ?? 0);
  if ((workerData.known || walkSite === "known") && workerData.endless && isEndless(g.map)) {
    const W2 = 2 * 280;
    for (const c of g.colonies) {
      const h = c.layers[PLANE].nest;
      for (const t of g.map.plane.sitesIn(h.x - W2, h.y - W2, h.x + W2, h.y + W2))
        if (!knownSites.some((k) => k.rx === t.rx && k.ry === t.ry))
          knownSites.push({
            x: t.x,
            y: t.y,
            rx: t.rx,
            ry: t.ry,
            by: "",
            at: -1,
            woke: -1,
          });
    }
  }
  const knownLines = [];
  const knownMarks = [150, 300, 600, seconds].filter((t, i, a) => t <= seconds && a.indexOf(t) === i);
  const sightOf = (who) => (l, x, y, r) => {
    if (l !== PLANE) return;
    for (const t of knownSites)
      if (t.at < 0 && Math.hypot(t.x - x, t.y - y) <= r + knownR) Object.assign(t, { by: who, at: Math.round(g.time) });
  };
  const sawHosts = sightOf("host");
  const sawBody = sightOf("body");
  const knownLine = (t0) => {
    const known = knownSites.filter((t) => t.at >= 0);
    const asleep = knownSites.filter((t) => t.woke < 0);
    return `  known @${t0}s: ${known.length} of ${knownSites.length} sites known (${known.filter((t) => t.woke < 0).length} of the ${asleep.length} asleep), by hosts ${known.filter((t) => t.by === "host").length} and by the body ${known.filter((t) => t.by === "body").length}`;
  };
  const fights = [];
  const fightMarks = [300, 450, seconds].filter((t, i, a) => t <= seconds && a.indexOf(t) === i);
  const fightLine = (t) => {
    let living = 0;
    let infected = 0;
    let losses = 0;
    let awake = 0;
    for (let q = 0; q < g.colonies.length; q++) {
      const f = g.fungus.census(g.colonies[q]);
      living += f.living;
      infected += f.infected;
      losses += g.colonies[q].losses;
      if (!g.isFrozen(q)) awake++;
    }
    return { t, colonies: g.colonies.length, awake, living, infected, losses };
  };
  const deaths = workerData.deaths || workerData.lastwalk ? await deathsProbe(g, walkIds) : null;
  // --ledger (ja-a2no.2): reads only. The mass made by source and spent by sink, and what the mycelium holds, at these times.
  const marks = [120, 300, 600, seconds].filter((t, i, a) => t <= seconds && a.indexOf(t) === i);
  r.ledger = [];
  const queue = [...order];
  const feverKind = workerData.fever;
  const fever = { last: -1e9, casts: 0, first: -1 };
  // --fever-measure (ja-xolq.3.14): reads only, through the combat observer hook. Per whole second of game time: counts at index floor(time).
  const castTimes = [];
  const feverMeasure = workerData.feverMeasure ? feverMeasureProbe(g, castTimes, combatObservers) : null;
  if (workerData.feverMeasure && !feverKind) throw new Error("--fever-measure needs --fever (any arm, none included)");
  // --lean (ja-xolq.4.3): one oracle-placed mark at a time, `reach` cells wide, fading over `life` s, each paid in mass.
  // price: the same mass paid, nothing marked. The target is what the oracle knows: the rival's hole, or the nearest rich litter.
  const leanKind = workerData.lean;
  const { hexDistance } = await import("../../web/src/colony/hex.ts");
  const { litterAt } = await import("../../web/src/colony/litter.ts");
  const lean = { last: -1e9, casts: 0, first: -1, spent: 0, disc: null };
  if (leanKind && !["none", "price", "rival", "litter"].includes(leanKind))
    throw new Error(`--lean: none, price, rival or litter, not ${leanKind}`);
  if (leanKind && !(workerData.leanReach > 0 && workerData.leanLife > 0 && workerData.leanCost >= 0))
    throw new Error("--lean-reach, --lean-life > 0 and --lean-cost >= 0");
  // --lastwalk with the upgrade nowhere in the order: after everything else.
  if (workerData.lastwalk && !queue.includes("lastwalk")) queue.push("lastwalk");
  for (let k = 0; g.time < seconds; k++) {
    // The oracle's steering: a directed host on its walk heads for the nearest wild site, set before the tick that steps it.
    for (let d = directed.length - 1; d >= 0; d--) {
      const { q, i } = directed[d];
      const c = g.colonies[q];
      if (!c.alive[i] || !c.taken[i]) directed.splice(d, 1);
      else if (c.taken[i] === 2) {
        const t = nearestSite(c.x[i], c.y[i]);
        if (t) c.heading[i] = Math.atan2(t.site.y - c.y[i], t.site.x - c.x[i]);
      }
    }
    g.tick(DT);
    feverMeasure?.afterTick(DT);
    if (g.colonies.length > wildSeen) {
      wild.woken += g.colonies.length - wildSeen;
      if (wild.first < 0) wild.first = Math.round(g.time);
      wildSeen = g.colonies.length;
    }
    if (workerData.mix && k % 25 === 0) sampleContact();
    if (workerData.mix && speciesMarks.length && g.time >= speciesMarks[0]) {
      const at = speciesMarks.shift();
      speciesTimeline.push(
        `  species @${at}s: ${Object.entries(speciesNow())
          .map(([id, s]) => `${id} ${s.colonies}c ${s.ants}a ${s.hosts}h`)
          .join(" · ")}`,
      );
    }
    if (workerData.endless && fightMarks.length && g.time >= fightMarks[0]) fights.push(fightLine(fightMarks.shift()));
    if (knownSites.length && k % 30 === 0) {
      hostSight(g.colonies, 1, sawHosts);
      bodySight(g.fungus, 1, sawBody);
      for (const t of knownSites) {
        if (t.woke >= 0) continue;
        for (let q = g.colonies.length - 1; q >= 2; q--) {
          const h = g.colonies[q].layers[PLANE].nest;
          if (Math.hypot(h.x - t.x, h.y - t.y) < 6) {
            t.woke = Math.round(g.time);
            // What woke it (the game's rule: the body within W of the hole, or an awake host within the nest ground of it): a host close by, else the body, else neither seen
            const hostNear = g.colonies.some((c, j) => {
              if (j === q || g.isFrozen(j)) return false;
              for (let i = 0; i < c.n; i++)
                if (c.alive[i] && c.layer[i] === PLANE && c.load[i] > 0 && Math.hypot(c.x[i] - t.x, c.y[i] - t.y) <= 24) return true;
              return false;
            });
            t.cause = hostNear ? "host" : g.fungus.bodyNear(PLANE, [t], 280)[0] ? "body" : "other";
          }
        }
      }
      if (knownMarks.length && g.time >= knownMarks[0]) knownLines.push(knownLine(knownMarks.shift()));
    }
    if (probe && k % 150 === 0) probe.sample(r.quarter >= 0);
    if (lichen && k % 150 === 0) lichen.sample();
    if (walkSite && k % 30 === 0 && g.lastWalkKept) {
      // The host carrying the most of the player's fungus, outside, in either colony; takeHost says no inside its cooldown.
      const strain = g.fungus.evolution?.strain;
      const asleepKnown = pickKnown ? knownSites.filter((t) => t.at >= 0 && t.woke < 0) : [];
      let best = null;
      for (let q = 0; q < g.colonies.length; q++) {
        if (g.isFrozen(q)) continue;
        const c = g.colonies[q];
        for (let i = 0; i < c.n; i++) {
          if (!c.alive[i] || c.layer[i] !== 0 || c.taken[i] || c.strain[i] !== strain || c.load[i] < LAST_WALK.load) continue;
          // the most fungus, or (the oracle) the host nearest a wild site
          const near = pickNear ? nearestSite(c.x[i], c.y[i]) : null;
          if (pickNear && !near) continue;
          // `known`: the host nearest a known, still sleeping site; the host with the most fungus until one is known
          let score = pickNear ? -near.d : c.load[i];
          if (pickFar) score = Math.hypot(c.x[i] - c.layers[0].nest.x, c.y[i] - c.layers[0].nest.y);
          if (pickKnown && asleepKnown.length) score = -Math.min(...asleepKnown.map((t) => Math.hypot(t.x - c.x[i], t.y - c.y[i])));
          if (!best || score > best.score) best = { q, i, score };
        }
      }
      if (best && g.takeHost(best.q, best.i, { site: takeSite }) === null) {
        walk.takes++;
        if (walk.first < 0) walk.first = Math.round(g.time);
        walkIds.add(`${best.q}:${best.i}`);
        if (steerOn) directed.push({ q: best.q, i: best.i });
      }
    }
    if (feverKind && feverKind !== "none" && k % 30 === 0 && g.time - fever.last >= FEVER.cooldown && g.colonies[1]) {
      // The eligible host on the plane nearest colony 1's hole, in any awake colony but colony 1.
      const hole = g.colonies[1].layers[PLANE].nest;
      const [aim, aimR] = String(workerData.feverAim).split(":");
      if (aim !== "contact" && aim !== "hole") throw new Error(`--fever-aim: hole or contact[:R], not ${workerData.feverAim}`);
      const reach = aim === "contact" ? Number(aimR ?? 6) : Infinity;
      if (!(reach > 0)) throw new Error(`--fever-aim contact:R needs R > 0 cells, not ${aimR}`);
      const rival = g.colonies[1];
      const rivals = [];
      if (aim === "contact") for (let j = 0; j < rival.n; j++) if (rival.alive[j] && rival.layer[j] === PLANE) rivals.push(j);
      let best = null;
      for (let q = 0; q < g.colonies.length; q++) {
        if (q === 1 || g.isFrozen(q)) continue;
        const c = g.colonies[q];
        for (let i = 0; i < c.n; i++) {
          if (c.layer[i] !== PLANE || g.whyNotFever(q, i, feverKind === "price" ? "lost" : feverKind, true) !== null) continue;
          let d;
          if (aim === "contact") {
            d = Infinity;
            for (const j of rivals) d = Math.min(d, Math.hypot(c.x[i] - rival.x[j], c.y[i] - rival.y[j]));
            if (d > reach) continue;
          } else d = Math.hypot(c.x[i] - hole.x, c.y[i] - hole.y);
          if (!best || d < best.d) best = { q, i, d };
        }
      }
      let cast = false;
      if (best && feverKind === "price") {
        g.colonies[best.q].load[best.i] -= FEVER.cost;
        cast = true;
      } else if (best) cast = g.fever(best.q, best.i, feverKind, { force: true }) === null;
      if (cast) {
        fever.last = g.time;
        castTimes.push(g.time);
        fever.casts++;
        if (fever.first < 0) fever.first = Math.round(g.time);
      }
    }
    if (leanKind && leanKind !== "none" && k % 30 === 0 && g.time - lean.last >= workerData.leanLife) {
      const h = g.fungus.hyphaeOn(0);
      const ev = g.fungus.evolution;
      if (h && h.tips.length && ev.mass >= workerData.leanCost + 1) {
        let target = null;
        if (leanKind === "rival" || leanKind === "price") {
          const hole = g.colonies[1]?.layers[PLANE].nest;
          if (hole) target = { x: hole.x, y: hole.y };
        }
        if (leanKind === "litter") {
          let bestL = null;
          for (const t of h.tips)
            for (let dy = -30; dy <= 30; dy += 3)
              for (let dx = -30; dx <= 30; dx += 3) {
                const x = t.x + dx;
                const y = t.y + dy;
                if (litterAt(g.map, x, y, null, 0) < 1.2) continue;
                const d = hexDistance(t.x, t.y, x, y);
                if (d > 4 && (!bestL || d < bestL.d)) bestL = { x, y, d };
              }
          if (bestL) target = bestL;
        }
        if (target) {
          let tip = h.tips[0];
          for (const t of h.tips) if (hexDistance(t.x, t.y, target.x, target.y) < hexDistance(tip.x, tip.y, target.x, target.y)) tip = t;
          const dist = hexDistance(tip.x, tip.y, target.x, target.y);
          const f = Math.min(1, (workerData.leanReach - 1) / Math.max(1, dist));
          const cx = tip.x + (target.x - tip.x) * f;
          const cy = tip.y + (target.y - tip.y) * f;
          ev.lose(workerData.leanCost);
          lean.spent += workerData.leanCost;
          if (leanKind !== "price") {
            lean.disc = { cx, cy, t0: g.time };
            const R = workerData.leanReach;
            const life = workerData.leanLife;
            g.fungus.setMark(
              0,
              (x, y) => {
                const d = hexDistance(Math.round(lean.disc.cx), Math.round(lean.disc.cy), x, y);
                return Math.max(0, 1 - d / R) * Math.max(0, 1 - (g.time - lean.disc.t0) / life);
              },
              4,
            );
          }
          lean.last = g.time;
          lean.casts++;
          if (lean.first < 0) lean.first = Math.round(g.time);
        }
      }
    }
    if (workerData.ledger && marks.length && g.time >= marks[0]) r.ledger.push(ledgerLine(g, marks.shift()));
    const e = g.fungus.evolution;
    if (e && buy) {
      // The first upgrade in the order it can keep now, as a player would: one it can't yet afford doesn't hold up a cheaper one.
      for (let j = 0; j < queue.length; j++) {
        if (e.cost(queue[j]) === null) queue.splice(j--, 1);
        else if (g.fungus.upgrade(queue[j])) {
          r.bought.push(`${Math.round(g.time)}s ${queue.splice(j, 1)[0]}`);
          break;
        }
      }
    }
    if (trace && (g.fungus.spread !== seen[0] || g.fungus.flowers !== seen[1])) {
      seen = [g.fungus.spread, g.fungus.flowers];
      r.trace.push(
        `${g.time.toFixed(1)}s spread ${seen[0]} flowers ${seen[1]} base ${g.fungus.patchOn(0).length / 2} hyphae ${g.fungus.hyphaeOn(0)?.parent.size}`,
      );
    }
    if (k % 15) continue;
    const t = Math.round(g.time);
    const [a, b] = g.colonies.map(share);
    if (r.first < 0 && a.n > 0) r.first = t;
    if (r.quarter < 0 && a.s >= 0.25) r.quarter = t;
    if (r.half < 0 && a.s >= 0.5) r.half = t;
    if (r.queen < 0 && g.revealed[0]) r.queen = t;
    // The first closed flower, counting one that extended a patch (docs/foci.md): when the web first made a new base.
    if (r.flowerFirst < 0 && g.fungus.flowers + g.fungus.spread > 0) r.flowerFirst = t;
    if (r.rivalFirst < 0 && b && b.n > 0) r.rivalFirst = t;
    if (k % (30 * 60) === 0 && k > 0) r.minutes.push(`${Math.round(100 * a.s)}/${a.resist.toFixed(2)}`);
  }
  if (workerData.ledger) while (marks.length) r.ledger.push(ledgerLine(g, marks.shift()));
  r.earned = Math.round(g.fungus.evolution?.earned ?? 0);
  r.spent = g.fungus.evolution?.spent ?? 0;
  r.growth = Math.round(g.fungus.evolution?.growth ?? 0);
  r.mass = (g.fungus.evolution?.mass ?? 0).toFixed(1);
  r.flowers = g.fungus.flowers;
  r.spread = g.fungus.spread;
  r.patches = g.fungus.evolution?.patches ?? 0;
  r.mat = g.fungus.hyphaeOn(0)?.mat.size ?? 0;
  // How much mycelium and how many cells with spores the game ended with (ja-kura): every layer's hyphae, and Fungus.sporeCells (a total over layers).
  for (let l = 0; l < g.layers.length; l++) r.cells += g.fungus.hyphaeOn(l)?.parent.size ?? 0;
  r.spores = g.fungus.sporeCells;
  r.leans = `${g.fungus.hyphaeOn(0)?.trafficLeans ?? 0} of ${g.fungus.hyphaeOn(0)?.sideChoices ?? 0} side choices; tropisms ${g.fungus.hyphaeOn(0)?.tropisms ?? 0} of ${g.fungus.hyphaeOn(0)?.tropismChoices ?? 0} grow steps`;
  r.lichenCells = g.fungus.lichenCells().size;
  r.lichenFirst = g.fungus.lichenFirst === null ? -1 : Math.round(g.fungus.lichenFirst);
  if (probe) r.traffic = probe.result();
  if (lichen) r.lichen = lichen.result();
  if (workerData.corpses) r.corpses = corpseCrowd(corpseLog, seconds);
  if (deaths) r.deaths = deaths.result();
  if (workerData.endless) {
    r.wild = wild;
    r.fights = fights;
    // By species (ja-xolq.14.2): each colony's species is its founding's (the game's when it names none), so the start colonies are the game's.
    const by = speciesNow();
    r.species = by;
    r.speciesTimeline = speciesTimeline;
    r.contact = [...contact].map(([q, c]) => ({ q, ...c }));
    if (knownSites.length) {
      const woken = knownSites.filter((t) => t.woke >= 0);
      while (knownMarks.length) knownLines.push(knownLine(knownMarks.shift())); // a mark at the game's last second is reached only here
      knownLines.push(
        `  woken by: host ${woken.filter((t) => t.cause === "host").length}, body ${woken.filter((t) => t.cause === "body").length}, other ${woken.filter((t) => t.cause === "other").length}`,
      );
      knownLines.push(`  woken, known before: ${woken.filter((t) => t.at >= 0 && t.at <= t.woke).length} of ${woken.length}`);
      r.known = knownLines;
    }
  }
  if (leanKind) {
    const h = g.fungus.hyphaeOn(0);
    r.lean = {
      kind: leanKind,
      casts: lean.casts,
      first: lean.first,
      spent: lean.spent,
      choices: h?.markChoices ?? 0,
      veers: h?.markVeers ?? 0,
    };
  }
  if (feverKind) r.fever = { kind: feverKind, ...fever, losses: g.colonies.map((c) => c.losses) };
  if (feverMeasure) r.measure = feverMeasure.result(seconds);
  if (workerData.lastwalk) {
    r.walk = {
      site: workerData.lastwalk,
      ...walk,
      losses: g.colonies.map((c) => c.losses),
    };
    r.walkKept = r.bought.find((b) => b.endsWith(" lastwalk")) ?? null;
  }
  parentPort.postMessage(r);
}

/** The --fever-measure line: key=value tokens, one seed. */
function measureLine(m) {
  const f = (v) => (Number.isFinite(v) ? v.toFixed(2) : "nan");
  const parts = [];
  for (const [name, a] of Object.entries(m.arms)) {
    parts.push(
      `${name}[s=${a.secs.toFixed(0)} fightSec=${a.fightSec.toFixed(1)} kills=${a.kills} fightSecMin=${f((a.fightSec * 60) / a.secs)} killsMin=${f((a.kills * 60) / a.secs)} contacts=${a.contacts} attack=${a.attack} ignore=${a.ignore} withdraw=${a.withdraw} continue=${a.cont} alarmContacts=${a.alarm} alarmAttack=${a.alarmAttack} alarmIgnore=${a.alarmIgnore} alarmWithdraw=${a.alarmWithdraw}]`,
    );
  }
  const h = m.host;
  parts.push(
    `host[feverSec=${h.secs.toFixed(1)} contacts=${h.contacts} attack=${h.attack} ignore=${h.ignore} withdraw=${h.withdraw} continue=${h.cont} alarmContacts=${h.alarm} alarmAttack=${h.alarmAttack} fightSec=${h.fightSec.toFixed(2)} kills=${h.kills}]`,
  );
  return `  measure: ${parts.join(" ")}`;
}

/**
 * --fever-measure (ja-xolq.3.14): a read-only count through the combat observer hook, on colonies 0 and 1 (the whole of a one-world game).
 * Nothing it does reaches the game: the callbacks only add to counters. result(seconds) splits the run into the union of the 60 s after each cast and the rest.
 */
function feverMeasureProbe(g, castTimes, combatObservers) {
  const DT = 1 / 30;
  const ENEMY_PRESSURE = 0.5; // vocab.ts ENEMY: a fight is an ant under at least half an enemy of pressure
  const bins = new Map(); // whole second -> counts
  const counts = () => ({
    fightSec: 0,
    kills: 0,
    contacts: 0,
    attack: 0,
    ignore: 0,
    withdraw: 0,
    cont: 0,
    alarm: 0,
    alarmAttack: 0,
    alarmIgnore: 0,
    alarmWithdraw: 0,
  });
  const at = () => {
    const t = Math.max(0, Math.floor(g.time));
    let b = bins.get(t);
    if (!b) bins.set(t, (b = counts()));
    return b;
  };
  const host = { secs: 0, contacts: 0, attack: 0, ignore: 0, withdraw: 0, cont: 0, alarm: 0, alarmAttack: 0, fightSec: 0, kills: 0 };
  let lastTime = 0;
  const isHost = (q, ant) => {
    const fv = g.fevered;
    return fv !== null && fv.k === q && fv.i === ant;
  };
  g.colonies.forEach((c, q) => {
    if (q > 1) return;
    combatObservers.set(c, {
      contact(action, ant, sensed) {
        const b = at();
        const m = action.movement === "continue" ? "cont" : action.movement;
        b.contacts++;
        b[m]++;
        const alarmed = sensed.alarm !== "none";
        if (alarmed) {
          b.alarm++;
          if (m === "attack") b.alarmAttack++;
          if (m === "ignore") b.alarmIgnore++;
          if (m === "withdraw") b.alarmWithdraw++;
        }
        if (isHost(q, ant)) {
          host.contacts++;
          host[m]++;
          if (alarmed) {
            host.alarm++;
            if (m === "attack") host.alarmAttack++;
          }
        }
      },
      exposure(pressure, _allies, killed, ant) {
        const b = at();
        const fighting = pressure >= ENEMY_PRESSURE;
        if (fighting) b.fightSec += DT;
        if (killed) b.kills++;
        if (isHost(q, ant)) {
          if (fighting) host.fightSec += DT;
          if (killed) host.kills++;
        }
      },
    });
  });
  return {
    /** Called by the loop after each g.tick: the seconds a fever is in force, and how far the game has run. */
    afterTick(dt) {
      if (g.fevered !== null) host.secs += dt;
      lastTime = g.time;
    },
    result(seconds) {
      const covered = new Set();
      for (const t of castTimes) for (let s = Math.floor(t); s < Math.floor(t) + 60; s++) covered.add(s);
      const secs = () => ({ secs: 0, ...counts() });
      const arms = { all: secs(), in: secs(), out: secs() };
      const end = Math.floor(Math.min(seconds, lastTime));
      for (let s = 0; s < end; s++) {
        const b = bins.get(s);
        for (const a of [arms.all, covered.has(s) ? arms.in : arms.out]) {
          a.secs++;
          if (b) for (const k of Object.keys(b)) a[k] += b[k];
        }
      }
      return { arms, host, casts: castTimes.length };
    },
  };
}

/** One ledger line (--ledger): where the mass came from and went, and what the mycelium holds now. Reads only. */
function ledgerLine(g, at) {
  const e = g.fungus.evolution;
  const h = g.fungus.hyphaeOn(0);
  const l = e?.ledger ?? {
    free: 0,
    corpse: 0,
    litter: 0,
    spores: 0,
    cut: 0,
    knot: 0,
  };
  const n = (x) => Math.round(x);
  return `  ledger @${at} s: made free ${n(l.free)} corpse ${n(l.corpse)} litter ${n(l.litter)} · spent spores ${n(l.spores)} cuts ${n(l.cut)} knots ${n(l.knot)} · mass ${n(e?.mass ?? 0)} · hyphae ${h?.length ?? 0} cells, ${h?.tips.length ?? 0} tips`;
}

function fmt(t) {
  return t < 0 ? "never" : `${t} s`;
}

/** The probe's one line per seed (trafficProbe's result). */
function trafficLine(name, t) {
  const pc = (x) => `${(100 * x).toFixed(1)}%`;
  const bands = ["1", "2-3", "4-6"];
  return (
    `  traffic ${name} a quarter: ${t.tipSamples} tip samples over ${t.samples} samples · cells occupied by band ${bands.map((b, i) => `${b} ${pc(t.occupied[i])}`).join(", ")}` +
    ` · tips with none in band ${bands.map((b, i) => `${b} ${pc(t.empty[i])}`).join(", ")}` +
    ` · tips by occupied share of band 2-3, none / to 4% (one cell) / to 10% / more: ${t.levels.map(pc).join(" / ")}` +
    ` · sides differ within r 1 ${pc(t.differ[0])}, 2 ${pc(t.differ[1])}, 3 ${pc(t.differ[2])}` +
    ` · hyphae within r cells of an ant in the last 60 s, r 1 ${pc(t.near[0])}, 2 ${pc(t.near[1])}, 3 ${pc(t.near[2])}`
  );
}

/**
 * The traffic probe (ja-ogph.2): reads the game's ants and the plane's hyphae, changes nothing. `sample()` is called every 5 s
 * of game time; `result()` has the means over the samples taken while the plane had tips.
 */
async function trafficProbe(g) {
  const { CountGrid, occupancy } = await import("../../web/src/colony/battle.ts");
  const { cellKey, keyCell, hexDistance, nx, ny, discOffsets } = await import("../../web/src/colony/hex.ts");
  const { inBounds } = await import("../../web/src/colony/world.ts");
  const grids = g.colonies.map(() => new CountGrid());
  const bounds = g.colonies[0].layers[0].map;
  const inside = (x, y) => inBounds(bounds, x, y);
  const BANDS = [
    [1, 1],
    [2, 3],
    [4, 6],
  ];
  const count = (x, y) => grids.reduce((n, gr) => n + gr.get(x, y), 0);
  const recent = new Map();
  const make = () => ({
    samples: 0,
    tipSamples: 0,
    occ: [0, 0, 0],
    empty: [0, 0, 0],
    levels: [0, 0, 0, 0],
    sides: 0,
    differ: [0, 0, 0],
    near: [0, 0, 0],
    nearN: 0,
  });
  const phases = { before: make(), after: make() };
  let acc = phases.before;
  /** ants within r cells of (x, y), over every colony */
  const within = (x, y, r) => {
    const o = discOffsets(r)[y & 1];
    let n = 0;
    for (let k = 0; k < o.length; k += 2) if (inside(x + o[k], y + o[k + 1])) n += count(x + o[k], y + o[k + 1]);
    return n;
  };
  return {
    /** `after`: a quarter of the colony is infected (the progression's chapter), so the samples go to the second set */
    sample(after = false) {
      acc = after ? phases.after : phases.before;
      const h = g.fungus.hyphaeOn(0);
      if (!h || h.tips.length === 0) return;
      g.colonies.forEach((c, k) => occupancy(c, grids[k], 0));
      for (const gr of grids) {
        const st = gr.saveState();
        for (let k = 0; k < st.length; k += 3) recent.set(cellKey(st[k], st[k + 1]), g.time);
      }
      acc.samples++;
      const o = discOffsets(6);
      for (const t of h.tips) {
        acc.tipSamples++;
        const cells = [0, 0, 0];
        const occ = [0, 0, 0];
        const off = o[t.y & 1];
        for (let k = 0; k < off.length; k += 2) {
          const x = t.x + off[k];
          const y = t.y + off[k + 1];
          const d = hexDistance(t.x, t.y, x, y);
          const b = BANDS.findIndex(([lo, hi]) => d >= lo && d <= hi);
          if (b < 0 || !inside(x, y)) continue;
          cells[b]++;
          if (count(x, y) > 0) occ[b]++;
        }
        for (let b = 0; b < 3; b++) {
          const f = cells[b] ? occ[b] / cells[b] : 0;
          acc.occ[b] += f;
          if (occ[b] === 0) acc.empty[b]++;
          if (b === 1) acc.levels[f === 0 ? 0 : f <= 0.04 ? 1 : f <= 0.1 ? 2 : 3]++;
        }
        const sides = [-1, 1].map((d) => {
          const hd = (((t.heading + d) % 6) + 6) % 6;
          return [nx(t.x, t.y, hd), ny(t.y, hd)];
        });
        if (sides.every(([x, y]) => inside(x, y))) {
          acc.sides++;
          for (let r = 1; r <= 3; r++) if (within(...sides[0], r) !== within(...sides[1], r)) acc.differ[r - 1]++;
        }
      }
      // The share of hyphae within r cells (1, 2, 3) of a cell an ant stood on in the last 60 s.
      let hy = 0;
      const near = [0, 0, 0];
      const o3 = discOffsets(3);
      for (const key of h.parent.keys()) {
        const [x, y] = keyCell(key);
        hy++;
        const off = o3[y & 1];
        let least = 4;
        for (let k = 0; k < off.length; k += 2) {
          const seen = recent.get(cellKey(x + off[k], y + off[k + 1]));
          if (seen !== undefined && g.time - seen <= 60) least = Math.min(least, hexDistance(x, y, x + off[k], y + off[k + 1]));
        }
        for (let r = 1; r <= 3; r++) if (least <= r) near[r - 1]++;
      }
      if (hy) {
        for (let r = 0; r < 3; r++) acc.near[r] += near[r] / hy;
        acc.nearN++;
      }
    },
    result() {
      const one = (acc) => {
        if (acc.samples === 0) return null;
        const n = acc.tipSamples || 1;
        return {
          samples: acc.samples,
          tipSamples: acc.tipSamples,
          occupied: acc.occ.map((v) => v / n),
          empty: acc.empty.map((v) => v / n),
          levels: acc.levels.map((v) => v / n),
          differ: acc.differ.map((v) => v / (acc.sides || 1)),
          near: acc.near.map((v) => v / (acc.nearN || 1)),
        };
      };
      return { before: one(phases.before), after: one(phases.after) };
    },
  };
}

/**
 * The lichen probe (`--lichen`, ja-vlla.11.2): reads only. Which of the plane's rock cells a hypha cell has lain beside (an
 * alga film or a wild lichen would sit on such a cell, docs/lichen.md §1), when the first was, and the mutations earned a
 * minute over the game's last three minutes. It samples every 5 s, so "first touch" has that resolution and a shorter contact is
 * missed. The edge count is rock beside OPEN cells and the touched count rock beside any hypha cell: equal only while hyphae lie
 * on open ground (the plane's topsoil is read as open). `inBounds` holds on this finite plane; on an endless one (ja-vlla.11.10)
 * `touched` could exceed `edge`, so bound it first.
 */
async function lichenProbe(g, seconds) {
  const { rockAt, inBounds, OPEN, ROCK } = await import("../../web/src/colony/world.ts");
  const { keyCell, nx, ny } = await import("../../web/src/colony/hex.ts");
  const map = g.colonies[0].layers[0].map;
  const rock = (x, y) => inBounds(map, x, y) && rockAt(map, x, y) === ROCK;
  let edge = 0;
  for (let y = 0; y < map.size.h; y++)
    for (let x = map.x0; x < map.x0 + map.size.w; x++) {
      if (!rock(x, y)) continue;
      let open = false;
      for (let d = 0; d < 6 && !open; d++) {
        const [ax, ay] = [nx(x, y, d), ny(y, d)];
        open = inBounds(map, ax, ay) && rockAt(map, ax, ay) === OPEN;
      }
      if (open) edge++;
    }
  const touched = new Set();
  let first = -1;
  let lateFrom = null;
  return {
    sample() {
      const h = g.fungus.hyphaeOn(0);
      if (h)
        for (const k of h.parent.keys()) {
          const [x, y] = keyCell(k);
          for (let d = 0; d < 6; d++) {
            const [ax, ay] = [nx(x, y, d), ny(y, d)];
            if (!rock(ax, ay)) continue;
            touched.add(ax * 1e6 + ay);
            if (first < 0) first = Math.round(g.time);
          }
        }
      if (lateFrom === null && g.time >= seconds - 180) lateFrom = [g.time, g.fungus.evolution?.earned ?? 0];
    },
    result() {
      const late = lateFrom ? ((g.fungus.evolution?.earned ?? 0) - lateFrom[1]) / ((g.time - lateFrom[0]) / 60 || 1) : 0;
      return { touched: touched.size, edge, first, lateRate: late };
    },
  };
}

/** The deaths probe's line for one seed (deathsProbe's result), and one more for the hosts a player's Last walk took. */
function deathsLine(d) {
  const pc = (x) => `${Math.round(100 * x)}%`;
  const spread = (p) =>
    p.near
      ? `distance to the nearest hypha on the plane before the fungus rooted there: median ${p.median} cells, within 2 (the web's sight) ${pc(p.within2)}, over 6 ${pc(p.over6)}, farthest ${p.max}`
      : "no hyphae on the plane to measure from (run with --hyphae)";
  const fights = d.lost;
  const other = d.n - d.lost - d.taken.n;
  let out = `  deaths probe: ${d.n} host deaths (fight ${fights}, taken ${d.taken.n}, other ${other}): plane ${d.plane.n}, curtain ${d.curtain}; rooted at once ${d.rooted}, buried at the midden ${d.buried}; ${spread(d.plane)}`;
  if (d.taken.n > 0) out += `\n  taken hosts: ${d.taken.n} died; ${spread(d.taken)}`;
  return out;
}

/**
 * The deaths probe (`--deaths`, ja-xolq.1.3): reads only. It wraps each starting colony's `kill`, `onDie` and `onBury` to call the
 * original and record around it (the distance is taken before the original roots the fungus there), so the game's own order and random stream are untouched. A host is an ant with load >= INFECTED at
 * the moment its slot is cleared (its load and strain are still readable there). The nearest hypha is searched on the layer the ant
 * died on, at that moment; the hyphae the game has not grown yet (no --hyphae) give no distance.
 */
async function deathsProbe(g, takenIds = new Set()) {
  const { INFECTED } = await import("../../web/src/colony/fungus.ts");
  const { hexDistance, keyCell } = await import("../../web/src/colony/hex.ts");
  const { PLANE } = await import("../../web/src/colony/vocab.ts");
  const near = (layer, x, y) => {
    const h = g.fungus.hyphaeOn(layer);
    if (!h || h.parent.size === 0) return null;
    let best = Infinity;
    for (const k of h.parent.keys()) {
      const [hx, hy] = keyCell(k);
      const d = hexDistance(x, y, hx, hy);
      if (d < best) best = d;
    }
    return best;
  };
  const out = {
    n: 0,
    lost: 0,
    curtain: 0,
    rooted: 0,
    buried: 0,
    planeDist: [],
    planeNoHyphae: 0,
    takenDist: [],
    takenN: 0,
  };
  g.colonies.forEach((c, ci) => {
    let lost = true;
    const kill = c.kill.bind(c);
    c.kill = (i, l = true) => {
      lost = l;
      return kill(i, l);
    };
    const onDie = c.onDie;
    c.onDie = (i, layer, x, y) => {
      // Measured before the game's own onDie, which roots the fungus on this very cell (the distance would always be 0 after it).
      const host = c.load[i] >= INFECTED;
      const d = host && layer === PLANE ? near(layer, x, y) : null;
      if (onDie) onDie(i, layer, x, y);
      const wasTaken = takenIds.delete(`${ci}:${i}`); // a host a player's Last walk took (--lastwalk)
      if (!host) return;
      out.n++;
      if (lost) out.lost++;
      if (layer !== PLANE) return void out.curtain++;
      if (c.strain[i] === g.fungus.evolution?.strain) out.rooted++;
      if (wasTaken) {
        out.takenN++;
        if (d !== null) out.takenDist.push(d);
      }
      if (d === null) out.planeNoHyphae++;
      else if (!wasTaken) out.planeDist.push(d);
    };
    const onBury = c.onBury;
    c.onBury = (k, layer) => {
      if (onBury) onBury(k, layer);
      if (k.load >= INFECTED) out.buried++;
    };
  });
  return {
    result() {
      const spread = (xs, extra = 0) => {
        const d = [...xs].sort((p, q) => p - q);
        const share = (f) => (d.length ? d.filter(f).length / d.length : 0);
        return {
          n: d.length + extra,
          near: d.length > 0,
          median: d.length ? d[Math.floor(d.length / 2)] : 0,
          within2: share((x) => x <= 2),
          over6: share((x) => x > 6),
          max: d.length ? d[d.length - 1] : 0,
        };
      };
      return {
        n: out.n,
        lost: out.lost,
        curtain: out.curtain,
        rooted: out.rooted,
        buried: out.buried,
        // the hosts that were not taken (the fights' and the rest), and the hosts a player's Last walk took, apart
        plane: spread(out.planeDist, out.planeNoHyphae),
        taken: { ...spread(out.takenDist), n: out.takenN },
      };
    },
  };
}

/**
 * --corpses: from the times corpses were colonised, how many would be held at once under Commit (PRD §104). A hold is one cell's corpse from its colonising to +40 s
 * (a body that lands on a held cell joins it); it is ripe from +11 s. The player can open one each 20 s, so two in a hold's ripe time: three ripe at once is one too many.
 */
function corpseCrowd(log, seconds) {
  const RIPE = 11;
  const END = 40;
  const holds = [];
  const last = new Map();
  for (const e of log) {
    const k = `${e.layer}:${e.x},${e.y}`;
    const prev = last.get(k);
    if (prev !== undefined && e.t - prev < END) continue;
    last.set(k, e.t);
    holds.push(e.t);
  }
  let max = 0;
  let one = 0;
  let two = 0;
  let three = 0;
  let episodes = 0;
  let was = false;
  for (let t = 0; t <= seconds; t++) {
    let ripe = 0;
    for (const h of holds) if (t >= h + RIPE && t < h + END) ripe++;
    max = Math.max(max, ripe);
    if (ripe >= 1) one++;
    if (ripe >= 2) two++;
    if (ripe >= 3) three++;
    if (ripe >= 3 && !was) episodes++;
    was = ripe >= 3;
  }
  const inCrowd = holds.filter((h) => {
    for (let t = Math.ceil(h + RIPE); t < h + END; t++) if (holds.filter((o) => t >= o + RIPE && t < o + END).length >= 3) return true;
    return false;
  }).length;
  const first = holds.length ? Math.round(Math.min(...holds)) : -1;
  return `colonised ${log.length} times, ${holds.length} holds (first at ${first} s), most ripe at once ${max}, seconds with 1+ ripe ${one} (a by-hand opening needs one: at most one each 20 s of these), with 2+ ripe ${two}, with 3+ ripe ${three} in ${episodes} episodes, holds ever in a crowd of 3+ ${inCrowd}`;
}
