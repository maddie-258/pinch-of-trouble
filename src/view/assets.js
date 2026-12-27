import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';

export const LM_SCALE = 4 * Math.PI; // see tools/lightmap.py
const url = (p) => new URL(p, document.baseURI).href;

/** Fetch with real byte progress. */
async function bytes(path, size, onBytes) {
  const r = await fetch(url(path)); if (!r.ok) throw new Error(`${path}: ${r.status}`);
  const rd = r.body.getReader(), out = []; for (;;) { const { done, value } = await rd.read(); if (done) break; out.push(value); onBytes(value.length); }
  return new Blob(out);
}

/** Fetch a room's files. Costs no drawing time, so it can happen while you play. */
export async function download(name, manifest, onProgress = () => {}) {
  let got = 0; const total = Object.values(manifest).reduce((a, b) => a + b, 0);
  const add = (n) => onProgress(Math.min(1, (got += n) / total), got, total);
  return Object.fromEntries(await Promise.all(Object.keys(manifest).map(async (f) => [f, await bytes(`assets/${name}/${f}`, manifest[f], add)])));
}
/** Turn the files into a room that can be drawn. */
export async function build(blobs, renderer) {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(await blobs['scene.glb'].arrayBuffer(), '');
  const lms = {};
  for (const f in blobs) if (f.startsWith('lm_')) {
    const t = new THREE.Texture(await createImageBitmap(blobs[f], { imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
    t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.channel = 1; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; lms[f.slice(3).split('.')[0]] = t;
  }
  const hdr = new HDRLoader().parse(await blobs['probe.hdr'].arrayBuffer());
  const eq = new THREE.DataTexture(hdr.data, hdr.width, hdr.height, THREE.RGBAFormat, hdr.type); eq.mapping = THREE.EquirectangularReflectionMapping; eq.minFilter = eq.magFilter = THREE.LinearFilter; eq.flipY = true; eq.needsUpdate = true;
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromEquirectangular(eq).texture; pm.dispose(); eq.dispose();
  const sky = new THREE.Texture(await createImageBitmap(blobs['garden.webp'], { imageOrientation: 'flipY' })); sky.mapping = THREE.EquirectangularReflectionMapping; sky.colorSpace = THREE.SRGBColorSpace; sky.flipY = false; sky.needsUpdate = true;
  return { gltf, lms, env, sky };
}

/** Baked surfaces: diffuse light comes from the light map, the environment only adds reflections (dimmed where the bake is dark). */
export function bakeMaterial(m, lightMap, aniso) {
  m = m.clone(); m.lightMap = lightMap; m.lightMapIntensity = LM_SCALE;
  for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) m[k].anisotropy = aniso;
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps
      .replace('iblIrradiance += getIBLIrradiance( geometryNormal );', '')
      .replace('radiance += iblRadiance;', 'radiance += iblRadiance * mix( clamp( dot( lightMapIrradiance, vec3( .55 ) ), .06, 1. ), .8, metalnessFactor ); // metals have no diffuse bake to go by'));
  };
  m.customProgramCacheKey = () => 'baked'; return m;
}
