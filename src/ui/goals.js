import { ranks, medals, stampCard, streetRank, goalsFrom } from '../content/engagement.js';
import {
  club,
  cityRank,
  nextRank,
  goalsOpen,
  taskCount,
  taskReady,
  claimTask,
  medalState,
  medalReward,
  claimMedal,
  cardReward,
  streetOpen,
} from '../core/engagement.js';
import { store } from '../core/persistence.js';
import { runtime } from '../core/session.js';
import { element, button, copy, bar, card, money, notify, text, icon, burst } from './components.js';
import { applaud } from '../art/audio.js';

const names = {
  orders: (n) => 'Serve ' + n + ' meals',
  sales: (n) => 'Earn ' + money(n) + ' in sales',
  vip: (n) => 'Serve ' + n + ' VIP guests',
  build: (n) => 'Complete ' + n + ' improvement' + (n > 1 ? 's' : ''),
  parcels: (n) => 'Send ' + n + ' courier parcel' + (n > 1 ? 's' : ''),
  cargo: (n) => 'Complete ' + n + ' voyages',
  rounds: (n) => 'Visit ' + n + ' district' + (n > 1 ? 's' : '') + ' on foot',
};
export function goalsPanel(m) {
  const { host, p } = m,
    c = club(p),
    rank = cityRank(p),
    next = nextRank(p);
  text('subtitle', 'City rank ' + rank + ' of ' + ranks.length);
  text('heading', ranks[rank - 1][0]);
  if (next) bar(host, 'Next · ' + next.name, next.points, next.need);
  copy(
    host,
    next
      ? 'Open cafés, appoint CEOs and build districts to raise your city.'
      : 'Your city has reached the highest rank.',
  );
  if (streetOpen(p))
    button(host, icon('walk') + 'Walk the city streets', m.stroll, 'wide hot').id = 'openWalk';
  else copy(host, 'Street view unlocks at ' + ranks[streetRank - 1][0] + ' · rank ' + streetRank + '.');
  button(host, 'Share a picture', () => m.go('share')).id = 'openShare';
  const done = () => {
    store(runtime);
    m.go('goals');
  };
  if (goalsOpen(p)) {
    element(host, 'small', '', 'Today’s goals');
    c.tasks.forEach((t, i) => {
      const ready = taskReady(p, t),
        n = taskCount(p, t);
      const row = element(host, 'div', 'goal-row' + (t.claimed ? ' done' : ready ? ' ready' : ''), '');
      bar(row, names[t.key](t.need), n, t.need, t.key === 'sales');
      const b = button(
        row,
        t.claimed ? 'Claimed' : ready ? 'Claim ' + money(t.reward) : 'Reward ' + money(t.reward),
        () => {
          const won = claimTask(p, i);
          if (!won) return;
          applaud(won.card || won.stamped);
          burst(won.card ? 34 : 16);
          notify(
            won.card
              ? 'Stamp card complete · ' + money(won.paid)
              : won.stamped
                ? 'All goals done · New stamp · ' + money(won.paid)
                : money(won.paid) + ' added to your wallet',
          );
          done();
        },
        ready ? 'hot' : '',
      );
      b.disabled = !ready;
      b.id = 'claim' + i;
    });
    const stamps = element(host, 'div', 'stamps', '');
    stamps.setAttribute('role', 'img');
    stamps.setAttribute('aria-label', c.stamps + ' of ' + stampCard + ' stamps');
    for (let i = 0; i < stampCard; i++)
      element(stamps, 'i', i < c.stamps ? 'on' : '', i < c.stamps ? '★' : '');
    copy(
      host,
      'Finish all three goals for a stamp. ' +
        stampCard +
        ' stamps pay ' +
        money(cardReward(p)) +
        '. Stamps never expire, so take days off whenever you like. New goals arrive each calendar day.',
    );
  } else copy(host, 'Daily goals open after ' + goalsFrom + ' orders.');
  element(host, 'small', '', 'Medals');
  // Claimable medals come first, then the ones still in progress.
  const rows = medals.map((row) => [row, medalState(p, row)]);
  rows.sort((a, b) => Number(b[1].ready) - Number(a[1].ready));
  for (const [[key, ic, title], s] of rows) {
    const full = s.need === undefined;
    const el = card(
      host,
      title + ' <span class="tiers">' + '★'.repeat(s.tier) + '☆'.repeat(s.max - s.tier) + '</span>',
      full ? s.n.toLocaleString('en-US') + ' · Complete' : Math.min(s.n, s.need) + ' / ' + s.need,
      full ? 'Gold' : s.ready ? 'Claim ' + money(medalReward(p, s.tier)) : money(medalReward(p, s.tier)),
      s.ready
        ? () => {
            const paid = claimMedal(p, key);
            if (!paid) return;
            applaud();
            burst(20);
            notify(title + ' medal · ' + money(paid));
            done();
          }
        : null,
      ic,
      s.ready,
    );
    el.id = 'medal-' + key;
  }
}
