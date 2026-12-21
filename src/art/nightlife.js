import { runtime, visuals, interfaceState as ui } from '../core/session.js';
import { cityZ } from '../content/districts.js';
import { person } from './people.js';

// Extra people who come out after dark: along the beach, on both pavements of
// the high street and on the city avenues.
const lanes = [
  { z: [-10.12, -11.21], half: 40, count: 14 },
  { z: [40.9, 50.2], half: 42, count: 16 },
  { z: [57.6, 70.3, 75.6, 88.4].map(cityZ), half: 90, count: 20, city: true },
];
const pace = 1.43;
let crowd = null,
  arriving = null,
  turnout = 0;
// One person per frame, so nightfall never stops the game.
function* gather(world) {
  crowd = [];
  for (const lane of lanes)
    for (let i = 0; i < lane.count; i++) {
      const g = person(world, i * 5 + 3);
      g.visible = false;
      crowd.push({
        g,
        lane,
        dir: i % 2 ? 1 : -1,
        z: lane.z[i % lane.z.length],
        start: ((i + 0.5) * lane.half * 2) / lane.count,
        turn: (i * 7) % lane.count,
      });
      yield;
    }
}
export function drawNightlife(world, p, dt) {
  // People drift in over the first quarter minute and leave the same way.
  turnout = Math.max(0, Math.min(1, turnout + (p.night ? dt : -dt) / 15));
  if (!crowd) {
    if (!p.night) return;
    arriving = gather(world);
  }
  if (arriving?.next().done) arriving = null;
  const t = runtime.time,
    at = visuals.cameraTarget,
    walking = ui.mode === 'walk',
    range = walking ? 60 : visuals.radius * 1.2 + 8;
  for (const { g, lane, dir, z, start, turn } of crowd) {
    g.visible = false;
    if (turnout * lane.count <= turn || (lane.city && !p.city.built)) continue;
    if (lane.city && !walking && visuals.radius > 70) continue;
    const span = lane.half * 2,
      x = ((((start + dir * t * pace) % span) + span) % span) - lane.half;
    if (Math.abs(x - at.x) > range || Math.abs(z - at.y) > range) continue;
    g.visible = true;
    g.position.set(x, 0, z);
    g.rotation.y = (dir * Math.PI) / 2;
    g.gait = 0.86;
    g.phase = (t * pace * 2 * Math.PI) / 1.52 + start;
    g.pose(dt, false);
  }
}
