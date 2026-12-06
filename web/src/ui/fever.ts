import { FEVER_KINDS, type FeverKind, type Game } from "../colony/index.ts";
import { persisted } from "./storage.ts";

// The Fever control on the followed ant's card (docs/fever.md, PRD §106; ja-xolq.3.3). Pure: what the control says and whether it can be pressed,
// from the game, so `node --test` covers it; the card draws it and the page presses it (Game.fever).

/** What each kind is called on the card, what it does to the host, and the ring's colour key on the map (field/marks.ts drawFever). */
export const FEVER_TEXT: Record<FeverKind, { label: string; hint: string; tag: string }> = {
  strangers: {
    label: "blur strangers",
    hint: "It takes ants of other colonies for nestmates more readily, as far as the fungus reaches into recognition.",
    tag: "strangers blurred",
  },
  lost: {
    label: "lose the food trail",
    hint: "It smells the food trail less, as far as the fungus reaches into its senses, and strays from it.",
    tag: "lost",
  },
  trail: {
    label: "cling to the food trail",
    hint: "It smells the food trail more strongly, as far as the fungus reaches into its senses, and keeps to it.",
    tag: "on the trail",
  },
  hush: {
    label: "hush its alarm",
    hint: "It smells alarm less, as far as the fungus reaches into its senses, and is slower to answer it.",
    tag: "hushed",
  },
};

/** What the card shows for ant `i` of colony `k`. Nothing before the upgrade is kept (the player cannot see ahead). */
export interface FeverState {
  show: boolean;
  label: string;
  /** why it cannot be fevered now; null when it can be, or when it is fevered already */
  why: string | null;
  /** greyed and said so to assistive tech (aria-disabled): it stays pressable, so a press says why in a notice */
  disabled: boolean;
  /** the button's tooltip: the reason, or what the kind does, or that the host is fevered */
  hint: string;
}

const HIDDEN: FeverState = { show: false, label: "", why: null, disabled: true, hint: "" };

export function feverState(game: Game, k: number, i: number, kind: FeverKind): FeverState {
  if (!game.feverKept || !game.colonies[k]) return HIDDEN;
  const now = game.fevered;
  if (now && now.k === k && now.i === i) {
    const left = Math.max(0, Math.ceil(now.until - game.time));
    return {
      show: true,
      label: `Fevered: ${FEVER_TEXT[now.kind].tag} (${left} s)`,
      why: null,
      disabled: true,
      hint: `This host's senses are bent: ${FEVER_TEXT[now.kind].hint}`,
    };
  }
  const why = game.whyNotFever(k, i, kind);
  return { show: true, label: "Fever", why, disabled: why !== null, hint: why ?? FEVER_TEXT[kind].hint };
}

/** The notice after a press: what was refused and why, or what the fever does. */
export function feverNotice(i: number, kind: FeverKind, why: string | null): { text: string; kind: "info" | "good" } {
  return why === null
    ? { text: `Ant #${i} is fevered for a few seconds: ${FEVER_TEXT[kind].hint}`, kind: "good" }
    : { text: `Ant #${i} can't be fevered: ${why}.`, kind: "info" };
}

const KIND_KEY = "jev-ants:fever-kind";

/** The kind the player chose last time in this browser; the trail kind where none was (assay A's strongest, PRD §106). */
export function loadFeverKind(): FeverKind {
  const v = persisted(KIND_KEY).get();
  return FEVER_KINDS.find((x) => x === v) ?? "trail";
}

export function saveFeverKind(kind: FeverKind): void {
  persisted(KIND_KEY).set(kind);
}
