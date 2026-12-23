export const T = THREE,
  $ = (q) => document.querySelector(q);

export const renderer = new T.WebGLRenderer({
  canvas: $('canvas'),
  antialias: true,
  alpha: false,
  powerPreference: 'high-performance',
});

// Slow phones build rounder shapes from fewer faces. Set before the first model.
export const detail = { ball: [12, 9], round: 18 };

// Hidden people and vehicles need no new positions. They get one when shown,
// because every object refreshes its own matrix as soon as it is visited.
const place = T.Object3D.prototype.updateMatrixWorld;
T.Object3D.prototype.updateMatrixWorld = function (force) {
  if (this.visible) place.call(this, force);
};

export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 900);

scene.background = new T.Color(0x74d3f5);
scene.fog = new T.Fog(0x74d3f5, 700, 900);

camera.position.set(0, 28, 20);

camera.lookAt(0, 0, 0);

export const sun = new T.DirectionalLight(0xfff0d2, 2.06);

renderer.shadowMap.enabled = true;

renderer.shadowMap.type = T.PCFShadowMap;

sun.castShadow = true;

sun.shadow.mapSize.set(1024, 1024);

Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 0.3, far: 66 });

sun.shadow.camera.updateProjectionMatrix();

sun.shadow.normalBias = 0.033;

sun.shadow.bias = -0.0004;

sun.position.set(-10, 26, 13);

scene.add(sun.target);
scene.add(sun, new T.HemisphereLight(0xfffafa, 0x89a1bf, 1.78));

export const bulb = new T.MeshBasicMaterial({ color: 0xffe093 });

export const mats = {},
  geo = { p: new T.PlaneGeometry() },
  wood = 0x673620,
  gold = 0xe7ad50,
  dark = 0x202824,
  steel = 0x89918e,
  cream = 0xf2dec0;

export function material(c) {
  if (c.isMaterial) return c;
  return (mats[c] ??= new T.MeshStandardMaterial({
    color: c,
    roughness: c === steel ? 0.28 : 0.75,
    metalness: c === steel || c === gold ? 0.45 : 0,
  }));
}

export function add(p, o, x, y, z) {
  p.add(o);
  o.position.set(x, y, z);
  return o;
}

export function group(p, x = 0, y = 0, z = 0) {
  return add(p, new T.Group(), x, y, z);
}

export function shape(p, g, c, x, y, z, a, b, d) {
  let o = add(p, new T.Mesh(g, material(c)), x, y, z);
  o.scale.set(a, b, d);
  return o;
}

export function box(p, c, x, y, z, a, b, d) {
  return shape(p, (geo.b ??= new T.BoxGeometry()), c, x, y, z, a, b, d);
}

export function oval(p, c, x, y, z, a, b, d = a) {
  return shape(p, (geo.o ??= new T.SphereGeometry(1, ...detail.ball)), c, x, y, z, a, b, d);
}

export function cyl(p, c, x, y, z, r, h, t = 1) {
  return shape(p, (geo['c' + t] ??= new T.CylinderGeometry(t, 1, 1, detail.round)), c, x, y, z, r, h, r);
}

export function surface(name, w, h, draw) {
  if (mats[name]) return mats[name];
  let a = document.createElement('canvas');
  a.width = w;
  a.height = h;
  draw(a.getContext('2d'), w, h);
  let map = new T.CanvasTexture(a);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return (mats[name] = new T.MeshStandardMaterial({
    map,
    transparent: name === 'shade',
    depthWrite: name !== 'shade',
  }));
}

export function shadow(p, x, z, a, b) {
  let m = surface('shade', 128, 128, (c) => {
    let g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, '#241609aa');
    g.addColorStop(0.69, '#22160952');
    g.addColorStop(1, '#22160900');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  shape(p, (geo.p ??= new T.PlaneGeometry()), m, x, 0.018, z, a, b, 1).rotation.x = -Math.PI / 2;
}

// Planks with seams and fine grain, or speckled stone when planks is 0.
export function grain(name, c1, c2, planks = 7) {
  return surface(name, 512, 512, (c, w, h) => {
    c.fillStyle = c1;
    c.fillRect(0, 0, w, h);
    const s = planks ? h / planks : 0;
    for (let i = 0; i < (planks ? 2600 : 9000); i++) {
      c.globalAlpha = 0.08 + Math.random() * 0.14;
      c.fillStyle = Math.random() < 0.55 ? c2 : '#fffadf';
      if (planks) c.fillRect(Math.random() * w, Math.random() * h, 30 + Math.random() * 160, 1);
      else
        c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
    }
    c.globalAlpha = 0.6;
    c.fillStyle = c2;
    for (let i = 0; i < planks; i++) {
      c.fillRect(0, i * s, w, 2);
      c.fillRect(((i * 197) % w) + 20, i * s, 2, s);
    }
    c.globalAlpha = 1;
  });
}

export const timber = grain('wood', '#a7572f', '#612d1b'),
  stone = grain('stone', '#f1e7d4', '#938568', 0);

export function sign(p, txt, x, y, z, w, h) {
  let m = surface(txt, 1024, 160, (c, a, b) => {
    c.fillStyle = '#11352f';
    c.fillRect(0, 0, a, b);
    c.strokeStyle = '#dba761';
    c.lineWidth = 6;
    c.strokeRect(7, 7, a - 14, b - 14);
    c.font = 'bold 90px Georgia';
    c.textAlign = 'center';
    c.fillStyle = '#ffe6ad';
    c.fillText(txt, a / 2, 110, 940);
  });
  shape(p, geo.p, m, x, y, z, w, h, 1).rotation.x = -0.42;
}

// Merge a group into one mesh per material. Cafés have thousands of parts, so
// this writes straight into arrays of the final size.
const local = new T.Matrix4(),
  turned = new T.Matrix3();
// "far" also keeps a second, much lighter version for views from high above.
// It leaves out small parts and rounds the rest with fewer faces.
const low = new Map();
function lighter(o) {
  const g = o.geometry,
    { type, parameters: q } = g;
  if (!type.startsWith('Sphere') && !type.startsWith('Cylinder')) return g;
  const key = type + (q.radiusTop ?? '') + ':' + (q.radiusBottom ?? '');
  if (!low.has(key))
    low.set(
      key,
      type[0] === 'S'
        ? new T.SphereGeometry(q.radius, 6, 4)
        : new T.CylinderGeometry(q.radiusTop, q.radiusBottom, q.height, 7),
    );
  return low.get(key);
}
const reach = new T.Vector3();
function tiny(o) {
  if (o.material.transparent) return true;
  if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
  const e = o.matrixWorld.elements,
    s = [0, 4, 8].map((i) => reach.set(e[i], e[i + 1], e[i + 2]).length()).sort((a, b) => b - a);
  // Long thin parts such as poles and trims vanish as well.
  return s[0] < 0.5 || s[1] < 0.22;
}
export function showFar(root, on) {
  if (!root.userData.far || root.userData.shown === on) return;
  root.userData.shown = on;
  for (const o of root.children) if (o.userData.view !== undefined) o.visible = o.userData.view === on;
}
export function bake(root, far = false) {
  root.updateWorldMatrix(true, true);
  const all = [];
  root.traverse((o) => o.isMesh && all.push(o));
  const merged = [merge(root, all, false)];
  if (far)
    merged.push(
      merge(
        root,
        all.filter((o) => !tiny(o)),
        true,
      ),
    );
  for (const o of all) if (o.userData.baked) o.geometry.dispose();
  root.clear();
  for (const [i, list] of merged.entries())
    for (const mesh of list) {
      root.add(mesh);
      if (!far) continue;
      mesh.userData.view = i > 0;
      mesh.visible = !i;
    }
  root.userData.far = far;
  root.userData.shown = false;
  return root;
}
function merge(root, all, light) {
  const inv = root.matrixWorld.clone().invert(),
    sets = new Map(),
    shapeOf = (o) => (light ? lighter(o) : o.geometry);
  for (const o of all) {
    const m = o.material,
      key = m.map ? m : m.metalness ? 'metal' : 'paint';
    let set = sets.get(key);
    if (!set) sets.set(key, (set = { parts: [], points: 0, corners: 0 }));
    set.parts.push(o);
    set.points += shapeOf(o).attributes.position.count;
    set.corners += shapeOf(o).index.count;
  }
  const merged = [];
  for (const [key, set] of sets) {
    const n = set.points,
      position = new Float32Array(3 * n),
      normal = new Float32Array(3 * n),
      color = new Float32Array(3 * n),
      uv = new Float32Array(2 * n),
      index = n > 65535 ? new Uint32Array(set.corners) : new Uint16Array(set.corners);
    let at = 0,
      corner = 0;
    for (const o of set.parts) {
      const { attributes: from, index: order } = shapeOf(o),
        p = from.position.array,
        q = from.normal.array,
        count = from.position.count,
        e = local.multiplyMatrices(inv, o.matrixWorld).elements,
        f = turned.getNormalMatrix(local).elements,
        { r, g, b } = o.userData.tint ?? o.material.color,
        // Models that were merged before bring their own colours.
        old = o.material.vertexColors && !o.userData.tint && from.color?.array;
      for (let i = 0; i < 3 * count; i += 3) {
        const x = p[i],
          y = p[i + 1],
          z = p[i + 2],
          u = q[i],
          v = q[i + 1],
          w = q[i + 2],
          t = 3 * at + i;
        position[t] = e[0] * x + e[4] * y + e[8] * z + e[12];
        position[t + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
        position[t + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        const a = f[0] * u + f[3] * v + f[6] * w,
          c = f[1] * u + f[4] * v + f[7] * w,
          d = f[2] * u + f[5] * v + f[8] * w,
          s = 1 / (Math.sqrt(a * a + c * c + d * d) || 1);
        normal[t] = a * s;
        normal[t + 1] = c * s;
        normal[t + 2] = d * s;
        color[t] = old ? r * old[i] : r;
        color[t + 1] = old ? g * old[i + 1] : g;
        color[t + 2] = old ? b * old[i + 2] : b;
      }
      uv.set(from.uv.array, 2 * at);
      for (let i = 0; i < order.count; i++) index[corner++] = order.array[i] + at;
      at += count;
    }
    merged.push([key, { position, normal, uv, color }, index]);
  }
  const out = [];
  for (const [key, data, index] of merged) {
    let g = new T.BufferGeometry();
    g.setIndex(new T.BufferAttribute(index, 1));
    for (let k of ['position', 'normal', 'uv', 'color'])
      g.setAttribute(k, new T.BufferAttribute(data[k], k === 'uv' ? 2 : 3));
    let m =
      typeof key === 'string'
        ? (mats[key] ??= new T.MeshStandardMaterial({
            vertexColors: true,
            metalness: key === 'metal' ? 0.4 : 0,
            roughness: key === 'metal' ? 0.32 : 0.8,
          }))
        : key;
    let mesh = new T.Mesh(g, m);
    mesh.castShadow = mesh.receiveShadow = !m.transparent;
    mesh.userData.baked = true;
    out.push(mesh);
  }
  return out;
}

export function dispose(root) {
  root.traverse((o) => {
    if (o.userData.baked) o.geometry.dispose();
  });
  root.removeFromParent();
}

// A resized or restored canvas is blank until the next drawing.
export const canvasState = { stale: false };
renderer.domElement.addEventListener('webglcontextrestored', () => (canvasState.stale = true));
export function resize() {
  canvasState.stale = true;
  const ratio = innerWidth / innerHeight;
  camera.aspect = ratio;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}

window.onresize = resize;

resize();
