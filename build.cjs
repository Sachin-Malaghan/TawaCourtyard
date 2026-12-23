const fs = require('node:fs');
const path = require('node:path');
const { buildSync } = require('esbuild');

// Keep one browser bundle for local file URLs and Android's offline asset origin.
// A store build leaves out the master key, the tester controls and the speed test.
function buildGame(entry = 'src/main.js', output = 'web/game.js', store = false) {
  buildSync({
    absWorkingDir: __dirname,
    entryPoints: [path.resolve(__dirname, entry)],
    outfile: path.resolve(__dirname, output),
    platform: 'browser',
    format: 'iife',
    bundle: true,
    target: 'chrome90',
    ...(store && { define: { STORE_BUILD: 'true' }, minifySyntax: true }),
    banner: { js: '// Built with npm run build. Edit the separate modules in src/.' },
  });
}
// The store version goes to its own ignored folder, so web/ stays the test version.
function buildStore(folder = 'build/store') {
  const out = path.resolve(__dirname, folder);
  fs.rmSync(out, { recursive: true, force: true });
  fs.cpSync(path.resolve(__dirname, 'web'), out, { recursive: true });
  buildGame('src/main.js', path.join(out, 'game.js'), true);
}
if (require.main === module) process.argv.includes('--store') ? buildStore() : buildGame();
module.exports = { buildGame, buildStore };
