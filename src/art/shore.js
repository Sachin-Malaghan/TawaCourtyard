import {
  T,
  scene,
  sun,
  group,
  box,
  cyl,
  oval,
  bake,
  shadow,
  cream,
  gold,
  timber,
  wood,
  bulb,
} from './engine.js';
import { person } from './people.js';
import { runtime, visuals } from '../core/session.js';
import { meal } from './kitchen.js';

// One animated surface for the shallows and open water. No texture downloads.
const uniforms = { clock: { value: 0 }, night: { value: 0 } };
function sea(p) {
  const sheet = new T.Mesh(
    new T.PlaneGeometry(400, 160),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec2 world;
 void main(){
 vec4 pos=modelMatrix*vec4(position,1.0);world=pos.xz;
 gl_Position=projectionMatrix*viewMatrix*pos;}`,
      fragmentShader: `varying vec2 world; uniform float clock,night;
 void main(){
 float x=world.x,z=world.y,t=clock;
 float d=-z-20.5+0.37*sin(.7*x+t)+0.55*sin(.18*x-t*.63)+.39*cos(t*1.4);
 if(d<0.0)discard;
 float r=sin(x*2.3+z*7.0+t)+sin(z*4.6-t*2.1+x*.39)+cos(x*3.0+sin(z*9.0-t));
 float wave=sin(d*2.7+.24*r+t*2.);
 float foam=1.-smoothstep(.10,.65,d-.12*r);
 foam+=.32*smoothstep(.81,1.,wave)*exp(-d*.21);
 vec3 blue=mix(vec3(.19,.88,.81),vec3(.024,.36,.62),smoothstep(0.,17.,d));
 blue+=.021*r+.033*wave;
 blue=mix(blue,vec3(.016,.10,.24)+blue*.23,night);
 vec3 crest=mix(vec3(.94,1.,.97),vec3(.5,.86,.98),night);
 gl_FragColor=vec4(mix(blue,crest,clamp(foam+smoothstep(2.42,2.96,r),0.,1.)),1.);
 }`,
    }),
  );
  sheet.rotation.x = -Math.PI / 2;
  sheet.position.set(0, -0.065, -96);
  p.add(sheet);
}
const ribbons = [],
  spray = [],
  people = [],
  lots = {},
  lights = [];
let sky, warm;
let halo;
function glow(p, x, y, z, size) {
  if (!halo) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const ctx = c.getContext('2d'),
      g = ctx.createRadialGradient(32, 32, 0, 32, 32, 31);
    g.addColorStop(0, '#fffad5');
    g.addColorStop(0.22, '#ffb0349c');
    g.addColorStop(1, '#f98b1800');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    halo = new T.SpriteMaterial({
      map: new T.CanvasTexture(c),
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    });
  }
  const o = new T.Sprite(halo);
  o.position.set(x, y, z + 0.12);
  o.scale.setScalar(size);
  p.add(o);
  lights.push(o);
}
function lamp(p, x, y, z) {
  cyl(p, wood, x, y * 0.5, z, 0.065, y);
  cyl(p, gold, x, y, z, 0.21, 0.15);
  oval(p, bulb, x, y + 0.18, z, 0.16, 0.21);
  glow(p.parent, x, y + 0.18, z, 2.3);
}
function palm(p, x, z, h) {
  shadow(p, x, z, 3.7, 2.4);
  for (let j = 0; j < 9; j++)
    cyl(
      p,
      j % 2 ? 0x94502a : 0xac713a,
      x + j * 0.055,
      (h * (j + 0.5)) / 9,
      z,
      0.23 - 0.012 * j,
      h / 8.4,
      0.86,
    ).rotation.z = -0.1;
  const crown = group(p, x + 0.49, h, z);
  for (let j = 0; j < 10; j++) {
    const stem = group(crown);
    stem.rotation.y = j * 2.4;
    stem.rotation.z = 0.62 - (j % 4) * 0.21;
    for (let k = 0; k < 3; k++) {
      oval(
        stem,
        [0x1c6552, 0x379653, 0x5caa4c][j % 3],
        0.42 + k * 0.69,
        0.21 - 0.22 * k * k,
        0,
        0.62,
        0.079,
        0.33 - k * 0.051,
      ).rotation.z = -0.56 * k;
    }
  }
  for (let j = -1; j <= 1; j++) oval(crown, 0x794225, j * 0.21, -0.17, 0.22, 0.165, 0.2);
}
function falls(p, world) {
  // A cliff lip facing the camera feeds a curved stream around the pool deck.
  for (let i = 0; i < 38; i++) {
    const a = i * 2.39996,
      h = 1.2 + (1 + Math.cos(1.79 * i)) * 2.4;
    const x = -37.22 + 3.58 * Math.cos(a);
    const z = -17.43 + 2.32 * Math.sin(a);
    const edge = Math.abs(x + 36.4) > 2.25;
    oval(
      p,
      [0x665c51, 0x655f54, 0x746d59][i % 3],
      x,
      h * 0.35,
      edge ? z : Math.min(z, -16.98),
      1.42,
      h * 0.63,
      1.36,
    );
    if (i % 2 === 1) oval(p, 0x508549, x, h * 0.935, edge ? z : Math.min(z, -16.98), 1.04, 0.36, 0.85);
  }
  oval(p, 0x238fae, -36, 0.002, -13.83, 3.53, 0.042, 2.18);
  oval(p, 0x46c3c9, -36, 0.028, -13.83, 3.18, 0.033, 1.82);
  for (let j = 0; j < 10; j++) {
    const x = -34.78 + 2.54 * Math.sin(j * 0.267);
    oval(p, 0x39b2bd, x, 0.021, -13.6 - j * 0.94, 0.91, 0.031, 1.57);
    oval(p, 0x91dfe3, x + 0.193, 0.05, -13.4 - j * 0.94, 0.103, 0.019, 0.56);
  }
  oval(p, 0x54c2d0, -36.47, 5.088, -16.33, 2.56, 0.219, 1.358);
  for (let i = 0; i < 17; i++) {
    const x = -38.33 + i * 0.236,
      z = -15.26 + Math.sin(i * 0.2) * 0.28;
    const stream = box(p, [0x83e4ee, 0x49bdd4, 0x5bccda][i % 3], x, 2.616, z + 0.46, 0.267, 5.29, 0.45);
    stream.rotation.x = -0.185;
    oval(p, 0x90e6ef, x, 5.13, z, 0.212, 0.196, 0.29);
    ribbons.push(oval(world, i % 3 ? 0xb2ebef : 0xf9ffff, x, 3, z, 0.087, 0.81, 0.126));
  }
  for (let j = 0; j < 31; j++)
    spray.push(oval(world, j % 2 ? 0xe5fafb : 0x9ddde1, -36, 0, -14, 0.326, 0.28));
}
function guest(p, id, x, z, mode) {
  const g = person(p, id);
  g.position.set(x, 0, z);
  g.lower = 1;
  g.sit(true);
  g.waiting = mode !== 'eat';
  if (mode === 'rest') {
    g.rotation.x = -0.99;
    g.position.y = 0.39;
  }
  if (mode === 'swim') {
    g.rotation.x = 1.13;
    g.sit(false);
    g.lower = 0;
    g.scale.setScalar(0.9);
  }
  people.push({ g, x, z, mode, id });
}
function deck(p, x, z, w, d) {
  box(p, timber, x, 0.018, z, w, 0.124, d);
  for (let i = 0; i < w; i++) box(p, 0x8a5838, x - w / 2 + i, 0.082, z, 0.019, 0.008, d);
}
function terrace(parent) {
  const p = group(parent);
  for (const x of [-9, -3, 3, 9]) {
    deck(p, x, -14.42, 4.1, 3.1);
    cyl(p, wood, x, 0.54, -14.55, 0.135, 0.94);
    cyl(p, cream, x, 1, -14.55, 0.86, 0.14);
    cyl(p, wood, x, 1.53, -15.18, 0.073, 3.03);
    cyl(p, x > 0 ? 0x0e988e : 0xd74e2d, x, 2.86, -15.18, 1.94, 0.79, 0.081);
    cyl(p, cream, x, 2.69, -15.18, 1.43, 0.063);
    oval(p, gold, x, 3.29, -15.18, 0.12, 0.14);
    for (const side of [-1, 1]) {
      box(p, wood, x + side * 1.1, 0.35, -14.51, 0.62, 0.59, 0.77);
      box(p, 0xe29e4c, x + side * 1.1, 0.61, -14.51, 0.7, 0.139, 0.79);
      const plate = meal(p, side === 1 ? 1 : 0, 0);
      plate.position.set(x + side * 0.44, 1.08, -14.52);
      guest(parent, (x + 10 + side) % 12, x + side * 1.09, -14.5, 'eat');
      people.at(-1).g.rotation.y = (-side * Math.PI) / 2;
    }
    for (const side of [-1, 1]) {
      const u = x + side;
      box(p, wood, u, 0.25, -18.63, 1, 0.22, 2.37);
      box(p, cream, u, 0.403, -18.63, 0.92, 0.135, 2.26);
      box(p, x < 0 ? 0xfca53b : 0x179e93, u, 0.62, -19.39, 0.93, 0.15, 1.15).rotation.x = 0.46;
      if (x * side < 0) guest(parent, (x + 11) % 12, u, -18.88, 'rest');
    }
  }
  for (let j = -12; j <= 12; j += 6) lamp(p, j, 2.4, -16.69);
  for (let n = -11; n < 12; n++) {
    const y = 2.54 - 0.58 * Math.abs(Math.sin((n * Math.PI) / 6));
    box(p, wood, n, y, -16.69, 1.09, 0.035, 0.035).rotation.z = -0.25 * Math.sin((n * Math.PI) / 3);
    if (n % 6) {
      oval(p, bulb, n, y - 0.12, -16.69, 0.084, 0.134);
      glow(parent, n, y - 0.11, -16.65, 1.3);
    }
  }
  bake(p);
}
function hotel(p) {
  for (let x = 16; x <= 30; x += 7) {
    deck(p, x, -15.76, 6, 6);
    box(p, 0xd79c60, x, 1.47, -16.2, 5.32, 2.86, 4.7);
    for (let n = -3; n <= 3; n++) box(p, wood, x + n * 0.84, 1.51, -13.83, 0.096, 2.91, 0.14);
    for (const a of [-1, 1]) {
      box(p, 0x184e54, x + a * 1.68, 1.56, -13.749, 1.53, 1.49, 0.122);
      box(p, cream, x + a * 1.68, 1.56, -13.671, 0.052, 1.53, 0.08);
      for (let j = 0; j < 6; j++)
        box(
          p,
          j % 2 ? 0x9e582c : 0xae6c34,
          x + a * (0.32 + j * 0.547),
          4.32 - 0.301 * j,
          -16,
          0.706,
          0.217,
          5.84,
        ).rotation.z = -a * 0.5;
    }
    box(p, 0x205547, x, 1.23, -13.72, 1.29, 2.38, 0.18);
    oval(p, gold, x + 0.41, 1.2, -13.6, 0.079, 0.079);
    lamp(p, x - 2.5, 2.1, -13);
    for (let a of [-1, 1]) {
      const pane = box(p.parent, bulb, x + a * 1.68, 1.56, -13.656, 1.364, 1.25, 0.024);
      lights.push(pane);
      glow(p.parent, x + a * 1.68, 1.56, -13.62, 3.7);
    }
  }
}
function pool(parent) {
  const p = group(parent);
  deck(p, -24.7, -15.42, 13, 8);
  const water = new T.Mesh(
    new T.PlaneGeometry(9, 5.78),
    new T.ShaderMaterial({
      uniforms,
      vertexShader:
        'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'uniform float clock,night; varying vec2 v;void main(){float a=sin(50.*v.x+3.*sin(v.y*32.+clock))+sin(53.*v.y+2.*sin(v.x*54.-clock));vec3 col=mix(vec3(.11,.77,.82),vec3(.04,.48,.76),night);col+=.037*a+.27*smoothstep(1.55,2.,a);gl_FragColor=vec4(col,1.);}',
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(-24.7, 0.151, -15.42);
  parent.add(water);
  for (let a of [-1, 1]) {
    box(p, cream, -24.7 + a * 4.75, 0.18, -15.42, 0.5, 0.26, 6.49);
    box(p, cream, -24.7, 0.18, -15.42 + a * 3, 9.51, 0.26, 0.41);
    for (let b of [-1, 1]) lamp(p, -24.7 + a * 5.68, 2.08, -15.42 + b * 3.4);
  }
  bake(p);
  for (let j = 0; j < 3; j++) guest(parent, j + 6, -24.7, -17.3 + j * 1.74, 'swim');
}
export function setupBeach(world) {
  const p = group(world);
  box(p, 0xf6cd88, 0, -0.293, -15.4, 164, 0.42, 13.4);
  for (let j = 0; j < 230; j++)
    oval(
      p,
      j % 3 ? 0xffdfa6 : 0xd4ac73,
      Math.sin(j * 2.53) * 39,
      -0.082,
      -15.5 + 5.9 * Math.cos(j * 1.72),
      0.06 + 0.036 * (j % 4),
      0.017,
      0.058,
    );
  for (let x of [-38, -31, -14, -12, 12, 14, 32, 38])
    palm(p, x, -17.5 + Math.sin(x) * 1.76, 4.19 + 0.96 * Math.cos(x));
  falls(p, world);
  sea(world);
  bake(p);
  for (const key of ['beach', 'poolPlot', 'terrace', 'pool', 'lodge']) lots[key] = group(world);
  const entry = group(lots.beach);
  deck(entry, 0, -10.76, 4, 3.42);
  for (let a of [-1, 1]) lamp(entry, a * 2, 2.17, -11);
  bake(entry);
  for (let a of [-1, 1])
    for (let b of [-1, 1]) cyl(lots.poolPlot, wood, -24.7 + a * 6.51, 0.39, -15.42 + 4 * b, 0.118, 0.87);
  const huts = group(lots.lodge);
  hotel(huts);
  bake(huts);
  terrace(lots.terrace);
  pool(lots.pool);
  sky = scene.children.find((o) => o.isHemisphereLight);
  warm = new T.PointLight(0xffbb69, 0, 23, 1.5);
  scene.add(warm);
}
export function drawBeach(sim, dt) {
  const t = runtime.time,
    night = !!sim.p.night,
    s = sim.p.shops[0];
  uniforms.clock.value = t;
  for (const lamp of lights) lamp.visible = night;
  uniforms.night.value = Number(night);
  sky.intensity = night ? 0.91 : 1.78;
  sky.color.setHex(night ? 0x829ad9 : 0xfffafa);
  sun.intensity = night ? 1.09 : 1.87;
  sun.color.setHex(night ? 0x90bfff : 0xffefdc);
  scene.background.setHex(night ? 0x15284b : 0x8cc4d1);
  warm.position.set(visuals.cameraTarget.x, 5, visuals.cameraTarget.y);
  warm.intensity = night ? 22 : 0;
  for (const k in lots) lots[k].visible = !!s?.[k];
  lots.poolPlot.visible = lots.poolPlot.visible && !s?.pool;
  ribbons.forEach((o, i) => {
    o.position.y = 4.9 - 4.54 * ((i * 0.39 + t * 0.73) % 1);
    o.position.z = -14.023 + Math.sin(i * 0.2) * 0.28 - 0.185 * o.position.y;
  });
  spray.forEach((o, i) => {
    o.position.set(
      -36.44 + 2.08 * Math.sin(i * 2.7 + t * 0.52),
      0.27 + 0.18 * Math.sin(i * 2.91 + t * 6),
      -13.93 + 0.47 * Math.cos(i * 5.71 + t * 1.55),
    );
  });
  for (const { g, x, z, mode, id } of people) {
    if (!g.parent.visible) continue;
    if (mode === 'swim') {
      g.position.y = -0.207 + 0.052 * Math.sin(t * 3 + id);
      g.position.x = x + 2.81 * Math.sin(0.52 * t + id);
      g.rotation.order = 'YXZ';
      g.rotation.y = 1.57 * Math.tanh(6 * Math.cos(t * 0.52 + id));
      g.gait = 1;
      g.phase = t * 5;
    }
    g.pose(dt, false);
  }
}
