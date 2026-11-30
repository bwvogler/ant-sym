// What the followed ant's card shows (PRD §94, ja-77si.1). In play the card says only what the fungus senses: of a host, what it is doing and
// carrying, the situation it perceives and what the fungus does in it; of an ant it is not in, what anyone watching sees. The ant's insides
// (fatigue, patience, energy, its place in numbers) and where its choices came from (Jev's cached answer, the draw, the steering, "why?") are
// the Lab's: shown only while the Lab is open, the screen that sees everything. Pure, so `node --test` covers it.

export interface AntCardView {
  /** time out, fatigue and patience, energy and hunger, (x, y), the cached decisions, a non-host's resistance */
  internals: boolean;
  /** who chose: "by Jev's cached answer…", the probabilities drawn from, the steering, and the "why?" links into the Lab */
  provenance: boolean;
  /** the situation the ant last perceived, and the mode it chose */
  situation: boolean;
  /** the fungus's section: what it senses in its host and what it pulls */
  fungal: boolean;
  /** a line in place of what is not shown, or null */
  note: string | null;
}

/** The card's parts for an ant that is (`host`) or is not one of the fungus's hosts, in play or with the Lab open (`full`). */
export function antCardView(host: boolean, full: boolean): AntCardView {
  if (full) return { internals: true, provenance: true, situation: true, fungal: true, note: null };
  if (host) return { internals: false, provenance: false, situation: true, fungal: true, note: null };
  return {
    internals: false,
    provenance: false,
    situation: false,
    fungal: false,
    note: "Not one of your hosts: the fungus senses nothing inside it. The Lab (l) shows every ant's insides.",
  };
}
