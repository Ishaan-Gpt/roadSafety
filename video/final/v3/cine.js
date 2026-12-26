// The film's 3D stage. The place (stone, road, trees, sky, people) is the site's own live world; the camera, the motorcycle, the lamps, the clock ring and the lens are made here.
import * as THREE from 'three';
import { clamp, mix, ss, seg, soft, rnd, v3, mesh, mat, box, cyl, C } from '../../../site/world/lib.js';
import { SKY, blank, blend, sunAt, dome } from '../../../site/world/sky.js';
import { bengal } from '../../../site/world/bengal.js';
import { makeStone, flash } from '../../../site/world/stone.js';
import { person, bicycle, lorry } from '../../../site/world/folk.js';
import { land, at, HERO } from '../../../site/world/land.js';
import { air } from '../../../site/world/air.js';
export { THREE, SKY, clamp, mix, ss, seg, soft, rnd, v3, flash };
const sph = new THREE.SphereGeometry(1, 16, 12);
const glowTex = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.12, 'rgba(255,255,255,.75)'); q.addColorStop(.35, 'rgba(255,255,255,.2)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); };
// a commuter motorcycle and its rider, riding toward +x
function motorcycle() {
  const G = new THREE.Group(), blk = mat('#1d1d1a'), red = mat('#8c2f22'), met = mat('#9a9c92'), sk = mat(C.skin), shirt = mat('#c8cdbf'), tr = mat('#46505a'), wheels = [];
  for (const x of [-.62, .64]) { const w = new THREE.Group(); w.add(mesh(new THREE.TorusGeometry(.27, .05, 8, 26), blk), mesh(cyl(.07, .07, .12, 10), met, null, [Math.PI / 2, 0, 0])); for (let i = 0; i < 5; i++) w.add(mesh(box(.5, .02, .03), met, null, [0, 0, i * Math.PI / 5])); w.position.set(x, .32, 0); wheels.push(w); G.add(w); }
  const limb = (a, b, r, m) => { const d = v3(...b).sub(v3(...a)), o = mesh(new THREE.CapsuleGeometry(r, d.length(), 4, 10), m); o.position.copy(v3(...a).addScaledVector(d, .5)); o.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize()); G.add(o); };
  G.add(mesh(sph, red, [.2, .82, 0], [0, 0, -.12], [.27, .13, .14]), mesh(box(.62, .09, .24), blk, [-.32, .82, 0]), mesh(box(.34, .3, .24), met, [.05, .48, 0]), mesh(cyl(.035, .045, .7, 8), met, [-.42, .34, .16], [0, 0, 1.5]), mesh(sph, blk, [.5, .9, 0], null, [.12, .12, .13]), mesh(box(.12, .05, .16), mat('#b0281f'), [-.72, .8, 0]), mesh(box(.42, .03, .14), blk, [-.62, .66, 0], [0, 0, -.2]), mesh(box(.36, .03, .13), red, [.66, .63, 0]));
  for (const z of [-.08, .08]) limb([.46, .95, z], [.64, .34, z], .022, met); limb([.42, 1.03, -.32], [.42, 1.03, .32], .016, blk);
  limb([-.24, .98, 0], [-.1, 1.36, 0], .15, shirt); G.add(mesh(sph, mat('#20211e'), [-.02, 1.615, 0], null, [.135, .145, .13]), mesh(box(.05, .09, .19), mat('#4b5a5c'), [.1, 1.61, 0]), mesh(new THREE.CapsuleGeometry(.055, .12, 4, 10), sk, [-.07, 1.49, 0]));
  for (const s of [-1, 1]) { limb([-.24, .93, .1 * s], [.16, .84, .17 * s], .072, tr); limb([.16, .84, .17 * s], [.02, .42, .17 * s], .056, tr); G.add(mesh(sph, blk, [.07, .36, .17 * s], null, [.13, .05, .05])); limb([-.09, 1.42, .18 * s], [.12, 1.16, .27 * s], .048, shirt); limb([.12, 1.16, .27 * s], [.4, 1.06, .27 * s], .036, sk); }
  G.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); G.roll = (d) => wheels.forEach((w) => (w.rotation.z = -d / .32)); return G;
}
const VERT = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
// the lens: depth of field, bloom from the bright lamps, then the site's painter's grade, a little fringe at the edges, vignette and grain
const LENS = `varying vec2 u;uniform sampler2D a,b,z;uniform vec2 px;uniform float t,nr,fr,foc,ap,bl,vig,sat,ex;uniform vec3 tint;
float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
float dep(vec2 p){float d=texture2D(z,p).x;return nr*fr/(fr-d*(fr-nr));}
float coc(float d){return clamp(ap*abs(1./foc-1./d),0.,11.);}
void main(){float d0=dep(u),c0=coc(d0);vec3 s=vec3(0.);float w=0.;float r0=h(gl_FragCoord.xy)*.6;
if(ap<.01){s=texture2D(a,u).rgb;w=1.;}else for(int i=0;i<18;i++){float f=(float(i)+.5)/18.,an=float(i)*2.39996+r0;vec2 o=vec2(cos(an),sin(an))*sqrt(f);float R=max(c0,2.);vec2 p=u+o*R*px;float d=dep(p),c=coc(d);
if(d<d0)c=max(c,0.);else c=min(c,c0+.5);float k=step(sqrt(f)*R-1.2,c)+.02;vec3 q=min(texture2D(a,p).rgb,vec3(6.));k*=1.+dot(q,vec3(.33))*.5;s+=q*k;w+=k;}
vec3 c=s/w;vec2 e=(u-.5);vec3 g=vec3(0.);g+=texture2D(b,u).rgb;for(int i=0;i<8;i++){float an=float(i)*.785+.4;vec2 o=vec2(cos(an)*.6,sin(an));g+=.55*texture2D(b,u+o*.022).rgb+.3*texture2D(b,u+o*.06).rgb+.14*texture2D(b,u+vec2(cos(an)*.2,0.)).rgb;}
c+=g*bl*.16;c*=ex*tint;
vec3 o=max(c-.75,0.);c=min(c,vec3(.75))+.25*o/(o+.25);
c=mix(c*12.92,1.055*pow(max(c,vec3(.0001)),vec3(1./2.4))-.055,step(.0031308,c));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat);c=mix(c,c*c*(3.-2.*c),.32);
c*=1.-vig*smoothstep(.22,.8,length(e*vec2(1.,.8)));c+=.035*(h(floor(gl_FragCoord.xy*.7)+fract(t)*91.)-.5);gl_FragColor=vec4(c,1.);}`;
const DOWN = 'varying vec2 u;uniform sampler2D a;uniform vec2 px;uniform float th;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec3 q=min(texture2D(a,u+(vec2(float(i),float(j))-1.5)*px).rgb,vec3(9.));float m=max(q.r,max(q.g,q.b));c+=q*max(m-th,0.)/max(m,.001);}gl_FragColor=vec4(c/16.,1.);}';
export async function stage(canvas, W, H, data) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true }); R.setSize(W, H, false); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, W / H, .06, 900), k = blank(), sd = v3(0, 1, 0); scene.fog = new THREE.Fog('#fff', 20, 200);
  const sky = dome(), hemi = new THREE.HemisphereLight('#fff', '#888', 1), sun = new THREE.DirectionalLight('#fff', 1), sc = sun.shadow.camera; sun.castShadow = true; sun.shadow.mapSize.setScalar(1024); sc.left = sc.bottom = -8; sc.right = sc.top = 8; sc.near = 1; sc.far = 70; sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
  scene.add(sky, hemi, sun, sun.target); const rest = () => new Promise((r) => setTimeout(r));
  const near = await bengal(false, rest), all = await land(false, data, rest), stone = makeStone(), motes = air(420); stone.rotation.y = .3; scene.add(near, all, stone, motes);
  const bike = motorcycle(), bike2 = motorcycle(), cast = { bike, bike2, sari: person({ cloth: 'sari', c: '#b0392c', c2: '#7d2a2c', top: '#33594c', shoe: '#8d4a38' }), lungi: person({ cloth: 'lungi', c: '#7d8f4e' }), visitor: person({ c: '#4a4f49', top: '#7f9a9c', shoe: '#3a2f28', boot: true, bag: true }), cycle: bicycle(), lorry: lorry() }; scene.add(...Object.values(cast));
  // the motorcycle's lamp: a real light on the road, a flare for the lens and a soft beam in the haze
  const gt = glowTex(), beam = new THREE.SpotLight('#ffe9bf', 0, 46, .42, .7, 1.1), aim2 = beam.target; scene.add(beam, aim2);
  const flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: '#fff0cf', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })), tail = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: '#ff2a12', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  const cone = mesh(new THREE.ConeGeometry(2.6, 13, 28, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { a: { value: 0 } }, vertexShader: 'varying float y;varying vec3 n,v;void main(){y=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float y;varying vec3 n,v;uniform float a;void main(){float f=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(vec3(1.,.88,.64)*a*pow(y,2.2)*f*f,1.);}' })); scene.add(flare, tail, cone);
  // the one-year clock: 365 ticks of light round the stone
  const ring = new THREE.InstancedMesh(box(.01, .11, .007), new THREE.MeshBasicMaterial({ color: '#fff', fog: false }), 365), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = v3(1, 1, 1), P = v3(0, 0, 0), on = new THREE.Color(1.15, .37, .012), off = new THREE.Color(.13, .125, .1); ring.frustumCulled = false; scene.add(ring);
  for (let i = 0; i < 365; i++) ring.setColorAt(i, on);
  // 584 lamps standing along the road: one for each crash
  const lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(.085, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff', fog: false }), 584), posts = new THREE.InstancedMesh(box(.03, .8, .03), mat('#d9dccf'), 584); lamps.frustumCulled = posts.frustumCulled = false; scene.add(lamps, posts);
  const slot = (i) => [6 - Math.floor(i / 8) * 1.15 + .3 * rnd(i), 0, -1.9 - (i % 8) * .92 + .25 * rnd(i + 7)];
  for (let i = 0; i < 584; i++) lamps.setColorAt(i, on);
  // a board that only says so
  const bt = (() => { const q = document.createElement('canvas'); q.width = 640; q.height = 300; const g = q.getContext('2d'); g.fillStyle = '#e9ede4'; g.fillRect(0, 0, 640, 300); g.strokeStyle = '#2f5a3c'; g.lineWidth = 16; g.strokeRect(14, 14, 612, 272); g.fillStyle = '#2f5a3c'; g.font = '400 190px Yatra'; g.textAlign = 'center'; g.fillText('Fixed', 320, 212); const x = new THREE.CanvasTexture(q); x.colorSpace = THREE.SRGBColorSpace; return x; })();
  const sign = new THREE.Group(); sign.add(mesh(box(.05, 1.15, .05), mat('#6e5a44'), [0, .57, -.42]), mesh(box(.05, 1.15, .05), mat('#6e5a44'), [0, .57, .42]), mesh(box(.03, .52, 1.12), mat('#b9c4b8'), [.03, .98, 0]), mesh(new THREE.PlaneGeometry(1.1, .515), new THREE.MeshBasicMaterial({ map: bt, color: new THREE.Color(.5, .47, .43) }), [.052, .98, 0], [0, Math.PI / 2, 0])); sign.traverse((q) => { q.castShadow = q.receiveShadow = true; }); scene.add(sign);
  // pillars for the three counts, standing on the road
  const bars = [[394, '#ff9a0c', [1.15, .42, .03]], [283, '#c9cdb9', null], [347, '#e9ede4', null]].map(([n, col, em], i) => { const o = mesh(box(1.15, 1, 1.15), new THREE.MeshLambertMaterial({ color: col, emissive: em ? new THREE.Color(.75, .24, .01) : new THREE.Color(col).multiplyScalar(.34) })); o.castShadow = true; o.userData.n = n; scene.add(o); return o; });
  // sixty small flames
  const cup = new THREE.InstancedMesh(cyl(.07, .045, .05, 10), mat('#a5552e'), 60), flame = new THREE.InstancedMesh(new THREE.SphereGeometry(.03, 8, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, .78, .12), fog: false }), 60); cup.frustumCulled = flame.frustumCulled = false; scene.add(cup, flame);
  // a phone, lit by its own screen
  const phone = new THREE.Group(), scr = new THREE.CanvasTexture(document.createElement('canvas')), pm = new THREE.MeshBasicMaterial({ map: scr, color: new THREE.Color(.86, .86, .86), fog: false }); scr.colorSpace = THREE.SRGBColorSpace; phone.add(mesh(box(.44, .9, .035), mat('#191917')), mesh(new THREE.PlaneGeometry(.41, .82), pm, [0, 0, .0185])); scene.add(phone);
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }); rt.depthTexture = new THREE.DepthTexture(W, H);
  const half = [0, 1].map(() => new THREE.WebGLRenderTarget(W >> 3, H >> 3, { type: THREE.HalfFloatType }));
  const pass = (frag, u) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms: Object.fromEntries(Object.entries(u).map(([n, value]) => [n, { value }])), depthTest: false, depthWrite: false });
  const down = pass(DOWN, { a: rt.texture, px: new THREE.Vector2(2 / W, 2 / H), th: .85 }), blur = pass(DOWN, { a: half[0].texture, px: new THREE.Vector2(12 / W, 12 / H), th: 0 }), lens = pass(LENS, { a: rt.texture, b: half[1].texture, z: rt.depthTexture, px: new THREE.Vector2(1 / W, 1 / H), t: 0, nr: .06, fr: 900, foc: 4, ap: 0, bl: 1, vig: .5, sat: 1, ex: 1, tint: new THREE.Vector3(1, 1, 1) });
  const qs = new THREE.Scene(), qc = new THREE.Camera(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lens); quad.frustumCulled = false; qs.add(quad);
  const full = (m, target) => { quad.material = m; R.setRenderTarget(target); R.render(qs, qc); }, hero = v3(0, 0, 0);
  const lampAt = v3(0, 0, 0);
  // o: { t, sky, sky2, mixSky, eye, aim, fov, roll, foc, ap, light, strokes, day, bike:{x,z,on}, act:{name:fn}, ring:{u,left,y,r}, lamps:{u,lit}, ex, bl, sat, vig }
  function draw(o) {
    const t = o.t; blend(k, o.sky, o.sky2 || o.sky, o.mixSky || 0); const alt = Math.max(.05, o.eye[1]);
    cam.position.set(...o.eye); cam.up.set(Math.sin(o.roll || 0) * .0, 1, 0); cam.lookAt(...o.aim); cam.rotateZ(o.roll || 0); cam.fov = o.fov || 38; cam.near = Math.max(.06, alt * .03); cam.far = Math.max(900, alt * 30); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    sunAt(k, sd); const f = o.follow || [0, 0, 0]; sun.target.position.set(...f); sun.position.copy(sd).multiplyScalar(34).add(sun.target.position); sun.target.updateMatrixWorld(); sun.color.copy(k.sun); sun.intensity = k.si; hemi.color.copy(k.hs); hemi.groundColor.copy(k.hg); hemi.intensity = k.hi;
    const u = sky.material.uniforms; for (const n of ['top', 'mid', 'bot', 'cc', 'cs', 'dc', 'fog']) u[n].value.copy(k[n]); for (const n of ['cloud', 'disc', 'night']) u[n].value = k[n]; u.sd.value.copy(sd); u.drift.value = t * .004 + .1; u.hill.value = ss(alt, 20, 200);
    scene.fog.color.copy(k.fog); scene.fog.near = k.fn + alt * 3; scene.fog.far = k.ff + alt * 25; near.visible = alt < 250; near.scale.y = 1 - .98 * ss(alt, 90, 250); if (near.visible) near.set(k, t, cam.position); all.set(k, alt, sd, 3.4 * 2 * Math.tan(cam.fov * Math.PI / 360) / H, t);
    const up = ss(alt, 22, 160), size = Math.max(1, alt / 640 * 50); if (size > 1) { at(HERO, mix(0, all.edge(), up), hero); stone.position.copy(hero); } else stone.position.set(0, 0, 0); stone.scale.setScalar(size); stone.visible = !o.noStone;
    stone.paint(o.strokes || 0, 0, o.light || 0, k.night); all.show(o.day ?? -1, t, .04, cam.position, stone.visible); motes.set(k, t, cam.position, alt); motes.visible = !o.noMotes;
    for (const c of Object.values(cast)) c.visible = false; for (const [n, fn] of Object.entries(o.act || {})) { cast[n].visible = true; fn(cast[n]); }
    const b = o.bike, lit = b ? b.on : 0; beam.intensity = 150 * lit; flare.visible = tail.visible = cone.visible = !!b && lit > .001;
    if (b) { bike.visible = b.show !== false; bike.position.set(b.x, .03 + .008 * Math.sin(b.x * 9), b.z); bike.rotation.set((b.lean || 0), Math.PI + (b.yaw || 0), 0); bike.roll(-b.x); lampAt.set(b.x - .62, .93, b.z); beam.position.copy(lampAt); aim2.position.set(b.x - 14, -.1, b.z + (b.yaw || 0) * 9); aim2.updateMatrixWorld(); flare.position.copy(lampAt).x -= .08; const dis = lampAt.distanceTo(cam.position), face = clamp((lampAt.x - cam.position.x) / dis, 0, 1) ** 4; flare.scale.setScalar(mix(.32, 1.5, face) * (1 + dis * .045) * lit); flare.material.opacity = lit; flare.material.color.setRGB(2.4, 2.1, 1.6); tail.position.set(b.x + .82, .82, b.z); tail.scale.setScalar(.42 * (1 - face) * lit + .001); cone.material.uniforms.a.value = .16 * lit * k.night; cone.position.set(b.x - 7.1, .72, b.z); cone.rotation.set(0, 0, -Math.PI / 2 + .03); }
    const r = o.ring; ring.visible = !!r; if (r) { for (let i = 0; i < 365; i++) { const a = -i / 365 * Math.PI * 2 + Math.PI / 2, v = soft(clamp(r.u * 1.6 - i / 365 * .6)), rad = r.r * (1 + .5 * (1 - v)); P.set(r.x || 0, r.y + Math.sin(a) * rad, (r.z || 0) + Math.cos(a) * rad); E.set(-a + Math.PI / 2, 0, 0); S.set(1, v * (i % 30 ? 1 : 1.7), v); ring.setMatrixAt(i, M.compose(P, Q.setFromEuler(E), S)); ring.setColorAt(i, i < r.left ? on : off); } ring.instanceMatrix.needsUpdate = ring.instanceColor.needsUpdate = true; }
    const l = o.lamps; lamps.visible = posts.visible = !!l; if (l) { for (let i = 0; i < 584; i++) { const [x, , z] = slot(i), v = soft(clamp((l.u * 1.5 - i / 584) * 3)), h = clamp((l.lit * 1.12 - i / 394) * 9), yes = i < 394; P.set(x, .8 * v, z); Q.identity(); lamps.setMatrixAt(i, M.compose(P, Q, S.setScalar(v * (yes ? 1 + .5 * Math.sin(Math.PI * h) + .15 * h : .8)))); lamps.setColorAt(i, yes ? tmp.copy(off).lerp(on, h) : off); P.set(x, .4 * v, z); posts.setMatrixAt(i, M.compose(P, Q, S.set(1, v, 1))); } lamps.instanceMatrix.needsUpdate = lamps.instanceColor.needsUpdate = posts.instanceMatrix.needsUpdate = true; }
    sign.visible = !!o.sign; if (o.sign) { sign.position.set(...o.sign.p); sign.rotation.set(0, .25, 0); sign.rotateZ(o.sign.fall); }
    bars.forEach((m, i) => { m.visible = !!o.bars; if (o.bars) { const h = Math.max(.01, m.userData.n / 100 * o.bars.u[i]); m.scale.y = h; m.position.set(o.bars.x, h / 2 + .03, o.bars.z - i * 2.8); } });
    cup.visible = flame.visible = !!o.flames; if (o.flames) { for (let i = 0; i < 60; i++) { const row = i % 4, x = 1.4 - Math.floor(i / 4) * .62 + .1 * rnd(i), z = -.95 - row * .52 + .12 * rnd(i + 5), v = soft(clamp(o.flames * 60 - i)), fl = 1 + .25 * Math.sin(t * 9 + i * 2.3) + .1 * Math.sin(t * 23 + i); Q.identity(); cup.setMatrixAt(i, M.compose(P.set(x, .05, z), Q, S.set(1, 1, 1))); flame.setMatrixAt(i, M.compose(P.set(x, .1 + .025 * fl, z), Q, S.set(v, 1.7 * fl * v + .001, v))); } cup.instanceMatrix.needsUpdate = flame.instanceMatrix.needsUpdate = true; }
    phone.visible = !!o.phone; if (o.phone) { phone.position.set(...o.phone.p); phone.rotation.set(...o.phone.r); if (scr.image !== o.phone.img) { scr.dispose(); scr.image = o.phone.img; scr.flipY = false; scr.repeat.set(1, -1); scr.offset.set(0, 1); scr.needsUpdate = true; } }
    present(scene, cam, o, t); if (all.sparks.visible) { R.autoClear = false; R.setRenderTarget(null); R.render(all.sparks, cam); R.autoClear = true; }
  }
  // any scene through the same lens
  function present(scn, cam, o, t) {
    R.setRenderTarget(rt); R.render(scn, cam); full(down, half[0]); full(blur, half[1]);
    const q = lens.uniforms; q.t.value = t % 7; q.nr.value = cam.near; q.fr.value = cam.far; q.foc.value = o.foc || 4; q.ap.value = o.ap || 0; q.bl.value = o.bl ?? 1; q.vig.value = o.vig ?? .5; q.sat.value = o.sat ?? 1; q.ex.value = o.ex ?? 1; full(lens, null);
  }
  const tmp = new THREE.Color(); return { draw, present, cam, scene, R, cast, project: (x, y, z, c = cam) => { const p = v3(x, y, z).project(c); return [(p.x + 1) * W / 2, (1 - p.y) * H / 2, p.z < 1]; } };
}
