// 毛利家編 十四戦目「鳥取城救援の戦い」（天正九年〔1581〕七〜十月・因幡国 鳥取城）。軽い型（light_battle.js）・K647（docs/house_mori.md ⑥）
//   史実：吉川経家が入った鳥取城を、羽柴秀吉は米を買い占め（因幡の米を高く買う）、周りを柵で囲んで飢えさせた。毛利は救援の兵を出したが、
//   羽柴方の水軍と柵に阻まれて城へ兵糧を入れられず、城は飢えて開き、経家は自害した（『信長公記』A・『陰徳太平記』B・鳥取市の解説C。兵数は毛利約八千・羽柴約二万で推）。
//   仕組み：毛利が「負ける側」の戦（第二次木津川口・第一次月山と同じ）。海から着いて城へ荷駄を通そうとする→羽柴の囲みに阻まれ→荷駄を守り→退く。勝ちは「生きて退く」。字・札・ボタンは足さない
import { foe, wave, fightS, holdS, moveS, restS, boss } from './house_steps.js';
import { lightBattle, uS, uA, uB, busho } from './light_battle.js';
import { isTouch } from './touch.js';
import { realCapOf } from './device_tier.js';
import { tottoriField, TOTTORI_WORLD, TOTTORI_TIMESLIP, TOTTORI_AT, TOTTORI_HF, TOTTORI_ARMY, tottoriSide, tottoriMobileCap, tottori } from './b_tottori.js';   // K651：織田家編の鳥取城の戦場をそのまま使う（素材は写さない）
import { waboku } from './k1225_waboku.js';

// 11/25 K651（kaito「立場を入れ替えるだけでできる戦は全部の家でそうする」）：前の別の戦場（手書きの丘と柵一本）をやめ、織田家編の鳥取城
//   （千代川・岸の兵糧舟・囲みの柵と付城・久松山の木戸と曲輪・太閤ヶ平・秋の夜の色）を tottoriField で建てる。同じ天正九年秋・同じ因幡の鳥取城。
//   遊ぶ側は千代川の岸に着いた毛利の兵糧舟の番。織田家編で羽柴の足軽が焼きに来る舟を、ここでは守る側（−x が川、−z が城、柵は z=FENCE_Z）。
//   K652⑥（逸話の段）：囲みの網を抜けた米舟も、羽柴の手に火をかけられて燃え、城へ米は届かない（鳥取の渇え殺し）。字は足さず、舟の火で見せる
const MORI = { flag: 'mori', armor: 0x49332b };
const HASHIBA = { flag: TOTTORI_HF, armor: 0x292520 };   // 羽柴の五三桐（織田家編の鳥取と同じ旗）
const AT = TOTTORI_AT, B0 = AT.boats[0], B1 = AT.boats[1];
const SPAWN = { x: B1.x + 8, z: B1.z - 10 };              // 岸に着いた兵糧舟の脇（舟の番の持ち場）
const KAKOMI = { x: -30, z: AT.fenceZ - 8 };               // 岸から柵へ寄る所（羽柴の川岸の組の前）
const NIDAI = { x: -6, z: -2 };                            // 荷駄を城の木戸の道へ通す所（柵の口の手前）
const EXIT = { x: B0.x + 8, z: B0.z - 22 };                // 川上の岸（舟へ退く）
const GAP = { x: 10, z: AT.fenceZ + 12 };                  // 囲みの柵の口（羽柴が出てくる所）
const FUNE = { x: B1.x + 10, z: B1.z - 4 };                // 燃える米舟の脇（俵を担ぎ出す・K652②）

export const m14_tottori = lightBattle({
  id: 'm14_tottori',
  date: '天正九年（1581）十月　夜　因幡国 鳥取城',
  intro: '吉川経家が入った鳥取城は、羽柴秀吉の囲みで飢えている。毛利は荷駄を運んで城を救おうとする。しくじれば城が飢え死ぬ。',
  history: '天正九年（1581）、羽柴秀吉は因幡の米を買い占め、鳥取城の周りを柵で囲んで飢えさせた。城には吉川経家が入っていた。毛利は救援の兵を出して兵糧を運ぼうとしたが、羽柴方の囲みと水軍に阻まれて城へ入れなかった。城は飢えて開き、経家は自害した。補給の道を断たれた城の悲しい戦である（『信長公記』・鳥取市の解説。兵数は推）。',
  sides: { a: { name: '毛利の救援の軍', mon: 'mori', faction: 'mori' }, b: { name: '羽柴の軍', mon: 'oda', faction: 'oda' } },
  force: { a: 8000, b: 20000, la: 0.2, lb: 0.03 },   // K652①：囲みは破れず毛利が退く。羽柴の損は少ない（討ち取りに合わせて少しずつ）
  allyLook: MORI, foeLook: HASHIBA,
  thick: true,
  allyDmg: 0.3,
  foeDmg: 0.8,
  minutes: 6,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: 0.4 },   // 柵（+z）と柵の口を向く
  world: { seed: 1581, time: 'night' },   // 下で織田家編の鳥取城の world に置き換える（K651）
  allies: [
    { name: '吉川元春の旗本', at: { x: SPAWN.x + 6, z: SPAWN.z + 4 }, fixed: true, list: [busho('吉川元春'), uS(5), uA(8)] },
    { name: '荷駄隊', at: { x: SPAWN.x - 12, z: SPAWN.z + 8 }, list: [uS(2), uA(10)] },
    { name: '弓衆', at: { x: SPAWN.x + 14, z: SPAWN.z + 10 }, list: [uS(1), uB(8)] },
  ],
  steps: [
    // K355（12/05 iMac）：漫画の場面は見出しで出す。信長のコンツェルト18・信長を殺した男4（鳥取の渇え殺し）
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('米を買い占める', '羽柴は高値で米を集め、城へ入る道をふさいだ')), dur: 14, heal: 0, say: [
      ['吉川元春', '経家殿の城は、米が尽きかけておる。荷駄を一つでも多く通さねばならぬ', 3.6],
      ['小早川隆景', '羽柴は戦わぬ。柵と海で、城を飢えさせる。力で破れる囲みではない', 3.6],
      ['組頭', '柵の切れ目を探す。荷駄を離すな', 3.2],
      ['吉川元春', '見よ、遠くの久松山に鳥取城が見える。あと少しじゃ。あと少しなのに、届かぬ', 3.8]] },
    // K716 要件書②③：米俵を積んだ隊列のまま、羽柴の物見を避けて山際の道へ入る
    moveS({ x: (SPAWN.x + KAKOMI.x) / 2, z: (SPAWN.z + KAKOMI.z) / 2 }, '山際の道', '羽柴の物見を避け、荷駄と共に山際の道へ入る', [['組頭', '米俵を担いだ者は列を乱すな。物見の松明を避けて山際を行け', 3.2], ['吉川元春', '羽柴の物見に見つかるな。城はもう目の前じゃ', 3.2]], { r: 14, max: 110 }),
    { kind: 'fight', at: KAKOMI, obj: '羽柴の柵の囲みを攻め、荷駄の道を開く', title: '柵の囲み', sub: '羽柴は柵の中から、弓と鉄砲で待つ',
      say: [['吉川元春', '柵の守りを崩せ。道が開けば荷駄が通る', 3.2]],
      foes: [{ name: '羽柴の柵の備', from: { x: KAKOMI.x - 6, z: KAKOMI.z + 10 }, list: [uS(3), uA(14)] }, { name: '羽柴の弓・鉄砲', from: { x: KAKOMI.x + 14, z: KAKOMI.z + 16 }, list: [uS(1), uB(10)] }],
      later: [{ t: 40, say: ['組頭', '柵の奥から新手が出るぞ！'], foes: [{ name: '羽柴の新手', from: { x: GAP.x, z: GAP.z }, list: [uS(2), uA(12)] }] }],
      reward: '羽柴の柵の囲みを一か所破った' },
    { kind: 'hold', at: NIDAI, label: '荷駄の道', obj: '荷駄を通す間、羽柴の押し返しを受け止める', r: 18, dur: 65,
      title: '荷駄', sub: '羽柴は囲みを締め直しに来る',
      say: [['吉川元春', '荷駄が通る！　道を空けるな！', 3.2]],
      waves: [
        { t: 6, say: ['羽柴の侍', '兵糧を城へ入れさせるな！　押し返せ！'], foes: [{ name: '羽柴の押し返し', from: { x: GAP.x, z: GAP.z + 4 }, list: [uS(3), uA(14)] }] },
        { t: 34, say: ['組頭', '横から新手じゃ！　荷駄を守れ！'], foes: [{ name: '羽柴の横手の備', from: { x: NIDAI.x + 40, z: NIDAI.z + 8 }, list: [uS(2), uA(12), uB(4)] }] }],
      reward: '荷駄の道を守り、押し返しを受け止めた' },
    // K652②（11/25 Sanae）：段を足して長くなった分、中ほどに立て直しを一つ（八秒・傷の手当て。act bot が後の段で倒れた）
    { kind: 'rest', banner: ['付城の輪', '柵と付城が幾重にも城を囲み、海の道も断たれた'], dur: 8, say: [['組頭', '息を整えよ。傷を縛れ。次が来るぞ', 3]] },
    // K652②：米舟に羽柴の火がかかる（K652⑥）。燃える舟から一俵でも多く担ぎ出す間、焼き手を受け止める
    { kind: 'hold', at: FUNE, label: '燃える米舟', obj: '燃える米舟から俵を担ぎ出す間、羽柴の焼き手を受け止める', r: 16, dur: 55, limit: 110,
      title: '米舟の火', sub: '囲みを抜けた米舟にも、羽柴の火がかかった',
      say: [['吉川元春', '舟が燃える！　一俵でも多く担ぎ出せ！', 3.2]],
      waves: [{ t: 6, say: ['羽柴の侍', '舟も俵も燃やせ！　一粒も城へ入れるな！'], foes: [{ name: '羽柴の焼き手', from: { x: FUNE.x + 34, z: FUNE.z + 20 }, list: [uS(3), uA(12)] }] },
        { t: 30, say: ['組頭', '柵の方からも来る！'], foes: [{ name: '羽柴の柵の手', from: { x: FUNE.x + 40, z: FUNE.z - 10 }, list: [uS(2), uA(10), uB(3)] }] }],
      reward: '燃える米舟から俵を担ぎ出した' },
    { kind: 'move', at: EXIT, label: '退き口', obj: '羽柴の新手が来る前に、浜へ退く', r: 14, max: 140,
      say: [['小早川隆景', '城へ届いた米は、いくらもあるまい。これ以上は無理じゃ。退くぞ', 3.4], ['組頭', '羽柴の大軍が後ろから来る！　走れ！', 3]] },
    { kind: 'fight', at: EXIT, limit: 130, obj: '追ってくる羽柴の手を払い、舟へ退く', title: '殿',   // K652②：段を足した後の act bot で、この殿の段が二百二十七秒に延びた（上限を置く）
      sub: '城を救えなかった軍の殿',
      say: [['吉川元春', '経家殿に申し訳が立たぬ。だが兵を無駄に失ってはならぬ', 3.4]],
      foes: [{ name: '羽柴の追手', from: { x: EXIT.x + 24, z: EXIT.z + 34 }, list: [uS(3), uA(14)] }],
      reward: '追手を払って浜へ退いた' },
    // K674（11/26・一戦10任務）：史実の流れの続きの段
    restS([['組頭', '米は少し運べた。だが羽柴は囲みを締めて来る。もう一度、柵の口を見よ', 3.4]]),
    fightS(GAP, '囲みの柵の口で、出て来た羽柴の足軽を討つ', '柵の口', '羽柴の足軽が柵の口から出る', [['組頭', '柵が開いた！　出て来るぞ', 3]],
      [foe('柵の口の羽柴勢', GAP.x + 6, GAP.z + 10, [uS(2), uA(10)])], { reward: '柵の口の羽柴勢を討った', limit: 100 }),
    holdS(NIDAI, '荷駄の道', '荷駄の道で、鉄砲で足止めをかける羽柴の組を受け止める', '荷駄の鉄砲', '羽柴の鉄砲が道を狙う', [['組頭', '鉄砲じゃ！　荷を担いだまま散れ', 3]],
      [wave(2, '羽柴の侍', '米を通すな！　撃て！', [foe('羽柴の鉄砲組', NIDAI.x + 8, NIDAI.z + 28, [uS(1), uA(4), uB(2)])]), wave(30, '羽柴の侍', '槍を入れよ！', [foe('羽柴の手', NIDAI.x - 10, NIDAI.z + 30, [uS(2), uA(8)])])], { dur: 55, limit: 100, reward: '荷駄の道を守った' }),
    moveS(FUNE, '米舟', '川下の米舟の脇まで走り、舟の番に付く', [['組頭', '舟まで走れ。残った米を積み替える', 3]], { r: 14, max: 120 }),
    fightS({ x: EXIT.x - 8, z: EXIT.z + 12 }, '舟の脇で、追って来た羽柴の騎馬を払う', '舟の脇', '羽柴の騎馬が岸へ回る', [['組頭', '騎馬が回り込んだ！　舟を守れ', 3]],
      [foe('羽柴の騎馬', EXIT.x - 30, EXIT.z + 30, [{ type: 'cavalry', n: 4 }, uS(1), uA(6)])], { reward: '舟の脇の騎馬を払った', limit: 100 }),
    holdS({ x: SPAWN.x, z: SPAWN.z }, '岸の舟', '岸の舟の脇で、舟が出るまで羽柴の追手を止める', '岸の殿', '舟を出す間の殿', [['吉川元春', '舟を出せ。ここは我らが止める', 3]],
      [wave(2, '羽柴の侍', '舟を沈めよ！', [foe('羽柴の追手', SPAWN.x - 30, SPAWN.z + 24, [uS(2), uA(10)])])], { dur: 40, limit: 90, reward: '舟が出るまで追手を止めた' }),
    // K716 結末：生きて戻った後、経家の降伏の知らせが届く（完全な勝利にしない）
    restS([['使番', '申し上げます。鳥取城の吉川経家殿、城兵の命と引き換えに、腹を召されたとの由', 3.6], ['吉川元春', '……あと少しじゃった。あと少しで、届いたものを', 3.6]]),
  ],
  win: {
    banner: '鳥取城救援の負け', sub: '救えなかった。後に経家の降伏の知らせが届いた', award: '鳥取城救援の負け戦を生き延びて退いた',
    say: [['吉川元春', '囲まれた城は、戦わずに落ちる。補給の道を断たれる怖さを知った', 3.4],
      ['小早川隆景', '経家殿は城兵の命と引き換えに腹を召された。忘れてはならぬ', 3.4], /* 12/25 K494：吉川経家の子への遺書 */ ['吉川元春', '経家は子らへ仮名の文を遺した。「とっとりのこと、よるひる二百日こらえ候」と', 4.6],
      ['組頭 与三左', 'よう生きて戻った。この悔しさが、次の戦で効くのじゃ', 3.2]],
  },
});
// K651：織田家編の鳥取城の地面・千代川・久松山・道をそのまま使う（getter も写すため descriptor ごと）
m14_tottori.world = Object.defineProperties({}, Object.getOwnPropertyDescriptors(TOTTORI_WORLD));
m14_tottori.timeslip = TOTTORI_TIMESLIP;
// 戦場を建てる（織田家編の鳥取城と同じ所）→ 軽い型の setup（毛利の組・段）
// 11/30 K661（kaito 11/25「戦場は交換できているが、兵の布陣とか仕組みを全部コピーしないと」・docs/k651_howto.md の六の型）：
//   織田家編の鳥取の両軍の布陣（TOTTORI_ARMY）を側を入れ替えて同じ所・同じ数で置く＝川岸と柵の羽柴の組（蜂須賀）・太閤ヶ平の秀吉の本陣・
//   山上の経家の本陣・丸山の奈佐・秀長・城将と近習・西岸の浅野の手・岸の舟の番・木戸の城兵・柵の内の鉄砲組、と布陣の表（FUJIN.m14_tottori）。
//   織田家編の筋（羽柴の足軽の本人の舟焼き・柵の守り・使い）は使わず、毛利の本人の段はこの紙の段
m14_tottori.sideFlip = true;
{ const P = { x: tottori.spawn.x, z: tottori.spawn.z }; m14_tottori.lazyFrom = () => P; }   // 布陣の表の備は織田家編の本人の出る所から測って立てる＝織田家編と同じ時に同じ備
{ const s0 = m14_tottori.setup; m14_tottori.setup = function* (rt) {
  tottoriSide(true);   // K661：羽柴方 team 1・毛利方 team 0
  const f = yield* tottoriField(rt); rt.flags.m14Boats = f.boats;
  yield* TOTTORI_ARMY.all(rt);
  yield;
  s0.call(this, rt);
}; }
// 12/12 クラウドせ（重さ）：本人が柵の囲みへ寄る 3.6・7.5・8.9 秒に、柵の脇の物見櫓・栗谷の付城の番所・西の物見櫓の中を一棟ずつ一コマで組み 105・62ms 止まっていた
//   →読み込みの間に組む（naka.js nakaPrepare・織田家編の鳥取と同じ手・?nonakapre で前）
m14_tottori.nakaPre = [[-6, -7], [-20, -16], [-30, 20]];
// K652⑥：荷駄の段が尽きたら、岸の米舟二艘に羽柴の火がかかる（織田家編で羽柴の足軽が焼いた舟と同じ舟）
{ const u0 = m14_tottori.update; m14_tottori.update = function (rt, dt) {
  u0?.call(this, rt, dt);
  try { tottoriMobileCap(rt, dt); } catch (e) { /* そのまま */ }   // K659：携帯で本物の兵が上限を越える間だけ、遠い名の無い味方から外す（織田家編と同じ手）
  try { m14FoeCap(rt, dt); } catch (e) { /* そのまま */ }
  const F = rt.flags, W = rt.world;
  if (F.m14Burnt || !F.m14Boats || (F.step || 0) < 2) return;
  F.m14Burnt = true;
  for (const b of F.m14Boats) {
    const p = b.m.position;
    W.addFire(p.x, p.z, { size: 3.4, smoke: false, lightRadius: 26, lightColor: 0xff7a2a, lightStrength: 3, lightDecay: 0, waterReflection: true, h: p.y - W.heightAt(p.x, p.z) + 0.6 });
    W.addSmokeColumn(p.x, p.y + 3, p.z, { size: 3.8 });
  }
}; }
// 12/15 07 UTC クラウドわ（Opus・重さ・か 06 UTC の【未】m14 の始め 30秒の上限越え 16人）：側を入れ替えた鳥取では羽柴が敵（team 1）で、
//   tottoriMobileCap は味方（毛利）しか外さず、栗谷の囲みの備（五組 計62・本人から百三十m より遠く立つだけ）が残って 30秒 266／上限 250。
//   携帯でなお越える間だけ、敵の立って待つ（hold）組の名無しで、斬り合わず画面の外で本人から百三十m 外の者を遠い順に外す（一組六人は残す＝備は見える）。
//   名のある将・供回り・keepReal・段の波（行軍中）・パソコンは変えない（?k1215m14=0 で前）
const M14_CAP_ON = !(typeof location !== 'undefined' && /[?&]k1215m14=0\b/.test(location.search));
function m14FoeCap(rt, dt) {
  const F = rt.flags, me = rt.player?.u;
  if (!M14_CAP_ON || !isTouch || !me) return;
  if ((F._m14CapT = (F._m14CapT || 0) - dt) > 0) return;
  F._m14CapT = 1;
  let n = 0; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') n++;
  let left = n - realCapOf(rt.def);
  if (left <= 0) return;
  F._m14CapT = 0.5;
  const mx = me.pos.x, mz = me.pos.z, far = (u) => Math.hypot(u.pos.x - mx, u.pos.z - mz);
  for (const g of rt.army.groups) {
    if (left <= 0) break;
    if (g.team === me.team || g.isPlayerSquad || g.order !== 'hold') continue;
    const live = g.units.filter((u) => u.alive && !u.gone);
    let keep = live.length;
    if (keep <= 6) continue;
    for (const u of live.sort((a, b) => far(b) - far(a))) {
      if (left <= 0 || keep <= 6) break;
      if (u.name || u.isPlayer || u.type === 'busho' || u.type === 'porter' || u.keepReal || u.officerGuard || u.atk || u.target || u.offscreen === false || far(u) < 130) continue;
      try { rt.army.despawn(u); left--; keep--; } catch (e) { /* そのまま */ }
    }
  }
}
// K1325（12/25）：勝ちの札を締めの見出しに合わせる（k1225_waboku.js・?k1225nw=0 で前）
waboku(m14_tottori, { card: ['鳥取城救援の負け', '救えなかった。後に経家の降伏の知らせが届いた'] });
export default m14_tottori;
