import { balanceDue, openingStep, recruiting, openingPlan } from '../content/opening.js';
import { venues } from '../content/venues.js';
import { workLabel, secondsFor, cleanupJob } from '../content/projects.js';
import { level } from '../core/economy.js';
import { works } from '../content/expansion.js';
import { bar, button, card, element, icon, copy, money } from './components.js';

export function nextLesson(s) {
  const job = openingStep(s);
  const hire = recruiting(job.key);
  const section = job.key === 'table' ? 'Dining' : job.key === 'wash' ? 'Interior' : 'Kitchen';
  return { job, section, tab: hire ? 'hr' : 'build', label: hire ? 'HR & skills' : 'Build' };
}
const instructions = [
  'Your cook will prepare food here.',
  'You carry cooked food here for the server.',
  'This is where your first guest will sit.',
  'A second table lets two guests eat at once.',
  'Used plates come here after each meal.',
  'A cook stays at the stove and prepares food automatically.',
  'Your server brings food to guests and clears their tables.',
];
export function lesson(m, id) {
  const { s, host } = m;
  if (s.work) return workList(m);
  const { job, section, tab, label } = nextLesson(s);
  const hire = tab === 'hr',
    table = job.key === 'table';
  bar(host, 'Opening', s.step, openingPlan(s).length);
  if (tab !== id) {
    copy(host, 'Next, open ' + label + ' to ' + job.title.toLowerCase() + '.');
    button(host, 'Open ' + label, () => m.go(tab, s.id), 'wide hot');
    return;
  }
  element(host, 'small', '', hire ? 'Recruitment' : section);
  element(host, 'h2', '', job.title);
  copy(host, s.soloOpening ? job.help : instructions[s.step]);
  const cost = m.free ? 'Free' : money(balanceDue(s, job)),
    seconds = m.free ? 0 : secondsFor(job, level(m.p), s);
  const choose = () => {
    const walk = button(
      host,
      icon(hire ? 'team' : 'build') +
        (hire ? job.title : s.soloOpening ? 'Build counter' : 'Walk to grid') +
        ' · ' +
        cost,
      () => m.walk(job),
      'wide hot',
    );
    walk.id = 'confirmJob';
    copy(
      host,
      'Tap once. Your character walks over and pays automatically.' +
        (seconds ? ' Work takes ' + seconds + ' seconds.' : ''),
    );
  };
  if (table) {
    copy(host, 'Tap a dotted table spot to see the cost and build time.');
    button(host, 'Show table positions', m.showTables, 'wide hot');
  } else {
    if (hire)
      card(
        host,
        job.key === 'cook' ? 'Cook · Kitchen' : 'Server · Dining',
        job.key === 'cook' ? 'Cooking only' : 'Set duties in Team after hiring',
        cost,
        null,
        job.key === 'cook' ? 'kitchen' : 'team',
        true,
      );
    choose();
  }
}
export function workList(m) {
  const { p, host } = m;
  for (const s of p.shops) {
    const task = cleanupJob(s);
    for (const w of works(s))
      card(host, venues[s.id].name, workLabel(w), 'View site', () => m.visit(s.id), 'build', true);
    if (task)
      button(host, task.starter ? task.name : 'Help clear · −25s', () => m.walk(task), 'wide hot');
  }
  copy(
    host,
    'You can leave the site. Work continues on other plots while you play. Leaving the game pauses all timers.',
  );
  if (p.shops.length > 1) button(host, 'Visit first restaurant', () => m.visit(0));
  button(host, 'Back to game', m.close);
}
export function roleLesson(m) {
  const { s, host, sh } = m;
  const worker = sh.workers[0];
  const stock = s.lesson === 'stock';
  element(host, 'small', '', stock ? '1 / 2   ·   Assign a duty' : '2 / 2   ·   Change a duty');
  element(host, 'h2', '', worker.name + ' · Server');
  copy(
    host,
    stock
      ? 'Tap Stock. Your server will move food from the kitchen to the counter.'
      : 'Now tap Service. Your server will deliver food and clear tables. You will stock the counter.',
  );
  const tabs = element(host, 'div', 'tabs', '');
  for (const role of ['Service', 'Stock', 'Clean', 'Break']) {
    const active = role === (stock ? 'Stock' : 'Service');
    const el = button(
      tabs,
      role,
      () => m.role(role),
      active ? 'hot' : s.role === role ? 'selected' : '',
    );
    el.disabled = !active;
  }
  const status = copy(host, '');
  m.live(() => {
    status.textContent = 'Current duty · ' + s.role + '  /  ' + worker.task;
  });
  button(host, 'Skip lesson', m.skip);
}
