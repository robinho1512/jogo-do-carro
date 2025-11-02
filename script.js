// CENÁRIO E ELEMENTOS
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer();
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

const hud = document.getElementById("hud");
const restartScreen = document.getElementById("restartScreen");
const finalScore = document.getElementById("finalScore");

let marca = 1;
let maxSpeed = 0.2;
let carSpeed = 0;
let acceleration = 0.02;
let friction = 0.96;
let lateralSpeed = 0;
let lateralAcceleration = 0.05;
let lateralFriction = 0.9;
let score = 0;
let startTime = Date.now();
let animationId;
let obstacles = [];
let finishLine = null;
let gameWon = false;

function atualizarMarcha() {
  marca = Math.max(1, Math.min(marca, 5));
  maxSpeed = 0.2 + (marca - 1) * 0.2;
}

// Estrada e ambiente
const road = new THREE.Mesh(new THREE.BoxGeometry(10, 0.1, 1600), new THREE.MeshBasicMaterial({ color: 0x333333 }));
road.position.set(0, 0, -500);
scene.add(road);

const grassMaterial = new THREE.MeshBasicMaterial({ color: 0x228B22 });
const grassLeft = new THREE.Mesh(new THREE.BoxGeometry(20, 0.1, 1600), grassMaterial);
grassLeft.position.set(-15, 0, -500);
scene.add(grassLeft);
const grassRight = new THREE.Mesh(new THREE.BoxGeometry(20, 0.1, 1600), grassMaterial);
grassRight.position.set(15, 0, -500);
scene.add(grassRight);

const stripes = [];
for (let i = 0; i < 250; i++) {
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 2), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  stripe.position.set(0, 0.051, -i * 4);
  scene.add(stripe);
  stripes.push(stripe);
}

function createTree(x, z) {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1), new THREE.MeshBasicMaterial({ color: 0x8B4513 }));
  trunk.position.set(x, 0.5, z);
  const foliage = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 8), new THREE.MeshBasicMaterial({ color: 0x006400 }));
  foliage.position.set(x, 1.5, z);
  scene.add(trunk);
  scene.add(foliage);
}
for (let i = 0; i < 250; i++) {
  const z = -i * 4;
  createTree(-12, z);
  createTree(12, z);
}

function createFence(x, zStart, zEnd) {
  const postMaterial = new THREE.MeshBasicMaterial({ color: 0xaaaaaa });
  const barMaterial = new THREE.MeshBasicMaterial({ color: 0x888888 });
  for (let z = zStart; z > zEnd; z -= 4) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.1), postMaterial);
    post.position.set(x, 0.25, z);
    scene.add(post);
    const barTop = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 4), barMaterial);
    barTop.position.set(x, 0.4, z - 2);
    scene.add(barTop);
    const barBottom = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 4), barMaterial);
    barBottom.position.set(x, 0.2, z - 2);
    scene.add(barBottom);
  }
}
createFence(-9, 0, -1000);
createFence(9, 0, -1000);

// Carro do jogador
const car = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 1.6), new THREE.MeshBasicMaterial({ color: Math.random() * 0xffffff }));
car.position.set(0, 0.2, 0);
scene.add(car);

const wheelMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });
for (let x of [-0.4, 0.4]) {
  for (let z of [-0.6, 0.6]) {
    const wheel = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), wheelMaterial);
    wheel.position.set(x, -0.1, z);
    car.add(wheel);
  }
}

const spoilerGroup = new THREE.Group();
const verticalMaterial = new THREE.MeshBasicMaterial({ color: 0x444444 });
for (let x of [-0.3, 0.3]) {
  const vertical = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.05), verticalMaterial);
  vertical.position.set(x, 0.6, 0.8);
  spoilerGroup.add(vertical);
}
const horizontalMaterial = new THREE.MeshBasicMaterial({ color: 0x888888 });
const horizontal = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.1), horizontalMaterial);
horizontal.position.set(0, 0.7, 0.8);
spoilerGroup.add(horizontal);
car.add(spoilerGroup);

// Obstáculos
function createObstacle() {
  const carGroup = new THREE.Group();
  const color = Math.random() * 0xffffff;
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 1.6), new THREE.MeshBasicMaterial({ color }));
  body.position.y = 0.4;
  carGroup.add(body);
  for (let x of [-0.4, 0.4]) {
    for (let z of [-0.6, 0.6]) {
      const wheel = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), wheelMaterial);
      wheel.position.set(x, 0.1, z);
      carGroup.add(wheel);
    }
  }
  const spoilerGroup = new THREE.Group();
  for (let x of [-0.3, 0.3]) {
    const vertical = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.05), verticalMaterial);
    vertical.position.set(x, 0.6, -1.1);
    spoilerGroup.add(vertical);
  }
  const horizontal = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.1), horizontalMaterial);
  horizontal.position.set(0, 0.75, -1.1);
  spoilerGroup.add(horizontal);
  carGroup.add(spoilerGroup);
  carGroup.position.set((Math.random() - 0.5) * 8, 0, -200);
  carGroup.userData.direction = Math.random() > 0.5 ? 1 : -1;
  scene.add(carGroup);
  obstacles.push(carGroup);
}

function explode(position) {
  const explosion = new THREE.Mesh(new THREE.SphereGeometry(2, 16, 16), new THREE.MeshBasicMaterial({ color: 0xff6600, transparent: true, opacity: 1 }));
  explosion.position.copy(position);
  scene.add(explosion);
  let scale = 1;
  const anim = setInterval(() => {
    scale += 0.2;
    explosion.scale.set(scale, scale, scale);
    explosion.material.opacity -= 0.05;
    if (explosion.material.opacity <= 0) {
      clearInterval(anim);
      scene.remove(explosion);
    }
  }, 50);
}

function createFinishLine() {
  finishLine = new THREE.Mesh(new THREE.BoxGeometry(10, 0.1, 1), new THREE.MeshBasicMaterial({ color: 0xffff00 }));
  finishLine.position.set(0, 0.05, car.position.z - 100);
  scene.add(finishLine);
}

// LOOP PRINCIPAL
function animate() {
  animationId = requestAnimationFrame(animate);
  const elapsed = (Date.now() - startTime) / 1000;
  score = Math.floor(elapsed * 10);
  hud.innerHTML = `⏱ Tempo: ${elapsed.toFixed(1)}s<br>🏆 Pontos: ${score}<br>⚙️ Marca: ${marca}`;

  carSpeed *= friction;
  lateralSpeed *= lateralFriction;

  car.position.z -= carSpeed;
  car.position.x += lateralSpeed;

    car.position.x = Math.max(-4.5, Math.min(4.5, car.position.x));

  if (elapsed >= 500 && !finishLine) createFinishLine();
  if (finishLine && car.position.z < finishLine.position.z && !gameWon) {
    gameWon = true;
    finalScore.innerText = "Você ganhou PARABÉNS!!";
    restartScreen.style.display = "flex";
    cancelAnimationFrame(animationId);
  }

  obstacles.forEach((obs, i) => {
    obs.position.z += carSpeed + 0.3;
    obs.position.x += 0.02 * obs.userData.direction;
    if (obs.position.x > 4.5 || obs.position.x < -4.5) {
      obs.userData.direction *= -1;
    }

    if (obs.position.z > 5) {
      scene.remove(obs);
      obstacles.splice(i, 1);
    }

    if (
      Math.abs(obs.position.z - car.position.z) < 1.5 &&
      Math.abs(obs.position.x - car.position.x) < 1
    ) {
      explode(car.position);
      cancelAnimationFrame(animationId);
      finalScore.innerText = `Pontuação: ${score}`;
      restartScreen.style.display = "flex";
    }
  });

  camera.position.lerp(new THREE.Vector3(car.position.x, car.position.y + 2, car.position.z + 6), 0.1);
  camera.lookAt(car.position.x, car.position.y + 0.4, car.position.z);

  renderer.render(scene, camera);
}
animate();

// CONTROLES DO TECLADO
document.addEventListener("keydown", (e) => {
  switch (e.key) {
    case "ArrowLeft":
      lateralSpeed = Math.max(lateralSpeed - lateralAcceleration, -0.5);
      break;
    case "ArrowRight":
      lateralSpeed = Math.min(lateralSpeed + lateralAcceleration, 0.5);
      break;
    case "ArrowUp":
      carSpeed = Math.min(carSpeed + acceleration, maxSpeed);
      break;
    case "ArrowDown":
      carSpeed = Math.max(carSpeed - acceleration, -maxSpeed / 2);
      break;
    case "q":
      marca++;
      atualizarMarcha();
      break;
    case "e":
      marca--;
      atualizarMarcha();
      break;
    case " ":
      if (restartScreen.style.display === "flex") {
        score = 0;
        startTime = Date.now();
        obstacles.forEach(obs => scene.remove(obs));
        obstacles = [];
        car.position.set(0, 0.2, 0);
        carSpeed = 0;
        lateralSpeed = 0;
        marca = 1;
        atualizarMarcha();
        finishLine = null;
        gameWon = false;
        restartScreen.style.display = "none";
        animate();
      }
      break;
  }
});

// GERAÇÃO DE OBSTÁCULOS
setInterval(createObstacle, 1200);

// GERAÇÃO DE OBSTÁCULOS
setInterval(createObstacle, 1500);

// POSIÇÃO INICIAL DA CÂMERA
camera.position.set(0, 6, 12);
camera.lookAt(0, 0.4, 0);

// INICIALIZA MARCHA
atualizarMarcha();
