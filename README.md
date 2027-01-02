# Atlas Forge · PoE 2 Endgame Tools

One GitHub Pages site, fourteen searchable destinations. The home page routes to the crafting workbench, farming strategies, profit tracker, market, Battle Planner, troop codex, enemy forces, castle, temple farming, journal and army profiles.

Choose **Temple** in the main navigation to open [Temple farming](planner/README.md#temple-farming) at `temple/`. Filter sessions by date, check farming times, Divine Orb earnings and Vaal Infuser odds, or select a session to see its runs. Click **Start run** and add an inventory screenshot to finish that run. **End session** closes the session. Old `#temple` and `battles/#temple` links redirect to the new page. Temple data stays in this browser and is excluded from profile backups.

[Price data from POE 2 Economy](https://poe2economy.com/). The **Cache Temple exchange rates** workflow checks the [public price files](https://poe2economy.com/developers/) hourly and publishes tracked currency quotes on the separate `temple-prices` branch when prices change. The tracker fetches that snapshot, with a bundled fallback. Sessions keep their snapshot until refreshed. Prices reflect completed trades and can lag the game.

## Run the combined website

Extract the source archive and run `npm start` in the folder containing package.json with Node 24. No dependency download is needed for this preview. Visit http://127.0.0.1:4187/ and stop with Ctrl+C. If that port is in use, set PORT to another free port. Opening index.html directly does not support the planner's JSON, module worker and OCR requests.

- Run `npm test` for both projects and the integration tests. This also works without npm install.
- Run `npm run build:static` for the standalone static files in dist/. The separate Pages archive contains these same files. Serve them at a site root or a GitHub Pages project subdirectory, preserving battles/, temple/ and all file paths.
- For Nuxt development, run `npm install` then `npm run dev`. For a Nuxt static build use `npm run generate` then `npm run preview`. Set NUXT_APP_BASE_URL to /repository-name/ for a manual project-site build. The workflow sets it from GitHub Pages. The generated Nuxt output is .output/public/.
- The static and Nuxt builds use the same app template, local assets, navigation registry and client modules. The standalone route skips Nuxt hydration. Run `node tests/smoke.mjs dist` or `node tests/smoke.mjs .output/public` with Chrome installed. Set CHROME to the executable path if needed. SITE_PATH must match the generated base URL, including both slashes.

## Hosting

For Nuxt with GitHub Actions, put the extracted source at the repository root including .github/workflows/pages.yml. Set Pages to GitHub Actions and run Verify and deploy Atlas Forge. Pushes to main also run the workflow. It tests, builds, checks both sections with Chrome, then deploys. No persistent server service is used. The root lockfile still needs a successful online install. Commit the resulting lockfile and switch to npm ci for reproducibility.

For hosting just the prepared files, use the contents of the Pages archive as the publishing directory, including .nojekyll. The archive itself is not a web page. Use one publishing method per site. Do not publish personal backups. Review artwork and sample redistribution rights before a public launch.

## Existing saves

The Battle Planner keeps its original poe2bp-profiles-v2 key. The workbench retains its separate atlas-forge/v1/ key scoped to the page path. Data stays in the original browser and origin. Before changing URLs, export a backup from Battles → Profiles and separately from Crafting → Backup & restore. Import each through the corresponding tool on the new site. No automatic cross-origin transfer or shared profile is implied.

## Extending the site

The tool links and search keywords live in app/lib/catalog.mjs. Workbench routes render in app/lib/workbench.mjs. The planner is based on POE2Battles commit 47ab462. The build adapts its header while retaining the original planner runtime, tests, reference data, OCR licenses and browser workers. The planner loads only when entering battles/. Its own README describes the original standalone version. Run all combined commands from this root. The two tools retain their individual patch snapshots. Previously saved battle fragment links such as #formation at the root redirect to the corresponding planner view.

See POE2-Craft-Progress.md for the verification record and remaining limitations.


## First session

1. Choose a mechanic, farming goal, investment and build. The initial item is an illustrative example. Choose Atlas setup and enter only your active unlocks, current base slot count, eligible City option and any extra build risks.
2. Press Ctrl+C over an item in the English client, then Ctrl+V in Crafting. Paste item asks for clipboard access on click. View item text opens the editable input. The Screenshot button processes an explicitly selected image on device. Where TextDetector is unavailable, transcribe from the preview. Check all OCR output.
3. Review each tier, band and warning. S+ indicates direct relevance to your goal. A lower roll can lose a grade. A strategy target is a suggested cutoff. It does not prove a roll is available on the exact base. The guide explains the proposed plan and trade-offs. The raw values do not simulate Atlas rounding.
4. Use stash searches to shortlist normal, magic or rare items. Selling screens for the priority and support lines. Waystone selling uses Chilled Ground as the secondary line. Compare against the actual game before batch crafting. Filters cannot check Atlas unlocks or guarantee free affix space.
5. Switch to Profit & resale to check strong candidates before spending. Compare listings on official trade. Enter costs, a comparable sale price and a sellable share you can justify. Unsold outcomes are valued at zero in that scenario. This is not a measured probability.
6. In Profit tracker, select the league and log each batch under the relevant strategy. Record quantities and costs for the entire batch. The optional calculator takes actual rates or a loaded exchange snapshot. Record other currencies as text and include their costs in the total. Edit a session when more items sell. Exclude personal runs from resale statistics if you want a clean comparison.

## Data boundaries

- The active game snapshot is 1.0.1 through Hotfix 5. Read POE2-Craft-Progress.md for dates, sources and unresolved checks. The app does not track hotfixes automatically.
- app/lib/rows.mjs contains 90 pooled Tablet entries and 35 normalized standard Waystone patterns. The data is organized by reference key, affix side, template, numeric bands and possible associated lines. These keys are local, not official game IDs. Preserve keys when updating a strategy. The source table does not prove family IDs or every legal pairing.
- app/lib/strategy.mjs defines 26 suggested trials, not all possible mechanics. app/lib/engine.mjs handles parsing, grade rules, search, estimates and exchange conversion. app/lib/workbench.mjs mounts the browser interface in the Nuxt shell. Pasted item input is treated as text. No clipboard polling, client inspection or game automation.
- GGG exchange refresh is user initiated. The requested historical hour may be missing or blocked by browser origin policy. Use the download link and import a raw JSON digest containing markets and next_change_id. Only direct Exalted pairs for the exact league are used. A ratio is Exalted volume divided by other currency volume. A reference ratio is not an executable bid. No scraping, private trade endpoints or implied valuation of exact rares.
- Realized session cash flow equals actual sales less all acquisition and craft spending. ROI divides by that spending. Hourly profit divides by total hours. Missing denominators stay undefined. Unit of account is Exalted Orbs. History is scoped by league. Browser localStorage has a quota and is cleared by profile resets. Back up often. The JSON is plaintext.
- Public use needs a separate rights and branding review. The eight Tablet icons in public/tablets/ belong to Grinding Gear Games and were retrieved through PoE2DB for this personal project. Confirm rights before public redistribution. The larger hero and item illustrations are original. Game names and concepts belong to Grinding Gear Games. The normalized stat tables are adapted from PoE2DB under CC BY-NC-SA 3.0 where applicable. Keep attribution and share-alike terms with those tables.

## Maintenance

Verify patch and subsequent hotfixes first, then check individual stat pools and real copied positive and negative items. Update references, strategy keys and the date label. Run the tests across all four filters before shipping. Test in game with representative item texts before treating a query as reliable. Record conflicting data and temporarily disable affected guidance.


### Stash Finder preview

Open #finder for Budget, Medium and Best searches for the selected strategy. Select a build and an optional Waystone total. Extra exclusions can be set in Atlas setup. Searches over 250 characters are withheld. Copy each search separately. Use #tablets or #waystones to sort a crafting batch and paste one copied English item to check it. Discard lists flag possible misses for review, including items that may still have trade value. The choice of cutoffs is editorial.

