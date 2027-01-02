# POE2 Battle Planner (POE2BP)

This is an unofficial, independently developed fan project. It is not affiliated with, endorsed by, or sponsored by the original game developer. All third-party trademarks and assets belong to their respective owners.

Troop matchups are estimates based on community data and documented assumptions. Review detected enemies and stack counts before deploying.

Run `node server.mjs` in this directory with Node.js 20 or newer. Open [the planner](http://127.0.0.1:4187/). No installation, accounts, remote calls or API keys are needed. The server binds to 127.0.0.1. Set `$env:PORT` to choose a different port. Press Ctrl+C in the running terminal to stop the server.

## GitHub Pages

Push the project to a GitHub repository. In the repository, open **Settings → Pages** and select **GitHub Actions** as the source. Run **Deploy to GitHub Pages** from the Actions tab for the first deployment. Later pushes to the default branch deploy automatically after the tests pass.

The workflow publishes only `public/`. The hosted app runs entirely in the browser. Screenshots and saved enemy lineups stay in that browser, and the hosted site starts with its own storage separate from localhost.

## Formation

- Paste, drop, or choose an enemy screenshot. Include the title banner, right-hand row labels and full requirements section to import the battle name, Power values and siege requirement.
- Review each portrait and count before saving. Use **Edit lineup** to correct troop identities, swap positions, or enter either Power value manually.
- Import troop roster screenshots or use **Edit troop roster** to enter your total owned troops. Overlap screenshots so each card appears with its top border and count visible at least once. The reader skips clipped portraits and merges matching counts. Review conflicting counts or keep them as separate ranks.
- New screenshots add to the saved roster. To replace an outdated roster, choose **Edit troop roster** → **Clear draft** → **Add screenshots**. Import all reserve pages, review the totals, then choose **Confirm & plan**.
- The planner ranks deployments using the saved counts, Required Power, and siege constraints. **Safe** covers as many enemy lanes as possible, then minimizes estimated Life needed in the weakest lane, then the next weakest, before comparing matchup risks and counters. It budgets at least one opening volley against each exposed stack. At 100% or more, plan to help that lane. These estimates assume equal attack rates and full stack damage. **Aggressive** prioritizes counters and offense.
- Choose **Power Fit** and drag **Extra Power** from 0% to 100% above Required Power. At 0% the target is the battle requirement. At 100% it doubles. The target rounds up to a whole number and the browser remembers the percentage. The first plan uses the lowest attainable Power at or above target, allowing partial stacks and empty slots. At that total, it requires a solo siege hold when possible and uses Safe’s weakest-lane ranking. It can move Power between stacks to protect threatened lanes. Check the displayed counts before deploying.
- Once you pick a formation, select **Track this deployment** before the fight and deploy the displayed stacks. After the fight, select **Update after fight** and paste a screenshot of the full army tray. Review the survivors in each slot, then select **Apply losses**. If you own 100 troops, deploy 40, and 25 survive, 85 remain in your roster.
- Your roster and any tracked deployment are saved in this browser. For the next fight, import the new enemy panel. **Clear battle** clears the enemy lineup, Power readings, and siege setting. **Restore sample** reloads the Enslavement Quarry enemy lineup. Imported screenshots are processed on your device.
- **Clear saved troops** removes the saved roster and any tracked deployment after you confirm.

## Temple farming

- Open **Temple** and start a named session. Run 1 is created automatically. Choose **New run** after each clear and select any earlier run to review or edit it.
- Keep your currency in the bag between runs. If you already have currency before Run 1, record it under **Starting inventory**. Otherwise the session starts at zero.
- After each run, select **Inventory** and paste, drop or choose a PNG, JPEG or WebP screenshot. Crop to the entire 12 × 5 inventory grid, including its borders. Enter or correct full stack counts. The reader adds matching stacks in each image and keeps the highest total per currency across images in a run. Manual additions fill in missed stacks.
- **Gained this run** shows increases over earlier counts. With 2 Divine Orbs at the start, 5 after Run 1 and 7 after Run 2, the gains are 3 and 2, for 5 in the session. A missing or lower count keeps the earlier high. If you skip a screenshot, the next recorded run includes any gains since the last reading. Correct earlier readings to recalculate all later gains.
- Choose a league when starting a session to load estimated exchange rates, or choose **Manual only**. Each session saves its own price snapshot. Open **Exchange rates → Refresh prices → Save rates** to revalue existing runs, including sessions created before automatic pricing. Check the snapshot date and thin market indicators.
- Enter a trade ratio to override an estimate. For example, if 200 Exalted Orbs trade for 1 Divine Orb, enter 200 units and 1 Divine. A gain of 50 Exalted Orbs adds 0.25 div. Clear units to return to the market estimate. Divine Orbs always count at face value. Unpriced currencies are excluded and flagged. A new session copies manual overrides.
- [Price data from POE 2 Economy](https://poe2economy.com/). Automatic pricing checks the project's public price cache on GitHub. Screenshots, counts and session information stay local. If the cache is unavailable, the tracker uses the newest matching saved or bundled snapshot.
- Review names and counts against the thumbnails. Source #1 · A1 means the first screenshot, top left slot. Gold labels mark uncertain results. Name an unidentified stack to include it in totals, use **Add currency** for missed drops, or remove incorrect rows. Removing an inventory image also removes its associated entries.
- Select **Temple** inside the run to save layout screenshots. Click any saved image to enlarge it. **Full session** keeps an independent end-of-session inventory and layout for comparison. Session totals sum only the individual runs, grouped by currency and tier.
- The tracker uses this browser's IndexedDB, shared across planner profiles. Profile JSON backups exclude temple data. Clearing site data removes the sessions and screenshots.

The inventory reader compares the grid against 12 × 12 RGB samples from [PoE2DB currency](https://poe2db.tw/us/Currency) and [Atziri's Temple exchange items](https://poe2db.tw/us/Currency_Exchange). The samples and source URLs live in `public/currency.json`. `public/currency.mjs` handles grid detection, matching, stack digits and tier labels. The initial reader covers common currency and temple drops. Other items, unfamiliar fonts, compression, different layouts or cropped slots can produce missed or incorrect results.

## Enemy forces

Open **Enemy forces** or click a troop on the Formation board. The codex lists current opponents first and includes all 77 published combat troop types. **Deal** and **Take** compare per-hit modifiers in both directions. Matchups use one troop of each type and do not depend on owned quantities. Tactical options can depend on placement or support. Veteran and Elite Power use ×1.5 and ×2. Fractional totals are kept exact pending verification of game rounding. Life and Damage use regular base estimates. The owned filter applies exclusions, limits and reserved counts.

## Planning and profiles

- Choose **Try demo** to use the sample army without touching saved rosters. **Return to profile** leaves the isolated demo.
- Use **Power Fit settings** for an absolute target, a percentage of Enemy Power, a minimum free stack size or a ceiling. When the closest plan needs assistance, Power Fit can preview a separate reinforcement within 10% of target that brings every lane below 100%. A positive **Try up to** amount replaces this allowance and also samples its midpoint and upper bound. Previews must improve lane safety and clear the enemy in the attrition simulation without increasing estimated battlefield losses. The planner favors the cheapest rescue found, then lower pressure if no rescue fits. The ceiling always applies. The search is approximate and no preview is selected automatically.
- **Preserve** minimizes estimated opening pressure. **Flank** concentrates on two columns and keeps the siege defender where needed. The player must assist open lanes. Compare the six options with **Compare strategies**.
- **Adjust formation** pins, swaps and resizes stacks. Keep quantities protect troops from automatic deployment. Split mode assumes the game permits the selected deployment. Check manually. Click a friendly stack for its first target, support range and an alternative. **Tray view** shows the in-game order.
- **Attack timing** follows the observed opening on both sides. Ranged stacks fire immediately, and a living front stack shields ranged troops behind it. Melee takes an estimated 0.5 attack cycles to engage plus 0.25 for each rear rank crossed. Shield breaking starts at contact. The timings are modeling assumptions.
- **Simulate** models proportional losses, recalculates support on defeat and retargets after a lane clears. Melee takes another estimated 0.5 cycles to switch lanes. When every lane projects a hold at the same budget, Safe and Power Fit favor a simulated clear over a wipeout. The simulation excludes player actions and never changes the roster.
- **Journal** records the model and patch with actual outcomes. Retry and Abandon leave counts unchanged. Supply and Gold fields are optional. Use **Castle** to choose Atlas or Bastion costs, override prices by rank and patch and check seven-slot capacity. Estimates use listed base prices where no override exists.
- **Profiles** separates characters by league and faction. Restore JSON as additional profiles. CSV exports journal summaries. The v2 save migrates the previous quarry-v1.2 record and omits screenshot crops. Browser storage has a quota. Export backups before clearing it or changing sites.
- **Undo last losses** restores the previous deployment and removes its journal event while the roster is unchanged. The next tracked deployment replaces the undo point. Check the permanent loss preview for Undying and Martyr. Override deductions to match the in-game roster when needed.

## Scope

The reader uses the in-game samples in `public/samples` to calibrate portraits. Other troops use reference images from Vaal Tools in `public/portraits.json` with a source URL per portrait. Reference-only matches are always flagged for review. The reader finds count plaques, estimates spacing, locates the row labels and Power icon, compares portraits and classifies number glyphs. It is designed for the supplied English UI at native size. Changed UI scale, different fonts, compression, incomplete panels, veteran badges, short partial rows or unfamiliar portraits can cause errors or missed cards. Review every import. Border signatures from confirmed ranks can suggest ranks on future imports. These are provisional and depend on scale. No labeled in-game rank badges were supplied. Check the provisional siege slot and column mapping in the editor. The planner uses bundled English OCR for the title banner and defaults to **New battle** when the title is missing or unclear. You can edit the name in the review dialog.

## Data and scoring

The [local dataset](public/data.json) records the 1.0.0 reference snapshot from 2026-12-14. [Vaal Tools](https://vaal.tools/mechanics/conquerors-of-wraeclast/) is the primary source for names, tags, descriptions, regular stats, traits and defences. [PoE2DB](https://poe2db.tw/us/Conquerors_of_Wraeclast_league) checks stats and explicit effects. [TH.GL](https://pathofexile2.th.gl/guides/all-army-troops) checks tags, descriptions and defences. Factionless, None and Unaligned are equivalent here. Source links and PoE2DB glossary URLs for Adjacent, Aligned and Inspired are in the dataset. Empty lists mean no entry listed. Null fields indicate an unknown limit, missing magnitude or effect without a scoring rule.

The original 27 discrepancies remain visible. The [patch overlay](public/patch.json) applies the December 21 review of PoE2DB regular stats and reference costs. The current model uses Wardrum inspiration, Seraph Endurance and friendly-only Vampiric. It excludes description-only Gemling Sniper rear targeting. Compare the [1.0.0b](https://poe2db.tw/us/Version_1.0.0B) and [1.0.0c](https://poe2db.tw/us/Version_1.0.0C) notes. Price and trait conflicts still require in-game verification.

Run `npm run patch:diff` after editing the overlay or `node research/diff.mjs previous.json next.json` to compare two overlays. See [the generated report](public/changes.json). Use `npm run calibrate` when replacing any calibration screenshot. Only precomputed thumbnails are needed at startup. Recognition loads calibration and OCR on demand.

To rebuild the dataset for this snapshot, save the three source pages under `research/` as `vaal.html`, `db.html` and `th.html`, then run `node research/build.mjs`. Inspect changes and revalidate every effect before adopting another patch. The image pack is reused unless the original thumbnails named by `research/images.json` are present as `research/refs/<id>.webp`. The app itself reads only local files under `public/`.

## Verification

Run `node --test`. The suite decodes the PNG fixtures, checks identities and counts, tests changed pixels and crops, and verifies siege and Power readings from Garrisoned Estate. It also checks the 1,865 Power tray, overlapping reserve imports, legal placements, stack limits, impossible requirements, isolated trait effects, enemy matchups, reserve substitutions, strategy changes, mirrored siege layouts and seven-slot Power limits.

Run `npm ci` and `npx playwright install chromium` for browser checks, then `npm run test:browser`. On Windows the checks default to installed Chrome. Set BROWSER_CHANNEL to choose a channel. THROTTLE=1 enables 4× CPU throttling. Tests spawn a temporary server on loopback port 4198, overridable with TEST_PORT. CHECK_LAYOUT=1 writes desktop and narrow screenshots to node_modules for local visual review. Pull requests run both suites. The Pages workflow reruns both before deployment.
