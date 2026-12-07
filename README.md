# Dance zone VIVACE — ホームページ別案（スタイルC「Mature（大人っぽいバージョン）」）

使い捨ての試作サイトです（Studio AKASHI）。既存の実用版・コンセプト版、および本番ドメイン `dancezonevivace.com` とは完全に独立しています。

- 公開URL（GitHub Pages）: https://plainfield-dev.github.io/dance-zone-vivace-mature/
- 世界観: モールテックス（グレー）× シルバー × 白 × 植物とお花 × モダン。主題は「ダンスの楽しさ」を大人っぽく上質に（白・黒・グレー・シルバーのモノクロ基調、霞んだモールテックス、明朝見出し、ゆったりした動き。花は実写写真のみ）
- 設計の水準: [studio-akashi-samples/food](https://github.com/plainfield-dev/studio-akashi-samples/tree/main/food) と同じ CSS 4層（tokens / base / components / pages）

## 構成

```text
index.html    ホーム（コンセプト・選ばれる理由・ギャラリー・先生紹介）
lesson.html   レッスンと料金・スケジュール・体験の流れ・FAQ
events.html   イベント情報
access.html   アクセス・道順・ご予約
css/          tokens.css → base.css → components.css → pages.css
js/main.js    ドロワー・スクロール演出・花びら・パララックス・カウントアップ
assets/svg/   自作SVG（ロゴ・葉と花・スプライト・道順略図）
assets/images 実用版のスタジオ実写（トリミング/縮小のみ。色・明るさは未加工）
```

## 事実情報の出典

文面・料金・スケジュール・イベント・アクセスは [dance-zone-vivace-prototype](https://github.com/plainfield-dev/dance-zone-vivace-prototype)（実用版）の記載をそのまま引き継いでおり、新しい事実は追加していません。グループクラスのルーティーン表は掲載していません。

`noindex` を設定しています。

## 第2弾の更新
- 回る円形文字バッジ（DANCE・JOY・VIVACE）をヒーローに追加（中央は実写の花写真）
- LINEへのボタンは LINE 公式の緑 `#06C755` ＋白文字に統一
- オープニング演出を実用版と同じ流れ（暗幕→ロゴ→TEMPO 120 BPM→上へ開く／タップでスキップ）に変更
- Vマークはすべて実ロゴ原画（`assets/images/vivace_logo_original.png`）由来の画像に差し替え。`vivace-mark-*.png` / `vivace-logo-*.png` は原画のトリミング・縮小・白黒反転のみ
