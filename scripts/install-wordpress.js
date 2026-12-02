import { runCLI } from '@wp-playground/cli';
import { wordPressBlueprint } from '../src/controllers/wordpress.js';

await runCLI({
  command: 'run-blueprint',
  'site-url': 'https://forge-dobrov.onreza.app/wordpress/',
  php: '8.3',
  wp: '6.9',
  intl: false,
  workers: 1,
  blueprint: await wordPressBlueprint(),
  wordpressInstallMode: 'install-from-existing-files',
  'mount-before-install': [{
    hostPath: process.argv[2],
    vfsPath: '/wordpress',
  }],
});
