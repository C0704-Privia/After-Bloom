import { animate, program } from "./motion";

const vertex = `
out vec2 uv;
void main(){
  vec2 p=vec2(float((gl_VertexID << 1) & 2),float(gl_VertexID & 2));
  uv=vec2(p.x,1.-p.y);
  gl_Position=vec4(p*2.-1.,0.,1.);
}`;

const fragment = `
uniform sampler2D photo, previous;
uniform float t, progress, scroll;
uniform int scene;
uniform vec2 aim;
uniform vec3 wave;
in vec2 uv;
out vec4 color;
const vec2 ratio=vec2(1.777,1.);
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}

// All masks are in the optical plane of a 16:9 source. Coordinate changes
// inside the liquid go to zero at the glass wall and ceramic rim.
vec2 liquid(vec2 p) {
  if(scene==0){
    vec2 g=turn(-.28)*((p-vec2(.673,.539))*ratio);
    float core=(1.-smoothstep(.115,.21,abs(g.x)))*(1.-smoothstep(.135,.219,abs(g.y)));
    vec2 curl=vec2(sin(g.y*31.+t*.83+sin(g.x*19.+t)),cos(g.x*22.-t*.74+sin(g.y*24.+t)));
    p+=core*(curl*.008+aim*.006)/ratio;
    // Run highlights down the stream between the ice cubes.
    float flow=(1.-smoothstep(.006,.015,abs(p.x-.78+.196*p.y)))*(1.-smoothstep(.21,.27,p.y));
    p.x+=.0022*flow*sin(p.y*68.-t*10.);
  }else if(scene==1){
    float falloff=smoothstep(.35,.91,p.x);
    p+=falloff*vec2(.005*sin(t*.69),.009*cos(t*.58));
  }else{
    vec2 c=vec2(.673,.468), r=(p-c)*ratio;
    float d=length(r);
    float edge=1.-smoothstep(.18,.263,d);
    float ripple=sin(126.*d-t*4.4)*.0028*smoothstep(.018,.13,d);
    p=c+turn(edge*(.094*sin(t*.63)+.16*aim.x))*r*(1.+ripple*edge/max(.01,d))/ratio;
    p.x+=.006*sin(t*1.1+p.y*26.)*(1.-smoothstep(.025,.14,p.y));
  }
  return p;
}

void main(){
  vec2 center=vec2(.683,.48);
  vec2 p=center+(uv-center)/(1.026+.055*scroll+.005*sin(t*.61));
  p-=vec2(.009,.011)*aim;
  p.y+=.0035*sin(t*.92);
  vec2 r=(p-wave.xy)*ratio;
  float d=length(r);
  float wake=exp(-90.*pow(abs(d-wave.z*.39),2.))*exp(-wave.z*2.);
  p+=r/max(d,.001)*.013*sin(d*64.-wave.z*25.)*wake;
  float f=progress;
  if(f<1.){
    float radius=length((p-center)*ratio);
    float arrival=progress*2.2-.38-radius+.055*sin(21.*p.x+3.*sin(11.*p.y));
    f=smoothstep(-.29,.29,arrival);
    p=center+(p-center)*(1.-.14*sin(3.14159*f));
  }
  vec3 rgb=texture(photo,liquid(p)).rgb;
  if(f<1.)rgb=mix(texture(previous,p).rgb,rgb,f);
  float glow=exp(-12.*dot(r,r));
  rgb+=vec3(1.,.78,.45)*(.017*glow+.052*wake);
  color=vec4(rgb,1.);
}`;

// Perspective-projected droplets. Each sphere is shaded analytically in view
// space. Scattered light and the refracted background move at different depths.
const dropVertex = `
uniform float t;
uniform vec2 aim;
uniform int scene;
out vec2 local;
out vec2 source;
out float depth, seed;
float hash(float i){return fract(sin(i*57.734)*4375.325);}
void main(){
  float i=float(gl_InstanceID)+1.;
  seed=hash(i);
  float angle=6.28318*hash(i+23.)+.135*sin(t*.48+seed*12.);
  float rad=.39+.27*hash(i+62.);
  float z=sin(t*.38+i*3.)*.55;
  depth=z;
  vec3 pos=vec3(cos(angle)*rad,sin(angle)*rad*.86+.032*sin(t*.72+i),z);
  pos.xy+=(z+.38)*aim*.059;
  float invZ=2./(2.-pos.z);
  source=vec2(.689,.46)+pos.xy*invZ/vec2(1.777,1.);
  float size=.0011+.010*pow(seed,5.);
  if(scene==1)size*=.39;
  local=vec2(float((gl_VertexID << 1) & 2),float(gl_VertexID & 2))*2.-1.;
  vec2 screen=source+local*size*invZ/vec2(1.777,1.);
  gl_Position=vec4((screen-.5)*vec2(2.,-2.),0.,1.);
}`;
const dropFragment = `
uniform sampler2D photo;
uniform float fade;
in vec2 local,source;
in float depth,seed;
out vec4 color;
void main(){
  float r=dot(local,local);
  if(r>1.)discard;
  vec3 n=vec3(local,sqrt(1.-r));
  vec3 reflected=texture(photo,source-n.xy*.113).rgb;
  float light=max(dot(n,normalize(vec3(.48,-.56,.69))),0.);
  float caustic=pow(max(dot(n,normalize(vec3(-.4,.76,.5))),0.),6.);
  vec3 glass=mix(reflected,vec3(.48,.16,.018),.58);
  glass+=vec3(1.,.66,.21)*(caustic+.67*pow(r,3.));
  glass+=vec3(1.,.94,.82)*pow(light,23.)*1.7;
  float alpha=(1.-smoothstep(.62-.58*abs(depth),1.,r))*fade*(.42+.58*seed);
  color=vec4(glass,alpha*smoothstep(.36,.55,source.x));
}`;

export function startScene(hero: HTMLElement, canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false });
  if (!gl) return;
  const main = program(gl, vertex, fragment);
  const drops = program(gl, dropVertex, dropFragment);
  const photos = Array.from(hero.querySelectorAll("img"));
  const textures = photos.map(() => gl.createTexture());
  const loaded = photos.map(() => "");
  let x = 0, y = 0, targetX = 0, targetY = 0, waveX = .68, waveY = .5, age = 9;
  let active = -1, from = 0, progress = 1, scroll = 0;
  const pointer = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    const a = (e.clientX - rect.left) / rect.width;
    const b = (e.clientY - rect.top) / rect.height;
    targetX = a * 2 - 1;
    targetY = b * 2 - 1;
    if (e.type === "pointerdown" || (age > .85 && Math.hypot(a - waveX, b - waveY) > .09)) {
      waveX = a; waveY = b; age = 0;
    }
  };
  const reset = () => { targetX = targetY = 0; };
  hero.addEventListener("pointermove", pointer);
  hero.addEventListener("pointerdown", pointer);
  hero.addEventListener("pointerleave", reset);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  const stop = animate(canvas, (t, dt) => {
    const selected = Number(hero.dataset.slide);
    const image = photos[selected];
    if (!image.complete || !image.naturalWidth) return;
    if (loaded[selected] !== image.currentSrc) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, textures[selected]);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      loaded[selected] = image.currentSrc;
    }
    if (selected !== active) {
      progress = active < 0 ? 1 : 0;
      from = active < 0 ? selected : active;
      active = selected;
    }
    x += (targetX - x) * dt * 4;
    y += (targetY - y) * dt * 4;
    age += dt;
    scroll += (Math.max(0, -hero.getBoundingClientRect().top / hero.offsetHeight) - scroll) * dt * 6;
    progress = Math.min(1, progress + dt * 1.18);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.BLEND);
    gl.useProgram(main.handle);
    for (const [slot, index] of [active, from].entries()) {
      gl.activeTexture(gl.TEXTURE0 + slot);
      gl.bindTexture(gl.TEXTURE_2D, textures[index]);
    }
    gl.uniform1i(main.u("photo"), 0);
    gl.uniform1i(main.u("previous"), 1);
    gl.uniform1i(main.u("scene"), active);
    gl.uniform1f(main.u("t"), t);
    gl.uniform1f(main.u("progress"), progress);
    gl.uniform2f(main.u("aim"), x, y);
    gl.uniform3f(main.u("wave"), waveX, waveY, Math.min(age, 9));
    gl.uniform1f(main.u("scroll"), scroll);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (active !== 2) {
      gl.enable(gl.BLEND);
      gl.useProgram(drops.handle);
      gl.uniform1i(drops.u("photo"), 0);
      gl.uniform1i(drops.u("scene"), active);
      gl.uniform1f(drops.u("t"), t);
      gl.uniform1f(drops.u("fade"), Math.min(1, progress * 2));
      gl.uniform2f(drops.u("aim"), x, y);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 3, 43);
    }
    if (!canvas.dataset.ready) canvas.dataset.ready = "true";
  }, matchMedia("(pointer: coarse)").matches ? 1240 : 1760);
  return () => {
    stop();
    hero.removeEventListener("pointermove", pointer);
    hero.removeEventListener("pointerdown", pointer);
    hero.removeEventListener("pointerleave", reset);
    textures.forEach(texture => gl.deleteTexture(texture));
    gl.deleteProgram(main.handle);
    gl.deleteProgram(drops.handle);
    delete canvas.dataset.ready;
  };
}
