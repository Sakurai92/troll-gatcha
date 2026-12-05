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

// カテゴリ（cat）と強度（rarity: N/R/SR/SSR）。URは抽選時に2種類を組み合わせて作ります。
// control: true のカテゴリは全員同意のカスタムマッチ前提。
const CATEGORIES = [
  { id: 0, name: "行動縛り" },
  { id: 1, name: "操作縛り", control: true },
  { id: 2, name: "特殊ルール" },
  { id: 3, name: "ボイス・喋り方" },
  { id: 4, name: "キャラなりきり" },
  { id: 5, name: "歌・テンション" },
];

const TROLLS = [
  // 行動縛り
  { text: "味方がデスするたびに黙祷する", rarity: "R", cat: 0 },
  { text: "味方に会うたびにしゃがんでお辞儀する", rarity: "R", cat: 0 },
  { text: "何をするにも味方の許可を取る", rarity: "SR", cat: 0 },
  { text: "スパイクを自分の子供のように扱う", rarity: "SR", cat: 0 },
  { text: "味方がキルするたびに全力で褒める", rarity: "SR", cat: 0 },
  { text: "デスするたびに遺言を残す", rarity: "SR", cat: 0 },
  // 操作縛り
  { text: "歩き移動禁止", rarity: "N", cat: 1 },
  { text: "クロスヘアを巨大化する", rarity: "R", cat: 1 },
  { text: "クロスヘアなしでプレイする", rarity: "SR", cat: 1 },
  { text: "味方にマウス感度を決めてもらう", rarity: "SSR", cat: 1 },
  // 特殊ルール
  { text: "カタカナ禁止", rarity: "SR", cat: 2 },
  { text: "「はい」「いいえ」でしか返事できない", rarity: "SR", cat: 2 },
  { text: "自分がデスした理由を毎回言い訳する", rarity: "N", cat: 2 },
  { text: "毎ラウンド違うキャラになりきる", rarity: "SSR", cat: 2 },
  { text: "全ての報告を食べ物に例える", rarity: "SR", cat: 2 },
  // ボイス・喋り方
  { text: "特大カワボで喋る", rarity: "SSR", cat: 3 },
  { text: "全力イケボで喋る", rarity: "SR", cat: 3 },
  { text: "語尾に「にゃん」をつける", rarity: "R", cat: 3 },
  { text: "ASMR風に囁きながら喋る", rarity: "SR", cat: 3 },
  { text: "全ての発言を早口で喋る", rarity: "N", cat: 3 },
  { text: "ドラえもんの声真似をする", rarity: "SR", cat: 3 },
  { text: "スティッチの声真似をする", rarity: "SR", cat: 3 },
  { text: "ハローキティの声真似をする", rarity: "SR", cat: 3 },
  { text: "大蛇丸の声真似をする", rarity: "SR", cat: 3 },
  { text: "クレヨンしんちゃんの声真似をする", rarity: "SR", cat: 3 },
  { text: "マイメロディの声真似をする", rarity: "SR", cat: 3 },
  // キャラなりきり
  { text: "メンヘラ彼女になりきる", rarity: "SSR", cat: 4 },
  { text: "厨二病になりきる", rarity: "SR", cat: 4 },
  { text: "お嬢様になりきる", rarity: "R", cat: 4 },
  { text: "ギャルになりきる", rarity: "R", cat: 4 },
  // 歌・テンション
  { text: "1試合ずっと歌ってる", rarity: "SSR", cat: 5 },
  { text: "1試合ずっとハイテンション", rarity: "N", cat: 5 },
  { text: "1試合ずっとローテンション", rarity: "N", cat: 5 },
  { text: "1試合ずっとアイドルのライブ中だと思い込む", rarity: "SSR", cat: 5 },
];

const RARITY = {
  N:   { label: "N",   weight: 40, desc: "比較的簡単な縛り" },
  R:   { label: "R",   weight: 30, desc: "少し恥ずかしい縛り" },
  SR:  { label: "SR",  weight: 20, desc: "キャラ崩壊レベル" },
  SSR: { label: "SSR", weight: 9,  desc: "精神力が試される縛り" },
  UR:  { label: "UR",  weight: 1,  desc: "トロール2種類同時適用" },
};
