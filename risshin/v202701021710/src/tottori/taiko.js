// ======================================================================
// 鳥取城　導入の段（0〜3分・docs/oda15_plan_1108.md 29）
// 太閤ヶ平の秀吉の本陣で下知を聞き、北西の櫓台から山の上の城を、西の土塁から千代川を見る（物見に着くと米舟の灯りが見つかる）。
// 大手口から下ると、場面は千代川の岸の組へ移る（元の①兵糧舟の段が始まる）。
// 入れ方：b_tottori.js の setup の終わりで install(rt, K) を一度。K は本体の定数（TAIKO・CASTLE）。
// ======================================================================
import { k15Off, k15Squad, k15Go as timedGo, k15Scenes, k15Fade } from '../oda15_kit.js';
import { evPerson } from '../b_ev6.js';
import { placeGroup, placePlayer, moveOrAsk } from '../b_opening.js';
const B5 = !/[?&]k1756b5=0\b/.test(globalThis.location?.search || '');   // K1756-98（b5）：暗転の黒の上に移しの釦を出さない
import { sfx } from '../audio.js';
import { K6KAWA, kawaAkari } from '../k6_kawa.js';   // 12/30 K1714：千代川を見る所を大手の坂の口へ（訳は k6_kawa.js の頭）
import { enemyGroup as enemyGroup0, allyGroup } from '../bhelp.js';
import { ttKeep } from './side.js';
const enemyGroup = (rt, o, list) => enemyGroup0(rt, ttKeep(o, list), list);   // 12/23：台本の組は K1270 の上限で削らない（side.js ttKeep・?k1223keep=0 で前）
import { dress } from '../b_inabayama.js';
import { fightingCount } from './combat.js';

const K1219MAKU = !/[?&]k1219maku=0(&|$)/.test(globalThis.location?.search || '');
// 12/19 20:10 UTC クラウド 鳥取の持ち主（act bot --mobile 1956-2：本人が幕の内の口の手前 (180,-137) で千二百秒止まり任務失敗。
//   印は口の内の点 (T.x, T.z+6.8) の二・八m 先＝自動の手は「着いた」と見て歩かず、印も幕の内の間は送られないまま）：
//   幕の内で口の内の点の三・五m 内に来たら、印を口の外 (T.x, T.z+11) へ延ばす（真っすぐ南へ口を抜ける線）。?k1219kuchi=0 で前
const K1219SAKI = !/[?&]k1219saki=0(&|$)/.test(globalThis.location?.search || '');
const K1219KUCHI = !/[?&]k1219kuchi=0(&|$)/.test(globalThis.location?.search || '');
const kuchiPt = (T, me) => K1219KUCHI && Math.hypot(me.x - T.x, me.z - T.z - 6.8) < 3.5 ? { x: T.x, z: T.z + 11 } : { x: T.x, z: T.z + 6.8 };
// 到着する役目は、時間だけで果たしたことにしない。
const k15Go = (rt, id, pos, r, text, label, fn, o = {}) =>
  timedGo(rt, id, pos, r, text, label, (r2) => {
    // 着いた後の台詞の間もピンを切らさない（関所3）：着いた所に残し、次の行き先で置き換える
    const p = typeof pos === 'function' ? pos() : pos;
    if (p) { const at = { x: p.x, z: p.z }; rt.marker('k15', () => at, label, { h: o.h || 3, guideAlways: true }); }
    fn(r2);
  }, { ...o, limit: Infinity });

// 11/18 クラウド持ち主 08:10（中学生の bot：最初の「北西の櫓台」で19→218秒止まり、印に着いても6秒なにも起きないが四度）：
//   坂の途中の印の輪は1.5〜4.5m と狭く、輪の際（二歩半の内）で行き来すると次の印へ移らなかった。輪の際に二秒半いれば次の印へ送る。
// 11/18 クラウド持ち主 20:10（中学生の bot：「北西の櫓台」50・62秒、「大手口」174秒に、印の九m 内で6秒なにも起きない）：
//   最後の印だけ、輪の際の外（九m 内）で土塁の裾や坂の縁に当たって三秒半近づけなければ着いたとする（途中の印で送ると坂を外れて十五分迷った）。
function slack(rt, st, me, w, r, far = false) {
  const d = Math.hypot(me.x - w[0], me.z - w[1]);
  // 11/19 07:50 UTC クラウド持ち主（中学生の bot 170秒：印「大手口」の九〜十m で止まり、6秒なにも起きない）：遠めの見なしを十m半まで
  if (far && d < 10.5 && d >= r + 2.5) {
    if (st.k == null || d < st.best - 0.4) { st.k = rt.t; st.best = d; }
    if (rt.t - st.k >= 3.5) { st.k = null; st.t = null; return true; }
    st.t = null; return false;
  }
  if (d >= r + 2.5) { st.k = null; st.t = null; return false; }
  if (st.t == null) st.t = rt.t;
  if (rt.t - st.t < 2.5) return false;
  st.t = null; st.k = null; return true;
}
const K0102SAKA = !/[?&]k0102saka=0(&|$)/.test(globalThis.location?.search || '');
const K0102MIRU_OFF = typeof location !== 'undefined' && /[?&]k0102miru=0(&|$)/.test(location.search);
export function install(rt, K) {
  const F = rt.flags;
  if (k15Off(rt)) return;
  const T = K.TAIKO, X = T.w / 2, Z = T.d / 2;
  F.k15on = true; F.k15stage = 'taiko';
  rt.unmark('hide');
  const back = rt.objectives.find((o) => o.id === 'main')?.text;
  // 本陣の内、秀吉の床几の南。組も後ろに付ける
  // 11/18 クラウド持ち主 22:55（写真⑥：始まりの画は真北の空き地を向き、旗本の塊と幟は左の端で操作の札に隠れた）：秀吉の床几の方へ向けて立つ
  moveOrAsk(rt, T.x + 8, T.z + 16, Math.atan2(-8, -16), '本陣の床几の前へ進む');
  k15Squad(rt, T.x + 10, T.z + 20);
  F.k15kanbei = rt.army.units.some((u) => u.alive && u.name === '黒田官兵衛') ? null
    : evPerson(rt, 0, '黒田官兵衛', { x: T.x - 5, z: T.z - 2 }, Math.PI, { calm: true, guard: 2, g: { noRetinue: true } });
  // 12/05 クラウド 鳥取の持ち主（act bot 3回に1回 1280秒：本人が幕の内の西 (145,-141〜-147) から出られず）：
  //   官兵衛一人の組へ共通の供回り（units.js retinueList）が侍と足軽を十四人足し、十六×十二m の陣幕の内の西半分（x142〜149・z-138〜-145）を埋めて、
  //   下知の後に口へ向かう本人の道を塞いでいた（描かずの数え）。幕の内は秀吉の床几の前なので、官兵衛は近習の侍二人（同じ組）だけにし、共通の供は足させない。
  //   秀吉の旗本二十二人（幕の口の外）・付城の兵は変わらない
  kusakari(rt, K, T);
  rt.banner('天正九年九月　太閤ヶ平', '羽柴秀吉の本陣。山の上の鳥取城を、付城と柵で囲む');
  // 大手口へは門の真北から真っすぐ下る（斜めに寄ると土塁の裾で止まった）
  const OTE_WP = [[T.x, T.z + Z - 10], [T.x, T.z + Z + 1]];
  let oi = 0;
  const oteSt = {}, northSt = {}, westSt = {};
  const ote = () => {
    const me = rt.player.u.pos;
    // 12/05 21:00 UTC クラウド 鳥取の持ち主（歴史好き bot --mobile 2040 の★★★：幕の口の西の外 (147.2,-135) で止まり、印「大手口」が千二百秒変わらず任務失敗。
    //   この行き先は時の切り上げが無い（limit Infinity）ので、門の内の印の十五m 内で十秒一歩も進めなければ、組頭が一言かけて着いた事にする（次の場面は暗転で岸へ移る）
    if (oteSt.sx == null || Math.hypot(me.x - oteSt.sx, me.z - oteSt.sz) > 0.8) { oteSt.sx = me.x; oteSt.sz = me.z; oteSt.st = rt.t; }
    const stalled = Math.hypot(me.x - OTE_WP[0][0], me.z - OTE_WP[0][1]) < 15 ? rt.t - oteSt.st : 0;
    if (stalled >= 5 && !oteSt.stallSaid) { oteSt.stallSaid = true; rt.say('組頭', '人垣で通れぬか。よい、組ごと門を回って下るぞ', 3); }
    if (stalled >= 10) return { x: me.x, z: me.z };
    while (oi < OTE_WP.length - 1 && Math.hypot(me.x - OTE_WP[oi][0], me.z - OTE_WP[oi][1]) < 3) oi++;
    // 11/19 クラウド持ち主（中学生の bot 192秒：門の内の印の七m 手前（陣小屋の脇）で止まり、6秒なにも起きない）：
    //   門の内は平らな陣の内（坂ではない）ので、途中の印も九m 内で三秒半近づけなければ門の外の印へ送る
    if (oi < OTE_WP.length - 1 && slack(rt, oteSt, me, OTE_WP[oi], 3, true)) oi++;
    // 11/19 07:58 UTC クラウド持ち主（中学生の bot 113秒：門の内の印の十m 内で迷い、6秒なにも起きない）：門の十m 内へ来たら一度だけ組頭が急かす
    if (!oteSt.said && Math.hypot(me.x - OTE_WP[0][0], me.z - OTE_WP[0][1]) < 10) { oteSt.said = true; rt.say('組頭', K6KAWA ? '門を出れば川が見えるぞ。急げ' : '門を出れば川岸じゃ。急げ', 3); }
    // 12/05 09:10 UTC クラウド 鳥取の持ち主（中学生の bot --mobile 0905 の 111秒★★：幕の口の外の東寄り (156,-135) から門の内の印 (152,-123) へ斜めに歩き、
    //   口の外の楯列（T.z+8.2・中央の空きは左右四・二歩）の東の端に当たって進めなかった）：櫓台の道（north）と同じく、幕の内にいる間は口の内側の点、
    //   幕の口から楯列までの間で真ん中から二歩より外にいる時は楯の切れ目の真北を先に印にする（真っすぐ南へ抜けられる）
    if (oi === 0 && Math.abs(me.x - T.x) < 8.5 && me.z > T.z - 6.5 && me.z < T.z + 5.2) return kuchiPt(T, me);   // 12/09 クラウドす K834：口の内の点が幕の線（T.z+6）の手前半歩だと、本人が T.z+5 で「着いた」と止まり千二百秒動かなかった（広げた太閤ヶ平・携帯の act bot）。点を幕の線の外へ
    if (oi === 0 && Math.abs(me.x - T.x) > 2 && Math.abs(me.x - T.x) < 10 && me.z >= T.z + 5.2 && me.z < T.z + 7.6) return { x: T.x, z: T.z + 7 };
    const w = OTE_WP[oi];
    // 11/18 クラウド持ち主 19:10（中学生の bot：印「大手口」に着いても20秒なにも起きない）：門の外の最後の印も、輪の際（四m＋二歩半）に二秒半いれば着いたとする
    if (oi === OTE_WP.length - 1 && (Math.hypot(me.x - w[0], me.z - w[1]) < 4 || slack(rt, oteSt, me, w, 4, true))) return { x: me.x, z: me.z };
    return { x: w[0], z: w[1] };
  };
  // 11/9 二巡：北の土塁の上（前の行き先）は土塁の内の法から登れず、本人も bot も土塁の裾で止まり、導入から先へ進めなかった。
  //   城を見る所は北西の櫓台（天守台）。西の土塁の内の坂を北へ上り、櫓台へ。行き先の印は坂の上り口・坂の上・櫓台と順に移す
  const B = (T.bankW || 8) / 2, nwX = T.x - X - B - 3, nwZ = T.z - Z;
  //   秀吉の床几を囲む内の幕の南の口を出て、幕と俵の間を西へ抜け、西の土塁の内（西の物見の所）から坂の上り口へ
  //   坂は細いので、坂の途中にも印を置き、上り口と坂の上では近くまで寄ってから次へ（指の棒の八方向でも坂から外れない）
  const WP = [[T.x - 1, T.z + 9.5, 1.5], [T.x - 11, T.z + 7.5, 2.5], [T.x - X + 9, T.z - 4, 4.5], [T.x - X + 2.5, T.z - 8, 2.5], [T.x - X + 2.5, T.z - 17, 2.5], [T.x - X + 2.5, nwZ + 2.9, 2.5], [nwX + 3, nwZ + 1, 6]];
  // 12/05 14:55 UTC クラウド 鳥取の持ち主（中学生 bot --mobile 1452 の 56秒★★：櫓台の印 (119,-170) の五・八m (124,-167) まで来て、櫓台の段差で寄れず東へ回り
  //   『着いても6秒なにも起きない』）：最後の印（櫓台の上）の輪を四→六m に。櫓台の縁から城は見えるので、着いた事にしてよい
  // 11/11 関所の2：最初の印（幕の口の南一歩・半径2.5）は幕の内でも着いた事になり、内の幕（z = T.z+6）に沿って西へ寄り、
  //   幕の西の角（T.x-8）で本人も bot も止まった（act の bot が十五分ここで止まる）。最初の印は口の外三歩半、半径一歩半に。
  // 11/9 徳川A：坂の道筋は x を 1.5 西へ（T.x-X+4 の線は坂の中ほど（z -157）の当たりに掛かり、bot が坂の下で十五分行き来した）
  let wi = 0;
  // 着いた判定は最後の印だけ（途中の印で着いた事にしない）：最後の印の内に入ったら、本人の足もとを返して k15Go を済ませる
  const north = () => {
    const me = rt.player.u.pos;
    const wi0 = wi;
    // 12/19 クラウド 鳥取の持ち主（act bot --mobile 0859-3：本人が陣幕の内の西の幕際 (174,-137〜-147) で千二百秒止まり任務失敗）：
    //   口の内 (182,-136) から二つ目の印（口の外の西）へ斜めに歩くと内の幕の南の線に沿って西へ滑り、幕の内の南西の隅で
    //   二つ目の印の輪の際（slack）に入って三つ目の印（坂の上り口）へ送られ、幕の西の線に押し付いたままになった。
    //   幕の内にいる間は印を送らず、どの印でも先に口の内側の点を印にする（?k1219maku=0 で前）
    const inCamp = Math.abs(me.x - T.x) < 8.5 && me.z > T.z - 6.5 && me.z < T.z + 5.2;
    //   幕の線（T.z+6）の内の際を滑る本人（z が T.z+5.2〜6）も幕の内に数える（口の東西の外れだけ・口の真ん中は通す）
    const campFix = K1219MAKU && wi <= 2 && Math.abs(me.x - T.x) < 8.5 && me.z > T.z - 6.5 && (me.z < T.z + 5.2 || me.z < T.z + 6.1 && Math.abs(me.x - T.x) > 1.5);
    if (campFix) { /* 幕の内では印を送らない */ }
    else {
    while (wi < WP.length - 1 && Math.hypot(me.x - WP[wi][0], me.z - WP[wi][1]) < WP[wi][2]) wi++;
    if (wi >= 1 && wi < WP.length - 1 && slack(rt, northSt, me, WP[wi], WP[wi][2])) wi++;   // 幕の口の外の一つ目は除く（幕の内で次へ送ると幕の角で止まる）
    // 11/18 クラウド持ち主 09:05（中学生の bot：櫓台の段が116秒・29秒に幕の口の印で6秒なにも起きない）：
    //   一つ目（幕の口の外・半径一歩半）も、幕の外（内の幕 z=T.z+6 より南）にいる時だけ輪の際の二秒半で次へ送る
    else if (wi === 0 && me.z > T.z + 7.5 && slack(rt, northSt, me, WP[0], WP[0][2])) wi++;
    // 12/19 22:40 UTC クラウド 鳥取の持ち主（act bot --mobile 2006-2：本人が庇いで西の坂の上り口の手前 (152,-155) へ外れ、
    //   印が二つ目（口の外の西 (171,-134)）のまま七十秒戻らず、段1 が二百十九秒）：平らな所の印（二つ目・三つ目）は、
    //   本人がその印より次の印に近く、その印の輪の外にいれば次へ送る（坂の上の印は今まで通り順に）。?k1219saki=0 で前
    while (K1219SAKI && wi >= 1 && wi <= 2 && Math.hypot(me.x - WP[wi][0], me.z - WP[wi][1]) > WP[wi][2] + 2.5 &&
      Math.hypot(me.x - WP[wi + 1][0], me.z - WP[wi + 1][1]) < Math.hypot(me.x - WP[wi][0], me.z - WP[wi][1])) wi++;
    }
    // 途中の印を過ぎたら札の一行を変える（着いても何も起きない時間を作らない・K175）
    if (wi !== wi0) rt.objProgress('main', wi >= 4 ? '坂を上りきる所。櫓台はもうすぐ' : wi >= 2 ? '西の土塁の内の坂を上る' : '幕の西へ抜ける');
    // 11/21 クラウド持ち主（歴史好き bot 45秒：途中の印の十m 内で6秒なにも起きない）：印が替わらず四秒半、印の十m 内にいたら、
    //   その印ごとに一度だけ組頭が次の道を声で言う（字の札は足さない）
    // 12/05 クラウド持ち主（中学生の bot 60秒：「北西の櫓台」の十m 内で6秒なにも起きない）：同じ印で一度言った後、離れて戻ると黙っていた。
    //   同じ印でも、前に言ってから十二秒たてば、もう一度だけ言い直す
    if (wi !== northSt.sayWi || (rt.t - (northSt.sayT || 0) > 12 && (northSt.sayN || 0) < 2)) {
      if (wi !== wi0 || northSt.nearT == null) northSt.nearT = rt.t;
      if (Math.hypot(me.x - WP[wi][0], me.z - WP[wi][1]) >= 10) northSt.nearT = rt.t;
      else if (rt.t - northSt.nearT >= 4.5) {
        northSt.sayN = northSt.sayWi === wi ? (northSt.sayN || 0) + 1 : 0;
        northSt.sayWi = wi; northSt.sayT = rt.t;
        rt.say('組頭', wi >= 4 ? 'この坂を上りきれば櫓台じゃ。城がよう見えるぞ' : wi >= 2 ? '土塁の内の坂を、北へ上れ' : '幕と俵の間を西へ抜けよ', 3);
      }
    }
    // 11/19 13:40 UTC k365-cloud-50（中学生の bot：秀吉の陣幕の内の西寄り (145,-140) から口の外の印へ斜めに歩き、口の西の幕に当たって千秒滑り続けた）：
    //   幕の内（camp の幕＝東西十六m・南北十二m・口は南の真ん中）にいる間は、先に口の内側の点を印にする（真っすぐ南へ出られる）
    if (wi === 0 && inCamp || campFix) return kuchiPt(T, me);   // 12/09 クラウドす K834：口の内の点が幕の線（T.z+6）の手前半歩だと、本人が T.z+5 で「着いた」と止まり千二百秒動かなかった（広げた太閤ヶ平・携帯の act bot）。点を幕の線の外へ
    // 幕を出た直後も楯列の切れ目を通る。西の印へ斜めに進むと楯に塞がれる。
    if (wi === 0 && Math.abs(me.x - T.x) > 2 && Math.abs(me.x - T.x) < 10 && me.z >= T.z + 5.2 && me.z < T.z + 7.6) return { x: T.x, z: T.z + 7 };
    const w = WP[wi];
    if (wi === WP.length - 1 && (Math.hypot(me.x - w[0], me.z - w[1]) < w[2] || slack(rt, northSt, me, w, w[2], true))) return { x: me.x, z: me.z };
    return { x: w[0], z: w[1] };
  };
  // 櫓台から川の物見へも、上った坂を戻る。直線では土塁の法面を横切って止まる。
  const WEST_WP = WP.slice(2, -1).reverse();
  let westIndex = 0;
  const west = () => {
    const me = rt.player.u.pos;
    while (westIndex < WEST_WP.length - 1 &&
        Math.hypot(me.x - WEST_WP[westIndex][0], me.z - WEST_WP[westIndex][1]) < WEST_WP[westIndex][2]) westIndex++;
    if (westIndex < WEST_WP.length - 1 && slack(rt, westSt, me, WEST_WP[westIndex], WEST_WP[westIndex][2])) westIndex++;
    const w = WEST_WP[westIndex];
    if (westIndex === WEST_WP.length - 1 && (Math.hypot(me.x - w[0], me.z - w[1]) < w[2] || slack(rt, westSt, me, w, w[2], true))) return { x: me.x, z: me.z };
    return { x: w[0], z: w[1] };
  };
  // 門を出て 24m の坂の口。櫓台から西の土塁の坂を下り（west）、門を抜けて（ote）、まっすぐ
  const SAKA = [T.x - 3, T.z + Z + 24], sakaSt = {}, sakaDet = {};
  let leg = 0;
  const saka = () => {
    const me = rt.player.u.pos;
    for (; leg < 2; leg++) {
      // 1/02 16 UTC クラウド 鳥取の持ち主（act bot 1503・1558：坂の印が幕の口の外の切れ目 (182,-135) になり、本人が口の西の幕と楯列の間の狭い筋 (177,-135) で
      //   秀吉の旗本と組の兵に塞がれ 81〜117 秒の三十六秒動けず、ote の十秒の立ち止まりでやっと坂へ送られた・★★「大手の坂」80秒）：
      //   西の土塁の坂から下りて来た時は、幕と楯列の間の筋へ入らず、楯列の西の端の南（内陣の南西の平場）を先に通ってから門へ。?k0102saka=0 で前
      if (leg === 1 && K0102SAKA && !sakaSt.detDone) {
        if (sakaSt.west == null) sakaSt.west = me.x < T.x - 8.5;
        const D = [T.x - 16, T.z + 11];
        if (!sakaSt.west || me.z > T.z + 9.5 || Math.hypot(me.x - D[0], me.z - D[1]) < 3 || slack(rt, sakaDet, me, D, 3)) sakaSt.detDone = true;
        else return { x: D[0], z: D[1] };
      }
      const q = leg ? ote() : west(); if (q.x !== me.x || q.z !== me.z) return q;
    }
    if (Math.hypot(me.x - SAKA[0], me.z - SAKA[1]) < 4 || slack(rt, sakaSt, me, SAKA, 4, true)) return { x: me.x, z: me.z };
    return { x: SAKA[0], z: SAKA[1] };
  };
  if (K6KAWA) kawaAkari(rt, () => F.k15stage === 'taiko');
  // 1/02 kaito2 フル五（自動の目「鳥取 48〜83 秒 城と千代川が外」・docs/specs/k0102_tottori_miru.md）：見る所に着いても目は歩いて来た向き（櫓の柱・門）のままで、
  //   見る的（久松山の頂の城・千代川）が画面に入らなかった。着いた時に一度だけ、一秒足らずで目を的へ回す。本人が三歩動いたら止める（操作と取り合わない）。?k0102miru=0 で前
  const miru = (tx, tz, up) => {
    if (K0102MIRU_OFF) return;
    F.ttMiru = (F.ttMiru || 0) + 1;   // 道具が撮る合図（_k2f4_fuda_mato.mjs の WATCH）
    const p = rt.player, u = p.u, x0 = u.pos.x, z0 = u.pos.z, goal = Math.atan2(tx - x0, tz - z0); let n = 0;
    const pit0 = p.pitch;
    // 見終えて歩き出したら（三歩）、上げた目を元の高さへ戻す。本人が指で目の上下を変えていたら触らない
    const modosu = () => {
      if (up === undefined || rt.over || !Number.isFinite(pit0)) return;
      if (Math.hypot(u.pos.x - x0, u.pos.z - z0) <= 2 && !stop()) { rt.after(0.3, modosu, true); return; }
      if (Math.abs(p.pitch - up) > 0.06) return;
      let k = 0; const back = () => { p.pitch += (pit0 - p.pitch) * 0.22; if (++k < 22) rt.after(0.04, back, true); else p.pitch = pit0; };
      back();
    };
    if (up !== undefined) rt.after(1.5, modosu, true);
    const tick = () => {
      if (stop() || rt.over || !u.alive || Math.hypot(u.pos.x - x0, u.pos.z - z0) > 2) return;
      let d = goal - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      p.yaw += d * 0.22;
      if (up !== undefined && Number.isFinite(p.pitch)) p.pitch += (up - p.pitch) * 0.22;   // 山の上の城は目を少し上げないと画面の上の縁（両軍の数の帯）に隠れる
      if (++n < 22 && Math.abs(d) > 0.02) rt.after(0.04, tick, true);
    };
    tick();
  };
  const stop = () => F.k15stage !== 'taiko';
  // 開始位置から秀吉へ斜めに進むと、口の外の楯列に当たる。
  // まず楯の南で中央へ寄り、幕の口を真っすぐ通る。到着は秀吉の前で判定する。
  const audienceEntry = { x: T.x, z: T.z + 12 };
  const audienceGoal = { x: T.x, z: T.z };
  let audienceEntered = false;
  const audience = () => {
    const me = rt.player.u.pos;
    if (!audienceEntered && Math.hypot(me.x - audienceEntry.x, me.z - audienceEntry.z) < 1.8) {
      audienceEntered = true;
      rt.objProgress('main', '幕の口から、秀吉の前へ進め');
      // 開戦の溜め（prelude.js）の間は筋書きの時計が止まり、秀吉の前に着いても下知が始まらない。幕の口へ入ったら溜めを解く。
      if (rt.prelude && rt.prelude !== 'done') rt.prelude.danger = true;
    }
    return audienceEntered ? audienceGoal : audienceEntry;
  };
  const kishi = () => {
    k15Fade(rt, () => {
      const c = F.hide.center();
      const ask = () => moveOrAsk(rt, c.x + 8, c.z + 6, -Math.PI / 2, '川岸の組のところへ進む', { must: true });
      if (B5) rt.after(3.4, () => { if (!rt.over && !rt.flags.ending && rt.player.u.alive) ask(); }, true); else ask();
      k15Squad(rt, c.x + 12, c.z + 10);
      F.k15on = false; F.k15stage = 'bank'; rt.unmark('k15'); F.ttKishiT = rt.t;   // 釦が出るまでの 3.4 秒も任務の一行を「川岸の組へ」にする（b_tottori.js ttWaitsWarp・自動の目 1/02 86→88 秒の行き来）
      if (back) rt.obj('main', back, 'main', true);
      F.stepT = rt.t;
    }, '千代川の岸', '夜更け。米舟の灯りが近い');
  };
  k15Go(rt, 'tk-hide', audienceGoal, 7, '本陣で、秀吉の下知を聞け', () => audienceEntered ? '羽柴秀吉' : '本陣の口', () => {
    rt.setPhase('taiko-orders');
    rt.objProgress('main', '秀吉の下知を聞いている');
    rt.say('羽柴秀吉', 'あの山が鳥取城じゃ。吉川経家が籠もっておる', 5);
    k15Scenes(rt, [
      [5, () => rt.say('黒田官兵衛', '城には兵と民を合わせ、四千ほどが籠もるとか', 4.5)],
      // 米の買い占めは真偽不明。docs/battle_learn/tottori.md に従い、陸の補給路を断った報告にする。
      [4.5, () => rt.say('黒田官兵衛', '付城と柵で、陸の米の道は断ちました', 4)],
      [4.5, () => rt.say('羽柴秀吉', '力攻めはせぬ。米を通さず、城が降るのを待つのじゃ', 5)],
      [5, () => rt.say('黒田官兵衛', '北西の櫓台から城の様子を見て参れ', 4)],
    ], () => {
      // 11/19 07:45 UTC クラウド持ち主（中学生の bot 30・38秒：秀吉の前から幕の口の印まで十m 足らずで、着いても6秒なにも起きない）：
      //   下知の三秒後、まだ幕の内にいれば組頭が道筋を声で言う（字の札は足さない）
      rt.after(3, () => { if (!stop() && wi === 0) rt.say('組頭', '幕の口を出て、西の坂から櫓台へ上りまする', 3.5); });
      k15Go(rt, 'tk-north', north, 0.01, '北西の櫓台から城を見よ', '北西の櫓台', () => {
      // 物見に着いたら：城の煙と、城の上に立つ旗の少なさが見える
      // 当て直し 1/02：main に先に入った同じ根の直し（着いた時に一度で向ける）は、下の miru（見える城の影＝久松山の頂へ一秒足らずで回し、目を少し上げる）に置き換える。
      //   両方残すと、一度で向いた後は回す差が 0 で miru がすぐ止まり、目が上がらず城が帯に隠れた（箱で測り：目の上げ −0.03 のまま）。切る旗は同じ ?k0102miru=0
      miru(58, -157, 0.3);   // 久松山の頂（遠見の山上ノ丸・b_tottori.js IT）
      rt.banner('久松山の城', '炊ぐ煙が細い。城の米は残り少ない');
      rt.award((t) => t.side.push('太閤ヶ平から城の様子を見た'), '太閤ヶ平から城の様子を見た');
      // 12/05 18:50 UTC クラウド 鳥取の持ち主（一戦が 484〜555秒で 7分を越える・櫓台の立ち話 14秒）：
      //   官兵衛の下知（西の土塁へ）を先に言い、使番の見回りの報せ二つは土塁へ歩く間に声で流す（台詞は削らない・重ならない幅）
      k15Scenes(rt, [
        [3, () => rt.say('足軽', '城の煙が、昨日より細くなっております', 4)],
        [4, () => rt.say('黒田官兵衛', K6KAWA ? '残る道は千代川だけ。大手の坂から川を見よ' : '残る道は千代川だけ。西の土塁から川を見よ', 4)],
      ], () => (rt.after(4, () => { if (!stop() && F.k15at?.id === 'tk-west') rt.say('使番', '北道、異常なし', 2.5); }, true),
        // 包囲線の見回り（docs/tottori_spec_1109.md 0:00〜2:00）：使番が囲みの道を一つずつ告げる
        rt.after(7, () => { if (!stop() && F.k15at?.id === 'tk-west') rt.say('使番', '西の谷も封鎖。海側への道も押さえております', 3.5); }, true),
        k15Go(rt, 'tk-west', K6KAWA ? saka : west, 0.01, K6KAWA ? '大手の坂から、千代川を見よ' : '西の土塁から、千代川を見よ', K6KAWA ? '大手の坂' : '西の土塁', () => {
        // 物見に着いたら：川面に米舟の灯り。使番が駆け込み、下知が変わる
        if (K6KAWA) miru(rt.player.u.pos.x - 60, rt.player.u.pos.z + 19);   // 坂の口から木を伐った見通しの筋（k6_kawa.js sakaMieru：西南西）
        rt.banner('千代川に灯り', '河口の囲みを抜けた毛利の米舟が、岸に着いた');
        sfx('horagai', 0.4);
        rt.award((t) => t.side.push('物見で米舟の灯りを見つけた'), '物見で米舟の灯りを見つけた');
        rt.say('黒田官兵衛', '灯りが二つ。米舟じゃ。松井殿の舟手の囲みを抜けて来たか', 4.5);
        k15Scenes(rt, [
          [4.5, () => rt.say('使番', '川岸の組が、舟の番とにらみ合っております', 4)],
          [4, () => rt.say('羽柴秀吉', 'その組に加われ。米を一粒も城へ入れるな。舟を二艘とも焼け', 5)],
        ], () => K6KAWA ? kishi() : k15Go(rt, 'tk-ote', ote, 0.01, '大手口へ下れ', '大手口', kishi, { progress: '坂の途中、傷ついた兵とすれ違う' }), stop);
      })), stop);
      });
    }, stop);
  }, { guide: audience, canArrive: () => audienceEntered });
  // 大手口へ下る道でも、遠くの火と声で囲みの広さを見せる
  rt.after(1, () => { if (!stop()) rt.say('組頭', '殿の前じゃ。膝をつけよ', 3); });
}

// 12/12 20:40 UTC クラウド 鳥取の持ち主（天王寺の関所 ✕・ikusa_rules：段0 の太閤ヶ平の下知と見回り（約百秒）は本人の百m 内の敵 0・斬り合い 0）：
//   飢えた城兵が夜ごと柵の外へ草や稲の根を刈りに出て、付城の番に撃たれ斬られた（信長公記・太閤記の「柵際の城兵」）。
//   太閤ヶ平の西の平ら（土塁の外・本人の道の外）で、城の草刈りの兵と付城の番が斬り合う。段0 の間だけ、半ば崩れるたびに三秒で新手（八度まで）。
//   番も六人を割れば新しい番が出る。段が岸へ移れば残りは消す（重さを残さない）。人数は一組 城方 十六・番 十二、一コマ二人ずつ組む（queue）。?k1212ks=0 で前。
const K1219BAN = !/[?&]k1219ban=0(&|$)/.test(globalThis.location?.search || '');
const K1212KS = !(typeof location !== 'undefined' && /[?&]k1212ks=0\b/.test(location.search));
const K0102KS = !/[?&]k0102ks=0(&|$)/.test(globalThis.location?.search || '');
function kusakari(rt, K, T) {
  if (!K1212KS || !K.ODA) return;
  const F = rt.flags, W = rt.world;
  const flat = (x, z) => W.walkable(x, z) && W.slopeTan(x, z) <= 0.45;
  const spot = (x0, z0) => { for (let r = 0; r <= 12; r += 3) for (let a = 0; a < 8; a++) { const x = x0 + r * Math.cos(a * Math.PI / 4), z = z0 + r * Math.sin(a * Math.PI / 4); if (flat(x, z)) return { x, z }; } return null; };
  // 西の尾根（x が T.x-70 より西）は平らの縁に段差があり、尾根の上の城兵と平らの番が寄り合えず斬り合わなかった（描かずの数え）。両方とも平らに置く
  // 12/12 23:00 UTC クラウド 鳥取の持ち主（act bot --mobile 2249・POSLOG：段0 が二百八十秒（前は百十八秒）・討ち取り0。草刈りの兵（aggro 30）が
  //   北西の櫓台 (146,-171) の三十m 先から櫓台の本人へ上って来て、本人が百秒あまり庇い続け、西の土塁へ下りられなかった）：
  //   斬り合いの場を平らの南（櫓台・坂の道から五十m 余り・土塁の外）へ離す。?k1212ks2=0 で前
  const KS2 = !(typeof location !== 'undefined' && /[?&]k1212ks2=0\b/.test(location.search));
  const foe = KS2 ? spot(T.x - 58, T.z + 22) || spot(T.x - 60, T.z - 4) : spot(T.x - 60, T.z - 4),
    ban = KS2 ? spot(T.x - 44, T.z + 22) || spot(T.x - 45, T.z - 4) : spot(T.x - 45, T.z - 4);
  if (!foe || !ban) return;
  const mine = F.ttKusa = { gs: [], n: 0, foe, ban };
  // 12/12 23:15 UTC クラウド 鳥取の持ち主（関所の脳の探り：六十秒あたりで新しい番が本陣の口 (180,-124) に湧き、残った草刈りの兵が櫓台の本人を狙った）：
  //   foe・ban の同じ物を組の持ち場に渡していて、組が動くたび点そのものが書き換わっていた。組へは写しを渡す
  const guardUp = () => {
    const g = allyGroup(rt, { fixed: true, name: '付城の番', anchor: { ...ban }, facing: -Math.PI / 2, width: 5, aggro: 18, morale: 80, queue: 'rest' },
      dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 11 }], K.ODA));
    mine.gs.push(g); mine.guard = g; mine.gT = rt.t; (mine.guards || (mine.guards = [])).push(g);
  };
  guardUp();
  const wave = () => {
    mine.n++;
    const g = enemyGroup(rt, { fixed: true, k712here: true, faction: 'mori', name: '城の草刈りの兵', anchor: { ...foe }, facing: Math.PI / 2, width: 5, order: 'attack', aggro: 30, morale: 45, queue: 'rest' },
      dress([{ type: 'samurai', n: 1, o: { flag: 'mori', flagScale: 0.6 } }, { type: 'ashigaru', n: 15, o: { hat: 'hachimaki', cdBase: 2.4, windup: 0.65 } }], K.HUNGRY));
    K.hungryLook?.(g);
    g._ttBorn = rt.t; mine.gs.push(g); mine.cur = g;
  };
  wave();
  const gone = () => { for (const g of mine.gs) for (const u of [...g.units]) if (!u.gone) rt.army.despawn(u); mine.gs.length = 0; };
  const tick = () => {
    // 組み途中（一コマ二人ずつ）の兵が消した後に出ても残らないよう、四秒後にもう一度消す
    if (F.k15stage !== 'taiko' || rt.over) { const gs = [...mine.gs]; gone(); rt.after(4, () => { for (const g of gs) for (const u of [...g.units]) if (!u.gone) rt.army.despawn(u); }, true); return; }
    // 草刈りの兵が半ば崩れたら三秒おいて次の組（八度まで・前の組の残りと重なって途切れない）。番も六人を割れば新しい番（六度まで）
    // 本人が斬り合いへ寄っている間（三十五m 内）は新手を出さない（関所の bot が段0 で二百四十秒、尽きない新手と斬り合い続けた）
    const P = rt.player?.u?.pos, near = P && Math.hypot(P.x - foe.x, P.z - foe.z) < 35;
    // 1/02 鳥取の持ち主（自動の目 K1228：8・14・20・26・44・50・66 秒と六秒ごとに十六人の新手＝七十秒で百十二人が本人の 80m 内に湧き、26 秒の一組は画面に映った）：
    //   新手は見えない所から持ち場へ歩かせる（bhelp.js K1228）ので、歩く間も組み途中も斬り合う数が八人以下に見え、崩れていないのに次を出していた。
    //   歩き終えて一度は十二人が斬り合いに揃った組だけ「半ば崩れた」を見る（四十秒たっても揃わない組は今まで通り）。?k0102ks=0 で前
    const cur = mine.cur, fc = cur ? fightingCount(cur) : 0;
    if (cur && K0102KS) cur._ttPeak = Math.max(cur._ttPeak || 0, cur._k712Walk ? 0 : fc);
    const ripe = !K0102KS || cur && (cur._ttPeak >= 12 || rt.t - (cur._ttBorn ?? rt.t) > 40);
    if (near) mine.wait = null;
    else if (mine.n < 8 && cur && fc <= 8 && ripe) {
      if (mine.wait == null) mine.wait = rt.t;
      else if (rt.t - mine.wait >= 3) { mine.wait = null; wave(); }
    }
    if (mine.guard && rt.t - mine.gT > 8 && fightingCount(mine.guard) < 6 && (mine.gn = (mine.gn || 0) + 1) <= 6) guardUp();
    // 12/19 クラウド 鳥取の持ち主（act bot --mobile 0859-2 の91秒★★：『付城の番』六人が attack・行き先無しのまま (56,-78) で重なり6組）：
    //   番は崩れて逃げる草刈りの兵を城の坂まで追い、相手が尽きた所（番の場から八十m 先）で一点に固まって立っていた。
    //   番の場から四十五m より離れ、十五m 内に敵がいなければ、番の場へ戻して構えさせる（?k1219ban=0 で前）
//   （二十二m で戻すと草刈りの斬り合いの場から番が抜け、草刈りの兵が西の土塁の本人へ寄って大手口の段が百七十秒延びた・0925 の二本）
    if (K1219BAN) for (const g of mine.guards || []) {
      const c = g.routed ? null : g.center?.();
      if (!c || Math.hypot(c.x - ban.x, c.z - ban.z) < 45 || g._ttBanBack && rt.t - g._ttBanBack < 6) continue;
      if (rt.army.units.some((u) => u.alive && u.team === 1 && !u.gone && Math.abs(u.pos.x - c.x) < 15 && Math.abs(u.pos.z - c.z) < 15)) continue;
      g._ttBanBack = rt.t; g.order = 'hold'; g.dest = null; g.path = null; g.focus = null; g.anchor = { ...ban };
    }
    rt.after(2, tick, true);
  };
  rt.after(2, tick, true);
}
