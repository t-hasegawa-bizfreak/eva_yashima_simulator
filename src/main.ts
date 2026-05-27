import * as THREE from "three";
import { createCityMap } from "./world/createCityMap";
import { loadModel } from "./models/loadModel";
import { Player } from "./player/Player";
import { Enemy } from "./enemy/Enemy";
import { CameraController } from "./camera/CameraController";
import { ChargeSystem } from "./combat/ChargeSystem";
import { BeamSystem } from "./combat/BeamSystem";
import { HitSystem } from "./combat/HitSystem";
import { HUD } from "./ui/HUD";
import "./styles/main.css";

const PLAYER_MODEL_SCALE = 1;
const ENEMY_MODEL_SCALE = 1;
const PLAYER_TARGET_HEIGHT = 32;
const ENEMY_TARGET_HEIGHT = 70;

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("#app not found");

const hudLayer = document.createElement("div");
hudLayer.className = "hud-root";
app.appendChild(hudLayer);
const hud = new HUD(hudLayer);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x03050b);
scene.fog = new THREE.Fog(0x050a14, 230, 1300);

const ambient = new THREE.AmbientLight(0x6d88bb, 0.45);
scene.add(ambient);

const moon = new THREE.DirectionalLight(0x99bcff, 1.15);
moon.position.set(140, 220, 100);
moon.castShadow = true;
scene.add(moon);

const city = createCityMap(scene);
const player = new Player(scene);
const enemy = new Enemy(scene, city.enemyAnchor);
const cameraCtl = new CameraController(window.innerWidth / window.innerHeight);
const charge = new ChargeSystem();
const beam = new BeamSystem();
const hit = new HitSystem();
const PLAYER_TURN_SPEED = 1.7;
let playerYaw = Math.PI;
let lockOn = false;

const mixers: THREE.AnimationMixer[] = [];
let playerIdleAction: THREE.AnimationAction | null = null;
let playerMoveAction: THREE.AnimationAction | null = null;
let playerWasMoving = false;

void loadModel("/models/player.glb", PLAYER_MODEL_SCALE, PLAYER_TARGET_HEIGHT).then((res) => {
  if (res.ok) {
    player.attachModel(res.root);

    if (res.mixer && res.animations.length > 0) {
      const idleClip =
        res.animations.find((clip) => /idle|stand/i.test(clip.name)) ?? res.animations[0];
      const moveClip =
        res.animations.find((clip) => /walk|run|move/i.test(clip.name)) ?? res.animations[0];

      playerIdleAction = res.mixer.clipAction(idleClip);
      playerMoveAction = res.mixer.clipAction(moveClip);
      playerIdleAction.reset().play();
      if (playerMoveAction !== playerIdleAction) {
        playerMoveAction.reset();
        playerMoveAction.enabled = true;
        playerMoveAction.setEffectiveWeight(0);
        playerMoveAction.play();
      } else {
        playerMoveAction.paused = true;
      }
    }
  } else {
    hud.log("PLAYER MODEL LOAD FAILED");
  }
  if (res.mixer) mixers.push(res.mixer);
});

void loadModel("/models/enemy.glb", ENEMY_MODEL_SCALE, ENEMY_TARGET_HEIGHT).then((res) => {
  if (res.ok) {
    enemy.attachModel(res.root);
    if (res.mixer && res.animations.length > 0) {
      res.mixer.clipAction(res.animations[0]).play();
    }
  } else {
    hud.log("ENEMY MODEL LOAD FAILED");
  }
  if (res.mixer) mixers.push(res.mixer);
});

const keys = new Set<string>();
let lastMouseX: number | null = null;
let lastMouseY: number | null = null;

renderer.domElement.addEventListener("click", async () => {
  if (document.pointerLockElement !== renderer.domElement) {
    await renderer.domElement.requestPointerLock();
  }
});

window.addEventListener("keydown", (e) => {
  keys.add(e.code);
  if (e.code === "Tab") {
    e.preventDefault();
    lockOn = !lockOn;
    hud.log(lockOn ? "LOCK ON" : "LOCK OFF");
  }
  if (e.code === "KeyV") {
    cameraCtl.toggleView();
    player.setFirstPersonMode(cameraCtl.isFirstPerson);
    hud.setMode(cameraCtl.isFirstPerson);
  }
  if (e.code === "Space" && !charge.charging) {
    charge.start();
    hud.log("CHARGING");
  }
  if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
    const dashed = player.triggerDash();
    if (dashed) {
      hud.log("BOOST DASH");
      cameraCtl.kickShake(0.35);
    }
  }
  if (e.code === "KeyG") {
    player.setHoverActive(true);
    const jumped = player.triggerJump();
    if (jumped) {
      hud.log("JUMP");
      cameraCtl.kickShake(0.2);
    }
  }
  if (e.code === "KeyR") {
    player.reset();
    enemy.reset();
    charge.reset();
    hud.log("SYSTEM RESET");
    hud.result("");
  }
});

window.addEventListener("keyup", (e) => {
  keys.delete(e.code);
  if (e.code === "KeyG") {
    player.setHoverActive(false);
  }
  if (e.code !== "Space") return;

  const chargeValue = charge.release();
  const from = player.getMuzzleWorldPosition();
  const lockTarget = enemy.group.position.clone().add(new THREE.Vector3(0, 18, 0));
  let aimDir: THREE.Vector3;
  if (lockOn) {
    aimDir = lockTarget.clone().sub(from).normalize();
  } else {
    const charForward = new THREE.Vector3(0, 0, 1).applyQuaternion(player.group.quaternion).normalize();
    const camForward = new THREE.Vector3();
    cameraCtl.camera.getWorldDirection(camForward);
    aimDir = new THREE.Vector3(charForward.x, camForward.y, charForward.z).normalize();
  }
  beam.fire(scene, from, aimDir, 1500, chargeValue);
  cameraCtl.kickShake(0.75);

  const enemyHit = hit.checkHitFromDirection(from, aimDir, enemy.getHitTarget());
  if (chargeValue >= 0.8 && enemyHit) {
    enemy.triggerSuccess();
    hud.log("TARGET IMPACT");
    hud.result("MISSION SUCCESS");
  } else if (chargeValue < 0.8) {
    hud.log("INSUFFICIENT CHARGE");
    hud.result("INSUFFICIENT CHARGE");
  } else {
    hud.log("MISS");
    hud.result("MISS");
  }
});

window.addEventListener("mousemove", (e) => {
  if (document.pointerLockElement === renderer.domElement) {
    cameraCtl.onMouseMove(e.movementX, e.movementY);
    return;
  }

  if (lastMouseX === null || lastMouseY === null) {
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    return;
  }

  const dx = e.clientX - lastMouseX;
  const dy = e.clientY - lastMouseY;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
  cameraCtl.onMouseMove(dx, dy);
});

window.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    cameraCtl.onWheel(e.deltaY);
  },
  { passive: false }
);

window.addEventListener("resize", () => {
  cameraCtl.camera.aspect = window.innerWidth / window.innerHeight;
  cameraCtl.camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

hud.setMode(cameraCtl.isFirstPerson);
player.setFirstPersonMode(cameraCtl.isFirstPerson);
hud.setHoverEnergy(player.getHoverEnergyRatio());

const clock = new THREE.Clock();

function getMovementInput(): THREE.Vector3 {
  const input = new THREE.Vector3();
  if (keys.has("KeyW")) input.z += 1;
  if (keys.has("KeyS")) input.z -= 1;
  if (keys.has("KeyA")) input.x -= 1;
  if (keys.has("KeyD")) input.x += 1;
  return input;
}

function tick(): void {
  requestAnimationFrame(tick);
  const dt = clock.getDelta();

  if (lockOn) {
    const toEnemy = enemy.group.position.clone().sub(player.group.position);
    playerYaw = Math.atan2(toEnemy.x, toEnemy.z);
  } else {
    if (keys.has("KeyQ")) playerYaw += PLAYER_TURN_SPEED * dt;
    if (keys.has("KeyE")) playerYaw -= PLAYER_TURN_SPEED * dt;
  }

  const movementInput = getMovementInput();
  const isMoving = movementInput.lengthSq() > 0;
  player.update(dt, movementInput, playerYaw, cameraCtl.yaw);
  charge.update(dt);
  cameraCtl.update(player, dt);

  enemy.update(dt);
  const lockTarget = enemy.group.position.clone().add(new THREE.Vector3(0, 18, 0));
  if (lockOn) {
    if (cameraCtl.isFirstPerson) {
      cameraCtl.camera.lookAt(lockTarget);
    } else {
      const toEnemy = lockTarget.clone().sub(player.group.position);
      toEnemy.y = 0;
      if (toEnemy.lengthSq() > 0.0001) {
        toEnemy.normalize();
      } else {
        toEnemy.set(0, 0, -1);
      }

      // Lock camera keeps player framed near center while facing enemy.
      const desiredPos = player.group.position
        .clone()
        .addScaledVector(toEnemy, -95)
        .add(new THREE.Vector3(0, 40, 0));
      cameraCtl.camera.position.lerp(desiredPos, 0.24);

      const isAirborne = player.group.position.y > 0.01;
      const lookAtPos = isAirborne
        ? lockTarget
        : player.group.position.clone().addScaledVector(toEnemy, 180).add(new THREE.Vector3(0, 18, 0));
      cameraCtl.camera.lookAt(lookAtPos);
    }
  }

  mixers.forEach((m) => m.update(dt));

  if (playerMoveAction && playerIdleAction) {
    if (playerMoveAction === playerIdleAction) {
      playerMoveAction.paused = !isMoving;
      if (isMoving && !playerMoveAction.isRunning()) playerMoveAction.play();
    } else if (isMoving !== playerWasMoving) {
      if (isMoving) {
        playerMoveAction.reset().fadeIn(0.15).play();
        playerIdleAction.fadeOut(0.15);
      } else {
        playerIdleAction.reset().fadeIn(0.15).play();
        playerMoveAction.fadeOut(0.15);
      }
    }
    playerWasMoving = isMoving;
  }

  const flash = beam.update(scene, dt);
  renderer.toneMappingExposure = 1 + flash * 0.5;

  if (charge.charging) cameraCtl.kickShake(0.3 + charge.value * 0.35);

  hud.setCharge(charge.value);
  hud.setHoverEnergy(player.getHoverEnergyRatio());
  hud.setMinimap(player.group.position, enemy.group.position);
  cameraCtl.camera.updateMatrixWorld(true);
  hud.setLockOn(lockOn, lockTarget, cameraCtl.camera);
  renderer.render(scene, cameraCtl.camera);
}

tick();
