export class ChargeSystem {
  value = 0;
  charging = false;

  update(dt: number): void {
    if (this.charging) {
      this.value = Math.min(1, this.value + dt * 0.4);
    }
  }

  start(): void {
    this.charging = true;
  }

  release(): number {
    this.charging = false;
    const v = this.value;
    this.value = 0;
    return v;
  }

  reset(): void {
    this.value = 0;
    this.charging = false;
  }
}
