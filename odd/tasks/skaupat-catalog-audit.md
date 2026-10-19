# S-kaupat catalog audit (Prisma Kuopio)

## Objective
Pick the best product per catalog item at Prisma Kuopio on price and quality, fix links and prices in `public/js/defaults.js`, and report.

## Problem
Catalog prices were estimates and products were chosen to match recipes, not compared. Audit (2026-10-19) found 23 of 55 linked EANs do not exist in S-kaupat at all, and cherry tomatoes are not stocked at Prisma Kuopio.

## Scope / constraints
- Data source: S-kaupat GraphQL API (`api.s-kaupat.fi`, store 590778791). Live store prices, nutrients, ingredients.
- Quality for a 2400 kcal / 190 g protein cut: protein per euro and per kcal, meat content, no brine/water fillers, sensible fat %.
- Keep catalog ids, units and recipe quantities stable; change packQty only to match the chosen pack.
- Seeded catalog only; existing users keep their data unless a migration is added.

## Tasks
- [x] T1 Collect candidates and verify every linked EAN at Prisma Kuopio
- [x] T2 Rank candidates per product (price + quality) and choose — picks in temp `skwork/picks.json` (46 changed, 12 kept); spot-checked 5 key EANs against live data
- [x] T2b User decision: apply all swaps except salmon (salmon keeps Rainbow 250 g, link valid)
- [x] T3 Update `PRODUCTS` in defaults.js (57 rewritten, salmon untouched); dish names follow (turkey → chicken, blueberries → berries). Catalog ids kept stable for existing data. All 58 links verified at Kuopio via API.
- [x] T4 Migration v3 (DATA_VERSION 3): upsert products + dishes by id, custom products kept
- [x] T5 `node scripts/check.js` → ALL CHECKS PASSED (58/58 linked, v2 → v3 asserts)

## Next
Commit when the user asks. Dish macros are hand-set and were not recalculated for the new products.

## Checks
`node scripts/check.js` (TDD off: no project TDD config).

## Progress
- T1: 58 products queried; 23 dead links, 1 not stocked at Kuopio (cherry tomato). Several prices off (chicken breast 15.99 vs 12.99, blueberries 17.99 vs 13.15, cottage 2.39 vs 1.39).
