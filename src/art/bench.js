import { T, bake, box, bulb, camera, cyl, geo, group, renderer, shape } from './engine.js';
import { building, realTree } from './buildings.js';
import { model, wheelsOf } from './vehicles.js';
import { distant, endCrowd, startCrowd } from './crowd.js';
import { person, stature } from './people.js';
import { forceLevel, quality } from './quality.js';
import { blockSize, pavement, street } from '../content/town.js';

// The speed test: a 40-block city at real size, for measuring a phone before
// the real city grows. It has its own scene and never touches the game.
const cols = 8,
  rows = 5,
  pitch = { x: blockSize.w + 2 * street, z: blockSize.d + 2 * street },
  half = { x: (cols * pitch.x) / 2, z: (rows * pitch.z) / 2 };
// Homes, shops and towers in real sizes: width, depth, floors, colour, glass.
const kinds = [
  [17, 15, 4, 6],
  [17, 15, 6, 6],
  [15, 17, 7, 6],
  [20, 16, 9, 6],
  [16, 15, 3, 6],
  [22, 19, 15, 6, 1],
  [24, 20, 22, 6, 1],
  [28, 18, 12, 6],
];
const tones = [0xffb39b, 0xb6dcf5, 0xffdf9f, 0xc9bcf6, 0xa9e4d1, 0xf9bccb, 0xffffff, 0xffc38f];
const traffic = [0, 1, 2, 3, 4, 5];
const views = [
  { name: 'From above', time: 10 },
  { name: 'Over the roofs', time: 10 },
  { name: 'On the street', time: 14 },
];
const warmUp = 2.5,
  // The street the camera follows.
  road = pitch.z / 2;

// Many copies of one baked model, with one draw call for each material.
const copies = new Map();
function shared(m) {
  if (!copies.has(m)) copies.set(m, m.clone());
  return copies.get(m);
}
function pool(world, root, max, shadows = false) {
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert(),
    parts = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    const mesh = new T.InstancedMesh(o.geometry, shared(o.material), max);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.setColorAt(0, new T.Color(0xffffff));
    mesh.frustumCulled = false;
    mesh.castShadow = shadows && o.castShadow;
    mesh.receiveShadow = o.receiveShadow;
    mesh.userData.own = o.userData.baked;
    const at = inverse.clone().multiply(o.matrixWorld);
    parts.push({ mesh, at: at.equals(new T.Matrix4()) ? null : at });
    world.add(mesh);
  });
  const full = new T.Matrix4(),
    white = new T.Color(0xffffff);
  let n = 0;
  return {
    add(matrix, color = white) {
      if (n >= max) return;
      for (const { mesh, at } of parts) {
        mesh.setMatrixAt(n, at ? full.multiplyMatrices(matrix, at) : matrix);
        // Only the walls take the colour of each building.
        mesh.setColorAt(n, mesh.material.map && !mesh.material.transparent ? color : white);
      }
      n++;
    },
    flush() {
      for (const { mesh } of parts) {
        mesh.count = n;
        mesh.visible = n > 0;
        if (!n) continue;
        mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
      }
      n = 0;
    },
  };
}
const place = new T.Object3D();
function matrixAt(x, y, z, turn = 0, size = 1) {
  place.position.set(x, y, z);
  place.rotation.set(0, turn, 0);
  place.scale.setScalar(size);
  place.updateMatrix();
  return place.matrix.clone();
}
// Pavement, planting, lamps and road markings of one block.
function plot(root, full) {
  const { w, d } = blockSize;
  box(root, 0xeadfca, 0, -0.02, 0, w, 0.18, d);
  box(root, 0x8ccf5a, 0, 0, 0, w - 2 * pavement, 0.18, d - 2 * pavement);
  for (let i = -5; i <= 5; i++) {
    box(root, 0xf4f1e6, i * 6, -0.07, d / 2 + street, 2.6, 0.03, 0.16);
    box(root, 0xf4f1e6, w / 2 + street, -0.07, i * 5.6, 0.16, 0.03, 2.6);
  }
  if (!full) return bake(root);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      box(root, 0xfff9e8, w / 2 - 8, -0.07, s * (d / 2 + 2.4) + (i - 3) * 0.62 * s, 3, 0.03, 0.34);
      box(root, 0xfff9e8, s * (w / 2 + 2.4) + (i - 3) * 0.62 * s, -0.07, d / 2 - 8, 0.34, 0.03, 3);
    }
    for (const u of [-16, 16]) {
      cyl(root, 0x203b52, u, 2.8, s * (d / 2 - 1), 0.09, 5.6);
      box(root, 0x203b52, u, 5.6, s * (d / 2 - 0.2), 0.12, 0.1, 1.8);
      box(root, bulb, u, 5.5, s * (d / 2 + 0.5), 0.4, 0.1, 0.4);
    }
  }
  return bake(root);
}
function farTree(root) {
  const ball = new T.IcosahedronGeometry(1, 0);
  ball.setIndex([...Array(ball.attributes.position.count).keys()]);
  shape(root, ball, 0x4ca548, 0, 5.6, 0, 2.5, 2.9, 2.5);
  box(root, 0x7a4d2c, 0, 1.6, 0, 0.4, 3.2, 0.4);
  return bake(root);
}
function build() {
  const world = new T.Scene();
  world.background = new T.Color(0x9fdcf3);
  world.fog = new T.Fog(0x9fdcf3, 130, 460);
  const sun = new T.DirectionalLight(0xfff0d2, 2.06);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 190 });
  sun.shadow.normalBias = 0.12;
  sun.shadow.bias = -0.0006;
  world.add(sun, sun.target, new T.HemisphereLight(0xfffafa, 0x89a1bf, 1.78));
  const ground = shape(world, geo.p, 0x47525f, 0, -0.1, 0, 2 * half.x, 2 * half.z, 1),
    land = shape(world, geo.p, 0x8ccf5a, 0, -0.4, 0, 2600, 2600, 1);
  ground.rotation.x = land.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;

  const blocks = [],
    houses = [],
    trees = [];
  for (let c = 0; c < cols; c++)
    for (let r = 0; r < rows; r++) {
      const x = (c + 0.5) * pitch.x - half.x,
        z = (r + 0.5) * pitch.z - half.z,
        n = c * 5 + r * 3;
      blocks.push({ x, z, r: 46, at: matrixAt(x, 0, z) });
      // Taller buildings stand in the middle of the city, as they do in life.
      const tall = Math.hypot(c - 3.5, (r - 2) * 1.4) < 2.4,
        list = [
          [-18, -16, tall ? 3 : n % 3],
          [0, -16, tall && n % 2 ? 5 : (n + 1) % 3],
          [18, -16, (n + 2) % 5],
          [-17, 15, tall && n % 3 === 0 ? 6 : n % 5],
          [2, 16, tall && n % 2 ? 7 : (n + 3) % 3],
          [20, 16, 4 - (n % 3)],
        ];
      if (list[4][2] === 7) list.pop();
      list.forEach(([u, v, kind], i) => {
        const wide = kinds[kind],
          color = new T.Color(tones[(n + i * 3) % 8]);
        houses.push({
          x: x + u,
          z: z + v,
          r: wide[2] * 1.7 + 14,
          y: wide[2] * 1.6,
          kind,
          color,
          at: matrixAt(x + u, 0, z + v),
        });
      });
      for (let i = 0; i < 18; i++) {
        const side = i % 2 ? 1 : -1,
          k = i >> 1,
          u = k < 6 ? (k - 2.5) * 10.4 : side * 30,
          v = k < 6 ? side * 28 : (k - 7) * 13;
        trees.push({
          x: x + u,
          z: z + v,
          r: 5,
          y: 4,
          kind: i % 3,
          at: matrixAt(x + u, 0, z + v, i, 0.85 + ((i * 7 + n) % 5) * 0.08),
        });
      }
    }
  const make = (draw, max, shadows) => {
    const g = new T.Group();
    return pool(world, draw(g) || bake(g), max, shadows);
  };
  const count = (kind) => houses.filter((h) => h.kind === kind).length;
  // Three detail levels for each building.
  const homes = kinds.map(([w, d, floors, c, glass], kind) =>
    [0, 1, 2].map((level) =>
      make(
        (g) => void building(g, [0, 0, w, d, floors, c, glass], { n: kind, level }),
        count(kind),
        level < 2,
      ),
    ),
  );
  const greens = [
    ...[0, 1, 2].map((n) => make((g) => void realTree(g, 0, 0, n), 260, true)),
    make(farTree, trees.length),
  ];
  const plots = [make((g) => plot(g, true), 40), make((g) => plot(g, false), 40)];

  // Two lanes on every road. Traffic keeps left.
  const cars = [];
  for (let line = 0; line <= cols + rows + 1; line++) {
    const down = line <= cols,
      at = down ? line * pitch.x - half.x : (line - cols - 1) * pitch.z - half.z,
      reach = down ? half.z : half.x;
    for (const way of [-1, 1])
      for (let i = 0; i < (down ? 5 : 8); i++)
        cars.push({
          down,
          way,
          reach,
          at: at + (down ? way : -way) * 2.5,
          from: i * ((2 * reach) / (down ? 5 : 8)) + line * 7,
          speed: 6 + (line % 4),
          kind: traffic[(i * 5 + line * 3 + (way > 0)) % traffic.length],
        });
  }
  const wheels = traffic.map((k) => {
    const m = model(k),
      near = group(new T.Group());
    near.add(m.near.clone());
    for (const [i, x] of (m.name === 'rickshaw' ? [...m.base, 0.95] : m.base).entries()) {
      const pair = wheelsOf(i && m.name === 'rickshaw' ? { ...m, width: 0.04 } : m).clone();
      pair.position.set(x, m.radius, 0);
      near.add(pair);
    }
    return [pool(world, near, 60, true), pool(world, m.far, cars.length)];
  });

  // People walk around their own block.
  const people = Array.from({ length: 900 }, (_, i) => ({
    block: blocks[(i * 7) % blocks.length],
    from: i * 37.7,
    way: i % 2 ? 1 : -1,
    id: i,
    gait: 0.86,
    phase: i,
    slot: -1,
  }));
  const figures = Array.from({ length: 24 }, (_, i) => {
    const g = person(world, i + 2);
    g.scale.setScalar(stature(i));
    g.visible = false;
    return { g, who: null };
  });
  return { world, sun, blocks, houses, trees, homes, greens, plots, cars, wheels, people, figures };
}
const lap = (() => {
  const w = blockSize.w - 5,
    d = blockSize.d - 5,
    all = 2 * (w + d);
  // A point on the pavement around a block, and the way it faces.
  return (s) => {
    s = ((s % all) + all) % all;
    if (s < w) return [s - w / 2, -d / 2, Math.PI / 2];
    if ((s -= w) < d) return [w / 2, s - d / 2, 0];
    if ((s -= d) < w) return [w / 2 - s, d / 2, -Math.PI / 2];
    return [-w / 2, d / 2 - (s - w), Math.PI];
  };
})();
const frustum = new T.Frustum(),
  ball = new T.Sphere(),
  view = new T.Matrix4();
function look(part, t) {
  const lens = [part ? 0.3 : 5, 900, 45];
  if (camera.near !== lens[0] || camera.far !== lens[1] || camera.fov !== lens[2]) {
    [camera.near, camera.far, camera.fov] = lens;
    camera.updateProjectionMatrix();
  }
  const wide = Math.max(1, 1.25 / camera.aspect);
  if (part === 0) {
    const a = 0.5 + t * 0.09,
      r = 215 * Math.min(1.6, wide);
    camera.position.set(Math.sin(a) * r, 170 * Math.min(1.5, wide), Math.cos(a) * r);
    camera.lookAt(0, 0, 0);
  } else if (part === 1) {
    const x = -190 + t * 30;
    camera.position.set(x, 40, road);
    camera.lookAt(x + 70, 4, road - 14);
  } else {
    const x = -78 + t * 9;
    camera.position.set(x, 2.5, road + 4.4);
    camera.lookAt(x + 14, 3 + Math.sin(t * 0.5), road + 3 + Math.sin(t * 0.7) * 7);
  }
  camera.updateMatrixWorld();
  frustum.setFromProjectionMatrix(
    view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
  );
}
const seen = (o) => {
  ball.center.set(o.x, o.y || 0, o.z);
  ball.radius = o.r;
  return frustum.intersectsSphere(ball);
};
function fill(city, part, t, dt) {
  const { x, y, z } = camera.position,
    strong = quality().shadows,
    far = (o) => Math.hypot(o.x - x, (o.y || 0) - y, o.z - z);
  for (const b of city.blocks) if (seen(b)) city.plots[far(b) < 130 ? 0 : 1].add(b.at);
  for (const h of city.houses)
    if (seen(h)) {
      const d = far(h);
      city.homes[h.kind][d < (strong ? 130 : 60) ? 0 : d < 220 ? 1 : 2].add(h.at, h.color);
    }
  for (const o of city.trees)
    if (seen(o)) city.greens[far(o) < (strong ? 130 : 50) ? o.kind : 3].add(o.at);
  for (const c of city.cars) {
    const s = ((((c.from + t * c.speed) % (2 * c.reach)) + 2 * c.reach) % (2 * c.reach)) - c.reach,
      o = c.down ? { x: c.at, z: c.way * s, r: 6 } : { x: c.way * s, z: c.at, r: 6 };
    if (!seen(o)) continue;
    const d = far(o);
    if (d > 420) continue;
    const turn = c.down ? (-c.way * Math.PI) / 2 : c.way > 0 ? 0 : Math.PI;
    city.wheels[c.kind][d < (strong ? 80 : 40) ? 0 : 1].add(matrixAt(o.x, -0.09, o.z, turn));
  }
  for (const list of [...city.homes, ...city.wheels, city.greens, city.plots])
    for (const p of list) p.flush();
  startCrowd(city.world);
  let drawn = 0;
  for (const who of city.people) {
    const near = Math.hypot(who.block.x - x, who.block.z - z) < 130 && y < 60;
    let shown = false,
      close = false;
    if (near) {
      const [u, v, yaw] = lap(who.from + who.way * t * 1.4),
        o = { x: who.block.x + u, z: who.block.z + v, y: 1, r: 2 },
        d = far(o);
      shown = d < 130 && seen(o);
      close = shown && d < quality().near / 2;
      who.phase = (t * 1.4 * 2 * Math.PI) / 1.52 + who.id;
      const turn = who.way > 0 ? yaw : yaw + Math.PI;
      if (close && who.slot < 0) {
        who.slot = city.figures.findIndex((f) => !f.who);
        if (who.slot >= 0) city.figures[who.slot].who = who;
      }
      const g = close && city.figures[who.slot]?.g;
      if (g) {
        g.visible = true;
        g.position.set(o.x, 0.07, o.z);
        g.rotation.y = turn;
        g.gait = who.gait;
        g.phase = who.phase;
        g.pose(dt, false);
      } else if (shown && drawn++ < 180) distant('guest', who.id, o.x, o.z, turn, null, t, who);
    }
    if (!close && who.slot >= 0) {
      city.figures[who.slot].g.visible = false;
      city.figures[who.slot].who = null;
      who.slot = -1;
    }
  }
  endCrowd();
  const [sx, sz] = part === 2 ? [x + 25, z] : part === 1 ? [x + 40, z - 25] : [0, 0];
  city.sun.position.set(sx - 40, 90, sz + 48);
  city.sun.target.position.set(sx, 0, sz);
  city.world.fog.near = part ? 130 : 600;
  city.world.fog.far = part ? 430 : 880;
}
let run = null;
export const testing = () => run;
export function startTest(level, done) {
  forceLevel(level);
  const city = build();
  run = { city, done, level: quality().name, part: 0, t: -warmUp, clock: 0, times: [], parts: [] };
  renderer.info.autoReset = false;
}
const round = (n) => Math.round(n * 10) / 10;
function summary() {
  const { times, calls, triangles } = run,
    sorted = [...times].sort((a, b) => b - a),
    slowest = sorted.slice(0, Math.max(1, Math.round(times.length / 100))),
    mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
  return {
    name: views[run.part].name,
    fps: round(1 / mean(times)),
    low: round(1 / mean(slowest)),
    late: round((100 * times.filter((s) => s > 0.05).length) / times.length),
    calls,
    triangles,
  };
}
// The scope asks for 30 frames a second in every view. Screens that run at
// exactly 30 report a hair less.
export const passed = (parts) => parts.every((p) => p.fps >= 29.5 && p.late <= 5);
export function endTest(finished) {
  if (!run) return;
  const { city, done, parts, level } = run;
  run = null;
  renderer.info.autoReset = true;
  city.world.traverse((o) => {
    if (!o.isInstancedMesh || !o.instanceColor || !o.material) return;
    if (o.userData.own) o.geometry.dispose();
    if ([...copies.values()].includes(o.material)) o.dispose();
  });
  for (const m of copies.values()) m.dispose();
  copies.clear();
  city.sun.shadow.map?.dispose();
  forceLevel(null);
  done(finished ? { parts, level, ratio: round(renderer.getPixelRatio()), pass: passed(parts) } : null);
}
export function stepTest(elapsed) {
  if (!run) return;
  const dt = Math.min(0.1, elapsed),
    { city } = run;
  run.t += dt;
  run.clock += dt;
  // Time the frames after each change of view has settled.
  if (run.t > 0.4 && elapsed > 0 && elapsed < 1) run.times.push(elapsed);
  if (run.t >= views[run.part].time) {
    run.parts.push(summary());
    run.part++;
    if (run.part >= views.length) return endTest(true);
    Object.assign(run, { t: 0, times: [], calls: 0, triangles: 0 });
  }
  // Warm up on every view, so that loading is not measured.
  const part = run.t < 0 ? Math.floor((run.t + warmUp) / (warmUp / 3)) % 3 : run.part;
  look(part, Math.max(0, run.t));
  fill(city, part, run.clock, dt);
  // Switching the light keeps every material in step with its shadows.
  renderer.shadowMap.enabled = true;
  city.sun.castShadow = quality().shadows && part > 0;
  renderer.info.reset();
  renderer.render(city.world, camera);
  run.calls = Math.max(run.calls || 0, renderer.info.render.calls);
  run.triangles = Math.max(run.triangles || 0, renderer.info.render.triangles);
  run.left = Math.ceil(views.slice(run.part).reduce((s, v) => s + v.time, 0) - run.t);
  run.title = views[run.part].name;
}
