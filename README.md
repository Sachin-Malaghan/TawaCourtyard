# Tawa Courtyard · offline preview 0.28

Buy the first plot and grow one restaurant into six on a single property. The simulation keeps every open venue running. Appoint CEOs, develop six city projects and trade goods by sea. The player controls construction, recruitment and spending.

![Tawa City with the full set of projects](Tawa-city.png)

## Continue development

Start with [AGENTS.md](AGENTS.md), the [development handoff](docs/DEVELOPMENT.md) and the [Tawa Courtyard skill](.agents/skills/tawa-courtyard/SKILL.md) for a new chat. The handoff connects game rules, source modules and the tests for each workflow.

## Game code

Start with [src/main.js](src/main.js) and [the game modules](src/). The [Android project](android/) wraps the offline browser build. The [tests](tests/) cover progression, movement, mobile interactions and saves.

## Play

Rupees (₹) are game money earned in play. Starting land and all purchases use them. There are no real-money purchases.

* The map in the top right corner shows your cafés, building work (orange), VIP guests (purple) and the city. Tap a place to go there.
* **Goals** opens after your first 3 orders, with a short first set. Three goals arrive each calendar day. Finishing all three earns a stamp, and seven stamps pay a bonus. Stamps never expire and a missed day costs nothing. Medals reward lifetime progress. No money is earned while the game is closed.
* **Share a picture** in Goals or Pause turns your current view into a postcard with your city rank, cafés and meals served. You choose where it goes in the phone’s own share menu. A browser without one saves the picture instead.
* Cafés, CEOs and districts raise your city through seven ranks. At rank 2, **Walk** opens a third-person street view, and every road, pavement, lawn and plaza of the town is open to you. The left thumb walks, the right side of the screen looks around, and **Run** speeds you up. The map turns with you and opens full size when tapped. For longer trips tap the map and choose a place: a free auto-rickshaw drives you there, and **Arrive now** skips the ride. Visit each gold ring for a small daily bonus. On a keyboard use WASD, Shift, Q and E.
* The game plays environment sound only: café chatter, waves, birds, traffic and crickets at night. A crowd cheers when you finish a build, claim a reward or reach a level or rank. Sounds fade as you move away from the sea, the cafés and the roads. Set the volume under **Pause → Environment sound**, and people, sea, traffic, birds and cheers one by one under **Pause → Sound levels**.
* Twist two fingers to orbit while pinching to zoom. On a keyboard use Q and E to turn and R to reset. After 14 quiet seconds in follow mode, the task prompt highlights the next action.
* Each staffed kitchen makes 3, 8 or 12 meals per full batch at kitchen levels 1, 2 and 3 when all stoves have cooks. A supply timer counts down for 8, 6 or 4 seconds at the kitchen. Upgraded four-seat tables have two diners on each side.
* Open free gifts in **HR & skills** at 5, 14 and 28 total orders. The Manager card unlocks recruitment. Spice master cuts the restock wait by a quarter. Festival host raises VIP earnings by 10%.
* Beach walkers arrive from the beginning. Guests relax beside the reflecting pool. After three orders, **Expand → City operations** shows the handoff goals, project prices and cargo desk.

[Crew gifts](Crew-gifts.png) · [Two-finger view](Touch-orbit.png) · [Dining view](Dining-angle.png) · [City site map](City-sites.png) · [Full property](Full-property.png)


Download the repository and open [web/index.html](web/index.html) locally. You can also install the locally built **Tawa-Courtyard-test.apk** on Android 8 or newer with OpenGL ES 3 and an up-to-date hardware-accelerated System WebView. The browser and Android app keep separate saves. Refresh a previously open browser tab.

Start with ₹500. Tap **Buy land** to spend ₹350. Your owner waits on the pavement during the 45-second cleanup. Tap **Finish free** on the plot or on the bottom task to finish immediately after a short cleaning animation. On later plots each gold **−25s** task saves time. Four optional tasks save up to 100 seconds. Each countdown appears above the work site. Watch the trees and debris disappear as the crew prepares the floor.

[Clearing a plot](Clearing.png) · [Table lesson](Table-lesson.png) · [Hiring a cook](Cook-lesson.png) · [Team duties](Duty-lesson.png)

Follow the gold action at the bottom of the screen. The three segments show progress through setup, then the first three meals. Team and Expand appear after the first three orders. During the first nine orders arrows point to the next button or station. **?** reopens the checklist. When you buy an item your character walks to its marked grid. Stay there to pay, or walk away to pause.

| Opening task | Cost at Tawa House |
| --- | ---: |
| Choose **Build → Build counter**. A stove and sink are included. | ₹55 |
| Tap **Choose** for the suggested spot or tap any dotted rectangle. Confirm **Build table**. | ₹50 |
| Choose **HR & skills → Hire a cook**. | ₹45 |

[Opening guide](Guide.png) · [Building the counter](Construction.png) · [Choosing table positions](Table-positions.png) · [Hiring arrow](Cook-arrow.png)

You start serving with one table, one cook and ₹0 in your wallet. The cook prepares food automatically. Your first three guests at Tawa House wait as long as you need while you learn. Guests take seats as soon as the cook arrives. At every new restaurant you must serve three guests yourself to unlock your first server.

1. Follow the arrow to the stove, pick up a meal and take it to the billing counter. Wait there until a guest is seated. The owner picks up the plated order automatically. Tap the task again to deliver the meal. Collect the sale, clear the used plate and return it to the sink. Repeat for three guests. At Tawa House this earns ₹47. Tap **HR & skills → Hire server** to spend ₹38 on Mina. In **Team**, choose **Stock** and then **Service**. Mina brings meals to guests and clears plates. Keep stocking the counter until you hire a manager.
2. Tap **Collect** to transfer the shared balance from the shared till to your spending balance. Walking to a register also collects it. **Sales** shows venue results and lets you walk to a restaurant.
3. After five orders, tap **HR & skills → Open gift · Manager**, then hire Asha at the staff office. Each restaurant has its own manager to recruit. Managers direct staff to supply counters, serve tables, clear plates and pack deliveries. Tap **Team** or a worker to inspect current assignments and follow workers. The player can assign Mina directly before the first manager starts.
4. **HR & skills** offers a company course after two orders. After nine orders, hire an HR officer for training and extra recruitment. Training improves movement and carrying capacity. Additional floor staff slots unlock after 5, 9, 37 and 61 orders. With all hires each venue can employ five floor staff and up to three kitchen cooks, plus office staff.
5. Tap a built table, stove or counter for its level, next design, price and duration. Tap a dotted rectangle to build another table. **Build** also lists the selected restaurant’s projects. Each grid mirrors the restaurant’s own seating positions, cooking stations and counters. Table levels add seats up to four. Stoves and billing counters have three physical stations each. Use **Inspect restaurant** to see the whole design. Select a project to walk to its grid. Each added stove needs a separate cook. Pause an upgrade with **?** and select it again later to resume. **Interior** upgrades the décor and wash station. After 48 orders a courier arrives on the service lane at Tawa House. Upgrade that venue's delivery desk from Kitchen.
6. **Land** zooms out to the live property. Drag to pan, tap an open restaurant to check its reputation and décor level, then choose **Upgrade interior**, **View restaurant** or **Walk here**. The gold **Back to player** button returns to the player from any view. Drag it to return and start walking in one move. Pinch or use the mouse wheel to zoom. Drag to walk, tap a destination or use WASD or arrow keys.

[First purchase](Land-purchase.png) · [Cleared foundation](Foundation.png) · [Owner service](Solo-shift.png) · [Stocking](Stock-counter.png) · [Serving](Serve-guest.png) · [Hiring the first server](Earned-helper.png) · [First shift with Mina](First-shift.png)

## Guests and profit

New cafés start at 56% of the menu price and grow to 80% before equipment, skill and service bonuses. Building reputation takes 24 orders at Tawa House and eight more per additional plot. Upgrading a table adds 18% per rank to meals served there. Personally delivering food earns a 12% tip, including after you have hired staff.

After **nine orders**, look for a **VIP** badge in the queue. The badge shows the multiplier locked at arrival. Tap it or choose **Team → VIP priority** to put a waiting VIP first for the next available seat and service. Tap again to return to regular order. The premium grows with company progress, plot number and local reputation. A brief bubble shows each payment.

[VIP guest](VIP.png) · [Table details](Tap-table.png) · [Upgrade in progress](Upgrading.png)

## Completion camera

After land clearing, construction, renovation or hiring, the camera briefly shows the result with a check mark. Floor staff are tracked as they move. The camera returns to your current view and zoom. You can tap the check mark, move, zoom, or press Escape to end the preview early. Tapping the scene during the preview dismisses it without sending your player across the property. Events that finish together are shown in order. The simulation keeps running throughout.

[Watch a five-second table completion](Table-completion.mp4) · [Cleared plot](Cleared.png) · [New table](Table-ready.png) · [Cook hired](Cook-hired.png) · [Server hired](Server-hired.png)

## Open sites

Tap **Expand** to check the next plot. Unpurchased plots show vegetation and debris. The restaurant name and menu stay hidden until purchase. Each purchase reveals a restaurant. Complete the previous restaurant before buying another. Hire a server, a manager and an HR officer at each café. Finish construction and assign a CEO under **Expand → Review CEO handoff**. The first two cafés need three and four tables respectively, two billing counters and two staffed stoves. The third needs five tables and the remaining cafés need six. From the third café onward, fit all three billing counters and staff all three stoves. From the second café onward, reach café level 3. The following requirements also apply.

| Plot | Total orders | Skill | Total sales | Previous restaurant orders | Interior rank |
| --- | ---: | ---: | ---: | ---: | ---: |
| 02 | 14 | 1 | ₹320 | 14 | 1 |
| 03 | 48 | 2 | ₹1,250 | 20 | 1 |
| 04 | 137 | 3 | ₹3,800 | 28 | 1 |
| 05 | 304 | 4 | ₹9,100 | 36 | 2 |
| 06 | 596 | 5 | ₹18,000 | 46 | 3 |

Each company milestone increases prices by 6.5% of the base cost. Land, furniture, recruitment and training get more expensive. Each occupied table spot adds another 35% of the starting table price before scaling for the venue and company progress. At Tawa House after the first three sales, the next table costs ₹72. Land purchases lock in the opening budget. A partial payment protects your quoted price. Use **Collect** anywhere to spend shared earnings.

The first clearing takes 45 seconds or one free action. Later clearing takes 110 seconds plus five per company level above one. Added tables take 14–19 seconds before company level 8 and 40–60 seconds thereafter. Large installations take up to 70 seconds. There is one construction project per restaurant. Each site can build independently while others keep serving. The game saves active play time. Construction and earnings pause when the screen loses focus, the app goes into the background or you exit. Free purchases in test mode also skip waiting.

[Unpurchased plots](Vacant-plots.png) · [Land view during clearing](Land-view.png) · [Expansion goals](Expansion.png) · [Mobile property](Property-mobile.png) · [Dining layout](Dining.png) · [Kitchen](Kitchen.png) · [Team](Team.png) · [HR](HR.png) · [Premium fit-out](Premium.png)

## City operations

Open **Expand → City operations** or use **Pause → City operations** during a build. Your first café CEO opens a cutaway office. Choose **Enter founder’s office** to see your team. Drag to pan, pinch or twist the view, and tap the bottom task for operations. **Back to player** returns to your character. In tester mode choose **Explore full city** for the completed skyline and a loaded warehouse.

A CEO appointment lasts for the rest of the save. In a café, Sales adds 15% to new order and courier receipts. Logistics adds 5% and counts each served order twice toward packing. Both send these receipts directly to the wallet. Other sales and district income use **Collect**. You retain hiring and spending decisions. At the final café, complete 60 orders and reach interior rank 3 to appoint your last café CEO.

The town grows outwards from a fountain on a central circus. Wide boulevards meet there, smaller streets run between the blocks, and pavements are five metres wide. Everything is in real sizes: one unit is one metre, a floor is 3.2 metres, a block 64 by 60 metres and the tallest tower has 18 floors. Twenty types of buildings, from chai houses to glass towers, stand wall to wall around courtyards with trees. Fountain Square opens Harbour Homes and Corner Café. Banyan Park, Rooftop Café, the cricket maidan, Starlight Cinema, the food truck yard and the Grand Hotel with its Sky Lounge follow as their neighbours are built. One crew builds one place at a time, and each place pays every 30 seconds. Tap a block to see what it needs. In the street view, stand at the gold doors of Rooftop Café or the Grand Hotel and take the lift up.

Build each district in sequence. After each purchase choose a district CEO to activate the business and enable the next project. District Sales raises that business’s income by 25%. Each Logistics CEO contributes one extra packed crate every 30 seconds after the market opens.

| Project | Café CEOs | Completed exports | Price | Base income every 30 seconds |
| --- | ---: | ---: | ---: | ---: |
| Harbour Homes | 1 | 0 | ₹260 | ₹25 |
| Market Row | 2 | 0 | ₹850 | ₹60 |
| West Port | 3 | 0 | ₹2,400 | ₹85 |
| City Bank | 4 | 1 | ₹4,900 | ₹140 |
| Skyline Rail | 5 | 3 | ₹9,200 | ₹220 |
| Bay Airport | 6 | 6 | ₹16,500 | ₹380 |

**Market Row** packs a crate of preserves per five orders, up to 24 crates. In **West Port → Import & export**, spend ₹180 for six spice sacks. Store up to 12. Send four crates and two sacks to earn ₹820. City Bank adds ₹300 and Bay Airport adds another ₹550 to each new export. One voyage takes 35 seconds or 22 with Skyline Rail. The ship keeps moving while you run cafés. Menus that pause play, backgrounding and closing the game stop the timer. Reloading resumes the same voyage.

[Watch a 15-second city tour](Tawa-City-tour.mp4) · [CEO desk](Operations.png) · [Founder’s office](Office.png) · [Mobile office](Founder-office.png) · [City on mobile](City-mobile.png) · [Mobile docks](Cargo-mobile.png) · [West Port](West-port.png) · [Airport](Airport.png)

* There is one owner in every view. Street view starts where the owner stands, and leaving it keeps that spot. Once street view is open, walk off the south edge of the property, or tap the road, to cross into the city, and walk back the same way.

* Upgrades take longer and cost more as your level and the item's rank rise. Prices also rise with every café you open. Each other job you have running in the same café adds 15% to the price and 30% to the time.

## Café growth and the beach

Tap **Build** for the current café level. Every 18 orders earns a level. The third table, second cook and first interior renovation also contribute one level each. High-end upgrades require improvements elsewhere. A four-seat table needs café level 4, interior rank 2, two cooks and two counters. Diners leave a booth when work begins. After reaching the physical limit, refits become available at café level 5 and every two café levels thereafter for that fixture. They add 3% of base earnings per refit. HR and the premium interior are required.

* Use **Build → Interior** for wall and corner booth renovations, the paid washroom and manual floor cleaning. Cleaners can mop automatically. The washroom charges ₹6–18 per visit based on café level.
* Hire promoters through **HR & skills** after hiring HR and improving two tables to at least two seats. They hand out flyers for 90 seconds. Use **Team** to run another campaign. Larger wallets slow the normal arrival rate by increasing the interval by up to 42%. Later plots and fit-outs include a wallet adjustment capped at 38%.
* Open **Expand → Beach & lodging**. The beach opens one place at a time. One café at level 3 with a server opens the beach and its Beach café. Each later place asks for more cafés, up to all six for the floating restaurant. Lease the beach, build the dining terrace, then buy the poolside lot before building a reflecting pool with daybeds. Cottages, the juice kiosk and the pier require the terrace. The pier leads to boat rides and the lighthouse, and boat rides to the floating restaurant. Ropes and buoys mark free plots. Once the beach is leased you can walk on all the open sand and on finished piers. Coastal bookings deposit revenue in the same till on a timer. Shoreline walkers and beach diners are animated scenery, independent of restaurant queues.
* Anything still locked shows a checklist: what is done, what is missing and the money it needs. Tap a row to go where you can finish it. Checklists open from locked cards, from signs on locked plots and city sites, from the beach, and from the dotted spots for the next stove, counter or table.
* Several upgrades can run in one café at the same time. Only the item under construction is busy.
* From café level 4 the manager you hired also makes small upgrades alone: tables, counters, stoves with their cooks, and the sink. The manager runs one job at a time and never spends more than a quarter of your money on it. Interiors, refits and land stay your choice. Switch this off under **Team → Automatic upgrades**.
* After nine orders every cooked meal uses one portion of ingredients. Buy more under **Build → Stock**: 20 portions, a cheaper pack of 50, or a refill for every café. A manager can reorder automatically, and a café with a CEO does so from the start. With an empty pantry the kitchen works at half speed, so a café never stops completely.
* Day and night take turns by themselves after your first nine orders: four minutes of day, then two minutes of night. Nights bring more guests to every café and more people to the beach and streets. After dark the whole city lights up: about half the windows glow in homes and offices, street lamps every 20 m light the pavements, and cars, buses and scooters drive with their headlights on. The sun or moon on the corner map shows the time left. Use **Pause → Skip to night** to change it at once. Time stands still while the game is paused or closed.
* From the tester menu choose **Master key · Unlock resort** for the complete layout, or **Test beach construction** to buy the projects yourself. The master key is a local sandbox control available to everyone in this preview.

[Unlock checklist](Unlock-land.png) · [Locked plots](Unlock-property.png) · [Upgrades side by side](Side-by-side.png) · [Automatic upgrades](Store-manager.png) · [Ingredient stock](Stock.png)

[Mobile seafront](Beach-mobile.png) · [Day](Beach-day.png) · [Night](Beach-night.png) · [Poolside garden](Poolside.png) · [Marigold at night](Marigold-night.png)

## Look of the town

Roads, pavements, lawns and café walkways have surface textures laid in real metres: asphalt grit, paving slabs, mown grass, wooden boards and stone flags. Trees have forked trunks and full crowns, road islands carry trimmed shrubs with flowers, and the sky fades to deeper blue overhead with clouds at street level. People have adult proportions (the head about one eighth of the height), collars, belts, flat aprons and simple faces, and the distant crowd matches them. Cars, buses, rickshaws and scooters have lamp clusters, grilles, bumpers, mirrors and number plates, and scooter riders sit with hands on the bars. Ground-floor windows have frames, mullions and sills, shop floors end in a cornice, and arcade columns stand on plinths. The city view uses a longer lens from higher up, with mid-grey roads, white pavements, bright blue glass towers and soft daylight. Banyan Park has a ferris wheel and a carousel, and a marina with yachts and a breakwater sits at the east end of the seafront. All of it is drawn by the game's own code.

## Venue designs

| Restaurant | Seating and service | Specialty equipment |
| --- | --- | --- |
| [Tawa House](Tawa-House.png) | Street canteen with enamel tables, racing stripes and diner booths | Flat griddles and wheeled service carts |
| [Marigold](Marigold.png) | Jade and walnut tea room with brass pendants | Masala chai with biscuits and savoury snacks |
| [Palm & Rice](Palm-and-Rice.png) | Long teak benches, banana leaves and a palm-tiled floor | Wide dosa griddles and chutney bowls |
| [Butterfold](Butterfold.png) | Staggered bistro alcoves and rose banquettes | Arched ovens, loaves and pastry display cases |
| [Copper Pot](Copper-Pot.png) | Paired supper booths along a central carpet | Copper kadais, warmers and extractor hoods |
| [Honey Spiral](Honey-Spiral.png) | Staggered hexagonal pods and honeycomb tile | Syrup pans and coiled jalebi displays |

## Traffic and persistence

The road along the south edge has cars, taxis, auto-rickshaws, scooters and ten-metre city buses. The wheels turn with the distance travelled. [Street view](Street.png) · [Vehicle details](Street-close.png)

Demand increases with the number of tables and company progress. Up to three guests can line up along the promenade. The first eligible guest reserves one chair at a clean table. Arrivals use the right aisle, cross a dining row and leave via the left aisle. Merging guests wait for clearance and reserve the junction while turning. Workers step aside if blocking the line. The player walks freely through staff and guests, and only walls, furniture and building work stop them. Movement tests cover sample layouts and obstructions. They cannot guarantee every possible traffic pattern. Carrying poses, clothing and crockery can overlap visually.

CEO choices, city projects, inventory, voyages, cash, till, orders, skill, upgrades, worker counts and supplies persist locally. Construction deadlines, personal service counts, VIP progress, table positions, tutorial progress and partial payments are saved. Individual guests and active staff errands restart on reload. There are no earnings while away. Restaurants already open keep their equipment and team. Older openings in progress retain their original checklist and payments. To try the new start safely use **Pause → Master key · Tester controls → Start test mode → Start on vacant land**. The first launch after 0.7 consolidates old balances and recorded service counts at Tawa House. The game estimates earlier sales and converts equipment, hires and training to the new system. Each old grid fixture grants ₹100 per rank for refitting. The previous island and floor layouts are retired. Original save keys remain until the player erases progress.

## Testing and rebuilding

The master key and tester controls exist only in the test version. `npm run build:store` makes the store version without them.

**Pause → Master key · Tester controls → City speed test** shows a separate city of 40 blocks for about 35 seconds and then reports frames per second, draw calls and triangles for three views. It does not touch your progress.

**Pause → Master key · Tester controls → Start test mode** creates a temporary copy. Enable free purchases, add money, load a level, test courier pickup or choose **Full team and property**. Loading a scenario replaces the temporary layout. Use **Test → Return to normal save** or reload to discard test changes.

The browser uses the generated web/game.js bundle. Edit src/content for venue definitions, src/core for progression and saves, src/sim for shifts and traffic, src/art for procedural 3D models and src/ui for menus and controls. The offline Android shell is in android. Use a recent Node.js LTS and npm from this folder.

```powershell
npm ci
npm run build
npx playwright install chromium
npm test
```

The tests cover city handoffs, shipping, inventory caps, project milestones, first-plot cleanup, patient tutorial guests, vehicle spacing and rolling wheels, plot boundaries, touch selection of tables, queues, VIP sales, personal service, camera targets, queued completions, touch dismissal, cleanup, timed construction, role assignments, partial payments, normal progression, hiring, venue access, table upgrades, deliveries, legacy save conversion, simulated traffic under obstruction, real sizes, rickshaw rides between every pair of stops, and a touch browser session. The suite verifies three solo orders for each of 36 starting table positions and clear payment positions for all 180 pairs of first and second tables. The stress test uses five time steps and two staffing configurations with 480 simulated seconds each.

To package the browser build on Windows, substitute the paths to your installed Android SDK and JDK.

```powershell
.\android\build.ps1 -Tools 'C:\Android\build-tools\36.0.0' -Platform 'C:\Android\platforms\android-36' -Jdk 'C:\Program Files\Java\jdk-26.0.2' -Scratch "$env:TEMP\TawaTestBuild"
```

The script uses a preview certificate in Scratch and replaces the test APK. The key password is public. The application ID is now com.brainrotinteractive.tawacourtyard. Older previews with the local package name install separately and do not transfer saves. A production release needs protected signing credentials. A test build with this ID must be uninstalled before installing a differently signed store build. Retain the same test certificate for in-place upgrades. Uninstalling can erase progress.

Physical phone checks of startup, touch input, performance, memory, battery and app lifecycle remain outstanding. This local preview has no Play Store release. Review [rights and data notes](RIGHTS-AND-PRIVACY.md) before publication.
