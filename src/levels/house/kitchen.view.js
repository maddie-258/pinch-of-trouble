// The kitchen's living parts: water, ice, glowing hob, scale screen, touch pads, steam.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { BUTTONS, HOOD_PADS, TARGET, C } from './kitchen.js';

export function kitchenView(view, sim) {
  const { scene, env, nodes } = view, up = [], phys = (o) => new THREE.MeshPhysicalMaterial({ envMap: env, ...o });
  const S = sim.S, add = (m) => { scene.add(m); return m; };

  // Touch pads: brass ring, ceramic button, ring of light
  const ringG = new THREE.TorusGeometry(.62, .055, 14, 56).rotateX(Math.PI / 2), topG = new THREE.CylinderGeometry(.55, .57, .13, 48), ledG = new THREE.TorusGeometry(.44, .028, 8, 48).rotateX(Math.PI / 2);
  const brass = phys({ color: '#c99a55', metalness: 1, roughness: .22 }), cer = phys({ color: '#f4f0e8', roughness: .2, clearcoat: 1 });
  const pad = (pos, key) => {
    const g = new THREE.Group(); g.position.set(...pos); const r = new THREE.Mesh(ringG, brass); r.position.y = .03; const t = new THREE.Group(), c = new THREE.Mesh(topG, cer), lm = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffb45e', emissiveIntensity: 4 }), l = new THREE.Mesh(ledG, lm); l.position.y = .066; t.add(c, l); g.add(r, t); [r, c].forEach((m) => { m.castShadow = m.receiveShadow = true; }); add(g);
    const cold = new THREE.Color('#ffb45e'), hot = new THREE.Color('#8dffcf'); let y = .085;
    up.push((dt, time) => { const on = S[key]; y += ((on ? .012 : .085) - y) * Math.min(1, dt * 18); t.position.y = y; lm.emissive.copy(on ? hot : cold); lm.emissiveIntensity = on ? 7 : 2.4 + Math.sin(time * 3) * 1.4; });
    return g;
  };
  for (const k in BUTTONS) pad(BUTTONS[k].pos, 'b_' + k);
  const hp = HOOD_PADS.map((o, i) => [pad([0, 0, 0], 'pad' + i), o]);
  up.push(() => { const h = sim.movers.hood.pos; hp.forEach(([g, o]) => { g.position.set(h[0] + o[0], h[1] + o[1], h[2] + o[2]); g.visible = !S.hoodDone; }); });

  // Water, with ripples made from two drifting normal maps
  const nt = rippleTexture(), wm = phys({ color: '#7fb6bd', transparent: true, opacity: .62, roughness: .04, metalness: 0, normalMap: nt, normalScale: new THREE.Vector2(.35, .35), envMapIntensity: 1.6, ior: 1.33 });
  const water = add(new THREE.Mesh(new THREE.PlaneGeometry(8, 4.7, 1, 1).rotateX(-Math.PI / 2), wm)); water.position.set(-.5, 6.5, -16.25); water.receiveShadow = true;
  const jetM = phys({ color: '#dff4f6', transparent: true, opacity: .5, roughness: .05, normalMap: nt.clone(), normalScale: new THREE.Vector2(.8, .8) }), jet = add(new THREE.Mesh(new THREE.CylinderGeometry(.13, .17, 1, 20, 1, true), jetM));
  up.push((dt, time) => {
    const y = 6.42 + S.water * 2.33; water.visible = S.water > .01; water.position.y = y; nt.offset.set(time * .05, time * .07); jetM.normalMap.offset.y = time * 2.4;
    const on = S.b_tap && !S.b_dry; jet.visible = !!on; const h = 11.35 - y; jet.scale.y = h; jet.position.set(-.5, y + h / 2, -17.35);
    if (on && Math.random() < dt * 26) view.grains.puff([-.5 + (Math.random() - .5) * .6, y + .1, -17.35], [(Math.random() - .5) * 2, 1.5, Math.random() * 1.5], .6, .5, '#e9fbff', .3);
  });
  wm.lightMapIntensity = 0;
  // A steel dish caddy in the near corner of the sink: the step out (its solid shape is in tools/kitchen.py)
  const steel = phys({ color: '#c9ccd0', metalness: 1, roughness: .24 }), slot = phys({ color: '#26292c', roughness: .7 }), cad = add(new THREE.Group()); cad.position.set(-3.925, 6.4, -14.45);
  const part = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; cad.add(m); return m; };
  part(new RoundedBoxGeometry(1.15, 1.3, 1.1, 4, .09), steel, 0, .65, 0); part(new RoundedBoxGeometry(1.0, .03, .95, 2, .014), phys({ color: '#3b5a50', roughness: .85 }), 0, 1.3, 0);
  for (let i = -1; i <= 1; i++) { part(new RoundedBoxGeometry(.012, .8, .16, 2, .005), slot, .574, .66, i * .3); part(new RoundedBoxGeometry(.16, .8, .012, 2, .005), slot, i * .3, .66, -.549); }

  // Things that close the thin strips along the worktop edge (solid shapes in tools/kitchen.py)
  const put = (geo, mat, x, y, z) => { const m = add(new THREE.Mesh(geo, mat)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
  let oakMap = null; scene.parent?.traverse((o) => { if (o.isMesh && o.material?.name === 'oak') oakMap ??= o.material.map; }); const om = oakMap?.clone(); if (om) { om.wrapS = om.wrapT = THREE.RepeatWrapping; om.repeat.set(.3, .26); }
  put(new RoundedBoxGeometry(3.9, 3.6, .36, 5, .07), phys({ map: om, color: om ? '#e2c4a0' : '#c08a52', roughness: .55 }), -8.1, C + 1.8, -13.54);
  const paperM = phys({ color: '#f5f2ea', roughness: .95 }), profile = [[.16, 0], [.6, 0], [.62, .05], [.62, 2.65], [.6, 2.7], [.16, 2.7]].map((q) => new THREE.Vector2(...q));
  put(new THREE.CylinderGeometry(.6, .62, .12, 48), steel, -.5, C + .06, -13.72); put(new THREE.LatheGeometry(profile, 56), paperM, -.5, C + .14, -13.72); put(new THREE.CylinderGeometry(.07, .07, 3.2, 20), steel, -.5, C + 1.6, -13.72); put(new THREE.SphereGeometry(.14, 24, 16), steel, -.5, C + 3.22, -13.72);
  const glaze = phys({ color: '#8fa08a', roughness: .25, clearcoat: .6 }), wood = phys({ color: '#b98a58', roughness: .7 }); put(new THREE.LatheGeometry([[0, 0], [.5, 0], [.58, .1], [.6, 1.9], [.55, 2], [.5, 1.9], [.46, .3], [0, .3]].map((q) => new THREE.Vector2(...q)), 56), glaze, 2.3, C, -19.3);
  for (const [a, h, l] of [[0, 3.3, .16], [2.1, 3.0, .2], [4.2, 3.5, .14]]) { const g = new THREE.Group(); g.position.set(2.3 + Math.sin(a) * .16, C + .3, -19.3 + Math.cos(a) * .16); g.rotation.set(Math.cos(a) * l * .7, 0, -Math.sin(a) * l * .7); const s = new THREE.Mesh(new THREE.CylinderGeometry(.055, .07, h - .5, 14), wood), e = new THREE.Mesh(new THREE.SphereGeometry(.2, 24, 16), wood); s.position.y = (h - .5) / 2; e.position.y = h - .45; e.scale.set(1, 1.35, .4); s.castShadow = e.castShadow = true; g.add(s, e); add(g); }

  // Ice: a lumpy frosted block that shrinks as it melts
  const ig = new THREE.BoxGeometry(2, 5.35, 3.65, 18, 40, 28), ip = ig.attributes.position;
  for (let i = 0; i < ip.count; i++) { const x = ip.getX(i), y = ip.getY(i), z = ip.getZ(i), n = Math.sin(x * 2.1 + y * 1.7) * Math.cos(z * 1.9 - y * 1.2) * .09 + Math.sin(y * 5.3 + z * 4.1) * .03, r = .16; const ex = Math.max(0, Math.abs(x) - (1 - r)) + Math.max(0, Math.abs(z) - (1.82 - r)) + Math.max(0, Math.abs(y) - (2.67 - r)); ip.setXYZ(i, x * (1 - n * .8 - ex * .16), y * (1 - ex * .02) + n * .3, z * (1 - n * .4 - ex * .06)); }
  ig.computeVertexNormals();
  const im = phys({ color: '#d5edf7', transparent: true, opacity: .86, roughness: .16, clearcoat: 1, clearcoatRoughness: .08, normalMap: nt.clone(), normalScale: new THREE.Vector2(.5, .5), envMapIntensity: 1.5, emissive: '#9ed3ea', emissiveIntensity: .07 });
  im.normalMap.repeat.set(2, 2); const ice = add(new THREE.Mesh(ig, im)); ice.castShadow = ice.receiveShadow = true; let vis = 1;
  up.push((dt) => { vis += (S.ice - vis) * Math.min(1, dt * 6); ice.visible = !S.iceGone; const k = .25 + .75 * vis; ice.scale.set(.72 + .28 * vis, k, .8 + .2 * vis); ice.position.set(8.1, 9 + 2.68 * k, -15.2); if (!S.iceGone && Math.random() < dt * (S.chill > 0 ? 5 : 0)) view.grains.puff([6.3, 11 + Math.random(), -18.4 + Math.random() * .6], [-1.4, -.6, .4], 1.4, 1.2, '#eaf7ff', .14); });

  // Hob: four glowing rings and a faint red field showing exactly where it burns
  const glow = canvas(512, 512, (g) => {
    g.fillStyle = 'rgba(255,40,10,.10)'; g.fillRect(6, 6, 500, 500); g.strokeStyle = 'rgba(255,70,24,.55)'; g.lineWidth = 5; g.strokeRect(14, 14, 484, 484);
    for (const y of [136, 376]) for (let r = 18; r < 108; r += 11) { g.beginPath(); g.ellipse(256, y, r * 1.55, r, 0, 0, 7); g.strokeStyle = `rgba(255,${90 + (108 - r)},30,.9)`; g.lineWidth = 6; g.stroke(); }
  });
  for (const [x, key] of [[13, 'heatL'], [18, 'heatR']]) {
    const m = new THREE.MeshBasicMaterial({ map: glow, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: true }), p = add(new THREE.Mesh(new THREE.PlaneGeometry(3.9, 6.1).rotateX(-Math.PI / 2), m)); p.position.set(x, 9.045, -16.7);
    up.push((dt, time) => { const h = S[key]; p.visible = h > .01; m.color.setScalar(h * (3.2 + Math.sin(time * 7) * .35)); if (h > .5 && Math.random() < dt * 3) view.grains.puff([x + (Math.random() - .5) * 3, 9.2, -16.7 + (Math.random() - .5) * 5], [0, 1.4, 0], 1.2, 1.1, '#ffe6d8', .07); });
  }

  // Digital screen standing at the back of the kitchen scale
  const c = document.createElement('canvas'); c.width = 640; c.height = 220; const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const frame = add(new THREE.Mesh(new THREE.BoxGeometry(3.7, 1.36, .14), phys({ color: '#141518', roughness: .25, clearcoat: 1 }))); frame.position.set(-4, 10.15, -.22); frame.rotation.x = -.16; frame.castShadow = true;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 1.2), new THREE.MeshBasicMaterial({ map: tex })); scr.material.color.setScalar(1.5); scr.position.z = .075; frame.add(scr); let last = '';
  up.push((dt, time) => {
    const grams = Math.round(S.grams), feet = S.feet && Math.sin(time * 6) > -.5, txt = S.open ? 'PERFECT' : S.feet ? 'FEET OFF' : grams + ' g', sub = S.open ? 'Drawers opening' : S.match > 0 ? 'Hold it there' : `Recipe needs ${TARGET} g`, key = txt + sub + feet + Math.round(S.match * 20);
    if (key === last) return; last = key; g.fillStyle = '#0a1210'; g.fillRect(0, 0, 640, 220); g.fillStyle = S.open || S.match > 0 ? '#8dffcf' : S.feet ? (feet ? '#ffb45e' : '#5a4426') : '#eafff6'; g.font = '700 118px "Figtree Variable", sans-serif'; g.textAlign = 'center'; g.fillText(txt, 320, 118); g.font = '500 38px "Figtree Variable", sans-serif'; g.globalAlpha = .75; g.fillText(sub, 320, 172); g.globalAlpha = 1; g.fillRect(20, 202, 600 * (S.open ? 1 : S.match), 8); tex.needsUpdate = true;
  });
  // Salt heaped on the scale
  const heap = add(new THREE.Mesh(new THREE.ConeGeometry(1, .5, 40, 6), phys({ color: '#f6f3ec', roughness: .9 }))); heap.receiveShadow = heap.castShadow = true;
  up.push(() => { const k = Math.sqrt(S.salt / 90); heap.visible = S.salt > 1; heap.scale.set(k * 1.3, k, k * 1.3); heap.position.set(-3.2, 9.56 + k * .24, 1.9); });

  // Arrow sockets glow while moving; vacuum light bar
  const eye = new THREE.Mesh(new THREE.BoxGeometry(.9, .06, .02), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#8dffcf', emissiveIntensity: 6 })); eye.position.set(0, .12, 1.78); nodes.vacuum?.add(eye);
  return (dt, time) => { for (const f of up) f(dt, time); };
}
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
function rippleTexture(n = 256) {
  const h = new Float32Array(n * n), w = Array.from({ length: 26 }, () => { const a = Math.random() * 6.28, f = 1 + Math.floor(Math.random() * 9); return [Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f), Math.random() * 6.28, 1 / (1 + f)]; });
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (const [a, b, p, s] of w) h[y * n + x] += Math.sin((a * x + b * y) / n * 6.2832 + p) * s;
  const d = new Uint8Array(n * n * 4), at = (x, y) => h[((y + n) % n) * n + (x + n) % n];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, dx = (at(x - 1, y) - at(x + 1, y)) * 2.4, dy = (at(x, y - 1) - at(x, y + 1)) * 2.4, l = Math.hypot(dx, dy, 1); d[i] = (dx / l * .5 + .5) * 255; d[i + 1] = (dy / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
