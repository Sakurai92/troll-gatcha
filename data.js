// エージェント一覧（役割つき）。画像は使わず、頭文字アイコンで表示します。
const ROLES = {
  duelist:    { label: "デュエリスト", color: "#ff7a59" },
  initiator:  { label: "イニシエーター", color: "#3ddc97" },
  controller: { label: "コントローラー", color: "#a78bfa" },
  sentinel:   { label: "センチネル", color: "#4cc9f0" },
};

const AGENTS = [
  ["ジェット","duelist"],["レイズ","duelist"],["フェニックス","duelist"],["レイナ","duelist"],
  ["ヨル","duelist"],["ネオン","duelist"],["アイソ","duelist"],["ウェイレイ","duelist"],
  ["ソーヴァ","initiator"],["ブリーチ","initiator"],["スカイ","initiator"],["KAY/O","initiator"],
  ["フェイド","initiator"],["ゲッコー","initiator"],["テホ","initiator"],
  ["ブリムストーン","controller"],["ヴァイパー","controller"],["オーメン","controller"],
  ["アストラ","controller"],["ハーバー","controller"],["クローヴ","controller"],
  ["セージ","sentinel"],["サイファー","sentinel"],["キルジョイ","sentinel"],
  ["チェンバー","sentinel"],["デッドロック","sentinel"],["ヴァイス","sentinel"],["ヴィトー","sentinel"],
].map(([name, role]) => ({ name, role }));

// 縛りプレイ（オリジナル）。rarity: normal / rare / epic
const TROLLS = [
  { text: "ピストル縛り（全ラウンド）", rarity: "normal" },
  { text: "スキル使用禁止", rarity: "normal" },
  { text: "しゃがみ撃ち禁止", rarity: "normal" },
  { text: "ジャンプしながら撃つ", rarity: "normal" },
  { text: "ショットガン縛り", rarity: "normal" },
  { text: "SMG縛り", rarity: "normal" },
  { text: "ミニマップを見ない（報告は声のみ）", rarity: "normal" },
  { text: "常に歩き移動", rarity: "normal" },
  { text: "買い物は味方にお任せ", rarity: "normal" },
  { text: "敵を見つけたら必ず名前で報告", rarity: "normal" },
  { text: "マーシャル縛り", rarity: "rare" },
  { text: "ナイフで1キル取るまで銃禁止", rarity: "rare" },
  { text: "ウルトは溜まった瞬間に使う", rarity: "rare" },
  { text: "毎ラウンド違う武器を買う", rarity: "rare" },
  { text: "スパイク設置・解除は必ず自分が担当", rarity: "rare" },
  { text: "感度を2倍にしてプレイ", rarity: "rare" },
  { text: "オペレーター以外購入禁止", rarity: "epic" },
  { text: "常に先頭でエントリー", rarity: "epic" },
  { text: "アーマー購入禁止", rarity: "epic" },
  { text: "左手でマウス操作", rarity: "epic" },
];

const RARITY = {
  normal: { label: "ノーマル", weight: 60 },
  rare:   { label: "レア",     weight: 30 },
  epic:   { label: "激レア",   weight: 10 },
};
