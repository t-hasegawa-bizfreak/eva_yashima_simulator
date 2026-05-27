import * as THREE from "three";

export class HitSystem {
  private raycaster = new THREE.Raycaster();

  checkCoreHit(camera: THREE.Camera, core: THREE.Object3D): boolean {
    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), camera as THREE.PerspectiveCamera);
    return this.raycaster.intersectObject(core, true).length > 0;
  }

  getAimDirection(camera: THREE.Camera): THREE.Vector3 {
    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), camera as THREE.PerspectiveCamera);
    return this.raycaster.ray.direction.clone().normalize();
  }

  checkHitFromDirection(origin: THREE.Vector3, direction: THREE.Vector3, target: THREE.Object3D): boolean {
    this.raycaster.set(origin, direction.clone().normalize());
    return this.raycaster.intersectObject(target, true).length > 0;
  }
}
