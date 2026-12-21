import { cityState } from '../content/districts.js';
import { ownsCard } from '../core/rewards.js';
import {
  coast,
  extras,
  refinable,
  refinements,
  finishKey,
  expansionLock,
  names,
  cafeLevel,
  restoring,
} from '../content/expansion.js';
import { level, ordersLeft } from './revenue.js';
export { level, orderValue } from './revenue.js';
import { clock, beginWork, secondsFor, crews, crewPrice } from '../content/projects.js';
import { pricedPlot, materialName } from '../content/layouts.js';
import {
  beginSite,
  openingStep,
  recruiting,
  plotInProgress,
  isOpen,
  balanceDue,
  gridKeys,
  milestones,
  helperOrders,
} from '../content/opening.js';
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
  crew,
} from '../content/venues.js';
export const hasLead = (p, s = p.shops[0]) => !!s?.manager;
export const hasHR = (p, s = p.shops[0]) => !!s?.hr;
export const workerCount = (p, s) => (isOpen(s) && s.server !== false ? 1 + s.hires : 0);
// A complete starter shop is used only for imported saves and developer scenarios.
export function newShop(id) {
  return {
    ...beginSite(id),
    step: milestones.length,
    server: true,
    kitchen: 1,
    counter: 1,
    tables: [1, 0, 0, 1, 0, 0],
    wash: 1,
    cooks: 1,
    ready: 3,
  };
}
export function fresh() {
  return {
    shops: [],
    city: cityState(),
    cash: 500,
    till: 0,
    sales: 0,
    orders: 0,
    skill: 0,
    sound: true,
    stamp: Date.now(),
    bag: [],
  };
}
export const dispatchOpen = (p, s) => isOpen(s) && s.id === 0 && level(p) >= deliveryLevel;
export { batchSize as kitchenCap } from '../sim/batches.js';
export const passCap = (s) => 5 * s.counter;
export const bagCap = (p) => 3 + Math.floor(p.skill / 2);

// Equipment, labour and real estate use the same progress curve.
const scale = (cost, lv) => Math.round(cost * (1 + 0.065 * (lv - 1)));
function fixturePrice(s, key, rank, lv, cafes) {
  const base = fixtureInfo[key][2];
  // Tables under construction count too, so starting several at once is no cheaper.
  const count = s.tables.filter((t, i) => t || restoring(s, 'table', i)).length;
  // People cost a steady step more. Equipment climbs faster with every rank.
  const multiplier =
    key === 'table' && !rank
      ? 1 + 0.35 * count
      : recruiting(key)
        ? 1 + 0.82 * rank
        : 1 + 0.9 * rank + 0.4 * rank * rank;
  const plot = 1 + 0.52 * s.id;
  // Income grows with every café, so upgrade prices follow the number open.
  const late = recruiting(key) || !rank ? 1 : 1.6 ** Math.max(0, cafes - 1);
  const rush = recruiting(key) ? 1 : 1 + crewPrice * crews(s);
  return scale(base * multiplier * plot * rush * late, lv);
}
// Cap the cash component at 38% of base. Deposits protect the quote.
function growthPrice(p, s, base) {
  if (!s.id) return base;
  return Math.round(
    base * (1 + Math.min(0.38, 0.12 + 0.035 * s.id + (0.16 * p.cash) / (base * 10 + p.cash))),
  );
}
export function landPrice(p, v) {
  const { land, open } = pricedPlot(v);
  if (!v.id) return { land, open };
  return {
    land: growthPrice(
      p,
      v,
      scale((350 + land + 240 * v.id * v.id) * (v.id === 1 ? 0.56 : v.id === 2 ? 0.75 : 1), level(p)),
    ),
    open: growthPrice(p, v, scale(150 + open, level(p))),
  };
}
// New plots depend on the restaurant the player just opened. Counts include
// completed fixtures only, so a pending construction cannot unlock a new lot.
export function goals(p, id) {
  const s = p.shops[id - 1];
  if (!s) return [];
  const rows = [
    ['Server', Number(s.server !== false), 1, 'hr'],
    ['Manager', Number(hasLead(p, s)), 1, 'hr'],
    ['Tables', s.tables.filter(Boolean).length, Math.min(6, 2 + id), 'Dining'],
    ['Counters', s.counter, id < 3 ? 2 : 3, 'Kitchen'],
    ['Staffed stoves', s.cooks, id < 3 ? 2 : 3, 'Kitchen'],
    ['HR officer', Number(hasHR(p, s)), 1, 'hr'],
    ['Orders served', s.orders, [0, 14, 20, 28, 36, 46, 60][id], null],
  ];
  if (id >= 2) rows.push(['Café level', cafeLevel(s), 3, null]);
  if (id >= 4) rows.push(['Interior rank', s.style, id >= 5 ? 3 : 2, 'Interior']);
  return rows;
}
export function gate(p, id) {
  const v = venues[id];
  if (!v || p.shops.length !== id || plotInProgress(p)) return 'Finish the current plot first';
  const goal = goals(p, id).find(([, n, max]) => n < max);
  if (goal) return goal[0] + ' · ' + goal[1] + ' / ' + goal[2] + ' at ' + venues[id - 1].name;
  if (id && !p.shops[id - 1].ceo) return 'Appoint a CEO for ' + venues[id - 1].name;
  if (level(p) < v.level) return 'Serve ' + ordersLeft(p, v.level) + ' more orders';
  if (p.skill < v.skill) return 'Train to skill ' + v.skill;
  if (p.sales < v.sales) return 'Sell ₹' + (v.sales - p.sales) + ' more';
  return '';
}
export function quote(p, s, key, index) {
  if (key === 'land')
    return {
      label: 'Buy plot',
      cost: venues[index] ? landPrice(p, venues[index]).land : 0,
      lock: gate(p, index),
    };
  const lv = level(p);
  if (!isOpen(s)) return { label: 'Opening', lock: 'Finish the opening steps', cost: 0 };
  if (key === 'skill') {
    const next = skillCourses[p.skill];
    if (!next) return { label: 'Training complete', lock: 'Master rank', cost: 0 };
    return {
      label: next[0],
      cost: scale(next[2], lv),
      lock: lv < next[1] ? ordersLeft(p, next[1]) + ' orders left' : '',
    };
  }
  if (!fixtureInfo[key]) return { label: 'Unavailable', lock: 'Unavailable', cost: 0 };
  const r = rank(s, key, index),
    info = fixtureInfo[key];
  const min = {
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
  }[key];
  const refit = r >= maxRank(key) && refinable(key);
  let lock = expansionLock(p, s, key, r, index, refit);
  if (!Number.isInteger(r) || (r >= maxRank(key) && !refit)) lock = 'In service';
  else if (lock || key in extras) {
    // Keep the reason, and carry on to the price so the player can plan for it.
  } else if (lv < min) lock = ordersLeft(p, min) + ' orders left';
  else if (key === 'server' && s.selfServed < helperOrders)
    lock = 'Serve ' + (helperOrders - s.selfServed) + ' more here';
  else if (key === 'manager' && s.server === false) lock = 'Hire a server first';
  else if (key === 'manager' && !ownsCard(p, 'manager')) lock = 'Open the manager gift in HR';
  else if (key === 'delivery' && !dispatchOpen(p, s)) lock = 'Tawa House only';
  else if (key === 'cook' && s.cooks >= s.kitchen) lock = 'No vacancy';
  else if (key === 'kitchen' && s.cooks < s.kitchen) lock = 'Hire cook first';
  else if (['hire', 'hr', 'training'].includes(key) && !hasLead(p, s)) lock = 'Hire manager';
  else if ((key === 'training' || (key === 'hire' && s.hires > 0)) && !hasHR(p, s)) lock = 'Hire HR';

  const token =
    key +
    '-' +
    (key === 'table' ? index : r) +
    '-' +
    r +
    (refit ? '-' + refinements(s, key, index) : '');
  const base = Math.round(info[2] * (1 + s.id * 0.52) * (1 + r * 0.82));
  const regular = key in coast ? info[2] : fixturePrice(s, key, r, lv, p.shops.length);
  const cost = s.payments?.[token]
    ? (s.prices?.[token] ?? base)
    : growthPrice(p, s, Math.round(regular * (refit ? 1.3 + refinements(s, key, index) * 0.42 : 1)));
  return { label: info[0], cost, lock };
}
// Only land and learning are bought from menus. Physical purchases are made
// by the construction simulation after the owner reaches the marked site.
export function buy(p, s, key, index, free = false, now = clock()) {
  if (!['land', 'skill', 'training'].includes(key)) return false;
  const q = quote(p, s, key, index);
  if (q.lock || (!free && p.cash < q.cost)) return false;
  const budget = key === 'land' ? landPrice(p, venues[index]).open : 0;
  if (!free) p.cash -= q.cost;
  if (key === 'land') {
    const site = beginSite(index);
    site.fitOut = budget;
    p.shops.push(site);
    const job = { key: 'land', id: index, name: 'Land', index: 0 };
    if (!free) beginWork(site, job, now, secondsFor(job, level(p)));
  } else if (key === 'skill') p.skill++;
  else s.training++;
  return true;
}
export function project(p, s, key, i) {
  if (!s) return null;
  if (!isOpen(s)) {
    if (s.work) return null;
    const task = openingStep(s);
    if (task.key !== key) return null;
    if (key === 'table' && i !== undefined) {
      if (!Number.isInteger(i) || s.tables[i] !== 0 || (s.payments[task.token] && task.index !== i))
        return null;
      task.index = i;
    }
    return task;
  }
  if (!gridKeys.includes(key)) return null;
  const q = quote(p, s, key, i);
  if (q.lock) return null;
  const r = rank(s, key, i),
    index = key === 'table' ? i : r,
    v = venues[s.id];
  const who = {
    server: crew[5 * s.id],
    manager: v.manager,
    hr: 'HR officer',
    cook: 'cook ' + (r + 1),
    hire: crew[5 * s.id + workerCount(p, s)],
  }[key];
  const refit = r >= maxRank(key) && refinable(key);
  const name = who || names(key, r, index, refit) || materialName(v, key, r + 1) || q.label;
  const title = who
    ? 'Hire ' + who
    : ((key === 'table' && !r) || ['counter', 'kitchen'].includes(key) ? 'Build ' : 'Upgrade to ') +
      name;
  return {
    id: s.id,
    key,
    index,
    name,
    title: who ? title : name,
    rank: r,
    refits: refit ? refinements(s, key, index) : 0,
    refit,
    cost: q.cost,
    help: fixtureInfo[key][1],
    token: key + '-' + index + '-' + r + (refit ? '-' + refinements(s, key, index) : ''),
  };
}
export function contribute(p, job, amount, free = false, now = clock()) {
  const s = p.shops[job.id],
    latest = project(p, s, job.key, job.index);
  if (!latest || latest.token !== job.token || !Number.isInteger(amount) || amount < 1) return null;
  // Lock a valid quote for the walk to the grid, then retain it for all instalments.
  if (s.prices?.[latest.token] === job.cost) latest.cost = job.cost;
  if (job.auto) latest.auto = true;
  const due = balanceDue(s, latest);
  const paid = free ? due : Math.min(amount, p.cash, due);
  if (!paid) return null;
  if (!free) p.cash -= paid;
  if (latest.key === 'table' && !isOpen(s)) s.tableChoice = latest.index;
  s.prices ??= {};
  s.prices[latest.token] = latest.cost;
  s.payments[latest.token] = (s.payments[latest.token] || 0) + paid;
  if (paid < due) return { paid, done: false };
  delete s.payments[latest.token];

  delete s.prices[latest.token];
  const seconds = free ? 0 : secondsFor(latest, level(p), s);
  if (seconds) {
    beginWork(s, latest, now, seconds);
    return { paid, done: true, started: true };
  }
  return { paid, done: true, opened: install(s, latest) };
}
function install(s, latest) {
  const { key, index } = latest;
  if (key === 'land') return false;
  if (latest.refit) {
    s.finish ??= {};
    s.finish[finishKey(key, index)] = 1 + refinements(s, key, index);
    s.refits = (s.refits || 0) + 1;
    return false;
  }
  if (key in extras) {
    s[key] = 1;
    if (key === 'marketing') s.campaign = 90;
    return false;
  }
  if (key === 'table') {
    s.tables[index]++;
    delete s.tableChoice;
  } else if (key === 'cook') s.cooks++;
  else if (key === 'manager' || key === 'hr') s[key] = true;
  else if (key === 'hire') s.hires++;
  else if (key === 'server') {
    s.server = true;
    if (!s.id) s.lesson = 'stock';
  } else s[key]++;
  const setup = !isOpen(s);
  if (setup) {
    if (s.soloOpening && key === 'counter') s.kitchen = s.wash = 1;
    s.step++;
  }
  return setup && isOpen(s);
}
export function finishWork(s, work = s.work) {
  if (work === s.work) {
    s.work = s.more?.shift();
    if (!s.work) delete s.work;
  } else s.more = s.more.filter((w) => w !== work);
  if (!s.more?.length) delete s.more;
  return install(s, work.job);
}
export function credit(p, s, amount, delivery = false) {
  if (s.ceo) {
    amount = Math.round(amount * (s.ceo === 1 ? 1.15 : 1.05));
    p.cash += amount;
    s.remitted = (s.remitted || 0) + amount;
  } else p.till += amount;
  p.sales += amount;
  s.sales += amount;
  if (delivery) s.deliveries++;
  else {
    p.orders++;
    s.orders++;
    const c = p.city;
    if (c?.leads.length >= 2 && c.crates < 24) {
      c.packed += s.ceo === 2 ? 2 : 1;
      if (c.packed >= 5) {
        c.crates++;
        c.packed -= 5;
      }
    }
  }
  return amount;
}
export function sample(lv, full = false) {
  const p = fresh();
  p.orders = levelOrders[lv - 1];
  p.skill = skillCourses.filter((c) => c[1] <= lv).length;
  p.sales = p.orders * 56;
  p.cash = p.sales;
  p.shops = venues
    .filter((v) => v.level <= lv)
    .map((v) => {
      const s = newShop(v.id);
      s.manager = lv >= managerLevel;
      s.hr = lv >= hrLevel;
      s.hires = Number(s.manager) + Number(lv >= 8);
      if (full)
        Object.assign(s, {
          kitchen: 3,
          cooks: 3,
          counter: 3,
          tables: Array(6).fill(3),
          style: 3,
          wash: 3,
          training: 4,
          hires: 4,
          delivery: 3,
        });
      return s;
    });
  p.shops[0].orders = p.orders;
  p.shops[0].sales = p.sales;
  return p;
}
