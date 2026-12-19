import { coast, coastKeys, cafeLevel } from '../content/expansion.js';
import { secondsFor, durationText } from '../content/projects.js';
import { level, quote, project } from '../core/economy.js';
import { balanceDue } from '../content/opening.js';
import { resortRates } from '../sim/resort.js';
import { element, copy, card, button, money } from './components.js';
export function shorePanel(m) {
  const { s, p, host } = m;
  const ready = p.shops.filter((x) => x.server && x.cooks && cafeLevel(x) >= 3).length;
  element(host, 'small', '', ready + ' / 6 cafés at level 3 with servers');
  button(host, 'View the beach', () => m.watch('beach'), 'wide hot');
  button(host, 'View the waterfall', () => m.watch({ x: -31, z: -15, view: 'resort' }));
  copy(
    host,
    'Build on the sand one project at a time. The waterfall lot, pool and cottages have separate prices. All sales go to Collect.',
  );
  for (const key of coastKeys) {
    const [title, info, , x, z] = coast[key],
      rate = resortRates[key];
    const earning = rate ? ' · ' + money(rate.income) + ' every ' + rate.time + 's' : '';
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
    const label = s.work?.job.key === key ? 'Building' : q.lock || (m.free ? 'Free' : money(price));
    const note = !m.free && job ? ' · ' + durationText(secondsFor(job, level(p))) : '';
    const b = card(host, title, info + earning + note, label, () => m.pay(key), 'build', !!job);
    b.disabled = !job;
  }
  if (p.till) button(host, 'Collect ' + money(p.till), m.collect);
}
