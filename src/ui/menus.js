import { firstAt } from '../content/layouts.js';
import { placeKeys } from '../content/town.js';
import { cityCentre } from '../content/districts.js';
import { coastKeys } from '../content/expansion.js';
import { levels, modes, quality, rate, applyQuality } from '../art/quality.js';
import { operations } from './city.js';
import { goalsPanel } from './goals.js';
import { sharePanel } from './share.js';
import { turnSky } from '../core/clock.js';
import { cityMap } from './minimap.js';
import { strollOpen } from '../core/engagement.js';
import { drawResult, result as speedResult, runTest } from './speedtest.js';
import { rideList, ride } from './street.js';
import { beginStroll } from '../sim/stroll.js';
import { shorePanel } from './shore.js';
import { itemPanel } from './items.js';
import { collect } from '../sim/shift.js';
import { clearing } from '../content/projects.js';
import { cleanupJob } from '../content/projects.js';
import { lesson, workList, roleLesson } from './training.js';
import { plotInProgress, isOpen, gridKeys } from '../content/opening.js';
import { help } from './guide.js';
import { $ } from '../art/engine.js';
import { runtime as state, interfaceState as ui } from '../core/session.js';
import { fresh, hasLead, level, project, quote, buy, sample } from '../core/economy.js';
import { store, resetSave } from '../core/persistence.js';
import { venues, spot } from '../content/venues.js';
import { refresh, walkToGrid, routeTo } from '../sim/shift.js';
import { upgrades, team, hr, expansion, report } from './business.js';
import { button, copy, notify, card, element, money, text } from './components.js';
import { audioOn, volumes, soundLevel, sounds, soundMix } from '../art/audio.js';

let live = [],
  tab = 'Dining',
  seat = 0,
  restore = null;
const titles = {
  goals: 'Goals',
  share: 'Share a picture',
  map: 'City map',
  city: 'City operations',
  shore: 'Beach & lodging',
  item: 'Site details',
  works: 'Work in progress',
  help: 'Player guide',
  build: 'Restaurant design',
  team: 'On shift',
  hr: 'People & skills',
  expand: 'Expand',
  progress: 'Business report',
  pause: 'Paused',
  sound: 'Sound levels',
  dev: 'Developer tests',
  bench: 'Speed test result',
  erase: 'Erase progress?',
};
export const updatePanel = () => live.forEach((fn) => fn());
export function close() {
  live = [];
  state.paused = false;
  $('#veil').hidden = true;
  ui.keys = {};
  ui.stick = [0, 0];
  $('#joystick').hidden = true;
  store(state);
}
// There is one owner. The street-level walker and the simulation player hand
// their position to each other, so changing the view never moves anyone.
export function follow() {
  const { player, grid } = state.sim,
    w = ui.walker;
  if (w && (ui.mode === 'walk' || ui.away) && grid) {
    // From the city, work on the property resumes at the nearest kerb.
    const at = grid.closest({ x: Math.max(-37, Math.min(37, w.x)), z: Math.min(40, w.z) });
    Object.assign(player, { x: at.x, z: at.z, angle: w.angle, path: null });
  }
  ui.away = false;
  ui.mode = 'follow';
  ui.tracked = null;
  ui.zoom = 1;
}
export function overview() {
  ui.mode = 'land';
  ui.pan = { x: 0, z: 16 };
  ui.wideZoom = 1;
}
export function target(pt, mode = 'inspect') {
  ui.mode = mode;
  ui.tracked = pt;
  ui.zoom = 1;
}
export function visit(id) {
  close();
  follow();
  ui.focus = id;
  if (clearing(state.sim.p.shops[id])) {
    target(venues[id], 'survey');
    return;
  }
  routeTo(state.sim, spot(venues[id], -2.5, -0.34));
}
// Hand the controls to the street-level owner. The cafés keep running.
export function stroll(from) {
  if (!strollOpen(state.sim.p)) return menu('goals');
  close();
  state.sim.goal = null;
  const at = ui.away ? ui.walker : state.sim.player;
  ui.walker = beginStroll(state.sim, from?.z ? from : { x: at.x, z: at.z, angle: at.angle });
  ui.away = true;
  ui.mode = 'walk';
  ui.tracked = null;
  ui.zoom = 1;
  notify('Left thumb walks · Right thumb looks');
}
// Back to the owner, wherever they are.
export function findPlayer() {
  if (ui.away && ui.mode !== 'walk') stroll();
  else follow();
}
function replace(p) {
  ui.away = false;
  ui.walker = null;
  state.restart(p);
  ui.focus = 0;
  follow();
}
function speedTest(host, name = 'City speed test', level) {
  return button(
    host,
    name,
    () => {
      $('#veil').hidden = true;
      runTest(level, () => menu(speedResult ? 'bench' : 'dev'));
    },
    'wide',
  );
}
function developer(host) {
  if (!state.sandbox) {
    copy(
      host,
      'Try any level, spend freely and run every restaurant. Tests use a temporary copy and leave your original progress intact.',
    );
    button(
      host,
      'Start test mode',
      () => {
        store(state);
        restore = state.progress;
        state.unlimited = state.sandbox = true;
        replace(JSON.parse(JSON.stringify(restore)));
        menu('dev');
      },
      'wide hot',
    );
    speedTest(host).id = 'speedTest';
    return;
  }
  button(
    host,
    'Master key · Unlock resort',
    () => {
      const estate = sample(30, true);
      estate.shops.forEach((s) => {
        s.tables.fill(4);
        s.orders = Math.max(140, s.orders);
        s.marketing = 1;
        s.campaign = 90;
        s.restroom = 1;
      });
      Object.assign(estate.shops[0], Object.fromEntries(coastKeys.map((k) => [k, 1])));
      estate.cards = ['manager', 'host', 'chef'];
      estate.night = !!state.progress.night;
      replace(estate);
      close();
      target({ x: 6, z: -23 }, 'shore');
    },
    'wide hot',
  ).id = 'unlockCoast';
  button(
    host,
    'Explore full city',
    () => {
      const p = sample(30, true);
      for (const s of p.shops) {
        s.orders = Math.max(140, s.orders);
        s.ceo = 1 + (s.id % 2);
      }
      Object.assign(p.city, {
        built: 6,
        places: Object.fromEntries(placeKeys.map((k) => [k, 1])),
        leads: [1, 2, 1, 2, 1, 2],
        crates: 16,
        spices: 8,
        imports: 4,
        exports: 6,
      });
      replace(p);
      close();
      target({ ...cityCentre(-1), site: -1 }, 'city');
    },
    'wide hot',
  ).id = 'unlockCity';
  button(host, 'Test beach construction', () => {
    const estate = sample(30, true);
    estate.shops.forEach((s) => {
      s.orders = Math.max(100, s.orders);
    });
    replace(estate);
    menu('shore', 0);
  });
  button(host, 'Free purchases · ' + (state.unlimited ? 'On' : 'Off'), () => {
    state.unlimited = !state.unlimited;
    menu('dev');
  });
  button(host, 'Add ₹100,000', () => {
    state.progress.cash += 100000;
    menu('dev');
  });
  const select = element(host, 'select', 'wide', '');
  select.setAttribute('aria-label', 'Test level');
  for (let n = 1; n <= 30; n++)
    select.add(new Option('Level ' + n, n, false, n === level(state.progress)));
  button(host, 'Load selected level', () => {
    replace(sample(+select.value));
    close();
  });
  button(
    host,
    'Full team and property',
    () => {
      replace(sample(30, true));
      close();
      overview();
    },
    'wide hot',
  );
  button(host, 'Start on vacant land', () => {
    replace(fresh());
    state.unlimited = false;
    close();
  });
  button(host, 'Test courier pickup', () => {
    replace(sample(9));
    state.sim.shifts[0].courier.time = 0.05;
    close();
    target(spot(venues[0], 8, -6));
  });
  speedTest(host).id = 'speedTest';
  button(host, 'Return to normal save', () => {
    state.sandbox = state.unlimited = false;
    replace(restore);
    restore = null;
    close();
  });
}
export function walkToJob(job) {
  const sim = state.sim;
  const valid =
    job.key === 'clean'
      ? cleanupJob(sim.p.shops[job.id])
      : project(sim.p, sim.p.shops[job.id], job.key, job.index);
  if (valid?.token !== job.token) return;

  ui.focus = job.id;
  close();
  if (job.key === 'clean') target(venues[job.id], 'survey');
  else if (ui.mode !== 'follow') follow();
  walkToGrid(sim, valid);
}
function startPlot(id) {
  const sim = state.sim;
  sim.selected = null;
  refresh(sim);
  close();
  follow();
  ui.focus = id;
  if (clearing(sim.p.shops[id])) target(venues[id], 'survey');
  else if (id) routeTo(sim, spot(venues[id], -2.5, -0.8));
  notify(venues[id].name + ' · Land purchased');
}
export function firstPurchase() {
  const p = state.progress;
  if (!p.shops.length && buy(p, null, 'land', 0, state.unlimited, state.sim.now)) startPlot(0);
}
export function menu(id, focus, section, item) {
  if (focus !== undefined) ui.focus = focus;

  if (section) {
    tab = section;
    seat = 0;
  }
  ui.keys = {};
  ui.stick = [0, 0];
  $('#joystick').hidden = true;
  const sim = state.sim,
    p = sim.p,
    s = p.shops[ui.focus] || p.shops[0],
    sh = sim.shifts[s?.id ?? 0],
    v = sh?.v ?? venues[0];
  if (id === 'shore' && !p.shops.length) id = 'expand';
  if (id === 'expand' && plotInProgress(p) && item === undefined) id = 'help';
  if (s && !isOpen(s) && s.work && ['build', 'team', 'hr'].includes(id)) id = 'works';
  const opening = s && !isOpen(s) && ['build', 'hr', 'team'].includes(id);
  const training = s?.lesson && !hasLead(p, s) && id === 'team';
  if (!s && !['help', 'pause', 'sound', 'dev', 'bench', 'erase', 'expand'].includes(id)) id = 'expand';
  const host = $('#content');
  live = [];
  host.replaceChildren();
  $('.panel').scrollTop = 0;
  text('heading', titles[id]);
  text(
    'subtitle',
    (state.sandbox ? 'Test · ' : '') + v.name + '  /  ' + (state.unlimited ? 'Free' : money(p.cash)),
  );
  state.paused = opening || id !== 'team';
  $('#veil').hidden = false;
  $('#veil').className = state.paused ? '' : 'live';
  $('#veil').classList.toggle('learning', p.orders < 9 && !ui.focus);
  function pay(key, i) {
    const q = quote(p, s, key, i);
    if (q.lock) {
      notify(q.lock);
      return;
    }
    if (gridKeys.includes(key)) {
      const job = project(p, s, key, i);
      if (
        job &&
        !state.unlimited &&
        !hasLead(p, s) &&
        p.cash < job.cost - (s.payments?.[job.token] || 0)
      ) {
        notify(p.till ? 'Collect the till first' : 'Serve more guests first');
        return;
      }
      if (job) walkToJob(job);
      return;
    }
    if (!buy(p, s, key, i, state.unlimited, sim.now)) {
      notify('Need ' + money(q.cost - p.cash) + ' more' + (p.till ? ' · Collect the till' : ''));
      return;
    }
    if (key === 'land') return startPlot(i);
    refresh(sim);
    store(state);
    menu(id, focus, section, item);
    notify(q.label + ' upgraded');
  }
  const tools = {
    walk: walkToJob,
    route: (pt) => {
      close();
      follow();
      routeTo(sim, pt);
    },
    showTables: () => {
      close();
      ui.focus = s.id;
      target(spot(v, 0, 5), 'dining');
    },
    stroll,
    collect: () => {
      collect(sim);
      close();
    },
    close,
    stop: () => {
      sim.selected = null;
      sim.goal = null;
      close();
    },
    host,
    s,
    p,
    sim,
    sh,
    tab,
    seat,
    pay,
    free: state.unlimited,
    live: (fn) => live.push(fn),
    go: (key, focus, section, item) => menu(key, focus, section, item),
    page: (name) => {
      tab = name;
      menu(id);
    },
    choose: (i) => menu('item', s.id, null, { key: 'table', index: i }),
    select: (i) => menu(id, i),
    land: () => {
      close();
      overview();
    },
    visit,
    skip: () => {
      delete s.lesson;
      s.role = 'Service';
      close();
    },
    role: (r) => {
      if (!hasLead(p, s)) s.role = r;
      if (training) {
        if (r === 'Stock') s.lesson = 'service';
        if (r === 'Service') {
          delete s.lesson;
          close();
          notify('Service assigned · Stock the counter');
          return;
        }
        store(state);
      }
      menu('team');
    },
    beachWalk: () => {
      close();
      follow();
      routeTo(state.sim, { x: 0, z: -13.6 });
    },
    watch: (what) => {
      close();
      if (what === 'beach') target({ x: 6, z: -23 }, 'shore');
      else if (what === 'room') target(spot(v, 0, 0), 'restaurant');
      else if (what === 'plot') target(spot(venues[p.shops.length], 0, 0), 'restaurant');
      else if (what === 'office') target(spot(v, -8, -6.46));
      else if (what === 'kitchen') target(firstAt(v, 'kitchen'), 'kitchen');
      else if (what?.view) target(what, what.view);
      else target(what, 'worker');
    },
  };
  if (id === 'city') operations(tools, item);
  else if (id === 'goals') goalsPanel(tools);
  else if (id === 'share') sharePanel(host);
  else if (id === 'map') {
    const sheet = element(host, 'canvas', 'city-map', '');
    sheet.setAttribute('role', 'img');
    sheet.setAttribute('aria-label', 'Plan of your cafés and districts');
    cityMap(sheet);
    copy(
      host,
      'The red arrow is you. Gold dots are places you have not visited today. Pale blocks are still for sale.',
    );
    button(host, 'Back to the street', close, 'wide hot');
    if (ui.mode === 'walk') {
      element(host, 'h3', '', 'Take a rickshaw · Free');
      const rides = element(host, 'div', 'rides', '');
      for (const [id, name] of rideList(p))
        button(rides, name, () => {
          close();
          ride(id);
        }).id = 'ride-' + id;
    }
  } else if (id === 'shore') shorePanel(tools);
  else if (id === 'item') itemPanel(tools, item);
  else if (opening) lesson(tools, id);
  else if (training) roleLesson(tools);
  else if (typeof STORE_BUILD === 'undefined' && id === 'bench') {
    drawResult(host);
    copy(
      host,
      'Take a screenshot of this page and send it. Thirty frames a second in every view is a pass.',
    );
    levels.forEach((l, i) => speedTest(host, 'Run again · ' + l.name + ' graphics', i));
    button(host, 'Done', close, 'wide hot');
  } else if (id === 'works') workList(tools);
  else if (id === 'pause') {
    button(
      host,
      p.night ? 'Skip to morning' : 'Skip to night',
      () => {
        turnSky(p);
        close();
      },
      'wide hot',
    ).id = 'nightMode';
    if (s && p.orders >= 3) button(host, 'City operations', () => menu('city')).id = 'openCity';
    if (s) button(host, 'Beach & lodging', () => menu('shore', 0));
    if (s) button(host, 'Share a picture', () => menu('share')).id = 'openShare';
    card(
      host,
      'Sound',
      p.sound ? 'On' : 'Off',
      'Change',
      () => {
        p.sound = !p.sound;
        audioOn();
        menu('pause');
      },
      'next',
    );
    card(
      host,
      'Environment sound',
      p.sound ? volumes[soundLevel(p)] : 'Sound is off',
      'Change',
      () => {
        // Choosing a level also turns the sound on.
        if (p.sound) p.music = (soundLevel(p) + 2) % 3;
        else {
          p.sound = true;
          if (!soundLevel(p)) p.music = 2;
        }
        audioOn();
        menu('pause');
      },
      'next',
    ).id = 'soundLevel';
    const speed = card(
      host,
      'Graphics',
      '',
      modes[p.graphics || 0],
      () => {
        p.graphics = ((p.graphics || 0) + 1) % modes.length;
        applyQuality();
        menu('pause');
      },
      'next',
    );
    speed.id = 'graphics';
    speed.querySelector('p').textContent =
      (p.graphics ? '' : 'Now ' + quality().name + ' · ') + rate() + ' frames a second';
    button(host, 'Sound levels', () => menu('sound')).id = 'soundMix';
    button(host, 'Player guide', () => menu('help'));
    // The store build defines STORE_BUILD, so everything for testers is left out.
    if (typeof STORE_BUILD === 'undefined')
      button(host, 'Master key · Tester controls', () => menu('dev')).id = 'masterKey';

    if (!state.sandbox) button(host, 'Erase local progress', () => menu('erase'), 'wide danger');
    copy(
      host,
      'Tawa Courtyard 0.28 · Local save. Original procedural models and audio. Three.js r160 © three.js authors, MIT. See THREE-LICENSE.txt.',
    );
    button(host, 'Resume', close, 'wide hot');
  } else if (id === 'sound') {
    copy(host, 'Sounds also fade as you move away from the sea, the cafés and the roads.');
    for (const [key, [name, about]] of Object.entries(sounds)) {
      const row = element(host, 'label', 'mix');
      element(row, 'b', '', name);
      element(row, 'small', '', about);
      const range = element(row, 'input', '');
      Object.assign(range, { type: 'range', min: 0, max: 100, step: 5, value: soundMix(p, key) * 100 });
      range.id = 'mix-' + key;
      range.setAttribute('aria-label', name);
      range.oninput = () => {
        (p.mix ??= {})[key] = range.value / 100;
        $('#resetMix').disabled = false;
        audioOn();
      };
    }
    const reset = button(host, 'Reset levels', () => {
      delete p.mix;
      menu('sound');
    });
    reset.id = 'resetMix';
    reset.disabled = !p.mix;
    button(host, 'Done', () => menu('pause'), 'wide hot');
  } else if (id === 'erase') {
    copy(host, 'This permanently clears this property and older local saves on this device.');
    button(
      host,
      'Delete permanently',
      () => {
        replace(resetSave());
        close();
      },
      'wide danger',
    );
    button(host, 'Cancel', close, 'wide hot');
  } else if (typeof STORE_BUILD === 'undefined' && id === 'dev') developer(host);
  else ({ help, team, hr, build: upgrades, expand: expansion, progress: report })[id](tools, item);
  updatePanel();
}
