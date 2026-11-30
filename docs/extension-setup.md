# Load and try the value display

1. Open `chrome://extensions` in Chrome.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select the project root folder (the one containing `manifest.json`).
4. Open or refresh Roblox, then open a trade or the trade creation window.
5. Look for **Rolimon's value** beneath each side's Robux row.

After editing the extension, click its reload button in `chrome://extensions` and refresh the Roblox tab.

## What the total means

Each side adds up the selected items' Rolimon's assigned values. Items without an assigned value use RAP, and the row explicitly shows how many RAP fallbacks were used. Separate copies of the same item count separately. Robux is not added to this item-only total.

If an item has no data, the total says **Unavailable** rather than presenting an incomplete sum. The tooltip explains missing data and shows the fetch time. Network failures use a previous cached response, if available, labeled **cached**.

The background worker fetches `https://api.rolimons.com/items/v2/itemdetails` with credentials omitted. Display responses are cached for five minutes, simultaneous requests share one fetch, and failed requests wait at least a minute before retrying. The extension only reads data: it never sends, accepts or declines trades.

> This `main` branch is the minimal version: trade value totals and the item hover panel. The full version (auto trade ads, mass send, ad and deal finders, portfolio analyzer, limiteds browser and value forecast) is on the `full-version` branch.

## Verification

Run `npm ci` then `npm test` to run the automated checks. Tests cover two offer sections, duplicate item cards and links, inventory exclusion, dynamic item changes, missing values, RAP fallback, network failures, caching, and simultaneous requests.

The live Rolimon's endpoint was checked during implementation. Trade placement has been tested against DOM fixtures, **not a signed-in Roblox trade page**. Roblox can change its markup. If no row appears, inspect the trade section's markup so the selectors in `src/content.js` can be adjusted to the current layout. Empty offers are supported when the page exposes a recognized trade-offer/trade-request container; the generic label fallback requires at least one item link to identify a side safely.

## Data and platform references

- [Rolimon's item data endpoint](https://api.rolimons.com/items/v2/itemdetails)
- [Rolimon's item table](https://www.rolimons.com/itemtable)
- [Chrome extension cross-origin network requests](https://developer.chrome.com/docs/extensions/develop/concepts/network-requests)

This is an independent implementation of a trade-value display. No RoValk code or assets are included.

## Updating from version 0.1.0

Reload **Roblox Trade Assistant** at `chrome://extensions`, then refresh the Roblox trade tab. Version 0.1.1 uses the newer Rolimon's feed (including newer limiteds) and handles migrated face bundle links by matching their URL names to a unique Rolimon's item name. Unresolvable bundles remain unavailable. In the current trade layout, each value row appears below that side's Total Value when no separate Robux row is shown.

## Security notes

- **Trade overlay:** items are matched to Rolimon’s values by ID. Migrated face bundles are matched to their original item by name and use its migrated value. Items Rolimon’s marks as projected get a **Projected** tag on their thumbnail (and a **Projected** line in the trade list). In the trade list, items Rolimon’s does not list are valued at Roblox’s own RAP, which can be pumped; if what you receive includes any of these, a gain is shown in amber with **⚠ Verify** instead of green. Trade IDs read from the page must be numeric.
- **Demand:** Rolimon’s demand is shown on a 0–5 scale (0 None, 1 Terrible, 2 Low, 3 Normal, 4 High, 5 Amazing). Items with no Rolimon’s value (RAP-only) or no assigned demand count as 0. Each side shows **Avg demand** below its total, and the trade summary shows give → receive average demand.
- **Item details on hover:** hover an item in a trade for about half a second to open a panel with its value, RAP, best price (marked **(stale)** when Rolimon’s hasn’t updated it for 7+ days while copies sold well below it), demand, trend, sellers, sales per day, a RAP / best-price chart (30 days, 90 days or 1 year), recent Rolimon’s value and demand changes, and the odds of a Rolimon’s value change. Click the panel to pin it; press Esc or click elsewhere to close. History is read from the item’s rolimons.com page and cached for 10 minutes. Classic faces, which Roblox turned into bundles, are read from their Rolimon’s bundle page (the old face page stopped updating the best price), and the panel’s Rolimon’s link opens that page.
- **Rolimon’s value change odds:** for valued items, the panel shows the chance that Rolimon’s raises or lowers the value within **7, 14 or 30 days** (toggle 7D / 14D / 30D), next to how often that usually happens and the model’s backtest hit rate. Unvalued (RAP-only) items show “No prediction (unvalued item)”. See [Value change model](#value-change-model).
- **Manifest:** requires Chrome 110 or later and cannot be enabled in Incognito, where the worker would use your regular profile’s Roblox and Rolimon’s sessions. If the popup shows **Allow Rolimon’s and Roblox access**, click it so the totals and hover panel can read Rolimon’s and Roblox trade data.

## Value change model

The odds come from gradient boosted trees (`src/value-model.js` for features and scoring, `src/value-model-data.js` for the generated trees), run in the service worker. For each horizon there are two models: “value higher after N days” and “value lower after N days”. Inputs are only data from before the prediction time: RAP and best price against value (7/30/90 days), RAP momentum, sellers, favorites, sales prices and volume, time since and size of the last value change, raises and lowers in the past year, Rolimon’s demand, trend, projected and hyped flags, and item age. Rolimon’s sometimes stops updating an item’s best price for months; a best price unchanged for 7+ days while 2+ copies sold at least 20% below it is treated as unknown instead of as the lowest listing, and each tree split learns which side unknown values belong on. Classic faces became Roblox bundles in 2026; their old Rolimon’s item pages froze, so their data comes from the bundle page, whose history also covers the years before the move (its favorites count restarts at the move and is continued from the old count). Rolimon’s publishes only the lowest listing and the number of sellers, not how many copies are listed at each price, so listing depth is not an input.

Training uses every valued item’s full Rolimon’s history since 2018 as weekly snapshots. It is tested honestly: tuned on data before the last six months, then scored on those months, which it never saw, against two simple rules (RAP vs value, and Rolimon’s own trend tag). The shipped model is then retrained on all data. Results are in `tools/data/model-report.json`. Split thresholds are exported rounded up (to 7 digits), so a value exactly on a split goes the same way as in training.

To retrain (every 1–2 months; a backtest showed the ranking of items barely ages, but the shown percentages drift noticeably after about 3 months). The item panel shows the model’s age (“Model is 3 days old”), measured from the Rolimon’s data it was trained on; it turns yellow at 60 days and red at 90 days.

1. `node tools/collect-rolimons.cjs --refresh` saves each valued item’s rolimons.com page data to `tools/data/` (one request about every 2 seconds; it stops if rate limited repeatedly or shown a verification page). `--refresh` re-downloads items saved more than a day ago (change with `--max-age DAYS`) and refreshes the valued item list. If it stops, run the same command later and it continues where it left off. Without `--refresh` it only downloads items not saved yet. Classic faces are read from their bundle page; the first time, that takes one extra request per face (the old item page names the bundle), after which the saved bundle ID is used directly.
2. `node tools/train-value-model.cjs` writes `src/value-model-data.js`, `tools/data/train.log` and `tools/data/model-report.json`. Optional: `--test 2026-05-01 --valid 2025-11-01` to move the test window.
3. Reload the extension.

Limitations: value changes are rare (most weeks nothing changes), Rolimon’s decisions can follow events the data doesn’t show (owner leaks, hoards, community discussion), and the rates drift over time, so treat the odds as a signal, not a promise.
