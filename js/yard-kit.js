// The yard is in metres. +X is the truck's direction of travel, +Y is up.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const PI = Math.PI;
export function randomSequence(seed) {
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
}

export function paint(w, h, draw) {
  const surface = document.createElement('canvas');
  surface.width = w; surface.height = h;
  draw(surface.getContext('2d'), w, h);
  const map = new T.CanvasTexture(surface);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function surface(color, roughness = 0.65, metalness = 0.08, options = {}) {
  return new T.MeshStandardMaterial({ color, roughness, metalness, ...options });
}

export function mesh(parent, geometry, material, x, y, z) {
  const obj = new T.Mesh(geometry, material);
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}

export function panel(parent, material, w, h, x, y, z, yaw = 0) {
  const obj = mesh(parent, new T.PlaneGeometry(w, h), material, x, y, z);
  obj.rotation.y = yaw;
  return obj;
}

export function groundMark(parent, map, w, h, x, y, z, opacity = 1) {
  const mat = new T.MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false });
  const obj = panel(parent, mat, w, h, x, y, z);
  obj.rotation.x = -PI / 2;
  return obj;
}

export function lettering(text, color = '#fff', background = '#10202c', width = 1024, height = 160) {
  const map = paint(width, height, (ctx, w, h) => {
    ctx.fillStyle = background; ctx.fillRect(0, 0, w, h);
    ctx.font = '700 ' + Math.round(h * 0.68) + 'px Rubik, sans-serif';
    ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h * 0.53, w * 0.9);
  });
  return new T.MeshBasicMaterial({ map });
}

// Combine fixed components by finish. A whole grille, gantry or crane needs
// only one draw per finish, irrespective of the number of bars and fasteners.
export class Fabrication {
  constructor() {
    this.parts = new Map();
  }

  add(geometry, color, finish = 'paint') {
    const geo = geometry.index ? geometry.toNonIndexed() : geometry;
    const count = geo.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const c = new T.Color(color);
    for (let i = 0; i < count; i++) c.toArray(colors, i * 3);
    geo.setAttribute('color', new T.BufferAttribute(colors, 3));
    if (!this.parts.has(finish)) this.parts.set(finish, []);
    this.parts.get(finish).push(geo);
  }

  box(color, x, y, z, w, h, d, radius = 0, finish = 'paint', tilt = 0) {
    const geo = radius ? new RoundedBoxGeometry(w, h, d, 2, radius) : new T.BoxGeometry(w, h, d);
    if (tilt) geo.rotateZ(tilt);
    this.add(geo.translate(x, y, z), color, finish);
  }

  beam(color, start, end, width, finish = 'paint', depth = width) {
    const a = new T.Vector3(...start); const b = new T.Vector3(...end);
    const geo = new T.BoxGeometry(width, a.distanceTo(b), depth);
    const mid = a.clone().lerp(b, 0.5);
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize()));
    this.add(geo.translate(mid.x, mid.y, mid.z), color, finish);
  }

  cylinder(color, x, y, z, radius, length, finish = 'metal', axis = 'y', segments = 16) {
    const geo = new T.CylinderGeometry(radius, radius, length, segments);
    if (axis === 'z') geo.rotateX(PI / 2);
    if (axis === 'x') geo.rotateZ(PI / 2);
    this.add(geo.translate(x, y, z), color, finish);
  }

  build(parent, cast = true) {
    const group = new T.Group();
    const finishes = { paint: [0.54, 0.18], metal: [0.32, 0.72], glass: [0.11, 0.49], rubber: [0.95, 0] };
    for (const [kind, parts] of this.parts) {
      const mat = kind === 'lit' ? new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(2.6, 2.6, 2.6) })
        : surface(0xffffff, ...finishes[kind], { vertexColors: true });
      const part = new T.Mesh(mergeGeometries(parts), mat);
      part.castShadow = cast && kind !== 'lit';
      part.receiveShadow = kind !== 'lit';
      group.add(part);
    }
    this.parts.clear();
    parent.add(group);
    return group;
  }
}

export function softSpot() {
  return paint(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [pos, alpha] of [[0, 1], [0.12, 0.55], [0.36, 0.19], [0.7, 0.04], [1, 0]]) {
      g.addColorStop(pos, 'rgba(255,255,255,' + alpha + ')');
    }
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  });
}

export function flare(parent, map, color, x, y, z, size, opacity) {
  const obj = new T.Sprite(new T.SpriteMaterial({ map, color, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity }));
  obj.position.set(x, y, z); obj.scale.set(size, size, 1); parent.add(obj);
  return obj;
}

export function shadowMap() {
  return paint(512, 128, (ctx, w, h) => {
    ctx.filter = 'blur(10px)';
    ctx.fillStyle = '#08080c';
    ctx.fillRect(30, 24, w - 60, h - 48);
  });
}
