import { T, box, cyl, group, shadow, shape, steel, surface, wood } from './engine.js';
import { heightOf, shopFloor } from '../content/town.js';
import { kinds } from '../content/buildings.js';
import { nightWindows, roomLight } from './glow.js';

// The building kit. Every size is in real metres: a floor is 3.2 m, a shop
// floor 4.3 m and a door 2.1 m. Windows are painted on a repeating picture that
// takes the colour of the wall, so a tower costs little more than a house.
const white = 0xffffff,
  navy = 0x203b52,
  pane = 0x5c8fa8,
  frame = 0x2b3640,
  sill = 0xe8e2d4,
  leaf = 0x4fae4e;
export const walls = [
  0xff9f7f, 0x9fd4f2, 0xffd487, 0xb7a6f2, 0x8fdcc3, 0xf7a8bd, 0xf7ead2, 0x9ae0e0, 0xffa765,
];
const trims = [0xd94b3a, 0x2f6fc4, 0x1f8f7f, 0xe0902c, 0x7b4fd0];
const bay = 3.2;
// Where each wall picture has its window in a 128-pixel cell: x, y, w, h.
const panes = {
  home: [28, 26, 72, 70],
  glass: [3, 12, 122, 112],
  brick: [30, 26, 66, 70],
  band: [0, 28, 128, 68],
  arch: [34, 22, 60, 84],
};
function lights(m, name) {
  const [a, b, w, h] = panes[name],
    glass = name === 'glass';
  m.userData.glow = glass ? 0.75 : 1.1;
  return nightWindows(m, (c, s) => {
    const k = s / 128;
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        // Offices light whole floors more often than homes light rooms.
        const lamp = roomLight(i + (glass ? 0 : 3 * j), j, glass ? 0.42 : 0.55);
        if (!lamp) continue;
        c.fillStyle = glass ? '#f2e4c4' : lamp;
        if (glass) c.globalAlpha = 0.55 + 0.45 * ((i + j) % 3 === 0);
        c.fillRect((i * 128 + a) * k, (j * 128 + b) * k, w * k, h * k);
        c.globalAlpha = 1;
      }
  });
}
// One picture holds four bays by four floors.
function skinOf(glass) {
  const m = surface(glass ? 'glass-wall' : 'home-wall', 512, 512, (c, w) => {
    const s = w / 4;
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, w, w);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const x = i * s,
          y = j * s,
          n = (i * 5 + j * 3) % 7;
        const sky = c.createLinearGradient(x, y, x + s, y + s);
        sky.addColorStop(0, n % 3 ? '#4d86a8' : '#7fb4cc');
        sky.addColorStop(1, n % 2 ? '#24485f' : '#2f5c77');
        c.fillStyle = sky;
        if (glass) {
          // Bright blue curtain wall with a sky reflection across it.
          const blue = c.createLinearGradient(x, y, x + s * 0.6, y + s);
          blue.addColorStop(0, n % 3 ? '#8fcaf0' : '#a9dbf7');
          blue.addColorStop(0.55, '#4f9ad0');
          blue.addColorStop(1, n % 2 ? '#2f6fa6' : '#3a7db4');
          c.fillStyle = blue;
          c.fillRect(x + 3, y + 12, s - 6, s - 16);
          c.fillStyle = '#ffffff40';
          c.beginPath();
          c.moveTo(x + 3, y + s * 0.55);
          c.lineTo(x + s * 0.45, y + 12);
          c.lineTo(x + s * 0.62, y + 12);
          c.lineTo(x + 3, y + s * 0.8);
          c.fill();
          c.fillStyle = '#ffffffaa';
          c.fillRect(x + s / 2 - 1, y + 12, 3, s - 16);
          continue;
        }
        c.fillRect(x + 28, y + 26, s - 56, s - 58);
        // Curtains, a frame line and the shade under each sill.
        if (n % 3 === 1) {
          c.fillStyle = '#fff3d6cc';
          c.fillRect(x + 30, y + 28, 17, s - 62);
          c.fillRect(x + s - 47, y + 28, 17, s - 62);
        }
        c.fillStyle = '#f4f8f8';
        c.fillRect(x + s / 2 - 2, y + 26, 4, s - 58);
        c.fillRect(x + 24, y + s - 34, s - 48, 7);
        c.fillStyle = '#00000024';
        c.fillRect(x + 24, y + s - 27, s - 48, 6);
        c.fillRect(x, y + s - 4, s, 4);
      }
  });
  if (!m.vertexColors) {
    m.map.wrapS = m.map.wrapT = T.RepeatWrapping;
    m.vertexColors = true;
    m.roughness = glass ? 0.45 : 0.85;
    lights(m, glass ? 'glass' : 'home');
  }
  return m;
}
// Three more walls: brick with tall panes, long office windows, and arches.
const pictures = {
  brick(c, w, s) {
    c.fillStyle = '#0000001c';
    for (let r = 0; r < 64; r++) {
      c.fillRect(0, r * 8, w, 1.6);
      for (let i = 0; i < 26; i++) c.fillRect(i * 20 + (r % 2) * 10, r * 8, 1.6, 8);
    }
    cells(c, s, (x, y, n) => {
      c.fillStyle = '#f7f1e4';
      c.fillRect(x + 24, y + 20, s - 48, s - 44);
      c.fillStyle = n % 3 ? '#33556a' : '#58839a';
      for (const u of [0, 1])
        for (const v of [0, 1]) c.fillRect(x + 30 + u * 35, y + 26 + v * 37, 31, 33);
    });
  },
  band(c, w, s) {
    for (let j = 0; j < 4; j++) {
      const sky = c.createLinearGradient(0, j * s + 30, 0, j * s + 100);
      sky.addColorStop(0, '#6fa9c4');
      sky.addColorStop(1, '#274c63');
      c.fillStyle = sky;
      c.fillRect(0, j * s + 28, w, 68);
      c.fillStyle = '#eef3f4';
      for (let i = 0; i < 8; i++) c.fillRect((i * s) / 2 - 2, j * s + 28, 4, 68);
      c.fillStyle = '#00000022';
      c.fillRect(0, j * s + 96, w, 6);
    }
  },
  arch(c, w, s) {
    cells(c, s, (x, y, n) => {
      const hole = (inset, color) => {
        c.fillStyle = color;
        c.beginPath();
        c.arc(x + s / 2, y + 46, s / 2 - 34 - inset, Math.PI, 0);
        c.lineTo(x + s - 34 - inset, y + s - 22 - inset);
        c.lineTo(x + 34 + inset, y + s - 22 - inset);
        c.fill();
      };
      hole(-7, '#fffaf0');
      hole(0, n % 3 ? '#3d6277' : '#6c98ab');
      c.fillStyle = '#fffaf0';
      c.fillRect(x + s / 2 - 2, y + 18, 4, s - 42);
      c.fillRect(x + 34, y + 64, s - 68, 4);
      c.fillStyle = '#0000001f';
      c.fillRect(x, y + s - 8, s, 5);
    });
  },
};
function cells(c, s, draw) {
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) draw(i * s, j * s, (i * 5 + j * 3) % 7);
}
function wallOf(name) {
  if (!pictures[name]) return skinOf(name === 'glass' ? 1 : 0);
  const m = surface(name + '-wall', 512, 512, (c, w) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, w, w);
    pictures[name](c, w, w / 4);
  });
  if (!m.vertexColors) {
    m.map.wrapS = m.map.wrapT = T.RepeatWrapping;
    m.vertexColors = true;
    m.roughness = 0.85;
    lights(m, name);
  }
  return m;
}
function skin(p, c, glass, x, y, z, w, h, d, floors) {
  const g = new T.BoxGeometry(w, h, d),
    uv = g.attributes.uv;
  for (let i = 0; i < 24; i++) {
    const face = i >> 2;
    // The roof and the floor show plain wall.
    if (face === 2 || face === 3) uv.setXY(i, 0.004, 0.012);
    else uv.setXY(i, (uv.getX(i) * Math.round((face < 2 ? d : w) / bay)) / 4, (uv.getY(i) * floors) / 4);
  }
  const m = shape(p, g, typeof glass === 'string' ? wallOf(glass) : skinOf(glass), x, y, z, 1, 1, 1);
  m.userData.tint = new T.Color(c);
}
// Shop windows, one real door and an awning on both street sides.
function shops(p, x, z, w, d, n, trim) {
  const count = Math.max(2, Math.round(w / 4)),
    step = w / count;
  for (const s of [-1, 1]) {
    const face = z + (s * d) / 2;
    for (let i = 0; i < count; i++) {
      const u = x + (i + 0.5) * step - w / 2;
      if (i === n % count) {
        box(p, wood, u, 1.12, face + s * 0.05, 1.3, 2.24, 0.16);
        box(p, pane, u, 1.12, face + s * 0.12, 0.9, 1.9, 0.08);
      } else box(p, pane, u, 1.65, face + s * 0.05, step - 0.7, 2.3, 0.12);
    }
    box(p, trim, x, 3.65, face + s * 0.08, w - 0.4, 0.8, 0.2);
    box(p, n % 2 ? white : trim, x, 3.05, face + s * 0.7, w - 1, 0.1, 1.5).rotation.x = s * 0.24;
  }
}
function rooftop(p, x, z, w, d, h, n) {
  box(p, white, x, h + 0.12, z, w + 0.5, 0.5, d + 0.5);
  box(p, n % 3 ? 0x9aa4ac : 0x86c96a, x, h + 0.34, z, w - 0.5, 0.16, d - 0.5);
  box(p, 0xe9e2d2, x - w * 0.24, h + 1.6, z - d * 0.2, 3.4, 2.6, 3);
  if (n % 2)
    for (const s of [0, 1]) cyl(p, 0x2b3138, x + w * 0.22 + s * 2, h + 1.2, z - d * 0.22, 0.8, 1.7);
  else
    for (const s of [0, 1, 2])
      box(p, 0x24446e, x + w * 0.12 + s * 1.9, h + 0.95, z + d * 0.12, 1.6, 0.08, 2.6).rotation.x = 0.4;
  if (n % 3 === 0)
    for (const s of [-1, 1]) box(p, leaf, x + s * w * 0.32, h + 0.8, z + d * 0.33, 3, 0.8, 1.2);
}
export function building(
  p,
  [x, z, w, d, floors, colour = 0, glass = 0],
  { n = 0, level = 0, open } = {},
) {
  const c = walls[colour % walls.length],
    h = heightOf(floors),
    trim = trims[(n + colour) % trims.length];
  // Seen from far away a building is its coloured walls and its roof.
  if (level === 2) {
    skin(p, c, glass, x, h / 2, z, w, h, d, floors);
    box(p, white, x, h + 0.2, z, w + 0.5, 0.6, d + 0.5);
    return;
  }
  // At middle distance the shop front is one band of glass under one sign.
  if (level === 1) {
    box(p, navy, x, shopFloor / 2, z, w - 0.1, shopFloor, d - 0.1);
    box(p, pane, x, 1.65, z, w - 1.4, 2.3, d + 0.1);
    box(p, trim, x, 3.65, z, w - 0.4, 0.8, d + 0.2);
    skin(p, c, glass, x, (h + shopFloor) / 2, z, w, h - shopFloor, d, floors - 1);
    return rooftop(p, x, z, w, d, h, n);
  }
  shadow(p, x + 1, z + 0.6, w * 1.4, d * 1.45);
  box(p, navy, x, shopFloor / 2, z, w - 0.1, shopFloor, d - 0.1);
  shops(p, x, z, w, d, n, trim);
  const upper = floors - 1,
    rise = h - shopFloor;
  if (glass && upper > 6) {
    // Towers step back near the top.
    const set = Math.round(upper * 0.28),
      part = (rise * (upper - set)) / upper;
    skin(p, c, 1, x, shopFloor + part / 2, z, w, part, d, upper - set);
    box(p, white, x, shopFloor + part + 0.15, z, w + 0.4, 0.4, d + 0.4);
    w *= 0.8;
    d *= 0.8;
    skin(p, c, 1, x, h - (rise - part) / 2, z, w, rise - part, d, set);
    cyl(p, steel, x, h + 4, z, 0.12, 8);
  } else skin(p, c, glass, x, shopFloor + rise / 2, z, w, rise, d, upper);
  box(p, white, x, shopFloor + 0.05, z, w + 0.3, 0.3, d + 0.3);
  // Balconies stand out from the front and the back.
  if (!glass && floors > 3)
    for (const s of [-1, 1])
      for (let f = 1; f < floors; f++)
        for (const u of f % 2 ? [-0.31, 0.31] : [0]) {
          const at = shopFloor + (f - 1) * 3.2 + 0.1,
            face = z + (s * d) / 2;
          box(p, white, x + u * w, at, face + s * 0.6, 3, 0.16, 1.2);
          box(p, trim, x + u * w, at + 0.55, face + s * 1.17, 3, 0.95, 0.08);
        }
  if (!open) rooftop(p, x, z, w, d, h, n);
  else box(p, white, x, h - 0.27, z, w + 0.6, 0.42, d + 0.6);
}
// Wall colours for each kind of wall.
export const tones = {
  home: walls,
  arch: [0xf6e3c0, 0xffd0a6, 0xf9c3cf, 0xc9dcf4, 0xd8eccb, 0xffe29a],
  brick: [0xd9785a, 0xc4634a, 0xe0a06f, 0xb5735c, 0xe9c39a],
  band: [0xf4f1ea, 0xcfe0ea, 0xf3d9b8, 0xd5e6d2, 0xe6d4e4],
  glass: [0xa6d8f5, 0xb2dcff, 0xbcc8f5, 0x98cdf0, 0xc8e2f5],
};
// Unit shapes with few faces. Merged models need numbered corners.
const units = {};
function unit(name, make) {
  if (units[name]) return units[name];
  let g = make();
  if (g.index) g = g.toNonIndexed();
  g.computeVertexNormals();
  g.setIndex([...Array(g.attributes.position.count).keys()]);
  return (units[name] = g);
}
const post = (p, c, x, y, z, r, h, top = 1) =>
  shape(
    p,
    unit('post' + top, () => new T.CylinderGeometry(top, 1, 1, 8)),
    c,
    x,
    y,
    z,
    r,
    h,
    r,
  );
export const gem = (p, c, x, y, z, a, b, d = a) =>
  shape(
    p,
    unit('gem', () => new T.IcosahedronGeometry(1, 0)),
    c,
    x,
    y,
    z,
    a,
    b,
    d,
  );
const prism = () => {
  const s = new T.Shape([new T.Vector2(-0.5, 0), new T.Vector2(0.5, 0), new T.Vector2(0, 1)]);
  return new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false })
    .translate(0, 0, -0.5)
    .rotateY(Math.PI / 2);
};
const slope = () =>
  new T.CylinderGeometry(0.76, 1, 1, 4).rotateY(Math.PI / 4).scale(Math.SQRT1_2, 1, Math.SQRT1_2);
const vault = () => new T.CylinderGeometry(0.5, 0.5, 1, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2);
const half = () => new T.SphereGeometry(1, 12, 5, 0, 2 * Math.PI, 0, Math.PI / 2);
const slate = 0x6f7f8c,
  tile = 0xc7573c,
  deck = 0xc98a52;
function parapet(p, w, d, h, floor = 0xb9bfc2) {
  for (const s of [-1, 1]) {
    box(p, white, 0, h + 0.35, s * (d / 2 - 0.15), w, 0.8, 0.3);
    box(p, white, s * (w / 2 - 0.15), h + 0.35, 0, 0.3, 0.8, d);
  }
  box(p, floor, 0, h + 0.06, 0, w - 0.3, 0.14, d - 0.3);
}
function tank(p, x, h, z) {
  post(p, 0x2b3138, x, h + 1.1, z, 0.85, 1.8);
  post(p, 0x2b3138, x, h + 2.1, z, 0.4, 0.25);
}
const hut = (p, x, h, z) => {
  box(p, 0xefe7d6, x, h + 1.35, z, 3, 2.6, 2.8);
  box(p, slate, x, h + 2.72, z, 3.3, 0.16, 3.1);
};
const roofs = {
  gable(p, w, d, h) {
    shape(p, unit('prism', prism), tile, 0, h, 0, w, 3.1, d + 1.2).rotation.y = 0;
    box(p, 0xb5735c, w * 0.28, h + 2.4, -d * 0.18, 0.9, 2.2, 0.9);
  },
  tank(p, w, d, h) {
    parapet(p, w, d, h);
    hut(p, -w * 0.22, h, -d * 0.2);
    tank(p, w * 0.12, h, -d * 0.24);
    tank(p, w * 0.32, h, -d * 0.24);
    // Washing dries on a line.
    for (const s of [0, 1]) box(p, 0x8a6a4a, -w * 0.3 + s * w * 0.6, h + 0.95, d * 0.2, 0.09, 1.7, 0.09);
    for (let i = 0; i < 4; i++)
      box(
        p,
        [0xef5841, 0xffffff, 0x3f8fd0, 0xffc53d][i],
        (i - 1.5) * w * 0.13,
        h + 1.35,
        d * 0.2,
        w * 0.1,
        0.8,
        0.05,
      );
  },
  solar(p, w, d, h) {
    parapet(p, w, d, h);
    hut(p, w * 0.24, h, -d * 0.2);
    for (let i = 0; i < 4; i++)
      box(p, 0x24446e, (i - 1.5) * w * 0.21, h + 0.8, d * 0.18, w * 0.18, 0.09, 3.2).rotation.x = 0.4;
    box(p, 0xd7dbdc, -w * 0.22, h + 0.7, -d * 0.22, 1.8, 1.1, 1.4);
  },
  garden(p, w, d, h) {
    parapet(p, w, d, h, 0x7cc653);
    hut(p, -w * 0.24, h, -d * 0.2);
    box(p, deck, w * 0.16, h + 0.16, d * 0.1, w * 0.5, 0.1, d * 0.45);
    for (let i = 0; i < 5; i++)
      gem(p, i % 2 ? leaf : 0x86c24a, (i - 2) * w * 0.2, h + 0.7, d * 0.36, 0.9, 0.75);
    gem(p, 0x3f9d4c, w * 0.34, h + 1.6, -d * 0.28, 1.2, 1.5);
  },
  cupola(p, w, d, h) {
    parapet(p, w, d, h);
    post(p, 0xfff3dc, 0, h + 1.9, d * 0.16, 2.9, 3.6);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + 0.39;
      box(p, pane, Math.sin(a) * 2.72, h + 2, d * 0.16 + Math.cos(a) * 2.72, 1.2, 2.2, 0.12).rotation.y =
        a;
    }
    shape(p, unit('half', half), 0x1f8f7f, 0, h + 3.7, d * 0.16, 3.1, 2.7, 3.1);
    post(p, 0xf4b73a, 0, h + 7, d * 0.16, 0.12, 1.6);
  },
  steps(p, w, d, h) {
    parapet(p, w, d, h);
    hut(p, 0, h, -d * 0.2);
    for (const s of [-1, 1]) gem(p, leaf, s * w * 0.32, h + 0.8, d * 0.3, 1.2, 0.8);
    post(p, 0xef5841, -w * 0.18, h + 2.3, d * 0.16, 1.7, 0.6, 0.1);
    box(p, 0x8a6a4a, -w * 0.18, h + 1.1, d * 0.16, 0.1, 2.2, 0.1);
  },
  mansard(p, w, d, h) {
    shape(p, unit('slope', slope), slate, 0, h + 1.5, 0, w * 1.02, 3, d * 1.03);
    box(p, 0x8c9aa5, 0, h + 3.04, 0, w * 0.72, 0.1, d * 0.72);
    for (const s of [-1, 1])
      for (const u of [-0.28, 0, 0.28]) {
        box(p, white, u * w, h + 1.3, s * d * 0.44, 1.7, 2, 1.5);
        box(p, pane, u * w, h + 1.35, s * (d * 0.44 + 0.76), 1.1, 1.4, 0.08);
      }
    for (const s of [-1, 1]) box(p, 0xb5735c, s * w * 0.3, h + 3.6, 0, 1, 1.9, 1.4);
  },
  vault(p, w, d, h) {
    const g = shape(p, unit('vault', vault), 0x35b39c, 0, h, 0, w, 7.4, d + 0.8);
    g.scale.set(w + 0.6, 6.2, d + 0.8);
    for (const u of [-0.3, 0, 0.3]) box(p, 0xcdf3ea, u * w, h + 2.6, 0, 1.2, 1.1, d * 0.72);
  },
  deck(p, w, d, h) {
    parapet(p, w, d, h, deck);
    hut(p, -w * 0.32, h, -d * 0.22);
    for (const u of [-0.05, 0.16, 0.36]) {
      box(p, 0x203b52, u * w, h + 1.2, d * 0.14, 0.09, 2.3, 0.09);
      post(
        p,
        [0xef5841, 0xffb22b, 0x08af9b][Math.round(u * 5 + 0.3) % 3],
        u * w,
        h + 2.4,
        d * 0.14,
        1.5,
        0.5,
        0.08,
      );
      box(p, white, u * w, h + 0.8, d * 0.14, 1, 0.08, 1);
    }
    for (const u of [0, 0.3]) gem(p, leaf, u * w, h + 0.8, -d * 0.32, 1.1, 0.8);
  },
  dome(p, w, d, h) {
    parapet(p, w, d, h);
    post(p, 0xfff3dc, 0, h + 1.2, 0, 4.4, 2.2);
    shape(p, unit('half', half), 0x2f8fc4, 0, h + 2.3, 0, 4.5, 3.9, 4.5);
    post(p, 0xf4b73a, 0, h + 6.9, 0, 0.16, 1.8);
    for (const s of [-1, 1]) gem(p, leaf, s * w * 0.38, h + 0.8, d * 0.24, 1, 0.8);
  },
  mast(p, w, d, h) {
    parapet(p, w, d, h);
    box(p, 0xd7dbdc, 0, h + 1.4, 0, w * 0.42, 2.6, d * 0.4);
    post(p, white, 0, h + 7, 0, 0.22, 9, 0.4);
    for (const s of [-1, 1]) box(p, 0x9aa4ac, s * w * 0.32, h + 0.9, d * 0.2, 2.4, 1.4, 2.4);
  },
};
const plaster = 0xe6dcc8;
// A real window: dark frame, recessed glass, a centre mullion, a transom on
// tall panes and a stone sill. It faces +z, turned by "turn".
function glaze(p, x, y, z, w, h, turn = 0) {
  const g = group(p, x, y, z);
  g.rotation.y = turn;
  box(g, frame, 0, 0, 0, w + 0.12, h + 0.12, 0.1);
  box(g, pane, 0, 0, 0.02, w, h, 0.08);
  if (w > 0.8) box(g, frame, 0, 0, 0.07, 0.05, h, 0.03);
  if (h > 1.7) box(g, frame, 0, h * 0.25, 0.07, w, 0.05, 0.03);
  box(g, sill, 0, -h / 2 - 0.09, 0.08, w + 0.25, 0.07, 0.2);
}
// The courtyard side has a back door, windows and pots on the sills.
function rear(p, w, d, n, trim) {
  const count = Math.round(w / 3);
  for (let i = 0; i < count; i++) {
    const u = (i - (count - 1) / 2) * (w / count),
      z = -d / 2;
    if (i === (n + 1) % count) {
      box(p, trim, u, 1.1, z, 1.05, 2.2, 0.14);
      box(p, white, u, 2.5, z - 0.4, 1.7, 0.12, 0.9);
      continue;
    }
    glaze(p, u, 1.9, z - 0.02, 1.2, 1.3, Math.PI);
    if (i % 2) gem(p, leaf, u, 1.1, z - 0.2, 0.6, 0.28, 0.25);
  }
  box(p, 0xcfc4ae, 0, 0.25, 0, w - 0.02, 0.5, d + 0.02);
}
const fronts = {
  shop(p, w, d, n, trim) {
    const count = Math.max(2, Math.round(w / 4)),
      step = w / count,
      face = d / 2;
    box(p, plaster, 0, shopFloor / 2, -0.3, w - 0.06, shopFloor, d - 0.6);
    box(p, navy, 0, shopFloor / 2, face - 0.3, w - 0.04, shopFloor, 0.54);
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) * step - w / 2;
      if (i === n % count) {
        box(p, wood, u, 1.12, face, 1.4, 2.24, 0.16);
        box(p, pane, u, 1.25, face + 0.07, 0.95, 1.5, 0.08);
        box(p, 0xd9b45c, u + 0.38, 1.05, face + 0.13, 0.04, 0.3, 0.04);
        continue;
      }
      glaze(p, u, 1.75, face, step - 0.6, 2.3);
      box(p, 0x8a8172, u, 0.3, face + 0.02, step - 0.4, 0.6, 0.14);
    }
    box(p, trim, 0, 3.72, face + 0.05, w - 0.3, 0.85, 0.24);
    for (let i = 0; i < Math.round(w / 1.5); i++) {
      const m = Math.round(w / 1.5),
        a = (w - 0.8) / m;
      box(p, i % 2 ? white : trim, (i - (m - 1) / 2) * a, 3.02, face + 0.75, a, 0.1, 1.6).rotation.x =
        0.24;
    }
  },
  arcade(p, w, d, n, trim) {
    const count = Math.round(w / 3);
    box(p, plaster, 0, shopFloor / 2, -1.2, w - 0.06, shopFloor, d - 2.5);
    box(p, navy, 0, shopFloor / 2, d / 2 - 2.5, w - 0.08, shopFloor, 0.4);
    for (let i = 0; i < count; i++) {
      const u = (i - (count - 1) / 2) * (w / count);
      if (i === n % count) box(p, wood, u, 1.2, d / 2 - 2.2, 1.3, 2.4, 0.14);
      else glaze(p, u, 1.6, d / 2 - 2.2, 1.9, 2.5);
    }
    // People walk through behind the columns.
    for (let i = 0; i <= count; i++) {
      const x = (i / count - 0.5) * (w - 0.6);
      box(p, 0xfff3dc, x, shopFloor / 2, d / 2 - 0.3, 0.45, shopFloor, 0.45);
      // Each column stands on a plinth and carries a capital.
      box(p, 0xd8cdb8, x, 0.25, d / 2 - 0.3, 0.62, 0.5, 0.62);
      box(p, 0xfff8ea, x, shopFloor - 0.88, d / 2 - 0.3, 0.6, 0.16, 0.6);
    }
    box(p, 0xfff3dc, 0, shopFloor - 0.4, d / 2 - 0.3, w, 0.8, 0.6);
    box(p, trim, 0, shopFloor - 0.4, d / 2 + 0.03, w * 0.6, 0.55, 0.1);
  },
  home(p, w, d, n, trim) {
    const count = Math.round(w / 3);
    box(p, plaster, 0, shopFloor / 2, 0, w - 0.04, shopFloor, d - 0.04);
    for (let i = 0; i < count; i++) {
      const u = (i - (count - 1) / 2) * (w / count);
      if (i === n % count) {
        box(p, trim, u, 1.75, d / 2, 1.1, 2.2, 0.14);
        box(p, 0xb9b2a4, u, 0.32, d / 2 + 0.5, 1.8, 0.64, 1.1);
        box(p, white, u, 3.05, d / 2 + 0.4, 2, 0.14, 1);
      } else {
        glaze(p, u, 2.1, d / 2, 1.35, 1.55);
        box(p, 0x8a5a3c, u, 1.12, d / 2 + 0.22, 1.5, 0.22, 0.3);
        box(p, leaf, u, 1.28, d / 2 + 0.22, 1.4, 0.16, 0.26);
      }
    }
  },
  hall(p, w, d, n, trim) {
    const count = Math.round(w / 3.4);
    box(p, 0xf3ead8, 0, shopFloor / 2, 0, w, shopFloor, d);
    for (const s of [-1, 1])
      for (let i = 0; i < count; i++)
        glaze(p, (i - (count - 1) / 2) * (w / count), 1.9, (s * d) / 2, 2.2, 3.0, s < 0 ? Math.PI : 0);
    box(p, trim, 0, 3.95, d / 2 + 0.9, w * 0.5, 0.3, 2);
    for (const s of [-1, 1]) post(p, 0xfff3dc, s * w * 0.22, 1.9, d / 2 + 1.6, 0.2, 3.8);
  },
};
// One shared model, standing at the origin with its front to +z. Level 0 is
// for the street, level 1 for views from above and level 2 for the horizon.
export function drawKind(p, name, level = 0) {
  const { w, d, floors, wall, base, roof, balcony } = kinds[name],
    n = Object.keys(kinds).indexOf(name),
    h = heightOf(floors),
    trim = trims[n % trims.length],
    rise = h - shopFloor;
  if (level === 2) {
    skin(p, 0xffffff, wall, 0, h / 2, 0, w, h, d, floors);
    box(p, roof === 'gable' ? tile : roof === 'garden' ? 0x7cc653 : 0xd3d3cb, 0, h + 0.3, 0, w, 0.7, d);
    return;
  }
  if (level) {
    box(p, plaster, 0, shopFloor / 2, 0, w - 0.05, shopFloor, d - 0.05);
    if (base !== 'home') box(p, navy, 0, shopFloor / 2, d / 2 - 0.2, w - 0.04, shopFloor, 0.44);
    box(p, pane, 0, 1.8, 0, w - 1.6, 1.9, d + 0.1);
    box(p, base === 'arcade' ? 0xfff3dc : trim, 0, 3.7, d / 2, w - 0.3, 0.8, 0.3);
    if (base === 'shop') box(p, trim, 0, 3, d / 2 + 0.75, w - 0.8, 0.1, 1.6).rotation.x = 0.24;
  } else {
    fronts[base](p, w, d, n, trim);
    if (base !== 'hall') rear(p, w, d, n, trim);
    // The end of a row shows windows at street level as well.
    for (const s of [-1, 1])
      for (const t of [-0.22, 0.18]) {
        glaze(p, (s * w) / 2, 2.1, t * d, 1.25, 1.45, (s * Math.PI) / 2);
      }
    // A moulded cornice marks the top of the shop floor.
    box(p, 0xf4ecdc, 0, shopFloor + 0.02, 0, w + 0.24, 0.2, d + 0.24);
    box(p, 0xd8cdb8, 0, shopFloor - 0.12, 0, w + 0.12, 0.1, d + 0.12);
  }
  // Tall and terraced buildings step back near the top.
  const upper = floors - 1,
    set = wall === 'glass' ? Math.round(upper * 0.3) : roof === 'steps' ? 2 : 0,
    low = (rise * (upper - set)) / upper,
    k = wall === 'glass' ? 0.8 : 1,
    back = roof === 'steps' ? 3.4 : 0;
  skin(p, 0xffffff, wall, 0, shopFloor + low / 2, 0, w, low, d, upper - set);
  if (set) {
    skin(p, 0xffffff, wall, 0, h - (rise - low) / 2, -back / 2, w * k, rise - low, d * k - back, set);
    parapet(p, w, d, shopFloor + low, back ? 0x7cc653 : 0xb9bfc2);
    if (back)
      for (const s of [-1, 0, 1])
        gem(p, leaf, s * w * 0.3, shopFloor + low + 0.8, d / 2 - 1.3, 1.1, 0.7);
  }
  box(p, white, 0, shopFloor + 0.05, 0, w, 0.3, d + 0.3);
  roofs[roof](p, w * k, d * k - back, h);
  if (level || !balcony) return;
  for (let f = 1; f < floors; f++)
    for (const u of balcony > 1 ? (w > 13 ? [-0.32, 0, 0.32] : [-0.25, 0.25]) : [f % 2 ? -0.2 : 0.2]) {
      const at = shopFloor + (f - 1) * 3.2 + 0.1,
        z = d / 2;
      box(p, white, u * w, at, z + 0.6, 2.9, 0.16, 1.25);
      box(p, trim, u * w, at + 0.55, z + 1.2, 2.9, 0.95, 0.07);
      if ((f + Math.round(u * 9)) % 3 === 0) gem(p, leaf, u * w + 0.9, at + 0.5, z + 0.75, 0.45, 0.5);
    }
}
export const greens = [0x3f9d4c, 0x6cba45, 0x2e8b57, 0x86c24a];
// The same tree with two shapes. Its colour comes from the list of copies.
export function farTree(p) {
  shape(
    p,
    unit('gem1', () => new T.IcosahedronGeometry(1, 1)),
    0xffffff,
    0,
    5.3,
    0,
    2.15,
    2.4,
    2.15,
  );
  box(p, 0xb08a5c, 0, 1.6, 0, 0.36, 3.2, 0.36);
}
// A street tree, 6 to 9 metres tall, from very few faces.
let crown, trunk;
export function realTree(p, x, z, n = 0, size = 1) {
  if (!crown) {
    crown = new T.IcosahedronGeometry(1, 1);
    crown.setIndex(Array.from({ length: crown.attributes.position.count }, (_, i) => i));
    trunk = new T.CylinderGeometry(0.55, 1, 1, 7);
  }
  const k = Math.abs(Math.round(n)),
    g = group(p, x, 0, z),
    h = (3.2 + (k % 4) * 0.35) * size,
    r = (1.8 + (k % 3) * 0.2) * size,
    c = greens[k % 4],
    light = new T.Color(c).lerp(new T.Color(0xd8f08a), 0.35).getHex();
  g.rotation.y = k;
  // A tapered trunk forks into two limbs under a crown of leafy clumps.
  shape(g, trunk, 0x6e4a2e, 0, h * 0.42, 0, 0.17 * size, h * 0.84, 0.17 * size);
  for (const s of [-1, 1])
    shape(
      g,
      trunk,
      0x6e4a2e,
      s * 0.32 * size,
      h * 0.9,
      0,
      0.09 * size,
      h * 0.45,
      0.09 * size,
    ).rotation.z = -s * 0.5;
  shape(g, crown, c, 0, h + r * 0.45, 0, r, r * 0.95, r);
  shape(g, crown, c, r * 0.62, h + r * 0.1, -r * 0.2, r * 0.68, r * 0.6, r * 0.68);
  shape(g, crown, c, -r * 0.55, h + r * 0.2, r * 0.3, r * 0.66, r * 0.62, r * 0.66);
  shape(g, crown, light, r * 0.1, h + r * 1.0, r * 0.25, r * 0.6, r * 0.5, r * 0.6);
  shape(g, crown, light, -r * 0.3, h + r * 0.55, -r * 0.55, r * 0.5, r * 0.45, r * 0.5);
}
