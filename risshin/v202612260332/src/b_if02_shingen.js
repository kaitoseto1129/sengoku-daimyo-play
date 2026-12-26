// もしも編 二戦目「信玄、上洛」（元亀四年〔1573〕春・もしも）。軽い型（light_battle.js）。K664・docs/chapter_if.md の頭の 2
//   史実：元亀三年、武田信玄は三方ヶ原で徳川・織田を破って西へ進んだが、病が重くなり、元亀四年四月に没した。武田の上洛は止んだ。
//   もしも：信玄が病に倒れず、美濃へ攻め入る。武田およそ三万が各務原から木曽川を渡り、岐阜を目指す。馬場信春・内藤昌豊は山の手へ回る。
//   自分：織田の足軽（木下秀吉の手・木曽川の渡しの持ち場）。渡し→岐阜の町口→山の手→城の南と退きながら守る。勝ち負けは遊びで決まる。
//   出所：docs/requirements/信玄、上洛（もしも）_15分設計.md（M01〜M10）・布陣図 prototype/tools/fujin_sat_if.py の if02_shingen（新しい場の戦）。
// 作り（12/14 kaito「if のこういうのも、ちゃんと複製でやってるよね」）：同じ木曽川の渡し（河田）の本編、徳川編 k02（b_k02_kawada.js）の戦場を写す。
//   地面（国土地理院の標高）・木曽川の二つの筋と中洲・浅瀬（河田の渡し x −60・東の浅瀬 x 80）は k02 の world を descriptor ごと写す。本編を直せば、このもしもにも入る。
//   向き：北（−z）が美濃・岐阜（織田）、南（+z）が尾張の側の野（三河から回って来た武田）。本人は北岸の柵の内から、渡し→岐阜への道の町口→東の山の手→新加納の先の城下と退きながら守る。
//   前の版（丘と川を新しく書いた形）は git の 12/14 より前。
//   旅の紙 docs/journey/if02_shingen.md。
import { uS, uA, uG, uB, busho } from './light_battle.js';
import { ifLight as lightBattle } from './if_kosa.js';   // kaito 12/14 もしも編の濃さ（共通の手）
import { uView } from './u_view.js';
import { isEn, addEn } from './i18n.js';
import { wallLine } from './bhelp.js';
import { village, makeSimpleBatch, finalizeSimpleBatch } from './props.js';
import { loadBldg } from './props_ext.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { wideOf } from './field_wide.js';
import { k02_kawada } from './b_k02_kawada.js';
import './if02_shingen/senki_fujin.js';   // 12/26 kaito「これちゃんと布陣図通りに出して」：紹介の布陣図の駒を全部、図の場所・向き・厚みで表に（?k1226sk=0 で前）
import { bigStep } from './oogassen.js';   // 12/16 kaito「数人殺しただけなのになんで引くの　大合戦を楽しみたい」：退く前に両軍の本隊の大合戦   // 徳川編の河田（木曽川の渡し）の戦場をそのまま使う
// 12/09 クラウドせ K834（kaito 12/08「全ての合戦場を広く」）：共通の倍（?k824=0 で前）。x,z を持つ座標は wideCfg が掛け、丘・川・道・林の半径・木の空き・遠景・横の合戦・地面と動ける広さはここで通す
const WD = wideOf('k02_kawada');   // k02 の広げ（場所は k02 の物差しで書く）
const K2 = (x, z) => ({ x: x * WD, z: z * WD });
const WK = WD;

const ODA = { flag: 'oda', armor: 0x2c2c30 };
// 12/08 クラウドす（Opus・K781「見渡した左右にも布陣図どおりの軍勢が見え、戦っている事」）：段の寄せだけで、左右が静かだった。
//   if11・if12・if13 と同じ形の軽い大軍の合戦（world.addClash・寄れば本物に替わる・波で押す）を、本人の段の場から九十m より遠くに置く。
//   ① 渡しの南の下手：池田恒興の手×下手を押し渡る穴山・小山田の手（布陣図 fujin_sat_if.py の木曽川の渡しの南の並び）
//   ② 北の尾根の向こう：山の手の報の後（段 8〜）、岩村から来た秋山虎繁の手×柴田勝家の手（布陣図の「岩村から」）
//   ?k781if02=0 で前のまま
const K781IF02 = typeof location === 'undefined' || !/[?&]k781if02=0(&|$)/.test(location.search);
const sideClash = (rt, o, A, B) => {
  try {
    const c = rt.world.addClash?.({ rt, play: (k, p, v) => rt.army.play(k, p, v), smoke: (x, y, z, fx, fz) => rt.army.smoke(x, y, z, fx, fz),
      gap0: 26, noRout: true, surge: { k: 'B', every: 45, count: 160, flank: 0.3 }, ...o,
      A: { team: 0, faction: A.flag, ...A }, B: { team: 1, faction: B.flag, ...B } });
    c?.go?.();
    return c;
  } catch (e) { console.warn('sideClash', e); return null; }
};
const TAKEDA = { flag: 'takeda', armor: 0x502b24 };
const SPAWN = K2(-40, -82);       // 北岸の柵の内の木下の手の陣（k02 の木造長政の旗本の後ろ）
const WATASHI = K2(-60, -30);     // 河田の渡しの北の岸（k02 の北岸の守り）
const KISHI = K2(-60, -20);       // 渡しの岸の際（押し返す所）
const MACHI = K2(-112, -112);     // 岐阜への道の町口（米野村の北）
const YAMA = K2(36, -140);        // 山の手の道（東の浅瀬から回った馬場・内藤の道）
const SHIRO = K2(-84, -168);      // 新加納の先、岐阜城の南の城下の持ち場

// 12/25 JPjoy（#3 M07「町口を、柵と家並みを楯に守れ」の場所に柵も家も無かった。k02 の柵と村は k02 の setup の中で、写した world には入らない）：
//   今ある柵（bhelp.js wallLine）と村（props.js village）を町口に置く。武田の来る南に柵の並び（道と本人の退いて来る筋は口を開ける）、
//   北に道を挟んで家並み。道（k02 の ROUTE）は町口の真ん中を南北に通る。?if02machi=0 で前
const IF02MACHI = typeof location === 'undefined' || !/[?&]if02machi=0(&|$)/.test(location.search);
// 12/25 JPjoy（関所の重さ）：町口の柵二列と村二つは形と材質が同じ物を別々に描いていた。束ねて描く回数だけ減らす（形・置き場・壊れ方・当たりは同じ）。?if02tabane=0 で前
const IF02TABANE = typeof location === 'undefined' || !/[?&]if02tabane=0(&|$)/.test(location.search);
// 二つの村の同じ材質の形（素材の民家・裏板と格子・畑の畝・木）を一つの形に。世界の座標の物だけ（壁の LOD は村の高さで古びが変わるので束ねない）
function tabaneVillages(rt, vs) {
  const by = new Map();
  for (const v of vs) for (const m of v.children) {
    if (!m.isMesh || !m.visible || m.position.lengthSq()) continue;
    // 木と畑の畝の材質は村ごとに作られる（中身は同じ）。ほかは同じ材質の物どうしだけ
    const kind = m.material.customProgramCacheKey() === 'village-tree-backlit' ? 'tree' : m.userData.passable ? 'crop' + m.material.side : m.material.uuid;
    const key = kind + ':' + m.castShadow + m.receiveShadow;
    let a = by.get(key); if (!a) by.set(key, (a = [])); a.push(m);
  }
  for (const list of by.values()) {
    if (list.length < 2) continue;
    const g = mergeGeometries(list.map((m) => m.geometry));
    if (!g) continue;
    const a = list[0], one = new THREE.Mesh(g, a.material);
    one.castShadow = a.castShadow; one.receiveShadow = a.receiveShadow; one.userData = { ...a.userData };
    rt.scene.add(one);
    for (const m of list) { m.removeFromParent(); m.geometry.dispose(); }
  }
}
function machiguchi(rt) {
  if (!IF02MACHI) return;
  const x = MACHI.x, z = MACHI.z + 11;   // 柵は持ち場の輪（半径十六）の内の南。守る側は後ろに立つ
  try {
    const batch = IF02TABANE ? makeSimpleBatch() : null;   // 二列を同じ束へ
    const fence = { team: 0, hp: 600, ...(batch ? { meshOpt: { batch } } : {}) };
    wallLine(rt, [[x - 25, z], [x - 7, z]], fence);
    wallLine(rt, [[x + 9, z], [x + 27, z]], fence);
    if (batch) finalizeSimpleBatch(rt, batch);
  } catch (e) { console.warn(e); }
  // 家は柵から二十歩ほど後ろ。道の西と東に三軒ずつ（東へ走る次の段の筋は家並みの南）
  try {
    const vs = [[-20, 1573], [26, 1574]].map(([dx, seed]) => village(rt.world, MACHI.x + dx, MACHI.z - 22, { n: 3, r: 12, fields: 0, bamboo: 0, smoke: 0, seed, groundedHomes: true }));
    for (const v of vs) rt.scene.add(v);
    // 素材の民家は読み終えてから村に入る（village の中の待ちの後に呼ばれる）
    if (IF02TABANE) loadBldg()?.then(() => { if (vs.every((v) => v.parent)) tabaneVillages(rt, vs); }).catch((e) => console.warn(e));
  } catch (e) { console.warn(e); }
}

const OBJ = [
  '木曽川の渡しへ移り、持ち場に付け',
  '渡しで武田の物見を退けよ',
  '木曽川の渡しで、渡河の先手を止めよ',
  '森長可の手と並び、渡しの寄せ手を押し返せ',
  '両軍の本隊が川でぶつかる。本隊の真ん中で斬り合え',
  '殿に加わり、岐阜の町口へ退け',
  '岐阜の町口を、柵と家並みを楯に守れ',
  '山の手へ走れ：馬場・内藤が後ろへ回った',
  '山の手の道で、回り込む馬場・内藤の手を止めよ',
  '岐阜城の南の城下へ移れ',
  '城下の持ち場を守り抜け',
];

if (isEn()) addEn([
  ['信玄、上洛', 'Shingen Marches on Kyoto'], ['美濃国 木曽川・岐阜（もしも）', 'Kiso River & Gifu, Mino (What if)'],
  ['元亀四年（1573）春　朝靄　美濃国 木曽川の渡し（もしも）', 'Genki 4 (1573), spring. Morning haze. Kiso River ford, Mino (What if)'],
  ['織田の軍', 'Oda army'], ['武田信玄の軍', 'Takeda Shingen\'s army'],
  ...OBJ.map((t, i) => [t, ['Move to the Kiso River ford and take your post', 'Drive off the Takeda scouts at the ford', 'Stop the vanguard crossing at the Kiso ford', 'Push back the attackers at the ford beside Mori Nagayoshi', 'The two main armies clash at the river. Fight in the thick of it', 'Join the rearguard and fall back to the Gifu town gate', 'Hold the Gifu town gate behind the fence and houses', 'Run to the hill road: Baba and Naito have come around behind', 'Stop Baba\'s and Naito\'s flanking men on the hill road', 'Move to the castle town south of Gifu Castle', 'Hold your post in the castle town to the end'][i]]),
]);

export const if02_shingen = lightBattle({
  id: 'if02_shingen',
  setup(rt) { uView(rt, [[-84 * WD, -230 * WD, 'oda', Math.PI, 160]], [[-20 * WD, 170 * WD, 'takeda'], [40 * WD, 190 * WD, 'takeda']]); machiguchi(rt); },   // 北に岐阜の城と織田の後詰・南の野に諏訪法性の旗の本隊の遠景
  date: '元亀四年（1573）春　朝靄　美濃国 木曽川の渡し（もしも）',
  intro: '史実では、信玄は病に倒れ、西へは来なかった。もしも倒れなかったら。春の朝、木曽川の向こうに武田の旗が並ぶ。',
  history: '史実では、元亀三年（1572）に武田信玄は三方ヶ原で徳川・織田を破って西へ進んだが、病が重くなり、元亀四年（1573）四月に没した。もしも信玄が病に倒れず、美濃へ攻め入っていたら。武田は木曽川を渡って岐阜を目指し、馬場信春・内藤昌豊は山の手へ回る。勝ち負けは遊びで決まる。',
  sides: { a: { name: '織田の軍', mon: 'oda', faction: 'oda' }, b: { name: '武田信玄の軍', mon: 'takeda', faction: 'takeda' } },
  force: { a: 20000, b: 30000, la: 0.2, lb: 0.25 },
  allyLook: ODA, foeLook: TAKEDA,
  thick: false,   // 波は段ごとに書く（武田は南の岸から渡って来る）
  allyDmg: 0.3,
  friendsSend: 1,
  minutes: 12,
  playerTaken: 0.4,
  restHp: 0.8,
  stepLimit: 110,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: 0 },   // 南（木曽川）を向く
  world: { seed: 1573 },   // 下で徳川編の河田の world に置き換える
  sayu: {
    first: /山県|武田の物見|武田の先手|武田の騎馬|馬場|内藤/,
    still: (name) => /武田信玄|諏訪法性|織田信忠/.test(name),
  },
  allies: [
    { name: '木下秀吉の手', at: { x: SPAWN.x - 10, z: SPAWN.z + 10 }, list: [busho('木下秀吉'), uS(3), uA(12)] },
    { name: '河尻秀隆の手', at: { x: SPAWN.x + 16, z: SPAWN.z + 14 }, list: [busho('河尻秀隆'), uS(2), uA(12)] },
    { name: '森長可の手', at: { x: WATASHI.x + 40, z: WATASHI.z - 10 }, list: [busho('森長可'), uS(3), uA(12)] },
    { name: '渡しの鉄砲衆', at: { x: SPAWN.x + 4, z: SPAWN.z + 4 }, list: [uS(1), uG(8)] },
    { name: '氏家直元・稲葉一鉄の手', at: { x: YAMA.x + 10, z: YAMA.z - 16 }, stay: true, list: [busho('稲葉一鉄'), uS(3), uA(12)] },
    { name: '織田信忠の旗本', at: { x: SHIRO.x - 16, z: SHIRO.z - 10 }, fixed: true, stay: true, list: [busho('織田信忠'), uS(4), uA(10)] },
  ],
  // 12/17 kaito（spawn_1216_186「兵の湧き方」：物見の槍足軽が渡しの本人の目の前に湧いた）：段の寄せは対岸の奥の見えない所から押し寄せる（light_battle.js farSpawn）
  farSpawn: true,
  steps: [
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('木曽川の渡し', '春の朝靄の向こう、各務原に武田の旗が並ぶ')), dur: 12, heal: 0, say: [
      ['木下秀吉', '信玄が来おった。病で倒れたと聞いたが、嘘であったか', 3.4],
      ['組頭', '川の音しか聞こえぬ。……あの旗の数を見よ', 3.2]] },
    // M01
    { kind: 'move', at: WATASHI, label: '木曽川の渡し', obj: OBJ[0], r: 12, max: 70,
      say: [['組頭', '渡しの岸へ。浅瀬を見張れ', 3]] },
    // M02
    { kind: 'fight', at: WATASHI, obj: OBJ[1], title: '物見', sub: '浅瀬に武田の物見が出る',
      say: [['見張り', '浅瀬に人影！　武田の物見じゃ！', 3.2]],
      foes: [{ name: '武田の物見', from: { x: WATASHI.x + 6, z: WATASHI.z + 10 }, list: [{ type: 'samurai', n: 1, o: { name: '武田の物見の組頭' } }, uS(2), uA(10)] }],
      later: [{ t: 40, say: ['見張り', '物見の後ろから、もう一手渡ってくる！'], foes: [{ name: '武田の物見の二の手', from: { x: WATASHI.x - 10, z: WATASHI.z + 14 }, list: [uS(2), uA(10)] }] }],
      reward: '渡しで武田の物見を退けた' },
    // M03 本戦第一の山場
    { kind: 'hold', at: WATASHI, label: '渡し', obj: OBJ[2], r: 16, dur: 80, title: '渡河', sub: '山県昌景の先手が、旗と水しぶきで川面を埋める',
      say: [['木下秀吉', '川の中で止めよ。岸へ上げたら終わりじゃ', 3.2]],
      waves: [
        { t: 4, say: ['見張り', '赤備えじゃ！　山県の手が川へ入る！'], foes: [{ name: '山県昌景の先手', from: { x: WATASHI.x - 6, z: WATASHI.z + 34 }, list: [{ type: 'samurai', n: 1, o: { name: '山県の侍大将' } }, uS(3), uA(14)] }] },
        { t: 34, say: ['組頭', '下手からも渡ってくる！'], foes: [{ name: '武田の先手の二の手', from: { x: WATASHI.x + 26, z: WATASHI.z + 34 }, list: [{ type: 'samurai', n: 1, o: { name: '武田の二の手の組頭' } }, uS(3), uA(12)] }] },
        { t: 58, say: ['鉄砲頭', '対岸から鉄砲！　伏せよ！'], foes: [{ name: '武田の鉄砲', from: { x: WATASHI.x - 24, z: WATASHI.z + 30 }, list: [uS(1), uA(6), uG(5)] }] }],
      reward: '渡しで武田の先手を止めた' },
    // M04
    { kind: 'fight', at: KISHI, obj: OBJ[3], title: '押し返し', sub: '武田の本隊が渡り始め、渡しの一部が取られる',
      say: [['森長可', '鬼武蔵が来たぞ！　押し返せ！', 3], ['組頭', '森様の手と並べ。岸の際まで押せ', 3]],
      foes: [{ name: '武田勝頼の手', from: { x: KISHI.x - 4, z: KISHI.z + 8 }, list: [{ type: 'samurai', n: 1, o: { name: '勝頼の手の組頭' } }, uS(3), uA(16)] }],
      later: [{ t: 40, say: ['見張り', '次の手が渡ってくる！　穴山の手じゃ！'], foes: [{ name: '穴山信君の手', from: { x: KISHI.x + 16, z: KISHI.z + 14 }, list: [uS(3), uA(12)] }] }],
      reward: '渡しの寄せ手を押し返した' },
    // 12/16 大合戦（kaito「プレイヤーは大合戦を楽しみたい」）：織田の本隊二万と武田の本隊三万が木曽川の岸で正面からぶつかる。退くのはその後、押し崩されて
    ...[bigStep({ at: { x: KISHI.x, z: KISHI.z - 6 }, dir: { x: 0, z: 1 }, obj: OBJ[4], foe: '武田', label: '本隊の前',
      title: '大合戦', sub: '織田二万と武田三万、木曽川の岸で本隊どうしがぶつかる',
      names: ['山県昌景の赤備え', '武田勝頼の本隊', '穴山信君の本隊', '武田信廉の手', '武田の騎馬', '武田信豊の手', '信玄の旗本', '武田の後の手'],
      allies: [{ name: '柴田勝家の手', busho: '柴田勝家' }, { name: '丹羽長秀の手', busho: '丹羽長秀' }],
      say: [['柴田勝家', '本隊が着いたぞ！　ここで武田を川へ叩き返す！', 3.4], ['木下秀吉', '総がかりじゃ！　柴田様の手と並べ！', 3.2]],
      shouts: [['見張り', '武田の本隊じゃ！　川を埋めて押してくる！'], ['組頭', '右からも渡ってくる！　列を崩すな！'], ['見張り', '丹羽様の手が押されておる！　加われ！'],
        ['組頭', 'まだ来る！　武田の新手じゃ！'], ['見張り', '諏訪法性の旗が前へ出た！　信玄の旗本の総がかりじゃ！']],
      kuzure: true, reward: '木曽川の大合戦で、武田の本隊と斬り結んだ' })].filter(Boolean),
    { kind: 'rest', dur: 6, heal: 0.35, say: [['使番', '本隊が押し崩された！　渡しはもう持たぬ、岐阜の町口へ退けとの下知！', 3.4], ['組頭', '武田は数が違う……退け、退け！', 3]] },
    // M05 町口への退き（殿）
    { kind: 'move', at: MACHI, label: '岐阜の町口', obj: OBJ[5], r: 14, max: 100,
      say: [['組頭', '振り返るな。だが置いて行かれるな！', 3.2], ['町人', '武田が来る！　逃げよ、逃げよ！', 3]],
      ambush: { foes: [{ name: '追いすがる武田の足軽', noMap: true, from: { x: MACHI.x + 10, z: MACHI.z + 40 }, list: [uS(1), uA(8)] }] } },
    // M06
    { kind: 'hold', at: MACHI, label: '岐阜の町口', obj: OBJ[6], r: 16, dur: 80, title: '町口', sub: '家並みの間に、武田の騎馬が迫る',
      say: [['木下秀吉', 'ここを抜かれれば町が焼ける。家並みを楯にせよ', 3.4]],
      waves: [
        { t: 4, say: ['見張り', '武田の騎馬じゃ！　町へ入る！'], foes: [{ name: '武田の騎馬', from: { x: MACHI.x - 8, z: MACHI.z + 34 }, list: [{ type: 'samurai', n: 1, o: { name: '武田の騎馬の組頭' } }, uS(4), uA(8)] }] },
        { t: 38, say: ['組頭', '家の陰から槍が来る！'], foes: [{ name: '小山田信茂の手', from: { x: MACHI.x + 24, z: MACHI.z + 30 }, list: [uS(3), uA(14)] }] },
        { t: 62, say: ['見張り', '町の東の口から、また騎馬！'], foes: [{ name: '武田の騎馬の二の手', from: { x: MACHI.x - 20, z: MACHI.z + 34 }, list: [uS(3), uA(10)] }] }],
      reward: '岐阜の町口を守った' },
    // M07 山の手の報（E-02）
    { kind: 'move', at: YAMA, label: '山の手の道', obj: OBJ[7], r: 14, max: 100,
      say: [['使番', '山の手に武田！　馬場と内藤が後ろへ回りましたぞ！', 3.4], ['組頭', '後ろじゃと……走れ！', 3]] },
    // M08 山の手の防ぎ（E-03 秋山の別働の報）
    { kind: 'hold', at: YAMA, label: '山の手の道', obj: OBJ[8], r: 16, dur: 80, title: '山の手', sub: '稲葉一鉄・氏家直元の手と、山際の細い道で',
      say: [['稲葉一鉄', '道が細い。ここなら数は役に立たぬ。止めよ', 3.2]],
      waves: [
        { t: 4, say: ['見張り', '馬場信春の手じゃ！'], foes: [{ name: '馬場信春の手', from: { x: YAMA.x + 34, z: YAMA.z - 20 }, list: [{ type: 'samurai', n: 1, o: { name: '馬場の侍大将' } }, uS(3), uA(14)] }] },
        { t: 36, say: ['使番', '岩村から秋山虎繁の手も来るとの報せ！　内藤の手が続く！'], foes: [{ name: '内藤昌豊の手', from: { x: YAMA.x - 20, z: YAMA.z - 34 }, list: [{ type: 'samurai', n: 1, o: { name: '内藤の手の組頭' } }, uS(3), uA(14)] }] },
        { t: 60, say: ['組頭', '尾根から弓じゃ！　身を低くせよ！'], foes: [{ name: '内藤の弓', from: { x: YAMA.x + 10, z: YAMA.z - 36 }, list: [uS(2), uA(6), uB(4)] }] }],
      reward: '山の手で馬場・内藤の手を止めた' },
    { kind: 'rest', dur: 6, heal: 0.35, say: [['組頭', '山の手は止めた。城の南へ戻れ。最後の持ち場じゃ', 3.2]] },
    // M09
    { kind: 'move', at: SHIRO, label: '岐阜城の南の城下', obj: OBJ[9], r: 14, max: 90,
      say: [['織田信忠', '城下を焼かせるな。日が落ちるまで持て', 3.2]] },
    // M10
    { kind: 'hold', at: SHIRO, label: '城下の持ち場', obj: OBJ[10], r: 16, dur: 70, title: '城下', sub: '金華山の影が伸びる。武田の最後の寄せ',
      say: [['組頭', '最後じゃ。ここを抜かせなければ、武田は川を越えられぬ', 3.2]],
      waves: [
        { t: 4, say: ['見張り', '武田の寄せが城下へ！'], foes: [{ name: '武田の城下への寄せ', from: { x: SHIRO.x + 10, z: SHIRO.z + 36 }, list: [{ type: 'samurai', n: 1, o: { name: '武田の侍大将' } }, uS(3), uA(14)] }] },
        { t: 36, say: ['組頭', 'もう一手！　踏ん張れ！'], foes: [{ name: '武田の後の手', from: { x: SHIRO.x - 24, z: SHIRO.z + 30 }, list: [uS(3), uA(12), uB(3)] }] }],
      reward: '城下の持ち場を守り抜いた' },
  ],
  win: {
    banner: '岐阜城下', sub: '武田は木曽川の向こうへ引き始めた。岐阜城は持ちこたえた', award: '信玄の寄せから岐阜を守った',
    say: [['見張り', '諏訪法性の旗が、川の向こうへ退いてゆく……', 3.2],
      ['木下秀吉', '上洛はまだ止まってはおらぬ。だが今日は、岐阜を守った', 3.4]],
  },
});
// K780 の終の逆寄せ（取って返す新手）は、武田の来る南の四十m 先から立てる
// 徳川編の河田の地面・木曽川・浅瀬・道をそのまま使う（getter も写すため descriptor ごと）
if02_shingen.world = Object.defineProperties({}, Object.getOwnPropertyDescriptors(k02_kawada.world));
if (k02_kawada.timeslip) if02_shingen.timeslip = k02_kawada.timeslip;
if02_shingen.moshimo = true;
if02_shingen.k780WavePlace = (rt, p) => ({ x: p.x + 6, z: p.z + 40 });   // 武田の来る南から
export default if02_shingen;
