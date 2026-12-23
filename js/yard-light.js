import * as T from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { flare, shadowMap, softSpot } from './yard-kit.js';

export async function loadAssets(lite) {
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

export function atmosphere(scene, renderer, { sky, glow }, lite) {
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
