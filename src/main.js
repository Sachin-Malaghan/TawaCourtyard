import { wireTaps } from './ui/taps.js';
import { canvasState } from './art/engine.js';
import { applyQuality, measure, startQuality } from './art/quality.js';
import { venues } from './content/venues.js';
import { testing } from './art/bench.js';
import { drawTest, wireTest } from './ui/speedtest.js';
import { drawMarkers } from './ui/markers.js';
import { updatePanel } from './ui/menus.js';

import { enqueueCompletion } from './ui/completions.js';

import { runtime as state, interfaceState as ui, visuals } from './core/session.js';
import { initialize, tick } from './sim/shift.js';
import { store, load } from './core/persistence.js';
import { draw, setup } from './art/render.js';
import { applaud, audioOn, audioOff } from './art/audio.js';
import { hud, wireHUD } from './ui/hud.js';
import { release, axes, cameraStep, wireCamera } from './ui/camera.js';
import { notify, money, burst } from './ui/components.js';
import { drawMinimap, wireMinimap } from './ui/minimap.js';
import { drawStreet, wireStreet } from './ui/street.js';
import {
  club,
  refreshGoals,
  cityRank,
  goalsOpen,
  streetOpen,
  greet,
  sightName,
} from './core/engagement.js';
import { ranks } from './content/engagement.js';
import { places } from './content/town.js';
import { strollStep } from './sim/stroll.js';

function effect(key, at, value) {
  if (key === 'started' || key === 'helped') {
    store(state);
    if (key === 'helped' && !at.starter) notify('Area cleared · −' + value + ' seconds');
    return;
  }
  if (key === 'fund' || key === 'built') {
    store(state);
    // Managers report briefly, and only from the café the player is looking at.
    if (key === 'built' && at.auto) {
      if (ui.focus === at.id) notify(venues[at.id].name + ' · ' + at.name + ' is ready');
    } else if (key === 'built') enqueueCompletion(state.sim, at, value);
    return;
  }
  if (key === 'keeper') {
    store(state);
    notify(at.manager + ' now runs ' + at.name + ' · Small upgrades happen automatically');
    applaud();
    return;
  }
  if (key === 'upkeep') {
    store(state);
    if (ui.focus === at.id) notify(venues[at.id].manager + ' started ' + at.name + ' · ' + money(value));
    return;
  }
  if (key === 'cargo') {
    store(state);
    applaud();
    notify(
      at.type === 'export'
        ? 'Export complete · ' + money(value) + ' in the till'
        : 'West Port · ' + value + ' spice sacks received',
    );
    return;
  }
  if (key === 'place') {
    store(state);
    applaud(true);
    burst(36);
    notify(places[at].title + ' is open · ' + money(places[at].yield) + ' every 30s');
    return;
  }
  if (key === 'night' || key === 'day') {
    notify(key === 'night' ? 'Night rush · More guests are coming' : 'Good morning · Back to daytime');
    return;
  }
  if (key === 'level') {
    const unlock = {
      2: 'More tables available',
      3: 'Hire a manager after your server',
      4: 'VIP guests can now visit · HR hiring open',
      8: 'Another recruitment slot unlocked',
      9: 'Courier service is open',
    };
    notify(unlock[value] || 'New milestone · Check your next task');
    applaud(true);
  } else if (key === 'collect') {
    notify(money(value) + ' collected');
    burst(10);
  } else if (key === 'delivery') {
    notify(
      'Courier · ' +
        money(value) +
        (state.progress.shops[at.id]?.ceo ? ' sent to wallet' : ' in the till'),
    );
  }
}
state.restart = (p) => {
  state.progress = p;
  state.sim = initialize(p, effect);
  state.time = 0;
  visuals.radius = 0;
};
state.restart(load());
startQuality(state.progress);

if (state.progress.imported) {
  notify('Previous earnings and refit credit transferred to Tawa House');
  delete state.progress.imported;
}
setup();
wireHUD();
wireCamera();
wireMinimap();
wireStreet();
wireTaps();
wireTest();
document.addEventListener('pointerdown', audioOn, { passive: true });
document.addEventListener('keydown', audioOn);
const away = Date.now() - (state.progress.stamp || Date.now());
// Announce goals and ranks once. Nothing here credits time spent away.
function engagement(sim) {
  const p = sim.p,
    fresh = refreshGoals(p);
  if (!goalsOpen(p)) return;
  const c = club(p),
    rank = cityRank(p);
  if (c.rank === undefined) c.rank = rank;
  else if (rank > c.rank) {
    c.rank = rank;
    notify(
      'City rank ' + rank + ' · ' + ranks[rank - 1][0] + (streetOpen(p) ? ' · Street view open' : ''),
    );
    applaud(true);
    burst(36);
  } else if (fresh)
    notify((sim.time < 5 && away > 36e5 ? 'Welcome back · ' : '') + 'Three new goals today');
}
let suspended = document.hidden;
let last = 0,
  hudAt = 0,
  saveAt = 0;
function frame(now) {
  const elapsed = last ? Math.max(0, (now - last) / 1000) : 0;
  const dt = Math.min(0.15, elapsed);
  last = now;
  if (suspended || document.hidden) return requestAnimationFrame(frame);
  if (testing()) {
    drawTest(elapsed);
    return requestAnimationFrame(frame);
  }
  if (state.paused && canvasState.stale) {
    canvasState.stale = false;
    draw(state.sim, 0);
  }
  if (state.paused && !document.hidden && now >= hudAt) {
    updatePanel();
    hudAt = now + 180;
  }
  if (!document.hidden && !state.paused) {
    const sim = state.sim;
    sim.now += Math.max(0, elapsed - dt);
    const stick = axes(),
      walking = ui.mode === 'walk';
    sim.stick = walking ? [0, 0] : stick;
    sim.unlimited = state.unlimited;
    const steps = Math.max(1, Math.ceil(dt / 0.032));
    for (let i = 0; i < steps; i++) tick(sim, dt / steps);
    state.time = sim.time;
    if (walking) {
      ui.walker.fast = ui.walker.run || !!ui.keys.shift;
      strollStep(sim, ui.walker, stick, dt);
      const { nearby, place } = ui.walker,
        sight = place ?? nearby,
        tip = greet(sim.p, sight);
      if (tip) {
        notify(sightName(sight) + ' · Visit bonus ' + money(tip));
        burst(12);
      }
    }
    applyQuality();
    measure(elapsed);
    cameraStep(sim, dt);
    if (now >= hudAt) {
      engagement(sim);
      hud(sim);
      drawStreet(sim);
      if (!walking) drawMinimap(sim);
      hudAt = now + 110;
    }
    canvasState.stale = false;
    draw(sim, dt);
    drawMarkers(sim);
    // The turning map and compass follow the camera on every frame.
    if (ui.mode === 'walk') drawMinimap(sim);
    if (now >= saveAt) {
      store(state);
      saveAt = now + 5000;
    }
  }
  requestAnimationFrame(frame);
}
function persist() {
  ui.keys = {};
  release();
  store(state);
}
function suspend() {
  suspended = true;
  audioOff();
  persist();
}
function resume() {
  if (!document.hidden) {
    last = 0;
    suspended = false;
    canvasState.stale = true;
    // Browsers only resume sound that the player already started.
    if (ui.audioContext) audioOn();
  }
}
window.save = suspend;
window.resumeGame = resume;
window.onpagehide = suspend;
window.onpageshow = resume;
window.onblur = suspend;
window.onfocus = resume;
document.onvisibilitychange = () => (document.hidden ? suspend() : resume());
hud(state.sim);
requestAnimationFrame(frame);
