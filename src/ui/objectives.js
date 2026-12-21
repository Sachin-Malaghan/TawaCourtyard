import { lowStock, reorders, packPrice, packs, food } from '../core/pantry.js';
import { districts, activeSite, portOpen } from '../content/districts.js';
import { club } from '../core/engagement.js';
import { ownsCard } from '../core/rewards.js';
import { nextLesson } from './training.js';
import { chores, cleanupJob, clearing, workLabel } from '../content/projects.js';
import { isOpen, plotInProgress, balanceDue, openingPlan, helperOrders } from '../content/opening.js';
import { goals, gate, landPrice, level, quote, hasLead, passCap, project } from '../core/economy.js';
import { ordersLeft } from '../core/revenue.js';
import { venues, spot, skillCourses } from '../content/venues.js';
import { firstAt } from '../content/layouts.js';
import { nearSeat } from '../sim/team.js';
import { routeTo, collect } from '../sim/shift.js';
import { onSite } from '../sim/construction.js';
import { interfaceState as ui, runtime } from '../core/session.js';
import { money } from './components.js';
import { menu, visit, walkToJob, follow, target } from './menus.js';

const instruction = (label, hint, tip, action, tab, cta) => ({ label, hint, tip, action, tab, cta });
const showTables = (v) => () => {
  ui.focus = v.id;
  target(spot(v, 0, 5), 'dining');
};
const go = (sim, pt, point = pt) =>
  Object.assign(
    () => {
      follow();
      routeTo(sim, pt);
    },
    { point },
  );
const takeSales = (sim) =>
  instruction(
    'Shared till',
    'Tap Collect for ' + money(sim.p.till),
    'Spend these earnings at any restaurant.',
    () => collect(sim),
    'collect',
  );
function opening(sim, s) {
  const v = venues[s.id];
  if (s.work) {
    const task = cleanupJob(s);
    if (task) {
      const active = !!sim.cleaning;
      if (task.starter)
        return instruction(
          'Your first plot',
          active ? 'The crew is clearing your plot…' : 'Clear the land for free',
          active
            ? 'Next, build your billing counter.'
            : 'Tap Finish free to skip the wait. Your cash is safe.',
          active ? null : () => walkToJob(task),
          null,
          active ? '' : task.name,
        );
      return instruction(
        'Clear the plot · ' + (task.index + 1) + ' of ' + chores.length,
        active ? 'Crew working…' : 'Tap the gold −25s marker',
        active
          ? 'Your owner waits outside until it is safe.'
          : task.name + ' to finish sooner. You can also wait.',
        () => walkToJob(task),
      );
    }
    const next = openingPlan(s)[s.step + (clearing(s) ? 0 : 1)]?.[3] || 'First shift';
    if (!s.id && s.soloOpening)
      return instruction(
        'Opening · ' + (s.step + 1) + ' of ' + openingPlan(s).length,
        workLabel(s.work) + '…',
        'No need to tap. Next up · ' + next,
        null,
      );
    return instruction(
      workLabel(s.work),
      clearing(s) ? 'Let the crew finish clearing' : 'Wait for the ' + s.work.job.name.toLowerCase(),
      sim.p.shops.length > 1 ? 'Tap here to visit your first restaurant.' : 'Next up · ' + next,
      sim.p.shops.length > 1 ? () => visit(0) : () => menu('works'),
    );
  }
  const { job, tab, label } = nextLesson(s);
  const step = 'Opening · ' + (s.step + 1) + ' of ' + openingPlan(s).length;
  if (job.key === 'table')
    return instruction(
      step,
      'Place your ' + job.name.toLowerCase(),
      'Tap a dotted spot or use the suggested spot.',
      () => menu('item', s.id, null, { key: 'table', index: job.index }),
      null,
      'Choose',
    );
  if (s.soloOpening) {
    const cook = job.key === 'cook';
    return instruction(
      step,
      cook ? 'Hire your cook' : 'Build your billing counter',
      cook
        ? 'Open HR & skills, then tap Hire a cook.'
        : 'Tap Build, then Build counter. The stove and sink come with it.',
      () => menu(tab, s.id),
      tab,
      label,
    );
  }
  const tips = [
    'Choose Walk to grid to place the stove.',
    'Build the counter for your cooked meals.',
    '',
    '',
    'Your team needs a place for used plates.',
    'Choose Hire a cook. The cook stays at the stove.',
    'Choose Hire to start serving customers.',
  ];
  return instruction(step, 'Tap ' + label + ' · ' + job.title, tips[s.step], () => menu(tab, s.id), tab);
}
// The opening shift stays actionable across saves, even if a guest has just left.
function firstShift(sim, sh) {
  const { s, v } = sh,
    p = sim.p;
  const label = 'Serve guests · ' + Math.min(s.selfServed, helperOrders) + ' / ' + helperOrders;
  const walk = (hint, tip, point, at, cta = 'Go') =>
    instruction(label, hint, tip, go(sim, point, at), null, cta);
  if (s.id === 0 && s.selfServed && p.till)
    return instruction(
      label,
      'Collect ' + money(p.till) + ' for your work',
      s.selfServed < helperOrders
        ? 'Save your earnings to hire Mina after 3 orders.'
        : 'Move the sale to your wallet to hire Mina.',
      () => collect(sim),
      'collect',
      'Collect',
    );
  const guest = sh.guests.find((g) => g.stage === 'wait');
  const atCounter = firstAt(v, 'counter', -1.26);
  if (p.bag.includes(-1))
    return walk(
      'Return the plate to the sink',
      'Tap here to wash up for the next guest.',
      spot(v, -8, -1.36),
      spot(v, -8, -2.85),
      'Wash',
    );
  if (p.bag.includes(s.id)) {
    if (p.plated !== s.id)
      return walk(
        'Stock the billing counter',
        'Tap Stock to leave the meal at the counter.',
        atCounter,
        firstAt(v, 'counter'),
        'Stock',
      );
    if (guest)
      return walk(
        'Serve table ' + (guest.seat + 1),
        'Tap Serve to bring the meal to your guest.',
        nearSeat(v, guest.seat),
        guest,
        'Serve',
      );
    return walk(
      'Wait for a guest to sit down',
      'Keep the plated meal ready.',
      atCounter,
      firstAt(v, 'counter'),
    );
  }
  const hire = project(p, s, 'server');
  if (hire && (runtime.unlimited || p.cash >= balanceDue(s, hire)))
    return instruction(
      'First helper',
      'Tap HR & skills · Hire server',
      'Your server will deliver meals and clear tables.',
      () => menu('hr', s.id),
      'hr',
    );
  if (
    p.till &&
    ((hire && p.cash + p.till >= balanceDue(s, hire)) || sh.guests.some((g) => g.stage === 'eat'))
  )
    return takeSales(sim);
  const dirty = s.dirty.findIndex(Boolean);
  if (dirty >= 0)
    return walk('Clear table ' + (dirty + 1), 'Tap here to pick up the used plate.', nearSeat(v, dirty));
  if (s.stock)
    return walk(
      guest ? 'Pick up the plated meal' : 'Wait at the counter',
      'Your character picks up the meal here once a guest sits down.',
      atCounter,
      firstAt(v, 'counter'),
    );
  const eating = sh.guests.find((g) => g.stage === 'eat');
  if (eating)
    return walk(
      'Wait for your guest to finish',
      'Stay by the table to pick up the used plate.',
      nearSeat(v, eating.seat),
    );
  return walk(
    s.ready ? 'Pick up ' + v.dish : 'Go to the stove',
    'Tap Go. Your character walks to the stove and takes a meal.',
    firstAt(v, 'kitchen', 1.26),
    firstAt(v, 'kitchen'),
  );
}
function growth(sim, s) {
  const p = sim.p,
    lv = level(p),
    next = venues[p.shops.length],
    waiting = plotInProgress(p);
  if (waiting)
    return instruction(
      venues[waiting.id].name,
      'Return to the new plot',
      'Tap here to check on the opening.',
      () => visit(waiting.id),
    );
  if (!next && p.shops.some((site) => !site.ceo))
    return instruction(
      'Founder’s office',
      'Complete your CEO team',
      'Review each remaining business.',
      () => menu('city'),
      'expand',
    );
  if (!next)
    return instruction(
      'Six restaurants open',
      'Explore the beach',
      'Open seating, pool and cottages await.',
      () => menu('shore', 0),
      'expand',
    );
  const prev = p.shops[next.id - 1],
    v = venues[prev.id];
  const label = 'Unlock plot 0' + (next.id + 1);
  if (prev.work && !isOpen(prev))
    return instruction(v.name, 'Work in progress', 'Tap to view this restaurant.', () => {
      ui.focus = prev.id;
      target(v, 'restaurant');
    });
  const action = goals(p, next.id).find(([title, n, max]) => n < max);
  if (action) {
    const [title, n, max, tab] = action;
    if (s.id !== prev.id)
      return instruction(label, 'Go to ' + v.name, 'Tap here to work on the next requirement.', () =>
        visit(prev.id),
      );
    if (title === 'Tables') {
      const job = project(p, prev, 'table', prev.tables.indexOf(0));
      if (job && p.cash < balanceDue(prev, job) && p.till) return takeSales(sim);
      if (job && !runtime.unlimited && p.cash < balanceDue(prev, job))
        return instruction(
          label + ' · ' + n + '/' + max + ' tables',
          'Earn ' + money(balanceDue(prev, job) - p.cash) + ' for the next table',
          'Serve guests yourself for a 12% tip. Tap to see sales.',
          () => menu('progress'),
          'progress',
        );
      return instruction(
        label + ' · ' + n + '/' + max + ' tables',
        'Tap a dotted spot to add a table',
        'Tap here to see every open spot at ' + v.name + '.',
        showTables(v),
      );
    }
    if (title === 'Café level')
      return instruction(
        label,
        'Grow this café to level 3',
        'Build three tables and staff a second stove.',
        () => menu('build', prev.id),
        'build',
      );
    if (title === 'Orders served')
      return instruction(
        label,
        'Serve ' + (max - n) + ' more orders here',
        'Keep food on the counter. Tap to see the team.',
        () => menu('team', prev.id),
        'team',
      );
    if (tab === 'hr')
      return instruction(
        label,
        'Hire ' +
          (title === 'HR officer' ? 'an HR officer' : title === 'Server' ? 'a server' : 'a manager') +
          ' at ' +
          v.name,
        'Tap HR & skills to recruit.',
        () => menu('hr', prev.id),
        'hr',
      );
    const cook = prev.kitchen > prev.cooks && title === 'Staffed stoves';
    const name = {
      'Staffed stoves': 'Build a stove',
      Counters: 'Build a counter',
      'Interior rank': 'Upgrade the interior',
    }[title];
    return instruction(
      label + ' · ' + n + '/' + max,
      cook ? 'Hire a cook' : name,
      'Tap here to open ' + (cook ? 'HR & skills' : 'Build · ' + tab) + '.',
      () => menu(cook ? 'hr' : 'build', prev.id, tab),
      cook ? 'hr' : 'build',
    );
  }
  if (!prev.ceo)
    return instruction(
      label,
      'Appoint a CEO for ' + v.name,
      'Choose who runs this café for you.',
      () => menu('city', undefined, undefined, prev.id),
      'expand',
    );
  if (p.skill < next.skill && skillCourses[p.skill]?.[1] <= lv) {
    if (p.till && p.cash < quote(p, s, 'skill').cost) return takeSales(sim);
    return instruction(
      label,
      'Take the ' + skillCourses[p.skill][0] + ' course',
      'Tap HR & skills to train the company.',
      () => menu('hr', s.id),
      'hr',
    );
  }
  if (gate(p, next.id))
    return instruction(
      label,
      gate(p, next.id),
      'Tap Expand to see the remaining goals.',
      () => menu('expand'),
      'expand',
    );
  const price = landPrice(p, next).land;
  if (p.till && p.cash < price) return takeSales(sim);
  return instruction(
    label,
    p.cash < price ? 'Earn ' + money(price - p.cash) + ' more' : 'Buy your next plot',
    'Tap Expand to review the land purchase.',
    () => menu('expand'),
    'expand',
  );
}
export function objective(sim, s) {
  const { p } = sim,
    v = venues[s.id],
    sh = sim.shifts[s.id];
  const job = sim.selected;
  if (job && ui.mode === 'follow') {
    if (!runtime.unlimited && !p.cash && p.till) return takeSales(sim);
    const empty = !runtime.unlimited && !p.cash;
    if (!empty && job.step !== undefined && !job.id && s.soloOpening) {
      const paying = onSite(sim, job) && !sim.goal && !Math.hypot(...sim.stick);
      const busy = paying || sim.goal;
      return instruction(
        job.title,
        paying
          ? 'Paying automatically…'
          : busy
            ? 'Walking to the gold spot…'
            : 'Return to the gold spot',
        busy
          ? 'Let your character finish. No need to steer.'
          : 'Tap Resume to finish paying. Your progress is saved.',
        busy ? null : () => walkToJob(job),
        null,
        busy ? '' : 'Resume',
      );
    }
    return instruction(
      job.title,
      empty
        ? 'Earn more to finish this grid'
        : onSite(sim, job)
          ? 'Stand still on the gold grid'
          : sim.goal
            ? 'Walking to the gold grid…'
            : 'Tap here to walk to the grid',
      empty ? 'Collect sales at an open restaurant.' : 'Step away to pause. Payments are saved.',
      () => walkToJob(job),
    );
  }
  if (ui.mode === 'walk') {
    const left = p.city.leads.length - club(p).seen.length;
    return instruction(
      'Street view',
      left > 0
        ? 'Visit ' + left + ' more district' + (left > 1 ? 's' : '')
        : 'All districts visited today',
      'Follow the gold dots on the map. Tap here to return to your café.',
      follow,
      null,
      'Return',
    );
  }
  if (['shore', 'resort'].includes(ui.mode))
    return instruction(
      'Seafront',
      'Beach & lodging',
      p.shops[0]?.beach
        ? 'See your bookings and build on the shore.'
        : 'Grow six staffed cafés to level 3 to lease the beach.',
      () => menu('shore', 0),
    );
  if (ui.mode === 'city') {
    const c = p.city,
      port = ui.tracked.site === 2 && portOpen(c),
      lead = c.built > c.leads.length;
    return instruction(
      port ? 'Cargo terminal' : 'Founder’s office',
      port
        ? c.voyage
          ? c.voyage.type + ' · ' + Math.ceil(c.voyage.left) + 's left'
          : 'Import & export'
        : lead
          ? 'Choose CEO · ' + districts[c.built - 1].title
          : 'City operations',
      'Drag to pan. Tap here to manage businesses.',
      () => menu('city', undefined, undefined, port ? 'trade' : lead ? 6 + activeSite(c) : undefined),
    );
  }
  if (ui.mode === 'land')
    return instruction(
      'Property view',
      'Tap any plot to view or unlock it',
      'Signs show what each locked plot still needs.',
      () => menu('expand'),
      'expand',
    );
  if (!isOpen(s)) return opening(sim, s);
  if (
    ui.mode === 'follow' &&
    s.server &&
    !s.manager &&
    p.orders >= 5 &&
    !ownsCard(p, 'manager') &&
    !s.lesson
  )
    return instruction(
      'Free gift',
      'Unlock your manager',
      'Tap HR & skills and open the Manager gift.',
      () => menu('hr', s.id),
      'hr',
      'Open HR',
    );
  if (ui.mode === 'dining')
    return instruction(
      'Dining area',
      'Tap a dotted spot or an existing table',
      'Tap here to return to your player.',
      follow,
    );
  if (ui.mode !== 'follow')
    return instruction(
      'Inspecting · ' + v.name,
      'Tap here to walk to this restaurant',
      'Or tap Back to player to return.',
      () => visit(s.id),
    );
  if (s.server === false && (!p.bag.length || p.bag.includes(-1) || p.bag.includes(s.id)))
    return firstShift(sim, sh);
  if (s.lesson && !hasLead(p, s))
    return instruction(
      'Team training',
      'Tap Team · Choose ' + (s.lesson === 'stock' ? 'Stock' : 'Service'),
      s.lesson === 'stock'
        ? 'Teach your server to stock the counter.'
        : 'Switch your server to delivering meals.',
      () => menu('team', s.id),
      'team',
    );
  if (p.bag.includes(-1))
    return instruction(
      'Used plates',
      'Take plates to the wash station',
      'Tap here to return the dishes.',
      go(sim, spot(v, -8, -1.36)),
    );
  if (p.bag.length) {
    const id = p.bag[0],
      other = venues[id],
      g = sim.shifts[id].guests.find((o) => o.stage === 'wait');
    if (p.shops[id].server === false) return firstShift(sim, sim.shifts[id]);
    if (p.shops[id].stock >= passCap(p.shops[id]) && g)
      return instruction(
        'Guest waiting',
        'Serve table ' + (g.seat + 1),
        'Tap here to deliver the meal.',
        go(sim, nearSeat(other, g.seat)),
      );
    return instruction(
      'Carrying · ' + other.dish,
      'Stock the counter at ' + other.name,
      'Tap here to walk over and drop off the food.',
      go(sim, firstAt(other, 'counter', -1.26)),
    );
  }
  if (lowStock(p, s) && !reorders(s)) {
    if (runtime.unlimited || p.cash >= packPrice(p, s, packs[0]))
      return instruction(
        food(s) ? 'Stock is low · ' + food(s) + ' left' : 'Pantry empty · Slow cooking',
        'Buy ingredients for ' + v.name,
        'Tap here to order. Every meal uses one portion.',
        () => menu('build', s.id, 'Stock'),
        'build',
        'Order',
      );
    if (p.till) return takeSales(sim);
  }
  for (const key of ['manager', 'cook', 'hr']) {
    const hire = project(p, s, key);
    if (!hire) continue;
    if (!runtime.unlimited && p.cash < balanceDue(s, hire)) {
      if (p.till) return takeSales(sim);
      continue;
    }
    const role = { manager: 'a manager', cook: 'a cook', hr: 'an HR officer' }[key];
    return instruction(
      'Grow your team',
      'Hire ' + role,
      'Tap HR & skills, then select ' + role + '.',
      () => menu('hr', s.id),
      'hr',
    );
  }
  if (!hasLead(p, s)) {
    if (s.role !== 'Service')
      return instruction(
        'Team · ' + sh.workers[0].name,
        'Change the duty to Service',
        'Tap Team to assign serving and clearing.',
        () => menu('team', s.id),
        'team',
      );
    if (p.till) return takeSales(sim);
    if (s.stock < 2 && s.ready)
      return instruction(
        'Kitchen · ' + s.ready + ' ready',
        'Pick up ' + v.dish,
        'Tap here to walk to the stove and collect meals.',
        go(sim, firstAt(v, 'kitchen', 1.26)),
      );
    if (!s.stock)
      return instruction(
        'Kitchen',
        'Your cook is preparing food',
        'Tap here to wait beside the stove.',
        go(sim, firstAt(v, 'kitchen', 1.26)),
      );
    const n = ordersLeft(p, 3);
    return instruction(
      'Service · ' + s.stock + ' stocked',
      'Let ' + sh.workers[0].name + ' serve the guests',
      n
        ? n + ' more orders unlock a manager. Tap to watch.'
        : 'Save ' + money(quote(p, s, 'manager').cost) + ' to hire a manager.',
      () => menu('team', s.id),
      'team',
    );
  }
  return growth(sim, s);
}
