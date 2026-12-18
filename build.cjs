const path = require('node:path');
const { buildSync } = require('esbuild');

// Keep one browser bundle for local file URLs and Android's offline asset origin.
function buildGame(entry = 'src/main.js', output = 'web/game.js') {
  buildSync({
    absWorkingDir: __dirname,
    entryPoints: [path.resolve(__dirname, entry)],
    outfile: path.resolve(__dirname, output),
    platform: 'browser',
    format: 'iife',
    bundle: true,
    target: 'chrome90',
    banner: { js: '// Built with npm run build. Edit the separate modules in src/.' },
  });
}
if (require.main === module) buildGame();
module.exports = { buildGame };
