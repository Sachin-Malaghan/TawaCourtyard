import { $ } from '../art/engine.js';
const paths = {
  pause: 'M8 5v14m8-14v14M9 5v14m8-14v14',
  close: 'M6 6l12 12M6 18 18 6',
  plus: 'M12 4v16M4 12h16',
  minus: 'M4 12h16',
  plot: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  focus: 'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5M15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
  chart: 'M4 20V9m7 11V4m7 16v-6M3 20h18',
  cash: 'M3 5h16v15H3zM3 9h17m-6 4h7v4h-7z',
  build: 'M3 21l7-8m3-3 4-4 3 3 2-2-5-5-6 1 2 2-4 4M3 3l18 18-4 .5L2.5 6z',
  team: 'M11 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M1 20c0-8 13-8 13 0m1-16a4 4 0 0 1 0 8m1 2q6 0 6 6',
  hr: 'M2 8l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 8v8',
  open: 'M3 20V9h18v11H3m-1-11 3-6h14l3 6M8 3 7 9m9-6 1 6m-8 11v-6h6v6',
  table: 'M3 9h18v4H3zM6 13v7m12-7v7M7 6h10',
  kitchen: 'M2 13h18l-3 7H6zM6 10q3-2 0-4m6 3q3-3 0-6m6 7q3-2 0-4',
  next: 'M5 12h14m-6-6 6 6-6 6',
  check: 'M4 12l5 6L21 5',
};
export const icon = (id) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + paths[id] + '"/></svg>';
export const money = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
export const compact = (n) => (n < 100000 ? money(n) : '₹' + (n / 100000).toFixed(1) + 'L');
export function text(id, s) {
  const el = $('#' + id);
  if (el.textContent !== s) el.textContent = s;
}
export function html(id, s) {
  const el = $('#' + id);
  if (el.dataset.html !== s) {
    el.dataset.html = s;
    el.innerHTML = s;
  }
}
let timeout;
export function notify(s) {
  text('notice', s);
  clearTimeout(timeout);
  timeout = setTimeout(() => text('notice', ''), 2600);
}
export function element(parent, tag, css, html) {
  const e = document.createElement(tag);
  e.className = css;
  e.innerHTML = html;
  parent.append(e);
  return e;
}
export function button(parent, title, click, css = 'wide') {
  const el = element(parent, 'button', css, title);
  el.onclick = click;
  return el;
}
export function card(host, title, copy, value, click, ic = 'next', ready = false) {
  const e = element(
    host,
    click ? 'button' : 'div',
    'card',
    (ic ? icon(ic) : '') +
      '<div class="left"><b>' +
      title +
      '</b><p>' +
      copy +
      '</p></div>' +
      (value ? '<em class="' + (ready ? 'ready' : '') + '">' + value + '</em>' : ''),
  );
  if (click) e.onclick = click;
  return e;
}
export const copy = (host, msg) => element(host, 'p', '', msg);
export function bar(host, label, n, max, currency = false) {
  const show = currency ? money : (x) => x;
  element(host, 'div', 'line', label + '<span>' + show(n) + ' / ' + show(max) + '</span>');
  element(host, 'div', 'bar', '<i style="width:' + Math.min(100, (n / max) * 100) + '%"></i>');
}
export function picker(host, p, id, fn) {
  const sel = element(host, 'select', '', '');
  sel.setAttribute('aria-label', 'Restaurant');
  p.forEach((v, i) => sel.add(new Option(v.name + ' · ' + v.type, i, false, i === id)));
  sel.onchange = () => fn(Number(sel.value));
}
