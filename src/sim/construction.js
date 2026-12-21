import { plotInProgress, siteFor } from '../content/opening.js';
import { remaining, cleanupJob, cleanBonus } from '../content/projects.js';
import { works } from '../content/expansion.js';
import { contribute, finishWork } from '../core/economy.js';
import { distance } from './grid.js';

// Opening tasks wait for the player's explicit selection in Build or HR.
// Only cleanup is highlighted automatically. It never charges the wallet.
export function currentJob(sim) {
  if (sim.selected) return sim.selected;
  const site = plotInProgress(sim.p);
  return site ? cleanupJob(site) : null;
}
export const onSite = (sim, job) => distance(sim.player, siteFor(job).pad) <= 1.05;
export function finishDue(sim) {
  let changed = false;
  const due = sim.p.shops.flatMap((s) =>
    works(s)
      .filter((w) => sim.unlimited || remaining(w, sim.now) <= 0)
      .map((work) => [s, work]),
  );
  for (const [s, work] of due) {
    const job = work.job;
    if (job.key === 'land') sim.cleaning = null;
    if (job.key === 'land' && !sim.selected) {
      sim.dwell = null;
      const task = cleanupJob(s);
      if (task && sim.goal && distance(sim.goal, siteFor(task).pad) < 0.5) sim.goal = null;
    }
    const opened = finishWork(s, work);
    sim.effect('built', job, opened);
    changed = true;
  }
  return changed;
}
export function workAtSite(sim, dt) {
  if (sim.cleaning) {
    const task = sim.cleaning,
      s = sim.p.shops[task.job.id];
    task.elapsed += dt;
    if (task.elapsed >= 1.6) {
      if (cleanupJob(s)?.token === task.job.token) {
        const saved = task.job.starter ? remaining(s.work, sim.now) : cleanBonus;
        s.work.until -= saved;
        s.work.helped++;
        sim.effect('helped', task.job, saved);
      }
      sim.cleaning = null;
    }
  }
  const job = currentJob(sim);
  if (!job || job.key === 'clean' || sim.goal || Math.hypot(...sim.stick) > 0.01 || !onSite(sim, job)) {
    sim.dwell = null;
    return false;
  }
  if (sim.dwell?.token !== job.token) sim.dwell = { token: job.token, elapsed: 0, next: 0.32 };
  const timer = sim.dwell;
  timer.elapsed += dt;
  if (timer.elapsed < timer.next) return false;
  timer.next += 0.12;
  const result = contribute(sim.p, job, Math.ceil(job.cost / 7), sim.unlimited, sim.now);
  if (!result) return false;
  if (result.done) {
    sim.selected = null;
    sim.dwell = null;
    sim.nextAction = sim.time + 0.45;
  }
  sim.effect(result.started ? 'started' : result.done ? 'built' : 'fund', job, result.opened);
  return result.done;
}
