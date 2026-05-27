import * as THREE from "three";
import { SeededRandom } from "../utils/seededRandom";

export const SHOOTING_LANE = {
  minX: -20,
  maxX: 20,
  minZ: -500,
  maxZ: 0
};

export type CityMapResult = {
  enemyAnchor: THREE.Vector3;
};

export function createCityMap(scene: THREE.Scene): CityMapResult {
  const random = new SeededRandom(20260527);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1400, 1400),
    new THREE.MeshStandardMaterial({ color: 0x080d18, roughness: 0.95, metalness: 0.1 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const roadMat = new THREE.MeshStandardMaterial({ color: 0x161c2b, roughness: 0.9, metalness: 0.15 });
  const step = 80;
  const width = 16;

  for (let i = -640; i <= 560; i += step) {
    const roadX = new THREE.Mesh(new THREE.BoxGeometry(width, 0.2, 1200), roadMat);
    roadX.position.set(i, 0.1, -40);
    roadX.receiveShadow = true;
    scene.add(roadX);

    const roadZ = new THREE.Mesh(new THREE.BoxGeometry(1200, 0.2, width), roadMat);
    roadZ.position.set(0, 0.1, i - 40);
    roadZ.receiveShadow = true;
    scene.add(roadZ);
  }

  const laneMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(42, 500),
    new THREE.MeshStandardMaterial({ color: 0x1f3f7c, emissive: 0x102450, emissiveIntensity: 0.7, transparent: true, opacity: 0.35 })
  );
  laneMesh.rotation.x = -Math.PI / 2;
  laneMesh.position.set(0, 0.2, -250);
  scene.add(laneMesh);

  const bldMat = new THREE.MeshStandardMaterial({ color: 0x2c374d, roughness: 0.8, metalness: 0.25 });
  const blockHalf = (step - width) * 0.5;

  for (let x = -560; x <= 560; x += step) {
    for (let z = -560; z <= 440; z += step) {
      const px = x + random.range(-8, 8);
      const pz = z + random.range(-8, 8);

      const isLane = px >= SHOOTING_LANE.minX && px <= SHOOTING_LANE.maxX && pz >= SHOOTING_LANE.minZ && pz <= SHOOTING_LANE.maxZ;
      if (isLane) continue;
      if (Math.abs(px) < 60 && pz > -70 && pz < 80) continue;

      const h = random.range(24, 160);
      const w = random.range(blockHalf * 0.6, blockHalf * 1.15);
      const d = random.range(blockHalf * 0.6, blockHalf * 1.15);
      const building = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bldMat);
      building.position.set(px, h * 0.5, pz);
      building.castShadow = true;
      building.receiveShadow = true;
      scene.add(building);
    }
  }

  createPowerTowers(scene);

  const enemyPlatform = new THREE.Mesh(
    new THREE.CylinderGeometry(34, 44, 10, 24),
    new THREE.MeshStandardMaterial({ color: 0x252d3f, roughness: 0.8 })
  );
  enemyPlatform.position.set(0, 5, -500);
  enemyPlatform.receiveShadow = true;
  scene.add(enemyPlatform);

  return { enemyAnchor: new THREE.Vector3(0, 10, -500) };
}

function createPowerTowers(scene: THREE.Scene): void {
  const mat = new THREE.MeshStandardMaterial({ color: 0x556177, roughness: 0.7, metalness: 0.45 });
  for (let i = 0; i < 8; i += 1) {
    const z = -40 - i * 62;
    scene.add(makeTower(-15, z, mat));
    scene.add(makeTower(15, z, mat));

    if (i > 0) {
      const cable = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.35, 31, 8),
        new THREE.MeshStandardMaterial({ color: 0x7aa6ff, emissive: 0x21457f, emissiveIntensity: 0.65 })
      );
      cable.rotation.z = Math.PI / 2;
      cable.position.set(0, 21, z);
      scene.add(cable);
    }
  }
}

function makeTower(x: number, z: number, mat: THREE.Material): THREE.Object3D {
  const group = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.6, 36, 6), mat);
  pole.position.y = 18;
  pole.castShadow = true;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(11, 1.4, 1.4), mat);
  arm.position.y = 30;
  group.add(pole, arm);
  group.position.set(x, 0, z);
  return group;
}
