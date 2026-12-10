// Minify the site's own CSS/JS into *.min.* files next to their sources.
//
// There is no bundler: the layout loads these files directly, and the deploy
// only runs `git pull`, so the minified output is committed. Run
// `npm run build:assets` after editing any source listed below.
//
// public/assets/build-manifest.json records each source's sha256;
// tests/Unit/AssetBuildManifestTest.php fails when a source changed without a
// rebuild, so a stale .min file cannot ship unnoticed.

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { transform } from 'esbuild';

const SOURCES = [
    'public/assets/css/custom.css',
    'public/assets/css/redesign.css',
    'public/assets/js/home.js',
    'public/assets/js/theme-manager.js',
    'public/assets/js/clipboard.js',
    'public/assets/js/preview-renderer.js',
    'public/assets/js/upload-manager.js',
    'public/assets/js/encryption-module.js',
    'public/assets/js/pwa-manager.js',
    'public/assets/js/realtime.js',
    'public/assets/js/clipboard-sync.js',
    'public/assets/js/site.js',
    'public/assets/js/guest-discovery.js',
    'public/assets/js/feedback.js',
    'public/assets/js/blog-index.js',
    'public/assets/js/how-it-works.js',
];

// Line endings are normalised so the hash matches AssetBuildManifestTest on
// any checkout (the test normalises the same way).
const sha256 = (text) => createHash('sha256').update(text.replace(/\r\n/g, '\n')).digest('hex');
const minPath = (src) => src.replace(/\.(css|js)$/, '.min.$1');

const manifest = {};

for (const src of SOURCES) {
    const code = readFileSync(src, 'utf8');
    const loader = src.endsWith('.css') ? 'css' : 'js';

    // Minify only: no bundling, no format change, no syntax lowering. The
    // scripts stay classic browser scripts sharing globals, as before.
    const result = await transform(code, {
        loader,
        minify: true,
        legalComments: 'none',
        charset: 'utf8',
    });

    const out = minPath(src);
    writeFileSync(out, result.code);
    manifest[src] = sha256(code);

    const before = Buffer.byteLength(code);
    const after = Buffer.byteLength(result.code);
    console.log(`${out}  ${before} -> ${after} bytes (-${Math.round((1 - after / before) * 100)}%)`);
}

writeFileSync('public/assets/build-manifest.json', JSON.stringify(manifest, null, 4) + '\n');
console.log('wrote public/assets/build-manifest.json');
