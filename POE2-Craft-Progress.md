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
