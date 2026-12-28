// Shrinks an exported scene for the web: node tools/pack.mjs kitchen
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRTextureBasisu } from '@gltf-transform/extensions';
import { dedup, prune, weld, resample, meshopt, textureCompress, simplify, listTextureSlots } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { mkdirSync, statSync, readFileSync } from 'node:fs';
const n = process.argv[2], src = `.cache/build/${n}.glb`, out = `public/assets/${n}`; mkdirSync(out, { recursive: true });
await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(src); doc.setLogger({ ...console, info() {}, debug() {}, warn() {} });
await doc.transform(dedup(), prune({ keepAttributes: true }), weld());
// Photoscans are far denser than a 10 cm hero needs
for (const node of doc.getRoot().listNodes()) if (/^(apple|lemon|lime|onion|art_)/.test(node.getName())) node.getMesh()?.listPrimitives().forEach((p) => p.setExtras({ thin: 1 }));
// Packing recentres each mesh and scales it. Parts that move keep their own pivot on the outside, and the packed mesh hangs inside it
for (const node of doc.getRoot().listNodes()) if (node.getMesh() && !/^(static_|glass)/.test(node.getName())) { const inner = doc.createNode(node.getName() + '_mesh').setMesh(node.getMesh()); node.setMesh(null).addChild(inner); }
let i = 0;
for (const t of doc.getRoot().listTextures()) {
  const slots = listTextureSlots(t), users = t.listParents().map((m) => m.getName?.() || '').join(' ');
  const size = /\b(oak|marble)\b/.test(users) && !slots.some((x) => /Roughness/.test(x)) ? 2048 : /\b(floor|wall|concrete|wooden_|potted|oak)/.test(users) ? 1024 : 512;
  const img = sharp(Buffer.from(t.getImage())).resize(size, size, { fit: 'fill' });
  const normal = slots.some((s) => /normal/i.test(s));
  t.setImage(new Uint8Array(await img.webp({ quality: normal ? 88 : 82, effort: 5 }).toBuffer())).setMimeType('image/webp'); i++;
}
doc.createExtension((await import('@gltf-transform/extensions')).EXTTextureWebP).setRequired(true);
await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await io.write(`${out}/scene.glb`, doc);
const S = '.cache/build/' + n;
for (const g of process.argv.slice(3)) await sharp(`${S}_lm_${g}.png`).webp({ quality: 92, effort: 5 }).toFile(`${out}/lm_${g}.webp`).catch((e) => console.log('no lightmap', g, e.message));
console.log(i, 'textures', (statSync(`${out}/scene.glb`).size / 1e6).toFixed(2), 'MB');
// The outdoor view and the reflection probe, plus a size list for the loading bar
import { copyFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
copyFileSync(`${S}_probe.hdr`, `${out}/probe.hdr`);
const view = existsSync(`.cache/build/${n}_sky.png`) ? `.cache/build/${n}_sky.png` : '.cache/build/garden.png'; // the view outside
if (existsSync(view)) await sharp(view).webp({ quality: 80 }).toFile(`${out}/garden.webp`);
writeFileSync(`src/levels/house/${n}.manifest.json`, JSON.stringify(Object.fromEntries(readdirSync(out).map((f) => [f, statSync(`${out}/${f}`).size]))));
