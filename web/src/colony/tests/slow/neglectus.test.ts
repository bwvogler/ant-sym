import { test } from "node:test";
import assert from "node:assert/strict";
import {
  N3_DISTANCES,
  N3_TRIALS,
  classN3,
  neglectusDisinfection,
  neglectusImmunisation,
  neglectusTolerance,
  runAssay,
} from "../../experiment.ts";

// The invasive garden ant's assays (ja-e668.2, PRD §64.2): landed before the species, so today they measure the generic ant, which fails
// each. N2 measures the pupae catching the fungus (ja-gb3t.6) and waits for the nurses' cull; N4 has no assay yet: no colony buds.

test(
  "N1 a sick nestmate's fungus spreads thin through its nestmates",
  { todo: "ja-e668.4: contact passes load freely (every nestmate carries about as much as the exposed ant, seeds 1-10)" },
  () => {
    for (const seed of [1, 2]) {
      const m = runAssay(neglectusImmunisation, seed).metrics;
      assert.equal(m.pass, 1, `seed ${seed}: carriers ${m.carriers}, exposedRatio ${m.exposedRatio}`);
    }
  },
);

// Without the cull a median 66-67 % of infected pupae of known fate sporulate (PUPA_DEATH 0.08, seeds 1-20, PRD §97); Pull et al. 2018's cut of about 95 % leaves 3 %.
test(
  "N2 infected pupae are destroyed before they sporulate",
  {
    todo: "ja-gb3t.6: pupae catch the fungus, nurses do not cull them yet (about 66 % of infected pupae of known fate sporulate, seeds 1-20)",
  },
  () => {
    for (const seed of [1, 2]) {
      const m = runAssay(neglectusDisinfection, seed).metrics;
      assert.ok(m.sporulated! <= 0.65 * 0.05, `seed ${seed}: sporulated ${m.sporulated}, culled ${m.culled}`);
    }
  },
);

test(
  "N3 colonies fight in proportion to how unalike they smell: most distances mixed over their trials, rising with distance",
  {
    skip: "ja-e668.10: recognition is a step at the tolerance (PRD §64.2, seeds 1-40); 40 games, 7-12 min: turned on with the graded rule",
  },
  () => {
    const runs = [];
    for (let seed = 1; seed <= N3_DISTANCES.length * N3_TRIALS; seed++) runs.push(runAssay(neglectusTolerance, seed).metrics);
    const c = classN3(runs as { distance: number; meetings: number; fought: number }[]);
    assert.ok(c.mixed >= 0.5, `mixed ${c.mixed} (Ugelvig et al. 2008: 67 %)`);
    const classes = [...c.byDistance.values()];
    for (let k = 1; k < classes.length; k++)
      assert.ok(classes[k]! >= classes[k - 1]! || classes[k]! === 1, "aggression rises with distance");
  },
);

test("N4 a crowded colony with several queens buds within its network", { todo: "ja-e668.6: no colony buds yet" }, () => {
  assert.fail("no assay until budding exists (ja-e668.6, on ja-8fd.1)");
});
