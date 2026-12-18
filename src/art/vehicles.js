import { T, bake, box, bulb, group, oval, shadow, shape, steel } from './engine.js';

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

const rubber = 0x111923,
  trim = 0x193340,
  glass = 0x315065;
const paints = [0xf7ac29, 0xb94231, 0x247976, 0x386c96, 0xedede3, 0x284759, 0x993e35, 0x3979bb];
const wheels = new Map();

// Each axle shares a baked wheel pair. The rotation is measured in road units.
function axle(radius, width) {
  if (wheels.has(radius)) return wheels.get(radius);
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
  wheels.set(radius, unit);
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
    oval(body, paint, 0.762, 0.995, side * 0.914, 0.119, 0.074, 0.158);
    for (const x of [-0.94, 0.042]) oval(body, trim, x, 0.807, side * 0.886, 0.105, 0.025, 0.018);
    oval(body, bulb, 1.996, 0.693, side * 0.585, 0.085, 0.074, 0.211).rotation.y = -side * 0.34;
    oval(body, 0xe83727, -2.025, 0.747, side * 0.588, 0.072, 0.078, 0.242).rotation.y = side * 0.37;
    oval(body, trim, 0, 0.341, side * 0.866, 0.94, 0.058, 0.031);
  }
  oval(body, trim, 2.054, 0.555, 0, 0.061, 0.115, 0.421);
  for (const y of [0.526, 0.581]) box(body, steel, 2.116, y, 0, 0.012, 0.018, 0.645);
  if (taxi) {
    oval(body, trim, -0.18, 1.524, 0, 0.196, 0.048, 0.356);
    oval(body, bulb, -0.18, 1.607, 0, 0.138, 0.124, 0.317);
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
    oval(body, trim, 3.02, 1.89, side * 1.158, 0.117, 0.178, 0.118);
    oval(body, bulb, 3.466, 0.72, side * 0.787, 0.069, 0.088, 0.204).rotation.y = -side * 0.39;
    oval(body, 0xfe422f, -3.437, 0.744, side * 0.829, 0.087, 0.18, 0.116);
  }
  for (const x of [-0.661, 2.72]) {
    box(body, trim, x, 1.24, 1.099, 0.736, 1.794, 0.036);
    for (const dx of [-0.164, 0.164]) box(body, glass, x + dx, 1.39, 1.124, 0.284, 1.36, 0.019);
  }
  oval(body, trim, 3.488, 0.617, 0, 0.052, 0.153, 0.516);
  oval(body, trim, 3.283, 2.125, 0, 0.077, 0.12, 0.679).rotation.z = 0.32;
  box(body, 0xffbd55, 3.358, 2.128, 0, 0.025, 0.067, 0.665).rotation.z = 0.32;
}

const models = new Map();
export function vehicle(parent, index) {
  const style = index % paints.length;
  const coach = style === 2 || style === 7;
  const radius = coach ? 0.424 : 0.342;
  const width = coach ? 1.09 : 0.9;
  const wheelbase = coach ? [-2.179, 2.075] : [-1.317, 1.31];
  if (!models.has(style)) {
    const body = new T.Group();
    shadow(body, 0, 0, coach ? 9.6 : 5.7, coach ? 3.26 : 2.65);
    if (coach) bus(body, paints[style]);
    else car(body, paints[style], style === 0);
    const arch = new T.TorusGeometry(radius * 1.06, radius * 0.096, 6, 16, Math.PI);
    for (const x of wheelbase)
      for (const side of [-1, 1]) shape(body, arch, rubber, x, radius, side * width, 1, 1, 1);
    bake(body);
    models.set(style, body);
  }
  const g = group(parent);
  g.add(models.get(style).clone());
  const axles = wheelbase.map((x) => {
    const pair = axle(radius, width).clone();
    pair.position.set(x, radius, 0);
    g.add(pair);
    return pair;
  });
  return { g, axles, radius, coach };
}
