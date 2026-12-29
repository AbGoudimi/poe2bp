# POE2 Battle Planner improvement checklist

This review covers the local app, its 1.0.0 data snapshot dated December 14, 2026, and game changes verified through 1.0.0c Hotfix 5. The order reflects the risk of giving a player a bad deployment or losing roster data. The checklist tracks implementation. Checked items have local code and test coverage at the feature level. Items marked **[~]** have working code and outstanding in-game verification. See [usage and test instructions](README.md).

## Verification notes

- **02 and 29** — Rank handling uses manual confirmation and learned border samples. The recognition test changes a portrait border synthetically. No labeled in-game Veteran or Elite samples were supplied. Power stays in half-point increments. Rank-specific Life, Damage and display rounding remain unconfirmed.
- **04 and 08** — The special loss rules come from troop descriptions. The supplied post-fight tray does not establish how both special traits appear after combat. Review the editable debit. The siege tests cover mirrored and synthetic layouts and Garrisoned Estate. More independent siege captures are needed to confirm the assumed slot.
- **20** — The simulator reports illustrative survivor counts and a defeat sequence. No win probabilities are shown. There are no labeled fight records for calibration.
- **31** — Browser performance was checked in headless Chrome with normal and 4× CPU-throttled runs. These are local measurements, not physical low-end device results.
- The regression table below records the pre-change baseline. The new test checks that the single Faridun Butcher is marked as dependent on its screen. Power Fit still preserves the 789 entry target.

## Release 1 — Correct the decisions players rely on

- [x] **01. Apply Vampiric only to the player's army.** Pass the side into formation scoring, including solo siege trials. Test two Vampiric stacks on each side. Only the friendly pair should gain the bonus. Update the scoring guide and enemy codex. [1.0.0b Hotfix 2](https://poe2db.tw/us/Version_1.0.0B)
- [~] **02. Track ranks separately.** Keep Regular, Veteran and Elite stacks distinct in recognition, manual editing, duplicate detection, scoring, deployment tracking and survivor reconciliation. Apply the documented +50% and +100% Army Power bonuses. Verify rounding against in-game totals before assuming it. Verify Life and Damage independently. [1.0.0c changes](https://poe2db.tw/us/Version_1.0.0C)
- [x] **03. Refresh the troop data.** Review the 27 flagged entries before changing the scoring model. Start with Wardrum Kin, Seraph of Blind Devotion, Bloodbound Axewielder and Gemling Sniper targeting. Keep conflicting values visible and allow unverified interactions to remain unscored. [Game data](https://poe2db.tw/us/Conquerors_of_Wraeclast_league)
- [~] **04. Handle special casualties.** Distinguish battlefield survivors from permanent roster losses. Check Execratus Poleaxe's Undying and Bloodbound Axewielder's Martyr against actual post-fight trays. Show the adjustment before applying it and allow corrections. Avoid applying the same effect twice.
- [x] **05. Resolve overlapping screenshots.** Merge identical entries. When counts disagree, show saved and imported counts with their crops. Let the player update, keep or resolve individually. Preserve untouched troops on partial imports.
- [x] **06. Keep uncertain reads visible.** For low-confidence portraits, counts, rank badges, siege flags and Power values, provide an explicit review step. Recompute the Power mismatch as the player edits. Allow a deliberate override with an explanation.
- [x] **07. Protect tracked deployments.** Show the frozen formation and counts beside the survivor editor, even if another battle has been imported. Warn if the roster changed after tracking. Preview all deductions, confirm suspicious wipes and support undo after reload.
- [~] **08. Verify battlefield orientation.** Expose matching and reversed columns, label front and rear in both panels, and let the user confirm the mapping. Validate the fixed siege position against additional encounters before generalizing it.

## Release 2 — Make recommendations more useful in battle

- [x] **09. Separate matchup advantage from ability to hold.** Use stack counts, incoming pressure and effective Life in each lane. Distinguish direct counters, conditional support and fragile counters. Keep estimates separate from observed casualties.
- [x] **10. Improve Power Fit.** Preserve exact-minimum mode. Offer a sturdier alternative within a user-chosen surplus, plus minimum stack sizes and a Power ceiling. Explain which threatened lane benefits from each extra deployment.
- [x] **11. Separate entry and opposition.** Display Required, Enemy, Target and Deployed Power together. Allow an absolute target or a percentage of Enemy Power while keeping Required Power as the entry check. Show when a target cannot be met.
- [x] **12. Compare strategies side by side.** Show Power committed, exposed groups, effective counters, weakest lane, siege hold and reserves left. Highlight changed cards. Avoid comparing raw scores across modes with different objectives.
- [x] **13. Explain every recommendation.** On tap or keyboard focus, show the target, incoming and outgoing modifiers, actual first target, active buffs and why another owned stack ranked lower.
- [x] **14. Visualize support ranges.** Highlight adjacent, aligned, directly ahead, isolated and backline interactions. Identify inactive supports, ineffective dazes, broken shields and duplicate buffs.
- [x] **15. Add manual planning.** Let players swap, pin and resize friendly stacks, exclude troops, reserve a minimum quantity and optimize remaining slots. Expose the existing split and cap options where verified legal. Support keyboard controls and undo.
- [x] **16. Add a flank strategy.** Compare a concentrated left or right formation against the current lane coverage strategy. State which lanes the character must handle. Treat success as player-dependent. [CaptainLance9 strategy summary](https://poexile.com/news/2026-12-16-captainlance9-castle-reset/)
- [x] **17. Recommend a player action.** Select the highest-impact enemy support or ranged group, show its slot and explain what killing it changes. Prioritize helping the siege defender when its lane is projected to fail.
- [x] **18. Add an owned-troops filter.** In Enemy forces, show owned quantity, usable quantity and effective stack strength beside per-hit modifiers. Offer the best available substitute when the ideal counter is absent.
- [x] **19. Explain shortages.** When a formation is impossible, show the missing Power, remaining usable slots and the fewest additional troops or upgrades that could close the gap.
- [~] **20. Add an optional attrition simulation.** Compare the current opening exchange with a second estimate that removes defeated stacks and their buffs, then retargets. Publish assumptions and validate against recorded fights before presenting probabilities.

## Release 3 — Help players manage a campaign

- [x] **21. Keep a local battle journal.** Save encounter type, patch, Waystone tier, enemy roster, deployed counts, strategy, player involvement, result, losses and remaining Power. Provide a retry or abandoned outcome that leaves the roster unchanged.
- [x] **22. Show observed Power trends.** Compare recent deployments with subsequent ordinary Atlas encounters. Separate campaign battles, story castles and faction sieges. Treat the reported scaling relationship as a hypothesis. The documented 1,800 floor concerns enemy endgame Power only. [Player observations](https://www.reddit.com/r/PathOfExile2/comments/1ymbamh/partial_notes_on_how_the_league_mechanic_works/) and [Hotfix 5](https://pathofexile2.com/community/post/15409)
- [x] **23. Add an economy view.** Track replacement Gold, Supplies, recruitment sources, upgrade paths and net cost after rewards. Distinguish the map owner's Gold cache from party rewards. Keep prices editable and patch-specific.
- [x] **24. Plan for a castle.** Reserve stacks for a future siege, calculate maximum deployable Power after siege equipment, and show how much reserve strength the current battle would consume. Include prerequisites and a recruitment shortlist. [Player castle report](https://www.reddit.com/r/PathOfExile2/comments/1ynzd04/guide_to_capturing_a_castle/)
- [x] **25. Add battle-specific help.** Use the recognized title to offer optional mission notes, siege setup, commander or boss tips and loot reminders. Always prefer the player's actual lineup over a preset.
- [x] **26. Save profiles and formations.** Separate characters, factions and leagues. Support named formations, local JSON backup and restore, CSV history export and shareable deployment summaries without screenshots.

## Usability, speed and maintenance

- [x] **27. Make the first visit playable.** Offer a complete sample battle with sample reserves in an isolated demo. Keep the player's roster intact when switching back.
- [x] **28. Simplify deployment.** Provide a compact view in in-game tray order with large counts, rank badges, siege position and a copyable text summary. Make risk states readable without color or hover.
- [~] **29. Improve screenshot recovery.** Add crop and scale controls, zoomed original cards, suggested alternatives and clear guidance for missing panels. Test compressed images, partially visible rows, different UI scales and ranked portraits.
- [x] **30. Reduce startup cost.** Precompute calibration references from the six sample images. Load full-size examples and recognition assets only when needed. Keep manual planning usable if OCR fails.
- [~] **31. Keep interaction responsive.** Run recognition and expensive searches in workers, cancel stale jobs and measure startup, import and recalculation time on a modest device.
- [x] **32. Protect local data.** Version stored data, validate imports, migrate old saves, and keep image crops out of routine structured saves when unnecessary. Make local-only storage and backup options clear.
- [x] **33. Expand verification.** Add browser tests covering import, correction, ranking, tracking, survivor reconciliation, undo and reload. Include keyboard and narrow-screen checks. Run tests on pull requests before the existing deployment check.
- [x] **34. Track patch changes.** Generate a reviewable diff of stats, traits, sources and confidence per patch. Keep old battle results tied to their original model. Publish a short in-app change log.

## Regression example

Using the Quarry enemy panel and both reserve fixtures from [the existing tests](test/quarry.test.mjs), the first result in each mode produced the following values during review.

| Strategy | Deployed Power | Countered groups | At-risk groups |
| --- | ---: | ---: | ---: |
| Safe | 2,104 | 4 of 7 | 0 |
| Aggressive | 2,845 | 5 of 7 | 5 |
| Power Fit | 789 | 5 of 7 | 1 |
| Power Fit with 100% extra | 1,578 | 5 of 7 | 1 |

Required Power was 789 and Enemy Power was 1,644. At 789, one Faridun Butcher in II · 4 counted as a counter to 47 Twilight Order Soldiers. This is a valid per-hit advantage. A useful planner should also tell the player how much that stack contributes and what a stronger alternative costs. These figures are planner outputs, not observed battle results.
