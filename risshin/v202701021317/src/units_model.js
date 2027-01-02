// 兵の形の部品：模様の絵・素材・頭・兜・面頬・胴・手足・武器・馬・僧兵の形
// 形を作る関数どうしが「汚れの具合（DIRT）」を分け合って書き換えるので、ここは一つのファイルのまま
// （units.js から分けた。中身は元のまま。外の係は今までどおり units.js から import してよい）
import { sayaGeo } from './k1858_kodogu.js';   // K1858 槍の鞘
import { f96On } from './f96_hata.js';
import { f94yOn, F94Y_STAT } from './f94_yari.js';   // 12/27 F94（?f94yari=1・既定は切）
import { f11Free } from './f11_free.js';   // 12/19 F11（?f11free・既定は切）
import { geoDedup } from './f10_geodup.js';
import { drawMon } from './textures.js';
import { nanbanGeometry } from './nanban.js';
import * as THREE from 'three';
import { S, MEM_TIGHT } from './settings.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lodSwap, lodSwapLazy } from './units_flags.js';
import { FACTION } from './units_data.js';
import { saddleBow, stirrupParts, harnessParts } from './horse_tack.js';
let WEAPONS = null, weaponsLoading = null;
export function loadWeapons() {
  if (!weaponsLoading) weaponsLoading = import('./asset_reader.js').then(({ readAsset }) => readAsset('weapons', 'weapons')).then((m) => { WEAPONS = m.default; return true; }).catch(() => { weaponsLoading = null; return false; });
  return weaponsLoading;
}
import { YUMI, loadYumi } from './yumi.js';
// 12/26 F41（?f41pg=1・既定は切）：読み込みから開戦までに兵と馬の形で基本形（球・円柱・輪・箱・錐・カプセル）を 7608 回作り、同じ引数の物が 95%（中身の違う物は 363）。
//   作るたびに three が点・法線・uv・番号を普通の配列に積んでから型付き配列へ写すので、その積み上げが作り捨ての上位（d07 の支度の湧き 309MB・馬 195MB の中の球・円柱・輪の作り）だった。
//   同じ引数の二度目からは、初めに作った時の型付き配列の写しで同じ形を組む（BufferGeometry の作りは一度＝番号と uuid の進みは前と同じ・型と parameters も同じ・中身は一桁も違わない）
const F41PG = typeof location !== 'undefined' && /[?&]f41pg=1(&|$)/.test(location.search);
const PG_SNAP = new Map();
function pgMake(C, a) {
  let key = C.name;
  for (let i = 0; i < a.length; i++) { const x = a[i]; if (typeof x !== 'number' && typeof x !== 'boolean' && x !== undefined) return new C(...a); key += '|' + x; }
  const sn = PG_SNAP.get(key);
  if (!sn) {
    const g = new C(...a), at = {};
    for (const k in g.attributes) { const b = g.attributes[k]; at[k] = [b.array.slice(), b.itemSize, b.normalized]; }
    PG_SNAP.set(key, { at, ix: g.index ? g.index.array.slice() : null, groups: g.groups.map((q) => ({ ...q })), dr: { ...g.drawRange }, par: { ...g.parameters }, type: g.type });
    return g;
  }
  const g = Reflect.construct(THREE.BufferGeometry, [], C);   // 作りは BufferGeometry の一度だけ（型は C）
  g.type = sn.type; g.parameters = { ...sn.par };
  if (sn.ix) g.setIndex(new THREE.BufferAttribute(sn.ix.slice(), 1));
  for (const k in sn.at) { const [arr, n, nm] = sn.at[k]; g.setAttribute(k, new THREE.BufferAttribute(arr.slice(), n, nm)); }
  for (const q of sn.groups) g.addGroup(q.start, q.count, q.materialIndex);
  g.drawRange.start = sn.dr.start; g.drawRange.count = sn.dr.count;
  return g;
}
const pgClass = (C) => (F41PG ? function (...a) { return pgMake(C, a); } : C);
const SphereG41 = pgClass(THREE.SphereGeometry), CylinderG41 = pgClass(THREE.CylinderGeometry), TorusG41 = pgClass(THREE.TorusGeometry);
const CapsuleG41 = pgClass(THREE.CapsuleGeometry), BoxG41 = pgClass(THREE.BoxGeometry), ConeG41 = pgClass(THREE.ConeGeometry);
export function f41PgSnapN() { return PG_SNAP.size; }
// 母衣の仕立てと、骨で曲げる範囲をそろえる（肩から後ろへ尾を引く籠）。
export const HORO_HEIGHT = 1.08, HORO_TOP = 1.62, HORO_BACK = -0.28;
export const HORO_BIG = typeof location === 'undefined' || !/[?&]horo1206=0(&|$)/.test(location.search);   // 12/06 kaito 母衣衆の大きな丸い母衣
// 胴丸は八間を基本とする復元。形の分割と、歩行時に揺らす板の数をそろえる。
// https://rekihaku.pref.hyogo.lg.jp/digital_museum/bugu-kacchuu/kc_doumaru/
// 足軽の簡素な貸し具足（look.lacquer）は短い四間（腿の前後に一枚ずつ。kaito 10/30）
export const kusazuriCount = (look) => look.kusazuriCount === 6 || look.kusazuriCount === 12 ? look.kusazuriCount : look.domaru ? 8 : (look.tier || 0) === 0 ? (look.lacquer != null ? 4 : 5) : 7;

// ---------------- モデル ----------------
// 模様の絵は 2048×1024 の一枚にまとめる（兵も馬も同じ材質で描き、描く回数を増やさない）。
// 赤＝二つめの色の混ぜ具合（威糸・鎖・髭・家紋）、緑＝明るさ（凹凸の陰・擦れ）、青＝汚れ（泥・汗）
const AW = 2048, AH = 1024, LUM0 = 200;
const REG = {
  sugake: [0, 0, 512, 512], kebiki: [512, 0, 512, 512],
  okegawa: [0, 512, 256, 256], kote: [256, 512, 256, 256], haidate: [512, 512, 256, 256], shino: [768, 512, 256, 256],
  cloth: [1024, 512, 256, 256], lacq: [1280, 512, 256, 256], hair: [1536, 512, 256, 256], skin: [1792, 512, 256, 256],
  straw: [0, 896, 256, 128], wood: [256, 896, 256, 128], iron: [512, 896, 256, 128], suji: [768, 896, 256, 128],
  // 無地欄の左三枠を家紋へ譲る。無地の色・絵の大きさ・材質は変えない。
  plain: [1216, 768, 64, 256], fur: [1280, 768, 256, 256], horo: [1536, 768, 256, 256], cord: [1792, 768, 256, 256],
  // 下段は桶側の四枚の板・色々威・四将の家紋・陣笠へ分ける。
  okeV: [0, 832, 448, 64], kasa: [768, 832, 256, 64],
  // 足軽の御貸具足の胴（ashiDo）の一周：横が胴の一周（左右の端が背の真ん中）、縦が裾（下）から胸の上（上）
  //   右の空き（1120〜1216）は五つめからの家紋の升（monReg）。humans_dress.js の無地の色（PLAIN_UV）は無地の升の真ん中を読む
  okeY: [1024, 832, 96, 192],
  sugakeIro: [448, 832, 32, 64], kebikiIro: [480, 832, 32, 64],
};
// 色々威は紺・朱・白・萌黄の順。絵の透過成分を段の色番号として読む。
// 本の色々威（酒井忠次・加藤清正の具足）は、褪せた色が二段ずつの帯で替わる。一段ごとに替えると旗の縞に見えるので二段で一色、色も沈める（10/27）
const IRO_LACE = [0x9a432f, 0xcdc4ab, 0x6b4a2e, 0x2a2420];   // 朱・白・茶・黒（10/28 夜：紺は使わない）（本の色々威は暖かい朱と白が主。萌黄を朱と並べると旗の三色に見えるので外す）
export const iroLaceColor = (row) => IRO_LACE[((Math.floor(row / 2) % 4) + 4) % 4];
const iroLaceShader = `
      vec3 laceC = vCol2;
      if (txA.a < 0.95) {
        float band = floor(txA.a * 4.0);
        laceC = ${IRO_LACE.map((hex, i) => {
          const c = new THREE.Color(hex);
          return (i < 3 ? `band < ${i + 0.5} ? ` : '') + `vec3(${c.r.toFixed(6)}, ${c.g.toFixed(6)}, ${c.b.toFixed(6)})`;
        }).join(' : ')};
      }
`;
// 顔の模様は八枚（年と髭）：0 若い・剃った 1 若い・無精髭 2 中年・無精髭 3 中年・口髭 4 中年・口髭と顎髭 5 中年・髭面 6 年寄り・口髭と顎髭 7 年寄り・髭面
const faceReg = (t) => [1024 + (t % 4) * 256, Math.floor(t / 4) * 256, 256, 256];
// K290 11/13：大袖（大鎧の時代の幅広い七段の袖）は 1560〜1582 年の当世具足では着ない（docs/armor_kiso_1114.md 3・5・53）。
//   sodeStyle: 'osode' の指定が残っていても、小型の当世袖（毛引威の段）で作る。復元の大袖を戻す時だけ true に。
const OSODE_ALLOWED = false;
// 胴や陣笠・陣羽織に描く家紋
// 上段に堀・佐久間を残し、無地欄の端に金森・九鬼・滝川を置く。
// 下段は柴田・丹羽・佐々・池田と、一益の陣羽織の紋。桶側・色々威・陣笠と重ねず、絵や描画回数は増やさない。
// 具足表と旗で使う所属の紋を補う。当日の着用を断定しない。
const MONS = ['tokugawa', 'takeda', 'oda', 'imagawa', 'saito', 'okudaira', 'katabami', 'okubo', 'akechi', 'honda', 'mizuno', 'ii', 'sanada', 'maeda', 'hori', 'sakuma', 'kanamori', 'kuki', 'takigawa', 'kari', 'sujikai', 'shuro', 'ageha', 'takigawa_haori', 'kobayakawa', 'janome'];
// 11/21 K365（司令塔：陣笠に家の紋が無い家を足す。一枚は広げない）：升を 64px から 32px に小さくし、上段（768〜832・x 0〜1216）に 38×2＝76 升。
//   足りない分は前の升（512〜768×832〜896 に 8×2・1136〜1200×832〜1024 に 2×6）へ。一枚の大きさ（2048×1024）は同じ。
//   陣笠の紋は寄っても 20px ほどで、32px の升で見え方は変わらない。前は26家だけで、豊臣・毛利・島津・長宗我部・井伊の橘などの陣笠は無地だった
MONS.push('toyotomi', 'mori', 'shimazu', 'asano', 'todo', 'ishida', 'uesugi', 'nobukatsu', 'hachisuka', 'asakura', 'chosokabe', 'azai', 'saika', 'miyoshi', 'rokkaku',
  'yatagarasu', 'genjiguruma', 'hojo', 'tsuru', 'kitabatake', 'umebachi', 'inaba', 'ukita', 'kuroda', 'otani', 'kuyo', 'kashiwa', 'satake', 'date', 'kuginuki',
  'konishi', 'takewa_sasa', 'sagarifuji', 'kyogoku', 'sengoku', 'tachibana', 'furuta', 'otomo', 'nadeshiko', 'horio', 'wakisaka', 'kurusu', 'narita', 'kutsuki',
  'torii', 'maeno', 'sasarindo', 'hisamasa_kai', 'manji', 'gyoyo', 'tanaka', 'fukushima', 'wanuki');
const MON_CELLS = [];
for (let r = 0; r < 2; r++) for (let c = 0; c < 38; c++) MON_CELLS.push([c * 32, 768 + r * 32]);
for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++) MON_CELLS.push([512 + c * 32, 832 + r * 32]);
for (let r = 0; r < 6; r++) for (let c = 0; c < 2; c++) MON_CELLS.push([1136 + c * 32, 832 + r * 32]);
// 陣笠の家紋を朱で描く家（ほかは金）
const KASA_SHU = new Set(['imagawa', 'saito', 'okudaira', 'katabami', 'akechi', 'mizuno', 'maeda']);
// 下段の紋は四つ（512〜768）まで。五つめからは okeY と無地の間の空き（x 1136・縦に三つ）へ。
//   K063 11/13：五つめ以降（一益の陣羽織・小早川・蛇の目）が陣笠の升（768〜1024）に重なり、紋の形が全ての陣笠に茶の擦れの筋として出ていた（近くで笠に刷毛で描いた模様＝イラスト感）
export const monReg = (k) => { const i = MONS.indexOf(k === 'akazonae' ? 'takeda' : k); return i < 0 || i >= MON_CELLS.length ? null : [MON_CELLS[i][0], MON_CELLS[i][1], 32, 32]; };
const PLAIN_UV = [(REG.plain[0] + REG.plain[2] / 2) / AW, 1 - (REG.plain[1] + REG.plain[3] / 2) / AH];

// 顔の模様の座標：θ（正面が 0、左右へ ±π）と φ（上下 ±π/2）。正面ほど細かく割る
const faceS = (th) => 0.5 + 0.5 * Math.sign(th) * Math.pow(Math.abs(th) / Math.PI, 0.6);
const faceTh = (s) => Math.sign(s - 0.5) * Math.PI * Math.pow(Math.abs(2 * s - 1), 1 / 0.6);

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function makeAtlas() {
  // 描いた後で読み出す絵は CPU の絵に（GPU の絵からの読み出しは、混んだ機械ではとても遅い）
  const cv = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = AW; c.height = AH; return c.getContext('2d', { willReadFrequently: true }); });
  const [R, G, B] = cv;
  const gray = (v, a = 1) => `rgba(${v | 0},${v | 0},${v | 0},${a})`;
  R.fillStyle = '#000'; R.fillRect(0, 0, AW, AH);
  G.fillStyle = gray(LUM0); G.fillRect(0, 0, AW, AH);
  B.fillStyle = '#000'; B.fillRect(0, 0, AW, AH);
  const rnd = rng(1575);
  const clip = (ctxs, r, fn) => { for (const c of ctxs) { c.save(); c.beginPath(); c.rect(r[0], r[1], r[2], r[3]); c.clip(); } fn(); for (const c of ctxs) c.restore(); };
  const ALL = [R, G, B];
  // 細かい斑（明るさ）と汚れ（下ほど濃い）
  const mottle = (r, n, amp, dirtAmt = 0.35, bottom = 0.5) => {
    const [x, y, w, h] = r;
    for (let i = 0; i < n; i++) { const px = x + rnd() * w, py = y + rnd() * h, s = 1 + rnd() * 3; G.fillStyle = rnd() < 0.5 ? gray(255, amp * rnd()) : gray(0, amp * rnd()); G.fillRect(px, py, s, s); }
    for (let i = 0; i < n / 20; i++) {
      const px = x + rnd() * w, py = y + h * (1 - Math.pow(rnd(), 1 + bottom * 2)), rr = 4 + rnd() * 18;
      const gr = B.createRadialGradient(px, py, 0, px, py, rr); gr.addColorStop(0, gray(255, dirtAmt * (0.4 + rnd() * 0.6))); gr.addColorStop(1, gray(255, 0));
      B.fillStyle = gr; B.fillRect(px - rr, py - rr, rr * 2, rr * 2);
    }
    const gr = B.createLinearGradient(0, y + h * 0.55, 0, y + h); gr.addColorStop(0, gray(255, 0)); gr.addColorStop(1, gray(255, dirtAmt * bottom));
    B.fillStyle = gr; B.fillRect(x, y, w, h);
  };
  const scratches = (r, n, a = 0.18) => { const [x, y, w, h] = r; for (let i = 0; i < n; i++) { const px = x + rnd() * w, py = y + rnd() * h, L = 2 + rnd() * 10, an = (rnd() - 0.5) * 0.9; G.strokeStyle = gray(255, a * (0.4 + rnd())); G.lineWidth = 0.7; G.beginPath(); G.moveTo(px, py); G.lineTo(px + Math.cos(an) * L, py + Math.sin(an) * L); G.stroke(); } };

  // 小札（素懸威）：一段 64px、札は 16px。縦の糸を二本ずつ間をあけて通す
  const lamellar = (r, dense) => clip(ALL, r, () => {
    const [x0, y0, w, h] = r, rh = 64, pw = 16;
    for (let row = 0; row < h / rh; row++) {
      const y = y0 + row * rh;
      const gr = G.createLinearGradient(0, y, 0, y + rh);
      gr.addColorStop(0, gray(236)); gr.addColorStop(0.2, gray(218)); gr.addColorStop(0.8, gray(186)); gr.addColorStop(0.94, gray(120)); gr.addColorStop(1, gray(70));
      G.fillStyle = gr; G.fillRect(x0, y, w, rh);
      // 札の頭（上の縁の刻み）と札の境
      for (let x = x0 + (row % 2) * 8; x < x0 + w; x += pw) {
        G.fillStyle = gray(90, 0.7); G.fillRect(x, y + 4, 1.2, rh - 10);
        G.fillStyle = gray(255, 0.35); G.fillRect(x + 1.2, y + 4, 1, rh - 12);
        G.fillStyle = gray(255, 0.5); G.beginPath(); G.arc(x + pw / 2, y + 3, pw / 2 - 1, Math.PI, 0); G.fill();
      }
      if (!dense) {
        // 素懸：二本の縦糸を 64px ごとに
        for (let x = x0 + 22; x < x0 + w; x += 64) for (const dx of [0, 7]) {
          // 糸の下へ落ちる影と、擦れて丸くなった山を同じ絵へ焼く。
          G.fillStyle = gray(62, 0.65); G.fillRect(x + dx - 1, y + 2, 7, rh - 2);
          R.fillStyle = gray(255); R.fillRect(x + dx, y - 2, 4, rh + 2);
          for (let yy = y; yy < y + rh; yy += 3) { G.fillStyle = gray(yy % 6 < 3 ? 235 : 170); G.fillRect(x + dx, yy, 4, 2); }
          G.fillStyle = gray(245, 0.4); G.fillRect(x + dx, y + 2, 1, rh - 5);
        }
      } else {
        // 毛引威：札の頭の下を、糸がすき間なく覆う
        for (let x = x0; x < x0 + w; x += 5) {
          R.fillStyle = gray(255); R.fillRect(x, y + 13, 4, rh - 13);
          G.fillStyle = gray(90); G.fillRect(x + 4, y + 13, 1, rh - 13);
          for (let yy = y + 13; yy < y + rh; yy += 4) { G.fillStyle = gray(yy % 8 < 4 ? 232 : 188); G.fillRect(x, yy, 4, 2); }
        }
        G.fillStyle = gray(60, 0.8); G.fillRect(x0, y + rh - 2, w, 2);
      }
    }
    // いちばん下の段に菱縫（赤い×の綴じ）
    if (dense) for (let x = x0 + 4; x < x0 + w; x += 16) { const y = y0 + h - 22; R.strokeStyle = gray(255); R.lineWidth = 3; R.beginPath(); R.moveTo(x, y); R.lineTo(x + 9, y + 9); R.moveTo(x + 9, y); R.lineTo(x, y + 9); R.stroke(); }
    scratches(r, 700, 0.22);
    mottle(r, 1800, 0.12, 0.45, 0.8);
  });
  lamellar(REG.sugake, false);
  lamellar(REG.kebiki, true);

  // 桶側胴（縦矧）：短冊の板を縦に並べて鋲で留める（足軽の御貸具足）。遠くの軽い形の胴に貼る（近くは板一枚ずつの形と okeV）
  clip(ALL, REG.okegawa, () => {
    const [x0, y0, w, h] = REG.okegawa, n = 24, pw = w / n;
    for (let k = 0; k < n; k++) {
      const x = x0 + k * pw;
      const gr = G.createLinearGradient(x, 0, x + pw, 0); gr.addColorStop(0, gray(105)); gr.addColorStop(0.25, gray(200)); gr.addColorStop(0.85, gray(240)); gr.addColorStop(1, gray(150));
      G.fillStyle = gr; G.fillRect(x, y0, pw, h);
      for (const fy of [0.14, 0.54, 0.92]) { const cy = y0 + h * (1 - fy); G.fillStyle = gray(70); G.beginPath(); G.arc(x + pw / 2, cy, 2.2, 0, 7); G.fill(); G.fillStyle = gray(250); G.beginPath(); G.arc(x + pw / 2 - 0.5, cy - 0.5, 1.1, 0, 7); G.fill(); }
    }
    scratches(REG.okegawa, 400, 0.24);
    // 重なりの縁の擦れ（下地が出る）
    for (let i = 0; i < 120; i++) { R.fillStyle = gray(255, 0.3 + rnd() * 0.5); R.fillRect(x0 + Math.floor(rnd() * n) * pw + pw - 2, y0 + rnd() * h, 1.5, 3 + rnd() * 10); }
    mottle(REG.okegawa, 1400, 0.1, 0.5, 0.8);
  });

  // 桶側の板（近くの形の一枚ずつ）：横が板の長さ（左が裾・右が胸）、縦に四本の板（一本 16px）。
  // 板の右の縁は隣の板に重なって明るく、左の縁は前の板の下に潜って暗い。鋲は腰・胸・裾の三つの帯に一つずつ
  clip(ALL, REG.okeV, () => {
    const [x0, y0, w, h] = REG.okeV, ph = h / 4;
    for (let k = 0; k < 4; k++) {
      const y = y0 + k * ph;
      const gr = G.createLinearGradient(0, y, 0, y + ph); gr.addColorStop(0, gray(110)); gr.addColorStop(0.18, gray(196)); gr.addColorStop(0.6, gray(222)); gr.addColorStop(0.9, gray(246)); gr.addColorStop(1, gray(150));
      G.fillStyle = gr; G.fillRect(x0, y, w, ph);
      // 板の打ち出しのゆがみ（長さの向きのゆるい明暗）
      for (let i = 0; i < 6; i++) { const cx = x0 + rnd() * w, rw = 30 + rnd() * 70; const g2 = G.createLinearGradient(cx - rw, 0, cx + rw, 0); const a = (rnd() - 0.5) * 0.16; g2.addColorStop(0, gray(a > 0 ? 255 : 0, 0)); g2.addColorStop(0.5, gray(a > 0 ? 255 : 0, Math.abs(a))); g2.addColorStop(1, gray(a > 0 ? 255 : 0, 0)); G.fillStyle = g2; G.fillRect(cx - rw, y, rw * 2, ph); }
      // 裾の端（折り返しの縁）
      G.fillStyle = gray(90); G.fillRect(x0, y, 3, ph); G.fillStyle = gray(240); G.fillRect(x0 + 3, y, 1.5, ph);
      for (const fx of [0.08, 0.46, 0.86]) {
        const cx = x0 + fx * w + (rnd() - 0.5) * 4, cy = y + ph * 0.55;
        G.fillStyle = gray(60); G.beginPath(); G.arc(cx, cy, 2.8, 0, 7); G.fill();
        G.fillStyle = gray(250); G.beginPath(); G.arc(cx - 0.5, cy - 0.6, 1.5, 0, 7); G.fill();
        R.fillStyle = gray(255, 0.35); R.beginPath(); R.arc(cx, cy, 3.2, 0, 7); R.fill();
      }
      // 擦れて下地が出た所：重なりの縁と裾
      for (let i = 0; i < 26; i++) { R.fillStyle = gray(255, 0.35 + rnd() * 0.5); R.fillRect(x0 + rnd() * w, y + ph - 2 - rnd() * 2, 3 + rnd() * 14, 1.2); }
      for (let i = 0; i < 8; i++) { R.fillStyle = gray(255, 0.4 + rnd() * 0.4); R.fillRect(x0 + rnd() * 10, y + rnd() * ph, 2 + rnd() * 5, 1.5 + rnd() * 3); }
    }
    scratches(REG.okeV, 260, 0.24);
    mottle(REG.okeV, 700, 0.08, 0.55, 0.9);
    // 下ほど泥（左が裾）
    const gd = B.createLinearGradient(x0, 0, x0 + w * 0.4, 0); gd.addColorStop(0, gray(255, 0.45)); gd.addColorStop(1, gray(255, 0)); B.fillStyle = gd; B.fillRect(x0, y0, w * 0.4, h);
  });
  // 足軽の御貸具足の胴（横矧の桶側胴・ashiDo）：手本 docs/ashigaru_ref_1101 の ref1 と、現存の御貸具足（docs/ashigaru_real_1102.md）。
  //   五段の横板の裾が下の板に重なって縁が光り、その下に影。裾の近くに鋲の列、板の縁と角は漆が擦れて下地（茶）が出る。縦に縅の革紐。
  //   一つの胴の形に貼るだけ（形・材質・描く回数は増やさない）。縦の座標は高さ（裾 0.868m → 胸の上 1.43m）
  clip(ALL, REG.okeY, () => {
    const [x0, y0, w, h] = REG.okeY, Y = (m) => y0 + h * (1 - (m - 0.868) / 0.562);
    G.fillStyle = gray(212); G.fillRect(x0, y0, w, h);
    for (let j = 0; j < 5; j++) {
      const yb = Y(0.868 + j * 0.0804), yt = Y(0.868 + (j + 1) * 0.0804);
      // 板の反り：上は前の板の下へ潜って暗く、中ほどが光り、裾の縁で一度明るく
      const gr = G.createLinearGradient(0, yt, 0, yb); gr.addColorStop(0, gray(120)); gr.addColorStop(0.16, gray(186)); gr.addColorStop(0.55, gray(226)); gr.addColorStop(0.86, gray(214)); gr.addColorStop(0.93, gray(250)); gr.addColorStop(1, gray(96));
      G.fillStyle = gr; G.fillRect(x0, yt, w, yb - yt);
      // 打ち出しのゆがみ（板の長さの向きのゆるい明暗）
      for (let i = 0; i < 4; i++) { const cx = x0 + rnd() * w, rw = 6 + rnd() * 15, a = (rnd() - 0.5) * 0.2; const g2 = G.createLinearGradient(cx - rw, 0, cx + rw, 0); g2.addColorStop(0, gray(a > 0 ? 255 : 0, 0)); g2.addColorStop(0.5, gray(a > 0 ? 255 : 0, Math.abs(a))); g2.addColorStop(1, gray(a > 0 ? 255 : 0, 0)); G.fillStyle = g2; G.fillRect(cx - rw, yt, rw * 2, yb - yt); }
      // 鋲の列（板の裾の少し上）
      const ry = yb - (yb - yt) * 0.3;
      for (let x = x0 + 3 + (j % 2) * 3.5; x < x0 + w; x += 7) {
        G.fillStyle = gray(70); G.beginPath(); G.arc(x, ry + 0.4, 1.4, 0, 7); G.fill();
        G.fillStyle = gray(252); G.beginPath(); G.arc(x - 0.3, ry - 0.4, 0.7, 0, 7); G.fill();
        if (rnd() < 0.45) { R.fillStyle = gray(255, 0.5); R.beginPath(); R.arc(x, ry, 1.7, 0, 7); R.fill(); }
      }
      // 板の裾の縁の擦れ（下地の茶が細く連なって出る）
      for (let i = 0; i < 20; i++) { R.fillStyle = gray(255, 0.35 + rnd() * 0.5); R.fillRect(x0 + rnd() * w, yb - 1.6 - rnd() * 1.4, 1 + rnd() * 5, 1 + rnd()); }
    }
    // 胸板・脇の板（上の一枚）：平らな板に縁の返し
    { const yb = Y(1.27), gr = G.createLinearGradient(0, y0, 0, yb); gr.addColorStop(0, gray(150)); gr.addColorStop(0.12, gray(236)); gr.addColorStop(0.5, gray(222)); gr.addColorStop(0.9, gray(204)); gr.addColorStop(1, gray(100));
      G.fillStyle = gr; G.fillRect(x0, y0, w, yb - y0);
      for (let i = 0; i < 14; i++) { R.fillStyle = gray(255, 0.4 + rnd() * 0.5); R.fillRect(x0 + rnd() * w, y0 + rnd() * 3, 1 + rnd() * 4, 1.2); } }
    // 縅の革紐：前の左右に二本ずつ、背に二本（ashiDo の近い形の紐と同じ所）
    for (const th of [-0.68, -0.4, 0.4, 0.68, Math.PI - 0.45, Math.PI + 0.45]) {
      const x = x0 + w * (((th - Math.PI) / (Math.PI * 2) + 2) % 1);
      R.fillStyle = gray(255, 0.85); R.fillRect(x - 1, Y(1.268), 2, Y(0.872) - Y(1.268));
      for (let y = Y(1.268); y < Y(0.872); y += 3) { G.fillStyle = gray(y % 6 < 3 ? 200 : 150); G.fillRect(x - 1, y, 2, 2); }
    }
    scratches(REG.okeY, 150, 0.26);
    // 漆の剥げ：角（脇の前後）と腹の当たり。小さく
    for (let i = 0; i < 18; i++) { const px = x0 + rnd() * w, py = y0 + rnd() * h, rr = 0.8 + rnd() * 2; const gr = R.createRadialGradient(px, py, 0, px, py, rr); gr.addColorStop(0, gray(255, 0.55)); gr.addColorStop(1, gray(255, 0)); R.fillStyle = gr; R.fillRect(px - rr, py - rr, rr * 2, rr * 2); }
    mottle(REG.okeY, 500, 0.08, 0.55, 0.9);
  });
  // 陣笠：黒漆の刷毛目（頂から縁へ）、重ねた張りの段、縁の折り返し。擦れた所から下塗り（二つめの色）が出る：縁・頂・ところどころの欠け
  clip(ALL, REG.kasa, () => {
    const [x0, y0, w, h] = REG.kasa;
    G.fillStyle = gray(210); G.fillRect(x0, y0, w, h);
    for (let i = 0; i < 700; i++) { const x = x0 + rnd() * w; G.fillStyle = rnd() < 0.5 ? gray(255, 0.05 + rnd() * 0.06) : gray(0, 0.05 + rnd() * 0.07); G.fillRect(x, y0, 0.8 + rnd() * 1.2, h); }
    // 張りの段（頂から 1/3・2/3 の所に細い段）
    for (const f of [0.34, 0.66]) { const y = y0 + h * f; G.fillStyle = gray(120); G.fillRect(x0, y, w, 1); G.fillStyle = gray(245); G.fillRect(x0, y + 1, w, 1); }
    // 縁の折り返し（下の 5px）と頂の座（上の 4px）
    { const gr = G.createLinearGradient(0, y0 + h - 6, 0, y0 + h); gr.addColorStop(0, gray(250)); gr.addColorStop(0.4, gray(225)); gr.addColorStop(1, gray(130)); G.fillStyle = gr; G.fillRect(x0, y0 + h - 6, w, 6); }
    G.fillStyle = gray(150); G.fillRect(x0, y0 + 4, w, 1);
    // 擦れ・剥げ：縁は細かく連なって、頂はうすく、面にはぽつぽつと小さく
    for (let i = 0; i < 160; i++) { R.fillStyle = gray(255, 0.35 + rnd() * 0.6); R.fillRect(x0 + rnd() * w, y0 + h - 1 - rnd() * 4, 2 + rnd() * 9, 1 + rnd() * 2); }
    for (let i = 0; i < 30; i++) { const px = x0 + rnd() * w, py = y0 + h - 4 - rnd() * 10, rr = 1.5 + rnd() * 3.5; const gr = R.createRadialGradient(px, py, 0, px, py, rr); gr.addColorStop(0, gray(255, 0.8)); gr.addColorStop(1, gray(255, 0)); R.fillStyle = gr; R.fillRect(px - rr, py - rr, rr * 2, rr * 2); }
    { const gr = R.createLinearGradient(0, y0, 0, y0 + 7); gr.addColorStop(0, gray(255, 0.5)); gr.addColorStop(1, gray(255, 0)); R.fillStyle = gr; R.fillRect(x0, y0, w, 7); }
    // 面の欠けは小さな点だけ（K063 11/13：面を横切る長い擦れの筋は、近くで笠に刷毛で描いた茶の線に見えた＝イラスト感。本の漆の剥げは縁と頂の当たりに寄る）
    for (let i = 0; i < 14; i++) { const px = x0 + rnd() * w, py = y0 + 6 + rnd() * (h - 14), rr = 0.5 + rnd() * 0.9; R.fillStyle = gray(255, 0.5 + rnd() * 0.4); R.beginPath(); R.arc(px, py, rr, 0, 7); R.fill(); }
    scratches(REG.kasa, 260, 0.22);
    mottle(REG.kasa, 600, 0.06, 0.35, 0.6);
  });
  // 籠手：布の袋に鎖を編み、ところどころに筏（小さな板）
  clip(ALL, REG.kote, () => {
    const [x0, y0, w, h] = REG.kote;
    for (let y = y0; y < y0 + h; y += 3) { G.fillStyle = gray(y % 6 < 3 ? 214 : 190); G.fillRect(x0, y, w, 1.5); }
    // 鎖の目：本物の籠手の鎖は目が細かい（一目 1cm に満たない）。小さな輪を詰めて編み、陰は控えめに（大きな丸の模様に見せない）
    for (let y = y0 + 3, j = 0; y < y0 + h; y += 5, j++) for (let x = x0 + 3 + (j % 2) * 2.5; x < x0 + w; x += 5) {
      R.strokeStyle = gray(255); R.lineWidth = 1.2; R.beginPath(); R.arc(x, y, 1.7, 0, 7); R.stroke();
      G.strokeStyle = gray(232); G.lineWidth = 0.7; G.beginPath(); G.arc(x, y, 1.7, Math.PI, Math.PI * 1.8); G.stroke();
      G.strokeStyle = gray(130); G.beginPath(); G.arc(x, y, 1.7, 0, Math.PI * 0.8); G.stroke();
    }
    for (let i = 0; i < 10; i++) { const x = x0 + 10 + (i % 5) * 50, y = y0 + 20 + Math.floor(i / 5) * 120; R.fillStyle = gray(255); R.fillRect(x, y, 22, 36); G.fillStyle = gray(225); G.fillRect(x, y, 22, 36); G.fillStyle = gray(90); G.fillRect(x, y + 34, 22, 2); }
    mottle(REG.kote, 1200, 0.1, 0.45, 0.5);
  });
  // 佩楯：布に小さな板（瓦）を並べ、鎖でつなぐ
  clip(ALL, REG.haidate, () => {
    const [x0, y0, w, h] = REG.haidate;
    for (let y = y0 + 3, j = 0; y < y0 + h; y += 24, j++) for (let x = x0 + 3 + (j % 2) * 12; x < x0 + w; x += 24) {
      R.fillStyle = gray(255); R.fillRect(x, y, 19, 19);
      const gr = G.createLinearGradient(x, y, x, y + 19); gr.addColorStop(0, gray(245)); gr.addColorStop(1, gray(165)); G.fillStyle = gr; G.fillRect(x, y, 19, 19);
      G.fillStyle = gray(70); G.fillRect(x, y + 18, 19, 1.5);
    }
    mottle(REG.haidate, 1200, 0.1, 0.55, 0.9);
  });
  // 篠臑当：紺の家地に縦の細板を五本。籠手の遠い形にも使う
  clip(ALL, REG.shino, () => {
    const [x0, y0, w, h] = REG.shino;
    const step = w / 5, plate = step * 0.42;
    for (let i = 0; i < 5; i++) {
      const x = x0 + (i + 0.5) * step - plate / 2;
      R.fillStyle = gray(255); R.fillRect(x, y0 + 5, plate, h - 10);
      const gr = G.createLinearGradient(x, 0, x + plate, 0); gr.addColorStop(0, gray(150)); gr.addColorStop(0.35, gray(245)); gr.addColorStop(1, gray(150));
      G.fillStyle = gr; G.fillRect(x, y0 + 5, plate, h - 10);
    }
    for (let y = y0 + 30; y < y0 + h; y += 90) { G.fillStyle = gray(100); G.fillRect(x0, y, w, 3); }
    scratches(REG.shino, 300, 0.25);
    mottle(REG.shino, 1000, 0.1, 0.8, 1.0);
  });
  // 布：織り目・しわ・汗じみ
  clip(ALL, REG.cloth, () => {
    const [x0, y0, w, h] = REG.cloth;
    for (let y = y0; y < y0 + h; y += 2) { G.fillStyle = gray(0, 0.05); G.fillRect(x0, y, w, 1); }
    for (let x = x0; x < x0 + w; x += 2) { G.fillStyle = gray(255, 0.04); G.fillRect(x, y0, 1, h); }
    for (let i = 0; i < 26; i++) { const x = x0 + rnd() * w, wd = 6 + rnd() * 14; const gr = G.createLinearGradient(x - wd, 0, x + wd, 0); gr.addColorStop(0, gray(0, 0)); gr.addColorStop(0.5, gray(0, 0.14)); gr.addColorStop(1, gray(0, 0)); G.fillStyle = gr; G.fillRect(x - wd, y0, wd * 2, h); }
    // 寄った布の皺（膝・肘・脛巾で絞った所の、横へ流れる弓なりの皺）：上が光り下が陰る細い弧を、帯ごとに固めて
    for (const by of [0.12, 0.42, 0.78]) for (let i = 0; i < 16; i++) {
      const cx = x0 + rnd() * w, cy = y0 + h * (by + (rnd() - 0.5) * 0.14), L = 14 + rnd() * 30, bend = (rnd() - 0.5) * 10, tilt = (rnd() - 0.5) * 8;
      for (const [dy, c, a] of [[-1.2, 255, 0.16], [1.2, 0, 0.22]]) { G.strokeStyle = gray(c, a * (0.6 + rnd() * 0.6)); G.lineWidth = 1.6 + rnd() * 1.4; G.beginPath(); G.moveTo(cx - L, cy + dy + tilt); G.quadraticCurveTo(cx, cy + dy + bend, cx + L, cy + dy - tilt); G.stroke(); }
    }
    // 継ぎ当て（色の違う古布を当てて縫う）と、その縫い目
    for (let i = 0; i < 4; i++) {
      const px = x0 + rnd() * (w - 40), py = y0 + rnd() * (h - 40), pw = 18 + rnd() * 22, ph = 16 + rnd() * 20;
      G.fillStyle = rnd() < 0.5 ? gray(0, 0.12) : gray(255, 0.08); G.fillRect(px, py, pw, ph);
      G.strokeStyle = gray(0, 0.3); G.lineWidth = 0.8; G.setLineDash([2, 2]); G.strokeRect(px + 1.5, py + 1.5, pw - 3, ph - 3); G.setLineDash([]);
    }
    // 汗と泥のしみ（輪郭がにじむ、濃さのむら）
    for (let i = 0; i < 18; i++) { const px = x0 + rnd() * w, py = y0 + h * (0.35 + rnd() * 0.65), rr = 6 + rnd() * 16; const gr = B.createRadialGradient(px, py, rr * 0.3, px, py, rr); gr.addColorStop(0, gray(255, 0.22 + rnd() * 0.2)); gr.addColorStop(0.8, gray(255, 0.12)); gr.addColorStop(1, gray(255, 0)); B.fillStyle = gr; B.fillRect(px - rr, py - rr, rr * 2, rr * 2); }
    mottle(REG.cloth, 1600, 0.08, 0.5, 0.9);
  });
  // 漆：細かな擦り傷、擦れて下地が出た所、縁の汚れ
  clip(ALL, REG.lacq, () => {
    const [x0, y0, w, h] = REG.lacq;
    scratches(REG.lacq, 900, 0.3);
    // 漆の擦れて下地が出た所：小さく薄く（兜の鉢の大きな絵では、大きな斑が染みに見える）
    for (let i = 0; i < 40; i++) { const px = x0 + rnd() * w, py = y0 + rnd() * h, rr = 1.5 + rnd() * 4; const gr = R.createRadialGradient(px, py, 0, px, py, rr); gr.addColorStop(0, gray(255, 0.45)); gr.addColorStop(1, gray(255, 0)); R.fillStyle = gr; R.fillRect(px - rr, py - rr, rr * 2, rr * 2); }
    for (let i = 0; i < 60; i++) { R.fillStyle = gray(255, 0.6); R.fillRect(x0 + rnd() * w, y0 + h - 2 - rnd() * 6, 3 + rnd() * 12, 1.5); }
    mottle(REG.lacq, 900, 0.08, 0.5, 0.9);
  });
  // 髪：細い筋
  clip(ALL, REG.hair, () => {
    const [x0, y0, w, h] = REG.hair;
    for (let i = 0; i < 900; i++) { const x = x0 + rnd() * w; G.fillStyle = rnd() < 0.5 ? gray(255, 0.25) : gray(0, 0.3); G.fillRect(x, y0, 1, h); }
  });
  // 肌：うっすらした斑と汚れ
  clip(ALL, REG.skin, () => { mottle(REG.skin, 2600, 0.06, 0.55, 0.3); });
  // 藁：編み目
  clip(ALL, REG.straw, () => {
    const [x0, y0, w, h] = REG.straw;
    for (let y = y0; y < y0 + h; y += 6) for (let x = x0; x < x0 + w; x += 6) { G.fillStyle = gray(((x + y) / 6) % 2 ? 235 : 165); G.fillRect(x, y, 6, 3); G.fillStyle = gray(120); G.fillRect(x, y + 5, 6, 1); }
    mottle(REG.straw, 800, 0.1, 0.8, 0.6);
  });
  // 木目
  clip(ALL, REG.wood, () => {
    const [x0, y0, w, h] = REG.wood;
    for (let y = y0; y < y0 + h; y += 1) { G.fillStyle = gray(200 + Math.sin(y * 0.7 + Math.sin(y * 0.13) * 3) * 30); G.fillRect(x0, y, w, 1); }
    // 木目：年輪の筋はうねって太さが揃わず、ところどころ節の回りで渦を巻く。導管の細かい点（樫の虎斑）
    for (let k = 0; k < 26; k++) {
      const y = y0 + rnd() * h, a = 1 + rnd() * 3, f = 0.01 + rnd() * 0.03, ph = rnd() * 6;
      G.strokeStyle = gray(rnd() < 0.5 ? 140 : 235, 0.35 + rnd() * 0.3); G.lineWidth = 0.6 + rnd() * 1.4;
      G.beginPath(); for (let x = x0; x <= x0 + w; x += 4) { const yy = y + Math.sin(x * f + ph) * a; if (x === x0) G.moveTo(x, yy); else G.lineTo(x, yy); } G.stroke();
    }
    for (let k = 0; k < 3; k++) { const cx = x0 + rnd() * w, cy = y0 + rnd() * h; for (let r = 2; r < 9; r += 2) { G.strokeStyle = gray(120, 0.4); G.lineWidth = 1; G.beginPath(); G.ellipse(cx, cy, r * 2.2, r * 0.8, 0, 0, 7); G.stroke(); } }
    for (let k = 0; k < 500; k++) { G.fillStyle = gray(rnd() < 0.5 ? 150 : 230, 0.5); G.fillRect(x0 + rnd() * w, y0 + rnd() * h, 1 + rnd() * 3, 0.8); }
    mottle(REG.wood, 400, 0.08, 0.3, 0.3);
  });
  // 鉄：細かなあばた、錆（汚れの色で）、擦り傷
  clip(ALL, REG.iron, () => { scratches(REG.iron, 400, 0.3); mottle(REG.iron, 2000, 0.14, 0.7, 0.4); });
  // 筋兜の鉢：縦の筋と、筋の脇の影
  clip(ALL, REG.suji, () => {
    const [x0, y0, w, h] = REG.suji;
    for (let x = x0; x < x0 + w; x += 8) { G.fillStyle = gray(250); G.fillRect(x, y0, 2, h); G.fillStyle = gray(120); G.fillRect(x + 2, y0, 1.5, h); G.fillStyle = gray(212); G.fillRect(x + 3.5, y0, 4.5, h); }
    for (let x = x0 + 4; x < x0 + w; x += 8) for (let y = y0 + 10; y < y0 + h; y += 14) { G.fillStyle = gray(255, 0.4); G.fillRect(x, y, 2, 2); }
    scratches(REG.suji, 300, 0.3);
    mottle(REG.suji, 600, 0.08, 0.4, 0.6);
  });
  // 白熊（はぐま）の毛
  clip(ALL, REG.fur, () => { const [x0, y0, w, h] = REG.fur; for (let i = 0; i < 1400; i++) { const x = x0 + rnd() * w; G.strokeStyle = rnd() < 0.6 ? gray(255, 0.3) : gray(0, 0.25); G.lineWidth = 1; G.beginPath(); G.moveTo(x, y0); G.bezierCurveTo(x + 6, y0 + h * 0.3, x - 6, y0 + h * 0.6, x + (rnd() - 0.5) * 12, y0 + h); G.stroke(); } });
  // 母衣：縫い合わせた布の筋（十二枚はぎ）
  clip(ALL, REG.horo, () => {
    const [x0, y0, w, h] = REG.horo;
    for (let k = 0; k < 12; k++) { const x = x0 + (k / 12) * w; const gr = G.createLinearGradient(x, 0, x + w / 12, 0); gr.addColorStop(0, gray(150)); gr.addColorStop(0.15, gray(215)); gr.addColorStop(0.6, gray(232)); gr.addColorStop(1, gray(170)); G.fillStyle = gr; G.fillRect(x, y0, w / 12, h); }
    mottle(REG.horo, 900, 0.06, 0.3, 0.7);
    // はぎ目の二重縫いと織り目。色だけの縞でなく、近くで布の仕立てが読めるように。
    for (let k = 0; k < 12; k++) {
      const x = x0 + k * w / 12;
      G.fillStyle = gray(105, 0.65); G.fillRect(x, y0, 1, h);
      for (let y = y0 + 2; y < y0 + h; y += 5) { G.fillStyle = gray(250, 0.65); G.fillRect(x + 2, y, 1, 2); G.fillRect(x + 5, y, 1, 2); }
    }
    for (let y = y0; y < y0 + h; y += 3) { G.fillStyle = gray(120, 0.08); G.fillRect(x0, y, w, 1); }
    // 開いた裾の折り返し。
    G.fillStyle = gray(110, 0.4); G.fillRect(x0, y0 + h - 5, w, 2);
  });
  // 組紐：斜めの撚り
  clip(ALL, REG.cord, () => { const [x0, y0, w, h] = REG.cord; for (let d = -h; d < w; d += 5) { G.strokeStyle = gray(245); G.lineWidth = 2; G.beginPath(); G.moveTo(x0 + d, y0 + h); G.lineTo(x0 + d + h, y0); G.stroke(); G.strokeStyle = gray(120); G.lineWidth = 1; G.beginPath(); G.moveTo(x0 + d + 3, y0 + h); G.lineTo(x0 + d + 3 + h, y0); G.stroke(); } });

  // 家紋（textures.js の絵を使い、地との色の差を赤に）
  MONS.forEach((k, i) => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 200;
    const g = c.getContext('2d', { willReadFrequently: true }); drawMon(g, k, 128, 200);
    const d = g.getImageData(0, 0, 128, 200).data;
    const lumAt = (j) => d[j] * 0.3 + d[j + 1] * 0.59 + d[j + 2] * 0.11;
    // 地の色は紋の下の真ん中で測る。暗い地に明るい紋（井伊の赤地に金など）も拾えるよう、差の大きさで
    const bgL = lumAt((150 * 128 + 64) * 4);
    const den = Math.max(60, Math.abs(bgL - (bgL > 128 ? 30 : 225)));
    const out = R.createImageData(128, 128);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      const j = (y * 128 + x) * 4;
      const m = x < 9 ? 0 : Math.min(255, Math.max(0, (Math.abs(bgL - lumAt(j)) - 12) / den * 300));
      const o = (y * 128 + x) * 4; out.data[o] = out.data[o + 1] = out.data[o + 2] = m; out.data[o + 3] = 255;
    }
    // 128px で作ってから、64px の升へ縮めて置く
    const tmp = document.createElement('canvas'); tmp.width = tmp.height = 128; tmp.getContext('2d').putImageData(out, 0, 0);
    const [mx, my, mw, mh] = monReg(k);
    R.drawImage(tmp, 0, 0, 128, 128, mx, my, mw, mh);
    f11Free(d, 'atlas'); f11Free(out.data, 'atlas');   // 12/19 F11（?f11free=1）：紋の画素は升へ置き終えたので返す（絵は同じ）
  });

  // 顔（八枚）。年でしわ、髭の形、目・眉・口の陰を描く（遠くの兵はこの絵だけで顔に見える）
  for (let t = 0; t < 8; t++) {
    const [x0, y0] = faceReg(t);
    const age = t <= 1 ? 0 : t <= 5 ? 1 : 2;
    const P = (th, ph) => [x0 + faceS(th) * 256, y0 + (0.5 - ph / Math.PI) * 256];
    const blob = (ctx, th, ph, rt, rp, col, a, rot = 0) => {
      const [x, y] = P(th, ph);
      const sx = Math.abs(P(th + rt, ph)[0] - x) + 0.5, sy = rp / Math.PI * 256;
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sx, sy);
      const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, 1, 0, 7); ctx.fill(); ctx.restore();
    };
    // 簡易顔が残る段も、墨の目鼻や輪郭を描かず、柔らかな濃淡だけにする。
    // K341④（11/16 iMac）：0.24 では目・眉・口が肌に溶け、遠目の人形の顔がのっぺらだった。柔らかな濃淡のまま（墨の線にせず）濃さだけ戻す。?dollface=0 で前
    const LK = typeof location !== 'undefined' && /[?&]dollface=0/.test(location.search) ? 0.24 : 0.5;
    const line = (ctx, pts, col, a, wd) => {
      for (const [th, ph] of pts) blob(ctx, th, ph, 0.095, wd / 256 * Math.PI * 1.8, col, a * LK);
    };
    clip(ALL, faceReg(t), () => {
      // 肌の斑（毛穴・赤み・日焼けのむら）
      for (let i = 0; i < 2600; i++) { G.fillStyle = rnd() < 0.5 ? gray(255, 0.05 * rnd()) : gray(0, 0.07 * rnd()); G.fillRect(x0 + rnd() * 256, y0 + rnd() * 256, 1 + rnd() * 2, 1 + rnd() * 2); }
      for (let i = 0; i < 30; i++) blob(G, (rnd() - 0.5) * 2.4, (rnd() - 0.5) * 1.6, 0.15 + rnd() * 0.2, 0.1 + rnd() * 0.15, rnd() < 0.5 ? '0,0,0' : '255,255,255', 0.08);
      // 光の当たる所（額・頬骨・鼻筋）と、陰（目のくぼみ・鼻の下・顎の下）
      blob(G, 0, 0.5, 0.5, 0.18, '255,255,255', 0.14);
      for (const sd of [-1, 1]) {
        blob(G, sd * 0.6, 0.0, 0.2, 0.1, '255,255,255', 0.14);
        blob(G, sd * 0.33, 0.19, 0.2, 0.12, '0,0,0', LK > 0.3 ? 0.55 : 0.42);           // 目のくぼみ
        blob(G, sd * 0.36, 0.3, 0.2, 0.06, '0,0,0', 0.25);             // 眉の下の影
        // 頬当・顎紐の脇と、鼻筋の横の陰。共有の貼り物に描き、部品を増やさない。
        blob(G, sd * 0.9, -0.12, 0.22, 0.5, '30,20,14', 0.26);
        blob(G, sd * 0.13, 0.01, 0.08, 0.22, '30,20,14', 0.32);
        blob(G, sd * 0.6, -0.34, 0.2, 0.16, '0,0,0', 0.1 + age * 0.06);  // 頬の下のこけ
        // 目（遠くの兵のため。近くでは目玉がのる）
        line(G, [[sd * 0.2, 0.175], [sd * 0.33, 0.19], [sd * 0.46, 0.18]], '20,14,10', 0.7, 1.9);
        // 眉
        line(G, [[sd * 0.16, 0.3], [sd * 0.32, 0.34], [sd * 0.5, 0.31]], '20,14,10', 0.5, 2.1);
        line(R, [[sd * 0.16, 0.3], [sd * 0.32, 0.34], [sd * 0.5, 0.31]], '255,255,255', 0.6, 2.1);
        // ほうれい線
        line(G, [[sd * 0.17, -0.1], [sd * 0.26, -0.24], [sd * 0.3, -0.38]], '0,0,0', 0.12 + age * 0.14, 2 + age);
        if (age >= 1) line(G, [[sd * 0.24, 0.1], [sd * 0.34, 0.08], [sd * 0.44, 0.1]], '0,0,0', 0.18 + age * 0.1, 1.4);   // 目の下のたるみ
        if (age >= 2) for (let k = 0; k < 3; k++) line(G, [[sd * 0.55, 0.22 - k * 0.04], [sd * 0.68, 0.24 - k * 0.06]], '0,0,0', 0.35, 1.2);   // 目尻のしわ
        if (age >= 2) line(G, [[sd * 0.22, -0.4], [sd * 0.25, -0.52]], '0,0,0', 0.3, 1.4);
      }
      blob(G, 0, -0.2, 0.1, 0.05, '0,0,0', 0.3);          // 鼻の下
      line(G, [[-0.2, -0.34], [0, -0.33], [0.2, -0.34]], '30,16,12', 0.32, 1.6);   // 口（濃い線は描いた顔に見えるので、口角の陰ほどに）
      blob(G, 0, -0.45, 0.16, 0.05, '0,0,0', 0.25);       // 下唇の下
      // 顎の下と首は暗い
      { const gr = G.createLinearGradient(0, P(0, -0.8)[1], 0, P(0, -1.3)[1]); gr.addColorStop(0, gray(0, 0)); gr.addColorStop(1, gray(0, 0.4)); G.fillStyle = gr; G.fillRect(x0, y0, 256, 256); }
      // 額のしわ
      if (age >= 1) for (let k = 0; k < (age === 2 ? 4 : 2); k++) line(G, [[-0.45, 0.5 + k * 0.07], [-0.15, 0.53 + k * 0.07], [0.15, 0.52 + k * 0.07], [0.45, 0.5 + k * 0.07]], '0,0,0', 0.2 + age * 0.08, 1.3);
      // 既存の八枚に日焼けと治った傷を描く。部品も材質も増やさない。
      blob(G, 0, 0.57, 0.7, 0.24, '0,0,0', 0.05 + (t % 3) * 0.035);
      for (const sd of [-1, 1]) blob(G, sd * 0.64, -0.02, 0.22, 0.18, '0,0,0', 0.04 + (t % 3) * 0.025);
      const scar = t === 2 ? [[0.48, 0.2], [0.58, -0.12], [0.63, -0.28]]
        : t === 5 ? [[-0.2, 0.62], [-0.28, 0.39], [-0.35, 0.25]]
        : t === 7 ? [[-0.62, -0.03], [-0.49, -0.22], [-0.38, -0.4]] : null;
      if (scar) { line(G, scar, '0,0,0', 0.22, 2.4); line(G, scar, '255,255,255', 0.35, 1.0); }
      // 髪と髭（赤＝髪の色）：画素ごとに θ・φ を求めて塗る
      const img = R.getImageData(x0, y0, 256, 256);
      const stub = [0, 0.5, 0.55, 0.45, 0.4, 0.3, 0.45, 0.3][t];
      const mus = [0, 0, 0, 1, 1, 1, 1, 1][t], goat = [0, 0, 0, 0, 1, 0, 1, 0][t], full = [0, 0, 0, 0, 0, 1, 0, 1][t];
      for (let py = 0; py < 256; py++) for (let px = 0; px < 256; px++) {
        const th = faceTh((px + 0.5) / 256), ph = (0.5 - (py + 0.5) / 256) * Math.PI, at = Math.abs(th);
        let m = 0;
        // 月代（剃った頭頂）はうっすら、横と後ろは髪
        const hairTop = 0.62 + 0.75 * Math.min(1, Math.max(0, (at - 1.3) / 1.4));
        if (at > 1.18 && ph > -0.42 && ph < hairTop) m = 1;
        else if (ph > 0.72 && at <= 1.18) m = 0.2;
        if (at > 1.02 && at < 1.3 && ph > -0.12 && ph < 0.5) m = Math.max(m, 0.9);   // 鬢
        // 髭の生える所：頬の下から顎、口の周り
        const zone = ph < -0.06 && at < 1.28 && !(ph > -0.28 && ph < -0.02 && at < 0.3) && ph > -1.35 - 0 && (ph < -0.12 || at > 0.55);
        const lip = ph > -0.4 && ph < -0.27 && at < 0.2;
        const n = rnd();
        if (zone && !lip) m = Math.max(m, stub * (0.55 + n * 0.45) * (ph < -0.2 || at > 0.7 ? 1 : 0.6));
        if (mus && ph > -0.3 && ph < -0.2 && at < 0.3 + (ph + 0.3) * -1.5) m = Math.max(m, 0.85 + n * 0.15);
        if (mus && ph > -0.34 && ph < -0.22 && at > 0.2 && at < 0.36) m = Math.max(m, 0.7 * (0.5 + n * 0.5));
        if (goat && ph < -0.55 && at < 0.28) m = Math.max(m, 0.8 + n * 0.2);
        if (full && zone && !lip && (ph < -0.3 || at > 0.5)) m = Math.max(m, 0.82 + n * 0.18);
        const o = (py * 256 + px) * 4;
        const v = Math.max(img.data[o] / 255, m) * 255;
        img.data[o] = img.data[o + 1] = img.data[o + 2] = v;
      }
      R.putImageData(img, x0, y0);
      // 汚れ・汗（頬・額・顎）
      for (let i = 0; i < 9; i++) blob(B, (rnd() - 0.5) * 1.8, -0.6 + rnd() * 1.2, 0.12 + rnd() * 0.2, 0.06 + rnd() * 0.12, '255,255,255', 0.5);
    });
  }
  // 無地（馬・旗竿など模様の要らない物）
  G.fillStyle = gray(LUM0); G.fillRect(...REG.plain); R.fillStyle = '#000'; R.fillRect(...REG.plain); B.fillStyle = '#000'; B.fillRect(...REG.plain);

  // 三枚を一枚の絵にまとめる
  const d = cv.map((c) => c.getImageData(0, 0, AW, AH).data);
  const out = cv[0].createImageData(AW, AH);
  for (let i = 0; i < AW * AH; i++) { const o = i * 4; out.data[o] = d[0][o]; out.data[o + 1] = d[1][o]; out.data[o + 2] = d[2][o]; out.data[o + 3] = 255; }
  // 八段の糸と札の陰を同じ絵へ焼く。追加の形・材質・絵は作らない。
  for (const [name, dense] of [['sugakeIro', false], ['kebikiIro', true]]) {
    const [x0, y0, w, h] = REG[name];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const row = Math.floor(y / 8), yy = y % 8, xx = x % 8;
      const thread = dense ? yy >= 2 && x % 3 !== 2 : xx === 2 || xx === 4;
      const o = ((y0 + y) * AW + x0 + x) * 4;
      const lum = thread ? (y % 2 ? 190 : 235) : yy === 7 ? 80 : 220 - yy * 7;
      out.data[o] = thread ? 255 : 0;
      out.data[o + 1] = d[1][o] = lum;
      out.data[o + 2] = 24 + yy * 2;
      out.data[o + 3] = ((row >> 1) % 4) * 64 + 32;
    }
  }
  const c = document.createElement('canvas'); c.width = AW; c.height = AH;
  c.getContext('2d').putImageData(out, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.NoColorSpace;
  tex.userData.astcAlpha = true;   // 色番号を保って同じ容量の圧縮を使う
  // 凹凸の絵（明るさ＝高さとして傾きを求める）：小札の段・札の境・鋲・鎖の網目・篠・筋兜の筋
  const G0 = d[1], nd = cv[0].createImageData(AW, AH);
  for (let y = 0; y < AH; y++) for (let x = 0; x < AW; x++) {
    const i = y * AW + x;
    // 顔と無地は弱く、布は少し、甲冑の模様は強く
    const k = (y < 512 && x >= 1024) ? 0.8 : (y >= 832 && x >= 1024 && x < 1120) ? 3.2 : (y >= 768 && x >= 1024 && x < 1280) ? 0 : (y >= 512 && y < 768 && x >= 1024 && x < 1280) ? 1.5 : (y < 512 && x < 1024) ? 4.0 : 3.2;
    const hx = (G0[(y * AW + Math.min(AW - 1, x + 1)) * 4] - G0[(y * AW + Math.max(0, x - 1)) * 4]) / 255;
    const hy = (G0[(Math.min(AH - 1, y + 1) * AW + x) * 4] - G0[(Math.max(0, y - 1) * AW + x) * 4]) / 255;
    let nx = -hx * k, ny = hy * k, nz = 1;
    const L = Math.hypot(nx, ny, nz); nx /= L; ny /= L; nz /= L;
    const o = i * 4; nd.data[o] = (nx * 0.5 + 0.5) * 255; nd.data[o + 1] = (ny * 0.5 + 0.5) * 255; nd.data[o + 2] = (nz * 0.5 + 0.5) * 255; nd.data[o + 3] = 255;
  }
  const nc = document.createElement('canvas'); nc.width = AW; nc.height = AH;
  nc.getContext('2d').putImageData(nd, 0, 0);
  const ntex = new THREE.CanvasTexture(nc);
  ntex.anisotropy = 4;
  ntex.colorSpace = THREE.NoColorSpace;
  ATLAS_N = ntex;
  for (const x of [...d, nd.data]) f11Free(x, 'atlas');   // 12/19 F11（?f11free=1）：三枚から読んだ画素と法線の画素は絵へ写し終えたので、片付けを待たずに返す（絵は同じ）
  return tex;
}
let ATLAS_N = null;

// 素材の種類（頂点ごとに持たせ、光の返り方を変える）：布・漆・肌・鉄・金・木・藁
const K1204_RIDER = typeof location === 'undefined' || !/[?&]k1204rider=0/.test(location.search);   // 12/04 名の無い騎馬武者の黒い鍬形：?k1204rider=0 で前
export const MK = { cloth: 0, lac: 1, skin: 2, iron: 3, gold: 4, wood: 5, straw: 6, eye: 7 };
const GOLDS = new Set([0xc9a24a, 0xd4ab4e, 0xe0bc5a, 0xf0cc62, 0xa8893f, 0xc2a25a, 0xb08a3a]);
const IRONS = new Set([0x25282b, 0x2e3236, 0xa7abad, 0xb5b9bb, 0x2a2420, 0x2a2622, 0x1d1c1a, 0x3a3e42]);
const WOODS = new Set([0x3b2a1a, 0x3a2c1c, 0x2a1c10, 0x5a4030, 0x2b1f16]);
const SKINS = new Set([0xb58c68, 0xa87f5c, 0xc09a74, 0x9c7453, 0xb88e6a]);
// K341④：?armortex=0 で前の照り（漆・布・鉄が同じ照り）に戻して比べる
const ARMOR_TEX = !(typeof location !== 'undefined' && new URLSearchParams(location.search).get('armortex') === '0');
const MAT = S.simpleMaterials
  ? new THREE.MeshPhongMaterial({ vertexColors: true, map: makeAtlas(), shininess: 18, specular: 0x333333 })
  : new THREE.MeshStandardMaterial({ vertexColors: true, map: makeAtlas(), normalMap: ATLAS_N, normalScale: new THREE.Vector2(1, 1), roughness: 0.9, metalness: 0 });
MAT.defines = { UNIT_HQ: 1 };
// 12/19 08 UTC クラウドか（重さ全戦共通・せ 07 UTC の【未】ほかの戦の兵の材質の写しの defines の抜け）：three r160 の Material.copy は defines を写さない。
//   戦ごとに兵の材質を clone する所（近景の顔・布の色替え・透かし・霧ほか百か所余り）は、写しが UNIT_HQ の無い別の描き方になり、戦の中で組み直していた（長篠 36.8秒 39ms＋48ms）。
//   兵の材質とその写しの clone は、元と同じ defines を持つ（MAT_I・MAT_P・humans_crowd と同じ持たせ方）。?k1219cd=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1219cd=0/.test(location.search))) {
  const keepDef = function () { const c = THREE.Material.prototype.clone.call(this); if (this.defines) c.defines = this.defines; c.clone = keepDef; return c; };
  MAT.clone = keepDef;
}
// 裏も描く（11/1 kaito「関節の透ける隙間」）：袖・草摺・佩楯・胴は開いた板なので、脇や下から覗くと裏が抜けて向こうが透けていた。裏は暗い内張りの色で描く
MAT.side = THREE.DoubleSide;
// 兵の材質（humans.js の甲冑もこれで描く）
export const UNIT_MAT = MAT;
// 兵の材質の写真の作り（PBR）：武将の見本（preview.js）だけで使う。絵（アトラス）も描き方も兵と同じ物を使い回す
let MAT_PBR = null;
export function unitMatPBR() {
  if (MAT === MAT_PBR || !MAT.isMeshPhongMaterial) return MAT;
  if (!MAT_PBR) {
    MAT_PBR = new THREE.MeshStandardMaterial({ vertexColors: true, map: MAT.map, normalMap: ATLAS_N, normalScale: new THREE.Vector2(1, 1), roughness: 0.9, metalness: 0 });
    MAT_PBR.defines = MAT.defines;
    MAT_PBR.onBeforeCompile = (sh, r) => MAT.onBeforeCompile(sh, r);
    MAT_PBR.customProgramCacheKey = () => 'unit-pbr';
  }
  return MAT_PBR;
}
let NANBAN_MAT = null;
// 使い込んだ銀と金だけ反射を鈍くする。兵の共通材質をもとに一つだけ共有。
export function nanbanMaterial() {
  if (!NANBAN_MAT) {
    NANBAN_MAT = MAT.clone();
    NANBAN_MAT.onBeforeCompile = (sh, r) => {
      MAT.onBeforeCompile(sh, r);
      sh.fragmentShader = sh.fragmentShader.replace('k == 3 ? 0.4 : k == 4 ? 0.28', 'k == 3 ? 0.64 : k == 4 ? 0.6');
    };
    NANBAN_MAT.customProgramCacheKey = () => 'nanban';
  }
  return NANBAN_MAT;
}
// 11/18 手取川（クラウド）：地に落ちた長柄の黒漆の柄が、寝た筒の横の面で空と地平の帯を映し、夜の雨の野に長い白い線として浮いた。
//   地に落ちた柄は泥と雨で曇らせ、漆の映り込みと照りを抑える（落ちた刀の DULL_BLADE と同じ考え。兵の共通材質をもとに一つだけ共有）
let LITTER_MAT = null;
export function litterMaterial() {
  if (!MAT.isMeshPhongMaterial) return MAT;
  if (!LITTER_MAT) {
    LITTER_MAT = MAT.clone();
    LITTER_MAT.onBeforeCompile = (sh, r) => {
      MAT.onBeforeCompile(sh, r);
      sh.fragmentShader = sh.fragmentShader.replace('material.diffuseColor = mix(material.diffuseColor, vec3(0.13, 0.105, 0.075), dustP * 0.22);',
        'material.diffuseColor = mix(material.diffuseColor, vec3(0.13, 0.105, 0.075), 0.35);\n          lacRefP *= 0.1; material.specularColor *= 0.25;');
    };
    LITTER_MAT.customProgramCacheKey = () => 'unit-litter';
  }
  return LITTER_MAT;
}
// 雨に濡れると、甲冑も布も少し照る
export const UNIT_WET = { value: 0 };
// 漆と鉄の映り込みの強さ（戦場は空の映り込みを抑えて 1。撮影の部屋（preview.js）では窓の照りを映すので上げる。描く間だけ変える）
export const UNIT_LAC_ENV = { value: 1 };
// 近い兵に面の補光を回す。夜は強め、通常・束・低画質の材質で共有する。
import { C2_ON, C2U, c2Glsl, c2Lay } from './k1756c2.js';
export const UNIT_NIGHT = { value: 0 };
// 11/19 K365 クラウド34：朝夕の逆光の縁の強さ（unitFill。1＝入れる・0＝切る。?nobacklit=1 で 0）
export const UNIT_BACKLIT = { value: typeof location !== 'undefined' && /[?&]nobacklit=1/.test(location.search) ? 0 : 1 };
export const UNIT_NIGHT_FOCUS = { value: new THREE.Vector3() };
// 11/19 手取川（クラウド）：夜の深さそのもの（0＝昼・1＝深い夜）。UNIT_NIGHT は補光の下限で昼でも 0.36 あるので、漆の映す空の暗さはこちらで決める
export const UNIT_NIGHT_SKY = { value: 0 };
// 夜の鉄の照り。共通材質の値だけを変え、光に向いた面の反射は通常の照明へ任せる。
export const UNIT_FIRE_METAL = { value: 0 };
function unitFireMetal(sh) {
  sh.uniforms.uFireMetal = UNIT_FIRE_METAL;
  sh.fragmentShader = 'uniform float uFireMetal;\n' + sh.fragmentShader.replace('#include <lights_physical_fragment>', `
    float fireIron = step(0.12, metalnessFactor) * (1.0 - step(0.9, metalnessFactor));
    metalnessFactor = min(1.0, metalnessFactor + uFireMetal * fireIron);
    roughnessFactor *= 1.0 - uFireMetal * fireIron * 0.45;
    #include <lights_physical_fragment>`);
}
// 顔・衣・甲冑と遠い軽い兵で補光を共用する。縁に柔らかな照り返しを残し、
// 上方からの光を面の向きと素材色に掛け、漆の黒と布の染めを残す。
// 間接光へ入れてから溝の遮光を掛ける。金具の反射には拡散色を足さない。
function unitFill(strength, focus) {
  // UNIT_AIR：この材質の兵は、霞の所（world_weather.js の fog_fragment）で遠い兵を空気の色へ少しずつ寄せる
  return `
#define UNIT_AIR 1
    {
      float fillNear = clamp(${strength}, 0.0, 1.0) * (1.0 - smoothstep(30.0, 38.0, length(vViewPosition - ${focus})));
      vec3 fillDir = (viewMatrix * vec4(-0.447214, 0.8, 0.4, 0.0)).xyz;
      float fillFace = max(0.0, dot(normal, fillDir));
      float fillEdge = 1.0 - abs(dot(normal, normalize(vViewPosition)));
      // 布の鈍い面光と、光側に限った漆・鉄の弱い照りを、間接光の遮光へ渡す。
      float fillRim = fillEdge * fillEdge * (${S.simpleMaterials ? '0.25' : '1.0 - roughnessFactor'}) * fillFace;
      // 暗い床や柱の前でも、黒い具足の手足を読める散乱光を残す。
      // 遠い兵も面の補光を半分残す（奥の群れが黒い影の板に潰れない。10/30 立身）。
      // 11/8：30〜38m の短い幅で半分へ落とすと、近づいた所で兵が急に明るく形を持った。遠い兵も八割を残し、落とし方も 25〜90m の長い幅で
      // 11/18 K365 クラウド34（志賀の夜明け前：二十〜四十m の敵の群れが灰白く光り、暗い地面から浮いた幽霊に見えた）：
      //   夜（強さ 0.4〜0.85 で効く）だけ、遠い兵の補光を地面と同じ暗さへ寄せる（八割→四割）。近い兵と昼はそのまま。?nightfar=1 で前
      float fillNightK = ${typeof location !== 'undefined' && /[?&]nightfar=1/.test(location.search) ? '0.0' : 'smoothstep(0.4, 0.85, clamp(' + strength + ', 0.0, 1.0))'};
      float fillAll = clamp(${strength}, 0.0, 1.0) * mix(mix(0.8, 0.4, fillNightK), 1.0, 1.0 - smoothstep(18.0, 70.0, length(vViewPosition - ${focus})));
      // 夜の兵の補光は灰の月明かり（青い縁で兵が青く見えた。青い味方は禁止 kaito 10/31）
      // 11/1 底上げは色相を保つ（明るさの比で持ち上げ、上限 3 倍）。灰の一色へ max で寄せると、黒漆・柿渋・生成りの違いが同じ灰になっていた（共通の差の1）
      float fillL = max(dot(material.diffuseColor, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
      vec3 fillC = material.diffuseColor * clamp(0.075 / fillL, 1.0, 3.0);
      // K622（11/22）：補光は色の明るさに寄らず同じだけ足すので、もとから明るい朱・橙の漆（赤備えの騎馬武者の中ほどの体）が日なたで橙に光る樹脂に見えた（長篠 874×402）。
      //   暗い色（黒漆・柿渋・藍）はそのまま、明るい色ほど補光を減らす（明るさ 0.06→0.25 で 1→0.5）
      float fillBright = 1.0 - 0.5 * smoothstep(0.06, 0.25, fillL);
      reflectedLight.indirectDiffuse += fillC * vec3(0.76, 0.76, 0.75) * (0.38 + 0.65 * fillFace + 0.12 * fillRim) * fillAll * mix(1.0, 0.5, fillNightK) * fillBright;
      //   ↑ 11/18 K365 クラウド34：夜の面の補光が月明かりの地面より強く、五〜十五m の味方の足軽が昼の曇りのような灰白の人形に見えた（本人は暗い）。夜は半分に
      // 逆光の袖や脚も暗い柱から離して読む。面の色を残し、線の形は増やさない。
      // 縁の照りは夜と暗い空の時だけ。昼（既定の 0.35）は付けない：輪郭に青白い縁がちらつき、本の写真の黒漆に見えない（10/27）
      float rimK = smoothstep(0.4, 0.85, clamp(${strength}, 0.0, 1.0));
      // 11/17 K365（kaito「兵が白く透けて見える」）：縁の照りは近い兵（12m 内）だけ。中ほど・遠い兵は面が細かく、縁の灰の照りが体じゅうの白い粒になり、
      //   月夜の群れが白く透けた人形に見えた（山中・志賀・姉川・戸次川）。?nightrim=1 で前
      rimK *= ${typeof location !== 'undefined' && /[?&]nightrim=1/.test(location.search) ? '1.0' : '1.0 - smoothstep(8.0, 16.0, length(vViewPosition))'};
      // 縁も素材の色のまま（布は染めの色の縁、黒漆は黒のまま）。灰の縁で夜の兵が白い人形に見えていた（鳥取・伊賀）
      reflectedLight.indirectDiffuse += material.diffuseColor * clamp(0.22 / fillL, 1.0, 3.0) * vec3(0.85, 0.85, 0.84) * smoothstep(0.35, 0.9, fillEdge) * 1.05 * fillNear * rimK * mix(1.0, 0.5, fillNightK);   // 11/18 クラウド34：近い兵の灰の縁取りも夜は半分（志賀の白い輪郭）
      // 森の陰でも袖・兜・脚の縁に空の照り返しを残す。追加の形や光源は作らない。
      // 面の色と霧・遮蔽は保ち、近い兵だけに同じ補光を使う。
      // 空の照りは艶のある面（漆・鉄）だけ：黒漆の照り。艶の無い布には灰の縁を足さない
      totalEmissiveRadiance += vec3(0.135, 0.135, 0.135) * smoothstep(0.45, 0.9, fillEdge) * fillNear * rimK * (${S.simpleMaterials ? '0.5' : 'smoothstep(0.75, 0.4, roughnessFactor)'});
      // 黒漆・黒い布は、遠い兵でも面の傾く所に空の照り返しを薄く残す（黒い影の塊に潰れず、胴・袖・笠の形が読める）。色の付いた面には足さない
      float darkK = 1.0 - smoothstep(0.035, 0.12, max(max(material.diffuseColor.r, material.diffuseColor.g), material.diffuseColor.b));
      reflectedLight.indirectSpecular += vec3(0.088, 0.088, 0.088) * fillEdge * fillEdge * fillEdge * darkK * (0.4 + 0.6 * fillFace) * fillAll * (1.0 - 0.6 * fillNightK * smoothstep(14.0, 40.0, length(vViewPosition)));
      // 11/19 K365 クラウド34（司令塔「朝夕の逆光で人や幟の縁が光る」Ghost of Tsushima の目）：低い日（朝・夕）を背にした兵を日の方へ向いて見る時だけ、
      //   具足・笠・肩の縁を日の色で細く光らせる（逆光の縁）。日の高さは既にある日の光の向きから読み、夜は掛けない。光・形は増やさない。?nobacklit=1 で前
      #if NUM_DIR_LIGHTS > 0
      {
        vec3 blSun = directionalLights[0].direction;
        float blUp = dot(blSun, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
        float blLow = 1.0 - smoothstep(0.12, 0.45, blUp);
        float blBack = max(0.0, dot(-normalize(vViewPosition), blSun));
        // 11/20 K392（kaito 戸次川「夕日に照らされて兵が光って見える。変」）：日の色の縁を 1.5 倍で足していたので、夕日を向くと群れ全体が
        //   光る人形になった。縁は細く（逆光の芯だけ）・弱く（0.35）・近い兵（25m まで）だけに。遠い群れは面も縁も光らせない
        float blNear = 1.0 - smoothstep(12.0, 25.0, length(vViewPosition));
        float blB2 = blBack * blBack;
        float blK = blLow * blB2 * blB2 * blBack * fillEdge * fillEdge * fillEdge * fillEdge * (1.0 - fillNightK) * step(-0.05, blUp) * blNear;
        totalEmissiveRadiance += min(directionalLights[0].color, vec3(1.6)) * blK * 0.35 * ${C2_ON ? 'min(uBacklit, 1.0)' : 'uBacklit'};
      }
      #endif${C2_ON ? `
      // 12/28 K1756 C2（文句表 1-2-8 夜が暗すぎる 16 戦・1-2-9 逆光で真っ黒 15 戦）：地面・空・露出は上げず（kaito 11/6「夜は夜」）、兵の暗い色の面だけを色相のまま持ち上げる。
      //   強さは main.js が夜の深さと、日を向いたカメラの度合いから uBacklit の 1 より上へ載せて渡す（uniform を増やさない）。明るい布・朱には足さず、45m より先は前のまま
      ${c2Glsl('max(uBacklit - 1.0, 0.0)')}` : ''}
    }
    #include <aomap_fragment>`;
}
// 骨のある人の肌・衣・兜にも、同じ近距離の補光を使う。
export function unitContour(sh) {
  unitFireMetal(sh);
  sh.uniforms.uNearContour = UNIT_NIGHT;
  sh.uniforms.uContourFocus = UNIT_NIGHT_FOCUS;
  sh.uniforms.uBacklit = UNIT_BACKLIT;
  sh.fragmentShader = 'uniform float uNearContour, uBacklit;\nuniform vec3 uContourFocus;\n' + sh.fragmentShader;
  sh.fragmentShader = sh.fragmentShader.replace('#include <aomap_fragment>', unitFill('uNearContour', 'uContourFocus'));
}
// 戦の経過による汚れ。近くの人と軽い兵で同じ値を使い、材質は増やさない。
export const UNIT_GRIME = { value: 0 };
// 風（x, z：向き、z の所は強さ、w：時）。人の衣（humans_materials の CLOTH_W）と同じ物を毎コマ写す
export const UNIT_CLOTH_W = { value: new THREE.Vector4(0.565, 0.825, 1, 0) };
MAT.onBeforeCompile = (sh) => {
  sh.uniforms.uWet = UNIT_WET;
  sh.uniforms.uLacEnv = UNIT_LAC_ENV;
  sh.uniforms.uNightContour = UNIT_NIGHT;
  sh.uniforms.uNightFocus = UNIT_NIGHT_FOCUS;
  sh.uniforms.uNightSky = UNIT_NIGHT_SKY;
  sh.uniforms.uBattleGrime = UNIT_GRIME;
  sh.uniforms.uClothW = UNIT_CLOTH_W;
  // 軽い照明（Phong）の材質だけ軽い描き方。撮影の部屋の写真の作り（unitMatPBR）は、軽い設定でも PBR の描き方へ
  if (sh.shaderID === 'phong') {
    sh.vertexShader = 'attribute float mtl;\nattribute vec3 col2;\nvarying float vMtl;\nvarying vec3 vCol2;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMtl = mtl; vCol2 = col2;');
    sh.uniforms.uBacklit = UNIT_BACKLIT;
    sh.fragmentShader = 'uniform float uWet, uBattleGrime, uNightContour, uBacklit, uNightSky;\nuniform vec3 uNightFocus;\nvarying float vMtl;\nvarying vec3 vCol2;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `
        vec4 txA = texture2D(map, vMapUv);
        float dirtA = clamp(fract(vMtl + 0.001) / 0.9, 0.0, 1.0);
        float dd = clamp(txA.b * dirtA * 1.3, 0.0, 1.0);`)
      .replace('#include <color_fragment>', `
        ${iroLaceShader}
      vec3 baseC = mix(vColor.rgb, laceC, txA.r) * (txA.g * ${(255 / LUM0).toFixed(4)});
      // 板の裏（袖・草摺・胴の内）は暗い内張りの色。布（手拭い・袖・袴）の裏は同じ布なので少し陰るだけ（黒い四角に見えた）
      { int nkA = int(floor(vMtl + 0.001)); if (!gl_FrontFacing) baseC *= nkA - (nkA / 8) * 8 == 0 ? 0.72 : 0.3; }
        baseC = mix(baseC, vec3(0.075, 0.058, 0.04) * (0.7 + 0.5 * txA.g), dd * 0.85);
        diffuseColor.rgb *= baseC * (1.0 - uWet * 0.12);`)
      // 11/16 K341④（kaito「イラスト調」）：携帯の材質（Phong）は漆・布・鉄が同じ広く鈍い照り（shininess 18）で、黒漆の胴が空を映した青灰の
      //   樹脂の筒に、布が濡れた樹脂に見えた。手本＝佐倉の麻賀多神社奉納「紺糸威桶側胴具足」（鋲留鉄黒漆塗桶側二枚胴）・九博「紺糸威桶側二枚胴具足」
      //   （docs/armor_tex_k341_1116.md）：黒漆は地が黒く、照りは板の縁に小さく鋭い。擦れと埃の所は艶が消える。布と藁と木は艶が無い。
      //   素材の印（mtl）で照りの鋭さと強さだけを分ける（材質・形・描く回数は同じ）
      .replace('#include <lights_phong_fragment>', ARMOR_TEX ? `#include <lights_phong_fragment>
      float lacRefP = 0.0, lacDimP = 0.0, warmP = 0.0, skinMidP = 0.0, skinAnyP = 0.0;
      {
        int nkP = int(floor(vMtl + 0.001)); int mkP0 = nkP - (nkP / 8) * 8, mkP1 = nkP / 8;
        int mkP = txA.r > 0.5 ? mkP1 : mkP0;
        float upP = dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
        // 上を向いた面の土埃（笠の上・肩・胴の上の縁）：戦が進むほど厚い
        float dustP = smoothstep(0.45, 0.95, upP) * (0.25 + 0.35 * dirtA + 0.4 * uBattleGrime) * (1.0 - uWet);
        // 黒漆・黒鼠の布の影は空の青をもらって紺に見えた（青は使わない）。近い兵の漆と布だけ、回り込む光の青みを抜く
        warmP = (mkP <= 1 ? 1.0 : 0.0) * (1.0 - smoothstep(20.0, 40.0, length(vViewPosition)));
        if (mkP == 1) {
          // 漆：地は黒いまま、照りは小さく鋭く（研ぎ出した漆の点の照り）。擦れ（絵の明るい筋）・泥・埃の所は艶が消える
          //   絵の明るさ（緑）の明るい所＝板の裾の縁・鋲頭は照り、暗い所＝上の板の下へ潜る谷は照らず沈む（板の段を読ませる）
          float wornP = clamp(dd * 1.4 + dustP * 0.8, 0.0, 1.0);
          float lipP = smoothstep(0.78, 0.97, txA.g), cavP = 1.0 - smoothstep(0.3, 0.68, txA.g);
          material.specularShininess = mix(70.0, 12.0, wornP);
          material.specularColor = vec3(0.16, 0.155, 0.15) * (0.55 + 1.6 * lipP) * (1.0 - cavP * 0.85) * (1.0 - wornP * 0.75) * (1.0 + uWet * 0.8);
          // 11/19 imac/look-cavalry：朱漆（赤備え：武田・井伊・真田）は黒漆と同じ鈍い照りだと、赤い布の胴に見えた。
          //   手本＝彦根城博物館「朱漆塗仏二枚胴具足」（井伊直政所用）：朱の地の上に、日の光が細く白く走り、面の傾く縁に空が映る（docs/cavalry_look_1119.md）。
          //   赤い漆だけ、照りを鋭く強くする（黒漆・布・鉄は前のまま。材質・形・描く回数は同じ）
          float shuP = smoothstep(0.1, 0.3, material.diffuseColor.r - max(material.diffuseColor.g, material.diffuseColor.b));
          material.specularShininess = mix(material.specularShininess, mix(170.0, 12.0, wornP), shuP);
          material.specularColor *= 1.0 + 0.9 * shuP;
          // 11/20 iMac 足軽の係（長「黒漆の柔らかい照り」）：黒漆（笠・胴）は点の照りだけでは昼に艶の無い黒い布に見えた。赤漆（shuP）は上の版のまま、
          //   黒漆だけ照りを少し広く柔らかく（鋭さ 70→44）・少し強く（1.45 倍）。擦れ・谷・埃で消えるのは前のまま（docs/soldier_look_1119.md 三回目）
          material.specularShininess = mix(mix(44.0, 12.0, wornP), material.specularShininess, shuP);
          material.specularColor *= mix(1.45, 1.0, shuP);
          // 11/17 K341④（長篠の高い引きで遠い兵の束が黒い塊）：板の段の陰の濃さは近く（40m 内）だけ。遠いほど漆の地を少し持ち上げ（空気の明るさ）、形と色を読ませる
          float farL = ${typeof location !== 'undefined' && /[?&]farlift=0/.test(location.search) ? '0.0' : 'smoothstep(40.0, 130.0, length(vViewPosition))'};   // ?farlift=0 で前
          material.diffuseColor *= mix(mix(0.42, 1.1, smoothstep(0.4, 0.92, txA.g)) * vec3(1.06, 1.0, 0.9), vec3(1.0), farL);
          material.diffuseColor = mix(material.diffuseColor, material.diffuseColor * 1.5 + vec3(0.03, 0.028, 0.025), farL);
          lacDimP = (1.0 - wornP * 0.6) * (1.0 - smoothstep(15.0, 30.0, length(vViewPosition)));   // 遠い兵は黒い塊にしない（K328）
          // 黒漆の映り込みは縁（面が傾く所）に強く、正面は黒いまま。擦れ・谷は映さない（下の lights_fragment_end）
          lacRefP = (1.0 + 0.9 * shuP) * (1.0 - wornP) * (0.4 + 0.6 * lipP) * (1.0 - cavP * 0.8) * mix(1.0, 0.2, smoothstep(0.2, 0.8, upP));   // 上を向いた面（陣笠の上・肩）は空を丸ごと映して灰に浮くので削る
          material.diffuseColor = mix(material.diffuseColor, vec3(0.13, 0.105, 0.075), dustP * 0.22);
        } else if (mkP == 3) {
          // 鉄：漆より鈍く、照りは鉄の色に寄せる
          material.specularShininess = 32.0;
          material.specularColor = mix(vec3(0.3), material.diffuseColor * 1.6, 0.5) * max(1.0 - dd * 0.8 - dustP * 0.5, 0.0);   /* 11/20：鉄（鋲・臑当の蝶番・籠手の板）の鈍い照りを少し強く（0.22→0.3） */   // 11/17 K348：倒れた兵（上を向く面）は埃と汚れで負になり、色の崩れ（紫の斑）が出た
        } else if (mkP == 2) {
          // 11/17 K358（桶狭間の中ほどの兵の顔が白い点に浮く）：遠い肌は照りを消し、日焼けの色へ少し沈める（顔の形と目鼻は顔の係のまま）
          float farS = smoothstep(14.0, 40.0, length(vViewPosition));
          material.specularColor *= 1.0 - 0.85 * farS;
          material.diffuseColor *= mix(vec3(1.0), vec3(0.8, 0.72, 0.64), farS);
          // 11/18 K365（クラウド・iPhone 横の桶狭間で 10〜30m の顔がまだ橙の点に浮く）：中ほどの兵の大半は VAT の体で、顔は陣笠・兜の庇の陰に入る。
          //   手本＝東博・九博の当世具足を着た古写真（幕末の甲冑武者）：庇の下の顔は肌の色が沈み、目鼻は陰の塊。8m から先の肌を陰の色へ寄せ、補光を半分に（下の aomap）
          float midS = smoothstep(7.0, 22.0, length(vViewPosition));
          float downP = clamp(-dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)), 0.0, 1.0);
          material.diffuseColor *= mix(vec3(1.0), vec3(0.8, 0.73, 0.66) * (1.0 - 0.25 * downP), midS);   /* 11/20 長：近い顔の笠の陰を 0.5 に上げたので、中ほどの顔だけ黒く沈まないよう少し戻す（0.7→0.8） */
          material.specularColor *= 1.0 - 0.9 * midS;
          skinMidP = midS;
          skinAnyP = 1.0;   // 11/18 K365（クラウド・箕作の夜）：夜の補光と縁の照りが陣笠の下のうなじを橙に光らせた。夜ほど肌の補光を落とす（下の aomap）
        } else if (mkP == 0 || mkP == 5 || mkP == 6) {
          // 布・木・藁：艶を消す（濡れた時だけ少し）
          material.specularShininess = 8.0;
          material.specularColor = vec3(0.025 + uWet * 0.06);
        }
      }` : '#include <lights_phong_fragment>')
      .replace('#include <lights_fragment_end>', ARMOR_TEX ? `#include <lights_fragment_end>
      if (lacRefP > 0.0) {
        vec3 vdP = normalize(vViewPosition);
        vec3 rwP = (vec4(reflect(-vdP, normal), 0.0) * viewMatrix).xyz;
        float frP = pow(1.0 - clamp(dot(normal, vdP), 0.0, 1.0), 4.0);
        // 上は空の明るさ、地平の少し上で光る帯、下は暗い地面。境はくっきり（研いだ漆の鏡のような面）
        vec3 skyP = mix(vec3(0.03, 0.028, 0.025), vec3(0.42, 0.44, 0.46), smoothstep(-0.03, 0.06, rwP.y)) + vec3(0.25) * exp(-pow((rwP.y - 0.08) / 0.05, 2.0));
        // 11/19 手取川（クラウド・連絡帳 2121）：夜の雨の野で、手に持つ黒漆の長柄が昼の空の明るさ（0.42＋地平の帯 0.25）をそのまま映し、
        //   濡れの倍（1.6）と細い筒の縁の照り返しで太い白い線に光った。夜は空そのものが暗いので、映す空も夜の深さで沈める（昼・曇りの補光 0.35 までは前のまま）
        skyP *= mix(1.0, 0.18, smoothstep(0.4, 0.9, uNightContour));
        reflectedLight.indirectSpecular += skyP * lacRefP * (0.02 + 0.7 * frP) * (1.0 + uWet * 0.6);
      }` : '#include <lights_fragment_end>')
      .replace('#include <aomap_fragment>', unitFill('uNightContour', 'uNightFocus'))
      // 黒漆は補光（unitFill）で一様な灰へ持ち上げない（樹脂の筒に見えた）。漆の地の補光を半分ほどに
      .replace('#include <aomap_fragment>', ARMOR_TEX ? 'reflectedLight.indirectDiffuse *= (1.0 - 0.5 * lacDimP) * (1.0 - max(0.5 * skinMidP, 0.6 * skinAnyP * smoothstep(0.4, 0.85, uNightContour))) * mix(vec3(1.0), vec3(1.05, 1.0, 0.86), warmP);\n#include <aomap_fragment>' : '#include <aomap_fragment>');
    return;
  }
  sh.vertexShader = 'attribute float mtl;\nattribute vec3 col2;\nuniform vec4 uClothW;\nvarying float vMtl;\nvarying vec3 vCol2;\nvarying vec3 vObjP;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
 vMtl = mtl; vCol2 = col2; vObjP = position;
 // 鉢巻の結び目から垂れた端（頭の後ろ、布）：風と体の動きで裾ほど大きくはためく。形の場所で選ぶ（印の頂点を増やさない）
 if (abs(position.x) < 0.06 && position.y > 1.49 && position.y < 1.64 && position.z < -0.1 && position.z > -0.17 && int(mtl + 0.001) - (int(mtl + 0.001) / 8) * 8 == 0) {
   float tw = smoothstep(1.64, 1.5, position.y); tw *= tw;
   float tph = uClothW.w * 7.5 + sign(position.x) * 1.3 + position.y * 18.0;
   float tg = clamp(uClothW.z, 0.25, 1.8);
   transformed += tw * tg * vec3(0.022 * sin(tph) + sign(position.x) * 0.012, 0.012 * (0.5 + 0.5 * sin(tph * 1.6)), -0.035 - 0.02 * sin(tph * 1.3 + 0.7));
 }`);
  sh.uniforms.uBacklit = UNIT_BACKLIT;
  sh.fragmentShader = `uniform float uWet, uBattleGrime, uNightContour, uLacEnv, uBacklit;
uniform vec3 uNightFocus;
varying float vMtl;
varying vec3 vCol2;
varying vec3 vObjP;
float uHb(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float uVn(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(uHb(i), uHb(i + vec3(1,0,0)), f.x), mix(uHb(i + vec3(0,1,0)), uHb(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(uHb(i + vec3(0,0,1)), uHb(i + vec3(1,0,1)), f.x), mix(uHb(i + vec3(0,1,1)), uHb(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float mkRough(int k) {
#ifdef NEAR_85
 // 漆は鏡に近い照り（11/3：0.34 だと晴れの空が胴の全面に広く映り、黒漆が灰の布に見えた。粗さを下げ、照りを小さく鋭く・地は黒く）
 if (k == 0) return 1.0; if (k == 1) return 0.22; if (k == 3) return 0.42;
#endif
 return k == 1 ? 0.24 : k == 2 ? 0.58 : k == 3 ? 0.4 : k == 4 ? 0.28 : k == 5 ? 0.8 : k == 6 ? 0.97 : k == 7 ? 0.18 : 0.93; }
float mkMetal(int k) {
#ifdef NEAR_85
 if (k == 3) return 0.88; if (k == 1) return 0.0;
#endif
 return k == 3 ? 0.62 : k == 4 ? 0.92 : k == 1 ? 0.06 : 0.0; }
` + sh.fragmentShader
    .replace('#include <map_fragment>', `
      vec4 txA = texture2D(map, vMapUv);
      float mA = floor(vMtl + 0.001);
      int nA = int(mA);
      int mkA = nA - (nA / 8) * 8;
      int mkB = nA / 8;
      float dirtA = clamp((vMtl - mA) / 0.9, 0.0, 1.0);`)
    .replace('#include <color_fragment>', `
      ${iroLaceShader}
      vec3 baseC = mix(vColor.rgb, laceC, txA.r) * (txA.g * ${(255 / LUM0).toFixed(4)});
      // 板の裏（袖・草摺・胴の内）は暗い内張りの色。布（手拭い・袖・袴）の裏は同じ布なので少し陰るだけ（黒い四角に見えた）
      if (!gl_FrontFacing) baseC *= mkA == 0 ? 0.72 : 0.3;
      float dd = clamp(txA.b * dirtA * 1.3, 0.0, 1.0);
      baseC = mix(baseC, vec3(0.075, 0.058, 0.04) * (0.7 + 0.5 * txA.g), dd * 0.85);
      baseC *= 1.0 - uWet * (mkA == 0 ? 0.22 : 0.06);
      // 漆の顔料は深い色に。威糸と布を巻き込まず、札の面だけ沈める。
      int surfaceKind = txA.r > 0.5 ? mkB : mkA;
      //   茶・錆地・朱の漆は色みを少し深くする（空の照りと土埃で、どの漆も灰に褪せて同じに見えた。黒漆は色みが無いので黒のまま。11/1）
      if (surfaceKind == 1) { baseC *= 0.86 + txA.g * 0.08; baseC = max(mix(vec3(dot(baseC, vec3(0.3, 0.59, 0.11))), baseC, 1.35), 0.0); }
      // 甲冑の泥はねと擦れ。絵の既存の斑を使い、細かな雑音の計算を増やさない。
      if (surfaceKind == 1 || surfaceKind == 3) {
        float mud = smoothstep(0.1, 0.7, txA.b) * uBattleGrime;
        float splash = smoothstep(0.7, 0.92, txA.r) * (1.0 - smoothstep(0.4, 0.9, vObjP.y)) * uBattleGrime;
        float scuff = smoothstep(0.75, 0.95, txA.r) * uBattleGrime * (1.0 - splash);
        baseC = mix(baseC, vec3(0.1, 0.078, 0.055), clamp(mud * 0.45 + splash * 0.3, 0.0, 0.65));
        baseC = mix(baseC, vec3(0.24, 0.17, 0.1), scuff * 0.28);
        dd = clamp(dd + mud * 0.35 + splash * 0.25, 0.0, 1.0);
      }
      diffuseColor.rgb *= baseC;`)
    .replace('#include <specularmap_fragment>', `#include <specularmap_fragment>
      // 陣笠の黒漆（軽い光の材質）：鈍い艶を少し強く。擦れ（絵の赤）と泥の所は照らない
      if (vMapUv.x > 0.374 && vMapUv.x < 0.5005 && vMapUv.y > 0.1245 && vMapUv.y < 0.1885) specularStrength *= mix(2.6, 0.6, clamp(txA.r + txA.b * dirtA, 0.0, 1.0));`)
    // 軽い光の材質（携帯の「低」）の照りは灰一色で、茶・錆地・朱の胴と笠が日の下でどれも灰に褪せた（11/1）。照りに地の色みを半分ほど乗せる（黒漆は色みが無いので変わらない）
    .replace('#include <lights_phong_fragment>', `#include <lights_phong_fragment>
      material.specularColor *= mix(vec3(1.0), diffuseColor.rgb / max(max(diffuseColor.r, diffuseColor.g), max(diffuseColor.b, 1e-3)), 0.6);`)
    .replace('#include <roughnessmap_fragment>', `
      float roughnessFactor = mix(mkRough(mkA), mkRough(mkB), txA.r);
      roughnessFactor = mix(roughnessFactor, 0.97, dd * 0.7);
      // 濡れた布・藁は繊維の粗さを保ち、肌・漆・鉄の照りと分ける。
      // 威糸との境も、既存の素材の混ぜ方へ合わせる。
      float wetA = mkA == 0 || mkA == 6 ? 0.12 : mkA == 2 ? 0.18 : 0.4;
      float wetB = mkB == 0 || mkB == 6 ? 0.12 : mkB == 2 ? 0.18 : 0.4;
      // 泥の付いた札は粗さを残し、洗われた鉄と漆だけに雨空の照りを返す。
      float wetFinish = mix(wetA, wetB, txA.r) * (1.0 - dd * 0.75);
      roughnessFactor *= 1.0 - uWet * wetFinish;`)
    .replace('#include <metalnessmap_fragment>', `
      float metalnessFactor = mix(mkMetal(mkA), mkMetal(mkB), txA.r) * (1.0 - dd);`)
    // 使い込んだ道具の手触り（人と装備を「塗った板」に見せない）：
    // ・上を向いた面（笠・兜の鉢・肩・胴の上）に土埃が積もり、艶が消える
    // ・漆は二層：下地の荒れた照りの上に、擦れていない所だけ鋭い照り。擦れた所は艶が鈍る
    // ・鉄は所々に赤い錆、布は大きな色むら
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      #ifdef UNIT_HQ
      {
        int mk = txA.r > 0.5 ? mkB : mkA;
        vec3 upV = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
        float upN = dot(normal, upV);
        float nz = uVn(vObjP * 11.0), nz2 = uVn(vObjP * 43.0 + 5.0);
        float dust = smoothstep(0.5, 0.95, upN) * smoothstep(0.3, 0.8, nz) * (0.25 + dirtA * 0.5) * (1.0 - uWet);
        if (mk == 7) dust = 0.0;
        if (mk == 1) {
          float worn = smoothstep(0.45, 0.8, nz2) * 0.6 + dd;
          // 雨の艶をここで上書きしない。泥と擦れの所だけ鈍くする。
          roughnessFactor = mix(0.3 * (1.0 - uWet * 0.4), 0.78, clamp(worn, 0.0, 1.0));
          float scratch = smoothstep(0.82, 0.98, txA.g) * (0.35 + uBattleGrime * 0.4);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.13, 0.095), scratch * 0.22);
          roughnessFactor = mix(roughnessFactor, 0.7, smoothstep(0.3, 0.85, upN) * 0.6 * (1.0 - uWet));
          // 陣笠（絵の kasa の欄）：上を向いた面でも黒漆の鈍い艶を残す。擦れと泥の所だけ曇る
          float kasaR = step(0.374, vMapUv.x) * step(vMapUv.x, 0.5005) * step(0.1245, vMapUv.y) * step(vMapUv.y, 0.1885);
          if (kasaR > 0.5) {
            roughnessFactor = mix(0.3, 0.62, clamp(worn * 0.6 + dd, 0.0, 1.0)) * (1.0 - uWet * 0.3);
            diffuseColor.rgb *= 0.93 + 0.14 * nz2;
            dust *= 0.45;
          }
        } else if (mk == 3) {
          float rust = smoothstep(0.6, 0.85, uVn(vObjP * 17.0 + 11.0)) * (0.4 + dirtA * 0.6);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.085, 0.035), rust * 0.7);
          metalnessFactor *= 1.0 - rust * 0.8; roughnessFactor = mix(roughnessFactor, 0.9, rust);
          // 鉄肌の磨かれた所と荒れた所で照りを分ける。既存の斑を再利用する。
          roughnessFactor = clamp(roughnessFactor + (nz2 - 0.5) * 0.18, 0.32, 0.92);
        } else if (mk == 2) {
          // 肌は漆の鋭い艶と分け、既存の斑で日焼け・汗・汚れの鈍い反射にする。
          roughnessFactor = mix(0.67, 0.5, nz2) * (1.0 - uWet * 0.12);
          diffuseColor.rgb *= vec3(1.02, 0.98, 0.94) * (0.94 + nz * 0.1);
        } else if (mk == 0) {
          diffuseColor.rgb *= 0.88 + nz * 0.24;
          // 布の縦のしわ（重さで垂れる襞）：谷を暗く、法線を傾けて光で凹凸を見せる（板に見せない）
          float fo = smoothstep(0.2, 0.8, uVn(vObjP * vec3(34.0, 3.5, 34.0)));
          diffuseColor.rgb *= 0.84 + fo * 0.22;
          float hB = fo * 0.007;
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
          vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
          float fdet = dot(sx, r1) * faceDirection;
          normal = normalize(abs(fdet) * normal - sign(fdet) * (dFdx(hB) * r1 + dFdy(hB) * r2));
        }
        // 近く（カメラから 10m 内）の鉄と金だけ：細い擦り傷の光る筋・点の錆・金の曇り（窪みほど黒ずみ、擦れた所は磨かれて照る）
        float nearM = (mk == 3 || mk == 4) ? 1.0 - smoothstep(6.0, 10.0, length(vViewPosition)) : 0.0;
        if (nearM > 0.0) {
          float scr = max(smoothstep(0.86, 0.97, uVn(vObjP * vec3(260.0, 260.0, 18.0) + 3.0)), smoothstep(0.88, 0.98, uVn(vObjP * vec3(24.0, 300.0, 300.0) + 9.0))) * nearM;
          float pit = smoothstep(0.74, 0.9, uVn(vObjP * 150.0 + 7.0)) * nearM;
          if (mk == 3) {
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.7 + 0.04, scr * 0.4);
            roughnessFactor = mix(roughnessFactor, 0.2, scr * 0.6);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.17, 0.065, 0.025), pit * 0.5);
            roughnessFactor = mix(roughnessFactor, 0.95, pit * 0.7); metalnessFactor *= 1.0 - pit * 0.6;
          } else {
            float tarn = clamp(smoothstep(0.55, 0.15, txA.g) * 0.5 + pit * 0.45, 0.0, 1.0) * nearM;
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.42, 0.34, 0.22), tarn);
            roughnessFactor = mix(roughnessFactor, 0.6, tarn * 0.7);
            roughnessFactor = mix(roughnessFactor, 0.1, scr * 0.5);
          }
        }
        // 金具の打ち出し・槌目のゆるい凹凸（近くだけ）：平らな前立が一様な色の板に映らないよう、面の向きを揺らす
        if (mk == 4 && nearM > 0.0) {
          float gh = (uVn(vObjP * 24.0 + 5.0) * 0.8 + uVn(vObjP * 70.0 + 9.0) * 0.2) * 0.0007 * nearM;
          vec3 gsx = dFdx(-vViewPosition), gsy = dFdy(-vViewPosition);
          vec3 g1 = cross(gsy, normal), g2 = cross(normal, gsx);
          float gdt = dot(gsx, g1) * faceDirection;
          normal = normalize(abs(gdt) * normal - sign(gdt) * (dFdx(gh) * g1 + dFdy(gh) * g2));
        }
        if (mk == 1) dust *= 0.6;
        // 土埃は土の色（灰の埃は笠と肩を一様な灰に褪せさせた。11/1）
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.19, 0.15, 0.105) * (0.8 + 0.4 * nz2), dust * 0.35);
        roughnessFactor = mix(roughnessFactor, 0.9, dust * 0.9);
        metalnessFactor *= 1.0 - dust * 0.7;
      }
      #endif`)
    // 漆と鉄は、空の映り込みが面いっぱいに広がると灰色の板に見えるので、映り込みを抑えて黒を深くする（日の照りは鋭いまま）
    .replace('#include <aomap_fragment>', unitFill('uNightContour', 'uNightFocus'))
    // 共通の材質で輪郭の陰を強める。形や描画回数は増やさない。
    .replace('#include <opaque_fragment>', `
      float bodyEdge = 1.0 - abs(dot(normal, normalize(vViewPosition)));
      outgoingLight *= 1.0 - 0.24 * bodyEdge * bodyEdge;
      #include <opaque_fragment>`)
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { int mkS = txA.r > 0.5 ? mkB : mkA; if (mkS == 1 || mkS == 3) {
          // 漆の黒い面と鉄の鈍い照りを分ける。空の映り込みで一様な灰色へ戻さない。
          reflectedLight.indirectSpecular *= min(1.0, mix(mkS == 1 ? 0.22 : 0.58, mkS == 1 ? 0.42 : 0.78, uWet) * uLacEnv);
          // 小札と重なりの暗部だけ環境光を遮る。日の当たる面の色は保つ。
          reflectedLight.indirectDiffuse *= mix(mkS == 1 ? 0.54 : 0.72, 1.0, smoothstep(0.2, 0.52, txA.g));
        }
        // 上を向いた漆（陣笠の上面・兜の鉢）は空を丸ごと映して薄紫に浮くので、映り込みをさらに削る
        // 金と鉄：映る景色の明暗（上の空・地平の光る帯・下の暗い地面）で濃淡を出す。一様な空を映すと塗った黄色の板に見える
        if (mkS == 4 || mkS == 3) {
          vec3 uRw = (vec4(reflect(-normalize(vViewPosition), normal), 0.0) * viewMatrix).xyz;
          reflectedLight.indirectSpecular *= mix(0.2, 1.25, smoothstep(-0.08, 0.3, uRw.y)) + 0.8 * exp(-pow((uRw.y - 0.06) / 0.07, 2.0));
        }
        if (mkS == 1 && uLacEnv < 1.5) { float upS = dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)); reflectedLight.indirectSpecular *= mix(1.0, mix(0.35, 0.6, uWet), smoothstep(0.2, 0.8, upS)); }
        // 11/19 imac/look-cavalry：朱漆（赤備え）の照り。赤い漆の、擦れていない所だけ：面の傾く縁に空の映り込みを戻し、日の光を細く鋭く走らせる
        //   （手本＝彦根城博物館「朱漆塗仏二枚胴具足」井伊直政所用。docs/cavalry_look_1119.md）。黒漆・鉄・布は前のまま
        if (mkS == 1) {
          float shuS = smoothstep(0.1, 0.3, diffuseColor.r - max(diffuseColor.g, diffuseColor.b)) * smoothstep(0.62, 0.34, roughnessFactor);
          if (shuS > 0.0) {
            vec3 vdS = normalize(vViewPosition);
            float frS = pow(1.0 - clamp(dot(normal, vdS), 0.0, 1.0), 3.0);
            reflectedLight.indirectSpecular *= 1.0 + shuS * (0.9 + 1.6 * frS);
            #if NUM_DIR_LIGHTS > 0
            vec3 hS = normalize(directLight.direction + vdS);
            float nhS = clamp(dot(normal, hS), 0.0, 1.0), nlS = clamp(dot(normal, directLight.direction), 0.0, 1.0);
            reflectedLight.directSpecular += directLight.color * nlS * shuS * (pow(nhS, 130.0) * 0.36 + pow(nhS, 26.0) * 0.05 * vec3(1.0, 0.5, 0.4));
            #endif
          }
        } }`);
  unitFireMetal(sh);
};
// 軽い兵をまとめて描く InstancedMesh 用の兵の材質（MAT と同じ中身・同じ defines）。
//   同じ材質を一人ずつの形と InstancedMesh の両方に使うと、描くたびにシェーダーを選び直す手間が掛かる（毎コマ百回以上）ので分ける
// 小札の写真（画像生成、assets/tex/kozane.jpg）を、毛引威・素懸威の段の絵へ重ねる（読み終わった時に一度だけ。材質は作り直さない）
//   毛引：札の明るさ（緑）も糸の所（赤：青みの強い所）も写真から。素懸：糸の列は今の絵のまま、札の明るさだけ写真に寄せる（擦れ・傷・札ごとの照りのむら）
//   写真の一段（画像の 1/4 の高さ）を絵の一段（64px）に、札の幅を 16px に合わせて並べる。凹凸の絵（ATLAS_N）も同じ所だけ作り直す
// 毛引・素懸は、美術館の本物の具足の写真（kebiki_cc0・sugake_cc0：上が明るさ・下が糸の所の三段）があれば、それを八段に並べて使う。糸の色は頂点の色（武将ごとの威）のまま
let kozaneDone = false;
export function patchKozane(img, kb, sb) {
  if (kozaneDone || !MAT.map || !ATLAS_N || !img || !img.width) return;
  kozaneDone = true;
  const iw = img.width, ih = img.height;
  const pc = document.createElement('canvas'); pc.width = iw; pc.height = ih;
  const pg = pc.getContext('2d', { willReadFrequently: true }); pg.drawImage(img, 0, 0);
  const P0 = pg.getImageData(0, 0, iw, ih).data;
  // 明るさの幅（5%〜95%）で揃える
  const hist = new Uint32Array(256);
  for (let i = 0; i < iw * ih; i++) hist[(P0[i * 4] * 0.3 + P0[i * 4 + 1] * 0.59 + P0[i * 4 + 2] * 0.11) | 0]++;
  const pct = (q) => { let s = 0; for (let v = 0; v < 256; v++) { s += hist[v]; if (s >= q * iw * ih) return v; } return 255; };
  const lo = pct(0.05), hi = Math.max(lo + 10, pct(0.95));
  const sx = (16 * 22) / iw, sy = 64 / (ih / 4), oy = Math.round(ih * 0.05);   // 札は横に二十二枚。写真の段は上から 5% の所で始まる
  const src = (x, y) => { const u = Math.floor((x / sx)) % iw, v = (Math.floor(y / sy) + oy) % ih; return (v * iw + u) * 4; };
  const cv = MAT.map.image, ctx = cv.getContext('2d', { willReadFrequently: true });
  for (const [name, dense] of [['kebiki', true], ['sugake', false]]) {
    const [x0, y0, w, h] = REG[name];
    const im = ctx.getImageData(x0, y0, w, h), d = im.data;
    const ph = dense ? kb : sb;
    if (ph && ph.width) {
      const kc = document.createElement('canvas'); kc.width = w; kc.height = 384;
      const kg = kc.getContext('2d', { willReadFrequently: true }); kg.drawImage(ph, 0, 0, w, 384);
      const K = kg.getImageData(0, 0, w, 384).data;
      // 三段を八段へ。左右を返した段を混ぜ、同じ段が続いて見えないようにする
      const order = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 0], [0, 0], [1, 1]];
      for (let y = 0; y < h; y++) {
        const [row, flip] = order[Math.min(7, y >> 6)], sy0 = row * 64 + (y & 63);
        for (let x = 0; x < w; x++) {
          const sx0 = flip ? w - 1 - x : x, o = (y * w + x) * 4;
          d[o] = K[((sy0 + 192) * w + sx0) * 4]; d[o + 1] = K[(sy0 * w + sx0) * 4];
        }
      }
    } else
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4, s = src(x, y);
      const r = P0[s], g = P0[s + 1], b = P0[s + 2];
      const l = r * 0.3 + g * 0.59 + b * 0.11;
      const gp = Math.max(40, Math.min(255, 70 + (l - lo) / (hi - lo) * 185));
      if (dense) {
        const lace = b - Math.max(r, g) > 12 ? 1 : 0;   // 紺の糸は青みが強い
        d[o] = lace ? 255 : 0;
        d[o + 1] = lace ? Math.min(255, gp * 1.05 + 30) : gp;
      } else if (d[o] < 128) d[o + 1] = Math.round(d[o + 1] * 0.4 + gp * 0.6);
    }
    ctx.putImageData(im, x0, y0);
    // 凹凸の絵：明るさの傾きから（makeAtlas の甲冑の模様と同じ強さ）
    const nctx = ATLAS_N.image.getContext('2d', { willReadFrequently: true });
    const nd = nctx.getImageData(x0, y0, w, h), n = nd.data;
    const G = (x, y) => d[(Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))) * 4 + 1] / 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = 3.2, hx = G(x + 1, y) - G(x - 1, y), hy = G(x, y + 1) - G(x, y - 1);
      let nx = -hx * k, ny = hy * k, nz = 1; const L = Math.hypot(nx, ny, nz); nx /= L; ny /= L; nz /= L;
      const o = (y * w + x) * 4; n[o] = (nx * 0.5 + 0.5) * 255; n[o + 1] = (ny * 0.5 + 0.5) * 255; n[o + 2] = (nz * 0.5 + 0.5) * 255; n[o + 3] = 255;
    }
    nctx.putImageData(nd, x0, y0);
  }
  // 札を描き足したら甲冑の絵はもう描き直さない：iPhone（astc_rt）は canvas を返してよい（2048×1024 ×2 ＝ 16MB の IOSurface）
  MAT.map.userData.astcStatic = true; ATLAS_N.userData.astcStatic = true;
  MAT.map.needsUpdate = true; ATLAS_N.needsUpdate = true;
}
// 12/28 立身 4・5番（?r45texup=1・k1326_mem.js が読む）：描き終えた甲冑の絵二枚（色・凹凸）。場の兵が K2 の具足の戦では送られずに ASTC の中身を JS に持つ
export function r45staticTex() { return kozaneDone ? [MAT.map, ATLAS_N] : []; }
export const MAT_I = MAT.clone();
MAT_I.defines = MAT.defines; MAT_I.onBeforeCompile = MAT.onBeforeCompile;
// 画質「低」：色の表から頂点色を引く束用の材質（unit_pal.js）。instanceColor.x が表の行、pslot が行の中の列
export const PAL_U = { value: null };
export const MAT_P = MAT.clone();
MAT_P.defines = MAT.defines;
MAT_P.onBeforeCompile = (sh) => {
  MAT.onBeforeCompile(sh);
  sh.uniforms.uPal = PAL_U;
  sh.vertexShader = 'attribute float pslot;\nuniform sampler2D uPal;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n { ivec2 pc = ivec2(int(pslot + 0.5) * 2, int(instanceColor.x + 0.5)); vColor = texelFetch(uPal, pc, 0).rgb; vCol2 = texelFetch(uPal, pc + ivec2(1, 0), 0).rgb; }');
};
// 上限つきの表（古い物から手放す）：部品の形の表は兵ごとに違う鍵（個体の肌・小袖の色・傷）で増え続け、
//   桶狭間で 1 分に 1400 個・80MB（GPU へは送らない中間の形）が溜まって iPhone の WebContent を 2GB まで押していた（10/19）。
//   使っている形は mesh が持っているので、表から外しても消えない（同じ鍵をまた頼まれた時に作り直すだけ）
export class LruMap extends Map {
  constructor(maxN = 2000, maxMB = 0, trackRefs = false) { super(); this.maxN = maxN; this.maxBytes = maxMB * 1048576; this.bytes = 0; this.sizes = this.maxBytes ? new Map() : null; this.refs = trackRefs ? new WeakMap() : null; }
  static attrBytes(a) {
    const r = a && (a._gpuRef || a._poolRef);
    if (r) return r.len * r.ctor.BYTES_PER_ELEMENT;
    return a && a.array ? a.array.byteLength : 0;
  }
  static bytesOf(v) {
    if (!v || typeof v !== 'object') return 0;
    // 11/18 K365：手放した配列（GPU の形 _gpuRef・束の写し _poolRef）は array に触ると読み戻すので、覚えた長さで数える
    if (v.isBufferGeometry) { let n = 0; for (const k in v.attributes) n += LruMap.attrBytes(v.attributes[k]); if (v.index) n += LruMap.attrBytes(v.index); return n; }
    return 0;
  }
  // 11/17 K365：上限で表から外した形も、まだ兵が使っていれば弱い参照で拾い直す（同じ形を作り直して二つ持たない。天王寺で作った形の六割が作り直しだった）。?nogcweak で前のまま
  get(k) {
    if (!super.has(k)) { const r = this.weak && this.weak.get(k), v = r && r.deref(); if (!v) { if (r) this.weak.delete(k); return undefined; } this.weak.delete(k); this.reused = (this.reused || 0) + 1; this.set(k, v); return v; }
    const v = super.get(k); super.delete(k); super.set(k, v); return v;
  }
  has(k) { if (super.has(k)) return true; const r = this.weak && this.weak.get(k); return !!(r && r.deref()); }
  set(k, v) {
    if (super.has(k)) this.delete(k);
    super.set(k, v);
    if (this.refs && v && v.isBufferGeometry) this.refs.set(v, (this.refs.get(v) || 0) + 1);
    if (v && v.isBufferGeometry && v.userData) v.userData.ck = k;   // 作り直す時に表から外す鍵（dropLazyGeo）
    if (this.sizes) { const b = LruMap.bytesOf(v); this.sizes.set(k, b); this.bytes += b; }
    while (this.size > this.maxN || (this.maxBytes && this.bytes > this.maxBytes && this.size > 1)) { const old = this.keys().next().value; if (this.weak) { const ov = super.get(old); if (ov && typeof ov === 'object') this.weak.set(old, new WeakRef(ov)); } this.delete(old); }
    // K738 手2（11/30 stall_kick 係 Mac）：弱い参照の表は get で外れた時しか消えず、死んだ参照と鍵の字が続けて遊ぶほど溜まった（5戦で 4164 件・鍵 67万字）。上限を越えたら死んだ物だけ掃く
    if (this.weak && this.weak.size > (this.wcap || this.maxN)) { for (const [wk, r] of this.weak) if (!r.deref()) this.weak.delete(wk); this.wcap = Math.max(this.maxN, this.weak.size * 2); }
    return this;
  }
  delete(k) { if (this.refs) { const v = super.get(k); if (v && v.isBufferGeometry) { const n = this.refs.get(v) - 1; if (n) this.refs.set(v, n); else this.refs.delete(v); } } if (this.sizes && this.sizes.has(k)) { this.bytes -= this.sizes.get(k); this.sizes.delete(k); } return super.delete(k); }
  clear() { super.clear(); if (this.weak) this.weak.clear(); if (this.refs) this.refs = new WeakMap(); if (this.sizes) this.sizes.clear(); this.bytes = 0; }
}
// 12/02 K564：iPhone（MEM_TIGHT）は作り直し用の置き場を初めから 32MB に（場面に無い作りかけの形が置き場ごとに数MB〜十数MB・計約60MB 残っていた）。古い物から外す
const geoCache = new LruMap(2400, MEM_TIGHT ? 32 : 48, true);
if (typeof WeakRef === 'function' && !(typeof location !== 'undefined' && /[?&]nogcweak\b/.test(location.search))) geoCache.weak = new Map();
if (typeof window !== 'undefined') window.__geoCache = geoCache;
// 12/01 K564 記憶の見張り（mem_guard.js）：天井の手前では形の置き場の枠（48MB）を 24MB・12MB へ狭め、古い形から外す（外した形はまだ兵が使っていれば弱い参照で拾い直す。
//   誰も使っていなければ GPU の掃除（gpu_gc）が場面に無い形として返す）。iPhone 見なしの設楽原で場面に無い置き場の形（ORPH|ck）が 21→111 個と伸びていた
const GEO_CACHE_MB = geoCache.maxBytes;
export function shapeCacheBytes() { return geoCache.bytes; }
export function shrinkShapeCache(level) {
  const cap = level >= 2 ? GEO_CACHE_MB / 4 : GEO_CACHE_MB / 2, b0 = geoCache.bytes;
  geoCache.maxBytes = cap;
  while (geoCache.size > 1 && geoCache.bytes > cap) { const old = geoCache.keys().next().value; const ov = Map.prototype.get.call(geoCache, old); if (geoCache.weak && ov && typeof ov === 'object') geoCache.weak.set(old, new WeakRef(ov)); geoCache.delete(old); }
  return Math.max(0, b0 - geoCache.bytes);
}   // 重さの測り（K365・thickness.mjs の gc）：形の置き場の数・大きさ・拾い直しの数
{ const clear0 = geoCache.clear.bind(geoCache); geoCache.clear = () => { unitShapes.clear(); clear0(); }; }
// 兵の細かい形（体・頭）は、近くで描く時しか要らないのに全員分の CPU の配列を戦の間ずっと持っていた（森部 858 個・98MB。10/20）。
//   iPhone では、しばらく描かれない形の配列を手放し、要る時に同じ鍵で作り直す（lazyGeo で作り方を覚えておく。見た目は同じ）
export const LAZY_STAT = { dropped: 0, restored: 0, bytes: 0, arraysDropped: 0, arraysMade: 0, temporaryDisposed: 0 };
export function lazyGeo(g, make) { if (g && g.isBufferGeometry) g._make = make; return g; }
export function dropLazyGeo(g) {
  // 一度戻した形は再び捨てない。隠れるたびに同じ配列を作る循環を止める。
  //   ただし作り直しの軽い形（userData.lazyAgain：近い馬の細かい形の色）は、戻した後もまた手放せる（巡回が二倍の待ちで呼ぶ）
  if (!g || !g._make || g._lazy || (g._lazyRestored && !g.userData.lazyAgain)) return false;
  // 別名の数は表の出し入れ時に数える。兵ごとに最大2400件を探す処理と、その途中の配列作成を避ける。
  const refs = geoCache.refs.get(g) || 0;
  if (refs > 1 || (refs && Map.prototype.get.call(geoCache, g.userData.ck) !== g)) return false;
  // 同じ形の兵どうしで共有している配列（unitShapes の _unitShared：位置・法線・uv・index）は残し、兵ごとの色などの配列だけ手放す
  //   （共有の配列は 10MB ほどで、描かれない形の配列 60MB 強の大半は共有していない方だった。10/21 引き算）
  // 同じ属性を二つの名で持つ形（馬の color と col2）は一度だけ手放す（二度目に array を読むと、手放した直後に作り直していた）
  const attrs = []; for (const k in g.attributes) { const a = g.attributes[k]; if (!a._unitShared && !attrs.includes(a)) attrs.push(a); } if (g.index && !g.index._unitShared && !attrs.includes(g.index)) attrs.push(g.index);
  if (!attrs.length) return false;
  for (const a of attrs) { const d = Object.getOwnPropertyDescriptor(a, 'array'); if (!d || d.get || !a.array) return false; }   // GPU に任せている物は触らない
  g._lazy = true;
  for (const a of attrs) {
    LAZY_STAT.arraysDropped++;
    a._lazyDropped = true;
    LAZY_STAT.bytes += a.array.byteLength; a._lazyCtor = a.array.constructor; a._lazyBytes = a.array.byteLength;
    a._lazyGeo = g;   // K481 cloud-28：読み手は共通の関数（LAZY_ARRAY）。閉じた関数だと形の表に最初の形が残った
    Object.defineProperty(a, 'array', LAZY_ARRAY);
  }
  LAZY_STAT.dropped++;
  return true;
}
const LAZY_ARRAY = {
  configurable: true, enumerable: true,
  get() { restoreLazy(this._lazyGeo); return this.array; },
  set(v) { Object.defineProperty(this, 'array', { value: v, writable: true, configurable: true, enumerable: true }); },
};
function restoreLazy(g) {
  g._lazy = false; g._lazyRestored = true; LAZY_STAT.restored++;
  // 先に取り出し口（getter）を外して空の配列にしておく（作り直しの途中で共有の属性を読んでも、ここへ戻って回らない）
  const own = []; for (const k in g.attributes) own.push(g.attributes[k]); if (g.index) own.push(g.index);
  //   外すのは自分が手放した配列だけ。共有の配列（_unitShared）の取り出し口は GPU から読み戻す口（main.js の gpuOnly）で、
  //   ここで空にすると同じ形の兵全員の位置が 0 個になり、倒れた形の写しの囲みが NaN になっていた（森部 10/25）
  for (const a of own) { const d = Object.getOwnPropertyDescriptor(a, 'array'); if (d && d.get && a._lazyDropped) Object.defineProperty(a, 'array', { value: new (a._lazyCtor || Float32Array)(0), writable: true, configurable: true, enumerable: true }); }
  const ck = g.userData && g.userData.ck;
  if (ck != null && geoCache.get(ck) === g) geoCache.delete(ck);   // 表の同じ物を返されないよう外してから作り直す
  let g2 = null;
  // 12/12 F21（?f21lodlazy）：その旗の巡回で手放した形の作り直しは、形の札（uuid）が戦の乱数を引かない別の列で（手放さない時は作り直しも無い＝旗の入切で戦の乱数は同じ）
  const R0 = Math.random; if (g._f21lod) { let x = 0x6a3d; Math.random = () => ((x = (Math.imul(x, 1103515245) + 12345) >>> 0) / 4294967296); }
  try { g2 = g._make(); } catch (e) { g2 = null; } finally { Math.random = R0; }
  if (g2 === g) g2 = null;
  // 属性を替える前に、古い属性を参照している描画側のバッファを返す。
  let resized = false;
  for (const k of [...Object.keys(g.attributes), 'index']) {
    const a = k === 'index' ? g.index : g.attributes[k], b = k === 'index' ? g2?.index : g2?.attributes[k];
    if (a?._lazyDropped && b?.array && (b.array.byteLength !== a._lazyBytes || b.array.constructor !== a._lazyCtor)) resized = true;
  }
  if (resized) g.dispose();
  // 作り直した配列の大きさ（や型）が元と違う時は、同じ属性に入れ替えると three が「大きさが違う」と投げて毎コマ止まる（墨俣 10/20 実機）。
  //   その時は属性ごと新しくして（three が新しい buffer を作る）、前の属性は捨てる
  const take = (a, b, k, isIndex) => {
    if (!a._lazyDropped) return;   // 共有の配列は手放していないので触らない
    a._lazyDropped = false;
    if (b === a) return;
    const arr = b && b.array ? b.array : new (a._lazyCtor || Float32Array)(0);
    LAZY_STAT.arraysMade++;
    LAZY_STAT.bytes -= a._lazyBytes || 0;
    // 今実行中の取り出し口も、新しい配列を返せるようにする。
    a.array = arr;
    if (a._lazyBytes !== undefined && (arr.byteLength !== a._lazyBytes || arr.constructor !== a._lazyCtor)) {
      LAZY_STAT.resized = (LAZY_STAT.resized || 0) + 1;
      const na = new THREE.BufferAttribute(arr, a.itemSize, a.normalized);
      if (isIndex) g.setIndex(na); else g.setAttribute(k, na);
      return;
    }
    a.needsUpdate = true;
  };
  for (const k in g.attributes) take(g.attributes[k], g2 && g2.attributes[k], k, false);
  if (g.index) take(g.index, g2 && g2.index, 'index', true);
  if (g2) { g2.dispose?.(); LAZY_STAT.temporaryDisposed++; }
  if (ck != null) geoCache.set(ck, g);   // 表はこの形（作り直した物は配列を渡して捨てる）
}
const flagMatCache = new Map();
const flagGeo = new THREE.PlaneGeometry(0.36, 0.72, 8, 8);   // はためくよう細かく割る
flagGeo.translate(0.18, 0, 0);
// なびきは止めた（kaito 10/24）。止まった布も板に見えないよう、竿と上の横手から垂れた不揃いな縦の襞と、裾の重い垂れを形に焼く
{
  // 襞の深さは幅の約18％（前は9％で、近くの指物や旗持ちの幟が板に見えた。置き幟は約25％）。布全体もゆるく孕む。
  // 谷の陰の濃さは形の属性に持たせず、旗の材質が位置と uv から読む（units_flags.js）。属性を足すと、戦ごとに乳の輪などを
  // 布の形へ合わせる時（mergeGeometries）に属性の組が合わず形が null になり、倒れた兵の旗で落ちた（高遠）。
  const p = flagGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), fx = x / 0.36, fy = (0.36 - y) / 0.72;
    const k = Math.min(1, fx * 1.4) * (0.35 + fy * 0.65);
    const f = (Math.sin(x * 24 + y * 3) * 0.036 + Math.sin(x * 41 + 1.3 - y * 5) * 0.013) * k;
    p.setZ(i, f + 0.022 * Math.sin(fx * Math.PI * 0.9) * (0.3 + fy * 0.7));
    p.setY(i, y - fx * fx * fy * 0.018);
  }
  flagGeo.computeVertexNormals();
}
flagGeo.userData.unitFlag = true;
// 敵の旗は先が二つに分かれ、味方の四角旗と色なしでも見分けられる。
const enemyFlagGeo = flagGeo.clone();
const enemyFlagPos = enemyFlagGeo.attributes.position;
for (let i = 0; i < enemyFlagPos.count; i++) {
  const x = enemyFlagPos.getX(i), y = enemyFlagPos.getY(i);
  enemyFlagPos.setX(i, x * (1 - .7 * (1 - Math.abs(y) / .36)));
}
enemyFlagGeo.computeVertexNormals();
export { enemyFlagGeo };

// 部品に色・素材・模様の場所を持たせる
// o：mk 素材、c2 二つめの色、mk2 二つめの素材、reg 模様の場所、ru/rv 模様のどこを使うか、flipV 上下を返す、dirt 汚れ
let DIRT = 0.4;
// 色々威の境で三角形を分ける。頂点色だけ替えると紫と紅が面の途中で混ざる。
// 支度中だけ作り、出来た形は従来どおり保管・結合して共通材質で描く。
function laceBandGeometry(geo, bands) {
  const attrs = Object.entries(geo.attributes), output = attrs.map(() => []);
  const position = attrs.findIndex(([name]) => name === 'position');
  const index = geo.index, count = index ? index.count : geo.attributes.position.count;
  const clip = (poly, y, below) => {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const ay = a[position][1], by = b[position][1];
      const insideA = below ? ay <= y : ay >= y, insideB = below ? by <= y : by >= y;
      if (insideA) out.push(a);
      if (insideA !== insideB) {
        const t = (y - ay) / (by - ay);
        out.push(a.map((values, k) => values.map((v, c) => v + (b[k][c] - v) * t)));
      }
    }
    return out;
  };
  for (let i = 0; i < count; i += 3) {
    const triangle = [];
    for (let j = 0; j < 3; j++) {
      const id = index ? index.getX(i + j) : i + j;
      triangle.push(attrs.map(([, a]) => Array.from({ length: a.itemSize }, (_, c) => a.array[id * a.itemSize + c])));
    }
    let bottom = -Infinity;
    for (const [top] of bands) {
      let poly = triangle;
      if (Number.isFinite(bottom)) poly = clip(poly, bottom, false);
      if (Number.isFinite(top)) poly = clip(poly, top, true);
      for (let j = 1; j + 1 < poly.length; j++)
        for (const vertex of [poly[0], poly[j], poly[j + 1]])
          for (let k = 0; k < attrs.length; k++) output[k].push(...vertex[k]);
      bottom = top;
    }
  }
  const g = new THREE.BufferGeometry();
  for (let k = 0; k < attrs.length; k++) g.setAttribute(attrs[k][0], new THREE.Float32BufferAttribute(output[k], attrs[k][1].itemSize));
  geo.dispose();
  return g;
}
function P(geo, hex, o = {}) {
  const g = o.c2Bands ? laceBandGeometry(geo, o.c2Bands) : geo;
  const n = g.attributes.position.count;
  const kind = o.mk ?? (GOLDS.has(hex) ? MK.gold : IRONS.has(hex) ? MK.iron : WOODS.has(hex) ? MK.wood : SKINS.has(hex) ? MK.skin : MK.cloth);
  const k2 = o.mk2 ?? kind;
  g.setAttribute('mtl', new THREE.BufferAttribute(new Float32Array(n).fill(kind + k2 * 8 + Math.min(1, o.dirt ?? DIRT) * 0.9), 1));
  const c = new THREE.Color(hex), c2 = new THREE.Color(o.c2 ?? hex);
  const a = new Float32Array(n * 3), b = new Float32Array(n * 3);
  // 札の折り返しの裏へ接触影を焼き込む。共有形を作る時だけ計算し、布と肌の明るさは保つ。
  const edge = (kind === MK.lac || kind === MK.iron) && g.attributes.normal;
  for (let i = 0; i < n; i++) {
    const shade = edge ? 1 - Math.max(0, -edge.getY(i)) * .22 : 1;
    a[i * 3] = c.r * shade; a[i * 3 + 1] = c.g * shade; a[i * 3 + 2] = c.b * shade;
    b[i * 3] = c2.r * shade; b[i * 3 + 1] = c2.g * shade; b[i * 3 + 2] = c2.b * shade;
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.setAttribute('col2', new THREE.BufferAttribute(b, 3));
  // 色々威は形を作る時だけ糸の色を段ごとに塗る。材質と描く回数は増やさない。
  if (o.c2Bands) {
    const pos = g.attributes.position, colors = o.c2Bands.map(([top, hex]) => [top, new THREE.Color(hex)]);
    for (let i = 0; i < n; i += 3) {
      // 境の頂点は両色で分けてある。同じ三角形は同じ糸色にそろえる。
      const y = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3;
      const band = colors.find(([top]) => y <= top);
      if (band) for (let j = 0; j < 3; j++) g.attributes.col2.setXYZ(i + j, band[1].r, band[1].g, band[1].b);
    }
  }
  const uv = new Float32Array(n * 2);
  const src = g.attributes.uv;
  const reg = typeof o.reg === 'string' ? REG[o.reg] : o.reg;
  if (reg && src) {
    const [x, y, w, h] = reg;
    const u0 = (x + 1.5) / AW, u1 = (x + w - 1.5) / AW, v0 = 1 - (y + h - 1.5) / AH, v1 = 1 - (y + 1.5) / AH;
    const [ra, rb] = o.ru || [0, 1], [va, vb] = o.rv || [0, 1];
    for (let i = 0; i < n; i++) {
      let s = src.getX(i), t = src.getY(i);
      if (o.swap) { const q = s; s = t; t = q; }
      if (o.flipV) t = 1 - t;
      s = Math.min(1, Math.max(0, ra + (rb - ra) * s)); t = Math.min(1, Math.max(0, va + (vb - va) * t));
      uv[i * 2] = u0 + (u1 - u0) * s; uv[i * 2 + 1] = v0 + (v1 - v0) * t;
    }
  } else for (let i = 0; i < n; i++) { uv[i * 2] = PLAIN_UV[0]; uv[i * 2 + 1] = PLAIN_UV[1]; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
// 前からある書き方（armor＝小札の模様）
function paint(geo, hex, armor = false, mk) { return P(geo, hex, armor ? { mk: mk ?? MK.lac, reg: 'sugake', mk2: MK.cloth } : { mk }); }

function at(geo, x, y, z, rx = 0, ry = 0, rz = 0) {
  if (rx) geo.rotateX(rx);
  if (ry) geo.rotateY(ry);
  if (rz) geo.rotateZ(rz);
  geo.translate(x, y, z);
  return geo;
}
// 部品をまとめる（番号付きのまま合わせて、頂点を少なく保つ）
function merge(parts) {
  // K1345（12/23）：K697 の形に替えた部品の体の空の部品（k1345_buhin.js K1345_EMPTY・頂点0）は束ねない（長島の commandFigure で normal の無い形として束ね損ね、開戦で落ちた）
  if (parts.some((p) => !p.attributes.position?.count)) { parts = parts.filter((p) => p.attributes.position?.count); if (!parts.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([], 3)); return g; } }
  // 12/05 F02（K564 支度の山）：色（color・col2）を float に戻して束ね、また 8 bit に縮める往復が、支度の間の一時の配列で設楽原 30MB ほどあった。
  //   色は束ねた後の 8 bit の値を部品から直に詰める（float の部品は前と同じ丸め・8 bit の部品はそのまま写す＝出来る形の数は前と同じ）。?apx の oldmerge で前の通り
  if (!(typeof window !== 'undefined' && window.__apx?.oldmerge) && parts.length && parts.every((p) => p.attributes.color && p.attributes.col2 && p.attributes.color.itemSize === parts[0].attributes.color.itemSize && p.attributes.col2.itemSize === parts[0].attributes.col2.itemSize)) {
    const prox = parts.map((p) => { const q = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'mtl']) if (p.attributes[k]) q.setAttribute(k, p.attributes[k]);
      if (p.index) q.setIndex(p.index); else { const n = p.attributes.position.count, ix = new Uint32Array(n); for (let i = 0; i < n; i++) ix[i] = i; q.setIndex(new THREE.BufferAttribute(ix, 1)); } return q; });
    // 12/26 クラウド F73（?f73d15=1・既定は切）：兵ごとに違う鍵（肌・小袖の色）で同じ並びの形を作り直し、束ねて（mergeGeometries）から shareShape で
    //   「同じ形」と分かって位置・法線・uv・番号を捨てていた（d15 の支度で 376 種に 1308 回）。束ねる前の部品の並びの印で前に束ねた形を引き、
    //   束ねずにその共有の配列を使う（shareShape が渡す物と同じ配列・色は下で部品から詰める・mtl は写す＝出来る形は同じ）
    const pk = F73PM ? f73PartsKey(prox) : null, ph = pk && f73PmGet(pk);
    const g = ph ? f73PmMake(ph) : mergeGeometries(prox);
    if (g) {
      for (const name of ['color', 'col2']) {
        const is = parts[0].attributes[name].itemSize; let tot = 0; for (const p of parts) tot += p.attributes.position.count;
        const out = new Uint8Array(tot * is); let o = 0;
        for (const p of parts) { const a = p.attributes[name], src = a.array, n = p.attributes.position.count * is;
          if (a.normalized && src instanceof Uint8Array) out.set(src.subarray(0, n), o);
          else { const k = a.normalized ? (src instanceof Uint16Array ? 1 / 65535 : src instanceof Uint8Array ? 1 / 255 : 1) : 1; for (let i = 0; i < n; i++) out[o + i] = Math.round(Math.min(1, Math.max(0, src[i] * k)) * 255); }
          o += n; }
        g.setAttribute(name, new THREE.BufferAttribute(out, is, true));
      }
      if (!g.boundingBox) g.computeBoundingBox(); if (!g.boundingSphere) g.computeBoundingSphere();
      for (const k in g.attributes) g.attributes[k].gpuOnly = true; if (g.index) g.index.gpuOnly = true;
      if (ph) { UNIT_SHAPE_STAT.shared++; UNIT_SHAPE_STAT.f73pm = (UNIT_SHAPE_STAT.f73pm || 0) + 1; } else { shareShape(g); if (pk) f73PmPut(pk, g); }
    }
    return g;
  }
  for (const p of parts) {
    dequantize(p, 'color'); dequantize(p, 'col2');   // 一度まとめた形（8 bit の色）を部品にする時は float に戻す（型を揃える）
    if (!p.index) { const n = p.attributes.position.count; const ix = new Uint32Array(n); for (let i = 0; i < n; i++) ix[i] = i; p.setIndex(new THREE.BufferAttribute(ix, 1)); }
    for (const k of Object.keys(p.attributes)) if (!['position', 'normal', 'uv', 'color', 'col2', 'mtl'].includes(k)) p.deleteAttribute(k);
  }
  const g = mergeGeometries(parts);
  if (g) {
    // 色（color・col2）は 8 bit の正規化で持つ（見た目は同じで一頂点 60→44 byte。読む側は getX・setXYZ）。部品として束ね直す時は dequantize
    quantize8(g, 'color'); quantize8(g, 'col2');
    // 兵の形は GPU へ送った後に CPU の配列を手放してよい（main.js の gpuOnly。要る時は GPU から読み戻す）
    // 囲み（箱と球）は配列があるうちに作る。手放した後に視野の判定や影の箱で求めると、GPU から読み戻して待たせる（10/23）
    if (!g.boundingBox) g.computeBoundingBox(); if (!g.boundingSphere) g.computeBoundingSphere();
    for (const k in g.attributes) g.attributes[k].gpuOnly = true; if (g.index) g.index.gpuOnly = true;
    shareShape(g);
  }
  return g;
}
// 兵の形の「形」（position・normal・uv・index）を、同じ形の兵で共有する（色 color・col2・mtl だけ兵ごと）。
//   兵ごとの鍵（色・傷）で別の形になるので、同じ体格・同じ部品でも頂点の配列が兵の数だけ GPU と CPU に乗っていた
//   （森部の乱戦で送り済みの兵の形 1193 個・82MB。GPU process が 600MB を越えて WebContent ごと切られる。10/20）。
//   three は属性（BufferAttribute）ごとに一度だけ送るので、同じ属性を使い回せば GPU も一つ。中身の hash で見分ける
// 10/31 c_leak2：表は弱い参照で持つ（共有の元の位置の配列が覚え書きを持つ）。強く持つと、手放した兵の形の配列が戦の間ずっと残り、
//   姉川で 2 分に 3MB・設楽原でも同じだけ増え続けた。使う兵がいる間は配列が生きているので共有はそのまま
const unitShapes = new Map();
let unitShapeSets = 0;
const derefShape = (key) => { const r = unitShapes.get(key), e = r && r.deref(); if (r && !e) unitShapes.delete(key); return e; };
export const UNIT_SHAPE_STAT = { made: 0, shared: 0 };
function fnvRun(h, u) { for (let i = 0, n = u.length; i < n; i++) h = Math.imul(h ^ u[i], 16777619); return h; }
const F73PM = typeof location !== 'undefined' && /[?&]f73d15=1(&|$)/.test(location.search);
const F73PMAP = new Map();
// 12/26 F73（F72 の量り：印に一人 0.23ms）：二つの印を一度の読みで（前は同じ配列を二度なめていた）。印の値の作りは変わるが、同じ頁の中で同じ並びなら同じ印
const F73H = new Int32Array(2);
function f73Run2(a) {
  let h = F73H[0] | 0, g = F73H[1] | 0;
  if (!a) { F73H[0] = Math.imul(h ^ 0x9e37, 16777619); F73H[1] = Math.imul(g ^ 0x9e37, 0x85ebca6b); return; }
  const A = a.array, u = A.byteLength % 4 === 0 && A.byteOffset % 4 === 0 ? new Uint32Array(A.buffer, A.byteOffset, A.byteLength >> 2) : new Uint8Array(A.buffer, A.byteOffset, A.byteLength);
  const hd = (A.length + a.itemSize * 7919 + (a.normalized ? 1 : 0)) | 0, tp = A.constructor.name.length * 131 + A.BYTES_PER_ELEMENT;
  h = Math.imul(Math.imul(h ^ hd, 16777619) ^ tp, 16777619); g = Math.imul(Math.imul(g ^ hd, 0x85ebca6b) ^ tp, 0xc2b2ae35);
  for (let i = 0, n = u.length; i < n; i++) { const v = u[i]; h = Math.imul(h ^ v, 16777619); g = Math.imul(g + v, 0x9e3779b1); g ^= g >>> 15; }
  F73H[0] = h; F73H[1] = g;
}
function f73Live(a) { if (!a) return true; const d = Object.getOwnPropertyDescriptor(a, 'array'); return !(d && d.get) && a.array && a.array.length > 0; }
function f73PartsKey(prox) {
  let h = 2166136261, h2 = 5381, n = 0;
  for (const q of prox) { for (const k of ['position', 'normal', 'uv', 'mtl']) { const a = q.attributes[k]; if (a && !f73Live(a)) return null; F73H[0] = h; F73H[1] = h2 ^ 0x5bd1e995; f73Run2(a); h = F73H[0]; h2 = F73H[1]; } if (!f73Live(q.index)) return null; F73H[0] = h; F73H[1] = h2 ^ 0x27d4eb2d; f73Run2(q.index); h = F73H[0]; h2 = F73H[1]; n += q.attributes.position.count; }
  if (n < 64) return null;   // shareShape と同じく小さい形は使い回さない（後で兵ごとに書き換える形がある＝左右の反転など）
  return prox.length + ':' + n + ':' + (h >>> 0).toString(36) + ':' + (h2 >>> 0).toString(36);
}
function f73PmGet(k) { const r = F73PMAP.get(k), e = r && r.deref(); if (!e) { if (r) F73PMAP.delete(k); return null; } for (const a of [e.position, e.normal, e.uv, e.mtl, e.index]) if (!f73Live(a)) { F73PMAP.delete(k); return null; } return e; }
function f73PmPut(k, g) { const A = g.attributes; if (!A.position || !g.index || A.position.count < 64 || !A.position._unitShape && !A.position._unitShared) return; const e = { position: A.position, normal: A.normal, uv: A.uv, mtl: A.mtl, index: g.index, bb: g.boundingBox, bs: g.boundingSphere, sid: g.__shapeId, ks: Object.keys(A).filter((x) => x !== 'color' && x !== 'col2') }; F73PMAP.set(k, new WeakRef(e)); g.__f73pm = e; if (F73PMAP.size % 256 === 0) for (const [kk, r] of F73PMAP) if (!r.deref()) F73PMAP.delete(kk); }
function f73PmMake(e) {
  const g = new THREE.BufferGeometry();
  for (const k of e.ks) { const a = e[k]; if (!a) continue; if (k === 'mtl') g.setAttribute(k, new THREE.BufferAttribute(a.array.slice(), a.itemSize, a.normalized)); else { a._unitShared = true; g.setAttribute(k, a); } }
  e.index._unitShared = true; g.setIndex(e.index);
  if (e.bb) g.boundingBox = e.bb.clone(); if (e.bs) g.boundingSphere = e.bs.clone(); if (e.sid !== undefined) g.__shapeId = e.sid; g.__f73pm = e;
  return g;
}
function shareShape(g) {
  const pos = g.attributes.position, uv = g.attributes.uv, nr = g.attributes.normal;
  if (!pos || !g.index || !pos.array || pos.count < 64 || (typeof window !== 'undefined' && window.__apx && window.__apx.noshare)) return;   // x_noshare：実機で切って比べる
  // 11/12 関ヶ原の支度で、一つの値ごとに閉じた関数を呼ぶ hash が一秒近くかかっていた。同じ hash を一つの輪で数える（鍵は前と同じ）
  let h = 2166136261;
  const ix = g.index.array;
  h = fnvRun(h, new Uint32Array(pos.array.buffer, pos.array.byteOffset, pos.array.length));
  if (uv) h = fnvRun(h, new Uint32Array(uv.array.buffer, uv.array.byteOffset, uv.array.length));
  if (nr) h = fnvRun(h, new Uint32Array(nr.array.buffer, nr.array.byteOffset, nr.array.length));
  h = fnvRun(h, ix);
  const key = pos.count + ':' + ix.length + ':' + (uv ? 1 : 0) + (nr ? 1 : 0) + ':' + (h >>> 0).toString(36);
  // 12/05 F20：束の形の印（humans_crowd_geometry.js の shapeId）は同じ並び（位置・uv・法線・番号）の同じ hash。ここで出来た値を覚えさせ、
  //   後で手放した配列を GPU から読み戻して数え直さない（三方ヶ原で一戦に三回）。?apx の sidnoattr で前の通り
  if (!(typeof window !== 'undefined' && window.__apx?.sidnoattr)) g.__shapeId = pos.array.length + ':' + (h >>> 0).toString(36);
  const sh = derefShape(key);
  // 共有の元が配列を手放している（lazy・gpuOnly）時は、今できた配列を新しい元にする（作り直しの最中に自分を読んで回らないように）
  const dropped = sh && ['position', 'normal', 'uv', 'index'].some((k) => { const a = sh[k]; if (!a) return false; const d = Object.getOwnPropertyDescriptor(a, 'array'); return (d && d.get) || !a.array || a.array.length === 0; });
  if (sh && !dropped && sh.position.count === pos.count && sh.index.count === g.index.count && !!sh.uv === !!uv && !!sh.normal === !!nr) {
    for (const a of [sh.position, sh.normal, sh.uv, sh.index]) if (a) a._unitShared = true;
    g.setAttribute('position', sh.position); if (nr) g.setAttribute('normal', sh.normal); if (uv) g.setAttribute('uv', sh.uv); g.setIndex(sh.index);
    UNIT_SHAPE_STAT.shared++;
    return;
  }
  const entry = { position: pos, normal: nr, uv, index: g.index };
  pos._unitShape = entry;
  unitShapes.set(key, new WeakRef(entry));
  if (++unitShapeSets % 256 === 0) for (const k of [...unitShapes.keys()]) derefShape(k);
  UNIT_SHAPE_STAT.made++;
}
function quantize8(g, name) {
  const a = g.attributes[name];
  if (!a || a.normalized || !(a.array instanceof Float32Array)) return;
  const src = a.array, out = new Uint8Array(src.length);
  for (let i = 0; i < src.length; i++) out[i] = Math.round(Math.min(1, Math.max(0, src[i])) * 255);
  g.setAttribute(name, new THREE.BufferAttribute(out, a.itemSize, true));
}
// 正規化した整数の属性（8 bit の色など）を float に戻す（他の部品と束ねる前に。束ねた人の形の部品が来た時のため）
export function dequantize(g, name) {
  const a = g.attributes[name];
  if (!a || !a.normalized || a.array instanceof Float32Array) return;
  const src = a.array, max = src instanceof Uint8Array ? 255 : 65535, out = new Float32Array(src.length);
  for (let i = 0; i < src.length; i++) out[i] = src[i] / max;
  g.setAttribute(name, new THREE.BufferAttribute(out, a.itemSize));
}
// 二点を結ぶ円柱（腕・脚の骨組み）
function limb(a, b, r1, r2, seg = 7, rounded = false) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const d = B.clone().sub(A);
  // 中央の一周だけで肉付きを作る。周囲の滑らかさを保ち、縦三分割の余分な面を送らない。
  const g = new CylinderG41(r2, r1, d.length(), seg, rounded ? 2 : 1);
  // 球を筒へ重ねず、一枚の皮膚・布として肉付きと関節への絞りを作る。
  // 元の筒と球の組み合わせより面が少なく、作った部位は従来どおり共有する。
  if (rounded) {
    const p = g.attributes.position, length = d.length();
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) / length + .5;
      const swell = 1 + Math.sin(t * Math.PI) * .12;
      p.setX(i, p.getX(i) * swell); p.setZ(i, p.getZ(i) * swell);
    }
    g.computeVertexNormals();
  }
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  return g;
}
// 楕円の玉
function ball(rx, ry, rz, ws = 8, hs = 6) { const g = new SphereG41(1, ws, hs); g.scale(rx, ry, rz); return g; }
// 格子の曲面（u は横、v は上下、どちらも 0..1）。fn(u, v) → [x, y, z]
function surf(nu, nv, fn) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv; const p = fn(u, v); pos.push(p[0], p[1], p[2]); uv.push(u, v); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // 管や馬体の周回端は位置が同じでも別頂点。法線を合わせて縦の硬い継ぎ目を消す。
  // 開いた布・面は端の位置が異なるため触らない。面数と共有形は保つ。
  const normal = g.attributes.normal;
  for (let j = 0; j <= nv; j++) {
    const a = j * (nu + 1), b = a + nu;
    const dx = pos[a * 3] - pos[b * 3], dy = pos[a * 3 + 1] - pos[b * 3 + 1], dz = pos[a * 3 + 2] - pos[b * 3 + 2];
    if (dx * dx + dy * dy + dz * dz > 1e-10) continue;
    const x = normal.getX(a) + normal.getX(b), y = normal.getY(a) + normal.getY(b), z = normal.getZ(a) + normal.getZ(b);
    const length = Math.hypot(x, y, z);
    if (length < 1e-6) continue;
    normal.setXYZ(a, x / length, y / length, z / length);
    normal.setXYZ(b, x / length, y / length, z / length);
  }
  return g;
}
// 前（+z）を中心にした円柱の一部（center＝向き。π なら背）
function arcCyl(rt, rb, h, seg, L, center = 0) { return new CylinderG41(rt, rb, h, seg, 1, true, center - L / 2, L); }
// 近景の袖板。薄い筒の切れ端ではなく、裾に折り返しの厚みを持つ鉄板。
// 表と小口の頂点を分け、丸い表の照りと、下を向く暗い小口を混ぜない。
// 一段を一つの形に束ねる。遠景は従来の一枚面を使う。
function sleevePlate(rt, rb, h, span, center, seg = 4) {
  const edge = 0.006;
  const prof = [
    [rb - edge, -h / 2 + edge], [rb - edge, -h / 2],
    [rb, -h / 2], [rb, -h / 2],
    [rb + 0.002, -h / 2 + edge], [rt, h / 2],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(prof, seg, center - span / 2, span);
  // 小口には縅の模様を引き伸ばさず、段の裾の漆を割り当てる。
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, i % prof.length < 4 ? 0 : (i % prof.length === 4 ? edge / h : 1));
  return g;
}
// 水平の輪の一部（前を中心に）
function arcRing(r, tube, L, center = 0, seg = 12) { const g = new TorusG41(r, tube, 4, seg, L); g.rotateX(-Math.PI / 2); g.rotateY(-Math.PI / 2 - L / 2 + center); return g; }
// 板の形を押し出す（鍬形・前立）
function blade(pts, depth = 0.004, curve = 6) {
  const s = new THREE.Shape();
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: curve });
  g.translate(0, 0, -depth / 2);
  return g;
}

// ---------------- 顔 ----------------
// 顔の形の値：w 幅、jaw えら、chin 顎先、cheek 頬骨、gaunt 頬のこけ、brow 眉の張り、nose 鼻の高さ、nw 鼻の幅、eye 目の細さ、t 模様（年と髭）、hair 髪の色
const HAIR = { black: 0x15110d, dark: 0x1e1812, grey: 0x4a4640, white: 0x9a948a };
const FACES = [
  { w: 0.95, jaw: 0.6, chin: 0.8, cheek: 1.1, gaunt: 0.9, brow: 0.9, nose: 0.9, nw: 1.0, eye: 1.0, t: 1 },
  { w: 1.0, jaw: 1.0, chin: 0.6, cheek: 1.0, gaunt: 0.4, brow: 1.1, nose: 0.8, nw: 1.15, eye: 1.1, t: 2 },
  { w: 1.03, jaw: 1.2, chin: 1.0, cheek: 1.2, gaunt: 0.3, brow: 1.2, nose: 0.9, nw: 1.1, eye: 0.9, t: 3 },
  { w: 0.94, jaw: 0.7, chin: 1.1, cheek: 0.8, gaunt: 0.5, brow: 0.9, nose: 1.1, nw: 0.95, eye: 1.0, t: 0 },
  { w: 1.0, jaw: 1.0, chin: 0.9, cheek: 1.25, gaunt: 0.7, brow: 1.1, nose: 1.0, nw: 1.0, eye: 1.15, t: 4 },
  { w: 1.02, jaw: 1.1, chin: 0.8, cheek: 1.0, gaunt: 0.4, brow: 1.0, nose: 0.85, nw: 1.2, eye: 1.0, t: 5 },
  { w: 0.96, jaw: 0.8, chin: 0.9, cheek: 1.35, gaunt: 1.0, brow: 1.25, nose: 1.0, nw: 1.0, eye: 1.2, t: 6, hair: HAIR.grey },
  { w: 0.98, jaw: 0.9, chin: 0.7, cheek: 1.0, gaunt: 0.6, brow: 1.0, nose: 0.9, nw: 1.05, eye: 0.95, t: 1 },
  { w: 1.05, jaw: 1.25, chin: 0.9, cheek: 1.1, gaunt: 0.2, brow: 1.3, nose: 0.8, nw: 1.25, eye: 1.1, t: 2 },
  { w: 0.97, jaw: 0.85, chin: 1.0, cheek: 1.15, gaunt: 0.8, brow: 1.0, nose: 1.05, nw: 1.0, eye: 1.0, t: 7, hair: HAIR.grey },
  { w: 0.99, jaw: 0.9, chin: 1.2, cheek: 0.9, gaunt: 0.5, brow: 0.95, nose: 0.95, nw: 1.05, eye: 1.05, t: 3 },
  { w: 0.93, jaw: 0.7, chin: 0.9, cheek: 1.2, gaunt: 1.0, brow: 1.1, nose: 1.0, nw: 0.95, eye: 1.1, t: 1 },
];
// 本人の顔：若く引き締まり、無精髭。眉と目元をしっかり
const PLAYER_FACE = { w: 0.97, jaw: 1.0, chin: 1.05, cheek: 1.15, gaunt: 0.75, brow: 1.2, nose: 1.05, nw: 1.0, eye: 1.05, t: 1 };
const HC = { x: 0, y: 1.6, z: 0.012 };   // 頭の中心
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// 頭の面の点（θ：正面 0、φ：上下）。形の値 F で彫る
function headPt(th, ph, F, out = [0, 0, 0]) {
  const c = Math.cos(ph), s = Math.sin(ph);
  let x = Math.sin(th) * c, y = s, z = Math.cos(th) * c;
  const front = Math.max(0, Math.cos(th));
  const G = (a, b, sa, sb) => Math.exp(-((th - a) ** 2) / (2 * sa * sa) - ((ph - b) ** 2) / (2 * sb * sb));
  const G2 = (a, b, sa, sb) => G(a, b, sa, sb) + G(-a, b, sa, sb);
  const low = sm(0.0, -1.25, ph);
  let rx = 0.104 * F.w, ry = 0.13, rz = 0.117;
  if (z < 0) rz *= 1.08;                     // 後頭部の張り
  x *= rx * (1 - 0.26 * low * (1.25 - 0.35 * F.jaw)); y *= ry; z *= rz;
  y -= 0.018 * low * front;                  // 顔を少し長く
  z += 0.02 * low * front * F.chin * sm(-0.5, -1.0, ph);   // 顎先
  z -= 0.014 * front * front * (1 - low);    // 顔の前は平らに
  const hx = Math.sin(th), hz = Math.cos(th);
  let out_ = 0;
  out_ += 0.008 * F.cheek * G2(0.62, -0.02, 0.24, 0.16);   // 頬骨
  out_ -= 0.007 * F.gaunt * G2(0.62, -0.34, 0.2, 0.14);    // 頬のこけ
  out_ += 0.008 * F.jaw * G2(1.12, -0.62, 0.3, 0.2);       // えら
  out_ -= 0.004 * G2(1.08, 0.32, 0.2, 0.2);                // こめかみ
  x += hx * out_; z += hz * out_;
  z += 0.009 * F.brow * front * G(0, 0.36, 0.6, 0.07);     // 眉の張り
  // 目だけを細く穴にせず、眼窩から頬骨へつなぐ。粗い頭にも残る幅で彫る。
  z -= 0.010 * G2(0.34, 0.20, 0.22, 0.15);
  z += 0.004 * G2(0.43, -0.04, 0.25, 0.12);               // 下まぶたから頬骨
  z += 0.007 * G(0, -0.34, 0.34, 0.18);                   // 歯列を包む口もと
  z -= 0.003 * G(0, -0.48, 0.25, 0.06);                   // 下唇と顎の境
  z += 0.006 * F.chin * G(0, -0.70, 0.38, 0.16);          // 顎の面
  z += 0.006 * G(0, 0.14, 0.09, 0.1);                      // 鼻の付け根
  out[0] = HC.x + x; out[1] = HC.y + y; out[2] = HC.z + z;
  return out;
}
// 頭の外向きの向き（θ）
const hdir = (th) => [Math.sin(th), Math.cos(th)];

function headGeometry(fkey, F, skin, hair, hi, dirt) {
  const key = 'h' + fkey + '|' + skin + '|' + hair + '|' + (hi ? 1 : 0);
  if (geoCache.has(key)) return geoCache.get(key);
  // 影を描かない携帯でも笠の下の肌を白く浮かせない。形を作る時だけ色を決める。
  if (F.hatShade) skin = new THREE.Color(skin).multiplyScalar(0.82).getHex();
  DIRT = dirt;
  const parts = [];
  const sk = { mk: MK.skin, reg: 'skin', mk2: MK.cloth, c2: hair };
  const lipC = new THREE.Color(skin).lerp(new THREE.Color(0x7a3a30), 0.32).getHex();
  // 首（太さは体格で）
  const nr = 0.052 * (F.neck || 1);
  parts.push(P(limb([0, 1.43, 0.0], [0, 1.555, 0.012], nr * 1.15, nr, hi ? 12 : 6), skin, sk));
  if (hi) parts.push(P(at(ball(0.012, 0.016, 0.01), 0, 1.5, 0.05 * (F.neck || 1)), skin, sk));   // のどぼとけ
  // 頭：顔の模様の座標で、正面ほど細かく
  // 共用する遠目の顔も頬と顎を丸める。近景の実写の顔の枠は増やさない。
  const nu = hi ? 30 : 16, nv = hi ? 22 : 12;
  const head = surf(nu, nv, (u, v) => headPt(faceTh(u), (v - 0.5) * Math.PI * 0.999, F));
  parts.push(P(head, skin, { ...sk, reg: faceReg(F.t) }));
  // 簡略顔にも鼻脇・眼窩・頬下の陰と泥のむらを残す。形と材質の数は増やさない。
  {
    const pos = head.attributes.position, colors = head.attributes.color;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const front = Math.max(0, Math.min(1, z / 0.065));
      const eye = Math.exp(-(((Math.abs(x) - 0.036) / 0.024) ** 2) - ((y - 1.632) / 0.013) ** 2);
      const cheek = Math.exp(-(((Math.abs(x) - 0.055) / 0.027) ** 2) - ((y - 1.582) / 0.019) ** 2);
      const soil = (0.5 + 0.5 * Math.sin(x * 167 + y * 91 + F.t * 2.3)) * (dirt || 0) * 0.09;
      const shade = 1 - front * (eye * 0.24 + cheek * 0.14 + soil);
      colors.setXYZ(i, colors.getX(i) * shade, colors.getY(i) * shade, colors.getZ(i) * shade);
    }
  }
  const p = (th, ph) => headPt(th, ph, F);
  if (hi) {
    const eyeW = 0.0125, eh = 0.56 / (F.eye || 1);
    for (const sd of [-1, 1]) {
      const e = p(sd * 0.33, 0.175);
      const [dx, dz] = hdir(sd * 0.33);
      // 目玉と、上下のまぶた。白目は眉の陰で暗く、細い切れ長に（白く丸い目は描いた人形の顔に見えた。10/7 kaito）
      parts.push(P(at(ball(eyeW * 0.9, eyeW * eh * 0.7, eyeW * 0.65), e[0] - dx * 0.0045, e[1] - 0.0006, e[2] - dz * 0.0045), 0x7c6e60, { mk: MK.eye }));
      parts.push(P(at(ball(0.0056, 0.0052 * Math.min(1, eh * 1.3), 0.0036), e[0] + dx * 0.0028, e[1] - 0.0008, e[2] + dz * 0.0028), 0x1a110b, { mk: MK.eye }));
      const lid = ball(0.0152, 0.0078, 0.0095, 10, 6); lid.rotateZ(sd * -0.1);
      parts.push(P(at(lid, e[0] + dx * 0.0024, e[1] + 0.0036, e[2] + dz * 0.0024), skin, sk));
      parts.push(P(at(ball(0.0135, 0.005, 0.008, 10, 5), e[0] + dx * 0.0016, e[1] - 0.0054, e[2] + dz * 0.0016), skin, sk));
      const lash = new BoxG41(0.024, 0.0014, 0.003); lash.rotateZ(sd * 0.1); lash.rotateY(sd * 0.33);
      parts.push(P(at(lash, e[0] + dx * 0.0074, e[1] + 0.0004, e[2] + dz * 0.0074), 0x2a1c14, { mk: MK.cloth }));
      // 眉（髪の色）
      const b = p(sd * 0.32, 0.335);
      const brow = ball(0.02, 0.0042 * (F.browT || 1), 0.006, 8, 4); brow.rotateZ(sd * -0.12); brow.rotateY(sd * 0.32);
      parts.push(P(at(brow, b[0] + dx * 0.004, b[1], b[2] + dz * 0.004), hair, { mk: MK.cloth, reg: 'hair' }));
      // 耳：丸い耳たぶ・外の縁・内のくぼみ（僧兵は裹頭の中なので付けない）
      if (F.monk) continue;
      const ea = sd * 1.52, er = p(ea, 0.02);
      const [ex, ez] = hdir(ea);
      const ear = ball(0.01, 0.026, 0.017, 8, 6); ear.rotateY(ea); ear.rotateX(-0.12);
      parts.push(P(at(ear, er[0] + ex * 0.005, er[1], er[2] + ez * 0.005 - 0.004), skin, sk));
      const rim = new TorusG41(0.019, 0.0042, 4, 10, Math.PI * 1.45); rim.scale(1, 1.45, 1); rim.rotateZ(-Math.PI * 0.2); rim.rotateY(ea + Math.PI / 2 * sd - Math.PI / 2 * sd); rim.rotateY(Math.PI / 2 * sd);
      parts.push(P(at(rim, er[0] + ex * 0.01, er[1] + 0.002, er[2] + ez * 0.01 - 0.006), skin, sk));
      parts.push(P(at(ball(0.006, 0.011, 0.005, 6, 4), er[0] + ex * 0.013, er[1] - 0.002, er[2] + ez * 0.013 - 0.004), new THREE.Color(skin).multiplyScalar(0.55).getHex(), { mk: MK.skin }));
    }
    // 鼻：鼻筋・鼻先・小鼻・鼻の穴
    const nt = p(0, 0.2), tip = p(0, -0.075);
    const nh = 0.024 * F.nose, nw = F.nw;
    const bridge = limb([nt[0], nt[1] - 0.004, nt[2] + 0.001], [tip[0], tip[1] + 0.008, tip[2] + nh - 0.008], 0.0055 * nw, 0.0085 * nw, 6);
    bridge.scale(1, 1, 1);
    parts.push(P(bridge, skin, sk));
    parts.push(P(at(ball(0.0105 * nw, 0.0105, 0.011, 8, 6), tip[0], tip[1], tip[2] + nh - 0.004), skin, sk));
    for (const sd of [-1, 1]) {
      parts.push(P(at(ball(0.0085 * nw, 0.0085, 0.0095, 6, 5), sd * 0.0125 * nw, tip[1] - 0.003, tip[2] + nh * 0.45), skin, sk));
      parts.push(P(at(ball(0.0042, 0.0022, 0.0048, 6, 4), sd * 0.0065 * nw, tip[1] - 0.0095, tip[2] + nh * 0.55), 0x2a1810, { mk: MK.skin }));
    }
    // 唇と口
    const m = p(0, -0.34);
    parts.push(P(at(ball(0.021, 0.0048, 0.0075, 10, 5), m[0], m[1] + 0.0045, m[2] + 0.001), lipC, { mk: MK.skin }));
    parts.push(P(at(ball(0.018, 0.0058, 0.008, 10, 5), m[0], m[1] - 0.0045, m[2] + 0.0), lipC, { mk: MK.skin }));
    parts.push(P(at(new BoxG41(0.034, 0.0016, 0.004), m[0], m[1] + 0.0004, m[2] + 0.0062), 0x2a1410, { mk: MK.skin }));
    // 髭の量（口髭・顎髭・髭面）
    const mus = [3, 4, 5, 6, 7].includes(F.t), goat = [4, 6].includes(F.t), full = [5, 7].includes(F.t);
    if (mus) for (const sd of [-1, 1]) {
      const mg = ball(0.019, 0.0052, 0.007, 8, 4); mg.rotateZ(sd * -0.28);
      parts.push(P(at(mg, sd * 0.013, m[1] + 0.013, m[2] + 0.004), hair, { mk: MK.cloth, reg: 'hair' }));
    }
    if (goat) { const ch = p(0, -0.9); const cg = new ConeG41(0.014, 0.05, 6); cg.rotateX(Math.PI + 0.35); parts.push(P(at(cg, 0, ch[1] - 0.022, ch[2] + 0.004), hair, { mk: MK.cloth, reg: 'hair' })); }
    if (full) {
      const beard = surf(14, 7, (u, v) => { const th = (u - 0.5) * 2.5, ph = -1.3 + v * 1.0; const q = headPt(th, ph, F); const [dx, dz] = hdir(th); const k = 0.004 + 0.007 * (1 - v) * Math.cos(th * 0.8); return [q[0] + dx * k, q[1] - 0.008 * (1 - v) * Math.cos(th), q[2] + dz * k]; });
      parts.push(P(beard, hair, { mk: MK.cloth, reg: 'hair' }));
    }
    // 髪：横と後ろ（月代は剃ってある）、頭の上に髷
    if (!F.monk) {
      const hairG = surf(18, 8, (u, v) => { const th = Math.PI * 0.36 + u * Math.PI * 1.28, at = Math.abs(Math.PI - th); const top = 0.62 + 0.75 * Math.min(1, Math.max(0, (Math.PI - at - 1.3) / 1.4)); const ph = -0.4 + v * (top + 0.4); const q = headPt(th, ph, F); const [dx, dz] = hdir(th); const k = 0.004 + 0.003 * Math.sin(v * Math.PI); return [q[0] + dx * k, q[1] + 0.002, q[2] + dz * k]; });
      parts.push(P(hairG, hair, { mk: MK.cloth, reg: 'hair' }));
    }
  } else {
    // 軽い頭にも切れ長の目と口を残す。読み込み待ちや形の切り替わりで顔を失わせない。
    const tip = p(0, -0.07);
    // K341④（11/16 iMac）：目は高さ 3mm・眉 4mm の箱で、15m 先では一画素に届かず消え、顔がのっぺらだった（パソコンで兵の三分の一がこの頭）。
    //   箱の数はそのまま、目と眉を太く・濃く、鼻は細く低く（上へ伸びた嘴のような鼻にしない）。?dollface=0 で前
    const DF = !(typeof location !== 'undefined' && /[?&]dollface=0/.test(location.search));
    parts.push(P(at(ball(0.011 * F.nw * (DF ? 0.85 : 1), DF ? 0.02 : 0.025, DF ? 0.015 : 0.018, 6, 4), 0, tip[1] + (DF ? 0.006 : 0.01), tip[2] + (DF ? 0.01 : 0.012)), skin, sk));
    for (const sd of [-1, 1]) {
      const e = p(sd * 0.33, 0.175), b = p(sd * 0.32, 0.335);
      parts.push(P(at(new BoxG41(DF ? 0.026 : 0.024, DF ? 0.0075 : 0.003, 0.003), e[0], e[1], e[2] + (DF ? 0.002 : 0.004), 0, sd * 0.33, sd * 0.1), DF ? 0x140e0a : 0x30231b, { mk: MK.cloth }));
      parts.push(P(at(new BoxG41(DF ? 0.032 : 0.03, DF ? 0.008 : 0.004, 0.003), b[0], b[1], b[2] + (DF ? 0.003 : 0.004), 0, sd * 0.32, sd * -0.12), hair, { mk: MK.cloth }));
      if (!F.monk) parts.push(P(at(ball(0.01, 0.024, 0.014, 6, 4), sd * 0.108 * F.w, 1.6, 0.0), skin, sk));
    }
    const mouth = p(0, -0.34);
    parts.push(P(at(new BoxG41(0.03, 0.002, 0.003), mouth[0], mouth[1], mouth[2] + 0.004), lipC, { mk: MK.skin }));
  }
  // 髷（剃った頭頂に前へ折る）と元結
  if (!F.monk) parts.push(P(limb([0, 1.715, -0.07], [0, 1.742, -0.02], 0.015, 0.017, hi ? 7 : 5), hair, { mk: MK.cloth, reg: 'hair' }));
  if (!F.monk) parts.push(P(limb([0, 1.742, -0.02], [0, 1.738, 0.05], 0.016, 0.012, hi ? 7 : 5), hair, { mk: MK.cloth, reg: 'hair' }));
  if (hi && !F.monk) parts.push(P(at(new TorusG41(0.017, 0.004, 4, 8), 0, 1.736, -0.03, 0.2), 0xe8e0cc, { mk: MK.cloth }));
  const g = merge(parts);
  // 肌色一色の頭・鼻・耳を、同じ肌の厚みとしてつなぐ。
  // 接触する所の陰と血色を既存の頂点色へ焼く。影の無い携帯や遠い粗い顔でも残り、
  // 形・材質・描く回数は増えない。髪・眉・目玉には掛けない。
  const pos = g.attributes.position, colors = g.attributes.color, kinds = g.attributes.mtl;
  const spot = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2));
  const age = Math.min(1, (F.t || 0) / 6);
  for (let i = 0; i < pos.count; i++) {
    if ((Math.floor(kinds.getX(i)) % 8) !== MK.skin) continue;
    const x = Math.abs(pos.getX(i)), y = pos.getY(i), z = pos.getZ(i);
    const front = sm(0.025, 0.085, z);
    const socket = spot(x, y, 0.033 * F.w, 1.625, 0.023, 0.017);
    const hollow = spot(x, y, 0.065 * F.w, 1.562, 0.025, 0.023) * F.gaunt;
    const underNose = spot(x, y, 0, 1.575, 0.020, 0.009);
    const underLip = spot(x, y, 0, 1.542, 0.025, 0.008);
    const cheek = spot(x, y, 0.057 * F.w, 1.589, 0.030, 0.023);
    const ear = sm(0.085, 0.112, x) * (1 - sm(0.025, 0.065, z));
    const neck = (1 - sm(1.49, 1.54, y)) * 0.18;
    // 笠の直下の陰は、頭・鼻・耳をまとめた後に一度だけ付ける。
    const hat = F.hatShade ? 0.3 * sm(1.59, 1.66, y) : 0;
    const shade = 1 - hat - neck - front * (socket * (hi ? 0.28 : 0.42) + hollow * (0.10 + age * 0.07) + underNose * 0.20 + underLip * 0.16);
    const flush = front * cheek * (0.06 + age * 0.025) + ear * 0.07;
    colors.setXYZ(i, colors.getX(i) * shade * (1 + flush * 0.35), colors.getY(i) * shade * (1 - flush * 0.65), colors.getZ(i) * shade * (1 - flush));
  }
  geoCache.set(key, g);
  return g;
}

// ---------------- 兜・陣笠 ----------------
// 鍬形（片方）。s は大きさ
function kuwaBlade(s, sd) {
  // 根元は台から横へ張り出し、反って上へ伸び、先ほど幅が広がって少し外へ開く（まっすぐな棒の二本に見せない）
  const N = 9, out = [], inn = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    // 11/13 K062「騎馬武者の兜の形が変」：高さ 31cm の細い茎が触角のように立っていた→鉢の高さほど（約 20cm）に詰め、
    //   根元から板の幅を持たせ、外への張りを強くする（手本：メトロポリタン美術館の筋兜 DT304722 の鍬形・humans_armor.js kuwaH と同じ）
    const x = 0.014 + 0.074 * s * (1 - (1 - t) ** 2.2) + 0.02 * s * t ** 3, y = 0.2 * s * t ** 1.15;
    const dx = 0.074 * s * 2.2 * (1 - t) ** 1.2 + 0.06 * s * t * t, dy = 0.2 * s * 1.15 * Math.max(t, 0.02) ** 0.15;
    const l = Math.hypot(dx, dy), w = (0.009 + 0.012 * t ** 1.3) * Math.max(1, s * 0.85);
    out.push([x + (dy / l) * w, y - (dx / l) * w]); inn.push([x - (dy / l) * w, y + (dx / l) * w]);
  }
  const tip = out[N], tin = inn[N];
  const pts = [[0, -0.012], ...out, [(tip[0] + tin[0]) / 2 + 0.004 * s, (tip[1] + tin[1]) / 2 + 0.012 * s], ...inn.reverse(), [0, 0.012]];
  return blade(pts.map(([x, y]) => [x * sd, y]), 0.004, 4);
}
function hatParts(look, parts, hi, fallen = false) {
  const hat = look.hat;
  const T = look.tier || 0;
  // 本人の足軽大将（立物なしの頭形兜。手本 ref5）は金の縁取りを付けず、鉢と同じ黒漆の鉄の縁にする（真っ黄色の縁は玩具の兜に見えた）
  const plainMe = look.face === 'player' && look.crest === 'none';
  const gold = plainMe ? 0x2e2a25 : look.face === 'player' ? 0xffd76a : 0xc9a24a, brass = plainMe ? 0x2e2a25 : look.face === 'player' ? 0xffd76a : 0xa8893f;
  const lace = look.lace || 0x5a4630;
  if (hat === 'jingasa' || hat === 'jingasa_n') {
    const hatStart = parts.length;
    // 黒漆の笠：真っ黒に沈めず、鈍い艶の読める墨の黒（kaito 10/30「陣笠が厚く、真っ黒で艶が無い」）
    // 脱げて地に落ちた笠は泥と雨で艶が落ちる：朱の笠も下塗りの朱も鮮やかに残さない（10/31 見直し 18）
    const col0 = look.hatColor ?? (hat === 'jingasa_n' ? 0x221e1a : 0x2a2520);
    const col = fallen ? new THREE.Color(col0).lerp(new THREE.Color(0x2a2520), 0.55).getHex() : col0;
    const c2n = fallen ? 0x3e2a1e : 0x6a2216;
    // 笠の大きさ：本の陣笠は差し渡し一尺四〜五寸（約 43cm）で肩幅を少し出るだけ（10/31 見直し 18：肩より広い皿に見えた）
    //   10月初めの足軽（look.oldGood。kaito 11/3 old_good「黒い広い陣笠」）は 10/7 の版の差し渡し（半径 0.33）に戻す
    const KR = look.oldGood ? 1 : 0.85 * 0.84;   // 11/8 critic60 小田原 25：まだ肩幅より大きく見えた。差し渡し約 46cm へ
    // 高さ：縁が眉の高さ。頭は笠の円錐の内に入り、頭に当てる輪（布）は円錐の内で頭の太い所に掛かる（縁の高さで頭の上に載せると、頭から浮いて見える）
    // 11/19：10月初めの足軽の広い笠（kaito 11/3）も、差し渡しを一人ずつ ±4％（一尺五寸〜一尺六寸余）ずらす。型で抜いた同じ皿が並んで見えた。六組の形のまま
    const fit = look.oldGood ? (look.face === 'player' ? 1 : 0.96 + ((look.vi || 0) * 5 % 6) * .016) : 0.96 + ((look.vi || 0) % 6) * .016; // 六つの共用形で笠の張りを変える。
    // 11/20 長「陣笠の形を三〜四種」：0 今の円錐・1 一文字笠（平たく頭の上に載る）・2 とがり笠（頂の立った細い円錐）・3 浅い椀の笠（桃形に近い丸い頂）。
    //   look.kasaShape（units.js が六組 vi から決める。本人・戦が指した笠は 0）。六組の形の中で替えるので、形の数は増えない（docs/soldier_look_1119.md）
    const KS = look.kasaShape | 0;
    const kasaXf = ([r, y]) => KS === 1 ? [r * 1.04, y * 0.5] : KS === 2 ? [r * 0.9, y * 1.5] : KS === 3 ? [r * 0.95, 0.15 * Math.pow(Math.max(0, Math.cos(Math.min(1, r / (0.3 * KR * fit)) * Math.PI / 2)), 0.75) + (r > 0.3 * KR * fit ? 0.012 * (r / (0.3 * KR * fit) - 1) * 8 : 0)] : [r, y];
    const hy = 1.6 + (KS === 1 ? 0.085 : KS === 3 ? 0.02 : 0);   // 笠の縁は眉の上（1.655 では笠が頭から浮き、下から頭頂が見えた。10/30。1.575 では縁が鼻まで下りて目が隠れた。10/31）
    if (!hi) {
      // 遠くの軽い形：なだらかな円錐と縁
      const prof = [[0.0, 0.23], [0.07, 0.18], [0.16, 0.113], [0.25, 0.043], [0.31, 0.0], [0.315, -0.012]].map(([r, y]) => kasaXf([r * KR * fit, y])).map(([r, y]) => new THREE.Vector2(r, y));
      // 中景へ切り替わる時にも笠の縁が十二角へ跳ねない。共用する形だけを細かくする。
      parts.push(P(at(new THREE.LatheGeometry(prof.slice().reverse(), 20, Math.PI, Math.PI * 2), 0, hy, 0), col, { mk: MK.lac, reg: 'kasa', c2: col, mk2: MK.lac }));   /* 11/20：遠い形の笠は下地の茶（木）が日向で広く照り、藁の笠に見えた。近くの黒い笠と同じ漆の色に */
      parts.push(P(at(new TorusG41(0.282 * 0.84 * fit, 0.0065, 3, 20), 0, hy - 0.004, 0, Math.PI / 2), 0x221e1a, { mk: MK.lac }));
      return;
    }
    // 近くの陣笠（御貸具足の鉄笠・塗り笠）：浅い円錐が頂から縁へ少し反り、縁の先でわずかに上へ返る。頂に小さな座。
    // 黒漆の艶、擦れた所（縁・頂・欠け）から下塗りが出る（塗り陣笠は朱の下塗り、安い笠は紙と竹の茶）。前に小さく家紋（家ごとに金か朱）、顎紐
    const R = 0.33 * KR * fit * (KS === 1 ? 1.04 : KS === 2 ? 0.9 : KS === 3 ? 0.95 : 1);
    // 戦国の陣笠は頂の立った円錐（資料の雑兵の笠）：頂を上げ、縁へ真っ直ぐ下ろす（平たい皿にしない）
    const prof = [[0, 0.158], [0.02, 0.156], [0.05, 0.146], [0.1, 0.123], [0.16, 0.09], [0.22, 0.056], [0.27, 0.031], [0.3, 0.017], [0.318, 0.01], [0.33, 0.014]].map(([r, y]) => [r * KR * fit, y * (look.lacquer != null ? 0.86 : 1) + (look.lacquer != null || look.oldGood ? 0.03 : 0.08) * Math.max(0, 1 - r / 0.3)]).map(kasaXf);   // 御貸具足の笠は手本（ref1）の浅い円錐（11/1）   // 頂を少し下げて浅く（10/31）   // 本の陣笠は頂のとがった円錐（10/27 頂を上げた）
    const yAt = (r) => { for (let i = 1; i < prof.length; i++) if (r <= prof[i][0]) { const [ra, ya] = prof[i - 1], [rb, yb] = prof[i]; return ya + (yb - ya) * (r - ra) / (rb - ra); } return prof[prof.length - 1][1]; };
    // 回す点は下から上の順に並べる（上から上の順だと面が下を向き、上から見えるのは裏の茶色だった）
    const kasa = new THREE.LatheGeometry(prof.slice().reverse().map(([r, y]) => new THREE.Vector2(r, y)), 48, Math.PI, Math.PI * 2);
    {
      // 使い込んだ笠：縁が少し波打ち、どこかに打たれたへこみ（型で抜いたような真円の円錐に見せない）。形は人の作り分け（vi）ごと
      const p = kasa.attributes.position, uv = kasa.attributes.uv, sd = (look.vi || 0) * 1.7 + 0.4, da = sd * 2.3;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(x, z);
        let dy = (Math.sin(a * 3 + sd) * 0.006 + Math.sin(a * 7 + sd * 2) * 0.0025) * (r / R) ** 2;
        let dd = a - da; dd = Math.atan2(Math.sin(dd), Math.cos(dd));
        dy -= 0.01 * Math.exp(-(dd * dd) / 0.05 - ((r - 0.17 * 0.84) ** 2) / 0.003);
        p.setY(i, p.getY(i) + dy);
        uv.setY(i, 1 - r / R);   // 絵の上下は頂からの遠さで（下の縁が絵の下）
      }
      kasa.computeVertexNormals();
    }
    // 本人の金の笠（稲生）：金箔押の笠。金は鈍い古金の照り、擦れた所から下の黒漆が出る（黄色一色のおもちゃの笠にしない）
    const kg = !!look.kasaGold && !fallen;
    parts.push(P(at(kasa, 0, hy, 0), col, kg ? { mk: MK.gold, reg: 'kasa', c2: 0x1e1814, mk2: MK.lac } : { mk: MK.lac, reg: 'kasa', c2: hat === 'jingasa_n' ? c2n : 0x4a3624, mk2: hat === 'jingasa_n' ? MK.lac : MK.wood }));
    // 裏（朱がかった茶の漆）と、縁の巻き（細い輪）
    // 笠は薄い鉄（漆塗り）：裏は表のすぐ下（厚さ 3mm ほど）。縁の巻きも細く
    const under = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(Math.min(r, R - 0.003), y - 0.003)), 32);
    parts.push(P(at(under, 0, hy, 0), 0x2e1c16, { mk: MK.lac, reg: 'lacq' }));
    // 縁は鉄の板を巻き返した厚い縁（薄い皿の板に見せない。10/31）
    parts.push(P(at(new TorusG41(R - 0.002, 0.0062, 5, 48), 0, hy + prof[prof.length - 1][1] - 0.003, 0, Math.PI / 2), col, { mk: MK.lac, reg: 'kasa', c2: c2n, mk2: MK.lac, rv: [0, 0.1] }));
    // 頂の座（笠の頂を押さえる小さな丸い金具）
    parts.push(P(at(ball(0.022, 0.01, 0.022, 10, 4), 0, hy + prof[0][1] - 0.001, 0), col, { mk: MK.lac, reg: 'lacq', c2: c2n, mk2: MK.lac }));
    parts.push(P(at(new TorusG41(0.026, 0.003, 3, 12), 0, hy + prof[0][1] - 0.005, 0, Math.PI / 2), 0x2a2420, { mk: MK.iron }));
    if (look.detail85) {
      const tilt = ((look.vi || 0) - 2.5) * 0.018;
      for (let i = hatStart; i < parts.length; i++) parts[i].translate(0, -hy, 0).rotateZ(tilt).rotateX(tilt * 0.5).translate(0, hy, 0);
    }
    // 頭に当てる輪（布）と、顎の下で結ぶ忍の緒
    if (!fallen) {
      parts.push(P(at(new TorusG41(0.106, 0.016, 5, 16), 0, hy + 0.013, 0, Math.PI / 2), 0x4a4236, { reg: 'cloth' }));
      // 忍の緒は汗と泥の染みた茶の麻紐。笠の内の輪から頬に沿って顎へ（生成りの白い紐は、頬の横の白い尖りに見えた。10/31 見直し 6）
      for (const sd of [-1, 1]) parts.push(P(limb([sd * 0.088, hy + 0.012, -0.004], [sd * 0.022, 1.492, 0.07], 0.0042, 0.0036, 4), 0x4a3b2c, { reg: 'cord' }));
      parts.push(P(at(ball(0.009, 0.006, 0.006), 0, 1.49, 0.074), 0x4a3b2c, { reg: 'cord' }));
    }
    // 前に家紋（御貸具足の印）：小さく、家ごとに金か朱
    const mr = kg ? null : monReg(look.mon);   // 金の笠には紋の札を貼らない（紋の絵の地が金の上で黒い四角に出た）
    if (mr) {
      const shu = KASA_SHU.has(look.mon);
      const mp = [0.18, 0.158, 0.136, 0.114].map((r) => new THREE.Vector2(r, yAt(r) + 0.0035));
      const dec = new THREE.LatheGeometry(mp, 4, -0.23, 0.46);
      if (look.detail85) { const tilt = ((look.vi || 0) - 2.5) * 0.018; dec.rotateZ(tilt).rotateX(tilt * 0.5); }
      parts.push(P(at(dec, 0, hy, 0), col, { mk: MK.lac, reg: mr, c2: shu ? (fallen ? 0x6a2a1c : 0xa8301c) : (hat === 'jingasa_n' ? gold : 0xb08a3a), mk2: shu ? MK.lac : MK.gold, swap: false }));
    }
    // 落ちた笠には首に沿う垂れ布を付けない。地面で白い首のように立たせない。
    if (fallen) return;
    if (look.tenugui) parts.push(P(at(new CylinderG41(0.117, 0.115, 0.03, 16, 1, true), 0, 1.655, 0.006), 0xd6ccb4, { reg: 'cloth' }));
    // 笠の下の垂れ布（日除け・雨よけの手拭いを笠の内に挟み、耳の横から首の後ろへ垂らす。雑兵物語の足軽）。三人に二人
    // 11/1 kaito の手本（ref1〜4）：御貸具足の足軽は皆、白い手拭いを笠の下から垂らし、頬と首を覆う
    const whiteCloth = look.lacquer != null;
    if (look.kasaDrape !== false && T === 0 && (whiteCloth || (look.vi || 0) % 3 !== 1)) {
      const th0 = whiteCloth ? 1.0 : 1.42, sdv = (look.vi || 0) * 1.3;   // 布の前の端は耳の後ろから（耳の前に出すと、頬の横の白い三角に見えた。10/31 見直し 6）
      // 本人は目の前に来るので、手拭いを細かく作る：裾の不揃い・縦の皺・肩に乗ってたわむ（筒の白い袋に見せない。手本 ref1）
      const me = look.face === 'player';
      const pt = (u, v) => {
        const th = th0 + u * (Math.PI * 2 - th0 * 2), back = Math.max(0, -Math.cos(th));
        // 布のたるみ：裾ほど大きく波打ち、背は肩へ掛かって外へ開く
        let r = 0.116 + 0.026 * v + 0.008 * v * Math.sin(th * 6 + sdv) + 0.003 * v * Math.sin(th * 15 + sdv * 2) + 0.022 * v * v * back;
        let y = 1.668 - v * (0.15 + 0.06 * back) + 0.01 * v * Math.sin(th * 4 + sdv);
        if (me) {
          const pl = Math.sin(th * 11 + 0.7) * 0.6 + Math.sin(th * 23 + 2.1) * 0.4;   // 縦の皺（裾ほど深い）
          // 背の布は首に沿って細り、肩の上で外へ広がる（四角い袋の形にしない）
          r += v ** 1.3 * (0.013 * pl + 0.03 * back * v) - 0.012 * (1 - v) * back - 0.006 * (1 - v);
          y += v * (0.016 * Math.sin(th * 5 + 1.3) + 0.01 * Math.sin(th * 13 + 0.4)) + v * v * 0.04 * back;   // 裾は不揃い・背は短く肩へ掛かる
        }
        return [Math.sin(th) * r, y, Math.cos(th) * r * 0.97 - 0.01];
      };
      const tg = surf(me ? 40 : look.detail85 ? 16 : 20, me ? 8 : 4, pt);
      const ti = tg.clone(); const ix = ti.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; } ti.computeVertexNormals();
      // 本の足軽の着用の写真は、笠の下から紺の布を垂らす。生成りの明るい布は白い板に見えるので、紺を主に褪せた鼠を一つ（10/27）
      const tc = me && whiteCloth ? 0xb8ae98 : whiteCloth ? [0xece8dc, 0xe2dccc, 0xf0ece2][(look.vi || 0) % 3] : [0x3a3128, 0x4a463e, 0x2e2a26][(look.vi || 0) % 3];   // 鼠も褪せた暗い鼠に（明るい鼠は日なたで白く光った。10/31）   // 茶・鼠・墨（藍・紺は使わない。kaito 10/28 夜）
      const drape = P(tg, tc, { reg: 'cloth' });
      // 布の折り返しの陰を共用形へ焼く。笠の下の手拭いを白い板にしない。
      const dp = drape.attributes.position, dn = drape.attributes.normal;
      for (let i = 0; i < dp.count; i++) {
        const a = Math.atan2(dp.getX(i), dp.getZ(i) + 0.01);
        const fold = me ? 0.7 + Math.max(0, dn.getY(i)) * 0.1 + (Math.sin(a * 11 + 0.7) * 0.6 + Math.sin(a * 23 + 2.1) * 0.4) * 0.09 * Math.min(1, (1.668 - dp.getY(i)) / 0.1) - Math.max(0, 1.6 - dp.getY(i)) * 0.6
          : 0.78 + Math.max(0, dn.getY(i)) * 0.12 + Math.sin(a * 6 + sdv) * 0.08;
        for (const name of ['color', 'col2']) {
          const color = drape.attributes[name];
          color.setXYZ(i, color.getX(i) * fold, color.getY(i) * fold, color.getZ(i) * fold);
        }
      }
      parts.push(drape, P(ti, new THREE.Color(tc).multiplyScalar(0.6).getHex(), { reg: 'cloth' }));
    }
    return;
  }
  if (hat === 'hachimaki') {
    // 鉢巻：額に巻き、後ろで結んで垂らす
    parts.push(P(at(new CylinderG41(0.115, 0.113, 0.032, hi ? 18 : 8, 1, true), 0, 1.66, 0.004), look.hachi || 0xd8d0bc, { reg: 'cloth' }));
    if (hi) {
      parts.push(P(at(ball(0.016, 0.014, 0.012), 0, 1.66, -0.114), look.hachi || 0xd8d0bc, { reg: 'cloth' }));
      // 垂れは長めに四つに分ける（風で裾ほど曲がってはためく。兵の材質の頂点で揺らす）
      for (const sd of [-1, 1]) parts.push(P(at(new BoxG41(0.02, 0.15, 0.004, 1, 4, 1), sd * 0.02, 1.585, -0.122, 0.12, 0, sd * 0.2), look.hachi || 0xd8d0bc, { reg: 'cloth' }));
    }
    return;
  }
  if (!hat || !hat.startsWith('kabuto')) return;
  const n0 = parts.length;   // ここから兜の部品（最後に頭に合わせて縮める）
  const iron = hat === 'kabuto_g' ? 0xb08a3a : hat === 'kabuto_t' ? 0x121214 : hat === 'kabuto_r' || hat === 'kabuto_tentsuki' || hat === 'kabuto_sanada' ? 0x8a1d14 : hat === 'kabuto_suwa' || hat === 'kabuto_shika' ? 0x1a1818 : hat === 'kabuto_namazu' ? 0x9a968c : look.helm || 0x25282b;
  const kind = look.bowl;
  const zunari = kind ? kind === 'zunari' : hat === 'kabuto' && (look.vi || 0) % 2 === 1;
  const lacqHelm = !!kind || hat === 'kabuto_r' || hat === 'kabuto_suwa' || hat === 'kabuto_t' || hat === 'kabuto_shida' || hat === 'kabuto_tentsuki' || hat === 'kabuto_sanada' || hat === 'kabuto_shika' || hat === 'kabuto_bari';
  // 名将の鉢は六種類。錣と眉庇は共通で、頂点数を増やさず輪郭を変える。
  const kiyomasa = kind === 'kiyomasa_eboshi';
  const noshi = kind === 'noshi_eboshi', coveredSuji = kind === 'suji' && look.sujiPlates === 61;
  const tall = kiyomasa || kind === 'eboshi' || kind === 'namazu' || kind === 'toppai' || noshi, height = kiyomasa ? 0.6 : kind === 'toppai' ? 0.24 : noshi ? 0.6 : kind === 'namazu' ? 0.73 : 0.38;
  // 伝来具足の間数を指定した筋兜は、板の継ぎ目を実際の隆起にする。
  // 一間を三分割し、鉢へまとめる。近景・遠景とも同じ本数で、形は既存の仕組みで共有する。
  const sujiPlates = kind === 'suji' && [12, 40, 52, 62].includes(look.sujiPlates) ? look.sujiPlates : 0;
  // 実測高のある筋兜だけ浅い鉢へ。最後の高さ九割の縮小を先に戻す。
  // 八幡座と篠垂も同じ鉢の面へ合わせ、形は生成時に共有する。
  const bowlRise = kind === 'suji' && look.bowlHeight > 0 ? look.bowlHeight / 0.9 : 0.19 * (zunari ? 0.86 : 0.94);
  const bowlSegments = sujiPlates ? sujiPlates * 3 : hi ? (kind || look.detail85 ? 24 : 32) : 12;
  // 八幡座の内側まで鉢で塞がず、天辺の穴を開ける。穴径は一般的な構造による復元。
  // https://www.kazo-dmuseum.jp/04visit/02castle/05-05-01.htm
  // 同じ分割数の鉢と既存の金具を生成時に結合し、近遠で穴の有無を変えない。
  const takigawaHelm = S.quality === 'high' && kind === 'suji' && look.crest === 'takigawa_buffalo';
  const tehen = kind === 'suji' && (look.tehenHole || takigawaHelm);
  const crownAngle = tehen ? Math.asin(0.015 / 0.19) : 0;
  const bowlShaped = !tall && (!kind || kind === 'suji' || kind === 'zunari') && !sujiPlates && !coveredSuji && !takigawaHelm;
  // 天辺の高さ（八幡座の輪を載せる所）
  const bowlTop = bowlShaped ? (zunari ? bowlRise * 0.8 + 0.008 : bowlRise + 0.02) : bowlRise * Math.cos(crownAngle);
  const bowl = tall ? new CylinderG41(kind === 'namazu' ? 0.18 : 0.018, kind === 'namazu' ? 0.12 : 0.19, height, hi ? 16 : 10, 3, !noshi) : new SphereG41(0.19, takigawaHelm ? 32 : coveredSuji ? 61 : bowlSegments, hi ? (kind ? 8 : 9) : 5, Math.PI, Math.PI * 2, crownAngle, Math.PI / 2 - crownAngle);
  if (tall) {
    bowl.scale(1, 1, kind === 'namazu' ? 0.34 : 0.85);
    bowl.translate(0, height / 2, 0);
    if (noshi) {
      // 前からは細く、横からは後ろへ反る長烏帽子。鯰尾の横に広い頂部とは分ける。
      // 三段の輪をそのまま使い、近景・遠景とも結合済みの形と共通の金材質を保管する。
      const points = bowl.attributes.position;
      for (let i = 0; i < points.count; i++) {
        const t = points.getY(i) / height;
        points.setX(i, points.getX(i) * (1 - 0.45 * t));
        points.setZ(i, points.getZ(i) - 0.17 * t * t);
      }
      bowl.computeVertexNormals();
    }
  }
  else {
    if (sujiPlates) {
      const p = bowl.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const ridge = (i % (bowlSegments + 1)) % 3 === 1 ? 1.012 : 1;
        p.setXYZ(i, p.getX(i) * ridge, p.getY(i), p.getZ(i) * ridge);
      }
      bowl.computeVertexNormals();
    }
    bowl.scale(kind === 'namban' ? 0.95 : 1, bowlRise / 0.19, 1.05);
    // 伝秀久所用の編笠形を、同じ鉢の頂点だけで略復元。生成した頭の形を使い回す。
    if (kind === 'sengoku_kasa') {
      const p = bowl.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const t = Math.min(1, Math.max(0, p.getY(i) / bowlRise));
        const cone = (1 - t) / Math.max(0.06, Math.sqrt(Math.max(0, 1 - t * t)));
        const fold = Math.max(0, (t - 0.72) / 0.28);
        p.setXYZ(i, p.getX(i) * cone, 0.29 * t - 0.045 * fold * fold,
          p.getZ(i) * cone - 0.065 * fold * fold);
      }
      bowl.computeVertexNormals();
    }
    // つるんと丸いお椀にしない（11/1 kaito）：筋兜は板の継ぎ目の筋を立て、天辺（八幡座）へ少し尖らせる。
    //   頭形は天辺を平たく後ろへ流し、前から後ろへ通る鎬（しのぎ）を一本立てる。形を組む時だけの変形で、面の数は同じ
    if (bowlShaped) {
      const p = bowl.attributes.position, cols = bowlSegments + 1;
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const t = Math.max(0, Math.min(1, y / bowlRise));
        if (zunari) {
          y *= 1 - 0.2 * t * t;
          z -= 0.03 * t * t;
          y += 0.008 * Math.max(0, 1 - Math.abs(x) / 0.03) * t;
        } else {
          y += 0.02 * Math.max(0, (t - 0.9) / 0.1) ** 2;
          const ridge = hi && (i % cols) % 2 === 1 && t < 0.97 ? 1.012 : 1;
          x *= ridge; z *= ridge;
        }
        // 後ろの鉢は少し張り、錣の上へかぶさる
        if (z < 0) z *= 1.04;
        p.setXYZ(i, x, y, z);
      }
      bowl.computeVertexNormals();
    }
    if (kind === 'momonari') {
      const p = bowl.attributes.position;
      // 11/2：天辺だけを三乗で 13cm 伸ばすと砲弾のように尖って見えた。米子市の桃形兜（安土桃山・文化遺産オンライン）は高さ 21.6cm・奥行 25.9cm で、
      //   先は球に近い桃の形。伸びを 10cm・肩から緩やかに（2.5 乗）
      for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.1 * Math.pow(Math.max(0, p.getY(i) / 0.18), 2.5));
      bowl.computeVertexNormals();
    }
  }
  const helmMat = kind === 'namazu' || noshi ? MK.gold : lacqHelm ? MK.lac : MK.iron;
  parts.push(P(at(bowl, 0, 1.66, 0), iron, { mk: helmMat, reg: takigawaHelm || coveredSuji ? 'lacq' : kind ? (kind === 'suji' && !sujiPlates ? 'suji' : 'lacq') : zunari ? 'iron' : 'suji', ru: [0, 1] }));
  if (hi && kind === 'momonari' && look.momonariHagi) {
    // 雑賀の堀だけ、滑らかな一体の鉢へ鉄板の中央の矧ぎ目を補う。
    // 文化庁「桃形兜」の中央・側面の矧ぎ合わせを構造の手掛かりとする。
    // https://online.bunka.go.jp/db/heritages/detail/539848
    // 所用兜の再現ではない。黒漆の細い鎬を既存の頭へ結合し、形・材質を共有する。
    // 左右二面を中央で合わせ、単なる金の飾り筋にはしない。
    for (const sd of [-1, 1]) {
      const seam = surf(1, 16, (u, v) => {
        const angle = (v - .5) * Math.PI, y = .19 * .94 * Math.cos(angle);
        return [sd * u * .004, 1.66 + y + .13 * Math.pow(y / .18, 3) + (1 - u) * .004,
          .19 * 1.05 * Math.sin(angle) + (1 - u) * .003 * Math.sin(angle)];
      });
      // 左右で面の向きをそろえ、片側だけ裏面にならないようにする。
      if (sd > 0) {
        const ix = seam.index.array;
        for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 2]] = [ix[i + 2], ix[i]];
        seam.computeVertexNormals();
      }
      parts.push(P(seam, iron, { mk: MK.lac, reg: 'lacq' }));
    }
  }
  if (takigawaHelm) {
    // 筋は矧板の縁の折り立て。平面の筋模様を重ねず、黒漆の細い稜線で補う。
    // 千葉県立中央博物館 大多喜城分館「甲冑とは何か」の筋兜の構造を参考にした復元。
    // https://www.chiba-muse.or.jp/SONAN/kikaku/yoroi/sub0001.htm
    // 三十二間・筋の高さは一益の所用品を特定した数値ではない。
    // 鉢と同じ緯線に頂点を置き、筋が曲面から浮かないようにする。
    // 兜へ結合して保存するため、描く回数や毎コマの処理は増やさない。
    const bands = hi ? 8 : 5;
    for (let i = 0; i < 32; i++) {
      const a = i * Math.PI * 2 / 32;
      const rib = surf(2, bands, (u, v) => {
        const th = crownAngle + v * (Math.PI / 2 - crownAngle);
        const raised = u === .5 ? .0015 : -.001;
        const r = (.19 + raised) * Math.sin(th);
        const angle = a + (.5 - u) * .0014 / Math.max(.015, r);
        return [Math.sin(angle) * r, 1.66 + (.19 + raised) * .94 * Math.cos(th), Math.cos(angle) * r * 1.05];
      });
      parts.push(P(rib, iron, { mk: MK.lac, reg: 'lacq' }));
    }
    // 笠印付鐶：鉢の後正中へ、座金・留め軸と垂れた鐶を補う。
    // 上記博物館の筋兜の解説に基づく一般的な構造。寸法・色は一益の所用品の実測ではない。
    // 高画質の専用兜だけに結合し、近景・遠景とも保存済みの形を使う。
    parts.push(P(at(new CylinderG41(.015, .015, .004, 10), 0, 1.755, -.173, Math.PI / 2), iron, { mk: MK.lac, reg: 'lacq' }));
    parts.push(P(limb([0, 1.755, -.171], [0, 1.755, -.192], .006, .006, 6), 0x2a2622, { mk: MK.iron, reg: 'iron' }));
    parts.push(P(at(new TorusG41(.0215, .0035, 5, 12), 0, 1.734, -.19), 0x2a2622, { mk: MK.iron, reg: 'iron' }));
    // 穴の内壁から暗い裏地へ続ける。近景・遠景とも兜へ結合して保存し、材質・描く回数は増やさない。
    const wall = new THREE.LatheGeometry([
      new THREE.Vector2(.015, 1.838), new THREE.Vector2(.015, 1.821),
    ], 12);
    parts.push(P(wall, iron, { mk: MK.lac, reg: 'lacq' }));
    parts.push(P(at(new THREE.CircleGeometry(.016, 12), 0, 1.821, 0, -Math.PI / 2), 0x24201c, { mk: MK.cloth, reg: 'cloth' }));
  }
  if (kind === 'tokan') {
    // 丹羽家伝来の唐冠兜を参考とする復元。低い鉢の上に冠を重ね、左右へ纓を延ばす。
    // 筋兜の金の筋は足さない。近景・遠景とも既存の頭の形へ結合し、材質と保管を共用する。
    const crown = new CylinderG41(.115, .155, .19, hi ? 12 : 8, 1);
    crown.scale(1, 1, .78);
    parts.push(P(at(crown, 0, 1.88, -.015), iron, { mk: MK.lac, reg: 'lacq' }));
    for (const sd of [-1, 1]) {
      const outline = [[.09, .015], [.22, .04], [.34, .12], [.44, .24],
        [.46, .235], [.43, .13], [.34, .04], [.21, -.025], [.09, -.03]];
      const wing = new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(sd * x, y))),
        { depth: .012, bevelEnabled: false, steps: 1, curveSegments: 2 });
      parts.push(P(at(wing, 0, 1.85, -.045), iron, { mk: MK.lac, reg: 'lacq' }));
      // 金花猫塗の斑を少数の金箔片で補う。配置・大きさは実測ではない。
      for (let i = 0; i < 3; i++)
        parts.push(P(at(new BoxG41(.012, .018, .002), sd * (.19 + i * .075),
          1.87 + i * .045, -.031, 0, 0, sd * (.2 + i * .15)), gold, { mk: MK.gold }));
    }
  }
  if (coveredSuji) {
    // 手取川の謙信の総覆輪。鉢と同じ曲面に細い金の縁を六十一本通す。
    // 組み立て時だけ作って頭の形へ結合し、共通材質・既存の形の保管を使う。
    const edges = [], steps = hi ? 8 : 5;
    for (let i = 0; i < 61; i++) {
      const edge = new SphereG41(0.191, 1, steps,
        Math.PI + i * Math.PI * 2 / 61 - 0.0045, 0.009, 0, Math.PI / 2);
      edge.scale(1, 0.94, 1.05); edge.translate(0, 1.66, 0);
      edges.push(edge);
    }
    const edging = mergeGeometries(edges);
    edges.forEach(edge => edge.dispose());
    parts.push(P(edging, gold, { mk: MK.gold }));
  }
  // 天辺の穴を囲む八幡座。穴の縁に据え、遠くでも金具と穴を保つ。
  if ((hi || tehen) && (!kind || kind === 'suji')) parts.push(P(at(new TorusG41(0.022, 0.007, 5, 12), 0, 1.66 + bowlTop - 0.003, 0, Math.PI / 2), T >= 2 ? gold : brass, { mk: MK.gold }));
  if (hi || sujiPlates) {
    // 比叡山の信長・光秀の腰巻は、距離で消さず黒漆の鉢と同じ仕上げにする。
    // 鉢と同じ前後の伸びへ合わせる。寸法は復元、生成時に既存の兜へ結合して共有する。
    const band = new CylinderG41(0.194, 0.196, 0.026, hi ? 32 : 12, 1, true);
    if (sujiPlates) band.scale(1, 1, 1.05);
    parts.push(P(at(band, 0, 1.672, 0), iron, { mk: lacqHelm ? MK.lac : MK.iron, reg: sujiPlates ? 'lacq' : 'iron' }));
  }
  if (hi) {
    // 篠垂（前の金の筋）：侍大将から
    if (T >= 2 && !zunari && !coveredSuji && (!kind || kind === 'suji') && look.shinodare !== false && look.crest !== 'oda_kuwa') for (const a of [-0.28, 0, 0.28]) {
      if (takigawaHelm) {
        // 大滝寺の一益：直線の棒は中央が鉢に埋まるため、曲面に沿う薄い筋金にする。
        // 山口県の文化財解説にある篠垂を参考にした復元。本人の所用品・寸法の特定ではない。
        // https://bunkazai.pref.yamaguchi.lg.jp/sp/bunkazai/summary.asp?mid=70099
        // 既存の兜へ結合・保存する。材質・描く回数・毎コマの処理は増やさない。
        const strip = surf(2, 8, (u, v) => {
          const ph = 1.2 - .85 * v, width = .007 + .005 * v;
          const radius = .192 * Math.cos(ph);
          const angle = a + (.5 - u) * width / radius;
          const crown = u === .5 ? .0008 : 0;
          return [Math.sin(angle) * (radius + crown),
            1.66 + (.19 * .94 + crown) * Math.sin(ph),
            Math.cos(angle) * (radius + crown) * 1.05];
        });
        parts.push(P(strip, gold, { mk: MK.gold }));
      } else {
        const q = (ph) => [0.192 * Math.sin(a) * Math.cos(ph), 1.66 + bowlRise * Math.sin(ph), 0.192 * 1.05 * Math.cos(a) * Math.cos(ph)];
        parts.push(P(limb(q(1.2), q(0.35), 0.0035, 0.006, 4), gold, { mk: MK.gold }));
      }
    }
  }
  // 眉庇（前の庇）：少し反らせ、縁に金の覆輪
  const visorSegments = takigawaHelm ? 10 : hi ? 10 : 5;
  const visor = arcCyl(0.198, 0.235, 0.05, visorSegments, Math.PI * 0.62, 0);
  if (takigawaHelm) {
    // 大滝寺の一益：眉庇を裏から透ける一枚面にせず、裏面と板の小口を補う。
    // 千葉県立中央博物館「甲冑の構成」の鉄板製の真向（眉庇）を参考にした復元。
    // https://www.chiba-muse.or.jp/SONAN/kikaku/yoroi/sub0003.htm
    // 厚さは補完。高画質の近景・遠景で同じ形を保存し、既存の兜へ結合する。
    const inside = visor.clone(), outer = visor.attributes.position, inner = inside.attributes.position;
    for (let i = 0; i < inner.count; i++) {
      const x = inner.getX(i), z = inner.getZ(i), scale = 1 - .002 / Math.hypot(x, z);
      inner.setX(i, x * scale); inner.setZ(i, z * scale);
    }
    const index = inside.index.array;
    for (let i = 0; i < index.length; i += 3) {
      const t = index[i]; index[i] = index[i + 2]; index[i + 2] = t;
    }
    inside.computeVertexNormals();
    const edgePositions = [], row = visorSegments + 1;
    const edge = (a, b) => {
      for (const [p, i] of [[outer, a], [outer, b], [inner, a], [outer, b], [inner, b], [inner, a]]) {
        edgePositions.push(p.getX(i), p.getY(i), p.getZ(i));
      }
    };
    for (let i = 0; i < visorSegments; i++) {
      edge(i, i + 1); edge(row + i + 1, row + i);
    }
    edge(row, 0); edge(visorSegments, row + visorSegments);
    const edging = new THREE.BufferGeometry();
    edging.setAttribute('position', new THREE.Float32BufferAttribute(edgePositions, 3));
    edging.computeVertexNormals();
    // 真向も金具廻りとして表裏を革で包む復元。既存の面を使い、形は増やさない。
    parts.push(P(at(inside, 0, 1.672, .012, -.22), 0x39312a, { mk: MK.cloth, reg: 'cloth' }),
      P(at(edging, 0, 1.672, .012, -.22), iron, { mk: MK.lac, reg: 'lacq' }));
  }
  parts.push(P(at(visor, 0, 1.672, 0.012, -0.22), takigawaHelm ? 0x39312a : iron,
    takigawaHelm ? { mk: MK.cloth, reg: 'cloth' } : { mk: MK.lac, reg: 'lacq' }));
  if ((hi || tehen) && T >= 1) { const vr = arcRing(0.235, 0.004, Math.PI * 0.62, 0, 10); vr.translate(0, -0.025, 0); parts.push(P(at(vr, 0, 1.672, 0.012, -0.22), T >= 2 ? gold : brass, { mk: MK.gold })); }
  // 錣（しころ）：首の後ろと横を守る段。顔の前は開ける。一段ずつ小札と威糸
  // 比叡山の信長は小形、光秀は切付小札の錣。遠景でも四段と首を覆う長さを保つ。
  // 一段の周方向の分割数だけは既存の近遠の値を使い、形・材質の共有も保つ。
  const compactShikoro = look.shikoroStyle === 'compact';
  const kiritsukeShikoro = hi && look.shikoroStyle === 'kiritsuke';
  const kozaneShikoro = hi && compactShikoro && look.honkozane;
  // 比叡山の信長の小形の錣にも、胴・大袖とそろう紺糸の厚みを補う復元案。
  // 光秀の紅糸と作り方を共用する。札頭の刻みは切付小札の指定だけに留める。
  const denseShikoroLace = kiritsukeShikoro || (hi && compactShikoro && look.honkozane);
  // 刻みや紅糸の厚みは近景だけ。四段の輪郭は距離で変えない。
  const threeRows = look.shikoroRows === 3;
  // 伝恒興所用の五段錣だけ。既存の弧板を結合・保存し、ほかの将の輪郭は保つ。
  const ikedaFiveRows = (look.face === 'g:池田恒興' || look.face === 'g:今川義元' || look.face === 'g:松平元康') && look.shikoroRows === 5;   // 元康は金陀美具足の錣五段   // 義元の五枚兜（信長公記）も同じ形
  const shikoroStyle = ['compact', 'kiritsuke'].includes(look.shikoroStyle) ? (T >= 2 ? 'kebiki' : 'sugake') : look.shikoroStyle ?? (T >= 2 ? 'kebiki' : 'sugake');
  const shikoroLace = look.shikoroLace ?? lace;
  // 四段を指定した復元具足は、遠景でも最下段を省かず首を覆う長さを保つ。
  const n = ikedaFiveRows ? 5 : threeRows ? 3 : look.shikoroRows === 4 || takigawaHelm || hi || compactShikoro || look.shikoroStyle === 'kiritsuke' ? 4 : 3;
  const shikoroStep = compactShikoro ? 0.012 : 0.024, shikoroHeight = compactShikoro ? 0.72 : 1;
  const shikoroSegments = kiritsukeShikoro || kozaneShikoro ? 72 : takigawaHelm || hi ? 16 : 8;
  for (let i = 0; i < n; i++) {
    const step = ikedaFiveRows ? i * 0.8 : threeRows ? i * 1.5 : i;
    const rt = 0.2 + step * shikoroStep, rb = 0.222 + step * shikoroStep;
    const height = (ikedaFiveRows ? 0.052 : threeRows ? 0.084 : 0.066) * shikoroHeight, span = Math.PI * 1.42;
    const y = (threeRows ? 1.626 - i * 0.075 : 1.668 - ((ikedaFiveRows ? 0.026 : 0.033) + step * 0.056) * shikoroHeight), z = -0.012 - step * shikoroStep * 0.5;
    const sk = arcCyl(rt, rb, height, shikoroSegments, span, Math.PI);
    if (takigawaHelm) {
      // 錣の札を裏から透ける一枚面にせず、裏面と上下・左右の小口を補う。
      // 千葉県立中央博物館「甲冑の構成」の札の説明を参考にした復元。
      // https://www.chiba-muse.or.jp/SONAN/kikaku/yoroi/sub0003.htm
      // 板厚・四段の構成は所用品の実測ではない。兜へ結合・保存し、材質も共用する。
      const inside = sk.clone(), outer = sk.attributes.position, inner = inside.attributes.position;
      for (let j = 0; j < inner.count; j++) {
        const x = inner.getX(j), z = inner.getZ(j), scale = 1 - .002 / Math.hypot(x, z);
        inner.setX(j, x * scale); inner.setZ(j, z * scale);
      }
      const index = inside.index.array;
      for (let j = 0; j < index.length; j += 3) {
        const t = index[j]; index[j] = index[j + 2]; index[j + 2] = t;
      }
      inside.computeVertexNormals();
      const edgePositions = [], stride = shikoroSegments + 1;
      const edge = (a, b) => {
        for (const [p, j] of [[outer, a], [outer, b], [inner, a], [outer, b], [inner, b], [inner, a]]) {
          edgePositions.push(p.getX(j), p.getY(j), p.getZ(j));
        }
      };
      for (let j = 0; j < shikoroSegments; j++) {
        edge(j, j + 1); edge(stride + j + 1, stride + j);
      }
      edge(stride, 0); edge(shikoroSegments, stride + shikoroSegments);
      const edging = new THREE.BufferGeometry();
      edging.setAttribute('position', new THREE.Float32BufferAttribute(edgePositions, 3));
      edging.computeVertexNormals();
      parts.push(P(at(inside, 0, y, z), iron, { mk: MK.lac, reg: 'lacq' }),
        P(at(edging, 0, y, z), iron, { mk: MK.lac, reg: 'lacq' }));
    }
    if (kozaneShikoro) {
      // 信長の小形の錣も一枚板にせず、本小札を重ねた外面として補う。
      // 二十四枚・重ね代二ミリは描画上の復元。切付小札の札頭の刻みとは分ける。
      // 生成時だけ加工し、既存の兜の形・材質へ結合して使い回す。
      const p = sk.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const x = p.getX(k), z = p.getZ(k), r = Math.hypot(x, z);
        const phase = (k % 73) % 3;
        if (!r || !phase) continue;
        const scale = 1 + phase * 0.001 / r;
        p.setXYZ(k, x * scale, p.getY(k), z * scale);
      }
      sk.computeVertexNormals();
    }
    if (kiritsukeShikoro) {
      // 光秀の切付小札の錣。一枚板の札頭だけを刻み、別々の小札にはしない。
      // 二十四山・谷の深さ四ミリは実測ではない復元。上端の頂点列だけを加工する。
      const p = sk.attributes.position;
      for (let k = 0; k <= 72; k += 3) p.setY(k, p.getY(k) - 0.004);
      sk.computeVertexNormals();
    }
    const row = 7 - i;
    parts.push(P(at(sk, 0, y, z), iron, { mk: MK.lac, reg: shikoroStyle, c2: shikoroLace, mk2: MK.cloth, rv: [row / 8, (row + 1) / 8], ru: [0, 0.6] }));
    if (denseShikoroLace) {
      // 紺糸・紅糸は板の反りに沿わせる。二十四列・太さ・通し方は実測でなく復元。
      // 近い兜を作る時だけ既存の共有形・布材質へ結合し、描く回数を増やさない。
      const pitch = span / 24;
      for (let k = 0; k < 24; k++) {
        const a = Math.PI - span / 2 + (k + 0.5) * pitch;
        // 段ごとに途切れていた糸を、裾の外へ回して次段の上端へ渡す。
        // 次段は半径だけでなく中心も後ろへずれるので、接続端の座標もそろえる。
        // 通し方・寸法は復元。既存の糸の断面を延ばし、描画の束と材質は増やさない。
        const profile = [];
        if (i < n - 1) profile.push(
          new THREE.Vector2(rt + shikoroStep + 0.002, -0.056 * shikoroHeight + height / 2 - 0.004),
          new THREE.Vector2(rb + 0.004, -height / 2 - 0.002),
        );
        profile.push(
          new THREE.Vector2(rb + 0.002, -height / 2 + 0.002),
          new THREE.Vector2(rt + 0.002, height / 2 - 0.004),
        );
        const cord = new THREE.LatheGeometry(profile, 2, a - pitch * 0.41, pitch * 0.82);
        if (i < n - 1) {
          const p = cord.attributes.position;
          for (let v = 0; v < p.count; v += profile.length) p.setZ(v, p.getZ(v) - shikoroStep * 0.5);
          cord.computeVertexNormals();
        }
        parts.push(P(at(cord, 0, y, z), lace, { reg: 'cord' }));
      }
    }
  }
  if (hi && look.shikoroStyle === 'kebiki' && !threeRows && !look.doubleShikoro) {
    // 雑賀の堀だけに指定する毛引威。細かな縦糸で錣の段を綴る復元案。
    // https://www.touken-world.jp/tips/59008/
    // 薄い面を頭の共有形へ一度だけ結合し、兜と同じ縮尺・骨で動かす。
    // 既存の布材質を使い、描画回数と毎コマの処理は増やさない。
    const count = 64, span = Math.PI * 1.42;
    for (let i = 0; i < n; i++) for (let j = 0; j < count; j++) {
      const angle = Math.PI - span / 2 + (j + .5) * span / count;
      const cord = surf(1, 1, (u, v) => {
        const a = angle + (u - .5) * span / count * .78;
        const r = .222 + i * .024 - v * .022 + .003;
        return [Math.sin(a) * r, 1.635 - i * .056 - .033 + v * .066,
          Math.cos(a) * r - .012 - i * .012];
      });
      parts.push(P(cord, lace, { mk: MK.cloth, reg: 'cord' }));
    }
  }
  if (hi && look.shikoroStyle === 'sugake' && !threeRows && !look.doubleShikoro) {
    // 雑賀の佐久間だけの復元。段の表へ二筋ずつの糸を通す。
    // 上越市の茶糸素懸威具足の解説を構造の参考とし、所用品とは断定しない。
    // https://www.city.joetsu.niigata.jp/site/cultural-property/cultural-property-city325.html
    // 頭の共有形へ一度だけ結合し、兜とともに縮める。材質・毎コマの処理は増やさない。
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < 6; j++) for (const offset of [-.025, .025]) {
      const angle = Math.PI * (.4 + j * 1.2 / 5) + offset;
      const point = (t) => {
        const r = .217 + i * .024 + t * .024;
        return [Math.sin(angle) * r, 1.635 - i * .056 - t * .056,
          Math.cos(angle) * r - .012 - (i + t) * .012];
      };
      parts.push(P(limb(point(0), point(1), .003, .003, 4), lace, { mk: MK.cloth, reg: 'cord' }));
    }
  }
  // 伝謙信所用兜の二重錣。外の笠状の錣の内側に、首へ沿う二段を補う。
  // https://uesugi-keishoden.jp/
  // 内錣の段数・寸法と配色は復元案。外錣の下から裾が見え、顔の前は開けておく。
  // 頭の共有形へ結合し、材質と描画回数・毎コマの更新は増やさない。
  if (look.doubleShikoro) for (let i = 0; i < 2; i++) {
    const sk = arcCyl(0.178 + i * 0.008, 0.192 + i * 0.008, 0.066,
      hi ? 16 : 8, Math.PI * 1.42, Math.PI);
    parts.push(P(at(sk, 0, 1.432 - i * 0.056, -0.014), iron,
      { mk: MK.lac, reg: shikoroStyle, c2: shikoroLace, mk2: MK.cloth,
        rv: [(5 - i) / 8, (6 - i) / 8], ru: [0, 0.6] }));
  }
  if (takigawaHelm) {
    // 一益の錣の裾に菱縫を補う。既存の段の模様だけでは裾の交差する緒が出ない。
    // 刀剣ワールド所蔵「黒漆塗本小札紺糸威丸胴具足」の錣を参考にした構造の復元。
    // https://www.touken-world.jp/search-armor/toseigusoku/57876/
    // 色・数・一段の縫い方は補完で、一益の所用品を特定しない。共用の兜へ結合して保存する。
    const last = n - 1, segments = shikoroSegments, span = Math.PI * 1.42;
    const start = Math.PI - span / 2, step = span / segments;
    const point = (angle, down) => {
      // 錣は多角形。円の外周に置くと面から浮くため、実際の板の面へ沿わせる。
      const mid = start + (Math.floor((angle - start) / step) + .5) * step;
      const radius = (.2 + last * .024 + .022 * down) * Math.cos(step / 2) / Math.cos(angle - mid) + .003;
      return [Math.sin(angle) * radius, 1.635 - last * .056 + .033 - .066 * down,
        Math.cos(angle) * radius - .012 - last * .012];
    };
    for (let j = 0; j < segments; j++) {
      const angle = start + (j + .5) * step;
      for (const sd of [-1, 1]) {
        parts.push(P(limb(point(angle - sd * .033, .56), point(angle + sd * .033, .89), .0025, .0025, 4), lace, { mk: MK.cloth, reg: 'cord' }));
      }
    }
  }
  // 吹返し：錣の端を外へ折り返した板。侍大将からは家紋の金具
  // 謙信の伝来兜は上二枚を別々に折り返す。段の位置と寸法は復元案。
  const fukiRows = look.fukigaeshiRows === 2 ? 2 : 1;
  for (const sd of [1, -1]) for (let fi = 0; fi < fukiRows; fi++) {
    // 錣の上の二段の前の端から、外へ（少し後ろへ）折り返した板。錣に付けて浮かせない
    const th = sd * Math.PI * 0.29, ry = Math.atan2(0.85, sd * 0.5);
    const fr = 0.212 + fi * 0.036;
    const fy = fukiRows === 2 ? 1.626 - fi * 0.075 : 1.6;
    const fh = fukiRows === 2 ? 0.068 : 0.1;
    const ex = Math.sin(th) * fr, ez = Math.cos(th) * fr - 0.012 - fi * 0.018;
    const ox = Math.cos(ry), oz = -Math.sin(ry);   // 板の外への向き
    const fcol = hat === 'kabuto_t' ? gold : iron === 0x25282b ? 0x2a221c : iron;
    const fukiY = fukiRows === 2 ? fy : 1.65 - 0.05 * shikoroHeight;
    const fukiHeight = fh * shikoroHeight;
    const fk = new BoxG41(0.066, fukiHeight, 0.01, kiritsukeShikoro ? 18 : 1);
    if (kiritsukeShikoro) {
      // 光秀の吹返しも錣と同じ切付小札として補う。一枚板を保ち、上端だけに札頭を刻む。
      // 井伊美術館の解説を参考にした復元。六山・谷四ミリ・糸の配置は実測ではない。
      // https://www.ii-museum.jp/blank-27
      const p = fk.attributes.position;
      for (let k = 0; k < p.count; k++) {
        if (p.getY(k) <= 0) continue;
        const column = Math.round((p.getX(k) / 0.066 + 0.5) * 18);
        if (column % 3 === 0) p.setY(k, p.getY(k) - 0.004);
      }
      fk.computeVertexNormals();
    }
    parts.push(P(at(fk, ex + ox * 0.03, fukiY, ez + oz * 0.03, 0, ry, 0), fcol, { mk: MK.lac, reg: 'lacq' }));
    if (denseShikoroLace) {
      // 比叡山の信長の吹返しにも、錣とそろう紺糸の厚みを補う復元案。
      // 光秀の紅糸と共用し、小形の錣では板と同じ比率で糸を短くする。
      // 生成時に既存の頭の束へ結合し、形と布材質を共有する。
      // 外端の覆輪とは間を開け、札頭の刻みも糸で埋めない。
      const nx = Math.sin(ry), nz = Math.cos(ry);
      for (let k = 0; k < 6; k++) {
        const x = -0.0275 + k * 0.011;
        const cord = new BoxG41(0.007, fukiHeight * 0.82, 0.003);
        parts.push(P(at(cord, ex + ox * (0.03 + x) + nx * 0.0065, fukiY - 0.002,
          ez + oz * (0.03 + x) + nz * 0.0065, 0, ry, 0), shikoroLace, { reg: 'cord' }));
      }
    }
    if (takigawaHelm) {
      // 大滝寺の一益：吹返しの包革と覆輪を、近景・遠景とも残す。
      // 千葉県立中央博物館「甲冑の構成」の革所・金具廻りを参考にした一般的な復元。
      // https://www.chiba-muse.or.jp/SONAN/kikaku/yoroi/sub0003.htm
      // 無地の革の色・縁の仕様は所用品の実測ではない。兜へ結合して共用する。
      const nx = Math.sin(ry), nz = Math.cos(ry);
      // 表だけでなく裏も包む。薄い板二枚を兜へ結合し、毎コマは作らない。
      for (const face of [-1, 1]) {
        parts.push(P(at(new BoxG41(.054, .086, .002),
          ex + ox * .03 + nx * .006 * face, 1.6, ez + oz * .03 + nz * .006 * face, 0, ry, 0),
        0x39312a, { mk: MK.cloth, reg: 'cloth' }));
      }
      for (const dy of [-.049, .049]) {
        parts.push(P(at(new BoxG41(.066, .004, .013),
          ex + ox * .03, 1.6 + dy, ez + oz * .03, 0, ry, 0), T >= 2 ? gold : brass, { mk: MK.gold }));
      }
    }
    if ((hi || takigawaHelm) && T >= 1) {
      // 縁の覆輪と、家紋の金具
      parts.push(P(at(new BoxG41(0.006, fukiHeight + 0.002, 0.013), ex + ox * 0.063, fukiY, ez + oz * 0.063, 0, ry, 0), T >= 2 ? gold : brass, { mk: MK.gold }));
      // 比叡山の四将には、本人の家紋金具として未確認の丸い飾りを補わない。
      if (fi === 0 && look.fukigaeshiBadge !== false) {
        const nx = Math.sin(ry), nz = Math.cos(ry);   // 板の面の向き（前）
        const dk = new CylinderG41(0.019, 0.019, 0.006, 12); dk.rotateX(Math.PI / 2); dk.rotateY(ry);
        parts.push(P(at(dk, ex + ox * 0.034 + nx * 0.008, fukiY + 0.01 * shikoroHeight, ez + oz * 0.034 + nz * 0.008), T >= 2 ? gold : brass, { mk: MK.gold }));
      }
    }
  }
  if (S.quality === 'high' && look.crest === 'takigawa_buffalo') {
    // 大滝寺の一益：面頬を省いた顔にも忍緒を回し、兜を顎の下で留める。
    // 千葉県立総南博物館「忍緒」：https://www.chiba-muse.or.jp/SONAN/kikaku/yoroi/sinobinoo.htm
    // 色・通し方・結びは復元案。兜の形へ結合して保存し、頭の動きに追従させる。
    const cord = look.lace || 0x24242a;
    for (const sd of [-1, 1]) {
      const points = [[sd * .15, 1.66, .015], [sd * .125, 1.55, .105], [sd * .022, 1.48, .11]];
      for (let i = 0; i < points.length - 1; i++) {
        parts.push(P(limb(points[i], points[i + 1], .008, .008, 5), cord, { mk: MK.cloth, reg: 'cord' }));
      }
      // 結び目から短い端を左右へ垂らす。喉を横切る長い棒にはしない。
      parts.push(P(limb([sd * .012, 1.48, .11], [sd * .045, 1.425, .115], .007, .005, 5), cord, { mk: MK.cloth, reg: 'cord' }));
    }
    parts.push(P(at(ball(.023, .012, .012, 8, 4), 0, 1.48, .11), cord, { mk: MK.cloth, reg: 'cord' }));
  }
  // 前立の台
  const disk = () => parts.push(P(at(new CylinderG41(0.03, 0.034, 0.014, hi ? 12 : 6), 0, 1.73, 0.19, Math.PI / 2 - 0.25), gold, { mk: MK.gold }));
  const kuwa = (s, c = gold, mk = MK.gold) => { for (const sd of [1, -1]) parts.push(P(at(kuwaBlade(s, sd), sd * 0.018, 1.735, 0.185, -0.42), c, { mk })); };
  if (hat === 'kabuto' && look.face === 'player' && !plainMe) { kuwa(1); disk(); }
  // 12/04 クラウドさ（1.11『武将の見た目（騎馬武者と分ける）』）：名の無い騎馬武者の鍬形は黒漆の練革（金の鍬形は名のある武将の印）。?k1204rider=0 で前
  if (hat === 'kabuto_m' && K1204_RIDER && !(typeof look.face === 'string')) kuwa(1, 0x14110f, MK.lac);
  else if (hat === 'kabuto_m') { kuwa(1); disk(); }
  if (hat === 'kabuto_b') { kuwa(1.5); disk(); }
  // 三日月の前立（侍大将）
  if (hat === 'kabuto_f') {
    disk();
    const pts = [];
    for (let i = 0; i <= 16; i++) { const a = Math.PI * 1.1 + (i / 16) * Math.PI * 0.8; pts.push([Math.cos(a) * 0.2, 0.2 + Math.sin(a) * 0.2]); }
    for (let i = 16; i >= 0; i--) { const a = Math.PI * 1.1 + (i / 16) * Math.PI * 0.8; pts.push([Math.cos(a) * 0.19, 0.25 + Math.sin(a) * 0.19]); }
    parts.push(P(at(blade(pts, 0.005), 0, 1.745, 0.2, -0.15), gold, { mk: MK.gold }));
  }
  // 脇立（家老）
  if (hat === 'kabuto_w') {
    kuwa(1.2); disk();
    for (const sd of [1, -1]) parts.push(P(at(blade([[0, 0], [0.03, 0], [0.06, 0.3], [0.03, 0.34], [0.0, 0.1]].map(([x, y]) => [x * sd, y]), 0.01), sd * 0.19, 1.76, 0.0, 0, 0, -sd * 0.15), 0x1a1616, { mk: MK.lac, reg: 'lacq' }));
  }
  // 日輪の前立（城主・国持大名）
  if (hat === 'kabuto_s') {
    kuwa(1.2);
    parts.push(P(at(new CylinderG41(0.12, 0.12, 0.02, 20), 0, 1.95, 0.18, Math.PI / 2), 0xb8231a, { mk: MK.lac }));
    parts.push(P(at(new TorusG41(0.125, 0.015, 4, 20), 0, 1.95, 0.19), gold, { mk: MK.gold }));
  }
  if (hat === 'kabuto_g') { kuwa(1.9); disk(); }
  // 赤備えの兜（山県昌景）：朱の鉢に金の大鍬形
  if (hat === 'kabuto_r') { kuwa(1.35); disk(); }
  // 諏訪法性の兜（武田勝頼）：白い毛（白熊）が背へ長く垂れ、金の鍬形と獅子の前立
  if (hat === 'kabuto_suwa') {
    kuwa(1.5);
    // 獅子の顔（金の打ち出し）：平たい顔に、張り出した眉・丸い目・獅子鼻・牙の見える口、まわりに巻き毛のたてがみ（丸い玉に点の目だけだと笑い顔に見える）
    parts.push(P(at(ball(0.052, 0.046, 0.022), 0, 1.79, 0.205), gold, { mk: MK.gold }));
    if (hi) {
      for (const sd of [-1, 1]) {
        parts.push(P(at(ball(0.02, 0.009, 0.012), sd * 0.02, 1.806, 0.224, 0, 0, sd * -0.35), gold, { mk: MK.gold }));   // 眉
        parts.push(P(at(ball(0.011, 0.009, 0.008), sd * 0.019, 1.796, 0.226), gold, { mk: MK.gold }));   // 目玉
        parts.push(P(at(ball(0.005, 0.005, 0.003), sd * 0.019, 1.796, 0.233), 0x1a1410, { mk: MK.lac }));   // 瞳
      }
      parts.push(P(at(ball(0.014, 0.011, 0.012), 0, 1.781, 0.232), gold, { mk: MK.gold }));   // 鼻
      parts.push(P(at(new BoxG41(0.03, 0.009, 0.01), 0, 1.767, 0.222), 0x2a1210, { mk: MK.lac }));   // 開いた口
      for (const sd of [-1, 1]) parts.push(P(at(new ConeG41(0.003, 0.01, 4), sd * 0.01, 1.765, 0.228, Math.PI), 0xe8e0c8, { mk: MK.lac }));   // 牙
      for (let k = 0; k < 11; k++) {   // たてがみの巻き毛
        const a = (k / 10) * Math.PI * 1.3 - Math.PI * 0.65;
        parts.push(P(at(ball(0.013, 0.013, 0.01), Math.sin(a) * 0.058, 1.79 + Math.cos(a) * 0.052, 0.198), gold, { mk: MK.gold }));
      }
    }
    // 11/2：白熊（ヤクの毛）は鉢の天辺から全体にかぶさり、横と後ろへ肩の下まで垂れる（諏訪法性の兜の伝わる姿・信玄公の像）。
    //   以前は後ろ半分に幅広の開いた円錐を並べ、横から見ると白い紙の束に見えた。細い閉じた房を二重に、耳の横から後ろまで巡らせる
    const N = hi ? 84 : 22;
    for (let i = 0; i < N; i++) {
      const row = i % 2, j = (i - row) / 2, M = Math.ceil(N / 2);
      const a = Math.PI * 0.32 + ((j + row * 0.5) / M) * Math.PI * 1.36;
      const back = Math.max(0, Math.cos(a - Math.PI));
      const len = (row ? 0.42 : 0.56) + ((i * 7) % 5) * 0.035 + back * 0.12;
      const hair = new ConeG41(hi ? 0.032 : 0.05, len, hi ? 4 : 3, 1);
      // 根元は鉢の肩（錣の上）。毛先は少し外へ開き、ゆるく背へ流れる
      hair.translate(0, -len / 2, 0); hair.rotateX(-0.1 - row * 0.08 - ((i * 3) % 4) * 0.025); hair.rotateY(a);
      const r0 = row ? 0.215 : 0.19;
      parts.push(P(at(hair, Math.sin(a) * r0, 1.8 - row * 0.03, Math.cos(a) * r0), (i * 5) % 3 ? 0xe8e4da : 0xd6d0c2, { reg: 'fur', dirt: 0.2 }));
    }
    // 鉢の上の毛：天辺から全体を覆い、前は眉庇の上で切る（顔と前立は隠さない）
    parts.push(P(at(new SphereG41(0.205, hi ? 18 : 8, 6, Math.PI * 0.8, Math.PI * 1.4, 0, Math.PI * 0.55), 0, 1.71, -0.005), 0xe8e4da, { reg: 'fur', dirt: 0.2 }));
    parts.push(P(at(new SphereG41(0.2, hi ? 14 : 6, 4, 0, Math.PI * 2, 0, Math.PI * 0.3), 0, 1.72, 0), 0xe8e4da, { reg: 'fur', dirt: 0.2 }));
  }
  // 歯朶の前立（徳川家康）：金の歯朶の葉を扇のように広げる
  if (hat === 'kabuto_shida') {
    disk();
    for (const sd of [1, -1]) for (let f = 0; f < 2; f++) {
      const base = sd * (0.25 + f * 0.35);
      for (let i = 0; i < (hi ? 11 : 5); i++) {
        const t = i / (hi ? 10 : 4);
        const ang = base + sd * t * 0.25;
        const R = 0.05 + t * 0.26;
        const cx = Math.sin(ang) * R, cy = Math.cos(ang) * R;
        const lf = ball(0.042 - t * 0.024, 0.011, 0.004, 5, 3);
        lf.rotateZ(-ang + sd * 0.9);
        parts.push(P(at(lf, cx, 1.76 + cy, 0.2 - t * 0.02), gold, { mk: MK.gold }));
        const lf2 = ball(0.036 - t * 0.02, 0.01, 0.004, 5, 3); lf2.rotateZ(-ang - sd * 0.9);
        parts.push(P(at(lf2, cx, 1.76 + cy, 0.2 - t * 0.02), gold, { mk: MK.gold }));
      }
      parts.push(P(at(new CylinderG41(0.004, 0.006, 0.3, 4), Math.sin(base + sd * 0.12) * 0.15, 1.76 + Math.cos(base + sd * 0.12) * 0.15, 0.2, 0, 0, -(base + sd * 0.12)), gold, { mk: MK.gold }));
    }
  }
  // 後光の前立（天下人）
  if (hat === 'kabuto_t') {
    kuwa(1.3); disk();
    for (let i = 0; i < 11; i++) {
      const a = -Math.PI / 2 + (i / 10) * Math.PI;
      const len = i % 2 ? 0.34 : 0.46;
      parts.push(P(at(new BoxG41(0.018, len, 0.012), Math.sin(a) * (0.2 + len / 2), 1.7 + Math.cos(a) * (0.2 + len / 2), -0.1, 0, 0, -a), gold, { mk: MK.gold }));
    }
  }
  // 天衝の前立（井伊直政）：金の大きな二本の板が、兜の前から高く立つ
  if (hat === 'kabuto_tentsuki') {
    disk();
    for (const sd of [1, -1]) {
      const pts = [[0, 0], [0.03, 0], [0.07, 0.2], [0.13, 0.46], [0.15, 0.56], [0.115, 0.55], [0.05, 0.28], [0.005, 0.06]].map(([x, y]) => [x * sd, y]);
      parts.push(P(at(blade(pts, 0.006), sd * 0.012, 1.745, 0.19, -0.2), gold, { mk: MK.gold }));
    }
  }
  // 鹿角（本多・真田）：黒い漆の角が兜の左右から枝を分けて立つ
  const antler = (col) => {
    for (const sd of [1, -1]) {
      const b0 = [sd * 0.1, 1.8, 0.1], b1 = [sd * 0.2, 1.98, 0.08], b2 = [sd * 0.27, 2.14, 0.0], b3 = [sd * 0.3, 2.26, -0.08];
      for (const [a, b, r1, r2] of [[b0, b1, 0.016, 0.013], [b1, b2, 0.013, 0.01], [b2, b3, 0.01, 0.005]]) parts.push(P(limb(a, b, r1, r2, hi ? 6 : 4), col, { mk: MK.lac, reg: 'lacq' }));
      // 枝（前へ一本・内へ一本）
      parts.push(P(limb(b1, [sd * 0.2, 2.1, 0.2], 0.01, 0.004, hi ? 5 : 3), col, { mk: MK.lac, reg: 'lacq' }));
      parts.push(P(limb(b2, [sd * 0.18, 2.24, 0.04], 0.008, 0.003, hi ? 5 : 3), col, { mk: MK.lac, reg: 'lacq' }));
      parts.push(P(at(ball(0.026, 0.02, 0.026), sd * 0.1, 1.8, 0.1), col, { mk: MK.lac }));
    }
  };
  if (hat === 'kabuto_shika') { antler(0x14110e); disk(); }
  // 真田の兜：鹿角に、前立は六文銭（金の銭を三つずつ二段）
  if (hat === 'kabuto_sanada') {
    antler(0x14110e);
    parts.push(P(at(new BoxG41(0.2, 0.12, 0.01), 0, 1.79, 0.2, -0.18), 0x14110e, { mk: MK.lac, reg: 'lacq' }));
    for (let i = 0; i < 6; i++) {
      const x = ((i % 3) - 1) * 0.06, y = 1.815 - Math.floor(i / 3) * 0.052;
      parts.push(P(at(new TorusG41(0.02, 0.0065, 4, hi ? 12 : 6), x, y, 0.21 - (y - 1.79) * 0.18, -0.18), gold, { mk: MK.gold }));
      if (hi) parts.push(P(at(new BoxG41(0.011, 0.011, 0.004), x, y, 0.213 - (y - 1.79) * 0.18, -0.18), 0x14110e, { mk: MK.lac }));
    }
  }
  // 馬藺の後立（木下藤吉郎）：細い金の串を背へ扇のように立て並べる
  if (hat === 'kabuto_bari') {
    kuwa(0.8); disk();
    const N = hi ? 29 : 11;
    for (let i = 0; i < N; i++) {
      const a = -Math.PI * 0.46 + (i / (N - 1)) * Math.PI * 0.92;
      const len = 0.5 + (i % 2) * 0.06;
      const g = new CylinderG41(0.0025, 0.006, len, 4); g.translate(0, len / 2, 0); g.rotateZ(-a);
      parts.push(P(at(g, 0, 1.78, -0.2), gold, { mk: MK.gold }));
    }
  }
  // 鯰尾の兜（前田利家）：銀に塗った長い鉢が、後ろへ反って高く伸びる
  if (hat === 'kabuto_namazu') {
    const g = new ConeG41(0.15, 0.62, hi ? 18 : 8, 3); g.scale(1, 1, 0.7);
    parts.push(P(at(g, 0, 2.04, -0.06, -0.18), 0xc8c4b8, { mk: MK.iron, reg: 'iron' }));
  }
  if (look.helmetCord) {
    // 比叡山の信長・光秀・勝家・信盛：鉢裏から頬の外を通り、顎下へ留める緒。口元は開ける。
    // 色と結び方は復元。近遠とも同じ輪郭で兜へ結合し、形・材質を共有する。
    // 足軽大将（look.helmetRope）は太い麻の縄（手本 ref5）
    const cc = look.helmetRope ?? lace, cr = look.helmetRope ? 0.0095 : 0.006;
    for (const sd of [-1, 1]) {
      const a = [sd * 0.155, 1.65, 0.025], b = [sd * 0.115, 1.52, 0.1], c = [0, 1.465, 0.11];
      parts.push(P(limb(a, b, cr, cr, 5), cc, { reg: 'cord' }));
      parts.push(P(limb(b, c, cr, cr, 5), cc, { reg: 'cord' }));
      parts.push(P(limb(c, [sd * 0.025, 1.42, 0.12], cr, cr * 0.7, 5), cc, { reg: 'cord' }));
    }
    parts.push(P(at(ball(cr * 1.9, cr * 1.5, cr * 1.5, 6, 4), 0, 1.465, 0.11), cc, { reg: 'cord' }));
  }
  // 兜の大きさを頭に合わせる：鉢の径は頭の一回り上（幅 27cm ほど）、錣の広がり・吹返しも同じ割合で。頭の中心を支点に縮める
  const KX = 0.84, KY = 0.9, cy = 1.6, cz = 0.01;
  for (let i = n0; i < parts.length; i++) {
    const p = parts[i].attributes.position, nn = parts[i].attributes.normal;
    for (let j = 0; j < p.count; j++) p.setXYZ(j, p.getX(j) * KX, cy + (p.getY(j) - cy) * KY, cz + (p.getZ(j) - cz) * KX);
    // 面の向きも縮めた割合で直す（形を割り直すと継ぎ目が出るので）
    if (nn) for (let j = 0; j < nn.count; j++) { const x = nn.getX(j) / KX, y = nn.getY(j) / KY, z = nn.getZ(j) / KX, l = Math.hypot(x, y, z) || 1; nn.setXYZ(j, x / l, y / l, z / l); }
  }
}

// 面頬（侍・武将）。full は鼻から下を覆う面、hanbo は目の下頬（頬・鼻・顎を覆い、口もとは開く鉄の打ち出し）。口髭をつける物も
const MASK_F = { w: 1, jaw: 1, chin: 1, cheek: 1, gaunt: 0, brow: 1, nose: 1, nw: 1 };
function menpoParts(look, parts, hi) {
  const col = look.menpo;
  const style = look.menpoStyle || 'full';
  // 面の一片：θ（左右）・φ（上下）の範囲で、顔から少し浮かせた曲面。in：裏（赤漆）は内へ寄せて面の向きを返す
  const piece = (t0, t1, p0, p1, nu, nv, lift = 0, inn = false) => {
    const g = surf(nu, nv, (u, v) => { const th = t0 + (t1 - t0) * u, ph = p0 + (p1 - p0) * v; const q = headPt(th, ph, MASK_F); const [dx, dz] = hdir(th); const k = 0.017 + 0.006 * Math.cos(th) + lift - (inn ? 0.003 : 0); return [q[0] + dx * k, q[1] - 0.004, q[2] + dz * k + 0.004]; });
    if (inn) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; } g.computeVertexNormals(); }
    return g;
  };
  if (style === 'hanbo') {
    // 目の下頬：鉄の打ち出しの面。目の下から頬・鼻・顎を覆い、口もとは開ける。裏は赤漆
    const iron = col, red = 0x8a1d14, im = { mk: MK.iron, reg: 'iron' };
    const segs = [[0.3, 1.4, -1.2, 0.02], [-1.4, -0.3, -1.2, 0.02], [-0.3, 0.3, -0.26, 0.0], [-0.3, 0.3, -1.2, -0.62]];
    for (const [t0, t1, p0, p1] of segs) {
      parts.push(P(piece(t0, t1, p0, p1, hi ? 7 : 3, hi ? 7 : 3), iron, im));
      if (hi) parts.push(P(piece(t0, t1, p0, p1, 5, 5, 0, true), red, { mk: MK.lac, reg: 'lacq' }));
    }
    // 打ち出しの鼻（鼻筋と小鼻）と、頬の皺
    const t = headPt(0, -0.1, MASK_F);
    parts.push(P(at(ball(0.016, 0.032, 0.02, hi ? 8 : 5, 6), 0, t[1] + 0.006, t[2] + 0.03, 0.25), iron, im));
    if (hi) for (const sd of [-1, 1]) {
      parts.push(P(at(ball(0.011, 0.009, 0.01, 6, 4), sd * 0.013, t[1] - 0.016, t[2] + 0.03), iron, im));
      // 頬の皺（打ち出しの筋）
      const c0 = headPt(sd * 0.42, -0.2, MASK_F), c1 = headPt(sd * 0.36, -0.55, MASK_F);
      parts.push(P(limb([c0[0] + sd * 0.012, c0[1], c0[2] + 0.018], [c1[0] + sd * 0.01, c1[1], c1[2] + 0.02], 0.0035, 0.003, 4), iron, im));
      // 口の上の打ち出しの髭（鉄の形）と、上の縁の赤い折り返し
      const m = headPt(sd * 0.16, -0.3, MASK_F);
      const mg = ball(0.03, 0.006, 0.008, 6, 4); mg.rotateZ(sd * -0.4);
      parts.push(P(at(mg, m[0] + sd * 0.008, m[1] - 0.004, m[2] + 0.026), iron, im));
      const e0 = headPt(sd * 0.3, 0.02, MASK_F), e1 = headPt(sd * 1.2, 0.02, MASK_F);
      parts.push(P(limb([e0[0], e0[1] - 0.004, e0[2] + 0.02], [e1[0] + sd * 0.02, e1[1] - 0.004, e1[2] + 0.005], 0.0035, 0.0035, 4), red, { mk: MK.lac }));
    }
  } else if (style !== 'tare') {
    // tare：面は付けず、喉の垂だけ（名のある武将は humans.js で実写の顔に沿う面を付ける）
    const top = -0.02;
    const g = surf(hi ? 16 : 8, hi ? 8 : 4, (u, v) => { const th = (u - 0.5) * 2.8, ph = -1.2 + v * (top + 1.2); const q = headPt(th, ph, MASK_F); const [dx, dz] = hdir(th); const k = 0.017 + 0.006 * Math.cos(th); return [q[0] + dx * k, q[1] - 0.004, q[2] + dz * k + 0.004]; });
    parts.push(P(g, col, { mk: MK.lac, reg: 'lacq', c2: 0x5a2a1c, mk2: MK.lac }));
  }
  if (style === 'full') {
    const t = headPt(0, -0.08, MASK_F);
    parts.push(P(at(ball(0.017, 0.028, 0.02, 8, 6), 0, t[1] + 0.012, t[2] + 0.034), col, { mk: MK.lac, reg: 'lacq' }));   // 鼻
    const m = headPt(0, -0.35, MASK_F);
    parts.push(P(at(new BoxG41(0.05, 0.007, 0.01), 0, m[1], m[2] + 0.024), 0x0a0706, { mk: MK.lac }));   // 口
    if (hi && look.tier >= 2) for (const sd of [-1, 1]) { const mg = ball(0.026, 0.006, 0.01, 6, 4); mg.rotateZ(sd * -0.35); parts.push(P(at(mg, sd * 0.02, m[1] + 0.015, m[2] + 0.028), look.tier >= 3 ? 0xd8d2c4 : 0x1a1612, { reg: 'hair' })); }
  }
  // 垂（のど）：小札の三段
  for (let i = 0; i < (hi ? 3 : 2); i++) {
    const y = headPt(0, -1.0, MASK_F)[1] - 0.012 - i * 0.03;
    parts.push(P(at(arcCyl(0.085 + i * 0.012, 0.095 + i * 0.012, 0.034, hi ? 8 : 4, Math.PI * 0.95, 0), 0, y, 0.02 + i * 0.004), col, { mk: MK.lac, reg: 'sugake', c2: look.lace, mk2: MK.cloth, rv: [(7 - i) / 8, (8 - i) / 8], ru: [0, 0.2] }));
  }
}

// ---------------- 胴・袖・草摺・陣羽織 ----------------
// 胴の形（胸が張り、腰が締まる）。継ぎ目は背に回す
const DO_PROF = [[0.19, 0.88], [0.195, 0.95], [0.208, 1.05], [0.232, 1.18], [0.248, 1.3], [0.238, 1.38], [0.19, 1.43], [0.1, 1.46]];
// rows：胴の段の数（桶側の板・小札の段）。近くの形（hi）では段ごとに下の縁が外へ出る（上の段が下の段に重なる）形にし、
// 板を貼った筒でなく、段を重ねた厚みのある胴に見せる。模様の上下（v）は高さで決め、絵の段と形の段をそろえる
function cuirass(r0, seg, rows = 0, hi = false, opening = '', honkozane = false, backOpening = false, rightOpening = false, domaruOpening = false, rep = 1) {
  // 比叡山の伝来具足を参考にした胴だけ、小札の重なりを形にも残す。
  // 一周五十六枚・厚み二ミリは復元上の補い。生成時に胴へまとめて共有する。
  // 一枚を三分割し、近い形だけに使う。材質と描く回数は増やさない。
  const kozane = hi && honkozane;
  if (kozane) seg = 56 * 3;
  const y0 = DO_PROF[0][1], y1 = DO_PROF[DO_PROF.length - 1][1];
  const rAt = (y) => { for (let i = 1; i < DO_PROF.length; i++) { const [ra, ya] = DO_PROF[i - 1], [rb, yb] = DO_PROF[i]; if (y <= yb) return ra + (rb - ra) * ((y - ya) / (yb - ya)); } return DO_PROF[DO_PROF.length - 1][0]; };
  let prof = DO_PROF.map(([r, y]) => [r, y]);
  if (hi && rows > 1) {
    // 段の境（胸板の下 1.34 まで）
    // 桶側（五段の板）は板の厚みと重なりを深く（平らな一枚の漆の板に見せない）
    const H = (y1 - y0) / rows, t = rows === 5 ? 0.012 : 0.0055;
    const pts = [];
    for (let k = 0; k < rows; k++) {
      const ya = y0 + k * H, yb = Math.min(y0 + (k + 1) * H, y1);
      if (ya >= 1.345) break;
      // 段の下の縁：外へ張り出し、上へ行くほど体へ寄る（次の段の下へ潜る）
      pts.push([rAt(ya), ya], [rAt(ya) + t, ya + 0.002], [rAt(ya + H * 0.5) + t * 0.45, ya + H * 0.5], [rAt(yb - 0.003), yb - 0.003]);
    }
    for (const [r, y] of DO_PROF) if (y > pts[pts.length - 1][1]) pts.push([r, y]);
    prof = pts;
  } else if (rows > 1) {
    // 軽い胴も各段の縁だけ残す。二点ずつで厚みを示し、細かな鋲や板は増やさない。
    const H = (y1 - y0) / rows, pts = [];
    for (let k = 0; k < rows; k++) {
      const ya = y0 + k * H, yb = Math.min(y0 + (k + 1) * H, y1);
      if (ya >= 1.345) break;
      pts.push([rAt(ya) + 0.007, ya], [rAt(yb - 0.003), yb - 0.003]);
    }
    for (const [r, y] of DO_PROF) if (y > pts[pts.length - 1][1]) pts.push([r, y]);
    prof = pts;
  }
  // 本編は槍を持つ右手が +x。胴丸の引き合わせも右脇（+x）へそろえる。
  // 近遠とも同じ細い合わせ目を残す。
  const nimai = opening === 'nimai', right = opening === 'right' || nimai, gap = right ? 0.035 : 0;
  const points = prof.map(([r, y]) => new THREE.Vector2(r * r0, y));
  let g;
  if (opening === 'gomai') {
    // 伝景勝所用の五枚胴。割り位置は推定、既存の胴の輪郭と段を共用する。
    // 一周の分割数をほぼ保ち、生成時に結合して近遠とも使い回す。
    const panels = [], span = Math.PI * 2 / 5;
    for (let i = 0; i < 5; i++) panels.push(new THREE.LatheGeometry(points, Math.max(2, Math.round(seg / 5)), Math.PI / 2 + i * span + 0.006, span - 0.012));
    g = mergeGeometries(panels); for (const panel of panels) panel.dispose();
  } else if (nimai) {
    // 二枚胴は前後を左脇の蝶番でつなぐ。左右の合わせ目を近遠とも残す。
    // 一周の分割数は従来と同じ。生成時に結合し、描く回数を増やさない。
    const front = new THREE.LatheGeometry(points, seg / 2, -Math.PI / 2 + gap / 2, Math.PI - gap);
    const back = new THREE.LatheGeometry(points, seg / 2, Math.PI / 2 + gap / 2, Math.PI - gap);
    g = mergeGeometries([front, back]); front.dispose(); back.dispose();
  } else if (domaruOpening) {
    g = new THREE.LatheGeometry(points, seg, -Math.PI / 2 + .036, Math.PI * 2 - .072);
  } else if (backOpening || rightOpening) {
    const start = rightOpening ? Math.PI / 2 : Math.PI;
    g = new THREE.LatheGeometry(points, seg, start + 0.065, Math.PI * 2 - 0.13);
  } else if (rep > 1 && !right && !kozane) {
    // 素懸の胴：絵（札二十二枚・糸の組五つ）を胴まわりに rep 回並べる。一周に一枚だと札が 5cm・糸の組が 20cm ごとの粗い縞に見えた（10/30）
    const n = Math.max(2, Math.round(seg / rep)), L = (Math.PI * 2) / rep, pcs = [];
    for (let k = 0; k < rep; k++) pcs.push(new THREE.LatheGeometry(points, n, Math.PI + k * L, L));
    g = mergeGeometries(pcs); for (const q of pcs) q.dispose();
  } else g = new THREE.LatheGeometry(points, seg, right ? Math.PI / 2 + gap / 2 : Math.PI, Math.PI * 2 - gap);
  // 模様の上下は高さで（点の数によらず、絵の段が同じ高さに来るように）
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setY(i, (p.getY(i) - y0) / (y1 - y0));
  if (kozane) {
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z);
      // 胸板は一枚のまま。小札の段だけ、隣の札へかぶせた縁をわずかに出す。
      if (y >= 1.345 || r === 0) continue;
      const a = Math.atan2(x, z) * 56 / (Math.PI * 2);
      const edge = Math.abs(a - Math.round(a));
      const overlap = edge < 0.1 ? 0.002 : 0;
      p.setXYZ(i, x * (1 + overlap / r), y, z * (1 + overlap / r));
    }
    g.computeVertexNormals();
  }
  g.scale(1, 1, 0.8);
  return g;
}
// 桶側胴（縦矧）の近くの形：短冊の鉄の板を縦に並べ、隣の板へ少しずつ重ねる（板の右の縁が次の板の左の縁の上に出る）。
// 板は四通りの絵（okeV）を順に使う。胸の上と脇（1.36 より上）は一枚の漆の板。足軽の御貸具足なので家の色（armor）で塗る
const OKE_N = 26, OKE_Y0 = 0.88, OKE_Y1 = 1.36;
function okeDo(r0, armor) {
  const rAt = (y) => { for (let i = 1; i < DO_PROF.length; i++) { const [ra, ya] = DO_PROF[i - 1], [rb, yb] = DO_PROF[i]; if (y <= yb) return ra + (rb - ra) * ((y - ya) / (yb - ya)); } return DO_PROF[DO_PROF.length - 1][0]; };
  const ys = [0.88, 0.95, 1.0, 1.05, 1.12, 1.18, 1.24, 1.3, 1.36];
  const prof = ys.map((y) => new THREE.Vector2(rAt(y) * r0, y));
  const out = [], st = (Math.PI * 2) / OKE_N;
  for (let k = 0; k < OKE_N; k++) {
    const g = new THREE.LatheGeometry(prof, 2, Math.PI + k * st, st * 1.07);
    const p = g.attributes.position, uv = g.attributes.uv, np = prof.length;
    for (let i = 0; i < p.count; i++) {
      const f = Math.floor(i / np) / 2, x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z) || 1;
      // 重なりの厚み：板の右の縁ほど外へ（裾ほど少し開く）
      const dr = 0.0015 + 0.0055 * f + 0.003 * (1 - (p.getY(i) - OKE_Y0) / (OKE_Y1 - OKE_Y0)) * f;
      p.setX(i, x * (1 + dr / r)); p.setZ(i, z * (1 + dr / r));
      uv.setXY(i, (p.getY(i) - OKE_Y0) / (OKE_Y1 - OKE_Y0), 1 - f);
    }
    g.computeVertexNormals();
    g.scale(1, 1, 0.8);
    const v = (k * 3 + 1) % 4;
    out.push(P(g, armor, { mk: MK.lac, reg: 'okeV', rv: [v / 4, (v + 1) / 4], c2: 0x4a2a1a, mk2: MK.lac }));
  }
  // 胸の上・脇・背の上の板（板の上の端にかぶせる）
  const top = [[rAt(1.345) + 0.009, 1.345], [rAt(1.36) + 0.008, 1.362], [0.238, 1.38], [0.19, 1.43], [0.1, 1.46]].map(([r, y]) => new THREE.Vector2(r * r0, y));
  const tg = new THREE.LatheGeometry(top, 28, Math.PI, Math.PI * 2); tg.scale(1, 1, 0.8);
  out.push(P(tg, armor, { mk: MK.lac, reg: 'lacq', c2: 0x4a2a1a, mk2: MK.lac }));
  // 腰の上の鋲の帯（板を内から留める横の帯の鋲頭が並ぶ）は絵に描いてある。裾の縁に細い覆輪
  const hem = arcRing(rAt(OKE_Y0) * r0 + 0.004, 0.004, Math.PI * 2, 0, 28); hem.scale(1, 1, 0.8);
  out.push(P(at(hem, 0, OKE_Y0 + 0.002, 0), armor, { mk: MK.lac, reg: 'lacq', c2: 0x4a2a1a, mk2: MK.lac }));
  return out;
}
// 足軽の桶側胴（横矧）の近くの形：横長の鉄の板を七段に重ね、鋲で留める（御貸具足）。上の段の裾が下の段の上に重なり、裾の縁が少し外へ出る。
// 胸から腰へすぼまる（樽のように腹が張らない）。一段を前・左・後・右の四枚に分け、okeV の絵（板の長さに鋲が三つ）を一枚ずつ貼る
const OKE_PROF = [[0.184, 0.88], [0.19, 0.95], [0.203, 1.05], [0.226, 1.18], [0.245, 1.3], [0.238, 1.38], [0.19, 1.43], [0.1, 1.46]];
function okeYoko(r0, armor, odoshi = null) {
  const rAt = (y) => { for (let i = 1; i < OKE_PROF.length; i++) { const [ra, ya] = OKE_PROF[i - 1], [rb, yb] = OKE_PROF[i]; if (y <= yb) return ra + (rb - ra) * ((y - ya) / (yb - ya)); } return OKE_PROF[OKE_PROF.length - 1][0]; };
  const rows = 7, Y0 = 0.876, Y1 = 1.345, H = (Y1 - Y0) / rows, t = 0.0085, out = [];
  for (let j = 0; j < rows; j++) {
    const ya = Y0 + j * H, yb = ya + H + 0.007;
    const prof = [[rAt(ya) + t * 0.2, ya - 0.004], [rAt(ya) + t, ya + 0.002], [rAt(ya + H * 0.45) + t * 0.5, ya + H * 0.45], [rAt(yb) + 0.001, yb]].map(([r, y]) => new THREE.Vector2(r * r0, y));
    for (let q = 0; q < 4; q++) {
      const g = new THREE.LatheGeometry(prof, 6, -Math.PI / 4 + q * Math.PI / 2, Math.PI / 2 * 1.015);
      const p = g.attributes.position, uv = g.attributes.uv, np = prof.length;
      for (let i = 0; i < p.count; i++) uv.setXY(i, Math.floor(i / np) / 6, Math.min(1, Math.max(0, (p.getY(i) - ya) / (yb - ya))));
      g.scale(1, 1, 0.8);
      const v = (j + q * 3) % 4;
      out.push(P(g, armor, { mk: MK.lac, reg: 'okeV', rv: [v / 4, (v + 1) / 4], c2: 0x4a2a1a, mk2: MK.lac }));
    }
  }
  // 胸の上・脇・背の上の板（いちばん上の段の端にかぶせる）
  const top = [[rAt(1.338) + 0.008, 1.338], [rAt(1.36) + 0.007, 1.362], [0.238, 1.38], [0.19, 1.43], [0.1, 1.46]].map(([r, y]) => new THREE.Vector2(r * r0, y));
  const tg = new THREE.LatheGeometry(top, 24, Math.PI, Math.PI * 2); tg.scale(1, 1, 0.8);
  out.push(P(tg, armor, { mk: MK.lac, reg: 'lacq', c2: 0x4a2a1a, mk2: MK.lac }));
  // 11/20 長「縅の糸の色の筋」：横矧の桶側胴の素懸威。板の継ぎ目ごとに、二本一組の糸が上の板の裾から下の板へ短く渡る（縦の点の列）。
  //   前に四筋・背に二筋。色は look.odoshi（units.js が家ごとに一色・兵ごとに少し違える）。細い帯を足すだけ（一領 144 三角）・近い形だけ（okeYoko は hi の時だけ）
  if (odoshi != null) {
    const pt = (th, y, off) => { const r = (rAt(y) + t + off) * r0; return [Math.sin(th) * r, y, Math.cos(th) * r * 0.8]; };
    for (const th of [-0.6, -0.21, 0.21, 0.6, Math.PI - 0.32, Math.PI + 0.32]) for (const dt of [-0.03, 0.03]) for (let j = 1; j < rows; j++) {
      const yj = Y0 + j * H;
      out.push(P(surf(1, 1, (u, v) => pt(th + dt + (u - 0.5) * 0.034, yj - 0.02 + v * 0.036, 0.0035 + (1 - v) * 0.006)), odoshi, { reg: 'cord', dirt: 0.5 }));
    }
    // 胸板の下の一筋（横の糸の帯）：胸の前だけ
    out.push(P(surf(6, 1, (u, v) => pt(-0.7 + u * 1.4, Y1 - 0.012 + v * 0.011, 0.01)), odoshi, { reg: 'cord', dirt: 0.5 }));
  }
  return out;
}
// 足軽の簡素な貸し具足の胴（kaito 10/30「ボカッと丸い円柱がかぶせられているみたい。もっとナチュラルに」）：
// 丸い筒（Lathe）でなく、体の断面に沿う角の丸い四角（胸と背の板は平たく、脇は締まる）。胸で張り、腰でくびれ、裾は少し開く。
// 前は胸、背は肩甲骨の高さまで。脇は腕が通るよう低く切れる。肩の紐（肩上）で吊る。桶側の横板の段は、板の裾をわずかに出すだけ
// 行：[高さ, 半分の幅, 前の厚み, 背の厚み]（m。骨の入った人の体（共通の一体）を 1cm ほど包む寸法。体格の r0 は掛けない：体は一つなので、細い人で体が胴を突き抜ける）
const ASHI_PROF = [[0.865, 0.18, 0.124, 0.114], [0.92, 0.172, 0.122, 0.11], [1.0, 0.184, 0.142, 0.103], [1.05, 0.2, 0.16, 0.101], [1.1, 0.2, 0.16, 0.107], [1.2, 0.182, 0.15, 0.126], [1.3, 0.164, 0.142, 0.13], [1.36, 0.158, 0.14, 0.13], [1.43, 0.15, 0.13, 0.128]];
// 11/2：脇の下から上を細く（手本 ref1 は腕が胴の外に垂れる。0.2 の幅のままだと、この体の腕が胴の樽の中に隠れて、腕の無い樽の人形に見えた）
const ASHI_FIT = [0.94, 0.94, 0.95], SAMU_FIT = [0.93, 0.93, 0.94];   // 11/8 kaito「胴がもっこり丸い」：体に沿うよう幅と厚みを詰める
function ashiProfAt(y) {
  const A = ASHI_PROF;
  if (y <= A[0][0]) return A[0].slice(1).map((v, k) => v * ASHI_FIT[k]);
  for (let i = 1; i < A.length; i++) if (y <= A[i][0]) { const a = A[i - 1], b = A[i], t = (y - a[0]) / (b[0] - a[0]); return [1, 2, 3].map((k) => (a[k] + (b[k] - a[k]) * t) * ASHI_FIT[k - 1]); }
  return A[A.length - 1].slice(1).map((v, k) => v * ASHI_FIT[k]);
}
// 腰の帯を巻く所の半分の幅と前の厚み（m）
export function ashiWaist(y) { const [w, df] = ashiProfAt(y); return [w, df]; }
const ASHI_E = 0.7;   // 断面の角の丸さ（1 で楕円、小さいほど平たい板の胸と背）
function ashiPt(th, y, r0, off = 0) {
  const [w, df, db] = ashiProfAt(y), s = Math.sin(th), c = Math.cos(th);
  const x = w * r0 * Math.sign(s) * Math.abs(s) ** ASHI_E, z = (c >= 0 ? df : db) * r0 * Math.sign(c) * Math.abs(c) ** ASHI_E;
  const l = Math.hypot(x, z) || 1;
  return [x * (1 + off / l), y, z * (1 + off / l)];
}
const ASHI_TOP = (th) => {
  const s = Math.abs(Math.sin(th)), c = Math.cos(th);
  const base = c >= 0 ? 1.365 : 1.405, f = Math.min(1, Math.max(0, (s - 0.62) / 0.3));
  return base - (base - 1.215) * f * f * (3 - 2 * f);
};
// 侍・武将の当世具足の胴の断面（m。高さ y、半分の幅・前の厚み・背の厚み。鎧下の上に板の厚みを足した寸法）。胸で一番張り、腰でくびれ、胴尻で少し開く
const SAMU_PROF = [[0.86, 0.2, 0.148, 0.134], [0.95, 0.186, 0.138, 0.126], [1.05, 0.192, 0.143, 0.128], [1.18, 0.208, 0.153, 0.136], [1.3, 0.216, 0.158, 0.143], [1.4, 0.21, 0.156, 0.146]];
const SAMU_E = 0.64;   // 断面の角（小さいほど平たい胸と背）
function samuProfAt(y) {
  const A = SAMU_PROF;
  if (y <= A[0][0]) return A[0].slice(1).map((v, k) => v * SAMU_FIT[k]);
  for (let i = 1; i < A.length; i++) if (y <= A[i][0]) { const a = A[i - 1], b = A[i], t = (y - a[0]) / (b[0] - a[0]); return [1, 2, 3].map((k) => (a[k] + (b[k] - a[k]) * t) * SAMU_FIT[k - 1]); }
  return A[A.length - 1].slice(1).map((v, k) => v * SAMU_FIT[k]);
}
// 胴の上の縁の高さ（s・c は前を 0 とした角の sin・cos）：前は胸板 1.385、背は押付板 1.425、脇は脇の下 1.25
function samuTop(s, c) {
  const ft = Math.min(1, Math.max(0, (Math.abs(s) - 0.62) / 0.3)), b0 = c >= 0 ? 1.385 : 1.425;
  return b0 - (b0 - 1.25) * ft * ft * (3 - 2 * ft);
}
const ASHI_HEM = (th) => 0.868 + 0.014 * Math.sin(th) ** 2;   // 裾は脇で少し上がる（腿の動きを妨げない）
function ashiDo(r00, armor, hi, under, bare = false, me = false, lace = null) {
  const out = [], r0 = 1;
  // 板の段（下から五段）：段の裾を 2.5mm 外へ出す。上は一枚の胸板・押付板
  const rows = [];
  if (hi) {
    const B0 = 0.868, B1 = 1.27, n = 5, H = (B1 - B0) / n;
    rows.push([B0, -0.005]);
    // 板の裾を 4.5mm 外へ出す（手本の写真 ref1 の桶側胴：横の板の段が影で読める）
    for (let j = 0; j < n; j++) rows.push([B0 + j * H + 0.001, me ? 0.0075 : 0.0045], [B0 + (j + 0.93) * H, 0]);
    rows.push([1.33, 0], [1.39, 0], [1.43, 0], [1.43, -0.007]);
  } else rows.push([0.868, 0], [0.95, 0], [1.05, 0], [1.15, 0], [1.25, 0], [1.33, 0], [1.43, 0]);
  const nu = hi ? 24 : 16, nv = rows.length - 1;
  const g = surf(nu, nv, (u, v) => {
    const th = Math.PI + u * Math.PI * 2, [ry, off] = rows[Math.round(v * nv)];
    const top = ASHI_TOP(th), hem = ASHI_HEM(th);
    const y = Math.min(top, Math.max(hem, ry));
    // 縁の返し（厚み）は上の縁・裾の縁にそろえる
    const last = Math.round(v * nv) === nv, first = Math.round(v * nv) === 0;
    return ashiPt(th, last ? top : first ? hem : y, r0, off + (last || first ? 0 : 0.0005));
  });
  // 鎧下だけの足軽（bare）：同じ胴の形を鎧下の布の色で（胴の下の体は描かないので、胴を抜くと中が空く）。肩上の紐は無し
  if (bare) { out.push(P(g, under, { reg: 'cloth' })); return out; }
  // 絵の縦は高さで取る（段の数は近い形と遠い形で違うので、行の番号では板の段がずれる）
  { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setY(i, Math.min(1, Math.max(0, (p.getY(i) - 0.868) / 0.562))); }
  const dg = P(g, armor, { mk: MK.lac, reg: 'okeY', c2: 0x4a2a1a, mk2: MK.lac });
  if (me || hi) {
    // 本人（目の前に来る）：板の裾の縁は擦れて漆が薄れ、下地の茶が覗き光を拾う。板の上の方は上の板の陰で沈む（一枚の黒い筒に見せない。手本 ref1）
    // 11/16 K339（kaito「イラストみたい」）：近くの足軽の胴も同じ板の段の陰を付ける（のっぺりした一枚の筒に見えていた）。本人より少し弱く。形・描く数は同じ
    const B0 = 0.868, H = (1.27 - B0) / 5, pp = dg.attributes.position, k = me || ARMOR_TEX ? 1 : 0.8;
    for (let i = 0; i < pp.count; i++) {
      const y = pp.getY(i), q = (y - B0) / H, j = Math.floor(q), f = q - j;
      if (j < 0 || j >= 5) continue;
      const lip = Math.exp(-((f - 0.02) ** 2) / 0.004) * k, shade = 1 + (ARMOR_TEX ? 0.1 - 0.5 * f : 0.06 - 0.32 * f) * k;
      for (const nm of ['color', 'col2']) { const c = dg.attributes[nm]; c.setXYZ(i, c.getX(i) * shade + lip * 0.05, c.getY(i) * shade + lip * 0.032, c.getZ(i) * shade + lip * 0.018); }
    }
  }
  out.push(dg);
  // 肩上：胴の前の上の縁から肩を越えて背の上の縁へ、幅 4.5cm の漆の革の紐で吊る
  if (true) {
    for (const sd of [-1, 1]) {
      const xs = sd * 0.098 * r0;
      const zf = ashiPt(0, 1.365, r0)[2] + 0.002, zb = -ashiPt(Math.PI, 1.405, r0)[2] * -1;
      const st = surf(hi ? 2 : 1, hi ? 10 : 5, (u, v) => {
        const ph = Math.PI / 2 - v * Math.PI, x = xs + (u - 0.5) * 0.046;
        const base = ph > 0 ? 1.35 : 1.395, z = ph > 0 ? zf * Math.sin(ph) : Math.abs(zb) * Math.sin(ph) - 0.002;
        return [x, base + (1.522 - base) * Math.cos(ph), z];
      });
      out.push(P(st, armor, { mk: MK.lac, reg: 'lacq', c2: 0x4a2a1a, mk2: MK.lac }));
    }
  }
  if (hi) {
    // 手本（docs/ashigaru_ref_1101 の ref1）の桶側胴：板ごとに横へ並ぶ鋲頭と、板の段をまたぐ縦の縅（茶の革紐）。近い形だけ
    const B0 = 0.868, H = (1.27 - B0) / 5;
    const rivet = ball(0.0042, 0.0032, 0.0042, 5, 3);
    for (let j = 0; j <= 5; j++) {
      const y = j < 5 ? B0 + j * H + 0.014 : 1.305;
      for (const c of [0, Math.PI]) for (let q = -3; q <= 3; q++) {
        const th = c + q * 0.27, p = ashiPt(th, y, r0, 0.0045);
        if (y > ASHI_TOP(th) - 0.01 || y < ASHI_HEM(th) + 0.006) continue;
        const g = rivet.clone(); g.rotateY(th); g.translate(p[0], p[1], p[2]);
        out.push(P(g, 0x2c2a27, { mk: MK.iron }));
      }
    }
    rivet.dispose();
    // 11/16 K348（丸武の当世具足 70 領・O-058 の寄り）：素懸威は二本一組の糸が間を空けて縦に通る。一本の茶の革紐は黒い胴に沈んで見えなかった。
    //   家の威の色（紺・茶・朱）を少し明るくし、二本並べて胴の上に「縦の点の列」が読めるようにする（形は細い帯を足すだけ・近い形だけ）
    const cc = lace != null ? new THREE.Color(lace).lerp(new THREE.Color(0xb8ae96), 0.12).getHex() : 0x3a2a1c;
    for (const th of [-0.68, -0.4, 0.4, 0.68, Math.PI - 0.45, Math.PI + 0.45]) for (const dt of [-0.024, 0.024]) {
      const st = surf(1, 6, (u, v) => {
        const y = B0 + 0.004 + v * (1.268 - B0);
        return ashiPt(th + dt + (u - 0.5) * 0.03, Math.min(ASHI_TOP(th) - 0.004, y), r0, 0.0052);
      });
      out.push(P(st, cc, { reg: 'cord', dirt: 0.6 }));
    }
  }
  return out;
}
// 近い陣羽織の裾の広がりを寄せる量（m。裾で最大）
export const HAORI_DRAPE = 0.035;
// 陣羽織のひだ（背の角度 th と高さ y での、外への出っ張り m）
export const haoriFold = (th, y) => (0.013 * Math.sin(th * 9 + 0.6) + 0.006 * Math.sin(th * 23 + 1.7 + y * 3)) * Math.min(1, Math.max(0.15, (1.44 - y) / 0.64));
// 体つき：足軽は細く締まり、侍は厚い
const BUILD = [0.94, 1.0, 1.05, 1.08];
// 羽織の前後で体格・肩の下がり・ひだを揃える。形を組む時だけ使う。
export function haoriPoint(th, y, tier, hi) {
  let r = (0.35 + (0.262 - 0.35) * ((y - 0.8) / 0.64)) * BUILD[tier || 0];
  let sy = 0;
  if (hi) {
    const dc = Math.PI - Math.abs(th);
    const side = Math.min(1, dc / (Math.PI * 0.32));
    const edge = Math.min(1, Math.max(0, (dc - Math.PI * 0.2) / (Math.PI * 0.12)));
    const low = Math.min(1, Math.max(0, (1.44 - y) / 0.64));
    const top = Math.min(1, Math.max(0, (y - 1.2) / 0.24));
    sy = -0.085 * side * side * top * top;
    // 布の重さ：脇の端は外へ張らずに垂れて胴へ寄り、脇から前へ大きな縦のひだが流れる（背の真ん中＝家紋の所は動かさない）。
    //   裾はひだの山ほど少し下がり、一直線の板の縁にしない（kaito 10/28「陣羽織が箱」）
    const fold2 = Math.sin(th * 7 + 0.4) * 0.6 + Math.sin(th * 13 + 2.1 + y * 4) * 0.4;
    //   裾の広がりも抑えて真っ直ぐ垂らす（HAORI_DRAPE。背の家紋 humans_armor.js の MON_GEO も同じだけ寄せる）
    const sideF = Math.min(1, Math.max(0, (side - 0.6) / 0.4));
    r += haoriFold(th, y) - edge * edge * 0.018 * low - 0.03 * top * top * (0.4 + 0.6 * side) + 0.016 * fold2 * low * sideF - 0.03 * low * sideF - HAORI_DRAPE * low;
    sy -= 0.014 * (0.5 + 0.5 * fold2) * low * low * sideF;
  }
  return [Math.sin(th) * r, y + sy, Math.cos(th) * r - 0.004];
}

// grp を渡すと、その部分だけ（骨の入った人に着せるため）：base 腰と肩の下着・torso 胴まわり・hips 草摺・sodeP/sodeN 袖（+x/-x）・head 兜と面頬
const bodyPartsCache = new LruMap(160);
const partAttributes = new Map();
let partGeoN = 0;
// 色だけ違う部位も、座標・法線・模様・素材の配列を共有する。
// 色は従来の頂点色に残すので、高画質の材質と束の描き方もそのまま使える。
// 配列の全部の値の印（二つの印を 53 bit の一つの数に。手放した配列どうしを読み戻さずに比べる）
const _pgF = new Float64Array(1), _pgU = new Uint32Array(_pgF.buffer);
function pgSum(values) {
  let h1 = 0x811c9dc5 | 0, h2 = 0x1b873593 | 0;
  for (let i = 0; i < values.length; i++) { _pgF[0] = values[i]; h1 = Math.imul(h1 ^ _pgU[0], 16777619) ^ _pgU[1]; h2 = (Math.imul(h2, 31) + _pgU[0] + (_pgU[1] << 7 | _pgU[1] >>> 25)) | 0; }
  return (h1 >>> 0) * 2097152 + ((h2 >>> 0) & 0x1fffff);   // 53 bit の内
}
// 12/12 F41 の照らし（?apx f41hsum）：頭の部品を作った時に、鍵ごとに全部の配列の印を書き留める（頭だけの道と全身の道で同じ形が出来るかを、二回の流しで比べる）
function f41HeadSum(pk, g, how) {
  if (typeof window === 'undefined' || !window.__apx?.f41hsum) return;
  const S = window.__f41hsum || (window.__f41hsum = {});
  let s = g ? '' : 'null';
  if (g) for (const name of ['position', 'normal', 'uv', 'mtl', 'color', 'col2', 'index']) {
    const a = name === 'index' ? g.index : g.attributes[name];
    if (a) s += name + ':' + a.array.length + ':' + pgSum(a.array) + ';';
  }
  (S[pk] || (S[pk] = [])).push(how + '=' + s);
}
function partGeo(parts) {
  const g = parts.length > 1 ? merge(parts) : parts[0] || null;
  if (!g) return g;
  for (const name of ['position', 'normal', 'uv', 'mtl', 'color', 'col2', 'index']) {
    const a = name === 'index' ? g.index : g.attributes[name];
    if (!a) continue;
    const values = a.array;
    let hash = 0;
    const step = Math.max(1, Math.floor(values.length / 32));
    for (let i = 0; i < values.length; i += step) hash = (Math.imul(hash, 31) + Math.round(values[i] * 10000)) | 0;
    const key = [name, values.constructor.name, values.length, a.itemSize, a.normalized, hash].join('|');
    // 弱い参照で持つ（10/31 c_leak2：使う部品が無くなった配列まで戦の間ずっと抱えて増え続けた）
    let list = partAttributes.get(key);
    if (!list) partAttributes.set(key, list = []);
    let shared = null, full = null;
    for (let li = list.length - 1; li >= 0; li--) {
      const b = list[li].deref();
      if (!b) { list.splice(li, 1); continue; }
      if (shared) continue;
      // 12/04 F20（d07 が重い）：比べる相手が GPU だけに手放してある（_gpuRef）・束へ預けてある（_poolRef）時は、b.array に触ると GPU から読み戻して待つ
      //   （三方ヶ原 46秒で4回）。作った時に覚えた全部の値の印（_pgSum）で比べる。印の無い古い相手とは共有しない
      if (b._gpuRef || b._poolRef || b._sbLean) { if (b._pgSum !== undefined && b._pgSum === (full === null ? (full = pgSum(values)) : full)) shared = b; continue; }
      let same = true;
      for (let i = 0; i < values.length; i++) if (values[i] !== b.array[i]) { same = false; break; }
      if (same) shared = b;
    }
    if (shared) {
      shared._unitShared = true;
      if (name === 'index') g.setIndex(shared);
      else g.setAttribute(name, shared);
    } else { a._pgSum = full === null ? pgSum(values) : full; list.push(new WeakRef(a)); }
  }
  if (++partGeoN % 512 === 0) for (const [k, l] of partAttributes) if (!l.some((r) => r.deref())) partAttributes.delete(k);
  return g;
}
function bodyPartList(PT, grp) {
  const names = grp === 'rider' ? ['base', 'torso', 'haori', 'back', 'koshi', 'pole']
    : grp === 'nohead' ? ['base', 'torso', 'hips', 'sodeP', 'sodeN', 'haori', 'back', 'koshi', 'pole']
    : grp ? [grp] : Object.keys(PT);
  return names.flatMap(name => PT[name]);
}
function bodyGeometry(key, o, hi, grp) {
  if (o.nanban && !o.kosode) return nanbanGeometry('body', hi, grp, 0, { P, at, merge, MK, limb, ball });
  // 鉄砲足軽の腰の持ち物（胴乱・火縄の束）は近い形だけなので、姿の鍵（槍と共有）に近い形の時だけ足す
  const gunKoshi = hi && o.weapon === 'gun' && !(o.tier || 0) ? '|鉄砲' : '';
  const ck = key + (hi ? '|H' : '|L') + gunKoshi + (o.honnoCloth ? '|honnoCloth' : '') + (grp ? '|' + grp : '');
  if (geoCache.has(ck)) return geoCache.get(ck);
  if (grp === 'fallenHat') {
    const parts = [];
    DIRT = o.dirt ?? 0.85;
    hatParts(o, parts, hi, true);
    const g = parts.length ? merge(parts) : null;
    geoCache.set(ck, g);
    return g;
  }
  if (o.sohei) return soheiBody(ck, o, hi, grp);
  // 一つの部位を頼まれても全身を色付けしていた。全身の部品を一度だけ作り、結合も部位ごとに共有する。
  const partsKey = key + (hi ? '|H' : '|L') + gunKoshi + (o.honnoCloth ? '|honnoCloth' : '');
  if (bodyPartsCache.has(partsKey)) {
    const PT = bodyPartsCache.get(partsKey);
    const list = bodyPartList(PT, grp);
    const g = list.length > 1 ? merge(list) : list[0] || null;
    if (grp && PT[grp]) PT[grp] = g ? [g] : [];
    geoCache.set(ck, g);
    return g;
  }   // 僧兵は甲冑でなく衣と袈裟
  const T = o.tier || 0;
  // 同じ六つの共用形の中で、胸と肩の厚みに差を付ける。手足の関節は動かさない。
  const r0 = BUILD[T] * (o.hero ? 1 : [0.96, 1.035, 0.99, 1.055, 0.975, 1.015][(o.vi || 0) % 6]);
  const armor = o.armor, lace = o.lace;
  // 金小札は札だけに既存の金の質感を使う。威糸・兜・手足は従来の材質を保つ。
  const kozaneMk = o.goldKozane || o.kozaneFinish === 'gold' ? MK.gold : MK.lac;
  // 金小札の色を一枚板へ広げない。堀の胸板・小鰭・冠板は黒漆で補う復元案。
  // 形と材質は既存のまま、金具の金色と小札の金の質感は保つ。
  const plateArmor = o.goldKozane ? (o.helm ?? 0x1c1a1a) : armor;
  // 長近の金箔草摺。胴と独立して色・仕上げを選び、共通の五段の形へ焼き込む。
  const kusazuriColor = o.kusazuriColor ?? armor;
  const kusazuriMat = o.kusazuriFinish === 'gold' ? MK.gold : kozaneMk;
  const under = o.cloth || 0x2b2622;   // 鎧下の布
  DIRT = o.dirt ?? [0.85, 0.6, 0.45, 0.3][T];
  const gold = 0xc9a24a, brass = 0xa8893f;
  // 胴の模様：足軽は桶側（横の板を鋲留め）か腹巻（素懸）、侍は素懸、侍大将からは毛引
  const doStyle = o.doStyle ?? (T === 0 ? ((o.vi || 0) % 3 === 2 ? 'sugake' : 'okegawa') : T === 1 ? 'sugake' : 'kebiki');
  const rows = doStyle === 'okegawa' ? [0, 1] : [0, 0.75];
  // 手取川の謙信の色々威。板の模様だけでなく、重ねる緒もその高さの色へそろえる。
  // 山形県の伝来具足解説（黒韋・紫糸・紅糸）を参考とする復元案。
  // https://www.pref.yamagata.jp/cgi-bin/yamagata-takara/?id=1072&m=detail
  // 緒の配置は従来の補完を保ち、共有形の組み立て時だけ色を選ぶ。
  const laceColorAt = (bands, y) => bands?.find(([top]) => y <= top)?.[1] ?? lace;
  // 部位に効く値だけを鍵にする。色・素材・模様・汚れを含め、共有後は塗り直さない。
  // 手取川の謙信の色々威・総覆輪・三枚錣、利家の脇の合わせ・五段威も区別する。
  // 全身の鍵だけで分けても、ここで同じ部品を借りると伝来具足の指定が消える。
  const named = typeof o.face === 'string' && o.face.startsWith('g:');
  const takigawaTakahimo = S.quality === 'high' && o.crest === 'takigawa_buffalo';
  const takigawaSode = takigawaTakahimo;
  const takigawaKusazuri = takigawaTakahimo;
  // 大滝寺の一益の黒糸威の胴にも、着脱する右脇の合わせを補う。
  // 兵庫県立歴史博物館「胴丸」を参考とする復元で、本人の所用品の特定ではない。
  // https://rekihaku.pref.hyogo.lg.jp/digital_museum/bugu-kacchuu/kc_doumaru/
  // 高画質だけに適用し、引合緒と鎧下は既存の共有部品へ結合する。
  const rightOpening = !!o.rightOpening || takigawaTakahimo;
  const loan = T === 0 && o.lacquer != null;   // 足軽の簡素な貸し具足（体に沿う胴・短い草摺・布の帯。kaito 10/30）
  const bareLoan = loan && doStyle === 'none';
  const common = [hi, T, r0, DIRT, loan];
  const partKeys = {
    base: [under],
    // 雑賀の堀の金小札・胴丸・脇板・緒を、同色の別形式の具足と混ぜない。
    torso: [armor, lace, o.odoshi, kozaneMk, under, doStyle, !!o.ladderMon, o.doNishiki, o.mon, o.monCol, o.trim, o.left, !!o.horo, !!o.menpo, (o.vi || 0) % 3, named, plateArmor, !!o.domaru, !!o.sode, !!o.wakiita, o.takahimo, o.kurijime, !!o.doSugake, !!o.doKebiki, o.doLaceBands, !!o.backOpening, rightOpening, !!o.agemaki, o.doOpening, !!o.honkozane, o.sodeStyle, !!o.takahimo, takigawaTakahimo, o.munaitaGold || 0, o.face === 'player' && o.lacquer != null],
    hips: [kusazuriColor, lace, o.odoshi, kusazuriMat, doStyle, !!o.domaru, o.kusazuriBands, o.kusazuriHishinui, o.kusazuriMimiito, !!o.yurugi, !!o.kusazuriSugake, o.kusazuriLaceRows, o.kusazuriFur, o.doLaceBands, o.takedaRed, !!o.goldKozane, o.kusazuriCount, o.kusazuriLength, !!o.honkozane, !!o.kusazuriStepped, takigawaKusazuri, !!o.kusazuriNarrow],
    sodeP: [armor, lace, kozaneMk, !!o.sode, o.shoulderMark, plateArmor, !!o.domaru, doStyle, named, o.sodeMimiito, o.sodeStyle, o.sodeHishinui, o.sodeLaceBands, o.sodeShape, hi ? o.sodeLining : null, o.takedaRed, !!o.honkozane, !!o.sodeCrownFit, takigawaSode],
    sodeN: [armor, lace, kozaneMk, !!o.sode, o.shoulderMark, plateArmor, !!o.domaru, doStyle, named, o.sodeMimiito, o.sodeStyle, o.sodeHishinui, o.sodeLaceBands, o.sodeShape, hi ? o.sodeLining : null, o.takedaRed, !!o.honkozane, !!o.sodeCrownFit, takigawaSode],
    head: [o.zukin || 0, o.face === 'player', o.hat === 'kabuto_m' && typeof o.face === 'string', !!o.oldGood, under, o.detail85, o.hat, o.hatColor, o.hachi, o.helm, o.bowl, o.lace, o.mon, o.tenugui, o.kasaDrape !== false, o.vi || 0, o.kasaShape | 0, o.menpo, o.menpoStyle, o.sujiPlates, o.shikoroRows, o.fukigaeshiRows, o.shikoroStyle, o.shikoroLace, !!o.doubleShikoro, !!o.momonariHagi, o.bowlHeight, !!o.tehenHole, !!o.honkozane, o.shinodare === false, o.fukigaeshiBadge === false, !!o.helmetCord, S.quality === 'high' && o.crest === 'takigawa_buffalo', o.helmetRope],
    haori: [o.haori, o.detail85, o.haoriCollar, o.haoriMon || o.mon, o.haoriMonCol, S.quality === 'high' && o.haoriMon === 'takigawa_haori'],
    back: [o.horo, o.longHoro],
    // 一益の復元した拵えと納刀・抜刀を分ける。同じ指定の形は引き続き共用する。
    koshi: [!!o.saya, named, o.weapon === 'bow', o.weapon === 'gun', !!o.pole, !!o.horo, o.swordMount, o.weapon === 'sword',
      S.quality === 'high' ? o.uwaobi || 0 : 0,
      S.quality === 'high' ? o.sayaSori || 0 : 0,
      S.quality === 'high' && named ? o.sayaOval || 1 : 1,
      S.quality === 'high' && named ? o.tsukaOval || 1 : 1,
      S.quality === 'high' && o.crest === 'takigawa_buffalo',
      S.quality === 'high' && o.emptySaya && o.weapon === 'sword',
      S.quality === 'high' && !!(o.sayaCord || o.emptySaya && o.weapon === 'sword')],
    pole: [!!o.pole, !!o.horo],
  };
  const PT = {}, shared = {};
  for (const name of Object.keys(partKeys)) {
    const pk = 'bodyPart|' + name + '|' + JSON.stringify([...common, ...partKeys[name]]);
    partKeys[name] = pk;
    shared[name] = geoCache.has(pk);
    const g = geoCache.get(pk);
    PT[name] = g ? [g] : [];
  }
  // 12/12 F41（K727・d14 の兜落とし）：倒れた兵の兜落とし（army_combat.js dropHat の 'head'）は、置き場に頭の部品が無いと
  //   全身の部品（胴・草摺・袖・腰…）を全部作ってから頭だけ取っていた（高遠で一回 4〜41ms）。頭の部品（面頬・襟布・兜／笠／頭巾）だけを、
  //   全身の時と同じ入力・同じ順・同じ鍵で作る（下の 4939〜4951 行と同じ三つ）。全身の置き場（bodyPartsCache）には入れない。?apx f41head の時だけ（既定は切＝前の通り）
  if (grp === 'head' && typeof window !== 'undefined' && window.__apx?.f41head) {
    if (!shared.head) {
      if (o.menpo) menpoParts(o, PT.head, hi);
      if (hi && o.detail85) PT.head.push(P(at(new CylinderG41(0.077, 0.095, 0.055, 8, 1, true), 0, 1.465, 0.005), under, { mk: MK.cloth, reg: 'cloth' }));
      if (o.zukin) PT.head.push(katoUnit({ kato: o.zukin, vi: 2 }, hi).clone()); else hatParts(o, PT.head, hi);
      const g = partGeo(PT.head);
      f41HeadSum(partKeys.head, g, 'head');
      geoCache.set(partKeys.head, g);
      PT.head = g ? [g] : [];
    }
    const g = PT.head[0] || null;
    geoCache.set(ck, g);
    return g;
  }
  let parts = PT.base;
  if (!shared.base) {
  // 腰（袴の上端）と上帯
  // K300（11/15 Fable）：生成りの鎧下の兵は、胴の裾と草摺の間に白い帯が一本くっきり出て、描いた絵の線に見えた。上帯は煮しめた焦げ茶の布に
  { const wc = new CylinderG41(loan ? 0.165 : 0.19 * r0, loan ? 0.175 : 0.2 * r0, 0.2, hi ? 14 : 8); if (loan) wc.scale(1, 1, 0.66); parts.push(P(at(wc, 0, 0.82, 0), lightCoat(under) ? 0x4a3d30 : under, { reg: 'cloth' })); }
  // 鎧下の肩と、首元の襟（白い襦袢がのぞく）
  // 肩は首から腕へなで下がる形に（平たい楕円の張り出しは、箱の肩に見える）
  const yoke = ball(0.23 * r0, 0.08, 0.15 * r0, hi ? 14 : 8, 5);
  { const q = yoke.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i); q.setY(i, q.getY(i) - 0.9 * x * x); } yoke.computeVertexNormals(); }
  parts.push(P(at(yoke, 0, 1.435, -0.005), under, { reg: 'cloth' }));
  }
  parts = PT.torso;
  if (!shared.torso) {
  parts.push(P(at(new CylinderG41(0.068, 0.1, 0.06, hi ? 14 : 8, 1, true), 0, 1.47, 0.005), under, { reg: 'cloth' }));
  if (hi) {
    for (const sd of [-1, 1]) parts.push(P(at(new BoxG41(0.018, 0.075, 0.006), sd * 0.03, 1.46, 0.07, -0.25, 0, sd * 0.55), 0xd8d0bc, { reg: 'cloth' }));
  }
  // 雑賀の堀の高画質だけ、右脇の引合緒の下でも小札を分ける。
  // 他の具足の開き位置や遠い形は保ち、共有形の組み立て時に処理する。
  const domaruOpening = hi && o.domaru && o.goldKozane;
  // 胴
  if (loan) parts.push(...ashiDo(r0, armor, hi, under, bareLoan, hi && o.face === 'player', lace));
  else if (hi && doStyle === 'okegawa') parts.push(...(T === 0 || o.munaitaGold ? okeYoko(r0, armor, T === 0 ? o.odoshi : null) : okeDo(r0, armor)));
  else {
    const smooth = doStyle === 'hotoke' || doStyle === 'katahada';
    parts.push(P(cuirass(r0, hi ? 28 : 12, smooth ? 0 : doStyle === 'okegawa' ? 5 : 6, hi, o.doOpening, o.honkozane, o.backOpening, rightOpening, domaruOpening, doStyle === 'sugake' ? (hi ? 4 : 2) : 1), armor, { mk: kozaneMk, reg: smooth ? 'lacq' : doStyle, c2: smooth ? armor : doStyle === 'okegawa' ? 0x4a2a1a : lace, c2Bands: o.doLaceBands, mk2: smooth || doStyle === 'okegawa' ? MK.lac : MK.cloth, rv: rows }));
    // 胸の錦（doNishiki：信玄の手本の、胸板の下の錦の布張り）：胴の前に布を張る。色と金の織りの斑
    if (o.doNishiki != null) {
      const rAtN = (y) => { for (let q = 1; q < DO_PROF.length; q++) { const [ra, ya] = DO_PROF[q - 1], [rb, yb] = DO_PROF[q]; if (y <= yb) return ra + (rb - ra) * ((y - ya) / (yb - ya)); } return DO_PROF[DO_PROF.length - 1][0]; };
      const pr = []; for (let q = 0; q <= 6; q++) { const y = 1.1 + q * 0.035; pr.push(new THREE.Vector2(rAtN(y) * r0 + 0.007, y)); }
      const nis = new THREE.LatheGeometry(pr, hi ? 14 : 5, -Math.PI * 0.3, Math.PI * 0.6);
      // 11/2：明るい金の地紋は籠の目の絵に見えたので、金糸を沈めて錦の織りの斑に留める
      parts.push(P(nis, o.doNishiki, { reg: 'haidate', c2: 0x7e6a3e, mk2: MK.gold }));
      // 縁の金の覆輪
      for (const y of [1.1, 1.31]) parts.push(P(new THREE.LatheGeometry([new THREE.Vector2(rAtN(y) * r0 + 0.008, y - 0.005), new THREE.Vector2(rAtN(y) * r0 + 0.008, y + 0.005)], hi ? 14 : 5, -Math.PI * 0.3, Math.PI * 0.6), 0xc9a24a, { mk: MK.gold, reg: 'lacq' }));
    }
  }
  // 足軽大将の胸板（胸のいちばん上の板）だけ金（手本 docs/ashigaru_ref_1101 の ref5・6）。横矧の桶側胴の上の板に重ねる
  if (o.munaitaGold) {
    const rAt = (y) => { for (let i = 1; i < OKE_PROF.length; i++) { const [ra, ya] = OKE_PROF[i - 1], [rb, yb] = OKE_PROF[i]; if (y <= yb) return ra + (rb - ra) * ((y - ya) / (yb - ya)); } return OKE_PROF[OKE_PROF.length - 1][0]; };
    const mp = [[rAt(1.3) + 0.012, 1.3], [rAt(1.338) + 0.011, 1.338], [rAt(1.362) + 0.01, 1.362], [0.24, 1.382], [0.205, 1.418]].map(([r, y]) => new THREE.Vector2(r * r0, y));
    const mg = new THREE.LatheGeometry(mp, hi ? 14 : 5, -0.95, 1.9); mg.scale(1, 1, 0.8);
    // 本人（munaitaGold 2）：手本 ref5 の胸板は鈍い金溜塗（金粉を漆で塗り込めた艶の浅い古金）。金属の照りで真っ黄色の帯に見せない。縁は擦れて下の黒漆
    parts.push(o.munaitaGold === 2 ? P(mg, 0x7a6634, { mk: MK.lac, reg: 'lacq', c2: 0x2a2218, mk2: MK.lac }) : P(mg, 0x947a3c, { mk: MK.gold, reg: 'lacq' }));
    if (o.doOpening === 'gomai' && o.mon === 'toyotomi') {
      // 伝景勝具足の胸板の桐。胸板と同じ曲面の外へ置き、板に埋めない。
      const dec = new THREE.LatheGeometry(mp, hi ? 6 : 3, -.26, .52);
      dec.scale(1.004, 1, .804);
      parts.push(P(dec, 0x947a3c, { mk: MK.gold, reg: monReg('toyotomi'), c2: 0xc9a24a, mk2: MK.gold }));
    }
  }
  if (o.mon === 'genjiguruma') {
    // 東博の黒糸威二枚胴具足の源氏車金具。胸の二輪を輪と八本の輻で略復元。
    for (const x of [-.10, .10]) {
      const z = Math.sqrt(Math.max(0, (.2405 * r0) ** 2 - x * x)) * .8 + .005;
      const rim = new TorusG41(.028, .004, 4, 16);
      rim.translate(x, 1.36, z); parts.push(P(rim, 0xb39856, { mk: MK.gold, reg: 'lacq' }));
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        const spoke = new BoxG41(.003, .028, .004);
        spoke.translate(0, .014, 0); spoke.rotateZ(a); spoke.translate(x, 1.36, z);
        parts.push(P(spoke, 0xb39856, { mk: MK.gold, reg: 'lacq' }));
      }
    }
  }
  if (o.ladderMon) {
    // 昇梯子文は薄い銀の線。胴の面に沿う基本形を結合し、共有形へ保存する。
    const point = (u, v) => {
      const x = .8 * u - .6 * v, y = 1.2 + .6 * u + .8 * v;
      let radius = DO_PROF[0][0];
      for (let i = 1; i < DO_PROF.length; i++) {
        const [ra, ya] = DO_PROF[i - 1], [rb, yb] = DO_PROF[i];
        if (y <= yb) { radius = ra + (rb - ra) * (y - ya) / (yb - ya); break; }
      }
      return [x, y, Math.sqrt(Math.max(0, (radius * r0) ** 2 - x * x)) * .8 + .004];
    };
    const stroke = (u0, v0, u1, v1) => parts.push(P(limb(point(u0, v0), point(u1, v1), .004, .004, 4), 0xb8b8b2, { mk: MK.iron, dirt: .2 }));
    for (const u of [-.045, .045]) stroke(u, -.17, u, .17);
    for (let i = -3; i <= 3; i++) stroke(-.045, i * .05, .045, i * .05);
  }
  if (o.doOpening === 'right' || o.doOpening === 'nimai') {
    // 合わせ目の内側に下地、外側に締め紐。既存の胴へ結合し、形と材質を使い回す。
    // 信長の胴丸・光秀の二枚胴とも、槍を持つ右手と同じ +x 側で締める。
    const lining = new THREE.LatheGeometry(DO_PROF.slice(0, 6).map(([r, y]) => new THREE.Vector2(r * r0 - 0.004, y)), 2, Math.PI / 2 - 0.04, 0.08);
    lining.scale(1, 1, 0.8);
    parts.push(P(lining, under, { reg: 'cloth' }));
    for (const [y, r] of [[1.05, 0.218], [1.3, 0.254]]) {
      parts.push(P(at(new BoxG41(0.014, 0.014, 0.065), r * r0, y, 0), lace, { reg: 'cord' }));
    }
  }
  if (o.doOpening === 'nimai') {
    // 二枚胴の左脇（-x）。蝶番の位置・寸法は復元上の補い。
    // 胴の既存の形と材質へ結合し、毎コマの処理は足さない。
    const lining = new THREE.LatheGeometry(DO_PROF.slice(0, 6).map(([r, y]) => new THREE.Vector2(r * r0 - 0.004, y)), 2, -Math.PI / 2 - 0.04, 0.08);
    lining.scale(1, 1, 0.8);
    parts.push(P(lining, under, { reg: 'cloth' }));
    for (const [y, r] of [[1.05, 0.218], [1.3, 0.254]]) {
      parts.push(P(at(new BoxG41(0.012, 0.04, 0.05), -r * r0 - 0.004, y, 0), armor, { mk: MK.iron }));
      parts.push(P(at(new CylinderG41(0.008, 0.008, 0.05, 6), -r * r0 - 0.014, y, 0), armor, { mk: MK.iron }));
    }
  }
  if (hi && doStyle === 'kebiki' && o.doKebiki) {
    // 雑賀の堀の胴にも、幅いっぱいに並ぶ毛引威を浅葱の糸で補う。
    // https://www.touken-world.jp/tips/59008/
    // 本数・幅は復元案。袖・草摺と同じ布の材質で、胴の共有形へ初回だけ結合する。
    const H = (1.46 - .88) / 6, count = 80, pitch = Math.PI * 2 / count;
    const radiusAt = (y) => {
      for (let i = 1; i < DO_PROF.length; i++) {
        const [ra, ya] = DO_PROF[i - 1], [rb, yb] = DO_PROF[i];
        if (y <= yb) return (ra + (rb - ra) * (y - ya) / (yb - ya)) * r0;
      }
      return DO_PROF[DO_PROF.length - 1][0] * r0;
    };
    for (let k = 0; k < count; k++) {
      const angle = k * pitch;
      // 右脇の開きを毛引威の面でふさがない。
      if (domaruOpening && Math.abs(angle - Math.PI * 1.5) < .036 + pitch * .39) continue;
      // 胸板・押付板・脇板へは糸を重ねず、小札の部分だけを綴る。
      const back = Math.abs(angle - Math.PI) < .8 + pitch / 2;
      const side = Math.abs(angle - Math.PI / 2) < .46 + pitch / 2 ||
        Math.abs(angle - Math.PI * 1.5) < .46 + pitch / 2;
      const limit = back ? 1.18 : side ? 1.3 : 1.34;
      for (let j = 0; j < 5; j++) {
        const y = .88 + j * H, top = Math.min(y + H - .003, limit);
        if (top <= y + .002) continue;
        const cord = surf(1, 2, (u, v) => {
          const th = angle + (u - .5) * pitch * .78;
          const py = y + .002 + v * (top - y - .002);
          const r = radiusAt(py) + (.009 - v * .006) * r0;
          return [Math.sin(th) * r, py, Math.cos(th) * r * .8];
        });
        parts.push(P(cord, lace, { mk: MK.cloth, reg: 'cord' }));
      }
    }
  }
  if (hi && doStyle === 'sugake' && o.doSugake) {
    // 雑賀の佐久間だけに、二筋ずつ並ぶ素懸威を形で補う。
    // https://api.online.bunka.go.jp/heritages/detail/575596
    // 茶の色・配置は復元案。共有する胴へ初回だけ結合する。
    const H = (1.46 - .88) / 6;
    const point = (angle, y, extra) => {
      for (let i = 1; i < DO_PROF.length; i++) {
        const [ra, ya] = DO_PROF[i - 1], [rb, yb] = DO_PROF[i];
        if (y > yb) continue;
        const r = (ra + (rb - ra) * (y - ya) / (yb - ya) + extra) * r0;
        return [Math.sin(angle) * r, y, Math.cos(angle) * r * .8];
      }
    };
    for (let k = 0; k < 8; k++) for (const offset of [-.035, .035]) {
      const angle = k * Math.PI / 4 + offset;
      for (let j = 0; j < 5; j++) {
        const y = .88 + j * H;
        // 最上段も胸板の下まで綴る。胸板を越えて首元へ糸を延ばさない。
        const top = Math.min(y + H + .002, 1.34);
        // 板の下縁・中央・上縁をたどり、次の段までつなぐ。
        const a = point(angle, y + .002, .009);
        const b = point(angle, (y + .002 + top) * .5, .006);
        const c = point(angle, top, .009);
        parts.push(P(limb(a, b, .003, .003, 4), lace, { reg: 'cord' }));
        parts.push(P(limb(b, c, .003, .003, 4), lace, { reg: 'cord' }));
      }
    }
  }
  if (o.backOpening) {
    // 腹巻は背で引き合わせる（兵庫県立歴史博物館）。寸法と緒の配置は補完。
    // https://rekihaku.pref.hyogo.lg.jp/digital_museum/bugu-kacchuu/kc_haramaki/
    // 割れ目の内側に鎧下を置き、胴の丸みに沿わせる。全て共有の胴へ結合する。
    const lining = new THREE.LatheGeometry(DO_PROF.map(([r, y]) => new THREE.Vector2(r * r0 - 0.008, y)), 2, Math.PI - 0.08, 0.16);
    lining.scale(1, 1, 0.8);
    parts.push(P(lining, under, { reg: 'cloth' }));
    for (const [r, y] of [DO_PROF[1], DO_PROF[3], DO_PROF[5]])
      parts.push(P(at(new BoxG41(0.045, 0.009, 0.009), 0, y, -(r * r0 + 0.009) * 0.8), laceColorAt(o.doLaceBands, y), { reg: 'cord' }));
  }
  if (rightOpening) {
    // 胴丸の右脇。細い合わせの内側へ鎧下を沿わせ、指定した威の色の引合緒を渡す。
    // 本編の右は +x。部品は胴へ結合し、近景・遠景とも作った形を共有する。
    const lining = new THREE.LatheGeometry(DO_PROF.map(([r, y]) => new THREE.Vector2(r * r0 - 0.008, y)), 2, Math.PI / 2 - 0.08, 0.16);
    lining.scale(1, 1, 0.8);
    parts.push(P(lining, under, { reg: 'cloth' }));
    for (const [r, y] of [DO_PROF[1], DO_PROF[3], DO_PROF[5]])
      parts.push(P(at(new BoxG41(0.009, 0.009, 0.036), r * r0 + 0.009, y, 0), lace, { reg: 'cord' }));
  }
  if (doStyle === 'sugake' && T === 0) {
    // 腹巻は背で引き合わせる：背の割れ目
    parts.push(P(at(new BoxG41(0.012, 0.5, 0.01), 0, 1.15, -0.2 * r0 * 0.8 - 0.005), 0x0e0c0a, { mk: MK.lac }));
  }
  if (o.domaru) {
    // 胴丸は着用者の右脇（-x）で引き合わせる。
    // 兵庫県立歴史博物館の形式解説を手掛かりにした補完。堀の伝来品の細部を断定しない。
    // https://rekihaku.pref.hyogo.lg.jp/digital_museum/bugu-kacchuu/kc_doumaru/
    // 胴の曲面に沿う細い合わせ目と引合緒を、共有する胴の形へ一度だけ結合する。
    // 開いた札の内側には鎧下を置く。表面へ黒線を重ねるだけにしない。
    // https://www.meihaku.jp/armor-basic/armor-structural/
    const seamProfile = (domaruOpening ? DO_PROF : DO_PROF.slice(0, 6))
      .map(([r, y]) => new THREE.Vector2(r * r0 + (domaruOpening ? -.008 : .012), y));
    const seam = new THREE.LatheGeometry(seamProfile, 1,
      -Math.PI / 2 - (domaruOpening ? .05 : .018), domaruOpening ? .1 : .036);
    seam.scale(1, 1, .8);
    parts.push(P(seam, domaruOpening ? under : 0x171411,
      domaruOpening ? { mk: MK.cloth, reg: 'cloth' } : { mk: MK.lac, reg: 'lacq' }));
    for (const i of [1, 3, 4]) {
      const [r, y] = DO_PROF[i], radius = r * r0 + .016;
      const cord = new THREE.LatheGeometry([
        new THREE.Vector2(radius, y - .004), new THREE.Vector2(radius, y + .004),
      ], 4, -Math.PI / 2 - .13, .26);
      cord.scale(1, 1, .8);
      parts.push(P(cord, lace, { reg: 'cord' }));
      if (hi) {
        // 雑賀の堀の引合緒は、横線だけでなく右脇で結んだ形へ補う。
        // 名古屋刀剣博物館の引合緒解説を手掛かりとする復元案。
        // https://www.meihaku.jp/armor-basic/armor-structural/
        // 結び・垂れの寸法は未確認。共有する胴へ結合し、毎コマは作らない。
        const knot = [-radius - .006, y, 0];
        for (const sd of [-1, 1]) {
          parts.push(P(at(new TorusG41(.011, .003, 4, 8),
            knot[0], y + .003, sd * .012, 0, Math.PI / 2, sd * .25),
          lace, { reg: 'cord' }));
          parts.push(P(limb(knot, [-radius - .009, y - .038, sd * .018],
            .0035, .003, 4), lace, { reg: 'cord' }));
        }
      }
    }
  }
  if (hi && o.domaru && o.kurijime != null) {
    // 雑賀の堀の胴丸に、腰を締める繰締緒と右腰の繰締鐶を補う。
    // https://www.meihaku.jp/armor-basic/armor-structural/
    // https://www.meihaku.jp/curator-tweet/curator-tweet-armor2/
    // 色・寸法・結びは復元案。胴の共有形へ結合し、毎コマの処理は増やさない。
    const waistPoint = (angle, side) => {
      const y = .99 + side * .014 * Math.sin(angle);
      const r = (.195 + (.208 - .195) * (y - .95) / .1) * r0 + .018;
      return [Math.sin(angle) * r, y, Math.cos(angle) * r * .8];
    };
    for (const side of [-1, 1]) for (let j = 0; j < 24; j++) {
      parts.push(P(limb(waistPoint(j * Math.PI / 12, side),
        waistPoint((j + 1) * Math.PI / 12, side), .004, .004, 4),
      o.kurijime, { reg: 'cord' }));
    }
    const ringX = waistPoint(-Math.PI / 2, 1)[0];
    parts.push(P(at(new TorusG41(.019, .0035, 4, 10),
      ringX, .99, 0, 0, Math.PI / 2), brass, { mk: MK.gold }));
    const knot = waistPoint(0, 1);
    for (const side of [-1, 1]) {
      parts.push(P(at(new TorusG41(.015, .004, 4, 10),
        side * .015, knot[1], knot[2] + .004, 0, 0, side * .4),
      o.kurijime, { reg: 'cord' }));
      parts.push(P(limb(knot, [side * .022, .93, knot[2] + .006],
        .004, .0035, 4), o.kurijime, { reg: 'cord' }));
    }
  }
  if (hi && o.honkozane && doStyle === 'kebiki') {
    // 比叡山の信長・光秀の胴。毛引威を横帯だけにせず、小札の外を密に通る糸で補う。
    // 京都国立博物館・井伊美術館の解説を参考にした復元。列数・厚みは実測ではない。
    // https://www.kyohaku.go.jp/jp/collection/meihin/kin/item07/
    // https://www.ii-museum.jp/blank-27
    // 生成時だけ既存の胴へ結合する。近い形と布材質を共用し、毎コマの処理は増やさない。
    const rAt = (y) => {
      for (let i = 1; i < DO_PROF.length; i++) {
        const [ra, ya] = DO_PROF[i - 1], [rb, yb] = DO_PROF[i];
        if (y <= yb) return ra + (rb - ra) * (y - ya) / (yb - ya);
      }
      return DO_PROF[DO_PROF.length - 1][0];
    };
    const nimai = o.doOpening === 'nimai', right = nimai || o.doOpening === 'right';
    const panels = nimai ? 2 : 1, gap = right ? 0.035 : 0;
    const span = (Math.PI * 2 - panels * gap) / panels, columns = 56 / panels;
    const pitch = span / columns, start = right ? Math.PI / 2 + gap / 2 : Math.PI;
    const step = (DO_PROF[DO_PROF.length - 1][1] - DO_PROF[0][1]) / 6;
    for (let row = 0; row < 6; row++) {
      const low = DO_PROF[0][1] + row * step;
      if (low >= 1.345) break; // 胸板には糸をかぶせない。
      // 胴の段の反りに沿わせ、小札の縁より外へ四ミリ出す。
      const points = [
        [low + 0.002, 0.0055], [low + step * 0.5, 0.0055 * 0.45],
        [Math.min(low + step - 0.003, 1.345), 0],
      ];
      if (row > 0) {
        // 胴の段の裾でも威糸を切らず、下の札の糸の上端へつなぐ。
        // 張り出す縁に沿って回し、板の中へ潜らせない。通し方と寸法は復元。
        // 同じ糸の断面だけ延ばし、形の共有・材質・描く回数は保つ。
        points.unshift([low - 0.003, 0], [low, 0]);
      }
      const profile = points.map(([y, edge]) => new THREE.Vector2((rAt(y) + edge) * r0 + 0.004, y));
      for (let panel = 0; panel < panels; panel++) for (let col = 0; col < columns; col++) {
        // 引き合わせと二枚胴の蝶番の隙間は渡らず、前後の板ごとに糸を収める。
        const a = start + panel * Math.PI + (col + 0.06) * pitch;
        const cord = new THREE.LatheGeometry(profile, 2, a, pitch * 0.88);
        cord.scale(1, 1, 0.8);
        // 色々威・肩取威（doLaceBands）は糸も段の色で（11/11 浅井・朝倉・三好の本小札で糸が一色に塗り潰していた）
        parts.push(P(cord, laceColorAt(o.doLaceBands, low + step * 0.5), { reg: 'cord' }));
      }
    }
  } else if (doStyle === 'kebiki') {
    // 比叡山の信長・光秀の遠景でも、胴丸の右脇と二枚胴の左右の合わせ目を紐で塞がない。
    // 胴と同じ角度で前後に分ける。紐の位置・幅は復元で、近景の毛引威はそのまま保つ。
    // 周方向の分割数と共有材質を保ち、生成時に既存の胴へ結合する。
    const nimai = o.honkozane && o.doOpening === 'nimai';
    const right = nimai || (o.honkozane && o.doOpening === 'right');
    const panels = nimai ? 2 : 1, gap = right ? 0.035 : 0;
    const span = Math.PI * 2 / panels - gap;
    const start = right ? Math.PI / 2 + gap / 2 : 0;
    for (const [y, r] of [[1.0, 0.214], [1.16, 0.236]]) for (let panel = 0; panel < panels; panel++) {
      if (y === 1.0 && hi && o.domaru && o.kurijime != null) continue;
      const b = new CylinderG41(r * r0 + 0.002, r * r0 + 0.002, 0.012,
        (hi ? 28 : 12) / panels, 1, true, start + panel * Math.PI, span);
      b.scale(1, 1, 0.8);
      parts.push(P(at(b, 0, y, 0), laceColorAt(o.doLaceBands, y), { reg: 'cord' }));
    }
  }
  // 胸板（前の上の板）と金具。侍大将から金の覆輪
  {
    const mp = [[0.244, 1.35], [0.236, 1.38], [0.2, 1.425], [0.16, 1.448]].map(([r, y]) => new THREE.Vector2(r * r0 * 1.02, y));
    const mb = new THREE.LatheGeometry(mp, hi ? 10 : 4, -0.62, 1.24); mb.scale(1, 1, 0.8);
    parts.push(P(mb, plateArmor, { mk: MK.lac, reg: 'lacq', c2: 0x4a2a1a, mk2: MK.lac }));
    if (hi || takigawaTakahimo) {
      const rim = arcRing(0.16 * r0 * 1.03, 0.006, 1.24, 0, 10); rim.scale(1, 1, 0.8);
      parts.push(P(at(rim, 0, 1.448, 0), T >= 2 ? gold : T >= 1 ? brass : armor, { mk: T >= 1 ? MK.gold : MK.lac }));
    }
    if (hi || o.takahimo) {
      // 高紐の鐶（左右の胸の上）
      for (const sd of [-1, 1]) {
        parts.push(P(at(ball(0.016, 0.012, 0.006, 8, 5), sd * 0.09, 1.42, 0.165 * r0), T >= 1 ? brass : 0x3a3e42, { mk: T >= 1 ? MK.gold : MK.iron }));
        parts.push(P(at(new TorusG41(0.012, 0.0035, 4, 8), sd * 0.09, 1.405, 0.175 * r0, 0.3), T >= 1 ? brass : 0x3a3e42, { mk: MK.iron }));
        // 胸の鐶から垂れる高紐。近い形に束ね、布と鉄の厚みを輪郭にも残す。
        if (o.takahimo == null || o.takahimo === true) parts.push(P(limb([sd * 0.09, 1.405, 0.185 * r0], [sd * 0.105, 1.33, 0.207 * r0], 0.005, 0.004, 4), laceColorAt(o.doLaceBands, 1.37), { reg: 'cord' }));
        if (o.takahimo === true) {
          // 比叡山の信長・光秀：肩の先と胸板の鐶を結び、途中で緒を途切れさせない。
          // 名古屋刀剣博物館の構造解説による復元。通し位置・留め具の形と寸法は実測ではない。
          // 近遠とも生成時に胴へ結合し、共有形・既存の布と漆の材質を使い回す。
          const shoulder = [sd * 0.15, 1.444, 0.11 * r0 - 0.02];
          const turn = [sd * 0.125, 1.438, 0.17 * r0];
          const ring = [sd * 0.09, 1.405, 0.185 * r0];
          parts.push(P(limb(shoulder, turn, 0.005, 0.005, 4), lace, { reg: 'cord' }));
          parts.push(P(limb(turn, ring, 0.005, 0.005, 4), lace, { reg: 'cord' }));
          parts.push(P(limb([sd * 0.09 - 0.014, 1.405, 0.19 * r0], [sd * 0.09 + 0.014, 1.405, 0.19 * r0], 0.004, 0.004, 4), 0x2a1e16, { mk: MK.lac, reg: 'lacq' }));
        }
      }
    }
  }
  if (o.domaru && o.sode) {
    // 袖を着けた胴丸の杏葉は両胸へ下げる（兵庫県立歴史博物館の形式解説）。
    // 堀の伝来品の付属品は未確認。色・輪郭は黒漆の復元案で、金小札とは分ける。
    // 胴の共有形へ結合し、近景・遠景とも残す。毎コマの部品や描画は増やさない。
    const leaf = new THREE.Shape();
    leaf.moveTo(0, .015); leaf.lineTo(.022, 0); leaf.lineTo(.031, -.035);
    leaf.lineTo(.025, -.065); leaf.lineTo(0, -.088);
    leaf.lineTo(-.025, -.065); leaf.lineTo(-.031, -.035); leaf.lineTo(-.022, 0);
    leaf.closePath();
    const plate = new THREE.ExtrudeGeometry(leaf, { depth: .006, bevelEnabled: false, steps: 1 });
    for (const sd of [-1, 1]) {
      const x = sd * .09, z = .216 * r0;
      if (o.goldKozane) {
        // 雑賀の堀の杏葉は胸の鐶でなく肩上から吊り、高紐を覆う位置へ戻す。
        // 遠い姿でも吊り元と胸に沿う位置を保ち、距離で胸の下へ飛ぶのを防ぐ。
        // https://www.meihaku.jp/armor-basic/armor-structural/
        // 胸の曲面に沿わせ、上端が胸板に埋まり、下端が宙に浮くのを防ぐ。
        // 色・寸法は復元案。共有する胴へ結合し、毎コマの処理は増やさない。
        const g = plate.clone(), p = g.attributes.position;
        const front = (px, py) => {
          let radius = DO_PROF[DO_PROF.length - 1][0] * r0;
          for (let i = 1; i < DO_PROF.length; i++) {
            const [ra, ya] = DO_PROF[i - 1], [rb, yb] = DO_PROF[i];
            if (py > yb) continue;
            radius = (ra + (rb - ra) * (py - ya) / (yb - ya)) * r0;
            break;
          }
          return Math.sqrt(Math.max(0, radius * radius - px * px)) * .8 + .015;
        };
        for (let i = 0; i < p.count; i++) {
          const px = sd * (.12 + p.getX(i)), py = 1.44 + p.getY(i);
          p.setXYZ(i, px, py, front(px, py) + p.getZ(i));
        }
        g.computeVertexNormals();
        parts.push(P(g, plateArmor, { mk: MK.lac, reg: 'lacq' }));
        parts.push(P(limb([sd * .145, 1.445, .105 * r0],
          [sd * .12, 1.455, front(sd * .12, 1.455) + .003], .004, .004, 4),
        lace, { reg: 'cord' }));
      } else {
        parts.push(P(at(plate.clone(), x, 1.37, z, 0, sd * .12, sd * .08), plateArmor, { mk: MK.lac, reg: 'lacq' }));
        parts.push(P(limb([x, 1.405, .175 * r0], [x, 1.383, z + .003], .004, .004, 4), lace, { reg: 'cord' }));
      }
    }
    plate.dispose();
  }
  // 家紋（足軽の御貸具足は胴の前に大きく）
  const mr = monReg(o.mon);
  // K300（11/15 Fable）：足軽の胸の紋は、漆に描いた金泥の擦れた色に（明るい金の 0xb08a3a は、近くで胴に貼った札・イラストに見えた）
  if (mr && T === 0 && !loan) {
    const mp = DO_PROF.slice(3, 6).map(([r, y]) => new THREE.Vector2(r * r0 * (hi && doStyle === 'okegawa' ? 1.05 : 1.03), y));
    const dec = new THREE.LatheGeometry(mp, hi ? 6 : 3, -0.42, 0.84); dec.scale(1, 1, 0.8);
    parts.push(P(dec, armor, { mk: MK.lac, reg: mr, c2: o.monCol || 0x6e5630, mk2: MK.gold }));
  }
  // 御貸具足（ashiDo）の胸にも家紋を一つ（金。陣笠の正面の紋とそろえる。kaito 10/31 夜）。胴と同じ形に合わせて薄く浮かせる
  //   11/1 kaito の手本（ref1）の胴は無地の黒漆。近い形は紋を外し（家の印は陣笠の前の紋と背の指物）、遠い形だけ残す
  if (mr && T === 0 && loan && !bareLoan && !hi) {
    const dec = surf(hi ? 4 : 2, hi ? 3 : 1, (u, v) => ashiPt((u - 0.5) * 0.55, 1.18 + v * 0.1, r0, 0.0035));
    parts.push(P(dec, armor, { mk: MK.lac, reg: mr, c2: o.monCol || 0x6e5630, mk2: MK.gold }));
  }
  }
  // 草摺：板を垂らし、裾へ広げる。足軽は五間、侍から七間、胴丸は八間
  parts = PT.hips;
  // 足軽の草摺の有無（units.js の六組。kusazuriCount: 0 は草摺なし）
  if (!shared.hips && !(loan && (bareLoan || o.kusazuriCount === 0))) {
    const np = kusazuriCount(o);
    // 桶側の胴の草摺は、鉄か革の板を五段、素懸で威す（胴の縦の板の絵は使わない）
    const kbase = doStyle === 'okegawa' || doStyle === 'hotoke' || doStyle === 'katahada' ? 'sugake' : doStyle;
    // 高画質の堀の浅葱糸威は、汎用の色々威へ替えず、毛引威の補完へ渡す。
    // 11/16 iMac n-kwatch（K348）：名の無い徒侍（T=1）の草摺が色々威の段で茶に見え、裾も張ってスカートのようだった（docs/evidence_imac_1116/K348/maeato_05b）。
    //   丸武の学び（docs/armor_study.md）どおり、色々威は武将（T>=2）だけ。侍は黒漆の板に紺の素懸（kbase）
    const kreg = T >= 2 && !o.doLaceBands && o.kusazuriColor == null && !o.takedaRed && !(hi && o.goldKozane) ? kbase + 'Iro' : kbase;
    // 手取川の利家は五段の板と白糸の段をそろえる。共通の八段の絵を使い回す。
    const krv = o.kusazuriLaceRows != null ? [0, o.kusazuriLaceRows / 8]
      : doStyle === 'okegawa' ? [0, 0.625] : doStyle === 'sugake' ? [0, 0.5] : [0, 0.625];
    // 足軽の近くの形：五段の板の下の縁がそれぞれ外へ出る（一枚の板に縞を描いた形に見せない）。上の端は 0.884 まで（上は揺糸の帯。板を揺らす骨の見分けを崩さない）
    // 足軽の近くの形は、上の端を胴の裾の内へ入れ（腰で胴の外へ張り出さない）、裾へ広がる板を少し長く
    const ash = hi && T === 0;
    // 伝来具足の実測長を指定した時だけ裾を延ばす。上端の段の隙間三ミリを除いた板の長さ。
    const measuredLength = o.kusazuriLength;
    // 軽い姿も腰幅を胴の内へ収める。切り替えで腰が張り出す人形体形を防ぐ。
    //   御貸具足の草摺は腿の中ほどまで（手本 docs/ashigaru_ref_1101 の ref1・ref8：白い腰帯の下に四段の板が腿を覆う。前の 17cm は腰の短い裾に見えた。11/3）
    const KY1 = T === 0 ? 0.872 : 0.884, KY0 = measuredLength ? KY1 - 0.003 - measuredLength : loan ? 0.65 : T === 0 ? 0.6 : 0.63;
    // 11/16 K348：名の無い侍（kacchu_generic の kusazuriNarrow）は裾を行灯の笠のように張らせず、腿に沿って下ろす（丸武・現存の当世具足の草摺）
    const KR0 = loan ? 0.215 : T === 0 ? 0.262 : o.kusazuriNarrow ? 0.238 : T === 1 ? 0.25 : 0.27, KR1 = loan ? 0.168 : T === 0 ? 0.18 : 0.202;   // 11/16 K348：侍の裾の張りを少し抑える（本物の草摺はほぼ真下へ垂れる）
    const kr = (y) => (KR0 + (KR1 - KR0) * (y - KY0) / (KY1 - KY0)) * r0;
    let kprof = null;
    // 近くの形は、侍の草摺も段の板に（一枚の板に縞を描いた形にしない）。
    // 比叡山の信長・光秀は遠景でも同じ五段の裾と重なりを保つ。
    // 本小札の細部は近景だけ。生成時に共有形へまとめ、材質や毎コマの処理は増やさない。
    // 比叡山の勝家・信盛も五段を保つ。小札の細分は増やさず、遠景用の少ない面で段を付ける。
    if (hi || takigawaKusazuri || o.honkozane || o.kusazuriStepped) {
      kprof = [];
      const KN = loan ? 4 : 5, H = (KY1 - KY0) / KN, t = loan ? 0.004 : ash ? 0.007 : 0.006;
      for (let j = 0; j < KN; j++) { const ya = KY0 + j * H, yb = ya + H; kprof.push([kr(ya), ya], [kr(ya) + t, ya + 0.002], [kr(ya + H * 0.5) + t * 0.45, ya + H * 0.5], [kr(yb - 0.003), yb - 0.003]); }
      kprof = kprof.map(([r, y]) => new THREE.Vector2(r, y));
    }
    for (let k = 0; k < np; k++) {
      const a = (k / np) * Math.PI * 2 + (np === 5 ? Math.PI / 5 : np === 4 ? Math.PI / 4 : 0);
      const L = (Math.PI * 2 / np) * (loan ? 0.9 : 0.93);
      let kz;
      if (kprof) {
        // 近景の草摺は腿に沿う丸みを残す。段の数は増やさず、共有する形の横方向だけ滑らかにする。
        // 比叡山の信長・光秀の本小札は、草摺にも札を重ねた縁を残す。
        // 札幅約一・八センチ・重ね代二ミリは描画上の復元。生成時だけ細分し、共有形へまとめる。
        const kozane = hi && o.honkozane;
        const segments = kozane ? Math.max(7, Math.ceil(L * KR0 * r0 / 0.018)) * 3 : hi ? (loan ? 5 : 7) : 3;
        kz = new THREE.LatheGeometry(kprof, segments, a + Math.PI - L / 2, L);
        const p = kz.attributes.position, uv = kz.attributes.uv;
        for (let i = 0; i < p.count; i++) {
          uv.setY(i, (p.getY(i) - KY0) / (KY1 - KY0));
          if (!kozane) continue;
          const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z);
          const phase = Math.round(uv.getX(i) * segments) % 3;
          const overlap = phase * 0.001;
          p.setX(i, x * (1 + overlap / r)); p.setZ(i, z * (1 + overlap / r));
        }
        if (kozane) kz.computeVertexNormals();
        kz.scale(1, 1, loan ? 0.76 : 0.86);
      } else { kz = arcCyl(KR1 * r0, KR0 * r0, KY1 - KY0, hi ? 3 : 2, L, a + Math.PI); kz.scale(1, 1, loan ? 0.8 : 0.86); at(kz, 0, (KY0 + KY1) * 0.5, 0); }
      if (takigawaKusazuri) {
        // 一益の草摺：跳ね上がった板を裏から見ても消さず、薄い札の厚みを補う。
        // 厚み・裏の仕上げは復元案。七間の分割と骨の割り当てを保ち、腰の共用形へ結合する。
        const inside = kz.clone(), outer = kz.attributes.position, inner = inside.attributes.position;
        for (let i = 0; i < inner.count; i++) {
          const x = inner.getX(i), z = inner.getZ(i) / .86;
          const scale = 1 - .002 / Math.hypot(x, z);
          inner.setX(i, x * scale); inner.setZ(i, z * scale * .86);
        }
        const index = inside.index.array;
        for (let i = 0; i < index.length; i += 3) {
          const t = index[i]; index[i] = index[i + 2]; index[i + 2] = t;
        }
        inside.computeVertexNormals();
        // 格子の頂点順に依存せず、表面の外周だけを拾って表裏をつなぐ。
        const boundary = new Map(), indices = kz.index.array;
        for (let i = 0; i < indices.length; i += 3) for (let j = 0; j < 3; j++) {
          const a = indices[i + j], b = indices[i + (j + 1) % 3];
          const key = Math.min(a, b) + '|' + Math.max(a, b);
          if (boundary.has(key)) boundary.delete(key); else boundary.set(key, [a, b]);
        }
        const positions = [];
        for (const [a, b] of boundary.values()) {
          for (const [p, i] of [[outer, b], [outer, a], [inner, a], [outer, b], [inner, a], [inner, b]]) {
            positions.push(p.getX(i), p.getY(i), p.getZ(i));
          }
        }
        const edging = new THREE.BufferGeometry();
        edging.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        edging.computeVertexNormals();
        parts.push(P(inside, armor, { mk: MK.lac, reg: 'lacq' }),
          P(edging, armor, { mk: MK.lac, reg: 'lacq' }));
      }
      parts.push(P(kz, kusazuriColor, { mk: kusazuriMat, reg: kreg, c2: lace, mk2: MK.cloth, rv: krv, ru: [0, 0.2] }));
      // 段ごとの威の色（kusazuriBands：下の段から五つ。謙信の紺に朱と白の段など）：各段の下半分に糸の帯を重ねる
      if (kprof && o.kusazuriBands) {
        const H = (KY1 - KY0) / 5;
        for (let j = 0; j < 5; j++) {
          const col = o.kusazuriBands[j]; if (col == null) continue;
          const ya = KY0 + j * H + H * 0.12, yb = KY0 + j * H + H * 0.62;
          const band = new THREE.LatheGeometry([new THREE.Vector2(kr(ya) + 0.0075, ya), new THREE.Vector2(kr(yb) + 0.0075, yb)], hi ? 7 : 3, a + Math.PI - L / 2, L);
          band.scale(1, 1, 0.86);
          parts.push(P(band, col, { mk: MK.cloth, reg: 'cord' }));
        }
      }
      if (takigawaKusazuri) {
        // 大滝寺の一益：五段分の模様には含まれない、草摺の裾板の菱縫を補う。
        // 福井市立郷土歴史博物館「甲冑の美」の草摺の補強・装飾の解説を参考にする。
        // https://www.history.museum.city.fukui.fukui.jp/tenji/kaisetsusheets/78.pdf
        // 黒い緒の数・寸法は復元案。高画質の近景・遠景で腰の形へ結合・保存する。
        const start = a + Math.PI - L / 2, step = L / 7;
        const point = (angle, y) => {
          // 板は七分割の面。実際の段の断面と面へ沿わせ、円周上に糸を浮かせない。
          let i = 1;
          while (i < kprof.length - 1 && kprof[i].y < y) i++;
          const lo = kprof[i - 1], up = kprof[i];
          const radius = lo.x + (up.x - lo.x) * (y - lo.y) / (up.y - lo.y);
          const mid = start + (Math.floor((angle - start) / step) + .5) * step;
          const r = radius * Math.cos(step / 2) / Math.cos(angle - mid) + .002;
          return [Math.sin(angle) * r, y, Math.cos(angle) * r * .86];
        };
        // 草摺の小札板の両端にも耳糸を通す。出典は上記の甲冑解説。
        // 段板の折り返しに沿って曲げ、板を貫く直線や宙に浮く緒にしない。
        // 色・通し方・太さは復元案。高画質だけで腰の共有形へ結合する。
        for (const edge of [-1, 1]) {
          const angle = start + L / 2 + edge * (L / 2 - .018);
          for (let j = 1; j < kprof.length; j++) {
            parts.push(P(limb(point(angle, kprof[j - 1].y), point(angle, kprof[j].y),
              .0025, .0025, 3), lace, { mk: MK.cloth, reg: 'cord' }));
          }
        }
        for (let j = 1; j <= 5; j++) {
          const angle = start + (j + .5) * step;
          for (const cross of [-1, 1]) {
            parts.push(P(limb(point(angle - step * .32, KY0 + .026 - cross * .01),
              point(angle + step * .32, KY0 + .026 + cross * .01), .0025, .0025, 4),
            lace, { mk: MK.cloth, reg: 'cord' }));
          }
        }
      }
      if (hi && o.honkozane && doStyle === 'kebiki') {
        // 比叡山の信長・光秀の草摺。毛引威を絵だけにせず、小札の反りに沿う糸も補う。
        // 光秀の胴・草摺を本小札毛引威とする井伊美術館の解説などを参考にした復元。
        // https://www.ii-museum.jp/blank-27
        // 列数・太さ・通し方は実測ではない。札ごとに一列とし、隣の草摺の間には渡さない。
        // 生成時に既存の草摺へ結合し、共有形・布材質・揺れる骨をそのまま使う。
        const columns = Math.max(7, Math.ceil(L * KR0 * r0 / 0.018));
        const pitch = L / columns, H = (KY1 - KY0) / 5;
        for (let row = 0; row < 5; row++) {
          const low = KY0 + row * H;
          // 上の段の裾を回り、下の段の糸の上端へつなぐ。五段を別々の縞にしない。
          // 糸の断面だけ延ばし、形の数・材質・揺れる骨は増やさない。
          const points = [];
          if (row > 0) points.push(
            new THREE.Vector2(kr(low - 0.003) + 0.004, low - 0.003),
            new THREE.Vector2(kr(low + 0.002) + 0.016, low - 0.002),
          );
          points.push(
            new THREE.Vector2(kr(low + 0.002) + 0.016, low + 0.002),
            new THREE.Vector2(kr(low + H * 0.5) + 0.0094, low + H * 0.5),
            new THREE.Vector2(kr(low + H - 0.003) + 0.004, low + H - 0.003),
          );
          for (let col = 0; col < columns; col++) {
            const cord = new THREE.LatheGeometry(points, 2, a + Math.PI - L / 2 + (col + 0.06) * pitch, pitch * 0.88);
            cord.scale(1, 1, 0.86);
            parts.push(P(cord, o.kusazuriBands?.[row] ?? lace, { reg: 'cord' }));
          }
        }
      }
      if (hi && o.domaru && o.goldKozane && kreg === 'kebiki') {
        // 雑賀の堀の草摺にも、袖と同じ浅葱の毛引威を形で補う。
        // 名古屋刀剣博物館の毛引威の説明を構造の参考とする。
        // https://www.meihaku.jp/armor-basic/armor-highlight/
        // 本数・寸法は復元案。薄い帯を段の面へ沿わせ、腰の共有形へ結合する。
        // 各間の既存の骨で揺らすため、描画回数と毎コマの処理は増えない。
        const H = (KY1 - KY0) / 5, count = 12, pitch = L * .92 / count;
        for (let j = 0; j < 5; j++) {
          const y = KY0 + j * H;
          for (let n = 0; n < count; n++) {
            const center = a + Math.PI + (n - (count - 1) / 2) * pitch;
            const cord = surf(1, 1, (u, v) => {
              const th = center + (u - .5) * pitch * .78;
              const py = y + .002 + v * (H - .005);
              const r = kr(py) + .016 - v * .012;
              return [Math.sin(th) * r, py, Math.cos(th) * r * .86];
            });
            parts.push(P(cord, lace, { mk: MK.cloth, reg: 'cord' }));
          }
        }
      }
      if (hi && o.kusazuriMimiito != null) {
        // 草摺の両縁を通る耳糸。雑賀の堀は浅葱、佐久間は茶で補う復元案。
        // 広島県「銀小札白糸威胴丸具足」の草摺の耳糸を構造の手掛かりとする。
        // https://www.pref.hiroshima.lg.jp/uploaded/attachment/655530.pdf
        // 五段の小口に沿わせ、各間の共有形へ結合する。既存の骨で揺らす。
        const H = (KY1 - KY0) / 5;
        for (const sd of [-1, 1]) {
          const th = a + Math.PI + sd * (L / 2 - .012);
          const point = (y, offset) => {
            const r = kr(y) + offset;
            return [Math.sin(th) * r, y, Math.cos(th) * r * .86];
          };
          for (let j = 0; j < 5; j++) {
            const y = KY0 + j * H;
            parts.push(P(limb(point(y + .002, .016), point(y + H - .003, .004),
              .0035, .0035, 4), o.kusazuriMimiito, { reg: 'cord' }));
          }
        }
      }
      if (hi && o.kusazuriHishinui != null) {
        // 雑賀の堀と佐久間の草摺の裾板へ菱縫を補う。色・針目・寸法は復元案。
        // 一乗谷朝倉氏遺跡発掘調査報告二十、草摺四一〇（最下段）の記述を参照。
        // https://sitereports.nabunken.go.jp/files/attach/64/64522/140420_1_特別史跡一乗谷朝倉氏遺跡発掘調査報告.pdf
        // 板の曲面へ沿わせて共有形へ結合し、既存の草摺の骨で一緒に揺らす。
        const H = (KY1 - KY0) / 5, y = KY0 + H * .5;
        const point = (th, py) => {
          const r = kr(py) + .012;
          return [Math.sin(th) * r, py, Math.cos(th) * r * .86];
        };
        for (let j = 0; j < 4; j++) {
          const th = a + Math.PI + (j - 1.5) * L / 4;
          for (const dir of [-1, 1]) parts.push(P(limb(
            point(th - dir * L / 12, y - .016),
            point(th + dir * L / 12, y + .016), .0025, .0025, 4),
          o.kusazuriHishinui, { reg: 'cord' }));
        }
      }
      if (hi && o.kusazuriSugake) {
        // 雑賀の佐久間の草摺も、間を空けた二筋ずつの糸で段の板をつなぐ。
        // 文化遺産オンライン「金小札赤糸素懸威腹巻」の二筋ずつ綴る構造を参考とする。
        // https://api.online.bunka.go.jp/heritages/detail/575596
        // 既存の素懸威を形で補う復元案。本人の所用品や当日の着用は未確認。
        // 板の傾斜に沿わせて共有する腰へ結合し、各間とともに揺らす。
        const H = (KY1 - KY0) / 5;
        for (const offset of [-.27, -.19, .19, .27]) {
          const th = a + Math.PI + offset * L;
          const point = (y, extra) => {
            const r = kr(y) + extra;
            return [Math.sin(th) * r, y, Math.cos(th) * r * .86];
          };
          for (let j = 0; j < 5; j++) {
            const y = KY0 + j * H;
            parts.push(P(limb(point(y + .002, .016), point(y + H - .003, .004),
              .003, .003, 4), o.odoshi ?? lace, { reg: 'cord' }));
          }
        }
      }
      if (o.kusazuriFur) {
        // 伝長近所用具足の裾板熊毛植毛。最下段だけを覆い、上四段の金箔と威糸は見せる。
        // 一枚ごとに薄い毛の帯を結合し、既存の草摺の骨で揺らす。毛一本ずつの物体は作らない。
        const seg = hi ? 8 : 4;
        const fur = arcCyl(kr(KY0 + 0.05) + 0.007, kr(KY0) + 0.012, 0.07, seg, L, a + Math.PI);
        const p = fur.attributes.position;
        for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) {
          // 毛先の丈を交互にずらす。継ぎ目の両端は短くして隣の板をつながない。
          const j = i % (seg + 1);
          p.setY(i, p.getY(i) - (j > 0 && j < seg && j % 2 ? 0.012 : 0));
        }
        fur.computeVertexNormals();
        fur.scale(1, 1, 0.86); at(fur, 0, KY0 + 0.015, 0);
        parts.push(P(fur, o.kusazuriFur, { mk: MK.cloth, reg: 'fur' }));
      }
      // 足軽：板の段をつなぐ二列の素懸の糸（段ごとに板の外の面に沿わせる）
      if (ash && !loan) {
        const H = (KY1 - KY0) / 5, c = a + Math.PI;
        for (let j = 0; j < 5; j++) for (const sd of [-1, 1]) {
          const th = c + sd * L * 0.2, y = KY0 + (j + 0.55) * H, r = kr(y) + 0.008;
          parts.push(P(at(new BoxG41(0.006, H * 0.8, 0.004), Math.sin(th) * r, y, Math.cos(th) * r * 0.86, 0, th, 0), lace, { reg: 'cord' }));
        }
      }
    }
    // 揺糸（胴と草摺をつなぐ糸）
    if (o.honkozane) {
      // 比叡山の信長・光秀。独立して揺れる草摺を、一周つながる布帯で塞がない。
      // 遠景も同じ揺糸を保ち、距離の切替で草摺の間が布帯に埋まるのを防ぐ。
      // 二将の腰の共有形を作る時だけ結合し、毎コマの処理や描画の束は増やさない。
      // 本小札の毛引威を参考にした復元。糸数・長さ・通し方は実測によらない。
      // 草摺と同じ角度・幅に収め、隣の間へ渡さない。生成時だけ腰の共有形へ結合する。
      // https://www.kyohaku.go.jp/jp/collection/meihin/kin/item07/
      // https://www.ii-museum.jp/blank-27
      const span = Math.PI * 2 / np * 0.97;
      const columns = Math.max(7, Math.ceil(span * KR0 * r0 / 0.018)), pitch = span / columns;
      const points = [new THREE.Vector2(0.214 * r0, 0.8825), new THREE.Vector2(0.203 * r0, 0.9175)];
      for (let k = 0; k < np; k++) for (let col = 0; col < columns; col++) {
        const start = k / np * Math.PI * 2 + Math.PI - span / 2 + (col + 0.06) * pitch;
        const cord = new THREE.LatheGeometry(points, 2, start, pitch * 0.88);
        cord.scale(1, 1, 0.84);
        parts.push(P(cord, lace, { reg: 'cord' }));
      }
    } else if (hi && (o.yurugi || o.domaru && o.goldKozane)) {
      // 雑賀の堀と佐久間は、腰を一続きの筒で塞がず、各間を吊る糸で補う。
      // 名古屋刀剣博物館の構造解説：https://www.meihaku.jp/armor-basic/armor-structural/
      // 本数・長さ・色は復元案。共有する腰の形へ結合し、材質や描画回数は増やさない。
      const step = Math.PI * 2 / np;
      for (let k = 0; k < np; k++) for (let j = 0; j < 4; j++) {
        const a = k * step + Math.PI + (j - 1.5) * step * .2;
        parts.push(P(limb(
          [Math.sin(a) * .203 * r0, .9175, Math.cos(a) * .203 * r0 * .84],
          [Math.sin(a) * .214 * r0, KY1, Math.cos(a) * .214 * r0 * .86],
          .0035, .0035, 4), lace, { reg: 'cord' }));
      }
    } else {
      const yb = hi && T === 0 ? new CylinderG41(0.178 * r0, 0.18 * r0, 0.035, 20, 1, true) : new CylinderG41(0.203 * r0, 0.214 * r0, 0.035, hi ? 28 : 10, 1, true); yb.scale(1, 1, 0.84);
      parts.push(P(at(yb, 0, 0.9, 0), lace, { reg: 'kebiki', rv: [0.3, 0.36], ru: [0, 1] }));
    }
  }
  parts = PT.torso;
  if (!shared.torso) {
  // 肩上（わたがみ）と小鰭（簡素な貸し具足は ashiDo の肩の紐で吊る）
  for (const sd of loan ? [] : [1, -1]) {
    if (T >= 1 && !o.nanban) {
      // 侍・武将の肩上：胴の前の上の縁（胸板）から肩を越えて背の押付板へ渡す、幅 6cm の漆の革の板（下の「胴の断面を移す」と同じ寸法。胴の変形はかけない）
      const zf = samuProfAt(1.385)[1] * r0, zb = samuProfAt(1.4)[2] * r0;
      const st = surf(hi ? 2 : 1, hi ? 12 : 6, (u, v) => {
        const ph = Math.PI / 2 - v * Math.PI, x = sd * (0.122 + (u - 0.5) * 0.06), base = ph > 0 ? 1.385 : 1.425;
        return [x, base + (1.475 - base) * Math.cos(ph), ph > 0 ? (zf + 0.004) * Math.sin(ph) : (zb + 0.004) * Math.sin(ph)];
      });
      const wg = P(st, o.goldKozane ? plateArmor : 0x2a1e16, { mk: MK.lac, reg: 'lacq' });
      wg.userData.noWarp = true; parts.push(wg);
    } else parts.push(P(at(new BoxG41(0.07, 0.018, 0.22 * r0), sd * 0.15, 1.435, -0.02), o.goldKozane ? plateArmor : T >= 1 ? 0x2a1e16 : armor, { mk: MK.lac, reg: 'lacq' }));
    if ((hi && !o.takahimo) || takigawaTakahimo) parts.push(P(at(new BoxG41(0.078, 0.01, 0.01), sd * 0.145, 1.452, 0.09), lace, { reg: 'cord' }));
    if (takigawaTakahimo) {
      // 大滝寺の一益：肩上と胸板の鐶を高紐でつなぐ。垂れた端だけにしない。
      // 刀剣ワールド桑名・多度別館「甲冑の部位解説」の肩上・高紐を参考にした復元。
      // https://www.touken-collection-kuwana.jp/armor-basic/kattyu-bui/
      // 色・通し方・寸法は所用品の再現ではない。胴へ結合・保存し、近景・遠景で共用する。
      for (const side of [-1, 1]) {
        const top = [sd * .145 + side * .008, 1.452, .09];
        const bend = [sd * .115 + side * .006, 1.44, .15 * r0];
        const ring = [sd * .09 + side * .006, 1.405, .185 * r0];
        parts.push(P(limb(top, bend, .004, .004, 4), lace, { reg: 'cord' }),
          P(limb(bend, ring, .004, .004, 4), lace, { reg: 'cord' }));
      }
    }
    // 小鰭：肩の外に寝かせて付ける（首の横に立てると顔にかぶる）
    if (T >= 1 && hi) { const kb = P(at(arcCyl(0.075, 0.085, 0.04, 4, 1.2, sd * Math.PI / 2), sd * (o.nanban ? 0.215 : 0.19), o.nanban ? 1.41 : 1.45, -0.01, 0, 0, sd * -1.1), plateArmor, { mk: MK.lac, reg: 'lacq' }); if (!o.nanban) kb.userData.noWarp = true; parts.push(kb); }
  }
  if (o.domaru) {
    // 胴丸の背の上端は、小札ではなく押付板で肩上を受ける。
    // 名古屋刀剣博物館の構造解説：https://www.meihaku.jp/armor-basic/armor-structural/
    // 雑賀の堀の所用品の細部は未確認。胸板と同じ黒漆で補う復元案。
    // 胴の曲面に沿わせ、共有する胴へ結合する。総角付の鐶より上に収める。
    const profile = DO_PROF.slice(5).map(([r, y]) => new THREE.Vector2(r * r0 + .009, y));
    const backPlate = new THREE.LatheGeometry(profile, hi ? 10 : 4, Math.PI - .8, 1.6);
    backPlate.scale(1, 1, .8);
    parts.push(P(backPlate, plateArmor, { mk: MK.lac, reg: 'lacq' }));
  }
  if (hi && o.domaru && o.wakiita) {
    // 胴丸の両脇上端を守る脇板。雑賀の堀だけに黒漆で補う復元案。
    // 名古屋刀剣博物館：https://www.meihaku.jp/armor-basic/armor-structural/
    // 脇の中央を低くし、胸板・押付板と同じ一枚板の材質で胴へ結合する。
    // 作るのは共有形の初回だけ。兵数・動き・描画回数は変えない。
    for (const sd of [-1, 1]) {
      const start = sd * Math.PI / 2 - .46;
      const plate = new THREE.LatheGeometry(DO_PROF.slice(4, 6).map(([r, y]) =>
        new THREE.Vector2(r * r0 + .012, y)), 8, start, .92);
      const p = plate.attributes.position;
      for (let i = 0; i < p.count; i++) {
        if (p.getY(i) < 1.34) continue;
        const angle = Math.atan2(p.getX(i), p.getZ(i));
        const t = Math.max(0, Math.min(1, (angle - start) / .92));
        p.setY(i, p.getY(i) - .035 * Math.sin(t * Math.PI));
      }
      plate.scale(1, 1, .8); plate.computeVertexNormals();
      parts.push(P(plate, plateArmor, { mk: MK.lac, reg: 'lacq' }));
    }
  }
  if (hi && typeof o.takahimo === 'number') {
    // 胸板と肩上を高紐でつなぐ（名古屋刀剣博物館の構造解説）。
    // https://www.meihaku.jp/armor-basic/armor-structural/
    // 雑賀の堀と佐久間だけに補う。色・寸法・結び方は伝来品の再現ではなく復元案。
    // 胴の共有形へ結合し、胸板・鐶と同じ変形で収める。材質・描画回数は増やさない。
    for (const sd of [-1, 1]) {
      const chest = [sd * .09, 1.405, .175 * r0];
      const knot = [sd * .145, 1.445, .105 * r0];
      parts.push(P(limb(chest, knot, .005, .005, 4), o.takahimo, { reg: 'cord' }));
      parts.push(P(limb(knot, [sd * .15, 1.454, .04 * r0], .005, .005, 4),
        o.takahimo, { reg: 'cord' }));
      for (const side of [-1, 1]) {
        parts.push(P(at(new TorusG41(.012, .004, 4, 8),
          knot[0] + side * .012, knot[1], knot[2] + .006, -.45, 0, side * .4),
        o.takahimo, { reg: 'cord' }));
        parts.push(P(limb(knot,
          [knot[0] + side * .018, 1.411, knot[2] + .02], .004, .004, 4),
        o.takahimo, { reg: 'cord' }));
      }
    }
  }
  // 背の総角（あげまき）：侍から
  if (T >= 1 && (hi || o.sodeStyle === 'osode')) {
    // 雑賀の堀と佐久間では、従来の位置だと総角が背の小札に埋まる。
    // 胴の最も張る段とその厚みより外へ出し、垂れは背の曲面へ沿わせる。
    // 形は一度だけ胴へ結合し、既存の糸・金具の材質を共用する。
    const supportedKnot = o.domaru || o.agemaki;
    const knotZ = supportedKnot ? -(0.248 * r0 * 0.8 + 0.018) : -0.198 * r0 * 0.8 - 0.012;
    for (const sd of [-1, 1]) parts.push(P(at(new TorusG41(0.024, 0.007, 4, 10), sd * 0.024, 1.24, knotZ, 0, 0, sd * 0.6), lace, { reg: 'cord' }));
    if (supportedKnot) {
      // 総角は背の鐶から下げる。名古屋刀剣博物館の部位解説を参照。
      // https://www.meihaku.jp/armor-basic/armor-structural/
      // 二人の所用品の意匠・緒の色は未確認。簡素な金具と各人の威糸で補う。
      parts.push(P(at(new TorusG41(0.012, 0.0035, 4, 8), 0, 1.32, knotZ), brass, { mk: MK.gold }));
      parts.push(P(limb([0, 1.309, knotZ], [0, 1.24, knotZ], 0.005, 0.005, 4), lace, { reg: 'cord' }));
      for (const sd of [-1, 1]) {
        parts.push(P(limb([sd * 0.012, 1.24, knotZ], [sd * 0.018, 1.18, -0.232 * r0 * 0.8 - 0.018], 0.006, 0.006, 4), lace, { reg: 'cord' }));
        parts.push(P(limb([sd * 0.018, 1.18, -0.232 * r0 * 0.8 - 0.018], [sd * 0.027, 1.11, -0.224 * r0 * 0.8 - 0.018], 0.006, 0.006, 4), lace, { reg: 'cord' }));
      }
    } else {
      for (const sd of [-1, 1]) parts.push(P(at(new BoxG41(0.014, 0.12, 0.006), sd * 0.018, 1.17, -0.2 * r0 * 0.8 - 0.012, 0, 0, sd * 0.15), lace, { reg: 'cord' }));
    }
  }
  }
  // 袖：肩から下げた板の段（侍から）。足軽大将から冠板に金具
  for (const sd of [1, -1]) {
    if (T === 0 || !o.sode || shared[sd > 0 ? 'sodeP' : 'sodeN']) continue;
    parts = sd > 0 ? PT.sodeP : PT.sodeN;
    if (o.sodeStyle === 'osode' && OSODE_ALLOWED) {
      // 伝信長所用具足の大袖。腕を包む壺袖でなく、肩から吊った幅広い七段の板。
      // 長さは京都国立博物館の解説による。幅・厚み・反りと吊るす位置は復元。
      // 近景も遠景も同じ輪郭を使い、既存の袖の束と揺れる骨へまとめる。
      // 冠板も含めた全長を三十六・四センチにする。重ね代で裾を延ばさない。
      const rows = 7, height = 0.364, crownTop = 1.426, crownHeight = 0.026;
      const panelTop = crownTop - crownHeight, bottom = crownTop - height;
      const step = (panelTop - bottom) / rows;
      // 大袖を平らな箱にせず、幅の中央が外へ張る緩い反りを付ける復元案。
      // 反り一・二センチは実測ではない。冠板・威糸も同じ面へ沿わせて結合する。
      const bow = (g, width, z0 = 0) => {
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const z = (p.getZ(i) + z0) * 2 / width;
          p.setX(i, p.getX(i) + sd * 0.012 * (1 - z * z));
        }
        g.computeVertexNormals();
        return g;
      };
      for (let j = 0; j < rows; j++) {
        const top = Math.min(crownTop, panelTop - j * step + 0.003);
        const low = Math.max(bottom, panelTop - (j + 1) * step - 0.003);
        // 本小札の大袖を一枚板にしない。外面に札の重なりを刻み、既存の袖へ結合する。
        // 一段十六枚・重ね代二ミリは復元。近景だけ細分し、遠景の輪郭と全長は保つ。
        const width = 0.27 + j * 0.002, segments = hi && o.honkozane ? 48 : 8;
        const g = new BoxG41(0.018, top - low, width, 1, 1, segments);
        if (segments > 1) {
          const p = g.attributes.position;
          for (let i = 0; i < p.count; i++) {
            if (!hi || !o.honkozane || sd * p.getX(i) < 0.008) continue;
            const phase = Math.round((p.getZ(i) / width + 0.5) * segments) % 3;
            p.setX(i, p.getX(i) + sd * phase * 0.001);
          }
          g.computeVertexNormals();
        }
        parts.push(P(at(bow(g, width), sd * (0.315 + j * 0.005), (top + low) / 2, 0), armor,
          { mk: MK.lac, reg: 'kebiki', c2: lace, c2Bands: o.sodeLaceBands, mk2: MK.cloth, rv: [(rows - 1 - j) / 8, (rows - j) / 8], ru: [0, 0.27] }));
        if (hi && o.honkozane) {
          // 京都国立博物館が記す、紺糸を隙間なく通す毛引威。
          // https://www.kyohaku.go.jp/jp/collection/meihin/kin/item07/
          // 小札の外面で段をつなぐ糸の厚みも示す。列数・太さ・通し方は復元。
          // 近い大袖だけ生成時に結合し、既存の布材質と袖の骨を共用する。
          const pitch = width / 16;
          for (let k = 0; k < 16; k++) {
            const cord = new BoxG41(0.004, top - low + 0.002, pitch * 0.88);
            parts.push(P(at(bow(cord, width, -width / 2 + (k + 0.5) * pitch), sd * (0.329 + j * 0.005), (top + low) / 2,
              -width / 2 + (k + 0.5) * pitch), laceColorAt(o.sodeLaceBands, (top + low) / 2), { reg: 'cord' }));
            if (j > 0) {
              // 段が外へ張り出す所でも、威糸を上の札から下の札へつなぐ。
              // 袖幅の広がりにも合わせ、上下の列の端へ結ぶ。寸法・通し方は復元。
              // 生成時に同じ袖へ結合し、共有形と布材質を使い回す。
              const prevZ = -(width - 0.002) / 2 + (k + 0.5) * (width - 0.002) / 16;
              const z = -width / 2 + (k + 0.5) * pitch;
              const seam = panelTop - j * step;
              const bridge = new BoxG41(0.004, 0.008, pitch * 0.88);
              const p = bridge.attributes.position;
              for (let i = 0; i < p.count; i++) {
                const t = p.getY(i) / 0.008;
                p.setX(i, p.getX(i) - sd * 0.005 * t);
                p.setZ(i, p.getZ(i) + (prevZ - z) * t);
              }
              bridge.computeVertexNormals();
              parts.push(P(at(bow(bridge, width - 0.001, (prevZ + z) / 2), sd * (0.329 + (j - 0.5) * 0.005), seam,
                (prevZ + z) / 2), laceColorAt(o.sodeLaceBands, seam), { reg: 'cord' }));
            }
          }
        }
      }
      parts.push(P(at(bow(new BoxG41(0.022, crownHeight, 0.28, 1, 1, 8), 0.28), sd * 0.315, crownTop - crownHeight / 2, 0), armor, { mk: MK.lac, reg: 'lacq' }));
      // 肩上から冠板へ渡す紐。反りで外へ張る板の上端までつなぎ、途中で浮かせない。
      // 通し位置は実測ではない復元。近遠とも生成時に既存の袖へ結合して共有する。
      for (const dz of [-0.08, 0.08]) {
        const crownX = 0.315 + 0.012 * (1 - (2 * dz / 0.28) ** 2);
        parts.push(P(limb([sd * 0.17, 1.441, dz], [sd * crownX, crownTop, dz], 0.0045, 0.0045, 4), lace, { reg: 'cord' }));
      }
      // 背の総角から大袖の後ろへ渡す掛緒。肩の紐だけで袖を浮かせない。
      // https://www.meihaku.jp/art-knowledge/yoroichakuyou-shidai/
      // 一般的な結着構造による復元。寸法と通し位置は伝来品の実測ではない。
      // 生成時に袖の共有形へまとめ、近遠とも既存の布材質と袖の骨を使う。
      const back = [sd * 0.024, 1.24, -0.198 * r0 * 0.8 - 0.012];
      const turn = [sd * 0.18, 1.32, -0.19];
      const crown = [sd * (0.315 + 0.012 * (1 - (0.16 / 0.28) ** 2)), crownTop - crownHeight / 2, -0.08];
      parts.push(P(limb(back, turn, 0.004, 0.004, 4), lace, { reg: 'cord' }));
      parts.push(P(limb(turn, crown, 0.004, 0.004, 4), lace, { reg: 'cord' }));
      continue;
    }
    const rowsN = T >= 2 ? 6 : 5;
    if (o.domaru) {
      // 上級武者の胴丸は大袖を着ける（兵庫県立歴史博物館の形式解説）。
      // https://rekihaku.pref.hyogo.lg.jp/digital_museum/bugu-kacchuu/kc_doumaru/
      // 堀の伝来品の寸法は未確認。壺袖の筒形でなく、幅を保つ板の段で補う。
      // 既存の袖の骨で揺らす共有形へ結合し、部品や材質を毎コマ増やさない。
      const y0 = 1.39, y1 = 1.05, H = (y0 - y1) / rowsN;
      const sleeveLace = doStyle === 'sugake' ? 'sugake' : 'kebiki';
      for (let j = 0; j < rowsN; j++) {
        const y = y0 - (j + .5) * H;
        parts.push(P(at(new BoxG41(.018, H + .008, .34),
          sd * (.30 + (y0 - y) * .15), y, 0, 0, 0, sd * .15), armor,
        { mk: kozaneMk, reg: sleeveLace, c2: lace, mk2: MK.cloth,
          rv: [(rowsN - 1 - j) / 8, (rowsN - j) / 8], ru: [0, .22] }));
        if (hi && o.sodeLining != null) {
          // 大袖の裏包。山口県の文化財要録にある栗色韋無地を構造の参考にする。
          // https://bunkazai.pref.yamaguchi.lg.jp/sp/bunkazai/summary.asp?mid=70095
          // 堀の所用品の色・寸法は未確認。札の内面へ沿わせ、表の威糸を覆わない。
          // 既存の袖へ結合して保管し、材質と骨を共用する。毎コマの生成はない。
          parts.push(P(at(new BoxG41(.002, H + .008, .34),
            sd * (.30 + (y0 - y) * .15 - .010 * Math.cos(.15)),
            y - .010 * Math.sin(.15), 0, 0, 0, sd * .15),
          o.sodeLining, { mk: MK.cloth }));
        }
        if (hi && o.goldKozane && sleeveLace === 'kebiki') {
          // 雑賀の堀の大袖は、金小札を浅葱の毛引威で綴る復元案。
          // https://www.meihaku.jp/armor-basic/armor-highlight/
          // 二筋ずつの素懸威と区別し、幅いっぱいへ細かく糸を並べる。
          // 本数・幅は所用品の再現ではない。薄い四角の面を共有形へ結合し、
          // 袖の骨で一緒に揺らす。材質・描画回数・毎コマの処理は増やさない。
          for (let k = 0; k < 20; k++) {
            const z = (k - 9.5) * .016;
            const cord = surf(1, 1, (u, v) => {
              const dy = (v - .5) * (H + .008);
              return [sd * (.30 + (y0 - y) * .15 + .012 * Math.cos(.15) - dy * Math.sin(.15)),
                y + .012 * Math.sin(.15) + dy * Math.cos(.15), z - sd * (u - .5) * .011];
            });
            parts.push(P(cord, lace, { mk: MK.cloth, reg: 'cord' }));
          }
        }
      }
      parts.push(P(at(new BoxG41(.024, .03, .35), sd * .30, 1.40, 0),
        plateArmor, { mk: MK.lac, reg: 'lacq' }));
      if (hi && o.sodeMimiito != null) {
        // 大袖の前後の縁を通る耳糸。雑賀の堀だけに浅葱で補う復元案。
        // 広島県「銀小札白糸威胴丸具足」の大袖の耳糸を構造の手掛かりとする。
        // https://www.pref.hiroshima.lg.jp/uploaded/attachment/655530.pdf
        // 伝来品の色・組み方は写さない。袖の共有形へ結合し、既存の骨で揺らす。
        for (const z of [-.171, .171]) for (let j = 0; j < rowsN; j++) {
          const center = y0 - (j + .5) * H;
          // 各札板の傾きに沿わせ、耳糸が小口へ埋まるのを防ぐ。
          const point = (dy) => [
            sd * (.30 + (y0 - center) * .15 + .012 * Math.cos(.15) - dy * Math.sin(.15)),
            center + .012 * Math.sin(.15) + dy * Math.cos(.15), z,
          ];
          parts.push(P(limb(point(-H / 2 - .004), point(H / 2 + .004),
            .004, .004, 4), o.sodeMimiito, { reg: 'cord' }));
        }
      }
      if (hi) {
        // 大袖の後ろの緒を総角へ留める（名古屋刀剣博物館の構造解説）。
        // https://www.meihaku.jp/armor-basic/armor-structural/
        // 堀の所用品の結び方・色・寸法は未確認。浅葱の緒で構造を補う復元案。
        // 総角側は名将の胴の変形後の位置へ合わせ、袖側は後縁へ結ぶ。
        const knotX = .024, knotY = 1.24;
        const named = typeof o.face === 'string' && o.face.startsWith('g:');
        const knotZ = -(0.248 * r0 * 0.8 + .018);
        const start = [sd * knotX * (named ? .86 + .05 * ((knotY - .88) / .42) : 1),
          knotY, knotZ * (named ? .72 + .2 * (knotX / (.25 * r0)) : 1)];
        const bend = [sd * .18, 1.21, -.24 * r0];
        const end = [sd * .33, 1.24, -.18];
        parts.push(P(limb(start, bend, .005, .005, 4), lace, { reg: 'cord' }));
        parts.push(P(limb(bend, end, .005, .005, 4), lace, { reg: 'cord' }));
        // 大袖の裾板に菱縫を補う。山口県の文化財要録「紺糸威肩紅腹巻」付大袖を参照。
        // https://bunkazai.pref.yamaguchi.lg.jp/sp/bunkazai/summary.asp?mid=70095
        // 堀所用の色・針目は未確認なので、浅葱の威糸で補う復元案。
        // 既存の袖の共有形へ結合し、袖の骨と一緒に揺らす。
        const stitchPoint = (y, z) => [sd * (.30 + (y0 - y) * .15 + .014), y, z];
        for (let k = 0; k < 6; k++) {
          const z = -.135 + k * .054, y = y1 + H * .5;
          for (const dir of [-1, 1]) parts.push(P(limb(
            stitchPoint(y - .016, z - dir * .018),
            stitchPoint(y + .016, z + dir * .018), .0025, .0025, 4),
          lace, { reg: 'cord' }));
        }
      }
      // 肩上と冠板を袖緒でつなぎ、大袖が肩の外へ浮いた板に見えないようにする。
      // 緒の位置・太さ・浅葱色は堀の伝来品では確認できない復元案。
      // 袖と同じ共有形へ結合し、既存の骨で揺らす。材質・描画回数は増やさない。
      for (const dz of [-.08, .08]) {
        parts.push(P(limb([sd * .17, 1.445, dz], [sd * .245, 1.425, dz],
          .006, .006, 4), lace, { reg: 'cord' }));
        parts.push(P(limb([sd * .245, 1.425, dz], [sd * .30, 1.405, dz],
          .006, .006, 4), lace, { reg: 'cord' }));
      }
      if (hi) for (const dz of [-.12, .12])
        parts.push(P(at(ball(.012, .012, .005, 8, 5), sd * .315, 1.40, dz,
          0, sd * Math.PI / 2), gold, { mk: MK.gold }));
      continue;
    }
    // 伝来具足の袖の威し方がある時は、身分で決めた汎用の模様より先に使う。
    const sodeBase = o.sodeStyle === 'kiritsuke' || (o.sodeStyle === 'osode' && !OSODE_ALLOWED) ? 'kebiki' : o.sodeStyle ?? (T >= 2 ? 'kebiki' : 'sugake');
    const iro = !o.sodeLaceBands && !o.takedaRed && !o.honkozane && !o.sodeCrownFit;
    const sodeStyle = iro ? sodeBase + 'Iro' : sodeBase;
    const tsubo = o.sodeShape === 'tsubo';
    const span = Math.PI * (tsubo ? 0.9 : 0.7), start = sd * Math.PI / 2 - span / 2;
    // 壺袖は腕へ沿う深い湾曲と、裾が内へすぼまる輪郭を作る。閉じた筒にはしない。
    // 蟹江町の甲冑解説を形の参考にする。寸法は復元案。
    // https://www.town.kanie.aichi.jp/uploaded/attachment/23878.pdf
    // 板と上に重ねる威糸を同じ座標で曲げ、浮いた糸や左右のずれを作らない。
    // 形を共有する時だけ加工し、毎コマの更新や材質・板の数は増やさない。
    const sleeveAt = (g, y) => {
      if (!tsubo) return at(g.scale(0.5, 1, 1), sd * 0.2625, y, 0);
      g.scale(0.8, 1, 1);
      const points = g.attributes.position;
      for (let i = 0; i < points.count; i++) {
        const t = Math.max(0, Math.min(1, (1.39 - y - points.getY(i)) / 0.24));
        points.setX(i, points.getX(i) - sd * 0.025 * t * t);
      }
      g.computeVertexNormals();
      return at(g, sd * 0.225, y, 0);
    };
    if (hi || takigawaSode) {
      // 裾の折り返しまで同じ板に含め、段の厚みに光が当たるようにする。
      const y0 = 1.39, y1 = 1.15, H = (y0 - y1) / rowsN;
      for (let j = 0; j < rowsN; j++) {
        const yt = y0 - j * H, rt = 0.125 - 0.031 * j / rowsN, rb = 0.125 - 0.031 * (j + 1) / rowsN + 0.004;
        // 表と小口の光を分けつつ、八分割の滑らかさと肩への位置合わせを保つ。
        const kiritsuke = o.sodeStyle === 'kiritsuke';
        const g = sleevePlate(rt, rb, H + 0.008, span, sd * Math.PI / 2, kiritsuke ? 48 : 8);
        if (kiritsuke) {
          // 光秀の伝来具足を参考にした切付小札。別々の札を重ねず、一枚板の上端を刻む。
          // 一段十六山・谷の深さ四ミリは描画上の復元。近い袖だけ生成時に加工して共有する。
          // 六点の断面の最後が上端。小口と裾の厚み、模様の座標は保つ。
          const p = g.attributes.position;
          for (let i = 5; i < p.count; i += 6) {
            if (Math.floor(i / 6) % 3 === 0) p.setY(i, p.getY(i) - 0.004);
          }
          g.computeVertexNormals();
        }
        g.translate(0, -H / 2 - 0.004, 0);
        const cordLace = o.sodeLaceBands?.find(([top]) => yt - H * 0.52 <= top)?.[1] ?? (iro && !o.goldKozane ? iroLaceColor(8 - rowsN + j) : lace);
        const offsets = o.sodeStyle === 'sugake' ? [-.48, -.36, .36, .48] : [-.42, .42];
        parts.push(P(sleeveAt(g, yt), armor, { mk: kozaneMk, reg: sodeStyle, c2: lace, c2Bands: o.sodeLaceBands, mk2: MK.cloth, rv: [(rowsN - 1 - j) / 8, (rowsN - j) / 8], ru: [0, 0.22] }));
        if (kiritsuke) {
          // 比叡山の光秀だけ、紅糸を札頭の十六山にそろえて密に並べる復元案。
          // 列数・太さ・通し方は実測ではない。板の反りに沿う薄い糸を生成時に袖へ結合し、
          // 既存の布材質・共有形・揺れる骨を使う。毎コマの生成や描画の束は増やさない。
          const pitch = span / 16;
          for (let k = 0; k < 16; k++) {
            const a = sd * Math.PI / 2 - span / 2 + (k + 0.5) * pitch;
            // 上段の折り返しの外を回り、下段の糸の上端へ渡す。
            // 次段の上半径は rb - 0.004。継ぎ目を同じ座標にし、
            // 段ごとに浮いて途切れる糸にしない。通し方と寸法は復元。
            const profile = [];
            if (j < rowsN - 1) profile.push(
              new THREE.Vector2(rb - 0.002, -H - 0.012),
              new THREE.Vector2(rb + 0.003, -H - 0.010),
            );
            profile.push(
              new THREE.Vector2(rb + 0.004, -H - 0.002),
              new THREE.Vector2(rt + 0.002, j > 0 ? -0.012 : -0.004),
            );
            const cord = new THREE.LatheGeometry(profile, 2, a - pitch * 0.41, pitch * 0.82);
            parts.push(P(sleeveAt(cord, yt), lace, { reg: 'cord' }));
          }
        } else for (const da of offsets) {
          // 共通の袖は二列の縅を板の面へ密着させる。
          const a = sd * Math.PI / 2 + da, r = (rt + rb) * 0.5 + 0.004;
          const cord = at(new BoxG41(0.006, H * 0.82, 0.005), Math.sin(a) * r, -H * 0.52, Math.cos(a) * r, 0, a);
          parts.push(P(sleeveAt(cord, yt), cordLace, { reg: 'cord' }));
        }
        if (takigawaSode) {
          // 小札板の両端を通す耳糸。福井市立郷土歴史博物館「甲冑の美」を参考に補う。
          // https://www.history.museum.city.fukui.fukui.jp/tenji/kaisetsusheets/78.pdf
          // 黒い緒の通し方と寸法は復元案。段板と同じ袖に結合し、遠景でも共有する。
          for (const edge of [-1, 1]) {
            const a = sd * Math.PI / 2 + edge * (span / 2 - .035);
            const top = [Math.sin(a) * (rt + .003), -.004, Math.cos(a) * (rt + .003)];
            const bottom = [Math.sin(a) * (rb + .003), -H - .004, Math.cos(a) * (rb + .003)];
            parts.push(P(sleeveAt(limb(top, bottom, .0035, .0035, 4), yt), cordLace, { reg: 'cord' }));
          }
        }
        if (o.sodeMimiito != null) {
          // 湾曲した袖の前後の小口を耳糸で綴じる。雑賀の佐久間だけに補う復元案。
          // 各段のすぼまりに沿わせ、袖の共有形に結合して既存の骨で揺らす。
          for (const edge of [-1, 1]) {
            const a = sd * Math.PI / 2 + edge * span / 2;
            parts.push(P(sleeveAt(limb(
              [Math.sin(a) * (rt + .004), 0, Math.cos(a) * (rt + .004)],
              [Math.sin(a) * (rb + .004), -H - .008, Math.cos(a) * (rb + .004)],
              .004, .004, 4), yt), o.sodeMimiito, { reg: 'cord' }));
          }
        }
        if (j === rowsN - 1 && o.sodeHishinui != null) {
          // 雑賀の佐久間の裾板を綴じる菱縫。茶の色・針目は復元案。
          // 袖板と同じ縮尺・傾斜へ合わせ、共有形に結合して既存の骨で揺らす。
          const point = (a, down) => {
            const r = rt + (rb + .002 - rt) * down + .004;
            return [Math.sin(a) * r, -(H + .008) * down, Math.cos(a) * r];
          };
          for (let k = 0; k < 6; k++) {
            const a = sd * Math.PI / 2 - .75 + k * .3;
            for (const dir of [-1, 1]) parts.push(P(sleeveAt(limb(
              point(a - dir * .09, .28), point(a + dir * .09, .80),
              .0025, .0025, 4), yt), o.sodeHishinui, { reg: 'cord' }));
          }
        }
      }
      // 冠板を肩へ吊る二本の紐。板だけが宙に浮いた輪郭にしない。
      // 紐は肩の端から袖の冠板へ短く（肩の上から横へ突き出る棒に見せない。11/1）
      for (const dz of [-0.06, 0.06]) parts.push(P(limb([sd * 0.235, 1.43, dz * 0.85], [sd * 0.27, 1.40, dz], 0.004, 0.004, 3), laceColorAt(o.sodeLaceBands, 1.425), { reg: 'cord' }));
      if (takigawaSode) {
        // 大滝寺の一益：裾板を交差する菱縫。色・数・寸法は一般的な構造の復元。
        // 福井市立郷土歴史博物館「甲冑の美」の菱縫の解説を参考にする。
        // https://www.history.museum.city.fukui.fukui.jp/tenji/kaisetsusheets/78.pdf
        // 段板と緒を近景・遠景とも同じ袖へ結合・保存し、袖の骨と一緒に動かす。
        const r = .104, y = 1.166;
        for (let k = 0; k < 5; k++) {
          const a = sd * Math.PI / 2 + (k - 2) * .4;
          for (const cross of [-1, 1]) {
            const a0 = a - .14, a1 = a + .14;
            const cord = limb([Math.sin(a0) * r, -.009 * cross, Math.cos(a0) * r],
              [Math.sin(a1) * r, .009 * cross, Math.cos(a1) * r], .003, .003, 4);
            parts.push(P(sleeveAt(cord, y), lace, { reg: 'cord' }));
          }
        }
      }
    } else if (o.sodeStyle === 'kiritsuke' || o.sodeCrownFit) {
      // 比叡山の光秀・勝家・信盛。遠くでも袖の段・反り・裾の折り返しを近景とそろえる。
      // 冠板へ結着する素懸威の袖も、一枚の筒へ戻さず、同じ六段の輪郭を保つ。
      // 切付小札の刻みと糸の厚みは近景で示し、ここでは共有する湾曲板へまとめる。
      // 段数・寸法は復元案。生成時だけ作り、毎コマの処理や材質は増やさない。
      const H = (1.39 - 1.15) / rowsN;
      for (let j = 0; j < rowsN; j++) {
        const rt = 0.125 - 0.031 * j / rowsN, rb = 0.125 - 0.031 * (j + 1) / rowsN + 0.004;
        const g = sleevePlate(rt, rb, H + 0.008, span, sd * Math.PI / 2, 8);
        g.translate(0, -H / 2 - 0.004, 0);
        parts.push(P(sleeveAt(g, 1.39 - j * H), armor, { mk: kozaneMk, reg: sodeStyle, c2: lace, c2Bands: o.sodeLaceBands, mk2: MK.cloth,
          rv: [(rowsN - 1 - j) / 8, (rowsN - j) / 8], ru: [0, 0.22] }));
      }
    } else {
      const g = new CylinderG41(0.125, 0.098, 0.24, 3, 1, true, start, span);
      parts.push(P(sleeveAt(g, 1.27), armor, { mk: kozaneMk, reg: sodeStyle, c2: lace, c2Bands: o.sodeLaceBands, mk2: MK.cloth, rv: [0, rowsN / 8], ru: [0, 0.22] }));
    }
    // 手取川の謙信の壺袖。冠板の上端を外へ直角に折り、頸へ当たらない折冠を補う。
    // 東京国立博物館「色々糸威腹巻」の壺袖を形の参考にする。
    // https://emuseum.nich.go.jp/detail?content_base_id=100508&langId=ja
    // 謙信の伝来品そのものの細部・当日の所用を断定しない復元案。
    // 薄い折り返しも同じ袖へ結合する。形は共有し、材質・描画回数・更新は増やさない。
    let kb;
    if (takigawaSode) {
      // 大滝寺の一益：鉄板製の冠板を表だけの円筒にせず、裏と四辺を閉じる。
      // 千葉県立中央博物館「甲冑の構成」の金具廻りを参考にした一般的な補完。
      // https://www.chiba-muse.or.jp/SONAN/kikaku/yoroi/sub0003.htm
      // 板厚・寸法・黒漆は所用品の特定ではない。高画質の近景・遠景で共有する。
      const outline = [];
      for (let i = 0; i <= 8; i++) {
        const a = start + span * i / 8;
        outline.push(new THREE.Vector2(Math.sin(a) * .123, Math.cos(a) * .123));
      }
      for (let i = 8; i >= 0; i--) {
        const a = start + span * i / 8;
        outline.push(new THREE.Vector2(Math.sin(a) * .117, Math.cos(a) * .117));
      }
      kb = new THREE.ExtrudeGeometry(new THREE.Shape(outline), { depth: .03, bevelEnabled: false, steps: 1 });
      kb.rotateX(Math.PI / 2); kb.translate(0, .015, 0);
      const pos = kb.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const taper = 1 + (.015 - pos.getY(i)) / .03 * (.002 / .123);
        pos.setXYZ(i, pos.getX(i) * taper, pos.getY(i), pos.getZ(i) * taper);
      }
      kb.computeVertexNormals();
    } else kb = tsubo ? new THREE.LatheGeometry([
      new THREE.Vector2(0.125, -0.015), new THREE.Vector2(0.123, 0.009),
      new THREE.Vector2(0.143, 0.009), new THREE.Vector2(0.143, 0.015),
      new THREE.Vector2(0.123, 0.015),
    ], hi ? 6 : 3, start, span)
      : new CylinderG41(0.123, 0.125, 0.03, hi ? 6 : 3, 1, true, start, span);
    parts.push(P(sleeveAt(kb, 1.40), plateArmor, { mk: MK.lac, reg: 'lacq' }));
    // 光秀の袖を吊る紅糸は、遠くでも消さず冠板の上端までつなぐ。
    // 通し位置は復元。冠板に合わせて横幅を縮めた座標を使い、近遠で同じ形にする。
    // 既存の袖へ生成時に結合し、布材質と揺れる骨を共用する。
    // 勝家・信盛の復元袖は、冠板の実際の面へ紐と金具を据える。
    // 横幅を半分にした板の三分割・六分割にも合わせ、近遠で結着を保つ。
    // 生成時だけ計算し、既存の袖の共有形と布・金属の材質へまとめる。
    const crownFace = (z, radius) => {
      const step = span / (hi ? 6 : 3), a = Math.acos(z / radius);
      const begin = Math.PI * 0.15 + Math.floor((a - Math.PI * 0.15) / step) * step;
      const x0 = Math.sin(begin) * radius * 0.5, z0 = Math.cos(begin) * radius;
      const x1 = Math.sin(begin + step) * radius * 0.5, z1 = Math.cos(begin + step) * radius;
      const nx = z0 - z1, nz = x1 - x0, len = Math.hypot(nx, nz);
      return { x: 0.2625 + x0 + (x1 - x0) * (z - z0) / (z1 - z0), nx: nx / len, nz: nz / len };
    };
    if (hi || o.sodeStyle === 'kiritsuke' || o.sodeCrownFit) for (const dz of [-0.06, 0.06]) {
      const kiritsuke = o.sodeStyle === 'kiritsuke';
      const x = o.sodeCrownFit ? crownFace(dz, 0.123).x : kiritsuke ? 0.2625 + Math.sqrt(0.123 ** 2 - dz ** 2) * 0.5 : 0.3;
      parts.push(P(limb([sd * 0.235, 1.43, dz * 0.85], [sd * x, kiritsuke || o.sodeCrownFit ? 1.415 : 1.405, dz], 0.004, 0.004, 3), laceColorAt(o.sodeLaceBands, 1.425), { reg: 'cord' }));
    }
    if (hi && T >= 1) for (const dz of [-0.06, 0.06]) {
      let x = sd * 0.325, z = dz, turn = sd * Math.PI / 2;
      if (o.sodeCrownFit) {
        const face = crownFace(dz, 0.124);
        x = sd * (face.x + face.nx * 0.002);
        z += face.nz * 0.002;
        turn = Math.atan2(sd * face.nx, face.nz);
      }
      if (o.sodeStyle === 'kiritsuke') {
        // 光秀の冠板は横幅を半分に縮めた六分割の湾曲板。
        // 縮める前の位置に金具を浮かせず、実際の板の面と向きへ据える。
        // 円弧の理想面でなく、冠板の頂点間の面を使う。生成時だけ計算し、既存の袖へ結合する。
        const step = span / 6, a = Math.acos(dz / 0.124);
        const begin = Math.PI * 0.15 + Math.floor((a - Math.PI * 0.15) / step) * step;
        const x0 = Math.sin(begin) * 0.124 * 0.5, z0 = Math.cos(begin) * 0.124;
        const x1 = Math.sin(begin + step) * 0.124 * 0.5, z1 = Math.cos(begin + step) * 0.124;
        const nx = z0 - z1, nz = x1 - x0, len = Math.hypot(nx, nz);
        x = sd * (0.2625 + x0 + (x1 - x0) * (dz - z0) / (z1 - z0) + nx / len * 0.002);
        z += nz / len * 0.002;
        turn = Math.atan2(sd * nx, nz);
      }
      parts.push(P(at(ball(0.012, 0.012, 0.005, 8, 5), x, 1.40, z, 0, turn), T >= 2 ? gold : brass, { mk: MK.gold }));
    }
  }
  // 足軽の御貸具足の小さな袖（手本 ref1）：肩から三段の小板を吊り、縦の縅でつなぐ。左の袖には白い布の袖印
  if (loan) for (const sd of [1, -1]) {
    if (shared[sd > 0 ? 'sodeP' : 'sodeN']) continue;
    parts = sd > 0 ? PT.sodeP : PT.sodeN;
    const x0 = sd * 0.268 * r0, rz = sd * 0.12;
    const n = hi ? 3 : 1;
    for (let j = 0; j < n; j++) {
      const h = hi ? 0.052 : 0.15, y = hi ? 1.392 - j * 0.046 : 1.33, dx = sd * (0.004 + j * 0.011);
      if (hi) {
        // 11/8 肩板の縁がぎざぎざ：平たい箱を三枚、外へずらして重ねていたので、縁が階段の歯に見え、照りも一枚の平らな板だった。
        //   現存の御貸具足の小さな袖（docs/kacchu_ref_1108.md）は腕に沿って丸く反り、下の段ほど外へ開く。腕の芯を中心にした反りの板（裾の折り返し付き）にする
        const R = 0.13 + j * 0.007, xc = x0 - sd * 0.13;
        parts.push(P(at(sleevePlate(R, R + 0.007, h, 0.9, sd * Math.PI / 2, 6), xc + dx, y, 0.006), armor, { mk: MK.lac, reg: 'lacq' }));
      } else parts.push(P(at(new BoxG41(0.009, h, 0.118 - j * 0.004), x0 + dx, y, 0.006, 0, 0, rz), armor, { mk: MK.lac, reg: 'lacq' }));
    }
    if (hi) {
      // 冠板（上の細い板）と、段をつなぐ縦の縅
      parts.push(P(at(new BoxG41(0.013, 0.016, 0.124), x0 - sd * 0.008, 1.424, 0.006, 0, 0, rz), armor, { mk: MK.lac, reg: 'lacq' }));
      for (const z of [-0.03, 0.03]) parts.push(P(at(new BoxG41(0.003, 0.15, 0.007), x0 + sd * 0.019, 1.35, 0.006 + z, 0, 0, rz), 0x3a2a1c, { reg: 'cord', dirt: 0.6 }));
      // 肩上へ吊る紐
      parts.push(P(limb([x0 - sd * 0.012, 1.432, 0.006], [sd * 0.17, 1.47, 0.006], 0.004, 0.004, 4), 0x3a2a1c, { reg: 'cord' }));
    }
    // 袖印（白い木綿。左の袖の外に縫い付ける）
    //   近くは袖の反りに沿う布（平たい箱は肩に貼った白い板に見えた。11/8）
    if (sd < 0) parts.push(hi ? P(at(arcCyl(0.158, 0.165, 0.15, 4, 0.5, sd * Math.PI / 2), x0 - sd * 0.13 + sd * 0.012, 1.33, 0.008), 0xd6d0c2, { mk: MK.cloth, reg: 'plain', dirt: 0.5 })
      : P(at(new BoxG41(0.004, 0.15, 0.078), x0 + sd * 0.012, 1.322, 0.008, 0, 0, rz), 0xe4dfd2, { mk: MK.cloth, reg: 'plain', dirt: 0.35 }));
  }
  // 足軽には板袖を足さず、鎧下の筒袖と籠手を見せる。
  // 味方の袖印。近い人と遠い人で同じ形を共有し、袖の骨と一緒に動かす。
  if (o.shoulderMark) for (const sd of [1, -1]) {
    if (shared[sd > 0 ? 'sodeP' : 'sodeN']) continue;
    parts = sd > 0 ? PT.sodeP : PT.sodeN;
    parts.push(P(at(new BoxG41(0.014, 0.16, 0.13), sd * 0.325, 1.34, 0.018, 0, 0, sd * 0.18), o.shoulderMark, { mk: MK.cloth, reg: 'plain' }));
  }
  parts = PT.torso;
  if (!shared.torso) {
  // 金の縁（家老から）
  if (o.trim) {
    const t1 = new CylinderG41(0.245 * r0, 0.245 * r0, 0.02, 16, 1, true); t1.scale(1, 1, 0.8);
    parts.push(P(at(t1, 0, 1.39, 0), o.trim, { mk: MK.gold }));
    const t2 = new CylinderG41(0.205 * r0, 0.205 * r0, 0.02, 16, 1, true); t2.scale(1, 1, 0.82);
    parts.push(P(at(t2, 0, 0.89, 0), o.trim, { mk: MK.gold }));
  }
  // 左手の采配（足軽大将）・軍配（侍大将から）
  if (o.left === 'saihai') {
    parts.push(P(at(new CylinderG41(0.012, 0.012, 0.36, 5), -0.3, 0.98, 0.26, 1.1), 0x2a1c10));
    for (let i = 0; i < 6; i++) parts.push(P(at(new BoxG41(0.02, 0.2, 0.01), -0.3 + (i - 2.5) * 0.012, 0.98, 0.5, 1.4 + (i - 2.5) * 0.08), 0xece4d0));
  } else if (o.left === 'gunbai') {
    parts.push(P(at(new CylinderG41(0.014, 0.014, 0.3, 5), -0.3, 0.98, 0.25, 1.1), 0x2a1c10));
    const fan = new CylinderG41(0.15, 0.15, 0.015, 14); fan.scale(0.85, 1, 1);
    parts.push(P(at(fan, -0.3, 1.02, 0.47, 1.1), 0x14110e, { mk: MK.lac }));
    parts.push(P(at(new CylinderG41(0.05, 0.05, 0.02, 12), -0.3, 1.025, 0.475, 1.1), 0xb8231a, { mk: MK.lac }));
    parts.push(P(at(new TorusG41(0.13, 0.008, 3, 16), -0.3, 1.02, 0.47, 1.1 - Math.PI / 2), 0xc9a24a));
  }
  }
  if (o.haori && !shared.haori) {
    // 袖なしの陣羽織。背だけの布にせず、左右の前身頃と肩で胴を包む。
    // 近い形は横 32・縦 6 に割り、ひだ（haoriFold）の山と谷を形に出す（12 割りでは板を折った箱に見えた。kaito 10/28「イラストすぎる」）
    // 近い形は背と肩だけを覆う（前身頃が腕の前へ板のように張り出していた。10/28）
    parts = PT.haori;
    const hb = hi ? new CylinderG41(0.262 * r0, 0.35 * r0, 0.64, 32, 6, true, Math.PI - Math.PI * 0.32, Math.PI * 0.64) : arcCyl(0.262 * r0, 0.35 * r0, 0.64, 6, Math.PI * 0.8, Math.PI);
    at(hb, 0, 1.12, -0.004);
    // 布のひだ：裾ほど深く波打つ（humans.js の背の家紋も同じ式で沿わせる）
    if (hi) { const p = hb.attributes.position; for (let i = 0; i < p.count; i++) { const th = Math.atan2(p.getX(i), p.getZ(i) + 0.004); p.setXYZ(i, ...haoriPoint(th, p.getY(i), T, true)); } hb.computeVertexNormals(); }
    parts.push(P(hb, o.haori, { reg: 'cloth', dirt: DIRT * 0.6 }));
    const linedTakigawa = S.quality === 'high' && o.haoriMon === 'takigawa_haori';
    if (hi || linedTakigawa) {
      // 布の厚み：裏地（少し内に、面を返して）と、脇の端の縁（表と裏をつなぐ細い帯）。横から見ても線にならない
      const T_ = 0.012, lin = new THREE.Color(o.haori).multiplyScalar(0.62).getHex();
      const inner = hb.clone(); const ip = inner.attributes.position;
      for (let i = 0; i < ip.count; i++) { const x = ip.getX(i), y = ip.getY(i), z = ip.getZ(i) + 0.004; const r = Math.hypot(x, z) || 1; ip.setXYZ(i, x * (1 - T_ / r), y, z * (1 - T_ / r) - 0.004); }
      const ix = inner.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; }
      inner.computeVertexNormals();
      parts.push(P(inner, lin, { reg: 'cloth', dirt: DIRT * 0.5 }));
      if (linedTakigawa) {
        // 大滝寺の一益：背面も袷仕立てとして、肩口・裾・脇を表地と裏地で閉じる。
        // 東京国立博物館所蔵の陣羽織の袷仕立てを参考にした一般的な補完。
        // https://kunishitei.bunka.go.jp/heritage/detail/201/10363
        // 色・厚み・裁ちは一益の所用品の再現ではない。遠景にも裏地を残す。
        // 実際の背布の頂点から小口を作り、既存の羽織へ結合・保存する。
        const op = hb.attributes.position, edgePositions = [];
        const columns = hb.parameters.radialSegments, rows = hb.parameters.heightSegments;
        const stride = columns + 1, bottom = rows * stride;
        const edge = (a, b) => {
          for (const [p, i] of [[op, a], [op, b], [ip, a], [op, b], [ip, b], [ip, a]]) {
            edgePositions.push(p.getX(i), p.getY(i), p.getZ(i));
          }
        };
        for (let i = 0; i < columns; i++) {
          edge(i, i + 1); edge(bottom + i + 1, bottom + i);
        }
        for (let i = 0; i < rows; i++) {
          edge((i + 1) * stride, i * stride);
          edge(i * stride + columns, (i + 1) * stride + columns);
        }
        const edging = new THREE.BufferGeometry();
        edging.setAttribute('position', new THREE.Float32BufferAttribute(edgePositions, 3));
        edging.computeVertexNormals();
        parts.push(P(edging, o.haori, { reg: 'cloth', dirt: DIRT * 0.6 }));
      } else {
      // 脇の端の縁：近い形の端（背の真ん中から ±0.32π）に、表の形（haoriPoint）からそのまま作る
      for (const sd of [-1, 1]) {
        const th = Math.PI + sd * Math.PI * 0.32;
        const eg = surf(1, 8, (u, v) => { const q = haoriPoint(th, 0.8 + v * 0.64, T, true); const rr = Math.hypot(q[0], q[2] + 0.004) || 1, k = 1 - T_ * u / rr; return [q[0] * k, q[1], (q[2] + 0.004) * k - 0.004]; });
        if (sd > 0) { const ex = eg.index.array; for (let i = 0; i < ex.length; i += 3) { const t = ex[i]; ex[i] = ex[i + 2]; ex[i + 2] = t; } eg.computeVertexNormals(); }
        parts.push(P(eg, new THREE.Color(o.haori).multiplyScalar(0.8).getHex(), { reg: 'cloth' }));
      }
      }
    }
    {
      // 肩の覆い：背の真ん中から肩の外へ向けて下がる（肩の上に水平の棚が張り出さないよう）
      const yk = at(arcCyl(0.12, 0.27 * r0, 0.08, hi ? 14 : 6, Math.PI * 1.1, Math.PI), 0, 1.47, 0);
      const q = yk.attributes.position;
      for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), r = Math.hypot(x, z); const dc = Math.min(1, Math.abs(Math.PI - Math.abs(Math.atan2(x, z))) / (Math.PI * 0.55)); const o2 = Math.min(1, Math.max(0, (r - 0.12) / 0.15)); q.setY(i, q.getY(i) - 0.1 * dc * dc * o2 - 0.03 * o2); }
      yk.computeVertexNormals();
      parts.push(P(yk, o.haori, { reg: 'cloth' }));
    }
    parts.push(P(at(arcCyl(0.098, 0.108, 0.07, hi ? 10 : 5, Math.PI * 1.2, Math.PI), 0, 1.53, 0), o.haoriCollar || 0xd8d0bc, { reg: 'cloth' }));
    const hm = monReg(o.haoriMon || o.mon);
    // 大滝寺の一益は、画質「高」の遠景でも羽織の立四窠紋を残す。
    // 紋は既存の絵と羽織の形へ結合し、材質や描く回数を増やさない。
    if (hm && (hi || (S.quality === 'high' && o.haoriMon === 'takigawa_haori'))) {
      const y0 = 1.04, y1 = 1.38, rAt = (y) => 0.35 * r0 + (0.262 * r0 - 0.35 * r0) * ((y - (1.12 - 0.32)) / 0.64);
      const dec = new CylinderG41(rAt(y1) + 0.004, rAt(y0) + 0.004, y1 - y0, linedTakigawa ? 18 : 6, linedTakigawa ? 4 : 1, true, Math.PI - 0.60, 1.20);
      at(dec, 0, (y0 + y1) / 2, -0.004);
      if (linedTakigawa) {
        // 一益の立四窠紋を、実際の背布の三角形へ沿わせる。
        // 円筒のまま重ねると、ひだや肩の下がりから紋が浮く。
        // 組み立て時にだけ補間し、近景・遠景とも羽織の共用形に結合する。
        const cloth = hb.attributes.position, pos = dec.attributes.position, uv = dec.attributes.uv;
        const columns = hb.parameters.radialSegments, rows = hb.parameters.heightSegments;
        const stride = columns + 1;
        for (let i = 0; i < pos.count; i++) {
          const th = Math.PI - .6 + uv.getX(i) * 1.2;
          const y = y0 + uv.getY(i) * (y1 - y0);
          const cx = (th - hb.parameters.thetaStart) / hb.parameters.thetaLength * columns;
          const cy = (1.44 - y) / .64 * rows;
          const col = Math.min(columns - 1, Math.max(0, Math.floor(cx)));
          const row = Math.min(rows - 1, Math.max(0, Math.floor(cy)));
          const u = cx - col, v = cy - row, a = row * stride + col;
          // 円筒の格子は左上・左下・右上と、左下・右下・右上に分かれる。
          const ids = u + v <= 1 ? [a, a + stride, a + 1] : [a + stride, a + stride + 1, a + 1];
          const weights = u + v <= 1 ? [1 - u - v, v, u] : [1 - u, u + v - 1, 1 - v];
          let x = 0, yy = 0, z = 0;
          for (let j = 0; j < 3; j++) {
            x += cloth.getX(ids[j]) * weights[j];
            yy += cloth.getY(ids[j]) * weights[j];
            z += cloth.getZ(ids[j]) * weights[j];
          }
          pos.setXYZ(i, x + Math.sin(th) * .004, yy, z + Math.cos(th) * .004);
        }
        dec.computeVertexNormals();
      }
      parts.push(P(dec, o.haori, { reg: hm, c2: o.haoriMonCol || 0xe6dfcf, mk2: o.haoriMonCol && GOLDS.has(o.haoriMonCol) ? MK.gold : MK.cloth, dirt: 0.2 }));
    }
    // 裾は腰まで。既存の裏地・縁・紋も同じ比率で縮め、背へ長く尾を引かせない。
    for (const g of parts) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i), low = Math.max(0, Math.min(1, (1.44 - y) / 0.64));
        p.setXYZ(i, p.getX(i) * (1 - low * 0.12), y + low * 0.14, p.getZ(i));
      }
      g.computeVertexNormals();
    }
    for (const sd of [-1, 1]) {
      // 前は開き、脇の上半分は腕を通す空間にする。袖や外へ張り出す布は付けない。
      const front = surf(hi ? 4 : 2, hi ? 4 : 2, (u, v) => {
        const y = 0.94 + v * 0.5 - 0.055 * u * u * v;
        const x = sd * (0.055 + u * (0.205 - v * 0.025));
        const fold = (1 - v) * (0.009 * Math.sin(u * Math.PI * 4) + 0.006 * Math.sin(u * Math.PI * 7));
        return [x * r0, y, 0.23 - u * u * 0.055 + fold];
      });
      if (sd < 0) { const ix = front.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; } }
      front.computeVertexNormals();
      const lining = front.clone(), ix = lining.index.array;
      for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; }
      lining.translate(0, 0, -0.008); lining.computeVertexNormals();
      parts.push(P(front, o.haori, { reg: 'cloth' }));
      parts.push(P(lining, new THREE.Color(o.haori).multiplyScalar(0.62).getHex(), { reg: 'cloth' }));
      // 元の肩板一枚を薄い布の帯へ変える。首側を高くし、前後の身頃へ垂らす。
      const shoulderCloth = surf(hi ? 4 : 2, hi ? 4 : 2, (u, v) => {
        const z = -0.17 + v * 0.4, outer = u * u;
        const arch = Math.sin(v * Math.PI);
        return [sd * (0.14 + u * 0.09) * r0,
          1.44 + 0.055 * arch - 0.055 * outer - 0.012 * Math.sin(u * Math.PI * 3) * arch,
          z];
      });
      if (sd > 0) { const ix = shoulderCloth.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; } }
      shoulderCloth.computeVertexNormals();
      parts.push(P(shoulderCloth, o.haori, { reg: 'cloth' }));
    }
    parts = PT.torso;
  }
  // 刀：鞘・鍔・柄を左の腰に差す（腰の骨に付ける組。胴丸の上にも差す）
  parts = PT.koshi;
  if (!shared.koshi) {
  if (S.quality === 'high' && o.uwaobi) {
    // 大滝寺の一益：下緒の戻り先となる上帯を胴の裾へ巻く。色・幅・結びは復元案。
    // 名古屋刀剣博物館「甲冑の着方」：https://www.meihaku.jp/armor-basic/armor-wear/
    // 腰の形へ結合し、納刀・抜刀と近景・遠景で共用する。材質や毎コマの処理は増やさない。
    const belt = new CylinderG41(.225 * r0, .218 * r0, .055, hi ? 24 : 12, 1, true);
    belt.scale(1, 1, .8);
    parts.push(P(at(belt, 0, .945, 0), o.uwaobi, { reg: 'cloth' }));
    const front = .225 * r0 * .8;
    parts.push(P(at(ball(.025, .018, .014, 8, 4), .035, .945, front), o.uwaobi, { reg: 'cloth' }));
    for (const sd of [-1, 1]) {
      parts.push(P(at(new BoxG41(.022, .075, .008), .035 + sd * .018, .901, front + .008, -.1, 0, sd * .2), o.uwaobi, { reg: 'cloth' }));
    }
  }
  if (o.saya) {
    const named = typeof o.face === 'string' && o.face.startsWith('g:');
    // 手取川の謙信は手に抜いた合口の刀を持つ。腰の本差へ別の柄・鍔を重ねない。
    // 姫鶴一文字附属拵の黒漆鞘・尖った栗形・棟寄りの返角を参考にした復元。
    // https://www.denkoku-no-mori.yonezawa.yamagata.jp/togodb/capt.php?ID=17039
    // 留め具の寸法・位置と当日の所用は断定せず、形は既存の腰部へ結合して共有する。
    const drawnAikuchi = o.swordMount === 'kenshin_aikuchi' && o.weapon === 'sword';
    const h0 = [(named ? -0.27 : -0.23) * r0, 0.93, 0.07];
    const d = new THREE.Vector3(named ? 0 : 0.1, named ? 0.48 : 0.2, 1).normalize();
    const end = named ? -0.8 : -0.72;
    // 大滝寺専用。刀身の反りに合わせて鞘も曲げる。寸法は所用品の実測ではなく復元。
    // 刀剣博物館「歴史」：https://www.touken.or.jp/museum/sword/history.html
    const sori = S.quality === 'high' ? (o.sayaSori || 0) : 0;
    // 大滝寺の一益：平たい刀身を納める鞘を、丸棒から扁平な断面へ補う。
    // 刀装部位の参考：https://www.touken.or.jp/museum/sword/tousougu.html
    // 厚みの比率は復元案。名のある武将の鞘は軸が左右へ傾かないので、幅だけを縮める。
    const oval = S.quality === 'high' && named ? (o.sayaOval || 1) : 1;
    // 大滝寺の一益：柄も刀身に沿う扁平な断面で補う。厚みと金具は復元案。
    // 縁・頭の部位は刀剣博物館の解説を参考にする。
    // https://www.touken.or.jp/museum/sword/tousougu.html
    const tsukaOval = S.quality === 'high' && named ? (o.tsukaOval || 1) : 1;
    const grip = (a, b, ra, rb, x, seg) => {
      const g = limb(a, b, ra, rb, seg);
      if (tsukaOval !== 1) g.translate(-x, 0, 0).scale(tsukaOval, 1, 1).translate(x, 0, 0);
      return g;
    };
    const pt = (k) => {
      const bend = k < 0 ? sori * (k / end) ** 2 : 0;
      return [h0[0] + d.x * k, h0[1] + d.y * k - d.z * bend, h0[2] + d.z * k + d.y * bend];
    };
    // 大滝寺の一益：単色の柄に菱巻の窓を補う。刀剣博物館「刀装・刀装具」を参考にした復元。
    // https://www.touken.or.jp/museum/sword/tousougu.html
    // 扁平な柄を指定した時の近景だけ。腰の形へ結合・保存し、描く回数と毎コマの処理を増やさない。
    const gripWindows = (point, axis, start, step, count, radius) => {
      if (!hi || tsukaOval === 1) return;
      for (const side of [-1, 1]) for (let i = 0; i < count; i++) {
        const c = point(start + i * step), x = c[0] + side * (radius * .866 * tsukaOval + .0004);
        const a = .010, b = .004;
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute([
          x, c[1] + axis.y * a, c[2] + axis.z * a,
          x, c[1] - axis.z * b, c[2] + axis.y * b,
          x, c[1] - axis.y * a, c[2] - axis.z * a,
          x, c[1] + axis.z * b, c[2] - axis.y * b,
        ], 3));
        g.setIndex(side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]);
        g.computeVertexNormals();
        parts.push(P(g, 0x9b9685, {}));
      }
    };
    // 大滝寺の一益：腰の大小にも目貫を補う。刀装部位は刀剣博物館の解説を参照。
    // https://www.touken.or.jp/museum/sword/tousougu.html
    // 意匠・材質・位置は復元案。低い金具を表裏でずらし、家紋や名物の意匠は創作しない。
    // 菱巻と同じ近景の腰へ結合して保存するため、材質・描く回数・毎コマの処理は増やさない。
    const gripMenuki = (point, axis, radius, front, back) => {
      if (!hi || tsukaOval === 1) return;
      for (const side of [-1, 1]) {
        const c = point(side > 0 ? front : back);
        const fitting = ball(.0025, .004, .011, 6, 4);
        fitting.rotateX(-Math.atan2(axis.y, axis.z));
        fitting.translate(c[0] + side * (radius * .866 * tsukaOval + .001), c[1], c[2]);
        parts.push(P(fitting, 0xa8893f, { mk: MK.gold }));
      }
    };
    // 大滝寺の一益：茎を柄へ留める目釘。目貫とは別に、菱巻の窓から表裏へ通す。
    // 名古屋刀剣博物館：https://www.meihaku.jp/touken-qa/touken-qa-detail_4-1/
    // 位置・太さ・色は復元案。高画質の近景の腰へ結合・保存し、毎コマの処理は足さない。
    const gripMekugi = (point, at, radius, pegRadius) => {
      if (!hi || tsukaOval === 1) return;
      const c = point(at), half = radius * .866 * tsukaOval + .0007;
      parts.push(P(limb([c[0] - half, c[1], c[2]], [c[0] + half, c[1], c[2]],
        pegRadius, pegRadius * .85, 6), 0x8c7048, { reg: 'cord' }));
    };
    // 大滝寺の一益：鍔の両面を受ける切羽を大小に補う。寸法・銅色は一般的な構造の復元。
    // 刀剣博物館「刀装・刀装具」：https://www.touken.or.jp/museum/sword/tousougu.html
    // 画質「高」の近景だけ。既存の腰へ結合して保存し、材質・描く回数・毎コマの処理は増やさない。
    const gripSeppa = (point, x, thickness, radius) => {
      if (!hi || tsukaOval === 1) return;
      for (const start of [-.003, thickness]) {
        parts.push(P(grip(point(start), point(start + .003), radius, radius, x, 8), 0x99714c, { mk: MK.iron }));
      }
    };
    // 大滝寺の一益：手の刀と腰の柄を重複させない。鞘と脇差は既存の形を残す。
    const emptySaya = S.quality === 'high' && o.emptySaya && o.weapon === 'sword';
    const mouthAt = emptySaya ? -.028 : 0;
    let saya;
    if (sori) {
      // 一続きの筒を曲げ、継ぎ目の蓋を作らない。保存済みの腰へ結合し、描く回数は増やさない。
      saya = new CylinderG41(.018, .016, 1, hi ? 6 : 4, 8);
      if (emptySaya) {
        // 抜刀時は鞘本体の口側の蓋だけを除く。鞘尻は閉じたまま残す。
        // 刀剣博物館の木製の鞘の説明を参考にした補完。深さは所用品の実測ではない。
        // https://www.touken.or.jp/museum/sword/tousougu.html
        const indices = saya.index.array, side = saya.groups[0], bottom = saya.groups[2];
        saya.setIndex([...indices.slice(side.start, side.start + side.count),
          ...indices.slice(bottom.start, bottom.start + bottom.count)]);
        saya.clearGroups();
      }
      const pos = saya.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const k = end + (pos.getY(i) + .5) * (mouthAt - end), c = pt(k);
        const slope = 2 * sori * k / (end * end);
        const ty = d.y - d.z * slope, tz = d.z + d.y * slope, len = Math.hypot(ty, tz);
        const radial = pos.getZ(i);
        pos.setXYZ(i, c[0] + pos.getX(i), c[1] - tz / len * radial, c[2] + ty / len * radial);
      }
      saya.computeVertexNormals();
    } else saya = limb(pt(end), pt(mouthAt), .016, .018, hi ? 6 : 4);
    if (oval !== 1) saya.translate(-h0[0], 0, 0).scale(oval, 1, 1).translate(h0[0], 0, 0);
    parts.push(P(saya, 0x14110e, { mk: MK.lac, reg: 'lacq' }));
    if (emptySaya) {
      // 抜刀した鞘口を平らな蓋にしない。筒と口の縁を付け、奥に暗い底を残す。
      // 既存の腰の形へ結合して保存するため、人や描く回数は増えない。
      const seg = hi ? 10 : 6;
      const mouth = new CylinderG41(.018, .018, .028, seg, 1, true);
      mouth.scale(oval, 1, 1);
      mouth.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d));
      mouth.translate(...pt(-.014));
      parts.push(P(mouth, 0x14110e, { mk: MK.lac, reg: 'lacq' }));
      // 大滝寺の一益：外面だけの筒では内側が透けるため、鯉口から奥へ木の内壁を補う。
      // 刀剣博物館「刀装・刀装具」の木製の鞘を参考にした復元で、所用品の実測ではない。
      // https://www.touken.or.jp/museum/sword/tousougu.html
      // 面を内向きにして既存の腰へ結合・保存する。材質や描く回数、毎コマの処理は増やさない。
      const lining = new CylinderG41(.012, .012, .10, seg, 2, true);
      const inner = lining.attributes.position;
      for (let i = 0; i < inner.count; i++) {
        const k = inner.getY(i) - .05, c = pt(k), radial = inner.getZ(i);
        const slope = 2 * sori * k / (end * end);
        const ty = d.y - d.z * slope, tz = d.z + d.y * slope, len = Math.hypot(ty, tz);
        inner.setXYZ(i, c[0] + inner.getX(i) * oval, c[1] - tz / len * radial,
          c[2] + ty / len * radial);
      }
      const indices = lining.index;
      for (let i = 0; i < indices.count; i += 3) {
        const a = indices.getX(i);
        indices.setX(i, indices.getX(i + 2)); indices.setX(i + 2, a);
      }
      lining.computeVertexNormals();
      parts.push(P(lining, 0x493b29, {}));
      // 奥は暗い面で閉じ、見通し用の穴にはしない。共用の腰へ一度だけ結合する。
      const depth = new THREE.CircleGeometry(.012, seg);
      depth.scale(oval, 1, 1);
      depth.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d));
      depth.translate(...pt(-.10));
      parts.push(P(depth, 0x17130f, {}));
      const rim = new THREE.RingGeometry(.012, .018, seg);
      rim.scale(oval, 1, 1);
      rim.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d));
      rim.translate(...pt(0));
      parts.push(P(rim, 0x29221a, { mk: MK.lac }));
    }
    const hasSayaCord = S.quality === 'high' && (o.sayaCord || emptySaya);
    // 大滝寺の一益：納刀時の大小にも鯉口の縁を残す。抜刀時の長い鞘には既に開いた口がある。
    // 刀剣博物館「刀装・刀装具」：https://www.touken.or.jp/museum/sword/tousougu.html
    // 色・厚みは復元案。既存の腰へ結合して保存し、材質と毎コマの処理は増やさない。
    const sayaKoiguchi = (point, x, radius) => {
      if (!hi || !hasSayaCord || tsukaOval === 1) return;
      const rim = limb(point(-.022), point(-.003), radius, radius, 10);
      rim.translate(-x, 0, 0).scale(oval, 1, 1).translate(x, 0, 0);
      parts.push(P(rim, 0x29221a, { mk: MK.lac, reg: 'lacq' }));
    };
    const sayaCord = (point, direction, curve, radius, offset, belt, drop) => {
      // 下緒は栗形の位置から帯へ返す復元。結び方や色を本人の所用品とは断定しない。
      // 納刀中も鞘を帯へ留める緒は残す。抜刀の有無と付属品の有無を分ける。
      // 刀剣博物館「刀装・刀装具」：https://www.touken.or.jp/museum/sword/tousougu.html
      const tie = point(offset);
      // 栗形は鞘の表へ付け、穴へ下緒を通す。鞘の中心から緒を生やさない。
      // 穴を鞘の長手へ向けた簡素な復元。形は腰へ結合して保存する。
      tie[0] -= radius * oval + .006;
      const slope = 2 * curve * offset / (end * end);
      const axis = new THREE.Vector3(0, direction.y - direction.z * slope, direction.z + direction.y * slope).normalize();
      const eye = new TorusG41(.010, .004, 4, hi ? 10 : 6);
      eye.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), axis));
      eye.translate(...tie);
      parts.push(P(eye, 0x14110e, { mk: MK.lac }));
      const before = [tie[0], tie[1] - axis.y * .018, tie[2] - axis.z * .018];
      const after = [tie[0], tie[1] + axis.y * .018, tie[2] + axis.z * .018];
      const loop = [tie[0] - .028, tie[1] - drop, tie[2] - .015];
      for (const [a, b] of [[before, after], [after, loop], [loop, belt], [belt, before]]) {
        parts.push(P(limb(a, b, .003, .003, 4), 0x43382c, { reg: 'cord' }));
      }
    };
    if (hasSayaCord) sayaCord(pt, d, sori, .018, -.12, [h0[0] + .055, .96, h0[2] - .035], .12);
    if (drawnAikuchi) {
      const kp = pt(-0.1), rp = pt(-0.18);
      parts.push(P(at(new ConeG41(0.014, 0.025, 4), kp[0] - 0.023, kp[1], kp[2], 0, 0, Math.PI / 2), 0x14110e, { mk: MK.lac, reg: 'lacq' }));
      parts.push(P(at(new BoxG41(0.009, 0.012, 0.025), rp[0], rp[1] + 0.018, rp[2], -0.45), 0x14110e, { mk: MK.lac, reg: 'lacq' }));
    }
    if (!emptySaya && !drawnAikuchi) {
      sayaKoiguchi(pt, h0[0], .020);
      parts.push(P(grip(pt(0.02), pt(0.25), 0.017, 0.016, h0[0], hi ? 6 : 4), 0x2a2420, { reg: 'cord' }));
      gripWindows(pt, d, .052, .029, 6, .017);
      gripMekugi(pt, .052, .017, .0026);
      gripMenuki(pt, d, .017, .09, .17);
      // 大滝寺の一益：納刀しても、手の刀と同じ薄い縦長の鉄鍔にする。
      // 輪郭・寸法は既存の抜刀用の復元に合わせる。本人の所用品の実測ではない。
      // 切羽と縁も鍔の厚みに合わせて接続し、腰の保存済み形へ一度だけ結合する。
      const tsubaThickness = tsukaOval !== 1 ? .006 : .012;
      gripSeppa(pt, h0[0], tsubaThickness, .024);
      if (tsukaOval !== 1) parts.push(P(grip(pt(tsubaThickness + .003), pt(.035), .018, .018, h0[0], hi ? 8 : 4), 0x2a2622, { mk: MK.iron }));
      if (hi) {
        const radius = tsukaOval !== 1 ? .037 : .038;
        const ts = limb(pt(0), pt(tsubaThickness), radius, radius, tsukaOval !== 1 ? 18 : 12);
        if (tsukaOval !== 1) ts.translate(-h0[0], 0, 0).scale(.88, 1, 1).translate(h0[0], 0, 0);
        parts.push(P(ts, 0x2a2622, { mk: MK.iron, reg: tsukaOval !== 1 ? 'iron' : undefined }));
      }
    }
    if (T >= 2) {
      // 侍大将から：太刀の柄頭と鐺に金具、鞘に下緒
      // 大滝寺の一益：大小の鐺も鍔・縁・頭と同じ鉄色で補う。
      // 刀剣博物館の実用刀の材料を参考にした復元案で、本人の所用品の特定ではない。
      // https://www.touken.or.jp/museum/sword/tousougu.html
      // 画質「高」の専用装備だけ。既存の形を腰へ結合・保存し、材質や毎コマの処理は増やさない。
      const ironKojiri = S.quality === 'high' && o.crest === 'takigawa_buffalo';
      if (!emptySaya && !drawnAikuchi) {
        // 大滝寺の一益：納刀時も抜刀用の刀・脇差と同じ鉄色の柄頭にする。
        // 刀剣博物館「刀装・刀装具」の実用刀の材料を参考にした復元で、所用品の特定ではない。
        // https://www.touken.or.jp/museum/sword/tousougu.html
        // 保存する腰の形へ結合し、近景・遠景と指揮中で共有する。
        const ironKashira = S.quality === 'high' && o.crest === 'takigawa_buffalo';
        parts.push(P(grip(pt(0.245), pt(0.265), 0.018, 0.017, h0[0], hi ? 8 : 4),
          ironKashira ? 0x2a2622 : gold, { mk: ironKashira ? MK.iron : MK.gold }));
      }
      if (!drawnAikuchi) {
        const kojiri = limb(pt(end), pt(end + 0.04), 0.0175, 0.017, hi ? 8 : 4);
        if (oval !== 1) kojiri.translate(-h0[0], 0, 0).scale(oval, 1, 1).translate(h0[0], 0, 0);
        parts.push(P(kojiri, ironKojiri ? 0x2a2622 : gold,
          ironKojiri ? { mk: MK.iron, reg: 'iron' } : { mk: MK.gold }));
      }
      // 脇差：太刀の内に、短く、柄を前へ
      const w0 = [(named ? -0.235 : -0.17) * r0, 0.95, 0.12];
      const dw = new THREE.Vector3(named ? 0 : 0.2, named ? 0.4 : 0.12, 1).normalize();
      // 大滝寺の一益：脇差も反りのある鞘で補う。反りの量・金具は所用品の実測ではない。
      // 刀剣博物館の大小・刀装の解説を参考にした復元。長い鞘と同じ曲率で、短い分だけ浅くする。
      // https://www.touken.or.jp/museum/sword/making.html
      // https://www.touken.or.jp/museum/sword/tousougu.html
      const shortSori = named ? sori : 0;
      const wp = (k) => {
        const bend = k < 0 ? shortSori * (k / end) ** 2 : 0;
        return [w0[0] + dw.x * k, w0[1] + dw.y * k - dw.z * bend, w0[2] + dw.z * k + dw.y * bend];
      };
      let shortSaya;
      if (shortSori) {
        // 初めに一度だけ曲げて腰へ結合する。近景・遠景と納刀中で保存済みの形を使う。
        shortSaya = new CylinderG41(.015, .013, 1, hi ? 6 : 4, 6);
        const pos = shortSaya.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const k = (pos.getY(i) - .5) * .45, c = wp(k);
          const slope = 2 * shortSori * k / (end * end);
          const ty = dw.y - dw.z * slope, tz = dw.z + dw.y * slope, len = Math.hypot(ty, tz);
          const radial = pos.getZ(i);
          pos.setXYZ(i, c[0] + pos.getX(i), c[1] - tz / len * radial, c[2] + ty / len * radial);
        }
        shortSaya.computeVertexNormals();
      } else shortSaya = limb(wp(-0.45), wp(0), 0.013, 0.015, hi ? 6 : 4);
      if (oval !== 1) shortSaya.translate(-w0[0], 0, 0).scale(oval, 1, 1).translate(w0[0], 0, 0);
      parts.push(P(shortSaya, 0x14110e, { mk: MK.lac, reg: 'lacq' }));
      sayaKoiguchi(wp, w0[0], .017);
      if (hasSayaCord && tsukaOval !== 1) {
        // 大滝寺の一益：脇差にも栗形と下緒を補う。長い刀の抜刀中も腰に残す。
        // 刀剣博物館の打刀拵の部位を参考にした復元で、所用品の位置・結び方ではない。
        // 大小で同じ組み立てを使い、腰の保存済み形へ結合する。毎コマの処理は足さない。
        sayaCord(wp, dw, shortSori, .015, -.10, [w0[0] + .055, .97, w0[2] - .025], .08);
      }
      if (shortSori) {
        const shortKojiri = limb(wp(-.45), wp(-.425), .014, .0135, hi ? 8 : 4);
        if (oval !== 1) shortKojiri.translate(-w0[0], 0, 0).scale(oval, 1, 1).translate(w0[0], 0, 0);
        parts.push(P(shortKojiri, ironKojiri ? 0x2a2622 : gold,
          ironKojiri ? { mk: MK.iron, reg: 'iron' } : { mk: MK.gold }));
      }
      parts.push(P(grip(wp(0.015), wp(0.16), 0.014, 0.013, w0[0], hi ? 6 : 4), 0x2a2420, { reg: 'cord' }));
      gripWindows(wp, dw, .043, .027, 4, .014);
      gripMekugi(wp, .043, .014, .0023);
      gripMenuki(wp, dw, .014, .06, .115);
      // 大滝寺の一益：脇差の金色の丸鍔を、打刀と揃う薄い鉄の鍔へ補う。
      // 刀剣博物館「刀装・刀装具」の実用刀の鉄・銅を参考にした復元。本人の所用品とは断定しない。
      // https://www.touken.or.jp/museum/sword/tousougu.html
      // 画質「高」だけ。既存の腰へ結合し、納刀中も抜刀中も保存済みの形を使う。
      const shortIronTsuba = S.quality === 'high' && o.crest === 'takigawa_buffalo';
      const shortTsubaThickness = shortIronTsuba ? .006 : .01;
      gripSeppa(wp, w0[0], shortTsubaThickness, .020);
      if (tsukaOval !== 1) {
        // 腰の形へ一度だけ結合し、納刀・抜刀と近景・遠景で使い回す。
        parts.push(P(grip(wp(shortIronTsuba ? shortTsubaThickness + .003 : .01), wp(.03), .015, .015, w0[0], hi ? 8 : 4), 0x2a2622, { mk: MK.iron }));
        parts.push(P(grip(wp(.15), wp(.17), .014, .0135, w0[0], hi ? 8 : 4), 0x2a2622, { mk: MK.iron }));
      }
      if (hi) {
        const tsuba = limb(wp(0), wp(shortTsubaThickness), .028, .028, shortIronTsuba ? 18 : 10);
        if (shortIronTsuba) tsuba.translate(-w0[0], 0, 0).scale(.88, 1, 1).translate(w0[0], 0, 0);
        parts.push(P(tsuba, shortIronTsuba ? 0x2a2622 : gold,
          shortIronTsuba ? { mk: MK.iron, reg: 'iron' } : { mk: MK.gold }));
      }
    }
  } else if (T === 0 && hi) {
    // 胴締め：胴の裾の上に白い布の帯を巻き、左の前で結んで端を垂らす（大小はこの帯に差す。雑兵物語の足軽）
    {
      // 簡素な貸し具足も、胴の腰のくびれに沿う白い布の帯（kaito 11/3 の手本 ref8「同じ草摺と白い腰帯」。10/30 の茶の帯を改める）。真っ白にせず使い込んだ晒
      const [bw, bd] = loan ? ashiWaist(0.905) : [0.19 * r0, 0.83 * 0.19 * r0];
      const bc = loan ? 0xc4baa2 : 0xd2c9b2, bc2 = loan ? 0x3e3022 : 0xb8ae96;
      const bt = new CylinderG41(bw + (loan ? 0.005 : 0), bw + (loan ? 0.006 : 0.002 * r0), loan ? 0.04 : 0.05, loan ? 20 : 24, 1, true); bt.scale(1, 1, (loan ? bd + 0.005 : bd) / (bw + (loan ? 0.005 : 0)));
      parts.push(P(at(bt, 0, 0.905, 0), bc, { reg: 'cloth', dirt: 0.8 }));
      if (!loan) { const bt2 = new CylinderG41(0.193 * r0, 0.193 * r0, 0.012, 24, 1, true); bt2.scale(1, 1, 0.83);
      parts.push(P(at(bt2, 0, 0.912, 0), bc2, { reg: 'cloth', dirt: 0.8 })); }
      const fz = loan ? bd + 0.012 : 0.163 * r0;
      parts.push(P(at(ball(0.026, 0.022, 0.016, 8, 5), -0.06, 0.905, fz), bc, { reg: 'cloth', dirt: 0.8 }));
      for (const [dx, a] of [[-0.075, 0.25], [-0.05, -0.12]]) parts.push(P(at(new BoxG41(0.03, loan ? 0.09 : 0.12, 0.006), dx, loan ? 0.855 : 0.84, loan ? fz + 0.004 : 0.168 * r0, -0.08, 0, a), bc, { reg: 'cloth', dirt: 0.9 }));
    }
    // 簡素な貸し具足の足軽は刀を差さない（陣笠・胴・草摺・脚絆と、槍か鉄砲か弓だけ。kaito 10/30）
    if (!loan) {
    // 打刀：脇差の外に、柄を前へ（鍔は帯の前）。鞘は後ろへ下がる
    {
      const h0 = [-0.2 * r0, 0.92, 0.1];
      const d = new THREE.Vector3(0.1, 0.42, 1).normalize();
      const pt = (k) => [h0[0] + d.x * k, h0[1] + d.y * k, h0[2] + d.z * k];
      parts.push(P(limb(pt(-0.7), pt(0), 0.0155, 0.0175, 5), 0x16130f, { mk: MK.lac, reg: 'lacq' }));
      parts.push(P(limb(pt(0.012), pt(0.22), 0.016, 0.0145, 5), 0x2e261e, { reg: 'cord' }));
      parts.push(P(limb(pt(-0.002), pt(0.01), 0.034, 0.034, 10), 0x2a2622, { mk: MK.iron }));
      parts.push(P(limb(pt(0.215), pt(0.232), 0.0155, 0.014, 6), 0x3a3430, { mk: MK.iron }));
      parts.push(P(limb(pt(-0.705), pt(-0.68), 0.0158, 0.016, 6), 0x3a3430, { mk: MK.iron }));
    }
    // 足軽の脇差
    const h0 = [-0.22 * r0, 0.93, 0.08];
    const d = new THREE.Vector3(0.1, 0.15, 1).normalize();
    const pt = (k) => [h0[0] + d.x * k, h0[1] + d.y * k, h0[2] + d.z * k];
    parts.push(P(limb(pt(-0.42), pt(0), 0.014, 0.016, 5), 0x1a1612, { mk: MK.lac, reg: 'lacq' }));
    parts.push(P(limb(pt(0.01), pt(0.16), 0.015, 0.014, 5), 0x3a3026, { reg: 'cord' }));
    // 鍔（鉄の丸鍔）・鞘の鯉口と鐺の角・柄頭：一本の黒い棒に見せない
    parts.push(P(limb(pt(-0.002), pt(0.008), 0.03, 0.03, 10), 0x2a2622, { mk: MK.iron }));
    parts.push(P(limb(pt(-0.03), pt(-0.012), 0.0175, 0.0165, 6), 0x2a211a, { mk: MK.wood }));
    parts.push(P(limb(pt(-0.425), pt(-0.4), 0.0145, 0.015, 6), 0x3a3430, { mk: MK.iron }));
    parts.push(P(limb(pt(0.155), pt(0.172), 0.0155, 0.014, 6), 0x3a3430, { mk: MK.iron }));
    }
  }
  // 弓足軽の箙（右の腰）：下の箱（方立）に鏃を差し、二本の手と横木で矢を支える。羽は腰の後ろから肩の後ろへ斜めに立つ。近くの形だけ
  if (T === 0 && hi && o.weapon === 'bow') {
    const M = new THREE.Matrix4().makeTranslation(0.3 * r0, 0.72, -0.06).multiply(new THREE.Matrix4().makeRotationX(-0.38)).multiply(new THREE.Matrix4().makeRotationZ(-0.1));
    const E = [];
    E.push(P(at(new BoxG41(0.1, 0.09, 0.075), 0, 0.045, 0), 0x1a1612, { mk: MK.lac, reg: 'lacq', c2: 0x4a2a1a, mk2: MK.lac }));
    for (const sx of [-1, 1]) E.push(P(at(new BoxG41(0.012, 0.36, 0.012), sx * 0.046, 0.27, -0.026), 0x2a1c10, { mk: MK.lac, reg: 'lacq' }));
    E.push(P(at(new BoxG41(0.112, 0.024, 0.016), 0, 0.42, -0.026), 0x2a1c10, { mk: MK.lac, reg: 'lacq' }));
    E.push(P(at(new TorusG41(0.05, 0.004, 3, 8), 0, 0.3, -0.012, Math.PI / 2), 0x3a3026, { reg: 'cord' }));
    for (let i = 0; i < 8; i++) {
      const c = i % 4, rw = i < 4 ? 1 : -1, bx = -0.033 + c * 0.022, bz = rw * 0.014;
      const tx = bx * 1.7, tz = bz * 1.4 - 0.02, top = 0.9 + ((i * 7) % 5) * 0.008;
      E.push(P(limb([bx, 0.02, bz], [tx, top, tz], 0.0042, 0.0042, 3), 0xa8925e, { mk: MK.wood, reg: 'wood' }));
      const fc = i % 3 === 1 ? 0x3a3430 : 0xd8d0bc;
      for (const ry of [0, Math.PI / 2]) E.push(P(at(new BoxG41(0.02, 0.12, 0.0015), tx * 0.98, top - 0.075, tz, 0, ry + i * 0.4, 0), fc, { reg: 'fur' }));
    }
    for (const g of E) parts.push(g.applyMatrix4(M));
  }
  // 鉄砲足軽の持ち物（『雑兵物語』の鉄砲足軽・docs/ashigaru_real_1102.md）：右の腰の前に黒漆の胴乱（玉と火薬の革の箱）、
  //   左の腰に予備の火縄の束（輪に巻いて下げる）と口薬入れ（小さな瓢形）。近くの形だけ
  if (T === 0 && hi && o.weapon === 'gun') {
    const D = new THREE.Matrix4().makeTranslation(0.15 * r0, 0.86, 0.135).multiply(new THREE.Matrix4().makeRotationY(0.5));
    const Dp = [P(at(new BoxG41(0.115, 0.085, 0.048), 0, 0, 0), 0x1a1612, { mk: MK.lac, reg: 'lacq', c2: 0x4a2a1a, mk2: MK.lac }),
      P(at(new BoxG41(0.121, 0.04, 0.054), 0, 0.03, 0.002), 0x221c16, { mk: MK.lac, reg: 'lacq', c2: 0x4a2a1a, mk2: MK.lac }),
      P(at(new CylinderG41(0.007, 0.007, 0.012, 6), 0, 0.012, 0.03, Math.PI / 2), 0x3a3430, { mk: MK.iron })];
    for (const g of Dp) parts.push(g.applyMatrix4(D));
    const C = new THREE.Matrix4().makeTranslation(-0.2 * r0, 0.8, 0.07).multiply(new THREE.Matrix4().makeRotationY(-0.9));
    const Cp = [];
    for (let i = 0; i < 4; i++) Cp.push(P(at(new TorusG41(0.056 + i * 0.003, 0.0055, 4, 14), 0.002 * i, -0.004 * i, 0.003 * i, 0, 0, 0.2 * i), 0x6e5c40, { reg: 'cord', dirt: 0.7 }));
    Cp.push(P(limb([0, 0.06, 0], [0, 0.12, 0.01], 0.006, 0.006, 4), 0x3a3026, { reg: 'cord' }));
    for (const g of Cp) parts.push(g.applyMatrix4(C));
    const K = new THREE.Matrix4().makeTranslation(-0.13 * r0, 0.84, 0.15);
    for (const g of [P(at(ball(0.026, 0.034, 0.022, 7, 5), 0, 0, 0), 0x2a1c10, { mk: MK.lac, reg: 'lacq' }), P(at(ball(0.017, 0.02, 0.015, 6, 4), 0, 0.045, 0), 0x2a1c10, { mk: MK.lac, reg: 'lacq' }),
      P(limb([0, 0.062, 0], [0, 0.1, -0.01], 0.004, 0.004, 4), 0x3a3026, { reg: 'cord' })]) parts.push(g.applyMatrix4(K));
  }
  }
  parts = PT.torso;
  // 兵糧袋（打飼袋）：米を小分けにして結んだ細長い布の袋を輪にし、左の肩から右の脇へ斜めに掛ける。近くの形だけ
  if (!shared.torso && T === 0 && hi && !o.horo && !loan) {
    const C = [[-0.14, 1.5, 0.0], [-0.1, 1.42, 0.172], [-0.01, 1.26, 0.222], [0.1, 1.1, 0.192], [0.2, 0.985, 0.11], [0.238, 0.955, -0.02], [0.2, 0.985, -0.135], [0.1, 1.1, -0.2], [-0.01, 1.26, -0.226], [-0.1, 1.42, -0.178]];
    const cv = new THREE.CatmullRomCurve3(C.map(([x, y, z]) => new THREE.Vector3(x * r0 / 0.94, y, z * r0 / 0.94)), true);
    // 11/8 critic60（大河内・桶狭間 四4）：十一の明るい玉が背に並び「金色・茶色の玉がぶら下がる」と見えた。粒を細かく詰めて一本の布の袋に見せ、色も煤けた麻へ沈める
    // 11/14 束B（kaito 11/3 K156「胴から棒・玉」）：粒を十八並べた形は 1.6m の寄りで数珠に見えた。一本の布の筒にし、結び目だけ紐で絞る
    const N = 9, Y = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), bc = [0x4e4434, 0x463d2f, 0x54493a][(o.vi || 0) % 3];
    parts.push(P(new THREE.TubeGeometry(cv, 40, 0.02, 6, true), bc, { reg: 'cloth', dirt: 0.9 }));
    for (let i = 0; i < N; i++) {
      const k = cv.getPointAt(i / N), kt = cv.getTangentAt(i / N);
      const kg = new CylinderG41(0.013, 0.013, 0.016, 6); q.setFromUnitVectors(Y, kt); kg.applyQuaternion(q); kg.translate(k.x, k.y, k.z);
      parts.push(P(kg, 0x3a3024, { reg: 'cord' }));
    }
  }
  // 母衣：資料本の竹籠と布の縦じわを残し、頭より細い筒が背から後ろ下へ尾を引く形にする。
  // 遠目も同じ断面と背の受筒を使い、平たい葉や浮いた袋にしない。
  // 12/06 kaito（映画の母衣衆の手本「ほろしゅうにはこれを」）：母衣は背から頭の上まで大きく丸くふくらんだ布。乗り手の肩幅の倍ほどの径で、
  //   前（背に付く側）の真ん中へ布のひだが寄り集まる。竹籠は布に隠れて見えない。真ん中を母衣串が上へ抜ける。?horo1206=0 で前の細い袋
  if (o.horo && !shared.back && HORO_BIG) {
    const cr = (o.horo >> 16) & 255, cg = (o.horo >> 8) & 255, cb = o.horo & 255;
    const cloth = Math.min(cr, cg, cb) >= 190 && Math.max(cr, cg, cb) - Math.min(cr, cg, cb) < 45 ? 0xd9cba7 : o.horo;
    const RX = 0.68, RY = 0.62, RZ = 0.44, CY = 1.92, back = -0.62;
    // a＝0 が背に付く側の真ん中（ひだの寄る所）、a＝π が後ろの膨らみ。ひだは真ん中から外へ放つ筋
    const pt = (th, a) => {
      const sn = Math.sin(a), front = Math.cos(a) > 0;
      const pleat = 1 - 0.04 + 0.08 * Math.pow(Math.abs(Math.sin(th * 9)), 1.5) * Math.pow(sn, 0.6);
      const puff = 1 + 0.035 * Math.sin(th * 4 + a * 3) + 0.02 * Math.sin(th * 7 - a * 5);
      const r = pleat * puff;
      return [Math.cos(th) * sn * RX * r, Math.sin(th) * sn * RY * r, Math.cos(a) * RZ * (front ? 0.5 : 1) * r];
    };
    const hg = surf(hi ? 44 : 22, hi ? 18 : 9, (u, v) => pt(u * Math.PI * 2, v * Math.PI));
    const inner = hg.clone(); const ix = inner.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; }
    inner.scale(0.99, 0.99, 0.99); inner.computeVertexNormals();
    PT.back.push(P(at(hg, 0, CY, back), cloth, { reg: 'horo', flipV: true, dirt: 0.2 }));
    PT.back.push(P(at(inner, 0, CY, back), cloth, { reg: 'horo', flipV: true, dirt: 0.2 }));
    // ひだの寄る真ん中の結び目
    PT.back.push(P(at(new SphereG41(0.045, 8, 6), 0, CY, back + RZ * 0.5), new THREE.Color(cloth).multiplyScalar(0.5).getHex(), { reg: 'cord' }));
    // 母衣串：背の受筒から布の真ん中を通って上へ少し出る
    PT.back.push(P(limb([0, 1.38, -0.18], [0, CY + RY + 0.1, back], 0.022, 0.016, hi ? 8 : 5), 0x2e2418, { reg: 'wood' }));
  } else if (o.horo && !shared.back) {
    // 桶狭間は背の中央に立つ楕円の籠。布・竹・緒を同じ寸法で作り、形の共有も保つ。
    const oval = !!o.longHoro;
    const round = o.longHoro === 'round';
    // 桶狭間は資料本の丸い母衣へ寄せる。輪・竹・縁取りも布と同じ断面を使う。
    // 11/12 MB二（battle_queue「兵の見た目」②「母衣が赤い丸い玉で風船に見える」）：丸い籠は真球に近く見えたので、
    //   少し細く・下へ膨らむ布の形（上は肩幅、裾へ向けて張る）にする。輪・竹・縁取りは同じ断面を使うので一緒に変わる
    //   11/12 夜 MB二：細くしても 9m 先で赤い南瓜に見えた（幅 0.72m が丈 1.08m と同じに映る）。幅を 0.56m・奥行き 0.5m に絞り、丈より明らかに細い袋にする
    const HH = HORO_HEIGHT, RX = round ? 0.28 : oval ? 0.25 : 0.16, RZ = round ? 0.25 : oval ? 0.23 : 0.12;
    const CY = HORO_TOP - HH / 2, back = round ? -0.58 : oval ? -0.43 : HORO_BACK;
    // 白地は生成りにする。赤母衣・黒母衣など、定義された染めの色は保つ。
    const cr = (o.horo >> 16) & 255, cg = (o.horo >> 8) & 255, cb = o.horo & 255;
    const cloth = Math.min(cr, cg, cb) >= 190 && Math.max(cr, cg, cb) - Math.min(cr, cg, cb) < 45 ? 0xd9cba7 : o.horo;
    const prof = (t) => round ? 0.3 + 0.7 * Math.pow(Math.sin(Math.pow(t, 0.75) * Math.PI), 0.5) : (oval ? 0.5 : 0.35) + (oval ? 0.5 : 0.65) * Math.pow(Math.sin(t * Math.PI), 0.25);   // 丸い籠：膨らみを裾寄り（t^0.75）に
    const point = (th, t, frame = false) => {
      // 輪の間だけ布がたわむ。はぎ目の谷は遠目用の形にも残す。
      const slack = Math.abs(Math.sin((t - 0.5) * Math.PI * 3));
      const seam = frame ? 0.98 : 1 - 0.08 * Math.pow(Math.abs(Math.sin(th * 6)), 4);
      const wr = frame ? 1 : 1 + slack * (0.08 * Math.sin(th * 5 + t * 9) + 0.04 * Math.sin(th * 13 - t * 6));
      const r = prof(t) * seam * wr;
      const z = Math.cos(th) * RZ * r;                         // 背側も厚みを残す筒の断面
      const hem = frame ? 0 : Math.pow(t, 5) * (0.009 * Math.sin(th * 5) + 0.005 * Math.sin(th * 9));
      // 籠のない母衣は肩から下へ垂らす。裾を直線で後ろへ伸ばすと硬い板になる。
      const drape = oval ? 0 : 0.16 * t * t;
      const fold = oval || frame ? 0 : Math.sin(th * 7 + t * 3) * 0.018 * Math.sin(t * Math.PI);
      return [Math.sin(th) * RX * r, HH / 2 - t * HH + hem, z + fold - drape];
    };
    // 縦じわは遠目でも残し、分割数は今までと同じにする。
    const hg = surf(hi ? 48 : 24, hi ? 12 : 5, (u, v) => point(u * Math.PI * 2, v));
    // 下の口から中が見えても抜けないよう、裏（面の向きを返した物）も
    // 横に回って下へ進む面は内向きなので、まず表を外向きにそろえる。
    const outer = hg.index.array; for (let i = 0; i < outer.length; i += 3) { const t = outer[i]; outer[i] = outer[i + 2]; outer[i + 2] = t; }
    hg.computeVertexNormals();
    const inner = hg.clone(); const ix = inner.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; }
    inner.scale(0.985, 0.985, 0.985); inner.computeVertexNormals();
    PT.back.push(P(at(hg, 0, CY, back), cloth, { reg: 'horo', flipV: true, dirt: 0.25 }));
    PT.back.push(P(at(inner, 0, CY, back), new THREE.Color(cloth).multiplyScalar(0.55).getHex(), { reg: 'horo', flipV: true, dirt: 0.3 }));
    // 布と同じ断面に竹を沿わせる。裾から見える輪は画質「低」でも残す。
    for (const t of hi ? [0.35, 0.7, 1] : [0.7, 1]) {
      const rg = surf(hi ? 16 : 12, hi ? 4 : 3, (u, v) => {
        const th = u * Math.PI * 2, a = v * Math.PI * 2, q = point(th, t, true);
        return [q[0] + 0.003 * Math.sin(th) * Math.cos(a), q[1] + 0.003 * Math.sin(a), q[2] + 0.003 * Math.cos(th) * Math.cos(a)];
      });
      PT.back.push(P(at(rg, 0, CY, back), 0x9a8152, { reg: 'wood' }));
    }
    // 八本の竹の筋を布のすぐ裏に沿わせる。縦じわの山と裾に骨が見える。
    for (let j = 0; j < 8; j++) {
      const th = j * Math.PI / 4, steps = hi ? 8 : 5;
      for (let i = 0; i < steps; i++) {
        const a = point(th, i / steps, true), b = point(th, (i + 1) / steps, true);
        PT.back.push(P(at(limb(a, b, 0.003, 0.003, 3), 0, CY, back), 0x9a8152, { reg: 'wood' }));
      }
    }
    // 口の縁取りは竹の輪に重ね、赤・白とも布の染めを保つ。
    for (const t of [0, 1]) {
      const edge = surf(hi ? 24 : 12, 2, (u, v) => {
        const q = point(u * Math.PI * 2, t === 0 ? v * 0.018 : 1 - v * 0.018);
        return [q[0] * 1.02, q[1], q[2] - 0.003];
      });
      if (t === 0) {
        const ix = edge.index.array;
        for (let i = 0; i < ix.length; i += 3) { const a = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = a; }
      }
      edge.computeVertexNormals();
      PT.back.push(P(at(edge, 0, CY, back), new THREE.Color(cloth).multiplyScalar(0.7).getHex(), { reg: 'cord' }));
    }
    // 背の受筒は根元を胴に埋め、袋の上の口まで繋ぐ。武将の重ね着と画質「低」でも省かない。
    PT.back.push(P(limb([0, 1.38, -0.18], [0, HORO_TOP, back], 0.025, 0.022, hi ? 8 : 5), 0x3a2c1c, { reg: 'wood' }));
    if (hi) {
      // 左右の肩から袋を留める緒。袋と一緒に揺らし、甲冑の形には手を加えない。
      for (const sd of [-1, 1]) {
        const q = point(sd * Math.PI / 4, 0.08, true);
        PT.back.push(P(limb([sd * 0.18, 1.5, -0.19], [q[0], q[1] + CY, q[2] + back], 0.006, 0.006, 4), 0xb8a078, { reg: 'cord' }));
      }
    }
  }
  // 面頬
  if (o.menpo) { if (!shared.head) menpoParts(o, PT.head, hi); }
  else if (!shared.torso && T >= 1 && hi) {
    // 喉輪
    // 金小札の胴から喉輪の色までは分からない。兜と同じ黒漆の復元色を使い、威糸は保つ。
    const nodowaArmor = o.goldKozane ? (o.helm ?? 0x1c1a1a) : armor;
    parts.push(P(at(arcCyl(0.075, 0.1, 0.05, 8, Math.PI * 0.9, 0), 0, 1.47, 0.01), nodowaArmor, { mk: MK.lac, reg: 'sugake', c2: lace, mk2: MK.cloth, rv: [7 / 8, 1], ru: [0, 0.25] }));
  }
  if (!shared.head && hi && o.detail85) {
    // 首の肌と鎧の間に襟布を挟む。頭の束に含め、描く回数を増やさない。
    PT.head.push(P(at(new CylinderG41(0.077, 0.095, 0.055, 8, 1, true), 0, 1.465, 0.005), under, { mk: MK.cloth, reg: 'cloth' }));
  }
  // 11/19 クラウド kaito2（kaito 11/12「大谷吉治＝父 吉継の頭巾と具足」）：zukin（色）は具足のまま兜の代わりに裹頭の頭巾（humans_dress.js と同じ）
  if (!shared.head) { if (o.zukin) PT.head.push(katoUnit({ kato: o.zukin, vi: 2 }, hi).clone()); else hatParts(o, PT.head, hi); }
  // 指物の竿と受筒・合当理
  // 竿は別の組（pole）に入れる：骨の入った人では、受筒を支点に、駆ける・止まる・振り向く勢いで遅れてしなる（背の旗も一緒に）
  if (o.pole && !o.horo) {
    // 11/18 K365（クラウド・iPhone 横の天王寺で、背の竿が陣笠の上に明るい金の線で立ち、中ほどの兵の背が金の十字に見えた）：
    //   手本＝九博・東博の当世具足の指物竿（黒漆塗か、煤けた晒竹）と合戦図屏風の足軽の背：竿は旗より暗い細い線。明るい黄の木の色を煤けた竹へ
    if (!shared.pole) PT.pole.push(P(at(new CylinderG41(0.012, 0.016, f96On() ? 2.15 : 1.6, 5), 0, f96On() ? 2.275 : 2.0, -0.22), 0x4e3f2a, { reg: 'wood', swap: true }));   // 12/27 F96（?f96hata=1）：大きくした指物の上の端（3.3）まで竿を伸ばす（根は同じ 1.2）
    // 受筒と合当理は胴の固定部（koshi）に入れ、竿だけをしならせる。竿の根元は筒の口へ重ねる。
    if (!shared.koshi) PT.koshi.push(P(at(new CylinderG41(0.025, 0.025, 0.3, 6), 0, 1.07, -0.22), 0x211b18, { mk: MK.lac, reg: 'lacq' }));
    if (hi && !shared.koshi) PT.koshi.push(P(at(new BoxG41(0.06, 0.03, 0.08), 0, 1.36, -0.20), 0x211b18, { mk: MK.lac }));
  }
  // 侍・武将の胴（11/1 kaito「胸と肩がボコッと膨らむ」）：丸い筒（lathe）を、当世具足の硬い殻の断面（SAMU_PROF：角の立った平たい楕円）へ移す。
  //   胸は平らに近く、脇は締まり、腰でくびれて胴尻で少し開く。上は肩を覆う丸い蓋にせず、前は胸板・脇は脇の下・背は押付板で開ける
  //   （肩は肩上と鎧下で見せる）。段・金具・紐は胴の面からの浮きを保って同じ変形で収める
  if (T >= 1 && !loan && !o.nanban && !shared.torso) for (const g of PT.torso) {
    if (g.userData.noWarp) continue;
    const p = g.attributes.position;
    const rAt = (y) => { for (let q = 1; q < DO_PROF.length; q++) { const [ra, ya] = DO_PROF[q - 1], [rb, yb] = DO_PROF[q]; if (y <= yb) return ra + (rb - ra) * ((y - ya) / (yb - ya)); } return DO_PROF[DO_PROF.length - 1][0]; };
    // 首の襟などの小さな部品（胴の半径より内）は、上の縁で切らない
    let maxR = 0; for (let i = 0; i < p.count; i++) maxR = Math.max(maxR, Math.hypot(p.getX(i), p.getZ(i) / 0.8));
    const clampTop = maxR > 0.15, above = new Uint8Array(p.count);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i) / 0.8;
      if (y < 0.86 || y > 1.5) continue;
      const r = Math.hypot(x, z);
      if (r < 1e-4) continue;
      const yc = Math.min(1.4, Math.max(0.86, y)), base = rAt(yc) * r0, [w, df, db] = samuProfAt(yc);
      const th = Math.atan2(x, z), s = Math.sin(th), c = Math.cos(th), f = r / base;
      const nx = w * r0 * f * Math.sign(s) * Math.abs(s) ** SAMU_E, nz = (c >= 0 ? df : db) * r0 * f * Math.sign(c) * Math.abs(c) ** SAMU_E;
      // 裾（草摺の吊り）の所は元の形へなじませる
      const wt = Math.min(1, Math.max(0, (y - 0.86) / 0.06));
      const top = samuTop(s, c);
      if (clampTop && y > top) { p.setY(i, top); above[i] = y > top + 0.004 ? 1 : 0; }
      p.setX(i, x + (nx - x) * wt);
      p.setZ(i, z * 0.8 + (nz - z * 0.8) * wt);
    }
    // 縁より上の面（肩の上へ回り込んでいた蓋）は捨てる
    if (clampTop) {
      if (g.index) {
        const ix = g.index.array, keep = [];
        for (let t = 0; t < ix.length; t += 3) if (!(above[ix[t]] && above[ix[t + 1]] && above[ix[t + 2]])) keep.push(ix[t], ix[t + 1], ix[t + 2]);
        g.setIndex(keep);
      } else for (let t = 0; t + 2 < p.count; t += 3) if (above[t] && above[t + 1] && above[t + 2]) { p.setXYZ(t + 1, p.getX(t), p.getY(t), p.getZ(t)); p.setXYZ(t + 2, p.getX(t), p.getY(t), p.getZ(t)); }
    }
    g.computeVertexNormals();
  }
  // 陣羽織も細くした胴に沿わせる（元の丸い太い胴の寸法のままだと、脇の身頃が胴の横へ板のように張り出し、前から胸の前の箱に見えた）
  if (T >= 1 && !loan && !o.nanban && !shared.haori) for (const g of PT.haori) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i) + 0.004;
      if (y < 0.7 || y > 1.5) continue;
      const r = Math.hypot(x, z);
      if (r < 1e-4) continue;
      const [w, , db] = samuProfAt(Math.min(1.4, Math.max(0.86, y)));
      const th = Math.atan2(x, z), sn = Math.sin(th), cs = Math.cos(th);
      // 胴の背の面からの寸法（布の厚み・ひだの出っ張りは元の半径の揺らぎとして残す）
      const R0 = (0.35 + (0.262 - 0.35) * ((Math.min(1.44, Math.max(0.8, y)) - 0.8) / 0.64)) * BUILD[T] * r0, f = r / R0;
      const flare = Math.max(0, 0.9 - y) * 0.35;
      const ex = (w * r0 + 0.03 + flare) * f * Math.sign(sn) * Math.abs(sn) ** SAMU_E;
      const ez = (cs >= 0 ? w * 0.7 : db * r0 + 0.03 + flare) * f * Math.sign(cs) * Math.abs(cs) ** SAMU_E;
      p.setX(i, ex); p.setZ(i, ez - 0.004);
    }
    g.computeVertexNormals();
  }
  // nohead：頭に付く物（笠・兜・面頬）を除く（軽い形では頭の形の方に入れる）
  // 元の円柱・板・球と色の配列を全身ごとに残さず、結合した部位だけを共有する。
  for (const name of Object.keys(PT)) if (!shared[name]) {
    const list = PT[name];
    const g = partGeo(list);
    if (name === 'head') f41HeadSum(partKeys[name], g, 'full');
    geoCache.set(partKeys[name], g);
    PT[name] = g ? [g] : [];
  }
  bodyPartsCache.set(partsKey, PT);
  const list = bodyPartList(PT, grp);
  const g = list.length > 1 ? merge(list) : list[0] || null;
  if (grp && PT[grp]) PT[grp] = g ? [g] : [];
  geoCache.set(ck, g);
  return g;
}

// 脚は太ももと脛の二節（膝で曲がる）。太ももは腰、脛は膝を原点に下へ
// part：'armor' 佩楯と膝の紐だけ（骨の入った人に着せるため）
function thighGeometry(o, hi, part) {
  if (o.nanban && !o.kosode) return nanbanGeometry('thigh', hi, part, 0, { P, at, merge, MK, limb, ball });
  // 吉継の関ヶ原姿だけ、白い衣の上に朱の佩楯（既存の武者の部品）。
  if (o.sohei) return o.face === 'g:大谷吉継' && o.kosode && o.menpo
    ? thighGeometry({ ...o, sohei: 0, tier: 2, armor: o.menpo, lace: o.menpo }, hi, part)
    : soheiThigh(o, hi);
  // 11/8 critic60 信貴山 25：本人の脚が黒い筒二本に見えた。布の色の指定が無い本人の裁着袴は、墨でなく煤けた茶に
  const cloth = o.cloth || (o.face === 'player' ? 0x4a3c2e : 0x2b2622), T = o.tier || 0;
  const hd0 = hi && T === 0 && (o.vi || 0) % 2 === 0 && o.lacquer == null;   // 足軽の半分は布の佩楯（伊予佩楯）を前に垂らす（簡素な貸し具足は無し）
  const haidateCloth = T >= 2 ? (o.lace || cloth) : cloth;
  const solidHaidate = S.quality === 'high' && o.crest === 'takigawa_buffalo' && T >= 1;
  // 一益の黒い家地を、先に作った別の武将の威色で共用しない。
  const ac = o.goldKozane ? 0x1c1a1a : o.armor || 0x2a2622;
  // 金の瓦佩楯（信玄の手本：金の小札を並べた佩楯）。kacchu_data の haidateGold
  const hGold = !!o.haidateGold;
  const me = hi && o.face === 'player' && o.lacquer != null && T === 0;   // 本人の裁着袴は細かく（目の前に来る）
  const k = 'thigh' + (me ? '本人|' : '') + cloth + '|' + T + '|' + (o.lacquer != null ? 'L|' : '') + (o.armor || 0) + '|' + (hi ? 1 : 0) + (part || '') + (hd0 ? '|h' : '') + '|' + haidateCloth + '|' + solidHaidate + '|' + ac + (hGold ? '|hg' : '');
  if (geoCache.has(k)) return geoCache.get(k);
  DIRT = o.dirt ?? [0.9, 0.7, 0.5, 0.35][T];
  const b = BUILD[T];
  const P_ = [];
  // 袴の太もも（足軽は細く裾を絞る）
  // 御貸具足の足軽（look.lacquer）は茶の裁着袴（手本 ref1・4）：腿はゆったり膨らみ、膝の下で絞る。縦の襞。骨の入った人（part）にも被せる
  if (o.lacquer != null && T === 0 && (!part || part === 'armor')) {
    // 遠い形も中ほどの一周を持たせる（筒が真っ直ぐだと、腿が二本の箱に見えた。三角は一本に十四だけ増える）
    const g = limb([0, 0.03, 0], [0, -0.4, 0.012], 0.128 * b, 0.096 * b, me ? 26 : hi ? 14 : 7, true);
    const p = g.attributes.position, sh = me ? new Float32Array(p.count) : null;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z);
      const belly = Math.sin(Math.min(1, Math.max(0, (0.03 - y) / 0.43)) * Math.PI);
      let k = 1 + belly * 0.1 + (hi ? 0.035 * Math.sin(a * 7 + y * 6) * (0.4 + belly) : 0);
      if (me) {
        // 袴の襞：腰から縦に折った襞が膝の下の紐へ寄って集まる（尖った山と深い谷）。膝の上で横の弛み
        const t = Math.min(1, Math.max(0, (0.03 - y) / 0.43)), pleat = 1 - Math.abs(Math.sin(a * 4.5 + 0.3 + t * 0.6)), gather = Math.max(0, t - 0.7) / 0.3;
        const sag = Math.exp(-((t - 0.72) ** 2) / 0.006) * (0.5 + 0.5 * Math.sin(a * 3 + 1.2));
        k = 0.97 + belly * 0.09 + (pleat - 0.5) * (0.07 + 0.05 * gather) + sag * 0.04 + 0.012 * Math.sin(a * 11 + y * 20);
        sh[i] = 0.74 + pleat * 0.3 - gather * 0.08 + sag * 0.08 - Math.max(0, -Math.cos(a)) * 0.06;
      }
      p.setX(i, x * k); p.setZ(i, z * k);
    }
    g.computeVertexNormals();
    const tg = P(g, cloth, { reg: 'cloth' });
    if (sh) for (const nm of ['color', 'col2']) { const c = tg.attributes[nm]; for (let i = 0; i < sh.length; i++) c.setXYZ(i, c.getX(i) * sh[i], c.getY(i) * sh[i], c.getZ(i) * sh[i]); }
    P_.push(tg);
  } else if (!part) P_.push(P(limb([0, 0.02, 0], [0, -0.4, 0.01], 0.108 * b, 0.084 * b, hi ? 12 : 7, hi), cloth, { reg: 'cloth' }));
  // 佩楯（侍から）：前に小さな板を並べた布
  if (T >= 1) {
    const segments = solidHaidate || hi ? 6 : 3;
    const outer = arcCyl(0.118 * b, 0.112 * b, 0.25, segments, Math.PI * 0.9, 0.15);
    if (solidHaidate) {
      // 大滝寺の一益：小札を縫い付ける家地の裏と縁を補う。
      // https://www.meihaku.jp/curator-tweet/curator-tweet-kogusoku-haidate/
      // 色・厚みは復元案。遠景でも保ち、組み立て時に結合して共有する。
      const inside = outer.clone(), op = outer.attributes.position, ip = inside.attributes.position;
      for (let j = 0; j < ip.count; j++) {
        const x = ip.getX(j), z = ip.getZ(j), scale = 1 - .002 / Math.hypot(x, z);
        ip.setX(j, x * scale); ip.setZ(j, z * scale);
      }
      const index = inside.index.array;
      for (let j = 0; j < index.length; j += 3) {
        const t = index[j]; index[j] = index[j + 2]; index[j + 2] = t;
      }
      inside.computeVertexNormals();
      const positions = [], stride = segments + 1;
      const edge = (a, c) => {
        for (const [p, j] of [[op, a], [op, c], [ip, a], [op, c], [ip, c], [ip, a]])
          positions.push(p.getX(j), p.getY(j), p.getZ(j));
      };
      for (let j = 0; j < segments; j++) {
        edge(j, j + 1); edge(stride + j + 1, stride + j);
      }
      edge(stride, 0); edge(segments, stride + segments);
      const edging = new THREE.BufferGeometry();
      edging.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      edging.computeVertexNormals();
      for (const g of [inside, edging]) P_.push(P(at(g, 0, -0.15, 0.012, 0.06), haidateCloth, { reg: 'cloth' }));
    }
    P_.push(P(at(outer, 0, -0.15, 0.012, 0.06), haidateCloth, { reg: 'haidate', c2: hGold ? 0x9c7a36 : ac, mk2: hGold ? MK.gold : MK.lac }));
  }
  // 足軽の佩楯：腿の前を覆う布に、小さな漆の板を縫い付けた物（膝の上まで）。腿の丸みに沿う
  if (hd0) P_.push(P(at(arcCyl(0.112 * b, 0.104 * b, 0.27, 5, Math.PI * 0.82, 0.12), 0, -0.2, 0.014, 0.07), cloth, { reg: 'haidate', c2: o.armor || 0x2a2622, mk2: MK.lac }));
  // 膝の紐（細い帯。蓋のある筒にすると膝に円盤が付いて見える）
  P_.push(P(at(new CylinderG41(0.079 * b, 0.077 * b, 0.026, hi ? 12 : 6, 1, true), 0, -0.39, 0.01), 0x3a342c, { reg: 'cord' }));
  const g = P_.length ? merge(P_) : null;
  geoCache.set(k, g);
  return g;
}
// part：'leg' 脛当だけ・'coveredLeg' 布を含む脛・'foot' 足だけ（骨の入った人に着せるため）
function shinGeometry(o, hi, part) {
  if (o.nanban && !o.kosode && part !== 'foot') {
    const g = nanbanGeometry('leg', hi, part, 0, { P, at, merge, MK, limb, ball });
    if (part) return g;
    const key = 'nanbanShin|' + (hi ? 1 : 0);
    if (!geoCache.has(key)) geoCache.set(key, merge([g.clone(), shinGeometry({ ...o, nanban: 0 }, hi, 'foot').clone()]));
    return geoCache.get(key);
  }
  if (o.sohei && part !== 'foot') return soheiShin(o, hi, part);
  const cloth = o.cloth || 0x2b2622, T = o.tier || 0, vi = o.vi || 0;
  const named = typeof o.face === 'string' && o.face.startsWith('g:');
  // 金の胴でも臑は黒漆。朱など暗い漆の胴はその色、紐は威の色にそろえる。
  const ac = named && new THREE.Color(o.armor || 0x1c1a1a).getHSL({}).l > 0.18 ? 0x1c1a1a : o.armor || 0x1c1a1a;
  const lc = named ? o.suneateCloth ?? o.lace ?? 0x2a2520 : 0x2a2520;   // 臑当の家地は墨茶（紺は使わない。kaito 10/28 夜）
  // 脛当の篠と立挙の色（kacchu_data の suneateColor・suneateGold。信玄の金の篠、謙信の黒漆など）
  const sc = named && o.suneateColor != null ? o.suneateColor : null, sGold = named && !!o.suneateGold;
  const shinTies = S.quality === 'high' && !!o.shinTies;
  const k = 'shin' + (o.lacquer != null ? 'L|' : o.oldGood ? 'G|' : '') + (o.detail85 ? '個体|' : '') + cloth + '|' + T + '|' + (T === 0 ? vi % 3 + '/' + (vi % 4 === 3 ? 0 : 1) : 0) + '|' + ac + '|' + lc + '|' + named + '|' + sc + (sGold ? 'g' : '') + '|' + (hi ? 1 : 0) + (part || '') + '|' + shinTies;
  if (geoCache.has(k)) return geoCache.get(k);
  DIRT = o.dirt ?? [0.95, 0.8, 0.6, 0.45][T];
  const b = BUILD[T];
  const P_ = [];
  // 脛とふくらはぎ
  if (!part || part === 'coveredLeg') P_.push(P(limb([0, 0, 0], [0, -0.3, -0.01], 0.07 * b, 0.05 * b, hi ? 10 : 6, hi && !part), cloth, { reg: 'cloth', flipV: true }));
  if (part === 'foot') { /* 足だけ */ } else if (T === 0 && (o.lacquer != null || !o.detail85 || vi % 3 !== 1)) {
    // 足軽：脚絆（布を巻き、上下を紐で結ぶ）。半分は筒臑当
    const kc = [0x4a4a44, 0x3a332b, 0x5a5244][vi % 3];   // 鼠・茶・生成りの褪せ（紺は使わない。kaito 10/28 夜）
    P_.push(P(limb([0, -0.02, 0.0], [0, -0.28, -0.008], 0.074 * b, 0.058 * b, hi ? 10 : 6), kc, { reg: 'cloth', flipV: true }));
    if (hi) for (const y of [-0.04, -0.26]) P_.push(P(at(new TorusG41(y > -0.1 ? 0.074 * b : 0.058 * b, 0.004, 4, 12), 0, y, -0.004, Math.PI / 2), 0x2a2520, { reg: 'cord' }));
    // 筒臑当（御貸具足）：脛の前を三枚の縦の板で包み、蝶番でつなぐ。家の色の漆。上下を紐で結ぶ（四人に一人は脚絆だけ）
    // 足軽に筒臑当は着けない（簡素な貸し具足：脚絆だけ。kaito 10/30）。11/1 kaito の手本（ref1・4）は黒い脛当なので、御貸具足（look.lacquer）だけ黒漆の筒臑当
    if (o.lacquer != null || o.oldGood) {   // 10月初めの足軽（old_good）も黒い筒臑当
      const ac = 0x1c1a18;
      if (hi) {
        const w3 = Math.PI * 0.32;
        for (let j = -1; j <= 1; j++) {
          const g = arcCyl(0.081 * b + Math.abs(j) * 0.002, 0.065 * b + Math.abs(j) * 0.002, 0.22, 2, w3 * 1.06, j * w3);
          P_.push(P(at(g, 0, -0.14, -0.004), ac, { mk: MK.lac, reg: 'okeV', rv: [((j + 2) % 4) / 4, ((j + 2) % 4 + 1) / 4], swap: true, flipV: true, c2: 0x4a2a1a, mk2: MK.lac }));
        }
        // 蝶番（板の境の細い鉄）と、上下の紐
        for (const j of [-0.5, 0.5]) { const a = j * w3; P_.push(P(at(new BoxG41(0.009, 0.2, 0.006), Math.sin(a) * 0.076 * b, -0.14, Math.cos(a) * 0.076 * b - 0.004, 0.06, a, 0), 0x5a5e62, { mk: MK.iron })); /* 11/20：蝶番の鉄を明るく太く（三枚の板の境が読める） */ }
        for (const y of [-0.055, -0.225]) P_.push(P(at(new TorusG41((y > -0.1 ? 0.079 : 0.068) * b, 0.0055, 4, 12), 0, y, -0.004, Math.PI / 2), 0x8c7c5c, { reg: 'cord' })); /* 11/20：上下の緒は生成りの麻（黒い板に黒い紐で溶け、灰の筒に見えた） */
        // 立挙：膝頭を覆う反った板（臑当の上の端から立ち上がる）。下に布の膝の当て
        { const g = arcCyl(0.084 * b, 0.086 * b, 0.075, 4, Math.PI * 0.62, 0); g.translate(0, 0.012, 0.004); g.rotateX(-0.12); P_.push(P(g, ac, { mk: MK.lac, reg: 'okeV', rv: [0.75, 1], swap: true, flipV: true, c2: 0x4a2a1a, mk2: MK.lac })); }
      } else P_.push(P(at(arcCyl(0.08 * b, 0.064 * b, 0.22, 4, Math.PI * 0.95, 0), 0, -0.14, -0.004), ac, { mk: MK.lac, reg: 'lacq' }));
    }
  } else if (T >= 1) {
    // 侍：篠臑当（縦の鉄の篠を鎖でつなぐ）。侍大将から膝に立挙
    P_.push(P(at(arcCyl(0.078 * b, 0.062 * b, 0.26, hi ? 8 : 4, Math.PI * 1.05, 0), 0, -0.14, -0.006), lc, { mk: MK.cloth, reg: 'shino', c2: sc ?? (named ? ac : 0x2e3236), mk2: sGold ? MK.gold : named ? MK.lac : MK.iron, flipV: false }));
    if (hi || shinTies) for (const y of [-0.015, -0.265]) {
      const radius = (y > -0.1 ? 0.078 : 0.062) * b;
      P_.push(P(at(new TorusG41(radius, 0.0045, 4, 12), 0, y, -0.006, Math.PI / 2), lc, { mk: MK.cloth, reg: 'cord' }));
      if (shinTies) {
        // 大滝寺の一益：輪だけの緒に、後ろで留める結びと短い端を補う。
        // 色・位置・結び方は復元案。近景・遠景とも脛の形へ結合し、材質と形を使い回す。
        // 小具足の構造の参考：https://www.meihaku.jp/curator-tweet/curator-tweet-kogusoku-suneate/
        const z = -radius - .012;
        for (const sd of [-1, 1]) {
          P_.push(P(limb([-sd * .012, y + .009, z], [sd * .012, y - .009, z], .005, .005, 4), lc, { reg: 'cord' }));
          P_.push(P(limb([sd * .008, y - .004, z], [sd * .025, y - .043, z - .004], .0045, .0035, 4), lc, { reg: 'cord' }));
        }
      }
    }
    if (T >= 2) P_.push(P(at(arcCyl(0.085 * b, 0.08 * b, 0.08, hi ? 6 : 3, Math.PI * 0.8, 0), 0, 0.03, 0.01, -0.15), sc ?? ac, { mk: sGold ? MK.gold : MK.lac, reg: 'lacq' }));
  }
  // 足袋と草鞋：甲のふくらみ、踵、親指の股、藁の底、結んだ紐
  // 足軽の足袋は、白っぽいと運動靴のように浮くので、履き古した紺・茶の暗い色に（人ごとに）
  const tabi = T === 0 ? [0x4a4640, 0x3e3a35][vi % 2] : 0x3a3630;
  if (part === 'leg' || part === 'coveredLeg') { /* 脛だけ */ } else if (hi) {
    P_.push(P(at(ball(0.044, 0.036, 0.1, 10, 6), 0, -0.318, 0.06), tabi, { reg: 'cloth', dirt: 1 }));
    P_.push(P(at(ball(0.038, 0.035, 0.04, 8, 6), 0, -0.316, -0.02), tabi, { reg: 'cloth', dirt: 1 }));
    // 足袋の先は指を分けず一つにまとめる（先の丸い一塊。親指の股の溝は付けない）
    P_.push(P(at(ball(0.034, 0.024, 0.032, 8, 5), 0, -0.328, 0.145), tabi, { reg: 'cloth', dirt: 1 }));
    // 藁の底：足の形の小判（角の立った板にしない）。前は指が少しはみ出す長さ、縁は編んだ藁の厚み
    { const sole = new CylinderG41(1, 1, 0.014, 14); sole.scale(0.047, 1, 0.112); P_.push(P(at(sole, 0, -0.353, 0.045), 0x7a6a46, { mk: MK.straw, reg: 'straw', dirt: 1 })); }
    P_.push(P(at(new TorusG41(0.046, 0.005, 4, 10, Math.PI), 0, -0.342, 0.09, 0, Math.PI / 2, 0), 0x857752, { mk: MK.straw, reg: 'cord', dirt: 1 }));
    P_.push(P(at(new TorusG41(0.05, 0.005, 4, 12), 0, -0.29, -0.004, Math.PI / 2), 0x857752, { mk: MK.straw, reg: 'cord', dirt: 1 }));
    P_.push(P(limb([0.012, -0.345, 0.17], [0.03, -0.3, 0.02], 0.004, 0.004, 3), 0x857752, { mk: MK.straw, dirt: 1 }));
    P_.push(P(limb([0.012, -0.345, 0.17], [-0.03, -0.3, 0.02], 0.004, 0.004, 3), 0x857752, { mk: MK.straw, dirt: 1 }));
  } else {
    // 携帯の軽い形も足先を丸める。形は脛の共通の保管先で使い回す。
    P_.push(P(at(ball(0.045, 0.03, 0.1, 8, 4), 0, -0.315, 0.04), tabi, { reg: 'cloth', dirt: 1 }));
    const sole = new CylinderG41(1, 1, 0.022, 8);
    sole.scale(0.05, 1, 0.12);
    P_.push(P(at(sole, 0, -0.345, 0.04), 0x6e6244, { mk: MK.straw }));
  }
  const g = P_.length ? merge(P_) : null;
  geoCache.set(k, g);
  return g;
}
// 馬上の腰の持ち上げ（兵の体の原点を、地面からどれだけ上げるか）。日本の在来馬（肩の高さ 1.3m ほど）の和鞍に合わせる
// 乗り手だけ当時の体格へ。腰を支点に縮め、馬の大きさと鞍への着座を保つ。
const riderFit = new THREE.Matrix4().makeScale(0.90, 0.935, 0.935);
riderFit.setPosition(0, 1.43 * (1 - 0.935), 0);
export const RIDE = { y: 0.72, fit: riderFit, unfit: riderFit.clone().invert() };
// 骨の入った本物の馬を動かす道具（humans.js が入れる。読めない時は空のまま＝今の形の馬）
// made：作った馬（humans.js が本物の馬の形に替える。使番・町の馬など、兵でない馬も）
export const HORSE_HOOK = { drive: null, made: [] };
// 12/16 08 UTC クラウドわ（重さ全戦共通・か 07 UTC の【未】）：馬の持ち物（恐れ・嗅ぎ・拒み・目の向き ほか）を後から馬ごとに違う順で足していたので、
// 馬の形が十四通りに枝分かれし、整数から小数への移りで捨て直しが起きていた→同じ名を同じ順で作りの時に undefined で先に持たせる（読みの値は前と同じ）。?k1216hk=0 で前。
const K1216HK = typeof location === 'undefined' || !/[?&]k1216hk=0\b/.test(location.search);
const HORSE_MORE_KEYS = Object.freeze({ exhausted: undefined, fear: undefined, senseAt: undefined, refuseReason: undefined, senseUnit: undefined, senseFX: undefined, senseFZ: undefined, senseReach: undefined, spearDanger: undefined, refuseUntil: undefined, speed: undefined, lookT: undefined, lookY: undefined, lookP: undefined, spookT: undefined, shock: undefined, spook: undefined, loose: undefined, startleAt: undefined, looseSenseAt: undefined, looseFire: undefined, looseCombat: undefined, x: undefined, z: undefined, mine: undefined });
// 馬上の脚：太ももを前へ出し、脛は鐙へ下ろす
export function seatLegs(u) {
  prepareRider(u);
  // 乗せる前に手・旗を 0.95 上げてある形（出世の見本・伝令）は、和種の鞍の高さへ下ろす
  if (!u.rideFix) { u.rideFix = true; for (const part of [u.body, u.hand, u.flag, u.uma]) if (part) part.position.y -= 0.95 - RIDE.y; }
  const y = RIDE.y + 0.71;
  u.legL.position.set(0.16, y, 0); u.legR.position.set(-0.16, y, 0);
  // 外へ開いて馬腹をはさむ。脛の開きは戻し、足を左右の鐙へ下ろす。
  u.legL.rotation.set(-0.65, 0, 0.6); u.legR.rotation.set(-0.65, 0, -0.6);
  if (u.shinL) { u.shinL.rotation.set(0.85, 0, -0.6); u.shinR.rotation.set(0.85, 0, 0.6); }
}

// 骨のある姿を待つ間も、馬上の腕を一本の筒にしない。形の分割は乗せた時だけ。
const riderArmCache = new WeakMap();
let riderReinMat = null;
function riderArmParts(g) {
  if (riderArmCache.has(g)) return riderArmCache.get(g);
  const pos = g.attributes.position, ix = g.index;
  const upper = [], fore = [];
  for (let i = 0; i < ix.count; i += 3) {
    const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2);
    ((pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3 < -0.285 ? fore : upper).push(a, b, c);
  }
  // 11/28 手取川の持ち主（K564 重さ）：二の腕は元の腕と同じ頂点の配列をそのまま使い、index だけ替える（前は丸ごと写して、騎馬一騎の腕ごとに同じ配列を二つ余計に持っていた。手取川で 114 形）。
  //   前腕は肘へ寄せる（translate）ので写しのまま。写しに元の表の鍵（ck）を残さない。?apx armclone で前のまま
  const up = (typeof window !== 'undefined' && window.__apx && window.__apx.armclone) ? g.clone() : new THREE.BufferGeometry(), lo = g.clone();
  if (!up.attributes.position) { for (const k in g.attributes) up.setAttribute(k, g.attributes[k]); for (const k in g.morphAttributes) up.morphAttributes[k] = g.morphAttributes[k]; }
  delete up.userData.ck; delete lo.userData.ck;
  up.setIndex(upper); lo.setIndex(fore); lo.translate(0, 0.27, 0);
  up.computeBoundingSphere(); lo.computeBoundingSphere();
  // 12/19 F10（?f10geodup=1）：前腕の写しは元の形ごとに作るが、中身の同じ元から作った前腕は同じ。中身が全く同じ前腕は先の一つを分け合う（f10_geodup.js）
  const pair = [up, geoDedup(lo, 'riderLo')]; riderArmCache.set(g, pair); return pair;
}
// 12/12 クラウド k13_domyoji（重さ）：作り置きの名の将（army_reserve.js reservedModel）は出る時に初めて馬上の腕を分け（riderArmParts の頂点の輪）、
//   道明寺の後藤又兵衛の出の一歩に 6〜30ms 乗っていた。取り置く時に同じ腕の形で先に分けて置き場（riderArmCache）に入れるだけ（出る形は同じ）
export function warmRiderArms(u) {
  for (const arm of [u.armR, u.armL]) if (arm) { const lod = arm.userData?.lod; for (const g of lod ? [lod[0], lod[1]] : [arm.geometry]) if (g && g.index && g.attributes?.position) riderArmParts(g); }
}
function prepareRider(u) {
  if (u.riderModel || !u.armR || !u.armL || !u.look) return;
  const key = u.body.userData.lookKey;
  // K1345：K697 の形の体（units_look.js k1345Dress・座り姿で写した一つの形）は、部品の胴・袖・腕を作り直さない（作るとコードで組んだ古い体に戻る）
  const k13 = !!u.body.userData.k1345;
  // 南蛮具足・僧衣は部品の分け方が違うので、元の胴を保つ。
  if (key && !k13 && !u.look.nanban && !u.look.sohei) {
    // K564（11/21 クラウド29）：馬上の近くの細かい胴・腰・袖は、近くで初めて要った時に作る（buildModel の胴と同じ lodSwapLazy）。
    //   前は騎馬を乗せるたびに遠くの騎馬の分まで作っていた（長篠の読み込みで約 0.5 秒）。形と見た目は同じ。?apx eagerhi で前のまま
    const look = u.look, lazyHi = (part) => () => bodyGeometry(key, look, true, part);
    lodSwapLazy(u.body, lazyHi('rider'), bodyGeometry(key, look, false, 'rider'));
    for (const part of ['hips', 'sodeP', 'sodeN']) {
      const lo = bodyGeometry(key, look, false, part);
      // 遠い形が無い時だけ、近い形を先に作って有無を確かめる（遠い形は近い形と同じ部品から作るので、ふつうは両方そろう）
      if (!lo && !bodyGeometry(key, look, true, part)) continue;
      const mesh = new THREE.Mesh(lo || bodyGeometry(key, look, true, part), u.body.material);
      if (lo) lodSwapLazy(mesh, lazyHi(part), lo); else lodSwap(mesh, mesh.geometry, mesh.geometry);
      mesh.castShadow = true;
      if (part === 'hips') u.body.add(mesh);
      else {
        const arm = part === 'sodeP' ? u.armR : u.armL;
        // 袖の原点を肩へ移し、二の腕に遅れて傾ける。
        const pivot = new THREE.Group(); pivot.position.copy(arm.position);
        mesh.position.copy(arm.position).multiplyScalar(-1); pivot.add(mesh); u.body.add(pivot);
        arm.userData.riderSleeve = pivot;
      }
    }
  }
  if (!k13) for (const arm of [u.armR, u.armL]) {
    const lod = arm.userData.lod, hi = riderArmParts(lod ? lod[0] : arm.geometry), lo = riderArmParts(lod ? lod[1] : arm.geometry);
    lodSwap(arm, hi[0], lo[0]);
    const fore = new THREE.Mesh(hi[1], arm.material); lodSwap(fore, hi[1], lo[1]);
    fore.position.y = -0.27; fore.castShadow = true; arm.add(fore); arm.userData.riderFore = fore;
  }
  const sk = '騎馬の鐙';
  if (!geoCache.has(sk)) {
    geoCache.set(sk, merge(stirrupParts().map(([g, color]) =>
      P(at(g.clone(), 0, -0.37, 0.055), color, { mk: MK.lac, reg: 'lacq' }))));
  }
  // 鐙は足と同じ脛の子。元の馬具がある時は二重に描かない。
  const irons = [];
  for (const shin of [u.shinL, u.shinR]) if (shin) {
    const iron = new THREE.Mesh(geoCache.get(sk), MAT); shin.add(iron); irons.push(iron);
  }
  if (!riderReinMat) riderReinMat = new THREE.LineBasicMaterial({ color: 0x35271b });
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(60), 3).setUsage(THREE.DynamicDrawUsage));
  // 手綱は毎コマ形が動くので、鞍のまわり 3m の球で画面の外かどうかを見る（前は画面の外の騎馬の手綱も一本ずつ描いていた）
  rg.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 3);
  const reins = new THREE.LineSegments(rg, riderReinMat);
  (u.seat || u.mesh).add(reins);
  u.riderModel = { irons, reins };
}

// 腕：肩を原点に真下へ。二の腕・前腕・手。籠手（鎖と篠）を着けるか、袖をたくし上げて素肌か
// part：'upper' 二の腕の籠手・'fore' 前腕の籠手・'hand' 手甲だけ（骨の入った人に着せるため）
// 本人の籠手（前腕と手甲）：一人称で目の前に来るので、丸みのある前腕の形（肘の下の膨らみ・手首へ細く・断面はやや平たい）に、
//   布の手甲の袋を縫い、侍は鎖を編んで篠（細い鉄の板）を五本、足軽は篠を三本外に当てる。紐は細い焦茶
//   座標は armGeometry と同じ（肘 y -0.27・手首 -0.5、+x×sd が外、-z が腕の甲の側）
// 籠手の布：威糸の色のまま鎖の明るい絵に掛けると白く光るので、黒漆に近い暗さへ落とす（照りを抑える）
const kuroKote = (c) => new THREE.Color(c).multiplyScalar(0.28).getHex();
function heroKote(o, sd, part) {
  const T = o.tier || 0, b = BUILD[T], cloth = o.cloth || 0x2b2622, kc = T >= 2 ? kuroKote(o.lace || cloth) : cloth;
  const k = 'hkote|' + sd + '|' + T + '|' + kc + '|' + (o.armor || 0) + '|' + part;
  if (geoCache.has(k)) return geoCache.get(k);
  DIRT = o.dirt ?? [0.8, 0.55, 0.4, 0.3][T];
  const P_ = [];
  const cord = 0x2e2720;
  // 手甲は写実の手（humans.js の handMat）が手の甲に塗って少し盛り上げる（形に沿う。別の板は浮いて見える）
  if (part === 'hand') { geoCache.set(k, null); return null; }
  {
    // 前腕の丸み（v：肘 0 → 手首 1）。面の向きが外を向くよう、周りの角は減る向きに回す
    const R = (v) => (0.034 + 0.016 * (1 - v) ** 1.6 + 0.004 * Math.sin(Math.min(1, v / 0.45) * Math.PI)) * b;
    const y = (v) => -0.27 - v * 0.23;
    const th0 = -sd * Math.PI / 2;   // 継ぎ目は内側（体の側）
    const ring = (th, v, dr = 0) => { const r = R(v) + dr; return [Math.sin(th) * r, y(v), Math.cos(th) * r * 0.86]; };
    // 布の袋（侍は鎖を編んだ布）。鎖の絵は筏（小さな板）の無い帯だけを、三分の一周ずつ貼る（目の大きさ 6mm ほど）
    for (const h of [0, 1, 2]) P_.push(P(surf(6, 8, (s, v) => ring(th0 - (h + s) * Math.PI * 2 / 3, v)), kc, T >= 1 ? { reg: 'kote', c2: 0x2e3236, mk2: MK.iron, swap: true, ru: [0, 0.8], rv: [0.46, 0.77] } : { reg: 'cloth', swap: true, ru: [0, 0.5], rv: [0, 0.4] }));
    // 腕の甲の側（-z。一人称で上から見える側）を中心に、少し外へ寄せて篠か筒を当てる
    const thc = Math.PI - sd * 0.3;
    if (T === 0) {
      // 足軽の篠三本。元の一枚板より面数を減らす。
      for (let i = -1; i <= 1; i++) P_.push(P(surf(3, 6, (s, v) => ring(thc + i * 0.65 - (s - 0.5) * 0.28, 0.07 + v * 0.8, 0.0035 + 0.003 * Math.sin(Math.PI * s))), o.armor || 0x2e3236, { mk: MK.lac, reg: 'lacq' }));
    } else {
      // 篠：細長い鉄の板を五本。板は丸く盛り上がり、両の端は細る
      for (let i = -2; i <= 2; i++) P_.push(P(surf(4, 8, (s, v) => { const e = Math.sin(Math.PI * Math.min(1, v * 6, (1 - v) * 6) / 2); return ring(thc + i * 0.42 - (s - 0.5) * 0.3 * (0.6 + 0.4 * e), 0.07 + v * 0.8, 0.0025 + 0.004 * Math.sin(Math.PI * s) * e); }), T >= 2 ? 0x1c1a1a : 0x2e3236, T >= 2 ? { mk: MK.lac, reg: 'lacq' } : { mk: MK.iron, reg: 'iron' }));
    }
    // 結ぶ紐（肘の下と手首の上）と、手首の口（袋の布を折り返して締める）
    for (const v of [0.12, 0.88]) P_.push(P(surf(14, 2, (s, w) => ring(th0 - s * Math.PI * 2, v + (w - 0.5) * 0.025, 0.0055 + 0.002 * Math.sin(w * Math.PI))), cord, { reg: 'cord' }));
    P_.push(P(surf(14, 3, (s, w) => ring(th0 - s * Math.PI * 2, 0.94 + w * 0.06, 0.003 + 0.004 * Math.sin(w * Math.PI))), kc, { reg: 'cloth' }));
  }
  const g = merge(P_);
  geoCache.set(k, g);
  return g;
}
function armGeometry(o, sd, kote, hi, part) {
  if (o.nanban && !o.kosode) return nanbanGeometry('arm', hi, part, sd, { P, at, merge, MK, limb, ball });
  if (o.sohei) return soheiArm(o, sd, hi, part);
  if (o.hero && hi && kote && (part === 'fore' || part === 'hand')) return heroKote(o, sd, part);
  const skin = o.skin || 0xb58c68, cloth = o.cloth || 0x2b2622, T = o.tier || 0;
  // 大滝寺の一益：高画質では遠景も肘金と三本の篠を残す。
  // 黒漆の仕上げは一般的な籠手による復元で、本人の所用品の特定ではない。
  // https://www.meihaku.jp/curator-tweet/curator-tweet-kogusoku-kote/
  const fullKote = S.quality === 'high' && o.crest === 'takigawa_buffalo' && T >= 1;
  // 11/20 長「籠手の袖：紺か茶の布地に黒い鎖・筏の鉄板」：足軽の家地は鎧下より一段濃い布。青みのある布（敵の紺）は紺のまま、ほかは茶へ寄せる（味方を青灰に見せない）
  const kc = T >= 2 ? kuroKote(o.lace || cloth) : T === 0 ? ((h) => { const R = (h >> 16) & 255, G = (h >> 8) & 255, B = h & 255, w = B > R + 6 ? [0.62, 0.66, 0.8] : [0.74, 0.6, 0.44]; return (Math.round(R * w[0]) << 16) | (Math.round(G * w[1]) << 8) | Math.round(B * w[2]); })(cloth) : cloth;
  // 別の武将の威色や鉄地の部品を、一益の黒い家地・黒漆へ混ぜない。
  const handArmor = o.goldKozane ? 0x1c1a1a : o.armor || 0x1c1a1a;
  const k = 'arm' + (o.detail85 ? '個体|' : '') + skin + '|' + cloth + '|' + sd + '|' + (kote ? 1 : 0) + '|' + T + '|' + (hi ? 1 : 0) + (part || '') + (T === 0 && kote ? '|' + (o.armor || 0) : '') + (fullKote ? '|黒漆籠手|' + kc + '|' + (o.armor || 0x1c1a1a) : '') + (T >= 2 && kote ? '|' + handArmor + '|' + kc : '');
  if (geoCache.has(k)) return geoCache.get(k);
  DIRT = o.dirt ?? [0.8, 0.55, 0.4, 0.3][T];
  const b = BUILD[T];
  const P_ = [];
  const seg = hi ? 10 : 6;
  const plateColor = fullKote ? (o.armor || 0x1c1a1a) : 0x2e3236;
  const plateFinish = fullKote ? { mk: MK.lac, reg: 'lacq' } : { mk: MK.iron, reg: 'iron' };
  // 肩の丸み
  if (!part) P_.push(P(at(ball(0.068 * b, 0.075, 0.068 * b, hi ? 10 : 6, 6), 0, -0.02, 0), kote ? kc : cloth, { reg: kote && T >= 1 ? 'kote' : 'cloth', c2: 0x2e3236, mk2: MK.iron }));
  if (kote && part !== 'hand') {
    // 11/8 上げた腕がのっぺりした棒：足軽の二の腕は無地の布の筒だけだった。篠籠手（東京藝術大学大学美術館ほか。docs/kacchu_ref_1108.md）の二の腕は、
    //   布に鎖を編み、外に小さな筏の板。足軽も鎖の布（'kote'）にし、下の筏の板二枚を骨の入った人（part 'upper'）にも着せる
    // 11/9 桶狭間の写真（1600×900）で足軽の腕がまだ滑らかな紺の筒：鎖・筏・篠・肘金・手甲が全部、家地の黒紺（o.armor 0x2a2e36）と同じ暗さで、
    //   形があっても色の対比が無く溶けていた。御貸具足の籠手の金物は鉄の錆地（佐竹史料館の三本篠籠手・永青文庫の小篠籠手）なので、
    //   足軽は篠・筏・肘金・手甲・鎖の目を鈍い鉄の色（kI）にし、家地の紺の上に金物の段が見えるように。形の数は同じ（材質も共有のまま）
    const kI = T === 0 ? 0x26282b : 0x3a3e42, kIron = { mk: MK.iron, reg: 'iron' }, chainC = T === 0 ? 0x1c1d1f : 0x2e3236;   /* 11/20 長：足軽は布地（kc）の上に黒い鎖・黒鉄の筏と篠 */
    // 足軽の鎖は、絵の筏の四角（遠くで水玉に見えた）を避け、鎖の目だけの帯（本人の籠手と同じ ru・rv）を貼る。筏は下の鉄の板で出す
    const chainUV = T === 0 ? { reg: 'kote', c2: chainC, mk2: MK.iron, ru: [0, 0.8], rv: [0.46, 0.77] } : { reg: 'kote', c2: chainC, mk2: MK.iron };
    if (part !== 'fore') P_.push(P(limb([0, -0.02, 0], [0, -0.27, 0], 0.058 * b, 0.05 * b, seg), kc, chainUV));
    // 肘金：足軽は丸い鉄の座を肘の外に大きめに（腕を上げた後ろ姿でも肘の丸い金物が見える）
    if ((hi || fullKote) && part !== 'fore') P_.push(P(at(T === 0 ? ball(0.04, 0.036, 0.026, 8, 5) : ball(0.034, 0.03, 0.022, 8, 5), 0, -0.27, -0.034), T === 0 ? kI : plateColor, T === 0 ? kIron : plateFinish));   // 肘金
    // 足軽の御貸具足の籠手：二の腕の外に小さな筏（鉄）を二枚
    if (hi && T === 0 && part !== 'fore') for (const y of [-0.1, -0.18]) P_.push(P(at(arcCyl(0.062 * b, 0.058 * b, 0.06, 3, Math.PI * 0.45, sd * Math.PI / 2), 0, y, 0), kI, kIron));
    // 11/9 足軽の前腕も篠の間は鎖（無地の布の筒に篠三本では、写真で紺の筒に見えた）
    if (part !== 'upper') P_.push(P(limb([0, -0.27, 0], [0, -0.5, 0], 0.05 * b, 0.041 * b, seg), kc, chainUV));
    // 篠（前腕の外側に細い鉄の板）
    // 足軽：家地に三本の篠。遠くは同じ一枚の形に五本の篠の絵を貼る。
    if (part !== 'upper' && T === 0) {
      const th = sd * Math.PI / 2 + Math.PI * 0.12 * sd;
      if (hi) for (const da of [-0.65, 0, 0.65]) {
        const a = th + da;
        // 篠：幅 1.4cm・厚み 6mm では 4m 先で一画素に満たず消えた。幅 2cm・厚み 9mm の鉄の板に
        P_.push(P(at(new BoxG41(0.02, 0.19, 0.009), Math.sin(a) * 0.053 * b, -0.385, Math.cos(a) * 0.053 * b, 0, a), kI, kIron));
      } else P_.push(P(at(arcCyl(0.056 * b, 0.047 * b, 0.2, 2, Math.PI * 0.95, th), 0, -0.385, 0), kc, { reg: 'shino', c2: kI, mk2: MK.iron }));
    } else if (part !== 'upper') for (const a of hi || fullKote ? [-0.45, 0, 0.45] : [0]) {
      const th = sd * Math.PI / 2 + a + Math.PI * 0.15 * sd;
      P_.push(P(at(new BoxG41(0.013, 0.2, 0.006), Math.sin(th) * 0.048 * b, -0.385, Math.cos(th) * 0.048 * b, 0, th, 0), plateColor, plateFinish));
    }
    if (part !== 'upper') P_.push(P(at(new CylinderG41(0.042 * b, 0.042 * b, 0.02, seg), 0, -0.5, 0), o.detail85 ? 0x2e3236 : 0x3a342c, o.detail85 ? { mk: MK.iron, reg: 'iron' } : { reg: 'cord' }));
  } else if (!part) {
    // 袖を肘までたくし上げ、前腕は素肌。手首に布を巻く
    P_.push(P(limb([0, -0.02, 0], [0, -0.26, 0], 0.062 * b, 0.056 * b, seg, true), cloth, { reg: 'cloth' }));   // 袖は中ほどで膨らむ（真っ直ぐな筒は木の人形の腕に見えた）
    P_.push(P(at(new TorusG41(0.055 * b, 0.012, 5, seg), 0, -0.265, 0, Math.PI / 2), cloth, { reg: 'cloth' }));
    P_.push(P(limb([0, -0.27, 0], [0, -0.5, 0], 0.045 * b, 0.034 * b, seg, hi), skin, { mk: MK.skin, reg: 'skin' }));
    P_.push(P(at(new CylinderG41(0.038 * b, 0.038 * b, 0.03, seg), 0, -0.49, 0), 0x8a8270, { reg: 'cloth' }));
  }
  if (part === 'hand') {
    // 10/31 見直し：平らな箱の手甲は、握った手の上に浮く茶色の板に見えた。手の甲の丸みに沿う薄い反りの板に
    // 11/9 足軽の手甲は鉄（家地の黒紺の漆では籠手の筒と同じ色で溶けた）
    if (kote) P_.push(P(at(new CylinderG41(0.032 * b, 0.032 * b, 0.048, 6, 1, true, Math.PI - 0.85, 1.7), 0, -0.54, 0.004, 0.1), T >= 2 ? handArmor : T === 0 ? 0x3a3e42 : 0x2e3236, { mk: T >= 2 ? MK.lac : MK.iron, reg: T === 0 ? 'iron' : 'lacq' }));
  } else if (part) { /* 籠手だけ */ } else if (hi) {
    // 手：握った拳（掌・指の列と節・親指）。籠手なら甲に手甲
    const hx = 0;
    P_.push(P(at(ball(0.035 * b, 0.044, 0.027, 8, 6), hx, -0.545, 0), skin, { mk: MK.skin, reg: 'skin' }));
    const fr = new CylinderG41(0.018, 0.018, 0.066 * b, 8); fr.rotateZ(Math.PI / 2);
    P_.push(P(at(fr, hx, -0.578, 0.014), skin, { mk: MK.skin, reg: 'skin' }));
    for (let i = 0; i < 4; i++) P_.push(P(at(ball(0.0105, 0.011, 0.011, 6, 4), hx + (i - 1.5) * 0.017 * b, -0.565, 0.028), skin, { mk: MK.skin, reg: 'skin' }));
    P_.push(P(limb([-sd * 0.028, -0.528, 0.012], [-sd * 0.02, -0.574, 0.032], 0.0115, 0.0095, 6), skin, { mk: MK.skin, reg: 'skin' }));
    if (kote) P_.push(P(at(new BoxG41(0.056 * b, 0.05, 0.007), hx, -0.54, -0.027, 0.1), T >= 2 ? handArmor : T === 0 ? 0x3a3e42 : 0x2e3236, { mk: T >= 2 ? MK.lac : MK.iron, reg: T === 0 ? 'iron' : 'lacq' }));
  } else {
    // 軽い拳も丸い団子にせず、柄を包む掌と親指にする。形と材質は共有。
    P_.push(P(at(new BoxG41(0.061 * b, 0.068, 0.044), 0, -0.551, 0.009, -0.18), skin, { mk: MK.skin, reg: 'skin' }));
    P_.push(P(at(new BoxG41(0.02, 0.045, 0.024), -sd * 0.029, -0.544, 0.028, -0.32, 0, sd * 0.3), skin, { mk: MK.skin, reg: 'skin' }));
  }
  const g = P_.length ? merge(P_) : null;
  geoCache.set(k, g);
  return g;
}

// 腕を狙いの点へ向ける（胴の座標で）。長さが合わなければ少し縮める
const _dn = new THREE.Vector3(0, -1, 0), _v = new THREE.Vector3();
const _rDir = new THREE.Vector3(), _rBend = new THREE.Vector3(), _rElbow = new THREE.Vector3(), _rQ = new THREE.Quaternion();
const _rBit = new THREE.Vector3(), _rGrip = new THREE.Vector3(), _rFoot = new THREE.Vector3();
function riderTack(u, w) {
  const H = u.horse && u.horse.userData.horse;
  if (!H || !u.riderModel.reins.visible) return;
  const pos = u.riderModel.reins.geometry.attributes.position;
  let n = 0;
  for (let side = 0; side < 2; side++) {
    const sd = side ? -1 : 1;
    // 銜は首と一緒に動く。鞍の揺れを引いて、乗り手の入れ物の座標へ。
    if (H.bitN) _rBit.set(sd * H.bitN.x, H.bitN.y, H.bitN.z); else _rBit.set(sd * 0.08, 0.47, 0.73);
    _rBit.applyEuler(H.neck.rotation).add(H.neck.position).multiplyScalar(HORSE_K);
    _rBit.y -= H.body.position.y * HORSE_K;
    _rBit.applyAxisAngle(_rAxis, -H.body.rotation.x);
    if (!u.isPlayer) _rBit.applyMatrix4(RIDE.unfit);
    _rGrip.set(w === 'none' && !side ? 0.12 : -0.12, 1.02, 0.36).applyEuler(u.body.rotation).add(u.body.position);
    for (let seg = 0; seg < 4; seg++) for (let end = 0; end < 2; end++) {
      const k = (seg + end) / 4;
      pos.setXYZ(n++, _rBit.x + (_rGrip.x - _rBit.x) * k, _rBit.y + (_rGrip.y - _rBit.y) * k - Math.sin(k * Math.PI) * 0.04, _rBit.z + (_rGrip.z - _rBit.z) * k);
    }
    const leg = side ? u.legR : u.legL, shin = side ? u.shinR : u.shinL;
    if (shin) {
      _rFoot.set(0, -0.23, -0.07).applyEuler(shin.rotation).add(shin.position).applyEuler(leg.rotation).add(leg.position);
      pos.setXYZ(16 + side * 2, sd * 0.2, 1.34, 0.03);
      pos.setXYZ(17 + side * 2, _rFoot.x, _rFoot.y, _rFoot.z);
    }
  }
  pos.needsUpdate = true;
}
const _rAxis = new THREE.Vector3(1, 0, 0);
function aimArm(arm, tx, ty, tz) {
  const fore = arm.userData.riderFore;
  if (fore) {
    // 肩・肘・拳の二節。腕全体を縮めず、肘を体の外・下へ折る。
    _rDir.set(tx - arm.position.x, ty - arm.position.y, tz - arm.position.z);
    const d = Math.max(0.06, Math.min(0.53, _rDir.length())); _rDir.normalize();
    _rBend.set(arm.position.x > 0 ? 0.6 : -0.6, -1, -0.15);
    _rBend.addScaledVector(_rDir, -_rBend.dot(_rDir)).normalize();
    const along = (0.27 * 0.27 - 0.28 * 0.28 + d * d) / (2 * d);
    _rElbow.copy(_rDir).multiplyScalar(along).addScaledVector(_rBend, Math.sqrt(Math.max(0, 0.27 * 0.27 - along * along)));
    _v.copy(_rElbow).normalize(); arm.quaternion.setFromUnitVectors(_dn, _v); arm.scale.y = 1;
    _v.copy(_rDir).multiplyScalar(d).sub(_rElbow).normalize();
    _rQ.setFromUnitVectors(_dn, _v); fore.quaternion.copy(arm.quaternion).invert().multiply(_rQ);
    const sleeve = arm.userData.riderSleeve;
    if (sleeve) sleeve.quaternion.identity().slerp(arm.quaternion, 0.4);
    return;
  }
  _v.set(tx - arm.position.x, ty - arm.position.y, tz - arm.position.z);
  const d = _v.length() || 1;
  arm.quaternion.setFromUnitVectors(_dn, _v.multiplyScalar(1 / d));
  arm.scale.y = Math.max(0.62, Math.min(1.05, d / 0.55));
}

// 腕の構え：右手は武器の握り、左手は柄の先（槍・鉄砲）か柄頭（刀）へ
export function poseArms(u, t = 0) {
  if (!u.armR) return;
  const h = u.hand, by = u.body.position.y;
  const rx = h.rotation.x, ry = h.rotation.y;
  const dx = Math.sin(ry) * Math.cos(rx), dy = -Math.sin(rx), dz = Math.cos(ry) * Math.cos(rx);
  const hx = h.position.x, hy = h.position.y - by, hz = h.position.z;
  const w = u.wpnKind || u.lookWeapon;
  if (u.riderModel) {
    const H = u.horse && u.horse.userData.horse, on = !!u.mounted && !(H && H.real && H.real.on);
    // 馬の胴にも舌長鐙がある。馬を伴わない見本だけ脛の鐙を出す。
    for (const iron of u.riderModel.irons) iron.visible = on && !H;
    // 11/21 K590②（cloud-32・乱戦の描く回数）：手綱は一人一本の線で、一騎ごとに一回描いていた（オンラインの乱戦で一コマ 67回）。
    //   一画素の細い線なので三十 m より先ではほぼ見えない。本人と三十 m 内の騎馬だけ描く（近くの見た目は変えない）
    u.riderModel.reins.visible = on && u.alive !== false && (u.isPlayer || !(u.camD > 30));
  }
  if (u.mounted && w !== 'bow') {
    // 刀も槍も右手で握り、左手は必ず手綱。手ぶらなら両手で握る。
    aimArm(u.armR, w === 'none' ? 0.12 : hx, w === 'none' ? 1.02 : hy, w === 'none' ? 0.36 : hz);
    aimArm(u.armL, -0.12, 1.02, 0.36);
  } else if (u.look?.standard && w === 'none') {
    aimArm(u.armR, hx, hy, hz);
    aimArm(u.armL, -0.31, 0.86, 0.1 + Math.sin(t) * 0.22 * Math.min(1, u.moving || 0));
  } else if (w === 'bow') {
    // 弓は左手で押し出し、右手は弦を引く（引いた弦の所 u.bowR）
    aimArm(u.armL, hx, hy, hz);
    if (u.bowR) aimArm(u.armR, u.bowR.x, u.bowR.y - by, u.bowR.z);
    else aimArm(u.armR, 0.12, 1.28, u.atk ? -0.05 : 0.1);
  } else if (u.lh) {
    // 鉄砲の込め直し：右手で筒を支え、左手は筒先・火皿へ
    aimArm(u.armR, hx, hy, hz);
    aimArm(u.armL, u.lh[0], u.lh[1] - by, u.lh[2]);
  } else if ((w === 'spear' || w === 'gun') && rx < -0.4 &&
      !(w === 'gun' && (u.gunPh === 'aim' || u.gunPh === 'fire')) &&
      !(w === 'spear' && (u.spearSupport || u.contactBrace > 0.1 || u.atk || u.swing || u.guard || u.guarding > 0 || u.guardFlash > 0))) {
    // 上向きに狙う筒や反動中の筒は担がず、下の両手持ちで支える。
    // 槍の突き・受け・後列支えも両手持ちを保つ。
    // 担いで歩くときは右手だけで持ち、左手は振る
    aimArm(u.armR, hx, hy, hz);
    const sw = Math.sin(t) * 0.22 * Math.min(1, u.moving || 0);
    aimArm(u.armL, -0.31, 0.86, 0.1 + sw);
  } else if (w === 'spear' || w === 'gun' || w === 'sword') {
    aimArm(u.armR, hx, hy, hz);
    const k = w === 'sword' ? -0.13 : w === 'gun' ? 0.36 : 0.38;
    aimArm(u.armL, hx + dx * k - 0.06, hy + dy * k, hz + dz * k);
  } else {
    // 手ぶら：歩けば腕を振る
    const sw = Math.sin(t) * 0.25 * Math.min(1, u.moving || 0);
    aimArm(u.armR, 0.31, 0.86, 0.12 + sw);
    aimArm(u.armL, -0.31, 0.86, 0.12 - sw);
  }
  if (u.mounted && u.riderModel) riderTack(u, w);
}

// ---------------- 武器 ----------------
// どの武器も右手の握り（u.hand の原点）から前（+z）へ伸びる
// 本物の武器の形（tools/weapons.mjs で軽くした物。src/asset_weapons.js。どれも CC BY 4.0、docs/CREDITS.md）：
//   火縄銃 stalkerlis180「Tanegasima」・槍の穂と石突 SublimeHurdle_1542「Yari」・打刀 Bermu「Katana Japanese sword」
//   絵は持たず、頂点の色と素材で兵の材質（MAT）に乗せる（まとめて描ける）。近い兵と自分だけこの形、遠い兵は下の自前の形
const REALW = {};
// 見比べる時：?oldwpn（または window.__oldwpn = true を戦の前に）で、今までの自前の形だけにする
const realOn = () => !!WEAPONS && (typeof location === 'undefined' || !((typeof window !== 'undefined' && window.__oldwpn) || /[?&]oldwpn\b/.test(location.search)));
function realWeapon(key, dirt = 0.25) {
  if (REALW[key]) return REALW[key];
  const D = WEAPONS[key];
  const u8 = (s) => { if (s instanceof Uint8Array) return s; const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
  const pos = new Float32Array(u8(D.P).buffer), nor = new Float32Array(u8(D.N).buffer), C = u8(D.C), K = u8(D.K), I = new Uint16Array(u8(D.I).buffer);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  // 素材の座標が拵えの寸法から外れていたら、実寸の共通形へ戻す。
  // 読み込み時の一度だけ調べ、巨大な白い刃や金具を戦場へ出さない。
  g.computeBoundingBox();
  const b = g.boundingBox;
  if ((key === 'sword' || key === 'gun') &&
      (!Number.isFinite(b.min.x + b.min.y + b.min.z + b.max.x + b.max.y + b.max.z) ||
       b.max.x - b.min.x > (key === 'sword' ? 0.18 : 0.35) ||
       b.max.y - b.min.y > (key === 'sword' ? 0.22 : 0.45) ||
       b.max.z > (key === 'sword' ? 1.05 : 1.3) || b.min.z < -0.5)) {
    g.dispose();
    return REALW[key] = key === 'sword' ? swordGeometry() : gunGeometry();
  }
  P(g, 0xffffff, {});
  const col = g.attributes.color, c2 = g.attributes.col2, mtl = g.attributes.mtl, c = new THREE.Color();
  for (let i = 0; i < K.length; i++) {
    c.setRGB(C[i * 3] / 255, C[i * 3 + 1] / 255, C[i * 3 + 2] / 255, THREE.SRGBColorSpace);
    col.setXYZ(i, c.r, c.g, c.b); c2.setXYZ(i, c.r, c.g, c.b);
    mtl.setX(i, K[i] * 9 + dirt * 0.9);
  }
  g.computeBoundingSphere();
  REALW[key] = g;
  return g;
}
// 槍の穂・石突：本物の形（長さ 1・幅 ±1 にそろえてある）を、拵えの寸法へ伸ばして置く
function realSpearPart(key, sx, sy, sz, z) {
  const g = realWeapon(key, 0.3).clone();
  // 穂は長さ一・幅と厚みは±一、石突は後端から根元までの一に収める。
  // 元素材の余白や倍率を引き継がず、同じ金具の形を全兵で共有する。
  g.computeBoundingBox();
  const b = g.boundingBox;
  const dx = Math.max(0.0001, b.max.x - b.min.x), dy = Math.max(0.0001, b.max.y - b.min.y);
  const dz = Math.max(0.0001, b.max.z - b.min.z);
  g.translate(-(b.min.x + b.max.x) * 0.5, -(b.min.y + b.max.y) * 0.5, key === 'yariButt' ? -b.max.z : -b.min.z);
  g.scale(2 / dx, 2 / dy, 1 / dz);
  g.scale(sx, sy, sz); g.translate(0, 0, z); g.computeVertexNormals();
  // 11/29 iMac 見た目の続き：石突の元の絵の色が明るい鋼で、足元に白い点が並んで見えた（本の石突は黒い鉄の尻金）。暗い鉄の色にそろえる
  if (key === 'yariButt') { const c = new THREE.Color(0x34383b); for (const nm of ['color', 'col2']) { const at2 = g.attributes[nm]; if (at2) for (let i = 0; i < at2.count; i++) at2.setXYZ(i, c.r, c.g, c.b); } }
  return g;
}
// 断面（反時計回りの多角形）を z に沿って押し出す。path(v) → [z, y, 横の倍率, 縦の倍率]
function loft(pts, nv, path) {
  const n = pts.length;
  return surf(n, nv, (u, v) => { const q = pts[Math.round(u * n) % n], [z, y, sx, sy] = path(v); return [q[0] * sx, y + q[1] * sy, z]; });
}
const DIA = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const TRI = [[1, -0.5], [0, 1], [-1, -0.5]];
const OCT = Array.from({ length: 8 }, (_, i) => [Math.cos((i + 0.5) * Math.PI / 4), Math.sin((i + 0.5) * Math.PI / 4)]);
// 打刀の断面：下が刃、上が峰。鎬が張る
const KATANA = [[0, -1], [1, 0.25], [0.78, 0.92], [0, 1], [-0.78, 0.92], [-1, 0.25]];

// 槍の拵え：L 全長、grip 石突から右手まで、ho 穂の形、hoL 穂の長さ、r 柄の太さ、bend しなりやすさ
export const SPEARS = {
  su: { L: 2.9, grip: 0.95, ho: 'sankaku', hoL: 0.2, r: 0.016, bend: 0.45 },       // 素槍（一間半ほど）：侍・騎馬・本人
  omi: { L: 3.2, grip: 1.0, ho: 'omi', hoL: 0.48, r: 0.018, bend: 0.4 },           // 大身槍：穂が一尺半
  naga: { L: 4.5, grip: 1.35, ho: 'sankaku', hoL: 0.18, r: 0.017, bend: 0.8 },     // 長柄（二間半）：本人の長柄
  // 名古屋刀剣博物館「槍が描かれた浮世絵」の利家の伝承（現物は伝わらない）。寸法は既存の三間半に揃える。
  // https://www.meihaku.jp/ukiyoe-basic/yari-ukiyoe/
  mataza: { L: 6.3, grip: 1.9, ho: 'sankaku', hoL: 0.16, r: 0.02, bend: 1.15, shaft: 0xa52b1c }, // 利家の朱柄
  // 12/14 kaito「本多忠勝の…槍がめっちゃ長いんだよ」：蜻蛉切は穂 一尺四寸余（43.7cm）の笹穂、柄は伝え二丈（約6m）。前の全長 4.0m は武将の素槍と見分けが付かなかった。
  //   全長 6.5m（穂 0.44＋柄約 6.06m）・足軽の三間半（6.3m）より長く。握りは長柄と同じ割合（石突から 1.95m）・しなりも長柄並み
  tonbo: { L: 6.5, grip: 1.95, ho: 'omi', hoL: 0.44, r: 0.021, bend: 1.15 },      // 蜻蛉切（本多忠勝）
  jumonji: { L: 3.0, grip: 0.95, ho: 'jumonji', hoL: 0.26, r: 0.017, bend: 0.42 },  // 十文字槍：穂の根元の両脇に鎌刃
  nagae: { L: 5.4, grip: 1.6, ho: 'sankaku', hoL: 0.16, r: 0.019, bend: 1 },       // 足軽の長柄（三間）
  nagae35: { L: 6.3, grip: 1.9, ho: 'sankaku', hoL: 0.16, r: 0.02, bend: 1.15 },   // 織田の長柄（三間半）
  // 11/17 クラウド kaito2（足軽の装備の考証）：上杉・北条の長柄は二間半（約4.5m）とされる（docs/arms-data.md の4・docs/books/sengoku_no_guntai.md）
  nagae25: { L: 4.5, grip: 1.35, ho: 'sankaku', hoL: 0.16, r: 0.018, bend: 0.85 },  // 上杉・北条の長柄（二間半）
  // 利家の愛槍は現存しない。三間半の朱柄という伝承を、既存の長柄と同じ作りで補う。
  // 名古屋刀剣博物館「槍が描かれた浮世絵」 https://www.meihaku.jp/ukiyoe-basic/yari-ukiyoe/
  maeda_shu: { L: 6.3, grip: 1.9, ho: 'sankaku', hoL: 0.16, r: 0.02, bend: 1.15, shaft: 0x9e2a1e },
};
export function spearSpec(v, extra = 0) {
  if (SPEARS[v]) return SPEARS[v];
  const L = 4.2 + extra;
  return { L, grip: L * 0.3, ho: 'sankaku', hoL: 0.17, r: 0.018, bend: L / 5.4 };
}
// 槍：柄は三つに分け、節で曲げてしなりを出す（近くの兵だけ。遠くは一つの形）
function spearGeometry(sp) {
  const k = 'spear|' + sp.L + '|' + sp.ho + '|' + (sp.shaft ?? '') + (realOn() ? '' : '|old');
  if (geoCache.has(k)) return geoCache.get(k);
  DIRT = 0.3;
  const { L, grip, hoL, r } = sp;
  const z0 = -grip, zt = L - grip, zh = zt - hoL;
  const j1 = 0.42, j2 = j1 + (zh - 0.5 - j1) * 0.5;
  const sec = [[], [], []];
  // far：遠くの一つの形（full）だけに入れる自前の穂・石突。near：近くの節の形（s0・s2。しなる距離の兵と自分）に入れる本物の穂・石突
  const far = [], near = [[], [], []], RO = realOn();
  const two = (i, proc, real) => { if (RO) { far.push(proc); near[i].push(real()); } else sec[i].push(proc); };
  const rad = (z) => r * (1.1 - 0.25 * (z - z0) / (zh - z0));   // 元が太く、先が細い
  // 朱柄の指定も形のキャッシュへ含め、足軽の同じ長さの槍へ色を持ち越さない。
  // 柄は 10月初めの黒漆（kaito 11/3 old_good「黒い長柄の槍」。2fde947c1 の色）。朱柄だけは指定色を保つ。
  const shaftColor = sp.shaft ?? (RO ? 0x2c0a0a : 0x2a1c12);
  const shaft = (i, a, b) => sec[i].push(P(at(new CylinderG41(rad(b), rad(a), b - a, 7, 1, true), 0, 0, (a + b) / 2, Math.PI / 2), shaftColor, { mk: MK.lac, reg: 'wood', swap: true }));
  shaft(0, z0 + 0.06, j1); shaft(1, j1, j2); shaft(2, j2, zh - 0.38);
  // 石突（鉄の尻金）
  two(0, P(at(new CylinderG41(rad(z0) + 0.002, rad(z0) * 0.75, 0.08, 7), 0, 0, z0 + 0.04, Math.PI / 2), 0x3a3e42, { mk: MK.iron, reg: 'iron' }),
    () => realSpearPart('yariButt', rad(z0) + 0.003, rad(z0) + 0.003, 0.07, z0 + 0.07));
  // 千段巻（穂の下を糸で巻いて漆で固める）と、口金
  sec[2].push(P(at(new CylinderG41(rad(zh) + 0.0025, rad(zh) + 0.003, 0.28, 7), 0, 0, zh - 0.25, Math.PI / 2), 0x1d1a16, { reg: 'cord', swap: true }));
  sec[2].push(P(at(new CylinderG41(rad(zh) + 0.001, rad(zh) + 0.0035, 0.1, 8), 0, 0, zh - 0.06, Math.PI / 2), 0x3a3e42, { mk: MK.iron, reg: 'iron' }));
  // yuusen 見た目の続き（11/29 iMac・図解 武器と甲冑「鑓の作り」）：穂の根元の金具の少し下に、持ち主を示す赤い布の印を結ぶ。
  //   前は黒い柄だけで、槍の林が黒一色の棒に見えた。結び目の輪と、柄に沿って垂れる短い布一枚（朱柄の槍は付けない）
  if (sp.shaft == null) {
    const rk = rad(zh - 0.44), RED = 0x8e2216;
    sec[2].push(P(at(new CylinderG41(rk + 0.0035, rk + 0.0035, 0.035, 7), 0, 0, zh - 0.44, Math.PI / 2), RED, { mk: MK.cloth }));
    const tag = new BoxG41(0.003, 0.034, 0.16); tag.rotateZ(0.5); tag.translate(rk + 0.004, 0.003, zh - 0.53);
    sec[2].push(P(tag, RED, { mk: MK.cloth }));
  }
  // 塩首（穂の根元の細い首）
  sec[2].push(P(at(new CylinderG41(0.0055, 0.009, 0.035, 6), 0, 0, zh - 0.0, Math.PI / 2), 0x55595c, { mk: MK.iron }));
  if (sp.ho === 'jumonji') {
    // 十文字：まっすぐな両刃の穂と、根元から左右へ張り出して先が前へ反る鎌刃（上から見て十の字）
    sec[2].push(P(loft(DIA, 10, (v) => { const w = 0.014 * (v < 0.1 ? 0.75 + v * 2.5 : 1 - v * 0.25) * Math.min(1, (1 - v) / 0.25); return [zh + 0.015 + v * hoL, 0, w, 0.0055 * Math.min(1, (1 - v) / 0.25 + 0.2)]; }), 0xb6babc, { mk: MK.iron, reg: 'iron' }));
    const z0k = zh + 0.035;
    for (const sd of [-1, 1]) {
      // 腕：根元は太く、先へ細る。平たい菱の断面
      const arm = new CylinderG41(0.004, 0.015, 0.1, 4);
      arm.scale(0.35, 1, 1); arm.rotateZ(-sd * Math.PI / 2); arm.rotateY(-sd * 0.22);
      arm.translate(sd * 0.05 * Math.cos(0.22), 0, z0k + 0.05 * Math.sin(0.22));
      sec[2].push(P(arm, 0xb0b4b6, { mk: MK.iron, reg: 'iron' }));
      // 先：前へ曲がる小さな切っ先（引っかける所）
      const ex = sd * 0.1 * Math.cos(0.22), ez = z0k + 0.1 * Math.sin(0.22);
      const hook = new CylinderG41(0.0008, 0.0036, 0.05, 4);
      hook.scale(1, 1, 0.45); hook.rotateX(Math.PI / 2); hook.rotateY(-sd * 0.35);
      hook.translate(ex + sd * 0.008, 0, ez + 0.022);
      sec[2].push(P(hook, 0xb8bcbe, { mk: MK.iron, reg: 'iron' }));
    }
  } else if (sp.ho === 'omi') {
    // 大身：長い両刃の穂。鎬で菱の断面、先で細る
    two(2, P(loft(DIA, 12, (v) => { const w = 0.019 * (v < 0.08 ? 0.7 + v * 3.7 : 1 - v * 0.2) * Math.min(1, (1 - v) / 0.22); return [zh + 0.015 + v * hoL, 0, w, 0.006 * (1 - v * 0.5) * Math.min(1, (1 - v) / 0.22 + 0.2)]; }), 0xb8bcbe, { mk: MK.iron, reg: 'iron' }),
      () => realSpearPart('yariHead', 0.019, 0.0065, hoL, zh + 0.012));
  } else {
    // 平三角：三角の断面の穂
    two(2, P(loft(TRI, 6, (v) => { const w = 0.015 * Math.min(0.65 + v * 4, (1 - v) * 1.2); return [zh + 0.015 + v * hoL, 0, w, 0.0065 * Math.min(1, (1 - v) * 1.3)]; }), 0xb0b4b6, { mk: MK.iron, reg: 'iron' }),
      () => realSpearPart('yariHead', 0.014, 0.0065, hoL, zh + 0.012));
  }
  const full = merge([...sec.flat().map((g) => g.clone()), ...far]);
  const s0 = merge([...sec[0], ...near[0]]), s1 = merge(sec[1]), s2 = merge([...sec[2], ...near[2]]);
  s1.translate(0, 0, -j1); s2.translate(0, 0, -j2);
  const out = { full, s0, s1, s2, j1, j2, tip: zt, butt: z0, sp };
  geoCache.set(k, out);
  return out;
}
// 打刀：刃長二尺三寸（70cm）ほど。反り・鎺・鍔・柄巻（菱の窓から鮫皮）・柄頭
function swordGeometry(extra = 0, mount) {
  const odachi = extra > 0;
  const aikuchi = mount === 'kenshin_aikuchi';
  const k = (odachi ? 'w-odachi|' + extra : 'w-katana') + (aikuchi ? '|謙信合口' : '');
  if (geoCache.has(k)) return geoCache.get(k);
  DIRT = 0.25;
  const parts = [];
  // 大太刀も一度だけ形を作り、同じ得物の武将どうしで共有する。
  const Lb = 0.7 + extra, zb = 0.1, sori = odachi ? 0.034 : 0.07;
  const bl = P(loft(KATANA, 26, (v) => {
    const w = (odachi ? 0.025 : 0.0155) - 0.0045 * v, tip = v > 0.93 ? Math.sqrt(Math.max(0, (1 - v) / 0.07)) : 1;
    return [zb + v * Lb, sori * v * v + w * (1 - tip), 0.0036 * (1 - 0.35 * v) * Math.max(0.15, tip), w * tip];
  }), 0xc6cacc, { mk: MK.iron, reg: 'iron' });
  // 刃文と地鉄：刃先は焼きが入って白く光り、鎬へ向かって暗い地鉄へ移る。峰と鎬地は黒みの強い鉄（一色の板に見せない）
  {
    const col = bl.attributes.color, n = KATANA.length;
    const HA = new THREE.Color(0xeef0f0), SHI = new THREE.Color(0xa4a9ac), JI = new THREE.Color(0x7c8286);
    for (let i = 0; i < col.count; i++) { const q = (i % (n + 1)) % n, c = q === 0 ? HA : q === 1 || q === n - 1 ? SHI : JI; col.setXYZ(i, c.r, c.g, c.b); }
  }
  parts.push(bl);
  // 鎺（はばき）と切羽
  parts.push(P(at(new BoxG41(0.0095, 0.034, 0.032), 0, 0.001, 0.085), 0xb08a3a, { mk: MK.gold }));
  parts.push(P(at(new BoxG41(0.012, 0.036, 0.004), 0, 0.001, 0.068), 0xa8893f, { mk: MK.gold }));
  // 謙信の伝来拵を参考にする時だけ鍔を付けない。刃と握る位置は共通。
  if (!aikuchi) {
    // 鍔：少し縦長の丸い鉄鍔
    const tb = new CylinderG41(0.037, 0.037, 0.006, 18); tb.scale(0.88, 1, 1);
    parts.push(P(at(tb, 0, 0.002, 0.063, Math.PI / 2), 0x2a2622, { mk: MK.iron, reg: 'iron' }));
  }
  // 柄：楕円の断面。柄糸を菱に巻き、窓から白い鮫皮がのぞく
  const grip = odachi ? 0.65 : 0.25;
  const ts = new CylinderG41(0.0132, 0.0148, grip, 10); ts.scale(1, 1, 1.28);
  parts.push(P(at(ts, 0, 0, 0.062 - grip / 2, Math.PI / 2), aikuchi ? 0x202c40 : 0x1d1a18, { reg: 'cord', swap: true }));
  if (!aikuchi) for (const sd of [-1, 1]) for (let i = 0; i < (odachi ? 19 : 7); i++) parts.push(P(at(new BoxG41(0.002, 0.0105, 0.0105), sd * 0.0126, 0, 0.04 - i * 0.034, Math.PI / 4), 0xd8d2c0, {}));
  // 藍韋平巻は白い菱窓を開けず、巻き目を柄へ結合する。作成後の形は共有する。
  if (aikuchi) for (let i = 0; i < 9; i++) {
    const band = new CylinderG41(0.0136, 0.0152, 0.006, 10, 1, true);
    band.scale(1, 1, 1.28);
    parts.push(P(at(band, 0, 0, 0.047 - i * 0.026, Math.PI / 2), 0x29374c, { reg: 'cord' }));
  }
  // 目貫（金の飾り）と柄頭
  parts.push(P(at(ball(0.004, 0.007, 0.014, 6, 4), 0.014, 0.002, -0.03), 0xc9a24a, { mk: MK.gold }));
  parts.push(P(at(ball(0.004, 0.007, 0.014, 6, 4), -0.014, 0.002, aikuchi ? -0.03 : -0.09), 0xc9a24a, { mk: MK.gold }));
  const kz = new CylinderG41(0.0145, 0.016, 0.022, 10); kz.scale(1, 1, 1.28);
  parts.push(P(at(kz, 0, 0, 0.052 - grip, Math.PI / 2), 0x2a2622, { mk: MK.iron }));
  const g = merge(parts);
  geoCache.set(k, g);
  return g;
}
// 火縄銃：八角の長い筒、筒先近くまでの台木、頬に当てる短い台尻、真鍮のからくり（火挟み・火皿・火蓋）、
// 引き金、目当て、下に込め矢（別の形。込め直しで抜いて使う）、火挟みから下がる火縄
const GUN_MUZ = 1.02, GUN_BORE = 0.034;
// 込め矢を納める所（台木の中の溝。本物の鉄砲の込め矢と同じ高さ）[y, z]
const GUN_RAM = [0.013, 0.12];
function gunGeometry() {
  const k = 'w-gun';
  if (geoCache.has(k)) return geoCache.get(k);
  DIRT = 0.3;
  const parts = [], zm = GUN_MUZ, yb = GUN_BORE;
  parts.push(P(loft(OCT, 14, (v) => { const r = 0.0175 - 0.0045 * v + (v > 0.96 ? 0.0022 : 0); return [0.0 + v * zm, yb, r, r]; }), 0x2a2622, { mk: MK.iron, reg: 'iron' }));
  parts.push(P(at(new THREE.CircleGeometry(0.0072, 8), 0, yb, zm - 0.003), 0x060606, { mk: MK.iron }));
  // 目当て（先と元）
  parts.push(P(at(new BoxG41(0.004, 0.009, 0.012), 0, yb + 0.018, zm - 0.03), 0x2a2622, { mk: MK.iron }));
  parts.push(P(at(new BoxG41(0.01, 0.012, 0.006), 0, yb + 0.021, 0.3), 0x2a2622, { mk: MK.iron }));
  // 台木（筒先の手前まで）
  // 台木は樫に漆を掛けた濃い赤茶（明るい橙の板にしない）。木目は筒に沿って流れる
  const st = new BoxG41(0.036, 0.032, zm - 0.1, 1, 1, 4); st.translate(0, 0.008, (zm - 0.1) / 2 - 0.03);
  parts.push(P(st, 0x3e2416, { mk: MK.lac, reg: 'wood', swap: true }));
  // 台尻：頬付けの短い床。少し下へ曲がる。手の脂と擦れで少し黒ずむ
  parts.push(P(at(new BoxG41(0.044, 0.07, 0.34), 0, -0.018, -0.2, -0.16), 0x331d10, { mk: MK.lac, reg: 'wood', swap: true }));
  // 真鍮の帯（筒と台をとめる）
  for (const z of [0.2, 0.52, 0.82]) parts.push(P(at(new BoxG41(0.04, 0.05, 0.01), 0, 0.02, z), 0xa8893f, { mk: MK.gold }));
  // からくり：右の地板・火挟み・火皿・火蓋・引き金
  parts.push(P(at(new BoxG41(0.004, 0.028, 0.13), 0.02, 0.01, -0.02), 0xa8893f, { mk: MK.gold }));
  parts.push(P(limb([0.026, 0.018, -0.05], [0.03, 0.06, -0.012], 0.0035, 0.0035, 5), 0xb09040, { mk: MK.gold }));
  parts.push(P(limb([0.03, 0.06, -0.012], [0.028, 0.05, 0.03], 0.0035, 0.003, 5), 0xb09040, { mk: MK.gold }));
  parts.push(P(at(new BoxG41(0.014, 0.006, 0.022), 0.024, yb - 0.004, 0.045), 0xa8893f, { mk: MK.gold }));
  parts.push(P(at(new BoxG41(0.016, 0.0025, 0.024), 0.026, yb + 0.0015, 0.045, 0, 0, -0.25), 0xb09a50, { mk: MK.gold }));
  parts.push(P(limb([0, -0.008, -0.03], [0, -0.04, -0.05], 0.0035, 0.003, 4), 0x3a3e42, { mk: MK.iron }));
  // 火縄：火挟みから右の脇へ輪になって垂れる
  const cord = new THREE.CatmullRomCurve3([[0.028, 0.05, 0.034], [0.036, 0.03, -0.02], [0.05, -0.04, -0.08], [0.045, -0.13, -0.04], [0.035, -0.09, 0.06], [0.03, -0.02, 0.1]].map((p) => new THREE.Vector3(...p)));
  parts.push(P(new THREE.TubeGeometry(cord, 16, 0.0035, 4), 0x6a5a40, { reg: 'cord' }));
  const g = merge(parts);
  geoCache.set(k, g);
  return g;
}
function ramGeometry() {
  const k = 'w-ram';
  if (geoCache.has(k)) return geoCache.get(k);
  const g = merge([P(at(new CylinderG41(0.0042, 0.0042, 0.9, 5), 0, 0, 0.45, Math.PI / 2), 0x6a4a30, { mk: MK.wood }), P(at(new CylinderG41(0.006, 0.006, 0.02, 6), 0, 0, 0.9, Math.PI / 2), 0xa8893f, { mk: MK.gold })]);
  geoCache.set(k, g);
  return g;
}
// 弾込めの小道具。全員で形と材質を使い回す。火薬入れの口は上向き。
function gunLoadGeometry(ball) {
  const k = ball ? 'w-load-ball' : 'w-load-powder';
  if (geoCache.has(k)) return geoCache.get(k);
  const g = ball
    ? merge([P(new SphereG41(0.008, 6, 4), 0x79736a, { mk: MK.iron })])
    : merge([P(new SphereG41(0.035, 6, 4), 0x65432b, { mk: MK.wood }), P(at(new CylinderG41(0.007, 0.011, 0.04, 5), 0, 0.045, 0), 0xa8893f, { mk: MK.gold })]);
  geoCache.set(k, g);
  return g;
}
// 和弓：七尺三寸（2.2m）、握りは下から三分の一。draw（0..1）で引いた形（弓の先が射手の方へ寄る）
const BOW_B = -0.74, BOW_T = 1.46;
function bowGeometry(draw = 0) {
  const k = 'w-bow' + draw;
  if (geoCache.has(k)) return geoCache.get(k);
  DIRT = 0.25;
  const parts = [];
  const pts = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20, y0 = BOW_B + t * (BOW_T - BOW_B), kk = (y0 - 0.36) / 1.1;
    pts.push(new THREE.Vector3(0, y0 * (1 - 0.05 * draw * kk * kk) + 0.36 * 0.05 * draw * kk * kk, -(0.17 + 0.2 * draw) * kk * kk + 0.02));
  }
  const bowC = new THREE.CatmullRomCurve3(pts);
  parts.push(P(new THREE.TubeGeometry(bowC, 28, 0.013, 5), 0x2b1f16, { mk: MK.lac, reg: 'lacq' }));
  // 籐の巻き（黒い輪）と握り革
  for (const i of [2, 4, 6, 14, 16, 18]) parts.push(P(limb([pts[i].x, pts[i].y - 0.02, pts[i].z], [pts[i].x, pts[i].y + 0.02, pts[i].z], 0.0155, 0.0155, 6), 0x15110d, { mk: MK.lac }));
  parts.push(P(limb([0, -0.08, 0.02], [0, 0.1, 0.02], 0.019, 0.019, 6), 0xd8d0bc, { reg: 'cord' }));
  const g = merge(parts);
  g.userData.tips = [pts[20].clone(), pts[0].clone()];
  geoCache.set(k, g);
  return g;
}
// 矢：先（鏃）が原点、矢筈が後ろ（-z）。三枚の羽
let ARROW_GEO = null;
export function arrowGeometry() {
  if (ARROW_GEO) return ARROW_GEO;
  DIRT = 0.2;
  const parts = [];
  parts.push(P(at(new CylinderG41(0.0045, 0.0045, 0.88, 4), 0, 0, -0.46, Math.PI / 2), 0x8a7250, { mk: MK.wood }));
  const hd = new ConeG41(0.009, 0.06, 4); hd.scale(1, 1, 0.35);
  parts.push(P(at(hd, 0, 0, -0.03, Math.PI / 2), 0x3a3e42, { mk: MK.iron }));
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    parts.push(P(at(new BoxG41(0.0015, 0.018, 0.13), Math.sin(a) * 0.01, Math.cos(a) * 0.01, -0.8, 0, 0, -a), i === 0 ? 0x2a2622 : 0xd8d0bc, {}));
  }
  ARROW_GEO = merge(parts);
  return ARROW_GEO;
}
// 折った矢：刺さった所から 0.14m の柄の折れ口だけ
let ARROW_STUB = null;
function arrowStub() {
  if (ARROW_STUB) return ARROW_STUB;
  ARROW_STUB = merge([P(at(new CylinderG41(0.0045, 0.005, 0.26, 4), 0, 0, -0.13, Math.PI / 2), 0x8a7250, { mk: MK.wood })]);
  return ARROW_STUB;
}
// 弦：長さ 1 の細い筒（根元が原点、+y へ）
const STRING_GEO = (() => { const g = new CylinderG41(0.0022, 0.0022, 1, 3); g.translate(0, 0.5, 0); return P(g, 0xd8d0bc, {}); })();
const EMBER_MAT = new THREE.MeshBasicMaterial({ color: 0xff6a22 });
const EMBER_GEO = new SphereG41(0.006, 5, 4);

// 武器の形（兵の手に持たせる物）。槍はしなりの節、鉄砲は込め矢と火縄の火、弓は弦と番えた矢を子に持つ
function weaponGeometry(kind, extra = 0, sk, swordMount) {
  if (kind === 'spear') return spearGeometry(spearSpec(sk, extra)).full;
  if (kind === 'sword') return swordGeometry(extra, swordMount);
  if (kind === 'gun') return gunGeometry();
  if (kind === 'bow') return bowGeometry(0);
  const k = 'w-none';
  if (!geoCache.has(k)) geoCache.set(k, merge([P(new BoxG41(0.01, 0.01, 0.01), 0x000000)]));
  return geoCache.get(k);
}
// K481 cloud-28：持ち物ごとの読み手（getter）は閉じた関数にしない（V8 の形の表に最初の一本が残り、兵と軍が丸ごと残る）
const SPEAR_A = { get() { if (!this._a) this._mk(); return this._a; }, enumerable: false };
const SPEAR_B = { get() { if (!this._b) this._mk(); return this._b; }, enumerable: false };
const GUN_GET = {};
for (const [k, f] of [['ram', 'ram'], ['ember', 'em'], ['loadPowder', 'powder'], ['loadBall', 'ball']]) GUN_GET[k] = { get() { return this._gunMk()[f]; }, enumerable: false, configurable: true };
// 12/06 K732⑥（設楽原の重さ・兵の持ち物の組み替え）：鉄砲の雨覆（火皿と筒の間の小さな板）は鉄砲一挺ごとに子の物を一つ持ち、
//   描く時に別の束（一コマ一回）・兵の木の巡回と行列の計算が鉄砲の数だけ増えていた（設楽原の鉄砲衆 約120挺）。雨覆はいつも出している（u.gunRainCover は
//   いつも真）ので、同じ形・同じ置き場のまま鉄砲の形（近い本物の形・遠い自前の形の両方）へ焼き込み、一つの物で描く（見た目は同じ）。?k732=0 で前の子の物
const K732 = typeof location === 'undefined' || !/[?&]k732=0(&|$)/.test(location.search);
const RAIN_COVER_GEO = () => {
  const ck = 'w-rain-cover';
  if (!geoCache.has(ck)) geoCache.set(ck, merge([P(at(new BoxG41(0.002, 0.045, 0.038), 0.016, 0.055, 0.045), 0xa8893f, { mk: MK.gold })]));
  return geoCache.get(ck);
};
const COVERED = new WeakMap();
function gunCovered(g) {
  let r = COVERED.get(g);
  if (r) return r;
  const cv = RAIN_COVER_GEO();
  const a = g.clone(), b = cv.clone();
  // 属性の組を合わせる（本物の形と自前の形で uv の有無が違う事がある）。合わなければ前の子の物のまま
  for (const k of Object.keys(a.attributes)) if (!b.attributes[k]) a.deleteAttribute(k);
  for (const k of Object.keys(b.attributes)) if (!a.attributes[k]) b.deleteAttribute(k);
  r = Object.keys(a.attributes).length >= 5 ? merge([a, b]) : null;
  if (r) { r.computeBoundingSphere(); r.computeBoundingBox(); r.userData.k732Cover = true; }
  a.dispose(); b.dispose();
  COVERED.set(g, r || g);
  return r || g;
}
// K1858（?k1858m=1）：行軍の間の槍の鞘。形は Blender（tools/k1858_mono.py）。柄と同じ形へ一つに足すので描く回数は増えない
export function spearSaya(G) {
  if (G.saya) return G.saya;
  const mk = (base, off) => { const g = sayaGeo(); g.scale(1, 1, G.sp.hoL + 0.05); g.translate(0, 0, G.tip - G.sp.hoL - 0.012 - off); const s = P(g, 0x1c1512, { mk: MK.lac, reg: 'lacq' }), b = base.clone();
    for (const k of Object.keys(b.attributes)) if (!s.attributes[k]) b.deleteAttribute(k); for (const k of Object.keys(s.attributes)) if (!b.attributes[k]) s.deleteAttribute(k);
    const r = merge([b, s]); r.computeBoundingSphere(); r.computeBoundingBox(); return r; };
  return (G.saya = { full: mk(G.full, 0), s2: mk(G.s2, G.j2) });
}
export function setSaya(w, on) {
  const F = w && w.userData && w.userData.flex; if (!F || !!F.saya === on) return false;
  F.saya = on; const S = spearSaya(F.G); w.geometry = on ? S.full : F.G.full; if (F._b) F._b.geometry = on ? S.s2 : F.G.s2; return true;
}
export function makeWeapon(kind, extra = 0, sk, swordMount) {
  const geo0 = weaponGeometry(kind, extra, sk, swordMount), gunIn = K732 && kind === 'gun' && gunCovered(geo0) !== geo0;
  const m = new THREE.Mesh(gunIn ? gunCovered(geo0) : geo0, MAT);
  m.userData.kind = kind; if (extra) m.userData.extra = extra;   // 48：大太刀の重さを腕の遅れに使う
  // 鉄砲・刀：近い兵と自分は本物の形、遠い兵は自前の形（まとめて描く時も userData.lod で選ぶ）
  // 指定の拵えを、近景用の汎用の鍔付き刀へ戻さない。共通の材質で細部まで描く。
  if ((kind === 'gun' || (kind === 'sword' && !extra && !swordMount)) && realOn()) lodSwap(m, gunIn ? gunCovered(realWeapon(kind)) : realWeapon(kind), m.geometry);
  if (kind === 'spear') {
    const G = spearGeometry(spearSpec(sk, extra));
    // K455（長篠の読み込みの記憶：遠くの兵 1324 人も一人ずつ槍のしなりの二節を持っていた）：二節の形は初めて使う時（近くで曲げる・落ちた槍）に作る。
    //   a・b は読めばその場で作るので、使う所は前のまま（見た目は同じ）
    const F = { G, _a: null, _b: null, on: false, ang: 0, vel: 0 };
    const mk = () => {
      const a = new THREE.Mesh(G.s1, MAT), b = new THREE.Mesh(F.saya ? spearSaya(G).s2 : G.s2, MAT);
      a.position.z = G.j1; b.position.z = G.j2 - G.j1;
      a.add(b); a.visible = false; m.add(a);
      F._a = a; F._b = b;
    };
    // K481 cloud-28：ここで閉じた関数を読み手（get）にすると、V8 が形の表（map）に最初の一本を覚え、その兵の槍→兵→軍が丸ごと残った。
    //   読み手は外の共通の関数にし、作り手 mk は数えない持ち物（_mk）に置く
    Object.defineProperty(F, '_mk', { value: mk, enumerable: false });
    Object.defineProperty(F, 'a', SPEAR_A);
    Object.defineProperty(F, 'b', SPEAR_B);
    m.userData.flex = F;
    m.userData.tip = G.tip; m.userData.butt = G.butt; m.userData.spec = G.sp;
  } else if (kind === 'gun') {
    // 火皿と筒の間の雨覆。近い筒・遠い筒とも同じ小さな板を付ける。
    if (gunIn) m.userData.rainCover = { visible: true, inGun: true };   // K732：形に焼き込んだ印（u.gunRainCover の元。消す者はいない）
    else { const cover = new THREE.Mesh(RAIN_COVER_GEO(), MAT); m.add(cover); m.userData.rainCover = cover; }
    // K455（長篠の読み込みの記憶：柵の鉄砲衆など遠くの兵も一人ずつ込め矢・火縄の火・玉薬の四つを持っていた）：四つは初めて使う時（近くで込める・撃つ）に作る。
    //   userData.ram・ember・loadPowder・loadBall は読めばその場で作る（使う所は前のまま）。作ったかは userData.gunMade
    const U = m.userData; let G4 = null;
    const mk = () => {
      if (G4) return G4;
      const ram = new THREE.Mesh(ramGeometry(), MAT);
      ram.position.set(0, GUN_RAM[0], GUN_RAM[1]);
      m.add(ram);
      const em = new THREE.Mesh(EMBER_GEO, EMBER_MAT);
      // 火挟みの頭（本物の形の火挟み。遠くの自前の形でも同じ所で見分けは付かない）
      if (WEAPONS) em.position.fromArray(WEAPONS.gun.ember);
      else em.position.set(0, GUN_RAM[0], GUN_RAM[1]);
      m.add(em);
      const powder = new THREE.Mesh(gunLoadGeometry(false), MAT), ball = new THREE.Mesh(gunLoadGeometry(true), MAT);
      powder.visible = ball.visible = false;
      powder.castShadow = ball.castShadow = false;
      m.add(powder, ball);
      U.gunMade = true;
      return (G4 = { ram, em, powder, ball });
    };
    // K481 cloud-28：読み手は共通の関数（GUN_GET）。閉じた関数だと形の表に最初の兵が残り、その軍が丸ごと残った
    Object.defineProperty(U, '_gunMk', { value: mk, enumerable: false, configurable: true });
    for (const k of ['ram', 'ember', 'loadPowder', 'loadBall']) Object.defineProperty(U, k, GUN_GET[k]);
  } else if (kind === 'bow') {
    const s1 = new THREE.Mesh(STRING_GEO, MAT), s2 = new THREE.Mesh(STRING_GEO, MAT);
    const ar = new THREE.Mesh(arrowGeometry(), MAT);
    ar.visible = false;
    m.add(s1, s2, ar);
    m.userData.bow = { s1, s2, ar, draw: -1 };
    setBowDraw(m, 0, null);
    loadYumi();
  }
  return m;
}
// 弓を引いた形にする。nock：弦を引く所（弓の手の座標）。null なら弦はまっすぐ
const _n1 = new THREE.Vector3(), _n2 = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
function aimSeg(m, a, b) {
  _n2.copy(b).sub(a);
  const L = _n2.length() || 1e-4;
  m.position.copy(a);
  m.quaternion.setFromUnitVectors(_up, _n2.multiplyScalar(1 / L));
  m.scale.set(1, L, 1);
}
export function setBowDraw(w, draw, nock) {
  const B = w.userData.bow;
  if (!B) return;
  const lv = draw > 0.66 ? 1 : draw > 0.25 ? 0.5 : 0;
  // 近くの兵（B.near。army_anim の poseBow が決める）は本物の和弓と矢（src/yumi.js）。遠くは今の軽い形
  const real = !!(B.near && YUMI.ready);
  if (lv !== B.lv || real !== B.real) {
    B.lv = lv;
    if (real !== B.real) { B.real = real; B.ar.geometry = real ? YUMI.ya : arrowGeometry(); B.ar.material = real ? YUMI.arrowMat : MAT; w.material = real ? YUMI.bowMat : MAT; }
    w.geometry = real ? YUMI.bows[lv] : bowGeometry(lv);
  }
  const [tt, tb] = w.geometry.userData.tips;
  if (!nock) { _n1.set(0, (tt.y + tb.y) / 2, tt.z); nock = _n1; }
  aimSeg(B.s1, tt, nock); aimSeg(B.s2, tb, nock);
}
// 槍のしなり：節の角度をばねで動かす（近くの兵だけ曲げる）
function flexSpear(w, dt, on, sag) {
  const F = w.userData.flex;
  if (!F) return;
  // 12/27 F94（K1226b kaito「槍が曲がって見える・柄が途中で折れたよう」・?f94yari=1・既定は切）：しなりは柄を三つの硬い棒に分けて節 j1・j2 で折る作りなので、
  //   打った・押し合いの揺れで節が数度曲がると折れた柄に見える（姉川・志賀で 1 度超が出る）。旗ありは近い兵も一本の形（G.full）のまま描く＝節の曲がり 0。形・色・当たりは変えない
  if (on && f94yOn()) { on = false; F94Y_STAT.straight++; }
  if (on !== F.on) {
    F.on = on; F.a.visible = on;
    w.geometry = on ? F.G.s0 : F.G.full;
    if (!on) { F.ang = 0; F.vel = 0; }
  }
  if (!on) return;
  const B = F.G.sp.bend;
  // ばね：重さで先が少し垂れ（sag）、打った・当たった勢い（vel）で揺れて収まる
  const target = sag * B * 0.035;
  // 12/30 Kaito（1.15 落ち0・岩石城 424 秒に F.ang＝Infinity→槍の向きが NaN）：前進オイラーのばねは長いコマ（dt 大）で発散する。刻みを 1/30 秒までに切り、
  //   値が壊れたら真っ直ぐへ戻す（普段のコマ dt≦1/30 では動きは同じ）
  const sdt = dt > 1 / 30 ? 1 / 30 : dt;
  F.vel += ((target - F.ang) * 90 / B - F.vel * 7) * sdt;
  F.ang += F.vel * sdt;
  if (!(F.ang < 1 && F.ang > -1)) { F.ang = 0; F.vel = 0; }
  // 12/20 F24（1.11「槍が手から浮く」振り・突きの一コマ・?f24yari=1・既定は切）：乱戦で長柄を短く持つ（army_anim の握りの繰り込み・柄を最大 3.3m 手前へ）と、
  //   拳は柄の先の方（節 j1・j2 より先）を握るのに、しなりは元の握りの節で曲がり、拳の持つ所ごと 27〜62cm 曲がっていた（山崎 33.5 秒・白石 65.7 秒）。
  //   拳より後ろの節は曲げない（拳より先の節だけ曲げる）。形・色・ばねの値は変えない
  if (F24YARI()) { const hz = -w.position.z; F.a.rotation.x = hz > F.G.j1 - 0.05 ? 0 : F.ang * 0.45; F.b.rotation.x = hz > F.G.j2 - 0.05 ? 0 : F.ang * 0.55; return; }
  F.a.rotation.x = F.ang * 0.45; F.b.rotation.x = F.ang * 0.55;
}
const F24YARI_Q = typeof location !== 'undefined' && /[?&]f24yari=1(&|$)/.test(location.search); const F24YARI = () => F24YARI_Q || !!(globalThis.__apx && globalThis.__apx.f24yari);   // 12/24 F72：実行時の口（globalThis.__apx.f24yari）も URL と OR（同じコマの切／入の道具が切り替える・既定の動きは不変）   // 12/20 F24：短く持った槍のしなりを拳より先だけに（既定は切）
export function kickSpear(w, v) { const F = w && w.userData.flex; if (F) F.vel += v * F.G.sp.bend; }

// ---------------- 馬 ----------------
// 部品ごとに動く馬（脚・首・尾）。style は拵え（毛色・手綱・厚総・馬鎧）
const horseCache = new Map();
// 12/01 K564：馬の形の表（毛色・馬具ごと）は兵から外れても残る。60 秒 CPU で使わない形は配列を手放す（使えば _make で作り直す）。
//   兵の巡回（units.js）は生きた兵の部品しか見ず、討たれた馬・去った騎馬の形は配列を持ったまま積もっていた（実機の設楽原 0→27MB）
export function sweepHorseCache(now, idle) {
  let n = 0;
  for (const g of horseCache.values()) {
    const c = g.userData.cpuUse;
    if (!g._make || g._lazy || g._lazyRestored || !c || now - c <= idle) continue;
    if (dropLazyGeo(g)) n++;
  }
  return n;
}
// 馬の部品：近くは滑らかな形（hiBuild）、遠くは軽い形（build）。描く直前に距離で入れ替える
function mergedMesh(key, build, hiBuild) {
  // 12/01 K564 設楽原の実機の落ち（479秒）：馬の形（拵えごとに一つ・近い滑らかな形は一頭 約1.8MB）は束へ写す時に GPU から読み戻した
  //   CPU の配列を戦の終わりまで持ち、騎馬の拵えが増えるたびに伸びていた（実機の tl で 0→27MB・15）。兵の体と同じく作り方（lazyGeo）を覚え、
  //   六十秒描かれない形の配列は兵の巡回（units.js の sweepLazyGeometries）で手放して、要る時に同じ作り方・同じ汚れで作り直す（見た目は同じ）
  //   作り直しは作った時の汚れで作り、終われば今の汚れへ戻す（初めの作りは前と同じ順・同じ汚れ）
  const remake = (fn, dirt) => () => { const d0 = DIRT; DIRT = dirt; try { const parts = []; fn(parts); return merge(parts); } finally { DIRT = d0; } };
  if (!horseCache.has(key)) {
    const parts = [], d = DIRT;
    build(parts);
    horseCache.set(key, lazyGeo(merge(parts), remake(build, d)));
  }
  const m = new THREE.Mesh(horseCache.get(key), MAT);
  if (hiBuild) {
    const kh = key + '|H';
    if (!horseCache.has(kh)) { const parts = []; DIRT = 0.25; hiBuild(parts); horseCache.set(kh, lazyGeo(merge(parts), remake(hiBuild, 0.25))); }
    lodSwap(m, horseCache.get(kh), horseCache.get(key), 30);
  }
  m.castShadow = true;
  return m;
}

// ---- 滑らかな馬（近くの馬） ----
// 表から値を引く（[位置, 値] の並びを線でつなぐ）
function tab(T, x) {
  if (x <= T[0][0]) return T[0][1];
  for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const [a, va] = T[i - 1], [b, vb] = T[i]; const k = (x - a) / (b - a); return va + (vb - va) * k * k * (3 - 2 * k) + (vb - va) * 0 ; }
  return T[T.length - 1][1];
}
// 道すじに沿った管（左右は x、上下は道すじと x に直交）。rad(t) → [左右の半径, 上下の半径, 上下のずれ]
const _hs = new THREE.Vector3(1, 0, 0);
function sweep(curve, rad, nu = 14, nv = 16) {
  const C = new THREE.Vector3(), Tg = new THREE.Vector3(), N2 = new THREE.Vector3();
  return surf(nu, nv, (u, v) => {
    curve.getPointAt(v, C); curve.getTangentAt(v, Tg);
    N2.set(0, Tg.z, -Tg.y).normalize();   // 背の側
    const [rx, ry, off = 0] = rad(v);
    const a = u * Math.PI * 2;
    return [C.x + Math.sin(a) * rx, C.y + N2.y * (Math.cos(a) * ry + off), C.z + N2.z * (Math.cos(a) * ry + off)];
  });
}
const bez = (...p) => (p.length === 3 ? new THREE.QuadraticBezierCurve3(...p.map((q) => new THREE.Vector3(...q))) : new THREE.CubicBezierCurve3(...p.map((q) => new THREE.Vector3(...q))));
const coatO = (st, extra = {}) => ({ mk: MK.skin, reg: 'plain', ...extra });
const lightCoat = (c) => new THREE.Color(c).getHSL({}).l > 0.45;
// 胴：胸は深く、腹は締まり、尻は丸く高い。肩と尻の筋肉の張り
const H_TOP = [[-0.95, 1.36], [-0.86, 1.5], [-0.62, 1.6], [-0.35, 1.575], [0, 1.54], [0.3, 1.56], [0.5, 1.63], [0.7, 1.56], [0.86, 1.42], [0.95, 1.3]];
const H_BOT = [[-0.95, 1.3], [-0.86, 1.12], [-0.6, 1.03], [-0.3, 0.99], [0, 0.96], [0.3, 0.94], [0.5, 0.95], [0.7, 1.0], [0.86, 1.12], [0.95, 1.24]];
const H_W = [[-0.97, 0.02], [-0.9, 0.16], [-0.78, 0.25], [-0.6, 0.285], [-0.3, 0.29], [0, 0.28], [0.3, 0.27], [0.5, 0.26], [0.7, 0.24], [0.86, 0.17], [0.97, 0.02]];
function horseBodyHi(Q, st) {
  const c = st.coat;
  const g = surf(30, 34, (u, v) => {
    const z = -0.97 + v * 1.94, a = (u - 0.5) * Math.PI * 2;
    const top = tab(H_TOP, z), bot = tab(H_BOT, z), cy = (top + bot) / 2, end = Math.min(1, tab(H_W, z) / 0.2);
    let ry = (top - bot) / 2 * Math.min(1, end * 1.3), rx = tab(H_W, z);
    const G = (z0, sz, a0, sa) => Math.exp(-((z - z0) ** 2) / (2 * sz * sz) - ((Math.abs(a) - a0) ** 2) / (2 * sa * sa));
    const bulge = 1 + 0.13 * G(-0.62, 0.16, 1.2, 0.5) + 0.09 * G(0.48, 0.12, 1.55, 0.4) + 0.05 * G(0.0, 0.3, 2.1, 0.4);
    const ca = Math.cos(a);
    return [Math.sin(a) * rx * bulge, cy + ca * ry * (ca > 0 ? 0.95 : 1), z];
  });
  Q.push(P(g, c, coatO(st)));
  // 鞍：座と、漆の前輪・後輪
  const seat = ball(0.2, 0.045, 0.27, 16, 8); Q.push(P(at(seat, 0, 1.585, 0.02), st.saddle, { mk: MK.lac, reg: 'lacq' }));
  const front = saddleBow(0.24, 0.39, 0.12, 0.14).clone();
  Q.push(P(at(front, 0, 1.56, 0.25, -0.2), st.saddle, { mk: MK.lac, reg: 'lacq' }));
  const back = saddleBow(0.26, 0.35, 0.12, 0.13).clone();
  Q.push(P(at(back, 0, 1.56, -0.22, 0.35), st.saddle, { mk: MK.lac, reg: 'lacq' }));
  // 障泥：胴に沿って曲がる革の垂れ（左右）
  for (const sd of [1, -1]) {
    // 裾の両端は短くして角を丸める（四角い板に見せない）
    const ao = surf(6, 4, (u, v) => { const vv = v * (1 - 0.3 * Math.pow(Math.abs(2 * u - 1), 4)); return [sd * (0.29 + Math.sin(vv * Math.PI * 0.7) * 0.04 + vv * Math.sin(u * Math.PI * 4) * 0.009), 1.5 - vv * 0.4 + vv * vv * Math.cos(u * Math.PI * 2) * 0.012, (u - 0.5) * 0.52 + 0.02]; });
    const back = ao.clone(), ix = back.index;
    Q.push(P(ao, st.aori, { reg: 'cloth', mk: MK.cloth }));
    for (let j = 0; j < ix.count; j += 3) { const k = ix.getX(j); ix.setX(j, ix.getX(j + 1)); ix.setX(j + 1, k); }
    back.computeVertexNormals(); Q.push(P(back, st.aori, { reg: 'cloth', mk: MK.cloth }));
    // 鐙（舌長の鐙）と力革
    Q.push(P(limb([sd * 0.22, 1.58, 0.1], [sd * 0.37, 1.18, 0.15], 0.012, 0.012, 4), st.tack, { reg: 'cord' }));
    for (const [g, color] of stirrupParts()) Q.push(P(at(g.clone().scale(1.2, 1.2, 1.2), sd * 0.37, 0.94, 0.09), color, { mk: MK.lac, reg: 'lacq' }));
  }
  // 鞍につながる胸繋・尻繋と房。元の輪と房は重ねず置き換える。
  for (const [g, fringe] of harnessParts(true)) {
    if (fringe && !st.tassels) continue;
    Q.push(P(g.clone(), fringe ? st.tassels : st.tack, { reg: 'cord', mk: MK.cloth }));
  }
  if (st.armor) {
    Q.push(P(at(new CylinderG41(0.315, 0.305, 1.0, 20, 1, true, Math.PI * 0.35, Math.PI * 1.3), 0, 1.22, 0, Math.PI / 2, 0, 0), st.armor, { mk: MK.lac, reg: 'kebiki', c2: 0xb8231a, mk2: MK.cloth }));
  }
}
// 首と頭（首の組の座標）
function horseNeckHi(Q, st) {
  const c = st.coat;
  const nk = bez([0, -0.12, -0.22], [0, 0.42, -0.08], [0, 0.7, 0.28]);
  Q.push(P(sweep(nk, (t) => [0.165 - 0.09 * t, 0.27 - 0.17 * t, 0.02 * t], 16, 16), c, coatO(st)));
  // 鬣：首の背に沿う六つの細長い束。筒状の隆起をやめ、首の横へ垂らす。
  for (let i = 0; i < 6; i++) {
    const t = i / 5, y = 0.03 + t * 0.66, z = -0.34 + t * 0.5;
    const g = surf(1, 3, (u, v) => [0.025 + v * 0.045, y - v * 0.17, z + (u - 0.5) * 0.13 * (1 - v * 0.65) - v * 0.02]);
    // 共有材質は片面なので、裏も同じ部品に入れる。
    const back = g.clone(), ix = back.index;
    Q.push(P(g, st.mane, { mk: MK.cloth, reg: 'plain' }));
    for (let j = 0; j < ix.count; j += 3) { const k = ix.getX(j); ix.setX(j, ix.getX(j + 1)); ix.setX(j + 1, k); }
    back.computeVertexNormals(); Q.push(P(back, st.mane, { mk: MK.cloth, reg: 'plain' }));
  }
  const fl = new ConeG41(0.035, 0.16, 5); fl.rotateX(Math.PI * 0.85);
  Q.push(P(at(fl, 0, 0.73, 0.36), st.mane, { mk: MK.cloth, reg: 'plain' }));
  // 頭：額は広く、頬（下顎）が張り、鼻面へ細る
  const hd = bez([0, 0.75, 0.25], [0, 0.66, 0.48], [0, 0.44, 0.8]);
  Q.push(P(sweep(hd, (t) => {
    const rx = tab([[0, 0.06], [0.08, 0.1], [0.3, 0.1], [0.6, 0.07], [0.88, 0.068], [0.97, 0.05], [1, 0.01]], t);
    const ry = tab([[0, 0.06], [0.1, 0.11], [0.3, 0.12], [0.55, 0.085], [0.88, 0.08], [0.97, 0.06], [1, 0.01]], t);
    const off = -tab([[0, 0], [0.2, 0.035], [0.4, 0.02], [0.6, 0], [1, 0]], t);
    return [rx, ry, off];
  }, 16, 18), c, coatO(st)));
  // 鼻面は暗く、鼻の穴と口
  Q.push(P(at(ball(0.07, 0.07, 0.07, 10, 8), 0, 0.46, 0.75), new THREE.Color(c).multiplyScalar(0.55).getHex(), coatO(st)));
  for (const sx of [0.038, -0.038]) Q.push(P(at(ball(0.016, 0.024, 0.012, 6, 5), sx, 0.47, 0.81, 0, 0, sx > 0 ? -0.3 : 0.3), 0x0c0908, { mk: MK.skin }));
  Q.push(P(at(new TorusG41(0.045, 0.006, 4, 10, Math.PI), 0, 0.41, 0.77, 0.5, 0, Math.PI), 0x0c0908, { mk: MK.skin }));
  // 目（濡れた黒）と眉の骨
  for (const sd of [1, -1]) {
    Q.push(P(at(ball(0.024, 0.02, 0.022, 8, 6), sd * 0.098, 0.665, 0.4), 0x0a0706, { mk: MK.eye }));
    Q.push(P(at(ball(0.03, 0.012, 0.03, 6, 4), sd * 0.094, 0.69, 0.395), c, coatO(st)));
  }
  // 面繋（頬革・鼻革・項革）と手綱
  Q.push(P(at(new TorusG41(0.085, 0.009, 4, 16), 0, 0.53, 0.63, 0.55), st.tack, { reg: 'cord' }));
  Q.push(P(at(new TorusG41(0.1, 0.009, 4, 16), 0, 0.71, 0.3, 0.9), st.tack, { reg: 'cord' }));
  for (const sd of [1, -1]) {
    Q.push(P(limb([sd * 0.095, 0.72, 0.3], [sd * 0.08, 0.52, 0.62], 0.008, 0.008, 4), st.tack, { reg: 'cord' }));
    Q.push(P(at(new TorusG41(0.022, 0.005, 4, 10), sd * 0.075, 0.47, 0.68, 0, Math.PI / 2), 0x3a3e42, { mk: MK.iron }));   // 轡
    const rein = new THREE.CatmullRomCurve3([[sd * 0.08, 0.47, 0.68], [sd * 0.13, 0.28, 0.35], [sd * 0.12, 0.16, -0.05], [sd * 0.1, 0.2, -0.38]].map((p) => new THREE.Vector3(...p)));
    Q.push(P(new THREE.TubeGeometry(rein, 16, 0.008, 4), st.tack, { reg: 'cord' }));
  }
  if (st.armor) Q.push(P(at(ball(0.1, 0.05, 0.22, 10, 6), 0, 0.74, 0.47, 0.55), st.armor, { mk: MK.gold, reg: 'lacq' }));
}
function horseEarHi(Q, c) {
  const eg = new THREE.LatheGeometry([[0, 0], [0.03, 0.02], [0.034, 0.07], [0.02, 0.12], [0.0, 0.15]].map(([r, y]) => new THREE.Vector2(r, y)), 8);
  eg.scale(1, 1, 0.55);
  Q.push(P(eg, c, { mk: MK.skin, reg: 'skin' }));
  const inner = ball(0.018, 0.05, 0.008, 6, 5); Q.push(P(at(inner, 0, 0.07, 0.016), 0x1a1210, { mk: MK.skin }));
}
// 上の脚：前脚は肩から前腕、後脚は腿から飛節。筋肉の張り
function horseUpperHi(Q, c, front) {
  const cv = front ? bez([0, 0.14, 0.02], [0, -0.15, 0.03], [0, -0.5, 0.0]) : bez([0, 0.2, -0.04], [0, -0.12, 0.02], [0, -0.5, -0.05]);
  const tr = front ? [[0, 0.1], [0.35, 0.078], [0.8, 0.05], [1, 0.045]] : [[0, 0.13], [0.3, 0.1], [0.7, 0.06], [1, 0.045]];
  const td = front ? [[0, 0.13], [0.35, 0.09], [0.8, 0.055], [1, 0.05]] : [[0, 0.2], [0.3, 0.14], [0.7, 0.075], [1, 0.06]];
  Q.push(P(sweep(cv, (t) => [tab(tr, t), tab(td, t)], 12, 12), c, { mk: MK.skin, reg: 'plain' }));
  if (!front) Q.push(P(at(ball(0.035, 0.04, 0.04, 8, 6), 0, -0.47, -0.1), c, { mk: MK.skin, reg: 'plain' }));   // 飛節の角
}
// 下の脚：膝・管（細く平たい）・球節・繋・蹄。鹿毛や栗毛は脚の先が黒い
function horseLowerHi(Q, st, front) {
  const c = st.coat, leg = lightCoat(c) ? c : new THREE.Color(c).lerp(new THREE.Color(st.mane), 0.7).getHex();
  Q.push(P(at(ball(0.05, 0.055, 0.052, 10, 8), 0, 0, 0.0), c, coatO(st)));
  const cv = bez([0, -0.02, 0], [0, -0.22, 0.0], [0, -0.43, 0.005]);
  Q.push(P(sweep(cv, (t) => [0.034 + 0.004 * t, 0.044 - 0.004 * t], 10, 8), leg, coatO(st)));
  Q.push(P(at(ball(0.046, 0.05, 0.052, 10, 8), 0, -0.455, 0.0), leg, coatO(st)));   // 球節
  Q.push(P(limb([0, -0.46, 0.005], [0, -0.515, 0.03], 0.034, 0.038, 10), leg, coatO(st)));   // 繋
  const hoof = new THREE.LatheGeometry([[0.0, 0.0], [0.064, 0.0], [0.06, 0.03], [0.047, 0.07], [0.04, 0.075], [0, 0.075]].map(([r, y]) => new THREE.Vector2(r, y)), 12);
  hoof.scale(1, 1, 1.12);
  Q.push(P(at(hoof, 0, -0.585, 0.04), 0x16110c, { mk: MK.lac, reg: 'wood', dirt: 1 }));
}
function horseTailHi(Q, st) {
  const dock = bez([0, 0.02, 0.06], [0, -0.03, -0.04], [0, -0.2, -0.1]);
  Q.push(P(sweep(dock, (t) => [0.05 - 0.015 * t, 0.055 - 0.02 * t], 10, 6), st.coat, { mk: MK.skin, reg: 'plain' }));
  const hair = bez([0, -0.02, -0.02], [0, -0.3, -0.18], [0, -0.55, -0.12], [0, -0.82, -0.1]);
  Q.push(P(sweep(hair, (t) => [(0.045 + 0.04 * Math.sin(t * Math.PI)) * (1 - t * 0.7), (0.05 + 0.03 * Math.sin(t * Math.PI)) * (1 - t * 0.7)], 8, 10), st.mane, { reg: 'plain' }));
  // 裾を毛束に分ける。同じ尾の形にまとめ、描く回数は増やさない。
  for (let i = -1; i <= 1; i++) {
    Q.push(P(limb([i * 0.025, -0.5, -0.14], [i * 0.037, -0.86 + Math.abs(i) * 0.05, -0.09], 0.022, 0.003, 5), st.mane, { reg: 'hair' }));
  }
}
export const ENEMY_HORSE = { coat: 0x4a3222, mane: 0x16120e, tack: 0x6a2a1c, saddle: 0x1a1512, aori: 0x3a2e22, tassels: 0x1f2a4a, armor: 0 };
// 日本の在来馬の毛色。points は脚先と鬣・尾が黒い（鹿毛・黒鹿毛）。w は出やすさ
// 在来馬（木曽馬・野間馬など）は鹿毛が多く、色は洋種より沈んで赤みが弱い。本物の馬（humans.js）は色から鰻線・淡い腹・葦毛の連銭を描き足す
export const COATS = [
  // 9/29 の毛色（kaito 11/3「馬も9月に乗ってた馬を使おう」）。芦毛だけは日なたで白く光る塊に見えた（11/2 姉川）ので鉄色のまま
  // 11/8 critic60（四3・十5・山崎）：葦毛や黒い馬が混じった。兵の馬は鹿毛一つにそろえる（毛色の名と見た目の品・名のある将の指定は残す）
  // 11/19 imac/look-cavalry（kaito「兵や騎馬隊は全部の戦の共通の部品」）：一色の鹿毛だけだと、並んだ騎馬が同じ型の置物に見えた。
  //   在来馬（木曽馬・御崎馬）の群れの写真は鹿毛が大半で、栗毛・黒鹿毛が少し混じる（docs/cavalry_look_1119.md）。
  //   11/8 に浮いて見えた葦毛と真っ黒の青毛は兵の馬には出さない（w 0 のまま。名のある将の指定だけ）。茶の濃淡の幅だけでばらす。
  //   栃栗毛は鬣と尾が亜麻色で、並べると洋種の金髪の馬に見えた（舞台の写真）ので兵の馬には出さない
  { kind: '栗毛', coat: 0x663a1e, mane: 0x4e2a14, points: 0, w: 2 },
  { kind: '鹿毛', coat: 0x5e3520, mane: 0x120e0b, points: 1, w: 6 },
  { kind: '黒鹿毛', coat: 0x2e1f16, mane: 0x0e0b09, points: 1, w: 1 },
  { kind: '青毛', coat: 0x17130f, mane: 0x0c0a08, points: 0, w: 0 },
  { kind: '栃栗毛', coat: 0x4a2a18, mane: 0x7a5a3a, points: 0, w: 0 },
  { kind: '芦毛', coat: 0x74716b, mane: 0x45423d, points: 0.55, w: 0 },
];
export function coatOf(kind) { return COATS.find((c) => c.kind === kind); }
// 兵の馬の拵え：毛色は一頭ずつばらつかせ、馬具（紐・房・鞍褥）の色は家（隊）でそろえる（赤備えは全部朱）
// rank 0 騎馬武者・1 侍大将・2 名のある武将（房を大きく、金の結び玉と縁で立派に）
const TACK_BY = {
  akazonae: { tack: 0x8e2218, tassels: 0xb8342a, cushion: 0x7a1a14 },
  takeda: { tack: 0x5a2018, tassels: 0x9a2e20, cushion: 0x5a1c16 },
  tokugawa: { tack: 0x2a2420, tassels: 0x2e3a52, cushion: 0x262c3a },
  oda: { tack: 0x2a2a30, tassels: 0x3c5a8a, cushion: 0x2b3140 },
};
export function horseStyleFor(seed, rank = 0, facKey = '') {
  const F = TACK_BY[facKey] || { tack: 0x3a2418, tassels: (FACTION[facKey] || {}).lace || 0x8a2418, cushion: 0x3a2a20 };
  const tot = COATS.reduce((a, c) => a + c.w, 0);
  let r = ((Math.sin(seed * 12.9898) * 43758.5453) % 1 + 1) % 1 * tot, C = COATS[0];
  for (const c of COATS) { if (r < c.w) { C = c; break; } r -= c.w; }
  return {
    coat: C.coat, mane: C.mane, points: C.points,
    tack: rank >= 2 && facKey !== 'tokugawa' ? 0xa8281c : F.tack,
    saddle: rank >= 2 ? 0x1a1210 : 0x151110,
    rim: rank >= 2 ? 0xc9a24a : 0,
    cushion: F.cushion,
    // 9/29 の暗い革の障泥（kaito 11/3）。大将はほぼ黒（0x241a12）だと腹の下に黒い四角が貼り付いて見えた（森部 10/25）ので濃い茶
    aori: rank >= 2 ? 0x5a3c24 : 0x3a2e22,
    tassels: rank >= 2 && facKey !== 'tokugawa' ? 0xc23a22 : F.tassels,
    big: rank >= 2 ? 1 : 0,
    armor: 0,
  };
}
// 今の形の馬を和種の大きさ（肩 1.3m ほど）へ縮める割合。鞍の上の高さが骨の入った馬と揃う
const HORSE_K = 0.86;
// 11/20 imac/look-cavalry 三回目：遠くの馬の毛色は面の向きによらず一色で、日を背にすると暗く平らな影絵になった（近くの骨入りの馬は二回目に材質で直した）。
//   遠くの馬は兵と共通の材質なので式は足さず、形を作る時に一度だけ、上を向く面（背・尻・首の峰）を明るく、下を向く面（腹・脚の内）を沈めて色に焼く
//   中ほどの馬（humans_horses.js proxyGeos）と同じ式・同じ素材の印（木＝艶の無い面。布の皺の模様を馬体に出さない）
function coatShade(g) {
  if (!g.attributes.normal) g.computeVertexNormals();
  const n = g.attributes.normal;
  for (const nm of ['color', 'col2']) { const a = g.attributes[nm]; if (!a) continue; for (let i = 0; i < a.count; i++) { const s = 0.9 * (0.76 + 0.34 * THREE.MathUtils.smoothstep(n.getY(i), -0.7, 0.9)); a.setXYZ(i, a.getX(i) * s, a.getY(i) * s, a.getZ(i) * s); } }
  return g;
}
// 遠くの馬の馬具（鞍・障泥・鐙・胸懸と尻懸・房・馬鎧）。部品を組んだ遠くの胴（buildHorse）と、本物の形を間引いた遠くの胴（humans_horses.js proxyGeos）の両方に混ぜる
export function horseFarTackParts(P, st) {
    // 鞍（前輪と後輪が高い）
    P.push(paint(at(new BoxG41(0.42, 0.08, 0.5), 0, 1.55, 0.02), st.saddle));
    P.push(paint(at(saddleBow(0.24, 0.39, 0.12, 0.14).clone(), 0, 1.56, 0.25, -0.2), st.saddle));
    P.push(paint(at(saddleBow(0.26, 0.35, 0.12, 0.13).clone(), 0, 1.56, -0.22, 0.35), st.saddle));
    // 障泥（泥よけの垂れ）と鐙
    for (const sx of [0.29, -0.29]) {
      // 11/20 imac/look-cavalry 三回目：遠くの障泥も近くの馬（humans_horse_tack.js の aoriGeo）と同じく腹の丸みに沿って曲げ、紐の色の縁を一回り外に覗かせる（30m の境で平らな板から跳ばない）
      const aoriAt = (k, dx) => surf(2, 3, (u, v) => { const y = 1.49 - v * 0.42 * k; return [sx + Math.sign(sx) * (0.035 * Math.sin(v * Math.PI * 0.7) - 0.05 * v * v + dx), y + v * v * Math.cos(u * Math.PI * 2) * 0.012, (u - 0.5) * 0.5 * k + 0.02]; });
      const cloth = aoriAt(1, 0), back = cloth.clone(), ix = back.index;
      for (let j = 0; j < ix.count; j += 3) { const k = ix.getX(j); ix.setX(j, ix.getX(j + 1)); ix.setX(j + 1, k); }
      back.computeVertexNormals(); P.push(paint(cloth, st.aori), paint(back, st.aori));
      { const rimG = aoriAt(1.07, -0.004), rimB = rimG.clone(), rx = rimB.index; for (let j = 0; j < rx.count; j += 3) { const k = rx.getX(j); rx.setX(j, rx.getX(j + 1)); rx.setX(j + 1, k); } rimB.computeVertexNormals(); P.push(paint(rimG, st.tack), paint(rimB, st.tack)); }
      // 遠くは舌と鳩胸だけ。形は胴の一枚へ混ぜる。
      for (const [g, color] of stirrupParts().slice(0, 2)) P.push(paint(at(g.clone().scale(1.2, 1.2, 1.2), Math.sign(sx) * 0.37, 0.94, 0.09), color));
      P.push(paint(limb([Math.sign(sx) * 0.22, 1.58, 0.1], [Math.sign(sx) * 0.37, 1.18, 0.15], 0.012, 0.012, 4), st.tack));
    }
    // 遠くも胸繋・尻繋を鞍へつなぎ、胸と尻に房を分ける。
    for (const [g, fringe] of harnessParts()) {
      if (fringe && !st.tassels) continue;
      P.push(paint(g.clone(), fringe ? st.tassels : st.tack));
    }
    // 馬鎧：胴を覆う小札の布
    if (st.armor) {
      P.push(paint(at(new CylinderG41(0.31, 0.3, 1.0, 12, 1, true, Math.PI * 0.35, Math.PI * 1.3), 0, 1.22, 0, Math.PI / 2, 0, 0), st.armor, true));
      P.push(paint(at(new CylinderG41(0.315, 0.305, 0.04, 12, 1, true, Math.PI * 0.35, Math.PI * 1.3), 0, 1.22, 0.5, Math.PI / 2), 0xb8231a));
    }
}
export function buildHorse(st = ENEMY_HORSE) {
  const key = [st.coat, st.mane, st.tack, st.saddle, st.aori, st.tassels, st.armor].join('|');
  // root（置き場所）→ pose（竿立ち・倒れる）→ shape（和種の大きさへ縮める）→ 胴・首・脚・尾。近くでは root に骨の入った馬（humans.js）が付く
  const root = new THREE.Group();
  const pose = new THREE.Group(), shape = new THREE.Group();
  shape.scale.setScalar(HORSE_K);
  pose.add(shape); root.add(pose);
  root.userData.style = st;
  const c = st.coat, dark = 0x14100c;
  // 胴・鞍・障泥・胸繋・尻繋・厚総・馬鎧
  const body = mergedMesh('hb' + key, (P) => {
    // 胴：胸は深く、腹は締まり、尻は丸い（回転体で作り、横に少しつぶす）
    const prof = [[0.02, -0.92], [0.2, -0.86], [0.3, -0.7], [0.33, -0.45], [0.3, -0.15], [0.28, 0.1], [0.3, 0.38], [0.32, 0.6], [0.26, 0.8], [0.1, 0.9], [0.02, 0.92]].map(([r, y]) => new THREE.Vector2(r, y));
    const barrel = new THREE.LatheGeometry(prof, 14);
    barrel.rotateX(Math.PI / 2); barrel.scale(0.86, 1, 1);
    P.push(coatShade(paint(at(barrel, 0, 1.26, 0), c, false, MK.wood)));
    // 胸前と尻の張り
    const chest = new SphereG41(0.26, 12, 8); chest.scale(0.95, 1.1, 0.8);
    P.push(coatShade(paint(at(chest, 0, 1.2, 0.7), c, false, MK.wood)));
    for (const sx of [0.14, -0.14]) { const hq = new SphereG41(0.2, 10, 8); hq.scale(0.9, 1.1, 1.1); P.push(coatShade(paint(at(hq, sx, 1.33, -0.62), c, false, MK.wood))); }
    horseFarTackParts(P, st);
  }, (Q) => horseBodyHi(Q, st));
  shape.add(body);
  // 首と頭
  const neck = new THREE.Group();
  neck.position.set(0, 1.42, 0.66);
  neck.add(mergedMesh('hn' + key, (P) => {
    // 首：付け根は太く、頭へ向かって細く。上に鬣
    const nk = new CylinderG41(0.1, 0.19, 0.78, 10); nk.scale(0.85, 1, 1.25);
    P.push(coatShade(paint(at(nk, 0, 0.28, 0.14, 0.62), c, false, MK.wood)));
    // 11/20 imac/look-cavalry 三回目：遠くの鬣は裾の真っ直ぐな板一枚だった。近くの馬の房（裾の不揃いな束）に合わせ、裾を房ごとに長短に切る（面は 6→12）
    const mane = surf(6, 1, (u, v) => { const k = Math.round(u * 6), L = [0.6, 1.15, 0.8, 1.3, 0.9, 1.2, 0.55][k]; return [0.025 + v * 0.045, 0.03 + u * 0.69 - v * 0.15 * L, -0.34 + u * 0.51 - v * 0.02 * L]; });
    const back = mane.clone(), ix = back.index;
    for (let j = 0; j < ix.count; j += 3) { const k = ix.getX(j); ix.setX(j, ix.getX(j + 1)); ix.setX(j + 1, k); }
    back.computeVertexNormals(); P.push(paint(mane, st.mane), paint(back, st.mane));
    P.push(paint(at(new BoxG41(0.04, 0.12, 0.14), 0, 0.72, 0.28, 0.2), st.mane));   // 前髪
    // 頭：額は広く、鼻面へ細る。頬の張り
    const hd = new CylinderG41(0.075, 0.11, 0.52, 10); hd.scale(1, 1, 1.2);
    P.push(coatShade(paint(at(hd, 0, 0.6, 0.5, 2.1), c, false, MK.wood)));
    for (const sx of [0.065, -0.065]) P.push(paint(at(new SphereG41(0.075, 8, 6), sx, 0.66, 0.36), c));
    P.push(paint(at(new SphereG41(0.08, 10, 6), 0, 0.46, 0.72), 0x2a1e16));   // 鼻面
    for (const sx of [0.035, -0.035]) P.push(paint(at(new SphereG41(0.018, 6, 4), sx, 0.44, 0.79), 0x0c0908));   // 鼻の穴
    // 目
    P.push(paint(at(new BoxG41(0.21, 0.03, 0.04), 0, 0.66, 0.46), dark));
    // 面繋（頭の手綱）と手綱
    P.push(paint(at(new TorusG41(0.085, 0.009, 4, 10), 0, 0.53, 0.63, 0.55), st.tack));
    P.push(paint(at(new TorusG41(0.1, 0.009, 4, 10), 0, 0.71, 0.3, 0.9), st.tack));
    for (const sd of [1, -1]) {
      P.push(paint(limb([sd * 0.095, 0.72, 0.3], [sd * 0.08, 0.52, 0.62], 0.009, 0.009, 4), st.tack));
      P.push(paint(limb([sd * 0.08, 0.47, 0.68], [sd * 0.13, 0.22, 0.12], 0.008, 0.008, 4), st.tack));
      P.push(paint(limb([sd * 0.13, 0.22, 0.12], [sd * 0.1, 0.2, -0.38], 0.008, 0.008, 4), st.tack));
    }
    // 馬面（馬鎧のとき）
    if (st.armor) P.push(paint(at(new BoxG41(0.215, 0.1, 0.4), 0, 0.72, 0.46, 0.55), st.armor));
  }, (Q) => horseNeckHi(Q, st)));
  shape.add(neck);
  // 耳（別の部品にして、止まっている時に向きを変える）
  const ears = [];
  for (const sx of [0.06, -0.06]) {
    const E = new THREE.Group(); E.position.set(sx, 0.74, 0.3);
    E.add(mergedMesh('he' + c, (P) => { const eg = new ConeG41(0.035, 0.12, 5); eg.scale(1, 1, 0.6); P.push(paint(at(eg, 0, 0.06, 0), c)); }, (Q) => horseEarHi(Q, c)));
    neck.add(E); ears.push(E);
  }
  // 脚（肩で振る）
  // 脚：肩（腰）で振り、膝（飛節）でも曲げる二節。上は太く筋肉質、下は細い管と蹄
  const legs = [], lowers = [];
  for (const [x, z, front] of [[0.15, 0.58, 1], [-0.15, 0.58, 1], [0.15, -0.58, 0], [-0.15, -0.58, 0]]) {
    const L = new THREE.Group();
    L.position.set(x, 1.12, z);
    L.add(mergedMesh('hu' + c + front, (P) => {
      const up = new THREE.LatheGeometry([[0.045, -0.5], [0.06, -0.36], [front ? 0.085 : 0.11, -0.15], [front ? 0.1 : 0.13, 0.02]].map(([r, y]) => new THREE.Vector2(r, y)), 8);
      up.scale(1, 1, front ? 1.1 : 1.35);
      P.push(coatShade(paint(at(up, 0, 0, front ? 0 : -0.03), c, false, MK.wood)));
    }, (Q) => horseUpperHi(Q, c, front)));
    const K = new THREE.Group();
    K.position.set(0, -0.5, front ? 0.01 : -0.05);
    K.add(mergedMesh('hk' + c + st.mane + front, (P) => {
      P.push(paint(at(new SphereG41(0.06, 8, 6), 0, 0, 0), c));
      P.push(paint(at(new CylinderG41(0.038, 0.045, 0.44, 7), 0, -0.24, 0), c));
      P.push(paint(at(new SphereG41(0.048, 8, 6), 0, -0.46, 0.01), c));   // 球節
      P.push(paint(at(new CylinderG41(0.05, 0.065, 0.09, 8), 0, -0.53, 0.02), dark));   // 蹄
    }, (Q) => horseLowerHi(Q, st, front)));
    L.add(K);
    shape.add(L);
    legs.push(L); lowers.push(K);
  }
  // 尾
  const tail = new THREE.Group();
  tail.position.set(0, 1.42, -0.86);
  tail.add(mergedMesh('ht' + st.mane + '|' + c, (P) => {
    // 軽い尾も板や一本の棒にせず、三つの立体の毛束にする。
    // 11/20 imac/look-cavalry 三回目：近くの馬の尾（根元が太く、先が長短に分かれる房）に合わせ、束を 3→5、長さを束ごとに変え、先を外へ開く（四角の筒にして面は 30→40）
    for (let i = -2; i <= 2; i++) {
      const L = [0.62, 0.82, 0.74, 0.86, 0.58][i + 2];
      P.push(paint(limb([i * 0.014, 0, i % 2 ? 0.012 : -0.008], [i * 0.05, -L, -0.1 - (i % 2 ? 0.05 : 0)], 0.036, 0.004, 4), st.mane));
    }
  }, (Q) => horseTailHi(Q, st)));
  tail.rotation.x = 0.35;
  shape.add(tail);
  if (HORSE_HOOK.made.length < 400) HORSE_HOOK.made.push(root);
  root.userData.horse = { legs, lowers, neck, tail, body, ears, pose, shape, seat: new THREE.Matrix4(), real: null, dead: false, deadT: 0, phase: Math.random(), rear: 0, gait: 0, breath: 0, sit: 0, tailA: 0.35, tailV: 0, prev: 0, idle: Math.random() * 10, cock: -1, cockT: 3 + Math.random() * 4, snortT: 4 + Math.random() * 6, earT: 0, earA: [0, 0] };
  if (K1216HK) Object.assign(root.userData.horse, HORSE_MORE_KEYS);
  return root;
}
// 馬の足運び（一歩の中で、どの脚がいつ地面を蹴るか。値は一歩を 1 とした時のずれ）
// 脚の順：0 前 +x・1 前 -x・2 後 +x・3 後 -x
const GAITS = [
  { off: [0.25, 0.75, 0, 0.5], f0: 0.55, fk: 0.22, amp: 0.3, bob: 0.012, pitch: 0.0, nod: 0.07, nodK: 2 },     // 並足（四拍）
  { off: [0, 0.5, 0.5, 0], f0: 0.95, fk: 0.12, amp: 0.42, bob: 0.035, pitch: 0.01, nod: 0.01, nodK: 2 },       // 速足（斜めの二拍）
  { off: [0.66, 0.33, 0.33, 0], f0: 1.15, fk: 0.08, amp: 0.7, bob: 0.045, pitch: 0.06, nod: 0.12, nodK: 1 },   // 駆け足（三拍）
  { off: [0.52, 0.4, 0.12, 0], f0: 1.35, fk: 0.07, amp: 0.9, bob: 0.06, pitch: 0.05, nod: 0.15, nodK: 1 },     // 襲歩（四拍・宙に浮く）
];
// 脚・首・尾・耳・息を速さに合わせて動かす（speed は m/s）
export function animateHorse(h, dt, speed) {
  const H = h.userData.horse;
  if (!H) return;
  if (C2_ON && H.dead) c2Lay(h, H);   // 12/28 K1756 C2
  // 近くの馬は骨の入った本物の馬（humans.js）が動かし、鞍の動き（H.seat）も出す
  if (H.real && H.real.on && HORSE_HOOK.drive) { HORSE_HOOK.drive(h, dt, speed); return; }
  if (H.vat && !H.dead && HORSE_HOOK.vat) { HORSE_HOOK.vat(h, dt, speed); return; }   // K736：骨の動きを焼いた束の馬（horse_vat.js）
  H.speed = speed;
  if (H.dead) { procDeath(H, dt); return; }
  // 足運びを速さで選ぶ（並足 < 2.2 < 速足 < 4.6 < 駆け足 < 7.4 < 襲歩）。切り替えはなめらかに
  const want = speed < 2.2 ? 0 : speed < 4.6 ? 1 : speed < 7.4 ? 2 : 3;
  H.gait += Math.max(-dt * 2, Math.min(dt * 2, want - H.gait));
  const gi = Math.min(2, Math.floor(H.gait)), gf = H.gait - gi;
  const A = GAITS[gi], B = GAITS[gi + 1];
  const mix = (k) => A[k] + (B[k] - A[k]) * gf;
  const moving = speed > 0.2 ? Math.min(1, speed / 0.8) : 0;
  // 11/19 クラウド k365-cloud-32：蹄が地面を滑らない拍子。脚（付け根の高さ約0.95m）が振れる幅 4·L·sin(振り) を一完歩で地面が流れる長さに合わせる。
  //   前は駆け足（7m/秒）で一完歩 1.7 回しか振らず、着いた蹄が半分ほど前へ滑って見えた（遠くの骨の無い馬・40m より先）。拍子の下限を滑らない速さの八割五分に
  const needF = speed / (4 * 0.95 * Math.sin(mix('amp')));
  const freq = moving ? Math.min(3.2, Math.max(mix('f0') + speed * mix('fk'), needF * 0.85)) : 0;
  H.phase = (H.phase + dt * freq) % 1;
  const amp = mix('amp') * moving;
  const T2 = Math.PI * 2;
  // 止まりかけは後ろ脚に重みを乗せる（尻を沈め、前を上げる）
  const decel = dt > 0 ? Math.max(0, (H.prev - speed) / dt) : 0;
  H.prev = speed;
  H.sit += ((decel > 2.5 ? Math.min(1, decel / 10) : 0) - H.sit) * Math.min(1, dt * (decel > 2.5 ? 8 : 2));
  // 止まっている時は、時々片方の後ろ脚を休める
  H.idle += dt;
  if (!moving) { H.cockT -= dt; if (H.cockT <= 0) { H.cock = H.cock >= 0 ? -1 : 2 + (Math.random() < 0.5 ? 0 : 1); H.cockT = 4 + Math.random() * 6; } } else H.cock = -1;
  H.legs.forEach((L, i) => {
    const off = A.off[i] + (B.off[i] - A.off[i]) * gf;
    const ph = (H.phase + off) * T2;
    let w = Math.sin(ph) * amp;
    // 脚を前へ運ぶ間は膝を折り、着く前に伸ばす（前脚は後ろへ、後脚は前へ折れる）
    let lift = Math.max(0, Math.cos(ph)) * amp * 1.5;
    if (i >= 2) w -= H.sit * 0.35;       // 後ろ脚を前へ踏み込む
    else w += H.sit * 0.12;              // 前脚は突っ張る
    if (i === H.cock) lift = 0.45;       // 休めた脚
    // 基本形は静止中も飛節を少し折る。本物の馬から切り出した形には元の曲がりがある。
    const rest = h.userData.px ? 0 : (1 - moving) * (i < 2 ? 0.04 : 0.16);
    w += i < 2 ? rest : -rest;
    const kw = (i < 2 ? -lift : lift * 0.8) + (i < 2 ? -rest * 2 : rest * 2);
    const k = Math.min(1, dt * 18);
    L.rotation.x += (w - L.rotation.x) * k;
    if (H.lowers) H.lowers[i].rotation.x += (kw - H.lowers[i].rotation.x) * k;
  });
  // 背と尻の弾み：並足・速足は一歩に二度、駆け足・襲歩は一度（前後に揺れる）
  const nodK = gf > 0.5 ? B.nodK : A.nodK;
  const bob = -Math.abs(Math.sin(H.phase * T2 * (nodK === 2 ? 1 : 0.5) * 2)) * mix('bob') * moving + (nodK === 1 ? Math.sin(H.phase * T2) * mix('bob') * moving : 0);
  // 駆けた後は胸と腹が息で大きく動く
  H.breath = Math.max(0, Math.min(1, H.breath + dt * (speed > 6 ? 0.08 : speed > 3 ? 0.01 : -0.035)));
  const brRate = 1.1 + H.breath * 2.2;
  const br = Math.sin(H.idle * brRate * T2 * 0.5);
  H.body.position.y = bob - H.sit * 0.06;
  H.body.rotation.x = Math.sin(H.phase * T2 + 0.8) * mix('pitch') * moving - H.sit * 0.09;
  H.body.scale.set(1 + br * (0.006 + H.breath * 0.02), 1 + br * (0.004 + H.breath * 0.016), 1);
  // 竿立ち（手綱を強く引いたとき）
  H.rear = Math.max(0, H.rear - dt);
  const rear = H.rear > 0 ? Math.sin(Math.min(1, H.rear / 0.7) * Math.PI) * 0.5 : 0;
  H.pose.rotation.x = -rear;
  H.pose.position.y = rear * 0.3;
  // 首と頭：歩みに合わせて上下に振れる。速いほど前へ伸ばす。止まれば息に合わせ、時々鼻を鳴らして頭を振る
  H.snortT -= dt;
  let snort = 0;
  if (H.snortT < 0) { snort = Math.sin(Math.min(1, -H.snortT / 0.5) * Math.PI) * 0.18; if (H.snortT < -0.5) H.snortT = 5 + Math.random() * 8 - H.breath * 3; }
  const nod = Math.sin(H.phase * T2 * nodK + 0.6) * mix('nod') * moving;
  const neckWant = (moving ? -Math.min(0.3, speed * 0.03) + nod : 0.1 + br * (0.02 + H.breath * 0.05) - snort) - rear * 0.4 + H.sit * 0.15;
  // K622（11/22 kaito「足軽・侍・騎馬の見た目と動き」）：止まった騎馬の列が、首の高さも向きも全部そろって置物の並びに見えた（長篠 874×402）。
  //   止まっている間だけ、一頭ずつ数秒ごとに首を少し横へ向け・上げ下げする（±0.3・−0.05〜+0.17）。動き出せば真っ直ぐへ戻る
  H.lookT = (H.lookT ?? Math.random() * 4) - dt;
  if (H.lookT <= 0) { H.lookT = 3 + Math.random() * 6; H.lookY = (Math.random() - 0.5) * 0.6; H.lookP = (Math.random() - 0.3) * 0.24; }
  const still = 1 - moving;
  H.neck.rotation.x += (neckWant + (H.lookP || 0) * still - H.neck.rotation.x) * Math.min(1, dt * 12);
  H.neck.rotation.y += ((H.lookY || 0) * still - H.neck.rotation.y) * Math.min(1, dt * 1.6);
  // 尾：遅れて揺れる（ばね）。駆けると持ち上がる
  const tailWant = 0.35 + Math.min(0.3, speed * 0.03) + (moving ? Math.sin(H.phase * T2) * 0.08 : 0);
  H.tailV += ((tailWant - H.tailA) * 40 - H.tailV * 6) * dt;
  H.tailA += H.tailV * dt;
  H.tail.rotation.x = H.tailA;
  H.tail.rotation.z = Math.sin(H.idle * 1.7) * (moving ? 0.05 : 0.15) + (moving ? 0 : Math.max(0, Math.sin(H.idle * 0.37)) ** 8 * 0.5 * Math.sin(H.idle * 9));
  // 耳：止まっている時はあちこちへ向け、駆ける時は後ろへ寝かせる
  if (H.ears) {
    H.earT -= dt;
    if (H.earT <= 0) { H.earT = 1 + Math.random() * 3; H.earA = [(Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 1.2]; }
    H.ears.forEach((E, i) => {
      const wy = moving && speed > 5 ? 0 : H.earA[i] * (moving ? 0.3 : 1);
      const wx = moving && speed > 5 ? -0.7 : 0;
      E.rotation.y += ((i ? -1 : 1) * wy - E.rotation.y) * Math.min(1, dt * 6);
      E.rotation.x += (wx - E.rotation.x) * Math.min(1, dt * 6);
    });
  }
  procSeat(H);
}
// 今の形の馬の鞍の動き（竿立ち・背の弾み・前後の傾き）を、乗り手を載せる行列にする
const _sq = new THREE.Quaternion(), _sv = new THREE.Vector3(), _s1 = new THREE.Vector3(1, 1, 1), _sm = new THREE.Matrix4(), _se = new THREE.Euler();
function procSeat(H) {
  H.pose.updateMatrix();
  _sv.copy(H.body.position).multiplyScalar(HORSE_K);
  _sm.compose(_sv, _sq.setFromEuler(_se.set(H.body.rotation.x, 0, 0)), _s1);
  H.seat.multiplyMatrices(H.pose.matrix, _sm);
}
// 討たれた馬：前へ崩れてから右の脇腹を下に倒れる（骨の入った馬の倒れ方と同じ向き）
function procDeath(H, dt) {
  H.deadT += dt;
  const k = Math.min(1, Math.max(0, (H.deadT - 0.5) / 1.1)), e = k * k * (3 - 2 * k);
  const px = -0.35;   // 倒れる支点（地面の上、右の脚の外）
  const a = e * Math.PI / 2 * 0.96;
  // はじめの半秒：前の膝が折れて鼻先から沈む。横倒しになるにつれ戻す
  const kb = Math.min(1, H.deadT / 0.4) * (1 - e), bk = kb * kb * (3 - 2 * kb);
  H.pose.rotation.set(0.2 * bk, 0, a);
  H.pose.position.set(px - px * Math.cos(a), -px * Math.sin(a) - e * 0.05 - 0.28 * bk, 0);
  // 12/28 K1756 C2（文句表 1-2-11 倒れた馬が脚を棒のように真横へ突っ張った置物 14 戦）：倒れるにつれ膝と飛節を畳み、上側の脚を地面へ垂らす。折れ方は馬ごと・脚ごとに散らす
  if (C2_ON && C2U.value) {
    const sd = H.c2s ?? (H.c2s = Math.random() * 10), kk = Math.min(1, dt * 6);
    H.legs.forEach((L, i) => {
      const v = 0.65 + 0.7 * Math.abs(Math.sin(sd + i * 2.4)), fr = i < 2, up = i % 2 === 0;
      const x = fr ? (0.15 - 0.9 * bk) * (1 - e) - 0.45 * v * e : 0.15 * (1 - e) + 0.12 * v * e;
      L.rotation.x += (x - L.rotation.x) * kk;
      L.rotation.z += ((up ? -0.30 : -0.06) * e - L.rotation.z) * kk;
      if (H.lowers) H.lowers[i].rotation.x += ((fr ? 1.15 * v : -0.75 * v) * e - H.lowers[i].rotation.x) * kk;
    });
  } else { if (C2_ON) H.legs.forEach((L, i) => { L.rotation.z = 0; if (H.lowers) H.lowers[i].rotation.x = 0; });
  H.legs.forEach((L, i) => { L.rotation.x += ((i < 2 ? 0.15 - 0.9 * bk : 0.15) - L.rotation.x) * Math.min(1, dt * 6); }); }
  H.neck.rotation.x += (0.3 * e - H.neck.rotation.x) * Math.min(1, dt * 3);
  if (C2_ON) H.neck.rotation.z += ((C2U.value ? 0.32 * e : 0) - H.neck.rotation.z) * Math.min(1, dt * 3);   // 首を地面へ垂らす（頭が 0.2〜0.27m 浮いていた）
  procSeat(H);
}

// ---------------- 僧兵（延暦寺・興福寺の衆徒） ----------------
// 墨染めの直綴（袖が広く、裾は脛まで）に、五条袈裟を左の肩から右の脇へ斜めに掛ける。脛巾に草鞋
// 頭は裹頭（袈裟の布で頭を包み、目のまわりだけを細く出す）。数人に一人は鉢巻か兜。裹頭の色は白・生成り・薄茶
const SOHEI_ROBE = [0x1e1c1a, 0x292623, 0x222120, 0x322e2a, 0x1b1a18, 0x2c2925];
// K0102SO（1/02）：0xd3c8ad・0xb8a687・0xc7b692 は近くで黄ばんだ頭巾に見えた（裹頭は白い布）→ 白〜生成りの幅へ。?k0102so=0 で前
const SOHEI_KATO = (typeof location !== 'undefined' && /[?&]k0102so=0(&|$)/.test(location.search || '')) ? [0xe2dccf, 0xd3c8ad, 0xb8a687, 0xdcd4c2, 0xc7b692, 0xe7e2d6] : [0xe2dccf, 0xdbd4c3, 0xd2cab9, 0xdcd4c2, 0xd7cfbd, 0xe7e2d6];
const SOHEI_KESA = [0x8a6a3a, 0x6b4c2c, 0x9e8150, 0x5c4b3a, 0x7a5a30, 0x8f7a58];
const SOHEI_HABAKI = [0xd2cab6, 0xbfb49a, 0xa89d86];
// K300（11/15 Fable）：色を決めていない小袖の兵（長島の門徒など）は、洗いざらしで土に汚れた生成りの麻を四通り。
//   前の 0xe6e0d0 は新しい白い布で、寄りで光る白い人形（イラスト）に見えた（長島・before_naga_ikko.jpg）
const KOSODE_WORN = [0xb3a58a, 0xa69779, 0xbbad92, 0x9d8f73];
// 見た目の値を僧兵の装いにそろえる（何度通しても同じ）
export function soheiLook(look) {
  if (!look || !look.sohei || look.soheiV != null) return look;
  // 小袖姿：甲冑も袈裟も無い。白・生成りの小袖に帯（腰に刀）。頭は髷のまま（bozu は剃った頭）
  if (look.kosode) return {
    // 11/18 クラウドし：kazuki（色）を渡した小袖姿だけ、頭から被衣（かずき）を被る（本能寺の女房衆。裹頭の形を使い回す）
    ...look, sohei: 1, soheiV: 9, monk: look.bozu ? 1 : 0, tier: 0, hat: look.kazuki ? 'kato' : 'none',
    cloth: look.kosodeCol || KOSODE_WORN[((look.vi || 0) % 4 + 4) % 4], kesa: 0, kato: look.kazuki || 0, armor: 0x1e1c1a, lace: 0x4a4038, kote: 0, sode: false, haori: 0, horo: 0, menpo: 0, tenugui: false, saya: false, trim: 0, left: null, haramaki: false,
  };
  const vi = (look.vi || 0) % 6, f = typeof look.face === 'number' ? look.face : 0;
  const lead = (look.tier ?? 0) >= 2;   // 大将（正覚院豪盛など）は裹頭に金茶の袈裟
  const sv = lead ? 2 : (f * 5 + vi * 3 + 2) % 10;   // 0 鉢巻・1 兜・ほかは裹頭（十人に二人ほどが鉢巻か兜）
  return {
    ...look, sohei: 1, soheiV: sv, monk: 1, tier: 0,
    hat: sv === 0 ? 'hachimaki' : sv === 1 ? 'kabuto' : 'kato',
    kato: lead ? 0xe7e2d6 : SOHEI_KATO[(vi + f) % 6], kesa: lead ? 0xa8893f : SOHEI_KESA[(vi * 2 + f) % 6], cloth: SOHEI_ROBE[vi],
    armor: 0x1e1c1a, lace: 0x4a4038, kote: 0, sode: false, haori: 0, horo: 0, menpo: 0, tenugui: false, saya: false, trim: 0, left: null,
    haramaki: sv === 1 || sv % 3 === 2,   // 衣の下に腹巻を着る者（襟元から少しのぞく）
  };
}
// 形の面を裏返す（布の裏を内から見せる）
function flipG(g) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; } g.computeVertexNormals(); return g; }
// 細い帯：点の列 pts に沿い、表の向き ns（点ごと）で、幅 w・厚み t の板
function ribbon(pts, ns, w, t) {
  const pos = [], idx = [], n = pts.length;
  const tg = new THREE.Vector3(), nr = new THREE.Vector3(), sd = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    tg.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (tg.lengthSq() < 1e-12) tg.set(0, -1, 0);
    tg.normalize();
    nr.set(...ns[i]).normalize();
    sd.crossVectors(nr, tg);
    if (sd.lengthSq() < 1e-12) sd.set(1, 0, 0);
    sd.normalize();
    nr.crossVectors(tg, sd).normalize();
    for (const [u, v] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) pos.push(p[0] + (sd.x * u * w + nr.x * v * t) / 2, p[1] + (sd.y * u * w + nr.y * v * t) / 2, p[2] + (sd.z * u * w + nr.z * v * t) / 2);
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4, c = a + 4, d = b + 4; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// 色に陰を掛ける（頂点ごと。布の重なりの影・目の窓の奥の影）
function shadeG(g, sh) {
  for (const k of ['color', 'col2']) { const a = g.attributes[k].array; for (let i = 0; i < sh.length; i++) { a[i * 3] *= sh[i]; a[i * 3 + 1] *= sh[i]; a[i * 3 + 2] *= sh[i]; } }
  return g;
}
const darker = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();

// 頭の包みの下地：頭の点の群れを、頭の中心 C から見た向きごとの一番外の長さにし、なめらかにする
// （目のくぼみや鼻の脇に布が落ちず、鼻の上は布が橋になって覆う）。返すのは (θ, φ) → 長さ
export function headEnvelope(pts, C, NT = 48, NP = 28) {
  const g = new Float32Array(NT * NP);
  for (let i = 0; i < pts.length; i += 3) {
    const dx = pts[i] - C.x, dy = pts[i + 1] - C.y, dz = pts[i + 2] - C.z;
    const r = Math.hypot(dx, dy, dz);
    if (r < 1e-4) continue;
    const a = Math.min(NT - 1, Math.floor((Math.atan2(dx, dz) + Math.PI) / (Math.PI * 2) * NT));
    const b = Math.min(NP - 1, Math.max(0, Math.floor((Math.asin(dy / r) + Math.PI / 2) / Math.PI * NP)));
    if (r > g[b * NT + a]) g[b * NT + a] = r;
  }
  const cell = (G, a, b) => G[Math.min(NP - 1, Math.max(0, b)) * NT + ((a % NT) + NT) % NT];
  // 空の升は隣から埋める
  for (let it = 0; it < 40; it++) {
    let empty = 0; const h = g.slice();
    for (let b = 0; b < NP; b++) for (let a = 0; a < NT; a++) if (!g[b * NT + a]) { const m = Math.max(cell(g, a + 1, b), cell(g, a - 1, b), cell(g, a, b + 1), cell(g, a, b - 1)); h[b * NT + a] = m; if (!m) empty++; }
    g.set(h);
    if (!empty) break;
  }
  // 一番外を一升ずつ広げてから、ぼかす（元の面より内へは入れない）
  const h = g.slice();
  for (let b = 0; b < NP; b++) for (let a = 0; a < NT; a++) { let m = 0; for (let db = -1; db <= 1; db++) for (let da = -1; da <= 1; da++) m = Math.max(m, cell(g, a + da, b + db)); h[b * NT + a] = m; }
  for (let k = 0; k < 2; k++) { const q = h.slice(); for (let b = 0; b < NP; b++) for (let a = 0; a < NT; a++) { let s = 0; for (let db = -1; db <= 1; db++) for (let da = -1; da <= 1; da++) s += cell(q, a + da, b + db); h[b * NT + a] = Math.max(g[b * NT + a], s / 9); } }
  return (th, ph) => {
    const fa = (th + Math.PI) / (Math.PI * 2) * NT - 0.5, fb = Math.min(NP - 1, Math.max(0, (ph + Math.PI / 2) / Math.PI * NP - 0.5));
    const a0 = Math.floor(fa), b0 = Math.floor(fb), ta = fa - a0, tb = fb - b0;
    return (cell(h, a0, b0) * (1 - ta) + cell(h, a0 + 1, b0) * ta) * (1 - tb) + (cell(h, a0, b0 + 1) * (1 - ta) + cell(h, a0 + 1, b0 + 1) * ta) * tb;
  };
}

// 裹頭：R(θ, φ) は頭の中心 C から頭の面までの長さ。布は一回り外に沿い、額と頬・顎の下に巻きの重なり（段）としわ
// 目の窓（win：中心 x, y と半幅 hw・半高 hh）は細い横長で、布の縁が内へ折れ込み、奥は影。後ろで結び、端が背へ垂れる。首から肩・胸へ布が垂れる
// o：col 色・vi 作り分け・hi 細かさ・drop 垂れの長さ
export function katoGeometry(R, C, o) {
  const { col, vi = 0, hi = true, win, drop = 1 } = o;
  const off = 0.007;
  const parts = [];
  const NU = hi ? 64 : 20, NV = hi ? 26 : 10;
  const ths = []; for (let i = 0; i <= NU; i++) ths.push(faceTh(i / NU));
  let phs = []; for (let j = 0; j <= NV; j++) phs.push(-Math.PI / 2 + Math.PI * j / NV);
  // 目の窓の上下は細かく割る（縁がぎざぎざにならないよう）
  const rE = R(0, 0.05) + off;
  const pE0 = Math.asin((win.y - win.hh - C.y) / rE), pE1 = Math.asin((win.y + win.hh - C.y) / rE);
  for (let k = -2; k <= 12; k++) phs.push(pE0 + (pE1 - pE0) * k / 10);
  phs = phs.filter((p) => p >= -Math.PI / 2 && p <= Math.PI / 2).sort((a, b) => a - b).filter((p, i, a) => i === 0 || p - a[i - 1] > 0.004);
  const yTop = win.y + win.hh, yBot = win.y - win.hh;
  const saw = (q) => q - Math.floor(q);
  const pos = [], uv = [], sh = [], opening = [], idx = [];
  const NW = ths.length, NH = phs.length;
  // K744（12/02 クラウド）：一点の作りを関数に。窓の縁の点を輪郭へ寄せる時に、寄せた先の (th, ph) で作り直す
  const vert = (i, j, th, ph) => {
    const c = Math.cos(ph), dx = Math.sin(th) * c, dy = Math.sin(ph), dz = Math.cos(th) * c;
    const r = R(th, ph) + off;
    const x = C.x + dx * r, y = C.y + dy * r;
    // 目の窓：正面の細い横長（端は細く）
    const fr = sm(0.45, 0.7, dz);
    const ex = (x - win.x) / win.hw, ey = (y - win.y) / win.hh;
    // 窓は細い杏の形：真ん中が高く、目尻へ細くなり、端は丸い
    const ey2 = ey / Math.max(0.25, 1 - 0.5 * ex * ex) - 0.18 * (1 - ex * ex);
    const e = ex * ex + ey2 * ey2;
    const m = fr * (1 - sm(0.7, 1.15, e));
    // 巻きの重なり：額の段は後ろの結びへ下がり、目の下・顎の段は後ろへ上がる。頭の上は張って滑らか
    const bk = (1 - Math.cos(th)) / 2;
    const qU = (y - yTop - 0.004 + 0.05 * bk) / 0.024, qL = (yBot - 0.003 + 0.055 * bk - y) / 0.022;
    const wU = sm(0, 0.5, qU) * (1 - sm(C.y + 0.07, C.y + 0.11, y));
    const wL = sm(0, 0.5, qL) * sm(C.y - 0.24, C.y - 0.17, y);
    let dr = 0.0058 * (wU * (1 - saw(qU)) + wL * (1 - saw(qL)));
    let s = 1 - 0.42 * (wU * sm(0.7, 1, saw(qU)) + wL * sm(0.7, 1, saw(qL)));
    if (hi) {
      // しわ：巻いた向きに細かく。谷は影
      const wr = Math.sin(th * 19 + y * 90 + vi) + 0.6 * Math.sin(th * 31 - y * 170 + vi * 2);
      dr += 0.0013 * wr * (0.35 + wU + wL);
      s *= 1 + 0.06 * wr * (0.4 + wU + wL);
      // 頭の上：布が後ろの結びへ引かれて寄るしわ（結びから放つ筋）
      const kx = Math.atan2(dx, -dz), crown = sm(C.y + 0.05, C.y + 0.12, y) + 0.5 * bk * (1 - wU - wL);
      const pl = Math.sin(kx * 9 + dy * 4 + vi);
      dr += 0.0016 * pl * crown; s *= 1 + 0.07 * pl * crown;
      // 布の汚れと色むら（手で織った麻・木綿の、揃わない地）
      const h = Math.sin(i * 12.9898 + j * 78.233 + vi) * 43758.5453;
      s *= 0.95 + 0.07 * (h - Math.floor(h)) - 0.06 * sm(C.y - 0.05, C.y - 0.2, y);
    }
    // 窓の縁は盛り上がって目の上下にかかり（上の縁は厚く）、内へ折れ込む。奥は影
    const lip = (y > win.y ? 0.0065 : 0.0045) * Math.sin(Math.PI * Math.min(1, m / 0.5)) * (m < 0.5 ? 1 : 0);
    dr += lip - 0.008 * sm(0.3, 1, m);
    s *= (1 - 0.72 * sm(0.12, 0.6, m)) * (1 - (y < win.y ? 0.18 : 0) * sm(0.05, 0.35, m) * (m < 0.5 ? 1 : 0));
    const rr = r + dr;
    const tri = (q) => 1 - Math.abs((((q % 2) + 2) % 2) - 1);
    return [C.x + dx * rr, C.y + dy * rr, C.z + dz * rr, tri((th + Math.PI) * 7), tri((y - C.y) * 60 + (hi ? 0.3 * Math.sin(th * 3) : 0)), s, m];
  };
  const put = (k, V) => { pos[k * 3] = V[0]; pos[k * 3 + 1] = V[1]; pos[k * 3 + 2] = V[2]; uv[k * 2] = V[3]; uv[k * 2 + 1] = V[4]; sh[k] = V[5]; opening[k] = V[6]; };
  for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) put(j * NW + i, vert(i, j, ths[i], phs[j]));
  // 黒いへこみで目を代用せず、布の面を抜いて中の顔を見せる。縁の折り返しは残す。
  // K744（12/02 クラウド・僧兵の裹頭の窓の縁がぎざぎざに裂けて見えた）：三角を丸ごと抜くと縁が升の段になる。
  //   一点でも布の側（開き 0.55 未満）にある三角は残し、窓の側の点を窓の中心から外へ、開きが 0.55 になる輪郭の上まで寄せる。?k744kato=0 で前
  const OLD = /[?&]k744kato=0(&|$)/.test(globalThis.location?.search || ''), TH = 0.55;
  const m0 = opening.slice(), snap = new Uint8Array(NW * NH);
  for (let j = 0; j < NH - 1; j++) for (let i = 0; i < NW - 1; i++) {
    const a = j * NW + i, b = a + 1, cc = a + NW, d = cc + 1;
    for (const t of [[a, b, cc], [b, d, cc]]) {
      if (OLD ? (m0[t[0]] + m0[t[1]] + m0[t[2]]) / 3 < TH : Math.min(m0[t[0]], m0[t[1]], m0[t[2]]) < TH) { idx.push(t[0], t[1], t[2]); for (const k of t) if (m0[k] >= TH) snap[k] = 1; }
    }
  }
  if (!OLD) {
    const ph0 = Math.asin(Math.max(-1, Math.min(1, (win.y - C.y) / rE))), th0 = Math.asin(Math.max(-1, Math.min(1, (win.x - C.x) / rE)));
    for (let k = 0; k < NW * NH; k++) if (snap[k]) {
      const i = k % NW, j = (k - i) / NW, dth = ths[i] - th0, dph = phs[j] - ph0;
      let lo = 1, hi2 = 1;
      for (let n = 0; n < 12 && vert(i, j, th0 + dth * hi2, ph0 + dph * hi2)[6] >= TH; n++) { lo = hi2; hi2 *= 1.25; }
      for (let n = 0; n < 10; n++) { const md = (lo + hi2) / 2; if (vert(i, j, th0 + dth * md, ph0 + dph * md)[6] >= TH) lo = md; else hi2 = md; }
      put(k, vert(i, j, th0 + dth * hi2, ph0 + dph * hi2));
    }
  }
  const hood = new THREE.BufferGeometry();
  hood.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  hood.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  hood.setIndex(idx); hood.computeVertexNormals();
  parts.push(shadeG(P(hood, col, { reg: 'cloth', dirt: 0.3 }), sh));
  // 後ろの結び目と、背へ垂れる二つの端
  const kph = -0.1, kr = R(Math.PI, kph) + off + 0.006;
  const kp = [C.x, C.y + Math.sin(kph) * kr, C.z - Math.cos(kph) * kr];
  const knotC = darker(col, 0.93);
  parts.push(P(at(ball(0.026, 0.02, 0.016, hi ? 8 : 5, hi ? 6 : 4), kp[0], kp[1], kp[2] - 0.006), knotC, { reg: 'cloth' }));
  if (hi) for (const sd of [-1, 1]) { const lp = ball(0.022, 0.011, 0.009, 8, 5); lp.rotateZ(sd * 0.5); parts.push(P(at(lp, kp[0] + sd * 0.024, kp[1] + 0.006, kp[2] - 0.002), knotC, { reg: 'cloth' })); }
  for (const sd of [-1, 1]) {
    const L = (0.2 + 0.05 * ((vi + (sd > 0 ? 1 : 0)) % 3)) * drop, pts = [], ns = [];
    for (let k = 0; k <= (hi ? 7 : 2); k++) { const t = k / (hi ? 7 : 2); pts.push([kp[0] + sd * (0.01 + 0.035 * t), kp[1] - 0.015 - L * t, kp[2] - 0.012 - 0.07 * t - 0.02 * Math.sin(t * Math.PI)]); ns.push([sd * 0.2, 0.25, -1]); }
    parts.push(P(ribbon(pts, ns, 0.048 - 0.008 * sd, 0.004), darker(col, 0.95), { dirt: 0.4 }));
  }
  // 首から肩・胸・背へ垂れる布（前は胸まで、後ろは肩甲骨まで、横は肩に載る）
  {
    const yT = C.y - 0.1;
    const topR = (th) => { let ph = -0.9; for (let k = 0; k < 4; k++) { const r = R(th, ph) + off; ph = Math.asin(Math.max(-1, Math.min(1, (yT - C.y) / r))); } return Math.cos(ph) * (R(th, ph) + off) + 0.004; };
    const dp = (u, v, inner) => {
      const th = -Math.PI + u * Math.PI * 2, f = Math.max(0, Math.cos(th)), b = Math.max(0, -Math.cos(th)), sdd = Math.abs(Math.sin(th));
      const len = (0.05 + 0.055 * f + 0.085 * b + 0.02 * sdd) * (0.85 + 0.15 * drop) + (hi ? 0.008 * Math.sin(th * 3 + vi) : 0);
      const r1 = 0.12 + 0.045 * f + 0.075 * b + 0.05 * sdd;
      const w = 1 - v;   // v は裾（0）から上（1）
      const r0_ = topR(th);
      const fold = hi ? 1 + 0.05 * w * Math.sin(th * 8 + vi) + 0.02 * w * Math.sin(th * 15 - vi) : 1;
      const rr = (r0_ + (r1 - r0_) * Math.pow(Math.max(0, w), 0.75)) * fold - (inner ? 0.006 : 0);
      return [C.x + Math.sin(th) * rr, yT - len * w, C.z + Math.cos(th) * rr];
    };
    parts.push(P(surf(hi ? 40 : 14, hi ? 5 : 2, (u, v) => dp(u, v, false)), col, { reg: 'cloth', dirt: 0.4 }));
    if (hi) parts.push(P(flipG(surf(40, 5, (u, v) => dp(u, v, true))), darker(col, 0.55), { reg: 'cloth' }));
  }
  return merge(parts);
}
// 遠目の兵（units.js の頭）に合わせた裹頭：頭の面の点から包みを作る
const KATO_F = { w: 1.04, jaw: 1, chin: 1, cheek: 1, gaunt: 0.5, brow: 1, nose: 1, nw: 1, neck: 1 };
function katoUnit(o, hi) {
  const k = 'kato|' + (o.kato || 0) + '|' + ((o.vi || 0) % 6) + (hi ? '|H' : '|L');
  if (geoCache.has(k)) return geoCache.get(k);
  const pts = [];
  for (let j = 0; j <= 24; j++) for (let i = 0; i <= 36; i++) pts.push(...headPt(faceTh(i / 36), (j / 24 - 0.5) * Math.PI * 0.999, KATO_F));
  const tip = headPt(0, -0.075, KATO_F);
  for (const dx of [-0.01, 0, 0.01]) pts.push(tip[0] + dx, tip[1], tip[2] + 0.024);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; for (const y of [1.43, 1.48, 1.52]) pts.push(Math.sin(a) * 0.062, y, 0.006 + Math.cos(a) * 0.062); }
  const R = headEnvelope(pts, HC, 40, 24);
  const vi = (o.vi || 0) % 6;
  const g = katoGeometry(R, HC, { col: o.kato || 0xe2dccf, vi, hi, win: { x: 0, y: 1.622, hw: 0.076, hh: 0.038 + 0.002 * (vi % 3) }, drop: [1, 1.15, 0.9, 1.25, 1.05, 0.95][vi] });
  geoCache.set(k, g);
  return g;
}
// 衣の上身の形（胴の高さ y での半径）
const ROBE_PROF = [[0.2, 0.86], [0.212, 0.95], [0.222, 1.05], [0.24, 1.18], [0.255, 1.3], [0.25, 1.37], [0.216, 1.425], [0.13, 1.462], [0.075, 1.478]];
function profAt(pr, y) {
  if (y <= pr[0][1]) return pr[0][0];
  for (let i = 1; i < pr.length; i++) if (y <= pr[i][1]) { const [r0, y0] = pr[i - 1], [r1, y1] = pr[i]; return r0 + (r1 - r0) * (y - y0) / (y1 - y0); }
  return pr[pr.length - 1][0];
}
// 僧兵の胴まわり：直綴の上身と裾、襟、五条袈裟、腰紐。腹巻の者は襟元に胴がのぞく。頭は裹頭（または鉢巻・兜）
// 12/12 クラウドし（重さ・本能寺 136秒の山）：lookParts は部位ごと（胴・草摺・袖・背・腰…）に七度ここを呼ぶが、どの部位でも全身の部品を一から作って
//   頼まれた部位だけを返していた（一つの姿で全身を七度作る・本能寺の寄せの 12 秒で 1.6 秒）。全身の部品は一度だけ作って覚え、部位ごとに束ねるだけにする
//   （束ねる部品も順も前と同じ＝出来る形は同じ）。?sohpt=0 で前
const SOHEI_PT = new Map(), SOHEI_PT_ON = !(typeof location !== 'undefined' && /[?&]sohpt=0(&|$)/.test(location.search));
function soheiBody(ck, o, hi, grp) {
  // 本能寺の小袖は近い姿でも肩と背の丸み・ひだを残す。形は共有する。
  if (o.honnoCloth) hi = true;
  DIRT = o.dirt ?? 0.55;
  const pk = grp ? ck.slice(0, ck.length - grp.length - 1) : ck;
  const PT = (SOHEI_PT_ON && SOHEI_PT.get(pk)) || soheiParts(o, hi);
  if (SOHEI_PT_ON && !SOHEI_PT.has(pk)) { SOHEI_PT.set(pk, PT); if (SOHEI_PT.size > 16) SOHEI_PT.delete(SOHEI_PT.keys().next().value); }
  const list = grp === 'nohead' ? [...PT.base, ...PT.torso, ...PT.hips] : grp ? PT[grp] : [...PT.base, ...PT.torso, ...PT.hips, ...PT.head];
  const g = list.length ? merge(list) : null;
  geoCache.set(ck, g);
  return g;
}
function soheiParts(o, hi) {
  const PT = { base: [], torso: [], hips: [], sodeP: [], sodeN: [], head: [], haori: [], back: [], koshi: [] };
  const r0 = BUILD[0];
  const robe = o.cloth || 0x222120, kesa = o.kesa || 0x8a6a3a;
  const rY = (y) => profAt(ROBE_PROF, Math.min(1.478, y)) * r0;
  const fold = (th, y) => hi ? 0.011 * Math.sin(th * 7 + 1.3) * sm(1.22, 0.9, y) + 0.004 * Math.sin(th * 13 - y * 20) : 0;
  const robePt = (th, y, add = 0) => { const r = rY(y) + fold(th, y) + add; return [Math.sin(th) * r, y, Math.cos(th) * r * 0.82]; };
  const onRobe = (x, y, add) => { const r = rY(y) + add; return [x, y, Math.sqrt(Math.max(0, r * r - x * x)) * 0.82]; };
  const out = (p) => [p[0], 0.2, p[2] * 1.45];
  // 衣の下（腰と肩）
  PT.base.push(P(at(new CylinderG41(0.19 * r0, 0.2 * r0, 0.2, hi ? 14 : 8), 0, 0.82, 0), robe, { reg: 'cloth' }));
  PT.base.push(P(at(ball(0.25 * r0, 0.07, 0.15 * r0, hi ? 14 : 8, 5), 0, 1.43, -0.005), robe, { reg: 'cloth' }));
  // 上身：肩から腰へ、帯の上で少したるむ。肩は衣が丸く覆う（体の肩が衣から出ないよう）
  PT.torso.push(P(at(ball((o.kosode ? 0.235 : 0.265) * r0, o.kosode ? 0.045 : 0.08, 0.165 * r0, hi ? 16 : 8, hi ? 6 : 4), 0, 1.435, -0.005), robe, { reg: 'cloth' }));
  PT.torso.push(P(surf(hi ? 32 : 12, hi ? 10 : 4, (u, v) => robePt(-Math.PI + u * Math.PI * 2, 0.86 + v * (1.478 - 0.86))), robe, { reg: 'cloth' }));
  // 襟：左の衿（上前）が右の腰へ、右の衿（下前）は胸で隠れる。内に白い襦袢の襟。襟の合わせの奥は襦袢（腹巻の者は胴）
  const xTop = (y) => -0.052 + 0.165 * (1.472 - y) / 0.5, xUnd = (y) => 0.052 - 0.075 * (1.472 - y) / 0.22;
  {
    const yX = 1.306;
    PT.torso.push(P(surf(hi ? 6 : 2, hi ? 6 : 2, (u, v) => { const y = yX + v * (1.472 - yX); return onRobe(xTop(y) + (xUnd(y) - xTop(y)) * u, y, 0.005); }), 0xd8d0bc, { reg: 'cloth', dirt: 0.4 }));
    if (o.haramaki) PT.torso.push(P(surf(hi ? 6 : 2, hi ? 4 : 1, (u, v) => { const y = yX - 0.01 + v * 0.1; return onRobe(xTop(y) + (xUnd(y) - xTop(y)) * u - 0.01 + 0.02 * u, y, 0.007); }), o.armor || 0x1e1c1a, { mk: MK.lac, reg: 'sugake', c2: o.lace || 0x4a4038, mk2: MK.cloth, rv: [0, 0.3] }));
    const line = (x0, y0, x1, y1, n, add) => { const pts = [], ns = []; for (let i = 0; i <= n; i++) { const t = i / n; const p = onRobe(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, add); pts.push(p); ns.push(out(p)); } return [pts, ns]; };
    const nn = hi ? 8 : 3;
    // 襦袢の襟（白く細く）と、衣の襟（黒く幅広く）
    PT.torso.push(P(ribbon(...line(0.052 - 0.016, 1.472, -0.035 - 0.016, 1.25, nn, 0.008), 0.014, 0.004), 0xd8d0bc, { reg: 'cloth', dirt: 0.5 }));
    PT.torso.push(P(ribbon(...line(0.052 + 0.004, 1.472, -0.035 + 0.004, 1.25, nn, 0.01), 0.034, 0.006), darker(robe, 0.8), { reg: 'cloth' }));
    PT.torso.push(P(ribbon(...line(-0.052 + 0.016, 1.472, 0.113 + 0.016, 0.97, nn, 0.011), 0.014, 0.004), 0xd8d0bc, { reg: 'cloth', dirt: 0.5 }));
    PT.torso.push(P(ribbon(...line(-0.052 - 0.004, 1.472, 0.113 - 0.004, 0.97, nn * 2, 0.014), 0.038, 0.006), darker(robe, 0.8), { reg: 'cloth' }));
    if (hi) {
      // 後ろの襟（首の後ろを回る）
      const pts = [], ns = [];
      for (let k = 0; k <= 10; k++) { const th = Math.PI * 0.35 + k / 10 * Math.PI * 1.3; const p = robePt(th, 1.462, 0.012); pts.push(p); ns.push([p[0], 0.6, p[2]]); }
      PT.torso.push(P(ribbon(pts, ns, 0.034, 0.006), darker(robe, 0.8), { reg: 'cloth' }));
    }
  }
  // 腰紐（細い組紐）
  {
    const pts = [], ns = [];
    for (let k = 0; k <= (hi ? 28 : 10); k++) { const th = -Math.PI + k / (hi ? 28 : 10) * Math.PI * 2; const p = robePt(th, 0.95, 0.01); pts.push(p); ns.push([p[0], 0, p[2]]); }
    PT.torso.push(P(ribbon(pts, ns, 0.016, 0.008), 0x6e6450, { reg: 'cord' }));
    if (hi) for (const sd of [-1, 1]) PT.torso.push(P(limb([-0.08, 0.95, 0.18], [-0.08 + sd * 0.02, 0.84, 0.19], 0.005, 0.004, 4), 0x6e6450, { reg: 'cord' }));
  }
  // 五条袈裟：左の肩から右の脇へ斜めに掛ける布の帯。厚み（表と裏）、縁取り、条の縫い目、しわ（小袖姿は袈裟の代わりに幅の広い帯）
  if (o.kosode) {
    const pts = [], ns = [];
    // K416（11/20 kaito「白い装束の形がおかしい」）：本能寺の寝間着は幅の狭い細帯を腰骨に低く締める（武家の小袖の細帯。幅広の帯は女物・後の世）
    const oy = o.honnoCloth ? 0.975 : 0.98;
    for (let k = 0; k <= (hi ? 28 : 10); k++) { const th = -Math.PI + k / (hi ? 28 : 10) * Math.PI * 2; const p = robePt(th, oy, o.honnoCloth ? 0.024 : 0.014); pts.push(p); ns.push([p[0], 0, p[2]]); }
    PT.torso.push(P(ribbon(pts, ns, o.honnoCloth ? 0.05 : 0.085, 0.012), o.obi || 0x3a2e26, { reg: 'cloth', dirt: 0.3 }));
    if (o.honnoCloth) {
      // 着せる前に帯と同じ胴の部品へ結びを入れる。骨への変換後も背に付く。
      const back = robePt(Math.PI, oy, 0.03)[2];
      PT.torso.push(P(at(ball(0.05, 0.026, 0.024, 10, 6), 0, oy, back), o.obi || 0x3a2e26, { reg: 'cloth', dirt: 0.3 }));
      for (const sd of [-1, 1]) PT.torso.push(P(at(ball(0.02, 0.06, 0.012, 8, 5), sd * 0.03, oy - 0.06, back + 0.006, 0, 0, sd * 0.3), o.obi || 0x3a2e26, { reg: 'cloth', dirt: 0.3 }));
    }
  } else {
    const yK = (th) => { let y = 1.19; for (let k = 0; k < 5; k++) y = Math.min(1.375, 1.19 - 0.82 * Math.sin(th) * rY(y)); return y - 0.012 * Math.max(0, Math.cos(th)); };
    const hw = 0.078;
    const kp = (th, v, add) => { const y = Math.min(1.452, yK(th) + (v - 0.5) * 2 * hw); const w = hi ? 0.003 * Math.sin(th * 11 + v * 5) + 0.002 * Math.sin(th * 23) : 0; return robePt(th, y, 0.014 + add + w); };
    const nu = hi ? 48 : 16;
    PT.torso.push(P(surf(nu, hi ? 3 : 1, (u, v) => kp(-Math.PI + u * Math.PI * 2, v, 0)), kesa, { reg: 'cloth', dirt: 0.45 }));
    if (hi) PT.torso.push(P(flipG(surf(nu, 1, (u, v) => kp(-Math.PI + u * Math.PI * 2, v, -0.007))), darker(kesa, 0.6), { reg: 'cloth' }));
    const edge = darker(kesa, 0.55);
    for (const v of [0, 1]) {
      const pts = [], ns = [];
      for (let k = 0; k <= nu; k++) { const th = -Math.PI + k / nu * Math.PI * 2; const p = kp(th, v, -0.003); pts.push(p); ns.push([p[0], 0, p[2]]); }
      PT.torso.push(P(ribbon(pts, ns, 0.018, 0.012), edge, { reg: 'cloth', dirt: 0.5 }));
    }
    if (hi) for (let k = 0; k < 15; k++) {
      const th = -Math.PI + (k + 0.5) / 15 * Math.PI * 2, pts = [], ns = [];
      for (let i = 0; i <= 3; i++) { const p = kp(th, 0.06 + 0.88 * i / 3, 0.001); pts.push(p); ns.push([p[0], 0, p[2]]); }
      PT.torso.push(P(ribbon(pts, ns, 0.006, 0.003), darker(kesa, 0.75), { reg: 'cord' }));
    }
  }
  // 裾：腰から腿の中ほどまで、ひだを寄せて広がる（その下は脚の衣が脛まで続く）。右の前の合わせの線
  {
    const sk = (u, v, inner) => { const th = -Math.PI + u * Math.PI * 2, y = 0.58 + v * (0.97 - 0.58), k = (0.97 - y) / 0.39; const r = (0.212 + (o.bankCloth ? 0.04 : o.honnoCloth ? 0.042 : 0.075) * k) * r0 * (1 + (hi ? 0.035 * Math.sin(th * 6 + 0.5) * k + 0.012 * Math.sin(th * 13) * k : 0)) - (inner ? 0.006 : 0); return [Math.sin(th) * r, y, Math.cos(th) * r * 0.9]; };
    PT.hips.push(P(surf(hi ? 32 : o.bankCloth ? 14 : 10, hi ? 4 : o.bankCloth ? 2 : 1, (u, v) => sk(u, v, false)), robe, { reg: 'cloth' }));
    if (hi) {
      PT.hips.push(P(flipG(surf(32, 2, (u, v) => sk(u, v, true))), darker(robe, 0.5), { reg: 'cloth' }));
      const pts = [], ns = [];
      for (let i = 0; i <= 4; i++) { const v = 1 - i / 4; const p = sk(0.5 + 0.07 + 0.015 * (1 - v), v, false); pts.push([p[0], p[1], p[2] + 0.004]); ns.push([p[0], 0, p[2]]); }
      PT.hips.push(P(ribbon(pts, ns, 0.012, 0.006), darker(robe, 0.75), { reg: 'cloth' }));
    }
  }
  // 頭：裹頭は頭の形に合わせて作る。鉢巻・兜は兵と同じ形
  if (o.hat === 'kato') PT.head.push(katoUnit(o, hi).clone());
  else hatParts(o, PT.head, hi);
  // 容斎屏風に見える朱の頬当。ほかの小袖・僧兵には付けない。
  if (o.face === 'g:大谷吉継' && o.kosode && o.menpo) menpoParts(o, PT.head, hi);
  return PT;
}
// 脚の衣：腿から膝の下まで、広く垂れる（裾の続き）
function soheiThigh(o, hi) {
  if (o.honnoCloth) hi = true;
  const k = 'sthigh' + (o.cloth || 0) + '|' + (hi ? 1 : 0) + (o.bankCloth ? '|岸の小袖' : '') + (o.honnoCloth ? '|寝間着' : '');
  if (geoCache.has(k)) return geoCache.get(k);
  DIRT = o.dirt ?? 0.6;
  const robe = o.cloth || 0x222120;
  const tb = (u, v, inner) => { const th = -Math.PI + u * Math.PI * 2, y = -0.44 + v * 0.56, t = (0.12 - y) / 0.56; const r = (o.bankCloth ? 0.105 + 0.018 * t : o.honnoCloth ? 0.112 + 0.012 * t : 0.128 + 0.04 * t) * (1 + (hi ? 0.045 * Math.sin(th * 5 + 1) * t : 0)) - (inner ? 0.006 : 0); return [Math.sin(th) * r, y, Math.cos(th) * r * 0.95 + 0.01]; };
  const P_ = [P(surf(hi ? 16 : o.bankCloth ? 10 : 7, hi ? 4 : o.bankCloth ? 2 : 1, (u, v) => tb(u, v, false)), robe, { reg: 'cloth' })];
  if (hi) P_.push(P(flipG(surf(16, 2, (u, v) => tb(u, v, true))), darker(robe, 0.5), { reg: 'cloth' }));
  const g = merge(P_);
  geoCache.set(k, g);
  return g;
}
// 脛：衣の裾が脛の上までかかり、その下は脛巾（白っぽい布を巻き、上下を紐で結ぶ）
function soheiShin(o, hi, part) {
  const vi = (o.vi || 0) % 3;
  const k = 'sshin' + (o.cloth || 0) + '|' + vi + '|' + (hi ? 1 : 0) + (part || '') + (o.bankCloth ? '|岸の小袖' : '') + (o.honnoCloth ? '|寝間着' : '');
  if (geoCache.has(k)) return geoCache.get(k);
  if (o.honnoCloth) {
    // K416：寝所から出た寝間着の小袖は、裾が脛を覆って足首の上まで垂れる。脛巾・紐は無し（僧兵・門徒の旅装の形を使っていた）
    DIRT = o.dirt ?? 0.5;
    const robe = o.cloth || 0x222120, Q = [];
    const hm = (u, v, inner) => { const th = -Math.PI + u * Math.PI * 2, y = -0.26 + v * 0.3, t = 1 - v; const r = 0.112 + 0.014 * t + 0.005 * Math.sin(th * 5 + 1 + t * 2) - (inner ? 0.006 : 0); return [Math.sin(th) * r, y, Math.cos(th) * r * 0.95 + 0.012]; };
    Q.push(P(surf(16, 3, (u, v) => hm(u, v, false)), robe, { reg: 'cloth' }));
    Q.push(P(flipG(surf(16, 2, (u, v) => hm(u, v, true))), darker(robe, 0.5), { reg: 'cloth' }));
    // 裾の縁（くけた折り返し）
    { const pts = [], ns = []; for (let i = 0; i <= 16; i++) { const p = hm(i / 16, 0, false); pts.push([p[0] * 1.01, p[1] + 0.008, p[2] * 1.01]); ns.push([p[0], 0, p[2]]); } Q.push(P(ribbon(pts, ns, 0.014, 0.004), darker(robe, 0.86), { reg: 'cloth' })); }
    if (!part) { const f = shinGeometry({ ...o, sohei: 0 }, hi, 'foot'); if (f) Q.push(f.clone()); }
    const g = merge(Q);
    geoCache.set(k, g);
    return g;
  }
  DIRT = o.dirt ?? 0.85;
  const robe = o.cloth || 0x222120, hb = SOHEI_HABAKI[vi];
  const P_ = [];
  if (!part) P_.push(P(limb([0, 0, 0], [0, -0.3, -0.01], 0.066, 0.05, hi ? 10 : 6), robe, { reg: 'cloth', flipV: true }));
  const hm = (u, v, inner) => { const th = -Math.PI + u * Math.PI * 2, y = -0.15 + v * 0.19; const r = (o.bankCloth ? 0.117 : 0.162) + 0.006 * (1 - v) + (hi ? 0.007 * Math.sin(th * 5 + 1) : 0) - (inner ? 0.006 : 0); return [Math.sin(th) * r, y, Math.cos(th) * r * 0.95 + 0.012]; };
  P_.push(P(surf(hi ? 16 : o.bankCloth ? 10 : 7, 1, (u, v) => hm(u, v, false)), robe, { reg: 'cloth' }));
  if (hi) P_.push(P(flipG(surf(16, 1, (u, v) => hm(u, v, true))), darker(robe, 0.5), { reg: 'cloth' }));
  P_.push(P(limb([0, -0.1, 0.0], [0, -0.285, -0.008], 0.07, 0.057, hi ? 10 : 6), hb, { reg: 'cloth', flipV: true }));
  if (hi) for (const y of [-0.12, -0.27]) P_.push(P(at(new TorusG41(y > -0.2 ? 0.069 : 0.058, 0.004, 4, 12), 0, y, -0.004, Math.PI / 2), 0x4a4034, { reg: 'cord' }));
  if (!part) { const f = shinGeometry({ ...o, sohei: 0 }, hi, 'foot'); if (f) P_.push(f.clone()); }
  const g = merge(P_);
  geoCache.set(k, g);
  return g;
}
// 腕：直綴の広い袖。二の腕はゆるい筒、肘から先は大きく、下（腕の後ろ）へ袂が垂れる。手は袖口から
function soheiArm(o, sd, hi, part) {
  if (o.honnoCloth) hi = true;
  const k = 'sarm' + (o.cloth || 0) + '|' + (o.skin || 0) + '|' + sd + '|' + (hi ? 1 : 0) + (part || '') + (o.bankCloth ? '|岸の小袖' : '') + (o.kosode ? '|小袖' : '') + (o.honnoCloth ? '|寝間着' : '');
  if (geoCache.has(k)) return geoCache.get(k);
  DIRT = o.dirt ?? 0.6;
  const robe = o.cloth || 0x222120, skin = o.skin || 0xb58c68;
  const P_ = [];
  // K416：寝間着の肩は袖付けがなで肩に落ちる（肩の玉が綿入れの肩当てのように張り出していた）
  if (!part || part === 'upper') P_.push(P(at(o.honnoCloth ? ball(0.056, 0.05, 0.058, 10, 6) : ball(0.07, 0.075, 0.07, hi ? 10 : 6, 6), 0, -0.02, 0), robe, { reg: 'cloth' }));
  if (!part || part === 'upper') {
    // 小袖は肩から肘へ落ちる細い筒。僧衣の大きな袂とは形を分ける。
    const up = (u, v, inner) => { const a = -Math.PI + u * Math.PI * 2, y = -0.29 + v * 0.3, t = (0.01 - y) / 0.3; const r = (o.honnoCloth ? 0.056 + 0.006 * t : o.kosode ? 0.065 + 0.012 * Math.sin(t * Math.PI) : 0.078 + 0.016 * t) + 0.004 * Math.sin(a * 5 + t * 2) * Math.sin(t * Math.PI) - (inner ? 0.005 : 0); return [Math.sin(a) * r, y, Math.cos(a) * r - 0.012 * t * Math.max(0, -Math.cos(a))]; };
    P_.push(P(surf(hi ? 14 : 6, hi ? 3 : 1, (u, v) => up(u, v, false)), robe, { reg: 'cloth' }));
  }
  if (!part || part === 'fore') {
    const fo = (u, v, inner) => {
      const a = -Math.PI + u * Math.PI * 2, y = -0.5 + v * 0.27, t = Math.max(0, Math.min(1, (-0.23 - y) / 0.27));   // 丸めの誤差で負にならないよう（負の累乗は NaN）
      const r = (o.kosode ? 0.074 - 0.022 * t : o.bankCloth ? 0.082 + 0.012 * t : 0.092 + 0.03 * t) + (hi ? 0.006 * Math.sin(a * 5 + t * 3) : 0) - (inner ? 0.006 : 0);
      // K416：寝間着の小袖は袖口が細く、その下に丸い袂が平たく垂れる
      const bag = (o.honnoCloth ? 0.016 + 0.05 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.9) : o.kosode ? 0.012 + 0.025 * Math.sin(t * Math.PI) : o.bankCloth ? 0.015 + 0.045 * Math.pow(t, 0.8) : 0.025 + 0.13 * Math.pow(t, 0.8)) * Math.pow(Math.max(0, -Math.cos(a)), 1.4);
      return [Math.sin(a) * r * (1 - (o.honnoCloth ? 0.45 : 0.25) * Math.max(0, -Math.cos(a)) * t), y - 0.02 * bag / 0.15, Math.cos(a) * r - bag];
    };
    P_.push(P(surf(hi ? 18 : o.bankCloth ? 10 : 7, hi ? 4 : o.bankCloth ? 2 : 1, (u, v) => fo(u, v, false)), robe, { reg: 'cloth' }));
    if (hi) P_.push(P(flipG(surf(18, 2, (u, v) => fo(u, v, true))), darker(robe, 0.45), { reg: 'cloth' }));
  }
  if (!part || part === 'hand') {
    // 骨に着せる時も手を独立した部品として残す。袖の中へ隠さない。
    // 袖口から出る手首と拳
    P_.push(P(limb([0, -0.44, 0], [0, -0.52, 0], 0.036, 0.034, hi ? 8 : 5), skin, { mk: MK.skin, reg: 'skin' }));
    P_.push(P(at(ball(0.035, 0.044, 0.03, hi ? 8 : 6, hi ? 6 : 4), 0, -0.55, 0.018), skin, { mk: MK.skin, reg: 'skin' }));
    P_.push(P(at(ball(0.018, 0.032, 0.018, hi ? 6 : 4, 4), -sd * 0.031, -0.537, 0.034, 0, 0, sd * 0.4), skin, { mk: MK.skin, reg: 'skin' }));
  }
  const g = P_.length ? merge(P_) : null;
  geoCache.set(k, g);
  return g;
}

export { flagMatCache, geoCache, paint, at, merge, PLAYER_FACE, FACES, HAIR, headGeometry, bodyGeometry, thighGeometry, shinGeometry, armGeometry, MAT, flagGeo, P, flexSpear, EMBER_GEO, EMBER_MAT, arrowStub, sm, GUN_MUZ, GUN_BORE, GUN_RAM, aimArm, rng };

// 戦をまたいで使う兵の素材。戦の片付けでは返さない。
export function sharedUnitResources() {
  return [geoCache, bodyPartsCache, horseCache, flagMatCache, MAT, MAT_I, MAT_P, EMBER_GEO, EMBER_MAT];
}
