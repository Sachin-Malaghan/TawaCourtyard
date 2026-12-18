import { nextLesson } from './training.js';
import { openingStep, openingPlan, plotInProgress } from '../content/opening.js';
import { venues } from '../content/venues.js';
import { button, element, bar, copy, card } from './components.js';

function checklist(m, s) {
  const { host } = m,
    job = openingStep(s);
  bar(host, venues[s.id].name + ' · Opening', s.step, openingPlan(s).length);
  const { label, tab } = nextLesson(s);
  if (s.work) button(host, 'View work in progress', () => m.go('works'), 'wide hot');
  else {
    copy(
      host,
      job.key === 'table'
        ? 'Tap a dotted rectangle to choose a table spot.'
        : 'Open ' +
            label +
            ' and choose ' +
            job.name.toLowerCase() +
            '. Stop on the gold grid to pay. Walk away to pause payment.',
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
  if (m.s?.lesson) button(host, 'Practise assigning duties', () => m.go('team', m.s.id), 'wide hot');
  if (!p.shops.length) {
    copy(
      host,
      'Buy plot 01 for ₹350. Use your remaining ₹150 to build a kitchen, a counter, two tables and a wash station, then hire a cook and a server.',
    );
    button(host, 'View first plot', () => m.go('expand'), 'wide hot');
  }
  element(host, 'small', '', 'What do I do next?');
  copy(
    host,
    'Tap the bottom task to act on it. A gold outline marks the button to use. During clearing, tap −25s to direct the crew from the pavement. The clock sits over the work.',
  );
  copy(
    host,
    'Tap a dotted table spot for the table price and time. Tap a built table to inspect it or upgrade it. In Land view, tap your restaurant for its details.',
  );
  element(host, 'small', '', 'Movement');
  copy(
    host,
    'Tap a destination or drag to steer. Pinch to zoom. Land shows the whole property. Tap Follow to return to your character. On a keyboard, use WASD or the arrow keys. After a hire or build, the camera shows what changed and returns automatically. Tap the check mark to return sooner.',
  );
  element(host, 'small', '', 'Your first shift');
  copy(
    host,
    'Tap the arrows or the bottom task. Take food from the stove to the counter. When a guest sits down, pick up the plated order at the counter. Deliver it to the table, tap Collect, then return used plates to the sink.',
  );
  copy(
    host,
    'Tap Collect to move sales from every restaurant into your wallet. Choose a dotted spot for another table and stand there to pay. A new stove needs its own cook.',
  );
  element(host, 'small', '', 'Growing the team');
  copy(
    host,
    'Serve three guests yourself at each new restaurant. Use HR & skills to hire a server from your earnings. Choose Service in Team and keep the counter stocked. Choose Stock to move food, Service to wait tables and clear dishes, Clean to clear dishes only, or Break to stop taking jobs. After five orders, save up to hire a manager in HR & skills to assign work automatically. After nine orders, hire an HR officer to train and expand the team. Hire separately at each site.',
  );
  copy(
    host,
    'Open Expand for your checklist. Fill all six table spots, install all three counters, staff three stoves and recruit a manager and HR officer. Existing restaurants keep serving while you build.',
  );
  element(host, 'small', '', 'Growing profits');
  copy(
    host,
    'New restaurants earn less per dish. Serving orders builds reputation. VIP guests join the same line and pay a premium. Deliver a meal yourself for a 12% tip. Each extra table costs more. Team, land and equipment prices rise as you progress.',
  );
  button(host, 'Back to game', m.close);
}
