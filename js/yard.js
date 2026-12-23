// Five-station scroll film. Local HDR lighting, a scale model in metres and
// reversible camera moves keep the same physical scene throughout the trip.
import * as T from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { flare, shadowMap, softSpot } from './yard-kit.js';
import { createTruck } from './yard-truck.js';
import { createPort } from './yard-port.js';
import { createStations, stops } from './yard-stations.js';

const clamp = T.MathUtils.clamp;
const { gate, scale, scanner, hall, release } = stops;
// Progress, trailer centre, camera offset X/Y/Z, subject offset X/Y/Z, lens FOV.
// The cab is 9 m ahead of the trailer centre. Leave room for it at each approach.
const shots = [
  [0,    -10,          -39, 17,  33,   16,  3, -6,  39],
  [0.07, gate - 26,    -22, 7,   15,   7,   2, -1,  38],
  [0.13, gate - 10,    -12, 3.4, 16,   4,   2.5,-1, 37],
  [0.19, gate + 4,       6, 4.5, 20,   1,   2.4, 0, 36],
  [0.25, scale - 38,    18, 1.8,  8.9, 5.2, 1.95,0, 32],
  [0.32, scale - 1,     14, 4.8, 19,   2,   2.85,0, 38],
  [0.39, scale + 2.4,    4, 9.4, 22,   1.75,2.7,-1, 36],
  [0.46, scanner - 44, -13, 5,   15,   2,   2.1, 0, 35],
  [0.51, scanner - 9,  -14, 3.1, 18,   2.5, 3,   0, 39],
  [0.56, scanner,       -1, 3.6, 20,   1.2, 2.5, 0, 39],
  [0.62, scanner + 7,   13, 4,   16,   1,   2.7, 0, 37],
  [0.68, hall - 28,     22, 7.9, 16,   3,   2.5,-1, 34],
  [0.75, hall - 3,       6, 5.7, 28,   0,   3, -10, 36],
  [0.82, hall + 5,     -10, 3.9, 23,   1.1, 2,  -8, 37],
  [0.878,release - 15, -18, 6.6, 14,   6,   2.4, 0, 37],
  [0.92, release + 4,  -12, 3.1, 16,   4,   2.5, 0, 36],
  [0.96, release + 35, -21, 9,   16,   9,   4,  -3, 39],
  [1,    450,          -40, 17,  30,  19,   6, -13, 45],
];

// Monotone Hermite interpolation slows the rig at inspections without
// stopping at every camera key or overshooting a station on a reverse scroll.
function slope(i, col) {
  const row = shots[i], prev = shots[i - 1], next = shots[i + 1];
  const a = prev && (row[col] - prev[col]) / (row[0] - prev[0]);
  const b = next && (next[col] - row[col]) / (next[0] - row[0]);
  if (!prev) return b;
  if (!next) return a;
  return a * b > 0 ? (2 * a * b) / (a + b) : 0;
}

function sample(progress) {
  let i = 0;
  while (i < shots.length - 2 && shots[i + 1][0] < progress) i++;
  const a = shots[i], b = shots[i + 1], span = b[0] - a[0];
  const t = clamp((progress - a[0]) / span, 0, 1);
  return a.map((value, col) => T.MathUtils.lerp(value, b[col], t * t * (3 - 2 * t))
    + span * t * (1 - t) * ((1 - t) * slope(i, col) - t * slope(i + 1, col)));
}

async function loadAssets(lite) {
  const texture = new T.TextureLoader();
  const [sky, diffuse, normal, roughness, logo] = await Promise.all([
    new RGBELoader().loadAsync(lite ? 'media/yard/sky-mobile.hdr' : 'media/yard/sky.hdr'),
    texture.loadAsync('media/yard/asphalt-diff.jpg'),
    texture.loadAsync('media/yard/asphalt-nor_gl.jpg'),
    texture.loadAsync('media/yard/asphalt-rough.jpg'),
    new T.ImageLoader().loadAsync('assets/gwc-logo-white.svg'),
  ]);
  diffuse.colorSpace = T.SRGBColorSpace;
  return { sky, diffuse, normal, roughness, logo, glow: softSpot(), shadow: shadowMap() };
}

function atmosphere(scene, renderer, { sky, glow }, lite) {
  // Mirror the panorama so the sun is behind the port, and the sun glints in
  // the same direction on the windscreen, metalwork and tarmac.
  const { width, height, data } = sky.image;
  const line = new Uint16Array(width * 4);
  for (let y = 0; y < height; y++) {
    const first = y * width * 4;
    line.set(data.subarray(first, first + width * 4));
    for (let x = 0; x < width; x++) {
      const dest = first + x * 4, src = (width - 1 - x) * 4;
      for (let c = 0; c < 4; c++) data[dest + c] = line[src + c];
    }
  }
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(sky).texture;
  pmrem.dispose();

  const dome = new T.Mesh(new T.SphereGeometry(1250, 48, 24), new T.ShaderMaterial({
    depthWrite: false, side: T.BackSide, uniforms: { panorama: { value: sky } },
    vertexShader: `varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `uniform sampler2D panorama;
      varying vec3 direction;
      void main() {
        vec3 ray = normalize(direction);
        vec2 uv = vec2(atan(ray.z,ray.x)*0.15915494, asin(max(ray.y, 0.0))*0.31830989) + 0.5;
        vec3 sky = texture2D(panorama, uv).rgb;
        float horizon = exp(-max(0., ray.y)*6.5);
        sky *= mix(vec3(.23,.25,.35), vec3(.95,.47,.23), horizon);
        sky = mix(sky,vec3(.79,.46,.28),1.0-smoothstep(0.,.06,ray.y));
        float distanceToSun = length(ray - normalize(vec3(76.,17.,-65.)));
        sky += vec3(1.,.52,.18) * (.018 / (.004 + distanceToSun * distanceToSun)
          + 14. * (1. - smoothstep(.014,.016,distanceToSun)));
        gl_FragColor = vec4(sky,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  scene.add(dome);
  scene.fog = new T.FogExp2(0xe4ac8a, 0.0045);
  scene.add(new T.HemisphereLight(0xe0e6ff, 0x805858, 0.47));
  const sun = new T.DirectionalLight(0xffb366, 4.4);
  const glare = flare(scene, glow, 0xff9048, 0, 0, 0, 103, 0.39);
  glare.material.fog = false;
  sun.castShadow = true;
  const size = lite ? 1024 : 2048;
  sun.shadow.mapSize.set(size, size);
  Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 32, bottom: -32, near: 0.5, far: 200 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00015; sun.shadow.normalBias = 0.028;
  scene.add(sun, sun.target);
  return (camera, x) => {
    dome.position.copy(camera.position);
    sun.target.position.set(x, 1, 0);
    sun.position.set(x + 76, 21, -65);
    glare.position.set(76, 17, -65).add(camera.position);
  };
}

// Capture the terminal once for the cab glass and chrome. Reflections then
// track the viewing angle without rendering six extra views on every frame.
function captureYard(scene, renderer) {
  const cube = new T.WebGLCubeRenderTarget(128, { type: T.HalfFloatType });
  const probe = new T.CubeCamera(0.5, 1600, cube);
  probe.position.set(gate + 21, 2.65, 0);
  renderer.shadowMap.enabled = false;
  probe.update(renderer, scene);
  renderer.shadowMap.enabled = true;
  const pmrem = new T.PMREMGenerator(renderer);
  const reflections = pmrem.fromCubemap(cube.texture).texture;
  cube.dispose(); pmrem.dispose();
  return reflections;
}

export async function createYard(canvas, { lite = false, onProgress = () => {} } = {}) {
  const assets = await loadAssets(lite);
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.93;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(38, 1, 0.25, 1600);
  const light = atmosphere(scene, renderer, assets, lite);
  const traffic = createPort(scene, assets, lite);
  const station = createStations(scene, assets);
  if (!lite && renderer.extensions.has('EXT_color_buffer_float')) {
    traffic(0); station(-10);
    assets.reflections = captureYard(scene, renderer);
  }
  const truck = createTruck(scene, assets);
  scene.traverse(obj => {
    if (obj.material?.isMeshStandardMaterial) obj.material.envMapIntensity = obj.material.envMap ? 1.12 : 0.57;
  });

  let target = 0, progress = 0, visible = false, raf = 0, time = 0, last = 0;
  function resize() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    const pixelBudget = lite ? 1100000 : 2800000;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(pixelBudget / (w * h))));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.setViewOffset(w, h, 0, h * (w < h ? 0.108 : 0.069), w, h);
  }
  resize(); new ResizeObserver(resize).observe(canvas);

  let reported = -1;
  function render(p) {
    const [, x, dx, dy, dz, tx, ty, tz, fov] = sample(p);
    const portrait = clamp((1.45 - camera.aspect) / 1.05, 0, 1);
    const distance = (1 + portrait * 0.9) * Math.max(1, 0.47 / camera.aspect);
    const focusX = T.MathUtils.lerp(tx, 1.45 + dx * 0.063, portrait);
    camera.fov = fov + portrait * 19;
    camera.updateProjectionMatrix();
    camera.position.set(x + focusX + (dx - tx) * distance, dy + portrait * 1.6, tz + (dz - tz) * distance);
    camera.lookAt(x + focusX, ty, tz);
    light(camera, x); traffic(time); truck(x, station(x));
    renderer.render(scene, camera);
    if (reported === -1) canvas.classList.add('ready');
    if (reported !== p) { reported = p; onProgress(p); }
  }

  function frame(now) {
    const dt = clamp((now - last) / 1000, 0, 0.1); last = now;
    time += dt;
    progress = T.MathUtils.damp(progress, target, 10, dt);
    if (Math.abs(progress - target) < 0.00002) progress = target;
    render(progress);
    raf = requestAnimationFrame(frame);
  }
  return {
    setProgress(v) { target = clamp(v, 0, 1); },
    setVisible(v) {
      if (v === visible) return;
      visible = v;
      if (v) {
        progress = target; last = performance.now();
        raf = requestAnimationFrame(frame);
      } else { cancelAnimationFrame(raf); raf = 0; }
    },
    renderAt(v) { progress = target = clamp(v, 0, 1); render(progress); },
    resize,
  };
}
