import { $ } from '../art/engine.js';
import { runtime as state, interfaceState as ui, visuals as view } from '../core/session.js';
import { venues } from '../content/venues.js';
import { districts, cafeCount } from '../content/districts.js';
import {
  airport,
  blockSize,
  centre,
  circus,
  grounds,
  highRoad,
  limits,
  placeBuilt,
  placeKeys,
  places,
} from '../content/town.js';
import { isOpen } from '../content/opening.js';
import { cycling, phaseLeft, phaseLength } from '../core/clock.js';
import { toVisit } from '../core/engagement.js';
import { doorstep } from '../sim/stroll.js';
import { visit, target, overview, menu } from './menus.js';

const small = 132;
let ctx, cam, size, dial;
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
// The map frames the property first and widens once there is a city to visit.
function frame(p) {
  const grown = cafeCount(p) > 0 || p.city.built > 0;
  if (ui.mode === 'walk') return { x: ui.walker.x, z: ui.walker.z, span: 84, turn: view.angle || 0 };
  if (ui.mode === 'city' || (grown && ui.mode === 'land')) return { x: 0, z: 133, span: 356, turn: 0 };
  if (['shore', 'resort'].includes(ui.mode)) return { x: 0, z: 0, span: 92, turn: 0 };
  return { x: 0, z: 17, span: 84, turn: 0 };
}
const px = (x) => ((x - cam.x) / cam.span + 0.5) * size;
const pz = (z) => ((z - cam.z) / cam.span + 0.5) * size;
const len = (n) => (n / cam.span) * size;
function rect(color, x, z, w, d, r = 2) {
  ctx.fillStyle = color;
  ctx.beginPath();
  // Phones with an old system web view have no rounded rectangles.
  ctx[ctx.roundRect ? 'roundRect' : 'rect'](px(x - w / 2), pz(z - d / 2), len(w), len(d), r);
  ctx.fill();
}
function dot(color, x, z, r, ring = '#fff8df') {
  ctx.beginPath();
  ctx.arc(px(x), pz(z), r, 0, 7);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = ring;
  ctx.stroke();
}
const tints = {
  office: '#0f8f83',
  homes: '#ff8a5c',
  market: '#ffb92e',
  bank: '#3f6fe0',
  rail: '#16b8a6',
  corner: '#ff5d73',
  rooftop: '#ff9a3c',
  trucks: '#d95fc4',
  hotel: '#c98a3a',
  cinema: '#8a4ff0',
  park: '#2fa552',
  maidan: '#6cc23c',
};
// Built blocks take their own colour. The rest stay pale until they open.
const isBuilt = (p, key) => {
  if (key === 'office') return cafeCount(p) > 0;
  const i = districts.findIndex((d) => d.ground === key);
  return i >= 0 ? p.city.built > i : placeBuilt(p.city, key);
};
function paint(sim, labels) {
  const p = sim.p,
    c = p.city;
  ctx.save();
  ctx.clearRect(0, 0, size, size);
  // The street map turns with the camera, so ahead is always up.
  ctx.translate(size / 2, size / 2);
  ctx.rotate(cam.turn);
  ctx.translate(-size / 2, -size / 2);
  rect('#8ed45a', cam.x, cam.z, cam.span * 1.6, cam.span * 1.6, 0);
  rect('#2cc3e6', 0, -90, 800, 139, 0);
  rect('#ffdc93', 0, -15, 164, 13, 0);
  rect('#f3dfb4', 0, 16, 80, 50, 0);
  rect('#4b5872', -52, 20, 7, 50, 0);
  rect('#4b5872', 0, highRoad.z, highRoad.reach * 2, 10, 0);
  rect('#4b5872', 0, (limits.top + limits.bottom) / 2, limits.x * 2, limits.bottom - limits.top, 0);
  const bay = p.shops[0] || {};
  if (bay.pier) rect('#d9a066', 11.8, -26, 2.6, 15, 0);
  if (bay.boats) rect('#d9a066', -14.5, -23, 2.4, 8, 0);
  if (bay.floating) rect('#ffc53d', -1.4, -29, 12, 8, 2);
  if (bay.lighthouse) {
    rect('#8ed45a', 24.4, -32.6, 12, 9, 6);
    dot('#ff6f59', 24.4, -32.6, 3);
  }
  for (const v of venues) {
    const s = p.shops[v.id];
    rect(s ? hex(v.accent) : '#a8c493', v.x, v.z, 22, 19, 3);
    if (s) rect(hex(v.ink), v.x, v.z - 6, 22, 7, 3);
  }
  rect(c.built > 2 ? '#1f9fe0' : '#bcd9a4', -55, -21, 28, 16, 3);
  rect(c.built > 5 ? '#8f6bea' : '#a3d67c', airport.x, airport.z, 150, 40, 3);
  for (const [key, g] of Object.entries(grounds))
    rect(isBuilt(p, key) ? tints[key] : '#cfe8b4', g.x, g.z, blockSize.w, blockSize.d, 3);
  const disc = (color, r) => {
    ctx.beginPath();
    ctx.arc(px(centre.x), pz(centre.z), len(r), 0, 7);
    ctx.fillStyle = color;
    ctx.fill();
  };
  disc('#4b5872', circus.ring);
  disc(placeBuilt(c, 'fountain') ? '#f3dfb4' : '#cfe8b4', circus.island);
  if (placeBuilt(c, 'fountain')) disc('#22b9e8', 6.5);
  for (const s of p.shops) {
    const v = venues[s.id];
    if (s.work) dot('#ff7a2f', v.x + 7, v.z + 5, 3.4);
    if (sim.shifts[s.id]?.guests.some((g) => g.vip && !['leave', 'washroom'].includes(g.stage)))
      dot('#b43bd6', v.x - 7, v.z + 5, 3.4);
  }
  const walk = ui.mode === 'walk';
  if (walk)
    for (const id of toVisit(p)) {
      const at = doorstep(id);
      dot('#ffd23e', at.x, at.z, 4.6, '#7b3d00');
    }
  if (labels) {
    ctx.font = '800 10px system-ui';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#073442';
    ctx.fillStyle = '#fff6e1';
    const named = [
      // The cafés are too close together for a name each.
      ['Your cafés', 0, 22],
      ...districts.map((d) => [d.title, d.x, d.z + 1]),
      ...placeKeys.map((key) => [
        places[key].title,
        (grounds[key] || centre).x,
        (grounds[key] || centre).z + 1,
      ]),
    ];
    for (const [name, x, z] of named) {
      ctx.strokeText(name, px(x), pz(z));
      ctx.fillText(name, px(x), pz(z));
    }
  }
  if (ui.mode !== 'follow' && !walk) {
    const r = len(Math.min(view.radius * 0.42, 60));
    ctx.strokeStyle = '#ffffffd9';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px(view.cameraTarget.x) - r / 2, pz(view.cameraTarget.y) - r / 2, r, r);
  }
  const me = walk || ui.away ? ui.walker : sim.player;
  ctx.translate(px(me.x), pz(me.z));
  ctx.rotate(-me.angle);
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.lineTo(5.6, -5);
  ctx.lineTo(0, -2.2);
  ctx.lineTo(-5.6, -5);
  ctx.closePath();
  ctx.fillStyle = '#ff3d55';
  ctx.fill();
  ctx.lineWidth = 1.7;
  ctx.strokeStyle = '#fff';
  ctx.stroke();
  ctx.restore();
}
function sheet(c, n) {
  c.width = c.height = n * 2;
  const context = c.getContext('2d');
  context.scale(2, 2);
  return context;
}
let corner;
export function drawMinimap(sim) {
  const el = $('#minimap'),
    p = sim.p;
  const show = !!p.shops.length && isOpen(p.shops[0]);
  el.hidden = !show;
  if (!show) return;
  corner ??= sheet($('#mapView'), small);
  ctx = corner;
  size = small;
  cam = frame(p);
  paint(sim, false);
  if (cycling(p)) skyDial(p);
  if (ui.mode === 'walk') compass(p);
}
// A small sun or moon. The ring empties as the day or night runs out.
function skyDial(p) {
  const x = 19,
    y = size - 19,
    left = phaseLeft(p) / phaseLength(p);
  const disc = (color, u, v, r) => {
    ctx.beginPath();
    ctx.arc(u, v, r, 0, 7);
    ctx.fillStyle = color;
    ctx.fill();
  };
  const sky = p.night ? '#152a52' : '#2a93cf';
  disc(sky, x, y, 14);
  ctx.beginPath();
  ctx.arc(x, y, 12, -Math.PI / 2, -Math.PI / 2 + left * 2 * Math.PI);
  ctx.lineWidth = 3;
  ctx.strokeStyle = p.night ? '#a9c4ff' : '#ffe777';
  ctx.stroke();
  disc(p.night ? '#fff6d6' : '#ffd23e', x, y, 6.5);
  if (p.night) disc(sky, x + 3.2, y - 2.2, 5.6);
}
// A north-up plan of the whole city for the map panel.
export function cityMap(canvas) {
  ctx = sheet(canvas, 400);
  size = 400;
  cam = { x: 0, z: 133, span: 356, turn: 0 };
  paint(state.sim, true);
}
const points = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const around = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// Bearings slide along the strip. Gold marks lead to districts not yet visited.
function compass(p) {
  const c = $('#compass'),
    w = c.clientWidth,
    h = 34;
  if (!w) return;
  if (c.width !== w * 2) {
    c.width = w * 2;
    c.height = h * 2;
  }
  dial = c.getContext('2d');
  dial.setTransform(2, 0, 0, 2, 0, 0);
  dial.clearRect(0, 0, w, h);
  const heading = -(view.angle || 0),
    scale = w / 2.5;
  dial.textAlign = 'center';
  dial.fillStyle = '#fff6e1';
  for (let i = 0; i < 24; i++) {
    const x = w / 2 + around((i * Math.PI) / 12 - heading) * scale;
    if (x < 6 || x > w - 6) continue;
    if (i % 3 === 0) {
      dial.font = (i % 6 ? '700 10px' : '900 14px') + ' system-ui';
      dial.fillText(points[i / 3], x, 15);
    } else dial.fillRect(x - 0.75, 7, 1.5, 7);
  }
  for (const id of toVisit(p)) {
    const d = doorstep(id),
      dx = d.x - ui.walker.x,
      dz = d.z - ui.walker.z;
    const x = w / 2 + around(Math.atan2(dx, -dz) - heading) * scale;
    if (x < 8 || x > w - 8) continue;
    dial.fillStyle = '#ffd23e';
    dial.font = '900 12px system-ui';
    dial.fillText('◆', x, 29);
  }
  dial.fillStyle = '#ff5a6d';
  dial.beginPath();
  dial.moveTo(w / 2 - 5, 0);
  dial.lineTo(w / 2 + 5, 0);
  dial.lineTo(w / 2, 6);
  dial.fill();
}
// A tap travels to the café, district or view under the finger.
export function wireMinimap() {
  $('#minimap').onclick = (e) => {
    if (!cam) return;
    if (ui.mode === 'walk') return menu('map');
    const p = state.sim.p,
      b = $('#mapView').getBoundingClientRect();
    // Keyboard activation has no position. Open the property view instead.
    if (!e.clientX && !e.clientY) return overview();
    cam = frame(p);
    const x = ((e.clientX - b.left) / b.width - 0.5) * cam.span + cam.x,
      z = ((e.clientY - b.top) / b.height - 0.5) * cam.span + cam.z;
    if (z > 52 || (x < -40 && z < -8)) {
      if (!cafeCount(p) && !p.city.built) return overview();
      const site = z > 52 ? -1 : 2;
      return target(site === 2 ? { x: -55, z: -21, site } : { x, z: Math.max(66, z), site }, 'city');
    }
    if (z < -9) return menu('shore', 0);
    const v = venues.reduce((a, o) =>
      Math.hypot(o.x - x, o.z - z) < Math.hypot(a.x - x, a.z - z) ? o : a,
    );
    if (p.shops[v.id]) visit(v.id);
    else overview();
  };
}
