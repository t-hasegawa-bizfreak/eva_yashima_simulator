# EVA Yashima Simulator

Three.js + Vite + TypeScript で作成した、都市マップ上の長距離ビーム攻撃シミュレーターです。

## Requirements

- Node.js 18+
- npm

## Setup

```bash
npm install
```

## Run (Development)

### Windows (PowerShell)

```powershell
npm.cmd run dev
```

### macOS / Linux (zsh, bash)

```bash
npm run dev
```

起動後、Vite が表示する URL（通常 `http://localhost:5173`）をブラウザで開いてください。

## Build

### Windows

```powershell
npm.cmd run build
```

### macOS / Linux

```bash
npm run build
```

## Controls

- `W/A/S/D`: 移動（カメラ正面基準）
- `Mouse`: 視点操作
- `Q/E`: キャラクター旋回
- `Shift`: ダッシュ
- `G`: ジャンプ（長押しでホバー）
- `Space` 長押し: チャージ
- `Space` 離す: ビーム発射
- `V`: 一人称/三人称切り替え
- `Tab`: ロックオン ON/OFF
- `R`: リセット

## Assets

以下のモデルを使用します。

- `public/models/player.glb`
- `public/models/enemy.glb`

## Notes

- このプロジェクトは Windows と macOS の両方で実行可能です。
- PowerShell の実行ポリシー環境では `npm` ではなく `npm.cmd` を使うと安定します。
