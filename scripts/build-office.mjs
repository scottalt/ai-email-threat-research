import { build } from 'vite';

import { mkdir, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { roomBuild } from './room-build.mjs';

const { enabled } = roomBuild(process.env);
if (!enabled && process.env.VERCEL_ENV && ['public/office', 'public/room'].some(path => existsSync(path))) {
  throw new Error('Unexpected office assets in a Classic deployment. Build from a clean checkout.');
}

if (enabled) {
  // Generate a compact set from the existing licensed maps before Vite fingerprints them.
  const { default: sharp } = await import('sharp');
  const folder = 'office/studio/materials';
  await mkdir(folder + '/compact', { recursive: true });
  for (const name of await readdir(folder)) {
    if (!/-(Diffuse|nor_gl|Rough)\.jpg$/.test(name)) continue;
    await sharp(folder + '/' + name).resize(768, 768, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82, effort: 2 }).toFile(folder + '/compact/' + name.replace('.jpg', '.webp'));
  }
  const options = { root: 'office/studio', base: './', publicDir: false, envFile: false, configFile: false };
  // Start the scene download with the entry script, before JS runs.
  await build({ ...options, plugins: [{
    name: 'preload-workstation',
    transformIndexHtml(_, context) {
      const scene = Object.values(context.bundle ?? {}).find(chunk =>
        chunk.type === 'chunk' && chunk.facadeModuleId?.endsWith('/scene.js'))
      if (scene) return [{ tag: 'link', attrs: { rel: 'modulepreload', href: '/office/' + scene.fileName } }]
    },
  }], build: { outDir: '../../public/office', emptyOutDir: false } });
  await build({ ...options, build: {
    outDir: '../../public/room/c922a97d8bcd', emptyOutDir: false,
    rollupOptions: {
      input: 'office/studio/visuals.js', preserveEntrySignatures: 'strict',
      output: { entryFileNames: 'room.js' },
    },
  } });
}
