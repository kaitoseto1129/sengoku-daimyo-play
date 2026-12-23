// ======================================================================
// 四家の編（毛利・島津・長宗我部・伊達）を織田・徳川編の濃さに（kaito 12/14「織田・豊臣・徳川以外も、濃い戦になってる？ if 含めて」）
//   戦の中で働く分：house_deep.js の DEEP[戦id] の
//     honjin：総大将の本陣（陣幕・家の幟の林・馬印）を史実の場所に置く（見た目だけ・兵は布陣の表の本物の備が立つ）
//     fleet ：水軍の舟の列（kobune＋船印。見た目だけ）
//   座標は戦場の座標（広げた後・段の at と同じ物差し）
//     talk  ：名のある備の脇（本人が近づいた時）に一度だけ、史実の将の掛け合い（rt.say の門＝同じ文は二十秒に一度・六秒より先は捨てる）
//   布陣の表の備（本物＋軽い描き＝K794）は house_deep.js の deepHouses が fujin_layout.js の FUJIN に足す。
//   使い方（戦のファイルの末）：deepDef('m03_itsukushima', m03_itsukushima);
//   重さ：形は始めに一度だけ。掛け合いは半秒に一度だけ距離を見る。?deep=0 で入れない（見比べ用）
// ======================================================================
import { DEEP, ringRows } from './house_deep.js';
import { FUJIN } from './fujin_layout.js';
import { jinmaku, nobori, umajirushi, kobune } from './props.js';
import { funeJirushi } from './house_gear.js';

const OFF = () => typeof location !== 'undefined' && /[?&]deep=0(&|$)/.test(location.search);

function honjin(rt, H) {
  const W = rt.world;
  for (const h of H) {
    const x = h.x, z = h.z;
    try {
      rt.scene.add(jinmaku(W, x, z, h.w || 14, h.d || 10, 4, { mon: h.mon }));
      const n = h.n || 5;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + 0.4, r = (h.w || 14) * 0.62 + 2;
        rt.scene.add(nobori(W, x + Math.cos(a) * r, z + Math.sin(a) * r * 0.8, h.mon, 5.5));
      }
      if (h.uma) rt.scene.add(umajirushi(W, x + 3, z - 2, h.face || 0, h.uma));
    } catch (e) { /* 小道具が無くても戦は続ける */ }
  }
}

function fleet(rt, L) {
  const W = rt.world;
  for (const f of L) {
    const n = f.n || 8, dx = Math.cos(f.dir || 0), dz = Math.sin(f.dir || 0);
    for (let i = 0; i < n; i++) {
      const j = ((i * 7) % 5) - 2;
      const x = f.x + dx * i * (f.gap || 16) - dz * j * 5, z = f.z + dz * i * (f.gap || 16) + dx * j * 5;
      if (W.inWaterAt && !W.inWaterAt(x, z)) continue;   // 陸に上がる舟は置かない
      const len = (f.len || 12) + (i % 3);
      try { const b = funeJirushi(kobune(x, f.y ?? -0.45, z, (f.rot ?? Math.PI * 0.5) + j * 0.06, len), len, f.mon, 5); if (b) rt.scene.add(b); } catch (e) { /* 舟の形が無くても戦は続ける */ }
    }
  }
}

// 名のある備の脇で一度だけ掛け合う。near は布陣の表の行の key（倍をかけた後の場所を引く）か [x, z]（戦場の座標）
function talkTick(rt, id, D, dt) {
  const F = rt.flags, S = F._deepT || (F._deepT = { t: 0, done: new Set(), last: -99 });
  if ((S.t -= dt) > 0 || F.ending || rt.over) return;
  S.t = 0.5;
  const me = rt.player?.u; if (!me?.alive) return;
  if ((rt.t || 0) - S.last < 9) return;   // 掛け合いの間は九秒あける（知らせは八秒に一度まで）
  const rows = FUJIN[id]?.rows || [];
  for (let i = 0; i < D.talk.length; i++) {
    if (S.done.has(i)) continue;
    const q = D.talk[i];
    if (q.step != null && (F.step || 0) < q.step) continue;
    let x, z;
    if (typeof q.near === 'string') { const r = rows.find((o) => o.key === q.near); if (!r) { S.done.add(i); continue; } x = r.x; z = r.z; }
    else { x = q.near[0]; z = q.near[1]; }
    if (Math.hypot(me.pos.x - x, me.pos.z - z) > (q.r || 50)) continue;
    S.done.add(i); S.last = rt.t || 0;
    let d = 0;
    for (const [w, t, dur] of q.lines) { rt.after(d, () => { if (!rt.over && !F.ending) rt.say(w, t, dur || 3.4); }); d += (dur || 3.4) + 0.5; }
    return;
  }
}

// 戦の定義（lightBattle の返す def）に後から足す。def はその場で書き換える（戦のファイルの末に deepDef('m03_itsukushima', m03_itsukushima);）
export function deepDef(id, def) {
  const D = DEEP[id];
  if (!D || !def || def.__deep) return def;
  def.__deep = true;
  // 12/15 00 UTC クラウドか（重さ・伊達編 e13 須賀川 138〜143秒『白石宗実の手』が寄って立つ時の白石宗実の一人目 88〜97ms）：家の編の表の大将の温め（def.fujinWarm＝2・
  //   army_reserve.js warmNamedLater）は house_dense.js の DENSE（武田・上杉・今川・北条）の戦にだけ付き、この表（毛利・島津・長宗我部・伊達）の戦には付いていなかった→同じ狭い版を付ける。?k1215dw=0 で前
  if (D.rows?.length && def.fujinWarm == null && !(typeof location !== 'undefined' && /[?&]k1215dw=0(&|$)/.test(location.search))) def.fujinWarm = 2;
  try { if (D.rows?.length && def._lbS) ringRows(id, def._lbS); } catch (e) { /* 足せなくても戦は続ける */ }
  const setup0 = def.setup, update0 = def.update;
  def.setup = function (rt, ...a) {
    if (!OFF()) { if (D.honjin) honjin(rt, D.honjin); if (D.fleet) fleet(rt, D.fleet); }
    return setup0.call(this, rt, ...a);
  };
  def.update = function (rt, dt, ...a) {
    if (D.talk?.length && !OFF()) { try { talkTick(rt, id, D, dt); } catch (e) { /* 掛け合いが無くても戦は続ける */ } }
    return update0.call(this, rt, dt, ...a);
  };
  return def;
}