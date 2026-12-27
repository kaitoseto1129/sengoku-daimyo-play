// yuusen 1段（kaito 11/28「群れの近くの10人を本物の作りに（遠くは軽いまま）」）：
//   毎コマ、カメラに近い順の兵 10 人（画面の中・30m 内）を選び、u.near10 の印を付ける。印の付いた兵は
//   ① VAT の束（焼いた動きの軽い人形）に載せず骨入りの人にする（crowd_vat.js vatSelect）
//   ② 骨の枠を先に取る（humans_runtime.js の required＝携帯の枠十六の中で、横・後ろの兵より先）
//   ③ 体の形は一番細かい段（K697 近 12,000 三角）・細かい兜と胴・顔の枠を必ず使う（距離で落とさない）
//   印の無い兵は今まで通り距離で軽くする。携帯は印の無い兵を近の段にしない（近の段は多くて 10 人＝三角の上限が決まる）。
//   ?near10=0 で前の作り。
import { MEM_TIGHT } from './settings.js';

const TOUCH = typeof navigator !== 'undefined' && (navigator.maxTouchPoints > 1 || /iPhone|iPad|iPod|Android|Mobile/.test(navigator.userAgent));
export const NEAR10 = {
  // 12/1：携帯（MEM_TIGHT）は実機で重さを量るまで切る（?near10=1 で試す）。パソコンは既定で入れる（設楽原で描く回数 +30 ほど・三角 +25万）
  // 12/16 kaito「兵士たちの顔がのっぺらぼう」（姉川・パソコン Web）：一度落ちたパソコンは弱い印（TIER.weak→MEM_TIGHT）で近い十人が切れ、
  //   目の前の兵まで顔の無い束の人形のままだった。携帯（触れる画面）だけ切り、パソコンは弱い印でも入れる。?k1216n10=0 で前
  on: typeof location === 'undefined' || (MEM_TIGHT && (TOUCH || /[?&]k1216n10=0/.test(location.search)) ? /[?&]near10=1/.test(location.search) : !/[?&]near10=0/.test(location.search)),
  n: 10, maxD: 30, list: [], frame: -1,
};
if (typeof window !== 'undefined') window.__near10 = NEAR10;

// 12/19 F57（K564・?f57leak=1 で入・既定は切）：戦を出た後も NEAR10.list（window.__near10）が最後の十人の兵を掴み続け、兵の組・戦（Battle）・場面ごと残っていた
//   （パソコンで読み直し無しに戦を重ねると、出た後の JS の山が戦ごとに +100〜150MB 伸びる元の一つ。ヒープ写しの保持の道＝__near10 → list → Unit → group → … → Battle）。戦の片付けで空にする
export const F57LEAK = typeof location !== 'undefined' && !/[?&]f(57|18)leak=0(&|$)/.test(location.search);   // 12/19 F18：?f18leak=1 でも入る
export function releaseNear10() { const l = NEAR10.list; for (const u of l) u.near10 = false; l.length = 0; NEAR10.frame = -1; cand.length = 0; }   // 候補の並び（最後のコマの兵の対）も空に（F63 が保持の道で見つけた）

const cand = [];
const _f = { x: 0, z: 0 };
export function selectNear10(army, cam, frameNo) {
  if (!NEAR10.on || !army || !cam || NEAR10.frame === frameNo) return;
  NEAR10.frame = frameNo;
  const prev = NEAR10.list;
  for (const u of prev) u.near10 = false;
  prev.length = 0;
  const e = cam.matrixWorld.elements;
  // カメラの向き（-Z）の水平成分
  _f.x = -e[8]; _f.z = -e[10]; const fl = Math.hypot(_f.x, _f.z) || 1; _f.x /= fl; _f.z /= fl;
  const cx = cam.position.x, cz = cam.position.z, M = NEAR10.maxD;
  cand.length = 0;
  for (const u of army.units) {
    if (u.isPlayer || u.gone || !u.mesh || u.isStruct || u.isStandard || u.bakeRig || u.type === 'dummy' || u.type === 'porter') continue;
    if (!u.alive && !u.dying) continue;
    const dx = u.pos.x - cx, dz = u.pos.z - cz, d = Math.hypot(dx, dz);
    if (d > M) continue;
    // 画面の中（前の半分・横は広めに 60度）だけ。カメラのすぐ横・後ろの兵に枠を使わない
    const fw = dx * _f.x + dz * _f.z;
    if (fw < 0.5 || fw < d * 0.5) continue;
    // 前のコマの 10 人は少し近く見る（境目で入れ替わりが続かないように）
    cand.push([d * (u._n10 ? 0.85 : 1), u]);
  }
  cand.sort((a, b) => a[0] - b[0]);
  for (const u of army.units) u._n10 = false;
  const n = Math.min(NEAR10.n, cand.length);
  for (let i = 0; i < n; i++) { const u = cand[i][1]; u.near10 = true; u._n10 = true; prev.push(u); }
}
// 体の段：印の付いた兵は 0（一番細かい）。携帯の印の無い兵は近の段を使わない（mid の段の番号を返す）
export function near10Lv(h, lv, o = 0) {
  if (!NEAR10.on || !h || !h.u) return lv;
  if (h.u.near10) return 0;   // 侍は 0＝細かい兜の段
  if (MEM_TIGHT && lv <= o && !h.u.isPlayer) return o + 1;
  return lv;
}
