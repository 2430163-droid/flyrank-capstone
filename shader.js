(function () {
  var canvas = document.getElementById('shader-canvas');
  if (!canvas) return;

  var reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var gl = canvas.getContext('webgl', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'low-power'
  });

  // If WebGL is unavailable, keep the matching CSS static gradient visible.
  if (!gl) {
    canvas.style.display = 'none';
    return;
  }

  var vertexSource = [
    'attribute vec2 a_position;',
    'void main() {',
    '  gl_Position = vec4(a_position, 0.0, 1.0);',
    '}'
  ].join('\n');

  var fragmentSource = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH',
    '  precision highp float;',
    '#else',
    '  precision mediump float;',
    '#endif',
    '',
    '// Inputs passed from JavaScript on every frame:',
    '// u_resolution: canvas size in pixels',
    '// u_time: elapsed animation seconds',
    '// u_mouse: pointer coordinates in 0..1 space (bottom-left is 0,0)',
    'uniform vec2 u_resolution;',
    'uniform float u_time;',
    'uniform vec2 u_mouse;',
    '',
    '// Simple pseudo-random helper for smooth noise and anti-banding grain.',
    'float hash(vec2 p) {',
    '  p = fract(p * vec2(123.34, 456.21));',
    '  p += dot(p, p + 45.32);',
    '  return fract(p.x * p.y);',
    '}',
    '',
    '// Smooth 2D value noise turns random corner values into soft waves.',
    'float noise(vec2 p) {',
    '  vec2 i = floor(p);',
    '  vec2 f = fract(p);',
    '  vec2 u = f * f * (3.0 - 2.0 * f);',
    '',
    '  float a = hash(i);',
    '  float b = hash(i + vec2(1.0, 0.0));',
    '  float c = hash(i + vec2(0.0, 1.0));',
    '  float d = hash(i + vec2(1.0, 1.0));',
    '',
    '  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);',
    '}',
    '',
    '// Layer 3 scales of noise (fBm) so the aurora looks cloud-like, not stiff.',
    'float fbm(vec2 p) {',
    '  float value = 0.0;',
    '  float amplitude = 0.5;',
    '  for (int i = 0; i < 3; i++) {',
    '    value += amplitude * noise(p);',
    '    p *= 2.03;',
    '    amplitude *= 0.5;',
    '  }',
    '  return value;',
    '}',
    '',
    'void main() {',
    '  // 1. Convert pixel position to 0..1 UV, center at 0,0, and fix aspect ratio.',
    '  vec2 uv = gl_FragCoord.xy / u_resolution.xy;',
    '  vec2 p = uv - 0.5;',
    '  p.x *= u_resolution.x / max(u_resolution.y, 1.0);',
    '',
    '  // 2. Put the pointer in the same space and gently bend nearby waves toward it.',
    '  vec2 mouse = u_mouse - 0.5;',
    '  mouse.x *= u_resolution.x / max(u_resolution.y, 1.0);',
    '  float cursorDist = length(p - mouse);',
    '  float cursorPull = exp(-cursorDist * 2.4);',
    '  vec2 drift = (p - mouse) * cursorPull * 0.28;',
    '',
    '  // 3. Slow down time, warp the field with noise, and shape two aurora ribbons.',
    '  float t = u_time * 0.22;',
    '  vec2 flow = p - drift;',
    '  float warp = fbm(flow * 2.1 + vec2(t * 0.6, -t * 0.35));',
    '',
    '  float bandA = exp(-abs(flow.y - sin(flow.x * 2.4 + t + warp * 2.2) * 0.16 - 0.04) * 5.2);',
    '  float bandB = exp(-abs(flow.y + cos(flow.x * 1.9 - t * 0.8 + warp * 2.0) * 0.18 + 0.12) * 4.4);',
    '  float halo = exp(-cursorDist * 3.1) * 0.35;',
    '',
    '  // 4. Color palette: midnight navy base, indigo and teal ribbons, glacier glow.',
    '  vec3 baseDark = vec3(0.024, 0.043, 0.086);',
    '  vec3 indigo   = vec3(0.24, 0.22, 0.72);',
    '  vec3 teal     = vec3(0.07, 0.62, 0.64);',
    '  vec3 glacier  = vec3(0.45, 0.88, 0.96);',
    '',
    '  vec3 color = baseDark;',
    '  color += indigo * bandB * (0.68 + 0.28 * warp);',
    '  color += teal * bandA * (0.72 + 0.32 * warp);',
    '  color += glacier * (bandA * bandB * 0.55 + halo * 0.45);',
    '',
    '  // 5. Add a vignette and a darker scrim behind the left-aligned headline.',
    '  float vignette = smoothstep(1.25, 0.25, length(p * vec2(0.85, 1.1)));',
    '  color *= mix(0.68, 1.0, vignette);',
    '',
    '  float textScrim = smoothstep(0.65, 0.0, length((uv - vec2(0.32, 0.50)) * vec2(0.95, 1.3)));',
    '  color *= mix(1.0, 0.62, textScrim);',
    '',
    '  // 6. Add subtle film grain to prevent gradient banding on dark areas.',
    '  float grain = (hash(mod(gl_FragCoord.xy, 512.0) + fract(u_time * 0.5) * 17.0) - 0.5) * 0.02;',
    '  color += grain;',
    '',
    '  gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);',
    '}'
  ].join('\n');

  function compileShader(type, source) {
    var shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn('Shader compile error:', gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  var vertexShader = compileShader(gl.VERTEX_SHADER, vertexSource);
  var fragmentShader = compileShader(gl.FRAGMENT_SHADER, fragmentSource);
  if (!vertexShader || !fragmentShader) {
    canvas.style.display = 'none';
    return;
  }

  var program = gl.createProgram();
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('Program link error:', gl.getProgramInfoLog(program));
    canvas.style.display = 'none';
    return;
  }

  gl.useProgram(program);

  // One oversized triangle covers the entire viewport with no diagonal seam.
  var positionBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW
  );

  var positionLoc = gl.getAttribLocation(program, 'a_position');
  gl.enableVertexAttribArray(positionLoc);
  gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);

  var resolutionLoc = gl.getUniformLocation(program, 'u_resolution');
  var timeLoc = gl.getUniformLocation(program, 'u_time');
  var mouseLoc = gl.getUniformLocation(program, 'u_mouse');

  var currentMouse = { x: 0.64, y: 0.54 };
  var targetMouse = { x: 0.64, y: 0.54 };
  var elapsedTime = 2.4;
  var lastTimestamp = null;
  var rafId = null;

  function resize() {
    var rect = canvas.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var width = Math.max(1, Math.floor(rect.width * dpr));
    var height = Math.max(1, Math.floor(rect.height * dpr));

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
  }

  function drawFrame(timeSeconds) {
    gl.uniform2f(resolutionLoc, canvas.width, canvas.height);
    gl.uniform1f(timeLoc, timeSeconds);
    gl.uniform2f(mouseLoc, currentMouse.x, currentMouse.y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function tick(timestamp) {
    if (document.hidden || reducedMotionQuery.matches) {
      rafId = null;
      lastTimestamp = null;
      return;
    }

    if (lastTimestamp === null) {
      lastTimestamp = timestamp;
    }

    // Clamp frame delta so switching back to a tab never causes a big jump.
    var delta = Math.min((timestamp - lastTimestamp) / 1000, 0.1);
    lastTimestamp = timestamp;
    elapsedTime += delta;

    // Ease mouse movement for a smooth trailing feel.
    currentMouse.x += (targetMouse.x - currentMouse.x) * 0.06;
    currentMouse.y += (targetMouse.y - currentMouse.y) * 0.06;

    drawFrame(elapsedTime);
    rafId = window.requestAnimationFrame(tick);
  }

  function stop() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    lastTimestamp = null;
  }

  function start() {
    resize();
    if (reducedMotionQuery.matches) {
      stop();
      currentMouse.x = 0.64;
      currentMouse.y = 0.54;
      drawFrame(2.4);
      return;
    }
    if (!document.hidden && rafId === null) {
      lastTimestamp = null;
      rafId = window.requestAnimationFrame(tick);
    }
  }

  window.addEventListener('resize', function () {
    resize();
    if (reducedMotionQuery.matches || rafId === null) {
      drawFrame(reducedMotionQuery.matches ? 2.4 : elapsedTime);
    }
  });

  window.addEventListener('pointermove', function (event) {
    targetMouse.x = event.clientX / Math.max(window.innerWidth, 1);
    targetMouse.y = 1.0 - event.clientY / Math.max(window.innerHeight, 1);
  }, { passive: true });

  window.addEventListener('blur', function () {
    targetMouse.x = 0.64;
    targetMouse.y = 0.54;
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      stop();
    } else {
      start();
    }
  });

  reducedMotionQuery.addEventListener('change', function () {
    start();
  });

  canvas.addEventListener('webglcontextlost', function (event) {
    event.preventDefault();
    stop();
    canvas.style.display = 'none';
  });

  start();
})();
