import { missing } from '../core/requirements.js';
import { element, card, copy, icon, money } from './components.js';

// Take the player to the place where a requirement can be met.
function travel(m, go) {
  const id = go.id ?? m.s?.id ?? 0;
  if (go.to === 'till') m.collect();
  else if (go.to === 'land') m.go('expand', undefined, undefined, go.id);
  else if (go.to === 'ceo') m.go('city', undefined, undefined, id);
  else if (go.to === 'city') m.go('city', undefined, undefined, go.page);
  else if (go.to === 'item') m.go('item', id, null, go.item);
  else if (go.to === 'shore') m.go('shore', 0);
  else if (go.to === 'hr') m.go('hr', id);
  else if (go.to === 'build') m.go('build', id, go.tab);
  else m.visit(id);
}
// Shows what is still missing first, with the way to get it. Finished rows
// shrink to one line. Returns true when nothing is missing.
export function checklist(m, needs, cost = 0) {
  const { host, p, free } = m,
    rows = [...needs];
  if (cost && !free)
    rows.push({
      title: 'Stars in your wallet',
      n: Math.min(p.cash, cost),
      need: cost,
      done: p.cash >= cost,
      money: true,
      how: p.till
        ? 'Collect ' + money(p.till) + ' waiting in the till.'
        : 'Serve guests to earn ' + money(cost - p.cash) + ' more.',
      go: { to: p.till ? 'till' : 'visit' },
    });
  if (!rows.length) return true;
  const left = missing(rows);
  const box = element(host, 'section', 'needs' + (left ? '' : ' open'), '');
  element(
    box,
    'b',
    'needs-title',
    left
      ? icon('lock') + 'To unlock · ' + (rows.length - left) + ' of ' + rows.length + ' done'
      : icon('check') + 'Ready · All ' + rows.length + ' done',
  );
  element(
    box,
    'div',
    'bar',
    '<i style="width:' + (100 * (rows.length - left)) / rows.length + '%"></i>',
  );
  const show = (r, n) => (r.money ? money(n) : n.toLocaleString('en-US'));
  for (const r of rows)
    if (!r.done)
      card(
        box,
        r.title,
        r.how,
        r.need > 1 ? show(r, r.n) + ' / ' + show(r, r.need) : 'To do',
        r.go ? () => travel(m, r.go) : null,
        'next',
      ).className += ' need';
  const done = rows.filter((r) => r.done);
  if (done.length)
    copy(
      box,
      done.map((r) => '✓ ' + r.title + (r.need > 1 ? ' ' + show(r, r.need) : '')).join(' &nbsp; '),
    ).className = 'needs-done';
  return !left;
}
