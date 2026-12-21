import { $ } from '../art/engine.js';
import { interfaceState as ui, visuals as view, runtime as state } from '../core/session.js';
import { club } from '../core/engagement.js';
import { districts } from '../content/districts.js';
import { menu, follow } from './menus.js';
import { icon, text, html } from './components.js';

// Two-thumb controls for the street view. The left side of the screen moves the
// owner, the right side turns the camera. Both work at the same time.
const reach = 52,
  fingers = new Map();
let base = null;
function pad() {
  const el = $('#pad');
  el.style.left = base ? base.x + 'px' : '';
  el.style.top = base ? base.y + 'px' : '';
  el.style.bottom = base ? 'auto' : '';
  el.classList.toggle('held', !!base);
  $('#padKnob').style.transform =
    'translate(' + ui.stick[0] * reach + 'px,' + ui.stick[1] * reach + 'px)';
}
export function streetRelease() {
  fingers.clear();
  base = null;
  ui.stick = [0, 0];
  pad();
}
export function streetDown(e) {
  const at = { x: e.clientX, y: e.clientY };
  const move = !base && at.x < innerWidth * 0.46 && at.y > innerHeight * 0.3;
  if (move) base = at;
  fingers.set(e.pointerId, { ...at, move });
  if (move) pad();
}
export function streetMove(e) {
  const f = fingers.get(e.pointerId);
  if (!f) return;
  if (f.move) {
    const dx = e.clientX - base.x,
      dy = e.clientY - base.y,
      d = Math.max(reach, Math.hypot(dx, dy));
    // A small dead zone keeps a resting thumb still.
    ui.stick = Math.hypot(dx, dy) < 7 ? [0, 0] : [dx / d, dy / d];
    pad();
  } else {
    view.angle -= (e.clientX - f.x) * 0.0062;
    view.tilt = Math.max(0.02, Math.min(0.95, (view.tilt ?? 0.3) + (e.clientY - f.y) * 0.0042));
    view.lookedAt = state.sim.time;
    f.x = e.clientX;
    f.y = e.clientY;
  }
}
export function streetUp(e) {
  const f = fingers.get(e.pointerId);
  fingers.delete(e.pointerId);
  if (!f?.move) return;
  base = null;
  ui.stick = [0, 0];
  pad();
}
export function wireStreet() {
  html('run', icon('walk') + 'Run');
  html('leave', icon('close') + 'Exit');
  $('#run').onclick = () => {
    ui.walker.run = !ui.walker.run;
    drawStreet(state.sim);
  };
  $('#leave').onclick = follow;
  $('#enter').onclick = () => {
    const i = ui.walker.nearby;
    if (i >= 0) menu('city', undefined, undefined, i === 2 ? 'trade' : 6 + i);
  };
}
export function drawStreet(sim) {
  const on = ui.mode === 'walk';
  if ($('#street').hidden === on) {
    $('#street').hidden = !on;
    document.body.classList.toggle('street', on);
    streetRelease();
  }
  if (!on) return;
  const w = ui.walker,
    left = sim.p.city.leads.length - club(sim.p).seen.length;
  text('streetTask', left > 0 ? 'Districts to visit · ' + left : 'All districts visited today');
  $('#run').classList.toggle('hot', !!w.run);
  $('#run').setAttribute('aria-pressed', !!w.run);
  $('#enter').hidden = !(w.nearby >= 0);
  if (w.nearby >= 0) html('enter', icon('open') + 'Enter ' + districts[w.nearby].title);
}
