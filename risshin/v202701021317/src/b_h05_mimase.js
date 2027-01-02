// 北条家編 八戦目「三増峠の戦い」（永禄十二年〔1569〕十月六日・相模国 三増峠）。軽い型（light_battle.js）・K647（docs/house_hojo.md ②'）
//   武田編 d03_mimasetoge の同じ戦の、北条の側（氏照・氏邦の手）。
//   史実：小田原から帰る武田を、北条氏照・氏邦が三増峠で待ち伏せた。武田は荷駄を守らせつつ、山県昌景の別手を志田峠から北条の背へ回して挟み、北条は崩れた。
//   武田方も浅利信種が討死した。氏康・氏政の本隊は間に合わなかった（『甲陽軍鑑』B・愛川町の解説 C）。
//   主人公は氏照の手。①峠から荷駄の列を突く ②坂で武田の押し返しを受ける ③背に回った赤備えを受けて、味方を半原へ退かせる（負け戦の殿）
import { lightBattle, uS, uA, uG, uB, busho } from './light_battle.js';
import { wideOf, wideCfg } from './field_wide.js';
import { MIMASE_LAND, MIMASE_ARMY, konidaDress } from './b_d03_mimasetoge.js';   // K651：武田編 d03 の三増峠の地面をそのまま使う（同じ戦は一つの戦場に）
import { waboku } from './k1225_waboku.js';
// 11/25 K651（kaito「家どうしの同じ戦も一つの戦場に。良い方を元にする」）：前の別の地面（峠が +z）をやめ、武田編 d03 の三増峠（峠が −z・
//   麓 +z から峠道が上がる）に載せた。北条の陣は峠の上、武田の荷駄は峠道の中ほど。前の段の向きは z を裏返して写した（段・台詞・数は同じ）

const HOJO = { flag: 'hojo', armor: 0x2a2f3a };
const TAKEDA = { flag: 'takeda', armor: 0x502b24 };
const SPAWN = { x: 0, z: -40 };       // 三増峠の上の北条の陣
const KONIDA = { x: -14, z: 64 };     // 峠道の荷駄の列（d03 の峠道の折れ目）
const SAKA = { x: -10, z: 20 };       // 北条の陣の下の坂
const SHINGARI = { x: 20, z: -4 };    // 半原へ退く道（峠の東の肩）

// 12/08 K834 クラウドれ：共通の倍（field_wide.js）。段・味方・敵の座標は wideCfg、地面は d03 と同じく MIMASE_LAND を倍で通す。?k824=0 で前
const W = wideOf('h05_mimase');

export const h05_mimase = lightBattle(wideCfg(W, {
  id: 'h05_mimase',
  date: '永禄十二年（1569）十月六日　晴れ　相模国 三増峠',
  intro: '小田原から退く武田の列を、氏照様の手で追う。峠の下で追いつくが、勝つ戦ではない。崩れずに退くのが手柄。',
  history: '永禄十二年（1569）、小田原から甲斐へ帰る武田信玄の軍を、北条氏照・氏邦が三増峠で待ち伏せた。信玄は山県昌景の別手を志田峠から北条の背へ回して挟み、北条は崩れた。氏康・氏政の本隊は間に合わなかった。武田方でも浅利信種が討死した。',
  sides: { a: { name: '北条氏照・氏邦の軍', mon: 'hojo', faction: 'hojo' }, b: { name: '武田信玄の軍', mon: 'takeda', faction: 'takeda' } },
  force: { a: 20000, b: 20000 },
  allyLook: HOJO, foeLook: TAKEDA,
  friendsSend: 2,
  minutes: 6,
  playerTaken: 0.45,   // 信長で出陣の試し（act bot の一回目）でも倒れ切らないように（h02 より寄せが厚い戦が多い）
  // 12/17 クラウドへ：K781 左右の翼（sayu_army.js）は、その日先に斬り合った手を先に。物見・守り・殿は動かず二線に立つだけ（?k781sayu=0 で前）
  sayu: {
    first: /北条の先手|武田の加勢|武田の追手|赤備えの二の手/,
    still: (name) => /荷駄の守り/.test(name),
  },
  spawn: { x: 0, z: 112, heading: Math.PI },
  world: W > 1 ? {
    ...MIMASE_LAND, marchMist: 0, sky: { clearAir: true },
    hills: MIMASE_LAND.hills.map(([x, z, r, h]) => [x * W, z * W, r * W, h]),
    paths: MIMASE_LAND.paths.map((q) => ({ ...q, pts: q.pts.map(([x, z]) => [x * W, z * W]) })),
    groves: MIMASE_LAND.groves.map((g) => ({ ...g, r: g.r * W })),
    groundHalf: Math.round(200 * W), moveLim: Math.round(185 * W),
  } : { ...MIMASE_LAND, marchMist: 0, sky: { clearAir: true } },   // 11/26 せ：晴れの日。北条は峠で待つ側なので武田の進軍の朝靄（d03 の marchMist）は掛けず、荷駄の列が霞に消えないように
  setup: (rt) => { konidaDress(rt, SPAWN.x * W, (SPAWN.z - 6) * W, W); },
  stepLimit: 75,

  allies: [
    { name: '北条氏照の手', at: { x: 14, z: 118 }, list: [busho('北条氏照'), uS(3), uA(14)] },
    { name: '北条氏邦の手', at: { x: -16, z: 120 }, list: [busho('北条氏邦'), uS(3), uA(14)] },
    // K661：d03 の東の林の北条の鉄砲衆（浅利信種を撃った手）と同じ所・同じ数（前は荷駄の西に uS1 uG8 だけ）
    { name: '北条の鉄砲衆', at: { ...MIMASE_ARMY.hojoGuns.at }, list: [{ type: 'samurai', n: 1, o: { name: '北条の鉄砲頭 富永' } }, ...MIMASE_ARMY.hojoGuns.list()] },
    { name: '北条の先手', at: { x: KONIDA.x + 12, z: KONIDA.z - 26 }, face: 0, list: [uS(2), uA(12)] },
  ],
  steps: [
    // K721（11/26）要件書の流れ：①武田の後ろを追う ②退却列を見つける ③峠下で攻撃 ④武田の殿と交戦 ⑤北条が押す ⑥武田が陣を立て直す ⑦山側から別働隊 ⑧側面が崩れる ⑨追撃が逆に潰される ⑩崩れずに退く
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので センゴク権兵衛15（北条五代）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('三増の待ち伏せ', '氏照と氏邦が峠に伏せ、帰る武田を待つ')), dur: 12, heal: 0, say: [
      ['北条氏照', '武田が小田原から退いた。逃がすな、後ろを追え', 3.2],
      ['北条氏邦', '荷駄を連れた列じゃ。足は遅い。峠の下で追いつく', 3.2]] },
    { kind: 'move', at: { x: 2, z: 96 }, label: '武田の後ろ', obj: '退く武田の列の後ろを追う', r: 12, max: 100,
      say: [['組頭', '土煙が上がっておる。武田の後ろじゃ', 3]] },
    { kind: 'move', at: { x: -10, z: 78 }, label: '退却列', obj: '峠道を上がる武田の退却列を見つける', r: 12, max: 100,
      say: [['物見', '荷駄が峠道に伸びておる！　武田の殿は薄いぞ', 3]] },
    { kind: 'fight', at: KONIDA, limit: 150, obj: '峠の下で追いつき、武田の殿と荷駄を突く', title: '追いつく', sub: '荷駄の列が峠道に伸びている',
      say: [['組頭', '荷駄を奪え！　武田の冬の兵糧じゃ！', 3]],
      // K661：d03 の荷駄の守り（uS3 uA16）と武田の鉄砲衆（八挺）を同じ数で（前は uS2 uA10・鉄砲0）
      foes: [{ name: '荷駄の守り', from: { x: KONIDA.x, z: KONIDA.z - 10 }, list: [busho('武田の侍大将', { mustLive: false, invuln: false }), ...MIMASE_ARMY.konida()] },
        { name: '武田の鉄砲衆', from: { x: KONIDA.x - 10, z: KONIDA.z - 22 }, list: MIMASE_ARMY.guns() }],
      later: [{ t: 34, say: ['武田の侍', '荷駄を守れ！　一俵も渡すな！'], foes: [{ name: '武田の加勢', from: { x: KONIDA.x + 24, z: KONIDA.z - 20 }, list: [uS(1), uA(8)] }] }],
      reward: '武田の殿と荷駄の列を突いた' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: KONIDA.x + 14, z: KONIDA.z + -12 }, obj: '荷駄の横で、殿を務める武田の足軽と斬り合う', limit: 90,
      say: [['組頭', '荷駄を護る武田の足軽じゃ。槍を揃えよ', 3.2]],
      foes: [{ name: '荷駄を護る武田の足軽', from: { x: KONIDA.x + 22, z: KONIDA.z + -22 }, list: [uS(2), uA(10)] }],
      reward: '荷駄を護る武田の足軽を破った' },
    { kind: 'fight', at: { x: -10, z: 40 }, limit: 110, obj: '勢いに乗って坂を押し上げ、武田の後備えを押す', title: '押す', sub: '北条の勢いが武田の殿を押す',
      say: [['北条氏照', '押せ！　武田は退く足じゃ！', 3]],
      // K661：坂の中ほどの武田の本隊は d03 と同じ所・同じ数（uS3 uA24。前は後備え uS2 uA10）
      foes: [{ name: '武田の本隊', from: { ...MIMASE_ARMY.hontai.at }, list: MIMASE_ARMY.hontai.list() }],
      reward: '武田の後備えを押した' },
    { kind: 'hold', at: SAKA, label: '坂の上', obj: '坂で陣を立て直した武田の備を受け止める', r: 16, dur: 80, title: '立て直し', sub: '馬場信春の備が陣を立て直す',
      say: [['北条氏照', '武田が踏みとどまった。押し返してくるぞ！', 3]],
      waves: [
        { t: 4, say: ['武田の侍', '坂を上がれ！　北条を峠から落とせ！'], foes: [{ name: '馬場信春の備', from: { x: SAKA.x - 6, z: SAKA.z - 40 }, list: [{ type: 'samurai', n: 1, o: { name: '武田の組頭 土屋' } }, uS(3), uA(20)] }] },
        // K652⑥ 逸話の段：武田の左の備を率いた浅利信種は、北条の鉄砲に当たって討死した（『甲陽軍鑑』B）。本人は鉄砲衆の前で、浅利の手を受けて斬る
        { t: 40, say: ['組頭', 'あの指物は浅利信種じゃ！　鉄砲衆、狙え！　わしらは槍で止めよ！'], foes: [{ name: '浅利信種の手', from: { x: SAKA.x + 30, z: SAKA.z - 30 }, list: [busho('浅利信種', { mustLive: false, invuln: false }), uS(1), uG(6), uA(4)] }] }],
      reward: '坂で立て直した武田の備を受け止めた' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: SAKA.x + -18, z: SAKA.z + -12 }, obj: '山側の林から別働隊の鉄砲が撃ちかける。林の武田の兵を討て', limit: 90,
      say: [['組頭', '鉄砲を構える武田の兵じゃ。槍を揃えよ', 3.2]],
      foes: [{ name: '鉄砲を構える武田の兵', from: { x: SAKA.x + -26, z: SAKA.z + -22 }, list: [uS(2), uA(8), uG(3)] }],
      reward: '鉄砲を構える武田の兵を破った' },
    { kind: 'hold', at: SHINGARI, label: '退く道', obj: '山側から現れた赤備えに側面を突かれ、崩れる味方を支える', r: 16, dur: 70, title: '側面が崩れる', sub: '志田峠から山県昌景の赤備えが現れた',
      say: [['物見', '後ろに赤い旗！　山県の赤備えじゃ！', 3], ['北条氏照', '……挟まれた。半原へ退け。殿を頼む', 3.2]],
      waves: [
        { t: 4, say: ['山県昌景', '赤備え、背から突け！'], foes: [{ name: '山県昌景の赤備え', from: { x: SHINGARI.x + 44, z: SHINGARI.z - 36 }, list: [{ type: 'samurai', n: 1, o: { name: '武田の組頭 広瀬' } }, uS(3), uA(18)] }] },
        { t: 36, foes: [{ name: '赤備えの二の手', from: { x: SHINGARI.x - 40, z: SHINGARI.z - 40 }, list: [uS(2), uA(12)] }] }],
      reward: '殿を務め、味方を半原へ退かせた' },
    // K652② 足した段（11/25 Sanae・史実の流れの続き）
    { kind: 'rest', dur: 8, heal: 0.35, say: [
      ['使番', '浅利信種、鉄砲に当たって討死！　されど赤備えが峠を回り込みまする', 3.4],
      ['北条氏照', '追うつもりが追われる側じゃ。崩れる前に半原へ退く。払いながら下れ', 3.4]] },
    { kind: 'fight', at: { x: 46, z: -40 }, limit: 140, obj: '追う側が追われる側に。半原への道で、追って来る武田の手を払う', title: '退き口', sub: '武田の追手が峠の肩を越える',
      say: [['組頭', '振り向いて一度だけ突け。追手が止まる', 3]],
      foes: [{ name: '武田の追手', from: { x: 34, z: -24 }, list: [{ type: 'samurai', n: 1, o: { name: '武田の組頭' } }, uS(3), uA(16)] }],
      later: [{ t: 28, say: ['見張り', '赤備えの騎馬じゃ！'], foes: [{ name: '赤備えの騎馬', from: { x: 70, z: -20 }, list: [{ type: 'cavalry', n: 4 }, uS(2), uA(8)] }] }],
      reward: '半原への道で武田の追手を払った' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: 62, z: -54 }, obj: '半原への道の辻で、先回りする武田の足軽を討て', limit: 90,
      say: [['組頭', '先回りする武田の足軽じゃ。槍を揃えよ', 3.2]],
      foes: [{ name: '先回りする武田の足軽', from: { x: 70, z: -64 }, list: [uS(2), uA(10)] }],
      reward: '先回りする武田の足軽を破った' },
    { kind: 'hold', at: { x: 66, z: -84 }, label: '半原の口', obj: '半原の口で、軍が崩れ切らぬよう味方が退き終えるまで武田を受け止める', r: 16, dur: 70, title: '半原', sub: '氏政様の本隊は荻野まで来ている',
      say: [['北条氏照', 'ここを持てば、皆が荻野へ下れる', 3]],
      waves: [
        { t: 3, foes: [{ name: '武田の寄せ', from: { x: 54, z: -50 }, list: [uS(3), uA(14)] }] },
        { t: 32, say: ['見張り', '武田の弓じゃ！'], foes: [{ name: '武田の弓', from: { x: 86, z: -52 }, list: [uS(1), uB(8), uA(6)] }] }],
      reward: '半原の口で味方が退き終えるまで持った' },
  ],
  win: {
    banner: '三増峠の負け戦', sub: '北条は崩れたが、殿で味方を退かせた', award: '負け戦の殿を務めた',
    say: [['北条氏邦', '父上の本隊は間に合わなんだ。じゃが兵は残った', 3.4],
      ['組頭', '負けて生きて帰るのも、足軽の手柄じゃ', 3]],
  },
}));
// K1325（12/25）：勝ちの札を締めの見出しに合わせる（k1225_waboku.js・?k1225nw=0 で前）
waboku(h05_mimase, { card: ['三増峠の負け戦', '北条は崩れたが、殿で味方を退かせた'] });
export default h05_mimase;
