// 行き先へなびく風（競1＝K1755 の十項目の4・Ghost of Tsushima の「導きの風」・kaito_kime_0102 の 15）。?k0102kz=0 で前
//   風の向きは world_weather.js の一か所（WIND_STATE.dirX・dirZ と WIND_DIR）で、旗・幟・草・布・煙が皆これを読む。
//   本人から今の行き先（rt._pinWant＝地面の矢印と同じ一点）への向きへ、その一か所をゆっくり回すだけ。字も物も足さない。
//   行き先の印は道の曲がり角を 8〜19m 先へ次々に指す（桶狭間で数えた）ので、近くても向ける。着いた内（4m）は今の向きのまま止める。
//   行き先が無い・戦が済んだ時は、その戦のはじめの風へ戻す。
//   外す戦：風（場の def の wind）を書いた戦（史料・復元の風）と、筋書きで風を回す戦（date_uma.js＝摺上原ほか。F.windT／rt._kazeHold）。
//   重さ：毎コマ 足し算と sqrt 一つ・new 無し・uniform は前からの一つ（shader は作り直さない）。
import { WIND_STATE, WIND_DIR } from './world_weather.js';

const ON = typeof location === 'undefined' || !/[?&]k0102kz=0(&|$)/.test(location.search);
const TURN = 0.35;      // 回す速さ（rad／秒＝20度／秒）。真後ろからでも九秒ほどで向く＝風が変わったと目で分かり、旗が振り回されない
const NEAR = 4, FAR = 7;   // 着いたと見る内と、また向け始める外（足もとの印で風がばたつかない幅）
const S = { rt: null, bx: 0, bz: 0, t: 0, near: true, n: 0, on: 0 };   // 戦ごとの覚え（一つを使い回す）

export function kazeTick(rt) {
  if (!ON || !rt || !rt.def) return;
  if (S.rt !== rt) {   // 戦が替わった：world.js が置いたその戦のはじめの風を覚える
    S.rt = rt; S.bx = WIND_STATE.dirX; S.bz = WIND_STATE.dirZ; S.t = rt.t || 0; S.near = true; S.n = 0; S.on = 0;
    if (typeof window !== 'undefined') window.__k0102kz = S;
  }
  const now = rt.t || 0, dt = Math.min(0.1, Math.max(0, now - S.t)); S.t = now;
  // 戦の風は場の def（battle.js の wdef＝def.field の写し）に書かれ、world.js が rt.world.def.wind で読む。戦の def（rt.def.wind）だけ見ると小谷などの書いた風を見落とす
  if (!dt || rt.world?.def?.wind || rt.def.wind || rt.def.field?.wind || rt.def.town || rt._kazeHold || rt.flags?.windT) return;
  const P = rt.player?.u?.pos, w = rt.over || rt.choice ? null : rt._pinWant;
  let tx = S.bx, tz = S.bz, on = 0;
  if (P && w && Number.isFinite(w.x) && Number.isFinite(w.z)) {
    const dx = w.x - P.x, dz = w.z - P.z, d = Math.sqrt(dx * dx + dz * dz);
    S.near = S.near ? d < FAR : d < NEAR;
    if (S.near) { S.on = 0; S.n++; return; }   // 着いた内：回さない（はじめの風へも戻さない）
    tx = dx / d; tz = dz / d; on = 1;
  } else S.near = true;
  S.on = on; S.n++;
  // 今の向きから的の向きへ、角で TURN×dt まで回す（一気に替えない）
  const cx = WIND_STATE.dirX, cz = WIND_STATE.dirZ;
  const cr = cx * tz - cz * tx, dot = cx * tx + cz * tz;
  if (dot > 0.99995) return;
  const a = Math.min(TURN * dt, Math.atan2(Math.abs(cr), dot)) * (cr < 0 ? -1 : 1);   // 真後ろ（cr≒0）は左回り
  const c = Math.cos(a), s = Math.sin(a), nx = cx * c - cz * s, nz = cx * s + cz * c, l = Math.sqrt(nx * nx + nz * nz) || 1;
  WIND_STATE.dirX = nx / l; WIND_STATE.dirZ = nz / l; WIND_DIR.value.set(WIND_STATE.dirX, WIND_STATE.dirZ);
}
