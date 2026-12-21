import { rewards, openGift, ownsCard } from '../core/rewards.js';
import { element, button, copy } from './components.js';
import { applaud } from '../art/audio.js';
import { venues } from '../content/venues.js';
export function giftCards(m) {
  const { p, s, host } = m;
  element(host, 'small', '', 'Crew cards · free gifts');
  for (const [key, at, name, detail] of rewards) {
    const owned = ownsCard(p, key),
      earned = p.orders >= at;
    if (!owned && !earned) {
      copy(host, name + ' gift in ' + (at - p.orders) + ' orders');
      break;
    }
    const card = element(host, 'div', 'crew-card ' + key, '');
    element(
      card,
      'b',
      '',
      owned ? (key === 'manager' ? venues[s.id].manager + ' · Manager' : name) : name + ' gift',
    );
    copy(card, detail);
    if (!owned) {
      button(
        card,
        'Open gift · ' + name,
        () => {
          if (!openGift(p, key)) return;
          applaud();
          m.go('hr', s.id);
        },
        'hot wide',
      ).id = 'gift-' + key;
    } else element(card, 'small', '', key === 'manager' ? 'Recruitment open' : 'Active');
  }
}
