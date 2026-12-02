import { readdir, rm } from 'node:fs/promises';

const directory = new URL('../node_modules/@php-wasm/', import.meta.url);
for (const name of await readdir(directory)) {
  if (!/^node-\d+-\d+$/.test(name) || name === 'node-8-3') continue;
  // Retain package metadata and JavaScript for the loader's dynamic imports.
  for (const runtime of ['asyncify', 'jspi']) {
    await rm(new URL(`${name}/${runtime}/`, directory), { recursive: true, force: true });
  }
}
