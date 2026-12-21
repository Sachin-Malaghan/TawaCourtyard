import { cafeLevel, refinements, refinable } from '../content/expansion.js';
import { openingPlan } from '../content/opening.js';
import { isOpen, balanceDue, openingStep, recruiting } from '../content/opening.js';
import { venues, rank, fixtureInfo, maxRank } from '../content/venues.js';
import { firstAt, seatAt, tableWidth, fixturesAt, materialName } from '../content/layouts.js';
import { durationText, secondsFor, clearing, crews, crewPrice, crewTime } from '../content/projects.js';
import { upgradeNeeds } from '../core/requirements.js';
import { checklist } from './needs.js';
import { extras, restoring, refitting } from '../content/expansion.js';
import { skillCourses } from '../content/venues.js';
import { project, quote, level, orderValue, dispatchOpen } from '../core/economy.js';
import { reputation } from '../core/revenue.js';
import { element, button, card, copy, money } from './components.js';

export function canPlace(s, i) {
  if (!s || s.tables[i] || restoring(s, 'table', i)) return false;
  if (isOpen(s)) return true;
  if (s.work) return false;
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

// The beach project under a tap: the next one to build in that part of the sand.
export function coastAt(s, x, z) {
  if (!s?.beach) return 'beach';
  if (z < -20.5) return x > 14 ? 'lighthouse' : x > 9.5 ? 'pier' : x > -9 ? 'floating' : 'boats';
  if (x > 32) return 'kiosk';
  if (x < -10.5 && x > -18) return 'boats';
  if (x > 10.5 && x < 13.5) return 'pier';
  if (x < -18) return s.poolPlot ? 'pool' : 'poolPlot';
  return x > 13 ? 'lodge' : 'terrace';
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
  const course = key === 'skill',
    person = ['cook', 'server', 'manager', 'hr', 'hire', 'training', 'skill', 'marketing'].includes(key);
  const name = table
    ? 'Table ' + (index + 1)
    : lot
      ? v.name
      : course
        ? skillCourses[p.skill]?.[0] || 'Company skill'
        : fixtureInfo[key][0];
  const top = course ? skillCourses.length : maxRank(key),
    at = course ? p.skill : r;
  element(
    host,
    'small',
    '',
    at
      ? 'Level ' + Math.min(at, top) + ' of ' + top
      : person || key in extras
        ? 'Not started'
        : 'Empty position',
  );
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
  const needs = upgradeNeeds(p, s, key, index);
  if (!needs) {
    copy(host, 'Complete. Nothing left to buy here.');
    button(host, 'Back to game', m.close);
    return;
  }
  const job = project(p, s, key, index);
  const q = quote(p, !isOpen(s) && r ? { ...s, step: openingPlan(s).length } : s, key, index);
  const can = !!job && (!table || r || canPlace(s, index));
  const amount = job ? balanceDue(s, job) : q.cost;
  const seconds = free ? 0 : secondsFor(job || { id: s.id, key, index, rank: r }, level(p), s);
  const extra = free || recruiting(key) ? 0 : crews(s);
  if (extra)
    copy(
      host,
      extra +
        (extra > 1 ? ' jobs are' : ' job is') +
        ' already running here, so this one costs ' +
        Math.round(100 * crewPrice * extra) +
        '% more and takes ' +
        Math.round(100 * crewTime * extra) +
        '% longer.',
    ).className = 'crew-note';
  const next = job?.refit
    ? 'Refit ' + (1 + refinements(s, key, index)) + ' · +3% base earnings'
    : (!person && materialName(v, key, r + 1)) || name;
  // What the next step brings, shown whether or not it is unlocked yet.
  const gain = job?.refit
    ? 'Café improvement'
    : table
      ? r
        ? r + 1 + ' seats · +18% per order'
        : 'Seats one more guest'
      : course
        ? 'Improves movement, sales and cooking across the property.'
        : fixtureInfo[key][1];
  if (q.lock && isOpen(s)) {
    card(
      host,
      (at ? 'Next · ' : '') + next,
      gain,
      q.cost ? (free ? 'Free' : money(q.cost)) : '',
      null,
      'lock',
    );
    checklist(m, needs, q.cost);
  }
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
            : (person ? 'Hire ' : 'Build ') + name.toLowerCase();
    card(
      host,
      next,
      gain + ' · ' + durationText(seconds),
      free ? 'Free' : money(amount),
      null,
      table ? 'table' : 'build',
      can,
    );
    if (can && !free && amount > p.cash && isOpen(s)) checklist(m, needs, amount);
    if (can && !free && amount > p.cash && !s.manager && isOpen(s)) {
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
  // Courses and training are bought right here, without a walk.
  if (!q.lock && ['skill', 'training'].includes(key)) {
    const b = button(
      host,
      'Start training · ' + (free ? 'Free' : money(q.cost)),
      () => m.pay(key, index),
      'wide hot',
    );
    b.disabled = !free && p.cash < q.cost;
    checklist(m, needs, q.cost);
  }
  if (!can && !isOpen(s)) checklist(m, needs);
  if (isOpen(s) && !refitting(s, key) && !restoring(s, 'style') && ['kitchen', 'counter'].includes(key))
    button(host, key === 'kitchen' ? 'Pick up food' : 'Stock the counter', () =>
      m.route(firstAt(v, key, key === 'kitchen' ? 1.26 : -1.26)),
    );
  if (key === 'kitchen') button(host, 'Watch the cook', () => m.watch('kitchen'));
  button(host, 'Back to game', m.close);
}
