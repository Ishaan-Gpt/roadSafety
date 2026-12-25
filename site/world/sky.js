// Hour, season and weather as numbers, so a year can pass around the stone while a finger moves a few centimetres.
import { THREE, clamp, mix, rnd, tex, v3 } from './lib.js';

// az: where the sun stands (0 = down the road behind the stone, positive = field side), el: its height, fn and ff: the haze
const day = {
  az: 0.9, el: 0.8, sun: '#fff0cf', si: 2.5, hs: '#cfdfd6', hg: '#a88262', hi: 1.35, top: '#5f9092', mid: '#9fbdb0', bot: '#dfe0c8',
  cloud: 0.4, cc: '#f1f1e6', cs: '#8fa79f', fog: '#c9d2c0', fn: 26, ff: 190, crop: '#86ad48', cropH: 1, water: 0, straw: 0, palash: 0, kash: 0, wet: 0, rain: 0, night: 0, disc: 0.6, dc: '#fff6dc',
};
const RAW = {
  // the sun has just come up behind the reader and lights the face of the stone, as it does here: the road runs west
  dawn: { ...day, az: 2.62, el: 0.2, sun: '#ffc27a', si: 4.3, hs: '#b4cbd2', hg: '#a4745a', hi: 1.15, top: '#3f7f94', mid: '#93bdbd', bot: '#ffd3a6', cc: '#ffdcb6', cs: '#8fa6ac', fog: '#e8cba6', fn: 14, ff: 160, cloud: 0.44, palash: 1, disc: 0, crop: '#93b74a' },
  march: { ...day, az: 2.0, el: 0.62, palash: 1 },
  april: { ...day, el: 1.12, az: 0.5, si: 2.8, crop: '#94b04a', top: '#6b9290', mid: '#adc0ab', bot: '#e8e0c2', sun: '#fff6df', palash: 0.35 },
  noche: { ...day, az: 1.0, el: 0.8, sun: '#b9d6cc', si: 1.0, hs: '#6f918c', hg: '#363c36', hi: 0.8, top: '#0f1d1f', mid: '#1f3534', bot: '#3b5450', cloud: 0.25, cc: '#3f5a55', cs: '#1c2c2b', fog: '#2a3f3c', fn: 12, ff: 120, crop: '#6f9a4a', palash: 1, night: 1, disc: 0.8, dc: '#eef3e4' },
  evening: { ...day, az: 0.46, el: 0.1, sun: '#ff9a66', si: 1.5, hs: '#86a09d', hg: '#5a463e', hi: 0.92, top: '#2f4e52', mid: '#86877c', bot: '#eda274', cc: '#e59a78', cs: '#4d5a58', fog: '#a4806c', fn: 10, ff: 125, crop: '#7f9a4a', palash: 0.35, cloud: 0.46, disc: 0.95, dc: '#ffc48e', night: 0.35 },
  storm: { ...day, si: 0.8, hs: '#8aa297', hg: '#5e564a', hi: 1.15, top: '#34484a', mid: '#5f7672', bot: '#97a798', cloud: 0.95, cc: '#5f7670', cs: '#2f4140', fog: '#7c8f85', fn: 12, ff: 115, water: 0.8, crop: '#6f9d46', cropH: 0.55, wet: 1, rain: 1, disc: 0 },
  // the July night itself: the record for that day says clear, so the monsoon is all around but no rain falls
  july: { ...day, az: -0.6, el: 0.7, sun: '#9fc4ba', si: 0.75, hs: '#668883', hg: '#303630', hi: 0.8, top: '#0a1416', mid: '#172a2a', bot: '#2f4745', cloud: 0.72, cc: '#284140', cs: '#101c1d', fog: '#22373a', fn: 9, ff: 100, water: 0.8, crop: '#5e8a45', cropH: 0.6, wet: 1, night: 1, disc: 0 },
  kash: { ...day, az: 1.1, el: 0.55, top: '#3d7480', mid: '#7fa7a4', bot: '#cfd6bf', cloud: 0.6, cc: '#d5dacd', crop: '#a9b24a', cropH: 1.15, kash: 1 },
  mist: { ...day, az: 0.4, el: 0.28, sun: '#f0dcb8', si: 1.0, hs: '#b9c6c2', hg: '#8f8372', hi: 1.2, top: '#7f9794', mid: '#a5b3aa', bot: '#c3c8ba', cloud: 0.1, fog: '#b4beb2', fn: 2.6, ff: 34, crop: '#c2a95c', cropH: 0.62, straw: 1, disc: 0.35 },
  // two nights in March: the darkest the page gets
  moon: { ...day, az: 1.25, el: 0.62, sun: '#b7d2cc', si: 0.9, hs: '#5f807c', hg: '#292f2b', hi: 0.62, top: '#060e10', mid: '#0f1f20', bot: '#223634', cloud: 0.2, cc: '#23393a', cs: '#0d1819', fog: '#172829', fn: 9, ff: 95, crop: '#6f9a4a', cropH: 0.7, palash: 1, night: 1, disc: 0.75, dc: '#e6efe0' },
  may: { ...day, az: 0.66, el: 0.24, sun: '#ffcf93', si: 2.2, hs: '#c9c3a8', hg: '#93694c', hi: 1.25, top: '#4c7c84', mid: '#a5ab96', bot: '#f0cd97', fog: '#d6b88d', fn: 14, ff: 125, crop: '#c9ae62', cropH: 0.3, straw: 1, cloud: 0.4, cc: '#f2d9ab', cs: '#83908a', disc: 0.95, dc: '#ffe4b2' },
  // the last scene: the same evening a little later, the light doing the work
  dusk: { ...day, az: 0.4, el: 0.05, sun: '#ff8f62', si: 1.1, hs: '#7f9ea4', hg: '#4a3d38', hi: 0.8, top: '#152e38', mid: '#5f7c80', bot: '#f2ab7a', cc: '#d98c70', cs: '#2c4048', fog: '#8d7469', fn: 9, ff: 120, crop: '#6f8c48', palash: 1, cloud: 0.4, disc: 0.6, dc: '#ffb884', night: 0.55 },
  // three years over the whole road, held in one long dusk that slowly goes blue
  gold: { ...day, az: 0.05, el: 0.1, sun: '#ffa869', si: 3.4, hs: '#a9b4ac', hg: '#6b5444', hi: 1.25, top: '#3f6d74', mid: '#b99c86', bot: '#ffc184', cc: '#f9b385', cs: '#7d6d6b', fog: '#e0a67c', fn: 40, ff: 240, crop: '#7f9048', cloud: 0.42, disc: 1, dc: '#ffd8a0', water: 0.35 },
  blue: { ...day, az: 0.05, el: 0.025, sun: '#ff8f6a', si: 1.0, hs: '#6f93a6', hg: '#333b3c', hi: 0.82, top: '#0d1b24', mid: '#4d6a74', bot: '#eda878', cc: '#c98068', cs: '#1c2f3a', fog: '#4f5a60', fn: 34, ff: 235, crop: '#5f7a4c', cloud: 0.35, disc: 0.55, dc: '#ffb27e', night: 0.85, water: 0.35 },
};
const COL = ['sun', 'hs', 'hg', 'top', 'mid', 'bot', 'cc', 'cs', 'fog', 'crop', 'dc'], NUM = Object.keys(day).filter((k) => !COL.includes(k));
export const SKY = Object.fromEntries(Object.entries(RAW).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([n, x]) => [n, COL.includes(n) ? new THREE.Color(x) : x]))]));
export const blank = () => Object.fromEntries([...NUM.map((k) => [k, 0]), ...COL.map((k) => [k, new THREE.Color()])]);
// write the weather between a and b into o, without making anything new
export function blend(o, a, b, u) {
  u = clamp(u);
  for (const k of NUM) o[k] = mix(a[k], b[k], u);
  for (const k of COL) o[k].copy(a[k]).lerp(b[k], u);
  return o;
}
// a run of skies: [[position, sky], ...] read at x
export function run(o, K, x) {
  if (x <= K[0][0]) return blend(o, K[0][1], K[0][1], 0);
  for (let i = 1; i < K.length; i++) if (x < K[i][0]) return blend(o, K[i - 1][1], K[i][1], ((q) => q * q * (3 - 2 * q))((x - K[i - 1][0]) / (K[i][0] - K[i - 1][0])));
  return blend(o, K.at(-1)[1], K.at(-1)[1], 0);
}
export const sunAt = (k, o) => o.set(-Math.cos(k.az) * Math.cos(k.el), Math.sin(k.el), Math.sin(k.az) * Math.cos(k.el));

const clouds = () => {
  const t = tex(1024, 512, (g, w, h) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 150; i++) {
      const x = rnd(i) * w, y = h * (0.3 + 0.62 * rnd(i + 500)), n = 7 + Math.floor(rnd(i + 3) * 9), s = 0.35 + (h - y) / h;
      for (let k = 0; k < n; k++) {
        const r = (10 + 30 * rnd(i * 31 + k)) * s, X = x + (k - n / 2) * 22 * s, Y = y - 13 * s * Math.sin((k / n) * 3.1) * (0.6 + rnd(k + i));
        for (const dx of X < r ? [0, w] : X > w - r ? [-w, 0] : [0]) {
          const l = g.createRadialGradient(X + dx, Y, 0, X + dx, Y, r);
          l.addColorStop(0, `rgba(255,255,255,${0.2 + 0.25 * rnd(i + k * 3)})`);
          l.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = l;
          g.fillRect(X + dx - r, Y - r, 2 * r, 2 * r);
        }
      }
    }
  });
  t.colorSpace = THREE.NoColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  return t;
};
export function dome() {
  const c = () => ({ value: new THREE.Color() }), n = () => ({ value: 0 });
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: { top: c(), mid: c(), bot: c(), cc: c(), cs: c(), dc: c(), fog: c(), cloud: n(), disc: n(), night: n(), drift: n(), hill: n(), sd: { value: v3(0, 1, 0) }, map: { value: clouds() } },
    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w*.9999;}',
    fragmentShader: `varying vec3 p;uniform vec3 top,mid,bot,cc,cs,dc,sd,fog;uniform float cloud,disc,night,drift,hill;uniform sampler2D map;
float h(vec2 q){return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5);}
void main(){vec3 q=normalize(p);float y=max(q.y,0.)*(1.+1.1*hill);vec3 c=mix(bot,mid,smoothstep(0.,.2,y));c=mix(c,top,smoothstep(.1,.62,y));
float a=max(0.,dot(q,sd));c+=dc*disc*(1.-.55*night)*(.16*pow(a,14.)+.3*pow(a,160.));
if(night>.3&&y>.04){vec2 g=vec2(atan(q.z,q.x)*60.,y*90.),f=fract(g)-.5;float s=h(floor(g));c+=vec3(.75,.8,.7)*step(.93,s)*smoothstep(.16,.0,length(f))*(night-.3)*(1.-cloud)*smoothstep(.04,.3,y);}
c=mix(c,dc,disc*smoothstep(.99925,.9996,a));
vec2 w=vec2(atan(q.z,-q.x)/6.2832+.5+drift,clamp(y*1.45+.02,0.,1.));float k=texture2D(map,w).r,k2=texture2D(map,w+vec2(.004,.035)).r;
float e=smoothstep(.95-cloud,1.25-cloud,k+.22);c=mix(c,mix(cs,cc,smoothstep(-.12,.3,k-k2+.12)),e*.92);
if(hill>0.){float x=atan(q.z,-q.x),r1=.012+.012*sin(x*3.1+.6)*sin(x*7.3+1.)+.006*sin(x*17.)+.012*exp(-pow((x-.36)*6.,2.)),r2=.004+.007*sin(x*5.2+2.)+.004*sin(x*23.);
vec3 h1=mix(mix(bot,mid,.6)*.8,fog,.25),h2=mix(mix(bot,mid,.7)*.62,fog,.35);c=mix(c,mix(h1,fog,smoothstep(.016,-.004,q.y)*.7),hill*smoothstep(.0015,-.0015,q.y-r1));c=mix(c,mix(h2,fog,smoothstep(.009,-.003,q.y)*.75),hill*smoothstep(.0015,-.0015,q.y-r2));c=mix(c,fog,hill*smoothstep(.004,-.002,q.y));}
gl_FragColor=vec4(c,1.);}`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 20), m);
  s.frustumCulled = false;
  s.renderOrder = -10;
  return s;
}
