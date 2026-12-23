import { kinds } from './buildings.js';
// The town plan. One unit is one metre in real life, for every road, block and
// building. Two boulevards cross at a fountain circus, and streets and a ring
// road grow outwards. The drawings, map, people, traffic and walls read this.
export const centre = { x: 0, z: 120 };
export const circus = { island: 12.5, ring: 24, lane: 18.3 };
// The high street divides the property from the town.
export const highRoad = { z: 47, half: 5, reach: 156 };
export const limits = { x: 155.4, top: 52, bottom: 268.6 };
export const boulevard = 8,
  street = 5,
  pavement = 5;
export const columns = [-151, -77, 0, 77, 151],
  rows = [centre.z, 193, 263];
const across = [-114, -40, 40, 114],
  down = [82, 158, 228];
export const blockSize = { w: 64, d: 60 };
const site = (col, row) => ({
  x: across[col],
  z: down[row],
  inner: (col === 1 || col === 2) && row < 2,
});
export const blocks = across.flatMap((_, col) => down.map((_, row) => site(col, row)));

// Real heights. Shops on the ground floor are taller than the floors above.
export const shopFloor = 4.3,
  upperFloor = 3.2;
export const heightOf = (floors) => shopFloor + (floors - 1) * upperFloor;
// Rows of buildings stand wall to wall along the edge of a block and face the
// street. Numbers leave a gap: a gate to the courtyard behind. A lot is a kind,
// its middle, its quarter turns and a colour number.
const edge = { x: blockSize.w / 2 - pavement, z: blockSize.d / 2 - pavement };
let painted = 0;
function row(side, from, ...list) {
  const out = [];
  for (const kind of list) {
    if (typeof kind === 'number') {
      from += kind;
      continue;
    }
    const { w, d } = kinds[kind],
      at = from + w / 2;
    from += w;
    const [x, z, turn] = {
      s: [at, edge.z - d / 2, 0],
      e: [edge.x - d / 2, at, 1],
      n: [at, d / 2 - edge.z, 2],
      w: [d / 2 - edge.x, at, 3],
    }[side];
    out.push({ kind, x, z, turn, colour: painted });
    painted += 4;
  }
  return out;
}
const lot = (kind, x, z) => ({ kind, x, z, turn: 0, colour: painted++ });
// A whole block of homes and shops around a courtyard, for the speed test and
// for new districts.
const long = [
    ['block', 'arcade', 3, 'hostel'],
    ['flats', 'court', 3, 'walkup', 'loft'],
    ['chai', 'corner', 'civic', 3, 'terrace'],
    ['mansion', 'flats', 3, 'narrow', 'office'],
    ['hostel', 3, 'rowhouse', 'loft', 'corner'],
  ],
  short = [
    ['rowhouse', 2, 'arcade'],
    ['walkup', 2, 'flats'],
    ['court', 2, 'chai'],
    ['terrace', 2, 'loft'],
  ];
export const fullBlock = (n) => [
  ...row('n', -edge.x, ...long[n % 5]),
  ...row('s', -edge.x, ...long[(n + 2) % 5]),
  ...row('w', -13, ...short[n % 4]),
  ...row('e', -13, ...short[(n + 1) % 4]),
];
const roof = (x, z, w, d, floors) => ({ x, z, w, d, floors, y: heightOf(floors) });
// Footprints are local to the block. Lots are shared types. One-off buildings
// are [x, z, width, depth, floors, colour, glass]. Solids are [x, z, width, depth]
// or [x, z, radius].
export const grounds = {
  office: {
    ...site(1, 0),
    lots: [
      ...row('n', -27, 'court', 'tower', 2, 'mansion'),
      ...row('w', -13, 'loft', 2, 'narrow'),
      ...row('s', -27, 'corner'),
      ...row('e', -8, 'flats'),
    ],
    office: [-1.5, 12],
  },
  homes: {
    ...site(1, 1),
    lots: [
      ...row('s', -27, 'court', 'flats', 'rowhouse', 'block'),
      ...row('n', -27, 'hostel', 3, 'arcade'),
      ...row('w', -13, 'rowhouse', 2, 'mansion'),
      ...row('e', -11, 'terrace', 'walkup'),
    ],
  },
  market: {
    ...site(2, 1),
    lots: [
      ...row('s', -27, 'bazaar', 'narrow', 'office', 'corner'),
      ...row('e', -12, 'chai', 'court'),
      ...row('n', 9, 'hostel'),
      ...row('w', 0, 'walkup'),
    ],
    stalls: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [-9 + (i % 4) * 5.4, i < 4 ? -9.6 : 1]),
  },
  bank: {
    ...site(1, 2),
    buildings: [[0, 6, 46, 30, 2, 6]],
    lots: [
      lot('tower', -11, 2),
      lot('spire', 12.5, 2),
      ...row('n', -27, 'office', 'loft', 3, 'arcade', 'narrow'),
    ],
  },
  rail: {
    ...site(2, 2),
    buildings: [[0, 6, 46, 30, 2, 6]],
    lots: [
      lot('slab', -11.5, 2),
      lot('crown', 11, 2),
      ...row('n', -27, 'flats', 'court', 3, 'narrow', 'arcade'),
    ],
  },
  corner: {
    ...site(2, 0),
    lots: [
      ...row('n', -27, 'mansion', 'flats', 'rowhouse', 'block'),
      ...row('e', -13, 'loft', 2, 'walkup'),
      ...row('s', 9, 'civic'),
      ...row('w', -13, 'chai'),
    ],
    round: [-13, 11, 6],
    tables: [
      [-21.5, 5],
      [-22, 0.5],
      [-21, 11],
      [-6, 19],
      [-1, 20.5],
      [-3.4, 14],
      [2.4, 15.6],
    ],
  },
  park: {
    ...site(0, 0),
    solids: [
      [11, -7, 9],
      [-12, -5, 1.6],
      [-13, 17, 3.4, 2.6],
      [-17, -21, 5],
      [2, -22, 3.6],
    ],
  },
  rooftop: {
    ...site(3, 0),
    buildings: [[0, 11, 34, 20, 5, 8]],
    lots: [
      ...row('n', -27, 'arcade', 'terrace', 3, 'walkup', 'corner'),
      ...row('w', -13, 'loft'),
      ...row('e', -13, 'flats'),
    ],
    roof: roof(0, 11, 34, 20, 5),
  },
  maidan: { ...site(0, 1), solids: [[0, -21.6, 30, 5.4]] },
  cinema: {
    ...site(3, 1),
    lots: row('n', -27, 'hostel', 3, 'chai', 'court', 'narrow'),
    solids: [[0, 5.6, 41.6, 27.2]],
  },
  trucks: {
    ...site(0, 2),
    lots: row('n', -27, 'loft', 'rowhouse', 'bazaar', 3, 'corner'),
    solids: [
      [-18, -6, 6.2, 2.8],
      [-6, -6, 6.2, 2.8],
      [6, -6, 6.2, 2.8],
      [18, -6, 6.2, 2.8],
    ],
    tables: [2, 9, 16].flatMap((z) => [-18, -10, -2, 6, 14].map((x) => [x + (z % 2) * 2, z])),
  },
  hotel: {
    ...site(3, 2),
    buildings: [[0, 9, 42, 24, 12, 6]],
    lots: [...row('w', -24, 'mansion'), ...row('e', -24, 'arcade')],
    solids: [[0, -14, 18, 9]],
    roof: roof(0, 9, 42, 24, 12),
  },
};
// Places the player opens one by one. Each needs its neighbour first, so the
// town spreads from the fountain. A number in "after" is a city district.
export const places = {
  fountain: {
    title: 'Fountain Square',
    cost: 300,
    seconds: 60,
    yield: 10,
    cafes: 1,
    after: [],
    detail: 'Build the great fountain where the two boulevards meet. The town grows from here.',
  },
  corner: {
    title: 'Corner Café',
    cost: 700,
    seconds: 120,
    yield: 30,
    cafes: 1,
    after: ['fountain'],
    cafe: true,
    detail: 'A round café on the best corner plot, with tables facing the fountain.',
  },
  park: {
    title: 'Banyan Park',
    cost: 1200,
    seconds: 180,
    yield: 25,
    cafes: 2,
    after: ['fountain', 0],
    detail: 'Shade, a lotus pond and a tea stall for the first residents.',
  },
  rooftop: {
    title: 'Rooftop Café',
    cost: 2100,
    seconds: 240,
    yield: 55,
    cafes: 2,
    after: ['corner'],
    cafe: true,
    detail: 'Coffee under string lights on top of a four-storey building. Take the lift up.',
  },
  maidan: {
    title: 'Cricket Maidan',
    cost: 3200,
    seconds: 300,
    yield: 45,
    cafes: 3,
    after: ['park'],
    detail: 'Open ground for evening matches, with a small pavilion.',
  },
  cinema: {
    title: 'Starlight Cinema',
    cost: 5400,
    seconds: 480,
    yield: 90,
    cafes: 3,
    after: ['rooftop', 1],
    detail: 'Two screens and a popcorn counter next to Market Row.',
  },
  trucks: {
    title: 'Food Truck Yard',
    cost: 7800,
    seconds: 600,
    yield: 110,
    cafes: 4,
    after: ['maidan'],
    cafe: true,
    detail: 'Four trucks, long tables and lights. Busy after every match.',
  },
  hotel: {
    title: 'Grand Hotel',
    cost: 14500,
    seconds: 900,
    yield: 220,
    cafes: 5,
    after: ['cinema'],
    cafe: true,
    detail: 'Eight floors of rooms with a sky lounge café on the roof.',
  },
};
export const placeKeys = Object.keys(places);
export const placeAt = (key) => (key === 'fountain' ? centre : grounds[key]);
// Where the player stands to look at a place or to go in.
export const placeDoor = (key) =>
  key === 'fountain'
    ? { x: 0, z: centre.z + 9.6 }
    : { x: grounds[key].x, z: grounds[key].z + blockSize.d / 2 - 3.4 };
export const roofOf = (key) => {
  const g = grounds[key],
    r = g?.roof;
  return r && { x: g.x + r.x, z: g.z + r.z, w: r.w, d: r.d, y: r.y };
};
export function footprint({ kind, x, z, turn }) {
  const { w, d } = kinds[kind];
  return turn % 2 ? [x, z, d, w] : [x, z, w, d];
}
export function solidsOf(key) {
  const g = grounds[key];
  return [
    ...(g.buildings || []).map((b) => b.slice(0, 4)),
    ...(g.lots || []).map(footprint),
    ...(g.stalls || []).map(([x, z]) => [x, z + 3.6, 3.9, 1.4]),
    ...(g.tables || []).map(([x, z]) => [x, z, 0.75]),
    ...(g.round ? [g.round] : []),
    ...(g.solids || []),
  ].map((b) =>
    b.length === 3
      ? [g.x + b[0], g.z + b[1], b[2]]
      : [g.x + b[0] - b[2] / 2, g.z + b[1] - b[3] / 2, g.x + b[0] + b[2] / 2, g.z + b[1] + b[3] / 2],
  );
}
// The edge of a block, moved inwards. Blocks beside the circus have one corner
// cut by its ring. Points are in world metres, in order around the block.
export function outline(b, inset = 0) {
  const w = blockSize.w / 2 - inset,
    d = blockSize.d / 2 - inset,
    sx = -Math.sign(b.x),
    sz = Math.sign(centre.z - b.z),
    points = [];
  for (const [u, t] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    if (!b.inner || u !== sx || t !== sz) {
      points.push([b.x + u * w, b.z + t * d]);
      continue;
    }
    const r = circus.ring + inset,
      x0 = boulevard + inset,
      from = Math.asin(x0 / r),
      arc = [];
    for (let i = 0; i <= 6; i++) {
      const a = from + ((Math.PI / 2 - 2 * from) * i) / 6;
      arc.push([centre.x - sx * r * Math.cos(a), centre.z - sz * r * Math.sin(a)]);
    }
    // Follow the direction the corner is walked in.
    const last = points.at(-1),
      next = arc.at(-1);
    if (
      last &&
      Math.hypot(last[0] - next[0], last[1] - next[1]) <
        Math.hypot(last[0] - arc[0][0], last[1] - arc[0][1])
    )
      arc.reverse();
    if (!last && arc[0][1] < arc.at(-1)[1]) arc.reverse();
    points.push(...arc);
  }
  return points;
}
// A path of points that can be read by distance, for people and traffic.
export function track(points, closed = true) {
  const list = closed ? [...points, points[0]] : points,
    ends = [0];
  for (let i = 1; i < list.length; i++)
    ends.push(ends[i - 1] + Math.hypot(list[i][0] - list[i - 1][0], list[i][1] - list[i - 1][1]));
  const length = ends.at(-1);
  return {
    length,
    at(s) {
      s = ((s % length) + length) % length;
      let i = 1;
      while (ends[i] < s) i++;
      const [a, b] = [list[i - 1], list[i]],
        span = ends[i] - ends[i - 1] || 1,
        k = (s - ends[i - 1]) / span;
      return {
        x: a[0] + (b[0] - a[0]) * k,
        z: a[1] + (b[1] - a[1]) * k,
        hx: (b[0] - a[0]) / span,
        hz: (b[1] - a[1]) / span,
      };
    },
  };
}
const round = (points, r) =>
  points.flatMap((p, i) => {
    const a = points[(i + points.length - 1) % points.length],
      b = points[(i + 1) % points.length];
    if (p[2]) return [[p[0], p[1]]];
    const step = (q) => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return [p[0] + ((q[0] - p[0]) * r) / l, p[1] + ((q[1] - p[1]) * r) / l];
    };
    const u = step(a),
      v = step(b);
    return [0, 0.25, 0.5, 0.75, 1].map((t) => [
      (1 - t) ** 2 * u[0] + 2 * t * (1 - t) * p[0] + t * t * v[0],
      (1 - t) ** 2 * u[1] + 2 * t * (1 - t) * p[1] + t * t * v[1],
    ]);
  });
const arc = (from, to, n = 12) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return [centre.x + circus.lane * Math.cos(a), centre.z + circus.lane * Math.sin(a), 1];
  });
// Traffic keeps left. Two loops and one through road meet at the circus and
// share its directions, so no two routes ever cross.
export const routes = [
  round(
    [
      ...arc(Math.PI / 2 + 0.24, Math.PI - 0.24),
      [-148.6, centre.z + 4.3],
      [-148.6, 260.5],
      [-4.3, 260.5],
    ],
    4,
  ),
  round([...arc(0.24, Math.PI / 2 - 0.24), [4.3, 260.5], [148.6, 260.5], [148.6, centre.z + 4.3]], 4),
  [
    [-156, centre.z - 4.3],
    ...arc(-Math.PI + 0.24, -0.24, 16).map(([x, z]) => [x, z]),
    [156, centre.z - 4.3],
  ],
].map((points, i) => track(points, i < 2));
// Metro columns stand in the middle of the street behind the first blocks, and
// never on a crossing.
export const metroLine = {
  z: 193,
  x: 40,
  pillars: [16, 32, 48, 64, 90, 106, 122, 138].flatMap((x) => [-x, x]),
};
export const airport = { x: 0, z: 292 };
const staffed = (p) => p.shops.filter((s) => s.ceo).length;
export const placeBuilt = (city, key) => !!city.places?.[key];
export const placeMissing = (city, key) =>
  places[key].after.filter((k) => (typeof k === 'number' ? city.built <= k : !placeBuilt(city, k)));
export function placeLock(p, key) {
  const c = p.city,
    d = places[key];
  if (placeBuilt(c, key)) return 'Open';
  if (c.site) return c.site.key === key ? 'Building' : 'Crew busy at ' + places[c.site.key].title;
  if (placeMissing(c, key).length) return 'Opens after its neighbour';
  if (staffed(p) < d.cafes) return 'Café CEOs · ' + staffed(p) + ' / ' + d.cafes;
  return '';
}
export const placeIncome = (city) =>
  placeKeys.reduce((n, key) => n + (placeBuilt(city, key) ? places[key].yield : 0), 0);

// Rides follow the roads and keep left. The circus is only for walking and
// through traffic, so a ride goes around it.
const lines = [highRoad.z, ...rows];
const laneOf = (vertical, at) => (at === (vertical ? centre.x : centre.z) ? 4.2 : 2.5);
function kerbside({ x, z }) {
  const span = (v, list) => Math.max(list[0], Math.min(list.at(-1), v)),
    options = [
      ...columns.map((c) => ({ x: c, z: span(z, lines), vertical: true })),
      ...lines.map((l) => ({ x: span(x, columns), z: l, vertical: false })),
    ].filter((o) => Math.hypot(o.x - centre.x, o.z - centre.z) > circus.ring + 2);
  return options.reduce((a, b) =>
    Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) - 0.01 ? b : a,
  );
}
export function rideRoute(from, to) {
  const start = kerbside(from),
    end = kerbside(to),
    nodes = [start, end];
  for (const x of columns)
    for (const z of lines) if (x !== centre.x || z !== centre.z) nodes.push({ x, z });
  // Two points are joined when no crossing and no circus lies between them.
  const joined = (a, b) => {
    const up = a.x === b.x,
      flat = a.z === b.z;
    if (up === flat || (up ? !columns.includes(a.x) : !lines.includes(a.z))) return false;
    const k = up ? 'z' : 'x',
      low = Math.min(a[k], b[k]),
      high = Math.max(a[k], b[k]);
    if ((up ? a.x === centre.x : a.z === centre.z) && low < centre[k] && high > centre[k]) return false;
    return !(up ? lines : columns).some((v) => v > low && v < high);
  };
  const far = nodes.map((_, i) => (i ? Infinity : 0)),
    back = [],
    open = new Set(nodes.keys());
  while (open.size) {
    const i = [...open].reduce((a, b) => (far[b] < far[a] ? b : a));
    open.delete(i);
    if (i === 1) break;
    for (const j of open)
      if (joined(nodes[i], nodes[j])) {
        // A turn costs a little, so rides prefer long straight roads.
        const d = far[i] + Math.abs(nodes[i].x - nodes[j].x) + Math.abs(nodes[i].z - nodes[j].z) + 6;
        if (d < far[j]) {
          far[j] = d;
          back[j] = i;
        }
      }
  }
  if (far[1] === Infinity || (start.x === end.x && start.z === end.z)) return null;
  const way = [end];
  for (let i = back[1]; i !== undefined; i = back[i]) way.unshift(nodes[i]);
  // Keep only the turns, then move each stretch to its left lane.
  const turns = way.filter(
    (a, i) =>
      !i ||
      i === way.length - 1 ||
      !(
        (way[i - 1].x === a.x && way[i + 1].x === a.x) ||
        (way[i - 1].z === a.z && way[i + 1].z === a.z)
      ),
  );
  const legs = turns.slice(1).map((b, i) => {
    const a = turns[i],
      vertical = a.x === b.x,
      gap = laneOf(vertical, vertical ? a.x : a.z);
    return vertical
      ? { vertical, at: a.x + Math.sign(b.z - a.z) * gap }
      : { vertical, at: a.z - Math.sign(b.x - a.x) * gap };
  });
  const points = turns.map((p, i) => {
    const near = [legs[i - 1], legs[i]].filter(Boolean),
      up = near.find((l) => l.vertical),
      flat = near.find((l) => !l.vertical);
    return [up ? up.at : p.x, flat ? flat.at : p.z];
  });
  const curved = round(points, 5).slice(5, -5);
  return track([points[0], ...curved, points.at(-1)], false);
}
