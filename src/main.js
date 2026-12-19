import { drawMarkers } from './ui/markers.js';
import { updatePanel } from './ui/menus.js';

import { enqueueCompletion } from './ui/completions.js';

import { runtime as state, interfaceState as ui, visuals } from './core/session.js';
import { initialize, tick } from './sim/shift.js';
import { store, load } from './core/persistence.js';
import { draw, setup } from './art/render.js';
import { sound } from './art/audio.js';
import { hud, wireHUD } from './ui/hud.js';
import { release, axes, cameraStep, wireCamera } from './ui/camera.js';
import { notify, money } from './ui/components.js';

function effect(key, at, value) {
  if (key === 'started' || key === 'helped') {
    store(state);
    sound(755);
    if (key === 'helped' && !at.starter) notify('Area cleared · −' + value + ' seconds');
    return;
  }
  if (key === 'fund' || key === 'built') {
    store(state);
    if (key === 'built') enqueueCompletion(state.sim, at, value);
    return;
  }
  if (key === 'cargo') {
    store(state);
    sound(945);
    notify(
      at.type === 'export'
        ? 'Export complete · ' + money(value) + ' in the till'
        : 'West Port · ' + value + ' spice sacks received',
    );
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
    sound(960);
  } else if (key === 'collect') {
    notify(money(value) + ' collected');
    sound(832);
  } else if (key === 'delivery') {
    notify(
      'Courier · ' +
        money(value) +
        (state.progress.shops[at.id]?.ceo ? ' sent to wallet' : ' in the till'),
    );
    sound(780);
  } else if (Math.hypot(at.x - state.sim.player.x, at.z - state.sim.player.z) < 13) sound(642);
}
state.restart = (p) => {
  state.progress = p;
  state.sim = initialize(p, effect);
  state.time = 0;
  visuals.radius = 0;
};
state.restart(load());

if (state.progress.imported) {
  notify('Previous earnings and refit credit transferred to Tawa House');
  delete state.progress.imported;
}
setup();
wireHUD();
wireCamera();
let suspended = document.hidden;
let last = 0,
  hudAt = 0,
  saveAt = 0;
function frame(now) {
  const elapsed = last ? Math.max(0, (now - last) / 1000) : 0;
  const dt = Math.min(0.15, elapsed);
  last = now;
  if (suspended || document.hidden) return requestAnimationFrame(frame);
  if (state.paused && !document.hidden && now >= hudAt) {
    updatePanel();
    hudAt = now + 180;
  }
  if (!document.hidden && !state.paused) {
    const sim = state.sim;
    sim.now += Math.max(0, elapsed - dt);
    sim.stick = axes();
    sim.unlimited = state.unlimited;
    const steps = Math.max(1, Math.ceil(dt / 0.032));
    for (let i = 0; i < steps; i++) tick(sim, dt / steps);
    state.time = sim.time;
    cameraStep(sim, dt);
    if (now >= hudAt) {
      hud(sim);
      hudAt = now + 110;
    }
    draw(sim, dt);
    drawMarkers(sim);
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
  persist();
}
function resume() {
  if (!document.hidden) {
    last = 0;
    suspended = false;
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
