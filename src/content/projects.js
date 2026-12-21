import { recruiting } from './opening.js';

export const clock = () => Date.now() / 1000;
export const remaining = (work, now) => Math.max(0, Math.min(work.seconds, work.until - now));
export function durationText(seconds) {
  const whole = Math.ceil(seconds);
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}
export function secondsFor(job, lv) {
  if (['beach', 'lodge', 'pool', 'poolPlot', 'terrace'].includes(job.key))
    return job.key === 'beach' ? 90 : 60;
  if (job.key === 'land') return job.id === 0 || lv === 1 ? 45 : 110 + 5 * (lv - 1);
  if (recruiting(job.key)) return 0;
  if (!job.id && job.step !== undefined) return job.key === 'table' ? 5 : [7, 6, 5, 5, 6][job.step] || 0;
  const tier = Math.min(6, Math.floor(lv / 4));
  return (lv < 8 ? 14 : 30) + 5 * tier + (['kitchen', 'counter', 'style'].includes(job.key) ? 10 : 0);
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
