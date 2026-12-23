import { pool } from './pool.js';
import { headlights } from './glow.js';
import { T, bake, box, bulb, cyl, group, oval, shadow, shape, steel } from './engine.js';

// Horizontal sections follow the curves of the bonnet, glass and roof.
// Each entry is [height, rear, front, half-width, corner radius].
function shell(parent, paint, rings) {
  const positions = [],
    indices = [];
  const arcs = 4,
    count = 4 * (arcs + 1);
  for (const [y, rear, front, width, r] of rings) {
    const start = positions.length / 3;
    for (let q = 0; q < 4; q++) {
      const x = q === 0 || q === 3 ? front - r : rear + r;
      const z = q < 2 ? width - r : r - width;
      for (let j = 0; j <= arcs; j++) {
        const a = ((q + j / arcs) * Math.PI) / 2;
        positions.push(x + r * Math.cos(a), y, z + r * Math.sin(a));
      }
    }
    if (start)
      for (let i = 0; i < count; i++) {
        const a = start + i,
          b = start + ((i + 1) % count);
        indices.push(a - count, a, b, a - count, b, b - count);
      }
  }
  for (const base of [0, (rings.length - 1) * count]) {
    const [y, left, right] = rings[base ? rings.length - 1 : 0];
    const middle = positions.length / 3;
    positions.push((left + right) / 2, y, 0);
    for (let i = 0; i < count; i++) {
      const a = base + i,
        b = base + ((i + 1) % count);
      if (base) indices.push(middle, b, a);
      else indices.push(middle, a, b);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((positions.length / 3) * 2), 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  shape(parent, g, paint, 0, 0, 0, 1, 1, 1);
}

// A rod between two points, for limbs, stalks and bars.
function limb(p, c, a, b, r) {
  const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const m = cyl(p, c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, d.length());
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
  return m;
}
const plate = 0xf4f1e6,
  chrome = 0xc9d3d6;
const rubber = 0x111923,
  trim = 0x193340,
  glass = 0x315065;
const paints = [0xf7ac29, 0xb94231, 0x247976, 0x386c96, 0xedede3, 0x284759, 0x993e35, 0x3979bb];
const wheels = new Map();

// Each axle shares a baked wheel pair. The rotation is measured in road units.
function axle(radius, width) {
  const key = radius + ':' + width;
  if (wheels.has(key)) return wheels.get(key);
  const unit = new T.Group();
  const tire = new T.LatheGeometry(
    [
      [0.1, -0.3],
      [0.84, -0.3],
      [0.97, -0.23],
      [1, -0.13],
      [1, 0.13],
      [0.97, 0.23],
      [0.84, 0.3],
      [0.1, 0.3],
    ].map(([r, h]) => new T.Vector2(r, h)),
    20,
  );
  const disc = new T.CylinderGeometry(1, 1, 1, 20);
  for (const side of [-1, 1]) {
    const at = width - radius * 0.11;
    shape(unit, tire, rubber, 0, 0, side * at, radius, radius, radius).rotation.x = Math.PI / 2;
    for (const [r, z, c] of [
      [0.64, 0.304, steel],
      [0.51, 0.335, trim],
      [0.21, 0.38, 0xd4dee0],
    ]) {
      shape(
        unit,
        disc,
        c,
        0,
        0,
        side * (at + z * radius),
        r * radius,
        0.038 * radius,
        r * radius,
      ).rotation.x = Math.PI / 2;
    }
    for (let k = 0; k < 3; k++) {
      box(
        unit,
        0xbdcbd0,
        0,
        0,
        side * (at + 0.36 * radius),
        radius * 1.07,
        radius * 0.118,
        radius * 0.036,
      ).rotation.z = (k * Math.PI) / 3;
    }
  }
  bake(unit);
  wheels.set(key, unit);
  return unit;
}

function car(body, paint, taxi) {
  shell(body, paint, [
    [0.28, -1.9, 1.89, 0.75, 0.29],
    [0.34, -2.02, 2.02, 0.863, 0.32],
    [0.5, -2.083, 2.076, 0.897, 0.35],
    [0.67, -2.08, 2.04, 0.902, 0.33],
    [0.81, -2.04, 1.93, 0.888, 0.33],
    [0.89, -1.96, 1.68, 0.857, 0.36],
    [0.966, -1.76, 1.18, 0.808, 0.34],
    [0.985, -1.56, 1.05, 0.775, 0.29],
  ]);
  shell(body, glass, [
    [0.899, -1.67, 1.22, 0.849, 0.31],
    [1.016, -1.565, 1.085, 0.818, 0.32],
    [1.315, -1.196, 0.704, 0.731, 0.28],
    [1.436, -1.016, 0.494, 0.659, 0.27],
  ]);
  shell(body, paint, [
    [1.353, -1.16, 0.64, 0.725, 0.28],
    [1.434, -1.054, 0.505, 0.679, 0.26],
    [1.49, -0.882, 0.312, 0.58, 0.25],
    [1.521, -0.666, 0.141, 0.414, 0.21],
  ]);
  for (const side of [-1, 1]) {
    for (const [x, angle, thick] of [
      [-1.155, -0.82, 0.13],
      [-0.235, -0.12, 0.088],
      [0.725, 0.85, 0.063],
    ]) {
      const pillar = box(
        body,
        x === -0.235 ? rubber : paint,
        x,
        1.157,
        side * 0.781,
        thick,
        0.51 / Math.cos(angle),
        0.052,
      );
      pillar.rotation.set(-side * 0.292, 0, angle);
    }
    // Mirror housing on a short stalk.
    box(body, paint, 0.74, 1.02, side * 0.97, 0.1, 0.1, 0.16);
    box(body, glass, 0.69, 1.02, side * 0.97, 0.01, 0.08, 0.13);
    // Door seams.
    for (const x of [-0.235, 0.72]) box(body, rubber, x, 0.62, side * 0.9, 0.012, 0.52, 0.012);
    for (const x of [-0.94, 0.042]) oval(body, trim, x, 0.807, side * 0.886, 0.105, 0.025, 0.018);
    // Headlamp clusters and wraparound tail lamps.
    const head = box(body, chrome, 1.99, 0.7, side * 0.6, 0.04, 0.11, 0.34);
    head.rotation.y = -side * 0.34;
    box(body, bulb, 2.0, 0.7, side * 0.62, 0.035, 0.08, 0.18).rotation.y = -side * 0.34;
    const tail = box(body, 0xc4241a, -2.04, 0.75, side * 0.6, 0.04, 0.11, 0.32);
    tail.rotation.y = side * 0.37;
    box(body, 0xff5a3c, -2.05, 0.77, side * 0.62, 0.03, 0.05, 0.2).rotation.y = side * 0.37;
    oval(body, trim, 0, 0.341, side * 0.866, 0.94, 0.058, 0.031);
  }
  // Grille, lower intake, bumpers and number plates.
  box(body, rubber, 2.05, 0.64, 0, 0.05, 0.13, 0.72);
  for (const y of [0.6, 0.64, 0.68]) box(body, chrome, 2.07, y, 0, 0.012, 0.012, 0.7);
  box(body, rubber, 2.03, 0.38, 0, 0.08, 0.1, 1.3);
  box(body, rubber, -2.03, 0.4, 0, 0.08, 0.1, 1.3);
  box(body, plate, 2.08, 0.48, 0, 0.02, 0.11, 0.46);
  box(body, plate, -2.09, 0.55, 0, 0.02, 0.11, 0.46);
  if (taxi) {
    // A roof sign that reads TAXI from both ends.
    box(body, trim, -0.18, 1.54, 0, 0.3, 0.04, 0.5);
    box(body, 0xfff3c4, -0.18, 1.64, 0, 0.22, 0.16, 0.46);
    for (const s of [-1, 1]) box(body, 0x222222, -0.18 + s * 0.112, 1.64, 0, 0.005, 0.06, 0.3);
  }
}

function bus(body, paint) {
  const ivory = 0xfff2d3;
  shell(body, paint, [
    [0.27, -3.29, 3.2, 0.924, 0.24],
    [0.34, -3.46, 3.422, 1.049, 0.34],
    [0.56, -3.49, 3.5, 1.09, 0.365],
    [0.984, -3.48, 3.493, 1.084, 0.35],
    [1.178, -3.468, 3.447, 1.059, 0.34],
  ]);
  shell(body, ivory, [
    [0.938, -3.49, 3.51, 1.094, 0.36],
    [1.164, -3.475, 3.463, 1.078, 0.35],
  ]);
  shell(body, glass, [
    [1.154, -3.48, 3.47, 1.079, 0.36],
    [1.92, -3.469, 3.365, 1.072, 0.368],
    [2.273, -3.421, 3.227, 1.024, 0.396],
  ]);
  shell(body, ivory, [
    [2.207, -3.447, 3.266, 1.053, 0.372],
    [2.345, -3.391, 3.192, 1.011, 0.365],
    [2.471, -3.27, 3.049, 0.87, 0.35],
    [2.522, -3.008, 2.797, 0.644, 0.31],
  ]);
  shell(body, 0xb3c7c4, [
    [2.484, -1.877, 0.484, 0.589, 0.19],
    [2.606, -1.726, 0.334, 0.529, 0.16],
  ]);
  for (let n = 0; n < 6; n++) box(body, trim, -1.364 + n * 0.191, 2.608, 0, 0.067, 0.011, 0.727);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = -2.736 + i * 1.035;
      box(body, trim, x, 1.69, side * 1.067, 0.078, 1.055, 0.046).rotation.x = -side * 0.047;
    }
    box(body, trim, 0, 1.957, side * 1.067, 6.214, 0.045, 0.033);
    box(body, 0xffb630, 0, 0.918, side * 1.092, 6.216, 0.068, 0.026);
    limb(body, rubber, [3.2, 2.1, side * 1.0], [3.35, 1.95, side * 1.22], 0.018);
    box(body, rubber, 3.32, 1.75, side * 1.22, 0.06, 0.32, 0.14);
    box(body, chrome, 3.48, 0.72, side * 0.78, 0.04, 0.12, 0.26);
    box(body, bulb, 3.49, 0.72, side * 0.78, 0.035, 0.08, 0.18);
    box(body, 0xc4241a, -3.47, 0.76, side * 0.86, 0.04, 0.3, 0.12);
  }
  for (const x of [-0.661, 2.72]) {
    box(body, trim, x, 1.24, 1.099, 0.736, 1.794, 0.036);
    for (const dx of [-0.164, 0.164]) box(body, glass, x + dx, 1.39, 1.124, 0.284, 1.36, 0.019);
  }
  box(body, rubber, 3.49, 0.5, 0, 0.1, 0.16, 2.0);
  box(body, rubber, -3.47, 0.5, 0, 0.1, 0.16, 2.0);
  box(body, plate, 3.55, 0.62, 0, 0.02, 0.12, 0.5);
  oval(body, trim, 3.283, 2.125, 0, 0.077, 0.12, 0.679).rotation.z = 0.32;
  box(body, 0xffbd55, 3.358, 2.128, 0, 0.025, 0.067, 0.665).rotation.z = 0.32;
}

// A three-wheeler, 2.7 metres long, with the driver in front.
function rickshaw(body, paint) {
  const canopy = 0xf5c518;
  shell(body, paint, [
    [0.3, -1.25, 1.0, 0.6, 0.2],
    [0.42, -1.33, 1.2, 0.65, 0.26],
    [0.78, -1.33, 1.28, 0.66, 0.3],
    [0.92, -1.3, 1.24, 0.63, 0.3],
  ]);
  shell(body, canopy, [
    [1.56, -1.3, 0.86, 0.66, 0.2],
    [1.7, -1.24, 0.8, 0.62, 0.22],
    [1.78, -1.05, 0.62, 0.46, 0.2],
  ]);
  box(body, canopy, -1.24, 1.24, 0, 0.1, 0.72, 1.16);
  box(body, glass, 1.0, 1.24, 0, 0.05, 0.62, 1.04).rotation.z = 0.34;
  for (const s of [-1, 1]) {
    box(body, trim, 0.92, 1.24, s * 0.58, 0.06, 0.72, 0.06).rotation.z = 0.34;
    box(body, trim, -0.2, 1.24, s * 0.6, 0.06, 0.7, 0.05);
    box(body, bulb, 1.27, 0.7, s * 0.26, 0.06, 0.14, 0.16);
    box(body, 0xe83727, -1.35, 0.7, s * 0.5, 0.05, 0.14, 0.14);
  }
  box(body, 0x5b2f1d, -0.75, 0.98, 0, 0.6, 0.16, 1.04);
  box(body, 0x5b2f1d, -1.05, 1.22, 0, 0.1, 0.42, 1.04);
  box(body, plate, -1.37, 0.52, 0, 0.02, 0.12, 0.4);
  // The driver: khaki shirt, neck, head with dark hair, hands on the bar.
  cyl(body, 0x9a8a58, 0.28, 1.12, 0, 0.15, 0.42, 1.2).scale.z = 0.12;
  cyl(body, 0x8b4a30, 0.3, 1.38, 0, 0.045, 0.1);
  oval(body, 0x8b4a30, 0.31, 1.48, 0, 0.09, 0.11, 0.085);
  oval(body, 0x231a17, 0.29, 1.53, 0, 0.095, 0.07, 0.09);
  for (const s of [-1, 1]) cyl(body, 0x9a8a58, 0.48, 1.13, s * 0.17, 0.045, 0.34).rotation.z = -1.1;
}
function scooter(body, paint, n) {
  // Rounded rear body, seat, floorboard, leg shield, front mudguard and bars.
  shell(body, paint, [
    [0.32, -0.78, -0.08, 0.15, 0.13],
    [0.5, -0.88, -0.02, 0.2, 0.17],
    [0.68, -0.86, -0.06, 0.19, 0.17],
    [0.76, -0.8, -0.14, 0.16, 0.14],
  ]);
  shell(body, 0x1d2328, [
    [0.75, -0.82, -0.04, 0.15, 0.13],
    [0.84, -0.78, -0.1, 0.13, 0.12],
    [0.87, -0.7, -0.18, 0.1, 0.09],
  ]);
  box(body, paint, 0.17, 0.3, 0, 0.5, 0.07, 0.32);
  box(body, 0x262d33, 0.17, 0.34, 0, 0.46, 0.012, 0.28);
  shell(body, paint, [
    [0.3, 0.38, 0.56, 0.17, 0.08],
    [0.7, 0.46, 0.6, 0.19, 0.07],
    [1.0, 0.52, 0.62, 0.14, 0.06],
  ]);
  shell(body, paint, [
    [0.36, 0.5, 0.92, 0.07, 0.06],
    [0.5, 0.56, 0.86, 0.08, 0.07],
  ]);
  limb(body, steel, [0.56, 0.5, 0], [0.46, 1.06, 0], 0.025);
  limb(body, rubber, [0.46, 1.06, -0.32], [0.46, 1.06, 0.32], 0.016);
  box(body, paint, 0.47, 1.06, 0, 0.12, 0.09, 0.2);
  cyl(body, bulb, 0.54, 1.06, 0, 0.05, 0.03).rotation.z = Math.PI / 2;
  box(body, 0xc4241a, -0.89, 0.62, 0, 0.03, 0.05, 0.14);
  box(body, plate, -0.88, 0.48, 0, 0.02, 0.09, 0.22);
  // The rider: torso, helmet with a visor, arms on the bars, feet on the board.
  const shirt = [0x2f6fc4, 0xd94b3a, 0x1f8f7f][n % 3],
    skin = 0x8b4a30,
    pants = 0x26323c;
  limb(body, shirt, [-0.32, 0.9, 0], [-0.2, 1.36, 0], 0.15);
  cyl(body, skin, -0.17, 1.43, 0, 0.05, 0.1);
  oval(body, skin, -0.15, 1.52, 0, 0.09, 0.11, 0.085);
  oval(body, 0xf4f4f4, -0.16, 1.57, 0, 0.125, 0.115, 0.12);
  box(body, 0x1d2730, -0.06, 1.54, 0, 0.05, 0.07, 0.17);
  for (const s of [-1, 1]) {
    limb(body, pants, [-0.3, 0.92, s * 0.1], [0.06, 0.94, s * 0.13], 0.075);
    limb(body, pants, [0.06, 0.94, s * 0.13], [0.14, 0.4, s * 0.14], 0.058);
    box(body, 0x241a15, 0.19, 0.39, s * 0.14, 0.24, 0.08, 0.1);
    limb(body, shirt, [-0.19, 1.3, s * 0.19], [0.1, 1.13, s * 0.24], 0.05);
    limb(body, skin, [0.1, 1.13, s * 0.24], [0.43, 1.07, s * 0.28], 0.04);
  }
}
// Real lengths: car 4.2, bus 10, rickshaw 2.7 and scooter 1.8 metres.
const kinds = [
  { name: 'taxi', paint: 0 },
  { name: 'rickshaw', paint: 0x2c8a4b },
  { name: 'car', paint: 1 },
  { name: 'scooter', paint: 0xd94b3a },
  { name: 'bus', paint: 2 },
  { name: 'car', paint: 3 },
  { name: 'rickshaw', paint: 0x2c8a4b },
  { name: 'scooter', paint: 0x3979bb },
  { name: 'car', paint: 4 },
  { name: 'bus', paint: 7 },
  { name: 'car', paint: 5 },
  { name: 'scooter', paint: 0xf2a533 },
];
const shapes = {
  taxi: { radius: 0.342, width: 0.9, base: [-1.317, 1.31], half: 2.1, wide: 0.9, tall: 1.5 },
  bus: { radius: 0.5, width: 1.25, base: [-3.12, 2.97], half: 5.05, wide: 1.25, tall: 3.1 },
  rickshaw: { radius: 0.24, width: 0.6, base: [-0.8], half: 1.35, wide: 0.66, tall: 1.78 },
  scooter: { radius: 0.24, width: 0.04, base: [-0.62, 0.68], half: 0.95, wide: 0.3, tall: 1.1 },
};
shapes.car = shapes.taxi;
const models = new Map();
export function model(index) {
  const style = index % kinds.length,
    { name, paint } = kinds[style],
    form = shapes[name];
  if (models.has(style)) return models.get(style);
  const { radius, width, base, half, wide, tall } = form,
    color = paints[paint] ?? paint,
    near = new T.Group(),
    far = new T.Group();
  shadow(near, 0, 0, half * 2.7, wide * 2.9);
  if (name === 'bus') {
    const long = group(near);
    long.scale.set(1.43, 1.18, 1.14);
    bus(long, color);
  } else if (name === 'rickshaw') rickshaw(near, color);
  else if (name === 'scooter') scooter(near, color, style);
  else car(near, color, name === 'taxi');
  if (half > 2) {
    const arch = new T.TorusGeometry(radius * 1.06, radius * 0.096, 6, 16, Math.PI);
    for (const x of base)
      for (const side of [-1, 1]) shape(near, arch, rubber, x, radius, side * width, 1, 1, 1);
  }
  // A few boxes stand in for vehicles far away.
  const big = name === 'bus',
    sill = big ? tall * 0.42 : tall * 0.6;
  box(far, color, 0, sill / 2 + 0.16, 0, half * 2, sill, wide * 2);
  box(
    far,
    glass,
    big ? 0 : -half * 0.12,
    sill + (tall - sill) / 2,
    0,
    half * (big ? 1.96 : 1.15),
    tall - sill,
    wide * 1.8,
  );
  box(
    far,
    big ? 0xfff2d3 : name === 'rickshaw' ? 0xf5c518 : color,
    big ? 0 : -half * 0.12,
    tall,
    0,
    half * (big ? 1.9 : 0.95),
    0.12,
    wide * 1.7,
  );
  // Headlight beams show only at night; scooters and rickshaws light less road.
  for (const p of [near, far]) headlights(p, half, half > 1.5 ? wide : wide * 0.6);
  bake(near);
  bake(far);
  const made = { ...form, name, near, far };
  models.set(style, made);
  return made;
}
export const wheelsOf = ({ radius, width }) => axle(radius, width);
// Vehicles far from the camera are copies of a few boxes, one call per style.
const fleet = new Map();
function distantOf(parent, index) {
  const style = index % kinds.length;
  if (!fleet.has(style)) fleet.set(style, pool(parent, model(index).far, 24, { shadows: true }));
  return fleet.get(style);
}
export const flushFleet = () => fleet.forEach((p) => p.flush());
export function vehicle(parent, index) {
  const m = model(index),
    g = group(parent),
    near = m.near.clone(),
    far = distantOf(parent, index);
  g.add(near);
  const axles = (m.name === 'rickshaw' ? [...m.base, 0.95] : m.base).map((x, i) => {
    const pair = axle(m.radius, i && m.name === 'rickshaw' ? 0.04 : m.width).clone();
    pair.position.set(x, m.radius, 0);
    near.add(pair);
    return pair;
  });
  return {
    g,
    axles,
    radius: m.radius,
    half: m.half,
    // Call this after moving the vehicle. A far one is only noted as a copy.
    detail(close) {
      g.visible = close;
      if (close) return;
      g.updateMatrix();
      far.add(g.matrix);
    },
  };
}
export const rickshawIndex = 1;
