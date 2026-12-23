// A small yard with rigid-body physics (cannon-es). 20 ft containers: 6.06 x 2.59 x 2.44 m, 2,300 kg empty.
import * as THREE from 'three';
import * as CANNON from 'cannon-es';

const COLORS = [0xe16e41, 0xea983e, 0x6f308b, 0x582b6b, 0xe9e2ee, 0xa8472f, 0x8b3fae];
const HX = 3.03; const HY = 1.295; const HZ = 1.22; const MAX = 46;

export function createPile(canvas, { onCount = () => {} } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x1d0e27, 60, 150);
  const camera = new THREE.PerspectiveCamera(34, 1, 1, 400);

  scene.add(new THREE.HemisphereLight(0xb89ad8, 0x2a1436, 2.2));
  const key = new THREE.DirectionalLight(0xffc08a, 3.6); key.position.set(-24, 34, 26); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -44, right: 44, top: 40, bottom: -6, near: 1, far: 120 }); key.shadow.bias = -0.0004;
  scene.add(key);
  const rimLight = new THREE.DirectionalLight(0x8a4bff, 1.4); rimLight.position.set(30, 14, -20); scene.add(rimLight);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), new THREE.MeshStandardMaterial({ color: 0x321a3f, roughness: 0.75, metalness: 0.2 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const grid = new THREE.GridHelper(400, 64, 0x6f308b, 0x3a2347); grid.position.y = 0.01; grid.material.transparent = true; grid.material.opacity = 0.5; scene.add(grid);

  // ribbed steel sides, drawn once and tinted per container
  const rc = document.createElement('canvas'); rc.width = 256; rc.height = 64; const rx = rc.getContext('2d');
  for (let i = 0; i < 256; i += 1) { const v = 200 + Math.round(55 * Math.sin((i / 256) * Math.PI * 2 * 22)); rx.fillStyle = `rgb(${v},${v},${v})`; rx.fillRect(i, 0, 1, 64); }
  rx.fillStyle = 'rgba(0,0,0,.35)'; rx.fillRect(0, 0, 256, 3); rx.fillRect(0, 61, 256, 3);
  const ribs = new THREE.CanvasTexture(rc); ribs.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.BoxGeometry(HX * 2, HY * 2, HZ * 2);

  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0) });
  world.allowSleep = true; world.solver.iterations = 14; world.defaultContactMaterial.friction = 0.55; world.defaultContactMaterial.restitution = 0.04;
  const groundBody = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Plane() }); groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0); world.addBody(groundBody);
  const wallL = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Plane() }); wallL.quaternion.setFromEuler(0, Math.PI / 2, 0); world.addBody(wallL);
  const wallR = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Plane() }); wallR.quaternion.setFromEuler(0, -Math.PI / 2, 0); world.addBody(wallR);
  const shape = new CANNON.Box(new CANNON.Vec3(HX, HY, HZ));

  let half = 30; const items = [];
  function add(x, y, rot = 0, vy = 0) {
    if (items.length >= MAX) { const old = items.shift(); world.removeBody(old.body); scene.remove(old.mesh); old.mesh.material.dispose(); }
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: COLORS[Math.floor(Math.random() * COLORS.length)], map: ribs, roughness: 0.55, metalness: 0.35 }));
    mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
    const body = new CANNON.Body({ mass: 2300, shape, position: new CANNON.Vec3(x, y, 0), sleepSpeedLimit: 0.25, sleepTimeLimit: 0.6, linearDamping: 0.02, angularDamping: 0.08 });
    body.quaternion.setFromEuler(0, 0, rot); body.velocity.y = vy;
    body.linearFactor.set(1, 1, 0); body.angularFactor.set(0, 0, 1); // stays in the plane of the screen
    world.addBody(body); mesh.userData.body = body; items.push({ mesh, body }); onCount(items.length);
  }
  function clear() { items.forEach((it) => { world.removeBody(it.body); scene.remove(it.mesh); it.mesh.material.dispose(); }); items.length = 0; }
  function reset() {
    clear();
    const cols = Math.max(2, Math.min(4, Math.floor(half / 7.2)));
    const x0 = -((cols - 1) * 6.5) / 2;
    for (let c = 0; c < cols; c += 1) for (let r = 0; r < (c % 2 ? 3 : 4); r += 1) add(x0 + c * 6.5, HY + 0.02 + r * (HY * 2 + 0.02));
    onCount(items.length);
  }
  function drop() { add((Math.random() - 0.5) * Math.max(6, half * 1.1), 21 + Math.random() * 5, (Math.random() - 0.5) * 0.7, -2); }

  function resize() {
    const w = canvas.clientWidth || 1; const h = canvas.clientHeight || 1; renderer.setSize(w, h, false);
    camera.aspect = w / h; const dist = w / h < 1 ? 70 : 46; camera.position.set(0, 10.5, dist); camera.lookAt(0, 8.2, 0); camera.updateProjectionMatrix();
    half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist * camera.aspect * 0.96;
    wallL.position.set(-half, 0, 0); wallR.position.set(half, 0, 0);
  }
  resize(); new ResizeObserver(resize).observe(canvas);
  reset();

  /* ---- drag and throw: a point constraint between the container and the pointer ---- */
  const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2(); const planeZ = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0); const hit = new THREE.Vector3();
  const hand = new CANNON.Body({ type: CANNON.Body.KINEMATIC, collisionFilterGroup: 0, collisionFilterMask: 0 }); world.addBody(hand);
  let grip = null;
  function point(e) { const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); return ray.ray.intersectPlane(planeZ, hit); }
  canvas.addEventListener('pointerdown', (e) => {
    if (!point(e)) return;
    const found = ray.intersectObjects(items.map((i) => i.mesh))[0]; if (!found) return;
    const body = found.object.userData.body; body.wakeUp(); canvas.setPointerCapture(e.pointerId);
    hand.position.set(hit.x, hit.y, 0);
    const local = body.pointToLocalFrame(new CANNON.Vec3(hit.x, hit.y, 0));
    grip = new CANNON.PointToPointConstraint(body, local, hand, new CANNON.Vec3(0, 0, 0), 2300 * 60); world.addConstraint(grip); grip.body = body;
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', (e) => { if (grip && point(e)) { hand.position.set(Math.max(-half, Math.min(half, hit.x)), Math.max(0.5, hit.y), 0); grip.body.wakeUp(); } });
  const release = () => { if (grip) { world.removeConstraint(grip); grip = null; } };
  canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);

  let visible = false; let raf = 0; let first = true; const clock = new THREE.Clock();
  function frame() {
    raf = visible ? requestAnimationFrame(frame) : 0;
    world.step(1 / 60, Math.min(clock.getDelta(), 0.05), 3);
    for (const it of items) { it.mesh.position.copy(it.body.position); it.mesh.quaternion.copy(it.body.quaternion); }
    renderer.render(scene, camera);
  }
  return {
    drop, reset,
    setVisible(v) {
      if (v === visible) return; visible = v;
      if (v && !raf) { clock.getDelta(); raf = requestAnimationFrame(frame); }
      if (v && first) { first = false; [300, 800, 1300].forEach((ms) => setTimeout(drop, ms)); }
    },
    step(n = 60) { for (let i = 0; i < n; i += 1) world.step(1 / 60); for (const it of items) { it.mesh.position.copy(it.body.position); it.mesh.quaternion.copy(it.body.quaternion); } renderer.render(scene, camera); },
    count: () => items.length,
  };
}
