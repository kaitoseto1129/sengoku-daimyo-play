// もしも編 六戦目「本能寺、信長の脱出」（天正十年〔1582〕六月二日・もしも）。軽い型（light_battle.js）。K664・K781・docs/chapter_if.md の頭の 6
//   史実：明智光秀の軍およそ一万三千が本能寺を囲み、信長は火の中で自害したとされる。信忠も二条御所で自害した。
//   もしも：信長が本能寺の裏手から抜け、二条御所の信忠と会い、京がふさがれる前に親子で東へ抜けようとする。
//   自分：信長の小姓の組の足軽（裏手の路地の案内）。光秀の動機は作中で決めつけない。勝ち負けは前もって決めない（遊び手の戦いぶりで決まる）。
//   出所：docs/requirements/本能寺、信長の脱出（もしも）_15分設計.md（布陣図 p-07・任務 M01〜M10）・prototype/tools/fujin_sat_if.py の if06。
// 作り（元の戦を使い回す・作り直さない）：織田編の本能寺（b_honnoji.js）の地面（京の碁盤の通り・寺の白砂の庭）を写し、
//   町屋・本能寺の境内・二条御所は honnoSceneBuild で建てる。向きも同じ：南西（−x・+z）に本能寺、北東（+x・−z）に二条御所。
//   要件書の「堀川」「鴨川」はこの戦場に無いので、寺の西の油小路から六角の通りを東へ、二条御所の西の門、東の町口へと、今ある通りで抜ける。12/08 クラウドし
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { uS, uA, uG, uB, busho } from './light_battle.js';
import { ifLight as lightBattle } from './if_kosa.js';   // kaito 12/14 もしも編の濃さ（共通の手）
import { honnoSceneBuild, honnoWorldLite, honnoArm, honnoGradeAt } from './b_honnoji.js';
import { makeWeapon } from './units.js';
import { isEn, addEn } from './i18n.js';
import { allyGroup } from './bhelp.js';
import { dress } from './b_k_help.js';
import { isTouch } from './touch.js';

const ODA = { flag: 'oda', armor: 0x2c2c30 };
// 12/14 もしも編の係（act bot 二本とも〔直す前の版も〕表門の段で百秒の負け）：一番乗りの手は表門の外 (−20,50) から出て築地（x −31）の内へ入れず、本人は門の内で
//   二十秒より長く待つと「段の場に居た」に数えられず刻限で負けた → 門を破って入った所（築地の内 x −33）から出す。数・強さは同じ。?k1214if06=0 で前
const IFK06 = typeof location === 'undefined' || !/[?&]k1214if06=0\b/.test(location.search);
const AKECHI = { flag: 'akechi', armor: 0x24221f };
// 置き場（織田編の本能寺の物差し：寺の築地 x −151〜−31・z −16〜104、表門 (−31,50)、裏門 (−151,76)、
//   本堂 x −63〜−47 z 40〜52、二条御所 (54,−54) 半幅26・西の門 (28,−54)、通り x −164・−81・−22・27・81／z −27・27・81・117）
const SPAWN = { x: -40.5, z: 50.8 };       // 表庭（表門の内の西）
const GATE_IN = { x: -36, z: 50 };         // 表門の内
const HONDO = { x: -44, z: 46 };           // 本堂の東の縁
const URANIWA = { x: -78, z: 30 };         // 本堂の北西の裏手の庭（内塀 x −84 の東）
const UCHIBEI = { x: -80, z: 79 };         // 内塀の口（x −84・z 74〜84 の切れ目の東）
const URA = { x: -156, z: 76 };            // 裏門の外の土橋
const ABURA = { x: -164, z: -27 };         // 油小路と六角の辻
const ROKKAKU = { x: -60, z: -27 };        // 六角の通り
const TSUJI = { x: 27, z: -30 };           // 二条御所の南西の辻
const NIJO_W = { x: 25, z: -50 };          // 二条御所の西の門の前
// 12/16 Kaito（kaito「本能寺 if も普通の本能寺と一緒。信忠・摂津の衆が駆けつけて 3000 対 明智の 1万3000 に」「目の前にスポーンは本当に良くない」）：
//   前半（表門・本堂・裏手・裏門・六角）は今の段を使い回し、後半を「二条の西の門で信忠と合わさる → 六角の通りで明智の本隊と大合戦（摂津の衆が南から横を突く）
//   → 押し返して斎藤利三の手を崩す」に替えた。調べと出所は docs/journey/if06_honnoji.md・並びは docs/fujin/if06_honnoji.md。
//   援軍（信忠の手・京の馬廻・摂津の衆）は京の外れの通りの端（本人から百五十m より先）に立て、通りを駆けて来させる（arriveAlly）。
//   段の敵の出所も、寺の内の段は築地の向こう・塀の陰、町の段は通りの先の百二十m より遠くにした。?k1216if06=0 で前の段の出所（比べる時だけ）
const K16 = typeof location === 'undefined' || !/[?&]k1216if06=0\b/.test(location.search);
const FAR = (now, old) => (K16 ? now : old);
// 12/16 Kaito（kaito 12/16 の本能寺の信長の手本 docs/kaito_refs_all/honnoji_nobunaga_1216_187〜190）：信長と蘭丸は甲冑でなく寝間着の小袖（織田編の本能寺と同じ色・形）。
//   12/30 Kaito（天王寺の関所 if06 指物無し 2）：織田編の本能寺の寝間着（b_honnoji.js NEMAKI）と同じ印 honnoCloth を付ける（寝間着の者に具足と指物を重ねない共通の決まりが効く）
//   信長は縁で鉄砲を構え（一番乗り）、本堂で槍を取り、火が回って堂の内を抜ける時から刀を下げる。?k1216nb=0 で前（具足の武将）
const NB16 = typeof location === 'undefined' || !/[?&]k1216nb=0\b/.test(location.search);
const NB_LOOK = NB16 ? { horse: false, kosode: 1, honnoCloth: true, kosodeCol: 0xebe5d6, obi: 0x2e3448, flag: null, hat: 'none', horo: 0 } : {};
const RAN_LOOK = NB16 ? { horse: false, kosode: 1, honnoCloth: true, kosodeCol: 0x5a3a2e, obi: 0x6a2a24, flag: null, hat: 'none', horo: 0 } : {};
function nbArm(rt, kind) {
  if (!NB16) return true;
  try {
    const u = (rt.army?.units || []).find((q) => q.name === '織田信長' && q.alive && q.team === rt.player?.u?.team);
    if (u && u.wpnKind !== kind) honnoArm(u, kind, makeWeapon(kind));
  } catch (e) { console.warn('if06 信長の得物', e); }
  return true;
}
const BIG = { x: 2, z: -27 };              // 六角の通り（x −22 と 27 の間）：大合戦の持ち場
const OSHI = { x: -81, z: -27 };           // 六角と西の通りの辻：押し返しの先
// 援軍を京の外れの通りの端に立てて、通りの曲がり（via）を順に駆けさせる（目の前に湧かせない）。立てる所が本人から百五十m より近い時は、来る道の先へ下げる。
//   町屋の並び（寺の南東の碁盤・寺の北の家並み）を真っ直ぐ突っ切らせると家に掛かって止まった（12/16 の試し：高山の手が z 95 で止まった）ので、開けた筋を曲がり角で継ぐ
function arriveAlly(rt, o) {
  try {
    const P = rt.player?.u?.pos, legs = [...(o.via || []), o.to]; let f = { ...o.from };
    if (P) for (let k = 0; k < 8 && Math.hypot(f.x - P.x, f.z - P.z) < 150; k++) {
      const dx = f.x - legs[0].x, dz = f.z - legs[0].z, L = Math.hypot(dx, dz) || 1;
      f = { x: Math.max(-220, Math.min(220, f.x + dx / L * 20)), z: Math.max(-220, Math.min(220, f.z + dz / L * 20)) };
    }
    const n = isTouch ? o.n[0] : o.n[1];
    const list = [...(o.busho ? [{ type: 'busho', n: 1, o: { name: o.busho, horse: !!o.horse, invuln: true, mustLive: true } }] : []), uS(Math.max(2, Math.round(n / 6))), uA(n), ...(o.gun ? [uG(o.gun)] : [])];
    const g = allyGroup(rt, { name: o.name, flag: ODA.flag, anchor: f, fixed: true, noGuard: true, facing: Math.atan2(legs[0].x - f.x, legs[0].z - f.z),
      fullStrength: true, noRout: true, aggro: 30, seekRange: 45, morale: 95, order: 'move', dmgMult: 0.32, queue: 'rest' }, dress(list, ODA));
    if (!g) return true;
    const sp0 = g.speed; g.speed = Math.max(sp0 || 0, 4); g._if06Walk = true;
    let i = 0; const t0 = rt.t || 0, P0 = () => rt.player?.u?.pos;
    const go = () => { const q = legs[i]; g.order = 'move'; g.dest = { x: q.x, z: q.z }; };   // 持ち場（anchor）は替えない：列の残りの兵は持ち場に湧く
    const done = () => { g._if06Walk = false; g.speed = sp0; g.order = 'attack'; g.dest = null; g.anchor = { ...o.to }; g.aggro = 30; g.seekRange = 50; if (o.arrive && !rt.flags.ending) rt.say(o.arrive[0], o.arrive[1], o.arrive[2] || 3.2); };
    const tick = () => {
      if (!g.count || rt.flags.ending) return;
      const c = g.center ? g.center() : g.anchor, q = legs[i];
      if (o.near && !g._if06Near && P0() && c && Math.hypot(c.x - P0().x, c.z - P0().z) < 90) { g._if06Near = true; rt.say(o.near[0], o.near[1], o.near[2] || 3.2); }
      if (c && Math.hypot(c.x - q.x, c.z - q.z) < (i < legs.length - 1 ? 14 : 18)) { i++; if (i >= legs.length) return done(); go(); }
      else if ((rt.t || 0) - t0 > 160) return done();
      rt.after(1, tick);
    };
    go(); rt.after(1, tick);
    (rt.flags._if06A || (rt.flags._if06A = [])).push(g);
    if (o.say) rt.after(0.2, () => rt.say(o.say[0], o.say[1], o.say[2] || 3.2));
  } catch (e) { console.warn('if06 援軍', e); }
  return true;
}
const OBJ = ['表門の内へ急ぎ、門の異変を確かめよ', '表門で明智の一番乗りを止めよ', '本堂で上様のそばにつき、信忠様の手が来るまで防げ', '内塀の口へ上様を導け',
  '裏手の庭で、北の脇門から入った明智の手を払え', '方丈の脇を抜け、裏門を潜れ', '裏門の外の路地で、明智の追手を切り開け', '油小路を北へ抜けよ',
  '六角の通りで、行く手を塞ぐ明智の手を払え', '二条御所への辻を守り、明智の手を退けよ', '二条御所の西の門で信忠様の本隊と合わされ', '六角の通りで明智の本隊の押し寄せを受け止めよ',
  '西の辻へ押し返し、斎藤利三の手を崩せ'];
if (isEn()) addEn([
  ['本能寺、信長の脱出', 'Honno-ji: Nobunaga Escapes'], ['山城国 京 本能寺（もしも）', 'Honno-ji, Kyoto (What if)'],
  ['天正十年（1582）六月二日　夜明け前　山城国 京 本能寺（もしも）', 'Tensho 10 (1582), 6th month, 2nd day. Before dawn. Honno-ji, Kyoto (What if)'],
  ['織田の軍', 'Oda army'], ['明智の軍', 'Akechi army'],
  ...OBJ.map((t, i) => [t, ['Hurry to the main gate and see what is wrong', 'Stop the first Akechi men at the main gate', 'Stay by the lord in the main hall until Nobutada\'s men come', 'Lead the lord to the gap in the inner wall',
    'Drive off the Akechi who came in by the north gate', 'Pass the abbot\'s hall and go out the back gate', 'Cut through the pursuers in the lane outside the back gate', 'Go north along Aburanokoji',
    'Clear the Akechi blocking Rokkaku street', 'Hold the crossing to the Nijo palace', 'Join Nobutada\'s main force at the west gate of Nijo', 'Hold Rokkaku street against the Akechi main army',
    'Push west to the crossing and break Saito Toshimitsu\'s men'][i]]),
]);

export const if06_honnoji = lightBattle({
  id: 'if06_honnoji',
  date: '天正十年（1582）六月二日　夜明け前　山城国 京 本能寺（もしも）',
  intro: '夜明け前の本能寺。門の外で鬨の声が上がる。桔梗の旗。上様のそばには百五十ほどの供だけ。早馬が妙覚寺の信忠様へ、東寺口に泊まる摂津の衆へ走った。',
  history: '史実では、明智光秀の軍およそ一万三千が本能寺を囲み、信長は火の中で自害したとされる。妙覚寺の信忠も二条御所で自害した。摂津の衆も大坂の信孝・丹羽も、その日は間に合わなかった。もしも信長が持ちこたえ、信忠と京の馬廻、前の夜に東寺口まで上っていた摂津の衆の先手が駆けつけたら。織田およそ三千が、明智の一万三千に当たる。',
  sides: { a: { name: '織田の軍', mon: 'oda', faction: 'oda' }, b: { name: '明智の軍', mon: 'akechi', faction: 'akechi' } },
  force: { a: 3000, b: 13000 },   // 12/16 布陣図：信長の供 150・信忠 1000・京の馬廻と村井 500・摂津の先手 1300／明智およそ 13,000（docs/journey/if06_honnoji.md）
  allyLook: ODA, foeLook: AKECHI,
  thick: false,   // 型の厚み（三の手・新手）は +z から湧く。この戦の追手は段ごとに違う向きから来るので、波は段ごとに書く（if03・if05 と同じ）
  allyDmg: 0.3,
  friendsSend: 1,
  minutes: 14,
  playerTaken: 0.35,
  restHp: 0.8,
  stepLimit: 100,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: Math.PI / 2 },   // 東（+x）の表門を向く
  world: { seed: 1588 },   // 下で織田編の本能寺の地面に置き換える（if03 と同じ）
  allies: [
    { name: '織田信長の小姓衆', at: { x: HONDO.x - 2, z: HONDO.z + 2 }, list: [busho('織田信長', NB_LOOK), busho('森蘭丸', RAN_LOOK), uS(3), uA(8)] },
    { name: '小姓の弓', at: { x: HONDO.x + 2, z: HONDO.z - 4 }, list: [uS(1), uB(5)] },
  ],
  steps: [
    { kind: 'rest', dur: 10, heal: 0, fn: (r) => { r.after(2, () => r.banner('本能寺', '夜明け前。門の外に桔梗の旗')); r.after(4, () => nbArm(r, 'gun')); }, say: [
      ['森蘭丸', '門の外が騒がしい。喧嘩か……いや、鬨の声じゃ', 3.4],
      ['織田信長', '早馬を出せ。妙覚寺の信忠へ、東寺口の摂津の衆へ', 3.4],
      ['組頭', '表門へ走れ。何が来たか確かめよ', 3]] },
    // M01
    { kind: 'move', at: GATE_IN, label: '表門の内', obj: OBJ[0], r: 8, max: 60,
      say: [['見張り', '水色の桔梗……明智の旗じゃ！', 3]] },
    // M02（12/16：一番乗りは築地の南と北の角を越えて入る。本人の前の門の内に湧かせない）
    { kind: 'fight', at: GATE_IN, obj: OBJ[1], title: '一番乗り', sub: '明智の先手が築地を越えて来る', limit: 90,
      say: [['森蘭丸', '門を通すな！　上様のお支度の間を作れ！', 3.2], ['織田信長', '鉄砲を寄越せ。縁から撃つ', 2.8], ['見張り', '北の築地を越えて来る！', 3]],
      foes: [{ name: '安田作兵衛の手', from: FAR({ x: -40, z: -8 }, IFK06 ? { x: -33, z: 57 } : { x: -20, z: 50 }), list: [uS(3), uA(12)] },
        { name: '明智の弓', from: FAR({ x: -50, z: -8 }, IFK06 ? { x: -33, z: 63 } : { x: -18, z: 60 }), list: [uS(1), uB(5)] }],
      later: [{ t: 40, say: ['見張り', '北の築地からも二の手！'], foes: [{ name: '明智の先手の二の手', from: FAR({ x: -36, z: -12 }, IFK06 ? { x: -33, z: 42 } : { x: -18, z: 42 }), list: [uS(2), uA(10)] }] }],
      reward: '表門で一番乗りを止めた' },
    // M03（見せ場：燃える本堂で、信長に槍を手渡す。信忠の先手が妙覚寺から北の通りを駆けて来て、門の外の明智を突く）
    { kind: 'hold', at: HONDO, label: '本堂の縁', obj: OBJ[2], r: 12, dur: 55, limit: 85, title: '本堂', sub: '明智勢が表庭へなだれ込む',
      say: [['織田信長', '是非に及ばず。槍を持て', 3], ['組頭', '槍じゃ！　上様に槍をお渡しせよ！', 3], ['森蘭丸', '上様のおそばを離れるな！', 3]],
      waves: [
        { t: 0, if: (rt) => nbArm(rt, 'spear'), foes: [] },
        { t: 6, say: ['見張り', '門が破られた！'], foes: [{ name: '表庭へ入る明智勢', from: { x: -26, z: 50 }, list: [uS(3), uA(12)] }] },
        { t: 22, if: (rt) => K16 && arriveAlly(rt, { name: '斎藤利治の手', busho: '斎藤利治', from: { x: 200, z: 2 }, via: [{ x: 40, z: -6 }, { x: -22, z: 2 }], to: { x: -22, z: 36 }, n: [10, 14],
          say: ['見張り', '東の通りに木瓜の旗！　妙覚寺の信忠様の手じゃ！'] }), foes: [] },
        { t: 30, say: ['組頭', '鉄砲じゃ！　伏せよ！'], foes: [{ name: '明智の鉄砲', from: { x: -24, z: 58 }, list: [uS(1), uG(5)] }, { name: '明智の槍の二の手', from: { x: -24, z: 40 }, list: [uS(2), uA(8)] }] }],
      reward: '本堂で明智勢を押し返した' },
    { kind: 'rest', dur: 8, heal: 0.35, fn: (r) => { nbArm(r, 'sword'); if (NB16) try { r.flags.T?.fire?.ignite?.('hondo', '延焼'); r.flags.T?.fire?.ignite?.('kairo2', '延焼'); } catch (e) { /* 火が無くても進む */ } }, banner: ['火が回る', '表は信忠様の手が支える。上様を裏手から二条へ'], say: [
      ['森蘭丸', '上様、裏へ！　表は斎藤利治殿が支えておりまする', 3.4],
      ['織田信長', '……槍は梁に閊える。刀でよい。信忠と二条で一つになる', 3.2]] },
    // M04・M05（12/08 act bot：本堂の北の脇へ寄る段は行き先へ着けず落ちた→裏手の庭の斬り合いの段に寄せた。OBJ[3] は後の内塀の口に使う）
    { kind: 'fight', at: URANIWA, obj: OBJ[4], title: '裏手の庭', sub: '北の脇門から明智の手が入った', limit: 90,
      say: [['見張り', '北の脇門からも来た！', 3], ['森蘭丸', '道を開け！　上様が通る！', 3]],
      foes: [{ name: '北の脇門の明智の手', from: FAR({ x: -70, z: -24 }, { x: -70, z: 6 }), list: [uS(2), uA(12)] }],
      later: [{ t: 36, say: ['組頭', '築地を越えて来る！'], foes: [{ name: '築地を越えた明智の兵', from: FAR({ x: -100, z: -24 }, { x: -66, z: -6 }), list: [uS(2), uA(8)] }] }],
      reward: '裏手の庭の明智の手を払った' },
    // M06
    //   12/08 act bot：寺の中には内塀（x −84・口は z 74〜84）があり、裏手の庭から裏門へ真っ直ぐ向かうと塀に掛かって止まった→先に内塀の口へ寄る
    { kind: 'move', at: UCHIBEI, label: '内塀の口', obj: OBJ[3], r: 6, max: 70,
      say: [['組頭', '内塀の口じゃ。ここを抜ければ裏門は近い', 3]] },
    //   12/08 act bot：方丈の脇で着いたと見ると、裏門の段を築地の内から斬り合って済ませ、油小路へ出られず寺の中を迷った→行き先は裏門の外の土橋（門を潜って着く）
    { kind: 'move', at: URA, label: '裏門', obj: OBJ[5], r: 5, max: 90,
      say: [['組頭', '方丈の脇を抜けて裏門へ。足を止めるな', 3]] },
    // M07（12/16：路地の追手は油小路の南の先・西の野の奥から駆けて来る）
    { kind: 'fight', at: URA, obj: OBJ[6], title: '裏門', sub: '裏門の外の路地にも追手', limit: 90,
      say: [['見張り', '路地の南に明智の松明！', 3], ['織田信長', '斬り抜けよ', 2.6]],
      foes: [{ name: '油小路の明智の手', from: FAR({ x: -164, z: 150 }, { x: -168, z: 92 }), list: [uS(2), uA(12)] },
        { name: '路地の明智の鉄砲', from: FAR({ x: -164, z: 135 }, { x: -170, z: 62 }), list: [uS(1), uG(4)] }],
      later: [{ t: 40, say: ['組頭', '南から斎藤の手が来る！'], foes: [{ name: '斎藤利三の追手', from: FAR({ x: -164, z: 170 }, { x: -166, z: 108 }), list: [uS(2), uA(10)] }] }],
      reward: '裏門の外の路地を切り開いた' },
    // M08
    { kind: 'move', at: ABURA, label: '油小路と六角の辻', obj: OBJ[7], r: 12, max: 90,
      say: [['組頭', '町家の軒の下を行け。松明を避けよ', 3.2], ['森蘭丸', '二条の御所はこの先、東じゃ', 3]] },
    // M09
    { kind: 'fight', at: ROKKAKU, obj: OBJ[8], title: '六角の通り', sub: '行く手に明智の手', limit: 90,
      say: [['見張り', '東の通りの先に桔梗の旗！', 3], ['組頭', '待てば囲まれる。押し通れ！', 3]],
      foes: [{ name: '六角の明智の手', from: FAR({ x: 200, z: -12 }, { x: -40, z: -30 }), list: [uS(3), uA(12)] }],
      later: [{ t: 38, say: ['見張り', '後ろから追って来る！'], foes: [{ name: '後ろの追手', from: FAR({ x: -200, z: -27 }, { x: -100, z: -24 }), list: [uS(2), uA(10)] }] }],
      reward: '六角の通りを押し通った' },
    // M10
    { kind: 'fight', at: TSUJI, obj: OBJ[9], title: '二条への辻', sub: '二条御所へ寄せる明智の手', limit: 90,
      say: [['見張り', '東の野から明智の手が二条へ寄せる！', 3], ['森蘭丸', '辻を取れ！　御所へ入る道を開けよ', 3]],
      foes: [{ name: '二条へ寄せる明智光忠の手', from: FAR({ x: 190, z: -2 }, { x: 40, z: -20 }), list: [uS(3), uA(12)] }],
      later: [{ t: 36, say: ['組頭', '東の野からも来る！'], foes: [{ name: '明智の新手', from: FAR({ x: 190, z: 12 }, { x: 22, z: -8 }), list: [uS(2), uA(9), uB(2)] }] }],
      reward: '二条御所への辻を守った' },
    // M11（転換の山：親子の合流。信忠の本隊は北の室町の通りを、京の馬廻は東の通りを駆けて来る）
    { kind: 'hold', at: NIJO_W, label: '二条御所の西の門', obj: OBJ[10], r: 14, dur: 55, limit: 90, title: '二条御所', sub: '信忠の本隊と京の馬廻が駆けつける',
      say: [['織田信忠', '父上……！　ご無事で', 3], ['織田信長', '話は後じゃ。ここで明智を受け止める', 3], ['村井貞勝', '京の馬廻も集まりまする。隊列を組み直されよ', 3.2]],
      waves: [
        { t: 2, if: (rt) => K16 && arriveAlly(rt, { name: '織田信忠の本隊', busho: '織田信忠', horse: true, from: { x: 54, z: -178 }, via: [{ x: 54, z: -100 }, { x: 20, z: -88 }], to: { x: 22, z: -40 }, n: [14, 20], gun: 3,
          say: ['見張り', '室町の通りに信忠様の旗！　本隊じゃ！'] }), foes: [] },
        { t: 6, say: ['見張り', '追手が来た！'], foes: [{ name: '追ってきた明智勢', from: FAR({ x: -150, z: -27 }, { x: 26, z: -18 }), list: [uS(3), uA(14)] }] },
        { t: 18, if: (rt) => K16 && arriveAlly(rt, { name: '菅屋長頼・福富秀勝の馬廻', busho: '菅屋長頼', from: { x: 200, z: -10 }, via: [{ x: 90, z: -12 }], to: { x: 34, z: -20 }, n: [10, 14],
          say: ['組頭', '東から京の馬廻が駆けて来る！'] }), foes: [] },
        { t: 32, say: ['組頭', '西の通りからも二の手が寄せる！'], foes: [{ name: '明智の寄せの二の手', from: FAR({ x: -200, z: -36 }, { x: 22, z: -90 }), list: [uS(2), uA(12)] }] }],
      reward: '二条御所の西の門で信忠の本隊と合わさった' },
    { kind: 'rest', dur: 8, heal: 0.4, banner: ['大合戦', '明智の本隊、一万が六角の通りを東へ'], say: [
      ['織田信忠', '明智の本隊が来る。退けば京の東で追い詰められる。ここで受けるぞ', 3.4],
      ['織田信長', '摂津の衆が東寺口から上って来る。それまで崩れるな', 3.4]] },
    // M12（大合戦：明智の本隊が西と北から押し寄せ、半ばで摂津の衆〔高山右近・中川清秀・池田恒興の先手〕が南の通りから横を突く）
    { kind: 'hold', at: BIG, label: '六角の通り', obj: OBJ[11], r: 22, dur: 140, limit: 190, title: '大合戦', sub: '明智の本隊 対 織田の軍',
      say: [['見張り', '西の通りを桔梗の旗が埋めておる！', 3.2], ['組頭', '列を崩すな！　槍を揃えよ！', 3]],
      waves: [
        { t: 2, say: ['見張り', '斎藤利三の先手じゃ！'], foes: [
          { name: '斎藤利三の先手', from: { x: -200, z: -27 }, list: [{ type: 'samurai', n: 1, o: { name: '斎藤利三の侍大将' } }, uS(3), uA(14)] },
          { name: '明智秀満の手', from: { x: -200, z: -120 }, list: [{ type: 'samurai', n: 1, o: { name: '明智秀満の組頭' } }, uS(3), uA(12)] }] },
        { t: 30, say: ['組頭', '北西からも来る！　右の手が押される！'], foes: [
          { name: '明智光忠の手', from: { x: -205, z: -100 }, list: [uS(3), uA(14), uG(3)] }] },
        { t: 0, if: (rt) => K16 && arriveAlly(rt, { name: '高山右近の手', busho: '高山右近', horse: true, from: { x: 122, z: 95 }, via: [{ x: 120, z: 0 }, { x: 60, z: -8 }], to: { x: -4, z: -14 }, n: [14, 20], near: ['見張り', '東の野に十字の旗！　高山右近殿の手じゃ！'], arrive: ['高山右近', '摂津の衆、着到！　明智の横を突け！'],
          say: ['使番', '摂津の衆が東寺口を発った！　高山右近殿が先に駆けておる！'] }), foes: [] },
        { t: 60, say: ['見張り', '鉄砲の列が前へ出た！'], foes: [
          { name: '藤田伝五の手', from: { x: -200, z: -40 }, list: [{ type: 'samurai', n: 1, o: { name: '藤田伝五の侍大将' } }, uS(3), uA(12), uG(4)] }] },
        { t: 14, if: (rt) => K16 && arriveAlly(rt, { name: '中川清秀の手', busho: '中川清秀', horse: true, from: { x: 135, z: 105 }, via: [{ x: 132, z: 4 }, { x: 60, z: -2 }], to: { x: -24, z: -10 }, n: [14, 20], near: ['組頭', '中川清秀殿の手が来た！'], arrive: ['中川清秀', '茨木の者ども、桔梗の旗を押し崩せ！'] }), foes: [] },
        { t: 95, say: ['見張り', 'まだ来る！　明智の新手じゃ！'], foes: [
          { name: '溝尾庄兵衛の手', from: { x: -200, z: -27 }, list: [{ type: 'samurai', n: 1, o: { name: '溝尾庄兵衛の侍大将' } }, uS(3), uA(14)] },
          { name: '明智の騎馬', from: { x: -200, z: -120 }, list: [uS(4), uA(7)] }] },
        { t: 34, if: (rt) => K16 && arriveAlly(rt, { name: '池田恒興の手', busho: '池田恒興', horse: true, from: { x: 148, z: 115 }, via: [{ x: 145, z: 8 }, { x: 60, z: 4 }], to: { x: 14, z: -6 }, n: [12, 18], near: ['見張り', '池田恒興殿の手も着いた！　押し返せ！'] }), foes: [] },
        { t: 122, say: ['組頭', '旗本の旗が前へ出た！　ここが踏ん張り所じゃ！'], foes: [
          { name: '明智の旗本の手', from: { x: -200, z: -20 }, list: [{ type: 'samurai', n: 1, o: { name: '明智の旗本の侍大将' } }, uS(4), uA(12)] }] }],
      reward: '六角の通りで明智の本隊を受け止めた' },
    // M13（締め：押し返し。西の辻に斎藤利三の手が踏みとどまる）
    { kind: 'fight', at: OSHI, obj: OBJ[12], title: '押し返し', sub: '斎藤利三の手が西の辻に踏みとどまる', limit: 110,
      say: [['織田信長', '押せ！　金柑頭の本陣まで押し返せ！', 3.2], ['明智の侍', '退くな！　ここで退けば明智は終わりじゃ！', 3]],
      foes: [{ name: '斎藤利三の旗本', from: { x: -215, z: -27 }, list: [{ type: 'samurai', n: 1, o: { name: '斎藤利三' } }, uS(4), uA(14)] },
        { name: '西の辻の明智の鉄砲', from: { x: -220, z: -14 }, list: [uS(1), uG(5)] }],
      later: [{ t: 40, say: ['見張り', '西の奥から明智の後備えが来る！'], foes: [{ name: '明智の後備え', from: { x: -215, z: -36 }, list: [uS(2), uA(12)] }] }],
      reward: '斎藤利三の手を崩した' },
  ],
  win: {
    banner: '明智勢、退く', sub: '織田の軍は六角の通りで明智の本隊を押し返した。桔梗の旗は丹波口へ退いていく', award: '本能寺から上様を導き、明智の本隊を押し返した',
    say: [['織田信長', '……生きておるか。ようやった', 3.2],
      ['織田信忠', '大坂の信孝と丹羽が淀まで上ったと早馬が来た', 3.2],
      ['組頭', '夜が明けた。京の火が消えていく', 3.0]],
  },
});
// K780 の終の逆寄せ（取って返す新手）は、見えない所から歩かせる
if06_honnoji.k780WavePlace = (rt, p) => (K16 ? null : { x: p.x - 40, z: p.z });   // 12/16：四十m 先は目の前に湧いた→共通の手（k780_jikan.js の k830WaveSpot：見えない 40〜95m から本人へ行軍）に任せる
// 織田編の本能寺の地面・通り・寺の庭をそのまま使う（getter も写すため descriptor ごと・moveWay は写さない）
if06_honnoji.world = honnoWorldLite();
if06_honnoji.world.time = 'night';
// 12/24 クラウドせ（_se_if06_nijo.mjs・act bot --mobile：内塀の口〔(-80,79)〕に着いた後の「裏門へ」で、本人が真っ直ぐ裏門 (-156,76) を目指して
//   内塀 x −84 の口（z 74〜84）の南の際 (-84,64〜73) に三十〜四十秒掛かり、前の回は301秒の時切れで負けた。案内の線〔hud_route〕も同じ真っ直ぐを指していた）：
//   本人が内塀の東西を跨ぐ行き先へ向かい、真っ直ぐでは塀に掛かる時だけ、口の手前 → 口の向こうを踏む（遊び手の案内と bot の道。兵・数・強さは変えない）。?k1224uchi=0 で前
const K1225KABE = !/[?&]k1225kabe=0\b/.test(globalThis.location?.search || '');
if (!/[?&]k1224uchi=0\b/.test(globalThis.location?.search || '')) {
  // 12/24 クラウドせ（同じ流し・直した形 ?k1224if06st=1）：①本堂の段で退く寄せを追って表門から寺の外へ出た本人が、東の築地 x −31 の外から真っ直ぐ寄り、
  //   築地に掛かって段の上限まで外を行き来した → 東の築地は表門（z 50）を潜る。②裏手の庭の寄せ『北の脇門の明智の手』は寺の北の外 (-70,-24) に出て、
  //   北の築地 z −16 に阻まれ脇門（x −48）へ回らず九十秒外に立ち、▼の指す相手へ本人も外へ出て段の場に着けず負けた → 北の築地は寄せも脇門を潜る。
  //   口は [塀の軸, 塀の座, 口の座, 口の半幅, 低い側の点, 高い側の点, 塀の長さの始め, 終り]。塀を跨ぐ行き先の時だけ塀の当たりを見る
  const P = (x, z) => ({ x, z, botRadius: 1.4 });
  const K1224NISHI = /[?&]k1224if06st=1\b/.test(globalThis.location?.search || '') && !/[?&]k1224nishi=0\b/.test(globalThis.location?.search || '');   // 直した形（?k1224if06st=1）の時だけ
  const GAPS = [['x', -84, 79, 4, P(-89, 79), P(-80, 79), 20, 110],
    ['x', -31, 50, 2, P(-39, 50), P(-25, 50), -20, 108],
    // 12/24 06 UTC クラウドせ（直した形の act bot --mobile：裏門の段の後の「油小路へ」で、本人が内塀 x −84 の西の細道〔(-86,-4)〕に居て、
    //   北の築地の口の向き先 (-48,-9) が内塀の向こうで、内塀に八十秒押し付けて時切れ）→北の築地の口は内塀の東（x −84 より東）だけ、
    //   内塀の西の細道からは西の築地 x −151 の裏門の口（z 75〜77）を潜る（九つ目は塀からの遠さの限り）。?k1224nishi=0 で前
    ...(K1224NISHI ? [['z', -16, -48, 2, P(-48, -23), P(-48, -9), -84, -31], ['x', -151, 76, 1.5, { x: -158, z: 76, botRadius: 0.6 }, { x: -147.5, z: 76, botRadius: 0.6 }, -16, 104, 80],
        // 12/24 07 UTC クラウドせ（act bot：裏手の庭の段で寄せを追って南の勝手口〔x −47・z 104〕から寺の外へ出た本人が、内塀の口 (-80,79) へ真っ直ぐ戻ろうとして
        //   南の築地に掛かり、回り込みで南の野 (8,178) まで百三十m 流れて段の上限で負けた）→南の築地は勝手口を潜る（外からは遠くても）
        ['z', 104, -47, 1.2, { x: -47, z: 100.5, botRadius: 0.7 }, { x: -47, z: 108, botRadius: 0.9 }, -220, 120, 140]]
      : [['z', -16, -48, 2, P(-48, -23), P(-48, -9), -151, -31]])];
  // 12/24 10 UTC クラウドせ（直した形の _se_if06_near.mjs：「裏門の外の路地」の段で、内塀の西 (-113,75) に居た本人が南西の外の寄せ (-156,152) へ向かうと、
  //   真っ直ぐの線は西の築地でなく南の築地 z 104 に掛かるので南の勝手口 (x −47) を指され、内塀の口 (-84,82) へ戻って五十秒立ち〔失〕）
  //   →内塀の西に居て行き先が南の外の西の側（x −84 より西）の時は、先に裏門の外 (-158,76) を行き先にする（裏門を潜る）。?k1224uraamb=0 で前
  const URA_OUT = { x: -158, z: 76, botRadius: 0.6 }, URA_SOTO = K1224NISHI && !/[?&]k1224uraamb=0\b/.test(globalThis.location?.search || '');
  const way = (army, p, want) => {
    if (URA_SOTO && p.x > -151 && p.x < -84 && p.z > -16 && p.z < 104 && want.z > 104 && want.x < -84) want = URA_OUT;
    // 12/25 kaito2 毎時二（直した形の _se_if06_nijo.mjs：六角の通りの段で、裏門の外の路地 (-177,35) に居た本人が北の外の六角 (-60,-27) へ向かうと、真っ直ぐの線が
    //   西の築地に掛かるので裏門を指され、寺の内へ戻って (-55,80) まで歩き、段の場へ着かず上限で負け・次の辻の段も本堂の内で五十五秒立った）
    //   →西の築地の外の路地に居て行き先が北の築地の外（z −16 より北）の時は、寺へ入らず油小路を北へ上がり辻 (-164,-27) を回る。?k1225kabe=0 で前
    if (K1225KABE && K1224NISHI && p.x < -152.5 && p.z > -20 && p.z < 110 && want.z < -16 && want.x > -151) return { x: -164, z: -27, botRadius: 3 };
    //   同じ段で本人がまだ寺の内の西（内塀と西の築地の間）に居る時は、北の築地へ真っ直ぐ寄らず先に裏門を潜る（act bot 0826-4：(-141,70) から東へ戻り上限で負け）
    if (K1225KABE && URA_SOTO && p.x > -151 && p.x < -84 && p.z > -16 && p.z < 104 && want.z < -16) want = URA_OUT;
    for (const [ax, w, g, gw, L, H, a0, a1, far = 45] of GAPS) {
      const ox = ax === 'x' ? 'z' : 'x', hi = p[ax] > w;
      // 12/24 10 UTC クラウドせ（同じ道具：裏門の外の路地の段で、本人が裏門の敷居の上 (-151,76) に立ち、塀の軸の上なので「同じ側」と見られ、
      //   築地の外の寄せ (-157,91) へ斜めに向かって門の柱に十七秒掛かった）→口の敷居の上では、行き先の側の点へ真っ直ぐ抜ける
      if (URA_SOTO && Math.abs(p[ax] - w) < 1.2 && Math.abs(p[ox] - g) < gw + 0.3 && p[ox] >= a0 && p[ox] <= a1 && Math.abs(want[ax] - w) > 1.2) return want[ax] > w ? H : L;
      if (hi === (want[ax] > w) || p[ox] < a0 || p[ox] > a1 || Math.abs(p[ax] - w) > far) continue;
      // 12/24 06 UTC クラウドせ（act bot：表門の外の点 (-25,50) は塀から六 m で「口の内」の幅の外。着いても塀が掛かりまた同じ点を指し、内塀の口の段で七十秒そこに立った）
      //   → 口の軸に乗っていれば、手前の点の遠さまで「口の内」とみなす（軸に乗らない間は下で手前の点へ寄る）。?k1224nishi=0 で前
      // 12/24 10 UTC クラウドせ（_se_if06_near.mjs：裏手の庭の段で本人が表門の外の点 (-25,50) の一 m 外 (-24,50) に立ち、口の内の幅〔点の遠さ＋1〕のちょうど外で
      //   同じ点を指され二十秒立った）→幅を点の遠さ＋2.5 に。?k1224uraamb=0 で前
      const own = hi ? H : L, inR = K1224NISHI ? Math.max(4.5, Math.abs(own[ax] - w) + (URA_SOTO ? 2.5 : 1)) : 4.5;
      if (Math.abs(p[ox] - g) < gw && Math.abs(p[ax] - w) < inR) return hi ? L : H;   // 口の内に居る：向こうへ抜ける
      if (!army?.wallBetween?.(p, -1, want)) continue;
      return hi ? H : L;
    }
    return want;
  };
  // ③（同じ流し）内塀の口の段で、本堂の北東 (-41,38) から内塀の口 (-80,79) へ真っ直ぐ向かい本堂の棟（北の壁 z 40・西の際 x −70）に四十秒掛かって負けた
  //   → 本人が本堂の東か北の通りに居て行き先が本堂の西の奥（x −72 より西・z 44 より南）の時は、織田編の「裏手を回る」道（北の通り z 38 → 西の際の通り x −70.5）を踏む
  const URA_KADO = { x: -70, z: 38, botRadius: 0.9 }, URA_HIGASHI = P(-49, 37), URA_NISHI = P(-70.5, 75)
  const URA_NISHI_N = P(-70.8, 50.5), URA_NISHI_M = { x: -65.4, z: 52.2, botRadius: 0.9 };   // 渡り廊下の北の端を回る
  // 兵に印を足さない（兵の形を変えない）。塀を跨ぐ行き先の兵だけが塀の当たりを引く
  // 12/24 07 UTC クラウドせ（直した形の act bot --mobile・_se_if06_near.mjs：本堂の段で寄せを追って堂の内陣〔格子の仕切り x −56 の西〕の (-59,41) に入った本人が、
  //   次の「裏手の庭」で北の外の寄せの真ん中 (-70,-30) へ真っ直ぐ向かい、北の壁 z 40〔口は x −53.5 だけ・仕切りの東〕に百二十秒押し付けて立った。
  //   堂の壁は塀の当たり（wallBetween）に載らない）→本人が堂の内に居て行き先が堂の外の時だけ、行き先の側の堂の口（西 z46・南 x−60/−50・北 x−53.5・東の障子 z46・
  //   仕切りの格子 z43/49）を潜る。?k1224hondo=0 で前
  const HONDO_OFF = /[?&]k1224hondo=0\b/.test(globalThis.location?.search || '');
  const DOOR = (ax, az, bx, bz) => [{ x: ax, z: az, botRadius: 0.8 }, { x: bx, z: bz, botRadius: 1.2 }];
  const hondoWay = (p, want) => {
    const inB = (q) => q.x > -63 && q.x < -47 && q.z > 40 && q.z < 52;
    // 表の宿坊（x −42〜−34・z 33〜39。戸口は南の壁 x −38 の一つ・ほかの三方は窓）：同じ流しで内塀の口の段に (-41,37) で四十秒立った
    const inS = (q) => q.x > -42 && q.x < -34 && q.z > 33 && q.z < 39;
    // 12/25 kaito2 毎時二（直した形の _se_if06_nijo.mjs：裏手の庭の段で本人が宿坊の戸口の敷居 (-38,39) に立ち、宿坊の『内』の枠（z 39 まで）の外なので
    //   真っ直ぐ西の庭を指され、南の壁に八十秒掛かった）→敷居の上（z 39〜40.3）でも行き先が宿坊の外なら戸口の外の点へ抜ける。直した形の時だけ・?k1225shiki=0 で前
    if (K1224NISHI && !/[?&]k1225shiki=0\b/.test(globalThis.location?.search || '') && !inS(want) && Math.abs(p.x + 38) < 0.9 && p.z >= 39 && p.z < 40.3 && want.z < 39.5) return { x: -38, z: 40.8, botRadius: 0.5 };
    if (inS(p) && !inS(want)) { const a = { x: -38, z: 37.2, botRadius: 0.7 }; return Math.abs(p.x + 38) < 0.9 && p.z > 36.2 ? { x: -38, z: 40.8, botRadius: 1.2 } : a; }
    if (!inB(p) || inB(want)) return null;
    const zc = Math.abs(p.z - 43) < Math.abs(p.z - 49) ? 43 : 49;
    let d;
    if (p.x < -56) {   // 内陣（畳）
      if (want.z > 52 && want.x < -54) d = DOOR(-60, 50.6, -60, 54.6);
      else if (want.x < -63 || (want.z < 40 && want.x < -58)) d = DOOR(-61.6, 46, -65.6, 46);
      else d = DOOR(-57.6, zc, -54.4, zc);
    } else {   // 外陣（板）
      if (want.z < 40 && want.x > -66) d = DOOR(-53.5, 41.6, -53.5, 37.6);
      else if (want.z > 52 && want.x > -56) d = DOOR(-50, 50.6, -50, 54.6);
      else if (want.x > -47) d = DOOR(-48.6, 46, -44, 46);
      else d = DOOR(-54.4, zc, -57.6, zc);   // 西の外へは内陣を通って西の口
    }
    const [a, o] = d, vx = o.x - a.x, vz = o.z - a.z, L = Math.hypot(vx, vz);
    const along = ((p.x - a.x) * vx + (p.z - a.z) * vz) / L, side = Math.abs((p.x - a.x) * vz - (p.z - a.z) * vx) / L;
    return along > -1.1 && side < 0.9 ? o : a;   // 口の軸に乗ったら抜ける（手前の点の着いたとみなす幅 0.8 より広く取り、手前で止まらない）
  };
  if06_honnoji.world.moveWay = (army, u, want) => {
    if (!u || !want) return want;
    const p = u.pos;
    if (u.isPlayer && !HONDO_OFF) { const h = hondoWay(p, want); if (h) return h; }
    if (u.isPlayer && want.x < -72 && want.z > 44 && p.z > 20 && p.x > -84 && p.x < -32) {
      // 12/24 07 UTC クラウドせ（同じ流し）：本堂の南の庭 (-56,52) から内塀の口へ真っ直ぐ向かうと渡り廊下（x −69〜−67・z 52.5〜80.5）に掛かり七十秒立った
      //   → 本堂の南〜西の脇に居る時は渡り廊下の北の端 (-70.8,51) を回る（その後は下の西の際の通り）。?k1224hondo=0 で前
      if (!HONDO_OFF && p.x > -68.8 && p.x < -47 && p.z > 39.5 && p.z < 64 && (p.z >= 52 || p.x < -63) && !(p.z > 56 && p.x > -64 && p.x < -58)) return (p.x < -64 && p.z < 52.4) || Math.hypot(p.x - URA_NISHI_M.x, p.z - URA_NISHI_M.z) < 1.5 ? URA_NISHI_N : URA_NISHI_M;   // 手前の点に着いたら北の端へ（着いて止まらない）
      if (p.x > -68.8) {
        if (p.z < 39.5) return URA_KADO;
        if (p.z < 62 && p.x > -52) return URA_HIGASHI;   // 本堂の東の縁の前：先に北東の角へ
      } else if (p.z < 71 && want.z > 72 && p.x > -76) {
        // 12/25 kaito2 毎時二（直した形の act bot --mobile：内塀の口の段で本人が渡り廊下の北の端の真北 (-69,51) に立ち、西の際の通りの南の点 (-70.5,75) を
        //   指されて廊下の北の端〔x −69〜−67・z 52.5〕に三十五秒掛かり K780 で負け）→廊下の北の端の真北に居る間は、先に西へ一歩（x −71.2）出る。?k1225shiki=0 で前
        if (K1224NISHI && !/[?&]k1225shiki=0\b/.test(globalThis.location?.search || '') && p.x > -70.1 && p.z < 54) return { x: -71.2, z: 51.5, botRadius: 0.8 };
        return URA_NISHI;   // 西の際の通りを南へ
      }
    }
    return way(army, p, want);
  };
}
{ const s0 = if06_honnoji.setup; if06_honnoji.setup = function* (rt) {
  try { yield* honnoSceneBuild(rt); } catch (e) { console.warn('if06 寺と御所', e); }
  yield;
  if (s0) { const g = s0.call(this, rt); if (g && typeof g.next === 'function') yield* g; }
  // 12/15 の本堂の火二つと煙の柱は 12/21 重さの帳（一コマ95% +14%）で外した。照りの色（下の honnoGradeAt）だけ残す
}; }
{ const u1 = if06_honnoji.update; if06_honnoji.update = function (rt, dt) {
  u1?.call(this, rt, dt);
  // 寺に居る間は燃える本堂の橙の照り返し、寺から離れるほど夜明け前の青へ（本能寺の築地 x −151〜−31・z −16〜104）
  const p = rt.player?.u?.pos; if (!p) return;
  const dx = Math.max(0, -151 - p.x, p.x + 31), dz = Math.max(0, -16 - p.z, p.z - 104);
  honnoGradeAt(rt.world, Math.max(0.15, 0.7 - Math.hypot(dx, dz) / 160));
}; }
// 12/08 act bot：裏手の庭の段の後、本人が表門の内に残った前の段の寄せ（表庭へ入る明智勢）と築地ぎわで斬り合い続け、方丈の脇へ行けずに
//   「持ち場の務めを果たせず」で負けた → 段が進んだら、今の段に無い段の寄せの残りを崩して退かせる（if15 と同じ手。表の備〔fujin_layout〕と数・強さは変えない）
// 12/23 23 UTC クラウドせ（act bot --mobile：六角の通りの段で、前の移る段の道の横槍〔if_kosa の ambush・『明智の物見の手』〕が油小路に残り、
//   本人がそこで斬り合い続けて六角の持ち場へ着かず K780『持ち場の務めを果たせず』で負けた＝二本に一本）：横槍の名は段の foes に無いので
//   退かせの表に載っていなかった→横槍の名も載せ、次の段が始まって二十秒（斬り合う間）の後に退かせる。?k1223amb=0 で前
const K1223AMB = !/[?&]k1223amb=0\b/.test(globalThis.location?.search || '');
// 12/24 クラウドせ：下の退かせは今の段の名を F.dp.cur.s（組み立てた後の段。foes は関数で waves/later の表が無い）から取っていて、名が取れず、
//   今の段の寄せまで出た一秒で崩していた（段の始まりに組を数える道具 tools/_se_if06_nijo.mjs：段6・9・11・12・13 の寄せが出た時から〔崩〕、
//   逃げる敵がいつも六十〜八十人・十二分の討ち取り 1〜4・西の門は守る相手が来ず三本とも〔失〕）。段の表（lightSteps）の今の段で名を取れば直る。
//   ただし直すと寄せが本当に残り、act bot --mobile 三本で一番乗り・本堂の上限〔失〕・内塀の口の段の時切れ（塀 x−84 の南で寄せと絡む）で三本とも負けた
//   （激突の段に timeoutWin を付けても内塀の口で二本負け）。釣り合いを取るまで既定は前のまま、?k1224if06st=1 で直した形（次の せ が段の上限と内塀の口を合わせる）
const K1224ST = /[?&]k1224if06st=1\b/.test(globalThis.location?.search || '');
const K1224GN = !/[?&]k1224gn=0\b/.test(globalThis.location?.search || '');
// 12/24 クラウドせ：直した形では激突の段は上限が来たら残りが退いて済む（上田・木津川口の timeoutWin と同じ）
// 12/24 04 UTC クラウドせ：直した形の続き（act bot --mobile：一番乗りの段で明智の先手が門の北で味方と組み、本人は門の内で四十秒ひとりも来ず討0・百秒で K780 の負け）
//   →激突の段の寄せ（初めの組と後の寄せ）は本人へ寄せる（hunt・小牧・山中城と同じ共通の手）。数・出所・台詞は同じ。三本とも一番乗り・本堂を越えたが、裏手の庭の後に本人が寺の東の築地（x −31）や内塀（x −84）の際で塀に当たって止まり〔失〕（内塀の口・二条への辻）と裏門の内で鉄砲に倒れたで三本負け＝既定はまだ前のまま
// 12/24 11 UTC クラウドせ（直した形の _se_if06_near.mjs 二本：裏手の庭の段で寄せ『北の脇門の明智の手』が本人を追う〔hunt〕ので、本人は表庭 (-50,54) に居たまま
//   寄せを南の内塀の口 (-50,83) や寺の東の外 (17,84) まで追い回し、裏手の庭〔印〕から六十〜百m 離れて、一本は後の寄せと後備えの五十人に囲まれ討死・一本は上限）
//   →裏手の庭の段だけは寄せを本人へ寄せず、庭（URANIWA）へ寄せる（斬り合いは印の所で起きる）。数・出所・台詞は同じ。?k1224uraniwa=0 で前
const K1224URANIWA = !/[?&]k1224uraniwa=0\b/.test(globalThis.location?.search || '');
//   寄せの出所も寺の北の外 (-70,-24) では北の築地 z −16 の外に立ち、本人が▼を追って外へ出て庭から五十m 離れたまま上限で〔失〕（四本に一本）
//   →『北の脇門の明智の手』は脇門を潜った内 (-50,-8)、『築地を越えた明智の兵』は築地の内 (-90,-8) から出す（名・数・台詞は同じ）
if (K1224ST && K1224URANIWA) for (const s of if06_honnoji.lightSteps || []) if (s.kind === 'fight' && s.at === URANIWA) {
  for (const f of s.foes || []) if (f.name === '北の脇門の明智の手') f.from = { x: -50, z: -8 };
  for (const f of (s.later || []).flatMap((w) => w.foes || [])) if (f.name === '築地を越えた明智の兵') f.from = { x: -90, z: -8 };
}
// 12/25 kaito2 毎時二（直した形の act bot --mobile 三本：六角の通りの段で、前後から寄せる手と通りで斬り合い一人討った本人が、段の場の四十〜六十m 西に居て
//   「二人討つか場に半分居る」に足りず上限で負け）：塀と通りで場が細いこの戦の激突の段は、本人が一人討つか場に十秒居れば務めを果たしたと見る
//   （何もせず離れていれば前の通り負け）。直した形の時だけ・?k1225did=0 で前
if (K1224ST && !/[?&]k1225did=0\b/.test(globalThis.location?.search || '')) for (const s of if06_honnoji.lightSteps || []) if (s.kind === 'fight' && !s.didMission) {
  s.didMission = (rt, C) => (rt.stats?.kills || 0) - (C.k0 || 0) >= 1 || (C.nearT || 0) >= 10;
}
if (K1224ST) for (const s of if06_honnoji.lightSteps || []) if (s.kind === 'fight') { s.timeoutWin = true; if (K1224URANIWA && s.at === URANIWA) continue; for (const f of [...(s.foes || []), ...(s.later || []).flatMap((w) => w.foes || [])]) f.hunt = true; }
// 12/24 10 UTC クラウドせ（直した形の _se_if06_near.mjs：「裏門へ」の段で、道の横槍〔if_kosa の ambush・『明智の軍の横槍』〕が裏門の四十m 手前で
//   寺の内〔西の築地 x −151 の内 (-148,48)〕に湧き、本人が寺の内 (-115,67) で絡んで裏門へ着かなかった）→横槍は裏門の外の路地（築地の外 (-176,62)）から、
//   本人が裏門の十六m 内に来た時に出す（数・名・台詞は同じ）。直した形の時だけ・?k1224uraamb=0 で前
if (K1224ST && !/[?&]k1224uraamb=0\b/.test(globalThis.location?.search || '')) for (const s of if06_honnoji.lightSteps || []) {
  if (s.kind === 'move' && s.at === URA && s.ambush?.foes?.length) { s.ambush.d = 16; s.ambush.foes[0].from = { x: -176, z: 62 }; }
}
// 12/24 12 UTC クラウドせ（直した形の _se_if06_near.mjs：段11 六角の通りで寄せ『六角の明智の手』が東二百m (200,-12) に湧き、六角の持ち場 (-60,-27) まで
//   二百六十m を歩く間に本人は前の段の残りを追って裏門の外〜寺の内へ戻り、持ち場へ着かず三本とも負け）→寄せは六角の通りの東の先 (−5,−27)（持ち場の五十五m 東・
//   「東の通りの先に桔梗の旗」の見える所）から出す（数・名・台詞は同じ）。直した形の時だけ・?k1224rokkaku=0 で前
if (K1224ST && !/[?&]k1224rokkaku=0\b/.test(globalThis.location?.search || '')) for (const s of if06_honnoji.lightSteps || []) if (s.kind === 'fight' && s.at === ROKKAKU) {
  for (const f of s.foes || []) if (f.name === '六角の明智の手') f.from = { x: -5, z: -27 };
}
{ const names = (st) => [...(st.foes || []), ...(st.waves || []).flatMap((w) => w.foes || []), ...(st.later || []).flatMap((w) => w.foes || [])].map((f) => f.name);
  const AMB = new Set(K1223AMB ? (if06_honnoji.lightSteps || []).flatMap((st) => (st.ambush?.foes || []).map((f) => f.name)) : []);
  const ALL = new Set([...(if06_honnoji.lightSteps || []).flatMap(names), ...AMB]);
  const u0 = if06_honnoji.update; if06_honnoji.update = function (rt, dt) {
    u0?.call(this, rt, dt);
    const F = rt.flags;
    if ((F._if06R = (F._if06R || 0) - dt) > 0 || F.ending) return;
    F._if06R = 1;
    // 12/24 クラウドせ：?k1224if06st=1 の時は段の表（lightSteps）の今の段で名を取る（上の K1224ST）
    const st = K1224ST ? (if06_honnoji.lightSteps || [])[F.dp?.i] : F.dp?.cur?.s; if (!st || !F.dp?.cur) return;
    // 12/24 08 UTC クラウドせ（直した形の act bot：激突の段の行き先〔C.goal＝段の組の一つ目の真ん中〕が、遠くに湧いて寺の外を回る鉄砲二人の組を指し続け、
    //   本人が段の場を離れて寺を戻り上限で〔失〕）→段の場に一番近い組を一つ目に並べ替える（四十m 内なら替えない・二十m 近い時だけ替える）。?k1224gn=0 で前
    const CU = F.dp.cur;
    if (K1224ST && K1224GN && st.kind === 'fight' && CU.at && CU.groups?.length > 1) {
      const live = CU.groups.filter((g) => g && g.count > 0 && !g.routed), dd = (g) => { const c = g.center(); return Math.hypot(c.x - CU.at.x, c.z - CU.at.z); };
      if (live.length > 1) { const d0 = dd(live[0]); let b = live[0], bd = d0; for (const g of live) { const d = dd(g); if (d < bd) { b = g; bd = d; } }
        if (b !== live[0] && d0 > 40 && bd < d0 - 20) { CU.groups.splice(CU.groups.indexOf(b), 1); CU.groups.unshift(b); } }
    }
    // 12/25 kaito2 毎時二（直した形の _se_if06_nijo.mjs 三本：裏門の外の路地の段で、本人を追う寄せ『油小路の明智の手』三十人が、まだ寺の内に居る本人へ真っ直ぐ寄って
    //   南の築地 z 104 の外 (-117,136)→(-95,131) に六十秒張り付き、本人は裏門の敷居で四十七秒待って段の上限で負け。六角の段も北の築地で同じ）
    //   →本人を追う寄せは、本人との間に塀がある間だけ段の場（路地・通り）へ向かい、塀が無くなったら本人を追う（数・名・強さは同じ）。?k1225kabe=0 で前
    if (K1224ST && K1225KABE && st.kind === 'fight' && rt.player?.u) { const pu = rt.player.u;
      for (const g of CU.groups || []) { if (!g || !g.count || g.routed) continue;
        if (g._if06Hunt == null) g._if06Hunt = g.focus === pu;
        if (g._if06Hunt) g.focus = rt.army?.wallBetween?.(g.center(), -1, pu.pos) ? null : pu; } }
    const now = new Set([...names(st), ...(st.ambush?.foes || []).map((f) => f.name)]);
    const late = rt.t - (F.dp.cur.t0 ?? rt.t) > 20;
    for (const g of rt.army?.groups || []) {
      if (g.team === rt.player?.u?.team || !g.count || g.routed || !ALL.has(g.name) || now.has(g.name)) continue;
      if (AMB.has(g.name) && !late) continue;
      g.routed = true; g.morale = 0; g.order = 'retreat'; g.aggro = 0;
      for (const u of g.units) if (u.alive) { u.fleeing = true; u.target = null; u.atk = null; u.bind = null; }
    }
  };
}
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名（もしも編の見直し）
addMeisho(if06_honnoji, [['本能寺の本堂', HONDO], ['裏門', URA], ['六角の通り', ROKKAKU], ['二条御所', NIJO_W], ['大合戦の辻', BIG]]);
export default if06_honnoji;
