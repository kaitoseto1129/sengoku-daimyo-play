// 名のある将の供回り（kaito 11/2 Q・全戦）
//   名のある将（武将・名あり）は一人でいない：同じ隊の侍を供回りにし、足りなければ見えない所で侍を足して将を囲ませる。
//   敵の将は倒すのが大変（命を二倍）。敵の将が襲われたら、近くの備が助けに来る（突っ立たない）。
//   供回りの動き（将を囲み、将へ寄る敵を迎える）は officer.js の officerThink と guardSpot。
import { UX } from './unit_x.js';
import { FACTION } from './units_data.js';
import { guardSpot } from './officer.js';
import { MEM_BUDGET, realCapOf, REALCAP_Q } from './device_tier.js';
import { Group, idMark, idRestore } from './units_group.js';

// 11/22 クラウド k06 持ち主（K564）：記憶の少ない端末（予算 real 205＝4GB・225＝6GB・180＝3GB）でも 242 まで足していた。
//   関ヶ原 k06 の mem=4 の描かずの数えで始めから終わりまで本物 242（予算205）、戦の紙が三秒ごとに越えを外すと供回りが二人ずつ足し直し、外しと足しが回り続けた。予算から八を引いた数までにする（8GB・PC は今まで通り 242）
const CAP = MEM_BUDGET.real ? Math.min(242, MEM_BUDGET.real - 8) : 242;          // 本物の兵の上限（250）に少し余裕を残す
const SPAWN_FAR = 42;     // 遊び手からこれより遠い時だけ足す（目の前に湧かせない）
// 12/05 kaito2 毎時二（K712 kaito 11/26「兵が近くでループしてくるのはやめて」・木津川口 k08 の描かずの数え）：開戦の後の足しは
//   ①本人の六十m 外で、カメラから百十m 外・カメラの後ろ・丘の陰（画面に映らない所）だけ ②討たれた供回りを足し直すのは一人の将に want 人まで
//   （明石全延の組の侍が本人の三十九〜五十m・画面の内に、討つたび二人ずつ五度湧き直していた）。?k712ret=0 で前の足し方
const RET_OLD = typeof location !== 'undefined' && /[?&]k712ret=0/.test(location.search);
const SPAWN_FAR_MID = 60, CAM_FAR = 110;
// 12/25 K1344（Kaito zensen・kaito「近づいたら兵がワープしてくる」・全戦共通）：将がカメラの 110m 内でも「画面の外（前から七十五度より外）」なら映らないと数え、
//   供回りを将の脇へ一コマで移して・作っていた（関ヶ原 描かず：平塚為広 191秒 (-260,64)→(-102,57)・大谷吉勝・福島正則の手＝本人の 57〜81m へ 115〜220m の跳び。
//   list-15 の描く測りは明石全登の手 12人）。振り向くと、さっきまで居なかった兵が将の周りに立っている。110m 内は映る所と数え、供回りを移さない・足さない（地形の陰も数えない＝直した後の流しで、丘の陰の将へ 50〜66m で跳ぶのが残った）
//   （供回りは本人が 110〜170m に居る間に足る。開戦五秒の内は前の通り）。?k1344=0 で前
const K1344 = typeof location === 'undefined' || !/[?&]k1344=0(&|$)/.test(location.search);
function unseen(rt, L) {
  if (RET_OLD) return true;
  const cam = rt.camera, cp = cam?.position;
  if (!cp) return true;
  const dx = L.pos.x - cp.x, dz = L.pos.z - cp.z, d = Math.hypot(dx, dz);
  if (d > CAM_FAR) return true;
  const e = cam.matrixWorld?.elements;   // カメラの前は −Z（列の 8〜10）
  if (K1344) return false;   // 110m 内は、画面の外でも地形の陰でも映る所と数える（地形の測りは足元の一点で、丘の向こうの旗・頭は見えている）
  if (e && -(dx * e[8] + dz * e[10]) < 0.26 * d * Math.hypot(e[8], e[10])) return true;   // 前から七十五度より外（携帯の横長の画面の外）
  return !!rt.army.terrainBlocks?.({ x: cp.x, y: cp.y - 1.5, z: cp.z }, L.pos);
}
// 11/16 K341⑤ iMac n-kiba：本物の兵が上限を超えた戦（設楽原 286 人など）では、後ろの本陣の将（信長・家康・勝頼）が一人きりで立っていた。
//   一人きり（供回り三人未満）の将へ遊び手が LONE_NEAR まで近づいたら、上限を超えても EXTRA まで供回りを足す。遊び手が LONE_DROP より離れたら、足した者を消して枠を返す
const LONE_NEAR = 170, LONE_DROP = 260, EXTRA = 12;

// 12/23 片付けの係6（K390・K398・K402・K408・K409）：兵の上限を 150 に下げた（K1270・kaito 12/21）後、上の足しは枠が無くて全部消え、
//   戸次川の家久の十 m 内の守りが 0 人・仙石の供が 19→5 人になっていた。上限は変えず、本人から SWAP_FAR より遠く画面に映らない
//   同じ家の名の無い兵を（遠い軍勢の見せの兵はそのまま）、本人の近くの一人きりの将の供へ移す。?k390sw=0 で前
//   初めは外して侍を新しく作っていたが、作る一コマが最大 379ms 止まった（CPU 4倍遅く・重さの関所で森部と木津川口が ✕）。今いる兵の隊だけを替え、何も作らない
const SWAP = !(typeof location !== 'undefined' && /[?&]k390sw=0\b/.test(location.search));
const SWAP_FAR = 120, SWAP_MAX = 30, SWAP_HAVE = 6, _far = [];
function swapFar(rt, to, want) {
  const A = rt.army, p = rt.player.u.pos; _far.length = 0;
  for (let gi = 0, GS = A.groups; gi < GS.length; gi++) {
    const g = GS[gi];
    if (g === to || g.team !== to.team || g.faction !== to.faction || g.isPlayerSquad || g.civ || g.capKeep || (g.count || 0) < 2) continue;
    const big = g.count >= 10;
    if (!big && headOf(g)) continue;   // 将のいる組は、十人以上いて供でない兵の余りがある時だけ
    let k = big ? Math.min(4, g.count - 8) : 1;   // 小さな組からは一人だけ
    for (let i = g.units.length - 1; i >= 0 && k > 0; i--) {
      const v = g.units[i];
      if (!canGuard(v, true) || v.noRetinue || v === g.leader || v.officerGuard || v.atk || (v.target && v.target.alive) || v.mounted || v.inside || v.climb || v.perch) continue;
      const d = Math.hypot(v.pos.x - p.x, v.pos.z - p.z);
      if (d < (big ? SWAP_FAR : 150) || !unseen(rt, v)) continue;
      UX(v)._k390d = d; _far.push(v); k--;
    }
  }
  if (!_far.length) return null;
  _far.sort((x, y) => (x.type === 'ashigaru') - (y.type === 'ashigaru') || UX(y)._k390d - UX(x)._k390d);   // 侍を先に、遠い順
  const out = _far.slice(0, want); _far.length = 0;
  for (const v of out) {
    // 前の隊の持ち場を詰める（units.js の despawn と同じ数え方。討たれた数には入れない）
    const g = v.group; for (const o of g.units) if (o !== v && o.slot > v.slot) o.slot--;
    if (g._slotTypes) g._slotTypes.splice(v.slot, 1);
    g.units.splice(g.units.indexOf(v), 1); g.initial = Math.max(0, g.initial - 1); g._mix = null; g._cntF = -1;
    v.group = to; v.slot = to.units.length; if (to._slotTypes) to._slotTypes[v.slot] = v.type; to.units.push(v); to.initial = Math.max(to.initial || 0, to.units.length); to._mix = null; to._cntF = -1;
    v.moveTo = null; v.target = null; v.aiT = 0; if (v.vel?.set) v.vel.set(0, 0, 0);
  }
  return out;
}

const isLord = (u) => u && u.alive && !u.gone && !u.fleeing && u.name && u.type === 'busho' &&
  !u.isPlayer && !u.isSub && !u.isTomo && !u.kerai && !u.civ && !u.isStruct && !u.noRetinue;

function headOf(g) {
  if (isLord(g.leader) && g.leader.group === g) return g.leader;
  for (const u of g.units) if (isLord(u)) return u;
  return null;
}

const canGuard = (v, small) => v.alive && !v.gone && !v.fleeing && !v.name && !v.isStandard && !v.stdHeld && !v.banner && !v.isUma &&
  !v.woundOut && !v.rearWound && v.type !== 'gun' && v.type !== 'bow' && v.type !== 'porter' && v.type !== 'dummy' &&
  (v.type === 'samurai' || v.type === 'cavalry' || small && v.type === 'ashigaru');

export function lordRetinueTick(rt, dt) {
  const def = rt.def;
  if (def.dojo || def.town || def.noRetinue || rt.over || !rt.army) return;
  if ((rt._retT = (rt._retT || 0) - dt) > 0) return;
  rt._retT = 0.5;
  const A = rt.army, P = rt.player.u, t = rt.t;
  let alive = A.pendingSpawn || 0, extra = 0;
  // 12/01 K738：半秒ごとの兵・組・将の巡りの for…of を番号で読む（同じ順・同じ値・入れ物を作らない）
  for (let ui = 0, US = A.units; ui < US.length; ui++) {
    const u = US[ui];
    if (!u.alive) continue;
    alive++;
    if (u._retExtra) extra++;
    // 敵の名のある将は倒すのが大変（一度だけ。戦の定義が決めた命の割合は保つ）
    if (!u._retHp && u.team !== P.team && isLord(u)) { u._retHp = true; u.maxHp *= 1.5; u.hp *= 1.5; }
    // 敵の将の家臣（供回り）も豪の者：一太刀二太刀では倒れない（十八の3・BZ）
    if (!u._retGuardHp && u.team !== P.team && u.officerGuard && isLord(u.officerGuard)) { u._retGuardHp = true; u.maxHp *= 1.2; u.hp *= 1.2; }
  }
  // 助けに呼んだ備の狙いを、時が過ぎたら解く
  for (let gi = 0, GS = A.groups; gi < GS.length; gi++) { const g = GS[gi]; if (g._retFocus && g._retFocus.until < t) { if (g.focus === g._retFocus.u) g.focus = null; g._retFocus = null; } }
  const lords = rt._retLords || (rt._retLords = []);
  lords.length = 0;
  for (let gi = 0, GS = A.groups; gi < GS.length; gi++) {
    const g = GS[gi];
    if (g.isPlayerSquad || g.civ || g.routed || g.noRetinue) continue;
    const L = headOf(g);
    if (L) { L._retD = Math.hypot(L.pos.x - P.pos.x, L.pos.z - P.pos.z); lords.push(L); }
  }
  lords.sort((a, b) => a._retD - b._retD);
  // 12/05 F19（1.11 重さ・全戦の引っかかり：設楽原 d11 1.1秒＝信長・家康・馬場…の供回りを同じ一コマで二人ずつ足し、兵の形作りで 113〜115ms）：
  //   一度の見回りで足す将は一人まで。ほかに足りない将が残っていれば、次のコマ（半秒を待たず）にまた見回る＝足す数と順（近い将から）は同じで、一コマに作るのは二人まで。
  //   ?autoplay=x_noretspread で前の通り
  const oneAtOnce = !(typeof window !== 'undefined' && window.__apx?.noretspread);
  let madeLord = false;
  for (const L of lords) {
    const g = L.group, foe = L.team !== P.team;
    // 11/22 クラウド k06 持ち主（K564）：戦が記憶の予算のために遠い将の供を細めた時（L._retKeep）は、その数より足さない（外す・足すが三秒ごとに回り、百三十〜二百m の将が八〜十人のまま残っていた）
    const want = Math.min(def.retinue ?? (L.isLord || L.isTaisho || rt.taisho?.b?.u === L ? 10 : 8), L._retKeep ?? 99);
    const used = [];
    let have = 0;
    for (let vi = 0, VS = g.units; vi < VS.length; vi++) { const v = VS[vi]; if (v.officerGuard === L && v.alive && !v.fleeing && !v.isStandard) { have++; used.push(v.officerGuardSlot); } }
    const slot = () => { let s = 0; while (used.includes(s)) s++; used.push(s); return s; };
    if (have < want) {
      // 同じ隊の侍を、近い順に供回りへ。足軽は旗本・本陣の隊なら皆、槍の列で戦う隊なら列を痩せさせないよう四人まで
      const retinueGroup = /(本陣|旗本|馬廻|近習|小姓)/.test(g.name || '') || g.units.length <= 8;
      let ashi = 0;
      for (const v of g.units) if (v.officerGuard === L && v.type === 'ashigaru') ashi++;
      const cand = [];
      for (const v of g.units) if (v !== L && canGuard(v, true) && (!v.officerGuard || !v.officerGuard.alive) &&
        Math.hypot(v.pos.x - L.pos.x, v.pos.z - L.pos.z) < 30) cand.push(v);
      cand.sort((a, b) => (a.type === 'ashigaru') - (b.type === 'ashigaru') ||
        Math.hypot(a.pos.x - L.pos.x, a.pos.z - L.pos.z) - Math.hypot(b.pos.x - L.pos.x, b.pos.z - L.pos.z));
      for (const v of cand) {
        if (have >= want) break;
        if (v.type === 'ashigaru' && !retinueGroup && ashi >= 4) continue;
        if (v.type === 'ashigaru') ashi++;
        v.officerGuard = L; v.officerGuardSlot = slot(); v.aiT = 0; have++;
      }
    }
    // まだ足りなければ、見えない所で侍を足す（一度に二人まで・近い将から・本物の兵の上限を守る）
    //   遠くて軽い兵へ戻している備（butai の遠い側）には足さない。足すと次の一秒で軽い兵へ戻され、また足す…を毎秒くり返し、
    //   稲葉山で十分に四千人の兵を作っては捨てて記憶が伸び続けた（11/8 docs/crash_1108.md）
    const shrinking = g.butai && !g.butai.noSwitch && g.butai.wantReal == null && !g.butai._isNear();
    // 一人きりの将：遠ざかったら足した者を消す。近づいたら上限を超えても足す
    if (L._retD > LONE_DROP && L._retLone) { L._retLone = false; for (const v of g.units) if (v._retExtra && v.alive && !v.gone && !v.target) { A.despawn(v); extra--; alive--; have--; } }
    //   12/02 kaito2 毎時二（K349 姉川）：一人きりの将へ上限を越えて足すのも、戦の本物の兵の上限（realCapOf・携帯は二百五十）までにする。
    //   越えて足すと戦の間引き（tedoMemCap）がすぐ外し、また足す…が五秒ごとに回っていた（百二十秒で信長の本陣へ二百二十九人）
    const hard = realCapOf(def);
    const over = alive >= CAP && alive < hard && (have < 3 || L._retLone) && L._retD < LONE_NEAR && extra < EXTRA && !L.invisible && !g.hidden && !(typeof window !== 'undefined' && window.__apx && window.__apx.noLone);   // __apx.noLone：前の写真を撮る時だけ切る
    // 12/23 K390：枠が無い時は、遠くの映らない名無しの兵と入れ替える（全体の数は増やさない）。枠が少し空いている時も、新しく作るより先に移す（作る一コマの引っかかりを避ける）
    let moved = null;
    const swap = SWAP && REALCAP_Q && alive >= CAP - 15 && (have < SWAP_HAVE || L._k390lone) && L._retD < LONE_NEAR && (rt._k390n || 0) < SWAP_MAX && !L.invisible && !g.hidden;
    if (swap && have < want && !(g._rfBank && g._rfBank.n) && !shrinking && !L.inside && !L.climb && !L.perch && L._retD > SPAWN_FAR_MID && unseen(rt, L)) {
      moved = swapFar(rt, g, Math.min(2, want - have));
      if (moved) {
        if (g.width === 1 && g.leader === L && g.formation !== 'ring' && !g.cav) g.formation = 'ring';
        L._k390lone = true;   // 三人で止めずに want まで囲む
        // 12/23 16:05 UTC クラウド 鳥取の持ち主（act bot の★★「兵が一息で飛んだ」18回＝27〜31秒 吉川経家の本陣へ (-52,-22)→(8,-154)）：移す元も先も映らない所（swapFar・unseen）での意図した移しなので、本能寺の並べ直しと同じ印（warpedOnce）を付ける
        for (const v of moved) { v.officerGuard = L; v.officerGuardSlot = slot(); guardPlace(rt, g, L, v); v.warpedOnce = true; have++; rt._k390n = (rt._k390n || 0) + 1; }
      }
    }
    const mid = t >= 5 && !RET_OLD;
    if (mid && L._retLeft == null) L._retLeft = want;
    // 12/05 クラウド k06 持ち主（K749）：real_focus.js が遠く画面の外で待つ組の名無しを眠らせている間（g._rfBank）は、その組へ供を足さない
    //   （眠らせて空けた枠を本人の近くの組へ回すのに、ここが遠い将へ二人ずつ足し戻し、関ヶ原の始め五秒で本多・金森・明石・小西… 十一組が九→十一人に戻っていた）
    const rfSleep = !!(g._rfBank && g._rfBank.n);
    if (!moved && have < want && !rfSleep && (alive < CAP || over) && !shrinking && (t < 5 || L._retD > (RET_OLD ? SPAWN_FAR : SPAWN_FAR_MID)) && !L.inside && !L.climb && !L.perch &&
      (!mid || (over || L._retLeft > 0) && unseen(rt, L)) &&
      !(madeLord && (rt._retT = Math.min(rt._retT, 0.05), true))) {   // この見回りではもう一人の将に足した：この将は次のコマに（足す以外の世話はこのまま続ける）
      if (oneAtOnce) madeLord = true;
      let n = over ? Math.min(2, want - have, EXTRA - extra, hard - alive) : Math.min(2, want - have, CAP - alive, mid ? L._retLeft : 2);
      // 12/12 クラウド k13_domyoji（全アカウント最優先・重さ）：馬の将の脇へ馬廻を馬で足す時は一コマ一騎（馬つきの侍二人を一コマで作り、道明寺の明石全登の脇で 37ms）。
      //   足す人数・持ち場・姿は同じで、二騎目は次の見回り。?apx k1212lr0 で前
      if (n > 1 && L.mounted && !rt.def.noHorse && [3, 4].some((k) => !used.includes(k)) && !(typeof window !== 'undefined' && window.__apx?.k1212lr0)) n = 1;
      const fac = FACTION[g.faction] || {};
      const armor = fac.busho ?? fac.armor;
      // 一人の座（width 1 の本陣）へ足す時は、将を要にした円陣にする。一列のままだと、遊び手から遠く頭の回らない間に
      //   供回りが将の後ろへ一列に下がり、陣幕に詰まって十人が一点に重なる（設楽原の信長の本陣 11/11）
      if (g.width === 1 && g.leader === L && g.formation !== 'ring' && !g.cav) g.formation = 'ring';
      // 11/16 K341⑤ iMac n-kiba：馬の将の両脇（持ち場 3・4＝真横 3.1m）が空いていれば、そこへ馬廻を馬で足す（二騎まで。馬に乗れない戦・塀の内は徒）
      const side = L.mounted && !rt.def.noHorse ? [3, 4].filter((k) => !used.includes(k)).slice(0, n) : [];
      // 11/18 クラウド kaito2（稲葉山 act bot）：足す侍は隊の並び（slotPos）で一度作られ、池田の控えの隊では戦場の外 (32,277) に出来てから
      //   将の脇へ移されていた。初めから将の周りで作る（移す先は guardPlace が端の内に収める）
      // 11/19 クラウド kaito2（有岡 act bot：荒木久左衛門の手の10人が一点に重なった）：同じ一点で作ると、guardPlace の届かない者が重なる。
      //   一人ずつ将の周りの輪（半径2.4m）に、戦場の端の内へ収めて置く
      const lim = (rt.world.def.moveLim || 176) - 1.5, ringAt = (k) => {
        const a = (k + extra * 0.37) * 2.4, x = L.pos.x + Math.cos(a) * 2.4, z = L.pos.z + Math.sin(a) * 2.4;
        return { x: Math.max(-lim, Math.min(lim, x)), z: Math.max(-lim, Math.min(lim, z)) };
      };
      const o0 = armor != null ? { armor } : {};
      const list = [];
      for (let k = 0; k < n; k++) list.push({ type: 'samurai', n: 1, o: { ...o0, ...ringAt(k), ...(k < side.length ? { horse: true } : {}) } });
      const made = A.spawn(g, list) || [];
      for (const k of side) used.push(k);
      let si = 0;
      for (const v of made) {
        v.officerGuard = L; v.officerGuardSlot = v.mounted && si < side.length ? side[si++] : slot(); v.aiT = 0;
        if (over) { v._retExtra = true; extra++; L._retLone = true; }   // 一人きりと分かった将は、三人で止めずに want まで囲む
        guardPlace(rt, g, L, v);
        alive++;
      }
      have += made.length;
      if (mid && !over) L._retLeft -= made.length;
    }
    // 11/16 K341⑤ iMac n-kiba：馬の将は、徒の供回りの半ばより多くが九歩より後ろへ置いて行かれたら、歩みを落として待つ（森部の信長が供回りを五十五歩も置き去りにしていた）。
    //   斬り合い・突撃・退き・逃げる時は待たない（army_move.js が u._waitGuardsT の間だけ速さを抑える）
    if (L.mounted && !L.fleeing && !L.charging && !L.target && !L.atk && g.order !== 'retreat' && !g.lordRash) {   // g.lordRash：戦が「将が逸って先へ出る」を書いた時だけ（12/24 s09 岩剣城の若い義弘）
      let n = 0, lag = 0;
      // 11/22 クラウド 戸次川の持ち主（K409・act bot の POSLOG）：九歩より先を行く供回りも「遅れ」に数え、将が 2.6 に落ちて更に離れ、
      //   元親が馬廻の四十 m 後ろを一人で進んでいた。将の進む向き（馬の歩み・止まっていれば隊の前）より後ろにいる者だけを遅れに数える
      const lv = L.vel && Math.hypot(L.vel.x, L.vel.z) > 0.3 ? L.vel : g.forward?.();
      for (const v of g.units) if (v.officerGuard === L && v.alive && !v.fleeing && !v.mounted && !(v.target && v.target.alive)) {
        n++;
        const dx = v.pos.x - L.pos.x, dz = v.pos.z - L.pos.z;
        if (Math.hypot(dx, dz) > 9 && !(lv && dx * lv.x + dz * lv.z > 0)) lag++;
      }
      if (n >= 3 && lag * 2 > n) L._waitGuardsT = A.time + 0.7;
    }
    if (foe) rescue(rt, L, g);
  }
}

// 将の周りの持ち場へ置く。壁の向こう・段の違う所なら、将のすぐ後ろへ
const PL = { x: 0, z: 0 };
function guardPlace(rt, g, L, v) {
  const f = g.forward(), p = guardSpot(g, L, v, PL);
  const y = rt.world.heightAt(p.x, p.z);
  if (rt.army.wallBetween(L.pos, -1, p) || Math.abs(y - L.pos.y) > 1.5) {
    // 将のすぐ後ろへ二列で並べる。一点に置くと、陣幕の内の本陣で供回り十人が重なったまま立つ（設楽原の信長の本陣 11/11）
    const s = v.officerGuardSlot || 0, col = (s % 5) - 2, back = 1.6 + Math.floor(s / 5) * 0.9;
    const ok = (bk, sd) => {
      p.x = L.pos.x - f.x * bk + f.z * sd; p.z = L.pos.z - f.z * bk - f.x * sd;
      return !rt.army.wallBetween(L.pos, -1, p) && Math.abs(rt.world.heightAt(p.x, p.z) - L.pos.y) <= 1.5;
    };
    if (!ok(back, col * 0.9) && !ok(-back, col * 0.9) && !ok(0, (col || 1) * 0.9)) {
      const a = s * 2.4;
      // 11/15 K338：半径 0.7 に十人を置くと 0.5m 未満の組が出て一点に重なる（信貴山の筒井・有岡の滝川 act bot ★★）。巻き貝の形に半径を広げ、どの二人も 0.6m 以上離す
      const r = 0.9 + 0.13 * s;
      p.x = L.pos.x + Math.cos(a) * r; p.z = L.pos.z + Math.sin(a) * r;
    }
  }
  // 将が戦場の端に立つ時も、供回りを端の外へ置かない（稲葉山の池田の控え：(185,151) に出来て端へ一息に戻された）
  const lim = (rt.world.def.moveLim || 176) - 1.5;
  p.x = Math.max(-lim, Math.min(lim, p.x)); p.z = Math.max(-lim, Math.min(lim, p.z));
  // 12/23 クラウド 小牧の持ち主（act bot --mobile 1529 の85秒★★「兵が一息で飛んだ」41回・描かずの跡 _bid_jump.mjs＝88〜109秒 森長可の森の陣・池田恒興の岩崎山の兵が
  //   (-64,-153)→(-73,-55) を guardPlace で一息）：K390 の入れ替え（swapFar）は遠くの映らない兵を映らない将の脇へ移す筋の移し＝warpedOnce を立てる（見張りが飛びと数えない）
  v.warpedOnce = true;
  v.pos.x = p.x; v.pos.z = p.z; v.pos.y = rt.world.heightAt(p.x, p.z);
  v.heading = L.heading; v.mesh.position.copy(v.pos); v.mesh.rotation.y = v.heading;
}

// 敵の将が襲われた（敵が八歩内）：近くの同じ方の備を二つまで、その敵へ向かわせる（十八秒）
function rescue(rt, L, g) {
  if ((L._retCallT ?? -99) + 15 > rt.t) return;
  const A = rt.army;
  const foe = A.nearestEnemy(L, 8, (o) => !o.fleeing && !o.isStruct);
  if (!foe) return;
  L._retCallT = rt.t;
  const near = [];
  for (const h of A.groups) {
    if (h === g || h.team !== L.team || h.routed || h.isPlayerSquad || h.civ || h.hidden || h.ambush || h.stay || h.noRescue || h.order === 'retreat' || h.count < 3 || (h.focus && h.focus.alive)) continue;
    const c = h.center(), d = Math.hypot(c.x - L.pos.x, c.z - L.pos.z);
    if (d < 70) near.push([d, h]);
  }
  near.sort((a, b) => a[0] - b[0]);
  for (const [, h] of near.slice(0, 2)) { h.focus = foe; h._retFocus = { u: foe, until: rt.t + 18 }; }
  if (near.length) A.play('eshout', L.pos, 1.1);
}

// 12/09 F19（1.11 重さ・d11 開戦 1〜2秒の 54〜63ms＝将の供回りの侍〔家の将の具足の色・馬の将には馬廻〕の初めての一人の形作り）：
//   支度の内に、いる名のある将ごとに供回りと同じ姿の侍（徒と、馬の将には馬つき）を見えない所で一人ずつ作り、形の置き場を温めてすぐ捨てる。
//   兵の番号と乱数の列は作る前へ戻す（F41 の warmWaveLooks と同じ片付け）＝後の兵の番号・姿・戦の流れは前と同じ。?autoplay=x_noretwarm で前の通り
export function warmRetinueLooks(rt) {
  const A = rt.army, def = rt.def;
  if (!A || def.dojo || def.town || def.noRetinue) return null;
  if (typeof window !== 'undefined' && window.__apx?.noretwarm) return null;
  const t0 = performance.now(), id0 = idMark(), seen = new Set();
  const R = Math.random; let x = 0x5f19;
  Math.random = () => ((x = (Math.imul(x, 1103515245) + 12345) >>> 0) / 4294967296);
  const reserving = A.reserving;
  let n = 0;
  // 12/14 07 UTC クラウドわ（全アカウント最優先・重さ・全戦共通）：支度の時にまだ居ない家の将（後から出る備・波の将＝生野山 u06 240秒 北条氏邦の手の馬廻一騎 25ms）は
  //   温まらず、出るコマで初めての形を作っていた。戦の両方の家（def.sides の a＝味方・b＝敵）も、将が居なくても一度ずつ温める（姿・番号・乱数は前と同じ片付け）。?k1214rw=0 で前
  const sideHeads = [];
  if (!(typeof location !== 'undefined' && /[?&]k1214rw=0(&|$)/.test(location.search))) {
    const S = def.sides || {};
    if (S.a?.faction) sideHeads.push({ team: 0, faction: S.a.faction, noRetinue: false, civ: false, isPlayerSquad: false, _side: true });
    if (S.b?.faction) sideHeads.push({ team: 1, faction: S.b.faction, noRetinue: false, civ: false, isPlayerSquad: false, _side: true });
  }
  try {
    for (const g0 of [...A.groups, ...sideHeads]) {
      if (g0.isPlayerSquad || g0.civ || g0.noRetinue) continue;
      if (!g0._side && !headOf(g0)) continue;
      const fac = FACTION[g0.faction] || {}, armor = fac.busho ?? fac.armor;
      const horse = !def.noHorse;   // 支度の時はまだ馬に乗せる前の将もいる（setMounted は後）。馬の戦は馬廻の姿も温める
      const k = g0.team + '|' + g0.faction + '|' + armor + '|' + horse;
      if (seen.has(k)) continue;
      seen.add(k);
      const g = new Group({ team: g0.team, faction: g0.faction, name: '', order: 'hold', anchor: { x: 0, z: 0 }, facing: 0, morale: 100 });
      for (const h of horse ? [false, true] : [false]) {
        try {
          const u = A.addUnit(g, { type: 'samurai', x: 0, z: 0, ...(armor != null ? { armor } : {}), ...(h ? { horse: true } : {}) });
          A.scene.remove(u.mesh);
          const j = A.units.indexOf(u);
          if (j >= 0) A.units.splice(j, 1);
          Object.assign(u, { gone: true, alive: false }); n++;
        } catch (e) { /* 作れない姿は戦の中で作る */ }
      }
    }
  } finally { A.reserving = reserving; idRestore(id0); Math.random = R; }
  return { n, looks: seen.size, ms: Math.round(performance.now() - t0) };
}
