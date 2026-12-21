import { $, canvasState, renderer } from '../art/engine.js';
import { endTest, startTest, stepTest, testing } from '../art/bench.js';
import { currentLevel } from '../art/quality.js';
import { element, text } from './components.js';

// The speed test takes over the screen, then shows a result to screenshot.
export let result = null;
let show;
export function runTest(level, open) {
  show = open;
  // Let the message appear before the city is built.
  document.body.classList.add('testing');
  $('#bench').hidden = false;
  text('benchText', 'Building the test city');
  setTimeout(() => startTest(level ?? currentLevel(), finish), 60);
}
function finish(r) {
  result = r;
  document.body.classList.remove('testing');
  $('#bench').hidden = true;
  canvasState.stale = true;
  show();
}
export function wireTest() {
  text('benchStop', 'Stop test');
  $('#benchStop').onclick = () => endTest(false);
}
let said = 0;
export function drawTest(elapsed) {
  stepTest(elapsed);
  const run = testing();
  if (run && run.left !== said) {
    said = run.left;
    text('benchText', run.t < 0 ? 'Getting ready' : run.title + ' · ' + run.left + 's left');
  }
}
function chip() {
  const gl = renderer.getContext(),
    info = gl.getExtension('WEBGL_debug_renderer_info');
  return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'Unknown';
}
export function drawResult(host) {
  const { parts, level, ratio, pass } = result;
  element(
    host,
    'h3',
    pass ? 'bench-pass' : 'bench-fail',
    pass ? 'Passed · 30 or more' : 'Below 30 frames',
  );
  const table = element(host, 'table', 'bench', '');
  const row = (cells, tag = 'td') => {
    const line = element(table, 'tr', '', '');
    for (const c of cells) element(line, tag, '', c + '');
  };
  row(['View', 'Frames a second', 'Slowest 1%', 'Late frames'], 'th');
  for (const p of parts) row([p.name, p.fps, p.low, p.late + '%']);
  const draw = element(host, 'table', 'bench', ''),
    line = (cells, tag = 'td') => {
      const tr = element(draw, 'tr', '', '');
      for (const c of cells) element(tr, tag, '', c + '');
    };
  line(['View', 'Draw calls', 'Triangles'], 'th');
  for (const p of parts) line([p.name, p.calls, Math.round(p.triangles / 1000) + 'k']);
  const size = [innerWidth, innerHeight].map((n) => Math.round(n * ratio)).join(' × ');
  element(host, 'p', '', '').textContent = level + ' graphics · ' + size + ' · ' + chip();
}
