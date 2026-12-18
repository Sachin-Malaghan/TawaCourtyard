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
  sign,
  steel,
} from './engine.js';
import { runtime, visuals } from '../core/session.js';

export function carModel(parent, index) {
  let g = group(parent),
    p = group(g),
    van = index % 5 === 2,
    taxi = index % 4 === 0;
  let enamel = taxi ? 0xf4ad27 : [0x316689, 0xb44230, 0xf0e7d7, 0x35655d, 0xece6dd, 0x343f59][index % 6],
    glass = 0x263f50;
  shadow(p, 0.12, 0.06, 5.6, 2.68);
  box(p, 0x182831, 0, 0.37, 0, 3.92, 0.18, 1.67);
  box(p, enamel, 0, 0.642, 0, 4.08, 0.49, 1.74);
  box(p, enamel, 0.91, 0.914, 0, 1.95, 0.075, 1.64);
  let roof = van ? 1.97 : 1.49;
  if (van) {
    box(p, enamel, -0.724, 1.36, 0, 2.56, 1.14, 1.737);
    box(p, glass, 0.94, 1.252, 0, 0.83, 0.664, 1.694);
    box(p, glass, 1.53, 1.244, 0, 0.1, 0.82, 1.69).rotation.z = 0.446;
    box(p, enamel, -0.294, 1.729, 0, 3.4, 0.18, 1.76);
  } else {
    box(p, glass, -0.21, 1.126, 0, 1.95, 0.58, 1.605);
    box(p, glass, 0.947, 1.15, 0, 0.77, 0.125, 1.586).rotation.z = -0.802;
    box(p, glass, -1.36, 1.166, 0, 0.7, 0.13, 1.59).rotation.z = 0.868;
    box(p, enamel, -0.214, roof - 0.048, 0, 2.05, 0.116, 1.645);
  }
  for (let v of [-1, 1]) {
    box(p, steel, 0, 0.46, v * 0.877, 3.88, 0.05, 0.027);
    box(p, enamel, 0.697, 1.011, v * 0.907, 0.205, 0.121, 0.16);
    if (!van) {
      box(p, enamel, -0.192, 1.15, v * 0.81, 0.082, 0.55, 0.034);
      box(p, dark, -0.944, 0.82, v * 0.875, 0.137, 0.035, 0.023);
      box(p, dark, 0.022, 0.82, v * 0.875, 0.137, 0.035, 0.023);
    } else box(p, 0x14776f, -0.734, 1.437, v * 0.884, 2.5, 0.16, 0.02);
    box(p, bulb, 2.049, 0.713, v * 0.576, 0.04, 0.175, 0.417);
    box(p, 0xca3018, -2.052, 0.689, v * 0.616, 0.043, 0.198, 0.35);
    for (let x of [-1.29, 1.29]) {
      cyl(p, dark, x, 0.334, v * 0.832, 0.343, 0.191).rotation.x = 1.571;
      cyl(p, steel, x, 0.334, v * 0.942, 0.191, 0.059).rotation.x = 1.571;
      cyl(p, dark, x, 0.334, v * 0.98, 0.087, 0.024).rotation.x = 1.571;
    }
  }
  if (taxi) {
    box(p, dark, 0, 1.54, 0, 0.32, 0.085, 0.634);
    box(p, bulb, 0, 1.664, 0, 0.23, 0.169, 0.55);
  }
  box(p, 0x172633, 2.048, 0.588, 0, 0.035, 0.23, 0.65);
  box(p, cream, 2.084, 0.432, 0, 0.022, 0.121, 0.431);
  bake(p);
  return g;
}

export function highStreet(p) {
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
  for (let j = -14; j <= 16; j++) {
    let x = j * 4.3,
      c = [0x1b737c, 0xc36b38, 0x944d51, 0x476689][(j + 16) % 4];
    let h = 4.8 + Math.cos(j * 3.36) * 1.6;
    box(p, c, x, h / 2, -20, 4.25, h, 2.5);
    box(p, 0x203f50, x, 1.05, -18.7, 3.85, 2.08, 0.121);
    for (let k = -2; k <= 2; k++) box(p, cream, x + k * 0.889, 1.05, -18.6, 0.062, 2.1, 0.12);
    box(p, c, x, 2.3, -18.34, 4.3, 0.29, 1.11).rotation.x = 0.17;
    box(p, cream, x, 2.13, -17.82, 4.26, 0.112, 0.08);
    for (let k = -1; k <= 1; k++) box(p, 0x244452, x + k * 1.18, 3.28, -18.69, 0.794, 0.88, 0.13);
  }
  for (let x of [-14, -7.2, 1.2, 8.3, 15]) {
    cyl(p, dark, x, 1.76, -17.41, 0.07, 3.55);
    box(p, dark, x, 3.55, -16.77, 0.11, 0.131, 1.42);
    box(p, bulb, x, 3.45, -16.26, 0.367, 0.06, 0.635);
  }
}

export function setupTraffic() {
  visuals.world.cars = [];

  for (let lane = 0; lane < 2; lane++)
    for (let i = 0; i < 12; i++) {
      let g = carModel(visuals.world, i + lane * 7);
      g.rotation.y = lane ? Math.PI : 0;
      visuals.world.cars.push({
        g,
        dir: lane ? -1 : 1,
        offset: i * 10.2 + lane * 4 + (i % 3) * 1.1,
        lane,
      });
    }
}

export function traffic() {
  for (let { g, dir, lane, offset } of visuals.world.cars) {
    let x = dir * (((offset + runtime.time * (lane ? 6.1 : 7.4)) % 122.4) - 52);
    g.visible =
      Math.abs(x - visuals.cameraTarget.x) < Math.max(20, visuals.radius * camera.aspect * 0.57);
    g.position.set(x, -0.135, -11.72 - lane * 3.02);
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
