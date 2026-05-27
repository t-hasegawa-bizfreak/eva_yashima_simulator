import * as THREE from "three";

export class Enemy {
  readonly group = new THREE.Group();
  readonly weakCore: THREE.Mesh;
  private explosion: THREE.Mesh;
  private bodyMaterial = new THREE.MeshStandardMaterial({ color: 0x443244, roughness: 0.7 });
  private successTime = 0;
  private elapsed = 0;
  private baseY = 0;

  constructor(scene: THREE.Scene, position: THREE.Vector3) {
    this.group.position.copy(position);
    this.baseY = position.y;
    scene.add(this.group);

    const fallbackBody = new THREE.Mesh(new THREE.CylinderGeometry(12, 16, 30, 20), this.bodyMaterial);
    fallbackBody.position.y = 15;
    this.group.add(fallbackBody);

    const coreMat = new THREE.MeshStandardMaterial({ color: 0xffb077, emissive: 0x8b2a00, emissiveIntensity: 0.8 });
    this.weakCore = new THREE.Mesh(new THREE.SphereGeometry(4.8, 16, 16), coreMat);
    this.weakCore.position.set(0, 15, 8);
    this.group.add(this.weakCore);

    this.explosion = new THREE.Mesh(
      new THREE.SphereGeometry(1, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xff7b3d, transparent: true, opacity: 0 })
    );
    this.explosion.position.copy(this.weakCore.position);
    this.group.add(this.explosion);
  }

  attachModel(model: THREE.Object3D): void {
    // Ground alignment for arbitrary model origins.
    const box = new THREE.Box3().setFromObject(model);
    model.position.set(0, -box.min.y, 0);
    this.group.add(model);
  }

  triggerSuccess(): void {
    this.successTime = 1.2;
  }

  update(dt: number): void {
    this.elapsed += dt;
    this.group.position.y = this.baseY + Math.sin(this.elapsed * 1.25) * 5;
    this.group.rotation.y += dt * 0.45;

    if (this.successTime <= 0) return;
    this.successTime = Math.max(0, this.successTime - dt);

    const t = 1.2 - this.successTime;
    const coreMat = this.weakCore.material as THREE.MeshStandardMaterial;
    coreMat.emissiveIntensity = 1.2 + Math.sin(t * 30) * 0.8;

    const expMat = this.explosion.material as THREE.MeshBasicMaterial;
    this.explosion.scale.setScalar(1 + t * 20);
    expMat.opacity = Math.max(0, 0.75 - t * 0.8);

    this.bodyMaterial.emissive.setHex(0xaa3300);
    this.bodyMaterial.emissiveIntensity = 0.8;
  }

  reset(): void {
    this.successTime = 0;
    this.elapsed = 0;
    this.group.position.y = this.baseY;
    this.group.rotation.y = 0;
    this.explosion.scale.setScalar(1);
    (this.explosion.material as THREE.MeshBasicMaterial).opacity = 0;
    this.bodyMaterial.emissive.setHex(0x000000);
    this.bodyMaterial.emissiveIntensity = 0;
    const coreMat = this.weakCore.material as THREE.MeshStandardMaterial;
    coreMat.emissiveIntensity = 0.8;
  }

  getHitTarget(): THREE.Object3D {
    return this.group;
  }
}
