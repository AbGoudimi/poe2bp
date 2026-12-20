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
- Import troop roster screenshots or use **Edit troop roster** to enter your total owned troops. Overlapping screenshots keep the first total for each troop type. The planner ranks deployments using the saved counts, Required Power, and siege constraints. **Safe** prioritizes lower-risk matchups. **Aggressive** prioritizes counters and offense.
- Choose **Power Fit** and drag **Extra Power** from 0% to 100% above Required Power. At 0% the target is the battle requirement. At 100% it doubles. The target rounds up to a whole number and the browser remembers the percentage. Power Fit uses partial stacks and can leave slots empty to reach the lowest possible Power at or above the target. At that total, it favors a solo siege defender that can hold, lane coverage, direct and tactical counters, fewer risks, then combat score. Check the displayed counts before deploying. A small counter stack can still take heavy losses.
- Once you pick a formation, select **Track this deployment** before the fight and deploy the displayed stacks. After the fight, select **Update after fight** and paste a screenshot of the full army tray. Review the survivors in each slot, then select **Apply losses**. If you own 100 troops, deploy 40, and 25 survive, 85 remain in your roster.
- Your roster and any tracked deployment are saved in this browser. For the next fight, import the new enemy panel. **Clear battle** clears the enemy lineup, Power readings, and siege setting. **Restore sample** reloads the Enslavement Quarry enemy lineup. Imported screenshots are processed on your device.
- **Clear saved troops** removes the saved roster and any tracked deployment after you confirm.

## Enemy forces

Open **Enemy forces** or click a troop on the Formation board. The codex lists current opponents first and includes all 77 published combat troop types. **Deal** and **Take** compare per-hit modifiers in both directions. Matchups use one troop of each type and do not depend on owned quantities. Tactical options can depend on placement or support. Veteran and Elite listings use regular base stats because rank bonuses are unverified.

## Scope

The reader uses the in-game samples in `public/samples` to calibrate portraits. Other troops use reference images from Vaal Tools in `public/portraits.json` with a source URL per portrait. Reference-only matches are always flagged for review. The reader finds count plaques, estimates spacing, locates the row labels and Power icon, compares portraits and classifies number glyphs. It is designed for the supplied English UI at native size. Changed UI scale, different fonts, compression, incomplete panels, veteran badges, short partial rows or unfamiliar portraits can cause errors or missed cards. Review every import. The planner uses bundled English OCR for the title banner and defaults to **New battle** when the title is missing or unclear. You can edit the name in the review dialog.

## Data and scoring

The [local dataset](public/data.json) records the 1.0.0 reference snapshot from 2026-12-14. [Vaal Tools](https://vaal.tools/mechanics/conquerors-of-wraeclast/) is the primary source for names, tags, descriptions, regular stats, traits and defences. [PoE2DB](https://poe2db.tw/us/Conquerors_of_Wraeclast_league) checks stats and explicit effects. [TH.GL](https://pathofexile2.th.gl/guides/all-army-troops) checks tags, descriptions and defences. Factionless, None and Unaligned are equivalent here. Source links and PoE2DB glossary URLs for Adjacent, Aligned and Inspired are in the dataset. Empty lists mean no entry listed. Null fields indicate an unknown limit, missing magnitude or effect without a scoring rule.

The codex flags 27 entries for source discrepancies, omitted traits or a tag that contradicts the description. The disputed Wardrum effect is disabled. To rebuild the dataset for this snapshot, save the three source pages under `research/` as `vaal.html`, `db.html` and `th.html`, then run `node research/build.mjs`. Inspect changes and revalidate every effect before adopting another patch. The image pack is reused unless the original thumbnails named by `research/images.json` are present as `research/refs/<id>.webp`. The app itself reads only local files under `public/`.

## Verification

Run `node --test`. The suite decodes the PNG fixtures, checks identities and counts, tests changed pixels and crops, and verifies siege and Power readings from Garrisoned Estate. It also checks the 1,865 Power tray, overlapping reserve imports, legal placements, stack limits, impossible requirements, isolated trait effects, enemy matchups, reserve substitutions, strategy changes, mirrored siege layouts and seven-slot Power limits.
