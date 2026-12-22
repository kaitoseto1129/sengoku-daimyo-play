// ======================================================================
// 根白坂　後半（9〜14分）：島津家久・義珍の主力の総がかり
//   ④「右の堀を守れ」：台地の東の縁から家久の手が右の堀を越えて来る
//   ⑤「土橋へ戻れ」：中央の土橋に義珍の旗本の新手。藤堂・戸川の援け → 黒田・小早川が島津の横を突くまで持つ
// 呼び方：steps の忠隣の段の後に main(rt, H) の物を並べる。
// ======================================================================
import { sfx } from '../audio.js';
import { NW } from './wide.js';
import { preFoes } from '../b_depth.js';
import { k712FarSpot } from '../spawn_sight.js';   // 12/09 クラウドわ K834：坂の下・台地の肩の出所は野の倍（砦と坂の上は絵図のまま）

// 11/18 cloud-31：音だけの一斉射だった。狭間の近く（三十五歩内）の味方の鉄砲が、堀の島津勢へ本当に撃つ（army_ranged の scriptSalvo）
function salvoAt(rt, at) {
  const A = rt.army, foes = A.groups.filter((g) => g.team === 1 && g.count && !g.routed);
  for (const g of A.groups) {
    if (g.team !== 0 || !g.count || g.routed || g.isPlayerSquad) continue;
    const c = g.center();
    if (Math.hypot(c.x - at.x, c.z - at.z) < 35) A.scriptSalvo?.(g, foes, 5);
  }
}
export const EAST = { x: 36, z: -4 };   // 右の堀の内（東の塀の内）
// 12/13 クラウド t08（描かずの探り _t08_breachprobe.mjs：右の堀の段〈cp9〉の『島津家久の先手』は K712 で本人の 120m 先に立ち、右の堀へ着くまで四十秒かかって、
//   段の間〈270〜350秒〉の斬り合いが 0〜3＝天王寺の関所 T=320 の段9 斬1）：忠隣の後の息継ぎ（rest）の頭に、同じ組を 120m 先の見えない所へ前もって立て、
//   出所と右の堀の間（堀の外）で構えて待たせる。波（t3）で段の寄せとして起こし二十秒駆け足。数・顔ぶれ・強さは同じ。置けない時は今まで通り。?k1213ka=0 で前
const K1213KA = !(typeof location !== 'undefined' && /[?&]k1213ka=0\b/.test(location.search));
function kaPre(rt, uS, uA) {
  if (!K1213KA || rt.flags._kaPreTried) return;
  rt.flags._kaPreTried = true;
  const D = rt.flags.dp, f = NW.fw(90, 30);
  const st = { x: EAST.x + (f.x - EAST.x) * 0.45, z: EAST.z + (f.z - EAST.z) * 0.45 };
  if (!D?.ctx || rt.world?.walkable?.(st.x, st.z) === false) return;
  const q = k712FarSpot(rt, st);
  if (!q) return;
  let g = null;
  try { g = preFoes(rt, D.ctx, st, { name: '島津家久の先手', from: q, list: [uS(3), uA(12)] }); } catch (e) { g = null; }
  if (!g) return;
  g.anchor = { ...st };
  rt.flags._kaPre = g;
}
function kaGo(rt) {
  const g = rt.flags._kaPre;
  if (!g || !g.count || g.routed) return null;
  const sp0 = g.speed;
  if (sp0 >= 1.6 && sp0 < 3.4) { g.speed = 3.4; rt.after(20, () => { if (g.speed === 3.4) g.speed = sp0; }); }
  return g;
}

export function main(rt, H) {
  const { hold, rest, uS, uA, uG, from, BREACH, STEP_TEXT } = H;   // K652②：H.fight も使う
  return [
    rest({ dur: 6, heal: 0.3, say: [['物見', '坂の下の松明が増えた！　家久・義珍の本手が動きました'], ['宮部継潤', '右の堀じゃ。東の縁から回るぞ']], fn: (r, m, resumed) => { if (!resumed) kaPre(r, uS, uA); } }),
    // ④ 右の堀：家久の手が東の台地の縁から堀を越える。途中で中央にも寄せが来る（「中央へ戻れ」の伏線）
    // 12/05 13:40 UTC クラウド t08（act bot 1314 の三戦で段の討 8・1・2）：忠隣を討った坂から本人が右の堀へ着くのに三十五秒かかり、
    //   その間に家久の先手が藤堂・塀の衆と斬り合って崩れかけていた。寄せの波は本人が右の堀の四十三m 内へ来てから数える（共通の fromArrival・四十秒で必ず始まる）。
    //   段の上限は着くまでの三十秒を足す（65→95）。敵の数・強さ・波の間は変えない
    hold({ at: EAST, dur: 45, limit: 95, fromArrival: true,   // 11/19 cloud-08 司令塔の決め（一戦4〜7分）：75→60・110→85（波は五十六秒まで）   // 11/18 夜50-41：戦の長さを4〜7分へ（波は五十六秒までに出る）
      r: 13, label: '右の堀', obj: STEP_TEXT[3],
      say: [['宮部継潤', '右の堀を守れ！　家久の手が東から来る！']],
      waves: [
        // off は持ち場 EAST からの差。絶対座標を入れると東の塀より外へ二重にずれる。
        // 塀の外で止めず、北端を回って守備範囲の内へ寄せる（道順は flankApproach）。
        { t: 3, say: ['足軽', '十文字の旗が堀に飛び込んだ！'], foes: () => [{ name: '島津家久の先手', from: NW.fw(90, 30), off: { x: 4, z: -4 }, list: [uS(3), uA(12)], noRout: 20, adopt: K1213KA ? () => kaGo(rt) : null }] },
        { t: 28, say: ['鉄砲頭', '堀の底に詰まった。狭間から放て！'], foes: () => { rt.army.play('volley', { x: 36, z: 8 }, 1.3); salvoAt(rt, { x: 36, z: 8 }); return [{ name: '島津家久の二の手', from: NW.fw(84, 46), off: { x: -2, z: -2 }, list: [uS(2), uA(10), uG(2)] }]; } },
        // 隊の要を東の塀（x=46）から離す。塀の上を着き先にすると列の端が止まる。
        { t: 56, say: ['足軽', '塀を越えた者がおる！　槍を入れよ！'], foes: () => [{ name: '塀を越えた島津勢', from: NW.fw(70, -20), off: { x: -4, z: -8 }, width: 8, list: [uS(3), uA(8)], noRout: 15 }] },
      ],
      noRefill: true, reward: '右の堀で家久の手を押し返した' }),
    rest({ dur: 5, heal: 0.25, say: [['使番', '土橋に義珍の旗本が！　中央が破られまする！'], ['宮部継潤', '中央へ戻れ！　土橋を守れ！']] }),
    // ⑤ 土橋へ戻る：義珍の旗本の新手。藤堂・戸川が来て、最後に黒田・小早川が島津の横を突く
    hold({ at: { x: BREACH.x, z: BREACH.z - 4 }, dur: 55, limit: 75,   // 11/19 cloud-08 司令塔の決め：85→75・120→95（援けは七十秒）
      r: 14, label: '土橋の塀', obj: STEP_TEXT[4],
      waves: [
        // 到着してから初めて知らせず、三十秒前に使番が後詰の接近を伝える。
        { t: 0, say: ['使番', '北の道に藤堂と宇喜多の旗！　高虎殿と戸川殿が砦へ向かっております！'], foes: () => [] },
        { t: 2, say: ['足軽', '島津の本手じゃ！　坂の下から新手が来る！'], foes: () => [{ name: '島津義珍の旗本', from: from(-6), list: [uS(4), uA(12)], noRout: 30 }] },
        { t: 30, foes: () => { H.todoArrive(rt); return [{ name: '島津の新手', from: from(20), off: { x: 10, z: 0 }, list: [uS(2), uA(10), uG(3)] }]; } },
        { t: 40, say: ['物見', '東の尾根に藤巴と三つ巴！　黒田殿と小早川殿の後詰が近づいております！'], foes: () => [] },
        { t: 62, say: ['足軽', '西の塀にも島津が回った！'], foes: () => [{ name: '西から回った島津勢', from: NW.fw(-72, -14), off: { x: -30, z: -10 }, list: [uS(2), uA(10)] }] },
        // 東の尾根から土橋の東脇へ歩いて着く時間を確保する。
        { t: 70, foes: () => { H.reliefArrive(rt); return []; } },
      ],
      noRefill: true, reward: '援けが来るまで土橋を守り抜いた' }),
    // K652②（11/25 Sanae・kaito「全部の戦を10分ぐらいに」）：援けの黒田・小早川が島津の横を突くのに合わせ、砦の兵も土橋から坂へ打って出た（島津は崩れて退いた）。
    //   その二つの斬り合いを段にする（待つ秒は延ばさず、打って出る相手と新手で長さを作る）。段の番号は後ろへ足すので、前の段の数（dpAt・goals5）は変わらない
    rest({ dur: 5, heal: 0.35, say: [['宮部継潤', '黒田と小早川が横を突いた！　今じゃ、土橋から打って出よ！'], ['足軽', 'おお、押し返すぞ！']] }),
    // 11/28 23時 クラウド t08 持ち主（K582・act bot --mobile 891秒の回：段7 が二百四十五秒）：fight の max は上限でなく、本人が斬り合う間は七分（AB_LIMIT）まで延びた。
    //   二段とも寄せと後続が出てから十分に戦う時間を残し、各九十秒で残りは退く。後続が来てからも一分以上戦える。
    // 広げた坂の下から寄せる時間を含め、本人が斬り合う猶予を残す。
    H.fight({ at: { x: BREACH.x, z: 30 }, obj: STEP_TEXT[5], max: 90, noRefill: true, limit: 150, timeoutWin: true,
      say: [['物見', '坂の下で島津の槍衆が踏みとどまり、上り返してくる！']],
      // 11/28 クラウド t08 持ち主（K712「兵が近くで湧かない」の残り）：坂へ打って出た二つの段の寄せは本人の 14〜40m 先に湧いていた。
      //   坂の下（z95〜112・本人から六十〜七十m）に立て、seek を広げて坂を上らせる（120m 先は戦場の端 z171 の外。z140 より下は義珍の本陣 z150 の際で、迎えに出た本人が本陣の鉄砲に倒れた）
      foes: () => [{ name: '坂に踏みとどまる島津勢', from: NW.fw(-4, 95), seek: 90 * NW.k, list: [uS(2), uA(10)], noRout: 60 }],
      later: [{ t: 25, say: ['足軽', '坂の下から新手じゃ！'], foes: () => [{ name: '坂を上り返す島津の新手', from: NW.fw(6, 105), seek: 90 * NW.k, list: [uS(2), uA(8)] }] }],
      reward: '土橋から打って出て、坂の島津勢を崩した' }),
    rest({ dur: 5, heal: 0.3, say: [['宮部継潤', '深追いはするな。坂の中ほどまでじゃ'], ['物見', '義珍の旗本が殿に残っておる！']] }),
    H.fight({ at: { x: 8, z: 40 }, obj: STEP_TEXT[6], max: 90, noRefill: true, limit: 150, timeoutWin: true,
      say: [['足軽', '丸に十字の旗の殿じゃ！　崩せば島津は退くぞ！']],
      foes: () => [{ name: '義珍の旗本の殿', from: NW.fw(10, 105), seek: 90 * NW.k, list: [uS(3), uA(8), uG(2)], noRout: 60 }],
      later: [{ t: 24, say: ['物見', '殿の後ろから鉄砲じゃ！　伏せよ！'], foes: () => [{ name: '殿の鉄砲衆', from: NW.fw(16, 112), seek: 90 * NW.k, list: [uG(3), uA(5)] }] }],
      reward: '坂の中ほどで島津の殿を崩した' }),
    rest({ dur: 6, heal: 0.3, say: [['小早川隆景', '島津の横腹を突いたぞ！　崩れる！'], ['物見', '島津の松明が、坂の下へ下がっていきます']],
      fn: () => { H.retreatAll(rt); sfx('horagai', 0.8); } }),
  ];
}
