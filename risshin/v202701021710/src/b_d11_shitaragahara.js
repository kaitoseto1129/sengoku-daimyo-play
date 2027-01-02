// ======================================================================
// 武田編 十一戦目「長篠・設楽原の戦い」（天正三年〔1575〕五月二十一日）（K563・docs/chapter_takeda.md）
//   史実：勝頼は長篠城の囲みを残し、設楽原で連吾川の向こうに馬防柵を三重に結んだ織田・徳川の三万八千へ、一万五千で攻めかかった。
//   山県昌景・内藤昌豊・馬場信春らが柵へ寄せては鉄砲に撃たれ、昼過ぎに武田は崩れた。山県は柵の前で、馬場は殿をつとめて討死した
//   （『信長公記』『甲陽軍鑑』・設楽原歴史資料館の案内）。主人公は山県昌景の赤備えの足軽。負け戦を生き延びるのが勝ち。
//
// 11/25 K661（kaito「戦場は交換できているが、兵の布陣とか仕組みを全部コピーしないと」）：
//   前の作り（K651）は織田の設楽原の地形と柵（shitaraField）だけを借り、兵は軽い型で別に置いていた＝三重の柵の中も前も空、柵の鉄砲は十八丁。
//   今は織田家編の設楽原（b_shitaragahara.js）の setup・update を丸ごと呼び、側だけを入れ替える（三方ヶ原 d07・番外 真田 x15 と同じ型）。
//   両軍の備の置き方・柵の鉄砲の段・竹束・馬防柵の持ち場・後詰・大将・波（物見→試しの寄せ→真田→山県の赤備え・土屋→原→内藤→馬場の殿）・
//   鉄砲の壁（teppo_wall.js）・騎馬の波（k1119.js）・底撃（sokogeki.js）は元のまま。元の段の進みは、元の本人が任務の印を追って歩いた所
//   （shitaragahara/side.js の SH.ghost）で同じ順・同じ間に進む。
//   この紙に書くのは、武田の本人の出る所・任務の行・逸話・勝ち負けだけ。敵と味方の色・旗・隊の札は側で入れ替わる（team 0 が本人の側）。
// 史料：『信長公記』『甲陽軍鑑』。布陣図は docs/fujin/shitaragahara.md（側を入れ替えただけ）。入れ替えの手順は docs/k651_howto.md。
// ======================================================================
import { bigPushOn, byMission } from './oogassen.js';   // 12/16 大合戦の押し寄せ
import { BATTLE_ASSETS } from './asset_manifest.js';
import { shitaragahara as base, SHITARA_AT, shPostRoad } from './b_shitaragahara.js';
import { SH } from './shitaragahara/side.js';
import { isEn, addEn } from './i18n.js';
import { isTouch } from './touch.js';
import { pruneFar } from './depth_reserve.js';
import { spearReach } from './weapon_reality.js';
import { addTaba, patchGunCover, tickTabas, tabaInteractTick, placeTaba } from './taketaba.js';
const K1497D11 = !/[?&]k1497d11=0(&|$)/.test(globalThis.location?.search || '');
if (isEn()) import('./i18n_en_takeda.js').then((m) => addEn(m.default)).catch(() => {});   // K516 英語の時だけ武田編の字の表を読む

if (BATTLE_ASSETS.shitaragahara) BATTLE_ASSETS.d11_shitaragahara = BATTLE_ASSETS.shitaragahara;

const D11CAP3OFF = typeof location !== 'undefined' && /[?&]k1215d11=0(&|$)/.test(location.search);
const FX = SHITARA_AT.fenceX, GATES = SHITARA_AT.gates, REAR = SHITARA_AT.rear;
const OMIYA = GATES[0];                                  // 大宮前の虎口（元の戦の本人が真田を受ける所）
const START = { x: 100, z: OMIYA + 18 };                 // 真田の寄せの後ろ（連吾川の東の段丘の下）。元の本人の持ち場の柵の向かい
const AKA = { armor: 0x8e1f16, lace: 0xc8a040, flag: 'akazonae' };
// 武田の側の声だけを通す（元の戦の織田・徳川の本人へ向けた声は出さない）
const TAKEDA_VOICE = /^(武田|山県|内藤|馬場|真田|土屋|原昌|小山田|穴山|甘利|高坂|勝頼|一条|赤備え|物見|足軽頭|使番)/;
const alive = (g) => g && !g.routed && g.count > 0;
const center = (g) => (alive(g) ? g.center?.() : null);

const D = Object.defineProperties({}, Object.getOwnPropertyDescriptors(base));
// 元の織田・徳川の本人の任務の札・印・導き・bot の癖は使わない（武田の側の任務は下の三つと退き口）
delete D.marchIn;   // K692：元の戦の進軍の止め（marchIn: false）は織田の柵の内の話。武田の側は今までどおり（自動の進軍）
for (const k of ['checkpointStep', 'resumeSteps', 'resumeAt', 'missions', 'missionOf', 'missionHeading', 'missionPin', 'commanderTarget', 'missionSignTarget',
  'namedGuideTarget', 'waitGuardAllowed', 'attackOpening', 'waitOrderLabel', 'retreatGuideLabel', 'guardPostFrame', 'travelGuideLabel', 'guideMarker',
  'taskText', 'introTaskFirst', 'actionGuideTarget', 'botDuel', 'botRetreatWay', 'botBrain', 'botMountAllowed', 'botOrders', 'botDbg', 'botStat',
  'generalLines', 'canSkip', 'missionPinCaption', 'missionDetail', 'missionStatus', 'goalsAllRows', 'goalVisibleRows', 'goalRowsAhead', 'objectiveEnemies',
  'namedKillCompletesObjectives', 'waitGuardButtonText', 'guardStatusText', 'guardPurposeText', 'openingWait', 'releaseGuardForAttack', 'noLeaderFollow',
  'touchBattleControls', 'timeslip', 'introPeopleFolded', 'compactIntro', '__depth']) delete D[k];

const D11FAST = typeof location === 'undefined' || !/[?&]d11fast=0/.test(location.search);
// 01/02 RS0102-30（kaito2 フル・紙 docs/specs/rs0102_30_d11_shingari.md）：勝って 7〜9 分で終わる根＝①柳田前の段を百十秒で切り上げ、柵から敵が出て来る前（三百四十五秒〜）に段が替わる
//   ②退き口の殿（馬場）は柵の東 百m にあり、柵を出た追い手（chaseOut）は元の本人の代わりの者の脇に付いて歩くので、殿まで来る前（四十五秒）に勝ちになる＝本人の十五m 内の敵 0〜1。
//   柵を出る追い手（chaseOut）は一〜三人の小組が十二（三十人ほど）で殿に着くのは九人、将の旗本と予備（chaseLords）は川の向こう岸に並んで止まる＝ちょびちょび。
//   新手は作れない（本物の兵の上限 250 のうち約二百が柵の内の織田・徳川で埋まり、足した組は将一人しか立たない）。
//   12/05 の切り上げは「一戦 4〜7 分」の物差しの為で、その物差しは 12/07 に撤廃（K804・十五分ほど）。柳田前は切り上げず、退き口は柵を出た追い手（今居る兵）を
//   殿へ押し寄せさせ、本人が十人討つ（か百五十秒支えて三人・二百十秒）まで続ける。兵は足さない・敵の強さは変えない。?rs30=0 で前
const RS30 = !/[?&]rs30=0(&|$)/.test(globalThis.location?.search || '');
const RS30B = !/[?&]rs30b=0(&|$)/.test(globalThis.location?.search || '');
// K674（11/26 Sanae）：一戦10任務。段ごとに最初の任務のあと、その段で四人・八人討て任務を足す（3・3・2・2）
const OBJ = [
  ['大宮前の柵へ、真田の寄せと共に寄せよ', '柵の前の岸で、出て来た徳川の兵を四人討て', '柵の前で、織田の鉄砲の下を走り、柵の兵を八人討て'],
  ['破れ目へ。山県昌景の赤備えと二の柵へ押し込め', '破れ目の中で、出て来た織田の槍を四人討て', '二の柵の前で、赤備えと共に鉄砲の兵を八人討て'],
  ['柳田前で、内藤昌豊の寄せに加われ', '柳田前の柵の前で、徳川の兵を四人討て'],
  ['退き口で馬場信春の殿に加わり、追う織田・徳川を食い止めよ', '退き口で、追う織田・徳川の兵を四人討て'],
];

export const d11_shitaragahara = Object.assign(D, {
  id: 'd11_shitaragahara',
  key: 'd11_shitaragahara',
  playerTaken: 0.4,   // 11/26 ヌ三：act bot（足軽）が193秒で柵の前で倒れたので本人の受ける傷を四割に（敵は変えない）
  scriptRunners: false,   // K713：元の段取り（騎馬の波の寄せ・引き返し・続く手）は使番を待たずに通す（script_orders.js）。待たせると柵の前で止まった
  sideFlip: true,   // shitaragahara/side.js：織田・徳川が team 1、武田が team 0（元の戦の setup の一番外で決まる）
  spawn: { x: START.x, z: START.z, heading: -Math.PI / 2 },   // 西（柵）を向く
  date: () => '天正三年（1575）五月二十一日　雨上がりの朝　三河国 設楽原',   // 元の戦と同じく関数（battle.js が呼ぶ）
  intro: '連吾川の向こうに、織田・徳川の馬防柵が三重に並ぶ。赤備えの先駆けとして真田の寄せに付き、大宮前の柵へ寄せよ。',
  introText: '連吾川の向こうに、織田・徳川の馬防柵が三重に並ぶ。赤備えの先駆けとして真田の寄せに付き、大宮前の柵へ寄せよ。',
  introLords: ['武田勝頼', '織田信長'],
  introYou: false,
  introPeople: [],
  history: '天正三年（1575）五月二十一日、武田勝頼は設楽原で、馬防柵を結んだ織田・徳川の大軍へ攻めかかった。山県昌景・内藤昌豊・馬場信春らが柵へ寄せては鉄砲に撃たれ、昼過ぎに武田は崩れた。山県は柵の前で、馬場は殿をつとめて討死した。武田の名のある将の多くがこの日に失われた。',
  sides: { a: { name: '武田軍', mon: 'takeda', faction: 'takeda' }, b: { name: '織田・徳川軍', mon: 'oda', faction: 'oda' } },
  taisho: { a: { name: '武田勝頼', use: true }, b: { name: '織田信長', def: true } },
  survives: [...(base.survives || []), '武田勝頼', '織田信長', '徳川家康'],
  // 両軍の数は元の戦の表（布陣の総勢・討死の数）を入れ替えただけ
  force: (rt) => { const f = base.force(rt); return { a: f.b, a0: f.b0, b: f.a, b0: f.a0 }; },
  introFujin: (base.introFujin || []).map((e) => ({ ...e, team: 1 - (e.team || 0) })),
  victoryCaption: '退き口を生き延び、甲斐へ',
  // 元の新手の置き場の決まり（foe＝本人の敵）を、側を入れ替えて使う
  reserveOk: (rt, p, foe) => base.reserveOk(rt, p, !foe),
  reserveNoAlly: () => false,
  nameTagVisible: () => true,
  // 11/26 クラウドか：元の onStructDestroyed（柵が破れた時・信長で出陣か足軽大将以上）が this.taskText を呼び、消してあったので落ちた（234秒 TypeError）。武田の側の一言を返す
  taskText: () => '破れ目から押し込め',
  goalSignOff: () => false,
  goalSignTarget: (rt) => d11_shitaragahara.pin(rt),
  missionSignTarget: (rt) => d11_shitaragahara.pin(rt),
  // K743 12/07 クラウド（長「撃たれる様になった後も act bot で任務を達成できる様に」）：bot は元の織田の本人の頭（playbot の shitaraBrain＝柵の内の持ち場を守る）で動き、
  //   柵の外の武田の本人は一度も突かず柵の前に立ち尽くして撃ち倒されていた（?k743=0 でも 299秒で鉄砲に倒れ・討ち取り0）。武田の本人の遊び方：
  //   任務の印へ寄り、柵の手前で届く織田・徳川の兵を突く（柵越しは追わない）。届く敵のいない間は柵の東三十二m（竹束の列の後ろ）で待つ。手負い（命六割）は柵の東七十m へ走って退き、八割五分まで戻してから戻る。
  //   鉄砲の狙いの横跳び（cover）は playbot がこの前後に掛ける。敵の強さ・数・弾は変えない（bot の動きだけ）
  //   深手で退く間は、共通の退き（survive：一番近い味方＝柵の前の寄せ手へ寄る）を使わず、東の列へ走る（柵の前へ戻されて撃ち倒されていた）
  botEvacuating: (b) => !!b.flags._botHurt,
  // K743 12/07：退き口の殿を果たした勝ち（dWin）の後に、K780 の逆寄せ（取って返す新手）を掛けない。この戦は負け戦を生き延びるのが勝ちで、
  //   逆寄せは本物の兵の上限（250）が埋まって六人ほどしか立たず、近くの味方が先に討つため本人の討ち取りが付かず、波が進まないまま十八分の打ち切りで負けになっていた
  //   （殿を生き延びた act bot が 1340秒・任務失敗）。鳥取（b_tottori.js）と同じ止め。?k780jikan=0 は今まで通り効く
  //   12/07 K780 係：逆寄せの波が崩れれば（味方が討っても）次へ進み、上限の枠も退く敵を外して空けるようにしたので、この止めは外した（共通の物差しで約15分）
  botBrain(b, inp, { goTo, patientStrike, canStrike }) {
    const p = b.player, u = p?.u, F = b.flags, A = b.army;
    if (!u?.alive) return false;
    const pin = this.pin(b);
    F._botHurt = u.hp < u.maxHp * 0.6 || (!!F._botHurt && u.hp < u.maxHp * 0.85);
    if (F._botHurt) {
      inp.leftPressed = false;
      goTo(p, inp, Math.max(u.pos.x + 10, FX + 70), pin?.z ?? u.pos.z, 3);
      inp.runHeld = true;
      return true;
    }
    const reach = p.weapon === 'sword' ? 1.9 : 2.8;
    const e = A.nearestEnemy(u, F.dWon || (RS30 && F.dStage >= 3) ? 30 : 14, (o) => !o.fleeing && !o.noTarget && !o.isStruct && Math.abs(o.pos.y - u.pos.y) < 3 && canStrike(p, o) &&
      !A.wallBetween(u.pos, -1, o.pos, p.weapon === 'spear' && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < reach));
    if (e) {
      const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (d > reach) goTo(p, inp, e.pos.x, e.pos.z, reach * 0.9); else patientStrike(p, inp, e, d);
      inp.runHeld = false;
      return true;
    }
    // 届く敵のいない間は、柵の鉄砲の真ん前（三十m 内）に立ち止まらず、竹束の列の後ろ（柵の東三十二m）で待つ
    if (pin) goTo(p, inp, Math.max(pin.x, FX + 32), pin.z, 4);
    return true;
  },

  stageOf(rt) {
    const F = rt.flags, N = F.nf;
    if (!N) return 0;
    if (N.step >= 4) return 3;
    if (N.step === 3) return 2;
    if (N.step === 2) return 1;
    return 0;
  },
  pin(rt) {
    const F = rt.flags; if (F.ending || F.dWon) return null;
    const s = F.dStage ?? 0;
    if (s >= 3) {
      const c = center(F.rear);
      // 12/03 クラウド Sanae（K582・act bot --mobile 足軽・信長で出陣 575〜690秒：印「馬場信春の殿」へ着いても、追う織田・徳川がまだ寄らず6秒何も起きない・四度）。
      //   殿の印へ着いたら（十四m 内）、殿の百四十m 内の追い手の組（一番近い所）へ印を移す（無ければ今まで通り殿）
      const P = rt.player?.u?.pos;
      if (c && P && Math.hypot(P.x - c.x, P.z - c.z) < 14) {
        let best = null, bd = 1e9;
        for (const g of rt.army.groups) { if (g.team === SH.tak || g.isPlayerSquad || g.routed || !g.count || !g.center) continue; const q = g.center(), d = Math.hypot(q.x - c.x, q.z - c.z); if (d < 140 && d < bd) { bd = d; best = { x: q.x, z: q.z, label: '追う織田・徳川' }; } }
        if (best) return best;
      }
      return c ? { x: c.x, z: c.z, label: '馬場信春の殿' } : { x: REAR.x + 30, z: REAR.z, label: '退き口' };
    }
    if (s === 2) { const c = center(F.waveGroups?.[1]); return c ? { x: c.x, z: c.z, label: '内藤昌豊の寄せ' } : { x: FX + 12, z: GATES[1] + 4, label: '柳田前' }; }
    if (s === 1) { const B = F.shBreach, c = center(B?.g) || center(B?.g2); return c ? { x: c.x, z: c.z, label: '山県の赤備え' } : B?.IN ? { x: FX + 6, z: B.IN.z, label: '破れ目' } : { x: FX + 10, z: -139, label: '破れ目' }; }
    // 11/26 クラウドか：先に試しの寄せ（鉄砲で止められるのを見せる十五人）を指していて、本人が一緒に柵へ駆けて100秒で撃ち倒された。
    //   ピンは真田の本隊（竹束の列）へ。試しの寄せは後ろから見せる（敵の強さは変えない）
    const c = center(F.waveGroups?.[0]) || center(F.shTame?.g); return c ? { x: c.x, z: c.z, label: '真田の寄せ' } : { x: FX + 8, z: OMIYA + 4, label: '大宮前の柵' };
  },

  *setup(rt) {
    const army = rt.army;
    // 元の筋の織田・徳川の本人へ向けた任務・行き先・褒美・台詞は出さない（任務はこの戦の四つ）
    const obj0 = rt.obj, mk0 = rt.marker, aw0 = rt.award, say0 = rt.say, ban0 = rt.banner;
    const OURS = new Set(OBJ.flat());
    rt.obj = (id, t, ...r) => (OURS.has(t) ? obj0.call(rt, id, t, ...r) : undefined);
    rt.objDone = ((f) => (id, ...r) => (id === 'main' && rt.flags._dObj ? f.call(rt, id, ...r) : undefined))(rt.objDone);
    rt.objFail = ((f) => (id, ...r) => (id === 'main' && rt.flags._dObj ? f.call(rt, id, ...r) : undefined))(rt.objFail);
    yield 1; rt.objRemove = ((f) => (id, ...r) => (id === 'main' && rt.flags._dObj ? f?.call(rt, id, ...r) : undefined))(rt.objRemove);
    rt.marker = (id, ...r) => (id === 'dpin' ? mk0.call(rt, id, ...r) : undefined);
    rt.award = (f, label, ...r) => (rt.flags._dObj ? aw0.call(rt, f, label, ...r) : undefined);
    rt.say = (who, text, ...r) => (rt.flags._dSay || TAKEDA_VOICE.test(who || '') ? say0.call(rt, who, text, ...r) : undefined);
    rt.banner = (t, s, ...r) => (rt.flags._dSay ? ban0.call(rt, t, s, ...r) : undefined);
    // 本人の組は赤備え（山県昌景の手）
    const sp0 = army.spawn;
    army.spawn = function (g, list, ...r) { if (g?.isPlayerSquad && Array.isArray(list)) list = list.map((e) => ({ ...e, o: { ...(e.o || {}), armor: AKA.armor, lace: AKA.lace, flag: AKA.flag } })); return sp0.call(this, g, list, ...r); };
    // 元の終わり（nfEnd）は rt.finish を呼ぶ。その前に本人の勝ちを決める（後だと「主の任務を果たせなかった」になった）
    const fin0 = rt.finish;
    // K743 12/07：K780（k780_jikan.js）が勝ちの締めを止めて逆寄せを始めた間（勝ちの印を外して待つ）に、殿の六秒後の締め・元の終わり（nfEnd）が来ると、
    //   印の無いまま締まって『主の任務を果たせなかった』になっていた（殿を生き延びた act bot が二回とも任務失敗）。逆寄せの間の締めは K780 に任せる（討たれた時は通す）
    rt.finish = (info = {}, ...r) => { const J = rt._k780j; if (rt.flags.dWon && !info.down && J && !J.done && (J.wave || J.gap != null)) return; if (info.scriptedEnd && !rt.flags.dWon && rt.player?.u?.alive) this.dWin(rt); return fin0.call(rt, info, ...r); };
    yield 1; rt.cleanupTasks?.add(() => { rt.finish = fin0; army.spawn = sp0; rt.obj = obj0; rt.marker = mk0; rt.award = aw0; rt.say = say0; rt.banner = ban0; });
    { const r = base.setup.call(this, rt); if (r && typeof r.next === 'function') yield* r; }   // 元の戦の setup（段に分けた function*）を丸ごと
    if (!SH.flip) console.warn('d11：側の入れ替えが効いていない');
    if (rt.player?.u) rt.player.u.faction = 'akazonae';
    const F = rt.flags;
    // 12/03 クラウド Sanae（K582・act bot --mobile 足軽 80秒の倒れ：始めの段で、四十五m 先の野々村の鉄砲組の弾を六度受けた）。三十m より遠い鉄砲・矢は、始めの段（寄せの前）は四割
    { const P = rt.player, td = P?.takeDamage; if (td) P.takeDamage = function (a, src) { const d = td.call(this, a, src); const far = src?.pos && (this.u.hitKind === 'gun' || this.u.hitKind === 'arrow') && (F.dStage ?? 0) === 0 && Math.hypot(src.pos.x - this.u.pos.x, src.pos.z - this.u.pos.z) > 30; return far && d > 0 ? d * 0.4 : d; }; }
    // youken H9（kaito 12/03 夜「長篠を武田で攻める側は、自分でも竹束を持って進めるようにしたい」）：本人の二・五m 西（柵の向き）に竹束を一つ。
    //   E（携帯は短い長押し）で押して歩き、もう一度で据える。前からの弾・矢は束が本当に止め（projectile_cover）、陰の者へは八割五分を防ぐ（patchGunCover）
    //   置き場は update で本人の前（段の移りで本人が遠くへ移ったら、抱えていない束は本人の前へ置き直す）
    yield 1; F.dTaba = addTaba(rt, START.x - 2.5, START.z, 0, { rot: -Math.PI / 2 });
    patchGunCover(rt);
    F.dStage = -1;
    mk0.call(rt, 'dpin', () => { const p = this.pin(rt); return p ? { x: p.x, z: p.z } : null; }, () => this.pin(rt)?.label || '', { h: 3 });
    this.dGo(rt, 0);
    this.dSay(rt, 1.5, '山県昌景', '柵は三重。だが鉄砲は込めるのに間がある。撃ち終えた所へ駆け込め', 3.4);
    this.dSay(rt, 5.5, '赤備えの足軽頭', '先駆けの組、真田の寄せに付け！　竹束の後ろから大宮前の柵へ！', 3.2);
    this.dSay(rt, 9.5, '物見', '後ろの鳶ヶ巣山に火の手！　酒井の手に砦を焼かれた。退く道が塞がるぞ！', 3.8);   // 12/25 kaito2 K1612（K494 名場面）：鳶ヶ巣山の奇襲
  },
  dObj(rt, text) { const F = rt.flags; F._dObj = true; try { if (F.dObjText) rt.objDone('main'); rt.obj('main', text, 'main', true); F.dObjText = text; } finally { F._dObj = false; } },
  dSay(rt, at, who, text, d, shime) { rt.after(at, () => { if (rt.flags.dWon && !shime) return; rt.flags._dSay = true; try { rt.say(who, text, d); } finally { rt.flags._dSay = false; } }); },
  dBanner(rt, t, s) { rt.flags._dSay = true; try { rt.banner(t, s); } finally { rt.flags._dSay = false; } },
  dGo(rt, n) {
    const F = rt.flags;
    if (F.dWon || (F.dStage ?? -1) >= n) return;
    F.dStage = n; F.dK0 = rt.stats?.kills ?? 0; F.dSub = 0;
    this.dObj(rt, OBJ[n][0]);
    if (n === 1) {
      this.dBanner(rt, '真田信綱・昌輝、討死', '大宮前の柵は破れず');
      this.dSay(rt, 0.5, '山県昌景', '赤備え、口の無い所の柵を引き倒せ！　破れ目から押し込め！', 3.2);
      this.dSay(rt, 5, '土屋昌次', '土屋の手も続くぞ！　柵の杭を抜け！', 3);
    } else if (n === 2) {
      this.dBanner(rt, '山県昌景、討死', '内藤昌豊、柳田前の柵へ');
      this.dSay(rt, 0.5, '赤備えの侍', '山県様が撃たれた——！　お討死じゃ！', 3);
      this.dSay(rt, 4, '内藤昌豊', '真田も山県も討たれた。内藤の手、柳田前の柵を破れ！', 3.2);
      this.dSay(rt, 8, '物見', '土屋様、柵に取り付いたまま撃たれて、お討死！', 3.2);   // 12/25 kaito2 K1612（K494 名場面）：土屋昌次の討死
    } else if (n === 3) {
      this.dBanner(rt, '武田勢、崩れる', '馬場信春が殿に残る');
      this.dSay(rt, 0.5, '馬場信春', 'わしが殿じゃ。御屋形様を落とせ。若い者は生きて甲斐へ帰れ', 3.6);
      this.dSay(rt, 5, '赤備えの足軽頭', '退き口へ！　馬場様の殿に加われ！', 3);
    }
  },
  dWin(rt) {
    const F = rt.flags; if (F.dWon) return;
    F.dWon = true; F.ending = true;
    // K1497（kaito 12/06「本人がやらないと進まない」）：退き口の段で本人の討0（その前の段までに来なかった時は戦を通して討0）なら、時が来ても勝ちにしない
    //   （立つだけの本人が四十五秒で勝っていた）。?k1497d11=0 で前
    if (K1497D11 && (!RS30 || F.dStage !== 3 || F.dS3Seen) && (rt.stats?.kills || 0) - (F.dStage === 3 ? F.dK0 || 0 : 0) < 1) {
      F.dLost = true; rt.tracker.main = false;
      F._dObj = true; try { rt.objFail('main'); } finally { F._dObj = false; }
      const text = '持ち場で一人も討たず、味方の備が崩れた';
      rt.banner(text, '');
      rt.after(0.1, () => { if (!rt.over) rt.finish({ failureReason: text, scriptedEnd: true, flipOwn: true }, 6); });
      return;
    }
    F._dObj = true;
    try {
      rt.objDone('main'); rt.tracker.main = true;
      rt.award((t) => { t.main = true; }, '退き口で殿を支えた');
    } finally { F._dObj = false; }
    this.dBanner(rt, '設楽原 退き口を生き延びる', '山県・内藤・馬場ら名のある将の多くが討死した');
    this.dSay(rt, 1, '使番', '御屋形様は、無事に甲斐へ向かわれました', 3, true);
    this.dSay(rt, 4.5, '使番', '馬場様は御屋形様の旗が見えなくなるまで見届け、出沢の丘でお討死……', 4, true);   // 12/25 kaito2 K1612（K494 名場面）：馬場信春の最期（『信長公記』）。締めの台詞は dWon の後も出す
    this.dSay(rt, 9, '赤備えの足軽頭', '……生きて帰れ、か。馬場様の言葉、忘れぬ', 3.4, true);
    if (rt.player?.u) rt.player.u.invuln = true;
  },
  // 元の勝ち負け（織田・徳川の本人の物）は使わない。元の終わり（nfEnd：武田の退却・余韻）が来たら、本人が生きていれば勝ち
  win() {},
  lose() {},
  update(rt, dt) {
    base.update.call(this, rt, dt);
    const F = rt.flags;
    if (F.dWon || !rt.player?.u?.alive) return;
    if (F.dTaba) {
      const pu = rt.player.u, tb = F.dTaba;
      if (tb.carrier === 'player' && pu.mounted) { tb.carrier = null; tb.fixed = true; }   // 馬に乗れば束はその場に据える
      if (tb.carrier !== 'player' && Math.hypot(tb.x - pu.pos.x, tb.z - pu.pos.z) > 45) {
        const h = pu.heading ?? -Math.PI / 2;
        tb.x = pu.pos.x + Math.sin(h) * 2.5; tb.z = pu.pos.z + Math.cos(h) * 2.5; tb.rot = h; tb.fixed = false;
        placeTaba(rt, tb);
      }
      tickTabas(rt, dt);
      tabaInteractTick(rt, { allowPush: !pu.mounted, team: 0 });
    }
    this.dGo(rt, this.stageOf(rt));
    // 12/05 F24（一戦 4〜7 分・柳田前の段が 170〜190 秒と一番長い）：元の柳田前（土屋の底撃・内藤の崩れ・本人が柵の内の口を守る待ち）は織田の本人向けの締めを待つ。
    //   武田の本人には柳田前の寄せを百十秒で切り上げ、退き口（殿）へ移す。敵の強さ・数は変えない（?d11fast=0 で前）
    if (D11FAST && !RS30 && F.dStage === 2) { F.dS2T ??= rt.t; if (rt.t - F.dS2T > 110) this.dGo(rt, 3); }
    // RS0102-30：柳田前は百四十秒で元の戦の「崩れ」（内藤の崩れ→柵の守り手が虎口を出て追う）を本当に起こす。元の崩れは「元の本人の持ち場の二十五m 内に敵が八秒いない か 本人が二人討つ」を待つが、
    //   武田の本人が柵の前で戦っている間はどちらも満たせず、段が千三百秒まで替わらなかった（act bot 0814）。討ちの数えの元（kC0）を二つ下げて満たす。
    //   それでも崩れが来ない時（元の段取りが前の段で止まっている）だけ、二百十秒で今まで通り札だけ替える
    if (D11FAST && RS30 && (F.dStage === 2 || (F.dStage === 3 && (F.nf?.step ?? 0) < 4))) {
      F.dS2T ??= rt.t; const el2 = rt.t - F.dS2T;
      if (el2 > 140 && F.nf) F.nf.kC0 = (rt.stats?.kills ?? 0) - 2;
      if (el2 > 210) this.dGo(rt, 3);
    }
    { const L = OBJ[F.dStage], d = (rt.stats?.kills ?? 0) - (F.dK0 ?? 0); if (L && (F.dSub ?? 0) < L.length - 1 && d >= 4 * ((F.dSub ?? 0) + 1)) { F.dSub = (F.dSub ?? 0) + 1; this.dObj(rt, L[F.dSub]); } }
    if (F.ending && F.nf?.step >= 6) this.dWin(rt);
    // 12/05 F24（一戦 4〜7 分の決まり）：退き口の段は、元の織田編の後の段（鳶ヶ巣・信濃街道・余韻）が裏で済むまで待ち、379→609 秒と伸びていた。
    //   退き口の任務（追う織田・徳川の兵を四人討つ）を果たすか、殿を四十五秒支えたら、そこで勝ち（dWin）にし、六秒後に終わりの札へ。敵の強さ・数は変えない。?d11fast=0 で前
    if (RS30 && F.dStage === 3 && !F.dWon) {
      this.dOshiyose(rt);
      F.dS3T ??= rt.t;
      const d = (rt.stats?.kills ?? 0) - (F.dK0 ?? 0), el = rt.t - F.dS3T;
      // 追い手が本人の十五m 内へ一度でも届いたか（届かないまま時が来た時は「一人も討たず」の負けにしない＝dWin）
      if (!F.dS3Seen && (F._d30S || 0) <= rt.t) { F._d30S = rt.t + 0.5; const pu = rt.player.u; if (rt.army.nearestEnemy(pu, 15, (o) => !o.fleeing && !o.noTarget && !o.isStruct && !rt.army.wallBetween(pu.pos, -1, o.pos)) && (F._d30SN = (F._d30SN || 0) + 0.5) >= (RS30B ? 20 : 0.5)) F.dS3Seen = true; }   // 30b：届く敵が延べ二十秒 居て初めて「討たず」を問う
      if (d >= 10 || (el > 150 && d >= 3) || el > 210) { this.dWin(rt); if (!F.dLost) rt.after(6, () => { if (!rt.over) rt.finish({ scriptedEnd: true, outcomeReason: '「退き口で馬場信春の殿に加わり、追う織田・徳川を食い止めよ」を果たした' }); }); }
    } else if (D11FAST && F.dStage === 3 && !F.dWon) {
      F.dS3T ??= rt.t;
      const d = (rt.stats?.kills ?? 0) - (F.dK0 ?? 0);
      if (d >= 8 || rt.t - F.dS3T > (d >= 1 || !K1497D11 ? 45 : 120)) { this.dWin(rt); if (!F.dLost) rt.after(6, () => { if (!rt.over) rt.finish({ scriptedEnd: true, outcomeReason: '「退き口で馬場信春の殿に加わり、追う織田・徳川を食い止めよ」を果たした' }); }); }
    }
    this.fenceSurge(rt);
    this.h4Guns(rt);
    if (isTouch) this.kibaThin(rt, dt);
  },
  // RS0102-30：退き口の段、柵を出た追い手（元の戦の chaseOut＝柵を守っていた槍組・鉄砲組／chaseLords＝将の旗本と予備。新しく作らない）を馬場の殿へ押し寄せさせる。
  //   元の段取りは追い手を「元の本人の代わりの者の脇」や川の向こう岸に並べて止める。虎口を抜ける道順（path）の間は触らず、柵の外へ出た組だけを殿へ向け直す。
  //   元の段取りが半秒ごとに行き先を出し直すので、その後（同じコマ）で比べて違う時だけ書く（毎コマ new しない・組は二十ほど）
  dOshiyose(rt) {
    const F = rt.flags, R = F.rear;
    if (!R || !R.center || !R.count) return;
    const tick = (F._d30T || 0) <= rt.t; if (tick) F._d30T = rt.t + 0.5;
    const c = tick ? (F._d30C = R.center()) : F._d30C; if (!c) return;
    // RS0102-30b：寄せる先は、持ち場に居る本人の所（居なければ殿の隊の真ん中）。殿の隊の真ん中だけを指すと、印の所に立つ本人から四十m 離れた所で斬り合いが済み、
    //   本人は百九十秒 一人も届く敵が無いまま「討たず」で負けた（act bot 1021・段の間の一番近い敵 39〜49m）
    if (tick) { const pp = rt.player.u.pos, m = F._d30M || (F._d30M = { x: 0, z: 0 }), at = RS30B && Math.hypot(pp.x - REAR.x, pp.z - REAR.z) < 60; m.x = at ? pp.x : c.x; m.z = at ? pp.z : c.z; }   // 本人が退き口の印の六十m 内（持ち場）に居れば本人の所へ、離れていれば殿の隊へ
    const m = F._d30M || c;
    let i = 0;
    // RS0102-30b（?rs30b=0 で前）：三の柵の後ろに構える槍衆は二〜三人の小組で、元の戦の「全軍が柵を出る」（K808・四人以上の備）から漏れて柵の内に立ったままだった
    //   （退き口の始め 425 秒・殿に近い虎口のまわりに 柴田の槍衆 十組 二十一人）。殿に近い虎口のまわりの十二組までを、元の戦と同じ虎口回りの道で一組ずつ出し、殿へ寄せる。
    //   今居る兵だけ・新しく作らない。鉄砲衆は柵に残す（殿の前へ鉄砲を並べると本人が遠くから撃たれるだけになる）
    if (RS30B && !F._d30B && F.chaseOut) {
      const g0 = GATES.reduce((b, z) => (Math.abs(z - c.z) < Math.abs(b - c.z) ? z : b), GATES[0]), pt = rt.player.u.team;
      F._d30B = rt.army.groups.filter((q) => q.team !== pt && !q.routed && q.count && q.center && q.kind !== 'gun' && /槍衆$/.test(q.name || '') && !(F.chaseOut || []).includes(q))
        .map((q) => ({ q, c: q.center() })).filter((e) => e.c.x < FX + 1 && Math.abs(e.c.z - g0) < 170)
        .sort((a, b) => Math.abs(a.c.z - g0) - Math.abs(b.c.z - g0)).slice(0, 12).map((e) => e.q);
      F._d30B.forEach((q, k) => rt.after(2 + k * 1.2, () => {
        if (rt.over || F.dWon || !q.count || q.routed) return;
        q.stay = false; q.noRout = true; q.focus = null; q.noAI = false; q.speed = Math.max(q.speed || 3, 3.6);
        shPostRoad(rt, q, { x: FX + 6, z: g0 + 4.5 });
      }));
    }
    for (const L of [F.chaseOut, F.chaseLords, F._d30B]) for (const q of L || []) {
      if (!q || q.isPlayerSquad || q.routed || !q.count || !q.center) continue;
      i++;
      const o = q._d30 || (q._d30 = { x: 0, z: 0, out: false, near: false });
      if (RS30B && (q.speed || 0) < 5) q.speed = 5;   // 追い討ちは駆け足（柵の内の道から虎口を抜けて殿まで歩くと百秒かかり、着く頃に元の戦が殿の段を締めていた＝描かずの数え 495 秒に四十m 内 14 人・513 秒に締め）
      if (RS30B && q.kind === 'gun') continue;   // 鉄砲の組は元の戦の道（岸を渡って殿の手前で構える）のまま。殿の前へ詰めると本人が撃たれるだけになる（act bot 1021：段の間の傷 129 が全部 鉄砲）
      if (tick) { const qc = q.center(); o.out = qc.x > FX + (L === F._d30B ? 2 : 6) && q.order !== 'path'; o.near = Math.hypot(qc.x - m.x, qc.z - m.z) < 34; }
      if (!o.out) continue;
      if (o.near) {
        if (q.order !== 'attack' || q.dest) { q.order = 'attack'; q.focus = null; q.path = null; q.dest = null; q.onArrive = null; q.stay = false; q.noAI = false; q.roadColumn = false; q.formation = q.kind === 'gun' ? 'line' : 'yari'; q.seekRange = 60; q.aggro = 14; q.fire = true; q.holdFire = false; }
        continue;
      }
      o.x = m.x - 10; o.z = m.z + ((i % 7) - 3) * 6;
      if (q.order !== 'move' || q.dest !== o) { q.order = 'move'; q.dest = o; q.path = null; q.onArrive = null; q.focus = null; q.stay = false; q.roadColumn = false; q.speed = Math.max(q.speed || 3, RS30B ? 5 : 4.2); }
    }
  },
  // youken H4（kaito 12/03 夜「鉄砲が強すぎて味方が全員死ぬ。騎馬隊でグワーッと攻め、柵にたどり着く兵が少しはいて緊迫感を」）：
  //   描かずの数え（今の main・420秒）：武田の討死 弾476・刃11（四十対一）。弾一発42 で足軽（命30）は必ず一発で倒れていた。
  //   元は K644「百m 内の当たりは手足でも一発で倒す」で、当たり＝討死だった（当たりの強さ・散りを変えても減らない）。
  //   武田編だけ、織田・徳川の鉄砲の組は K644 の一発倒しを外し（頭の玉は倒れる・胴と手足は深手で二発目に倒れる）、兵への当たりを六割に。
  //   本人への傷は今のまま（dmgMultPlayer に元の倍を残す＝K743・K714 の「本人が撃たれる」は変えない）。兵の数・撃つ数・音と煙は同じ
  h4Guns(rt) {
    const F = rt.flags;
    if ((F._h4T || 0) > rt.t) return;
    F._h4T = rt.t + 1;
    for (const g of rt.army.groups) {
      if (g._h4 || g.team !== SH.oda || !g.units?.length) continue;
      let n = 0, gun = 0;
      for (const u of g.units) { n++; if (u.type === 'gun' && !u.sidearm) gun++; }
      if (gun * 2 < n) continue;
      g._h4 = true;
      const m = g.dmgMult ?? 1;
      if (g.dmgMultPlayer == null && !g.dmgMultPlayerMelee) g.dmgMultPlayer = m;
      g.dmgMult = m * 0.6;
      g.gunNoOneShot = true;   // army_ranged・army_combat の「百m 内は一発で倒す」（K644）を外す＝胴と手足の玉は深手・頭は倒れる
    }
  },
  // 11/30 stall_kick 係 Mac（K659 携帯の本物の兵の上限 250）：携帯の描かずの一秒ごとの数え（mem_budget 300 --mobile）で 110〜127秒 263〜273。
  //   本人から百〜四百m 先を駆ける武田の騎馬衆（逍遥軒・小幡など・keep の騎馬はどの間引きも外さない）が一波まるごと数に入っていた。
  //   携帯で生きた兵が250を越える間だけ、本人とカメラから百二十m 外の名の無い騎馬を一組六騎まで（遠い組から）。
  //   本人の近くの寄せ・柵の前の騎馬・将・旗は変えない。携帯は二十八m 先を遠景の束で描く。パソコンは変わらない
  kibaThin(rt, dt) {
    const F = rt.flags, A = rt.army;
    const nU = A.units.length;   // 騎馬の波が出たコマ（+15〜20）はすぐに見る
    if (nU > (F._d11KN || 0) + 8) F._d11KT = 0;
    F._d11KN = nU;
    if ((F._d11KT = (F._d11KT ?? 0.7) - dt) > 0) return;
    F._d11KT = 0.5;
    let over = -250; for (const u of A.units) if (u.alive && !u.gone && u.type !== 'porter') over++;
    if (over <= 0) return;
    const me = rt.player.u.pos, cam = rt.camera?.position, R = 120;
    const dd = (p) => Math.hypot(p.x - me.x, p.z - me.z);
    const far = (p) => dd(p) > R && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > R);
    const gs = [];
    for (const g of A.groups) {
      if (g.team !== SH.tak || g.isPlayerSquad || !g.units) continue;
      const rs = g.units.filter((u) => u.alive && !u.gone && u.mounted);
      if (rs.length <= 6) continue;
      const cut = rs.filter((u) => !u.name && !u.isPlayer && !u.isSub && !u.invuln && !u.mustLive && !u.stdHeld && !u.isStandard && u.type !== 'busho' && u.officer !== true && far(u.pos));
      if (cut.length) gs.push({ rs, cut: cut.sort((a, b) => dd(b.pos) - dd(a.pos)), d: dd(g.center ? g.center() : rs[0].pos) });
    }
    gs.sort((a, b) => b.d - a.d);
    for (const { rs, cut } of gs) {
      for (let k = 0; k < cut.length && over > 0 && rs.length - k > 6; k++) { try { A.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
      if (over <= 0) break;
    }
    // 11/30 クラウドか（K659 の残り 山 262〜265・110〜130秒）：携帯の一秒ごとの数えで越えの元は、二百八十〜三百五十m 先を駆ける
    //   小幡・内藤の波の徒歩の供（騎馬でないので上の間引きに掛からない・十二と十）。まだ越える時は、全員が本人とカメラから二百m 外の
    //   武田の組（寄せの波・駆ける備）を三人まで（遠い組から・名のある将・旗・本人の組は残す）。本人の近くと柵の前は同じ
    if (over <= 0) return;
    const far2 = (p) => dd(p) > 200 && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > 200);
    const gs2 = [];
    for (const g of A.groups) {
      if (g.team !== SH.tak || g.isPlayerSquad || g.routed || !g.units) continue;
      const us = g.units.filter((u) => u.alive && !u.gone);
      if (us.length <= 3 || !us.every((u) => far2(u.pos))) continue;
      const cut = us.filter((u) => !u.name && !u.isPlayer && !u.isSub && !u.invuln && !u.mustLive && !u.stdHeld && !u.isStandard && u.type !== 'busho' && u.officer !== true && !u.leader && !u.isLeader);
      if (cut.length) gs2.push({ us, cut: cut.sort((a, b) => (a.mounted ? 1 : 0) - (b.mounted ? 1 : 0)), d: dd(us[0].pos) });
    }
    gs2.sort((a, b) => b.d - a.d);
    for (const { us, cut } of gs2) {
      for (let k = 0; k < cut.length && over > 0 && us.length - k > 3; k++) { try { A.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
      if (over <= 0) break;
    }
    // 12/15 クラウドわ（重さ・か 10 UTC の【未】d11 の上限越え）：描かず iPhone 見なしの三十秒ごとの数えで 30〜90秒 生きた兵 261〜297（上限 250）・一コマの中央 17〜23ms。
    //   上の二つは騎馬と二百m 外の組しか外さず、百三十〜二百m の間で斬り合わず駆ける・待つ武田の徒歩が残っていた。
    //   なお越える時は、本人とカメラから百三十m 外で斬り合わず狙いも無い武田の名無しの兵を遠い順に（共通の pruneFar＝筋書きの組・据えた鉄砲・将の芯八人・供回りは外さない）。
    //   柵の内の織田・徳川と本人の近くは変えない・?k1215d11=0 で前
    if (over <= 0 || D11CAP3OFF) return;
    pruneFar(rt, rt.player.u, over, (u) => u.team === SH.tak && !u.group?.isPlayerSquad && !u.atk && !(u.target && u.target.alive) && !u.mustLive && !u.invuln && !u.stdHeld && !u.isStandard && (!cam || Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) > 130), 130);
  },
  // K713（kaito 11/26「なんで止まってるの」）：柵の前に着いて持ち場（hold）に立つ武田の備は、柵越しの敵に届かず突っ立っていた。
  //   三〜四秒半ごとに柵の際（一の柵の二m 先）へ押し寄せては八〜十m 先へ引き、また寄せる（柵の内の鉄砲がその度に撃つ）。
  //   兵は足さず、強さも変えない。動かすのは柵の外の持ち場の x だけ（柵の内へは入れない）
  fenceSurge(rt) {
    const F = rt.flags;
    if (F.pursuit || F.ending || (F._fsT || 0) > rt.t) return;
    F._fsT = rt.t + 0.5;
    for (const g of rt.army.groups) {
      if (g.team !== SH.tak || g.isPlayerSquad || g._kiba || g.routed || !g.count) continue;
      // 12/1 iMac JPjoy（K713 の残り・今の main の描かずの数え：54〜135秒に柵の前で五秒より長く動かない武田の兵 40〜66人）：
      //   織田編の shFenceKeep の①③を d11 にも。①寄せの道（path）で四秒動かない組は柵の四m 先で着いた事に
      //   ③柵の外で打って出る（attack）に替わっても届かず五秒動かない組は、柵の前の持ち場へ戻して寄せ引きに
      if (g.order === 'path' && g.onArrive && g.center) {
        const c = g.center();
        if (c.x < FX - 12 || c.x > FX + 30) { g._k713P = null; g._k713P0 = null; continue; }
        const o = g._k713P;
        g._k713P0 ??= rt.t;   // 柵の三十m 内へ入った時。寄せの道で兵がばらばらに揺れて真ん中が動いて見えても、十四秒で着いた事に
        if ((!o || Math.hypot(c.x - o.x, c.z - o.z) > 1.5) && rt.t - g._k713P0 < 14) { g._k713P = { x: c.x, z: c.z, t: rt.t }; continue; }
        if (rt.t - (g._k713P?.t ?? rt.t) < 4 && rt.t - g._k713P0 < 14) continue;
        const f = g.onArrive; g.onArrive = null; try { f(g); } catch (e) { /* そのまま */ }
        g.order = 'hold'; g.stay = true; g.anchor = { x: FX + 4, z: g.anchor?.z ?? c.z }; g.aggro = Math.max(g.aggro || 0, 12); g._k713P = null; g._k713At = null; g._k713Z = null;
        continue;
      }
      if (g.order === 'attack' && !g.focus && g.center) {
        const c = g.center();
        if (c.x < FX + 1 || c.x > FX + 16) { g._k713Q = null; continue; }
        const o = g._k713Q;
        if (!o || Math.hypot(c.x - o.x, c.z - o.z) > 1) { g._k713Q = { x: c.x, z: c.z, t: rt.t }; continue; }
        if (rt.t - o.t < 5) continue;
        g.order = 'hold'; g.stay = true; g.anchor = { x: Math.min(FX + 10, Math.max(FX + 2.2, c.x)), z: c.z }; g.aggro = Math.max(g.aggro || 0, 12); g._k713Q = null; g._k713At = null; g._k713Z = null;
      }
      if (g.order !== 'hold' || !g.anchor) continue;
      const ax = g.anchor.x;
      if (ax < FX + 1 || ax > FX + 16) continue;
      if (g._k713At == null) { g._k713At = rt.t + 1 + Math.random() * 2; g._k713In = false; continue; }
      if (rt.t < g._k713At) continue;
      g._k713In = true;
      // 持ち場に着いて止まった兵は army_think の _nearPin でその場に留まり、寄せ引きの持ち場が変わっても動かなかった＝外す。z も三m ほど振って押し合いをほどく
      // 12/04 クラウドか（youken H6 kaito「柵の前で交代して下がる兵がいるのは意味が分からない・柵の前では斬り込む」）：
      //   八〜十m 先へ引く寄せ引きを止め、柵の際（一の柵の一・八〜三m 先）に留めたまま z だけ振る。下がらず柵越しに突き込む（下の突き）
      const z0 = g._k713Z ?? (g._k713Z = g.anchor.z);
      g.anchor = { x: FX + 1.8 + Math.random() * 1.2, z: z0 + (Math.random() - 0.5) * 6 };
      g._k713At = rt.t + 3 + Math.random() * 1.5;
      for (const u of g.units) if (u.alive && !u.fleeing) { u.settled = false; u._nearPin = null; u._nearPinChk = null; u.aiT = Math.min(u.aiT ?? 0, 0.1 + Math.random() * 0.4); }
      // 12/04 iMac JPjoy（K713 の確かめ直し・_k713_probe 99〜140秒：大宮前の柵の際 x15〜17 に立つ真田・土屋の控えの備が「討たれず狙われず」のまま
      //   柵の内の鉄砲に撃たれず、五秒より長く同じ所に立つ兵が八〜十四人＝写真の所）：柵の際（一の柵から六m 内）に着いた控えの兵は、狙われ・討たれる身に戻す
      //   （kaito「撃たれて倒れる」）。兵は足さない・強さは変えない
      if (g._k467) for (const u of g.units) if (u.alive && u.pos.x - FX < 6 && (u.noTarget || u.invuln)) { u.noTarget = false; u.invuln = false; u.aimOk = false; }
    }
    // 12/1 iMac JPjoy（K713 の残り・kaito の写真 takeda_nagashino_tomaru.webp：柵の際で槍を立てて突っ立つ赤備えの足軽）：
    //   柵の際（一の柵から五m 内）に居て狙いの無い徒の兵（寄せの道・駆ける組は外す）は、柵へ向き直って槍を突き入れる（狙いの無い突き＝当たりは出ない・柵も壊さない）。
    //   半秒ごとに四割ほどの兵が振る。兵は足さず、強さ・柵の命は変えない
    const A = rt.army;
    if (!A?.startSwing) return;
    for (const g of A.groups) {
      if (g.team !== SH.tak || g.isPlayerSquad || g._kiba || g.routed || !g.units || g.order === 'path' || g.order === 'move') continue;
      for (const u of g.units) {
        if (!u.alive || u.gone || u.fleeing || u.mounted || u.horse || u.isPlayer || (u.target && !(u.target.pos && u.target.pos.x < FX - 0.2)) || u.swing || u.atk || u.bind || u.downed || u.stagger > 0) continue;
        const dx = u.pos.x - FX;
        if (dx < 0.3 || dx > 5 || Math.random() > 0.4 || (u._h6At || 0) > rt.t) continue;
        // 12/04 クラウドか（youken H6 kaito「柵に着いた武田兵は、柵の中の兵をもっと斬り殺すべき」）：
        //   槍の兵は、柵の内で穂先の届く織田・徳川の兵がいれば、その者へ向いて柵越しに本当に突く（長篠城の塀越しの突きと同じ overWall）。
        //   一人ごとに一・六〜二・六秒に一突き。届く者がいなければ前のとおり柵へ空突き
        let foe = null;
        if ((u.wpnKind || u.lookWeapon || u.weapon) === 'spear' && A.forNearIn) {
          const R = spearReach(u, 'thrust') + 0.25; let bd = R * R;
          A.forNearIn(u.pos.x, u.pos.z, R, R, (o) => {
            if (o.team === SH.tak || !o.alive || o.gone || o.isStruct || o.fleeing || o.downed || o.noTarget || o.type === 'dummy' || o.pos.x > FX - 0.2 || Math.abs(o.pos.y - u.pos.y) > 1.8) return;
            const d = (o.pos.x - u.pos.x) ** 2 + (o.pos.z - u.pos.z) ** 2;
            if (d < bd) { bd = d; foe = o; }
          });
        }
        u._h6At = rt.t + 1.6 + Math.random();
        u.heading = foe ? Math.atan2(foe.pos.x - u.pos.x, foe.pos.z - u.pos.z) : -Math.PI / 2 + (Math.random() - 0.5) * 0.4;
        try { A.startSwing(u, 'thrust', foe); if (foe && u.swing) u.swing.overWall = true; } catch (e) { /* そのまま */ }
      }
    }
  },
});

export default d11_shitaragahara;

// 12/16 大合戦の押し寄せ（kaito「数人殺しただけなのになんで引くの　プレイヤーは大合戦を楽しみたい」・oogassen.js・docs/status/big_battle_1216.md・?oog=0 で前）
bigPushOn(d11_shitaragahara, { when: byMission(/破れ目へ/), title: '大合戦', sub: '柵の破れ目へ、武田の本隊と織田・徳川の本隊がなだれ込む',
  names: ['佐久間信盛の手', '柴田勝家の手', '羽柴秀吉の手', '丹羽長秀の手', '大久保忠世の手', '本多忠勝の手', '滝川一益の手', '徳川家康の旗本'],
  say: [['山県昌景', '破れ目は開いた！　本隊を押し込め！', 3.2]] });
