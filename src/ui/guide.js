import { nextLesson } from './training.js';
import { openingStep, openingPlan, plotInProgress, learningService } from '../content/opening.js';
import { venues } from '../content/venues.js';
import { button, element, bar, copy, card } from './components.js';

function checklist(m, s) {
  const { host } = m,
    job = openingStep(s);
  bar(host, venues[s.id].name + ' · Opening', s.step, openingPlan(s).length);
  const { label, tab } = nextLesson(s);
  if (s.work?.job.key === 'land' && s.id === 0 && s.soloOpening) {
    copy(
      host,
      'Your first cleanup is free. Tap Finish free on the plot or at the bottom. After that, build the counter.',
    );
    button(host, 'Back to the plot', m.close, 'wide hot');
  } else if (s.work) button(host, 'View work in progress', () => m.go('works'), 'wide hot');
  else {
    copy(
      host,
      job.key === 'table'
        ? 'Tap a dotted rectangle to choose a table spot.'
        : 'Open ' +
            label +
            ' and choose ' +
            job.name.toLowerCase() +
            '. Your character walks over and pays automatically.',
    );
    if (job.key === 'table') button(host, 'Show table positions', m.showTables, 'wide hot');
    else button(host, 'Open ' + label, () => m.go(tab, s.id), 'wide hot');
  }
  for (let i = 0; i < openingPlan(s).length; i++) {
    const item = openingStep(s, i),
      done = i < s.step,
      active = i === s.step;
    const row = element(host, 'div', 'milestone' + (active ? ' now' : ''), '');
    element(row, 'b', '', done ? '✓' : i + 1);
    element(row, 'span', '', item.title);
    element(row, 'strong', '', done ? 'Done' : active ? 'Next' : '');
  }
  copy(
    host,
    job.help +
      (s.soloOpening
        ? ' Guests arrive after you hire the cook.'
        : ' Guests arrive after you hire a server.'),
  );
}
export function help(m) {
  const { host, sim, p } = m,
    site = plotInProgress(p);
  if (sim.selected && sim.selected.step === undefined) {
    const job = sim.selected;
    card(host, job.title, job.help, 'Walk', () => m.walk(job), 'build', true);
    button(host, 'Pause this project', m.stop);
    copy(host, 'Select it again in Build or HR & skills to finish paying.');
  }
  if (site) checklist(m, site);
  if (learningService(m.s)) {
    element(host, 'small', '', 'Your first three orders');
    element(host, 'h2', '', m.s.selfServed + ' of 3 served');
    copy(
      host,
      'Your guests will wait while you learn. Tap the gold action at the bottom to walk to each stop.',
    );
    copy(
      host,
      'Stove → billing counter → guest → Collect → sink. After three meals, hire Mina in HR & skills.',
    );
    button(host, 'Return to my shift', m.close, 'wide hot');
  }
  if (learningService(m.s) || (site?.soloOpening && !site.id)) {
    copy(
      host,
      'To move yourself, tap the floor or drag. Pinch to zoom. Twist two fingers or press Q and E to orbit. Press R to reset the angle. Tap the current task to get back on track.',
    );
    return;
  }
  if (m.s?.lesson) button(host, 'Practise assigning duties', () => m.go('team', m.s.id), 'wide hot');
  if (!p.shops.length) {
    copy(
      host,
      'Buy land for ₹350. Spend ₹55 on a counter with stove and sink, ₹50 on a table and ₹45 on a cook. Serve three guests to earn your first helper.',
    );
    button(host, 'View first plot', () => m.go('expand'), 'wide hot');
  }
  element(host, 'small', '', 'What do I do next?');
  copy(
    host,
    'Tap the bottom task to act on it. A gold outline marks the button to use. Tap Finish free to clear the first plot. Later plots have −25s cleanup tasks. The clock sits over the work.',
  );
  copy(
    host,
    'Tap a dotted table spot for the table price and time. Tap a built table to inspect it or upgrade it. In Land view, tap your restaurant for its details.',
  );
  element(host, 'small', '', 'Movement');
  copy(
    host,
    'Tap a destination or drag to steer. Pinch to zoom. Land shows the whole property. From any other view, tap the gold Back to player button, or drag it to return and walk straight away. On a keyboard, use WASD or the arrow keys. After a hire or build, the camera shows what changed and returns automatically. Tap the check mark to return sooner.',
  );
  element(host, 'small', '', 'Your first shift');
  copy(
    host,
    'Tap the arrows or the bottom task. Take food from the stove to the counter. When a guest sits down, pick up the plated order at the counter. Deliver it to the table, tap Collect, then return used plates to the sink.',
  );
  copy(
    host,
    'Rupees ₹ here are game money. No real money is used. Tap Collect to move sales from every restaurant into your wallet. Choose a dotted spot for another table and stand there to pay. A new stove needs its own cook.',
  );
  element(host, 'small', '', 'Growing the team');
  copy(
    host,
    'Serve three guests yourself at each new restaurant. Use HR & skills to hire a server from your earnings. Choose Service in Team and keep the counter stocked. Choose Stock to move food, Service to wait tables and clear dishes, Clean to clear dishes and mop spills, or Break to stop taking jobs. After five orders, open the free Manager gift and hire a manager in HR & skills to assign work automatically. After nine orders, hire an HR officer to train and expand the team. Hire separately at each site.',
  );
  copy(
    host,
    'Open Expand for your checklist. Meet the local goals and appoint a CEO to send new sales to your wallet. In City operations, build sites and choose district CEOs to earn shared income. After three café handoffs build West Port. Import spices, then export preserves from the market to unlock new projects.',
  );
  element(host, 'small', '', 'Growing profits');
  copy(
    host,
    'New restaurants earn less per dish. Serving orders builds reputation. Tap the multiplier over a VIP to serve them first. Tap again to restore the regular queue. Team also has this switch. Deliver a meal yourself for a 12% tip. Each extra table costs more. Team, land and equipment prices rise as you progress.',
  );
  element(host, 'small', '', 'Tables and facilities');
  copy(
    host,
    'Tap a table to add a seat, up to four. Diners move out during work. Raise the café level for premium refits. Build → Interior adds walls, corner booths and a paid washroom. Walk to a spill to mop it.',
  );
  copy(
    host,
    'Upgrade two tables and hire HR to recruit promoters. Start another 90-second flyer campaign from Team.',
  );
  element(host, 'small', '', 'Beach & lodging');
  copy(
    host,
    'Raise each café to level 3 with a cook and a server. In Expand, lease the beach and add outdoor seating. Buy the poolside lot before building the pool. Day lasts four minutes and night two. Nights bring more guests. Pause lets you skip ahead. Each meal uses one portion of stock. Buy more in Build, under Stock, or let a manager reorder. Timers stop when you leave the game.',
  );
  button(host, 'Back to game', m.close);
}
