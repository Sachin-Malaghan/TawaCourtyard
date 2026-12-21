import {
  venues,
  levelOrders,
  skillCourses,
  managerLevel,
  hrLevel,
  deliveryLevel,
  rank,
  maxRank,
  fixtureInfo,
} from '../content/venues.js';
import {
  busy,
  extras,
  coast,
  coastAfter,
  coastCafes,
  readyCafes,
  cafeLevel,
  refinable,
  nextRefit,
} from '../content/expansion.js';
import { isOpen, openingPlan, plotInProgress, helperOrders } from '../content/opening.js';
import { places, placeBuilt } from '../content/town.js';
import { districts, cafeCount, districtAfter } from '../content/districts.js';
import { goals, dispatchOpen } from './economy.js';
import { ownsCard } from './rewards.js';

// Everything a player must reach before a purchase, as rows a panel can show.
// The rows mirror quote, gate and buildLock. tests/requirements.cjs compares
// them, so a new rule there needs a row here.
const row = (title, n, need, how, go, money = false) => ({
  title,
  n: Number(n),
  need: Number(need),
  done: Number(n) >= Number(need),
  how,
  go,
  money,
});
const orders = (p, lv) =>
  row(
    'Orders served in total',
    p.orders,
    levelOrders[lv - 1] || 0,
    'Serve ' + Math.max(0, (levelOrders[lv - 1] || 0) - p.orders) + ' more guests at any café.',
    { to: 'visit' },
  );
const filled = (s) => s.tables.filter(Boolean).length;

export function landNeeds(p, id) {
  const v = venues[id],
    prev = venues[id - 1],
    s = p.shops[id - 1],
    rows = [];
  if (id > p.shops.length)
    rows.push(
      row(
        'Restaurants before this one',
        p.shops.length,
        id,
        'Plots open in order. Plot ' + (p.shops.length + 1) + ' is next.',
        {
          to: 'land',
          id: p.shops.length,
        },
      ),
    );
  if (s) {
    if (!isOpen(s) || plotInProgress(p))
      rows.push(
        row(
          'Open ' + prev.name,
          s.step,
          openingPlan(s).length + Number(!!s.work),
          'Finish its opening steps.',
          { to: 'visit', id: id - 1 },
        ),
      );
    for (const [title, n, need, section] of goals(p, id))
      rows.push(
        row(
          title + ' at ' + prev.name,
          n,
          need,
          section === 'hr'
            ? 'Recruit in HR & skills.'
            : section
              ? 'Build it in the ' + section + ' tab.'
              : 'Keep serving guests there.',
          section === 'hr'
            ? { to: 'hr', id: id - 1 }
            : section
              ? { to: 'build', id: id - 1, tab: section }
              : { to: 'visit', id: id - 1 },
        ),
      );
    rows.push(
      row('CEO for ' + prev.name, !!s.ceo, 1, 'Appoint a CEO once the goals above are done.', {
        to: 'ceo',
        id: id - 1,
      }),
    );
  }
  if (id) {
    rows.push(orders(p, v.level));
    if (v.skill)
      rows.push(
        row('Company skill', p.skill, v.skill, 'Take the next course in HR & skills.', {
          to: 'item',
          item: { key: 'skill' },
        }),
      );
    if (v.sales)
      rows.push(
        row('Lifetime sales', p.sales, v.sales, 'Every meal you sell counts.', { to: 'visit' }, true),
      );
  }
  return rows;
}
const leaders = (p, need) => {
  const id = p.shops.findIndex((s) => !s.ceo);
  return row('Cafés with a CEO', cafeCount(p), need, 'Appoint CEOs for your cafés in City operations.', {
    to: id >= 0 ? 'ceo' : 'land',
    id: id >= 0 ? id : p.shops.length,
  });
};
const neighbour = (c, k) =>
  typeof k === 'number'
    ? row('Build ' + districts[k].title, c.built > k, 1, 'It stands next to this plot.', {
        to: 'city',
        page: 'site-' + Math.max(k, c.built),
      })
    : row('Build ' + places[k].title, placeBuilt(c, k), 1, 'It stands next to this plot.', {
        to: 'city',
        page: 'place-' + k,
      });
export function placeNeeds(p, key) {
  const c = p.city,
    d = places[key],
    rows = d.after.map((k) => neighbour(c, k));
  if (c.site && c.site.key !== key)
    rows.push(
      row('Finish ' + places[c.site.key].title, 0, 1, 'The crew builds one place at a time.', {
        to: 'city',
        page: 'place-' + c.site.key,
      }),
    );
  return [...rows, leaders(p, d.cafes)];
}
export function districtNeeds(p, i) {
  const c = p.city,
    d = districts[i],
    rows = [];
  if (i > 0) {
    const prev = districts[i - 1].title;
    rows.push(
      row('Build ' + prev, c.built, i, 'Districts open in order.', {
        to: 'city',
        page: 'site-' + Math.min(i - 1, c.built),
      }),
    );
    rows.push(
      row('CEO for ' + prev, c.leads.length, i, 'Appoint a CEO after building it.', {
        to: 'city',
        page: c.built === i ? 5 + i : undefined,
      }),
    );
  }
  if (districtAfter[i]) rows.push(neighbour(c, districtAfter[i]));
  rows.push(leaders(p, d.cafes));
  if (d.trades)
    rows.push(
      row('Exports shipped', c.exports, d.trades, 'Send exports from West Port.', {
        to: 'city',
        page: 'trade',
      }),
    );
  return rows;
}
// Null means there is nothing left to buy.
export function upgradeNeeds(p, s, key, index) {
  const id = s.id,
    here = (tab) => ({ to: 'build', id, tab }),
    hr = { to: 'hr', id },
    visit = { to: 'visit', id };
  if (!isOpen(s))
    return [
      row('Opening steps', s.step, openingPlan(s).length, 'Finish opening this café first.', visit),
    ];
  if (key === 'skill') {
    const next = skillCourses[p.skill];
    return next ? [orders(p, next[1])] : null;
  }
  if (!fixtureInfo[key]) return null;
  const r = rank(s, key, index),
    refit = r >= maxRank(key) && refinable(key),
    local = cafeLevel(s);
  if (!Number.isInteger(r) || (r >= maxRank(key) && !refit)) return null;
  const rows = [],
    add = (...a) => rows.push(row(...a));
  const level = (need) => add('Café level', local, need, 'Serve 18 orders here for each level.', visit),
    count = (title, n, need, tab) => add(title, n, need, 'Build it in the ' + tab + ' tab.', here(tab)),
    manager = () => add('Manager', !!s.manager, 1, 'Recruit in HR & skills.', hr),
    officer = () => add('HR officer', !!s.hr, 1, 'Recruit in HR & skills.', hr);
  if (busy(s, key, index))
    add('Current work on this item', 0, 1, 'The crew finishes this on its own.', visit);
  if (refit) {
    level(nextRefit(s, key, index));
    if (key !== 'style') count('Interior rank', s.style, 3, 'Interior');
    officer();
  }
  if (key === 'table' && r >= 3) {
    level(4);
    count('Interior rank', s.style, 2, 'Interior');
    count('Cooks', s.cooks, 2, 'Kitchen');
    count('Counters', s.counter, 2, 'Kitchen');
  }
  if (key === 'style' && r >= 2) {
    count('Tables', filled(s), 3, 'Dining');
    manager();
  }
  if (key === 'marketing') {
    officer();
    count('Tables at rank 2', s.tables.filter((t) => t >= 2).length, 2, 'Dining');
  }
  if (key === 'restroom') {
    manager();
    count('Tables', filled(s), 2, 'Dining');
  }
  if (key in coast) {
    if (id) add('Start from Tawa House', 0, 1, 'The beach belongs to your first café.', { to: 'shore' });
    const need = coastCafes[key];
    add(
      'Cafés at level 3 with a server',
      readyCafes(p),
      need,
      'Keep serving, or open another café.',
      p.shops.length < need ? { to: 'land', id: p.shops.length } : visit,
    );
    const before = coastAfter[key];
    if (before)
      add(coast[before][0], !!s[before], 1, 'Build this first.', {
        to: 'item',
        id,
        item: { key: before },
      });
  }
  if (key in extras) return merge(rows);
  rows.push(
    orders(
      p,
      {
        kitchen: 2 + r * 2,
        counter: r * 2 + 1,
        table: r === 0 ? 2 : r * 3,
        wash: 2 + r,
        style: r * 5,
        training: hrLevel + r * 3,
        hire: [3, 4, 8, 10][r],
        manager: managerLevel,
        hr: hrLevel,
        server: 1,
        cook: 1,
        delivery: deliveryLevel + r * 3,
      }[key],
    ),
  );
  if (key === 'server')
    add('Orders you served here', s.selfServed, helperOrders, 'Bring meals to guests yourself.', visit);
  if (key === 'manager') {
    add('Server', s.server !== false, 1, 'Hire a server first.', hr);
    add('Manager gift', ownsCard(p, 'manager'), 1, 'Open the free gift in HR & skills.', hr);
  }
  if (key === 'delivery')
    add('Courier service', dispatchOpen(p, s), 1, 'Only Tawa House sends parcels.', visit);
  if (key === 'cook') count('Stoves for this cook', s.kitchen, s.cooks + 1, 'Kitchen');
  if (key === 'kitchen')
    add('Cooks for your stoves', s.cooks, s.kitchen, 'Hire a cook in HR & skills.', hr);
  if (['hire', 'hr', 'training'].includes(key)) manager();
  if (key === 'training' || (key === 'hire' && s.hires > 0)) officer();
  return merge(rows);
}
// The same milestone can come from two rules. Keep only the stricter one.
function merge(rows) {
  return rows.filter(
    (a, i) =>
      !rows.some((b, j) => b.title === a.title && (b.need > a.need || (b.need === a.need && j < i))),
  );
}
export const missing = (rows) => rows.filter((r) => !r.done).length;
