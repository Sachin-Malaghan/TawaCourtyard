import { T, group, surface, box } from './engine.js';
import { decal } from './floors.js';
import { balanceDue, siteFor, openingPlan, openingStep, recruiting } from '../content/opening.js';
import { venues } from '../content/venues.js';
import { currentJob, onSite } from '../sim/construction.js';

export function foundation(parent) {
  const mat = surface('survey', 1024, 896, (c, w, h) => {
    c.fillStyle = '#65998a';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 18000; i++) {
      c.fillStyle = i % 2 ? '#2340380c' : '#fff5cb17';
      c.fillRect((i * 67.477) % w, (i * 143.53) % h, 4, 3);
    }
    c.fillStyle = '#dfffee4d';
    for (let n = 0; n < 24; n++) {
      c.fillRect((n * w) / 23, 0, 2, h);
      c.fillRect(0, (n * h) / 20, w, 2);
    }
    c.strokeStyle = '#ffebaf';
    c.setLineDash([22, 10]);
    c.lineWidth = 5;
    c.strokeRect(16, 16, w - 32, h - 32);
  });
  decal(parent, mat, 0, 0, 23, 20);
}
// Thin construction drawings show where each permanent fixture will go.
export function outlines(parent, s) {
  const v = venues[s.id];
  const line = surface('blueprint', 256, 156, (c, w, h) => {
    c.fillStyle = '#0c474465';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#fffbe4';
    c.lineWidth = 5;
    c.setLineDash([17, 10]);
    c.strokeRect(4, 4, w - 8, h - 8);
    c.fillStyle = '#fffbe4';
    c.fillRect(125, 59, 6, 38);
    c.fillRect(109, 75, 38, 6);
  });
  line.transparent = true;
  line.depthWrite = false;
  for (let n = s.step; n < openingPlan(s).length; n++) {
    const job = openingStep(s, n);
    if (recruiting(job.key) || job.key === 'table') continue;
    const { at } = siteFor(job);
    const w = job.key === 'table' ? 2 : job.key === 'wash' ? 1.55 : 3.5;
    decal(parent, line, at.x - v.x, at.z - v.z, w, w === 2 ? 1.8 : 1.25, 0.052);
  }
}
let marker;
function createMarker(world) {
  const root = group(world),
    arrow = group(root);
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 288;
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  decal(
    root,
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    0,
    0,
    2.97,
    2.34,
    0.083,
  );
  const gold = new T.MeshBasicMaterial({ color: 0xffb51d });
  for (const side of [-1, 1]) {
    box(arrow, gold, 0.187 * side, 0, 0, 0.613, 0.195, 0.203).rotation.z = side * 0.68;
  }
  return { root, arrow, map };
}
function paint(map, job, label, fraction) {
  const c = map.image.getContext('2d');
  c.clearRect(0, 0, 384, 288);
  for (const [offset, fill] of [
    [5, '#263732'],
    [11, '#fffcce'],
    [19, '#ffb735'],
    [33, '#103e39'],
  ]) {
    c.fillStyle = fill;
    c.beginPath();
    if (c.roundRect) c.roundRect(offset, offset, 384 - 2 * offset, 288 - 2 * offset, 40 - offset);
    else c.rect(offset, offset, 384 - 2 * offset, 288 - 2 * offset);
    c.fill();
  }
  c.fillStyle = '#fece6a';
  c.textAlign = 'center';
  c.font = 'bold 49px Arial';
  c.fillText(job.name.toUpperCase(), 192, 102, 267);
  c.fillStyle = '#fffbe2';
  c.font = 'bold 96px Arial';
  c.fillText(label, 192, 201, 270);
  c.fillStyle = '#527972';
  c.fillRect(65, 222, 254, 12);
  c.fillStyle = '#ffca55';
  c.fillRect(65, 222, 254 * fraction, 12);
  map.needsUpdate = true;
}
export function drawSite(world, sim) {
  const job = currentJob(sim);
  if (!job || job.key === 'clean') {
    if (marker) marker.root.visible = false;
    return;
  }
  marker ??= createMarker(world);
  const { root, map, arrow } = marker;
  const { pad } = siteFor(job),
    due = balanceDue(sim.p.shops[job.id], job);
  const label = sim.unlimited ? 'FREE' : '✦' + due;
  const stamp = job.id + '-' + job.token + '-' + label;
  if (marker.stamp !== stamp) {
    paint(map, job, label, 1 - due / job.cost);
    marker.stamp = stamp;
  }
  root.visible = true;
  root.position.set(pad.x, 0, pad.z);
  arrow.visible = !onSite(sim, job);
  arrow.position.set(0, 1.18 + 0.155 * Math.sin(sim.time * 5), -0.94);
  return pad;
}
