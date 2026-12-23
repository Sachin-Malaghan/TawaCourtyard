import { T, bake, camera, group, scene } from './engine.js';
import { gem } from './buildings.js';
import { interfaceState as ui } from '../core/session.js';

// A sky that fades from the haze at the horizon to deeper blue overhead, and
// slow clouds seen from the street. Both follow the colour of the hour.
let dome, clouds;
const deep = new T.Color(),
  night = new T.Color(0x0a1530);
export function setupSky() {
  dome = new T.Mesh(
    new T.SphereGeometry(860, 24, 12),
    new T.ShaderMaterial({
      uniforms: { top: { value: new T.Color() }, low: { value: new T.Color() } },
      vertexShader: `varying float h;
        void main() { h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 top; uniform vec3 low; varying float h;
        void main() { gl_FragColor = vec4(mix(low, top, smoothstep(0.0, 0.5, h)), 1.0);
        #include <colorspace_fragment>
        }`,
      side: T.BackSide,
      depthWrite: false,
      fog: false,
    }),
  );
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  scene.add(dome);
  clouds = group(scene);
  const p = group(clouds);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + Math.sin(i * 3.1) * 0.2,
      d = 230 + (i % 4) * 45,
      x = Math.cos(a) * d,
      z = Math.sin(a) * d,
      y = 70 + (i % 5) * 12,
      s = 9 + (i % 3) * 4;
    for (let k = 0; k < 5; k++)
      gem(
        p,
        0xffffff,
        x + (k - 2) * s * 0.8 + Math.sin(k * 7 + i) * 2,
        y + (k === 2 ? s * 0.35 : 0) + Math.cos(k * 5) * 2,
        z + Math.sin(k * 3 + i) * s * 0.4,
        s * (k === 2 ? 1.15 : 0.8),
        s * 0.55,
        s * 0.75,
      );
  }
  bake(p);
  p.traverse((o) => o.isMesh && (o.castShadow = o.receiveShadow = false));
}
export function drawSky(time) {
  if (!dome) return;
  const bg = scene.background,
    u = dome.material.uniforms;
  u.low.value.copy(bg);
  // Overhead the colour is deeper, and nearly black-blue at night.
  deep.copy(bg).multiplyScalar(0.55);
  deep.b = Math.min(1, deep.b * 1.35);
  u.top.value.copy(deep).lerp(night, Math.max(0, 0.35 - bg.b) * 1.5);
  dome.position.copy(camera.position);
  clouds.visible = ui.mode === 'walk';
  if (!clouds.visible) return;
  clouds.position.set(camera.position.x, 0, camera.position.z);
  clouds.rotation.y = time * 0.004;
}
