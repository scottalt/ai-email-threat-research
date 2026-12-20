import { build } from 'vite';

const enabled = process.env.VERCEL_ENV
  ? process.env.VERCEL_ENV === 'preview' && ['dev', 'feat/room-cutover', 'feat/dev-office-default'].includes(process.env.VERCEL_GIT_COMMIT_REF)
  : process.env.NEXT_PUBLIC_ROOM_PREVIEW === '1';

if (enabled) {
  const options = { root: 'office/studio', base: './', publicDir: false, envFile: false, configFile: false };
  await build({ ...options, build: { outDir: '../../public/office', emptyOutDir: false } });
  await build({ ...options, build: {
    outDir: '../../public/room/c922a97d8bcd', emptyOutDir: false,
    rollupOptions: {
      input: 'office/studio/visuals.js', preserveEntrySignatures: 'strict',
      output: { entryFileNames: 'room.js' },
    },
  } });
}
