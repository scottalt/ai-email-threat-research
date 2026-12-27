import { build } from 'vite';

import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { roomBuild } from './room-build.mjs';

const { enabled } = roomBuild(process.env);
if (!enabled && process.env.VERCEL_ENV && ['public/office', 'public/room'].some(path => existsSync(path))) {
  throw new Error('Unexpected office assets in a Classic deployment. Build from a clean checkout.');
}

// Average each 2x2 block of the studio reflection in linear light and write it
// back as run-length encoded Radiance. Phones only see it as a soft reflection.
async function halveStudio(source, target) {
  const { HDRLoader } = await import('three/addons/loaders/HDRLoader.js');
  const { FloatType } = await import('three');
  const loader = new HDRLoader();
  loader.type = FloatType;
  const { data, width, height } = loader.parse(new Uint8Array(await readFile(source)).buffer);
  const w = width / 2, h = height / 2;
  const out = [Buffer.from(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${h} +X ${w}\n`)];
  for (let y = 0; y < h; y++) {
    const channels = Array.from({ length: 4 }, () => new Uint8Array(w));
    for (let x = 0; x < w; x++) {
      const at = (y * 2 * width + x * 2) * 4, below = at + width * 4;
      const color = [0, 1, 2].map(c => (data[at + c] + data[at + 4 + c] + data[below + c] + data[below + 4 + c]) / 4);
      const peak = Math.max(...color);
      if (peak < 1e-32) continue;
      const exponent = Math.floor(Math.log2(peak)) + 1;
      color.forEach((value, c) => { channels[c][x] = Math.min(255, value * 256 / 2 ** exponent); });
      channels[3][x] = exponent + 128;
    }
    const line = [2, 2, w >> 8, w & 255];
    for (const channel of channels) {
      const run = i => { let n = 1; while (n < 127 && i + n < w && channel[i + n] === channel[i]) n++; return n; };
      for (let i = 0; i < w;) {
        const same = run(i);
        if (same > 3) { line.push(128 + same, channel[i]); i += same; continue; }
        const start = i;
        while (i < w && i - start < 128 && run(i) <= 3) i++;
        line.push(i - start, ...channel.subarray(start, i));
      }
    }
    out.push(Buffer.from(line));
  }
  await writeFile(target, Buffer.concat(out));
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
  await halveStudio(folder + '/studio_small_08-hdri.hdr', folder + '/compact/studio_small_08-hdri.hdr');
  const options = { root: 'office/studio', base: './', publicDir: false, envFile: false, configFile: false };
  // Start the scene download with the entry script, before JS runs.
  await build({ ...options, plugins: [{
    name: 'preload-workstation',
    transformIndexHtml(_, context) {
      const scene = Object.values(context.bundle ?? {}).find(chunk =>
        chunk.type === 'chunk' && chunk.facadeModuleId?.endsWith('/scene.js'))
      if (!scene) return
      // The dynamic import waits for its stylesheet, so fetch that early too.
      return [{ tag: 'link', attrs: { rel: 'modulepreload', href: '/office/' + scene.fileName } },
        ...[...scene.viteMetadata?.importedCss ?? []].map(file => ({
          tag: 'link', attrs: { rel: 'preload', as: 'style', crossorigin: true, href: '/office/' + file },
        }))]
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
