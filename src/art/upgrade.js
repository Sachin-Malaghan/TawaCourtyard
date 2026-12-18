import { T, box, group } from './engine.js';
let fx;
// Reuse one burst for openings and upgrades. It is cosmetic and has no effect on routes.
export function celebrate(sim, point, wide = false, hire = false) {
  sim.upgrade = { point, wide, hire, start: sim.time };
}
export function drawUpgrade(world, sim) {
  if (!fx) {
    const root = group(world);
    const glow = new T.MeshBasicMaterial({
      color: 0xffcd57,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    });
    const ring = new T.Mesh(new T.RingGeometry(0.962, 1, 56), glow);
    root.add(ring);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.131;
    const flakes = Array.from({ length: 28 }, (_, i) =>
      box(root, [0xffc233, 0xfff8bc, 0x27ac93, 0xf88544][i % 4], 0, 0, 0, 0.076, 0.176, 0.045),
    );
    fx = { root, ring, glow, flakes };
  }
  const event = sim.upgrade;
  const age = event ? sim.time - event.start : 10;
  fx.root.visible = age < 1.86;
  if (!fx.root.visible) return;
  const t = Math.max(0, (age - 0.25) / 1.61);
  const radius = event.wide ? 10.45 : event.hire ? 1.14 : 2.09;
  fx.root.position.set(event.point.x, 0, event.point.z);
  fx.ring.scale.setScalar(radius * (0.5 + 0.56 * Math.sqrt(t)));
  fx.glow.opacity = Math.sin(Math.PI * t);
  fx.flakes.forEach((m, i) => {
    const u = Math.max(0, (t - (i % 5) * 0.034) * 1.1),
      r = radius * (0.49 + 0.53 * u);
    m.position.set(
      Math.cos(i * 2.4) * r,
      (event.wide ? 6 : 3.5) * Math.sin(Math.PI * u) + 0.2,
      Math.sin(i * 2.4) * r,
    );
    m.rotation.set(u * 7, i * 2 + u * 14, i + u * 8);
    const size = Math.max(0, Math.sin(Math.PI * u)) * (event.wide ? 2 : 1);
    m.scale.set(size * 0.089, size * 0.208, size * 0.056);
  });
}
