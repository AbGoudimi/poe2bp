const db='https://poe2db.tw/us/'
const refs=[
 ['Reddit · Waystone sorting','https://www.reddit.com/r/PathOfExile2/comments/1vsv8qg/','','Community resale screens from 2026, checked 29 Dec 2026. Thresholds in this tool are adjustable suggestions, not current price data.'],
 ['Reddit · Waystone buyers','https://www.reddit.com/r/PathOfExile2/comments/1ul3bug/','','Community observations from 2026 on rarity, effectiveness and combined rolls. Checked 29 Dec 2026. No verified market floor.'],
 ['Reddit · Waystone filters','https://www.reddit.com/r/PathOfExile2/comments/1u6xfla/','','English header examples from 2026. Checked 29 Dec 2026 against PoE2Way 1.0.1 fields.'],
 ['Exiles Base · Temple Waystones','https://exilesbase.com/blog/poe2-atziri-temple-farm-1-0','','Community guidance for 1.0, checked 29 Dec 2026. Six modifiers, T16 for a finished Temple. No demonstrated Crystal cap.'],
 ['GGG · 0.4.0c Hotfix 12','https://www.pathofexile.com/forum/view-thread/3900341','30 Dec 2025','Historical scaling by map tier and modifier count. Checked 29 Dec 2026. No exact 1.0.1 formula established.'],
 ['Mobalytics · Crystal farming','https://mobalytics.gg/poe-2/guides/vaal-crystal-farming-temple','10 Dec 2026','Community observations on eight-modifier maps. No controlled comparison with six-modifier T16. Checked 29 Dec 2026.'],
 ['PoE2DB · Corruption',db+'Corrupted','','Ancient Infuser for Tablets and Vaal Orb for Waystones. Checked 29 Dec 2026.'],
 ['PoE2Way · Waystone totals','https://www.poe2way.com/waystone','24 Dec 2026','Community reference for filters in 1.0.1. Checked 29 Dec 2026. Finder thresholds are editorial.'],
 ['Community · Stash search','https://www.pathofexile2guide.com/regex/','','Quoted groups, exclusions and a reported 250 character limit. Checked 29 Dec 2026.'],
 ['Exiles Base · Temple refills','https://exilesbase.com/blog/poe2-atziri-temple-farm-1-0','','Community suggestion for 1.0, checked 29 Dec 2026. Stack Temple Tablets on City maps.'],
 ['GAMES.GG · Mixed Temple setup','https://games.gg/path-of-exile-2/guides/path-of-exile-2-temple-crystals-how-to-get-and-use-them/','','Checked 29 Dec 2026. Hilda trial only. The multiplier in the guide conflicts with the current Master table.'],
 ['GGG · 1.0.1','https://pathofexile2.com/community/post/24252','23 Dec 2026','Atlas changes and rounding.'],
 ['GGG · Hotfix 5','https://pathofexile2.com/community/post/26966','25 Dec 2026','The new extra Restricted Room bonus from Secrets of the Ancients was disabled.'],
 ['PoE2DB · Tablet',db+'Tablet','','Pooled prefixes and suffixes across eight bases.'],
 ['PoE2DB · Waystones',db+'Waystones','','Standard stat bands. Special and desecrated families remain out of scope.'],
 ['PoE2DB · Atlas',db+'Atlas_passive_skill','','Unlock conditions, City slot and passive effects.'],
 ['PoE2DB · Masters',db+'Atlas_Masters','','Master passives and their tiers.'],
 ['PoE2DB · Currency',db+'Currency_Tab','','Base currency interactions.'],
 ['PoE2 Crafting Guide','https://brandon-van-zyl.github.io/poe2-crafting-guide/endgame/tablets/','','Community interpretation of Tablet limits.'],
 ['Manual do Exilado','https://manualdoexilado.com/en/path-of-exile-2-tablet-regex/','26 Dec 2026','Community stash syntax and search limit.'],
 ['Reddit · Temple discussion','https://www.reddit.com/r/PathOfExile2/comments/1ytfh3s/nerf_to_temple_was_too_heavy/','25 Dec 2026','Anecdotal returns vary after the hotfix.'],
 ['Fubgun · Snake Temple','https://www.youtube.com/watch?v=dCZNnIn14Rk','28 Dec 2026','Description and chapters only. No revenue claim used.'],
 ['GGG · Developer policies','https://www.pathofexile.com/developer/docs','','Documented APIs only.'],
 ['GGG · Currency Exchange','https://www.pathofexile.com/developer/docs/reference','','Historical pairs by league.'],
 ['poe.ninja · API','https://poe.ninja/docs/api','','Overview data is insufficient to establish the value of exact affix combinations.']
]
export const references=`<small>1.0.1 through Hotfix 5 · checked 28 Dec 2026</small><p>Static snapshot. Recheck later patches. All recommendations, budgets and tier rankings are suggested trials, not measured best returns. Example items are synthetic.</p><p>Counts and ranges are screening checks. Exact family compatibility, roll weights, item-level gates and map eligibility are incomplete. Confirm in game before spending. Searches are tested on English fixtures, not in the game client.</p>${refs.map(([name,link,date,info])=>`<p><a href="${link}" rel="noopener noreferrer" target="_blank">${name} ↗</a> · ${date||'Undated'}<br>${info}</p>`).join('')}<p>Game content belongs to Grinding Gear Games. Mechanic icons © Grinding Gear Games, via <a href="https://poe2db.tw/us/Tablet" target="_blank" rel="noopener noreferrer">PoE2DB</a>. Original banner and large item illustrations. PoE2DB wiki data adapted into stat patterns under <a href="https://creativecommons.org/licenses/by-nc-sa/3.0/">CC BY-NC-SA 3.0</a> where applicable.</p>`
