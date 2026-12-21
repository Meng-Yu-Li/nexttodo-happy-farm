# Happy Farm

A cozy little farming game for NextTodo. Pick from **257 crops**, search & filter them, water them, wait for them to ripen, then harvest coins and XP while growing your garden from 4 plots to a 3×4 field of 12 — and upgrade the soil itself into red, black or gold land. It plays like a pocket farming game, but it doesn't ask you to keep the page open — crops keep growing in real time while you're away.

![Happy Farm on a phone](screenshots/phone-farm.png)

## How to play

- **Plant**: tap **anywhere on an empty plot** (no need to aim at a small button) to open the seed shop. It only lists seeds for your **current level plus the next 2 levels** — locked ones are dimmed with a "Locked" bar. A fuzzy **search box** (Chinese/English) plus **filters** (plantable / locked) and **sorting** (grow time / seed price) live on top. Every card shows the effective grow time and expected harvest value for that plot's soil grade.
- **Upgrade with confirmation**: tapping a plot's upgrade button opens a confirm dialog that spells out the cost and bonuses — coins are only spent after you tap Confirm.
- **Water**: each plot can be watered once, instantly cutting the remaining grow time (and the crop's total duration) by 25%. The button changes to "Watered".
- **Harvest**: when a crop is ripe, tap Harvest to collect coins and XP. Every harvest has a **12%** chance of a "Big harvest": double coins and ×1.5 XP, stacked on top of the soil-grade bonus.
- **Mastery**: each crop tracks its own harvest count — every **100 harvests** raise its mastery by 1 level, granting **+10% coins for that crop per level**. Tap the "Total harvests" stat card to open the **harvest almanac** listing every crop's counts, big harvests and mastery progress.
- **Level up**: earn XP to level up and unlock more valuable seeds.
- **Clear land**: you start with 4 plots; clear more one at a time in order with rising costs (150, 400, 750, 1200 … plot 12 costs 4000; formula `50 × k × (k + 2)` where k is the number of the new plot).
- **Soil grades**: empty plots can be upgraded to richer soil that grows faster and sells higher (see the table below). Plots must be **empty** to upgrade — harvest first.
- **Grows offline**: ripeness is stored as timestamps, so closing NextTodo or switching pages doesn't pause growth. Opening the page computes the current stage and countdown.
- **Autosave**: state lives in the plugin's own `nt.storage` key `farm.state`, synced with your account, and is saved after every plant, water, harvest and clear.

## Soil grades

Upgrade soil from an empty plot; a grade badge shows in the plot's top-right corner:

| Grade | Upgrade cost | Level | Grow time | Income |
| --- | --- | --- | --- | --- |
| Normal | — | — | baseline | baseline |
| 🟥 Red soil | 200 | Lv.2 | −10% | +10% |
| ⬛ Black soil | 600 | Lv.4 | −20% | +30% |
| 🟨 Gold soil | 1500 | Lv.6 | −40% | +60% |

- Upgrades apply to a single plot and **only work on empty plots**. The seed shop shows the plot's **actual** grow time and sell price — e.g. a radish on red soil ripens in 41s and sells for 15 coins.
- Harvest coins = `round(base price × soil bonus)`, doubled again on a big harvest.
- Harvest coins = `round(base price × soil bonus × mastery bonus)`, doubled again on a big harvest.
- Saves are version 3; older saves (without grades or per-crop stats) are migrated automatically — no need to start over.

## Crops (257 kinds, 3 per level)

- **Lv.1 has exactly 2 crops**: radish (45s, quick practice) + sunflower (30m, money maker) — one short, one long.
- **Every level from Lv.2 unlocks 3 more crops**, up to **Lv.86 (257 total)**, ordered by grow time: vegetables, fruits, flowers, grains, mushrooms and legendary crops — the slowest, moonflower, takes 680 minutes.
- The seed shop shows your level window (current + next 2 levels, 8 cards at Lv.1); higher seeds unlock as you level up.

| Level band | Highlights | Base grow time |
| --- | --- | --- |
| Lv.1 | Radish + sunflower | 45s / 30m |
| Lv.2-6 | Bok choy, strawberry, cucumber, corn, garlic, potato | 1.5 ~ 12m |
| Lv.7-12 | Sweet potato, tomato, grape, apple, peach, kiwi, mint | 14 ~ 38m |
| Lv.13-17 | Pumpkin, mango, banana, wheat, rose, coffee | 45 ~ 72m |
| Lv.18-22 | Tulip, bamboo shoot, ginseng, snow lotus, golden corn | 74 ~ 108m |

- Every crop has its own seed cost, grow time, sell price and XP; bigger investments pay off bigger. The full list lives in the in-game seed shop.
- You start with 30 coins; a few radishes are enough to get going.
- Cumulative XP needed to reach level `L` (for L ≥ 2) is `25 × (L - 1) × L ÷ 2`.
- A big harvest grants `Math.round(baseXp × 1.5)` XP.

## Seed shop

Tap anywhere on an empty plot:

![Seed shop](screenshots/phone-seeds.png)

A note at the top shows the current plot's soil grade and bonuses; grow times and prices are already converted for that grade. Seeds above your level show a lock badge; seeds you can't afford show a red price.

Tap the "Total harvests" stat card to open the harvest almanac — one row per crop with harvest count, big harvests, mastery level and a progress bar:

![Harvest almanac](screenshots/phone-stats.png)

Upgrading a plot pops a confirmation dialog with the cost and bonuses:

![Upgrade confirmation](screenshots/phone-confirm.png)

## Look and fit

- Works on phones and computers: the field is a **3×4 grid of 12 plots** on both, with larger cells on wide screens.
- Every colour comes from NextTodo's `--nt-*` theme variables via `color-mix()` — no hard-coded hex values — so it follows NextTodo's light and dark themes. It passes `npm run check -- --strict`.
- Chinese and English copy follows NextTodo's language setting.
- Asks for no permissions: it never reads tasks, never edits badges or marks, never uses the network; it only reads and writes its own `farm.state`.

![Happy Farm on desktop](screenshots/desktop-farm.png)

## Install

1. Open NextTodo → **Settings** → **Plugins** → **Add plugin** → **Install from file** (local demo mode works too).
2. Pick `NextTodo-开心农场插件-1.4.0.zip` and confirm.
3. Open **Happy Farm** from the bottom bar on a phone or the sidebar on a computer.

## Development

```bash
cd nt-farm
npm install
npm run dev            # live preview
npm run build          # type check and build dist/plugin.zip
npm run check -- --strict
```

Layout:

- `src/game.ts`: pure game logic (65 crops, levels, soil grades, planting, watering, harvesting, clearing, state normalization), no DOM.
- `src/main.ts`: rendering, delegated clicks, per-second countdown updates, toasts and saving.
- `src/style.css`: theme-variable styling and animations.
- `plugin.json` / `icon.svg` (monochrome sprout-on-soil glyph, tinted by the host theme) / `screenshots/`: manifest and assets.

Implementation notes:

- Growth progress is `(now - plantedAt) / (readyAt - plantedAt)`; effective grow time is `crop base time × grade multiplier`, and watering moves `readyAt` earlier by `base growMs × 25%` (never earlier than now + 1 second).
- Empty plots are fully tappable (`role="button"`, Enter / Space supported), so there's no tiny target to hit.
- Between stages, only the countdown text and progress bar are updated; a full re-render happens only when a crop changes stage or ripens, so buttons are never replaced mid-click.
- Leaving and reopening the page restores state from storage and recomputes stages from the current time.
- On load, malformed saves (unknown crops, bad timestamps, negative coins, wrong plot counts) are normalized; a broken save falls back to a fresh farm, and old 6- or 25-plot saves shrink to 12.
- Growth uses the device's local clock; changing the system time significantly will affect ripeness.

## Changelog

### 1.7.0

- **One-tap actions**: "Water all" / "Harvest all" buttons; the seed shop remembers your last seed for one-tap replanting.
- **Item shop** (buy, then tap a plot): Fertilizer -1h (600), Rich Fertilizer -6h (3000), Boost Ticket ×1.5 next harvest (1000), Sprinkler auto-waters a plot forever (15000).
- **Random events**: droughts (slow, clear by watering), pests (slow, tap for a reward), sparrows, earthworms and dew.
- **Festival limited seeds** (13, 🎊 badge, only available around the festival): New Year, Spring Festival, Lantern, Qingming, Labour Day, Dragon Boat, Qixi, Mid-Autumn, National Day, Double Ninth, Winter Solstice, Laba and Christmas. Lunar dates for 2026-2029 are built in from official calendars.
- Countdown text on red/black/gold soil is now light with shadow — readable on all grades.
- Seed names show mastery level (e.g. "Radish Lv.3").
- Save version 4 (old saves migrate automatically).

### 1.6.0

- **Crop economy rebalanced after QQ Farm**: the old curve paid less per minute at higher levels (Lv.5 ≈ 8/min → Lv.85 ≈ 3.6); now it rises with level (Lv.1 ≈ 12.5 → Lv.85 ≈ 54.5 coins/min), so leveling up actually pays.
- All 274 crops re-priced (cost/price/XP) on the new curve; XP rate also rises with level.
- Idle-slot crops now earn 1.8x their tier rate (incl. Lv.1 sunflower: 30min → 945 coins); Foxtail Grass stays 0/5.
- All crop ids and grow times unchanged — old saves stay compatible.
- Fixed blurry countdown / "watered" / plot-number text on dark soil grades (black / gold).

### 1.5.0

- Fixed blurry countdown / "watered" / plot-number text on dark soil grades (black / gold): light text with shadow on dark plots.

### 1.5.0

- **Idle-slot crops**: one new long-cycle crop every 5 levels (Lv.5 / 10 / … / 85), 17 in total (Corn 2h → Reishi 7d), earning about 2x the per-minute profit of same-level short crops, tagged with an "Idle" badge. They keep growing offline — plant a full field before a shift.
- **Safety-net crop "Foxtail Grass"**: costs 0, matures in 30s, sells for 5 coins (+1 XP), tagged "Free" — you can never hard-lock yourself out of coins.
- Duration display now supports days (`X d Y h` for 48h+).
- Crop total: 257 → 275.

### 1.4.1

- Fixed the plugin icon rendering as a solid black block: the icon is now a monochrome line glyph (`currentColor` on transparent background) like the built-in plugins, tinted by the host theme.

### 1.4.0

- Crop library grows to **257 kinds** (Lv.1-86): Lv.1 keeps the radish + sunflower pair, every other level adds 3 crops up to the 680-minute moonflower.
- **Windowed seed shop**: only your level window (current + next 2 levels) is listed; locked cards are dimmed with a "🔒 Locked · Lv.x" bar.
- The shop gains a fuzzy **search box**, **filters** (all / plantable / locked) and **sorting** (grow time, seed price) with a live result count.
- New **harvest almanac**: tap the "Total harvests" card to see per-crop harvest and big-harvest counts.
- New **mastery system**: every 100 harvests of one crop grant +1 mastery level worth **+10% coins for that crop**, celebrated with a ⭐ toast.
- Save version 3 with automatic migration of older saves; icon, theme variables and confirm dialogs unchanged.

### 1.3.0

- The field changes from 5×5 = 25 plots to **3×4 = 12 plots** with roomier cells; clearing costs now run #5 150 → #12 4000.
- Crop levels reworked: **Lv.1 has only 2 crops** (radish + sunflower, one short one long) and **every other level has exactly 3** — 65 crops across Lv.2-22.
- Old 25-plot saves shrink to 12 plots automatically; planted crops are unaffected.

- Crops grow from 6 to **64 kinds** (Lv.1-38): vegetables, fruits, flowers, grains, mushrooms and legendary crops; durations now format as hours.
- Plot upgrades now ask for **confirmation** first, showing cost and bonuses before spending coins.
- Redrawn plugin icon (sun + field rows + sprout + grade dots).

### 1.1.0

- The field grows to **5×5 = 25 plots** with rising clearing costs (plot 5: 150, plot 6: 400, plot 7: 750 … plot 25: 24150).
- Empty plots are **tappable anywhere** to plant, with keyboard Enter / Space support.
- New **soil grade system** (QQ-farm style): normal → red (200 / Lv.2 / −10% time / +10% income) → black (600 / Lv.4 / −20% / +30%) → gold (1500 / Lv.6 / −40% / +60%); empty plots only, with grade badges, converted seed-shop values and harvest bonus toasts.
- Saves bumped to v2, automatically compatible with 1.0.0 saves.

### 1.0.0

- First release: 6 plots (4 starter + 2 clearable), 6 crops, watering for 25% faster growth, big harvests, level unlocks, offline growth, autosave, Chinese/English, phone and desktop layouts.
