// 今川家編 二戦目「第一次小豆坂の戦い」（天文十一年〔1542〕八月・三河国 小豆坂）。軽い型・K647（docs/house_imagawa.md ⑥）
//   史実：今川の軍は生田原から小豆坂を上り、織田信秀の軍とぶつかった。織田方は「小豆坂の七本槍」の働きで今川を押し返したと伝わる（『信長公記』A 首巻・岡崎市の解説 C。年は1542説を取る＝諸説）。
//   坂の上で織田の寄せを受け止め、帯を切らさず退く戦。字・札・ボタンは足さない。
import { uS, uA, uB, busho } from './light_battle.js';
import { gauss } from './bhelp.js';
import { imagawaBattle, IMAGAWA, ODA } from './b_i_common.js';
import { wideOf } from './field_wide.js';

const W = wideOf('i02_azukizaka1');   // K834 共通の倍（field_wide.js）
const sc = (p) => ({ ...p, x: p.x * W, z: p.z * W });   // 前の座標で書いた場所を広げる
const scP = (a) => a.map(([x, z]) => [x * W, z * W]);

const SPAWN = { x: -170, z: 90 }, SAKA = { x: -10, z: 20 }, HON = { x: -110, z: 62 }, ATO = { x: -150, z: 82 };
const FACE = (3 * Math.PI) / 4;
const height0 = (x, z) => 2.5 * Math.sin(x * 0.02) * Math.cos(z * 0.022 + 1) + 14 * gauss(x, z, SAKA.x + 30, SAKA.z - 20, 2600);

const height = (x, z) => height0(x / W, z / W);

// 12/26 ⑫の卅：段5（坂の中の織田の旗）が済んだ後も、寄せの残り数十人が「攻め」のまま本隊の前（段6）まで付いて来た（描かず十回の中ほどで 43 人）
//   （routAll は士気を 0 にするだけで、兵が二割を切るまで組は崩れない）。「織田は安城へ退く」の立て直しの段で、残った組は織田の側（坂の上の北寄り）へ歩いて退く。
//   この直しでは消さない・飛ばさない（士気 0 なので多くは途中で崩れて走る。退き切った組は退いた先に立つ。本隊の前・後の段の持ち場から 250m 余り）。勝ち負けの条件・敵の数と強さは同じ。?k1226az=0 で前
const K1226AZ = !(typeof location !== 'undefined' && /[?&]k1226az=0(&|$)/.test(location.search));
const NOKI = sc({ x: 60, z: -180 });
const PAST = /^(織田の槍の手|織田の新手|坂を下りる織田|織田の槍の衆|坂の中の織田|坂の上の織田)/;   // 段1〜5 で寄せた組の名
export function azNoku(rt, on = K1226AZ) {
  if (!on) return 0;
  const team = rt.player?.u?.team ?? 0;
  let k = 0;
  for (const g of rt.army.groups) {
    if (g.team === team || g.routed || !g.count || !PAST.test(g.name || '')) continue;   // 崩れて逃げる組はそのまま
    const c = g.center(), dest = { x: NOKI.x + (k % 4) * 14, z: NOKI.z + k * 6 };
    k++;
    g._k1226az = true; g.noAI = true; g.keepMoveOrder = true; g.noRally = true;
    g.stay = true; g.fixed = false; g.focus = null; g.assault = null; g.fire = false; g.path = null;
    // stay：静かな時の呼び寄せ（lull_push.js）が退く組を「攻め」に戻して本人へ寄せないように（測りで 60 秒後に戻って来た）
    // retreat：歩いて下がり、追って刃の届く者（1.8m）とだけ打ち合う（move は 10m 内の味方へ打ちかかって居残る）
    g.order = 'retreat'; g.dest = dest; g.anchor = { x: c.x, z: c.z }; g.facing = Math.atan2(dest.x - c.x, dest.z - c.z);
    g.onArrive = (q) => { q.order = 'hold'; };
    for (const u of g.units) { u.target = null; u.moveTo = null; u.aiT = 0; }
  }
  return k;
}
export const i02_azukizaka1 = imagawaBattle({
  id: 'i02_azukizaka1',
  date: '天文十一年（1542）八月　三河国 小豆坂',
  intro: '第一次小豆坂については史料上諸説あり。今川の大軍が、三河の小豆坂を上る。坂の上に尾張の織田がいる。あなたは雪斎様の手の足軽。',
  history: '天文十一年（1542）八月、今川の軍は三河の小豆坂で織田信秀の軍とぶつかった。織田の侍たちが坂の上から槍で押し、「小豆坂の七本槍」と呼ばれた（『信長公記』A・岡崎市の解説 C。この戦が本当にあったかは諸説ある）。',
  sides: { a: { name: '今川の先手', mon: 'imagawa', faction: 'imagawa' }, b: { name: '織田信秀の軍', mon: 'oda', faction: 'oda' } },
  force: { a: 3000, b: 2000 }, allyLook: IMAGAWA, foeLook: ODA,
  allyDmg: 0.4, foeDmg: 0.55, friendsSend: 1, minutes: 5,
  // 12/19 クラウドい：K781 左右の翼（sayu_army.js）は、その日先に斬り合った手を先に。物見・守り・殿は動かず二線に立つだけ（?k781sayu=0 で前）
  sayu: {
    first: /今川の先手|織田の新手/,
    still: (name) => /坂の上の旗の守り|織田の殿/.test(name),
  },
  spawn: { ...sc(SPAWN), heading: FACE },
  world: { seed: 1542, time: 'day', fogFar: 360 },
  allies: [
    { name: '雪斎の手', at: sc({ x: SPAWN.x + 16, z: SPAWN.z - 12 }), face: FACE, list: [busho('太原雪斎'), uS(3), uA(8)] },
    { name: '今川の本隊', at: sc(HON), face: FACE, list: [uS(2), uA(8)] },
    { name: '後ろの備', at: sc(ATO), face: FACE, list: [uS(2), uA(6)] },
  ],
  hon: sc(HON), foeFlag: 'oda', foeFlags: [sc({ x: SAKA.x + 34, z: SAKA.z - 30 }), sc({ x: SAKA.x + 44, z: SAKA.z - 22 })],
  steps: [
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので センゴク桶狭間戦記（今川の戦）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('坂の上の織田', '今川の列は坂で伸びる。上で織田の槍が待つ')), dur: 9, heal: 0, say: [['太原雪斎', '坂を上る。列を詰めよ。坂では列が伸びる', 3.4], ['組頭', '帯が細うなったら、走って本隊を寄せよ', 3.2]] },
    { kind: 'move', at: sc(SAKA), label: '小豆坂', obj: '細った帯をたどり、本隊を寄せながら坂を上る', r: 16, max: 100,
      say: [['組頭', '坂の上に織田の旗じゃ。後ろを離すな', 3.2]] },
    { kind: 'hold', at: sc(SAKA), label: '小豆坂', obj: '坂の上から来る織田の槍を受け止める', r: 16, dur: 70,
      title: '織田の槍', sub: '坂の上から七本槍が押してくる',
      say: [['太原雪斎', '槍を揃えよ。坂で崩れれば、下まで追われる', 3.2]],
      waves: [
        { t: 6, say: ['織田の侍', '坂の上じゃ。押し落とせ！'], foes: [{ name: '織田の槍の手', from: sc({ x: SAKA.x + 30, z: SAKA.z - 30 }), list: [busho('織田信光', { horse: false }), uS(4), uA(12)] }] },
        { t: 34, say: ['組頭', '新手じゃ！　横に回るぞ'], foes: [{ name: '織田の新手', from: sc({ x: SAKA.x + 36, z: SAKA.z + 10 }), list: [uS(2), uA(8), uB(3)] }] },
      ], reward: '小豆坂で織田の槍を受け止めた' },
    { kind: 'move', at: sc({ x: -80, z: 50 }), label: '坂の下', obj: '本隊と一つになり、坂の下へ引く', r: 16, max: 100,
      say: [['太原雪斎', '今日はここまで。列を切らさず退け。また来る', 3.4]] },
    // K652② 足した段（11/25 Sanae・史実の流れの続き）
    { kind: 'rest', dur: 8, heal: 0.3, say: [['太原雪斎', '織田は坂の上で勝ち誇っておる。また来るぞ', 3.2], ['組頭', '本隊の前に立て。帯は今、太い', 3]] },
    { kind: 'hold', at: sc({ x: -80, z: 50 }), label: '坂の下', obj: '坂の下で、追って来る織田の兵を本隊と受け止める', r: 16, dur: 70, title: '坂の下', sub: '織田の兵が坂を駆け下りる',
      say: [['太原雪斎', '下りて来た者は、坂の下で囲めば崩れる', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '坂を下りる織田', from: sc({ x: -30, z: 24 }), list: [{ type: 'samurai', n: 1, o: { name: '織田の組頭' } }, uS(3), uA(14)] }] },
        { t: 32, say: ['見張り', '小豆坂の七本槍じゃ！'], foes: [{ name: '織田の槍の衆', from: sc({ x: -20, z: 40 }), list: [uS(4), uA(8)] }] }],
      reward: '坂の下で織田の追手を受け止めた' },
    { kind: 'fight', at: sc({ x: -40, z: 40 }), obj: '押し返し、坂の中ほどの織田の旗を崩す', title: '押し返し', sub: '織田の旗が坂の中ほどで揺れる', max: 120, limit: 120,
      say: [['組頭', '今じゃ。帯をつないだまま押し上げよ！', 3]],
      foes: [{ name: '坂の中の織田', from: sc({ x: -30, z: 30 }), list: [busho('織田の侍大将', { mustLive: false, invuln: false }), uS(3), uA(12), uB(3)] }],
      later: [{ t: 30, say: ['織田の侍', '退くな！　坂を守れ！'], foes: [{ name: '坂の上の織田', from: sc({ x: 0, z: 10 }), list: [uS(2), uA(10)] }] }],
      reward: '坂の中ほどの織田の旗を崩した' },
    { kind: 'rest', dur: 8, heal: 0.3, fn: (r) => azNoku(r), say: [['使番', '織田は安城へ退く！', 3], ['太原雪斎', '深追いはせぬ。列を整えて退く', 3]] },
    { kind: 'hold', at: sc(HON), label: '本隊', obj: '本隊の前で、最後に寄せる織田の殿を受けて、列を整える', r: 16, dur: 50, title: '列を整える', sub: '織田の殿が最後に寄せる',
      say: [['組頭', '帯を太く保て。列が整えば、勝ちじゃ', 3]],
      waves: [{ t: 3, foes: [{ name: '織田の殿', from: sc({ x: -60, z: 30 }), list: [uS(2), uA(12)] }] }],
      reward: '列を整えて退いた' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: sc({ x: SAKA.x - 30, z: SAKA.z + 20 }), obj: '坂の途中で、横から出る織田の足軽組を崩す', max: 100, limit: 90,
      say: [['組頭', '横から来る。槍を揃えよ', 3.2]],
      foes: [{ name: '織田の足軽組', from: sc({ x: SAKA.x - 18, z: SAKA.z + 8 }), list: [uS(2), uA(9), uB(2)] }],
      reward: '坂の横の足軽組を崩した' },
    { kind: 'hold', at: sc({ x: SAKA.x + 10, z: SAKA.z + 40 }), label: '坂の下の道で', obj: '坂の下の道で、回り込む織田の弓を受け止める', r: 16, dur: 45,
      say: [['見張り', '弓が回り込んでいる！　本隊の脇を守れ', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '回り込む織田の弓', from: sc({ x: SAKA.x + 22, z: SAKA.z + 28 }), list: [uS(3), uA(9)] }] },
        { t: 22, foes: [{ name: '回り込む織田の弓', from: sc({ x: SAKA.x - 4, z: SAKA.z + 54 }), list: [uS(2), uA(7)] }] }],
      reward: '坂の下の道を守った' },
    { kind: 'fight', at: sc({ x: SAKA.x + 30, z: SAKA.z - 20 }), obj: '坂の上の織田の旗を、槍を揃えて崩す', max: 100, limit: 90,
      say: [['組頭', '旗を倒せ。上を取らせるな', 3.2]],
      foes: [{ name: '坂の上の旗の守り', from: sc({ x: SAKA.x + 42, z: SAKA.z - 32 }), list: [uS(2), uA(9), uB(2)] }],
      reward: '坂の上の旗を崩した' },
    // K656 K652⑥ 逸話の段（織田の侍たちが槍で押したと伝わる（七本槍。『信長公記』A・諸説））。本人が斬る。字・札・ボタンは足さない
    { kind: 'fight', at: sc(SAKA), obj: '坂の上から押し下ろす織田の「七本槍」を受け止めて斬り伏せる', title: '小豆坂', sub: '七本槍、坂を下る', max: 100, limit: 100,
      say: [['下方貞清', '七本槍の名にかけて、坂を押し下れ！', 3], ['組頭', '坂の上の槍に負けるな。雪斎様の列を保て！', 3]],
      foes: [{ name: '小豆坂の七本槍', from: sc({ x: SAKA.x + 12, z: SAKA.z + -14 }), list: [busho('下方貞清', { mustLive: false, invuln: false, horse: false }), uS(2), uA(8)] }],
      reward: '小豆坂の七本槍を退けた' },
  ],
  win: { banner: '小豆坂', sub: '列を守って退いた', award: '第一次小豆坂で織田の槍を受け止め、列を守って退いた', say: [['太原雪斎', '信秀の弟の信光、佐々の兄弟……。坂を下った七人の名は覚えておけ', 4], /* 12/25 K494：小豆坂七本槍の名（伝え） */ ['太原雪斎', 'よう持ちこたえた。三河は、まだこれからじゃ', 3.4]] },
  land: {
    height, muddy: 0.15, groundHalf: Math.round(400 * W), moveLim: Math.round(360 * W),
    paths: [scP([[-260, 120], [-170, 90], [-10, 20], [60, -30]])],
    treeDensity: () => 0.7, clear: (x, z) => [SPAWN, SAKA, HON, ATO].some((p) => Math.hypot(x - p.x * W, z - p.z * W) < 24), trees: 400, tufts: 1800,
  },
});
export default i02_azukizaka1;
