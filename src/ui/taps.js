// Phones send no click while another finger is on the screen, so every button
// seemed dead to a player with a thumb on the stick. With two fingers down, a
// button is pressed here when its own finger lifts.
const held = new Map();
let done = null;
export function wireTaps() {
  document.addEventListener(
    'pointerdown',
    (e) => {
      const button = e.target.closest?.('button');
      held.set(e.pointerId, { button, shared: held.size > 0 });
      if (held.size > 1) for (const h of held.values()) h.shared = true;
    },
    true,
  );
  document.addEventListener('pointercancel', (e) => held.delete(e.pointerId), true);
  document.addEventListener(
    'pointerup',
    (e) => {
      const h = held.get(e.pointerId);
      held.delete(e.pointerId);
      if (!h?.shared || !h.button || h.button.disabled || !h.button.isConnected) return;
      const r = h.button.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      done = { button: h.button, at: e.timeStamp };
      h.button.click();
    },
    true,
  );
  // Some browsers still send their own click afterwards. Count it once.
  document.addEventListener(
    'click',
    (e) => {
      if (!e.isTrusted || !done || e.timeStamp - done.at > 500) return;
      if (!done.button.contains(e.target)) return;
      done = null;
      e.stopImmediatePropagation();
      e.preventDefault();
    },
    true,
  );
}
