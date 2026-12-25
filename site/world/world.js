// The live picture: one place, one camera path, six chapters. draw(c, seconds) paints chapter position c (0 to 6).
import { THREE, clamp, mix, seg, ss, soft, rnd, v3, mesh, mat, tex, PAINT } from './lib.js';
import { SKY, blank, blend, run, sunAt, dome } from './sky.js';
import { bengal } from './bengal.js';
import { makeStone, stroke, flash } from './stone.js';
import { person, bicycle, lorry } from './folk.js';
import { land, at, HERO } from './land.js';
import { air } from './air.js';
import { D, dayAt } from '../story/script.js';

// ---- what the weather does along the story
const SKIES = [[0, SKY.dawn], [0.55, SKY.dawn], [0.98, SKY.march], [1.2, SKY.march], [1.4, SKY.noche], [1.46, SKY.march], [1.6, SKY.april], [1.86, SKY.april], [2.12, SKY.evening], [2.98, SKY.evening], [3.15, SKY.storm], [3.25, SKY.storm], [3.32, SKY.july], [3.46, SKY.july], [3.56, SKY.kash], [3.62, SKY.kash], [3.74, SKY.mist], [3.8, SKY.mist], [3.88, SKY.moon], [4.0, SKY.moon], [4.16, SKY.may], [4.84, SKY.may], [5.08, SKY.gold], [5.45, SKY.gold], [5.92, SKY.blue], [6, SKY.blue], [6.99, SKY.dusk], [8, SKY.dusk]];
// ---- where the camera is: [c, eye, looking at, lens angle, picture shifted right, picture shifted up]
const WIDE = [
  [0, [3.55, 0.66, 1.05], [-1.6, 0.8, -0.3], 38, 0.46, 0.2],
  [0.72, [3.05, 0.72, 0.62], [-1.4, 0.78, -0.34], 38, 0.44, 0.18],
  [0.98, [2.6, 1.7, -3.3], [-0.4, 0.45, -1.9], 42, 0.32, 0.05],
  [1.14, [1.9, 1.62, -7.1], [1.15, 0.1, -4.3], 45, 0.5, 0.05],
  [1.33, [1.75, 1.62, -7.1], [1.0, 0.1, -4.3], 45, 0.5, 0.05],
  [1.46, [0.95, 1.64, -7.1], [0.3, 0.1, -4.3], 45, 0.5, 0.05],
  [1.8, [-0.35, 1.66, -7.1], [-0.75, 0.1, -4.3], 45, 0.48, 0.05],
  [2.06, [1.9, 1.05, -1.75], [-0.6, 0.55, -0.1], 42, 0.38, -0.04],
  [2.3, [2.05, 0.5, 0.42], [-1.2, 0.62, -0.3], 38, 0.42, -0.06],
  [2.86, [1.75, 0.47, 0.32], [-1.2, 0.58, -0.28], 38, 0.42, -0.06],
  // the wait: the camera walks away into the field, and the stone is left alone with its light
  [3.22, [7.6, 1.25, 3.1], [-3, 1.5, -0.4], 40, 0.34, -0.12],
  [3.6, [9.0, 1.42, 3.5], [-3, 1.8, -0.4], 40, 0.33, -0.12],
  [3.97, [8.2, 1.1, 3.2], [-3, 1.5, -0.4], 38, 0.34, -0.14],
  [4.3, [1.42, 0.37, 0.16], [-1.0, 0.38, -0.22], 38, 0.47, -0.04],
  [4.75, [1.5, 0.42, 0.2], [-1.0, 0.44, -0.22], 38, 0.47, -0.04],
];
const TALL = [
  [0, [3.7, 0.56, 1.0], [-1.6, 0.7, -0.3], 52, -0.06, 0.2],
  [0.75, [3.3, 0.62, 0.66], [-1.4, 0.68, -0.3], 52, -0.07, 0.2],
  [1.0, [2.8, 1.8, -3.1], [-0.6, 0.45, -1.6], 54, 0, 0.2],
  [1.14, [2.15, 2.2, -7.2], [1.8, 0.1, -3.5], 52, -0.1, 0.4],
  [1.33, [2.0, 2.2, -7.2], [1.65, 0.1, -3.5], 52, -0.1, 0.4],
  [1.46, [0.7, 2.25, -7.2], [0.4, 0.1, -3.5], 52, -0.1, 0.4],
  [1.8, [-1.05, 2.3, -7.2], [-1.35, 0.1, -3.5], 52, -0.1, 0.4],
  [2.06, [2.3, 1.05, -1.75], [-0.6, 0.55, -0.1], 52, 0, 0.24],
  [2.3, [2.6, 0.5, 0.5], [-1.2, 0.56, -0.24], 50, 0, 0.24],
  [2.86, [2.3, 0.47, 0.38], [-1.2, 0.54, -0.24], 50, 0, 0.24],
  [3.22, [6.4, 1.3, 2.0], [-3, 1.2, -0.7], 52, 0, 0.2],
  [3.6, [8.6, 1.5, 2.9], [-3, 1.5, -0.9], 52, 0, 0.2],
  [3.97, [7.0, 1.1, 2.2], [-3, 1.2, -0.7], 50, 0, 0.2],
  [4.3, [2.12, 0.42, 0.3], [-1.0, 0.44, -0.24], 50, -0.06, 0.2],
  [4.75, [2.25, 0.46, 0.34], [-1.0, 0.48, -0.24], 50, -0.06, 0.2],
];
// after the proof: back at the stone, and somebody has stopped
const LAST = { wide: [[7, 2.9, 0.62, 1.25, -1.2, 0.72, -0.35, 40, 0.42, 0.1], [8, 2.35, 0.74, 1.0, -1.2, 0.72, -0.35, 40, 0.42, 0.06]], tall: [[7, 4.7, 0.78, 1.75, -1.2, 0.76, -0.2, 52, 0.1, 0.3], [8, 4.1, 0.84, 1.55, -1.2, 0.76, -0.2, 52, 0.1, 0.3]] };
// the climb: the last key above, then up and back until the whole road is ahead
const TOP = { wide: { h: 640, back: 1.7, side: 0.1, pitch: -0.205, yaw: 0.0, fov: 46, sx: 0.34, sy: 0.02 }, tall: { h: 1150, back: 1.55, side: -0.02, pitch: -0.36, yaw: 0.03, fov: 56, sx: -0.1, sy: 0.34 } };
const flat = (K) => K.map(([c, p, q, f, x, y]) => [c, ...p, ...q, f, x, y]);
const KEYS = { wide: flat(WIDE), tall: flat(TALL) };
// smooth path through the keys, never overshooting, with a speed that carries across them
const V = new Float32Array(9);
function key(K, c) {
  let i = 1;
  while (i < K.length - 1 && c > K[i][0]) i++;
  const a = K[i - 1], b = K[i], p = K[i - 2] || a, n = K[i + 1] || b, h = b[0] - a[0], u = clamp((c - a[0]) / h), u2 = u * u, u3 = u2 * u;
  for (let j = 1; j < 10; j++) {
    const sl = (b[j] - a[j]) / h, s0 = a === p ? 0 : (a[j] - p[j]) / (a[0] - p[0]), s1 = b === n ? 0 : (n[j] - b[j]) / (n[0] - b[0]), m0 = s0 * sl <= 0 ? 0 : (2 * s0 * sl) / (s0 + sl), m1 = s1 * sl <= 0 ? 0 : (2 * s1 * sl) / (s1 + sl);
    V[j - 1] = (2 * u3 - 3 * u2 + 1) * a[j] + (u3 - 2 * u2 + u) * h * m0 + (3 * u2 - 2 * u3) * b[j] + (u3 - u2) * h * m1;
  }
  return V;
}

// ---- picture: scene (light values) -> painter's filter and grade in one pass
const PAINTED = `varying vec2 u;uniform sampler2D a;uniform vec2 px;uniform float t,vig,sat,plain;uniform vec4 sr[6];uniform vec3 sk[6];uniform float asp;
float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
void main(){vec3 best;
if(plain>.5)best=sqrt(max(texture2D(a,u).rgb,0.));else{
// each point takes the calmest of four neighbouring patches, which leaves flat dabs with clean edges, like gouache
float bv=1e9;best=vec3(0.);for(int k=0;k<4;k++){vec2 s=vec2(k==0||k==3?-1.:1.,k<2?-1.:1.);vec3 m=vec3(0.),q=vec3(0.);
for(int i=0;i<2;i++)for(int j=0;j<2;j++){vec3 c=sqrt(max(texture2D(a,u+(vec2(float(i),float(j))*2.+.5)*s*px).rgb,0.));m+=c;q+=c*c;}
m*=.25;q=abs(q*.25-m*m);float v=q.r+q.g+q.b;if(v<bv){bv=v;best=m;}}
// a little of the plain picture back in, or slanted edges turn into stairs
best=mix(best,sqrt(max(texture2D(a,u).rgb,0.)),.34);}
vec3 c=best*best;
// the brightest paint is held back softly just behind the lettering, so the words are always readable and the picture stays a picture
vec2 w=vec2(u.x*asp,1.-u.y);for(int i=0;i<6;i++)if(sk[i].x>.01){float m=sk[i].x*(1.-smoothstep(0.,1.,length(max(abs(w-sr[i].xy)-sr[i].zw,0.))/sk[i].y)),l=max(dot(c,vec3(.2126,.7152,.0722)),.0001);c*=mix(1.,sk[i].z*(1.-exp(-l/sk[i].z))/l,m);}
vec3 o=max(c-.75,0.);c=min(c,vec3(.75))+.25*o/(o+.25);
c=mix(c*12.92,1.055*pow(max(c,vec3(.0001)),vec3(1./2.4))-.055,step(.0031308,c));
float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat);
vec2 d=u-.5;c*=1.-vig*smoothstep(.3,.95,length(d*vec2(1.,.85)));
vec2 g=floor(gl_FragCoord.xy*.5);c*=1.+.03*(h(vec2(g.x*.13+floor(g.y*.5),g.y))-.5)+.022*(h(g+fract(t)*91.)-.5);gl_FragColor=vec4(c,1.);}`;

const breath = () => new Promise((r) => setTimeout(r));
export async function makeWorld(canvas, data, { lite = false, fixed = false, rest = breath } = {}) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true;
  R.shadowMap.type = THREE.PCFShadowMap;
  R.shadowMap.autoUpdate = false;
  R.toneMapping = THREE.NoToneMapping;
  R.info.autoReset = false;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, 0.06, 900), k = blank(), sd = v3(0, 1, 0), last = v3(9, 9, 9), eye = v3(0, 0, 0), aim = v3(0, 0, 0);
  scene.fog = new THREE.Fog('#fff', 20, 200);
  const sky = dome(), hemi = new THREE.HemisphereLight('#fff', '#888', 1), sun = new THREE.DirectionalLight('#fff', 1), sc = sun.shadow.camera;
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(lite ? 1024 : 2048);
  sc.left = sc.bottom = -7;
  sc.right = sc.top = 7;
  sc.near = 1;
  sc.far = 70;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sky, hemi, sun, sun.target);
  await rest();
  const near = await bengal(lite, rest), all = await land(lite, data, rest), stone = makeStone(), motes = air(lite ? 170 : 420);
  stone.rotation.y = 0.3;
  scene.add(near, all, stone, motes);
  await rest();

  // the marks police chalk round a place on the road: only ever where it was, never what happened
  const ct = tex(1400, 700, () => {}), chalk = mesh(new THREE.PlaneGeometry(5.6, 2.8), mat('#fff', { map: ct, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), [-0.2, 0.05, -3.35], [-Math.PI / 2, 0, Math.PI]);
  chalk.receiveShadow = true;
  scene.add(chalk);
  const MARKS = [[230, 250, '7 MARCH', 0.16], [660, 300, '8 MARCH', -0.1], [1100, 250, '19 APRIL', 0.2]];
  let ck = '';
  const drawChalk = (U) => {
    const key0 = U.map((x) => Math.round(x * 50)).join();
    chalk.visible = U.some((x) => x > 0);
    if (key0 === ck) return;
    ck = key0;
    ct.redraw((g) => MARKS.forEach(([x, y, s, a], i) => {
      const u = U[i];
      if (u <= 0) return;
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.globalAlpha = 0.75;
      stroke(g, 40, -330, 0, 60, 26, '#1c1b17', clamp(u * 2.6), 5 + i);
      const r = clamp(u * 2 - 0.55);
      g.strokeStyle = '#eef0e6';
      g.lineCap = 'round';
      for (let p = 0; p < 3 && r > 0; p++) {
        g.lineWidth = 6 - p;
        g.globalAlpha = 0.85 - 0.2 * p;
        g.beginPath();
        for (let q = 0; q <= 40 * r; q++) {
          const an = -1.4 + (q / 40) * 6.6;
          g.lineTo(Math.cos(an) * (118 + p * 4 + 7 * rnd(q + i)), 70 + Math.sin(an) * (84 + p * 3 + 6 * rnd(q + 9 + i)));
        }
        g.stroke();
      }
      g.globalAlpha = 1;
      g.fillStyle = '#eef0e6';
      g.textAlign = 'center';
      g.beginPath();
      g.rect(-180, 160, 360 * clamp(u * 2 - 1), 190);
      g.clip();
      g.font = `400 66px ${PAINT}`;
      g.fillText(s, 0, 228);
      g.font = `400 50px ${PAINT}`;
      g.fillText('2015', 0, 286);
      g.restore();
    }));
  };
  // who goes past
  const who = { sari: person({ cloth: 'sari', c: '#b0392c', c2: '#7d2a2c', top: '#33594c', shoe: '#8d4a38' }), lungi: person({ cloth: 'lungi', c: '#7d8f4e', shoe: '#3f6c7a' }), visitor: person({ c: '#4a4f49', top: '#7f9a9c', shoe: '#3a2f28', boot: true, bag: true }), cycle: bicycle(), lorry: lorry() };
  const movers = Object.values(who);
  scene.add(...movers);
  await rest();

  // ---- quality: start as sharp as the screen allows, and step down while frames come late
  const qs = new THREE.Scene(), qc = new THREE.Camera();
  let W = 1, H = 1, ratio = 1, level = 0, tall = false, slow = 0, seen = 0, dirty = true;
  const LEVELS = lite ? [[1.5, 0], [1.2, 0], [1, 0], [0.8, 1]] : [[1.75, 4], [1.4, 4], [1.15, 2], [1, 0], [0.8, 0]].map(([r, s]) => [r, 0, s]);
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: lite ? 2 : 4 });
  const paint = new THREE.ShaderMaterial({ uniforms: { a: { value: rt.texture }, px: { value: new THREE.Vector2() }, t: { value: 0 }, vig: { value: 0.3 }, sat: { value: 1 }, plain: { value: 0 }, asp: { value: 1.6 }, sr: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, sk: { value: Array.from({ length: 6 }, () => new THREE.Vector3(0, 0.1, 0.13)) } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: PAINTED });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), paint);
  quad.frustumCulled = false;
  qs.add(quad);
  const apply = () => {
    const [r, plain] = LEVELS[level];
    ratio = Math.min(devicePixelRatio || 1, r);
    if (r < 1) ratio = r;
    const w = Math.round(W * ratio), h = Math.round(H * ratio);
    R.setSize(w, h, false);
    rt.setSize(w, h);
    paint.uniforms.plain.value = plain;
    const b = Math.max(1, (0.72 * h) / 900);
    paint.uniforms.px.value.set(b / w, b / h);
    dirty = true;
  };
  const resize = (w, h) => {
    W = w;
    H = h;
    tall = w / h < 0.85;
    cam.aspect = w / h;
    paint.uniforms.asp.value = w / h;
    apply();
  };
  // where the lettering stands: [left, top, width, height] in page pixels, how strongly (0 to 1), how soft the edge, how bright it may get
  const shade = (i, [x, y, w, h], much, soft, lim) => {
    paint.uniforms.sr.value[i].set((x + w / 2) / H, (y + h / 2) / H, w / 2 / H, h / 2 / H);
    paint.uniforms.sk.value[i].set(much, soft / H, lim);
  };
  // ms: how long the last frame took, as the screen saw it
  const pace = (ms) => {
    if (fixed || ms > 1000) return; // a gap that long is a hidden tab, not a slow machine
    ms = Math.min(ms, 120);
    seen++;
    if (seen < 20) return;
    slow = slow * 0.95 + ms * 0.05;
    if (seen > 60 && slow > 21.5 && level < LEVELS.length - 1) {
      level++;
      seen = 0;
      slow = 0;
      apply();
    }
  };

  // ---- one frame
  const fwd = v3(0, 0, 0), HP = v3(0, 0, 0);
  const state = { alt: 0, day: 0, calls: 0, triangles: 0 };
  function draw(c, t, dt, mx = 0, my = 0) {
    const day = dayAt(c), K = KEYS[tall ? 'tall' : 'wide'], T = TOP[tall ? 'tall' : 'wide'];
    run(k, SKIES, c);
    // the camera
    const end = c >= 7, p = end ? key(LAST[tall ? 'tall' : 'wide'], c) : key(K, Math.min(c, 4.75)), up = end ? 0 : ss(c, 4.78, 5.42);
    eye.set(p[0], p[1], p[2]);
    aim.set(p[3], p[4], p[5]);
    let fov = p[6], sx = p[7], sy = p[8], alt = eye.y;
    if (up > 0) {
      // altitude grows by the same factor in every step, so the climb feels even from a hand's height to a kilometre
      alt = p[1] * Math.pow(T.h / p[1], up);
      const w = soft(clamp(up * 1.6)), a0 = Math.atan2(aim.y - eye.y, Math.hypot(aim.x - eye.x, aim.z - eye.z)), y0 = Math.atan2(aim.z - eye.z, -(aim.x - eye.x)), pitch = mix(a0, T.pitch, w), yaw = mix(y0, T.yaw, w), glide = ss(c, 5.3, 6);
      eye.set(p[0] + (alt - p[1]) * (T.back + 0.06 * glide), alt, p[2] + (alt - p[1]) * (T.side + 0.05 * glide));
      fwd.set(-Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), Math.sin(yaw) * Math.cos(pitch));
      aim.copy(eye).add(fwd);
      fov = mix(fov, T.fov, w);
      sx = mix(sx, T.sx, w);
      sy = mix(sy, T.sy, w);
    }
    // the eye drifts a little by itself, and leans a little toward the pointer
    const sway = Math.max(0.05, alt * 0.02);
    eye.z += sway * (mx * 0.9 + 0.25 * Math.sin(t * 0.31));
    eye.y += sway * (my * 0.4 + 0.12 * Math.sin(t * 0.43 + 1));
    if (up > 0) aim.set(eye.x + fwd.x, eye.y + fwd.y - my * 0.004, eye.z + fwd.z + mx * 0.01);
    cam.position.copy(eye);
    cam.lookAt(aim);
    cam.fov = fov;
    cam.near = Math.max(0.06, alt * 0.03);
    cam.far = Math.max(900, alt * 30);
    cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8] = -sx;
    cam.projectionMatrix.elements[9] = -sy;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.updateMatrixWorld(true);

    // light and weather
    sunAt(k, sd);
    sun.position.copy(sd).multiplyScalar(34);
    sun.color.copy(k.sun);
    sun.intensity = k.si;
    hemi.color.copy(k.hs);
    hemi.groundColor.copy(k.hg);
    hemi.intensity = k.hi;
    const u = sky.material.uniforms;
    for (const n of ['top', 'mid', 'bot', 'cc', 'cs', 'dc', 'fog']) u[n].value.copy(k[n]);
    for (const n of ['cloud', 'disc', 'night']) u[n].value = k[n];
    u.sd.value.copy(sd);
    u.drift.value = t * 0.002 + c * 0.05;
    u.hill.value = ss(alt, 20, 200);
    scene.fog.color.copy(k.fog);
    scene.fog.near = k.fn + alt * 3;
    scene.fog.far = k.ff + alt * 25;
    near.visible = alt < 250;
    near.scale.y = 1 - 0.98 * ss(alt, 90, 250); // seen from high up, the first field settles into the land
    if (near.visible) near.set(k, t, eye);
    all.set(k, alt, sd, (3.4 * 2 * Math.tan((fov * Math.PI) / 360)) / H, t);

    // the stone, its count, and its light
    const rise = c > 4.86, size = Math.max(1, (alt / T.h) * 50);
    // the strokes are the crashes that killed or badly hurt somebody here: the five the official rule waits for
    const n = rise ? D.serious.filter((d) => d <= day).length : seg(c, 1.96, 2.06) + seg(c, 3.32, 3.38) + seg(c, 3.885, 3.905) + seg(c, 3.965, 3.985) + seg(c, 4.18, 4.26);
    // the light flashes from 19 April 2015, and burns steadily from 19 July
    const on = rise ? (day >= D.light ? 1 : 0) : ss(c, 2.1, 2.24), light = on * mix(0.1 + 0.9 * flash(t), 1, rise ? (day >= D.july ? 1 : 0) : ss(c, 3.3, 3.36));
    if (size > 1) {
      at(HERO, mix(0, all.edge(), ss(alt, 22, 160)), HP);
      stone.position.copy(HP);
    } else stone.position.set(0, 0, 0);
    stone.scale.setScalar(size);
    stone.visible = up < 0.999;
    stone.paint(n, rise ? 0 : ss(c, 2.1, 2.3), light, k.night);
    drawChalk([seg(c, 1.13, 1.2), seg(c, 1.42, 1.49), seg(c, 1.72, 1.8)].map((x) => (c > 2.4 ? 0 : x)));
    all.show(c < 4.9 ? -1 : day, t, dt, cam.position, stone.visible);
    motes.set(k, t, eye, alt);

    // people pass; nobody stops
    for (const o of movers) o.visible = false;
    let moving = false;
    const walk = !end && c < 1.02 || (c > 3.5 && c < 3.82), ride = walk || (c > 2.06 && c < 3.3);
    if (ride) {
      const a = (t * 1.15) % 30, b = (t * 3.4 + 9) % 74, l = (t * 13 + 40) % 420;
      if (walk && a < 24) (who.sari.visible = true), who.sari.position.set(-13 + a, 0, -1.0), (who.sari.rotation.y = 0), who.sari.walk((a / 1.3) * 6.283, 1), (moving = Math.abs(a - 13) < 7);
      if (b < 60) (who.cycle.visible = true), who.cycle.position.set(6 - b, 0.03, -2.6), (who.cycle.rotation.y = Math.PI), who.cycle.roll(b), (moving ||= b < 13);
      if (l < 180) (who.lorry.visible = true), who.lorry.position.set(8 - l, 0.03, -6.9), (who.lorry.rotation.y = Math.PI), (moving ||= l < 16);
    }
    if (end) {
      // down on the heels beside the stone, reading it
      const v = who.visitor;
      v.visible = true;
      v.position.set(-0.28, 0, 0.8);
      v.rotation.y = 1.3;
      v.crouch(1, 0.25 + 0.1 * Math.sin(t * 0.6));
      moving = true;
    }
    // the shadow map is only redrawn when the sun has moved or somebody near the stone has
    if (alt < 30 && (moving || dirty || last.distanceToSquared(sd) > 1.6e-5)) {
      R.shadowMap.needsUpdate = true;
      last.copy(sd);
      dirty = false;
    }
    R.info.reset();
    R.setRenderTarget(rt);
    R.render(scene, cam);
    const q = paint.uniforms;
    q.t.value = fixed ? 0 : t % 7;
    q.vig.value = mix(0.26, 0.46, k.night);
    q.sat.value = c > 3.3 && c < 4.05 ? 0.82 : 1;
    R.setRenderTarget(null);
    R.render(qs, qc);
    if (all.sparks.visible) {
      R.autoClear = false;
      R.render(all.sparks, cam);
      R.autoClear = true;
    }
    state.alt = alt;
    state.day = day;
    state.calls = R.info.render.calls;
    state.triangles = R.info.render.triangles;
    return state;
  }
  // compile everything before the first picture is shown, so nothing stutters on the way
  const ready = async () => {
    const was = [];
    scene.traverse((o) => was.push([o, o.visible]));
    scene.traverse((o) => (o.visible = o.visible || !o.isSkinnedMesh));
    for (const m of movers) m.visible = true;
    if (R.compileAsync) await R.compileAsync(scene, cam);
    for (const [o, v] of was) o.visible = v;
  };
  const at2 = v3(0, 0, 0);
  return { R, draw, shade, resize, pace, ready, state, info: () => ({ level, ratio, textures: R.info.memory.textures, geometries: R.info.memory.geometries, programs: R.info.programs.length, ...state }), project: (x, y, z) => ((at2.set(x, y, z).project(cam)), [(at2.x * 0.5 + 0.5) * W, (0.5 - at2.y * 0.5) * H]), blend };
}
