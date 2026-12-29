import { readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

// Vite preserves the hand-written legal pages in ../executing. Remove only
// hashed bundles from earlier builds so repeat builds cannot accumulate stale files.
const output = fileURLToPath(new URL('../../executing/', import.meta.url));
const assets = join(output, 'assets');
try {
  for (const file of readdirSync(assets)) {
    if (/^(index|charts|motion|react-vendor)-.*\.(js|css)$/.test(file)) rmSync(join(assets, file), { force: true });
  }
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
rmSync(join(output, 'icons'), { recursive: true, force: true });
