import { coast, coastKeys, coastCafes, readyCafes, restoring } from '../content/expansion.js';
import { secondsFor, durationText } from '../content/projects.js';
import { level, quote, project } from '../core/economy.js';
import { balanceDue } from '../content/opening.js';
import { missing, upgradeNeeds } from '../core/requirements.js';
import { resortRates, resortIncome } from '../sim/resort.js';
import { element, copy, card, button, money } from './components.js';
export function shorePanel(m) {
  const { s, p, host } = m;
  element(
    host,
    'small',
    '',
    readyCafes(p) + ' cafés at level 3 with servers · Each one opens more of the beach',
  );
  if (s.beach) button(host, 'Walk on the beach', m.beachWalk, 'wide hot').id = 'walkBeach';
  button(host, 'View the beach', () => m.watch('beach'), s.beach ? '' : 'wide hot');
  button(host, 'View the lighthouse bay', () => m.watch({ x: 18, z: -28, view: 'shore' }));
  button(host, 'View the pool deck', () => m.watch({ x: -25, z: -15, view: 'resort' }));
  copy(
    host,
    'Build on the sand, then out over the water. Ropes and buoys mark the free plots. Drag the beach view to look around. All sales go to Collect.',
  );
  for (const key of coastKeys) {
    const [title, info, , x, z] = coast[key],
      rate = resortRates[key];
    const earning = rate ? ' · ' + money(resortIncome(p, key)) + ' every ' + rate.time + 's' : '';
    if (s[key]) {
      const visits = s.bookings?.[key]?.visits || 0;
      card(
        host,
        title,
        info + earning + (rate ? ' · ' + visits + ' bookings' : ''),
        'View',
        () => m.watch({ x, z, view: 'resort' }),
        'plot',
        true,
      );
      continue;
    }
    const job = project(p, s, key),
      q = quote(p, s, key);
    const price = job ? balanceDue(s, job) : q.cost;
    const building = restoring(s, key);
    const label = building
      ? 'Building'
      : q.lock
        ? 'Locked · ' + missing(upgradeNeeds(p, s, key)) + ' left'
        : m.free
          ? 'Free'
          : money(price);
    const note = !m.free && job ? ' · ' + durationText(secondsFor(job, level(p))) : '';
    const b = card(
      host,
      title,
      info + earning + note,
      label,
      () => (job ? m.pay(key) : m.go('item', s.id, null, { key })),
      job ? 'build' : 'lock',
      !!job,
    );
    b.disabled = building;
    if (!job) b.className += ' locked';
  }
  if (p.till) button(host, 'Collect ' + money(p.till), m.collect);
}
