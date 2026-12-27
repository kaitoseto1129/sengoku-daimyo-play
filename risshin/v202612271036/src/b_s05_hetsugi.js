// 島津家編 五戦目「戸次川の戦い」（天正十四年〔1586〕十二月・豊後国 戸次川）。軽い型（light_battle.js）・H3（docs/house_shimazu.md ②④⑤）
//   史実：豊臣方の先遣隊（仙石秀久・長宗我部信親・十河存保ら約六千）が戸次川を渡って鶴賀城を救おうとし、島津家久の約一万二千が、
//   先手の偽りの退きと左右の林の伏兵（釣り野伏せ）で挟んで破った。信親・存保は討ち死に（『元親記』B・『上井覚兼日記』A。兵数は諸説）。
//   豊臣編 t06（b_t06_hetsugi.js・docs/fujin/t06_hetsugi.md）の側を入れ替えた作り。三拍の手は tsuri_nobuse.js（木崎原と同じ）。字・札・ボタンは足さない。
import { lightBattle, uS, uA, uG, busho } from './light_battle.js';
import { tsuriNobuse } from './tsuri_nobuse.js';
import { foe, wave, fightS, holdS, moveS, restS, boss } from './house_steps.js';
import { uB } from './light_battle.js';
import { takatoMemCap } from './takato/memcap.js';
import { wideOf } from './field_wide.js';   // K659：携帯の本物の兵の上限
import { enemyGroup } from './bhelp.js';
import { dress } from './b_k_help.js';
import { hetsugiField, HETSUGI_WORLD, HETSUGI_TIMESLIP, HETSUGI_AT, HETSUGI_ARMY, hetsugiSide, t06_hetsugi } from './b_t06_hetsugi.js';   // K651：豊臣編の戸次川の戦場をそのまま使う（素材は写さない）

// 11/25 K651（kaito「長宗我部の戸次川…既存のやつの立場を入れ替えるだけでできるやつはそうしよう」）：
//   前の別の戦場（手書きの丘と北の細い川）をやめ、豊臣編 t06 の戸次川（大野川・鶴賀城・中津留の河原・左右の林・家久の本陣）を hetsugiField で建てる。
//   遊ぶ側は伊集院久宣の先手（囮）の足軽。豊臣勢は +z（渡る前の岸）から浅瀬を渡って来る。行き先は戸次川の戦場の物差し（HETSUGI_AT）で置く。
// K652⑥（その戦の逸話を本人がやる段）：本人が囮になって当たり、背を向けて林の間まで退き、向き直って挟む＝釣り野伏せ（tsuri_nobuse.js の三拍）
const SHIMAZU = { flag: 'shimazu', armor: 0x1c1a1a };
const TOYOTOMI = { flag: 'toyotomi', armor: 0x3a4a5a };
// 12/09 クラウドさ K834：戦場（t06）と布陣表は t06 の倍で広がったのに、この紙の手書きの持ち場が前の物差しのままだった→t06 と同じ倍で通す（?k824=0 で前）
const WK = wideOf('t06_hetsugi');
const P = (x, z) => ({ x: x * WK, z: z * WK });
const fw = (name, x, z, list) => foe(name, x * WK, z * WK, list);
const AT = HETSUGI_AT, FX = AT.ford.x, RZ = AT.riverZ(FX);
// 12/24 クラウドさ（K717 見せ場「渡り返す」）：下の瀬の二組は上限150（K1270）で零〜二人しか出ず、渡り返す兵が見えなかった（描かず・段を飛ばして 豊臣勢 0・殿 2）。
//   根白坂と同じ共通の capKeep で書いた人数を出す（?k1224s05=0 で前）
const K1224S05 = !(typeof location !== 'undefined' && /[?&]k1224s05=0(&|$)/.test(location.search));
const CK = (o) => (K1224S05 ? { ...o, capKeep: o.list.reduce((a, e) => a + (e.n ?? 1), 0) } : o);
// 12/25 クラウドさ（K717 戸次川 流れ①「豊臣・四国勢が渡河」）：開けの台詞「豊臣・四国の軍勢が戸次川を渡ってくる！　浅瀬に旗が並んでおる」の十二秒、
//   本人の二百二十m 内に豊臣方が一人も居なかった（描かず 1〜16秒 敵0）→開けの段の始めに、上の瀬（FORD）の向こう岸に仙石の先手（次の段の敵・十四人）と
//   仙石の渡る備（侍一・足軽七）を立て、浅瀬を渡って手前の河原へ歩かせる（戦わず討たれず＝渡るのを見せる）。次の段で先手は段の敵として起こし（adopt）、
//   渡る備も一緒に寄せて来る（兵の数は先手の十四人が同じ・足すのは八人）。?k1225s05=0 で前
const K1225S05 = K1224S05 && !(typeof location !== 'undefined' && /[?&]k1225s05=0(&|$)/.test(location.search));
const SPAWN = { x: FX + 10 * WK, z: RZ - 46 * WK };                 // 鶴賀城の下の囲みの陣の前（伊集院の先手）
const STRIKE = { x: FX + 2 * WK, z: RZ - 24 * WK };                 // 浅瀬を渡って来る仙石の先手に当たる河原
const KILL = { x: AT.ring.x, z: AT.ring.z };              // 中津留の河原の林の間（包みが閉じる所）
const LURE = { x: AT.ring.x, z: AT.ring.z - 22 * WK };         // 退いて引く所（林の間の奥）
const TAISHO = { x: AT.ring.x - 10 * WK, z: AT.ring.z + 30 * WK };  // 長宗我部信親が踏みとどまる所
const GROVE_L = { x: AT.woods[0].x + 24 * WK, z: AT.woods[0].z - 2 * WK }, GROVE_R = { x: AT.woods[1].x - 24 * WK, z: AT.woods[1].z + 2 * WK };   // 西の林（新納）・東の林（豊久）の縁

const CHASE = [
  { name: '仙石秀久の先陣', from: { x: FX - 4 * WK, z: RZ - 30 * WK }, list: [uS(2), uA(14)] },
  { name: '長宗我部信親の二陣', from: { x: FX + 6 * WK, z: RZ - 14 * WK }, list: [uS(2), uA(12)] },
  { name: '十河存保の三陣', from: { x: FX - 2 * WK, z: RZ + 4 * WK }, list: [uS(2), uA(12)] }];

// K661：豊臣編の布陣で持ち場に置いた名のある将の組（信親・十河）を、その段の敵として起こす（同じ将を二人立てない）。
//   豊臣編では筋書きで死なない（invuln）が、島津の側の筋では討つ相手なので外す（史実も二人とも討ち死に）
const wake = (key) => (rt) => {
  const g = rt.flags[key];
  if (!g || !g.count || g.routed) return null;
  g.fixed = false; g.guard = false; g.noHunt = false; g.noAllyGoal = false;
  for (const u of g.units) if (u.type === 'busho') u.invuln = false;
  return g;
};

export const s05_hetsugi = lightBattle({
  id: 's05_hetsugi',
  date: '天正十四年（1586）十二月　夕　豊後国 戸次川',   // K651：豊臣編と同じ夕の戸次川
  intro: '豊臣の先遣の兵六千が、戸次川を渡って鶴賀城を救おうとしている。島津家久の手は、わざと退いて誘う。',
  history: '天正十四年（1586）十二月、豊臣方の仙石秀久・長宗我部信親・十河存保らの先遣隊約六千が戸次川を渡って鶴賀城を救おうとした。島津家久は先手の伊集院久宣に偽りの退きをさせて川を渡らせ、左右の林に伏せた新納大膳亮と島津豊久の手で挟んで破った。信親・存保は討ち死にし、仙石秀久は逃げ延びた。釣り野伏せの代表の例（兵の数は諸説ある）。',
  sides: { a: { name: '島津家久の手', mon: 'shimazu', faction: 'shimazu' }, b: { name: '豊臣の先遣隊', mon: 'toyotomi', faction: 'toyotomi' } },
  force: { a: 12000, b: 6000, la: 0.06, lb: 0.5 },   // K652①：討ち取りに合わせて少しずつ。島津の損は少なく、豊臣の先遣は半ばが崩れる
  allyLook: SHIMAZU, foeLook: TOYOTOMI,
  allyDmg: 0.2,   // 11/25 K651：act bot 202秒・討ち取り2（味方が先に斬り尽くした）→味方の刃を弱め、受けの段に新手（thick）
  thick: true,
  friendsSend: 2,
  minutes: 6, playerTaken: 0.38,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: 0 },
  world: { seed: 1586, time: 'dusk', winter: true },   // 下で豊臣編の戸次川の world に置き換える（K651）
  allies: [
    { name: '島津家久の旗本', at: { x: SPAWN.x - 8, z: SPAWN.z - 6 }, list: [busho('島津家久'), uS(4), uA(8)] },
    { name: '囮の足軽（伊集院の手）', at: { x: SPAWN.x + 8, z: SPAWN.z - 2 }, list: [uS(1), uA(10), uG(3)] },
  ],
  steps: [
    // K355（12/05 iMac）：漫画の場面は見出しで出す。センゴク権兵衛9・10（戸次川）
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('待てとの下知', '秀吉は本隊を待てと命じた。先遣隊は戸次川へ向かう')), dur: 12, heal: 0, say: [
      ['見張り', '豊臣・四国の軍勢が戸次川を渡ってくる！　浅瀬に旗が並んでおる', 3.4],
      ['島津家久', '豊臣の先遣は六千。鶴賀城を囲むわしらを、川の向こうから見ておる', 3.6],
      ['島津家久', '左右の林に新納と豊久を伏せた。伊集院の手が当たって退き、敵に川を渡らせよ', 3.8],
      ['組頭', '退く時は振り向くな。林の間まで走れ。そこで向き直る', 3.2]] },
    { kind: 'fight', at: STRIKE, obj: '川を渡った仙石の先手に当たる', title: '戸次川', sub: '川を渡る豊臣の先手',
      say: [['仙石の侍', '島津の囲みが薄いぞ！　押せ、鶴賀城を救え！', 3]],
      foes: [{ name: '豊臣の先手', ...(K1225S05 ? { adopt: (rt) => wadeLive(rt, 0) } : {}), from: { x: STRIKE.x - 4 * WK, z: STRIKE.z + 12 * WK }, list: [uS(2), uA(12)] },
        ...(K1225S05 ? [{ name: '仙石の渡る備', adopt: (rt) => wadeLive(rt, 1), from: { x: STRIKE.x + 6 * WK, z: STRIKE.z + 16 * WK }, list: [uS(1), uA(7)] }] : [])],
      max: 90, reward: '豊臣の先手に当たった' },
    { kind: 'move', at: LURE, label: '林の間', obj: '退いて、豊臣勢を林の間まで引く', r: 10, max: Math.round(100 * WK),
      say: [['島津家久', '引け！　林の間まで引け！', 3], ['仙石の侍', '島津が崩れたぞ！　追え、手柄は今じゃ！', 3.2]] },
    { kind: 'hold', at: KILL, label: '林の間', obj: '向き直って待ち、追ってきた豊臣勢を挟む', r: 16, dur: 70, title: '伏せ', sub: '林の間で向き直る',
      say: [['島津家久', '向き直れ！　ここで待て。まだじゃ', 3]],
      waves: [{ t: 0, foes: CHASE.map((c, i) => ({ ...c, adopt: (rt) => rt.flags.kzChase?.[i] })) },
        { t: 45, say: ['長宗我部の侍', '後ろの備も渡れ！　島津は小勢じゃ！'], foes: [{ name: '豊臣の後陣', from: { x: KILL.x + 8 * WK, z: KILL.z + 50 * WK }, list: [uS(2), uA(14)] }] }],
      reward: '林の間で豊臣勢を挟んだ' },
    { kind: 'fight', at: TAISHO, obj: '長宗我部信親の備を崩す', title: '長宗我部信親', sub: '信親が踏みとどまる', max: 140,
      say: [['島津家久', '大将格はそこじゃ！　押せ！', 3]],
      foes: [{ name: '長宗我部信親の備', adopt: wake('nobu'), from: { x: TAISHO.x, z: TAISHO.z + 10 * WK }, list: [{ type: 'samurai', n: 1, o: { name: '長宗我部信親', horse: true } }, uS(3), uA(12)] }],
      later: [{ t: 30, say: ['長宗我部の侍', '若殿を守れ！　旗本、前へ！'], foes: [{ name: '信親の旗本', from: { x: TAISHO.x - 14 * WK, z: TAISHO.z + 20 * WK }, list: [uS(3), uA(10)] }] }],
      reward: '長宗我部信親の備を崩した' },
    // K652②（11/25 kaito「全部の戦を10分ぐらいに。15分楽しめる質」）：段を足す（史実の流れ・house_steps.js）
    restS([['島津家久', '信親を討った。十河の手がまだ残る。一つも逃がすな', 3.2]]),
    fightS(P(-20, -60), '十河存保の手を崩す', '十河存保', '讃岐の十河が踏みとどまる', [['組頭', '十河の旗じゃ！　押し包め！', 3]],
      [{ ...fw('十河存保の手', -30, -44, [boss('十河存保'), uS(2), uA(12)]), adopt: wake('sogo') }], { later: [wave(28, '仙石の侍', '十河殿を助けよ！', [fw('十河の旗本', -44, -60, [uS(2), uA(8)])])], reward: '十河存保の手を崩した' }),
    holdS(P(30, -40), '中津留の河原', '河原を守り、川を渡り返そうとする仙石の手を受ける', '仙石の返し', '仙石の兵が河原へ返す', [['組頭', '仙石が返してきた！　河原を渡すな！', 3], ['島津家久', '来た時と同じ川を、今度は必死に渡り返しておる。逃がすな', 3.4]],
      [wave(0, '仙石の侍', '道を開け！　川を渡らせよ！', [fw('仙石の返しの手', 20, -4, [uS(2), uA(12)])]), wave(30, '仙石の侍', '横から回れ！', [fw('仙石の横の手', 56, -10, [uS(2), uA(10)])]),
        wave(52, '仙石の侍', '鉄砲、撃て！', [fw('仙石の鉄砲', -6, -8, [uS(1), uA(6), uG(3)])])], { reward: '仙石の返しを受けきった' }),
    // K652⑥（逸話の段・11/25 ネ三）：家久は旗本を率い、渡り返して逃げる仙石の旗本の将に自ら当たった（『上井覚兼日記』A の合戦記の線。細部は推）。出所は journey s05
    fightS(P(-30, -30), '逃げる仙石の旗本の将に、旗本で斬り込む', '家久の旗本', '仙石の旗本の将が殿を立てる', [['島津家久', '仙石の旗本を逃がすな！　大将首を取れ！', 3]],
      [fw('仙石の旗本の手', -36, -22, [busho('仙石の旗本の将', { horse: false }), uS(1), uA(6)])], { reward: '仙石の旗本の将を討った' }),
    fightS(P(-60, -16), '渡河の最中で混乱する下の瀬で、渡り返す豊臣勢を追い崩す', '下の瀬', '豊臣勢が下の瀬へ逃げる', [['島津家久', '川へ追い落とせ！', 3]],
      [CK(fw('下の瀬の豊臣勢', -70, 4, [uS(2), uA(12)]))], { later: [wave(26, '仙石の侍', '殿を府内へ！', [CK(fw('下の瀬の殿', -50, 10, [uS(2), uA(8)]))])], reward: '戸次川から豊臣勢を追った' }),
    // K674（11/26・一戦10任務）：史実の流れの続きの段
    fightS(P(-70, -6), '追い崩した豊臣勢の殿の旗を討つ', '殿の旗', '逃げる豊臣勢の殿が旗を立てる', [['島津家久', '殿の旗が立っておる。あれを倒せ', 3]],
      [fw('豊臣勢の殿', -84, 8, [uS(2), uA(10)])], { reward: '豊臣勢の殿の旗を討った', limit: 100 }),
    holdS(P(20, -50), '戸次川の河原', '追撃を終え、戸次川の河原で日暮れまで陣を固める', '河原の陣', '勝った陣を固める', [['島津家久', '勝ったと思うな。河原を固めよ', 3]],
      [wave(2, '豊臣方の侍', '一太刀報いよ！', [fw('豊臣方の残り', 10, -80, [uS(2), uA(8)])])], { dur: 40, limit: 90, reward: '河原の陣を固めた' }),
  ],
  update: tsuriNobuse({
    look: SHIMAZU, kill: KILL, chase: CHASE,
    groves: [{ p: GROVE_L, name: '新納の伏兵（西の林）', list: [uS(3), uA(12), uG(3)] }, { p: GROVE_R, name: '豊久の伏兵（東の林）', list: [uS(3), uA(12), uG(3)] }],
    cry: [['島津家久', '今じゃ！　川を背に挟め！', 2.6], ['長宗我部の侍', '林に伏兵！　渡るのではなかった！', 3]],
  }),
  win: {
    banner: '戸次川の勝ち', sub: '誘って挟み、先遣隊を破った', award: '戸次川で豊臣の先遣隊を挟んで破った',
    say: [['組頭', '豊臣の若い大将が討たれた。敵が川へ崩れていく', 3.2],
      ['島津家久', '退いて、待って、挟む。島津の戦は変わらぬ', 3.4],
      ['組頭', '仙石は海を渡って讃岐まで逃げたそうな。十河存保も討たれた', 3.6], ['島津家久', '信親殿の亡骸は、土佐の使いに丁重に返せ。見事な若武者であった', 4], /* 12/25 K494：仙石の逃げ・十河の討死・信親の亡骸を返す */ ['島津家久', '皆、ようやった。鶴賀城の囲みへ戻るぞ', 3]],
  },
});
// K651：豊臣編の戸次川の地面・大野川・浅瀬・林・道をそのまま使う（getter も写すため descriptor ごと）
s05_hetsugi.world = Object.defineProperties({}, Object.getOwnPropertyDescriptors(HETSUGI_WORLD));
s05_hetsugi.timeslip = HETSUGI_TIMESLIP;
s05_hetsugi.mapNorth = Math.PI * 1.5;   // 実の北はゲームの −x（豊臣編と同じ）
// 戦場を建てる（豊臣編の戸次川と同じ所）→ 軽い型の setup（島津の組・段）
// 11/30 K661（kaito 11/25「戦場は交換できているが、兵の布陣とか仕組みを全部コピーしないと」・docs/k651_howto.md の六の型）：
//   豊臣編の両軍の布陣（HETSUGI_ARMY）を側を入れ替えて同じ所・同じ数で置く＝北の岸の仙石・信親・十河・元親の備と旗本・戸次統常の手・
//   四国の槍組・手勢、鶴賀城の城兵、伊集院の備と旗本・先手の四組（本人の味方）・城を囲む島津の五組、布陣の表（FUJIN.s05_hetsugi）。
//   豊臣編の筋（渡り→包み→救援→退き）は四国の衆の本人の物なので使わず、島津の本人の段はこの紙の段。信親・十河の段は置いた組を起こす（wake）
s05_hetsugi.sideFlip = true;
{ const P = { x: t06_hetsugi.spawn.x, z: t06_hetsugi.spawn.z }; s05_hetsugi.lazyFrom = () => P; }   // 布陣の表の備は豊臣編の本人の出る所から測って立てる＝豊臣編と同じ時に同じ備
{ const s0 = s05_hetsugi.setup; s05_hetsugi.setup = function* (rt) {
  hetsugiSide(true);   // K661：豊臣方 team 1・島津方 team 0
  yield* hetsugiField(rt);
  yield* HETSUGI_ARMY.all(rt);
  HETSUGI_ARMY.hold(rt);   // 四国の衆は北の岸の持ち場で待つ（段の敵が起こすまで）
  yield;
  s0.call(this, rt);
}; }
// K661・K659：豊臣編の布陣を足した分、携帯で本物の兵が 250 を越える（描かず 開戦 362）→豊臣編と同じ間引きを一秒ごとに
// K659（11/30 stall_kick 係 Mac）：豊臣編の間引き（memTrim）は t06 の段を前に作った物で、s05 の携帯の一秒ごとの数えで 1〜159秒 257〜289 が残った
//   （本人から百m 外で持ち場に待つ四国の旗本・手勢・統常の手 14〜16人ずつ）。共通の上限（takatoMemCap）も重ね、見えない所で待つ名の無い兵を外して 250 の内へ
// K661（12/01 stall_kick 係 iMac）：六の型に分けた後、信親・十河の組は北の岸の持ち場（段の場所から川を挟んで 150〜180m）で待ち、
//   その段が来て初めて歩き出すので、段の敵が着くまで一分ほど空き、400秒で段4（分ける前 段5）に遅れた。
//   一つ前の段のうちに、下の浅瀬（FORD2）を渡って段の場所の手前まで歩かせておく（史実も信親・十河は川を渡って来た）。段が来たら adopt が起こす
// 開けの渡り（K1225S05）：[組の名, 向こう岸の x のずれ（倍の前）, 着く所, 並び]
//   先手は岸を上がって次の段の持ち場へ。渡る備は瀬の中ほどで足を止めて並び（浅瀬に旗が並ぶ）、次の段が始まると瀬を上がって寄せて来る＝本人が河原へ寄る頃にまだ水の中に居る
const WADE = [['豊臣の先手', -3, 14, { x: STRIKE.x - 4 * WK, z: STRIKE.z + 12 * WK }, [uS(2), uA(12)]], ['仙石の渡る備', 5, 9, null, [uS(1), uA(7)]]];
function wadeLive(rt, i) { rt.flags._s05WadeOff = true; const g = rt.flags.s05Wade?.[i]; if (!g || !g.count || g.routed) return null; g.noAI = false; g.noHunt = false; for (const u of g.units) { u.noTarget = false; u.invuln = false; } return g; }
function wadeGo(rt) {
  const F = rt.flags;
  if (!K1225S05 || F._s05Wade || !rt.army || (F.step || 0) > 0) return;
  F._s05Wade = true; F.s05Wade = [];
  const fd = AT.ford;
  for (const [name, dx, back, to0, list] of WADE) {
    try {
      const x = Math.max(fd.x - fd.w * 0.7, Math.min(fd.x + fd.w * 0.7, fd.x + dx * WK)), to = to0 || { x, z: AT.riverZ(x) - 1 };
      const g = enemyGroup(rt, { name, faction: 'toyotomi', flag: TOYOTOMI.flag, anchor: { x, z: AT.riverZ(x) + back * WK }, facing: Math.PI, width: 4,
        order: 'move', aggro: 0, seekRange: 0, noHunt: true, noRout: true, fullStrength: true, popOk: true, capKeep: list.reduce((a, e) => a + (e.n ?? 1), 0) }, dress(list, TOYOTOMI));   // capKeep：本物の兵の上限（units.js 150）で組が二人に削られないよう、書いた人数まで
      g.dest = { x: to.x, z: to.z }; g.march = false; g.stay = false; g.fixed = false; g.guard = false;
      g.noSleepFar = true; g._s05mid = { x: to.x, z: to.z };   // 遠い組を眠らせる枠空け（real_focus.js sleepFarFor）が、渡る途中の組を三人まで減らした（描かず 十二秒目 十四→三・八→三）
      F.s05Wade.push(g);
    } catch (e) { /* 組が立たなくても戦は続ける */ }
  }
}
// 渡る間は戦わない・討たれない（開けの休みの段だけ）。次の段（先手に当たる）が始まると adopt が起こす。間引きからは段の間ずっと外す
function wadeTick(rt) {
  const F = rt.flags; if (!F.s05Wade?.length) return;
  const on = !F._s05WadeOff && (F.step || 0) === 0;
  for (const g of F.s05Wade) {
    if (!g.count) continue;
    for (const u of g.units) if (u.alive) {
      u.keep = true;   // 遠くで待つ名の無い兵の間引き（takatoMemCap）が、渡って来る組を本人の百m 外で消さない
      if (on) { u.noTarget = true; u.invuln = true; u.target = null; u.atk = null; }
    }
  }
  // 渡る備は次の段が始まっても、本人が瀬の九十m 内に来るか二十五秒経つまで瀬の中ほどに並んで待つ（段の始めにすぐ上がると、本人が河原へ寄る頃には水の中に誰も居なかった）
  const B = F.s05Wade[1];
  if (!on && B && B.count && !B.routed && !F._s05BGo) {
    const P = rt.player?.u, w = B._s05w || (B._s05w = { t: rt.t || 0, at: B.anchor ? { ...B.anchor } : null, mid: B._s05mid });
    if (!w.at && B.anchor) w.at = { ...B.anchor };
    if ((P && Math.hypot(P.pos.x - AT.ford.x, P.pos.z - AT.riverZ(AT.ford.x)) < 90) || (rt.t || 0) - w.t > 25) {
      F._s05BGo = true; B.stay = false; B.fixed = false; B.noFrontline = false; B.order = 'attack'; B.aggro = 14; B.seekRange = 60; B.noHunt = false; if (w.at) B.anchor = w.at; B.dest = null;
    } else {
      B.order = 'hold'; B.stay = true; B.fixed = true; B.noFrontline = true; B.anchor = w.mid; B.dest = null; B.aggro = 0; B.seekRange = 0; B.noHunt = true;
      for (const u of B.units) if (u.alive && !(u.target && u.target.isPlayer)) { u.target = null; u.atk = null; }   // 河原の味方へ寄って行かない（本人に斬り掛かられた時だけ受ける）
    }
  }
  if (!on && (F.step || 0) >= 2) F.s05Wade = [];
}
const PRE = [
  { key: 'nobu', at: 2, to: { x: TAISHO.x, z: TAISHO.z + 10 * WK } },   // 林の間で待つ段の間に、信親の段の場所へ
  { key: 'sogo', at: 3, to: P(-30, -44) },                    // 信親の段の間に、十河の段の場所へ
];
const FORD2_P = { x: HETSUGI_AT.ford2.x, z: AT.riverZ(HETSUGI_AT.ford2.x) };
function preMarch(rt) {
  const F = rt.flags;
  for (const p of PRE) {
    const g = F[p.key];
    if (!g || !g.count || g.routed || (F.step ?? 0) < p.at || g.order === 'attack') continue;
    const c = g.anchor || g.center(); if (!c) continue;
    const st = g._k661pre || (g._k661pre = { leg: c.z > FORD2_P.z + 4 ? 0 : 1 });
    if (st.leg === 2) continue;
    if (st.leg === 0 && Math.hypot(c.x - FORD2_P.x, c.z - FORD2_P.z) < 6) st.leg = 1;
    if (st.leg === 1 && Math.hypot(c.x - p.to.x, c.z - p.to.z) < 6) { st.leg = 2; g.order = 'hold'; g.dest = null; g.stay = true; continue; }
    const to = st.leg === 0 ? FORD2_P : p.to;
    g.fixed = false; g.stay = false; g.guard = false; g.noHunt = true; g.order = 'move'; g.march = false;
    if (!g.dest || g.dest.x !== to.x || g.dest.z !== to.z) g.dest = { x: to.x, z: to.z };
  }
}
// K717⑪（要件書 戸次川の見せ場「川を渡って攻めてきた敵が、今度は同じ川を必死に渡り返す」）：
//   崩れた豊臣方の組は、近い敵から離れる向き（河原の下手へ散る）でなく、来た浅瀬（上の瀬 FORD か下の瀬 FORD2 の近い方）へ駆け込み、
//   川を渡って北の岸（+z）の向こうへ逃げる。兵ごとに瀬の幅の内で筋を分ける（一列に並ばない）。?k1224s05=0 で前
function fleeBack(rt) {
  const A = rt.army, me = rt.player?.u; if (!A || !me) return;
  // 下の瀬の段（⑨渡河の最中で混乱）の組は（前の段のうちに湧いて当たり始めるので段の番号では絞らない）、三分の一ほど討たれた所で隊ごと背を向ける（一人になるまで粘らせない＝十人ほどが瀬を渡り返すのが見える）
  for (const g of A.groups) {
    if (g.routed || g.team === me.team || !g.count || !/^下の瀬/.test(g.name || '')) continue;
    const n0 = g.initial || g.units.length, al = g.units.filter((u) => u.alive).length;
    if (n0 >= 6 && al <= n0 * 0.65 && al >= 3) { g.routed = true; g.order = 'flee'; g.noRout = false; g.morale = 0; g.focus = null; g.dest = null; g.path = null; }
  }
  for (const g of A.groups) {
    if (!g.routed || g._s05back || g.team === me.team || g.civ || !g.count) continue;
    g._s05back = true;
    const c = g.center(); if (!c) continue;
    const rz = AT.riverZ(c.x);
    if (c.z > rz + 6) continue;   // もう北の岸に居る組はそのまま退く
    const fd = Math.abs(c.x - AT.ford.x) / AT.ford.w <= Math.abs(c.x - AT.ford2.x) / AT.ford2.w ? AT.ford : AT.ford2;
    const half = fd.w * 0.6, fx = Math.max(fd.x - half, Math.min(fd.x + half, c.x)), frz = AT.riverZ(fx);
    let i = 0;
    for (const u of g.units) {
      if (!u.alive || u.isPlayer) continue;
      const off = ((u.id * 0.61803398875) % 1 - 0.5) * 2 * half * 0.8, x = Math.max(fd.x - half, Math.min(fd.x + half, fx + off));
      u.fleePath = [...(c.z < frz - 10 ? [[x, frz - 10]] : []), [x, frz], [x + off * 0.3, frz + 14 * WK], [x + off * 0.6, frz + 60 * WK]]; u.fleePathIdx = 0; i++;
    }
    g.fleeSet = true; g.noRally = true; g.fleeDir = { x: 0, z: 1 };
    if (i >= 4 && !rt.flags._s05backSaid && rt.flags.step >= 2) { rt.flags._s05backSaid = true; rt.after(1.5, () => rt.say('島津家久', '見よ、渡って来た川を、今度は渡り返して逃げてゆく', 3.4)); }
  }
}
{ const u0 = s05_hetsugi.update; s05_hetsugi.update = function (rt, dt) { u0?.call(this, rt, dt); try { wadeGo(rt); wadeTick(rt); } catch (e) { /* そのまま */ } try { preMarch(rt); } catch (e) { /* そのまま */ } if (K1224S05) { try { fleeBack(rt); } catch (e) { /* そのまま */ } } try { HETSUGI_ARMY.trim(rt, dt); } catch (e) { /* そのまま */ } try { takatoMemCap(rt, dt, { cap: 250, loFar: 100, behindR: 25 }); } catch (e) { /* そのまま */ } }; }
export default s05_hetsugi;
