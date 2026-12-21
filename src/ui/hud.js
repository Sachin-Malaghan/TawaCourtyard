import { cafeLevel } from '../content/expansion.js';
import { objective } from './objectives.js';
import { isOpen, milestones, learningService } from '../content/opening.js';
import { originOf, venues } from '../content/venues.js';
import { $ } from '../art/engine.js';
import { interfaceState as ui, runtime as state } from '../core/session.js';
import { waiting, goalsOpen, strollOpen } from '../core/engagement.js';
import { stroll, menu, close, updatePanel, firstPurchase } from './menus.js';
import { icon, text, html, money, compact, notify } from './components.js';
import { collect } from '../sim/shift.js';
let action;
let lastInput = 0;
export function wireHUD() {
  for (const event of ['pointerdown', 'pointermove', 'keydown', 'wheel'])
    document.addEventListener(
      event,
      () => {
        lastInput = state.sim?.time || 0;
      },
      { passive: true },
    );

  for (const [id, ic, title] of [
    ['build', 'build', 'Build'],
    ['expand', 'open', 'Expand'],
    ['hr', 'hr', 'HR & skills'],
    ['pause', 'pause', ''],
    ['team', 'team', 'Team'],
    ['progress', 'chart', 'Sales'],
    ['goals', 'goals', 'Goals<b id="goalCount"></b>'],
    ['test', null, 'Test'],
  ]) {
    html(id, (ic ? icon(ic) : '') + title);
    $('#' + id).onclick = () =>
      menu(id === 'test' ? 'dev' : id, undefined, id === 'build' ? 'Dining' : undefined);
  }
  html(
    'budget',
    milestones
      .map(
        ([, , price], i) =>
          '<span>' +
          icon(['open', 'table', 'kitchen'][i]) +
          ['Counter', 'Table', 'Cook'][i] +
          ' <strong>' +
          money(price) +
          '</strong></span>',
      )
      .join(''),
  );
  html('walk', icon('walk') + 'Walk');
  $('#walk').onclick = stroll;
  html(
    'return',
    '<i>' +
      icon('walk') +
      '</i><span><strong>Back to player</strong><small>Tap, or drag to walk</small></span>',
  );
  $('#deal').onclick = firstPurchase;
  html('dismiss', icon('close'));
  $('#dismiss').onclick = close;
  $('#goal').onclick = () => action?.();
  $('#collect').onclick = () => {
    if (state.progress.till) collect(state.sim);
    else notify('No payments waiting');
  };
}
export function hud(sim) {
  const p = sim.p,
    v = originOf(sim.player.x, sim.player.z);
  if (ui.mode === 'follow' && v && sim.shifts[v.id] && $('#veil').hidden) ui.focus = v.id;
  const s = p.shops[ui.focus] ?? p.shops[0];
  $('#hud').classList.toggle('start', !s);
  $('#intro').hidden = !!s;
  $('#guide').hidden = $('#chips').hidden = !s;
  $('#test').hidden = !state.sandbox;
  $('#extras').hidden = !s || !goalsOpen(p);
  if (!s) {
    text('location', 'Tawa Courtyard');
    text('stage', (state.sandbox ? 'TEST · ' : '') + 'NEW BUSINESS');
    text('balance', state.unlimited ? '₹ ∞' : money(p.cash));
    text('introStep', 'Your first café');
    text('introName', 'Buy your first plot');
    text(
      'introNote',
      'Rupees ₹ are game money, earned by serving guests. Your remaining ₹150 covers the three opening steps.',
    );
    text('deal', 'Buy land · ' + (state.unlimited ? 'Free' : money(350)));
    return;
  }
  text(
    'stage',
    (state.sandbox ? 'TEST · ' : '') +
      (isOpen(s)
        ? venues[s.id].dish + (s.server ? ' · Café ' + cafeLevel(s) : '')
        : 'Preparing to open'),
  );
  const coastal = ['shore', 'resort'].includes(ui.mode);
  if (coastal)
    text(
      'stage',
      (state.sandbox ? 'Test · ' : '') + (p.shops[0]?.beach ? 'Beach & lodging' : 'Coastal preview'),
    );
  if (ui.mode === 'city')
    text('stage', p.city.leads.length + Object.keys(p.city.places || {}).length + ' / 14 PLACES OPEN');
  text(
    'location',
    ui.mode === 'walk'
      ? 'Tawa City'
      : ui.mode === 'city'
        ? ui.tracked.site === 2
          ? 'West Port'
          : ui.tracked.site === -2
            ? 'Head office'
            : 'Tawa City'
        : coastal
          ? 'Seafront'
          : ui.mode === 'land'
            ? 'Tawa Courtyard'
            : venues[s.id].name,
  );
  if (ui.mode === 'walk') text('stage', 'STREET VIEW');
  const ready = waiting(p);
  text('goalCount', ready ? String(ready) : '');
  $('#goals').classList.toggle('hot', !!ready);
  $('#walk').hidden = !strollOpen(p) || ui.mode === 'walk';
  text('balance', state.unlimited ? '₹ ∞' : compact(p.cash));
  html('collect', icon('cash') + 'Collect ' + compact(p.till));
  $('#collect').classList.toggle('hot', !!p.till);
  html(
    'land',
    icon(ui.mode === 'follow' ? 'plot' : 'focus') + (ui.mode === 'follow' ? 'Land' : 'Player'),
  );
  $('#return').hidden = ui.mode === 'follow';
  $('#test').hidden = !state.sandbox;
  const { label, hint, tip, action: fn, tab, cta } = objective(sim, s);
  for (const id of ['build', 'team', 'hr', 'expand', 'progress', 'collect'])
    $('#' + id).classList.toggle('coach', tab === id);
  text('tip', tip || '');
  if (sim.time < lastInput || sim.goal || sim.highlight || !$('#veil').hidden) lastInput = sim.time;
  const nudge = !!fn && sim.time - lastInput > 14 && ui.mode === 'follow' && !Math.hypot(...sim.stick);
  $('#goal').classList.toggle('nudge', nudge);
  text('label', nudge ? 'Next step · Tap here' : label);
  text('hint', hint);
  action = fn;
  const early = p.orders < 9 && !s.id;
  $('#hud').classList.toggle('learning', early);
  const setup = !s.id && s.soloOpening && !isOpen(s);
  const learning = setup || learningService(s);
  $('#hud').classList.toggle('starter', !!learning && ui.mode !== 'land');
  $('#hud').classList.toggle('setup', !!setup && ui.mode !== 'land');
  const verb =
    cta ??
    ({ hr: 'HR & skills', collect: 'Collect', team: 'Team', build: 'Build' }[tab] ||
      (fn?.point ? 'Go' : 'Open'));
  text('nextAction', fn ? (early || nudge ? verb : '›') : '');
  $('#goal').disabled = !fn;
  const count = setup ? s.step : s.selfServed;
  const track = $('#steps');
  track.hidden = !learning || s.work?.job.key === 'land';
  if (!track.hidden)
    for (const [i, part] of Array.from(track.children).entries()) {
      part.classList.toggle('done', i < count);
      part.classList.toggle('current', i === count);
    }
  sim.guide =
    (early || nudge) && ui.mode === 'follow' && !sim.selected ? { action: fn, point: fn?.point } : null;
  updatePanel();
}
