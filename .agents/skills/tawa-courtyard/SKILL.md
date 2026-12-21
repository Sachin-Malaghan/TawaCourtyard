---
name: tawa-courtyard
description: Change or verify Tawa Courtyard's offline browser and Android game in this repository. Use for its tutorial, restaurant growth, team AI, movement, 3D assets, local saves, regression tests and preview builds.
---

# Tawa Courtyard

Read [AGENTS.md](../../../AGENTS.md) and the relevant table in the [development handoff](../../../docs/DEVELOPMENT.md). Treat the [README](../../../README.md) as the current player journey. Follow the active request when it changes the design.

## Choose a starting point

| Request | Trace the behavior | Check it from the repository root |
| --- | --- | --- |
| Getting started or gold arrows | Compare the opening step, the objective's action and the menu confirmation. Keep manual movement and one-tap walking consistent. | node tests/mobile.cjs and node tests/grid-touch.cjs |
| Land, table costs, growth or timers | Trace quote, job token, partial payments, deadline and completion. Exercise a saved game as well as fresh progress. | node tests/projects.cjs and node tests/gameplay.cjs |
| Guests stuck, staff assignments or layout | Check the chosen seat, approach pad, clean route, exit aisle and role. Test every first-table position. | node tests/operations.cjs, node tests/first-shift.cjs and node tests/flow.cjs |
| Seafront, night, marketing, refits or lifecycle | Exercise paid site routes, four concurrent diners, focus loss, test isolation and shared revenue. | node tests/resort.cjs and node tests/resort-view.cjs |
| Goals, ranks, minimap, street view or sound | Read the engagement section of the development handoff. Keep closed time unpaid and stamps permanent. | node tests/engagement.cjs and node tests/engagement-view.cjs |
| Art, road traffic or camera | Reuse geometry and bake static pieces. Keep moving parts separate. Inspect the normal play view as well as close zoom. | node tests/street.cjs, node tests/completions.cjs, node tests/inspection.cjs and node tests/land-view.cjs |

## Finish the update

* Run the relevant Node simulations while iterating. Build with **npm run build** before browser checks. Run **npm test** for the complete game suite. The browser tests read web/game.js. A stale bundle can hide a source regression.
* Try **Pause → Master key · Tester controls → Start test mode** to explore without altering a normal save. Use the vacant-land and full-property presets to check both ends of progression.
* For Android, follow the [packaging instructions](../../../README.md#testing-and-rebuilding). Reuse the local test certificate. Distinguish browser emulation, signature verification and real device testing in the report.
* Keep player help, tests and the handoff aligned with changed behavior. Check the [asset and local data record](../../../RIGHTS-AND-PRIVACY.md) when adding dependencies or data flows. Use the repository delivery guidance in AGENTS.md within current authorization.

## City and kitchen checks

Use [the city handoff](../../../docs/DEVELOPMENT.md#city-preview-and-crew-rewards) for gift progress, finite production, night lights and district boundaries. Run node tests/city.cjs, node tests/resort.cjs and node tests/resort-view.cjs. Check both sides of a four-seat table, rotated touch movement, a paused refill and an unpurchased coastline. Keep city sites outside the six restaurant indices. For CEO handoffs, cargo and city construction run node tests/trade.cjs and node tests/metropolis.cjs. Check the first handoff on normal progress, restore a saved voyage and inspect the full city preset. Verify that the warehouse, director choices and earned Stars never leak from tester mode.
