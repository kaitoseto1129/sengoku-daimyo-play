// 録った人の動き（tools/mocap.mjs が src/bin/mocap.bin に詰めた物）の置き場と読み解き。
//   人の骨の動き（AnimationClip）と、倒れの根元の回り（tilt）を持つ。兵の処理（army_anim.js）と人の処理（humans_mocap.js）の両方が読むので、
//   ほかの組み立ての部品を import しない（輪の import を作らない）。
import * as THREE from 'three';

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
// 倒れ方の名を選ぶ（倒れの種類と兵の番号で散らす）。録った倒れの無い時は null
// 12/20 Fab で買った倒れ（tools/mocap.mjs --fab）：横倒れ（dieL・dieR）・膝から崩れる（dieK・dieK2）・後ろへ投げ出される（dieT）。無い時は前の並びへ
const BACK = ['dieB', 'dieB2', 'dieBm'], FWD = ['dieF', 'dieF2', 'dieFm'], BACKX = ['dieB', 'dieB2', 'dieBm', 'dieT'], SIDE = ['dieL', 'dieR'], KNEE = ['dieK', 'dieK2', 'dieF'];
// 12/23 kaito「買った骨の動きは全部入ってる？」：まだ使っていなかった買った倒れ（mocap_x）を並びへ足す。駆けていた・逃げていた兵は駆けながら倒れる（dieRun 系）。?mc1223=0 で前
export const MC23 = typeof location === 'undefined' || !/[?&]mc1223=0(&|$)/.test(location.search);
// 12/24 Ewer22「Medieval Life Pack」の弓・馬上の斬り・槍（箱は同じ mocap_x）。?mc1224=0 で前
export const MC24 = typeof location === 'undefined' || !/[?&]mc1224=0(&|$)/.test(location.search);
// 12/25 nikoff「Damage & Hit Reactions」の当たった所ごとの被弾（別の箱 mocap_hit）。?mc1225=1 で入（既定は切・重さの関所を通るまで）
export const MCUA = typeof location !== 'undefined' && /[?&]mcua=1(&|$)/.test(location.search);   // 12/25 夜：uasset から直に取り出した槍の受け・叩き・払い（既定は切）
export const MC25 = typeof location !== 'undefined' && !/[?&]mc1225=0(&|$)/.test(location.search) && /[?&](mc1225|f93)=1(&|$)/.test(location.search);   // 12/28 F93（K1226p 必死感）：?f93=1 の中でも入れる（怯む動きを当たった所ごとの録りに。?mc1225=0 で外す）
const X23 = { back: ['dieB', 'dieB2', 'dieBm', 'dieT', 'dieB3', 'dieB4', 'dieB5', 'dieB6', 'dieB7', 'dieB8', 'dieB9', 'dieB10', 'dieJB', 'dieT2', 'dieT3', 'dieT4', 'dieT5', 'dieT6', 'dieT7', 'dieT8', 'dieT9', 'dieT10'],
  forward: ['dieF', 'dieF2', 'dieFm', 'dieF3', 'dieF4', 'dieF5', 'dieF6', 'dieJF'], side: ['dieL', 'dieR', 'dieL2', 'dieR2', 'dieL3', 'dieR3', 'dieL4', 'dieR4', 'dieL5', 'dieR5'],
  // 膝から崩れる：短い物を多めに（長い踏ん張り・話しながら・物にもたれる型は一つずつ）
  crumple: ['dieK', 'dieK2', 'dieF', 'dieK3', 'dieK4', 'dieK5', 'dieK6', 'dieK', 'dieK9', 'dieK6', 'dieK7', 'dieK8', 'dieK10', 'dieK11', 'dieK12', 'dieK13', 'dieK14', 'dieK15', 'dieK16', 'dieK17', 'dieK18', 'dieK19', 'dieK20', 'dieK21', 'dieK22'],
  run: ['dieRun', 'dieRun2', 'dieRun3', 'dieRun4'] };
export function pickDeath(kind, id, u) {
  if (!MOCAP.ready) return null;
  if (MC23 && MOCAP.tilt.dieB3) {
    const run = u && (u.fleeing || u.vel && Math.hypot(u.vel.x, u.vel.z) > 2.6) && (kind === 'forward' || kind === 'crumple');
    const L = X23[run ? 'run' : kind] || X23.forward;
    const nm = L[((id >>> 0) * 2654435761 >>> 7) % L.length];
    if (MOCAP.tilt[nm]) return nm;
  }
  const X = MOCAP.tilt.dieL ? (kind === 'side' ? SIDE : kind === 'crumple' ? KNEE : kind === 'back' ? BACKX : null) : null;
  const L = X || (kind === 'back' ? BACK : FWD);
  const nm = L[(id >>> 0) % L.length];
  return MOCAP.tilt[nm] ? nm : null;
}
