import * as T from 'three';
import { Fabrication, PI, paint, mesh, surface, panel, flare, groundMark, lettering, randomSequence } from './yard-kit.js';

const iron = 0x27323c, alloy = 0x98a2a5, white = 0xe9e8df, amber = 0xf1a32c;
const smooth = T.MathUtils.smoothstep;
export const stops = { gate: 60, scale: 140, scanner: 226, hall: 306, release: 380 };

function logoSign(parent, logo, w, x, y, z, angle = 0) {
  const sign = new T.MeshBasicMaterial({ map: new T.Texture(logo), transparent: true, depthWrite: false });
  sign.map.colorSpace = T.SRGBColorSpace; sign.map.needsUpdate = true;
  panel(parent, sign, w, w * 0.43, x, y, z, angle);
}

function bollard(parts, x, z) {
  parts.cylinder(amber, x, 0.56, z, 0.119, 1.12, 'paint');
  for (const y of [0.48, 0.86]) parts.cylinder(iron, x, y, z, 0.121, 0.18, 'rubber');
  parts.cylinder(alloy, x, 0.09, z, 0.19, 0.18);
}

function checkpoint(scene, assets, origin, exit) {
  const gate = new T.Group(); scene.add(gate); gate.position.x = origin;
  const parts = new Fabrication();
  const box = parts.box.bind(parts);
  const lanes = exit ? [0, -8] : [0, -8, -16, -24];
  const mid = lanes.at(-1) / 2;
  const span = lanes.length * 8 + 0.9;
  // Cantilevered canopy, exposed rafters, inspection booths and OCR cameras.
  box(iron, 0, 7.78, mid, 9.8, 0.39, span);
  box(alloy, 0, 8.02, mid, 10, 0.11, span + 0.1, 0, 'metal');
  for (let i = -4; i <= 4; i++) box(alloy, i, 7.5, mid, 0.1, 0.2, span - 0.14, 0, 'metal');
  for (const x of [-4.85, 4.85]) {
    box(iron, x, 7.21, mid, 0.33, 1.53, span);
    box(amber, x, 6.53, mid, 0.36, 0.09, span, 0, 'lit');
  }
  // The front fascia is readable from the approach. The traffic lights are physical LEDs.
  box(iron, 0, 7.2, 4.34, 9.85, 1.53, 0.23);
  box(amber, 0, 6.53, 4.34, 9.87, 0.082, 0.26, 0, 'lit');
  panel(gate, lettering(exit ? 'RELEASE   /   05' : 'GATE   /   01'), 6.32, 0.91, 0, 7.29, 4.46);
  logoSign(gate, assets.logo, 1.96, -5.03, 7.24, 3.16, -PI / 2);
  for (const [i, lane] of lanes.entries()) {
    const z = lane - 4;
    box(0x999795, 0.5, 0.126, z, 14.7, 0.25, 2.12);
    for (const edge of [z - 1.07, z + 1.07]) {
      for (let j = 0; j < 18; j++) box(j % 2 ? amber : iron, -6.46 + j * 0.82, 0.13, edge, 0.814, 0.26, 0.1);
    }
    for (const x of [-3.45, 3.45]) {
      box(alloy, x, 3.84, z, 0.54, 7.62, 0.55, 0, 'metal');
      box(iron, x, 0.91, z, 0.73, 1.45, 0.72);
      for (const dz of [-1, 1]) parts.beam(alloy, [x, 4.97, z], [x, 7.53, z + 2.26 * dz], 0.24);
      box(0xffe6c4, x, 7.34, lane, 0.42, 0.12, 3, 0, 'lit');
      box(iron, x, 6.44, lane - 2, 0.12, 1.63, 0.12);
      box(white, x, 5.59, lane - 2, 0.69, 0.26, 0.3, 0.05, 'paint', 0.28);
      box(0x08151d, x - 0.34, 5.5, lane - 2, 0.055, 0.18, 0.2);
      bollard(parts, x * 1.68, z + 0.59); bollard(parts, x * 1.68, z - 0.59);
    }
    box(white, -0.3, 1.8, z, 3.77, 3.19, 1.8, 0.077);
    box(0x344753, -0.3, 2.38, z, 3.83, 1.39, 1.83, 0.036, 'glass');
    for (let j = 0; j < 9; j++) box(0xb0b4ae, -0.3, 0.41 + j * 0.14, z, 3.795, 0.017, 1.81);
    box(iron, -0.3, 1.68, z, 3.92, 0.09, 1.89);
    box(amber, -0.3, 1.56, z, 3.82, 0.081, 1.85);
    box(iron, -2.235, 2.41, z, 0.052, 1.41, 0.066);
    box(iron, -2.24, 2.92, z, 0.052, 0.055, 1.85);
    for (let j = 0; j < 4; j++) box(0x657074, -2.22, 1.28 - j * 0.058, z, 0.08, 0.033, 0.67);
    box(iron, -0.3, 3.43, z, 4.25, 0.21, 2.21);
    box(0xffd99a, -0.3, 3.28, z + 0.94, 3.85, 0.052, 0.05, 0, 'lit');
    for (let j = 0; j < 5; j++) box(iron, -2.15 + j * 0.925, 2.42, z + 0.93, 0.073, 1.43, 0.04);
    panel(gate, lettering((exit ? 'EXIT' : 'LANE') + '   0' + (i + 1), '#ffffff', '#172531', 512, 152), 3.35, 0.96, -5.023, 7.29, lane - 0.96, -PI / 2);
    const green = 0x00ed7e;
    for (const s of [-1, 1]) parts.beam(green, [-5.05, 7.45, lane + 1.23 + s * 0.24], [-5.05, 7.09, lane + 1.23], 0.1, 'lit');
    flare(gate, assets.glow, green, -5.1, 7.29, lane + 1.23, 1.8, 0.45);
    groundMark(gate, assets.shadow, 18, 3.7, 0, 0.024, z, 0.71);
  }
  box(amber, 2.33, 1, -3.16, 0.48, 1.6, 0.47);
  box(iron, 2.33, 1.84, -3.16, 0.5, 0.18, 0.49);
  parts.build(gate);
  const arm = new Fabrication();
  for (let j = 0; j < 12; j++) arm.box(j % 2 ? 0xe32b0f : white, 0, 0, 0.255 + j * 0.51, 0.106, 0.16, 0.51);
  const pivot = arm.build(gate); pivot.position.set(2.02, 1.56, -3.17);
  return (x) => {
    const approach = smooth(x - origin, -29, -10), leave = smooth(x - origin, 12, 26);
    pivot.rotation.x = -(approach - leave) * 1.48;
  };
}

function weighbridge(scene) {
  const scale = new T.Group(); scale.position.x = stops.scale; scene.add(scale);
  const parts = new Fabrication();
  const box = parts.box.bind(parts);
  box(iron, 0, 0.011, 0, 21, 0.02, 4.36);
  for (let j = 0; j < 10; j++) box(0x50545a, -9.27 + j * 2.06, 0.019, 0, 2.035, 0.022, 3.83, 0, 'metal');
  for (const s of [-1, 1]) {
    for (let j = 0; j < 42; j++) box(j % 2 ? amber : iron, -10.25 + j * 0.5, 0.096, s * 2.05, 0.497, 0.19, 0.24);
    for (const x of [-11.32, 11.32]) bollard(parts, x, 2.64 * s);
  }
  for (const x of [-1.6, 1.6]) parts.cylinder(alloy, x, 3.68, -4.6, 0.118, 7.36);
  box(iron, 0, 6.56, -4.62, 6.04, 2.51, 0.46);
  box(amber, 0, 7.84, -4.62, 6, 0.095, 0.48);
  parts.build(scale);
  const map = paint(768, 288, () => {});
  const ctx = map.image.getContext('2d');
  panel(scale, new T.MeshBasicMaterial({ map }), 5.79, 2.22, 0, 6.61, -4.375);
  let last = '';
  return (x) => {
    const value = (32.4 * smooth(x - stops.scale, -12, -1)).toFixed(1);
    if (value === last) return;
    last = value;
    ctx.fillStyle = '#081016'; ctx.fillRect(0, 0, 768, 288);
    ctx.fillStyle = '#f5f4ee'; ctx.font = 'bold 43px Rubik, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('02   /   WEIGHBRIDGE', 384, 65);
    ctx.fillStyle = '#ffb637'; ctx.font = 'bold 184px monospace';
    ctx.fillText(value + ' t', 384, 240); map.needsUpdate = true;
  };
}

function inspection(scene, assets) {
  const bay = new T.Group(); scene.add(bay); bay.position.x = stops.scanner;
  const parts = new Fabrication(); const box = parts.box.bind(parts);
  box(iron, 0, 3.92, -3.68, 3.41, 7.84, 1.61);
  for (const side of [-1, 1]) {
    box(white, side * 1.63, 4.01, -3.68, 0.39, 7.78, 1.72);
    box(0x12dcff, side * 0.91, 3.78, -2.82, 0.08, 6.72, 0.06, 0, 'lit');
    for (const z of [-2.72, 2.72]) bollard(parts, side * 3.05, z);
  }
  box(white, 0, 7.57, -0.52, 2.33, 1.35, 8.35);
  box(iron, 0, 6.5, 3.13, 1.67, 2.33, 0.94);
  box(0x29dfff, 0, 6.35, 3.64, 0.093, 1.94, 0.065, 0, 'lit');
  box(0x15dffe, 0, 6.83, 0, 0.16, 0.1, 5.67, 0, 'lit');
  parts.build(bay);
  panel(bay, lettering('03   /   X-RAY'), 4.48, 0.86, -1.17, 7.57, -0.38, -PI / 2);
  const sheet = panel(bay, new T.MeshBasicMaterial({
    color: 0x44efff, transparent: true, blending: T.AdditiveBlending, side: T.DoubleSide, depthWrite: false,
  }), 5.68, 6.72, 0, 3.41, 0, PI / 2);
  const laser = mesh(bay, new T.BoxGeometry(0.061, 6.75, 0.052), new T.MeshBasicMaterial({ color: 0xbfffff }), 0, 3.43, 1.42);
  const glow = flare(bay, assets.glow, 0x17c9ff, 0, 3.87, 1.56, 6, 0.68);
  const light = new T.PointLight(0x21c9ff, 0, 10, 1.55); light.position.set(0, 4.7, 1.7); bay.add(light);
  return (x) => {
    const amount = smooth(x - stops.scanner, -8, -4) * (1 - smooth(x - stops.scanner, 4, 9));
    sheet.material.opacity = 0.034 + amount * 0.17;
    light.intensity = 9 + amount * 135; glow.material.opacity = 0.2 + amount * 0.65;
    laser.visible = amount > 0;
    return amount;
  };
}

function offices(scene, assets) {
  const hall = new T.Group(); scene.add(hall); hall.position.set(stops.hall, 0, -38);
  const parts = new Fabrication(); const box = parts.box.bind(parts);
  const random = randomSequence(470);
  box(0x303943, 0, 6.6, -9.09, 59.8, 13.2, 17.6);
  for (let j = 0; j < 30; j++) {
    const x = j * 2 - 29;
    for (let r = 0; r < 3; r++) {
      const lit = random() > 0.76;
      box(lit ? (random() < 0.4 ? 0x996434 : 0x70472c) : 0x375264, x, 2.46 + r * 4.3, 0, 1.9, 3.69, 0.14, 0, lit ? 'lit' : 'glass');
      if (lit) {
        box(0xffe2ae, x, 3.06 + r * 4.3, 0.097, 1.34, 0.047, 0.04, 0, 'lit');
        for (let k = 0; k < 5; k++) box(0x8b715d, x, 1.35 + r * 4.3 + k * 0.077, 0.09, 1.89, 0.034, 0.04);
      }
      for (const dy of [0.48, 3.12]) box(iron, x, dy + r * 4.3, 0.12, 2.01, 0.118, 0.15);
    }
    box(alloy, x - 1, 6.6, 0.18, 0.114, 13.2, 0.53, 0, 'metal');
  }
  box(iron, 0, 13.51, -7, 62, 0.85, 22);
  box(0xffad44, 0, 13.24, 4.03, 61.99, 0.095, 0.11, 0, 'lit');
  box(white, 0, 4.67, 3.3, 39, 0.5, 6.5);
  box(iron, 0, 0.17, 4.83, 62, 0.34, 9.62);
  for (const s of [-1, 1]) {
    for (const x of [7, 17]) parts.cylinder(alloy, x * s, 2.25, 5.2, 0.22, 4.5);
    for (let i = 0; i < 14; i++) box(i % 2 ? iron : amber, (i + 0.5) * 2.2 * s, 0.17, 9.68, 2.2, 0.34, 0.11);
    for (let i = 0; i < 6; i++) box(0xffce89, (i + 0.5) * 3 * s, 4.39, 5.71, 1.91, 0.08, 0.27, 0, 'lit');
  }
  box(0x152431, 0, 8.84, 0.55, 27, 4.02, 0.66);
  parts.build(hall);
  logoSign(hall, assets.logo, 6.18, -9.3, 8.94, 0.93);
  panel(hall, lettering('04    /    SINGLE WINDOW', '#fcf7eb', '#152431'), 17.36, 2.2, 3.17, 8.78, 0.91);
  const lights = [];
  for (let i = 0; i < 6; i++) {
    const mat = new T.MeshBasicMaterial({ color: 0xffb336 });
    lights.push(mesh(hall, new T.BoxGeometry(5.24, 0.25, 0.1), mat, -14.2 + i * 5.68, 4.65, 6.61));
  }
  return (x) => lights.forEach((light, i) => light.material.color.setHex(x > stops.hall - 5 + i * 1.9 ? 0x23fa9c : 0xffa943));
}

export function createStations(scene, assets) {
  const entry = checkpoint(scene, assets, stops.gate, false);
  const exit = checkpoint(scene, assets, stops.release, true);
  const weigh = weighbridge(scene);
  const scan = inspection(scene, assets);
  const hall = offices(scene, assets);
  return x => { entry(x); weigh(x); hall(x); exit(x); return scan(x); };
}
