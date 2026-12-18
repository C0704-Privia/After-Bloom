import { animate, program } from "./motion";

// A closed, indexed surface: round back, flatter face, two lobes and a wavy
// longitudinal furrow. All material detail is sampled in object coordinates.
const vertex = `
layout(location=0) in vec2 param;
out vec3 point, normal, viewPos;
out float groove;
uniform vec2 angle;
uniform float t;
mat2 turn(float a){ return mat2(cos(a),sin(a),-sin(a),cos(a)); }
vec3 bean(vec2 uv,out float seam){
  float a=uv.x, b=uv.y;
  float y=sin(b);
  float radius=cos(b)*(.994+.055*y-.023*sin(7.*y));
  float x=sin(a)*radius, z=cos(a)*radius;
  float ridge=x+.078*sin(y*4.9+.4)+.017*cos(y*12.)+.007*sin(y*39.);
  float f=smoothstep(.0,.27,z);
  seam=exp(-abs(ridge)*17.)*f;
  z*=.565-.143*f;
  z-=f*(.077*exp(-abs(ridge)*5.)+.243*seam);
  x*=.702+.046*sin(y*4.+x);
  vec3 p=vec3(x,y,z);
  float s=.01*sin(p.x*10.+p.z*18.)*sin(p.y*21.+z)+.004*sin(46.*y+3.*x)*cos(53.*x+z);
  return p*(1.+s);
}
vec3 rotate(vec3 p){
  p.xz=turn(angle.x)*p.xz;
  p.yz=turn(-.21+angle.y)*p.yz;
  p.xy=turn(.64+.065*sin(t*.58))*p.xy;
  return p;
}
void main(){
  float temp;
  point=bean(param,groove);
  vec2 stepUv=vec2(.001,0.);
  vec3 da=bean(param+stepUv,temp)-bean(param-stepUv,temp);
  vec3 db=bean(param+stepUv.yx,temp)-bean(param-stepUv.yx,temp);
  normal=normalize(cross(da,db));
  viewPos=rotate(point);
  viewPos.y+=.043*sin(t*1.1);
  float w=4.-viewPos.z;
  gl_Position=vec4(viewPos.xy*3.47,-viewPos.z,w);
}`;
const fragment = `
in vec3 point, normal, viewPos;
in float groove;
out vec4 color;
float hash(vec3 p){
  p=fract(p*.1031);
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float noise(vec3 p){
  vec3 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  vec2 k=vec2(0,1);
  return mix(mix(mix(hash(i),hash(i+k.yxx),f.x),mix(hash(i+k.xyx),hash(i+k.yyx),f.x),f.y),
    mix(mix(hash(i+k.xxy),hash(i+k.yxy),f.x),mix(hash(i+k.xyy),hash(i+1.),f.x),f.y),f.z);
}
void main(){
  float mottling=noise(point*9.);
  vec3 p=point*vec3(14.,24.,17.)+mottling;
  float crack=1.-smoothstep(.0,.047,abs(noise(p*.53+noise(p)*.19)-.49));
  float grain=noise(p*2.4), pore=noise(p*7.6);
  float h=grain*.0035+pore*.002+mottling*.013-crack*.004;
  vec3 dx=dFdx(viewPos),dy=dFdy(viewPos);
  vec3 n=normalize(cross(dx,dy));
  vec3 u=cross(dy,n),v=cross(n,dx);
  n=normalize(n-(u*dFdx(h)+v*dFdy(h))/max(.000001,dot(dx,u)));
  vec3 eye=normalize(vec3(0.,0.,4.)-viewPos);
  vec3 key=normalize(vec3(-.41,.83,.52));
  float lambert=max(dot(n,key),0.);
  float lobe=pow(max(0.,dot(n,normalize(eye+key))),19.);
  float rim=pow(1.-max(0.,dot(n,eye)),3.)*max(.0,n.x+n.y);
  vec3 roast=mix(vec3(.061,.016,.006),vec3(.28,.102,.033),mottling);
  roast*=.59+.49*pore+.37*grain-.35*crack;
  vec3 albedo=roast*(.24+1.23*lambert)+vec3(1.,.84,.65)*(.22*lobe+.7*rim);
  albedo*=1.-.95*smoothstep(.01,.62,groove);
  albedo+=smoothstep(.64,.96,groove)*mottling*.42*vec3(.55,.28,.092)*pore;
  color=vec4(pow(albedo,vec3(.4545)),1.);
}`;

export function roast(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: true });
  if (!gl) return;
  const mesh = program(gl, vertex, fragment);
  const rows = 136, cols = 180;
  const coords = [], indices = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      coords.push((i / cols - .5) * 2 * Math.PI, (j / rows - .5) * 3.14154);
      if (i < cols && j < rows) {
        const a = j * (cols + 1) + i, b = a + cols + 1;
        indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  const vertices = gl.createBuffer(), triangles = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(coords), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triangles);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);
  gl.useProgram(mesh.handle);
  let drag = 0, dx = 0, target = 0, tilt = 0, spin = 0, y = 0;
  const container = canvas.parentElement!;
  const main = canvas.closest("main")!;
  const draw = (time: number, dt: number) => {
    const rect = container.getBoundingClientRect();
    const travel = (rect.top + rect.height / 2) / window.innerHeight - .5;
    const a = drag + target + travel * 2.4 + .18 * Math.sin(time * .65);
    spin += (a - spin) * Math.min(dt * 8, 1);
    y += (tilt - y) * Math.min(dt * 6, 1);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(mesh.u("angle"), spin, y);
    gl.uniform1f(mesh.u("t"), time);
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    if (!container.dataset.ready) container.dataset.ready = "true";
  };
  const down = (e: PointerEvent) => {
    canvas.setPointerCapture(e.pointerId);
    dx = e.clientX;
  };
  const move = (e: PointerEvent) => {
    if (canvas.hasPointerCapture(e.pointerId)) {
      drag += (e.clientX - dx) / canvas.clientWidth * 6;
      dx = e.clientX;
    } else {
      target = e.offsetX / canvas.clientWidth - .5;
      tilt = (e.offsetY / canvas.clientHeight - .5) * .7;
    }
  };
  const keys = (e: KeyboardEvent) => {
    if (["ArrowLeft","ArrowRight"].includes(e.key)) {
      e.preventDefault();
      drag += e.key === "ArrowRight" ? .4 : -.4;
    }
  };
  const reset = () => { target = tilt = 0; };
  const sync = () => {
    const off = main.hasAttribute("data-still");
    canvas.tabIndex = off ? -1 : 0;
    canvas.setAttribute("role", off ? "img" : "application");
    canvas.setAttribute("aria-label", off ? "Hạt cà phê" : "Kéo hoặc dùng mũi tên trái, phải để xoay hạt cà phê");
  };
  const stop = animate(canvas, draw, 720);
  draw(0, 0);
  sync();
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerleave", reset);
  canvas.addEventListener("keydown", keys);
  main.addEventListener("motionchange", sync);
  return () => {
    stop();
    main.removeEventListener("motionchange", sync);
    canvas.removeEventListener("pointerdown", down);
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerleave", reset);
    canvas.removeEventListener("keydown", keys);
    gl.deleteBuffer(vertices);
    gl.deleteBuffer(triangles);
    gl.deleteProgram(mesh.handle);
  };
}
