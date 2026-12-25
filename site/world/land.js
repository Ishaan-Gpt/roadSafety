// All 123 kilometres. Close to the ground this is only the fields around the stone. As the camera climbs, the same land goes on
// being painted further out, until the whole road runs to the horizon with a small stone at every place the engine lit.
// The places are true to the kilometre. The bends are drawn by hand.
import { THREE, C, clamp, mix, ss, rnd, inst, vary, fuse, box, cyl, out } from './lib.js';
import { smallStone, flash } from './stone.js';
import { lump } from './bengal.js';

export const KM = 48, HERO = 497.75; // drawn metres per real kilometre, and the kilometre that sits at 0,0,0
const S0 = (HERO - 521.12) * KM, S1 = (HERO - 398.24) * KM, STEP = 8, FROM = S0 - 900, TO = S1 + 1700;

// The line of the road: straight at the stone, then long bends either way. It runs toward -x, down the kilometres, into the sunset.
const N = Math.ceil((TO - FROM) / STEP) + 1, PX = new Float32Array(N), PZ = new Float32Array(N), I0 = Math.round(-FROM / STEP);
const heading = (s) => (s > 0 ? ss(s, 150, 460) * 1.16 * Math.cos(Math.max(0, s - 400) / 720) : ss(-s, 90, 480) * 0.85 * Math.sin((-s - 90) / 520));
for (let d of [1, -1]) {
  let x = 0, z = 0;
  for (let i = I0; i >= 0 && i < N; i += d) {
    PX[i] = x;
    PZ[i] = z;
    const h = heading((i - I0) * STEP + (d * STEP) / 2);
    x -= Math.cos(h) * STEP * d;
    z += Math.sin(h) * STEP * d;
  }
}
// a place on the road: kilometre, and metres to its left (the field side) as you go down the kilometres
export function at(km, off, o) {
  const f = clamp(((HERO - km) * KM - FROM) / STEP, 1, N - 2.001), i = Math.floor(f), u = f - i, x = mix(PX[i], PX[i + 1], u), z = mix(PZ[i], PZ[i + 1], u);
  let tx = PX[i + 1] - PX[i], tz = PZ[i + 1] - PZ[i];
  const l = Math.hypot(tx, tz);
  tx /= l;
  tz /= l;
  // left of travel, when travel is along -x, is +z
  return o.set(x + tz * off, 0, z - tx * off);
}

const LANDV = 'varying vec2 vL;\n', FN = `
float H(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// one patchwork: rows of plots, some cut in two. x: which plot, y: metres to its edge, z: metres across it
vec4 plots(vec2 p,vec2 z,float a,float w){float c=cos(a),s=sin(a);p=mat2(c,-s,s,c)*p;p+=w*vec2(sin(p.y*.8/z.y)+.4*sin(p.y*2.3/z.y),sin(p.x*.6/z.x)+.4*sin(p.x*1.9/z.x));
vec2 q=p/z;float r=floor(q.y);q.x+=H(vec2(r,7.))*3.;vec2 i=floor(q),f=fract(q);if(H(i+5.)>.55){f.x*=2.;i.x+=floor(f.x)*.5;f.x=fract(f.x);z.x*=.5;}
vec2 e=min(f,1.-f)*z;return vec4(H(i+3.1),min(e.x,e.y),f.y*z.y,H(i+9.7));}
vec3 plot(vec4 q,vec3 crop,float straw,float edge,float fade,out float wet){float r=q.x;vec3 gold=vec3(.52,.36,.13),earth=vec3(.33,.135,.075),dark=crop*vec3(.42,.6,.5);
vec3 c=r<.3?crop*.8:r<.52?crop*1.15:r<.68?mix(crop,gold,.75):r<.84?dark:r<.95?mix(earth,crop,.15):crop;c=mix(c,mix(gold,earth,r*.7),straw*step(r,.95)*.8);
c*=1.+.1*(q.w-.5)+.07*sin(q.z*6.2832/(edge*5.))*fade;wet=step(.95,r)*step(.8,q.w);return mix(mix(vec3(.2,.13,.065),c,.35),c,mix(1.,smoothstep(edge*.5,edge,q.y),fade));}`;

export async function land(lite, data, rest) {
  const G = new THREE.Group(), U = { alt: { value: 0 }, crop: { value: new THREE.Color() }, straw: { value: 0 }, wat: { value: new THREE.Color() }, glint: { value: new THREE.Color() }, wet: { value: 0 }, sd: { value: new THREE.Vector3() }, wide: { value: 1 }, lime: { value: 0 } };

  // the ground, one sheet with everything painted by its shader: plots near and far, ponds, and the river that keeps the road company
  const gm = new THREE.MeshLambertMaterial({ color: '#fff' });
  gm.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = LANDV + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=vec2(position.x,-position.y)+vec2(modelMatrix[3][0],modelMatrix[3][2]);');
    s.fragmentShader = `${LANDV}uniform float alt,straw,wet;uniform vec3 crop,wat,glint,sd;${FN}\n` + s.fragmentShader
      .replace('#include <color_fragment>', `
      float k=smoothstep(26.,170.,alt),w1=0.,w2=0.;vec3 a=vec3(0.),b=vec3(0.);float px=length(fwidth(vL));
      if(k<1.){vec4 q=plots(vL,vec2(34.,17.),.08,2.2);a=plot(q,crop,straw,.7,clamp(1.6-px*.35,0.,1.),w1);w1=step(.3,q.x)*smoothstep(.35,.8,q.y)*.92;}
      if(k>0.)b=plot(plots(vL,vec2(230.,104.),.21,26.),crop,straw,5.,clamp(1.5-px*.05,0.,1.),w2);
      diffuseColor.rgb=mix(a,b,k);float w=mix(w1*wet,w2*smoothstep(6.,12.,plots(vL,vec2(230.,104.),.21,26.).y),k);
      float rz=1950.+330.*sin(vL.x*.0011+.4)+110.*sin(vL.x*.0027),rw=130.+50.*sin(vL.x*.0013+1.),rd=abs(vL.y-rz+18.*sin(vL.x*.011)),rv=k*smoothstep(rw+6.,rw-6.,rd);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.38,.25),k*smoothstep(rw+70.,rw+8.,rd)*.8);w=max(w,rv*(1.-smoothstep(.1,.75,sin(vL.x*.012+vL.y*.03)*sin(vL.y*.021+vL.x*.004))*.75));
      diffuseColor.rgb*=1.-w;`)
      .replace('#include <emissivemap_fragment>', `vec3 V=normalize(vec3(vL.x,-.42,vL.y)-cameraPosition);V.y=-V.y;V.xz+=.02*vec2(sin(vL.y*.5+vL.x*.2),sin(vL.x*.31));
      float g=max(0.,dot(normalize(V),sd));totalEmissiveRadiance+=w*(wat*(.24+.72*smoothstep(.42,.0,V.y))+glint*(.35*pow(g,18.)+.9*pow(g,240.)));`);
  };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(44000, 44000, 1, 1).translate(-2600, 0, 0), gm);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.42;
  G.add(ground);
  await rest();

  // the road from above: laterite shoulders, tar, a lime line down each side
  const pos = [], side = [], ix = [], P = new THREE.Vector3(), far = new THREE.Group();
  for (let i = 1; i < N - 1; i += 2) {
    const tx = PX[i + 1] - PX[i], tz = PZ[i + 1] - PZ[i], l = Math.hypot(tx, tz);
    for (const d of [-1, 1]) {
      pos.push(PX[i], 0, PZ[i]);
      side.push((-tz / l) * d, (tx / l) * d, d);
    }
    const k = pos.length / 3 - 2;
    if (k) ix.push(k - 2, k, k - 1, k - 1, k, k + 1);
  }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  rg.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  rg.setAttribute('side', new THREE.Float32BufferAttribute(side, 3));
  rg.setIndex(ix);
  const rm = new THREE.MeshLambertMaterial({ color: '#fff', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 });
  rm.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'attribute vec3 side;varying float vS;varying vec3 vR;uniform float wide;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=side.z;transformed.xz+=side.xy*wide;vR=transformed;');
    s.fragmentShader = 'varying float vS;varying vec3 vR;uniform vec3 sd,glint,wat;uniform float alt;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `vec3 V=normalize(vR-cameraPosition);V.y=-V.y;float sh=smoothstep(60.,500.,alt)*smoothstep(.58,.5,abs(vS));totalEmissiveRadiance+=sh*(wat*.16+glint*.3*pow(max(0.,dot(V,sd)),5.));`).replace('#include <color_fragment>', `float q=abs(vS),aa=fwidth(vS)*1.2;
      diffuseColor.rgb=mix(vec3(.085,.083,.076),vec3(.42,.17,.09),smoothstep(.70-aa,.70+aa,q));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.76,.66),smoothstep(.55-aa,.57,q)*smoothstep(.68+aa,.66,q));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.4,.36,.22),smoothstep(.07+aa,.05,q));`);
  };
  const ribbon = new THREE.Mesh(rg, rm);
  ribbon.position.set(0, 0.6, -9.2); // the stone stands on the field side, the road's middle is nine metres away
  ribbon.frustumCulled = false;
  far.add(ribbon);
  G.add(far);
  await rest();

  // groves, palms and villages along the way, sized for the long view
  const grove = [], roofs = [], walls = [], trunks = [], crowns = [], clear = (x, z, m) => {
    if (Math.hypot(x, z) < 330) return false;
    const rz = 1950 + 330 * Math.sin(x * 0.0011 + 0.4) + 110 * Math.sin(x * 0.0027);
    if (Math.abs(z - rz) < 290) return false;
    for (let i = 0; i < N; i += 5) if (Math.abs(PX[i] - x) < m && Math.abs(PZ[i] - 9 - z) < m) return false;
    return true;
  };
  const NG = lite ? 420 : 1050;
  for (let i = 0; i < NG; i++) {
    const c = Math.floor(i / 5), u = rnd(c * 3.7), side0 = rnd(c + 41) > 0.5 ? 1 : -1, j = Math.min(N - 2, Math.floor((u ** 1.15) * (N - 2))), away = side0 * (95 + 1500 * rnd(c + 8) ** 2.1), x = PX[j] + (rnd(i + 3) - 0.5) * 190, z = PZ[j] + away + (rnd(i + 6) - 0.5) * 130;
    if (!clear(x, z, 62)) continue;
    const q = 11 + 17 * rnd(i + 2);
    grove.push({ p: [x, q * 0.5, z], s: [q * 1.25, q, q * 1.15], r: [0, i, 0], c: vary(i % 9 ? '#4f7040' : '#7a7a44', i, 0.22) });
  }
  for (let v = 0; v < (lite ? 16 : 30); v++) {
    const j = Math.floor(N * (0.08 + 0.86 * rnd(v * 5.1))), sd = v % 2 ? 1 : -1, cx = PX[j], cz = PZ[j] + sd * (110 + 110 * rnd(v + 2));
    for (let i = 0; i < 9; i++) {
      const x = cx + (rnd(v * 20 + i) - 0.5) * 210, z = cz + (rnd(v * 20 + i + 7) - 0.5) * 110, a = rnd(v + i) * 3;
      if (!clear(x, z, 46)) continue;
      walls.push({ p: [x, 4, z], s: [15, 9, 11], r: [0, a, 0], c: vary('#c79a74', i + v, 0.2) });
      roofs.push({ p: [x, 12, z], s: [10.4, 8, 8.4], r: [0, a + Math.PI / 4, 0], c: vary(rnd(i + v * 3) > 0.7 ? '#a5563c' : '#a68b58', i * v, 0.2) });
    }
  }
  for (let i = 0; i < (lite ? 60 : 170); i++) {
    const j = Math.floor(rnd(i + 900) * (N - 2)), x = PX[j] + (rnd(i) - 0.5) * 100, z = PZ[j] + (rnd(i + 5) > 0.5 ? 1 : -1) * (70 + 260 * rnd(i + 31) ** 2);
    if (!clear(x, z, 44)) continue;
    const h = 30 + 22 * rnd(i + 77);
    trunks.push({ p: [x, h / 2, z], s: [1.1, h, 1.1], c: '#5b4c3e' });
    crowns.push({ p: [x, h, z], s: [8.5, 6, 8.5], r: [0, i, 0], c: vary('#54723a', i, 0.2) });
  }
  const L0 = lump(4, 1, 0.34), white = new THREE.MeshLambertMaterial({ color: '#fff' });
  far.add(inst(L0, white, grove), inst(box(1, 1, 1), white, walls), inst(new THREE.CylinderGeometry(0.12, 1, 1, 4), white, roofs), inst(cyl(1, 1.2, 1, 5), white, trunks), inst(lump(9, 0, 0.5), white, crowns));
  // the kilns, whose smoke stands over the plain on a still evening
  const kiln = [];
  for (const [km, off] of [[470, 300], [452, -330], [428, 260], [410, -280]]) {
    at(km, off, P);
    kiln.push([cyl(3, 6, 95, 8), '#9a4c36', [P.x, 46, P.z]], [box(62, 9, 36), '#a9614a', [P.x + 26, 4, P.z]]);
  }
  far.add(fuse(kiln));
  await rest();

  // ---- the stones and their lamps
  const nA = 64, nB = 108, SIZE = 40, geoA = smallStone(C.lime, C.yellow), geoB = smallStone('#141412', '#e9ede4'), lamp = new THREE.InstancedBufferAttribute(new Float32Array(nA), 1).setUsage(THREE.DynamicDrawUsage);
  geoA.setAttribute('lamp', lamp);
  const mA = new THREE.MeshLambertMaterial({ color: '#fff', vertexColors: true });
  mA.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute float cap,lamp;varying float vK;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=cap*lamp;');
    s.fragmentShader = 'varying float vK;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', 'float vk=min(vK,1.);diffuseColor.rgb*=1.-.8*vk;totalEmissiveRadiance+=vec3(1.,.36,.012)*vK;');
  };
  const A = new THREE.InstancedMesh(geoA, mA, nA), B = new THREE.InstancedMesh(geoB, new THREE.MeshLambertMaterial({ color: '#fff', vertexColors: true, emissive: '#10100f' }), nB);
  // every lamp's halo in the air, its light on the ground, and the lime ring painted round an official black spot
  const quad = (n, vert, frag, blend, depthTest = true) => {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2);
    g.setIndex(q.index);
    g.setAttribute('position', q.attributes.position);
    const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage), b = new THREE.InstancedBufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('at', a);
    g.setAttribute('on', b);
    g.instanceCount = n;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest, blending: blend, uniforms: { px: { value: 1 }, bright: { value: 1 } }, vertexShader: `attribute vec4 at;attribute float on;varying vec2 q;varying float k;uniform float px;void main(){q=position.xy;k=on;${vert}}`, fragmentShader: `varying vec2 q;varying float k;uniform float bright;void main(){${frag}}` }));
    m.frustumCulled = false;
    m.renderOrder = 5;
    return Object.assign(m, { a, b });
  };
  const halo = quad(nA, 'vec4 v=viewMatrix*vec4(at.xyz,1.);float s=max(at.w,px*-v.z);v.xy+=position.xy*s;gl_Position=projectionMatrix*v;', 'float d=length(q),c=exp(-d*d*42.)*1.5+exp(-d*d*9.)*.42+.1*pow(max(0.,1.-d),2.);gl_FragColor=vec4(mix(vec3(1.,.33,.01),vec3(1.,.74,.36),smoothstep(.5,1.6,c))*c*k*bright,1.);', THREE.AdditiveBlending, false);
  const pool = quad(nA, 'gl_Position=projectionMatrix*viewMatrix*vec4(at.x+position.x*at.w,2.,at.z+position.y*at.w,1.);', 'float d=length(q);gl_FragColor=vec4(vec3(1.,.36,.04)*pow(max(0.,1.-d),2.2)*k*bright*.62,1.);', THREE.AdditiveBlending);
  const ring = quad(nB, 'gl_Position=projectionMatrix*viewMatrix*vec4(at.x+position.x*at.w,1.6,at.z+position.y*at.w,1.);', 'float d=length(q),f=fwidth(d),w=max(.13,f*1.2);float rim=smoothstep(w,w*.45,abs(d-.82)),disc=smoothstep(.82+f,.82,d);gl_FragColor=vec4(mix(vec3(.006),vec3(.8,.82,.74)*bright,rim),max(rim,disc*.94)*k);', THREE.NormalBlending);
  for (const o of [A, B]) (o.frustumCulled = false), (o.receiveShadow = false), o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  far.add(ring, pool, A, B, halo);

  // which kilometre each lamp stands at: first the real road, then the three scattered ones
  const vA = new Float32Array(nA), vB = new Float32Array(nB), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3(), F = new THREE.Vector3();
  G.lights = { on: 0 };
  G.edge = () => U.wide.value + 2.8; // how far to the left of the road's own line a stone stands
  // day: how much of the record has been read. t: seconds. dt: 0 snaps. cam: for turning the stones' faces
  G.show = (day, t, dt, cam, hero) => {
    const pull = dt > 0 ? 1 - Math.exp(-dt * 5) : 1;
    let on = 0;
    for (let i = 0; i < nA; i++) {
      const l = data.lights[i], want = l && day >= l[1] ? 1 : 0;
      vA[i] += (want - vA[i]) * pull;
      const u = vA[i], fixed = l && l[2] !== null && day >= l[2], s = (l && Math.abs(l[0] - HERO) < 1e-3 ? 1.45 : 1) * SIZE * out(clamp(u * 1.1)) * (l ? 1 : 0);
      if (want) on++;
      if (l) at(l[0], U.wide.value + 2.8, P);
      const k = u * (fixed ? 1.12 : 0.24 + 0.76 * flash(t + i * 0.37)) * (1 + 2.2 * u * (1 - u));
      const mine = l && Math.abs(l[0] - HERO) < 1e-3 && hero; // the first stone still stands here itself
      M.compose(P, Q.setFromAxisAngle(Y, Math.atan2(-(cam.z - P.z), cam.x - P.x) * 0.8), S.setScalar(mine ? 0.0001 : Math.max(0.0001, s)));
      A.setMatrixAt(i, M);
      lamp.setX(i, k);
      halo.a.setXYZW(i, P.x, s * 0.84, P.z, SIZE * (fixed ? 1.75 : 1.35));
      halo.b.setX(i, mine ? 0 : l ? k : 0);
      pool.a.setXYZW(i, P.x, 0, P.z, SIZE * (fixed ? 3.4 : 2.5));
      pool.b.setX(i, l ? k : 0);
    }
    for (let i = 0; i < nB; i++) {
      const b = data.black[i], want = b && day >= b[1] ? 1 : 0;
      vB[i] += (want - vB[i]) * pull;
      if (b) at(b[0], -U.wide.value - 34, F);
      const s = SIZE * 0.86 * out(clamp(vB[i])) * (b ? 1 : 0);
      M.compose(F, Q.setFromAxisAngle(Y, Math.atan2(-(cam.z - F.z), cam.x - F.x) * 0.8), S.setScalar(Math.max(0.0001, s)));
      B.setMatrixAt(i, M);
      ring.a.setXYZW(i, F.x, 0, F.z, SIZE * 0.78 * out(clamp(vB[i])));
      ring.b.setX(i, b ? vB[i] : 0);
    }
    for (const o of [A.instanceMatrix, B.instanceMatrix, lamp, halo.a, halo.b, pool.a, pool.b, ring.a, ring.b]) o.needsUpdate = true;
    G.lights.on = on;
  };
  // k: the sky's numbers; alt: how high the camera is
  G.set = (k, alt, sd, px) => {
    U.alt.value = alt;
    U.crop.value.copy(k.crop).multiplyScalar(0.95);
    U.straw.value = k.straw;
    U.wat.value.copy(k.mid).lerp(k.bot, 0.55);
    U.glint.value.copy(k.dc).multiplyScalar(k.disc);
    U.wet.value = ss(k.water, 0.4, 0.78);
    U.sd.value.copy(sd);
    U.wide.value = mix(10.6, 21, ss(alt, 60, 700));
    far.visible = alt > 20;
    halo.material.uniforms.px.value = px;
    halo.material.uniforms.bright.value = mix(0.75, 1.1, k.night);
    pool.material.uniforms.bright.value = mix(0.45, 1, k.night);
    ring.material.uniforms.bright.value = mix(0.95, 0.7, k.night);
  };
  return G;
}
