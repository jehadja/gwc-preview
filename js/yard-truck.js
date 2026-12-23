import * as T from 'three';
import { Fabrication, PI, randomSequence, surface, mesh, panel, paint, groundMark, flare, lettering } from './yard-kit.js';

const ivory = 0xf3eee4, ink = 0x121821, chrome = 0xb9c0c2, seal = 0x090b0f, amber = 0xff9618;
const red = 0xbd3612, rail = 0x9b2a0e;

function buildCab(body) {
  const box = body.box.bind(body);
  // Sleeper, lower valance and a raked greenhouse with a roof deflector.
  box(ivory, 7.72, 1.67, 0, 2.51, 1.21, 2.48, 0.15);
  box(ivory, 6.98, 2.66, 0, 1.12, 1.95, 2.46, 0.12);
  box(ivory, 7.53, 3.47, 0, 2.23, 0.59, 2.47, 0.2);
  box(ivory, 7.15, 3.78, 0, 1.56, 0.33, 2.37, 0.15, 'paint', -0.09);
  box(ink, 8.02, 2.76, 0, 1.52, 1.21, 2.42, 0.14);
  box(ink, 8.79, 2.76, 0, 0.12, 1.24, 2.39, 0.055, 'rubber', 0.19);
  box(0x243b4a, 8.862, 2.75, 0, 0.044, 1.09, 2.25, 0.02, 'glass', 0.19);
  box(ink, 8.72, 3.34, 0, 0.4, 0.13, 2.5, 0.055, 'paint', 0.13);
  // Recessed wheel wells with a separate front bumper and curved wing trim.
  box(ink, 7.77, 0.76, 0, 2.47, 0.72, 1.59, 0.09);
  box(ivory, 8.61, 0.76, 0, 0.84, 0.72, 2.48, 0.092);
  box(ivory, 6.71, 0.76, 0, 0.42, 0.72, 2.48, 0.07);
  box(ink, 8.98, 1.19, 0, 0.17, 1.48, 1.8, 0.08, 'rubber');
  box(seal, 9.063, 1.1, 0, 0.035, 1.18, 1.64, 0, 'rubber');
  for (let j = 0; j < 6; j++) {
    const y = 0.65 + j * 0.192;
    box(0x202731, 9.104, y, 0, 0.072, 0.085, 1.615 - j * 0.021, 0, 'rubber');
    box(0x87929c, 9.142, y + 0.032, 0, 0.01, 0.014, 1.591 - j * 0.021, 0, 'metal');
  }
  for (const z of [-0.64, -0.33, 0, 0.33, 0.64]) box(0x1d2023, 9.088, 1.11, z, 0.012, 1.15, 0.021, 0, 'rubber');
  box(chrome, 9.083, 1.86, 0, 0.05, 0.065, 1.77, 0, 'metal');
  box(ink, 9.015, 0.39, 0, 0.12, 0.105, 2.28);
  for (const s of [-1, 1]) {
    const z = s * 1.23;
    box(0x142938, 8.03, 2.73, z, 1.23, 0.95, 0.034, 0.016, 'glass');
    box(ivory, 8.76, 2.73, z, 0.13, 1.23, 0.04, 0.016, 'paint', 0.19);
    box(ink, 7.63, 2.76, z * 1.02, 0.064, 1.03, 0.03);
    box(0x777c82, 7.34, 1.87, z * 1.01, 0.017, 0.77, 0.015);
    box(ink, 7.56, 2.04, z * 1.02, 0.23, 0.07, 0.04, 0.019);
    for (const y of [2.19, 3.19]) box(ink, 8.62, y, s * 1.41, 0.06, 0.055, 0.43);
    box(ink, 8.62, 2.68, s * 1.57, 0.22, 0.78, 0.24, 0.09);
    box(chrome, 8.505, 2.69, s * 1.57, 0.02, 0.66, 0.18, 0, 'glass');
    box(ink, 8.96, 0.91, s * 1.01, 0.16, 0.4, 0.43, 0.07);
    box(0xe8f6ff, 9.049, 0.94, s * 1.01, 0.034, 0.155, 0.337, 0.014, 'lit');
    box(0xd4f7ff, 9.06, 0.775, s * 1.01, 0.035, 0.03, 0.34, 0, 'lit');
    box(amber, 9.04, 1.101, s * 1.03, 0.032, 0.048, 0.32, 0, 'lit');
    box(ink, 8.54, 0.76, s * 1.236, 0.52, 0.57, 0.05);
    for (const y of [0.52, 0.73, 0.94]) box(chrome, 8.54, y, s * 1.26, 0.5, 0.043, 0.1, 0, 'metal');
    for (let i = 0; i < 3; i++) box(i ? 0x602660 : 0xe16e32, 6.79 + i * 0.17, 1.74, s * 1.25, 0.098, 0.75, 0.02, 0, 'paint', 0.46);
    body.beam(seal, [9.006, 2.27, s * 0.45 - 0.42], [8.98, 2.39, s * 0.45 + 0.44], 0.023, 'rubber');
    body.beam(seal, [9.019, 2.19, s * 0.45 - 0.23], [9.003, 2.33, s * 0.45], 0.032, 'rubber');
    // Fuel tanks, anti-slip treads, mudguards.
    box(chrome, 6.03, 0.76, s * 0.92, 1.47, 0.69, 0.68, 0.14, 'metal');
    for (const x of [5.58, 6.48]) box(ink, x, 0.76, s * 0.92, 0.08, 0.703, 0.7, 0.12);
    for (const [radius, width, color] of [[0.58, 0.065, ink], [0.667, 0.037, ivory]]) {
      const arch = new T.TorusGeometry(radius, width, 8, 30, PI);
      body.add(arch.translate(7.56, 0.526, s * 1.188), color);
    }
    box(0x716d6a, 8.026, 1.362, s * 1.244, 1.38, 0.013, 0.012);
    box(ink, 8.638, 1.84, s * 1.243, 0.017, 0.74, 0.018);
    box(0x455364, 7.786, 1.82, s * 1.247, 0.425, 0.098, 0.02);
    box(amber, 8.665, 1.398, s * 1.251, 0.161, 0.052, 0.015, 0, 'lit');
    for (let i = 0; i < 4; i++) box(0x33414b, 6.74, 3.23 - i * 0.078, s * 1.24, 0.26, 0.032, 0.027);
    for (const [x, w] of [[-3.87, 4.04], [3.98, 2.61]]) {
      box(ink, x, 1.117, s * 0.992, w, 0.082, 0.54);
      box(ink, x - w / 2, 0.63, s * 0.992, 0.05, 0.92, 0.53);
    }
  }
  for (const z of [-1, -0.33, 0.33, 1]) box(amber, 8.655, 3.51, z, 0.04, 0.045, 0.14, 0, 'lit');
}

function buildChassis(body) {
  const box = body.box.bind(body);
  box(ink, 0.87, 0.94, 0, 14.42, 0.38, 1.4);
  box(0x363d44, -0.04, 1.2, 0, 12.48, 0.145, 2.45);
  box(ink, -6.26, 0.9, 0, 0.18, 0.55, 2.46);
  box(chrome, -6.35, 0.49, 0, 0.14, 0.14, 2.33, 0, 'metal');
  for (const s of [-1, 1]) {
    for (let i = 0; i < 24; i++) box(i % 2 ? 0xc02512 : 0xf7eed8, -5.98 + i * 0.513, 1.203, 1.233 * s, 0.49, 0.064, 0.01);
    for (const x of [-5.9, -3.75, -1.65, 0.66, 2.7, 5.21]) box(amber, x, 1.1, 1.235 * s, 0.125, 0.066, 0.045, 0, 'lit');
    for (const y of [0.46, 0.68]) box(chrome, 0.25, y, s * 1.07, 3.47, 0.128, 0.078, 0, 'metal');
    for (const x of [-1.24, 0.67, 1.78]) box(ink, x, 0.77, s * 0.98, 0.095, 0.74, 0.13);
    for (let i = 0; i < 3; i++) box(i === 2 ? amber : 0xff1304, -6.364, 0.86, s * (0.71 + 0.168 * i), 0.025, 0.135, 0.14, 0, 'lit');
    for (let i = 0; i < 5; i++) box(i % 2 ? 0xea3c16 : 0xe5e4c9, -6.43, 0.49, s * (0.28 + i * 0.19), 0.02, 0.11, 0.17);
  }
}

function wheelSet(parent) {
  const rim = new Fabrication();
  rim.cylinder(0x141518, 0, 0, 0, 0.511, 0.31, 'rubber', 'z', 40);
  for (const z of [-0.111, -0.035, 0.041, 0.117]) rim.cylinder(0x1b1c1f, 0, 0, z, 0.523, 0.064, 'rubber', 'z', 40);
  for (const [r, z, color, material] of [[0.465, 0.15, 0x202125, 'rubber'], [0.39, 0.16, 0x16171c, 'rubber'], [0.312, 0.17, chrome], [0.277, 0.18, 0x575e65], [0.239, 0.191, chrome], [0.117, 0.212, 0x414953]]) {
    rim.cylinder(color, 0, 0, z, r, 0.034, material, 'z', 32);
  }
  for (let j = 0; j < 10; j++) {
    const a = j * PI / 5;
    for (const [r, z, size, col] of [[0.208, 0.211, 0.028, ink], [0.147, 0.226, 0.016, 0xe2e7ed]]) {
      rim.cylinder(col, r * Math.sin(a), r * Math.cos(a), z, size, 0.028, 'metal', 'z', 8);
    }
  }
  const wheel = rim.build(new T.Group());
  const matrices = [];
  for (const x of [-5.19, -3.88, -2.57, 3.33, 4.62, 7.56]) {
    for (const s of [-1, 1]) matrices.push(new T.Matrix4().makeRotationY(s > 0 ? 0 : PI).setPosition(x, 0.526, s * 1.045));
  }
  const parts = wheel.children.map(({ geometry, material }) => {
    const wheels = new T.InstancedMesh(geometry, material, matrices.length);
    wheels.castShadow = true; wheels.receiveShadow = true;
    parent.add(wheels); return wheels;
  });
  const roll = new T.Matrix4(); const transform = new T.Matrix4();
  return (x) => {
    roll.makeRotationZ(-x / 0.523);
    matrices.forEach((m, i) => {
      transform.multiplyMatrices(roll, m).copyPosition(m);
      parts.forEach(part => part.setMatrixAt(i, transform));
    });
    parts.forEach(part => { part.instanceMatrix.needsUpdate = true; });
  };
}

// Baked enamel, vertical weather streaks and stencilled identification.
function containerSkin(logo) {
  const random = randomSequence(718);
  return paint(2048, 436, (ctx, w, h) => {
    ctx.fillStyle = '#ce461c'; ctx.fillRect(0, 0, w, h);
    ctx.drawImage(logo, 146, 88, 580, 249);
    ctx.fillStyle = '#fae9cd'; ctx.font = 'bold 32px monospace';
    ctx.fillText('GWCU  021784  6', 1650, 63); ctx.fillText('45G1', 1650, 105);
    ctx.fillStyle = '#ffc334'; ctx.fillRect(1881, 125, 62, 67);
    ctx.fillStyle = '#242120'; ctx.font = 'bold 23px monospace'; ctx.fillText('2.9m', 1885, 151); ctx.fillText("9'6", 1890, 181);
    for (let i = 0; i < 8200; i++) {
      const x = random() * w, y = (random() ** 4) * h;
      ctx.fillStyle = random() > 0.2 ? 'rgba(41,12,7,.11)' : 'rgba(255,207,133,.19)';
      ctx.fillRect(x, random() > 0.45 ? y : h - y, 0.4 + random() * 3, 1 + random() ** 5 * 67);
    }
    for (let i = 0; i < 42; i++) {
      const x = i * w / 42;
      ctx.fillStyle = 'rgba(35,8,3,.19)'; ctx.fillRect(x + 12, 0, 25, h);
      ctx.fillStyle = 'rgba(255,206,128,.15)'; ctx.fillRect(x + 46, 0, 2, h);
    }
    const shade = ctx.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, '#2b0c04a0'); shade.addColorStop(0.07, '#2b0c0400');
    shade.addColorStop(0.85, '#2b0c0410'); shade.addColorStop(1, '#2b0c0480');
    ctx.fillStyle = shade; ctx.fillRect(0, 0, w, h);
  });
}

function buildContainer(truck, logo) {
  const ribs = new T.PlaneGeometry(12.04, 2.48, 42 * 4, 1);
  const positions = ribs.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const k = i % 169 % 4;
    positions.setZ(i, k === 1 || k === 2 ? -0.052 : 0);
  }
  ribs.computeVertexNormals();
  const shell = new T.Group(); truck.add(shell);
  const skin = surface(0xffffff, 0.46, 0.23, { map: containerSkin(logo) });
  const frame = new Fabrication();
  for (const s of [-1, 1]) {
    const wall = mesh(shell, ribs, skin, 0, 2.58, s * 1.218);
    wall.rotation.y = s > 0 ? 0 : PI; wall.castShadow = wall.receiveShadow = true;
    for (const y of [1.33, 3.826]) frame.box(rail, 0, y, s * 1.183, 12.18, 0.105, 0.1);
    for (const x of [-6.03, 6.03]) {
      frame.box(red, x, 2.58, 1.157 * s, 0.17, 2.53, 0.164);
      for (const y of [1.346, 3.8]) {
        frame.box(rail, x, y, s * 1.158, 0.184, 0.132, 0.18);
        frame.box(ink, x, y, s * 1.252, 0.091, 0.049, 0.01);
      }
    }
    frame.box(rail, -6.02, 2.58, s * 0.58, 0.085, 2.45, 1.143);
    for (const y of [1.86, 2.58, 3.29]) frame.box(red, -6.09, y, s * 0.579, 0.05, 0.54, 1.02);
    for (const z of [0.205, 0.873]) {
      frame.cylinder(chrome, -6.161, 2.57, s * z, 0.027, 2.4);
      for (const y of [1.46, 2.04, 2.86, 3.69]) frame.box(0x695a51, -6.161, y, s * z, 0.073, 0.099, 0.094, 0, 'metal');
      frame.box(chrome, -6.21, 1.985, s * (z + (z > 0.5 ? -0.14 : 0.14)), 0.045, 0.057, 0.32, 0, 'metal');
    }
    for (const y of [1.59, 2.29, 3.02, 3.58]) frame.box(chrome, -6.136, y, s * 1.067, 0.071, 0.092, 0.21, 0, 'metal');
  }
  frame.box(red, 6.04, 2.58, 0, 0.06, 2.53, 2.34);
  frame.box(red, 0, 3.796, 0, 12, 0.079, 2.29);
  for (let i = 0; i < 40; i++) frame.box(0xcd411b, -5.86 + i * 0.3, 3.85, 0, 0.165, 0.031, 2.05);
  frame.build(shell);
  panel(shell, lettering('GWCU 021784 6', '#ffffff', '#992f11', 512, 96), 0.99, 0.18, -6.13, 3.49, 0.57, -PI / 2);

  // Reveal two rows of palletised freight only inside the scanner.
  const cargo = new Fabrication();
  for (let j = 0; j < 10; j++) for (const s of [-1, 1]) {
    const x = -5.25 + j * 1.16;
    const h = 0.95 + (j * 7 % 6) * 0.18;
    cargo.box(0x80dfea, x, 1.44, s * 0.541, 1.1, 0.15, 0.96);
    cargo.box(0x36acce, x, 1.56 + h / 2, s * 0.541, 1.01, h, 0.9);
    for (const dx of [-0.29, 0.29]) cargo.box(0xa2f8ff, x + dx, 1.56 + h / 2, s * 0.541, 0.041, h + 0.02, 0.93, 0, 'lit');
  }
  const crates = cargo.build(truck, false);
  const edges = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(12.2, 2.58, 2.45)), new T.LineBasicMaterial({ color: 0xa6ffff, transparent: true }));
  edges.position.y = 2.58; crates.add(edges);
  return (amount) => {
    crates.visible = amount > 0;
    edges.material.opacity = amount;
    const translucent = amount > 0;
    if (skin.transparent !== translucent) {
      skin.transparent = translucent; skin.depthWrite = !translucent; skin.needsUpdate = true;
    }
    skin.opacity = 1 - amount * 0.94;
  };
}

export function createTruck(scene, assets, { loaded = true } = {}) {
  const truck = new T.Group(); scene.add(truck);
  const chassis = new Fabrication();
  buildCab(chassis); buildChassis(chassis);
  const cab = chassis.build(truck);
  if (assets.reflections) {
    for (const { material } of cab.children) {
      if (material.metalness > 0.4) material.envMap = assets.reflections;
    }
  }
  const turn = wheelSet(truck);
  const scan = loaded ? buildContainer(truck, assets.logo) : null;
  panel(truck, lettering('G W C', '#f1f1f1', '#18202b', 256, 64), 0.65, 0.15, 9.153, 1.674, 0, PI / 2);
  panel(truck, lettering('IQ  8317', '#172134', '#ffce62', 256, 64), 0.52, 0.125, 9.122, 0.537, 0, PI / 2);
  panel(truck, lettering('IQ  8317', '#172134', '#ffce62', 256, 64), 0.54, 0.14, -6.371, 0.82, 0, -PI / 2);
  groundMark(truck, assets.shadow, 18.32, 4.7, 1.38, 0.035, 0, 0.94);
  for (const s of [-1, 1]) {
    flare(truck, assets.glow, 0xfff6e4, 9.13, 0.96, s * 1.02, 1.65, 0.48);
    flare(truck, assets.glow, 0xff2208, -6.39, 0.88, s * 0.82, 1.16, 0.56);
  }
  const beam = new T.SpotLight(0xffeedb, 320, 38, 0.51, 0.86, 1.75);
  beam.position.set(9.3, 1.07, 0); beam.target.position.set(23, 0, 0); truck.add(beam, beam.target);
  return (x, amount) => { truck.position.x = x; turn(x); scan?.(amount); };
}
