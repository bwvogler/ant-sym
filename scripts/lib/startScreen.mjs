// The start screen's ants, colony size and world sit under "More options" (PRD §94, ja-77si.11): a script that sets either opens them first. Shared by the e2e guards and
// the screenshot tool so a change to the screen is made in one place.

/** Open the start screen's "More options" if they are closed. */
async function openOptions(page) {
  const summary = page.getByText(/^More options/);
  if (await page.getByLabel("world seed").isVisible()) return;
  await summary.click();
  await page.getByLabel("world seed").waitFor({ timeout: 3000 });
}

/** Type the world's seed on the start screen. */
export async function setSeed(page, seed) {
  await openOptions(page);
  await page.getByLabel("world seed").fill(String(seed));
}

/** Choose the ants' species (a Species id) on the start screen. */
export async function setSpecies(page, id) {
  await openOptions(page);
  await page.getByRole("combobox", { name: "species" }).selectOption(id);
}

/** Choose the colony size (ants a colony, one of ui/colonyScale.ts) on the start screen. */
export async function setColonySize(page, ants) {
  await openOptions(page);
  await page.getByLabel("colony size").selectOption(String(ants));
}
