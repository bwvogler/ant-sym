import type { GuideEntry } from "./guide.ts";

// Codex links (docs/campaign.md, ja-xolq.7): one entry's text names another with `[[id]]` (or `[[id|words]]` to say it in its own words). The drawer shows an opened
// target as a link and a locked one as a silhouette with what it opens with, and each entry lists the entries that link to it. Pure: no state, no storage; what is
// opened is the drawer's to say.

export type Seg = { text: string } | { link: string; label: string | null };

const LINK = /\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g;

/** The text as plain pieces and links, in order. */
export function parseLinks(text: string): Seg[] {
  const out: Seg[] = [];
  let at = 0;
  for (const m of text.matchAll(LINK)) {
    if (m.index > at) out.push({ text: text.slice(at, m.index) });
    out.push({ link: m[1]!, label: m[2] ?? null });
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push({ text: text.slice(at) });
  return out;
}

/** The ids an entry's three parts link to, each once, in order of first mention. */
export function linkTargets(e: Pick<GuideEntry, "onScreen" | "realAnts" | "inGame">): string[] {
  const ids = new Set<string>();
  for (const part of [e.onScreen, e.realAnts, e.inGame]) for (const s of parseLinks(part)) if ("link" in s) ids.add(s.link);
  return [...ids];
}

/** The entries that link to `id` ("Linked from"), in guide order. */
export function linksHere<E extends GuideEntry>(entries: readonly E[], id: string): E[] {
  return entries.filter((e) => e.id !== id && linkTargets(e).includes(id));
}

/** The text without its link marks: the words a link shows, for a place that cannot link (a title, a test). */
export function plain(text: string, title: (id: string) => string): string {
  return parseLinks(text)
    .map((s) => ("text" in s ? s.text : (s.label ?? title(s.link))))
    .join("");
}
