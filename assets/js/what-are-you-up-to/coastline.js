import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

const container = document.getElementById('fractal-coastline');
if (container) {
  initCoastline(container);
}

function getThemeColors() {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  if (isDark) {
    return {
      waterBg: new THREE.Color('#141414'),
      landBg: new THREE.Color('#1e1e1d'),
      shoreInk: new THREE.Color('#e6e6e6'),
      contourInk: new THREE.Color('#a0a09c'),
      waterInk: new THREE.Color('#787878'),
    };
  }
  return {
    waterBg: new THREE.Color('#ffffff'),
    landBg: new THREE.Color('#f4f3ef'),
    shoreInk: new THREE.Color('#1a1a1a'),
    contourInk: new THREE.Color('#6b6b66'),
    waterInk: new THREE.Color('#9a9a95'),
  };
}

function initCoastline(el) {
  const vertexShader = /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `;

  const fragmentShader = /* glsl */ `
    precision highp float;

    varying vec2 vUv;

    uniform float uTime;
    uniform vec2 uResolution;
    uniform vec3 uWaterBg;
    uniform vec3 uLandBg;
    uniform vec3 uShoreInk;
    uniform vec3 uContourInk;
    uniform vec3 uWaterInk;

    // 2D Simplex noise (Ashima Arts / Stefan Gustavson)
    vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
    vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
    vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

    float snoise(vec2 v) {
      const vec4 C = vec4(
        0.211324865405187,   // (3.0 - sqrt(3.0)) / 6.0
        0.366025403784439,   // 0.5 * (sqrt(3.0) - 1.0)
       -0.577350269189626,   // -1.0 + 2.0 * C.x
        0.024390243902439    // 1.0 / 41.0
      );
      vec2 i  = floor(v + dot(v, C.yy));
      vec2 x0 = v - i + dot(i, C.xx);
      vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
      vec4 x12 = x0.xyxy + C.xxzz;
      x12.xy -= i1;
      i = mod289(i);
      vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
      vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
      m = m * m;
      m = m * m;
      vec3 x = 2.0 * fract(p * C.www) - 1.0;
      vec3 h = abs(x) - 0.5;
      vec3 ox = floor(x + 0.5);
      vec3 a0 = x - ox;
      m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
      vec3 g;
      g.x  = a0.x  * x0.x  + h.x  * x0.y;
      g.yz = a0.yz * x12.xz + h.yz * x12.yw;
      return 130.0 * dot(m, g);
    }

    // Seamless infinite-zoom fractal heightfield:
    // As phase advances 0 -> 1, each octave's frequency halves (2x zoom in),
    // octave 0 fades out cleanly to 0, and octave N-1 fades in from 0,
    // so wrapping phase mod 1 is mathematically seamless.
    float heightField(vec2 p, float phase) {
      float val = 0.0;
      const int OCTAVES = 9;
      for (int i = 0; i < OCTAVES; i++) {
        float u = float(i) - phase;
        float fadeIn  = smoothstep(-1.0, 0.8, u);
        float fadeOut = 1.0 - smoothstep(6.2, 8.0, u);
        float w = fadeIn * fadeOut;

        float freq = pow(2.0, u) * 0.52;
        float amp  = pow(0.54, u) * 0.42;

        // Keep North up (no rotation) so the coastline stays anchored NW -> SE
        vec2 q = p * freq;
        val += w * amp * snoise(q);
      }

      // Diagonal NW -> SE coastal slope: open water on bottom-left/left, land on top-right/right
      val += dot(p, vec2(0.52, 0.36));
      return val;
    }

    void main() {
      vec2 p = (vUv - 0.5) * 2.0;
      p.x *= uResolution.x / max(uResolution.y, 1.0);

      float phase = fract(uTime * 0.13);
      float h = heightField(p, phase);
      float fw = max(fwidth(h), 0.0004);

      // Base land / sea fill
      float landMask = smoothstep(-fw * 0.8, fw * 0.8, h);
      vec3 col = mix(uWaterBg, uLandBg, landMask);

      // Topographic elevation contours on land (h > 0)
      float cStep = 0.085;
      float cDist = abs(fract(h / cStep + 0.5) - 0.5) * cStep / fw;
      float topoLine = (1.0 - smoothstep(0.3, 1.15, cDist)) * smoothstep(0.0, 0.012, h);

      float idxStep = cStep * 4.0;
      float idxDist = abs(fract(h / idxStep + 0.5) - 0.5) * idxStep / fw;
      float idxLine = (1.0 - smoothstep(0.4, 1.25, idxDist)) * smoothstep(0.0, 0.018, h);

      col = mix(col, uContourInk, topoLine * 0.24);
      col = mix(col, uContourInk, idxLine * 0.34);

      // Engraved bathymetric coastal ripples in water (h < 0)
      float depth = -h;
      float wStep = 0.044;
      float wDist = abs(fract(depth / wStep + 0.5) - 0.5) * wStep / fw;
      float wFade = exp(-depth * 4.6) * smoothstep(0.0, 0.008, depth);
      float waterLine = (1.0 - smoothstep(0.3, 1.15, wDist)) * wFade;

      col = mix(col, uWaterInk, waterLine * 0.42);

      // Crisp primary coastline contour (h = 0)
      float shoreDist = abs(h) / fw;
      float shoreLine = 1.0 - smoothstep(0.65, 1.55, shoreDist);
      col = mix(col, uShoreInk, shoreLine * 0.92);

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const colors = getThemeColors();
  const uniforms = {
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(1, 1) },
    uWaterBg: { value: colors.waterBg },
    uLandBg: { value: colors.landBg },
    uShoreInk: { value: colors.shoreInk },
    uContourInk: { value: colors.contourInk },
    uWaterInk: { value: colors.waterInk },
  };

  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
  });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  scene.add(quad);

  function resize() {
    const rect = el.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));
    renderer.setSize(w, h, false);
    const dpr = renderer.getPixelRatio();
    uniforms.uResolution.value.set(w * dpr, h * dpr);
  }

  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(el);

  // Sync automatically with blog light/dark theme toggle
  const mo = new MutationObserver(() => {
    const c = getThemeColors();
    uniforms.uWaterBg.value.copy(c.waterBg);
    uniforms.uLandBg.value.copy(c.landBg);
    uniforms.uShoreInk.value.copy(c.shoreInk);
    uniforms.uContourInk.value.copy(c.contourInk);
    uniforms.uWaterInk.value.copy(c.waterInk);
    renderer.render(scene, camera);
  });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // Pause when scrolled offscreen; respect prefers-reduced-motion
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = true;
  let lastTs = 0;

  const io = new IntersectionObserver(
    (entries) => {
      visible = entries[0]?.isIntersecting ?? true;
      lastTs = performance.now();
    },
    { threshold: 0.05 }
  );
  io.observe(el);

  function tick(ts) {
    requestAnimationFrame(tick);
    if (!visible) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min((ts - lastTs) / 1000, 0.1);
    lastTs = ts;
    if (!reducedMotion) {
      uniforms.uTime.value += dt;
    }
    renderer.render(scene, camera);
  }

  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
