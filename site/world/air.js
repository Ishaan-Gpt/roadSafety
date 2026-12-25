// What hangs in the air right in front of the lens: dust on a dry day, seed fluff when the kash is out, wet motes in the monsoon.
import { THREE, rnd } from './lib.js';
export function air(n) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2), a = new Float32Array(n * 4);
  g.setIndex(q.index);
  g.setAttribute('position', q.attributes.position);
  for (let i = 0; i < n; i++) a.set([rnd(i), rnd(i + 311), rnd(i + 733), rnd(i + 97)], i * 4);
  g.setAttribute('at', new THREE.InstancedBufferAttribute(a, 4));
  g.instanceCount = n;
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { eye: { value: new THREE.Vector3() }, box: { value: 5 }, t: { value: 0 }, wind: { value: 1 }, fall: { value: 0.1 }, c: { value: new THREE.Color() }, a: { value: 0.5 }, sz: { value: 1 }, slant: { value: 0 } },
    // each mote lives in a box that travels with the eye and wraps round, so the air never runs out
    vertexShader: `attribute vec4 at;uniform vec3 eye;uniform float box,t,wind,fall,sz,slant;varying vec2 q;varying float k,big;
void main(){q=position.xy;big=step(.93,at.w);vec3 v=vec3(wind*(.5+at.w),-fall*(.6+at.w),wind*.35*sin(at.x*40.));vec3 p=at.xyz*box+v*t+.12*vec3(sin(t*.7+at.x*30.),sin(t*.9+at.y*30.),cos(t*.6+at.z*30.));
p=eye+mod(p-eye,box)-.5*box;vec4 w=viewMatrix*vec4(p,1.);float d=-w.z;k=smoothstep(.12,.5,d)*smoothstep(box*.5,box*.3,d);
float s=sz*.0042*(.5+at.w*at.w*2.4)*(at.w>.93?3.2:1.);vec2 o=position.xy*s;o.x+=o.y*slant*3.;o.y*=1.+slant*4.;w.xy+=o;k*=at.w>.93?.3:1.;gl_Position=projectionMatrix*w;}`,
    fragmentShader: 'varying vec2 q;varying float k,big;uniform vec3 c;uniform float a;void main(){float d=length(q);gl_FragColor=vec4(c,a*k*smoothstep(1.,mix(.35,-.5,big),d));}',
  });
  const o = new THREE.Mesh(g, m), hot = new THREE.Color('#ffe2ad'), cool = new THREE.Color('#e4ece4');
  o.frustumCulled = false;
  o.renderOrder = 8;
  const u = m.uniforms;
  o.set = (k, t, eye, alt) => {
    u.eye.value.copy(eye);
    u.t.value = t;
    const up = Math.max(1, alt * 0.55);
    u.box.value = 5 * up;
    u.sz.value = up * (1 + 0.5 * k.kash + 0.4 * k.straw);
    u.wind.value = up * (0.16 + 0.5 * k.kash + 1.6 * k.rain + 0.1 * k.night);
    u.fall.value = up * (0.03 + 0.08 * k.kash + 3 * k.rain);
    u.slant.value = k.rain;
    u.c.value.copy(hot).lerp(cool, Math.max(k.night, k.kash, k.rain));
    u.a.value = 0.34 + 0.24 * k.kash + 0.2 * k.disc * (1 - k.night) - 0.12 * k.rain;
  };
  return o;
}
