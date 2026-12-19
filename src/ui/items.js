import { cafeLevel, refinements, refinable } from '../content/expansion.js';
import { openingPlan } from '../content/opening.js';
import { isOpen, balanceDue, openingStep } from '../content/opening.js';
import { venues, rank, fixtureInfo, maxRank } from '../content/venues.js';
import { firstAt, seatAt, tableWidth, fixturesAt, materialName } from '../content/layouts.js';
import { durationText, secondsFor, clearing } from '../content/projects.js';
import { project, quote, level, orderValue, dispatchOpen } from '../core/economy.js';
import { reputation } from '../core/revenue.js';
import { element, button, card, copy, money } from './components.js';

export function canPlace(s, i) {
  if (!s || s.work || s.tables[i]) return false;
  if (isOpen(s)) return true;
  const job = openingStep(s);
  return job.key === 'table' && (!s.payments[job.token] || job.index === i);
}
export function pickFixture(p, s, x, z) {
  const v = venues[s.id],
    u = x - v.x,
    t = z - v.z;
  if (clearing(s)) return null;
  for (let i = 0; i < s.tables.length; i++)
    if (s.tables[i]) {
      const [a, b] = seatAt(v, i);
      if (Math.abs(u - a) < Math.max(1.14, tableWidth(v, s.tables[i]) * 0.5) && Math.abs(t - b) < 0.88)
        return { key: 'table', index: i };
    }
  for (const key of ['kitchen', 'counter']) {
    if (fixturesAt(s, key).some(([a, b]) => Math.abs(u - a) < 1.8 && Math.abs(t - b) < 0.82))
      return { key };
  }
  if (s.wash && Math.abs(u + 8) < 0.94 && Math.abs(t + 2.85) < 0.93) return { key: 'wash' };
  if (dispatchOpen(p, s) && Math.abs(u - 8) < 1.12 && Math.abs(t + 6.4) < 1.1)
    return { key: 'delivery' };
  if (s.counter && Math.abs(u - 8) < 0.97 && Math.abs(t + 2.85) < 0.86) return { key: 'till' };
  return null;
}

export function itemPanel(m, item) {
  const { p, s, host, free } = m,
    { key, index } = item,
    v = venues[s.id];
  if (key === 'till') {
    card(host, 'Shared till', 'Sales from all restaurants', money(p.till), null, 'cash');
    button(host, 'Collect sales', m.collect, 'wide hot');
    return;
  }
  const r = rank(s, key, index),
    table = key === 'table',
    lot = key === 'style';
  const name = table ? 'Table ' + (index + 1) : lot ? v.name : fixtureInfo[key][0];
  element(host, 'small', '', r ? 'Level ' + r + ' of ' + maxRank(key) : 'Empty position');
  element(host, 'h2', '', name);
  if (lot) {
    copy(
      host,
      'Restaurant reputation ' +
        reputation(s) +
        ' / 5 · ' +
        s.orders +
        ' orders served. Regular meal ' +
        money(orderValue(p, s)) +
        '.',
    );
    button(host, 'View restaurant', () => m.watch('room'));
    button(host, 'Walk here', () => m.visit(s.id));
  }
  if (table && r) copy(host, 'Current table bonus · ' + 18 * (r - 1) + '% per meal');
  if (table && r)
    copy(
      host,
      r +
        ' seat' +
        (r === 1 ? '' : 's') +
        ' · ' +
        (r < 4
          ? 'Next upgrade adds one seat.'
          : 'Premium four-seat booth. Further refits improve earnings.'),
    );
  if (lot)
    copy(host, 'Café level ' + cafeLevel(s) + ' · Earn levels with orders, staff and facilities.');
  if (r >= maxRank(key) && !refinable(key)) {
    copy(host, 'In service.');
    button(host, 'Back to game', m.close);
    return;
  }
  const job = project(p, s, key, index);
  const q = quote(p, !isOpen(s) && r ? { ...s, step: openingPlan(s).length } : s, key, index);
  const can = !!job && (!table || r || canPlace(s, index));
  const amount = job ? balanceDue(s, job) : q.cost;
  const seconds = free ? 0 : secondsFor(job || { id: s.id, key, index }, level(p));
  const next = job?.refit
    ? 'Refit ' + (1 + refinements(s, key, index)) + ' · +3% base earnings'
    : materialName(v, key, r + 1) || name;
  if (can || (!q.lock && (isOpen(s) || r))) {
    const label = job?.refit
      ? 'Premium refit'
      : table
        ? r
          ? 'Upgrade table'
          : 'Build table'
        : lot
          ? 'Upgrade interior'
          : r
            ? 'Upgrade ' + name.toLowerCase()
            : 'Build ' + name.toLowerCase();
    card(
      host,
      next,
      (job?.refit
        ? 'Café improvement'
        : table
          ? r
            ? r + 1 + ' seats · +18% per order'
            : 'Seats one more guest'
          : fixtureInfo[key][1]) +
        ' · ' +
        durationText(seconds),
      free ? 'Free' : money(amount),
      null,
      table ? 'table' : 'build',
      can,
    );
    if (can && !free && amount > p.cash && !s.manager && isOpen(s)) {
      copy(host, 'Earn or collect ' + money(amount - p.cash) + ' more. Serve guests to fill the till.');
      if (p.till) button(host, 'Collect ' + money(p.till), m.collect, 'wide hot');
    } else if (can) {
      copy(
        host,
        table && !isOpen(s)
          ? 'Tap Build table. Your character walks over and pays automatically.'
          : 'Tap below to walk to this spot. Stay on the gold grid to pay.',
      );
      button(host, label + ' · ' + (free ? 'Free' : money(amount)), () => m.walk(job), 'wide hot').id =
        'confirmJob';
    }
  }
  if (!can)
    copy(
      host,
      s.work
        ? 'Finish the current work here first.'
        : isOpen(s)
          ? q.lock
          : 'Finish opening this restaurant to upgrade it.',
    );
  if (
    isOpen(s) &&
    !s.work?.job.refit &&
    s.work?.job.key !== 'style' &&
    ['kitchen', 'counter'].includes(key)
  )
    button(host, key === 'kitchen' ? 'Pick up food' : 'Stock the counter', () =>
      m.route(firstAt(v, key, key === 'kitchen' ? 1.26 : -1.26)),
    );
  if (key === 'kitchen') button(host, 'Watch the cook', () => m.watch('kitchen'));
  button(host, 'Back to game', m.close);
}
