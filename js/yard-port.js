import * as T from 'three';
import { Fabrication, PI, randomSequence, surface, mesh, paint, groundMark } from './yard-kit.js';

const colors = [0xa63719, 0x235172, 0x1e5657, 0xbe5122, 0x823529, 0xd4c4a9, 0x263b51, 0x8a999d, 0x672a22];
const choose = random => colors[Math.floor(random() * colors.length)];

function pavement(scene, assets) {
  const fences = new Fabrication();
  const { diffuse, normal, roughness } = assets;
  for (const map of [diffuse, normal, roughness]) {
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(168, 6); map.anisotropy = 8;
  }
  const asphalt = surface(0xb5aeb0, 0.91, 0.09, {
    map: diffuse, normalMap: normal, normalScale: new T.Vector2(0.52, 0.52), roughnessMap: roughness,
  });
  const road = mesh(scene, new T.PlaneGeometry(1120, 40), asphalt, 0, 0, -12);
  road.rotation.x = -PI / 2; road.receiveShadow = true;
  const concrete = diffuse.clone(); concrete.repeat.set(48, 43);
  const yard = mesh(scene, new T.PlaneGeometry(1210, 1080), surface(0x978e86, 0.91, 0, { map: concrete }), -49, -0.04, 0);
  yard.rotation.x = -PI / 2; yard.receiveShadow = true;

  // A repeatable lane stencil with abraded paint, expansion joints and wheel paths.
  const markings = paint(2048, 512, (ctx, w, h) => {
    const random = randomSequence(295);
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = '#f0ead8'; ctx.fillRect(i * 1024, 2, 374, 9);
      for (const y of [180, 330]) {
        const g = ctx.createLinearGradient(0, y - 42, 0, y + 42);
        g.addColorStop(0, '#211b1b00'); g.addColorStop(0.48, '#14111955'); g.addColorStop(1, '#211b1b00');
        ctx.fillStyle = g; ctx.fillRect(0, y - 42, w, 84);
      }
    }
    ctx.fillStyle = '#f9f3dd';
    ctx.beginPath(); ctx.moveTo(828, 243); ctx.lineTo(1078, 243); ctx.lineTo(1047, 197);
    ctx.lineTo(1224, 256); ctx.lineTo(1047, 315); ctx.lineTo(1078, 269); ctx.lineTo(828, 269); ctx.fill();
    ctx.fillStyle = '#140e1833'; ctx.fillRect(392, 0, 3, h);
    for (let i = 0; i < 19000; i++) ctx.clearRect(random() * w, random() * h, random() * 6, 1 + random() * 3);
  });
  markings.wrapS = T.RepeatWrapping; markings.repeat.x = 25; markings.anisotropy = 8;
  for (const z of [0, -8, -16, -24]) {
    const lane = groundMark(scene, markings, 800, 8, 153, 0.012, z, 0.72);
    if (z < -8) lane.rotation.z = PI;
  }
  // Painted stowage bays and safety aprons on both sides of the quay.
  for (const z of [9, -41]) {
    for (let j = 0; j < 23; j++) {
      const x = 362 + j * 7.5;
      fences.box(0xc3b79a, x, -0.019, z, 0.113, 0.014, 16);
      fences.box(0xd09934, x + 3.65, -0.019, z + Math.sign(z) * 8, 7.3, 0.014, 0.193);
    }
  }
  for (const x of [479, 488, 519, 528]) {
    fences.box(0x5c534b, x, 0.024, 0, 0.305, 0.037, 340, 0, 'metal');
    fences.box(0xb8aaa0, x, 0.052, 0, 0.11, 0.02, 340, 0, 'metal');
  }
  for (const z of [3.64, -27.64, -12]) {
    for (const offset of [-0.13, 0.13]) fences.box(0xe5aa39, 160, 0.013, z + offset, 780, 0.012, 0.1);
  }
  for (const z of [6.45, -30.45]) {
    for (let i = 0; i < 181; i++) {
      const x = -180 + i * 4;
      if (x > 262 && x < 349 || x > 418) continue;
      fences.box(i % 2 ? 0x373a3a : 0xcfb589, x, 0.14, z, 3.97, 0.34, 0.47);
      if (i % 2 === 0) fences.box(0xffad48, x, 0.32, z, 0.24, 0.051, 0.18, 0, 'lit');
    }
  }
  fences.build(scene, false);
}

function stacks(scene, random, lite, backdrop) {
  const skin = paint(1024, 218, (ctx, w, h) => {
    ctx.fillStyle = '#e6e4e1'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 41; i++) {
      const x = i * 25;
      ctx.fillStyle = '#989590'; ctx.fillRect(x, 8, 13, 202);
      ctx.fillStyle = '#6d6962'; ctx.fillRect(x + 11, 8, 3, 202);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 14, 8, 2, 202);
    }
    ctx.fillStyle = '#635f5c'; ctx.fillRect(0, 0, w, 6); ctx.fillRect(0, h - 9, w, 9);
    ctx.fillStyle = '#fff'; ctx.fillRect(914, 21, 86, 8); ctx.fillRect(938, 34, 62, 8);
    for (let i = 0; i < 2000; i++) {
      ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.fillRect(random() * w, random() * h, 2, random() * 38);
    }
  });
  const slots = [];
  for (const side of (backdrop ? [-1] : [-1, 1])) for (let block = 0; block < (lite ? 3 : 5); block++) {
    for (let i = 0; i < 45; i++) {
      const x = -154 + 13 * i;
      if (i % 7 === 0 || (x > 252 && x < 359 && side < 0 && block < 2)) continue;
      for (let row = 0; row < 3; row++) {
        const z = side * (block * 22 + row * 2.76 + (side < 0 ? 44 : 61));
        const height = 1 + Math.floor(random() * 4);
        for (let k = 0; k < height; k++) slots.push([x, 1.3 + k * 2.61, z, choose(random)]);
      }
    }
  }
  const group = new T.InstancedMesh(new T.BoxGeometry(12.18, 2.58, 2.44), surface(0xffffff, 0.6, 0.2, { map: skin }), slots.length);
  const m = new T.Matrix4();
  slots.forEach(([x, y, z, color], i) => {
    group.setMatrixAt(i, m.makeTranslation(x, y, z));
    group.setColorAt(i, new T.Color(color).multiplyScalar(y < 3 ? 0.58 : 0.93));
  });
  group.receiveShadow = true; scene.add(group);
}

function cranes(scene, assets) {
  const structure = new Fabrication();
  const steel = 0x354c53, paintRed = 0xa4371c, cable = 0x26282c;
  for (const [x, z, angle] of [[-100,-120,1.57],[65,-132,1.57],[210,-130,1.57],[345,-118,1.57],[504,-155,0],[504,-103,0],[504,-53,0],[504,21,0],[504,80,0]]) {
    const crane = new Fabrication();
    const box = crane.box.bind(crane);
    for (const s of [-1, 1]) {
      for (const d of [-1, 1]) {
        const toe = [s * 12, 1.3, d * 8], shoulder = [s * 8, 44, d * 5];
        crane.beam(steel, toe, shoulder, 1.84);
        box(steel, toe[0], 1.72, toe[2], 3.6, 2.3, 8.2);
        box(0xe2a633, toe[0], 1, toe[2], 3.72, 0.35, 8.47);
        for (let j = -3; j <= 3; j++) crane.cylinder(0x10151c, toe[0], 0.49, toe[2] + j * 1.11, 0.536, 3.52, 'rubber', 'x', 10);
        for (const dz of [-3.8, 3.8]) box(0xffbf52, toe[0] - 1.86, 2.38, toe[2] + dz, 0.15, 0.23, 0.47, 0, 'lit');
        if (!angle) {
          groundMark(scene, assets.shadow, 8, 15, x + toe[0], -0.011, z + toe[2], 0.92);
          groundMark(scene, assets.shadow, 38, 29, x - 6, -0.017, z + 6, 0.28);
        }
        crane.beam(steel, [s * 11, 11, d * 7.4], [-s * 8, 43, d * 5], 0.64);
      }
      box(steel, 0, 12, s * 7.3, 24, 1.7, 1.21);
      box(paintRed, 13, 46, s * 4.6, 104, 2.36, 1.31);
      box(steel, 13, 50.3, s * 4.6, 104, 0.56, 0.52);
      for (let i = 0; i < 26; i++) crane.beam(paintRed, [i * 4 - 39, i % 2 ? 46 : 50, s * 4.6], [i * 4 - 35, i % 2 ? 50 : 46, s * 4.6], 0.32);
      crane.beam(paintRed, [-1, 46, s * 4.6], [9, 72, s * 4.6], 1.02);
      box(paintRed, 9, 59, s * 4.6, 1.58, 27, 1.54);
      for (const dx of [-35, -23, 36, 49, 63]) crane.beam(cable, [dx, 50, s * 4.6], [9, 71, s * 4.6], 0.23);
      for (const dx of [25, 32]) box(cable, dx, 36, s * 2.2, 0.084, 19, 0.087);
      box(0xff3c0e, 9, 73.32, s * 4.6, 0.66, 1, 0.66, 0, 'lit');
    }
    box(0xbfbeb8, -19, 52.3, 0, 16, 6.86, 10.2);
    box(steel, 9, 72.26, 0, 2.1, 1.2, 11.8);
    box(0xe9991b, 28.5, 26.6, 0, 9, 1.2, 5.4);
    box(0xffd397, 9, 44.5, 0, 3.84, 0.76, 4.2, 0, 'lit');
    const rig = crane.build(scene, false); rig.position.set(x, 0, z); rig.rotation.y = angle;
  }
  // Quay and a loaded vessel beyond the crane rails.
  const sea = mesh(scene, new T.PlaneGeometry(1300, 1350), surface(0x3b606d, 0.26, 0.35), 1190, -1.1, 0);
  sea.rotation.x = -PI / 2;
  structure.box(0x202b33, 582, 3.5, 13, 45, 16, 295);
  structure.box(0x9e391f, 582, 1.14, 13, 46, 3.2, 296);
  for (let j = 0; j < 78; j++) {
    structure.box(0xb7b2a7, 559, 12, -132 + j * 3.76, 0.09, 1.39, 0.09);
    structure.box(0xe1e0cb, 559, 12.74, -130 + j * 3.76, 0.086, 0.091, 3.81);
    if (j % 4 === 0) structure.box(0xffd283, 558.8, 10, -132 + j * 3.76, 0.24, 0.22, 0.88, 0, 'lit');
    structure.box(0x40424a, 551, 0.33, -132 + j * 3.76, 0.75, 0.74, 3.74);
  }
  for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) structure.box(0x18282c, 564.41, 18 + j * 5.1, -75 + i * 2.2, 0.26, 1.3, 1.65);
  structure.box(0xe0ddd2, 582, 24, -66, 35, 26, 22);
  structure.box(0x233949, 582, 35, -66, 41, 2.3, 26);
  structure.box(0xe1d4b9, 582, 36.75, -66, 42, 1.3, 27);
  for (let k = 0; k < 21; k++) {
    if (k === 4 || k === 5) continue;
    for (let j = 0; j < 3 + k % 3; j++) structure.box(colors[(k * 5 + j * 4) % colors.length], 574, 12.8 + j * 2.65, -119 + k * 13, 27, 2.58, 12.21);
  }
  structure.build(scene, false);
}

function floodlights(scene, backdrop) {
  const parts = new Fabrication();
  for (const z of (backdrop ? [-36] : [-36, 53])) for (let i = 0; i < 15; i++) {
    const x = i * 44 - 119;
    if ((x > 259 && x < 351) || (z > 0 && x > 359)) continue;
    parts.cylinder(0x595859, x, 13, z, 0.204, 26, 'metal', 'y', 8);
    parts.box(0x525354, x, 26, z, 4.5, 0.33, 1.84);
    for (const dx of [-1.64, -0.53, 0.53, 1.64]) {
      parts.box(0x23262b, x + dx, 26.53, z, 1.056, 0.88, 1.01);
      parts.box(0xffecd4, x + dx, 26.49, z - Math.sign(z) * 0.52, 0.95, 0.67, 0.079, 0, 'lit');
    }
    parts.box(0xf84424, x, 27.32, z, 0.23, 0.42, 0.23, 0, 'lit');
  }
  parts.build(scene, false);
}

function traffic(scene, random, assets) {
  // One shared tractor geometry, instanced across three lanes.
  const vehicle = new Fabrication();
  const box = vehicle.box.bind(vehicle);
  box(0x242830, 1, 1, 0, 15.31, 0.43, 2.35);
  box(0xd6d7d4, 7.7, 1.89, 0, 2.56, 2.34, 2.45, 0.16);
  box(0x1c2c3a, 8.03, 2.67, 0, 1.94, 0.98, 2.5);
  box(0xc8c3b8, 7.62, 3.38, 0, 2.56, 0.52, 2.48, 0.19);
  box(0x19202a, 9.011, 1.27, 0, 0.123, 1.25, 1.76);
  for (let i = 0; i < 6; i++) box(0x92918c, 9.083, 0.81 + i * 0.178, 0, 0.042, 0.055, 1.57, 0, 'metal');
  box(0xd9d8d1, 6.68, 2.44, 0, 0.85, 1.85, 2.5);
  box(0x313a43, 8.77, 3.13, 0, 0.76, 0.13, 2.65);
  for (const s of [-1, 1]) {
    box(0x232629, 8.69, 2.6, s * 1.41, 0.21, 0.65, 0.28);
    box(0xb7b3ad, 5.91, 0.78, s * 0.984, 1.25, 0.64, 0.55, 0, 'metal');
    box(0x5e6568, 0, 0.715, s * 1.064, 3.74, 0.25, 0.18);
    for (const dz of [0.24, 0.86]) box(0xa5a49e, -6.102, 2.57, s * dz, 0.067, 2.58, 0.05, 0, 'metal');
    for (const x of [-5.8, -1.2, 4.2]) box(0xff941c, x, 1.16, s * 1.22, 0.18, 0.074, 0.12, 0, 'lit');
    box(0xffedd8, 9, 0.94, s, 0.13, 0.19, 0.39, 0, 'lit');
    box(0xff2109, -6.68, 0.95, s, 0.095, 0.2, 0.42, 0, 'lit');
  }
  for (const x of [-5.6,-4.33,-3.06,3.86,5.12,7.67]) {
    vehicle.cylinder(0x17171a, x, 0.53, 0, 0.526, 2.51, 'rubber', 'z', 12);
    vehicle.cylinder(0x818689, x, 0.53, 0, 0.29, 2.55, 'metal', 'z', 12);
    vehicle.cylinder(0x343843, x, 0.53, 0, 0.19, 2.57, 'metal', 'z', 12);
  }
  const template = vehicle.build(new T.Group());
  const map = paint(512, 112, (ctx, w, h) => {
    ctx.fillStyle = '#ddd'; ctx.fillRect(0, 0, w, h);
    for (let x = 2; x < w; x += 12) { ctx.fillStyle = '#999'; ctx.fillRect(x, 4, 5, h - 8); }
  });
  const shell = mesh(template, new T.BoxGeometry(12.12, 2.59, 2.46), surface(0xffffff, 0.55, 0.21, { map }), 0, 2.55, 0);
  groundMark(template, assets.shadow, 18, 4.6, 1, 0.033, 0, 0.8);
  const fleet = Array.from({ length: 27 }, (_, i) => ({ lane: -8 * (i % 3 + 1), offset: Math.floor(i / 3) * 84 + (i % 3) * 25 + random() * 19 }));
  const segments = template.children.map(obj => {
    const group = new T.InstancedMesh(obj.geometry, obj.material, fleet.length);
    obj.updateMatrix();
    if (obj === shell) fleet.forEach((_, i) => group.setColorAt(i, new T.Color(choose(random))));
    group.castShadow = obj.castShadow || obj === shell;
    group.frustumCulled = false;
    scene.add(group);
    return { group, offset: obj.matrix };
  });
  const base = new T.Matrix4(), m = new T.Matrix4();
  return time => {
    fleet.forEach(({ lane, offset }, i) => {
      const east = lane === -8;
      const d = (offset + time * (east ? 8 : lane === -16 ? 7 : 9)) % 756;
      base.makeRotationY(east ? 0 : PI).setPosition(east ? d - 215 : 541 - d, 0, lane);
      for (const part of segments) part.group.setMatrixAt(i, m.multiplyMatrices(base, part.offset));
    });
    for (const part of segments) part.group.instanceMatrix.needsUpdate = true;
  };
}

export function createPort(scene, assets, lite, { backdrop = false } = {}) {
  const random = randomSequence(542);
  pavement(scene, assets); stacks(scene, random, lite, backdrop);
  floodlights(scene, backdrop); cranes(scene, assets);
  return traffic(scene, random, assets);
}
