# The page in views: an audit of what the player sees (2026-11-29)

The owner asked for a clearer page (2026-11-29). The player should see what play needs. Tools meant for other kinds of play (research, building, debugging) should be tucked away. Nothing the fungus can't sense should show, except on the alternative screens.

This note is the audit behind PRD §94 and epic `ja-77si`. It is design, not biology. The rules it applies are already the owner's:
- PRD §69: the map fills the screen, and depth is tucked away.
- PRD §89: the player sees only what its organisms sense. The Lab and the dev hook are omniscient.

## How it was read

- Main at `5eaba050` was run from a scratch copy with no Jev key.
- About 25 screenshots were taken at 1440×900 and 390×844: the start screen, the tutorial's first card, the HUD after a minute, every rail drawer, every Lab tab, the view below, the lens, a followed ant and a phone.
- Three read-throughs of the code covered:
  - the inventory of every panel;
  - every readout against the fog;
  - the PRD's page decisions and the open beads.

## What the player sees that the fungus doesn't sense

| Surface | Shows | Sensed? | Fix | Bead |
|---|---|---|---|---|
| **Colonies drawer** (rail; `Colonies` in `ui/LabCards.tsx`) | Every colony's row, live: ants/cap, food home, lost, born, queen and brood, dug, stance. Food summed over all colonies. Global mode counts. "mode choices / s" and "situations seen". In the screenshot: "Ink 683 / 900" for a colony no host had met. | no | leaves the rail; The fungus drawer gains a row per known colony; the full table goes to a Lab tab | `ja-77si.1`, `ja-1ypq.11` |
| **Queen-flight toasts and pause** (`useFlight.ts`, `flight.ts`) | "A new queen flew from X…" and a paused game, for every colony | no | a toast only for a known colony; a pause only when the pen opens | `ja-77si.1` |
| **The followed ant's card** (`AntCard.tsx`) | For any ant in sight: fatigue, patience, (x, y), "Jev's cached answer under its colony's doctrine", draw percentages, steering, "why?". This holds even when that colony's doctrine is "closed to you". | partly: following needs a live cell; the internals are not sensed | a host shows its fungal section; a non-host shows colony, doing, carrying; the rest only with the Lab open | `ja-77si.1` |
| **Hole badge** (`badges.ts`, `field/overlays.ts`) | The queen's state at a live hole of a colony with no host | no | name only until a host is inside | `ja-77si.1` |
| **The aim's "?" and the card's "why?"** (`learn.ts`) | Open the Lab's Policy tab | the Lab is omniscient by design; a player link drops into it unasked | the aim's "?" opens a Codex entry; "why?" is Lab-only | `ja-77si.2` |
| **Codex nest tab** (`nest.ts`) | The whole map's chamber table while any host is in the colony | partly | only chambers a host has been in | `ja-77si.5` |
| **Minimap** (`field/minimap.ts`) | A remembered nest coloured by its live odour | small leak | its remembered colour | `ja-77si.6` |
| **Lens** (`lens.ts`) | Spores and hyphae read live in remembered cells | small leak | the remembered state | `ja-77si.7` |

The map stays fogged while the Lab beside it is not. The two views say different things at once.

## Developer and research text in play

- **The fungus drawer:**
  - "The aim is locked: JEV_API_KEY is not set in the server's environment…".
  - "≈ N tokens per situation asked", also in the aim bar's tooltip.
- **The start screen:** the species blurb names doc file paths.
- **The followed ant's card:** "Last cached … decision", "by Jev's cached answer under its colony's doctrine".

## Clarity bugs

- **The goal line goes back.** `chapterOf` (`colony/chapters.ts`) returns "2. Your spores lie by the … hole" whenever the landing colony has no host. That happens often early on, when the first hosts are groomed clean. Each flip floats a toast. One screenshot had "3. Spread… ×2" and "2. Your spores… ×2" on the map together.
- **Notices come in floods.**
  - A start without the tutorial floats three toasts at once: the goal, the field guide and the mutations.
  - The Codex unlocked 28 of 31 entries in two minutes, with a badge of 15.

## Layout

- **The rail** is seven pixel icons with no labels: Builder, The fungus, Mutations, Colonies, Saved games, Codex, Settings.
  - Two of them look like ants.
  - The children's builder sits at the top of the player's rail.
- **New world and Restart** are only in the Lab's World tab.
- **Duplicates:**
  - Speed can be set in five places, one of them a Lab slider.
  - Trails are toggled in both Settings and the Lab.
  - The clock shows three or four times.
  - Infection shows four times.
- **The map's three shades** (live, remembered, unknown) have no key. The lens explains them one cell at a time.

## The views (owner, 2026-11-29)

| View | For | Fog | Entry |
|---|---|---|---|
| Play (default) | the fungus player | on: only sensed things, known colonies only | Start |
| Codex (a drawer in Play) | the player learning | on | rail |
| Lab | researcher, curious player | off, with a banner | `l`, palette, Menu |
| Builder | young children | off (PRD §73) | Menu, start screen |

A player-facing link never opens the Lab unasked.

The rail becomes **The fungus, Mutations, Codex, Menu**. The Menu holds:
- Save and Load
- New game and Restart
- Settings
- Builder mode
- Lab mode
- Keyboard shortcuts
- About

The build order and checks are in PRD §94.
