// （12/07 クラウドK793家：豊臣・徳川の nagare.js・織田の sen_nagare.js と別。この紙は武田・上杉・北条・今川・毛利・島津・長宗我部・伊達・もしもの編）
// K793（kaito 12/06「本を全部読んでその戦を学んで、ミッションの中で起きる事を濃く」）：戦の流れ帳（docs/sen_nagare/<戦id>.md）の出来事を段に足す共通の部品。
//   戦のファイルは触らない。battle.js の毎コマから戦の id で表を引き、段（rt.flags.step）と秒で台詞・遠くの音・狼煙の煙を出すだけ。
//   新しい字の札・案内は出さない（台詞は今の rt.say・煙は天王寺の狼煙の柱）。兵は増やさない。?nagare1207=0 で前（出来事を出さない）。
//   表の一行：{ on: 段の番号（右上の札の何行目を済ませた後か。0＝始め）, t: その段に入って何秒, say: [話し手, 台詞, 秒], fx: 'noroshi'|'hora'|'toki'|'teppo'|'taiko' }
//            または { T: 戦の始めから何秒（段を持たない重い型の戦）, ... }・{ key: 'ifS', on: 筋の段, t, ... }（もしも編の筋の段）。段が先へ進んで出し遅れた行は出さない（古い知らせを出さない）。
//   もしも編は勝敗を決めつけない（kaito 12/06）：起こり得た出来事だけを書く。
import { noroshi, tick as noroTick } from './tennoji/kakoi.js';
import { sfx } from './audio.js';
import { NAGARE_TAKEDA } from './nagare/takeda.js';
import { NAGARE_UESUGI } from './nagare/uesugi.js';
import { NAGARE_HOJO } from './nagare/hojo.js';
import { NAGARE_IMAGAWA } from './nagare/imagawa.js';
import { NAGARE_MORI } from './nagare/mori.js';
import { NAGARE_SHIMAZU } from './nagare/shimazu.js';
import { NAGARE_CHOSO } from './nagare/chosokabe.js';
import { NAGARE_DATE } from './nagare/date.js';
import { NAGARE_IF } from './nagare/if.js';

const NAGARE1207 = typeof location === 'undefined' || !/[?&]nagare1207=0(&|$)/.test(location.search);
const TABLE = { ...NAGARE_TAKEDA, ...NAGARE_UESUGI, ...NAGARE_HOJO, ...NAGARE_IMAGAWA, ...NAGARE_MORI, ...NAGARE_SHIMAZU, ...NAGARE_CHOSO, ...NAGARE_DATE, ...NAGARE_IF };
export const nagareHousesOf = (id) => TABLE[id] || null;
const SND = { hora: ['hora', 0.5], toki: ['toki', 0.45], teppo: ['volleyFar', 0.5], taiko: ['taiko', 0.45] };

// 狼煙は本人の前（向きの先）の遠く、左右にずらした所に立てる（座標を持たない表でも、見渡した先の山に見える）
function farPoint(rt, side) {
  const u = rt.player?.u, p = u?.pos; if (!p) return null;
  const h = u.heading ?? u.facing ?? 0, a = h + (side || 0.5);
  return { x: p.x + Math.sin(a) * 150, z: p.z + Math.cos(a) * 150 };
}

export function nagareHousesTick(rt, dt, id) {
  if (!NAGARE1207 || !id) return;
  const L = TABLE[id]; if (!L) return;
  const F = rt.flags || (rt.flags = {}), S = F._ngr || (F._ngr = { st: {}, done: new Set(), smoke: false });
  if (S.smoke) noroTick(rt, dt);   // 煙の柱を昇らせる（城の戦の囲みは持たないので、柱だけが動く）
  if (rt.over || F.ending || F.ifEnd || (rt.prelude && rt.prelude !== 'done')) return;
  const stepOf = (k) => (k ? (F[k] ?? -1) : (F.step || 0));   // k：段の数を持つ旗の名（もしも編は ifS＝筋の段。書かない戦は F.step）
  for (const k of new Set(L.map((e) => e.key || ''))) { const v = stepOf(k), q = S.st[k]; if (!q || q.v !== v) S.st[k] = { v, t0: rt.t }; }
  for (let i = 0; i < L.length; i++) {
    if (S.done.has(i)) continue;
    const e = L[i];
    if (e.T != null) { if (rt.t < e.T) continue; }
    else { const q = S.st[e.key || ''], on = e.on || 0; if (q.v > on) { S.done.add(i); continue; } if (q.v < on || rt.t - q.t0 < (e.t || 0)) continue; }
    S.done.add(i);
    try {
      if (e.say) { F._ifSay = true; try { rt.say(e.say[0], e.say[1], e.say[2] || 3.4); } finally { F._ifSay = false; } }   // _ifSay：もしも編の台詞の漉し（裏切りの後の元の台詞を止める）を通す
      if (e.fx === 'noroshi') { const q = farPoint(rt, e.side); if (q) { noroshi(rt, q.x, q.z); S.smoke = true; } }
      else if (e.fx && SND[e.fx]) sfx(SND[e.fx][0], SND[e.fx][1]);
    } catch (err) { /* 出来事が出せなくても戦は進む */ }
  }
}
