// ======================================================================
// 「かかれ」までは歩いて寄せ、号令で駆け出す（kaito 12/09 関ヶ原「兵の動きを人らしく：初めはゆっくり進軍→『かかれー！』の号令で兵が走り出す」）
//   戦う隊（本人の組・供・町人・崩れた隊・わざと遅い隊・退く隊は除く）は、敵が 45m 内に来るまで歩みで寄せる
//   （徒 1.8m/秒・馬 3.4m/秒。隊の要も兵も同じ上限）。敵が 45m 内に入った時に一度だけ「かかれ」で、その隊は以後いつもの駆け足。
//   本人の 70m 内の隊だけ組頭・将が叫ぶ（叫びは六秒に一度まで・rt.say の門を通す）。字の説明・印は足さない。
//   11/6 BX「戦場では兵は散歩しない」の駆け足は、かかれの後にそのまま効く。
//   関ヶ原で作り、戦を足す時は ON_IDS に足す。?kakare=0 で前・=all で全戦。
// 入れ方：battle.js の update で毎コマ tick(rt, dt)。army_groups.js（隊の要）と army_move.js（兵の足）が kakareCap を見る。
// ======================================================================
import { K1976 } from './k1976.js';   // 12/30 K1976：?k1976=1 で全戦・歩み 1.4m/秒
const OFF = typeof location !== 'undefined' && /[?&]kakare=0(&|$)/.test(location.search);
const ALL = typeof location !== 'undefined' && /[?&]kakare=all(&|$)/.test(location.search);
export const ON_IDS = new Set(['k06_sekigahara']);
const NEAR = 45;      // 敵がこの内に入ったら「かかれ」
const WALK = K1976 ? 1.6 : 1.8;     // 徒の寄せの歩み（m/秒）。K1976：人の歩き（12/30 五本の測りで 1.4 は当たりが遅れたので 1.6）（docs/specs/jinkei_hensei_yasen_shiryou_1230.md 3-1）
const WALK_CAV = 3.4; // 馬の並足
const HEAR = 70;      // 本人がこの内にいれば叫びが聞こえる
const GAP = 6;        // 叫びの間（秒）

const LINES = ['かかれぇっ！', '者ども、かかれー！', '槍を揃えよ……かかれぇっ！', '今ぞ、かかれ！　遅れを取るな！'];
const LINES_CAV = ['駆けよ！　かかれぇっ！', '馬を入れよ、かかれー！'];

const on = (rt) => !OFF && (ALL || K1976 || ON_IDS.has(rt?.def?.key || rt?.def?.id));
const short = (n) => String(n || '').replace(/^.* /, '');

// その隊を歩みに留める上限（m/秒）。0＝留めない。隊ごとに半秒に一度だけ敵を探す
export function kakareCap(army, g, mounted) {
  if (!g || g._kkDone || g.isPlayerSquad || g.isTomo || g.civ || g.routed || g.noRun || g.order === 'retreat' || g.hidden || g.speed >= 4) return 0;   // 筋書きがわざと速めた隊（駆け戻る・突っ込む）は留めない
  if (!(g._kkAt > army.time)) {
    g._kkAt = army.time + 0.5;
    if (army.foeNear(g, NEAR)) {
      g._kkDone = true;
      if (army._kakareQ && army._kakareQ.length < 8) army._kakareQ.push(g);
      return 0;
    }
  }
  return mounted || g._cav ? WALK_CAV : WALK;
}

// 筋書きが号令を先に出す時（陣太鼓とともに突撃など）に呼ぶ：その隊はすぐ駆け出す
export function kakareNow(g) { if (g) g._kkDone = true; }

export function tick(rt, dt) {
  const A = rt?.army;
  if (!A) return;
  if (!on(rt) || rt.def?.town || rt.def?.dojo || rt.tut) { A._kakare = false; return; }
  A._kakare = !rt.over;
  const Q = A._kakareQ || (A._kakareQ = []);
  if (!Q.length) return;
  if (rt._prologue) { Q.length = 0; return; }
  const S = rt._kakareS || (rt._kakareS = { next: 0, n: 0 });
  const P = rt.player?.u;
  const t = rt.t || 0;
  let pick = null;
  if (P && t >= S.next) {
    let bd = HEAR;
    for (const g of Q) {
      if (!g.count || g.routed) continue;
      const d = Math.hypot(g.anchor.x - P.pos.x, g.anchor.z - P.pos.z);
      if (d < bd) { bd = d; pick = g; }
    }
  }
  Q.length = 0;
  if (!pick) return;
  const L = pick.leader && pick.leader.alive && !pick.leader.fleeing ? pick.leader : null;
  const who = L && L.name ? short(L.name) : pick.team === P.team ? '組頭' : '敵の組頭';
  const lines = pick._cav ? LINES_CAV : LINES;
  S.next = t + GAP;
  rt.say(who, lines[(S.n++) % lines.length], 2.6);
}
