// ======================================================================
// 武田編 7　三方ヶ原の戦い（元亀三年十二月二十二日・1572）（K563・docs/chapter_takeda.md）
// 作り：織田家編の三方ヶ原（b_mikatagahara.js・徳川方の本人）を丸ごと写し、側だけ入れ替える（番外 真田＝b_x15_sanada.js と同じ型。作り直さない）。
//   地形・布陣（魚鱗と鶴翼）・兵の数・赤備え・夕暮れ・浜松への道は元のまま。元の段の兵の動き（first＝先手の寄せ・crash＝赤備えと二の陣・retreat＝徳川の敗走）を時で呼ぶ。
//   元の筋は徳川の本人へ向けた物（平手の持ち場・家康を浜松へ帰す）なので、任務・行き先・褒美・本人へ向けた台詞は出さず、武田の側の任務を三つ立てる。
//   本人は武田の先手（小山田信茂の手）の足軽。①鶴翼の左の織田の援軍（平手の槍列）へ懸かる ②崩れた徳川を追い家康の本陣へ ③浜松へ退く家康を城の口まで追う。
//   勝ちは家康が浜松城へ逃げ込むまで追い詰めた時（史実：家康は浜松城へ逃げ帰り、武田は城を囲まず西へ去った）。家康は討たない（元の mustLive のまま）。
// 史料：『甲陽軍鑑』『三河物語』『信長公記』。布陣図は docs/fujin/mikatagahara.md（側を入れ替えただけ）。
// ======================================================================
import { bigPushOn, byMission } from './oogassen.js';   // 12/16 大合戦の押し寄せ
import { BATTLE_ASSETS } from './asset_manifest.js';
import { mikatagahara as base } from './b_mikatagahara.js';
import { enemyGroup } from './bhelp.js';
import { idMark, idRestore, Group } from './units_group.js';
import { vatPreLook } from './crowd_vat.js';
import { f21Mark, f21Restore } from './units.js';   // 12/25 F41 ?f41d07
import { takatoMemCap } from './takato/memcap.js';   // 11/29 K564 携帯で本物の兵を上限 250 の内へ（田野・高遠と同じ手）
import { loneGeneralTick } from './lone_general.js';   // K468（12/05 kaito2 毎時二）：単騎の敵将を自分の組の真ん中へ
import { isEn, addEn } from './i18n.js';
import { isTouch } from './touch.js';
import { FUJIN } from './fujin_layout.js';
// 12/05 F24（一戦 4〜7 分の決まり・描かずの通し 648 秒×3）：退き（150 秒の上限）・空城の門（着くまで 90＋75 秒）・犀ヶ崖（着くまで 90＋85 秒）・締め 18 秒の待ちが重なっていた。
//   待ちを 100・35＋35・35＋45・9 秒へ詰める（敵の強さ・数・段の順は変えない）。?d07fast=0 で前
const D07FAST = typeof location === 'undefined' || !/[?&]d07fast=0/.test(location.search);
// 11/30 iMac stall_kick 係（K659）：携帯の描かずの五秒ごとの数えで開戦〜四十五秒が本物の兵 251〜267（上限 250 越え）。
//   徳川方の近い備（後備えの四人の塊）が上限＋十二まで立つため、真田丸と同じく携帯だけ布陣の表の空きを −18 に。パソコンは変えない
if (isTouch && FUJIN.d07_mikatagahara) FUJIN.d07_mikatagahara.tRoom = -28;
if (isEn()) import('./i18n_en_takeda.js').then((m) => addEn(m.default)).catch(() => {});   // K516 英語の時だけ武田編の字の表を読む

BATTLE_ASSETS.d07_mikatagahara = BATTLE_ASSETS.mikatagahara;

// 元の戦の座標（b_mikatagahara.js と同じ値）
const LINE_Z = -260 / 16;
const HIRATE_POST = { x: 260 / 16 + 3, z: LINE_Z + 4 };
const HAMA = { x: 0, z: 2800 / 16 };
const START = { x: HIRATE_POST.x - 4, z: LINE_Z - 46 };   // 武田の先手（小山田の手）の後ろ
// K652②（11/25 Sanae・10分に）：家康を浜松へ追った後の二つの段（『三河物語』・『浜松御在城記』）。
//   ④空城の計：家康は城の門を開け、篝火を焚かせた。追って来た山県昌景は罠を疑い、門の前で打って出る城兵と当たって退いた
//   ⑤犀ヶ崖：その夜、大久保忠世・天野康景らが犀ヶ崖の武田の陣へ鉄砲を撃ち込み、崖へ落ちる者が出た。本人は崖の上の陣で夜討ちを受ける
const GATE = { x: HAMA.x, z: HAMA.z - 30 };   // 浜松城の門の前
const SAIGA = { x: HAMA.x - 24, z: HAMA.z - 70 };   // 犀ヶ崖の武田の陣（浜松城の北）
const MARCH_Z = 14, MARCH_SECS = 10.5;   // K722② 行軍から陣形へ：持ち場の南 14m から北へ十秒半歩き、「止まれ」（8秒）の直後に止まって向き直る
const TAKEDA = { armor: 0x2b2b30, lace: 0x8a2a22, flag: 'takeda' };
const TAKEDA_SIDE = new Set(['takeda', 'akazonae']), TOKU_SIDE = new Set(['tokugawa', 'oda']);
const alive = (g) => g && !g.routed && g.count > 0;
const TOKU_NAME = /^(徳川|織田|平手|佐久間|水野|酒井|本多|榊原|石川|松平|小笠原|大久保|鳥居|家康|夏目|殿を逃がす)/;
const TAKEDA_NAME = /^(武田|山県|小山田|馬場|内藤|勝頼|小幡|穴山|信玄|赤備え|高坂)/;
// 武田の側の声だけを通す（元の戦の徳川方の本人へ向けた声は出さない）
const TAKEDA_VOICE = /^(武田|小山田|山県|馬場|内藤|高坂|勝頼|穴山|甘利|武田の|足軽頭|物見)/;

const D = Object.defineProperties({}, Object.getOwnPropertyDescriptors(base));
for (const k of ['resumeSteps', 'resumeAt', 'botStat', 'botEvacuating', 'marchIn', 'missions', 'missionOf', 'missionHeading', 'missionPin',
  'commanderTarget', 'missionSignTarget', 'namedGuideTarget', 'guideMarker', 'travelGuideLabel', 'waitTravelLabel', 'guardTravelLabel', 'waitOrderLabel',
  'waitActionText', 'taskDetail', 'taskLabel', 'retreatTaskLabel', 'lethal', 'civilianCrowd', 'timeslip', 'softOpen', 'noLeaderFollow']) delete D[k];

const d07_mikatagahara = Object.assign(D, {
  key: 'd07_mikatagahara',
  sideFlip: true,
  spawn: { x: START.x, z: START.z, heading: 0 },   // 南（+z）の徳川の鶴翼を向く
  // K722②（11/27 クラウドし）：①台地を進む。前は全戦共通の進軍（marchAuto）が北の後ろから南の徳川へ向けて道を引き、列が敵へ歩いて「止まれ・向きを変え」と合わなかった。
  //   武田は台地を北西（祝田の坂）へ進み、後ろ（南）から徳川が追って来た（『三河物語』）。列は南東から北西へ徳川に背を向けて歩き、「止まれ」の頃に着いて南へ向き直る
  marchIn: { road: [[START.x + 20, START.z + 16], [START.x + 8, START.z + 6], [START.x, START.z]], name: '武田の先手の列', speed: 2.2, facing: 0, behind: 6,
    column: [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 20 }] },
  // 両軍（武田方 二万七千・徳川織田方 一万一千）
  force: (rt) => ({ a: Math.max(0, 27000 - (rt.flags.ak || 0) * 30), a0: 27000, b: Math.max(0, 11000 - (rt.flags.ek || 0) * 25), b0: 11000 }),
  sides: { a: { name: '武田方', mon: 'takeda', faction: 'takeda' }, b: { name: '徳川・織田方', mon: 'tokugawa', faction: 'tokugawa' } },
  taisho: { a: null, b: { name: '徳川家康', def: true } },
  // 12/07 クラウドり K781（kaito「布陣図を変えるだけでなく実際の戦も変える」）：左右の翼（sayu_army.js）の武田は、鶴翼へ寄せた小山田・山県・内藤・小幡・馬場・勝頼を先に。
  //   穴山・武田信豊は後備で斬り合わなかった家なので二線に立つだけ（布陣図 fujin_sat_takeda.py d07・本編 b_mikatagahara.js と同じ。?k781sayu=0 で前）
  sayu: {
    first: /小山田|山県|内藤|小幡|馬場|勝頼/,
    still: (name) => /穴山|信豊/.test(name),
  },
  survives: [...(base.survives || []), '徳川家康'],
  introText: '武田の魚鱗が三方ヶ原の坂を下る。先手の槍で徳川の鶴翼に懸かり、浜松へ逃げる家康を追え。',
  introLords: ['武田信玄', '徳川家康'],
  introYou: false,
  introPeople: [],
  introFujin: (base.introFujin || []).map((e) => ({ ...e, team: 1 - (e.team || 0) })),
  victoryCaption: '徳川家康、浜松城へ逃げ込む',
  nameTagVisible: () => true,
  goalSignOff: () => false,
  goalSignTarget: (rt) => d07_mikatagahara.pin(rt),
  missionSignTarget: (rt) => d07_mikatagahara.pin(rt),
  missionPinCaption: '',
  missionDetail: () => '',
  missionStatus: () => '',

  pin(rt) {
    const F = rt.flags; if (F.ending) return null;
    const ie = F.campA?.general;
    if ((F.dStage || 0) >= 5) return { x: SAIGA.x, z: SAIGA.z, label: '犀ヶ崖' };
    if ((F.dStage || 0) >= 4) return { x: GATE.x, z: GATE.z, label: '浜松城の門' };
    if ((F.dStage || 0) >= 3 && ie?.alive) return { x: ie.pos.x, z: ie.pos.z, label: '徳川家康' };
    if ((F.dStage || 0) >= 2) return ie?.alive ? { x: ie.pos.x, z: ie.pos.z, label: '家康の本陣' } : null;
    return { x: HIRATE_POST.x, z: HIRATE_POST.z, label: '鶴翼の左の槍列' };
  },

  *setup(rt) {   // K626：元の戦の段分けの setup を yield* で回す
    const army = rt.army, add0 = army.addGroup;
    // 側の入れ替え：本人の隊と本人の組のほかは、武田（赤備えも）を味方（0）・徳川と織田を敵（1）に
    army.addGroup = function (o) {
      if (o && o.name !== 'player' && o.order !== 'follow' && !o.isPlayerSquad) {
        // 名で先に決める（共通の味方の塊の部品は家を sides.a＝武田にするので、徳川の後備えの塊が武田に入っていた）
        const nm = o.name || '';
        const t = TOKU_NAME.test(nm) ? 1 : TAKEDA_NAME.test(nm) ? 0 : TAKEDA_SIDE.has(o.faction) ? 0 : TOKU_SIDE.has(o.faction) ? 1 : (o.team === 1 ? 0 : 1);
        if (t === 1 && TAKEDA_SIDE.has(o.faction)) o = { ...o, faction: 'tokugawa' };
        o = { ...o, team: t };
      }
      return add0.call(this, o);
    };
    yield 1; rt.cleanupTasks?.add(() => { army.addGroup = add0; });
    // 元の筋の徳川の本人へ向けた任務・行き先・褒美・台詞は出さない（任務はこの戦の三つ）
    const obj0 = rt.obj, mk0 = rt.marker, aw0 = rt.award, say0 = rt.say, ban0 = rt.banner;
    const OURS = new Set(['徳川の鶴翼の左へ懸かれ', '崩れた徳川を追い、家康の本陣へ', '浜松へ逃げる家康を追え', '浜松城の門の前へ寄せ、打って出る城兵を押し返す', '犀ヶ崖の陣で、徳川の夜討ちを凌ぐ']);
    rt.obj = (id, t, ...r) => (OURS.has(t) ? obj0.call(rt, id, t, ...r) : undefined);
    rt.objDone = ((f) => (id, ...r) => (id === 'main' && rt.flags._dObj ? f.call(rt, id, ...r) : undefined))(rt.objDone);
    yield 1; rt.objFail = ((f) => (id, ...r) => (id === 'main' && rt.flags._dObj ? f.call(rt, id, ...r) : undefined))(rt.objFail);
    rt.marker = (id, ...r) => (id === 'dpin' ? mk0.call(rt, id, ...r) : undefined);
    rt.award = (f, label, ...r) => (rt.flags._dObj ? aw0.call(rt, f, label, ...r) : undefined);
    rt.say = (who, text, ...r) => (rt.flags._dSay || TAKEDA_VOICE.test(who || '') ? say0.call(rt, who, text, ...r) : undefined);
    rt.banner = (t, s, ...r) => (rt.flags._dSay ? ban0.call(rt, t, s, ...r) : undefined);
    // 本人の組も武田の具足・花菱の旗
    const sp0 = army.spawn;
    army.spawn = function (g, list, ...r) { if (g?.isPlayerSquad && Array.isArray(list)) list = list.map((e) => ({ ...e, o: { ...(e.o || {}), armor: TAKEDA.armor, lace: TAKEDA.lace, flag: TAKEDA.flag } })); return sp0.call(this, g, list, ...r); };
    yield 1; rt.cleanupTasks?.add(() => { army.spawn = sp0; });
    { const r = base.setup.call(this, rt); if (r && typeof r.next === 'function') yield* r; }   // K626：元の戦の setup は段に分けてある（function*）
    const F = rt.flags;
    // 鶴翼（徳川・F.bA）と魚鱗（武田・F.bT）の部隊（遠景の大軍と、近づくと本物になる仕組み）の側も入れ替える。
    //   元の戦では徳川が本人の側で、近づいても本物にならない（味方の遠景）＝側を入れ替えると敵の本物が十数人しかいなかった（描かずの通し 11/21）
    for (const list of [F.bA, F.bT]) for (const b of Object.values(list || {})) {
      if (!b || typeof b !== 'object') continue;
      b.team = b.team === 1 ? 0 : 1;
      if (b.light?.army) b.light.army.team = b.team;
    }
    if (rt.player?.u) rt.player.u.faction = 'takeda';
    F.dStage = 0; F.dT0 = rt.t;
    yield 1; this.dObj(rt, '徳川の鶴翼の左へ懸かれ');
    mk0.call(rt, 'dpin', () => { const p = this.pin(rt); return p ? { x: p.x, z: p.z } : null; }, () => this.pin(rt)?.label || '', { h: 3 });
    // K722②（11/27 クラウドし）：見せ場「行軍中だった武田軍がほぼ一斉に止まり、戦闘の陣形へ変わる」。前は台詞だけで、魚鱗は始めから組まれて立っていた。
    //   ①台地を進む：武田の各備（遠景の大軍と本物の芯）を持ち場の南 MARCH_Z m に置き、徳川に背を向けて北へ歩かせる（advance の back＝向きを返して歩く）
    //   ②後ろに徳川 ③④「止まれ」で持ち場に着いて止まり、南の徳川へ向き直る。新しい兵は出さない（重さ同じ）。先手の寄せ（first）は向き直りの後
    this.dMarch(rt);
    yield 1; this.dSay(rt, 1.5, '物見', '後ろに徳川の旗！　浜松から追って来たぞ！', 3);
    // 元の段の兵の動きを時で呼ぶ（①先手の寄せ ②赤備えと二の陣・徳川の崩れ ③徳川の敗走）
    rt.after(8, () => this.dStage(rt, 1));
  },
  // 11/21 cloud-10（司令塔「本人の討ち取り5以上」）：段の始めに、本人の十八歩前へ徳川の組頭の小組（討てる名のある組頭一人と足軽）を出し、本人へ打ちかからせる。
  //   元の大軍は味方の武田が先に討ち切り、本人の前に相手が残らなかった（K582 の表 d07 討6）。数を足すのは本人の前の一組だけ・敵の強さは変えない
  headGroup(rt, name) {
    const P = rt.player?.u; if (!P?.alive || rt.flags.ending) return;
    const h = P.heading || 0, x = P.pos.x + Math.sin(h) * 18, z = P.pos.z + Math.cos(h) * 18;
    try {
      const g = enemyGroup(rt, { faction: 'tokugawa', name: name + 'の手', anchor: { x, z }, facing: h + Math.PI, width: 6, aggro: 16, seekRange: 22, order: 'attack', fullStrength: true, fixed: true },   // fixed：見えない所へずらさず本人の前に置く
        [{ type: 'samurai', n: 1, o: { name, flag: 'tokugawa', armor: 0x2a2622 } }, { type: 'samurai', n: 1, o: { flag: 'tokugawa', armor: 0x2a2622 } }, { type: 'ashigaru', n: 8, o: { flag: 'tokugawa', armor: 0x2a2622 } }]);
      if (g) { g.team = 1; for (const u of g.units) { u.team = 1; u.target = P; } }
    } catch (e) { console.warn('d07 組頭', e); }
  },
  dMarch(rt) {
    const F = rt.flags, secs = MARCH_SECS;
    for (const [id, b] of Object.entries(F.bT || {})) {
      if (!b || typeof b !== 'object' || id === 'shingen' || b.routedL) continue;
      const f = b.facing || 0, dx = Math.sin(f) * MARCH_Z, dz = Math.cos(f) * MARCH_Z;
      try {
        const L = b.light, A = L?.army;
        if (A?.off && typeof L.advance === 'function' && !A.tw) { A.off.x += dx; A.off.z += dz; L.advance(-MARCH_Z, secs); }   // 持ち場の南から北へ、背を向けて歩く
        const g = b._mkCore && b.real;
        if (g?.count && !g.routed) {
          const W = rt.world;
          for (const u of g.units) { if (!u.alive) continue; u.pos.x += dx; u.pos.z += dz; u.pos.y = W.heightAt(u.pos.x, u.pos.z); u.heading = f + Math.PI; }
          const home = { x: g.anchor.x, z: g.anchor.z };
          g.order = 'move'; g.dest = home; g.speed = MARCH_Z / secs; g.onArrive = (q) => { q.order = 'hold'; q.facing = f; };
        }
      } catch (e) { console.warn('d07 行軍', id, e); }
    }
  },
  dObj(rt, text) { const F = rt.flags; F._dObj = true; try { if (F.dObjText) rt.objDone('main'); rt.obj('main', text, 'main', true); F.dObjText = text; } finally { F._dObj = false; } },
  dSay(rt, at, who, text, d, shime) { rt.after(at, () => { if (rt.flags.ending && !shime) return; rt.flags._dSay = true; try { rt.say(who, text, d); } finally { rt.flags._dSay = false; } }); },
  dBanner(rt, t, s) { rt.flags._dSay = true; try { rt.banner(t, s); } finally { rt.flags._dSay = false; } },
  dStage(rt, n) {
    const F = rt.flags;
    if (F.ending || F.dStage >= n) return;
    F.dStage = n;
    const run = (f) => { try { f(); } catch (e) { console.warn('d07 段', n, e); } };
    if (n === 1) {
      rt.after(6, () => { if (!rt.flags.ending) run(() => base.first.call(this, rt)); });   // 向き直ってから先手が寄せる
      rt.after(70, () => this.dStage(rt, 2));
      this.dSay(rt, 0.3, '武田信玄', '全軍、止まれ！　台地の上で向きを変え、魚鱗に組め！', 3.4);
      this.dSay(rt, 4.5, '物見', '行軍の列が一斉に止まり、陣の形になった！　徳川が追って来る！', 3.2);
      this.dSay(rt, 7.5, '小山田信茂', '先手、坂を下れ！　徳川の鶴翼を一揉みに揉み潰せ！', 3);
      this.dSay(rt, 11, '武田の足軽頭', '小山田の石投げの者が先じゃ。礫で徳川を誘い出せ！', 3);   // 12/25 kaito2 K1612（K494 名場面）：石礫で戦が始まる（『信長公記』）
      rt.after(12, () => this.headGroup(rt, '酒井の組頭')); rt.after(40, () => this.headGroup(rt, '石川の組頭'));
    }
    if (n === 2) {
      run(() => base.crash.call(this, rt));
      this.dObj(rt, '崩れた徳川を追い、家康の本陣へ');
      this.dBanner(rt, '赤備え', '山県の赤備え、徳川の右へ駆け入る');
      this.dSay(rt, 1, '山県昌景', '赤備え、続け！　鶴翼の腹を食い破れ！', 3);
      rt.after(80, () => this.dStage(rt, 3));
      rt.after(6, () => this.headGroup(rt, '本多の組頭')); rt.after(40, () => this.headGroup(rt, '榊原の組頭'));
    }
    if (n === 4 || n === 5) {
      F.dStageT = rt.t; F.dArrive = 0;
      this.dObj(rt, n === 4 ? '浜松城の門の前へ寄せ、打って出る城兵を押し返す' : '犀ヶ崖の陣で、徳川の夜討ちを凌ぐ');
      if (n === 4) this.dSay(rt, 1, '武田の足軽頭', '家康は城へ逃げ込んだ。門の前まで寄せよ！', 3);
      else this.dSay(rt, 1, '山県昌景', '城は攻めぬ。今宵は犀ヶ崖に陣を取る', 3);
    }
    if (n === 3) {
      run(() => base.retreat.call(this, rt));
      this.dObj(rt, '浜松へ逃げる家康を追え');
      this.dBanner(rt, '徳川の敗走', '家康、浜松城へ逃げる');
      this.dSay(rt, 1, '武田の足軽頭', '徳川が崩れたぞ！　家康の馬印を追え、浜松まで追い落とせ！', 3.2);
      this.dSay(rt, 5, '物見', '織田の加勢の平手汎秀、討死！　殿に残った本多忠真も討ち取った！', 3.6);   // 12/25 kaito2 K1612（K494 名場面）：平手汎秀・本多忠真の討死
      F.dRetreatT = rt.t;
      rt.after(8, () => this.headGroup(rt, '鳥居の組頭'));
      // K652⑥（逸話の段）：家康の身代わりに夏目吉信が「我こそは家康」と名乗って懸かって来た（『三河物語』）。本人の前へ夏目の手を出す
      rt.after(30, () => {
        if (rt.flags.ending) return;
        this.headGroup(rt, '夏目吉信');
        this.dSay(rt, 0.4, '夏目吉信', '我こそは徳川三河守家康なり！　討てるものなら討ってみよ！', 3.4);
        this.dSay(rt, 4.2, '武田の足軽頭', '家康じゃと？　……馬印は浜松へ逃げておる、身代わりじゃ！　構わず討て！', 3.4);
      });
    }
  },
  dArrived(rt) {
    const F = rt.flags;
    if (F.dStage === 4) {
      this.dBanner(rt, '空城の計', '浜松城の門は開き、篝火が焚かれている');
      this.dSay(rt, 0.5, '山県昌景', '門を開けたままじゃと……？　罠かもしれぬ。うかつに入るな', 3.4);
      rt.after(4, () => this.headGroup(rt, '鳥居元忠'));
      rt.after(30, () => { this.headGroup(rt, '大久保忠佐'); this.dSay(rt, 0.4, '武田の足軽頭', '門の内から打って出たぞ！　押し返せ！', 3); });
      rt.after(56, () => { this.headGroup(rt, '酒井の太鼓の組頭'); this.dSay(rt, 0.4, '物見', '城の櫓で太鼓が鳴っておる！　城兵が勢いづいた！', 3.2); });
    } else {
      this.dBanner(rt, '犀ヶ崖', '夜、崖の上の陣に徳川の夜討ち');
      this.dSay(rt, 0.5, '武田の足軽頭', '崖の向こうから鉄砲じゃ！　崖の縁へ寄るな、落ちるぞ！', 3.4);
      rt.after(4, () => this.headGroup(rt, '大久保忠世'));
      rt.after(32, () => { this.headGroup(rt, '天野康景'); this.dSay(rt, 0.4, '物見', '布の橋を渡って来る！　崖の脇から斬り込みじゃ！', 3.2); });
      rt.after(60, () => { this.headGroup(rt, '大久保の鉄砲の組頭'); this.dSay(rt, 0.4, '馬場信春', '陣を崖から下げよ！　崩れるな！', 3); });
    }
  },
  // 元の勝ち（本人と家康が浜松城へ入った）・負け（本人の退く道が断たれた）は徳川の本人の物なので使わない
  win() {},
  lose() {},
  update(rt, dt) {
    base.update.call(this, rt, dt);
    if (!rt.over && rt.player?.u?.alive) loneGeneralTick(rt, { noJoin: true });   // K468（12/05 kaito2 毎時二）：酒井忠次が組より前へ一人で出ていた（単騎の延べ 30/300秒）
    const F = rt.flags;
    // 11/29 クラウドか（K564・iPhone 高）：--mobile の描かずの数えで開戦十五〜七十五秒が本物の兵 253〜265（携帯の上限 250 越え）。
    //   本陣の後ろ（z−146・−162）で持ち場に待つ武田の後備え・脇の備え（一組十人）の名の無い徒の兵を、本人から遠い・カメラの後ろの組から外す。
    //   徳川方・名のある将・旗・斬り合い・本人の組は減らさない。記憶の量を返す端末はその予算・パソコンは今まで通り
    try { takatoMemCap(rt, dt, { cap: 250, loFar: 90, skip: (g) => g.team !== 0 || (/先手/.test(g.name || '') && g !== rt.flags.marchG) }); } catch (e) { /* そのまま */ }
    if (F.ending || F.dStage < 3 || F.dWon) return;
    if (F.dStage >= 4) {   // K652②：④空城の計・⑤犀ヶ崖は、本人が場へ着いてから時で進める（遅れても段を飛ばさない）
      const P = rt.player?.u?.pos, at = F.dStage === 4 ? GATE : SAIGA;
      if (P && !F.dArrive && Math.hypot(P.x - at.x, P.z - at.z) < 22) { F.dArrive = rt.t; this.dArrived(rt); }
      if (!F.dArrive && rt.t - F.dStageT > (D07FAST ? 35 : 90)) { F.dArrive = rt.t; this.dArrived(rt); }
      if (F.dArrive && rt.t - F.dArrive > (F.dStage === 4 ? (D07FAST ? 35 : 75) : (D07FAST ? 45 : 85))) { if (F.dStage === 4) this.dStage(rt, 5); else this.dWin(rt); }
      return;
    }
    // 勝ち：家康が浜松城の口へ逃げ込んだ（追い詰めた）。家康が見つからない・道で止まった時は、退きの段から百五十秒で締める
    const ie = F.campA?.general;
    const inCastle = ie?.alive && Math.abs(ie.pos.x - HAMA.x) < 26 && ie.pos.z > HAMA.z - 14;
    if (inCastle || rt.t - F.dRetreatT > (D07FAST ? 100 : 150)) this.dStage(rt, 4);
  },
  dWin(rt) {
    const F = rt.flags; if (F.dWon) return;
    F.dWon = true; F.ending = true;
    F._dObj = true;
    try {
      rt.objDone('main'); rt.tracker.main = true;
      rt.award((t) => { t.main = true; }, '徳川を浜松城へ追い落とした');
    } finally { F._dObj = false; }
    this.dBanner(rt, '三方ヶ原', '武田軍 大勝　徳川家康、浜松城へ逃げ込む');
    this.dSay(rt, 1, '武田信玄', '城は攻めぬ。家康の肝は十分に冷えたであろう。西へ向かうぞ', 4, true);
    this.dSay(rt, 5.5, '馬場信春', '三河の者は、こちらを向いた者はうつ伏せ、浜松を向いた者は仰向け。一人も背を見せておりませぬ', 4.6, true);   // 12/25 kaito2 K1612（K494 名場面）：馬場の評（『甲陽軍鑑』）。締めの台詞は ending の後も出す
    rt.player.u.invuln = true;
    rt.finish({ scriptedEnd: true }, D07FAST ? 9 : 18);   // 締めの台詞を聞く間をとって締める（light_battle.js と同じ scriptedEnd）
  },
  // 本人の組の者に討たれた徳川の名のある将は、元の戦と同じく手負いで退く（史実で生きた将を討たない）
  onKill(rt, v, k) { return base.onKill?.call(this, rt, v, k); },
});

export { d07_mikatagahara };
export default d07_mikatagahara;

// 12/18 クラウド F20（K365 重さ・d07 の一コマ）：78秒の段（base.crash）で、山県昌景（名のある侍・馬上・赤備えの具足）の形を出る一コマで組んでいた
//   （描くままの iPhone 見なしで A.addUnit 36.6ms・描かずで 15ms＝その一コマの一番）。共通の口 def.namedLater（army_reserve.js warmNamedLater・
//   支度の札の間に同じ姿の鍵で軽い形を作り置き、出る時に渡す＝姉川・道明寺・越前と同じ手）に、出る時と同じ指定（depthLook→dress の AKA・hat・horse）を書く。
//   姿の鍵（team|type|look の全部）が出る時と一つでも違えば作り置きは使わず今まで通り組む＝出る形は必ず同じ。数・並び・強さ・出る刻は変えない。
//   夏目吉信・鳥居元忠は出る時の姿が戦の途中で替わり（夕暮れの具足の色）鍵が合わないので入れない。?f20yama=1 で入（既定は切）
if (typeof location !== 'undefined' && /[?&]f20yama=1(&|$)/.test(location.search)) {
  d07_mikatagahara.namedLater = [{ type: 'samurai', team: 0, faction: 'akazonae', o: { flag: 'akazonae', horse: true, name: '山県昌景', hat: 'kabuto_m' } }];
}
// 12/19 クラウド F11（重さ d07・描かず 600 秒で army.addUnit を包んで量った）：本人の前に出す徳川の組頭（headGroup）の名のある侍を出る一コマで組んでいた
//   （夏目吉信 34ms・鳥居元忠 21・大久保忠佐 20・大久保忠世 18・天野康景 18・酒井の組頭 19・山県昌景 29）。共通の作り置き（def.namedLater）に出る時と同じ指定
//   （headGroup の enemyGroup：faction tokugawa・flag・armor）を書き、作り置きの上限を六人に（鳥居元忠は試しで鍵が合わず効かなかったので外した）。姿の鍵が一つでも違う将（夕暮れで具足の色が替わる将など）は
//   作り置きを使わず今まで通り組む＝出る形は同じ。数・並び・強さ・出る刻は変えない。?f11d07nl=1 で入（既定は切・?f20yama と別）
if (typeof location !== 'undefined' && /[?&]f11d07nl=1(&|$)/.test(location.search)) {
  d07_mikatagahara.namedLater = [{ type: 'samurai', team: 0, faction: 'akazonae', o: { flag: 'akazonae', horse: true, name: '山県昌景', hat: 'kabuto_m' } },
    ...['酒井の組頭', '夏目吉信', '大久保忠佐', '大久保忠世', '天野康景'].map((name) => ({ type: 'samurai', team: 1, faction: 'tokugawa', o: { name, flag: 'tokugawa', armor: 0x2a2622 } }))];
  d07_mikatagahara.namedKeepMax = 6;
}
// 12/19 クラウド F20（司令塔の振り）：鳥居元忠（297秒前後・headGroup）も ?f11d07nl の作り置きに足す。出る時は具足の色が替わり鍵は合わないが、同じ指定で支度に一度作ると
//   形の置き場が温まり、出る一コマの組みが 19.2／22.3ms → 1.0／0.8ms（描くまま・同じ種・F11 だけと比べ二回ずつ）。出る形は今まで通り組む＝同じ。支度 +10〜26ms。
//   ?f11d07nl=1&f20torii=1 で入（既定は切）
if (typeof location !== 'undefined' && /[?&]f11d07nl=1(&|$)/.test(location.search) && /[?&]f20torii=1(&|$)/.test(location.search)) {
  d07_mikatagahara.namedLater = [...d07_mikatagahara.namedLater, { type: 'samurai', team: 1, faction: 'tokugawa', o: { name: '鳥居元忠', flag: 'tokugawa', armor: 0x2a2622 } }];
  d07_mikatagahara.namedKeepMax = 7;
}

// 12/16 大合戦の押し寄せ（kaito「数人殺しただけなのになんで引くの　プレイヤーは大合戦を楽しみたい」・oogassen.js・docs/status/big_battle_1216.md・?oog=0 で前）
bigPushOn(d07_mikatagahara, { when: byMission(/鶴翼の左へ懸かれ/), title: '大合戦', sub: '武田二万七千が、徳川・織田の鶴翼へ総がかり',
  names: ['平手汎秀の手', '佐久間信盛の手', '滝川一益の手', '酒井忠次の手', '本多忠勝の手', '石川数正の手', '榊原康政の手', '徳川家康の旗本'],
  say: [['小山田信茂', '総がかりじゃ！　鶴翼を正面から破れ！', 3.2]] });

// 12/25 F41（K727 重さ・d07 の 78 秒・?f41d07=1・既定は切）：78 秒の段（base.crash）で出る赤備えの騎馬・侍・足軽の束の姿（crowd_vat.js lookOf→k697VatGeo）を
//   その一コマで初めて組んでいた（CPU の記録で 12〜13ms・その一コマの中で一番大きい一つ）。支度の札の裏（battle.js warmStep の def.f41Pre）で、同じ指定（家 akazonae・旗 akazonae・crash の組と同じ数＝騎馬4・侍7・足軽10。姿の形〔具足・体・旗〕の置き場も温まる）の
//   見本を作り、束の姿だけ先に組んで捨てる（bhelp.js prewarmLooks＝設楽原・今福と同じ口）。見本を作る間は乱数と兵の番号を別にして戻す＝戦の流れ・兵の姿・数・出る刻は同じ
// 12/25 司令塔の決め：見本は戦の乱数の引き方が変わる（開戦 0.1 秒の 444 回）ので ?f41d07=2 に分ける（=1 は馬の作り置きだけ）。F73 の乱数を分ける道具で照らし直すまで束へ入れない
if (typeof location !== 'undefined' && /[?&]f41d07=2(&|$)/.test(location.search)) {
  d07_mikatagahara.f41Pre = (rt) => {
    if (globalThis.__apx?.f41d07pw0) return;   // 照らし用：見本を作らない
    const R = Math.random, id0 = idMark(), f0 = f21Mark(); let x = 0x5f41d7;
    Math.random = () => ((x = (Math.imul(x, 1103515245) + 12345) >>> 0) / 4294967296);
    const A = rt.army, made = [], kN = A._kishaN;   // 騎射の数え（units.js addUnit が名の無い騎馬ごとに足す・六騎に一騎が弓）も戻す＝見本で弓の騎馬がずれない
    try {
      // 隊は Army.addGroup を通さず（隊の列・数えに入れない）、兵は army_reserve.js の見本と同じ片付け（場から外し・兵の列から抜き・gone）。despawn は使わない（退く者の隊へ移る道がある）
      const g = new Group({ team: 0, faction: 'akazonae', name: '', order: 'hold', anchor: { x: 0, z: 0 }, facing: 0, morale: 100 });
      for (const [type, n] of [['cavalry', 4], ['samurai', 7], ['ashigaru', 10]]) for (let i = 0; i < n; i++) {
        try { const u = A.addUnit(g, { type, flag: 'akazonae', x: 0, z: 0 }); made.push(u); vatPreLook(u); } catch (e) { /* 戦の中で作る */ }
      }
    } finally {
      for (const u of made) { try { A.scene.remove(u.mesh); const j = A.units.indexOf(u); if (j >= 0) A.units.splice(j, 1); Object.assign(u, { gone: true, alive: false }); } catch (e) { /* */ } }
      idRestore(id0); f21Restore(f0); Math.random = R; A._kishaN = kN;
    }
  };
}
