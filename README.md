# Tawa Courtyard · offline preview 0.6

Run a street café in three fictional districts. Stock the counters, manage a team, and turn the ground floor into a three-storey restaurant.

![Customers arriving from the street at Saffron Quay](Expanded-court.png)

## Play locally

Open `web/index.html` in a WebGL-capable browser. Keep the web folder together. The browser game works offline without a server. If the game is already open, refresh the tab to load the new version.

On Android 8 or newer, build the test APK using the instructions below or install `Tawa-Courtyard-test.apk` from the local preview package. Git contains the source. The APK requires hardware acceleration and a working Android System WebView. It uses a temporary app ID and a test certificate. Keep it off production channels.

## Street and kitchen

On the ground floor, customers arrive along the pavement beside the main road, enter on the right and leave through the left exit after taking their order or eating. Vehicles stay on the road. The upper floors use the lift and their own guest routes.

Station cooks stay behind their counters and only prepare food and drinks. They pause at full trays and resume as food is collected. Tap a cook or select **Upgrades → Kitchen** and choose a station for a closer view. Use **Back** to return. The floor team carries food, takes orders, clears tables and collects cash. Tap **Team** for names, jobs and idle status. The play area uses small floor rings and route arrows.

## Building and upgrades

Open the floor selector next to Team. Each district starts with a Market hall. Building all ten tables at level 20 unlocks a Garden terrace on floor 2. Reach the same milestone there for the Sky lounge on floor 3. Tap the glass lift on the south edge of the court or the floor selector. Select Open for a new floor or Ride to revisit one. The chef walks into the lift with a guest who joins the destination queue. The tracking camera follows boarding, the ride and the exit. Any food or plates on the chef’s stack are saved on their original floor. Upper floors start fresh with Mina and a stove, and give an extra 25 percentage points of profit per floor above ground. Each keeps its own wallet, kitchen, staff and progression. During active play every opened floor in the current district continues to simulate cooking, queueing, serving, dining, cleaning and collections, including during rides. Other floors have no player assistance. Put a worker on Stock food and one on Take orders for continuous service. Assign Collect cash to deposit the money automatically. The floor selector shows orders served and total cash including the till. Pausing stops all shifts.

Closing the game, hiding the browser or leaving the district switches to capped offline estimates. Individual guests and their queue positions are recreated when the district loads again. The saved balances, rosters, upgrades and inventory persist.

Upgrades has four tabs. Chef improves speed, capacity and profit. Kitchen improves cooking speed, tray capacity and dining tips. Crew lets you train staff and recruit at level 10. Floors lets you change levels. The colored bars show purchased ranks. A price in gold indicates an affordable upgrade and a level number indicates a locked one.

## Managing a shift

Mina is available for free in each district and starts on the till. Hire up to five more workers under Upgrades from level 10. Tap Team or a worker in the court to open the live roster. It shows each person's current task, including the reason they are idle. Scroll to see the entire crew. Select a worker and the camera follows them until you close the panel. The game continues to run while the panel is open. Select a hired worker and choose Ride together to take that worker to another unlocked floor. The worker moves with their current training and assignment. Finish any delivery first. Mina stays on her home floor and a worker cannot move into a slot already occupied by their counterpart. When the lift lobby is congested the ride may time out and can be requested again.

Choose Stock food, Take orders, Clean tables, Collect cash or Take a break. Each assignment lasts until changed. A worker finishes carrying any existing load first. One worker can cover both queues at the till. If another is already there, the remaining cashier waits for reassignment. Assign that person to another job. A worker on break remains off duty until reassigned. Assign at least one stocker and one cashier for offline income.

The default follow camera uses a tilted perspective. Switch to Overview to see the whole court. Drag or use WASD to move relative to the screen.

## First shift

Tap the bottom objective to follow the teal route. Start with Vada pav, deliver to the counter and collect payment at the till. Tap Overview to see the whole court or Follow for the tracking camera. Tap an object or an open spot on the floor to walk there. Drag or use the arrow keys or WASD for finer control. Each guest orders one to three portions. A customer with a second item in the order will wait for it. Restock drinks at either counter. Tap the gold grid or walk onto the marked site and stop to invest. The **Next** row shows the upcoming level, construction and remaining cost. Tap it or the level bar to open your neighborhood map. Scroll along the path and select any stop to see its cost. Green means complete, gold means next, and brown means locked. Go build walks to the next site. The island overview allows travel between unlocked courts. All geography is illustrative and uses no real map data. Partial investments are saved. Walk used plates to a bin to free up tables.

The Upgrades menu opens gear at step 7 and staffing at step 10. A stocker plus cashier generates offline earnings for up to two hours. A cash collector moves money from the till into your balance. Use the level bar → Islands to revisit unlocked cities. Pause opens sound and local save controls.

## What is included

- Saffron Quay, Copperleaf and Palmveil use a common footprint with different stove orders, seating sequences, architectural details, palettes, menus and prices. Floor trim changes at major stages. The later cities use additional profit upgrades where the design lacks detailed pad lists.
- The JS simulation runs inside a local browser or Android WebView. No Unity project or Blender files are needed. Models, lights, materials, and procedural textures are in web/scene.js. Balance and unlock data are in web/data.js. Simulation, controls, UI updates and save logic are in web/game.js.
- Staff navigate a grid to pick up and deliver items. Guests line up, wait, take orders to seats or exit, and leave used plates. Walking uses reserved seats, obstacle boundaries and separated body centers. Characters use jointed knees and elbows, carrying poses, reaching and eating motions. In tight spaces characters may wait or detour. Collision checks cover body centers. Hands, clothing and carried dishes may still overlap visually. Construction can reposition an actor if a new table occupies its prior position. People in motion and the queue are recreated on a reload. Cooking capacity upgrades multiply production at the existing station. Several foods share a model. Seats, rider orders and movement are simplified. The art is a textured 3D prototype.
- This version omits ads, purchases, analytics, daily events, premium currency, notifications, additional regions, and store services. It does not implement every milestone in the design.

## Browser checks

With Node.js, Playwright and its Chromium browser installed, run `node smoke.cjs` in this directory. It uses an isolated test profile, clicks the objective and upgrade controls, verifies a save reload and exercises the staff and customer simulation in each city with test progress. Tests use simulated game time. Run `node shift-check.cjs` to verify the Next button, unobstructed view, direct cook selection, stove activity and roster. Additional scripts are team-check.cjs for job changes, floor-check.cjs for progression and purchases, crowd-check.cjs for body separation and static obstacle checks, and lift-check.cjs for passenger travel, live floor simulation, staff transfer and reloading.

## Rebuild locally

With a JDK, Android platform 36 and Windows build tools 36 installed under their respective licenses, run the following from this folder in PowerShell. Substitute your SDK and JDK directories.

```powershell
.\android\build.ps1 -Tools 'C:\Android\build-tools\36.0.0' -Platform 'C:\Android\platforms\android-36' -Jdk 'C:\Program Files\Java\jdk-26.0.2' -Scratch "$env:TEMP\TawaTestBuild"
```

The script replaces the test APK and creates a disposable test key under Scratch. The password is public by design. Never use this key to release an app. A different test certificate will prevent an in-place upgrade. Uninstallation can erase saves. The web directory alone is the static browser build.

## Release review

Test on physical Android devices for launch, rendering, safe areas, low memory, backgrounding, saved state, offline play, and sustained frame rate. Playtest the economy without accelerated cash. Review the final app name, artwork, publisher identity and territories. Prepare a production application ID, protected upload key, signed release bundle, store listing, audience and rating declarations, privacy policy, Data safety answers and required testing in the publisher's Play Console. The game is a development preview. It has no store release.

See [rights and data notes](RIGHTS-AND-PRIVACY.md).
