import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Resolve from this file, independently of the shell's current directory.
const indexPath = fileURLToPath(new URL('../dist/index.html', import.meta.url));
const html = readFileSync(indexPath, 'utf8');
if (!statSync(indexPath).size || !/<script\b[^>]*src=/i.test(html)) {
  throw new Error('Web export is missing the app entry point or JavaScript bundle. Run expo export --platform web first.');
}
console.log('Verified web export contains index.html and its app bundle.');
