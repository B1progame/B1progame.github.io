// Live background: flowing light drawn by a small WebGL shader. No libraries.
// If WebGL is missing, the CSS background behind the canvas stays.
(() => {
  const canvas = document.getElementById('sky');
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return canvas.remove();

  const vertex = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }';
  const fragment = `
    precision mediump float;
    uniform vec2 size, pointer;
    uniform float time, pulse;

    float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
    float noise(vec2 p){
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
                 mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    float fbm(vec2 p){
      float v = 0.0, a = 0.5;
      for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; }
      return v;
    }

    void main(){
      float m = min(size.x, size.y);
      vec2 uv = (gl_FragCoord.xy - 0.5 * size) / m;
      vec2 mouse = (pointer - 0.5 * size) / m;
      float d = length(uv - mouse);
      // The light bends around the pointer and ripples on a tap.
      uv += (uv - mouse) * 0.22 * exp(-d * d * 9.0);
      uv += normalize(uv - mouse + 0.0001) * sin(d * 34.0 - pulse * 14.0) * 0.022 * exp(-pulse * 2.2 - d * 2.0);

      float t = time * 0.055;
      vec2 q = vec2(fbm(uv * 1.4 + t), fbm(uv * 1.4 - t + 3.7));
      vec2 r = vec2(fbm(uv * 1.8 + q * 2.2 + vec2(1.7, 9.2) + t * 1.4), fbm(uv * 1.8 + q * 2.2 - t));
      float flow = uv.y * 1.5 + uv.x * 0.7 + (r.x - 0.5) * 3.2;

      float a = pow(0.5 + 0.5 * sin(flow * 3.1 + time * 0.16), 5.0);
      float b = pow(0.5 + 0.5 * sin(flow * 2.3 - time * 0.11 + 2.1), 4.0);
      vec3 col = vec3(0.022, 0.033, 0.034);
      col += vec3(0.20, 0.62, 0.47) * a * smoothstep(0.25, 0.85, q.x) * 0.72;
      col += vec3(0.16, 0.25, 0.68) * b * smoothstep(0.20, 0.80, r.y) * 0.62;
      col += vec3(0.36, 0.16, 0.56) * smoothstep(0.45, 0.85, q.y * r.x * 2.0) * 0.45;
      col += vec3(0.60, 1.00, 0.84) * pow(a, 6.0) * r.y * 0.16;
      col += vec3(0.20, 0.55, 0.43) * exp(-d * d * 22.0) * 0.20;
      col *= 1.0 - 0.45 * smoothstep(0.35, 1.25, length((gl_FragCoord.xy / size - 0.5) * 1.6));
      col += (hash(gl_FragCoord.xy + fract(time)) - 0.5) / 180.0; // hides colour banding
      gl_FragColor = vec4(col, 1.0);
    }`;

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return canvas.remove();
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  const uniform = (name) => gl.getUniformLocation(program, name);
  const uSize = uniform('size'), uPointer = uniform('pointer'), uTime = uniform('time'), uPulse = uniform('pulse');

  // The picture is soft, so half resolution looks the same and saves battery.
  const SCALE = 0.5;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const target = { x: innerWidth * 0.5, y: innerHeight * 0.3 };
  const now = { ...target };
  let tapped = -10, last = 0, frame = 0;

  function draw(ms) {
    const seconds = still.matches ? 12 : ms / 1000;
    now.x += (target.x - now.x) * 0.08;
    now.y += (target.y - now.y) * 0.08;
    gl.uniform2f(uPointer, now.x * SCALE, canvas.height - now.y * SCALE);
    gl.uniform1f(uTime, seconds + 20);
    gl.uniform1f(uPulse, still.matches ? 10 : seconds - tapped);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function loop(ms) {
    frame = requestAnimationFrame(loop);
    if (ms - last < 32) return; // about 30 frames a second
    last = ms;
    draw(ms);
  }
  function start() {
    cancelAnimationFrame(frame);
    if (still.matches) draw(0);
    else if (!document.hidden) frame = requestAnimationFrame(loop);
  }
  function resize() {
    canvas.width = Math.ceil(canvas.clientWidth * SCALE);
    canvas.height = Math.ceil(canvas.clientHeight * SCALE);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uSize, canvas.width, canvas.height);
    draw(last);
  }

  const move = (e) => { target.x = e.clientX; target.y = e.clientY; };
  addEventListener('pointermove', move, { passive: true });
  addEventListener('pointerdown', (e) => { move(e); tapped = performance.now() / 1000; }, { passive: true });
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', start);
  still.addEventListener('change', start);
  resize();
  start();
})();
