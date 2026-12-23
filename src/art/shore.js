import { marina } from './marina.js';
import { nightfall } from './glow.js';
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
import { boat, boards, bush, drawHarbour, fence, lifeRing, rock } from './harbour.js';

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
 // Broad, soft swells with drawn highlights, like a painted sea.
 float bend=1.3*sin(z*.31+t*.4)+.6*sin(x*.21-t*.2);
 float c=sin(x*.62+bend)+sin(z*1.15-t*.8+1.2*sin(x*.33+t*.15));
 float c2=sin(x*1.45-t*.5+1.4*sin(z*.8+t*.3))+sin(z*2.3+t*.9+sin(x*.9));
 float edge=.22*sin(x*1.7+t*.6)+.16*sin(x*3.9-t);
 float foam=1.-smoothstep(.28,.62,d+edge);
 float second=d-2.1-.5*sin(t*.7+x*.12)+edge;
 foam+=.62*(1.-smoothstep(.06,.24,abs(second)));
 vec3 blue=mix(vec3(.66,.95,.84),vec3(.21,.86,.83),smoothstep(.3,4.,d));
 blue=mix(blue,vec3(.05,.67,.80),smoothstep(4.,19.,d));
 blue=mix(blue,vec3(.03,.50,.74),smoothstep(22.,75.,d));
 blue+=.026*c;
 float far=1.-smoothstep(24.,70.,d);
 blue=mix(blue,vec3(.72,.98,.95),far*(.34*smoothstep(1.52,1.72,c)*step(1.2,d)+.2*smoothstep(1.66,1.84,c2)));
 blue=mix(blue,vec3(.016,.10,.24)+blue*.23,night);
 vec3 crest=mix(vec3(1.,1.,.98),vec3(.5,.86,.98),night);
 gl_FragColor=vec4(mix(blue,crest,clamp(foam,0.,1.)),1.);
 }`,
    }),
  );
  sheet.rotation.x = -Math.PI / 2;
  sheet.position.set(0, -0.065, -96);
  p.add(sheet);
}
const walkers = [],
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
      j % 2 ? 0xa8673a : 0xc98a4f,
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
        [0x2f8f4e, 0x55b84c, 0x86d052][j % 3],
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
function guest(p, id, x, z, mode, turn = 0) {
  const g = person(p, id);
  g.position.set(x, 0, z);
  g.rotation.y = turn;
  g.lower = 1;
  g.sit(true);
  g.waiting = mode !== 'eat';
  if (mode === 'rest') {
    g.rotation.x = -0.99;
    g.position.y = 0.39;
  }

  people.push({ g, x, z, mode, id });
}
const deck = boards;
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
  for (const a of [-1, 1]) fence(p, a * 6, -12.72, 8.2);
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
    box(p, 0xfff0d6, x, 1.47, -16.2, 5.32, 2.86, 4.7);
    for (let n = -3; n <= 3; n++) box(p, wood, x + n * 0.84, 1.51, -13.83, 0.096, 2.91, 0.14);
    for (const a of [-1, 1]) {
      box(p, 0x2a7f8c, x + a * 1.68, 1.56, -13.749, 1.53, 1.49, 0.122);
      box(p, cream, x + a * 1.68, 1.56, -13.671, 0.052, 1.53, 0.08);
      for (let j = 0; j < 6; j++)
        box(
          p,
          [
            [0xff7d66, 0xf36a55],
            [0x2bb5ad, 0x1fa39c],
            [0xffc34a, 0xf4b238],
          ][Math.round((x - 16) / 7)][j % 2],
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
  for (const x of [-30.25, -19.15])
    for (let j = -1; j <= 1; j++) {
      const z = -15.4 + j * 2.12;
      box(parent, wood, x, 0.22, z, 0.81, 0.19, 1.85);
      box(parent, cream, x, 0.35, z, 0.78, 0.113, 1.79);
      box(parent, 0x16887b, x, 0.54, z - 0.63, 0.78, 0.15, 0.82).rotation.x = 0.43;
      if (!j) guest(parent, x < -20 ? 4 : 7, x, z - 0.18, 'rest');
    }
}
// Green headlands, small islands and beach things around the free plots.
function scenery(p) {
  for (const a of [-1, 1]) {
    if (a > 0) fence(p, 39.3, -15.4, 7, true);
    for (const [x, z, r] of [
      [50, -15, 9],
      [62, -18, 11],
      [75, -14, 9],
    ]) {
      if (a < 0) continue;
      oval(p, 0xf6d69a, x, -0.7, z - 1, r * 1.12, 1, r * 0.72);
      oval(p, 0x7cc651, x, -0.5, z, r, 1.5, r * 0.56);
      oval(p, 0x93d45c, x - 2, 0, z + 1, r * 0.62, 1.6, r * 0.36);
      palm(p, x + 2, z - 2, 6);
      bush(p, x - 4, z + 1.5, 1.3, 0.6);
      bush(p, x + 5, z + 1, 1, 0.3);
      rock(p, x - r * 0.7, z - 5, 1.2);
    }
  }
  for (const [x, z, r] of [
    [-30, -74, 10],
    [6, -84, 15],
    [44, -70, 11],
  ]) {
    oval(p, 0xf6d69a, x, -0.4, z, r * 1.2, 0.9, r * 0.5);
    oval(p, 0x7cc651, x, 0, z, r, 2.3, r * 0.4);
    oval(p, 0x5cb04b, x + r * 0.25, 1, z - 1, r * 0.55, 3, r * 0.27);
    palm(p, x - r * 0.4, z, 7);
    palm(p, x + r * 0.5, z + 1, 6);
  }
  // A bucket, a sandcastle and shells.
  cyl(p, 0xff6f59, 13.9, 0.2, -12.6, 0.3, 0.46, 1.25);
  cyl(p, 0xffe3ab, 13.9, 0.44, -12.6, 0.33, 0.06);
  cyl(p, 0x2f8fd8, 14, 0.62, -12.6, 0.035, 0.6).rotation.z = -0.3;
  for (const [x, z, h] of [
    [-12.6, -12.7, 0.5],
    [-13.2, -12.5, 0.36],
    [-12.2, -12.3, 0.36],
  ]) {
    cyl(p, 0xf3cd8b, x, h / 2, z, 0.3, h, 0.8);
    cyl(p, 0xe9bd76, x, h + 0.13, z, 0.22, 0.28, 0.1);
  }
  for (let i = 0; i < 9; i++)
    rock(p, 38 * Math.sin(i * 2.1 + 1), -19.7 - 0.3 * (i % 3), 0.2 + 0.07 * (i % 3));
  // Two boats rest on the sand at the quiet ends.
  const old = boat(p, 0x2f8fd8);
  old.position.set(-36.6, 0.1, -18.6);
  old.rotation.set(0, 0.5, 0.1);
  lifeRing(p, 38.9, 0.55, -12.2, 0.2);
}
export function setupBeach(world) {
  marina(world);
  const p = group(world);
  box(p, 0xffe3ab, 0, -0.293, -15.4, 164, 0.42, 13.4);
  for (let j = 0; j < 230; j++)
    oval(
      p,
      j % 3 ? 0xfff0cb : 0xeac68c,
      Math.sin(j * 2.53) * 39,
      -0.082,
      -15.5 + 5.9 * Math.cos(j * 1.72),
      0.06 + 0.036 * (j % 4),
      0.017,
      0.058,
    );
  for (let x of [-38, -33, -16.9, -11.3, 14.3, 32.6, 38.6])
    palm(p, x, -17.5 + Math.sin(x) * 1.76, 4.19 + 0.96 * Math.cos(x));
  for (let j = 0; j < 16; j++) {
    const g = person(world, j);
    walkers.push({ g, start: -39 + Math.floor(j / 2) * 10 + (j % 2) * 4, dir: j % 2 ? 1 : -1 });
  }
  {
    for (let i = 0; i < 3; i++) {
      const x = -34 - i * 1.63;
      box(p, i % 2 ? 0xff926c : 0xfff0b6, x, 0.01, -15.03, 0.97, 0.04, 2.04);
      for (let b of [-1, 1]) box(p, 0x128a87, x, 0.04, -15.03 + 0.79 * b, 0.97, 0.022, 0.096);
    }
  }
  scenery(p);
  for (let i = 0; i < 24; i++) {
    const x = 37 * Math.sin(i * 2.399),
      z = -19.4 + Math.sin(i * 1.137) * 0.4;
    for (let j = 0; j < 5; j++) {
      const a = j * 1.2566;
      oval(
        p,
        i % 2 ? 0xe96a42 : 0xfff1ca,
        x + 0.096 * Math.sin(a),
        0.005,
        z + 0.096 * Math.cos(a),
        0.048,
        0.036,
        0.117,
      ).rotation.y = a;
    }
  }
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
let dusk;
const tint = new T.Color();
export function drawBeach(sim, dt) {
  const t = runtime.time,
    s = sim.p.shops[0];
  // Dusk and dawn fade over a few seconds. The first frame starts settled.
  const goal = Number(!!sim.p.night);
  dusk = dusk === undefined ? goal : dusk + Math.max(-dt / 4, Math.min(dt / 4, goal - dusk));
  const k = dusk * dusk * (3 - 2 * dusk);
  visuals.lit = k > 0.4;
  uniforms.clock.value = t;
  for (const lamp of lights) lamp.visible = visuals.lit;
  uniforms.night.value = k;
  nightfall(k);
  const blend = (color, day, night) => color.setHex(day).lerp(tint.setHex(night), k);
  // Bright, even daylight with soft shadows; moonlight at night.
  sky.intensity = 2.05 - 1.14 * k;
  blend(sky.color, 0xfffafa, 0x829ad9);
  blend(sky.groundColor, 0x9fb3cc, 0x89a1bf);
  sun.intensity = 1.85 - 0.76 * k;
  blend(sun.color, 0xfff6e8, 0x90bfff);
  blend(scene.background, 0x74d3f5, 0x15284b);
  warm.position.set(visuals.cameraTarget.x, 5, visuals.cameraTarget.y);
  warm.intensity = 22 * k;
  drawHarbour(visuals.world, s, { lamp, palm, guest, dish: (p, i) => meal(p, i, 0) });
  for (const k in lots) lots[k].visible = !!s?.[k];
  lots.poolPlot.visible = lots.poolPlot.visible && !s?.pool;
  for (const { g, start, dir } of walkers) {
    const x = ((((start + 40 + dir * t * 1.43) % 80) + 80) % 80) - 40;
    const z = dir > 0 ? -10.12 : -11.21;
    g.visible = visuals.radius < 130 && Math.abs(x - visuals.cameraTarget.x) < visuals.radius * 1.2 + 8;
    if (!g.visible) continue;
    g.position.set(x, 0, z);
    g.rotation.y = (dir * Math.PI) / 2;
    g.gait = 0.86;
    g.phase = (t * 1.43 * 2 * Math.PI) / 1.52 + start;
    g.pose(dt, false);
  }
  for (const { g } of people) {
    if (!g.parent.visible) continue;
    g.pose(dt, false);
  }
}
