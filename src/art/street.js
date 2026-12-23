import {
  bake,
  box,
  bulb,
  camera,
  cream,
  cyl,
  dark,
  gold,
  group,
  oval,
  shadow,
  steel,
} from './engine.js';
import { runtime, visuals, interfaceState as ui } from '../core/session.js';

import { vehicle } from './vehicles.js';
import { asphalt, pavingOf } from './ground.js';
import { highRoad } from '../content/town.js';
import { yieldTraffic } from '../sim/stroll.js';

export function highStreet(root) {
  const p = group(root, 0, 0, 32.3);
  p.rotation.y = Math.PI;
  const road = asphalt(0x4a5668),
    mid = 32.3 - highRoad.z,
    long = highRoad.reach * 2,
    z = mid + highRoad.half,
    far = mid - highRoad.half;
  box(p, road, 0, -0.21, mid, long, 0.13, highRoad.half * 2);
  // The café side has its own pavement. The first town blocks bring the other.
  box(p, pavingOf(0xd3d8cf), 0, -0.133, z + 1.35, long, 0.22, 2.7);
  for (let j = -124; j <= 124; j++) {
    box(p, j % 2 ? 0xf2b23e : 0x273440, j * 1.25, -0.084, z, 1.24, 0.164, 0.228);
    if (Math.abs(j) < 48) box(p, 0x9dafa9, j * 1.2, -0.017, z + 1.4, 0.02, 0.013, 2.4);
  }
  for (const side of [-1, 1])
    box(p, 0xf9ecd3, 0, -0.133, mid + side * (highRoad.half - 0.4), long, 0.014, 0.09);
  for (let j = -51; j <= 51; j++) box(p, cream, j * 3, -0.129, mid, 1.6, 0.018, 0.13);
  // One crossing in front of each road into the town.
  for (const x of [-77, 0, 77])
    for (let k = -3; k <= 3; k++) box(p, 0xf7f4de, x, -0.122, mid + k * 1.36, 3, 0.016, 0.66);
  for (let x of [-14, -7.2, 1.2, 8.3, 15]) {
    cyl(p, dark, x, 1.76, far - 0.5, 0.07, 3.55);
    box(p, dark, x, 3.55, far + 0.14, 0.11, 0.131, 1.42);
    box(p, bulb, x, 3.45, far + 0.65, 0.367, 0.06, 0.635);
  }
}

const vehiclesPerLane = 18;
const spacing = 17.3;
const lanes = [highRoad.z - 2.5, highRoad.z + 2.5];
export function setupTraffic() {
  visuals.world.cars = [];
  for (let lane = 0; lane < 2; lane++) {
    for (let i = 0; i < vehiclesPerLane; i++) {
      const model = vehicle(visuals.world, i + lane * 4);
      model.g.rotation.y = lane ? Math.PI : 0;
      visuals.world.cars.push({
        ...model,
        lane,
        dir: lane ? -1 : 1,
        delay: 0,
        half: model.half,
        speed: lane ? 6.1 : 7.4,
        offset: i * spacing + lane * 4 + (i % 3) * 0.89,
      });
    }
  }
}
export function traffic(dt = 0) {
  const length = vehiclesPerLane * spacing;
  yieldTraffic(visuals.world.cars, ui.mode === 'walk' && ui.walker, dt);
  for (const car of visuals.world.cars) {
    const { g, dir, lane, offset, axles, radius } = car;
    const distance = runtime.time * car.speed - car.delay;
    const x = dir * (((offset + distance) % length) - length / 2);
    car.x = x;
    car.z = lanes[lane];
    g.visible =
      Math.abs(x - visuals.cameraTarget.x) <
      (ui.mode === 'walk' ? 90 : Math.max(22, visuals.radius * camera.aspect * 0.65 + 5));
    g.position.set(x, -0.135, lanes[lane]);
    if (!g.visible) continue;
    car.detail(nearView(x, lanes[lane]));
    for (const pair of axles) pair.rotation.z = -distance / radius;
  }
}
// Full vehicle models are only worth drawing close to the camera.
export const nearView = (x, z) =>
  Math.hypot(x - visuals.cameraTarget.x, z - visuals.cameraTarget.y) <
  (ui.mode === 'walk' ? 34 : visuals.radius < 62 ? 60 : -1);
export function deliveryVan() {
  visuals.rider = group(visuals.world);
  let p = group(visuals.rider);
  for (let x of [-0.53, 0.53]) {
    let tire = cyl(p, 0x181e1f, x, 0.27, 0, 0.259, 0.15);
    tire.rotation.x = 1.57;
    cyl(p, steel, x, 0.27, 0, 0.14, 0.158).rotation.x = 1.57;
  }
  box(p, 0xac391f, 0, 0.49, 0, 1.18, 0.28, 0.42);
  box(p, dark, -0.18, 0.71, 0, 0.7, 0.15, 0.39);
  box(p, gold, -0.62, 0.94, 0, 0.54, 0.65, 0.6);
  box(p, cream, -0.62, 0.95, 0, 0.55, 0.086, 0.61);
  box(p, 0xad391b, 0.53, 0.78, 0, 0.18, 0.71, 0.38).rotation.z = 0.22;
  oval(p, cream, 0.62, 1.09, 0, 0.125, 0.128);
  oval(p, 0x204a46, 0, 1.12, 0, 0.197, 0.427, 0.215).rotation.z = -0.21;
  oval(p, 0xd69553, 0.094, 1.56, 0, 0.17, 0.196);
  oval(p, dark, 0.123, 1.542, 0, 0.18, 0.083, 0.183);
  for (let v of [-1, 1]) {
    oval(p, 0x233040, 0.085, 0.682, 0.222 * v, 0.15, 0.337, 0.084).rotation.z = 0.35;
    oval(p, 0x204a46, 0.285, 1.185, 0.174 * v, 0.264, 0.083, 0.081).rotation.z = -0.39;
  }
  bake(p);
  visuals.rider.visible = false;
}
