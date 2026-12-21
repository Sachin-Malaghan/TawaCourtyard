import { office } from '../content/districts.js';
import { landNeeds, missing, upgradeNeeds } from '../core/requirements.js';
import { checklist } from './needs.js';
import { giftCards } from './gifts.js';
import { stockPanel } from './stock.js';
import { batchSize, servingsLeft } from '../sim/batches.js';
import { advertise, campaignPrice } from '../sim/resort.js';
import { cafeLevel, fee, names, refinements } from '../content/expansion.js';
import { reputation } from '../core/revenue.js';
import { secondsFor, durationText } from '../content/projects.js';
import { goals, landPrice } from '../core/economy.js';
import { balanceDue, helperOrders, isOpen } from '../content/opening.js';
import { keeps, upkeepOn, keeperLevel } from '../sim/upkeep.js';
import { project } from '../core/economy.js';
import { plan, materialName } from '../content/layouts.js';
import { venues, crew, skillCourses, levelOrders, rank, fixtureInfo } from '../content/venues.js';
import {
  quote,
  level,
  workerCount,
  hasHR,
  hasLead,
  dispatchOpen,
  gate,
  orderValue,
} from '../core/economy.js';
import { element, button, copy, card, bar, icon, picker, money } from './components.js';

function purchase(m, key, index) {
  const { p, s, host, free } = m,
    r = rank(s, key, index);
  const q = quote(p, s, key, index);
  const job = project(p, s, key, index),
    due = job ? balanceDue(s, job) : q.cost;
  const ready = !q.lock && (free || p.cash >= due);
  const price = q.lock || (free ? 'Free' : (job ? 'Walk · ' : '') + money(due));
  const label =
    names(
      key,
      r,
      index,
      job?.refit || (['counter', 'kitchen', 'style', 'wash', 'delivery'].includes(key) && r >= 3),
    ) ||
    (['cook', 'manager', 'hr'].includes(key)
      ? 'Hire ' + q.label.toLowerCase()
      : key === 'skill'
        ? q.label
        : (key === 'table' ? 'Table ' + (index + 1) : q.label) +
          ' · ' +
          (key === 'hire' ? workerCount(p, s) + ' on shift' : r ? 'Rank ' + r : 'New'));
  let detail =
    key === 'skill'
      ? 'Skill ' + (p.skill + 1) + ' improves movement, sales and cooking across the property.'
      : fixtureInfo[key][1];
  const model = materialName(venues[s.id], key, Math.min(3, r + 1));
  if (model && key !== 'cook') detail = (r === 3 ? 'Installed · ' : 'Next · ') + model + '<br>' + detail;
  if (job?.refit)
    detail =
      'Premium refit ' +
      (1 + refinements(s, key, index)) +
      ' · +3% base earnings. The footprint stays the same.';
  if (key === 'restroom') detail = 'Guests pay ' + money(fee(s)) + ' at the exit washroom.';
  if (job && !free && secondsFor(job, level(p), s))
    detail += ' · ' + durationText(secondsFor(job, level(p), s));
  // A locked upgrade opens its own page with everything it still needs.
  const needs = q.lock ? upgradeNeeds(p, s, key, index) : null,
    locked = !!needs && isOpen(s);
  if (locked) detail += '<br><strong class="needs-note">Needs · ' + q.lock + '</strong>';
  const e = card(
    host,
    label,
    detail,
    locked ? 'Locked · ' + missing(needs) + ' left' : price,
    locked ? () => m.go('item', s.id, null, { key, index }) : () => m.pay(key, index),
    { kitchen: 'kitchen', table: 'table', training: 'hr', hire: 'team', skill: 'hr', counter: 'cash' }[
      key
    ] || 'build',
    ready,
  );
  if (q.lock && !locked) e.disabled = true;
  if (locked) e.className += ' locked';
}
function venuesPicker(m) {
  picker(m.host, venues.slice(0, m.p.shops.length), m.s.id, (id) => m.select(id));
}
export function upgrades(m) {
  const { host, s, p, tab, seat } = m;
  venuesPicker(m);
  element(host, 'small', '', 'Café level ' + cafeLevel(s) + ' · ' + s.orders + ' orders');
  copy(
    host,
    'Earn a level every 18 orders. Three tables, a second cook and an interior upgrade also earn one level each.',
  );
  const pages = element(host, 'div', 'tabs', '');
  for (const name of ['Dining', 'Kitchen', 'Interior', 'Stock'])
    button(pages, name, () => m.page(name), name === tab ? 'selected' : '');
  if (tab === 'Stock') stockPanel(m);
  else if (tab === 'Dining') {
    const design = plan(venues[s.id]);
    element(host, 'small', '', design.name);
    const grid = element(host, 'div', 'grid layout', '');
    design.tables.forEach(([x, z], i) => {
      const r = s.tables[i];
      const el = button(
        grid,
        icon(r ? 'table' : 'plus') + (r ? 'Table ' + (i + 1) : 'Add'),
        () => m.choose(i),
        r ? 'built' : '',
      );
      el.setAttribute('aria-label', 'Table ' + (i + 1));
      el.style.left = 50 + 5.83 * x + '%';
      el.style.top = 16 + (z - 2.1) * 9.9 + '%';
    });
    button(host, 'View tables on the floor', m.showTables, 'wide hot');
    copy(host, 'These positions keep the dining aisles clear. Upgraded tables earn more per meal.');
  } else if (tab === 'Kitchen') {
    const grid = element(host, 'div', 'grid layout', '');
    for (const key of ['kitchen', 'counter'])
      plan(venues[s.id])[key].forEach(([x, z], n) => {
        const el = button(
          grid,
          icon(n < s[key] ? (key === 'kitchen' ? 'kitchen' : 'cash') : 'plus') +
            (key === 'kitchen' ? 'Stove ' : 'Bill ') +
            (n + 1),
          () => m.pay(key),
          n < s[key] ? 'built' : n === s[key] ? 'selected' : '',
        );
        el.disabled = n !== s[key];
        el.style.left = 50 + 6.25 * x + '%';
        el.style.top = 20 + (z + 6.95) * 12.3 + '%';
      });
    copy(
      host,
      'Kitchen level ' +
        s.kitchen +
        ' · ' +
        s.cooks +
        ' cooks · ' +
        s.ready +
        ' ready. ' +
        (s.refill > 0
          ? 'Next batch in ' + Math.ceil(s.refill) + 's'
          : servingsLeft(s) + ' of ' + batchSize(s) + ' portions left in this batch.') +
        ' Each staffed stove adds capacity. Every meal uses one portion from the Stock tab.',
    );
    purchase(m, 'kitchen');
    if (s.kitchen > s.cooks) purchase(m, 'cook');
    purchase(m, 'counter');
    if (dispatchOpen(p, s)) purchase(m, 'delivery');
    button(host, 'Watch the kitchen', () => m.watch('kitchen'));
  } else {
    purchase(m, 'style');
    purchase(m, 'wash');
    if (!s.restroom) purchase(m, 'restroom');
    else copy(host, 'Washroom · ' + (s.wcVisits || 0) + ' visits · ' + money(fee(s)) + ' per visit');
    if (s.spill)
      button(host, 'Walk over and mop', () =>
        m.route({ x: venues[s.id].x + s.spill.x, z: venues[s.id].z + s.spill.z }),
      );
    card(
      host,
      'Guest spend',
      venues[s.id].dish + ' before table bonuses',
      money(orderValue(p, s)),
      null,
      'cash',
    );
  }
  const actions = element(host, 'div', 'row', '');
  button(actions, 'Inspect restaurant', () => m.watch('room'));
  button(actions, 'Walk here', () => m.visit(s.id));
}
export function team(m) {
  const { p, s, host, sh } = m;
  venuesPicker(m);
  if (level(p) >= 4)
    button(
      host,
      s.vipFirst ? 'VIP priority · On' : 'VIP priority · Off',
      () => {
        s.vipFirst = !s.vipFirst;
        m.go('team', s.id);
      },
      s.vipFirst ? 'wide hot' : 'wide',
    ).id = 'vipPriority';
  if (s.marketing) {
    const campaign = button(
      host,
      '',
      () => {
        if (advertise(p, s, m.free)) m.close();
      },
      'wide hot',
    );
    campaign.id = 'promote';
    m.live(() => {
      campaign.textContent =
        s.campaign > 0
          ? 'Flyers outside · ' + durationText(s.campaign)
          : 'Advertise for 90s · ' + (m.free ? 'Free' : money(campaignPrice(s)));
      campaign.disabled = s.campaign > 0 || (!m.free && p.cash < campaignPrice(s));
    });
    copy(host, 'Promoters attract more guests. As your wallet grows, walk-in demand slows gradually.');
  }
  if (s.server === false) {
    copy(
      host,
      'You are serving this shift. Stock the counter, bring meals to guests and return plates to the sink.',
    );
    button(host, 'Hire a server', () => m.go('hr'), 'wide hot');
  } else if (hasLead(p, s)) {
    card(
      host,
      venues[s.id].manager + ' · Manager',
      'Assigns service, stocking, dish returns and delivery as demand changes.',
      'Auto',
      () => m.watch('office'),
      'team',
    );
    const detail = element(host, 'p', '', '');
    m.live(() => (detail.textContent = 'Latest assignment · ' + sh.lastOrder));
    if (keeps(s)) {
      button(
        host,
        'Automatic upgrades · ' + (upkeepOn(s) ? 'On' : 'Off'),
        () => {
          s.upkeep = !upkeepOn(s);
          m.go('team', s.id);
        },
        upkeepOn(s) ? 'wide hot' : 'wide',
      ).id = 'upkeep';
      copy(
        host,
        'Your manager adds and improves tables, counters, stoves and the sink, and hires cooks. One job never uses more than a quarter of your money. Interiors, refits and land stay your choice.' +
          (s.keeperSpend ? ' Spent so far · ' + money(s.keeperSpend) + '.' : ''),
      );
    } else bar(host, 'Automatic upgrades start at café level ' + keeperLevel, cafeLevel(s), keeperLevel);
  } else {
    copy(
      host,
      'Choose a duty for your server. Service delivers meals and clears tables. Stock moves meals to the counter. Clean returns plates. Break pauses new tasks.',
    );
    const tasks = element(host, 'div', 'tabs', '');
    for (const role of ['Service', 'Stock', 'Clean', 'Break'])
      button(tasks, role, () => m.role(role), s.role === role ? 'selected' : '');
  }
  card(
    host,
    'Kitchen',
    s.cooks + ' of ' + s.kitchen + ' stoves staffed',
    'Watch',
    () => m.watch('kitchen'),
    'kitchen',
  );
  for (const w of sh.workers) {
    const el = card(host, w.name, '', 'Follow', () => m.watch(w), 'team');
    const label = el.querySelector('p');
    m.live(() => {
      label.textContent = w.task + ' · ' + w.completed + (w.completed === 1 ? ' job' : ' jobs');
    });
  }
  button(host, icon('hr') + 'Recruit & train', () => m.go('hr'));
}
export function hr(m) {
  const { p, s, host } = m;
  venuesPicker(m);
  copy(host, 'Walk to the hiring grid and stand still to recruit one person at a time.');
  if (s.server === false) {
    const q = quote(p, s, 'server'),
      job = project(p, s, 'server');
    const amount = job ? balanceDue(s, job) : q.cost;
    const ready = job && (m.free || p.cash >= amount);
    bar(host, 'Orders you served here', Math.min(s.selfServed, helperOrders), helperOrders);
    copy(
      host,
      'Hire ' + crew[s.id * 5] + ' to serve and clear tables. You will still stock the counter.',
    );
    const hire = button(
      host,
      'Hire server · ' + (m.free ? 'Free' : money(amount)),
      () => m.pay('server'),
      'wide hot',
    );
    hire.id = 'hireServer';
    hire.disabled = !ready;
    if (!ready) copy(host, q.lock || 'Earn or collect ' + money(amount - p.cash) + ' more.');
    if (p.till) button(host, 'Collect ' + money(p.till), m.collect);
    button(host, 'Return to service', m.close);
    return;
  }
  if (s.cooks < s.kitchen) purchase(m, 'cook');
  giftCards(m);
  if (!hasLead(p, s)) purchase(m, 'manager');
  if (!hasHR(p, s)) purchase(m, 'hr');
  else {
    card(
      host,
      'HR office · ' + venues[s.id].name,
      'Hiring and training for ' + venues[s.id].manager + '’s team.',
      workerCount(p, s) + ' staff',
      () => m.watch('office'),
      'team',
    );
  }
  element(host, 'small', '', 'Company skill ' + p.skill + ' of ' + skillCourses.length);
  if (p.skill < skillCourses.length) purchase(m, 'skill');
  else copy(host, 'All courses completed');
  purchase(m, 'hire');
  purchase(m, 'training');
  if (!s.marketing) purchase(m, 'marketing');
  else button(host, 'Manage promoters', () => m.go('team', s.id));
  if (hasHR(p, s))
    copy(
      host,
      'HR places new hires with the local manager. A training rank adds walking speed. Ranks 2 and 4 also raise carrying capacity.',
    );
}
export function expansion(m, index) {
  const { p, host } = m;
  // A tapped plot opens its own page, even when others come first.
  const v = venues[index ?? p.shops.length];
  const places = () => {
    button(host, 'Beach & lodging', () => m.go('shore', 0), 'wide hot');
    if (p.shops.length) {
      button(host, 'City operations · CEOs & trade', () => m.go('city'), 'wide hot').id = 'cityDesk';
      button(host, 'View city', () => m.watch({ ...office, site: -1, view: 'city' })).id = 'cityPreview';
    }
  };
  if (!v) {
    places();
    copy(host, 'Grow each café to level 3 and hire a server to open the beach.');
    button(host, 'View property', m.land, 'hot wide');
    return;
  }
  const price = landPrice(p, v),
    lv = level(p),
    lock = gate(p, v.id);
  element(host, 'small', '', 'Plot 0' + (v.id + 1) + (lock ? ' · Locked' : ' · For sale'));
  element(host, 'h2', '', v.id ? 'Discover a new restaurant' : 'Your first plot');
  // The name and menu stay a surprise until the land is bought.
  if (v.id)
    copy(
      host,
      lock ? 'Complete this list to unlock the land.' : 'Everything is done. You can buy this land now.',
    );
  const b = button(
    host,
    lock ? icon('lock') + 'Land locked' : 'Buy land · ' + (m.free ? 'Free' : money(price.land)),
    () => m.pay('land', v.id),
    'hot wide',
  );
  b.disabled = !!lock;
  if (lock) b.className = 'wide locked';
  if (v.id) checklist(m, landNeeds(p, v.id), price.land);
  if (lock && v.id === p.shops.length && !p.shops[v.id - 1].ceo)
    button(
      host,
      'Review CEO handoff',
      () => m.go('city', undefined, undefined, v.id - 1),
      'wide hot',
    ).id = 'reviewCEO';
  element(host, 'small', '', 'What it costs');
  card(
    host,
    'Land purchase',
    m.free
      ? 'Clearing skipped'
      : 'Clearing takes ' + durationText(secondsFor({ key: 'land', id: p.shops.length }, lv)),
    money(price.land),
    null,
    'plot',
  );
  card(
    host,
    'Opening budget',
    'One counter with stove and sink, one table and a cook. Serve three orders to unlock a server.',
    money(price.open),
    null,
    'open',
  );
  button(host, 'Show this plot', () => m.watch({ x: v.x, z: v.z, view: 'restaurant' }));
  element(host, 'small', '', 'Other places');
  places();
}
export function report(m) {
  const { p, host } = m,
    lv = level(p);
  element(host, 'div', 'line', '<span>Lifetime sales</span><b>' + money(p.sales) + '</b>');
  copy(
    host,
    p.shops.filter(isOpen).length +
      ' open · ' +
      p.orders +
      ' orders · Skill ' +
      p.skill +
      ' · ' +
      p.shops.reduce((a, s) => a + workerCount(p, s), 0) +
      ' floor staff',
  );
  if (p.orders >= 3) button(host, 'City operations · CEOs & trade', () => m.go('city'));
  if (lv < 30) bar(host, 'Next milestone', p.orders, levelOrders[lv]);
  for (const s of p.shops) {
    const sh = m.sim.shifts[s.id];
    card(
      host,
      venues[s.id].name,
      'Reputation ' +
        reputation(s) +
        '/5 · ' +
        money(orderValue(p, s)) +
        ' per meal · ' +
        (s.vipOrders || 0) +
        ' VIPs · ' +
        sh.guests.filter((g) => g.stage === 'queue').length +
        ' in line · ' +
        s.orders +
        ' orders · ' +
        sh.guests.filter((g) => g.stage === 'wait').length +
        ' waiting' +
        (dispatchOpen(p, s) ? ' · ' + s.deliveries + ' deliveries' : ''),
      money(s.sales),
      () => m.visit(s.id),
      'open',
    );
  }
  button(host, 'Next plot', () => m.go('expand'), 'wide hot');
}
