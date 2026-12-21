# Working on Tawa Courtyard

Read [the game overview](README.md#play) and [the engineering notes](docs/DEVELOPMENT.md) when starting a new chat. The repository skill [tawa-courtyard](.agents/skills/tawa-courtyard/SKILL.md) gives the workflow and test selection for common changes. Use the user's latest instructions to resolve design changes.

## Game direction

Build an original mobile-first, offline 3D restaurant tycoon. The player starts on the pavement, buys land, builds one thing at a time, operates the café and eventually manages a business. Keep the opening welcoming and make expansion earned. Six distinct restaurants share one continuous property, wallet and till. CEO-managed orders go straight to the wallet. Each site has its own team, layout and kitchen. The Land button zooms out over this live property. Separate maps, lifts and multiple floors are retired.

* Keep guidance actionable. Give one specific next action, a matching highlighted control and enough time to read it. Use the question mark for help. Keep timers on their work sites and avoid permanent name labels.
* Keep staff and guests visually distinct, cooks at their stoves and workers visible on the floor. Preserve open departure paths and reachable table positions. Leave the simulation running across the property when the camera moves.
* Make upgrades change the actual models. Preserve the tilted follow camera, pinch zoom, touch targets and interruptible completion shots. Use original procedural art and local audio. See [rights and data notes](RIGHTS-AND-PRIVACY.md).

## Making changes

1. Check the current Git status and preserve unrelated edits. Work in the source modules. The generated browser bundle is tracked and also ships in the Android app.
2. Keep design values in content or economy code. Keep simulation updates independent of camera visibility and the DOM. Extend the relevant regression test when changing a rule. Protect existing local saves and the isolated developer sandbox.
3. Build the browser bundle after the source changes, run the relevant tests and play through the affected steps. For game updates run the full suite. Follow the [build instructions](README.md#testing-and-rebuilding) for the Android test package. Report which environments were actually tested.
4. Update the relevant docs, screenshots and skill guidance when player actions or development workflows change. Review the diff and stage only project changes. Keep credentials, signing material, SDKs, APKs, private reference material and personal paths out of Git.
5. The owner's standing preference is to commit and push completed, tested updates to [Sachin-Malaghan/TawaCourtyard](https://github.com/Sachin-Malaghan/TawaCourtyard) on main. Check the current task's authorization, branch and remote first. Use a normal fast-forward push. Verify the remote commit against local HEAD. If access is blocked, keep the local commit and report exactly what remains. A source push does not publish an app to a store.

## Coastal game rules

See [the coastal handoff](docs/DEVELOPMENT.md#seafront-and-restaurant-progression). All areas advance during active play and pause together on focus loss. Preserve the four-chair limit and recurring refits. Keep test unlocks in the in-memory sandbox. Use the resort and resort-view regressions alongside the full game suite.

## City direction

Keep a single continuous coastline and separate city projects from the six active restaurants. Use game rupees (₹) for all prices. Reward cards use deterministic order milestones. Preserve offline play. Follow [city and kitchen checks](docs/DEVELOPMENT.md#city-preview-and-crew-rewards) and run the city regressions for changes to gifts, production, city projects or animation.
