// Metres relative to plot centre. Table IDs stay stable across save versions.
// A table's second coordinate determines its cross aisle. Keep equal depths in each row.
const plans = [
  {
    name: 'Street canteen',
    tables: [
      [0, 3.4],
      [5, 3.4],
      [-5, 3.4],
      [0, 7.9],
      [5, 7.9],
      [-5, 7.9],
    ],
    kitchen: [
      [0, -6.65],
      [5, -6.65],
      [-5, -6.65],
    ],
    counter: [
      [0, -2.9],
      [4.8, -2.9],
      [-4.8, -2.9],
    ],
    table: ['Stool', 'Diner bench', 'Racing stripe booth'],
    cook: ['Iron tava', 'Fryer pair', 'Triple grill'],
    pass: ['Cart', 'Canopy carts', 'Neon diner line'],
    style: ['Street tiles', 'Checkerboard', 'Festival diner'],
  },
  {
    name: 'Marigold tea salon',
    tables: [
      [-4.6, 2.72],
      [4.6, 2.72],
      [-6.4, 7.65],
      [2.12, 7.65],
      [-2.12, 7.65],
      [6.4, 7.65],
    ],
    kitchen: [
      [-4.9, -6.35],
      [-0.3, -6.9],
      [4.35, -6.35],
    ],
    counter: [
      [-4.8, -2.85],
      [4.8, -2.85],
      [0, -2.14],
    ],
    table: ['Tea stool', 'Cane loveseat', 'Velvet banquette'],
    cook: ['Kettle', 'Brass samovars', 'Palace tea bar'],
    pass: ['Tea chest', 'Porcelain counters', 'Scalloped bar'],
    style: ['Walnut and jade', 'Brass and terrazzo', 'Emerald salon'],
  },
  {
    name: 'Banana leaf hall',
    tables: [
      [-2.1, 3.15],
      [2.1, 3.15],
      [-6.3, 3.15],
      [4.75, 7.62],
      [6.3, 3.15],
      [-4.75, 7.62],
    ],
    kitchen: [
      [4.8, -6.85],
      [-0.25, -6.55],
      [-4.85, -6.45],
    ],
    counter: [
      [4.85, -2.12],
      [0, -2.98],
      [-4.85, -2.98],
    ],
    table: ['Teak plank', 'Leaf trestle', 'Carved daybed'],
    cook: ['Dosa stone', 'Twin griddles', 'Brass dosa range'],
    pass: ['Leaf board', 'Chutney bar', 'Palm pavilion'],
    style: ['Limewash', 'Palm tiles', 'Malabar veranda'],
  },
  {
    name: 'Bakery alcoves',
    tables: [
      [-5.6, 2.25],
      [1, 2.25],
      [5.25, 5.56],
      [-1.65, 5.56],
      [-5.6, 8.88],
      [1, 8.88],
    ],
    kitchen: [
      [-4.65, -6.48],
      [4.8, -6.85],
      [0, -6.85],
    ],
    counter: [
      [-4.68, -2.7],
      [0, -2.78],
      [4.8, -2.2],
    ],
    table: ['Bistro', 'Patisserie', 'Rose banquette'],
    cook: ['Bread oven', 'Twin bake ovens', 'Boulangerie'],
    pass: ['Bread board', 'Pastry displays', 'Tiered vitrines'],
    style: ['Pine boards', 'Parisian tile', 'Rosewood salon'],
  },
  {
    name: 'Supper club',
    tables: [
      [-4.42, 2.1],
      [4.42, 2.1],
      [-4.42, 5.5],
      [4.42, 5.5],
      [-4.42, 8.88],
      [4.42, 8.88],
    ],
    kitchen: [
      [0, -6.35],
      [-4.8, -6.88],
      [4.8, -6.88],
    ],
    counter: [
      [0, -2.23],
      [-4.85, -3],
      [4.85, -3],
    ],
    table: ['Oak table', 'Tufted booth', 'Private dining'],
    cook: ['Copper kadai', 'Simmer range', 'Hammered copper line'],
    pass: ['Supper bar', 'Brass warmer', 'Chef’s counter'],
    style: ['Walnut floor', 'Velvet gallery', 'Gilded supper club'],
  },
  {
    name: 'Sweet arcade',
    tables: [
      [0, 2.15],
      [-5.38, 5.52],
      [5.38, 5.52],
      [0, 5.52],
      [-2.89, 8.85],
      [2.89, 8.85],
    ],
    kitchen: [
      [4.7, -6.53],
      [-4.7, -6.53],
      [0, -6.94],
    ],
    counter: [
      [4.85, -2.22],
      [-4.85, -2.22],
      [0, -3],
    ],
    table: ['Hexagon', 'Candy seat', 'Honeycomb pod'],
    cook: ['Jalebi wok', 'Syrup pans', 'Saffron fryer line'],
    pass: ['Sweet stand', 'Jalebi displays', 'Golden confectionery'],
    style: ['Mint terrazzo', 'Honeycomb tile', 'Amber arcade'],
  },
];
export const plan = (v) => plans[v.id];
export const seatAt = (v, i) => plan(v).tables[i];
export function aisle(v, i, side = -1) {
  const z = seatAt(v, i)[1];
  const next = Math.min(
    ...plan(v)
      .tables.map(([, row]) => (row - z) * side)
      .filter((d) => d > 0),
  );
  return z + side * Math.min(side === 1 ? 1.74 : 2.1, next / 2);
}
export const fixturesAt = (s, key) => plans[s.id][key].slice(0, s[key]);
export const firstAt = (v, key, dz = 0) => {
  const [x, z] = plan(v)[key][0];
  return { x: v.x + x, z: v.z + z + dz };
};
export function materialName(v, key, rank) {
  if (key === 'table' && rank === 4)
    return [
      'Brass diner booth',
      'Emerald velvet suite',
      'Carved teak suite',
      'Rose marble suite',
      'Copper supper suite',
      'Gilded honeycomb suite',
    ][v.id];
  const names = plan(v)[key === 'kitchen' ? 'cook' : key === 'counter' ? 'pass' : key];
  return names?.[rank - 1];
}
export const tableWidth = (v, rank) =>
  rank === 4
    ? 2.32
    : rank === 3
      ? 2.38
      : [1.85, 1.68, 2.35, 1.65, 2.18, 1.71][v.id] * (0.75 + 0.083 * rank);
export function pricedPlot(v) {
  const land = v.id ? Math.round((v.cost * 0.55) / 5) * 5 : 350;
  return { land, open: v.id ? v.cost - land : 150 };
}

export function cookPosition(v, index) {
  const [x, z] = plan(v).kitchen[index];
  return { x: v.x + x - 0.349, z: v.z + z - 1.085 };
}
export const officePosition = (v, index) => ({ x: v.x - 8.43 + index * 0.892, z: v.z - 6.574 });
