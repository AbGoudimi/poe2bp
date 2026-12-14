# POE2 Battle Planner (POE2BP)

This is an unofficial, independently developed fan project. It is not affiliated with, endorsed by, or sponsored by the original game developer. All third-party trademarks and assets belong to their respective owners.

Formation recommendations are estimates based on community data and documented assumptions. Review detected troops and stack counts before deploying.

Run `node server.mjs` in this directory with Node.js 20 or newer. Open [the planner](http://127.0.0.1:4187/). No installation, accounts, remote calls or API keys are needed. The server binds to 127.0.0.1. Set `$env:PORT` to choose a different port. Press Ctrl+C in the running terminal to stop the server.

## GitHub Pages

Push the project to a GitHub repository. In the repository, open **Settings → Pages** and select **GitHub Actions** as the source. Run **Deploy to GitHub Pages** from the Actions tab for the first deployment. Later pushes to the default branch deploy automatically after the tests pass.

The workflow publishes only `public/`. The hosted app runs entirely in the browser. Screenshots and saved formations stay in that browser, and the hosted site starts with its own storage separate from localhost.

## Import and review

- Paste images with Ctrl+V, drop them, or choose **Import screenshots**. Use the full enemy panel including both Power values and the right-hand labels. Use separate crops of Reserve Troops for each scroll position. Keep all cards visible on at least one page. Multiple files can be selected together.
- The first reserve import from the formation page replaces the built-in sample reserves. Later imports append. To replace an existing roster, choose **Edit reserves**, **Clear draft**, then **Add screenshots**. Use one confirmed total per troop. Resolve overlaps by removing repeated entries or correcting their identities. Zero excludes a troop.
- Compare each original crop against the selected name and number. Position menus swap enemy cards. Confirming accepts all reviewed matches, including flagged guesses. Enter Required Power manually if unreadable. The lineup check compares displayed Enemy Power with the sum of base Power times counts.
- The formation shows the lane mapping below the boards. Row I is the front and row II is the rear. Existing saved mapping and stack limits still apply in the browser where they were set.
- **Troop codex** includes the source text, editable row preferences and source differences marked with !. Preferences and reviewed inputs, including cropped cards, stay in this browser's local storage. **Restore sample** replaces them. Raw imported screenshots are decoded in memory and never sent to the server.

## Enemy forces

Open **Enemy forces** or click an occupied enemy card. Use **Edit lineup** to change the board. The index puts current opponents first and includes all 77 published combat troop types across the five factions. Other entries are potential opponents. The sites do not establish encounter eligibility for every troop. The 60 Veteran and Elite records share the listed base values and traits of their 30 corresponding regular units. They are grouped by name. The Catapult is siege equipment with no troop stats and is excluded.

Each enemy lists your positive, confirmed reserve counts. Deal and Take compare the per-hit matchup modifiers in both directions, independent of stack sizes, repeated hits and formation buffs. The direct group requires an offensive or defensive advantage with no net disadvantage. Tactical options depend on targeting, position or support. Risky trades have both a benefit and a net drawback. The remaining groups list neutral and disadvantaged matches. Within each group the first ordering is Deal divided by Take. Ties favour the geometric mean of adjusted stack damage and effective life with the stack limit applied. Combat tags appear on portraits. Hover for all published tags.

## Choosing a formation

Open **Formation**. Switching modes immediately reranks the current reserves and saves your choice locally. Both modes meet Required Power, cover as many occupied enemy columns as possible and use the same matchup classifications as Enemy forces.

- **Safe** is the default. It minimises the number of friendly groups facing a risky trade or disadvantage against either enemy in their column, including possible threats behind the front line. It then favours fewer exposed groups, direct counters, total counter coverage and balanced combat strength, in that order.
- **Aggressive** favours direct counters, then total counter coverage, then combat strength with double weight on offence. It can accept a risky trade. The red warnings on the cards show the downside. The summary shows how many groups Safe can put at risk when that number is lower.
- **Siege required** reserves the third slot from the left in your bottom row (II · 3), leaving seven troop slots. Set it manually here or in **Edit lineup**. Importing a new enemy panel resets it. Reversing the mapping never moves the reserved slot. Siege Power and combat stats are unknown, so only regular troops count toward entry and scoring.

When siege leaves I · 3 facing enemies alone, both modes first require a projected hold if one meets the Power and stack constraints. Safe minimises risk and exposure, then favours the most life left. Aggressive favours the fastest first kill among projected survivors. A warning identifies when no available stack can hold or when the only eligible defenders cannot meet Required Power with six other stacks.

The solo estimate assumes equal attack rates. For each enemy in target order, multiply its life divided by friendly damage per attack by the damage of the enemies still fighting. The sum must be below the defender’s life. This uses constant stack damage, starting enemy buffs and immediate retargeting. It excludes friendly support, isolation bonuses and unquantified healing. This estimate only affects siege formations.

Each countered enemy stack is counted once, even if both of your groups counter it. Coverage includes eligible tactical counters. A risk flag is a possible bad matchup, not a casualty prediction. Compare points within the same mode. A safer formation or one with better counter coverage can outrank another with more points.

## Scope

The 36 portraits in the supplied images are calibrated locally. The other 41 use reference images from Vaal Tools in `public/portraits.json` with a source URL per portrait. Reference-only guesses are always flagged for review. The 41 additional types have not been verified against real screenshots. The five PNG files in `public/samples` are calibration fixtures and must stay with the app. The reader finds count plaques, estimates spacing, locates the row labels and Power icon, compares portraits and classifies number glyphs. It is designed for the supplied English UI at native size. Changed UI scale, different fonts, compression, incomplete panels, veteran badges, short partial rows or unfamiliar portraits can cause errors or missed cards. Review every import. Battle names are editable and are not OCR fields.

## Data and scoring

The [local dataset](public/data.json) records the 1.0.0 reference snapshot from 2026-12-14. [Vaal Tools](https://vaal.tools/mechanics/conquerors-of-wraeclast/) is the primary source for names, tags, descriptions, regular stats, traits and defences. [PoE2DB](https://poe2db.tw/us/Conquerors_of_Wraeclast_league) checks stats and explicit effects. [TH.GL](https://pathofexile2.th.gl/guides/all-army-troops) checks tags, descriptions and defences. Factionless, None and Unaligned are equivalent here. Source links and PoE2DB glossary URLs for Adjacent, Aligned and Inspired are in the dataset. Empty lists mean no entry listed. Null fields indicate an unknown limit, missing magnitude or effect without a scoring rule.

The codex flags 27 entries for source discrepancies, omitted traits or a tag that contradicts the description. The disputed Wardrum effect is disabled. To rebuild the dataset for this snapshot, save the three source pages under `research/` as `vaal.html`, `db.html` and `th.html`, then run `node research/build.mjs`. Inspect changes and revalidate every effect before adopting another patch. The image pack is reused unless the original thumbnails named by `research/images.json` are present as `research/refs/<id>.webp`. The app itself reads only local files under `public/`.

The planner checks entry against Required Power alone. It fills as many legal slots as possible. The default is one full stack per type up to availability. Optional splitting packs full capped stacks and a remainder, without exceeding confirmed reserves. No universal stack limit was verified. Dynamic programming keeps the maximum reachable Power for each set of occupied slots and number of at-risk groups. This finds the lowest feasible risk count given the stack and lane coverage rules. Both modes try replacements and position swaps from that assignment and several high-Power and high-damage formations. Counter coverage and combat score are heuristic, with no guarantee of a global optimum or a battle win.

Both ranks are assumed to attack the opposing first occupied rank in the same lane. This includes melee behind the front. Ezomyte Longbowman and Gemling Sniper aim at the rear when occupied. With split targeting the defensive term uses the reciprocal of total incoming damage fractions across exposed stacks. Support for allies in front assumes a single group directly ahead. Siphoning affects the opposing column. Opposing front cards are assumed adjacent for shield breaking. Unholy and elemental attacks are excluded from the physical assumption. Aligned allies share a row or column. Adjacent allies are direct orthogonal neighbours. Within each contested lane the score adds log(1 + outgoing damage / opposing total life) and log(1 + exposed life / incoming damage). Bonuses apply to each attack only once. Preferred rows and unquantified positional benefits break ties at one decimal place, then Power breaks remaining ties. No attrition, supply cost, motion, player action, retargeting, veteran scaling or victory odds are modelled.

## Verification

Run `node --test`. The suite decodes the five PNGs including Twilight Watchtower and Enslavement Quarry, checks identities and counts, tests changed pixels and crops, validates the 1,865 Power tray, legal placements, duplicate rejection, stack limits, impossible requirements and isolated trait effects. It also checks every enemy matchup against the sample roster, reciprocal fire damage, reserve substitutions, strategy changes, mirrored siege layouts and seven-slot Power limits.
