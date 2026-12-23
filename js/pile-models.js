// Dimensions of a standard twenty-foot container, in metres.
import * as T from 'three';
import { PI, Fabrication, paint, groundMark, lettering, mesh, panel, surface, randomSequence, flare } from './yard-kit.js';
import { createPort } from './yard-port.js';
import { createTruck } from './yard-truck.js';

export const LENGTH = 6.058, HEIGHT = 2.591, WIDTH = 2.438;
export const PITCH = 7.4, ROW = 5.25, TIERS = 3;
const dark = 0x192028, zinc = 0xafb6b6, yellow = 0xf4a21b;
const finishes = ['#bd4523', '#235270', '#13817b', '#cd8a24', '#793738', '#446381', '#e46126', '#297068'];

function wallMap(logo, index) {
  const random = randomSequence(57 + index);
  return paint(1024, 438, (ctx, w, h) => {
    ctx.fillStyle = finishes[index]; ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 0.88;
    if (index % 3 === 0) ctx.drawImage(logo, 85, 127, 411, 177);
    else {
      ctx.fillStyle = '#eee9dc';
      ctx.font = 'bold 38px monospace'; ctx.fillText('GWCU', 40, 63);
      ctx.font = 'bold 24px monospace'; ctx.fillText('22G1', 40, 97);
    }
    ctx.fillStyle = '#fff4dc'; ctx.font = 'bold 23px monospace';
    ctx.fillText('GWCU ' + (218943 + index * 794) + ' ' + index, 795, 43);
    ctx.fillText('22G1', 796, 76);
    ctx.fillStyle = '#ffc928'; ctx.fillRect(941, 90, 48, 58);
    ctx.fillStyle = '#222'; ctx.font = 'bold 17px monospace'; ctx.fillText('2.6m', 944, 116); ctx.fillText("8'6", 946, 136);
    for (let j = 0; j < 21; j++) {
      const x = w * j / 21;
      ctx.fillStyle = '#120e113a'; ctx.fillRect(x + 10, 0, 19, h);
      ctx.fillStyle = '#ffefbf47'; ctx.fillRect(x + 33, 0, 2, h);
    }
    for (let j = 0; j < 5800; j++) {
      const y = random() ** 4 * h;
      ctx.fillStyle = random() < 0.7 ? '#37160636' : '#ffeeaa28';
      ctx.fillRect(random() * w, random() < 0.5 ? y : h - y, random() * 3, random() ** 6 * 43 + 1);
    }
    const g = ctx.createLinearGradient(0, 0, 0, h);
    for (const [p,c] of [[0,'#140907bb'],[0.1,'#14090700'],[0.79,'#14090704'],[1,'#140907a8']]) g.addColorStop(p,c);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}

// All copies of one paint scheme share their geometry and texture.
export function containerFactory(assets) {
  const variants = new Map();
  const ribs = new T.PlaneGeometry(5.86, 2.43, 84, 1);
  const positions = ribs.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const u = (i % 85) % 4; positions.setZ(i, u === 1 || u === 2 ? -0.047 : 0);
  }
  ribs.computeVertexNormals();
  function template(index) {
    const color = new T.Color(finishes[index]);
    const trim = color.clone().multiplyScalar(0.69);
    const frame = new Fabrication();
    const box = frame.box.bind(frame);
    const group = new T.Group();
    const side = surface(0xffffff, 0.59, 0.21, { map: wallMap(assets.logo, index) });
    for (const s of [-1, 1]) {
      const wall = mesh(group, ribs, side, 0, 0, s * 1.196);
      wall.rotation.y = s === 1 ? 0 : PI;
      wall.castShadow = wall.receiveShadow = true;
      for (const t of [-1, 1]) {
        box(trim, 0, t * 1.235, s * 1.158, 5.94, 0.112, 0.122);
        box(trim, s * 2.95, 0, t * 1.138, 0.15, 2.53, 0.156);
        for (const u of [-1, 1]) {
          box(0x51473d, s * 2.946, u * 1.231, t * 1.143, 0.164, 0.128, 0.151);
          box(dark, s * 2.946, u * 1.232, t * 1.22, 0.078, 0.049, 0.007);
          box(dark, s * 2.945, u * 1.295, t * 1.14, 0.096, 0.005, 0.041);
        }
      }
      box(trim, s * 2.959, 0, 0, 0.05, 2.51, 2.234);
      box(color, -2.991, 0, s * 0.548, 0.03, 2.32, 1.05);
      for (const y of [-0.76, 0, 0.76]) box(trim, -3.007, y, s * 0.542, 0.016, 0.55, 0.95);
      for (const z of [0.19, 0.879]) {
        frame.cylinder(zinc, -3.029, 0, z * s, 0.029, 2.39, 'metal', 'y', 8);
        for (const y of [-1.1, -0.37, 0.66, 1.1]) box(0x686463, -3.03, y, z * s, 0.075, 0.079, 0.089, 0, 'metal');
        box(zinc, -3.066, -0.64, (z < 0.5 ? 0.34 : 0.73) * s, 0.047, 0.063, 0.36, 0, 'metal');
      }
      for (const y of [-0.97, -0.34, 0.34, 0.97]) box(zinc, -3.025, y, 1.067 * s, 0.066, 0.084, 0.211, 0, 'metal');
      box(color, 0, 1.229 * s, 0, 5.9, 0.052, 2.32);
    }
    for (let i = 0; i < 19; i++) box(color, -2.7 + i * 0.3, 1.267, 0, 0.155, 0.036, 2.044);
    frame.build(group);
    panel(group, lettering('GWCU ' + (218943 + index * 794), '#eee9da', finishes[index], 384, 64),
      0.96, 0.177, -3.019, 0.946, 0.537, -PI / 2);
    return group;
  }
  return id => {
    const index = id % finishes.length;
    if (!variants.has(index)) variants.set(index, template(index));
    return variants.get(index).clone();
  };
}

function bayPaint(number) {
  return paint(768, 384, (ctx, w, h) => {
    ctx.strokeStyle = '#f8bf59'; ctx.lineWidth = 7;
    ctx.strokeRect(9, 9, w - 18, h - 18);
    ctx.lineWidth = 13; ctx.strokeStyle = '#fff0cb';
    for (const x of [0, w]) for (const y of [0, h]) {
      ctx.beginPath(); ctx.moveTo(x ? w - 105 : 105, y ? h - 14 : 14);
      ctx.lineTo(x ? w - 14 : 14, y ? h - 14 : 14);
      ctx.lineTo(x ? w - 14 : 14, y ? h - 71 : 71); ctx.stroke();
    }
    ctx.fillStyle = '#fff0cb'; ctx.textAlign = 'center'; ctx.font = 'bold 142px monospace';
    ctx.fillText(number, w / 2, 242);
    const random = randomSequence(352);
    for (let i = 0; i < 8400; i++) ctx.clearRect(random() * w, random() * h, random() * 5, 2);
  });
}

export function buildDock(scene, assets, lite, bays) {
  const port = new T.Group(); scene.add(port);
  port.position.set(0, -0.05, -21);
  const traffic = createPort(port, assets, lite, { backdrop: true });
  const maps = [assets.diffuse, assets.normal, assets.roughness].map(tex => {
    const map = tex.clone(); map.repeat.set(7, 6); map.anisotropy = 8; return map;
  });
  const deck = mesh(scene, new T.PlaneGeometry(51, 42), surface(0xd0cbd0, 0.98, 0.03, {
    map: maps[0], normalMap: maps[1], roughnessMap: maps[2], normalScale: new T.Vector2(0.38, 0.38),
  }), 0, 0, 8);
  deck.rotation.x = -PI / 2; deck.receiveShadow = true;
  for (const bay of bays) {
    bay.paint = groundMark(scene, bayPaint(bay.name), 6.79, 3.53, bay.x, 0.013, bay.z, 0.85);
    bay.label = panel(scene, lettering(bay.name, '#ffe3a6', '#242329', 192, 88), 1.62, 0.74, bay.x, 0.021, bay.z + 2.16);
    bay.label.rotation.x = -PI / 2;
  }

  const edges = new Fabrication();
  for (const s of [-1, 1]) {
    for (const z of [-10.98, 11.73]) {
      edges.box(0xe1a125, 0, 0.013, z, 43, 0.02, 0.105);
      edges.box(dark, 0, 0.013, z + s * 0.24, 43, 0.022, 0.169);
    }
    edges.box(0x4d4843, s * 17.5, 0.05, 0, 0.42, 0.1, 34);
    edges.box(zinc, s * 17.5, 0.121, 0, 0.123, 0.05, 34, 0, 'metal');
    for (let k = -9; k <= 9; k++) {
      edges.box(0xdb9c27, s * 16, 0.013, k * 1.19, 0.21, 0.018, 0.66);
    }
    // Landside supports of the overhead travelling crane.
    for (const z of [-9, -6.2]) {
      edges.box(dark, s * 17.5, 0.7, z, 1.82, 1.32, 2.16);
      edges.beam(yellow, [s * 17.5, 1.2, z], [s * 16, 19, -7.6], 0.85);
      for (let i = 0; i < 6; i++) edges.box(i % 2 ? dark : yellow, s * 17.5, 0.91, z - 0.84 + i * 0.34, 1.85, 0.45, 0.34);
    }
    for (let j = 0; j < 5; j++) {
      const x = s * (13.95 + 0.64 * j);
      edges.box(j % 2 ? dark : yellow, x, 0.39, -11.9, 0.63, 0.78, 0.53);
    }
  }
  edges.build(scene);
  return traffic;
}

// A loaded flatbed brakes at the handoff point. The next truck arrives
// only after the spreader has lifted the freight clear of the trailer.
export function deliveryLane(scene, assets, makeContainer) {
  const lane = new T.Group(); scene.add(lane);
  lane.position.set(-3.6, -0.05, -15.5);
  const drive = createTruck(lane, assets, { loaded: false });
  const bed = 1.275;
  let load, progress;
  function arrive(index, parked = false) {
    if (load) lane.remove(load);
    load = makeContainer(index);
    lane.add(load);
    progress = parked ? 1 : 0;
    load.position.set(parked ? 0 : -52, bed + HEIGHT / 2, 0);
  }
  return {
    arrive,
    x: lane.position.x, z: lane.position.z, height: lane.position.y + bed + HEIGHT,
    get ready() { return progress === 1; },
    unload() { lane.remove(load); load = null; },
    update(dt, index, clear) {
      if (load) {
        progress = Math.min(1, progress + dt / 2.8);
        const x = -52 * (1 - progress) ** 2;
        drive(x);
        load.position.set(x, bed + HEIGHT / 2, 0);
      } else if (clear) {
        progress += dt / 3;
        drive(62 * (progress - 1) ** 2);
        if (progress >= 2) arrive(index);
      }
    },
  };
}

export function crane(scene, assets) {
  // The bottom of the spreader sits directly on the four corner fittings.
  const parts = new Fabrication(); const box = parts.box.bind(parts);
  for (const s of [-1, 1]) {
    box(yellow, 0, 0.32, s * 0.71, 5.95, 0.38, 0.24);
    box(dark, 0, 0.135, s * 0.71, 5.95, 0.051, 0.28);
    box(yellow, s * 2.902, 0.31, 0, 0.26, 0.56, 2.45);
    for (let k = 0; k < 9; k++) box(k % 2 ? dark : yellow, s * 3.036, 0.34, k * 0.263 - 1.057, 0.024, 0.36, 0.263);
    for (const t of [-1, 1]) {
      box(dark, s * 2.89, 0.081, t * 1.111, 0.28, 0.145, 0.206);
      box(yellow, s * 1.81, 0.47, t * 0.61, 0.66, 0.42, 0.42);
      parts.cylinder(dark, s * 1.81, 0.71, t * 0.61, 0.21, 0.181, 'metal', 'z');
      parts.cylinder(zinc, s * 1.81, 0.71, t * 0.61, 0.12, 0.196, 'metal', 'z');
    }
    for (let j = 0; j < 8; j++) box(dark, s * (1.05 + j * 0.21), 0.32, 0.844, 0.091, 0.36, 0.02, 0, 'paint', -0.48);
    parts.cylinder(0xff8600, s * 2.89, 0.71, 0.78, 0.092, 0.214, 'lit');
  }
  box(yellow, 0, 0.57, 0, 1.73, 0.66, 1.58);
  box(dark, 0, 0.94, 0, 1.61, 0.086, 1.39);
  const head = parts.build(scene);
  panel(head, lettering('GWC   •   20 FT', '#1c2229', '#f5ad23', 512, 120), 1.64, 0.385, 0, 0.56, 0.803);
  const lights = [-1, 1].map(s => flare(head, assets.glow, 0xffab28, s * 2.887, 0.803, 0.78, 1.62, 0.4));
  const wire = new T.CylinderGeometry(0.024, 0.024, 1, 6);
  const cables = [];
  const steel = surface(0x25232a, 0.56, 0.43);
  for (const x of [-1.81, 1.81]) for (const z of [-0.61, 0.61]) for (const d of [-0.17, 0.17]) {
    cables.push({ obj: mesh(scene, wire, steel, 0, 0, 0), base: new T.Vector3(x + d, 0.78, z) });
  }
  const axis = new T.Vector3(0, 1, 0), a = new T.Vector3(), b = new T.Vector3();
  return (position, rotation, trolley, time) => {
    head.position.copy(position); head.quaternion.copy(rotation);
    lights.forEach(l => { l.material.opacity = 0.16 + 0.66 * Math.pow(Math.max(0, Math.sin(time * 5)), 4); });
    for (const { obj, base } of cables) {
      a.copy(base).applyQuaternion(rotation).add(position);
      b.set(trolley.x + base.x * 1.14, 24, trolley.z + base.z * 1.56);
      obj.position.copy(a).lerp(b, 0.5);
      obj.scale.y = a.distanceTo(b);
      obj.quaternion.setFromUnitVectors(axis, b.sub(a).normalize());
    }
  };
}
