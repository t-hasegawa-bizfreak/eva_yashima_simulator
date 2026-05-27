import * as THREE from "three";

export class HUD {
  private modeEl: HTMLDivElement;
  private logEl: HTMLDivElement;
  private resultEl: HTMLDivElement;
  private chargeEl: HTMLDivElement;
  private hoverEl: HTMLDivElement;
  private crosshairEl: HTMLDivElement;
  private minimapCanvas: HTMLCanvasElement;
  private minimapCtx: CanvasRenderingContext2D;
  private lockEl: HTMLDivElement;
  private lockMarkerEl: HTMLDivElement;

  constructor(root: HTMLElement) {
    root.innerHTML = `
      <div class="hud-guide">
        <div class="hud-guide-title">CONTROLS</div>
        <div id="hud-mode">MODE: THIRD PERSON</div>
        <div>W/A/S/D: Move</div>
        <div>Mouse: View</div>
        <div>Q/E: Turn</div>
        <div>Shift: Dash</div>
        <div>G: Jump / Hold Hover</div>
        <div>Space Hold: Charge</div>
        <div>Space Release: Fire</div>
        <div>V: 1st/3rd View</div>
        <div>Tab: Lock On/Off</div>
        <div>R: Reset</div>
      </div>
      <div class="hud-log" id="hud-log">SYSTEM READY</div>
      <div class="hud-result" id="hud-result"></div>
      <div class="hud-bottom"><div id="hud-charge"></div></div>
      <div class="hud-hover-wrap"><div id="hud-hover"></div></div>
      <div class="minimap-wrap"><canvas id="hud-minimap" width="180" height="180"></canvas></div>
      <div class="hud-lock" id="hud-lock">LOCK ON</div>
      <div class="lock-marker" id="hud-lock-marker"></div>
      <div class="crosshair" id="hud-crosshair"><div></div></div>
    `;

    this.modeEl = document.getElementById("hud-mode") as HTMLDivElement;
    this.logEl = document.getElementById("hud-log") as HTMLDivElement;
    this.resultEl = document.getElementById("hud-result") as HTMLDivElement;
    this.chargeEl = document.getElementById("hud-charge") as HTMLDivElement;
    this.hoverEl = document.getElementById("hud-hover") as HTMLDivElement;
    this.crosshairEl = document.getElementById("hud-crosshair") as HTMLDivElement;
    this.minimapCanvas = document.getElementById("hud-minimap") as HTMLCanvasElement;
    this.lockEl = document.getElementById("hud-lock") as HTMLDivElement;
    this.lockMarkerEl = document.getElementById("hud-lock-marker") as HTMLDivElement;

    const ctx = this.minimapCanvas.getContext("2d");
    if (!ctx) throw new Error("Minimap 2D context not available");
    this.minimapCtx = ctx;
  }

  setMode(firstPerson: boolean): void {
    this.modeEl.textContent = firstPerson ? "MODE: FIRST PERSON" : "MODE: THIRD PERSON";
    this.crosshairEl.style.display = firstPerson ? "block" : "none";
  }

  setCharge(value: number): void {
    this.chargeEl.style.width = `${Math.floor(value * 100)}%`;
  }

  setHoverEnergy(value: number): void {
    this.hoverEl.style.width = `${Math.floor(value * 100)}%`;
  }

  setMinimap(playerPos: THREE.Vector3, enemyPos: THREE.Vector3): void {
    const ctx = this.minimapCtx;
    const w = this.minimapCanvas.width;
    const h = this.minimapCanvas.height;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(10,16,26,0.86)";
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(120,160,220,0.45)";
    ctx.lineWidth = 1;
    for (let i = 1; i < 6; i += 1) {
      const p = (w / 6) * i;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(w, p);
      ctx.stroke();
    }

    const mapHalf = 600;
    const toMini = (p: THREE.Vector3): { x: number; y: number } => {
      const nx = (THREE.MathUtils.clamp(p.x, -mapHalf, mapHalf) + mapHalf) / (mapHalf * 2);
      const nz = (THREE.MathUtils.clamp(p.z, -mapHalf, mapHalf) + mapHalf) / (mapHalf * 2);
      return { x: nx * w, y: nz * h };
    };

    const pl = toMini(playerPos);
    const en = toMini(enemyPos);

    ctx.fillStyle = "#80d4ff";
    ctx.beginPath();
    ctx.arc(pl.x, pl.y, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ff7d7d";
    ctx.beginPath();
    ctx.arc(en.x, en.y, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#d9e7ff";
    ctx.font = "11px Segoe UI";
    ctx.fillText("P", pl.x + 7, pl.y + 4);
    ctx.fillText("E", en.x + 8, en.y + 4);
  }

  setLockOn(enabled: boolean, enemyPos: THREE.Vector3, camera: THREE.Camera): void {
    this.lockEl.style.display = enabled ? "block" : "none";
    this.lockMarkerEl.style.display = enabled ? "block" : "none";
    if (!enabled) return;

    const p = enemyPos.clone().project(camera);
    const x = (p.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-p.y * 0.5 + 0.5) * window.innerHeight;
    this.lockMarkerEl.style.left = `${x}px`;
    this.lockMarkerEl.style.top = `${y}px`;
  }

  log(msg: string): void {
    this.logEl.textContent = msg;
  }

  result(msg: string): void {
    this.resultEl.textContent = msg;
    if (!msg) return;
    window.setTimeout(() => {
      if (this.resultEl.textContent === msg) this.resultEl.textContent = "";
    }, 1800);
  }
}
