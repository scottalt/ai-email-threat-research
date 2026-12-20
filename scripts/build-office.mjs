import { build } from 'vite';

const enabled = process.env.VERCEL_ENV
  ? process.env.VERCEL_ENV === 'preview' && ['dev', 'feat/room-cutover', 'feat/dev-office-default', 'feat/office-warmup', 'feat/signin-performance', 'feat/monitor-performance'].includes(process.env.VERCEL_GIT_COMMIT_REF)
  : process.env.NEXT_PUBLIC_ROOM_PREVIEW === '1';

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
