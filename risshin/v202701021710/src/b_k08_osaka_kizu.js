// ======================================================================
// 徳川編 8. 大坂冬の陣・木津川口の戦い（慶長十九年十一月十九日の未明・1614）
// 手本と出所：docs/battle_refs/k08_osaka_kizu.md・docs/battle_learn/k08_osaka_kizu.md（Wikipedia・大坂の陣絵巻・城跡の記録）。
// 史実：蜂須賀の物見（森村重）が「砦の炊ぎの煙が少ない」と知らせ、家康の許しを得て、蜂須賀至鎮・浅野長晟・池田忠雄の約三千が
//   明石全登の砦（約八百）を攻めた。出陣は明け六つの約束だったが、蜂須賀勢は午前三時ごろ抜け駆けで出た。
//   舟手（軍船）が木津川から、陸の別手が砦の背へ回って民家に火をかけ、水と陸で挟み撃ちにした。
//   遅れた浅野勢は急いで川を渡り、溺れる者を多く出した。全登は大坂城の評定に出ていて留守で、一族の明石全延が守ったが
//   指図がまとまらず、砦はその日のうちに落ち、守兵は博労淵の方へ退いた。冬の陣の最初の戦。
// 主人公は蜂須賀勢の侍大将。家康・秀忠・秀頼・全登はこの場にいない。大坂城は約六 km 先で、夜の闇では見えない（遠景に置かない）。
// 段（史実の時刻の順。段ごとに夜明けまでの時間の限り）：
//   ①入り江を渡り、岸の鉄砲組を討つ（抜け駆け）②砦の大手門を味方と打ち破る（舟手が川から撃ち、別手が背の民家に火・浅野が遅れて渡る）
//   ③砦の内へ入り、明石の守兵を討つ（挟み撃ち）④砦の北の口で明石全延の組を追い払う ⑤北の口に卍の幟を立てる（守兵は博労淵へ退く）
// 兵の比（一の1）：史実は三千対八百（約四対一）。場の本物の兵は味方約 186 対 豊臣方約 64（約三対一。重さの上限 250 ほど）。見せかけの軍勢は置かない。
//   旗は蜂須賀の卍・浅野・池田の揚羽蝶・豊臣だけ（徳川・織田の旗を立てない）。家康の定め：蜂須賀が追手・浅野が搦手・池田が遊撃。
//   この場の大将の至鎮は入り江の南の陣幕の内で床几に座り、旗本に囲まれて動かない。浅野長晟は馬上で搦手を率いる。
// 地形：大坂の低い平野と木津川の河口を手で復元（平らな低地。川筋・砦の置き場は推定）。
// 座標：南が +z（蜂須賀勢）、北が −z（砦の北の口と博労淵・大坂城）、東が +x（大坂城の方）、西が −x（木津川・大坂湾）。
// ======================================================================
import { kokugen } from './kokugen.js';
import * as THREE from 'three';
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { enemyGroup, allyGroup, nm, wallLine } from './bhelp.js';
import { k1345WarmSteps, k1345WarmLate } from './k1345_buhin.js';   // 12/25 K697 の写しの作り置き（長久手・賤ヶ岳と同じ）
import { siegeStages } from './siege_stages.js';
import { nobori, yagura, kabukimon, yaguramon, tobira, kagaribi, kobune, solidRect, SOLIDS, jinmaku, shogi, hut, takataba, lookoutDeckHeight, castleBoardFence, makeSimpleBatch, finalizeSimpleBatch } from './props.js';
import { RANKS } from './state.js';
import { sfx } from './audio.js';
import { farSight } from './far_sight.js';
import { timeslipFieldK } from './timeslip_field.js';
import { KILLS, cut } from './stages.js';
import { setStages } from './b_k_help.js';
import { makeRam } from './hajo.js';
import { inViewSpot, seenSpot } from './spawn_sight.js';
import * as iriguchi from './k08/iriguchi.js';
import { retreatNorth } from './k08/retreat.js';
import * as engun from './k08/engun.js';   // ④の間：城からの加勢で一時押され、浅野の後備で押し返す   // 大坂城を囲む陣と「これはまだ入口」の締め
import { isEn, addEn } from './i18n.js';
import { revealName } from './battle_intel.js';
import { realCapOf, REALCAP_Q } from './device_tier.js';   // 11/28 K564 記憶の多い携帯でも本物の兵を上限（250）の内へ（杭瀬川と同じ手）
import { bindWound } from './wounds.js';   // 12/25 KZ1225B 本人の組の者が傷を縛る
import { isTouch } from './touch.js';
import { Group as KzGroup } from './units_group.js';   // 12/25 KZ1225W2 の見本の組
import { COATS as KZ_COATS, buildHorse as kzBuildHorse } from './units_model.js';
import { K697, K697S, K697_ON, loadK697, loadK697S } from './k697_body.js';
import { ikkoMemCap } from './echizen_ikko/memcap.js';
import { KZK, kw, kwz, kwp, kzFn } from './k08/wide.js';   // 12/09 クラウドさ K834：砦は実寸・砦の外を倍に（?k824=0 で前）   // 11/22 K564 記憶4GB 以下の携帯（予算205）で本物の兵を予算の内へ（越前一向と同じ手）
// K516 英語の時だけ訳の表を読む（日本語の時は読まない・重さ0）
if (isEn()) { try { addEn((await import('./i18n_k08_kizu.js')).default); } catch (e) {} }

// 11/19 クラウド持ち主（物差し⑥ 写真の悪い所①「敵味方とも黒い具足と陣笠で、▼の無い者は見分けにくい」）：
//   07:10 に徳川方を紺糸威・明石の兵を赤茶の威にしたが、具足に青と朱は使わない決まり（kaito 10/29・11/3 AV1）で、
//   armor_uniform.js と humans_armor.js の noBlue が描く時にどちらも黒・黒褐へ戻していた（見た目は変わっていなかった）。
//   決まりの内の色に戻す：徳川方は黒漆に黒糸・黒褐、明石の兵は溜塗（赤みの黒）の胴に黒褐の威。見分けは旗（蜂須賀の黄土の染め・敵の旗の赤い縁）と頭上の▼で付ける
const HACHI = { flag: 'hachisuka', armor: 0x1c1b1a, lace: 0x1c1a1a };   // 蜂須賀（卍）
const ASANO = { flag: 'asano', armor: 0x1f1e1c, lace: 0x2c2622 };       // 浅野長晟（搦手）
const IKEDA = { flag: 'ageha', armor: 0x1d1c1b, lace: 0x1c1a1a };       // 池田忠雄（遊撃。揚羽蝶。忠雄は十三歳で、家老が手を率いる）
const TOYO = { flag: 'toyotomi', armor: 0x2e1c16, lace: 0x2c2622 };     // 明石の砦の兵（豊臣方）

// 置き場（x=東+、z=南+）
const FORT = { x: 0, z: -34 };                 // 砦の中ほど
const GATE = { x: 0, z: -10 };                 // 南の大手門
const NGATE = { x: 0, z: -58 };                // 北の口（博労淵・城の方へ抜ける口。門扉は無い）
const OUTER_BLK = /^明石全延の砦の外の備|^砦の北の後詰|^薄田兼相の博労淵の備/;   // 布陣（fujin_layout.js）の砦の外の備
// 外へ追った後も門の内まで戻る。門の線を目指すだけでは、手前で止まり④の参加にならない。
const NORTH_AT = { x: NGATE.x, z: NGATE.z + 6 };
const WALL_X = 24, WALL_N = -58;               // 砦の東西の柵・北の柵
const SPAWN = kw(-4, 96);
const HONJIN = kw(-4, 116);             // 至鎮の本陣（入り江の南。陣幕）
const SEAT = { x: HONJIN.x, z: HONJIN.z - 1.5 };   // 至鎮の床几
const IKEDA_AT = kw(-30, 96);            // 池田の手（遊撃。木津川寄りの南西）
const SHORE = kw(0, 30);                 // 入り江の北の岸（鉄砲組の持ち場）
// 12/05 21:20 UTC クラウド 木津川口（徳川編）の持ち主（物差し⑥ 2047 の写真）：夜の入り江の水面が白い荒波の筋で、膝までの泥の入り江に見えなかった。
//   潮の寄る河口の淀み＝流れの筋と強いさざ波の無い静かな面（still）・濁った暗い泥水の色・空の照りを弱める（木津川の本流は今のまま）
const INLET = { still: true, waterColor: [0x4a4c3e, 0x1d2420], waterSheen: 0.35 };
const INSIDE = { x: 0, z: -30 };
const TOWER_AT = [[-18, GATE.z - 3], [18, GATE.z - 3], [-18, WALL_N + 4], [18, WALL_N + 4]];   // 砦の四つの板囲いの櫓（向き0・梯子の口は南）
const VILLAGE = kwp([[-22, -82, 0.1], [-6, -88, 0], [12, -84, -0.08], [30, -78, 0.12]]);   // 砦の背の民家（別手が火をかける）
const ASANO_AT = kw(52, 150);            // 浅野勢（約束の明け六つに出る。抜け駆けを知って急ぐ）
const KIZU = kwp([[-74, -240], [-70, -90], [-66, 40], [-72, 220]]);   // 木津川（西の縁）
const BOATS = kwp([[-56, -14, 0.1], [-57, -28, 0.04], [-56, -42, -0.05], [-58, -56, 0.02], [-55, 2, 0.12], [-58, 40, -0.03]]);   // 蜂須賀の舟手の軍船。一艘は入り江の口に（渡る先手から見える）
const FLEET = 40;                              // 舟手の軍船（形だけの舟を川に並べる数の元。砦の前と浅い所は飛ばす）
const SHISHA = '至鎮の使番';                   // 本陣の至鎮の下知と、遠くの手の様子を運ぶ（声の届かない所の将に口を利かせない）
// 11/28 K673②：段の節目の見せ場の見出し（入り江の斉射・大手門の丸太・背の火・砦の内の反撃・守兵の退き・卍の幟）。
//   step の段のままの時だけ出す（0 はどの段でも）。同じ見出しは一度だけ。字は短く、台詞と重ねない間を置く
const MISEBA = new Set(['岸の鉄砲組', '大手門に丸太', '砦の背に火', '明石勢の反撃', '明石の守兵、退く']);
function miseba(rt, delay, step, t, s) {
  rt.after(delay, () => {
    const F = rt.flags;
    if (rt.over || F.ending || (step && F.step !== step)) return;
    const seen = F.misebaSeen || (F.misebaSeen = new Set());
    if (seen.has(t)) return;
    seen.add(t); rt.banner(t, s);
  });
}
const OSAKA = kw(260, -260);             // 大坂城の方角（遠く）

const alive = (g) => g && !g.routed && g.count > 0;
// 12/19 11:50 UTC クラウド 木津川口（徳川編）の持ち主（天王寺の関所 点64・味方 100m 内 115／天王寺 245、③は 52）：一秒ごとの組の写し（reports/_kzg.mjs git 外）で、
//   布陣の徳川の備（蜂須賀の先手の備・二陣の備・池田の遊撃の備 八組 約七十人）は①の四十秒まで本人の傍で戦うが、本人が入り江を渡ると元の陣（z 110〜180）へ戻り、
//   百m の外で共通の戻し（battle_army_kit.js recycle）に遠景へ返されて、八十秒には三組・百二十秒には零になっていた（②③の本人のまわりは名のある小組だけ）。
//   段ごとに、生きている備を本人の後ろの持ち場（①②は入り江の南岸・③④は大手門の外）へ繰り出し、戻しから外す（本物の数は増やさない・寄る敵とだけ斬り合う）
function bringBi(rt, step) {
  if (!KZ1219B) return;
  const bi = rt.army.groups.filter((g) => g.team === 0 && /の備 /.test(g.name || '') && !g.routed && g.count > 0);
  bi.sort((a, b) => (a.center()?.x ?? 0) - (b.center()?.x ?? 0));
  bi.forEach((g, i) => {
    const k = bi.length > 1 ? i / (bi.length - 1) : 0.5, x = -34 + 68 * k;
    // 12/19 12:50 UTC 同じ持ち主（関所 点62・③の味方 100m 内 82）：②の持ち場が入り江の南岸 (z70〜78) で、③に門の外 (z4〜14) へ呼ぶと入り江を渉って
    //   七十m を歩き、③の五十秒の間ずっと本人 (z−30) から百m の外にいた。②は岸の鉄砲組を払った北岸（先手の後ろ）まで渡らせておく（?k1219kzc=0 で前）
    const z2 = KZ1219C ? SHORE.z - 4 + (i % 2) * 8 : 70 + (i % 2) * 8;
    const z = step === 1 ? 70 + (i % 2) * 8 : step === 2 ? z2 : GATE.z + 14 + (i % 2) * 10;
    g.recyclable = false; g.defRecycle = false; g.noFrontline = true;
    g.order = 'hold'; g.aggro = 12; g.seekRange = 16; g.focus = null; g.dest = null; g.path = null;
    g.anchor = { x: step <= 2 ? x : Math.max(-WALL_X - 6, Math.min(WALL_X + 6, x)), z };
    g._kzA = { x: g.anchor.x, z: g.anchor.z };
    // 布陣の動き（fujin_place.js fujinMoves）が武将の脇の持ち場（入り江の南）へ歩かせ戻し、共通の前線張り（all_out.js frontSpread）も別の所へ出していた
    if (KZ1219C) { g._fjGo = true; g.histStay = true; }
  });
  // 12/19 12:50 UTC 同じ持ち主：替えた備は元の軽い隊の動きに持ち場ごと引かれ（battle_army_kit.js の「元の軽い隊が動いた分だけずらす」）、
  //   北岸に置いた持ち場が二十秒で入り江の南 (z60〜100) へ流れていた。段の間は一秒ごとに持ち場を戻す（?k1219kzc=0 で前）
  if (KZ1219C && !rt.flags._kzPin) {
    rt.flags._kzPin = true;
    const pin = () => {
      if (rt.over) return;
      // 12/20 01:40 UTC 同じ持ち主（天王寺の関所 点66・④の百二秒の味方 100m 内 109＝段の中で一番薄い）：④で放すと備は布陣の持ち場（入り江の南）へ歩き戻り、
      //   北の口の本人から百m の外へ出ていた。④の間も③の門の外の持ち場に留め、⑤で放す（?k1220kzb=0 で前・数・強さは同じ）
      if ((rt.flags.step || 0) > (KZ1220B ? 4 : 3)) {   // ④からは前のまま（布陣の動き・前線張りへ返す）
        for (const g of rt.army.groups) if (g._kzA) { g._kzA = null; g._fjGo = false; g.histStay = false; }
        return;
      }
      for (const g of rt.army.groups) {
        const a = g._kzA;
        if (!a || g.routed || !g.count || g.order !== 'hold' || !g.anchor) continue;
        if (Math.abs(g.anchor.x - a.x) + Math.abs(g.anchor.z - a.z) > 1) { g.anchor.x = a.x; g.anchor.z = a.z; }
      }
      rt.after(1, pin);
    };
    rt.after(1, pin);
  }
}
const near = (p, q, r) => Math.hypot(p.x - q.x, p.z - q.z) < r;
// 討てない大将だけの組や退場中の兵を追わず、まだ戦っている兵へ寄せる。
const activeSoldier = (u) => u.alive && !u.gone && !u.fleeing && !u.dying && !u.woundOut && !u.rearWound && !u.downed && !u.evacuatedWound;
// 名札の二つの描き方で、距離・退場・姿の見え隠れをそろえる。
const nameVisible = (rt, u) => activeSoldier(u) && !u.camHidden &&
  (u.pos.x - rt.player.u.pos.x) ** 2 + (u.pos.z - rt.player.u.pos.z) ** 2 <= 45 ** 2;
const fightable = (u) => activeSoldier(u) && !u.noTarget && !u.invuln;
// ③は砦の内を取る戦い。閉じた北門の外や横塀の外まで残兵を追わせない。
const insideFort = (p) => Math.abs(p.x) < WALL_X && p.z > WALL_N && p.z < GATE.z + 6;
const guardsInside = (u) => fightable(u) && insideFort(u.pos);
// 岸を離れて塀の裏や遠い脇へ回った者は、渡河を阻む守りには数えない。
const guardsShore = (u) => fightable(u) && Math.abs(u.pos.x) < WALL_X + 12 && u.pos.z > GATE.z + 2 && u.pos.z < SHORE.z + 24;
const KZ8 = !/[?&]k1212kz8=0(&|$)/.test(globalThis.location?.search || '');   // 12/12 20:10 岸の組の残りを本人に残す（①）
const KZ9 = !/[?&]k1212kz9=0(&|$)/.test(globalThis.location?.search || '');   // 12/12 20:30 続きの段の寄せを波待ちで止めない
const KZ10 = !/[?&]k1212kz10=0(&|$)/.test(globalThis.location?.search || '');   // 12/12 23:20 続きの段で本人が立ち止まったら追わない組も本人へ
const KZ1219 = !/[?&]k1219kz=0(&|$)/.test(globalThis.location?.search || '');   // 12/19 先手を共通の加勢（army_relief）に取られない
const KZ1219S = !/[?&]k1219kzs=0(&|$)/.test(globalThis.location?.search || '');   // 12/19 ②は先手を門の前の持ち場に
const KZ1219P = !/[?&]k1219kzp=0(&|$)/.test(globalThis.location?.search || '');   // 12/19 ①②は先手を渉る兵の遅れで待たせない（army_groups.js paceFree）
const KZ1219D = !/[?&]k1219kzd=0(&|$)/.test(globalThis.location?.search || '');   // 12/19 22:30 ⑤の退き口に砦の外の備の殿を一つ残す
const KZ1226S5 = !/[?&]k1226kzs5=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 19:10 ⑤の殿（砦の外の備）も③④と同じく命五割未満の本人を狙わない
const KZ1226S6 = !/[?&]k1226kzs6=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 20:40 ⑤の殿で十五m 内に味方の居ない者は狙いを外すだけでなく三歩退いて二秒半構える
const KZ1223S = !/[?&]k1223kzs=0(&|$)/.test(globalThis.location?.search || '');   // 12/23 19 UTC ⑤で砦の外の備に殿が居ない時は北の口の六十m 内の残る組（五人以上）を殿に
const KZ1220B = !/[?&]k1220kzb=0(&|$)/.test(globalThis.location?.search || '');   // 12/20 ④も布陣の備を門の外の持ち場に留める（関所 ④の味方 100m 内が薄い）
const KZ1220W = !/[?&]k1220kzw=0(&|$)/.test(globalThis.location?.search || '');   // 12/20 続きの段で行き先との間に塀があれば北の口を通す（試し役の頭）
const KZ1225V = !/[?&]k1225kzv=0(&|$)/.test(globalThis.location?.search || '');   // 12/25 全アカウントの一番の禁止：画面に映る兵（霧の手前）は外さない
const KZ1226S = !/[?&]k1226kzs=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 続きの段の持ち場に敵が二十秒来ない時は場を取った事に（刻切れの〔失〕除け）
const KZ1227F = !/[?&]k1227kzf=0(&|$)/.test(globalThis.location?.search || '');   // 12/27 06:40 右上の敵の数を、今立つ本物の敵の数（重み 800÷始めの兵）より下げない（後の加勢を討って〇に張り付いた）
const KZ1226SH = !/[?&]k1226kzsh=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 ①上がって十六秒の後も、十四歩内の岸の組の者は本人へ向き直る
const KZ1226S3 = !/[?&]k1226kzs3=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 ③で本人が二人討つまでは、残り少ない守兵へ味方の刃を二割（味方が討ち尽くして本人の討ち0のまま④へ進んだ）
const KZ1226ZW = !/[?&]k1226kzzw=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 ④の印の守兵が塀・柵の向こうで斬れない時は捨て置いて次へ（act bot 1420 の 288秒★★）
// 12/27 08:20 UTC クラウド 木津川口（徳川編）の一時間の持ち主（K1497 kaito 12/25「達成しやすいと簡単すぎて離脱される」・act bot 0803・0808・0808-2 の三本とも一言「ちょっと簡単すぎるかも」、
//   ③は四十二〜五十一秒・本人の討五・三・二で済んでいた）：③で本人が討つ数の下限（味方の刃を弱める間と段を進めない間）を二人から四人へ。刻限二百二十秒・守兵が尽きた時は今まで通り待たない（?k1227kz3k=0 で前）
const S3K = /[?&]k1227kz3k=0(&|$)/.test(globalThis.location?.search || '') ? 2 : 4;
const KZ1227S3O = !/[?&]k1227kz3o=0(&|$)/.test(globalThis.location?.search || '');   // 12/27 15:10 ③の守兵が尽きても奥の新手が残る間は本人の討ちを待つ
const KZ1227S3R = !/[?&]k1227kz3r=0(&|$)/.test(globalThis.location?.search || '');   // 12/27 ③の残りの守兵を本人の要る数だけ残す（下の damage の訳）
// 12/27 13:50 UTC クラウド 木津川口（徳川編）の一時間の持ち主（K1497・act bot 1333：②〔大手門を味方と打ち破る〕が六十七秒・本人の討一で③へ＝くぐり戸の組が出て四十五秒の刻で門の一割五分の下限が外れた）：
//   ②も③④と同じく、本人が四人討つまで（くぐり戸の組が出て七十秒まで）門を一割五分より下へ破らない。くぐり戸の組の数・強さ・本人へ来る刃は同じ（?k1227kz2k=0 で前＝二人・四十五秒）
const S2K_OLD = /[?&]k1227kz2k=0(&|$)/.test(globalThis.location?.search || '');
const S2K = S2K_OLD ? 2 : 4, S2T = S2K_OLD ? 45 : 70;
// 12/27 10:15 UTC クラウド 木津川口（徳川編）の一時間の持ち主（K1497・act bot 1001：④〔北の口で全延を追い払い幟を立てる〕が四十五秒・本人の討三で済み、味方が北の口を崩すのを見ているだけで段が進む。
//   12/26 の KZ1226-4K は関所待ちのまま main に無い）：④も③と同じく本人が四人討つまで、北の口の守兵を崩しただけでは⑤へ進めず、その間は本人の十歩内の敵へ味方の刃を一割五分。
//   守兵が尽きた時・斬れる相手が無い時（noFoeT）・百十秒の刻限は今まで通り待たない（詰まらない）。兵の数・強さ・描く物・出し入れは同じ（?k1227kz4k=0 で前）
const S4K = /[?&]k1227kz4k=0(&|$)/.test(globalThis.location?.search || '') ? 0 : 4;
// 1/2 09:00 UTC クラウド 木津川口（徳川編）の一時間の持ち主（K0102KZSR・枝 claude/k08-0102 の直しを今の main へ入れ直す。act bot --mobile 描かず 0347-3：
//   本人が囲まれた時の助け（surT）と④の付き添い（escT4）で呼んだ組が、着いた後の追う幅十六〜十八m の外の敵へ出ず二十秒立った＝型「着いて待つ」。二人に減った組は共通の頭の見張りにも掛からない）：
//   その二か所の着いた後の追う幅を、共通の頭の起こし（四十五m）に近い四十m に（兵の数・強さ・出し入れ・段・描く物は同じ・毎コマの仕事は増えない）。?k0102kzsr=0 で前
const KZ0102SR = !/[?&]k0102kzsr=0(&|$)/.test(globalThis.location?.search || '');
// 1/2 09:05 UTC 同じ持ち主（K1497・act bot --mobile 描かず 0848：④が四十八秒・本人の討1で⑤へ＝S4K〈四人〉を割る。④は noFoeT〈北の守兵が尽き北の口で四秒〉の口から進み、
//   この口だけ城からの加勢の残りを見ていなかった〈S4K の待ちは二割の口の KZ1228E4 にしか無い〉）：本人の④の討が S4K に届かない間、城からの加勢が残れば（④に入って百十秒まで）
//   noFoeT を数えない＝北の口へ駆けつける加勢と本人が斬り合う（百十秒の刻限・兵の数・強さ・出し入れ・描く物は同じ）。?k0102kze4=0 で前
const KZ0102E4 = !/[?&]k0102kze4=0(&|$)/.test(globalThis.location?.search || '');
// 1/2 09:55 UTC 同じ持ち主（act bot 0943：④の本人の討2・六十秒で⑤へ＝北の守兵も城の加勢も味方が討ち尽くし、本人の斬る相手が消えた）：
//   待たせる手（百十秒まで敵の居ない口で立たせる）は「着いても何も起きない」を作るので取らず、本人の④の討が S4K に届くまで、味方の刃を北の守兵へ二割五分→一割、
//   城の加勢へも同じ一割に（本人へ来る刃・敵の数・強さ・出し入れ・描く物は同じ・傷の掛け算一つで重さは変わらない）。?k0102kze4b=0 で前
const KZ0102E4B = !/[?&]k0102kze4b=0(&|$)/.test(globalThis.location?.search || '');
const KZ0102RM = !/[?&]k0102kzrm=0(&|$)/.test(globalThis.location?.search || '');   // 1/2 16:00 北の口の守兵・全延の組を間引き kizuRoom から外す（下の kizuRoom）
const KZ0102RT = !/[?&]k0102kzrt=0(&|$)/.test(globalThis.location?.search || '');   // 1/2 14:40 北の口の守兵を共通の供回りの移し（swapFar）から外す（下の F.w3 の所）
const KZ0102NF = !/[?&]k0102kznf=0(&|$)/.test(globalThis.location?.search || '');   // 1/2 13:00 ④の守兵と加勢が尽き本人の討が S4K に届けば、北の口の四秒を三十秒から数える（下の noFoeT）
// 12/28 09:50 UTC クラウド 木津川口（徳川編）の一時間の持ち主（18890：④が五十秒・本人の討1で⑤へ。KZ1224Z の『守兵が二人以下で本人が印の六歩内なら残りは退く』が、味方が守兵を崩した後は本人の討の数を見ずに残りを逃がし、noFoeT で四秒後に⑤へ抜けた）：
//   本人の④の討が S4K に届かない間は、残る二人は退かず、下の KZ1226AR で本人へ打ちかかる（尽きれば今まで通り⑤・百十秒の刻限も同じ・兵の数と出し入れは触らない・?k1228kzzk=0 で前）
const KZ1228ZK = !/[?&]k1228kzzk=0(&|$)/.test(globalThis.location?.search || '');
// 12/28 11:10 UTC クラウド 木津川口（徳川編）の一時間の持ち主（10:38 の回・POSLOG つき act bot --mobile 九本 1047・1051・1055：④の本人の討 7・10・5・9・4・7・3・5＝討3 の一本は④の始めの北の守兵が二人（nN2）で、
//   味方が守兵を討ち尽くすと『二割まで減って四十五秒』の行の S4K の待ちが northLeft＝0 で外れ、城からの加勢がまだ口に残るのに⑤へ移った）：
//   本人の④の討が S4K に届かない間は、北の守兵が尽きても城からの加勢が残る間は⑤へ移らない（加勢は印が指す・noFoeT と百十秒の刻限は同じ・兵の数と出し入れは触らない・?k1228kze4=0 で前）
const KZ1228E4 = !/[?&]k1228kze4=0(&|$)/.test(globalThis.location?.search || '');
const KZ1228S1 = !/[?&]k1228kzs1=0(&|$)/.test(globalThis.location?.search || '');   // 12/28 11:55 ①の詰まり止め（岸の印の上で敵の居ない間が続けば締める）
// 12/31 09:40 UTC クラウドし（K1756-121『幟は6秒で終わる』・act bot：⑤に入る時は北の口の組が1〜2人ずつで殿（八人／五人以上）が立たず⑤の本人の討0）：
//   殿が立たない時は、北の口の六十m 内に残る小さな組（櫓の上・無敵を除く）を合わせて四人以上なら一つの殿とし（殿が立った時はその組）、四十五秒踏みとどまらせ、
//   本人が⑤で二人討つか殿が二人を切るまで竿を数えない（味方の刃は殿へ二十分の一＝④の KZ1228N4 と同じ）。兵は足さず湧きも触らない・?k1231shi8=0 で前
const KZ1231SHI8 = !/[?&]k1231shi8=0(&|$)/.test(globalThis.location?.search || '');
// 12/31 17 UTC 雲JP26（K1756-121 の続き・紙 docs/specs/k1756_121_nobori_1231.md の「作る形」）：殿が退いた後（立たなかった時は⑤の頭）に、続きの段の一つ目
//   『博労淵の手』（休みと斬り合いの二段）を北の口の前へ先に寄せ、それを退けるまで竿を数えない。兵は足さず順だけ（勝ちの後は『明石全登の戻り』から）・?k1231jp5=0 で前
const KZ1231JP5 = !/[?&]k1231jp5=0(&|$)/.test(globalThis.location?.search || '');
const KZ1228N4 = !/[?&]k1228kzn4=0(&|$)/.test(globalThis.location?.search || '');   // 12/28 12:10 ④で本人が北の口に着くまで味方の刃を浅く・本人に打ちかかる者が居る間は締めない
// 12/28 11:15 UTC 同じ持ち主（act bot --mobile 1059-3 の 228秒★★「印『明石の守兵』に着いても六秒なにも起きない」＝③の守兵 (0,-26) の七・八m 手前で本人が味方に詰まって止まり、
//   KZ1227AR3・KZ1226AR の『六歩の内』に入らなかった。遊び手が『印に着いた』と見るのは十m の内）：印の守兵が本人へ打ちかかる間合いを六歩→十m（③と④の二か所・塀の見通しと二秒半は同じ・?k1228kzar10=0 で前）
const AR_R = /[?&]k1228kzar10=0(&|$)/.test(globalThis.location?.search || '') ? 6 : 10;
// 12/28 11:20 UTC 同じ持ち主（act bot --mobile 1108-2：④の討3・四十七秒で⑤へ＝残る全延の三人が北の塀の外へ押し出されて northLeft に数えられず、加勢も零で上の KZ1228E4 も掛からなかった。印は塀の外の者を指し本人は追っていた）：
//   同じ待ちに、印の指す全延の者が本人の三十m 内に居る間（④に入って百秒まで）も足す（百十秒の刻限・noFoeT は同じ・兵の数と出し入れは触らない・?k1228kze4=0 で前）
const KZ1226AR = !/[?&]k1226kzar=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 19:20 ④の印の守兵の六歩内に着いても寄って来ない時は、その者が本人へ打ちかかる（act bot 1915 の 216秒★★）
const KZ1227AR3 = !/[?&]k1227kzar3=0(&|$)/.test(globalThis.location?.search || '');   // 12/27 23 UTC ③も④の KZ1226AR と同じく、印の守兵の六歩内に着いても寄って来ない時はその者が本人へ打ちかかる（act bot 2201-3 の 244秒★★）
// 12/25 12時 UTC クラウド 木津川口の持ち主：直の despawn（行軍の列・逃げる兵・櫓の守り・間引き kizuRoom）にも手取川と同じ物差し（画面の中で霧の手前の兵は外さない）
function kzSeen(rt, u) {
  return KZ1225V && !!u.mesh && !u.offscreen && !u.isPlayer && (u.camD ?? 999) < Math.max(90, (rt.scene?.fog?.far || rt.world?.scene?.fog?.far || 0) + 5);
}
const KZ1225W2 = !/[?&]k1225kzw2=0(&|$)/.test(globalThis.location?.search || '');   // 12/25 戦の中で一人目を作る三つの跳ね（門脇の槍組の侍と足軽・浅野と蜂須賀の別手の騎馬）の形を支度で作ってつかむ
const KZ1220G = !/[?&]k1220kzg=0(&|$)/.test(globalThis.location?.search || '');   // 12/20 04 ②の門脇の槍組の継ぎを六人で・先手の寄せの間合いを三十四m（関所 ②の斬2〜4）
const KZ1220O = !/[?&]k1220kzo=0(&|$)/.test(globalThis.location?.search || '');   // 12/20 06 ④で奥の新手が北の口の守兵に加わる・先手に大手門を抜ける道（関所 ④の斬が薄い）
const KZ1223Q = !/[?&]k1223kzq=0(&|$)/.test(globalThis.location?.search || '');   // 12/23 ①で水際の槍組が入り江を渡り南の岸まで出て先手と早く当たる（関所 ①の百m 内の敵5・斬0）
const KZ1220M = !/[?&]k1220kzm=0(&|$)/.test(globalThis.location?.search || '');   // 12/20 ①で岸の槍組十六人が入り江へ下りて先手を迎え撃つ（関所 ①の斬0・百m 内の敵が薄い）
const KZ1220R = !/[?&]k1220kzr=0(&|$)/.test(globalThis.location?.search || '');   // 12/20 溜めの器の上限は部位の倍（頭・隙間 最大一・四倍）の後の傷で守る（③ 198秒 器があるのに 52→26→0 で倒れた）
const KZ1219O = !/[?&]k1219kzo=0(&|$)/.test(globalThis.location?.search || '');   // 12/19 くぐり戸の組を湧きの関所に動かさせない（popOk）
// 1/2 11:10 UTC クラウド 木津川口（徳川編）の持ち主（act bot --mobile 1020・1026-2：②の本人の討 0・2＝S2K 割れ）：
//   くぐり戸の組・門脇の槍組・二番手は門の三m 外（本人の二十四歩内）に立てていたので、共通の「目の前に湧かせない」（bhelp.js K1228 ①）が
//   組を砦の東 百十m (107,-7) へ移して歩かせ、組は七十秒そこに立ったまま門の前に出なかった。
//   門の内（閉じた扉と塀の陰・門の二・五m 内）に組ませ（その時だけ K1228 ① を外す）、閉じた扉の脇のくぐり戸から〇・四五秒に一人ずつ門の外へ出す。
//   目の前に湧かせない決まりは守る（湧くのは扉の陰・出るのは戸口から）。数・強さ・寄せ方は同じ。?k0102kzw=0 で前
const KZ0102W = !/[?&]k0102kzw=0(&|$)/.test(globalThis.location?.search || '');
const wicketFoe = (rt, name, wx, list, o) => {
  if (!KZ0102W || !rt.def) return foe(rt, name, { x: wx, z: GATE.z + 3 }, list, o);
  const d = rt.def, was = d.k1228Off; d.k1228Off = true; let g;
  try { g = foe(rt, name, { x: wx, z: GATE.z - 2.5 }, list, { ...o, width: 3, facing: 0 }); } finally { d.k1228Off = was; }
  if (g) { g.popOk = true; g._k08wx = wx; ((rt.flags._k08wk || (rt.flags._k08wk = [])).push(g)); }
  return g;
};
// 扉が閉じている間、門の内に居る組の兵を一人ずつくぐり戸から外へ出す（半秒に一人・毎コマの配列は作らない）
const wicketOut = (rt, dt) => {
  const F = rt.flags, L = F._k08wk; if (!L || !L.length || !F.gate?.alive) return;
  if ((F._k08wkT = (F._k08wkT || 0) - dt) > 0) return; F._k08wkT = 0.45;
  for (const g of L) {
    if (!g?.units) continue;
    for (const u of g.units) {
      // 扉の内の戸口の三・六m 内の者だけ（奥の者を門の外へ一息に飛ばさない・act bot 1059-2 の 189秒 (-3,-17)→(3,-9) の八m）
      if (!u.alive || u.gone || u.fleeing || u.pos.z > GATE.z + 0.2 || Math.hypot(u.pos.x - g._k08wx, u.pos.z - GATE.z) > 3.6) continue;
      u.pos.x = g._k08wx; u.pos.z = GATE.z + 0.9; u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z); u.mesh?.position.copy(u.pos); u.moveTo = null;
      return;
    }
  }
};
const KZ1219T = !/[?&]k1219kzt=0(&|$)/.test(globalThis.location?.search || '');   // 12/19 ②で門脇の槍組が打って出て門の前の先手と突き合う
const KZ1219A = !/[?&]k1219kza=0(&|$)/.test(globalThis.location?.search || '');   // 12/19 ①も先手を共通の頭に渡さず岸の持ち場へ
const KZ1219F = !/[?&]k1219kzf=0(&|$)/.test(globalThis.location?.search || '');   // 12/19 ①②の先手の noAI を共通の前線張り（all_out.js frontSpread）に外させない
const KZ1219B = !/[?&]k1219kzb=0(&|$)/.test(globalThis.location?.search || '');   // 12/19 布陣の徳川の備を段ごとに本人の後ろへ繰り出し、遠景へ戻させない
const KZ1219C = !/[?&]k1219kzc=0(&|$)/.test(globalThis.location?.search || '');
const KZ1219Q = !/[?&]k1219kzq=0(&|$)/.test(globalThis.location?.search || '');   // 12/19 20:15 ②の門脇の槍組を②の二秒で出す（本人が岸から門へ歩く始めの二十秒の斬0を埋める）
const KZ1219E = !/[?&]k1219kze=0(&|$)/.test(globalThis.location?.search || '');   // 12/19 20:35 ③で守兵が尽きたのに命半分を切った本人を待って奥の新手が出ず、印の所で何も起きない間を切る
const KZ1219R = !/[?&]k1219kzr=0(&|$)/.test(globalThis.location?.search || '');   // 12/19 ②の門脇の槍組が尽きたら二番手の槍組が継ぐ（門の閉じた間の斬り合いを切らさない）   // 12/19 ②の備は入り江を渡った北岸に（③の門の外へ間に合う）
// 組の生存数には手負いの将も残る。目標と行き先は、まだ戦える守兵でそろえる。
const sum = (gs, eligible = fightable) => {
  let n = 0;
  for (const g of gs) if (alive(g)) for (const u of g.units) if (eligible(u)) n++;
  return n;
};
function fightingTarget(groups, p, north, eligible = fightable, nearGate = !!north) {
  let best = null, distance = Infinity;
  for (const g of groups) {
    if (!alive(g)) continue;
    for (const u of g.units) {
      if (!eligible(u)) continue;
      if (north && g !== north.engun && !guardsNorth(u)) continue;
      // 11/19 クラウド持ち主（act bot POSLOG 294〜332秒）：④の印が砦の東の塀の外 (31〜38,-56〜-40) に散った城からの加勢へ跳び、本人が塀の外へ追って命三割→一割。
      //   加勢は北の口の前（口から十六歩・柵の幅）にいる者を先に指す。口の前に一人もいなければ今まで通り（数え方・達成は同じ）
      if (nearGate && g === north.engun && (Math.abs(u.pos.x) > WALL_X + 4 || u.pos.z < NGATE.z - 16)) continue;
      const d = (u.pos.x - p.x) ** 2 + (u.pos.z - p.z) ** 2;
      if (d < distance) { best = u; distance = d; }
    }
  }
  return best;
}
// 12/05 12:55 UTC クラウド持ち主（act bot 1241 の倒れ 158秒：③のピンが東の塀沿いを北へ引く守兵 (8,-27)→(11,-31) を追い、本人が門の内の弓鉄砲と奥の新手の前（敵四十九）へ出て十一秒で命八割→二割半）：
//   ピンと試し役の行き先は、砦の南の半分（大手門から二十歩・z>-26）にいる守兵を先に指す。南の半分に一人もいなければ今まで通り（数え方・達成・敵の数は同じ）
const guardsSouth = (u) => guardsInside(u) && u.pos.z > INSIDE.z + 4;
const insideTarget = (F, p) => fightingTarget(F.s3, p, null, guardsSouth) || fightingTarget(F.s3, p, null, guardsInside);
// 守兵が隅に残る長期戦でも、砦内を守る達成条件と印・自動操作の行き先をそろえる。
const insideCanHold = (F, t) => F.okuOn && (t - F.tS > 180 || (t - F.tS > 100 && sum(F.s3, guardsInside) <= F.gN * 0.4));
const shoreTarget = (F, p) => fightingTarget(F.s1, p, null, guardsShore);
const shoreCanHold = (F, t) => sum(F.s1, guardsShore) <= F.fN * 0.4 || (F.shoreJoined && t - F.tS > 240);
// 別手がまだ南にいる時は南東の角を回り、砦内なら開いた横塀から外へ出る。
function eastRearPath(p) {
  const path = kwp([[44, -72], [20, -72]]);
  if (p.z >= GATE.z) path.unshift(...kwp([[46, 14]]));
  else if (p.x <= WALL_X && p.z >= WALL_N) path.unshift(...kwp([[20, -30], [44, -30]]));
  return path;
}
// 味方の隊は持ち場（anchor）を移すだけ。兵は走って付いてくる（名のある武将の隊は order の move で動かない）
const hold = (g, x, z) => { if (!g || g.routed) return; g.anchor.x = x; g.anchor.z = z; g.order = 'hold'; g.dest = null; g.path = null; g.focus = null; };
// 浅野勢と池田勢は、残る横塀へ直進せず、開いた南面か東西の切れ目から入る。
// ④へ進んだ時も、まだ外にいる組の経路を消さない。
// 11/17 クラウド持ち主（act bot 502秒 達成・本人の討ち取り4／味方101「斬り合う相手が少なくて退屈」）：
//   砦の内（③）で、本人から二十歩内に打って出た敵の組を一つだけ本人へ向ける（岩村の huntPlayer の小さい形）。
//   敵の数・強さは変えない。本人の命が六割半を切ったら、塀を挟んだら、組が崩れたら放す（倒れの多い戦なので一組まで）。
//   ④の北の口は向けない（試しの act 3回で、④で退く本人を追わせると一度倒れた）。
// 11/18 21:05 クラウド持ち主（act bot POSLOG：③の百秒の大半を本人が竹束・塀の陰に庇い（庇）・避け（避）、門の内の弓鉄砲十三人がそろって本人を狙い続け、③の本人の討ち取り0〜3）：
//   門の内の弓鉄砲は寄せ手の塊へ撃つ。本人を狙うのは近い四人まで（うち鉄砲は二挺まで）、残りは四十歩内の一番近い味方へ（射手の数・強さ・矢玉の雨はそのまま）
function spreadVolley(rt) {
  const F = rt.flags, me = rt.player.u;
  if (!me.alive || !alive(F.inner)) return;
  const on = [];
  for (const o of F.inner.units) if (o.alive && !o.fleeing && o.target === me) on.push([Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z), o]);
  if (on.length <= 2) return;
  on.sort((a, b) => a[0] - b[0]);
  // 鉄砲は二挺まで（火縄の狙いを避けるたびに走り、③の息が一割を切って庇い続けた。act bot 21:10）
  let kept = 0, guns = 0;
  for (const [, o] of on) {
    if (kept < 4 && (o.type !== 'gun' || guns < 2)) { kept++; if (o.type === 'gun') guns++; continue; }
    let mate = null, md = 40;
    for (const a of rt.army.units) {
      if (!a.alive || a.team !== me.team || a === me || a.isStruct || a.fleeing || a.woundOut || a.civ || a.invuln) continue;
      const d = Math.hypot(a.pos.x - o.pos.x, a.pos.z - o.pos.z);
      if (d < md) { md = d; mate = a; }
    }
    if (mate) { o.target = mate; o.aiT = Math.max(o.aiT || 0, 2); }
  }
}
// 12/12 21:30 UTC クラウド 木津川口（徳川編）の持ち主（act bot --mobile 2122：③の砦の内で、共通の K826『塀の裏の城方の鉄砲衆』（塀の内の足場に据わり外を向く）が
//   本人の背から一〜一・二m で四回斬り（傷の八割・79）、187秒に倒れた）：外を向いて塀に据わった撃ち手は、塀の内側に入った本人を背中越しに斬らない。
//   本人の三・五m 内で本人を的にした据わりの撃ち手は、四十歩内の味方を的に替える（いなければ一秒半待つ）。数・強さ・撃ち方は同じ。?k1212kz7=0 で前
const KZ7 = !/[?&]k1212kz7=0(&|$)/.test(globalThis.location?.search || '');
function perchSpare(rt) {
  const me = rt.player.u;
  if (!KZ7 || !me.alive) return;
  for (const o of rt.army.units) {
    if (!o.alive || !o.perch || o.target !== me || !o.group || !o.group.k826) continue;
    if (Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z) > 3.5) continue;
    let mate = null, md = 40;
    for (const a of rt.army.units) {
      if (!a.alive || a.team !== me.team || a === me || a.isStruct || a.fleeing || a.woundOut || a.civ || a.invuln) continue;
      const d = Math.hypot(a.pos.x - o.pos.x, a.pos.z - o.pos.z);
      if (d > 4 && d < md) { md = d; mate = a; }
    }
    o.atk = null;
    if (mate) { o.target = mate; o.aiT = Math.max(o.aiT || 0, 2); } else { o.target = null; o.aiT = Math.max(o.aiT || 0, 1.5); }
  }
}
function thinMob(rt) {
  const me = rt.player.u;
  // 11/21 23:22 クラウド持ち主（act bot 8本に2本：③の入り口で守兵に囲まれ八秒で命67→21→倒れ。半分を切ってからでは間に合わない）：命六割半から割る
  if (!me.alive || me.hp >= me.maxHp * 0.65) return;
  const on = [];
  for (const o of rt.army.units) {
    if (!o.alive || o.team === me.team || o.target !== me || o.isStruct || o.fleeing || o.woundOut || o.perch) continue;
    const d = Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z);
    if (d < 7) on.push([d, o]);
  }
  const keep = me.hp < me.maxHp * 0.35 ? 1 : 2;
  if (on.length <= keep) return;
  on.sort((a, b) => a[0] - b[0]);
  for (const [, o] of on.slice(keep)) {
    if (o.name) continue;
    let mate = null, md = 8;
    for (const a of rt.army.units) {
      if (!a.alive || a.team !== me.team || a === me || a.isStruct || a.fleeing || a.woundOut || a.civ) continue;
      const d = Math.hypot(a.pos.x - o.pos.x, a.pos.z - o.pos.z);
      if (d < md) { md = d; mate = a; }
    }
    // 11/22 09:50 クラウド持ち主（act bot --mobile 3本に1本：③で砦の奥 (5,-28) へ一人で入り、命56 から明石の守兵三人に一秒半で倒れた。近くに味方がいないと割れずに残っていた）：
    //   近くに味方がいなければ、三人目からは一息（一秒余り）間を取る（数・強さは同じ）
    // 12/12 16:45 UTC クラウド 木津川口の持ち主：〇・五秒ごとに間を取り直すと、同じ敵が本人の一歩内で何もせず立ち続けた（act bot 1619・551秒『すぐそばの敵が6秒なにもしない』★★13回・訳 aiT1 行無）。
    //   間を取らせるのは一人につき四秒に一度まで（間の後は斬りかかる）。?apx k1212kzt0 で前
    if (!mate) { const t = rt.t || 0; if (!globalThis.__apx?.k1212kzt0) { if (t - (o._kzThinT ?? -99) < 4) continue; o._kzThinT = t; } o.target = null; o.atk = null; o.aiT = Math.max(o.aiT || 0, 1.2); continue; }
    o.target = mate; o.atk = null; o.aiT = Math.min(o.aiT || 0, 0.3);
    if (!(mate.atk && mate.target?.alive)) { mate.target = o; mate.aiT = Math.min(mate.aiT || 0, 0.3); }
  }
}
function huntPlayer(rt, F, dt) {
  if ((F._huntT = (F._huntT || 0) - dt) > 0) return;
  F._huntT = 0.5;
  const P = rt.player.u;
  const on = P?.alive && F.step === 3 && P.hp >= P.maxHp * 0.65;
  const c = F._huntC || (F._huntC = { x: 0, y: 0, z: 0 });
  const ok = (g) => {
    if (!on || g.routed || !g.count || g.order !== 'attack' || g === F.zen || g === F.inner) return false;
    g.center(c); c.y = rt.world.heightAt(c.x, c.z);
    return Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 20 && !rt.army.wallBetween(c, g.team, P.pos);
  };
  let cur = F._hunter;
  if (cur && (cur.focus !== P || !ok(cur))) {
    if (cur.focus === P) { cur.focus = null; for (const u of cur.units) if (u.target === P) { u.target = null; u.aiT = 0; } }
    cur = F._hunter = null;
  }
  if (cur || !on) return;
  for (const g of rt.army.groups) if (g.team === 1 && !g.focus && !g.isPlayerSquad && ok(g)) { g.focus = P; F._hunter = g; return; }
}
function holdInside(g, x, z) {
  if (!g || g.routed) return;
  // 合流中は開いた入口までの経路を保ち、最後の持ち場だけ移す。
  // 隊の中心が既に内側でも、後ろの兵はまだ横塀の外に残る。
  if (g.order === 'path' && g.path?.length) {
    const last = g.path[g.path.length - 1];
    last[0] = x; last[1] = z;
    // 終点で後列を待つ間は添字が経路の末尾を越える。
    // 行き先だけ替えると旧持ち場で待ち続けるため、最後の区間を歩き直す。
    g.pathIdx = Math.min(g.pathIdx, g.path.length - 1);
    return;
  }
  const c = g.center();
  hold(g, x, z);
  // 北の塀の外へ押し出された隊は、横塀の切れ目から戻る。
  // 東西の座標だけで内側とみなすと、北門の脇の板塀に直進して止まる。
  const side = Math.sign(c.x) || 1;
  if (c.z < WALL_N) {
    g.anchor.x = c.x; g.anchor.z = c.z;
    g.order = 'path'; g.path = [[side * (WALL_X + 12), Math.min(c.z, WALL_N - 8)], [side * (WALL_X + 12), -30], [side * 12, -30], [x, z]]; g.pathIdx = 0;
    g.onArrive = (q) => { q.order = 'hold'; };
    return;
  }
  if (Math.abs(c.x) <= WALL_X) return;
  const entryZ = c.z > GATE.z ? GATE.z + 18 : -30;
  g.anchor.x = c.x; g.anchor.z = c.z;
  g.order = 'path'; g.path = [[side * (WALL_X + 12), entryZ], [side * 12, entryZ], [x, z]]; g.pathIdx = 0;
  g.onArrive = (q) => { q.order = 'hold'; };
}
const gauss = (x, z, cx, cz, s) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / s);
// 北の口の守りに残る数（柵の外へ押し出された者は守りから外れた者として数えない。追えずに④が止まらないように）
const guardsNorth = (u) => fightable(u) && !u.k08Cut && Math.abs(u.pos.x) < WALL_X - 0.5 && u.pos.z < GATE.z && u.pos.z > WALL_N - 4;
// 印と自動操作も達成判定と同じ守兵を追う。北門の外から来る加勢は別に数える。
const northTarget = (F, p) => fightingTarget(F.s4, p, F) || fightingTarget(F.s4, p, F, fightable, false);
// 北門をまたぐ時は、手当てに下がる場合も開いた門を通る。
// 12/24 08:10 UTC クラウド 木津川口（徳川編）の一時間の持ち主（07:38 の回・act bot --mobile 描かず POSLOG 0758 の〔失〕443秒）：続きの段で本人が北の柵の内の際 (-17〜-21,-58) に
//   百七十秒立ち、柵の外の寄せ（-25〜-35,-83〜-100）へ柵越しに押し続けて段の上限で負けた。柵の際では本人の z が −58 を数センチ越え（板の厚みの内）、
//   下の「柵の外か」を z だけで決めていたので外の行き先と同じ側とみなし、北の口を回らずに真っすぐ押していた → 柵の線の一歩二割の内では、
//   砦の内の一点との間に塀があるかで側を決める（試し役の頭だけ・?k1224kzs=0 で前）
const FLEE_W = { x: 0, z: 0 }, FLEE_B = { army: null };
const KZ1224S = !/[?&]k1224kzs=0(&|$)/.test(globalThis.location?.search || '');
const KZ1224A = !/[?&]k1224kza=0(&|$)/.test(globalThis.location?.search || '');
const KZ1224Z = !/[?&]k1224kzz=0(&|$)/.test(globalThis.location?.search || '');
const KZ1224R = !/[?&]k1224kzr=0(&|$)/.test(globalThis.location?.search || '');
const KZ1224F = !/[?&]k1224kzf=0(&|$)/.test(globalThis.location?.search || '');
// 12/24 20:40 UTC クラウド 木津川口の持ち主：act bot --mobile 描かず 2022 の 635秒に本人の組の三人が 155秒から routed のまま（士気250%・敵15m）。
//   KZ1224R は二十五m 内に敵がいると脇差を抜かず、前線の本人の脇では四百八十秒戻らなかった → 崩れて二十五秒たてば敵が近くても抜く。?k1224kzx=0 で前
const KZ1224X = !/[?&]k1224kzx=0(&|$)/.test(globalThis.location?.search || '');
const KZ1224G = !/[?&]k1224kzg=0(&|$)/.test(globalThis.location?.search || '');
// 12/25 03:40 UTC クラウド 木津川口（徳川編）の一時間の持ち主（act bot --mobile 0148 の 350秒「号令『突撃』…逃3（組 155秒から routed のまま）」）：
//   KZ1224R・KZ1224F の脇差は手の骨（u.hand）の無い兵（形を持たない描かない兵）を飛ばし、その者は得物を捨てたまま（u.dropped）で共通の rallySquad に集められなかった。
//   手の骨が無い兵は脇差の値だけ持たせる（形が無いので見た目は変わらない・数と強さは脇差の時と同じ）。?k1225kzh=0 で前
const KZ1225D = !/[?&]k1225kzd=0(&|$)/.test(globalThis.location?.search || '');
const KZ1225B = !/[?&]k1225kzb=0(&|$)/.test(globalThis.location?.search || '');
const KZ1225H = !/[?&]k1225kzh=0(&|$)/.test(globalThis.location?.search || '');
function kzSidearm(rt, u) {
  if (u.hand) { try { rt.army.drawSidearm(u); return true; } catch (e) { return false; } }
  if (u.mesh) return false;   // 形はあるのに手の骨が無い者は今のまま（見た目に得物が出ないので）
  u.wpnKind = 'sword'; u.sidearm = true; u.dropped = null;
  u.range = 0; u.cdBase = 1.7; u.cd = Math.min(u.cd ?? 0.6, 0.6); u.windup = 0.5; u.dmg = 9; u.reach = 1.25; u.reload = null; u.atk = null; u.swing = null;
  return true;
}
// 12/25 04:20 UTC クラウド 木津川口（徳川編）の一時間の持ち主（act bot --mobile 0401 の 628秒・0407 の 765秒「号令『突撃』『続け』…戦列を離れている」＝
//   終の逆寄せ（k780_jikan）の間は戦の update が止まる（jikanFrozen）ので、本人の組の立て直し（KZ1224R・F・G・KZ1225D）が一コマも回らず、崩れた組が四十秒余り逃げたままだった）：
//   立て直しを kzSquadTick に一つにまとめ、逆寄せの間も毎コマ回る口（k780HoldTick）からも回す（数と強さは同じ・新しく湧かさない）。?k1225kzq=0 で前
const KZ1225Q = !/[?&]k1225kzq=0(&|$)/.test(globalThis.location?.search || '');
function kzSquadTick(rt, dt) {
  const F = rt.flags;
    if (KZ1224R && (F._kzRT = (F._kzRT || 0) - dt) <= 0) {
      F._kzRT = 1;
      for (const g of rt.squadGroups || []) {
        if (!g.routed || !g.count) { g._kzRoutT = 0; continue; }
        if ((g._kzRoutT = (g._kzRoutT || 0) + 1) <= 12) continue;
        for (const u of g.units) {
          if (!u.alive || u.gone || u.isPlayer || !u.fleeing || u.downed || u.dragging || u.woundOut || u.rearWound || u.noTarget || !u.dropped && u.wpn) continue;
          let foe = false;
          rt.army.forNear?.(u.pos.x, u.pos.z, 25, (o) => { if (!foe && o.alive && o.team !== u.team && !o.fleeing && !o.civ && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 25) foe = true; });
          if (foe && !(KZ1224X && g._kzRoutT > 25) || !u.hand && !KZ1225H) continue;   // KZ1224X：崩れて二十五秒を越えたら敵が近くても抜く（共通の rallySquad も二十秒で敵が近くても集める）
          kzSidearm(rt, u);
        }
      }
      // 12/24 21:30 UTC クラウド 木津川口（徳川編）の一時間の持ち主（act bot --mobile 2048 の 654秒・POSLOG 2055 の 647〜678秒）：
      //   組は崩れていない（routed 無し・士気27）のに、一人ずつ逃げた本人の組の者が四十→百四m と逃げ続けた。共通の個人の立ち直り（army_morale.js）は
      //   旗か本人の三十m 内・組の士気35以上でないと戻さず、上の脇差の手も崩れた組だけ。逃げて十二秒たち二十五m 内に敵のいない深手でない者は、
      //   得物を捨てていれば脇差を抜き、本人の後ろへ戻る（数と強さは同じ）。?k1224kzf=0 で前
      // 12/25 03:55 UTC クラウド 木津川口（徳川編）の一時間の持ち主（act bot --mobile POSLOG_X 0330・0334 の組の写し：逃げていない組の者が得物を捨てたまま（落1〜2）立ち続けた。
      //   共通の rallySquad は !u.dropped の者しか集めず、上の脇差の手は逃げ手だけ）：逃げていない・深手でない組の者が得物を捨てていれば脇差を抜く（数と強さは同じ）。?k1225kzd=0 で前
      // 12/25 23:45 UTC クラウド 木津川口（徳川編）の一時間の持ち主（act bot --mobile 2315 の POSLOG：本人の組の六人の命が、敵が八十〜百m 離れた間も
      //   二十秒に四〜五分ずつ減り続け〔共通の wounds.js は名の無い兵の血を止めない〕、157秒の斬り合いの後 501秒までに皆が倒れ、終の逆寄せを本人ひとりで戦った）：
      //   二十五m 内に敵のいないまま八秒たった本人の組の者は傷を縛る（共通の bindWound＝血を一割へ・命は戻さない・数と強さは同じ）。?k1225kzb=0 で前
      if (KZ1225B) for (const u of rt.squad || []) {
        const BT = (F._kzBT ||= new WeakMap());
        if (!u.alive || u.gone || u.isPlayer || !(u.wounds?.bleed > 0.0001)) { BT.delete(u); continue; }
        let foe = false;
        rt.army.forNear?.(u.pos.x, u.pos.z, 25, (o) => { if (!foe && o.alive && o.team !== u.team && !o.fleeing && !o.civ && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 25) foe = true; });
        if (foe) { BT.delete(u); continue; }
        const n = (BT.get(u) || 0) + 1; if (n >= 8) { bindWound(u); BT.delete(u); } else BT.set(u, n);
      }
      if (KZ1225D) for (const u of rt.squad || []) {
        if (!u.alive || u.gone || u.isPlayer || u.fleeing || !u.dropped || u.downed || u.dragging || u.woundOut || u.rearWound || u.noTarget || u.climb || u.perch) continue;
        kzSidearm(rt, u);
      }
      if (KZ1224F) for (const g of rt.squadGroups || []) {
        if (g.routed || !g.count) continue;
        for (const u of g.units) {
          if (!u.alive || u.gone || u.isPlayer || !u.fleeing || !u.moraleFleeDir || u.downed || u.dragging || u.woundOut || u.rearWound || u.noTarget || u.hp < u.maxHp * 0.35 || !(rt.army.time - (u.fleeT ?? rt.army.time) > 12)) continue;
          let foe = false;
          rt.army.forNear?.(u.pos.x, u.pos.z, 25, (o) => { if (!foe && o.alive && o.team !== u.team && !o.fleeing && !o.civ && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 25) foe = true; });
          if (foe) continue;
          if (u.dropped || !u.wpn) { if (!u.hand && !KZ1225H || !kzSidearm(rt, u)) continue; }
          u.fleeing = false; u.moraleFleeDir = null; u.fright = 0; u.backUntil = 0; u.squadRallyTo = null; u.squadRallySince = null; u.moveTo = null; u.target = null; u.atk = null; u.aiT = 0;
        }
      }
      // 12/24 22:50 UTC クラウド 木津川口（徳川編）の一時間の持ち主（act bot --mobile 2122 の 519秒「号令『突撃』…戦列を離れている」＝残る三人が逃1・後傷2）：
      //   共通の組の立て直し（battle.js regroupSquad）は動ける者が一人以下の時に四十五m 内の味方の隊からしか回さず、⑤の砦の北の口では
      //   味方の備が三十九〜六十m 離れている刻がある（2227 の POSLOG）→ 共通が三十秒の間に回せなかった時だけ、百m 内の味方の隊から名の無い兵を
      //   本人の組へ回す（元の隊の数から移すだけ・新しく湧かさない・強さは同じ・九十秒に一度）。?k1224kzg=0 で前
      if (KZ1224G && rt.squadGroups?.length && !rt.over && rt.player?.u?.alive && !(F._kzGT > rt.t) && !((rt.regroupT || 0) > rt.t + 3)) {
        const P = rt.player.u, able = (u) => u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.rearWound && !u.downed && !u.noTarget && !u.dropped && !u.dragging;
        if ((rt.squad || []).filter(able).length <= 1) {
          F._kzG0 = F._kzG0 ?? rt.t;
          if (rt.t - F._kzG0 > 30) {
            let best = null, bd = 100;
            for (const g of rt.army.groups) {
              if (g.team !== P.team || g.isPlayerSquad || g.routed || g.civ || g.honjin || g.fixed || g.stay || g.guard || g === F.ramG || g.count < 6 || rt.def.noRegroupFrom?.(rt, g)) continue;
              const c = g.center(); const d = c ? Math.hypot(c.x - P.pos.x, c.z - P.pos.z) : 1e9;
              if (d < bd && g.units.filter((u) => able(u) && !u.name && !u.invuln && u.type !== 'busho' && u !== g.leader && !u.mounted && !u.perch && !u.climb).length >= 4) { bd = d; best = g; }
            }
            const sq = rt.squadGroups.find((q) => q.count > 0 && !q.routed) || rt.squadGroups.find((q) => q.kind === 'spear' || !q.kind) || rt.squadGroups[0];
            if (best && sq) {
              const pool = best.units.filter((u) => able(u) && !u.name && !u.invuln && u.type !== 'busho' && u !== best.leader && !u.mounted && !u.perch && !u.climb);
              const take = pool.slice(0, Math.min(4, Math.max(0, pool.length - 3)));
              for (const u of take) {
                best.units.splice(best.units.indexOf(u), 1);
                u.group = sq; u.slot = sq.units.length; sq.units.push(u);
                u.isSub = true; u.target = null; u.atk = null; u.aiT = 0;
                rt.squad.push(u);
              }
              if (take.length) {
                best.initial = Math.max(0, (best.initial || 0) - take.length);
                for (let i = 0; i < best.units.length; i++) best.units[i].slot = i;
                if (rt.tracker) rt.tracker.subsInit = (rt.tracker.subsInit || 0) + take.length;
                sq.initial = Math.max(sq.initial || 0, sq.units.length);
                sq.routed = false; sq.wavered = false; sq.morale = Math.max(sq.morale || 0, 70); sq._fitAt = 0; sq.focus = null;
                if (sq.order === 'flee') sq.order = 'follow';
                F._kzGT = rt.t + 90; F._kzG0 = null; F._kzGN = (F._kzGN || 0) + take.length;
              } else F._kzGT = rt.t + 5;
            } else F._kzGT = rt.t + 5;
          }
        } else F._kzG0 = null;
      }
    }
}
function northOut(b, pos) {
  if (!KZ1224S || Math.abs(pos.z - WALL_N) > 1.2 || Math.abs(pos.x) > WALL_X) return pos.z < WALL_N;
  try { return !!b.army.wallBetween(pos, -1, { x: pos.x, z: WALL_N + 3 }); } catch (e) { return pos.z < WALL_N; }
}
function goNorthTo(b, inp, goTo, target, radius) {
  const p = b.player, pos = p.u.pos;
  // 手当てへ下がる時も竹束の列を斜めに横切らない。
  // 門前の左右から陰へ直進すると、竹束に当たったまま撃たれ続ける。
  if (pos.z > GATE.z && pos.z < GATE.z + 16.2 && target.z >= GATE.z + 16.2 && Math.abs(pos.x) > 2.5) {
    if (pos.z > GATE.z + 12.5) goTo(p, inp, pos.x, GATE.z + 12, 0.4);
    else goTo(p, inp, GATE.x, pos.z, 1);
    return;
  }
  // 竹束の陰から戦線へ戻る時も、先に中央の通り道へ出る。
  if (pos.z > GATE.z + 16.2 && target.z < GATE.z + 15 && Math.abs(pos.x) > 2.5) {
    goTo(p, inp, GATE.x, pos.z, 1);
    return;
  }
  // 北門の外から横塀の外の敵へ戻る時は、先に北門をくぐる。
  // 横塀の切れ目へ先に向かうと、まだ残る北の塀を斜めに横切って止まる。
  const pOut = northOut(b, pos);
  if (pOut && Math.abs(pos.x) <= WALL_X && target.z >= WALL_N && b.army.wallBetween(pos, -1, target)) {
    goTo(p, inp, NGATE.x, Math.abs(pos.x - NGATE.x) > 2.5 ? WALL_N - 8 : WALL_N + 4, 2);
    return;
  }
  // 東西の塀の外へ押し出された時も、③で開いた切れ目を通る。
  // 北門と同じ側にいるだけでは、北寄りの塀を斜めに横切れない。
  // 北門もまたぐ行き先では、横の塀の切れ目を先に通す。
  // 北門へ先に寄ると、切れ目の無い北寄りの横塀に詰まる。
  if (b.flags.step >= 3 && b.army.wallBetween(pos, -1, target)) {
    for (const side of [-1, 1]) {
      const outside = side * pos.x > WALL_X;
      if (outside === (side * target.x > WALL_X)) continue;
      const approach = side * (WALL_X + (outside ? 4 : -4));
      const through = side * (WALL_X + (outside ? -4 : 4));
      goTo(p, inp, Math.abs(pos.z + 30) > 2.5 ? approach : through, -30, 2);
      return;
    }
  }
  // 11/18 20:05 クラウド持ち主（act bot POSLOG：③で門の外 (16,11) から塀の内の東寄りの守兵 (23,-12) へ直に向かい、南の塀に阻まれて
  //   東の塀の外 (73,-10) まで回り込み、③の六十秒を砦の外で過ごした・③の討ち取り0）。南の塀の外からは破れた大手門をくぐる
  if (b.flags.step >= 3 && pos.z > GATE.z && Math.abs(pos.x) <= WALL_X && target.z < GATE.z && b.army.wallBetween(pos, -1, target)) {
    goTo(p, inp, GATE.x, Math.abs(pos.x - GATE.x) > 2.5 ? GATE.z + 4 : GATE.z - 4, 1.5);
    return;
  }
  if ((target.z < WALL_N) !== pOut && b.army.wallBetween(pos, -1, target)) {
    const outside = pOut;
    const approach = outside ? WALL_N - 8 : WALL_N + 4;
    const through = outside ? WALL_N + 4 : WALL_N - 8;
    goTo(p, inp, NGATE.x, Math.abs(pos.x - NGATE.x) > 2.5 ? approach : through, 2);
    return;
  }
  goTo(p, inp, target.x, target.z, radius);
}
const northLeft = (F) => {
  let n = 0;
  // 行き先と同じく、敗走した組・討死処理中・負傷して退場中の者は数えない。
  for (let i = 0; i < 2; i++) {
    const g = i ? F.zen : F.w3;
    if (!alive(g)) continue;
    for (const u of g.units) if (guardsNorth(u)) n++;
  }
  return n;
};
// 残兵を追い切れない時も、両方の組を半数まで崩して北の口を保てる。
// 自動操作も同じ条件で追撃から持ち場の確保へ切り替える。
const northCanHold = (rt) => northLeft(rt.flags) <= rt.flags.nN * 0.5 && engun.remaining(rt) <= (rt.flags.engunN || 0) * 0.5;
// 後備が実際に押し返せば制圧へ移る。合流が詰まった時だけ従来の三分を待つ。
const northHoldReady = (rt) => rt.flags.engunPushedBack || rt.t - rt.flags.tS > 180;
// 刻限後は北の口への参加が必要。残兵の印を追い続けると参加できず段が止まる。
const northReturn = (rt) => rt.t - rt.flags.tS > 110 || (northHoldReady(rt) && northCanHold(rt));
// 面の拾い直しを待たず、板塀の厚みで視点を止める。壊した区画は通す。
function fenceCameraFraction(from, to, fences) {
  let hit = null;
  for (const f of fences) {
    if (!f.struct.alive || f.struct.hp <= 0) continue;
    let enter = 0, exit = 1;
    for (let axis = 0; axis < 3; axis++) {
      const p = axis === 0 ? from.x : axis === 1 ? from.y : from.z;
      const d = (axis === 0 ? to.x : axis === 1 ? to.y : to.z) - p;
      const lo = axis === 0 ? f.x0 : axis === 1 ? f.y0 : f.z0;
      const hi = axis === 0 ? f.x1 : axis === 1 ? f.y1 : f.z1;
      if (Math.abs(d) < 1e-8) {
        if (p < lo || p > hi) { exit = -1; break; }
      } else {
        const a = (lo - p) / d, b = (hi - p) / d;
        enter = Math.max(enter, Math.min(a, b));
        exit = Math.min(exit, Math.max(a, b));
      }
      if (enter > exit) break;
    }
    if (enter <= exit && (hit === null || enter < hit)) hit = enter;
  }
  return hit;
}
const flee = (g, shore = false) => {
  if (!g || g.count <= 0) return;
  // 岸の組は東の塀の外へ、それ以外は開いた北の口から博労淵へ退く。
  // 向きだけで逃がすと、東西の塀に当たって退き口へ出られない。
  // 既に士気が崩れた組にも退路を渡す。共通処理の fleeSet は退路の指定済みとは限らない。
  if (!g.k08RetreatSet) {
    g.k08RetreatSet = true;
    g.fleeDir = shore ? { x: 1, z: 0 } : { x: 0, z: -1 }; g.fleeSet = true;
    const c = g.center();
    if (shore) {
      g.fleePath = kwp([[44, Math.max(4, c.z)], [132, 4]]);
      for (const u of g.units) { u.perch = null; u.fleePath = null; u.fleePathIdx = 0; }
    } else retreatNorth(g);
  }
  g.noRout = false; g.noAI = false; g.routed = true; g.order = 'flee'; g.onArrive = null; g.focus = null;
  // 11/18 夜50-14（せっかち bot 333秒「崩れた部隊が、また戦っている」北の口の守兵・全延の組）：退く下知の時に名の無い兵の相手を外して背を向けさせる（櫓の上の殿・名のある将は今のまま）
  // 11/19 08:20 クラウド持ち主（act bot「崩れた部隊が、また戦っている」明石全延の組・flee 三回）：全延本人は討てない名のある将として外していたため、退く下知の後も馬上で本人と斬り合っていた。
  //   全延は博労淵へ退いて生き延びる人なので、退く時は全延も相手を外す（櫓の上の殿・ほかの名のある将は今のまま）
  for (const u of g.units) if (u.alive && (u.name === '明石全延' || (!u.name && !u.isTaisho && !u.invuln)) && !u.perch && !u.isPlayer) { u.target = null; u.atk = null; u.swing = null; u.fleeing = true; }
};

// 低い平野。砦は少し盛り上がった土の上。木津川の東の堤と西の湿地だけ起伏を付ける
function height(x, z) {
  let h = 0.25 * Math.sin(x * 0.05 + 0.7) * Math.cos(z * 0.04);
  h += 1.5 * gauss(x, z, FORT.x, FORT.z - 4, 2600);
  h += 0.9 * Math.exp(-(((x + 50) / 6) ** 2));            // 木津川の東の堤
  h -= 0.7 * Math.max(0, Math.min(1, (-x - 100) / 60));   // 川の西の湿地は低い
  // 砦の外を巡る空堀（11/7 kaito「砦が安っぽい」。真田丸・小谷と同じく、塀の外に堀と土塁）。大手門と北の口の前は土橋で残す
  const ox = Math.max(0, Math.abs(x) - WALL_X), oz = Math.max(0, z - GATE.z, WALL_N - z);
  if (ox > 0 || oz > 0) {
    // 12/09 クラウドさ K834：広げると地面の升目が 2.5m→4m に粗くなり、幅の細い堀が升目に埋もれて浅く見える→広げた時だけ堀の幅を少し太く（深さは同じ）
    let k = Math.exp(-(((Math.hypot(ox, oz) - 5.5) / (KZK !== 1 ? 2.6 : 1.9)) ** 2));
    if (ox === 0) k *= Math.max(0, Math.min(1, (Math.abs(x) - 3) / 2));
    h -= 1.8 * k;
  }
  return h;
}

const kit = (side, o = {}) => ({ flag: side.flag, armor: side.armor, lace: side.lace, ...o });
const sq = (side, type, n, o) => ({ type, n, o: kit(side, o) });
// 豊臣方の組（明石の砦の兵）
// 12/23 16:20 UTC クラウド持ち主（関所 ①の百m 内の敵5〜10・斬0 の根）：共通の本物の上限 150（units.js K1270・12/21）が、先に立てる味方約百五十で埋まり、
//   豊臣方の組は一つの組の書きごとに一人ずつ（岸の鉄砲組 32→3・水際の槍組 16→2・砦の敵の全部で 25）しか出ていなかった。書いた人数まで出す（共通の capKeep・道明寺・小谷と同じ。?k1223kzc=0 で前）
const KZ1223C = !/[?&]k1223kzc=0(&|$)/.test(globalThis.location?.search || '');
//   ただ全部を書いた数で出すと本物の兵が約二百九十（上限の目安 250 越え・重い）。①の岸の二組は書いた数、ほかの組は書いた数の六割まで（合わせて約二百四十）
const KZ_FULL = new Set(['入り江の岸の鉄砲組', '水際の槍組']);
const capN = (list, name) => { if (!KZ1223C) return 0; const n = list.reduce((a, e) => a + (e && !(e.o && e.o.name) ? e.n ?? 1 : 0), 0); return KZ_FULL.has(name) ? n : Math.ceil(n * 0.6); };
const foe = kStep(function* (rt, name, at, list, o = {}) { return  enemyGroup(rt, { capKeep: capN(list, name), fixed: true, name, faction: 'toyotomi', flag: TOYO.flag, armor: TOYO.armor, lace: TOYO.lace, anchor: at, facing: 0, order: 'hold', aggro: 12, width: 8, ...o }, list); });
// 持ち場に控えていた豊臣方の新手を放つ（本物の兵。数える組に足し、倒す数も増やす）
function join(rt, list, key, g, defend = false) {
  const F = rt.flags;
  if (!alive(g)) return;
  g.noAI = false; g.order = defend ? 'hold' : 'attack'; g.aggro = defend ? 16 : 26; g.seekRange = defend ? 20 : 60;
  if (defend) g.interiorHold = true;
  F[list].push(g); F[key] += g.count;
}
// 高い所（櫓・舟の上）に兵を据える
function perch(g, x, y, z, f) {
  g.units.forEach((u, i) => {
    const px = x + (i ? 0.7 : -0.7);
    u.pos.set(px, y, z); u.perch = { x: px, y, z }; u.mesh.position.copy(u.pos);
    u.heading = f; u.mesh.rotation.y = f; u.gunAmmo = 60;
  });
}

import DEPTH_K08 from './k08/depth.js';   // 軍勢の厚み・陣立ての表（army_depth）
const TSU3_OFF = /[?&]tsu3=0(&|$)/.test(globalThis.location?.search || '');   // 12/26 途中から続けた時の置き場・大手門・組（?tsu3=0 で前）
// 段ごとの本人の置き場（その段へ入る時に本人が居る所。北＝大坂城の方を向く）。①は戦の始めの所のまま
const TSU3_AT = { 2: { x: SHORE.x, z: SHORE.z - 4 }, 3: { x: GATE.x, z: GATE.z + 9 }, 4: { x: INSIDE.x, z: INSIDE.z + 4 }, 5: { x: 0, z: NGATE.z + 18 } };
// 組を持ち場（order path は道の終わり）へ、並びのまま寄せる。歩けない所に当たる者は持ち場の真ん中へ。兵は足さない・消さない
function tsu3Move(rt, g) {
  if (!g || g.routed || !g.count) return;
  const c = g.center(), end = g.order === 'path' ? g.path?.[g.path.length - 1] : null, to = end ? { x: end[0], z: end[1] } : g.anchor;
  if (!c || !to || Math.hypot(to.x - c.x, to.z - c.z) < 20) return;
  const W = rt.world, dx = to.x - c.x, dz = to.z - c.z;
  for (const u of g.units) {
    if (!u.alive || u.gone || u.isPlayer) continue;
    let x = u.pos.x + dx, z = u.pos.z + dz;
    if (W.walkable?.(x, z) === false) { x = to.x; z = to.z; }
    u.pos.x = x; u.pos.z = z; u.pos.y = W.heightAt(x, z); u.mesh?.position.copy(u.pos); u.moveTo = null; u.target = null;
  }
  if (end) g.pathIdx = g.path.length - 1;
}
// 門・柵を倒れた形にする（兵ではなく構え物。③で柵を押し倒す時と、続けた時の大手門）
const knockDown = (s) => { s.hp = 0; s.alive = false; if (s.mesh) s.mesh.visible = false; };
const k08_osaka_kizu = {
  resumeAt(rt, step, from) {
    const p = !TSU3_OFF && TSU3_AT[step];
    return p ? { x: p.x, z: p.z, heading: Math.PI } : from;
  },
  // 12/26 途中から続けると段は流し直すが、大手門の扉（struct）は閉じたままで、本人も組も開戦の岸（二百m 余り手前）に居て進めなかった。
  //   ③より後は門を破れた形にし、丸太の組は脇へ、攻めの組は持ち場へ寄せる（画が出る前の最初のコマ）。?tsu3=0 で前
  afterResume(rt) {
    const F = rt.flags;
    if (TSU3_OFF || !(F.step >= 2)) return;
    const open = F.step >= 3, s = F.gate;
    if (open && s) knockDown(s);
    // 丸太の組：門が破れた後は門の外の東の脇（ramAside の並び）、②は門へ向かう列（carryRam の並び。F.ramZ は記録の値）
    let i = 0;
    for (const u of F.ramG?.units || []) {
      if (!u.alive || u.gone) continue;
      u.pos.x = open ? GATE.x + 7 + (i % 3) * 0.9 : GATE.x + (i % 2 ? 0.6 : -0.6);
      u.pos.z = open ? GATE.z + 4 + Math.floor(i / 3) * 0.9 : F.ramZ + 0.6 + Math.floor(i / 2) * 0.9;
      u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z); u.mesh?.position.copy(u.pos); u.moveTo = null; u.target = null; i++;
    }
    if (open) F.ramAside = true;
    for (const g of [F.saki, F.saki2, F.asano, F.ikeda]) tsu3Move(rt, g);
  },
  depth: DEPTH_K08,
  // 11/18 クラウド11（司令塔：三戦の質を一段上げる）：砦の内（③④）で act bot が門の内の鉄砲を避ける足（庇）と退き（避）ばかりで、五歩内の守兵も突かず討ち取り3〜6（今福と同じ形）。刃の届く敵がいれば避けずに斬り合う
  botCoverBlocked: (b) => { const st = b.flags.step; const u = b.player.u; return (st === 3 || st === 4) && !!u && !!b.army.nearestEnemy(u, 5, (o) => !o.fleeing && !o.woundOut && !o.isStruct && !o.perch && o.type !== 'gun' && o.type !== 'bow'); },
  takenMult(rt) { return 1; },   // 12/05 07:20 UTC クラウド 木津川口（徳川編）の持ち主（act bot の感想「ちょっと簡単すぎる。もっと強い奴と斬り合いたい」・0707 の3本で受けた傷 武将 23〜48）：④の八割を外して等しく（その後に足した④の手当て・全延の組の構え直しで倒れは無くなった）。元：   // 11/18 15:58 クラウド持ち主（act bot 6回に3回、④の北の口で全延の侍に囲まれ344秒前後に倒れた）：④だけ受ける傷を八割（K360⑦ の下限。敵の数・強さは同じ）
  // 11/22 05:55 クラウド 木津川口（徳川編）の持ち主（試し役の頭を付けない既定の頭の通し 3本に2本：段③④で布陣の豊臣の外の備（全延の砦の外・北の後詰・博労淵）が共通の起こし（fujin_wake.js）で
  //   「かかれ」になり、塀の外を回って大手門の外の竹束へ百人余り寄った（本人の十五歩内に敵 113〜127・③が二百秒を越え、④も敵 446）。
  //   史実では博労淵の薄田は留守で出ておらず、外の備は持ち場を守る。豊臣の外の備は起こさず持ち場を守り、寄って来た徳川の備とは斬り合う（noEngage を外す）。
  //   徳川の外の備は今まで通り起きて攻めかかる（大軍対大軍は塀の外の左右で起きる）。数・強さは同じ
  fujinWakeHold(rt, g) { if (g.team !== 1 || !OUTER_BLK.test(g.name || '')) return false; g.noEngage = false; return true; },
  reserveNoEnemy: true,   // 砦の内の戦。共通の待つ備の新手が act・中学生とも倒れの傷の一番（88〜300）。守兵・全延の組・城からの加勢で厚みは足りる
  playerTaken: 0.45,   // 11/15 クラウド：0.6 でも北の口の守兵・門の内の弓鉄砲に倒れ続けた（四巡目まで達成と倒れが半々）。旧：11/14 クラウド：act が三回続けて砦の内（③④）で倒れた（新手と門の内の弓鉄砲・一太刀五十の囲み）。受ける傷を六割に
  lethal: { max: 2, firstAt: 200, gap: 120 },   // 11/9 見回り 徳川D：既定の強さでは砦の内で bot が倒れた。命懸けの戦場（lethal.js）：流れ弾・突然の負傷と討死・制圧・恐怖・孤立
  foeHit: 0.7,   // 11/9 見回り 徳川D：砦の内と奥で鉄砲・弓を三方から浴び、bot が二度とも倒れた（今福は 0.9）
  resumeSteps: 5,   // 戦の途中の保存（battle_checkpoint.js）：段の始まりを stage1〜5 を順に流して作り直す
  // 身の回りの合戦の跡（timeslip_field.js）。木津川口：十一月半ば（今の十二月）の夜の湿地。枯れ葦・ぬかるみ・暗い土
  // 抜け駆けの夜襲の始まりで、まだ誰も戦っていない。倒れた槍・陣笠・矢は撒かない（debris・arrows 0）
  timeslip: {
    wet: 0.55, dust: 0.1, trample: 0.2, debris: 0, arrows: 0, reeds: 0.5, mudColor: 0x5e5446, hazeColor: 0x6a6660, poolDim: 0.5, grassLift: 0.12, grassShape: 'blade',
    grass: 0x8c8456, grassTints: [0xffffff, 0xe0d4a8, 0xbcb890], grassH: 1.25, tallGrass: 1, grassCap: 420,
    flagColors: [0xe6dfcc, 0x24211e, 0x5a4a36],
  },
  // 蜂須賀の旗は慶長の阿波の蜂須賀家の丸に卍（墨俣の頃の糸輪の遊びの旗を使わない。11/6 crit・十4）
  // 池田の手の旗持ちは家の旗（ikeda）を持つが、その絵が無く白地に黒い丸だけの旗になっていた（11/6 fixc0823 で描いて見た）。池田家の揚羽蝶に
  flagEra: { hachisuka: 'manji', ikeda: 'ageha' },
  noMiniMap: true,        // 右上の小さな地図を出さない（五の1）
  touchBattleControls: true,   // 拾った鉄砲へ指でも持ち替える（通し確認で武器の丸が出なかった）
  // 敵の兵には一人残らず頭上に赤い▼（九3。11/5 crit：門の内の斬り合いでどれが明石の兵か分からなかった）。④は討てない全延にも付ける
  enemyTriangleSigns: true,
  // 12/12 18:40 UTC クラウド 木津川口（徳川編）の持ち主（物差し 12/12 の問5「全ての敵兵の頭上に赤い印」・friend_rules_probe で triAll ✕）：
  //   六十歩より遠い敵・行き先の印に近い敵の▼も間引かない（小田原・八尾若江・長久手と同じ口。▼の枠の数は同じ）
  enemyTriangleAll: true,
  // 11/18 クラウド持ち主（iMac 検品「段4で本人の腰の高さにもう一つ輪が浮く」）：狙う敵の足元の太い輪は手前の兵の体の上に描かれ、腰に浮く二つ目の輪に見えた。敵は頭上の▼で足りるので出さない
  noEnemyFootRing: true,
  spearRingDepth: true,   // 11/18 夜50-14 ⑥200秒 874×402：櫓の脚の陰の敵に付く槍の赤い輪が、透けて本人の腰に巻いた輪に見えた。体と塀の後ろの輪は隠す（根白坂と同じ）
  keepBattleSigns: true,   // 行き先の案内中も武将名・人数の棒・目標一覧と敵の赤い▼を残す（九1・九3）
  siegeNoStones: true,   // 土の砦では落石を作らず、門の上からは矢だけを落とす
  enemyTriangleGroup: (rt) => (rt.flags.step === 4 ? rt.flags.zen : null),
  noTravelArrow: true,    // 行き先は真上の▼一つ（足元・端の矢印を描かない。五3）
  nameRange: 45,          // 浅野長晟・明石全延の名を、組が見える所から出す（九3）
  // 共通の名札は nameRange を最低二百〜三百歩まで広げるため、この戦の見える距離は別に守る。
  // 遠い浅野の搦手の名だけが砦の上に残らず、近づけば従来どおり頭上に出す。
  hideNameTag: (u, rt) => !nameVisible(rt, u),
  nameTagVisible: nameVisible,
  nameTagsAtHead: true,   // 名を頭上に固定し、塀に隠れた瞬間も見通しを確かめる（通し確認：浅野の名札だけが宙に残る）
  // 「ついて行く大将」の金の▼を出さない。至鎮は百二十歩後ろの陣幕の内で動かないので、門の前で行き先に着くと、その▼が画面の下の端に「蜂須賀至鎮」と貼り付いた（critic 五2・五6。11/6 fixc0823 で描いて遊んで見た）
  noLeaderFollow: true,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: Math.PI },
  // 12/05 クラウド 木津川口（徳川編）の持ち主（K474 の進軍の入り）：自動の道は本陣の陣幕を避けて南東七十二m（浅野の陣の脇 49,144）へ引かれ、
  //   蜂須賀の侍大将が浅野の約束の陣から出ていた。至鎮の本陣の西の脇を北へ下り、先手の後ろへ入る道を書く（二陣の備の前・陣幕に当たらない）
  // 12/19 10 UTC 同じ持ち主（天王寺の関所 ①の斬の中央値0・敵が少ない）：K834 で外を倍に広げた後、道の始めが岸から二百四十m 後ろになり、
  //   ①の始めの三十五秒は本人の百m 内に敵が一人もいない歩きだった（描かずの写し：25秒 z223・55秒 z119）。道の始めを本陣の西の脇（前の広さ z122）まで詰める。
  //   列の道・本陣を避ける筋・段・時刻は同じ（?k1219kzm=0 で前）
  // K1756-121（文句表「入り江を渡るのに水が無い。0〜63秒は暗い草の原」）：始めが水の百m 手前だった。先手の列の所（前の広さ z96）から歩き出す（?k1756sp=0 で前）
  marchIn: { road: kwp(/[?&]k1219kzm=0(&|$)/.test(globalThis.location?.search || '') ? [[-18, 150], [-18, 124], [-9, 104]] : /[?&]k1756sp=0(&|$)/.test(globalThis.location?.search || '') ? [[-18, 122], [-15, 112], [-9, 104]] : [[-18, 96], [-15, 88], [-9, 80]]), facing: Math.PI },
  prelude: false,   // 夜襲の下知は setup の会話で行う。共通の十二秒待ちを重ねず、十四・八秒で先手を出す。
  // 見せかけの軍勢・遠くの作り物の戦いは置かない（kaito AA・AF・AV の4）
  noReserve: true, noWake: true, noTaishoRaid: true, noFrontFill: true, noDistantBattle: true, noFarFill: true, noAheadFill: true,
  // 11/19 K338（天王寺・岡山の物差し）：右上の地図を戻す。木津の砦と寄せ手の備まで入る半径
  mapBack: true, mapRange: Math.round(170 * KZK),
  // 控えは奥の新手・北の口の守兵・城からの加勢と浅野の後備で組んである。
  // 共通の待つ備まで足すと、閉じた北門に新手が詰まり、目標外の敵が寄せ手を囲み続ける。
  ownReserve: true,
  frontlineDensity: false,   // 見えない所から湧く「味方の小勢・敵の小勢」も出さない（kaito AW の6）
  gateGuideOwnTask: true, // 大手門は先手と寄って打ち破る（update・掛矢の手は残す）。「門を打て（長押し）」の札と案内の字を出さず、②の目標を言い替えない（十1・五1）
  stageGoalsOnly: true,   // 目標は五つの段だけ（「敵を何人討つ」を足さない。goals5.js）
  goalsAllRows: true,     // 11/14 K142：右上の目標を最初から五つ並べ、済んだ段にも印を残す（一行だけにしない）
  noYaguraTask: true,     // 板囲いの櫓を「物見櫓の中へ入り…」の目標にしない（目標は五つの段だけ＝十1）
  // 見出しの札は終わりと討ち取りだけ（「敵の隊が崩れた」が⑤で八秒ごとに四度出た。案内の字＝五1。真田丸・桶狭間と同じ）
  // 11/28 K673②（kaito 評価の紙「見せ場が1個しかなく薄い。3〜6個へ」）：段の節目の見せ場の見出し（MISEBA）だけは通す。一段に一つ・同じ物は出さない
  bannerAllowed: (rt, t) => rt.over || !!rt.flags.ending || /討ち取|討死/.test(t) || MISEBA.has(t),
  allyReports: false,    // 使番の「〇〇殿の隊は北西で持ち場を守る」を三十秒ごとに出さない（五の1：字を足さない）
  sides: { a: { name: '徳川勢', mon: 'hachisuka', faction: 'hachisuka' }, b: { name: '豊臣勢', mon: 'toyotomi', faction: 'toyotomi' } },
  taisho: { a: { name: '蜂須賀至鎮', def: true }, b: { name: '明石全延', def: true, fate: 'flee', survives: true } },   // 全登は留守。代わりに守った全延は博労淵へ退く（討てない）
  date: () => '慶長十九年（1614）十一月十九日　未明　摂津国 木津川口',
  introText: '大坂冬の陣の始まり。明石全登の木津川口の砦は、主が城へ出て手薄。蜂須賀勢の侍大将として、夜明け前に砦を落とせ。',   // 11/17 クラウド k365-26：始めの説明（誰が・どこで・なぜ・自分の役目）
  history: '慶長十九年（1614）、方広寺の鐘の銘をめぐって徳川と豊臣の仲が裂け、豊臣秀頼は浪人を集めて大坂城に籠った。十一月、徳川家康は二十万ほどの大軍で大坂を囲み始めた。豊臣方は城の外に木津川口・博労淵・野田・福島・鴫野・今福などの砦を置いた。\n木津川口の砦は大坂湾から城へ入る舟の道を押さえる砦で、明石全登の兵およそ八百が守っていた。蜂須賀至鎮の物見が「砦の炊ぎの煙が少ない」と知らせ、家康は蜂須賀・浅野長晟・池田忠雄のおよそ三千に攻めを命じた。出陣は明け六つの約束だったが、蜂須賀勢は十九日の午前三時ごろ抜け駆けで出た。\n舟手は木津川から、陸の別手は砦の背へ回って民家に火をかけ、水と陸で挟み撃ちにした。遅れた浅野勢は急いで川を渡り、溺れる者を多く出した。全登は城の評定に出ていて留守で、一族の明石全延が守ったが指図がまとまらず、砦はその日のうちに落ち、守兵は博労淵の方へ退いた。',
  force(rt) {
    const F = rt.flags;
    // 11/18 クラウド kaito2（K365 両軍の人数）：討死一人を十五人にすると、砦を一気に取った蜂須賀勢が 3,000→1,560 と半分に減って見えた。五人に
    // 12/27 06:40 UTC クラウド 木津川口（徳川編）の一時間の持ち主（物差し⑥ 写真 328秒：右上が「敵 4人」なのに、描かずの数えで⑤の間ずっと本物の敵が六十〜百人
    //   〔博労淵の新手・薄田兼相の備・城からの加勢・取って返す新手〕立って斬り合っていた）：敵の数を『討った数÷始めの砦の兵』だけで減らしていたので、
    //   後から来る加勢の分を討つと〇へ張り付いた。今立っている（逃げていない）本物の敵の数に一人あたりの重み（800÷始めの兵）を掛けた数より下へは下げない。
    //   数え直しは半秒ごと（毎コマ数えない）。増えてよい時は共通の札（hud_army.js foeNoRise）の決まりのまま。?k1227kzf=0 で前
    let b = Math.max(0, Math.round(800 - (F.ek || 0) * 800 / (F.e0 || 108)));
    if (KZ1227F && F.e0 > 0) {
      if (!(rt.t - (F._kzfT ?? -9) < 0.5)) {
        F._kzfT = rt.t; let n = 0;
        for (const u of rt.army.units) if (u.alive && !u.gone && u.team === 1 && !u.isStruct && !u.civ && !u.fleeing && !u.surrender && !u.group?.routed) n++;
        F._kzfN = n;
      }
      b = Math.min(800, Math.max(b, Math.round((F._kzfN || 0) * 800 / F.e0)));
    }
    return { a: Math.max(0, 3000 - (F.ak || 0) * 5), a0: 3000, b, b0: 800 };
  },
  world: {
    winter: true,   // 11/19 史実照らし（docs/reki_sky_1119.md）：太陽暦の十二月〜一月。冬枯れの草と木
    // 12/05 クラウド 木津川口（徳川編）の持ち主（物差し⑥ 写真 08_k08_osaka_kizu_r1）：冬の夜の共通の霜（world_terrain の uLandSeason.y 0.55）が
    //   夜の明るさ上げ（nightLift）で白い斑に浮き、一面が雪か砂利の野に見えた。濡れた河口の湿地（紙＝枯れ葦・ぬかるみ・暗い土）なので霜を置かない
    groundFrost: 0,
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物
    seed: 1614,
    // 矢の雨は戦の直下でなく、地形の設定を読む（arrow_rain.js）。
    arrowRainPerBow: 3,   // 門の内の弓組の一斉射ちを、矢の雨に見せる
    arrowRainGroundCue: false,   // 矢の落ちる所の地面の輪を出さない
    time: 'night',   // 午前三時の抜け駆け。夜の戦は夜に（四の6）
    muddy: 0.35,
    height: kzFn(height),
    ...(KZK !== 1 ? { groundHalf: Math.round(180 * KZK), moveLim: Math.round(176 * KZK) } : {}),
    waterSlow: true,
    farReliefScale: 0.12,   // 木津川の河口は大坂の低い平野。地図の外を丘や山並みにしない
    mountainScale: 0.14, mountainHaze: 0.85,   // 遠くの山（六甲・生駒）は低く霞ませる
    windStrength: 0.35,   // 冬の未明の凪（雲が速く流れすぎた。11/7 kaito）
    nightLift: 1.5, nightFill: 0.75, nightMoonMin: 0.5,   // 11/18 クラウド K358（874×402 の写真）：③の砦の内で敵も味方も黒い影だけになり見分けられなかった。空の照り返しを 0.4→0.75（篝火の外を昼にはしない）   // 午前三時の闇。篝火の輪の外を昼の明るさにしない（有岡・刀根坂と同じ）
    // 11/6 fixc0823：描いて遊ぶと、夜の兵だけ青白く光り、黒漆の具足が白い人形に見えた（critic の「灰色の裸の人形」）。兵だけの補光を止め、月と篝火で照らす（有岡・三方ヶ原と同じ）
    unitNightScale: 0,
    // 冬の未明の月（十九日は寝待月。夜更けに昇り、午前三時は南の空の高い所）。地面を曇りの昼の明るさにしない
    nightLight: { sunI: 0.3, hemiI: 0.2 },
    streams: [{ pts: KIZU, w: 30, depth: 2.6 }, { pts: kwp([[-66, 52], [0, 50], [30, 51]]), w: 16, depth: 0.7, ...INLET }, { pts: kwp([[24, 51], [80, 54], [220, 60]]), w: 16, depth: 2.0, ...INLET }],   // 砦の前を横切る入り江。西は膝までの浅瀬（先手が渡る）、東は胸までの深み（浅野勢が急いで渡り溺れる）
    paths: [kwp([[-4, 96], [-2, 70], [0, 50], [0, 30], [GATE.x, GATE.z + 4]]), kwp([[0, NGATE.z], [2, -100], [6, -150]])],
    tint: kzFn(function (x, z, h, c) {
      // 冬（今の暦の十二月末）の河口の低地：田は刈田、湿地は枯れ葦。緑を残さず枯れ草の色に寄せる（鴫野・真田丸と同じ）。西ほど濡れて暗い。砦の土は褐色
      { const k = 0.45; c.setRGB(c.r * (1 - k) + 0.42 * k, c.g * (1 - k) + 0.38 * k, c.b * (1 - k) + 0.26 * k); }
      const w = Math.max(0, Math.min(1, (-x - 40) / 120));
      c.setRGB(c.r * (1 - 0.3 * w), c.g * (1 - 0.3 * w), c.b * (1 - 0.3 * w));
      const d = Math.hypot(x - FORT.x, (z - FORT.z) * 0.8);
      if (d < 36) { const k = 1 - d / 36; c.setRGB(c.r * (1 - 0.5 * k) + 0.2 * k, c.g * (1 - 0.5 * k) + 0.15 * k, c.b * (1 - 0.5 * k) + 0.08 * k); }
      c.multiplyScalar(0.84 + 0.2 * (0.5 + 0.5 * Math.sin(x * 0.06 + 1.1) * Math.cos(z * 0.05)));
    }),
    clear: kzFn((x, z) => (Math.abs(x - FORT.x) < 36 && z > -100 && z < 130) || (x < -30 && x > -60 && z > -50 && z < 0) || (x > 30 && x < 70 && z > -100 && z < 170)),
    // 河口の低い葦原と田。山の岩（灰色の丸い大石）は無い。木は村の際にまばらに（影絵の木を砦の前に並べない。11/5 crit・八1）
    rocks: 0,
    trees: 24,
    tufts: 2400,
    treeDensity: kzFn((x, z) => (x > 90 || z < -150 ? 0.5 : 0.03)),
    // 12/05 17:10 UTC クラウド 木津川口（徳川編）の持ち主（物差し⑥ act bot --render の勝ちの写真）：遊ぶ場から百三十m 先の木（120,-108）が、
    //   朝の霧で白く沈んだ平らな河口の地面の上に灰の影だけで宙に浮いて見えた（木の葉は共通で 105〜145m まで霧を薄くする・world_vegetation.js）。
    //   この戦は山も林も無い低い平野なので、木を置くのは遊ぶ場（南の岸〜北の口の先 x=0・z -110〜70）から九十五m の内だけ（地面の林の色は treeDensity のまま）
    treePlace: kzFn((x, z) => (Math.hypot(x, z - Math.max(-110, Math.min(70, z))) > 95 ? 0 : x > 90 || z < -150 ? 0.5 : 0.03)),
    fleeOut: kzFn((x, z, team) => (team === 1 ? z < -150 || x > 120 : z > 190)),
    // 12/24 08:25 UTC クラウド 木津川口（徳川編）の一時間の持ち主（act bot --mobile 描かず POSLOG_X 0804：続きの段で崩れた『明石の殿』『明石の新手』が砦の内の北西の隅
    //   (-22〜-24,-50〜-56) で北の柵へ逃げ続け、本人の二十五m 内に六十秒余り背を向けて立った＝柵の外の城の方へ真っすぐ逃げ、北の口を回らなかった）：
    //   砦の内で北（柵の外）へ逃げる豊臣方は、まず北の口（x0）へ寄ってから抜ける（数・崩れ方は同じ・?k1224kzs=0 で前）
    fleeWay: (army, u, want) => {
      if (!KZ1224S || u.team !== 1 || !want || want.z >= WALL_N || Math.abs(u.pos.x) >= WALL_X || u.pos.z >= GATE.z + 6 || u.pos.z < WALL_N - 1.2 || northOut((FLEE_B.army = army, FLEE_B), u.pos)) return want;
      FLEE_W.x = NGATE.x; FLEE_W.z = Math.abs(u.pos.x - NGATE.x) > 2.5 ? WALL_N + 4 : WALL_N - 8;
      return FLEE_W;
    },
  },

  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    if (KZ1225W2) try { if (K697_ON.on && !K697.ready) loadK697(); if (K697_ON.sam && !K697S.ready && !K697S.err) loadK697S(); } catch (e) { /* 戦の中で読む */ }   // 12/25 KZ1225W2：K697 の形を支度の始めから読み、下の作り置き（k1345WarmSteps）に間に合わせる
    yield 1; yield* timeslipFieldK(rt);   // 身の回りの踏み荒らした地面・倒れた槍と旗・季節の草（def.timeslip）
    yield 1; const F = rt.flags, W = rt.world;
    // 11/18 クラウド持ち主（④の写真 s4_236s）：討たれた旗持ちの幟の布が、地面から斜めに浮いた白い板に見えた。岩村と同じく、落ちた幟は竿だけ残し布を隠す
    { const A = rt.army, dw = A.dropWeapon; A.dropWeapon = function (u) { dw.call(this, u); if (u.dropped?.userData?.standard && u.standardFlag && u.dropped.parent === this.scene) u.standardFlag.visible = false; }; }
    F.step = 0; F.ek = 0; F.ak = 0; F.ending = false; F.drown = 0;
    // 11/18 クラウド K358（天王寺・岡山と同じ作り）：③④で砦の内の守兵と全延の組に囲まれ、同じ一瞬に刃が重なって倒れた（act bot 315秒）。
    //   刃も鉄砲も八割（K360⑦ の軽くする限り）。受ける傷は溜めの器（命の三割半・一秒に二分半ずつ戻る＝囲まれ撃たれ続ければ三十秒余りで倒れる）まで：門の内の弓鉄砲の一斉射ちで三秒に三十削られ、③で倒れた（act bot 160秒）。受ける量そのものを減らす
    { const P = rt.player, td = P.takeDamage; P.takeDamage = function (a, s) { if (s && !s.isStruct && a > 0) { const mx = this.u.maxHp || 100, cap = mx * 0.35; this._k08P = Math.min(cap, (this._k08P ?? cap) + Math.max(0, rt.t - (this._k08PT ?? rt.t)) * mx * 0.025); this._k08PT = rt.t; const zm = KZ1220R ? 1.4 : 1; a = Math.max(0, Math.min(a * (F.step >= 3 && this.u.hp < mx * 0.3 ? 0.4 : 0.8), this._k08P / zm));   /* 11/18 02:20 クラウド持ち主：④で命二割半のまま四十秒、退きながら鉄砲・新手に一つずつ削られ倒れた（act bot 345秒・鉄砲91）。③④で命三割を切ったら傷を半分に */ this._k08P -= a * zm; if (!a) { this.u.hitKind = null; return 0; }
      // 11/19 08:55 クラウド持ち主（act bot 4回中2回 ④の入り口で倒れた・291・294秒）：上の「命三割を切ったら半分に」も、全延の組の倍率（0.08）も、
      //   player_hurt.js の一太刀の床（命の二割四分）が打ち消し、全延の組の侍の一太刀が毎回24で三〜四太刀に倒れていた。③④で命三割を切った時と、全延の組から命半分を切った時は床を掛けない（重い一太刀の後の抑えと同じ扱い。一太刀は一割二分まで）
      // 北の口の守兵や砦の守兵の侍にも同じ床がある。手負いの時は組を問わず連続する重い一撃を抑える。
      // 12/05 12:05 UTC クラウド持ち主（act bot --mobile 1149 の358秒の倒れ：幟の後の続きの段「火薬の蔵」で、蔵の脇の鉄砲に一歩半の間合いで撃たれ 49→12 を一息で受けた。
      //   続きの段（step 5）にはこの抑えが無かった）：幟の後の続きの段も③④と同じく、命半分を切ったら重い一撃の床を掛けない（敵の数・強さは同じ）
      if (F.step >= 3 && this.u.hp < mx * 0.5) this.heavyHitT = rt.t; } return td.call(this, a, s); }; }
    // K471（司令塔の決め 11/20）：ここは馬を下りて出る。夜明け前の抜け駆けで、木津川べりの葦原と堀を越え、砦の柵へ忍び寄る戦
    //   （舟手と陸の別手の挟み撃ち・浅野勢は川を徒で渡った）。柵の際と砦の内は馬の通る幅が無い
    yield 1; if (rt.player.canRide && rt.player.mounted) rt.player.toggleMount();
    const faceN = Math.PI;

    // ---- 砦：柵の囲み・南の大手門・北の口・櫓・篝火 ----
    const fort0 = rt.scene.children.length;
    // 11/7 kaito「砦がとても安っぽい」：丸太の柵だけだった囲みを、狭間を切った板塀と土塁にする（真田丸・高遠の板塀と同じ作り）。
    //   ③で押し倒す門の脇・東西の一間ずつは束に入れず、一間ずつ消せるように別に作る
    const batch = makeSimpleBatch(), boards = { h: 2.6, samaStep: 1.5, boardCap: true, boardSeams: true, groundBoards: true };
    const cameraFences = [], previousCameraBlock = W.cameraBlockFraction;
    W.cameraBlockFraction = function (from, to) {
      const old = previousCameraBlock?.call(this, from, to) ?? null;
      const hit = fenceCameraFraction(from, to, cameraFences);
      return old === null ? hit : hit === null ? old : Math.min(old, hit);
    };
    const fence = (a, b, own) => {
      const structs = wallLine(rt, [a, b], { team: 1, hp: 1e9, name: '砦の塀', segLen: 6, mesh: castleBoardFence, meshOpt: own ? boards : { ...boards, batch } });
      for (const struct of structs) {
        const [ax, az, bx, bz] = struct.seg;
        const ya = W.heightAt(ax, az), yb = W.heightAt(bx, bz);
        cameraFences.push({ struct, x0: Math.min(ax, bx) - 0.2, x1: Math.max(ax, bx) + 0.2,
          z0: Math.min(az, bz) - 0.2, z1: Math.max(az, bz) + 0.2,
          y0: Math.min(ya, yb) - 0.3, y1: Math.max(ya, yb) + boards.h + 0.2 });
      }
      return structs;
    };
    yield 1; fence([-WALL_X, GATE.z], [-10, GATE.z], true); fence([-10, GATE.z], [-3.4, GATE.z], true);
    fence([3.4, GATE.z], [10, GATE.z], true); fence([10, GATE.z], [WALL_X, GATE.z], true);
    for (const sx of [-WALL_X, WALL_X]) { yield 1; fence([sx, GATE.z], [sx, -22]); fence([sx, -22], [sx, -40], true); fence([sx, -40], [sx, WALL_N]); }
    fence([-WALL_X, WALL_N], [-3.4, WALL_N]); fence([3.4, WALL_N], [WALL_X, WALL_N]);
    yield 1; yield* finalizeSimpleBatchK(rt, batch);
    // 土塁は置かない（塀の外へ下る平らな板に見えた。堀の掘り込みと塀だけで足りる）
    // 11/6 fixc1711：門の構えと扉は当たりの線（GATE.z）の上に据える。前は 1.5m 外に出ていて、閉じた扉の内へ入り込み、カメラが門の屋根の下に埋まった
    // 大手門は板壁の渡櫓を載せた櫓門（土の砦の門。冠木門だけでは砦の正面に見えない。11/7 kaito）
    yield 1; { const m = yaguramon(W, GATE.x, GATE.z, 6.9, 0, { doors: false, earth: true, inside: false, noKit: true }); yield 1; m.traverse((o) => { if (o.isMesh) o.userData.camBlock = true; }); rt.scene.add(m); }   // カメラは渡櫓の手前で止める（門をくぐる時、渡櫓の内に入って画面が黒く埋まった）
    // 11/18 23:15 クラウド持ち主（描く act bot の終わりの写真 874×402：⑤で幟を立てる本人の背のカメラが北の口の冠木門の屋根の下に入り、画面の上半分が屋根の裏・本人が見えない）。大手門と同じくカメラは門の手前で止める
    { const m = kabukimon(W, NGATE.x, NGATE.z - 1.5, 7, Math.PI, { doors: false }); m.traverse((o) => { if (o.isMesh) o.userData.camBlock = true; }); rt.scene.add(m); }
    // 北の口にも閂の扉。前は扉が無く、砦の左を回ると北の口から素通りで入れた（11/7 kaito「入れるのは門を破った時だけ」）。④で守兵が打って出る時に開く
    yield 1; F.ngate = rt.army.addStruct({ seg: [-3.4, WALL_N, 3.4, WALL_N], nx: 0, nz: -1, hp: 1e9, maxHp: 1e9, team: 1, name: '砦の北の口の扉' });
    F.ngateMesh = tobira(W, NGATE.x, WALL_N, 6.9, Math.PI, { h: 3.1 });
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    F.ngateMesh.userData.noFreeze = true;
    F.ngateMesh.traverse((o) => { if (o.isMesh) o.userData.noBatch = true; });
    rt.scene.add(F.ngateMesh);
    F.gate = rt.army.addStruct({ seg: [-3.4, GATE.z, 3.4, GATE.z], nx: 0, nz: 1, hp: 1700, maxHp: 1700, team: 1, name: '砦の大手門' });   // 閂を掛けた二枚の扉。丸太の組が打って破る（寄せてすぐには破れない）
    // 扉は板を矧ぎ、貫と乳金物を打った二枚の扉（props の tobira）。破れると内へ倒れる（army の structFall）
    yield 1; F.gateMesh = tobira(W, GATE.x, GATE.z, 6.9, 0, { h: 3.1 });
    F.gateMesh.userData.noFreeze = true;
    F.gateMesh.traverse((o) => { if (o.isMesh) o.userData.noBatch = true; });
    rt.scene.add(F.gateMesh);
    F.gate.mesh = F.gateMesh;
    // 板で囲った櫓（黒い箱の骨組みにしない）。カメラは櫓の板の手前で止める（11/6 fixc0823：北の櫓の脇でカメラが板の内に入り、画面が黒い箱で埋まった＝十一2）
    for (const [x, z] of TOWER_AT) { yield 1; const y = yagura(W, x, z, { mon: 'toyotomi', team: 1, boarded: true }); y.traverse((o) => { if (o.isMesh) o.userData.camBlock = true; }); rt.scene.add(y); }
    // 12/24 07:00 UTC クラウド 木津川口（徳川編）の持ち主（act bot --mobile 描かず 0653 の〔失〕1080秒：③の181秒に本人が南東の櫓 (18,-13) の板囲いの
    //   梯子口（南の九十五cm）から囲いの内へ入り、上の床の櫓の守りを突き続けて出られず九百秒同じ所 (18,-12)・討18 のまま＝段は味方が進め⑤で刻限切れ）：
    //   この戦の櫓は上らせない（noYaguraTask）ので、四つの櫓の梯子口に板の高さまでの当たりを置き、囲いの内へ入らせない（絵・上の守り・撃ち合いは同じ）。?k1224kzt=0 で前
    yield 1; if (!/[?&]k1224kzt=0(&|$)/.test(globalThis.location?.search || '')) for (const [x, z] of TOWER_AT) solidRect(x, z + 1.27, 1.1, 0.16, 0, W.heightAt(x, z) + 3);
    // 河口の泥の入り江に灰色の丸い川石を並べない（共通の川石は山の川の物。木津川口は砂と泥の低地。八1）
    for (const st of W.def.streams || []) if (st.rockMesh) st.rockMesh.visible = false;
    // 夜の砦の篝火には火を入れる（空の籠にしない。四の6）
    for (const [x, z] of [[-7, GATE.z - 4], [7, GATE.z - 4], [-14, -30], [14, -30], [-7, WALL_N + 3], [7, WALL_N + 3]]) { yield 1; try { yield 1; rt.scene.add(kagaribi(W, x, z)); if (W.addFire) W.addFire(x, z, { h: 1.3, size: 0.7, lightRadius: 16 }); } catch (e) { console.warn(e); } }
    // 砦の幟は豊臣の桐だけ。明石の手の花クルスは冬の陣の木津川口で立てた記録が無いので立てない（11/6 fix61。不確かな物は出さない＝十4）
    for (const [x, z, m] of [[-12, -16, 'toyotomi'], [12, -16, 'toyotomi'], [-14, -48, 'toyotomi'], [14, -48, 'toyotomi'], [-4, WALL_N + 8, 'toyotomi']]) rt.scene.add(nobori(W, x, z, m, 7));
    // 砦の背（北）の民家。②で蜂須賀の別手が火をかける
    for (const [x, z, r] of VILLAGE) { yield 1; try { yield 1; rt.scene.add(hut(W, x, z, 7, 5, r, { h: 2.6 })); } catch (e) { console.warn(e); } }
    // 蜂須賀の舟手の軍船（木津川に浮かべ、川から砦を撃つ。同じ形を使い回す）
    for (const [x, z, rot] of BOATS) {
      yield 1; try { yield 1; rt.scene.add(kobune(x, W.heightAt(x, z) + W.waterDepthAt(x, z) + 0.05, z, rot, 7)); } catch (e) { console.warn(e); }
    }
    // 砦と舟は平野の霧に沈めない（入り江の岸から砦の柵・櫓・門が見える）
    farSight(rt.scene.children.slice(fort0), { W, ground: { x: FORT.x, z: FORT.z, r: 48 } });
    // 舟手の残りの軍船（史実は四十艘。鉄砲の乗る六艘のほかは川の上下に連なる。人は乗せず形だけを使い回す。夜の霞に沈める）
    for (let i = 0; i < FLEET; i++) {
      yield 1; const z = -190 + i * (380 / FLEET) + ((i * 37) % 11) - 5;
      if (Math.abs(z + 20) < 70) continue;   // 砦の前は鉄砲の乗る六艘だけ（柵の前に舟を詰めない）
      const x = -60 - ((i * 53) % 17), d = W.waterDepthAt(x, z);
      if (!(d > 0.6)) continue;
      const rot = ((i * 29) % 9 - 4) * 0.03;
      try { yield 1; rt.scene.add(kobune(x, W.heightAt(x, z) + d + 0.05, z, rot, 7)); } catch (e) { console.warn(e); }
      // 12/06 K168 クラウドか：形だけの舟に当たりが無く、川を徒で渡ると舟の胴を素通りした（collide_audit 疑い53の上位は全部この舟）。
      //   舳先の木・艫の櫓までの長さと幅に一つずつ当たり（小田原の fleet と同じ物差し・+z が舳先）。鉄砲の乗る六艘（BOATS）は乗り手がいるので置かない
      solidRect(x - Math.sin(rot) * 1.2, z - Math.cos(rot) * 1.2, 2.2, 7 + 3.2, rot);
    }
    // 至鎮の本陣（陣幕の内に至鎮と旗本が本当にいる。kaito AV18・BH1）
    rt.scene.add(jinmaku(W, HONJIN.x, HONJIN.z, 14, 10, 5, { mon: 'hachisuka' }));
    yield 1; for (const [x, z] of [[HONJIN.x - 10, HONJIN.z + 4], [HONJIN.x, HONJIN.z + 8], [HONJIN.x + 10, HONJIN.z + 4], [HONJIN.x - 10, HONJIN.z - 6], [HONJIN.x + 10, HONJIN.z - 6]]) rt.scene.add(nobori(W, x, z, 'hachisuka', 7));
    rt.scene.add(kagaribi(W, HONJIN.x + 4, HONJIN.z - 7));
    if (W.addFire) W.addFire(HONJIN.x + 4, HONJIN.z - 7, { h: 1.3, size: 0.7, lightRadius: 16 });
    // 浅野勢の幟（約束の刻を待つ陣。南東）
    for (const [x, z] of [[ASANO_AT.x - 8, ASANO_AT.z + 6], [ASANO_AT.x + 8, ASANO_AT.z + 6]]) rt.scene.add(nobori(W, x, z, 'asano', 6));
    // 大坂城は置かない：城は上町台地の上で約 5km 先。午前三時の闇では見えず、場の 400m 先に置くと柵のすぐ向こうに大きく見えた（二1）

    // ---- 味方：至鎮の旗本（陣幕の内）、先手（主人公が率いる）、別手（砦の背へ回る）、舟手（川から撃つ）、浅野の搦手（遅れて渡る） ----
    // この場の大将は陣幕の内の床几に腰を下ろして動かない（kaito AV7）。旗本は陣幕の内と前を固める
    yield 1; rt.scene.add(shogi(W, SEAT.x, SEAT.z, faceN, { gunbai: true, color: 0x2a2622 }));
    // 旗本は F.lord に別置き。自動の供回りを足すと、下の着座処理が全員を床几の一点へ重ねる。
    F.seat = yield* allyGroupK(rt, { faction: 'hachisuka', name: '蜂須賀至鎮', anchor: SEAT, facing: faceN, width: 2, aggro: 0, seekRange: 0, order: 'hold', fixed: true, noRout: true, fullStrength: true, noRetinue: true },
      [sq(HACHI, 'busho', 1, { name: '蜂須賀至鎮', invuln: true, horse: false, keep: true })]);
    F.seat.stay = true; F.seat.noAI = true; F.seat.noFrontline = true;
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; for (const u of F.seat.units) {
      yield 1; u.invuln = true; u.noTarget = true;
      u.pos.set(SEAT.x, W.heightAt(SEAT.x, SEAT.z), SEAT.z - 0.35); u.mesh.position.copy(u.pos);
      u.jinchu = { standing: false, t: 0, soldiers: [] };
    }
    yield 1; F.lord = yield* allyGroupK(rt, { faction: 'hachisuka', name: '蜂須賀至鎮の旗本', fixed: true, anchor: { x: HONJIN.x, z: HONJIN.z - 6 }, facing: faceN, width: 10, aggro: 4, seekRange: 12, order: 'hold', morale: 100, noRout: true, fullStrength: true },
      [sq(HACHI, 'samurai', 10), sq(HACHI, 'cavalry', 2)]);
    yield 1; F.lord.stay = true; F.lord.noFrontline = true;
    yield 1; F.saki = yield* allyGroupK(rt, { faction: 'hachisuka', name: '蜂須賀の先手', anchor: { x: SPAWN.x - 2, z: SPAWN.z - 8 }, facing: faceN, width: 12, aggro: 14, morale: 95, noRout: true, fullStrength: true, formation: 'yari' },
      [sq(HACHI, 'samurai', 6), sq(HACHI, 'ashigaru', 22), sq(HACHI, 'gun', 12), sq(HACHI, 'bow', 3)]);
    // 蜂須賀の別手（陸から砦の背へ回り、民家に火をかける）
    yield 1; F.east = yield* allyGroupK(rt, { faction: 'hachisuka', name: '蜂須賀の別手', anchor: kw(46, 74), facing: faceN, width: 10, aggro: 10, morale: 95, noRout: true, fullStrength: true, formation: 'yari' },
      [sq(HACHI, 'samurai', 4), sq(HACHI, 'ashigaru', 8), sq(HACHI, 'gun', 5)]);
    // 浅野長晟の搦手（約束の明け六つまで南東の陣で待つ。②で抜け駆けを知り、入り江を急いで渡る）
    yield 1; F.asano = yield* allyGroupK(rt, { faction: 'asano', name: '浅野長晟の手', anchor: { x: ASANO_AT.x, z: ASANO_AT.z }, facing: faceN, width: 10, aggro: 4, morale: 95, noRout: true, fullStrength: true },
      [sq(ASANO, 'busho', 1, { name: '浅野長晟', invuln: true, horse: true }), sq(ASANO, 'samurai', 6), sq(ASANO, 'ashigaru', 9), sq(ASANO, 'gun', 5)]);
    yield 1; F.asano.noAI = true;
    // 池田忠雄の手（家康の定めた遊撃。木津川寄りを進み、③で砦の西の柵を破る）
    F.ikeda = yield* allyGroupK(rt, { faction: 'ikeda', name: '池田忠雄の手', anchor: IKEDA_AT, facing: faceN, width: 8, aggro: 10, morale: 95, noRout: true, fullStrength: true, formation: 'yari' },
      [sq(IKEDA, 'samurai', 3), sq(IKEDA, 'ashigaru', 8), sq(IKEDA, 'gun', 4)]);
    yield 1; for (const [x, z] of [[IKEDA_AT.x - 6, IKEDA_AT.z + 5], [IKEDA_AT.x + 6, IKEDA_AT.z + 5]]) rt.scene.add(nobori(W, x, z, 'ageha', 6));
    // 11/18 09:05 クラウド持ち主（POSLOG）：③で先手と池田の手が減り切り、④の始めに砦の内の味方は浅野の四人だけ。北の口の全延の組・城からの加勢と本人一人で向き合い、
    //   斬り合いが南の大手門まで押し戻された。蜂須賀の二の手（本陣の東に控える本物の兵）を、門が破れたら大手門から送り込み、④は北の口の先手の脇に付ける
    F.saki2 = yield* allyGroupK(rt, { faction: 'hachisuka', name: '蜂須賀の二の手', anchor: kw(14, 104), facing: faceN, width: 10, aggro: 4, morale: 95, noRout: true, fullStrength: true, formation: 'yari' },
      [sq(HACHI, 'samurai', 3), sq(HACHI, 'ashigaru', 12)]);
    F.saki2.noAI = true;
    // 舟手の鉄砲（軍船の上から砦の西の柵を撃つ）
    F.fune = [];
    yield 1; for (const [x, z, rot] of BOATS) {
      yield 1; const g = yield* allyGroupK(rt, { faction: 'hachisuka', name: '蜂須賀の舟手', fixed: true, anchor: { x, z }, facing: Math.PI / 2, order: 'hold', aggro: 2, seekRange: 0, noRout: true, morale: 100, fullStrength: true },
        [sq(HACHI, 'gun', 2)]);
      g.noFrontline = true; g.noAI = true;   // 舟から上陸する号令を共通の頭に出させず、下の射撃処理で川から支援する
      perch(g, x, W.heightAt(x, z) + W.waterDepthAt(x, z) + 0.9, z, Math.PI / 2 + rot);
      F.fune.push(g);
    }
    F.allies = [F.saki, F.east, F.asano, F.ikeda];
    // 12/19 05 UTC クラウド 木津川口（徳川編）の持ち主（天王寺の関所 点43・①の斬り合い0）：①の二十八秒に共通の加勢（army_relief.js send）が
    //   先手四十三人を崩れた布陣の備の跡（入り江の南 (10,93)）へ送り、先手は百秒余り入り江を渡らず岸の鉄砲組と組まなかった（渡ったのは池田の十五人だけ）。
    //   先手は段ごとに筋書きが持ち場を決める組なので、前線の押し出し・加勢の巡りから外す（movable の noFrontline。数・強さは同じ）
    if (KZ1219) F.saki.noFrontline = true;
    // 12/19 07 UTC 同じ持ち主（関所 ①②の斬の中央値0）：①で先手の要が入り江の水を渉って遅れた兵を待ち（共通の隊列の歩み marchPace）、
    //   毎秒一m ほどでしか進まず z 75 に百秒止まる回があった。本人は岸・門に十〜六十秒先に着き独りで斬る。①②の間だけ遅れた兵を待たず
    //   駆け足（徒3.0）で進ませ、遅れた兵は駆けて追い付く（共通の paceFree・k02 と同じ印。③で戻す）
    if (KZ1219P) F.saki.paceFree = true;
    yield 1; for (const g of [...F.allies, ...F.fune]) g.dmgMult = 0.6;   // 味方だけでは時がかかる（主人公の槍で早まる。何もしなくても段は進む＝二の5）
    for (const g of F.fune) g.dmgMult = 0.35;   // 揺れる舟の上から柵越しに撃つ。当たっても深手は少ない
    const n = Math.min(12, RANKS[rt.G.rank || 0]?.squad || 0);
    if (n) rt.makeSquad({ x: SPAWN.x - 2, z: SPAWN.z - 3 }, faceN, [{ kind: 'spear', n }]);
    // 丸太の組（11/6 fixc1711）：先手の後ろで大木を担ぐ足軽八人。①は先手について入り江を渡り、②で竹束の間を抜けて大手門を打つ
    //   （「味方と打ち破る」のに、前は門を打つのが主人公一人で、先手は竹束の陰に並んで立つだけだった。根来の丸太の組と同じ hajo.js）
    // 12/24 17:30 UTC クラウド持ち主（写真 130秒・描かずの写し）：共通の本物の上限（units.js K1270 spawnSteps）が名の無い担ぎ手を削り、八人の組が開戦から二人だけ＝
    //   長さ四m 余りの大木を二人で担いでいた（hajo.js の手の目当ては六人分）。手の目当ての六人までは上限を越えても出す（共通の capKeep・?k1224kzm=0 で前）
    yield 1; F.ramG = yield* allyGroupK(rt, { faction: 'hachisuka', name: '丸太の組', anchor: { x: SPAWN.x + 4, z: SPAWN.z + 4 }, facing: faceN, width: 3, aggro: 1, seekRange: 1, noRout: true, fixed: true, fullStrength: true, ...(/[?&]k1224kzm=0(&|$)/.test(globalThis.location?.search || '') ? {} : { capKeep: 6 }) },
      [sq(HACHI, 'ashigaru', 8, { keep: true })]);
    F.ramG.stay = true; F.ramG.noAI = true; F.ramG.noFrontline = true;
    // 担ぎ手は討たれない（描いて遊んだ通しで、門の前で櫓と門の内の弓に八人とも倒され、丸太が止まって②が長引き、主人公が門の前で討たれた）。周りの先手は倒れる
    yield 1; for (const u of F.ramG.units) { u.maxHp *= 4; u.hp = u.maxHp; u.invuln = true; }
    F.ramZ = SPAWN.z - 8;
    // 12/12 14:40 UTC クラウド 木津川口（徳川編）の持ち主（全アカウント最優先・引っかかり）：_f19 描かず iPhone 見なし 464秒で②に入るコマ 48ms（D.stage2 32ms＝竹束の形（近・遠・軽の三段）を組む）。
    //   形は戦の支度で一つ組んでおき（当たりは外す）、②では置くだけ（見た目・置き場・当たりは同じ）。?k1212kt2=0 で前
    if (!/[?&]k1212kt2=0(&|$)/.test(globalThis.location?.search || '') && !/[?&]k1212kt1?=0(&|$)/.test(globalThis.location?.search || '')) { try {
      const n0 = SOLIDS.length, tz0 = GATE.z + 15;
      yield 1; F.tabaPre = takataba(rt.world, -10.4, tz0, 0, { fieldBundle: true, fieldTrestle: true });
      yield 1; if (SOLIDS.length === n0 + 1) SOLIDS.pop(); else F.tabaPre = null;
    } catch (e) { F.tabaPre = null; } }
    F.ram = makeRam(rt, { group: F.ramG, gate: { struct: F.gate, get breached() { return !F.gate.alive; } }, kind: '丸太' });

    // ---- 豊臣方：明石の砦の兵（全登は留守。一族の全延が指図する） ----
    yield 1; F.front = yield* foe.k(rt, '入り江の岸の鉄砲組', SHORE, [sq(TOYO, 'samurai', 2), sq(TOYO, 'gun', 26), sq(TOYO, 'ashigaru', 4)], { aggro: 16, width: 30, formation: 'line' });   // 鉄砲組は岸に一列に並んで撃つ（11/7 kaito「鉄砲組が四人ほど。隊と言える数で、並んで撃つ」）
    // 12/20 02:55 UTC クラウド 木津川口（徳川編）の持ち主（天王寺の関所 点57・①の斬の中央値0・百m 内の敵32＝岸の組は本人が入り江を渡る間ずっと百m の外）：
    //   岸の鉄砲組の脇の槍の組十六人が、胸まで濡れて渡る先手を水際で迎え撃とうと入り江へ下り、入り江の中ほどで先手と槍を合わせる（岸の数え・①の締めには入れない）。②で東へ退く。?k1220kzm=0 で前
    yield 1; if (KZ1220M) F.mizuG = yield* foe.k(rt, '水際の槍組', { x: SHORE.x + 10, z: SHORE.z - 6 }, [sq(TOYO, 'samurai', 2), sq(TOYO, 'ashigaru', 14)], { aggro: 18, width: 12, facing: 0, formation: 'yari' });
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    F.wallG = yield* foe.k(rt, '大手門の守り', { x: 0, z: GATE.z - 6 }, [sq(TOYO, 'samurai', 1), sq(TOYO, 'bow', 2), sq(TOYO, 'gun', 2), sq(TOYO, 'ashigaru', 2)], { aggro: 14 });
    // K358（11/17 iMac n-look-face）：砦に入ると近くに敵が数人しか見えず薄かった（写真 kizu_200s）。守兵と奥の新手の槍を足して砦の中を厚く（明石の手は約八百）
    // 11/19 クラウド持ち主（act bot 386秒「簡単すぎる・もっと強い奴と斬り合いたい」・名のある将 本人0）：守兵の頭に、名を伏せた明石の侍大将を一人立てる（兜・槍・徒歩）。
    //   この夜の砦の組頭の名は伝わらないので名は作らない（有岡城と同じ形）。人数は前と同じ二十（侍を一人、侍大将に替えた）
    yield 1; F.garrison = yield* foe.k(rt, '明石の守兵', { x: 0, z: -34 }, [sq(TOYO, 'busho', 1, { name: '明石の侍大将', horse: false, hat: 'kabuto_m', weapon: 'spear' }), sq(TOYO, 'samurai', 2), sq(TOYO, 'ashigaru', 14), sq(TOYO, 'gun', 2), sq(TOYO, 'bow', 1)], { aggro: 3, width: 10 });   // 門が破れるまでは砦の中ほど（門の内の弓鉄砲の八歩後ろ）に控える。11/18 19:50 クラウド持ち主（K281：90秒に門の前の本人から三十〜六十歩の敵が21人）：z -40→-34
    // 侍大将へは味方の刃を四分の一（act bot 365秒：味方が先に討ち、本人の名のある将0）。本人が斬り結ぶ相手として残す（強さ・本人へ来る刃は同じ）
    for (const u of F.garrison.units) if (u.type === 'busho') u.k08taisho = true;
    // 砦の内の組は逃げ場が無く、門が破れる前に崩れない（崩れると③が一瞬で済んでしまう）
    yield 1; for (const g of [F.wallG, F.garrison]) { g.noFrontline = true; g.noRout = true; }
    F.garrison.noAI = true;   // 門が破れるまで動かない（stage3 で放つ）
    // 砦の奥の小屋に控える明石の新手（③で守兵が半ばまで減ると打って出る。③が一息で済まない。11/5 crit：戦が三分で終わった）
    F.oku = yield* foe.k(rt, '明石の奥の新手', { x: -8, z: -48 }, [sq(TOYO, 'samurai', 2), sq(TOYO, 'ashigaru', 12), sq(TOYO, 'gun', 2)], { aggro: 3, width: 8 });
    F.oku.noFrontline = true; F.oku.noRout = true; F.oku.noAI = true;
    // 門の内の弓と鉄砲（門の奥の土の台に並ぶ。門が破れて寄せ手が入った途端に一斉に射ちかける。11/7 kaito「入った瞬間に鉄砲と弓が雨のように来る怖さに」）
    yield 1; F.inner = yield* foe.k(rt, '門の内の弓鉄砲', { x: 0, z: GATE.z - 16 }, [sq(TOYO, 'bow', 10), sq(TOYO, 'gun', 8)], { aggro: 0, width: 18, formation: 'line' });
    F.inner.noFrontline = true; F.inner.noRout = true; F.inner.noAI = true;
    for (const u of F.oku.units) u.noTarget = true;
    // 新手は始めから持ち場にいる（湧かせない。kaito AW の6）。門の前の鉄砲組と、北の口の守兵・全延の組
    F.w1 = yield* foe.k(rt, '門の前の鉄砲組', { x: 0, z: GATE.z + 6 }, [sq(TOYO, 'samurai', 1), sq(TOYO, 'gun', 3), sq(TOYO, 'ashigaru', 2)], { aggro: 6 });
    // 射手の引き足と共通の前線移動で、岸の組が閉じた砦の裏へ流れないようにする。
    yield 1; for (const g of [F.front, F.w1]) { g.noFrontline = true; g.interiorHold = true; }
    F.w3 = yield* foe.k(rt, '北の口の守兵', { x: 0, z: WALL_N + 6 }, [sq(TOYO, 'samurai', 2), sq(TOYO, 'ashigaru', 5), sq(TOYO, 'gun', 3)], { aggro: 3, width: 10 });
    F.zen = yield* foe.k(rt, '明石全延の組', { x: 4, z: WALL_N + 10 }, [sq(TOYO, 'busho', 1, { name: '明石全延', invuln: true, horse: true }), sq(TOYO, 'samurai', 4), sq(TOYO, 'gun', 1)], { aggro: 0, width: 6, morale: 100 });
    for (const g of [F.w3, F.zen]) { g.noFrontline = true; g.noAI = true; g.noRout = true; }
    // 北の口の守兵は④まで奥に控える。③で砦の内へ流れ込んだ味方に先に討ち尽くされると④が一瞬で済むので、④まで狙わせない
    yield 1; for (const u of [...F.w3.units, ...F.zen.units]) u.noTarget = true;
    // 1/2 14:40 UTC クラウド 木津川口（徳川編）の一時間の持ち主（K1497 ④の S4K 割れの根・act bot --mobile 描かず 1401×3・1409×2・1415・1421 の罠）：
    //   北の口の守兵（携帯で六人）が①の二十三〜二十五秒に共通の供回りの移し（lord_retinue.js swapFar・K390）で『明石の侍大将』と『明石全延』の供へ移され、
    //   ③で砦の内の守兵と一緒に討たれて、④の始めに守兵が0〜三人（七本に二本は組ごと空）＝④の本人の討が四人に届かない口の元だった（罠 px4：stack＝lord_retinue.js:70 < 162）。
    //   北の口の守兵は④まで控える組なので、供へ移す元から外す（u.noRetinue・兵の数・強さ・出し入れは同じ・毎コマの仕事は無い・?k0102kzrt=0 で前）
    if (KZ0102RT) for (const u of F.w3.units) if (u.type !== 'busho') u.noRetinue = true;
    // 1/2 16:00 UTC 同じ持ち主（上の後も④の始めの守兵が0人・act bot --mobile 描かず 1549 の罠：百十五秒に守兵六人が同じ一コマで hp を残したまま alive=false＝
    //   携帯の兵の上限の間引き kizuRoom（REALCAP_Q−30）が本人から遠い順に外し、砦の奥 (0,-52) に控える守兵が一番遠いので組ごと外されていた。守兵が尽きると
    //   ④の始めに奥の新手も加われず（okuJoin は alive(F.w3) を見る）、④の敵が全延の組の二〜三人に痩せて本人の討が S4K を割る）：
    //   ④まで控える北の口の二組は間引きから外す（外す数は同じ＝ほかの遠い兵から外す・兵の上限は同じ・?k0102kzrm=0 で前）
    //   同じ回の罠 1607（despawn の stack）：間引きを外した後も、百三十秒に共通の「打って出る組の席空け」（bhelp.js sortieSeats・K1991＝くぐり戸の組を出す時、
    //   見えない所の hold・noAI の組を遠い順に下げる）が同じ守兵六人を下げていた（1602-2 は画面の中で『退く者』へ移されて走り去った）。
    //   共通の席空けは u.keep の兵を選ばないので、④で打って出るまで二組の名の無い兵に keep を立て、④の始めに外す（下の stage4・死骸の片付けは④から今まで通り）
    if (KZ0102RM) { F.w3.k08Hold = true; F.zen.k08Hold = true; for (const u of [...F.w3.units, ...F.zen.units]) if (!u.name && u.type !== 'busho' && !u.keep) u.keep = 'k08'; }
    F.foes = [F.front, F.w1, F.wallG, F.garrison, F.w3];
    // 櫓の上の鉄砲・弓（二の3・二の7：砦に近づくほど上から撃たれる）。南の櫓は入り江と大手門、北の櫓は北の道を向く
    F.towers = [];
    for (const [x, z] of [[-18, GATE.z - 3], [18, GATE.z - 3], [-18, WALL_N + 4], [18, WALL_N + 4]]) {
      yield 1; const f = z > FORT.z ? 0 : Math.PI;
      const g = yield* enemyGroupK(rt, { fixed: true, name: '砦の櫓の守り', faction: 'toyotomi', flag: TOYO.flag, armor: TOYO.armor, anchor: { x, z }, facing: f, order: 'hold', aggro: 2, seekRange: 0, noRout: true, morale: 100 },
        [sq(TOYO, 'gun', 1), sq(TOYO, 'bow', 1)]);
      g.noFrontline = true;
      perch(g, x, W.heightAt(x, z) + lookoutDeckHeight() + 0.08, z, f);   // 櫓の床の上に立つ（宙に浮かせない）
      F.towers.push(g);
    }
    // 12/05 05:50 UTC クラウド持ち主（act bot --mobile の外しの記録：携帯の兵の上限の外し（ikkoMemCap）が、本人から百m 外の岸の鉄砲組二十六人のうち十七人と門の前の鉄砲組を
    //   始まりの十六秒で外し、①の敵が九人・本人の①の討ち取り0（6本とも））。段の的の組は外させない（上限は飾りの遠い組から外す）
    // 12/12 クラウド 木津川口（徳川編）の持ち主（act bot 0347〜0408：①〜③の本人の討ち取り0）：開戦0秒に共通の眠らせ（real_focus.js sleepFarFor・枠の空け）が、
    //   広げた後（K834）は本人から百九十m 先になった岸の鉄砲組二十六人を三人まで眠らせ、本人が岸へ上がっても起きず、①の敵が三人だった。段の的の組は眠らせない（稲葉山と同じ印）
    yield 1; for (const g of [...F.foes, F.oku, F.inner, F.zen]) if (g) { g.noMemCap = true; g.noSleepFar = true; }
    F.s1 = [F.front]; F.fN = F.front.count;

    // 戦の前の話（蜂須賀の陣）。家康は住吉の陣（茶臼山へ移るのは十二月六日）、全登は城の評定にいて、この場にはいない
    engun.install(rt, { TOYO, ASANO, ASANO_AT });   // 城からの加勢と浅野の後備（始めから控える。k08/engun.js）
    yield;
    // 12/25 07:30 UTC クラウド 木津川口（徳川編）の持ち主（重さ・全アカウント最優先・台帳 12/25 05:30 の【未】一コマ 83〜153ms の跳ね三つ）：
    //   _f19_hikkakari 描かず iPhone 見なし SEED=1 で、2.1秒 蜂須賀の供の侍（keep）63ms・84.8秒 門脇の槍組の侍 112ms・182.9秒 浅野長晟の手の騎馬 124ms が
    //   その姿の一人目を戦の中で作っていた（形の置き場は読み込みの終わりに満ちていて、作って捨てる見本は追い出される＝12/09 F41 の見立て）。
    //   同じ指定の見本を一人ずつ支度で作り、形（軽い形の部品と馬の三つの毛色）を戦の間つかむ（置き場から外れても弱い参照で拾い直せる）。
    //   見本は場面にも兵の表にも入れない。姿・数・強さ・出る刻は同じ。?k1225kzw2=0 で前
    //   あわせて 2.1秒 蜂須賀の供の侍の一人目 63〜172ms は k1345Geo（K697S の写しを戦の中で初めて作る・PROF 108ms）だった。同じ時の KZ1225P（下の k1345WarmSteps）と合わせ、K697 の形を支度の始めから読み出して作り置きに間に合わせる（上の setup の頭）
    yield 1; if (KZ1225W2) { try { warmKizu(rt); } catch (e) { /* 戦の中で作る */ } yield; }   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    F.e0 = rt.army.units.filter((u) => u.team === 1 && !u.isStruct).length;   // 櫓と城からの加勢も八百の内に数える
    yield 1; iriguchi.install(rt, { W });   // 遠くの大坂城と、城を囲む徳川方の陣（k08/iriguchi.js）
    // 12/25 07:00 UTC クラウド 木津川口（徳川編）の持ち主（重さ・最優先・12/25 05:30 の未の①②③）：_f19_hikkakari 描かず iPhone 見なし ADDLOG と CPU の標本で、
    //   2秒の名の無い侍 64〜90ms・②の『門脇の槍組』の一人目 45〜80ms・別手／浅野の騎馬の一騎目 90〜96ms は、どれも addUnit の中の部品の体の写し
    //   （k1345_buhin.js k1345Geo・K697 の形を骨で曲げる・立ち姿と座り姿）を戦の中で初めて作っていた事（標本の九割余り）。長久手・賤ヶ岳と同じく読み込みの間に作り、
    //   形が後から読めた時は戦の前の札の間に作る（k1345WarmLate）。形・見た目・数は同じ。?k1225kzp=0 で前
    yield 1; if (!/[?&]k1225kzp=0(&|$)/.test(globalThis.location?.search || '')) { try { yield* k1345WarmSteps(); k1345WarmLate(rt); } catch (e) { /* 戦の中で作る */ } }
    rt.setPhase('brief');
    // 話の間も行き先を出す。出陣の下知が届いたら十五秒以内に先手が動く
    rt.obj('main', '入り江を渡り、岸の鉄砲組を討つ', 'main');
    rt.marker('k08', SHORE, '岸の鉄砲組', { h: 3 });
    rt.after(0.5, () => rt.say('物見の森村重', '昨日の物見では、砦の炊ぎの煙が少のうございました。守りは手薄かと', 4.2));
    rt.after(4.6, () => rt.say('蜂須賀至鎮', '浅野殿との約束は明け六つ。待たぬ。今、出る', 4));
    yield 1; rt.after(9, () => rt.say('蜂須賀至鎮', '舟手は川から撃て。別手は砦の背へ回り、火をかけよ', 4));
    rt.after(13.4, () => rt.say('蜂須賀至鎮', `${nm(rt)}、先手と共に入り江を渡れ。岸の鉄砲組から払え`, 4));
    rt.after(17.6, () => rt.say(nm(rt), '承知つかまつった', 2.4));
    // 12/05 クラウド 木津川口（徳川編）の持ち主：下知の十五秒の間、行軍の列が共通の駆け足（毎秒3.4m の床）で三十m 先の闇へ消え、
    //   本人が原に一人で立っていた（写真 874×402・9秒）。下知の間だけ、列の一番近い者が本人から四m を越えたら止まるほどの歩みに落とし、
    //   本人が寄れば元の速さへ戻す。下知が済んだら（十六秒）共通のまま。戦の段・時刻・列の道は変えない
    const pace = () => {
      const g = rt.flags.marchG, me = rt.player?.u;
      if (!g || g._marchDone || rt.over || !me) return;
      if (rt.t > 16) { g.noRun = false; g.speed = 4.4; return; }
      let d = 1e9;
      for (const u of g.units) if (u.alive) d = Math.min(d, Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z));
      if (d > 4) { g.noRun = true; g.speed = 0.05; } else if (d < 2.5) { g.noRun = false; g.speed = 4.4; }
      rt.after(0.25, pace);
    };
    yield 1; rt.after(0.25, pace);
    rt.after(20, () => rt.say('明石全延', '殿は城の評定じゃ。お戻りまで持ちこたえよ', 3.4));
    rt.after(14.8, () => this.stage1(rt));
    // 城攻めの段（siege_stages.js・docs/siege_honjin_spec_1107.md 5・13章）：入り江の岸 → 大手門 → 砦の内 → 北の口。
    //   今の段の守りだけが打って出て、奥は持ち場で構えて待つ。門が長く破れなければ使番が知らせる（11章）
    F.stages = siegeStages(rt, [
      { groups: [F.front, F.w1], at: { x: 0, z: GATE.z - 6 }, done: () => F.step >= 2, report: '岸の鉄砲組、まだ退きませぬ！', reportAfter: 80 },
      { gate: F.gate, groups: [F.wallG], at: { x: 0, z: -40 }, report: '大手門、まだ破れず！', reportAfter: 60 },
      { groups: [F.garrison, F.oku], at: { x: 0, z: WALL_N + 6 }, done: () => F.step >= 4 },
      { groups: [F.w3, F.zen], done: () => false },
    ], { runner: '使番' });
  },

  // ① 入り江を渡り、岸の鉄砲組を討つ（午前三時の抜け駆け）
  stage1(rt) {
    const F = rt.flags;
    F.step = 1; F.tS = rt.t; F.t1 = rt.t;
    rt.setPhase('assault');
    rt.obj('main', '入り江を渡り、岸の鉄砲組を討つ', 'main');
    rt.marker('k08', () => rt.t - F.tS > 180 && shoreCanHold(F, rt.t) ? SHORE : shoreTarget(F, rt.player.u.pos)?.pos || SHORE, '岸の鉄砲組', { red: true, group: F.front });
    hold(F.saki, SHORE.x - 2, SHORE.z + 4); F.saki.aggro = 22;
    // 12/19 08 UTC 同じ持ち主（関所 ①の斬0）：①の三十〜四十秒に共通の頭（ai.js の wake→かかれ）が先手を attack にし、その時の要（入り江の水の中 (−9,81)）を
    //   構えの場にした。敵が三十八m の外なので要はそこへ戻され（army_groups.js の構えの glide）、先手は五十秒水の中に立ち、本人だけが岸で斬った。
    //   ②と同じく①から頭に渡さず岸の持ち場へ着かせる（③で戻す・?k1219kza=0 で前）
    if (KZ1219A) F.saki.noAI = true;
    if (KZ1219F && KZ1219A) F.saki.noAIFirm = true;
    hold(F.east, 48, 40);
    hold(F.ikeda, -28, 30);
    F.front.order = 'hold'; F.front.aggro = 20;
    // 11/18 クラウド持ち主（act bot 413秒：本人が入り江を渡る27〜42秒の間に先手だけで岸の鉄砲組が士気で崩れ、①の討ち取り0）。本人が北岸へ上がって二十秒までは崩れずに撃ち合う（討たれれば減る）
    F.front.noRout = true;
    // 岸の鉄砲組は胸まで濡れて上がる先手を岸の上から撃つ。先手だけで一息に払えない（11/5 crit：戦が三分で終わった）
    for (const g of F.allies) g.dmgMult = 0.4;
    miseba(rt, 6, 1, '岸の鉄砲組', '胸まで濡れて渡る先手へ、岸の上から撃ち込む');   // 見せ場：鉄砲の斉射
    rt.after(30, () => { if (rt.flags.step === 1) bringBi(rt, 1); });
    if (alive(F.mizuG)) rt.after(4, () => {   // 12/20 水際の槍組が入り江へ下りて先手を迎え撃つ（上の KZ1220M）
      const g = F.mizuG; if (rt.flags.step !== 1 || !alive(g)) return;
      g.popOk = true; g.noRout = true; g.order = 'attack'; g.seekRange = 120; g.aggro = 30;
      for (const u of g.units) { u.k08sally = true; u.k08s2 = true; }
      // 12/23 15:50 UTC クラウド持ち主（関所 ①の百m 内の敵5・斬0：K834 で広げた後、本人が本陣の西から岸まで百三十m を渡る間、槍組は北岸の水際で待ち百m の外）：
      //   槍組は浅瀬を渉って入り江の南の岸まで出て、渡り始める先手に早く槍を合わせる。着いたら前の通り近くの敵へ（数・強さは同じ。?k1223kzq=0 で前）
      if (KZ1223Q) { const d = kw(-6, 64); g.order = 'move'; g.dest = { x: d.x, z: d.z }; g.speed = 3.4; g.onArrive = (q) => { if (rt.flags.step === 1) { q.order = 'attack'; q.seekRange = 60; q.aggro = 30; } }; }
      rt.say('岸の鉄砲頭', '槍の者、水際へ下りよ。上がらせるな！', 2.8);
    });
  },
  // ② 砦の大手門を味方と打ち破る（舟手が川から撃ち、別手が背の民家に火・浅野が遅れて渡る）
  stage2(rt) {
    const F = rt.flags;
    F.step = 2; F.tS = rt.t;
    // 12/20 水際の槍組の残りは②で大手門の前まで引きながら、門へ寄せる先手と突き合う（門が破れたら北へ退く・KZ1220M）
    if (alive(F.mizuG)) { const g = F.mizuG; g.anchor.x = -6; g.anchor.z = GATE.z + 6; g.order = 'attack'; g.seekRange = 40; g.aggro = 20; }
    for (const g of F.s1 || []) if (g && g.defMultNpc === 5) { g.defMultNpc = undefined; if (g._kz8nr) { g.noRout = false; g._kz8nr = false; } }   // 12/12 20:10 KZ8 の固さを②で戻す
    // 12/05 14:55 UTC クラウド 木津川口（徳川編）の持ち主（act bot --mobile POSLOG 5本：③の初めの五十秒、二の手が本陣の東 (14,104) から百m 余りを歩いて
    //   門に着くのが③の五十秒後。先手は三人まで減り、浅野・池田も外を回る途中で、本人一人が門の内の弓鉄砲十四と守兵の前に立ち命が十四秒で六割落ちて退き、③の本人の討ち取り0（5本に3本））：
    //   門を打つ間に二の手を入り江の南岸から大手門の二十二歩南まで寄せて控えさせ（斬り合いには出ない）、門が破れたらすぐ内へ入れる。数・強さは同じ
    if (alive(F.saki2) && F.saki2.noAI) {
      const g = F.saki2; g.noAI = false; g.order = 'path'; g.aggro = 4; g.seekRange = 8; g.speed = 3.6;
      g.path = [[4, GATE.z + 44], [3, GATE.z + 22]]; g.pathIdx = 0;
      g.onArrive = (q) => { q.order = 'hold'; q.aggro = 6; q.seekRange = 8; q.stay = true; };   // stay：共通の起こし（七十m 内に敵で「かかれ」）で門の外の西へ流れ出さない
      F.saki2Wait = true;
    }
    if (F.shoreDm) { for (const g of F.shoreDm) { if (g._k08dm0 === null) delete g.dmgMult; else g.dmgMult = g._k08dm0; delete g._k08dm0; } F.shoreDm = null; }   // ①の岸で浅くした味方の組を元へ
    // K358（11/17 iMac n-look-face）：門が破れて砦の内へ入る所で、守兵と奥の新手に囲まれて一瞬で溶けた（描かずの通し 140秒で倒れる・act bot 407秒 足軽の傷108）。
    //   道明寺と同じく、命が三割五分を切ったら受ける傷を半分に（倒れる事は残す。手勢が囲んで守る間を作る）
    // 砦の内（段3〜5）では、鉄砲と矢だけでは命の二割より下へ削らない（act bot 段4：城からの加勢の鉄砲で二十秒に七割→三割、最後に一突きで倒れた）。刃では今まで通り倒れる（真田丸と同じ形）
    if (!F.gunCap) { F.gunCap = true; const dmg0 = rt.army.damage; rt.army.damage = function (t, amount, src, opts = {}) {
      // 11/18 15:55 クラウド持ち主（act bot：くぐり戸の五人も先手が先に討ち、②の本人の討ち取り0のまま）：打って出た五人へは味方の刃が浅い（四分の一）。本人が斬り結ぶ相手として残す（数・強さは同じ）
      if ((t?.k08sally || t?.k08taisho) && src && !src.isPlayer && src.team !== 1) amount *= t.k08s2 ? 0.12 : 0.25;
      if (KZ1219O && src?.k08sally && t && !t.isPlayer && t.team !== 1) amount *= 0.3;   // 12/19 10:50：くぐり戸の五人の刃は味方の兵へ三割（上の popOk の訳）
      // 11/18 16:15 クラウド持ち主（act bot 三回とも ②③ の本人の討ち取り0〜2・④に二十前後が寄る）：②③で本人の四歩内の敵の兵へは味方の刃を三割半（本人が斬り結ぶ相手の止めを本人に譲る。敵の数・強さ・本人へ来る刃は同じ）
      // 11/18 22:10 クラウド持ち主（act bot 2153〜2157：③の九十秒で本人の討ち取り1・5・1）：③で本人が砦の内へ入って二十五秒は、本人の八歩内の敵へ味方の刃を一割五分（①の上がり際と同じ形。敵の数・強さ・本人へ来る刃は同じ）
      else if ((F.step === 2 || F.step === 3 || (F.step === 4 && (rt.stats?.kills || 0) - (F.k4 || 0) < Math.max(2, S4K))) && t?.team === 1 && !t.isStruct && src && !src.isPlayer && src.team !== 1) { const PU = rt.player.u, dx = PU ? Math.abs(t.pos.x - PU.pos.x) : 99, dz = PU ? Math.abs(t.pos.z - PU.pos.z) : 99;
        // 12/12 07:20 UTC クラウド 木津川口（徳川編）の持ち主（act bot 0703：③の本人の討ち取り0のまま段が進んだ）：③で本人が二人討つまでは、本人の十歩内の敵へ味方の刃を一割五分
        // 12/12 07:35 UTC 同（act bot 0703・0709：④の本人の討ち取り1〜2）：④も本人が二人討つまでは、本人の十歩内の敵へ味方の刃を一割五分（敵の数・強さ・本人へ来る刃は同じ）
        if (PU?.alive && F.step === 4 && dx < 10 && dz < 10) amount *= 0.15;
        else if (PU?.alive && F.step === 3 && ((F.insideJoined && rt.t - F.insideEntryAt < 25 && dx < 8 && dz < 8) || ((rt.stats?.kills || 0) - (F.k3 || 0) < S3K && dx < 10 && dz < 10))) amount *= 0.15; else if (PU?.alive && dx < 4 && dz < 4) amount *= 0.35; }
      // 11/18 18:10 クラウド持ち主（act bot 279秒の倒れ：③で崩れて北の口へ退く門の内の弓鉄砲が、④の本人の背を通りがけに打ち傷61）：
      //   退く兵（fleeing・名の無い者）の刃と矢玉は振り払う程度（四分の一）。退かずに戦う全延の組・加勢の傷はそのまま（K360⑦）
      // 12/26 14:20 UTC クラウド 木津川口（徳川編）の一時間の持ち主（K1497・act bot 1408：③〔砦の内の明石の守兵〕が七十九秒・本人の討ち取り0で④へ進んだ＝味方が砦の内の守兵を討ち尽くし、
      //   「本人が二人討つまで」の条件が『守兵が尽きた時は待たない』の口から抜けた）：本人が③で二人討つまでは、残りが四割（四人）を切った砦の内の守兵へ味方の刃を二割（どこにいても）。
      //   敵の数・強さ・本人へ来る刃は同じ・二百二十秒の詰まり止めも同じ。?k1226kzs3=0 で前
      if (KZ1226S3 && F.step === 3 && F.s3Low && t?.team === 1 && !t.isPlayer && t.group && F.s3?.includes(t.group) && src && !src.isPlayer && src.team !== 1 && (rt.stats?.kills || 0) - (F.k3 || 0) < S3K) amount *= 0.2;
      // 12/27 10:35 UTC 同じ持ち主（S4K の後の act bot 1013：④が四十五秒・本人の討一で⑤へ＝味方が北の口の守兵を討ち尽くし『守兵が尽きた時は待たない』の口から抜けた・③の KZ1226S3 と同じ根）：
      //   本人が④で四人討つまでは、北の口の守兵（全延の組・明石の退き口の組）へ味方の刃を二割五分（どこにいても）。敵の数・強さ・本人へ来る刃・百十秒の刻限は同じ（?k1227kz4k=0 で前）
      // 12/27 14:50 UTC 同じ持ち主（act bot 1344：③が八十一秒・本人の討1で④へ＝二割の刃でも味方が守兵を討ち尽くし left===0 の口から抜けた）：
      //   本人が③で四人討つまで、残りの守兵が『本人のまだ要る数』以下になったら、その者へは味方の刃を二十分の一（止めは本人に残す）。敵の数・強さ・本人へ来る刃・二百二十秒の詰まり止めは同じ（?k1227kz3r=0 で前）
      if (KZ1227S3R && F.step === 3 && t?.team === 1 && !t.isPlayer && t.group && F.s3?.includes(t.group) && src && !src.isPlayer && src.team !== 1) { const need = S3K - ((rt.stats?.kills || 0) - (F.k3 || 0)); if (need > 0 && (F.s3Left ?? 99) <= need) amount *= 0.05; }
      // 12/27 15:30 UTC 同じ持ち主（act bot 1509-2：③で守兵が尽きた後、奥の新手も味方が討ち尽くし本人の討2で四十秒の待ちが切れた）：守兵が尽きた後は奥の新手の残りにも同じ下限を当てる（?k1227kz3o=0 で前）
      if (KZ1227S3O && F.step === 3 && t?.team === 1 && !t.isPlayer && F.oku && t.group === F.oku && F.s3Left === 0 && src && !src.isPlayer && src.team !== 1) { const need = S3K - ((rt.stats?.kills || 0) - (F.k3 || 0)); if (need > 0 && (F.okuLeftN ?? 99) <= need) amount *= 0.05; }
      // 12/28 12:10 UTC クラウド 木津川口（徳川編）の一時間の持ち主（act bot 1159 POSLOG：④に入った231秒、本人は大手門 (-2,-6) に居て北の口まで四十六m。
      //   歩く間の二十五秒で味方が北の口の全延の組 五人を討ち・追い（二割五分の刃でも）、本人の④の討2で四十五秒の口から⑤へ＝K1497 の S4K 割れ）：
      //   本人が北の口に加わる（northJoined）までは、その守兵へ味方の刃を二十分の一（加わった後は今まで通り二割五分）。敵の数・強さ・本人へ来る刃・百十秒の刻限は同じ（?k1228kzn4=0 で前）
      if (S4K && F.step === 4 && t?.team === 1 && !t.isPlayer && t.group && (F.s4?.includes(t.group) || (KZ0102E4B && t.group === F.engun)) && src && !src.isPlayer && src.team !== 1 && (rt.stats?.kills || 0) - (F.k4 || 0) < S4K) amount *= KZ1228N4 && !F.northJoined ? 0.05 : KZ0102E4B ? 0.1 : 0.25;
      if (t?.isPlayer && src && src.team === 1 && src.fleeing && !src.name && F.step >= 4) amount *= 0.25;
      if (F.step === 5 && F.shingariG && t?.team === 1 && t.group && F.shingariG.includes(t.group) && src && !src.isPlayer && src.team !== 1) amount *= 0.05;
      // 12/31 18 UTC 雲JP26（五本に一本、前倒しの新手を味方が先に討ち、本人の前へ来ずに百秒の決まりで締まった＝⑤の本人の討 1）：前倒しの間、本人が二人討つまでは新手へ味方の刃を二十分の一（④の KZ1228N4 と同じ手・数と強さは同じ）
      if (KZ1231JP5 && F.jp5 && !F.planted && F.k652m === 'on' && t?.team === 1 && t.group && F.dp?.cur?.groups?.includes(t.group) && src && !src.isPlayer && src.team !== 1 && (rt.stats?.kills || 0) - (F.k5e || 0) < 2) amount *= 0.05;
      if (t?.isPlayer && src && src.team === 1 && (opts.kind === 'gun' || opts.kind === 'arrow') && F.step >= 3 && F.step <= 5 && !F.ending) {
        // 本人が敵の刃と斬り合っている（三歩半の内に敵の兵）間は、門の内の弓鉄砲も味方を撃つのを恐れて狙いが逸れる（傷は三割）。act bot：段3に入ると矢弾で命七割→四割、退き続けて斬り合えず突き17/当たり0
        if (rt.army.units.some((x) => x.alive && x.team === 1 && !x.isStruct && x !== src && Math.abs(x.pos.x - t.pos.x) < 3.5 && Math.abs(x.pos.z - t.pos.z) < 3.5)) amount *= 0.3;
        amount = Math.min(amount, Math.max(0, t.hp - t.maxHp * 0.2)); if (!(amount > 0)) return; }
      return dmg0.call(this, t, amount, src, opts); }; }
    if (!F.keepUp) { F.keepUp = true; const P = rt.player, td = P.takeDamage; P.takeDamage = function (a, src) { return td.call(this, F.step >= 2 && F.step <= 5 && this.u.hp < this.u.maxHp * 0.35 ? a * 0.5 : a, src); }; }
    rt.award((t) => t.side.push('入り江を渡り、岸の鉄砲組を討った'), '岸の鉄砲組を討った');
    rt.unmark('k08');
    // 岸の鉄砲組は砦の塀の外を東（大坂城の方）へ退く。北へ逃がすと閉じた大手門の脇の塀に詰まり、追う別手が塀の前で二十秒立ち尽くした（11/7 bot）
    for (const g of F.s1) flee(g, true);
    rt.obj('main', '砦の大手門を味方と打ち破る', 'main');
    rt.marker('k08', { x: GATE.x, z: GATE.z + 4 }, '砦の大手門', { h: 3, red: true });
    hold(F.saki, GATE.x, GATE.z + 9); F.saki.aggro = KZ1220G ? 34 : 24;   // 12/20 04 UTC：先手三十余人は入り江から門へ寄る間、二十七m 先で門脇の槍組と突き合う味方を見送り、②の斬りは先手から一人だけだった。②は三十四m 内の敵へ出る（?k1220kzg=0 で前）
    bringBi(rt, 2);
    // 12/19 05 UTC クラウド 木津川口（徳川編）の持ち主（天王寺の関所 ②の斬り合い0）：②で共通の頭（ai.js の wake→かかれ）が先手の持ち場を奪い、
    //   先手は大手門の二十五m 南東 (14〜21,13〜15) に立ったまま、門の前で丸太と打つ形にならなかった。②の間は頭に渡さず門の前の持ち場に着かせる（③で戻す）
    if (KZ1219S) F.saki.noAI = true;
    // 12/19 10 UTC 同じ持ち主（描かずの写し：②の百十二秒に共通の前線張り（all_out.js frontSpread・開戦六十秒の後は筋書きの noAI も外す）が
    //   先手の noAI を外し、共通の頭（ai.js wake）が attack に替えて、先手は大手門の前を離れ西 (-20,17) へ流れた＝②の斬0）。①②の間は noAIFirm で残す（③で戻す・?k1219kzf=0 で前）
    if (KZ1219F && (KZ1219S || KZ1219A)) F.saki.noAIFirm = true;
    for (const g of F.allies) g.dmgMult = 0.6;
    hold(F.east, 44, -82); F.east.aggro = 4;   // 東の柵の外を回って砦の背の民家へ
    // 塀の外の堀に沿って東を回る道を辿らせる（まっすぐ行かせると塀の内の守兵に引かれて大手門の東の塀に詰まり、二十秒立ち尽くした。11/7 bot）
    if (!F.east.routed) { F.east.order = 'path'; F.east.path = kwp([[46, 14], [44, -30], [44, -82]]); F.east.pathIdx = 0; F.east.onArrive = (g) => { g.aggro = 10; }; }
    hold(F.ikeda, -32, -30); F.ikeda.aggro = 12;   // 木津川の岸を進み、砦の西の柵の外へ
    // 浅野勢が抜け駆けを知って動き出す（入り江を急いで渡る）
    F.asano.noAI = false; F.asano.aggro = 12;
    hold(F.asano, 42, 20);
    rt.say(SHISHA, '殿の仰せ。丸太を門へ、鉄砲は櫓を撃て、と', 3.4);
    // 先手が門の前に竹束を据える（門の前の鉄砲と櫓の弾を受けて寄る。真ん中は空けて門へ通す）
    if (!F.taba) { F.taba = true; const tb = [], XS = [-10.4, -8.2, -6, 6, 8.2, 10.4], tz = GATE.z + 15;
      // 12/12 08:55 UTC クラウド 木津川口（徳川編）の持ち主（全アカウント最優先・重さ）：_f19 描かず iPhone 見なしで②に入るコマが 58ms（D.stage2 34ms）＝竹束六つの形（近・遠・軽の三段）を六回組んでいた。
      //   束ね（kizuTabaAdd）は一つ目の形しか使わないので、形は一つだけ組み、残り五つは置き場（向き・高さ）と当たり（takataba と同じ solidRect）だけにする。見た目・当たりは同じ。?k1212kt1=0 で前
      const ONE = !/[?&]k1212kt1=0(&|$)/.test(globalThis.location?.search || '') && !/[?&]k1212kt=0(&|$)/.test(globalThis.location?.search || '');
      for (const x of XS) { try {
        if (ONE && tb.length && tb[0].isLOD) { const o = new THREE.Object3D(); o.position.set(x, rt.world.heightAt(x, tz), tz); o.rotation.y = Math.PI; o.userData.k08tabaProxy = true; Object.assign(solidRect(x, tz, 1.9, 0.6, 0), { missileH: 1.7, missileType: 'wood' }); tb.push(o); }
        else if (ONE && !tb.length && F.tabaPre && x === -10.4) { tb.push(F.tabaPre); F.tabaPre = null; Object.assign(solidRect(x, tz, 1.9, 0.6, 0), { missileH: 1.7, missileType: 'wood' }); }
        else tb.push(takataba(rt.world, x, tz, 0, { fieldBundle: true, fieldTrestle: true }));
      } catch (e) { console.warn(e); } }
      kizuTabaAdd(rt, tb, tz); }
    miseba(rt, 12, 2, '大手門に丸太', '竹束の陰から、丸太の組が門扉を打つ');   // 見せ場：城攻め
    rt.after(4, () => { if (F.step === 2) rt.say(SHISHA, '舟手より。樋口の舟五艘を捕らえ、川から砦を撃っておる由', 3.6); });
    rt.after(9, () => { if (F.step === 2) rt.say(SHISHA, '浅野殿の手、抜け駆けを知り、急ぎ入り江を渡っておる由', 3.6); });
  },
  // 砦の背の民家に火（別手が着いた時か、②の四十秒後）
  burn(rt) {
    const F = rt.flags, W = rt.world;
    if (F.burned) return;
    F.burned = true;
    F.blazes = [];
    // 12/12 21:55 UTC クラウド 木津川口（徳川編）の持ち主（全アカウント最優先・引っかかり）：_f19 描かず iPhone 見なし 137.9秒（②の四十秒後の火）に一コマ 90ms（B._update 90・兵の更新は16）。
    //   民家四棟の炎（炎二つと煙の柱）を一コマで作っていた → 一コマに一棟ずつ、〇・二秒おきに燃え移らせる（棟の数・炎・煙は同じ）。?k1212kz9=0 で前
    const KZ9 = !/[?&]k1212kz9=0(&|$)/.test(globalThis.location?.search || '');
    VILLAGE.forEach(([x, z, r], i) => { const go = () => { try { if (W.addBlaze && !rt.over) F.blazes.push(W.addBlaze(x, z, { w: 7, d: 5, h: 2.6, rot: r })); } catch (e) { console.warn(e); } }; if (KZ9 && i) rt.after(0.2 * i, go); else go(); });
    rt.say(SHISHA, '別手より。砦の背の家に火をかけた由', 3);
    miseba(rt, 1.2, 0, '砦の背に火', '水と陸から、明石の砦を挟み撃ち');   // 見せ場：火
    rt.after(3.4, () => rt.say('明石全延', '背に火が！　川からも撃たれる。挟まれたぞ', 3.4));
  },
  // ③ 砦の内の守兵を討つ（挟み撃ち）
  stage3(rt) {
    const F = rt.flags;
    F.step = 3; F.tS = rt.t; F.k3 = rt.stats?.kills || 0;
    this.burn(rt);
    rt.award((t) => t.side.push('砦の大手門を破った'), '砦の大手門を破った');
    if (alive(F.sally2G)) flee(F.sally2G);   // 12/19 門脇の槍組も門が破れたら退く
    if (alive(F.mizuG)) { F.mizuG.noRout = false; flee(F.mizuG); }   // 12/20 水際の槍組の残りも門が破れたら退く
    if (alive(F.sally2R)) flee(F.sally2R);   // 12/19 二番手も同じ
    if (alive(F.sallyG)) flee(F.sallyG);   // くぐり戸から出た組の残りは門が破れたら退く（③④の守兵に重ねない）
    rt.unmark('k08');
    rt.obj('main', '砦の内へ入り、明石の守兵を討つ', 'main');
    // 11/18 08:50 クラウド持ち主（POSLOG）：②の門打ちで命三割七分のまま③に入り、竹束の陰で命が八割半に戻るまで百秒休み、③の討ち取り0。
    //   扉が破れる間に竹束の陰で傷を縛る一息（④の入りと同じ）。命六割半まで持ち直して内へ攻め入る
    rt.player.treatWounds?.(0.5);
    { const u = rt.player.u; if (u.alive) u.hp = Math.max(u.hp, u.maxHp * 0.65); }
    F.botRest = false;   // 自動の遊び手の「八割半まで休む」も、傷を縛った一息で解く（②の休みを③へ持ち越して竹束の陰に立ち続けた）
    // 門の脇の柵を押し倒し、浅野勢が東の柵を、池田の手が西の柵を破る（味方が詰まらず流れ込む）
    for (const s of rt.army.structs || []) {
      if (s.team !== 1 || !s.seg || s === F.gate) continue;
      const mx = (s.seg[0] + s.seg[2]) / 2, mz = (s.seg[1] + s.seg[3]) / 2;
      const southGap = s.seg[1] === GATE.z && s.seg[3] === GATE.z;   // 南の塀は丸ごと押し倒す（門の脇の塀の外に寄っていた鉄砲・弓が塀に詰まり、④まで立ち尽くした。11/7 bot）
      const westGap = s.seg[0] === -WALL_X && s.seg[2] === -WALL_X && mz > -42 && mz < -20;
      const eastGap = s.seg[0] === WALL_X && s.seg[2] === WALL_X && mz > -38 && mz < -20;
      if (southGap || westGap || eastGap) knockDown(s);
    }
    if (KZ1219S) F.saki.noAI = false;
    F.saki.noAIFirm = false;
    if (KZ1219P) F.saki.paceFree = false;
    hold(F.saki, INSIDE.x + 4, INSIDE.z); F.saki.aggro = 24;
    holdInside(F.asano, INSIDE.x + 12, INSIDE.z - 4); F.asano.aggro = 22;
    // 門が早く破れても、東の外を回る。北寄りの横塀はまだ残っており、
    // ②の経路を消して北の口へ直進させると、その塀に突き当たる。
    if (!F.east.routed) {
      const c = F.east.center();
      hold(F.east, c.x, c.z);
      F.east.order = 'path'; F.east.path = eastRearPath(c); F.east.pathIdx = 0;
      F.east.aggro = 4; F.east.onArrive = (g) => { g.order = 'hold'; g.aggro = 18; };
    }
    holdInside(F.ikeda, INSIDE.x - 12, INSIDE.z - 2); F.ikeda.aggro = 20;
    // 11/22 12:00 クラウド持ち主（歴史好き bot ★★「敵が近いのに、まわりの兵の多くが棒立ち」：③④の砦の内で本人の三十五歩内に味方二百〜三百六十、
    //   その一〜四割が一人の敵に三人まで（kaito 10/24）の決まりであぶれて止まる。多くは布陣の徳川の備（蜂須賀の先手の備・浅野の搦手の備）が共通の起こしで砦の内へ流れ込んだ者）：
    //   門が開いたら、布陣の徳川の備は大手門の外（塀の南）に控え、寄る敵とだけ斬り合う。砦の内は名のある組（先手・浅野・池田・二の手）と本人で攻める。数・強さは同じ
    for (const g of rt.army.groups) {
      if (g.team !== 0 || !/の備 /.test(g.name || '') || g.routed || !g.count) continue;
      const c = g.center(); if (!c) continue;
      g.order = 'hold'; g.aggro = 15; g.seekRange = 18; g.focus = null;
      g.anchor = { x: Math.max(-WALL_X - 6, Math.min(WALL_X + 6, c.x)), z: Math.max(GATE.z + 10, c.z) };
    }
    bringBi(rt, 3);
    if (alive(F.saki2) && (F.saki2.noAI || F.saki2Wait)) {
      const g = F.saki2, c0 = F.saki2Wait ? g.center() : null; F.saki2Wait = false; g.stay = false;
      g.noAI = false; g.order = 'path'; g.aggro = 4; g.seekRange = 12; g.speed = 4.2;
      g.path = c0 && c0.z < GATE.z + 40 ? [[0, Math.min(c0.z, GATE.z + 20)], [0, GATE.z - 6], [INSIDE.x - 4, INSIDE.z + 6]] : [[4, GATE.z + 44], [0, GATE.z + 20], [0, GATE.z - 6], [INSIDE.x - 4, INSIDE.z + 6]]; g.pathIdx = 0;
      g.onArrive = (q) => { q.order = 'hold'; q.aggro = 22; q.seekRange = 24; };
      if (!F.allies.includes(g)) F.allies.push(g);
      rt.after(5.2, () => { if (F.step === 3) rt.say(SHISHA, '殿の仰せ。二の手を門へ入れる、先手は退くな、と', 3); });
    }
    F.garrison.noAI = false;
    for (const g of [F.wallG, F.garrison]) { g.order = 'hold'; g.aggro = 16; g.seekRange = 20; g.interiorHold = true; }
    // 門の射手は持ち場で撃ち、奥の槍・侍は侵入した寄せ手へ打って出る。
    // 全員を持ち場に留めると、先着した味方だけと戦って本人の前が空く。
    F.garrison.order = 'attack';
    // 門の内の弓鉄砲は持ち場から動かずに一斉に射つ（雨のように）。夜明け前でも門の内は篝火の明かりで当たる
    F.inner.noAI = false; F.inner.order = 'hold'; F.inner.aggro = 40; F.inner.seekRange = 40; F.inner.interiorHold = true;
    rt.after(0.6, () => { if (F.step === 3) rt.say('明石全延', '入ってきたぞ。射て、射て！', 2.4); });
    miseba(rt, 9, 3, '明石勢の反撃', '狭い砦の内で、弓と鉄砲が雨のように射かける');   // 見せ場：鉄砲の斉射（砦の内）
    for (const g of F.allies) g.dmgMult = 0.4;   // 逃げ場の無い砦の内の守兵は死に物狂い（③が一息で済まない）
    F.s3 = [F.garrison, F.wallG, F.inner]; F.gN = sum(F.s3);
    // 12/05 16:15 UTC クラウド 木津川口（徳川編）の持ち主（act bot --mobile POSLOG 1554：③に入って四十〜八十秒、ピンが出ず本人が破れた大手門の南 (1,10) に立ち続け、③の討ち取り0）：
    //   ピンの組（明石の守兵）に名のある『明石の侍大将』がいて、名が知れるまで印を伏せていた（battle_intel.js concealed）。門が破れて乗り込む時には目の前の将なので、名を知れた物にする
    revealName(rt, '明石の侍大将');
    rt.marker('k08', () => insideCanHold(F, rt.t) ? INSIDE : insideTarget(F, rt.player.u.pos)?.pos || INSIDE, '明石の守兵', { red: true, group: F.garrison });
    rt.say(SHISHA, '殿の仰せ。門が開いた、内へ攻め入れ、と', 3.2);
    // 搦手がまだ合流中でも届く下知。到着していない隊を「着いた」と知らせない。
    rt.after(3.6, () => { if (F.step === 3) rt.say(SHISHA, '浅野殿より。東から挟み込め、との下知でござる', 3); });
    rt.after(7.4, () => { if (F.step === 3) rt.say(SHISHA, '池田の手より。西の柵が開いた、乗り込め、との由', 3); });
  },
  // ④ 砦の北の口で明石全延の組を追い払う
  stage4(rt) {
    const F = rt.flags;
    F.step = 4; F.tS = rt.t; F.k4 = rt.stats?.kills || 0;
    rt.award((t) => t.side.push('砦の内の明石の守兵を討った'), '砦の守兵を討った');
    rt.unmark('k08');
    // 砦の内を払った後の一息で傷を縛る（共通の段の合間の手当てと同じ。11/9 見回り 徳川D：③の傷を負ったまま④の北の口で侍に囲まれ倒れた）
    rt.player.treatWounds?.(0.5);
    // 11/18 クラウド持ち主（act bot 331秒の倒れ）：③で残った門の内の弓鉄砲が、二十六歩後ろの持ち場から北の口の本人の背を射続けた（傷38）。④では持ち場の十八歩内を狙い、矢玉は二割半（大手門の守りの一割と同じく、③の残りは浅く）
    if (alive(F.inner)) { F.inner.seekRange = 18; F.inner.aggro = 18; }
    { const u = rt.player.u; if (u.alive) u.hp = Math.max(u.hp, u.maxHp * 0.7); }   // 11/18 クラウド K358：共通の手当ては一割五分まで。③の傷を負ったまま④の北の口の鉄砲と遠くの備に削られて倒れた（act bot 264・235秒）。砦の内を払った一息で七割まで持ち直す
    // 12/05 06:20 UTC クラウド持ち主（act bot の記録「名のある将 本人0/味方0/他0」・描かずの足跡：③で本人と斬り結んだ明石の侍大将（命456→191）が、
    //   ④で守兵と共に逃げ、北の口から百五十m 先へ抜けて消えていた＝誰も討てない）。侍大将は退かず北の口の守兵に加わり、退き口を守って本人と斬り結ぶ（人数・強さは同じ）
    { const tai = F.garrison?.units.find((u) => u.k08taisho && u.alive && !u.gone);
      if (tai && alive(F.w3)) { F.garrison.units = F.garrison.units.filter((u) => u !== tai); tai.group = F.w3; F.w3.units.push(tai); F.w3.initial = Math.max(F.w3.initial || 0, F.w3.units.length); tai.fleeing = false; tai.moveTo = null; tai.target = null; } }
    // 12/20 06:30 UTC 同じ持ち主（関所 ④の斬 1〜8。描かずの一秒ごとの写し：④の始めに奥の新手十一人が砦の西 (-45,-41) から北の口を抜けて
    //   百m 先へ逃げ去り、北の口に残る敵は守兵と全延の組の十余人だけ。先手二十二人は大手門の南 (10,14) で口に詰まり④の四十五秒を門の外で過ごした）：
    //   奥の新手は逃げず北の口の守兵に加わって退き口を守る（史実も守兵は北の口から博労淵へ退いた・数・強さは同じ）。
    //   先手は大手門の中を通る道を渡し、一列で口を抜けて北の口の脇へ寄せる（?k1220kzo=0 で前）
    const okuJoin = KZ1220O && alive(F.oku) && alive(F.w3);
    if (okuJoin) {
      for (const u of F.oku.units) if (u.alive && !u.gone && !u.fleeing) { u.group = F.w3; F.w3.units.push(u); u.moveTo = null; u.target = null; }
      F.oku.units = F.oku.units.filter((u) => u.group === F.oku);
      F.w3.initial = Math.max(F.w3.initial || 0, F.w3.units.length);
    }
    for (const g of [F.front, F.w1, ...F.s3, ...(okuJoin ? [] : [F.oku])]) flee(g);
    // 北の口の扉を内から開けて守兵が打って出る（それまで北の口は閉じている）
    if (F.ngate) { F.ngate.hp = 0; F.ngate.alive = false; F.ngate.opened = true; F.ngateMesh.userData.open?.(); }
    for (const g of F.towers.slice(0, 2)) flee(g);   // 南の櫓の兵は降りて逃げる
    rt.obj('main', '砦の北の口で明石全延の組を追い払う', 'main');
    F.w3.noAI = false; F.zen.noAI = false;
    // 全延の組も北の口の守兵と共に打って出る（目標に書いた敵は必ず来て戦う。九2）。全延は馬上で指図し、討てない
    for (const u of [...F.w3.units, ...F.zen.units]) u.noTarget = !!u.invuln;
    for (const u of [...F.w3.units, ...F.zen.units]) if (u.keep === 'k08') u.keep = false;   // 1/2 16:20 上の k08Hold の keep を④で外す
    for (const g of [F.w3, F.zen]) { g.order = 'attack'; g.aggro = 18; g.seekRange = 30; }
    F.zen.anchor.x = 2; F.zen.anchor.z = WALL_N + 22;   // 全延は北の口から砦の内へ押し出して指図する
    F.s4 = [F.w3, F.zen]; F.nN = northLeft(F);   // 北の櫓の上の兵は数えない（⑤で降りて逃げる）
    hold(F.saki, NGATE.x + 3, NGATE.z + 10); F.saki.aggro = 24;
    if (KZ1220O && alive(F.saki) && F.saki.center().z > GATE.z - 4) {   // 門の外・口の中なら、口を一列で抜ける道を渡す（上の 06:30）
      F.saki.order = 'path'; F.saki.path = [[GATE.x, GATE.z + 8], [GATE.x, GATE.z - 8], [NGATE.x + 3, NGATE.z + 10]]; F.saki.pathIdx = 0;
      F.saki.onArrive = (g) => { if (F.step === 4) { g.order = 'attack'; g.aggro = 24; g.seekRange = 30; } };
    }
    for (const g of F.allies) g.dmgMult = 0.3;   // 退き口を守る全延の組は死に物狂い（④が一息で済まない。11/6 描いた通しで 0.45 では三十七秒で済み、戦が三分で終わった）
    holdInside(F.asano, NGATE.x + 12, NGATE.z + 10); F.asano.aggro = 22;
    holdInside(F.ikeda, NGATE.x - 10, NGATE.z + 10); F.ikeda.aggro = 22;
    holdInside(F.saki2, NGATE.x - 3, NGATE.z + 14); if (F.saki2) F.saki2.aggro = 22;
    rt.marker('k08', () => northReturn(rt) ? NORTH_AT : northTarget(F, rt.player.u.pos)?.pos || NORTH_AT, '明石全延の組', { red: true, group: F.zen });
    rt.say('明石全延', '北の口を固めよ！　退き口を守れ', 3.2);
    // 午前三時に出て、砦の内を払う頃に夜が白む（十一月十九日は今の十二月。明け六つ）。勝つ時は朝の光
    rt.world.setTime('morning');
    if (F.osakaFar) F.osakaFar.group.visible = true;
    rt.after(7, () => { if (F.step === 4) rt.say(SHISHA, '夜が白んで参った。浅野殿との約束、明け六つの刻でござる', 3.2); });
    engun.start(rt, { NGATE, GATE });   // 城からの加勢・一時押される・浅野の後備（k08/engun.js）
  },
  // ⑤ 北の口に卍の幟を立てる（守兵は博労淵へ退く）
  stage5(rt) {
    const F = rt.flags;
    F.step = 5; F.tS = rt.t;
    rt.award((t) => t.side.push('北の口の守兵を追い払った'), '北の口の守兵を追い払った');
    rt.unmark('k08');
    // 北の口の二つの櫓の鉄砲と弓は、幟が立つまで撃ち続ける（退く守兵の殿。幟の所へ寄るのに撃たれる。勝てば皆逃げる）
    // 12/23 19:40 UTC（下の KZ1223S）：砦の外の備に殿の候補（八人以上・北の口の六十m 内）が無い時は、先に退く前の残る組（全延と櫓の上を除く・五人以上）の一番大きいものを殿の控えに取っておく
    F._kzS = null;
    if (KZ1219D && KZ1223S && !rt.army.groups.some((g) => g.team === 1 && !g.routed && g.count >= 8 && OUTER_BLK.test(g.name || '') && (() => { const c = g.center(); return c && Math.hypot(c.x - NGATE.x, c.z - NGATE.z) < 60; })())) {
      let bn = 4;
      for (const g of rt.army.groups) { if (g.team !== 1 || g.routed || g === F.zen || g.count <= bn || F.towers.includes(g) || g.units.some((u) => u.perch || u.invuln)) continue; const c = g.center(); if (c && Math.hypot(c.x - NGATE.x, c.z - NGATE.z) < 60) { bn = g.count; F._kzS = g; } }
    }
    // KZ1231SHI8：退く前に、北の口の六十m 内に残る小さな組（櫓の上・無敵を除く）を数えておく（殿が立たなければ一つの殿に合わせる）
    const L8 = KZ1231SHI8 ? rt.army.groups.filter((g) => { if (g.team !== 1 || g.routed || !(g.count > 0) || F.towers.includes(g) || g.units.some((u) => u.perch || u.invuln)) return false; const c = g.center(); return c && Math.hypot(c.x - NGATE.x, c.z - NGATE.z) < 60; }) : [];
    const L8ok = L8.reduce((n, g) => n + g.count, 0) >= 4;
    for (const g of [...F.s4, ...F.towers.slice(0, 2), F.zen]) if (g !== F._kzS && !(L8ok && L8.includes(g))) flee(g);
    if (!(L8ok && L8.includes(F.engun))) engun.fleeAll(rt);
    // 11/18 クラウド持ち主（act bot：⑤に命二割半で入り、竹束の陰で百秒休み、北の口で退き遅れの侍の一撃を受け幟まで百六十秒）：
    //   全延が退きを下知したら、櫓の上の殿を除く砦の残兵も皆博労淵へ退く。幟の段は④と同じく一息で傷を縛ってから（命七割まで）
    // 12/19 22:30 UTC クラウド 木津川口（徳川編）の持ち主（天王寺の関所 T=300：⑤の九十秒は百m 内の敵64人のうち逃げる背が大半で斬り合い3＝点62✕。
    //   本人の二十m 内を『砦の外の備 西』二十余りが背を向けて流れるだけ）：退き口には殿が要る。北の口の六十m 内の砦の外の備のうち大きい一つ（八人以上）は
    //   すぐ退かず、四十五秒（四人を切ればそこで）北の口の外で味方を食い止めてから博労淵へ退く（本人の低い時は狙わない形は③④と同じ・数・強さは同じ・?k1219kzd=0 で前）
    if (KZ1219D) {
      let best = null, bd = 60;
      for (const g of rt.army.groups) { if (g.team !== 1 || g.routed || g.count < 8 || !OUTER_BLK.test(g.name || '')) continue; const c = g.center(); const d = c ? Math.hypot(c.x - NGATE.x, c.z - NGATE.z) : 99; if (d < bd) { bd = d; best = g; } }
      // 12/23 19:40 UTC クラウド 木津川口（徳川編）の一時間の持ち主（台帳 07:45 の未・天王寺の関所 T=300 描かず 今の main：⑤（209〜301秒）百m 内の敵22で斬り合い0）：
      //   砦の外の備が④までに崩れて上の殿に選べる組が無い本では、北の口の六十m 内に残る組（守兵・全延の組を含む・五人以上・櫓の上を除く）の一番大きいものを殿に残す
      //   （四十五秒・四人を切ればそこで退く形は同じ・数・強さは同じ・?k1223kzs=0 で前。07:45 の枝 claude/k08-kizu-1223 の守兵だけの形を広げた）
      if (!best && KZ1223S) best = F._kzS;
      if (best) { F.shingari = best; F.shingariUntil = rt.t + 45; best.noRout = true; best.noEngage = false; best.order = 'attack'; best.focus = null; }
    }
    F.k5 = rt.stats?.kills || 0; F.shingariG = null;
    if (KZ1231SHI8 && (L8ok || F.shingari)) {
      const L = F.shingari ? [F.shingari] : L8; F.shingari = null;   // 殿が立った時も同じ帳で数える（本人の討2・二人を切る・四十五秒）
      { F.shingariG = L; F.shingariUntil = rt.t + 45; for (const g of L) { g.noRout = true; g.noEngage = false; g.order = 'attack'; g.focus = null; g.morale = Math.max(g.morale || 0, 60); for (const u of g.units) if (u.alive) u.fleeing = false; } }
    }
    for (const g of rt.army.groups) if (g.team === 1 && !g.routed && g.count > 0 && g !== F.shingari && !F.shingariG?.includes(g) && !F.towers.includes(g) && !g.units.some((u) => u.perch)) flee(g);
    { const u = rt.player.u; if (u.alive) { rt.player.treatWounds?.(0.5); u.hp = Math.max(u.hp, u.maxHp * 0.7); } }
    rt.say('明石全延', 'もはや持たぬ。博労淵へ引け', 3);
    miseba(rt, 3.4, 5, '明石の守兵、退く', '北の口を捨て、博労淵の砦へ落ちてゆく');   // 見せ場：退き口
    rt.obj('main', '砦の北の口に卍の幟を立てる', 'main');
    F.flagAt = { x: NGATE.x, z: NGATE.z + 3 };
    rt.marker('k08', F.flagAt, '北の口', { h: 3 });
    // K358（11/17 iMac n-look-face）：櫓の殿が幟の立つまで撃ち続け、手負いで竹束の陰へ下がると立てられないまま撃たれ続けた
    //   （act bot 421秒に⑤→511秒に櫓の鉄砲で倒れた）。撃たれながら寄る緊張は残し、二十五秒で櫓の殿も博労淵へ退く
    rt.after(25, () => {
      if (rt.over || F.ending || F.step !== 5) return;
      for (const g of F.towers.slice(2)) flee(g);
      rt.say('組頭', '櫓の鉄砲も引いたぞ。今じゃ、北の口へ幟を！', 3);
    });
    // 11/19 06:55 クラウド持ち主（act bot POSLOG：⑤で本人が幟の十歩手前 (7,-47) に寄られて動けず（周りの味方4〜6人）百七十秒。
    //   先手が幟の真上 (0,-53) に固まり、南から来る本人の行く手をふさいでいた）→先手は幟の西の脇で北の口を固める
    hold(F.saki, F.flagAt.x - 9, F.flagAt.z + 4);
    // 押し返しを終えた後備は、④の到着判定が終わる⑤で行軍の指示を残さない。
    if (alive(F.asano2) && F.asano2.order === 'path' && F.engunPushedBack) {
      F.asano2.order = 'attack'; F.asano2.onArrive = null;
    }
    // 別手がまだ東を回っている時も、北の塀へ直進させない。
    // （44,-30）から持ち場へ寄せると、切れ目の無い（24,-54）の塀に当たる。
    if (alive(F.east)) {
      const c = F.east.center();
      hold(F.east, c.x, c.z);
      F.east.order = 'path'; F.east.path = eastRearPath(c);
      F.east.path[F.east.path.length - 1] = [14, -66]; F.east.pathIdx = 0;
      F.east.onArrive = (g) => { g.order = 'hold'; };
    }
  },

  // 丸太の組は斬り合わない。二列に並んで先手の後ろを歩き、②で門の前に着いてから門扉を打つ（b_t04_negoro.js の carryRam と同じ形）
  carryRam(rt, dt) {
    // 先の二人が扉の 1.6m 手前に立つ所まで寄せる（丸太の真ん中が門から hajo の HIT_R 4.2m の内に入らないと打たない）
    const F = rt.flags, g = F.ramG, s = F.gate, FRONT = GATE.z + 1;
    // ①は入り江の岸の手前（先手の後ろ）まで。②で竹束の間を抜けて門へ
    const goal = F.step >= 2 ? FRONT : SHORE.z + 10;
    let off = 0, count = 0;
    // 担ぎ手の配列と持ち場の座標は毎コマ作り直さない。
    for (const u of g.units) {
      // 深手で倒れた者・退場した者を担ぎ手に戻さない。
      if (!activeSoldier(u)) continue;
      const i = count++;
      if (u.target && !u.target.isStruct) u.target = null;
      const qx = GATE.x + (i % 2 ? 0.6 : -0.6), qz = F.ramZ + 0.6 + Math.floor(i / 2) * 0.9;
      const dx = qx - u.pos.x, dz = qz - u.pos.z, d = Math.hypot(dx, dz);
      off += d;
      if (d > 0.05) { const m = Math.min(d, 2.4 * dt) / d; u.pos.x += dx * m; u.pos.z += dz * m; }
    }
    if (!count) return;
    // 皆が列に着いている間だけ前へ。すぐ前に斬りかかる敵がいる間は、味方が退けるまで待つ（十秒まで）
    const ordered = off / count < 2;
    let foe = false;
    rt.army.forNear(GATE.x, F.ramZ - 3, 5, (u) => { if (!foe && fightable(u) && !u.group?.routed && u.team === 1 && !u.isStruct && !u.perch) foe = true; });
    F.ramWait = foe ? (F.ramWait || 0) + dt : Math.max(0, (F.ramWait || 0) - dt);
    if (F.ramZ > goal && (!foe || F.ramWait > 10)) F.ramZ = Math.max(goal, F.ramZ - (ordered ? 2 : 1) * dt);
    if (F.step >= 2 && F.ramZ <= FRONT + 2.5) {
      if (g.order !== 'attack') { g.order = 'attack'; g.focus = s; g.seekRange = 1; }
      for (const u of g.units) if (activeSoldier(u)) u.target = s;   // 戦える担ぎ手だけが門扉を打つ
    } else { g.order = 'move'; g.focus = null; }
    g.anchor.x = GATE.x; g.anchor.z = F.ramZ;
  },

  // 11/22 クラウド持ち主：門が破れた後、丸太の組の八人が丸太を捨てたまま破れた門の口に立ち続け（攻めの的は倒れた門扉のまま）、
  //   味方と本人が砦へ入る口を塞いでいた（歴史好きの bot の棒立ち）。破れたら門の口から外の東の脇へ退いて控える（斬り合わない担ぎ手）
  ramAside(rt, dt) {
    const F = rt.flags, g = F.ramG;
    let left = 0, i = 0;
    for (const u of g.units) {
      if (!activeSoldier(u)) continue;
      u.target = null; u.moveTo = null;
      const qx = GATE.x + 7 + (i % 3) * 0.9, qz = GATE.z + 4 + Math.floor(i / 3) * 0.9; i++;
      const dx = qx - u.pos.x, dz = qz - u.pos.z, d = Math.hypot(dx, dz);
      if (d > 0.05) { left++; const m = Math.min(d, 2.2 * dt) / d; u.pos.x += dx * m; u.pos.z += dz * m; u.heading = Math.atan2(dx, dz); }
    }
    g.order = 'hold'; g.focus = null; g.dest = null; g.path = null;
    g.anchor.x = GATE.x + 8; g.anchor.z = GATE.z + 5;
    if (!left) F.ramAside = true;
  },

  win(rt) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    rt.objDone('main'); rt.unmark('k08');
    if (!F.planted) rt.scene.add(nobori(rt.world, F.flagAt.x + 2, F.flagAt.z, 'hachisuka', 7));   // ⑤で竿を立てた時に立て済みなら重ねない
    rt.award((t) => { t.main = true; t.special = { label: '抜け駆けで木津川口の砦を一日で奪った', pts: 20 }; }, '木津川口の砦を奪った');
    rt.banner('木津川口の戦い　勝ち', '北の口に卍の幟。大坂の外の砦が一つ落ちた');   // 見せ場：蜂須賀の卍の幟
    rt.player.u.invuln = true;
    // 12/05 20:05 UTC クラウド 木津川口（徳川編）の持ち主（物差し⑥・描く act bot --mobile 1948「勝ち負けが決まった所」）：終わりの画が西の木津川の水面と岸だけで、
    //   締めの台詞「大坂の城は、あの奥ぞ」の城（東北東）も、城を囲む徳川方の陣（k08/iriguchi.js）も一つも映らなかった。
    //   鳶ヶ巣と同じく、終わりの一度だけ本人と目を城と囲む陣の間（東北東）へ向ける。字は足さない
    { const p = rt.player?.u?.pos; if (p && rt.player.u.alive !== false) { rt.player.yaw = rt.player.u.heading = Math.atan2(110 - p.x, -140 - p.z); rt.player.camYawOff = 0; } }
    for (const g of rt.army.groups) if (g.team === 1) flee(g);
    rt.say(SHISHA, '殿の仰せ。木津川口は落ちた。海から城への舟の道はこれで絶えた、と', 3.8);
    rt.after(4.4, () => rt.say('浅野の使番', '長晟様の仰せ。一番乗りは蜂須賀殿の手か。抜け駆けの申し開きは、大御所様の御前でなされよ、と', 4.2));
    rt.after(9, () => rt.say(SHISHA, 'しかと。殿は覚悟の上。次は博労淵の砦と仰せでござる', 3.4));
    rt.finish({ scriptedEnd: true }, iriguchi.ending(rt, { shisha: SHISHA }));   // 締め：これはまだ入口（k08/iriguchi.js）
  },
  lose(rt, why) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    rt.objFail('main'); rt.tracker.main = false; rt.unmark('k08');
    rt.player.u.invuln = true;
    rt.finish({ scriptedEnd: true, failureReason: why }, 7);
  },

  onStructDestroyed(rt, s) {
    if (s === rt.flags.gate) { sfx('wood', 0.8); rt.bark('大手門が破れた'); }
  },
  // 12/12 クラウド 木津川口（徳川編）の持ち主（kaito 12/06「任務は本人がやらないと進まない」・act bot 0347：①〜③の本人の討ち取り0のまま段が進んだ）：段ごとに本人の討ち取りを数える
  onKill(rt, v, k) { const F = rt.flags; if (v.team === 1) { F.ek++; if (k && k === rt.player?.u) (F.pkS ||= {})[F.step] = (F.pkS[F.step] || 0) + 1; } else F.ak++; },

  update(rt, dt) {
    const F = rt.flags;
    if (F.ending) return;
    // 共通の総大将への登録は全延の noTarget を解く。控えの間と討てない全延本人は
    // この戦の段に従わせ、③で一方的に斬りかかる・護衛が先に打って出るのを防ぐ。
    if (F.zen) for (const u of F.zen.units) if (F.step < 4 || u.invuln) u.noTarget = true;
    // 11/18 18:05 クラウド持ち主（act bot 406秒：至鎮の旗本十人が行き先の無い move のまま本陣の一点に重なった）：
    //   旗本は陣幕の前を固めて動かない。move に替えられたら持ち場で構え直す（兵は足さず消さない）
    if (F.lord && F.lord.order !== 'hold') { F.lord.order = 'hold'; F.lord.dest = null; F.lord.onArrive = null; F.lord.focus = null; F.lord.anchor = { x: HONJIN.x, z: HONJIN.z - 6 }; }
    if (rt.army.units.length > (F._k08UL || 0)) F._ikCapT = 0;
    F._k08UL = rt.army.units.length;
    // 12/24 14:05 UTC クラウド 木津川口（徳川編）の一時間の持ち主（act bot --mobile 1035 の 479秒・1346 の 681秒「号令『突撃』を出したが組の多くが戦列を離れている」
    //   ＝本人の組の四人が routed のまま、敵まで二百m 余りでも逃げ続けた）：共通の立て直し（army_groups.js rallySquad）は得物を捨てた者を集めないので、
    //   崩れて十二秒たち二十五m 内に敵のいない組の、深手でない逃げ手は脇差を抜く（越前の名簿持ちと同じ手）。集めるのは共通の rallySquad のまま。?k1224kzr=0 で前
    kzSquadTick(rt, dt);
    // 11/28 20:55 UTC クラウド 木津川口（徳川編）の持ち主（K564）：mem_budget --mobile 480秒 描かずで本物の兵の山 315（上限250越え・記憶の多い携帯は予算が無く外しが回らなかった）→ 杭瀬川と同じく上限を渡す。始めの話の間（step 0）の山 313 も外せるよう、段の始まりを待たずに回す
    ikkoMemCap(rt, dt, realCapOf(rt.def));
    // 11/28 21:50 UTC クラウド 木津川口（徳川編）の持ち主（K564）：上の後も _k08_memcount（--mobile 描かず）で 5〜35秒が 262〜265（上限250越え）。
    //   始めは百m 外の組が四人の櫓・舟手だけで外せない → 携帯で越える間だけ、道の始めの行軍の列（飾りの味方・狙われず斬り合わない）の
    //   カメラから遠い足軽から外す（八人は残す。名・侍・旗は残す。列は四十五秒より後に列ごと外れる）
    if (isTouch && F.marchG && !F._mgOff && !(F._k08MgCapT > rt.t)) {
      F._k08MgCapT = rt.t + 1;
      const cap = realCapOf(rt.def);
      if (Number.isFinite(cap) && rt.camera) {
        let over = -cap; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') over++;
        if (over > 0) {
          const cp = rt.camera.position, us = (F.marchG.units || []).filter((u) => u.alive && !u.gone);
          const cutU = us.filter((u) => !u.name && !u.banner && !u.isStandard && !u.stdHeld && u.type === 'ashigaru')
            .sort((a, b) => Math.hypot(b.pos.x - cp.x, b.pos.z - cp.z) - Math.hypot(a.pos.x - cp.x, a.pos.z - cp.z));
          for (let k = 0; k < cutU.length && over > 0 && us.length - k > 8; k++) { if (kzSeen(rt, cutU[k])) continue; try { rt.army.despawn(cutU[k]); over--; } catch (e) { /* そのまま */ } }
        }
      }
    }
    if (!F.step) return;
    // 11/28 K673④（kaito 評価の紙「負けが本人が倒れるだけ。この戦の負けを一つ足す」）：抜け駆けの一番乗りの争い。
    //   ①から十一分で使番が浅野勢の迫りを知らせ、十四分を過ぎても北の口を取れなければ浅野勢に一番乗りを奪われて負け（act bot の達成は 480〜610秒）
    if (F.t1 != null && F.step < 5) {
      const el = rt.t - F.t1;
      if (el > 660 && !F.asanoWarn) { F.asanoWarn = true; rt.say(SHISHA, '殿の仰せ。浅野勢が北の口へ迫る。一番乗りを渡すな、と', 3.6); }
      kokugen(rt, 840 - el);   // 刻限の赤い線（kokugen.js）
      if (el > 840) { this.lose(rt, '浅野勢に木津川口の一番乗りを奪われた'); return; }
    }
    const P = rt.player.u.pos;
    // 11/22 クラウド 木津川口（徳川編）の持ち主（K564）：mem=4 の描かずの数え（_k08_memcount.mjs）で 30〜240秒 210〜301（予算205）。見えない遠い持ち場の名の無い徒を外す
    // 11/22 14:45 同（mem=3・予算180 で始めと②の入りに一〜二割越える間＝三秒刻みの合間に新しい組が出る）：兵の並びが増えたらその場で外しを回す
    // 11/28 12:55 UTC クラウド 木津川口（徳川編）の持ち主（K564・関所 p95 47ms・生きた兵の山 302）：道の始めの行軍の列（飾りの味方十八人・march_open.js・
    //   狙われず斬り合わない）が③〜⑤の間ずっと本人の百m より後ろに立ち続けていた → 鳶ヶ巣・天王寺と同じ手：45秒より後、列の誰もが本人の七十m の外なら列ごと外す
    { const mg = F.marchG;
      if (mg && !F._mgOff && rt.t > 45 && rt.player.u.alive && (F._mgT = (F._mgT || 0) - dt) <= 0) {
        F._mgT = 1;
        const us = (mg.units || []).filter((u) => u.alive && !u.gone);
        if (!us.length) F._mgOff = true;
        else if (!us.some((u) => Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 70)) { let left = 0; for (const u of us) { if (kzSeen(rt, u)) { left++; continue; } try { rt.army.despawn(u); } catch (e) { /* そのまま */ } } if (!left) F._mgOff = true; }
      }
    }
    // 11/18 20:20 クラウド持ち主（act bot の飛びの見張り：博労淵へ退いた豊臣の兵が退路の果て (0,-164) を越えて戦場の端 z -175 に当たり、
    //   端に沿って東へ一息に四〜六歩ずつ滑っていた・終わり際の「6m 飛ぶ」）：退路の果てを越えた者は博労淵へ抜けた（本人から百歩超・見えない）として退場させる
    if (F.step >= 3 && !(F.k08OutT > rt.t)) {
      F.k08OutT = rt.t + 1;
      for (const u of rt.army.units) if (u.alive && !u.gone && u.team === 1 && u.fleeing && !u.name && !u.invuln && u.pos.z < kwz(-160) && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 90 && !kzSeen(rt, u)) rt.army.despawn(u);
    }
    // 11/18 21:45 クラウド持ち主（描かずの見張り：遠い作り（qualityAbstract）の組が一点に重なる＝316秒 北の口の明石の新手・66秒 門の前の鉄砲組 (-6,-10)）：
    //   間引かれて止まった兵が同じ組の者と一歩より近ければ、互いに逆へ半歩ずつ寄せて離す（天王寺・岡山の新手と同じ考え。人は足さず瞬間移動もしない）
    if (!(F.k08SepT > rt.t)) {
      F.k08SepT = rt.t + 0.5;
      // 12/12 クラウド 木津川口（徳川編）の持ち主（重さ・perf_1211）：全兵の総当たり（二百五十人で三万対を半秒ごと・一コマに固まる）を、
      //   同じ組の者どうしだけの比べに替えた（組の外は元から比べていない・離し方と並びの番号は同じ）
      const byG = F._k08SepM || (F._k08SepM = new Map()); for (const l of byG.values()) l.length = 0;
      let vi = 0;
      for (const v of rt.army.units) {
        if (!(v.alive && !v.gone && !v.fleeing && !v.atk && !v.isStruct && (v.qualityAbstract || v.farSim && Math.hypot(v.vel?.x || 0, v.vel?.z || 0) < 0.3))) continue;
        let l = byG.get(v.group); if (!l) byG.set(v.group, l = []); l.push(v, vi++);
      }
      for (const [g, l] of byG) { if (!l.length) { byG.delete(g); continue; } for (let p = 0; p < l.length; p += 2) for (let q = p + 2; q < l.length; q += 2) {
        const a = l[p], b = l[q], i = l[p + 1], j = l[q + 1];
        let dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz); if (d >= 1) continue;
        let k;
        if (d < 0.05) { const ang = ((i + j) * 2.399) % 6.283; dx = Math.cos(ang); dz = Math.sin(ang); k = 0.45; }
        else k = Math.min(0.45, (1.1 - d) / 2) / d;
        for (const [u, s] of [[a, -1], [b, 1]]) {
          const nx = u.pos.x + dx * k * s, nz = u.pos.z + dz * k * s;
          if (rt.world.walkable && rt.world.walkable(nx, nz) === false) continue;
          if (rt.army.wallBetween && rt.army.wallBetween(u.pos, -1, { x: nx, z: nz })) continue;
          u.pos.x = nx; u.pos.z = nz; if (rt.world.heightAt) u.pos.y = rt.world.heightAt(nx, nz);
        }
      } }
    }
    // 11/18 22:45 クラウド持ち主（act bot 221秒：明石の新手五人が北の塀の外 (9,-59) に押し付けられ、一点に重なって止まる）：
    //   砦の内の敵へ真っ直ぐ寄り、北の板塀（③は北の口も閉じている）に当たって止まっていた。塀の外の際に六秒いれば、東西の切れ目から砦の内へ回す（数・強さは同じ）
    if (F.step >= 3 && F.step <= 5 && !(F.k08WallT > rt.t)) {
      F.k08WallT = rt.t + 1;
      const c = F._wallC || (F._wallC = { x: 0, z: 0 });
      for (const g of rt.army.groups) {
        if (g.team !== 1 || g.routed || g.count < 3 || g.focus || !(g._far || g.name === '明石の新手' || g.name === '城からの加勢') || g.order === 'path' || g._k08In > rt.t) continue;
        g.center(c);
        const atWall = c.z < WALL_N && c.z > WALL_N - 6 && Math.abs(c.x) < WALL_X && (F.step === 3 || Math.abs(c.x) > 4);
        if (!atWall) { g._k08Wt = 0; continue; }
        if ((g._k08Wt = (g._k08Wt || 0) + 1) < 6) continue;
        g._k08Wt = 0; g._k08In = rt.t + 40;
        // 11/18 23:10（act bot 331秒：城からの加勢十二人が北の口の東 (14,-58) の塀に詰まる）：④からは開いた北の口をくぐらせる
        if (F.step >= 4) { g.anchor.x = c.x; g.anchor.z = c.z; g.order = 'path'; g.path = [[c.x, WALL_N - 6], [NGATE.x, WALL_N - 6], [NGATE.x, WALL_N + 8]]; g.pathIdx = 0; }
        else holdInside(g, Math.max(-16, Math.min(16, c.x)), WALL_N + 14);
        g.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; q.aggro = 14; q.seekRange = 20; };
      }
    }
    // 味方が先に敵を払っても、本人が目標の場所へ進むまでは達成にしない。
    // 一度加わった後は、傷の手当てで下がっても参加を取り消さない。
    // 入り江は z=50 の両側八歩。距離だけでは水中（z=54 近く）でも達成したため、北岸へ上がった事も確かめる。
    // 11/19 08:25 クラウド持ち主（act bot POSLOG 36〜48秒：本人が (5,41) で岸の鉄砲組の五歩手前に着いても、上がった線 z40 の外で槍が付かず「着いても六秒なにも起きない」）：線を二歩広げる
    if (F.step === 1 && P.z <= SHORE.z + 12 && near(P, SHORE, 24) && !F.shoreJoined) { F.shoreJoined = true; F.shoreJoinAt = rt.t; }
    if (F.step === 1 && F.front.noRout && F.shoreJoined && rt.t - F.shoreJoinAt > 20) F.front.noRout = false;
    if (F.step === 2 && near(P, GATE, 24)) F.gateJoined = true;
    // 砦の隅から入って戦った場合も参加を記録する。中央への距離だけでは
    // 奥の手が出ず、長期戦の退き条件も立たないことがある。
    if (F.step === 3 && P.z < GATE.z && insideFort(P)) {
      if (!F.insideJoined) F.insideEntryAt = rt.t;
      F.insideJoined = true;
    }
    if (F.step === 4 && P.z < GATE.z && P.z > WALL_N && Math.abs(P.x) < WALL_X && near(P, NGATE, 24)) F.northJoined = true;
    // 11/21 クラウド k365-cloud-10（司令塔「木津の刻限」・act bot POSLOG 330〜749秒：④の四百二十秒ずっと northJoined が立たず）：
    //   全延の組・北の口の守兵は本人へ打って出て、大手門の内 (0,-10)〜(3,-29) で斬り合う。北の口の二十四歩内へは一度も寄らないので、
    //   守りを八割崩しても段が進まなかった。砦の内で北の口の組（w3・全延）と斬り合えば加わった事にする（敵の数・強さ・崩す割合は変えない）
    if (F.step === 4 && !F.northJoined && P.z < GATE.z && Math.abs(P.x) < WALL_X) {
      const me = rt.player.u;
      if ((me.atk || me.swing) && [F.w3, F.zen].some((g) => g?.units.some((v) => v.alive && !v.gone && near(v.pos, P, 6)))) F.northJoined = true;
    }
    huntPlayer(rt, F, dt);
    // 11/18 02:55 クラウド持ち主（act bot 393秒：④で命三割のまま退く間に全延の組・奥の新手・北の口の守兵の侍に背から囲まれ倒れた）：
    //   ③④で命が半分を切って囲まれたら、本人を狙う敵のうち近い二人（命三割半を切ったら一人）だけ残し、ほかは八歩内の味方と組ませる（高遠・岩石城と同じ。傷の倍率と敵の数は変えない）
    if ((F.step === 3 || F.step === 4) && (F.mobT = (F.mobT || 0) - dt) <= 0) { F.mobT = 0.5; thinMob(rt); perchSpare(rt); if (F.step === 3) spreadVolley(rt); }
    // 11/18 クラウドツ五：④で命が二割まで削られたまま北の口の囲みに三十秒立ち、足軽の突きで倒れた（act bot 4回中2回・命が二割の床で止まる）。
    //   ④で命が三割を切ったら、三秒ごとに命の三分を縛り直す（味方の手当て。倒れる事は残すが、床で動けず削られ続けるのを止める）
    // 11/18 cloud-06（見回りの act bot：④で命が三割台のまま共通の退く頭（survive）が四分〜十分退き続け、本人の討ち取り0・④が646秒）：
    //   ④の間は、命が三割より上なら共通の退く頭を外し、この戦の頭（北の口へ・近い敵を受けて突く）に任せる（試し役の頭だけ。重さは変えない）
    // 11/18 23:05 クラウド持ち主（act bot POSLOG 1.5秒刻み：①で入り江の真ん中 (1,58) から、命が満ちたまま行き先が (0,62)・(15,96) へ替わり南岸へ十六歩戻った。
    //   岸の鉄砲組の火縄に向けられるたび共通の避け足（cover）が南へ下がらせ、渡り切るのが七十〜百十秒・①の討ち取り0〜1）。①は北岸へ上がるまで避け足を外す（渡る怖さは人と同じ。敵の数・強さは同じ）
    // 11/19 01:00 クラウド持ち主（POSLOG 2秒刻み：③の百四十秒、本人が一度も砦の内へ入らず大手門の外 (0〜20, 0〜10) にいた・③の討ち取り0〜1）：
    //   砦の内で一度撃たれると共通の避け足と退く頭が先に動き、門の外の竹束まで下げていた。③も命三割より上はこの戦の頭（内の守兵へ・四割半で竹束へ休む）に任せる（試し役の頭だけ）
    // 11/19 03:20 クラウド持ち主（act bot 1080秒の時切れ：⑤で命が満ちたまま大手門の内 (-3,-14) に六百秒動かず。横へずれる救いも効かない＝戦の頭まで届いていない）：
    //   ⑤も共通の避け足を外し、この戦の頭（幟へ歩く・詰まれば横へずれる）に任せる（試し役の頭だけ。撃たれながら寄る怖さは人と同じ）
    rt.def.botDefendsFort = F.step === 5 || F.step === 4 || F.step === 3 || (F.step === 1 && P.z > SHORE.z + 8)
      || (F.step === 2 && alive(F.sallyG) && F.sallyG.units.some((o) => fightable(o) && !o.fleeing && Math.hypot(o.pos.x - P.x, o.pos.z - P.z) < 8));   // 11/19 05:15：②のくぐり戸の組と斬り結ぶ間も避け足を外す（試し役の頭だけ）
    if (F.step === 4 && rt.player.u.alive && !F.ending && (F.healT4 = (F.healT4 || 0) - dt) <= 0) {
      F.healT4 = 3;
      const u = rt.player.u;
      if (u.hp < u.maxHp * 0.3) u.hp = Math.min(u.maxHp * 0.3, u.hp + u.maxHp * 0.03);
    }
    // 11/19 05:00 クラウド持ち主（act bot POSLOG 3秒刻み：③で命四割で大手門の外の竹束の陰 (-8,7) へ下がり、命四割〜六割のまま百秒立ち続けた・③が二百秒）：
    //   ③④で大手門より南の竹束の陰に立つ間は、後ろの組の者が傷を縛る（三秒ごとに命の四分、八割八分まで）。砦の内と門の前では縛らない（攻め入る怖さは同じ）
    // ②でも竹束の陰で休める。門前で傷を負って下がった後、回復できず門へ戻れないのを防ぐ。
    if ((F.step === 2 || F.step === 3 || F.step === 4) && rt.player.u.alive && !F.ending && (F.healT3 = (F.healT3 || 0) - dt) <= 0) {
      F.healT3 = 3;
      const u = rt.player.u;
      if (u.pos.z > GATE.z + 14 && u.hp < u.maxHp * 0.88) u.hp = Math.min(u.maxHp * 0.88, u.hp + u.maxHp * 0.04);   // 05:15 七割半で止めると、八割半まで休む頭が門の外に立ち続けた（中学生 bot ④時切れ二回）
      // 11/21 22:58 クラウド持ち主（act bot POSLOG：③で命二割の本人が竹束の陰 (-6,10) で縛る間、布陣の「明石全延の砦の外の備 東・西」が
      //   塀の外を回って追い、命21→32 に五十秒・③が三百秒。四本に一本は大手門の外で囲まれ倒れた）：
      //   本人が命七割未満で大手門の南にいる間は、塀の外の備は本人を狙わず近くの味方と斬り合う（④の全延の組の構えと同じ。数・強さは同じ）
    }
    // 12/26 19:10 UTC クラウド 木津川口（徳川編）の一時間の持ち主（act bot --mobile 1849 の327秒の倒れ：⑤で北の口 (7,-57) の本人が殿『薄田兼相の博労淵の備 二』に
    //   背から二十秒で命100→8→0。上の KZ1219D は「本人の低い時は狙わない形は③④と同じ」と書いたが、その形（下）は③④だけで⑤の殿に掛かっていなかった）：
    //   ⑤も殿の四十五秒の間は、殿（砦の外の備）は命五割未満の本人を狙わず近くの味方と斬り合う（殿の数・強さ・四十五秒は同じ・?k1226kzs5=0 で前）
    if ((F.step === 3 || F.step === 4 || (KZ1226S5 && F.step === 5 && F.shingari)) && rt.player.u.alive && !F.ending && (F.outT = (F.outT || 0) - dt) <= 0) {
      F.outT = 0.5;
      const u = rt.player.u;
      // 11/22 00:50 クラウド持ち主（今の main の act bot --mobile：④で命三割の本人が砦の内 (-2,-15〜-25) を退く間、「砦の北の後詰」の鉄砲が二十歩から撃ち続け357秒に倒れた）：
      //   ④は砦の内でも、命五割未満なら塀の外の備は本人を狙わない（数・強さは同じ）
      // 11/22 00:55 同（act bot --mobile：③で命二割半の本人が大手門のすぐ外 (2〜4,1〜5) へ退いても、明石の守兵と門の内の弓が門を出て一〜二歩から追い討ち258秒に倒れた）：
      //   ③④で本人が命三割半未満で大手門の外にいる間は、守兵と門の内の弓鉄砲も本人を追わず近くの味方と斬り合う（数・強さは同じ）
      // 11/22 03:25 クラウド持ち主（act bot POSLOG：③で命六割半の本人が竹束の陰 (-8,7) で縛る間に十二秒で命64→34、休みが八十秒続き③が百六十秒）：
      //   竹束の陰（大手門の十四歩南より外）で命七割未満の間も、守兵・門の内の弓鉄砲・奥の新手は本人を追わない（数・強さは同じ）
      // 11/22 10:50 クラウド持ち主（reki bot --mobile：③で命二割の本人が砦の内 (7,-30)→(12,-13) を大手門へ退く間、門の内の鉄砲が一歩から撃ち163秒に倒れた）：
      //   命二割半未満で大手門の十二歩内まで退いた間も、守兵・門の内の弓鉄砲・奥の新手は本人を追わない（数・強さは同じ）
      const outLow = (u.pos.z > GATE.z - 12 && u.hp < u.maxHp * 0.25) || u.pos.z > GATE.z && (u.hp < u.maxHp * 0.35 || (u.pos.z > GATE.z + 14 && u.hp < u.maxHp * 0.7));
      // 11/22 02:55 クラウド持ち主（act bot --mobile 3本に1本：④で命三割の本人が大手門の内 (7,-9〜-12) へ退く間、城からの加勢の足軽が背から二太刀（命30→5→0）552秒に倒れた）：
      //   ④で命三割半未満の間は、城からの加勢も本人を追わず近くの味方と斬り合う（全延の組・北の口の守兵は今まで通り。数・強さは同じ）
      const low4 = F.step === 4 && u.hp < u.maxHp * 0.35;
      // 11/22 04:15 同（act bot --mobile 3本に1本：③で砦の内の東の塀の際 (22,-26) にいた命九割の本人へ「砦の北の後詰」の足軽が二太刀（命90→44）、
      //   退く間に「明石全延の砦の外の備 東」に背を斬られ163秒に倒れた）：③も④と同じく、砦の内でも命五割未満なら塀の外の備は本人を狙わない（数・強さは同じ）
      if (((u.pos.z > GATE.z - 2 && u.hp < u.maxHp * 0.7) || u.hp < u.maxHp * 0.5 || outLow)) for (const o of rt.army.units) {
        if (!o.alive || o.team === u.team || o.target !== u || o.perch) continue;
        if (!OUTER_BLK.test(o.group?.name || '') && !(outLow && (o.group === F.garrison || o.group === F.inner || o.group === F.oku)) && !(low4 && o.group === F.engun)) continue;
        let mate = null, md = 15;
        for (const a of rt.army.units) {
          if (!a.alive || a.team !== u.team || a === u || a.isStruct || a.fleeing || a.woundOut || a.civ) continue;
          const d = Math.hypot(a.pos.x - o.pos.x, a.pos.z - o.pos.z);
          if (d < md && !rt.army.wallBetween(o.pos, -1, a.pos)) { md = d; mate = a; }
        }
        o.target = mate; o.atk = null; o.aiT = Math.max(o.aiT || 0, mate ? 1.5 : 0.5);
        // 12/26 20:40 UTC クラウド 木津川口（徳川編）の一時間の持ち主（act bot --mobile 2022 の257秒の倒れ・KZ1226S5 入りの main：⑤で北の口 (8,-57) の本人が
        //   殿『薄田兼相の博労淵の備 二』の足軽に命56→28→7→0 と十秒斬られた。北の口の外は味方が薄く、十五m 内に相手の味方が居ないと target を外しても
        //   半秒で考え直して本人へ戻っていた）：⑤の殿で相手の味方が居ない者は、本人から三歩退いて二秒半構え直す（殿の数・強さ・四十五秒は同じ・?k1226kzs6=0 で前）
        if (KZ1226S6 && !mate && F.step === 5) {
          const dx = o.pos.x - u.pos.x, dz = o.pos.z - u.pos.z, dl = Math.hypot(dx, dz) || 1, x = o.pos.x + dx / dl * 3, z = o.pos.z + dz / dl * 3;
          if (!rt.world.walkable || rt.world.walkable(x, z, o.pos.y)) o.moveTo = { x, z };
          o.aiT = 2.5;
        }
      }
    }
    // 11/28 10:10 クラウド 木津川口（徳川編）の持ち主（act bot --mobile 12本に1本：④の始め 273〜281秒に命十割の本人が城からの加勢の侍・足軽に四方から五秒で六太刀、倒れた）：
    //   ④で本人の三歩半内から本人を狙う城からの加勢は三人まで。四人目からは近くの味方と斬り合う（数・強さは同じ。三人の囲みは残す）
    if (F.step === 4 && rt.player.u.alive && !F.ending && F.engun && (F.ringT = (F.ringT || 0) - dt) <= 0) {
      F.ringT = 0.5;
      const u = rt.player.u, ring = [];
      for (const o of rt.army.units) if (o.alive && o.team !== u.team && o.target === u && o.group === F.engun && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 3.5) ring.push(o);
      if (ring.length > 3) {
        ring.sort((a, b) => Math.hypot(a.pos.x - u.pos.x, a.pos.z - u.pos.z) - Math.hypot(b.pos.x - u.pos.x, b.pos.z - u.pos.z));
        for (const o of ring.slice(3)) {
          let mate = null, md = 15;
          for (const a of rt.army.units) {
            if (!a.alive || a.team !== u.team || a === u || a.isStruct || a.fleeing || a.woundOut || a.civ) continue;
            const d = Math.hypot(a.pos.x - o.pos.x, a.pos.z - o.pos.z);
            if (d < md) { md = d; mate = a; }
          }
          if (mate) { o.target = mate; o.atk = null; o.aiT = Math.max(o.aiT || 0, 1.5); }
        }
      }
    }
    // 11/18 クラウド持ち主（act bot 349秒 達成・本人の討ち取り4／味方99「斬り合う相手が少なくて退屈」）：
    //   ③④で本人から二十五歩より遠い味方の隊は刃を半分に（遠くで先に討ち切らず、本人の行く先に斬り合う相手を残す）。
    //   本人のそばの隊・敵の数と強さは同じ
    if ((F.step === 3 || F.step === 4) && (F.farT = (F.farT || 0) - dt) <= 0) {
      F.farT = 1;
      const base = F.step === 3 ? 0.4 : 0.3;
      // 11/18 09:55 クラウド持ち主（POSLOG 1.5秒刻み）：③で本人の十歩内に味方16〜18・敵8〜10の斬り合いでも、本人の突きが当たった敵を味方が先に討ち切り③の討ち取り0〜1。
      //   ③で本人の隊（中心が十歩内）は刃を六割に（本人の脇を固めて押さえ、止めは本人に譲る）
      for (const g of F.allies) if (g && !g.routed && g.count) { const c = g.center(); const d = c ? Math.hypot(c.x - P.x, c.z - P.z) : 99; g.dmgMult = d > 25 ? base * 0.5 : F.step === 3 && d < 10 ? base * 0.6 : base; }
    }
    // 11/18 クラウド kaito2（K365・全戦の一枚表で ④ に倒れた）：④で城からの加勢・守兵に三人以上囲まれ、退く背に一撃ずつ受けて倒れた（act bot 3回に1回）。敵は強いまま（K360⑦）、山崎と同じく四十五歩の内の味方の組（二つまで）が本人の所へ寄って囲みを割る
    // 11/18 クラウド11（受け持ち）：④で本人が味方より先に一人で北の口へ駆け込み、守兵の足軽と鉄砲に25秒で倒れた（act bot 334秒）。
    //   北の口の30m内で本人の15m内に味方の隊が無ければ、一番近い先手・浅野・池田の隊を本人の所へ寄せる（敵の数・強さは同じ）
    // 11/18 18:20 クラウド持ち主（act bot 340秒：浅野の侍が北の口の (8,-56) で行き先を持ったまま二十秒動かない）：
    //   ④⑤で北の口の二十歩内の味方が八秒動かず、四歩内に敵もいなければ、一歩半を横へ歩かせて詰まりを解く（数・強さは同じ）
    if (F.step >= 4 && F.step <= 5 && (F.unstT = (F.unstT || 0) - dt) <= 0) {
      F.unstT = 1;
      for (const u of rt.army.units) {
        if (!u.alive || u.team !== 0 || u.isPlayer || u.isStruct || u.perch || u.fleeing || u.invuln || Math.abs(u.pos.x - NGATE.x) > 20 || Math.abs(u.pos.z - NGATE.z) > 20) continue;
        const m = u._k08m || (u._k08m = { x: u.pos.x, z: u.pos.z, t: 0 });
        if (Math.hypot(u.pos.x - m.x, u.pos.z - m.z) > 0.4) { m.x = u.pos.x; m.z = u.pos.z; m.t = 0; continue; }
        if ((m.t += 1) < 8) continue;
        let foeNear = false; rt.army.forNear(u.pos.x, u.pos.z, 4, (o) => { if (!foeNear && o.alive && o.team === 1 && !o.isStruct && !o.fleeing) foeNear = true; });
        if (foeNear) { m.t = 0; continue; }
        const a = Math.random() * Math.PI * 2, x = u.pos.x + Math.cos(a) * 1.5, z = u.pos.z + Math.sin(a) * 1.5;
        if (!rt.world.walkable || rt.world.walkable(x, z, u.pos.y)) { u.moveTo = { x, z }; u.target = null; u.aiT = 2; }
        m.t = 0;
      }
    }
    if (F.shingariG && (F.shingariGT = (F.shingariGT || 0) - dt) <= 0) {
      F.shingariGT = 1; const n = F.shingariG.reduce((a, g) => a + (g.routed ? 0 : g.count), 0);
      if (n < 2 || rt.t > F.shingariUntil || F.ending || (rt.stats?.kills || 0) - (F.k5 || 0) >= 2) { const G = F.shingariG; F.shingariG = null; for (const g of G) if (!g.routed && g.count > 0) { g.noRout = false; flee(g); } }
    }
    if (F.shingari && (F.shingariT = (F.shingariT || 0) - dt) <= 0) {
      F.shingariT = 1; const g = F.shingari;
      if (g.routed || g.count < 4 || rt.t > F.shingariUntil || F.ending) { F.shingari = null; if (!g.routed && g.count > 0) { g.noRout = false; flee(g); } }
    }
    if (F.step === 4 && rt.player.u.alive && near(P, NGATE, 45) && (F.escT4 = (F.escT4 || 0) - dt) <= 0) {
      F.escT4 = 2;
      const gs = [F.saki, F.asano, F.ikeda].filter((g) => g && g.count >= 3 && !g.routed).map((g) => { const c = g.center(); return { g, d: c ? Math.hypot(c.x - P.x, c.z - P.z) : 1e9 }; });
      if (gs.length && !gs.some((x) => x.d < 15)) {
        const { g } = gs.sort((a, b) => a.d - b.d)[0];
        if (!(g._escT > rt.t)) { g._escT = rt.t + 6; g.order = 'move'; g.dest = { x: P.x, z: P.z }; g.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; q.aggro = 14; q.seekRange = KZ0102SR ? 40 : 18; }; }
      }
    }
    if (F.step >= 3 && F.step <= 5 && (F.surT = (F.surT || 0) - dt) <= 0) {
      F.surT = 0.5;
      let n = 0; for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.fleeing && !u.isStruct && Math.abs(u.pos.x - P.x) < 5 && Math.abs(u.pos.z - P.z) < 5 && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 4.5) n++;
      const me = rt.player.u;   // 命が三割五分より下の時は二人に囲まれた所で呼ぶ（336秒の倒れ：命二割で背に二人ずつ受け続けた）
      // 11/17 クラウド持ち主：④で全延の組の侍二人に背と横から一太刀ずつ（侍の床＝命の二割七分）受け、三人目を待たずに倒れた（act bot 322秒・侍の傷127）。敵は軽くせず（K360⑦）、二人に挟まれたら味方を呼ぶ
      // 11/18 クラウド持ち主（act bot 334秒の倒れ）：④で本人が味方より先に一人で北の口へ駆け込み、守兵と鉄砲に二十五秒で倒れた。
      //   ④では十歩の内に味方が二人に満たないまま敵と斬り合えば、一人目から味方を呼ぶ（敵は弱めない）
      let mine = 0; if (F.step === 4 && n >= 1) for (const u of rt.army.units) if (u.alive && u.team === 0 && u !== me && !u.fleeing && !u.isStruct && Math.abs(u.pos.x - P.x) < 10 && Math.abs(u.pos.z - P.z) < 10) mine++;
      if (n >= 2 || (n >= 1 && me.hp < me.maxHp * 0.35) || (F.step === 4 && n >= 1 && mine < 2)) {
        // 12/05 08:50 UTC クラウド持ち主（描かずの罠：続きの段 370秒の棒立ち「丸太の組[attack]」）：門の後に東の脇へ控えた丸太の組（斬り合わない担ぎ手・fixed）を
        //   ここで呼び、着いた所で attack にしていた（fixed は動けず斬り合わない＝本人のそばで棒立ち）。丸太の組と持ち場に縛られた組（fixed・stay）は呼ばない
        const ns = rt.army.groups.filter((g) => g.team === 0 && !g.isPlayerSquad && !g.routed && !g.civ && !g.honjin && g !== F.ramG && !g.fixed && !g.stay && g.count >= 4 && (g !== F.asano2 || F.engunPushedBack)).map((g) => { const c = g.center(); return { g, d: c ? Math.hypot(c.x - P.x, c.z - P.z) : 1e9 }; }).filter((x) => x.d < 60 && x.d > 3).sort((a, b) => a.d - b.d).slice(0, 3);
        // 11/18 クラウド持ち主：浅野の後備は押し返しの前は呼ばない（呼ぶと行軍の道と着いた時の押し返しが消え、④が三分待ちになった）
        for (const { g } of ns) if (!(g._rescueT > rt.t)) { g._rescueT = rt.t + 6; g.order = 'move'; g.dest = { x: P.x, z: P.z }; g.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; q.aggro = 12; q.seekRange = KZ0102SR ? 40 : 16; }; }
      }
    }
    // 砦の兵は手薄で浮き足立っている（史実）。豊臣方の組は傷を軽めにそろえる（夜襲の一人が数突きで倒れない）
    //   櫓の上の鉄砲と弓は、夜明けまでは闇に撃ち下ろすので当たりが浅い（11/6 fixc0823：描いて遊んだ通しで、丸太と寄せる門の前で南の櫓の二組に二十秒で撃ち倒された）
    // 11/14 クラウド：共通の待つ備の新手もここで毎秒 m に上書きされ、act が二回とも新手に倒れた（300・123）。新手は m の四割
    if (!(F.lightT > rt.t)) { F.lightT = rt.t + 1; const m = F.step <= 2 ? 0.3 : F.step === 4 ? 0.25 : 0.3;   // 11/18 クラウド K358：act bot が③の大手門の守り（傷135）と④の全延の組（96）に削られ315秒で倒れた。③④を軽く   // ④は北の口の守兵・全延の組・城からの加勢が一度に来る（11/9 二巡で加勢を足した分だけ軽く）
      // 11/17 クラウド持ち主：共通の厚み（depth_real.js）が本人の近くに立てる名無しの「遠くの備」が③④の倒れの傷の一番（act bot 3回で 41・57・63）。
      //   厚みの兵は共通の「新手」と同じ扱い（一太刀の床を掛けない＝player_hurt.js の /新手$/・打ち込みは m の四割）。兵の数はそのまま（斬る相手は減らさない）
      for (const g of rt.army.groups) if (g.team === 1 && g._far && g.name === '遠くの備') g.name = '明石の新手';
      for (const g of rt.army.groups) if (g.team === 1) g.dmgMult = F.towers.includes(g) || /物見櫓の守り|隅櫓の守り/.test(g.name || '') ? m * 0.2 : g === F.inner ? (F.step >= 4 ? 0.25 : 0.4) : g === F.wallG && F.step >= 4 ? 0.1 : g.name === '新手' || g._far ? m * 0.4 : g === F.engun ? 0.1 : g === F.zen ? 0.08 : m;   // 全延の組は馬上の大将と旗本で、bot の傷の大半（百二十〜百四十）を与えていた 11/18 クラウド：④で退くはずの大手門の守りが傷の大半（六十）を与えて倒した（cloud-14 の通し）→ ④からは一割
      // 城の作り（perch.js）の櫓の守りは、この戦が自分で立てる櫓の守り（F.towers）と同じ櫓に重なり、弾が二重になっていた
      //   （bot：倍率を下げても、撃ち方の止めを掛けても物見櫓の守りの傷が八十〜百三十）。櫓の上の兵はこの戦の F.towers に任せ、重なる方は除く
      for (const g of rt.army.groups) if (g.team === 1 && !g.k08Soft && /物見櫓の守り|隅櫓の守り/.test(g.name || '')) { let left = 0; for (const u of [...g.units]) if (u.alive) { if (rt.t > 0.5 && kzSeen(rt, u)) { left++; continue; } rt.army.despawn(u); } if (!left) g.k08Soft = true; } }   // 開戦の一コマ目（支度の札の下・まだ誰の目にも映っていない）は外してよい   // 11/9 徳川C：城の作り（perch.js）が立てる物見櫓の守りが③④で本人を撃ち倒していた（bot：鉄砲の傷の八割）。櫓の上からの弾は軽く
    if (F.step <= 2 && F.gate.alive) this.carryRam(rt, dt);
    else if (F.ramG && !F.ramAside) this.ramAside(rt, dt);
    if (F.ram) F.ram.tick(dt);
    // 時間や味方の損耗だけで未達成の目標を失敗にしない。主人公が残る守兵を討つ間は続ける。
    // 浅野勢は急いで入り江の東の深み（胸まで）を渡り、溺れる者を出す（史実の「溺れる者を多く出した」。五人まで。膝までの浅瀬では溺れない）
    if (F.step >= 2 && F.drown < 5 && !(F.drownT > rt.t)) {
      F.drownT = rt.t + 2.5;
      const W = rt.world;
      const u = F.asano.units.find((v) => activeSoldier(v) && (v.type === 'ashigaru' || v.type === 'samurai') && W.waterDepthAt(v.pos.x, v.pos.z) > 0.8);
      if (u) {
        F.drown++; rt.army.kill(u, null);
        if (F.drown === 2) rt.say(SHISHA, '浅野殿の手、入り江の深みで溺るる者が出ておる', 3);
      }
    }
    // 舟手の鉄砲は川から砦の内の明石の兵を撃つ（舟の上の兵は共通の頭では的を選ばず撃たなかった。今福と同じく一人ずつ狙う。七〜十一秒に一発）
    if (F.step >= 2 && F.step <= 4) for (const g of F.fune) for (const u of g.units) {
      // 舟上でも、負傷して戦列を離れた者や倒れた者は撃たない。
      if (g.routed || !u.alive || u.gone || u.fleeing || u.dying || u.woundOut || u.rearWound || u.downed || u.evacuatedWound) continue;
      if ((u.k08Shot = (u.k08Shot ?? 1 + Math.random() * 6) - dt) > 0) continue;
      u.k08Shot = 7 + Math.random() * 4;
      // 11/18 クラウド持ち主：本人と斬り合う相手（本人の六歩内）は舟から撃たない（本人の討ち取りが味方に先を越される。敵の数・強さは同じ）
      const t = rt.army.nearestEnemy(u, 60, (o) => !o.isStruct && fightable(o) && !o.group?.routed && !(o.group?.defMultNpc > 1 && F.s1?.includes(o.group)) && Math.hypot(o.pos.x - P.x, o.pos.z - P.z) > 6);   // 20:10 本人に残した岸の組（KZ8）は舟から撃たない
      if (t) { u.heading = Math.atan2(t.pos.x - u.pos.x, t.pos.z - u.pos.z); u.mesh.rotation.y = u.heading; rt.army.fireGun(u, t); }
    }
    if (F.step === 1) {
      const n = sum(F.s1, guardsShore), elapsed = rt.t - F.tS;
      // 11/18 21:00 クラウド持ち主（act bot POSLOG：本人が入り江を渡り北岸へ上がった79秒には、岸の鉄砲組 23人中22人を先手が討ち終えていて、①の本人の討ち取り0）。
      //   本人が北岸へ上がって二十秒までは、味方の刃は浅く（一割五分。上がって九秒で十四人が討ち尽くされた）。その後は元の四割（敵の数・強さ・本人へ来る弾は同じ）
      // 12/12 同：上がって二十秒たっても本人がまだ一人も討っていなければ、味方の刃は浅いまま（本人が討つ相手を岸に残す。敵の数・強さ・本人へ来る弾は同じ）
      const pk1 = F.pkS?.[1] || 0;
      { const m = F.shoreJoined && rt.t - F.shoreJoinAt > 20 && pk1 > 0 ? 0.4 : 0.15; for (const g of F.allies) g.dmgMult = m; }
      // 12/12 20:10 UTC クラウド 木津川口（徳川編）の持ち主（台帳 17:35 の未「①で本人の討ち取り0のまま②へ進む回が3本に二本」）：味方の刃を浅くしても
      //   布陣の備・舟の外の者が岸の組を討ち尽くした（n===0 で締まる）。本人が一人も討たず、岸の組が五人以下に減ったら、残りは本人でない者の刃に五倍固く
      //   （共通の defMultNpc・設楽原と同じ手。本人の刃・敵の数・強さ・本人へ来る弾は同じ）。本人が一人討てば戻す。?k1212kz8=0 で前
      if (KZ8) { const keep = F.shoreJoined && !pk1 && n <= 5; for (const g of F.s1) if (g) { g.defMultNpc = keep ? 5 : undefined; if (keep && !g.noRout) { g.noRout = true; g._kz8nr = true; } else if (!keep && g._kz8nr) { g.noRout = false; g._kz8nr = false; } } }
      //   20:35 同（act bot 2006 の二本：残り三人が崩れて逃げ、数え0で①が締まった）→ 残す間は崩れない（noRout）。本人が討てば戻す
      // 12/05 12:25 UTC クラウド持ち主（act bot --mobile 1218 POSLOG：本人が北岸へ上がった55秒から二十秒で岸の鉄砲組 23人中15人が討たれ、①の本人の討ち取り0）：
      //   名のある組（F.allies）の外の味方の組（布陣の備など）も、岸の三十m 内にいる間は同じく浅く。②に入る時に元へ戻す（敵の数・強さ・本人へ来る弾は同じ）
      if (!F.shoreJoined || rt.t - F.shoreJoinAt <= 20 || !pk1) for (const g of rt.army.groups) {
        if (g.team !== 0 || g.routed || !g.count || F.allies.includes(g) || g === rt.player.u?.group) continue;
        const c = g.center(); if (!c || Math.hypot(c.x - SHORE.x, c.z - SHORE.z) > 30) continue;
        if (g._k08dm0 === undefined) { g._k08dm0 = g.dmgMult ?? null; (F.shoreDm ||= []).push(g); }
        g.dmgMult = Math.min(g._k08dm0 ?? 1, 0.15);
      } else if (F.shoreDm) { for (const g of F.shoreDm) { if (g._k08dm0 === null) delete g.dmgMult; else g.dmgMult = g._k08dm0; delete g._k08dm0; } F.shoreDm = null; }
      // 11/18 10:00 クラウド持ち主（act bot「印に着いても六秒なにも起きない」50秒・岸の鉄砲組）：本人が北岸へ上がったら、
      //   岸の鉄砲組の侍と足軽（鉄砲を守る槍の六人）が「上がって来た」と本人へ斬りかかる。十六秒の間、一秒ごとに二十歩内の者を本人へ向ける（鉄砲は列のまま撃つ）
      if (F.shoreJoined && rt.player.u.alive && rt.t - F.shoreJoinAt < 16 && (F.shoreT = (F.shoreT || 0) - dt) <= 0) {
        F.shoreT = 1;
        const PU = rt.player.u;
        if (!F.shoreCry) { F.shoreCry = true; rt.say('岸の鉄砲頭', '一人上がって来たぞ。槍を付けよ！', 2.6); }
        for (const u of F.front.units) {
          if (!u.alive || u.fleeing || u.type === 'gun' || u.atk || u.target === PU || Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 20) continue;
          u.target = PU; u.moveTo = { x: P.x, z: P.z }; u.aiT = 0.8;
        }
      }
      // 12/26 05:05 UTC クラウド 木津川口（徳川編）の一時間の持ち主（act bot --mobile 0501「行き先の印に着いても六秒なにも起きない」107秒・岸の鉄砲組）：
      //   上がって十六秒の後は、印（一番近い岸の組の者）に着いても鉄砲は列のまま・残りは本人を向かず、六秒なにも起きなかった。
      //   上がって十六秒の後も、本人の十四歩内に残る岸の組の者は（鉄砲足軽も）間近の本人へ向き直る（一秒ごと・敵の数と強さは同じ）。?k1226kzsh=0 で前
      else if (KZ1226SH && F.shoreJoined && rt.player.u.alive && (F.shoreT2 = (F.shoreT2 || 0) - dt) <= 0) {
        F.shoreT2 = 1;
        const PU = rt.player.u;
        for (const g of F.s1) if (g) for (const u of g.units) {
          if (!u.alive || u.fleeing || u.surrender || u.target === PU || Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 14) continue;
          u.target = PU; u.moveTo = { x: P.x, z: P.z }; u.aiT = 0.8;
        }
      }
      if (!F.w1on && (n <= F.fN * 0.6 || (F.shoreJoined && elapsed > 75))) {
        F.w1on = true; join(rt, 's1', 'fN', F.w1);
        rt.say('明石全延', '岸の者を見捨てるな。門から出て撃ちかけよ', 3.2);
        return;
      }
      // 長期戦では岸での戦いを八秒積み重ねれば残兵が退く。
      // 敵の攻撃を避けて一時的に範囲を出ても、渡河後の働きを消さない。
      if (F.shoreJoined && P.z <= SHORE.z + 10 && near(P, SHORE, 18) && shoreCanHold(F, rt.t)) F.shoreHeld = (F.shoreHeld || 0) + dt;
      // 12/12 同：味方だけで一割半まで減らしても、本人が岸の鉄砲組を一人討つまでは①を締めない（岸に誰も残らなければ締める。長引いた時の区切りは同じ）
      if (F.shoreJoined && F.w1on && ((n <= F.fN * 0.15 && (pk1 > 0 || n === 0)) || (elapsed > 180 && F.shoreHeld > 8))) this.stage2(rt);
      // 12/28 11:55 UTC クラウド 木津川口（徳川編）の一時間の持ち主（act bot 1047-3：百一秒に岸の鉄砲組が崩れて逃げた後、本人は岸の印 (0,44) の上に立ち続け、
      //   二十五m 内に敵が零のまま八百五十五秒まで①が締まらず負け。同じ探りの十二本では出ず、shoreJoined・w1on・shoreHeld のどれが立たなかったかは割れていない）：
      //   詰まり止め＝①が二百四十秒を過ぎ、本人が岸の十八歩内に居て二十五m 内に戦える敵が一人も居ない間を積み、十二秒になれば締める（抜けていた旗は F.kzS1Stuck に残す）。
      //   正しく進む回は百八十秒の口で先に締まるので変わらない。兵の数・強さ・出し入れは触らない（半秒に一度だけ数える）。?k1228kzs1=0 で前
      else if (KZ1228S1 && elapsed > 240 && rt.player.u.alive && near(P, SHORE, 18) && (F.s1IdleT = (F.s1IdleT || 0) - dt) <= 0) {
        F.s1IdleT = 0.5;
        const foe = rt.army.nearestEnemy(rt.player.u, 25, (o) => !o.isStruct && fightable(o));
        F.s1Idle = foe ? 0 : (F.s1Idle || 0) + 0.5;
        if (F.s1Idle >= 12) { F.kzS1Stuck = 'j' + (F.shoreJoined ? 1 : 0) + 'w' + (F.w1on ? 1 : 0) + 'h' + Math.round(F.shoreHeld || 0) + 'n' + n; this.stage2(rt); }
      }
    } else if (F.step === 2) {
      // 別手が砦の背に着くか、四十秒経てば民家に火
      if (!F.burned && (rt.t - F.tS > 40 || near(F.east.center(), kw(44, -82), 14))) this.burn(rt);
      // 12/19 11:00 UTC クラウド 木津川口（徳川編）の持ち主（天王寺の関所 ②の斬り合いの中央値0・一秒ごとの組の写し）：②の五十八秒、先手は門の前に立って
      //   丸太を待つだけで、門の前で刃を交える者が誰もいなかった（守りは塀の上から撃つだけ）。砦の兵は籠らず一度は突いて出る（くぐり戸の五人と同じ筋）。
      //   ②に入って八秒で、門の脇の槍組十二人が打って出て、入り江から寄せる先手と門の前で槍を合わせる（本人は狙わない）。味方の刃は一割二分・味方への刃は三割
      //   （k08sally・先手を②で削らない）。崩れず門が破れるまで突き合い、破れたら北の口へ退く（③④の守兵に重ねない）。?k1219kzt=0 で前
      // 12/19 20:15 UTC 同じ持ち主（天王寺の関所 ②の斬の中央値1〜3：②の始めの二十秒、先手と本人が岸から門へ歩く間は斬0）：槍組を②の二秒で出し、門と岸の間で先手と突き合わせる。?k1219kzq=0 で前（八秒）
      if (KZ1219T && !F.sally2G && alive(F.saki) && rt.t - F.tS > (KZ1219Q ? 2 : 8) && F.gate?.alive) {
        const g = F.sally2G = wicketFoe(rt, '門脇の槍組', 2.6, [sq(TOYO, 'samurai', 2), sq(TOYO, 'ashigaru', 10)], { aggro: 24, width: 8, facing: 0, formation: 'yari' });
        g.popOk = true; g.noRout = true; g.order = 'attack'; g.seekRange = 70;
        for (const u of g.units) { u.k08sally = true; u.k08s2 = true; }
        rt.say('明石の物頭', '門脇を開けよ。槍組、寄せ手を突き返せ！', 2.8);
      }
      // 12/19 19:10 UTC クラウド 木津川口（徳川編）の持ち主（天王寺の関所 点67 ✕・②の斬り合いの中央値3・一秒ごとの組の写し scratchpad）：
      //   門脇の槍組は②の百二十秒ごろに十二人から一〜三人へ減り、門が破れるまでの十数秒、門の前で刃を交える者が誰もいなかった（斬 12→0）。
      //   槍組が四人を切った時、門が閉じていれば二番手の槍組八人が同じ門脇から継ぐ（一度だけ・本人は狙わない・刃は一番手と同じ）。?k1219kzr=0 で前
      if (KZ1219R && F.sally2G && !F.sally2R && F.gate?.alive && F.gate.hp > F.gate.maxHp * 0.2 && alive(F.saki)
        && F.sally2G.units.filter((u) => fightable(u) && !u.fleeing).length < (KZ1220G ? 6 : 4)) {   // 12/20 04 UTC：四人を切ってからでは二番手が門から寄るまでの六秒、門の前の斬り合いが途切れた（描かずの写し t117〜122 斬0）。六人で継ぐ（?k1220kzg=0 で前）
        const g = F.sally2R = wicketFoe(rt, '門脇の槍組（二番手）', -2.6, [sq(TOYO, 'samurai', 1), sq(TOYO, 'ashigaru', 7)], { aggro: 24, width: 6, facing: 0, formation: 'yari' });
        g.popOk = true; g.noRout = true; g.order = 'attack'; g.seekRange = 70;
        for (const u of g.units) { u.k08sally = true; u.k08s2 = true; }
        rt.say('明石の物頭', '二番手、門脇より出よ！', 2.6);
      }
      const st = F.gate;
      if (!st || !st.alive || st.hp <= 0) {
        // 味方が先に破った時も破壊済みの数を出し、本人が門へ来るまでは②で待つ。
        rt.objProgress('main', '100／100');
        if (F.gateJoined) this.stage3(rt);
        return;
      }
      // 印は門の四歩手前。印への到着と門攻めへの参加の間合いをそろえ、
      // 丸太の到着待ちでも、寄せた本人へ一度だけ状況を返す。
      const atGate = P.z >= GATE.z && near(P, GATE, 10);
      // 12/12 14:15 UTC クラウド 木津川口（徳川編）の持ち主（act bot --mobile 1214〜1222：②③の本人の討ち取り0＝くぐり戸の組が出る前に味方と火で門が破れる）：
      //   くぐり戸の組は本人が門の二十四歩内へ寄った時（gateJoined）に出す。門は組が出て本人が二人討つまで（出て四十五秒まで）一割五分より下へ破れない（敵の数・強さは同じ）。?k1212kz2=0 で前
      const KZ2 = !/[?&]k1212kz2=0(&|$)/.test(globalThis.location?.search || '');
      if ((KZ2 ? F.gateJoined : atGate) && !F.gateArrivalReported) {
        F.gateArrivalReported = true; F.k2 = rt.stats?.kills || 0; F.sallyAt = rt.t;
        rt.say('蜂須賀の先手', F.ramZ > GATE.z + 5 ? '丸太が続くぞ！　門の前を押さえよ！' : '丸太に合わせ、門を打ち破れ！', 3);
        // 11/18 14:55 クラウド持ち主（act bot：②の五十八秒は門の下で斬る相手が無く討ち取り0）：
        //   門扉の脇のくぐり戸から守兵五人が打って出て、門の前の本人へ斬りかかる（砦の兵は籠らず一度は突いて出る）。数は小さく、門が破れれば③へ続く
        rt.after(2.5, () => {
          if (F.step !== 2 || F.sallyG) return;
          const g = F.sallyG = wicketFoe(rt, 'くぐり戸の打って出る組', -2.6, [sq(TOYO, 'samurai', 2), sq(TOYO, 'ashigaru', 3)], { aggro: 20, width: 4, facing: 0 });
          g.order = 'attack'; g.seekRange = 24;
          // 12/19 11 UTC 同じ持ち主（関所 ②の斬0）：共通の湧きの関所（spawn_hide.js lastGate）が、くぐり戸から出るこの五人を砦の西百六十m の後詰の群れへ移していた。
          //   04:58 に popOk を試した時は先手が門の前を離れていた（⑤で二本〔失〕）。②の先手を門の前に留めた（noAIFirm）後に入れ直す。数・強さ・寄せ方は同じ（?k1219kzo=0 で前）
          // 12/19 10:50 UTC クラウド 木津川口（徳川編）の持ち主（天王寺の関所 点58・②の斬り合いの中央値0）：共通の湧きの関所（spawn_hide.js lastGate）が、
          //   門扉の脇から打って出るこの五人を砦の西 百六十m (-159,-29) へ移し、組は百二十一〜百六十一秒、西の外から砦の内を歩いて来るだけで門の前に出なかった
          //   （一秒ごとの組の写し・scratchpad）。くぐり戸から出るのが筋なので popOk（湧きの所を動かさない）。04:55 の枝では⑤の味方の備の崩れが出たので、
          //   この五人の刃は味方の兵へは三割（先手を②で削らない。本人へ来る刃・数・強さは同じ）。?k1219kzo=0 で前
          if (KZ1219O) g.popOk = true;
          if (KZ2) g.noRout = true;   // 12/12 14:28 UTC 同（act bot 1416：本人が二人討つと残り三人が崩れて逃げ、②の本人の討ち取り0〜2）：くぐり戸の五人は崩れず斬り結ぶ（数・強さは同じ）
          const PU = rt.player.u;
          for (const u of g.units) { u.target = PU; u.aiT = 0.8; u.k08sally = true; }
          rt.say('明石の物頭', 'くぐり戸を開けよ。門の前の者を突き崩せ！', 2.8);
        });
      }
      // 11/18 17:25 クラウド持ち主（POSLOG：くぐり戸の五人が出て十五秒で三人が本人から二十〜四十七歩へ散り、②の討ち取り0〜1）：
      //   打って出た組は門の前の本人を狙い続ける（二十歩より遠くへ逸れた者は本人へ向け直す。数・強さは同じ）
      // 11/22 15:05 クラウド 木津川口（徳川編）の持ち主（act bot --mobile mem=3 の一本が 112秒に倒れた：五人全てが本人へ向け直され、
      //   足軽25・侍24・足軽20 と続けて受け 73→30→0）：向け直すのは本人に近い三人まで（一人に三人まで・kaito 10/24）。命四割を切ったら二人まで。
      //   残りは向け直さず、門の前の味方と斬り結ぶ（数・強さは同じ）
      // 向け直しは半秒ごとで足りる。毎コマの配列作成と並べ替えを避ける。
      if (alive(F.sallyG) && (F.sallyAimT = (F.sallyAimT || 0) - dt) <= 0) { F.sallyAimT = 0.5; const PU = rt.player.u; if (PU?.alive) for (const u of F.sallyG.units.filter((v) => fightable(v) && !v.fleeing).sort((a, b) => Math.hypot(a.pos.x - P.x, a.pos.z - P.z) - Math.hypot(b.pos.x - P.x, b.pos.z - P.z)).slice(0, PU.hp < PU.maxHp * 0.4 ? 2 : 3)) {
        if (u.target === PU) continue;
        if (Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 6 || !u.target?.alive) { u.target = PU; u.moveTo = { x: P.x, z: P.z }; u.aiT = 0.8; }
      } }
      wicketOut(rt, dt);
      // 寄せた味方が門を打つ（門の前に味方が多いほど早い。主人公がそばで打てばさらに早い）
      let n = 0;
      // 倒れて手当て待ちの者・退場中の者・敗走兵は門を打てない。
      if (alive(F.saki)) for (const u of F.saki.units) if (activeSoldier(u) && Math.hypot(u.pos.x - GATE.x, u.pos.z - GATE.z) < 16) n++;
      if (atGate) n += 8;   // 印に着いて門攻めに加われば早く破れる（門の下に長く立たせない）
      // 11/18 17:50 クラウド持ち主（②の討ち取り0〜2：火が付いてから十五秒で門が破れ、くぐり戸の五人を討つ暇が無い）：
      //   くぐり戸の組が本人の八歩内で斬り結んでいる間は、本人は門を打てない（印の加わりを数えない。味方の打つ分と火の分はそのまま）
      if (atGate && alive(F.sallyG) && F.sallyG.units.some((u) => fightable(u) && !u.fleeing && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 8)) n -= 8;
      if (alive(F.wallG) && F.wallG.count > 6) n = Math.floor(n * 0.6);
      if (F.burned) n += 6;   // 背の火で守りが浮き足立ち、閂を守る手が減る（門の前に主人公を一分半も立たせない）
      if (n) { st.hp -= dt * 0.9 * Math.min(n, 14);
        if (KZ2 && st.hp < st.maxHp * 0.15 && rt.player.u.alive && (!F.sallyG || ((rt.stats?.kills || 0) - (F.k2 || 0) < S2K && rt.t - (F.sallyAt || 0) < S2T))) st.hp = st.maxHp * 0.15;
        if (st.hp <= 0) { st.hp = 0; st.alive = false; rt.army.structFall(st); this.onStructDestroyed(rt, st); } }
      rt.objProgress('main', `${Math.round(100 - (100 * st.hp) / st.maxHp)}／100`);
    } else if (F.step === 3) {
      const left = sum(F.s3, guardsInside), elapsed = rt.t - F.tS;
      F.s3Left = left;
      // 12/27 23:00 UTC クラウド 木津川口（徳川編）の一時間の持ち主（act bot --mobile 2201-3 の 244秒★★「印『明石の守兵』に着いても六秒なにも起きない」＝印の守兵が本人を見ずに門の外へ歩いて離れた）：
      //   ④の KZ1226AR と同じ手。本人が印の守兵（insideTarget）の六歩内に二秒半いて、塀が間に無く、その者が本人を狙っていなければ、その者が本人へ打ちかかる（敵の数・強さ・描く物は同じ・?k1227kzar3=0 で前）
      if (KZ1227AR3 && !insideCanHold(F, rt.t)) {
        const tg = insideTarget(F, P), me = rt.player.u;
        F.ar3T = tg && me.alive && tg.target !== me && near(P, tg.pos, AR_R) && !rt.army.wallBetween(P, -1, tg.pos) ? (F.ar3T || 0) + dt : 0;
        if (F.ar3T > 2.5) { F.ar3T = 0; tg.target = me; tg.atk = null; tg.aiT = Math.max(tg.aiT || 0, 1.5); }
      }
      // 本人の侵入から二十秒でも奥の手を放つ。守兵が半減するまで控え続け、
      // 本人は射撃だけを受けて斬り合えない待ち時間になるのを防ぐ。
      // 11/19 07:25 クラウド持ち主（act bot POSLOG：③で守兵十五人と斬り合い命が三割を切った所へ奥の新手十六人が一度に出て、十秒で倒れた（189秒・二十本に二本）。
      //   奥の新手は、本人の命が半分を切っている間は控える（竹束の陰で縛って戻れば出る。③に入って百五十秒たてば待たない）
      let okuWait = rt.player.u.alive && rt.player.u.hp < rt.player.u.maxHp * 0.5 && rt.t - F.tS < 150;
      // 12/19 20:35 UTC クラウド 木津川口（徳川編）の持ち主（act bot --mobile 2011：③の三十七秒に印『明石の守兵』へ着いて六秒、任務札も段も台詞も変わらず敵も寄らなかった）：
      //   砦の内の守兵が尽きても、本人の命が半分を切っていると奥の新手は百五十秒まで控え、③は何も起きない待ちになる。守兵が尽きて六秒たてば、全延の下知で奥の新手を出す
      //   （敵の数・強さは同じ・命の下限の守り（三割五分で傷半分）は今まで通り）。?k1219kze=0 で前
      if (KZ1219E && okuWait && !F.okuOn) {
        if (left > 0) F.kzEmptyAt = 0;
        else if (!F.kzEmptyAt) F.kzEmptyAt = rt.t;
        else if (rt.t - F.kzEmptyAt > 6) { okuWait = false; }
      }
      // 門口で守兵と戦い続けて内へ進めない時も、奥の手が迎え撃つ。参加せず待つだけでは出ない。
      const gateFight = elapsed > 130 && P.z < GATE.z + 12 && Math.abs(P.x) < WALL_X && (left <= F.gN * 0.6 || elapsed > 180);
      if (!F.okuOn && !okuWait && (left <= F.gN * 0.5 || (F.insideJoined && insideFort(P) && rt.t - F.insideEntryAt > 20) || gateFight || (elapsed > 150 && F.insideJoined))) {
        F.okuOn = true;
        for (const u of F.oku.units) u.noTarget = false;
        join(rt, 's3', 'gN', F.oku, true);
        // 「門を取り返せ」の下知で、奥の小屋から砦の中央へ出る。
        // 元の持ち場のままでは味方だけと交戦し、本人の前へ出てこなかった。
        hold(F.oku, INSIDE.x - 6, INSIDE.z - 4);
        // 中央へ並ぶだけで終わらず、門から入った寄せ手へ打って出る。
        // 射手の引き足は引き続き抑え、索敵距離と強さは変えない。
        F.oku.order = 'attack';
        rt.say('明石全延', '奥の者も出よ！　門を取り返せ', 3);
        return;
      }
      // 本人が内へ入り、守りの八割を崩せば残兵は退く。奥の手の出撃は必ず待つ。
      // 長引いた時も六割を崩し、本人が砦内を八秒保つまでは進めない。
      // 門の内に踏み込んでも、隅では中央から二十四歩以内の参加判定が立たない。
      // 長引いた時は砦内で八秒守れば参加とし、門の外で待つだけでは進めない。
      F.insideHeld = insideFort(P) && left <= F.gN * 0.4 ? (F.insideHeld || 0) + dt : 0;
      // 11/22 03:05 クラウド持ち主（act bot --mobile 6本：③が124〜282秒・戦の全体が424〜583秒で七分を越える回が半分）：長引いた時の区切りを百八十秒→百三十秒（六割を崩し砦の内を八秒保つ条件は同じ）
      // 11/22 03:15 同（act bot POSLOG：③で命が満ちた本人が大手門の口 (-5,0〜-8) で門の内の守兵と斬り合い続け、一度も砦の内（門より北）へ踏み込まず、守兵の残り9→3 のまま七十秒待った）：
      //   百三十秒たって守兵を八割崩していれば、門の口で戦う本人も加わったと見る（砦の内へ入る順は同じ）
      // 12/05 09:25 UTC クラウド持ち主（一戦が七分を越える回：act bot 0854・0903 の6本で③が59〜156秒・④が67〜140秒・一戦409〜539秒）：③の長引いた時の区切りを百三十→百秒、④の刻限を百四十→百十秒（敵の数・強さ・条件は同じ）
      const gateJoined = elapsed > 100 && left <= F.gN * 0.2 && P.z < GATE.z + 12 && Math.abs(P.x) < WALL_X;
      // 門口で押し合い、砦内へ踏み込めない時も、守兵を六割崩して門を八秒保てば先へ進む。
      // 門から離れると数え直し、奥の手の出撃も待つ。
      F.gateHeld = P.z < GATE.z + 12 && P.z > GATE.z - 6 && Math.abs(P.x) < WALL_X && left <= F.gN * 0.4 ? (F.gateHeld || 0) + dt : 0;
      // 守兵が隅に残って数が減らない時も、本人が砦内を長く押さえれば守兵は北へ退く。
      // 門外で待つだけでは進まず、奥の手の出撃も待つ。
      F.insideLongHeld = F.insideJoined && insideFort(P) && elapsed > 180 ? (F.insideLongHeld || 0) + dt : 0;
      // 門口で長く押し合う時も、奥の手を迎えて門を守り続ければ残兵は退く。
      F.gateLongHeld = elapsed > 180 && P.z < GATE.z + 12 && P.z > GATE.z - 6 && Math.abs(P.x) < WALL_X ? (F.gateLongHeld || 0) + dt : 0;
      // 12/12 07:20 UTC クラウド 木津川口（徳川編）の持ち主（kaito 12/06「任務は本人がやらないと進まない」・act bot 0703 で③の本人の討ち取り0のまま④へ）：
      //   本人が③で二人討つまでは④へ進めない（守兵が尽きた時と、③に入って二百二十秒たった時は待たない＝詰まり止め）
      const mine3 = (rt.stats?.kills || 0) - (F.k3 || 0);
      F.s3Low = left <= Math.max(4, F.gN * 0.4);
      // 12/27 15:10 UTC 同じ持ち主（act bot 1443-1：③が四十八秒・本人の討3で④へ＝守兵が尽きた left===0 の口から抜けた）：
      //   守兵が尽きても、出撃した奥の新手に討てる者が残る間は四十秒まで待つ（討ち取りは誰でも数える・刻限二百二十秒は同じ）。?k1227kz3o=0 で前
      if (KZ1227S3O && left === 0) F.s3Empty = F.s3Empty || rt.t; else F.s3Empty = 0;
      F.okuLeftN = F.okuOn && F.oku ? sum([F.oku]) : 99;
      const okuLeft = KZ1227S3O && left === 0 && F.okuOn && alive(F.oku) && sum([F.oku]) > 0 && rt.t - F.s3Empty < 40;
      if (mine3 < S3K && (left > 0 || okuLeft) && elapsed < 220) return;
      if (F.okuOn && (((F.insideJoined || gateJoined) && left <= F.gN * 0.2) || (elapsed > 100 && F.insideHeld > 8) || (elapsed > 130 && F.gateHeld > 8) || F.insideLongHeld > 8 || F.gateLongHeld > 8)) this.stage4(rt);
    } else if (F.step === 4) {
      engun.update(rt);
      // 11/18 20:10 クラウド持ち主（act bot 282秒の倒れ：本人が大手門の外の竹束へ下がって傷を縛る間に、北の口の全延の組の侍が六十歩追って来て背から斬った）：
      //   本人が大手門の外まで下がった間は、北の口の守兵と全延の組は持ち場で構える（追わない）。砦の内へ戻れば、また打ちかかる
      // 11/19 05:50 クラウド持ち主（act bot POSLOG 304〜430秒：命十割の本人が大手門の内 (-3,-7) に立つ間も全延の組が門の内 (0,-14) で構えたまま百二十秒、討ち取りが止まった）：
      //   構えるのは本人が門の外で傷を縛る間（命七割未満）だけ（k08/engun.js の resting と同じ）
      { const away = P.z > GATE.z - 4 && rt.player.u.hp < rt.player.u.maxHp * 0.7;
        for (const g of [F.w3, F.zen]) if (alive(g) && !g.routed && g.order !== 'flee') {
          // 11/19 06:00 クラウド持ち主（act bot POSLOG 385〜694秒：構えた全延の組が大手門の内 (0,-10) に居座り、北の口へ向かう本人の行く手を三百秒ふさいだ）：構える時は北の口の持ち場へ戻る
          if (away && g.order === 'attack') { const h = g.k08Home || (g.k08Home = g === F.zen ? { x: 2, z: WALL_N + 22 } : { x: NGATE.x, z: NGATE.z + 8 }); hold(g, h.x, h.z); g.seekRange = 12; g.k08Held = true; for (const u of g.units) if (u.alive && u.target?.isPlayer) u.target = null; }
          else if (!away && g.k08Held) { g.order = 'attack'; g.seekRange = 30; g.k08Held = false; }
        } }
      // 柵の外へ押し出された守兵は北の口の守りから外れた者（博労淵へ逃げる）。残りが追えずに④が止まらないように
      //   退き口を守る組は四十五秒は粘る（11/5 crit：④が二十秒で済んだ）
      const left = northLeft(F);
      // 北の守兵が門口まで打って出て味方に崩されると、本人が北へ進む前に相手が消え、参加も刻限も立たない。
      // 長引いた戦で守兵を半分まで崩し、本人が門の内を守り続けた時も参加とする。
      F.northGateHeld = !F.northJoined && F.engunOn && rt.t - F.tS > 110 &&
        (left <= F.nN * 0.5 || rt.t - F.tS > 180) &&
        P.z < GATE.z && P.z > GATE.z - 18 && Math.abs(P.x) < WALL_X ? (F.northGateHeld || 0) + dt : 0;
      // 北の口の守兵が塀際に残っても、門の内で長く加勢を迎えた本人を参加扱いにする。
      if (F.northGateHeld > 8) F.northJoined = true;
      // 加勢が塀の外で足止めされても、両方の手を半数まで崩し北の口を押さえれば退ける。
      // 出撃と後備の押し返しは engun.cleared で待つ。時間だけでは達成しない。
      F.northHeld = F.northJoined && insideFort(P) && near(P, NORTH_AT, 16) && northCanHold(rt) ? (F.northHeld || 0) + dt : 0;
      const secured = northHoldReady(rt) && F.northHeld > 8;
      // 11/28 クラウド 木津川口（徳川編）の持ち主（act bot 286秒：北の口の印に着いて六秒なにも起きない★★）：押さえ始めた時に台詞で知らせる（八秒で⑤へ）
      if (F.northHeld > 0 && northHoldReady(rt) && !F.northHoldSaid) { F.northHoldSaid = true; rt.say('組頭', '北の口を押さえたぞ！　ここで踏みとどまれ', 3); }
      // 12/12 05:55 UTC クラウド 木津川口（徳川編）の持ち主（act bot 323秒★★「印『北の口』に着いても六秒なにも起きない」）：斬れる守兵が尽きると印は北の口へ戻るが、
      //   刻限（百十秒）までは段が進まなかった → 北の口に着いて斬れる相手がもう無ければ、四秒で全延が退く（⑤へ）。敵の数・強さは同じ
      // 12/24 23:50 UTC クラウド 木津川口（徳川編）の一時間の持ち主（act bot --mobile 2322 の★★ 234秒「印『明石全延の組』に着いても六秒なにも起きない」：
      //   北の口の守兵が二人まで崩れ、印は残る一人 (0,-52) を指したまま、本人が二歩の内に着いても段も台詞も動かなかった）：
      //   参加の後に北の守兵が二人以下になり、本人がその印の六歩の内に着いたら、組頭が知らせ、残る者は北の口から博労淵へ退く（下の noFoeT で四秒後に⑤へ・敵は湧かさない・?k1224kzz=0 で前）
      if (KZ1224Z && F.northJoined && !F.zenBroke && !F.ending && rt.t - F.tS > 45 && northLeft(F) <= 2 && !(KZ1228ZK && (rt.stats?.kills || 0) - (F.k4 || 0) < S4K)) {
        const tg = northTarget(F, P);
        if (tg && near(P, tg.pos, 6)) { F.zenBroke = true; rt.say('組頭', '全延の組は崩れたぞ！　北の口を押さえよ', 3); for (const g of [F.w3, F.zen]) if (alive(g) && !g.routed) flee(g); }
      }
      // 12/26 15:00 UTC クラウド 木津川口（徳川編）の一時間の持ち主（act bot 1420 の 288秒★★「印『明石全延の組』に着いても六秒なにも起きない」・敵が二十m 内に見えない）：
      //   印の守兵が北の塀・柵の向こうに残り、本人が十m 内に着いても塀が間にあって斬れず、見えもしなかった（三人以上残る時は上の KZ1224Z も掛からない）。
      //   印の守兵と本人の間に塀が三秒あれば、その者は北の口の守りから外れた者として数えず（柵の外へ押し出された者と同じ扱い）、組頭が知らせて印は次の守兵へ移る
      //   （敵の数・強さ・討つ数は同じ・塀の内の守兵は今まで通り・?k1226kzzw=0 で前）
      if (KZ1226ZW && F.northJoined && !F.ending) {
        const tg = northTarget(F, P);
        F.cutT = tg && near(P, tg.pos, 10) && rt.army.wallBetween(P, -1, tg.pos) ? (F.cutT || 0) + dt : 0;
        if (F.cutT > 3) { tg.k08Cut = true; F.cutT = 0; if (!F.cutSaid) { F.cutSaid = true; rt.say('組頭', '塀の向こうの者は捨て置け！　北の口の敵を討て', 3); } }
      }
      // 12/26 19:20 UTC クラウド 木津川口（徳川編）の一時間の持ち主（act bot --mobile 1915 の 216秒★★「印『明石全延の組』に着いても六秒なにも起きない」＝④に入って三十五秒。
      //   上の KZ1224Z と noFoeT は四十五秒より後だけ、KZ1226ZW は塀のある時だけで、塀の無い所で印の守兵が本人を見ていない間は何も起きなかった）：
      //   本人が印の守兵の六歩の内に二秒半いて、その者が本人を狙っていなければ、その者が本人へ打ちかかる（初めの一度だけ組頭が知らせる・敵の数・強さは同じ・?k1226kzar=0 で前）
      if (KZ1226AR && !F.ending) {
        const tg = northTarget(F, P), me = rt.player.u;
        F.arrT = tg && me.alive && tg.target !== me && near(P, tg.pos, AR_R) && !rt.army.wallBetween(P, -1, tg.pos) ? (F.arrT || 0) + dt : 0;
        if (F.arrT > 2.5) { F.arrT = 0; tg.target = me; tg.atk = null; tg.aiT = Math.max(tg.aiT || 0, 1.5); if (!F.arrSaid) { F.arrSaid = true; rt.say('組頭', '全延の組の者ぞ！　討ち取れ', 3); } }
      }
      //   12/28 12:10 同：本人の④の討が S4K に届かない間（④に入って百秒まで）は、本人の六歩の内で本人に打ちかかる s4 の者（北の口の外へ出た全延の組の者も）が居れば四秒を数えない
      // 1/2 13:00 UTC クラウド 木津川口（徳川編）の一時間の持ち主（K0102KZNF・act bot --mobile 描かず 1235 の 223秒★★「印『明石全延の組』に着いても六秒なにも起きない」：
      //   ④に入って三十九秒で北の守兵も城の加勢も尽き（本人の④の討4＝S4K 済み）、印は北の口へ戻ったが、noFoeT は四十五秒より後だけ数えるので六秒立ち尽くした）：
      //   本人の④の討が S4K に届き城の加勢も尽きていれば、noFoeT を三十秒から数え、北の口に着いた時に一度だけ組頭が知らせる
      //   （兵の数・強さ・討つ数の下限・出し入れ・描く物は同じ。毎コマの仕事は短絡の後ろの比べ一つ・?k0102kznf=0 で前）
      const nfMin = KZ0102NF && rt.t - F.tS > 30 && rt.t - F.tS <= 45 && (rt.stats?.kills || 0) - (F.k4 || 0) >= S4K && engun.remaining(rt) === 0 ? 30 : 45;
      if (KZ0102NF && F.northJoined && !F.ending && !F.nfSaid && nfMin === 30 && insideFort(P) && near(P, NORTH_AT, 10) && !northTarget(F, P)) { F.nfSaid = true; rt.say('組頭', '北の口の守りは払ったぞ！　ここを押さえよ', 3); }
      F.noFoeT = F.northJoined && !F.ending && rt.t - F.tS > nfMin && insideFort(P) && near(P, NORTH_AT, 16) && !northTarget(F, P) && !(KZ1228N4 && rt.t - F.tS < 100 && (rt.stats?.kills || 0) - (F.k4 || 0) < S4K && (F.s4 || []).some((g) => alive(g) && g.units.some((v) => fightable(v) && v.target === rt.player.u && near(v.pos, P, 6)))) && !(KZ0102E4 && rt.t - F.tS < 110 && (rt.stats?.kills || 0) - (F.k4 || 0) < S4K && engun.remaining(rt) > 0) ? (F.noFoeT || 0) + dt : 0;
      if (F.noFoeT > 4) this.stage5(rt);
      else if (F.northJoined && (left <= Math.floor(F.nN * 0.2) || secured) && rt.t - F.tS > 45 && !((rt.stats?.kills || 0) - (F.k4 || 0) < S4K && (northLeft(F) > 0 || (KZ1228E4 && engun.remaining(rt) > 0) || (KZ1228E4 && rt.t - F.tS < 100 && (() => { const tg = northTarget(F, P); return !!tg && near(P, tg.pos, 30); })()))) && engun.cleared(rt, secured)) this.stage5(rt);
      // 12/05 07:10 UTC クラウド 木津川口（徳川編）の持ち主（K652・一戦4〜7分）：act bot --mobile 3本に一本、④が百九十一秒（260→451秒）続き一戦595秒。④には刻限が無かった
      //   → 本人が北の口へ着いて（northJoined）から百四十秒を過ぎたら、全延が持ちこたえられず博労淵へ退く（⑤の『もはや持たぬ』の台詞・史実の退きと同じ）。敵の数・強さは同じ
      else if (F.northJoined && rt.t - F.tS > 110 && !F.ending) this.stage5(rt);
    } else if (F.step === 5) {
      // 12/12 07:40 UTC クラウド 木津川口（徳川編）の持ち主（act bot --mobile 0732-2：⑤の続きの段で共通の K826『塀の裏の城方の鉄砲衆』（wall_volley.js）が三十m から背を撃ち続け、鉄砲101 で 540秒に倒れた）：
      //   砦は落ちた後なので塀の撃ち手を据え直さず、据えた組は博労淵へ退かせる（越前一向の奥の院と同じ手）
      // 12/12 11:20 UTC 同（act bot 0743：退かせた後も 581秒に同じ名の組の矢で倒れた）：退かせた組が共通の寄せ直し（wall_volley.js の _p7Until の follow・refill）に
      //   残っていて、六秒ごとに本人の十二〜四十m の塀へ新しい組（退いていない）を据え直していた → 寄せ直しの帳から外し、退く者は撃ち手に数えない（fleeing）。?k1212kz5=0 で前
      const KZ5 = !/[?&]k1212kz5=0(&|$)/.test(globalThis.location?.search || '');
      // 12/24 11:25 UTC 同じ持ち主（act bot --mobile 1109：『浅野の後備』二人が 286〜391秒 砦の内 (8,-45) に行軍の終点のまま立ち尽くした）：
      //   ④の押し返しの前に⑤へ移ると、後備は行軍を続け、着いた後の下知（engun.update は④だけ）が来ない。⑤で終点の十二m 内に着いたら打ちかかる（?k1224kza=0 で前）
      if (KZ1224A && !F.engunPushedBack && alive(F.asano2) && F.asano2.order === 'path' && F.asano2.path?.length && F.asano2.pathIdx >= F.asano2.path.length - 1) {
        const c = F.asano2.center(), l = F.asano2.path[F.asano2.path.length - 1];
        if (c && Math.hypot(c.x - l[0], c.z - l[1]) < 12) { F.asano2.order = 'attack'; F.asano2.aggro = 24; F.asano2.seekRange = 40; F.asano2.onArrive = null; }
      }
      if (rt._k826) { rt._k826.made = 3;
        if (KZ5 && rt._p7Until) for (let i = rt._p7Until.length - 1; i >= 0; i--) if (rt._p7Until[i].g.k826) rt._p7Until.splice(i, 1);
        if (!F.k826Off || (KZ5 && !(F.k826OffT > rt.t))) { F.k826Off = true; F.k826OffT = rt.t + 0.5; for (const g of rt.army.groups) if (g.k826 && !g.routed && g.count) { g.order = 'flee'; g.routed = true; g.focus = null; rt.army.routStep?.(g, 0); if (KZ5) for (const u of g.units) if (u.alive) { u.fleeing = true; u.target = null; } } } }
      // 幟は主人公が北の口に来て立てる。待つだけで最後の目標を果たさない。
      // 主人公は北の口に着いて幟の竿を土に突き立てる（櫓から撃たれながら五秒ほど留まる。着いた途端に勝ちにしない）
      // 北の塀の外から、板塀越しに竿を立てた事にしない。
      // 12/19 12:10 UTC クラウド 木津川口（徳川編）の持ち主（act bot --mobile 1157：⑤の幟の段で本人が北の柵の線 (-5,-58〜-59) に八百秒立ち、
      //   insideFort（z > -58）と幟の所まで六歩の境を毎秒行き来して竿が立たず 1080秒の時切れ〔失〕。12/19 04:49 の一本も同じ所 (-4,-58)）：
      //   柵の線の上（一歩半の内）で幟の所から七歩の内なら立てた事にする（塀の外から板越しには立てない形は同じ・?k1219kzn=0 で前）
      const KZN = !/[?&]k1219kzn=0(&|$)/.test(globalThis.location?.search || '');
      if (KZ1231JP5 && !F.jp5 && !F.shingariG && !F.shingari && !F.planted && !(F.plant > 0)) { F.jp5 = true; F.k5e = rt.stats?.kills || 0; rt.def._k652early?.(rt, { x: NGATE.x, z: NGATE.z }, 2); }
      F.plant = F.shingariG || (F.jp5 && F.k652m === 'on') ? 0 : (KZN ? (insideFort(P) || (P.z > WALL_N - 1.5 && Math.abs(P.x) < WALL_X)) && near(P, F.flagAt, 7) : insideFort(P) && near(P, F.flagAt, 6)) ? (F.plant || 0) + dt : 0;
      // 11/18 k365-cloud-39（act bot 493秒：着いて六秒なにも起きない）：竿を突き立て始めた時に台詞で知らせる
      if (F.plant > 0 && !F.plantSaid) { F.plantSaid = true; rt.say('組頭', '幟の竿を突き立てよ！　ここで踏みとどまれ', 3); }
      // 12/05 08:20 UTC クラウド 木津川口（徳川編）の持ち主（POSLOG：竿を立てた後、続きの五段（博労淵の手〜川口の船手・約二分）の間も
      //   北の口のピンと「卍の幟を立てる」の任務が残り、幟も勝ちの時まで立たなかった。bot も段の合間に幟の所へ戻って立っていた）：
      //   竿を立てた時に幟を立て、ピンを外し、任務を済にする（続きの段・勝ちの時刻・敵の数は同じ）
      if (F.plant > 5 && !F.planted) {
        F.planted = true;
        rt.objDone('main'); rt.unmark('k08');
        try { rt.scene.add(nobori(rt.world, F.flagAt.x + 2, F.flagAt.z, 'hachisuka', 7)); } catch (e) { console.warn(e); }
      }
      if (F.plant > 5 || F.planted) this.win(rt);
    }
  },
};

// bot の頭：近い敵を突き、段の行き先へ。門の段は門を打つ
k08_osaka_kizu.botBrain = (b, inp, { goTo, patientStrike }) => {
  b.botRest = false;
  inp.quickCmd = null;
  const F = b.flags, p = b.player, u = p.u;
  if (!u.alive || F.ending) return;
  // 12/20 01:55 UTC 同じ持ち主（台帳 12/19 20:40 の未・act bot --mobile 0142 の〔失〕452秒）：続きの段の行き先が北の柵の外（博労淵の方）なのに、
  //   既定の動きは砦の内から真っすぐ向かい、北の柵の際 (-12〜-20,-58) で四十秒柵越しに突き続けて場の秒も討ち取りも入らず九十秒の刻限で負けた。
  //   続きの段で行き先との間に塀がある時だけ、開いた北の口（③で破れた横の切れ目）を通す（試し役の頭だけ・?k1220kzw=0 で前）
  // 12/24 08:20 UTC 同じ持ち主（act bot --mobile 0804 の〔失〕591秒：続きの段で北の柵の内の際 (13〜24,-58)・(-8〜-13,-58) に二百六十秒立ち、柵の外の組へ押し続けた）：
  //   斬り合いの段の at は段の場（柵の線の上）で本人との間に塀が無く、北の口を回る道に入らなかった → 行き先の印（寄せる組）が立っていればそれを行き先にする（?k1224kzs=0 で前）
  if (F.planted && KZ1220W) { const mk = KZ1224S && (b.markers || []).find((m) => m.id === 'dp'), mp = mk && mk.pos(); const at = mp || F.dp?.cur?.at; if (at && (insideFort(u.pos) || insideFort(at) || u.pos.z < WALL_N) && b.army.wallBetween(u.pos, -1, at)) { goNorthTo(b, inp, goTo, at, 2); return; } }
  if (F.planted) return false;   // 幟を立てた後（続きの段の合間）は既定の動きへ譲る（幟の所へ戻って立たない）
  // 12/05 10:15 UTC クラウド 木津川口（徳川編）の持ち主（act bot --mobile POSLOG 1009 の一本：④の末に大手門の内の東の櫓 (18,-13) の板囲いの中 (17,-14) へ
  //   南の梯子の口（九十五センチ）から入り、北の幟へ押し続けて板に当たり七百秒動けず1080秒の時切れ。12/04 K113 で板囲いに当たりが付いた後の詰まり）：
  //   櫓の囲いの中にいたら、まず南の梯子の口から出る（試し役の頭だけ・櫓は四つとも向き0で口は南）
  for (const [tx, tz] of TOWER_AT) if (Math.abs(u.pos.x - tx) < 1.15 && Math.abs(u.pos.z - tz) < 1.15) {
    // 12/12 14:25 UTC 同（act bot --mobile 1416 の一本：大手門の内の東の櫓の口の外 (18,-12) で八百秒詰まり1080秒の時切れ）：南の二つの櫓は口の三歩南が大手門の脇の塀（z-10）。
    //   口を出たら（z が櫓の中心より九十センチ南）南へ押さず、塀と櫓の間を門の側（x0 の方）へ横に抜ける（試し役の頭だけ）
    if (tz === GATE.z - 3 && u.pos.z >= tz + 0.9) { goTo(p, inp, tx - Math.sign(tx) * 4, tz + 1.6, 0.3); inp.leftPressed = false; return; }
    goTo(p, inp, tx, tz + (u.pos.z < tz + 0.9 && Math.abs(u.pos.x - tx) > 0.3 ? 0.4 : 3.2), 0.3); inp.leftPressed = false; return;
  }
  inp.leftPressed = false;
  inp.k.delete('KeyW');
  if (!F.step) return;   // 戦の前の話の間は陣で聞く（先に岸へ走って鉄砲組に撃たれた）
  const gc = F.saki.center();
  // 手負いは門の前の竹束の陰まで下がり、傷が癒えてから戻る（門の前と砦の内で矢玉に討たれた。11/6 fix4 の通しで四度）
  // 11/19 01:22 クラウド持ち主（POSLOG：③で一度に二割削られ竹束の陰で命八割半まで六十秒余り休み、その間に味方が守兵を討ち切った・③の討ち取り1〜2）：③は七割で戦へ戻る（試し役の頭だけ）
  // 12/05 10:00 UTC クラウド 木津川口（徳川編）の持ち主（act bot --mobile POSLOG 6本：④で一度命四割に落ちると門の外の竹束まで六十歩下がり、八割半まで三十秒休んで戻る＝④が74〜99秒で討ち取り1〜2）：④も③と同じく七割で戦へ戻る（試し役の頭だけ）
  if (u.hp < u.maxHp * 0.45) F.botRest = true; else if (u.hp > u.maxHp * (F.step === 3 || F.step === 4 ? 0.7 : 0.85)) F.botRest = false;
  // 11/19 05:15 クラウド持ち主（POSLOG：②でくぐり戸の侍に一太刀受けて命六割を切るとすぐ竹束へ下がり、②の討ち取り0が七回続いた）：
  //   くぐり戸の組が本人の八歩内にいる間は、命四割半まで踏み留まって斬り結ぶ（試し役の頭だけ）
  const sallyNear = F.step === 2 && alive(F.sallyG) && F.sallyG.units.some((o) => fightable(o) && !o.fleeing && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 8);
  if (u.hp < u.maxHp * 0.6 && F.step === 2 && !sallyNear) F.botRest = true;
  // 共通の自動操作にも休息を伝え、性格による突進や射撃への持ち替えで退避を上書きさせない。
  b.botRest = !!F.botRest && F.step >= 2 && F.step <= 4;
  //   竹束の列（GATE.z+15）は真ん中の通り道から抜ける（斜めに下がると竹束に詰まって門の前に立ち続けた）
  //   ③④も破れた南面から竹束の陰へ。先手の八歩後ろでは前線と共に動き、北の櫓の射程内で休み続けていた。
  if (F.botRest && F.step >= 3 && F.step <= 4) {
    const rest = F.botRestAt || (F.botRestAt = { x: 0, z: 0 });
    const passing = u.pos.z < GATE.z + 16.2;
    rest.x = passing ? 0 : -8.2; rest.z = GATE.z + (passing ? 17.5 : 16.9);
    // 11/18 クラウド持ち主（act bot 331・336秒の倒れ）：④の北の口から六十歩南の竹束まで退く間に、城からの加勢に背から斬られ続けた。
    //   ④は先手が北の口に踏み留まっていれば、その六歩後ろ（門の内の弓鉄砲の十八歩より北）で息を継ぐ
    if (F.step === 4 && alive(F.saki) && F.saki.count >= 3 && u.pos.z < GATE.z) {
      const c = F.saki.center();
      if (c && Math.abs(c.x) < WALL_X - 2 && c.z < -40 && c.z > WALL_N) { rest.x = c.x; rest.z = Math.min(c.z + 6, -45); }
    }
    goNorthTo(b, inp, goTo, rest, 0.6);
    return;
  }
  //   ②は通り道の真ん中に立つと門の内の鉄砲に撃ち抜かれた（同じ通しで 111 秒に討たれた）。通り道を抜けたら西の竹束の真後ろに隠れる
  if (F.botRest && F.step === 2) {
    if (u.pos.z < GATE.z + 16.2) {
      const rest = F.botRestAt || (F.botRestAt = { x: 0, z: 0 });
      rest.x = 0; rest.z = GATE.z + 17.5;
      goNorthTo(b, inp, goTo, rest, 1); return;
    }
    goTo(p, inp, -8.2, GATE.z + 16.9, 0.6); return;
  }
  if (u.hp < u.maxHp * 0.35 && Math.hypot(u.pos.x - gc.x, u.pos.z - gc.z) > 4) { goTo(p, inp, gc.x, gc.z, 3); return; }
  // 櫓の床の上の撃ち手は地上から突けない。届かない相手の下で足を止めない。
  // 11/18 21:10 クラウド持ち主（act bot POSLOG：③で東の塀の外 (30,-20) に四十秒立ち、塀の外の敵へ寄り続けて討ち取り0）。③は砦の内の敵か四歩内の敵だけへ寄る
  const e = b.army.nearestEnemy(u, 12, (o) => fightable(o) && (F.step !== 1 || F.s1.includes(o.group) && guardsShore(o)) && (F.step !== 3 || insideFort(o.pos) || Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 4) && !o.group?.routed && !o.isStruct && o.type !== 'dummy' && Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, -1, o.pos));
  if (F.step === 1 && b.t - F.tS > 180 && shoreCanHold(F, b.t)) {
    goTo(p, inp, SHORE.x, SHORE.z, 2);
    if (e) {
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      patientStrike(p, inp, e, Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z));
    }
    return;
  }
  // 長引いた砦内では残兵を追って外へ出ず、達成に必要な持ち場を保つ。
  if (F.step === 3 && insideCanHold(F, b.t)) {
    goNorthTo(b, inp, goTo, INSIDE, 2);
    if (e) {
      const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      patientStrike(p, inp, e, d);
    }
    return;
  }
  if (F.step === 4 && northReturn(b)) {
    // 塀の外の残兵を追うと、守りを崩していても北の口の保持が始まらない。
    // 持ち場へ戻り、近くの敵にはその場で応戦する。
    goNorthTo(b, inp, goTo, NORTH_AT, 2);
    if (e) {
      const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      patientStrike(p, inp, e, d);
    }
    return;
  }
  // 11/18 クラウド持ち主（act bot 1080秒の時切れ）：③で門の外 (4,4) の竹束の脇に十五分立ち、一突きもせず。届かない敵へ寄り続けて詰まった。
  //   寄る敵が三歩より遠いまま十五秒で一歩半も動けない時は、その敵を八秒あきらめて任務の印へ歩く
  { const k = F.botStuck || (F.botStuck = { x: u.pos.x, z: u.pos.z, t: b.t, skip: 0 });
    if (Math.hypot(u.pos.x - k.x, u.pos.z - k.z) > 1.5 || !e || Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) < 3) { k.x = u.pos.x; k.z = u.pos.z; k.t = b.t; }
    else if (b.t - k.t > 15) { k.skip = b.t + 8; k.t = b.t; } }
  // 11/18 クラウド持ち主（act bot POSLOG 49〜79秒）：①で北岸の縁 (7,46) に三十秒「速0」で立ち、十二歩内の鉄砲組へ寄れず本人の討ち取り0。
  //   ①で詰まったら八秒、五歩横へずれてから岸の上 (z=38) へ上がり直す
  if (F.step === 1 && F.botStuck.skip > b.t) {
    const side = F.botStuck.side || (F.botStuck.side = u.pos.x > SHORE.x ? -1 : 1);
    // 岸に上がった後も、届かない敵を追い続けず横へ抜ける。
    const z = u.pos.z > SHORE.z + 9 ? SHORE.z + 8 : u.pos.z;
    goTo(p, inp, F.botStuck.x + side * 5, z, 1.2); return;
  }
  if (F.step === 1 && F.botStuck.skip <= b.t) F.botStuck.side = 0;
  if (e && F.step >= 1 && F.step < 5 && !(F.step >= 3 && F.botStuck.skip > b.t)) {
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    // 振りを受けてから返す（共通の patientStrike）。くじの突きでは一人も討てず、先手が崩れて負けた（11/8）
    // 刀は patientStrike の間合い（1.9m）より内へ寄る。槍と同じ 2.4m で止まると一度も斬れない。
    const attackAt = p.weapon === 'sword' ? 1.6 : 2.2;
    // 12/28 13:40 UTC クラウド持ち主（act bot 1326：②で大手門の東の端 (3,-9) に八秒、東の敵 (9,-9) へ真っすぐ歩いて門脇の板囲いの台
    //   〔yaguramon の脇の台・x±3.6〜6.2・z-12〜-8〕に当たり一歩も進めず）。台は見える当たりなので形は変えず、塀の際で台を跨ぐ時だけ台の南 (z=GATE.z+3) へ一度出る
    //   （K1228KZST・?k1228kzst=0 で前。bot の歩みだけ）
    if (KZ1228ST && d > attackAt && u.pos.z > GATE.z && u.pos.z < GATE.z + 2.6 && e.pos.z < GATE.z + 2.6) {
      const ax = Math.abs(u.pos.x), bx = Math.abs(e.pos.x), cross = Math.sign(u.pos.x) === Math.sign(e.pos.x) ? (ax < 6.7 && bx > 3 && (ax - 4.85) * (bx - 4.85) < 0) || (ax > 3 && ax < 6.7) : false;
      if (cross) { goTo(p, inp, u.pos.x, GATE.z + 3, 0.5); patientStrike(p, inp, e, d); return; }
    }
    if (d > attackAt) goTo(p, inp, e.pos.x, e.pos.z, attackAt);
    patientStrike(p, inp, e, d);
    return;
  }
  const at = (q, r = 3) => goTo(p, inp, q.x, q.z, r);
  if (F.step <= 1) { at(shoreTarget(F, u.pos)?.pos || SHORE, 2.2); return; }
  if (F.step === 2) {
    // 丸太が門に着くまでは丸太の脇について寄せ、手負いは竹束の陰へ下がる（門の前に一人で立ち続けて櫓と門の内の弓に討たれない）
    if (F.ramZ > GATE.z + 5) { at({ x: GATE.x + 2.4, z: Math.max(GATE.z + 4, F.ramZ + 1) }, 1.5); return; }
    // 扉が破れる間際は先手の後ろへ一歩引く（破れた途端に門の内の守りが打って出て、扉の前の一人が深手を負った。描かない通しで二度）
    if (F.gate.hp < F.gate.maxHp * 0.12) { at({ x: GATE.x + 3, z: GATE.z + 9 }, 1.5); return; }
    if (Math.hypot(u.pos.x - GATE.x, u.pos.z - (GATE.z + 3)) > 3) { at({ x: GATE.x, z: GATE.z + 3 }, 2); return; }
    p.yaw = Math.atan2(GATE.x - u.pos.x, GATE.z - u.pos.z);
    inp.leftPressed = Math.random() < 0.6;
    return;
  }
  if (F.step === 3) { goNorthTo(b, inp, goTo, insideTarget(F, u.pos)?.pos || INSIDE, 2.2); return; }
  if (F.step === 4) {
    const target = northTarget(F, u.pos)?.pos || NORTH_AT;
    // 加勢を迎えて門の外へ出た後も、内の守兵へは開いた北門を通って戻る。
    // 外へ出る時だけ迂回すると、帰りに北の塀へ斜めに寄って止まる。
    goNorthTo(b, inp, goTo, target, 2.2); return;
  }
  // ⑤は砦の真ん中の道を北へ（櫓の角へ真っすぐ向かって詰まらない）
  const f = F.flagAt || NGATE;
  // 11/18 09:20 クラウド持ち主（act bot 1080秒の時切れ）：⑤で大手門の内 (2,-15) に「速0」のまま二百秒立ち、幟へ歩けなかった。
  //   六秒で一歩半も動けなければ、三秒だけ六歩横へずれてから幟へ歩き直す
  { const k = F.botStuck5 || (F.botStuck5 = { x: u.pos.x, z: u.pos.z, t: b.t, until: 0, side: 1 });
    if (Math.hypot(u.pos.x - k.x, u.pos.z - k.z) > 1.5 || Math.hypot(u.pos.x - f.x, u.pos.z - f.z) < 4) { k.x = u.pos.x; k.z = u.pos.z; k.t = b.t; }
    else if (b.t - k.t > 6) { k.until = b.t + 3; k.side = -k.side; k.t = b.t; k.x = u.pos.x; k.z = u.pos.z; }
    // 11/18 21:55 クラウド持ち主（act bot 1080秒の時切れ：⑤で北東の櫓の脚 (18,-53) に五百秒、左右へ六歩ずれては同じ所へ戻った）。
    //   北の塀の際（櫓の下）で詰まった時は、北へではなく砦の真ん中の側へ四歩・幟の側へ六歩ずれる
    if (k.until > b.t) {
      const nearN = u.pos.z < WALL_N + 9, sx = nearN && Math.abs(u.pos.x - f.x) > 3 ? Math.sign(f.x - u.pos.x) : k.side;
      goTo(p, inp, Math.max(-(WALL_X - 4), Math.min(WALL_X - 4, u.pos.x + sx * 6)), nearN ? u.pos.z + 4 : u.pos.z - 2, 0.8); return; } }
  // 加勢を追って北門の外に残った場合も、塀を横切らず開いた門から幟へ戻る。
  if (u.pos.z < WALL_N || Math.abs(u.pos.x) > WALL_X) { goNorthTo(b, inp, goTo, f, 2); return; }
  if (Math.abs(u.pos.x - f.x) > 5 && u.pos.z > f.z + 8) { at({ x: f.x, z: u.pos.z - 4 }, 2); return; }
  at(f, 2);
};

// 11/18 クラウド持ち主（act bot 400秒の倒れ：④で手負いの退きが北西の隅 (-24,-58) へ押し込まれ、塀を背に三十五秒囲まれた・討ち取り0）：
//   砦の内で退く時は、東西と北の塀から六歩より内の先へは退かない（隅に背を付けず、砦の真ん中へ抜ける）
const RETREAT_WAY = { x: 0, z: 0 };
const KZ1228ST = !/[?&]k1228kzst=0(&|$)/.test(globalThis.location?.search || '');
const KZ1228RS = !/[?&]k1228kzrs=0(&|$)/.test(globalThis.location?.search || '');
k08_osaka_kizu.botRetreatWay = (b, back) => {
  const pos = b.player.u.pos;
  // 11/18 09:15 クラウド持ち主（POSLOG）：③の始めに東の柵の破れ目 (24,-31) で囲まれ、退きが柵の外の東へ抜けて (62,-35) で詰まり③を外で過ごした。柵の際（六歩の内）でも砦の内へ退く
  const nearFort = Math.abs(pos.x) < WALL_X + 6 && pos.z > WALL_N - 4 && pos.z < GATE.z + 6;
  if (!nearFort) return back;
  // 12/28 13:30 UTC クラウド持ち主（act bot 1314：②で大手門の東脇 (7,-9) に三十六秒立ち、門脇の槍組に囲まれて倒れた）：
  //   南の塀の外に居るのに退き先を砦の内（z≦WALL_N+6 側）へ寄せ、閉じた門と柵に塞がれて一歩も退けなかった。
  //   南の塀の外では砦の内へ寄せず、塀から三歩より南の側へ退く（K1228KZRS・?k1228kzrs=0 で前。bot の退きだけ）
  if (KZ1228RS && pos.z > GATE.z - 0.5) { RETREAT_WAY.x = back.x; RETREAT_WAY.z = Math.max(GATE.z + 3, back.z); return RETREAT_WAY; }
  RETREAT_WAY.x = Math.max(-(WALL_X - 6), Math.min(WALL_X - 6, back.x));
  RETREAT_WAY.z = Math.max(WALL_N + 6, back.z);
  return RETREAT_WAY;
};

const KZ1756_OFF = /[?&]k1756kz=0(&|$)/.test(globalThis.location?.search || '');
// 倒す数（kaito 11/2 O）：右上の任務の一行に「（倒した数／倒す数）」。段が進む判定と同じ数え方（stages.js）
KILLS.k08_osaka_kizu = (rt) => {
  const F = rt.flags;
  if (F.ending) return null;
  // K1756-121（文句表「①の分母が 36 から 28 に変わる」）：長引いて残してよい人数が増えても分母は替えず、増えた分を分子に足す（済む時は同じ・?k1756kz=0 で前）
  const cutK = (n0, left, keep0, keep) => { if (KZ1756_OFF) return cut(n0, left, keep); const c = cut(n0, left, keep0); if (c) c[0] = Math.min(c[1], c[0] + Math.floor(keep) - Math.floor(keep0)); return c; };
  if (F.step === 1) return cutK(F.fN, sum(F.s1, guardsShore), F.fN * 0.15, F.fN * (rt.t - F.tS > 180 ? 0.4 : 0.15));
  // 長引いた時は、残兵を追い尽くさず持ち場を保って進む。
  // その時の必要人数も実際の判定に合わせる（保持の八秒は引き続き必要）。
  // ③の長引きの区切りは段の判定と同じ百秒にする。
  if (F.step === 3) return cutK(F.gN, sum(F.s3, guardsInside), F.gN * 0.2, F.gN * (rt.t - F.tS > 100 ? 0.4 : 0.2));
  if (F.step === 4) {
    const securing = northHoldReady(rt);
    const north = cutK(F.nN, northLeft(F), Math.floor(F.nN * 0.2), securing ? F.nN * 0.5 : Math.floor(F.nN * 0.2));
    const reinforcements = cutK(F.engunN, engun.remaining(rt), Math.ceil(F.engunN * 0.3), securing ? F.engunN * 0.5 : Math.ceil(F.engunN * 0.3));
    // 城からの加勢も退けるまで④は続く。守兵だけを数えて達成済みに見せない。
    if (north && reinforcements) return [north[0] + reinforcements[0], north[1] + reinforcements[1]];
    return north || reinforcements;
  }
  return null;
};
// 戦の進行の札（段）：F.step の 1〜5（五つ。史実の時刻の順。goals5.js が「敵を何人討つ」で埋めない）
setStages('k08_osaka_kizu', [['入り江を渡り、岸の鉄砲組を討つ', 1], ['砦の大手門を味方と打ち破る', 2], ['砦の内へ入り、明石の守兵を討つ', 3], ['砦の北の口で明石全延の組を追い払う', 4], ['砦の北の口に卍の幟を立てる', 5]]);

export { k08_osaka_kizu };
// 12/25 KZ1225W2：戦の中で一人目を作って跳ねた三つの姿の見本を支度で作り、形をつかむ（上の setup の注を見よ）
function warmKizu(rt) {
  const A = rt.army; if (!A?.addUnit) return;
  const H = rt._kzWarm || (rt._kzWarm = []);
  const grab = (root) => root?.traverse?.((o) => { if (o.geometry) H.push(o.geometry); const L = o.userData?.lod; if (Array.isArray(L)) for (const q of L) if (q?.isBufferGeometry) H.push(q); });
  const rows = [
    { team: 1, faction: 'toyotomi', o: { type: 'samurai', flag: TOYO.flag, armor: TOYO.armor, lace: TOYO.lace } },
    { team: 1, faction: 'toyotomi', o: { type: 'ashigaru', flag: TOYO.flag, armor: TOYO.armor, lace: TOYO.lace, flagScale: 2.1 } },
    { team: 0, faction: 'asano', o: { type: 'cavalry', flag: 'asano', armor: ASANO.armor, mon: 'asano' } },
    { team: 0, faction: 'hachisuka', o: { type: 'cavalry', flag: 'hachisuka', armor: 0x4a3222, mon: 'hachisuka' } },
  ];
  for (const r of rows) {
    const g = new KzGroup({ team: r.team, faction: r.faction, name: '', order: 'hold', anchor: { x: 0, z: 0 }, facing: 0, morale: 100 });
    let u = null;
    try {
      u = A.addUnit(g, { x: 0, z: 0, ...r.o });
      grab(u.mesh); grab(u.horse);
      const st = u.horse?.userData?.style;
      if (st) for (const C of KZ_COATS) if (C.w > 0 && C.coat !== st.coat) { try { grab(kzBuildHorse({ ...st, coat: C.coat, mane: C.mane, points: C.points })); } catch (e) { /* 戦の中で作る */ } }
    } finally {
      if (u) { if (u.mesh) A.scene.remove(u.mesh); if (u.horse?.parent) u.horse.parent.remove(u.horse); const j = A.units.indexOf(u); if (j >= 0) A.units.splice(j, 1); Object.assign(u, { gone: true, alive: false, group: null }); }
      g.units.length = 0;
      const i = A.groups.indexOf(g); if (i >= 0) A.groups.splice(i, 1);
    }
  }
}
export default k08_osaka_kizu;
// K652②（11/25 Sanae）：勝った後の史実の続きの段。tokugawa_more.js
import { moreSteps, MORE } from './tokugawa_more.js';
// 続きの段の刻限後は攻撃を解いて退く。蔵の守兵が次の段まで斬り続けるのを防ぐ。
// 続きの各段はその場で迎え撃つ。前の敵を追った後も古い持ち場へ戻る間に刻限で負けないよう、交戦の猶予を設ける。
// 12/08 クラウド長 K823（木津川口の15分設計の十任務・一戦12分以上・K804「15分くらいでいい」）：前は続きの段の刻限が4〜7分の頃の六十秒で、戦が約六分で終わった。
//   続きの段（博労淵・明石の戻り・櫓・火薬の蔵・船手）の後に設計 M9（北の口で隊列を整え、城からの加勢を受ける）を足し、刻限を九十秒に（寄せを討ち切る間を残す）。?kizu15=0 で前
// 12/12 クラウド 木津川口（徳川編）の持ち主（全アカウント最優先・重さ）：iPhone 高 120秒の一コマで、門の前の竹束六つ（近い形 一つ 10,612 三角）を
//   一つずつ六回描いていた（影も六回）。同じ形・同じ材質なので、遠近の段ごとに一つの InstancedMesh（六つ）にまとめ、一つの LOD で描く（置き場・向き・当たり・見た目は同じ）。?k1212kt=0 で前
function kizuTabaAdd(rt, tb, cz) {
  if (!tb.length) return;
  const one = typeof location !== 'undefined' && /[?&]k1212kt=0(&|$)/.test(location.search);
  if (one || !tb.every((m) => m.userData?.k08tabaProxy || (m.isLOD && m.levels.length === tb[0].levels.length))) { for (const m of tb) if (!m.userData?.k08tabaProxy) rt.scene.add(m); return; }
  const lod = new THREE.LOD(); lod.position.set(0, 0, cz); lod.name = '竹束の束';
  const off = new THREE.Matrix4().makeTranslation(0, 0, -cz), m4 = new THREE.Matrix4();
  for (const m of tb) m.updateMatrix();
  tb[0].levels.forEach((lv, k) => {
    const src = lv.object, im = new THREE.InstancedMesh(src.geometry, src.material, tb.length);
    tb.forEach((m, i) => { m4.multiplyMatrices(off, m.matrix); im.setMatrixAt(i, m4); });
    im.castShadow = src.castShadow; im.receiveShadow = src.receiveShadow; im.computeBoundingSphere();
    lod.addLevel(im, lv.distance);
  });
  rt.scene.add(lod);
}
const KIZU15 = typeof location === 'undefined' || !/[?&]kizu15=0(&|$)/.test(location.search);
const KZ_S = (n) => ({ type: 'samurai', n }), KZ_A = (n) => ({ type: 'ashigaru', n }), KZ_G = (n) => ({ type: 'gun', n }), KZ_B = (n) => ({ type: 'bow', n });
const KIZU15_ROWS = [
  { rest: [['蜂須賀至鎮', '組を北の口へ戻し、隊列を整えよ。城から加勢が来るぞ']] },
  { fight: { title: '城からの加勢', sub: '大坂城から出た豊臣の手', obj: '北の口で隊列を組み、城からの加勢を押し返せ',
    say: [['豊臣の侍', '木津の砦を奪い返せ。蜂須賀を川へ追い落とせ！']],
    foes: [{ name: '城からの加勢', list: [KZ_S(3), KZ_A(12)], hunt: true }],
    later: [{ t: 35, whenClear: true, say: ['至鎮の使番', '加勢の後ろに鉄砲組。槍を揃えて押せ！'], foes: [{ name: '加勢の鉄砲組', list: [KZ_S(1), KZ_A(5), KZ_G(4)], dir: 0.5, hunt: true }] }] } },
];
const KIZU15_EN = [
  ['組を北の口へ戻し、隊列を整えよ。城から加勢が来るぞ', 'Bring the squads back to the north gate and form up. Reinforcements are coming from the castle.'],
  ['城からの加勢', 'Reinforcements from the castle'], ['大坂城から出た豊臣の手', 'Toyotomi troops out of Osaka Castle'], ['北の口で隊列を組み、城からの加勢を押し返せ', 'Form up at the north gate and push back the castle reinforcements'],
  ['木津の砦を奪い返せ。蜂須賀を川へ追い落とせ！', 'Retake the Kizu fort. Drive Hachisuka into the river!'], ['加勢の後ろに鉄砲組。槍を揃えて押せ！', 'Gunners behind them. Spears together, push!'], ['加勢の鉄砲組', 'Reinforcement gunners'],
  ['大手門を破り、砦の内の明石の守兵を討つ', 'Break the main gate and cut down the Akashi garrison inside the fort'], ['寄せ返す豊臣の手と城の逆寄せを討ち払う', 'Cut down the Toyotomi troops striking back and the counterattack from the castle'],
];
const KIZU_LIM = KIZU15 ? 90 : 60;
// 遠くから歩く新手の猶予が続いても、各段は交戦の刻限で区切る（チャッピー 12/08 の hardLimit）。
// 決められた寄せを退けた後の補充を止め、残る新手は先の組を退け次第出す。
moreSteps(k08_osaka_kizu, { ...MORE.k08_osaka_kizu, followPlayer: true, noRefill: true, limit: KIZU_LIM, hardLimit: true,
  ...(KIZU15 ? { en: [...(MORE.k08_osaka_kizu.en || []), ...KIZU15_EN] } : {}),
  rows: [...MORE.k08_osaka_kizu.rows, ...(KIZU15 ? KIZU15_ROWS : [])].map(row => row.fight ? { ...row, fight: { ...row.fight, limit: KIZU_LIM, max: KIZU_LIM, later: (row.fight.later || []).map(w => ({ ...w, whenClear: true })) } } : row),
  timeoutFlee: true, onStart: (rt) => { for (const g of rt.army.groups) if (g.team === 1) flee(g); } });
// 12/08 クラウド長 K823：続きの段を延ばした後、act bot 携帯が幟の後の『川口の船手』の鉄砲に705秒で倒れ〔失〕（主の任務の幟は立て済み）。
//   岐阜（b_k03_gifu.js）と同じく、続きの段（k652m）の間だけ本人の命の下限を一割二分に（一撃で倒れない。敵の数・強さは同じ）。?kizu15=0 で前
const KZ1223R = !/[?&]k1223kzr=0(&|$)/.test(globalThis.location?.search || '');
const KZ1223P = !/[?&]k1223kzp=0(&|$)/.test(globalThis.location?.search || '');
const KZ1224J = !/[?&]k1224kzj=0(&|$)/.test(globalThis.location?.search || '');
function kizuJoin(rt) {
  const P = rt.player.u.pos, W = rt.world, A = rt.army;
  for (const g of rt.flags.dp?.cur?.groups || []) {
    if (!g || g.routed || !g.units) continue;
    const L = g.units.filter((u) => u.alive && !u.gone && !u.fleeing && !u.dying && !u.perch && !u.isStruct);
    if (L.length < 3) continue;
    const xs = L.map((u) => u.pos.x).sort((a, b) => a - b), zs = L.map((u) => u.pos.z).sort((a, b) => a - b);
    const mx = xs[L.length >> 1], mz = zs[L.length >> 1];
    let dx = mx - P.x, dz = mz - P.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    let k = 0;
    for (const u of L) {
      if (Math.hypot(u.pos.x - mx, u.pos.z - mz) < 40 || !u.offscreen || inViewSpot(rt, u.pos.x, u.pos.z, 2)) continue;
      const tx = mx + dx * 3 + (k % 3 - 1) * 1.2, tz = mz + dz * 3 + ((k / 3) | 0) * 1.2; k++;
      if (inViewSpot(rt, tx, tz, 2)) continue;
      try { if (A.wallBetween?.({ x: mx, z: mz }, -1, { x: tx, z: tz })) continue; } catch (e) { continue; }
      u.pos.x = tx; u.pos.z = tz; if (W.heightAt) u.pos.y = W.heightAt(tx, tz);
      if (u.vel) { u.vel.x = 0; u.vel.z = 0; }
      u.warpedOnce = true;   // 画面の外で寄せた（見張りの「一息で飛んだ」に数えない・田野・小谷と同じ）
      if (u.mesh) u.mesh.position.copy(u.pos);
      rt.flags._kzJoinN = (rt.flags._kzJoinN || 0) + 1;
    }
  }
}
function kizuRoom(rt, lim) {
  let alive = 0;
  for (const u of rt.army.units) if (u.alive && !u.gone && !u.isPlayer) alive++;
  const want = alive - lim;
  if (want <= 0) return 0;
  const me = rt.player.u, P = me.pos, cur = new Set(rt.flags.dp?.cur?.groups || []), pick = [];
  for (const u of rt.army.units) {
    if (!u.alive || u.gone || u.isPlayer || u.name || u.type === 'busho' || u.isStruct || u.civ || u.keep || u.mustLive || u.invuln || u.isStandard || u.atk || u.swing || u.target) continue;
    const g = u.group; if (!g || g.isPlayerSquad || g.isRunner || cur.has(g) || g.k08Hold) continue;
    const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z);
    if (d < 90 || (!u.offscreen && (u.camD ?? 0) < 90)) continue;
    pick.push([u, d + (u.fleeing || g.routed ? 5000 : 0) + (u.team === me.team ? 1000 : 0)]);
  }
  pick.sort((a, b) => b[1] - a[1]);
  let freed = 0;
  for (const [u] of pick) { if (freed >= want) break; if (kzSeen(rt, u)) continue; rt.army.despawn(u); freed++; }
  rt.flags._kzRoomN = (rt.flags._kzRoomN || 0) + freed;
  return freed;
}
if (KIZU15) {
  const up0 = k08_osaka_kizu.update;
  k08_osaka_kizu.update = function (rt, dt) {
    const r = up0.call(this, rt, dt);
    const P = rt.player?.u, F = rt.flags;
    if (P) {
      // 12/12 20:30 UTC クラウド 木津川口（徳川編）の持ち主（台帳 17:35 の未「『明石の手』が七十m 東に湧いて動かず九十秒で〔失〕」）：act bot --mobile 描かず 2006 の罠で、
      //   共通の波待ち（wave_gather.js・二十人に足りない組を出所で最長二十四秒 hold）が続きの段の寄せ（明石の手 十・明石の殿 八）を止めていた（478〜502秒・513〜538秒）。
      //   続きの段は刻限九十秒で、寄せは一組ずつ本人へ来る段なので、その段の組だけ待たせない（k781solo。数・強さ・出所・寄せ方は同じ）。?k1212kz9=0 で前
      if (F.k652m === 'on' && KZ9) for (const g of F.dp?.cur?.groups || []) if (g && !g.k781solo) g.k781solo = true;
      // 12/12 23:20 UTC クラウド 木津川口（徳川編）の持ち主（台帳 22:15 の未・act bot 2200 の〔失〕と 2258 の POSLOG 三本）：続きの段『堤の櫓』の『櫓の守兵』（鉄砲七・本人を追わない組）が
      //   本人の二十〜四十m 先に据わって撃ち、本人が寄らずに二十秒を越えて立つと、共通の K780（b_depth.js・立ったままの秒は場に数えない）が場の秒を止め、九十秒の刻限で〔失〕になった。
      //   続きの段で本人が十二秒より長く一歩も動かず、十二m 内に敵が居ない時だけ、その段の本人を追わない組を本人へ向ける（数・強さ・出所は同じ）。?k1212kz10=0 で前
      if (F.k652m === 'on' && F.dp?.cur?.s?.kind === 'fight' && P.alive && KZ10 && (F._kz10T = (F._kz10T || 0) - dt) <= 0) {
        F._kz10T = 1;
        const ip = rt._idleP;
        if (ip && rt.t - ip.t > 12 && !rt.army.units.some((x) => x.alive && x.team === 1 && !x.isStruct && !x.fleeing && Math.abs(x.pos.x - P.pos.x) < 12 && Math.abs(x.pos.z - P.pos.z) < 12)) {
          for (const g of F.dp.cur.groups || []) if (g && g.count && !g.routed && g.focus !== P && !g.units.some((x) => x.perch)) g.focus = P;
        }
      }
      // 12/26 01:50 UTC クラウド 木津川口（徳川編）の一時間の持ち主（act bot --mobile 描かず 0128 の一本〔失〕360秒）：続きの段『明石全登の戻り』で
      //   印は始めから「持ち場」(-3,-78)（段の組が出た所で崩れた扱い）、本人はその印の上に八十七秒立ったが、本人の四十m 内に戦える敵は一人も来ず
      //   （後の寄せは遠くに立つか出ないまま）、共通の K1211C の「自分の足で来て十秒」も立った後は数えられず、刻切れで「持ち場の務めを果たせず」になった。
      //   続きの斬り合いの段で、本人が持ち場の印の十八m 内に居て、四十m 内に戦える豊臣方が一人も居ないまま二十秒たてば、場を取った事にする
      //   （C.clearT＝十・敵の数・強さ・寄せ方・刻限は同じ。敵が来れば数え直す）。?k1226kzs=0 で前
      if (F.k652m === 'on' && KZ1226S && P.alive && F.dp?.cur?.s?.kind === 'fight' && (F._kzST = (F._kzST || 0) - dt) <= 0) {
        F._kzST = 1;
        const C = F.dp.cur;
        if (C.at && Math.hypot(P.pos.x - C.at.x, P.pos.z - C.at.z) < 18 && (C.clearT || 0) < 10
          && !rt.army.units.some((x) => x.alive && x.team === 1 && !x.isStruct && !x.fleeing && !x.civ && Math.abs(x.pos.x - P.pos.x) < 40 && Math.abs(x.pos.z - P.pos.z) < 40 && Math.hypot(x.pos.x - P.pos.x, x.pos.z - P.pos.z) < 40)) {
          if ((C._kzEmpty = (C._kzEmpty || 0) + 1) >= 20) C.clearT = 10;
        } else C._kzEmpty = 0;
      }
      // 12/23 09:10 UTC クラウド 木津川口（徳川編）の一時間の持ち主（台帳 08:30 の未・act bot --mobile 描かず POSLOG_X 0851 の〔失〕：続きの段の『博労淵の新手』『明石の手』が
      //   十四〜二十三人の表なのに二人ずつしか立たず（K1270 の本物の兵の上限 百五十に、退いた砦の守兵と外の備が詰まっていた＝units.js spawnSteps が名の無い兵を削る）、
      //   二人の組は出た一コマで崩れた扱い（b_depth の spent）になり段が零秒で済み、本人は寄せの来ない持ち場に立ったまま K780 で負けた）：
      //   信貴山と同じく、続きの段の間は本人から九十m 先・画面の外で斬り合っていない兵（退いた者を先に）を遠景へ退かせ、段の寄せの枠（三十）を空ける（討ち取りに数えない・数・強さ・出所は同じ）。?k1223kzr=0 で前
      if (F.k652m === 'on' && KZ1223R && REALCAP_Q && rt.army?.despawn && (F._kzRoomT = (F._kzRoomT || 0) - dt) <= 0) { F._kzRoomT = 0.5; kizuRoom(rt, REALCAP_Q - 30); }
      // 12/24 05:10 UTC クラウド 木津川口（徳川編）の一時間の持ち主（04:38 の回・台帳 01:30 の未「『明石の殿』に着いても何も起きない」）：act bot --mobile 描かず POSLOG 0446 三本で、
      //   続きの段の寄せ（博労淵の新手・明石の手・明石の殿・船手の槍組）は、先に立つ二人だけ百二十m 先の出所に残り、残り（一コマ二人ずつの湧き）は六十〜百四十m 手前の塊に立った
      //   （例 明石の殿 (-109,-96) の二人と (-40,-100) の五人）。組の真ん中（印のピン）は二つの間の誰も居ない所になり、塊が崩れた後も残る二人で段が済まず、本人はピンへ歩いて何も起きなかった。
      //   続きの段の間だけ、塊の真ん中から四十m 離れて画面の外に居る兵を、塊の向こう（本人から見て後ろ）三m の見えない所へ寄せる（数・強さ・出所は同じ）。?k1224kzj=0 で前
      if (F.k652m === 'on' && KZ1224J && (F._kzJT = (F._kzJT || 0) - dt) <= 0) { F._kzJT = 1; kizuJoin(rt); }
      // 12/23 14:55 UTC クラウド 木津川口（徳川編）の一時間の持ち主（14:38 の回・act bot --mobile 描かず POSLOG 1432 の〔失〕二本）：
      //   ①続きの段『明石の殿』『博労淵の新手』（本人へ寄せる組）が北の柵（z−58）の外 (-12〜-28,-63) に着いて柵越しに止まり、砦の内の本人 (-18,-55) と
      //   六十秒向き合ったまま斬り合えず（討0）K780 で負けた → 柵を挟んで四十五m 内に止まった段の組は、開いた北の口（x0）を回って本人へ寄せる（数・強さ・出所は同じ）
      //   ②『蔵の守り』が本人の所 (21,-137) へ寄せて来て、本人が立ったまま斬り合ううちに味方が組を崩し切ると、本人は既に二十秒立っていたので
      //   K1211C の「場に自分の足で来て十秒」が数えられず、敵の居ない持ち場で刻限まで立って負けた → 全戦共通の b_depth.js（K1223CLR）で直す。①は ?k1223kzp=0 で前
      if (F.k652m === 'on' && KZ1223P && P.alive && F.dp?.cur) {
        const C = F.dp.cur;
        if ((F._kzGateT = (F._kzGateT || 0) - dt) <= 0) {
          F._kzGateT = 1;
          const pin = insideFort(P.pos);
          for (const g of C.groups || []) {
            if (!g || !g.count || g.routed || g.order === 'path' || g._kzGateUntil > rt.t || g.units.some((x) => x.perch)) continue;
            const c = g.center(); if (!c) continue;
            if (Math.hypot(c.x - P.pos.x, c.z - P.pos.z) > 45 || insideFort(c) === pin || !rt.army.wallBetween(c, -1, P.pos)) continue;
            const out = [NGATE.x, NGATE.z - 7], inn = [NGATE.x, NGATE.z + 7];
            g._kzGateUntil = rt.t + 25; g.focus = null;
            g.order = 'path'; g.path = pin ? [out, inn] : [inn, out]; g.pathIdx = 0;
            g.onArrive = (gg) => { gg.order = 'attack'; gg.aggro = Math.max(gg.aggro || 0, 24); gg.seekRange = Math.max(gg.seekRange || 0, 30); if (rt.player?.u?.alive) gg.focus = rt.player.u; };
          }
        }
      }
      if (F.k652m === 'on') { if (!(P.hpFloor > 0)) { P.hpFloor = 0.12; F._kz15Floor = true; } }
      // 12/12 クラウド 木津川口（徳川編）の持ち主（act bot --mobile POSLOG 1706 の2本）：続きの段が済んだ刻に共通の逆寄せ（k780_jikan.js）が
      //   命の下限を二割に上げて前の一割二分を預かるのに、ここで下限を0へ戻し、逆寄せの間ずっと下限が無く（命二割二分〜二割五分まで削られた）、
      //   逆寄せの後は預けた一割二分が戻って戦の終わりまで残った → 自分の一割二分の時だけ外し、逆寄せの預かりも0にする
      else if (F._kz15Floor) { F._kz15Floor = false; const J = rt._k780j; if (J && J.floor0 === 0.12) J.floor0 = 0; if (P.hpFloor === 0.12) P.hpFloor = 0; }
      // 12/12 14:55 UTC クラウド 木津川口（徳川編）の持ち主（act bot --mobile 1435 の一本：続きの段で『明石の殿』の侍・足軽に一歩内で囲まれ三秒で命79→0・481秒で倒れた）：
      //   続きの段（幟の後）で命三割半を切った時だけ、本人を狙う敵は近い一人だけ残し、ほかは味方と組ませる（③④の thinMob と同じ手・敵の数・強さは同じ）。?k1212kz6=0 で前
      if (F.planted && P.alive && P.hp < P.maxHp * 0.35 && (F.mobTm = (F.mobTm || 0) - dt) <= 0 && !/[?&]k1212kz6=0(&|$)/.test(globalThis.location?.search || '')) { F.mobTm = 0.5; thinMob(rt); }
    }
    return r;
  };
}

// kaito 12/11（kaito_play_1211.md 17）：本人が段で何もしていなければ段を進めない（k1211_jibun.js・?k1211_17=0 で前）
import { jibunGate } from './k1211_jibun.js';
import { kStep } from './setup_steps.js';
import { allyGroupK, enemyGroupK } from './bhelp.js';
import { finalizeSimpleBatchK } from './props.js';
// 12/25 11:05 UTC クラウド 木津川口（徳川編）の一時間の持ち主（K1497 kaito 12/25「走っただけでミッションクリア」・CLAUDE.md「任務は本人がやらないと進まない」）：
//   前は ok（岸に八秒・大手門に着いた・砦の内に入った・北の口に着いた）と印に着いただけ（clearOnly 無し）で段の〔済〕が出た＝歩いて着くだけで①〜④が済む道があった。
//   → 着いた上で、その段で本人が二人討つ・刃を六秒振る（場に居て）・着いた後 四十五m 内に戦える敵が十秒いない（味方が討ち尽くした時の行き止まり除け）のどれかまで預かる
//   （鴫野の clearOnly と同じ共通の口。段の判定・敵の数と強さは同じ）。?k1225kzk=0 で前
const KZ1225K = !/[?&]k1225kzk=0(&|$)/.test(globalThis.location?.search || '');
const kzAt = (rt, n) => { const F = rt.flags; return n === 1 ? F.shoreHeld > 8 : n === 2 ? !!F.gateJoined : n === 3 ? !!F.insideJoined : n === 4 ? !!F.northJoined : false; };
// 1/2 05:50 UTC クラウド 木津川口（徳川編）の一時間の持ち主（act bot --mobile 描かず 0527：②で丸太の組と先手が門を破ったが、本人は②で一人も討たず（討4 は①の分）、
//   門の前 (2,-1) に立ったまま 215〜855秒『100／100』で段が進まず時切れ〔失〕）：根＝共通の預かり（k1211_jibun.js）の「行き先に着いた」は赤くない印しか数えず、
//   ②の印（砦の大手門）は赤なので、門が破れた後は着いた事にならず、四十五m 内に敵が十秒いない抜け道（clear）も掛からなかった。
//   門が破れた後の②だけ、門の前を行き先に数える（clear の十秒＝四十五m 内に戦える敵が居ない時だけ進む形は同じ・討つ数・兵・段は触らない）。?k0102kzsp=0 で前
const KZ0102SP = !/[?&]k0102kzsp=0(&|$)/.test(globalThis.location?.search || '');
const KZ_GSPOT = { x: GATE.x, z: GATE.z + 4 };   // 毎コマ new しない
// 1/2 08:35 UTC クラウド 木津川口（徳川編）の一時間の持ち主（act bot --mobile 描かず 0816：④で北の口の守兵が討ち尽くされ、明石全延の組は討てない全延一人（invuln・noTarget）だけが
//   五十一m 東に残り、本人は北の口 (2,-52) で北の口を押さえたまま（northHeld 117秒）306秒から独り548秒・855秒に任務失敗）：根は②と同じ＝④の印（明石全延の組）は赤いので
//   「行き先に着いた」にならず、四十五m 内に戦える敵が十秒いない抜け道（clear）も掛からなかった。北の口に着いた後（northJoined）の④だけ、北の口を行き先に数える
//   （clear の十秒＝四十五m 内に戦える敵が居ない時だけ進む形は同じ・討つ数・兵・段は触らない）。?k0102kzn4=0 で前
const KZ0102N4 = !/[?&]k0102kzn4=0(&|$)/.test(globalThis.location?.search || '');
const KZ_NSPOT = { x: NORTH_AT.x, z: NORTH_AT.z, r: 12 };   // 毎コマ new しない（北の口を押さえる northHeld の十六m と揃える）
const kzSpot = (rt, n) => { const G = rt.flags?.gate; return KZ0102SP && n === 2 && G && (!G.alive || G.hp <= 0) ? KZ_GSPOT : KZ0102N4 && n === 4 && rt.flags?.northJoined ? KZ_NSPOT : null; };
jibunGate(k08_osaka_kizu, KZ1225K ? { calls: ['stage2', 'stage3', 'stage4', 'stage5'], clearOnly: true, need: 2, did: kzAt, spot: kzSpot } : { calls: ['stage2', 'stage3', 'stage4', 'stage5'], ok: kzAt });

// 1/2 05:40 UTC クラウド 木津川口（徳川編）の一時間の持ち主（物差し⑥・描く act bot --mobile 0353『勝ち負けが決まった所』：冬の水面と右の岸の幟だけで、
//   本人は画面の下の端に頭が切れ、締めの台詞の城も囲む陣も映らなかった）：根＝城と陣へ目を向けるのは win（幟を立てた刻）の一度だけで、その後の共通の逆寄せ（k780・五分ほど）の
//   最後の波を追った向きのまま本当の締め（finish）に入っていた。勝って締まる刻（onFinish）にもう一度だけ、本人と目を囲む陣の方（東北東）へ向け、目線の上下を始めの高さに戻す。
//   毎コマの仕事は無し（一度だけ）。字・兵・段は触らない。?k0102kzev=0 で前
if (!/[?&]k0102kzev=0(&|$)/.test(globalThis.location?.search || '')) k08_osaka_kizu.onFinish = (rt, info) => {
  const F = rt.flags, pl = rt.player, u = pl?.u;
  if (info?.down || !F?.ending || rt.tracker?.main !== true || !u || u.alive === false) return;
  const p = u.pos;
  pl.yaw = u.heading = Math.atan2(110 - p.x, -140 - p.z); pl.camYawOff = 0; pl.pitch = -0.12;
  if (F.osakaFar) F.osakaFar.group.visible = true;
};
// 12/12 16:30 UTC クラウド 木津川口（徳川編）の持ち主（重さ・全アカウント最優先 kaito 12/12・_f19 描かず iPhone 見なし）：
//   布陣の足す備（fujin_fill_data.js）の大将三人を、その場で一人目を作り 15〜33ms（18秒 徳川家康 26ms・19秒 森忠政 15ms・110秒 前田利常 33ms＝その一コマ 51ms）。
//   支度で見本を一度作って形と馬をつかむ（army_reserve.js warmNamedLater の _warmOnly＝表の大将と同じ道。姿・数・出る刻は同じ）。?apx k1212kzw0 で前
if (!globalThis.__apx?.k1212kzw0) k08_osaka_kizu.namedLater = ['徳川家康', '森忠政', '前田利常'].map((name) => ({ type: 'busho', team: 0, faction: 'hachisuka', _warmOnly: true, o: { name, _fjLeader: true } }));

// 12/12 18:50 UTC クラウド 木津川口（徳川編）の持ち主（物差し 12/12 問い1「任務は一戦に3〜6つ」・act bot 1833 で札が十二＝幟の後の続きの段が六つ〔火薬の蔵 9秒・船手 6秒〕）：
//   共通の部品 k1212_mono.js で六つの任務にまとめる（段の判定・ピン・敵の数と動きは変えず、札の字と id だけ。?k1212mono=0 で前）
// 12/25 16:40 UTC クラウド 木津川口（徳川編）の一時間の持ち主（K1497 kaito 12/25「チェックマークが頻繁に現れると簡単すぎて離脱される」・act bot --mobile 1627：
//   右上の〔済〕が 81・137・176・226・439・516秒の六つ＝②大手門→③砦の内が 39秒・③→④が 50秒ごとに刻まれ、討ちは 7・13 人）：
//   ②大手門と③砦の内を一つの任務「大手門を破り、砦の内の明石の守兵を討つ」に、⑤寄せ返す豊臣の手と⑥城からの逆寄せを一つにまとめ、〔済〕を四つ（＋波の侍大将）へ減らす
//   （段の判定・ピン・敵の数と強さ・刻は同じ。札の字と id だけ）。?k1225kzm=0 で前
const KZ1225M = !/[?&]k1225kzm=0(&|$)/.test(globalThis.location?.search || '');
k08_osaka_kizu.missionGroups = KZ1225M ? [
  [/入り江/, '入り江を渡り、岸の鉄砲組を討つ'],
  [/大手門|明石の守兵/, '大手門を破り、砦の内の明石の守兵を討つ'],
  [/明石全延|卍の幟/, '北の口で明石全延を追い払い、幟を立てる'],
  [/博労淵|明石の手|岸の櫓|火薬の蔵|船手|隊列を組み|取って返す/, '寄せ返す豊臣の手と城の逆寄せを討ち払う'],
] : [
  [/入り江/, '入り江を渡り、岸の鉄砲組を討つ'],
  [/大手門/, '砦の大手門を味方と打ち破る'],
  [/明石の守兵/, '砦の内へ入り、明石の守兵を討つ'],
  [/明石全延|卍の幟/, '北の口で明石全延を追い払い、幟を立てる'],
  [/博労淵|明石の手|岸の櫓|火薬の蔵|船手/, '砦へ寄せ返す豊臣の手を討ち払う'],
  [/隊列を組み|取って返す/, '北の口で城からの逆寄せを押し返す'],
];
// 同（18:55 UTC）：まとめた五つ目（寄せ返す豊臣の手）は中の五つの段ごとに〔済〕→同じ札が出直していた（act bot 1840）→逆寄せに替わる時に済にする
k08_osaka_kizu.monoKeepOpen = KZ1225M ? ['mono1', 'mono3'] : ['mono4'];
// 12/26 10:15 UTC クラウド 木津川口（徳川編）の一時間の持ち主（act bot --mobile 0946：達成で締まった時、右上の④「寄せ返す豊臣の手と城の逆寄せを討ち払う」だけ
//   〔済〕が付かずに残り、勝ったのに果たせなかった任務に見えた〔⑤侍大将は〔済〕〕）：逆寄せの締め（共通の k780Resume の口）で、開いたままのまとめた任務も済にする。
//   〔済〕の出る刻は侍大将と同じ一度なので印の数は増えない。続ける・締める道は同じ（false を返す）。?k1226kzfd=0 で前
if (!/[?&]k1226kzfd=0(&|$)/.test(globalThis.location?.search || '')) k08_osaka_kizu.k780Resume = (rt) => {
  for (const o of rt.objectives || []) if (k08_osaka_kizu.monoKeepOpen.includes(o.id) && o.state !== 'done' && o.state !== 'fail') o.state = 'done';
  return false;
};
// 12/12 21:55 UTC クラウド 木津川口（徳川編）の持ち主（重さ・全アカウントの最優先）：砦の四隅の物見櫓の中を、本人が寄った時に一棟ずつ組んでいた
//   （描かず iPhone 見なし 800秒：167秒 (18,-13) 88ms・182秒 23ms・188秒 27ms・206秒 21ms）→ 四つを読み込みの間に組む（naka.js nakaPrepare・?nonakapre で前）
k08_osaka_kizu.nakaPre = [[18, -13], [18, -54], [-18, -54], [-18, -13]];
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名
addMeisho(k08_osaka_kizu, [['木津川口の砦', FORT], ['博労淵への口', NGATE]]);
// 12/24 07:05 UTC クラウド 木津川口（徳川編）の持ち主（act bot --mobile 描かず 0642：終の逆寄せ六波・二十五人ずつが九十五m 先から寄るが、
//   北の口の手前の味方の組と斬り合って崩れ、455〜660秒の四波で本人の討ち取り0・本人は五十九秒立ったまま＝天王寺砦・賤ヶ岳と同じ形）：
//   共通の口（k780_jikan の def.k780FocusMe）で、波が本人の五十m 内に着いた後、本人が波の四分の一を討つまでは寄せる的を本人に。
//   本人の五m 内に波の兵が五人より多い時・本人を狙う兵が四人に達した時は外す（天王寺砦の K1219FM・K1223TW と同じ）。数・強さ・出所は同じ。?k1224kzf=0 で前
// 12/25 03:50 UTC クラウド 木津川口（徳川編）の一時間の持ち主（act bot --mobile 描かず POSLOG 0330 二本・0323 の一本：逆寄せの記録が 634:退・725:退・535 で締め＝
//   命が二割二分を切った組頭の『退け』で、四本に三本が共通の十二分（JIKAN.MIN）に届かず九〜十一分で終わった。逆寄せの間は戦の update が止まり（jikanFrozen）、
//   続きの段の thinMob（命三割半を切ったら本人を狙う敵を近い一人だけ残す）が回らない）：逆寄せの間も毎コマの口（k780HoldTick）で thinMob を〇・五秒ごとに回す
//   （本人の命が六割半を切った時だけ・敵の数・強さ・波の寄せ方は同じ）。?k1225kzt=0 で前
const KZ1225T = !/[?&]k1225kzt=0(&|$)/.test(globalThis.location?.search || '');
// 12/25 09:20 UTC クラウド 木津川口（徳川編）の一時間の持ち主（act bot --mobile 0707：逆寄せ八波の間に命が戻らず、足軽の刃が積もって 557秒に『退』で締め＝十二分に届かない）：
//   伊賀・大坂（b_iga K1219IGAREST・b_osaka）と同じく、波と波の間（gap）だけ本人が息を整え、命を七割まで毎秒六分ずつ、波の中は四割半まで毎秒二分半戻す（敵の数・強さ・波の寄せ方は同じ）。?k1225kzy=0 で前
const KZ1225Y = !/[?&]k1225kzy=0(&|$)/.test(globalThis.location?.search || '');
if (KZ1225T) k08_osaka_kizu.k780HoldTick = (rt, dt) => {
  if (KZ1225Q && !rt.over) kzSquadTick(rt, dt);
  const F = rt.flags, P = rt.player?.u;
  const J = rt._k780j;
  if (KZ1225Y && P?.alive && J && !J.done) {
    const cap = (!J.wave && J.gap != null) ? 0.7 : 0.45, rate = (!J.wave && J.gap != null) ? 0.06 : 0.025;   // 波の中も命四割半までは毎秒二分半だけ戻す（0920：波が重なり gap がほぼ無く、鉄砲と足軽の傷で 626秒に『退』）
    if (P.hp < P.maxHp * cap) P.hp = Math.min(P.maxHp * cap, P.hp + P.maxHp * rate * dt);
  }
  if (!P?.alive || (F._kzHT = (F._kzHT || 0) - dt) > 0) return;
  F._kzHT = 0.5;
  thinMob(rt);
};
k08_osaka_kizu.k780FocusMe = (rt, W) => {
  if (/[?&]k1224kzf=0(&|$)/.test(globalThis.location?.search || '') || W.arr == null || (rt.stats?.kills || 0) - W.k0 >= Math.max(3, Math.ceil(W.n * (rt.def.k780DoneRate || 0.25)))) return false;   // 12/26 KZ1226HP：次の波へ移る割（四割）までは本人へ寄せる
  const me = rt.player.u, P = me.pos; let n = 0, m = 0;
  for (const v of W.g.units) {
    if (!v.alive || v.fleeing) continue;
    if (Math.abs(v.pos.x - P.x) < 5 && Math.abs(v.pos.z - P.z) < 5 && ++n > 5) return false;
    if (v.target === me && ++m >= 4) return false;
  }
  return true;
};
// 12/24 13:00 UTC クラウド 木津川口（徳川編）の持ち主（act bot --mobile 描かず 1245：終の逆寄せ八波が共通の出所（k830WaveSpot）で九十五m 先に組み、
//   波ごとに本人が二十〜三十四秒立ったまま待つ（逆寄せの記録 479:止21・532:止34・517:止19）＝敵が来るまで何も起きない間）：
//   波は本人の五十五〜四十m 先の、今の画面に映らない・塀を挟まない・歩ける所に組む（k780PlacePop・端の陣から歩かせない）。
//   着くのが早まる分、波の上限を八から二十へ（終わりの刻で締める）（終わりは共通の十三分のまま・数・強さは同じ）。見つからなければ前の通り共通の出所。?k1224kzw=0 で前
const KZ1224W = !/[?&]k1224kzw=0(&|$)/.test(globalThis.location?.search || '');
// 12/25 01:45 UTC クラウド 木津川口の持ち主（act bot --mobile 描かず 0134：逆寄せの二の波が百m 先に組み（476:100m・491:97m・506:66m）、三十秒ほど歩いてくる間なにも起きない）：
//   五十五〜四十m の候補が皆画面に映るか塀越しの時、共通の出所へ戻る前に六十四・七十二m の輪も探す（数・強さ同じ）。?k1225kzr=0 で前
const KZ1225R = !/[?&]k1225kzr=0(&|$)/.test(globalThis.location?.search || '');
// 1/2 08:00 UTC クラウド 木津川口（徳川編）の一時間の持ち主（act bot --mobile 描かず 0610：勝って締まる 851秒に本人が北の口から百m 西の水の中〔深さ 0.89m・腰まで〕に立ち、
//   物差し⑥の写真が「頭が下の端で切れる・水面だけ」になった。根＝終の逆寄せの波を組む所の候補が水の深さを見ず、西の入り江の水の中にも組み、本人が追って水へ入る）：
//   波の組む所と、そこから本人までの道に深さ 0.5m を超える水がある候補は外す（本人が既に水の中の時は道の深さは見ない）。候補が尽きれば前の通り共通の出所。
//   数・強さ・寄せ方・描く物は同じ（候補一つに深さを十一度引くだけ）。?k0102kzwd=0 で前
const KZ0102WD = !/[?&]k0102kzwd=0(&|$)/.test(globalThis.location?.search || '');
if (KZ1224W) {
  k08_osaka_kizu.k780WavePlace = (rt, P) => {
    const W = rt.world, cam = rt.camera, wb = rt.army?.wallBetween?.bind(rt.army);
    const a0 = cam ? Math.atan2(P.z - cam.position.z, P.x - cam.position.x) + Math.PI : 0;   // カメラの側（画面の外）から先に見る
    const lim = Math.min(rt.def?.moveLim || 1e9, (W?.half || 1e9) - 4) - 6;
    const wd = KZ0102WD && W?.waterDepthAt ? (x, z) => W.waterDepthAt(x, z) || 0 : null, pWet = !!wd && wd(P.x, P.z) > 0.5;
    for (const r of (KZ1225R ? [55, 48, 40, 64, 72] : [55, 48, 40])) for (let i = 0; i < 16; i++) {   // KZ1225R：近くが皆見える・塀越しの時は六十四〜七十二m まで探す（共通の出所の百m に戻さない）
      const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
      if (Math.abs(x) > lim || Math.abs(z) > lim || W?.walkable?.(x, z) === false) continue;
      let ok = true;
      for (let k = 1; k < 10 && ok; k++) { const ax = x + (P.x - x) * k / 10, az = z + (P.z - z) * k / 10; if (W?.walkable?.(ax, az) === false) ok = false; }
      if (!ok) continue;
      if (wd) {   // KZ0102WD：深い水の中・水を渡る道に波を組まない
        if (wd(x, z) > 0.5) continue;
        if (!pWet) for (let k = 1; k < 10 && ok; k++) if (wd(x + (P.x - x) * k / 10, z + (P.z - z) * k / 10) > 0.5) ok = false;
        if (!ok) continue;
      }
      try { if (wb && wb({ x, z }, -1, P)) continue; } catch (e) { continue; }
      if (cam && seenSpot(rt, x, z)) continue;
      if (KZ1225R) (rt._k780j?.log || []).push(`${rt.t | 0}:置${r}`);   // 逆寄せの記録に組んだ輪の距離を残す（bot の照らし用）
      return { x, z };
    }
    if (KZ1225R) (rt._k780j?.log || []).push(`${rt.t | 0}:置無`);
    return null;
  };
  k08_osaka_kizu.k780PlacePop = true;
  k08_osaka_kizu.k780MaxWaves = KZ1225Y ? 30 : 20;   // 12/25 09:40 KZ1225Y：命が戻り波を早く討つ回（act bot 0932）は二十波を 706秒で使い切り十二分を割った → 三十へ（締めは共通の十三分のまま）   // 波が北の口の前の味方に早く崩される回（act bot 1257-2：十一波で 598秒に締めた）でも、共通の十三分（END）まで重ねる
}
// 12/26 03:40 UTC クラウド 木津川口（徳川編）の一時間の持ち主（act bot --mobile 描かず 0328：終の逆寄せが 420秒に始まり、二の波の 463秒に本人の命が二割二分を切って
//   『退』で締まり、戦が七分四十三秒で終わった〔K658・K804 十二〜十八分〕）：道明寺・賤ヶ岳・根来・鳶ヶ巣・稲生と同じ共通の口 k780Stay＝十二分までは『退』で締めない
//   （逆寄せの間は命の下限二割で倒れない・波の数・強さ・寄せ方は同じ）。?k1226kzst=0 で前
if (!/[?&]k1226kzst=0(&|$)/.test(globalThis.location?.search || '')) k08_osaka_kizu.k780Stay = true;
// 12/26 04:55 UTC クラウド 木津川口（徳川編）の一時間の持ち主（K1497・act bot 0336 討220〔終の逆寄せだけで討185・二十五波〕・0319 討145〔同132〕・
//   一言「ちょっと簡単すぎるかも。もっと強い奴と斬り合いたい」）：逆寄せの二十五人の波は侍五人・足軽二十人で、本人は足軽ばかり斬って波を早く崩し、波が二十五も重なった。
//   城から取って返すのは明石全登の手と大坂方の牢人衆（腕に覚えのある侍が多い）と推して、波の侍を二割→四割に（二十五人なら侍十人・足軽十五人・波の人数と出所は同じ。
//   太田の逆寄せと同じ共通の k780_jikan の def.k780SamRate）。侍は斬り合いが長いので一波が長くなり、波の数は自ずと減る。?k1226kzsr=0 で前
if (!/[?&]k1226kzsr=0(&|$)/.test(globalThis.location?.search || '')) k08_osaka_kizu.k780SamRate = 0.4;
// 12/26 11:00 UTC クラウド 木津川口（徳川編）の一時間の持ち主（K1497・act bot --mobile 描かず 1049：達成 802秒・討193〔終の逆寄せだけで討148・十九波〕・
//   一言「ちょっと簡単すぎるかも。もっと強い奴と斬り合いたい」。逆寄せの記録で、本人が波の四分の一〔七人〕を八〜十秒で討つと次の波が来る〔了本〕を十一度くり返した）：
//   取って返すのは明石の手と牢人衆なので、波の侍は命一・六倍・足軽は一・三倍（湧いた後に一度だけ・人数・出所・寄せ方・描く物は同じ）。
//   次の波へ移るのは本人が波の四割を討った時に（共通の def.k780DoneRate・既定は四分の一）。一波ごとに骨を折らせ、波を細かく刻まない。?k1226kzhp=0 で前
if (!/[?&]k1226kzhp=0(&|$)/.test(globalThis.location?.search || '')) {
  k08_osaka_kizu.k780DoneRate = 0.4;
  const kzHpDone = new WeakSet();
  // 12/26 12:15 UTC クラウド 木津川口（徳川編）の一時間の持ち主（K1497・act bot --mobile 描かず 1207：達成 810秒・討170・一言「ちょっと簡単すぎるかも」。
  //   逆寄せの記録で、はじめの五波は波の侍大将が着いて十二〜十五秒で倒れ（了将）、本人が三〜五人を討つだけで次の波へ移った）：
  //   波の侍大将（共通の k780_jikan で命二倍）も侍と同じく命一・六倍に（大将を討てば波が崩れる決まり・人数・寄せ方・描く物は同じ）。?k1226kzld=0 で前
  const KZ_LD = !/[?&]k1226kzld=0(&|$)/.test(globalThis.location?.search || '');
  // 12/26 13:30 UTC クラウド 木津川口（徳川編）の一時間の持ち主（act bot --mobile 描かず 1313 の 597秒 ★「号令『突撃』を出したが組の多くが戦列を離れている」
  //   ＝逆寄せの波を重ねる間に本人の組の四人が皆逃げたまま〔士気250%なのに routed〕戻らない）：天王寺砦（12/24 K1224SQ）と同じく、波ごとの始めに
  //   生きている組の者を旗のもとへ呼び戻す（逃げた者は戻り、浅手で下がった者は列へ。倒れた者・手当てを待つ者はそのまま・数と強さは同じ）。?k1226kzsq=0 で前
  const KZ_SQ = !/[?&]k1226kzsq=0(&|$)/.test(globalThis.location?.search || '');
  const KZ_TL = !/[?&]k1226kztl=0(&|$)/.test(globalThis.location?.search || '');
  // 12/26 21:45 UTC クラウド 木津川口（徳川編）の一時間の持ち主（act bot --mobile 2129：逆寄せ十六波のうち十二波が『了将』で十八〜二十五秒・記録は将他 九・将本 四、
  //   将他の本人の傷は二十八〜四十九%・失血は〇〜三%＝血でなく味方の刃が半ばを削っていた）：波の侍大将へ本人でない者の一撃を二割五分→一割に（本人の刃・人数・寄せ方・描く物は同じ）。?k1226kztn=0 で二割五分
  const KZ_TN = !/[?&]k1226kztn=0(&|$)/.test(globalThis.location?.search || '');
  k08_osaka_kizu.k780WaveTick = (rt, W, dt) => {
    if (KZ_SQ && !W._kzSq) {
      W._kzSq = 1;
      for (const s of rt.squad || []) if (s.alive && !s.gone && !s.dying) {
        if (s.fleeing) { s.fleeing = false; s.moraleFleeDir = null; s.fright = 0; s.backUntil = 0; s.routIn = undefined; }
        if (s.rearWound) s.rearWound = null;
        if (s.woundOut && s.woundOut.t !== Infinity && !s.invuln) { s.woundOut = null; s.noTarget = false; }
      }
      for (const g of rt.squadGroups || []) if (g.count) { g.noRout = true; g.routed = false; if (g.order === 'flee') g.order = 'follow'; }
    }
    // 12/26 18:25 UTC クラウド 木津川口（徳川編）の一時間の持ち主（K1497・act bot --mobile 描かず 1811：達成 818秒・討107・一言「ちょっと簡単すぎるかも」。
    //   逆寄せの記録で九波のうち二〜六の五波が『了将』で二十三〜四十二秒に崩れた）：須々木・真田丸と同じく、波の侍大将へは本人でない者の一撃を二割五分に
    //   （今福の守将と同じ takeNonPlayer・本人の刃・人数・寄せ方・描く物は同じ）。倒れた時に逆寄せの記録へ『将本』（本人の傷が半ばを超す）・『将他』を残す。?k1226kztl=0 で前
    if (KZ_TL && W.lead) {
      if (W.lead.alive && W.lead.takeNonPlayer == null) W.lead.takeNonPlayer = KZ_TN ? 0.1 : 0.25;
      if (!W.lead.alive && !W._kzTlLog) { W._kzTlLog = 1; const L = W.lead, hd = (L.heroDmg || 0) / (L.maxHp || 100); (rt._k780j?.log || []).push(`${rt.t | 0}:${hd >= 0.5 ? '将本' : '将他'}${Math.round(hd * 100)}血${Math.round((L.wounds?.lost || 0) * 100)}`); }
    }
    if ((W._kzHpT = (W._kzHpT || 0) - dt) > 0) return;
    W._kzHpT = 0.5;
    for (const u of W.g?.units || []) {
      if (!u.alive || kzHpDone.has(u) || (u.name && !(KZ_LD && u === W.lead))) continue;
      kzHpDone.add(u);
      const m = KZ_LD && u === W.lead ? 1.6 : u.type === 'samurai' ? 1.6 : u.type === 'ashigaru' ? 1.3 : 1;
      if (m > 1) { u.maxHp = (u.maxHp || 100) * m; u.hp = Math.min(u.maxHp, (u.hp || 100) * m); }
    }
  };
}

// 12/28 08:10 UTC クラウド 木津川口（徳川編）の一時間の持ち主（act bot --mobile 描かず 0752 POSLOG：⑤〔幟を立てる〕の始めに共通の関 K1489（k1489_gate.js）が閉じ、
//   筋書き（update）を止めたので北の口 (3,-57) に立っても竿が立たず、関の「敵」の印が退く殿を追って東へ流れ (10,-62)→(90,-82)、追った本人が北の口から八十m 離れた
//   『砦の北の後詰 二』十三人に囲まれ 365秒に倒れた。0748-3 の⑤ 七百秒・突き365／当たり68〔★★ なかなか当たらない〕も同じ段）：
//   ⑤の幟が立つ前は、一番近い敵が幟の所から三十m より遠い時だけ関を閉じず（閉じていれば開いて）貸しを持ち越す（上田の k89Open と同じ共通の口。
//   幟の近くに敵が居れば関は今のまま二人を討たせる・竿は撃たれながら五秒・幟の後の逆寄せは本人の討ちが要るのは同じ・兵の数と強さ・出し入れは触らない・?k1228kzg5=0 で前）
if (!/[?&]k1228kzg5=0(&|$)/.test(globalThis.location?.search || '')) {
  k08_osaka_kizu.k89Skip = (rt) => {
    const F = rt.flags; if (F?.step !== 5 || F.planted || !F.flagAt || !rt.player?.u) return false;
    const P = rt.player.u.pos; let b = null, bd = 90;
    for (const g of rt.army.groups) { if (!g || g.team !== 1 || g.routed || g.hidden || !g.count) continue; for (const u of g.units) { if (!u.alive || u.gone || u.fleeing || u.isStruct || u.invuln) continue; const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z); if (d < bd) { bd = d; b = u; } } }
    return !b || Math.hypot(b.pos.x - F.flagAt.x, b.pos.z - F.flagAt.z) > 30;
  };
  k08_osaka_kizu.k89Open = (rt) => k08_osaka_kizu.k89Skip(rt);
}
