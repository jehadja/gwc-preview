// Container handling with a four-corner spreader. The crane controls the
// suspended load. At release, Cannon takes over until the corner locks seat.
import * as T from 'three';
import * as C from 'cannon-es';
import { atmosphere, loadAssets } from './yard-light.js';
import { groundMark } from './yard-kit.js';
import { LENGTH, WIDTH, HEIGHT, PITCH, ROW, TIERS, buildDock, containerFactory, crane, deliveryLane } from './pile-models.js';

const { clamp, lerp, damp, degToRad } = T.MathUtils;
const liftHeight = HEIGHT * (TIERS + 1) + 0.52;
const fixed = 1 / 120;

function landingWorld() {
  const world = new C.World({ gravity: new C.Vec3(0, -9.81, 0) });
  world.solver.iterations = 22;
  Object.assign(world.defaultContactMaterial, {
    friction: 0.71, restitution: 0.065, contactEquationStiffness: 2e9, contactEquationRelaxation: 4,
  });
  const deck = new C.Body({ mass: 0, shape: new C.Plane() });
  deck.quaternion.setFromEuler(-Math.PI / 2, 0, 0); world.addBody(deck);
  const shape = new C.Box(new C.Vec3(LENGTH / 2, HEIGHT / 2, WIDTH / 2));
  return {
    lock(item, bay) {
      const body = new C.Body({ mass: 0, shape });
      body.position.set(bay.x, HEIGHT * (bay.stack.length + 0.5), bay.z);
      world.addBody(body); bay.stack.push(item);
      item.body = body;
      item.model.position.copy(body.position);
      item.model.quaternion.identity();
    },
    unlock(item) { world.removeBody(item.body); item.body = null; },
    release(item) {
      const body = new C.Body({ mass: 2300, shape, linearDamping: 0.14, angularDamping: 0.56 });
      body.position.copy(item.model.position); body.quaternion.copy(item.model.quaternion);
      body.velocity.y = -0.24;
      world.addBody(body); item.body = body;
    },
    step(item) {
      world.step(fixed);
      item.model.position.copy(item.body.position); item.model.quaternion.copy(item.body.quaternion);
    },
  };
}

function marker(scene) {
  const gold = new T.MeshBasicMaterial({ color: 0xffc457, depthTest: false, transparent: true, opacity: 0.95 });
  const group = new T.Group(); scene.add(group);
  const geo = new T.BoxGeometry(1, 0.047, 1);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    for (const along of [true, false]) {
      const part = new T.Mesh(geo, gold);
      part.scale.set(along ? 0.94 : 0.093, 1, along ? 0.093 : 0.66);
      part.position.set(x * (along ? 2.69 : 3.11), 0, z * (along ? 1.37 : 1.086));
      part.renderOrder = 5; group.add(part);
    }
  }
  return (bay, active, blocked) => {
    group.visible = Boolean(bay);
    if (!bay) return;
    group.position.set(bay.x, bay.stack.length * HEIGHT + 0.049, bay.z);
    gold.color.setHex(blocked ? 0xff4c37 : active ? 0x6bffd8 : 0xffc457);
  };
}

export async function createPile(canvas, { onCount, onStatus, onView, reduce = false }) {
  const compact = canvas.clientWidth < 760;
  const assets = await loadAssets(compact);
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.99;
  const camera = new T.PerspectiveCamera(36, 1, 0.3, 1600);
  const scene = new T.Scene();
  const light = atmosphere(scene, renderer, assets, compact);
  const bays = Array.from({ length: 8 }, (_, i) => ({ name: '0' + (i + 1), stack: [], x: 0, z: 0 }));
  let cols = canvas.clientWidth < canvas.clientHeight * 1.08 ? 2 : 4;
  function layout() {
    bays.forEach((bay, i) => {
      bay.x = (i % cols - (cols - 1) / 2) * PITCH;
      bay.z = (Math.floor(i / cols) - (bays.length / cols - 1) / 2) * ROW;
      if (!bay.paint) return;
      bay.paint.position.set(bay.x, 0.013, bay.z);
      bay.label.position.set(bay.x, 0.021, bay.z + 2.16);
      for (const { model, body } of bay.stack) {
        model.position.x = body.position.x = bay.x;
        model.position.z = body.position.z = bay.z;
        body.aabbNeedsUpdate = true;
      }
    });
  }
  layout();
  const traffic = buildDock(scene, assets, compact, bays);
  const hoist = crane(scene, assets);
  const makeContainer = containerFactory(assets);
  const lane = deliveryLane(scene, assets, makeContainer);
  const mark = marker(scene);
  const physics = landingWorld();
  const items = [];
  const cap = bays.length * TIERS - 1; // Leave space for a move.
  let selected = null, hover = null, job = null, pointer = null;
  let overhead = false, elevation = 0, follow = 0, focusZ = 0;
  let elapsed = 0, visible = false, raf, last, accumulator = 0;
  const trolley = new T.Vector3(), head = new T.Vector3(), tilt = new T.Quaternion();
  const sway = new T.Vector3(), speed = new T.Vector3(), prevVelocity = new T.Vector3();
  const acceleration = new T.Vector3(), velocity = new T.Vector3(), offset = new T.Vector3();
  const spin = new T.Euler();

  function add() {
    const model = makeContainer(items.length);
    model.traverse(obj => { if (obj.material?.isMeshStandardMaterial) obj.material.envMapIntensity = 0.55; });
    scene.add(model);
    const shadow = groundMark(scene, assets.shadow, 7.25, 3.81, 0, 0, 0, 0.85);
    const item = { model, shadow, body: null };
    items.push(item);
    return item;
  }

  let lastCount, lastStatus;
  function sync() {
    const busy = job && job.destination;
    const blocked = job && !busy && selected !== job.origin && selected?.stack.length === TIERS;
    const state = busy ? 'moving' : blocked ? 'blocked' : job ? 'place' : 'pick';
    const name = busy?.name || selected?.name || hover?.name || '';
    const status = state + name + (items.length >= cap);
    if (status !== lastStatus) onStatus(state, name, Boolean(job), items.length >= cap);
    if (lastCount !== items.length) onCount(items.length);
    lastCount = items.length; lastStatus = status;
    canvas.style.cursor = job ? (busy ? 'wait' : 'grabbing') : hover?.stack.length ? 'grab' : 'default';
    mark(busy || (job ? selected : hover), Boolean(job), blocked);
  }

  function reset() {
    pointer = null; job = null; selected = null; hover = null;
    for (const item of items) {
      if (item.body) physics.unlock(item);
      scene.remove(item.model, item.shadow);
      item.shadow.geometry.dispose(); item.shadow.material.dispose();
    }
    items.length = 0;
    const heights = cols === 4 ? [2, 1, 3, 2, 1, 0, 1, 0] : [3, 2, 1, 2, 1, 0, 1, 0];
    bays.forEach((bay, i) => {
      bay.stack.length = 0;
      for (let j = 0; j < heights[i]; j++) physics.lock(add(), bay);
    });
    trolley.set(bays[5].x, 8.64, bays[5].z);
    head.copy(trolley); velocity.setScalar(0);
    lane.arrive(items.length, reduce);
    sway.setScalar(0); speed.setScalar(0); prevVelocity.setScalar(0); tilt.identity();
    sync();
  }

  function phase(name, x, y, z, duration) {
    Object.assign(job, { phase: name, from: trolley.clone(), to: new T.Vector3(x, y, z), age: 0, duration });
  }

  function pick(bay) {
    if (job || !bay?.stack.length) return;
    selected = bay;
    job = { origin: bay, item: bay.stack.at(-1), destination: null };
    approach();
    sync();
  }

  function approach() {
    const { x, z } = job.origin;
    if (trolley.y < TIERS * HEIGHT + 0.36) {
      phase('retract', trolley.x, 8.64, trolley.z, 0.17 + (8.64 - trolley.y) * 0.062);
    } else {
      const duration = job.origin === lane ? 1.3 : 0.24 + Math.hypot(trolley.x - x, trolley.z - z) * 0.029;
      phase('approach', x, 8.64, z, duration);
    }
  }

  function place(bay) {
    if (!job || job.destination || !bay) return;
    selected = bay;
    if (bay !== job.origin && bay.stack.length >= TIERS) { sync(); return; }
    job.destination = bay; sync();
  }

  function drop() {
    if (job || items.length === cap) return;
    const bay = bays.reduce((a, b) => b.stack.length < a.stack.length ? b : a);
    job = { origin: lane, destination: bay, item: null };
    selected = bay; hover = null;
    approach();
    sync();
  }

  function moveHead(dt) {
    lane.update(dt, items.length, job?.phase !== 'lift' || trolley.y > 7);
    if (!job) {
      trolley.y = damp(trolley.y, 8.64, 3.7, dt);
      head.copy(trolley); tilt.identity();
      return;
    }
    const j = job;
    j.age += dt;
    const t = Math.min(1, j.age / j.duration);
    const horizontal = j.phase === 'carry';
    prevVelocity.copy(velocity);
    velocity.copy(trolley);
    if (horizontal) {
      // Acceleration-limited trolley with enough braking distance to stop at a bay.
      const target = j.destination || selected || j.origin;
      const dx = target.x - trolley.x, dz = target.z - trolley.z;
      const d = Math.hypot(dx, dz);
      const requested = Math.min(12, Math.sqrt(2 * 21 * d), d * 6.5);
      const k = d > 0 ? requested / d : 0;
      for (const axis of ['x', 'z']) {
        const change = (axis === 'x' ? dx : dz) * k - prevVelocity[axis];
        trolley[axis] += (prevVelocity[axis] + clamp(change, -25 * dt, 25 * dt)) * dt;
      }
    } else if (j.phase !== 'contact') {
      trolley.lerpVectors(j.from, j.to, t * t * (3 - 2 * t));
    }
    velocity.subVectors(trolley, velocity).multiplyScalar(1 / dt);
    acceleration.subVectors(velocity, prevVelocity).multiplyScalar(1 / dt);
    // Small-angle pendulum under a damped, four-cable spreader. Residual swing
    // opposes acceleration and continues briefly after trolley braking.
    for (const axis of ['x', 'z']) {
      const drive = clamp(acceleration[axis], -25, 25) * (reduce ? 0 : 0.31);
      speed[axis] -= (drive + 23 * sway[axis] + 5.9 * speed[axis]) * dt;
      sway[axis] += speed[axis] * dt;
    }
    const clearance = T.MathUtils.smoothstep(trolley.y, j.carrying ? 8.3 : 7.8, j.carrying ? liftHeight : 8.64);
    offset.copy(sway).multiplyScalar(clearance);
    head.copy(trolley).add(offset);
    tilt.setFromEuler(spin.set(-offset.z * 0.12, 0, offset.x * 0.12));
    if (j.carrying) {
      j.item.model.position.set(0, -HEIGHT / 2, 0).applyQuaternion(tilt).add(head);
      j.item.model.quaternion.copy(tilt);
    }
    if (j.phase === 'contact') {
      physics.step(j.item);
      if (j.age >= 0.42) {
        physics.unlock(j.item);
        physics.lock(j.item, j.destination);
        job = null; hover = null; selected = null; sync();
      }
    } else if (horizontal) {
      const bay = j.destination;
      if (bay && Math.hypot(trolley.x - bay.x, trolley.z - bay.z) < 0.055 && offset.length() < 0.14) {
        const end = HEIGHT * (bay.stack.length + 1) + 0.17;
        phase('lower', bay.x, end, bay.z, 0.4 + (liftHeight - end) * 0.082);
      }
    } else if (t === 1) {
      if (j.phase === 'retract') {
        approach();
      } else if (j.phase === 'approach') {
        if (j.origin === lane && !lane.ready) return;
        const top = j.origin === lane ? lane.height : j.origin.stack.length * HEIGHT;
        phase('attach', trolley.x, top, trolley.z, 0.29 + (8.64 - top) * 0.055);
      } else if (j.phase === 'attach') {
        if (j.origin === lane) {
          lane.unload();
          j.item = add();
          j.item.model.position.set(lane.x, lane.height - HEIGHT / 2, lane.z);
        } else {
          j.origin.stack.pop(); physics.unlock(j.item);
        }
        j.carrying = true;
        phase('lift', trolley.x, liftHeight, trolley.z, 0.42 + (liftHeight - trolley.y) * 0.072);
        sync();
      } else if (j.phase === 'lift') {
        phase('carry', trolley.x, liftHeight, trolley.z, 1);
      } else if (j.phase === 'lower') {
        j.carrying = false; physics.release(j.item);
        phase('contact', trolley.x, trolley.y, trolley.z, 0.42);
      }
    }
  }

  function resize() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt((compact ? 1000000 : 2500000) / (w * h))));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
  }
  resize(); new ResizeObserver(resize).observe(canvas);

  function frame(now) {
    if (!visible) return;
    const dt = clamp((now - last) / 1000, 0, 0.1); last = now; elapsed += dt;
    accumulator += dt;
    while (accumulator >= fixed) { moveHead(fixed); accumulator -= fixed; }
    const desiredCols = camera.aspect < 1.08 ? 2 : 4;
    if (!job && desiredCols !== cols) {
      cols = desiredCols; layout();
      trolley.set(bays[5].x, 8.64, bays[5].z); head.copy(trolley);
      hover = null; sync();
    }
    // Keep targets still under the pointer, then widen to follow the lift.
    const collecting = job?.origin === lane;
    const target = overhead ? 1 : collecting ? 0.35 : 0;
    elevation = reduce ? (overhead ? 1 : 0) : damp(elevation, target, 3.1, dt);
    const waiting = !pointer && job?.carrying;
    follow = reduce ? 0 : damp(follow, job?.destination ? 1 : waiting ? 0.62 : 0, 3.5, dt);
    const aim = collecting ? Math.min(0, (trolley.z + 5) * 0.84) : 0;
    focusZ = reduce ? 0 : damp(focusZ, aim, 4, dt);
    const azimuth = lerp(cols === 4 ? -0.32 : -0.155, -0.045, elevation);
    const pitch = lerp(cols === 4 ? 0.235 : 0.68, 1.24, elevation);
    const vertical = (cols === 4 ? lerp(18.5, 22, elevation) : lerp(25, 30, elevation)) + follow * 3.3;
    const span = Math.max(vertical, (cols === 4 ? 37.5 : 21) / camera.aspect);
    const radius = span / (2 * Math.tan(degToRad(camera.fov / 2)));
    const focus = lerp(cols === 4 ? 4.46 : 4.08, 2.7, elevation) + follow * 0.94;
    camera.position.set(Math.sin(azimuth) * radius * Math.cos(pitch), focus + radius * Math.sin(pitch), focusZ + Math.cos(azimuth) * radius * Math.cos(pitch));
    camera.lookAt(0, focus, focusZ); camera.updateProjectionMatrix();
    light(camera, 0); traffic(reduce ? 0 : elapsed + 16);
    hoist(head, tilt, trolley, reduce ? 0 : elapsed);
    for (const item of items) {
      const { x, y, z } = item.model.position;
      item.shadow.position.set(x, 0.026, z);
      item.shadow.material.opacity = 0.85 * clamp(1.5 - y * 0.37, 0, 1);
      item.shadow.visible = item.shadow.material.opacity > 0;
    }
    renderer.render(scene, camera);
    if (!canvas.classList.contains('ready')) canvas.classList.add('ready');
    raf = requestAnimationFrame(frame);
  }

  const ray = new T.Raycaster(), point = new T.Vector2(), hit = new T.Vector3(), box = new T.Box3();
  const center = new T.Vector3(), size = new T.Vector3();
  function bayAt(e) {
    const r = canvas.getBoundingClientRect();
    point.set(2 * (e.clientX - r.left) / r.width - 1, 1 - 2 * (e.clientY - r.top) / r.height);
    ray.setFromCamera(point, camera);
    let result = null, distance = Infinity;
    for (const bay of bays) {
      const h = Math.max(0.15, bay.stack.length * HEIGHT);
      center.set(bay.x, h / 2, bay.z);
      size.set(bay.stack.length ? LENGTH : PITCH, h, bay.stack.length ? WIDTH : ROW);
      if (ray.ray.intersectBox(box.setFromCenterAndSize(center, size), hit)) {
        const d = camera.position.distanceToSquared(hit);
        if (d < distance) { result = bay; distance = d; }
      }
    }
    if (result) return result;
    // Keep the painted bay number clickable below the stack.
    if (!ray.ray.intersectPlane(deck, hit)) return null;
    return bays.find(b => Math.abs(hit.x - b.x) < PITCH / 2 && Math.abs(hit.z - b.z) < ROW / 2);
  }
  const deck = new T.Plane(new T.Vector3(0, 1, 0), 0);
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || job?.destination || pointer) return;
    const bay = bayAt(e);
    if (!bay || (!job && !bay.stack.length)) return;
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, placing: Boolean(job) };
    canvas.setPointerCapture(e.pointerId);
    if (!job) pick(bay);
    else { selected = bay; sync(); }
  });
  canvas.addEventListener('pointermove', e => {
    if (job?.destination || !e.isPrimary) return;
    const bay = bayAt(e);
    if (job && pointer) {
      if (Math.hypot(pointer.x - e.clientX, pointer.y - e.clientY) > 7) pointer.dragged = true;
      if (pointer.dragged && bay && bay !== selected) { selected = bay; sync(); }
    } else if (!job && hover !== bay) { hover = bay; sync(); }
  });
  canvas.addEventListener('pointerup', e => {
    if (pointer?.id !== e.pointerId) return;
    if (pointer.placing || pointer.dragged) place(bayAt(e) || job?.origin);
    pointer = null;
  });
  canvas.addEventListener('pointerleave', () => { if (!pointer && !job) { hover = null; sync(); } });
  canvas.addEventListener('lostpointercapture', e => {
    if (pointer?.id === e.pointerId) { pointer = null; place(job?.origin); }
  });
  canvas.addEventListener('keydown', e => {
    const deltas = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols };
    if (job?.destination) return;
    const bay = selected || hover || bays[0];
    if (e.key in deltas) {
      const next = bays[clamp(bays.indexOf(bay) + deltas[e.key], 0, bays.length - 1)];
      if (job) selected = next; else hover = next;
      sync();
    } else if (e.key === 'Enter' || e.key === ' ') { if (job) place(bay); else pick(bay); }
    else if (e.key === 'Escape') place(job?.origin);
    else return;
    e.preventDefault();
  });

  reset();
  return {
    drop, reset, count: () => items.length,
    toggleView() { overhead = !overhead; onView(overhead); },
    setVisible(v) {
      if (visible === v) return;
      visible = v;
      if (v) { last = performance.now(); raf = requestAnimationFrame(frame); }
      else { cancelAnimationFrame(raf); pointer = null; if (job && !job.destination) place(job.origin); }
    },
  };
}
