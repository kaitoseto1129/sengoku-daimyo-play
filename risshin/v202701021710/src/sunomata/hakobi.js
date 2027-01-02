// ======================================================================
// 墨俣 0〜2分半：材木の運搬の護衛（藤吉郎の段取り）
//   永禄九年九月。墨俣は長良川と犀川の間の中洲。木下藤吉郎は川並衆（蜂須賀小六ら）に上流で材木を組ませ、筏と舟で流し下らせた（伝承）。
//   『信長公記』は墨俣の守りを固めたとだけ記す。一夜城は後の物語（本体の終わりの言葉と同じ扱い）。
//   主人公は岸の舟着きへ行き、舟から材木を受けた人足を砦まで守って戻る。帰り道に斎藤の物見が荷を狙って寄せる。
//   主人公が舟着きへ行き、人足が砦へ戻り、物見を退けたら普請の段取りへ進む。
// ======================================================================
import { sfx } from '../audio.js';
import { k780Due } from '../k780_guard.js';
import { KISHI_ROAD } from '../castles/sunomata.js';

export const ready = (u) => !!u && u.alive && !(u.hp <= 0) && !u.dying && !u.gone && !u.fleeing && !u.woundOut && !u.noTarget;

// 同じ運び手を追い、倒れた時だけ生きている仲間へ引き継ぐ。
// JPjoy 12/25（K780・kaito 12/06「任務は本人がやらないと進まない」）：本人が一度も護衛に関わっていない時は、時間だけ（始めから240秒・普請の60秒の見張り）で
//   運びの段を済ませない（本人が砦へ戻る道・舟着きと人足の道は今まで通り）。関わった＝舟着きの20m内へ来た、か、運び始めて30秒より後に
//   人足の12m内に居た（帰り道は砦の外の人足だけ＝砦で待つ本人の所へ帰って来ただけは数えない。人足が道で詰まって砦を出ない回も、
//   人足に付いていれば関わった＝11/21 の時切れを防ぐ道は残る）。?ninB=0 で前
const NIN_B = typeof location === 'undefined' || !/[?&]ninB=0(&|$)/.test(location.search);
// JPjoy 12/25 ㋐：砦の内で戦うだけの本人（meet が無い）は、人足が着いて二十五秒の荷下ろしを始めない。人足は舟着きで本人を待ち、
//   行き先の印は舟着きのまま（行けば進む。関わった後は下の救済が今まで通り働く）。?ninD=0 で前
const NIN_D = typeof location === 'undefined' || !/[?&]ninD=0(&|$)/.test(location.search);
// JPjoy 12/25 ㋑：運びの段は局面が 'brief' だが本人に護衛の任務がある。関わるまでの間は K780 の見張りに数えさせ、
//   二百四十秒ごとに何もしていなければ負けで締める（数え方は k780_guard.js のまま）。?ninE=0 で前
const NIN_E = typeof location === 'undefined' || !/[?&]ninE=0(&|$)/.test(location.search);
function meetTick(rt, v) {
  const P = rt.player.u.pos;
  if (v.dock && Math.hypot(P.x - v.dock.x, P.z - v.dock.z) < 20) { v.meet = true; return; }
  if (rt.t - (v.hakobiT ?? rt.t) < 30) return;
  const us = rt.flags.wk?.units, F = v.C.FORT;
  if (us) for (let i = 0; i < us.length; i++) {
    const u = us[i];
    if (ready(u) && (!v.backT || Math.abs(u.pos.x) > F || Math.abs(u.pos.z) > F) && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 12) { v.meet = true; return; }
  }
}
const K1211SU3 = typeof location === 'undefined' || !/[?&]k1211su3=0(&|$)/.test(location.search);
export function protectedWorker(rt) {
  const v = rt.flags.s15;
  if (v?.ph !== 'hakobi' || v.reserveSupply || v.wkHome) return null;
  if (!ready(v.protectedWorker)) v.protectedWorker = rt.flags.wk?.units.find(ready) || null;
  return v.protectedWorker;
}
function markWorker(rt) {
  rt.marker('s15dock', () => protectedWorker(rt)?.pos || dest(rt), '川岸から砦へ運ぶ人', {
    guidePerson: () => protectedWorker(rt), guidePersonLabel: 'この人を守れ', guideProtect: true,
  });
}

// 甲17（12/30：始めの三分半、敵が来ず待つだけ）：斎藤の物見を、荷を下ろし終えた後でなく運びの段の始めに出す（人数は同じ・?k1886m=0 で前の時刻）
const K1886M = !/[?&]k1886m=0(&|$)/.test(globalThis.location?.search || '');
// 12/30 甲17の続き：五人の物見は本物の上限 150（K1270）で二人に削られ、六十秒で尽きて、帰りの百二十秒が空いていた。同じ五人を 行き三人・帰り二人 に分け、削らせない。?k1756su=0 で前
const K1756SU = K1886M && !/[?&]k1756su=0(&|$)/.test(globalThis.location?.search || '');
function monomi(rt, home = false) {
  const F = rt.flags, v = F.s15, C = v.C;
  if (v.ph !== 'hakobi' || rt.over || v.raid && !home) return;
  const p = { x: v.dock.x * 0.6 + 14, z: v.dock.z * 0.6 - 10 };
  v.raid = C.enemyGroup(rt, { faction: 'saito', name: '斎藤の物見', anchor: p, facing: 0, fleeDir: { x: 0, z: -1 }, aggro: 14, seekRange: 26, dmgMult: 0.35, noRout: true, ...(K1756SU ? { capKeep: 3, capKeepWait: true } : {}) },
    K1756SU ? home ? [{ type: 'ashigaru', n: 2 }] : [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 2 }] : [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 4 }]);
  v.raid.order = 'attack'; v.raid.focus = F.wk?.units.find(ready) || null;
  rt.army.play?.('eshout', p, 1.2);
  rt.say('足軽', '葦の中から斎藤の物見じゃ！　人足の荷を狙うておる！', 3);
  rt.marker('s15raid', () => v.raid?.units.find(ready)?.pos || null, '斎藤の物見', { red: true, group: v.raid });
}

export function start(rt, def, C, then) {
  const F = rt.flags, v = F.s15;
  if (v.hakobiT) return;
  v.hakobiT = rt.t; v.ph = 'hakobi'; v.then = then;
  if (NIN_B || NIN_D) v.meet = false;
  v.dock = C.dock;
  markWorker(rt);
  const live = () => !rt.over && !F.ending && v.ph === 'hakobi';
  const say = (t, who, s, d = 3.4) => rt.after(t, () => { if (live()) rt.say(who, s, d); });
  // 11/10 紙（sunomata_spec_1109）の一番目：何もない河原で「ここに城を築く。」、見回しても何もない
  say(.5, '木下藤吉郎', 'ここに城を築く。', 2.4);
  say(3, '足軽', '……ここに？', 1.8);
  say(5.2, '木下藤吉郎', '材木は上流で組ませ、舟で運ばせた。舟着きから柵へ運ぶ人足を守れ', 4);
  say(9.6, '蜂須賀正勝', '川並衆の舟が着くぞ。荷を下ろす間、岸を見張ってくれ', 3.4);
  // 人足の半分が舟着きへ向かう（本物の人足が歩く）
  rt.after(2, () => {
    if (!live() || !F.wk) return;
    F.wk.order = 'path'; F.wk.pathIdx = 0; F.wk.speed = 2;
    // 東の柵へ直進せず、南門から岸の道へ出る。道の終端は荷を受ける場所に合わせる。
    F.wk.path = [[0, C.FORT - 5], ...KISHI_ROAD.slice(0, -1), [v.dock.x * 0.85, v.dock.z * 0.85]];
    // 11/21 cloud-19：舟着きで待つ人足は stay（持ち場）にして、共通の『一緒に突っ込む』（ally_charge）・加勢（army_relief）に拾わせない（人足が北の寄せ手へ出て討たれ、運びの段が五百秒近く延びた）
    F.wk.onArrive = (g) => { g.order = 'hold'; g.stay = true; v.wkAtDock = rt.t; };
  });
  say(15, '人足', '材木は重いぞ……一本ずつ担いでゆくしかない', 3);
  if (K1886M) rt.after(8, () => monomi(rt));
}

export function dest(rt) {
  const v = rt.flags.s15;
  // 組に退却の下知が出た時点で護衛へ戻す。兵ごとの逃走の印が付くまで追わせない。
  if (!v.reserveSupply && v.raid && !v.raid.routed && v.raid.units.some(ready)) { const P = rt.player.u.pos; let best = null, bd = 1e9; for (const u of v.raid.units) if (ready(u)) { const d = (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2; if (d < bd) { bd = d; best = u; } } return best?.pos; }
  // 荷下ろし中は舟着きを離れず、帰りは砦に着くまで実際の人足に付く。
  // 人足が全員倒れても、本人の出迎えは省かない。出迎え後は南門へ案内し、帰還後の停滞救済につなぐ。
  if (!v.backT && (!v.atDock || rt.flags.wk?.units.some(ready))) {
    // 11/18 夜50-01（描く bot の写真）：舟着きへ先に走り、守る人足が画面に一人もいないまま岸で待った。
    //   人足が舟着きの十歩より手前の間は、守る人足の三歩先（舟着きの向き）を行き先にして、人足と並んで歩く
    const w = !v.atDock && protectedWorker(rt);
    if (w) {
      const dx = v.dock.x - w.pos.x, dz = v.dock.z - w.pos.z, L = Math.hypot(dx, dz);
      if (L > 10) {
        const q = v.leadPt || (v.leadPt = { x: 0, z: 0 });
        q.x = w.pos.x + dx / L * 3; q.z = w.pos.z + dz / L * 3;
        return q;
      }
    }
    return v.dock;
  }
  const p = v.homeGuide || (v.homeGuide = { x: 0, z: 0 });
  // 隊の中心が砦へ入っても、門外に残る荷を置き去りに案内しない。
  const outside = !v.reserveSupply && !v.wkHome && rt.flags.wk?.units.find((u) => ready(u) &&
    (Math.abs(u.pos.x) >= v.C.FORT - 2 || Math.abs(u.pos.z) >= v.C.FORT - 2));
  const c = outside ? outside.pos : !v.reserveSupply && !v.wkHome && rt.flags.wk?.units.some(ready) ? rt.flags.wk.center() : null;
  p.x = c ? c.x : 0; p.z = c ? c.z : 0;
  return p;
}

function back(rt) {
  const F = rt.flags, v = F.s15, C = v.C;
  if (v.backT) return;
  v.backT = rt.t;
  escortHome(rt);
  sfx('taiko', 0.6);
  rt.say('木下藤吉郎', v.reserveSupply
    ? '荷が遅れておる。砦の予備材で普請を続ける。南門から戻れ！'
    : '荷は下りた。人足と一緒に砦へ戻れ！', 3);
  if (F.wk) {
    F.wk.stay = false;
    F.wk.order = 'path'; F.wk.pathIdx = 0; F.wk.speed = 1.6;
    F.wk.path = [...KISHI_ROAD.slice(0, -1).reverse(), [0, C.FORT - 5], [-6, -10]];
    // 隊の到着通知は後列の帰還を保証しない。全員の位置は tick で確かめる。
    F.wk.onArrive = (g) => { g.order = 'hold'; g.anchor = { x: -6, z: -10 }; };
  }
  // 帰り道の脇の葦から、斎藤の物見が荷を狙って寄せる
  if (!v.raid || K1756SU) rt.after(6, () => monomi(rt, true));
}

// 11/10 六十秒の見張り（fushin.js）：人足や物見が引っかかっても、運搬の護衛を済ませて次へ進める
export function force(rt) { const v = rt.flags.s15; if (v?.raid && !v.raid.routed) { v.raid.noRout = false; v.raid.morale = 0; v.raid.routed = true; v.raid.order = 'flee'; v.raid.fleeSet = true; v.raid.fleeDir = { x: 0, z: -1 }; } done(rt); }
function done(rt) {
  const F = rt.flags, v = F.s15;
  if (v.hakobiDone) return;
  v.hakobiDone = true; v.ph = null; F.k780Task = false;
  escortHome(rt);
  rt.unmark('s15dock'); rt.unmark('s15raid');
  if (v.raid) { v.raid.noRout = false; v.raid.morale = 0; }
  if (F.wk) { F.wk.stay = false; F.wk.order = 'move'; F.wk.dest = { x: -6, z: -10 }; F.wk.onArrive = (g) => { g.order = 'hold'; g.anchor = { x: -6, z: -10 }; }; }
  const lost = !F.wk?.units.some(ready);
  const delivered = !lost && F.wk.units.every((u) => !ready(u) ||
    Math.abs(u.pos.x) < v.C.FORT - 2 && Math.abs(u.pos.z) < v.C.FORT - 2);
  // 運ぶのは人足。護衛を済ませた後に、主人公の手運びをもう一度要求しない。
  // 人足を失った場合も、砦に積んだ予備材を柵の兵が引き継ぐ。
  F.woodDelivered = true;
  rt.say(!delivered ? '前野長康' : '人足', lost
    ? '人足を失った。柵の兵は砦の予備材で普請を引き継げ。砦を守るぞ！'
    : !delivered ? '荷が遅れている。柵の兵は砦の予備材で普請を引き継げ。砦を守るぞ！'
    : '材木は砦へ入ったぞ。さあ、柵を結ぶ！', 3);
  if (delivered) rt.award((t) => t.side.push('材木を運ぶ人足を守った'), '材木を運ぶ人足を守った');
  rt.after(3, () => v.then?.());
}

// 11/20 クラウドさ（kaito_now 3「主人公が一人にならない」）：運びの段、本人は手勢と人足だけで岸の舟着きへ出て、
//   柵の兵は全部砦に残り、本人の三十 m 内の味方が八十四→二十八人に痩せた。舟着きの持ち場の蜂須賀の川並衆（十人）が
//   人足と一緒に南門から岸の道を通って舟着きへ行き、荷下ろしの間は岸に槍を並べ、人足の帰りと一緒に東の柵へ戻る。
//   本人を追い回さない（北の葦まで出ると柵の外で寄せ手に削られ、後の段の東の柵が空いた）。
function escort(rt) {
  const F = rt.flags, v = F.s15, g = F.ally2, C = v.C;
  if (v.esc || !g || !g.count || g.routed || !C || !v.dock) return;
  // 人足と同じ時（運びの始めの二秒）に南門を出る。本人が門を出るのを待つと、舟着きに着く前に荷下ろしが済んだ
  if (rt.t - (v.hakobiT ?? rt.t) < 2) return;
  v.esc = 1; v.escHome = { x: g.anchor.x, z: g.anchor.z }; v.escAggro = g.aggro; g._sunoHome = null; g._sunoEsc = true;
  // 11/20 クラウドさ：この下知が段取りの下知（script_orders）として総大将の使番に載り、使番が着くまで（着かない回は終わりまで）
  //   川並衆が柵の内に立ったままだった（描いて撮った写真：舟着きに人足だけ）。舟着きは蜂須賀の持ち場なので、正勝が自ら下知する
  v.escDirect = g.directOrders; g.directOrders = true;
  // 道の間は打ち掛からない（柵の内から敵へ向かって北東の角に詰まった）。岸に着いてから槍を合わせる
  const D = { x: v.dock.x * 0.85 + 3, z: v.dock.z * 0.85 - 5 };
  g.order = 'path'; g.pathIdx = 0; g.speed = 3; g.noAI = true;
  g.path = [[0, C.FORT - 5], ...KISHI_ROAD.slice(0, -1), [D.x, D.z]];
  g.onArrive = (q) => { q.order = 'hold'; q.noAI = false; q.aggro = 9; q.anchor = D; q.facing = Math.atan2(D.x, D.z); v.esc = 2; };
}
function escortHome(rt) {
  const F = rt.flags, v = F.s15, g = F.ally2, C = v.C;
  if (!v.esc || v.esc === 3 || !g || !g.count || g.routed) return;
  v.esc = 3; g.aggro = v.escAggro ?? 5; g.noAI = true;
  const H = v.escHome, c = g.center();
  g.order = 'path'; g.pathIdx = 0; g.speed = 2.4;
  g.path = Math.abs(c.x) < C.FORT && Math.abs(c.z) < C.FORT ? [[H.x, H.z]] : [...KISHI_ROAD.slice(0, -1).reverse(), [0, C.FORT - 5], [H.x, H.z]];
  const home = (q) => { q.order = 'hold'; q.noAI = false; q._sunoEsc = false; q.directOrders = v.escDirect; q.anchor = { x: H.x, z: H.z }; q.facing = Math.PI / 2; };
  g.onArrive = home;
  // 11/20 クラウドし：東の柵へ戻った後、柵ぎわの持ち場に届かない者がいて『着いた』が成らず、noAI のまま三十五秒立ち尽くし
  //   寄せ手に削られた（描かずの足取り 153〜188秒 path の終わりで 9→7人・bot の『柵と舟着きで8人が重なる』）。道の終わりに三秒いたら持ち場に就かせる
  let endT = 0;
  const watch = () => {
    if (g.onArrive !== home || g.order !== 'path' || rt.over) return;
    if (g.pathIdx >= g.path.length) { endT += 1; if (endT >= 3) { g.onArrive = null; home(g); return; } }
    rt.after(1, watch);
  };
  rt.after(1, watch);
}

export function tick(rt) {
  const F = rt.flags, v = F.s15;
  if (v.hakobiDone || rt.over || F.ending || !ready(rt.player.u)) return;
  escort(rt);
  if ((NIN_B || NIN_D) && !v.meet) meetTick(rt, v);
  if (NIN_E) F.k780Task = v.meet === false;
  // 倒れた人足や、荷を届けた人足を追い続けて物見が止まらないようにする。
  if (v.raid && !v.raid.routed && v.raid.units.some(ready)) {
    const target = !v.wkHome && F.wk?.units.find(ready);
    v.raid.focus = target || (ready(rt.player.u) ? rt.player.u : null);
  }
  // 11/17 act bot：舟着きへ歩く間や荷下ろしを待つ間、五秒以上なにも起きない。四秒おきに短い声を挟む（K175）
  if ((!v.hakobiT || rt.t - v.hakobiT > 0.5) && rt.t >= (v.nudgeAt || 0)) {
    v.nudgeAt = rt.t + 4.5;
    // 11/17 フ三：名の無い声（足軽・人足）は字幕が出ず bot に届かない。四秒おきの声はすべて名のある者の声にする
    const L = v.backT ? ['蜂須賀正勝', '前野長康', '蜂須賀正勝', '前野長康'] : v.atDock ? ['前野長康', '蜂須賀正勝', '前野長康', '蜂須賀正勝'] : ['前野長康', '蜂須賀正勝', '前野長康', '蜂須賀正勝'];
    const T = v.backT
      ? ['砦はもうすぐじゃ。遅れるな', '荷はもう砦の中だ。柵へ戻れ', '振り返るな、足を運べ', '砦で柵を結ぶぞ。急げ']
      : v.atDock
      ? ['材木が一本、また一本と下りるぞ', '岸の見張りを頼む。葦がざわめく', '荷はもうすぐじゃ。気を抜くな', '舟が揺れる。縄を張れ']
      : ['舟着きはこの先じゃ。急げ', '川の風が冷たいのう。足を止めるな', '荷を担ぐ者が後ろから来るぞ', '岸の道はぬかるむ。足元に気をつけよ'];
    // 戦の中の名の無い声は出ない（字幕なし）ので、右上の一行の進みでも示す（act bot「印に着いて6秒なにも起きない」）
    const near = !v.backT && !v.atDock && Math.hypot(rt.player.u.pos.x - v.dock.x, rt.player.u.pos.z - v.dock.z) < 30;
    const ph = v.backT ? 'back' : v.atDock ? 'dock' : near ? 'near' : 'walk';
    if (v.progPh !== ph && !rt.over) {
      v.progPh = ph;
      { const id = F.sunoTask || 'defend'; const tk = F.sunoTasks?.get(id); const txt = ph === 'walk' ? '人足を守り、舟着きへ荷を取りに行け' : ph === 'near' ? '舟着きはもうすぐ。人足から離れるな' : ph === 'dock' ? '荷下ろしの間、岸を見張れ' : '荷を担ぐ人足を砦まで守れ'; if (tk && !tk.state) tk.progress = txt; rt.objProgress?.(id, txt); }
    }
    const i = (v.nudgeN = (v.nudgeN || 0) + 1) % 4;
    // 12/11 クラウド dreamy-mendel（kaito_play_1211 の43「kaito が言いそうな事」）：同じ四つの声が十八秒ごとに回り、運びの段の百二十秒に同じ台詞を五度ずつ聞いた
    //   （描かずの bot：「川の風が冷たいのう。足を止めるな」7・23・41・59・77秒）→同じ声は一度だけ（?k1211su3=0 で前）
    const S = v.nudgeSaid || (v.nudgeSaid = new Set()), again = K1211SU3 && S.has(T[i]); S.add(T[i]);
    if (!again) rt.say(L[i], T[i], 2.4);
  }
  const P = rt.player.u.pos;
  if (!v.atDock && Math.hypot(P.x - v.dock.x, P.z - v.dock.z) < 8) {
    v.atDock = rt.t;
    // 荷下ろしから帰還まで同じ印を残し、実際に守る人足と帰路へ追従させる。
    markWorker(rt);
    sfx('taiko', 0.4);
    rt.say('蜂須賀正勝', 'よう来た。荷を下ろすぞ。岸を見張ってくれ', 2.8);
  }
  // 11/21 cloud-19（墨俣が1210〜1260秒）：人足が舟着きに着いた後、本人が柵の内から岸へ出る道を見つけられず百秒余り待つ回があった。
  //   人足が着いて二十五秒たったら、本人が来なくても荷下ろしを始める（岸の見張りは川並衆が受け持つ）
  if (!v.atDock && v.wkAtDock && rt.t - v.wkAtDock > 25 && (!NIN_D || v.meet)) {
    v.atDock = rt.t;
    markWorker(rt);
    rt.say('蜂須賀正勝', '荷を下ろすぞ。岸は我らが見張る', 2.8);
  }
  // 主人公だけ先に着いても、人足の到着と荷下ろしを飛ばさない。
  if (!v.wkAtDock && !v.backT && F.wk?.units.some(ready)) {
    const c = F.wk.center();
    if (Math.hypot(c.x - v.dock.x * 0.85, c.z - v.dock.z * 0.85) < 6) v.wkAtDock = rt.t;
  }
  if (v.atDock && v.wkAtDock && !v.backT) {
    if (v.loadingT == null) v.loadingT = rt.t;
    if (rt.t - v.loadingT >= 12) back(rt);
  }
  // 縦隊が後列待ちで止まったら、残る道を歩き直す。到着や荷下ろしの条件は飛ばさない。
  const wk = F.wk;
  if (wk && (v.backT ? !v.wkHome : !v.wkAtDock) && wk.units.some(ready) && rt.t >= (v.walkCheckAt || 0)) {
    v.walkCheckAt = rt.t + 2;
    const c = wk.center(), last = v.walkStep;
    if (!last || Math.hypot(c.x - last.x, c.z - last.z) > 2) {
      v.walkStep = { x: c.x, z: c.z, t: rt.t };
      v.walkProgressT = rt.t;
    }
    else if (rt.t - last.t >= 24 && wk.order === 'path' && wk.path?.length) {
      // 遅れた人足が南門まで道をたどれるよう、通過済みの曲がり角も消さない。
      wk.formation = 'column'; wk.colW = 1; wk.roadColumn = true; wk._fitAt = 0;
      wk.noAI = false; wk.focus = null;
      for (const u of wk.units) if (ready(u)) u.aiT = 0;
      last.t = rt.t;
    }
  }
  // 歩き直しても六十秒動けなければ、予備材で引き継ぐ。人足の到着・護衛成功は偽らない。
  // 本人の出迎えと南門からの帰還は残し、舟着きや遅れた一人を追い続けさせない。
  if (v.atDock && !v.reserveSupply && !v.wkHome &&
      rt.t - Math.max(v.backT || v.atDock, v.walkProgressT || 0) >= 60) {
    v.reserveSupply = true;
    if (!v.backT) back(rt);
    else rt.say('前野長康', '荷が遅れている。砦の予備材で引き継ぐ。南門から戻れ！', 3);
  }
  // 11/9 bot が始まりで止まった所：物見の残りが柵の外で立ち往生し、荷の護衛が終わらなかった。
  //   人足が戻って四十秒たっても柵の外に残る物見は、荷を諦めて退く（討死にはしない）
  if (v.raid && v.wkHome && rt.t - v.wkHome > 40 && !v.raid.routed && v.raid.units.some(ready) &&
      v.raid.units.every((u) => !ready(u) || Math.max(Math.abs(u.pos.x), Math.abs(u.pos.z)) > v.C.FORT + 1)) {
    v.raid.noRout = false; v.raid.morale = 0; v.raid.routed = true; v.raid.order = 'flee'; v.raid.fleeSet = true; v.raid.fleeDir = { x: 0, z: -1 };
    rt.say('足軽', '物見は荷を諦めて退いてゆくぞ', 2.6);
  }
  const raidGone = v.raid && (v.raid.routed || !v.raid.units.some(ready));
  // 人足が砦の内へ戻った（着いた知らせが押し合いで来ない時も、砦の内に入れば戻ったとみなす。11/9 bot が止まった）
  // 帰路の停滞は上の歩き直しと fushin.js の救済で扱う。時間だけで門外の荷を到着済みにしない。
  if (v.backT && !v.wkHome && F.wk?.units.some(ready)) {
    const live = F.wk.units.filter(ready);
    const inside = live.filter((u) => Math.abs(u.pos.x) < v.C.FORT - 2 && Math.abs(u.pos.z) < v.C.FORT - 2).length;
    if (inside === live.length) v.wkHome = rt.t;
    // 11/18 夜50-01（act 3回中2回、運びの段が六百〜七百秒）：隊が砦で止まった（hold）後、遅れた一人だけが柵の外に残ると、
    //   本人がその一人に付いて柵の外で待ち続けた。隊の半ば以上が砦の内で二十秒止まれば戻ったとみなす（遅れた荷は「遅れている」扱い）
    else if (F.wk.order === 'hold' && inside * 2 >= live.length) {
      if (v.holdT == null) v.holdT = rt.t;
      else if (rt.t - v.holdT >= 20) v.wkHome = rt.t;
    } else v.holdT = null;
  }
  // 帰りの最大の時間（指示書の決まり7）：帰り始めから百五十秒たっても戻らなければ、予備材で引き継ぐ
  if (v.backT && !v.wkHome && !v.reserveSupply && rt.t - v.backT >= 150) {
    v.reserveSupply = true;
    rt.say('前野長康', '荷が遅れている。砦の予備材で引き継ぐ。南門から戻れ！', 3);
  }
  if (v.atDock && v.wkHome && raidGone && rt.t - v.backT > 25 &&
      Math.abs(P.x) < v.C.FORT && Math.abs(P.z) < v.C.FORT) done(rt);
  // 11/16 iMac n-nagashino K338：予備材で引き継ぐと決めた後も、人足が戻らないと done が来ず、本人が砦へ戻っても
  //   三分近く「北の口で、人足の普請を守れ」のまま止まった（描かずの試し 362秒→539秒・act bot は始めの段だけで503秒）。
  //   予備材に切り替えた後は、本人が砦の内へ入れば次の普請へ進む
  else if (v.reserveSupply && Math.abs(P.x) < v.C.FORT && Math.abs(P.z) < v.C.FORT) done(rt);
  // 11/21 cloud-19（act 3回中1回、運びの段のまま1260秒の時切れ）：運びの段の一番長い時間。始めから二百四十秒たったら、
  //   本人や人足・物見がどこに居ても予備材で引き継いで普請へ進む（指示書の決まり3「引っかかっても段は終われる」）
  else if (rt.t - (v.hakobiT ?? rt.t) >= 240 && (!NIN_B || v.meet)) { v.reserveSupply = true; force(rt); }
  if (NIN_E && v.meet === false && !v.hakobiDone && rt.t - (v.dueT ?? v.hakobiT ?? rt.t) >= 240) { v.dueT = rt.t; k780Due(rt); }
}
