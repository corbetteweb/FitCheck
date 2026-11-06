import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import ts from 'typescript';

const worker = await readFile('apps/mobile/dist/wearence-photos-sw.js');
const source = await readFile('apps/mobile/src/features/photos/photoStore.ts', 'utf8');
const module = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 } }).outputText;
const portraitSource = await readFile('apps/mobile/src/features/photos/portraitService.web.ts', 'utf8');
const portraitModule = ts.transpileModule(portraitSource, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 } }).outputText.replace("'./photoStore'", "'/store.js'");
const server = createServer(async (req, res) => {
  if (req.url === '/portrait.js') return res.writeHead(200, { 'Content-Type': 'text/javascript' }).end(portraitModule);
  if (/^\/portrait-model\/[\d.]+\/[\w.]+$/.test(req.url)) {
    const type = req.url.endsWith('.js') ? 'text/javascript' : req.url.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream';
    const file = await readFile('apps/mobile/dist' + req.url).catch(() => null);
    return res.writeHead(file ? 200 : 404, { 'Content-Type': type }).end(file);
  }
  if (req.url === '/store.js' || req.url === '/wearence-photos-sw.js') {
    res.setHeader('Content-Type', 'text/javascript');
    res.end(req.url === '/store.js' ? module : worker);
  } else if (req.url === '/') {
    res.setHeader('Content-Type', 'text/html');
    res.end('<title>Photo storage regression</title>');
  } else {
    res.writeHead(404).end();
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = 'http://127.0.0.1:' + server.address().port;
const profile = await mkdtemp(join(tmpdir(), 'wearence-photo-test-'));
let context;
try {
  context = await chromium.launchPersistentContext(profile, { args: ['--enable-unsafe-swiftshader'] });
  let page = await context.newPage();
  await page.goto(origin);
  // Public-domain Eileen Collins portrait distributed with scikit-image.
  const fixture = await fetch('https://raw.githubusercontent.com/scikit-image/scikit-image/v0.20.0/skimage/data/astronaut.png');
  assert.ok(fixture.ok, 'load the test portrait');
  const alpha = await page.evaluate(async (photo) => {
    const { isolateProfilePortrait } = await import('/portrait.js');
    const key = await isolateProfilePortrait(photo);
    const image = new Image();
    image.src = key;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, image.width, image.height).data;
    return [pixels[(100 * image.width + 220) * 4 + 3], pixels[(10 * image.width + 10) * 4 + 3]];
  }, 'data:image/png;base64,' + Buffer.from(await fixture.arrayBuffer()).toString('base64'));
  assert.ok(alpha[0] > 200 && alpha[1] < 50, 'preserve the face and remove the corner background: ' + alpha);
  const saved = await page.evaluate(async () => {
    const store = await import('/store.js');
    const canvas = document.createElement('canvas');
    canvas.width = 37;
    canvas.height = 23;
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    const picker = URL.createObjectURL(blob);
    const key = await store.keepPhoto(picker);
    URL.revokeObjectURL(picker);
    const bytes = [...new Uint8Array(await blob.arrayBuffer())];
    return { key, bytes };
  });
  await context.close();
  context = await chromium.launchPersistentContext(profile);
  page = await context.newPage();
  await page.goto(origin);
  const result = await page.evaluate(async key => {
    const store = await import('/store.js');
    const image = new Image();
    image.src = store.resolvePhoto(key);
    await image.decode();
    const bytes = [...new Uint8Array(await (await fetch(key)).arrayBuffer())];
    await store.forgetUnusedPhotos([key]);
    const retained = (await fetch(key)).ok;
    await store.deletePhoto(key);
    const deleted = (await fetch(key)).status;
    const png = await store.keepPng('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aFZkAAAAASUVORK5CYII=');
    await store.deleteAllPhotos();
    return { bytes, retained, deleted, cleared: (await fetch(png)).status, dimensions: [image.naturalWidth, image.naturalHeight] };
  }, saved.key);
  assert.deepEqual(result, { bytes: saved.bytes, retained: true, deleted: 404, cleared: 404, dimensions: [37, 23] });
  console.log('Verified image decode and original bytes after a browser restart, reference retention, deletion and account wipe.');
} finally {
  await context?.close();
  server.close();
  await rm(profile, { recursive: true, force: true });
}
