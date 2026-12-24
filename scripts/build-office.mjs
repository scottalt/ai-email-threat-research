import { build } from 'vite';

import { existsSync } from 'node:fs';
import { roomBuild } from './room-build.mjs';

const { enabled } = roomBuild(process.env);
if (!enabled && process.env.VERCEL_ENV && ['public/office', 'public/room'].some(path => existsSync(path))) {
  throw new Error('Unexpected office assets in a Classic deployment. Build from a clean checkout.');
}

if (enabled) {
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
