import { T, geo, add, camera } from './engine.js';
const material = new T.ShaderMaterial({
  uniforms: { clock: { value: 0 } },
  transparent: true,
  depthWrite: false,
  vertexShader:
    'varying vec2 tex; void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `
 varying vec2 tex; uniform float clock;
 void main(){
  float y=tex.y,x=tex.x;
  float t=clock*6.;
  float bend=sin(x*11.+t-y*4.)*.24+sin(x*28.-1.4*t+y*7.)*.16;
  float jet=(x+.06*y*bend)*8.;
  float ridge=.66+.17*sin(floor(jet)*19.+t)+.12*sin(9.*x-t*1.65);
  float h=y/ridge;
  float width=.53-.43*h;
  float heat=1.-smoothstep(width-.14,width+.17,abs(fract(jet)-.5));
  float fade=1.-smoothstep(.58,1.,h);
  float mask=smoothstep(0.,.13,y)*fade*(.19+.81*heat)*(1.-smoothstep(.28,.48,abs(x-.5)));
  vec3 flame=mix(vec3(1.,.26,.018),vec3(1.,.95,.43),heat*fade);
  flame=mix(vec3(.14,.56,1.),flame,smoothstep(.13,.32,h));
  gl_FragColor=vec4(flame,mask);
 }`,
});
export function burner(parent) {
  const fire = add(parent, new T.Mesh(geo.p, material), 0, 0, 0);
  fire.scale.set(1.16, 0.54, 1);
  return fire;
}
export function flicker(fire, t) {
  material.uniforms.clock.value = t;
  fire.quaternion.copy(camera.quaternion);
}
