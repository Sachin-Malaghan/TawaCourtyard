import { $ } from '../art/engine.js';
import { interfaceState as ui, visuals as view, runtime as state } from '../core/session.js';
import { toVisit, sightName, strollOpen } from '../core/engagement.js';
import { places, placeBuilt, roofOf } from '../content/town.js';
import { beginRide, endRide, rideLift } from '../sim/stroll.js';
import { menu, follow, stroll, target } from './menus.js';
import { icon, text, html, notify } from './components.js';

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
  $('#leave').onclick = () => {
    const w = ui.walker;
    if (w.roof) rideLift(w);
    w.ride = null;
    if (w.z <= 40.3) return follow();
    // Out in the city, Exit rises to the city view over the same spot.
    target({ x: w.x, z: w.z, site: -1 }, 'city');
    ui.zoom = 0.6;
  };
  $('#enter').onclick = () => {
    const { nearby: i, place, roof, ride } = ui.walker;
    if (ride) {
      endRide(ui.walker);
      drawStreet(state.sim);
    } else if (roof || (place && roofOf(place) && placeBuilt(state.sim.p.city, place))) {
      rideLift(ui.walker);
      view.angle = ui.walker.angle + Math.PI;
      view.reach = undefined;
      drawStreet(state.sim);
    } else if (place) menu('city', undefined, undefined, 'place-' + place);
    else if (i >= 0) menu('city', undefined, undefined, i === 2 ? 'trade' : 6 + i);
  };
}
// The property ends at the high street. Walking off its edge continues in
// street view, where the whole city is open, and Exit works anywhere.
const curb = 39.3;
let told = -99;
function crossing(sim) {
  const { player } = sim;
  if (ui.mode !== 'follow' || sim.highlight || player.z < curb) {
    if (ui.mode !== 'follow') sim.crossing = false;
    return;
  }
  if (!(sim.stick[1] > 0.35) && !sim.crossing) return;
  sim.crossing = false;
  if (strollOpen(sim.p)) return stroll({ x: player.x, z: 40.8 });
  if (sim.time - told < 8) return;
  told = sim.time;
  notify('Appoint your first café CEO to open the town');
}
export function drawStreet(sim) {
  crossing(sim);
  const on = ui.mode === 'walk';
  if ($('#street').hidden === on) {
    $('#street').hidden = !on;
    document.body.classList.toggle('street', on);
    streetRelease();
  }
  if (!on) return;
  const w = ui.walker,
    left = toVisit(sim.p).length;
  text('streetTask', left ? 'Places to visit · ' + left : 'All places visited today');
  $('#run').classList.toggle('hot', !!w.run);
  $('#run').setAttribute('aria-pressed', !!w.run);
  const { place, nearby: near } = w,
    open = place && placeBuilt(sim.p.city, place);
  $('#enter').hidden = !w.ride && !place && near < 0;
  $('#run').hidden = $('#pad').hidden = !!w.ride;
  if (w.ride) html('enter', icon('next') + 'Arrive now');
  else if (w.roof) html('enter', icon('next') + 'Lift down');
  else if (open && roofOf(place)) html('enter', icon('open') + 'Lift up to ' + places[place].title);
  else if (place)
    html('enter', icon(open ? 'open' : 'plot') + (open ? '' : 'Plot · ') + places[place].title);
  else if (near >= 0) html('enter', icon('open') + 'Enter ' + sightName(near));
}
// Every open place can be reached by rickshaw from the street map.
export function rideList(p) {
  return [
    ['home', 'Tawa House'],
    ...[...p.city.leads.keys()].map((i) => [i, sightName(i)]),
    ...Object.keys(places)
      .filter((k) => placeBuilt(p.city, k))
      .map((k) => [k, places[k].title]),
  ];
}
export function ride(id) {
  if (!beginRide(ui.walker, id)) return notify('You are already there');
  view.reach = undefined;
  drawStreet(state.sim);
}
