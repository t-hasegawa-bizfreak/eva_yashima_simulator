import * as THREE from "three";
import { Player } from "../player/Player";

export class CameraController {
  readonly camera: THREE.PerspectiveCamera;
  isFirstPerson = false;
  yaw = 0;
  pitch = 0;
  shake = 0;
  private thirdPersonDistance = 85;
  private readonly minThirdDistance = 35;
  private readonly maxThirdDistance = 170;
  private readonly minFov = 45;
  private readonly maxFov = 90;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(70, aspect, 0.1, 2000);
  }

  onMouseMove(dx: number, dy: number): void {
    this.yaw += dx * 0.002;
    this.pitch -= dy * 0.0015;
    this.pitch = THREE.MathUtils.clamp(this.pitch, -0.4, 0.4);
  }

  rotateYaw(delta: number): void {
    this.yaw += delta;
  }

  onWheel(deltaY: number): void {
    if (this.isFirstPerson) {
      this.camera.fov = THREE.MathUtils.clamp(this.camera.fov + deltaY * 0.02, this.minFov, this.maxFov);
      this.camera.updateProjectionMatrix();
      return;
    }

    this.thirdPersonDistance = THREE.MathUtils.clamp(
      this.thirdPersonDistance + deltaY * 0.05,
      this.minThirdDistance,
      this.maxThirdDistance
    );
  }

  toggleView(): void {
    this.isFirstPerson = !this.isFirstPerson;
  }

  kickShake(power: number): void {
    this.shake = Math.max(this.shake, power);
  }

  update(player: Player, dt: number): void {
    this.shake = Math.max(0, this.shake - dt * 4);
    const wobble = new THREE.Vector3(
      (Math.random() - 0.5) * this.shake,
      (Math.random() - 0.5) * this.shake,
      (Math.random() - 0.5) * this.shake
    );

    const target = player.group.position.clone().add(new THREE.Vector3(Math.sin(this.yaw) * 120, 24 + Math.sin(this.pitch) * 80, -Math.cos(this.yaw) * 120));

    if (this.isFirstPerson) {
      const eye = player.getEyeWorldPosition();
      this.camera.position.copy(eye).add(wobble);
    } else {
      const back = new THREE.Vector3(
        -Math.sin(this.yaw) * this.thirdPersonDistance,
        40,
        Math.cos(this.yaw) * this.thirdPersonDistance
      );
      this.camera.position.copy(player.group.position).add(back).add(wobble);
    }

    this.camera.lookAt(target);
  }
}
