// 毛利家編 八戦目「第二次木津川口の戦い」（天正六年〔1578〕十一月・摂津国 木津川口）。軽い型（light_battle.js）・H3（docs/house_mori.md ②④）・負ける側の物語（K509）
//   史実：織田信長は九鬼嘉隆に命じ、大砲を積んだ鉄張りの大船（鉄甲船）六隻を造らせた。毛利水軍（約六百艘）は木津川口へ再び入ったが、
//   焙烙火矢は鉄の舷に効かず、九鬼の大砲に毛利の舟は砕かれ、毛利水軍は敗れて退いた（『信長公記』A・『多聞院日記』A。数は諸説）。
//   この戦は「勝つ」でなく「生き延びて退く」：鉄甲船の砲を浜で耐え、小船の兵を払い、退き口の舟へ着けば終わり（負けの戦の物語）。調略は無し。
//   湾は織田家編 b_kizugawa.js と同じ（12/14・下の注）。鉄甲船は織田家編の安宅船の形（kizu_bay.js）。字・札・ボタンは足さない
import { lightBattle, uS, uA, uB, busho } from './light_battle.js';
import { kobune } from './props.js';
import { funeJirushi } from './house_gear.js';   // H3 船印（毛利の赤旗・村上の丸に上）
import { kizuBayOda1578, kizuBay1578Guns } from './kizu_bay.js';   // K657② 湾・鉄甲船
import { kizuLand } from './b_kizugawa.js';   // 12/14 織田家編の木津川口と同じ湾（海底・東の砂州・川口）
import { waboku } from './k1225_waboku.js';

// 12/14 同じ戦は同じ型（kaito「なんで織田編と毛利編の木津川が違うの」・docs/same_battle_templates_1214.md）：
//   前は軽い型の浜（海が北・東西に長い浜）に鉄甲船を一列に並べた別の湾だった。今は織田家編 b_kizugawa.js と同じ湾に置く：
//   西が沖（九鬼の大将船と供の大船五艘・滝川の白船は織田家編と同じ所・同じ向き）、東（x>180）が大坂の低い砂州、z≈0 に木津川の川口。
//   毛利の本人は、川口を目指して九鬼の列を抜けた舟が乗り上げた北の砂州で戦い、北の舟溜まりへ退く（段・兵・台詞は前のまま）。
//   段の置き場は前の浜の座標で書き、T で砂州へ移す（前の浜の「沖へ」＝−z を、この湾の「沖へ」＝−x に回す。鏡にはしない）。
//   広げる倍（K834 field_wide）は外した：湾の形が織田家編の実寸で決まり、砂州の道も北へ二百m 余りある
const T = (p) => ({ ...p, x: 220 + (p.z + 74), z: -150 - p.x });
const shoreX = (z) => { let a = 160, b = 330; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (kizuLand(m, z) < -0.5) a = m; else b = m; } return (a + b) / 2; };
// 村上武吉の手は背に村上の丸に上（能島村上の過所船旗。docs/house_gear_1124.md）
const murakamiFlag = (l) => l.map((s) => ({ ...s, o: { ...(s.o || {}), flag: 'murakami' } }));

const MORI = { flag: 'mori', armor: 0x2a2622 };
const ODA = { flag: 'oda', armor: 0x2e2c2a };
const SPAWN = { x: 70, z: -60 };           // 浜（毛利水軍の寄せた所）
const SHORE = { x: 20, z: -52 };           // 鉄甲船の砲の下の浜
const SHORE2 = { x: -30, z: -42 };         // 九鬼の小船の兵が上がる浜
const EXIT = { x: 150, z: -64 };           // 退き口（毛利の舟溜まり）
const YOSE = { x: 46, z: -54 };            // 鉄甲船の脇へ寄せる浜（焙烙を投げる・K652②）
const MID = { x: 100, z: -58 };            // 傷ついた舟を引き揚げる浜（殿・K652②）

function scene(rt) {
  const W = rt.world;
  const at = (x, z) => Math.max(-0.5, W.heightAt(x, z)) + 0.05;
  // 砕かれた毛利の舟（浜に乗り上げて傾く）
  const wreckAt = (i) => { const z = -150 - (40 + i * 9 + ((i * 7) % 3)); return [shoreX(z) - (2 + (i % 2) * 3), z]; };
  for (let i = 0; i < 6; i++) {
    const [x, z] = wreckAt(i);
    try { const b = funeJirushi(kobune(x, at(x, z), z, Math.PI * (0.35 + (i % 4) * 0.12) - Math.PI / 2, 8 + (i % 2)), 8 + (i % 2), i % 2 ? 'murakami' : 'mori'); if (b) rt.scene.add(b); } catch (e) { /* 舟の形が無くても戦は続ける */ }
  }
  // 鉄甲船六隻と滝川の白船：K657②（11/25 わ）織田家編の鉄甲船の形そのまま（kizu_bay.js）。浜の砕かれた舟が二艘燃える。湾の澪標と河口の葦も
  //   12/14：織田家編と同じ所・同じ向き（KZ_FLEET）。葦は砂州の水際、澪標は川口へ入る舟の道
  kizuBayOda1578(rt, shoreX, [wreckAt(0), wreckAt(3)]);
  // 沖の毛利水軍の残りの舟
  for (let i = 0; i < 10; i++) {
    const z = -150 - (20 + i * 18 + ((i * 7) % 5)), x = shoreX(z) - (52 + (i % 3) * 12);
    try { const b = funeJirushi(kobune(x, -0.45, z, ((i * 5) % 7 - 3) * 0.1, 8 + (i % 3)), 8 + (i % 3), i % 3 === 1 ? 'murakami' : 'mori'); if (b) rt.scene.add(b); } catch (e) { /* 同上 */ }
  }
}

// K582（12/3 クラウド kaito2 毎時・1.11 全戦の表で 921秒＝長すぎ（900秒越え））：act bot --mobile 描かずの段の流れで、退き口の浜の受け（段9）が
//   151秒（thick で 95秒＋寄せ待ち）。舟溜まりの浜と退き口の浜の二つの受けに上限 95秒（兵・段・台詞は変えない。u01_fuse と同じ直し）
const CFG = {
  id: 'm08_kizugawa2',
  date: '天正六年（1578）十一月　朝　摂津国 木津川口',
  intro: '織田は鉄を張った大船を造った。毛利水軍は木津川口へ再び入るが、焙烙は鉄の舷に効かない。生きて舟へ戻れ。',
  history: '天正六年（1578）十一月、織田信長は九鬼嘉隆に鉄を張った大船六隻（鉄甲船）を造らせ、大砲を積ませた。毛利水軍は再び六百艘ほどで木津川口へ入ったが、焙烙火矢は鉄の舷に弾かれ、九鬼の大砲は毛利の舟を次々と砕いた。毛利水軍は敗れ、本願寺へ兵糧を入れる事はできなかった（『信長公記』・『多聞院日記』。数は諸説）。',
  sides: { a: { name: '毛利水軍', mon: 'mori', faction: 'mori' }, b: { name: '九鬼嘉隆の軍', mon: 'oda', faction: 'oda' } },
  force: { a: 6000, b: 2500 },
  allyLook: MORI, foeLook: ODA,
  thick: true,
  noMarch: true,
  allyDmg: 0.3,
  foeDmg: 0.85,   // 鉄甲船と鉄砲。第一次より手強い
  minutes: 6,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: Math.PI * 1.5 },
  world: {
    // 12/14：地形は織田家編の湾（kizuLand）。下で height を置き換える。海は西の沖一面と川口の水面
    seed: 1578, time: 'day', fogFar: 300, overcast: true, mist: 0.25,
    //   w は片幅（水面は x≈220 の水際まで）。depth 0＝地面は掘らない（海底と砂州は kizuLand の形のまま。掘ると片幅の二倍まで砂州が下がる）
    sea: [{ pts: [[-150, -420], [-150, 420]], w: 370, depth: 0, still: true, levelAt: () => -0.5 },
      { pts: [[220, 0], [420, 0]], w: 30, depth: 0, still: true, levelAt: () => -0.5 }],   // 川口の水面は沖の水面の端（x≈220）から。重ねると二重に透けて四角く見えた
    groundHalf: 400, moveLim: 390,
    trees: 120, tufts: 1200,
    tint(x, z, h, c) {
      if (h < -0.6) { const k = Math.min(1, (-0.6 - h) / 2); c.setRGB(c.r * (1 - k) + 0.13 * k, c.g * (1 - k) + 0.17 * k, c.b * (1 - k) + 0.2 * k); return; }
      if (h < 1.2) { const k = 0.65; c.setRGB(c.r * (1 - k) + 0.5 * k, c.g * (1 - k) + 0.46 * k, c.b * (1 - k) + 0.4 * k); }
    },
  },
  allies: [
    { name: '村上武吉の手', at: { x: SPAWN.x + 8, z: SPAWN.z + 2 }, list: murakamiFlag([busho('村上武吉'), uS(5), uA(8)]) },
    { name: '乃美宗勝の手', at: { x: SPAWN.x - 10, z: SPAWN.z + 8 }, list: [busho('乃美宗勝'), uS(3), uA(12)] },
    { name: '焙烙衆', at: { x: SPAWN.x + 12, z: SPAWN.z + 10 }, list: [uS(1), uB(8)] },
  ],
  setup: scene,
  update: kizuBay1578Guns,   // K716 見せ場：大型船の舷から鉄砲が鳴る
  steps: [
    // K355（12/05 iMac）：場面は見出しで出す（台詞の字は出ない）。鉄甲船（信長の忍び）
    { kind: 'rest', dur: 14, heal: 0, fn: (r) => r.after(2, () => r.banner('二年後の木津川口', '織田は鉄を張った大船を造り、湾をふさいで待つ')), say: [
      ['村上武吉', '織田の新しい大船は、黒い鉄で覆われておる。焙烙が効くか、試す', 3.6],
      ['乃美宗勝', '前の戦のように、寄せて焙烙を投げ込めばよい。浜から脇へ回れ', 3.4]] },
    // K652②（11/25 Sanae・10分）：毛利水軍はまず寄せて焙烙を投げたが、鉄の舷に弾かれた（『信長公記』A・『多聞院日記』A）
    { kind: 'fight', at: YOSE, obj: '鉄甲船の脇の浜へ寄せ、九鬼の小舟の兵を討つ', title: '寄せ', sub: '焙烙を投げて、鉄の船へ寄せる',
      say: [['村上武吉', '焙烙を投げよ！　小舟の兵を払って、大船の脇へ寄せる', 3.2]],
      foes: [{ name: '九鬼の小舟の先', from: { x: YOSE.x - 10, z: YOSE.z + 14 }, list: [uS(3), uA(14)] }, { name: '九鬼の小舟の鉄砲', from: { x: YOSE.x - 18, z: YOSE.z + 4 }, list: [uS(1), uB(5)] }],
      reward: '九鬼の小舟の兵を払い、鉄甲船の脇へ寄せた' },
    { kind: 'rest', dur: 8, banner: ['燃えぬ船', '淡輪の沖でも、雑賀の鉄砲と焙烙を弾いたという'], say: [
      ['乃美宗勝', '殿、焙烙が弾かれます！　鉄の舷に当たって、燃えませぬ！', 3.4],
      ['村上武吉', '……ならば浜で生き延びよ。負けた戦でも、舟へ帰る者は残さねばならぬ', 3.6]] },
    { kind: 'hold', at: SHORE, label: '砲の下の浜', obj: '鉄甲船の大砲の下、浜で耐える', r: 18, dur: 70,
      title: '鉄甲船', sub: '九鬼の大砲が毛利の舟を砕く',
      say: [['組頭', '伏せよ！　あの大筒は舟を砕く！　浜の窪みに身を寄せろ！', 3.2]],
      waves: [{ t: 8, say: ['九鬼嘉隆', '鉄の舷には何も効かぬ！　寄せる舟は砕け！'], foes: [{ name: '九鬼の鉄砲衆', from: { x: SHORE.x - 6, z: SHORE.z + 34 }, list: [uS(2), uB(8)] }] },
        { t: 24, say: ['九鬼嘉隆', '大筒、放て！　浜の毛利を鉄の玉で砕け！'], foes: [{ name: '九鬼の大筒の脇の鉄砲', from: { x: SHORE.x - 14, z: SHORE.z + 36 }, list: [uB(5)] }] },
        { t: 40, say: ['組頭', '九鬼の小船が浜へ来るぞ！'], foes: [{ name: '九鬼の小船の兵', from: { x: SHORE.x + 12, z: SHORE.z + 34 }, list: [uS(3), uA(12)] }] }],
      reward: '鉄甲船の大砲の下で浜を耐えた' },
    { kind: 'fight', at: SHORE2, obj: '浜へ上がる九鬼の兵を払う', title: '九鬼の兵', sub: '九鬼は浜へ兵を上げて毛利を追う',
      say: [['乃美宗勝', '舟へ戻る道を開け！　浜の九鬼勢を払え！', 3.2]],
      foes: [{ name: '九鬼の本隊', from: { x: SHORE2.x - 6, z: SHORE2.z + 8 }, list: [uS(3), uA(15)] }, { name: '九鬼の弓', from: { x: SHORE2.x - 20, z: SHORE2.z + 4 }, list: [uS(1), uB(6)] }],
      later: [{ t: 40, say: ['組頭', '二の手が来るぞ！'], foes: [{ name: '九鬼の二の手', from: { x: SHORE2.x - 18, z: SHORE2.z + 24 }, list: [uS(2), uA(12)] }] }],
      reward: '浜の九鬼勢を払って退き口を開いた' },
    // K652②：退く毛利の舟の多くが沈み、浜へ上がった兵を九鬼が追った（『信長公記』A）。傷ついた舟を引き揚げる間の殿
    { kind: 'hold', at: MID, label: '舟を引き揚げる浜', obj: '傷ついた舟を引き揚げる間、追う九鬼の兵を受け止める', r: 16, dur: 60, limit: 110,
      title: '殿', sub: '沈みかけた舟から、仲間が浜へ上がる',
      say: [['乃美宗勝', '舟を浜へ引け！　傷を負うた者を先に乗せよ', 3.2]],
      waves: [{ t: 6, say: ['九鬼の侍', '毛利の舟を一艘も帰すな！'], foes: [{ name: '九鬼の追い手', from: { x: MID.x - 44, z: MID.z + 10 }, list: [uS(3), uA(13)] }] },
        { t: 32, say: ['組頭', '岸の上からも来る！'], foes: [{ name: '九鬼の岸の手', from: { x: MID.x - 20, z: MID.z + 40 }, list: [uS(2), uA(10), uB(3)] }] }],
      reward: '傷ついた舟を引き揚げる間、九鬼の追い手を受け止めた' },
    { kind: 'move', at: EXIT, label: '退き口の舟溜まり', obj: '舟溜まりまで走り、舟へ退く', r: 14, max: 140,
      say: [['村上武吉', '本願寺は救えなんだ。だが、毛利の水軍は残す。舟へ走れ！', 3.2]] },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: SHORE.x - 20, z: SHORE.z + 10 }, obj: '浜の砂で、鉄甲船から降りる織田の鉄砲を討つ', max: 100, limit: 90,
      say: [['村上元吉', '大筒の下へ寄せよ', 3.2]],
      foes: [{ name: '織田の鉄砲', from: { x: SHORE.x - 8, z: SHORE.z - 2 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '浜の鉄砲を討った' },
    { kind: 'hold', at: { x: SHORE.x + 60, z: SHORE.z + 0 }, label: '舟溜まりの浜', obj: '舟溜まりの浜で、焙烙の火を消しに来る織田の兵を受け止める', r: 16, dur: 45, limit: 95,
      say: [['見張り', '火を消しに来る！', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '火を消す織田の兵', from: { x: SHORE.x + 72, z: SHORE.z - 12 }, list: [uS(3), uA(9)] }] },
        { t: 22, foes: [{ name: '火を消す織田の兵', from: { x: SHORE.x + 46, z: SHORE.z + 14 }, list: [uS(2), uA(7)] }] }],
      reward: '舟溜まりの浜を守った' },
    { kind: 'fight', at: { x: SHORE.x + 80, z: SHORE.z - 10 }, obj: '傷ついた舟の浜で、追って来る織田の小舟の兵を斬る', max: 100, limit: 90,
      say: [['村上元吉', '舟を守れ', 3.2]],
      foes: [{ name: '追う織田の小舟の兵', from: { x: SHORE.x + 92, z: SHORE.z - 22 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '傷ついた舟の浜を守った' },
    { kind: 'hold', at: { x: SHORE.x + 110, z: SHORE.z - 10 }, label: '退き口の浜で', obj: '退き口の浜で、最後に寄せる織田の兵を受け止める', r: 16, dur: 45, limit: 95,
      say: [['見張り', '最後の寄せじゃ！', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '織田の最後の寄せ', from: { x: SHORE.x + 122, z: SHORE.z - 22 }, list: [uS(3), uA(9)] }] },
        { t: 22, foes: [{ name: '織田の最後の寄せ', from: { x: SHORE.x + 96, z: SHORE.z + 4 }, list: [uS(2), uA(7)] }] }],
      reward: '退き口の浜を守った' },
    { kind: 'fight', at: EXIT, obj: '舟溜まりに迫る九鬼の兵を払い、最後の舟を出す', title: '最後の舟', sub: '舟が出るまで、浜を渡さない',
      say: [['村上武吉', '最後の舟じゃ！　九鬼を浜から払え。払ったら飛び乗れ', 3.2]],
      foes: [{ name: '舟溜まりへ迫る九鬼の手', from: { x: EXIT.x - 30, z: EXIT.z + 16 }, list: [uS(3), uA(13)] }],
      reward: '九鬼の兵を払い、最後の舟を出した' },
  ],
  win: {
    banner: '第二次木津川口の負け', sub: '焙烙は鉄甲船に効かず、毛利水軍は退いた', award: '木津川口の負け戦を生き延びて舟へ退いた',
    say: [['乃美宗勝', '鉄の大船は六つ。九鬼嘉隆が伊勢で造らせたという', 3.4], /* 12/25 K494：九鬼の鉄甲船六隻 */ ['村上武吉', '鉄の船には、焙烙も歯が立たぬ。海は織田のものになった', 3.4],
      ['乃美宗勝', '負けた。だが、お主のような者が舟へ戻ってくれた。それが何より', 3.4],
      ['組頭 与三左', '本願寺は孤立する。これからは、毛利の力も試される', 3.2]],
  },
};
// 段・味方・始まりの置き場を前の浜から砂州へ（T）。向きは沖（西）を見る
CFG.spawn = { ...T(CFG.spawn), heading: Math.PI * 1.5 };
for (const a of CFG.allies) a.at = T(a.at);
const mapFoes = (L) => { for (const f of L || []) if (f.from) f.from = T(f.from); };
for (const s of CFG.steps) {
  if (s.at) s.at = T(s.at);
  mapFoes(s.foes); for (const w of s.waves || []) mapFoes(w.foes); for (const w of s.later || []) mapFoes(w.foes);
}
export const m08_kizugawa2 = lightBattle(CFG);
// 地形：織田家編の湾そのもの（甲板の無い海底と東の砂州）。木は砂州の奥だけ
m08_kizugawa2.world.height = kizuLand;
m08_kizugawa2.world.treeDensity = (x, z) => (kizuLand(x, z) > 1.5 && x > 300 ? 0.25 : 0);
// K1325（12/25）：勝ちの札を締めの見出しに合わせる（k1225_waboku.js・?k1225nw=0 で前）
waboku(m08_kizugawa2, { card: ['第二次木津川口の負け', '焙烙は鉄甲船に効かず、毛利水軍は退いた'] });
export default m08_kizugawa2;
