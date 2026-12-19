import { gold, box, cream, cyl, group, oval, steel } from './engine.js';
import { leaf, chai, jalebi, loaf } from './details.js';

function bowl(g, x, z, r, c) {
  cyl(g, steel, x, 0.097, z, r * 0.82, 0.092, 1.27);
  cyl(g, c, x, 0.145, z, r * 0.92, 0.016);
}
function garnish(g, x, y, z, c) {
  for (let i = 0; i < 5; i++)
    oval(
      g,
      c,
      x + 0.052 * Math.cos(i * 2.52),
      y,
      z + 0.05 * Math.sin(i * 2.52),
      0.018,
      0.011,
      0.009,
    ).rotation.y = i;
}
export function meal(p, id, n) {
  const g = group(p);
  cyl(g, steel, 0, 0.03, 0, 0.303, 0.046, 1.1);
  cyl(g, gold, 0, 0.05, 0, 0.331, 0.012);
  cyl(g, cream, 0, 0.056, 0, 0.308, 0.012);
  cyl(g, 0xfff0ce, 0, 0.063, 0, 0.283, 0.006);
  if (id === 4) {
    loaf(g, -0.096, 0.143, 0, 0.184);
    box(g, 0xffdb63, -0.096, 0.146, 0.07, 0.314, 0.025, 0.18);
    chai(g, 0.184, 0.065, -0.023, 0.097);
  } else if (id === 1) {
    chai(g, -0.106, 0.06, -0.067, 0.145);
    for (let i = 0; i < 3; i++) cyl(g, 0xd9923a, 0.143, 0.086 + i * 0.036, 0.1, 0.085, 0.033);
    cyl(g, 0xe19a2e, 0.143, 0.149, -0.103, 0.103, 0.179, 0.068).rotation.z = -0.23;
  } else if (id === 0 && !n) {
    oval(g, 0xd49141, -0.081, 0.098, -0.03, 0.175, 0.052);
    oval(g, 0x49802d, -0.081, 0.14, -0.03, 0.182, 0.026);
    oval(g, 0xce7013, -0.081, 0.177, -0.03, 0.168, 0.079);
    oval(g, 0xf2af53, -0.081, 0.238, -0.03, 0.181, 0.081);
    garnish(g, -0.081, 0.316, -0.03, cream);
    bowl(g, 0.191, -0.092, 0.084, 0x368431);
    bowl(g, 0.184, 0.093, 0.081, 0xbe421e);
    oval(g, 0x35732a, -0.048, 0.092, 0.202, 0.143, 0.027, 0.024).rotation.y = -0.144;
  } else if (id === 0) {
    leaf(g, 0, 0.067, 0, 0.411);
    cyl(g, 0xe29936, -0.008, 0.157, -0.071, 0.098, 0.455, 0.74).rotation.z = 1.57;
    for (let j = -1; j <= 1; j++)
      bowl(g, j * 0.158, 0.123, 0.073, [0xedefcf, 0xd36222, 0x44952b][j + 1]);
  } else if (id === 3) {
    jalebi(g, -0.079, 0.111, 0, 0.17);
    bowl(g, 0.167, 0.031, 0.115, 0xffedbd);
    garnish(g, 0.167, 0.16, 0.031, 0x859639);
  } else {
    bowl(g, -0.113, -0.034, 0.147, 0xb23b15);
    box(g, 0xffe36a, -0.13, 0.16, -0.046, 0.071, 0.035, 0.067);
    garnish(g, -0.113, 0.16, -0.034, 0x37783c);
    for (let a of [-1, 1]) loaf(g, 0.132, 0.116, 0.093 * a, 0.123);
    oval(g, 0xffcf26, -0.089, 0.093, 0.184, 0.053, 0.031, 0.051);
    garnish(g, 0.005, 0.088, 0.175, 0xde8dbd);
  }
  return g;
}
