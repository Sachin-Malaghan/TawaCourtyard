// A gift unlocks recruitment. Hiring still uses the local office and wallet.
export const rewards = [
  ['manager', 5, 'Manager', 'Unlock local managers for automatic staffing.'],
  ['chef', 14, 'Spice master', 'Prepare every kitchen batch 25% faster.'],
  ['host', 28, 'Festival host', 'Earn 10% more on VIP meals.'],
];
export function ownsCard(p, key) {
  return !!p.cards?.includes(key) || (key === 'manager' && p.shops.some((s) => s.manager));
}
export function openGift(p, key) {
  const gift = rewards.find(([id]) => id === key);
  if (!gift || p.orders < gift[1] || ownsCard(p, key)) return false;
  (p.cards ??= []).push(key);
  return true;
}
