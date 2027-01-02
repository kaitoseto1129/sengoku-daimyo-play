// ======================================================================
// 第二次木津川口 終幕の余韻（約30秒）：戦いが止んだ後、すぐ結果へ行かない。
// 構成：docs/oda15_plan_1108.md 共通5（旗が落ちる・敵が逃げる・勝鬨・武将の会話）。
// 退く毛利の船団・燃えて傾く大将船・九鬼の勝鬨・次の戦（三木）への伏線。本人は甲板を歩ける。
// ======================================================================
import { sfx } from '../audio.js';

export const YOIN_LEN = 30;
const K1219KZY = !/[?&]k1219kzy=0(&|$)/.test(globalThis.location?.search || '');
// 1/02 08:30 UTC クラウド 木津川口の持ち主（物差し⑥ 描く act bot --mobile 0624 の勝ちの札：本人も退く船団も写らず、目は船団から三十五度右の屋形の板壁と味方の陣笠）：
//   余韻の始めと締めの刻に一度ずつ、本人と肩越しの目を退く毛利方の塊（生きた敵の重心）へ向ける（道明寺の又兵衛の段と同じ手・毎コマではない）。?k0102kzyf=0 で前
const K0102KZYF = !/[?&]k0102kzyf=0(&|$)/.test(globalThis.location?.search || '');
function faceFleet(rt) {
  const p = rt.player, me = p?.u;
  if (!K0102KZYF || !me?.alive || !me.pos) return;
  let sx = 0, sz = 0, n = 0;
  for (const o of rt.army.units) {
    if (!o.alive || o.team === me.team || o.isStruct) continue;
    const dx = o.pos.x - me.pos.x, dz = o.pos.z - me.pos.z;
    if (dx * dx + dz * dz < 900) continue;   // 甲板で崩れた近くの敵は数えず、沖の船団を見る
    sx += o.pos.x; sz += o.pos.z; n++;
  }
  if (!n) return;
  p.yaw = Math.atan2(sx / n - me.pos.x, sz / n - me.pos.z); p.camYawOff = 0;
  const S = rt.flags.kzYoin; if (S) { S.fleetYaw = p.yaw; S.camAt = -1; }
}
// 1/02 08:40 UTC：向きだけを替えると、後ろの屋形に目が当たって本人の頭の上から甲板を見下ろした（描く act bot 0823 の勝ちの札）。
//   余韻の間（人が指で目を回した三秒の内は除く・終わりの三秒と締めの刻は必ず）、目を本人の後ろ三m・上二・九m の、屋形に当たらない所（船団の向きの真後ろから左右へ二十五度ずつ振って探す）に置き、
//   視線を船団へ。探すのは四分の一秒に一度（一度に当たりを七本まで）。b_kizugawa.js の frameCamera の頭から呼ぶ。決めた時 true
const KZYF_TRY = [0, 0.44, -0.44, 0.87, -0.87, 1.31, -1.31];
// 1/02 10:20 描く act bot 1013 の勝ちの札が悪化（本人も船団も写らず）＝既定は切り（?k0102kzym=1 で入）
const K0102KZYM = /[?&]k0102kzym=1(&|$)/.test(globalThis.location?.search || '');
const KZYM_VIEW = [0, 0.5, -0.5];
export function frameCamera(rt, pos, look) {
  const S = rt.flags.kzYoin, me = rt.player?.u;
  if (!K0102KZYF || !S || S.fleetYaw == null || !me?.alive) return false;
  // 目は滑らかに寄るので、締めの刻の一コマだけでは向き切らない（描く act bot 0832：本人は写ったが船団は写らず）。余韻の終わりの三秒は指に関わらず寄せる
  if (!S.done && rt.t - S.t0 < YOIN_LEN - 3 && (rt.player.lookIdle ?? 99) < 3) return false;
  const p = me.pos, W = rt.world;
  if (rt.t >= (S.camAt ?? -1)) {
    S.camAt = rt.t + 0.25; S.camOff = null;
    const eye = S.eyeV || (S.eyeV = p.clone()), tr = S.tryV || (S.tryV = p.clone());
    eye.set(p.x, p.y + 1.58, p.z);
    // 1/02 09:55 UTC 同じ持ち主（描く act bot 0841 の勝ちの札：左の二割に帆柱と屋形が残った）：目の当たりだけでなく、置いた目から船団の向きの中央と左右二十九度の十二m の視線も
    //   帆柱・屋形に当たらない所を先に選ぶ（無ければ前の通り目の当たりだけで選ぶ）。余韻の間だけ・四分の一秒に一度・当たり二十八本まで。?k0102kzym=0 で前
    let eyeOnly = null;
    for (const a of KZYF_TRY) {
      const y = S.fleetYaw + Math.PI + a;
      tr.set(p.x + Math.sin(y) * 3, p.y + 2.9, p.z + Math.cos(y) * 3);
      if (W?.cameraBlockFraction?.(eye, tr) != null) continue;
      if (!K0102KZYM) { S.camOff = y; break; }
      if (eyeOnly == null) eyeOnly = y;
      const v = S.viewV || (S.viewV = p.clone());
      let clear = true;
      for (const d of KZYM_VIEW) {
        const vy = S.fleetYaw + d;
        v.set(tr.x + Math.sin(vy) * 12, p.y + 1.2, tr.z + Math.cos(vy) * 12);
        if (W.cameraBlockFraction(tr, v) != null) { clear = false; break; }
      }
      if (clear) { S.camOff = y; break; }
    }
    if (S.camOff == null) S.camOff = eyeOnly;
  }
  if (S.camOff == null) return false;
  pos.x = p.x + Math.sin(S.camOff) * 3; pos.y = p.y + 2.9; pos.z = p.z + Math.cos(S.camOff) * 3;
  // 1/02 12:10 UTC 同じ持ち主（描く act bot 1152 の勝ちの札：目は余韻の置き場でも、b_kizugawa.js の K1228KZWV〔勝った後に本人の頭が画面の外なら本人の向こう三m の腰を見る〕が
  //   本人の頭を画面の下の外（縦 -0.9）と見て、目を甲板へ四十度ほど下げ、船団が写らなかった）：視線を二十m 先の腰の高さ（p.y+1.2）から足の下（p.y-0.5）へ下げ、
  //   頭を画面の下から四分の一（縦 -0.5 ほど）に入れる。水平線は画面の上三分の一に残る。?k0102kzyn=0 で前
  look.x = p.x + Math.sin(S.fleetYaw) * 20; look.y = p.y + (K0102KZYN ? -0.5 : 1.2); look.z = p.z + Math.cos(S.fleetYaw) * 20;
  return true;
}
// 1/02 11:55 UTC クラウド 木津川口の持ち主（描く act bot 1035 の勝ちの札：左の三割に黒い竿と布。当たりの式 geo3.mjs で、余韻の本人 (-5,9)・船団 (24,207) の時、
//   目（本人の後ろ三m）の六m 先の艫の左舷の幟 (-5,12.3)（addShipFlags の自船の五本・当たりの式の外）が画面の左を塞ぐと割った）：
//   余韻の目を決めた間だけ、目から九m 内で前にある自船の幟（布と竿）を隠す。目の置き直しと同じコマ（一度に切り替わる）で隠し、余韻の目を離れたら戻す。
//   調べるのは四分の一秒に一度・五本だけ。描く物は減る一方（隠した布一枚・竿二本）。?k0102kzyn=0 で前
const K0102KZYN = !/[?&]k0102kzyn=0(&|$)/.test(globalThis.location?.search || '');
let nearFlagsHid = false, nearFlagsAt = -1;
const ZERO_M = new Float32Array(32); ZERO_M[15] = ZERO_M[31] = 1;
function putPoles(e, src) { e.poles.instanceMatrix.array.set(src, e.j * 32); e.poles.instanceMatrix.needsUpdate = true; }
export function clearNearFlags(ship, pos, look) {
  const list = ship?.userData?.kzSelfFlags;
  if (!K0102KZYN || !list) return;
  if (!pos) {
    if (!nearFlagsHid) return;
    nearFlagsHid = false; nearFlagsAt = -1;
    for (const e of list) if (e.hid) { e.flag.visible = true; putPoles(e, e.m0); e.hid = false; }
    return;
  }
  const now = performance.now();
  if (nearFlagsHid && now < nearFlagsAt) return;
  nearFlagsAt = now + 250; nearFlagsHid = true;
  const ox = ship.position.x, oz = ship.position.z;
  const fx = look.x - pos.x, fz = look.z - pos.z, fl = Math.hypot(fx, fz) || 1;
  for (const e of list) {
    const dx = ox + e.x - pos.x, dz = oz + e.z - pos.z;
    const hide = dx * dx + dz * dz < 81 && (dx * fx + dz * fz) / fl > -0.5;
    if (hide === !!e.hid) continue;
    if (!e.m0) e.m0 = e.poles.instanceMatrix.array.slice(e.j * 32, e.j * 32 + 32);
    e.hid = hide; e.flag.visible = !hide;
    putPoles(e, hide ? ZERO_M : e.m0);
  }
}
// 余韻の間、本人を狙う毛利方を退かせる（崩れて舟へ戻る）。半秒に一度だけ見る。
function calmDeck(rt, S) {
  if (rt.t < (S.calmAt || 0)) return;
  S.calmAt = rt.t + 0.5;
  const me = rt.player.u;
  for (const o of rt.army.units) {
    if (!o.alive || o.team === me.team || o.isStruct || o.fleeing) continue;
    if (o.target !== me && Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z) > 6) continue;
    o.fleeing = true; o.fleeT = rt.army.time ?? rt.t; o.target = null; o.atk = null; o.swing = null; o.bind = null; o.charging = false;
  }
}

export function start(rt, ctx) {
  const F = rt.flags;
  if (F.kzYoin) return;
  const S = (F.kzYoin = { t0: rt.t, done: false });
  rt.setPhase('yoin'); rt.objProgress('main', '');
  rt.objDone('main');
  rt.obj('main', '甲板で、退く毛利の船団を見張れ', 'main');
  for (const groups of [F.boarders, F.small]) for (const q of groups || []) if (q && !q.routed) { q.noRout = false; q.morale = 0; }
  for (let i = 0; i < 3; i++) { rt.uninteract('g' + i); rt.unmark('g' + i); }
  rt.say('物見', '毛利の船が木津浦へ退いていく！', 3.5);
  faceFleet(rt);
  // 12/19 12:20 UTC クラウド 木津川口の持ち主（act bot --mobile 1214 の一本：余韻の 748〜760秒、甲板に残った舟の毛利勢の足軽に囲まれ命 29→0 で倒れ〔失〕＝勝った後の余韻で負けた）：
  //   余韻の間は本人の命の下限を三割に（戦は済んでいる）。甲板で本人を狙い続ける敵は tick で退かせる。?k1219kzy=0 で前
  if (K1219KZY) { S.floor0 = rt.player.u.hpFloor || 0; rt.player.u.hpFloor = Math.max(S.floor0, 0.3); calmDeck(rt, S); }
  // 敗北の締めに入ってから結果が出るまでの間も、勝鬨と勝利の声を止める。
  const on = () => rt.flags === F && rt.player.u.alive && !rt.over && !F.ending && F.kzYoin === S && !S.done;
  rt.after(5, () => { if (on()) rt.army.playFar('sig_nobiki', { x: -120, z: 160 }, 0.8); });
  rt.after(9, () => {
    if (!on()) return;
    rt.say('九鬼嘉隆', '勝鬨じゃ！　えい、えい！', 2.5);
    sfx('toki', 0.8);
    rt.after(2.6, () => { if (on()) rt.army.play('eiei', rt.player.u.pos, 1); });
  });
  rt.after(16, () => { if (on()) rt.say('水夫', '敵も離れたな。やっと一息つけるわ', 3); });
  rt.after(22, () => { if (on()) rt.say('九鬼嘉隆', '使いを出せ。敵を退けたと上様へ知らせよ', 4); });
  // 11/17 K355（漫画の手がかり：戦国 天正記10巻 読み1・信長の忍び17巻）：岸で見物していた者たちが、九鬼の大船の働きを口々に褒めた（公記）。
  rt.after(27, () => { if (on()) rt.say('水夫', '堺の見物衆も、驚いたろうな', 3); });
}

// 11/17 クラウド：余韻で舟ごと沖へ出た兵が場の端（500）を越えていた（act bot (36,501)）。端の内へ留める。
// 11/21 クラウド持ち主：大将船の段（587秒）にも、崩れて海へ逃げた毛利の侍と足軽が北の端 (11〜18,501) を越えた（act bot 二本とも）。
//   余韻の間だけでなく、戦の間ずっと端の内へ留める（b_kizugawa.js の毎コマから呼ぶ）。
export function clampField(rt) {
  const lim = (rt.world?.def?.moveLim || 500) - 1;
  for (const u of rt.army.units) {
    if (!u.alive) continue;
    if (Math.abs(u.pos.x) > lim) u.pos.x = Math.sign(u.pos.x) * lim;
    if (Math.abs(u.pos.z) > lim) u.pos.z = Math.sign(u.pos.z) * lim;
  }
}

export function tick(rt) {
  const S = rt.flags.kzYoin;
  if (!S || S.done) return false;
  if (K1219KZY && rt.player.u.alive) calmDeck(rt, S);
  if (rt.t - S.t0 >= YOIN_LEN) { S.done = true; faceFleet(rt); return true; }
  return false;
}
