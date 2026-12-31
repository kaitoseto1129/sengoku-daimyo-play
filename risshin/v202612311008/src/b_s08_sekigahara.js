// 島津家編 八戦目「関ヶ原の退き口」（慶長五年〔1600〕九月十五日 未の刻・美濃国 関ヶ原）。軽い型（light_battle.js）・H3（docs/house_shimazu.md ④⑤ s08）
//   史実：西軍が崩れた後、島津義弘の手（約千五百・通説。退いた時は数百とも）は西へ逃げず、東軍の正面を突き破って家康の本陣の前を駆け抜け、
//   伊勢街道（牧田道）を南へ退いた。追う井伊直政・松平忠吉・本多忠勝の手を、道に座って鉄砲を撃ち、残って死ぬまで止める殿（捨て奸）が止めた。
//   島津豊久は烏頭坂のあたりで、長寿院盛淳は義弘の身代わりとなって討ち死に。井伊直政は柏木源藤の鉄砲で傷を負い、追撃は止んだ
//   （『惟新公御自記』B・『島津家文書』A。「捨て奸」の呼び名は後世とも・兵数は諸説）。
//   作り直さず徳川編 k06（b_k06_sekigahara.js）の地形（国土地理院の標高 dem_sekigahara・藤古川・中山道と伊勢街道）と島津の退き道（SHIMA_PATH・捨て奸の一の手と二の手）を使い回す。
//   主人公は捨て奸の側：座って撃ち、殿として残る。勝ち負けでなく生き延びるのが目標（K509）。字・札・ボタンは足さない。本物の兵は250人まで。
import { lightBattle, uS, uA, uG, busho } from './light_battle.js';
import { allyGroup, enemyGroup } from './bhelp.js';
import { dress } from './b_k_help.js';
import { sfx, stopMusic } from './audio.js';
import { isEn } from './i18n.js';
import { foe, wave, fightS, holdS, moveS, restS, boss } from './house_steps.js';
import { uB } from './light_battle.js';
import { sekiField, SEKI_WORLD, SEKI_TIMESLIP, SEKI_AT, SEKI_ARMY, k06_sekigahara as K06DEF } from './b_k06_sekigahara.js';
import { wideOf } from './field_wide.js';
import { hut, makeSimpleBatch, finalizeSimpleBatch } from './props.js';
import { waboku } from './k1225_waboku.js';
// 12/09 クラウドせ K834：戦場（SEKI_WORLD）と SEKI_AT（陣・捨て奸の一の手と二の手・退き道）は k06 の倍で広がったのに、下の手書きの持ち場（突き破る所・伊勢街道の口・
//   三の手・四の手・牧田・駒野と、そこへ寄せる追手の湧き所）は前の物差しのままで、陣から伊勢街道の口が手前に縮み、牧田・駒野は退き道から外れていた。
//   k06 と同じ倍（wideOf('k06_sekigahara')・?k824=0 で前）で通す。歩く段の上限も同じ倍に
const WK = wideOf('k06_sekigahara');
const W = (x, z) => ({ x: x * WK, z: z * WK });
const WM = (t) => Math.round(t * WK);   // K651：徳川編の関ヶ原の戦場をそのまま使う（素材は写さない）

// 11/25 K651（kaito「立場を入れ替えるだけでできる戦は全部の家でそうする」）：前は k06 の標高・川・道を手で写した軽い地形だった。
//   今は徳川編 k06 の world（標高・藤古川・中山道と伊勢街道・田・林・秋の色・日の移り）と各家の本陣の幕・陣・幟を sekiField で建てる。
//   場所と退き道・捨て奸の所は SEKI_AT（k06 の座標）から取る（手で数を写さない）。逸話の段は捨て奸（K652⑥・下の update）
// ---- 場所（k06 の座標のまま）。島津の陣（小池村の奥の林の陰）→ 東軍の正面（福島の脇）→ 陣場野の本陣の前 → 伊勢街道の捨て奸の一の手・二の手 ----
const AT = SEKI_AT;
const SPAWN = { x: AT.shimazu.x + 20, z: AT.shimazu.z + 8 };   // 島津の陣（小池村の奥の林の陰）の前
const BREAK = W(-214, -50);                 // 東軍の正面（福島隊の北の脇）を突き破る所
const RUN = W(-82, 6);                      // 家康の本陣の前を駆け抜け、伊勢街道の口へ
const SUTE1 = AT.sute1, SUTE2 = AT.sute2;              // 捨て奸の一の手・二の手（k06 と同じ所）
const S3 = W(-10, 170), S4 = W(20, 340);   // K717：捨て奸の三の手（牧田の口）・四の手（駒野峠）
const SHIMA_PATH = AT.shimaPath;                       // 島津の退き道（k06 と同じ）
const SHIMAZU = { flag: 'shimazu', armor: 0x1c1a1a };
const II = { flag: 'ii', armor: 0x8e1f16 };        // 追う東軍は井伊の赤備えを先に（松平忠吉・本多の手も同じ赤の旗の下で追った）
const FACE_N = Math.PI;                            // 北（追ってくる東軍）へ向く
// 12/24 クラウドさ K717 見せ場（要件書「振り返ると、さっきまで共に走った仲間が道の向こうで座って鉄砲を構えている。その後ろから東軍の騎馬が迫る」）：
//   本人が先へ退いた後、残った小隊（REMAIN_BEHIND）の後ろには誰も来ず、座った鉄砲だけが道に残っていた（追手は本人の段の湧きだけ）。
//   本人が三十m 余り離れた時、その小隊の北（追手の来る側）九十五m に井伊の赤備えの騎馬の組（侍一・騎馬六＝本物の兵）を出し、座った小隊へ駆け寄らせる。
//   本人から二百二十m より離れた騎馬の組は消す（軽さ）。?k1224s08=0 で前
const K1224S08 = !/[?&]k1224s08=0(&|$)/.test(globalThis.location?.search || '');
// 12/25 04 UTC クラウドさ（act bot --mobile 描かず二本の一本 1055秒〔失〕K780：最後の段「峠の先の道で、追い付いた東軍の騎馬を払う」で、峠（S4）の上で追い付いた騎馬と
//   斬り合ってから段の場（六十六m 先）へ着いたのが五十七秒目で、場と組の傍に居た秒が百秒の打ち切りの半分に足りず負けた。本人は命十まで削られて斬り合っていた）：
//   打ち切りを百→百三十秒（fightS の既定の max と同じ）にして、着いてから斬り合う間を残す。敵の数・強さ・湧き所は同じ（?k1225s08l=0 で前）
const K1225S08L = !/[?&]k1225s08l=0(&|$)/.test(globalThis.location?.search || '');
//   同じ流し（三本目 644秒〔失〕）：段6「柏木源藤様と並び、馬上の井伊直政を撃ち落とす」で、四十六m 北に出た井伊の馬廻が本人（二の手の所）へ来ず、本人は場で四十秒立ち尽くして負けた。
//   段6 と最後の段の組は本人を狙って寄せ、出て四十秒は崩れない（八王子・岩石城と同じ手 hunt・noRout）
//   それでも同じ段で負けた（四本目）：本人は前の段（二の手の殿）から同じ所に立ったままで、K1211 の「二十秒動かず刃も振らない間は場に数えない」に段の始めから掛かり、
//   井伊の馬廻は二の手の捨て奸の鉄砲に崩されて本人の刃が届かなかった。この段の務めは『柏木源藤様と並ぶ』なので、井伊の組が崩れた時に本人が柏木の脇（段の場の二十五m 内）に居れば済み
const kashiwagiDid = (rt, C) => { const p = rt.player?.u?.pos, gs = C.groups || []; return !!(p && C.at && gs.length && gs.every((g) => !g || !g.count || g.routed) && Math.hypot(p.x - C.at.x, p.z - C.at.z) < 25); };
const huntL = (f) => K1225S08L ? Object.assign(f, { hunt: true, noRout: 40 }) : f;

const red = (n) => ({ type: 'cavalry', n });
// K661（kaito 11/25「立場を交換している戦は兵の布陣とか仕組みを全部コピー」）：捨て奸の一手・義弘の本隊・追う井伊と本多の手は、
//   徳川編 k06 の退き口と同じ表（SEKI_ARMY）の数と並びで立てる（前は捨て奸が鉄砲六・侍一の七人＝k06 の十八人より少なかった）
//   12/24 クラウドさ：描かずの流しで、捨て奸の四つの小隊が持ち場に残らず、段ごとに本人の行き先へ送られ（light_battle の friendsSend）、
//   一の手は二の手へ、三の手・四の手は本人の居る二の手へ北上して集まっていた＝「残る」小隊が道に居なかった。stay（lbStay）で持ち場に留める（?k1224s08=0 で前）
const sute = (name, at, extra = []) => ({ name, at, face: FACE_N, fixed: true, dmg: 0.55, ...(K1224S08 ? { stay: true } : {}), list: [...extra, ...SEKI_ARMY.sute()] });

export const s08_sekigahara = lightBattle({
  id: 's08_sekigahara',
  date: '慶長五年（1600）九月十五日　未の刻　美濃国 関ヶ原',
  intro: '西軍は崩れた。島津義弘の手は、逃げずに東軍の正面を突き破って退く。あなたは殿に残る一人。',
  history: '慶長五年（1600）九月十五日、関ヶ原で西軍が崩れた後、島津義弘の手（約千五百・通説）は西へ逃げず、東軍の正面を突き破って家康の本陣の前を駆け抜け、伊勢街道を南へ退いた。追う井伊直政・松平忠吉・本多忠勝の手を、道に座って鉄砲を撃ち、残って死ぬまで止める殿の者が止めた（のちに「捨て奸」と呼ばれる。呼び名は後世とも）。島津豊久・長寿院盛淳は討ち死にし、井伊直政は鉄砲で傷を負って追撃は止んだ。義弘は数十人で薩摩へ帰り着いた（兵の数は諸説ある）。',
  sides: { a: { name: '島津義弘の手', mon: 'shimazu', faction: 'shimazu' }, b: { name: '追う東軍', mon: 'ii', faction: 'tokugawa' } },
  force: { a: 1500, b: 3500 },
  allyLook: SHIMAZU, foeLook: II,
  allyDmg: 0.4,
  foeDmg: 0.55,
  friendsSend: 1,
  minutes: 7,
  noMarch: true,   // 退き口は陣から始まる（共通の行軍の入りは使わない）
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: Math.PI / 2 },
  world: { seed: 1600, time: 'day', fogFar: 300 },
  allies: [
    { name: '島津豊久の手', at: { x: SPAWN.x + 10, z: SPAWN.z - 6 }, list: [busho('島津豊久'), uS(3), uA(8)] },
    sute('捨て奸 一の手', SUTE1),
    sute('捨て奸 二の手', SUTE2, [busho('長寿院盛淳', { horse: false })]),
    // K717 ④（要件書：捨て奸は小隊ごとに数回）：牧田の口と駒野峠にも、別の小隊が残る。本人が通り過ぎるまでは立って走る（RETREAT）
    sute('捨て奸 三の手', { x: S3.x, z: S3.z - 4 }),
    sute('捨て奸 四の手', { x: S4.x, z: S4.z - 4 }),
  ],
  steps: [
    // K717 ①〜④（要件書 関ヶ原の退き口）：西軍崩壊の報せ→周りの味方が消える→義弘の下知を待つ→東軍が囲む
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので センゴク権兵衛7（島津の戦）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('退かぬ退き口', '西軍が崩れた野で、義弘は前へ向かって退く')), dur: 18, heal: 0, say: [
      ['使番', '申し上げます！　石田・小西・宇喜多の旗、次々に崩れましてございます！', 3.4],
      ['組頭', '見よ、周りの味方の旗が、一つ、また一つ消えてゆく……。残るは島津のみじゃ', 3.4],
      ['島津豊久', '伯父上、下知を。東軍が四方から囲んで参りまする', 3],
      ['島津義弘', '小早川が寝返り、西軍は崩れた。じゃが、島津は背を見せて逃げぬ', 3.6],
      ['島津義弘', '敵の正面を突き破り、伊勢へ抜ける。進め！', 3.2],
      ['島津豊久', '伯父上は先へ。殿はわしらが務めまする', 3.2]] },
    { kind: 'fight', at: BREAK, obj: '東軍の正面を突き破る', title: '退き口', sub: '敵中を突き破る', max: WM(105), limit: WM(105),   // K834：陣から突き破る所まで広げて二百七十m余り（歩きを含む上限。前の 90 秒は着く前に切れて〔失〕）
      say: [['島津豊久', 'かかれ！　前へ、前へ抜けよ！', 2.8], ['福島の侍', '島津が向かってくるぞ！　逃げるのではないのか！', 3.2]],
      foes: [{ name: '東軍の先手', from: { x: BREAK.x + 8, z: BREAK.z + 6 }, list: [uS(3), uA(14)] }],
      later: [{ t: 25, say: ['東軍の侍', '横から当たれ！　島津を囲め！'], foes: [{ name: '東軍の二の手', from: { x: BREAK.x + 14, z: BREAK.z - 10 }, list: [uS(2), uA(7)] }] }],
      reward: '東軍の正面を突き破った' },
    { kind: 'move', at: RUN, label: '伊勢街道', obj: '家康の本陣の前を駆け抜け、伊勢街道へ', r: 14, max: WM(90),
      say: [['島津豊久', '止まるな！　家康の本陣の前を駆け抜けよ！', 3], ['組頭', '振り向くな。南の道へ走れ', 2.8]] },
    { kind: 'hold', at: SUTE1, label: '捨て奸', obj: '道に座って撃ち、赤備えの追手を止める', r: 16, dur: 70, title: '捨て奸', sub: '座って撃ち、残る',
      say: [['組頭', 'ここに座れ。火縄を構えよ。わしらが残って、殿を逃がす', 3.6], ['井伊の侍', '島津を逃がすな！　赤備え、かかれ！', 3]],
      // K661：k06 の⑫で一の手へ寄せる井伊直政の手（侍・騎馬・足軽）と井伊の鉄砲衆（十四丁・一の手の東の脇＝k06 と同じ x+14）
      waves: [{ t: 4, foes: [{ name: '井伊直政の手', from: { x: SUTE1.x - 10, z: SUTE1.z - 52 }, list: SEKI_ARMY.ii() }] },
        { t: 34, say: ['松平の侍', '下野守様に続け！　島津を討て！'], foes: [{ name: '井伊の鉄砲衆', from: { x: SUTE1.x + 14, z: SUTE1.z - 50 }, dmg: 0.45, list: SEKI_ARMY.iiGun() }] }],
      reward: '一の手で赤備えを止めた' },
    { kind: 'move', at: { x: SUTE2.x, z: SUTE2.z - 6 }, label: '二の手', obj: '二の手の所まで退く', r: 12, max: WM(70),
      say: [['組頭', '豊久様が烏頭坂で討たれた……。走れ、二の手まで退け', 3.4]] },
    { kind: 'hold', at: SUTE2, label: '捨て奸', obj: '最後の殿として、井伊の追撃を止める', r: 16, dur: 75, title: '殿', sub: '殿様が伊勢へ抜けるまで',
      say: [['長寿院盛淳', 'わしが兵庫頭じゃ！　ここで討ち取れるものなら討ってみよ', 3.6], ['井伊直政', '島津兵庫を逃がすな！　わしが自ら討つ！', 3.2]],
      waves: [{ t: 4, foes: [{ name: '井伊直政の旗本', from: { x: SUTE2.x - 6, z: SUTE2.z - 56 }, list: [uS(4), red(4), uA(6)] }] },
        { t: 36, say: ['本多の侍', '本多の手も続け！　坂を押し上げよ！'], foes: [{ name: '本多忠勝の手', from: { x: SUTE2.x + 16, z: SUTE2.z - 50 }, list: [uS(2), ...SEKI_ARMY.honda(), uA(8)] }] }],   // K661：騎馬は k06 の本多の隊と同じ三騎
      reward: '殿として最後まで残った' },
    // K674（11/26 kaito「一戦10任務」）：二の手の後に、柏木源藤が井伊直政を撃った一発を本人の段に（『惟新公御自記』・追手が鈍った元）。段の番号は後ろに足すので上の F.step の判定は変わらない
    fightS({ x: SUTE2.x, z: SUTE2.z + 4 }, '柏木源藤様と並び、馬上の井伊直政を撃ち落とす', '井伊直政', '赤備えの大将が馬で迫る',
      [['柏木源藤', 'あの先の馬が井伊の大将じゃ。わしと並べ。馬上を狙え', 3.4], ['井伊直政', '島津兵庫はどこじゃ！　追え、追え！', 3]],
      [huntL(foe('井伊直政の馬廻', SUTE2.x - 4, SUTE2.z - 46, [boss('井伊直政'), red(3), uA(6)]))], { max: 100, limit: 110, reward: '柏木源藤の鉄砲で井伊直政が落ちた', ...(K1225S08L ? { didMission: kashiwagiDid } : {}) }),
    // K652②（11/25 kaito「全部の戦を10分ぐらいに。15分楽しめる質」）：段を足す（史実の流れ・house_steps.js）
    moveS(W(-10, 160), '牧田の道', '牧田の道まで退く', [['組頭', '殿様は伊勢へ。わしらはまた座って撃つ', 3]], { r: 12, max: WM(80) }),
    holdS(S3, '牧田の口', '牧田の口で、長寿院盛淳様の身代わりの旗の横で追手を止める', '身代わり', '盛淳が義弘の名を名乗って残る', [['長寿院盛淳', '我こそは島津兵庫頭！　討って手柄にせよ！', 3.2]],
      [wave(0, '井伊の侍', '島津の大将じゃ！　討ち取れ！', [foe('牧田の追手', W(-30, 120).x, W(-30, 120).z, [uS(2), red(3), uA(10)])]), wave(30, '本多の侍', '囲め！', [foe('牧田の追手の二', W(20, 124).x, W(20, 124).z, [uS(2), uA(10)])]),
        wave(52, '松平の侍', '首を取れ！', [foe('牧田の追手の三', W(-40, 130).x, W(-40, 130).z, [uS(2), uA(8)])])], { reward: '盛淳様の身代わりで追手を止めた' }),
    fightS(W(10, 260), '駒野の道を塞ぐ東軍の物見を払う', '駒野の道', '東軍の物見が道を塞ぐ', [['組頭', '前にも敵じゃ！　斬り抜けよ！', 3]],
      [foe('駒野の物見', W(20, 276).x, W(20, 276).z, [uS(2), uA(10)])], { later: [wave(26, '東軍の侍', '撃て！', [foe('駒野の鉄砲', 0, W(0, 280).z, [uS(1), uG(5)])])], reward: '駒野の道を開いた' }),
    holdS(S4, '駒野峠', '峠の上で、最後の追手を止める', '駒野峠', '殿様が伊勢へ抜けるまで', [['組頭', 'ここを越えれば伊勢じゃ。最後に一度座れ', 3]],
      [wave(0, '井伊の侍', '逃がすな！', [foe('峠の追手', W(10, 290).x, W(10, 290).z, [uS(2), red(3), uA(10)])]), wave(30, '本多の侍', '峠を押し上げよ！', [foe('峠の追手の二', W(40, 296).x, W(40, 296).z, [uS(2), uA(10)])])], { reward: '駒野峠を越えて伊勢へ抜けた' }),
    // K674（11/26・一戦10任務）：史実の流れの続きの段
    fightS(W(30, 380), '峠の先の道で、追い付いた東軍の騎馬を払う', '追う騎馬', '東軍の騎馬が道を追う', [['組頭', '騎馬じゃ！　足を止めて受けよ', 3]],
      [huntL(foe('東軍の騎馬', (K1224S08 ? W(55, 372) : W(20, 340)).x, (K1224S08 ? W(55, 372) : W(20, 340)).z, [{ type: 'cavalry', n: 4 }, uS(1), uA(6)]))], { reward: '追い付いた騎馬を払った', limit: K1225S08L ? 130 : 100 }),
    //   12/24 クラウドさ：四の手が駒野峠（W(20,340)）に留まるようにしたら、ここの騎馬がその真上に湧いて四の手と斬り合い、本人の行き先へ来ず百秒の打ち切りで〔失〕（act bot）。
    //   本人の脇（東）から追い付くように出す（?k1224s08=0 で前）
  ],
  win: {
    banner: '退き口', sub: (rt) => { const c = s08_sekigahara.force(rt), back = Math.max(0, c.a) + (rt.flags.s8MainN || 0); const n0 = Math.round(Math.max(c.a0, back)), n1 = Math.round(back); return isEn() ? `Marched out: ${n0}　Returned: ${n1}` : `出陣 ${n0}名　帰還 ${n1}名`; },   // K717：ゲームの中で実際に出陣した自軍の数と、生きて帰った数（史実の数は断定しない） award: '関ヶ原の退き口で殿を務めて生き延びた',
    say: [['組頭', '井伊直政の傷は深い。追手の足が止まったぞ', 3.2],
      ['井伊の侍', '殿の傷が深い！　引け、追うのはやめじゃ！', 3],
      ['組頭', '義弘様は伊勢へ抜けられた。生きて薩摩へ帰るぞ', 3.4],
      ['組頭', '豊久様も、盛淳殿も戻られなんだ。千五百のうち、残るは百に足りぬ', 4], /* 12/25 K494：豊久・盛淳の討死と残った数 */ ['島津義弘', '若い頃から仕えてくれた者も、もう数えるほどじゃ。……薩摩へ帰ろう', 3.6]],
  },
  setup(rt) {
    // 先に南へ走る島津義弘の本隊（退き道 SHIMA_PATH の上を、本人より先に伊勢街道へ）。殿の者が止めている間に見えなくなる
    const F = rt.flags;
    F.s8Main = allyGroup(rt, { name: '島津義弘の本隊', flag: SHIMAZU.flag, anchor: { x: SPAWN.x + 22, z: SPAWN.z + 4 }, facing: Math.PI / 2, fullStrength: true, noRout: true, aggro: 0, seekRange: 0, morale: 100, dmgMult: 0.4, order: 'hold' },
      dress([busho('島津義弘'), ...SEKI_ARMY.shima()], SHIMAZU));   // K661：k06 の島津義弘の隊と同じ数（侍六・鉄砲八・足軽十四。豊久は本人の組の頭）
    F.s8I = 0;
  },
  update(rt, dt) {
    const F = rt.flags, A = rt.army;
    // 捨て奸（K717 ④）：小隊ごとに RETREAT（立って走る）→ TURN_AND_FIRE（本人が通り過ぎたら向き直って撃つ）→ HOLD（座って撃ち続ける）→ REMAIN_BEHIND（本隊は先へ・小隊は残る）。
    //   一人ずつ勝手に死なせず、小隊単位。段の番号：2＝伊勢街道の口・4＝二の手へ・7＝牧田の道・9＝駒野の道
    if (!F.s8Lines && F.allies?.length > 4) F.s8Lines = [{ g: F.allies[1], on: 2, at: SUTE1 }, { g: F.allies[2], on: 4, at: SUTE2 }, { g: F.allies[3], on: 7, at: S3 }, { g: F.allies[4], on: 9, at: S4 }];
    //   12/24 クラウドさ：stay だけでは全力の下知（all_out.js の sendFront）が前線へ送った（描かずで 165秒に三の手が二百m 北の本人の所へ）＝s11 と同じ固い印も付ける
    if (K1224S08 && F.s8Lines && !F.s8Firm) { F.s8Firm = true; for (const L of F.s8Lines) if (L.g) { L.g.stay = true; L.g.stayFirm = true; L.g.histStay = true; L.g.lbStay = true; } }
    const P0 = rt.player?.u;
    for (const L of F.s8Lines || []) {
      if (!L.g?.count) continue;
      const ph = L.ph || 'RETREAT';
      const passed = F.step >= L.on && P0 && Math.hypot(P0.pos.x - L.at.x, P0.pos.z - L.at.z) > 14 && P0.pos.z > L.at.z - 20 || F.step > L.on + 1;
      if (ph === 'RETREAT' && F.step >= L.on) {   // 向き直る
        L.ph = 'TURN_AND_FIRE'; L.t0 = 0;
        for (const u of L.g.units) if (u.alive) u._crouch = true;
        try { sfx('volley', 0.5); } catch (e) { /* なし */ }
        if (!F.s8LookBack && L.on >= 4) { F.s8LookBack = true; rt.after(2, () => rt.say('組頭', '振り向くな……じゃが見よ。さっきまで共に走った者らが、道に座って鉄砲を構えておる。もう助けには戻れぬ', 4.4)); }
      } else if (ph === 'TURN_AND_FIRE' && passed) L.ph = 'HOLD';
      else if (ph === 'HOLD' && F.s8Lines.some((o) => o.on > L.on && o.ph && o.ph !== 'RETREAT')) L.ph = 'REMAIN_BEHIND';
    }
    if (K1224S08 && P0 && !F.ending) kibaTick(rt, F, A, P0);
    if ((F._s8T = (F._s8T || 0) - dt) <= 0 && !F.ending) {
      F._s8T = 6;
      for (const L of F.s8Lines || []) {
        const line = L.g;
        if (!line?.count || !L.ph || L.ph === 'RETREAT') continue;
        const foes = A.groups.filter((g) => g.team !== line.team && !g.routed && g.count);
        if (foes.length) { try { A.scriptSalvo(line, foes, 6, 70); } catch (e) { /* なし */ } }
        for (const u of line.units) if (u.alive) u._crouch = true;   // 撃った後も座り直す（立って逃げない）
      }
      // 本人が座ってい（持ち場の内で止まってい）る時は、本人の組も座る
      const P = rt.player?.u, sq = rt.player?.squad;
      if (P && sq?.units) { const sit = (F.step === 3 || F.step === 5 || F.step === 8 || F.step === 10) && Math.hypot(P.vel?.x || 0, P.vel?.z || 0) < 0.3;
        for (const u of sq.units) if (u.alive && u.type === 'gun') u._crouch = sit; }
    }
    // 義弘の本隊：道の上を一つずつ南へ。最後の所に着いたら外す（遠くへ去った兵は数えない）
    const M = F.s8Main;
    if (M && M.count && !F.s8Gone && F.step >= 1) {
      F.s8MainN = Math.max(F.s8MainN || 0, M.count);   // K717：本隊の数（帰還の数に入れる）
      const q = SHIMA_PATH[Math.min(F.s8I, SHIMA_PATH.length - 1)], c = M.center();
      M.order = 'move'; M.dest = { ...q }; M.anchor = { ...q }; M.speed = Math.max(M.speed || 0, 3.2);
      if (c && Math.hypot(c.x - q.x, c.z - q.z) < 10) {
        if (F.s8I >= SHIMA_PATH.length - 1) { F.s8Gone = true; for (const u of M.units) { try { A.despawn(u); } catch (e) { /* なし */ } } }
        else F.s8I++;
      }
    }
    if (F.ending && !F.s8Back && F.step >= 5) s8End(rt);   // 勝ちの締め（下の s8End。勝ちは win の中で締める）
  },
});
// 勝ちの締め：柏木源藤の一発で井伊直政が落ち、追手が北へ引く
// 12/25 クラウドさ：勝つと win の中で戦が締まり（over）、締まった後は戦の update が回らないので、update の中にあったこの締め
//   （曲を止め馬の足音だけ・追手が引く）は一度も走っていなかった→win の後にここを直に呼ぶ（下の s08_sekigahara.win の包み）
function s8End(rt) {
  const F = rt.flags, A = rt.army;
  if (F.s8Back) return;
  {
      F.s8Back = true;
      // K717 最後の演出：戦場の曲は止め、馬の足音だけが続く
      try { stopMusic(1.5); } catch (e) { /* なし */ }
      for (let i = 0; i < 14; i++) rt.after(1.2 + i * 1.1, () => { try { sfx('hoofWalk', 0.45); } catch (e) { /* なし */ } });
      sfx('volley', 0.9);
      for (const g of A.groups) if (g.team !== rt.player.u.team && g.count) { g.order = 'retreat'; g.noRout = false; g.dest = { x: g.center().x, z: -220 * WK }; }
      if (K1225S08) rt.after(16.2, () => jokaCut(rt));   // K717 最後の演出：義弘の「薩摩へ帰ろう」の後、城下へ帰る（下の jokaCut）
    }
}
// 12/25 クラウドさ K717（紙「最後の演出：第1戦で若かった義弘が第15戦では老いている。最後に城下へ帰る。戦場の曲は無い。馬の足音だけ」）：
//   勝った後は台詞と足音だけで結果へ移り、城下へ帰る所が無かった。義弘の「……薩摩へ帰ろう」の後に短く暗転し（滋賀の日を飛ばす暗転と同じ形・字は出さない）、
//   本人の前の道を城下の通り（素材の民家を両側に六軒ずつ）にし、生きて戻った者の列（馬上の義弘と、帰還の数だけの足軽・多くて十人）が本人の脇を通って通りへ入る。
//   道端では町の者が迎える。曲は無く、馬の足音と短い声だけ。追手と亡骸は暗転の間に片付ける。本人は動かさない（K667 のワープはしない）。?k1225s08=0 で前
const K1225S08 = !/[?&]k1225s08=0(&|$)/.test(globalThis.location?.search || '');
function jokaCut(rt) {
  const F = rt.flags, A = rt.army, P = rt.player?.u;
  if (F.s8Joka || !P?.alive) return;
  F.s8Joka = true;
  const cut = document.createElement('div');
  cut.style.cssText = 'position:fixed;inset:0;background:#080705;z-index:10000;pointer-events:none;opacity:0;transition:opacity .6s';
  document.body.appendChild(cut);
  requestAnimationFrame(() => { cut.style.opacity = '1'; });
  rt.endT = Math.max(rt.endT || 0, 22);   // 城下の場面を見せてから結果へ
  rt.after(0.8, () => {
    try {
      // 追手と亡骸を片付ける（暗転の間）
      for (const g of A.groups) if (g.team !== P.team) for (const u of g.units) { try { A.despawn(u); } catch (e) { /* なし */ } }
      for (let i = A.dead.length - 1; i >= 0; i--) { const u = A.dead[i]; if (u.alive || u.isPlayer || u.dying) continue; try { rt.uninteract('head' + u.id); A.clearCorpse(i); } catch (e) { /* なし */ } }
      // 退いてきた向き（駒野峠から峠の先の道へ＝南）へ通りを延ばす
      const E = W(30, 380), W0 = rt.world, hd = Math.atan2(E.x - S4.x, E.z - S4.z);
      const fx = Math.sin(hd), fz = Math.cos(hd), sx = fz, sz = -fx;
      const at = (a, b) => ({ x: P.pos.x + fx * a + sx * b, z: P.pos.z + fz * a + sz * b });
      const B = makeSimpleBatch();
      for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) {
        const q = at(14 + i * 9.5, sd * 8.5);
        hut(W0, q.x, q.z, 8 + (i % 3) * 0.8, 4.6, hd + (sd < 0 ? 0 : Math.PI) + Math.PI / 2, { batch: B });
      }
      finalizeSimpleBatch(rt, B);
      // 道端で迎える町の者
      const folk = [];
      for (let i = 0; i < 8; i++) folk.push(at(12 + (i >> 1) * 11, (i % 2 ? 1 : -1) * 4.2));
      const fg = allyGroup(rt, { name: '城下の者', faction: 'shimazu', anchor: { ...folk[0] }, facing: hd, width: 2, fixed: true, noGuard: true, noAI: true, order: 'hold', aggro: 0, seekRange: 0,
        noRout: true, fullStrength: true, capKeep: folk.length, popOk: true }, [{ type: 'porter', n: folk.length, o: { invuln: true, weapon: 'none', hat: 'none', flag: null } }]);
      fg.stay = true; fg.stayFirm = true; fg.noAIFirm = true; fg.peaceful = true; fg.fire = false; fg.keepOnWin = true; fg.civ = true;
      fg.units.forEach((u, i) => { const h = folk[i % folk.length]; u.invuln = true; u.noTarget = true; u.civ = true; u._crouch = true;
        u.pos.set(h.x, W0.heightAt(h.x, h.z), h.z); u.mesh?.position.copy(u.pos); u._prevPos?.copy?.(u.pos); u.facing = u.heading = hd + (i % 2 ? -1 : 1) * Math.PI / 2; });
      // 締まった後は戦の update が回らないので、時計で据え直す（道端から動かさない）
      const pin = () => { if (rt.ended) return; fg.units.forEach((u, i) => { if (!u.alive) return; const h = folk[i % folk.length]; u.moveTo = null; u.target = null; u._crouch = true;
        if (Math.hypot(u.pos.x - h.x, u.pos.z - h.z) > 0.3) { u.pos.set(h.x, W0.heightAt(h.x, h.z), h.z); u.mesh?.position.copy(u.pos); } u.heading = hd + (i % 2 ? -1 : 1) * Math.PI / 2; }); rt.after(0.1, pin, true); };
      pin();
      // 生きて戻った者の列：馬上の義弘と、帰還の数だけの足軽（多くて十人）。本人の後ろから脇を通って通りの奥へ
      const back = Math.max(0, s08_sekigahara.force(rt).a) + (F.s8MainN || 0);
      const n = Math.max(3, Math.min(10, Math.round(back / 40)));
      const s0 = at(-10, 2.2), dest = at(66, 0);
      const cg = allyGroup(rt, { name: '帰り着いた島津の者', faction: 'shimazu', flag: SHIMAZU.flag, anchor: { ...s0 }, facing: hd, width: 2, order: 'move', dest, march: true, speed: 0.9,
        noRout: true, fullStrength: true, capKeep: n + 1, popOk: true, aggro: 0, seekRange: 0, morale: 100 }, dress([busho('島津義弘'), { type: 'ashigaru', n }], SHIMAZU));
      cg.peaceful = true; cg.fire = false; cg.keepOnWin = true; cg.civ = true;
      cg.units.forEach((u, i) => { const q = at(-10 - i * 1.6, 2.2 + (i % 2) * 0.9); u.invuln = true; u.noTarget = true; u.pos.set(q.x, W0.heightAt(q.x, q.z), q.z); u.mesh?.position.copy(u.pos); u._prevPos?.copy?.(u.pos); u.heading = hd; });
      F.s8JokaG = cg;
      rt.banner?.(isEn() ? 'To Satsuma' : '薩摩へ', isEn() ? 'Tenth month, Keicho 5 (1600)' : '慶長五年　十月');
    } catch (e) { console.warn(e); }
  });
  rt.after(2.6, () => { cut.style.opacity = '0'; rt.after(0.8, () => cut.remove()); });
  // 曲は無く、馬の足音だけ（列が通りを行く間）
  for (let i = 0; i < 12; i++) rt.after(3 + i * 1.2, () => { try { sfx('hoofWalk', 0.5); } catch (e) { /* なし */ } });
  rt.after(6.5, () => rt.say('城下の者', '……義弘様じゃ。お戻りなされた', 3));
  rt.after(10.5, () => rt.say('城下の者', '戻ったのは、これだけか……', 3));
}
// 残った捨て奸の小隊の後ろへ、東軍の騎馬を寄せる（上の K1224S08）
function kibaTick(rt, F, A, P) {
  F.s8Kiba = F.s8Kiba || [];
  for (const L of F.s8Lines || []) {
    if (L.kiba || !L.ph || L.ph === 'RETREAT' || F.step <= L.on + 1 || !L.g?.count) continue;
    const us = L.g.units.filter((u) => u.alive); if (!us.length) continue;
    const c = us.reduce((a, u) => ({ x: a.x + u.pos.x / us.length, z: a.z + u.pos.z / us.length }), { x: 0, z: 0 });
    if (Math.hypot(P.pos.x - c.x, P.pos.z - c.z) < 30) continue;
    L.kiba = true;
    try {
      const g = enemyGroup(rt, { name: '追う井伊の赤備え', faction: 'tokugawa', flag: II.flag, anchor: { x: c.x, z: c.z }, facing: 0, width: 3, order: 'attack', aggro: 30, seekRange: 34,
        noRout: true, fullStrength: true, capKeep: 8, popOk: true, k712here: true, morale: 100 }, dress([uS(1), red(6)], II));
      for (const u of g.units) { u.pos.x = c.x + (Math.random() - 0.5) * 10; u.pos.z = c.z - 95 - Math.random() * 10; u.heading = 0; }
      g.dest = { x: c.x, z: c.z }; g.line = L.g; F.s8Kiba.push(g);
      try { A.play('hooves', { x: c.x, z: c.z - 60 }, 0.9); } catch (e) { /* なし */ }
    } catch (e) { console.warn(e); }
  }
  for (const g of F.s8Kiba) {
    if (g.gone || !g.count) continue;
    const u0 = g.units.find((u) => u.alive);
    if (u0 && Math.hypot(P.pos.x - u0.pos.x, P.pos.z - u0.pos.z) > 220) { g.gone = true; for (const u of g.units) { try { A.despawn(u); } catch (e) { /* なし */ } } }
  }
}
{ const w0 = s08_sekigahara.win; s08_sekigahara.win = function (rt, ...a) { const r = w0.call(this, rt, ...a); try { if (K1225S08 && rt.flags.ending) s8End(rt); } catch (e) { console.warn(e); } return r; }; }
// K651：徳川編の関ヶ原の地面・川・道・田・林をそのまま使う（getter も写すため descriptor ごと）
s08_sekigahara.world = Object.defineProperties({}, Object.getOwnPropertyDescriptors(SEKI_WORLD));
s08_sekigahara.world.mood = 'afternoon';   // 未の刻の退き口（徳川編は朝霧から始まる）
s08_sekigahara.timeslip = SEKI_TIMESLIP;
// 戦場を建てる（徳川編の関ヶ原と同じ所）→ 軽い型の setup（島津の組・段）
{ const s0 = s08_sekigahara.setup; s08_sekigahara.setup = function* (rt) { yield* sekiField(rt); s0.call(this, rt); }; }
// 12/15 kaito（関ヶ原らしさ「笹尾山・天満山・松尾山・南宮山・桃配山の陣が地図で分かるように」）：徳川編 k06 の地図の山と道（mapLand）を写す
if (!s08_sekigahara.mapLand) s08_sekigahara.mapLand = K06DEF.mapLand;
// 12/15 01 UTC クラウドか（重さ・238.5秒 布陣の表の『金森・生駒の備』の将 生駒一正の一人目 17.9ms）：表の大将を支度で温める狭い版（def.fujinWarm＝2・house_dense.js と同じ）。?k1215sf=0 で前
if (s08_sekigahara.fujinWarm == null && !(typeof location !== 'undefined' && /[?&]k1215sf=0(&|$)/.test(location.search))) s08_sekigahara.fujinWarm = 2;
// K1325（12/25）：島津の退き口は勝ち戦でない。勝ちの札は「敵を退けた」と言わない（締めの見出しの下は人数なので、下の一行は退き口の戦の共通の字。k1225_waboku.js・?k1225nw=0 で前）
waboku(s08_sekigahara, { card: ['退き口', '生きて戦を終えた'] });
export default s08_sekigahara;
