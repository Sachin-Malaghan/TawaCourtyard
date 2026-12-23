import { T, mats } from './engine.js';

// Ground textures laid in world metres. A road, a pavement or a lawn keeps the
// same sharp pattern however long it is, and joins up across separate pieces.
// The colour of the material tints the mostly light pattern.
export function laid(name, size, draw, color = 0xffffff) {
  const key = name + ':' + color;
  if (mats[key]) return mats[key];
  const a = document.createElement('canvas');
  a.width = a.height = 256;
  const c = a.getContext('2d');
  draw(c, 256, random(name));
  const map = new T.CanvasTexture(a);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 8;
  const m = new T.MeshStandardMaterial({ map, color, roughness: 0.92 });
  const scale = (1 / size).toFixed(5);
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vLaid;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 laidAt = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
        laidAt = instanceMatrix * laidAt;
        #endif
        vLaid = (modelMatrix * laidAt).xz;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vLaid;')
      .replace('#include <map_fragment>', `diffuseColor *= texture2D(map, vLaid * ${scale});`);
  };
  m.customProgramCacheKey = () => 'laid' + scale;
  return (mats[key] = m);
}
// The same patterns on every run, so screenshots compare.
function random(seed) {
  let s = [...seed].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}
const grey = (v, alpha = 1) => `rgba(${v},${v},${v},${alpha})`;
// Fine grit with a few patches, four metres a tile.
function grit(c, w, r) {
  c.fillStyle = grey(236);
  c.fillRect(0, 0, w, w);
  for (let i = 0; i < 5; i++) {
    c.fillStyle = grey(r() < 0.5 ? 222 : 246, 0.5);
    c.fillRect(r() * w, r() * w, 30 + r() * 70, 20 + r() * 50);
  }
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = grey(r() < 0.55 ? 200 + r() * 25 : 250, 0.7);
    c.fillRect(r() * w, r() * w, 1 + r() * 1.5, 1 + r() * 1.5);
  }
}
// Square slabs, sixty centimetres a side, with dark joints.
function slabs(c, w, r) {
  c.fillStyle = grey(176);
  c.fillRect(0, 0, w, w);
  const n = 2,
    s = w / n;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      c.fillStyle = grey(232 + Math.floor(r() * 18));
      c.fillRect(i * s + 2, j * s + 2, s - 4, s - 4);
      for (let k = 0; k < 120; k++) {
        c.fillStyle = grey(r() < 0.5 ? 215 : 252, 0.6);
        c.fillRect(i * s + 3 + r() * (s - 7), j * s + 3 + r() * (s - 7), 1.5, 1.5);
      }
    }
}
// Short strokes in two tones read as mown grass.
function blades(c, w, r) {
  c.fillStyle = grey(232);
  c.fillRect(0, 0, w, w);
  for (let i = 0; i < 6; i++) {
    c.fillStyle = grey(r() < 0.5 ? 214 : 250, 0.45);
    c.beginPath();
    c.arc(r() * w, r() * w, 20 + r() * 40, 0, 7);
    c.fill();
  }
  for (let i = 0; i < 1800; i++) {
    c.fillStyle = grey(r() < 0.5 ? 190 + r() * 30 : 255, 0.75);
    c.fillRect(r() * w, r() * w, 1.2, 2.5 + r() * 3);
  }
}
// Boards across a walkway, in real wood colours.
function boards(c, w, r) {
  const n = 8,
    s = w / n;
  for (let i = 0; i < n; i++) {
    const tone = r();
    c.fillStyle = `rgb(${158 + tone * 30},${92 + tone * 22},${54 + tone * 14})`;
    c.fillRect(0, i * s, w, s);
    for (let k = 0; k < 14; k++) {
      c.fillStyle = r() < 0.5 ? 'rgba(90,45,22,.28)' : 'rgba(255,230,190,.18)';
      c.fillRect(r() * w, i * s + 2 + r() * (s - 4), 40 + r() * 140, 1);
    }
    c.fillStyle = 'rgba(60,30,15,.75)';
    c.fillRect(0, i * s, w, 2);
    c.fillRect(Math.floor(r() * w), i * s, 2, s);
  }
}
// Stone flags in staggered rows.
function flags(c, w, r) {
  c.fillStyle = '#9d907a';
  c.fillRect(0, 0, w, w);
  const rows = 4,
    h = w / rows;
  for (let j = 0; j < rows; j++) {
    let x = j % 2 ? -h * 0.6 : 0;
    while (x < w) {
      const l = h * (1 + r() * 0.9),
        tone = 224 + r() * 22;
      c.fillStyle = `rgb(${tone},${tone - 10},${tone - 26})`;
      c.fillRect(x + 2, j * h + 2, l - 4, h - 4);
      if (x + l > w) c.fillRect(x + 2 - w, j * h + 2, l - 4, h - 4);
      x += l;
    }
  }
}
export const asphalt = (color) => laid('asphalt', 4, grit, color),
  pavingOf = (color) => laid('paving', 1.2, slabs, color),
  lawn = (color) => laid('grass', 3, blades, color),
  concrete = (color) => laid('concrete', 3, grit, color),
  deck = () => laid('deck', 1.6, boards),
  flagstones = () => laid('flags', 2, flags);
