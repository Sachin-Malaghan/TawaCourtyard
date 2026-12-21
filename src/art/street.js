import {
  bake,
  box,
  bulb,
  camera,
  cream,
  cyl,
  dark,
  gold,
  grain,
  group,
  oval,
  shadow,
  steel,
} from './engine.js';
import { runtime, visuals, interfaceState as ui } from '../core/session.js';

import { vehicle } from './vehicles.js';
import { yieldTraffic } from '../sim/stroll.js';

export function highStreet(root) {
  const p = group(root, 0, 0, 32.3);
  p.rotation.y = Math.PI;
  const asphalt = grain('asphalt', '#384452', '#0c1623', 0);
  box(p, asphalt, 0, -0.21, -13.25, 150, 0.13, 6.55);
  for (let side of [-1, 1]) {
    let z = -13.25 + side * 3.44;
    box(p, 0xbcc5bd, 0, -0.133, z + side * 1.29, 150, 0.22, 2.88);
    for (let j = -54; j <= 54; j++) {
      box(p, j % 2 ? 0xf2b23e : 0x273440, j * 1.2, -0.084, z, 1.19, 0.164, 0.228);
      box(p, 0xf9ecd3, j * 2.5, -0.133, z - side * 0.38, 2.49, 0.014, 0.069);
      box(p, 0x9dafa9, j * 1.2, -0.017, z + side * 1.4, 0.02, 0.013, 2.62);
    }
  }
  for (let j = -31; j < 32; j++) box(p, cream, j * 2.2, -0.129, -13.25, 1.14, 0.018, 0.103);
  for (let x of [-9.85, 10.42]) {
    for (let k = -4; k <= 4; k++) box(p, 0xf7f4de, x, -0.122, -13.25 + k * 0.666, 2.21, 0.016, 0.307);
    for (let j of [-1, 1]) box(p, cream, x + j * 1.55, -0.123, -13.25, 0.119, 0.017, 6.17);
  }
  // A planted verge keeps the high street open to the city skyline.
  box(p, 0x86ce55, 0, -0.15, -20.1, 150, 0.2, 1.6);
  box(p, cream, 0, -0.09, -19.34, 150, 0.16, 0.12);
  for (let j = -23; j <= 23; j++) {
    const x = j * 3.1;
    oval(p, 0x3f9d4e, x, 0.13, -20.12, 1.18, 0.3, 0.42);
    for (let k = -1; k <= 1; k++)
      oval(
        p,
        [0xff5d73, 0xffc12e, 0xff8a3d, 0xe36bd0][(j + 24) % 4],
        x + k * 0.62,
        0.37,
        -19.86,
        0.13,
        0.13,
      );
    if (j % 3 === 0) {
      cyl(p, 0x7a4a2c, x + 1.55, 0.7, -20.2, 0.1, 1.5, 0.7);
      oval(p, 0x3fb255, x + 1.55, 1.85, -20.2, 0.82, 0.95);
      oval(p, 0x86d64f, x + 1.8, 2.12, -20.05, 0.52, 0.56);
    }
  }
  for (let x of [-14, -7.2, 1.2, 8.3, 15]) {
    cyl(p, dark, x, 1.76, -17.41, 0.07, 3.55);
    box(p, dark, x, 3.55, -16.77, 0.11, 0.131, 1.42);
    box(p, bulb, x, 3.45, -16.26, 0.367, 0.06, 0.635);
  }
}

const vehiclesPerLane = 14;
const spacing = 11.6;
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
        half: model.coach ? 3.9 : 2.2,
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
    car.z = 44.02 + lane * 3.02;
    g.visible =
      Math.abs(x - visuals.cameraTarget.x) <
      (ui.mode === 'walk' ? 90 : Math.max(22, visuals.radius * camera.aspect * 0.65 + 5));
    g.position.set(x, -0.135, 44.02 + lane * 3.02);
    if (!g.visible) continue;
    for (const pair of axles) pair.rotation.z = -distance / radius;
  }
}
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
