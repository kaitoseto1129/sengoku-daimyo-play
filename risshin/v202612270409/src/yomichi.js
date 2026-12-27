// ======================================================================
// 夜道の序（K306・kaito 11/14「漫画くらい濃く」・12/23「全戦で場面を足す」。12/24 クラウド K1442）
//   前夜・支度の場面が無い薄い戦（docs/k306_zensen_scenes.md）で、進軍の序（march_prologue.js）を夜明け前の行軍にする：
//   空は夜、道の脇に篝火、組頭や足軽の短い声。配置の所へ着くと夜が明け、戦の元の時刻へ移ろう。
//   兵・任務・字の札は足さない。火は二つまで・着いたら外す。序を飛ばした時は火も声も出さず、すぐ元の時刻へ戻す。
// ?try=1 の端末だけ・?k1442yo=0 で前（?k1442yo=1 で入）
// ======================================================================
import { kagaribiShared } from './props.js';

const Q = typeof location !== 'undefined' ? location.search : '';
const ON = (/[?&]try=1(&|$)/.test(Q) || /[?&]k1442yo=1(&|$)/.test(Q)) && !/[?&]k1442yo=0(&|$)/.test(Q);

// [秒, 誰, 声, 出す長さ]。出所：信長公記 巻四（元亀二年九月十一日 山岡玉林の所に陣・十二日 叡山を取り詰め）・巻十（天正五年二月 雑賀、堀秀政の手が川へ乗り入れ鉄砲に撃たれる）・巻十五（天正十年三月 高遠、森勝蔵らが夜の内に川下を渡って大手へ・使いの僧の耳鼻をそいで追い返す）
const YO = {
  hieizan: [[1.5, '組頭', '昨夜は三井寺の下に陣を張った。夜のうちに山の裾を囲むぞ', 4], [8, '足軽', 'お山を焼くと聞いたが……まことか。仏罰が当たるだがや', 4], [15, '組頭', '声を立てるな。明ければ合図の貝が鳴る', 3.2]],
  saika: [[1.5, '組頭', '夜が明けたら小雑賀川を渡る。堀久太郎殿の手が先じゃ', 4], [8, '足軽', '川の向こうに火縄の火が見えるだがや。一つや二つではないぞ', 4], [15, '組頭', '雑賀の鉄砲は日の本一と聞く。離れるな', 3.2]],
  takato: [[1.5, '組頭', '森勝蔵殿らは、夜のうちに川下を渡って大手へ回られた', 4], [8, '足軽', '城の仁科五郎は、降れと言うた使いの僧の耳と鼻をそいで返したそうだがや', 4.4], [15.5, '組頭', '夜明けと共に、大手と搦手から一度に掛かるぞ', 3.4]],
};

// 序の始め（prologueTick の最初のコマ）
export function yomichiStart(rt, P, id) {
  const L = ON && !rt.G?.lord && YO[id], W = rt.world;
  if (!L || !W?.setTime || W.timeKey === 'night') return;
  try { W.setTime('night', true); } catch (e) { console.error(e); return; }
  const Y = P.yo = { fires: [], at: [] };
  // 篝火：道の二か所の脇（左右に替えて。四つだと描く回数が +5〜10＝高遠の関所が ✕）。台は進軍の道を塞がない四m 外
  for (const [k, side] of [[0.3, 1], [0.85, -1]]) {
    let s = P.L * k, i = 1;
    for (; i < P.R.length - 1; i++) { const l = Math.hypot(P.R[i][0] - P.R[i - 1][0], P.R[i][1] - P.R[i - 1][1]); if (s <= l) break; s -= l; }
    const [ax, az] = P.R[i - 1], [bx, bz] = P.R[i], l = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / l, uz = (bz - az) / l;
    const x = ax + ux * s + uz * 4 * side, z = az + uz * s - ux * 4 * side;
    if (W.walkable && !W.walkable(x, z)) continue;
    try { const f = W.addFire(x, z, { h: 1.3, size: 0.6 }); if (f) Y.fires.push(f); Y.at.push([x, z]); } catch (e) { console.error(e); }
  }
  try { Y.grp = kagaribiShared(rt.scene, W, Y.at); } catch (e) { console.error(e); }
  for (const [t, who, text, d] of L) rt.after(t, () => { if (!P.done && !rt.over) rt.say(who, text, d); }, true, true);
}

// 序の終わり：着いたら夜が明ける（skipped＝飛ばした時は一度に戻す）。戻した時刻の扱いをここで受け持ったら true
export function yomichiEnd(rt, P, skipped) {
  if (!P.yo) return false;
  const W = rt.world, day = P.wx?.time;
  for (const f of P.yo.fires) { try { W.removeFire(f); } catch (e) { /* 消せなくても進む */ } }
  try { W.setTime(day || 'day', !!skipped); } catch (e) { console.error(e); }
  return true;
}
