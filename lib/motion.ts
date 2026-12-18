// Each canvas is independent. Keep an ordinary image underneath until the GPU
// produces a frame, including during context loss and on low-power devices.
export function program(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const handle = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, "#version 300 es\nprecision highp float;\n" + source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader) || "Shader");
    gl.attachShader(handle, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(handle);
  if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(handle) || "Program");
  const uniforms = new Map<string, WebGLUniformLocation | null>();
  const u = (key: string) => {
    if (!uniforms.has(key)) uniforms.set(key, gl.getUniformLocation(handle, key));
    return uniforms.get(key)!;
  };
  return { handle, u };
}

export function animate(canvas: HTMLCanvasElement, frame: (time: number, dt: number) => void, maxWidth: number) {
  const main = canvas.closest("main")!;
  let raf = 0, visible = false, stopped = false, last = 0, time = 0;
  let budget = maxWidth, slow = 0;
  const tick = (now: number) => {
    raf = 0;
    const raw = last ? now - last : 16;
    last = now;
    if (raw > 48 && ++slow === 12) {
      budget = Math.max(560, Math.round(budget * 0.77));
      slow = 0;
      resize();
    } else if (raw <= 34) slow = 0;
    const dt = Math.min(0.05, raw / 1000);
    time += dt;
    frame(time, dt);
    request();
  };
  function request() {
    if (!raf && !stopped && visible && !document.hidden && !main.hasAttribute("data-still")) {
      raf = requestAnimationFrame(tick);
    } else if (!visible || document.hidden || main.hasAttribute("data-still")) {
      cancelAnimationFrame(raf);
      last = raf = 0;
    }
  }
  function resize() {
    const w = Math.max(1, canvas.clientWidth);
    const width = Math.min(budget, Math.round(w * Math.min(devicePixelRatio, 2)));
    const height = Math.max(1, Math.round(width * canvas.clientHeight / w));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    request();
  }
  const view = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; request(); });
  const bounds = new ResizeObserver(resize);
  const lost = () => { stopped = true; canvas.style.opacity = "0"; cancelAnimationFrame(raf); };
  view.observe(canvas);
  bounds.observe(canvas);
  resize();
  canvas.addEventListener("webglcontextlost", lost);
  main.addEventListener("motionchange", request);
  document.addEventListener("visibilitychange", request);
  return () => {
    stopped = true;
    cancelAnimationFrame(raf);
    view.disconnect();
    bounds.disconnect();
    main.removeEventListener("motionchange", request);
    canvas.removeEventListener("webglcontextlost", lost);
    document.removeEventListener("visibilitychange", request);
  };
}
