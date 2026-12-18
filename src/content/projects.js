import { recruiting } from './opening.js';

export const clock = () => Date.now() / 1000;
export const remaining = (work, now) => Math.max(0, Math.min(work.seconds, work.until - now));
export function durationText(seconds) {
  const whole = Math.ceil(seconds);
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}
export function secondsFor(job, lv) {
  if (job.key === 'land') return 120 + 15 * Math.max(0, lv - 1);
  if (recruiting(job.key)) return 0;
  if (!job.id && job.step !== undefined) return job.key === 'table' ? 5 : [7, 6, 5, 5, 6][job.step] || 0;
  const tier = Math.min(6, Math.floor(lv / 4));
  return 30 + 5 * tier + (['kitchen', 'counter', 'style'].includes(job.key) ? 10 : 0);
}
export function beginWork(s, job, now, seconds) {
  s.work = { job, seconds, until: now + seconds, helped: 0 };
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
