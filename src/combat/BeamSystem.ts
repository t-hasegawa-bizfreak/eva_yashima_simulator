import * as THREE from "three";

type BeamPart = {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  fadeSpeed: number;
};

const BEAM_COLORS = [0xff4d4d, 0xffa64d, 0xfff14d, 0x66ff66, 0x4dd2ff, 0xb266ff];

export class BeamSystem {
  private parts: BeamPart[] = [];
  private flash = 0;

  fire(scene: THREE.Scene, from: THREE.Vector3, direction: THREE.Vector3, length = 1200, charge = 0): void {
    this.dispose(scene);

    const dir = direction.clone().normalize();
    const upRef = Math.abs(dir.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(dir, upRef).normalize();
    const up = new THREE.Vector3().crossVectors(right, dir).normalize();

    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const center = from.clone().add(dir.clone().multiplyScalar(length * 0.5));

    const baseRadius = 1.4 + charge * 4.8;
    const ringRadius = 2.6 + charge * 5.0;
    // More charge means longer beam persistence.
    const lifeMultiplier = 1 + charge * 2.2;

    for (let i = 0; i < 6; i += 1) {
      const angle = (i / 6) * Math.PI * 2;
      const offset = right
        .clone()
        .multiplyScalar(Math.cos(angle) * ringRadius)
        .add(up.clone().multiplyScalar(Math.sin(angle) * ringRadius));

      const coreMat = new THREE.MeshBasicMaterial({ color: BEAM_COLORS[i], transparent: true, opacity: 0.95 });
      const auraMat = new THREE.MeshBasicMaterial({ color: BEAM_COLORS[i], transparent: true, opacity: 0.35 });

      const core = new THREE.Mesh(new THREE.CylinderGeometry(baseRadius, baseRadius * 0.65, length, 12), coreMat);
      const aura = new THREE.Mesh(new THREE.CylinderGeometry(baseRadius * 2.2, baseRadius * 1.4, length, 12), auraMat);

      core.position.copy(center).add(offset);
      aura.position.copy(center).add(offset);
      core.quaternion.copy(q);
      aura.quaternion.copy(q);

      scene.add(core, aura);

      this.parts.push({ mesh: core, material: coreMat, fadeSpeed: 4.2 / lifeMultiplier });
      this.parts.push({ mesh: aura, material: auraMat, fadeSpeed: 2.7 / lifeMultiplier });
    }

    this.flash = 0.65 + charge * 0.25;
  }

  update(scene: THREE.Scene, dt: number): number {
    if (this.parts.length > 0) {
      for (const part of this.parts) {
        part.material.opacity = Math.max(0, part.material.opacity - dt * part.fadeSpeed);
        part.mesh.scale.x += dt * 0.25;
        part.mesh.scale.z += dt * 0.25;
      }

      const alive = this.parts.some((part) => part.material.opacity > 0.01);
      if (!alive) this.dispose(scene);
    }

    this.flash = Math.max(0, this.flash - dt * 1.4);
    return this.flash;
  }

  private dispose(scene: THREE.Scene): void {
    for (const part of this.parts) {
      scene.remove(part.mesh);
      part.mesh.geometry.dispose();
      part.material.dispose();
    }
    this.parts = [];
  }
}
