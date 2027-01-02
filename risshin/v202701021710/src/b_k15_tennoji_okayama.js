// ======================================================================
// 徳川編 15　天王寺・岡山の戦い（慶長二十年 1615・五月七日）　徳川編とゲーム全体の最終決戦
// 手本と出所：docs/battle_refs/k15_tennoji_okayama.md（Wikipedia・史跡の解説・YouTube の解説）。筋書きの正は docs/chapter3_tokugawa.md の「15」。
// 史実：毛利勝永（木村・後藤の残兵を合わせ約六千五百）が四天王寺の南門の前から本多忠朝・小笠原秀政の先手を破り、忠朝は討死。
//   茶臼山の真田信繁（約三千五百）は家康の本陣を目がけて突き掛かり、本陣は崩れて金扇の馬印が倒れ、家康も退いた。
//   松平忠直の越前勢が横から押し、疲れた真田隊は崩れ、信繁は安居の天神の辺りで越前の西尾宗次に討たれた。大坂城は炎上した。
// 主人公は徳川方の侍。本多忠朝の先手の後ろに付き、先手が崩れた後は大御所の本陣の前で真田の突撃を正面から食い止める。
// 段（段ごとに時間の限り。kaito AP の8）：
// 布陣（11/5 直し・史料は battle_learn）：茶臼山の真田の正面（南）に松平忠直の越前勢（一万五千）が陣し、越前勢は真田の陣を抜けて城へ進み、入れ違いに真田は家康の本陣へ寄せる。
//   本陣は天王寺口の後ろ（南）で旗本一万五千。安居の天神は茶臼山の北（実の三百三十メートルほど・歩いて五分）。
//   ①四天王寺の南で毛利勝永の先手を食い止める ②本陣の前で真田と毛利の突撃を止める（二筋で本陣へ） ③倒れた馬印のもとで二の突撃を止める
//   ④越前勢と真田信繁の旗本を討つ ⑤安居の天神で真田信繁を討つ
// kaito AP〜AV：見せかけの軍勢は置かない、だったが、11/8 kaito「軍勢の厚み・陣立てが無い・戦場が空っぽになる」で、陣ごとの後ろに軽い大軍（addDistantArmy）を重ね、
//   本陣に至るまでに 先手→二陣→旗本の二の備→本陣 の陣を置く（docs/army_depth_1106.md）。敵は全員が家康の首を目がける。家康か秀忠が討たれたら負け。
//   真田の兵は主人公ではなく家康の本陣を目がけて走る（近い者とだけ斬り合う）。家康は本陣の旗本（侍）に囲まれ、前に出ない。
//   旗は徳川・本多・真田・豊臣だけ。岡山口（秀忠・大野治房）は遠くの話として使番が知らせるだけ（遊ぶ所に置かない）。
// 向き：北が -z（大坂城）、東が +x。ゲームの 1 は実の 8m（国土地理院の標高・上町台地）。家康の本陣は遊びのため北へ縮めた。
// 重さ：本物の兵は同時に二百五十ほどまで（真田の二番手は先手が崩れてから茶臼山に出す）。
// ======================================================================
import { kokugen } from './kokugen.js';
import { useTerrain, BATTLE_ASSETS, assetsForBattle } from './asset_manifest.js';
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { wideOf } from './field_wide.js';
const WD = wideOf('k15_tennoji_okayama');   // K834 共通の倍（field_wide.js）
import { demSample } from './dem.js';
import * as THREE from 'three';
import { nobori, jinmaku, kagaribi, umajirushi, dou, solidCircle, bridgeWoodMaterial } from './props.js';
import { osakaFar } from './osaka_far.js';
import { RANKS } from './state.js';
import { sfx } from './audio.js';
import { allyGroup, enemyGroup, centerOf, nm } from './bhelp.js';
import { frontFill } from './depth_reserve.js';
import { seenSpot } from './spawn_sight.js';
import { tetherHorse } from './horse_more.js';
import { prewarmRunner } from './denrei.js';   // 12/12 18 UTC：使番の作り置き
import { distToPolyline } from './world.js';
import { timeslipField } from './timeslip_field.js';
import { KILLS, cut, STAGES } from './stages.js';
import { revealName } from './battle_intel.js';
import { clash } from './b_sekigahara.js';
import { isTouch } from './touch.js';
import { MEM_BUDGET, realCapOf } from './device_tier.js';   // K564 記憶の予算
import { tedoMemCap } from './tedorigawa/yasumi.js';   // K659 携帯の本物の兵の間引き（共通・上限を越える時だけ）
import { install as chausuyama } from './k15/chausuyama.js';   // 始まりの段：茶臼山の布陣と物見
import { k15SoundSetup, k15SoundTick } from './k15/sound.js';
import { install as rakujo } from './k15/rakujo.js';   // 終幕：天守の炎上・勝鬨・余韻
import * as tennojiguchi from './k15/tennojiguchi.js';   // ①天王寺口の段（毛利勝永・本多忠朝の乱戦と主人公の手柄）
import * as sanadaEnd from './k15/sanada_end.js';   // 信繁の最期（安居の天神の近習・六文銭の幟）
import { install as installUma } from './k15/umajirushi.js';
import { install as installEchizen } from './k15/echizen.js';
import { install as installOkayama } from './k15/okayamaguchi.js';   // 岡山口の段
import { freeRoom, markRecyclable } from './battle_army_kit.js';
import { buildFieldworks } from './yasen_obstacles.js';   // 11/13 K287：野の作り（竹束・柵・逆茂木）
import * as tabaBatch from './k15/taba_batch.js';   // 11/21 K564：据え置きの竹束を束で描く（描く回数）
import * as hataTaore from './k15/hata_taore.js';   // 11/14 K293：真田の突撃で徳川の旗の列と厭離穢土の大幟が倒れる
import * as jindate from './k15/jindate.js';
import { k15IdleFar } from './k15/yasumi.js';   // 11/18 持ち主：遠くで持ち場に立つだけの組を休ませる（携帯の重さ・兵の数はそのまま）
import * as HP from './k15/hq_panic.js';   // 11/15 K325 iMac：本陣の慌て（使番が増える→旗本の支度→馬→陣幕を外す→下がる支度）
import * as MP from './k15/mori_push.js';   // 11/16 K325：毛利勝永隊の押し（第一線で止まって割る・重なりの崩れ・組み直し・東の別の戦線・本陣を守る寄り・難しさ）
import * as TB from './k15/tsukaiban.js';   // 11/16 K337：使番の続けての知らせ（第一陣突破→第二陣も下がる→真田勢、本陣へ）
import * as HR from './k15/hq_rush.js';   // 11/15 K325：真田・毛利の本陣突撃（隙間へ流れる・組み直し・本陣の危うさ・信繁の最後の突撃と30秒の食い止め）
import { install as meijo } from './k15/meijo.js';   // 11/14 K287：四天王寺・茶臼山の目印   // 陣立ての厚み（陣ごとの後ろの軽い大軍と、段ごとに崩れる様子）
import { K15_KACCHU } from './kacchu_data.js';
import { layout as fujinLayout, draw as fujinDraw } from './k15/fujinzu.js';
import { sideGuard } from './guard_refill.js';   // 11/21：深手で囲まれたら近い味方の組が横を守る
import { isEn, addEn } from './i18n.js';   // K516 英語版：英語の時だけ戦の字の表を読む（クラウド 天王寺・岡山の持ち主 11/21）
if (isEn()) { try { addEn((await import('./i18n_k15_tennoji_okayama.js')).default); } catch (e) {} }

BATTLE_ASSETS.k15_tennoji_okayama = Object.freeze([...assetsForBattle('k15_tennoji_okayama'), 'dem_tennoji_okayama']);
let dem = null;
useTerrain('dem_tennoji_okayama', (data) => { dem = data; });

// ---- 場所（ゲームの座標） ----
const START = { x: -46 * WD, z: 64 * WD };          // 本多忠朝の先手の後ろ
const FRONT = { x: -46 * WD, z: 40 * WD };          // 天王寺口の先手（本多忠朝・小笠原秀政）
const SHITENNO = { x: -46 * WD, z: -14 * WD };      // 四天王寺の南門の前（毛利勝永）
const CHAUSU = { x: -106 * WD, z: 4 * WD };         // 茶臼山（真田の陣）
const YASUI = { x: -89 * WD, z: -37 * WD };         // 安居の天神（茶臼山の北、少し東。実の三百三十メートル・歩いて五分）
const ECHI = { x: -98 * WD, z: 54 * WD };           // 茶臼山の正面（南）の越前勢（鉄砲の届く外で向き合う）
const HON = { x: -40 * WD, z: 165 * WD };           // 大御所（家康）の本陣。11/17 kaito K359⑥「本陣が真後ろに近すぎる」：布陣図（k15/fujinzu.js の家康 z190）の側へ 130→165（四の列 z106 と頼宣の備え z196 の間）
const HONF = { x: -50 * WD, z: 147 * WD };          // 本陣の前の持ち場（真田の寄せ道を正面で受ける）
const HON2 = { x: -32 * WD, z: 203 * WD };          // 馬印が倒れて家康が退く先
const NIJIN = { x: -44 * WD, z: 80 * WD };          // 二陣（榊原康勝）。先手と本陣の間の陣（11/8 陣の厚み）
// 大坂城（遠景）。四天王寺から北へ実の二キロ半ほど。前は台地のすぐ先に見え、何の建物か分からなかった（critic60）ので遠くへ
const CASTLE = { x: 60 * WD, z: -470 * WD };
// 段ごとの時間の限り（秒）。11/8 kaito「天王寺は一戦20〜30分の濃い戦」で延ばし、⑥茶臼山の旗を足す（docs/atsumi_k15.md）
const LIMIT = [0, 400, 400, 380, 380, 360, 300, 330];   // 11/8 陣ごとの新手で段が厚くなった分を延ばす（段の進みの時の保険は、この限りより前）。11/9 一戦は15〜18分で最後まで（docs/k15_crisis_spec_1108.md）
const TOP = { x: -106 * WD, z: 4 * WD };
const SHINGARI = { x: -40 * WD, z: -46 * WD };
const MIRU = { x: -80 * WD, z: 28 * WD };   // 0.7 茶臼山の麓の畦（真田の鉄砲の届く所）   // ⑥毛利勝永の殿（四天王寺の北の道。城への退き口）   // 茶臼山の丘の上（⑥葵の旗を立てる。CHAUSU と同じ所）
// 名のある将（甲冑は MacBook の係が差し替える。名と配置はここで持つ）
const NAMES = { ieyasu: '徳川家康', masazumi: '本多正純', tadatomo: '本多忠朝', ogasawara: '小笠原秀政', tadanao: '松平忠直', nishio: '西尾宗次', katsunaga: '毛利勝永', nobushige: '真田信繁', otani: '大谷吉治', hidetada: '徳川秀忠', harufusa: '大野治房' };
// 本物の兵の数（二百五十ほどまで。新手はこの内で出す）
const K15_SG = { key: '_k15GdT', hp: 0.6, nearN: 2, R: 70, cd: 12 };   // 12/01 stall_kick 係 Mac（K738）：sideGuard の札（読むだけ）
const REAL_CAP = isTouch ? Math.min(250, MEM_BUDGET.real ?? 250) : 340;   // 11/28 クラウドす（K564・_k15_memcount MOBILE：段1の36〜90秒 生きた兵 300〜312）：携帯の上限を270→250（布陣の表・新手の足しが270まで立て、刈り込みの250と引っぱり合っていた。CLAUDE.md の250。パソコンは不変）   // 11/13 K285：見せかけの兵を無くした分、本物の上限を上げる（携帯 33ms の中で）。11/22 K564：記憶4GB の携帯は記憶の予算（205）に収める
// 12/05 クラウド k15持ち主：隊を一コマ二人ずつ組み立てる（queue）時、名のある将だけをすぐ作る。並びは隊の全員で決めたまま（'rest' は将一人の並びで隊の前に立たせ、秀忠が討たれた）
const K1212NM_OFF = typeof location !== 'undefined' && /[?&]k1212nm=0\b/.test(location.search);   // 12/12 06:50 UTC クラウド k15持ち主（引っかかりゼロ）：馬上の名の将（一人20〜31ms）を同じコマ・続くコマに二人作らない。一人作ったら0.12秒は次を待たせる
const pumpNamed = (rt, g, later = 0, then = null) => { const A = rt.army, J = A.spawnJobs?.[A.spawnJobs.length - 1]; if (!J || !g) return; const go = () => { const has = () => g.units.some((u) => u.type === 'busho' && u.name); if (!K1212NM_OFF && A.spawnJobs.includes(J) && !has() && rt._k15nmT != null && Math.abs(rt.t - rt._k15nmT) < 0.12) { rt.after(0.1, go); return; } if (A.spawnJobs.includes(J)) for (let k = 0; k < 10 && !has(); k++) { const s = J.work.next(); if (s.done) break; J.left--; A.pendingSpawn--; if (has()) rt._k15nmT = rt.t; } then?.(); }; if (later > 0) rt.after(later, go); else go(); };   // 12/05 F19：later 秒あとに将を作る（馬上の将は一人十五ms 余り。同じコマに四人重ねない）
const realN = (rt) => { let n = rt.army.pendingSpawn || 0; for (const u of rt.army.units) if (u.alive) n++; return n; };   // 12/05：一コマ二人ずつ組み立て中の兵（queueSpawn）も枠に数える
// 本物の兵の枠（二百五十）に収める：新しく出す組の数を、今の生きた兵に合わせて削る（武将は削らない。半分まで）
// 自分の隊に十人を越す兵がいる武将は、大将の旗本の輪（taisho_guard.js）を別に足さない（隊がそのまま輪。本物の兵の枠を食わない）
const selfGuard = (...gs) => { for (const g of gs) if (g && g.units.length >= 12) for (const u of g.units) if (u.type === 'busho' && u.name) u.keep = true; };
const fit = (rt, sqs, cap = 246) => {
  const room = cap - realN(rt), tot = sqs.reduce((a, q) => a + (q.type === 'busho' ? 0 : q.n), 0);
  if (tot <= room || tot <= 0) return sqs;
  const f = Math.max(0.5, room / tot);
  return sqs.map((q) => (q.type === 'busho' ? q : { ...q, n: Math.max(1, Math.round(q.n * f)) }));
};
// 段ごとの行き先（地図の場所で固定。人や隊を追って動かさない。三2）
// 味方の備を駆け足にする（要が歩く速さで本人より遅れて着くのを止める）
const runUp = (g) => { g.allOutRun = true; g.march = false; g.speed = Math.max(g.speed || 0, 3.9); };
const K1212Q3_OFF = typeof location !== 'undefined' && /[?&]k1212q3=0\b/.test(location.search);
// 12/23 kaito2 毎時二（K359・K351「真田と毛利の突撃が弱い・一塊で本陣へ」）：描かずの当て（prototype/tools/_k359_rush.mjs）で元が分かった＝本物の兵の上限 150（units.js K1270・12/21）を
//   開戦の徳川方 134 人が埋め、真田の赤備え（書きは 34）が 8、二番手（31）・新手（20）・馬廻（16）・勝永の本隊（32）が二人ずつしか出ず、本陣の四十m 内へ入る敵が終わりまで 0 だった。
//   突撃の芯の隊だけ共通の capKeep（道明寺・今福・小谷と同じ・一度きり）で上限を越えて出す。書いた人数は越えない・ほかの隊は上限のまま。?k1223k15c=0 で前
const K1223K15C = !(typeof location !== 'undefined' && /[?&]k1223k15c=0\b/.test(location.search));
const ck = (pc, touch) => (K1223K15C ? { capKeep: isTouch ? touch : pc } : {});
// 12/24 10時 クラウド k15持ち主（act bot --mobile 0911 の足跡：段1 の豊臣方＝毛利の先手・木村の備・毛利の二の手・後藤の残兵が上限 150 で二人ずつ・勝永の本隊も 2/9 から五秒で 2/2＝眠らされた）：
//   段1 の任務の相手の隊も書いた人数まで（携帯 8〜10）上限を越えて出し（共通の capKeep・一度きり）、四天王寺で寄せる間は眠らせない（noSleepFar）。?k1224s1=0 で前
const K1224S1 = K1223K15C && !(typeof location !== 'undefined' && /[?&]k1224s1=0\b/.test(location.search));
const ck1 = (pc, touch) => (K1224S1 ? { capKeep: isTouch ? touch : pc, noSleepFar: true } : {});
// 同じ訳の続き：茶臼山・四天王寺で待つ間に味方の前線の埋め（frontFill の sleepFarFor）で眠らされた突撃の隊は、上限が埋まったままで起こされず、突撃の合図の時に一〜二人だった。
//   突撃の合図（charge）で、その隊の眠った兵を元の持ち場で起こしてから駆け出させ（PC 18・携帯 12 人まで）、駆ける間は眠らせない（real_focus.js の g.noSleepFar）
const wakeCh = (rt, g, go) => {
  const B = g?._rfBank; if (!K1223K15C || !B?.n || !rt.army.queueSpawn) return false;
  let room = isTouch ? 12 : 18; for (const u of g.units) if (u.alive && !u.gone) room--;
  const list = [];
  for (const [k, v] of B.m) { if (room <= 0) break; const n = Math.min(v.n, room); list.push({ type: v.type, n, o: { ...v.o } }); v.n -= n; B.n -= n; room -= n; if (!v.n) B.m.delete(k); }
  if (!B.n) { g._rfBank = null; g._wkSlept = false; }
  if (!list.length) return false;
  g.capKeep = list.reduce((a2, q) => a2 + q.n, 0); g.noSleepFar = true;
  rt.army.queueSpawn(g, list, go);
  return true;
};
const K1212US_OFF = typeof location !== 'undefined' && /[?&]k1212us=0\b/.test(location.search);   // 12/12 14:50 UTC クラウド k15持ち主：unstick を半秒ごとに半分ずつ
const K1212Q5_OFF = typeof location !== 'undefined' && /[?&]k1212q5=0\b/.test(location.search);   // 12/12 14:40 UTC クラウド k15持ち主：先手・二陣・旗本の新手も一コマ二人ずつ
// 12/25 15 UTC クラウド k15持ち主（act bot 1437 ★★ 577秒『旗本の新手 十人が (-29,23) で一点に重なる』号令 hold・qualityAbstract）：
//   本陣の前へ入る新手（本多・榊原・旗本・徳川の新手）は城の守りでなく持ち場の立ち番なので、hold のまま遠い兵の重なりを解く（army_move.js の g._sepHold）。?k1225hs=0 で前（03時の ?k1225sh と別）
const K1225HS = typeof location === 'undefined' || !/[?&]k1225hs=0\b/.test(location.search);
const K1212Q4_OFF = typeof location !== 'undefined' && /[?&]k1212q4=0\b/.test(location.search);   // 12/12 08:30 UTC クラウド k15持ち主（引っかかりゼロ・_f19 200秒：174.9秒 132ms＝refill の徳川の新手を一コマで組む）：一コマ二人ずつ（数・並び・強さは同じ）
const K1212S6_OFF = typeof location !== 'undefined' && /[?&]k1212s6=0\b/.test(location.search);
const K1212S3_OFF = typeof location !== 'undefined' && /[?&]k1212s3=0\b/.test(location.search);
// 12/19 13時 クラウド k15持ち主（act bot 1240：段4「真田の二の突撃」が百八十秒・本人の討0＝本人が印の十m の外で敵に寄れず、引き寄せも一度きりで段が本人の手（ownDone）を待ち続けた）：
//   段に入って四十秒を過ぎたら、印の外でも二十m 内に敵が三秒いなければ一番近い真田の組を本人へ寄せる。二十五秒ごとに繰り返す（数・強さは同じ）。?k1219p3=0 で前
const K1219P3_OFF = typeof location !== 'undefined' && /[?&]k1219p3=0\b/.test(location.search);
const K1220S6_OFF = typeof location !== 'undefined' && /[?&]k1220s6=0\b/.test(location.search);
const K1219OWN6_OFF = typeof location !== 'undefined' && /[?&]k1219own6=0\b/.test(location.search);
const K1220P1_OFF = typeof location !== 'undefined' && /[?&]k1220p1=0\b/.test(location.search);
const K1219P4_OFF = typeof location !== 'undefined' && /[?&]k1219p4=0\b/.test(location.search);
const K1226PM_OFF = typeof location !== 'undefined' && /[?&]k1226pm=0\b/.test(location.search);
// 12/26 08時 クラウド k15持ち主（06:45 の未「寄せた毛利勝永の本隊が一秒一m ほどしか来ない」）：共通の隊列の歩み（army_groups.js marchPace）が持ち場から遅れた兵を十二秒待ち、その後も兵の歩みの六割五分（一m 余り）に落としていた。
//   寄せた組は河田（k02）と同じく paceFree（遅れを待たず駆け足 3.0）で寄せ、着いたら外す（数・強さ・兵の出し入れは同じ）。?k1226pf=0 で前
const K1226PF_OFF = typeof location !== 'undefined' && /[?&]k1226pf=0\b/.test(location.search);
const K1212S2_OFF = typeof location !== 'undefined' && /[?&]k1212s2=0\b/.test(location.search);
// 12/19 クラウド k15持ち主（kaito 12/06「任務は本人がやらないと進まない」・act bot --mobile 0420：段1〜3 が本人の討0〜3 のまま、味方の削りと時の上限で進んだ＝段の終わりの「前の段で討0・1・3」）：
//   段1〜3 は、本人がその段で二人討つか、敵の六m 内で六秒を過ごすまで、味方の削り・時の上限では進めない（段の敵が尽きた時・本陣を破られる負けは今のまま）。?k1219own=0 で前
const K1219OWN1_OFF = typeof location !== 'undefined' && /[?&]k1219own1=0\b/.test(location.search);
const K1219OWN_OFF = typeof location !== 'undefined' && /[?&]k1219own=0\b/.test(location.search);
// 12/25 03時 クラウド k15持ち主（act bot 0103・0112 ほか：段7「毛利勝永の殿を打ち破る」が二十〜三十秒・本人の討0 のまま、殿の六m 内で六秒と味方の削りで済んでいた）：
//   殿の段も段1〜3 と同じく、六m 内で六秒はその段で本人が一人討っている時だけ済みとする（討0 なら十五秒まで）。殿が三人以下で本人へ向き直る手（K1220S6）が今はあるので、百七十秒の止まりは起きない。?k1225sh=0 で前
const K1225SH_OFF = /[?&]k1225sh=0\b/.test(globalThis.location?.search || '');
// 12/26 00時 クラウド k15持ち主（act bot 0419 ★★ 470秒：印「毛利の殿」に着いても六秒なにも起きず・二十m 内に敵なし）：
//   印は殿の組の真ん中（逃げる兵も数える）＋六m に立っていたので、逃げた兵や北へ散った兵に引かれ、着いた所に殿の兵がいなかった。
//   印は本人に一番近い踏み止まる殿の兵の四m 手前に立て、本人が印の十二m 内に着いたら（二十五秒に一度）殿の近い五人を本人へ向き直らせる（数・強さは同じ）。?k1226sh=0 で前
const K1226SH = !/[?&]k1226sh=0\b/.test(globalThis.location?.search || '');
const shMark = (rt, F) => {
  const g = F.shin, pu = rt.player?.u; if (!g || !alive(g) || !pu) return null;
  if (F._shmT > rt.t && F._shm) return F._shm;
  F._shmT = rt.t + 0.5;
  const P = pu.pos; let b = null, bd = 1e9;
  for (const u of g.units) { if (!u.alive || u.fleeing) continue; const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z); if (d < bd) { bd = d; b = u; } }
  if (!b) return (F._shm = null);
  const k = bd > 5 ? 4 / bd : 0;
  F._shm = { x: b.pos.x + (P.x - b.pos.x) * k, z: b.pos.z + (P.z - b.pos.z) * k, label: '毛利の殿' };
  if (bd < 16 && !(F._shArrT > rt.t)) {   // 着いた：近い五人を本人へ
    F._shArrT = rt.t + 25;
    const lv = g.units.filter((u) => u.alive && !u.fleeing).sort((x, y) => Math.hypot(x.pos.x - P.x, x.pos.z - P.z) - Math.hypot(y.pos.x - P.x, y.pos.z - P.z)).slice(0, 5);
    if (!(F.shTurn > rt.t)) { F.shTurn = rt.t + 10; g.order = 'attack'; g.aggro = Math.max(g.aggro || 0, 22); g.seekRange = Math.max(g.seekRange || 0, 30); }
    for (const u of lv) if (u.target !== pu) { u.target = pu; u.atk = null; u.aiT = 0; }
  }
  return F._shm;
};
function ownDone(rt, F) {
  const me = rt.player?.u;
  if (K1219OWN_OFF || !me) return true;
  if (F._ownS !== F.step) { F._ownS = F.step; F._ownK0 = rt.stats?.kills || 0; F._ownNear = 0; F._ownOk = false; F._ownT = 0; }
  if (F._ownOk) return true;
  if (!(F._ownT > rt.t)) {
    F._ownT = rt.t + 0.5;
    if ((rt.stats?.kills || 0) - F._ownK0 >= 2) F._ownOk = true;
    // 12/19 17時 クラウド k15持ち主（act bot 1559・1607・1631：段1・段6 は本人の討0 のまま「六m 内で六秒」だけで済み「斬り合う相手が少なくて退屈」）：
    //   六m 内で六秒は、その段で本人が一人は討っている時だけ済みとする（討0 なら六m 内で十五秒まで待つ・止まり避け）。?k1219own1=0 で前
    //   act bot 1718：殿の段（段7）にも効かせると殿が崩れた後の印で百七十秒なにも起きず★★→ 段1〜3 だけ
    else if (rt.army.nearestEnemy?.(me, 6, (q) => !q.isStruct && !q.civ && !q.fleeing) && (F._ownNear += 0.5) >= 6 && (K1219OWN1_OFF || (F.step > 3 && (K1225SH_OFF || F.step !== 6)) || (rt.stats?.kills || 0) - F._ownK0 >= 1 || F._ownNear >= 15)) F._ownOk = true;
  }
  return F._ownOk;
}
// 12/19 13時 クラウド k15持ち主（act bot 1311：55秒 段1 の印「天王寺口の先手」に着いても六秒なにも起きない＝毛利の先鋒がまだ先手の五十m の外）：
//   本人が印の十m 内で二十m 内に敵が三秒いなければ、段の一番近い組を本人へ寄せる（段3 の引き寄せと同じ手・数と強さは同じ・二十五秒ごと）。?k1219p3=0 で前
//   act bot 1316：段1 が308秒・段3 が348秒（本人の討1〜2）＝本人が印から外れて敵に寄れない → 段に入って六十秒（段2 は四十秒）過ぎて本人の手が済んでいなければ、印の外でも寄せる（late）
function pullToMe(rt, F, groups, m, key, late) {
  const me = rt.player?.u;
  // 12/26 02時 クラウド k15持ち主（act bot --mobile 2206 ★★「205秒 毛利勝永の本隊の将二騎が号令 move・待つ〔行33m〕のまま本人の傍を六秒素通り」）：
  //   寄せた組は寄せた時の本人の居所へ歩き、本人が先に組へ寄ると、着くまで傍を素通りした → 寄せた組の兵が本人の十四m 内に来たら、その場で掛からせる（数・強さは同じ）。?k1226pm=0 で前
  if (!K1226PM_OFF && me && F[key + 'G']) { const g0 = F[key + 'G']; if (!alive(g0) || g0.order !== 'move' || !g0.onArrive) { if (g0) g0.paceFree = false; F[key + 'G'] = null; } else if (g0.units.some((u) => u.alive && !u.fleeing && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 14)) { F[key + 'G'] = null; g0.onArrive(g0); g0.dest = null; g0.path = null; } }
  if (K1219P3_OFF || !me || !m || F[key + 'T'] > rt.t || F[key + 'c'] > rt.t) return;
  F[key + 'c'] = rt.t + 1; const P = me.pos;
  // 12/19 14時 クラウド k15持ち主（act bot 1414 POSLOG：段3「赤備えを止め、大谷を討つ」が269〜669秒の四百秒止まり時切れで任務失敗。
  //   赤備え・毛利の先手は尽き、本人の四m 先に崩れて退く毛利勝永一騎だけが居続け、その一騎が「二十m 内に敵」と数えられて引き寄せが一度も起きず、
  //   斬れる相手もいないので本人の手（ownDone）が済まなかった）→ 二十m の敵は斬れる者（崩れて逃げる・討てない者を除く）だけ数え、
  //   段の組に斬れる者が二人より残っていなければ本人の手を済みとする（段の敵が尽きた時は今のまま進む）。?k1219p4=0 で前
  const fight = (q) => !q.isStruct && !q.civ && !q.fleeing && !q.noTarget && !q.invuln;
  // 12/20 クラウド k15持ち主（act bot 1715 の足跡：段1 の開戦三十六〜七十四秒、本人の二十五m 内の敵は 1〜2 人で、本多の先手と斬り合っていて本人に来ず、
  //   その一人二人が「二十m 内に敵」と数えられて寄せが起きず、段1 の本人の討0）→ 段1 だけは、二十m 内の斬れる敵が三人に満たなければ寄せる。?k1220p1=0 で前
  const busy = key === '_p1' && !K1220P1_OFF ? (() => { let n = 0; for (const q of rt.army.units) if (q.alive && q.team !== me.team && fight(q) && Math.hypot(q.pos.x - P.x, q.pos.z - P.z) < 20 && ++n >= 3) return true; return false; })() : rt.army.nearestEnemy?.(me, 20, K1219P4_OFF ? undefined : fight);
  if (!(late || near(P, m, 10)) || busy) { F[key + 'i'] = 0; return; }
  if ((F[key + 'i'] = (F[key + 'i'] || 0) + 1) < 3) return;
  let g = null, bd = 1e9; for (const q of groups || []) { if (!alive(q) || q.routed || (!K1219P4_OFF && q.units.filter((u) => u.alive && fight(u)).length < 2)) continue; const c = centerOf(q)(), d = Math.hypot(c.x - P.x, c.z - P.z); if (d < bd) { bd = d; g = q; } }
  if (!g) { if (!K1219P4_OFF && late) F._ownOk = true; return; }
  F[key + 'T'] = rt.t + 25; F[key + 'i'] = 0; runUp(g); g._charge = false; g.order = 'move'; g.dest = { x: P.x, z: P.z }; if (!K1226PF_OFF) g.paceFree = true;
  g.onArrive = (q) => { q.onArrive = null; q.paceFree = false; q.order = 'attack'; q.aggro = 24; q.seekRange = 36; };
  F[key + 'G'] = g; F[key + 'T0'] = rt.t;
  rt.say('使番', '敵がこちらへ向かって来るぞ！', 2.8);
}
const K1212DP_OFF = typeof location !== 'undefined' && /[?&]k1212dp=0\b/.test(location.search);   // 12/12 15時 クラウド k15持ち主：本人の刃への敵の固さ（下の update の defMultPlayer）の前
const K1688K_OFF = typeof location !== 'undefined' && /[?&]k1688k=0\b/.test(location.search);   // 12/27 kaito2 毎時 K1688：手勢の尽きた勝永が真田の赤備えの塊の中に居続ける前の形へ戻す
const K1219KI_OFF = typeof location !== 'undefined' && /[?&]k1219ki=0\b/.test(location.search);   // 12/19 クラウド k15持ち主：崩れた後の毛利勝永を討てない将に戻す（下の命の底）
const K1212KT_OFF = typeof location !== 'undefined' && /[?&]k1212kt=0\b/.test(location.search);   // 12/12 13時 クラウド k15持ち主：段2 の勝永の手の斬り込み（下の stage2）の前
const K1211_17_OFF = typeof location !== 'undefined' && /[?&]k1211_17=0\b/.test(location.search);
// 12/23 21時 クラウド k15持ち主（act bot 1953：段2 の二百二十秒、赤備えは九〜十七人残ったが、行き先の札は本陣に一番近い毛利の手を指し、本人は赤備えの七十〜九十八m 外で寄らず討4・★退屈）
//   → 赤備えが茶臼山を出た後（sanadaGo）、二人より多く立っていれば、段2 の札は赤備えの塊の八m 手前を指す（字は本陣の前のまま・数と強さは同じ）。
//   本陣の前に着いて札が隠れた後に赤備えへ移ったら、札をもう一度出す（arrivalId '2sa'・act bot 2123 で着いた後に速0 のまま六十m 先の札を追わなかった）。?k1223s2d=0 で前
const K1225TP_OFF = /[?&]k1225tp=0\b/.test(globalThis.location?.search || '');   // 12/25 12時 クラウド k15持ち主：段8 の茶臼山の残兵が、本人が着く前に城へ落ちていた（tick7 の残兵の退き）
const K1756T = !/[?&]k1756t=0(&|$)/.test(globalThis.location?.search || '');
const K1225WD_OFF = /[?&]k1225wd=0\b/.test(globalThis.location?.search || '');   // 12/25 07時 クラウド k15持ち主：食い止めの後（段4.5）に印が無く百五十秒止まった・討死の札の後も信繁が歩いた（update の段4.5 の掛かり）
const K1223CH_OFF = /[?&]k1223ch=0\b/.test(globalThis.location?.search || '');   // 12/23 23時 クラウド k15持ち主：本人を五十m より遠く追う名の無い敵を持ち場へ戻す（下の一秒ごとの掛かり）
const K1225CF_OFF = /[?&]k1225cf=0\b/.test(globalThis.location?.search || '');   // 12/25 14時 クラウド k15持ち主：追い始めた所を一瞬の付け替えで消さない・持ち場の無い組も戻す
const K1225S6K_OFF = /[?&]k1225s6k=0\b/.test(globalThis.location?.search || '');   // 12/25 14時 クラウド k15持ち主：殿の段で本人の手が済むまで殿は味方の刃を三割五分・斬れる殿が一人以下なら済み
const K1223S2D_OFF = /[?&]k1223s2d=0\b/.test(globalThis.location?.search || '');
// 12/24 12時 クラウド k15持ち主（act bot --mobile 1224 描かず POSLOG：段1 の52〜116秒、毛利の先手が尽きた後の勝永の本隊・木村の備が先手の十二〜二十五m 先で止まり、
//   印は先手の持ち場（毛利の先手だけを見ていた）・bot も先頭の隊だけを見て持ち場に立ち、六十秒 本人の討0）：印と bot は段1 の相手の隊のうち、先手の五十m 内で一番近い生きた隊を指す。?k1224d1=0 で前
const K1224UMA_OFF = /[?&]k1224uma=0\b/.test(globalThis.location?.search || '');
const K1224D1_OFF = /[?&]k1224d1=0\b/.test(globalThis.location?.search || '');
const nearS1 = (F) => { let g = null, bd = 50; for (const q of F.s1 || [F.mori]) { if (!alive(q) || !q.center || q.units.filter((u) => u.alive && !u.fleeing).length < 1) continue; const c = q.center(), d = Math.hypot(c.x - FRONT.x, c.z - FRONT.z); if (d < bd) { bd = d; g = q; } } return g || F.mori; };
const DEST = {
  oka: () => ({ x: 64 * WD, z: 72 * WD, label: '秀忠本陣の西口' }),
  1: (rt) => { const g = K1224D1_OFF ? rt.flags.mori : nearS1(rt.flags), c = alive(g) && g.center ? g.center() : null; return c && near(c, FRONT, 50) ? { x: c.x, z: c.z, label: '毛利の先鋒' } : { x: FRONT.x, z: FRONT.z - 4, label: '天王寺口の先手' }; },   // 11/13 K278：着いても敵が来ず6秒無動作→毛利の先鋒が先手の50m内に来たら印がその群れについて行く   // 11/13 K177：毛利は開戦すぐ本陣へ突き進み、四天王寺の南（z12）は敵の塊の向こうになって歩いて着けなかった（bot 180秒で37mまで）→ 先手が受ける所に立てる
  2: (rt) => { let c = null, bd = 140; const sa = rt && !K1223S2D_OFF && rt.flags.sanadaGo ? rt.flags.sanada : null, saP = alive(sa) && sa.center && sa.units.filter((u) => u.alive && !u.fleeing).length >= 2 ? sa.center() : null; if (rt) rt.flags._s2sa = !!(saP && Math.hypot(saP.x - HONF.x, saP.z - HONF.z) < 140); if (saP && Math.hypot(saP.x - HONF.x, saP.z - HONF.z) < 140) { c = saP; bd = Math.hypot(saP.x - HONF.x, saP.z - HONF.z); } else if (rt) for (const q of [rt.flags.mori, rt.flags.katsu, rt.flags.sanada]) { const p = alive(q) && q.center ? q.center() : null, d = p ? Math.hypot(p.x - HONF.x, p.z - HONF.z) : 1e9; if (d < bd) { bd = d; c = p; } } if (!c) return { x: HONF.x, z: HONF.z, label: '本陣の前' }; const k = bd > 45 && bd <= 110 ? Math.max(0, bd - 8) / bd : Math.min(bd * 0.5, bd > 45 ? 32 : 18) / Math.max(bd, 1); return { x: HONF.x + (c.x - HONF.x) * k, z: HONF.z + (c.z - HONF.z) * k, label: '本陣の前' }; },   // 11/18 クラウド（持ち主・03:47 の回）：本陣の前の印に百八十秒届かない（act bot 17〜36m 手前で毛利の手と斬り合う）→ 毛利の手・真田隊のうち本陣の前の45m内で一番近い群れに印がつく（①と同じ・字は本陣の前のまま）／04:50 の回：群れが本陣の前を行き来すると印も動き「行けず 53m」→ 印は本陣の前から群れへ向けて半分・十八m までに留める／08:50 の回：毛利の手が二陣の前（本陣から六十〜七十m）で斬り合う間、本人は本陣の前で一分間だれも四十m 内に来ず突っ立った（描かずの通し 144〜204秒）→ 群れが百四十m 内なら印を群れへ向けて半分・三十二m まで出す（毛利の手は二陣の前 z50〜60・真田は茶臼山の東を寄せる途中）（四十五m 内は今のまま十八m まで）／11/19 01:58 の持ち主：描かずの通しで段2の百十二秒、本人は本陣の前（-47,144）に立ち、一番近い敵は四十〜九十m・二十m 内の敵0・討ち取り1（act bot「斬り合う相手が少なくて退屈」）→ 群れが四十五〜百十m なら、印を群れの八m 手前へ出す（④と同じ形・字は本陣の前のまま）
  3: (rt) => { const F = rt.flags, U = { x: F.uma.position.x, z: F.uma.position.z, label: '大御所の馬印' }; if (!F.umaUp || F.step !== 3) return U;
    // 12/05 クラウド k15持ち主（act bot 1100：段3 の290秒、家康が南（z 二百余り）へ退いた先で真田の新手・後備に斬られ討たれた。印は本陣の前の群れを指したまま、本人は七十m 北で斬り合っていた・_k15_ieyasu で家康の命が半ばまで減る回も）：
    //   一秒ごとに、家康の二十五m の内に寄せた敵が三人を越えたら、印をその敵の真ん中へ（字は本陣の前のまま）
    const I = F.ieyasu; if (I?.alive && rt.army) { if (!(F._d3T > rt.t)) { F._d3T = rt.t + 1; let n = 0, sx = 0, sz = 0; for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.fleeing) { const dx = u.pos.x - I.pos.x, dz = u.pos.z - I.pos.z; if (dx * dx + dz * dz < 625) { n++; sx += u.pos.x; sz += u.pos.z; } } F._d3 = n > 3 ? (F._d3 || {}) : null; if (F._d3) { F._d3.x = sx / n; F._d3.z = sz / n; F._d3.label = '本陣の前'; } } if (F._d3) return F._d3; }
    let c = null, bd = 1e9; for (const q of [F.sanada2, F.sanada3, F.sanada]) { const p = alive(q) && q.center ? q.center() : null, d = p ? Math.hypot(p.x - HONF.x, p.z - HONF.z) : 1e9; if (d < bd) { bd = d; c = p; } } if (!c) return { x: HONF.x, z: HONF.z, label: '本陣の前' }; const k = bd > 110 ? 45 / bd : bd > 30 ? (bd - 8) / bd : 0; return { x: HONF.x + (c.x - HONF.x) * k, z: HONF.z + (c.z - HONF.z) * k, label: '本陣の前' }; },   // 11/19 クラウド持ち主（04:48 の回）：馬印を起こした後、本人は本陣の前に六十秒余り立ち、二番手は七十m 先（-76,82）で味方と斬り合って尽き、段③の討ち取り0（描かずの通し）→ 起こした後は寄せる真田の群れの八m 手前へ印を出す（②と同じ形）
  4: (rt) => { const s4 = rt?.flags?.s4; if (!s4 || rt.flags.step !== 4) return { x: HONF.x, z: HONF.z, label: '本陣の前' }; let c = null, bd = 140; for (const q of s4) { const p = alive(q) && q.center ? q.center() : null, d = p ? Math.hypot(p.x - HONF.x, p.z - HONF.z) : 1e9; if (d < bd) { bd = d; c = p; } } if (!c || bd > 110) return { x: HONF.x, z: HONF.z, label: '本陣の前' }; const k = Math.max(0, bd - 6) / Math.max(bd, 1); return { x: HONF.x + (c.x - HONF.x) * k, z: HONF.z + (c.z - HONF.z) * k, label: '本陣の前' }; },   // 信繁の三の突撃は本陣の前でぶつかる（charge の行き先も同じ所）。11/19 クラウド持ち主：印が本陣の前に固定で、真田隊と斬り合う所（28m 先）に届かないまま段が済んだ（act bot「行けず 本陣の前 28m」）→ 本陣の前の百十m 内の一番近い真田の隊（信繁の馬廻）の六m 手前に印を付ける（32m 寄せでは act bot が 31〜45m 先で馬廻と斬り合い届かなかった。字は本陣の前のまま）
  0.7: (rt) => (rt.flags.seen ? { x: FRONT.x - 4, z: FRONT.z + 6, label: '本多忠朝の陣' } : { x: MIRU.x, z: MIRU.z, label: '麓の畦' }),
  5: () => ({ x: YASUI.x, z: YASUI.z, label: '安居の天神' }),
  6: (rt) => { const a = rt?.flags?.shAt || SHINGARI; return { x: a.x, z: a.z + 6, label: '毛利の殿' }; },   // 殿は退く毛利の手の後ろ（主人公の目の前）に出る
  7: () => ({ x: TOP.x, z: TOP.z, label: '茶臼山の丘の上' }),
};
const GOAL_LIMIT = { 1: '毛利勝永の先手に押し切られた', 2: '真田と毛利の突撃を止められなかった', 3: '真田の二の突撃に本陣を破られた', 4: '真田隊を本陣の前で食い止められなかった', 5: '真田信繁を取り逃がした', 6: '毛利の殿を崩せなかった', 7: '茶臼山に旗を立てられなかった' };

const ROADS = [
  [[-38 * WD, 230 * WD], [HON.x, HON.z], [-46 * WD, 90 * WD], [FRONT.x, FRONT.z], [-46 * WD, 0], [-26 * WD, -6 * WD], [-24 * WD, -60 * WD], [10 * WD, -180 * WD], [CASTLE.x, CASTLE.z + 30]],
  [[-46 * WD, 0], [-68 * WD, -26 * WD], [YASUI.x, YASUI.z], [CHAUSU.x, CHAUSU.z]],
  [[CHAUSU.x, CHAUSU.z], [-104 * WD, 50 * WD], [-84 * WD, 92 * WD], [HONF.x, HONF.z]],   // 茶臼山から本陣への真田の寄せ道
];

const TOYO = { armor: 0x4a4036, flag: 'toyotomi' };   // 11/9 kaito 四12：黒すぎた（0x221f1c）→ 漆の褐色が見える明るさに                    // 毛利勝永の隊（豊臣の旗）
const MORI = { ...TOYO, flag: 'sashi:toyotomi:#221f1b:#ece6d6' };   // 11/15 K292 クラウドす：毛利勝永の手は黒地に白の桐（fujin_layout.js の毛利の塊と同じ。真田の赤・豊臣の白と分ける）
const SANADA = { armor: 0x8e1f16, lace: 0xb8342a, flag: 'sanada' };     // 真田の赤備え（全員赤）
const TOKU = { armor: 0x48443e, flag: 'tokugawa' };
const K1211OG = !/[?&]k1211og=0\b/.test(globalThis.location?.search || '');
const HONDA = { armor: 0x46403a, flag: 'honda' };
const kit = (side, o = {}) => ({ flag: side.flag, armor: side.armor, ...(side.lace ? { lace: side.lace } : {}), ...o });
// 旗本の一斉射撃の数（確かめ用）。bot は戦を片付けた後に botStat を読み、rt.flags が空になって毎回0回に見えていた（12/05 クラウド k15持ち主）→戦の外に持つ
const VOL = { n: 0, kill: 0, gunMin: null, minD: null };
const sq = (side, type, n, o) => ({ type, n, o: { ...kit(side, o), ...(side === SANADA && !o?.name && type !== 'busho' ? { hatColor: o?.hatColor ?? SANADA.armor, helm: o?.helm ?? SANADA.armor } : {}), ...((type === 'ashigaru' || type === 'gun' || (type === 'cavalry' && side === SANADA)) && !o?.name && o?.flag !== null && o?.flagScale == null ? { flagScale: 1.5 } : {}) } });   // 11/9 kaito 四11：旗を高く立てる（どの家の隊か遠くから分かる）。11/17 kaito K359「真田の兵の兜が黒や紫」：真田の兵は陣笠も兜も赤備えの赤
const alive = (g) => g && !g.routed && g.count > 0;
// 11/17 kaito K359「天王寺重くてだめだ」：前の突撃の残りを次の塊に加える時、残す数に上限を付ける（騎馬を先に残し、上限の外は城へ退かせる。兵を消さず、一塊の見た目は保つ）
const trimTo = (gs, keep) => { const us = []; for (const g of gs) if (alive(g)) for (const u of g.units) if (u.alive && !u.fleeing && !u.name && !u.invuln) us.push(u); us.sort((a, b) => (b.type === 'cavalry') - (a.type === 'cavalry')); for (const u of us.slice(keep)) { u.target = null; u.atk = null; u.swing = null; u.moraleFleeDir = { x: 0.3, z: -1 }; u.fleeing = true; } };
const near = (p, q, r) => Math.hypot(p.x - q.x, p.z - q.z) < r;
const sum = (gs) => (gs || []).reduce((s, g) => s + (alive(g) ? g.count : 0), 0);
// 味方の隊は持ち場（anchor）を移すだけ。兵は走って付いてくる
const hold = (g, x, z) => { if (!g || g.routed) return; g.anchor.x = x; g.anchor.z = z; g.order = 'hold'; g.dest = null; g.path = null; g.focus = null; };
// 道の点を順に歩かせ、終わりの点で構える
const march = (g, pts) => { if (!alive(g) || !pts.length) return; const [p, ...rest] = pts; g.order = 'move'; g.anchor = { x: p.x, z: p.z }; g.dest = { x: p.x, z: p.z }; g.onArrive = (q) => { q.onArrive = null; if (rest.length) march(q, rest); else hold(q, p.x, p.z); }; };
const flee = (gs) => { for (const g of gs) if (alive(g)) { g.noRout = false; g.routed = true; g.order = 'flee'; g.allOutRun = true; for (const u of g.units) if (u.alive && !u.name && !u.isTaisho) { u.fleeing = true; u.target = null; } } };   // 11/14 K287 クラウドを：号令だけ flee で兵が戦い続ける（崩れた部隊が戦う・毛利の新手）→ 兵も背を向ける   // 退く隊は走る（11/9 kaito 四8「散歩に見える」）

// ---- 地形：国土地理院の標高（上町台地の西の崖・茶臼山・東の低い田）を縦に少し強めて写す ----
// 標高の茶臼山の丘の上（実の二十六メートル。格子の (-99,-25)）をゲームの茶臼山に重ねる（DX・DZ）。安居の天神・四天王寺との向きと距離は史跡の地図どおり
const XY = 8, VZ = 0.36, DX = 7, DZ = -29;
function demAt(x, z) {
  const sx = (x + DX) * XY, sz = (z + DZ) * XY;
  return (demSample(dem, sx, sz) * 2 + demSample(dem, sx + 24, sz) + demSample(dem, sx - 24, sz) + demSample(dem, sx, sz + 24) + demSample(dem, sx, sz - 24)) / 6;
}
function height(x, z) {
  const ux = x / WD, uz = z / WD;   // K834 広い戦場：起伏は前の座標で測って引き伸ばす（茶臼山の盛りは広げた持ち場のまま）
  let h = 0.25 * Math.sin(ux * 0.05 + 0.7) * Math.cos(uz * 0.043) + 0.15 * Math.sin(uz * 0.09 - ux * 0.03);
  if (dem) h += Math.max(0, demAt(ux, uz) - 3) * VZ;
  // 茶臼山（古墳の丘。高さは実の二十六メートルほど）。標高の丘に、人の背の倍ほどの盛り上がりを足す（標高が読めない時は丘ごと）
  const dc = Math.hypot(x - CHAUSU.x, z - CHAUSU.z);
  if (dc < 16) { const t = 1 - dc / 16; h += (dem ? 1.8 : 3.2) * t * t * (3 - 2 * t); }
  return h;
}

// ---- 陣の見た目：家康の本陣（陣幕・金扇の馬印・葵の幟）・本多の先手・茶臼山の六文銭・四天王寺の前の豊臣の旗・大坂城 ----
function scenery(...a) { return drainSteps(sceneryK(...a)); }
function* sceneryK(rt) {
  const W = rt.world, F = rt.flags;
  tennojiguchi.prebuild(rt, FRONT);   // 12/12 クラウド k15持ち主：段1 の柵を支度で作り置く（戦の中の一コマ約45ms・?k1212sk=0 で前）
  rt.scene.add(F.honMaku = jinmaku(W, HON.x, HON.z + 6, 16, 12, 6, { mon: 'tokugawa', noUma: true, gapNorth: 6 })   /* K074：前にも口（x -43〜-37）。閉じた前の幕に兵が詰まった */);
  F.uma = umajirushi(W, HON.x + 3, HON.z - 2, 0, 'ogi');
  rt.scene.add(F.uma);
  // 本陣のまわりの旗本の葵の幟（数千の旗本の旗が並ぶ）
  F.honNobori = []; for (let i = 0; i < 14; i++) { yield 1; const a = -1.2 + (i / 13) * 2.4, r = 15 + (i % 2) * 5, n = nobori(W, HON.x + Math.sin(a) * r, HON.z + 4 - Math.cos(a) * r * 0.8, 'tokugawa', 6); F.honNobori.push(n); rt.scene.add(n); }   // 本陣の危機で一本ずつ倒れる（k15/jindate.js）
  for (const [x, z] of [[HON.x - 5, HON.z - 6], [HON.x + 6, HON.z - 6]]) rt.scene.add(kagaribi(W, x, z));
  for (const [x, z] of [[FRONT.x - 10, FRONT.z + 5], [FRONT.x + 4, FRONT.z + 7], [FRONT.x + 10, FRONT.z + 5]]) rt.scene.add(nobori(W, x, z, 'honda', 6));   // K365 クラウド36：真ん中の一本は本人が開戦を待つ道の真上（カメラの一m 前で六m の幟が本人を隠した 5〜16 秒）。透かさず横へ四m
  yield 1; for (const [x, z] of [[CHAUSU.x - 5, CHAUSU.z - 3], [CHAUSU.x + 5, CHAUSU.z - 2], [CHAUSU.x, CHAUSU.z + 6], [CHAUSU.x + 9, CHAUSU.z + 7], [CHAUSU.x - 8, CHAUSU.z + 6]]) rt.scene.add(nobori(W, x, z, 'sanada', 6));
  for (const [x, z] of [[SHITENNO.x - 10, SHITENNO.z - 4], [SHITENNO.x + 6, SHITENNO.z - 6], [SHITENNO.x + 16, SHITENNO.z - 4]]) rt.scene.add(nobori(W, x, z, 'toyotomi', 6));
  garanAto(rt);
  meijo(rt, { SHITENNO, CHAUSU });   // 11/14 K287：上から読める目印（四天王寺の境内の四角・崩れた築地・石の鳥居、茶臼山の丘・土塁の輪・河底池）
  yield 1; yasuiSha(rt);
  // 大坂城（遠景。兵は置かない）：冬の陣の和議で二の丸・惣構えを壊され堀を埋められた「裸城」（osaka_far.js）
  osakaFar(rt, { x: CASTLE.x - 26, z: CASTLE.z + 28, s: 2, era: 'summer', land: [[-200, -700, 300, -301]] });
}

// 四天王寺の伽藍の焼け跡：前の年の冬の陣で焼け、建て直しは元和九年（1623）。南大門から北へ中門・塔・金堂・講堂が一直線（四天王寺式）。
// 基壇と礎石・焦げた柱の根だけが残る
const GARAN = [{ z: -20, nx: 3, nz: 2, s: 2.2, base: 0.12 }, { z: -25.5, nx: 4, nz: 4, s: 1.8, base: 0.22 }, { z: -32.5, nx: 5, nz: 4, s: 2.4, base: 0.25 }, { z: -41, nx: 7, nz: 4, s: 2.5, base: 0.2 }];
let charMat = null, earthMat = null, stoneMat = null;
function garanAto(rt) {
  // 礎石は白っぽい花崗岩（城の石の材質では黒い塊に見えた）・基壇は台地の乾いた土の色で低く（のっぺりした灰色の板に見えた・11/8 通し⑥）
  const W = rt.world, stone = (stoneMat ||= new THREE.MeshStandardMaterial({ color: 0xa39d90, roughness: 0.95, metalness: 0 }));
  charMat ||= new THREE.MeshStandardMaterial({ color: 0x75685a, roughness: 1, metalness: 0 });   // 一年雨に晒された炭の灰茶（橋の古材の材質や濃い焦げ色では、黒い筒の列に見えた）
  earthMat ||= new THREE.MeshStandardMaterial({ color: 0x8e7d5f, roughness: 1, metalness: 0 });
  const rock = new THREE.DodecahedronGeometry(0.42, 0), stub = new THREE.CylinderGeometry(0.2, 0.24, 1, 7);
  const spots = [];
  for (const b of GARAN) for (let i = 0; i < b.nx; i++) for (let j = 0; j < b.nz; j++) spots.push({ b, x: SHITENNO.x + (i - (b.nx - 1) / 2) * b.s, z: SHITENNO.z + b.z + (j - (b.nz - 1) / 2) * b.s });
  const stones = new THREE.InstancedMesh(rock, stone, spots.length), posts = new THREE.InstancedMesh(stub, charMat, spots.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  let np = 0;
  spots.forEach((p, k) => {
    const y = W.heightAt(p.x, p.z) + p.b.base;
    m.compose(v.set(p.x, y + 0.08, p.z), q.setFromEuler(e.set(0, k * 1.7, 0)), sc.set(1.1, 0.45, 1.1)); stones.setMatrixAt(k, m);
    // 焼け残った低い柱の根は小さな杭と同じく踏み越える（当たりを置くと伽藍跡で兵が詰まる）。
    // 真っ黒で人の背より高い柱が礎石ごとに並び、黒い墓標の列に見えた（11/8 通し・⑥）→ 低い焦げ茶の根に
    if (k % 4 === 0) { const hh = 0.25 + ((k * 13) % 5) * 0.15; m.compose(v.set(p.x, y + 0.2 + hh / 2, p.z), q.setFromEuler(e.set(((k % 4) - 1.5) * 0.08, 0, ((k % 3) - 1) * 0.1)), sc.set(1, hh, 1)); posts.setMatrixAt(np++, m); }
  });
  posts.count = np;
  for (const o of [stones, posts]) { o.castShadow = true; o.receiveShadow = true; rt.scene.add(o); }
  // 基壇（土を突き固めた低い台。焼けて縁の石が崩れ、角は丸く崩れている）
  for (const b of GARAN) {
    const w = (b.nx - 1) * b.s + 2.4, d = (b.nz - 1) * b.s + 2.4, cz = SHITENNO.z + b.z, hh = b.base + 0.6;
    const geo = new THREE.CylinderGeometry(0.5, 0.62, hh, 8, 1); geo.rotateY(Math.PI / 8); geo.scale(w * 1.08, 1, d * 1.08);
    const g = new THREE.Mesh(geo, earthMat);
    g.position.set(SHITENNO.x, W.heightAt(SHITENNO.x, cz) + b.base - hh / 2, cz); g.receiveShadow = true; rt.scene.add(g);
  }
}
// 安居の天神（菅原道真を祀る小さな社と、白木の鳥居）
let shiraki = null;
function yasuiSha(rt) {
  // 白木の鳥居は黒くしない（橋の古材は頂点の色で塗る材質で、色の無い箱では黒い鳥居に見えた）
  shiraki ||= Object.assign(bridgeWoodMaterial().clone(), { vertexColors: false, color: new THREE.Color(0xd8c4a0) });
  const W = rt.world, wood = shiraki, x = YASUI.x - 7, z = YASUI.z - 10;
  rt.scene.add(dou(W, x, z, 4.2, 3.4, 0, { h: 2.4 }));
  const tz = z + 6.5, y = W.heightAt(x, tz), T = new THREE.Group();
  for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 3.6, 10), wood); p.position.set(sx * 1.5, 1.8, 0); T.add(p); solidCircle(x + sx * 1.5, tz, 0.22); }
  const kasagi = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.26, 0.36), wood); kasagi.position.y = 3.7; T.add(kasagi);
  const shimaki = new THREE.Mesh(new THREE.BoxGeometry(4, 0.2, 0.3), wood); shimaki.position.y = 3.47; T.add(shimaki);
  const nuki = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.18, 0.16), wood); nuki.position.y = 2.75; T.add(nuki);
  const gaku = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.6, 0.18), wood); gaku.position.y = 3.12; T.add(gaku);
  T.position.set(x, y, tz); T.traverse((o) => { o.castShadow = true; }); rt.scene.add(T);
}

const k15_tennoji_okayama = {
  // 11/19 cloud-05（歴史好きの見回り：『真田信繁、討死』の見出しの後に『落ち延びた』とも出た）：天王寺口で討死した将（『大坂御陣覚書』・『本光国師日記』）
  diedHere: ['真田信繁', '大谷吉治'],
  introMapLayout: fujinLayout,
  introMapGround: fujinDraw,
  // 身の回りの合戦の跡（timeslip_field.js）。五月七日（今の六月）の昼。乾いた台地の土埃、最後の野戦の倒れた槍と旗
  timeslip: {
    wet: 0.1, dust: 0.7, trample: 0.45, debris: 1.5, arrows: 1, maxSlope: 0.3,
    grass: 0x80984e, grassTints: [0xffffff, 0xe4e6c0, 0xd0c898], grassH: 1.1, grassLift: 0.2, grassShape: 'blade', tallGrass: 0.8,
    flagColors: [0xe6dfcc, 0x24211e, 0x8e1f16],
  },
  spawn: { x: START.x, z: START.z, heading: Math.PI },
  // 開戦の溜めは置かない（戦の前の話と合わせて三十五秒待たされた。五4「待ちは15秒まで」・critic60）。前の話だけ十秒
  prelude: false,
  // 始まりの札：味方対敵の人数と二三行（五4・critic60）。日付は一行に収める
  //   札は戦の名・年・味方対敵・二三行・始める釦だけ（五4）。人物の欄は置かない（本文が欄に押されて見えなかった）
  introPeople: [],
  // 11/18 クラウド（持ち主・03:47 の回）：真田の二の突撃（段3〜5）で赤備えの将の一太刀 60 が四つ続いて倒れた（act bot 355秒）。この間だけ受ける傷を八割に
  takenMult(rt) { const s = RANK[rt.flags.step] ?? 0; return s >= 3 && s <= 5 ? 0.8 : 1; },
  introText: () => '家康の本陣の前で真田の突撃を止め、退く信繁を安居の天神で討て。',   // 札の二行に収める。人数は上の行に出るので本文に重ねない
  // 行き先は段ごとに地図の場所で固定（三2・critic60「▼の距離が動く」）。頭上の▼は場所の一つだけで、名のある味方（西尾宗次）へ金の▼を付けない（五3）
  actionGuideTarget: () => null,
  routeGuidePriority: () => true,   // 行き先の印を優先し、画面の端の敵将への矢印を出さない
  // 12/23 クラウド k15持ち主（act bot 0237 描かず：岡山口が済んで印が「本陣の前」へ移った後も、行き先の札（goalSignTarget）は岡山口の「秀忠本陣の西口」(64,72) を指したまま。
  //   本人の務め（k1211_jibun.js）はこの札で「着いた」を見るので、本陣の前に立っても段2 が預かりのまま二千百秒止まり任務失敗）→ 岡山口が済んだら札も本陣の前（DEST[2]）。?k1223gs=0 で前
  goalSignTarget: (rt) => { const s = rt.flags.step === 'oka' && rt.flags.oka?.passed && !/[?&]k1223gs=0\b/.test(globalThis.location?.search || '') ? 2 : rt.flags.step; return rt.flags.ending ? null : DEST[s] ? { ...DEST[s](rt), hideAfterArrival: true, arrivalId: s === 2 && rt.flags.step === 'oka' ? 'oka2' : s === 2 && rt.flags._s2sa ? '2sa' : s } : null; },
  pacingCap: 2100,   // 全戦共通の十八分の打ち切りを、この戦は三十五分に（一戦20〜30分。battle_pacing.js）
  thinkFarHalf: 60,     // 11/19 クラウド（持ち主・K374 の重さ）：比叡山と同じ決め。本人から60m より遠い名の無い兵の判断を二コマに一度（生きた兵二千余りに比例する重さを削る。近くの手ざわりと兵の数は同じ）
  playerRegen: 0.012,   // 一戦が二十分を超えるので、退いて息を整える間の戻りを全戦の上限まで（11/8）
  gunFloor: 0.7,   // 鉄砲・矢の傷も少し軽く（毛利の鉄砲に止まったまま十秒で討たれた）
  cutFloor: 0.42,   // 長い戦なので刃の一太刀を少し軽く（11/8）
  meleeGrace: { rate: 0.35, burst: 0.32, interval: 3 },   // 11/8：敵が本陣へ一直線に寄せ、行く手の主人公が四人に一度に斬られて一瞬で倒れた → 一度に受ける刃は命の三割ほどまで   // 刃を受けた後の3秒は次の刃を通さない
  // 見せかけの軍勢・遠くの作り物の戦い・見えない所から湧く小勢は置かない（kaito AA・AF・AV の4・AW の6）
  noReserve: true, noWake: true, noTaishoRaid: true, noFrontFill: true, noDistantBattle: true, noFarFill: true, noAheadFill: true,
  frontlineDensity: false,
  stageGoalsOnly: true,   // 目標は五つの段だけ
  // kaito 11/15 K315「右上に前のような地図を出し、遠くにも軍勢がいると分かり、行けばいる」：右上の地図を戻し、半径を広げて遠くの陣も点で見せる
  mapBack: true, mapRange: 170,
  // 12/10 クラウドか（renraku 12/09 kaito「布陣図は全部このフォーマット」）：全体の地図に茶臼山〔真田〕・岡山〔秀忠〕の ▲ と名・見本は軍の名（?k1210land=0 で前）
  mapLand: () => ({ peaks: [{ name: '茶臼山', x: CHAUSU.x, z: CHAUSU.z }, { name: '岡山', x: 130 * WD, z: 60 * WD }] }),
  mapSides: ['徳川', '豊臣'],
  nameTagVisible: (rt, u) => u !== rt.flags?.nobuU,   // 11/16 K325：信繁には名の札を出さない（兵の「真田信繁だ！」で分からせる）
  nameRange: 280, nameRangeSamurai: true,   // 11/14 K287 クラウドえ：真上・遠目でも陣の名札（備の頭の名）が出る（名札の距離が26〜48mで切れていた）
  // 戦の途中の保存（battle_checkpoint.js・kaito 11/8）：段の始まりを、段の関数を順に流して作り直す。前の段の声・見出しは出さない
  resumeSteps: [
    [1, function (rt) { const F = rt.flags; F.told = true; F.seen = true; this.stage1(rt); }],
    ['oka', function (rt) { this.tadatomo(rt); this.stage2(rt); }],
    [2, function (rt) { const F = rt.flags; if (!F.tadaDone) this.tadatomo(rt); F.oka = { ...(F.oka || {}), s: F.oka?.s || [], n: F.oka?.n || 0, done: true, passed: true }; this.stage2(rt); }],
    [3, function (rt) { this.stage3(rt); }],
    [4, function (rt) { rt.flags.umaUp = true; this.stage4(rt); }],
    [5, function (rt) { this.stage5(rt); }],
    [6, function (rt) { const F = rt.flags; if (F.nobuU?.alive) { try { Object.defineProperty(F.nobuU, 'invuln', { configurable: true, writable: true, value: false }); } catch (e) { /* そのまま */ } rt.army.kill(F.nobuU, null); } if (F.step !== 6) this.stage6(rt, false, YASUI); }],
    [7, function (rt) { this.stage7(rt); }],
  ],
  // 続ける所：段の行き先の十四メートル手前（本陣の側＝南）
  resumeAt: (rt, step) => { const d = step === 'oka' ? null : DEST[step]?.(rt); return d ? { x: d.x, z: d.z + 14, heading: Math.PI } : null; },
  // 戦の前の話の間は、近くの名のある味方（小笠原秀政）へ「ついて行く」印を出さない。人の頭の▼に字を添えない（物差し 五-1）
  goalSignOff: (rt) => !rt.flags.step,
  goalSignUnitNoLabel: true,
  // 11/9 kaito 四4：小さな隊が崩れただけで「敵は総崩れじゃ」と出た（大軍が来る前・真田の突撃の前）。この戦の崩れの声は一手の崩れとして言う
  battleVoices: { lines: { ally: { rout: ['一手が崩れた！', '敵の一手が退くぞ！', 'あの手は崩れた。次が来るぞ！'] } } },
  sides: { a: { name: '徳川方', mon: 'tokugawa', faction: 'tokugawa' }, b: { name: '豊臣方', mon: 'toyotomi', faction: 'toyotomi' } },
  realCap: REAL_CAP,
  reserveOk: (rt, p) => Math.abs(p.x) < 152 && Math.abs(p.z) < 152 && !(p.x > 64 * WD && p.x < 96 * WD && p.z > 76 * WD && p.z < 104 * WD) && !(p.x > -58 * WD && p.x < -22 * WD && p.z > 156 * WD && p.z < 186 * WD),   // 11/14 クラウドす K287：陣幕（岡山口の将軍 (30,90)・家康の本陣）の上や脇に新手の備を置くと、布に当たって徳川の新手7人が (24,86) で一点に重なった→幕と隊の幅の半分の内には置かない   // 11/14 K278：南の端（z 177〜203）に新手が出て枠の外へ押し戻され、一点に重なる・6m飛ぶ（act bot 2342）
  taisho: { a: { name: '徳川家康', def: true }, b: { name: '真田信繁', def: true } },
  // 11/12 kaito 遊び5-29：伝令の騎馬が徳川の陣（本陣・旗本・二陣・先手の後ろ）を駆け巡る。大坂城への一本道でなく陣の中の輪を走る
  courierPath: [[HON.x + 6, HON.z + 14], [HON.x + 22, HON.z - 6], [HONF.x + 24, HONF.z - 22], [FRONT.x + 12, FRONT.z + 36], [FRONT.x - 14, FRONT.z + 44], [HONF.x - 16, HONF.z - 6], [HON.x - 18, HON.z + 10], [HON.x + 6, HON.z + 14]],
  courierN: 4,
  // K019：bot の記録に旗本の鉄砲の一斉射撃の回数と落とした騎馬の数を出す（playbot.js rep.botStat）
  botStat(rt) { const F = rt.flags; const H = hataTaore.STAT; return `K325 毛利 止まり${MP.STAT.stopT ?? '—'}秒・割った${MP.STAT.breakT ?? '—'}秒（${MP.STAT.causes.join('・')}）・組み直し${MP.STAT.rgN}回・東の戦線${MP.STAT.front2 ? '有' : '無'}・本陣へ寄り${MP.STAT.protect}回・本陣の危うさ最大${HR.STAT.max}・隙間へ${HR.STAT.gapN}回・組み直し${HR.STAT.rgN}回（毛利の口${HR.STAT.gapMori}・旗の倒れた口${HR.STAT.gapFlag}・横の相手を外す${HR.STAT.sideDrop}）・速さ四段${HR.STAT.pace.join('/')}・隊形の保ち${HR.STAT.keeps.join('→')}・楔${HR.STAT.wedge ? '組んだ' : '—'}・本陣の前へ最も近く${HR.STAT.minHon ?? '—'}歩・毛利の段${(HR.STAT.mph || []).join('>')}・毛利の口${HR.STAT.hole || '—'}・食い止め${HR.STAT.held ? '済' : '—'}・本陣の慌て段${HP.STAT.lv}（${Object.entries(HP.STAT.at).map(([k, v]) => k + '=' + v + '秒').join(' ')}）・馬廻${HP.STAT.uma}騎・陣幕${HP.STAT.folded ? '畳んだ' : '—'}・使番の足×${HP.STAT.cs}・旗本の一斉射撃${VOL.n}回・落とした騎馬${VOL.kill}騎（鉄砲の少なさ${VOL.gunMin ?? '—'}・騎馬の一番近く${VOL.minD ?? '—'}m）・倒れた徳川の旗${H.fell}本（列へ一番近づいた敵${H.minD ?? '—'}m）・毛利の新手${F.rfE || 0}組`; },
  // 12/19 クラウド k15持ち主（act bot --mobile 0536・0543：199秒「毛利の新手」(124,-270)・316秒「真田の騎馬の新手」(-226,-354) が戦場の外へ出て、端 -254 へ「一息で飛んだ」15〜16回）：
  //   新手を端の群れへ移す時のずれを持ち場から測っていた（spawn_hide.js F11 の見立て・伏見と道明寺と同じ）。天王寺・岡山も F11 の直しを既定で入れる（?f11edge=0 で前）
  f11Edge: true,
  moveLim: Math.round(260 * WD),   // 11/15 クラウドわ（K315）：本物の兵を出す所の枠（battle_army_kit・battle.js は def の方を読む）も world.moveLim と同じに
  world: {
    noboriSam: true,   // 11/15 K292 クラウドさ：名の無い徒の侍も幟を負う（徳川の先手の上に家の旗の林。units.js）
    noboriBand: 2, blockForm: true,   // 11/14 K292 クラウドせ 14:10：司令塔「塊ごとに同じ幟を10本以上・備を厚い四角に」で四人に一人→二人に一人・blockForm（units_group.js layout）。元：K292 クラウドせ：無名の足軽・鉄砲の四人に一人を高さのそろった幟に。備ごとに頭の上の旗の帯を作る（図鑑の天王寺の絵）
    seed: 1615507,
    southSun: false,   // 11/19 K365：南の日（既定）の外。前の日のまま
    drawLow: true,   // 携帯の描く解像度を .7/.6 に（実機 46→34ms。K073）
    tabaLite: true,   // 11/15 K073：携帯は 14m より先の竹束を軽い形に（一つ 4308 三角の束が前に 42 並ぶ。taketaba.js）
    noFake: true,   // 11/13 K285：見せかけの兵（addDistantArmy・addClash）を一人も出さない。映る兵は全員 戦の中の本物
    fakeNear: 25, fakeNearOk: true,   // 11/12 司令塔：軽い大軍を本物の兵の 25m 後ろから描き、陣の厚みを見せる（台帳 K001。world.js）
    time: 'day',
    // 11/14 K292 クラウドせ：場面の霧の端が兵を描く遠さ（80m）に縛られ 92m で乳白に洗い、中景の家ごとの旗の色が消えていた。
    //   五月の晴れた上町台地の空気の見通し（約三百m）へ霧だけを離す。兵を描く遠さ・数は変えない（world_update.js clearAir）
    // 11/14 K073：携帯は澄んだ空気を外す（霧の端が150mへ延びると、霧の手前は立体の決まり（flat_rule）で 90〜140m 先の武将二十数人まで骨入りの人になり、描く回数が倍に＝実機 50ms）
    clearAir: !isTouch, fogFar: 170,
    dayBounce: 1.3, bounceGround: 0x6a5a44,   // 11/13 MB二（台帳 K033・司令塔「兵が黒い塊」）：五月の昼の地面の照り返しを強め、兵の陰の面（具足の胴・顔）に光を回す。影の数は増やさない
    groundHalf: Math.round(300 * WD),
    moveLim: Math.round(260 * WD),   // 11/15 クラウドわ（K315「戦場をもっと広く・各軍勢を本当の距離に」）：兵の歩ける枠を 176 から 260 へ（地面は 300・標高は ±2400m で足りる）。西の端の伊達・後詰・城の前の豊臣の塊を枠の内に置く
    overheadViewFar: 900,   // 11/14 クラウドせ（K287①）：真上の布陣の写真で地面の端と外の白い空白が見えた（描く遠さ150mで地面が欠けた）。真上の時だけ900mまで描き、外の野（farLand）までつなぐ
    // 上町台地は大坂の南の平らな台地。地図の外を丘にせず、山並みは生駒・葛城が遠くに低く霞むだけ（四5・critic60「すぐ脇に高い山並み」）
    farReliefScale: 0.12,
    mountainScale: 0.14, mountainHaze: 0.88,
    height,
    paths: ROADS,
    tint(x, z, h, c) {
      for (const r of ROADS) if (distToPolyline(x, z, r) < 2.6) { c.setRGB(c.r * 0.5 + 0.21, c.g * 0.5 + 0.18, c.b * 0.5 + 0.12); return; }
      if (h < 1.4) { c.setRGB(c.r * 0.55 + 0.08, c.g * 0.62 + 0.12, c.b * 0.6 + 0.08); return; }
      const p = 0.5 + 0.5 * Math.sin(x * 0.07 + 1.3) * Math.cos(z * 0.06);
      c.setRGB(c.r * (0.8 + p * 0.2) + 0.05 * p, c.g * (0.84 + p * 0.16), c.b * 0.8);
    },
    clear: (x, z) => ROADS.some((r) => distToPolyline(x, z, r) < 6) || near({ x, z }, HON, 24) || near({ x, z }, HONF, 24) || near({ x, z }, HON2, 16) || near({ x, z }, YASUI, 14) || near({ x, z }, CHAUSU, 18) || near({ x, z }, ECHI, 16) || near({ x, z }, FRONT, 26) || (Math.abs(x - SHITENNO.x) < 18 && z < SHITENNO.z - 12 && z > SHITENNO.z - 49) || near({ x, z }, { x: CHAUSU.x + 15, z: CHAUSU.z - 12 }, 11) || near({ x, z }, { x: YASUI.x - 7, z: YASUI.z - 6 }, 7),
    trees: isTouch ? 110 : 320,   // 11/13 K073：実機の三角形の約三分の二は野の木（一本 約650 三角形）。携帯は本数を三分の一に
    // 11/8 critic60 八1・九5：野の木に杉を混ぜない（遠くの杉が白く透けたお化けに見えた）。松と楠（雑木）だけ
    treeMix: { sugi: 0.04, matsu: 0.66 },
    // 11/8 critic60 八1・四1：逆光の近い味方の足軽が真っ黒な影の人形に見えた。兵の面の補光を少し上げる
    unitCloudFill: 0.75,   // 11/9 kaito 四12「兵の色が暗すぎて黒い」
    tufts: 2600,
    treeDensity: (x, z) => {
      if (near({ x, z }, SHITENNO, 26)) return 1.2;     // 四天王寺の森
      if (near({ x, z }, YASUI, 22)) return 1;           // 安居の天神の杜
      if (x < -70 * WD && z > -60 * WD && z < 195 * WD) return 0.05;   // 真田の寄せ道
      return x > -130 * WD && x < 190 * WD && z > -120 * WD && z < 235 * WD ? 0.08 : 0.5;
    },
    // 四天王寺の森は焼けた伽藍の東西に残る。安居の天神の杜は社の後ろ（北）
    //   上町台地の寺社の杜は松と楠（杉の山の森ではない）。遠くの杉が白く透けたお化けに見えた（critic60。透けは共通の木の作り＝real_common へ）
    groves: [{ x: SHITENNO.x - 22, z: SHITENNO.z - 28, r: 10, n: 12, kind: 'matsu' }, { x: SHITENNO.x + 38, z: SHITENNO.z - 28, r: 8, n: 10, kind: 'matsu' }, { x: YASUI.x - 8, z: YASUI.z - 20, r: 8, n: 12, kind: 'broad' }],
    fleeOut: (x, z, team) => (team === 1 ? z < -200 * WD : z > 240 * WD),
  },

  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    yield 1; yield* timeslipFieldK(rt);
    // 11/13 K287：本多の先手の前に竹束の鉄砲の列と柵、毛利の前に倒木の逆茂木（kaito 二枚目の絵）。兵は足さない
    yield 1; try {
      yield 1; rt.flags.jinchi = yield* buildFieldworksK(rt, { team: 0,
        tabas: [{ pts: [[FRONT.x - 30, FRONT.z - 10], [FRONT.x + 30, FRONT.z - 10]], facing: 0 },
          // 11/14 クラウドさ K287：家康の本陣の前（陣幕の手前・z121）にも竹束の列。真田の寄せる側（南）を向け、中の口（x -46〜-34）は空ける。据えた束は当たりなし（tabaSolid 無し）で道を塞がない
          { pts: [[HON.x - 20, HON.z - 9], [HON.x - 6, HON.z - 9]], facing: 0 }, { pts: [[HON.x + 6, HON.z - 9], [HON.x + 20, HON.z - 9]], facing: 0 }],
        fences: [{ pts: [[FRONT.x - 40, FRONT.z - 16], [FRONT.x - 6, FRONT.z - 16]], hp: 300, gaps: [2] }, { pts: [[FRONT.x + 6, FRONT.z - 16], [FRONT.x + 40, FRONT.z - 16]], hp: 300, gaps: [3] }],   // 11/14 クラウドせ K074：柵の中ほどにも出入りの口（一続きの34mの柵に両軍が押し付けられ (-57〜-66,24) で二十秒止まった）
        abatis: [{ pts: [[SHITENNO.x - 36, SHITENNO.z + 22], [SHITENNO.x + 36, SHITENNO.z + 22]], facing: 0 }] });
    } catch (e) { /* 野の作りが置けなくても戦は続ける */ }
    yield 1; try { tabaBatch.install(rt, rt.flags.jinchi && rt.flags.jinchi.tabas); } catch (e) { console.warn('k15 taba batch', e); }
    // 段が変わる時の中央の青い札は右上の任務と同じ字で、874×402 では任務の札の下の端（y≒180）と左下の命の札に重なっていた（11/11 見回り）。
    // 青い札は出さず、残る中央の知らせは任務の札の左の細い帯（上の方）に置く。この戦だけに効かせる。
    if (typeof document !== 'undefined' && !document.getElementById('k15-cc-style')) {
      const st = document.createElement('style'); st.id = 'k15-cc-style';
      st.textContent = `
html:root body #hud:has(#h-prog[data-battle="k15_tennoji_okayama"]) #center-call { left:30vw; right:auto; top:calc(48px + env(safe-area-inset-top,0px)); width:32vw; }
html:root body #hud:has(#h-prog[data-battle="k15_tennoji_okayama"]) #center-call .cc.blue { display:none !important; }
html:root body #hud:has(#h-prog[data-battle="k15_tennoji_okayama"]) #center-call .cc { max-width:100%; box-sizing:border-box; padding:4px 6px; font-size:16px; line-height:1.35; letter-spacing:0; }`;
      yield 1; document.head.appendChild(st);
    }
    { const P = rt.player, td = P.takeDamage, k = rt.def.cutFloor, kg = rt.def.gunFloor || 1; P.takeDamage = function (a, s) { const m = this.u.hitKind === 'gun' || this.u.hitKind === 'arrow'; if (s && !s.isStruct && a > 0) { const cap = (this.u.maxHp || 100) * 0.3; if (this._k15T !== rt.t) { this._k15T = rt.t; this._k15A = 0; } a = Math.max(0, Math.min(a * (m ? kg : k), cap, cap - this._k15A)); if (m && this.u.hp < (this.u.maxHp || 100) * 0.5) a = Math.min(a, (this.u.maxHp || 100) * 0.2); this._k15A += a; if (!a) { this.u.hitKind = null; return 0; } } const mh = this.u.maxHp || 100, blade = !m && s && !s.isStruct && s.team !== this.u.team, h0 = this.u.hp, r = td.call(this, a, s); return blade && r > 0 ? Math.min(r, h0 < mh * 0.3 && this.lastHit?.back ? mh * 0.06 : h0 < mh * 0.5 || this.lastHit?.back ? mh * 0.125 : Math.max(mh * 0.125, h0 - mh * 0.15)) : r; }; }   // 11/28 16:20 クラウド k15持ち主 K582（act bot --mobile 1611：370秒 命52 で退く背を明石全登の別働隊の侍に37斬られ命15、378秒 横から倒れた）：背からの一太刀は命が半ば以上でも命の八分の一まで   // 11/28 14:15 クラウド k15持ち主 K582（act bot --mobile 1349：段3 の271〜284秒、命三割を切って退く背を赤備えの騎馬と武将に八分の一ずつ四度斬られ倒れた）：命が三割を切った時の背からの一太刀は命の六分まで（前からの太刀・敵の数と強さは変えない）   // 11/28 クラウド k15持ち主 K582（act bot --mobile 1200：329秒 命37 で背後二十九m の毛利の新手の鉄砲の一発35＝命2、342秒 退く所を赤備えの騎馬で倒れた）：命が半ばを切ったら鉄砲・矢の一発も命の二割まで（刃の八分の一と同じ手・敵の数と狙いは変えない）   // 11/21 K582（act bot --mobile 1809：336秒 段4 真田の赤備えの武将の一太刀を十秒に三度で倒れた）：命が半ばを切ったら刃の一太刀は命の八分の一まで（伊賀の門の段と同じ・敵の強さと斬り合いの数は変えない。重い一太刀の床＝命の六割は本の takeDamage の後に効くので、返す量の方を抑える。半ば以上の時も一太刀で命の一割半より下へは落とさない＝1957：命66 から赤備えの武将の60で倒れた）   // 11/9：三方から寄せる敵に囲まれ、同じ一瞬に六人の刃で五十二から零に → 一瞬に受ける傷の合わせも命の三割まで   // 11/8：真田の騎馬が増え、馬の当たりと刃の重なりで一息に討たれた → 一つの傷は命の三割まで   // 受ける量そのものを減らす（11/8：前は減らした値を返すだけで、命には効いていなかった）   // 刃の一太刀を def.cutFloor 倍に（この戦だけ）
    const F = rt.flags, S = Math.PI;
    F.step = 0; F.ek = 0; F.ak = 0; F.ending = false;
    // 11/9 kaito 四22：馬が隣にあるなら、馬に乗った状態で始める（前は乗っていても降ろしていた）
    yield 1; { const P = rt.player, L = P.loose; if (P.canRide && !P.mounted && L && L.mode !== 'fled' && P.u && Math.hypot(L.x - P.u.pos.x, L.z - P.u.pos.z) < 3.2) P.toggleMount(); }
    yield 1; yield* sceneryK(rt);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; installOkayama(rt, this);   // 岡山口の段（k15/okayamaguchi.js）：毛利の先手の後、真田の突撃の前に入る
    yield 1; k15SoundSetup(rt);   // 音と声（k15/sound.js）
    hataTaore.install(rt, { HON, HONF, CHAUSU });
    jindate.install(rt, { FRONT, NIJIN, HON, HONF, SHITENNO, CHAUSU, ECHI });

    // ---- 徳川方：大御所の本陣（旗本の侍に囲まれて床几に座る。床几の主の前で近臣の正純は馬を下りる）・旗本の二の備・本多忠朝の先手・自分の手勢 ----
    yield 1; Object.assign(VOL, { n: 0, kill: 0, gunMin: null, minD: null });
    yield 1; F.hon = yield* allyGroupK(rt, { faction: 'tokugawa', name: '大御所の旗本', anchor: { x: HON.x, z: HON.z + 5 }, facing: S,   /* 11/18：置き場が陣幕の前の布の線（z165）で、45秒に旗本7人が幕の口で一点に重なった（act bot）→幕の内の真ん中へ */ width: 9, aggro: 16, seekRange: 20, order: 'hold', fixed: true, noRout: true, fullStrength: true, morale: 100 },
      [sq(TOKU, 'busho', 1, { name: '徳川家康', invuln: true, horse: true }), sq(TOKU, 'busho', 1, { name: '本多正純', invuln: true, horse: true, hat: 'kabuto_m', flag: 'honda' }),
        sq(TOKU, 'samurai', 20), sq(TOKU, 'gun', 8)]);   // 本物の兵の枠（二百五十）の内で二陣を置くため少し減らし、厚みは後ろの軽い大軍で見せる
    yield 1; F.ieyasu = F.hon.units.find((u) => u.name === '徳川家康');
    if (F.ieyasu) F.ieyasu._crouch = true;   // 床几に腰を下ろす
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    if (F.ieyasu) F.seat = { x: F.ieyasu.pos.x, z: F.ieyasu.pos.z };   // 11/17 K359「家康が歩いている」：床几の場（③で馬に乗るまで動かさない）
    // 馬は後ろに引かせておき（降りて床几へ）、本陣が危うくなったら乗って退く（docs/k15_crisis_spec_1108.md「家康が実際に馬で退く」）
    if (F.ieyasu?.mounted && rt.army.setMounted) { try { rt.army.setMounted(F.ieyasu, false); } catch (e) { /* 馬が無くても戦は進む */ } }
    // 11/8 kaito：家康が討たれたら負け（本陣が破られた数で負けにしない）。旗本に守られ、厚い具足で討たれにくい
    yield 1; if (F.ieyasu) { F.ieyasu.invuln = false; F.ieyasu.hp = F.ieyasu.maxHp = Math.round((F.ieyasu.maxHp || 190) * 9); }
    yield 1; F.hata2 = yield* allyGroupK(rt, { faction: 'tokugawa', name: '旗本の二の備', anchor: { x: HON.x - 8, z: HON.z - 24 }, facing: S, width: 10, aggro: 16, seekRange: 20, order: 'hold', fixed: true, noRout: true, fullStrength: true, formation: 'yari' },
      [sq(TOKU, 'samurai', 8), sq(TOKU, 'ashigaru', 7), sq(TOKU, 'gun', 3)]);
    // 二陣（榊原康勝・仙石忠政ら）：先手と本陣の間に陣し、先手を破った敵を受け止める（11/8 陣の厚み。本陣まで陣が何重にも）。敵が二十m 先まで来たら二陣も槍を合わせる（11/11 見回り：敵を前に突っ立つ・kaito 四5）
    yield 1; F.nijin = yield* allyGroupK(rt, { faction: 'tokugawa', name: '榊原康勝の二陣', anchor: { x: NIJIN.x, z: NIJIN.z }, facing: S, width: 12, aggro: 22, seekRange: 28, order: 'hold', fixed: true, noRout: true, fullStrength: true, formation: 'yari' },
      [sq(HONDA, 'busho', 1, { name: '小笠原秀政', hat: 'kabuto_m', horse: true, flag: K1211OG ? 'miyoshi' : null }),   // 小笠原は三階菱の家。図では三の列（榊原・保科の並び）。葵の旗は持たせない
      // 12/11 クラウドか（天王寺の関所で物差しの戦が「指物無し 4」＝背に旗の無い小笠原秀政）：三好と同じ三階菱（小笠原の本家の紋）の指物を差す。?k1211og=0 で前
        sq({ armor: TOKU.armor, flag: 'sakakibara' }, 'busho', 1, { name: '榊原康勝', hat: 'kabuto_m', horse: true }), sq({ armor: TOKU.armor, flag: 'sakakibara' }, 'samurai', 4), sq({ armor: TOKU.armor, flag: 'sakakibara' }, 'ashigaru', 10), sq({ armor: TOKU.armor, flag: 'sakakibara' }, 'gun', 3)]);
    yield 1; F.nijin.defMult = 1.2; F.nijin.dmgMult = 0.6;
    // 二陣は後詰の構え（g.reserve）：本人が先手で斬り合うと「一緒に突っ込む」（ally_charge.js）が二陣まで attack にし、四十六m 先の敵へ届かず持ち場で二十秒ずつ立ち尽くした（11/11 act bot 18回）。
    // 前の備が崩れる・減るまでは持ち場で槍を構え、二十二m に来た敵とだけ槍を合わせる。助け（本陣へ戻れ）・追い討ちはこれまでどおり筋書きが動かす
    F.nijin.reserve = true;
    yield 1; F.honda = yield* allyGroupK(rt, { faction: 'tokugawa', name: '本多忠朝の先手', anchor: { x: FRONT.x, z: FRONT.z }, facing: S, width: 12, aggro: 14, seekRange: 30, morale: 95, noRout: true, fixed: true, fullStrength: true, formation: 'yari' },
      [sq(HONDA, 'busho', 1, { name: '本多忠朝', hat: 'kabuto_m', horse: true }), 

        sq(HONDA, 'samurai', 5), sq(HONDA, 'ashigaru', 14), sq(HONDA, 'gun', 5)]);
    yield 1; F.mine = yield* allyGroupK(rt, { faction: 'tokugawa', name: '手勢', anchor: { x: START.x + 4, z: START.z - 2 }, facing: S, width: 10, aggro: 14, seekRange: 20, noRout: true, fixed: true, fullStrength: true, formation: 'yari' },
      [sq(TOKU, 'samurai', 4), sq(TOKU, 'ashigaru', 12), sq(TOKU, 'gun', 3)]);
    // 松平忠直の越前勢：初めから茶臼山の正面（南）に陣し、真田と向き合う（史実の布陣。忠直と西尾宗次は馬上）
    yield 1; F.echizen = yield* allyGroupK(rt, { faction: 'tokugawa', name: '松平忠直の越前勢', anchor: { x: ECHI.x, z: ECHI.z }, facing: S, width: 12, aggro: 12, seekRange: 16, order: 'hold', noRout: true, fixed: true, fullStrength: true, formation: 'yari' },
      [sq(TOKU, 'busho', 1, { name: '松平忠直', invuln: true, hat: 'kabuto_shika', horse: true }), sq(TOKU, 'busho', 1, { name: '西尾宗次', invuln: true, hat: 'kabuto_m', horse: true }),
        sq(TOKU, 'samurai', 5), sq(TOKU, 'ashigaru', 8), sq(TOKU, 'gun', 4)]);
    yield 1; F.echizen.dmgMult = 0.45;
    F.echizen.stay = true;   // 物見の主人公が茶臼山に寄っても、越前勢は持ち場を離れて真田へ掛からない（一緒に突っ込む ally_charge が正午前に越前と真田をぶつけた）
    yield 1; for (const g of [F.mine, F.honda, F.hata2]) { g.defMult = 1.15; g.dmgMult = 0.6; }
    F.hon.dmgMult = 0.6; F.hon.defMult = 1.5;   // 旗本は厚い具足の侍。崩れにくい
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    const n = Math.min(12, RANKS[rt.G.rank || 0]?.squad || 0);
    if (n) rt.makeSquad({ x: START.x - 4, z: START.z + 4 }, S, [{ kind: 'spear', n }]);

    // ---- 豊臣方：四天王寺の南門の前の毛利勝永の先手・茶臼山の真田（初めは丘の上で待つ） ----
    yield 1; F.mori = yield* enemyGroupK(rt, { fixed: true, faction: 'toyotomi', name: '毛利勝永の先手', ...ck1(16, 10), anchor: { x: SHITENNO.x, z: SHITENNO.z + 8 }, facing: 0, width: 10, aggro: 10, seekRange: 20, order: 'hold', morale: 95, formation: 'yari' },
      [sq(MORI, 'cavalry', 6), sq(MORI, 'samurai', 8), sq(MORI, 'ashigaru', 21), sq(MORI, 'gun', 9)]);   // 11/9 kaito 四2・10：勝永の騎馬が先に立ち、鉄砲も厚く   // 11/8 kaito：勝永が前線に立ち、大勢がまとまって中央を突破してくる
    // 11/16 kaito K351「本人が前に立って突っ込むから一番先に狙われ、すぐ討ち取れる」：勝永は先手（配下）に入れない。先手が本多の第一線を割った後（tadatomo）、本隊の旗本を連れて突っ込む   // 11/16 MacBook天王寺-厚み（K315「名のある武将は全員馬に」）：開戦の撃ち合いで勝永の馬が撃たれ徒になっていた（t=25 で徒）。勝永は馬上のまま押す
    yield 1; F.sanada = yield* enemyGroupK(rt, { fixed: true, faction: 'toyotomi', name: '真田の赤備え', ...ck(18, 12), anchor: { x: CHAUSU.x - 2, z: CHAUSU.z - 2 }, facing: 0.6, width: 26, aggro: 4, seekRange: 6, order: 'hold', morale: 100, noRout: true },   // 11/16 クラウドせ K168：東の端の騎馬が河底池（meijo.js・(-99〜-83,-12〜-4)）の水の上に立っていた→西へ4m・南へ6m 寄せて池の縁の外に
      [sq(SANADA, 'busho', 1, { name: NAMES.otani, horse: true, hat: 'kabuto_m' }), sq(SANADA, 'cavalry', 18), sq(SANADA, 'samurai', 5), sq(SANADA, 'ashigaru', 4), sq(SANADA, 'gun', 6)]);   // 11/9 kaito 四3・5・10：騎馬と鉄砲を増やし、大谷吉治は馬で隊と駆ける（徒で取り残され突っ立った）   // 11/8 kaito：真田は騎馬を増やす
    // 大谷吉治（大谷吉継の子）は真田の手に加わり、この日討死した（史実）。②で主人公が首を狙う将。家臣が必死に守る
    yield 1; F.otaniU = F.sanada.units.find((u) => u.name === NAMES.otani);
    if (F.otaniU) F.otaniU.hp = F.otaniU.maxHp = Math.round((F.otaniU.maxHp || 100) * 1.6);
    yield 1; F.nobu = yield* enemyGroupK(rt, { fixed: true, faction: 'toyotomi', name: '真田信繁の旗本', anchor: { x: CHAUSU.x - 4, z: CHAUSU.z - 14 }, facing: 0.6, width: 20, aggro: 4, seekRange: 6, order: 'hold', morale: 100, noRout: true },
      [sq(SANADA, 'busho', 1, { name: '真田信繁', invuln: true, horse: true, hat: 'kabuto_sanada' }), sq(SANADA, 'cavalry', 18), sq(SANADA, 'samurai', 8)]);   // 11/9 kaito 四3：信繁の率いる最初の隊が少なすぎた（騎馬10→18）
    yield 1; F.nobuU = F.nobu.units.find((u) => u.name === '真田信繁');
    // 11/9 kaito 四7「信繁の HP が多すぎる（攻撃されても死なない）」：命を三割減らし、深手（命の三割五分）を負えば、④なら安居の天神へ退く。②③はよろめいて「浅手じゃ」と踏み止まる
    if (F.nobuU) {
      const D = this, N = F.nobuU;
      N.hp = N.maxHp = Math.round((N.maxHp || 190) * 0.7);
      N.onWound = () => {
        if (F.ending || !N.alive) return;
        // 11/15 K325：④で深手でも退かない（信繁は30秒の食い止めの後に退く。主人公に討たせない）
        N.hp = N.maxHp * 0.55; N.stagger = 0.8;
        if (!(F.nwT > rt.t)) { F.nwT = rt.t + 10; rt.say('真田信繁', '浅手じゃ。まだ退かぬ！', 2.6); }
      };
    }
    yield 1; for (const g of [F.sanada, F.nobu]) g.noFrontline = true;
    // 物見の主人公が寄っても、茶臼山の備えは持ち場を離れない（一緒に突っ込む ally_charge が隊ごと攻めに出した）
    for (const g of [F.sanada, F.nobu, F.mori]) g.stay = true;
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    selfGuard(F.hon, F.hata2, F.nijin, F.honda, F.echizen, F.mori, F.sanada, F.nobu);
    // 12/12 18 UTC クラウド k15持ち主（_f19 ADDLOG 200秒・描かず・874×402：104.4秒 使番の騎馬が作り置き一騎の後に出て 30ms）：
    //   自分の側の使番を支度でさらに二騎作り置く（denrei.js prewarmRunner・設楽原・諏訪原と同じ。数・出る時は同じ）。?k1212tr=0 で前
    yield 1; if (!(typeof location !== 'undefined' && /[?&]k1212tr=0/.test(location.search))) try { prewarmRunner(rt, 0, rt.player?.group?.faction || 'tokugawa', 2); } catch (e) { /* 出る時に作る */ }

    // 目標に名を挙げた敵将と真田の旗本は、初めから分かっている（伏せ字で目標が「見えぬ敵の陣を物見する」に化けた。三1・十1・critic60）
    for (const n of ['真田信繁', '毛利勝永']) revealName(rt, n);
    rt.enemyIntel.camp = true;
    // 戦の前の話（大御所の本陣）。待ちは十秒（五4）
    rt.setPhase('brief');
    rt.after(0.3, () => rt.say('徳川家康', '秀頼が城を出ぬなら、今日で終いじゃ。天王寺口はわしが受け持つ', 3.4));
    yield 1; rt.after(3.8, () => rt.say('本多正純', '岡山口は将軍様。井伊・藤堂・前田が付いておりまする', 3));
    rt.after(6.9, () => rt.say('本多忠朝', '先手はこの忠朝が承る。冬の陣の恥を、今日の槍で雪ぐ', 3));
    chausuyama(rt, { DEST, next: () => this.stage1(rt) });   // 茶臼山の布陣・物見（十秒の話の後、物見の場へ。着くか時が来れば①へ）
  },

  // 0.7 物見の続き：茶臼山の麓の畦まで出て赤備えの数を見届け、本多忠朝の陣へ戻って知らせる（真田の物見の鉄砲組が追い払いに下りて来る）
  scoutRun(rt) {
    const F = rt.flags;
    if (F.ending || F.step === 0.7 || F.step >= 1) return;
    F.step = 0.7; F.tS = rt.t; F.seeT = 0;
    rt.unmark('k15');
    rt.obj('main', '赤備えを見届け、本多へ知らせる', 'main');
    rt.marker('k15', () => DEST[0.7](rt), () => DEST[0.7](rt).label);
    rt.say(NAMES.tadatomo, '赤備えの数が知れぬ。麓の畦まで寄って、しかと数えて参れ', 3.2);
    rt.after(6, () => {
      if (F.step !== 0.7 || F.ending) return;
      F.scout = enemyGroup(rt, { fixed: true, faction: 'toyotomi', name: '真田の物見', anchor: { x: CHAUSU.x + 14, z: CHAUSU.z + 14 }, facing: 2.2, width: 6, aggro: 16, seekRange: 22, order: 'attack', morale: 90 },
        [sq(SANADA, 'samurai', 3), sq(SANADA, 'ashigaru', 5), sq(SANADA, 'gun', 3)]);
      F.scout.anchor = { x: MIRU.x - 2, z: MIRU.z - 2 }; F.scout.noFrontline = true;
    });
  },
  tick07(rt, dt, P) {
    const F = rt.flags;
    if (!F.seen) {
      if (near(P, MIRU, 7)) F.seeT += dt;
      if (F.seeT > 3) { F.seen = true; rt.say(nm(rt), '赤備えはおよそ三千五百、丘の裏に馬を伏せておる……', 3.2); rt.after(3.4, () => rt.say(nm(rt), '本多の陣へ知らせに戻る！', 2.4)); sfx('taiko', 0.4); }
    } else if (!F.told && near(P, DEST[0.7](rt), 7)) {
      F.told = true;
      rt.award((t) => t.side.push('茶臼山の麓で赤備えの数を見届けた'), '赤備えの数を知らせた');
      rt.say(NAMES.tadatomo, '三千五百か。よう見た。……毛利の手が動いたぞ、構えよ！', 3.4);
      if (F.scout && !F.scout.routed) flee([F.scout]);
      rt.after(3.6, () => { if (F.step === 0.7 && !F.ending) this.stage1(rt); });
    }
    // 畦へ出なくても、正午には毛利の手が撃ちかけて戦が始まる（二5）
    // kaito 12/11（kaito_play_1211.md 17）：立つだけで九十秒たつと物見が済んでいた。畦で赤備えを数えた（seen）後だけ、正午の撃ちかけで①へ（?k1211_17=0 で前）
    if (!F.told && rt.t - F.tS > 90 && (F.seen || K1211_17_OFF)) { F.told = true; if (F.scout && !F.scout.routed) flee([F.scout]); this.stage1(rt); }
  },
  // ① 四天王寺の南で毛利勝永の先手を食い止める（途中で本多忠朝が討たれ、勝永の本隊が出る）
  stage1(rt) {
    const F = rt.flags;
    F.step = 1; F.tS = rt.t;
    rt.setPhase('battle');
    sfx('horagai', 0.8); rt.after(1.2, () => sfx('taiko', 0.8));
    rt.banner('豊臣方の総出撃', '慶長二十年五月七日　正午　天王寺口');
    rt.obj('main', '毛利勝永の先手を食い止める', 'main');
    F.s1 = [F.mori]; F.n1 = F.mori.count; F.hondaN0 = F.honda?.count || 0;
    rt.marker('k15', () => DEST[1](rt), () => DEST[1](rt).label);   // 行き先は場所で固定（三2）
    if (!rt.markers.some((m) => m.id === 'moriMark')) rt.marker('moriMark', () => { const g = F.mori; if (!g || !g.units.some((q) => q.alive)) return null; const c = g.center(); return { x: c.x, z: c.z }; }, '毛利の先手', { red: true, h: 3 });   // 相手は頭上の赤い印（真田ではなく毛利）
    tennojiguchi.install(rt, { F, sq, FRONT, SHITENNO, HONDA, TOYO });
    F.mori.defMult = 1.7; F.mori.dmgMult = 1.4; F.mori.dmgMultPlayer = 1;   // K351：配下の先手が本多の第一線を壊して口を開ける（1.1→1.4）   // 勢いのある塊。先手に当たってすぐ溶けず、押し込んで中央を破る
    F.mori.noRout = true;   // 崩れて逃げず、斬り減らすまで押す（崩れで段がすぐ済んだ）
    // 11/8 kaito：敵は全員が一直線に家康の首を狙う。勝永を先頭に、まとまって本陣へ走り、道を塞ぐ先手・二陣・旗本と斬り合う
    this.charge(rt, F.mori, 12);
    hold(F.honda, FRONT.x, FRONT.z - 6); F.honda.aggro = 22;
    hold(F.mine, FRONT.x + 10, FRONT.z - 2); F.mine.aggro = 22;
    rt.say('使番', '毛利の手が、物見に出た本多の先手へ鉄砲を撃ちかけた！', 3.2);
    // 11/18 持ち主（22:49 の回）：連絡帳 19:55「描かず180秒の発砲 徳川方139・豊臣方10。毛利の鉄砲（史実は開戦の撃ち合い）が少なめ」
    //   → 使番の「撃ちかけた」に本物の発砲を揃える（毛利の先手の鉄砲が本多の先手へ三度の放ち。兵は足さない）
    const moriVolley = (n) => { if (F.step === 1 && !F.ending && alive(F.mori) && alive(F.honda)) rt.army.scriptSalvo?.(F.mori, [F.honda], n, 110); };
    moriVolley(9); rt.after(5, () => moriVolley(7)); rt.after(11, () => moriVolley(6));
    rt.after(3.6, () => rt.say('毛利勝永', '狙うは本多の先手じゃ。一息に突き崩せ！', 3.4));
    // 使番の報告がだんだん悪くなる（k15_crisis_spec 5）
    rt.after(22, () => { if (F.step === 1 && !F.ending) rt.say('使番', '前衛、押されております！', 2.8); });
    rt.after(12, () => { if (F.step === 1 && !F.ending) rt.say('真田信繁', '大助、城へ戻り殿をお守りせよ。ここは父が引き受ける。', 3.2); });
    // K355（11/17 クラウド k365-26）：戦の作法の本の合言葉（徳川方「山」・豊臣方「川」）と、大坂方が待つ秀頼の御旗（大乱関ヶ原5巻の当てる案）。台詞は自分の言葉
    rt.after(30, () => { if (F.step === 1 && !F.ending) rt.say('本多の組頭', '敵も味方も同じ具足じゃ。袖の印を落としたら「山」と言え。「川」と返すは大坂方ぞ', 3.6); });
    rt.after(58, () => { if (F.step === 1 && !F.ending) rt.say('大坂方の足軽', '秀頼様の御旗はまだか！　城の方には何も見えぬぞ！', 3.2); });
    rt.after(46, () => { if (F.step === 1 && !F.ending) rt.say('使番', F.honda && sum([F.honda]) < (F.hondaN0 || 99) * 0.6 ? '毛利勢、止まりませぬ！　第一陣、破られました！' : '毛利勢、止まりませぬ！', 3); });
  },
  // 本多忠朝の討死と、勝永の本隊（勝永は馬上で後ろに付く。討てない）
  tadatomo(rt) {
    const F = rt.flags;
    if (F.tadaDone) return;
    rt.after(0.1, () => F.tq?.fall());   // 12/05 クラウド k15持ち主（F19 _k15_spike：35秒のコマに組頭の囲み 11人・勝永を重ねて 47ms）：囲みは二コマ後に（数・並びは同じ）
    F.tadaDone = true;
    const u = F.honda?.units.find((q) => q.name === '本多忠朝' && q.alive);
    if (u) { u.invuln = false; rt.army.kill(u, null); }
    rt.banner('本多忠朝、討死', '小笠原秀政も深手。先手が崩れる');
    rt.say('本多の侍', '殿が……出雲守様が討たれた！', 3.2);
    if (alive(F.honda)) F.honda.morale = Math.min(F.honda.morale, 45);
    // 小笠原秀政は深手を負って戦場を去る（のちに死ぬ。史実）。討ち取らせず、南へ退かせる
    const og = [F.honda, F.nijin].flatMap((g) => g?.units || []).find((q) => q.name === '小笠原秀政' && q.alive);
    if (og) { og.moraleFleeDir = { x: 0.2, z: 1 }; og.fleeing = true; og.fleeT = rt.army.time; og.target = null; og.atk = null; og.swing = null; }
    F.katsu = enemyGroup(rt, { fixed: true, faction: 'toyotomi', name: '毛利勝永の本隊', ...ck(12, 8), ...(K1224S1 ? { noSleepFar: true } : {}), anchor: { x: SHITENNO.x - 6, z: SHITENNO.z }, facing: 0, width: 10, aggro: 22, seekRange: 50, order: 'attack', morale: 95, noRout: true, queue: (g) => { F.n1 += g.count - 1; if (F.step === 1 && !F.ending) this.charge(rt, g, 12); } },
      fit(rt, [sq(MORI, 'busho', 1, { name: NAMES.katsunaga, invuln: true, horse: true }), sq(MORI, 'cavalry', 6), sq(MORI, 'samurai', 12), sq(MORI, 'ashigaru', 10), sq(MORI, 'gun', 3)]));
    // 11/16 kaito K351：本人と旗本だけ攻めと守りを一気に上げる（先手が崩した口から本陣へ、止められずに押し込む）。勝永の馬は撃たれても倒れない（K315）
    pumpNamed(rt, F.katsu);
    F.katsuU = F.katsu.units.find((u) => u.name === NAMES.katsunaga) || F.katsuU;
    if (F.katsuU) { F.katsuU.horseMax = 1400; F.katsuU.horseHp = 1400; F.katsuU.hp = F.katsuU.maxHp = Math.round((F.katsuU.maxHp || 190) * 1.8); F.katsuU.keepInvuln = true; }   // 11/18 K365：勝永は史実で生き延びる将。一太刀は本人の命の二割まで（act bot 178秒：11秒に一撃60〜100を三度で倒れた）
    // 毛利に付いた木村宗明の備（木村重成の残兵）が四天王寺の西から小笠原の横を突く（史実）
    F.kimura = enemyGroup(rt, { fixed: true, faction: 'toyotomi', name: '木村宗明の備', ...ck1(12, 8), anchor: { x: SHITENNO.x - 22, z: SHITENNO.z + 10 }, facing: 0, width: 8, aggro: 22, seekRange: 40, order: 'attack', morale: 95, formation: 'yari', queue: (g) => { F.n1 += g.count - 1; if (F.step === 1 && !F.ending) this.charge(rt, g, 12); } },
      fit(rt, [sq(TOYO, 'busho', 1, { name: '木村宗明', horse: true }), sq(TOYO, 'samurai', 3), sq(TOYO, 'ashigaru', 10), sq(TOYO, 'gun', 3)]));
    pumpNamed(rt, F.kimura, 0.05, () => { for (const u of F.kimura.units) if (u.type === 'busho' && u.name) u.keep = true; });   // 12/05 F19：宗明は次のコマに（勝永と同じコマで二人の馬上の将を作ると77ms）
    // 12/05 クラウド k15持ち主（F19 の測り：開戦35秒の本多忠朝の討死のコマで二つの隊・32人を一度に作り一コマ125〜170ms 止まった）：
    //   名のある将だけその場で作り（pumpNamed・並びは隊の全員で決める）、残りの兵は一コマ二人ずつ（queue）。数・並び・強さは同じ。隊の人数は揃った時に F.n1 へ足す。旗本の輪を足さない印は将へ直に
    for (const u of F.katsu.units) if (u.type === 'busho' && u.name) u.keep = true;
    F.s1.push(F.katsu, F.kimura);
    rt.after(3.6, () => rt.say('毛利勝永', '本多は崩れた。続けて押せ！', 3));
    rt.after(7.4, () => rt.say('使番', '木村の手が西から小笠原様の横を突いた！', 3.2));
    rt.after(11.2, () => rt.say('使番', '小笠原様父子、横を突かれた！　若殿は討死、殿は深手を負うて退かれる', 3.4));
    // 毛利の手は厚い（味方の先手だけで斬り減らして段がすぐ済んだ）。主人公の槍が要る
    for (const g of [F.mori, F.katsu, F.kimura]) if (g) { g.noRout = true; g.defMult = 1.4; }
    // 11/19 クラウド持ち主（06:47 の回）：毛利・真田の隊の攻めの倍（1.4〜1.8・徳川の前を崩す K351）が本人にもそのまま当たり、侍の一太刀60で命の六割（act bot 105・306・320秒の倒れ）
    //   → 本人に当たる時だけ元の一倍（army_combat.js 1381行 dmgMultPlayer・K359）。徳川の隊を崩す強さはそのまま
    // 11/22 クラウド 天王寺・岡山の持ち主（K582 act bot --mobile 0952：364〜409秒 本陣の前で勝永の本隊の武将・侍の一太刀60（床＝命の六割）を四度で倒れた）：
    //   本人に当たる時だけ0.7（床も四割二分に。赤備え③の0.75・毛利の新手の0.7と同じ手。徳川の隊を崩す1.8倍・守り2.2倍・数・前線の兵は変えない）
    if (F.katsu) { F.katsu.defMult = 2.2; F.katsu.dmgMult = 1.8; F.katsu.dmgMultPlayer = 0.7; }   // K351：勝永の旗本は鋭く厚い
    if (F.kimura) F.kimura.dmgMultPlayer = 0.7;   // 12/05 クラウド k15持ち主 K582（act bot --mobile 0849：段1 の97〜106秒 勝永の本隊の侍42・木村宗明の備の侍60・52 で命が尽き倒れた）：木村の備も本人に当たる時だけ勝永の本隊と同じ0.7倍（味方への強さと数はそのまま）
    // 本隊も木村の備も家康の本陣を目がける（足軽一人を追い回さない）。12/05 クラウド k15持ち主（_k15_ieyasu.mjs：一コマ二人ずつ組む間に charge で持ち場を家康の居所へ移し、
    //   後から組む兵が家康の一〜四m に湧いて二秒ごとに斬り、130秒で家康が討たれた＝act bot 0553 の二本の負け）→ 隊が揃ってから charge（上の queue）
    // 崩れた本多の先手は斬る力が落ちる（味方だけで毛利を斬り減らし、主人公の槍が要らなかった）
    if (F.honda) F.honda.dmgMult = 0.55;
    // 毛利の手はおよそ六千五百。四天王寺の北から二の手が続けて寄せる（本物の兵の枠の内で）
    const wave2 = () => {
      if (F.step !== 1 || F.ending) return;
      if (sum(F.s1) > F.n1 * 0.6 || realN(rt) > 240) { rt.after(5, wave2); return; }   // 先の手が減ってから（重ねると先手の持ち場が百人に囲まれた）
      F.mori2 = enemyGroup(rt, { fixed: true, faction: 'toyotomi', name: '毛利の二の手', ...ck1(12, 8), anchor: { x: SHITENNO.x + 10, z: SHITENNO.z - 6 }, facing: 0, width: 10, aggro: 22, seekRange: 46, order: 'attack', morale: 100, noRout: true, formation: 'yari' },
        [sq(MORI, 'samurai', 4), sq(MORI, 'ashigaru', 13), sq(MORI, 'gun', 6)]);
      F.mori2.defMult = 1.6; this.charge(rt, F.mori2, 12);
      F.s1.push(F.mori2); F.n1 += F.mori2.count; this.allyWave(rt);
      rt.say('使番', '四天王寺の北から毛利の二の手！　まだ来るぞ！', 3);
    };
    rt.after(40, wave2);
    // 後藤又兵衛の残兵（前の日の道明寺の生き残り）が毛利に付いて西から寄せる（史実：毛利の手は木村・後藤の残兵を合わせた）
    const wave3 = () => {
      if (F.step !== 1 || F.ending) return;
      if (!F.mori2 || sum(F.s1) > F.n1 * 0.55 || realN(rt) > 242) { rt.after(5, wave3); return; }
      F.goto = enemyGroup(rt, { fixed: true, faction: 'toyotomi', name: '後藤の残兵', ...ck1(10, 6), anchor: { x: SHITENNO.x - 26, z: SHITENNO.z + 4 }, facing: 0, width: 8, aggro: 22, seekRange: 46, order: 'attack', morale: 100, noRout: true },
        [sq(TOYO, 'samurai', 4), sq(TOYO, 'ashigaru', 10), sq(TOYO, 'gun', 2)]);
      F.goto.defMult = 1.4; this.charge(rt, F.goto, 12);
      F.s1.push(F.goto); F.n1 += F.goto.count; this.allyWave(rt);
      rt.say('使番', '西から後藤又兵衛の残兵！　道明寺の生き残りじゃ！', 3);
    };
    rt.after(80, wave3);
  },
  // ② 先手が崩れ、茶臼山の真田が家康の本陣を目がけて走る（主人公は本陣の前へ）
  stage2(rt) {
    const F = rt.flags;
    F.step = 2; F.tS = rt.t;
    rt.award((t) => t.side.push('毛利勝永の先手を食い止めた'), '毛利勝永の先手を食い止めた');
    rt.unmark('k15'); rt.unmark('moriMark');
    flee([F.kimura, F.mori2, F.goto, F.okaNew].filter(Boolean));
    // 越前勢は真田の陣の横を抜けて城（北）へ進み、入れ違いに真田が本陣へ走る（史実）。茶臼山の西を通り、真田の寄せ道を空ける
    if (alive(F.echizen)) { F.echizen.stay = true; F.echizen.aggro = 3; F.echizen.seekRange = 4; F.echizen.defMult = 2; const W = rt.world, ok = (x, z) => !W?.walkable || W.walkable(x, z);   // 11/16 クラウドさ K340：茶臼山の西の際（x−136）を通ると、赤備え・信繁の旗本の西の端（6〜13m）に塞がれ越前勢が (-136,-3) で20秒止まった（act bot 205秒・6回）→ 歩ける限り西へ十数歩離して通す
      const k = [44, 40, 36, 30].find((d) => ok(CHAUSU.x - d, CHAUSU.z + 30) && ok(CHAUSU.x - d, CHAUSU.z + 4) && ok(CHAUSU.x - d + 4, CHAUSU.z - 26)) || 30;
      march(F.echizen, [{ x: CHAUSU.x - k, z: CHAUSU.z + 30 }, { x: CHAUSU.x - k + 4, z: CHAUSU.z - 26 }]); }
    // 勝永の手は本多を破った勢いのまま、四天王寺の道を真っすぐ家康の本陣へ寄せる（真田と二筋で）。崩れた本多の先手は本陣の後ろへ退く
    for (const g of [F.mori, F.katsu]) if (alive(g)) { g.noRout = true; g.morale = 100; g.routed = false; }
    // 道を本陣の前まで走り（move）、着いたら家康の居所へ寄せる（hold のままでは四天王寺の前に留まった）
    // 11/13 クラウドわ K002：流しで、道の途中の斬り合いに兵が残って隊が 35m に散り、着いた合図（六割が持ち場）が来ず本陣の 50m 手前で止まった。
    //   走る間は目の前の者とだけ組み（aggro を絞る）、三割が持ち場（6m の内）へ着けば塊のまま家康の居所へ寄せる（hold へ早く替えると四天王寺の前で止まった）
    for (const g of [F.mori, F.katsu]) if (alive(g)) {
      g.order = 'move'; g.stay = true; g._apCharge = false; g.allOutRun = true; g.march = false; g.speed = Math.max(g.speed || 0, 3.9);   // 11/18 持ち主（17:48 の回）：要が歩く速さ（毎秒1.3m）で百四十m を進み、本人が本陣の前で一分だれも六十m 内に来ず待った（描かずの通し 199〜259秒）→駆け足（3.9）で寄せる
      g.aggro = 5; g.seekRange = 8; g.arriveCount = Math.max(2, Math.ceil(g.units.filter(u => u.alive).length * 0.3)); g.arriveRadius = 6;   // 11/22 持ち主：前は上の注釈に飲まれて効いていなかった（連絡帳 11/21 18:37）
      g.dest = { x: HONF.x + 6, z: HONF.z - 10 }; g.onArrive = (q) => { q.onArrive = null; this.charge(rt, q, 6); rt.after(3, () => F.goSanada?.()); };
      // 鉄砲足軽は四天王寺の前に残って越前勢・本多へ撃ち続け、隊が 40m に散った（流し）。撃ち尽くした体で刀を抜き、隊と一緒に駆ける
      for (const u of g.units) if (u.alive && u.type === 'gun' && !u.sidearm) { u.gunAmmo = 0; u.target = null; u.atk = null; }
    }
    // 12/12 13時 クラウド k15持ち主（天王寺の関所 T=600：段2（114〜191秒）は本人の百m 内の敵 15・敵の少ない時 49%＝岡山口から本陣の前へ百三十m 戻る間、
    //   毛利・勝永の手は四天王寺の道を北へ走り、本人の戻り道から六十m より遠かった）→ 本人が本陣の前から八十m より遠い時は、勝永の手だけ本人の戻り道の
    //   半ばへ斬り込ませる（史実の勝永も本多・小笠原を破って徳川の陣の奥へ切り込んだ。数・強さは同じ）。本人が本陣の前の四十五m 内に入るか三十秒で元の通り本陣の前へ。?k1212kt=0 で前
    { const Pk = rt.player?.u?.pos, K = F.katsu;
      if (!K1212KT_OFF && alive(K) && Pk && Math.hypot(Pk.x - HONF.x, Pk.z - HONF.z) > 80) {
        F.ktCut = { back: K.onArrive, t: rt.t };
        K.dest = { x: Pk.x + (HONF.x - Pk.x) * 0.45, z: Pk.z + (HONF.z - Pk.z) * 0.45 }; K.aggro = 12; K.seekRange = 18;
        K.onArrive = (q) => { q.onArrive = null; q.stay = false; q.order = 'attack'; q.aggro = 24; q.seekRange = 30; };
        rt.after(4, () => { if (F.step === 2 && F.ktCut) rt.say('使番', '勝永の手が陣の奥へ斬り込んで来る！　戻る道を塞がれるぞ！', 3.2); });
      } }
    // 11/13 クラウドわ K002「先手が一気に中央突破し本陣へ」：流しで毛利の手は二陣（榊原・崩れない）の前で 100 秒以上止まり、本陣の 50m 手前で散った。
    //   二陣は一度ぶつかった後、押し割られて東へ退き（後の段でまた使うので崩しはしない）、毛利の手が塊のまま本陣の前へ抜ける
    rt.after(16, () => {
      if (F.step !== 2 || F.ending || !alive(F.nijin) || ![F.mori, F.katsu].some(alive)) return;
      F.nijin.stay = true; F.nijin._apCharge = false; hold(F.nijin, NIJIN.x + 22, NIJIN.z + 16); F.nijin.aggro = 4; F.nijin.seekRange = 6;
      rt.after(14, () => { if (alive(F.nijin) && F.step >= 2) { F.nijin.aggro = 22; F.nijin.seekRange = 28; } });
      rt.say('使番', '二陣、押し割られました！　毛利勢が本陣へ抜けまする！', 3.2);
    });
    if (alive(F.honda)) { F.honda.noRout = false; F.honda.order = 'move'; F.honda.dest = { x: HON.x + 14, z: HON.z + 30 }; F.honda.onArrive = (q) => flee([q]); }
    // 手勢は斬り合いを切り上げて本陣の前へ走る（stay：一緒に突っ込む ally_charge に引かれて毛利の手と組み合ったまま残らない）
    if (alive(F.mine)) { F.mine.stay = true; F.mine._apCharge = false; hold(F.mine, HONF.x + 4, HONF.z - 4); F.mine.aggro = 12; }
    hold(F.hata2, HONF.x - 8, HONF.z + 2);
    rt.obj('main', '本陣の前で赤備えを止める', 'main');   // 11/13 K034「脇を固める」：家康の本陣の脇（左右）に付いて受ける
    rt.banner('真田と毛利の突撃', '茶臼山の赤備えと毛利の手が本陣へ');
    rt.say('使番', alive(F.nijin) && F.nijin.count >= 9 ? '第一陣突破！　本多の先手が崩れ、二陣が支えております！' : '第一陣突破！　第二陣も下がっています！', 3);   // 11/9 kaito 四4：起きている事だけを言う
    rt.after(3.2, () => rt.say('使番', '毛利勢、大御所の本陣へ向かっております！　本陣の前へ戻れ！', 3.4));
    // 11/15 K325：信繁本人はまだ率いて来ない。六文銭の旗と兵の声だけを先に見せる（信繁は④で初めて本陣の前に出る）
    // 11/15 kaito 追記（K325）：出す順は 毛利 → 真田隊 → 最後に信繁。真田隊は毛利が二陣を割った後（毛利が本陣の前に着くか二十二秒）に茶臼山を出る
    const goSanada = () => {
      if (F.sanadaGo || F.step !== 2 || F.ending) return;
      F.sanadaGo = true; F.sanadaGoT = rt.t;
      HR.sanadaAppear(rt);
      F.sanada.dmgMult = Math.max(F.sanada.dmgMult || 1, 1.4); F.sanada.dmgMultPlayer = 0.75;   // 11/28 クラウド k15持ち主 K582（act bot --mobile 1254：段3 の184〜205秒、本陣の前で赤備えの騎馬の踏み当たり39・39・13 と鉄砲に囲まれ命100→0）：本人に当たる時だけ③・二番手と同じ0.75倍（徳川の前を崩す1.4倍・数・前線の兵は変えない）   // K351：配下の赤備えが徳川の前を崩してから信繁が来る
      this.charge(rt, F.sanada, 6); rt.army.play?.('toki', { x: CHAUSU.x, z: CHAUSU.z }, 1.5);
      rt.after(3, () => { if (F.step === 2) rt.say('使番', '越前勢は城へ向かい、真田と入れ違った！　赤備えが本陣へ来るぞ！', 3.4); });
      rt.after(2, cav);
    };
    F.goSanada = goSanada;
    rt.after(10, goSanada);   // 11/18 持ち主（17:48 の回）：22秒→10秒（茶臼山から本陣の前まで百六十m。真田が着くまで本陣の前が一分空いた）
    // 真田の流した偽りの噂（史実）
    rt.after(12, () => rt.say('旗本', '浅野但馬守殿が寝返ったと！？　後ろを突かれるぞ！', 3.2));
    rt.after(15.6, () => rt.say('本多正純', '偽りの噂じゃ！　浅野は寝返っておらぬ。持ち場を離れるな！', 3.4));
    // 11/12 kaito 遊び5-27「騎馬の軍勢が少ない。一気にもっと押し寄せさせる」：本物の兵は上限（250）の内なので、本陣へ向かう寄せ道の西に
    // 軽い作り（addClash）の赤備えの騎馬の大軍と、それを受ける旗本の列を足す。遊ぶ道（ROADS[2]）から外し、主人公が遠のいたら片付ける
    const cav = () => {
      const W = rt.world; if (!W.addClash || F.k15cav) return;
      const touch = isTouch;
      try {
        const C = F.k15cav = W.addClash({ rt, play: (k, p, v) => rt.army.play?.(k, p, v), smoke: (x, y, z, fx, fz) => rt.army.smoke?.(x, y, z, fx, fz),
          x: HONF.x - 34, z: HONF.z - 18, facing: 0, w: 30, gap0: 14, seed: 1527, noRout: true, noWake: true,
          A: { flag: 'sanada', armor: 0x8e1f16, count: touch ? 90 : 200 }, B: { flag: 'tokugawa', armor: 0x1f1e1c, count: touch ? 110 : 260 } });
        rt.after(1, () => C.go());
        rt.after(3, () => C.cavalry?.('A', { from: 1, count: touch ? 24 : 48, flag: 'sanada', armor: 0x8e1f16 }));
        rt.after(5, () => { C.push('A', 0.9); C.shake('B', 30); rt.army.play?.('hooves', { x: HONF.x - 30, z: HONF.z - 18 }, 1.4); });
        rt.after(12, () => C.cavalry?.('A', { from: 1, count: touch ? 16 : 36, flag: 'sanada', armor: 0x8e1f16 }));
        const tidy = () => { if (!C.mesh) return; const p = rt.player?.u?.pos; if (F.step === 2 || (p && Math.hypot(p.x - C.x, p.z - C.z) < 70)) { rt.after(6, tidy); return; } C.mesh.visible = false; };
        rt.after(70, tidy);
      } catch (e) { console.warn('k15 騎馬の大軍', e); }
    };
    F.s2 = [F.sanada, F.mori, F.katsu].filter(alive); F.n2 = sum(F.s2);
    if (F.otaniU?.alive) { revealName(rt, NAMES.otani); rt.after(20, () => { if (F.step === 2 && F.otaniU?.alive) rt.say(NAMES.otani, '父刑部の名にかけて、ここは通さぬ！', 3.2); }); }
    rt.marker('k15', () => DEST[2](rt), () => DEST[2](rt).label);
    if (alive(F.hon)) { F.hon.aggro = Math.max(F.hon.aggro || 0, 22); F.hon.seekRange = Math.max(F.hon.seekRange || 0, 24); }   // 11/18 クラウド（持ち主・04:46 の回）：段②で敵が本陣の前の16〜25m に来ても、旗本が幕の内で二十秒突っ立った（act bot 196秒）→ 二十二m 内は出て受ける（幕の外へは追わない）
    installEchizen(rt, { CHAUSU, HON, back: () => DEST[2](rt) });   // 真田が越前勢を突き抜ける見せ場と伝令の手柄（k15/echizen.js）
  },
  // 11/15 K325 iMac：本陣の慌て（k15/hq_panic.js）へ渡す手。馬廻は後ろから家康の脇へ駆けて来る（数は上限の内）
  hpCtx(rt) {
    const F = rt.flags;
    return F._hpCtx ||= { HON, maku: F.honMaku, mawari: () => {
      // 三騎だけ（この戦は始めから二千余りが生きていて realN の上限では出せなかった。数を増やす湧きではなく、本陣の支度の絵）
      const g = allyGroup(rt, { faction: 'tokugawa', name: '大御所の馬廻', anchor: { x: HON.x + 6, z: HON.z + 34 }, facing: Math.PI, width: 3, aggro: 4, seekRange: 6, order: 'move', fixed: true, noRout: true, fullStrength: true }, [sq(TOKU, 'cavalry', 3)]);
      g.dest = { x: HON.x + 5, z: HON.z + 2 }; g.onArrive = (q) => { q.onArrive = null; q.order = 'hold'; q.anchor = { ...q.dest }; };
      return g;
    } };
  },
  // 11/16 K325：毛利の押し（k15/mori_push.js）へ渡す手
  mpCtx(rt) {
    const D = this, F = rt.flags;
    return F._mpCtx ||= { HON, FRONT, SHITENNO, flee, charge: (g, a, to) => D.charge(rt, g, a, to), tadatomo: () => D.tadatomo(rt) };
  },
  // 11/15 K325：本陣突撃の作り（k15/hq_rush.js）へ渡す手
  hrCtx(rt) {
    const D = this, F = rt.flags;
    if (F._hrCtx) return F._hrCtx;   // 毎コマ作らない
    return F._hrCtx = { HON, HONF, CHAUSU, YASUI, flee, charge: (g, a, to) => D.charge(rt, g, a, to), allyWave: () => D.allyWave(rt), held: () => D.stage45(rt),
      nishio: () => { const N = F.nobuU; if (!N?.alive) { D.stage6(rt, false, N?.pos || YASUI); return; } const ni = F.echizen?.units.find((q) => q.name === NAMES.nishio && q.alive) || null; try { Object.defineProperty(N, 'invuln', { configurable: true, writable: true, value: false }); } catch (e) { /* そのまま */ } try { rt.army.kill(N, ni); } finally { if (F.step === 4.5) D.stage6(rt, false, N.pos || YASUI); } } };
  },
  // ④の後：30秒食い止めた。真田隊が崩れ、傷ついた信繁は少数で安居の天神へ退く（主人公は討たない）
  stage45(rt) {
    const F = rt.flags;
    if (F.step !== 4 || F.ending) return;
    F.step = 4.5; F.tS = rt.t; F.k325Held = true;
    rt.unmark('k15');
    rt.award((t) => t.side.push('真田隊を本陣の前で食い止めた'), '真田隊を本陣の前で食い止めた');
    rt.objDone('main');
    HR.withdraw(rt, this.hrCtx(rt));
    // 12/29 K1756-128（印の通りに歩く試し 十六本中 六本が、この段で二百二十〜三百六十秒 進まなかった）：上の objDone で任務が無くなり、矢印の元（任務の手引き）が空になって矢印が消えたのに、
    //   次の段への移りは k1211_jibun.js が「本人が印へ着くか斬り合うまで」預かる＝どこへ行けばよいか分からないまま止まった。
    //   右上に今も出ている段の名と同じ任務を立て、下の wdTick の印（退く信繁 → 天神）へ矢印をつなぐ。?k1756t=0 で前
    if (K1756T) rt.after(2, () => { if (F.step === 4.5 && !F.ending && !rt.over) rt.obj('main', '信繁を安居の天神へ退かせる', 'main'); });
  },
  // 真田の兵は主人公ではなく家康のいる所を目がける（近い者とだけ斬り合う）
  charge(rt, g, aggro, to) {
    const F = rt.flags;
    if (!alive(g)) return;
    if (wakeCh(rt, g, () => { if (!rt.over && !F.ending) this.charge(rt, g, aggro, to); })) return;
    if (K1223K15C && /^真田|^毛利勝永の本隊/.test(g.name || '')) g.noSleepFar = true;
    const at = to || (g._gapT > rt.t && g._gap) || (F.ieyasu?.alive ? F.ieyasu.pos : HON);
    // 'attack' は逃げる兵を追って横へ逸れる（11/3 の流しで真田の二番手が東へ流れた）。持ち場を家康の居所に置き、走って寄せ、近い者とだけ斬り合う
    // stay：持ち場（家康の居所）から逸れて主人公や逃げる兵を追わない（ally_charge・army_think）。目の前を塞ぐ者とだけ斬り合う
    g._chA = aggro; g.allOutRun = true; g.order = 'hold'; g._charge = true; g.stay = true; g._apCharge = false; g.dest = null; g.path = null; g.focus = null; g.anchor = { x: at.x, z: at.z }; g.aggro = aggro; g.seekRange = aggro + 4; g.morale = 100; g.routed = false;
  },
  // ③ 二の突撃：金扇の馬印が倒れ、家康は南へ退く。主人公は倒れた馬印のもとで支える
  stage3(rt) {
    const F = rt.flags;
    F.step = 3; F.tS = rt.t;
    rt.award((t) => t.side.push('真田と毛利の突撃を止めた'), '真田と毛利の突撃を止めた');
    rt.unmark('k15');
    // 11/17 kaito K359「小分けにしない」：①の赤備えの残りは退かせず、二番手と一つになって本陣へ押し続ける（新手の真田以外の隊だけ退く）
    flee([...(F.newE || []).filter((g) => !/^毛利|^真田/.test(g.name || ''))]);   // 毛利の新手は退かせず東の戦線へ（mori_push.js front2）
    if (alive(F.sanada)) { trimTo([F.sanada], isTouch ? 10 : 16); F.sanada.dmgMult = 1; F.sanada.dmgMultPlayer = 0.75; this.charge(rt, F.sanada, 6); }   // 11/22 クラウド持ち主 K582（act bot --mobile 0606：③の286〜293秒に赤備えの武将の三太刀 60・60・59 で命87→0）：本人に当たる時だけ0.75倍＝二太刀では倒れない   // 11/17：③で二番手に合わさる赤備えの攻めは元の1倍に（K351 の1.4倍のまま残り、大谷吉治の二太刀で本人が④の前に倒れた）
    // 11/16 K325：毛利は崩れず、東の口から別の戦線で本陣へ押し続ける（要件3「毛利勢、なお前進！」・火事が二つ）。少なければ城へ退く
    MP.front2(rt, this.mpCtx(rt));
    // 茶臼山から真田の二番手（先手の残りと新手。重さのため、先の赤備えが退いてから出す）
    // 12/05 21:20 UTC クラウド k15持ち主（act bot --mobile 2053：段4＝この段が上限の62秒・本人の討ち取り0。二番手が茶臼山から本陣まで百六十m を四十秒余り駆け、本人は本陣の脇で待った）
    //   二番手は茶臼山の麓を下り終えた所（寄せ道の三分の一ほど先・家康の本陣から百十m余り）から駆け出す。数・強さ・駆ける速さは同じ。歩けない所なら麓の手前へ戻す
    const a2 = (() => { const W = rt.world, ok = (x, z) => !W?.walkable || W.walkable(x, z);
      for (const f of [0.35, 0.25, 0.15]) { const x = CHAUSU.x + 4 + (HON.x - CHAUSU.x - 4) * f, z = CHAUSU.z + 16 + (HON.z - CHAUSU.z - 16) * f; if (ok(x, z) && ok(x - 8, z) && ok(x + 8, z)) return { x, z }; }
      return { x: CHAUSU.x + 4, z: CHAUSU.z + 16 }; })();
    // 12/12 クラウド k15持ち主（全アカウントの最優先＝引っかかりゼロ）：描かずの一戦の測りで、この段の始めの一コマに二番手三十一人（騎馬十）を一度に組み 26〜92ms 止まった
    //   （段1 の勝永・木村と同じく）一コマ二人ずつ組み（queue）、揃ってから駆け出す。数・並び・強さ・出る所は同じ。?k1212q3=0 で前
    const L2 = [sq(SANADA, 'cavalry', 10), sq(SANADA, 'samurai', 5), sq(SANADA, 'ashigaru', 13), sq(SANADA, 'gun', 3)], n2 = L2.reduce((a, q) => a + q.n, 0);
    F.sanada2 = enemyGroup(rt, { fixed: true, faction: 'toyotomi', name: '真田の二番手', ...ck(18, 12), anchor: a2, facing: 0.6, width: 22, aggro: 6, order: 'hold', morale: 100, noRout: true,
      ...(K1212Q3_OFF ? {} : { queue: (g) => { F.n3 = Math.max(1, (F.n3 || 0) - n2 + g.count); if (F.step === 3 && !F.ending) { runUp(g); this.charge(rt, g, 6); } } }) }, L2);
    F.sanada2.noFrontline = true; F.sanada2.defMult = 1.3; F.sanada2.dmgMult = 1.4; F.sanada2.dmgMultPlayer = 0.75;   // 二の突撃は騎馬を先に立てて厚く（すぐ済んだ）   // 11/28 クラウド k15持ち主 K582（act bot --mobile 0954：293〜311秒 二番手の足軽の突き33・33・50 に囲まれ命100→0）：本人に当たる時だけ0.75倍（赤備え・信繁の旗本と揃えた・味方への強さと数はそのまま）
    if (K1212Q3_OFF) { runUp(F.sanada2); this.charge(rt, F.sanada2, 6); }   // 11/21 クラウド持ち主：隊速2.2のまま茶臼山から百四十m を一分余り歩き、本人は本陣の前で四十秒余り敵0（_k15_s3speed.mjs）→駆け足3.9で寄せる   // 11/15 K325：信繁の旗本は茶臼山に残る（最後の突撃まで出ない）
    F.s3 = [F.sanada2]; F.n3 = K1212Q3_OFF ? F.sanada2.count : n2;
    // 二の突撃は波で来る：五十秒後に茶臼山から赤備えの新手（真田信昌・信倍ら一族の手）。本物の兵の枠の内で
    const w3 = () => {
      if (F.step !== 3 || F.ending) return;
      if (realN(rt) > 238) { rt.after(6, w3); return; }
      F.sanada3 = enemyGroup(rt, { fixed: true, faction: 'toyotomi', name: '真田の新手', ...ck(8, 6), anchor: { x: a2.x + 2, z: a2.z - 6 }, facing: 0.6, width: 10, aggro: 6, order: 'hold', morale: 100, noRout: true,
        ...(K1212Q3_OFF ? {} : { queue: (g) => { F.n3 = (F.n3 || 0) + g.count; if (F.step === 3 && !F.ending) { runUp(g); this.charge(rt, g, 6); } } }) },   // 12/12：新手二十人も一コマ二人ずつ（上の二番手と同じ）
        [sq(SANADA, 'cavalry', 6), sq(SANADA, 'samurai', 4), sq(SANADA, 'ashigaru', 10)]);
      F.sanada3.noFrontline = true; F.sanada3.defMult = 1.3; F.sanada3.dmgMultPlayer = 0.75;   // 11/29 クラウド持ち主：新手も本人へは二番手と同じ0.75倍（二番手の騎馬の一太刀53 で退く本人が倒れた回あり）
      if (K1212Q3_OFF) { runUp(F.sanada3); this.charge(rt, F.sanada3, 6); }   // 11/21：新手も駆け足で
      F.s3.push(F.sanada3); if (K1212Q3_OFF) F.n3 += F.sanada3.count; (F.newE ||= []).push(F.sanada3);
      rt.say('使番', '茶臼山から赤備えの新手！　二の突撃はまだ終わらぬ！', 3);
      F.w3N = (F.w3N || 0) + 1; this.allyWave(rt); if (F.w3N < 2) rt.after(70, w3);   // 新手は二度（11/8 陣ごとに新手が来る）
    };
    rt.after(26, w3);   // 12/05 21:20 UTC クラウド k15持ち主：五十秒目に出ると段の終わりの割合（六割）に新手の数が足され、三本とも上限で終わった → 二十六秒目に二番手と同じ麓から（段の内で当たる波）
    F.umaDown = true; F.umaT = 0;
    F.umaSt = installUma(rt, { hon: F.hon, hata2: F.hata2 });   // 馬印が倒れ、旗本が逃げ散る。起こすと立て直す（k15/umajirushi.js）
    rt.obj('main', '真田の二の突撃を止める', 'main');
    rt.banner('大御所の馬印が倒れた', '本陣が乱れる');
    rt.say('使番', '上様！　ここは危のうございます！', 2.6);
    rt.after(2.8, () => rt.say('本多正純', '大御所様、お退きくだされ！', 3));
    rt.after(3.4, () => rt.say('徳川家康', '退かぬ……いや、ここは退く。旗本、支えよ！', 3.4));
    rt.after(7.2, () => rt.say(nm(rt), '本陣を空けるな！　馬印を起こせ！', 3));
    // 11/15 K325 iMac：家康は始め動かず、正純の「お退きくだされ」と家康の返事の後で馬に乗って退く（要件書 5-11）
    rt.after(4.6, () => { if (F.ending || F.step < 3) return;
      if (F.ieyasu) { F.ieyasu._crouch = false; if (!F.ieyasu.mounted && F.ieyasu.horse && rt.army.setMounted) { try { rt.army.setMounted(F.ieyasu, true); } catch (e) { /* そのまま */ } } }   // 家康が馬に乗り、旗本に囲まれて退く
      hold(F.hon, HON2.x, HON2.z); });
    hold(F.mine, HON.x - 4, HON.z - 6); hold(F.hata2, HON.x - 12, HON.z);
    // 本陣の崩れを知った越前勢が城の手前から引き返し、真田の後ろへ迫る
    // 真田の寄せ道（茶臼山→本陣）の西を下り、道の横で構える（道を塞いで二番手と組み合ったまま残らない）
    if (alive(F.echizen)) { F.echizen.aggro = 3; march(F.echizen, [{ x: CHAUSU.x - 30, z: CHAUSU.z + 30 }, { x: -128 * WD, z: 64 * WD }]); }
    rt.after(10, () => rt.say('使番', '越前勢が城の手前から引き返して来る！', 3));
    // 旗奉行が馬印を倒し、旗本には三里も逃げた者がいた（三方ヶ原の後で初めて馬印が倒れた。史実）
    rt.after(13.4, () => rt.say('旗奉行', '馬印を倒してしもうた……大御所様のお姿が見えぬ！', 3.2));
    rt.after(17, () => rt.say('本多正純', '逃げた旗本は三里も先じゃ。残る者で支えよ！', 3.2));
    rt.marker('k15', () => DEST[3](rt), () => DEST[3](rt).label, { h: 3 });
    // 11/17 クラウド k365-26（検品 kenpin/k15_tennoji_okayama_3koma.jpg：249秒「真田の二の突撃を止める 0/22」で敵も赤い印も見えない）：
    //   ①の毛利と同じ赤い頭上の印を、走って来る真田の手に付けて来る向きを絵で示す（字は足さない）。③の段の間だけ出す
    if (!rt.markers.some((m) => m.id === 'sanadaMark')) rt.marker('sanadaMark', () => {
      if (F.step !== 3 || F.ending) return null;
      const g = [F.sanada2, F.sanada3, F.sanada].find((q) => q && q.units.some((u) => u.alive));
      if (!g) return null; const c = g.center(); return { x: c.x, z: c.z };
    }, '真田の赤備え', { red: true, h: 3 });
  },
  // ④ 三の突撃：松平忠直の越前勢が横から突く。真田信繁の旗本を討つ
  stage4(rt) {
    const F = rt.flags;
    F.step = 4; F.tS = rt.t;
    rt.award((t) => t.side.push('馬印のもとで本陣を支えた'), '馬印が倒れても本陣を支えた');
    rt.unmark('k15');
    // 11/17 K359：②③の真田の残りは退かせず、信繁の最後の突撃の塊に加わる（hq_rush.js の rush）
    flee([...(F.newE || [])].filter((g) => g && !/^毛利|^真田/.test(g.name || '')));
    trimTo([F.sanada, F.sanada2, F.sanada3], isTouch ? 14 : 24); trimTo([F.mori, F.katsu, F.mori2], isTouch ? 12 : 20);   // K359 重さ：塊に加わる前の突撃の残りは騎馬を先に、携帯14・PC24まで（毛利は12・20まで）
    if (F.umaUp !== true) { F.umaUp = true; }
    if (F.nobuU) F.nobuU.invuln = true;
    // 引き返した越前勢が真田の横へ掛かる（見えない所から湧かせない）
    if (alive(F.echizen)) { F.echizen.order = 'attack'; F.echizen.aggro = 26; F.echizen.seekRange = 50; F.echizen.dmgMult = 0.7; F.echizen.anchor = { x: HONF.x - 14, z: HONF.z - 6 }; }   // 持ち場は信繁の旗本の居所を追う（update）
    hold(F.mine, HONF.x, HONF.z); F.mine.aggro = 22;
    // 茶臼山に残した真田の馬廻が信繁のもとへ駆け付ける（一と二の突撃で旗本が減っていても、信繁は馬廻に守られる）
    // 12/12 クラウド k15持ち主（引っかかりゼロ）：馬廻十六人（騎馬八）を一度に組むと段4 の始めの一コマが 13〜22ms 重くなった（描かずの測り）。一コマ二人ずつ組み、
    //   揃ったら信繁の最後の突撃の行き先（hq_rush.js finalStart と同じ所・同じ構え）へ。数・強さ・出る所は同じ。?k1212q3=0 で前
    F.nobu2 = enemyGroup(rt, { fixed: true, faction: 'toyotomi', name: '真田の馬廻', ...ck(12, 8), anchor: { x: CHAUSU.x + 2, z: CHAUSU.z + 12 }, facing: 0.6, width: 8, order: 'hold', morale: 100, noRout: true,
      ...(K1212Q3_OFF ? {} : { queue: (g) => {
        F.n4 = (F.n4 || 0) + g.count;
        const S = F.k325, I = F.ieyasu?.alive ? F.ieyasu.pos : HON;
        if (F.step !== 4 || F.ending || !S?.stage || S.ph !== 'march') return;
        const dx = CHAUSU.x - I.x, dz = CHAUSU.z - I.z, L = Math.hypot(dx, dz) || 1;
        g._charge = false; g.order = 'move'; g.allOutRun = true; g.stay = true; g.aggro = 3; g.seekRange = 4;
        g.dest = { x: S.stage.x - dz / L * 6, z: S.stage.z + dx / L * 6 + 4 }; g.anchor = { ...g.dest }; g.onArrive = (q) => { q.onArrive = null; q.order = 'hold'; };
      } }) },
      [sq(SANADA, 'cavalry', 8), sq(SANADA, 'samurai', 8)]);
    F.nobu2.noFrontline = true; F.nobu2.defMult = 2.2; F.nobu2.dmgMult = 1.8; F.nobu2.dmgMultPlayer = 0.75; if (F.nobu) { F.nobu.defMult = 2.2; F.nobu.dmgMult = 1.8; F.nobu.dmgMultPlayer = 0.75; }   // 11/22 クラウド持ち主 K582（act bot --mobile 1325：424秒 退く途中で信繁の旗本の騎馬に囲まれ倒れた）：本人に当たる時だけ0.75倍（赤備えと揃えた・味方への強さはそのまま）   // K351：信繁の旗本だけ攻めと守りを一気に上げる（最後の突撃の牙）   // 信繁の旗本は必死に守る
    // 一と二の突撃で信繁の旗本が減っていても、三の突撃の守りは厚い（守りが一人で、三の突撃がすぐ済んだ）。足りない分を馬廻に足す
    { const want = 30 - this.guards(rt) - F.nobu2.count; if (false && want > 4 && realN(rt) < 236) {   // 11/16 K325 要件書NG「兵を湧かせない」：減った分を足さない（最後の突撃は残った旗本と馬廻だけで走る）
       const add = enemyGroup(rt, { fixed: true, faction: 'toyotomi', name: '真田の旗本衆', anchor: { x: CHAUSU.x + 6, z: CHAUSU.z + 8 }, facing: 0.6, width: 8, order: 'hold', morale: 100, noRout: true }, [sq(SANADA, 'samurai', Math.min(14, want))]); add.noFrontline = true; add.defMult = 1.3; this.charge(rt, add, 10, HONF); F.nobu3 = add; } }
    F.s4 = [F.nobu, F.nobu2, F.nobu3].filter(Boolean); F.n4 = this.guards(rt);
    sanadaEnd.install(rt, { YASUI, sq, SANADA });
    // 11/15 K325：信繁の最後の突撃。本陣の見える所で止まって号令し、残り全員で走る → 30秒の食い止め（k15/hq_rush.js）
    HR.finalStart(rt, this.hrCtx(rt));
    // 引き返した越前勢が赤備えの横を突く（軽い大軍。こんどは越前の側が押し、真田の側が崩れる）
    try {
      F.clEchi2 = clash(rt, { x: -96 * WD, z: 66 * WD, facing: Math.PI + 0.35, w: 30, gap0: 10, seed: 15074, bw: 5.2, gap: 2.4, host: false, noRout: true, noWake: true, killRate: 0.006, maxDrift: 2, corpses: 10, nearHide: 0,
        A: { flag: 'tokugawa', armor: TOKU.armor, count: isTouch ? 120 : 260, flagRate: 0.22 }, B: { flag: 'sanada', armor: SANADA.armor, count: isTouch ? 80 : 150, flagRate: 0.3 } });
      if (F.clEchi2) { F.clEchi2.go?.(); F.clEchi2.push?.('A', 1); rt.after(40, () => F.clEchi2?.rout?.('B', { from: 0, minFight: 8 })); }
    } catch (e) { /* 軽い大軍が作れなくても段は進む */ }
    rt.banner('真田の三の突撃', '越前勢が横から突く');
    rt.after(3.6, () => rt.say('松平忠直', '越前勢、真田の横へかかれ！　遅れを取り返せ！', 3.4));
    // 水野勝成が自ら一番槍で崩れた天王寺口を立て直す（史実。遊ぶ所の外の話として使番が知らせる）
    rt.after(7.6, () => rt.say('使番', '水野日向守殿が自ら一番槍！　崩れた天王寺口の諸隊が立て直した', 3.4));
    rt.marker('k15', () => DEST[4](rt), () => DEST[4](rt).label);
  },
  // 越前勢は相手の隊を追う：離れていれば走って寄り（move）、近ければ斬り合う（attack）。持ち場だけ移すと元の所に留まった
  chase(g, tg) {
    const c = centerOf(tg)(), e = centerOf(g)();
    g.stay = false;
    // 11/19 クラウド持ち主：遠い時に要（anchor）を相手の真ん中へ跳ばすと隊速が零のままになり、遅れた兵が move のまま (-105,90) で二十秒立った（act bot 356秒）
    //   → 遠い時は要を隊の真ん中から駆け足で歩かせる（行き先だけ相手へ）。近い時は今までどおり要を相手に置いて斬り合う
    if (!near(e, c, 14)) { if (g.order !== 'move') g.anchor = { x: e.x, z: e.z }; g.allOutRun = true; g.speed = Math.max(g.speed || 0, 3.9); g.order = 'move'; g.dest = { x: c.x, z: c.z }; g.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; }; } else { g.anchor = { x: c.x, z: c.z }; g.order = 'attack'; g.dest = null; }
  },
  // 陣ごとの新手（11/8 kaito「長い戦で兵が死に、戦場が空っぽになる。陣ごとに兵がいて、新手が来る形に」）
  //   二陣・旗本の二の備が尽きかけたら、本陣の後ろ（南）から新手が駆け付けて同じ陣に入る。
  //   敵も、②の赤備えと毛利の手が半ばに減ったら、四天王寺の北から毛利の新手（家康を目がける）。本物の兵の枠（二百五十）の内で
  refill(rt) {
    const F = rt.flags;
    if (F.rfT > rt.t) return;
    F.rfT = rt.t + 4;
    const n = realN(rt);
    F.rfN ||= 0;
    // 11/13 司令塔 K075：敵の二陣（毛利の新手）は本人の前 35〜55m で横に並んで止まって待ち、前の斬り合いが薄くなった所へ一組ずつ出す（30〜60m に人の壁が残る）
    // 11/14 K075（クラウドか）：200 秒には味方が三百余り・敵が五十ほどで、両軍の合計が上限を越えて敵の新手が出なかった（本人の 100m 内の敵 49）。
    //   敵が百十人を割ったら、上限を越えても敵の新手だけは出す（味方の新手は上限のまま止まるので、合計は上限＋一組か二組まで）
    let nE = 0; { const tm = rt.player?.u?.team; for (const u of rt.army.units) if (u.alive && u.team !== tm) nE++; }
    if ((n < REAL_CAP - 18 || (nE < 110 && n + (isTouch ? 21 : 42) <= REAL_CAP + (isTouch ? 0 : 80))) && (F.step === 1 || F.step === 2 || F.step === 3 || F.step === 4)) {   // 11/22 クラウド 天王寺・岡山の持ち主（K564）：岡山口の段（'oka'）は外す＝毛利の新手（天王寺口の毛利の手）が本人を追って岡山口へ置き直され・新しく湧き、段の初めに生きた兵が 325（携帯の上限 270）。岡山口の敵は大野治房の手（okayamaguchi.js と治房の新手の波）だけ。待つ備は天王寺口に残り段2で使う   // 11/13 K075：200 秒前後（③④）も敵の新手を本人の 0〜100m に厚く届ける
      const me = rt.player?.u;
      if (me?.alive) {
        const R = F.rsv || (F.rsv = []);
        for (let i = R.length - 1; i >= 0; i--) if (!alive(R[i])) R.splice(i, 1);
        let foe30 = 0, foe70 = 0, foe100 = 0;
        for (const u of rt.army.units) if (u.alive && u.team !== me.team && !u.fleeing) { const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z); if (d < 100) foe100++; if (d < 70) foe70++; if (d < 30) foe30++; }
        // 待つ備を本人の前 46m に置き直す（本人が動いても 35〜60m に居る）
        // 11/19 クラウド持ち主（07:47 の回）：岡山口の後も本人が東（86,94）に居ると、待つ備も新手も本人の前に出て東で絡み、天王寺口の段が本人抜きで進み茶臼山まで二百m 歩いた（act bot 0809）
        //   →段2〜4 で本人が本陣の前から九十m より遠い時は、待つ備の置き場を本陣の前（天王寺口）の側に取る（本人を東へ引き留めない）
        const B = (F.step === 'oka' || F.step === 1 || near(me.pos, HONF, 90)) ? me.pos : { x: HONF.x, z: HONF.z - 30 };
        R.forEach((g, i) => { const c = centerOf(g)(), d = Math.hypot(c.x - B.x, c.z - B.z); if (d > 60 || d < 32) hold(g, Math.max(-150 * WD, Math.min(150 * WD, B.x + (i - 1) * 24)), Math.max(-150 * WD, Math.min(150 * WD, B.z - 46))); });   // 11/14 クラウドな：北の端の本人の前 46m は枠の外（z -220）で、枠へ戻されて46m飛んだ
        if (foe30 < 14 && R.length) { const g = R.shift(); g.stay = false; g.aggro = 14; g.seekRange = 26; this.charge(rt, g, 12); }
        else if (R.length < 3 && (F.rfE || 0) < 24 && (foe70 < 60 || foe100 < 85)) {
          F.rfE = (F.rfE || 0) + 1;
          // 12/12 クラウド k15持ち主（引っかかりゼロ・描かずの測り：refill の一コマ 8〜12ms＝待つ備を一度に組む）：一コマ二人ずつ組み、揃った時にその段の数へ足す。?k1212q3=0 で前
          const g = enemyGroup(rt, { ...(K1212Q3_OFF ? {} : { queue: (q) => { if (q._rfS === 2 && F.step === 2) F.n2 += q.count; else if (q._rfS === 1 && F.step === 1) F.n1 += q.count; } }), fixed: true, faction: 'toyotomi', name: '毛利の新手', anchor: { x: Math.max(-150 * WD, Math.min(150 * WD, B.x + (R.length - 1) * 24)), z: Math.max(-150 * WD, Math.min(150 * WD, B.z - 46)) }, facing: 0, width: 22, aggro: 15, seekRange: 16, order: 'hold', morale: 100, noRout: true },
            [sq(TOYO, 'samurai', isTouch ? 4 : 8), sq(TOYO, 'ashigaru', isTouch ? 14 : 28), sq(TOYO, 'gun', isTouch ? 3 : 6)]);   // 携帯は半分（実機で待つ備が増やした重さ）
          g.defMult = 1.2; g.stay = true; g._rsv = true; g.dmgMultPlayer = 0.7; R.push(g);   // 11/22 クラウド持ち主 K582（act bot --mobile 1351：439〜457秒 段7 で退く背を毛利の新手の侍に八太刀で削られ倒れた）：本人に当たる時だけ0.7倍（1666 の新手と揃えた）
          (F.newE ||= []).push(g); if (F.step === 2 && F.s2) { F.s2.push(g); if (K1212Q3_OFF) F.n2 += g.count; else g._rfS = 2; } else if (F.step === 1 && F.s1) { F.s1.push(g); if (K1212Q3_OFF) F.n1 += g.count; else g._rfS = 1; }
          return;
        }
      }
    }
    // 11/12 kaito「陣の厚み」（台帳 K001）：本人の五十m の内の味方が薄くなったら（150 秒の写真は十数人だった）、新手の備が本人の後ろから前へ重なって入る（本物の上限の内で）
    if (n < REAL_CAP - 14 && F.rfN < 26 && F.step >= 1 && F.step <= 5) {
      const me = rt.player?.u, tm = me?.team;
      if (me?.alive) {
        // 11/13 K075：味方の二陣も、本人の後ろ 44m に横に並んで待ち、30m 内の味方が薄くなったら一組ずつ前へ出す（30〜60m に味方の層を残す。300 秒で味方 30〜60m が 0 だった）
        const A = F.asv || (F.asv = []);
        for (let i = A.length - 1; i >= 0; i--) if (!alive(A[i]) && !A[i]._qing) A.splice(i, 1);   // 組み立て中（_qing）の新手は外さない
        let a30 = 0, aBand = 0;
        for (const u of rt.army.units) if (u.alive && u.team === tm && !u.isPlayer) { const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z); if (d < 30) a30++; else if (d < 60) aBand++; }
        A.forEach((g, i) => { const c = centerOf(g)(), d = Math.hypot(c.x - me.pos.x, c.z - me.pos.z); if (d > 62 || d < 30) hold(g, kClampIn(rt, me.pos.x + (i - 0.5) * 20), kClampIn(rt, me.pos.z + 44)); });
        // 11/14 クラウドれ K287：出した新手が本人から離れて敵の遠い所で立ち尽くす（行き先ありで20秒動かない）→ 出した組を覚え、本人から 24m 超なら本人の脇へ歩かせ直す
        const O = F.asvOut || (F.asvOut = []);
        for (let i = O.length - 1; i >= 0; i--) { const g = O[i]; if (!alive(g)) { O.splice(i, 1); continue; } const c = centerOf(g)(); if (Math.hypot(c.x - me.pos.x, c.z - me.pos.z) > 24 && g.order !== 'move') march(g, [{ x: me.pos.x + 2 + ((i % 4) - 1.5) * 7, z: me.pos.z - 6 - (i % 2) * 5 }]); }
        if (a30 < 14 && A.length) { const g = A.shift(); g.stay = false; g.aggro = 18; g.seekRange = 26; O.push(g); march(g, [{ x: me.pos.x + 2 + (((O.length - 1) % 4) - 1.5) * 7, z: me.pos.z - 6 - ((O.length - 1) % 2) * 5 }]); return; }
        if (aBand < 24 && A.length < 2) {
          const kt = { armor: HONDA.armor, flag: 'honda' };
          const ng = allyGroup(rt, { ...(K1212Q4_OFF ? {} : { queue: (q) => { q._qing = false; } }), faction: 'tokugawa', name: '徳川の新手', anchor: { x: kClampIn(rt, me.pos.x + (A.length - 0.5) * 20), z: kClampIn(rt, me.pos.z + 44) }, facing: Math.PI, width: 14, aggro: 15, seekRange: 16, order: 'hold', fixed: true, noRout: true, fullStrength: true, formation: 'yari' },
            [sq(kt, 'samurai', isTouch ? 3 : 4), sq(kt, 'ashigaru', isTouch ? 8 : 14), sq(kt, 'gun', isTouch ? 2 : 4)]);
          ng.defMult = 1.15; ng.dmgMult = 0.6; ng.stay = true; if (K1225HS) ng._sepHold = true; if (!K1212Q4_OFF && !ng.count) ng._qing = true; A.push(ng);
          F.rfN++; return;
        }
      }
    }
    // 11/12 kaito「陣が幾重にも重なる・時間がたつと小隊対小隊になる」（台帳 K001）：先手の備も崩れたら、二陣・旗本と同じく新手が後ろから入る（先手→二陣→旗本の三重を最後まで保つ）
    for (const [k, name, x, z, flag] of [['honda', '本多の新手', FRONT.x, FRONT.z + 6, 'honda'], ['nijin', '榊原の新手', NIJIN.x, NIJIN.z, 'sakakibara'], ['hata2', '旗本の新手', HON.x - 8, HON.z - 24, 'tokugawa']]) {
      if (n > REAL_CAP - 10 || F.rfN >= 20) break;
      const g = F[k];
      if (g?._qing) continue;   // 組み立て中の新手（下の queue）は、揃うまで次を出さない
      if (alive(g) && g.count >= 9) continue;
      const kt = k === 'honda' ? { armor: HONDA.armor, flag } : { armor: TOKU.armor, flag };
      // 12/12 14:40 UTC クラウド k15持ち主（引っかかりゼロ・_f19 SPAWNLOG T=240：34.1秒『本多の新手』十六人を一コマで組み 36ms・その一コマ 60ms）：
      //   一コマ二人ずつ組み（queue）、揃ってから陣幕の脇を回って持ち場へ歩く。数・並び・強さ・道は同じ。?k1212q5=0 で前
      const path = [{ x: HON.x + 32, z: HON.z + 16 }, { x: HON.x + 32, z: HON.z - 6 }, { x, z }];
      const ng = allyGroup(rt, { ...(K1212Q5_OFF ? {} : { queue: (q) => { q._qing = false; march(q, path); } }), faction: 'tokugawa', name, anchor: { x: HON.x + 18, z: HON.z + 38 }, facing: Math.PI, width: 10, aggro: 16, seekRange: 22, order: 'hold', fixed: true, noRout: true, fullStrength: true, formation: 'yari' },
        [sq(kt, 'samurai', 3), sq(kt, 'ashigaru', 10), sq(kt, 'gun', 3)]);
      ng.defMult = 1.15; ng.dmgMult = 0.6; if (K1225HS) ng._sepHold = true;
      // 陣幕（x -48〜-32・z 130〜142）の東の脇を回る（幕の東の角をかすめる線で、榊原の新手が幕の後ろ (-34,143) に二十秒張り付いた・11/11 act bot）
      if (K1212Q5_OFF || ng.count) march(ng, path); else ng._qing = true;
      // 11/18 クラウド（持ち主）：入れ替わった前の手の残り（一〜三人）が持ち場に一人で突っ立っていた（act bot：本多の新手 n=1 (-46,46) 20秒×2）→ 本陣の後ろへ退かせる
      if (alive(g) && g.count <= 3) { g.stay = false; g.focus = null; const kb = (F._fjBackN = (F._fjBackN || 0) + 1) % 6; march(g, [{ x: HON.x - 22 + kb * 9, z: HON.z + 24 }]); }
      F[k] = ng; F.rfN++;
      if (F.rfN <= 3) rt.say('使番', k === 'honda' ? '先手へ新手が入る！　押し返せ！' : k === 'nijin' ? '二陣へ新手が入る！　陣を空けるな！' : '旗本の新手、本陣の前へ！', 2.8);
      return;
    }
    if (F.step === 2 && F.s2 && (F.e2N || 0) < 4 && sum(F.s2) <= F.n2 * 0.55 && n < 236) {
      F.e2N = (F.e2N || 0) + 1; this.allyWave(rt);
      const g = enemyGroup(rt, { fixed: true, faction: 'toyotomi', name: '毛利の新手', anchor: [{ x: SHITENNO.x, z: SHITENNO.z - 4 }, { x: 14 * WD, z: -6 * WD }, { x: -86 * WD, z: -14 * WD }][(F.e2N - 1) % 3]   /* 11/9 kaito「城の方から三方面」：北の道・北東・北西から順に */, facing: 0, width: 10, aggro: 12, seekRange: 20, order: 'hold', morale: 100, noRout: true, formation: 'yari' },
        [sq(TOYO, 'samurai', 4), sq(TOYO, 'ashigaru', 14), sq(TOYO, 'gun', 3)]);
      g.defMult = 1.3; g.dmgMultPlayer = 0.7; this.charge(rt, g, 12);
      (F.newE ||= []).push(g); F.s2.push(g); F.n2 += g.count;
      rt.say('使番', ['四天王寺の北から毛利の新手！　本陣を目がけて来るぞ！', '北東から大野の手！　横から本陣へ！', '北西から明石の手！　三方から来るぞ！'][(F.e2N - 1) % 3], 3);
    }
    // 台帳 K287（11/13 クラウドる）：布陣図の「明石全登の別働隊」。二の突撃の間に、西（紀州街道の西）から大きく回って家康の本陣へ突く（一度だけ）
    if (F.step === 3 && !F.akashi && rt.t - F.tS > 14 && n < 236) {
      const g = enemyGroup(rt, { fixed: true, faction: 'toyotomi', name: '明石全登の別働隊', anchor: { x: -150 * WD, z: 96 * WD }, facing: 0.5, width: 9, order: 'hold', morale: 100, noRout: true },
        [sq(TOYO, 'samurai', 5), sq(TOYO, 'ashigaru', 12), sq(TOYO, 'gun', 3)]);
      g.noFrontline = true; g.defMult = 1.2;
      this.charge(rt, g, 12, HON);
      F.akashi = g; (F.newE ||= []).push(g);
      rt.say('使番', '西から明石掃部の別働隊！　木津川の辺りを回って本陣へ来るぞ！', 3.4);
    }
    // ④の三の突撃も、信繁の守りが減ったら茶臼山から騎馬の新手が駆け付ける（二度まで）
    if (F.step === 4 && F.n4 && (F.e4N || 0) < 2 && rt.t - F.tS > 40 && this.guards(rt) <= F.n4 * 0.45 && n < 236) {
      F.e4N = (F.e4N || 0) + 1; this.allyWave(rt);
      const g = enemyGroup(rt, { fixed: true, faction: 'toyotomi', name: '真田の騎馬の新手', anchor: { x: CHAUSU.x + 6, z: CHAUSU.z + 14 }, facing: 0.6, width: 8, order: 'hold', morale: 100, noRout: true },
        [sq(SANADA, 'cavalry', 6), sq(SANADA, 'samurai', 6), sq(SANADA, 'ashigaru', 6)]);
      g.noFrontline = true; g.defMult = 1.3; this.charge(rt, g, 10, HONF);
      (F.nobuX ||= []).push(g); F.n4 += g.count;
      rt.say('使番', '茶臼山から真田の騎馬がまた来る！', 3);
    }
  },
  // 前線の厚み（台帳 K001 の①・11/13 クラウドわ）：携帯の見える野（百五十 m の内）は本物の兵しか描かない（軽い兵は禁止）のに、
  //   本物の二百五十の枠を遠くの持ち場に置いたままの味方（岡山口が済んだ後の将軍の旗本・前田・井伊）が食い、
  //   本人の六十 m の内の敵が零〜二人になっていた（描かずの計測・②の三百二十秒で敵の本物は四十二人、味方は百六十人）。
  //   →岡山口が済んだら、その脇の備の名の無い兵を遠景へ戻して枠を空け、本人の前の敵が薄い間は、敵の側（四天王寺・茶臼山）の
  //     七十 m 先から十二人の新手を家康を目がけて寄せる（本人の前を通る）。段の討ち取りの数には入れない。一戦に十まで
  thick(rt) {
    const F = rt.flags, O = F.oka;
    if (F.thT > rt.t) return;
    F.thT = rt.t + 5;
    if (O?.done && !F.thRec) { F.thRec = true; markRecyclable(O.hon, O.maeda, O.ii); }
    // 11/13 クラウドわ（台帳 K013「戦場が空にならない」）：②の後半に敵の本物が五十人まで減り、本人の前が空いた（描かずの流し）→ 一戦に十四まで
    if ((F.thN || 0) >= 14 || F.step === 'oka' || F.step === 0.7) return;
    const P = rt.player.u.pos;
    let eN = 0;
    for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.fleeing && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 60) eN++;
    if (eN >= 26) return;   // 18 だと②で本人の六十 m の内が十八〜二十四人の間ずっと足さず、敵の本物が三十人まで減った（K013・11/13 クラウドわ）
    // 本人が持ち場（段の行き先）から遠い間は足さない（後ろで休む・馬を取りに行く間に新手が湧かない）
    const d = DEST[F.step]?.(rt);
    // 持ち場の脇で斬り合う間も足す（45m だと本陣の前の脇の斬り合いで②の二分間一度も足さず、本人の八十 m の内の敵が十人を切った・K013）。後ろで休む間（七十 m の外）は足さない
    if (!d || !near(P, d, 70)) return;
    const N = 12;
    if (realN(rt) + N > 240) {
      // 本物の枠を、本人から百十 m より遠い味方の備（越前勢・岡山口の残りなど）が食い、敵の本物が三十人まで減っても足せなかった（K013・11/13 クラウドわ）
      //   →遠い味方の名の無い兵を遠景へ戻せる印を付けてから枠を空ける（名のある将・本人の手勢は残る）
      for (const g of rt.army.groups) if (g.team === 0 && !g.recyclable && g !== F.mine && alive(g)) { const c = centerOf(g)(); if (Math.hypot(c.x - P.x, c.z - P.z) > 110) markRecyclable(g); }
      freeRoom(rt, realN(rt) + N - 240);
    }
    if (realN(rt) + N > 244) return;
    const src = F.step === 1 ? SHITENNO : CHAUSU, dx = src.x - P.x, dz = src.z - P.z, L = Math.hypot(dx, dz) || 1, k = Math.min(1, 70 / L);
    const x = Math.max(-160 * WD, Math.min(160 * WD, P.x + dx * k)), z = Math.max(-160 * WD, Math.min(160 * WD, P.z + dz * k));
    const side = F.step === 1 ? TOYO : SANADA;
    const g = enemyGroup(rt, { fixed: true, faction: 'toyotomi', name: F.step === 1 ? '毛利の後備' : '真田の後備', anchor: { x, z }, facing: Math.atan2(-dx, -dz), width: 8, aggro: 12, order: 'hold', morale: 100, noRout: true, formation: 'yari' },
      [sq(side, 'samurai', 3), sq(side, 'ashigaru', 7), sq(side, 'gun', 2)]);
    g.defMult = 1.1; this.charge(rt, g, 12);
    g._thStep = F.step; (F.thG ||= []).push(g);
    (F.newE ||= []).push(g); F.thN = (F.thN || 0) + 1;
  },
  // 11/9 kaito 二回目：敵の大将が突っ立つ・回るだけにしない／味方も大将に掛かる／旗本の鉄砲が真田の騎馬を撃つ／本陣が襲われたら他の陣が助けに来る
  pressure(rt, dt) {
    const F = rt.flags, I = F.ieyasu;
    // 11/17 K359：家康は床几に座ったまま（旗本の持ち場の寄せや斬り合いに引かれて歩かない）。③で馬に乗ったら退く
    // 勝永と信繁は隊の先頭へ出て、家康の方へ駆ける（後ろで馬に乗ったまま止まらない）。序盤は討てないが、味方は斬り掛かれる（命は六割より下がらない）
    F.katsuU ||= F.katsu?.units.find((u) => u.name === NAMES.katsunaga);
    for (const [L, g] of [[F.katsuU, F.katsu], [F.step >= 4 ? F.nobuU : null, F.nobu]]) {
      if (!L || !L.alive) continue;
      // 12/19 クラウド k15持ち主：act bot 0403 で毛利勝永が味方の兵に討たれた（本人0/味方・史実は城へ退く）＝隊が崩れた後・殿の隊へ移った後は下の命の底の枝を通らず invuln が false のまま残っていた → その時は討てない将に戻す（?k1219ki=0 で前）
      if (!K1219KI_OFF && L === F.katsuU && (!g || g.routed || L.group !== g || L.fleeing)) { L.invuln = true; L.mustLive = true; continue; }
      if (!g || g.routed) continue;
      // 周りの隊が三割を切ったら、大将の命の底上げも外す（一人だけ残らない。kaito 遊び5-24）
      const left = g.units.filter((q) => q.alive && !q.fleeing).length, lone = left <= Math.max(3, (g._n0 || (g._n0 = g.units.length)) * 0.3);
      // 12/27 kaito2 毎時（K1688 kaito「毛利勝永の部隊が赤備えになったりしてる」）：段2 の 150 秒、勝永の十五m 内の敵 14 人のうち 13 人が真田の赤備え・毛利の兵は 1 人
      //   （描かずの数え。勝永は討てない将で、手勢が尽きた後も一騎で家康へ駆け、真田の塊の中に名札つきで居続けた＝名札の周りが赤備えに見える）。
      //   手勢が三割を切ったら、信繁（上の nbRet）と同じく一度 四天王寺へ引く（史実でも城へ退く。段6 の殿は前のまま新しく出る）。兵は消さない・足さない。?k1688k=0 で前
      if (!K1688K_OFF && L === F.katsuU && F.ktRet) { L.invuln = true; L.mustLive = true; continue; }
      if (!K1688K_OFF && L === F.katsuU && lone && (F.step === 'oka' || F.step >= 2 && F.step < 6) && !F.ktRet) {
        F.ktRet = true; F.ktRetT = rt.t; g.order = 'move'; g.stay = true; g._charge = false; g.allOutRun = true; g.dest = { x: SHITENNO.x, z: SHITENNO.z }; g.anchor = { ...g.dest }; g.path = null; g.focus = null;
        L.invuln = true; L.mustLive = true; L.target = null; rt.say(NAMES.katsunaga, '手勢が尽きた。四天王寺まで引き、新手をまとめよ！', 2.8); continue;
      }
      if (L === F.nobuU && lone && F.step < 4 && !F.nbRet) { F.nbRet = true; g.order = 'move'; g.dest = { x: CHAUSU.x, z: CHAUSU.z }; g.anchor = { ...g.dest }; rt.say('真田信繁', '兵が尽きた。一度退け！', 2.6); }   // 遊び5-24：周りが三割を切ったら信繁も一度茶臼山へ引く（一人だけ暴れ残らない）
      // 11/19 クラウド持ち主（02:50 の回）：勝永の命を毎コマ六割へ戻すので、act bot が勝永その人に八十六太刀・百五十秒（段2〜3）斬り続け、討ち取りは0（「斬り合う相手が少ない」の根）。
      //   本人の刃が六割の下へ削った分を数え、命の七割を越えたら手傷を負って隊の奥へ馬で退く（史実でも城へ退く。以後は狙えず、本人はほかの兵と斬り合う）
      if (L !== F.nobuU && L.woundOut) continue;
      if (L !== F.nobuU) {
        const fl = (L.maxHp || 190) * 0.6, P0 = rt.player.u;
        if (L.hp < fl && P0 && Math.hypot(P0.pos.x - L.pos.x, P0.pos.z - L.pos.z) < 6) F.katsuAbs = (F.katsuAbs || 0) + (fl - L.hp);
        if ((F.katsuAbs || 0) >= (L.maxHp || 190) * 0.7) {
          L.invuln = true; L.mustLive = true; L.hp = Math.max(L.hp, (L.maxHp || 190) * 0.3); rt.army.generalWounded(L, P0);
          rt.say(NAMES.katsunaga, '浅手じゃ！　者ども、ここを支えよ！', 2.8); continue;
        }
        L.invuln = false; L.hp = Math.max(L.hp, fl);
      }   // K351：勝永はすぐ討ち取れない（史実でも城へ退く）
      // 真田の隊が崩れたら、信繁は一人で立ち続けず、残る旗本とともに安居の天神へ退く（史実の最期の地。kaito 遊び5-24）
      if (L === F.nobuU && lone && !F.nobuRetreat && F.step >= 2 && F.step <= 4) {
        F.nobuRetreat = true;
        g.order = 'move'; g.stay = true; g._charge = false; g.allOutRun = true; g.dest = { x: YASUI.x, z: YASUI.z }; g.path = null; g.focus = null;
        rt.say('真田信繁', '運の末か。安居の天神へ退く。続け！', 3.2);
      }   // 信繁は安居の天神まで討たれない（ここで討たれると④の途中で終幕へ飛んだ・11/9 通し）
      // 11/12 kaito 遊び5-21：勝永が前線の手前（隊の後ろ）で突っ立っていた。突撃の間だけでなく、構え（hold）・本陣へ走る間（move）も隊の先頭に立つ
      const lead = L === F.katsuU && (g.order === 'hold' || g.order === 'move') || L === F.nobuU && g.order === 'move' && F.k325?.ph === 'rush';   // 11/16 K325：信繁は最後の突撃の楔の先に立つ
      // 12/05 13時 クラウド k15持ち主：隊の号令が attack の間は下の「本人が六m 内なら本人へ」まで来ず、勝永が本人の三m 半で的なしに立った（★ 二本）。
      //   本人へ向けると倒れが増えた（前の回で戻した）ので、的が無い時だけ、本人のそば五m 内の徳川の兵（本人以外）を的にする。居なければ本人
      if (L === F.katsuU && !L.target && !L.atk && rt.player.u?.alive && !rt.player.u.noTarget) {
        const P0 = rt.player.u;
        if (Math.hypot(P0.pos.x - L.pos.x, P0.pos.z - L.pos.z) < 5) { const o = rt.army.nearestEnemy(L, 5, (q) => q !== P0 && !q.fleeing); L.target = o || P0; L.watch = null; }
      }
      if (!I || !I.alive || !(g.order === 'hold' && g._charge || lead)) continue;
      // 12/05 クラウド持ち主（act bot 174秒「すぐそばの敵が6秒以上なにもしない＝毛利勝永」・tools/_k15_katsuidle.mjs：段3 の221〜229秒、勝永は本人を的にしたまま一〜三m で九秒に一太刀）：
      //   隊の先頭へ毎コマ引き戻す足が、本人と斬り合う間合いを外していた。本人が六m 内にいる間は引き戻さず、本人へ向かわせる（勝永の命の底と一太刀の上限は今のまま）
      { const P0 = rt.player.u; if (L === F.katsuU && P0?.alive && !P0.noTarget && Math.hypot(P0.pos.x - L.pos.x, P0.pos.z - L.pos.z) < 6) { if (!L.target || !L.target.alive || L.target !== P0 && L.target.pos && Math.hypot(L.target.pos.x - L.pos.x, L.target.pos.z - L.pos.z) > 3) { L.target = P0; L.watch = null; } continue; } }
      let cx = 0, cz = 0, k = 0; for (const u of g.units) if (u !== L && u.alive && !u.fleeing) { cx += u.pos.x; cz += u.pos.z; k++; }
      if (!k) continue; cx /= k; cz /= k;
      const aim = g.order === 'move' && g.dest ? g.dest : I.pos;
      const dx = aim.x - cx, dz = aim.z - cz, dl = Math.hypot(dx, dz) || 1, tx = cx + dx / dl * 3, tz = cz + dz / dl * 3;
      const ex = tx - L.pos.x, ez = tz - L.pos.z, ed = Math.hypot(ex, ez);
      if (ed > 2.5 && !(L.target && L.target.alive && (!L.target.pos || Math.hypot(L.target.pos.x - L.pos.x, L.target.pos.z - L.pos.z) < 3))) { const st = Math.min(ed, 4 * dt); L.pos.x += ex / ed * st; L.pos.z += ez / ed * st; if (rt.world.heightAt) L.pos.y = rt.world.heightAt(L.pos.x, L.pos.z); }
    }
    // 遊び5-25：本人へ向き直った敵は六秒まで本人を狙い続ける（共通のとどめ・寄せ・加勢の決まりが一秒の内に味方の足軽へ戻していた・印で 80 回/10 秒）
    if (F.pL?.length) { const P = rt.player.u; F.pL = F.pL.filter((e) => { const u = e.u; if (!u.alive || u.fleeing || !P.alive || P.noTarget || rt.t > e.until || Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 5.5) return false; if (u.target !== P && !u.atk && !u.swing) u.target = P; return true; }); }
    if (!I || !I.alive || F.pT > rt.t) return;
    F.pT = rt.t + 1;
    // kaito 11/11 遊び5-23・25：兵は目の前の本人と有名な武将に掛かる（家康へ走るだけで、そばの本人を見逃さない）
    {
      const P = rt.player.u, gens = [F.katsuU, F.nobuU].filter((q) => q && q.alive && !q.fleeing && !q.woundOut);
      // 11/12 遊び5-25：家康へ寄せる真田・毛利の兵（突撃の hold・stay）は、すでに相手がいると本人が二m 横に立っても見向きもしなかった（act bot の段2で、本人の七m 内の敵五人のうち本人を狙う者0）
      //   → 本人が三・二m の内（手の届く所）か、今の相手より一m 以上近く五m の内なら本人へ向き直る（本人へ掛かるのは四人まで・六秒は狙いを保つ。一度の傷の上限は上の三割の決まりのまま）
      F.pL ||= []; let onP = F.pL.length;
      for (const u of rt.army.units) {
        // 使番（noTarget・civ）は命を運ぶだけ。将へ掛からせると、将が討たれた後も倒れた将を狙い続けていた（act bot 681秒・1125回）
        if (!u.alive || u.fleeing || u.isPlayer || u.type === 'gun' || u.isCourier || u.civ) continue;
        // 12/23 23時 クラウド k15持ち主（act bot 2132：岡山口の段で真田信繁の旗本の一騎が本人を百三十秒・東へ二百四十m 追い、bot は命百のまま「避」で戦場の外まで流れ、段2 が延びた）
        //   → 本人を追う名の無い敵は、追い始めた所から五十m で追いを止め、組の持ち場（anchor）へ十二秒戻る（後送と同じ rearWound・一m 八十の内の相手には打ち返す）。二十秒は本人へ掛け直さない。?k1223ch=0 で前
        if (!K1223CH_OFF && u.team === 1 && !u.name) {
          const CF = F.chF ||= new Map(), CD = F.chCd ||= new Map();   // 追い始めた所・掛け直さない時（兵に字を足さない）
          if (u.target === rt.player.u) {
            let c = CF.get(u); if (!c) CF.set(u, c = { x: u.pos.x, z: u.pos.z }); c.seen = rt.t;
            // 12/25 14時 クラウド k15持ち主（ledger 15488・act bot 0621：大野治房の備の三人が段3 に本人を百m 余り追い、bot は命百のまま『避』で東へ二百八十秒）
            //   → 共通の寄せ・とどめが一瞬ほかの相手へ付け替えると追い始めた所が消えて五十m に届かず、持ち場（anchor）の無い組は戻す先も無かった。
            //   追い始めた所は本人から十秒離れるまで保ち、持ち場の無い組は追い始めた所へ戻す。?k1225cf=0 で前
            const a = u.group?.anchor || (K1225CF_OFF ? null : c);
            if (a && !u.rearWound && Math.hypot(u.pos.x - c.x, u.pos.z - c.z) > 50 && (a === c || Math.hypot(u.pos.x - a.x, u.pos.z - a.z) > 30)) { u.target = null; u.atk = null; u.charging = false; u.rearWound = { to: { x: a.x, z: a.z }, t: rt.t + 12 }; CF.delete(u); CD.set(u, rt.t + 20); continue; }
          } else if (CF.size && CF.has(u) && (K1225CF_OFF || rt.t - CF.get(u).seen > 10)) CF.delete(u);
          if (CD.size && CD.has(u)) { if (CD.get(u) > rt.t) continue; CD.delete(u); }
        }
        if (u.target?.alive) {
          if (u.team !== 1 || u.target === P || onP >= 4 || F.pL.some((e) => e.u === u) || !P.alive || P.noTarget || u === F.nobuU || u.target.isStruct) continue;
          const dp = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
          if (dp > 5 || dp > 3.2 && dp > Math.hypot(u.pos.x - u.target.pos.x, u.pos.z - u.target.pos.z) - 1 || Math.abs(P.pos.y - u.pos.y) > 2 || rt.army.wallBetween(u.pos, u.team, P.pos)) continue;
          u.target = P; u.watch = null; u.moveTo = null; onP++; F.pL.push({ u, until: rt.t + 6 }); continue;
        }
        let t = null;
        if (u.team === 1 && P.alive && !P.noTarget && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 9) t = P;
        else if (u.team === 0) { for (const q of gens) if (Math.hypot(u.pos.x - q.pos.x, u.pos.z - q.pos.z) < 12) { t = q; break; } }
        if (t && Math.abs(t.pos.y - u.pos.y) < 3 && !rt.army.wallBetween(u.pos, u.team, t.pos)) u.target = t;
      }
      // 11/12 遊び5-22：敵の騎馬は目の前の足軽に目もくれず本陣へ突っ込んでいた→本陣へ駆ける道の前（家康の側）三m 内に徳川の兵がいれば、まずそれに掛かる
      if (I?.pos) for (const u of rt.army.units) {
        if (!u.alive || u.fleeing || u.team !== 1 || !u.mounted || u.name || F.pL.some((e) => e.u === u)) continue;
        const tg = u.target, dI = Math.hypot(I.pos.x - u.pos.x, I.pos.z - u.pos.z);
        if (tg?.alive && tg.pos && tg !== I && Math.hypot(tg.pos.x - u.pos.x, tg.pos.z - u.pos.z) < 4) continue;
        if (dI < 3) continue;
        // 11/19 クラウド持ち主（K374 の重さ）：騎馬ごとに兵二千余りを全部なめていた（行ごとの写しで一コマ約0.6ms）→升目の近い敵の探し（三m）で同じ決まり
        const best = rt.army.nearestEnemy(u, 3, (q) => q.team === 0 && !q.isPlayer && !q.fleeing && !q.noTarget && q !== I && !q.isStruct &&
          ((q.pos.x - u.pos.x) * (I.pos.x - u.pos.x) + (q.pos.z - u.pos.z) * (I.pos.z - u.pos.z)) >= 0 && Math.abs(q.pos.y - u.pos.y) <= 2);
        if (best) { u.target = best; u.moveTo = null; }
      }
    }
    // 旗本の鉄砲の一斉射撃：本陣へ駆けて来る敵の騎馬を、近い者から二騎ずつ落とす（七秒ごと）
    //   12/05 クラウド k15持ち主：act bot 0756 で『旗本の一斉射撃0回』＝騎馬は本陣の前の備と三十m 余りで組み合い、家康の三十四m の内へ入らなかった。
    //   描かずの足跡（tools/_k15_volley.mjs）で騎馬が家康へ一番近づくのは段2〜4で五十〜七十m。火縄の届く七十m の内の騎馬を撃つ（数と七秒の間は同じ）
    //   act bot 三本とも0回のまま：旗本の鉄砲八人は開戦三十七秒で六人が本陣を離れ、残り二人も討たれていた。本陣の四十m の内に居る味方の鉄砲（二陣・旗本の二の備の鉄砲も）で撃つ
    const guns = rt.army.units.filter((u) => u.alive && u.team === 0 && u.type === 'gun' && !u.fleeing && !u.isPlayer && Math.hypot(u.pos.x - I.pos.x, u.pos.z - I.pos.z) < 40);
    if (F.step >= 2) { F.volGunMin = Math.min(F.volGunMin ?? 99, guns.length); let md = 999; for (const u of rt.army.units) if (u.alive && u.team === 1 && (u.mounted || u.type === 'cavalry') && !u.name && !u.fleeing) md = Math.min(md, Math.hypot(u.pos.x - I.pos.x, u.pos.z - I.pos.z)); F.volMinD = Math.min(F.volMinD ?? 999, Math.round(md)); VOL.gunMin = F.volGunMin; VOL.minD = F.volMinD; }   // 確かめ用の数
    if (guns.length && F.step >= 2 && !(F.volT > rt.t)) {
      const rid = rt.army.units.filter((u) => u.alive && u.team === 1 && (u.mounted || u.type === 'cavalry') && !u.name && !u.fleeing && Math.hypot(u.pos.x - I.pos.x, u.pos.z - I.pos.z) < 70)
        .sort((a, b) => Math.hypot(a.pos.x - I.pos.x, a.pos.z - I.pos.z) - Math.hypot(b.pos.x - I.pos.x, b.pos.z - I.pos.z));
      if (rid.length) {
        F.volT = rt.t + 7; F.volN = (F.volN || 0) + 1;
        if (!F.volSaid) { F.volSaid = true; rt.say('鉄砲頭', '騎馬が来るぞ。鉄砲、放て！', 2.6); }
        sfx('volley', 0.9); rt.volN = F.volN;   // 確かめ用の数（K019）
        for (const u of rid.slice(0, 2)) rt.army.kill(u, guns[0]);
        F.volKill = (F.volKill || 0) + Math.min(2, rid.length);
        VOL.n = F.volN; VOL.kill = F.volKill;
      }
    }
    // 本陣が襲われたら、二陣・旗本の二の備・残った先手が助けに走る（本陣の後ろでくすぶらない）
    let near = 0; for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.fleeing && Math.hypot(u.pos.x - I.pos.x, u.pos.z - I.pos.z) < 22) near++;
    if (near >= 3) {   // 11/9 kaito 四5：本陣が襲われているのに後ろで兵が突っ立っていた（六人まで待った）
      if (alive(F.hon)) { F.hon.aggro = 24; F.hon.seekRange = 28; }
      // 寄る先が陣幕（x -48〜-32・z 130〜142）の内に入ると、幕に当たって七人が一点に重なり動かなかった（11/11 act bot・榊原の新手 (-44,133)）→ 幕の前（北）へ出す
      // 幕の内に居る隊を南（幕の前）の持ち場へ向けると、閉じた前の幕に十五人が押し合って止まった（11/13 act bot・榊原の新手 (-47,131)・重なり24組）
      //   → 幕の内に居る隊は、まず後ろ（北）の口から出て西の脇を回ってから持ち場へ
      [F.nijin, F.hata2, F.honda].forEach((g, i) => {
        if (!alive(g) || g === F.mine) return;
        g._apCharge = false; let hx = I.pos.x + (i - 1) * 8, hz = I.pos.z - 8;
        if (hx > -62 && hx < -29 && hz > 152 && hz < 180) hz = 153;   // 11/13 クラウドれ：隊の幅(10)と深さが幕の北の縁にかかり、榊原の新手13人が (-47,132) で重なった→幕から余裕を取る
        const c = centerOf(g)();
        if (c.x > -52 * WD && c.x < -28 * WD && c.z > 159 * WD && c.z < 179 * WD && hz < 164) {
          if (!g._outMaku) {
            g._outMaku = true; g.stay = false; g.order = 'move'; g.dest = { x: -58, z: c.z }; g.anchor = { ...g.dest };   // 11/13 クラウドこ：幕の内の西の縁(-46,141)で20秒止まった→まず真横の西へ出る
            g.onArrive = (q) => { q.dest = { x: -56 * WD, z: 169 * WD }; q.anchor = { ...q.dest }; q.onArrive = (r) => { r.onArrive = null; r._outMaku = false; hold(r, hx, hz); r.aggro = 22; r.seekRange = 26; }; };
            g.aggro = 22; g.seekRange = 26;
          }
          return;
        }
        // 幕の北に居る隊を幕の南の持ち場へまっすぐ向けると、幕の角をかすめて止まった（11/13 act bot・本多の新手 (-31,142) 二十秒）
        //   → 幕の東（または西）の脇を回ってから持ち場へ（allyWave と同じ回り方）
        if (c.z > 179 * WD && hz < 163 && hx > -54 && hx < -26) {
          if (!g._outMaku) {
            const sx = c.x < HON.x ? -16 : 16;
            g._outMaku = true; g.stay = false; g.order = 'move'; g.dest = { x: HON.x + sx, z: HON.z + 14 }; g.anchor = { ...g.dest };
            g.onArrive = (q) => { q.dest = { x: HON.x + sx, z: HON.z - 6 }; q.anchor = { ...q.dest }; q.onArrive = (r) => { r.onArrive = null; r._outMaku = false; hold(r, hx, hz); r.aggro = 22; r.seekRange = 26; }; };
            g.aggro = 22; g.seekRange = 26;
          }
          return;
        }
        g._outMaku = false; hold(g, hx, hz); g.aggro = 22; g.seekRange = 26;
      });
      // 11/13 K020（act bot：本陣の敵 30〜48 人の間、本陣へ寄る味方の組は 13 組のうち 0〜2 組だけだった）：
      //   ほかの味方の備（新手・残った先手の隊など。本陣・手勢・越前勢・上の三組を除く）も、本陣の前（幕の北 z−20）へ寄せて敵に掛かる（十二秒に一度・隊ごと）
      if (near >= 12) {
        // 本陣に敵が 十二人以上：残る味方の備は（本陣の旗本・手勢の前の備も含め）ほぼ全部が本陣の前へ駆けて掛かる（六秒に一度・隊ごと）。越前勢・手勢の「持ち場」の決めもこの間は解く
        let k = 0;
        for (const g of rt.army.groups) {
          if (g.team !== 0 || !alive(g) || g.isPlayerSquad || g === F.hon) continue;
          if (g.units.filter((q) => q.alive).length < 4 || (g._helpT || 0) > rt.t) continue;
          const c = centerOf(g)(); if (!c || Math.hypot(c.x - I.pos.x, c.z - I.pos.z) > 260) continue;
          g._helpT = rt.t + 6; g._apCharge = false; g.stay = false; g.allOutRun = true; hold(g, I.pos.x + ((k++ % 5) - 2) * 10, I.pos.z - 18); g.aggro = 24; g.seekRange = 34;
        }
      }
      if (!F.helpSaid) { F.helpSaid = true; rt.say('使番', '本陣が襲われておる！　二陣、旗本、本陣へ戻れ！', 3); }
      const M = F._jin?.M; if (M && !F.helpMass) { F.helpMass = true; try { M.waki?.moveTo(I.pos.x + 12, I.pos.z + 2, 20); M.hata?.moveTo(HON.x, HON.z + 12, 24); } catch (e) { /* そのまま */ } }
    }
  },
  // 真田を破ったら味方は追う（追撃が無いと殿の意味が無い）。⑤は退く赤備えを、⑥は毛利の殿を
  pursue(rt) {
    const F = rt.flags;
    // 11/28 19:10 クラウド k15持ち主（act bot --mobile 1858 663秒 ★★：追う旗本の二の備10人が考えの間引き（qualityAbstract）のまま (-57,14) の一点に重なった）：
    //   追う間、間引かれて相手の無い兵は要の周りの持ち場（五人一列・一歩半おき）へ歩かせる（天王寺砦の殿と同じ手。人は足さない・瞬間移動しない）
    if (F._puLT != null) { const span = Math.min(0.25, rt.t - F._puLT);
      if (span > 0) [F.nijin, F.hata2].forEach((g) => { if (!alive(g) || !g.anchor) return; let i = -1;
        for (const v of g.units) { i++; if (!v.alive || v.gone || v.fleeing || v.atk || (v.target && v.target.alive) || !(v.qualityAbstract || v.farSim)) continue;
          const tx = g.anchor.x + (i % 5 - 2) * 1.8, tz = g.anchor.z + Math.floor(i / 5) * 1.6, dx = tx - v.pos.x, dz = tz - v.pos.z, dd = Math.hypot(dx, dz);
          if (dd < 0.6) continue; const k = Math.min((v.speed || 2.4) * span, dd) / dd; v.pos.x += dx * k; v.pos.z += dz * k; } }); }
    F._puLT = rt.t;
    if (F.puT > rt.t) return;
    F.puT = rt.t + 2;
    const to = F.step === 6 && alive(F.shin) ? centerOf(F.shin)() : { x: -66 * WD, z: -16 * WD };
    [F.nijin, F.hata2].forEach((g, i) => { if (alive(g)) { g.stay = false; g._apCharge = false; g.order = 'attack'; g.anchor = { x: to.x + (i ? 8 : -8), z: to.z + 12 }; g.aggro = 24; g.seekRange = 34; } });
    if (!F.puSaid) { F.puSaid = true; rt.say('使番', '赤備えが崩れた！　追え、追え！', 2.8); try { F._jin?.M?.ni?.reform?.(); F._jin?.M?.mizu?.moveTo(-50, 10, 60); } catch (e) { /* そのまま */ } }
  },
  // 敵の新手が来たら、味方の援軍も同じだけ来て、前へ出て戦う（11/9 kaito「味方が圧倒的に少ない・後ろで待たない」）
  allyWave(rt) {
    const F = rt.flags;
    if (realN(rt) > 238 || (F.awN || 0) >= 10) return;
    F.awN = (F.awN || 0) + 1;
    const NM = ['水野勝成の手', '本多忠政の手', '藤堂高虎の手', '伊達政宗の手', '浅野長晟の手', '黒田長政の手', '酒井家次の手', '細川忠興の手', '片倉重長の手', '榊原の後詰'];
    const FL = ['mizuno', 'honda', 'todo', 'date', 'asano', 'kuroda', 'tokugawa', 'tokugawa', 'date', 'sakakibara'];
    const k = (F.awN - 1) % NM.length, kt = { armor: TOKU.armor, flag: FL[k] };
    const from = { x: HON.x + (F.awN % 2 ? 34 : -30), z: HON.z + 40 };
    // 12/12 13:35 UTC クラウド k15持ち主（引っかかりゼロ・_f19 SPAWNLOG：377.8秒『水野勝成の手』十七人を一コマで組み 17ms）：一コマ二人ずつ組み（queue）、揃ってから駆け出す。数・並び・強さ・出る所は同じ。?k1212aw0 で前
    const AWQ = !(typeof location !== 'undefined' && /[?&]k1212aw0\b/.test(location.search));
    const g = allyGroup(rt, { faction: 'tokugawa', name: NM[k], anchor: from, facing: Math.PI, width: 10, aggro: 22, seekRange: 34, order: 'hold', fixed: true, noRout: true, fullStrength: true, formation: 'yari', ...(AWQ ? { queue: (q) => route(q) } : {}) },
      [sq(kt, 'samurai', 3), sq(kt, 'ashigaru', 11), sq(kt, 'gun', 3)]);
    g.defMult = 1.15; g.dmgMult = 0.7; (F.aw ||= []).push(g);
    // 今の戦いの真ん中（主人公の居所の少し前）へ駆けて、着いたら攻める
    //   行き先は主人公の居所ではなく敵の真ん中（主人公の周りに五十人が固まり、主人公が十五分動けなかった・11/9 通し）
    let ex = 0, ez = 0, en = 0; const I = F.ieyasu?.alive ? F.ieyasu.pos : HON;
    for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.fleeing && Math.hypot(u.pos.x - I.x, u.pos.z - I.z) < 90) { ex += u.pos.x; ez += u.pos.z; en++; }
    const t = en ? { x: ex / en, z: ez / en } : { x: NIJIN.x, z: NIJIN.z - 20 };
    const go = (q) => { q.order = 'move'; q.dest = { x: t.x, z: t.z }; q.anchor = { x: t.x, z: t.z }; q.onArrive = (r) => { r.onArrive = null; r.order = 'attack'; r.stay = false; r.aggro = Math.max(r.aggro || 0, 40); r.seekRange = Math.max(r.seekRange || 0, 60); }; };   // 着いた時には敵が動いていて三十四歩の外に居り、伊達政宗の手が (-50,117) で攻めのまま二十秒立った（11/11 act bot）→ 着いたら広く探す
    // 陣幕（x -48〜-32・z 130〜142）を挟む時は、来た側の脇を回ってから（幕の後ろに当たり、本多忠政の手が (-45,143) で二十秒止まった・11/11 act bot）
    const sx = from.x < HON.x ? -14 : 14, cross = t.z < HON.z + 2 && Math.abs(from.x + (t.x - from.x) * (from.z - HON.z - 12) / ((from.z - t.z) || 1) - HON.x) < 13;
    function route(g) {
      if (cross) { g.order = 'move'; g.dest = { x: HON.x + sx, z: HON.z + 14 }; g.anchor = { ...g.dest }; g.onArrive = (q) => { q.dest = { x: HON.x + sx, z: HON.z - 6 }; q.anchor = { ...q.dest }; q.onArrive = go; }; }
      else go(g);
    }
    if (!AWQ) route(g);
    if (F.awN <= 4) rt.after(2, () => rt.say('使番', NM[k] + '、駆け付けた！', 2.4));
  },
  // 死ぬ間際に味方が駆け付ける（11/9 夕 kaito K031「死ぬギリギリで味方が駆けつける軍勢の入れ混じり」）
  //   主人公の命が三割を切り、三人より多くの敵に寄られたら、後ろ（敵と逆の側）から新手が駆け込み、主人公の周りで斬り合う。
  //   本物の兵の枠に空きが無ければ、近くの味方の隊を主人公の所へ走らせる。四十五秒に一度・五度まで。
  rescue(rt, dt) {
    const F = rt.flags, P = rt.player.u;
    if (!P.alive || (F.rsN || 0) >= 5 || F.rsT > rt.t) return;
    if ((F.rsC = (F.rsC || 0) + dt) < 0.5) return; F.rsC = 0;
    if (P.hp > (P.maxHp || 100) * 0.3) return;
    let n = 0, ex = 0, ez = 0;
    for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.fleeing) { const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z); if (d < 10) { n++; ex += u.pos.x; ez += u.pos.z; } }
    if (n < 3) return;
    F.rsN = (F.rsN || 0) + 1; F.rsT = rt.t + 45;
    // 敵の塊と逆の側、二十二歩の所から
    let dx = P.pos.x - ex / n, dz = P.pos.z - ez / n; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const at = { x: P.pos.x, z: P.pos.z };
    const rush = (g) => { g.stay = false; g._apCharge = false; g.order = 'move'; g.dest = { ...at }; g.anchor = { ...at }; g.aggro = Math.max(g.aggro || 0, 30); g.seekRange = Math.max(g.seekRange || 0, 40); g.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; q.aggro = 40; q.seekRange = 50; }; };
    const NM = ['水野の手', '本多の後詰', '藤堂の手', '井伊の手', '旗本の若党'], FL = ['mizuno', 'honda', 'todo', 'ii', 'tokugawa'];
    const k = (F.rsN - 1) % NM.length;
    let name = NM[k];
    if (realN(rt) <= 240) {
      const kt = { armor: TOKU.armor, flag: FL[k] };
      const g = allyGroup(rt, { faction: 'tokugawa', name: NM[k], anchor: { x: P.pos.x + dx * 22, z: P.pos.z + dz * 22 }, facing: Math.atan2(-dx, -dz), width: 7, aggro: 30, seekRange: 40, order: 'hold', fixed: true, noRout: true, fullStrength: true },
        [sq(kt, 'samurai', 3), sq(kt, 'ashigaru', 6)]);
      g.defMult = 1.15; g.dmgMult = 0.8; (F.aw ||= []).push(g); rush(g);
    } else {
      let best = null, bd = 80;
      for (const g of [...(F.aw || []), F.nijin, F.hata2]) if (alive(g) && g.name) { const c = centerOf(g)(), d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z); if (d < bd) { bd = d; best = g; } }
      if (!best) return;
      rush(best); name = best.name;
    }
    rt.say('使番', name + '、助太刀に参った！', 2.4);
  },
  // 信繁の守り（旗本と馬廻）の生きている数。信繁本人は数えない
  guards(rt) {
    const F = rt.flags;
    let n = 0;
    for (const g of [F.nobu, F.nobu2, F.nobu3, ...(F.nobuX || [])]) if (g) for (const u of g.units) if (u.alive && !u.fleeing && u !== F.nobuU) n++;
    return n;
  },
  // ⑤ 疲れ果てた信繁は安居の天神へ退く。追って討つ
  stage5(rt) {
    const F = rt.flags;
    F.step = 5; F.tS = rt.t;
    rt.award((t) => t.side.push('真田信繁の旗本を討った'), '真田信繁の旗本を討った');
    rt.unmark('k15');
    flee([F.nobu2, F.nobu3, ...(F.nobuX || [])].filter(Boolean));
    // 11/19 クラウド持ち主（02:50 の回）：信繁が崩れた後も、本人から遠い毛利の新手・待つ備（-56,24）が attack のまま遠くの軽い考えで一点に重なって止まった（act bot 421秒 ★★）。
    //   真田が崩れれば天王寺口の豊臣方も城へ退く（史実）。本人の六十m の外の毛利の新手は背を向ける（間近で斬り合う組は残す）
    { const P = rt.player.u; if (P) flee([...(F.newE || []), ...(F.rsv || [])].filter((q) => alive(q) && !q.routed && /^毛利の新手/.test(q.name || '') && (() => { const c = centerOf(q)(); return Math.hypot(c.x - P.pos.x, c.z - P.pos.z) > 60; })())); }
    if (F.nobuU) F.nobuU.onWound = null;   // 安居の天神では討てる（onWound が残ると遊び手の止めが通らない）
    const g = F.nobu;
    // 信繁は安居の天神の杜まで退いてから討てる（途中で討てると、天神へ一度も行かずに勝ちになった。三3・九2・critic60）
    // 旗本が崩れて（routed）いても、信繁と残りの者は一つの隊として天神の杜へ退く（崩れたままでは動かず、本陣の前で討たれた）
    //   残った旗本は討ち散らされて城（北）へ落ちる。信繁だけが天神の杜へ退く（旗本と組み合ったまま本陣の前で四十秒止まった）
    if (g) {
      // noRetinue：供回りの侍を見えない所で足す仕組み（lord_retinue）が、散らした旗本の代わりを足し続け、隊が百七十人に膨らんだ
      g.routed = false; g.noRout = true; g.morale = 100; g.noRetinue = true;
      for (const u of g.units) if (u.alive) { u.target = null; u.atk = null; u.swing = null; if (u === F.nobuU) u.fleeing = false; else { u.moraleFleeDir = { x: 0.3, z: -1 }; u.fleeing = true; u.fleeT = rt.army.time; } }
    }
    // 退きは駆け足（歩きでは天神まで百秒かかり、先に着いた主人公が杜で待たされた）
    if (g) { g._charge = false; g.stay = true; g.speed = Math.max(g.speed || 0, 5.2); g.order = 'move'; g.dest = { x: YASUI.x, z: YASUI.z }; g.anchor = { x: YASUI.x, z: YASUI.z }; g.aggro = 0; g.seekRange = 0; g.onArrive = (q) => { q.order = 'hold'; q.anchor = { x: YASUI.x, z: YASUI.z }; q.aggro = 8; q.seekRange = 12; }; }
    // 信繁の足も駆け足に（隊の要だけ速めても本人が毎秒 2.6m で歩き、馬の主人公が杜で七十秒待たされた）
    if (F.nobuU) { F.nobuU.invuln = true; F.nobuU.run = Math.max(F.nobuU.run || 0, 5); F.nobuU.speed = Math.max(F.nobuU.speed || 0, 3); }
    // 越前勢は天神の前に先回りせず、信繁の後ろから追う（先回りして道の途中で組み合い、信繁が茶臼山の脇で止まった）。杜に着いてから寄せる（update）
    if (alive(F.echizen)) { const c = centerOf(F.echizen)(); F.echizen.stay = true; F.echizen.anchor = { x: c.x, z: c.z }; F.echizen.order = 'hold'; F.echizen.aggro = 3; F.echizen.seekRange = 4; F.echizen.dmgMult = 0.25; }
    rt.obj('main', K1211_17_OFF ? '安居の天神へ追い、真田信繁の最期を見届ける' : '安居の天神まで真田信繁を追い詰めよ', 'main');   // kaito 12/11 18「見届ける」は待つだけの任務に読めた   // 11/15 K325 NG：主人公に信繁を討たせない（討つのは西尾宗次）
    rt.say('真田信繁', '……ここまでか。天神の杜まで退け', 3.4);
    rt.after(3.8, () => rt.say('西尾宗次', '真田は疲れ果てておる。天神の杜へ追え！', 3.2));
    rt.marker('k15', () => { const u = F.nobuU; if (u && u.alive && u.pos && !near(u.pos, YASUI, 12)) return { x: u.pos.x, z: u.pos.z, label: '安居の天神' }; return DEST[5](); }, () => DEST[5]().label);   // 退く信繁について行く（着いても何も起きない待ちをなくす）
  },

  // 大坂城の炎上
  burn(rt) {
    const F = rt.flags;
    if (F.burned) return;
    F.burned = true;
    rt.world.setTime('dusk');
    for (const [dx, dz, s, h] of [[0, 0, 4.5, 14], [-14, 10, 3, 4], [16, 8, 3.2, 4], [-30, 24, 2.4, 1], [28, 24, 2.4, 1], [0, 30, 2.8, 1]]) {
      if (rt.world.addFire) rt.world.addFire(CASTLE.x + dx, CASTLE.z + dz, { size: s, h, blackSmoke: true });
    }
    // 天守と御殿から立つ黒い煙の柱（遠くの天王寺口からも見える。critic60「北の空に煙が無い」）
    const W = rt.world;
    if (W.addSmokeColumn) for (const [dx, dz, s] of [[0, 0, 5], [-22, 18, 3.6], [24, 20, 3.6]]) { const x = CASTLE.x + dx, z = CASTLE.z + dz; W.addSmokeColumn(x, (W.farH ? W.farH(x, z) : W.heightAt(x, z)) + 10, z, { size: s }); }
  },

  // ⑥ 追撃：信繁の討死の後、毛利勝永は殿をして城へ退く（史実）。四天王寺の北の道で殿を崩す（夕刻・大坂城に火の手）
  stage6(rt, mine, at) {
    const F = rt.flags;
    if (F.step === 6 || F.step === 7 || F.ending) return;
    F.step = 6; F.tS = rt.t; F.byMe = !!mine; F.endAt = at ? { x: Math.round(at.x), z: Math.round(at.z) } : null;
    rt.unmark('k15');
    rt.award((t) => { t.special = { label: mine ? '安居の天神で真田信繁を討ち取った' : F.k325Held ? '真田信繁を家康の本陣へ寄せつけなかった' : '真田信繁を安居の天神へ追い詰めた', pts: mine ? 60 : F.k325Held ? 50 : 30 }; }, mine ? '真田信繁を討ち取った' : F.k325Held ? '本陣を守りきった' : '真田信繁を追い詰めた');
    flee([F.nobu, F.nobu2, F.nobu3, F.mori, F.mori2, F.kimura, F.goto, F.katsu].filter(Boolean));
    // 11/18 クラウド（持ち主・20:47 の回 _k15_s6trace）：信繁の討死の後も、布陣の備から来た「真田の騎馬」「真田の赤備え 二の手」「大谷吉治の備」「毛利の後備え 二の手」は
    //   上の八隊に入らず崩れないまま本人に寄り、殿の段で本人が満ちた命のまま退き場へ追われた（段6の本人の討ち取り0・敵四十人に五十秒囲まれた回もあった）。
    //   史実では信繁の討死で天王寺口の豊臣方は総崩れ。天王寺口（x が −5 より西）の豊臣の隊は、殿の他はみな崩して城へ退かせる（岡山口の治房の手は今のまま）
    { const me = rt.player.u, okaS = F.oka && F.oka.s; for (const g of rt.army.groups) { if (!alive(g) || g.routed || g === F.shin || !me || g.team === me.team || g.isPlayerSquad || g.civ || (okaS && okaS.includes(g))) continue; const c = centerOf(g)(); if (c.x < -5) flee([g]); } }
    // 11/17 K363・K359：勝永は⑥の殿の頭に一人だけ。①〜④の本隊（K351）の勝永が残ると二人に見えた（直前から再開した時も）。本隊の勝永は退かせて場から下ろす
    { const K = F.katsuU; if (K?.alive && K.group !== F.shin) { try { K.invuln = false; rt.army.despawn ? rt.army.despawn(K) : (K.alive = false); } catch (e) { /* そのまま */ } } F.katsuU = null; }
    sfx('horagai', 0.9);
    // 討たれた所で書き分ける。「日本一の兵」は島津家の者の書状の言葉なので札には書かない
    rt.banner('真田信繁、討死', at && !near(at, YASUI, 30) ? '天王寺口にて' : '安居の天神にて');
    // 大坂城の炎は、毛利の殿を破って退かせた後（⑦）に見せる（信繁を討った途端に落城・滅亡へ飛んだ・11/9 kaito）
    // 毛利勝永の殿（勝永は馬廻に守られて討てない。史実で城へ退く）。鉄砲を並べて追手を止める
    // 11/9 kaito 四8：殿の所までわざわざ行かせない。城（北東）へ退く毛利の手の一部が、主人公の目の前（城の側へ二十四歩）で振り返って歯向かう
    { const P = rt.player.u?.pos || rt.player.pos || SHINGARI, dx = SHINGARI.x - P.x, dz = SHINGARI.z - P.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, 24 / d); F.shAt = d > 40 ? { x: P.x + dx * k, z: P.z + dz * k } : { x: SHINGARI.x, z: SHINGARI.z };
      // 12/19 クラウド k15持ち主（act bot 0647 407秒『兵が戦場の外に出た』『一息で飛んだ』毛利勝永の殿 (-144,-271)→(-144,-254)）：本人が南の端に居ると、殿の要が枠（moveLim）の外に立ち、
      //   枠の引き戻しで十七歩飛んだ。殿の要を枠の二十歩内（隊の奥行きの分）へ収める。?k1219sh=0 で前
      if (!/[?&]k1219sh=0\b/.test(globalThis.location?.search || '')) { const L = (rt.world?.def?.moveLim || 176 * WD) - 20; F.shAt.x = Math.max(-L, Math.min(L, F.shAt.x)); F.shAt.z = Math.max(-L, Math.min(L, F.shAt.z)); } }
    // 12/12 クラウド k15持ち主（引っかかりゼロ・描かずの測り：段6 の始めの一コマ 12〜19ms＝殿三十一人を一度に組む）：勝永だけその場で作り、残りは一コマ二人ずつ（数・並び・強さは同じ）。
    //   揃うまで（F.shFull）は殿の減りで段を終えない。?k1212q3=0 で前
    F.shFull = K1212Q3_OFF;
    F.shin = enemyGroup(rt, { fixed: true, faction: 'toyotomi', name: '毛利勝永の殿', anchor: { x: F.shAt.x, z: F.shAt.z }, facing: 0, width: 12, aggro: 14, seekRange: 22, order: 'hold', morale: 100, noRout: true, formation: 'yari',
      ...(K1212Q3_OFF ? {} : { queue: (g) => { F.shFull = true; F.n6 = Math.max(1, g.count - 1); } }) },   // 並びは隊の全員で決め、勝永だけ pumpNamed ですぐ作る（'rest' は将一人を隊の前に立たせた）
      [sq(TOYO, 'busho', 1, { name: NAMES.katsunaga, invuln: true, horse: true }), sq(TOYO, 'samurai', 8), sq(TOYO, 'ashigaru', 14), sq(TOYO, 'gun', 8)]);
    if (!K1212Q3_OFF) pumpNamed(rt, F.shin);
    for (const u of F.shin.units) if (u.name === NAMES.katsunaga) { u.horseMax = 1400; u.horseHp = 1400; u.keepInvuln = true; }   // 殿でも馬上（K315）・一太刀は本人の命の二割まで（K365 生き延びる将）
    F.katsuU = F.shin.units.find((u) => u.name === NAMES.katsunaga) || null;
    F.shin.noFrontline = true; F.shin.stay = true; F.shin.defMult = 1.4;
    F.s6 = [F.shin]; F.n6 = K1212Q3_OFF ? F.shin.count - 1 : 30;
    revealName(rt, NAMES.katsunaga);
    // 11/18 持ち主（19:47 の回）：⑦と同じく、手勢と越前勢は駆け足で殿へ寄せる（歩いて本人より三十〜六十秒遅れ、本人一人が殿の三十人に当たった）
    if (alive(F.mine)) { F.mine.stay = false; hold(F.mine, F.shAt.x + 4, F.shAt.z + 20); F.mine.aggro = 22; runUp(F.mine); }
    if (alive(F.echizen)) { runUp(F.echizen); F.echizen.order = 'move'; F.echizen.dest = { x: F.shAt.x - 12, z: F.shAt.z + 18 }; F.echizen.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; q.aggro = 24; q.seekRange = 40; }; }
    rt.obj('main', '毛利勝永の殿を打ち破る', 'main');   // 「崩す」は使わない（物差し 三1）
    rt.after(7.5, () => rt.say(NAMES.katsunaga, '殿はこの豊前が務める。城へ退け、一人も討たせるな！', 3.4));
    rt.after(12, () => rt.say(NAMES.ieyasu, '毛利を追え。城へ入れるな', 3));
    rt.marker('k15', () => { const g = F.shin; if (K1226SH) { const m = shMark(rt, F); if (m) return m; } if (g && alive(g)) { const c = centerOf(g)(); return { x: c.x, z: c.z + 6, label: '毛利の殿' }; } return DEST[6](rt); }, () => DEST[6](rt).label);   // 殿は北へ退くので、印も殿について行く（固定だと着いた時に敵が20m外で何も起きず・クラウドた 11/13）
  },
  tick6s(rt, P) {
    const F = rt.flags;
    // 殿は少しずつ北（城）へ退きながら撃つ。三割まで崩すか、時が経てば勝永は城へ入り、茶臼山へ
    // 11/19 クラウド持ち主（06:47 の回 _k15_s6trace）：殿は見える所に湧かせない決まり（battle.js guardSpawn）で出した所より二十m ほど北（奥）へずらされて出る。
    //   退きを今の真ん中から測っていたので、殿は一度も本人の側へ寄らず北で構え、回によって本人が五十m 歩き、段7が上限百秒まで延びた
    //   → 退きは出した所（F.shAt）から測る。奥に出た殿はまず出した所まで歩いて来て、そこから二十秒ごとに三歩ずつ城へ退く
    // 12/12 07:00 UTC クラウド k15持ち主（K781「戦っている事」・関所 T=480：段6 は百m 内の敵 118 なのに斬り合い 1＝殿は退きながら撃つだけで、本人の前で槍を揃えて受ける場が無かった）：
    //   本人が殿の三十m 内に着いたら（F.s6T0）、殿は十五秒だけ退きを止めて向き直り、本人と手勢へ掛かる（数・強さは同じ）。その後は前の通り城へ退く。?k1212s6=0 で前
    if (!K1212S6_OFF && F.s6T0 && !F.shTurn && alive(F.shin)) { F.shTurn = rt.t + 15; F.shin.order = 'attack'; F.shin.aggro = 22; F.shin.seekRange = 30; }
    if (F.shTurn && F.shTurn > 0 && rt.t > F.shTurn && alive(F.shin)) { F.shTurn = -1; F.shin.aggro = 14; F.shin.seekRange = 22; F.shT = 0; }
    if (!(F.shTurn > rt.t) && !(F.shT > rt.t) && alive(F.shin)) { F.shT = rt.t + 20; const a0 = F.shAt || SHINGARI, a = F.shAnc || (F.shAnc = { x: a0.x, z: a0.z }); if (F.shRet) { a.x += (SHINGARI.x - a.x) * 0.2; a.z = Math.max(a.z - 3, a0.z - 30); } F.shRet = 1; hold(F.shin, a.x, a.z); }
    const left = sum(F.s6);
    // 12/12 クラウド k15持ち主（天王寺の関所 T=480：段6 は百m 内の敵 118 なのに斬り合い 1＝本人が殿に着く前に時の上限（30／46秒）で段7 へ進んでいた）：
    //   段6 の時の数えは、本人が殿の兵の三十m 内に入ってから（着かないまま六十秒ならその時から）。?k1212s2=0 で前（段2 と同じ札）
    if (!F.s6T0 && (K1212S2_OFF || rt.t - F.tS > 60 || !(F._s6nT > rt.t) && (F._s6nT = rt.t + 0.5) && alive(F.shin) && F.shin.units.some((u) => u.alive && !u.fleeing && near(P, u.pos, 30)))) F.s6T0 = K1212S2_OFF ? F.tS : rt.t;
    const el6 = F.s6T0 ? rt.t - F.s6T0 : 0;
    // 残り一割ほどの鉄砲が退きながら撃ち続け、討ち切れず百秒ほど止まった（11/8 通し）→ 三分の一で城へ入る
    // 12/19 16時 クラウド k15持ち主（kaito 12/06「任務は本人がやらないと進まない」・act bot 1423／1559：殿の段は本人の討0〜1 のまま、味方の削り（八割）と時の上限（46秒）で済んでいた＝「斬り合う相手が少なくて退屈」）：
    //   殿の段も段1〜3 と同じく、本人が二人討つか殿の六m 内で六秒を過ごすまで、味方の削り・時の上限では進めない（殿が尽きた時と、着いて百二十秒の止まり避けは今のまま進む）。?k1219own6=0 で前
    let own6 = K1219OWN6_OFF || ownDone(rt, F);
    // 12/25 14時 クラウド k15持ち主（act bot 1405 の POSLOG：殿の段が467〜596秒の百三十秒・本人の討0。殿の斬れる兵は駆け足で寄せた手勢と越前勢に先に削られ、
    //   本人の二十五m 内には討てない勝永（馬上・invuln）一騎だけが残り、本人の手が済まないまま上限の百二十秒まで印で立っていた＝★「斬り合う相手が少なくて退屈」）
    //   → 本人の手が済むまでは、殿の組は本人でない兵の刃を三割五分だけ受ける（共通の npcTakeMult・鳥取と同じ口。数・強さ・本人の刃は同じ）。
    //   それでも斬れる殿（勝永を除く）が一人以下になったら本人の手を済みとし、空の印で待たせない。?k1225s6k=0 で前
    if (!K1225S6K_OFF && alive(F.shin)) {
      F.shin.npcTakeMult = own6 ? null : 0.35;
      if (!own6 && F.shFull !== false && !(F._s6kT > rt.t)) { F._s6kT = rt.t + 1; if (F.shin.units.filter((u) => u.alive && !u.fleeing && !u.invuln && !u.keepInvuln && u.name !== NAMES.katsunaga).length <= 1) { F._ownOk = true; own6 = true; F.shin.npcTakeMult = null; } }
    }
    // 12/20 05時 クラウド k15持ち主（act bot 0454：殿が一〜二人に減っても本人の手が済まず、残りは二十秒ごとに北へ退き続け、本人は動く印を百六十秒追って討0・「印に着いても六秒なにも起きない」★★二つ）：
    //   本人の手が済まないまま殿が三人以下になったら、残りの殿は退かず本人へ向き直って掛かる（数・強さは同じ）。?k1220s6=0 で前
    if (!K1220S6_OFF && !own6 && !(F._s6lT > rt.t) && alive(F.shin) && rt.player?.u?.alive) {
      F._s6lT = rt.t + 1;
      const pu = rt.player.u, lv = F.shin.units.filter((u) => u.alive && !u.fleeing && (K1225S6K_OFF || u.name !== NAMES.katsunaga));
      if (lv.length && lv.length <= 3) { F.shTurn = rt.t + 5; F.shin.order = 'attack'; F.shin.aggro = 60; F.shin.seekRange = 80; for (const u of lv) if (u.target !== pu) { u.target = pu; u.atk = null; u.aiT = 0; } }
    }
    if ((own6 && (F.shFull !== false && (left <= F.n6 * 0.34 || F.nearDone || (el6 > 30 && left <= F.n6 * 0.8)) || el6 > 46)) || (F.shFull !== false && left === 0) || el6 > 120) {   // 12/05 18:55 UTC クラウド k15持ち主：一戦423秒→34/75%→30/80%・52→46秒   // 12/05 12:10 の回：殿が66〜72秒→40→34・62→52秒   // 12/05 クラウド k15持ち主：act bot で殿の段が百〜百十秒（一戦 500〜515秒・7分越え）→50/70%→40/75%・80→62秒
   // 11/19 クラウド持ち主（07:47 の回）：act bot で殿が上限百秒まで使い討ち取り0〜3（一戦600〜650秒）→60/60%→50/70%・100→80秒
        // 11/16 K337：戦が12.8分で7分を越えた（殿〜茶臼山210秒）→殿の上限を140→100秒・六割の時を90→60秒に   // 殿の鉄砲が退きながら撃ち、「討った 14／31」のまま百秒止まった（11/8 夜の通し）
      rt.award((t) => t.side.push('毛利勝永の殿を打ち破った'), '毛利の殿を打ち破った');
      rt.say(NAMES.katsunaga, '……ここまでじゃ。城へ入る', 3);
      flee([F.shin]);
      this.stage7(rt);
    }
  },
  // ⑦ 終幕：大坂城が燃える。茶臼山の丘の上へ上り、葵の旗を立てる（夕刻）
  stage7(rt) {
    const F = rt.flags;
    if (F.step === 7 || F.ending) return;
    F.step = 7; F.tS = rt.t;
    rt.unmark('k15');
    this.burn(rt);
    rt.after(0.3, () => rt.say('使番', '大坂城の台所から火の手！　天守にも燃え移った！', 3.4));
    flee([F.katsu]);
    // 11/15 iMac K278：真田が崩れ天守が燃える終幕では、天王寺口の豊臣方（毛利の新手・三陣・竹田永翁ら）も城へ退く。
    //   前は道に残って本人と斬り合い続け、茶臼山の頂へ上れず時間切れ（act bot 3回）。茶臼山の残兵（下で作る）と岡山口は残す
    flee(rt.army.groups.filter((g) => g.team === 1 && !g.routed && g !== F.last && !(F.oka?.s || []).includes(g) && !/岡山|大野/.test(g.name || '')));
    // 茶臼山の丘の上には、最後まで残った赤備えの者が踏み止まる（本物の兵。家臣が真田の陣を守る）
    F.last = enemyGroup(rt, { fixed: true, faction: 'toyotomi', name: '茶臼山の残兵', anchor: { x: TOP.x, z: TOP.z + 2 }, facing: 2.6, width: 6, aggro: 10, seekRange: 14, order: 'hold', morale: 100, noRout: true },
      [sq(SANADA, 'samurai', 3), sq(SANADA, 'ashigaru', 4), sq(SANADA, 'gun', 1)]);
    F.last.noFrontline = true; F.last.stay = true; F.last.dmgMult = 0.6; F.last.dmgMultPlayer = 0.25;   // 11/21 K582（act bot --mobile 2025：頂で残兵の足軽六人に囲まれ命89→0 を六秒）：本人に当たる時だけ軽く（数と強さは味方相手には今まで通り）
      // 11/22 クラウド 天王寺・岡山の持ち主（K582 act bot --mobile 1004：484〜497秒 頂の手前 (-95,10) で残兵の足軽に囲まれ一太刀13〜16を七度・命95→0 を十三秒）：0.35→0.25
      // 疲れ果てた残兵。それでも丘の上で鉄砲を構えて踏み止まる
    // 手勢と越前勢も茶臼山へ上る（主人公一人で丘の上の残兵に囲まれて討たれた）
    // 11/18 持ち主（19:47 の回）：本人は二十秒で頂に着くが、手勢と越前勢は歩いて四十秒。本人一人が残兵八人に囲まれ命が百→十三（描かずの通し）→ 駆け足で上る
    if (alive(F.mine)) { F.mine.stay = false; hold(F.mine, TOP.x + 6, TOP.z + 10); F.mine.aggro = 16; runUp(F.mine); }
    if (alive(F.echizen)) { runUp(F.echizen); F.echizen.stay = false; F.echizen.order = 'move'; F.echizen.dest = { x: TOP.x - 8, z: TOP.z + 14 }; F.echizen.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; q.aggro = 18; q.seekRange = 24; }; }
    rt.obj('main', '茶臼山の上に葵の旗を立てる', 'main');
    rt.after(1, () => rt.say(nm(rt), '天守が……燃えておりまする', 3));
    rt.after(4.5, () => rt.say(NAMES.ieyasu, '茶臼山に葵の旗を立てよ。真田の陣を取ったと、城に見せてやれ', 3.6));
    rt.marker('k15', DEST[7](), DEST[7]().label);
    // K355：戦の後の野（戦の作法の本：武具は里の者が剥ぎ、夏の陣の豊臣方の死は二万を越えた）
    rt.after(10, () => { if (F.step === 7 && !F.ending) rt.say('本多の足軽', '里の者がもう死人の具足を剥ぎに出ておる……大坂方だけで二万は倒れたそうな', 3.6); });
  },
  tick7(rt, P, dt = 0.05) {
    const F = rt.flags;
    // 11/15 クラウドけ：道の途中で主人公に絡む豊臣方の残りは、90秒を過ぎたら崩れて退く（(-64,24) で斬り合ったまま頂へ登れず時間切れ・act bot 数回）
    if (rt.t - F.tS > 25 && !F.clearedRoad) {   // 11/16 K337：90→50秒・K340 n-k15：50→25秒（茶臼山までの道で斬り合い続けて長い。上る段が80〜130秒）
      F.clearedRoad = true;
      flee(rt.army.groups.filter((g) => g.team === 1 && !g.routed && g !== F.last && g.center && near(g.center(), P, 45)));
    }
    // 11/18 持ち主（19:47 の回）：崩れた真田の赤備え・馬廻の名のある侍（討てない印の者）が茶臼山の頂の脇に残り、旗を立てに上った本人を
    //   残兵と一緒に九秒で斬り倒した（act bot 516秒・585秒）。頂の三十メートル内で戦うのは「茶臼山の残兵」だけにし、ほかの豊臣方は背を向けて城へ退く
    if (!(F._topClrT > rt.t)) {
      F._topClrT = rt.t + 0.5;
      for (const q of rt.army.units) if (q.alive && q.team === 1 && !q.fleeing && q.group !== F.last && near(q.pos, TOP, 30)) { q.fleeing = true; q.target = null; q.atk = null; q.swing = null; if (q.group && !q.group.routed) { q.group.noRout = false; q.group.routed = true; q.group.order = 'flee'; } }
    }
    // 頂に立ち、残兵を半ばまで退けて八秒踏み止まれば旗を立てる（逃げ回る鉄砲の者を一人残らず追わせない）
    // 11/9 kaito「頂に着いても何も起きない」：頂（六メートル）に着いて四秒で、残兵が二割減っていれば旗を立てる。十秒立てばそのまま立てる
    // 11/18 持ち主：印の十メートル内に着いても頂の六メートルまで十六秒かかり、残兵が尽きていると台詞も敵も無く「着いて何も起きない」（act bot 573秒）
    //   →頂は八メートル内で立つと数え、十メートル内に着いた時に必ず一声（残兵がいれば斬り掛かり、尽きていれば旗持ちが旗を揚げる）
    // 11/18 イ四・難：頂の八メートルの縁で斬り合うと一歩出るたびに立ち時間が零へ戻り、486〜816秒旗が立たなかった（夜50-37 の act bot）
    //   →十六メートル内なら立ち時間はゆっくり減るだけ（零へ戻さない）。残兵が尽きて十四メートル内に三秒いれば旗を立てる
    if (near(P, TOP, 8)) F.topT = (F.topT || 0) + dt;
    else if (near(P, TOP, 16)) F.topT = Math.max(0, (F.topT || 0) - dt * 0.5);
    else F.topT = 0;
    // 12/05 17:55 クラウド k15持ち主（K582・一戦 4〜7分）：頂の縁で残兵と斬り合い、bot が命を戻しに下がる回は段8 が九十八秒（三本で 22〜98秒のばらつき）。
    //   夕刻の茶臼山は手勢と越前勢が囲む＝段に入って四十秒、本人が頂の三十m 内に来ていれば、残兵は鉄砲を捨てて城へ落ちる（数と強さは同じ・時の限りだけ）
    // 12/25 12時 クラウド k15持ち主（K804 一戦は十五分ほど・K1497 易しすぎない・act bot --mobile 1219 の POSLOG：段8 は本人が百四十m 先の頂へ八十五秒歩く間に
    //   段の初めから数えた二十六秒が過ぎ、着いた時には残兵がもう城へ落ちていて、頂で一人も斬らずに旗が立った（段8 の討0）。四〜七分の物差しの頃の詰め）
    //   → 二十六秒は本人が頂の四十五m 内に入ってから数える。六十m 内に来たら残兵は丘を下りて本人へ掛かる（数・強さ・本人への傷の軽さは同じ）。?k1225tp=0 で前
    if (!K1225TP_OFF && !F.lastFled && sum([F.last]) > 0) {
      if (near(P, TOP, 45)) F._tpNear = (F._tpNear || 0) + dt;
      if (!F._tpDown && near(P, TOP, 60)) { F._tpDown = true; F.last.aggro = 30; F.last.seekRange = 40; F.last.stay = false; rt.say('真田の侍', '葵の旗など立てさせぬ！　掛かれ！', 2.6); }
    }
    if (!F.lastFled && sum([F.last]) > 0 && (K1225TP_OFF ? rt.t - F.tS > 26 : (F._tpNear || 0) > 26) && near(P, TOP, 45)) { F.lastFled = true; flee([F.last]); rt.say('真田の侍', '……もはやこれまで。城へ退け！', 2.6); }   // 12/05 19:10 UTC クラウド k15持ち主：act bot 1901 三本で段8 が33〜56秒・一戦439〜460秒→40→26秒・頂の三十→四十五m 内（1913 の段8 四十秒＝道の残りと頂の四十m 手前で斬り合い）
    if ((sum([F.last]) <= 0 || F.lastFled) && near(P, TOP, 14)) F.clearT = (F.clearT || 0) + dt; else F.clearT = 0;
    if (F.clearT > 3 || (F.topT > 4 && (sum([F.last]) <= 3 || sum([F.last]) <= F.last.initial * 0.8 || F.topT > 10))) this.win(rt);
    else if (near(P, TOP, 10) && !F.lastSaid) {
      F.lastSaid = true;
      if (sum([F.last]) > 0) { F.last.aggro = 14; F.last.seekRange = 16; rt.say('真田の侍', '殿の陣は渡さぬ！', 2.6); }
      else rt.say('旗持ち', '頂はもう誰もおらぬ！　葵の旗、揚げまするぞ！', 2.8);
    }
  },
  win(rt) {
    const F = rt.flags;
    if (F.ending || F.step !== 7) return;
    F.ending = true;
    rt.unmark('k15');
    rakujo(rt, { CASTLE });
    rt.setPhase('end');
    rt.objDone('main');
    F.topFlag = nobori(rt.world, TOP.x + 1.2, TOP.z + 1.2, 'tokugawa', 7); rt.scene.add(F.topFlag);
    rt.award((t) => { t.main = true; t.side.push('茶臼山に葵の旗を立てた'); }, '天王寺・岡山の戦いに勝った');
    flee(rt.army.groups.filter((g) => g.team === 1));
    rt.banner('茶臼山に葵の旗', '豊臣方は総崩れ、城へ落ちる');
    rt.player.u.invuln = true;
    rt.after(3, () => rt.say('使番', '毛利豊前は殿をして城へ退きました。明石掃部は水野勢へ突き掛かり、姿を消した', 4.4));
    rt.after(8, () => rt.banner('大坂城、炎上', '岡山口も大野治房が崩れ、豊臣方は総崩れ'));
    // 新しい本陣で家康が馬を降り、息を整える。大げさに喜ばない（docs/k15_crisis_spec_1108.md の終わり）
    rt.after(9.5, () => { if (F.ieyasu?.alive && F.ieyasu.mounted && rt.army.setMounted) { try { rt.army.setMounted(F.ieyasu, false); } catch (e) { /* そのまま */ } } rt.say('旗本', '上様、ご無事で……！', 2.6); });
    rt.after(12.4, () => rt.say('使番', '真田左衛門佐、討ち取りましてござる！', 2.8));
    rt.after(15.4, () => rt.say(NAMES.ieyasu, '……そうか。', 2.6));
    // 秀頼の自害は翌日の事。七日の使番は知り得ないので、語りの札で書く
    rt.after(18.4, () => rt.banner('翌五月八日', '秀頼公と御母君、山里曲輪にて御自害。大野修理も共に'));
    rt.after(22.6, () => rt.banner('豊臣家、滅ぶ', '七月、元号は元和に改まる'));
    rt.after(25, () => rt.say(NAMES.ieyasu, 'これで、戦の世は終わりじゃ', 3.6));
    rt.finish({ scriptedEnd: true }, 29);
  },
  lose(rt, why) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    rt.setPhase('end');
    rt.objFail('main'); rt.tracker.main = false; rt.unmark('k15');
    rt.player.u.invuln = true;
    if (why) rt.banner('負け戦', why);
    rt.finish({ scriptedEnd: true, failureReason: why }, 7);
  },

  onKill(rt, v, killer) {
    const F = rt.flags;
    if (v.team === 1) F.ek++; else F.ak++;
    // 11/8 kaito：家康か秀忠が討たれたら負け
    if (!F.ending && (v === F.ieyasu || (F.oka && v === F.oka.hide))) { rt.banner(v === F.ieyasu ? '大御所、討たれる' : '将軍、討たれる', v === F.ieyasu ? '金扇の馬印が地に落ちた' : '岡山口の本陣が破られた'); this.lose(rt, v === F.ieyasu ? '徳川家康が討たれた' : '徳川秀忠が討たれた'); return; }
    if (v === F.nobuU && !F.ending) {
      const mine = killer ? (killer === rt.player.u || killer.group?.isPlayerSquad) : false;
      // 西尾は名を知らずに首を取り、後で真田左衛門佐と知れた（福井の松平文庫の伝え）。名乗りは通称の久作で
      if (!mine) { rt.say('西尾宗次', '名のある武者と見た。越前の西尾久作が討ち取った！', 3.6); rt.after(4, () => rt.say('使番', '西尾久作の取った首は、真田左衛門佐と知れた！', 3.4)); }
      else rt.say(nm(rt), '真田左衛門佐、討ち取ったり！', 3.6);   // 名乗りは官途名で呼ぶ（諱は口にしない）
      this.stage6(rt, mine, v.pos);
    }
    if (v === F.otaniU && !F.otaniDone) {
      F.otaniDone = true;
      const mine = killer ? (killer === rt.player.u || killer.group?.isPlayerSquad) : false;
      if (mine) { rt.say(nm(rt), '大谷大学、討ち取ったり！', 3.2); rt.award((t) => t.side.push('大谷吉治の首を取った'), '大谷吉治を討ち取った', v.pos); }
      else rt.say('使番', '大谷大学殿、討死！', 3);
    }
  },

  // 陣幕（x -48〜-32・z 130〜142、口は前と後ろ x -43〜-37）の布に向かって二秒止まった味方の兵は、布に沿って横へ歩かせ、角か口から回らせる
  //   （隊ごとの回り道を何度足しても、斬り合いへ向かう一人ずつが布の前 (-45,129)・(-34,129)・後ろ (-45,143) で二十秒止まった・11/13 act bot 三回）
  // 11/14 クラウドせ K074：先手の前の柵（z = FRONT.z - 16）を越えたい兵が柵に押し付けられて二秒止まったら、柵沿いに近い口（倒れた区画・切れ目）へ横に寄せる
  //   （act bot 11/14：本多の新手・毛利の新手の鉄砲が (-57〜-66,24) で「行き先があるのに20秒動かない」20〜52回）
  fenceSlide(rt, dt) {
    const fs = rt.flags.jinchi && rt.flags.jinchi.fences; if (!fs || !fs.length) return;
    const LZ = FRONT.z - 16, sp = 2.4 * dt, live = [];
    for (const s of fs) if (s && s.alive && !s.opened && s.seg) live.push([Math.min(s.seg[0], s.seg[2]) - 0.7, Math.max(s.seg[0], s.seg[2]) + 0.7]);
    if (!live.length) return;
    const covered = (x) => live.some((r) => x > r[0] && x < r[1]);
    for (const u of rt.army.units) {
      if (!u.alive || u.isPlayer || u.fleeing || u.atk || u.isStruct) continue;   // 11/14 クラウドぬ：騎馬も柵沿いに口へ（敵の騎馬が柵の東の端 (-6,24) で20秒止まった）
      const z = u.pos.z; if (Math.abs(z - LZ) > 2.6) { u._fsT = 0; continue; }
      const m = (u.farSim || u.qualityAbstract) ? u._farWant : u.moveTo;
      if (!m || Math.abs(m.z - LZ) < 1 || (m.z > LZ) === (z > LZ) || !covered(u.pos.x)) { u._fsT = 0; continue; }
      if (Math.hypot(u.vel.x, u.vel.z) > 0.3) { u._fsT = 0; continue; }
      if ((u._fsT = (u._fsT || 0) + dt) < 2) continue;
      // 左右で一番近い口（柵の掛からない所）へ
      let best = 0, bd = 1e9;
      for (const r of live) for (const ex of [r[0] - 0.4, r[1] + 0.4]) if (!covered(ex)) { const d = Math.abs(ex - u.pos.x) + Math.abs(ex - m.x) * 0.3; if (d < bd) { bd = d; best = ex; } }
      if (bd >= 1e9) continue;
      const dx = Math.sign(best - u.pos.x); u.pos.x += dx * Math.min(sp, Math.abs(best - u.pos.x));
      if (!covered(u.pos.x)) u.pos.z += (m.z > LZ ? 1 : -1) * sp;   // 口に着いたら向こう側へ一歩
    }
  },
  // 11/14 クラウドす K287：攻めの号令で敵の 12m 内に居るのに、行き先へ 3 秒で 0.6m も進めない兵（act bot：毛利の新手の足軽が (17,117)→(11,122)・近い敵 6〜7m で二十秒止まった）
  //   → 届く高さの敵がいれば狙いを付けて斬り合いへ。いなければ行き先の脇（横へ 5m）へ回らせる
  unstick(rt, dt) {
    // 12/12 14:50 UTC クラウド k15持ち主（引っかかりゼロ・_f19：一秒に一度 兵六百余りを一コマでなめ 4〜7ms）→ 兵の番号の偶奇で二つに分け、半秒ごとに片方ずつ（一人は前と同じ一秒に一度見る）。?k1212us=0 で前
    const F = rt.flags; F._usT = (F._usT || 0) + dt; if (F._usT < (K1212US_OFF ? 1 : 0.5)) return; let st = F._usT; F._usT = 0;
    let par = -1;
    if (!K1212US_OFF) { par = F._usH = F._usH ? 0 : 1; const L = F._usL || (F._usL = [rt.t - 1, rt.t - 1]); st = Math.max(0.5, Math.min(2, rt.t - L[par])); L[par] = rt.t; }
    // 11/15 クラウドす：本人の 3.5m 内に居る攻めの敵が、狙いを持たず六秒立ち尽くした（act bot 618秒・毛利の新手の足軽）→ 二秒で本人を狙わせる
    const PU = rt.player.u, pOk = PU && PU.alive && !PU.noTarget && (!PU.invuln || PU.allyOk);
    for (const u of rt.army.units) {
      if (par >= 0 && ((u.id | 0) & 1) !== par) continue;
      if (pOk && u.alive && u.team !== PU.team && !u.isPlayer && !u.fleeing && !u.target && !u.atk && !u.noTarget && !u.isStruct && !u.civ && u.group && u.group.order !== 'hold'
        && Math.hypot(u.pos.x - PU.pos.x, u.pos.z - PU.pos.z) < 3.5 && Math.abs(u.pos.y - PU.pos.y) < 3) {
        if ((u._bsT = (u._bsT || 0) + st) >= 2) { u._bsT = 0; u.target = PU; continue; }
      } else u._bsT = 0;
      if (!u.alive || u.isPlayer || u.fleeing || u.target || u.atk || u.isStruct || u.name || u.isTaisho) { u._usT = 0; continue; }
      const far = u.farSim || u.qualityAbstract, g = u.group, m = far ? u._farWant : u.moveTo;   // 遠くの軽い兵は持ち場（_farWant）へ歩く（act bot 2回目：徳川の新手が (-95,110) で二十秒・本人から遠い）
      if (!g || !m || g.order === 'hold' || g.order === 'flee' || Math.hypot(m.x - u.pos.x, m.z - u.pos.z) < 1.6) { u._usT = 0; continue; }
      if (!u._usT) { u._usP = { x: u.pos.x, z: u.pos.z }; u._usT = st; continue; }
      if (Math.hypot(u.pos.x - u._usP.x, u.pos.z - u._usP.z) > 0.6) { u._usT = 0; continue; }
      if ((u._usT += st) < 3) continue;
      u._usT = 0;
      const e = rt.army.nearestEnemy(u, 12, (q) => !q.fleeing && !q.isStruct && !q.civ && !q.isCourier);
      // 11/28 クラウド k15持ち主：近くに敵が居ないと何もせず、旗本の二の備の侍が敵三十m のまま行き先 (-50,77) へ歩けず (-28,71) で二十秒（act bot 1557）→ 下の脇へ一歩を当てる
      if (e && !far && Math.abs(e.pos.y - u.pos.y) < 3) { u.target = e; continue; }
      const dx = m.x - u.pos.x, dz = m.z - u.pos.z, l = Math.hypot(dx, dz) || 1, sd = (u.id || 0) % 2 ? 1 : -1;
      if (e && !far) { u.moveTo = { x: u.pos.x - dz / l * 5 * sd + dx / l * 2, z: u.pos.z + dx / l * 5 * sd + dz / l * 2 }; continue; }
      // 遠くの軽い兵は持ち場が毎回付け直されるので、脇へ一歩（1.2m）ずらして詰まりから外す
      for (const k of [sd, -sd]) { const nx = u.pos.x - dz / l * 1.2 * k + dx / l * 0.6, nz = u.pos.z + dx / l * 1.2 * k + dz / l * 0.6; if (rt.world.walkable?.(nx, nz) === false || rt.army.wallBetween(u.pos, -1, { x: nx, z: nz }) || rt.army.solids?.length && rt.army.solidBlocked(u, nx, nz)) continue; u.pos.x = nx; u.pos.z = nz; u._cpx = nx; u._cpz = nz; break; }   // 11/17 K168 クラウド kaito2：柵・建物の向こうへはずらさない（柵の線を跨いでいた）
    }
  },
  // 11/14 クラウドし（K278）：岡山口の将軍の陣幕（中 (30,90)・幅14・奥10・前に口なし）にも同じ滑りを当てる（藤堂の手が西の角 (23,95)・(24,86) で二十秒止まった・act bot 0511）
  makuSlide(rt, dt) {
    // 11/19 クラウド（持ち主）：兵二千余りを幕ごとに二度なめていた（一コマ約1.5ms・frame_prof）→一度なめ、二つの幕の箱の近くの兵だけ見る
    const BS = this._makuBS || (this._makuBS = [[HON.x, 8.6, HON.z, HON.z + 12, true], [80, 7.6, 85, 95, false]]);
    // 12/01 stall_kick 係 Mac（K738）：兵と幕の for…of を番号読みに（毎コマの使い捨てを減らす・同じ順・同じ答え）
    const US = rt.army.units;
    for (let i = 0; i < US.length; i++) {
      const u = US[i], x = u.pos.x, z = u.pos.z;
      for (let j = 0; j < BS.length; j++) { const B = BS[j]; if (x > B[0] - B[1] - 3.1 && x < B[0] + B[1] + 3.1 && z > B[2] - 3.5 && z < B[3] + 3.5) this.makuBox(rt, dt, B[0], B[1], B[2], B[3], B[4], u);
        else if (u[B[4] ? '_mkT' : '_mkT2']) u[B[4] ? '_mkT' : '_mkT2'] = 0; }
    }   // 11/16 クラウドし：岡山口を東へ50m移した（K315・OKA_HON 80,86）のに幕の滑りと reserveOk の除けが旧い (30,90) のままだった
  },
  makuBox(rt, dt, CX, HW, Z0, Z1, gN, only) {   // 止まりの時計は幕ごとに別（一つの時計を二つの幕で消し合わない）
    const T = gN ? '_mkT' : '_mkT2', Q = gN ? '_mkP' : '_mkP2';
    // 11/14 クラウドか（K278）：内か外かは布の線（幅の半分 HW-0.6）で分ける。余白込みの HW で分けると、東の布のすぐ外 (-31.5,139) に居る兵を『内』と見て
    //   布の方（西）へ押し、本多・榊原の新手が幕の東の脇 (-32,139) で二十秒張り付いた（act bot 0735・0742）
    // 12/01 stall_kick 係 Mac（K738）：[only]・{ x: CX }・角の [X0, X1] を毎回作らない（同じ順・同じ答え）
    const X0 = CX - HW + 0.6, X1 = CX + HW - 0.6, sp = 2.4 * dt, HON_X = CX, US = only ? null : rt.army.units, NU = only ? 1 : US.length;
    for (let i = 0; i < NU; i++) {
      const u = only || US[i];
      if (!u.alive || u.team !== 0 || u.isPlayer || u.fleeing || u.mounted || u.atk) continue;
      const x = u.pos.x, z = u.pos.z, m = (u.farSim || u.qualityAbstract) ? u._farWant : u.moveTo;   // 11/14 クラウドそ：遠景の軽い兵は moveTo が空で幕の内 (-47,131) から出されなかった
      if (!m) continue;
      if (x < X0 - 3.6 || x > X1 + 3.6 || z < Z0 - 3.4 || z > Z1 + 3.4) { u[T] = 0; continue; }
      const inX = x > X0 && x < X1, inside = inX && z > Z0 && z < Z1;
      let dx = 0, dz = 0;
      const mIn = m.x > X0 && m.x < X1 && m.z > Z0 && m.z < Z1;
      if (inX && z <= Z0 && m.z > Z0 + 0.5) { if (!gN) dx = x < HON_X ? -1 : 1; else if (Math.abs(x - HON_X) > 2.6) dx = x < HON_X ? 1 : -1; }   // 前に口の無い幕は近い角へ回る   // 前の布の外：前の口へ（K074 で前にも口 x -43〜-37）
      else if (inX && z >= Z1 && m.z < Z1 - 0.5) {                                                       // 後ろの布の外：内へは口へ、前へは近い角へ
        if (mIn) { if (Math.abs(x - HON_X) > 2.6) dx = x < HON_X ? 1 : -1; } else dx = x < HON_X ? -1 : 1;
      } else if (inside && !mIn) { if (Math.abs(x - HON_X) > 2.6) dx = x < HON_X ? 1 : -1; else dz = gN && m.z < Z0 ? -1 : 1; }   // 内から外へ：先に布沿いに口の前まで横へ、口の前なら行き先の側へ出る（斜めに押すと布に止められ、内の角 (-32,130) で二十秒止まった・11/13 クラウドし act bot）
      else if (!inX && z > Z0 - 0.6 && z < Z1 + 0.6 && (x <= X0 ? m.x > X0 : m.x < X1)) dz = m.z < Z0 ? -1 : 1;   // 横の布の外：前へは前の角、内へは後ろの角へ
      // 四つの角（布の端を少し切った隙間）に挟まった兵は、幕の外へ斜めに押し出す（11/13 クラウドし：角 (-32,130) で attack の新手が二十秒止まった）
      if (!dx && !dz && !mIn) for (let ci = 0; ci < 2; ci++) for (let cj = 0; cj < 2; cj++) { const cx = ci ? X1 : X0, cz = cj ? Z1 : Z0; if (Math.abs(x - cx) < 1 && Math.abs(z - cz) < 1) { dx = cx < HON_X ? -1 : 1; dz = cz === Z0 ? -1 : 1; } }
      if (!dx && !dz) { u[T] = 0; continue; }
      // 11/14 クラウドり：速さでなく『2秒で0.6m も進めない』で止まりを見る（布に押され細かく震えて速さが残り、角 (-32,142) で二十秒張り付いた）
      if (!u[T]) { const P = u[Q]; if (P) { P.x = x; P.z = z; } else u[Q] = { x, z }; }
      if ((u[T] = (u[T] || 0) + dt) < 2) continue;
      if (Math.hypot(x - u[Q].x, z - u[Q].z) > 0.6) { u[T] = 0; continue; }
      const l = Math.hypot(dx, dz); u.pos.x += dx / l * sp; u.pos.z += dz / l * sp;
    }
  },
  // 11/18 クラウド（持ち主）：布陣の備（一の列 秋田・三の列 保科・諏訪）は engageNear で「攻め」の下知を受けても、探す距離 26m の外（37〜45m）に
  //   毛利勝永の本隊がいると持ち場の格子へ戻って突っ立っていた（act bot：敵を前に20秒止まった 21回・保科 (-72,71)・秋田 (-24,53) 69〜136秒）。
  //   攻めの下知の備で、誰も相手を持たない時だけ、55m 内の一番近い敵を目当て（focus）にして寄せる（二秒ごと・兵の数は変えない）
  // 11/18 クラウド（持ち主・07:50 の回）：act bot「崩れた部隊が、また戦っている」★★（268秒・号令 flee／attack・8回）。
  //   崩れた隊に後から着いた onArrive の「攻め」（援けの備・新手の寄せ）が号令を上書きし、ほつれで遅れて背を向ける兵も斬り合いを続けた。
  //   崩れて二秒たった隊は号令を退きに戻し、名の無い兵の相手を外して背を向けさせる（名のある将・殿は今のまま）
  routKeep(rt) {
    // 11/18 持ち主（22:49 の回）：四分の一秒の間引きの間に、崩れた隊の兵が相手を取って act bot に数えられた（111・157秒）→ 毎コマ見る（崩れた隊の兵だけを回すので軽い）
    const F = rt.flags;
    for (const g of rt.army.groups) {
      if (!g.routed) { g._rkAt = 0; continue; }
      // 11/18 クラウド（持ち主・15:47 の回）：act bot 148秒「崩れた部隊が、また戦っている」★4回＝本人の組（善六・甚兵衛など名のある組の者）が崩れても斬り合い続けた。
      //   組は号令を変えず（rallySquad が八〜二十秒で本人のもとへ立て直す）、斬り合いの者もすぐ背を向けさせる（二秒待つと 121秒にまた数えられた）
      if (g.isPlayerSquad) {
        if (!g._rkAt) g._rkAt = rt.t;
        for (const u of g.units) if (u.alive && !u.fleeing && !u.isPlayer && (u.target || u.atk || u.swing)) { u.fleeing = true; u.target = null; u.atk = null; u.swing = null; }
        continue;
      }
      if (!g._rkAt) g._rkAt = rt.t;
      //   崩れた隊で相手を持ったままの名の無い兵はすぐ、ほかは二秒（ほつれの間）たってから背を向けさせる。
      //   名のある将は今のまま（背を向けさせると本人が討つ相手が減り、討ち取り 20〜31→5〜7 に落ちた）
      const dt2 = rt.t - g._rkAt;
      const okaG = !!(F.oka && F.oka.s && F.oka.s.includes(g));
      if (dt2 >= 2 && g.order !== 'flee') { g.order = 'flee'; g.onArrive = null; g.focus = null; }
      // 11/18 クラウド（持ち主・15:47 の回）：flee() で崩した隊は士気が百のまま残り、兵が旗持ちのもとで立ち直って（army_morale の squadRally）また斬り合った（治房の先手 183秒）。崩れた隊の士気は立ち直りの線（35）の下に
      if (g.morale >= 35) g.morale = 30;
      // 11/18 持ち主（22:49 の回）：act bot 120秒「崩れた部隊が、また戦っている」★5回（本多忠朝の先手・flee）＝味方の崩れた隊は名のある侍が斬り合い続けた。
      //   味方の隊は本人の討つ相手でないので、名のある侍もみなすぐ背を向ける（討てない将・家康の旗本は今のまま）
      const mine = g.team === (rt.player?.u?.team ?? 0);
      if (mine) {
        for (const u of g.units) if (u.alive && !u.fleeing && !u.isPlayer && !u.invuln) { u.fleeing = true; u.target = null; u.atk = null; u.swing = null; }
        continue;
      }
      for (const u of g.units) {
        if (u.alive && u.fleeing && !u.lastStand && !u.name && (u.target || u.atk || u.swing)) { u.target = null; u.atk = null; u.swing = null; continue; }   // 12/05 クラウド k15持ち主（描かずの足跡 350〜357秒：崩れた『毛利の三陣 中』の足軽が fleeing のまま本人を的にし続け、0915 の倒れも崩れた真田の馬廻の侍が退く本人を斬った）：背を向けた名の無い兵の的を外す
        if (!u.alive || u.fleeing || u.isPlayer || (!okaG && ((u.isTaisho && !u.keepInvuln) || (u.invuln && !u.keepInvuln)))) continue;   // 討てない将（勝永）は大将の印が付いていても隊と背を向ける（act bot 260秒『毛利勝永の本隊（flee）がまた戦っている』）
        const fighting = u.target || u.atk || u.swing;
        if (!u.name && (fighting || dt2 >= 2)) { u.fleeing = true; u.target = null; u.atk = null; u.swing = null; }
        // 11/18 クラウド（持ち主・14:50 の回）：act bot 242秒「崩れた部隊が、また戦っている」（毛利勝永の本隊・flee）＝隊が退いても勝永一人が斬り合い続けた。
        //   討てない将（生き延びる将・keepInvuln）は隊と一緒に二秒の後で背を向ける（史実でも勝永は城へ退く）
        else if (u.keepInvuln && dt2 >= 2) { u.fleeing = true; u.target = null; u.atk = null; u.swing = null; }
        // 11/18 クラウド（持ち主・15:47 の回）：act bot 127秒「崩れた部隊が、また戦っている」★3回（大野治房の先手・馬廻・flee）。
        //   岡山口は本人の討つ場ではない（段は天王寺口へ移る）ので、治房の手は名のある侍・大将も二秒の後でみな背を向けて城へ退く
        //   11/18 持ち主（19:47 の回）：二秒の間にまだ斬り合う者が act bot 159秒で★2回数えられた→ 治房の手は崩れたらすぐ背を向ける
        else if (okaG) { u.fleeing = true; u.target = null; u.atk = null; u.swing = null; }
        // 11/18 クラウド（持ち主・16:47 の回）：act bot 370秒「崩れた部隊が、また戦っている」★2（毛利勝永の本隊・flee）＝本隊の名のある侍が退いた後も斬り合い続けた。
        //   勝永の本隊は史実で隊を崩さず城へ退く。名のある侍も六秒（本人がその場で討つ間）の後で背を向ける。討ち取りの多い先の備（本多・木村など）は今のまま
        //   崩れた真田の赤備えも同じ（act bot 17:08「崩れた部隊が、また戦っている」真田の赤備え・flee）
        //   11/18 持ち主（19:47 の回）：真田の馬廻（nobu2）も同じ。崩れた後も名のある侍が茶臼山の頂の脇に残り、旗を立てに上った本人を一太刀60で五度斬って倒した（act bot 585秒）
        //   11/18 持ち主（21:47 の回）：携帯の act bot 269秒 毛利勝永の本隊（flee）★4回＝六秒の間に、本人でなく味方の備と斬り合う名のある侍が数えられた。
        //   12/05 クラウド k15持ち主（act bot 0455 408秒『毛利勝永の殿（flee）』★）：城へ退く殿（F.shin）の名のある侍も同じ
        //   本人と斬り合う者（相手が本人・本人の六m 内）だけ六秒残し、味方と斬り合う者はすぐ背を向ける（勝永の本隊と木村宗明の備（act bot 143秒 ★2）だけ。真田の手は本人の討つ相手なので六秒のまま）
        else if ((g === rt.flags.katsu || g === rt.flags.kimura || g === rt.flags.shin || g === rt.flags.sanada || g === rt.flags.nobu2) && (dt2 >= 6 || (g === rt.flags.katsu || g === rt.flags.kimura || g === rt.flags.shin) && !(u.target?.isPlayer || u.atk?.target?.isPlayer || u.swing?.target?.isPlayer ||
          (rt.player?.u && Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) < 6)))) { u.fleeing = true; u.target = null; u.atk = null; u.swing = null; }
      }
    }
  },
  // 11/17 K359：家康は床几に座ったまま（旗本の持ち場の寄せや斬り合いに引かれて歩かない）。③で馬に乗ったら退く
  // 11/18 持ち主（22:49 の回）：act bot 144秒「兵が一息で飛んだ」＝家康が (-44,179)→(-43,170)。床几の留めが pressure（段1〜4）の中だけで、岡山口の段（'oka'）の間は効かず
  //   旗本に押されて九歩ずれ、段が替わった時に一息で床几へ戻った → 毎コマ留める。ずれた時は一コマに一歩半までで戻す（飛ばさない）
  seatKeep(rt, dt) {
    const F = rt.flags, I = F.ieyasu;
    if (!(I?.alive && I._crouch && !I.mounted && F.seat)) return;
    const dx = F.seat.x - I.pos.x, dz = F.seat.z - I.pos.z, d = Math.hypot(dx, dz);
    if (d > 1.5) { const k = 1.5 / d; I.pos.x += dx * k; I.pos.z += dz * k; } else { I.pos.x = F.seat.x; I.pos.z = F.seat.z; }
    I.target = null; I.atk = null; I.moveTo = null;
  },
  fjEngage(rt) {
    const F = rt.flags, L = F._fj; if (!L || !L.length || F.ending || F._fjET > rt.t) return; F._fjET = rt.t + 2;
    const me = rt.player.u?.team ?? 0;
    // 11/18 クラウド（持ち主・07:50 の回）：本人の手勢（F.mine）も構えのまま敵を前に二十秒（act bot 166・186秒 (-57,32) n=6）→ 同じ寄せに入れる（退きの決まりは掛けない）
    // 12/05 クラウド k15持ち主（13:49・13:55 の act bot：本多忠朝の先手の残り n=1〜2 が「攻め」のまま (-44,44)＝毛利に割られた持ち場に 161〜366秒 突っ立った）
    //   → 段2 から、斬り合っていない残りが三人以下になった本多の先手は、崩れて本陣の方（北）へ背を向ける（史実：本多勢は忠朝の討死で潰えた）
    const H = F.honda;
    if (F.step >= 2 && alive(H) && !H.routed) {
      let n = 0, busy = false; for (const u of H.units) if (u.alive && !u.fleeing) { n++; if (u.atk || u.swing) busy = true; }
      if (n <= 3 && !busy) { for (const u of H.units) if (u.alive) u.moraleFleeDir = { x: 0.15, z: 1 }; flee([H]); }
    }
    for (const g of (alive(F.mine) && !F.mine.routed ? L.concat(F.mine) : L)) {
      // 11/18 クラウド（持ち主）：討たれて三人以下（将と旗持ち）になった味方の備は、将が隊の後ろへ下がり、残りもそこで敵を前に突っ立った
      //   （act bot：秋田・浅野・諏訪・保科の備 n=2〜3 が「攻め・目当てあり」のまま 20秒×9回）。崩れた備の残りは本陣の後ろへ退いて立て直す
      //   はじめ五人ほどの小さい備（四の列の内藤忠興 n=3）も、六割以下に減ったら同じく退く
      if (g && g !== F.mine && !g.routed && !g._fjBack && g.team === me && (g.initial || 0) >= 4 && g.units) {
        let n = 0; for (const u of g.units) if (u.alive && !u.fleeing) n++;
        if (n > 0 && n <= 3 && n <= g.initial * 0.6) { g._fjBack = true; g.focus = null; g.stay = false; const k = (F._fjBackN = (F._fjBackN || 0) + 1) % 6; g._fjBackP = { x: HON.x - 22 + k * 9, z: HON.z + 24 }; march(g, [g._fjBackP]); continue; }
      }
      // 11/18 クラウド（持ち主・03:47 の回）：退いた備の残り（榊原の二の手 n=1）が「攻め・目当てあり」のまま (-35,114) に八十秒突っ立った（act bot 286〜366秒）。
      //   退いた備は寄せ直しに加えず、歩いていない間は退き先から二十メートルより遠ければ退き先へ歩き直させる
      if (g && g._fjBack) {
        const c = g.center?.(), far = c && g._fjBackP && Math.hypot(c.x - g._fjBackP.x, c.z - g._fjBackP.z) > 20;
        if (far && !g.routed && g.order !== 'move') { g.focus = null; g.stay = false; march(g, [g._fjBackP]); }
        // 11/18 クラウド（持ち主・14:50 の回）：退き先へ歩く浅野の備 n=2 が (-23,106) で歩めず二十秒×2（act bot 451〜471秒・陣幕の角）→ 十秒動けなければその場で構え直す
        if (g.order === 'move' && c) { if (!g._fjMv || Math.hypot(c.x - g._fjMv.x, c.z - g._fjMv.z) > 1.5) g._fjMv = { x: c.x, z: c.z, t: rt.t }; else if (rt.t - g._fjMv.t > 10) { g._fjMv = null; g._fjBackP = { x: c.x, z: c.z }; hold(g, c.x, c.z); continue; } }
        if (far || g.order === 'move') continue;   // 退き先に着いたら、寄せて来た敵（16m 内）とは下の決まりで斬り合う（保科の残り n=3 が退き先で敵を前に構えたまま）
      }
      if (g?._fjBack && g.focus?.alive) { const c = g.center(), f = g.focus.pos; if (!f || Math.hypot(f.x - c.x, f.z - c.z) > 30) g.focus = null; }
      // 11/18 クラウド（持ち主・14:50 の回）：退き先の保科の備 n=3 が「攻め・目当てあり」のまま (-44,190) に八十秒突っ立った（act bot 311〜391秒）。
      //   退いた備が目当てへ十秒寄れず誰も斬り合っていなければ、その目当てを二十秒外して退き先で構え直す（陣幕・柵の向こうの敵）
      //   本人の手勢（F.mine）の残りも同じ（act bot 201〜241秒 手勢 n=1 が (-53,49) で目当てありのまま）。手勢は構え直さず目当てだけ外す
      if ((g?._fjBack || (g && g === F.mine)) && g.focus?.alive && g.order === 'attack') {
        const c = g.center(), busy = g.units.some((u) => u.alive && !u.fleeing && (u.atk || u.swing || (u.target?.alive && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 3))));
        if (busy || !g._fjSt || Math.hypot(c.x - g._fjSt.x, c.z - g._fjSt.z) > 1.5) g._fjSt = { x: c.x, z: c.z, t: rt.t };
        else if (rt.t - g._fjSt.t > 10) { g._fjIgn = g.focus; g._fjIgnT = rt.t + 20; g.focus = null; g._fjSt = null; if (g._fjBack && g._fjBackP) hold(g, g._fjBackP.x, g._fjBackP.z); }
      }
      if (!g || g.routed || (g.order !== 'attack' && g.order !== 'hold') || !g.units || g.focus?.alive) continue;
      let lead = null; for (const u of g.units) { if (!u.alive || u.fleeing) continue; if (u.target?.alive || u.atk) { lead = null; break; } lead ||= u; }
      if (!lead) continue;
      // 構え（hold）の備は、16m 内まで敵が来た時だけ攻めへ切り替える（act bot：諏訪・榊原・内藤の備が構えのまま敵を前に20秒）
      //   11/18 07:50 の回：16→24m（bot の物差しは構えの隊で25m。保科・諏訪・松平康長の備が 20〜25m の敵を前に構えたままだった）
      //   退き先に着いた備の残り（_fjBack）は、二十四m 内の敵とだけ斬り合い、居なくなったら退き先で構え直す（秋田・浅野・諏訪の残り n=2〜3 が
      //   本陣の後ろで「攻め・目当てあり」のまま、陣幕の向こうの敵を目当てに二十秒×6回突っ立った・act bot 316〜416秒）
      const c = g.center(), foe = rt.army.nearestEnemy({ pos: c, team: g.team }, g.order === 'hold' || g._fjBack ? 24 : 55, (o) => !o.fleeing && !o.isStruct && !o.civ && !o.isCourier && !o.noTarget && !(g._fjIgn === o && rt.t < g._fjIgnT));
      if (!foe) { if (g._fjBack && g.order === 'attack' && g._fjBackP) { g.focus = null; hold(g, g._fjBackP.x, g._fjBackP.z); } continue; }
      if (g.order === 'hold') { g.order = 'attack'; g.stay = false; g.dest = null; g.path = null; }
      g.focus = foe; g.seekRange = Math.max(g.seekRange || 0, Math.hypot(foe.pos.x - c.x, foe.pos.z - c.z) + 6);
    }
  },
  // 12/25 11時 クラウド k15持ち主（act bot 1056 描かず・POSLOG：段4.5 が428〜641秒・二百十三秒続き、印『安居の天神』は出ているのに二十四秒の締めも西尾の討ちも効かず、
  //   bot は印と逆の南 (-85,-22) へ流れた。上の07時の掛かりは update の下の方にあり、その前の掛かりのどれかが投げると毎コマ届かない）→ update の一番頭で回し、
  //   西尾の討ち（army.kill）が投げても段6 へ進める。?k1225wd=0 で前のまま
  wdTick(rt) {
    const F = rt.flags;
    // 12/29 K1756-128（印の通りに歩く試し：段5「食い止め」で二百秒より長く矢印が無く立ち止まった）：任務の手引き（mission_guide.js）は、印の名が任務の文に入っている時だけ矢印を立てる。
    //   「本陣の前」と「30秒、真田隊を食い止めろ」、「毛利の殿」と「毛利勝永の殿を打ち破る」のように名が合わない段は、地面の印があるのに矢印が空だった。
    //   段の印には共通の guidePriority を付け、名が合わなくても矢印が指すようにする（続きの段の印 dp は名が合うので今まで通り先に立つ）。?k1756t=0 で前
    //   戦う段（1〜4・6）は前のまま一番近い敵を指す（場ばかり指すと段1・2 の本人の討ち取りが 28〜35 → 7〜20 に減った）。二十秒誰も討てていない時だけ、段の場を指す
    if (K1756T) {
      const k = rt.stats?.kills || 0;
      if (F._mkK !== k || F._mkS !== F.step) { F._mkK = k; F._mkS = F.step; F._mkT = rt.t; }
      for (const m of rt.markers) if (m.id === 'k15' && m.guidePriority == null) m.guidePriority = () => (F.step === 4.5 || F.step === 5 || F.step === 7 || rt.t - F._mkT > 20 ? 1 : 0);
    }
    if (!K1225WD_OFF && !F.ending) {
      const N = F.nobuU;
      if (F.step === 4.5) {
        if (!rt.markers.some((m) => m.id === 'k15')) rt.marker('k15', () => (N?.alive && N.pos && !near(N.pos, YASUI, 12) ? { x: N.pos.x, z: N.pos.z } : { x: YASUI.x, z: YASUI.z }), '安居の天神');
        if (rt.t - F.tS > 24) { try { this.stage6(rt, false, N?.pos || YASUI); } catch (e) { F.step = 6; } }
      } else if ((F.step === 6 || F.step === 6.5 || F.step === 7) && N?.alive && !(F._wdT > rt.t)) {
        F._wdT = rt.t + 1;
        const Pp = rt.player?.u?.pos;
        // 12/25 11時：映る兵を消さない（kaito 12/25 一番の禁止）＝三十五m の外でも、百二十m より遠いか百m 外でカメラの後ろの時だけ下ろす。映る間は斬れる的に戻すだけ
        const cam = rt.camera?.position, Np = N.pos, dP = Pp ? Math.hypot(Np.x - Pp.x, Np.z - Pp.z) : 0;
        const unseen = !!Pp && (dP > 120 && (!cam || Math.hypot(Np.x - cam.x, Np.z - cam.z) > 120) || dP > 100 && !!cam && (Np.x - cam.x) * (Pp.x - cam.x) + (Np.z - cam.z) * (Pp.z - cam.z) < 0);
        if (unseen && rt.army.despawn) { try { rt.army.despawn(N); } catch (e) { /* そのまま */ } }
        else { N.noTarget = false; N.mustLive = false; try { Object.defineProperty(N, 'invuln', { configurable: true, writable: true, value: false }); } catch (e) { /* そのまま */ } }
      }
    }
  },
  update(rt, dt) {
    const F = rt.flags;
    try { this.wdTick(rt); } catch (e) { if (F.step === 4.5) F.step = 6; }
    // 12/26 08時 クラウド k15持ち主（act bot 0841：寄せた毛利勝永の本隊が兵の四十m 先へ要だけ出て着いた事にならず、段が変わって pullToMe が呼ばれなくなった後も号令 move のまま六百秒残った）
    //   → 寄せて三十秒で着かなければ（段が変わっても）、要を兵の真ん中へ戻し、その場で掛からせる（数・強さは同じ）。?k1226pf=0 で前
    if (!K1226PF_OFF) for (const k of ['_p1', '_p2']) { const g0 = F[k + 'G']; if (!g0 || rt.t - (F[k + 'T0'] ?? rt.t) <= 30) continue; F[k + 'G'] = null; g0.paceFree = false; if (alive(g0) && g0.order === 'move' && g0.onArrive) { const c = centerOf(g0)(); g0.anchor = { x: c.x, z: c.z }; g0.onArrive(g0); g0.dest = null; g0.path = null; } }
    // 12/12 15時 クラウド k15持ち主（K781・act bot 1447：十一分で本人の討ち取り7・一人に平均6.8突き「斬っても倒れない」）：毛利・勝永・真田の固さ（defMult 1.2〜2.2）は
    //   徳川の前を崩す為の物で、本人の槍にも同じに効いていた → 本人の刃が名の無い兵に当たる時だけ、固さの上乗せを四分の一に（2.2→1.3・1.7→1.18。味方の兵への固さ・名のある将・敵の数と強さは同じ）。一秒ごと。?k1212dp=0 で前
    if (!K1212DP_OFF && rt.army && !(F._dpT > rt.t)) { F._dpT = rt.t + 1; for (const g of rt.army.groups) if (g.team === 1) g.defMultPlayer = g.defMult > 1 ? 1 + (g.defMult - 1) * 0.25 : undefined; }   /* 固さが1へ戻った組（岡山口の hard など）は前の値を残さない */
    k15SoundTick(rt, dt);
    // 11/21 cloud-06（司令塔：act bot 3回で倒れ2＝197秒 真田の赤備え・442秒 毛利の二陣の侍）：本人が深手で三人以上に囲まれたら、近い味方の組を本人の横・後ろへ寄せて守らせる
    //   （共通の sideGuard・guard_refill.js。毛利と真田は褒めた物なので敵は弱めない・兵は足さない）
    // 11/21 k365-cloud-15（司令塔：21 の徳川編の章の通しで、通しの身分の本人が 521秒 毛利の殿・番外天王寺 347秒 本多・伊達に倒れた）：
    //   敵は弱めず・同時に打つ数も変えず、脇の味方を早く・広く寄せる（命六割・二人に寄られた時から・七十m 内の組・十二秒ごと）。番外（x15）もこの update を通る
    sideGuard(rt, K15_SG);   // 12/01 stall_kick 係 Mac（K738）：札は毎コマ作らず一つを使い回す
    // 11/30 stall_kick 係 iMac（K659）：mem_budget 300 --mobile 描かずで本物の兵の山 284（上限250越え）。下の三秒ごとの外しの間に新手と布陣の備が立つ。
    //   箕作・小谷・手取川と同じ共通の間引き（百m 外で待つ名の無い兵だけ・一秒ごと）を天王寺・岡山だけに足す（番外 x15 は自分の memCap を持つので触らない）
    // 11/30 クラウドわ（K659・_k659_d11_sec 300 --mobile の一秒ごと：38秒 269・115秒 281・270秒 264＝新手と布陣の備が一コマで三十〜四十人立ち、
    //   一〜三秒ごとの間引きを待つ間だけ上限を越える）：携帯で上限を越えたコマは、待ちを〇にしてその場で下の二つの間引きを回す（外す兵の選び方は今まで通り）
    // 12/24 10時 クラウド k15持ち主（act bot --mobile 1013 の despawn の足跡）：段1 の相手の隊を書いた人数（capKeep）で出しても、この間引き（yasumi.js の遠い待ちの組・180・199行）が
    //   同じ秒に外し（勝永の本隊 9→2・毛利の先手は開戦から一秒ごとに外す→足し直すの輪）、本人が着く時に二人ずつだった。段1 の間はその隊の兵を keepReal にし、
    //   上限はその隊が上限を越えた分だけ広げる（広げないと毎コマ間引きが回り続ける）。?k1224s1=0 で前
    let capX = 0;
    if (K1224S1 && this === k15_tennoji_okayama && (F.step | 0) <= 1) for (const g of [F.mori, F.katsu, F.kimura, F.mori2, F.goto]) {
      if (!g?.units) continue; let n = 0;
      for (const u of g.units) if (u.alive && !u.gone) { u.keepReal = true; n++; }
      capX += Math.max(0, n - 2);
    }
    if (isTouch && this === k15_tennoji_okayama && realN(rt) > realCapOf(rt.def) + capX) { F._tdCapT = 0; F._capT = 0; }
    if (this === k15_tennoji_okayama) tedoMemCap(rt, dt || 0.05, realCapOf(rt.def) + capX);
    // 11/22 クラウド 天王寺・岡山の持ち主（K582 act bot --mobile 1004：273〜352秒 布陣の表の『毛利勝永の旗本』の侍の一太刀54〜60（床＝命の六割）を三度・
    //   249秒『大谷吉治の備』の騎馬60）：布陣の表から立つ毛利・真田・大谷の塊は本人への倍が決まっておらず、筋書きの毛利の新手（0.7）・赤備え③（0.75）より重かった。
    //   本人に当たる時だけ0.7（床も四割二分に）。徳川の隊を崩す強さ・数・前線の兵は変えない
    if (F._fj && (F._fjPmT = (F._fjPmT || 0) - dt) <= 0) { F._fjPmT = 3; for (const g of F._fj) if (g && g.team === 1 && g.dmgMultPlayer == null && /^(毛利|真田|大谷|大野)/.test(g.name || '')) g.dmgMultPlayer = 0.7; }   // 11/28 クラウド k15持ち主（act bot --mobile 1000：360〜399秒 退く背を大野治長の先手の足軽33・鉄砲に削られ434秒倒れ）：大野も同じに
    // 11/22 クラウド 天王寺・岡山の持ち主（K564）：記憶4GB 以下の携帯（MEM_BUDGET.real）で本物の兵が予算を越えた間（mem=4 の描かずの数えで始めから 233＞205）、
    //   三秒ごとに、本人とカメラから百二十m 外・持ち場で待つ（hold）・斬り合っていない組の名の無い徒の兵を、遠い組から一組八人まで外す（関ヶ原 k06 と同じ手。
    //   名のある将・旗持ち・馬・本人の組は残す。前線の兵と斬り合いは減らさない。記憶の多い端末とパソコンは今まで通り）
    // 11/28 18:10 クラウド k15持ち主（mem_budget 240 --mobile：記憶の分からない iPhone は本物の兵 4分 277・山 329＞上限270＝MEM_BUDGET.real の無い時は外していなかった）：
    //   手取川・鳶ヶ巣と同じく、予算が無くても戦の上限（realCapOf＝250）で外す。越えている間は一秒ごとに数え直す
    if (isTouch && rt.player?.u && (F._capT = (F._capT || 0) - dt) <= 0) {
      F._capT = 3;
      let over = realN(rt) - (MEM_BUDGET.real ? REAL_CAP : Math.min(REAL_CAP, realCapOf(null)));
      if (over > 0) F._capT = 1;
      if (over > 0) {
        const me = rt.player.u.pos, cam = rt.camera?.position;
        // 11/28 同じ持ち主（mem=4 の岡山口の段 120秒で 242〜256：天王寺口に残る松平忠直の越前勢 二十二人が本人の百四m・カメラの後ろ）：百m より外でカメラの後ろも遠いと見る
        const far = (p) => { const d = Math.hypot(p.x - me.x, p.z - me.z); return d > 120 && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > 120) || d > 100 && !!cam && (p.x - cam.x) * (me.x - cam.x) + (p.z - cam.z) * (me.z - cam.z) < 0; };
        const gs = [];
        for (const g of rt.army.groups) {
          if (g.isPlayerSquad || g.routed || g.order !== 'hold' || !g.units) continue;
          const us = g.units.filter((u) => u.alive && !u.gone);
          if (us.length <= 8 || us.some((u) => u.atk || u.fleeing || u.isPlayer || (u.target && u.target.alive && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 30)) || !far(u.pos))) continue;
          const c = g.center ? g.center() : us[0].pos;
          gs.push({ us, d: Math.hypot(c.x - me.x, c.z - me.z) });
        }
        gs.sort((a, b) => b.d - a.d);
        for (const { us } of gs) {
          if (over <= 0) break;
          const cut = us.filter((u) => !u.name && !u.isPlayer && !u.isSub && !u.invuln && !u.mounted && !u.stdHeld && !u.isStandard && !u.keep && !u.keepReal && u.type !== 'busho').reverse();
          for (let k = 0; k < cut.length && over > 0 && us.length - k > 8; k++) { try { rt.army.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
        }
        //   まだ越える時は、本人とカメラから百五十m 外へ逃げ去った組（flee・崩れ。mem=4 の 200秒で毛利の二の手 266m 先に17人）の名の無い兵を外す（戦場を去った者）
        if (over > 0) {
          // 11/28 同じ持ち主（_k15_memcount.mjs mem=4 の通し：段4〜6の420〜600秒も生きた兵 216〜220＞205、崩れた真田・明石の組が本人の五十〜百m を逃げ続けた）：
          //   百m より外でカメラの後ろ（画面に写らない）の逃げる兵も外す（画面に写る崩れ・追撃は今まで通り残す）
          const behind = (p) => cam && (p.x - cam.x) * (me.x - cam.x) + (p.z - cam.z) * (me.z - cam.z) < 0;
          const far150 = (p) => { const d = Math.hypot(p.x - me.x, p.z - me.z); return d > 150 && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > 150) || d > 100 && behind(p); };
          for (const g of rt.army.groups) {
            if (over <= 0) break;
            if (g.isPlayerSquad || !g.units || !(g.routed || g.order === 'flee')) continue;
            for (const u of g.units) {
              if (over <= 0) break;
              if (!u.alive || u.gone || u.name || u.isPlayer || u.isSub || u.invuln || u.mustLive || u.type === 'busho' || !far150(u.pos)) continue;
              try { rt.army.despawn(u); over--; } catch (e) { /* そのまま */ }
            }
          }
        }
        //   11/28 クラウドす（K564・_k15_memcount MOBILE：段1の42〜60秒 284〜294。旗本の二の備・紀州勢の二の手・本陣の脇備え（六〜十八人・攻めの号令のまま斬り合わず本人の百m 余り後ろ）が八人以下か hold でない為に外れなかった）：
        //   まだ越える時は、徳川の側（team 0）の組で、誰も斬り合わず全員が far（百二十m 外か百m 外でカメラの後ろ）なら、組の大きさ・号令に関わらず名の無い徒の兵を外す（毛利・真田の豊臣の側と画面に写る兵は触らない）
        //   11/28 19:50 クラウド k15持ち主（_k15_memcount MOBILE：岡山口へ移る105秒に 289・120秒 271。岡山口の備が本人の前に立つ間、天王寺口に残る榊原康勝の二陣 二十二人・本多忠朝の先手が
        //   本人の八十五〜百m・カメラの後ろで待ち、百m の線の内なので外れなかった）→ 岡山口の段だけ、カメラの後ろなら七十m より外も遠いと見る（画面に写る兵・前の岡山口の備は触らない）
        const farO = F.step === 'oka' && cam ? (p) => far(p) || Math.hypot(p.x - me.x, p.z - me.z) > 70 && (p.x - cam.x) * (me.x - cam.x) + (p.z - cam.z) * (me.z - cam.z) < 0 : far;
        if (over > 0) {
          for (const g of rt.army.groups) {
            if (over <= 0) break;
            if (g.isPlayerSquad || g.team !== 0 || g === F.hata2 || g === F.mine || (F.step === 'oka' && (F.oka?.s || []).includes(g)) || !g.units) continue;
            const us = g.units.filter((u) => u.alive && !u.gone);
            if (!us.length || us.some((u) => u.atk || u.isPlayer || (u.target && u.target.alive && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 30)) || !farO(u.pos))) continue;
            for (const u of us) {
              if (over <= 0) break;
              if (u.name || u.isSub || u.invuln || u.mustLive || u.mounted || u.stdHeld || u.isStandard || u.keep || u.type === 'busho') continue;
              try { rt.army.despawn(u); over--; } catch (e) { /* そのまま */ }
            }
          }
        }
      }
    }
    // 11/21 k365-cloud-15（同じ通し：身分の低い本人は組が無く（組—）一人で毛利の新手に囲まれた）：組が四人を割る時は、
    //   番外（x15 の真田の馬廻）と同じ形で、徳川の旗本の小組（侍2・槍足軽4）が本人の左脇・三m 後ろに付き添う。崩れたら二十秒後に足し直す（六回まで・兵の上限の内）。
    //   敵の数・刃・命・同時に打つ数は変えない（kaito の決め）。番外（sideFlip）は右脇に真田の馬廻（x15 escort）が付くので、こちらは左脇に真田の赤備えの徒（1020秒で本多・保科の侍に囲まれ倒れた）
    if ((F._k15EsT = (F._k15EsT || 0) + dt) > 2) { F._k15EsT = 0; try { k15Escort(rt, !!this.sideFlip); } catch (e) { console.warn('k15 escort', e); } }
    // 11/19 K365（司令塔：史実で生き延びた敵将が討たれないか）：明石全登（落ち延びる）・大野治長（城へ退き翌日自刃）・木村宗明（生き延びる）は
    //   この野戦では討たれない。本人が命を尽きさせても手傷で退く（mustLive）。一秒ごとに新しく出た者だけ印を付ける
    if (!(F._survT > rt.t)) { F._survT = rt.t + 1; for (const u of rt.army.units) if (u.alive && !u.mustLive && (u.name === '明石全登' || u.name === '大野治長' || u.name === '木村宗明')) u.mustLive = true; }
    // 11/14 クラウドを（K287）：真上の図の時は霧を遠くへ（列の兵が見えるように）。戻る時は元の値へ
    { const fg = rt.scene?.fog; if (fg && fg.far) { if (F._fog0 === undefined) F._fog0 = fg.far; const up = rt.camera && rt.player?.u && rt.camera.position.y - rt.player.u.pos.y > 30; fg.far = up ? Math.max(F._fog0, 2400) : F._fog0; } }
    // 11/14 K278 クラウドら：戦場の端（176 の外）へ押し出された兵を枠の内へ引き戻す（act bot で『戦場の外に出た』(-53,180) 13回）
    //   11/15 クラウドわ（K315）：枠は world.moveLim（260）の 2 歩内側（元は 174 決め打ち＝広げた西の端・後詰・城の前の塊が縁へ寄せられた）
    //   11/28 クラウド k15持ち主：2 歩内では、引き戻した後の押し合いで (-258,261) が枠（260）の外に残った（act bot 563秒 11回）→ 6 歩内へ（小田原と同じ手）
    { const L = (rt.world?.def?.moveLim || 176 * WD) - 6, US = rt.army.units; for (let i = 0; i < US.length; i++) { const u = US[i]; if (!u.alive || u.gone || !u.pos) continue; if (u.pos.z > L) u.pos.z = L; else if (u.pos.z < -L) u.pos.z = -L; if (u.pos.x > L) u.pos.x = L; else if (u.pos.x < -L) u.pos.x = -L; } }
    if (F.jinchi && F.jinchi.tick) F.jinchi.tick(dt);
    tabaBatch.tick(rt, dt);
    // 11/18 持ち主（17:48 の回）：act bot 226秒 毛利の新手14人が遠くの考えの間引き（qualityAbstract）のまま (-60,23) の一点に重なって止まった（散らし 無）。
    //   新手の間引かれた兵で、同じ組の者と一歩より近く重なって止まっていれば、要の周りの持ち場（四列・一歩半おき）へ少しずつ寄せる（人は足さない・瞬間移動はしない）
    if (F.newE && !(F._neT > rt.t)) { F._neT = rt.t + 0.5; for (const q of F.newE) {
      if (!alive(q) || !q.anchor) continue; const vs = q.units.filter((v) => v.alive && !v.fleeing && !v.atk && (v.qualityAbstract || v.farSim));
      vs.forEach((v, i) => {
        if (Math.hypot(v.vel?.x || 0, v.vel?.z || 0) > 0.3 || !vs.some((w) => w !== v && Math.hypot(w.pos.x - v.pos.x, w.pos.z - v.pos.z) < 1)) return;
        const tx = q.anchor.x + (i % 4 - 1.5) * 1.6, tz = q.anchor.z + Math.floor(i / 4) * 1.6, dx = tx - v.pos.x, dz = tz - v.pos.z, dd = Math.hypot(dx, dz);
        if (dd < 0.5) return; const k = Math.min(1.2, dd) / dd; if (rt.world.walkable && rt.world.walkable(v.pos.x + dx * k, v.pos.z + dz * k) === false) return; v.pos.x += dx * k; v.pos.z += dz * k; if (rt.world.heightAt) v.pos.y = rt.world.heightAt(v.pos.x, v.pos.z);
      });
    } }
    jindate.tick(rt, { FRONT, NIJIN, HON, HONF, SHITENNO });
    hataTaore.tick(rt, dt);
    if (this.sideFlip) return;   // 番外 天王寺（真田幸村・b_x15_sanada.js）：側を入れ替えた写し。ここから下の段の筋（徳川方の本人向け）は番外の update が受け持つ
    k15IdleFar(rt);
    // 11/21 クラウド 天王寺・岡山の持ち主（K564「全戦で一番重い」）：携帯で生きた兵が段1の初めに 330〜345（上限 270）。道の始めの行軍の列（飾りの味方十八人・march_open.js）が
    //   戦の終わりまで後ろに立ち続けていた。段2からは、列の誰もが本人の七十m の外なら外す（関ヶ原・真田丸と同じ手。毛利・真田と前線の兵は触らない）
    //   11/21 同じ持ち主（次の回）：岡山口の段（step 'oka'・90〜140秒）は数でなく字なので外れず、列十八人が五十m 後ろに残った（生きた兵 298〜332）→ 'oka' も段2と同じに見る
    { const mg = F.marchG, MP = rt.player?.u;
    // 11/28 クラウド 天王寺・岡山の持ち主（K564・_k15_memcount.mjs mem=3・携帯・描かず）：記憶3GB（予算180）で段1の30〜90秒に生きた兵 205〜231、
    //   うち列十八人が本人の三十四m・カメラの後ろに立ったまま → 記憶の予算がある携帯は、段1でも二十五秒より後、列の誰もが本人の二十五m 外で
    //   七十m 内の者はカメラの後ろ（画面に写らない）なら外す（画面に写る所・前の段の扱いは今まで通り）
      //   11/28 18:20 クラウド k15持ち主（_k15_memcount MOBILE・記憶の分からない iPhone：段1の15〜105秒に生きた兵 286〜323＞上限270）：予算が無くても兵が250を越える間は同じに見る
      const memEarly = F.step === 1 && rt.t > 25 && (MEM_BUDGET.real || isTouch && !F._mgOff && realN(rt) > 250), cam = rt.camera?.position;
      if (isTouch && mg && !F._mgOff && ((F.step || 0) >= 2 || F.step === 'oka' || memEarly) && MP?.alive && (F._mgT = (F._mgT || 0) - dt) <= 0) {
        F._mgT = 1;
        const us = (mg.units || []).filter((u) => u.alive && !u.gone);
        if (!us.length) F._mgOff = true;
        // 11/21 23:20 同じ持ち主（_k15_live.mjs・携帯・描かず）：岡山口へ移る120〜130秒に列が本人の六十三m 後ろに残り、生きた兵の山 321 → 'oka' は本人が前を向いて岡山口へ歩く間なので五十m で外す
        // 11/22 01:20 同じ持ち主（_k15_live.mjs・携帯・描かず）：岡山口の段の入り（110秒）に、岡山口の備（四十余り）が出た時に列十八人がまだ本人の二十m 後ろに残り山 323
        //   → 'oka' は本人が東の岡山口（秀忠本陣の西口）へ向いて歩くので、列の誰もが本人の後ろ（岡山口と逆の側）で二十二m より外なら外す（前に見える列は五十m のまま）
        else if (!us.some((u) => { const dx = u.pos.x - MP.pos.x, dz = u.pos.z - MP.pos.z, d = Math.hypot(dx, dz);
          if (memEarly) return d < 25 || d < 70 && (!cam || (u.pos.x - cam.x) * (MP.pos.x - cam.x) + (u.pos.z - cam.z) * (MP.pos.z - cam.z) > 0);
          if (F.step !== 'oka') return d < 70;
          const ox = 64 - MP.pos.x, oz = 72 - MP.pos.z, ol = Math.hypot(ox, oz) || 1;
          return (dx * ox + dz * oz) / ol < -6 ? d < 22 : d < 50; })) { for (const u of us) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } } F._mgOff = true; }
      }
      // 11/22 クラウド 天王寺・岡山の持ち主（K564・_k15_live.mjs 携帯・描かず）：岡山口へ移る90秒に、天王寺口で待つ毛利の新手（前に出ていない備・一組二十一人）が残り生きた兵 321
      //   → 岡山口の段の間、待つ備が本人の七十m より外なら外す（段2の新手は refill が上限の内でまた出す。斬り合っている備・毛利の本隊は触らない）
      if (isTouch && F.step === 'oka' && MP?.alive && F.rsv?.length && (F._rsvT = (F._rsvT || 0) - dt) <= 0) {
        F._rsvT = 1;
        for (let i = F.rsv.length - 1; i >= 0; i--) { const g = F.rsv[i], us = (g?.units || []).filter((u) => u.alive && !u.gone);
          if (!g?._rsv || !g.stay || us.some((u) => u.target || Math.hypot(u.pos.x - MP.pos.x, u.pos.z - MP.pos.z) < 70)) continue;
          for (const u of us) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } } F.rsv.splice(i, 1); }
        // 11/22 01:00 同じ持ち主（_k15_live.mjs・携帯・描かず）：岡山口の段の間、前へ出た毛利の新手（待つ備でない・天王寺口で味方と斬り合う組）が
        //   本人の百m 余り後ろに 18〜32 人残り、生きた兵が 278〜298（上限 270）→ 本人の八十五m 外の組は外す（段2で refill がまた出す。毛利・真田の本隊は触らない）
        for (const g of F.newE || []) { if (g?._rsv && g.stay) continue; const ug = (g?.units || []).filter((u) => u.alive && !u.gone);
          if (!ug.length || ug.some((u) => Math.hypot(u.pos.x - MP.pos.x, u.pos.z - MP.pos.z) < 85)) continue;
          for (const u of ug) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } } }
      } }
    // 11/18 クラウド（持ち主・04:46 の回）：act bot「斬り合う相手が少なくて退屈」（十分で討ち取り8）。本人から二十四歩内に来た
    //   攻めの敵の組を一つだけ本人へ向ける（伏見城・佐和山の huntPlayer と同じ形）。数と強さは変えない。命が六割半を切ったら放す
    if (!F.ending && F.step >= 1) huntPlayer(rt, F, dt);
    // 11/13 K285：歩いて近づく間ずっと、本人の前 60m に本物が 40 人以上（足りなければ前 45m に新手を置く。depth_reserve.js frontFill）
    // 11/21 クラウド持ち主（K564）：毛利の新手の一組は携帯で21人（4+14+3）。共通の見なし14では上限の手前で足して越えた→room を一組の数に合わせる
    // 12/01 stall_kick 係 Mac（K738）：札と三つの関数を毎コマ作らず、戦の flags に一度だけ作って使い回す（中身・答えは同じ）
    frontFill(rt, F._k15FF || (F._k15FF = { room: isTouch ? 21 : 42, active: () => (F.step >= 1 && F.step <= 6 || F.step === 'oka') && !F.ending,   // 11/15 iMac K278：⑦終幕（毛利は城へ退いた後）は新手を出さない
     
      enemy: (r, at, face) => { const g = enemyGroup(r, { fixed: true, faction: 'toyotomi', name: '毛利の新手', anchor: at, facing: face, width: 18, aggro: 15, seekRange: 16, order: 'hold', morale: 100, noRout: true }, [sq(TOYO, 'samurai', isTouch ? 4 : 8), sq(TOYO, 'ashigaru', isTouch ? 14 : 28), sq(TOYO, 'gun', isTouch ? 3 : 6)]); if (g) g.dmgMultPlayer = 0.7; return g; },   // 11/22 クラウド持ち主 K582（act bot --mobile 0613：437〜466秒に前を埋める毛利の新手の侍に退く背を八太刀で削られ命91→0）：本人に当たる時だけ0.7倍（数と味方への強さはそのまま）
      ally: (r, at, face) => allyGroup(r, { fixed: true, faction: 'tokugawa', name: '徳川の新手', anchor: at, facing: face, width: 14, aggro: 15, seekRange: 16, order: 'hold', noRout: true, fullStrength: true, formation: 'yari' }, [sq(HONDA, 'samurai', isTouch ? 3 : 5), sq(HONDA, 'ashigaru', isTouch ? 10 : 20), sq(HONDA, 'gun', isTouch ? 2 : 4)]) }));
    // 11/19 クラウド持ち主（K374 の重さ）：幕と柵の滑りは兵二千余りをなめる（一コマ約1.1ms・行ごとの写し）→二コマに一度、二コマ分の時で回す（止まりの二秒の時計と滑る速さは同じ）
    F._sdt = (F._sdt || 0) + dt; if ((F._sdF = !F._sdF)) { this.makuSlide(rt, F._sdt); this.fenceSlide(rt, F._sdt); F._sdt = 0; }
    this.unstick(rt, dt);
    this.fjEngage(rt);
    this.routKeep(rt);
    this.seatKeep(rt, dt);
    // 12/25 07時 クラウド k15持ち主（act bot 0704：食い止めの後の段4.5（hq_rush の withdraw）が501〜654秒・百五十秒続き、行き先の印は無く、本人は (-85,-5) に敵0 で立った。
    //   0710 は二十秒で済んだが、討死の札の後も信繁（N.noTarget・無敵のまま）が本陣の前を段7・段8 まで歩いた）。
    //   根＝西尾が討つ時の倒し（army.kill）は K708 の関所で「本物の一撃」待ちになり、信繁は noTarget で誰も斬れない。倒しの途中で止まると段6 へ進まなかった。
    //   → 段4.5 は退く信繁の所に印「安居の天神」を出し、二十四秒で必ず段6 へ。段6・7 で討死の札の後に生きている信繁は、本人の三十五m の外なら場から下ろし、内なら斬れる的に戻す。?k1225wd=0 で前
    // 段4.5 の締めと討死の後の信繁は、update の頭（wdTick）へ移した（12/25 11時）
    // 11/13 K278：印（本陣の前・安居の天神）に着いたら一言（着いて6秒なにも起きない、を無くす）
    { const Pp = rt.player && rt.player.u && rt.player.u.pos;
      if (Pp && !F.ending) {
        if ((F.step === 2 || F.step === 4) && !F.arrHonf && near(Pp, HONF, 10)) { F.arrHonf = true; rt.say(nm(rt), '本陣の前に着いた！　真田の赤備えを、ここで食い止める！', 3); }
        if (F.step === 5 && !F.arrYasui && near(Pp, YASUI, 10)) { F.arrYasui = true; rt.say(nm(rt), '天神の杜じゃ。信繁はどこだ、最期を見届けよ！', 3); }
        if (F.step === 2 && near(Pp, HONF, 12) && !F.sanadaGo && rt.t - F.tS > 10) F.goSanada?.();
        // 12/05 クラウド k15持ち主（act bot 1054-3：202秒、段2 の印「本陣の前」（敵の群れの方へ三十二m まで寄る）に着いても本陣から十m の外で一言が出ず、敵も寄らず6秒なにも起きない）：
        //   印に八m まで着いて二十二m の内に敵が居ないまま四秒なら、一番近い寄せ手（真田・毛利・勝永）が主人公へ向きを変える（十秒に一度まで）
        if (F.step === 2 && !(F.arrKickT > rt.t)) { const D = DEST[2](rt); if (near(Pp, D, 8)) {
          let g0 = null, d0 = 1e9; for (const g of F.s2 || []) if (alive(g)) for (const u of g.units) if (u.alive && !u.fleeing) { const d = Math.hypot(u.pos.x - Pp.x, u.pos.z - Pp.z); if (d < d0) { d0 = d; g0 = g; } }
          F.arrIdle = d0 > 22 ? (F.arrIdle || 0) + dt : 0;
          if (F.arrIdle > 4 && g0) { F.arrIdle = 0; F.arrKickT = rt.t + 10; const a0 = g0.aggro, s0 = g0.seekRange; g0.aggro = g0.seekRange = Math.min(60, Math.ceil(d0) + 6); rt.after(8, () => { if (alive(g0) && g0.aggro !== 6) { g0.aggro = a0; g0.seekRange = s0; } });   /* 八秒で元へ（段3 へ広い的のまま持ち越さない） */ if (!F.arrHonf) { F.arrHonf = true; rt.say(nm(rt), '本陣の前に着いた！　真田の赤備えを、ここで食い止める！', 3); } }
        } else F.arrIdle = 0; }   // 11/15 K325：本陣の前に着いたら、待たせずに真田隊を出す（毛利の後）
      } }
    // 前線の後備は、出た段が替わったら退く（主人公が岡山口へ走る間に家康の本陣へ寄せ続けない）
    if (F.thG?.length && F.thG.some((g) => g._thStep !== F.step || F.ending)) { flee(F.thG.filter((g) => g._thStep !== F.step || F.ending)); F.thG = F.thG.filter((g) => g._thStep === F.step && !F.ending); }
    if (F.step >= 1 && F.step <= 4 && !F.ending) { this.refill(rt); this.thick(rt); this.pressure(rt, dt); }
    if (F.step >= 2 && !F.ending) HP.tick(rt, dt, this.hpCtx(rt));   // 11/15 K325 iMac：本陣の慌て
    if (F.step >= 1 && F.step <= 5 && !F.ending) MP.tick(rt, dt, this.mpCtx(rt));   // 11/16 K325：毛利勝永隊の押し
    if (F.step >= 2 && F.step <= 4 && !F.ending) HR.tick(rt, dt, this.hrCtx(rt));
    TB.tick(rt);   // 11/16 K337：③の使番の続けての知らせ   // 11/15 K325：隙間へ流れる・組み直し・本陣の危うさ・④の最後の突撃
    if ((F.step === 5 || F.step === 6) && !F.ending) this.pursue(rt);
    if (F.step >= 1 && F.step <= 6 && !F.ending) this.rescue(rt, dt);
    // ⑦ 追手の二陣・旗本は茶臼山へ上る道の脇へ退く（道の上に四十人が固まり、主人公が頂へ上れず二百秒止まった・11/9 通し）
    if (F.step === 7 && !F.puOff) { F.puOff = true; [F.nijin, F.hata2, ...(F.aw || [])].forEach((g, i) => { if (alive(g)) { g.stay = true; hold(g, -40 + (i % 6) * 10, 34 + Math.floor(i / 6) * 10); g.aggro = 4; g.seekRange = 6; } }); }
    // 倒れる馬印（一秒ほどで横へ）と、主人公が寄ると起こし直す
    if (F.uma) {
      if (F.umaDown && !F.umaUp && F.umaT < 1) F.umaT = Math.min(1, F.umaT + dt * 1.2);
      if (F.umaUp && F.umaT > 0) F.umaT = Math.max(0, F.umaT - dt * 0.6);
      // 11/14 クラウドさ K287③：横（z 軸）へ 83° 倒すと、扇は縦に立ったまま竿が地から 0.9m 浮いて見えた（写真）。
      //   南（真田の寄せる側）へ前へ倒し、竿の軸まわりに少し捻って、金の扇が縁を地に着けて斜めに伏せる（真っ平らだと低い目から細い線にしか見えない）
      // 12/30 Kaito（1.15 落ち0）：倒れる前は umaT が未定（undefined）で、馬印の向きが戦の始めから毎コマ NaN だった（nanwatch 3091 回）
      const e = (F.umaT || 0) * (F.umaT || 0); F.uma.rotation.x = -1.45 * e; F.uma.rotation.y = 0.6 * e;
    }
    if (F.ending || !F.step) return;
    const P = rt.player.u.pos;
    if (F.step === 0.7) { this.tick07(rt, dt, P); return; }
    // 数の札が「あと一、二人」のまま十二秒続いたら、その段は果たしたとみなす（残りが遠くの斬り合いに散り「討った 27／28」で五十秒止まった・11/8 夜の通し）
    { let kv = F.step !== F.ndStep ? null : KILLS.k15_tennoji_okayama(rt); if (kv && F.kvM?.s === F.step && F.kvM.raw) kv = F.kvM.raw; if (F.step !== F.ndStep) { F.ndStep = F.step; F.ndT = 0; }
      F.ndT = kv && kv[1] - kv[0] <= Math.max(1, Math.round(kv[1] * 0.07)) ? (F.ndT || 0) + dt : 0; F.nearDone = F.ndT > 12; }
    // 岡山口の間、本多を破った毛利の手は四天王寺の前まで引いてひと息つく（天王寺口に留まり、岡山口へ走る主人公を道で押し包んだ）
    if (F.step === 'oka' && !F.okaPull) {
      F.okaPull = true;
      [F.mori, F.katsu, F.kimura, F.mori2, F.goto].forEach((g, i) => { if (alive(g)) { g._charge = false; hold(g, SHITENNO.x - 16 + i * 8, SHITENNO.z + 6); g.aggro = 6; g.seekRange = 8; g.stay = true; } });
      // 手勢も岡山口の脇へ走る（主人公一人で治房の先手三十人に当たって討たれた）。治房の先手の刃は少し鈍く（前田勢と押し合って疲れている）
      if (alive(F.mine)) { F.mine.stay = false; F.mine._apCharge = false; hold(F.mine, 60, 80); F.mine.aggro = 16; F.mine.seekRange = 20; }
      for (const g of F.oka?.s || []) if (g) g.dmgMult = Math.min(g.dmgMult || 1, 0.75);
    }
    // 岡山口は波で来る：先の手が半ばに減ったら大野治房の新手（本物の兵の枠の内で）
    if (F.step === 'oka' && F.oka && !F.oka.done && !F.okaWave && rt.t - F.tS > (!K1226OB_OFF && F.oka.n > 0 && (F.oka.onoMax || 0) < 8 ? 15 : 40) && sum(F.oka.s) <= F.oka.n * 0.5 && realN(rt) < 228) {   // 12/26 04時 クラウド k15持ち主：共通の上限で先手が八人に満たない回は、新手を十五秒目から（岡山口の斬り合いを薄くしない・本物の兵の枠の内）。?k1226ob=0 で前   // 先の敵が半ばに減ってから（重ねると脇の持ち場が三十人に囲まれた）
      F.okaWave = true;
      const g = enemyGroup(rt, { fixed: true, faction: 'toyotomi', name: '大野治房の新手', anchor: { x: 56 * WD, z: 34 * WD }, facing: 0, width: 10, aggro: 22, seekRange: 46, order: 'attack', morale: 100, noRout: true, formation: 'yari' },
        [sq(TOYO, 'samurai', 4), sq(TOYO, 'ashigaru', 12), sq(TOYO, 'gun', 3)]);
      g.anchor = { x: 64 * WD, z: 66 * WD }; g.defMult = 1.3; F.oka.s.push(g); F.oka.n += g.count; F.okaNew = g; F.okaNewT = rt.t;
      rt.say('使番', '前田勢の脇を抜けて、治房の新手が来る！', 3);
    }
    if (F.step === 6) { this.tick6s(rt, P); return; }
    if (F.step === 7) kokugen(rt, LIMIT[7] - (rt.t - F.tS));   // 刻限の赤い線（kokugen.js）
    if (F.step === 7) { this.tick7(rt, P, dt); if (rt.t - F.tS > LIMIT[7]) this.lose(rt, GOAL_LIMIT[7]); return; }
    // 主人公も天神へ追い着いてから討つ。離れた野に立ったまま味方だけで勝たせない。
    // 信繁が討たれたのに締めが始まらないまま（杜の外で討たれ win が弾かれた時）二分待たされた → 討たれたらその場で締める
    if (F.step === 5 && F.nobuU && !F.nobuU.alive) { F.atYasui = true; F.yasuiReached = true; this.stage6(rt, near(P, F.nobuU.pos, 6), F.nobuU.pos); return; }
    if (F.step === 5 && F.nobuU?.alive) {
      // 杜の前で斬り合いに引かれて信繁が杜から離れても、そばへ追い着けば討てる（主人公が信繁の隣で四分斬り続けても無敵のまま、時切れで負けた・11/8 通し）
      if (F.atYasui && (near(P, YASUI, 20) || near(P, F.nobuU.pos, 10))) F.yasuiReached = true;
      F.nobuU.invuln = !F.atYasui || !F.yasuiReached;
    }
    // 主を討たれた馬は、その場に突っ立たせず戦場の外（南東の田）へ駆け去らせ、離れたら消す（BL7・一3・critic60）
    if (!(F.horseT > rt.t)) {
      F.horseT = rt.t + 1;
      const LH = rt.army.looseHorses;
      if (LH) for (let i = LH.length - 1; i >= 0; i--) {
        const o = LH[i], hp = o.h && o.h.position;
        // 主人公の乗る馬・手綱を取った馬は動かさない（乗った馬まで南東へ駆け去った）
        // 11/9 kaito 13：討った敵将の馬・主人公のそば（20m）で落ち着いた馬は残す（R で乗れる）
        if (o.tame && o.calm && (o.from?.name || Math.hypot(hp.x - P.x, hp.z - P.z) < 20) && o.t < 60) continue;
        if (!hp || o.kept || o.held > 0 || o.h === rt.player.horse || o === rt.player.loose || rt.player.u.horse === o.h || Math.hypot(hp.x - P.x, hp.z - P.z) < 2.5) continue;
        o.calm = false; o.tame = false; o.shyT = 2; o.shyDir = Math.atan2(160 - hp.x, 260 - hp.z);
        if (o.t > 14 && Math.hypot(hp.x - P.x, hp.z - P.z) > 45) { rt.scene.remove(o.h); LH.splice(i, 1); }
      }
    }
    // ⑤で時が過ぎたら、史実どおり越前の西尾宗次が信繁を討つ（主人公の手柄にはならない。負けにはせず⑥へ。二5）
    if (F.step === 5 && rt.t - F.tS > LIMIT[5] && F.nobuU?.alive) {
      const ni = F.echizen?.units.find((q) => q.name === NAMES.nishio && q.alive) || null;
      try { Object.defineProperty(F.nobuU, 'invuln', { configurable: true, writable: true, value: false }); } catch (e) { /* そのまま */ }
      rt.army.kill(F.nobuU, ni);
      if (F.step === 5) this.stage6(rt, false, F.nobuU.pos);
      return;
    }
    kokugen(rt, LIMIT[F.step] - (rt.t - F.tS));   // 刻限の赤い線（kokugen.js）
    if (rt.t - F.tS > LIMIT[F.step]) { this.lose(rt, GOAL_LIMIT[F.step]); return; }
    // 真田の兵が家康のすぐそばまで多く入ったら、本陣が破られて負け
    if (F.step >= 2 && F.step <= 4 && F.ieyasu) {
      let k = 0;
      // 12/01 stall_kick 係 Mac（K738）：毎コマ組の配列を作り直さず、使い回しの入れ物へ詰め直して番号読み（同じ組・同じ数え）
      const BG = F._brG || (F._brG = []); BG.length = 0; BG.push(F.sanada, F.sanada2, F.sanada3, F.nobu, F.mori, F.katsu, F.kimura, F.mori2, F.goto); if (F.newE) for (let i = 0; i < F.newE.length; i++) BG.push(F.newE[i]);
      for (let i = 0; i < BG.length; i++) { const g = BG[i]; if (alive(g) && g._charge && g.order === 'hold') { const gu = g.units; for (let j = 0; j < gu.length; j++) { const u = gu[j]; if (u.alive && !u.fleeing && near(u.pos, F.ieyasu.pos, 7)) k++; } } }
      F.breachT = k >= 20 ?(F.breachT || 0) + dt : 0;
      // 11/21 k365-cloud-15（司令塔：03 の act bot 409秒で、本人は倒れずに④の真田の突撃を本陣に通して負けた）：本陣のそばに十二人より多く入ったら、
      //   六秒ごとに九十m 内の手の空いた味方の組（本人の組・旗本の付き添い・道を行く組は除く）を家康のそばへ寄せて受けさせる。真田の数・強さ・負けの決めは変えない
      if (F.step >= 3 && k >= 12 && !(F._honHelpT > rt.t)) {
        F._honHelpT = rt.t + 6; const I = F.ieyasu.pos;
        for (const g of rt.army.groups) {
          if (g.team !== 0 || !g.count || g.routed || g.isPlayerSquad || g === F.k15Esc || g === F.hon || g.order === 'path' || g.civ) continue;
          const c = g.center?.(); if (!c || Math.hypot(c.x - I.x, c.z - I.z) > 90) continue;
          g.stay = false; g.dest = null; g.path = null; g.anchor = { x: I.x + (c.x - I.x) * 0.1, z: I.z + (c.z - I.z) * 0.1 };
          g.order = 'attack'; g.focus = null; g.aggro = Math.max(g.aggro || 0, 14); g.seekRange = Math.max(g.seekRange || 0, 26);
        }
      }
      // 一の突撃で本陣へ斬り込まれたら、史実どおり馬印が倒れて家康が退く（三の段へ。負けにしない）。二の突撃からは負け
      if (F.breachT > 15 && F.step === 2) { F.breachT = 0; rt.say('使番', '真田が本陣へ斬り込んだ！　大御所様をお守りせよ！', 3.2); this.stage3(rt); return; }
      // 二の突撃で斬り込まれたら、一度は越前勢がすぐ真田の後ろを突き、残った旗本が踏み止まる（史実の立て直し）。二度目は負け
      if (F.breachT > 15 && F.step === 3 && !F.rally) {
        F.breachT = 0; F.rally = true; F.hon.defMult = 2.4; if (alive(F.hata2)) F.hata2.defMult = 1.8;
        if (!F.echi3 && alive(F.echizen)) { F.echi3 = true; F.echizen.order = 'attack'; F.echizen.aggro = 26; F.echizen.seekRange = 50; F.echizen.dmgMult = 0.7; }
        rt.say('本多正純', '旗本、踏み止まれ！　越前勢が真田の後ろへ掛かったぞ！', 3.4); return;
      }
      // 二度目からは、斬り込んだ兵が家康を討てば負け（onKill）。数で負けにしない（11/8 kaito「家康か秀忠が討たれたら負け」）
    }
    // 12/23 クラウド k15持ち主（act bot 0232・0222 描かず・POSLOG：段1 の間に茶臼山の前で越前勢と絡んだ赤備えが十六人から二〜三人まで減り、大谷も
    //   百六十二秒に味方に討たれ（本人は八十二m 先）、段3「赤備えを止め、大谷を討つ」は赤備え0・印に敵が来ないまま二百五十秒・本人の討0 で★★）
    //   → 赤備えが茶臼山を出る（goSanada）までは、本人が十五m 内に来ない限り、赤備えの命は七割より下がらない（斬り合いは今のまま・数と強さは同じ）。?k1223sd=0 で前
    if (!K1223SD_OFF && !F.sanadaGo && alive(F.sanada)) for (const u of F.sanada.units) if (u.alive && u.hp < (u.maxHp || 100) * 0.7 && !near(P, u.pos, 15)) u.hp = (u.maxHp || 100) * 0.7;
    // 12/23 19時 クラウド k15持ち主（act bot --mobile 1915 描かず・kill の足跡 _k1223sanada_kill.js：携帯の赤備えは九〜十一人。茶臼山を出る前の六十七〜九十七秒に
    //   榊原・本多の兵の一太刀（袈裟・叩き・逆袈裟）と手勢の鉄砲で九人のうち八人が倒れ、段2〜3 は大谷一人だけ。七割の底は兵どうし一〜二太刀（K829）で一息に越えられ効かなかった）
    //   → 共通の口（strike の npcTakeMult・鳥取・川田・八尾と同じ）で、本人が赤備えの三十m より遠い間は本人でない兵の刃を、茶臼山を出る前は一割五分・出た後（段3 まで）は三割五分に。
    //   あわせて茶臼山を出る前に二十二m より外へ追い出された時は茶臼山の前へ戻す（史実：真田は茶臼山に陣して動かず）。本人の刃・数・強さは同じ。?k1223nt=0 で前
    if (!K1223NT_OFF && F.sanada) {
      const g = F.sanada; let c = null, near30 = false;
      if (alive(g) && (typeof F.step !== 'number' || F.step <= 3)) { for (const u of g.units) if (u.alive) { if (!c) c = u.pos; if (near(P, u.pos, 30)) { near30 = true; break; } } g.npcTakeMult = near30 ? null : F.sanadaGo ? 0.35 : 0.15; }
      else g.npcTakeMult = null;
      if (!F.sanadaGo && c && !near30 && !(F.saBackT > rt.t)) { F.saBackT = rt.t + 3; const ce = centerOf(g)(); if (Math.hypot(ce.x - CHAUSU.x, ce.z - CHAUSU.z) > 22) hold(g, CHAUSU.x - 2, CHAUSU.z - 2); }
    }
    //   act bot 0241：段3 の間は守られた大谷が、段4（二の突撃）に入ると本人の八十六m 先で味方に討たれた（名のある将 味方1）→ 段4 の間も本人が十二m 内に来るまで大谷の命は四割より下がらない（段3 と同じ手）
    if (!K1223SD_OFF && F.step === 3 && F.otaniU?.alive && !near(P, F.otaniU.pos, 12) && F.otaniU.hp < (F.otaniU.maxHp || 100) * 0.4) F.otaniU.hp = (F.otaniU.maxHp || 100) * 0.4;
    // 真田の兵は走りながら目当て（家康の居所）を追い直す
    if (!(F.reT > rt.t)) { F.reT = rt.t + 2; for (const g of [F.sanada, F.sanada2, F.sanada3, F.nobu, F.nobu2, F.nobu3, ...(F.nobuX || []), F.mori, F.katsu, F.kimura, F.mori2, F.goto, ...(F.newE || [])]) if (alive(g) && g._charge && g.order === 'hold') this.charge(rt, g, g._chA || 6); const tg = F.step === 4 && !['rush', 'hold', 'done'].includes(F.k325?.ph) ? F.nobu : F.step === 3 && F.echi3 ? F.sanada2 : null; if (alive(F.echizen) && alive(tg)) this.chase(F.echizen, tg); }   // 11/15 K325：狙いは家康の居所に固定（信繁の手も）
    // ⑤の間、崩れた旗本は信繁のもとへ戻らず城へ落ちる（隊の持ち場へ戻って杜で信繁を囲み、主人公が近寄れなかった）
    if (F.step === 5 && F.nobu && !(F.gT > rt.t)) {
      F.gT = rt.t + 1;
      for (const u of F.nobu.units) if (u.alive && u !== F.nobuU && !u.fleeing) { u.moraleFleeDir = { x: 0.3, z: -1 }; u.fleeing = true; u.fleeT = rt.army.time; u.target = null; }
      // 杜に着いた信繁は逃げ散らず、杜の前に踏み止まる（一人になって崩れ、西の田へ流れて杜の外で討たれた）
      if (F.atYasui && F.nobuU?.alive) { F.nobuU.fleeing = false; F.nobu.routed = false; if (!near(F.nobuU.pos, YASUI, 8) || F.nobu.order !== 'hold') hold(F.nobu, YASUI.x, YASUI.z);
        // 杜から十四メートルより離れたら相手を放して杜へ戻る（杜の外の主人公を追って四十メートル離れ、天王寺口の側で討たれた）
        //   追手に押されて離れた時は駆けて戻る（疲れ果てた足のままでは押し負けて、杜から五十メートル北へ流された）
        //   ただし主人公が間近（八メートル）で斬り合う間は放さず、討たれる的のままにする（杜の外で noTarget のまま主人公の槍が三分素通りし、時切れで負けた・11/8 通し）
        //   杜では足を止める（毎秒 0.8m の足で主人公を追って杜から四十五メートル流れ、退く主人公を追って本陣の前まで戻った）
        //   主人公と斬り合いながらでも杜から二十二メートルより外へは出ない（退く主人公を追って杜から六十メートル北へ流れた・11/8 通し）
        const away = !near(F.nobuU.pos, YASUI, 14) && (!near(P, F.nobuU.pos, 8) || !near(F.nobuU.pos, YASUI, 22));
        if (away) { F.nobuU.target = null; F.nobuU.atk = null; F.nobuU.swing = null; }
        F.nobuU.noTarget = away && !near(P, F.nobuU.pos, 10); F.nobuU.run = away ? 4 : 0.2; F.nobuU.speed = away ? 2.5 : 0.15; }
    }
    F.tq?.update(dt);
    if (F.step === 1) {
      if (!F.tadaDone && (rt.t - F.tS > 50 || sum([F.mori]) <= F.n1 * 0.55)) this.tadatomo(rt);
      // 段の長さは一つの戦が 4〜7 分に収まるように（二5。⑤の天神への追いの分を前の段から詰めた）
      // 11/8：一戦20〜30分。毛利・木村・二の手を三割まで斬り減らすまで（動かない人には時の保険）
      // 本多の先手と手勢が尽きたら、史実どおり天王寺口の先手は崩れ、毛利はひと息ついて次の段へ（一人で五十人に囲まれて討たれた）
      pullToMe(rt, F, F.s1, DEST[1](rt), '_p1', rt.t - F.tS > 60 && !ownDone(rt, F));
      const wiped = rt.t - F.tS > 65 && sum([F.honda, F.mine]) <= 8;
      const own1 = ownDone(rt, F);
      if (F.tadaDone && ((own1 && (((sum(F.s1) <= F.n1 * 0.3 || F.nearDone) && rt.t - F.tS > 65) || wiped || (rt.t - F.tS > 66 && sum(F.s1) <= F.n1 * 0.65) || rt.t - F.tS > 120)) || (rt.t - F.tS > 30 && sum(F.s1) === 0))) this.stage2(rt);   // 12/05 18:55 UTC クラウド k15持ち主（一戦 4〜7分）：act bot --mobile 1850 で一戦423秒（段1 84秒）→74/60%→66/65%   // 12/05 クラウド k15持ち主（12:10 の回）：act bot 四本とも段1 が98秒・一戦456〜553秒（7分越え）→88→74秒・135→120秒   // 12/05 クラウド k15持ち主：せっかち bot「一つの戦が長い（8分）」・act bot で段1 が105秒→105/55%→88/60%・160→135秒
        // 11/19 クラウド持ち主（07:47 の回）：act bot で段1が109〜137秒・本人の討ち取り0〜3 → 130/50%→105/55%・190→160秒
    } else if (F.step === 2) {
      // 赤備えと毛利の手を四割五分まで減らし、大谷吉治が討たれたら。大谷が残っても時が経てば二の突撃へ
      const od = !F.otaniU?.alive;
      // 12/12 クラウド k15持ち主（天王寺の関所 T=180：段2 は 56秒・本人の百m 内の敵 2・斬り合い 3＝岡山口から本陣の前へ百三十m 戻る間に
      //   時の上限（56・68秒）を使い切り、赤備えと会わずに段3 へ進んでいた。act bot 0415 も段2 の討ち取り0）→ 段2 の時の数えは、本人が本陣の前の四十m 内か
      //   赤備え・毛利の手の三十m 内に入ってから（着かないまま七十秒なら、その時から数える。真田が本陣へ斬り込めば今まで通り段3）。?k1212s2=0 で前
      if (!F.s2T0 && (K1212S2_OFF || rt.t - F.tS > 70 || near(P, HONF, 40) || !(F._s2nT > rt.t) && (F._s2nT = rt.t + 0.5) && (F.s2 || []).some((g) => alive(g) && g.units.some((u) => u.alive && !u.fleeing && near(P, u.pos, 30))))) F.s2T0 = K1212S2_OFF ? F.tS : rt.t;
      if (F.ktCut && (near(P, HONF, 45) || rt.t - F.ktCut.t > 30 || !alive(F.katsu))) { const K = F.katsu, back = F.ktCut.back; F.ktCut = null;   // 勝永の手の斬り込み（stage2）を本陣の前へ戻す
        if (alive(K)) { K.order = 'move'; K.stay = true; K.focus = null; K.aggro = 5; K.seekRange = 8; K.dest = { x: HONF.x + 6, z: HONF.z - 10 }; K.onArrive = back; } }
      const el2 = F.s2T0 ? rt.t - F.s2T0 : 0;
      // 大谷吉治は隊の大将として赤備えの後ろに残り、茶臼山の北（本陣から八十メートル）で止まって、本陣の前へ来ないまま段が百五十秒進まなかった（11/8 通し）。
      //   主人公が間近（十二メートル）に来るまでは、本陣の前の斬り合いの後ろまで駆けさせる（追うと茶臼山の東の崖際へ下がり、主人公が届かなかった）
      const O = F.otaniU;
      // 12/05 クラウド k15持ち主（act bot 1152：段3「大谷を討つ」の大谷を、本人が五十六m 離れた所で味方が討ち、本人の名のある討ち取り0）：
      //   本人が十二m 内に来るまでは、大谷の命は四割より下がらない（味方の刃・弾で先に討たれない。本人が来れば今のまま討てる）
      if (O?.alive && !near(P, O.pos, 12) && O.hp < (O.maxHp || 100) * 0.4) O.hp = (O.maxHp || 100) * 0.4;
      if (O?.alive && !(F.oT > rt.t)) {
        F.oT = rt.t + 0.5;
        const to = { x: HONF.x - 6, z: HONF.z - 16 }, d = Math.hypot(to.x - O.pos.x, to.z - O.pos.z);
        // 赤備えが大谷一人ほどになったら、大谷が自ら主人公へ掛かってくる（「討った 35／36」のまま、十八メートル先に立つ大谷に届かず百四十秒止まった・11/8 通し）
        //   段の始まりから九十秒経っても大谷が残っていれば、残りの赤備えを連れて主人公へ掛かる（本陣の前の二十メートル北に六人と立ち止まり、「討った 18／30」のまま百二十秒進まなかった・11/8 夜の通し）
        //   12/05 クラウド k15持ち主：段の上限が八十五秒に縮み、九十秒の掛かりが一度も来なかった → 四十五秒へ
        const come = (sum([F.sanada]) <= 3 || el2 > 45) && near(P, O.pos, 60) && !near(P, O.pos, 3);
        // 11/14 iMac一 K293：大谷は一騎だけ赤備えの三十メートルも先を駆け、徳川の幟を一人で倒し尽くして討たれていた（騎馬の横一列が幟の列へ当たる画にならない）。
        //   赤備えの一番前の者より二メートル先へは出ない（隊の先頭と並んで駆け、隊と一緒に当たる）
        let front = 1e9; for (const u of F.sanada?.units || []) if (u !== O && u.alive && !u.fleeing) front = Math.min(front, Math.hypot(to.x - u.pos.x, to.z - u.pos.z));
        if (!come && d > 12 && d > front - 2 && !near(P, O.pos, 12)) { const k = Math.min(1, 1.6 / d); O.pos.x += (to.x - O.pos.x) * k; O.pos.z += (to.z - O.pos.z) * k; if (rt.world.heightAt) O.pos.y = rt.world.heightAt(O.pos.x, O.pos.z); O.target = null; O.atk = null; O.swing = null; }
        else if (come) { if (el2 > 45 && alive(F.sanada) && !F.otaniGo) { F.otaniGo = true; rt.say(NAMES.otani, 'あの者は、わしが討つ！', 2.8); } const dx = P.x - O.pos.x, dz = P.z - O.pos.z, dd = Math.hypot(dx, dz), k = Math.min(1, 1.4 / dd); O.pos.x += dx * k; O.pos.z += dz * k; if (rt.world.heightAt) O.pos.y = rt.world.heightAt(O.pos.x, O.pos.z); O.target = rt.player.u; }   // 11/15 K325：隊は家康の本陣を狙ったまま。主人公へ向かうのは大谷だけ
      }
      // 目標の数（赤備え）を討ち尽くし大谷も討ったら、毛利の手が残っていても進む（数の札と進みを合わせる）
      pullToMe(rt, F, F.s2, DEST[2](rt), '_p2', F.s2T0 && rt.t - F.s2T0 > 40 && !ownDone(rt, F));
      const own2 = ownDone(rt, F);
      if ((own2 && ((od && el2 > 75 && (sum(F.s2) <= F.n2 * 0.4 || sum([F.sanada]) <= 2 || F.nearDone)) || (el2 > 56 && sum(F.s2) <= F.n2 * 0.65) || el2 > 68)) || (od && el2 > 30 && sum(F.s2) === 0)) this.stage3(rt);   // 12/05 20:20 UTC クラウド k15持ち主：act bot 1952・2003・2012 で一戦 407〜438秒（段3 は岡山口から百十m 戻る三十秒を含み 53〜68秒・本人の討ち取り0〜2）→60→56・74→68秒   // 12/05 12:10 の回：段3 が70〜83秒→70→60・85→74秒   // 12/05 クラウド k15持ち主：一戦 480〜510秒（7分越え）→80/60%→70/65%・95→85秒
        // 11/19 持ち主：140→115秒（全体が560〜620秒で4〜7分を越えた）・08:05 の回：act bot で毎回上限の115秒まで使い本人の討ち取り0〜2（本陣の前で群れを待つ間）→100/55%→80/60%・115→95秒
    } else if (F.step === 3) {
      if (!F.umaUp && near(P, F.uma.position, 16)) { F.umaUp = true; rt.say(nm(rt), '馬印を起こした！　大御所はご無事ぞ！', 3); sfx('taiko', 0.6); }
      // 12/24 12時 クラウド k15持ち主（act bot --mobile 1233 描かず POSLOG：段3 に入った時、本人は四天王寺の西 (-71,20) に居て、馬印 (-30,160) まで百四十m を
      //   百十秒歩くうちに真田の二番手は本人の脇の寄せ道 (-136,34)→(-95,104) を過ぎ、段3 の本人の討0）：段3 に入って二秒の時に本人が馬印から七十m より遠ければ、
      //   馬印は旗本が起こし（使番が知らせる）、印はすぐ真田の二番手の寄せ道の前（DEST[3]）へ移る。近い時は今まで通り本人が起こす。?k1224uma=0 で前
      if (!K1224UMA_OFF && !F.umaUp && !F._umaFar && rt.t - F.tS > 2) { F._umaFar = true; if (!near(P, F.uma.position, 70)) { F.umaUp = true; rt.say('使番', '旗本が大御所の馬印を起こした！　赤備えを寄せ道で食い止めよ！', 3); } }
      F.umaSt?.update(dt);
      // 12/12 07時 クラウド k15持ち主（act bot 0452 二本：段3 の238・246秒に★「印『本陣の前』に着いても6秒なにも起きない」＝真田の組が百十m より先で、印は本陣の前から四十五m 出た所・二十m 内に敵0）：
      //   本人が印の十m 内で二十m 内に敵が三秒いなければ、段3 の一番近い真田の組を本人へ駆け寄らせる（数・強さは同じ・一度きり）。?k1212s3=0 で前
      const late3 = !K1219P3_OFF && rt.t - F.tS > 40 && !ownDone(rt, F);
      if (!K1212S3_OFF && (!F.s3Pull || (late3 && !(F.s3PullT > rt.t))) && rt.player.u && !(F._s3pT > rt.t)) {
        F._s3pT = rt.t + 1; const me = rt.player.u, m = DEST[3](rt);
        if ((near(P, m, 10) || late3) && !rt.army.nearestEnemy?.(me, 20)) {
          F.s3Idle = (F.s3Idle || 0) + 1;
          if (F.s3Idle >= 3) {
            let g = null, bd = 1e9; for (const q of F.s3 || []) { if (!alive(q) || q.routed) continue; const c = centerOf(q)(), d = Math.hypot(c.x - P.x, c.z - P.z); if (d < bd) { bd = d; g = q; } }
            if (g) { F.s3Pull = true; F.s3PullT = rt.t + 25; F.s3Idle = 0; runUp(g); g._charge = false; g.order = 'move'; g.dest = { x: P.x, z: P.z }; g.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; q.aggro = 24; q.seekRange = 36; }; rt.say('使番', '赤備えがこちらへ向かって来るぞ！', 2.8); }
          }
        } else F.s3Idle = 0;
      }
      // 引き返した越前勢が真田の二番手の後ろを突く（史実。主人公が動かなくても段が進む）
      if (!F.echi3 && rt.t - F.tS > 55 && alive(F.echizen) && alive(F.sanada2)) {
        F.echi3 = true; F.echizen.order = 'attack'; F.echizen.aggro = 26; F.echizen.seekRange = 50; F.echizen.dmgMult = 0.7;
        rt.say('使番', '越前勢が真田の二番手の後ろを突いた！', 3);
      }
      const own3 = ownDone(rt, F);
      if ((own3 && ((F.umaUp && (sum(F.s3) <= F.n3 * 0.3 || F.nearDone) && rt.t - F.tS > 75) || (rt.t - F.tS > 50 && sum(F.s3) <= F.n3 * 0.6) || rt.t - F.tS > 62)) || (rt.t - F.tS > 30 && sum(F.s3) === 0)) this.stage4(rt);   // 12/05 20:20 UTC クラウド k15持ち主：同じ三本で段4 が56〜70秒（2012 は上限の70）→56→50・70→62秒   // 12/05 12:10 の回：段4 が65〜83秒→65→56・80→70秒   // 12/05 クラウド k15持ち主：同じ訳で 75/55%→65/60%・90→80秒
        // 11/19 持ち主：130→105秒（同じ訳）・08:05 の回：90/50%→75/55%・105→90秒
    } else if (F.step === 4) {
      // 11/15 K325：④は信繁の最後の突撃と30秒の食い止め（k15/hq_rush.js の final が stage45 へ進める）。
      //   本陣の前に二十人より多く二十秒斬り込まれ、旗本が四人を切ったら本陣を破られて負け（危うさ100。一瞬の接触では負けにしない）
      if (F.breachT > 20 && sum([F.hon]) <= 4) { this.lose(rt, '真田隊に家康の本陣を破られた'); return; }
    } else if (F.step === 5 && !F.atYasui && F.nobuU?.alive && !near(F.nobuU.pos, YASUI, 16)) {
      // 天神の杜へ退く道を外れないように、二秒ごとに行き先を言い直す
      const g = F.nobu;
      // 退く道で越前勢と組み合わない（無敵のまま斬り合って茶臼山の脇で九十秒止まり、主人公が杜で待たされた）
      // 11/13 クラウドさ（台帳 K029「攻撃できない敵がいる」）：退く信繁を追って斬っても刃が素通りしていた。主人公が十メートルの内に追い付いた時だけは討てる的に戻す（命は onWound で五割五分に戻り、杜までは討たれない）
      F.nobuU.noTarget = !near(P, F.nobuU.pos, 10); F.nobuU.target = null; F.nobuU.atk = null; F.nobuU.swing = null;
      // 本陣の旗本の脇を回る（まっすぐ天神へ向けると旗本の人垣と陣幕に馬ごと挟まれ、百四十秒止まった）。要は信繁の二十メートル先までしか出さない
      if (g && !(F.yT > rt.t)) {
        F.yT = rt.t + 1; g.routed = false; F.nobuU.fleeing = false;
        const N = F.nobuU.pos, west = N.x < HON.x;
        // 陣幕の内（幕は前が閉じ、口は後ろ）に斬り込んでいた時は、まず後ろの口から出る
        const inMaku = Math.abs(N.x - HON.x) < 9 && N.z > HON.z - 1 && N.z < HON.z + 13;
        const way = [[west ? -72 : -22, HON.z - 4], [west ? -64 : -30, 80], [-46, 40], [-46, 0], [-68, -26], [YASUI.x, YASUI.z]];
        if (inMaku) way.unshift([HON.x, HON.z + 17], [west ? -60 : -20, HON.z + 17]);
        const w = inMaku ? (Math.abs(N.x - HON.x) < 3 ? way[0] : [HON.x, N.z + 4]) : (way.find((q) => q[1] < N.z - 6) || way[way.length - 1]);
        g.order = 'move'; g.dest = { x: w[0], z: w[1] };
        if (!g.anchor || Math.hypot(g.anchor.x - N.x, g.anchor.z - N.z) > 20) g.anchor = { x: N.x, z: N.z };
        // 人垣に挟まって三秒で六メートルも進まない時は、人の間をすり抜ける（足りない分の半ばを行き先へ）
        const last = F.yLast || (F.yLast = { x: N.x, z: N.z, t: rt.t });
        if (rt.t - last.t >= 3) {
          const moved = Math.hypot(N.x - last.x, N.z - last.z);
          if (moved < 6) { const dx = w[0] - N.x, dz = w[1] - N.z, d = Math.hypot(dx, dz) || 1, k = Math.min(d, (6 - moved) * 0.5); N.x += dx / d * k; N.z += dz / d * k; }
          last.x = N.x; last.z = N.z; last.t = rt.t;
        }
        // それでも遅れる時（退きから四十五秒で杜の六十メートルの外）は、主人公から見えない所で天神への道の口（四天王寺の西）へ移し、そこから杜へ駆けさせる
        const R0 = { x: -46 * WD, z: 0 };
        if (rt.t - F.tS > 45 && !near(N, YASUI, 60) && !near(P, N, 35) && !near(P, R0, 35) && !F.nWarp) {
          F.nWarp = true; F.nobuU.warpedOnce = true; N.x = R0.x; N.z = R0.z; F.nobuU.target = null; F.nobuU.atk = null; F.nobuU.swing = null;
          g.anchor = { x: R0.x, z: R0.z }; g.order = 'move'; g.dest = { x: -68 * WD, z: -26 * WD }; last.x = N.x; last.z = N.z; last.t = rt.t;
        }
      }
    } else if (F.step === 5 && !F.atYasui && F.nobuU?.alive) {
      // 天神の杜に着いた信繁は、疲れ果てて腰を下ろす（ここで討てる）
      F.atYasui = true; F.tY = rt.t; F.nobuU.noTarget = false;
      // 杜の前で踏み止まる（着いた後に追手を追って杜から離れ、天王寺口の側で討たれた）
      if (F.nobu) { hold(F.nobu, YASUI.x, YASUI.z); F.nobu.stay = true; F.nobu.aggro = 2; F.nobu.seekRange = 2.5; }   // 寄った者だけと斬り合う（近習と斬り合う主人公を追って杜から北へ六十メートル離れた）
      // 疲れ果てて足が止まる（斬り合いで主人公を追って杜から離れ、外で討たれた）
      F.nobuU.speed = 0.15; F.nobuU.run = 0.2;
      // 馬を下り、馬は杜の脇の木に繋ぐ（史実：疲れ果てて杜で休んでいた所を討たれた）。
      //   馬上のままでは騎馬の持ち場の動きで杜から北へ百五十メートル流れ、本陣の前まで戻った（11/8 通し）
      const NU = F.nobuU, NH = NU.horse;
      if (NU.mounted && rt.army.setMounted) {
        rt.army.setMounted(NU, false);
        if (NH) { NH.position.set(YASUI.x - 3.5, rt.world.heightAt ? rt.world.heightAt(YASUI.x - 3.5, YASUI.z - 2) : NU.pos.y, YASUI.z - 2); NH.rotation.set(0, 0.6, 0); rt.scene.add(NH); NU.horse = null; tetherHorse(rt.army, NH, YASUI.x - 3.5, YASUI.z - 2, 0.6, 1, '真田の馬'); }   // 繋いだ馬は乗れる（11/9 kaito 13）
      }
      if (alive(F.echizen)) { F.echizen.stay = false; F.echizen.order = 'move'; F.echizen.dest = { x: YASUI.x + 6, z: YASUI.z + 12 }; F.echizen.onArrive = (q) => { q.onArrive = null; hold(q, YASUI.x + 6, YASUI.z + 12); q.aggro = 14; }; }
      F.yasuiReached = near(P, YASUI, 20);
      F.nobuU.invuln = !F.yasuiReached; F.nobuU.hp = Math.min(F.nobuU.hp, F.nobuU.maxHp * 0.25);   // 疲れ果てている（史実）
      rt.say('真田信繁', '……もはやこれまで。わしの首を手柄にされよ', 3.4);
    }
  },
};

k15_tennoji_okayama.force = (rt) => ({ a: Math.round(150000 - (rt.flags.ak || 0) * 40), a0: 150000, b: Math.max(0, 55000 - (rt.flags.ek || 0) * 60), b0: 55000 });
// 始まりの札の日付は一行に収める（「初夏・」で切れて「昼」が次の行に落ちた。五4・critic60）
k15_tennoji_okayama.date = (rt) => (rt.flags.burned ? '慶長二十年（1615）五月七日　夕　摂津 天王寺口' : '慶長二十年（1615）五月七日　正午　摂津 天王寺口');
// 11/17 クラウド（持ち主）：hold の組が一点に重なったら渦に散らす共通の仕組み（depth_reserve.js holdUnstack）をこの戦にも掛ける（511秒 将軍の旗本7人が (26,118) に重なった・連絡帳 11/19 12:30）
k15_tennoji_okayama.holdUnstack = true;
// 11/18 クラウド（持ち主・14:50 の回）：act bot 276秒 浅野長重の備7人が attack のまま (-57,25) に5組重なり『散らし 無』★★ → 斬り合いの無い attack の組も同じ渦で散らす（小谷・信貴山・比叡山と同じ）
k15_tennoji_okayama.stackAllAttack = true;
k15_tennoji_okayama.history = '慶長二十年（1615）五月七日、大坂夏の陣の最後の野戦。徳川方はおよそ十五万で、天王寺口を家康、岡山口を秀忠が受け持った。豊臣方はおよそ五万五千が城の南に打って出た。天王寺口では四天王寺の南門の前に陣した毛利勝永（木村・後藤の残兵を合わせおよそ六千五百）が本多忠朝・小笠原秀政の先手を破り、忠朝は討死した。茶臼山に陣した真田信繁（およそ三千五百）は、正面の松平忠直の越前勢（およそ一万五千）が城へ向かって真田の陣を抜けると、入れ違いに家康の本陣（旗本およそ一万五千）を目がけて突き掛かり、本陣は崩れて馬印が倒れ、家康も一時退いたと伝わる。やがて引き返した松平忠直の越前勢らに横から押され、疲れ果てた真田隊は崩れ、信繁は安居の天神の辺り（生玉と勝鬘の間の高台とも）で越前の西尾宗次に討たれた。勝永は城へ退き、岡山口でも大野治房らが前田・井伊・藤堂の手に崩された。大坂城は火に包まれ、翌八日、秀頼と淀殿は山里曲輪で自害し、豊臣家は滅んだ。\n開戦の引き金は、毛利の寄騎が物見の本多勢を撃ったとも、本多勢が先に撃ったとも言い、時刻も十時・正午・十三時と記録が分かれる（ここは毛利から始まる説）。真田は「浅野長晟が寝返った」と偽りの噂を流して幕府方を揺らし、本陣へ二度とも三度とも突き掛かった。旗奉行は馬印を倒し、旗本には三里も逃げた者がいたと言う。小笠原秀政は深手を負って戦場を去り、のちに死んだ。子の忠脩は討死した。崩れた天王寺口は水野勝成が自ら一番槍で立て直し、明石全登は水野勢に突き掛かって姿を消した。\n四天王寺は、秀頼が建て直した五重塔ともども前の年の冬の陣で焼け、この日は焼け跡の礎石が並ぶだけだった（建て直しは元和の頃）。「真田日本一の兵」は、島津家の者が国元へ書き送った言葉として伝わる。\n茶臼山の後ろには前の日に戦った大和路勢と浅野長晟の手が控えていた。天王寺口の戦いの布陣は日本語版ウィキペディア「天王寺・岡山の戦い」と史跡の解説を手本に、地形は国土地理院の標高（上町台地）によった。';
k15_tennoji_okayama.nameFamous = ['松平忠直'];   // 11/14 クラウドち（K287）：真上の布陣図で名札の枠（16）に忠直が入らなかった＝名の先取り
k15_tennoji_okayama.bushou = [{ name: '真田信繁', g: /信繁/ }, { name: '毛利勝永', g: /勝永/ }, { name: '徳川家康', g: /家康/ }];

// bot の頭：近い敵を突き、段の行き先へ
// 11/15 クラウド K278：段7（茶臼山へ上る）で、命が満ちているのに共通の退き（囲まれ・孤立で味方の列へ戻る survive）が本陣の辺りで働き続け、頂へ向かえず240秒を使い切った（足跡の印 S が段7の大半）。
//   段7は頂の14mより外・命が四割より上の間は、共通の退きを止めて頂へ急ぐ（深手は下の退き場の決まりのまま）
k15_tennoji_okayama.botEvacuating = (b) => { const F = b.flags, u = b.player?.u; return F.step === 7 && !F.ending && !!u && u.hp > u.maxHp * 0.4 && !near(u.pos, TOP, 14); };
// 12/12 19:00 UTC クラウド k15持ち主（17:25 の［未］：茶臼山の後の逆寄せの波が九十五m 先の出所から寄り、茶臼山の周りの味方の備と 30〜80m で斬り合って削られ、
//   六波で本人の討ち取り 0〜3＝「斬り合う相手が少なくて退屈」）：波の出所を本人から四十二〜六十m の、本人との間に味方の兵が一番少ない向き（見えない所を先に）に置き、
//   波の寄せる先を三秒ごとに本人の所へ付け直し、本人の三十m 内の波の兵は本人に掛かる者が四人になるまで本人を相手に取る（敵の数・強さは同じ）。?k15wp=0 で前
const K15WP_OFF = /[?&]k15wp=0\b/.test(globalThis.location?.search || '');
const K1224AN_OFF = /[?&]k1224an=0\b/.test(globalThis.location?.search || '');
if (!K15WP_OFF) {
  k15_tennoji_okayama.k780WavePlace = (rt, P) => {
    const tm = rt.player?.u?.team, lim = Math.min(rt.def?.moveLim || 1e9, (rt.world?.half || 1e9) - 4) - 6, W0 = rt.world, wk = W0?.walkable ? (x, z) => W0.walkable(x, z) : null;
    const al = [];
    for (const u of rt.army.units) { if (!u.alive || u.gone || u.team !== tm || u.isPlayer || u.isStruct) continue; const dx = u.pos.x - P.x, dz = u.pos.z - P.z; if (dx * dx + dz * dz < 8100) al.push(u.pos); }
    let best = null, bs = 1e9;
    for (const k of [60, 50, 42]) for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8, q = { x: P.x + Math.cos(a) * k, z: P.z + Math.sin(a) * k };
      if (Math.abs(q.x) > lim || Math.abs(q.z) > lim || wk?.(q.x, q.z) === false) continue;
      let ok = true; for (let j = 1; j < 10 && ok; j++) if (wk?.(q.x + (P.x - q.x) * j / 10, q.z + (P.z - q.z) * j / 10) === false) ok = false;
      if (!ok) continue;
      const vx = P.x - q.x, vz = P.z - q.z, L2 = vx * vx + vz * vz;
      let s = 0;
      for (const p of al) { const t = Math.max(0, Math.min(1, ((p.x - q.x) * vx + (p.z - q.z) * vz) / L2)); if (t > 0.85) continue; const ex = q.x + vx * t - p.x, ez = q.z + vz * t - p.z; if (ex * ex + ez * ez < 196) s++; }
      try { if (rt.camera && seenSpot(rt, q.x, q.z)) s += 6; } catch (e) { /* 見えるかが分からない時は数えない */ }
      s += (60 - k) * 0.05;
      if (s < bs) { bs = s; best = q; }
    }
    return best;
  };
  k15_tennoji_okayama.k780WaveTick = (rt, W, dt) => {
    if (!W?.g || W.g.routed) return;
    if (!W.g.defMultNpc) W.g.defMultNpc = 2.5;   // 本人でない兵の刃にだけ二倍半固く（有岡・忍城と同じ共通の口。本人の刃と数・寄せは同じ）
    W.k15T = (W.k15T || 0) - (dt || 0);
    if (W.k15T > 0) return;
    W.k15T = 3;
    const P = rt.player?.u, p = P?.pos;
    if (!p || !P.alive || P.noTarget) return;
    // 12/24 22時 クラウド k15持ち主（act bot --mobile 2248 の 617秒 ★★「隊が一点に重なって止まる」：取って返す新手の九人が重なり十組・行き先3m）：
    //   寄せる先を三秒ごとに本人の真上へ付け直すと、相手の無い兵が本人の一点へ寄り重なった → 寄せる先は本人から組の側へ五m 手前に置き、
    //   本人が四m より動いた時だけ付け直す（隊の並びを毎回崩さない・数・強さ・本人へ掛かる四人は同じ）。?k1224an=0 で前
    if (K1224AN_OFF) W.g.anchor = { x: p.x, z: p.z };
    else {
      const a0 = W.g.anchor, c = W.g.center?.(), cx = c ? c.x - p.x : 0, cz = c ? c.z - p.z : 0, cl = Math.hypot(cx, cz);
      const k = cl > 6 ? 5 / cl : 0, ax = p.x + cx * k, az = p.z + cz * k;
      if (!a0 || !W._an24 || Math.hypot(p.x - W._an24.x, p.z - W._an24.z) > 4) { W.g.anchor = { x: ax, z: az }; W._an24 = { x: p.x, z: p.z }; }
    }
    const us = W.g.units || [];
    let on = 0;
    for (const u of us) if (u.alive && !u.fleeing && u.target === P) on++;
    if (on >= 4) return;
    const cand = [];
    for (const u of us) { if (!u.alive || u.fleeing || u.downed || u.dying || u.target === P) continue; const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z); if (d < 30 && Math.abs(u.pos.y - p.y) < 4) cand.push([d, u]); }
    cand.sort((a, b) => a[0] - b[0]);
    for (const [, u] of cand) { if (on >= 4) break; u.target = P; u.atk = null; u.aiT = 0; on++; }
  };
}
// 12/26 09時 クラウド k15持ち主（act bot --mobile 0851-2 POSLOG：茶臼山の旗の後の逆寄せ 488〜728秒、本人の二十五m 内に敵0 のまま二百秒・討21→24、0834 の逆寄せの記録は波が百二十三m 先で『動0』）：
//   上の k780WavePlace が本人の四十二〜六十m の見えにくい所を選んでも、共通の隠し（spawn_hide.js）が端の陣から歩かせて百二十m 余り先に湧いていた。
//   信貴山と同じ共通の口 k780PlacePop で、選んだ所に組む（敵の数・強さ・選ぶ所は同じ・見える所は選ぶ時に避けている）。?k1226pp=0 で前
if (!K15WP_OFF && !/[?&]k1226pp=0\b/.test(globalThis.location?.search || '')) k15_tennoji_okayama.k780PlacePop = true;
// 12/26 09時（act bot 0859：逆寄せの初めの十三波が本物の兵の上限〔K1270〕で一〜三人しか立たず、四秒ごとに尽きて五十秒なにも来なかった）→ 諏訪原と同じ共通の口 k780CapKeep で波を十四人までは削らない（携帯 250 の内・敵の強さは同じ）。?k1226ck=0 で前
if (!/[?&]k1226ck=0\b/.test(globalThis.location?.search || '')) k15_tennoji_okayama.k780CapKeep = 14;
const K1220WE_OFF = /[?&]k1220we=0\b/.test(globalThis.location?.search || '');
const K1223OK_OFF = /[?&]k1223ok=0\b/.test(globalThis.location?.search || '');
const K1226OB_OFF = /[?&]k1226ob=0\b/.test(globalThis.location?.search || '');
const K1225MC_OFF = /[?&]k1225mc=0\b/.test(globalThis.location?.search || '');   // 12/25 21時 クラウド k15持ち主：伝令の間に横切る後詰を追わない（下の botBrain）の前   // 12/23 クラウド k15持ち主：岡山口が済んだ後の bot の行き先（下の botBrain）の前
const K1223NT_OFF = /[?&]k1223nt=0\b/.test(globalThis.location?.search || '');   // 12/23 19時 クラウド k15持ち主：赤備えの受ける味方の刃（npcTakeMult）と茶臼山へ戻す前
const K1223SD_OFF = /[?&]k1223sd=0\b/.test(globalThis.location?.search || '');   // 12/23 クラウド k15持ち主：茶臼山を出る前の赤備えの命の底（update）の前
// 12/24 23時 クラウド k15持ち主（act bot 2319 描かず・POSLOG：段2 の伝令の初め 150〜190秒、命百のまま真田信繁の旗本の一騎に寄られただけで
//   共通の退き（playbot.js の『孤立』）に入り、東の味方へ百十m 走って気力4 まで使い、印（大御所の本陣）と逆へ四十秒流れた）→ 命が七割五分より上で、
//   九m 内の敵が二人までで将が居ない間は退かずに受ける（人も無傷で一騎から百m は逃げない）。?k1224dl=0 で前
const K1224DL_OFF = /[?&]k1224dl=0\b/.test(globalThis.location?.search || '');
// 12/26 10:50 UTC クラウド k15持ち主（act bot --mobile 1038-2・1038-3：段4 で『真田信繁の旗本』の将一人に追われると、将が九m 内に居るだけで受けて立たず、
//   共通の退き（survive）で命百のまま東へ百五十〜二百七十m 走り続け、段2〜4 の討0＝★退屈）：命九割より上で、九m 内の将が一人だけ（他の兵二人まで）なら受けて立つ。bot の頭だけ・?k1226bd=0 で前
const K1226BD_OFF = /[?&]k1226bd=0\b/.test(globalThis.location?.search || '');
k15_tennoji_okayama.botDuel = (b) => {
  if (K1224DL_OFF) return false;
  const F = b.flags, u = b.player?.u; let nb = 0;
  if (!u || !u.alive || F.ending || F.step === 7 || u.mobbed || u.hp < u.maxHp * 0.75) return false;
  let n = 0; for (const o of b.army.units) if (o.alive && o.team !== u.team && !o.fleeing && !o.isStruct && Math.abs(o.pos.x - u.pos.x) < 9 && Math.abs(o.pos.z - u.pos.z) < 9) { if (o.type === 'busho' && (K1226BD_OFF || u.hp < u.maxHp * 0.9 || nb++) || o.type !== 'busho' && ++n > 2) return false; }
  return true;
};
// 12/26 12時 クラウド k15持ち主（act bot --mobile 1226 POSLOG：段4「真田の二の突撃を止める」253〜480秒、命百・気力百・退き〔避〕無しのまま、
//   討てない真田信繁（invuln）一騎に六m で付かれて東へ (3,111)→(195,136) と百九十m 歩き続け、段4 が二百五十四秒・討0。
//   根＝戦の頭（botBrain）は本陣から四十六m より遠いと「まず本陣の前へ戻る」を出すが、後の act の癖（playbot.js HABIT.act の c.fall）が
//   囲まれた時に立てた退きを、組（squad）が遠いままだと解かず、八m 内に敵が一人でも居る間は敵を向いて後ろへ歩かせ続けていた）
//   → 本陣の前を守る二つの段（F.step 2・3）で、本人が本陣から七十m より遠く、命が七割五分より上で共通の退き〔避〕でない間は、
//   最後の一言（def.botSteer）で本陣の前（伝令の間は伝令の印）へ向き直って駆ける（bot の頭だけ・敵の数と強さは同じ）。?k1226st=0 で前
const K1226ST_OFF = /[?&]k1226st=0\b/.test(globalThis.location?.search || '');
k15_tennoji_okayama.botSteer = (b, inp) => {
  if (K1226ST_OFF) return;
  const F = b.flags, p = b.player, u = p?.u;
  if (!u || !u.alive || F.ending || (F.step !== 2 && F.step !== 3) || p.catching || b.botSurviving || b.botSurviveUntil > b.t || u.hp < u.maxHp * 0.75) return;
  if (Math.hypot(u.pos.x - HON.x, u.pos.z - HON.z) < 70) return;
  const q = F.step === 2 && F.k15e && !F.k15e.done && F.k15e.msg ? F.k15e.msg : HONF;
  p.yaw = Math.atan2(q.x - u.pos.x, q.z - u.pos.z); inp.axis = null;
  for (const k of ['KeyS', 'KeyA', 'KeyD', 'KeyE']) inp.k.delete(k);
  inp.k.add('KeyW'); inp.leftPressed = false; inp.chargeHold = false; inp.runHeld = p.sta > p.maxSta * 0.35;
};
k15_tennoji_okayama.botDuringEnding =(b) => !!(b._k780j && !b._k780j.done && b._k780j.wave);   // 12/12：逆寄せの波の間は締めでも下の頭を回す（playbot.js は締めの間 botBrain を呼ばない）
k15_tennoji_okayama.botBrain = (b, inp, { goTo, patientStrike, strikeTarget }) => {
  inp.quickCmd = null;
  const F = b.flags, p = b.player, u = p.u;
  // 12/12 クラウド k15持ち主（act bot 0422・0431 四本：茶臼山に旗を立てた後の逆寄せ（k780_jikan.js）の波が本人の五m まで来ても、
  //   締め（F.ending）に入った bot の頭は何もせず、波六つで討ち取り 0〜3＝「斬り合う相手が少なくて退屈」の元）→ 逆寄せの波の間だけ、四十m 内の敵へ寄って突く（人の遊び方と同じ）
  // 12/20 05時 クラウド k15持ち主（act bot 0447 描かず・POSLOG：逆寄せの五波 542〜787秒の間、F.ending は立たず（phase 'end' だけ）上の口が働かず、
  //   段7 の頭が茶臼山の頂に立ち尽くし、二十五m 内に新手十七人が寄っても止まって討1＝「十三分で三人・退屈」）→ 波の間は ending を待たずに寄って突く。?k1220we=0 で前
  if (u.alive && (F.ending || !K1220WE_OFF) && b._k780j && !b._k780j.done && b._k780j.wave) {
    inp.leftPressed = false; inp.k.delete('KeyW');
    const e = b.army.nearestEnemy(u, 40, (o) => !o.fleeing && !o.isStruct && !o.noTarget && !o.invuln && o.type !== 'dummy');
    if (e) { const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z); if (d > 2.6) goTo(p, inp, e.pos.x, e.pos.z, 2); else { p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z); if (patientStrike) patientStrike(p, inp, e, d); else if (Math.random() < 0.5) inp.leftPressed = true; } }
    return;
  }
  if (!u.alive || F.ending) return;
  inp.leftPressed = false;
  inp.k.delete('KeyW');
  // 12/12 クラウド k15持ち主（act bot 0415・0431：段4 に本多の先手の前の柵（z＝FRONT.z−16）の北 (-32,24)・(-39,24) から本陣の前へ真っすぐ歩き、柵に当たって二十秒進めず★★）：
  //   行き先への真っすぐな線が立っている柵を越える時は、柵の近い口（切れ目・倒れた区画）を先に通る（人の遊び方と同じ。柵は兵の fenceSlide と同じ見方）
  { const fs = F.jinchi && F.jinchi.fences, LZ = FRONT.z - 16, go0 = goTo;
    if (fs && fs.length) goTo = (pp, ii, x, z, r) => {
      const P0 = pp.u.pos;
      if ((P0.z - LZ) * (z - LZ) < 0 && Math.abs(P0.z - LZ) < 30) {
        const cx = P0.x + (x - P0.x) * (LZ - P0.z) / (z - P0.z), live = [];
        for (const f of fs) if (f && f.alive && !f.opened && f.seg) live.push([Math.min(f.seg[0], f.seg[2]) - 0.9, Math.max(f.seg[0], f.seg[2]) + 0.9]);
        const cov = (q) => live.some((g) => q > g[0] && q < g[1]);
        if (cov(cx)) { let ex = null, bd = 1e9; for (const g of live) for (const q of [g[0] - 0.6, g[1] + 0.6]) if (!cov(q)) { const d = Math.abs(q - P0.x) + Math.abs(q - x) * 0.3; if (d < bd) { bd = d; ex = q; } }
          if (ex != null) { const sg = Math.sign(z - LZ); return go0(pp, ii, ex, Math.abs(P0.x - ex) > 1.2 ? LZ - sg * 2 : LZ + sg * 3, 0.8); } }
      }
      return go0(pp, ii, x, z, r);
    }; }
  // 11/13 K278（act bot が (−70,79) で段4〜7 の 500 秒動かなかった：味方の備の人垣に押し返され続けた）：二十秒で 3m しか動けず戦ってもいなければ、横へ十五m ずれて六秒歩いてから目当てへ戻る
  { const S = F._bs || (F._bs = { t: b.t, x: u.pos.x, z: u.pos.z, until: 0, wx: 0, wz: 0, n: 0 });
    if (b.t < S.until) { goTo(p, inp, S.wx, S.wz, 2); return; }
    if (b.t - S.t >= 20) {
      const moved = Math.hypot(u.pos.x - S.x, u.pos.z - S.z);
      // 11/14 MB一 K278：段6（殿を追う）でも (-90,-39) で四十秒突き続け家康が討たれた（1077秒）。段6と、段7で頂から30m より遠いのに 20秒 3m も動けず突き続ける（(-92,128) で 40秒以上・act bot 1260秒切れ）時は、戦っていても横へずれて頂へ戻る
      if (moved < 3 && F.step >= 2 && !u.hit && (!(u.atk || (u.swing && !u.swing.done)) || (F.step === 6 || (F.step === 7 && !near(u.pos, TOP, 30))))) { S.n++; const sgn = S.n % 2 ? 1 : -1; S.wx = u.pos.x + sgn * 16; S.wz = u.pos.z - 6; S.until = b.t + 6; }
      S.t = b.t; S.x = u.pos.x; S.z = u.pos.z;
    } }
  // 岡山口の陣幕（将軍の本陣）の内に入ったまま天王寺口へ戻れず、②〜④の間ずっと止まった（11/8 通し）→ 後ろの口から出る
  if (F.step !== 'oka' && F.step >= 2 && Math.abs(u.pos.x - 80) < 8.5 && u.pos.z > 83 * WD && u.pos.z < 98 * WD) { goTo(p, inp, 80, 101, 1); return; }
  // 命が四割を切ったら、味方の後ろの退き場まで下がって息を整え（八秒当たらずにいると戻る）、八割五分で戻る（人の遊び方と同じ）
  const R = b._k15 || (b._k15 = { rest: false });
  // 囲まれた時（十メートルの内に敵が五人より多い）は早めに退く
  let mob = 0; if (!R.rest) for (const o of b.army.units) if (o.alive && o.team !== u.team && !o.fleeing && Math.abs(o.pos.x - u.pos.x) < 9 && Math.abs(o.pos.z - u.pos.z) < 9 && ++mob > 7) break;
  // 11/14 MB一 K278（三回目が茶臼山の旗立てで時間切れ）：段7は頂（-106,4）に四秒立てば旗が立つ。頂の残兵・寄せ手に囲まれる度に（命が満ちていても）退き場へ往復し、段7の限り 240 秒を使い切った（段6から測ると 233 秒）＝段7は命が半分を切るまで退かない
  if (!R.rest && (F.step === 7 ? u.hp < u.maxHp * 0.5 : (u.hp < u.maxHp * 0.65 || (mob > 5 && u.hp < u.maxHp * 0.8) || mob > 7))) { R.rest = true; R.mobRest = u.hp >= u.maxHp * 0.8 ? { x: u.pos.x, z: u.pos.z + 12 } : null; }
  // 11/21 クラウド持ち主（K582 の関所・act bot 435秒の倒れ）：真田の赤備えの武将の一太刀60を二度（390秒 命100→・435秒 65→）受けて倒れた。人は傷を負ったら名のある武将の前から退く
  //   → 命が八割を切って敵の武将が八m 内に居れば、段7（頂へ急ぐ）でも退き場へ下がる（敵は弱めない）
  if (!R.rest && u.hp < u.maxHp * 0.8 && b.army.nearestEnemy(u, 8, (o) => o.type === 'busho' && !o.fleeing)) { R.rest = true; R.mobRest = null; }
  // 11/21 17:05 クラウド持ち主（K564 の枝の act bot 6本で倒れ2・380秒 真田の赤備えの騎馬の一撃60）：人は傷を負ったら寄せる騎馬の前からも退く
  //   → 命が七割を切って敵の騎馬（cavalry・馬上）が十m 内に居れば退き場へ下がる（敵は弱めない・段7の頂は半分の決まりのまま）
  if (!R.rest && F.step !== 7 && u.hp < u.maxHp * 0.7 && b.army.nearestEnemy(u, 10, (o) => (o.type === 'cavalry' || o.mounted) && !o.fleeing)) { R.rest = true; R.mobRest = null; }
  // 11/21 クラウド持ち主（act bot「9分で2人」・描かずの足跡：段1〜岡山口で本人の二十m 内に敵 9〜26・五m 内に味方 15〜58 なのに討ち取り 2）：
  //   命が八割より上で、囲みだけで退いた時は、退き場（四十m 後ろ）まで戻らず、その場の十二m 後ろ（味方の列の内）で息を継ぎ、寄られた敵が四人以下になれば戻る
  if (R.rest && R.mobRest) {
    let m2 = 0; for (const o of b.army.units) if (o.alive && o.team !== u.team && !o.fleeing && Math.abs(o.pos.x - u.pos.x) < 9 && Math.abs(o.pos.z - u.pos.z) < 9 && ++m2 > 4) break;
    if (u.hp < u.maxHp * 0.65) R.mobRest = null;
    else if (m2 <= 4 || Math.hypot(u.pos.x - R.mobRest.x, u.pos.z - R.mobRest.z) < 2) { R.rest = false; R.restT = 0; R.mobRest = null; }
    else { goTo(p, inp, R.mobRest.x, R.mobRest.z, 1.5); return; }
  }   // 八人より多く寄られたら、命があっても輪の外へ（段7以外）
  if (R.rest && ((u.hp > u.maxHp * (F.step === 7 ? 0.75 : 0.8) && (F.step === 7 || !b.army.nearestEnemy(u, 6, (o) => !o.fleeing))) || ((R.restT = (R.restT || 0) + 1) > 1200 && u.hp > u.maxHp * 0.5 && !b.army.nearestEnemy(u, 15, (o) => !o.fleeing)))) { R.rest = false; R.restT = 0; }   // 傷の浅いうちは追手が居る間は戻らない
  if (R.rest) {
    const back = F.step === 'oka' ? { x: 90 * WD, z: 120 * WD } : F.step <= 1 ? { x: FRONT.x + 6, z: FRONT.z + 44 } : F.step >= 5 ? { x: YASUI.x + 40, z: YASUI.z + 50 } : { x: HON.x + 44, z: HON.z - 28 };   // 本陣の東の前（真田は北西から家康を目がけるので、東の脇は空く）
    // 陣幕の内に居たら、まず後ろの口から出る（幕の前は閉じている）
    const mx = u.pos.x - HON.x, mz = u.pos.z - HON.z;
    if (Math.abs(mx) < 9 && mz > -1 && mz < 13) { goTo(p, inp, HON.x, HON.z + 17, 1.5); return; }
    // 後ろの口から出た所で退き場（幕の南）へまっすぐ向けると、また口から幕の内へ入り前の布に当たって、内と口を行き来して百八十秒止まった（11/13 act bot・段6）→ 幕の西の脇を回る
    if (Math.abs(mx) < 12 && mz >= 13 && mz < 22 && back.z < HON.z) { goTo(p, inp, HON.x - 18, HON.z + 14, 1.5); return; }
    // 11/21 17:25 クラウド持ち主（act bot 422秒の倒れ：退く途中 (-64,71) で十二秒ほぼ動けず、真田の馬廻の侍の一撃60）：退く道の五m 内に敵の侍・騎馬・武将が居れば、まずその者から真っすぐ離れる
    const hv = b.army.nearestEnemy(u, 5, (o) => !o.fleeing && (o.type === 'samurai' || o.type === 'cavalry' || o.type === 'busho' || o.mounted));
    // 11/21 23:00 クラウド持ち主（act bot 383秒の倒れ：段4 で (-43,117) から真田の馬廻の騎馬に背を向け、真っすぐ離れ続けて退き場 (4,137) と逆の敵の側 (-88,65) へ二十秒流れ、命40→0）
    //   → 離れる向きに退き場への向きを足す（敵から離れつつ味方の側へ寄る）
    if (hv) { const ax = u.pos.x - hv.pos.x, az = u.pos.z - hv.pos.z, al = Math.hypot(ax, az) || 1, bx = back.x - u.pos.x, bz = back.z - u.pos.z, bl = Math.hypot(bx, bz) || 1; let dx = ax / al + bx / bl, dz = az / al + bz / bl; const dl = Math.hypot(dx, dz); if (dl < 0.3) { dx = -az / al; dz = ax / al; if (dx * bx + dz * bz < 0) { dx = -dx; dz = -dz; } } else { dx /= dl; dz /= dl; } goTo(p, inp, u.pos.x + dx * 8, u.pos.z + dz * 8, 1); return; }
    goTo(p, inp, back.x, back.z, 2); return;
  }
  // 受けてから突く（打ち込んで来る者を先に受ける。共通の bot の手。槍の一突きで命の半ばを失うので、打ち合いにしない）
  const hit = (e, r = 2.6) => {
    const a = strikeTarget ? strikeTarget(b, 4) : null, t = a && a !== e && Math.hypot(a.pos.x - u.pos.x, a.pos.z - u.pos.z) < 3.5 ? a : e;
    const d = Math.hypot(t.pos.x - u.pos.x, t.pos.z - u.pos.z);
    if (d > r) { goTo(p, inp, t.pos.x, t.pos.z, 2); return; }
    p.yaw = Math.atan2(t.pos.x - u.pos.x, t.pos.z - u.pos.z);
    if (patientStrike) patientStrike(p, inp, t, d); else if (Math.random() < 0.5) inp.leftPressed = true;
  };
  // 0.7 麓の畦：近い物見を払い、畦で見届けてから本多の陣へ
  if (F.step === 0.7) { const e0 = b.army.nearestEnemy(u, 6, (o) => !o.fleeing && !o.invuln); if (e0) { hit(e0); return; } goTo(p, inp, DEST[0.7](b).x, DEST[0.7](b).z, 2); return; }
  // ⑤からは陣幕の内に入り込んでいたら、後ろの口から西へ出てから行き先へ（幕の前へまっすぐ歩いて幕に当たり、⑤の間ずっと本陣の内に留まった・11/8 通し）
  //   幕の外（西の際 x -49）まで内と見なすと、後ろの口へ向かって幕の西の壁に当たり、茶臼山へ行けず百八十秒止まった（11/11 act bot (-49,138)）→ 幕の布の内（x -48〜-32）だけ
  if (F.step >= 5 && Math.abs(u.pos.x - HON.x) < 8 && u.pos.z > HON.z - 2 && u.pos.z < HON.z + 16) { goTo(p, inp, u.pos.z > HON.z + 13 ? HON.x - 18 : HON.x, HON.z + 17, 1.5); return; }
  // ⑥ 茶臼山の丘の上：残兵を退けて頂へ
  // 11/15 クラウド K278：殿を追って台地の西の低い所（x −160〜−217）へ降り、段7で頂へ上れず240秒回った→殿は x −125 より西へは追わず、西に出ていたら安居の天神の道から台地へ戻る
  if ((F.step === 6 || F.step === 7) && u.pos.x < -125 * WD) { goTo(p, inp, YASUI.x + 6, YASUI.z + 10, 4); return; }
  if (F.step === 6) { const e6 = b.army.nearestEnemy(u, 14, (o) => !o.fleeing && !o.invuln && o.pos.x > -125 * WD); if (e6) { hit(e6); return; } const c6 = alive(F.shin) ? centerOf(F.shin)() : null; if (c6 && c6.x > -125 * WD) { goTo(p, inp, c6.x, c6.z, 3); return; } goTo(p, inp, SHINGARI.x, SHINGARI.z + 8, 3); return; }   // 北へ退く殿を追う（行き先に立ったまま、三十八メートル先の殿を三分見ていた・11/8 通し）
  // ⑦ 殿を追って四天王寺の北に出ていたら、焼け跡と寺の森（茶臼山へまっすぐの線の上）を避け、東から回って南の道へ出てから頂へ（森の木に挟まって百秒止まった・11/9 通し）
  // 11/15 クラウド K278（act bot 四回中三回が段7で時間切れ）：①先手の前の柵（z24・x−86〜−52、中ほど x−75〜−69 と東の端 x−52〜−40 が口）の南から頂へまっすぐ押して (−69,24) の柵の角で百秒回った→柵の南に居たら近い口を抜けて北へ
  //   ②頂の東 (−72,9) で詰まりの横ずれが z<−8 に出ると、下の「北から東へ回る」決まりが (−24,−4) へ引き戻し、四天王寺の森で時間切れ→北の回り道は z<−24 の時だけにし、行き先は西の (−88,−40)（森の西の外）
  //   ③頂の東（x>−84・z<6）からは、まず丘の東の麓 (−88,0) へ出てから頂へ（森と池の間を抜ける）
  if (F.step === 7 && u.pos.z > 24.3 * WD && u.pos.z < 34 * WD && u.pos.x > -88 * WD && u.pos.x < -48 * WD) { if (u.pos.x > -60 * WD) goTo(p, inp, -46, 18, 1.5); else goTo(p, inp, -72, 18, 1.5); return; }
  if (F.step === 7 && u.pos.z < -24 * WD && u.pos.x > -84 * WD) { goTo(p, inp, -88, -40, 3); return; }
  if (F.step === 7 && u.pos.z < 6 && u.pos.x > -84 * WD && !near(u.pos, TOP, 14)) { goTo(p, inp, -88, 0, 3); return; }
  // 11/21 クラウド持ち主（K582 の関所・act bot 475秒の倒れ）：本人は頂へ二十秒で着き、手勢と越前勢（四十秒）より先に一人で残兵八人に囲まれ、二秒ごとの一突き二十で百→零（(-96,14)・六秒）
  //   → 段7の初め四十五秒は、頂の二十四m 内・十四m 外で手勢が十四m 内に追い付くまで待つ（寄られた四m 内の敵だけ突く）。人も手勢を待って丘を上る
  if (F.step === 7 && alive(F.mine) && F.mine.center && b.t - (F.tS || 0) < 45 && near(u.pos, TOP, 24) && !near(u.pos, TOP, 14)) { const c = F.mine.center(); if (c && Math.hypot(c.x - u.pos.x, c.z - u.pos.z) > 14) { const e = b.army.nearestEnemy(u, 4, (o) => !o.fleeing && !o.invuln); if (e) hit(e); return; } }
  if (F.step === 7) { const g = F.last; if (alive(g) && near(u.pos, TOP, 14)) { let q = null, qd = 1e9; for (const x of g.units) if (x.alive && !x.fleeing) { const d = Math.hypot(x.pos.x - u.pos.x, x.pos.z - u.pos.z); if (d < qd) { qd = d; q = x; } } if (q && qd < (near(u.pos, TOP, 6) ? 3.5 : 8)) { hit(q); return; } } goTo(p, inp, TOP.x, TOP.z, 1.5); return; }   // 11/14 MB一 K278：頂（6m 内）に立ってからは 3.5m まで寄られた敵だけ突く＝敵を追って頂を離れると立ち時間 topT が戻り旗が立たず 144秒回り続けた
  // ② 大谷吉治の首を狙う（近ければ）
  if (F.step === 2 && F.otaniU?.alive && near(F.otaniU.pos, u.pos, 45)) { hit(F.otaniU); return; }
  // 天神の杜に着いた信繁を討つ（ほかの落ちる兵を追って杜を離れない）
  const N = F.nobuU;
  // 本陣の陣幕の内（幕は前が閉じ、口は後ろ）で止まったまま天神へ行けない時は、まず後ろの口から出て西へ回る（bot だけが幕に向かって百五十秒以上震えていた）
  // 11/13 K278（act bot が (−63,24) で 230 秒止まった）：茶臼山の麓の畦の柵（z=24・x −69〜−52）の南側から 安居の天神（北）へまっすぐ押して柵に当たり続けた→ 柵の西の端（x −76）を回ってから北へ
  if (F.step >= 5 && u.pos.z > 21 * WD && u.pos.z < 34 * WD && u.pos.x > -72 * WD && u.pos.x < -48 * WD) { goTo(p, inp, -78, 30, 2); return; }
  if (F.step >= 5 && u.pos.z <= 21 * WD && u.pos.z > 8 && u.pos.x < -66 * WD && u.pos.x > -84 * WD && !F._arcDone) { F._arcDone = true; }
  if (F.step === 5 && u.pos.x > -49 * WD && u.pos.x < -31 * WD && u.pos.z > 165.5 * WD && u.pos.z < 187 * WD) { goTo(p, inp, u.pos.z < 178 * WD ? HON.x : -62, 183, 2); return; }
  // 信繁は主人公が天神の二十メートル内へ来るまで討てない：杜を離れた信繁を追って野に出たまま、討てずに百五十秒以上並んでいた
  if (F.step === 5 && F.atYasui && !F.yasuiReached && N?.alive && !near(u.pos, YASUI, 16)) { goTo(p, inp, YASUI.x, YASUI.z, 2); return; }
  if (sanadaEnd.bot(b, inp, goTo)) return;
  if (F.step === 5 && F.atYasui && N?.alive) {
    const d = Math.hypot(N.pos.x - u.pos.x, N.pos.z - u.pos.z);
    if (d > 2.6) { goTo(p, inp, N.pos.x, N.pos.z, 2); return; }
    p.yaw = Math.atan2(N.pos.x - u.pos.x, N.pos.z - u.pos.z);
    if (Math.random() < 0.5) inp.leftPressed = true;
    return;
  }
  // 信繁の旗本（騎馬の馬廻）は④まで手を出さない（②で馬廻に突っ込み、十秒で討たれた）
  const e = b.army.nearestEnemy(u, 12, (o) => !o.noTarget && !o.isStruct && !o.fleeing && !o.invuln && o.type !== 'dummy' && (F.step === 4 || o.group !== F.nobu));
  // 二・三の段は本陣を守る：本陣から遠い敵は追わず、まず本陣の前へ戻る
  if (e && F.step >= 1 && !(F.step >= 2 && F.step <= 3 && !near(u.pos, HON, 46) && !(F.step === 2 && near(u.pos, DEST[2](b), 24)) && !(F.step === 3 && F.umaUp && near(u.pos, DEST[3](b), 24))) && !(F.step === 1 && !near(u.pos, FRONT, K1224D1_OFF ? 28 : 52)) && !(Math.abs(e.pos.x - HON.x) < 11 && e.pos.z > HON.z - 2 && e.pos.z < HON.z + 15)) {   // 陣幕の内の敵は旗本に任せる（幕の内で押し包まれた）   // ①は先手の持ち場から離れて敵の只中へ追わない
    hit(e, 2.4);
    return;
  }
  // 陣幕（前が閉じ、口は後ろ）の内に入った時は後ろの口から出て、幕の西を回る（信繁を追って幕の内に入り、出られず五分止まった）
  const at = (q, r = 3) => {
    const x = u.pos.x - HON.x, z = u.pos.z - HON.z;
    if (Math.abs(x) < 9 && z > -1 && z < 13 * WD && !(Math.abs(q.x - u.pos.x) < 8 && Math.abs(q.z - u.pos.z) < 8)) { goTo(p, inp, HON.x, HON.z + 17, 1.5); return; }
    if (Math.abs(x) < 14 && z >= 13 * WD && z < 21 * WD && q.z < HON.z) { goTo(p, inp, HON.x - 18, HON.z + 17, 2); return; }
    if (x > -14 * WD && x < 0 && z > -2 && z < 21 * WD && q.z < HON.z) { goTo(p, inp, HON.x - 18, HON.z - 4, 2); return; }
    goTo(p, inp, q.x, q.z, r);
  };
  // 12/23 クラウド k15持ち主（act bot 0228 描かず・POSLOG：岡山口が二百五秒に済んで印が「本陣の前」(-50,115) に移った後、段は 'oka' のまま
  //   （jibunGate が本人の着くのを待つ）、下の段ごとの口がどれも当たらず、本人は南西 (-87,-36) へ流れて百四十秒立ち尽くし段2 の討0）
  //   → 岡山口が済んだ後は、人と同じく印（本陣の前）へ向かい、道の十二m 内の敵は斬る。?k1223ok=0 で前
  if (F.step === 'oka' && !K1223OK_OFF) { if (e) { hit(e, 2.4); return; } at(DEST[2](b), 4); return; }
  if (F.step <= 1) { const g = K1224D1_OFF ? (F.s1 || []).find(alive) : nearS1(F); at(alive(g) && near(g.center(), FRONT, K1224D1_OFF ? 30 : 50) ? g.center() : FRONT, 4); return; }   // 先手の持ち場から離れた敵の群れを追って西の茶臼山の前まで流れた
  // 12/24 17時 クラウド k15持ち主（act bot 1729 描かず・POSLOG：段2 の初め、印は伝令の『大御所の本陣』(-46,153) なのに bot は本陣の前 (-58,112) に
  //   四十八秒立ち、敵0・本人の討0 のまま七十五秒の伝令が時切れで済んだ）→ 伝令が済むまでは人と同じく印へ走る。?k1224msg=0 で前
  // 12/25 21時 クラウド k15持ち主（act bot 2144 描かず・POSLOG：伝令の間 152〜213秒、四m 内を横切った毛利の新手（号令 move の後詰）を hit が追い、
  //   印（大御所の本陣 (-46,153)）と逆の東 (69,28) へ六十秒流れ、段の討1）→ 伝令の間は二・六m 内に来た敵だけ突き、離れて歩く者は追わず印へ走る。?k1225mc=0 で前
  if (F.step === 2 && F.k15e && !F.k15e.done && F.k15e.msg && !/[?&]k1224msg=0\b/.test(globalThis.location?.search || '')) { if (e && near(e.pos, u.pos, 4) && (K1225MC_OFF || Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) < 2.6 || e.target === u)) { hit(e, 2.4); return; } at(F.k15e.msg, 2); return; }
  if (F.step === 2) { const g = F.s2.find(alive); at(alive(g) && near(g.center(), HONF, 30) ? g.center() : DEST[2](b), 4); return; }   // 11/19 01:58 の持ち主：本陣の前（HONF）に立ち続け、敵が四十〜九十m で百十秒だれも来なかった→ 印（寄せる群れの手前）へ出て、印の二十四m 内では斬る
  // 本陣（HON）は陣幕の内。幕の前（HONF）で受ける（幕に向かって立ち止まっていた）
  if (F.step === 3) { if (!F.umaUp) { let c = 0; for (const o of b.army.units) if (o.alive && o.team !== u.team && !o.fleeing && Math.hypot(o.pos.x - F.uma.position.x, o.pos.z - F.uma.position.z) < 8) c++; at(c > 4 ? HONF : F.uma.position, 2); return; } /* 群がる真田の只中へ飛び込まず、寄せが薄れてから起こす */ const g = F.sanada2; at(alive(g) && near(g.center(), HON, 34) ? g.center() : DEST[3](b), 4); return; }
  // ④ 守りの残り（馬廻の散った者）へ寄る（信繁の傍に立ったまま、離れた三人が残って七十秒進まなかった）
  if (F.step === 4) { let q = null, qd = 1e9; for (const g of [F.nobu, F.nobu2]) if (g) for (const o of g.units) if (o.alive && !o.fleeing && o !== F.nobuU) { const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z); if (d < qd) { qd = d; q = o; } } if (q) { hit(q); return; } at(F.nobu.center(), 3); return; }
  // 12/24 18時 クラウド k15持ち主（act bot 1741 描かず・POSLOG：段7「毛利勝永の殿を打ち破る」393〜424秒、殿は二十m 先 (-85,17) に二十人いるのに
  //   bot は下の行の安居の天神 (-75,35) に立ち、続く鳥居（-96,17）・惣構えの口（-19,-8）の段も六十m 離れたまま討0）→ 殿の段は殿へ寄り、
  //   続きの段（b_depth）は既定の動き（印へ向かい四十m 内の敵を斬る）へ譲る。?k1224sh=0 で前
  if (F.step === 6 && !/[?&]k1224sh=0\b/.test(globalThis.location?.search || '')) { if (F.dp?.on && F.dp.cur) return false; if (alive(F.shin)) { at(F.shin.center(), 2); return; } }
  at(F.atYasui && F.nobuU?.alive ? F.nobuU.pos : YASUI, 2);
};

// 本人へ一組だけ向ける（伏見城の huntPlayer の写し。開けた野なので塀の見張りは無く、間合い二十四歩）
function huntPlayer(rt, F, dt) {
  if ((F._huntT = (F._huntT || 0) - dt) > 0) return;
  F._huntT = 0.5;
  const P = rt.player?.u;
  const on = P?.alive && P.hp >= P.maxHp * 0.65;
  const c = F._huntC || (F._huntC = { x: 0, y: 0, z: 0 });
  const ok = (g) => {
    if (!on || g.routed || !g.count || g.order !== 'attack' || g.team === P.team || g.units.some((u) => u.alive && u.type === 'busho')) return false;   // 将のいる組は向けない（真田の赤備えが本人を追い、武将の三太刀で272秒に倒れた・act bot）
    g.center(c);
    return Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 24;
  };
  let cur = F._hunter;
  if (cur && (cur.focus !== P || !ok(cur))) {
    if (cur.focus === P) { cur.focus = null; for (const u of cur.units) if (u.target === P) { u.target = null; u.aiT = 0; } }
    cur = F._hunter = null;
  }
  if (cur || !on) return;
  for (const g of rt.army.groups) if (!g.focus && !g.isPlayerSquad && ok(g)) { g.focus = P; F._hunter = g; return; }
}

// 倒す数（kaito 11/2 O）：段が進む判定と同じ数え方
// 討った数は戻さない（崩れて退いた兵が立ち直ると「討った 20／30」が 16 に戻った・11/8 夜の通し）。新手で数が増えた時だけ数え直す
// 11/13 K186 kaito 11/9「分母（何人中）が増えない・決めたら変えない」：段の初めに見せた分母 d を段の間は変えない。
//   新手で倒す数が増えた時は、討った割合（r0／r1）を d に掛けて見せる（段が進む時に d／d に届く）。見せる数は戻さない
KILLS.k15_tennoji_okayama = (rt) => {
  const F = rt.flags, r = killsRaw(rt);
  if (!r) return r;
  let M = F.kvM;
  if (!M || M.s !== F.step) M = F.kvM = { s: F.step, d: r[1], k: 0 };
  const k = r[0] >= r[1] ? M.d : Math.min(M.d - 1, Math.floor(r[0] * M.d / r[1]));
  M.k = Math.max(M.k, k); M.raw = r;   // 「あと一、二人」の判定（nearDone）は見せる数でなく本当の数で
  return [M.k, M.d];
};
const killsRaw = (rt) => {
  const F = rt.flags;
  if (F.ending) return null;
  if (F.step === 1) return cut(F.n1, sum(F.s1), F.n1 * 0.3);
  if (F.step === 2) return cut(F.n2, sum(F.s2), F.n2 * 0.45);   // 段の進みと同じ割（0.3 だと 34／36 まで討っても進まず、止まって見えた）
  if (F.step === 3) return cut(F.n3, sum(F.s3), F.n3 * 0.3);
  if (F.step === 4) return null;   // 11/15 K325：④は討つ数でなく30秒の食い止め
  if (F.step === 6) return cut(F.n6, sum(F.s6), F.n6 * 0.25);
  return null;
};
// 段の並び（右上の目標の一覧）。段の名は数と岡山口（'oka'）が混じるので、順の番号に直して比べる
const RANK = { 0: 0, 0.5: 0, 0.7: 0, 1: 0, oka: 1, 2: 2, 3: 3, 4: 4, 4.5: 5, 5: 5, 6: 6, 6.5: 6, 7: 7 };   // 11/13 物見の段を消した（kaito 4回「やめる」）
const atLeast = (k) => (rt) => (RANK[rt.flags.step] ?? 0) >= k;
STAGES.k15_tennoji_okayama = [['毛利勝永の先手を食い止める'], ['大野治房の兵を押し返す', atLeast(1)], ['赤備えを止め、大谷を討つ', atLeast(2)],
  ['真田の二の突撃を止める', atLeast(3)], ['信繁を本陣へ着かせず30秒食い止める', atLeast(4)], ['信繁を安居の天神へ退かせる', atLeast(5)], ['毛利勝永の殿を打ち破る', atLeast(6)], ['茶臼山の上に葵の旗を立てる', atLeast(7)]];

// 家康は歯朶具足（docs/kacchu_k15_tokugawa.md）
// kaito 12/11（kaito_play_1211.md 26・43「時代と家を考えて作る」・okashii_1000_tokugawa T253〜T256 史実）：この戦で討ち死にしていない将が「〇〇 討ち死に」と出ていた。
//   刃で倒れず手傷で退く（hist_survive.js の survives。数・強さは変えない）
k15_tennoji_okayama.survives = [...(k15_tennoji_okayama.survives || []), '秋田実季', '榊原康勝', '本多康紀', '片倉重長', '片倉重綱', '松平忠直', '前田利常', '井伊直孝', '酒井家次', '諏訪忠澄', '真田信吉', '片桐且元', '浅野長重', '松平忠輝', '松平康長', '本多正純', '徳川頼宣', '徳川義直', '内藤忠興', '保科正光', '水野勝成', '本多忠政', '西尾宗次', ...(K1219KI_OFF ? [] : ['毛利勝永'])];   // 12/19 クラウド k15持ち主：勝永が味方の傷の失血（units.js の bleed）で死んだ（act bot 0416）＝史実は城へ退く。survives で失血でも死なない
k15_tennoji_okayama.namedKacchu = K15_KACCHU;
// 支度の画面の布陣図の大将（敵は真田信繁。隊の並びの先頭の毛利勝永ではなく。11/9 kaito 朝の声）
k15_tennoji_okayama.introLords = ['徳川家康', '真田信繁'];
k15_tennoji_okayama.introYou = true;
// 開戦前の布陣図（docs/k15_fujinzu_ref_1109.md・docs/fujin/k15_tennoji_okayama.md）：北に大坂城、南に阿倍野。team 0＝徳川・1＝豊臣
k15_tennoji_okayama.introFujin = [
  { team: 1, name: '真田信繁', x: -106 * WD, z: 4 * WD, men: 3500 }, { team: 1, name: '毛利勝永', x: -46 * WD, z: -14 * WD, men: 6500 },
  { team: 1, name: '木村宗明', x: -84 * WD, z: -46 * WD, men: 1500 }, { team: 1, name: '大野治長', x: -30 * WD, z: -104 * WD, men: 13000 }, { team: 1, name: '大野治房', x: 100 * WD, z: -60 * WD, men: 10000 },
  { team: 0, name: '伊達政宗', x: -156 * WD, z: 54 * WD, men: 10000 }, { team: 0, name: '松平忠輝', x: -156 * WD, z: 112 * WD, men: 12000 },
  { team: 0, name: '本多忠朝', x: -46 * WD, z: 34 * WD, men: 3000 }, { team: 0, name: '浅野長重', x: -46 * WD, z: 76 * WD, men: 3000 }, { team: 0, name: '松平忠直', x: -98 * WD, z: 70 * WD, men: 15000 },
  { team: 0, name: '徳川家康', x: -40 * WD, z: 132 * WD, men: 15000 },
  { team: 0, name: '前田利常', x: 94 * WD, z: 40 * WD, men: 15000 }, { team: 0, name: '藤堂高虎', x: 142 * WD, z: 54 * WD, men: 5000 }, { team: 0, name: '細川忠興', x: 116 * WD, z: 80 * WD, men: 2000 },
  { team: 0, name: '井伊直孝', x: 76 * WD, z: 80 * WD, men: 3200 }, { team: 0, name: '徳川秀忠', x: 96 * WD, z: 124 * WD, men: 20000 },
  // 台帳 K287（11/13）：kaito の布陣図の列に合わせた名札。天王寺口は四重（一の列 秋田・真田信吉／三の列 諏訪・保科／四の列 内藤・松平康長・酒井）、岡山口は一の列 本多康紀・片桐、後ろに義直・頼宣
  { team: 0, name: '秋田実季', x: -62 * WD, z: 38 * WD, men: 1500 }, { team: 0, name: '真田信吉', x: -30 * WD, z: 38 * WD, men: 1500 },
  { team: 0, name: '諏訪忠澄', x: -66 * WD, z: 92 * WD, men: 1500 }, { team: 0, name: '保科正光', x: -26 * WD, z: 92 * WD, men: 1500 },
  { team: 0, name: '内藤忠興', x: -74 * WD, z: 108 * WD, men: 1500 }, { team: 0, name: '松平康長', x: -50 * WD, z: 108 * WD, men: 1500 }, { team: 0, name: '酒井家次', x: -26 * WD, z: 108 * WD, men: 1500 },
  { team: 0, name: '徳川頼宣', x: -64 * WD, z: 128 * WD, men: 3000 },
  { team: 0, name: '本多康紀', x: 78 * WD, z: 44 * WD, men: 2000 }, { team: 0, name: '片桐且元', x: 110 * WD, z: 44 * WD, men: 2000 }, { team: 0, name: '徳川義直', x: 126 * WD, z: 128 * WD, men: 4000 },
  { team: 1, name: '明石全登', x: -150 * WD, z: -40 * WD, men: 3000 }, { team: 1, name: '御宿政友', x: 6 * WD, z: -66 * WD, men: 2000 }, { team: 1, name: '新宮行朝', x: 110 * WD, z: -56 * WD, men: 1500 },
];
k15_tennoji_okayama.introMapPlaces = [{ name: '大坂城', x: -10 * WD, z: -150 * WD }, { name: '茶臼山', x: -150 * WD, z: 12 * WD }, { name: '四天王寺', x: 4 * WD, z: -30 * WD }, { name: '阿倍野', x: -78 * WD, z: 150 * WD }];
k15_tennoji_okayama.introMapLines = [
  { kind: 'road', pts: [[-176 * WD, -150 * WD], [-150 * WD, 0], [-156 * WD, 176 * WD]] },   // 紀州街道
  { kind: 'road', pts: [[-40 * WD, -150 * WD], [-60 * WD, -20 * WD], [-46 * WD, 60 * WD], [-42 * WD, 176 * WD]] },   // 谷町口の道（左）
  { kind: 'road', pts: [[0, -150 * WD], [-20 * WD, -20 * WD], [-10 * WD, 80 * WD], [0, 176 * WD]] },   // 谷町口の道（右）
  { kind: 'river', pts: [[70 * WD, -170 * WD], [74 * WD, 0], [80 * WD, 176 * WD]] },   // 平野川
  { kind: 'road', pts: [[100 * WD, -40 * WD], [120 * WD, 80 * WD], [176 * WD, 176 * WD]] },   // 奈良街道
];
// 11/13 K278 い：新手の置き場を戦場の内側に収める（z=212 に出て 36m 飛んだ・bot 2211）
function kClampIn(rt, v) { const h = (rt.world && rt.world.half) || 190; const m = Math.min(h - 30, 150); return Math.max(-m, Math.min(m, v)); }   // 11/14 クラウドせ：兵の歩ける枠（176）より外の (-6,185) に新手を置き、枠へ押し戻されて6m飛んだ（act bot 0114）
// 12/12 08 UTC クラウド k15持ち主（全アカウント最優先・引っかかりゼロ）：戦の途中で出る馬上の名の将（岡山口の秀忠・前田・井伊・治房＝75秒、毛利勝永・木村宗明＝段1）は
//   一人 16〜30ms の形づくりを出る一コマで払っていた（_k15_bushoprof）。段を def.steps に持たない戦の口 def.namedLater に同じ指定（sq と同じ kit の具足・旗）で並べ、
//   支度の間に形を作り置く（army_reserve.js warmNamedLater・道明寺と同じ）。姿・数・強さ・出る刻は同じ。?apx nof41busho で前
{
  const OK = (armor, flag, o) => ({ team: 0, faction: 'tokugawa', type: 'busho', o: { flag, armor, invuln: true, horse: true, ...o } });
  k15_tennoji_okayama.namedLater = [
    OK(0x1f1e1c, 'tokugawa', { name: '徳川秀忠' }),
    OK(0x2a2622, 'maeda', { name: '前田利常' }),
    OK(0xa52b1c, 'ii', { name: '井伊直孝' }),
    { team: 1, faction: 'toyotomi', type: 'busho', o: { flag: 'toyotomi', armor: 0x221f1c, name: '大野治房', invuln: true, horse: true, hat: 'kabuto_g' } },
    { team: 1, faction: 'toyotomi', type: 'busho', o: { ...kit(MORI, { name: NAMES.katsunaga, invuln: true, horse: true }) } },
    { team: 1, faction: 'toyotomi', type: 'busho', o: { ...kit(TOYO, { name: '木村宗明', horse: true }) } },
  ];
  // 12/12 10:40 UTC クラウド k15持ち主（_f19 ADDLOG：布陣の列の将＝depth_reserve.js realFromLight の leaders が出る一コマで
  //   諏訪忠澄 16ms（5秒）・秋田実季 25ms（10秒）・本多康紀 28ms（100秒）・徳川頼宣 34ms（284秒・この一コマ 51ms）・大野治長 25ms（454秒）、直した後に出た本多忠政 23ms（267秒）・片倉重長 32ms（421秒）・明石全登 27ms（502秒））：
  //   出る時と同じ指定（家・{ name, _fjLeader }）で並べて作り置く。姿・数・強さ・出る刻は同じ。?apx k1212fl0 で前
  if (!(typeof window !== 'undefined' && window.__apx?.k1212fl0)) {
    const FL = (team, faction, name) => ({ team, faction, type: 'busho', o: { name, _fjLeader: true } });
    k15_tennoji_okayama.namedLater.push(FL(0, 'tokugawa', '諏訪忠澄'), FL(0, 'tokugawa', '秋田実季'), FL(0, 'tokugawa', '本多康紀'), FL(0, 'tokugawa', '徳川頼宣'), FL(0, 'tokugawa', '本多忠政'), FL(0, 'tokugawa', '片倉重長'), FL(1, 'toyotomi', '大野治長'), FL(1, 'toyotomi', '明石全登'));
    // 12/12 15:50 UTC クラウド k15持ち主（_f19 ADDLOG）：岡山口の新宮行朝が出る一コマ 17ms（101秒・その頃の一コマ 43ms）→同じく作り置き。?apx k1212sg0 で前
    if (!window.__apx?.k1212sg0) k15_tennoji_okayama.namedLater.push(FL(1, 'toyotomi', '新宮行朝'));
    // 12/12 18 UTC クラウド k15持ち主（_f19 ADDLOG 600秒・描かず・874×402）：二の列の内藤忠興が出る一コマ 19ms（144秒）→同じく作り置き。?apx k1212nt0 で前
    if (!window.__apx?.k1212nt0) k15_tennoji_okayama.namedLater.push(FL(0, 'tokugawa', '内藤忠興'));
    // 12/13 00 UTC クラウド k15持ち主（addUnit の作り置きの当たりを名ごとに数えた・描かず 480秒）：作り置きに無い列の将が出る一コマで
    //   浅野長重 25〜36ms（12秒）・真田信吉 19〜21ms（13秒）・保科正光 8ms・片桐且元 12〜15ms（90秒）・藤堂高虎 25〜27ms（92秒）・細川忠興 14〜16ms（102秒）・水野勝成 29ms（225秒）→同じく作り置き。?apx k1212fl2 で前
    if (!window.__apx?.k1212fl2) k15_tennoji_okayama.namedLater.push(...['浅野長重', '真田信吉', '保科正光', '片桐且元', '藤堂高虎', '細川忠興', '水野勝成'].map((nm) => FL(0, 'tokugawa', nm)));
  }
  k15_tennoji_okayama.namedKeepMax = (typeof window !== 'undefined' && window.__apx?.k1212fl2) ? 16 : 23;
  // 12/12 11:00 UTC 同じ持ち主：戦の途中に湧く名の無い兵（浅野・榊原・藤堂の備・秀忠の馬廻り・真田の二番手など）の初めての一人が 12〜35ms。
  //   支度で家×兵の型ごとに形を温める（army_reserve.js warmWaveLooks・?apx f41waveres と同じ）を、この戦は常に。_f19 ADDLOG で 12ms 超の作り 13→1。?apx k1212ww0 で前
  k15_tennoji_okayama.waveWarm = true;
  // 12/12 22:50 UTC 同じ持ち主：岡山口の脇の藤堂の備（旗 todo）は支度の時にいないので、表の装束の手本で温める（90.9秒の初めての侍 20ms）。?apx k1212tw0 で前
  if (!(typeof window !== 'undefined' && window.__apx?.k1212tw0)) k15_tennoji_okayama.waveWarmTpl = [{ team: 0, flag: 'todo', armor: 0x2e2a26 }, ...(window.__apx?.k1212cw0 ? [] : [{ team: 1, flag: 'sanada', armor: 0x8e1f16, cav: true }])];   // 真田の騎馬（表の騎馬の塊）の初めての一騎 12ms（43秒）も。?apx k1212cw0 で前
  // 12/12 23:00 UTC 同じ持ち主：将の脇へ足す馬廻（lord_retinue）の家ごとの初めての一騎（木村宗明の備 99.8秒 21〜24ms）も温める。?apx k1212rw0 で前
  if (!(typeof window !== 'undefined' && window.__apx?.k1212rw0)) k15_tennoji_okayama.waveWarmRet = true;
}
export { k15_tennoji_okayama };

// 本人の脇の旗本の小組（上の update から二秒ごと）
function k15Escort(rt, flip) {
  const F = rt.flags, P = rt.player?.u; if (!P?.alive || F.ending || rt.over) return;
  let sq = 0; for (const g of rt.squadGroups || []) sq += g.count || 0;
  if (sq >= 4) return;
  let g = F.k15Esc;
  if (!g || g.routed || !g._qing && (!g.count || g.count < 3)) {
    let all = 0; for (const o of rt.army.units) if (o.alive) all++;
    if ((F.k15EscN || 0) >= 6 || rt.t - (F.k15EscT || -99) < 20 || all > (rt.game?.touch ? 290 : 350)) { if (!g || !g.count) return; }
    else {
      const h = rt.player.travelH ?? P.heading ?? 0, at = { x: P.pos.x - Math.sin(h) * 10, z: P.pos.z - Math.cos(h) * 10 };
      const C = flip ? SANADA : TOKU;
      // 12/12 16:25 UTC クラウド k15持ち主（_f19 ADDLOG：210.5秒 付き添い六人を一コマで組み 22ms・その一コマ 44ms）：一コマ二人ずつ（queue・数・並び・強さは同じ・?k1212es=0 で前）
      const esQ = typeof location !== 'undefined' && /[?&]k1212es=0\b/.test(location.search) ? {} : { queue: (q) => { q._qing = false; q._qdone = true; } };
      const ng = allyGroup(rt, { ...esQ, faction: flip ? 'toyotomi' : 'tokugawa', name: flip ? '真田の徒の付き添い' : '旗本の付き添い', anchor: at, facing: h, width: 4, aggro: 5, seekRange: 7, order: 'hold', fixed: true, noRout: true, fullStrength: true, morale: 100 },
        [{ type: 'samurai', n: 2, o: { ...C } }, { type: 'ashigaru', n: 4, o: { ...C } }]);
      if (ng) { ng.team = 0; ng.noFrontline = true; if (esQ.queue && !ng._qdone) ng._qing = true; F.k15Esc = g = ng; F.k15EscN = (F.k15EscN || 0) + 1; F.k15EscT = rt.t; }
    }
  }
  if (!g || !g.count) return;
  const h = rt.player.travelH ?? P.heading ?? 0, back = 3, side = -5;
  g.order = 'hold'; g.stay = true; g._charge = false; g.dest = null; g.path = null; g.routed = false; g.morale = 100;
  g.anchor = { x: P.pos.x - Math.sin(h) * back + Math.cos(h) * side, z: P.pos.z - Math.cos(h) * back - Math.sin(h) * side };
  g.facing = h;
}
export { scenery as k15Scenery };   // 番外 天王寺（真田幸村・b_x15_sanada.js）が同じ景色を使う
export default k15_tennoji_okayama;
// K674（11/26 クラウドす）：毛利の殿の後・茶臼山の前に続きの段を二つ（tokugawa_more2.js の k15 行）。番外 真田（sideFlip）と対戦は足さない
import { moreSteps, MORE } from './tokugawa_more.js';
// 12/25 03〜04時 クラウド k15持ち主（kaito 12/06「任務は本人がやらないと進まない」・K804 一戦は十五分ほど・act bot --mobile 描かず 0255・0258 の POSLOG）：
//   殿の後の二段（石の鳥居・惣構えの口）は、出所が殿の段の初めの本人の所を元に本人の九十m 先 (-110,121) に立ち、刻限二十二秒（4〜7分の物差しの頃の詰め）で
//   本人が着く前に時切れで済んでいた（二段で本人の討0）→ 段ごとに今の本人の所を元に出し（followPlayer）、組を本人へ寄せ（hunt・K712 の遠い出所は変えない）、刻限を四十秒に戻す（数・強さは同じ）。
//   tokugawa_more2.js を直すと重さの関所が「共通」の八戦を測るので、この戦の中で MORE の k15 の表に足す。?k1225mv=0 で前
if (!/[?&]k1225mv=0\b/.test(globalThis.location?.search || '') && MORE.k15_tennoji_okayama) {
  const M = MORE.k15_tennoji_okayama; M.limit = 40; M.followPlayer = true;
  for (const r of M.rows) if (r.fight) for (const f of r.fight.foes) f.hunt = true;
}
// 12/26 10時 クラウド k15持ち主（K1497・act bot --mobile 1021 の POSLOG_X）：石の鳥居の段は『鳥居の豊臣の兵』八人が出て七秒で味方に三人討たれ十四秒で崩れ（本人の討0）、
//   惣構えの段も『惣構えの鉄砲』が味方に崩されて二十三秒で済み、二段で本人の討1・〔済〕の印は二度。真田丸と同じ共通の spec.npcTake（本人でない刃を三割五分）・
//   quietWin（続きの段の〔済〕は終いの段だけ）・killFirst（本人が一人討つまで刻切れを延ばす）・nearKill（討つまで「近くに居た秒」で済ませない＝1025 の二本目で惣構えの段が十四秒・討0 で済んだ）・timeoutNoMark。敵の数・強さ・兵の出し入れは同じ。?k1226nt15=0 で前
if (!/[?&]k1226nt15=0\b/.test(globalThis.location?.search || '') && MORE.k15_tennoji_okayama) Object.assign(MORE.k15_tennoji_okayama, { npcTake: 0.35, quietWin: true, killFirst: 50, nearKill: true, timeoutNoMark: true });
moreSteps(k15_tennoji_okayama, MORE.k15_tennoji_okayama);

// kaito 12/11（kaito_play_1211.md 17）：本人が段で何もしていなければ段を進めない（k1211_jibun.js・?k1211_17=0 で前）
import { jibunGate } from './k1211_jibun.js';
import { drainSteps } from './setup_steps.js';
import { timeslipFieldK } from './timeslip_field.js';
import { buildFieldworksK } from './yasen_obstacles.js';
import { allyGroupK, enemyGroupK } from './bhelp.js';
// 12/12 07時 クラウド k15持ち主（天王寺の関所 T=760：岡山口の段が 686秒続いた＝治房の手が押し返されて段は済んだ（印を外す）のに、本人がその段で何もしておらず段2 が預かりのまま、行き先の印も無かった）：
//   岡山口が済んで段2 を待つ間は、印を「本陣の前」に出し、そこへ着いたら務めた事にする（段2 の持ち場）。?k1212ok2=0 で前
const K1212OK2_OFF = typeof location !== 'undefined' && /[?&]k1212ok2=0\b/.test(location.search);
jibunGate(k15_tennoji_okayama, { calls: ['stage2', 'stage3', 'stage4', 'stage45', 'stage5', 'stage6'], spot: (rt, n) => (n === 'oka' && !K1212OK2_OFF && rt.flags.oka?.passed ? DEST[2](rt) : DEST[n]?.(rt)) || null });
{ const u0 = k15_tennoji_okayama.update;
  k15_tennoji_okayama.update = function (rt, dt, ...a) {
    const r = u0.call(this, rt, dt, ...a), F = rt.flags;
    if (!K1212OK2_OFF && F.step === 'oka' && F.oka?.passed && !F._okaHeldMk && !rt.over && !F.ending) { F._okaHeldMk = true; rt.marker('k15', () => DEST[2](rt), '本陣の前'); rt.say('使番', '天王寺口が危うい！　大御所様の本陣の前へ戻れ！', 3.2); }
    return r;
  }; }
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名
addMeisho(k15_tennoji_okayama, [['茶臼山', CHAUSU], ['四天王寺', SHITENNO], ['安居の天神', YASUI], ['大坂城', CASTLE]]);
// 12/25 20時 クラウド k15持ち主（act bot --mobile 2012 ★★「222秒 毛利勝永の本隊 6人〔軽い兵6・号令 move〕が (-34,24) で一点に重なり止まる」）：
//   号令 move の遠い軽い兵の重なりを解く共通の印（今福・関ヶ原と同じ。army_move.js farSeparate・兵の数と出し入れは触らない。?k1225fi=0 で前）
k15_tennoji_okayama.farSeparateIdle = !(typeof location !== 'undefined' && /[?&]k1225fi=0\b/.test(location.search));
