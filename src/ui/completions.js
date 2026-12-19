import { coast, wcSide } from '../content/expansion.js';
import { venues } from '../content/venues.js';
import { cookPosition, officePosition } from '../content/layouts.js';
import { recruiting, siteFor } from '../content/opening.js';

// Presentation events belong to one simulation only. A hire is announced before
// refresh creates the actor, so resolve their position on the first camera frame.
export function enqueueCompletion(sim, job, opened) {
  (sim.completions ??= []).push({ job, opened });
}

export function subject(sim, { job, opened }) {
  const { id, key, index } = job,
    v = venues[id],
    shift = sim.shifts[id];
  const wide = key === 'land' || key === 'style';
  const hire = recruiting(key);
  let point = siteFor(job).at;
  let title = job.name + ' ready';
  let detail = v.name;
  if (key === 'land') {
    title = 'Land cleared';
    detail += ' · Ready to build';
  } else if (key === 'marketing') {
    point = { x: v.x + 4.63, z: v.z + 12.33 * wcSide(v) };
    title = 'Promoters hired';
    detail += ' · Flyers for 90 seconds';
  } else if (key in coast) {
    title = coast[key][0] + ' ready';
    detail = 'Seafront · Beach & lodging';
  } else if (job.refit) {
    title = 'Premium refit complete';
    detail += ' · +3% base earnings';
  } else if (key === 'cook') {
    point = cookPosition(v, index);
    title = 'Cook hired';
    detail += opened ? ' is open!' : ' · Kitchen';
  } else if (key === 'server' || key === 'hire') {
    const worker = shift.workers[key === 'server' ? 0 : index + 1];
    if (worker) point = worker;
    title = (worker?.name || job.name) + ' hired';
    if (opened) detail += ' is open!';
    else detail += ' · Floor team';
  } else if (key === 'manager' || key === 'hr') {
    point = officePosition(v, key === 'hr' ? 1 : 0);
    title = key === 'manager' ? v.manager + ' hired' : 'HR officer hired';
    detail += key === 'manager' ? ' · Manager' : ' · Office';
  } else if (key === 'table') {
    const rank = shift.s.tables[index];
    title =
      job.step !== undefined
        ? job.name + ' ready'
        : 'Table ' + (index + 1) + (rank > 1 ? ' upgraded' : ' ready');
    if (rank > 1) detail += ' · Rank ' + rank;
  } else if (key === 'style') title = 'Renovation complete';
  else if (job.step !== undefined) title = job.name + ' ready';
  else if (key === 'wash') title = 'Wash station upgraded';
  else if (key === 'delivery') title = 'Delivery desk upgraded';
  return { point, wide, hire, title, detail, key, opened };
}
const ease = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;
function travel(a, b, t) {
  const u = ease(t);
  const distance = Math.hypot(b.x - a.x, b.z - a.z);
  // Pull back gently over long trips to keep the intervening restaurants visible.
  const lift = Math.min(28, Math.max(0, distance - 6) * 0.62) * 4 * u * (1 - u);
  return {
    x: mix(a.x, b.x, u),
    z: mix(a.z, b.z, u),
    radius: mix(a.radius, b.radius, u) + lift,
    pitch: mix(a.pitch, b.pitch, u) + lift * 0.004,
    angle: mix(a.angle, b.angle, u),
  };
}
function frameFor(shot, aspect, fov) {
  const { point, wide, hire, key } = shot;
  const span = wide
    ? Math.max(29, 27.5 / aspect)
    : hire
      ? Math.max(7.9, 5.7 / aspect)
      : Math.max(9.8, 7.3 / aspect);
  return {
    x: point.x,
    z: point.z,
    radius: span / (2 * Math.tan((fov * Math.PI) / 360)),
    pitch: wide ? 1.03 : key === 'cook' ? 0.49 : hire ? 0.575 : 0.735,
    angle: wide ? -0.055 : -0.142,
  };
}
export function dismissCompletion(sim) {
  if (!sim.highlight) return;
  sim.highlight = null;
  sim.upgrade = null;
  sim.resumeHighlights = sim.time + 0.65;
}
// A temporary camera pose. Never change the user's tracking mode, pan, zoom,
// destination, staff assignments or the simulation clock.
export function completionFrame(sim, normal, previous, aspect, fov, available) {
  if (
    !sim.highlight &&
    sim.completions?.length &&
    available &&
    sim.time >= (sim.resumeHighlights || 0)
  ) {
    const target = subject(sim, sim.completions.shift());
    const from = previous.radius ? previous : normal;
    const distance = Math.hypot(target.point.x - from.x, target.point.z - from.z);
    const duration = 0.58 + Math.min(0.58, distance * 0.017);
    sim.highlight = { ...target, from, start: sim.time, duration, shown: false };
  }
  const shot = sim.highlight;
  if (!shot) return null;
  const to = frameFor(shot, aspect, fov),
    age = sim.time - shot.start;
  if (age < shot.duration) return travel(shot.from, to, age / shot.duration);
  shot.shown = true;
  const back = age - shot.duration - 1.75;
  if (back <= 0) return to;
  if (!shot.returning && sim.completions.length) {
    sim.highlight = null;
    return to;
  }
  shot.returning = true;
  if (back < shot.duration) return travel(to, normal, back / shot.duration);
  sim.highlight = null;
  return normal;
}
