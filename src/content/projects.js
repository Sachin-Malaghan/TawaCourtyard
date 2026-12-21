import { recruiting } from './opening.js';
import { coast, works } from './expansion.js';

export const clock = () => Date.now() / 1000;
export const remaining = (work, now) => Math.max(0, Math.min(work.seconds, work.until - now));
export function durationText(seconds) {
  const whole = Math.ceil(seconds);
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}
// Early jobs are quick. Later ones grow with the player's level, the rank of the
// item, every earlier refit and every other job running in the same café.
const effort = { table: 14, wash: 16, delivery: 18, kitchen: 24, counter: 24, style: 24, restroom: 24 };
const coastEffort = {
  beach: 120,
  terrace: 150,
  poolPlot: 120,
  pool: 240,
  lodge: 300,
  kiosk: 150,
  pier: 240,
  boats: 270,
  floating: 420,
  lighthouse: 480,
};
export const longest = 1200;
// The café closes while its interior is refitted, so that wait stays short.
export const closedLimit = 180;
export const crewTime = 0.3,
  crewPrice = 0.15;
// Jobs the player already has running here. The manager's own job is free of this.
export const crews = (s) => Math.min(3, works(s || {}).filter((w) => !w.job.auto).length);
export function secondsFor(job, lv, s) {
  if (job.key in coast) return coastEffort[job.key];
  if (job.key === 'land')
    return job.id === 0 || lv === 1
      ? 45
      : Math.round((110 + 5 * (lv - 1)) * (0.75 + 0.25 * (job.id || 1)));
  if (recruiting(job.key)) return 0;
  if (!job.id && job.step !== undefined) return job.key === 'table' ? 5 : [7, 6, 5, 5, 6][job.step] || 0;
  const seconds =
    (effort[job.key] || 14) *
    (1 + 0.7 * (job.rank || 0)) *
    1.07 ** Math.max(0, lv - 2) *
    (job.refit ? 1.3 + 0.35 * (job.refits || 0) : 1) *
    (1 + crewTime * crews(s));
  return Math.round(Math.min(job.key === 'style' ? closedLimit : longest, seconds));
}
export function beginWork(s, job, now, seconds) {
  const work = { job, seconds, until: now + seconds, helped: 0 };
  if (s.work) (s.more ??= []).push(work);
  else s.work = work;
}
export const clearing = (s) => s?.work?.job.key === 'land';
export const cleanBonus = 25;
export const chores = ['Sweep leaves', 'Clear crates', 'Collect scraps', 'Rake gravel'];
export function cleanupJob(s) {
  if (!clearing(s) || s.work.helped >= chores.length) return null;
  const i = s.work.helped;
  // The crew can finish the first plot in one free action, including resumed saves.
  const starter = s.id === 0 && s.soloOpening;
  const name = starter ? 'Finish free' : chores[i];
  return { key: 'clean', index: i, id: s.id, starter, name, title: name, token: 'clean-' + i };
}
export function workLabel(work) {
  return work.job.key === 'land'
    ? 'Clearing land'
    : work.job.key === 'wash'
      ? 'Fitting plumbing'
      : work.job.key === 'style'
        ? 'Refitting interior'
        : 'Building ' + work.job.name.toLowerCase();
}

export const debris = [
  [-7.15, -5.4],
  [7.7, -4.5],
  [6.7, 5.45],
  [-7.7, 4.85],
];
export function clearedFraction(sim, s) {
  const r = 1 - remaining(s.work, sim.now) / s.work.seconds;
  const task = sim.cleaning;
  return task?.job.id === s.id && task.job.starter ? Math.min(1, r + ((1 - r) * task.elapsed) / 1.6) : r;
}
