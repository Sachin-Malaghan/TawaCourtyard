import { coastAfter } from '../content/expansion.js';
import { districts, portOpen, cityCentre } from '../content/districts.js';
import { blockSize, centre, circus, grounds, places } from '../content/town.js';
import { pickFixture, coastAt } from './items.js';
import { clearing } from '../content/projects.js';
import { isOpen, openingStep } from '../content/opening.js';
import { completionFrame, dismissCompletion } from './completions.js';
import { celebrate } from '../art/upgrade.js';
import { applaud, audioOn } from '../art/audio.js';
import { text, icon, notify } from './components.js';
import { siteFor } from '../content/opening.js';
import { currentJob } from '../sim/construction.js';
import { fixturesAt } from '../content/layouts.js';
import { T, camera, $ } from '../art/engine.js';
import { runtime as state, visuals as view, interfaceState as ui } from '../core/session.js';
import { venues, originOf, spot } from '../content/venues.js';
import { hasLead } from '../core/economy.js';
import { streetDown, streetMove, streetUp, streetRelease } from './street.js';
import { clearDistance } from '../sim/stroll.js';
import { visit, walkToJob, menu, target, follow, findPlayer, overview } from './menus.js';
import { routeTo } from '../sim/shift.js';
import { distance } from '../sim/grid.js';

let bannerShot = null;
function showCompletion(sim) {
  const shot = sim.highlight,
    el = $('#completion');
  if (bannerShot !== shot) {
    bannerShot = shot;
    el.hidden = !shot;
    if (shot) {
      text('resultTitle', shot.title);
      text('resultDetail', shot.detail);
      el.dataset.phase = 'moving';
    }
  }
  if (shot?.shown && !shot.celebrated) {
    shot.celebrated = true;
    applaud(!!shot.opened);
    el.dataset.phase = 'arrived';
    celebrate(sim, shot.point, shot.wide, shot.hire);
  }
}
function interrupt() {
  const sim = state.sim;
  if (!sim.highlight) return false;
  dismissCompletion(sim);
  showCompletion(sim);
  return true;
}
// Third-person camera. Dragging the right side of the screen looks around. When the
// player lets go, it settles behind the owner as they walk.
function streetCamera(sim, dt) {
  showCompletion(sim);
  const w = ui.walker,
    ct = view.cameraTarget;
  if (!view.street) {
    view.street = true;
    view.angle = w.angle + Math.PI;
    view.tilt = 0.3;
    ct.x = w.x;
    ct.y = w.z;
  }
  if ((w.ride || Math.hypot(...axes())) && sim.time - (view.lookedAt ?? -9) > 1.4)
    view.angle += Math.sin(w.angle + Math.PI - view.angle) * (w.ride ? 1.7 : w.gait) * dt * 1.2;
  const k = 1 - Math.exp(-dt * 14);
  ct.x += (w.x - ct.x) * k;
  ct.y += (w.z - ct.y) * k;
  // Inside a café the camera moves in and up, over the counters and awnings.
  if (Math.hypot(w.x - ct.x, w.z - ct.y) > 6) {
    ct.x = w.x;
    ct.y = w.z;
  }
  const room = originOf(ct.x, ct.y);
  view.indoors =
    (view.indoors ?? Number(!!room)) + (Number(!!room) - (view.indoors ?? 0)) * (1 - Math.exp(-dt * 5));
  const look = view.angle,
    want = (camera.aspect < 0.8 ? 9.4 : 7.4) * (1 - 0.3 * view.indoors);
  view.pitch = Math.max(view.tilt, 0.62 * view.indoors);
  // On a roof the camera rises with the owner, above every wall.
  const floor = w.y || 0,
    reach = clearDistance(floor ? [] : w.walls, ct.x, ct.y, look, want * Math.cos(view.pitch));
  const flat = Math.min(reach, (view.reach ?? reach) + dt * 9);
  view.reach = flat;
  view.radius = want;
  camera.position.set(
    ct.x + flat * Math.sin(look),
    floor + 1.5 + flat * Math.tan(view.pitch),
    ct.y + flat * Math.cos(look),
  );
  camera.lookAt(ct.x, floor + 1.55, ct.y);
  camera.updateMatrixWorld();
}
export function cameraStep(sim, dt) {
  // The city is seen through a longer lens from higher up, so blocks keep their
  // shape across the screen. Every other view keeps the normal lens.
  const lens = ui.mode === 'city' ? 32 : 45;
  if (camera.fov !== lens) {
    camera.fov = lens;
    camera.updateProjectionMatrix();
  }
  if (ui.mode === 'walk') return streetCamera(sim, dt);
  if (view.street) {
    view.street = false;
    view.reach = view.indoors = undefined;
    yaw = 0;
  }
  if (!sim.p.shops.length) {
    showCompletion(sim);
    const d = Math.max(43, 27.5 / camera.aspect) / 0.83;
    view.cameraTarget.x = 0;
    view.cameraTarget.y = 3;
    view.radius = d;
    view.pitch = 1.02;
    view.angle = 0;
    camera.position.set(0, Math.sin(1.02) * d, 3 + Math.cos(1.02) * d);
    camera.lookAt(0, 0, 3);
    camera.updateMatrixWorld();
    return;
  }
  const local = sim.p.shops[ui.focus],
    v = venues[ui.focus];
  if (ui.mode === 'survey' && !clearing(local)) {
    follow();
    if (local) routeTo(sim, spot(v, -2.5, -0.8));
  }
  const survey = ui.mode === 'survey' || (ui.mode === 'follow' && clearing(sim.p.shops[0]));
  const dining =
    ui.mode === 'dining' ||
    (ui.mode === 'follow' &&
      local &&
      !isOpen(local) &&
      !sim.selected &&
      !local.work &&
      openingStep(local).key === 'table');
  const wide = ui.mode === 'land',
    portrait = camera.aspect < 0.84,
    turned = wide && portrait;
  const player = sim.player;
  const dest = survey
    ? v
    : dining
      ? spot(v, 0, 5)
      : wide
        ? ui.pan
        : ui.mode === 'follow'
          ? player
          : ui.tracked;
  const a = camera.aspect;
  const at = ui.tracked?.site,
    pick = (whole, port, airport, other) =>
      at === 2 ? port : at === -1 ? whole : at === 5 ? airport : other;
  const width = {
    city: pick(Math.min(225, 245 * a), 29, 98, 64),
    shore: Math.min(72, 52 * a),
    resort: 17,
    survey: 27,
    dining: 18,
    land: turned ? 60 : 87,
    restaurant: 26,
    inspect: 8.5,
    kitchen: 6.9,
    worker: 9.2,
    follow: 14.4,
  }[ui.mode];
  const height = {
    city: pick(190, 27, 66, 70),
    shore: 29,
    resort: 18,
    survey: 30,
    dining: 18,
    land: turned ? 108 : 83,
    restaurant: 31,
    inspect: 12,
    kitchen: 9.3,
    worker: 13,
    follow: 19.8,
  }[ui.mode];
  const span =
    (survey ? Math.max(29, 27 / a) : dining ? Math.max(17, 17 / a) : Math.max(height, width / a)) *
    (wide ? ui.wideZoom : ui.zoom);
  const angle =
    yaw +
    (turned
      ? Math.PI / 2
      : wide
        ? 0
        : ui.mode === 'city'
          ? -0.39
          : ui.mode === 'kitchen'
            ? -0.077
            : -0.142);
  const pitch =
    survey || dining
      ? 1.01
      : wide
        ? 1.055
        : ui.mode === 'kitchen'
          ? 0.436
          : ui.mode === 'restaurant'
            ? 1.01
            : ui.mode === 'shore'
              ? 0.6
              : ui.mode === 'city'
                ? 0.86
                : 0.758;
  const k = view.radius ? 1 - Math.exp(-dt * 6.7) : 1;
  const r = span / (2 * Math.tan((camera.fov * Math.PI) / 360));

  const ct = view.cameraTarget;
  const normal = {
    radius: r,
    angle,
    pitch,
    x: dest.x,
    z: dest.z - (ui.mode === 'follow' && !survey && !dining ? 1.12 : 0),
  };
  const idle = $('#veil').hidden && !pointers.size && !Math.hypot(...sim.stick);
  const highlight = completionFrame(
    sim,
    normal,
    { radius: view.radius, angle: view.angle, pitch: view.pitch, x: ct.x, z: ct.y },
    a,
    camera.fov,
    idle,
  );
  showCompletion(sim);
  const pose = highlight || normal,
    weight = highlight ? 1 : k;
  view.radius += (pose.radius - view.radius) * weight;
  const delta = pose.angle - (view.angle ?? pose.angle);
  view.angle = (view.angle ?? pose.angle) + Math.atan2(Math.sin(delta), Math.cos(delta)) * weight;
  view.pitch = (view.pitch ?? pose.pitch) + (pose.pitch - (view.pitch ?? pose.pitch)) * weight;
  ct.x += (pose.x - ct.x) * weight;
  ct.y += (pose.z - ct.y) * weight;
  const flat = view.radius * Math.cos(view.pitch);
  camera.position.set(
    ct.x + flat * Math.sin(view.angle),
    1.14 + view.radius * Math.sin(view.pitch),
    ct.y + flat * Math.cos(view.angle),
  );
  camera.lookAt(ct.x, 1.14, ct.y);
  camera.updateMatrixWorld();
}
let yaw = 0,
  twist = 0;
function pointerAngle() {
  const [a, b] = pointers.values();
  return Math.atan2(b.z - a.z, b.x - a.x);
}
function rotate(angle) {
  if (!state.paused) {
    interrupt();
    yaw += angle;
  }
}
const pointers = new Map();
let drag = null,
  pinch = 0;
export function release() {
  drag = null;
  pinch = 0;
  pointers.clear();
  streetRelease();
  ui.stick = [0, 0];
  $('#joystick').hidden = true;
}
function zoom(f) {
  if (ui.mode === 'land') ui.wideZoom = T.MathUtils.clamp(ui.wideZoom * f, 0.18, 1.19);
  else ui.zoom = T.MathUtils.clamp(ui.zoom * f, 0.42, 3.8);
}
export function axes() {
  const look = view.angle || 0;
  const c = Math.cos(look),
    s = Math.sin(look),
    keys = ui.keys;
  let x = ui.stick[0] + Number(!!(keys.d || keys.arrowright)) - Number(!!(keys.a || keys.arrowleft));
  let z = ui.stick[1] + Number(!!(keys.s || keys.arrowdown)) - Number(!!(keys.w || keys.arrowup));
  const d = Math.max(1, Math.hypot(x, z));
  return [(x * c + z * s) / d, (z * c - x * s) / d];
}
// A panel can open under the finger. The click that ends the same tap must not
// press a button in it, so that one click is dropped.
let opened = null;
addEventListener(
  'click',
  (e) => {
    const t = opened;
    opened = null;
    if (!t || e.timeStamp - t.at > 700 || Math.hypot(e.clientX - t.x, e.clientY - t.y) > 6) return;
    if (!e.target.closest?.('#veil')) return;
    e.stopPropagation();
    e.preventDefault();
  },
  true,
);
function tap(x, y) {
  opened = { x, y, at: performance.now() };
  const sim = state.sim,
    ray = new T.Raycaster();
  ray.setFromCamera(new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight), camera);
  const pos = ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), new T.Vector3());
  if (!pos || ui.mode === 'walk') return;
  if (ui.mode === 'city') {
    const c = sim.p.city,
      open = (page) => menu('city', undefined, undefined, page);
    const key =
      Math.hypot(pos.x - centre.x, pos.z - centre.z) < circus.ring
        ? 'fountain'
        : Object.keys(grounds).find(
            (k) =>
              Math.abs(grounds[k].x - pos.x) < blockSize.w / 2 + 2 &&
              Math.abs(grounds[k].z - pos.z) < blockSize.d / 2 + 2,
          );
    const i =
      pos.z > 270 && Math.abs(pos.x) < 80 ? 5 : districts.findIndex((d) => d.ground && d.ground === key);
    if (pos.x < -40 && pos.z < -9) open(portOpen(c) ? 'trade' : c.built <= 2 ? 'site-2' : undefined);
    else if (key in places) open('place-' + key);
    else if (i >= c.built) open('site-' + i);
    else if (i >= c.leads.length) open(6 + i);
    else if (i >= 0 && i !== ui.tracked.site) target({ ...cityCentre(i), site: i }, 'city');
    else menu('city');
    return;
  }
  if (!sim.shifts.length) {
    menu('expand');
    return;
  }
  if (pos.z < -9 && (ui.mode === 'land' || ui.mode === 'shore' || !sim.p.shops[0]?.beach)) {
    const key = coastAt(sim.p.shops[0], pos.x, pos.z);
    const s = sim.p.shops[0];
    if (s && !s[key] && (!s.beach || s[coastAfter[key]])) menu('item', 0, null, { key });
    else if (s?.beach && ui.mode === 'shore') {
      follow();
      routeTo(sim, pos);
    } else menu('shore', 0);
    return;
  }
  const v = originOf(pos.x, pos.z);
  if (v && !sim.shifts[v.id]) {
    menu('expand', undefined, undefined, v.id);
    return;
  }
  if (ui.mode === 'land') {
    if (v) {
      ui.focus = v.id;
      if (isOpen(sim.p.shops[v.id])) menu('item', v.id, null, { key: 'style' });
      else if (clearing(sim.p.shops[v.id])) target(v, 'survey');
      else visit(v.id);
    }
    return;
  }
  const job = currentJob(sim);
  if (job) {
    const { pad, at } = siteFor(job);
    if (distance(pos, pad) < 1.56 || distance(pos, at) < 1.2) {
      walkToJob(job);
      return;
    }
  }
  if (v && clearing(sim.p.shops[v.id])) {
    notify('Crew at work · Tap the gold marker');
    return;
  }
  if (v) {
    const top = ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -1.04), new T.Vector3());
    const item = top && pickFixture(sim.p, sim.p.shops[v.id], top.x, top.z);
    if (item) {
      menu('item', v.id, null, item);
      return;
    }
  }
  let nearest = null,
    d = 28;
  for (const sh of sim.shifts)
    for (const w of sh.workers) {
      const ndc = new T.Vector3(w.x, 1, w.z).project(camera);
      const r = Math.hypot(((ndc.x + 1) * innerWidth) / 2 - x, ((1 - ndc.y) * innerHeight) / 2 - y);
      if (r < d && ndc.z < 1) {
        nearest = sh;
        d = r;
      }
    }
  if (nearest) {
    menu('team', nearest.v.id);
    return;
  }
  if (v) {
    const s = sim.p.shops[v.id],
      u = pos.x - v.x,
      t = pos.z - v.z;
    ui.focus = v.id;
    if (hasLead(sim.p, s) && Math.abs(u + 8) < 1.3 && t < -5.2) {
      menu('hr');
      return;
    }
    for (const [x, z] of fixturesAt(s, 'kitchen')) {
      if (Math.abs(x - u) > 1.88) continue;
      if (t < z - 0.92) {
        target(spot(v, x, z), 'kitchen');
        return;
      }
      if (Math.abs(t - z) < 1.5) pos.z = v.z + z + 1.26;
    }
    for (const [x, z] of fixturesAt(s, 'counter'))
      if (Math.abs(x - u) < 1.91 && Math.abs(t - z) < 1.5)
        pos.z = v.z + z + (sim.player.z < v.z + z ? -1.26 : 1.26);
  }
  if (clearing(sim.p.shops[0])) return;
  if (ui.mode !== 'follow') follow();
  sim.crossing = pos.z > 40.5;
  routeTo(sim, pos);
}
export function wireCamera() {
  $('#land').onclick = () => (ui.mode === 'follow' ? overview() : findPlayer());
  const canvas = $('canvas');
  $('#resultMark').innerHTML = icon('check');
  $('#resultSkip').innerHTML = icon('close');
  $('#completion').onclick = interrupt;
  let dismissTap = false;
  // The return button hands its finger to the canvas, so the same press that
  // brings the view back can keep dragging as the joystick.
  $('#return').onclick = findPlayer;
  $('#return').onpointerdown = (e) => {
    if (state.paused) return;
    if (ui.away) return;
    release();
    follow();
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, z: e.clientY });
    drag = { x: e.clientX, z: e.clientY, moved: false, handed: true };
  };
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (e.target.closest('#completion')) return;
      const interrupted = interrupt();
      if (e.target === canvas) dismissTap = interrupted;
    },
    true,
  );
  canvas.onwheel = (e) => {
    e.preventDefault();
    if (!state.paused) interrupt();
    if (!state.paused) zoom(Math.exp(Math.sign(e.deltaY) * 0.134));
  };
  canvas.onpointerdown = (e) => {
    if (state.paused || !$('#veil').hidden) return;
    audioOn();
    canvas.setPointerCapture(e.pointerId);
    if (ui.mode === 'walk') return streetDown(e);
    pointers.set(e.pointerId, { x: e.clientX, z: e.clientY });
    if (pointers.size > 1) {
      pinch = distance(...pointers.values());
      twist = pointerAngle();
      drag = null;
      ui.stick = [0, 0];
      $('#joystick').hidden = true;
      return;
    }
    drag = { x: e.clientX, z: e.clientY, moved: false };
  };
  canvas.onpointermove = (e) => {
    if (ui.mode === 'walk') return streetMove(e);
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const point = { x: e.clientX, z: e.clientY };
    pointers.set(e.pointerId, point);
    if (pointers.size >= 2) {
      const d = distance(...pointers.values());
      const a = pointerAngle();
      if (d > 14 && pinch > 14) {
        zoom(pinch / d);
        rotate(Math.atan2(Math.sin(a - twist), Math.cos(a - twist)));
      }
      twist = a;
      pinch = d;
      return;
    }
    if (!drag || (distance(point, drag) < 7 && !drag.moved)) return;
    drag.moved = true;
    if (ui.mode === 'shore') {
      const f = (view.radius * 0.83) / innerHeight;
      ui.tracked.x = T.MathUtils.clamp(ui.tracked.x + (prev.x - point.x) * f, -34, 36);
      ui.tracked.z = T.MathUtils.clamp(ui.tracked.z + (prev.z - point.z) * f, -36, -8);
    } else if (ui.mode === 'land' || ui.mode === 'city') {
      const f = (view.radius * 0.83) / innerHeight,
        c = Math.cos(view.angle),
        s = Math.sin(view.angle);
      const dx = (prev.x - point.x) * f,
        dz = (prev.z - point.z) * f;
      const city = ui.mode === 'city',
        pt = city ? ui.tracked : ui.pan;
      pt.x = T.MathUtils.clamp(pt.x + dx * c + dz * s, city ? -150 : -38, city ? 150 : 38);
      pt.z = T.MathUtils.clamp(pt.z + dz * c - dx * s, city ? -35 : -18, city ? 300 : 66);
      if (city) pt.site = pt.z < -10 && pt.x < -40 ? 2 : pt.site === 2 ? -1 : pt.site;
    } else {
      if (!['follow', 'walk'].includes(ui.mode)) follow();
      const d = Math.max(36, distance(point, drag));
      ui.stick = [(point.x - drag.x) / d, (point.z - drag.z) / d];
      $('#joystick').hidden = false;
      $('#joystick').style.left = drag.x + 'px';
      $('#joystick').style.top = drag.z + 'px';
      $('#knob').style.transform = 'translate(' + ui.stick[0] * 29 + 'px,' + ui.stick[1] * 29 + 'px)';
    }
  };
  canvas.onpointerup = (e) => {
    if (ui.mode === 'walk') return streetUp(e);
    const click = drag && !drag.moved && !drag.handed && pointers.size === 1;
    release();
    if (click && !dismissTap) tap(e.clientX, e.clientY);
  };
  canvas.onpointercancel = (e) => (ui.mode === 'walk' ? streetUp(e) : release());
  window.onkeydown = (e) => {
    const k = e.key.toLowerCase();
    if (k === 'r') rotate(-yaw);
    if (ui.mode === 'walk' && (k === 'q' || k === 'e')) view.angle += k === 'e' ? -0.26 : 0.26;
    else if (k === 'q' || k === 'e') rotate(((k === 'e' ? 1 : -1) * Math.PI) / 12);
    if (interrupt() && k === 'escape') return;
    if (k === 'escape') {
      if (!$('#veil').hidden) $('#dismiss').click();
      else if (ui.mode !== 'follow') follow();
      else menu('pause');
      return;
    }
    if (!$('#veil').hidden) return;
    if (k === '=' || k === '+' || k === '-') zoom(k === '-' ? 1.2 : 1 / 1.2);
    if (
      ['w', 'a', 's', 'd', 'arrowup', 'arrowleft', 'arrowdown', 'arrowright'].includes(k) &&
      !['follow', 'walk'].includes(ui.mode)
    )
      follow();
    ui.keys[k] = true;
  };
  window.onkeyup = (e) => (ui.keys[e.key.toLowerCase()] = false);
}
