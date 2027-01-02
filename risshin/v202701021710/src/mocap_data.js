// 録った人の動き（tools/mocap.mjs が src/bin/mocap.bin に詰めた物）の置き場と読み解き。
//   人の骨の動き（AnimationClip）と、倒れの根元の回り（tilt）を持つ。兵の処理（army_anim.js）と人の処理（humans_mocap.js）の両方が読むので、
//   ほかの組み立ての部品を import しない（輪の import を作らない）。
import * as THREE from 'three';
import { flag1227 } from './motion1227.js';   // 12/28 動きの旗は束の一か所（BUNDLE）を読む

export const MOCAP = { ready: false, clips: {}, mk: {}, loop: {}, tilt: {}, fps: {}, on: !(typeof location !== 'undefined' && /[?&]mocap=0/.test(location.search)) };
// buf：mocap.bin の bytes。pre：骨の動きの線の名の頭（GLTFLoader が「mixamorig:」の「:」を外した名）
export function decodeMocap(buf, pre) {
  // 'MCPK'：鍵付きの XOR で詰めた箱（刀の型。tools/mocap.mjs --kata と同じ並び）。先に戻して 'MCP1' として読む
  if (buf[0] === 77 && buf[1] === 67 && buf[2] === 80 && buf[3] === 75) {
    buf = buf.slice(); buf[3] = 49;
    let x = 0x9e3779b1 >>> 0; for (let i = 4; i < buf.length; i++) { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; buf[i] ^= x & 255; }
  }
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (String.fromCharCode(buf[0], buf[1], buf[2], buf[3]) !== 'MCP1') return;
  const nb = dv.getUint16(4, true), nc = dv.getUint16(6, true);
  let o = 8;
  const nl = dv.getUint16(o, true); o += 2;
  const td = new TextDecoder();
  const names = td.decode(buf.subarray(o, o + nl)).split(','); o += nl;
  for (let c = 0; c < nc; c++) {
    const ln = buf[o]; const name = td.decode(buf.subarray(o + 1, o + 1 + ln)); o += 1 + ln;
    const nf = dv.getUint16(o, true), fps = buf[o + 2], fl = buf[o + 3], mk0 = buf[o + 4] / 255, mk1 = buf[o + 5] / 255; o += 6;
    const times = new Float32Array(nf); for (let f = 0; f < nf; f++) times[f] = f / fps;
    const q = names.map(() => new Float32Array(nf * 4));
    for (let f = 0; f < nf; f++) for (let b = 0; b < nb; b++) for (let j = 0; j < 4; j++) { q[b][f * 4 + j] = dv.getInt16(o, true) / 32767; o += 2; }
    const p = new Float32Array(nf * 3);
    for (let f = 0; f < nf; f++) for (let j = 0; j < 3; j++) { p[f * 3 + j] = dv.getInt16(o, true) / 10; o += 2; }
    if (fl & 2) {
      const T = new Float32Array(nf * 4);
      for (let k = 0; k < nf * 4; k++) { T[k] = dv.getInt16(o, true) / 32767; o += 2; }
      MOCAP.tilt[name] = T;
    }
    const tracks = names.map((nm, b) => new THREE.QuaternionKeyframeTrack(pre + nm + '.quaternion', times, q[b]));
    tracks.push(new THREE.VectorKeyframeTrack(pre + 'Hips.position', times, p));
    MOCAP.clips[name] = new THREE.AnimationClip('mc_' + name, (nf - 1) / fps, tracks);
    MOCAP.mk[name] = [mk0, mk1]; MOCAP.loop[name] = !!(fl & 1); MOCAP.fps[name] = fps;
  }
  MOCAP.ready = true;
}
// 12/29 T9（K1798・kaito「これちゃんと立つ動きにできない？」・docs/specs/k1798_tatsu_1229.md）：①待ちの録りは立っている物だけを選ぶ（humans_mocap.js one）②深手の休みの片膝を、刀の徒と動いている者に掛けない（army_anim.js restStand）。?k1798=0 で前
export const K1798 = typeof location === 'undefined' || !/[?&]k1798=0(&|$)/.test(location.search);
// 深手の休み（woundRest：体を 0.3m 下げて片膝）を掛けずに立たせる者か。刀の徒は柄で体を支えられない。ほかの得物も、体が動いている間（押されて寄る・ゆっくり歩く）は立つ
export const restStand = (u) => K1798 && ((u.wpnKind || u.lookWeapon) === 'sword' || (u.human?.spd || 0) > 0.25);
const _a = new THREE.Quaternion(), _b = new THREE.Quaternion();
// 倒れの根元の回り（t 秒目）を out へ。ゲームの骨の場面の座標（兵の根元は z が裏返るので、呼ぶ側で直す）。戻り値は傾きの角
export function tiltAt(name, t, out) {
  const T = MOCAP.tilt[name];
  if (!T) { out.identity(); return 0; }
  const n = T.length / 4, x = Math.max(0, Math.min(n - 1, t * MOCAP.fps[name])), i = Math.min(n - 2, Math.floor(x)), f = x - i;
  _a.set(T[i * 4], T[i * 4 + 1], T[i * 4 + 2], T[i * 4 + 3]);
  _b.set(T[i * 4 + 4], T[i * 4 + 5], T[i * 4 + 6], T[i * 4 + 7]);
  out.slerpQuaternions(_a, _b, f).normalize();
  return 2 * Math.acos(Math.min(1, Math.abs(out.w)));
}
// 12/29 zenbu-v1（K1756-19・-26）：録った倒れは 1.4〜8.3 秒あるのに倒れの時計は DEATH_END（2.2 秒）で止まるので、長い録りは寝る前（膝立ち・立ったまま）で亡骸が固まっていた。
//   倒れの時計 t 秒を、録りの中の「崩れ始め〜寝切った所」の時刻へ写す（表＝{ 名: [始め, 速さ] }。無い名は t のまま）。根元の傾き・骨・束の焼きは皆ここを通った時刻（D.mcT）を使う。?v1taore=0 で前
export const V1TAORE = typeof location === 'undefined' || !/[?&]v1taore=0(&|$)/.test(location.search);
//   値は骨の人を平らな所で一コマずつ量って決めた（tools/v1_die_clip.js の __scan・docs/specs/zenbu_v1_1229.md）：始め＝まだ立って（録りの始めと同じ背丈で）いる所、始め＋2.2×速さ＝腰も頭も地に着いた後
export const DIE_CLOCK = { dieK: [2.6, 1], dieK10: [1.8, 1], dieK12: [0.4, 1.42], dieK14: [1, 1], dieK16: [0.9, 1], dieK17: [1, 1.3], dieK18: [0.8, 1], dieK3: [0.5, 1], dieL3: [1.7, 1], dieR3: [1.7, 1], dieT: [0.75, 1], dieT2: [1.2, 1.27], dieT7: [0.4, 1], dieB3: [0.4, 1] };
//   録りの終わりまで進めても寝ない・胴が宙に残る物（終わりの腰か頭が 45〜96cm）は選ばない
const NO_LIE = { dieJF: 1, dieK15: 1, dieB6: 1, dieL2: 1, dieR2: 1, dieRun: 1 };
export function dieClock(name, t) { const c = V1TAORE && DIE_CLOCK[name]; return c ? c[0] + t * c[1] : t; }
// 倒れ方の名を選ぶ（倒れの種類と兵の番号で散らす）。録った倒れの無い時は null
// 12/20 Fab で買った倒れ（tools/mocap.mjs --fab）：横倒れ（dieL・dieR）・膝から崩れる（dieK・dieK2）・後ろへ投げ出される（dieT）。無い時は前の並びへ
const BACK = ['dieB', 'dieB2', 'dieBm'], FWD = ['dieF', 'dieF2', 'dieFm'], BACKX = ['dieB', 'dieB2', 'dieBm', 'dieT'], SIDE = ['dieL', 'dieR'], KNEE = ['dieK', 'dieK2', 'dieF'];
// 12/23 kaito「買った骨の動きは全部入ってる？」：まだ使っていなかった買った倒れ（mocap_x）を並びへ足す。駆けていた・逃げていた兵は駆けながら倒れる（dieRun 系）。?mc1223=0 で前
export const MC23 = typeof location === 'undefined' || !/[?&]mc1223=0(&|$)/.test(location.search);
// 12/24 Ewer22「Medieval Life Pack」の弓・馬上の斬り・槍（箱は同じ mocap_x）。?mc1224=0 で前
export const MC24 = typeof location === 'undefined' || !/[?&]mc1224=0(&|$)/.test(location.search);
// 12/25 nikoff「Damage & Hit Reactions」の当たった所ごとの被弾（別の箱 mocap_hit）。?mc1225=1 で入（既定は切・重さの関所を通るまで）
export const MX = typeof location !== 'undefined' && /[?&]mx=1(&|$)/.test(location.search);   // 12/31 Mixamo の両手持ちの斬り・受け・待ち、鉄砲と弓の待ち（別の箱 mocap_mx.bin・既定は切）
export const MCUA = typeof location !== 'undefined' && /[?&]mcua=1(&|$)/.test(location.search);   // 12/25 夜：uasset から直に取り出した槍の受け・叩き・払い（既定は切）
export const MCGT = typeof location !== 'undefined' && /[?&]mcgt=1(&|$)/.test(location.search);   // 12/30 kaito「市販のモーションデータを買おう」：買った二人組の組討ち（Fab「Grab & Throw Takedown」の地味な 8 組・箱 mocap_gt）。既定は切
export const MC25 = typeof location !== 'undefined' && !/[?&]mc1225=0(&|$)/.test(location.search) && (/[?&]mc1225=1(&|$)/.test(location.search) || flag1227('f93'));   // 12/28 F93（K1226p 必死感）：?f93=1 の中でも入れる（怯む動きを当たった所ごとの録りに。?mc1225=0 で外す）
const X23 = { back: ['dieB', 'dieB2', 'dieBm', 'dieT', 'dieB3', 'dieB4', 'dieB5', 'dieB6', 'dieB7', 'dieB8', 'dieB9', 'dieB10', 'dieJB', 'dieT2', 'dieT3', 'dieT4', 'dieT5', 'dieT6', 'dieT7', 'dieT8', 'dieT9', 'dieT10'],
  forward: ['dieF', 'dieF2', 'dieFm', 'dieF3', 'dieF4', 'dieF5', 'dieF6', 'dieJF'], side: ['dieL', 'dieR', 'dieL2', 'dieR2', 'dieL3', 'dieR3', 'dieL4', 'dieR4', 'dieL5', 'dieR5'],
  // 膝から崩れる：短い物を多めに（長い踏ん張り・話しながら・物にもたれる型は一つずつ）
  crumple: ['dieK', 'dieK2', 'dieF', 'dieK3', 'dieK4', 'dieK5', 'dieK6', 'dieK', 'dieK9', 'dieK6', 'dieK7', 'dieK8', 'dieK10', 'dieK11', 'dieK12', 'dieK13', 'dieK14', 'dieK15', 'dieK16', 'dieK17', 'dieK18', 'dieK19', 'dieK20', 'dieK21', 'dieK22'],
  run: ['dieRun', 'dieRun2', 'dieRun3', 'dieRun4'] };
if (V1TAORE) for (const k in X23) X23[k] = X23[k].filter((n) => !NO_LIE[n]);
// 12/30 K1889：一コマ目からもう寝ている・大きく傾いている録り（dieF5・dieF6・dieK4・dieK6・dieK7・dieK22・dieB10 など）は、立っていた兵が一コマで地へ落ちて見える。
//   MOCAP.stand の立つ戦（甲板から撃つ戦＝k1889_utta.js）だけ、立って始まる録りから選ぶ
//   12/31 長の頼み：同じ事は陸でも起きるので全戦で選ぶ（束の焼きも同じ所を通る）。?k1889s=0 で前（船の戦だけ）
const STAND = typeof location === 'undefined' || !/[?&]k1889s=0(&|$)/.test(location.search);
// 膝をついた人（鉄砲の膝撃ちなど）：立って始まる録りだと一コマで立ち上がって見えるので、始めの頭が膝つきの高さ（1.0〜1.2m）の録りから選ぶ
const LOWST = ['dieK2', 'dieK20', 'dieL5', 'dieR5'];
const _stand = new Map(), _sq = new THREE.Quaternion();
function standList(L) {
  let S = _stand.get(L); if (S) return S;
  S = L.filter((n) => MOCAP.tilt[n] && (n !== 'dieB9' || !STAND) && tiltAt(n, dieClock(n, 0), _sq) < 0.55 && tiltAt(n, dieClock(n, 0.1), _sq) < 0.6); if (!S.length) S = L;
  _stand.set(L, S); return S;
}
// 束の兵の焼き（身なりごとに倒れ方は種類ごとに一つ）：番号の巡り合わせで二つの身なりが同じ録りを引くと、戦場の倒れ方が偏る。まだ使っていない録りから取る
const _baked = new Map();
export function pickBake(kind, id) {
  if (!STAND || !MOCAP.ready || !MC23 || !MOCAP.tilt.dieB3) return null;
  const L = standList(X23[kind] || X23.forward), o = (id >>> 0) * 2654435761 >>> 7; let nm = null, c = 1e9;
  for (let i = 0; i < L.length; i++) { const n = L[(o + i) % L.length], k = _baked.get(n) || 0; if (k < c) { c = k; nm = n; } }
  if (nm) _baked.set(nm, c + 1); return nm;
}
// もう伏せている人（落馬して起き上がる前＝u.downed）が討たれた時：立ち姿から倒し直さず、今寝ている向きに一番近い録りを、同じだけ寝た所から始める（army_anim.js animDeath が一コマ目に一度だけ呼ぶ）。
//   up＝兵の向きを正面（+z）とした体の軸・cur＝今の傾き・VR＝束の焼いた録り（在ればその中から）。戻り：{ n: 名, k: VR の鍵, t: 始める時 }
const LIE = { n: '', k: '', t: 0 }; let _dir = null;
function dirs() {
  if (_dir) return _dir; _dir = new Map();
  for (const k in X23) if (k !== 'run') for (const n of standList(X23[k])) {
    if (_dir.has(n)) continue;
    for (let t = 0; t <= 2.2; t += 0.05) if (tiltAt(n, dieClock(n, t), _sq) >= 1.25) { const x = -_sq.x, y = -_sq.y, z = _sq.z, w = _sq.w; _dir.set(n, Math.atan2(2 * (x * y - w * z), 2 * (y * z + w * x))); break; }
  }
  return _dir;
}
export function pickLying(upX, upZ, cur, id, VR) {
  if (!STAND || !MOCAP.ready || !MC23 || !MOCAP.tilt.dieB3) return null;
  const T = dirs(), a = Math.atan2(upX, upZ), off = (n) => { const d = Math.abs(T.get(n) - a) % (Math.PI * 2); return d > Math.PI ? Math.PI * 2 - d : d; };
  let best = 9; LIE.n = '';
  if (VR) { for (const k in VR) if (VR[k] && T.has(VR[k])) { const d = off(VR[k]); if (d < best) { best = d; LIE.n = VR[k]; LIE.k = k; } } }
  else { let c = 0; for (const n of T.keys()) { const d = off(n); if (d < 0.45) { c++; if (best > 0.45 || ((id + c * 7) * 2654435761 >>> 9) % c === 0) LIE.n = n; best = Math.min(best, d); } else if (best > 0.45 && d < best) { best = d; LIE.n = n; } } LIE.k = ''; }
  if (!LIE.n) return null;
  const want = Math.min(cur, 1.4); LIE.t = 0;
  for (let t = 0; t <= 2; t += 0.05) { LIE.t = t; if (tiltAt(LIE.n, dieClock(LIE.n, t), _sq) >= want) break; }
  return LIE;
}
function lowHead(u) {   // 倒れる一度だけ：前のコマの骨の頭が低い（膝撃ち・膝つき）
  const h = u && !u.vatOn && u.human && u.human.bones && u.human.bones.Head; if (!h) return false;
  const y = h.matrixWorld.elements[13] - u.pos.y; return y > 0.5 && y < 1.2;
}
export function pickDeath(kind, id, u) {
  if (!MOCAP.ready) return null;
  if (MC23 && MOCAP.tilt.dieB3) {
    const run = u && (u.fleeing || u.vel && Math.hypot(u.vel.x, u.vel.z) > 2.6) && (kind === 'forward' || kind === 'crumple');
    let L = X23[run ? 'run' : kind] || X23.forward; if (STAND || MOCAP.stand) L = standList(L);
    if (STAND && lowHead(u)) L = LOWST;
    const nm = L[((id >>> 0) * 2654435761 >>> 7) % L.length];
    if (MOCAP.tilt[nm]) return nm;
  }
  const X = MOCAP.tilt.dieL ? (kind === 'side' ? SIDE : kind === 'crumple' ? KNEE : kind === 'back' ? BACKX : null) : null;
  const L = X || (kind === 'back' ? BACK : FWD);
  const nm = L[(id >>> 0) % L.length];
  return MOCAP.tilt[nm] ? nm : null;
}
