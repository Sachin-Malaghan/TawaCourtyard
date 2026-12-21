import { extras } from './expansion.js';
// All positions use the same estate coordinate system. A plot occupies 23 × 20 metres.
export const venues = [
  ['Tawa House', 'Street kitchen', 'Vada pav', 0, 3, 1, 0, 0, 0, 0x09665c, 0xdf7546, 24, 'Asha', 0, 0],
  [
    'Marigold',
    'Tea room',
    'Masala chai & snacks',
    26,
    3,
    5,
    1,
    320,
    210,
    0x16433b,
    0xc99451,
    36,
    'Rohan',
    1,
    0,
  ],
  [
    'Palm & Rice',
    'Dosa café',
    'Masala dosa',
    -26,
    3,
    9,
    2,
    1250,
    720,
    0x254f79,
    0x7cb4c1,
    52,
    'Lina',
    0,
    2,
  ],
  [
    'Butterfold',
    'Bakehouse',
    'Butter bun',
    0,
    29,
    14,
    3,
    3800,
    1800,
    0x852f4e,
    0xf09983,
    68,
    'Kabir',
    4,
    0,
  ],
  [
    'Copper Pot',
    'Supper club',
    'Pav bhaji',
    26,
    29,
    19,
    4,
    9100,
    3800,
    0x493965,
    0xbb8958,
    88,
    'Ira',
    2,
    0,
  ],
  [
    'Honey Spiral',
    'Dessert bar',
    'Jalebi',
    -26,
    29,
    24,
    5,
    18000,
    6800,
    0x22504d,
    0xe19729,
    116,
    'Neel',
    3,
    1,
  ],
].map(
  (
    [name, type, dish, x, z, level, skill, sales, cost, ink, accent, price, manager, food, style],
    id,
  ) => ({
    name,
    type,
    dish,
    x,
    z,
    level,
    skill,
    sales,
    cost,
    ink,
    accent,
    price,
    manager,
    food,
    style,
    id,
  }),
);
export const spot = (v, x, z) => ({ x: v.x + x, z: v.z + z });
export const originOf = (x, z) => venues.find((v) => Math.abs(v.x - x) < 11.6 && Math.abs(v.z - z) < 10);
export const nearest = (x, z) =>
  venues.reduce((a, b) => ((a.x - x) ** 2 + (a.z - z) ** 2 < (b.x - x) ** 2 + (b.z - z) ** 2 ? a : b));
export const levelOrders = [
  0, 2, 5, 9, 14, 20, 28, 37, 48, 61, 76, 94, 114, 137, 163, 192, 225, 262, 304, 351, 403, 461, 525, 596,
  674, 760, 854, 957, 1070, 1194,
];
export const skillCourses = [
  ['Service basics', 2, 55],
  ['Kitchen flow', 6, 260],
  ['Shift planning', 10, 700],
  ['Guest relations', 15, 1400],
  ['Multi-site operations', 20, 2900],
  ['Master hospitality', 25, 5200],
];
export const managerLevel = 3,
  hrLevel = 4,
  deliveryLevel = 9;
export const crew = [
  'Mina',
  'Dev',
  'Zia',
  'Kai',
  'Uma',
  'Adi',
  'Mira',
  'Manu',
  'Diya',
  'Ishan',
  'Noah',
  'Riya',
  'Maya',
  'Nia',
  'Arya',
  'Joy',
  'Sam',
  'Ari',
  'Tej',
  'Tara',
  'Amal',
  'Anu',
  'Dara',
  'Roy',
  'Noor',
  'Anil',
  'Lila',
  'Suraj',
  'Jai',
  'Zoya',
];
export const fixtureInfo = {
  ...extras,
  kitchen: ['Kitchen', 'Build another stove. Hire its cook separately to increase output.', 100],
  counter: ['Billing counter', 'Add a counter for plating orders and collecting payments.', 85],
  table: ['Table', 'New seating or higher tips and upgraded furniture.', 50],
  wash: ['Wash station', 'Faster cleanup and a larger return station.', 65],
  style: ['Interior', 'Renovate floors, lights, walls and uniforms. +15% on orders.', 145],
  training: ['Crew training', 'Faster movement and service for this team.', 110],
  server: ['Server', 'Deliver meals from the counter and clear used plates.', 36],
  hire: ['Floor worker', 'Recruit a worker at the staff desk.', 65],
  manager: [
    'Manager',
    'Delegate stocking, service and clearing. From café level 4 the manager also makes small upgrades for you.',
    85,
  ],
  hr: ['HR officer', 'Open local training and additional recruitment.', 65],
  cook: ['Kitchen cook', 'Staff the next cooking station to increase output.', 45],
  delivery: ['Courier desk', 'Increase parcel value and shorten pickup intervals.', 130],
};
export function rank(shop, key, index) {
  if (key === 'table') return shop.tables[index];
  if (key === 'hire') return shop.hires;
  if (key === 'cook') return shop.cooks;
  if (key === 'manager' || key === 'hr' || key === 'server') return Number(!!shop[key]);
  return shop[key] ?? 0;
}
export const maxRank = (key) =>
  key in extras
    ? 1
    : key === 'table' || key === 'hire' || key === 'training'
      ? 4
      : ['hr', 'manager', 'server'].includes(key)
        ? 1
        : 3;
