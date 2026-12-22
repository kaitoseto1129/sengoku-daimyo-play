// ======================================================================
// castles/tottori.js … 鳥取城を囲む太閤ヶ平砦（陣城）のデータだけ（docs/fort-spec.md 35・36）。
// 天正九年、羽柴秀吉が鳥取城を兵糧攻めする間に布陣した本陣の付城。
// ======================================================================
// 東は +x、北は -z。南に大手、東に搦手。鳥取市の遺構説明と配置資料に合わせる。
import { ttx } from '../tottori/wide.js';   // 12/09 クラウドさ K834：太閤ヶ平と本陣前の付城だけ東へ
// 西尾孝昌（2010）『鳥取城調査研究年報』3、第2図の実測値（依頼文による）。
// bankH は堀底から、bankInnerH は内陣から。bankW は下幅（従来の推定）、bankTopW は上幅。
export const TAIKOGAHIRA = { w: 58, d: 58, bankH: 4, bankInnerH: 2, bankW: 8, bankTopW: 4,
  gateW: 8.5, eastGateW: 6.2, southBridgeW: 6, eastBridgeW: 3.5, oteRoadW: 13.5, moatW: 6, moatD: 2.4 };
const X = TAIKOGAHIRA.w / 2, Z = TAIKOGAHIRA.d / 2, B = TAIKOGAHIRA.bankW / 2;
const MX = X + TAIKOGAHIRA.bankW + 3, MZ = Z + TAIKOGAHIRA.bankW + 3;
export const TOTTORI_TAIKOGANARA_PLAN = {
  name: '太閤ヶ平',
  kuruwa: [
    { id: 'honjin', name: '内陣', poly: [[-X, -Z], [X, -Z], [X, Z], [-X, Z]], level: 0.6, wall: 'saku', dorui: TAIKOGAHIRA.bankInnerH, gapAt: [[0, Z], [X, 0]] },
    // 三段の各高さと接続位置は推定。内法と段数だけが実測。
    { id: 'kubochi', name: '南東の窪地（三段）', poly: [[X - 16, Z], [X, Z], [X, Z + 31], [X - 16, Z + 31]], steps: 3, stepH: 0.8 },
  ],
  koguchi: [
    { id: 'ote', name: '大手口', kind: 'hirairi', at: [0, Z], w: TAIKOGAHIRA.gateW, bridgeW: 6, bankH: 2,
      sideFire: [[-9, Z + B + 2, Math.PI / 2, 6], [9, Z + B + 2, -Math.PI / 2, 6]] },
    { id: 'karamete', name: '搦手口', kind: 'hirairi', at: [X, 0], w: TAIKOGAHIRA.eastGateW, bridgeW: 3.5, bankH: 1.8 },
  ],
  paths: [
    { pts: [[0, 0], [0, Z], [0, MZ + 6]], w: 6 },
    { pts: [[0, MZ + 6], [-24, MZ + 24]], w: TAIKOGAHIRA.oteRoadW },
    { pts: [[0, 0], [X, 0], [MX + 12, 0]], w: 3.5 },
  ],
  hori: [
    [[-3, MZ], [-MX, MZ], [-MX, -MZ], [MX, -MZ], [MX, -1.75]],
    [[3, MZ], [X - 16 - 11, MZ], [X - 16 - 11, MZ + 31], [MX, MZ + 31], [MX, 1.75]],
  ].map(pts => ({ kind: 'karabori', pts, w: TAIKOGAHIRA.moatW, deep: TAIKOGAHIRA.moatD })),
  // 北西は鳥取城側（西）へ張り出す最大の台。14m は寸法不明のため推定。
  // 南西の4.5mも堀底からの高さ。木の櫓と登り道は従来どおり推定。
  yagura: [
    { id: 'monomi_nw', name: '天守台（推定）', at: [-X - B - 3, -Z], w: 14, d: 14, bankH: 4, estimated: true },
    { id: 'monomi_sw', name: '南西の櫓台', at: [-X - B, Z], w: 11, d: 11, bankH: 4.5 },
  ],
};

// 久松山の戦国期の細かな曲輪寸法・建物は未確定。
// 後世の山下ノ丸・巻石垣・天守を写さず、因幡の土の山城として推定。
// 横の距離は局地用。高さは山城の比高資料の約133mの復元を維持する。
export const TOTTORI_SEATS = [
  { id: 'sanjo', name: '山上の曲輪', x: 10, z: -164, w: 22, d: 26, y: 140, team: 1 },
  { id: 'obi', name: '山腹の曲輪', x: 8, z: -126, w: 27, d: 9, y: 122, team: 1 },
  { id: 'kido', name: '木戸内の曲輪', x: 0, z: -100, w: 22, d: 14, y: 104, team: 1 },
  { id: 'east', name: '東の控え', x: 40, z: -102, w: 10, d: 12, y: 113, team: 1 },
  // 久松山から北西へ雁金山、その先は谷を隔てて丸山。距離・曲輪寸法は局地用の復元。
  // 鳥取市「史跡の現況」https://www.city.tottori.lg.jp/www/contents/1190889131835/simple/common/other/46fb8b19005.pdf
  { id: 'maruyama', name: '丸山城', x: -56, z: -224, w: 18, d: 16, y: 94, team: 1 },
  // 十月の包囲時は羽柴方の宮部継潤・垣屋駿河守が在陣（県史だより第103回）。
  { id: 'karigane', name: '雁金山城', x: -14, z: -204, w: 15, d: 12, y: 120, team: 0 },
  { id: 'hidenaga', name: '本陣前の付城', x: ttx(112), z: -82, w: 20, d: 17, y: 88, team: 0 },
  { id: 'kuridani', name: '栗谷側の付城', x: -14, z: -12, w: 12, d: 10, y: 1.8, team: 0 },
  // 11/5：円護寺は久松山の北（やや東）。この平場は城の西の尾根なので、名を場所どおりに（id は保つ）。
  { id: 'engoji', name: '西の尾根の付城', x: -36, z: -182, w: 14, d: 11, y: 85, team: 0 },
  { id: 'hamasaka', name: '浜坂側の付城', x: -132, z: -210, w: 14, d: 10, y: 72, team: 0 },
];
// 全棟の戸口は南。位置・規模・用途・葺き方は天正九年の因幡として推定。
// 主殿は入母屋、小祠は切妻。他の長屋・番所・空蔵は低い板葺きと板戸の作り。
export const TOTTORI_HOUSES = [
  { seat: 'sanjo', name: '山上の主殿', x: 10, z: -176, w: 9, d: 6, kind: 'goten', residence: true },
  { seat: 'sanjo', name: '山上の長屋', x: -4, z: -171, w: 8, d: 4, kind: 'nagaya' },
  { seat: 'sanjo', name: '山上の空蔵', x: 24, z: -177, w: 5, d: 4, kind: 'kura' },
  { seat: 'sanjo', name: '山上の小祠', x: -4, z: -181, w: 3, d: 3, kind: 'shrine' },
  { seat: 'obi', name: '山道の番所', x: -12, z: -126, w: 5, d: 4, kind: 'bansho' },
  { seat: 'kido', name: '木戸の詰所', x: -10, z: -93, w: 6, d: 4, kind: 'bansho' },
  { seat: 'east', name: '東の長屋', x: 45, z: -102, w: 7, d: 4, kind: 'nagaya' },
  ...['maruyama', 'karigane', 'hidenaga', 'kuridani', 'engoji', 'hamasaka'].map(id => {
    const k = TOTTORI_SEATS.find(s => s.id === id);
    return { seat: id, name: `${k.name}の番所`, x: k.x - k.w + 6, z: k.z - 4, w: 5, d: 4, kind: 'bansho' };
  }),
  { seat: 'taiko', name: '本陣の控えの間', x: ttx(152) + 15, z: -153, w: 7, d: 4, kind: 'tamari' },
];
// 道を避けた北の堀切と東斜面の竪堀。種類・位置・深さは推定。
export const TOTTORI_DITCHES = [
  { pts: [[-13, -197], [5, -197]], w: 5, deep: 2.4 },
  { pts: [[48, -178], [54, -155], [62, -135]], w: 3, deep: 1.8 },
  { pts: [[-79, -242], [-79, -223]], w: 4, deep: 1.8 },
  { pts: [[3, -218], [3, -202]], w: 4, deep: 1.8 },
];
