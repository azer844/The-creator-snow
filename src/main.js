import * as THREE from 'three';

const app = document.querySelector('#app');
const modeElement = document.querySelector('#mode');
const speedElement = document.querySelector('#speed');
const objectiveElement = document.querySelector('#objective');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bb8d3);
scene.fog = new THREE.Fog(0x9bb8d3, 90, 520);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1200);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
renderer.outputColorSpace = THREE.SRGBColorSpace;
app.appendChild(renderer.domElement);

const hemisphere = new THREE.HemisphereLight(0xd9ecff, 0x404040, 1.4);
scene.add(hemisphere);

const sun = new THREE.DirectionalLight(0xfff2d6, 3);
sun.position.set(120, 180, 80);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -220;
sun.shadow.camera.right = 220;
sun.shadow.camera.top = 220;
sun.shadow.camera.bottom = -220;
sun.shadow.camera.near = 10;
sun.shadow.camera.far = 500;
scene.add(sun);

const world = new THREE.Group();
scene.add(world);

const colliders = [];
let seed = 42;

function random() {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
}

function rand(min, max) {
  return min + random() * (max - min);
}

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(1000, 1000),
  new THREE.MeshStandardMaterial({ color: 0x3f4a3a, roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
world.add(ground);

function addRoad(width, length, alongX) {
  const geometry = alongX
    ? new THREE.BoxGeometry(length, 0.05, width)
    : new THREE.BoxGeometry(width, 0.05, length);
  const road = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ color: 0x202225, roughness: 0.95 })
  );
  road.position.y = 0.03;
  road.receiveShadow = true;
  world.add(road);
}

addRoad(14, 900, true);
addRoad(14, 900, false);

const sidewalkMaterial = new THREE.MeshStandardMaterial({ color: 0x8a8f94, roughness: 0.9 });
for (const offset of [-10, 10]) {
  const sidewalkX = new THREE.Mesh(new THREE.BoxGeometry(900, 0.12, 4), sidewalkMaterial);
  sidewalkX.position.set(0, 0.06, offset);
  sidewalkX.receiveShadow = true;
  world.add(sidewalkX);

  const sidewalkZ = new THREE.Mesh(new THREE.BoxGeometry(4, 0.12, 900), sidewalkMaterial);
  sidewalkZ.position.set(offset, 0.06, 0);
  sidewalkZ.receiveShadow = true;
  world.add(sidewalkZ);
}

const laneMaterial = new THREE.MeshStandardMaterial({ color: 0xf5f5f5, roughness: 0.7 });
for (let i = -430; i <= 430; i += 24) {
  if (Math.abs(i) < 12) continue;

  const markX = new THREE.Mesh(new THREE.BoxGeometry(10, 0.06, 0.35), laneMaterial);
  markX.position.set(i, 0.07, 0);
  world.add(markX);

  const markZ = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.06, 10), laneMaterial);
  markZ.position.set(0, 0.07, i);
  world.add(markZ);
}

function createFacadeTexture(baseColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  context.fillStyle = baseColor;
  context.fillRect(0, 0, 128, 256);

  for (let y = 16; y < 240; y += 32) {
    for (let x = 12; x < 116; x += 28) {
      context.fillStyle = random() > 0.75 ? '#ffe8a3' : '#26313d';
      context.fillRect(x, y, 16, 20);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const facadeTextures = ['#6f7680', '#8a7968', '#596673', '#7b6f64'].map(createFacadeTexture);

function addBuilding(x, z) {
  const width = rand(18, 34);
  const depth = rand(18, 34);
  const height = rand(12, 70);
  const material = new THREE.MeshStandardMaterial({
    map: facadeTextures[Math.floor(random() * facadeTextures.length)],
    roughness: 0.8,
    metalness: 0.05
  });
  const building = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  building.position.set(x, height / 2, z);
  building.castShadow = true;
  building.receiveShadow = true;
  world.add(building);
  colliders.push({
    minX: x - width / 2,
    maxX: x + width / 2,
    minZ: z - depth / 2,
    maxZ: z + depth / 2
  });
}

for (let x = -420; x <= 420; x += 70) {
  for (let z = -420; z <= 420; z += 70) {
    if (Math.abs(x) < 40 || Math.abs(z) < 40) continue;
    if (random() > 0.18) addBuilding(x + rand(-8, 8), z + rand(-8, 8));
  }
}

function addTree(x, z) {
  const group = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.5, 3, 8),
    new THREE.MeshStandardMaterial({ color: 0x5b3a24, roughness: 1 })
  );
  trunk.position.y = 1.5;
  trunk.castShadow = true;

  const foliage = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 12, 8),
    new THREE.MeshStandardMaterial({ color: 0x2f6b3a, roughness: 1 })
  );
  foliage.position.y = 4.2;
  foliage.castShadow = true;

  group.add(trunk, foliage);
  group.position.set(x, 0, z);
  world.add(group);
}

for (let i = -400; i <= 400; i += 50) {
  if (Math.abs(i) <= 20) continue;
  addTree(i, 12);
  addTree(i, -12);
  addTree(12, i);
  addTree(-12, i);
}

function createCar() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.7, 4.4),
    new THREE.MeshStandardMaterial({ color: 0xb51f2e, metalness: 0.65, roughness: 0.28 })
  );
  body.position.y = 0.75;
  body.castShadow = true;

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.65, 2.1),
    new THREE.MeshStandardMaterial({ color: 0x1c2733, metalness: 0.4, roughness: 0.15 })
  );
  cabin.position.set(0, 1.35, -0.2);
  cabin.castShadow = true;

  const wheelGeometry = new THREE.CylinderGeometry(0.45, 0.45, 0.35, 16);
  const wheelMaterial = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
  const wheels = [];
  for (const x of [-1.15, 1.15]) {
    for (const z of [-1.4, 1.4]) {
      const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, 0.45, z);
      wheel.castShadow = true;
      group.add(wheel);
      wheels.push(wheel);
    }
  }

  const headlightMaterial = new THREE.MeshStandardMaterial({
    color: 0xfff4c2,
    emissive: 0xffd66b,
    emissiveIntensity: 2
  });
  for (const x of [-0.7, 0.7]) {
    const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 0.08), headlightMaterial);
    headlight.position.set(x, 0.8, 2.22);
    group.add(headlight);
  }

  group.add(body, cabin);
  group.userData.wheels = wheels;
  return group;
}

function createPlayer() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.45, 1.1, 6, 12),
    new THREE.MeshStandardMaterial({ color: 0x1f6feb, roughness: 0.6 })
  );
  body.position.y = 1.15;
  body.castShadow = true;

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xd9a066, roughness: 0.8 })
  );
  head.position.y = 2.05;
  head.castShadow = true;

  group.add(body, head);
  return group;
}

const car = createCar();
car.position.set(0, 0, 12);
world.add(car);

const player = createPlayer();
player.position.set(0, 0, 8);
world.add(player);

const objectivePosition = new THREE.Vector3(0, 0, 180);
const objective = new THREE.Group();
const ring = new THREE.Mesh(
  new THREE.TorusGeometry(2, 0.18, 12, 48),
  new THREE.MeshStandardMaterial({ color: 0xffd43b, emissive: 0xffaa00, emissiveIntensity: 2 })
);
ring.rotation.x = Math.PI / 2;
ring.position.y = 0.2;

const beam = new THREE.Mesh(
  new THREE.CylinderGeometry(0.15, 0.15, 8, 12),
  new THREE.MeshStandardMaterial({
    color: 0xffd43b,
    emissive: 0xffaa00,
    emissiveIntensity: 1,
    transparent: true,
    opacity: 0.65
  })
);
beam.position.y = 4;
objective.add(ring, beam);
objective.position.copy(objectivePosition);
world.add(objective);

const playerState = {
  rotation: 0,
  verticalSpeed: 0,
  onGround: true
};
const carState = {
  speed: 0,
  rotation: 0
};
const keys = {};
let inCar = false;
let completed = false;

function collides(x, z, radius) {
  if (Math.abs(x) > 480 || Math.abs(z) > 480) return true;
  return colliders.some((collider) => (
    x + radius > collider.minX &&
    x - radius < collider.maxX &&
    z + radius > collider.minZ &&
    z - radius < collider.maxZ
  ));
}

function moveWithCollisions(object, dx, dz, radius) {
  let moved = false;
  const nextX = object.position.x + dx;
  const nextZ = object.position.z + dz;

  if (!collides(nextX, object.position.z, radius)) {
    object.position.x = nextX;
    moved = true;
  }
  if (!collides(object.position.x, nextZ, radius)) {
    object.position.z = nextZ;
    moved = true;
  }
  return moved;
}

function toggleVehicle() {
  if (inCar) {
    inCar = false;
    const sideX = Math.cos(carState.rotation);
    const sideZ = -Math.sin(carState.rotation);
    player.position.set(car.position.x + sideX * 2.5, 0, car.position.z + sideZ * 2.5);
    playerState.rotation = carState.rotation;
    playerState.verticalSpeed = 0;
    playerState.onGround = true;
  } else if (player.position.distanceTo(car.position) < 5) {
    inCar = true;
    carState.speed = 0;
  }
}

function resetGame() {
  inCar = false;
  completed = false;
  objective.visible = true;
  playerState.rotation = 0;
  playerState.verticalSpeed = 0;
  playerState.onGround = true;
  carState.speed = 0;
  carState.rotation = 0;
  player.position.set(0, 0, 8);
  player.rotation.y = 0;
  car.position.set(0, 0, 12);
  car.rotation.y = 0;
}

function updatePlayer(delta, elapsed) {
  const turn = (keys.KeyQ || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
  playerState.rotation += turn * delta * 2.2;
  player.rotation.y = playerState.rotation;

  const forwardInput = (keys.KeyZ || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  const running = keys.ShiftLeft || keys.ShiftRight;
  const speed = running ? 9 : 4.5;

  if (forwardInput !== 0) {
    const dx = Math.sin(playerState.rotation) * forwardInput * speed * delta;
    const dz = Math.cos(playerState.rotation) * forwardInput * speed * delta;
    moveWithCollisions(player, dx, dz, 0.6);
  }

  if (keys.Space && playerState.onGround) {
    playerState.verticalSpeed = 7;
    playerState.onGround = false;
  }

  playerState.verticalSpeed -= 18 * delta;
  player.position.y += playerState.verticalSpeed * delta;
  if (player.position.y <= 0) {
    player.position.y = 0;
    playerState.verticalSpeed = 0;
    playerState.onGround = true;
  }

  const moving = forwardInput !== 0 && playerState.onGround;
  player.children[0].position.y = 1.15 + (moving ? Math.sin(elapsed * 12) * 0.08 : 0);
}

function updateCar(delta) {
  const throttle = keys.KeyZ || keys.ArrowUp;
  const brake = keys.KeyS || keys.ArrowDown;

  if (throttle) carState.speed += 12 * delta;
  if (brake) carState.speed -= 16 * delta;
  if (!throttle && !brake) carState.speed *= Math.pow(0.985, delta * 60);
  carState.speed = THREE.MathUtils.clamp(carState.speed, -10, 32);

  const steer = (keys.KeyQ || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
  if (Math.abs(carState.speed) > 0.1) {
    const steeringStrength = Math.min(Math.abs(carState.speed) / 8, 1);
    carState.rotation += steer * delta * 1.4 * Math.sign(carState.speed) * steeringStrength;
  }
  car.rotation.y = carState.rotation;

  const dx = Math.sin(carState.rotation) * carState.speed * delta;
  const dz = Math.cos(carState.rotation) * carState.speed * delta;
  const moved = moveWithCollisions(car, dx, dz, 1.4);
  if (!moved && (throttle || brake)) carState.speed = 0;

  car.userData.wheels.forEach((wheel) => {
    wheel.rotation.x += carState.speed * delta * 2;
  });
}

const cameraTarget = new THREE.Vector3();
function updateCamera(delta) {
  const object = inCar ? car : player;
  const rotation = inCar ? carState.rotation : playerState.rotation;
  const distance = inCar ? 11 : 7;
  const height = inCar ? 5.5 : 4.5;
  const desired = new THREE.Vector3(
    object.position.x - Math.sin(rotation) * distance,
    object.position.y + height,
    object.position.z - Math.cos(rotation) * distance
  );

  camera.position.lerp(desired, 1 - Math.exp(-delta * 5));
  cameraTarget.set(object.position.x, object.position.y + 1.5, object.position.z);
  camera.lookAt(cameraTarget);
}

function updateHud() {
  modeElement.textContent = inCar ? 'EN VOITURE' : 'À PIED';
  speedElement.textContent = inCar ? `${Math.abs(carState.speed * 3.6).toFixed(0)} km/h` : '0 km/h';

  const controlled = inCar ? car.position : player.position;
  const distance = controlled.distanceTo(objectivePosition);
  if (!completed && distance < 4) {
    completed = true;
    objective.visible = false;
  }

  objectiveElement.textContent = completed
    ? 'Objectif atteint ! Appuie sur R pour recommencer.'
    : `Objectif : marqueur jaune à ${distance.toFixed(0)} m`;
}

const controlledKeys = new Set([
  'KeyZ',
  'KeyQ',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
  'ShiftLeft',
  'ShiftRight'
]);

window.addEventListener('keydown', (event) => {
  if (controlledKeys.has(event.code)) event.preventDefault();
  keys[event.code] = true;
  if (event.code === 'KeyE' && !event.repeat) toggleVehicle();
  if (event.code === 'KeyR' && !event.repeat) resetGame();
});

window.addEventListener('keyup', (event) => {
  keys[event.code] = false;
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
camera.position.set(0, 5, 0);

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  if (inCar) updateCar(delta);
  else updatePlayer(delta, elapsed);

  objective.rotation.y += delta;
  updateCamera(delta);
  updateHud();
  renderer.render(scene, camera);
}

animate();
