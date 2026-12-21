import { T, camera, $ } from '../art/engine.js';
import { interfaceState as ui } from '../core/session.js';
import { isOpen, siteFor, learningService } from '../content/opening.js';
import { cleanupJob, remaining, durationText, clearing } from '../content/projects.js';
import { coast, coastAfter, coastKeys, restoring, works } from '../content/expansion.js';
import { seatAt, plan } from '../content/layouts.js';
import { quote } from '../core/economy.js';
import { stockFrom } from '../core/pantry.js';

import { canPlace } from './items.js';
import { toVisit, sightName } from '../core/engagement.js';
import { districts, cityCentre } from '../content/districts.js';
import { places, placeKeys, placeBuilt, placeAt, placeMissing } from '../content/town.js';
import { venues } from '../content/venues.js';
import { upgradeNeeds, landNeeds, districtNeeds, placeNeeds, missing } from '../core/requirements.js';
import { doorstep } from '../sim/stroll.js';
import { compact, notify } from './components.js';
import { collect } from '../sim/shift.js';
import { menu, walkToJob } from './menus.js';

// One projected marker per visible point, shared between frames. Their positions
// follow the camera and disappear when their actual world position is off screen.
const pins = new Map(),
  vec = new T.Vector3();
let frame = 0;
function pin(id, css, point, height, label, action, aria = label) {
  vec.set(point.x, height, point.z).project(camera);
  if (vec.z > 1 || vec.z < -1 || Math.abs(vec.x) > 1.02 || Math.abs(vec.y) > 1.03) return;
  let el = pins.get(id);
  if (!el) {
    el = document.createElement(action ? 'button' : 'span');
    el.className = css;
    el.dataset.marker = id;
    $('#markers').append(el);
    pins.set(id, el);
  }
  if (el.className !== css) el.className = css;
  if (el.textContent !== label) el.textContent = label;
  if (el.getAttribute('aria-label') !== aria) el.setAttribute('aria-label', aria);
  el.frame = frame;
  if (action) el.onclick = action;
  el.style.transform =
    'translate3d(' +
    Math.round(((vec.x + 1) * innerWidth) / 2) +
    'px,' +
    Math.round(((1 - vec.y) * innerHeight) / 2) +
    'px,0) translate(-50%,-50%)';
}
// Locks change slowly, so each one is worked out about twice a second.
const locks = new Map();
function locked(p, s, key, index) {
  const id = s.id + key + index;
  if (frame % 30 === 0 || !locks.has(id)) locks.set(id, !!quote(p, s, key, index).lock);
  return isOpen(s) && locks.get(id);
}
// Signs over land and city sites that are not owned yet, with what is missing.
function saleSigns(sim) {
  const p = sim.p,
    left = (id, needs) => {
      if (frame % 30 === 0 || !locks.has(id)) locks.set(id, missing(needs()));
      return locks.get(id);
    };
  const sign = (id, name, needs, point, before, open) => {
    const n = left(id, needs);
    pin(
      id,
      'sale-pin' + (n ? ' locked' : ''),
      point,
      1.2,
      n ? '🔒 ' + name + '\n' + (before ? 'After ' + before : n + ' to do') : name + '\nReady to buy',
      open,
      name + (n ? ', locked, ' + n + ' steps left' : ', ready to buy'),
    );
  };
  if (ui.mode === 'land' && p.shops.length)
    for (const v of venues.slice(p.shops.length))
      sign(
        'plot-' + v.id,
        'Plot ' + (v.id + 1),
        () => landNeeds(p, v.id),
        v,
        v.id > p.shops.length && 'plot ' + v.id,
        () => menu('expand', undefined, undefined, v.id),
      );
  if (ui.mode === 'shore' && p.shops[0]?.beach)
    for (const key of coastKeys) {
      const s = p.shops[0],
        [name, , , x, z] = coast[key];
      if (s[key] || !s[coastAfter[key]] || restoring(s, key)) continue;
      sign(
        'coast-' + key,
        name,
        () => upgradeNeeds(p, s, key),
        { x, z },
        '',
        () => menu('item', 0, null, { key }),
      );
    }
  if (ui.mode !== 'city') return;
  const c = p.city;
  // Only the next plots are marked. The town opens outwards from the fountain.
  // A plot opened from its page is marked too, however far out it is.
  const viewed = ui.tracked?.site;
  for (const i of new Set([c.built, viewed]))
    if (districts[i] && i >= c.built)
      sign(
        'site-' + i,
        districts[i].title,
        () => districtNeeds(p, i),
        cityCentre(i),
        '',
        () => menu('city', undefined, undefined, 'site-' + i),
      );
  for (const key of placeKeys)
    if (!placeBuilt(c, key) && c.site?.key !== key && (key === viewed || !placeMissing(c, key).length))
      sign(
        'place-' + key,
        places[key].title,
        () => placeNeeds(p, key),
        placeAt(key),
        '',
        () => menu('city', undefined, undefined, 'place-' + key),
      );
}
export function drawMarkers(sim) {
  frame++;
  if (['land', 'city', 'shore'].includes(ui.mode) && !sim.highlight) saleSigns(sim);
  if (ui.mode === 'city' && sim.p.city.voyage) {
    const trip = sim.p.city.voyage;
    pin(
      'ship-clock',
      'work-clock',
      { x: -55, z: -31 },
      7.75,
      trip.type + ' · ' + durationText(trip.left),
    );
  }
  const site = sim.p.city.site;
  if (site && ['city', 'walk'].includes(ui.mode))
    pin('place-clock', 'work-clock', placeAt(site.key), 6, durationText(site.until - sim.now));
  if (ui.mode === 'walk' && !ui.walker.roof && !ui.walker.ride)
    for (const id of toVisit(sim.p)) {
      const at = doorstep(id);
      // Labels far down the street would only pile up on the horizon.
      if (Math.hypot(at.x - ui.walker.x, at.z - ui.walker.z) < 90)
        pin('door-' + id, 'work-clock visit', at, 2.4, sightName(id));
    }
  for (const sh of sim.shifts) {
    if (['city', 'walk'].includes(ui.mode)) break;
    const { s, v } = sh,
      list = works(s);
    for (const [n, w] of list.entries()) {
      const land = clearing(s),
        at = siteFor(w.job).at;
      const atTimer = land ? { x: v.x, z: v.z - 5.5 } : at;
      pin(
        'work-' + s.id + (n ? '-' + n : ''),
        'work-clock',
        atTimer,
        land ? 1.87 : 2.52,
        durationText(remaining(w, sim.now)),
        null,
      );
      const job = cleanupJob(s);
      if (job && ui.mode !== 'land' && s.id === ui.focus && !sim.highlight)
        pin(
          'clear-' + s.id,
          'clean-pin',
          siteFor(job).at,
          0.64,
          sim.cleaning ? '…' : job.starter ? job.name : '−25s',
          () => walkToJob(job),
          job.name,
        );
    }
    if (s.refill > 0 && ui.mode === 'follow' && ui.focus === s.id)
      pin(
        'supply-' + s.id,
        'supply-clock',
        { x: v.x, z: v.z - 6.54 },
        2.61,
        'Prep ' + Math.ceil(s.refill) + 's',
      );
    if (sim.highlight) continue;
    if (s.id === ui.focus && ui.mode === 'follow' && sim.guide?.point && !sim.goal)
      pin('action', 'action-arrow', sim.guide.point, 2.6, '', sim.guide.action, 'Walk to next task');
    if (
      s.id === ui.focus &&
      !sim.selected &&
      (isOpen(s) || !s.work) &&
      !(learningService(s) && ui.mode === 'follow') &&
      ['follow', 'dining', 'restaurant'].includes(ui.mode)
    ) {
      for (let i = 0; i < 6; i++) {
        if (!canPlace(s, i)) continue;
        const [x, z] = seatAt(v, i);
        const at = { x: v.x + x, z: v.z + z };
        if (
          ui.mode === 'follow' &&
          isOpen(s) &&
          Math.hypot(sim.player.x - at.x, sim.player.z - at.z) < 1.24
        )
          continue;
        pin(
          'add-' + s.id + '-' + i,
          !s.id && !isOpen(s) && !s.tables.some(Boolean) && i === 0
            ? 'add-pin suggest'
            : 'add-pin' + (locked(sim.p, s, 'table', i) ? ' locked' : ''),
          at,
          0.23,
          '',
          () => menu('item', s.id, null, { key: 'table', index: i }),
          'Add table ' + (i + 1),
        );
      }
      // The next stove and counter have a spot of their own to tap.
      if (isOpen(s) && s.server !== false && sim.p.orders >= stockFrom)
        for (const key of ['kitchen', 'counter']) {
          const next = plan(v)[key][s[key]];
          if (!next || restoring(s, key)) continue;
          pin(
            'next-' + key + s.id,
            'add-pin station' + (locked(sim.p, s, key) ? ' locked' : ''),
            { x: v.x + next[0], z: v.z + next[1] },
            0.23,
            '',
            () => menu('item', s.id, null, { key }),
            key === 'kitchen' ? 'Next stove' : 'Next billing counter',
          );
        }
    }
    if (
      !restoring(s, 'style') &&
      !restoring(s, 'counter') &&
      s.counter &&
      sim.p.till &&
      ui.mode !== 'land' &&
      s.id === ui.focus
    ) {
      pin(
        'till-' + s.id,
        'till-pin',
        { x: v.x + 8, z: v.z - 2.85 },
        2.04,
        compact(sim.p.till),
        () => collect(sim),
        'Collect shared till ' + compact(sim.p.till),
      );
    }
    if (s.campaign > 0 && ui.mode !== 'land')
      pin(
        'ads-' + s.id,
        'work-clock',
        { x: v.x, z: v.z + (s.id < 3 ? -12.5 : 12.5) },
        2.5,
        'Flyers ' + durationText(s.campaign),
      );
    for (const g of sh.guests) {
      if (g.vip && !['dining', 'land'].includes(ui.mode) && !['leave', 'washroom'].includes(g.stage))
        pin(
          'vip-' + g.id,
          'vip-pin' + (s.vipFirst ? ' priority' : ''),
          g,
          g.sitting ? 2.41 : 2.36,
          (s.vipFirst ? '★ ' : '') + 'VIP ×' + Number(g.rate.toFixed(2)),
          () => {
            s.vipFirst = !s.vipFirst;
            notify(s.vipFirst ? 'VIP priority enabled' : 'Normal queue restored');
          },
          'Toggle VIP priority for ' + v.name,
        );
      if (ui.mode !== 'land' && g.paid && sim.time - g.received < 1.45)
        pin('pay-' + g.id, 'pay-pin', g, 2.28 + (sim.time - g.received) * 0.62, '+₹' + g.paid);
    }
  }
  for (const [id, el] of pins)
    if (el.frame !== frame) {
      el.remove();
      pins.delete(id);
    }
}
