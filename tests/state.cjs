const { buildSync } = require('esbuild'),
  path = require('path');
const code = buildSync({
  stdin: {
    contents: [
      'core/rewards',
      'core/engagement',
      'content/engagement',
      'sim/stroll',
      'sim/city',
      'content/districts',
      'content/town',
      'sim/batches',
      'sim/shift',
      'sim/resort',
      'sim/team',
      'core/revenue',
      'sim/guests',
      'ui/completions',
      'content/projects',
      'content/expansion',
      'sim/construction',
      'content/opening',
      'sim/navigation',
      'sim/grid',
      'content/venues',
      'content/layouts',
      'core/economy',
      'core/clock',
      'core/pantry',
      'core/requirements',
      'sim/upkeep',
      'core/persistence',
    ]
      .map((f) => "export * from './" + f + ".js'")
      .join('\n'),
    resolveDir: path.join(__dirname, '../src'),
  },
  bundle: true,
  format: 'cjs',
  platform: 'node',
  write: false,
}).outputFiles[0].text;
new Function('module', 'exports', code)(module, module.exports);
