# Happy Farm

A farming mini-game plugin for NextTodo: plant 204 crops, water them, wait to ripen, and harvest coins and XP. It includes soil grades, items, random events, pests and droughts, mastery collection and harvest stats. Crops keep growing in real time even after you close the page.

![Happy Farm on a phone](screenshots/phone-farm.png)

## How to use

1. After installing, open NextTodo and tap Happy Farm in the bottom bar on a phone, or under Plugins in the sidebar on a computer.
2. **Plant**: tap an empty plot to open the seed shop, then pick a seed. The shop supports search, filters (available / locked only) and sorting, and shows crops for your level and up to two levels ahead.
3. **Water**: each plot can be watered once, cutting 25% off its remaining grow time.
4. **Harvest**: when a crop is ripe, tap Harvest for coins and XP; harvests can trigger a Lucky Harvest.
5. **Expand and upgrade**: start with 4 plots and clear more up to 12 (3×4); empty plots can be upgraded to red, black or gold soil for faster growth and higher sale value.
6. **Items and events**: buy fertilizer, pesticide, water buckets and more in the item shop, then use them on a plot; random droughts and pests appear and can be handled by watering, removing pests or using items.
7. **Collection and stats**: tap Total harvests to see harvest counts, lucky harvests and mastery for each crop; each mastery level adds 10% coins for that crop.

## Settings

- No setup needed: your farm is saved automatically in the plugin's own storage, `farm.state`, and syncs with your NextTodo account.
- Text follows NextTodo's Chinese/English language and light/dark theme. Crops grow by the device's local time and keep growing while the page is closed or you switch pages.

## Permissions

- Requests no permissions: it does not read or change tasks, write badges, use the network or send reminders.
- Only reads and writes its own storage key, `farm.state`.

## FAQ

- **Out of coins?** Plant Foxtail Grass, a free safety crop, to earn coins again.
- **Why is a crop taking longer?** The plot may have a drought or pest; water it, remove the pest or use an item as prompted.
- **Does progress carry over to another device?** Progress is stored in `farm.state` and synced with your account, so sign in with the same account to continue.
