import { constants, createReadStream, createWriteStream } from 'node:fs';
import { access, mkdir, rename, rm } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import { createBrotliDecompress } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import tar from 'tar-fs';

if (process.platform === 'linux' && process.arch === 'x64') {
  const bin = new URL('../node_modules/@sparticuz/chromium/bin/', import.meta.url);
  const runtime = new URL('./runtime/', bin);
  const executable = new URL('chromium', runtime);
  const prepared = await access(executable, constants.X_OK).then(() => true, () => false);
  if (!prepared) {
    await mkdir(new URL('fonts/', runtime), { recursive: true });
    const readArchive = (name, target) =>
      pipeline(createReadStream(new URL(name, bin)), createBrotliDecompress(), target);
    await Promise.all([
      readArchive('swiftshader.tar.br', tar.extract(fileURLToPath(runtime))),
      readArchive('al2023.tar.br', tar.extract(fileURLToPath(runtime))),
      readArchive('fonts.tar.br', tar.extract(fileURLToPath(new URL('fonts/', runtime)))),
      readArchive('chromium.br', createWriteStream(new URL('chromium.partial', runtime), { mode: 0o755 })),
    ]);
    await rename(new URL('chromium.partial', runtime), executable);
  }

  // The compressed binary is redundant after extraction.
  await rm(new URL('chromium.br', bin), { force: true });
}
