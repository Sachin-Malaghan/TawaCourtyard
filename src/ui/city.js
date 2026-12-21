import {
  cityIncome,
  activeSite,
  buildLock,
  cafeCount,
  cityCentre,
  districts,
  executives,
  tradeTerms,
  tradePayout,
  portOpen,
} from '../content/districts.js';
import { places, placeKeys, placeBuilt, placeLock, placeMissing, roofOf } from '../content/town.js';
import { appoint, dispatch, develop, tradeLock, handoffLock, buildPlace } from '../sim/city.js';
import { districtNeeds, placeNeeds, missing } from '../core/requirements.js';
import { checklist } from './needs.js';
import { goals } from '../core/economy.js';
import { venues } from '../content/venues.js';
import { durationText } from '../content/projects.js';
import { card, copy, bar, button, element, money, text, notify } from './components.js';
import { store } from '../core/persistence.js';
import { runtime } from '../core/session.js';
const title = (i) => (i < 6 ? venues[i].name : districts[i - 6].title);
const visitSite = (m, i) => m.watch({ ...cityCentre(i), view: 'city', site: i });
function contract(m, index) {
  const { host, p } = m,
    s = p.shops[index];
  text('heading', title(index));
  button(host, '‹ Operations', () => m.go('city'));
  const pick = s?.ceo || p.city.leads[index - 6];
  if (pick) {
    copy(host, 'CEO · ' + executives[index][pick - 1] + ' reports to you.');
    copy(
      host,
      s ? money(s.remitted || 0) + ' transferred directly to your wallet.' : districts[index - 6].detail,
    );
    button(host, 'Visit business', () => (s ? m.visit(index) : visitSite(m, index)), 'wide hot');
    return;
  }
  if (s && handoffLock(p, s)) {
    copy(host, 'Before handing over · ' + handoffLock(p, s));
    for (const [name, n, target] of goals(p, index + 1)) bar(host, name, n, target);
    button(host, 'Work on this café', () => m.visit(index), 'wide hot');
    return;
  }
  copy(
    host,
    'Choose a permanent CEO. You keep control of construction and hiring.' +
      (s ? ' New sales go straight to your wallet.' : ''),
  );
  executives[index].forEach((name, k) => {
    const benefit = s
      ? k
        ? '5% more sales revenue. Orders count twice at Market Row.'
        : '15% more sales revenue.'
      : k
        ? 'One extra crate every 30 seconds once the market opens.'
        : '25% more income from this district.';
    card(
      host,
      name + ' · ' + (k ? 'Logistics' : 'Sales'),
      benefit,
      'Appoint',
      () => {
        if (!appoint(p, index, k + 1)) return;
        store(runtime);
        notify(name + ' now runs ' + title(index));
        if (s && p.shops.length < 6 && s.id === p.shops.length - 1) m.go('expand');
        else m.go('city');
      },
      'hr',
      true,
    ).id = 'appoint' + (k + 1);
  });
}
function shipping(m) {
  const { host, p, free } = m,
    c = p.city,
    t = tradeTerms;
  text('heading', 'West Port');
  button(host, '‹ Operations', () => m.go('city'));
  button(host, 'Watch the docks', () => visitSite(m, 2));
  bar(host, 'Spice sacks', c.spices, 12);
  bar(host, 'Preserve crates', c.crates, 24);
  copy(
    host,
    c.imports +
      ' imports · ' +
      c.exports +
      ' exports · ' +
      c.packed +
      '/5 toward the next crate. Keep cafés serving to pack goods.',
  );
  if (c.voyage) {
    button(
      host,
      c.voyage.type + ' · ' + durationText(c.voyage.left) + ' left · Resume',
      () => visitSite(m, 2),
      'hot wide',
    );
    return;
  }
  for (const type of ['import', 'export']) {
    const lock = tradeLock(p, type, free);
    const label =
      type === 'import'
        ? 'Import 6 sacks · ' + (free ? 'Free' : money(t.importCost))
        : 'Export for ' + money(tradePayout(c));
    const detail =
      type === 'import' ? 'Bring in spices for export orders.' : 'Ship 4 crates with 2 spice sacks.';
    card(
      host,
      label,
      detail,
      lock || 'Send',
      lock
        ? null
        : () => {
            if (dispatch(p, type, free)) visitSite(m, 2);
          },
      'open',
      !lock,
    ).id = 'ship-' + type;
  }
  copy(
    host,
    'One ship · ' +
      (c.leads.length >= 5 ? 22 : 35) +
      ' seconds per run. Export proceeds enter the shared till.',
  );
}
function site(m, i) {
  const { host, p, free } = m,
    d = districts[i],
    needs = districtNeeds(p, i),
    lock = p.city.built !== i || buildLock(p);
  text('heading', d.title);
  button(host, '‹ Operations', () => m.go('city'));
  copy(host, d.detail + ' Earns ' + money(d.yield) + ' every 30s under a CEO.');
  const b = button(
    host,
    lock ? 'District locked' : 'Build ' + d.title + ' · ' + (free ? 'Free' : money(d.cost)),
    () => {
      if (develop(p, i, free)) visitSite(m, i);
      else
        notify(
          p.till ? 'Collect your till or earn more money' : 'Need ' + money(d.cost - p.cash) + ' more',
        );
    },
    'wide hot',
  );
  b.disabled = !!lock;
  if (lock) b.className = 'wide locked';
  checklist(m, needs, d.cost);
  button(host, 'View the site', () => visitSite(m, i));
}
// One place of the town plan: what it is, what it needs and what it pays.
function placePage(m, key) {
  const { host, p, free, sim } = m,
    c = p.city,
    d = places[key];
  text('heading', d.title);
  button(host, '‹ Operations', () => m.go('city'));
  copy(host, d.detail + ' Earns ' + money(d.yield) + ' every 30s.');
  if (placeBuilt(c, key)) {
    copy(host, roofOf(key) ? 'Open now. Walk to its gold lift doors to go up.' : 'Open now.');
    button(host, 'View it', () => visitSite(m, key), 'wide hot');
    return;
  }
  if (c.site?.key === key) {
    const left = element(host, 'div', 'line', '');
    m.live(() => {
      if (c.site?.key !== key) return;
      left.textContent = 'Opens in ' + durationText(c.site.until - sim.now);
    });
    button(host, 'Watch the crew', () => visitSite(m, key), 'wide hot');
    return;
  }
  const lock = placeLock(p, key);
  const b = button(
    host,
    lock
      ? 'Plot locked'
      : 'Build · ' + (free ? 'Free' : money(d.cost) + ' · ' + durationText(d.seconds)),
    () => {
      if (!buildPlace(p, key, sim.now, free))
        return notify(p.till ? 'Collect your till first' : 'Need ' + money(d.cost - p.cash) + ' more');
      store(runtime);
      visitSite(m, key);
    },
    'wide hot',
  );
  b.id = 'buildPlace';
  b.disabled = !!lock;
  if (lock) b.className = 'wide locked';
  checklist(m, placeNeeds(p, key), d.cost);
  button(host, 'View the plot', () => visitSite(m, key));
}
export function operations(m, page) {
  const { p, host, free } = m,
    c = p.city,
    k = activeSite(c),
    next = districts[k];
  text('subtitle', 'Founder · ' + (free ? 'Test' : money(p.cash)) + '  /  Till ' + money(p.till));
  if (Number.isInteger(page)) return contract(m, page);
  if (page === 'trade' && portOpen(c)) return shipping(m);
  if (page?.startsWith?.('place-')) return placePage(m, page.slice(6));
  const plot = /^site-(\d)$/.exec(page || '');
  if (plot && +plot[1] >= c.built) return site(m, +plot[1]);
  const managed = cafeCount(p);
  text('heading', 'City operations');
  const open = (i) => m.go('city', undefined, undefined, i);
  element(
    host,
    'div',
    'line',
    'Café CEOs ' + managed + '/6 <span>' + money(cityIncome(c)) + ' / 30s</span>',
  );
  if (c.built > c.leads.length)
    card(
      host,
      next.title,
      'Open for business. Appoint a CEO to start earning.',
      'Choose',
      () => open(k + 6),
      'hr',
      true,
    ).id = 'districtCEO';
  else if (next) {
    const lock = buildLock(p);
    card(host, next.title, next.detail, free ? 'Free' : money(next.cost), () => visitSite(m, k), 'plot');
    const b = button(
      host,
      lock || 'Build ' + next.title,
      () => {
        if (develop(p, k, free)) visitSite(m, k);
        else
          notify(
            p.till
              ? 'Collect your till or earn more money'
              : 'Need ' + money(next.cost - p.cash) + ' more',
          );
      },
      'wide hot',
    );
    b.disabled = !!lock;
    b.id = 'buildDistrict';
    if (lock) checklist(m, districtNeeds(p, k), next.cost);
  } else
    copy(host, 'All six districts are operating. Continue shipping goods and improving your cafés.');
  element(
    host,
    'small',
    '',
    'Town places · ' + Object.keys(c.places || {}).length + ' / ' + placeKeys.length + ' open',
  ).style.marginTop = '14px';
  for (const key of placeKeys) {
    const d = places[key],
      built = placeBuilt(c, key),
      busy = c.site?.key === key,
      left = missing(placeNeeds(p, key));
    // Plots further out appear once their neighbour is open.
    if (!built && !busy && placeMissing(c, key).length) continue;
    card(
      host,
      d.title,
      built ? 'Earns ' + money(d.yield) + ' every 30s' : d.detail,
      built
        ? 'Open'
        : busy
          ? 'Building'
          : left
            ? 'Locked · ' + left + ' left'
            : free
              ? 'Free'
              : money(d.cost),
      () => m.go('city', undefined, undefined, 'place-' + key),
      built ? 'check' : left ? 'lock' : d.cafe ? 'open' : 'plot',
      !built && !left,
    ).id = 'place-' + key;
  }
  if (portOpen(c))
    button(
      host,
      'West Port · ' + (c.voyage ? durationText(c.voyage.left) : 'Import & export'),
      () => open('trade'),
      'wide hot',
    ).id = 'tradeDesk';
  for (const s of p.shops.filter((s) => !s.ceo)) {
    const lock = handoffLock(p, s);
    card(
      host,
      title(s.id),
      lock || 'Choose a CEO to run this café',
      lock ? 'Goals' : 'Choose',
      () => open(s.id),
      'hr',
      !lock,
    ).id = 'delegate' + s.id;
  }
  button(host, 'View city', () => visitSite(m, -1)).id = 'skyline';
  if (managed) button(host, 'Enter founder’s office', () => visitSite(m, -2)).id = 'headOffice';
  else
    copy(
      host,
      'Your office opens with your first CEO. Three café CEOs and a staffed market unlock the port.',
    );
  element(host, 'small', '', 'City plan · ' + money(c.income) + ' earned');
  districts.forEach((d, i) => {
    const leader = c.leads[i];
    card(
      host,
      d.title,
      leader
        ? 'CEO · ' + executives[i + 6][leader - 1] + ' · ' + d.detail
        : d.cafes +
            ' café CEOs' +
            (d.trades ? ' · ' + d.trades + ' exports' : '') +
            ' · ' +
            money(d.cost),
      leader ? 'Visit' : i < c.built ? 'Choose' : i === c.built && !buildLock(p) ? 'Ready' : 'Locked',
      () => (leader ? visitSite(m, i) : i < c.built ? open(i + 6) : open('site-' + i)),
      leader ? 'check' : i < c.built ? 'plot' : 'lock',
    );
  });
  for (const s of p.shops.filter((s) => s.ceo))
    card(
      host,
      title(s.id),
      'CEO · ' + executives[s.id][s.ceo - 1],
      money(s.remitted || 0),
      () => open(s.id),
      'hr',
    );
  button(host, 'Restaurant expansion', () => m.go('expand'));
}
