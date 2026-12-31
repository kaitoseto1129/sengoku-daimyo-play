// 今川家編 一戦目「花倉の乱」（天文五年〔1536〕六月・駿河国 花倉城）。軽い型・K647（docs/house_imagawa.md ⑥）
//   史実：今川氏輝の急死の後、栴岳承芳（のち義元）と玄広恵探が家督を争った。承芳の方は方ノ上城を落とし、花倉城に籠った恵探を攻め、恵探は普門寺で自害した（『今川記』B・藤枝市の解説 C）。
//   帯（obiTick）の見方を教える小さな戦。字・札・ボタンは足さない。
import { uS, uA, uB, busho } from './light_battle.js';
import { gauss } from './bhelp.js';
import { withCastle } from './light_castle.js';
import { HANAKURA_PLAN } from './castles/hanakura.js';   // K656 K657② 12/04 クラウドさ：葉梨の山の土の城（外曲輪・二の曲輪・本曲輪・堀切・柵・櫓・大手の冠木門）
import { imagawaBattle, IMAGAWA, REBEL } from './b_i_common.js';
import { wideOf, wideCfg } from './field_wide.js';
import { K1473 } from './k1473_dan.js';

const SPAWN = { x: -170, z: 90 }, HANA = { x: 50, z: -20 }, KATA = { x: -40, z: 30 }, HON = { x: -115, z: 62 }, ATO = { x: -152, z: 82 };
const FACE = (3 * Math.PI) / 4;
const W = wideOf('i01_hanakura');   // K834 共通の倍（field_wide.js）
const height0 = (x, z) => 3 * Math.sin(x * 0.021 + 1) * Math.cos(z * 0.02) + 10 * gauss(x, z, HANA.x, HANA.z, 1700) + 5 * gauss(x, z, KATA.x, KATA.z, 900);
const height = (x, z) => height0(x / W, z / W);

export const i01_hanakura = withCastle(imagawaBattle(wideCfg(W, {
  id: 'i01_hanakura',
  date: '天文五年（1536）六月　駿河国 花倉城',
  intro: '御屋形様の跡目を、二人の弟が争う。あなたは承芳様の方の足軽。花倉城の恵探を攻める。',
  history: '天文五年（1536）、今川氏輝が急に亡くなり、弟の栴岳承芳と玄広恵探が家を争った（花倉の乱）。承芳の方は方ノ上城を落とし、花倉城を攻めた。恵探は逃れて普門寺で自害し、承芳が今川義元となった（『今川記』B・藤枝市の解説 C）。',
  sides: { a: { name: '栴岳承芳の方', mon: 'imagawa', faction: 'imagawa' }, b: { name: '玄広恵探の方', mon: 'imagawa', faction: 'oda' } },
  force: { a: 1200, b: 500 }, allyLook: IMAGAWA, foeLook: REBEL,
  allyDmg: 0.4, foeDmg: 0.32,   // 12/04 クラウドさ：城の柵で味方が門に詰まり本人が一人で受けるので 0.5→0.32
  friendsSend: 1, minutes: 5,
  // 12/19 クラウドい：K781 左右の翼（sayu_army.js）は、その日先に斬り合った手を先に。物見・守り・殿は動かず二線に立つだけ（?k781sayu=0 で前）
  sayu: {
    first: /恵探の別手/,
    still: (name) => /恵探の殿|方ノ上の守り|花倉の門の守り/.test(name),
  },
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: FACE },
  world: { seed: 1536, time: 'morning', fogFar: 340, mist: true },
  allies: [
    { name: '岡部親綱の手', at: { x: SPAWN.x + 16, z: SPAWN.z - 12 }, face: FACE, list: [busho('岡部親綱'), uS(3), uA(8)] },
    { name: '承芳様の本隊', at: HON, face: FACE, list: [uS(2), uA(8)] },
    { name: '後ろの備', at: ATO, face: FACE, list: [uS(2), uA(6)] },
  ],
  hon: HON, foeFlag: 'imagawa', foeFlags: [{ x: HANA.x - 8, z: HANA.z + 6 }, { x: KATA.x + 6, z: KATA.z + 4 }],
  // K1473：足した段が城の麓→瀬戸谷→普門寺→また城の麓→普門寺と行き来していた（一段 250m 余り）。方ノ上→山裾→外曲輪→門→瀬戸谷→普門寺の道なりに
  k1473: { order: [0, 1, 2, 11, 10, 3, 4, 5, 6, 7, 12, 8, 9, 13] },
  steps: [
    // K355（12/05 iMac）：漫画の場面は見出しで出す。センゴク桶狭間戦記（梅岳承芳の若き日）
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('僧から当主へ', '京の寺で学んだ承芳が、兄の死で家督の争いに立つ')), dur: 9, heal: 0, say: [['岡部親綱', '跡目は承芳様じゃ。花倉の恵探を攻める', 3.4], ['組頭', '金の帯を見よ。前と後ろのつながりじゃ。細うなったら、走って寄せよ', 3.6]] },
    { kind: 'move', at: { x: KATA.x - 14, z: KATA.z + 10 }, label: '方ノ上城の下', obj: '細った帯をたどり、本隊を寄せながら進む', r: 16, max: 100,
      say: [['組頭', '先が伸びた。本隊に寄せと伝えよ', 3.2]] },
    { kind: 'fight', at: KATA, obj: '方ノ上城を守る恵探の手を討つ', title: '方ノ上城', sub: '恵探の方の守り', max: 120, limit: 110,
      say: [['福島の侍', '跡目は恵探様じゃ。通さぬ！', 3]],
      foes: [{ name: '方ノ上の守り', from: { x: KATA.x + 10, z: KATA.z - 10 }, list: [uS(3), uA(12), uB(3)] }],
      later: [{ t: 30, say: ['組頭', '城の裏から出て来た！'], foes: [{ name: '恵探の別手', from: { x: KATA.x + 20, z: KATA.z + 18 }, list: [uS(2), uA(6)] }] }],
      reward: '方ノ上城の守りを破った' },
    { kind: 'move', at: { x: HANA.x - 10, z: HANA.z + 8 }, label: '花倉城', obj: '花倉城の門まで詰める', r: 14, max: 110,
      say: [['岡部親綱', '花倉は近い。押せ。恵探を逃すな', 3.2]] },
    // K652② 足した段（11/25 Sanae・史実の流れの続き）
    { kind: 'fight', at: { x: HANA.x - 8, z: HANA.z + 6 }, obj: '花倉城の門の前で、恵探方の守りを崩す', title: '花倉城', sub: '福島一族の兵が門を固める', max: 120, limit: 120,
      say: [['岡部親綱', '門を破れ！　ここが恵探の最後の城じゃ', 3.2], ['足軽', '昨日まで、同じ殿に仕えておった者を……斬るのか', 3.4]],
      foes: [{ name: '花倉の門の守り', from: { x: HANA.x - 2, z: HANA.z + 4 }, list: [{ type: 'samurai', n: 1, o: { name: '福島の組頭' } }, uS(3), uA(9), uB(3)] }],
      later: [{ t: 30, say: ['福島の侍', '櫓から射よ！'], foes: [{ name: '櫓の弓', from: { x: HANA.x + 10, z: HANA.z - 10 }, list: [uS(1), uB(6)] }] }],
      reward: '花倉城の門を破った' },
    { kind: 'rest', dur: 8, heal: 0.3, say: [['組頭', '帯を見よ。先が伸びた。本隊が門へ着くまで、門の内を守れ', 3.4]] },
    { kind: 'hold', at: { x: HANA.x - 4, z: HANA.z + 2 }, label: '門の内', obj: '門の内で、取り返しに来る恵探方を受け止める', r: 14, dur: 40, limit: 80, title: '門の内', sub: '恵探方が門を取り返しに来る',
      say: [['岡部親綱', '門を渡すな。本隊が来るまでじゃ', 3]],
      waves: [
        { t: 3, foes: [{ name: '恵探方の侍', from: { x: HANA.x + 16, z: HANA.z - 20 }, list: [uS(3), uA(10)] }] },
        { t: 30, say: ['見張り', '曲輪の上からも来る！'], foes: [{ name: '曲輪の兵', from: { x: HANA.x + 24, z: HANA.z }, list: [uS(2), uA(8)] }] }],
      reward: '花倉城の門の内を守った' },
    { kind: 'rest', dur: 8, heal: 0.3, say: [['使番', '恵探様、城を捨てて瀬戸谷の方へ落ちられた由！', 3.2], ['岡部親綱', '追え。普門寺へ入られる前に', 3]] },
    { kind: 'fight', at: { x: 130, z: -70 }, obj: '瀬戸谷へ落ちる恵探を守る殿を討つ', title: '瀬戸谷', sub: '恵探の殿が谷の口を塞ぐ', max: 120, limit: 120,
      say: [['組頭', '帯が細る。走れ。本隊を置いて行くな', 3]],
      foes: [{ name: '恵探の殿', from: { x: 140, z: -80 }, list: [busho('恵探方の侍大将', { mustLive: false, invuln: false }), uS(3), uA(12)] }],
      reward: '瀬戸谷の口で恵探の殿を討った' },
    // K652② 足した段 二（11/25 Sanae・史実の流れの続き）
    { kind: 'hold', at: { x: 150, z: -96 }, label: '普門寺', obj: '恵探の籠った普門寺を囲み、助けに来る福島の残りの兵を受け止める', r: 16, dur: 45, limit: 90, title: '普門寺', sub: '恵探は寺に入った',
      say: [['岡部親綱', '寺は囲んだ。外から来る者を寄せるな', 3]],
      waves: [
        { t: 3, foes: [{ name: '福島の残りの兵', from: { x: 110, z: -140 }, list: [{ type: 'samurai', n: 1, o: { name: '福島の侍' } }, uS(3), uA(12)] }] },
        { t: 22, say: ['見張り', '谷の上からも来る！'], foes: [{ name: '谷の上の恵探方', from: { x: 190, z: -60 }, list: [uS(2), uA(10), uB(3)] }] }],
      reward: '普門寺の囲みを守った' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: HANA.x - 30, z: HANA.z + 22 }, obj: '花倉の外曲輪で、逃げ込む恵探方の足軽を討つ', max: 70, limit: 60,
      say: [['岡部親綱', '外曲輪の柵を越えよ。逃げ込む者を門に入れるな', 3.2]],
      foes: [{ name: '外曲輪の足軽', from: { x: HANA.x - 18, z: HANA.z + 10 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '外曲輪の恵探方を討った' },
    { kind: 'hold', at: { x: HANA.x - 20, z: HANA.z + 40 }, label: '山裾の道で、', obj: '山裾の道で、方ノ上から追って来る恵探方の落武者を受け止める', r: 16, dur: 30, limit: 70,
      say: [['見張り', '方ノ上から落ち武者が来る！　本隊の背を守れ', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '方ノ上の落武者', from: { x: HANA.x - 8, z: HANA.z + 28 }, list: [uS(3), uA(9)] }] },
        { t: 16, foes: [{ name: '方ノ上の落武者', from: { x: HANA.x - 34, z: HANA.z + 54 }, list: [uS(2), uA(7)] }] }],
      reward: '山裾の道を守った' },
    { kind: 'fight', at: { x: HANA.x + 40, z: HANA.z - 50 }, obj: '瀬戸谷の道で、福島の一族の追っ手を討つ', max: K1473 ? 105 : 70, limit: K1473 ? 95 : 60,   // K1473：門の内から城を出て谷まで回る道のり（約190m）に合わせる
     
      say: [['岡部親綱', '福島の一族が谷へ入る。道を塞げ', 3.2]],
      foes: [{ name: '福島一族の追っ手', from: { x: HANA.x + 52, z: HANA.z - 62 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '瀬戸谷の道を押さえた' },
    // K656 K652⑥ 逸話の段（玄広恵探は花倉を落ち、普門寺で自害した（『今川記』B））。本人が斬る。字・札・ボタンは足さない
    { kind: 'fight', at: { x: 150, z: -96 }, obj: '恵探が腹を切る時を稼ぐ近習を斬り伏せる', title: '普門寺', sub: '恵探、普門寺で自害', max: 100, limit: 100,
      say: [['恵探の近習', '恵探様の御自害まで、誰も通すな！', 3], ['組頭', '寺の門を破れ！　恵探を逃すな！', 3]],
      foes: [{ name: '恵探の近習', from: { x: 150 + 12, z: -96 + -14 }, list: [busho('恵探の近習', { mustLive: false, invuln: false, horse: false }), uS(2), uA(8)] }],
      reward: '普門寺の門で恵探の近習を退けた' },
  ],
  win: { banner: '花倉城', sub: '跡目は承芳様に', award: '花倉の乱で花倉城まで詰め、承芳の家督を支えた', say: [['岡部親綱', '恵探は落ちた。これより承芳様は、今川義元じゃ', 3.4], /* 12/25 K494：将軍義晴の偏諱と雪斎の補佐 */ ['岡部親綱', '京の公方様から「義」の一字を賜った。雪斎殿が傍らで支える', 3.8]] },
  land: {
    height, muddy: 0.15, groundHalf: Math.round(400 * W), moveLim: Math.round(360 * W),
    paths: [[[-260, 120], [-170, 90], [-40, 30], [50, -20]].map(([x, z]) => [x * W, z * W])],
    treeDensity: () => 1, clear: (x, z) => [SPAWN, HANA, KATA, HON, ATO].some((p) => Math.hypot(x - p.x * W, z - p.z * W) < 22), trees: 480, tufts: 1700,
  },
})), { plan: HANAKURA_PLAN, at: { x: HANA.x * W, z: HANA.z * W }, lift: 8, team: 1, life: false });   // 前は霧の丘に櫓一つで、どの戦か分からなかった（K657）
// K1473（12/25）：門の内を守った後の段は城の外の瀬戸谷なのに、本人と味方が二の曲輪の柵の角に当たって外へ出られず、任務の相手に会えないまま負けていた。
//   城の内から外へ向かう時は二の曲輪の南の口（本曲輪からは裏の木戸）を通り、外では城の角を回る。攻め入る道は今まで通り
if (K1473) {
  const O = { x: HANA.x * W, z: HANA.z * W };
  const inR = (p, x0, x1, z0, z1) => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1;
  const cross = (a, b) => {   // 線が城の囲い（少し外まで）を横切るか
    const L = Math.hypot(b.x - a.x, b.z - a.z) || 1, n = Math.min(90, Math.ceil(L));   // 一mごと（長い線で角を見落とし、二つの行き先の間を行き来していた）
    for (let i = 1; i < n; i++) if (inR({ x: a.x + (b.x - a.x) * i / L, z: a.z + (b.z - a.z) * i / L }, -8.6, 43, -24.5, 15)) return true;
    return false;
  };
  const C4 = [{ x: -16, z: 19 }, { x: 47, z: 19 }, { x: 47, z: -29 }, { x: -12, z: -29 }];
  const mw0 = i01_hanakura.world.moveWay;
  i01_hanakura.world.moveWay = function (army, u, goal) {
    const g0 = mw0 ? mw0.call(this, army, u, goal) : goal;
    if (!g0 || u.team !== 0) return g0;
    const p = { x: u.pos.x - O.x, z: u.pos.z - O.z }, g = { x: g0.x - O.x, z: g0.z - O.z };
    if (Math.abs(p.x) > 110 || Math.abs(p.z) > 110 || inR(g, -7, 38, -20, 15)) return g0;
    const to = (x, z) => ({ x: x + O.x, z: z + O.z });
    if (inR(p, 16, 35.4, -17.4, 8.6)) return Math.abs(p.x - 26) < 3 ? to(26, 14) : to(26, 4);
    if (inR(p, -5.4, 16.01, -13.4, 12.6)) return Math.abs(p.x - 6) < 3 ? to(6, 18) : to(6, 7);
    if (inR(p, -5.4, 35.4, 8.5, 15.2)) return to(p.x, 19);   // 南の口を出た所
    // 塀と堀の間の細い所（東の堀切・西と北の空堀の内）にはまったら、堀の切れる端へ出る
    if (inR(p, 35.3, 44, -25, 15.2)) return p.z > 12 ? to(p.x, 19) : to(37.2, 14);
    if (inR(p, -12, -5.3, -15, 15.2)) return p.z > 12 ? to(p.x, 19) : to(-7.2, 14);
    if (inR(p, 12, 36, -25, -17)) return to(13, -28);
    if (!cross(p, g)) return g0;
    if (inR(p, -12, 44, 15.1, 17.4)) return to(p.x, 19);   // 塀の端をかすめる帯。十五・二mで東へ折れると柵の端に当たり、百秒 動けずに負けた
    let best = null, bd = 1e9;
    for (const c of C4) {
      const a = Math.hypot(c.x - p.x, c.z - p.z);
      if (a < 3 || cross(p, c)) continue;
      const d = a + Math.hypot(g.x - c.x, g.z - c.z) + (cross(c, g) ? 40 : 0);
      if (d < bd) { bd = d; best = c; }
    }
    return best ? to(best.x, best.z) : g0;
  };
}
export default i01_hanakura;
