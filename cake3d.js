/* The 3D table: a chocolate drip cake, one candle, a knife. The page only calls window.cake3d.set(). */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const R = 1.45, H = 1.15, SLICE = 0.62, TAU = Math.PI * 2;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const canvas = document.getElementById("scene");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color("#0f0b0a");
scene.fog = new THREE.Fog("#0f0b0a", 11, 26);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = .32;
const camera = new THREE.PerspectiveCamera(23, 1, 0.1, 80);

const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), .26, .35, 1.35));
composer.addPass(new OutputPass());
const film = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, time: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float time; varying vec2 vUv;
    void main(){
      vec2 d = vUv - .5; float edge = smoothstep(.18, .62, dot(d, d) * 1.6);
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      vec3 soft = (texture2D(tDiffuse, vUv + d * .012).rgb + texture2D(tDiffuse, vUv - d * .012).rgb
        + texture2D(tDiffuse, vUv + vec2(d.y, -d.x) * .012).rgb + texture2D(tDiffuse, vUv - vec2(d.y, -d.x) * .012).rgb) * .25;
      c = mix(c, soft, edge) * (1. - .5 * edge);                       // lens falloff: soft and darker at the edges
      c += (fract(sin(dot(vUv * 913. + fract(time), vec2(12.9898, 78.233))) * 43758.5453) - .5) * .035;
      gl_FragColor = vec4(c, 1.); }`
});
composer.addPass(film);

/* a real studio for reflections (Poly Haven, CC0); the built-in room stays if it can't load */
new RGBELoader().load("https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/brown_photostudio_02_1k.hdr", (hdr) => {
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = new THREE.PMREMGenerator(renderer).fromEquirectangular(hdr).texture;
  scene.environmentIntensity = .42;
});

/* ---------- painted textures ---------- */
function paint(w, h, draw, color = true) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function speckle(g, w, h, count, colors, min, max) {
  for (let i = 0; i < count; i++) {
    g.fillStyle = colors[(rnd() * colors.length) | 0];
    g.beginPath(); g.ellipse(rnd() * w, rnd() * h, min + rnd() * (max - min), min + rnd() * (max - min) * 0.7, rnd() * 3, 0, TAU); g.fill();
  }
}
const crumb = paint(1024, 512, (g, w, h) => {
  g.fillStyle = "#4b2517"; g.fillRect(0, 0, w, h);
  speckle(g, w, h, 6000, ["#3a1b10", "#5e3020", "#2c120a", "#6b3b27"], 1, 6);
  const band = (y, t, color) => {
    g.fillStyle = color; g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= w; x += 32) g.lineTo(x, y + rnd() * 10 - 5);
    for (let x = w; x >= 0; x -= 32) g.lineTo(x, y + t + rnd() * 10 - 5);
    g.fill();
  };
  band(h * 0.30, 46, "#e6cfae"); band(h * 0.62, 46, "#e6cfae");
  band(h * 0.335, 14, "#8e1c2c"); band(h * 0.655, 14, "#8e1c2c");
  g.fillStyle = "#1d0c07"; g.fillRect(0, 0, w, h * 0.075);
  g.fillStyle = "#57301f"; g.fillRect(w * 0.965, 0, w * 0.035, h);
});
const butterBump = paint(1024, 256, (g, w, h) => {
  g.fillStyle = "#808080"; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(${rnd() > .5 ? "255,255,255" : "0,0,0"},${rnd() * .22})`; g.fillRect(0, y, w, 2 + rnd() * 5); }
  speckle(g, w, h, 1500, ["rgba(0,0,0,.25)", "rgba(255,255,255,.2)"], 1, 3);
}, false);
const wood = paint(1024, 1024, (g, w, h) => {
  g.fillStyle = "#1c100a"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 700; i++) {
    const y = rnd() * h;
    g.strokeStyle = `rgba(${rnd() > .5 ? "92,58,36" : "10,5,3"},${.08 + rnd() * .25})`; g.lineWidth = 1 + rnd() * 5;
    g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + rnd() * 26 - 13, w * .7, y + rnd() * 26 - 13, w, y + rnd() * 16 - 8); g.stroke();
  }
});
const glowTex = (stops) => paint(128, 128, (g) => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([s, c]) => r.addColorStop(s, c));
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
});
const flameTex = paint(128, 256, (g) => {
  const blob = (y, rx, ry, color) => { g.save(); g.translate(64, y); g.scale(rx / 50, ry / 50);
    const r = g.createRadialGradient(0, 0, 0, 0, 0, 50); r.addColorStop(0, color); r.addColorStop(1, "rgba(255,120,0,0)");
    g.fillStyle = r; g.fillRect(-50, -50, 100, 100); g.restore(); };
  blob(150, 46, 100, "rgba(255,150,30,1)");
  blob(168, 28, 70, "rgba(255,225,140,1)");
  blob(182, 16, 36, "rgba(255,255,240,1)");
  blob(225, 18, 22, "rgba(70,110,255,.7)");
});

const swirl = paint(1024, 512, (g, w, h) => {
  g.fillStyle = "#fff"; g.fillRect(0, 0, w, h);
  g.lineCap = "round";
  for (let i = 0; i < 420; i++) {
    const x = rnd() * w, y = rnd() * h, len = 40 + rnd() * 170;
    g.strokeStyle = rnd() > .5 ? `rgba(95,45,20,${.05 + rnd() * .13})` : `rgba(255,240,225,${.08 + rnd() * .22})`; g.lineWidth = 4 + rnd() * 20;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + len / 2, y + rnd() * 30 - 15, x + len, y + rnd() * 18 - 9); g.stroke();
  }
  speckle(g, w, h, 260, ["rgba(60,25,10,.35)"], 1, 3);
});

/* ---------- materials ---------- */
const M = (o) => new THREE.MeshPhysicalMaterial(o);
const butter = M({ map: swirl, color: "#74422c", roughness: 0.62, bumpMap: butterBump, bumpScale: 2.2, sheen: 0.4, sheenColor: "#c08a68", side: THREE.DoubleSide });
const ganache = M({ color: "#2a1007", roughness: 0.17, clearcoat: 1, clearcoatRoughness: 0.16, side: THREE.DoubleSide });
const inside = M({ map: crumb, bumpMap: crumb, bumpScale: 1.5, roughness: 0.85, side: THREE.DoubleSide });
const porcelain = M({ color: "#2b2523", roughness: 0.34, clearcoat: 0.6 });
const berryRed = M({ color: "#9d0f2c", roughness: 0.28, clearcoat: 0.6, sheen: 0.6, sheenColor: "#ff6a7d" });
const blue = M({ color: "#222747", roughness: 0.55, sheen: 1, sheenColor: "#8a96c8" });
const gold = M({ color: "#e2b15a", metalness: 1, roughness: 0.28 });
const steel = M({ color: "#dfe3e8", metalness: 1, roughness: 0.16 });
const handleWood = M({ color: "#3a2116", roughness: 0.35, clearcoat: 0.7 });
const leaf = M({ color: "#2f5a26", roughness: 0.6, side: THREE.DoubleSide });
const strawTex = paint(256, 256, (g, w, h) => {
  g.fillStyle = "#b5121f"; g.fillRect(0, 0, w, h);
  for (let y = 14; y < h; y += 26) for (let x = (y % 52 ? 0 : 13); x < w; x += 26) {
    g.fillStyle = "#7d0a14"; g.beginPath(); g.ellipse(x, y, 6, 8, 0, 0, TAU); g.fill();
    g.fillStyle = "#e8b75c"; g.beginPath(); g.ellipse(x, y + 1, 2.4, 3.6, 0, 0, TAU); g.fill();
  }
});
const strawMat = M({ vertexColors: true, map: strawTex, bumpMap: strawTex, bumpScale: 3, roughness: 0.25, clearcoat: 0.7 });

const shadowed = (m) => { m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return m; };

const ripple = paint(512, 512, (g, w, h) => {
  g.fillStyle = "#808080"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 240; i++) {
    const x = rnd() * w, y = rnd() * h, r = 14 + rnd() * 46, q = g.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, rnd() > .5 ? "rgba(255,255,255,.16)" : "rgba(0,0,0,.16)"); q.addColorStop(1, "rgba(128,128,128,0)");
    g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
}, false);
ripple.wrapS = ripple.wrapT = THREE.RepeatWrapping;
Object.assign(ganache, { bumpMap: ripple, bumpScale: 1.6, roughness: .22, clearcoat: .7 });

/* ---------- cake pieces ---------- */
function surface(phi0, phi1, profile, segs, mat) {
  const pos = [], uv = [], idx = [], n = profile(phi0).length;
  for (let i = 0; i <= segs; i++) {
    const phi = phi0 + (phi1 - phi0) * i / segs;
    profile(phi).forEach(([r, y], j) => { pos.push(r * Math.sin(phi), y, r * Math.cos(phi)); uv.push(phi / TAU * 2, y / H); });
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < n - 1; j++) {
    const a = i * n + j, b = a + n;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}
const drips = Array.from({ length: 34 }, (_, i) => ({ a: (i + rnd() * .7) / 34 * TAU, len: .1 + rnd() * rnd() * .62, w: .04 + rnd() * .035 }));
function dripDepth(phi) {
  let d = 0.13 + Math.sin(phi * 9) * 0.015;
  for (const q of drips) {
    const x = Math.atan2(Math.sin(phi - q.a), Math.cos(phi - q.a)) / q.w;
    if (Math.abs(x) < 1) d = Math.max(d, 0.13 + q.len * Math.pow(1 - x * x, 0.35));
  }
  return d;
}
function cutFace(phi) {
  const g = new THREE.PlaneGeometry(R, H + 0.02);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const r = p.getX(i) + R / 2, y = p.getY(i) + (H + 0.02) / 2;
    p.setXYZ(i, r * Math.sin(phi), y, r * Math.cos(phi));
  }
  g.computeVertexNormals();
  return new THREE.Mesh(g, inside);
}
function sector(phi0, phi1) {
  const segs = Math.ceil((phi1 - phi0) / TAU * 420), grp = new THREE.Group();
  grp.add(surface(phi0, phi1, () => [[R, 0], [R + .012, .04], [R, H * .5], [R, H - .06], [R - .03, H - .01], [R - .09, H], [0, H]], segs, butter));
  grp.add(surface(phi0, phi1, (phi) => {
    const d = dripDepth(phi);
    return [[R, H - d - .012], [R + .03, H - d + .012], [R + .038, H - d + .06], [R + .022, H - .09], [R + .012, H - .02], [R - .05, H + .032], [R - .2, H + .04], [0, H + .042]];
  }, segs, ganache));
  const top = grp.children[1].geometry, at3 = top.attributes.position, flat = top.attributes.uv;
  for (let i = 0; i < at3.count; i++) flat.setXY(i, (at3.getX(i) + at3.getY(i) * .7) * .5, (at3.getZ(i) + at3.getY(i) * .7) * .5);
  grp.add(cutFace(phi0), cutFace(phi1));
  return shadowed(grp);
}

function raspberry(s) {
  const g = new THREE.Group(), bead = new THREE.SphereGeometry(.034 * s, 10, 8);
  for (let ring = 0; ring < 5; ring++) {
    const y = ring * .042 * s, rr = [.07, .095, .09, .07, .035][ring] * s, n = Math.max(4, Math.round(rr / (.022 * s)));
    for (let i = 0; i < n; i++) { const a = i / n * TAU + ring; const m = new THREE.Mesh(bead, berryRed); m.position.set(Math.cos(a) * rr, y + .03 * s, Math.sin(a) * rr); g.add(m); }
  }
  return g;
}
function strawberry(s) {
  const pts = [[0, 0], [.07, .03], [.14, .11], [.18, .21], [.165, .29], [.11, .335], [0, .33]].map(([x, y]) => new THREE.Vector2(x * s, y * s));
  const g = new THREE.Group(), geo = new THREE.LatheGeometry(pts, 40), p = geo.attributes.position, col = [], lean = rnd() * TAU;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), h = y / (.335 * s);
    const lump = 1 + .07 * Math.sin(a * 3 + lean) + .04 * Math.sin(a * 5 + h * 7);
    p.setXYZ(i, x * lump * 1.04, y, z * lump * .94);
    const c = new THREE.Color().setRGB(1, 1, 1).lerp(new THREE.Color("#ffd9b0"), Math.max(0, h - .72) * 2.4).multiplyScalar(.72 + .28 * Math.min(1, h * 1.8));
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, strawMat));
  for (let i = 0; i < 6; i++) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(.07 * s, 10, 6), leaf); const a = i / 6 * TAU;
    l.scale.set(1.3, .14, .42); l.position.set(Math.cos(a) * .07 * s, .335 * s, Math.sin(a) * .07 * s); l.rotation.set(0, -a, .25); g.add(l);
  }
  return g;
}
const at = (obj, phi, r, y = H + .04) => { obj.position.set(r * Math.sin(phi), y, r * Math.cos(phi)); return obj; };

const cake = new THREE.Group(); scene.add(cake);
const rest = sector(SLICE / 2, TAU - SLICE / 2), slice = sector(-SLICE / 2, SLICE / 2);
cake.add(rest, slice);

/* berries sit in a crescent at the back and sides */
for (let i = 0; i < 17; i++) {
  const phi = 1.15 + i / 16 * 3.7 + (rnd() - .5) * .12, r = R - .3 + (rnd() - .5) * .22, kind = i % 4;
  if (kind === 1) { const s = strawberry(.95 + rnd() * .3); s.rotation.set((rnd() - .5) * .5, rnd() * TAU, (rnd() - .5) * .5); rest.add(shadowed(at(s, phi, r))); }
  else rest.add(shadowed(at(raspberry(.95 + rnd() * .35), phi, r)));
  for (let k = 0; k < 2; k++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(.055 + rnd() * .025, 20, 16), blue);
    rest.add(shadowed(at(b, phi + (rnd() - .5) * .3, r + (rnd() - .5) * .34, H + .09)));
  }
}
slice.add(shadowed(at(raspberry(1.1), -.14, R - .24)), shadowed(at(raspberry(.85), .15, R - .34)));
for (let i = 0; i < 60; i++) {
  const phi = 1 + rnd() * 4.2, flake = new THREE.Mesh(new THREE.CircleGeometry(.008 + rnd() * .018, 5), gold);
  flake.rotation.set(-Math.PI / 2 + (rnd() - .5) * .5, 0, rnd() * 3); rest.add(at(flake, phi, .3 + rnd() * (R - .45), H + .05));
}

const shardMat = M({ color: "#3f1c0d", roughness: .34, clearcoat: .5 });
const cherryRed = M({ color: "#5c0314", roughness: .12, clearcoat: 1, clearcoatRoughness: .05 });
const stemMat = M({ color: "#6b5a24", roughness: .6 });
function cherry(s) {
  const g = new THREE.Group(), geo = new THREE.SphereGeometry(.15 * s, 40, 28), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), top = Math.max(0, y / (.15 * s));
    p.setY(i, y * .92 - Math.pow(top, 12) * .045 * s + .14 * s); p.setX(i, x * 1.04); p.setZ(i, z);
  }
  geo.computeVertexNormals();
  const bend = new THREE.CatmullRomCurve3([[0, .23, 0], [.03, .36, 0], [.11, .48, .02]].map((v) => new THREE.Vector3(...v).multiplyScalar(s)));
  g.add(new THREE.Mesh(geo, cherryRed), new THREE.Mesh(new THREE.TubeGeometry(bend, 16, .009 * s, 8), stemMat));
  return g;
}
[1.75, 2.75, 3.6, 4.45].forEach((phi, i) => {
  const c = cherry(1 + rnd() * .15); c.rotation.set((rnd() - .5) * .4, rnd() * TAU, (rnd() - .5) * .4);
  rest.add(shadowed(at(c, phi, R - .52 - (i % 2) * .08)));
});
/* chocolate curls, the kind shaved off a warm slab */
[[2.5, 1.15], [2.85, .9], [3.2, 1.25], [3.55, .85], [1.45, .8]].forEach(([phi, k]) => {
  const curl = new THREE.Mesh(new THREE.CylinderGeometry(.075 * k, .09 * k, .46 * k, 28, 1, true, rnd() * TAU, TAU * (.68 + rnd() * .2)), shardMat);
  curl.rotation.set(Math.PI / 2 - .5 * rnd(), 0, rnd() * TAU); rest.add(shadowed(at(curl, phi, R - .6 - rnd() * .12, H + .1)));
});
/* mint sprigs */
const mint = M({ color: "#3c7a34", roughness: .55, sheen: .6, sheenColor: "#a8e08a", side: THREE.DoubleSide });
const leafShape = new THREE.Shape(); leafShape.moveTo(0, 0); leafShape.quadraticCurveTo(.13, .08, 0, .28); leafShape.quadraticCurveTo(-.13, .08, 0, 0);
[1.95, 3.95].forEach((phi) => {
  const sprig = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const geo = new THREE.ShapeGeometry(leafShape, 16), p = geo.attributes.position;
    for (let j = 0; j < p.count; j++) p.setZ(j, Math.abs(p.getX(j)) * .5 + p.getY(j) * p.getY(j) * .7);
    geo.computeVertexNormals();
    const l = new THREE.Mesh(geo, mint); l.rotation.set(-Math.PI / 2 + .35, 0, i * 1.7 + rnd()); l.position.y = .1 + i * .012; l.scale.setScalar(.75 + rnd() * .35); sprig.add(l);
  }
  rest.add(shadowed(at(sprig, phi, R - .4)));
});
/* a dusting of icing sugar over the fruit */
const sugar = M({ color: "#fff6ee", roughness: .95, emissive: "#3a322c" }), grain = new THREE.CircleGeometry(.007, 5);
const dust = new THREE.InstancedMesh(grain, sugar, 700), fleck = new THREE.Object3D();
for (let i = 0; i < 700; i++) {
  const phi = 1.2 + rnd() * 3.8, r = R - .28 + (rnd() + rnd() - 1) * .34;
  fleck.position.set(r * Math.sin(phi), H + .049, r * Math.cos(phi)); fleck.rotation.set(-Math.PI / 2, 0, rnd() * 3); fleck.scale.setScalar(.4 + rnd()); fleck.updateMatrix(); dust.setMatrixAt(i, fleck.matrix);
}
cake.add(dust);

/* one tall candle, on the slice */
const candle = new THREE.Group();
const stick = new THREE.Mesh(new THREE.CylinderGeometry(.036, .042, .78, 24), M({ color: "#efe3cc", roughness: .4, sheen: .5, emissive: "#3a2408" }));
stick.position.y = .39;
const holder = new THREE.Mesh(new THREE.CylinderGeometry(.065, .08, .06, 24), gold); holder.position.y = .03;
const wick = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .07, 6), M({ color: "#140c08" })); wick.position.y = .815;
candle.add(stick, holder, wick);
for (let i = 0; i < 4; i++) {
  const len = .05 + rnd() * .12, a = rnd() * TAU, run = new THREE.Mesh(new THREE.CapsuleGeometry(.008, len, 4, 8), stick.material);
  run.position.set(Math.cos(a) * .036, .775 - len / 2, Math.sin(a) * .036); candle.add(run);
}
shadowed(candle); at(candle, 0, R - .78); slice.add(candle);
const sprite = (map, blending = THREE.AdditiveBlending) => new THREE.Sprite(new THREE.SpriteMaterial({ map, blending, depthWrite: false, transparent: true }));
/* a flame that leans when blown: a stretched drop bent by a "wind" uniform */
const flameGeo = new THREE.SphereGeometry(.5, 32, 32); flameGeo.translate(0, .5, 0); flameGeo.scale(.11, .3, .11);
const fu = { time: { value: 0 }, wind: { value: 0 }, life: { value: 0 } };
const flame = new THREE.Mesh(flameGeo, new THREE.ShaderMaterial({
  uniforms: fu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `uniform float time, wind, life; varying float h;
    void main(){ vec3 q = position; h = q.y / .3;
      q.xz *= (1. - .55 * h * h) * (.4 + .6 * life);
      q.y *= life * (1. - wind * .35 + .07 * sin(time * 11.) * h);
      q.x += (wind * .2 + wind * .045 * sin(time * 37. - h * 9.) + .012 * sin(time * 9. - h * 6.)) * h * h;
      q.z += .008 * cos(time * 7. - h * 5.) * h * h;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.); }`,
  fragmentShader: `uniform float life; varying float h;
    void main(){ vec3 c = mix(vec3(.12, .28, 1.), vec3(1., .93, .72), smoothstep(0., .28, h));
      c = mix(c, vec3(1., .42, .06), smoothstep(.45, 1., h));
      gl_FragColor = vec4(c * 1.6, (1. - smoothstep(.65, 1., h)) * smoothstep(0., .1, h) * life); }`
}));
flame.position.y = .83; candle.add(flame);
const ember = new THREE.Mesh(new THREE.SphereGeometry(.012, 10, 8), new THREE.MeshBasicMaterial({ color: "#ff6a1f", transparent: true }));
ember.position.y = .852; ember.visible = false; candle.add(ember);
const halo = sprite(glowTex([[0, "rgba(255,170,70,.45)"], [1, "rgba(255,140,40,0)"]])); halo.position.y = .96; halo.scale.setScalar(1.15); candle.add(halo);

/* eating: the shader trims the slice from its outer end, with a scalloped tooth edge */
const BITES = 5, biteAt = { value: R + 1 };
slice.children.slice(0, 4).forEach((m) => {
  const mat = m.material.clone();
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.biteAt = biteAt;
    sh.vertexShader = "varying vec3 vSlice;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vSlice = position;");
    sh.fragmentShader = "uniform float biteAt; varying vec3 vSlice;\n" + sh.fragmentShader.replace("void main() {", "void main() {\n if (vSlice.z > biteAt - .07 * abs(sin(vSlice.x * 16.))) discard;");
  };
  mat.customProgramCacheKey = () => "bitten";
  m.material = mat;
});
const bitten = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 48, 1), inside); bitten.visible = false; slice.add(bitten);
let bites = 0;
function setBites(n) {
  bites = n;
  const z = n ? R * (1 - n / BITES) : R + 1;
  biteAt.value = n ? z : R + 1;
  bitten.visible = n > 0 && n < BITES;
  if (bitten.visible) {
    const half = z * Math.tan(SLICE / 2), p = bitten.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const col = i % 49, x = (col / 48 * 2 - 1) * half, y = i < 49 ? H + .02 : 0;
      p.setXYZ(i, x, y, z - .07 * Math.abs(Math.sin(x * 16)));
    }
    p.needsUpdate = true; bitten.geometry.computeVertexNormals(); bitten.geometry.computeBoundingSphere();
  }
  slice.children.forEach((o, i) => {
    if (o === bitten) return;
    if (i < 4) { o.visible = n < BITES; o.castShadow = !n; }
    else o.visible = !n || (o !== candle && o.position.z < z - .1);
  });
}

const fork = new THREE.Group(); fork.visible = false; scene.add(fork);
{
  const shaft = new THREE.Mesh(new THREE.CapsuleGeometry(.035, .8, 6, 16), steel); shaft.rotation.x = Math.PI / 2; shaft.position.z = .72;
  const neck = new THREE.Mesh(new THREE.BoxGeometry(.17, .022, .09), steel); neck.position.z = .26;
  fork.add(shaft, neck);
  for (let i = -1; i <= 1; i++) { const tine = new THREE.Mesh(new THREE.BoxGeometry(.03, .016, .3), steel); tine.position.set(i * .065, 0, .08); fork.add(tine); }
  const morsel = new THREE.Mesh(new THREE.BoxGeometry(.26, .2, .22, 2, 2, 2), [inside, inside, ganache, butter, inside, inside]); morsel.position.set(0, .11, 0); morsel.rotation.y = .2;
  fork.add(morsel); shadowed(fork);
}
let forkAt = -9, forkMine = true, forkPending = null;
const forkFrom = new THREE.Vector3(), forkTo = new THREE.Vector3();

/* cut marks and knife */
const cutMat = M({ color: "#0b0402", roughness: .9 });
const marks = [-SLICE / 2, SLICE / 2].map((phi) => {
  const g = new THREE.Group(); g.rotation.y = phi;
  const top = new THREE.Mesh(new THREE.BoxGeometry(.022, .012, R), cutMat); top.position.set(0, H + .045, R / 2);
  const side = new THREE.Mesh(new THREE.BoxGeometry(.022, 1, .016), cutMat); side.position.z = R + .04;
  g.add(top, side); cake.add(g); return { g, top, side };
});
const knife = new THREE.Group(), blade = new THREE.Shape();
blade.moveTo(.1, 0); blade.lineTo(1.65, 0); blade.lineTo(1.65, .24); blade.lineTo(.55, .24); blade.quadraticCurveTo(.2, .2, .1, 0);
const bladeMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(blade, { depth: .008, bevelThickness: .006, bevelSize: .006, bevelSegments: 2 }), steel);
bladeMesh.rotation.y = -Math.PI / 2;
const grip = new THREE.Mesh(new THREE.CapsuleGeometry(.082, .55, 8, 20), handleWood); grip.rotation.x = Math.PI / 2; grip.position.set(0, .13, 2.02);
const collar = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .08, 24), gold); collar.rotation.x = Math.PI / 2; collar.position.set(0, .13, 1.68);
knife.add(bladeMesh, grip, collar); shadowed(knife); knife.visible = false; cake.add(knife);

/* plate and table */
const plate = new THREE.Mesh(new THREE.LatheGeometry([[0, -.09], [2.1, -.09], [2.34, -.02], [2.35, .01], [2.3, .015], [2.08, -.012], [0, -.008]].map(([x, y]) => new THREE.Vector2(x, y)), 160), porcelain);
plate.receiveShadow = true; plate.castShadow = true; scene.add(plate);
const table = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), M({ map: wood, roughness: .68 }));
table.rotation.x = -Math.PI / 2; table.position.y = -.1; table.receiveShadow = true; scene.add(table);

const photo = (kind, color) => {
  const tex = new THREE.TextureLoader().load(`https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/dark_wood/dark_wood_${kind}_1k.jpg`, () => {
    if (kind === "diff") { table.material.map = tex; table.material.color.set("#5d6468"); }
    if (kind === "nor_gl") table.material.normalMap = tex;
    if (kind === "rough") { table.material.roughnessMap = tex; table.material.roughness = 1; }
    table.material.needsUpdate = true;
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(7, 7); tex.anisotropy = 8;
  if (color) tex.colorSpace = THREE.SRGBColorSpace;
};
photo("diff", true); photo("nor_gl"); photo("rough");

/* gold rim, chocolate pearls round the base, and two tea lights: one each */
const rimRing = new THREE.Mesh(new THREE.TorusGeometry(2.33, .014, 12, 200), gold); rimRing.rotation.x = Math.PI / 2; rimRing.position.y = .012; scene.add(rimRing);
const pearlGeo = new THREE.SphereGeometry(.045, 16, 12);
const pearls = new THREE.InstancedMesh(pearlGeo, shardMat, 150), dummy = new THREE.Object3D();
for (let i = 0; i < 150; i++) {
  const a = i / 150 * TAU, gap = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < SLICE / 2;
  dummy.position.set((R + .03) * Math.sin(a), .035, (R + .03) * Math.cos(a)); dummy.scale.setScalar(gap ? 0 : 1); dummy.updateMatrix(); pearls.setMatrixAt(i, dummy.matrix);
  if (gap) { const one = new THREE.Mesh(pearlGeo, shardMat); one.position.copy(dummy.position); slice.add(shadowed(one)); }   // these travel with the slice
}
pearls.castShadow = pearls.receiveShadow = true; cake.add(pearls);
const teaLights = [[-2.15, -1.9], [2.15, -1.9]].map(([x, z], i) => {
  const g = new THREE.Group(); g.position.set(x, -.1, z);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(.2, .18, .17, 40, 1, true), M({ color: "#c9a064", metalness: 1, roughness: .3, side: THREE.DoubleSide })); cup.position.y = .085;
  const wax = new THREE.Mesh(new THREE.CylinderGeometry(.185, .17, .13, 40), M({ color: "#f3e6cd", roughness: .5, emissive: "#7a4a14" })); wax.position.y = .066;
  const tip = sprite(flameTex); tip.center.set(.5, .1); tip.position.y = .13; tip.scale.set(.11, .23, 1);
  const glow = sprite(glowTex([[0, "rgba(255,170,70,.4)"], [1, "rgba(255,140,40,0)"]])); glow.position.y = .2; glow.scale.setScalar(.8);
  const light = new THREE.PointLight("#ff9b3d", 1.1, 4, 1.8); light.position.y = .35;
  shadowed(cup); g.add(cup, wax, tip, glow, light); scene.add(g);
  return { tip, light, phase: i * 2.3 };
});

/* distant, out-of-focus room lights */
const bokehTex = glowTex([[0, "rgba(255,190,110,.55)"], [.62, "rgba(255,170,90,.38)"], [1, "rgba(255,150,70,0)"]]);
const bokeh = Array.from({ length: 34 }, () => {
  const s = sprite(bokehTex); s.material.fog = false;
  s.position.set((rnd() - .5) * 22, .2 + rnd() * 6, -9 - rnd() * 7); s.scale.setScalar(.2 + rnd() * .75); s.material.opacity = .12 + rnd() * .38; scene.add(s); return s;
});

/* smoke after the candle goes out */
const smokeTex = glowTex([[0, "rgba(210,205,200,.5)"], [1, "rgba(200,200,200,0)"]]);
const smoke = Array.from({ length: 26 }, () => { const s = sprite(smokeTex, THREE.NormalBlending); s.visible = false; candle.add(s); return s; });
let smokeAt = -9;

/* lights */
const ambient = new THREE.HemisphereLight("#ffe3c4", "#1a0d08", .18); scene.add(ambient);
const key = new THREE.DirectionalLight("#ffc993", 2.2); key.position.set(-3.5, 6, 3.5); key.castShadow = true;
key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.bias = -.0004; key.shadow.normalBias = .02;
Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 }); scene.add(key);
const rim = new THREE.DirectionalLight("#ff9d5c", 1.5); rim.position.set(4, 2.5, -4); scene.add(rim);
const fire = new THREE.PointLight("#ff9b3d", 4, 9, 1.6); fire.position.y = 1.02; candle.add(fire);

const shade = glowTex([[0, "rgba(0,0,0,.75)"], [.55, "rgba(0,0,0,.45)"], [1, "rgba(0,0,0,0)"]]);
const contact = (parent, x, y, z, size) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); parent.add(m); return m;
};
contact(scene, 0, .004, 0, R * 2.75);
rest.children.slice(4).forEach((o) => { if (o.position.y < H + .06) contact(rest, o.position.x, H + .046, o.position.z, .36); });

/* drag to look round the cake (not while sawing it) */
let turn = 0, turnGoal = 0, grabX = null;
canvas.addEventListener("pointerdown", (e) => { if (want.stage !== 1) grabX = e.clientX; });
addEventListener("pointermove", (e) => { if (grabX === null) return; turnGoal = THREE.MathUtils.clamp(turnGoal - (e.clientX - grabX) * .006, -1.2, 1.2); grabX = e.clientX; });
["pointerup", "pointercancel"].forEach((n) => addEventListener(n, () => (grabX = null)));

/* ---------- state and motion ---------- */
let smoothDist = 0, smoothLift = 0, want = { stage: 0, p: 0 }, shownStage = 0, p = 0, out = 0;
let saw = 0, life = 0, wind = 0, windV = 0, born = -1, lastCut = 0, nextCrumb = 0;
window.cake3d = { set(s) { want = s; }, bite(toMe) { forkPending = toMe; }, saw(dy) { saw = THREE.MathUtils.clamp(saw + dy * .004, -.28, .28); } };

/* toppings drop into place when the page opens */
const toppings = [...rest.children.slice(4), ...slice.children.slice(4)].filter((o) => o !== candle).map((o, i) => ({ o, y: o.position.y, s: o.scale.x, at: .5 + (i % 40) * .028 }));

/* crumbs thrown by the knife */
const crumbGeo = new THREE.TetrahedronGeometry(.022), crumbMat = M({ color: "#5a2f1c", roughness: .9 });
const crumbs = Array.from({ length: 36 }, () => { const m = new THREE.Mesh(crumbGeo, crumbMat); m.visible = false; m.userData.v = new THREE.Vector3(); cake.add(m); return m; });

/* slow gold embers for the celebration */
const N = 160, seeds = Array.from({ length: N }, () => [rnd() * TAU, .4 + rnd() * 3, rnd() * 5, .18 + rnd() * .35]);
const emberGeo = new THREE.BufferGeometry(); emberGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
const embers = new THREE.Points(emberGeo, new THREE.PointsMaterial({ map: glowTex([[0, "rgba(255,235,190,1)"], [.3, "rgba(255,180,80,.8)"], [1, "rgba(255,140,40,0)"]]), size: .12, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
embers.frustumCulled = false; scene.add(embers);

const clock = new THREE.Clock();
function fit() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setSize(w, h, false); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener("resize", fit); fit();

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime, ease = calm ? 1 : 1 - Math.pow(.002, dt);
  if (want.stage !== shownStage) { if (shownStage === 0 && want.stage === 1) smokeAt = t; shownStage = want.stage; p = want.p; }
  p += (want.p - p) * ease;
  if (born < 0) born = t;
  const age = calm ? 99 : t - born, arrive = 1 - Math.pow(1 - Math.min(1, age / 1.8), 3);
  cake.position.y = (1 - arrive) * .9; cake.rotation.y = (1 - arrive) * -1.6;
  toppings.forEach((q) => {
    const k = THREE.MathUtils.clamp((age - q.at) / .55, 0, 1), back = 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2);
    q.o.position.y = q.y + (1 - back) * .5; q.o.scale.setScalar(q.s * Math.min(1, k * 3));
  });
  const done = want.stage === 2;
  out += ((done ? 1 : 0) - out) * (calm ? 1 : dt * 1.8);

  const lit = want.stage === 0 && age > 1.7 ? 1 : 0;
  life += (lit - life) * Math.min(1, dt * (lit ? 3 : 14));
  const gust = want.stage === 0 ? (want.wind || 0) : 0;
  windV += ((gust - wind) * 60 - windV * 7) * dt; wind += windV * dt;
  const flick = calm ? 1 : 1 + Math.sin(t * 13) * .05 + Math.sin(t * 29 + 1) * .04 + wind * Math.sin(t * 41) * .25;
  fu.time.value = calm ? 0 : t; fu.wind.value = wind; fu.life.value = life * (1 - p * (want.stage === 0 ? .4 : 0));
  flame.visible = halo.visible = life > .02;
  halo.material.opacity = life * flick; halo.position.x = wind * .12;
  fire.intensity = 4.5 * life * flick; fire.position.x = wind * .1;
  const glow = THREE.MathUtils.clamp(1 - (t - smokeAt) / 2.5, 0, 1);
  ember.visible = want.stage > 0 && glow > 0; ember.material.opacity = glow;
  const room = done ? 1.3 : want.stage === 1 ? .9 : .7;
  ambient.intensity += (.22 * room - ambient.intensity) * ease;
  key.intensity += (2.2 * room - key.intensity) * ease;

  smoke.forEach((s, i) => {
    const age = t - smokeAt - i * .07; s.visible = age > 0 && age < 2.4;
    if (s.visible) { s.position.set(Math.sin(age * 4 + i) * .05 * age, .86 + age * .5, 0); s.scale.setScalar(.06 + age * .2); s.material.opacity = .4 * (1 - age / 2.4); }
  });

  const cuts = done ? [1, 1] : want.stage === 1 ? [Math.min(1, p * 2), Math.max(0, p * 2 - 1)] : [0, 0];
  marks.forEach((m, i) => {
    const c = cuts[i]; m.g.visible = c > .02 && !done;
    m.side.scale.y = Math.max(.001, c * H); m.side.position.y = H - c * H / 2;
  });
  knife.visible = want.stage === 1;
  if (knife.visible) {
    const n = p < .5 ? 0 : 1;
    knife.rotation.y += ((n ? SLICE / 2 : -SLICE / 2) - knife.rotation.y) * ease;
    knife.position.y = H + .35 - cuts[n] * (H + .28);
    saw *= Math.pow(.05, dt);
    knife.position.x = Math.sin(knife.rotation.y) * saw; knife.position.z = Math.cos(knife.rotation.y) * saw;
    const total = cuts[0] + cuts[1];
    if (!calm && total > lastCut + .004 && t > nextCrumb) {
      const c = crumbs.find((m) => !m.visible);
      if (c) {
        const a = knife.rotation.y, r = R * (.75 + rnd() * .3);
        c.position.set(r * Math.sin(a), H + .08, r * Math.cos(a)); c.userData.v.set((rnd() - .5) * 1.1, .6 + rnd(), (rnd() - .2) * .9); c.visible = true;
      }
      nextCrumb = t + .04;
    }
    lastCut = total;
  }
  crumbs.forEach((c) => {
    if (!c.visible) return;
    const v = c.userData.v;
    if (c.position.y > 0.02) { v.y -= 5 * dt; c.position.addScaledVector(v, dt); c.rotation.x += dt * 8; c.rotation.z += dt * 5; }
    if (want.stage === 0) c.visible = false;
  });
  embers.visible = done && !calm;
  if (embers.visible) {
    const pos = emberGeo.attributes.position;
    seeds.forEach(([a, r, off, sp], i) => pos.setXYZ(i, Math.cos(a + t * .12) * r, (off + t * sp) % 4.5, Math.sin(a + t * .12) * r));
    pos.needsUpdate = true;
  }

  const n = done ? want.bites || 0 : 0;
  if (n !== bites) setBites(n);
  if (forkPending !== null) {
    forkMine = forkPending; forkPending = null; forkAt = t;
    forkFrom.set(0, H * .75, .86 + R * (1 - Math.max(0, (want.bites || 1) - 1) / BITES) - .15);
    crumbs.filter((c) => !c.visible).slice(0, 9).forEach((c) => {
      c.position.set((rnd() - .5) * .4, H * .7, forkFrom.z); c.userData.v.set((rnd() - .5) * .9, .4 + rnd() * .7, rnd() * .8); c.visible = true;
    });
  }
  const f = (t - forkAt) / 1.7;
  fork.visible = f >= 0 && f < 1;
  if (fork.visible) {
    if (forkMine) forkTo.copy(camera.position).multiplyScalar(.6).add(new THREE.Vector3(.1, -.2, 0));
    else forkTo.set(4.2, 3.6, 2.5);
    const e = f * f * (3 - 2 * f);
    fork.position.lerpVectors(forkFrom, forkTo, e); fork.position.y += Math.sin(e * Math.PI) * .7;
    fork.rotation.set(-.35 + e * .2, .5 - e * .35, Math.sin(e * 6) * .08);
    fork.scale.setScalar(1.6 * (f > .85 ? Math.max(.001, (1 - f) / .15) : 1));
  }

  const k = out * out * (3 - 2 * out);
  slice.position.z = k * .86; slice.position.y = Math.sin(k * Math.PI) * .3;

  /* camera: pulls back on narrow screens, walks around the cake once it is cut */
  const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const top = document.getElementById("sub").getBoundingClientRect().bottom || document.querySelector("h1").getBoundingClientRect().bottom;
  const dock = document.querySelector("#party:not([hidden]), #join:not([hidden])");
  const bottom = dock ? dock.getBoundingClientRect().top : h;
  const free = Math.max(h * .3, bottom - top);
  const goal = Math.max(10.5, 1.85 / (half * camera.aspect), 3.7 * h / (2 * half * free));
  const lift = h / 2 - (top + bottom) / 2;
  smoothDist += (goal - smoothDist) * (smoothDist ? ease : 1); smoothLift += (lift - smoothLift) * ease;
  camera.setViewOffset(w, h, 0, smoothLift, w, h);
  const dist = smoothDist;
  if (want.stage === 1) turnGoal = 0;
  turn += (turnGoal - turn) * ease;
  teaLights.forEach((q) => {
    const f = calm ? 1 : 1 + Math.sin(t * 11 + q.phase) * .07 + Math.sin(t * 23 + q.phase) * .05;
    q.tip.scale.set(.11 * f, .23 * (2 - f), 1); q.light.intensity = 1.1 * f;
  });
  const az = turn + k * .62 + (calm ? 0 : Math.sin(t * .18) * .06), el = .44 + k * .1;
  const far = dist * (1 + (1 - arrive) * .45);
  camera.position.set(Math.sin(az) * Math.cos(el) * far, .8 + Math.sin(el) * far, Math.cos(az) * Math.cos(el) * far);
  camera.lookAt(0, .75, .2);
  scene.fog.near = dist + 2; scene.fog.far = dist + 17;
  if (!calm) bokeh.forEach((s, i) => (s.position.y += Math.sin(t * .3 + i) * .0007));
  film.uniforms.time.value = calm ? 0 : t;
  composer.render();
});
document.body.classList.add("has3d");
