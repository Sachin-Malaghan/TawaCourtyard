# Development handoff

Tawa Courtyard 0.28 runs the same offline JavaScript game in a local browser and in an Android WebView. Start with [Play](../README.md#play) for the current game, the [expansion requirements](../README.md#open-sites) for economy changes and [Testing and rebuilding](../README.md#testing-and-rebuilding) for commands.

## A new player's first visit

| Player action | What should happen |
| --- | --- |
| Buy the first plot | ₹500 becomes ₹150. Movement stays outside the plot. The countdown appears on the work site. **Finish free** completes the first clearing after a short crew animation. Waiting also works. Later sites keep their timed chores. |
| Build the counter | The gold task opens the purchase panel. Confirmation walks to the grid and pays ₹55 in stages. The starter stove and sink arrive with the counter. |
| Choose a table | All six positions are valid. The task opens the suggested position. A dotted spot opens that position's price and duration. Confirming costs ₹50. |
| Hire the cook | **HR & skills → Hire a cook** spends the last ₹45. Customers enter only once the restaurant is open. The cook stays in the kitchen. |
| Serve guests | Follow the stove, billing counter and seated guest. Collect the sale and return used dishes to the sink. The first three guests at Tawa House wait while the player learns. The gold task and the arrow are alternative ways to walk to the target. |
| Recruit help | Three personal deliveries unlock a server. At baseline prices the first three sales yield ₹47. Mina costs ₹38. Teach Stock and Service under Team. Managers automate assignments later. The owner still chooses upgrades. |

The design intentionally separates a shared till from spendable cash. A new site starts at lower earnings. A paid grid is a project until construction finishes. A pending table cannot satisfy the next plot's unlock conditions. Check the existing seven-step path for older saves before changing the three-step opening.

## Where to work

| Concern | Modules and boundaries |
| --- | --- |
| Startup and state | [main.js](../src/main.js) initializes the save and scene, advances the simulation and updates the camera and HUD. [session.js](../src/core/session.js) separates the runtime, view objects and controls. |
| Venue design | [venues.js](../src/content/venues.js) defines restaurant identities, prices and progression. [layouts.js](../src/content/layouts.js) owns spatial arrangements. [opening.js](../src/content/opening.js) defines the checklist and interaction pads. Keep the walk target clear of the final furniture footprint. |
| Economy and time | [economy.js](../src/core/economy.js) quotes costs, gates plots, applies payments and finishes jobs. [revenue.js](../src/core/revenue.js) computes guest bills. [projects.js](../src/content/projects.js) defines clocks and cleanup. [construction.js](../src/sim/construction.js) resolves deadlines and payments. |
| Movement and service | [shift.js](../src/sim/shift.js) owns each tick and player interactions. [grid.js](../src/sim/grid.js) and [navigation.js](../src/sim/navigation.js) handle reachability and movement. [guests.js](../src/sim/guests.js) manages seats, queues, dining and departures. [team.js](../src/sim/team.js) assigns and performs work. |
| Teaching the player | [objectives.js](../src/ui/objectives.js) selects the next instruction and its action. [hud.js](../src/ui/hud.js) displays it. [markers.js](../src/ui/markers.js) projects world targets. [training.js](../src/ui/training.js) and [guide.js](../src/ui/guide.js) cover lessons and help. [menus.js](../src/ui/menus.js) connects the panels to the simulation. The actual controls and CSS are in [index.html](../web/index.html). |
| 3D presentation | [engine.js](../src/art/engine.js) provides shared Three.js primitives and mesh baking. [render.js](../src/art/render.js) updates visible scenes. [ground.js](../src/art/ground.js) lays road, paving, lawn, deck and stone textures in world metres, so long pieces stay sharp and join up. [marina.js](../src/art/marina.js) draws the seafront marina and the Banyan Park ferris wheel and carousel; the park's `solids` keep walkers clear of them. [sky.js](../src/art/sky.js) draws the sky gradient and street-level clouds from the colour of the hour. [vehicles.js](../src/art/vehicles.js) builds reusable car and bus bodies with separate rolling axles. [street.js](../src/art/street.js) places road props and moves traffic. [camera.js](../src/ui/camera.js) and [completions.js](../src/ui/completions.js) track player and build events. |
| Storage and Android | [persistence.js](../src/core/persistence.js) loads and migrates local progress. [Game.java](../android/Game.java) hosts the browser build. [build.ps1](../android/build.ps1) packages the contents of web into Android assets. |

## Debugging and verification

* Use **Pause → Master key · Tester controls → Start test mode** to work with an in-memory copy. Start on vacant land for onboarding, load a level for progression, or choose the full property for crowd and rendering tests. Return to the normal save afterwards. Avoid clearing the player's browser or app data.
* On pre-city saves, normalize supplies a fresh city ledger. Existing cafés retain teams and equipment. Appoint CEOs manually. The save key is `tawa.property.3`. Preserve existing job deadlines, partial payments and table choices on reload. Guests and active staff errands are reconstructed. Store playTime in seconds and resume it without charging background time. Legacy stamp values may be in milliseconds. Check both a fresh game and a resumed one.
* [tests/state.cjs](../tests/state.cjs) bundles simulation exports in memory for Node tests. Touch tests use the generated browser bundle. Rebuild after edits before interpreting browser failures. The game intentionally works from a local file URL.
* For screenshots in PowerShell, set `$env:SHOTS='1'` before the relevant browser test. Unset it with `Remove-Item Env:SHOTS` afterwards. This writes real scene captures into the repo root. Inspect the images and stage only intended changes. [Street](../Street.png) and [close view](../Street-close.png) use a dedicated test camera.
* For a versioned test build keep package.json, package-lock.json, Android versionCode and versionName, the pause panel and release notes consistent. Keep the preview certificate outside the project and reuse it for updates. Confirm that the signed APK contains exactly the tested browser assets. Browser touch emulation cannot verify phone performance or Android lifecycle behavior.

## Seafront and restaurant progression

[Expansion rules](../src/content/expansion.js) hold the project dependencies, seat count, local level, refit gates and coastal coordinates. A project has a visible asset position and a reachable payment point. Keep these aligned with [siteFor](../src/content/opening.js) and the walkable areas in [grid.js](../src/sim/grid.js). A team hire uses the office. Cooks use their own station. The first land purchase is a menu action during which the owner stays outside.

Reservations use both table index and chair index. A table can serve four diners. Keep preparation, service, cleaning and guest assignment away from fixtures under renovation. A new installation can leave earlier stations running. A full interior project suspends service. Optional VIP priority changes the queue and worker order without changing the guest's quoted multiplier.

[Resort simulation](../src/sim/resort.js) handles campaign spending and scheduled bookings. The first shop stores shared coastal purchases. [Beach rendering](../src/art/shore.js) handles waves, shoreline walkers, deck visitors, cottages, pool and night lighting. [Beach menus](../src/ui/shore.js) use normal project payments. Render visibility must never determine sales. Android and browser lifecycle handlers pause both the simulation and work timers.

Run [resort simulation tests](../tests/resort.cjs) for purchase routes, chairs, refits, priorities, marketing, washrooms and revenue. Run [resort touch tests](../tests/resort-view.cjs) for focus, tester isolation, night mode and seafront cameras. The inspection test taps the VIP control before editing a table. Keep badges outside dining edit mode to avoid capturing taps on the table.

The washroom approach splits from the exit before the corner. Guests walk back onto the promenade beyond the main flow. Keep this one-way route and run the full-capacity marketing scenario at all three simulation intervals.

## City preview and crew rewards

Keep [districts](../src/content/districts.js) separate from restaurant IDs. The [operations panel](../src/ui/city.js) uses appointment indices 0–5 for restaurants and 6–11 for district directors. The first six use the local checklist in economy.goals, including the final café. The next restaurant checks both its immediate predecessor’s CEO and company milestones. The generic CEO check must stay out of the appointment checklist itself.

[City simulation](../src/sim/city.js) checks the purchase index and the length of the staffed project list. Only one built site can await a CEO. The shared 30-second income clock and voyages use active simulation seconds. Reservations and final payout are separate. Debit at dispatch and store the locked value, type and remaining time. On arrival, credit once and clear the voyage. Kitchen orders pack preserves in economy.credit. A café CEO’s remittances go to the wallet. City revenue enters the shared till and lifetime sales.

[City scene](../src/art/districts.js) keeps one model per town block and rebuilds at most one block per frame. [Buildings](../src/art/urban.js), [transport](../src/art/transit.js) and [port](../src/art/port.js) share world coordinates. Moving meshes remain separate from baked geometry. The port camera looks west of the seafront. The city camera uses a copy of a site position for mutable pan. Use **Explore full city** in the developer sandbox. Check [trade simulation](../tests/trade.cjs) and [touch and sandbox tests](../tests/metropolis.cjs) as well as the full suite.

[Free gifts](../src/core/rewards.js) use order thresholds and the saved cards array. Previous managers grant eligibility. [Kitchen batches](../src/sim/batches.js) track batchUsed and refill on each shop. The clock advances in simulation time, including for offscreen shops. Use the supply-clock selector for restocking and data-marker work-0 for the first restaurant's construction.

Run [city tests](../tests/city.cjs) for zero-time motion, gifts, capacity and refill recovery. Run resort tests for both seating rows and rotating views. Check the new [lighting](../src/art/ambience.js) after the static geometry bake and [burner](../src/art/burner.js) during active production. A dark or offscreen burner must never be used to infer kitchen state.

## Goals, city ranks and the street view

[Engagement content](../src/content/engagement.js) holds ranks, medal tiers and the unlock number `streetRank`. [Engagement rules](../src/core/engagement.js) keep state in `progress.club`. Goals compare a saved starting count with counters that already exist, so older saves need no migration. The calendar date only picks the next set. It must never pay for closed time, remove a stamp or deal twice when the clock moves back. Goals open at `goalsFrom` (3 orders), so a new player reaches a first claim early. Players below level 4 get a short first set, and VIP goals wait for `vipFrom`, the level at which VIP guests start to arrive. Never deal a goal the player cannot finish yet.

[share.js](../src/ui/share.js) redraws the current view, copies it to a 1080 × 1350 postcard in the same call (the WebGL buffer is cleared after each frame) and passes it to `window.TawaShare` on Android, `navigator.share` in browsers that have it, or a download. [Game.java](../android/Game.java) serves the single cached JPEG through a private provider with a read grant. Keep it player-initiated, with no balance or personal detail in the picture. Run [share tests](../tests/share-view.cjs).

The street view is the first step toward the planned third-person game. [stroll.js](../src/sim/stroll.js) owns a separate walker, building footprints, doorsteps and traffic that yields. The simulation player stays at the cafés, so staff routes never depend on this mode. Footprints and models both read [the town plan](../src/content/town.js), so a building and its walls move together. [street.js](../src/ui/street.js) handles the two-thumb controls. [minimap.js](../src/ui/minimap.js) draws the corner map, the turning street map, the compass and the full plan. To open the third-person game earlier or later, change `streetRank`. To make it the main mode, call `stroll` from the rank-up event in main.js.

The owner asked for environment sound with no music or tones. [foley.js](../src/art/foley.js) computes each sound once as samples. [audio.js](../src/art/audio.js) loops them per place and plays `applaud` for achievements only. Routine sales, deliveries and collections stay silent. Avoid many live oscillators and bass below 160 Hz, which crackled on a phone. Sound stops when the app is suspended. [Game.java](../android/Game.java) pads a container around the WebView for the system bars, because WebView ignores its own padding.

Run [engagement tests](../tests/engagement.cjs) for goals, stamps, medals, ranks, reachable doorsteps and yielding cars. Run [engagement touch tests](../tests/engagement-view.cjs) for overlap of the controls on six screen sizes. Set `GPU=1` to run it on real graphics hardware.

## Free movement for the player

People never block the player and the player never blocks people. `owner` in [shift.js](../src/sim/shift.js) moves with no crowd obstacles, and the player is left out of the `people` list that guests and staff avoid. Do not add the player back to either list, because the owner asked for uninterrupted control. Walls, fixtures and construction still use `walkable`. [Free movement tests](../tests/free-movement.cjs) cover both directions.

## Day and night

[clock.js](../src/core/clock.js) holds the lengths, the crowd increase and `skyTick`. `night` and `skyTime` live in the save, and only play time counts. `demandFactor` shortens the gap between guests at night. [Beach rendering](../src/art/shore.js) fades the light and calls `nightfall` in [glow.js](../src/art/glow.js). That module lights the city: each wall texture gets an emissive picture of lit windows (eight bays by eight floors, so it repeats less than the wall), and each street lamp gets a halo and a ground pool, gathered into one mesh per block by `gatherLights`. Every vehicle model carries a headlight beam on the same material. They are shared materials that stay hidden by day, so daytime draw calls are unchanged. Pooled models copy their materials with `lightCopy`, which keeps the copies on the switch. [nightlife.js](../src/art/nightlife.js) adds people outdoors. Run [day and night tests](../tests/day-night.cjs) after changing any of these numbers, because a faster queue can jam the aisles.

## Ingredient stock

[pantry.js](../src/core/pantry.js) holds pack sizes, prices and reordering. `food` is missing in older saves and then counts as a full pantry. A portion costs 12% of the current meal price, so stock keeps pace with income. An empty pantry halves the cooking pace and never stops it, because a player without money must still be able to earn. Run [pantry tests](../tests/pantry.cjs) and [pantry touch tests](../tests/pantry-view.cjs).

## Unlock checklists

[requirements.js](../src/core/requirements.js) lists what land, upgrades and districts need. The rules themselves stay in `quote`, `gate` and `buildLock`. When a rule changes, change both. [Requirement tests](../tests/requirements.cjs) compare them on thousands of random properties and fail on any difference. [needs.js](../src/ui/needs.js) draws the list and links each row to the right screen. Run [unlock touch tests](../tests/requirements-view.cjs) after changing the signs or panels.

## Parallel work and automatic upgrades

A café keeps its first job in `work` and further jobs in `more`, so older saves load unchanged. Read them through `works`, `restoring` and `busy` in [expansion.js](../src/content/expansion.js), never through `work` alone. [upkeep.js](../src/sim/upkeep.js) holds the manager's level, spending share and pace. It pays through `contribute`, like the player, and records the total in `keeperSpend`. Run [upkeep tests](../tests/upkeep.cjs) and [upkeep touch tests](../tests/upkeep-view.cjs). Several jobs can empty tables at any moment, so guests need a way out of every mix of furniture. `lane` in [navigation.js](../src/sim/navigation.js) orders the merges and lets a diner who has waited four seconds squeeze past. Run [mixed table tests](../tests/mixed-tables.cjs) after changing aisles, chairs or merges.

## Small and slow phones

[quality.js](../src/art/quality.js) picks the graphics level. Automatic starts at Medium and steps down to Low when frames stay slow, then remembers that in `slow` for the next launch. Each level draws a set number of pixels per screen point: Low 1.25, Medium 2, High 3, never more than the screen has. Phones have 2.6 to 3.5, and below about 2 the picture is stretched and looks soft at every zoom, so keep Medium at 2 or above. Upgrades rebuild a café model, so `draw` rebuilds one café at a time and only near the view, and `bake` must stay free of copies. Keep the near plane tied to the camera distance, or floors flicker on phones. Do not blur the live canvas with `backdrop-filter`. Old system web views lack newer drawing calls, so test for them before use. Run [slow phone tests](../tests/slow-phone.cjs).

## Harbour, full-size city and one owner

[harbour.js](../src/art/harbour.js) draws the kiosk, pier, boats, floating restaurant, lighthouse and the buoys around free plots. A model is made when first needed. `coastAfter` in [expansion.js](../src/content/expansion.js) sets the order, `resortRates` the income, and `overWater` in [grid.js](../src/sim/grid.js) the walkable decks. Beach designs are original. Do not copy art from other games.

[town.js](../src/content/town.js) is the town plan in metres: circus, boulevards, streets, blocks, buildings, places for sale and car routes. [town.js in art](../src/art/town.js) draws it. A place lists its neighbours in `after`, its price, building time, income and the CEOs it needs. To grow the town, add a column or row, put new ground on it, and add an entry to `places` with a drawing in `draw`. Cafés on a roof only need a `roof` box. `placeLock` and `buildPlace` own the rules, and `placeNeeds` lists them for the player. Run [town tests](../tests/town.cjs) after any change. They walk to every door, ride the lifts and check that car routes never meet.

[CITY-SCOPE.md](CITY-SCOPE.md) holds the scale table for every model. [buildings.js](../src/art/buildings.js) is the building kit. [The twenty types](../src/content/buildings.js) are data: a wall, a ground floor, balconies and a roof, each drawn in three detail levels by `drawKind`. `row` in the town plan sets them wall to wall along one side of a block, where a number leaves a gate, and `footprint` gives the walls the player meets. One-off buildings still use `[x, z, width, depth, floors, colour, glass]`. [vehicles.js](../src/art/vehicles.js) has a full and a simple model of each vehicle. `rideRoute` in the town plan finds the way for a rickshaw along the road grid, and `beginRide`, `endRide` and `pace` in [stroll.js](../src/sim/stroll.js) run it. Run [scale tests](../tests/scale.cjs) after changing roads, buildings or stops.

[bench.js](../src/art/bench.js) is the 40-block speed test. It has its own scene and draws every building, tree and vehicle type as instances. The main loop hands over to it completely, so nothing in the game moves or saves. It uses the same types and `fullBlock` as the town.

[pool.js](../src/art/pool.js) draws many copies of one model in one call per material. [cityset.js](../src/art/cityset.js) uses it for every building and tree of the town: `setBlock(key, lots, plants)` takes world metres, and copies change detail level with distance. A block drawing only notes its trees in `userData.trees`. Far vehicles are copies too, so call `detail` after moving a vehicle and `flushFleet` once per frame. `bake(root, true)` also keeps a light version without small parts, and `showFar` switches to it when the view is wide. Finished blocks have `matrixAutoUpdate` off: rebuild them instead of moving their parts.

`follow` and `stroll` in [menus.js](../src/ui/menus.js) hand the owner's position between the property player and `ui.walker`. `ui.away` is true while the owner is out. Never start a view from a fixed point. Buttons used beside the stick must act on `pointerup`, because phones send no click for a second finger. A car beside the owner drives on, so it cannot block a crossing. Sound levels come from `hear` in [audio.js](../src/art/audio.js). Run [roaming tests](../tests/roam.cjs).

## Upgrade pacing and button checks

`secondsFor` in [projects.js](../src/content/projects.js) and `fixturePrice` in [economy.js](../src/core/economy.js) set time and price from player level, item rank, earlier refits and other jobs in the café. Interiors close the café, so their time has a low limit. A started job stores its end time in `until`, so a later rewarded-ad speed-up only needs to move that value. No ad SDK is included. Adding one changes the offline and privacy statements.

[buttons.cjs](../tests/buttons.cjs) taps every button on every panel and checks the live screens at three phone sizes. It fails when a button is covered, too small or does nothing. Run it after any interface change. [taps.js](../src/ui/taps.js) makes buttons work while another finger is down.
