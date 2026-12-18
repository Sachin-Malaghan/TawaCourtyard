import { reputation } from '../core/revenue.js';
import { secondsFor, durationText } from '../content/projects.js';
import { goals, landPrice } from '../core/economy.js';
import { balanceDue, helperOrders, isOpen } from '../content/opening.js';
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
  const label = ['cook', 'manager', 'hr'].includes(key)
    ? 'Hire ' + q.label.toLowerCase()
    : key === 'skill'
      ? q.label
      : (key === 'table' ? 'Table ' + (index + 1) : q.label) +
        ' · ' +
        (key === 'hire' ? workerCount(p, s) + ' on shift' : r ? 'Rank ' + r : 'New');
  let detail =
    key === 'skill'
      ? 'Skill ' + (p.skill + 1) + ' improves movement, sales and cooking across the property.'
      : fixtureInfo[key][1];
  const model = materialName(venues[s.id], key, Math.min(3, r + 1));
  if (model && key !== 'cook') detail = (r === 3 ? 'Installed · ' : 'Next · ') + model + '<br>' + detail;
  if (job && !free && secondsFor(job, level(p)))
    detail += ' · ' + durationText(secondsFor(job, level(p)));
  const e = card(
    host,
    label,
    detail,
    price,
    () => m.pay(key, index),
    { kitchen: 'kitchen', table: 'table', training: 'hr', hire: 'team', skill: 'hr', counter: 'cash' }[
      key
    ] || 'build',
    ready,
  );
  if (q.lock) e.disabled = true;
}
function venuesPicker(m) {
  picker(m.host, venues.slice(0, m.p.shops.length), m.s.id, (id) => m.select(id));
}
export function upgrades(m) {
  const { host, s, p, tab, seat } = m;
  venuesPicker(m);
  copy(host, 'Select a project to walk to its grid. Stand still to pay.');
  const pages = element(host, 'div', 'tabs', '');
  for (const name of ['Dining', 'Kitchen', 'Interior'])
    button(pages, name, () => m.page(name), name === tab ? 'selected' : '');
  if (tab === 'Dining') {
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
            (key === 'kitchen' ? 'Cook ' : 'Pass ') +
            (n + 1),
          () => m.pay(key),
          n < s[key] ? 'built' : n === s[key] ? 'selected' : '',
        );
        el.disabled = n !== s[key];
        el.style.left = 50 + 6.25 * x + '%';
        el.style.top = 20 + (z + 6.95) * 12.3 + '%';
      });
    purchase(m, 'kitchen');
    if (s.kitchen > s.cooks) purchase(m, 'cook');
    purchase(m, 'counter');
    if (dispatchOpen(p, s)) purchase(m, 'delivery');
    button(host, 'Watch the kitchen', () => m.watch('kitchen'));
  } else {
    purchase(m, 'style');
    purchase(m, 'wash');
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
  if (hasHR(p, s))
    copy(
      host,
      'HR places new hires with the local manager. A training rank adds walking speed. Ranks 2 and 4 also raise carrying capacity.',
    );
}
export function expansion(m) {
  const { p, host } = m;
  const v = venues[p.shops.length];
  if (!v) {
    copy(
      host,
      'Every restaurant is open. Keep building kitchen lines, improving service and training the team.',
    );
    button(host, 'View property', m.land, 'hot wide');
    return;
  }
  const price = landPrice(p, v),
    lv = level(p);
  element(host, 'small', '', 'Plot 0' + (v.id + 1));
  element(host, 'h2', '', v.id ? 'Discover a new restaurant' : 'Your first plot');
  copy(
    host,
    'Fill every table spot, staff all three stoves and finish the checklist below to unlock the next plot.',
  );
  if (v.id) {
    bar(host, 'Orders across all restaurants', p.orders, levelOrders[v.level - 1]);
    bar(host, 'Company skill', p.skill, v.skill);
    bar(host, 'Lifetime sales', p.sales, v.sales, true);
    const prev = venues[v.id - 1];
    element(host, 'small', '', prev.name + ' goals');
    for (const [title, n, target, section] of goals(p, v.id)) {
      const done = n >= target;
      const go =
        section === 'hr'
          ? () => m.go('hr', prev.id)
          : section
            ? () => m.go('build', prev.id, section)
            : () => m.visit(prev.id);
      card(
        host,
        title,
        done
          ? 'Complete'
          : section === 'hr'
            ? 'Recruit in HR & skills'
            : section
              ? 'Open ' + section
              : 'Visit restaurant',
        n + ' / ' + target,
        done ? null : go,
        done ? 'check' : 'next',
        !done,
      );
    }
  }
  card(
    host,
    'Land purchase',
    m.free ? 'Clearing skipped' : 'Clearing takes ' + durationText(secondsFor({ key: 'land' }, lv)),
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
  const lock = gate(p, v.id);
  const b = button(
    host,
    lock || 'Buy land · ' + (m.free ? 'Free' : money(price.land)),
    () => m.pay('land', v.id),
    'hot wide',
  );
  b.disabled = !!lock;
  if (p.skill < v.skill) button(host, 'View courses', () => m.go('hr'));
  button(host, 'Show this plot', () => m.watch('plot'));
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
