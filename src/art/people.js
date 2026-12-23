import { T, bake, box, cream, cyl, gold, group, oval, shadow } from './engine.js';
import { runtime } from '../core/session.js';

// Adults are 1.6 to 1.85 metres tall.
export const stature = (id) => 0.94 + ((id * 7) % 10) * 0.0155;
export function person(p, index, chef = false, staff = false, uniform = 0x00615c, rank = 1) {
  let g = group(p),
    pelvis = group(g, 0, 0.79, 0),
    spine = group(pelvis),
    body = group(spine),
    head = group(spine, 0, 0.64, 0);
  // A head about one eighth of the height, as in real adults.
  head.scale.setScalar(0.74);
  let skin = [0x8b4a30, 0xf1b889, 0x4d291e, 0xc27e50, 0xffd1af, 0xa05e3e][index % 6],
    shirt = chef
      ? 0xfff9e7
      : [0xbb4239, 0x167973, 0xf2a533, 0x31537a, 0x943651, 0x667a39][
          (index * 7 + Math.floor(index / 6)) % 6
        ];
  if (staff) shirt = rank >= 3 ? 0xfff6dc : 0xffd992;
  if (staff === 'manager') shirt = 0x192e46;
  if (staff === 'hr') shirt = 0xa6454d;
  let pants = chef || staff ? 0x24343a : 0x2c3947;
  shadow(g, 0.07, -0.03, 1.04, 0.73);
  // The torso widens from the waist to the shoulders.
  cyl(body, shirt, 0, 0.29, 0, 0.165, 0.5, 1.26).scale.z = 0.108;
  oval(body, shirt, 0, 0.53, 0, 0.21, 0.075, 0.118);
  oval(body, pants, 0, -0.004, 0, 0.18, 0.13, 0.12);
  cyl(body, skin, 0, 0.6, 0, 0.055, 0.14);
  // A collar at the neck, a belt at the waist and a hem at the bottom.
  const dim = new T.Color(shirt).multiplyScalar(0.78).getHex();
  cyl(body, dim, 0, 0.555, 0, 0.075, 0.04, 1.1).scale.z = 0.07;
  if (!chef && !staff && !(index % 2)) box(body, 0x2a1d16, 0, 0.06, 0, 0.34, 0.045, 0.23);
  oval(head, skin, 0, 0.132, 0.006, 0.154, 0.202, 0.168);
  // A narrower jaw and chin shape the face; the nose is slim and straight.
  oval(head, skin, 0, 0.065, 0.02, 0.13, 0.12, 0.135);
  box(head, skin, 0, 0.118, 0.168, 0.026, 0.06, 0.03).rotation.x = -0.25;
  const hair = [0x231a17, 0x462a1d, 0x191414, 0x653221, 0xb1814b, 0x302220][index % 6];
  oval(head, hair, 0, 0.251, -0.037, 0.164, 0.136, 0.161);
  if (index % 2) {
    body.scale.x = 0.904;
    oval(head, hair, 0, 0.134, -0.139, 0.16, 0.19, 0.11);
    oval(head, hair, 0, 0.182, -0.236, 0.116, 0.115, 0.126);
    if (index % 4 === 1) oval(head, hair, 0, 0.041, -0.234, 0.081, 0.169, 0.089);
    for (const a of [-1, 1]) oval(head, gold, 0.164 * a, 0.072, 0.018, 0.021, 0.031);
    if (!chef && !staff) cyl(body, shirt, 0, 0.021, 0, 0.264, 0.235, 0.69).scale.z = 0.179;
  } else if (!chef && !staff) {
    if (index % 4 === 0) oval(head, hair, 0, 0.033, 0.071, 0.139, 0.112, 0.102);
    for (let k = -1; k <= 1; k++) oval(head, hair, k * 0.088, 0.299, 0.062, 0.091, 0.086, 0.084);
  }
  for (let i of [-1, 1]) {
    oval(head, skin, 0.15 * i, 0.113, 0, 0.031, 0.05, 0.031);
    oval(head, 0xf4efe6, 0.062 * i, 0.151, 0.15, 0.026, 0.014, 0.01);
    oval(head, 0x2a1810, 0.062 * i, 0.151, 0.157, 0.013, 0.012, 0.008);
    oval(head, 0x39241e, 0.062 * i, 0.183, 0.15, 0.036, 0.007, 0.009);
  }
  oval(head, 0x743e32, 0, 0.055, 0.164, 0.037, 0.006, 0.007);
  if (chef) {
    cyl(head, 0xf6f2df, 0, 0.372, 0, 0.174, 0.166, 1.12);
    oval(head, 0xfffcf1, 0, 0.474, 0, 0.213, 0.097, 0.207);
    box(body, uniform, 0, 0.2, 0.118, 0.33, 0.56, 0.025);
    cyl(body, 0xba6030, 0, 0.126, 0, 0.247, 0.05).scale.z = 0.193;
    for (let i of [-1, 1]) box(body, uniform, 0.118 * i, 0.413, 0.128, 0.04, 0.24, 0.03);
    box(body, 0xd3954a, 0, 0.126, 0.193, 0.085, 0.053, 0.016);
  } else if (staff === 'manager' || staff === 'hr') {
    box(body, cream, 0, 0.348, 0.139, 0.13, 0.23, 0.034);
    box(body, gold, 0, 0.316, 0.17, 0.05, 0.234, 0.024);
    box(body, cream, 0.146, 0.33, 0.111, 0.09, 0.05, 0.027);
    if (staff === 'hr') oval(head, 0x30201e, 0, 0.22, -0.17, 0.143, 0.154, 0.136);
  } else if (staff) {
    cyl(head, uniform, 0, 0.303, -0.01, 0.187, 0.145, 1.05);
    oval(head, 0x064447, 0, 0.263, 0.148, 0.174, 0.026, 0.125);
    box(head, gold, 0, 0.326, 0.181, 0.093, 0.052, 0.026);
    box(body, uniform, 0, 0.2, 0.118, 0.33, 0.56, 0.025);
    box(body, uniform, 0, 0.076, -0.151, 0.36, 0.241, 0.057);
    for (let i of [-1, 1]) {
      box(body, 0x06454b, 0.125 * i, 0.426, 0, 0.041, 0.228, 0.266);
      box(body, 0xf4ae42, i * 0.224, 0.138, 0, 0.044, 0.062, 0.164);
    }
    box(body, 0xe59c36, 0, 0.153, 0.181, 0.437, 0.046, 0.046);
    box(body, cream, 0.094, 0.319, 0.175, 0.105, 0.059, 0.026);
  }
  if (rank >= 2 && (staff || chef)) {
    for (let j = 0; j < rank - 1; j++)
      box(body, gold, -0.13 + j * 0.05, 0.324, 0.183, 0.03, 0.068, 0.02);
    if (rank >= 3) box(body, uniform, 0, 0.46, 0.142, 0.27, 0.06, 0.042);
  }
  bake(body);
  bake(head);
  let limbs = [-1, 1].map((i) => {
    let hip = group(pelvis, i * 0.101, 0, 0),
      thigh = group(hip),
      knee = group(hip, 0, -0.36, 0),
      shin = group(knee);
    cyl(thigh, pants, 0, -0.167, 0, 0.081, 0.332, 1.19);
    oval(thigh, pants, 0, -0.343, 0, 0.082, 0.094, 0.083);
    cyl(shin, pants, 0, -0.164, 0, 0.064, 0.34, 1.28);
    cyl(shin, new T.Color(pants).multiplyScalar(0.75).getHex(), 0, -0.325, 0, 0.068, 0.03);
    oval(shin, 0x291f1c, 0, -0.36, 0.054, 0.084, 0.067, 0.154);
    oval(shin, 0x634532, 0, -0.401, 0.054, 0.086, 0.026, 0.155);
    let arm = group(spine, i * 0.225, 0.53, 0),
      sleeve = group(arm),
      elbow = group(arm, 0, -0.29, 0),
      fore = group(elbow);
    oval(sleeve, shirt, 0, -0.01, 0, 0.072, 0.07, 0.075);
    cyl(sleeve, shirt, 0, -0.085, 0, 0.066, 0.17, 1.08);
    cyl(sleeve, skin, 0, -0.225, 0, 0.052, 0.13, 1.12);
    oval(sleeve, skin, 0, -0.29, 0, 0.05, 0.052);
    cyl(fore, skin, 0, -0.11, 0, 0.042, 0.236, 1.38);
    oval(fore, skin, 0, -0.257, 0.018, 0.051, 0.079, 0.056);
    for (let segment of [thigh, shin, sleeve, fore]) bake(segment);
    return { i, hip, knee, arm, elbow };
  });
  let bite = oval(g, 0xe79533, 0, 0, 0, 0.045, 0.037);
  bite.visible = false;
  g.grip = () => limbs[0].elbow.localToWorld(new T.Vector3(0, -0.25, 0.02));
  g.cuisine = (c, flip, working) => {
    let a = limbs[0],
      b = limbs[1];
    spine.rotation.x = 0.08 + 0.13 * working + 0.044 * Math.sin(c * 2);
    spine.rotation.y = 0.135 * Math.sin(c * 2) * working;
    head.rotation.x = 0.28 - 0.14 * flip;
    a.arm.rotation.x = -0.4 - working * (0.43 + flip * 0.47 + 0.11 * Math.cos(c * 2));
    a.arm.rotation.z = 0.19 * Math.sin(c * 2) * working;
    a.elbow.rotation.x = -0.54 - 0.3 * working - 0.25 * flip;
    b.arm.rotation.x = -0.46 - 0.18 * Math.cos(c * 2);
    b.elbow.rotation.x = -0.73;
  };
  g.sit = (v) => (g.seated = v);
  g.reach = (target) => {
    g.handoff = runtime.time;
    if (target) g.turn = Math.atan2(target[0] - g.position.x, target[1] - g.position.z);
  };
  g.pose = (dt, loaded) => {
    let ease = 1 - Math.exp(-dt * 10),
      phase = g.phase || 0,
      walk = g.gait || 0;
    g.lower = (g.lower || 0) + ((g.seated ? 1 : 0) - (g.lower || 0)) * ease;
    g.hold = (g.hold || 0) + ((loaded ? 1 : 0) - (g.hold || 0)) * ease;
    let sit = g.lower,
      hold = g.hold * (1 - sit),
      step = walk * (1 - sit),
      reach = Math.sin(Math.PI * Math.min(1, (runtime.time - (g.handoff ?? -9)) / 0.52));
    let mouth = g.waiting ? 0 : sit * (0.5 - 0.5 * Math.cos((runtime.time - (g.mealTime || 0)) * 3.5));
    pelvis.position.y =
      0.79 -
      step * (0.06 + 0.048 * Math.cos(phase * 2)) -
      0.218 * sit +
      0.006 * Math.sin(runtime.time * 2 + index);
    spine.rotation.set(
      0.095 * step + 0.17 * reach + 0.14 * mouth,
      0.115 * step * Math.sin(phase) * (1 - hold),
      0.035 * step * Math.cos(phase),
    );
    if (g.turn !== undefined && reach > 0.01) {
      let delta = g.turn - g.rotation.y;
      spine.rotation.y +=
        Math.max(-0.64, Math.min(0.64, Math.atan2(Math.sin(delta), Math.cos(delta)))) * reach;
    }
    head.rotation.x = -0.065 * step + 0.23 * mouth + 0.08 * hold;
    head.rotation.y = 0.07 * Math.sin(runtime.time * 1.33 + index) * (1 - step);
    for (let { i, hip, knee, arm, elbow } of limbs) {
      // Straight contact travel plants the foot. The return arc lifts the knee.
      const cycle = (((phase / (2 * Math.PI) + (i < 0 ? 0.5 : 0)) % 1) + 1) % 1;
      const u = Math.max(0, 2 * cycle - 1);
      const travel = cycle < 0.5 ? 0.38 - 1.52 * cycle : -0.38 + 0.76 * u * u * (3 - 2 * u);
      const lift = 0.156 * Math.sin(Math.PI * u) * step;
      const vertical = Math.max(0.36, pelvis.position.y - 0.072 - lift);
      const bend = 2 * Math.acos(Math.min(1, Math.hypot(vertical, travel * step) / 0.72));
      const swing = (travel * step) / 0.38;
      hip.rotation.x = (-Math.atan2(travel * step, vertical) - bend * 0.5) * (1 - sit) - 1.51 * sit;
      knee.rotation.x = bend * (1 - sit) + 1.32 * sit;
      let eat = i < 0 ? mouth : 0;
      arm.rotation.x =
        (0.51 * swing - 0.07) * (1 - hold) * (1 - sit) -
        0.81 * hold -
        0.61 * sit -
        (1.16 - 0.8 * hold) * reach -
        0.22 * eat;
      arm.rotation.z = i * (0.055 - 0.126 * hold - 0.12 * eat);
      elbow.rotation.x = -0.23 - 0.9 * hold - 1.02 * sit - 0.97 * eat - 0.28 * reach;
      if (i < 0 && eat > 0.13) {
        let pt = elbow.localToWorld(new T.Vector3(0, -0.265, 0.044));
        bite.position.copy(g.worldToLocal(pt));
      }
    }
    bite.visible = mouth > 0.2 && mouth < 0.96;
    g.trayY = pelvis.position.y + 0.362 + 0.14 * reach;
  };
  return g;
}
