import * as THREE from "three";

export class Player {
  readonly group = new THREE.Group();
  private model: THREE.Object3D | null = null;
  private speed = 160;
  private fallback: THREE.Mesh;
  private visualHeight = 24;
  private dashSpeed = 520;
  private dashTimeLeft = 0;
  private dashDuration = 0.16;
  private dashCooldown = 0.45;
  private dashCooldownLeft = 0;
  private verticalVelocity = 0;
  private gravity = 980;
  private jumpSpeed = 230;
  private hoverActive = false;
  private hoverEnergy = 100;
  private readonly maxHoverEnergy = 100;
  private readonly hoverDrainPerSec = 32;
  private readonly hoverRegenPerSec = 24;
  private readonly hoverLift = 1250;
  private readonly hoverDownLimit = -30;
  private leftJet: THREE.Mesh;
  private rightJet: THREE.Mesh;
  private leftJetOuter: THREE.Mesh;
  private rightJetOuter: THREE.Mesh;

  constructor(scene: THREE.Scene) {
    this.group.position.set(0, 0, 0);
    scene.add(this.group);

    this.fallback = new THREE.Mesh(
      new THREE.BoxGeometry(10, 18, 8),
      new THREE.MeshStandardMaterial({ color: 0x6f7f9e, metalness: 0.4, roughness: 0.4 })
    );
    this.fallback.position.y = 9;
    this.group.add(this.fallback);

    const baseJetMat = new THREE.MeshBasicMaterial({ color: 0x8fe6ff, transparent: true, opacity: 0.92 });
    const outerJetMat = new THREE.MeshBasicMaterial({ color: 0x46a9ff, transparent: true, opacity: 0.45 });
    this.leftJet = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 2.4, 11, 14), baseJetMat.clone());
    this.rightJet = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 2.4, 11, 14), baseJetMat.clone());
    this.leftJetOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 3.6, 16, 14), outerJetMat.clone());
    this.rightJetOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 3.6, 16, 14), outerJetMat.clone());
    const jetDir = new THREE.Vector3(0, -0.92, -0.38).normalize();
    const jetQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), jetDir);
    this.leftJet.quaternion.copy(jetQ);
    this.rightJet.quaternion.copy(jetQ);
    this.leftJetOuter.quaternion.copy(jetQ);
    this.rightJetOuter.quaternion.copy(jetQ);
    this.leftJet.position.set(-4, 10, 7);
    this.rightJet.position.set(4, 10, 7);
    this.leftJetOuter.position.copy(this.leftJet.position);
    this.rightJetOuter.position.copy(this.rightJet.position);
    this.leftJet.visible = false;
    this.rightJet.visible = false;
    this.leftJetOuter.visible = false;
    this.rightJetOuter.visible = false;
    this.group.add(this.leftJetOuter, this.rightJetOuter, this.leftJet, this.rightJet);
  }

  attachModel(model: THREE.Object3D): void {
    this.model = model;
    this.group.remove(this.fallback);

    const box = new THREE.Box3().setFromObject(model);
    model.position.set(0, -box.min.y, 0);
    const size = new THREE.Vector3();
    box.getSize(size);
    if (size.y > 0.0001) this.visualHeight = size.y;
    this.updateJetPlacement(box, size);

    this.group.add(model);
  }

  update(dt: number, moveInput: THREE.Vector3, facingYaw: number, movementYaw = facingYaw): void {
    this.group.rotation.y = facingYaw;
    this.dashCooldownLeft = Math.max(0, this.dashCooldownLeft - dt);

    if (this.dashTimeLeft > 0) {
      this.dashTimeLeft = Math.max(0, this.dashTimeLeft - dt);
      const dashForward = new THREE.Vector3(0, 0, 1).applyQuaternion(this.group.quaternion).normalize();
      dashForward.y = 0;
      this.group.position.addScaledVector(dashForward, this.dashSpeed * dt);
    }

    if (moveInput.lengthSq() > 0) {
      moveInput.normalize();
      const forward = new THREE.Vector3(Math.sin(movementYaw), 0, -Math.cos(movementYaw));
      const right = new THREE.Vector3(Math.cos(movementYaw), 0, Math.sin(movementYaw));
      const velocity = new THREE.Vector3();
      velocity.addScaledVector(forward, moveInput.z * this.speed * dt);
      velocity.addScaledVector(right, moveInput.x * this.speed * dt);
      this.group.position.add(velocity);
    }

    const isAirborne = this.group.position.y > 0.001 || this.verticalVelocity > 0;
    const canHover = this.hoverActive && isAirborne && this.hoverEnergy > 0;
    if (canHover) {
      this.verticalVelocity += this.hoverLift * dt;
      this.verticalVelocity = Math.max(this.verticalVelocity, this.hoverDownLimit);
      this.hoverEnergy = Math.max(0, this.hoverEnergy - this.hoverDrainPerSec * dt);
    } else {
      this.hoverEnergy = Math.min(this.maxHoverEnergy, this.hoverEnergy + this.hoverRegenPerSec * dt);
    }

    this.verticalVelocity -= this.gravity * dt;
    this.group.position.y += this.verticalVelocity * dt;
    if (this.group.position.y < 0) {
      this.group.position.y = 0;
      this.verticalVelocity = 0;
    }

    this.leftJet.visible = canHover;
    this.rightJet.visible = canHover;
    this.leftJetOuter.visible = canHover;
    this.rightJetOuter.visible = canHover;
    if (canHover) {
      const coreFlicker = 1.0 + Math.random() * 0.55;
      const outerFlicker = 1.0 + Math.random() * 0.75;
      this.leftJet.scale.set(1, coreFlicker, 1);
      this.rightJet.scale.set(1, coreFlicker, 1);
      this.leftJetOuter.scale.set(1, outerFlicker, 1);
      this.rightJetOuter.scale.set(1, outerFlicker, 1);
      (this.leftJet.material as THREE.MeshBasicMaterial).opacity = 0.7 + Math.random() * 0.25;
      (this.rightJet.material as THREE.MeshBasicMaterial).opacity = 0.7 + Math.random() * 0.25;
      (this.leftJetOuter.material as THREE.MeshBasicMaterial).opacity = 0.35 + Math.random() * 0.3;
      (this.rightJetOuter.material as THREE.MeshBasicMaterial).opacity = 0.35 + Math.random() * 0.3;
    }
  }

  triggerDash(): boolean {
    if (this.dashCooldownLeft > 0 || this.dashTimeLeft > 0) return false;
    this.dashTimeLeft = this.dashDuration;
    this.dashCooldownLeft = this.dashCooldown;
    return true;
  }

  triggerJump(): boolean {
    if (this.group.position.y > 0.001) return false;
    this.verticalVelocity = this.jumpSpeed;
    return true;
  }

  setHoverActive(active: boolean): void {
    this.hoverActive = active;
  }

  getHoverEnergyRatio(): number {
    return this.hoverEnergy / this.maxHoverEnergy;
  }

  getMuzzleWorldPosition(): THREE.Vector3 {
    return this.group.localToWorld(new THREE.Vector3(0, 18, -8));
  }

  getEyeWorldPosition(): THREE.Vector3 {
    const eyeHeight = Math.max(10, this.visualHeight * 0.9);
    return this.group.localToWorld(new THREE.Vector3(0, eyeHeight, -2));
  }

  setFirstPersonMode(enabled: boolean): void {
    if (this.model) {
      this.model.visible = !enabled;
    } else {
      this.fallback.visible = !enabled;
    }
  }

  reset(): void {
    this.group.position.set(0, 0, 0);
    this.group.rotation.set(0, 0, 0);
    this.verticalVelocity = 0;
    this.hoverEnergy = this.maxHoverEnergy;
    this.hoverActive = false;
    this.leftJet.visible = false;
    this.rightJet.visible = false;
  }

  private updateJetPlacement(worldBox: THREE.Box3, size: THREE.Vector3): void {
    const localMin = worldBox.min.clone().sub(this.group.position);
    const localMax = worldBox.max.clone().sub(this.group.position);

    const width = Math.max(1, size.x);
    const height = Math.max(1, size.y);
    const depth = Math.max(1, size.z);
    const halfSpacing = Math.max(1.8, width * 0.2);

    // +Z is treated as forward in this project, so back side is near minZ.
    const jetY = localMin.y + height * 0.56;
    const jetZ = localMin.z - depth * 0.08;

    this.leftJet.position.set(-halfSpacing, jetY, jetZ);
    this.rightJet.position.set(halfSpacing, jetY, jetZ);
    this.leftJetOuter.position.copy(this.leftJet.position);
    this.rightJetOuter.position.copy(this.rightJet.position);
  }
}
