# Week 2 routine adjustments

## Objective
Apply the week 1 review: set working weights from logged sessions and swap exercises that did not work, keeping the farmer carry.

## Problem
The app suggests the heaviest set of the last session, so pyramided week 1 sets (leg curl 55, incline press 15, lateral 10…) would drive week 2. Editing "Start kg" does nothing once an exercise has history.

## Scope / constraints
- `startFrom` (ISO date) on an exercise: history before it is ignored when suggesting the next weight, so `startWeight` applies again.
- Editing "Start kg" in the routine editor sets `startFrom` to today.
- Migration 6 applies the working weights, swaps and cues to the stored routine. Workout logs untouched.
- Swaps: chest-supported row → seated cable row (neutral grip) 30 kg; supported split squat → cable pull-through 20 kg.
- Cues/reps: hip thrust 8-10 with 2s pause; back extension 3x10 neutral spine.
- TDD: off (no project config); runner `npm run check`.

## Tasks
- [x] T1 `suggestion` honours `startFrom`; editor sets it when Start kg changes
- [x] T2 Defaults + migration 6 with working weights and swaps
- [x] T3 Checks in `scripts/check.js`; `npm run check` green

## Acceptance
- Week 2 suggestions equal the working weights; progression resumes after the next logged session.
- `npm run check` passes.
