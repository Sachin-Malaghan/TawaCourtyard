import {
  food,
  larder,
  packs,
  packPrice,
  buyStock,
  stocking,
  canReorder,
  reorders,
  topUp,
  topUpCost,
  stockFrom,
} from '../core/pantry.js';
import { element, button, copy, card, bar, money, notify } from './components.js';

export function stockPanel(m) {
  const { host, p, s, free } = m;
  if (!stocking(p, s)) {
    copy(host, 'Your first ingredients are free. Stock purchases start after ' + stockFrom + ' orders.');
    return;
  }
  const have = food(s),
    room = larder(s) - have;
  bar(host, 'Ingredients', have, larder(s));
  copy(
    host,
    have
      ? 'Every meal uses one portion. Nights sell more, so fill up before dark.'
      : 'The pantry is empty. Cooks are buying at the market and work at half speed.',
  );
  const offer = (title, detail, n, id) => {
    const price = packPrice(p, s, n),
      ready = n > 0 && (free || p.cash >= price);
    const el = card(
      host,
      title,
      detail,
      n > 0 ? (free ? 'Free' : money(price)) : 'Full',
      () => {
        const got = buyStock(p, s, n, free);
        if (!got) return notify(p.till ? 'Collect the till first' : 'Serve more guests first');
        notify(got + ' portions delivered');
        m.go('build', s.id, 'Stock');
      },
      'stock',
      ready,
    );
    el.id = id;
    if (n < 1) el.disabled = true;
  };
  offer('Small order', packs[0] + ' portions', Math.min(packs[0], room), 'stockSmall');
  if (room > packs[0])
    offer(
      room > packs[1] ? 'Bulk order' : 'Fill the pantry',
      Math.min(packs[1], room) + ' portions' + (room >= packs[1] ? ' · 10% cheaper' : ''),
      Math.min(packs[1], room),
      'stockBulk',
    );
  if (canReorder(s))
    button(
      host,
      'Automatic reorder · ' + (reorders(s) ? 'On' : 'Off'),
      () => {
        s.reorder = !reorders(s);
        m.go('build', s.id, 'Stock');
      },
      reorders(s) ? 'wide hot' : 'wide',
    ).id = 'reorder';
  else copy(host, 'Hire a manager to reorder ingredients automatically.');
  const cost = topUpCost(p);
  if (p.shops.filter((x) => stocking(p, x)).length > 1 && cost) {
    const all = button(
      host,
      'Fill every café · ' + (free ? 'Free' : money(cost)),
      () => {
        const got = topUp(p, free);
        if (got) notify(got + ' portions delivered to your cafés');
        m.go('build', s.id, 'Stock');
      },
      'wide',
    );
    all.id = 'stockAll';
    all.disabled = !free && p.cash < cost;
  }
  if (s.stockSpend) element(host, 'small', '', 'Spent here so far · ' + money(s.stockSpend));
}
