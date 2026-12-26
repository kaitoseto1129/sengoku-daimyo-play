// 伊達家編「須賀川城の戦い」（天正十七年十月〔1589〕・陸奥国 須賀川）。軽い型（light_battle.js）。紙は docs/house_date.md ⑥・docs/fujin/e13_sukagawa.md（K647・11/25 Sanae）
//   出所：『伊達治家記録』（B）・須賀川市の解説（C）。摺上原の後、政宗は二階堂氏の須賀川城を攻めて落とした。数は推（伊達約1万2千・城方約4千は clans_75_1121.md の目安・要確認）
//   仕組み「馬印の勢い」（date_uma.js）：城下町の狭い通りで戦う。町の角で勢いが途切れ（上限五割・向かい風）、蔵の間に敵が潜む。字・札・釦は足さない
import { lightBattle, uS, uA, uB, uG, busho } from './light_battle.js';
import { umaTick as umaT } from './date_uma.js';
import { withCastle } from './light_castle.js';
import { palisade, kabukimon, village, nobori } from './props.js';
import { wideOf, wideCfg } from './field_wide.js';
import { deepDef } from './house_deep_rt.js';
import { dateMaxMap } from './k718_date_map.js';   // K718 ⑧の見せ場：落とした直後に地図で伊達領が最大になる   // 12/14 四家の編を濃く（本陣・名のある備の脇の掛け合い）

// 12/08 K834 クラウドと：共通の倍（field_wide.js）。段・味方・敵の座標は wideCfg、丘・道・林・城の置き所・scene と地の広さはここで通す。?k824=0 で前
const W13 = wideOf('e13_sukagawa');

const DATE = { flag: 'date', armor: 0x1c1a18 };
const FOE = { flag: 'ashina', armor: 0x2e2a2a };
const SPAWN = { x: 140, z: 0 };
const WIND = [0.7, 0.4];
const WOUT = [0.7, 0.4];
const FRONT = { x: 70, z: 0 };
const GOAL = { x: -70, z: 0 };
const KIDO = { x: 14, z: 8 };           // 町の中ほどの木戸（K652②）
const HI = { x: -24, z: -22 };          // 火の手の上がった通り（K652②）
const OCHI = { x: -128, z: 12 };        // 城の裏の落ち口（K652②）
const SHIRO = { x: -88, z: 0 };         // K718/K655 11/27 クラウドす：場に城も町も無く霧の野だった→西の丘に須賀川城（二の丸の大手が町の通りを向く）
function rect(x0, x1, z0, z1) { return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; }
// 須賀川城（須賀川市本町の城跡・二階堂氏の居城）。手本：須賀川市の解説（C）・同じ頃の南奥の平山城の型（土塁と柵の曲輪二つ・空堀・天守石垣なし）。曲輪の広さは推。+x が町と伊達の寄せる側
const SUKAGAWA_PLAN = {
  mon: 'ashina', name: '須賀川城', type: 'hirayama', year: 1589, lifeDense: 0.8, lifeNoFlags: true,
  gateSlope: 6,
  kuruwa: [
    { id: 'ni', name: '二の丸', level: -4, wall: 'saku', hp: 600, kind: 'ni', capacity: 90, fallbackTo: 'hon', defenseValue: .65,
      poly: rect(14, 34, -16, 16), gapAt: [[34, 0], [34, 9], [34, -9], [24, 16], [18, 16], [30, 16], [24, -16], [14, 0], [14, 9], [14, -9]], gapW: 7 },
    { id: 'hon', name: '本丸', level: 0, wall: 'saku', hp: 950, kind: 'hon', capacity: 100, fallbackTo: null, defenseValue: 1,
      poly: rect(-14, 10, -14, 14), gapAt: [[10, 0], [10, 8], [10, -8], [-14, 10], [-14, -10], [-14, 0], [0, 14], [-7, 14], [0, -14]], gapW: 8 },
  ],
  koguchi: [{ id: 'ote', name: '大手門', from: 'out', to: 'ni', kind: 'hira', gate: 'kabuki', at: [34, 0], rot: Math.PI / 2, w: 5, role: 'ote', maxFlow: 7, fireResistance: .35 }],
  paths: [{ id: 'ote', kind: 'ote', pts: [[46, 0], [34, 0], [14, 0], [10, 0], [0, 0]] }],
  hori: [{ kind: 'karabori', pts: [[12, -13], [12, -3]], w: 3, deep: 2.5 }, { kind: 'karabori', pts: [[12, 3], [12, 13]], w: 3, deep: 2.5 }],
  yagura: [{ id: 'ote', kind: 'monomi', at: [30, 12], rot: 0 }, { id: 'ote2', kind: 'monomi', at: [30, -12], rot: 0 }, { id: 'hon', kind: 'monomi', at: [-10, 9], rot: 0 }],
  lordSeat: { profile: 'takato', kind: 'goten', at: [-4, -5], w: 10, d: 6, rot: 0, door: 1, name: '本丸の館', where: '本丸の館の奥' },
};
// 城下の町（通りの両側の家並み・火の通りの家は煙）・町の木戸と柵・町の入口の柵・城の二階堂の幟。柵は通り抜けられる飾り（solid なし）
function scene(rt) {
  const W = rt.world;
  const K = W13, S = (a) => a.map((v) => v * K);
  try { rt.scene.add(palisade(W, S([24, -16, 24, -4]), { solid: false, h: 2.4 })); rt.scene.add(palisade(W, S([24, 4, 24, 16]), { solid: false, h: 2.4 })); } catch (e) { /* 柵が無くても戦は続ける */ }
  try { rt.scene.add(kabukimon(W, 24 * K, 0, 5.2, -Math.PI / 2, { doors: false })); } catch (e) { /* 門が無くても戦は続ける */ }
  try { rt.scene.add(palisade(W, S([60, -22, 60, -6]), { solid: false, h: 2.2 })); rt.scene.add(palisade(W, S([60, 6, 60, 22]), { solid: false, h: 2.2 })); } catch (e) { /* 柵が無くても戦は続ける */ }
  try {
    rt.flags.e13mura = [];
    for (const [x, z, sm, sd] of [[-24, -38, 1, 1589], [10, -32, 0, 1590], [40, 22, 0, 1591], [-40, 30, 1, 1592]]) {
      const v = village(W, x * K, z * K, { n: 5, r: 12, rot: 0, fields: 0, smoke: E13HI && sd < 1591 ? 0 : sm, autumn: true, seed: sd, groundedHomes: true });
      rt.scene.add(v); rt.flags.e13mura.push(v);
    }
  } catch (e) { /* 町が無くても戦は続ける */ }
  try { for (const [dx, dz] of [[-6, 6], [4, 9], [6, -9], [36, 6], [36, -6]]) rt.scene.add(nobori(W, SHIRO.x * K + dx, SHIRO.z * K + dz, 'ashina', 5.5)); } catch (e) { /* 幟が無くても戦は続ける */ }
}
// 12/24 クラウドし（K718 紙 date15_spec ⑧須賀川「④火が城下へ広がる」）：町の二つの家並みに炊事の煙が一筋ずつ立つだけで、
//   内応の火も、風にあおられて走る火も絵に無かった（台詞と札の字だけ）→町の木戸の段で、守屋の内応の合図に南の家並みの一軒が燃え上がり、
//   火の通りの段で風下（東）へ数秒ごとに一軒ずつ燃え移って、隣の家並みまで火が走る。城の段からは二軒の火を残して他は焼けた棟の黒煙に落とす。
//   炎と煙は共通の作り（addBlaze・addSmokeColumn・小手森と同じ）。同時に燃えるのは五軒まで。数・強さ・段は変えない。?e13hi=0 で前
const E13HI = !(typeof location !== 'undefined' && /[?&]e13hi=0(&|$)/.test(location.search));
function e13Hi(rt, dt) {
  const F = rt.flags, W = rt.world, V = F.e13mura; if (!V || !W.addBlaze || F.e13hiEnd) return;
  const st = F.step || 0;
  if (st < 1) return;
  // 燃える順：南の家並み（内応の火）→風下の東の家並み。家並みの中は風下（+x）へ
  if (!F.e13q) {
    const by = (v) => (v?.userData?.houses || []).slice().sort((a, b) => a.hx - b.hx);
    const A = by(V[0]), B = by(V[1]);
    F.e13q = [...A.slice(0, 3), ...B.slice(0, 2)]; F.e13fire = []; F.e13t = 0;
  }
  const lit = (h) => F.e13fire.push(W.addBlaze(h.hx, h.hz, { w: 7, d: 5, h: h.top - W.heightAt(h.hx, h.hz), rot: h.ry, n: 2 }));
  if (!F.e13fire.length && F.e13q.length) lit(F.e13q[0]);   // 合図の火
  if (st >= 2 && F.e13fire.length < F.e13q.length) { F.e13t += dt || 0; if (F.e13t > 5) { F.e13t = 0; lit(F.e13q[F.e13fire.length]); } }   // 風にあおられて燃え移る
  if (st >= 3) {
    while (F.e13fire.length < F.e13q.length) lit(F.e13q[F.e13fire.length]);
    F.e13fire.forEach((b, i) => { if (i !== 0 && i !== 3) { b.stop(); const h = F.e13q[i]; W.addSmokeColumn && W.addSmokeColumn(h.hx, h.top - 1.2, h.hz, { size: 2, black: true }); } });
    F.e13hiEnd = true;
  }
}
const umaTick = (rt, dt) => { umaT(rt, dt, { wIn: WIND, wOut: WOUT, cap0: 0.5, windStep: 99 }); if (E13HI) e13Hi(rt, dt); };

export const e13_sukagawa = withCastle(lightBattle(wideCfg(W13, {
  id: 'e13_sukagawa',
  date: '天正十七年（1589）十月　秋・曇り　陸奥国 須賀川',
  intro: '摺上原の勝ちの後、政宗は二階堂氏の須賀川へ兵を向けた。城下の町の中の戦いになる。',
  history: '天正十七年（1589）十月、摺上原で蘆名を破った伊達政宗は、二階堂氏の須賀川城を攻めて落とした。町の中の戦いで、政宗は南奥州の覇者となった（『伊達治家記録』）。数は諸説ある。',
  sides: { a: { name: '伊達の軍', mon: 'date', faction: 'date' }, b: { name: '二階堂の軍', mon: 'ashina', faction: 'ashina' } },
  force: { a: 12000, b: 4000 },
  allyLook: DATE, foeLook: FOE,
  playerTaken: 0.55,
  thick: true,
  allyDmg: 0.26,
  friendsSend: 0,
  minutes: 6,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: -Math.PI / 2 },
  world: {
    seed: 1589, time: 'day', fogFar: 340, autumn: 0.9, sky: { wind: WIND, windStrength: 0.9, overcast: 0.5, mist: 0.15 },
    hills: [[-90, 0, 40, 14], [150, 130, 50, 8]].map(([x, z, r, h]) => [x * W13, z * W13, r * W13, h]),
    groves: [{ x: 80, z: -70, r: 28 * W13, n: Math.round(24 * W13) }, { x: -20, z: 80, r: 26 * W13, n: Math.round(20 * W13) }],
    paths: [{ pts: [[150, 0], [70, 0], [-20, 0], [-100, 0]].map(([x, z]) => [x * W13, z * W13]), w: 3 }],
    trees: Math.round(260 * W13), tufts: Math.round(1500 * W13),
    ...(W13 > 1 ? { groundHalf: Math.round(240 * W13), moveLim: Math.round(220 * W13) } : {}),
  },
  allies: [
    { name: '伊達政宗の旗本', at: { x: SPAWN.x + 12, z: SPAWN.z - 10 }, fixed: true, list: [busho('伊達政宗'), uS(6), uA(8)] },
    { name: '片倉景綱の手', at: { x: SPAWN.x - 8, z: SPAWN.z - 14 }, list: [busho('片倉景綱'), uS(2), uA(12)] },
    { name: '伊達成実の手', at: { x: SPAWN.x - 8, z: SPAWN.z + 14 }, list: [busho('伊達成実'), uS(2), uA(12)] },
    { name: '鉄砲衆', at: { x: SPAWN.x + 4, z: SPAWN.z + 22 }, list: [uS(1), uG(8)] },
  ],
  stepLimit: 90,   // 12/03 kaito2 毎時二（K582・1.11）：act bot --mobile 描かず 808秒で倒れた・前の段の須賀川の鉄砲が残って撃ち続けた（どの段も上限まで）→上限の無い段は九十秒・九十秒を越える上限を九十秒に・須賀川の鉄砲 六→四（寄せの数は同じ）
  steps: [
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので センゴク大乱関ヶ原5・6（同じ時代の大名の陣）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('摺上原の勢い', '蘆名を破った政宗が、二階堂の須賀川城へ迫る')), dur: 12, heal: 0, say: [
      ['片倉景綱', '殿、須賀川は町の中。蔵と門の間に敵が潜みまする', 3.4],
      ['片倉景綱', '城を守るは殿の伯母上、大乗院様。降れとの使いを退けられました', 3.8], /* 12/25 K494：城主は伯母の大乗院（阿南姫） */ ['伊達政宗', '町を焼くな。通りを一つずつ取れ', 3.2]] },
    { kind: 'hold', at: FRONT, label: '須賀川の町の入口', obj: '須賀川の町の入口で、二階堂の先手を受け止める', r: 16, dur: 60,
      title: '須賀川の町', sub: '町の通りから、二階堂勢が打って出る',
      say: [['組頭', '通りの角に気を付けよ！　槍を揃えて進め！', 3.2]],
      waves: [
        { t: 6, say: ['二階堂の侍', '町から伊達を追い出せ！'], foes: [{ name: '二階堂の先手', from: { x: FRONT.x - 42, z: FRONT.z }, list: [uS(3), uA(16)] }] },
        { t: 30, say: ['組頭', '新手じゃ！　押されるな！'], foes: [{ name: '二階堂の二の手', from: { x: FRONT.x - 38, z: FRONT.z + 14 }, list: [uS(3), uA(14)] }] }],
      reward: '町の入口を持ちこたえた' },
    // K652②（11/25 Sanae・10分）：二階堂の将・守屋筑後守が伊達に内応し、町に火を放った。火は風にあおられて広がった（『伊達日記』B）
    { kind: 'fight', at: KIDO, limit: 90, obj: '内応の合図の煙を見て、町の中ほどの木戸を破る', title: '町の木戸', sub: '町の奥から、内応の合図の煙が上がる',
      say: [['片倉景綱', '守屋の合図じゃ。今、木戸を破れば町の奥へ通れまする', 3.4]],
      foes: [{ name: '木戸の二階堂勢', from: { x: KIDO.x - 12, z: KIDO.z - 6 }, list: [uS(3), uA(14)] }, { name: '木戸の鉄砲', from: { x: KIDO.x - 20, z: KIDO.z + 10 }, list: [uS(1), uG(5)] }],
      reward: '町の中ほどの木戸を破った' },
    // K652②（11/25 Sanae）：段を足して長くなった分、中ほどに立て直しを一つ（八秒・傷の手当て。act bot が後の段で倒れた）
    { kind: 'rest', dur: 8, say: [['組頭', '息を整えよ。傷を縛れ。次が来るぞ', 3]] },
    { kind: 'hold', at: HI, label: '火の通り', obj: '火の手の中から打って出る二階堂の手を、通りで受け止める', r: 16, dur: 60, limit: 90,
      title: '町の火', sub: '火は風にあおられ、町を走る',
      say: [['伊達成実', '火が回る！　焼けた通りから二階堂が死に物狂いで来るぞ', 3.4]],
      waves: [{ t: 6, say: ['二階堂の侍', '裏切り者の火じゃ！　せめて伊達を道連れに！'], foes: [{ name: '火の中の二階堂勢', from: { x: HI.x - 36, z: HI.z - 8 }, list: [uS(3), uA(14)] }] },
        { t: 30, say: ['組頭', '横の通りからも来る！'], foes: [{ name: '横の通りの二階堂勢', from: { x: HI.x - 10, z: HI.z + 36 }, list: [uS(2), uA(12)] }] }],
      reward: '火の通りで二階堂の手を受け止めた' },
    { kind: 'fight', at: GOAL, limit: 90, obj: '馬印を町の奥へ押し出して、須賀川城の二階堂勢を崩す', title: '須賀川の城', sub: '町の奥の城の門が見える',
      say: [['伊達成実', '殿、町の角で後ろが離れませぬよう', 3.2]],
      foes: [{ name: '須賀川の城兵', from: { x: GOAL.x - 8, z: GOAL.z }, list: [busho('二階堂行親', { mustLive: false, invuln: false }), uS(5), uA(22)] },
        { name: '須賀川の鉄砲', from: { x: GOAL.x - 14, z: GOAL.z + 16 }, list: [uS(1), uG(4)] }],
      reward: '須賀川城の二階堂勢を崩した' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: KIDO.x + 40, z: KIDO.z - 10 }, obj: '町の入口の柵で、守る二階堂の足軽を討つ', max: 100, limit: 90,
      say: [['組頭', '柵を押し破れ', 3.2]],
      foes: [{ name: '二階堂の足軽', from: { x: KIDO.x + 52, z: KIDO.z - 22 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '町の入口の柵を破った' },
    { kind: 'hold', at: { x: KIDO.x - 10, z: KIDO.z + 20 }, label: '町の通りで、', obj: '町の通りで、横の路地から出る二階堂の兵を受け止める', r: 16, dur: 45, limit: 75,
      say: [['見張り', '路地から出る！', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '路地の二階堂の兵', from: { x: KIDO.x + 2, z: KIDO.z + 8 }, list: [uS(3), uA(9)] }] },
        { t: 22, foes: [{ name: '路地の二階堂の兵', from: { x: KIDO.x - 24, z: KIDO.z + 34 }, list: [uS(2), uA(7)] }] }],
      reward: '町の通りを守った' },
    { kind: 'fight', at: { x: KIDO.x - 40, z: KIDO.z + 6 }, obj: '城の大手で、門を守る二階堂の旗本を崩す', max: 100, limit: 90,
      say: [['伊達政宗', '大手を破れ', 3.2]],
      foes: [{ name: '二階堂の旗本', from: { x: KIDO.x - 28, z: KIDO.z - 6 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '城の大手を破った' },
    { kind: 'hold', at: { x: KIDO.x - 90, z: KIDO.z - 8 }, label: '城の裏の道で', obj: '城の裏の道で、落ちて行く二階堂の殿を受け止める', r: 16, dur: 45, limit: 75,
      say: [['見張り', '殿が返す！', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '二階堂の殿', from: { x: KIDO.x - 78, z: KIDO.z - 20 }, list: [uS(3), uA(9)] }] },
        { t: 22, foes: [{ name: '二階堂の殿', from: { x: KIDO.x - 104, z: KIDO.z + 6 }, list: [uS(2), uA(7)] }] }],
      reward: '城の裏の道を守った' },
    // K652②：城が落ちると、二階堂の家臣たちは城の裏から落ちて行った（『伊達日記』B）
    { kind: 'fight', at: OCHI, limit: 90, obj: '城の裏から落ちる二階堂の旗本の殿を払う', title: '落ち口', sub: '二階堂の家臣が、城の裏から落ちて行く',
      say: [['伊達政宗', '刃向かう殿だけを払え。落ちる者は追うな', 3.2]],
      foes: [{ name: '二階堂の殿', from: { x: OCHI.x + 8, z: OCHI.z + 6 }, list: [uS(3), uA(12)] }],
      reward: '二階堂の殿を払った' },
    // K718（11/26）流れ⑩：奥州制覇の実感。須賀川を落とし、伊達の領地が最大になる
    { kind: 'rest', dur: 16, heal: 0, fn: (r) => dateMaxMap(r, 16), say: [
      ['片倉景綱', '須賀川が落ちました。これで南奥羽は、ことごとく伊達のものにございます', 3.6],
      ['伊達成実', '米沢から会津、須賀川まで。伊達の旗が、これほど遠くまで立ちましたぞ', 3.4],
      ['伊達政宗', '奥羽に伊達に並ぶ者は無い。ここがわしの、いちばん高い所じゃ', 3.6]] },
  ],
  setup: scene,
  update: umaTick,
  win: {
    banner: '須賀川城、落ちる', sub: '伊達は町の中の戦を制した。南奥州は政宗のものになった', award: '須賀川の町の中で馬印を押し出して戦った',
    say: [['片倉景綱', '須賀川、落ちました。町も無事にございます', 3.2],
      ['伊達政宗', 'これで奥羽に、伊達に並ぶ者は無い', 3.2], /* 12/25 K494：大乗院は政宗の庇護を拒む */ ['伊達政宗', '伯母上は無事にお連れせよ。……わしの世話にはならぬと申されるか', 3.8]],
  },
})), { plan: SUKAGAWA_PLAN, at: { x: SHIRO.x * W13, z: SHIRO.z * W13 }, lift: 0, team: 1, life: false });
e13_sukagawa.camPull = 1.6;
export default e13_sukagawa;
deepDef('e13_sukagawa', e13_sukagawa);   // 12/14 kaito「織田・豊臣・徳川以外も濃い戦に」：名のある備は house_deep_date.js（布陣の表）
