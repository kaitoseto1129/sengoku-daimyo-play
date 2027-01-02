// 一宮城 ④ 9〜12分「狭い山道の押し戻し」：水脈を断たれた城兵が搦手の門から打って出る。狭い山道で味方は押し戻され、
// いったん下で固める。讃岐から回った黒田・蜂須賀家政の手が上って来て、もう一度上へ押し上げる（段の長さは出来事で決める）。
import { enemyGroup, allyGroup } from '../bhelp.js';
import { distToPolyline } from '../world.js';
import { isTouch as TOUCH_OSHI } from '../touch.js';

// 水を断たれた城兵への退却命令。士気を下げるだけでは、組頭が生きている隊は退かない。
// 敗走の処理に渡し、塀の脇へ直進せず搦手の門から城の奥へ戻す。
export function withdraw(g) {
  // 戦闘中に先に崩れた組にも、門を通る退路を渡す。
  // 敗走済みという理由だけで省くと、共通の直進する逃げ方で塀へ突き当たる。
  // この退路を渡し済みの組は、段が替わっても途中から引き返させない。
  if (!g?.count || (g.routed && g._ichiWithdraw && g.fleePath?.length)) return;
  const c = g.center();
  g._ichiWithdraw = true;
  g.noRout = false; g.noAI = true; g.focus = null; g.morale = 0;
  g.routed = true; g.order = 'flee'; g.dest = null; g._lurk = false;
  g.fleeDir = { x: 0, z: 1 }; g.fleeSet = true;
  g.fleePath = [];
  if (c.z < 68) g.fleePath.push([-58, 68]);
  if (c.z < 81) g.fleePath.push([-40, 79]);
  // 坂の上（z81以南）でも、城外なら門の正面へ回る。
  // 高さ側の座標だけで省くと、西の坂から小倉丸の塀へ斜めに突き当たる。
  // 12/25 14時 クラウド 一宮の持ち主（act bot --mobile 描かず 1403 の 277〜291秒：『搦手から続く城兵』五人と『江村の新手』六人が
  //   小倉丸の東の塀の角 (-1,99) に一点で重なって十四秒止まった＝組の真ん中は塀の内でも者は塀の外にいて、門を通らず本丸の口へ真っ直ぐ向き塀に当たった）：
  //   者が一人でも塀の外なら外の退路（門の正面を回る）を渡し、塀の脇の者は角の外を回る（塀の内の者は今まで通り門の内から合流）。?k1225ichwo=0 で前
  const isOut = (p) => p.z < 90 || p.x < -32 || p.x > 0;
  const WO = !/[?&]k1225ichwo=0(&|$)/.test(globalThis.location?.search || '');
  const outside = isOut(c) || (WO && g.units.some((u) => u.alive && isOut(u.pos)));
  if (outside) {
    const side = WO && c.z >= 90 && c.z < 108 && c.x >= -34.5 && c.x <= 2.5;
    if (side) g.fleePath.push([c.x > -16 ? 2.5 : -34.5, 98], [c.x > -16 ? 2.5 : -34.5, 87.5]);
    else if (c.z >= 90) g.fleePath.push([c.x, 81]);
    g.fleePath.push([-16, 81], [-16, 94]);
  } else if (c.z < 93 || g.units.some((u) => u.alive && u.pos.z < 93)) {
    // 隊の中心が入城しても、門前に残る後尾は敷居の内へ寄せてから奥へ退く。
    // 本丸の口へ直接向けると、門の脇の北面の塀へ斜めに突き当たる。
    g.fleePath.push([-16, 81], [-16, 94]);
  }
  // 本丸の北の口まで。南の塀には出口がなく、城外へ一直線に逃がすと壁に詰まる。
  g.fleePath.push([-16, 106], [-16, 110], [-16, 114]);
  for (const u of g.units) if (u.alive) {
    // 林に潜んだまま退く番兵も立って走る。潜伏の姿勢を次の段へ持ち越さない。
    u._crouch = false;
    // 既に曲輪へ入った兵は城外へ戻さず、門の内側から退路へ合流する。
    const gateIn = g.fleePath.findIndex(([x, z]) => x === -16 && z === 94);
    u.fleePathIdx = gateIn >= 0 && u.pos.z >= 93 && u.pos.x >= -32 && u.pos.x <= 0 ? gateIn : 0;
    // 隊の後尾が門前に残っていても、先に入った兵を入口へ引き返させない。
    // 本丸との間の通路まで進んだ兵も、通り過ぎた口を目指さず奥へ退く。
    if (u.pos.x >= -32 && u.pos.x <= 0 && u.pos.z >= 93) {
      while (u.fleePathIdx < g.fleePath.length - 1 && g.fleePath[u.fleePathIdx][1] <= u.pos.z) u.fleePathIdx++;
    }
    u.routIn = 0.3; u.aiT = 0;
    u.target = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false;
    // 12/25 13時 クラウド 一宮の持ち主（act bot --mobile 描かず 1332 の POSLOG：逆寄せから開城まで 636〜810秒、退いた城兵が退路の終わり (-16,114)＝本丸の口の
    //   すぐ内の一点に六〜八人重なって止まり、口に立つ本人の四m 先で塊のままだった）：退路の終わりを兵ごとに本丸の奥の一つずつの場所に分ける
    //   （主殿と口の前を避けた奥の帯・東西の脇。数・逃げ方・降りは同じ・?k1225ichhs=0 で前）
    if (!HS_OFF) { const sl = HON_SLOTS[(u.id * 7919 >>> 0) % HON_SLOTS.length]; u.fleePath = [...g.fleePath, ...(sl[0] < -20 ? [[-30, 115]] : []), sl]; }
  }
}
const SD_OFF = typeof location !== 'undefined' && /[?&]k1226ichsd=0(&|$)/.test(location.search);
const HS_OFF = typeof location !== 'undefined' && /[?&]k1225ichhs=0(&|$)/.test(location.search);
// 本丸（塀 x -36〜-6・z 110〜128）の内の退き場。主殿（x -27.5〜-16.5・z 118〜124）・本丸の櫓（-32,124）・口の前（z 116 より手前の中ほど）は外す
const HON_SLOTS = (() => {
  const o = [];
  for (let x = -33; x <= -8.5; x += 1.5) for (let z = 114; z <= 126.5; z += 1.5) {
    if (x > -29 && x < -15 && z > 116.5 && z < 125.5) continue;   // 主殿と軒下
    if (x > -21 && x < -11 && z < 117) continue;                  // 口の前は空ける
    if (x < -30 && z > 121.5) continue;                           // 櫓の足元
    o.push([x, z]);
  }
  return o;
})();

const OP_OFF = typeof location !== 'undefined' && /[?&]k1756op=0(&|$)/.test(location.search);
// 前の段から門の前で待つ組（名・持ち場・人は下の段の foe と同じ）
const KUMI = [['搦手から打って出た城兵', { x: -46, z: 75 }, [['samurai', 1], ['ashigaru', 5]]], ['一領具足の組頭', { x: -51, z: 70 }, [['samurai', 1]]],
  ['搦手から続く城兵', { x: -44, z: 77 }, [['ashigaru', 6]]], ['江村の新手', { x: -50, z: 73 }, [['ashigaru', 6], ['bow', 3]]]];
let PRE = null;
export function oshiPre(rt) { PRE?.(rt); }

export function oshiStep(NG) {
  const { CHOSO, GOALS, MID, LOW, UP, GATE, ROAD, FRONT } = NG;
  // 11/18 08:35 クラウド 持ち主：描かずの通しで、打って出た城兵と江村の新手が山道の味方八十人に当たるとすぐ崩れて武器を捨てて逃げ（逃げ・的外れ）、
  //   本人の前の敵が全部逃げる者で段の討ち取りが0（act bot 4回とも）。水を断たれて死に物狂いで打って出た兵は、退く下知（withdraw）までは背を向けない
  // 12/26 09時 クラウド 一宮の持ち主（act bot --mobile 描かず 0734 の二戦とも段5『搦手の山道で城兵を押し返す』の本人の討ち 0。砦・湧き水・門の守兵と同じ根＝
  //   打って出た城兵・江村の新手・藪の三人が上限 150（units.js の REALCAP）で一〜二人に削られ、山道の中ほどの味方が先に討つ）：
  //   この段の組は書いた人数まで上限の外で出す（共通の capKeep・一度きり）。数・強さ・置き場は書いた通り。?k1226ichsd=0 で前
  // 12/31 K1756-106 kyou7：この段の組は共通の隠しで本人から百四十〜百八十五 m 先に立ち、着く頃に段（約六十秒）が終わっていた。
  //   前の段（坑道の守り）の三十四秒目に同じ組を見えない所から歩き出させ、搦手の門の前で構えさせておく（oshiPre）。段が始まれば同じ組が打って出る。数・強さ・段の刻みは同じ。?k1756op=0 で前
  const foe = (rt, name, at, list) => {
    const p = (rt.flags.k1756pre || []).find((g) => g.name === name && !g._out);
    if (p) { p._out = true; if (p.count > 0 && !p.routed) { p._k712Walk = false; p._k712Ord = 'attack'; p.onArrive = null; p.dest = null; p.order = 'attack'; return p; } }
    return mk(rt, name, at, list, 'attack');
  };
  PRE = (rt) => {
    if (OP_OFF || rt.flags.k1756pre) return;
    const L = rt.flags.k1756pre = []; rt._pfScripted = null;   // rt.flags の配列に居る組は席の空けに外されない（depth_reserve.js）
    KUMI.forEach(([name, at, list], k) => rt.after(0.12 * k, () => { if (rt.flags.ending) return; const g = mk(rt, name, at, list, 'hold'); g.noSleepFar = true; g._k1756pre = true; L.push(g); for (const u of g.units) u.takeNonPlayer = 0.25; }));
  };
  const mk = (rt, name, at, list, order) => enemyGroup(rt, { faction: 'oda', flag: 'chosokabe', fixed: true, name, anchor: { ...at }, facing: Math.PI, order, seekRange: 24, aggro: 10, width: 5, morale: 70, dmgMult: 0.1, noRout: true, ...(SD_OFF ? {} : { capKeep: list.reduce((a, e) => a + (e[1] || 1), 0) }) },
    list.map(([type, n]) => ({ type, n, o: CHOSO })));
  // 共通の戦闘段と同じく、二人以下の残兵や全員が逃げている組は崩れた扱い。
  // 三組に二人ずつ残ると、戦える組が無いのに合計六人で段が止まっていた。
  const alive = (g) => g && g.count > 2 && !g.routed && g.units.some((u) => u.alive && !u.fleeing);
  const heads = (gs) => gs.reduce((a, g) => a + (alive(g) ? g.count : 0), 0);
  const march = (g, at, retreat, fire) => {
    // 要を先の持ち場へ飛ばすと、離れた兵と旗が互いに戻ろうとして止まる。
    // 現在の隊の位置から要も歩かせ、退く時も移動先と要を共有しない。
    const c = g.center();
    g.anchor = { x: c.x, z: c.z };
    // 下から上へも、押し戻される時も、山道の中ほどを通る。
    // 各兵が移動先へ直進すると、後列だけが切岸に掛かって援護が届かない。
    g.path = [[c.x, c.z]];
    // 11/29 09:30 UTC クラウド 一宮の持ち主（K582）：黒田・家政の手は谷の下の待ち場 (-76,5) から MID へ直に向かうと、湧き水の谷を斜めに切って
    //   歩き出せず、段5〜8 を待ち場で止まり続けた（act bot 5本に5本）。下から上る時は湧き水の前（LOW）を先に通す
    // 11/29 10:25 UTC クラウド 一宮の持ち主（K582）：act bot 2本とも、押し戻しの段で蜂須賀の手・手勢の先手が湧き水の脇 (-84,42)〜(-80,51) から
    //   MID へ直に向かい、坑道の口の土手（bankAt・口の後ろ十m）を斜めに切って八十秒動けなかった（止まり 266〜346秒）。
    //   土手の西（湧き水の側）から上る時は、口の前（FRONT）から湧き水の前（LOW）を通して土手を東へ回す
    const westOfBank = FRONT && c.x < LOW.x - 4 && c.z > LOW.z - 12 && c.z < LOW.z + 6 && at.z > LOW.z;
    if (westOfBank) {
      // 溜めの北の袋から口へ直進すると土手と溜めの間で隊が重なる。
      // 先に南の抜けを通し、止まってから引き直す必要を減らす。
      if (c.x < -72 && c.x > -92 && c.z > 38 && c.z < 56) g.path.push([-79, 43]);
      g.path.push([FRONT.x, FRONT.z], [LOW.x, LOW.z]);
    }
    else if (c.z < LOW.z - 12 && at.z > LOW.z) g.path.push([LOW.x, LOW.z]);
    if ((c.z < MID.z && at.z > MID.z) || (c.z > MID.z && at.z < MID.z)) g.path.push([MID.x, MID.z]);
    g.path.push([at.x, at.z]);
    g.pathIdx = 1; g.dest = null; g.order = 'path';
    // 二人と並べない山道で横隊を保つと、端の兵が斜面に掛かり到着を待ち続ける。
    // 押し上げも退却も二列で道に沿わせ、段の終わりに元の隊形へ戻す。
    g.formation = 'column'; g.colW = 2; g.roadColumn = true; g.followColumnRoad = true;
    // 遠い城兵への射撃で山道の途中に留まらず、持ち場へ着いてから撃つ。
    g.fire = false;
    for (const u of g.units) if (u.alive) { u.target = null; u.aiT = 0; }
    g.onArrive = (group) => {
      group.fire = fire;
      group.order = retreat ? 'hold' : 'attack';
      group.dest = null; group.path = null;
    };
  };
  const send = (rt, at) => {
    // 共通の段で追いついた後続も、山道の退却・再進撃の下知に含める。
    const groups = [...(rt.flags.allies || [])];
    const aid = rt.flags.dp?.ctx?.aidG;
    if (aid && !groups.includes(aid)) groups.push(aid);
    groups.forEach((g, i) => {
      if (!g || !g.count) return;
      const C = rt.flags.dp.cur;
      if (!C.orders.has(g)) C.orders.set(g, { noAI: g.noAI, keepMoveOrder: g.keepMoveOrder, onArrive: g.onArrive, seekRange: g.seekRange, fire: g.fire,
        formation: g.formation, colW: g.colW, roadColumn: g.roadColumn, followColumnRoad: g.followColumnRoad });
      // 共通の采配で退却・加勢待ちの下知を上書きさせない。
      g.noAI = true;
      // 加勢の知らせまでは、黒田・家政の手を山道の下で待たせる。
      if (C.ph < 3 && (g === rt.flags.kanbei || g === rt.flags.iemasa)) { g.order = 'hold'; return; }
      // 再進撃では加勢と同じ三十m先まで応戦する。二十mのままでは、
      // 山道の持ち場に着いた後続が二十五m先の城兵を見つけられず止まる。
      g.seekRange = C.ph >= 3 ? 30 : 20;
      // 退く時だけでなく再進撃でも、後ろの目付へ付いて戻らず山道の下知を保つ。
      g.keepMoveOrder = true;
      // 上の持ち場は道の向きに前後へずらす。左右へ五m広げて下へ引くと、
      // (-49,70〜72) の竹束を持ち場にして、後続が援護へ進めなくなる。
      const dest = at === UP
        ? { x: at.x - (i % 3) * 4, z: at.z - (i % 3) * 2 }
        : { x: at.x + (i % 2 ? 5 : -5), z: at.z - 4 - (i % 3) * 2 };
      march(g, dest, C.ph === 2, C.orders.get(g).fire);
    });
  };
  return {
    // kind は 'hold'：自動の頭（depthBot）が持ち場（C.at）の輪の内の敵だけを相手にし、門の下まで一人で追わない
    kind: 'hold', max: Infinity, idleAdvance: false, needIn: 55,
    start(rt, C) {
      // 本人は初め山道の下（湧き水の前）。味方の手が山道の中ほどで受け、押し戻されて下へ退いて来る
      C.at = C.goal = LOW; C.groups = []; C.ph = 0; C.botRadius = 14; C.inT = 0; C.orders = new Map();
      rt.obj('dp', GOALS[4], 'main');
      // 湧き水を取り返しに来た組の残りは、水脈を断たれて門へ退く（段の替わり目に敵が重ならない）
      for (const g of rt.army.groups) if (g.team === 1 && g.count && !g._k1756pre && g !== rt.flags.emura && !(rt.flags.cGuns || []).includes(g)) withdraw(g);
      // 秀長の手の後続が谷から上がって来て、山道の下を固める（押し戻される時に本人だけにしない）
      const aid = allyGroup(rt, { name: '秀長の手の後続', flag: 'toyotomi', anchor: { x: LOW.x - 4, z: LOW.z - 10 }, facing: 0, noRout: true, aggro: 12, morale: 95, dmgMult: 0.7, fullStrength: true },
        [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: TOUCH_OSHI ? 6 : 18 }]);   // 11/30 K659：携帯は段の入りの湧きで上限 250 を越えたので六人に（十人でも一コマずつの数えで段5 の入り 255）
      rt.flags.allies.push(aid);
      // 小倉丸の鉄砲は、山道の下までは届いても当たりは浅い
      for (const g of rt.flags.cGuns || []) g.dmgMult = 0.1;
      send(rt, MID);
      // 命は共通の非戦闘時の手当てに任せる。段の切り替えだけで四割戻さない。
      rt.say('蜂須賀正勝', '水を断たれた城兵は必ず打って出る。山道は狭い、二人と並べぬぞ', 4);
    },
    tick(rt, C, m, ctx, el) {
      // 11/18 クラウド t05 持ち主：この段が二百秒で戦が九分を越えた（act bot 554秒）。段の刻みを約四分の三に詰めた（押し戻し・加勢・再進撃の順は同じ）
      // 11/19 02:00 クラウド 持ち主：それでも act bot で段5 が百五十秒・戦が463〜520秒（七分越え）→刻みをさらに五分の四に（段の下限 150→122秒・退き 175→145秒）
      // 11/19 03:20 クラウド 持ち主：刻限を詰めても戦が441〜474秒（七分越え）→刻みをさらに約八割五分に（下限 122→104秒・退き 145→124秒）
      // 11/19 06:05 クラウド 持ち主：act bot 428・447秒（段5 が下限の104秒きっかり・七分越え）→刻みをさらに約八割七分に（下限 104→90秒・退き 124→108秒）
      C.inT = el;
      if (C.ph === 0 && el > 6) {
        C.ph = 1;
        // 11/18 08:20 クラウド 持ち主：act bot でこの段の本人の討ち取り0（302〜452秒、二回に一回）＝打って出た城兵を山道の中ほどの味方八十人が先に呑んだ。
        //   先頭の組は本人の槍先を狙って下りて来る（木津川口・道明寺の focus と同じ。一太刀は 0.1 のまま）
        const lead = foe(rt, '搦手から打って出た城兵', { x: -46, z: 75 }, [['samurai', 1], ['ashigaru', 5]]);
        lead.focus = rt.player.u; C.groups.push(lead);
        // 11/18 20:30 クラウド 持ち主：act bot 6回とも段5 の本人の討ち取り1〜3（組頭だけ）＝先頭の組と新手は山道の味方と先に組み、本人に来ない。組頭と同じく六十m 内なら味方の間を抜けて本人へ
        lead.focusMeFirst = true; lead.focusMeRange = 60;
        // 11/18 22:15 クラウド 持ち主：描かずの通しで段の百五十秒、本人の討ち取り0（先頭・江村の新手・藪の三人を、本人へ着く前に山道の味方が討ち尽くした）。
        //   本人を狙う組は、本人から八m より遠い間だけ味方の槍に崩れにくい（受け十二倍・組頭と同じ）。本人の前では元のまま
        lead._toMe = true;
        // 11/18 15:55 クラウド 持ち主：act bot が四回とも「簡単すぎる・もっと強い奴と斬り合いたい」。先頭の侍（一領具足の組頭）は命を倍にして、本人と打ち合う相手にする（一太刀は 0.1 のまま）
        for (const u of lead.units) if (u.type === 'samurai') u.hp = u.maxHp = u.maxHp * 2;
        // 11/18 17:05 クラウド 持ち主：それでも act bot「簡単すぎる・もっと強い奴と斬り合いたい」（502秒で受けた傷2・名のある将0）。
        //   組頭を一人の組に分け、味方の槍には崩れにくく（受け四倍）、本人には一太刀を四割で打つ。命三倍。討てば名のある手柄（名を持つ侍）
        // 先頭の六人と同じ場所に出すと、互いに押し合って山道で止まる。
        const kg = foe(rt, '一領具足の組頭', { x: -51, z: 70 }, [['samurai', 1]]);
        kg.focus = rt.player.u; kg.defMult = 4; kg.dmgMultPlayer = 0.4; C.groups.push(kg);
        // 11/18 18:05 クラウド 持ち主：act bot 段5 の本人の討ち取り0（584秒）。描かずの通しで組頭は山道の中ほど (-46,77) で三m 内の味方と斬り合い続け、
        //   本人（湧き水の前）から三十七m のまま段が終わった＝一度も本人に会わない。そばの味方より本人を先にし、六十m 内なら味方の間を抜けて下りて来る（道明寺の focusMeRange）
        kg.focusMeFirst = true; kg.focusMeRange = 60; C.kg = kg;
        for (const u of kg.units) { u.name = '一領具足の組頭'; u.hp = u.maxHp = u.maxHp * 3; }
        rt.after(5.5, () => { if (kg.units.some((u) => u.alive)) rt.say('一領具足の組頭', '槍の者、前へ出よ！　この坂、一歩も通さぬ！', 3); });
        rt.after(12, () => { if (!rt.flags.ending) C.groups.push(foe(rt, '搦手から続く城兵', { x: -44, z: 77 }, [['ashigaru', 6]])); });
        rt.say('足軽', '城兵が門から出て来た！　坂の上から押してくるぞ！', 3);
        // 11/17 K355（センゴク権兵衛4巻）：長宗我部の兵は村から鍬を置いて集まる一領具足。具足は薄いが数が多い
        rt.after(3.6, () => rt.say('蜂須賀正勝', '具足の薄い者ばかりじゃ。鍬を置いて来た一領具足よ。数に呑まれるな、槍の間合いで突け', 3.4));
      }
      if (C.ph === 1 && el > 23) {
        C.ph = 2; send(rt, LOW);
        const nt = foe(rt, '江村の新手', { x: -50, z: 73 }, [['ashigaru', 6], ['bow', 3]]);
        nt.focus = rt.player.u; nt.focusMeFirst = true; nt.focusMeRange = 60; nt._toMe = true; C.groups.push(nt);
        rt.say('羽柴秀長の使番', '押し戻される！　いったん湧き水の前まで退いて固めよ！', 3.5);
      }
      if (C.ph === 2 && el > 31) {
        C.ph = 3;
        // 退く組は下で守り、加勢だけが先に上る。
        for (const [g, orders] of C.orders) if (g.count) {
          // まだ退いている隊は道を消さず、湧き水の前に着いてから持ち場を守る。
          // 八秒で道を消すと、溜めや土手の途中で隊が重なったまま止まる。
          g.keepMoveOrder = true;
          if (g.order !== 'path' || !g.path?.length) {
            g.order = 'hold'; g.dest = null; g.path = null; g.onArrive = null; g.fire = orders.fire;
          }
        }
        for (const g of [rt.flags.kanbei, rt.flags.iemasa]) if (g && g.count) { g.seekRange = 30; march(g, MID, false, C.orders.get(g).fire); }
        rt.say('黒田官兵衛', '黒田・蜂須賀の手、上るぞ！　狭い道は横から崩せ！', 3.5);
        rt.after(4, () => rt.say('足軽', '加勢じゃ！　もう一度、上へ！', 2.5));
      }
      if (C.ph === 3 && el > 47) { C.ph = 4; C.at = C.goal = MID; send(rt, MID); }
      // 味方の手は門の下まで押し上げる。本人は山道の中ほどで残りを払う（門の下の鉄砲の前に一人で出さない）
      // 城兵が退く知らせは end の退却命令と同時に出す。
      // 十八秒後の決め打ちでは、まだ攻めている城兵を「逃げ込む」と伝えてしまう。
      if (C.ph === 4 && el > 64) { C.ph = 5; send(rt, UP); rt.after(30, () => rt.say('使番', '大手の本隊、明神丸に取り付きました！　城は三方から囲まれております', 4)); }
      // 11/29 10:30 UTC クラウド 一宮の持ち主（K582）：act bot 3本とも、蜂須賀の手・手勢の先手が湧き水の溜めの北 (-87,46)〜(-75,54)
      //   ＝溜め・坑道の口の土手・金掘り衆に囲まれた袋で、道の下知のまま狙い無しに二十〜八十秒動けなかった（止まり 261〜346秒）。
      //   袋の中で十秒に一m も動かない道の組は、溜めと口の間の抜け（-79,43）と口の前（FRONT）を通して、元の行き先へ引き直す（道の最後の点と数は同じ）
      if (FRONT && !(C.pkT > el)) {
        C.pkT = el + 1;
        const W = C.pk || (C.pk = new Map());
        for (const g of rt.flags.allies || []) {
          // 遠くの敵を狙ったまま土手に詰まる組も救う。実際に近くで戦っている組は動かさない。
          if (!g?.count || g.routed || g.order !== 'path' || !g.path?.length || g.units.some((u) => u.alive && (u.atk || (u.target?.alive && u.target.pos && Math.hypot(u.pos.x - u.target.pos.x, u.pos.z - u.target.pos.z) < 6)))) { W.delete(g); continue; }
          const c = g.center();
          const pocket = c.x < -72 && c.x > -92 && c.z > 38 && c.z < 56;
          // 谷の下の待ち場でも、道の下知を受けたまま歩き出せない組がある。
          const waiting = c.x > -88 && c.x < -64 && c.z > -5 && c.z < 18;
          if (!pocket && !waiting) { W.delete(g); continue; }
          const q = W.get(g);
          if (!q || Math.hypot(c.x - q.x, c.z - q.z) > 1) { W.set(g, { x: c.x, z: c.z, t: el }); continue; }
          if (el - q.t < 10) continue;
          W.delete(g);
          const end = g.path[g.path.length - 1];
          g.path = waiting ? [[c.x, c.z], [LOW.x, LOW.z]] : [[c.x, c.z], [-79, 43], [FRONT.x, FRONT.z]];
          if (!waiting && end[1] > LOW.z) g.path.push([LOW.x, LOW.z]);
          g.path.push(end); g.pathIdx = 1; g.dest = null;
          g.anchor = { x: c.x, z: c.z };
          for (const u of g.units) if (u.alive) { u.target = null; u.aiT = 0; }
        }
      }
      // 12/26 09時 同：段5 の間、この段の城兵は本人でない者からの傷を二割半に（段1・段4・段6 と同じ共通の takeNonPlayer。数・強さ・本人の刃は同じ）。?k1226ichsd=0 で前
      if (!SD_OFF && !(C.sdT > el)) { C.sdT = el + 0.5; for (const g of C.groups) if (g?.count) for (const u of g.units) if (u.alive && u.takeNonPlayer == null) u.takeNonPlayer = 0.25; }
      // 組頭が味方の間を抜けて下りる間（本人から八m より遠い）は、すれ違う味方の槍に削られ切らない（受け十二倍）。本人の前では受け四倍に戻す
      //   （直す前の通し：抜ける五秒で命225→42、本人に届く前に味方に討たれた）
      for (const g of C.groups) if (g._toMe && g.count && !g.routed) { const c = g.center(), pp = rt.player.u.pos; g.defMult = c && Math.hypot(c.x - pp.x, c.z - pp.z) > 8 ? 12 : 1; }
      if (C.kg?.count) { const ku = C.kg.units.find((u) => u.alive); if (ku) { const pp = rt.player.u.pos; C.kg.defMult = Math.hypot(ku.pos.x - pp.x, ku.pos.z - pp.z) > 8 ? 12 : 4; } }
      // 行き先は山道の持ち場のまま（門の下の鉄砲の前まで城兵を追わせない）
      const p = rt.player.u.pos;
      // 11/18 クラウド 持ち主：前を埋める城兵の新手（frontFill）が山道の脇二十六〜三十m に立ったまま、山道の中ほどの味方八十人と睨み合い、
      //   本人の二十m 内に敵が三十秒いなかった（描かずの通し 340・370秒・400秒の写真は味方の背だけ）。打って出た城兵の続きとして山道へ下ろす（一太刀は半分）
      if (C.ph >= 1 && !(C.nfT > el)) {
        C.nfT = el + 2;
        for (const g of rt.army.groups) {
          if (g.team !== 1 || g.name !== '新手' || !g.stay || g.routed || !g.count) continue;
          const c = g.center(); if (!c || Math.hypot(c.x - p.x, c.z - p.z) > 42) continue;
          g.stay = false; g.order = 'attack'; g.aggro = 18; g.seekRange = 30; g.fire = true; g.dest = null; g.path = null;
          g.dmgMult = Math.min(g.dmgMult ?? 1, 0.5);
        }
      }
      // 11/18 09:30 クラウド 持ち主：段の討ち取り0が三回に一回残る（先頭と江村の新手を味方八十人が先に呑む回）。
      //   段に入って本人がまだ一人も討たず、十四m 内に敵が十二秒いない時は、山道の脇の藪から三人が本人へ下りて来る（二度まで・一太刀は 0.1）
      if (C.k0 == null) C.k0 = rt.stats?.kills ?? 0;
      // 段の初めから本人のそばに敵が一度も来ないと quietT が付かず（el - el＝0）、藪の三人が一度も下りなかった。段の入りを静かな時の初めにする
      if (C.quietT == null) C.quietT = el;
      // 11/18 21:10 クラウド 持ち主：段4 を直した後も段5 の本人の討ち取り1〜3の回が三回に一回（組頭だけ討って藪の三人が下りない）→討ち取り三人までは藪の三人を下ろす
      if (C.ph >= 1 && C.ph <= 4 && (C.drops || 0) < 2 && (rt.stats?.kills ?? 0) < C.k0 + 3 && !rt.flags.ending) {
        const near = rt.army.units.some((o) => o.alive && o.team === 1 && !o.isStruct && !o.fleeing && (o.pos.x - p.x) ** 2 + (o.pos.z - p.z) ** 2 < 196);
        if (near) C.quietT = el;
        else if (el - C.quietT > 12 && !(C.dropT > el)) {
          C.dropT = el + 20; C.drops = (C.drops || 0) + 1;
          // 11/18 16:20 クラウド 持ち主：山道の上（MID）へ向けて十六m に下ろすと、そこに立つ味方八十人が本人に着く前に呑み、
          //   描かずの通しで段の百四十秒、本人の二十m 内に敵0・討ち取り0のままだった（act bot 4回に2回）。山道の脇（道に直角）の、味方の少ない側の十m に下ろす
          const to = Math.hypot(p.x - MID.x, p.z - MID.z) > 10 ? MID : UP;
          const d = Math.hypot(to.x - p.x, to.z - p.z) || 1, nx = -(to.z - p.z) / d, nz = (to.x - p.x) / d;
          const allyN = (sx, sz) => rt.army.units.reduce((n, o) => n + (o.alive && o.team === 0 && (o.pos.x - sx) ** 2 + (o.pos.z - sz) ** 2 < 100 ? 1 : 0), 0);
          let sg = allyN(p.x + nx * 10, p.z + nz * 10) <= allyN(p.x - nx * 10, p.z - nz * 10) ? 1 : -1;
          // 11/19 04:30 クラウド 持ち主（写真 385秒）：味方の少ない側＝道の外の竹藪へ下ろすと、本人が追って道から二十m 余り藪へ入り、
          //   後ろの目の左三分の一を竹の幹と葉が塞いだ（本人 (-82,79)）。道から十四m より奥になる側には下ろさず、道の側へ下ろす
          const offRd = (s) => (ROAD ? distToPolyline(p.x + nx * 10 * s, p.z + nz * 10 * s, ROAD) : 0);
          if (ROAD && offRd(sg) > 14 && offRd(-sg) < offRd(sg)) sg = -sg;
          // 坑道の土手の裾には出さない。城兵を追う味方も斜面で足踏みする。
          const inBank = (s) => { const x = p.x + nx * 10 * s, z = p.z + nz * 10 * s; return x < -68 && x > -78 && z > 42 && z < 56; };
          if (inBank(sg) && !inBank(-sg)) sg = -sg;
          const drop = inBank(sg) ? { x: LOW.x + 4, z: LOW.z } : { x: p.x + nx * 10 * sg, z: p.z + nz * 10 * sg };
          const g = foe(rt, '山道の脇から下りた城兵', drop, [['ashigaru', 3]]);
          g.focus = rt.player.u; g.focusMeFirst = true; g.focusMeRange = 60; g._toMe = true; C.groups.push(g);
          rt.say('足軽', '藪から城兵が下りて来たぞ！', 2.5);
        }
      }
      // 門まで押し上げた本人を中ほどへ戻させず、山道に来ていない本人は時間だけで達成にしない。
      const dx = GATE.x - MID.x, dz = GATE.z - MID.z;
      const along = Math.max(0, Math.min(1, ((p.x - MID.x) * dx + (p.z - MID.z) * dz) / (dx * dx + dz * dz)));
      const onRoad = Math.hypot(p.x - MID.x - dx * along, p.z - MID.z - dz * along) < 22;
      // 段の初めから山道に来た働きを覚える。押し戻しの下知より先に
      // 上って戦い、その後に退いた人を、敵のいない道へ戻さない。
      if (onRoad) C.roadReached = true;
      // 敵を退けても山道に来ていなければ、消えた行き先を戻す。
      if (C.ph >= 5 && el > 90 && !C.roadReached && !C.roadMarked) {
        C.roadMarked = true;
        rt.marker('dp', MID, '搦手の山道', { h: 3 });
      }
      // 塀や岩に残った一組を全滅させるまで待たない。寄せの上限で門へ退かせる。
      // 本人が山道へ来ていない時は、残兵が退いても次へ進めない。
      if (C.ph >= 5 && el > 108 && !C.withdrawn) {
        C.withdrawn = true;
        for (const g of C.groups) if (g._toMe) { g._toMe = false; g.defMult = 1; }
        for (const g of C.groups) withdraw(g);
      }
      // 共通の戦闘段を使わない山道でも、来た人数と退けた人数を渡す。
      // まだ来ていない新手は数に含めず、目標の達成は山道への到着で判定する。
      C.nTot = C.groups.reduce((n, g) => n + (g.initial || g.units.length), 0);
      const remaining = heads(C.groups);
      rt.objProgress('dp', C.nTot ? `敵 ${Math.max(0, C.nTot - remaining)}／${C.nTot}人` : '');
      return C.ph >= 5 && el > 90 && (remaining <= 5 || C.withdrawn === true) && C.roadReached === true;
    },
    end(rt, C) {
      for (const [g, orders] of C.orders) {
        Object.assign(g, orders);
        // 山道の途中で段が終わった隊も、道の無い path のまま止まらず次の攻めに加わる。
        if (g.order === 'path') { g.order = 'attack'; g.onArrive = null; }
        g.dest = null; g.path = null;
      }
      // 組頭が生き残っても、付け入りの門まで受け四倍・本人へ四割の一太刀を持ち込まない（門の前の囲みの間引きは名のある者を外すため）
      for (const g of C.groups) if (g._toMe) { g._toMe = false; g.defMult = 1; }
      for (const g of C.groups) if (g.name === '一領具足の組頭') { g.defMult = 1; g.dmgMultPlayer = null; g.focus = null; }
      for (const g of C.groups) withdraw(g);
      rt.flags.step = 5;
      rt.objDone('dp');
      rt.award((t) => t.side.push('狭い山道で押し戻され、また押し上げた'), '山道を押し返した');
      rt.say('足軽', '城兵が門へ逃げ込むぞ！　今なら付いて入れる！', 3);
    },
  };
}
