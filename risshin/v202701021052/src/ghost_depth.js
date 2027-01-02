// 12/15 kaito（徳川編の関ヶ原）「なんで武将の所に、この数人くらいしかいないの」「布陣図だけしっかりしてて、実際の戦はその通りになってない」
//   「一気に全部出す必要はない。見えている範囲で出す事が大事」。
// 訳：陣立て表の備（army_depth_view.js）・左右の翼（sayu_army.js）・関ヶ原の陣（k06/jindate.js）は軽い大軍（addDistantArmy）で描くが、
//   軽い兵は本人とカメラの 40m（K820）〜60m の内では描かない決まりで、その内は本物の兵（wake・枠 250）だけ。枠は近い前線の隊で埋まり、
//   筒井（約 2,850）のような備は、近づくと騎馬一人と足軽数人と幟だけになった（地図には塊がある）。
// 直し：オンライン対戦の「見せの兵」（crowd_vat.js VAT_GHOST・online/army4k.js ghostLight）を一人用の戦にも通す。
//   軽い兵の一人ずつを見て、近さの決まりでその兵が消える時だけ、同じ場所・同じ向きに見せの兵（本物の兵の 3D の姿と焼いた動きを借りる・
//   考え・当たり・骨は無い）を一人置く。画面の外（後ろ・横）には置かない（数えない）。本物の兵の立つ升（一 m）には置かない。
//   板（平たい絵）は近くに出さない決まり（flat_rule.js）のまま。見せの兵は立体で動くので近くでもよい。?ghd=0 で前
import { VAT_GHOST, vatGhostTpl, vatGhostVar } from './crowd_vat.js';
import { ghostUgoki } from './ghost_ugoki.js';
import { onBattleExit, K0101TE } from './f63_leak.js';
import { DIST_FAKE_NEAR, FAKE_STAG, ARMY_P, ARMY_REAL_P, ARMY_REAL_R, ARMY_NEAR, MID_NEAR } from './world_army_shader.js';
import { MEM_TIGHT } from './settings.js';

const qs = typeof location !== 'undefined' ? location.search : '';
export const GHD = {
  on: !/[?&]ghd=0(&|$)/.test(qs),
  cap: +(/[?&]ghdcap=(\d+)/.exec(qs) || [])[1] || (MEM_TIGHT ? 700 : 1100),   // 一コマに置く見せの兵の上限（画面の中だけを数える）
  inner: 2.5,   // 本人のすぐそば（二 m 半）には置かない
  far: 75,      // 本人とカメラの近い方から、この先は軽い大軍が描く（見る所を狭めて重さを抑える）
  n: 0, armies: 0, tickMs: 0, by4kT: -1e9,
};
const ghash = (k) => { const x = Math.sin(k * 12.9898) * 43758.5453; return x - Math.floor(x); };
const cell0 = new Set();
// 12/18 K365 F41（稲葉山の一番長いコマ＝ヒープ −264MB の大きな片付け）：本物の兵の立つ升を毎コマ Set に clear→add し直すと、
//   Set の中の表が毎コマ作り直され、古い世代へ上がってから捨てられていた（稲葉山 30〜110秒 5.3MB・大きな片付けの元の上位）。
//   使い回しの数の表（開いた番地・世代の印）で同じ答え（入っているか）を返す。?f41gc=1 で入（既定は切）
const F41GC = /[?&]f41gc=1(&|$)/.test(qs);
// 12/25 ③の廿六（kaito の一番の禁止「映っている兵が一人ずつ消える」）：映った見せの兵が本人の二 m 半・カメラの六 m の内に入ると落としていた。
//   落とさず、本人の足元とカメラの目の前の帯から横へ歩いて道を空ける（新しく置く時だけ前の決まり）。置く所も今のコマのカメラと本人で決める（一コマ遅れを無くす）。?k1225gw=0 で前
const K1225GW = !/[?&]k1225gw=0(&|$)/.test(qs);
// 12/26 F78（?f78kie=1・既定切）：近づく試し（山中城 iPad 縦・柵の向こうの具足の見せの兵・カメラ 12〜14m）で、映っていた見せの兵が一コマで消えた（三度に一度）。
//   訳を一人ずつ記した（tools は F78 の _f78_kie.mjs）：見せの兵は軽い大軍へ渡され（輪の外）、渡した先の軽い兵の元の所から 1.50〜1.53m に本物の兵が立っていた。
//   軽い大軍は本物の立つ所の 1.5m 内を描かない（world_army_shader.js uRealPts・描く時の本物の所・兵の元の所）。見せの兵は本物が 1.5m 内なら残す（byReal）が、
//   こちらは軍勢の off を足した所と、並べた時の本物の所で量るので、境の 1.5m ちょうどで見せの兵が先に退き、軽い兵はまだ隠れたまま＝どちらにも描かれない一コマができる。
//   映っていた見せの兵だけ、本物から 1.9m（境の外へ 0.4m）まで、off を足した所と兵の元の所の両方で残す（見せの兵の数・形は同じ）
const F78KIE = /[?&]f78kie=1(&|$)/.test(qs);
// 12/26 クラウド八尾の持ち主（kaito の一番の禁止「映っている兵が近づくと消える」・紙 docs/specs/k14_ghrout_1226.md）：近づく試し（八尾・若江 SC=tokugawa・KIERU_FROM=80）で、
//   本人の二十〜二十六 m に映っていた見せの兵が五人、一コマで消えた。崩れた軽い軍勢（A.rout＞0.3）は下の並べで丸ごと飛ばしていたので、
//   その軍勢の見せの兵は一コマで外れ、軽い兵は本人の六十 m 内を描かない＝どちらにも描かれなかった。崩れた軍勢でも前のコマに映っていた見せの兵だけは残し、
//   本人から離れる向きへ走らせ、画面の外か霧の奥へ出てから外す（新しくは置かない＝重さは増えない）。?k1226gr=0 で前
const K1226GR = !/[?&]k1226gr=0(&|$)/.test(qs);
function routKeep(rt, G, tick, cam, fx, fz, px, pz, dt, out, left, tp) {
  const fog = (rt.scene && rt.scene.fog) || (rt.world.scene && rt.world.scene.fog), R2 = ((fog && fog.far) || 200) ** 2;
  let n = 0;
  for (let i = 0; i < G.length; i++) {
    const q = G[i]; if (!q || q.at !== tick - 1) continue;
    if (n >= left) { q.at = -1; continue; }
    let ax = q.x - px, az = q.z - pz; const l = Math.hypot(ax, az) || 1; ax /= l; az /= l;
    if (l > GHD.far) { q.at = -1; continue; }   // 12/26 八尾 gr2：普段の見せの兵と同じ境（GHD.far）で軽い大軍へ渡す（崩れた軍勢だけ遠くまで残して重くしない）
    const v = 4.2 + (q.h || 0.5) * 2.4, st = v * Math.max(0, dt);   // gr2：崩れの走りを少し速く（早く画面の外へ出して、残る数を短くする）
    q.x += ax * st; q.z += az * st; q.y = rt.world.heightAt(q.x, q.z); q.sp = v; q.yaw = Math.atan2(ax, az);
    const vx = q.x - cam.x, vz = q.z - cam.z, f = vx * fx + vz * fz, d2 = vx * vx + vz * vz;
    if (d2 > R2 || (d2 > 36 && (f <= 0 || f * f < 0.15 * d2))) { q.at = -1; continue; }   // 画面の外・霧の奥へ出た者から外す
    if (!vatGhostTpl(q.tpl) && tp.length) q.tpl = tp[i % tp.length];   // 借りていた兵が討たれたら、同じ側の別の兵の姿へ
    q.at = tick; q.keep = true; q.ax = q.az = 0; q.side = 0; q.bx = undefined; n++; out.push(q);
  }
  return n;
}
// 12/26 F54（?f54wata=1・既定切）：近づく試し（小豆坂 iPad 縦・十河 iPad 横）で、映っていた見せの兵が 13〜35m で軽い大軍へ返され、粗い軽い兵の形に替わった（見張りは「見せの兵の消え」に数えた）。
//   その軍勢は近さの決まり（uFakeNear・uFakeStag）が 0 で、見せの兵を置く訳が無くなると軽い大軍へ返していた（GHD.why.drawn が消えた数だけ増え、本物は 60 コマ来ない＝tools/_f54_kieru_roku.mjs KWATA）。
//   前のコマに映っていた見せの兵だけ、カメラの 41m 内にいる間は軽い大軍へ返さず残す（見せの兵の数の上限 GHD.cap はそのまま）
const F54WATA = !/[?&]f54wata=0(&|$)/.test(qs);   // 12/28 立身 根の直し②十七回目：皆の既定へ（?f54wata=0 で前）。桶狭間 旗なし 八本＝見せの兵の消え 3 体（19・21・29m）→ 入 八本 0 体（docs/specs/root_soldiers_1227.md 十六・十七回目）
// 12/28 F12（?f12ghd=1・既定切・司令塔「桶狭間は 1.14 の提出の三戦の一つ」）：桶狭間 61 秒、見せの兵の一コマの上限 GHD.cap（1100・携帯 700）にちょうど当たったコマで、
//   前のコマに映っていた見せの兵 15 が、上限で並べの輪が切れた後ろにいて置かれず消えた（84ms の普段のコマ・tools/f12_tenki_kieru.mjs PROF=1）。輪は近い軍勢から順に置くので、
//   新しく画面へ入った近い兵が席を先に取り、遠くで映っていた兵が押し出された。前のコマに置いた数だけ映っていた兵の席を取り置き、新しい兵は残りの席だけに置く（上限は変えない）
const K1230WQ = !/[?&]k1230wq=0(&|$)/.test(qs);
const F12GHD = !/[?&]f12ghd=0(&|$)/.test(qs);   // 12/28 夜：近づく試しの桶狭間が、切で消え 3〜57・入で 0。一切禁止の事なので既定で入れた（?f12ghd=0 で前）
const SIDE = 2.6, WIDE = 6, STEP_V = 3.5;   // 帯の半幅（m）・寄せる幅（m。元の並びの順のまま SIDE〜WIDE へ詰める＝一本の線に重ならない）・横へ歩く速さ（m/秒）
// 12/26 クラウド⑬（kaito の一番の禁止）：横へ寄せた見せの兵は画面の中に立っているのに、画面の外かの見立てが寄せる前の所（元の点）だけを見て落としていた
//   （山中城の近づく試し：本人の二m・画面の手前の一人が一コマで消えた）。寄せた兵は、前のコマの立ち位置が画面の向きの内にある間は残す（歩いて外へ出てから落とす）。?k1226as=0 で前
const K1226AS = !/[?&]k1226as=0(&|$)/.test(qs);
const offCone = (x, z, cam, fx, fz) => { const vx = x - cam.x, vz = z - cam.z, f = vx * fx + vz * fz, d2 = vx * vx + vz * vz; return d2 > 36 && (f <= 0 || f * f < 0.15 * d2); };
const stayAside = (q, was, cam, fx, fz) => K1226AS && was && !!(q.ax || q.az) && !offCone(q.x, q.z, cam, fx, fz);
const K1228CONE = typeof location === 'undefined' || !/[?&]k1228cone=0(&|$)/.test(location.search);
let K28CAM = null;
const k28Seen = (q) => { const c = K28CAM; if (!K1228CONE || !c || !q) return false; const e = c.matrixWorldInverse.elements, y = (q.y || 0) + 1, w = -(e[2] * q.x + e[6] * y + e[10] * q.z + e[14]); if (w < 0.3) return false; const nx = c.projectionMatrix.elements[0] * (e[0] * q.x + e[4] * y + e[8] * q.z + e[12]) / w; return nx > -1.5 && nx < 1.5; };
// 見せの兵 q を元の所 (wx,wz) から横へ寄せる。帯＝カメラから本人の三 m 先まで（手前は三 m 前から寄せ始める）
function aside(q, wx, wz, camx, camz, ux, uz, len, dt) {
  let tx = 0, tz = 0;
  const rx = wx - camx, rz = wz - camz, f = rx * ux + rz * uz, s = rx * uz - rz * ux;
  if (f > -2 && f < len + 6 && Math.abs(s) < WIDE) {
    // 一度寄った側はそのまま（真ん中を行き来しない）
    if (!q.side) q.side = s > 0.05 ? 1 : s < -0.05 ? -1 : q.h > 0.5 ? 1 : -1;
    const d = q.side * (SIDE + Math.max(0, s * q.side) * (WIDE - SIDE) / WIDE) - s; tx = uz * d; tz = -ux * d;
  } else q.side = 0;
  const ax = q.ax || 0, az = q.az || 0, dx = tx - ax, dz = tz - az, d = Math.hypot(dx, dz), st = Math.min(d, STEP_V * Math.max(0, dt));
  if (d > 1e-3) { q.ax = ax + dx / d * st; q.az = az + dz / d * st; }
  return d > 0.05 ? st / Math.max(dt, 1e-3) : 0;
}
const cellH = { k: new Int32Array(8192), g: new Uint32Array(8192), gen: 1, n: 0, mask: 8191 };
function cellHash(key) { let h = Math.imul(key, 0x9E3779B1); return (h ^ (h >>> 15)) & cellH.mask; }
const cell = F41GC ? {
  clear() { cellH.n = 0; if (++cellH.gen === 0xFFFFFFFF) { cellH.g.fill(0); cellH.gen = 1; } },
  add(key) {
    if (cellH.n * 2 >= cellH.k.length) {   // 半分を越えたら倍の表へ（入っている升を移す・まれ）
      const ok = cellH.k, og = cellH.g, gen = cellH.gen, N = ok.length * 2;
      cellH.k = new Int32Array(N); cellH.g = new Uint32Array(N); cellH.mask = N - 1; cellH.n = 0;
      for (let i = 0; i < ok.length; i++) if (og[i] === gen) this.add(ok[i]);
    }
    const K = cellH.k, G = cellH.g, gen = cellH.gen, m = cellH.mask;
    for (let i = cellHash(key); ; i = (i + 1) & m) {
      if (G[i] !== gen) { G[i] = gen; K[i] = key; cellH.n++; return; }
      if (K[i] === key) return;
    }
  },
  has(key) {
    const K = cellH.k, G = cellH.g, gen = cellH.gen, m = cellH.mask;
    for (let i = cellHash(key); ; i = (i + 1) & m) { if (G[i] !== gen) return false; if (K[i] === key) return true; }
  },
} : cell0;
// 12/26 F88（?f88ghw=1・確かめの道具だけ・既定は何もしない）：見せの兵を置かなかった訳を、その兵の札（q._w・q._wt＝その時の GHD.tk）に書く（近づく試しで消えた見せの兵の持ち主を名指しする）
// 12/26 F88（?f88rad=1・既定は前のまま）：軽い大軍の描き（world_army_shader.js）は、本物の点との 1.5m の照らしを、兵の元の所に動きのずれ（AP.off＝足の運び・押しの波・突き。
//   カメラの 36m 内でも 0.5〜0.8m）を足した所でする。ここは元の所で照らすので、本物から 1.6〜2.1m（?f78kie の 1.9m の外でも 1.91〜2.13m）の兵を「軽い大軍が描く」と見て返し、
//   軽い大軍は描かず一人消えた（もしも if13 関ヶ原 932・docs/status/f88_near/k844_932/README.md）。映っていた見せの兵だけ、本物の 2.3m の内なら残す
const F88RAD = /[?&]f88rad=1(&|$)/.test(qs);
// ?f88hand=1（既定切）：見せの兵を軽い大軍へ返すのは、軽い描きがその兵の行列を戻した（道譲りの hid が 0・行列が零でない）と確かめたコマの次の次から
const F88HAND = /[?&]f88hand=1(&|$)/.test(qs);
const F88GHW = typeof location !== 'undefined' && /[?&]f88ghw=1(&|$)/.test(location.search);
// 12/28 ②一つの帳 三回目：置き切れなかった軍勢を輪の持ち主（world_army.js の K28.cut）へ知らせる＝その軍勢は同じコマから軽い形が描く（隠したのに立たない穴を作らない）
const k28cut = (A) => { const K = globalThis.__k1228; if (K && K.cut) K.cut(A, GHD.tk); };
const TG = (q, w) => { if (F88GHW && q) { q._w = w; q._wt = GHD.tk; } };
const FILLED = new Set(), HIDDEN = new Set();
// 12/19 クラウド F63（?f63gc=1・既定は切）：毎コマの全兵の for…of と二つの Set の for…of が、回し手の答えの物を作って捨てていた（e09 の割り当ての『next < ghostDepthTick』）。番号と forEach で同じ順に回す
const F63GC = typeof location !== 'undefined' && /[?&]f63gc=1(&|$)/.test(location.search);
const f63Unhide = (A) => { if (!FILLED.has(A)) { if (A.body) A.body.visible = true; HIDDEN.delete(A); } };
const f63Hide = (A) => { if (!HIDDEN.has(A) && A.body) { A.body.visible = false; HIDDEN.add(A); } };
// 備の箱を埋める見せの兵の数：人数の十分の一（二十四〜携帯 220・PC 320 人）
const GRID_K = 1 / 10, GRID_MIN = 24, GRID_MAX = MEM_TIGHT ? 220 : 320;
const GRID_NEAR = 42;   // 備の箱の一番近い端が、本人かカメラからこの内に入ったら埋める（軽い兵の消える輪 40m の外まで）
// 12/28 T9（?t9grid・12/29 から既定で入・設楽原の近づく試し：カメラから 12m・本人から 9m の見せの兵が一人、一コマで消える。旗なしでも出る。?f54wata は下の並べだけで、この箱埋めは通らない）：
//   ①備の人数（menShow）が減ると埋める数（want）が減り、列の終わりの兵が映ったまま落ちる ②画面の外かを「並び先」で見るので、並び先へ歩いている途中の映っている兵が落ちる ③箱が 42m を越えると丸ごと軽い兵へ返す。
//   前のコマに映っていた兵は、今立っている所が画面の外へ出るまで残す（新しくは置かない。上限 GHD.cap は同じ）
const T9GRID = !/[?&]t9grid=0(&|$)/.test(qs);   // 12/29 K1794（kaito「普段にも入れて欲しい」）：既定で入（?t9grid=0 で前）。上の f12ghd（既定で入）と二つ一緒で使う
function gridFill(rt, A, tp, G, cam, fx, fz, px, pz, dt, W, left, out, bux, buz, bl) {
  const grp = A.mesh, rc = Math.cos(grp.rotation.y), rs = Math.sin(grp.rotation.y), off = A.off || { x: 0, z: 0 };
  const cx = grp.position.x + (A.cx || 0) + rc * off.x + rs * off.z, cz = grp.position.z + (A.cz || 0) - rs * off.x + rc * off.z;
  const hw = Math.max(4, A.hw0 || 10), hd = Math.max(3, A.hd0 || 6), r = Math.hypot(hw, hd);
  const dn = Math.max(0, Math.min(Math.hypot(cx - px, cz - pz), Math.hypot(cx - cam.x, cz - cam.z)) - r);
  if (dn > (T9GRID && HIDDEN.has(A) ? GHD.far : GRID_NEAR)) { if (F88GHW) A._gridOffT = GHD.tk; return false; }
  // 箱がまるごと画面の外（カメラの後ろ）なら埋めない（軽い兵のまま＝画面の外は軽く）
  { const vx = cx - cam.x, vz = cz - cam.z, f = vx * fx + vz * fz, d = Math.hypot(vx, vz); if (d > r + 6 && f < -r * 0.2) return false; }
  const want = Math.min(left, Math.max(GRID_MIN, Math.min(GRID_MAX, Math.round(A.menShow * GRID_K))));
  if (want <= 0) return false;
  // 向き：隊の向き（A.facing は描く向き＋束の回り）
  const yaw = (A.facing || 0) + grp.rotation.y + (A.tw && A.tw.back ? Math.PI : 0), ffx = Math.sin(yaw), ffz = Math.cos(yaw), rx = ffz, rz = -ffx;
  const sp = 1.25, cols = Math.max(4, Math.min(Math.ceil(want / 2), Math.round(hw * 2 / sp))), rows = Math.ceil(want / cols);
  const dp = Math.max(1.15, Math.min(1.9, hd * 2 / Math.max(1, rows)));
  const moving = A.tw && A.tw.t < 1;
  let n = 0;
  for (let i = 0, iN = T9GRID ? Math.max(want, G.length) : want; i < iN; i++) {
    if (i >= want) { const p = G[i]; if (!p || p.at !== GHD.tk - 1 || n >= left || offCone(p.x, p.z, cam, fx, fz)) continue; }
    const row = Math.floor(i / cols), col = i % cols - (cols - 1) / 2;
    const s0 = (A.seed0 || 1) * 7919 + i;
    const ox = col * sp + (ghash(s0 + 0.1) - 0.5) * 0.55 + (row % 2 ? sp * 0.5 : 0), oz = (rows - 1) / 2 * dp - row * dp + (ghash(s0 + 0.3) - 0.5) * 0.5;
    const wx = cx + rx * ox + ffx * oz, wz = cz + rz * ox + ffz * oz;
    let q = G[i];
    const was = K1225GW && !!q && q.at === GHD.tk - 1;   // 前のコマに映っていた
    const dp2 = Math.hypot(wx - px, wz - pz);
    if (!was && dp2 < GHD.inner) continue;
    if (!was && cell.has(Math.round(wx) * 4096 + Math.round(wz))) { W.cell++; continue; }
    if (offCone(wx, wz, cam, fx, fz) && !(q && stayAside(q, was, cam, fx, fz)) && !(T9GRID && was && !offCone(q.x, q.z, cam, fx, fz)) && !(was && k28Seen(q))) { W.off++; if (F88GHW && q) { q._w = 'grid並び先が外'; q._wt = GHD.tk; } continue; }
    if (!q) { const seed = s0 + 1; q = G[i] = { x: wx, z: wz, y: rt.world.heightAt(wx, wz), sp: 0, ph: ghash(seed + 0.25), seed: ghash(seed + 0.75), var: vatGhostVar(seed), tpl: null, yaw, h: ghash(seed + 0.9) }; }
    if (F88GHW) { q._A = A; q._grid = 1; q._w = 'grid'; q._wt = GHD.tk; }
    if (K1225GW && q.bx !== undefined) { q.x = q.bx; q.z = q.bz; }   // 寄せる前の所（箱の中の歩き）へ戻してから進める
    const dx = wx - q.x, dz = wz - q.z, d = Math.hypot(dx, dz);
    if (d > 20 || !dt) { q.x = wx; q.z = wz; q.y = rt.world.heightAt(wx, wz); q.sp = 0; }
    else { const stp = Math.min(d, (moving ? 4.5 : 2.5) * dt); if (d > 0.03) { q.x += dx / d * stp; q.z += dz / d * stp; q.y = rt.world.heightAt(q.x, q.z); } q.sp += ((d > 0.03 ? stp / dt : 0) - q.sp) * Math.min(1, dt * 6); }
    q.yaw = q.sp > 0.5 ? Math.atan2(dx, dz) : yaw + (q.h - 0.5) * 0.25;
    q.tpl = tp[i % tp.length];
    if (K1225GW) { q.bx = q.x; q.bz = q.z; place(rt, q, q.x, q.z, was, cam, bux, buz, bl, dt); }
    out.push(q); n++;
  }
  A._ghdN = n;
  if (F88GHW) { for (let i = want; i < G.length; i++) if (G[i] && G[i].at === GHD.tk - 1 && G[i]._wt !== GHD.tk) { G[i]._w = 'grid数が減った' + G.length + '→' + want; G[i]._wt = GHD.tk; } }
  return true;
}
// 見せの兵を描く所へ置く（元の所 wx,wz から横へ寄せた分を足す）。映っていた兵は近くても描く（q.keep・crowd_vat.js ghostDraw）
function place(rt, q, wx, wz, was, cam, ux, uz, len, dt) {
  if (!was) { q.ax = q.az = 0; q.side = 0; }
  // 新しく置く兵は、始めから寄せた所に置く
  const v = aside(q, wx, wz, cam.x, cam.z, ux, uz, len, was ? dt : 9);
  q.x = wx + (q.ax || 0); q.z = wz + (q.az || 0); q.keep = was;
  q.at = was || (q.x - cam.x) ** 2 + (q.z - cam.z) ** 2 >= 36 ? GHD.tk : -1;   // 実際に描かれる兵だけを「映った」とする（crowd_vat.js ghostDraw の 6m）
  if (q.ax || q.az) { q.y = rt.world.heightAt(q.x, q.z); if (was && v > 0.05) q.sp = Math.max(q.sp, v); }
}
// 本物の足もと 1.5m の内（world_army_shader.js の uRealPts と同じ式）＝軽い描きが隠れる所。
//   uRealPts はこの後（humans_runtime.js realPoints）で今のコマの所に書き直るので、ここでは近い本物の今の所を直に見る（前のコマの値だと一コマ欠ける）
const NR = [];
function nearReals(units, x, z) {
  NR.length = 0;
  for (let i = 0; i < units.length; i++) { const u = units[i]; if (u.alive && !u.gone && !u.isStruct && u.pos && (u.pos.x - x) ** 2 + (u.pos.z - z) ** 2 < 1764) NR.push(u.pos); }
}
function byReal(x, z, r2 = 2.25) {
  for (let i = 0; i < NR.length; i++) if ((x - NR[i].x) ** 2 + (z - NR[i].z) ** 2 < r2) return true;
  return false;
}
const TPL = [{ t: -1e9, list: [] }, { t: -1e9, list: [] }];
// 12/19 クラウド F63（?f63leak=1）：姿を借りる兵の並びが前の戦の兵を掴んでいた。戦の片付けで初めの形へ戻す（次の戦の初めに必ず選び直す）
onBattleExit(() => { for (const T of TPL) if (T) { T.t = -1e9; T.list = []; } FILLED.clear(); HIDDEN.clear(); for (const o of ORDER) { o[0] = Infinity; o[1] = null; } });
const WHY = { taken: 0, thin: 0, zero: 0, drawn: 0, far: 0, cell: 0, off: 0, noTpl: 0 }, ORDER = [], byFirst = (a, b) => a[0] - b[0];
let CD = null;

// 姿を借りる本物の兵（側ごとに八人まで。二秒ごとに選び直す。近い者から）
const K1231O = typeof location === 'undefined' || !/[?&]k1231o=0(&|$)/.test(location.search);
const K1231T = typeof location === 'undefined' || !/[?&]k1231t=0(&|$)/.test(location.search);
function templates(rt, team, now) {
  const T = TPL[team] || (TPL[team] = { t: -1e9, list: [] });
  // 12/31 kyou2-A（三方ヶ原の束の消え）：貸した兵が片付く（gone）と描く側（crowd_vat ghostDraw）が飛ばし、束も隠れたままで誰も出ない。使う前に外す。?k1231t=0 で前
  if (K1231T) for (let i = T.list.length - 1; i >= 0; i--) if (T.list[i].gone) T.list.splice(i, 1);
  if (now - T.t < 2 && T.list.length >= 4) return T.list;
  // 12/15 18 UTC クラウドか（重さ・桶狭間）：貸せる本物が四人に満たない間は軍勢ごと・毎コマ全兵を巡り [遠さ,兵] の組を作り捨てていた（一コマ 55KB）。
  //   足りない間も選び直しは 0.25 秒に一度（同じ秒の二つ目の軍勢からは前の答え・?apx k1215ght=0 で前）
  if (now - T.t < 0.25 && now >= T.t && globalThis.__apx?.k1215ght !== 0) return T.list;
  T.t = now; T.list = [];
  const me = rt.player?.u, p = me ? me.pos : rt.camera.position, cand = [], want = [];
  for (const u of rt.army?.units || []) {
    if (u.team !== team || u === me || !u.alive || u.gone || u.type === 'busho' || u.mounted || u.horse) continue;
    const d = (u.pos.x - p.x) ** 2 + (u.pos.z - p.z) ** 2;
    if (vatGhostTpl(u)) cand.push([d, u]); else if (u.look && !u.vatL && d < 150 * 150) want.push([d, u]);
  }
  cand.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < cand.length && T.list.length < 8; i++) T.list.push(cand[i][1]);
  // 貸せる本物がまだ少ない時は、姿を作ってもらう（crowd_vat.js が一コマ一つずつ）
  if (T.list.length < 4 && VAT_GHOST.want.length < 6) { want.sort((a, b) => a[0] - b[0]); for (let i = 0; i < want.length && i < 2; i++) VAT_GHOST.want.push(want[i][1]); }
  return T.list;
}

const K1756NOKORI = typeof location === 'undefined' || !/[?&]k1756nokori=0(&|$)/.test(location.search), LAST = [];
let LAST_RT = null, LAST_TK = 0;
onBattleExit(() => { if (K0101TE) { LAST_RT = null; LAST.length = 0; } });   // 01/01 雲JP37：前の回の控えが戦を出た後も Battle を掴んでいた（次の戦の一コマ目で必ず作り直す・?k0101te=0 で前）
export function ghostDepthTick(rt, dt) {
  GHD.n = 0; GHD.armies = 0;
  // 12/15 19 UTC クラウドか（重さ・GC・桶狭間 alloc_prof）：測りの訳の札・カメラの向き・近い軍勢の並べの組を毎コマ作り捨てていた→使い回す（?apx k1215ghr=0 で前）
  const REUSE = globalThis.__apx?.k1215ghr !== 0;
  let W;
  if (REUSE) { W = GHD.why = WHY; W.taken = W.thin = W.zero = W.drawn = W.far = W.cell = W.off = W.noTpl = 0; }
  else W = GHD.why = { taken: 0, thin: 0, zero: 0, drawn: 0, far: 0, cell: 0, off: 0, noTpl: 0 };   // 測り：置かなかった訳ごとの数
  if (!GHD.on || !VAT_GHOST.on || !rt.world || !rt.camera) return;
  if (performance.now() - GHD.by4kT < 1000) return;   // オンライン対戦（army4k.js）が見せの兵を置いている間は触らない
  const t0 = performance.now();
  const out = VAT_GHOST.list;
  out.length = 0;
  const L = rt.world.armies || [];
  if (!L.length) return;
  const cam = rt.camera.position, me = rt.player?.u, now = rt.time ?? t0 / 1000;
  const cd = REUSE ? (CD || (CD = new cam.constructor())) : new cam.constructor(); rt.camera.getWorldDirection(cd);
  const cl = Math.hypot(cd.x, cd.z) || 1, fx = cd.x / cl, fz = cd.z / cl;
  const tick = (GHD.tk = (GHD.tk || 0) + 1);
  K28CAM = rt.camera;   // 12/28 ②一つの帳 k1228cone：k28Seen が本当のカメラで見直す
  const cpx = K1225GW ? cam.x : ARMY_P.value.x, cpz = K1225GW ? cam.z : ARMY_P.value.y, rpx = K1225GW && me ? me.pos.x : ARMY_REAL_P.value.x, rpz = K1225GW && me ? me.pos.z : ARMY_REAL_P.value.y, an = ARMY_NEAR.value, rr = ARMY_REAL_R.value;
  const px = me ? me.pos.x : cam.x, pz = me ? me.pos.z : cam.z;
  const bl = Math.hypot(px - cam.x, pz - cam.z), bux = bl > 0.5 ? (px - cam.x) / bl : fx, buz = bl > 0.5 ? (pz - cam.z) / bl : fz;
  // 本物の兵の立つ升（一 m）：見せの兵を重ねない
  cell.clear();
  if (F63GC) { const UA = rt.army?.units || []; for (let i = 0; i < UA.length; i++) { const u = UA[i]; if (u.alive && !u.gone && !u.camHidden && Math.abs(u.pos.x - px) < GHD.far + 10 && Math.abs(u.pos.z - pz) < GHD.far + 10) cell.add(Math.round(u.pos.x) * 4096 + Math.round(u.pos.z)); } }
  else for (const u of rt.army?.units || []) if (u.alive && !u.gone && !u.camHidden && Math.abs(u.pos.x - px) < GHD.far + 10 && Math.abs(u.pos.z - pz) < GHD.far + 10) cell.add(Math.round(u.pos.x) * 4096 + Math.round(u.pos.z));
  if (K1225GW) nearReals(rt.army?.units || [], cam.x, cam.z);
  // 近い軍勢から（カメラの後ろは四倍遠いと見る）
  const order = REUSE ? ORDER : [];
  let nOrd = 0;
  for (const A of L) {
    if (!A || !A.body || !A.mesh || A.empty || A.people || A.team == null) continue;
    if (A.rout > 0.3 && !(K1226GR && A._ghOn >= tick - 2 && A._ghd && A._ghd.length)) { k28cut(A); continue; }   // 崩れた軍勢は、映っていた見せの兵が残る間だけ（下の routKeep）
    // 陣立て表の行（noWake）が隠された時：直前まで画に出ていた兵がいれば、画の外へ出るまで見せの兵で残す（隠す見立ては備の真ん中で決めるので、端の兵が映ったまま消えた）
    if (!A.mesh.visible && !(K1225GW && A.noWake && A._ghOn >= tick - 2)) continue;
    let par = A.mesh.parent, vis = true; while (par) { if (!par.visible) { vis = false; break; } par = par.parent; }
    if (!vis) continue;
    // 12/31 kyou2-A（長島の「輪」型の束の消え）：束が moveTo で動くと off が付くのに、足切りは動く前の中心で測り、本人の 72m の兵の軍勢を丸ごと飛ばしていた。?k1231o=0 で前
    const O = K1231O && A.off, rc = O ? Math.cos(A.mesh.rotation.y) : 0, rs = O ? Math.sin(A.mesh.rotation.y) : 0;
    const x = A.mesh.position.x + (A.cx || 0) + (O ? rc * O.x + rs * O.z : 0), z = A.mesh.position.z + (A.cz || 0) + (O ? rc * O.z - rs * O.x : 0), r = Math.max(A.hw0 || 10, A.hd0 || 10) + 12;
    const dx = x - px, dz = z - pz, d = Math.max(0, Math.hypot(dx, dz) - r);
    if (d > GHD.far && !(K1225GW && (A.hidN > 0 || !A.mesh.visible)) && !(A.rout > 0.3)) continue;
    const vx = x - cam.x, vz = z - cam.z;
    const dk = d * (vx * fx + vz * fz < -r ? 4 : 1);
    if (REUSE) { const o = order[nOrd] || (order[nOrd] = [0, null]); o[0] = dk; o[1] = A; nOrd++; } else order.push([dk, A]);
  }
  if (REUSE) { for (let i = nOrd; i < order.length; i++) { order[i][0] = Infinity; order[i][1] = null; } }
  else nOrd = order.length;
  order.sort(byFirst);
  let left = GHD.cap;
  // ?f12ghd：前のコマに置いた数だけ、映っていた見せの兵（was）の席を先に取っておく（新しく置く兵は、その残りの席だけ使う）
  let wasRem = F12GHD ? Math.min(GHD._f12n || 0, GHD.cap) : 0;
  FILLED.clear();
  for (let oi = 0; oi < nOrd; oi++) {
    const A = order[oi][1];
    if (left <= 0) { if (F88GHW) GHD._capT = GHD.tk; for (let j = oi; j < nOrd; j++) k28cut(order[j][1]); break; }
    if (F88GHW) A._ghV = GHD.tk;
    if (A.rout > 0.3) { const k = routKeep(rt, A._ghd, tick, cam, fx, fz, px, pz, dt, out, left, templates(rt, A.team, now)); if (k) A._ghOn = tick; left -= k; continue; }
    const tp = templates(rt, A.team, now);
    if (!tp.length) { W.noTpl++; k28cut(A); continue; }
    if (A._k28off) { const K = globalThis.__k1228; if (K && K.free) K.free(A, tick, left); }
    const U = A.U || {}, fk = (U.uFakeNear || DIST_FAKE_NEAR).value, stg = (U.uFakeStag || FAKE_STAG).value;
    const body = A.body, grp = A.mesh, N = Math.max(body.count || 0, Math.min(A.n || 0, body.instanceMatrix.count));
    const info = body.geometry.attributes.aInfo?.array;
    if (!info) continue;
    const M = body.instanceMatrix.array, base = A.base, hid = A.hid, taken = A.taken;
    grp.updateWorldMatrix(true, false);
    const e = grp.matrixWorld.elements, ox = A.off ? A.off.x : 0, oy = A.off ? A.off.y : 0, oz = A.off ? A.off.z : 0, ry = grp.rotation.y + (A.tw && A.tw.back ? Math.PI : 0);
    const G = A._ghd || (A._ghd = []);
    const lit = K1225GW ? (A._ghLit?.length >= N ? A._ghLit : (A._ghLit = new Int32Array(N))) : null;   // 軽い描きで出ていた最後のコマ
    let used = 0;
    GHD.armies++;
    // 陣立て表の備（menShow＝備の人数）：近い備は、箱の中を人数に見合う数の見せの兵で埋め、その間は軽い兵の体を隠す
    //   （軽い兵は人数の二十分の一ほどで、携帯ではその足軽の半分も省くので、軽い兵の所だけを埋めても数十人にしかならなかった）
    const gone = !grp.visible;
    if (!gone && A.menShow && gridFill(rt, A, tp, G, cam, fx, fz, px, pz, dt, W, left, out, bux, buz, bl)) { const k = A._ghdN || 0; left -= k; FILLED.add(A); continue; }
    for (let i = 0; i < N; i++) {
      // 12/30 v4（K285・長久手 近づく試し 消え 40）：本物に替える兵は一コマ二人ずつ組む（queueSpawn）ので、取った軽い兵の見せの兵を先に落とすと、本物が立つまで誰も居ない。
      //   組み上がるまで（A._wqH）は、直前まで出ていた兵だけ見せの兵で残し、その升に本物が立ったら落とす。?k1230wq=0 で前
      let wqh = false;
      if (taken && taken[i]) {
        if (!(K1230WQ && A._wqH && A._wqH[i] && (!!G[i] && G[i].at === tick - 1 || !!lit && lit[i] >= tick - 2))) { W.taken++; TG(G[i], 'taken'); continue; }   // 本物の兵に替わった者
        wqh = true;
      }
      const x0 = info[i * 4];
      if (MEM_TIGHT && info[i * 4 + 1] < 3 && x0 < 0.5) { W.thin++; TG(G[i], 'thin'); continue; }   // 携帯で軽い大軍が描かない足軽（army_batch.js SOLID_THIN）は見せの兵にもしない
      const k = i * 16, src = hid && hid[i] > 0 && base ? base : M;
      if (!wqh && src[k] === 0 && src[k + 5] === 0 && src[k + 10] === 0) { W.zero++; TG(G[i], 'zero'); continue; }
      const lx = src[k + 12] + ox, ly = src[k + 13] + oy, lz = src[k + 14] + oz;
      const wx = e[0] * lx + e[4] * ly + e[8] * lz + e[12], wz = e[2] * lx + e[6] * ly + e[10] * lz + e[14];
      const dd = Math.hypot(wx - cpx, wz - cpz), mn = Math.min(dd, Math.hypot(wx - rpx, wz - rpz));
      // 軽い大軍が描く兵（描く式の外）は描かせたまま
      const q0 = G[i], was = K1225GW && !!q0 && q0.at === tick - 1;   // 前のコマに映っていた
      // 映っていた見せの兵の元が道を譲って零になった時は、輪の外でも見せの兵を残す（軽い描きは描かないので、落とすと一人消える）
      const seen = was || !!lit && lit[i] >= tick - 2;   // 軽い描きか見せの兵で、直前まで出ていた
      if (gone && !seen) { TG(G[i], 'gone'); continue; }
      let hw = false;
      if (F88HAND) { const hz = A._f88hz?.length >= N ? A._f88hz : (A._f88hz = new Int32Array(N).fill(-9)); if (hid && hid[i] > 0 || M[k] === 0 && M[k + 5] === 0 && M[k + 10] === 0) hz[i] = tick; hw = was && hz[i] >= tick - 2; }
      const stay = !!q0 && offCone(wx, wz, cam, fx, fz) && stayAside(q0, was, cam, fx, fz);   // 寄せた所が画面の中・元の点は外
      const kept = gone || was && !!hid && hid[i] > 0 || F54WATA && was && dd < 41 || hw || wqh;
      // 本物が 1.5m 内へ来て軽い描きが隠れる時：前のコマに出ていた兵だけ見せの兵で残す（前から隠れていた兵は足さない＝戦う本物を埋もれさせない）
      const beside = K1225GW && dd < 41 && seen && (byReal(wx, wz) || F88RAD && (byReal(wx, wz, 5.29) || byReal(e[0] * src[k + 12] + e[4] * src[k + 13] + e[8] * src[k + 14] + e[12], e[2] * src[k + 12] + e[6] * src[k + 13] + e[10] * src[k + 14] + e[14], 5.29)) || F78KIE && (byReal(wx, wz, 3.61) || byReal(e[0] * src[k + 12] + e[4] * src[k + 13] + e[8] * src[k + 14] + e[12], e[2] * src[k + 12] + e[6] * src[k + 13] + e[10] * src[k + 14] + e[14], 3.61))), ed = K1225GW && seen ? 0.35 : 0;   // ed＝輪の境目。この後カメラと本人が動く分（一コマ 0.25m）だけ早めに立てる（同じ所・一、二コマの重なり）
      if (!kept && !stay && !beside && !(dd < an || mn < rr - 5 * x0 || mn < fk + stg * x0 + ed || K1225GW && MID_NEAR && dd < 12 + ed)) { W.drawn++; TG(G[i], 'drawn'); if (F88GHW && G[i]) { G[i]._i = i; G[i]._A = A; G[i]._dd = +dd.toFixed(1); } if (lit) { lit[i] = tick; A._ghOn = tick; } continue; }
      const dp = Math.hypot(wx - px, wz - pz);
      if (!was && dp < GHD.inner || !kept && Math.min(dp, Math.hypot(wx - cam.x, wz - cam.z)) > GHD.far) { W.far++; TG(G[i], 'far'); continue; }
      const c0 = Math.round(wx) * 4096 + Math.round(wz);
      if (wqh && cell.has(c0)) { W.taken++; TG(G[i], 'taken'); continue; }   // 本物が立った
      if (!was && !(lit && seen) && cell.has(c0)) { W.cell++; TG(G[i], 'cell'); continue; }   // 映っていた兵は、本物が同じ升へ来ても落とさない
      // 画面の外（カメラの後ろ・横の六十七度より外）は置かない
      if (!stay && offCone(wx, wz, cam, fx, fz) && !(was && k28Seen(q0))) { const q = G[i]; if (q) { q.x = wx; q.z = wz; } W.off++; TG(G[i], 'off'); continue; }
      if (F12GHD ? (was ? left <= 0 : left - wasRem <= 0) : left <= 0) { if (F12GHD && !was && left > 0) continue; if (was) GHD.capWas = (GHD.capWas || 0) + 1; if (F88GHW) GHD._capT = GHD.tk; k28cut(A); break; }   // capWas＝映っていた兵が上限で落ちた回（確かめの数）   // ?f12ghd：席が映っていた兵の取り置きだけなら、新しい兵は置かずに先へ（後ろの映っていた兵を置く）
      if (F12GHD && was && wasRem > 0) wasRem--;
      let q = G[i];
      if (!q) { const seed = (A.seed0 || (A.seed0 = 1 + Math.floor(ghash(L.indexOf(A) + 0.37) * 9000))) * 1000 + i + 1; q = G[i] = { x: wx, z: wz, y: rt.world.heightAt(wx, wz), sp: 0, ph: ghash(seed + 0.25), seed: ghash(seed + 0.75), var: vatGhostVar(seed), tpl: null, yaw: 0, h: x0 }; }
      if (F88GHW) { q._A = A; q._w = 'put'; q._wt = GHD.tk; }
      const ox0 = q.ax || 0, oz0 = q.az || 0;
      const dx = wx + ox0 - q.x, dz = wz + oz0 - q.z, d = Math.hypot(dx, dz);
      if (d > 0.02 && dt > 0) { q.sp += (Math.min(6, d / dt) - q.sp) * Math.min(1, dt * 6); if (d > 0.05) q.y = rt.world.heightAt(wx, wz); }
      else q.sp += (0 - q.sp) * Math.min(1, dt * 6);
      if (d > 20) { q.y = rt.world.heightAt(wx, wz); q.sp = 0; }
      q.x = wx; q.z = wz;
      q.yaw = Math.atan2(src[k + 8], src[k + 10]) + ry;
      q.tpl = tp[i % tp.length];
      A._ghOn = tick;
      if (K1225GW) place(rt, q, wx, wz, was, cam, bux, buz, bl, dt);
      left--; used++;
      out.push(q);
    }
  }
  // 埋めなくなった備は、軽い兵の体を戻す
  if (F63GC) { HIDDEN.forEach(f63Unhide); FILLED.forEach(f63Hide); }
  else {
  for (const A of HIDDEN) if (!FILLED.has(A)) { if (A.body) A.body.visible = true; HIDDEN.delete(A); }
  for (const A of FILLED) if (!HIDDEN.has(A) && A.body) { A.body.visible = false; HIDDEN.add(A); }
  }
  // 12/30 b5（kaito の一番の禁止・K1756-99）：備がこの回まるごと飛ばされる（隠れた・遠い／後ろと判じた・上限）と、映っている見せの兵まで一緒に消えた。
  //   前の回に置いた兵で、この回に置かれず、まだ画面の向きの中・描く果ての内・本物が立っていない者は残す（減らすのは画面の外へ出てから）。?k1756nokori=0 で前
  if (K1756NOKORI) {
    for (let i = 0; i < out.length; i++) out[i]._ot = tick;
    if (LAST_RT === rt && LAST_TK === tick - 1) for (let i = 0; i < LAST.length; i++) {
      const q = LAST[i];
      if (q._ot === tick || offCone(q.x, q.z, cam, fx, fz) || Math.hypot(q.x - cam.x, q.z - cam.z) > GHD.far || byReal(q.x, q.z) || cell.has(Math.round(q.x) * 4096 + Math.round(q.z))) continue;
      q._ot = tick; q.at = tick; q.sp = 0; out.push(q); GHD.nokori = (GHD.nokori || 0) + 1;
    }
    LAST.length = out.length; for (let i = 0; i < out.length; i++) LAST[i] = out[i];
    LAST_RT = rt; LAST_TK = tick;
  }
  ghostUgoki(rt, dt, out);
  GHD.n = out.length;
  if (F12GHD) GHD._f12n = out.length;
  GHD.tickMs += performance.now() - t0;
}
if (typeof window !== 'undefined') window.__ghd = GHD;
