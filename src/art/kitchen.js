import { T, bake, box, cream, cyl, geo, group, mats, oval, shape, steel, wood } from './engine.js';
import { leaf, chai, jalebi, loaf } from './details.js';

export function meal(p, id, n) {
  let g = group(p);
  cyl(g, cream, 0, 0.03, 0, 0.26, 0.052, 1.08);
  if (id === 4) {
    loaf(g, 0, 0.162, 0, 0.221);
  } else if (id === 1) {
    chai(g, 0, 0.06, 0, 0.142);
  } else if (!n && !id) {
    oval(g, 0xd49141, 0, 0.095, 0, 0.205, 0.061);
    oval(g, 0x496326, 0, 0.14, 0, 0.217, 0.025);
    oval(g, 0xb15b13, 0, 0.17, 0, 0.19, 0.08);
    oval(g, 0xf1b558, 0, 0.239, 0, 0.205, 0.092);
    for (let j = 0; j < 8; j++)
      oval(g, cream, Math.sin(j * 4) * 0.105, 0.319, Math.cos(j * 4) * 0.09, 0.016, 0.006, 0.008);
  } else if (n === 2 && !id) {
    leaf(g, 0, 0.079, 0, 0.424);
    cyl(g, 0xd78d35, 0, 0.15, 0, 0.096, 0.55, 0.8).rotation.z = 1.57;
  } else if (id === 3) {
    jalebi(g, 0, 0.115, 0, 0.221);
  } else {
    cyl(g, steel, -0.1, 0.1, 0, 0.103, 0.11, 1.1);
    cyl(g, 0x9e3811, -0.1, 0.16, 0, 0.105, 0.009);
    for (let i of [-1, 1]) oval(g, n === 2 ? cream : 0xe6aa60, 0.1, 0.12, 0.105 * i, 0.122, 0.08, 0.106);
  }
  return g;
}
