// The one place the whole film happens in, and everybody who passes through it.
import { THREE, C, F, E, LN, TL, W, at, clamp, look, mix, seg, v3, rnd, wob, mesh, mat, box, cyl, tex } from '../engine/lib.js';
import { SC, U, cam, type, use, cap } from '../engine/film.js';
import { bengal, SKY, blend } from '../kit/bengal.js';
import { makeStone, stroke } from '../kit/stone.js';
import { person, bicycle, motorbike, lorry, headlamp, sandal } from '../kit/folk.js';

export const world = (SC.road = bengal());
export const stone = makeStone();
stone.rotation.y = 0.3;
world.add(stone);
export const face = (x, y, z = 0.12) => stone.localToWorld(v3(z, y, -x)); // a point on the painted face: x to the right, y up

export const folk = {
  sari: person({ cloth: 'sari', c: '#4e7f6b', shoe: '#8d4a38' }),
  lungi: person({ cloth: 'lungi', c: '#7d8f4e', shoe: '#3f6c7a' }),
  boy: person({ cloth: 'shorts', c: '#45534a', top: '#e4e8de', feet: 'shoe', shoe: '#2b2a25', h: 0.76 }),
  sari2: person({ cloth: 'sari', c: '#b9a23e', c2: '#7b3347', shoe: '#4c6a5c' }),
  engineer: person({ cloth: 'trouser', c: '#6d6a58', top: '#d5d9cc', feet: 'boot', shoe: '#5b4335' }),
  cycle: bicycle(),
  bike: motorbike(),
  bike2: motorbike({ c: '#3f6a5a', shirt: '#b98a6a', helmet: '#33443c', pillion: true }),
  lorry: lorry(),
  lamp: headlamp(),
};
const pair = (c, s = '#2c3d3a') => {
  const G = new THREE.Group();
  for (const f of [1, -1]) {
    const q = sandal(c, s, f);
    q.position.set(0.015 * f, 0, 0.055 * f);
    q.rotation.y = 0.09 * f;
    G.add(q);
  }
  return G;
};
folk.sandals = pair('#a5452e');
folk.pair = pair;

// the painter's flat brush: bristles, tin band, handle, and the hand that holds it
folk.brush = (() => {
  const G = new THREE.Group(),
    sk = mat(C.skin);
  G.add(mesh(box(0.035, 0.1, 0.15), mat('#d9d2b8'), [0, 0, 0]), mesh(box(0.03, 0.05, 0.152), mat(C.lime), [0.0, -0.045, 0]), mesh(box(0.042, 0.045, 0.156), mat('#9a9c90'), [0, 0.07, 0]), mesh(cyl(0.014, 0.022, 0.2, 10), mat('#a5452e'), [0, 0.19, 0]));
  for (let i = 0; i < 4; i++) G.add(mesh(new THREE.CapsuleGeometry(0.014, 0.05, 4, 8), sk, [-0.02, 0.15 + i * 0.026, 0.004], [Math.PI / 2, 0, 0.2]));
  G.add(mesh(new THREE.CapsuleGeometry(0.04, 0.06, 6, 12), sk, [0.035, 0.185, 0.03], [0.3, 0, 0]), mesh(new THREE.CapsuleGeometry(0.034, 0.5, 6, 12), sk, [0.12, 0.4, 0.16], [0.6, 0, -0.35]));
  return G;
})();
folk.bucket = (() => {
  const G = new THREE.Group();
  G.add(mesh(cyl(0.13, 0.1, 0.22, 20), mat('#8f958a'), [0, 0.11, 0]), mesh(cyl(0.12, 0.12, 0.01, 20), mat('#f1f4ec'), [0, 0.216, 0]), mesh(new THREE.TorusGeometry(0.13, 0.006, 6, 24, 2.4), mat('#5a5c54'), [0, 0.2, 0], [0.5, 0.4, 0.4]));
  for (let i = 0; i < 5; i++) G.add(mesh(box(0.02, 0.09 + 0.06 * rnd(i), 0.004), mat('#f1f4ec'), [Math.cos(i * 1.3) * 0.122, 0.16, Math.sin(i * 1.3) * 0.122], [0, -i * 1.3 + 1.57, 0]));
  return G;
})();
export const movers = Object.values(folk).filter((o) => o.isObject3D);
world.add(...movers);

// tyre marks and the chalk that police draw round a place on the road
export const chalkT = tex(1400, 700, () => {});
export const chalk = mesh(new THREE.PlaneGeometry(5.6, 2.8), new THREE.MeshLambertMaterial({ map: chalkT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), [-0.2, 0.05, -3.35], [-Math.PI / 2, 0, Math.PI]);
chalk.castShadow = false;
world.add(chalk);
const MARKS = [
  { x: 230, y: 250, l: ['7 MARCH', '2015'], a: 0.16 },
  { x: 660, y: 300, l: ['8 MARCH', '2015'], a: -0.1 },
  { x: 1100, y: 250, l: ['19 APRIL', '2015'], a: 0.2 },
];
let ck = '';
// u: how far each of the three has been drawn, 0 to 1
export const drawChalk = (u) => {
  const k = u.map((x) => Math.round(x * 60)).join();
  chalk.visible = u.some((x) => x > 0);
  if (k === ck) return;
  ck = k;
  chalkT.redraw((g) => {
    MARKS.forEach((m, i) => {
      if (u[i] <= 0) return;
      g.save();
      g.translate(m.x, m.y);
      g.rotate(m.a);
      const s = clamp(u[i] * 2.6);
      g.globalAlpha = 0.75;
      stroke(g, 40, -330, 0, 60, 26, '#1c1b17', s, 5 + i);
      g.globalAlpha = 1;
      const r = clamp(u[i] * 2 - 0.55);
      g.strokeStyle = '#eef0e6';
      g.lineCap = 'round';
      for (let p = 0; p < 3; p++) {
        g.lineWidth = 5 - p;
        g.globalAlpha = 0.8 - 0.2 * p;
        g.beginPath();
        for (let q = 0; q <= 40 * r; q++) {
          const an = -1.4 + (q / 40) * 6.6;
          g.lineTo(Math.cos(an) * (118 + p * 4 + 7 * rnd(q + i)), 70 + Math.sin(an) * (84 + p * 3 + 6 * rnd(q + 9 + i)));
        }
        if (r > 0) g.stroke();
      }
      const w = clamp(u[i] * 2 - 1);
      g.globalAlpha = 1;
      g.fillStyle = '#eef0e6';
      g.textAlign = 'center';
      g.font = `400 64px ${F.s}`;
      g.beginPath();
      g.rect(-170, 160, 340 * w, 190);
      g.clip();
      g.fillText(m.l[0], 0, 228);
      g.font = `400 50px ${F.s}`;
      g.fillText(m.l[1], 0, 286);
      g.restore();
    });
  });
};

// start of every shot in this place: nobody about, the stone as it was, the hour and the weather
export function scene(sky, t, { s = {}, light = 0, who = [], focus } = {}) {
  use(world);
  for (const o of movers) o.visible = false;
  for (const o of who) o.visible = true;
  stone.visible = true;
  world.userData.wall.visible = false;
  chalk.visible = false;
  stone.set(s, light);
  world.set(sky, t, focus);
  cap.k = 1 - 0.75 * sky.night;
}
// walk an actor along the shoulder: from x0 at speed v (metres a second), facing its way, with feet that match the ground
export const stroll = (p, x, z, v, d, h = 1) => {
  p.position.set(x + v * d, 0, z);
  p.rotation.y = v < 0 ? Math.PI : 0;
  p.walk(((v * d) / (1.32 * h)) * Math.PI * 2 * Math.sign(v) + x * 3, 1);
};
export const roll = (p, x, z, v, d) => {
  p.position.set(x + v * d, z < -1.6 ? 0.03 : 0, z);
  p.rotation.y = v < 0 ? Math.PI : 0;
  p.roll?.(Math.abs(v * d));
};
// the framing the film keeps coming back to, so that only time moves
export const HOME = [v3(2.9, 0.62, 0.5), v3(-1.2, 0.72, -0.35), 40];
export const home = (push = 0, dy = 0) => look(cam, HOME[0].clone().lerp(v3(0, 0.62, 0), push).add(v3(0, dy, 0)), HOME[1], HOME[2]);
export const note = (s) => type(s, 56, 74, 30, { c: C.lime, plate: 'rgba(34,33,29,.72)', w: 600, seed: 4 });
export { SKY, blend };
