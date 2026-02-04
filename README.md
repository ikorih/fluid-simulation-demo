# Fluid Simulation

WebGL/Three.js を使用したインタラクティブな流体シミュレーション。Navier-Stokes方程式に基づくリアルタイム流体力学シミュレーションをブラウザ上で実現します。

## デモ

- `index.html` - 基本デモ（単一ファイル版、file://で動作）
- `index-modules.html` - ESモジュール版（要HTTPサーバー）
- `variations-gallery.html` - バリエーションギャラリー（要HTTPサーバー）

## セットアップ

### 必要環境
- モダンブラウザ（Chrome, Firefox, Safari, Edge）
- ESモジュール版を使用する場合はHTTPサーバーが必要

### ローカルサーバーの起動例

```bash
# Python 3
python -m http.server 8080

# Node.js (npx)
npx serve .

# PHP
php -S localhost:8080
```

## 使用方法

### 基本的な使い方

```html
<!DOCTYPE html>
<html>
<head>
  <style>
    #fluid { width: 100vw; height: 100vh; }
  </style>
</head>
<body>
  <div id="fluid" ani-fluid></div>

  <script src="https://unpkg.com/three@0.160.0/build/three.min.js"></script>
  <script type="module" src="./src/main.js"></script>
</body>
</html>
```

`ani-fluid` 属性を持つ要素に自動的に流体シミュレーションが適用されます。

### 手動初期化

```javascript
import { FluidApp } from './src/FluidApp.js';

const app = new FluidApp({
  $wrapper: document.getElementById('fluid'),
  allowCursor: true  // マウスインタラクション有効
});

app.start();
```

### バリエーション付き初期化

```javascript
import { FluidAppVariant } from './src/FluidAppVariant.js';

const app = new FluidAppVariant({
  $wrapper: document.getElementById('fluid'),
  colorScheme: 'fire',      // カラースキーム
  motionPattern: 'spiral',  // モーションパターン
  allowCursor: true,
  config: {
    blur_scale: 150,
    film_grain: 0.4
  }
});

app.start();

// 動的に変更
app.setColorScheme('neon');
app.setMotionPattern('heartbeat');
```

## カラースキーム

| 名前 | 説明 | 特徴 |
|------|------|------|
| `ocean` | 青緑系 | 落ち着いた海のような色合い |
| `fire` | 炎/溶岩 | 温かみのある赤橙黄 |
| `aurora` | オーロラ | 神秘的な紫ピンク |
| `neon` | サイバー | ビビッドなマゼンタ/シアン |
| `sunset` | 夕焼け | ロマンチックなオレンジ紫 |
| `emerald` | エメラルド | 自然な緑系 |
| `gold` | 黄金 | メタリックなゴールド |
| `mono` | モノクローム | ミニマルな白黒 |
| `blood` | 深紅 | ダークな赤系 |
| `ice` | 氷 | クールな青白 |

## モーションパターン

| 名前 | 説明 | 動き |
|------|------|------|
| `circular` | 円運動 | シンプルな円を描く |
| `figure8` | 8の字 | ∞形状を描く |
| `lissajous` | リサジュー | 複雑な曲線パターン |
| `spiral` | 螺旋 | 拡大縮小する螺旋 |
| `pendulum` | 振り子 | 左右に揺れる |
| `breathing` | 呼吸 | 脈動するような動き |
| `wandering` | 浮遊 | ランダムに漂う |
| `wave` | 波 | 波のような横移動 |
| `orbit` | 楕円軌道 | 楕円を描く |
| `heartbeat` | 心拍 | 鼓動のようなパルス |

## 設定パラメータ

```javascript
const config = {
  // シミュレーション
  resolution: 0.25,         // 解像度（0.1〜1.0）
  dt: 0.016666666,          // タイムステップ
  iterations_poisson: 16,   // 圧力ソルバー反復回数

  // マウスインタラクション
  mouse_force: 3,           // マウス力の強さ
  cursor_size: 100,         // カーソル影響範囲

  // ビジュアルエフェクト
  blur_scale: 150,          // ブラーの強さ
  blur_direction: 16,       // ブラー方向
  blur_quality: 3,          // ブラー品質
  film_grain: 0.4,          // フィルムグレイン強度

  // 動作
  isBounce: false,          // 境界で跳ね返るか
  BFECC: true               // BFECC移流アルゴリズム使用
};
```

## API

### FluidApp

```javascript
const app = new FluidApp(options);

// メソッド
app.start()    // アニメーション開始
app.stop()     // アニメーション停止
app.destroy()  // リソース解放

// プロパティ
app.config     // 設定オブジェクト（読み取り専用）
```

### FluidAppVariant

```javascript
const app = new FluidAppVariant(options);

// 追加オプション
// - colorScheme: string   カラースキーム名
// - motionPattern: string モーションパターン名
// - config: object        設定のオーバーライド

// 追加メソッド
app.setColorScheme(name)    // カラースキーム変更
app.setMotionPattern(name)  // モーションパターン変更
```

## ファイル構成

```
fluid-demo/
├── README.md
├── index.html              # 単一ファイル版デモ
├── index-modules.html      # ESモジュール版デモ
├── variations-gallery.html # バリエーションギャラリー
├── fluid.js                # 単一ファイル実装
└── src/
    ├── index.js            # メインエクスポート
    ├── config.js           # 設定
    ├── FluidApp.js         # 基本アプリケーション
    ├── FluidAppVariant.js  # バリエーション対応版
    ├── main.js             # 自動初期化
    ├── core/
    │   ├── Common.js       # レンダラー管理
    │   ├── MouseTracker.js # マウス追跡
    │   └── Output.js       # 出力・ポストプロセス
    ├── simulation/
    │   ├── SimulationPass.js     # 基底クラス
    │   ├── AdvectionPass.js      # 移流（BFECC）
    │   ├── ExternalForcePass.js  # 外部力
    │   ├── CircularMotionPass.js # 円運動（レガシー）
    │   ├── MotionPass.js         # 汎用モーション
    │   ├── DivergencePass.js     # 発散
    │   ├── PoissonPass.js        # 圧力ソルバー
    │   ├── PressurePass.js       # 圧力勾配
    │   └── FluidSimulation.js    # シミュレーション統括
    ├── shaders/
    │   └── index.js        # GLSLシェーダー
    ├── variations/
    │   ├── colorSchemes.js # カラースキーム定義
    │   └── motionPatterns.js # モーションパターン定義
    └── utils/
        └── pingpong.js     # ユーティリティ
```

## 技術詳細

### 流体シミュレーション

Navier-Stokes方程式を以下のステップで解いています：

1. **移流（Advection）** - BFECC（Back and Forth Error Compensation and Correction）アルゴリズムによる高精度な移流計算
2. **外部力（External Force）** - マウス/タッチ入力と自動モーションによる力の適用
3. **発散（Divergence）** - 速度場の発散を計算
4. **圧力（Pressure）** - Jacobi反復法によるポアソン方程式の求解
5. **圧力勾配減算** - 速度場を非圧縮性に補正

### ポストプロセシング

- **Blur** - 放射状ブラーによるソフトな表現
- **Film Grain** - ノイズによる質感の追加

## ライセンス

MIT License

## 依存関係

- [Three.js](https://threejs.org/) r160
