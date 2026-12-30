# Atlas Forge | POE2 Tablets and Waystones

Research checked 28 December 2026. Baseline 1.0.1 through Hotfix 5, the latest correction located on that date. Recheck the official feed before changing the active version. No claim of automatic updates.

## Decision record

- Scope confirmed by the owner on 28 December. GitHub Pages must be sufficient for the entire app. No hosting account elsewhere, server process, secrets, cloud database or authentication required. No publishing or repository changes requested.
- Nuxt 4 static generation fits the owner's Vue experience. Use a repository base URL and deploy the generated files. Next.js export works too, but entails React migration with no server features on Pages. Vue/Vite needs a build. A native module site avoids a build and can be tested with just Node and a browser. Tailwind is viable with a build. Scoped CSS variables are the simpler no-build choice.
- Keep profiles, Atlas state, sessions and observations local to the site's browser origin. Provide portable backup and restore. Browser data can be lost on profile reset or eviction. GitHub Pages project paths on the same host share an origin. No private tokens. Never commit a personal backup.
- PostgreSQL on Neon could provide multi-device history, and Vercel functions could cache market responses, but both introduce services outside the agreed hosting model.
- References checked 28 December, rolling documentation. [Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages), [Nuxt](https://nuxt.com/deploy/github-pages), [Next](https://nextjs.org/docs/app/guides/static-exports), [Vite](https://vite.dev/guide/static-deploy.html), [browser storage](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria), [Neon](https://neon.com/docs/introduction/scale-to-zero), [Vercel](https://vercel.com/docs/frameworks/full-stack/nuxt).

## Evidence ledger

All links in this ledger checked 28 December 2026. Undated references are rolling pages with no confirmed publication date. Game references apply to the 1.0.1 research snapshot unless specified.

| Source and publication | Finding and use |
|---|---|
| [GGG 1.0.1](https://pathofexile2.com/community/post/24252), [dated mirror](https://exiledata.com/notes/1.0.1), 23 Dec 2026 | Reduced Tablet explicit effects round up. The new Temple room benefit was subsequently suspended. |
| [GGG Hotfix 5](https://pathofexile2.com/community/post/26966), [dated mirror](https://vaal.tools/patch-notes/1-0-1-hotfix-5/), 25 Dec 2026 | Exclude only the extra Restricted Room granted by the new Secrets of the Ancients effect. Overrides the passive text. |
| [PoE2DB patch archive](https://poe2db.tw/us/Version_1.0.1), 23–25 Dec 2026 | Cross-check of the patch and hotfix sequence. |
| [Tablet](https://poe2db.tw/us/Tablet), [Temple base](https://poe2db.tw/us/Temple_Tablet), [Waystones](https://poe2db.tw/us/Waystones), undated | Eight ordinary Tablet bases in the index. Treat item rarity, monster rarity and item rarity from equipment as distinct. A pooled table cannot prove a family, weight, tier eligibility or a legal combination. |
| [Atlas](https://poe2db.tw/us/Atlas_passive_skill), [Masters](https://poe2db.tw/us/Atlas_Masters), undated | History of the Precursors has an extra Tablet option on eligible City maps at a 25% reduced explicit effect cost. Environment of the Exceptional and Divine Power affect rare crafting capacity. Check progression independently of owned items. |
| [Currency](https://poe2db.tw/us/Currency_Tab), [crafting guide](https://brandon-van-zyl.github.io/poe2-crafting-guide/endgame/tablets/), undated | Separate Alchemy rerolls from Regal upgrades and Exalted additions. A community guide alone cannot settle ambiguous combinations. |
| [Reddit discussion](https://www.reddit.com/r/PathOfExile2/comments/1ys0sl8/temple_is_back_alert_t1_issue/), 23 Dec and [follow-up](https://www.reddit.com/r/PathOfExile2/comments/1ytfh3s/nerf_to_temple_was_too_heavy/), 25 Dec 2026 | Conflicting reports about Snake efficiency. Include setup and Crystal collection time in comparisons. Anecdotes supply no price or guaranteed return. |
| [Fubgun on Snake Temple](https://www.youtube.com/watch?v=dCZNnIn14Rk), 28 Dec 2026 | Description and chapters only. Identifies finished Snake runs as a strategy to test. No verified throughput, sample size or loot claim. |
| [Mobalytics](https://mobalytics.gg/poe-2/guides/regex), updated 11 Dec and [Manual do Exilado](https://manualdoexilado.com/en/path-of-exile-2-tablet-regex/), updated 26 Dec 2026 | Community guidance on quoted searches and 250-character limit. Local fixture tests cannot prove client behavior. |
| [GGG policy](https://www.pathofexile.com/developer/docs), [API reference](https://www.pathofexile.com/developer/docs/reference), undated | Public exchange data covers completed hours. Public Stashes covers PoE1 only. No documented arbitrary PoE2 rare-affix search API found. Use manual paste and explicit file selection. No background game interaction. |
| [poe.ninja](https://poe.ninja/docs/api), undated | Documents PoE2 currency, Precursor and unique Tablet overviews. Its clients should use a caching proxy with an identifying header. No direct client polling on Pages. Overview prices do not establish a sale of a specific roll. |

## Release criteria

- Preserve the exact patch and separate a source fact, a suggested threshold, a market observation and a completed sale. Withhold unknown calculations, even if the UI would look more complete with a number.
- Verify both sides of every range and reject wrong item classes, unsafe maps, impossible affixes and uncertain craft states. Test searches against matches and near misses. Confirm game client syntax before claiming in-game verification.
- Revalidate families, weights, item-level gates, corrupted and legacy items, exact path connectivity, league availability and icon permissions before expanding coverage. User-reported strategies need dated samples before labeling them optimal.

## Implementation checkpoint

Owner selected static Nuxt 4 with GitHub Actions. The Pages workflow handles repository prefixes. Browser modules use localStorage with portable JSON backup. No backend, external font or CDN script. The mechanic picker now includes local Tablet art. The optional offline review file embeds the same interface directly.

| Phase | Current status |
|---|---|
| 1–2. Research and data access | Baseline recorded above. Additional [Waystone guide](https://brandon-van-zyl.github.io/poe2-crafting-guide/endgame/waystones/) checked for affix counts and the [Expedition discussion](https://www.reddit.com/r/PathOfExile2/comments/1yq9140/ive_been_stacking_4_expedition_tablets_in_200/) treated as anecdotal, publication date unconfirmed. |
| 3–4. Architecture and interface | Static Nuxt selected. Two modes, user-set Atlas flags and build risks, original fantasy artwork, English desktop layout and compact styles. |
| 5–6. Evaluation and farming | 26 trial plans cover all eight ordinary Tablet categories and all six requested Temple goals. 90 Tablet rows and 35 Waystone patterns. Recommendations use current counts and selected unlocks. Eligibility checks are partial. |
| 7. Economy and tracker | Manual prices, official trade landing link, completed-hour exchange import and optional fetch, editable sessions, league history, calculator, return estimates and backup. No verified arbitrary affix price feed. |
| 8. Testing | Nine Node test groups pass. All 624 combinations checked on positive and negative English fixtures. Interface markup and interaction handlers tested with simulated events. No in-game validation. No verified graphical browser run. The local headless session could not start, the browser could not reach the local preview and its URL policy disallowed opening local files. |
| 9. Delivery | Instructions and [Pages workflow](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) included. Registry DNS failed, so the Nuxt install, lockfile, production build, generated-site Chrome tests and live Pages deployment remain unverified. No repository was supplied or published. |

### Remaining work in priority order

1. Run the CI build, confirm a clean browser boot, responsive layout and asset URLs. Validate exchange CORS and real digest semantics. Check OCR capability on the target browser.
2. Collect fresh English Ctrl+C examples across all bases. Confirm game search field visibility, modifier bands, pooled ambiguities, slots and exclusions. Replace count-only checks with verified family and level rules. Avoid relying on a guessed character rarity threshold.
3. Verify each strategy against current league samples, Master choices, Tablet stacking and unlock paths. Add point-by-point routes only from a dated connected Atlas graph. Separate acquisition from resale, especially same-mechanic Tablet drop behavior.
4. Before a public launch, review source licenses, official marks, retention policy and the exact Pages terms. Avoid recording estimated returns as settled sales.


## 29 December 2026 · Mechanic picker

The crafting and strategy menus show the selected Tablet and all eight options with local 108 × 108 icons. Artwork © Grinding Gear Games, retrieved via [PoE2DB](https://poe2db.tw/us/Tablet) on 29 December 2026. Source pages are undated. Temple uses Incursion, Overseer uses Boss and Irradiated uses Generic. Other filenames match the mechanic. The portable HTML embeds every icon. Local tests check the selected label and asset mapping. A generated-site browser check is included for CI. Confirm rights before public redistribution.

## 29 December 2026 · Multi-tool integration

Built a separate combined site with ten searchable tools. Battle Planner source snapshot 47ab462 retains the 1.0.0c HF5 data it shipped with. The crafting reference is 1.0.1 HF5. Hotfix 6 in the PoE2DB patch archive addresses couch co-op Ritual rerolls. No new battle balance validation was performed.

For dedicated Temple refills the City trial now uses four Temple Tablets with the Crystal suffix. The suggested high-investment cutoff is 9–10% out of 5–10%. Lower investment presets may use fewer slots. This is a target, not a measured profit optimum. [Exiles Base](https://exilesbase.com/blog/poe2-atziri-temple-farm-1-0) and [GAMES.GG](https://games.gg/path-of-exile-2/guides/path-of-exile-2-temple-crystals-how-to-get-and-use-them/) were checked 29 Dec 2026 for 1.0 community strategies. Publication dates were not independently resolved. Use PoE2DB's Atlas Master stat instead of the conflicting Hilda multiplier.

All 78 tests passed locally, including the original Battle Planner suite, all 624 English stash cases, Temple City gating, subdirectory HTTP resource checks, OCR module validation and six battle screens in a simulated DOM. The standalone build was produced. npm registry access and a working Chrome session were unavailable, so Nuxt production generation, visual validation and GitHub Pages deployment remain unverified. No original project, deployment or saved profile was changed.

## 29 Dec 2026 · Local Finder preview

Built on the Atlas Forge Pages source tree at 112d0fb. Three additional routes use the same strategy, Atlas and build settings as the workbench. No deployment of this revision.

- #finder compares six copyable filters for the selected farm across 26 strategies and 8 bases. Best uses the existing top Tablet threshold plus a support roll. Waystone totals use editorial cutoffs, with an optional override. Magic and rare items can match even when corrupted.
- #tablets and #waystones cover Alchemy, Exalt, optional corruption and separate review searches for missed targets, changed bases or build risks. Stash filters cannot guarantee open affixes. The item checker stops on unknown lines and incomplete family support.
- Source review on 29 Dec for 1.0.1 covered [PoE2DB](https://poe2db.tw/us/Corrupted), [PoE2Way](https://www.poe2way.com/waystone) and [Manual do Exilado](https://manualdoexilado.com/en/path-of-exile-2-tablet-regex/). Thresholds are suggestions. Gear, prices and strategy performance remain unverified.
- Built the static preview and passed 82 tests, including positive and negative English samples per preset, stage, build and Waystone objective. Desktop and mobile browser checks are prepared for CI. Local Chrome startup failed and the preview server timed out. In-game stash syntax, localized headers and live Nuxt verification of these edits remain open.

## 29 Dec 2026 · Crystal farming correction

- Temple → Crystal farming uses T15 with six modifiers for Budget, T15 with eight for Medium (S) and T16 with six for Best (S+). Pack Size and Item Rarity are optional manual screens. No individual hazard grants S+ for this strategy.
- Craft T15 bases to six. Corruption is optional. Review downgrades and build risks, and inspect explicit modifiers on pasted items. Regex cannot count them reliably. A recognized corrupted Waystone is read-only.
- Evidence checked 29 Dec 2026. [Exiles Base](https://exilesbase.com/blog/poe2-atziri-temple-farm-1-0) suggests six modifiers and T16 for finished Temples. [GGG](https://www.pathofexile.com/forum/view-thread/3900341) documented historical scaling on 30 Dec 2025. [Mobalytics](https://mobalytics.gg/poe-2/guides/vaal-crystal-farming-temple) reports community results dated 10 Dec 2026. The ranking is editorial. No verified 1.0.1 Crystal cap.
- Static site and offline preview rebuilt. All 83 Node tests passed. Awaiting review. No GitHub Pages deployment of this revision.

## 29 Dec 2026 · Post-corruption resale review

- Temple Crystal Waystone crafting has separate high-roll and mixed-roll searches after corruption, ahead of discard review. The same rules prioritize a price check on pasted rare corrupted T15/T16 Waystones. Build exclusions do not remove trade candidates.
- Default review cutoffs are 60% item or monster rarity, 50% monster effectiveness, 40% pack size or 120% Waystone drop chance. The second search looks for rarity and effectiveness together, each 20 percentage points lower. Settings persist locally and older backups still load.
- Community reports on [sorting](https://www.reddit.com/r/PathOfExile2/comments/1vsv8qg/) and [buyer preferences](https://www.reddit.com/r/PathOfExile2/comments/1ul3bug/) checked 29 Dec 2026. These are editable heuristics. No live valuation or guarantee of sale.
- All 86 Node tests passed, including positive and negative cases across 256 threshold combinations. Static build and offline preview verified with the event harness. In-game validation and browser testing remain open. Ready for deployment.

## 29 Dec 2026 - Pages release

Publishing the Finder, batch crafting and resale screens on main. The static build and all 86 local Node tests passed. See [GitHub Actions](https://github.com/AbGoudimi/poe2bp/actions/workflows/pages.yml) for the Nuxt build, Chrome checks and deployment status. In-game regex verification remains open.

## 30 Dec 2026 · Eight-modifier Waystone review

- Step 4 now highlights corrupted rare T15/T16 candidates with zero revives. It ignores personal risks and reward floors. Paste a batch to isolate eight recognized explicit modifiers and review the rest separately. Synthetic T16 eight-mod test data does not establish an in-game crafting outcome.
- Exalt searches require positive revives and batch Corrupt searches require zero revives. The item checker flags conflicting counts. Community evidence and limitations are linked in Sources.
- All 87 local tests passed. Rebuilt the static site and standalone preview. In-game syntax verification remains open. See [GitHub Actions](https://github.com/AbGoudimi/poe2bp/actions/workflows/pages.yml) for the Pages deployment and browser checks.

## 30 Dec 2026 · Temple Crystal Tablet correction

- Updated Craft Tablets and the workbench for Temple → Crystal farming. Transmute normal bases, Augment single rolls, separate every Crystal hit, then Alchemy only magic misses with two modifiers. Regal and Exalt are optional for keepers. No Waystone rule changed.
- Keep the full indexed 5–10% range. Finder presets screen 5+, 8+ and 9+ independently of support rolls. The 8% optional upgrade threshold is a spending preference. Budget saves currency. The four-modifier route requires both rare Tablet passives in the helper.
- Checked 30 Dec 2026 for 1.0 against [Exiles Base](https://exilesbase.com/blog/poe2-atziri-temple-farm-1-0) and [rare Tablet upgrade guide](https://www.dtgre.com/2026/12/poe-2-cant-upgrade-tablets-rare-atlas-passive-fix.html). Community recommendations, using the indexed 1.0.1 modifier and Atlas data. Exiles Base mentions Divine Power alone. The more specific affix-limit guide supports requiring both unlocks for four rolls.
- Passed 88 Node tests, static assembly and standalone HTML checks. English fixtures cover all ten steps, passive combinations and all six Crystal values on all presets. Stash regex cannot reliably count affixes. Confirm pairs and open slots by pasting or inspecting each item.
- Approved for publication to main. GitHub Actions builds Nuxt, checks the generated site in Chrome and deploys to Pages. In-game client validation remains pending.
