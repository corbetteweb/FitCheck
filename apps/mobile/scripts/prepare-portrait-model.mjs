import { copyFile, mkdir, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const manifest = require.resolve('@mediapipe/selfie_segmentation/package.json');
const source = dirname(manifest);
const output = new URL('../public/portrait-model/' + require(manifest).version + '/', import.meta.url);
await mkdir(output, { recursive: true });
for (const name of await readdir(source)) {
  if (name.startsWith('selfie_segmentation')) await copyFile(join(source, name), new URL(name, output));
}
