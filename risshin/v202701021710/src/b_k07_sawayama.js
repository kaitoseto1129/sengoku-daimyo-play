// ======================================================================
// 徳川編 7　佐和山城の戦い（慶長五年 1600・九月十七日払暁〜十八日）　関ヶ原のすぐ後の山城攻め
// 筋書きの正：docs/chapter3_tokugawa.md の「7. 佐和山城」
// 三成は関ヶ原で敗れて城にいない（ボスにしない）。城は父の石田正継、兄の正澄と子の朝成、舅の宇多頼忠ら二千八百ほどが守る。
// 小早川秀秋・脇坂安治は東の大手（東山道・鳥居本の側）から、田中吉政は西の搦手（琵琶湖・松原内湖の側）から攻め、
// 十八日に城内の長谷川守知が裏切って東軍を引き入れ、城は落ちた。主人公は小早川勢の先手に付き大手から攻める。
// 段（史実の時刻順）：①十七日払暁、大手の切り通しで石田勢を討つ → 日暮れの止み、三の丸の長谷川守知が城を出て小早川の先陣になる
//   ②その夜、長谷川の手引きで三の丸から石田正澄の隊を追い落とす（正澄は本丸へ退く）→ 十八日の明け ③二の丸の下の段 ④二の丸の上の段の宇多頼忠
//   ⑤本丸の天守の前で正継の旗本（田中吉政が搦手の水の手から乱入）→ 正継・正澄・朝成は天守で自害（『石田軍記』の炎上の説。開城に近いとの説は battle_learn に）
// 11/3 kaito AP〜AT：見せかけの軍勢（addDistantArmy）を消し、南の尾根の太鼓丸攻めも本物の兵に。秀秋は後ろの本陣で侍の旗本に囲む。
//   脇坂は輪違い、田中は家紋が確かでないので丸の旗（徳川の旗を立てない）。兵の比は東軍が城方の五倍ほど（一万五千対二千八百）。
// 負け方：日が暮れ切る（段ごとの時間とは別の、二十五分の保険）。
// 向き：北が -z、東が +x。山の背は南北で、頂に本丸（石垣・天守）。北の尾根に二の丸（三段）・三の丸、南の尾根に太鼓丸・法華丸、
// 西へ張り出す尾根に西の丸（塩硝櫓）。東の麓は鶴翼の二つの尾根の間の谷戸で、内堀（水）と土塁が塞ぎ、土橋の先に枡形の大手門。
// 手本と出所：docs/battle_refs/k07_sawayama.md（佐和山城絵図・発掘報告・現地の記録）。
// 縄張りは castle_plan.js（曲輪・虎口・塀・櫓）、段は b_depth.js。曲輪の寸法は実の半分ほどに縮め、高さも縮めた。
// 国土地理院の標高：tools/dem.mjs に鍵を足して asset_dem_sawayama.js を作ったら HAS_DEM を true にして山の外側の起伏を混ぜる。
// ======================================================================
import { kokugen } from './kokugen.js';
import { UX } from './unit_x.js';
import * as THREE from 'three';
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { useTerrain, BATTLE_ASSETS, assetsForBattle } from './asset_manifest.js';
import { demRelief } from './dem.js';
import { nobori, jinmaku, kagaribi, tenshu, sumiyagura, hut, farFireDots } from './props.js';
import { farSight } from './far_sight.js';
import { RANKS } from './state.js';
import { STAGES } from './stages.js';
import { sfx } from './audio.js';
import { MEM_TIGHT } from './settings.js';
import { MEM_BUDGET } from './device_tier.js';   // K564：記憶4GB 以下の携帯の本物の兵の予算
// 12/12 クラウド 佐和山の持ち主（重さ）：段の途中の新手（南の尾根の小川・山田の手・日暮れの長谷川の手）を一コマで組み 53〜78ms 止まった→共通の queueSpawn で一コマ二人ずつ（数と並びは同じ・護衛の数えも全部の list で前と同じ）。?k1212sw=0 で前
const SW_Q = !/[?&]k1212sw=0\b/.test(globalThis.location?.search || '');
// 12/19 UTC クラウド 佐和山の一時間の持ち主：段の敵は皆 fixedSpawn（b_depth）で fixed が立ち、huntPlayer の「fixed は向けない」（床几の石田一族の為）に掛かって
//   段の組が一つも本人へ来なかった（act bot 足跡：二の丸の上の段 百八十秒 本人の十歩内に敵0・宇多の隊 二十七人 FX で討0）。向けないのは床几の一族と指揮所（aggro 0）と、閉じた門の内で待つ組（_k07Gate）だけ（?k1219hf=0 で前）
const K1219HF_OFF = /[?&]k1219hf=0\b/.test(globalThis.location?.search || '');
// 12/19 07:00 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 0649 三本のうち二本〔失〕911・944秒）：本丸の後の続きの段（麓の侍屋敷・湖の舟入り）で、
//   寄せた組が本人の十五〜二十四m 先で味方に崩され（組の兵が四人を切ると b_depth が崩す）、皆が背を向けると印（markFirst は崩れた組を指さない）も消え、
//   本人は討ち0のまま三百秒立ち尽くした。段の閉じ（上の K1212fl の三つ）は K780（depthDid：二人討つか場に居た秒）に止められ、段の上限も無い（limit Infinity）ので刻切れの負けまで続いた。
//   段の組が皆崩れて五秒、本人がこの段でまだ二人討っていなければ、残る兵が「舟に乗れず返して来る」（湖と麓の侍屋敷で追い詰められた残兵）＝背を戻して本人へ向け、二十五秒は崩れない。
//   一段に一度だけ（数・強さは同じ・新しく湧かせない）。?k1219tb=0 で前
const K1219TB = !/[?&]k1219tb=0\b/.test(globalThis.location?.search || '');
// 12/19 15:10 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 1407〔失〕978秒：続きの段三つ目『湖岸の残兵』で印が十五秒で消え、本人は (-35,-11) に二百五十秒立った）：
//   段の組が二人以下に減ると b_depth の数え（spent）で印は消えるが、組は崩れ（routed）ていないので上の K1219TB の「残兵が返す」が掛からず、
//   残る一二人も本人の二十五m 内に来ないので _k07Saw も立たず、段が閉じなかった。崩れた組に加えて二人以下・皆逃げの組も「崩れた」と数えて残兵を返させ、
//   返させて四十五秒たっても本人の二十五m 内に段の兵が来なければ、残兵は味方に任せて段を閉じる（新しく湧かせない・敵は弱めない）。?k1219sp=0 で前
const K1219SP = !/[?&]k1219sp=0\b/.test(globalThis.location?.search || '');
// 宇多の段で本丸の門の前に出た時も曲輪へ攻め上ったと数える（12/19 14:40 UTC）
const K1219HM = !/[?&]k1219hm=0\b/.test(globalThis.location?.search || '');
// 12/19 20 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 三本 討13・11・15、段1 の本人の討ち取り0〜2）：段1 の本人は大手の土橋の外 (120〜138,-22〜0) で
//   櫓と枡形から撃たれ続け、侍屋敷から打って出た石田の手は門の内で味方とぶつかり、本人の十m 内に斬り合う敵が来なかった（POSLOG 足跡：27〜88秒 e10 0〜1・e25 22〜26）。
//   段1 で本人が門の外（x>110）にいる時は、二十秒の「静か」の待ちを八秒にして、打って出た手を早く本人へ向ける（数・強さは同じ）。?k1219oq=0 で前
const K1219OQ = !/[?&]k1219oq=0\b/.test(globalThis.location?.search || '');
// 12/19 18 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 1751 足跡 POSLOG 二秒）：宇多の段の赤い印は宇多の隊の真ん中（曲輪の内 (-8,-38)）に立つので、
//   印へ真っ直ぐ向かった本人は曲輪の西の斜面 (-21〜-35,-38〜-55) へ逸れて塀の外を百五十秒うろつき、その間に宇多の隊 二十八→十を味方が討って本人の討ち0。
//   曲輪の外で尾根の一筋から外れている間は、印を二の丸の門の外の口 (-8,-47) に立てる（門の口から入れば印は隊へ戻る・?k1219nm=0 で前）
const K1219NM = !/[?&]k1219nm=0\b/.test(globalThis.location?.search || '');
const K1220O1 = !/[?&]k1220o1=0\b/.test(globalThis.location?.search || '');   // 12/20 段1 は本人が大手の曲輪に入るまで味方の刃を下げる
const K1224OG = !/[?&]k1224og=0\b/.test(globalThis.location?.search || '');   // 12/24 南の尾根の山田の手が尽きた後、小川祐忠の手を攻めのまま立たせず、その場の構えに（?k1224og=0 で前）
const K1224OG2 = !/[?&]k1224og2=0\b/.test(globalThis.location?.search || '');   // 12/24 05:50 小川の手の構えの持ち場を太鼓丸の塀から三十m 東の平らへ（?k1224og2=0 で前）
const K1224NI = !/[?&]k1224ni=0\b/.test(globalThis.location?.search || '');
const K1225N2 = !/[?&]k1225k07n2=0\b/.test(globalThis.location?.search || '');   // 12/25 21:20 段2（三の丸）も本人が曲輪に入るまで味方の刃を四割のさらに四割に   // 12/24 段3（二の丸の下の段）も本人が曲輪に入るまで味方の刃を四割のさらに四割に
// 12/26 05:20 UTC クラウド 佐和山の一時間の持ち主（K1497・12/06「任務は本人がやらないと進まない」：act bot --mobile 描かず 0449・0452 の二本で、
//   大手（三十六秒）・三の丸・二の丸の下の段（百二十八秒）・湖の岸の段が本人の討ち0 のまま〔済〕＝曲輪の四十四m 内に居た秒〔b_depth.js depthDid の nearT〕が段の半分に届いて済んだ。
//   二の丸の下の段では本人は三の丸の内 (4〜18,-103〜-105) に立ったまま、段の敵は二十五m 内に0〜8人）：五つの斬り合いの段は、本人がその段で一人討つまで
//   「居た秒」を達成に数えない。段の敵が残り四人以下になったら、その組は味方の兵の刃をほぼ受けず（defMult 十倍・本人の刃は同じ）崩れない（味方に討ち切らせず本人に残す）。
//   段の組が皆崩れた時は、生きた者を立ち直らせて本人へ返す（新しく湧かせない・数と強さは同じ）。生きた者が一人もいない・二十秒立ち直らない時は前の通り（負けの罠にしない）。?try=1 の K1489 の時は使わない・?k1226k07nk=0 で前
const K1226NK = !/[?&]k1226k07nk=0\b/.test(globalThis.location?.search || '');
const K1227SI = !/[?&]k1227k07si=0\b/.test(globalThis.location?.search || '');   // 12/27 段2 で本人が三の丸の内へ入ったら、門の外で斬り合う味方の三組も門の内へ押し込む（K781・?k1227k07si=0 で前）
const K1226SH2 = !/[?&]k1226k07sh2=0\b/.test(globalThis.location?.search || '');   // 12/26 段2 で遠く退いた本人を三の丸の守りが尾根の下まで追わない
const K1227SI2 = K1227SI && !/[?&]k1227k07si2=0\b/.test(globalThis.location?.search || '');   // 12/27 K781 段2 で本人が三の丸の内に入れば、門の外で止まった手勢・先手・長谷川の手も曲輪の内へ
const K1226LSH = !/[?&]k1226k07lsh=0\b/.test(globalThis.location?.search || '');   // 12/26 二の丸の下の段で傷を負って退いた本人を守りが曲輪の外まで追わない
function k07NearKill(steps) {
  if (!K1226NK || DP_K1489) return steps;
  for (const s of steps) {
    if (!s || s.kind !== 'fight' || typeof s.tick !== 'function') continue;
    const t1 = s.tick;
    s.tick = function (rt, C, m, c, el, dt) {
      const r = t1.call(this, rt, C, m, c, el, dt);
      const PU = rt.player?.u;
      // 12/26 05:20 同（act bot 0509 の足跡：本丸の段で石田正継の旗本の二人が山の麓 (-204,-89・高さ1) に出て九十秒そこに立ち、段の敵が尽きなかった。0504-2 は同じ所で
      //   八人が残ったまま本丸の段が三百秒続いて刻切れの〔失〕）：段の場から百五十m より遠く、本人からも百m より遠い段の兵が二十秒そこを離れない時は、画面の外の者だけ下げる（一番の禁止＝映っている兵は消さない）
      if (C.at && PU && !(C._k07FarAt > rt.t)) {
        C._k07FarAt = rt.t + 2;
        for (const g of C.groups || []) if (g && g.count) for (const u of g.units) {
          if (!u.alive || u.gone || u.perch || u.noTarget) continue;
          const far = Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) > 150 && Math.hypot(u.pos.x - PU.pos.x, u.pos.z - PU.pos.z) > 100;
          if (!far) { u._k07FarT = 0; continue; }
          u._k07FarT = (u._k07FarT || 0) + 2;
          if (u._k07FarT >= 20 && (u.offscreen === true || u.offscreen == null && Math.hypot(u.pos.x - PU.pos.x, u.pos.z - PU.pos.z) > 140)) rt.army.despawn(u);
        }
      }
      if (C.k0 == null || (rt.stats?.kills || 0) - C.k0 >= 1) return r;
      let alive = 0, standing = 0;
      for (const g of C.groups || []) if (g && g.count) for (const u of g.units) if (u.alive && !u.gone && !u.perch && !u.noTarget) { alive++; if (!g.routed && !u.fleeing) standing++; }
      // 段の敵が一人も残っていない時、立ち直らせても二十秒 誰も立たない時は前の通り（居た秒で済む・負けの罠にしない）
      C._k07NkNo = standing ? 0 : (C._k07NkNo || 0) + dt;
      if (!alive || C._k07NkNo > 20) return r;
      C.nearT = 0; C.clearT = 0;
      if (!(C._k07NkAt > rt.t)) {
        C._k07NkAt = rt.t + 0.5;
        const few = standing <= 4;
        for (const g of C.groups || []) {
          if (!g || !g.count) continue;
          if (few) { if (!(g.defMult >= 18)) { g._k07NkDef ??= g.defMult || 1; g.defMult = 18; } g.noRout = true; g.morale = Math.max(g.morale ?? 0, 40); }
          if (!standing && PU?.alive && !C.later?.length && !C.pend?.length) {
            g.routed = false; g.order = 'attack'; g.focus = PU; g.wavered = false; g.fleeSet = false; g.marching = false; g.dest = null; g.path = null;
            for (const u of g.units) if (u.alive && !u.gone) { u.fleeing = false; u.routIn = undefined; u.target = null; u.atk = null; u.aiT = 0.2 + Math.random() * 0.6; }
          }
        }
      }
      return r;
    };
  }
  return steps;
}
const K1225EM = !/[?&]k1225em=0\b/.test(globalThis.location?.search || '');   // 12/25 印の場所に着いても段の兵が二十五m 内に一人もいなければ残兵を返させる
// 12/25 20:20 UTC クラウド 佐和山の一時間の持ち主（CLAUDE.md の一番の禁止「映っている兵が近づくと消える」）：筋書きの despawn（宇多の段の抜けた者・上の段へ退いた残り・門の際の崩れた兵・
//   逃げの止まり四十秒・続きの段の隅の止まり二十秒・天守へ入る一族）は画面に映っている間は消さず、画面の外へ出てから下げる（数・強さは同じ・?k1225k07vw=0 で前）
const K1225VW_OFF = /[?&]k1225k07vw=0\b/.test(globalThis.location?.search || '');
const k07Hid = (u) => K1225VW_OFF || u.offscreen !== false;
const K1224WV = !/[?&]k1224wv=0\b/.test(globalThis.location?.search || '');   // 12/24 印の崩れかけの組に本人が着いたら残兵を返させる
const K1224CR = !/[?&]k1224cr=0\b/.test(globalThis.location?.search || '');
const K1225RUN = !/[?&]k1225k07run=0\b/.test(globalThis.location?.search || '');   // 12/25 続きの段の組は本人から五十m より遠い間だけ駆ける
const K1225WF = !/[?&]k1225k07wf=0\b/.test(globalThis.location?.search || '');   // 12/25 23時 続きの段の崩れかけの組が本人の四十m より遠くへ逃げ続けたら、逃げ場を失って返して来る
const K1225HP = !/[?&]k1225k07hp=0\b/.test(globalThis.location?.search || '');   // 12/25 23時 本丸が落ちて天守に火が回ったら、本丸の櫓門・隅櫓の上の射手も寄せ手の鉄砲に倒れる
const K1224NT = !/[?&]k1224nt=0\b/.test(globalThis.location?.search || '');   // 12/24 22:30 本人の二十五m 内の敵の組は、本人でない兵の刃を三割五分に（共通の npcTakeMult）   // 12/24 20:50 本人の二十五m 内に味方が二十五人を越え敵が四人以下なら、そばの味方の刃をさらに四割に（act bot 1505・1506 の三の丸の上で味方 40〜50・敵 2〜3＝★斬り合う相手が少ない）
const K1224FT = !/[?&]k1224ft=0\b/.test(globalThis.location?.search || '');
const K1225UDA = !/[?&]k1225uda=0\b/.test(globalThis.location?.search || '');
const K1225UD = !/[?&]g1225ud=0\b/.test(globalThis.location?.search || '');   // 12/25 ④ の宇多の時間の討死は本人が居る・近い・戦った時だけ（?g1225ud=0 で前）
const K1226FN = !/[?&]k1226k07fn=0\b/.test(globalThis.location?.search || '');   // 12/26 宇多の段は共通の K1489 の決めで先に締めない（?k1226k07fn=0 で前）
const K1226UC = !/[?&]k1226k07uc=0\b/.test(globalThis.location?.search || '');   // 12/26 本人が曲輪に入ってすぐ宇多を保険で落とさない（?k1226k07uc=0 で前）
const K1226UD = !/[?&]k1226k07ud=0\b/.test(globalThis.location?.search || '');   // 12/26 udaEnd の後に宇多が門に生きて残らない（?k1226k07ud=0 で前）
const K1227UF = !/[?&]k1227k07uf=0\b/.test(globalThis.location?.search || '');   // 12/27 曲輪の外でも崩れて逃げる宇多の見張り（?k1227k07uf=0 で前）
const K1226MH = !/[?&]k1226k07mh=0\b/.test(globalThis.location?.search || '');   // 12/26 本人が宇多と斬り合っている時は保険で落とさず、二十秒だけ本人のとどめを待つ（?k1226k07mh=0 で前）
const K1227TB = !/[?&]k1227tb=0\b/.test(globalThis.location?.search || '');   // 12/27 堀の外の岸から土橋へ回す組は先に土橋の外の口 (142,0) へ
const K1228HB = !/[?&]k1228k07hb=0\b/.test(globalThis.location?.search || '');   // 12/28 段5 で本人が本丸の門の外にいる間は正継の旗本が門の外へ追わない（?k1228k07hb=0 で前）
const K1228WC = !/[?&]k1228k07wc=0\b/.test(globalThis.location?.search || '');   // 12/28 塀の裏の鉄砲衆（K826）の本人への当たりは五秒に十まで（?k1228k07wc=0 で前）
const K1228RN = !/[?&]k1228k07rn=0\b/.test(globalThis.location?.search || '');   // 12/28 端の外に出た使番を映らない所で端の三歩内へ戻す（?k1228k07rn=0 で前）
const K1227LS6 = !/[?&]k1227k07ls6=0\b/.test(globalThis.location?.search || '');   // 12/27 08:45 段4 で本人が上の段から四十m より外の間は宇多の隊が二十二m より外へ追わない
const K1227UW = !/[?&]k1227k07uw=0\b/.test(globalThis.location?.search || '');   // 12/27 08:35 本人が宇多の四十五m 内なら保険の倒しの前に四十秒待つ
const K1227MN = !/[?&]k1227k07mn=0\b/.test(globalThis.location?.search || '');   // 12/27 本人が宇多の十六m 内に見えていれば保険の倒しの前に二十秒待つ（?k1227k07mn=0 で前）
const K1226BU = !/[?&]k1226k07bu=0\b/.test(globalThis.location?.search || '');   // 12/26 bot は段4 で宇多が十四m 内に見えれば宇多へ向かう（?k1226k07bu=0 で前）
const K0102UF2 = !/[?&]k0102uf2=0\b/.test(globalThis.location?.search || '');   // 01/02 逃げる宇多に本人が三十m 内なら高さ十四m まで四十秒の待ち（?k0102uf2=0 で前）
const K0102UY = !/[?&]k0102uy=0\b/.test(globalThis.location?.search || '');   // 01/02 宇多の隊を上の段の曲輪の内に組み、入る前も南の口から呼び戻す（?k0102uy=0 で前）
const K0102UC = !/[?&]k0102uc=0\b/.test(globalThis.location?.search || '');   // 01/02 段4 で崩れて逃げる宇多を bot が追って突く（?k0102uc=0 で前）
const K0102UK = !/[?&]k0102uk=0\b/.test(globalThis.location?.search || '');   // 01/02 宇多の隊を上の段の四隅に組む時、共通の K1228① で本丸へずらさない（?k0102uk=0 で前）
const K1226UB2 = !/[?&]k1226k07ub2=0\b/.test(globalThis.location?.search || '');   // 12/26 本人が先に上の段にいる時、宇多の隊を本丸の門の内の隠れた所に組む（?k1226k07ub2=0 で前）
const K1226UL = !/[?&]k1226k07ul=0\b/.test(globalThis.location?.search || '');   // 12/26 宇多の組が尾根を下の段まで下って追わない（?k1226k07ul=0 で前）
const K1226FT = !/[?&]k1226k07ft=0\b/.test(globalThis.location?.search || '');   // 12/26 段2 で侍屋敷の南の麓に舵なしで立つのを大手の道へ戻す（?k1226k07ft=0 で前）
const K1226OS = !/[?&]k1226k07os=0\b/.test(globalThis.location?.search || '');   // 12/26 大手門の前の道で十秒近づけなければ脇へずらす（?k1226k07os=0 で前）
const K1225K07NC_OFF = /[?&]k1225k07nc=0\b/.test(globalThis.location?.search || '');   // 12/25 K1497 移る段は着いても〔済〕を出さない（前に戻す旗）
const K1224FTO = /[?&]k1224fto=1\b/.test(globalThis.location?.search || '');   // 12/24 11:15 UTC 佐和山の持ち主：gate 三本（+19%・+14%）✕＝大手（段1）で四秒の場取りが効くと段2 の重い場が測りの四十秒の窓に入る。大手は前の十五秒のまま（?k1224fto=1 で大手にも掛ける）。★★ は本丸の段の物   // 12/24 守りが皆崩れた後は曲輪に入って四秒で場を取ったと数える（前は十五秒）
const K1224OG3 = /[?&]k1224og3=1\b/.test(globalThis.location?.search || '');   // 12/24 09:10 gate（同じ箱で一本だけ）で描く回数 新 90〜100／旧 84〜88・三角 +10% ✕ のため既定は外し ?k1224og3=1 で入れる。元 12/24 07:40 小川の手の持ち場をさらに八m 東 (30,40) へ（act bot 0717：(16,39) で塀の裏の鉄砲衆の二十五m 内に持ち場で待つ九回・?k1224og3=0 で前）
const K1249TE = !/[?&]k1249te=0\b/.test(globalThis.location?.search || '');   // 12/20 K1249 ④ 手勢を日暮れに立て直し、本人に付いて歩かせる
const K1249TE2 = K1249TE && !/[?&]k1249te2=0\b/.test(globalThis.location?.search || '');   // 12/23 K1249 ④ の続き：遅れた手勢の道の先への送りを三十六m・三秒ごと（?k1249te2=0 で 12/20 の五十m・六秒）
const K1249TE3 = K1249TE2 && !/[?&]k1249te3=0\b/.test(globalThis.location?.search || '');   // 12/23 K1249 ④ の三つ目：三の丸の坂で本人より道の後ろに十六m 遅れた手勢の要を、本人の五m 後ろの道の上へ（?k1249te3=0 で前）
const K1220NW = !/[?&]k1220nw=0\b/.test(globalThis.location?.search || '');
const K1223NB = !/[?&]k1223nb=0\b/.test(globalThis.location?.search || '');   // 12/23 段2（三の丸）で二の丸の側へ逸れた本人を来た道で尾根の大手の道へ戻す（bot の舵）   // 12/20 本丸の段で西の丸の東の塀に当たった本人を西の口から入れる（bot の舵）
const K1223GR = !/[?&]k1223gr=0\b/.test(globalThis.location?.search || '');   // 12/23 23 UTC 行軍の途中で段が休み・続きの段に替わった味方の組の move の印を外す（?k1223gr=0 で前）
// 12/19 08 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 0746〔失〕538秒）：段5 の本丸で、本人が宇多の段の直後に一人で本丸の門 (-8,-18) を抜け、
//   旗本十二と天守の前の組に一人で囲まれて二十秒で倒れた（命 100→58→19→0・共通の sideGuard は命四割五分を切ってからで間に合わない）。
//   本丸の門の十四m 内か本丸の内で、本人の十m 内に敵が三人以上いれば、七十m 内の味方の組（近い三組）を本人の横へ上げる（敵は弱めない・兵は足さない・二十秒ごと）。?k1219hg=0 で前
const K1219HG = !/[?&]k1219hg=0\b/.test(globalThis.location?.search || '');
// 12/19 19:50 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 1939〔失〕619秒）：本丸の門の内 (-5,-16) で命 98→49 を三秒（隅櫓の守りの鉄砲 二十八ずつ・鉄砲の傷 九十四）。
//   上の寄せは囲まれた時だけで、撃たれている時は寄せず、寄せても二十秒待つので二度目が間に合わなかった。本丸では撃たれている時も寄せ（本人と撃ち手の間に立たせる・共通の shot）、待ちを十二秒に（?k1219hs=0 で前）
const K1219HS = !/[?&]k1219hs=0\b/.test(globalThis.location?.search || '');
const K1219UB = !/[?&]k1219ub=0\b/.test(globalThis.location?.search || '');
const K1220AS = !/[?&]k1220as=0\b/.test(globalThis.location?.search || '');   // 表の塊を将へ付け直さず布陣図の持ち場に（fujinAttachSkip）
const K1219SN = !/[?&]k1219sn=0\b/.test(globalThis.location?.search || '');   // 段2・段3 で打って出た手に一人で当たる時、味方の三組を横へ（update の sideGuard）
// 12/19 10 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 1015〔失〕691秒）：段3（二の丸の下の段）で門をくぐった本人が気力四分で息継ぎ（b_depth の dpBack）に入ると、
//   共通の退き先探しが「敵から十四m 離れた味方の脇」を近い順に選び、曲輪の奥（北）へ先に登った味方の脇を選んで、閉じた二の丸の門の外の西の斜面 (-21,-40) を抜け本丸の門の前 (-8,-18) まで五十m 走り、
//   そこで三百秒立って段3 の『あと一つ』に戻れず刻切れの負け。尾根の段（二の丸の下の段から本丸）では、退き先は段の的より奥（北）へは取らない（来た道の側だけ）。?k1219bk=0 で前
const K1219BK = !/[?&]k1219bk=0\b/.test(globalThis.location?.search || '');   // 曲輪の段の隊を見えない時は持ち場で組む（dctx.foeBorn）
const K1213WG2_OFF = /[?&]k1213wg2=0\b/.test(globalThis.location?.search || '');
const K1213WG_OFF = /[?&]k1213wg=0\b/.test(globalThis.location?.search || '');   // 12/13 二の丸の下の段で落ちた三の丸の塀の撃ち手を退かせる（update の頭）
import { allyGroup, enemyGroup, nm, k1228View } from './bhelp.js';
import { distToPolyline } from './world.js';
import { heightOf, buildCastlePlan, buildCastlePlanSteps, rectPoly } from './castle_plan.js';
import { horiboriHeight, mizubori } from './castle_parts.js';
import * as hata from './k07/hata.js';   // 曲輪が落ちるたび石田の幟が倒れる（11/8）
import * as hoi from './k07/hoi.js';     // 寄せ手一万五千の包囲（奥の軽い大軍・11/8）
import * as DP from './b_depth.js';
import { K1489 as DP_K1489 } from './k1489_task.js';
import { depthStart, depthTick, depthBot, depthJump, depthPreSteps } from './b_depth.js';
import { timeslipField } from './timeslip_field.js';
import { revealName } from './battle_intel.js';
import { addTaba, patchGunCover, tickTabas, tabaGeo, tabaMat } from './taketaba.js';
import { makeRockTraps } from './siege_rocks.js';
import { sectionTaken } from './siege_path.js';
import { isTouch } from './touch.js';
import { isEn, addEn } from './i18n.js';
import { sideGuard } from './guard_refill.js';
import { SW } from './k07/wide.js';   // 12/09 クラウドさ K834：城と大手の外の田は絵図のまま・その外の野だけ倍
import { wallShooters } from './wall_volley.js';   // 12/08 K826 枡形の上の鉄砲衆   // 11/21 cloud-21：深手で囲まれたら近くの味方の組が本人の脇へ
// K516 英語版：英語の時だけ佐和山の字の表を読む（日本語の時は読まない・重さ0）。読み終えてから戦を組む
if (isEn()) { try { addEn((await import('./i18n_k07_sawayama.js')).default); } catch (e) {} }

const HAS_DEM = false;
let dem = null;
if (HAS_DEM) {
  BATTLE_ASSETS.k07_sawayama = Object.freeze([...assetsForBattle('k07_sawayama'), 'dem_sawayama']);
  useTerrain('dem_sawayama', (data) => { dem = data; });
}

// ---- 場所（ゲームの座標） ----
const START = { x: 152, z: 0 };          // 小早川勢の寄せ口（大手の外の田の中）
const OTE = { x: 104, z: -8 };           // 大手門の内（侍屋敷の谷戸）
const SAN_FOOT = { x: 82, z: -42 };     // 侍屋敷を抜けた三の丸の尾根の下（進軍の到着地点）
const SAN = { x: 4, z: -107 };           // 三の丸（北の尾根の先。石田正澄）
const NI3 = { x: -8, z: -78 };           // 二の丸の下の段
const NI1 = { x: -8, z: -34 };           // 二の丸の上の段（本丸の北の下）
const NI1_MOUTH = { x: -8, z: -40 };   // 二の丸の上の段の門（-8,-43）の内の口
const HON = { x: -10, z: -2 };           // 本丸（山の頂・天守）
const HON_YARD = { x: -3, z: -8 };      // 本丸の東の広場（天守の前。天守の土台に兵が埋もれない所で斬り合う）
const NISHI = { x: -48, z: -4 };        // 西の丸（塩硝櫓）
const TAIKO = { x: -10, z: 34 };         // 太鼓丸（南の尾根・本丸の手前）
const HOKKE = { x: -4, z: 64 };          // 法華丸（南の尾根の先）
const K1228K07ND = !(typeof location !== 'undefined' && /[?&]k1228k07nd=0(&|$)/.test(location.search));   // 12/28 重なりの見張りの行き先の幅（下の nearDest）
const KARAME = { x: -100, z: -10 };      // 搦手（琵琶湖の側）から田中勢が出てくる所
const OPEN_CASTLE_WAIT = 12;   // 開城の使いと秀秋の承知を聞き終えてから、乱入を告げる
// 12/01 実機 clear32（iPhone fps22・刻限負け 1070秒）：描かずの bot は 572〜892秒で勝つが、大手の枡形の下で三百秒止まる回があり十七分半では余裕が無い。
//   日暮れを二十二分に延ばす（敵の数・強さは変えない。実機の流しの上限 1500秒の内）
const LIMIT = 1320;   // 11/9：波の兵を 1.7→1.4 倍に（toku15_plan 7 は十五分。体力でなく人数で詰める）
                     // 十八日の日が暮れ切るまで（秒）。共通の打ち切り（battle_pacing の 1080 秒）より先にこの戦の言葉で締める。段ごとに b_depth の時間がある（AP の8）

// 大手の道：田から土橋を渡り枡形の大手門、侍屋敷の谷戸を北へ抜け、北の尾根を三の丸へ、尾根伝いに二の丸の三段、本丸へ
const ROUTE = [
  [170, 0], [START.x, START.z], [140, 0], [128, 0], [116, 0], [112.5, -0.5], [113, -4.5], [113, -9], [106, -14], [86, -26], [82, -42],
  [70, -64], [52, -86], [34, -100], [18, -106], [SAN.x, SAN.z], [-8, -96], [-8, -84], [NI3.x, NI3.z], [-8, -72], [-8, -62],
  [-8, -56], [-8, -50], [-8, -40], [NI1.x, NI1.z], [-8, -28], [-8, -18], [HON_YARD.x, HON_YARD.z],
];
// 侍屋敷を抜けた尾根の下から三の丸の門までの登り（木をまばらにする所）
const CLIMB_SAN = ROUTE.slice(10, 15);
// 搦手は西の丸の二つの口を通る。大手の道と分け、天守の土台の手前で本丸へ入る。
const KARAME_ROUTE = [[KARAME.x, KARAME.z], [-80, -4], [-62, -4], [-48, -4], [-34, -4], [-24, -4], [-22, -4]];
// 尾根の背（x, z, 高さ）：南北の山の背と、東へ張る二つの尾根（鶴翼）、西の丸の尾根
const SPINE = [
  [-6, -160, 16], [2, -130, 26], [SAN.x, SAN.z, 30], [-8, -90, 32], [-8, -78, 35], [-8, -67, 37.5], [-8, -56, 40], [-8, -45, 42.5],
  [-8, -34, 45], [-8, -23, 48], [HON.x, HON.z, 50], [-10, 21, 48], [TAIKO.x, TAIKO.z, 45], [-8, 48, 41], [HOKKE.x, HOKKE.z, 38], [-8, 92, 28], [-12, 130, 16],
];
const ARMS = [
  [[SAN.x, SAN.z, 30], [18, -106, 29], [34, -100, 26], [52, -86, 20], [70, -64, 13], [82, -42, 6], [96, -36, 2.5]],
  [[HOKKE.x, HOKKE.z, 38], [30, 74, 28], [60, 66, 16], [90, 46, 6], [120, 42, 2.5]],
  [[HON.x, HON.z, 50], [NISHI.x, NISHI.z, 44], [-80, -8, 30], [-112, -10, 12]],
];
// 堀：大手の内堀（水・土橋の所だけ掘り残す）、本丸の東の下の空堀、三の丸の北と法華丸の南の堀切
const MOAT = [[[128, -50], [128, -10]], [[128, 10], [128, 50]]];
const MOAT_O = { depth: 3.2, width: 12, wade: 'deep', freeboard: 1.4 };   // 11/8 八1・八3：水面を岸より一間ほど下げ、岸の段と水際の土を見せる   // 大手の内堀は背の立たない深い水堀（入れない。土橋だけで渡る。十一2）
const DIPS = [
  ...MOAT.map((p) => horiboriHeight(p, MOAT_O)),
  horiboriHeight([[16, -16], [16, 14]], { depth: 3, width: 8 }),
  horiboriHeight([[-22, -128], [22, -128]], { depth: 4, width: 9 }),
  horiboriHeight([[-26, 86], [16, 86]], { depth: 4, width: 9 }),
];

// 門（十一の3）：門は寄せ手の掛矢か内からの手引きでしか開かない。大手門と二の丸の二つの門は寄せ手が門前に詰めて打ち破り（待っても破れる）、
// 三の丸の門は日暮れに長谷川の手引きで、本丸の門は開城の使いの後に城方が開ける。stage はその門を破る段（b_depth の番号）
const SHUT = {
  ote: { stage: 0, at: [119, 0], wait: 30, say: ['脇坂の侍', '掛矢で大手の門扉を打ち破ったぞ！　枡形へ斬り込め'] },
  san_e: { stage: 1 },
  ni3_n: { stage: 5, at: [-8, -87], wait: 22, say: ['小早川の侍', '二の丸の下の段の門を打ち破った！'] },
  ni1_n: { stage: 6, at: [-8, -43], wait: 25, say: ['小早川の侍', '二の丸の門が破れたぞ！　本丸の石垣の下じゃ'] },
  hon: { stage: 7 },
};

// 11/18 クラウド持ち主 ⑥：朝の逆光（本丸の前・二の丸の段）で城方が縅も着物も黒く、人の形の見えない黒い影の塊になった（look200_1118.jpg・sawa_ato_6koma.jpg）。
//   具足は黒漆のまま、縅を藍に、着物を鉄紺に一段明るくして、胴・袖・脚の分かれが朝の光で見えるように
const ISHIDA = { armor: 0x2e2a24, lace: 0x34446c, cloth: 0x3a4152, flag: 'ishida' };   // 11/8 四3：胴の下の着物の赤茶が橙に見えた。着物も紺に   // 黒の具足に紺の縅（紫は使わない）
const KOBA = { flag: 'sashi:kobayakawa:#ece6d6:#16140f' };
const WAKI = { flag: 'wakisaka' };     // 脇坂の輪違い
const TANAKA = { flag: 'kuki', mon: 'kuki' };       // 田中吉政：関ヶ原で旗頭にした左三つ巴（Wikipedia「田中吉政」家紋の節。K365 11/18 クラウド k365-cloud-38。前は丸）
const II = { armor: 0x7e2418, lace: 0x7e2418, flag: 'ii' };   // 井伊の赤備え
const dress = (list, lk) => list.map((s) => ({ ...s, o: { ...lk, ...(s.o || {}) } }));
const clamp01 = (v) => Math.max(0, Math.min(1, v));

const SP_OUT = { d: 0, h: 0 };
function spineAt(line, x, z) {
  let best = Infinity, bh = 0;
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az, ah] = line[i], [bx, bz, bh2] = line[i + 1];
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best) { best = d; bh = ah + (bh2 - ah) * t; }
  }
  SP_OUT.d = best; SP_OUT.h = bh;
  return SP_OUT;
}

// ---- 地形：東の田と谷戸・南北の山の背・鶴翼の尾根・西の湖の側。手で描いた形に、国土地理院の起伏を外側だけ足す ----
function base(x, z) {
  // 谷戸の底は大手から西へゆるく上がり、山の背の西は琵琶湖（内湖）の側へ下がる
  let h = x > -20 ? 2 + 0.07 * Math.max(0, 122 - x) : Math.max(1, 12.2 - 0.09 * (-20 - x));
  let s = spineAt(SPINE, x, z);
  h = Math.max(h, s.h - 0.55 * Math.max(0, s.d - 9));
  for (const a of ARMS) { s = spineAt(a, x, z); h = Math.max(h, s.h - 0.6 * Math.max(0, s.d - 6)); }
  h += 0.3 * Math.sin(x * 0.045 + 0.4) * Math.cos(z * 0.05) + 0.2 * Math.sin(z * 0.08 - x * 0.03);
  for (const f of DIPS) h += f(x, z);
  if (dem) h += demRelief(dem, x, z, { xy: 1, cx: 0, cz: 0, inner: 200, fade: 60, scale: 0.06 });
  return h;
}

// ---- 縄張り：大手の侍屋敷（土塁と内堀・枡形）・三の丸・二の丸の三段・本丸（石垣・天守）・西の丸・太鼓丸・法華丸 ----
// 石垣は本丸だけ（三成の頃の隅石が残る）。ほかは土塁の上に土塀
const CASTLE_FIRES = [[OTE.x - 6, OTE.z + 6], [SAN.x + 4, SAN.z - 4], [NI1.x + 6, NI1.z], [HON.x + 8, HON.z - 8], [TAIKO.x + 6, TAIKO.z]];
// 01/02 kaito2 フル四 K1756-120「建物が板の箱」：西の二棟 (80,17)・(79,7) の西の隅が土塁の内の裾（x 七十四〜八十三・高さ 5.3→4.0）に掛かり、
//   土台が一番高い隅に合うので東の隅が 1.16m・1.30m 束の上に浮いて、箱が棒に載って見えた（数え prototype/tools/_k2f5_sawa_yashiki.mjs）。
//   裾の東（x 八十一より東＝平場）へ三棟の並びごと寄せる。棟の数・形・材質は同じ（置き場と幅だけ）。?k0102sy=0 で前
const RESIDENCES = /[?&]k0102sy=0\b/.test(globalThis.location?.search || '')
  ? [[80, 17, 9, 6], [91, 18, 8, 5.5], [101, 17, 8, 6], [79, 7, 7, 5], [100, 6, 6, 5]]
  : [[85, 17, 8, 6], [94.5, 18, 8, 5.5], [104, 17, 7, 6], [84.5, 7, 7, 5], [100, 6, 6, 5]];
const PLAN = {
  mon: 'ishida', name: '佐和山城', type: 'yama', year: 1600, gateSlope: 7, lifeNoFlags: true,
  // 通し確認：篝火が建物の中に浮き、切岸に小屋の屋根が刺さっていた。
  lifeHeightRange: 0.6,
  lifeAvoid: [...CASTLE_FIRES.map(([x, z]) => [x, z, 1.5]), ...RESIDENCES.map(([x, z, w, d]) => [x, z, Math.hypot(w, d) / 2 + 0.8])],
  kuruwa: [
    { id: 'ote', name: '大手の侍屋敷', level: 4, wall: 'dobei', dorui: 2, kind: 'san', poly: rectPoly(74, 116, -26, 26), gapAt: [[116, 0], [86, -26]], gapW: 6 },
    { id: 'san', name: '三の丸', level: 30, wall: 'dobei', kind: 'ni', poly: rectPoly(-12, 18, -118, -96), gapAt: [[18, -106], [-8, -96]], gapW: 5 },
    { id: 'ni3', name: '二の丸の下の段', level: 35, wall: 'dobei', kind: 'koshi', poly: rectPoly(-20, 2, -84, -72), gapAt: [[-8, -84], [-8, -72]], gapW: 5 },
    { id: 'ni2', name: '二の丸の中の段', level: 40, wall: 'dobei', kind: 'koshi', poly: rectPoly(-20, 2, -62, -50), gapAt: [[-8, -62], [-8, -50]], gapW: 5 },
    { id: 'ni1', name: '二の丸', level: 45, wall: 'dobei', kind: 'ni', poly: rectPoly(-20, 2, -40, -28), gapAt: [[-8, -40], [-8, -28]], gapW: 5 },
    { id: 'hon', name: '本丸', level: 50, wall: 'ishigaki', kind: 'hon', poly: rectPoly(-24, 4, -18, 16), gapAt: [[-8, -18], [-24, -4]], gapW: 5 },
    { id: 'nishi', name: '西の丸', level: 44, wall: 'dobei', kind: 'koshi', poly: rectPoly(-62, -34, -14, 6), gapAt: [[-34, -4], [-62, -4]], gapW: 5 },
    { id: 'taiko', name: '太鼓丸', level: 45, wall: 'dobei', kind: 'koshi', poly: rectPoly(-22, 2, 26, 42), gapAt: [[-10, 26], [-10, 42]], gapW: 5 },
    { id: 'hokke', name: '法華丸', level: 38, wall: 'dobei', kind: 'koshi', poly: rectPoly(-18, 8, 54, 74), gapAt: [[-5, 54]], gapW: 5 },
  ],
  koguchi: [
    { id: 'ote', name: '大手門', from: 'out', to: 'ote', kind: 'masu', gate: ['kabuki', 'yagura'], at: [116, 0], rot: Math.PI / 2, turn: 1, w1: 4.6, w2: 4.2, size: 4.5 },
    { id: 'ote_n', name: '侍屋敷の北の口', from: 'ote', to: 'out', kind: 'hira', at: [86, -26], rot: Math.PI, w: 5 },
    { id: 'san_e', name: '三の丸の門', from: 'out', to: 'san', kind: 'hira', gate: 'yagura', at: [18, -106], rot: Math.PI / 2, w: 6 },
    { id: 'san_s', name: '三の丸の奥の口', from: 'san', to: 'out', kind: 'hira', at: [-8, -96], rot: 0, w: 4.4 },
    { id: 'ni3_n', name: '二の丸の下の段の口', from: 'out', to: 'ni3', kind: 'hira', gate: 'kabuki', at: [-8, -84], rot: Math.PI, w: 4.4 },
    { id: 'ni3_s', name: '二の丸の下の段の奥', from: 'ni3', to: 'out', kind: 'hira', at: [-8, -72], rot: 0, w: 4.4 },
    { id: 'ni2_n', name: '二の丸の中の段の口', from: 'out', to: 'ni2', kind: 'hira', at: [-8, -62], rot: Math.PI, w: 4.4 },
    { id: 'ni2_s', name: '二の丸の中の段の奥', from: 'ni2', to: 'out', kind: 'hira', at: [-8, -50], rot: 0, w: 4.4 },
    { id: 'ni1_n', name: '二の丸の門', from: 'out', to: 'ni1', kind: 'hira', gate: 'kabuki', at: [-8, -40], rot: Math.PI, w: 4.4 },
    { id: 'ni1_s', name: '二の丸の奥の口', from: 'ni1', to: 'out', kind: 'hira', at: [-8, -28], rot: 0, w: 4.4 },
    { id: 'hon', name: '本丸の門', from: 'out', to: 'hon', kind: 'hira', gate: 'yagura', at: [-8, -18], rot: Math.PI, w: 4.4 },
    { id: 'hon_w', name: '本丸の西の口', from: 'nishi', to: 'hon', kind: 'hira', at: [-24, -4], rot: -Math.PI / 2, w: 4.4 },
    // 塀の切れ目だけでなく、切岸を登れる坂も二つの口に作る。
    { id: 'nishi_w', name: '西の丸の西の口', from: 'out', to: 'nishi', kind: 'hira', at: [-62, -4], rot: -Math.PI / 2, w: 4.4 },
    { id: 'nishi_e', name: '西の丸の東の口', from: 'nishi', to: 'out', kind: 'hira', at: [-34, -4], rot: Math.PI / 2, w: 4.4 },
  ],
  // 櫓：大手門の左右（土橋と内堀へ横矢）、三の丸の門の脇、本丸の東の隅。三成が天守まで建てた近世の城なので、どれも白壁の二重櫓（丸太組みの井楼は陣城の仮の櫓で、ここには建てない）
  yagura: [
    { id: 'ote_n', kind: 'sumi', at: [112, -20], rot: Math.PI / 2 },
    { id: 'ote_s', kind: 'sumi', at: [112, 20], rot: Math.PI / 2 },
    { id: 'san_e', kind: 'sumi', at: [14, -114], rot: Math.PI / 2 },
    { id: 'hon_ne', kind: 'sumi', at: [0, -14], rot: Math.PI / 2 },
    { id: 'hon_se', kind: 'sumi', at: [0, 12], rot: Math.PI / 2 },
  ],
  // 本丸の東の広場（天守の前）は空けておく：蔵が建つと、斬り合いが蔵と塀の間の細い路地に詰まった（建物は道から離して建つ）
  paths: [{ id: 'ote', kind: 'ote', pts: ROUTE.slice(1) }, { id: 'karame', kind: 'ote', pts: KARAME_ROUTE }, { id: 'hon_yard', kind: 'hon', pts: [[HON_YARD.x, HON_YARD.z], [-2, 4], [-2, 13]] }],
};
let HEIGHT_FN = null;
function height(x, z) { if (!HEIGHT_FN) HEIGHT_FN = heightOf(PLAN, base, 3); if (SW.k !== 1) { const u = SW.fu(x, z); x = u.x; z = u.z; } return HEIGHT_FN(x, z); }   // 12/09 K834：高さは前の座標で

// ---- 道を外れない動き：道に沿って、一つ先の曲がり角へ（bot と兵の両方） ----
function routeAt(x, z, out, from = 0) {
  let best = Infinity, bs = 0, bx = x, bz = z;
  // 12/01 K738 stall_kick 係 Mac（佐和山 alloc_prof の上位 routeAt・30コマ 867KB）：配列の分け取りを番号読みに（同じ順・同じ値。岐阜城 3a124e2db4 と同じ手）
  for (let i = from; i < ROUTE.length - 1; i++) {
    const A = ROUTE[i], B = ROUTE[i + 1], ax = A[0], az = A[1], cx = B[0], cz = B[1];
    const dx = cx - ax, dz = cz - az, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
    if (d < best) { best = d; bs = i + t; bx = px; bz = pz; }
  }
  out.d = best; out.s = bs; out.x = bx; out.z = bz;
  return out;
}
// 三の丸の東の門 (18,-106・口の幅四・四歩) へ外から入る狙い。
// 11/19 08:15 UTC クラウド持ち主：act bot 一本で本人が門の南の塀の外際 (18,-111) に立ち、舵が内の (11,-106) へ真っ直ぐ向けて塀を五百秒押し続け、
//   段3〜段5 が進まず 847秒（足跡）。塀の外（x>18）で口の筋から外れていれば、先に門の正面の外 (23,-106) へ出し、筋に乗ってから内へ
// 11/21 16:00 UTC クラウド sawayama 持ち主（K582・act bot 携帯の見なし 三秒の足跡）：段3で本人が門の外 (22〜28,-98〜-105) を二百八十秒行き来して刻限負け。
//   外で揃える点 (23,-106) は櫓門の脇の角で寄れない（味方の道案内 sawayamaWay も同じ訳で八歩外 (26,-106) で揃える）→本人も (26,-106) で揃えてから入る
// 11/21 21:55 UTC クラウド sawayama 持ち主（K582・act bot 携帯の見なし 二秒の足跡）：段3で三の丸の内 (5,-103) から押し出された本人が
//   口の際 (19〜23,-104) で筋から二歩ずれただけで八歩外 (26,-106) へ戻され、さらに (29,-103) から斜めの (26,-106) へ押して百秒動かなかった。
//   口の内寄り（x<21）は口の幅の内（二・一歩）なら真っ直ぐ入れ、外で揃える時は斜めにせず、まず真南北に筋 z=-106 へ下ろす（x は二十六より東のまま）
function sanGateAim(q) {
  // 11/22 02:15 UTC クラウド sawayama 持ち主（K582 act bot 携帯 足跡 0200・0206：段3で (26〜30,-104.3〜-105) に百五十秒、門の筋から一歩北のまま
  //   櫓門の北の柱へ押し続けた）。門の外では筋 z=-106 の一歩の内（〇・七）まで揃えてから西へ入れる
  // 11/22 04:20 UTC クラウド sawayama 持ち主（K582・描かずの試し：門の開いた三の丸の東の門へ、(24〜32,-103〜-107) の五か所から真西へ押すと
  //   どこからも門柱を滑って八秒で三の丸の内 (-4〜3) まで入れた＝体を止める物は無い。止まりは揃える点 (30,-106) が着いた扱いの一歩二分の内で
  //   舵が手を離した事）。筋から三歩の内なら揃えずに三の丸の内へ真っ直ぐ、外れていれば筋の向こうへ一歩三分越した点で揃える
  // 11/28 13:55 UTC クラウド佐和山の持ち主（K582・描かずの試し _k07_trace.mjs）：段3で本人が門の北の塀の外の際 (18,-100) に立つと、
  //   x が十八歩を越えないため揃えずに三の丸の内 (11,-106) へ斜めに押し、塀に当たって動けないまま塀の外の加勢に斬られた（六秒で69→12）。塀の外の際（十七歩より東）でも先に筋へ揃える
  if (q.x > 17 && Math.abs(q.z + 106) > 3) return [Math.max(26, q.x), q.z > -106 ? -107.3 : -104.7];
  return [q.x > 18 && Math.abs(q.z + 106) > 0.7 ? q.x - 6 : 11, -106];
}
// 段の頭（depthBot）の後の舵。槍の届く敵がいる間は斬り合いに任せる
// 11/21 10:20 UTC クラウド sawayama 持ち主（K582・act bot 携帯の見なし 一秒の足跡）：携帯の操作では段の頭のスティック（inp.axis）が
//   下の舵の「前へ（KeyW）」より先に効き、三の丸の内で奥の口へ向けても本人が東の門の外の味方の所へ戻り、門の外で二〜三百秒行き来した。
//   舵が足を決める時はスティックを外す（パソコンの操作には効き目の違いなし）
// 大手の侍屋敷の東の土塁（x 百十六）の外で、枡形の門の口（z ±三）から外れた所（堀との間の岸）
const oteOutE = (q) => q.x > 116 && q.x < 128 && Math.abs(q.z) > 3 && Math.abs(q.z) < 30;
// 12/25 JPjoy（(107,-4) で約300秒）：大手の枡形の中（西の塀 x107・南北の塀 z±4.5）にいるのに、x 百十一より西は「侍屋敷の内」と見て
//   行き先へ真っ直ぐ指していた。南西の隅（塀と櫓の隙間）で足元の印も自動の遊び手も塀の向こうを指し、そのままでは出られない。
//   枡形の中から侍屋敷・尾根へ向かう本人は、隅なら先に北へ出て、内門の口の正面を通る。?g1225hs=0 で前
const HS = !/[?&]g1225hs=0(&|$)/.test(globalThis.location?.search || '');
function masuOut(p, want) {
  if (!HS || want.x >= 105 || p.x <= 106.9 || p.x >= 116 || Math.abs(p.z) >= 4.5) return null;
  if (p.x < 108.6 && p.z < -1.8) return MASU_N;
  return p.x < 111.8 || p.x > 114.2 ? MASU_IN : MASU_OUT;
}
const MASU_N = [107.5, -0.6], MASU_IN = [113, -1.6], MASU_OUT = [113, -9];
// 12/26 JPjoy：曲輪の内の本人に、曲輪の外の行き先を塀越しに指していた（二の丸の下の段の西の塀 x-20＝行き先が西の遠くの加勢 (-160,-87) の時、
//   西の丸の南東の角 (-34.5,5.5)・太鼓丸の南東の角 (1.6,41.5)＝行き先が南東の敵の時）。札の向きと足元の印のまま歩くと塀を押し続ける。開いている口の筋へ揃えてから通す。
//   本人だけ（味方の道は前の通り）。閉じた門へは向けない。?g1226sa=0 で前
const SA = !/[?&]g1226sa=0(&|$)/.test(globalThis.location?.search || '');
let GATES = null;   // この戦の開いた門（rt.flags.gateOpen と同じ物）
function wardOut(p, want, open) {
  if (!SA) return null;
  // 二の丸の下の段（x -20〜2・z -84〜-72）。行き先の x が曲輪の幅の内の時は、下の口の道案内がある
  const lane8 = Math.abs(p.x + 8) < 2.5;
  if (p.x > -20 && p.x < 2 && p.z > (lane8 ? -85.5 : -84) && p.z < (lane8 ? -70.5 : -72) && (want.x <= -20 || want.x >= 2)) {
    const north = want.z < -78 && open?.ni3_n, edge = north ? -84 : -72, out = north ? -1 : 1;
    return [-8, Math.abs(p.x + 8) > 1.6 ? edge - out * 3 : edge + out * 3];
  }
  // 西の丸（x -62〜-34・z -14〜6）。口は東 (-34,-4) と西 (-62,-4)
  const lane4 = Math.abs(p.z + 4) < 2.5;
  if (p.x > (lane4 ? -63.5 : -62) && p.x < (lane4 ? -32.5 : -34) && p.z > -14 && p.z < 6 && (want.x < -62 || want.x > -34 || want.z < -14 || want.z > 6)) {
    const east = want.x >= -48, edge = east ? -34 : -62, out = east ? 1 : -1;
    return [Math.abs(p.z + 4) > 1.6 ? edge - out * 3 : edge + out * 3, -4];
  }
  // 太鼓丸（x -22〜2・z 26〜42）。口は北 (-10,26) と南 (-10,42)。西の丸を出て南東の敵へ向かうと、ここの南東の角 (1.6,41.5) で止まった
  const lane10 = Math.abs(p.x + 10) < 2.8;
  if (p.x > -22 && p.x < 2 && p.z > (lane10 ? 24.5 : 26) && p.z < (lane10 ? 43.5 : 42) && (want.x < -22 || want.x > 2 || want.z < 26 || want.z > 42)) {
    const south = want.z >= 34, edge = south ? 42 : 26, out = south ? 1 : -1;
    return [-10, Math.abs(p.x + 10) > 1.9 ? edge - out * 3 : edge + out * 3];
  }
  return null;
}
// 12/27 宇多頼忠が本人の十六m 内・同じ段・塀なしに見えるか（門の印を出さない決め・K1227MN）
function k07UdaSeen(rt) {
  const p = rt.player?.u; if (!p?.alive || rt.flags.udaDead) return false;
  const u = rt.army.units.find((v) => v.alive && v.team === 1 && v.name === '宇多頼忠');
  return !!(u && !u.fleeing && Math.abs(u.pos.y - p.pos.y) < 3 && Math.hypot(u.pos.x - p.pos.x, u.pos.z - p.pos.z) < 16 && !rt.army.wallBetween(p.pos, p.team, u.pos, false));
}
// 12/26 bot の目：段4 で宇多が十四m 内・同じ段・塀なしに見えれば、宇多と本人の二・二m 内の兵だけを相手にする（K1226BU）
function k07UdaFocus(rt, o) {
  const F = rt.flags;
  if ((F.dp?.i ?? -1) !== 6 || F.udaDead) return true;
  const pu = rt.player?.u;
  const U = F._udaRef?.alive ? F._udaRef : (F._udaRef = rt.army.units.find((v) => v.alive && v.team === 1 && v.name === '宇多頼忠') || null);
  if (!U || !pu || U === o || U.fleeing || U.invuln || Math.abs(U.pos.y - pu.pos.y) >= 3 || Math.hypot(U.pos.x - pu.pos.x, U.pos.z - pu.pos.z) > 14) return true;
  if (rt.army.wallBetween(pu.pos, -1, U.pos, false)) return true;
  return Math.hypot(o.pos.x - pu.pos.x, o.pos.z - pu.pos.z) < 2.2;
}

function sawayamaSteer(b, inp) {
  const p = b.player, u = p.u, D = b.flags.dp, C = D && D.on && D.cur;
  // 12/01 K564（実機 clear32 の佐和山が刻限負け 1069秒・描かずの autoplay でも同じ）：段1の侍屋敷を味方が払う間、本人は大手の外の竹束の田 (131,-19) に残り、
  //   段2「三の丸の尾根の下へ」の行き先 (82,-42) へ真っ直ぐ向いて内堀と土塁に当たり九百秒動かなかった。大手の外か枡形の中にいて行き先が城の内なら、
  //   大手の道（ROUTE の 寄せ口→土橋→枡形→侍屋敷）を一つずつ辿らせる（敵の数・強さは変えない）
  // 移動中の伏兵が門の外に残っても、行き先は次の持ち場を使う。
  const wantIn = C && (C.s.kind === 'move' ? C.at : (C.goal || C.at));
  const masu = u && u.alive && wantIn && masuOut(u.pos, wantIn);
  if (masu && !b.army.nearestEnemy(u, 3.5, (o) => !o.fleeing && !o.isStruct && Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, u.team, o.pos, false))) {
    inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.leftPressed = false;
    p.yaw = Math.atan2(masu[0] - u.pos.x, masu[1] - u.pos.z); inp.axis = null; inp.k.add('KeyW'); inp.runHeld = p.sta > p.maxSta * 0.3; b._k07St = '枡出'; return;
  }
  // 12/02：岸 (116.5,-9〜-11) では土塁の向こうの敵（塀越し）が三・五歩内にいるだけで舵が手を離し、気力が尽きて退く間（退頭）も岸に留まって
  //   塀越しに打ち合い、櫓の矢で討たれた（描かずの流し 六本に二本）。塀を挟む敵は数えず、岸にいれば退く間も門の前へ出す
  if (u && u.alive && C && (!b.flags.dpBack || oteOutE(u.pos)) && wantIn && wantIn.x < 110 && u.pos.x <= 150 && (u.pos.x > 117 || oteOutE(u.pos) || (u.pos.x > 104 && u.pos.z > -16 && C.s.kind === 'move')) &&
    !b.army.nearestEnemy(u, 3.5, (o) => !o.fleeing && !o.isStruct && Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, u.team, o.pos, false))) {
    let k = 2, best = Infinity;
    for (let i = 2; i <= 9; i++) { const d = Math.hypot(ROUTE[i][0] - u.pos.x, ROUTE[i][1] - u.pos.z); if (d < best) { best = d; k = i; } }
    // 道の点より西（城の側）へ出ていれば次の点へ。外の田（道から離れた所）からは、まず道の上の同じ x の所へ寄せる
    const j = best < 2.5 || u.pos.x < ROUTE[k][0] - 1 ? Math.min(9, k + 1) : k;
    // 12/02 実機 clear32（刻限負け 1320秒）：段1の休みに本人が大手の東の土塁の外の際 (116.5,-9) に立ち、段2で道の点 (113,-9) へ真西に向いて
    //   土塁を千二百秒押し続けた（x 百十六〜百十七は堀の脇の外なのに、外と見る境が百十七だった）。土塁の線（x 百十六）より外で門の口（幅±三）の外なら外と見て、
    //   門の前 (118.5,0) へ土塁から離れて回してから枡形へ入れる。段1（行き先が侍屋敷の内 (104,-8)）も同じ岸へ真っ直ぐ寄って櫓の下で討たれた（描かずの流し 四本に一本）ので、岸にいれば門の前へ戻す
    const off = oteOutE(u.pos) || (u.pos.x > 117 && Math.abs(u.pos.z) > 4);
    // 12/02 実機 clear32（iPhone fps21・日暮れの負け 1320秒）：段2の初めに本人が侍屋敷の内の北の隅 (112,5) に入り、近い道の点が枡形の中の曲がり (112.5,-0.5) になって
    //   枡形の北の壁（z 四・五）越しに南へ千百秒押し続けた（11/28 に段の頭の道案内では直した隅を、この舵が上書きしていた）。侍屋敷の内の北側（土塁の内・枡形の北）にいて
    //   行き先が侍屋敷の奥なら、先に隅の口 (103,9) へ西へ出す（x 百四より西へ出れば段の頭の道案内へ戻る）
    const corner = !off && u.pos.x < 116.5 && u.pos.z > 4.6 && u.pos.z < 27 && wantIn.x < 105;
    // 堀の脇では先に同じ岸へ寄り、その岸に沿って土橋へ向かう。堀の中央を斜めに横切らない。
    // 外側の岸では先に堀から離れ、それから土橋の筋へ寄る。斜めに寄ると堀の角に引っ掛かる。
    const backToBank = off && u.pos.x >= 128 && u.pos.x < 140;
    // 12/03 kaito2 毎時（K582・Web 版 1320秒 未達／手元 act bot --mobile 二本に一本）：段2で本人が枡形の出口の下 (113,-11.5) に立ち、
    //   道の点 7 (113,-9) と 8 (106,-14) を一コマごとに替えて千二百秒動かなかった（舵は「大手7／大手8」の行き来）。
    //   この舵のまま五秒で 0.8m も動かなければ、三秒だけ侍屋敷の真ん中 (104,-8)（枡形の出口から塞がりの無い所）へ寄せてから戻す
    const now = b.t, sk = b._k07Stk || (b._k07Stk = { x: u.pos.x, z: u.pos.z, t: now, until: 0 });
    if (Math.hypot(u.pos.x - sk.x, u.pos.z - sk.z) > 0.8 || now - sk.t > 8) { sk.x = u.pos.x; sk.z = u.pos.z; sk.t = now; }
    else if (now - sk.t > 5 && !off && now > sk.until) { sk.until = now + 3; sk.t = now; }
    // 枡形の出口で一歩以上を往復すると、移動距離だけの判定では足止まりを検出できない。
    // 移る段では侍屋敷への距離も見て、十二秒近づけなければ出口から奥へ向かう。
    if (C.s.kind === 'move' && !off && u.pos.x > 106 && u.pos.x < 116 && u.pos.z > -16 && u.pos.z < 4) {
      const d = Math.hypot(u.pos.x - OTE.x, u.pos.z - OTE.z);
      if (sk.c !== C || sk.best == null || d < sk.best - 1) { sk.c = C; sk.best = d; sk.progress = now; }
      else if (now - sk.progress > 12 && now >= sk.until) { sk.until = now + 3; sk.progress = now; sk.best = d; }
    } else { sk.c = null; sk.best = null; }
    // 枡形を抜けた後は侍屋敷の中央へ進む。最寄りの道点を選び直すと、
    // 出口の二点を交互に指して前へ進めない。
    // 出口を越えても舵の範囲の西端まで中央へ進む。途中で道点へ戻すと出口へ引き返す。
    const exit = C.s.kind === 'move' && !off && u.pos.x > 104 && u.pos.x < 116 && u.pos.z > -16 && u.pos.z < -7;
    // 行き詰まりからの直進は枡形の出口だけに限る。北の隅などから
    // 侍屋敷を直接目指すと壁を押し続け、隅の口への案内も妨げる。
    const exitArea = !off && u.pos.x > 106 && u.pos.x < 116 && u.pos.z > -16 && u.pos.z < 4;
    const unstk = exit || (exitArea && now < sk.until);
    let tx = unstk ? OTE.x : corner ? 103 : off ? (u.pos.x >= 128 ? Math.max(140, u.pos.x) : 118.5) : ROUTE[j][0];
    let tz = unstk ? OTE.z : corner ? 9 : backToBank ? u.pos.z : off ? 0 : ROUTE[j][1];
    // 12/26 19:40 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 1926 の足跡 一秒：段1 で本人が大手門の前の道 (128〜132,0) で『大手3／大手4』を
    //   三百秒行き来し、討0 のまま櫓の下で倒れた）：門の前の道（x 百十七〜百四十・z ±五）で十秒門へ一m も近づけなければ、三秒だけ道の脇（z ±二・二。土橋の幅の内）へ
    //   ずらしてから門へ向け直す（左右を替える・?k1226k07os=0 で前）
    if (K1226OS && !off && !unstk && !corner && u.pos.x > 117 && u.pos.x < 140 && Math.abs(u.pos.z) < 5) {
      const og = b._k07Og || (b._k07Og = { best: 1e9, t: now, until: -1, side: 1 });
      const d = u.pos.x - 116;
      if (d < og.best - 1 || now - og.t > 40) { og.best = d; og.t = now; }
      else if (now - og.t > 10 && now > og.until) { og.until = now + 3; og.side = -og.side; og.t = now; og.best = d; }
      if (now < og.until) { tx = u.pos.x - 2.5; tz = og.side * 2.2; }
    }
    inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.leftPressed = false;
    p.yaw = Math.atan2(tx - u.pos.x, tz - u.pos.z); inp.axis = null; inp.k.add('KeyW'); inp.runHeld = p.sta > p.maxSta * 0.3; b._k07St = '大手' + j; return;
  }
  // 11/19 05:10 UTC クラウド持ち主：段1で大手の外を東へ歩き出た本人が、寄せ口の東 (168,-6) で段2 の移る下知のまま九百秒動かず任務失敗（act bot 足跡・三本に一本）。
  //   寄せ口より東（x>150）へ出たら、段の種類を問わず大手の道 (138,0) へ戻す
  if (u && u.alive && C && !b.flags.dpBack && u.pos.x > 150 && !b.army.nearestEnemy(u, 3.5, (o) => !o.fleeing && !o.isStruct)) {
    inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.leftPressed = false;
    // 11/19 05:50 UTC クラウド持ち主：act bot 三本に一本、本人が秀秋の本陣の陣幕の内 (166,2〜4) に入り込み、西の幕へ向いて千秒押し続け段1のまま任務失敗。
    //   陣幕（中 START.x+20・幅14・奥11）の口は南（+z）の四歩だけ。幕の内にいる時は先に南の口の外 (START.x+20, 9) へ出てから大手の道へ
    const jx = START.x + 20, inJin = Math.abs(u.pos.x - jx) < 7.2 && Math.abs(u.pos.z - START.z) < 5.8;
    const mid = inJin && Math.abs(u.pos.x - jx) > 1.2 && u.pos.z < START.z + 4;   // 口の真ん中の筋へ寄せてから南へ（斜めに出ると南の幕の端に当たる）
    // 11/22 08:10 UTC クラウド sawayama 持ち主（act bot 携帯の見なし 半秒の足跡に舵の名を足して）：本人が幕の南の口のすぐ外 (171,6) に立つと、
    //   一コマごとに「幕の内」（北の口の外 (172,9) へ）と「東」（大手の道 (138,0) へ＝南の幕を斜めに横切る）が入れ替わり、北と西を交互に向いて千秒動かず任務失敗。
    //   幕の口の前（幕の東西の幅の内・南の幕から六歩の内）にいれば、先に幕の西の端の外 (jx-9, START.z+9) へ回してから大手の道へ
    const before = !inJin && Math.abs(u.pos.x - jx) < 8.5 && u.pos.z > START.z + 5 && u.pos.z < START.z + 12;
    // 12/23 17:20 UTC クラウド佐和山の持ち主（act bot 1656 失＝本人が幕の東の外 (180,2) で二百九十秒、大手の道 (138,0) へ真西に向いて東の幕を押し続け段2 のまま負け）：
    //   幕の東の外（幕の東の端より東・幕の南北の幅の内）にいれば、先に幕の南東の角の外 (jx+9, START.z+11) へ回してから大手の道へ（?k1223jb=0 で前）
    const back = !inJin && !/[?&]k1223jb=0\b/.test(globalThis.location?.search || '') && u.pos.x > jx + 6 && u.pos.x < jx + 20 && Math.abs(u.pos.z - START.z) < 7.5;
    const tx = inJin ? jx : back ? jx + 9 : before ? jx - 9 : 138, tz = inJin ? START.z + (mid ? 1 : 9) : back ? START.z + 11 : before ? START.z + 9 : 0;
    p.yaw = Math.atan2(tx - u.pos.x, tz - u.pos.z); inp.axis = null; inp.k.add('KeyW'); inp.runHeld = true; b._k07St = inJin ? '幕' : back ? '幕東' : before ? '幕前' : '東'; return;
  }
  // 11/19 05:20 UTC クラウド持ち主：段3で三の丸の奥の口 (-8,-96) を出た本人が、塀の外を西 (-13,-103)→南 (-3〜8,-118) へ回り込み、
  //   三の丸の南の塀に外から当たって段3〜段4 を百五十秒余り動かず、宇多は保険で落ち 834秒（act bot 足跡）。三の丸の西・南の塀の外にいれば、
  //   塀の外沿いに西の角 (-15,-120) へ、角から北の尾根道 (-15,-92)→(-8,-90) へ戻す
  if (u && u.alive && C && !b.flags.dpBack && D.i >= 4 && !b.army.nearestEnemy(u, 3.5, (o) => !o.fleeing && !o.isStruct && Math.abs(o.pos.y - u.pos.y) < 3)) {
    const south = u.pos.z < -118.3 && u.pos.z > -130 && u.pos.x > -16 && u.pos.x < 18;
    const west = u.pos.x < -12.3 && u.pos.x > -24 && u.pos.z > -122 && u.pos.z < -91;
    if (south || west) {
      const x = south && u.pos.x > -14.5 ? -15 : u.pos.z < -92.5 ? -15 : -8, z = south && u.pos.x > -14.5 ? -120 : u.pos.z < -92.5 ? -92 : -90;
      inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.leftPressed = false;
      p.yaw = Math.atan2(x - u.pos.x, z - u.pos.z); inp.axis = null; inp.k.add('KeyW'); inp.runHeld = true; b._k07St = '外' + x + ',' + z; return;
    }
  }
  // 11/19 07:20 UTC クラウド持ち主：段2（三の丸）の百八十秒に、本人が三の丸の南の塀の外 (16.6,-122.3) に立ち、坂の土の面だけが映った（写真 874×402）。
  //   段2で南の塀の外の東寄りにいれば、塀の外沿いに南東の角 (24,-121) へ、角から東の門の外 (26,-110) へ戻す（その先は下の東の門の舵が内へ入れる）
  if (u && u.alive && C && !b.flags.dpBack && D.i === 3 && u.pos.z < -118.3 && u.pos.z > -132 && u.pos.x > 1 && u.pos.x < 30 &&
      !b.army.nearestEnemy(u, 3.5, (o) => !o.fleeing && !o.isStruct && Math.abs(o.pos.y - u.pos.y) < 3)) {
    const x = u.pos.x < 22.5 ? 24 : 26, z = u.pos.x < 22.5 ? -121 : -110;
    inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.leftPressed = false;
    p.yaw = Math.atan2(x - u.pos.x, z - u.pos.z); inp.axis = null; inp.k.add('KeyW'); inp.runHeld = true; b._k07St = '南' + x + ',' + z; return;
  }
  // 11/19 08:05 UTC クラウド持ち主：段3の初めに三の丸の東の門の外 (26〜37,-99〜-108) で、本人が気力の尽きた「退」と前へ出るのを繰り返し、
  //   七十秒門をくぐれなかった（act bot 足跡・まわりは逃げる兵だけ）。退く間は下の門の舵が切れていた。東の門の外では、十二歩内に戦える敵が
  //   いなければ退く間も門の内へ歩かせる（気力が半ばを切れば走らずに歩き、息を戻しながら）
  const retreatGoal = C && (C.goal || C.at);
  const sanGoalInside = D && D.i === 3 && retreatGoal && retreatGoal.x > -12 && retreatGoal.x < 17 && retreatGoal.z > -118 && retreatGoal.z < -96;
  if (u && u.alive && C && C.s.kind === 'fight' && b.flags.dpBack && (D.i >= 5 || (D.i === 3 && (u.pos.z < -108 || sanGoalInside))) &&
    u.pos.x > 17 && u.pos.x < 44 && u.pos.z > -118 && u.pos.z < -90 &&
    // 11/22 05:20 UTC クラウド sawayama 持ち主（K582 act bot 携帯 足跡 0510：段3〜段4 に東の門の外 (27〜37,-103) で四百七十秒・刻限負け 1068秒、
    //   近くの敵1）：塀の向こうの敵が十二歩内にいるだけで退く舵が手を離し、門の外に立ち続けた。塀を挟む敵は数えない（下の『敵』の見方と同じ）
    !b.army.nearestEnemy(u, 12, (o) => !o.downed && !o.dying && !o.fleeing && !o.isStruct && !o.perch && Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, u.team, o.pos, false))) {
    const [x, z] = sanGateAim(u.pos);
    inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.leftPressed = false;
    p.yaw = Math.atan2(x - u.pos.x, z - u.pos.z); inp.axis = null; inp.k.add('KeyW'); inp.runHeld = p.sta > p.maxSta * 0.5; b._k07St = '門退'; return;
  }
  // 11/21 08:30 UTC クラウドか（K582 の関所・act bot 足跡 四本）：段3で本人が三の丸の内 (4,-106) まで入っても、気力が二割を切って退く間に
  //   段の頭が味方の組（東の門の外）へ下げ、門の外 (25〜40,-98〜-105) で「走って入る→気力切れ→外へ退く」を三百〜四百七十秒繰り返した。
  //   段3・段4で三の丸の内にいて十二歩内に戦える敵がいなければ、退く間も外へ戻さず奥の口の筋 (-8,-100)→北の口 (-8,-90) へ歩かせる
  if (u && u.alive && C && C.s.kind === 'fight' && b.flags.dpBack && (D.i === 5 || D.i === 6) &&
    u.pos.x > -12 && u.pos.x <= 17 && u.pos.z > -118 && u.pos.z < -96.5 &&
    // 11/21 10:25 UTC クラウド sawayama 持ち主：十二歩内に敵がいると退く間に段の頭が東の門の外へ戻し、門の外との行き来が二百秒続いた（一秒の足跡）。五歩に詰める
    !b.army.nearestEnemy(u, 5, (o) => !o.downed && !o.dying && !o.fleeing && !o.isStruct && !o.perch && Math.abs(o.pos.y - u.pos.y) < 3)) {
    let x = -8, z = Math.abs(u.pos.x + 8) > 1.2 ? -100 : -90, st = '内退';
    // 12/05 20:10 UTC 佐和山の一時間の持ち主（描かずの試し：段3 で (-7,-114) の建物の隙に入った本人を『内退』が真北へ押し、九十秒動かず命が尽きた）。
    //   『内退』は下の『袋南・袋東・袋北』より先に返るので、三つ並びの建物の南の袋の内では同じ抜け方を先に使う
    if (u.pos.z < -110.6 && u.pos.x > -6.9 && u.pos.x < 9.5) {
      if (u.pos.x < -6.2 && u.pos.z > -115.3) { x = u.pos.x; z = -116.2; st = '内退袋南'; }
      else if (u.pos.x < 5.2) { x = 6.8; z = Math.min(-115.8, Math.max(-117, u.pos.z)); st = '内退袋東'; }
      else { x = 6.8; z = -109; st = '内退袋北'; }
    }
    inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.leftPressed = false;
    p.yaw = Math.atan2(x - u.pos.x, z - u.pos.z); inp.axis = null; inp.k.add('KeyW'); inp.runHeld = p.sta > p.maxSta * 0.5; b._k07St = st; return;
  }
  // 12/12 19:55 UTC クラウド佐和山の一時間の持ち主（描かずの試し：移る段で本人を (86,-12) に置くと、伏兵の槍足軽に寄られた途端に下の舵が手を離し、
  //   共通の段の頭（移る下知は敵を払わず道案内で行き先へ）が侍屋敷の内から大手の外回りの道を選んで、伏兵に背を突かれたまま大手 (115,15) まで
  //   三十五秒逃げ、また戻った（1916-2 の『北口』『北口外し』の行き来と同じ所）。移る段で四m 内に同じ高さ・塀を挟まない敵がいれば、向いて払う。?k1212fh=0 で前
  if (u && u.alive && C && D.i === 2 && !C.arr && !b.flags.dpBack && !/[?&]k1212fh=0\b/.test(globalThis.location?.search || '')) {
    const e = b.army.nearestEnemy(u, 4, (o) => !o.downed && !o.dying && !o.fleeing && !o.isStruct && !o.perch && !o.invuln && !o.noTarget && Math.abs(o.pos.y - u.pos.y) < 1.5 && !b.army.wallBetween(u.pos, u.team, o.pos, false));
    if (e) {
      const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z), reach = p.weapon === 'sword' ? 1.7 : 2.8;
      inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.axis = null; inp.runHeld = false;
      if (p.lock && p.lock !== e) inp.e.add('KeyQ');
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (d > reach * 0.85) inp.k.add('KeyW'); else inp.k.delete('KeyW');
      inp.leftPressed = d < reach && p.cd <= 0 && !p.pending && p.sta >= 18; b._k07St = '北口払い'; return;
    }
  }
  // 侍屋敷から尾根へ移る段も、北の口を通る。塀越しに目的地を指すと口の外で立ち往生する。
  if (u && u.alive && C && D.i === 2 && !C.arr &&
      !b.army.nearestEnemy(u, 5, (o) => !o.downed && !o.dying && !o.fleeing && !o.isStruct && Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, u.team, o.pos, false))) {
    const q = u.pos, corner = q.x > 105.5 && q.x < 116.5 && q.z > 4.6 && q.z < 14;
    // 大手の外へ押し戻された時は、屋敷の壁越しに北の口を目指さず大手の道から入り直す。
    const via = q.x >= 116.5 ? sawayamaWay(b.army, u, SAN_FOOT) : null;
    // 12/01 実機と描かずの bot（三本に二本）：口の手前 (84〜85,-25) で味方に押されて x が 84.5 を跨ぎ、北 (86,-21) と南 (86,-32) を九百秒行き来した。
    //   口の筋の手前（z<-22）まで来たら、口の幅（5m）の内なら筋へ戻さずそのまま南へ抜ける
    const off = Math.abs(q.x - 86) > (q.z < -22 ? 2.6 : 1.5);
    let x = via ? via.x : corner ? 103 : q.z > -28 && off ? 86 : q.z > -28 ? 85.5 : 82;
    let z = via ? via.z : corner ? 9 : q.z > -28 ? (off ? -21 : -32) : -42;
    // 12/12 19:15 UTC クラウド佐和山の持ち主（act bot --mobile 1908 〔失〕472秒・足跡 190〜472秒 (74,-22) で『退北口』『北口外し』のまま矢を受け続けた）：
    //   本人は一度北の口から外 (83,-56) へ出た後、侍屋敷の西の土塁の外 (x 七十四より西) へ回り込み、塀越しに口の内の筋 (86,-21) を指されて動けなかった。
    //   西の土塁の外にいる時は、北へ回って口の外の筋 (82,-42) へ向かわせる。?k1212wo=0 で前
    if (!via && !corner && q.x < 74.6 && q.z > -28 && !/[?&]k1212wo=0\b/.test(globalThis.location?.search || '')) { x = 70; z = -34; }
    // 12/05 20:20 UTC 佐和山の一時間の持ち主（act bot --mobile 2007 刻限負け 1320秒）：移る段で本人が侍屋敷の内 (85,-12) で南の口へ押したまま
    //   千百秒動かなかった（足跡 二百七秒〜終わり 85,-12 のまま『北口』）。八秒で一歩も動かなければ、四秒だけ東か西（交互）へ六歩外してから口へ戻す
    const NK = b._k07Nk || (b._k07Nk = { x: q.x, z: q.z, t: b.t, until: -1, n: 0, tx: 0, tz: 0 });
    if (Math.hypot(q.x - NK.x, q.z - NK.z) > 1) { NK.x = q.x; NK.z = q.z; NK.t = b.t; }
    else if (b.t - NK.t > 8 && b.t > NK.until) { NK.n++; NK.until = b.t + 4; NK.tx = q.x + (NK.n % 2 ? 6 : -6); NK.tz = q.z + 1; NK.t = b.t; }
    if (b.t < NK.until) { x = NK.tx; z = NK.tz; }
    // 12/12 19:30 UTC クラウド佐和山の持ち主（act bot --mobile 1916-2 で移る段が百七十秒・足跡 (79〜93,-10〜-12) で『北口』『北口外し』を行き来）：
    //   描かずの試しで、口の筋 (86,-21) の手前に四角の当たり（army.solids の r・x 78.4〜89.6・z -17.6〜-12.8）が立ち、真っ直ぐ南へ押して動けなかった
    //   （外しの四秒では東の端を越えきらない）。口の筋へ向かう途中に四角の当たりがあれば、近い方の端の一・五m 外を縦に回ってから口へ。?k1212rb=0 で前
    let rb = false;
    if (!via && !corner && !/[?&]k1212rb=0\b/.test(globalThis.location?.search || '')) {
      const L = Math.hypot(x - q.x, z - q.z) || 1, ax = q.x + (x - q.x) / L * 1.6, az = q.z + (z - q.z) / L * 1.6;
      const w = (b.army.solids || []).find((s) => s.k === 'r' && ax > s.x0 - 0.5 && ax < s.x1 + 0.5 && az > s.z0 - 0.5 && az < s.z1 + 0.5);
      if (w) { x = q.x - w.x0 < w.x1 - q.x ? w.x0 - 1.5 : w.x1 + 1.5; z = z < q.z ? w.z0 - 1 : w.z1 + 1; rb = true; }
    }
    inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.leftPressed = false;
    p.yaw = Math.atan2(x - q.x, z - q.z); inp.axis = null; inp.k.add('KeyW'); inp.runHeld = p.sta > p.maxSta * 0.5; b._k07St = rb ? '北口回り' : b.t < NK.until ? '北口外し' : '北口'; return;
  }
  if (!u || !u.alive || !C || C.s.kind !== 'fight' || b.flags.dpBack) { if (b.flags.dpBack) b._k07St = '退頭'; return; }
  // 11/22 12:05 UTC クラウド sawayama 持ち主（K582・act bot 携帯の見なし 足跡に味方の数）：段5 の初めに本人が二の丸の上の段 (-12,-34) から
  //   六秒で本丸の門 (-5,-21) へ一人で駆け上がり、門の内外の四十人に囲まれて二十秒で討たれた（その時 十二m 内の味方0〜1・先手は五十m 下）。
  //   人も城攻めでは味方の揃うのを待って門へ掛かる。段5 で門の坂の下 (z<-26) にいて十四m 内で本人と並ぶか前（門の側）の味方が六人に満たなければ、四十五秒までは
  //   二の丸の上の段 (-8,-34) で待つ（近くに斬り掛かる敵がいれば待たない）
  if (D.i === 8 && !C.k07Inside && u.pos.z < -26 && u.pos.z > -52 && Math.abs(u.pos.x + 8) < 12) {
    const W8 = b.flags._k07W8 || (b.flags._k07W8 = { t: b.t });
    let m = 0;
    for (const o of b.army.units) if (o !== u && o.alive && o.team === u.team && !o.isStruct && !o.fleeing && o.pos.z > u.pos.z - 3 && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 14) m++;
    if (m < 6 && b.t - W8.t < 45 && !b.army.nearestEnemy(u, 5, (o) => !o.downed && !o.dying && !o.fleeing && !o.isStruct && !o.perch)) {
      inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.leftPressed = false;
      b._k07St = '待';
      if (Math.hypot(u.pos.x - NI1.x, u.pos.z - NI1.z) > 2.5) { p.yaw = Math.atan2(NI1.x - u.pos.x, NI1.z - u.pos.z); inp.k.add('KeyW'); } else inp.k.delete('KeyW');
      inp.axis = null; return;
    }
  }
  // 11/21 08:00 UTC クラウド sawayama 持ち主（K582 の関所・act bot 二本の一本 777秒で倒れた）：段5で本丸の門の坂の東の脇 (1,-29・高さ44) に
  //   三十六秒立ったまま、届かない相手へ太刀を振り続け、背から旗本の侍に三太刀（48ずつ）で討たれた。段5で曲輪の外にいて十秒に二歩も動かなければ、
  //   近くの敵がいても四秒だけ門の一筋の坂の下 (-8,-40) へ、次は門の口 (-8,-24) へ歩かせて筋へ戻す
  if (D.i === 8 && !C.k07Inside && u.pos.z < -17 && u.pos.z > -60 && u.pos.x > -22 && u.pos.x < 12) {
    const S = b._k07Hon || (b._k07Hon = { x: u.pos.x, z: u.pos.z, t: b.t, until: -1, n: 0, tx: 0, tz: 0 });
    if (Math.hypot(u.pos.x - S.x, u.pos.z - S.z) > 2) { S.x = u.pos.x; S.z = u.pos.z; S.t = b.t; }
    else if (b.t - S.t > 10 && b.t > S.until) {
      const low = S.n % 2 === 0 && Math.abs(u.pos.x + 8) > 1.2;
      S.tx = -8; S.tz = low ? -40 : -24; S.until = b.t + 4; S.t = b.t; S.n++;
    }
    if (b.t < S.until) {
      inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.leftPressed = false;
      p.yaw = Math.atan2(S.tx - u.pos.x, S.tz - u.pos.z); inp.axis = null; inp.k.add('KeyW'); inp.runHeld = true; b._k07St = '本抜' + S.tx + ',' + S.tz; return;
    }
  }
  // 11/21 10:00 UTC クラウド sawayama 持ち主（K582 の関所・cloud-11 の act bot 三本に一本）：段3で本人が三の丸の東の門の脇 (22〜27,-107) に
  //   八百秒立ったまま突き続け刻限（櫓の上の兵や門の向こうの届かない相手を「敵」と見て止まっていた）。櫓の上の兵は斬り合いの相手に数えず、
  //   段2・段3で門の外の脇に二十秒二歩も動かなければ、近くに敵がいても四秒だけ門の正面から内へ歩かせる
  if ((D.i === 3 || D.i === 5 || D.i === 6) && u.pos.x > 17 && u.pos.x < 34 && u.pos.z > -114 && u.pos.z < -99) {   // 11/22 05:20：段4（D.i 6）も同じ門の外で止まった（足跡 0510）
    const S = b._k07Gt || (b._k07Gt = { x: u.pos.x, z: u.pos.z, t: b.t, until: -1 });
    if (Math.hypot(u.pos.x - S.x, u.pos.z - S.z) > 2) { S.x = u.pos.x; S.z = u.pos.z; S.t = b.t; }
    else if (b.t - S.t > 10 && b.t > S.until) { S.until = b.t + 4; S.t = b.t; S.n = (S.n || 0) + 1; }   // 11/21 21:55：二十秒→十秒（門の外の止まりが百秒続いた）
    if (b.t < S.until) {
      // 11/21 21:20 UTC クラウド持ち主（K582 act bot 一秒の足跡・刻限負け 1070秒）：段3で (29,-103) に四百秒立ち、門脇の舵も
      //   斜めの的 (26,-106) へ押すだけで一歩も動かなかった。二度目ごとに、まず門の筋 z=-106 へ真っ直ぐ下ろしてから西へ入れる
      let [gx, gz] = sanGateAim(u.pos);
      if (S.n % 2 === 0 && Math.abs(u.pos.z + 106) > 1.6) { gx = u.pos.x + 0.5; gz = -106; }
      inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.leftPressed = false;
      p.yaw = Math.atan2(gx - u.pos.x, gz - u.pos.z); inp.axis = null; inp.k.add('KeyW'); inp.runHeld = p.sta > p.maxSta * 0.3; b._k07St = '門脇'; return;
    }
  }
  // 11/28 13:55：塀の際で二歩の内にいる相手は、塀を挟むと見えても斬り合いに任せる（塀の外の際で一歩先の加勢に斬られ続けた）
  if (b.army.nearestEnemy(u, 3.5, (o) => !o.downed && !o.dying && !o.fleeing && !o.isStruct && !o.perch && Math.abs(o.pos.y - u.pos.y) < 3 && (Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 2 || !b.army.wallBetween(u.pos, u.team, o.pos, false)))) { b._k07St = '敵'; return; }
  // 01/02 09:20 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 描かず 0852・0901 の足跡 一秒：名のある将 本人0／味方1 が四本に二本）：
  //   段4 で宇多頼忠が崩れて逃げる兵（fleeing）になると、共通の bot の打ち手（playbot.js strikeTarget・nearestEnemy）は逃げる兵を的にせず、
  //   本人は宇多の二〜十一m 先（二の丸の上の段の口 (-8,-40)・(2,-29)）に立ったまま四十秒の待ち（K1227UW・K0102UF2）が切れ、首は味方に取られた。
  //   人なら逃げる大将を追って突く。この戦の舵だけで、逃げる宇多が同じ段・三十m 内・塀なしなら追い、間合いに入れば突く（宇多の命・強さ・数・段の秒は同じ・?k0102uc=0 で前）
  if (K0102UC && D.i === 6 && !b.flags.udaDead) {
    const U = b.flags._udaRef?.alive ? b.flags._udaRef : b.army.units.find((v) => v.alive && v.team === 1 && v.name === '宇多頼忠');
    const ud = U ? Math.hypot(U.pos.x - u.pos.x, U.pos.z - u.pos.z) : 1e9;
    if (U && U.fleeing && !U.invuln && Math.abs(U.pos.y - u.pos.y) < 3 && ud < 30 && (ud < 2 || !b.army.wallBetween(u.pos, u.team, U.pos, false))) {
      inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.axis = null; inp.guardHold = false; inp.chargeHold = false;
      p.yaw = Math.atan2(U.pos.x - u.pos.x, U.pos.z - u.pos.z);
      if (ud < (p.weapon === 'sword' ? 1.6 : 2.4)) { inp.k.delete('KeyW'); inp.runHeld = false; inp.leftPressed = p.cd <= 0 && !p.pending && p.sta > p.maxSta * 0.15 && !p.guard; }
      else { inp.k.add('KeyW'); inp.runHeld = p.sta > p.maxSta * 0.15; inp.leftPressed = false; }
      b._k07St = '宇多追'; return;
    }
  }
  b._k07St = '';
  let x = null, z = null;
  // 11/19 01:50 UTC クラウド持ち主：段3（二の丸の下の段）の初め、段2で逃げる兵を追って三の丸の東の門 (18,-106) の外 (25〜32,-100〜-107) へ出た本人が、
  //   六十〜百八十秒そこに立った（act bot 足跡 六本のうち五本・段3の討ち取り0）。段3から先で東の門の外にいる時は、門の口の真ん中 (19,-106) へ、口に着けば三の丸の内 (11,-106) へ
  // 11/21 08:10 UTC クラウドか（K582 の関所・act bot：段2で三の丸の守りへのピンに180秒で16m までしか寄れず、段2 が283秒）：
  //   段2で段の的（守りの真ん中）が三の丸の塀の内にある間は、東の門の外の北寄り（z>-108）でも門の正面から内へ入れる
  const g2 = C.goal || C.at, sanIn2 = D.i === 3 && g2 && g2.x > -12 && g2.x < 17 && g2.z > -118 && g2.z < -96;
  if ((D.i >= 5 || (D.i === 3 && (u.pos.z < -108 || sanIn2))) && u.pos.x > 17 && u.pos.x < 44 && u.pos.z > -118 && u.pos.z < -90) { [x, z] = sanGateAim(u.pos); b._k07St = '門口'; }
  // 11/28 14:10 UTC クラウド佐和山の持ち主（K582・act bot --mobile 二本の足跡に舵の名）：段3で本人が大手の道の東の門の手前 (44,-96〜-102) に
  //   二本とも九十秒立った（門の舵の受け持ちの東の端 x 四十四歩の上で、舵が西へ・段の頭が東へと入れ替わり、速さ〇・二〜一・一）。段3から先でその東の際
  //   （四十四〜五十八歩・道の筋）にいれば、大手の道の門の前の点 (34,-100) へ歩かせて門の舵へ渡す
  else if (D.i >= 5 && u.pos.x >= 44 && u.pos.x < 58 && u.pos.z > -108 && u.pos.z < -84) { x = 34; z = -100; b._k07St = '門寄'; }
  // 12/23 07:30 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 0655〔失〕606秒 討2）：段2（三の丸）の初めに本人が尾根 (42,-38) から大手の道
  //   （(52,-86)→(34,-100)）を通らず西へ (23,-61)→(-7,-66) と二の丸の脇へ出て、二の丸の下の段の閉じた冠木門 (-8,-84) の内から三の丸の的へ南へ押し、
  //   四百二十秒動かず味方の備が崩れて負け。段2で二の丸の側（x -20〜34・z -86〜-30）にいて段の的が三の丸の内なら、来た道を戻す
  //   （下の段の内は北の口 (-8,-72) から出る→(23,-61)→(42,-40)。そこから下の『登』の舵が大手の道の (52,-86) へ渡す）。?k1223nb=0 で前
  else if (K1223NB && (D.i === 3 || D.i === 4) && (C.goal || C.at) && (C.goal || C.at).z < -92 && u.pos.x > -20 && u.pos.x < 34 && u.pos.z > -86 && u.pos.z < -30) {
    if (u.pos.x < 2 && u.pos.z < -70) { x = -8; z = Math.abs(u.pos.x + 8) > 1.2 && u.pos.z < -73 ? u.pos.z : -67; }
    else if (u.pos.x < 18) { x = 23; z = -61; }
    else { x = 42; z = -40; }
    b._k07St = '戻' + x + ',' + z;
  }
  // 11/21 16:10 UTC クラウド sawayama 持ち主（K582・act bot 携帯の見なし 三秒の足跡）：段2で本人が尾根の下 (70〜84,-43〜-64) を
  //   行き来して二百五十秒登らず（ピンへ最も近づけたのは五十〜七十m・刻限負けの元）。段2で尾根の登り（三十四歩より東）にいて
  //   槍の届く敵がいなければ、大手の道の一つ先の点へ歩かせて三の丸の門の前まで登らせる
  // 12/26 21:10 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 2048-2 の足跡 二秒：段2 が二百九秒。本人が気力切れの『避』で侍屋敷の南の尾根の麓
  //   (93〜114,-26〜-45) へ下がり、気力が戻っても (111,-27) に三十秒余り舵なし（『登』の受け持ちが x 九十二歩・z −三十八歩までで外れていた）。
  //   段2で麓（x 八十四〜百十八・z −十六〜−三十八）にいて槍の届く敵がいなければ、大手の道の点 (86,-26)→(82,-42) へ歩かせて『登』へ渡す（?k1226k07ft=0 で前）
  else if (K1226FT && D.i === 3 && u.pos.x >= 84 && u.pos.x < 118 && u.pos.z > -38 && u.pos.z < -16) {
    if (u.pos.x > 88) { x = 86; z = -26; } else { x = 82; z = -42; }
    b._k07St = '麓' + x + ',' + z;
  }
  else if (D.i === 3 && u.pos.x >= 34 && u.pos.x < 92 && u.pos.z > -100 && u.pos.z < -38 && u.pos.y > 4) {
    let k = 10, best = Infinity;
    for (let i = 10; i <= 13; i++) { const d = Math.hypot(ROUTE[i][0] - u.pos.x, ROUTE[i][1] - u.pos.z); if (d < best) { best = d; k = i; } }
    const j = Math.min(13, k + 1); x = ROUTE[j][0]; z = ROUTE[j][1]; b._k07St = '登' + x + ',' + z;
  }
  // 11/21 06:10 UTC クラウド持ち主（K582 の関所・act bot 足跡 二秒ごと）：段3で本人が東の門をくぐって三の丸の内 (15,-107) に入ると、
  //   段の頭が門の外へ逃げる鉄砲衆を追って東へ出し、上の舵がまた内へ戻す行き来を二百秒続け、戦が八百四十秒の打ち切りに届いた（三本続けて）。
  //   段3・段4で三の丸の内にいる間は、逃げる兵を追わず奥の口の筋 (-8,-100) へ寄せてから北の口 (-8,-90) へ抜ける
  // 12/05 08:50 UTC クラウド佐和山の持ち主（K582・act bot --mobile 三秒の足跡 0844）：段3で本人が三の丸の奥の口を抜けて二の丸の下の段の門の前 (-10,-90) に
  //   着いても、門が閉じている間に段の頭が三の丸の内 (-5,-98) へ下げ、上の『奥』の舵がまた口へ寄せる行き来を六十秒（段3 の初めの討ち取り0）。
  //   段3で口と門の間（門の前）にいる間は、門が閉じていれば門の手前 (-8,-93.5) で待ち、破れれば門をくぐって曲輪の内 (-8,-80) へ上がる
  else if (D.i === 5 && u.pos.z >= -96.5 && u.pos.z < (b.flags.gateOpen?.ni3_n ? -82 : -86) && Math.abs(u.pos.x + 8) < 6) {
    if (b.flags.gateOpen?.ni3_n) { x = -8; z = -80; b._k07St = '門入'; }
    // 12/05 09:05：門前 (-8,-90) は閉じた門の扉越しの槍が届き、傷を受けて三の丸へ退いた（足跡 0857）。槍の届かない口と門の間 (-8,-93.5) で待つ
    else if (Math.hypot(u.pos.x + 8, u.pos.z + 93.5) > 1.5) { x = -8; z = -93.5; b._k07St = '門前'; }
    else { inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.axis = null; p.yaw = Math.atan2(0, 1); b._k07St = '門待'; return; }
  }
  else if ((D.i === 5 || D.i === 6) && u.pos.x > -12 && u.pos.x <= 17 && u.pos.z > -118 && u.pos.z < -96.5) {
    x = -8; z = Math.abs(u.pos.x + 8) > 1.2 ? -100 : -90; b._k07St = '奥' + x + ',' + z;
  }
  // 11/19 02:00 UTC クラウド持ち主：段4で二の丸の門が破れて六十〜百二十秒たっても本人が曲輪へ一度も入らず（k07Entered 0）、門の下の尾根 (-8,-48〜-65)・
  //   曲輪の東の外 (8,-41) をうろつき、宇多の隊は先に入った味方が討って段4の本人の討ち取り0〜2（act bot 足跡三本・POSLOG_X）。門が破れたら曲輪の内 (NI1) へ上がる
  else if (D.i === 6 && b.flags.gateOpen?.ni1_n && !C.k07Inside && u.pos.z < -39.5 && u.pos.z > -76 && u.pos.x > (K1219NM ? -45 : -24) && u.pos.x < 14) {
    // 尾根の口（-72・-62・-50・-40）はどれも x=-8 の一筋。sawayamaWay の半歩の揃える点 (-8,-59)(-8,-66) の前で六十〜百秒止まった（02:15 足跡）ので、筋へ寄せてから真っ直ぐ登る
    x = -8; z = Math.abs(u.pos.x + 8) > 1.2 ? u.pos.z + 2.5 : NI1.z; b._k07St = '曲' + Math.round(x) + ',' + Math.round(z);
  }
  // 11/19 03:00 UTC クラウド持ち主：段5（本丸）で本丸の門が開いても、本人が門の坂の下 (-8,-25〜-47・高さ45) を百〜二百秒行き来し、
  //   坂の上の門の口 (-8,-20・高さ48) に立つ旗本とは高さが三つ違って槍を合わせず、段5の討ち取り0〜1（act bot 足跡 六本とも）。
  //   門が開いて曲輪の外にいる間は、門の一筋 x=-8 へ寄せてから坂を登り本丸の内 (-8,-12) へ
  // 11/21 08:00 UTC クラウド sawayama 持ち主：段5で本丸の東の石垣の外 (4〜11,-17〜8) を百四十秒うろつき、門へ回らず時間切れ（act bot 1061秒）。
  //   門が開いて東の外にいれば、石垣の北東の角の外 (6,-24) へ回してから下の門の一筋の舵に渡す
  else if (D.i === 8 && b.flags.gateOpen?.hon && !C.k07Inside && u.pos.x > 4.5 && u.pos.x < 18 && u.pos.z >= -17 && u.pos.z < 16) {
    x = 6; z = -24; b._k07St = '本東';
  }
  // 11/22 11:00 UTC クラウド sawayama 持ち主（K582・act bot 携帯の見なし 三本続けて段5で倒れた・足跡に舵の名）：門の坂から東へ流れた本人が
  //   本丸の北東の角の外 (8〜14,-17〜-28・高さ41〜42) に出ると、上の二つの舵のどちらにも掛からず（本東は z≧-17・本は x<8）、段の頭が天守の前へ真っ直ぐ
  //   向けて石垣の下で旗本に囲まれ、十秒余りで討たれた。その間にいれば、角の外の坂の口 (5,-24) へ戻してから門の一筋の舵に渡す
  else if (D.i === 8 && b.flags.gateOpen?.hon && !C.k07Inside && u.pos.x >= 7.5 && u.pos.x < 18 && u.pos.z < -17 && u.pos.z > -30) {
    x = 5; z = -24; b._k07St = '本角';
  }
  // 12/25 21:45 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 2136 の足跡 1009〜1049秒：段5 で本人が本丸の北東の角の際 (5,-17) と (5,-12) を
  //   『本東』『本-8,-15』と行き来して四十秒、刻限で任務失敗）：角の際 (x 3〜8・z -22 より上) から門の一筋 (-8) へ斜めに向けると北の石垣の角に掛かる。
  //   その間は先に真下 (z -23) へ下げてから門の一筋へ（?k1225k07hc=0 で前）
  else if (D.i === 8 && b.flags.gateOpen?.hon && !C.k07Inside && u.pos.z < -17 && u.pos.z > -22 && u.pos.x > 3 && u.pos.x < 8 && !/[?&]k1225k07hc=0\b/.test(globalThis.location?.search || '')) {
    x = Math.max(5, u.pos.x); z = -23; b._k07St = '本下';
  }
  else if (D.i === 8 && b.flags.gateOpen?.hon && !C.k07Inside && u.pos.z < -17 && u.pos.z > -60 && u.pos.x > -22 && u.pos.x < 8) {
    x = -8; z = Math.abs(u.pos.x + 8) > 1.2 ? u.pos.z + 2.5 : -12; b._k07St = '本' + Math.round(x) + ',' + Math.round(z);
  }
  // 11/21 04:10 UTC クラウド持ち主：act bot 五本のうち三本で段3（二の丸の下の段）に本人が三の丸の東の門の外 (23〜29,-98〜-105) か
  //   尾根の東の下 (91,-86・高さ4.5) に三百〜五百秒動けず、二本は段5で倒れた（足跡 POSLOG）。段2・段3で十二秒に二歩も動かず槍の届く敵もいなければ、
  //   五秒だけ大手の道（三の丸の尾根の登り）の近い点へ、二度目は一つ手前の点へ歩かせて筋へ戻す
  // 11/21 20:15 UTC クラウド sawayama 持ち主（K582・act bot 携帯の見なし 一秒の足跡 三本に一本の刻限負け 1069秒）：段3で東の門の外 (28〜34,-100〜-104) で
  //   十二秒の足止めの抜け道が大手の道の点 (34,-100)→(52,-86) へ東へ戻し、門から遠ざかって入り直すのを四百秒繰り返した。段3で東の門の外にいる間は
  //   この抜け道を使わず、上の門の脇の舵（二十秒動かなければ門の正面から内へ）に任せる
  const atSanGate = D.i === 5 && u.pos.x > 17 && u.pos.x < 44 && u.pos.z > -118 && u.pos.z < -90;
  // 11/28 11:20 UTC クラウド佐和山の持ち主（K582・描かずの試し _k07_sanprobe.mjs）：段3で本人が閉じた二の丸の下の段の門 (-8,-84.5) の前で
  //   掛矢の打ち破りを待って十二秒止まると、この抜け道が大手の道の一つ手前の点＝三の丸の内 (4,-107) へ下げ、門と三の丸の間を行き来して段3の討ち取り0。
  //   門が開くまでは門の前で待たせる（門が破れれば段の頭が内へ入れる）
  const atNi3Gate = D.i === 5 && !b.flags.gateOpen?.ni3_n && u.pos.z > -96 && u.pos.z < -84 && Math.abs(u.pos.x + 8) < 6;
  if ((D.i === 3 || D.i === 5) && !atSanGate && !atNi3Gate) {
    const S = b._k07Stk || (b._k07Stk = { x: u.pos.x, z: u.pos.z, t: b.t, until: -1, tx: 0, tz: 0, n: 0 });
    if (Math.hypot(u.pos.x - S.x, u.pos.z - S.z) > 2) { S.x = u.pos.x; S.z = u.pos.z; S.t = b.t; }
    else if (b.t - S.t > 12 && b.t > S.until) {
      let k = 9, best = Infinity;
      for (let i = 9; i <= 15; i++) { const d = Math.hypot(ROUTE[i][0] - u.pos.x, ROUTE[i][1] - u.pos.z); if (d < best) { best = d; k = i; } }
      const j = S.n % 2 ? Math.max(9, k - 1) : (best < 3 ? Math.min(15, k + 1) : k);
      S.tx = ROUTE[j][0]; S.tz = ROUTE[j][1]; S.until = b.t + 5; S.t = b.t; S.n++;
      // 11/21 22:05 UTC クラウド sawayama 持ち主（K582・act bot 二秒の足跡）：段3で三の丸の内 (6,-105) に十二秒止まると、この抜け道が
      //   一つ手前の点＝東の門 (18,-106) へ戻し、門の外で四百秒行き来した（段3 が564秒）。三の丸の内では後ろへ戻さず、
      //   北の口 (-8,-96) と、南へ五歩よけた所を交互に指す
      if (D.i === 5 && u.pos.x > -12 && u.pos.x <= 17 && u.pos.z > -118 && u.pos.z < -96.5) {
        if (S.n % 2) { S.tx = -8; S.tz = -96; } else { S.tx = u.pos.x - 2; S.tz = Math.max(-116, u.pos.z - 5); }
      }
    }
    if (b.t < S.until) { x = S.tx; z = S.tz; b._k07St = '抜' + x + ',' + z; }
  }
  // 12/05 13:55 UTC クラウド佐和山の一時間の持ち主（K582・act bot --mobile 1342 刻限負け 1320秒）：段3で本人が三の丸の奥の南の角
  //   (-6,-115) に九百秒止まった。三の丸の奥の二つの建物 (-11〜-6.4,-117〜-112.4)・(-6.3〜-1.8,-114.8〜-111.3) の間は幅0.1m で抜けられず、
  //   三つ並びの建物の南の袋に入ると『奥』も『抜』も北の口へ真っ直ぐ押して建物の壁に当たり続けた（描かずの試し _k07_sanprobe.mjs で同じ所に止まる）。
  //   三つ目の建物 (-0.9〜3.6) との間も幅0.9m で抜けられず、北へ抜ける口は三つ目の東と隅櫓の西の間 (4〜9.6) だけ。
  //   袋の内 (x -6.9〜5・z<-110.6) では東の口 (6.8,-116) へ出し、口に着けば北 (6.8,-109) へ上げてから北の口へ
  // 12/05 18:35 UTC 佐和山の一時間の持ち主（act bot 足跡 1807 刻限負け 1320秒）：段3で本人が一つ目と二つ目の建物の間の隙 (-6.35,-114) に挟まり九百秒。
  //   『抜』は西 (-8.4,-116)、『袋東』は東へ真っ直ぐ押して、どちらも建物の壁に当たった。隙の筋（x -6.9〜-6.2・二つ目の建物の南の端 -114.8 より北）では真南へ抜けさせる
  if (D.i >= 3 && D.i <= 6 && x != null && u.pos.x > -6.9 && u.pos.x < -6.2 && u.pos.z > -115.3 && u.pos.z < -110.6) { x = u.pos.x; z = -116.2; b._k07St = '袋南'; }
  else if (D.i >= 3 && D.i <= 6 && u.pos.z < -110.6 && u.pos.z > -118 && u.pos.x > -6.9 && u.pos.x < 9.5 && x != null && z > u.pos.z + 3) {
    if (u.pos.x < 5.2) { x = 6.8; z = Math.min(-115.8, Math.max(-117, u.pos.z)); b._k07St = '袋東'; }
    else { x = 6.8; z = -109; b._k07St = '袋北'; }
  }
  if (x == null || Math.hypot(x - u.pos.x, z - u.pos.z) < 1.2) return;
  inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.leftPressed = false;
  // 11/21 クラウドか：気力が三割を切れば走らずに歩く（走り続けて二割を切ると段の頭が味方の後ろへ退かせ、門の外との行き来になる）
  p.yaw = Math.atan2(x - u.pos.x, z - u.pos.z); inp.axis = null; inp.k.add('KeyW'); inp.runHeld = p.sta > p.maxSta * (D.i === 3 || D.i === 5 || D.i === 6 ? 0.45 : 0.3);   // 12/05 08:10：段2（D.i 3）も四割五分（足跡：三の丸の東の門の外へ気力三〜四割で着き『庇・退』を百秒）
    // 段3・段4は四割五分で歩きに（二割二分を切ると段の頭が門の外へ退かせる）
}
const OTE_IN = 7;   // ROUTE の [113, -9]：枡形を出た所
const RF = { d: 0, s: 0, x: 0, z: 0 }, RT = { d: 0, s: 0, x: 0, z: 0 };
function sawayamaWay(army, u, want) {
  const q = u._k07Way || (u._k07Way = { x: 0, z: 0, t: -1, active: false, botRadius: 2 });
  // 同じ曲輪の内で打ち合う時は虎口の整列点へ戻さない。
  // 門を抜けた直後も案内が穂先の行き先を奪い、守り手が打ち返せなくなっていた。
  const foe = u.target;
  if (foe?.alive && !foe.isStruct && Math.abs(foe.pos.y - u.pos.y) < 3 &&
    Math.hypot(foe.pos.x - u.pos.x, foe.pos.z - u.pos.z) < 10) {
    for (const yard of PLAN.kuruwa) {
      const p = yard.poly;
      if (u.pos.x > p[0][0] && u.pos.x < p[1][0] && u.pos.z > p[0][1] && u.pos.z < p[2][1] &&
        foe.pos.x > p[0][0] && foe.pos.x < p[1][0] && foe.pos.z > p[0][1] && foe.pos.z < p[2][1] &&
        !army.wallBetween(u.pos, u.team, foe.pos, false)) {
        q.active = false; q.t = -1;
        return want;
      }
    }
  }
  // 搦手の列も、押し合いで口の横へ出たら同じ側で中央へ揃えてから通す。
  // 道順だけに任せると、西の丸の東の口の脇で田中と侍が塀へ斜めに寄り続ける。
  // 先頭が本丸へ入って攻撃に替わっても、後続は西の丸と本丸の口を通す。
  if (u.group?._k07Karame && (u.group.order === 'path' || u.group.order === 'attack')) {
    for (const gate of PLAN.koguchi) {
      if (gate.id !== 'nishi_w' && gate.id !== 'nishi_e' && gate.id !== 'hon_w') continue;
      const x = gate.at[0], z = gate.at[1], side = u.pos.x <= x ? -1 : 1;
      if (Math.abs(u.pos.x - x) > 7 || Math.abs(u.pos.z - z) > 8 ||
        (want.x - x) * side >= 0) continue;
      q.z = z;
      q.x = Math.abs(u.pos.z - z) > 0.8 ? x + side * 4 : x - side * 4;
      q.botRadius = 0.5;
      return q;
    }
    // 本丸に近づいても大手側の尾根へ戻さない。
    return want;
  }
  // 次の曲輪への進軍や曲輪への戻りで行き先が替わったら、前の向きの道を使わない。
  if (q.wantX !== want.x || q.wantZ !== want.z) {
    q.wantX = want.x; q.wantZ = want.z; q.t = -1;
  }
  if (q.t > army.time && q.active && Math.hypot(q.x - u.pos.x, q.z - u.pos.z) > 2.4) return q;
  if (q.t > army.time && !q.active) return want;
  q.t = army.time + 0.3; q.active = false; q.botRadius = 2;
  const masu = u.isPlayer && masuOut(u.pos, want);
  if (masu) { q.active = true; q.botRadius = 0.4; q.x = masu[0]; q.z = masu[1]; return q; }
  const ward = u.isPlayer && wardOut(u.pos, want, GATES);
  if (ward) { q.active = true; q.botRadius = 0.5; q.x = ward[0]; q.z = ward[1]; return q; }
  // 11/21 クラウド k365-cloud-10（act bot POSLOG：③の331〜530秒、本人が尾根の東の谷の底 (76〜91,-86・高さ5) に二百秒止まった）：
  //   道筋から三十歩より離れると行き先 (-8,-78・高さ35) へ真っ直ぐ向け、谷から尾根の崖へ押し続けていた。谷の底（高さ9未満）から
  //   尾根や城へ向かう時は、平らな谷を北へ歩いて三の丸の尾根の下（SAN_FOOT）へ戻し、そこから道筋で登らせる（人の行き先の案内 hud_route も同じ）
  //   （描かずで谷の底に置いて歩かせると、下の二の丸の段の口へ揃える決まり（x≥2・z-86〜-70）が先に効き、行き先が二歩南と尾根の下へ0.3秒ごとに替わって九十秒動かなかった。ここで先に見る）
  if (u.pos.x > 58 && u.pos.z < -56 && u.pos.z > -118 && u.pos.y < 7 && want.x < 60) {   // 尾根の下（高さ7〜9）では道筋へ渡す（行き来して止まらない）
    q.active = true; q.x = SAN_FOOT.x; q.z = SAN_FOOT.z - 4; return q;
  }
  // 三の丸の東門の脇へ押された長谷川の手も、塀へ斜めに寄らず門の正面へ揃える。
  // （21, -99）から最寄りの尾根道を指すだけでは、門の南の塀に当たり続ける。
  // 11/18 22:10 UTC クラウド持ち主：段3の初め、段2で逃げる兵を東の山腹 (43,-94) まで追った本人が (27,-99) の塀の外の斜面で七十秒止まった
  //   （act bot 足跡・段3が百六十秒で討ち取り0）。東の外は三十六歩まで、門の正面の尾根道へ揃えてから入る
  if (u.pos.x > 11 && u.pos.x < 36 && u.pos.z > -118 && u.pos.z < -92 &&
    ((u.pos.x >= 18 && want.x <= 18) || (u.pos.x < 18 && want.x >= 18))) {
    const side = u.pos.x >= 18 ? 1 : -1;
    q.active = true; q.botRadius = 0.5; q.z = -106;
    // 11/18 23:15 UTC クラウド持ち主：外から揃える点 (22,-106) は櫓門の脇の角で、(21,-102) から寄れず本人が五百秒動かなかった（act bot 足跡・段3〜段5 討ち取り1）。
    //   外から入る時は門の正面の八歩外 (26,-106) で揃える
    q.x = Math.abs(u.pos.z + 106) > 0.8 ? 18 + side * (side > 0 ? 8 : 4) : 18 - side * 4;
    return q;
  }
  // 三の丸の奥の口では、近い持ち場へも塀を斜めに横切らず、口の正面へ揃えてから出入りする。
  // 距離だけで道案内を省くと、長谷川の手が口の横の塀で止まる。
  // 行軍中は隊列の持ち場でなく進軍先で出入りを決め、口の三歩先まで通す。
  // 持ち場が口に残ると、先に出た長谷川が後列へ戻され続ける。
  const sanMarch = u.group?.order === 'move' && u.group._k07Go;
  const laneX = -8 + (sanMarch ? (u.slot % 2 ? 0.65 : -0.65) : 0);
  const sanTo = sanMarch || want;
  const sanOut = sanMarch ? u.pos.z < -93 && sanTo.z > -93 : u.pos.z <= -96 && sanTo.z > -96;
  const sanIn = sanMarch ? u.pos.z > -99 && sanTo.z < -99 : u.pos.z > -96 && sanTo.z < -96;
  if (u.pos.x > -12 && u.pos.x < 18 && u.pos.z > -110 && u.pos.z < -86 &&
    sanTo.x > -20 && sanTo.x < 18 && (sanOut || sanIn)) {
    // 口へ揃える幅は一歩。手前で一歩半〜二歩の到着扱いにすると、横へ揃わず同じ所で止まり続ける。
    q.active = true; q.x = laneX; q.botRadius = 0.5;
    const inside = sanOut;
    // 中央へ一歩以内に揃える前に到着扱いで止まらないよう、整列点には半歩まで寄せる。
    q.botRadius = 0.5;
    // 行軍中は境が -93・-99 なので、抜ける行き先を境と同じ点にすると、着いた兵が境の手前に残って止まる
    //   （11/18 クラウドせ act bot：長谷川の手7人と鉄砲衆が (-8,-93) に重なった）。一歩先へ送る。
    q.z = Math.abs(u.pos.x - laneX) > 0.8 ? (inside ? -99 : -93) : (inside ? (sanMarch ? -92 : -93) : (sanMarch ? -100 : -99));
    return q;
  }
  // 行軍の後列は持ち場が前の門に残っていても、次の曲輪へ通す。
  // 二の丸は入口だけでなく奥の口も中央へ揃え、中の段を通過する時も塀を斜めに横切らない。
  const niTo = sanMarch || want;
  for (const yard of PLAN.kuruwa) {
    if (yard.id !== 'ni3' && yard.id !== 'ni2' && yard.id !== 'ni1') continue;
    const north = yard.poly[0][1], south = yard.poly[2][1];
    if (niTo.x <= -20 || niTo.x >= 2) continue;
    if (niTo.z > north && niTo.z < south &&
      (u.pos.x <= -20 || u.pos.x >= 2) && u.pos.x > -50 && u.pos.x < 30 && u.pos.z > north - 2 && u.pos.z < south + 2) {   // 11/21 cloud-10：尾根の東の谷 (x80) にまで効いて南へ引き戻していた。段の脇（三十歩内）だけ
      q.active = true;
      q.x = u.pos.x <= -20 ? Math.min(u.pos.x, -22) : Math.max(u.pos.x, 4);
      q.z = north - 4;
      return q;
    }
    if (u.pos.x <= -20 || u.pos.x >= 2) continue;
    for (let side = 0; side < 2; side++) {
      const edge = side ? south : north;
      // 口を三歩抜けるまで誘導する。反対へ戻る時も同じ口を使う。
      const dir = niTo.z > edge + 1 ? 1 : niTo.z < edge - 1 ? -1 : 0;
      const along = (u.pos.z - edge) * dir;
      if (!dir || along < -7 || along >= 2.5) continue;
      q.active = true; q.botRadius = 0.5; q.x = laneX;
      // 11/19 01:15 UTC クラウド持ち主：本人が二の丸の下の段の奥の口 (-9,-74) で、口の中央から一歩ずれたまま味方に挟まれて揃えられず、
      //   揃える点 (-8,-76) の前で百三十秒動けなかった（act bot 足跡・段4の討ち取り0）。口の幅は五歩なので、本人は一歩半のずれまで通す
      q.z = Math.abs(u.pos.x - laneX) > (u.isPlayer ? 1.6 : 0.8) && along <= 0 ? edge - dir * 4 : edge + dir * 3;
      return q;
    }
  }
  if (Math.hypot(want.x - u.pos.x, want.z - u.pos.z) < 9) return want;
  // 11/28 08:00 UTC クラウド佐和山の持ち主（act bot --mobile 三本に一本 任務失敗 1068秒：段2『三の丸の尾根の下へ行け』で本人が
  //   大手門の内の北の隅 (109〜116,5〜7) に九百秒詰まった）：枡形の北の壁（z 4.5）と侍屋敷の東の土塁の間の隅では、
  //   近い道の点が枡形の中の曲がり (112.5,-0.5) になり、壁越しに戻そうとして動けなかった。隅にいて西（侍屋敷の奥）へ向かう時は、
  //   先に隅の口 (103,9) へ西へ出す（足跡では 109,7→97,13 と西へ開いている）
  if (u.pos.x > 105.5 && u.pos.x < 116.5 && u.pos.z > 4.6 && u.pos.z < 14 && want.x < 105) {
    q.active = true; q.x = 103; q.z = 9; return q;
  }
  routeAt(want.x, want.z, RT);
  // 侍屋敷の中から奥へ向かう時は、枡形の中の道（大手門の内の曲がり）へ戻さない（枡形の西の塀に詰まり、門の外へ押し出されていた）
  routeAt(u.pos.x, u.pos.z, RF, RT.s >= OTE_IN && u.pos.x > 74 && u.pos.x < 111 && Math.abs(u.pos.z) < 26 ? OTE_IN : 0);
  if (RF.d > 30 || RT.d > 30 || Math.abs(RT.s - RF.s) < 0.6) return want;
  q.active = true;
  if (RF.d > 4) { q.x = RF.x; q.z = RF.z; return q; }
  const fwd = RT.s > RF.s;
  let i = fwd ? Math.floor(RF.s) + 1 : Math.ceil(RF.s) - 1;
  i = Math.max(0, Math.min(ROUTE.length - 1, i));
  if (Math.hypot(ROUTE[i][0] - u.pos.x, ROUTE[i][1] - u.pos.z) < 2.4) i += fwd ? 1 : -1;
  if (i < 0 || i >= ROUTE.length || (fwd ? i > RT.s : i < RT.s)) { q.x = RT.x; q.z = RT.z; }
  else { q.x = ROUTE[i][0]; q.z = ROUTE[i][1]; }
  return q;
}

// 隊の要（anchor）の次の行き先：道の上の一つ先の曲がり角（行き先が道から遠ければそのまま）
const RA = { d: 0, s: 0, x: 0, z: 0 }, RB = { d: 0, s: 0, x: 0, z: 0 };
function wayNext(p, to, out) {
  routeAt(to.x, to.z, RB); routeAt(p.x, p.z, RA, RB.s >= OTE_IN && p.x > 74 && p.x < 111 && Math.abs(p.z) < 26 ? OTE_IN : 0);
  if (RB.d > 30 || Math.abs(RB.s - RA.s) < 0.6) { out.x = to.x; out.z = to.z; return out; }
  if (RA.d > 3) { out.x = RA.x; out.z = RA.z; return out; }
  const fwd = RB.s > RA.s;
  let i = fwd ? Math.floor(RA.s) + 1 : Math.ceil(RA.s) - 1;
  if (Math.hypot(ROUTE[i][0] - p.x, ROUTE[i][1] - p.z) < 1.5) i += fwd ? 1 : -1;
  if (i < 0 || i >= ROUTE.length || (fwd ? i > RB.s : i < RB.s)) { out.x = to.x; out.z = to.z; }
  else { out.x = ROUTE[i][0]; out.z = ROUTE[i][1]; }
  return out;
}

// ---- 旗と篝火：東軍の寄せ口・石田の曲輪 ----
function flags(rt) {
  const W = rt.world;
  rt.scene.add(jinmaku(W, START.x + 20, START.z, 14, 11, 4, { mon: 'kobayakawa' }));   // 陣幕の中に秀秋と旗本（AV18・BH1）
  for (const [x, z] of [[START.x - 2, START.z - 7], [START.x - 2, START.z + 7], [START.x + 4, START.z - 14]]) rt.scene.add(nobori(W, x, z, KOBA.flag, 6));
  for (const [x, z] of [[START.x + 2, START.z - 4], [START.x + 2, START.z + 5]]) rt.scene.add(kagaribi(W, x, z));
  // 石田の旗：大手の土塁の上・三の丸・二の丸・本丸・西の丸・南の尾根の太鼓丸と法華丸
  //   曲輪が落ちるたびに倒すので覚えておく（k07/hata.js）
  rt.flags.ishidaFlags = [];
  for (const [x, z] of [[114, -10], [114, 10], [108, 12], [12, -100], [-2, -112], [-14, -80], [-14, -56], [-14, -34], [-18, -12], [-2, 8], [-48, -10], [-16, 30], [-4, 38], [-12, 60], [4, 70]]) {
    const g = nobori(W, x, z, 'ishida', 5);
    rt.scene.add(g);
    rt.flags.ishidaFlags.push({ g, x, z, y: g.position.y, r: (x * 7 + z * 3) % 6.28 });
  }
  for (const [x, z] of CASTLE_FIRES) rt.scene.add(kagaribi(W, x, z));
  // 11/18 クラウド35（K365 城の見た目）：夕暮れの段で、麓から山上の本丸・二の丸・太鼓丸の篝火が見えず、城山が暗いだけだった。
  //   篝火の所に遠くでも見える小さな橙の火の点（props.js の farFireDots・夕と夜だけ灯る・光源は増やさない）
  rt.scene.add(farFireDots(CASTLE_FIRES.map(([x, z]) => [x, W.heightAt(x, z) + 3.5, z]), W));
}

// 城内の守りは曲輪ごとの持ち場に置く。共通の出現位置の補正で塀の外や別の尾根へ移さない。
// 11/18 act bot「九分で八人・斬り合う相手が少なくて退屈」（味方の討ち取り174）：本人の二十歩内で打ちかかる敵の組を一つだけ本人へ向ける
//   （岩村・木津川口の huntPlayer の小さい形）。敵の数・強さは変えない。本人の命が六割半を切った時・塀を挟んだ時・組が崩れた時・持ち場を守る組は外す。
function huntPlayer(rt, dt) {
  const F = rt.flags;
  if ((F._huntT = (F._huntT || 0) - dt) > 0) return;
  F._huntT = 0.5;
  const P = rt.player.u, D = F.dp;
  const on = P?.alive && D && D.on && P.hp >= P.maxHp * 0.65;
  const c = F._huntC || (F._huntC = { x: 0, y: 0, z: 0 });
  // 11/19 cloud-10（司令塔「遊ぶ人にも起きうるので戦の側で」）：本人の十歩内に斬り合える敵が二十秒いない時は（塀の外で鉄砲を構えて立つ・遅れて歩く）、
  //   塀・段の高さを問わず六十歩内の組を本人へ向ける。兵は城の道（moveWay＝口）を通って来る。斬り合いが始まれば元の決まりへ戻る
  const near = P?.alive && rt.army.nearestEnemy(P, 10, (o) => !o.fleeing && !o.downed && !o.perch && !o.isStruct && Math.abs(o.pos.y - P.pos.y) < 3);
  F._quietT = near ? 0 : (F._quietT || 0) + 0.5;
  const quiet = F._quietT > (K1219OQ && D && D.i === 0 && P?.pos.x > 110 ? 8 : 20);
  const ok = (g) => {
    if (!on || g.team !== 1 || g.routed || !g.count || (g.order !== 'attack' && g.order !== 'hold') || g.noHunt || (K1219HF_OFF ? g.fixed : g.fixed && (g === F.tsugu || !g.aggro) || g._k07Gate) || /櫓/.test(g.name || '') || g.units.some((u) => u.perch)) return false;   // 櫓の上の守り（main の castle_plan の櫓門・隅櫓の守り）は降りて来ないので向けない（11/19 二つの枠を櫓の守りが取り、大手で斬り合いが起きなかった）   // fixed：本丸の床几の石田一族（討てない）は向けない
    g.center(c); c.y = rt.world.heightAt(c.x, c.z);
    // 11/18 cloud-10：曲輪の持ち場（hold）の組も、本人が十六歩内・同じ段（高さの差三歩内）・塀を挟まない時は本人へ打ちかかる（act bot 十分で突き十七・討ち取り六〜九）
    // 大手・侍屋敷・三の丸（攻めの組）は本人から三十歩ほどで味方とぶつかり、本人は五分近く一人も討てなかった（描かずの通し 11/18）→攻めの組は三十五歩から本人へ
    // 11/19 cloud-10 中学生 bot：段の場から四十歩より遠くで遅れて歩く間（三の丸の段で印75〜90m・近くに敵無し30秒）は、攻めの組を七十歩から本人へ向けて迎えに来させる
    const at = D.cur?.at, far = at && Math.hypot(P.pos.x - at.x, P.pos.z - at.z) > 40;
    const r = g.order === 'hold' ? 22 : far ? 70 : 35;   // 持ち場の組は十六→二十二歩（11/18 二組にしても九分で八人の回が残った）
    if (quiet) return Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < Math.max(r, 60);
    return Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < r && (g.order !== 'hold' || Math.abs(c.y - P.pos.y) < 3) && !rt.army.wallBetween(c, g.team, P.pos);
  };
  // 11/18 cloud-10：main と合わせた形の act bot 3回で「退屈」が戻った（討ち取り10・2・4）→本人へ向ける組を二つまで（11/19 三つにすると囲まれた本人が退いて突きが減った＝二つのまま）
  const H = F._hunters || (F._hunters = []);
  for (let i = H.length - 1; i >= 0; i--) {
    const g = H[i];
    if (g.focus === P && ok(g)) continue;
    if (g.focus === P) { g.focus = null; for (const u of g.units) if (u.target === P) { u.target = null; u.aiT = 0; } }
    H.splice(i, 1);
  }
  if (!on) return;
  for (const g of rt.army.groups) { if (H.length >= 2) break; if (!g.focus && !H.includes(g) && ok(g)) { g.focus = P; H.push(g); if (!g._k07Soft) { g._k07Soft = true; for (const u of g.units) if (u.alive && !u.name && u.maxHp) u.hp = Math.min(u.hp, u.maxHp * 0.7); } } }   // 11/19 本人へ来る組の名無しの兵は命を七割に（突き25で七人＝斬っても倒し切れず退屈）
}
const OTE_KEEP = () => keep('大手の守り', OTE, [{ type: 'samurai', n: 5 }, { type: 'ashigaru', n: 14 }, { type: 'gun', n: 5 }, { type: 'bow', n: 3 }]);
// 12/26 04:25 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 0421 POSLOG_X：段3『二の丸の下の段の守り』は先に組頭の二人だけ置かれ（preAll の lite）、
//   残りが兵の上限で削られて段の間ずっと二人＝段3 の本人の討0・十二分で七人。0416 は残りが上限の外の西 (-85,-60) から歩いて来て段の刻限まで曲輪に入れず）：
//   段3〜5 の守りの組に ck（人数）を書き、残りを出す時も書いた人数まで上限の外で出す（一宮の 12/26 と同じ共通の preCk・capKeep。数と強さは書いた通り・?k1226k07pc=0 で前）
// 12/26 14:10 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 1347：段1 の九十秒に侍屋敷の二の手・三の手の残り八人と櫓下の石田勢十一人に一度に囲まれ、
//   本人が百十七秒で倒れた〔失〕）：櫓下の石田勢は、段の組の残りが十人以下になるまで（遅くとも二十秒）待って出る（数と強さは同じ・b_depth の waitFew・?k1226k07wf=0 で前）
const K1226WF = !/[?&]k1226k07wf=0\b/.test(globalThis.location?.search || '');
const K1226CK = !/[?&]k1226k07pc=0\b/.test(globalThis.location?.search || '');
const K1227IW = !/[?&]k1227k07iw=0\b/.test(globalThis.location?.search || '');   // 12/27 井伊の陣を後ろの起こし（fujin_wake rearPush）で出さない
const keep = (name, at, list, o = {}) => ({ name, from: { x: at.x + (o.dx || 0), z: at.z + (o.dz || 0) }, width: o.width || 8, list, seek: o.seek || 45, morale: o.morale || 92, dmg: o.dmg ?? 0.28, noGuard: o.noGuard !== false, ...(o.noRout ? { noRout: o.noRout } : {}), ...(o.ck && K1226CK ? { capKeep: o.ck, preCk: o.ck } : {}) });

// 12/08 K826 枡形の上の石田鉄砲衆（12/15 kaito「突然敵が生まれるのはやめて」：開戦の時から据える。begin でも呼ぶが、据えてあれば何もしない）
function sawaMasu(rt) {
  const F = rt.flags;
  if (F.masuGuns) return;
    const segs = [], ss = [];
    for (const s of rt.army.structs || []) {
      if (!s.alive || !s.seg || s.team !== 1 || s.gate !== undefined) continue;
      const mx = (s.seg[0] + s.seg[2]) / 2, mz = (s.seg[1] + s.seg[3]) / 2;
      if (Math.hypot(mx - 116, mz) < 22 && mx < 121) { segs.push(s.seg); ss.push(s); }
    }
    // 塀・土塁の上に立たせる（地の高さでは自分の塀に玉が当たって撃てなかった）
    const topAt = (x, z) => { let best = null, bd = 9; for (const s of ss) { const [ax, az, bx, bz] = s.seg, dx = bx - ax, dz = bz - az, f = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - ax - dx * f, z - az - dz * f); if (d < bd) { bd = d; best = s; } }
      return best ? Math.max(rt.world.heightAt(x, z), rt.army.wallTop(best, x, z) - 0.9) : rt.world.heightAt(x, z) + 0.2; };
    if (!segs.length) return;
    F.masuGuns = wallShooters(rt, { team: 1, faction: 'ishida', name: '枡形の上の石田鉄砲衆', n: isTouch ? 8 : 14, bow: 0.25, segs,
      top: topAt, face: (x, z) => Math.atan2(128 - x, 0 - z),
      skip: (x, z) => Math.abs(z) < 3.5 && x > 113,
      until: () => rt.over || (F.dp?.i ?? 0) >= 2 });
}

const k07_sawayama = {
  // 12/20 00 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 0014★★「小早川の旗本 後ろ北 十人が (166,-39) で重なり止まる」703秒）：
  //   表の塊（fujin_layout の k07_sawayama）が開戦で名のある将（秀秋・朽木・赤座・井伊・脇坂）の前・横へ付け直され（fujin_place attachRows）、
  //   持ち場が本陣の陣幕の内 (165,-3)(171,-4) や朽木の陣幕の向こう (183,-37)(156,-42) になり、遠くから歩く塊が陣幕の幕に押し付いて重なった。
  //   布陣図（docs/fujin/k07_sawayama.md）は「本陣と朽木・赤座の陣を空けて」置く表なので、この戦は将へ付け直さず布陣図の持ち場のまま（?k1220as=0 で前）
  fujinAttachSkip: () => K1220AS,
  // 12/27 13:10 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 1219-2 の★『敵を前に20秒止まった』10回・描かずの足跡 1256 で井伊の陣の要の書き手を取った）：
  //   12/27 に皆の既定になった後ろの起こし（fujin_wake.js rearPush・K495）が、関ヶ原の鉄砲傷で床几に座る井伊直政の陣（持ち場 (170,72)・hold・fixed）を
  //   291〜331秒に『かかれ』で内堀の西の岸 (124,53) まで押し出し、座ったままの将と旗本六人が堀の岸で五百秒余り立っていた（本陣は名に『陣』を持たず RP_KEEP に掛からない）。
  //   この戦の def.fujinWakeHold（皆が通る口）で井伊の陣だけ起こさない。?k1227k07iw=0 で前
  fujinWakeHold: (rt, g) => K1227IW && !!g && g === rt.flags?.ii,
  // 12/25 14:45 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 1435 の足跡）：段3 の頭で本人が三の丸の東の外 (24,-103) に速さ0 で五十秒立った（13:20 の【次】①と同じ所）。
  //   塀越しの寄れない敵を追い続けた bot の的の選び。試しの遊び手だけ、六秒寄れない敵は見送り印へ向かう（長島と同じ playbot.js の口・人の遊びは変わらない）
  botSkipStuckFoe: !/[?&]k1225k07sf=0\b/.test(globalThis.location?.search || ''),
  botSkipWallGuns: true,   // 12/11 クラウド：試しの遊び手は塀の裏の撃ち手（K826）を追わない（playbot.js・人の遊びは変わらない）
  // 12/12 クラウド 佐和山の持ち主：本人が寄る大手の櫓門・脇の隅櫓二つ・三の丸の門・その奥の隅櫓・本丸の門・本丸の隅櫓二つ・天守の中を読み込みの間に組む
  //   （描かずの通しで 30.4・33.4・84.9・204.9・209.2・348・456・499（天守 172ms）・540 秒に一棟ずつ buildInside が走り、一コマ 34〜172ms。naka.js nakaPrepare・?nonakapre で前）
  //   携帯は遠い間は GPU の形を手放す（naka.js gpuFreed）ので、先に組んでも描く重さは増えない
  nakaPre: [[113, -5], [112, -20], [112, 20], [18, -106], [14, -114], [-8, -18], [0, -14], [-14, 0], [0, 12]],
  // 11/18 クラウド kaito2 K365（天王寺の出来へ）：裾野に寄せ手の塊（fujin_layout の k07_sawayama）を置いた分、本物の兵の上限を天王寺・岡山・森部と同じに（既定250）
  // 11/28 17:05 UTC クラウド佐和山の持ち主（K564）：記憶の少ない携帯は記憶の予算（205・180）に三十を足した所まで（段の寄せの空け＝b_depth の stageRoom がこの数を見る）
  // 11/28 19:55 UTC クラウド佐和山の持ち主（K564）：+30 のままでは表の塊（fujin_place の待ち・realCapOf で予算205 まで）が埋めた上に段の寄せが三十〜四十載り、大手の段（50〜90秒）が 236〜253。
  //   +10 では変わらず（250）。-20 にして表の塊を百八十五で止め、段の寄せはその上に載せる＝大手の段 199〜215（敵は 87〜94 のまま・減ったのは後ろの味方の塊）
  // 11/29 stall_kick 係（K659・k564_mem_mobile の表で携帯の本物の兵 325＝上限 250 越え）：記憶の量を返さない iPhone の Safari・アプリ（MEM_BUDGET.real が空）では 270 のままで、
  //   下の外す手も MEM_BUDGET.real を見て動かなかった。空の時は表の塊を 230 で止め、外す手は 250 を上限に回す（mem_budget --mobile 240秒 山 330→260・終わり 285→240）
  realCap: isTouch ? (MEM_BUDGET.real ? Math.min(270, MEM_BUDGET.real - 20) : 230) : 340,
  // 身の回りの合戦の跡（timeslip_field.js）。佐和山：旧暦九月十七日（新暦十月下旬）の山城。乾いた土と落ちた矢・槍、秋の草
  timeslip: {
    wet: 0.15, dust: 0.5, trample: 0.3, debris: 1.2, arrows: 1, maxSlope: 0.3,
    grass: 0x9a9a60, grassTints: [0xffffff, 0xeadcb0, 0xd0c898], grassH: 1.05, grassLift: 0.2, grassShape: 'blade', tallGrass: 0.8,
    flagColors: [0xe6dfcc, 0x24211e, 0x5a4a36],
  },
  spawn: { x: START.x - 4, z: START.z, heading: -Math.PI / 2 },
  stageGoalsOnly: true,   // 目標は五つの段だけ（「敵を八人討つ」で埋めない・三の1）
  pacingCap: 1320,   // 11/26 クラウドす（K674）：本丸の後に続きの段が五つ（各百秒まで）。共通の十八分の打ち切りを二十二分へ
  // 落城後の続きには各段の刻限がある。本丸までに時間が掛かっても、続きの途中で共通の打ち切りにしない。
  // 続きの段にも十分な時間を残しつつ、異常時に終わらなくなるのを防ぐ。
  pacingWait: (rt) => rt.flags.k652m === 'on' && rt.t < (rt.def.pacingCap || 1320) + (rt.pacingBonus || 0) + 300,
  goalsAllRows: true,     // 共通の既定は今の一行だけ。始めから五つとも並べる。
  keepBattleSigns: true,  // 行き先の▼を出している間も、朝成らの名札と両軍の数を隠さない。
  forceBarAlways: true,   // 人数を渡すだけでは共通の棒は隠れる。寄せ口から落城まで両軍の残りを示す。
  // 始まりの話の間（段の前）は、印を①の大手門へ（前は戦の大目標の言葉から「山の頂の本丸 35m」と出て、指す所と名が違った）
  goalSignTarget: (rt) => {
    const F = rt.flags, D = F.dp;
    if (F.ending) return null;
    if (!F.begun || !D) return { x: 119, z: 0, label: '大手門' };
    // 11/28 10:05 UTC クラウド佐和山の持ち主（K582 act bot --mobile 足跡）：天守の後の続きの段（tokugawa_more2・F.k652m）では段の番号が 0 から数え直しになり、
    //   下の曲輪の行き先（三の丸・二の丸の下の段）を指したまま、本人が寄せる組を離れて尾根を下った（続きの五段で討ち取り0〜1）。続きの段の間は寄せる組の一番近い兵を指す
    if (F.k652m === 'on') {
      const me = rt.player.u?.pos;
      let best = null, bd = Infinity;
      if (me) for (const g of D.cur?.groups || []) for (const u of g.units) if (u.alive && !u.gone && !u.fleeing) {
        const d = (u.pos.x - me.x) ** 2 + (u.pos.z - me.z) ** 2;
        if (d < bd) { bd = d; best = u; }
      }
      return best ? { x: best.pos.x, z: best.pos.z, label: D.cur.s.title || '' } : null;
    }
    // 固有の指定が null を返すと共通の行き先も消える。敵が見えない間も次の曲輪を指す。
    const i = D.i;
    if (i === 0) return F.gateOpen?.ote ? { ...OTE, label: '大手門の内の侍屋敷' } : { x: 119, z: 0, label: '大手門' };
    // 夜の進軍は尾根の下への到着を待つ。三の丸を指すと到着地点を飛ばしてしまう。
    // 11/19 cloud-10 中学生 bot：侍屋敷の中から塀の向こうの尾根の下を指すピンへ真っ直ぐ歩き、塀に当たって五百秒（ピンへ0/49）
    //   →侍屋敷の内（と大手門の外）にいる間は、侍屋敷の北の口を指す
    const P0 = rt.player.u?.pos;
    if (i <= 2 && P0) {
      // 12/02：土塁の外の際（x 百十六〜百十七）を侍屋敷の内と見て、塀越しの北の口を指していた（実機で千二百秒止まった所）。外の岸は門を指す
      const inOte = P0.x > 73 && P0.x < 117 && P0.z > -27 && P0.z < 27 && !oteOutE(P0);
      if ((P0.x >= 117 || oteOutE(P0)) && Math.abs(P0.z) < 30) return { x: 119, z: 0, label: '三の丸の尾根' };
      if (inOte && Math.hypot(P0.x - 86, P0.z + 28) > 5) return { x: 86, z: -28, label: '三の丸の尾根' };
    }
    if (i <= 2) return { ...SAN_FOOT, label: '三の丸の尾根' };
    // 曲輪の外にいる間は、塀越しの曲輪の中でなく門の外の前を指す（写真 480秒 ②：塀の外で止まり、ピンが塀のすぐ向こうで口へ回らなかった 11/18）
    const P = rt.player.u?.pos;
    const viaGate = (yardId, gate, inner, label) => {
      const y = PLAN.kuruwa.find((k) => k.id === yardId), pp = y.poly;
      const inYard = P && P.x > pp[0][0] - 1 && P.x < pp[1][0] + 1 && P.z > pp[0][1] - 1 && P.z < pp[2][1] + 1;
      if (!P || inYard || Math.hypot(P.x - gate.x, P.z - gate.z) < 5) return { ...inner, label };
      return { x: gate.x, z: gate.z, label };
    };
    if (i === 3) return viaGate('san', { x: 21, z: -106 }, SAN, '三の丸');
    // 12/25 12:45 UTC クラウド佐和山の持ち主（act bot --mobile 1010 の足跡）：段3 の頭で本人が三の丸の東の門の外 (18〜30,-103〜-105) にいると、
    //   二の丸の下の段の門 (-8,-87) を真っ直ぐ指すピンが三の丸の東の塀に掛かり、四十五秒塀の外をうろついた。三の丸の外の東にいる間は三の丸の門 (19,-106)、
    //   三の丸の内にいる間は奥の口 (-8,-97) を先に指し、三の丸の内を抜けて二の丸の下の段の門へ（印の手前の経由点・行き先と札は同じ）。?k1225k07wp=0 で前
    if (i <= 5 && P && !/[?&]k1225k07wp=0\b/.test(globalThis.location?.search || '')) {
      const n3 = PLAN.kuruwa.find((k) => k.id === 'ni3').poly;
      const inNi3 = P.x > n3[0][0] - 1 && P.x < n3[1][0] + 1 && P.z > n3[0][1] - 1 && P.z < n3[2][1] + 1;
      const inSan = P.x > -12 && P.x < 18 && P.z > -118 && P.z < -96;
      if (!inNi3 && inSan && Math.hypot(P.x + 8, P.z + 97) > 3.5) return { x: -8, z: -97, label: '二の丸の下の段' };
      if (!inNi3 && !inSan && P.x >= 17 && P.x < 46 && P.z > -120 && P.z < -88 && Math.hypot(P.x - 19, P.z + 106) > 3) return { x: 19, z: -106, label: '二の丸の下の段' };
      // 12/25 15:50 UTC クラウド 佐和山の一時間の持ち主（1512 の足跡）：門の前三歩の内 (20〜21,-104) に着くと上の行を外れ、二の丸の下の段の門 (-8,-87) を
      //   真っ直ぐ指すピンが門の北の柱と東の塀に掛かって二十五秒立った。門の前に着いたら門の内 (12,-106) を指して門を抜けさせる（?k1225k07wp3=0 で前）
      if (!inNi3 && !inSan && P.x >= 17 && P.x < 46 && P.z > -120 && P.z < -88 && !/[?&]k1225k07wp3=0\b/.test(globalThis.location?.search || '')) return { x: 12, z: -106, label: '二の丸の下の段' };
    }
    if (i <= 5) return viaGate('ni3', { x: -8, z: -87 }, NI3, '二の丸の下の段');
    // 12/25 14:50 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 1444 の足跡）：段4 で本人が二の丸の下の段の北東の隅 (2,-71) に二百八十秒立った。
    //   二の丸の上の段の門 (-8,-43) を真っ直ぐ指すピンが下の段の北の塀に掛かった。下の曲輪の内にいる間は、その曲輪の北の口を先に指す（経由点・行き先と札は同じ・?k1225k07wp2=0 で前）
    if (i >= 6 && P && !/[?&]k1225k07wp2=0\b/.test(globalThis.location?.search || '')) {
      const ups = [['ni3', -71, '二の丸の上の段'], ['ni2', -49, '二の丸の上の段']];
      if (i >= 7) ups.push(['ni1', -27, '本丸の天守の前']);
      for (const [id, gz, lb] of ups) {
        const pp = PLAN.kuruwa.find((k) => k.id === id).poly;
        if (P.x > pp[0][0] - 1 && P.x < pp[1][0] + 1 && P.z > pp[0][1] - 1 && P.z < pp[2][1] + 1 && Math.hypot(P.x + 8, P.z - gz) > 3) return { x: -8, z: gz, label: i === 6 ? '二の丸の上の段' : lb };
      }
    }
    if (i === 6) return viaGate('ni1', { x: -8, z: -43 }, NI1, '二の丸の上の段');
    return viaGate('hon', { x: -8, z: -21 }, HON_YARD, '本丸の天守の前');
  },
  lethal: { max: 4, firstAt: 80, gap: 50 },   // 命懸けの戦場（docs/lethal_howto.md）：櫓の矢・落石・曲輪の門の前
  fearKind: { kind: '山城の死守', note: '狭い尾根で上から撃たれる', w: { losses: 1.4, flank: 1.2 }, line: '上から矢が来るぞ！' },
  noFrontFill: true,       // 見せかけの軍勢（奥の軽い乱戦・自動の大軍）を重ねない（AA・AF・AP9・AQ6）。見える兵は全部本物
  // 城兵は各段の守りと予告した新手だけ。共通の補充で別の城兵を足すと、
  // 落とした曲輪にも新手が残り、寄せ手が目標を離れて延々と戦ってしまう。
  frontFillLimit: 0,
  reserveNoEnemy: true,
  // 味方の待つ備を曲輪の口（幅五歩）の上に置かない。口に横陣で待つと一列に押し込まれて重なり、後から通る隊の道も塞ぐ
  //   （11/18 クラウドせ act bot：味方の新手12人が二の丸の中の段の口 (-8,-62) に縦一列で重なった）
  reserveOk: (rt, p, foe) => !foe && p.x < 158 && distToPolyline(p.x, p.z, ROUTE) < 3 &&
    !PLAN.kuruwa.some((k) => (k.gapAt || []).some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 5.5)),
  noDistantBattle: true,
  playerTaken: 0.5,   // 一太刀の最低被害にも半減を通す。入口で半減すると共通の六割の床で上書きされる。
  meleeGrace: { rate: 1, burst: 1, interval: 3 },   // 刃を受けた後の3秒は次の刃を通さない（bot が続けての太刀で倒れて負けた）
  noWake: true,
  // 11/8 critic60：台詞の字が一つも出ず、長谷川の寝返りも天守の炎上も分からなかった（声だけの戦の決まりを外す）
  battleDialogue: true,
  // 11/8 五1：行き先の札が「この敵」の案内に替わった。段の一行のまま
  keepTaskLabel: true,
  // 構えた敵の前でも、場所と相手を書いた五つの目標を操作の案内に替えない。
  keepTaskPanel: true,
  // 11/8 五3：敵を指す印が▼でなく黄色い角の丸い枠になる時があった。行き先と相手の印は頭上の▼だけ
  goalSignOnly: true,
  goalSignTriangle: true,   // 行き先が画面の外でも、回る矢印へ替えず▼を保つ（五3）
  goalSignUnitNoLabel: true,   // 相手の印へ切り替わっても「ねらい」の案内を足さない。武将の名は頭上の名札に出す。
  // 討てない石田一族や、前の曲輪から退く兵へ目標の印を向けない。
  // 今の隊へ近づくまでは、曲輪の行き先を示す。
  actionGuideTarget(rt) {
    const C = rt.flags.dp?.cur, me = rt.player.u;
    if (rt.flags.ending || C?.s.kind !== 'fight') return null;
    let target = null, best = 30 * 30;
    for (const g of C.groups || []) for (const u of g.units) {
      if (!u.alive || u.team === me.team || u.invuln || u.noTarget || u.isStruct || u.perch || u.fleeing || u.dying || u.downed || u.woundOut || u.gone) continue;
      const d = (u.pos.x - me.pos.x) ** 2 + (u.pos.z - me.pos.z) ** 2;
      if (d >= best || Math.abs(u.pos.y - me.pos.y) >= 4 || rt.army.wallBetween(me.pos, me.team, u.pos, false)) continue;
      target = u; best = d;
    }
    return target;
  },
  keepCombatTaskHeading: true,
  // 11/8 九7：カメラが門の梁・土塁・枡形の壁・塀の面にめり込んだ。肩越しの目を体へ寄せる
  camPull: -1.2,
  clampCamera(rt, pos) {
    // 門の下で地形補正が視点を持ち上げても、渡櫓の床・梁へ入れない。
    const p = rt.player.u.pos;
    for (const box of rt.flags.gateCameraBoxes || []) {
      if (!box.containsPoint(pos)) continue;
      if (p.y + 1.5 < box.min.y) pos.y = box.min.y - 0.35;
    }
  },
  minutes: 25,
  world: {
    autumn: true,   // 11/19 史実照らし（docs/reki_sky_1119.md）：旧暦九月＝太陽暦十月。枯れ色の草と色づく木
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物
    // 描画側は world の指定を読む。寄せ口から約百七十メートル先の天守まで描く。
    landmarkViewFar: 200,
    seed: 1600921,
    time: 'morning',   // 十七日の払暁から攻めた
    marchMist: 45,   // 11/20 K474 クラウド34：慶長五年九月十七日の朝の大手門攻め。始めの四十五秒は薄い朝靄で、奥の城と敵陣が霞の影から現れる（world_update.js）
    // 夜の白い兵：小さな正の値でも共通の補光の下限が残る。兵だけの補光を止め、月光と篝火で照らす。
    unitNightScale: 0,
    groundHalf: Math.ceil(Math.max(SW.wx(280), -SW.wx(-280), SW.wz(280), -SW.wz(-280))),   // 12/09 K834：前の端 280 を外の野の倍で
    // 東の本陣と旗本の後列、日暮れの退路まで戦場に収める（共通の既定は176歩）。
    moveLim: Math.floor(Math.min(SW.wx(220), -SW.wx(-220), SW.wz(220), -SW.wz(-220))),
    // 12/27 06 UTC クラウド 佐和山の持ち主（K582・act bot 0258-2・0453 の★★★『兵が戦場の外に出た 味方の騎馬』(673,174)・(-508,-131)＝端の二百六十m 外。
    //   名の無い騎馬は共通の騎馬の混ぜ（bhelp.js horseList）が侍四人以上の組から替えた兵だけ）：佐和山は山城の大手・三の丸・本丸を攻める城攻めで、
    //   塀の内は徒（K315・本丸の敵の騎馬は既に馬を下ろす）。伏見城（b_k01_fushimi.js）と同じく、この戦では騎馬の混ぜを止める（数は同じ・侍のまま）
    noCavalryMix: true,
    // 虎口で持ち場が塞がっても要の一点へ全員を寄せず、間隔のある足場を探す。
    mountainFormation: true,
    // 11/19 クラウド持ち主（写真 90秒）：背の立たない内堀なのに、通せんぼは堀の真ん中の四歩だけで、本人が水面の中ほどまで腰まで浸かって立てた。
    //   この戦の水は内堀だけなので、立てる水の深さを脛まで（0.3）にして、水際の段に留める
    wadeDepth: 0.3,
    muddyCastleFloor: 0.8,   // 曲輪の平場を真っ白な砂利にせず、踏み固めた乾いた土に（侍屋敷が白い砂の広場に見えた・八1）
    paths: [ROUTE.slice(0, 10), ROUTE.slice(9), KARAME_ROUTE],
    height,
    moveWay: sawayamaWay,
    tint(x0, z0, h, c) {
      const { x, z } = SW.fu(x0, z0);   // 12/09 K834：色は前の座標で
      if (distToPolyline(x, z, ROUTE) < 3.2) { c.setRGB(c.r * 0.5 + 0.2, c.g * 0.5 + 0.17, c.b * 0.5 + 0.12); return; }
      // 麓は刈り入れの済んだ田（九月十七日は新暦の十月二十三日。乾いた刈り株）
      if (h < 4 && x > 134) { c.setRGB(c.r * 0.55 + 0.2, c.g * 0.55 + 0.16, c.b * 0.5 + 0.07); return; }
      if (h > 14) c.setRGB(c.r * 0.74, c.g * 0.84, c.b * 0.7);
    },
    clear: (x0, z0) => { const { x, z } = SW.fu(x0, z0); return distToPolyline(x, z, ROUTE) < 7 || distToPolyline(x, z, KARAME_ROUTE) < 7 || PLAN.kuruwa.some((k) => x > k.poly[0][0] - 2 && x < k.poly[1][0] + 2 && z > k.poly[0][1] - 2 && z < k.poly[2][1] + 2); },
    trees: Math.round(480 * (SW.k === 1 ? 1 : 1.4)),   // 12/09 K834：外の野が広がった分
    tufts: Math.round(2400 * (SW.k === 1 ? 1 : 1.4)),
    treeDensity: (x0, z0) => {
      const { x, z } = SW.fu(x0, z0);   // 12/09 K834
      const d = distToPolyline(x, z, ROUTE);
      if (d < 9) return 0;
      // 三の丸への尾根の登り：肩越しのカメラが下の山腹の林を写し、木と暗い斜面が画面の半分を覆って上の敵が見えなかった（写真 300秒 ③ 11/18）→尾根の両脇十八歩はまばらに
      if (distToPolyline(x, z, CLIMB_SAN) < 18) return 0.08;
      if (x > 134) return 0.1;
      // 大手の田から、谷戸の奥の本丸の石垣と天守・左右の尾根の曲輪が見えるように、谷戸の木はまばらに
      // ただし谷戸の底だけ。底から上がる山腹は林に（大手から門の奥に見える山腹が草の小山に見えた・critic 四5）
      if (x > 60 && x < 134 && Math.abs(z) < 34) return base(x, z) - (2 + 0.07 * Math.max(0, 122 - x)) > 3 ? 0.95 : 0.15;
      // 本丸の東の山腹は林に（草の小山に見えた・四5）。
      if (x > 10 && x < 134 && Math.abs(z) < 34) return 0.75;
      // 木の数は決まっているので、平らな外の野より山腹へ寄せる（佐和山が林の山に見えるように）
      return base(x, z) > 8 ? 1.1 : 0.3;
    },
    // 近江の湖東の山は赤松が主（曲輪の中にソテツ・シュロのような葉の木が見えた・八1）。杉の葉の板がシュロに見えるので杉は植えず、松と広葉樹（11/7）
    treeMix: { sugi: 0, matsu: 0.85 },
    groves: [{ x: 110, z: 74, r: 16, n: 20, kind: 'matsu' }, { x: 70, z: -50, r: 16, n: 20, kind: 'matsu' }, { x: -40, z: 30, r: 18, n: 24, kind: 'matsu' }],
    fleeOut: (x0, z0, team) => { const { x, z } = SW.fu(x0, z0); return team === 1 ? x < -125 || z < -170 || z > 150 : x > 215; },   // 12/09 K834：前の座標で
  },

  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    // 11/18 クラウド kaito2 K365：段替わりの中央の青い札（右上の任務と同じ字）と中央の声が上の端で行き先の札と重なっていた（act bot 874×402）。
    //   青い札は出さず、中央の声の間は行き先の字の札を薄くする（天王寺・岡山と同じ扱い）
    if (typeof document !== 'undefined' && !document.getElementById('k07-cc-style')) {
      const st = document.createElement('style'); st.id = 'k07-cc-style';
      st.textContent = `html:root body #hud:has(#h-prog[data-battle="k07_sawayama"]) #center-call .cc.blue { display:none !important; }
html:root body #hud:has(#h-prog[data-battle="k07_sawayama"]):has(#center-call .cc:not(.blue)) #goal-sign .gs-tag { opacity:0 !important; }`;
      yield 1; document.head.appendChild(st);
    }
    // 通し確認で出た瀕死の幕と札の重なり：幕は札より奥、戦場の中央は空ける。
    if (!document.getElementById('sawayama-hud-css')) {
      const st = document.createElement('style'); st.id = 'sawayama-hud-css';
      st.textContent = `
html body #hud:has(#h-prog[data-battle="k07_sawayama"]) #brinkfx { z-index:0; background:radial-gradient(ellipse at center, transparent 65%, rgba(40,0,0,.72) 100%); }
html body #hud:has(#h-prog[data-battle="k07_sawayama"]) :is(#h-prog,#jk-vit) { z-index:2; }
/* 共通の相手の印が刀の絵へ替わっても、この戦は赤い▼を保つ。 */
html body #hud.enemy-action-guide:has(#h-prog[data-battle="k07_sawayama"]) #goal-sign .gs-sword { display:none !important; }
html body #hud.enemy-action-guide:has(#h-prog[data-battle="k07_sawayama"]) #goal-sign .gs-tag i { display:block !important; background:#ff4a2e !important; }`;
      yield 1; document.head.appendChild(st);
    }
    yield 1; yield* timeslipFieldK(rt);   // 身の回りの踏み荒らした地面・倒れた槍と旗・季節の草（def.timeslip）
    yield 1; const W = rt.world, F = rt.flags;
    // 12/12 クラウド 佐和山の持ち主：開戦（begin）で据える竹束八つの形と材質を読み込みの間に先に作る（共用の置き場 TABA_SHAPES に入る・見た目は同じ）。
    //   描かずの通しで begin の一コマのうち竹束が 12.8ms（形の初めての組み）。?k1212tb=0 で前
    if (!/[?&]k1212tb=0\b/.test(globalThis.location?.search || '')) try { tabaMat(); tabaGeo(false, false, false, !!W.def.denseTabaBundles); } catch (e) { console.error(e); }
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    F.ek = 0; F.ak = 0; F.ending = false; F.begun = false;
    const castle0 = rt.scene.children.length;
    // 櫓と櫓門の上の射手も石田の黒の具足と旗（既定の装いは武田の赤備えと武田の旗だった）
    yield 1; F.C = yield* buildCastlePlanSteps(rt, PLAN, { baseHeight: base, edgeW: 3, team: 1, buildGates: true, buildTowers: true, interiorGuards: false, perchFaction: 'ishida', perchLook: ISHIDA });
    // 束ねた門の絵だけを線で拾うと、床板の裏や梁を見落とす。
    // 実際に建った櫓門（枡形の内門を含む）の床から、視点専用の箱を一度だけ作る。
    const boxes = F.gateCameraBoxes = [];
    for (const g of Object.values(F.C.gateObjs || {})) for (const gate of [g, g.outer, g.inner]) {
      const I = gate?.naka, lv = I?.levels?.[0];
      if (!lv) continue;
      const c = Math.abs(Math.cos(I.rot)), s = Math.abs(Math.sin(I.rot));
      const hw = (lv.w + 1) / 2, hd = (lv.d + 1) / 2;
      const rx = c * hw + s * hd, rz = s * hw + c * hd;
      boxes.push(new THREE.Box3(new THREE.Vector3(I.x - rx, lv.y - 0.65, I.z - rz),
        new THREE.Vector3(I.x + rx, lv.y + 4.5, I.z + rz)));
    }
    // 隅櫓も同じ（11/18 写真①：二の丸の下の塀の外で、視点が塀の上の櫓の床下へ入り梁越しに映った）。
    // 一階の床の少し下から二階の屋根まで（castle_parts.js の sumiyaguraTower と同じ寸法 7.2×6.2・台 2.6）。
    yield 1; for (const y of PLAN.yagura) {
      if (y.kind !== 'sumi') continue;
      const [x, z] = y.at, f1 = W.heightAt(x, z) - 0.3 + 2.6, r = Math.max(y.w || 7.2, y.d || 6.2) / 2 + 0.5;
      boxes.push(new THREE.Box3(new THREE.Vector3(x - r, f1 - 0.65, z - r), new THREE.Vector3(x + r, f1 + 3.35 + 4.5, z + r)));
    }
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    const cameraBlock = W.cameraBlockFraction, ray = new THREE.Ray(), hitPoint = new THREE.Vector3();
    W.cameraBlockFraction = (from, to) => {
      let hit = cameraBlock?.call(W, from, to) ?? null;
      const length = ray.direction.copy(to).sub(from).length();
      if (length < 1e-6) return hit;
      ray.origin.copy(from); ray.direction.multiplyScalar(1 / length);
      for (const box of boxes) {
        // 渡櫓の室内へ上がった時は、共通の室内カメラへ任せる。
        if (from.y >= box.min.y) continue;
        if (!ray.intersectBox(box, hitPoint)) continue;
        const t = from.distanceTo(hitPoint) / length;
        if (t <= 1 && (hit === null || t < hit)) hit = t;
      }
      return hit;
    };
    // 門は閉じて始まる（十一の3。SHUT）。櫓と櫓門の上には石田の鉄砲・弓が立つ（横矢）
    F.gateOpen = {}; F.gateT0 = {}; F.ramT = {};
    GATES = F.gateOpen;
    yield 1; for (const g of Object.values(F.C.gateObjs || {})) for (const d of [g, g.outer, g.inner]) if (d && d.struct) Object.assign(d.struct, { noTarget: true, fireProof: true });
    // 大手の内堀（水）。土橋の所だけ掘り残す
    for (const p of MOAT) mizubori(rt, p, MOAT_O);
    // 佐和山の頂の五重の天守（三成の居城。「三成に過ぎたるもの」の一つ。三成の頃の望楼の形）と、西の丸の塩硝櫓。大手の田から谷戸の奥の山の上に城が見える
    try {
      yield 1; rt.scene.add((yield* tenshuK(W, HON.x - 4, HON.z + 2, { floors: 5, b: 11, base: 3.4, borou: true, old: true, rot: Math.PI / 2, team: 1, name: '佐和山城の天守', where: '本丸の天守' })));
      // 11/18 クラウド持ち主：⑤の天守の前で、後ろの目が天守の石垣と一重目の壁の中へ入り、黒い板が本人を覆い白い壁が宙に浮いて見えた（iMac 検品 k07_sawayama_6koma）。
      //   天守の束（BatchedMesh）は共通の視点の当たりに拾われないので、石垣から二重目までを視点専用の箱にする。本人が天守の上・中にいる時は共通の室内カメラに任せる
      yield 1; const tx = HON.x - 4, tz = HON.z + 2, ty = W.heightAt(tx, tz) - 0.4, hx = (11 * 0.86 + 1.4) / 2 + 0.2, hz = (11 + 1.4) / 2 + 0.2;
      const tBox = new THREE.Box3(new THREE.Vector3(tx - hx, ty - 1, tz - hz), new THREE.Vector3(tx + hx, ty + 3.4 + 6.8, tz + hz));
      const tRay = new THREE.Ray(), tHit = new THREE.Vector3(), tPrev = W.cameraBlockFraction;
      W.cameraBlockFraction = (from, to) => {
        let hit = tPrev?.call(W, from, to) ?? null;
        if (from.x > tBox.min.x && from.x < tBox.max.x && from.z > tBox.min.z && from.z < tBox.max.z) return hit;
        const len = tRay.direction.copy(to).sub(from).length();
        if (len < 1e-6) return hit;
        tRay.origin.copy(from); tRay.direction.multiplyScalar(1 / len);
        if (tRay.intersectBox(tBox, tHit)) { const t = from.distanceTo(tHit) / len; if (t <= 1 && (hit === null || t < hit)) hit = t; }
        return hit;
      };
      // 12/23 06 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 0618〔失〕1305秒）：続きの段『麓の侍屋敷』へ西の丸の西の口を目指した本人が、
      //   塩硝櫓の一重目の戸口（中に入れる櫓の既定・台 0.6 で当たりは台の高さまで）から櫓の中へ入り、四枚の壁に囲まれて四百三十秒出られず刻限負け
      //   （印「階段の上り口」・敵は十二m 外を素通り）。この櫓は入る筋書きが無いので、中に入れない櫓（当たりは屋根まで・窓は塞いだ格子）にする。?k1223sy=0 で前
      yield 1; rt.scene.add(sumiyagura(W, NISHI.x - 6, NISHI.z - 6, { w: 5, d: 4.4, base: 0.6, rot: Math.PI / 2, ...(/[?&]k1223sy=0\b/.test(globalThis.location?.search || '') ? {} : { inside: false }) }));
    } catch (e) { console.warn(e); }
    // 大手の侍屋敷：土塁の内の南の半分に板葺きの屋敷を並べる（前は白い平場に篝火だけ・十の1）。北の半分は奥への道なので空ける。屋敷の陰から伏兵が出る
    for (const [x, z, w, d] of RESIDENCES) {
      yield 1; try { yield 1; rt.scene.add(hut(W, x, z, w, d, Math.PI, { ita: true, minka: false })); } catch (e) { console.warn(e); }
    }
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    farSight(rt.scene.children.slice(castle0), { W, ground: { x: 20, z: -20, r: 100 }, far: W.def.landmarkViewFar });
    flags(rt);
    // 見せかけの軍勢は近くに置かない（AA・AF・AQ6）。見える兵は全部本物。11/8：百五十歩より奥にだけ寄せ手一万五千の包囲を重ねる（k07/hoi.js）
    hoi.install(rt);
    // 11/28 18:55 UTC クラウド佐和山の持ち主（K564 落ちない）：記憶4GB の携帯（MEM_BUDGET.real 205）の描かずの数えで、大手の段（20〜90秒）の峰が 251（越え46）。
    //   越えた分の多くは本人の後ろ・脇で動かず控える陣（小早川の本陣の旗本二十・朽木と赤座の足軽八ずつ・fullStrength で上限を越えて出る）。
    //   三秒ごとの外し（下の update）は本人の二十〜百m 内にいる間は効かないので、記憶の少ない携帯だけ、控えの陣を出す時から薄くする（本陣の旗本十・朽木と赤座の足軽三ずつ）。
    //   将・旗・陣幕・幟はそのまま。戦う組（手勢・先手・敵）と記憶の多い端末・パソコンは今まで通り
    const SCENE_LEAN = !!MEM_BUDGET.real;
    // ---- 東軍：自分の手勢と脇坂の先手。総大将の秀秋は寄せ口の後ろの本陣で、侍の旗本に囲まれて動かない（O・AR3） ----
    yield 1; F.honjin = yield* allyGroupK(rt, { faction: 'oda', name: '小早川秀秋の本陣', anchor: { x: START.x + 20, z: START.z }, facing: -Math.PI / 2, width: 8, aggro: 3, order: 'hold', fixed: true, noRout: true, fullStrength: true },
      dress([{ type: 'busho', n: 1, o: { name: '小早川秀秋', invuln: true, horse: false } }, { type: 'samurai', n: SCENE_LEAN ? 10 : 20 }], KOBA));
    yield 1; F.hide = F.honjin.units.find((u) => u.name === '小早川秀秋');
    if (F.hide) F.hide._crouch = true;   // 総大将は床几に腰を下ろす（O・AR3）
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; F.mine = yield* allyGroupK(rt, { faction: 'oda', name: '手勢', anchor: { x: START.x - 8, z: START.z + 3 }, facing: -Math.PI / 2, width: 10, aggro: 10, noRout: true, formation: 'yari' },
      dress([{ type: 'samurai', n: 5 }, { type: 'ashigaru', n: 22 }, { type: 'gun', n: 6 }], KOBA));
    yield 1; F.saki = yield* allyGroupK(rt, { faction: 'oda', name: '脇坂安治の先手', anchor: { x: START.x - 10, z: START.z - 6 }, facing: -Math.PI / 2, width: 10, aggro: 10, noRout: true, formation: 'yari' },
      dress([{ type: 'busho', n: 1, o: { name: '脇坂安治', invuln: true, horse: true } }, { type: 'samurai', n: 4 }, { type: 'ashigaru', n: 20 }, { type: 'gun', n: 4 }, { type: 'bow', n: 3 }], WAKI));
    yield 1; for (const g of [F.mine, F.saki]) { g.defMult = 1.5; g.dmgMult = 1.5; g.aggro = 24; }   // 11/9：1.1→1.5（味方の寄せ手で曲輪が落ちるように。十五分に詰める）
    // 一万五千の囲み（一1・十二2）：大手の外の田の北と南に、朽木元綱・赤座直保の陣（陣幕・幟・馬上の将と旗本が控える）。
    //   竹束の陰に小早川の鉄砲衆が据わり、大手の櫓へ撃ちかける（竹束の陰に誰もいなかった・十の3）。西の搦手には田中吉政の陣の幟
    for (const [x, z, name, mon] of [[164, -40, '朽木元綱', 'kutsuki' /* 朽木は隅立て四つ目結（K365 11/18） */], [164, 40, '赤座直保', 'toyotomi']]) {
      yield 1; rt.scene.add(jinmaku(W, x + 8, z, 12, 9, 4, { mon }));
      for (const [dx, dz] of [[-4, -8], [-4, 8], [0, -12], [0, 12], [-6, 0]]) rt.scene.add(nobori(W, x + dx, z + dz, mon, 6));
      yield 1; yield* allyGroupK(rt, { faction: 'oda', name: `${name}の陣`, anchor: { x, z }, facing: -Math.PI / 2, width: 8, aggro: 3, order: 'hold', fixed: true, noRout: true, fullStrength: true },
        dress([{ type: 'busho', n: 1, o: { name, invuln: true, horse: true } }, { type: 'samurai', n: 5 }, { type: 'ashigaru', n: SCENE_LEAN ? 3 : 8 }], { flag: mon }));   // 朽木・赤座の兵は自分の家の旗（田中の三つ巴を使い回さない）
    }
    yield 1; F.tabaGun = yield* allyGroupK(rt, { faction: 'oda', name: '小早川の鉄砲衆', anchor: { x: 141.5, z: 0 }, facing: -Math.PI / 2, width: 22, aggro: 40, order: 'hold', fixed: true, noRout: true },
      dress([{ type: 'gun', n: 8 }], KOBA));
    for (const [x, z] of [[KARAME.x - 14, KARAME.z - 10], [KARAME.x - 14, KARAME.z + 6], [KARAME.x - 20, KARAME.z - 2]]) rt.scene.add(nobori(W, x, z, TANAKA.flag, 6));   // 11/18 クラウド cloud-k07：搦手の田中の陣の幟が丸のまま（兵の旗は三つ巴）→兵と同じ三つ巴に
    // 田中吉政は十七日の払暁から西の搦手に陣を据えた（布陣・11/7）。十八日の開城の段で水の手から本丸へ乱入する（tanaka）
    yield 1; F.tanaka = yield* allyGroupK(rt, { faction: 'oda', name: '田中吉政の手', anchor: { x: KARAME.x, z: KARAME.z }, facing: Math.PI / 2, width: 10, aggro: 3, noRout: true, order: 'hold', fixed: true, fullStrength: true },
      dress([{ type: 'busho', n: 1, o: { name: '田中吉政', invuln: true, horse: true } }, { type: 'samurai', n: 3 }, { type: 'ashigaru', n: 12 }, { type: 'gun', n: 3 }], TANAKA));
    // 井伊直政（攻め手に名がある。関ヶ原の鉄砲傷で床几に座る）：大手の南、家康の正法山の方に赤備えの陣（布陣・11/7）
    yield 1; rt.scene.add(jinmaku(W, 176, 72, 12, 9, 4, { mon: 'ii' }));
    yield 1; for (const [dx, dz] of [[-12, -8], [-12, 8], [-8, -14], [-8, 14]]) rt.scene.add(nobori(W, 176 + dx, 72 + dz, 'ii', 6));
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; F.ii = yield* allyGroupK(rt, { faction: 'oda', name: '井伊直政の陣', anchor: { x: 170, z: 72 }, facing: -Math.PI / 2, width: 8, aggro: 3, order: 'hold', fixed: true, noRout: true, fullStrength: true },
      dress([{ type: 'busho', n: 1, o: { name: '井伊直政', invuln: true, horse: false } }, { type: 'samurai', n: 5 }], II));   // 本物の兵は 250 人ほどまで（陣は旗本だけ）
    yield 1; { const ii = F.ii.units.find((u) => u.name === '井伊直政'); if (ii) ii._crouch = true; }
    const n = RANKS[rt.G.rank].squad;
    if (n) rt.makeSquad({ x: START.x - 2, z: START.z + 6 }, -Math.PI / 2, [{ kind: 'spear', n: Math.min(n, 16) }]);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    W.setTime('morning');
    rt.setPhase('brief');
    rt.obj('main', '大手から佐和山城へ攻め上り、山の頂の本丸を落とせ', 'main');
    // 11/20 クラウド（④湧き出し：大手門の段が始まる十五秒に、大手の守り三十六人が本人の四十〜五十 m で一度に現れていた）：
    //   大手の守りは戦の始めから大手門の内に構えて待たせ、段①で起こす（数と顔ぶれは段で出すのと同じ）
    yield 1; try { yield 1; F.oteG = DP.preFoes(rt, this.dctx(rt), OTE, OTE_KEEP()); } catch (e) { F.oteG = null; }
    // 戦の前
    yield 1; const opening = F.openReservation = {}, player = rt.player.u;
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    const after = (t, fn) => rt.after(t, () => {
      if (!rt.over && rt.flags === F && F.openReservation === opening && !F.ending &&
        rt.player.u === player && player.alive && !player.downed && !player.dying) fn();
    });
    yield 1; rt.say('小早川秀秋', '関ヶ原は終わった。残るは治部（三成）の本拠、佐和山じゃ', 4.5);
    after(4.5, () => rt.say(nm(rt), '治部少輔はおらぬと聞きます。城には誰が', 3));
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    after(7.5, () => rt.say('脇坂安治', '治部の父の正継、兄の正澄ら。二千八百ほどが籠もっておる', 3.5));
    // 城の守り手の名は始めに脇坂が告げる（右上の目標の名を「見えぬ敵の陣を物見する」に伏せない）
    for (const n of ['石田正継', '石田正澄', '石田朝成', '宇多頼忠']) after(7.5, () => revealName(rt, n));
    after(11, () => rt.say('小早川秀秋', '内府（家康）様は南の正法山に陣を取られた。田中殿は搦手、我らは大手じゃ。かかれ！', 4));
    yield 1; if (!/[?&]k826=0\b/.test(globalThis.location?.search || '') && !/[?&]k1214edge=0/.test(globalThis.location?.search || '')) rt.after(2, () => sawaMasu(rt), true);   // 12/15：枡形の上の撃ち手は開戦から据える
    rt.after(3, () => { try { depthPreSteps(rt, this.dctx(rt), this.dsteps(rt), 0); } catch (e) { console.error(e); } }, true);   // 12/15：城の内の段の敵は開戦から持ち場に
    after(15, () => this.begin(rt));
  },

  // 戦の途中の保存（battle_checkpoint.js・K211 kaito「途中が全部消えるのは最悪」）：三の丸へ（2）・三の丸（3）・二の丸の下（5）・上（6）・本丸（8）の始まりから続ける。
  //   段の番号は段の流れ（b_depth.js）の番号。門は段の番号で開く（gates）。飛ばした段の出来事（日暮れ・正澄の退き・夜明け・宇多の討死）は resumeFx で音もなく
  checkpointStep(rt) { const D = rt.flags.dp; return D && D.on ? D.i : -1; },
  resumeSteps: [2, 3, 5, 6, 8].map((k) => [k, function (rt) {
    const F = rt.flags;
    if (!F.begun) this.begin(rt);
    // 先に置いた大手の守り（段①で起こす組）は、段①を飛ばす続きでは片付ける
    if (F.oteG && F.dp?.i < 1) { for (const u of F.oteG.units) if (u.alive && !u.gone) rt.army.despawn(u); F.oteG = null; }
    if (!F.dp?.on) return;
    for (let j = F.dp.i; j < k; j++) this.resumeFx(rt, j);
    depthJump(rt, k);
  }]),
  resumeFx(rt, j) {
    if (j === 1) this.dusk(rt);
    if (j === 3) { this.sumiOut(rt); const u = rt.flags.sumiU; if (u?.alive) rt.army.despawn(u); rt.flags.sumiU = null; }
    if (j === 4) this.dawn(rt);
    if (j === 6) this.udaEnd(rt);
  },
  resumeAt(rt, step) {
    const P = { 2: OTE, 3: SAN_FOOT, 5: SAN, 6: NI3, 8: NI1 }[step];
    return P ? { x: P.x, z: P.z } : null;
  },
  // 段の流れの決まり（begin で段を始める・開戦の前に大手の守りを先に置く時にも使う）
  dctx(rt) {
    const F = rt.flags;
    if (F.dctx) return F.dctx;
    return (F.dctx = { faction: 'ishida', flag: 'ishida', armor: ISHIDA.armor, friends: () => [F.mine, F.saki, F.hasegawa], look: (list) => dress(list, ISHIDA), scale: 1.4, backing: false, preAll: true, fixedSpawn: true, dmg: 0.3, botSeek: 40,   // 0.4 では命を戻さない流しで三の丸と二の丸の下の段の斬り合いで続けて討たれた（城方は老兵・若い兵が多く戦えたのは千ほど・battle_learn）
      // 12/19 09 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 0920 足跡）：開戦の先置き（depthPreSteps）は枠が尽きて宇多の隊を置けず、段4 の始めに二の丸の上の段 (-8,-34) で組んだ。
      //   本人は六十m 下の二の丸の下の段 (-7,-94) にいて、共通の最後の関所（spawn_hide lastGate）が「見える所に出た」として二十八人を百三十m 西の陣 (-85,18) へ移し、
      //   隊は西の斜面 (-100,-60) を回って曲輪へ歩き、印（隊の真ん中）を追った本人は曲輪から百m 外で二百七十秒、宇多は味方が討った（名のある将 本人0）。
      //   曲輪の段（宇多の隊・本丸の旗本）は、本人から塀の向こうか六m より下で見えない時だけ、持ち場でそのまま組む（popOk・本人の二十五m 内では使わない）。?k1219ub=0 で前
      botBackAllowed: K1219BK ? (rt2, x, z) => { const D = rt2.flags.dp, C = D && D.cur; return !(D && D.i >= 5 && D.i <= 8 && C && C.at) || z <= C.at.z + 4; } : undefined,
      foeBorn: K1219UB ? (rt2, from, spec) => {
        if (spec.name !== '宇多頼忠の隊' && spec.name !== '石田正継の旗本') return null;
        const P = rt2.player?.u?.pos; if (!P || !from) return null;
        const hid = (q) => {
          if (Math.hypot(P.x - q.x, P.z - q.z) < 25) return false;
          let wall = false; try { wall = !!rt2.army.wallBetween?.(P, -1, q); } catch (e) { wall = false; }
          const hy = rt2.world?.heightAt ? rt2.world.heightAt(q.x, q.z) : P.y;
          return wall || P.y < hy - 6;
        };
        if (hid(from)) return { x: from.x, z: from.z };
        // 12/26 22:40 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 2217-2：段4 の初めに本人が既に二の丸の上の段 (-9,-38) にいて、宇多の隊は持ち場に組めず
        //   共通の隠しで西の陣へ移され、本人の六十七〜九十五m 先のまま百五十秒、保険で落ちた＝名のある将 本人0）。持ち場が見える時は、本丸の門の内・本丸の広場の
        //   塀の向こう（本人から二十五m より先で見えない所）に組み、南の口から上の段へ下らせる（z −二十六より南の宇多は udaTick が上の段へ呼び戻す・?k1226k07ub2=0 で前）
        // 01/02 07:05 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 0656 の足跡 一秒：宇多の隊が本丸の内 (-15,8) に組み、閉じた本丸の門 (-8,-18) の内 (-6,-15) に
        //   百四十秒詰まって上の段へ下りられず、本人は二十一〜三十六m 下で討てないまま他が討った＝名のある将 本人0）。本丸の門は段4 の間は閉じているので、
        //   先に上の段の曲輪の内の土塀の陰（北の口の筋から外れた四隅）を探し、無い時だけ本丸の内へ（?k0102uy=0 で前）
        // 01/02 13:00 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 描かず 1241 の足跡 一秒：段4 の頭 366 秒に宇多が本丸の内 (-19,10) に立ち、組は上の段 (-11,-25)。
        //   根＝ここで選んだ上の段の四隅を、共通の K1228①（bhelp.js enemyGroupK：持ち場が本人の八十m 内なら hiddenFrom が同じ城の一番遠い曲輪＝本丸へずらす）が
        //   もう一度本丸へ移していた（0716・1047 の『宇多だけ本丸の内』の移し手）。四隅が塀・地形・建物の陰で映らない時だけ（共通と同じ k1228View）、この一回の組みに共通の隠しを掛けない（?k0102uk=0 で前）
        if (K1226UB2 && spec.name === '宇多頼忠の隊') for (const q of [...(K0102UY ? [{ x: -16, z: -31 }, { x: 0, z: -31 }, { x: -16, z: -37 }, { x: 0, z: -37 }] : []), { x: -19, z: -8 }, HON_YARD, HON]) if (hid(q)) {
          if (K0102UK && q.z < -28 && rt2.def) {
            let wl = false; try { wl = !!rt2.army.wallBetween?.(P, -1, q); } catch (e) { wl = false; }
            if (wl || !k1228View(rt2, q.x, q.z, 10)) { const d = rt2.def, was = d.k1228Off; d.k1228Off = true; queueMicrotask(() => { d.k1228Off = was; }); }
          }
          return { x: q.x, z: q.z };
        }
        return null;
      } : null,
      // 近い敵も塀と段差を確かめる。二の丸の塀越しの相手を選び続けて、門への進軍が止まるのを防ぐ。
      routeFight: true,
      // 11/19 00:50 UTC クラウド持ち主：段4で尾根の東の斜面 (4〜10,-84〜-57) へ出た宇多の兵を遠くから追い、本人の道案内が尾根道を
      //   後ろ (-8,-72) へ戻して中の段の口を行き来し、段4の討ち取り0（act bot 足跡）。二の丸の段（④）では尾根の曲輪の幅の外の敵は追わない
      // 12/26 22:30 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 四本とも名のある将 本人0）：段4 で本人が宇多の六〜十六m にいても、bot は近い名の無い兵を
      //   次々に斬って宇多へ寄らず（足跡 2210：宇多 命160 の七m 内で討22→25）、保険か味方が宇多を落とした。人は印の付いた名のある将へ向かうので、
      //   宇多が十四m 内・同じ段・塀を挟まずに見えれば、本人の二・二m 内の兵（今斬り掛かってくる者）と宇多だけを相手にする（bot の目だけ・敵味方は同じ）
      botFoeAllowed: (o) => !o.perch && !((F.dp?.i ?? -1) === 6 && (o.pos.x > 3 || o.pos.x < -21)) && (!K1226BU || k07UdaFocus(rt, o)),
      // 11/19 02:05 UTC クラウド持ち主：段の間の bot は def.botBrain を通らず共通の段の頭（depthBot）だけで歩く（botBrainDepth が無い）。段の頭の後の舵（botSteer）で二つを直す
      botSteer: (b, inp) => sawayamaSteer(b, inp) });
  },
  // 12/15：段の並びを begin の外へ（開戦の時に後の段の敵を持ち場へ先に置く depthPreSteps でも読む）
  dsteps(rt) {
    const F = rt.flags;
    return k07NearKill([   // 櫓の上の射手は下から斬れない（追うと塀の下に詰まって段が進まなかった）
      // ① 大手門を破る（11/17 ③ 厚み：本人の60m内の敵が90秒16・200秒35と薄かった＝大手・侍屋敷・三の丸・二の丸の下の段の守りを五〜八人ずつ厚く。籠城は二千八百）
      DP.fight({ at: OTE, title: '大手門', sub: '内堀と土塁の奥に枡形の門', obj: '大手門の内の侍屋敷で石田勢を討て', max: 110, noRefill: true,   // 12/05 12:10 UTC 佐和山の一時間の持ち主（act bot 846〜1000秒＝4〜7分の倍）：150→110   // 11/9 三巡（織田C）：新手の継ぎ足しで段が七分半続き、act が新手の大手の守りに倒れた。後の段と同じく継ぎ足さない

        say: [['脇坂の侍', '櫓と土塁の上から鉄砲と矢じゃ！　竹束の陰から土橋へ寄せ、掛矢で門扉を破れ'], ['小早川の侍', '先手が谷へ撃ち落とされておる。土塁の陰を伝え']],
        foes: () => [{ ...OTE_KEEP(), adopt: () => rt.flags.oteG }],
        later: [{ t: 30, say: ['小早川の侍', '侍屋敷から石田の新手が打って出たぞ！'], foes: () => [keep('侍屋敷の石田勢', { x: 96, z: -18 }, [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 10 }])] },
          // 老兵の福島次郎作は矢が尽きても他人の矢を拾って射続けた（『佐和山落城記』）
          { t: 48, say: ['脇坂の侍', '屋敷の南からも石田の手が出てきたぞ！'], foes: () => [keep('侍屋敷の石田の二の手', { x: 100, z: 16 }, [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 9 }])] },
          { t: 56, ...(K1226WF ? { waitFew: 10, waitMax: 20 } : {}), foes: () => [keep('大手の櫓下の石田勢', { x: OTE.x - 6, z: OTE.z + 6 }, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 7 }, { type: 'bow', n: 2 }])], say:['脇坂の侍', '櫓の上の老いた弓取り、矢が尽きても拾うて射てくる！'] },
          // 11/18 ③ 90秒の厚み：本人の60m内の敵が 35 で目安40に届かず。侍屋敷の奥から三の手を出す
          { t: 40, say: ['小早川の侍', '屋敷の奥から石田の三の手じゃ。押し返せ！'], foes: () => [keep('侍屋敷の石田の三の手', { x: 104, z: -8 }, [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 10 }])] }],
        // 11/18 20:50 UTC クラウド持ち主：戦の長さ（act bot 545秒＝九分。段1は最後の新手 t75 まで閉じず七十五秒・段2 百二十九秒）→段1の新手を 30/40/48/56 秒・段2を 25/45 秒へ詰め、大手門の待ちを四十→三十秒に
        reward: '大手門を破った' }),
      // 十七日の日暮れ：攻めは止み、三の丸を受け持つ大坂の援兵・長谷川守知が兵を連れて城を出て、小早川の先陣に付く（内応）
      DP.rest({ dur: 9, heal: 0.7, fn: (rt2) => this.dusk(rt2),
        say: [['小早川の侍', '日が暮れた。攻めは止みじゃ'], ['小早川秀秋', '三の丸から長谷川守知の手が出てくる。岡野殿の申された通りじゃ。通してやれ', 4.2]] }),
      // 12/25 09:30 UTC クラウド 佐和山の持ち主（K1497 kaito 12/25「走っただけでミッションクリア」「10こなら10チェック」）：移る段は着いても〔済〕の印と音を出さず、
      //   次の三の丸の札へ黙って替える（印は大手・三の丸・二の丸の下・上の段・本丸の五つの斬り合いと勝ちだけ・伏兵の数と強さは同じ・?k1225k07nc=0 で前）
      DP.move({ to: SAN_FOOT, obj: '侍屋敷の北の口を抜け、三の丸の尾根の下へ行け', label: '三の丸の尾根', r: 8, max: 90, noCheck: !K1225K07NC_OFF,
        // 伏兵は北の口へ向かう道の脇（南の屋敷の間で出すと、追う主人公のカメラが屋敷の屋根の中に入った）
        ambush: { d: 30, say: ['小早川の侍', '侍屋敷の陰に伏兵じゃ！'], foes: () => [keep('侍屋敷の伏兵', { x: 96, z: -21 }, [{ type: 'ashigaru', n: 7 }, { type: 'samurai', n: 1 }])] } }),
      // ② 三の丸
      // 正澄は三の丸の奥で指揮し、隊が崩れると本丸へ退く。史実の退却まで無敵の将を斬り合いの相手にしない。
      DP.fight({ at: SAN, title: '三の丸', sub: '北の尾根の先に石田正澄', obj: '三の丸から石田正澄の隊を追い落とせ', max: 105, noRefill: true,   // 12/05 12:10 UTC：130→105   // 11/21 11:50 UTC 持ち主 クラウド（act bot 842秒＝十四分・4〜7分の決まりの倍）：180→130（半ば崩れ・口の十四歩内で入った見なしを五十秒早く）   // 長谷川の手引きで三の丸は一夜で落ちた。新手を足すと、崩れた兵が塀の内に溜まって百を超え、次の段で主人公を囲んだ
        say: [['長谷川守知', '三の丸の勝手は知っておる。我らが先に立つ'], ['石田正澄', '長谷川め、裏切ったか。石田木工頭正澄これにあり。一歩も通すな！']],
        foes: (rt2) => {
          const g = enemyGroup(rt2, { fixed: true, noGuard: true, noRetinue: true, faction: 'ishida', name: '石田正澄の指揮所', anchor: { x: -8, z: -100 }, facing: Math.PI / 2, order: 'hold', aggro: 0, seekRange: 1, noRout: true },
            dress([{ type: 'busho', n: 1, o: { name: '石田正澄', hat: 'kabuto_m', horse: true, invuln: true } }], ISHIDA));
          for (const u of g.units) u.noTarget = true;
          // 11/19 03:05 UTC クラウド持ち主：打って出た守りが三の丸から四十五歩の繋ぎ（seek）の端＝尾根の坂の上 (40〜47,-90〜-95) で止まり、本人は十歩下の坂 (52〜57,-80〜-87) で
          //   四十〜八十秒向き合ったまま斬り合わず、段2の本人の討ち取り0〜1（act bot 足跡 九本）。繋ぎを五十八歩にし、坂を下って寄せ手とぶつかる
          return [keep('三の丸の守り', SAN, [{ type: 'samurai', n: 8 }, { type: 'ashigaru', n: 14 }, { type: 'gun', n: 2 }], { morale: 98, seek: 58 })];
        },
        later: [{ t: 25, say: ['石田正澄', '石田の鉄砲衆、曲輪の内から撃ちかけよ！'], foes: () => [keep('三の丸の石田鉄砲衆', { x: SAN.x + 4, z: SAN.z - 8 }, [{ type: 'gun', n: 3 }, { type: 'bow', n: 2 }, { type: 'samurai', n: 1 }])] },
          // 11/18 ③ 200秒の厚み（60m内の敵 35）：正澄の旗本が曲輪の奥から押し返す
          { t: 45, say: ['石田正澄', '旗本ども、押し返せ！'], foes: () => [keep('石田正澄の旗本', { x: SAN.x - 4, z: SAN.z - 6 }, [{ type: 'samurai', n: 4 }, { type: 'ashigaru', n: 7 }], { morale: 98 })] }],
        onEnd: (rt2) => this.sumiOut(rt2),
        reward: '三の丸を落とした' }),
      // 十八日の明け：残るは二の丸と本丸
      DP.rest({ dur: 6, heal: 0.7, fn: (rt2) => this.dawn(rt2), say: [['小早川秀秋', '夜が明けた。残るは二の丸と本丸じゃ。一気に攻め上れ']] }),
      // ③ 二の丸の三段
      // 三の丸が落ちると、本丸のほかの曲輪は次々と落ちた（歴史街道）。二の丸の二つの段は新手を足さず、居る兵を討てば次へ
      DP.fight({ at: NI3, title: '二の丸', sub: '尾根の段を一つずつ落とす', obj: '二の丸の下の段の石田勢を討て', max: 95, noRefill: true,   // 12/05 12:10 UTC：115→95   // 11/21 11:50 UTC：段3 が199秒（本人が守りの二十一歩より寄れず百八十秒）→160→115
        say: [['小早川の侍', '三の丸は落ちた。二の丸の段を一つずつ落とせ']],
        foes: () => [keep('二の丸の下の段の守り', NI3, [{ type: 'samurai', n: 5 }, { type: 'ashigaru', n: 14 }, { type: 'gun', n: 4 }], { seek: 14, noRout: 40, ck: 12, dmg: 0.2 })],   // 12/26 10:30 UTC 佐和山の持ち主：ck 16 で act bot 三本に二本倒れ（段3 で守り十六に囲まれ 449秒・段5）・段3 が二百六十六秒で戦が十七〜十八分 → 12   // 12/05 20:00 UTC 佐和山の一時間の持ち主（act bot 三本に一本 段3 が二百八十五秒・本人の討0：門が破れると守りが繋ぎ二十二歩で三の丸の内 (-8,-100) まで下り、味方より先に北の口を越えた本人を十二人で囲んだ）：22→14＝門の口の前 (-8,-92) までで踏みとどまる   // 一人討たれて皆逃げ、斬り合わずに段が済んだ（九の2）。四十秒は段の口で踏みとどまる
        // K306 の続き（11/18 クラウド k365-cloud-42）：十八日の朝、城方の津田清幽が城を下り、正継らの腹と引き換えに城兵の助命を家康の使いと談じた。
        //   話のさなかに寄せ手が攻め入ったので、のちの朝成の「約束を違えたか」に繋がる（『津田清幽覚書』）
        later: [{ t: 10, say: ['使番', '城から津田清幽と申す者が下りて参った。正継らの腹と引き換えに、城兵の命を乞うておる由'], foes: () => [] },
          { t: 18, say: ['小早川の侍', '話がまとまるのを待つ者はおらぬ。手柄は今のうちじゃ、登れ！'], foes: () => [] },
          { t: 30, say: ['小早川の侍', '中の段から石田の加勢が駆け下りてくるぞ！'], foes: () => [keep('二の丸の中の段の加勢', { x: -8, z: -56 }, [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 8 }], { seek: 14 })] }],   // 12/05 20:00 UTC：22→14（下の段の内まで。三の丸へは下りない）
        reward: '二の丸の下の段を落とした' }),
      // 宇多頼忠は落城の時に果てた。段が済んでまだ生きていれば、崩れて退くところを寄せ手に討たれる（udaEnd。目標の✔の後に名札が生きて残らない）
      DP.fight({ at: NI1, title: '二の丸の上の段', sub: '本丸の石垣の下', obj: '二の丸の上の段で宇多頼忠を討て', max: 160, noRefill: true,
        say: [['宇多頼忠', '婿どのの城じゃ。この老骨が二の丸を守る']],
        foes: () => [keep('宇多頼忠の隊', NI1, [{ type: 'busho', n: 1, o: { name: '宇多頼忠', hat: 'kabuto_m', horse: true } }, { type: 'samurai', n: 5 }, { type: 'ashigaru', n: 6 }, { type: 'bow', n: 3 }], { morale: 98, seek: 6, noRout: 400, noGuard: true, ck: 12 })],   // 12/05 18:25 UTC 佐和山の一時間の持ち主（act bot 足跡 1806：段4 の百六十秒 本人は門の坂 (-8,-47・高さ41) から上へ入れず討0。宇多の隊が繋ぎ二十二歩で門の口 (-8,-40〜-42・高さ44) に出て坂の上から塞いでいた）：22→6＝曲輪の内で構える
        onEnd: (rt2) => this.udaEnd(rt2),
        reward: '二の丸を落とした' }),
      // 本丸から開城の使い：正継は一族の自害と引き替えに城の者を助けよと申し出た（歴史街道）。その最中に田中勢が水の手から乱入する（説）
      DP.rest({ dur: OPEN_CASTLE_WAIT, heal: 0.7, fn: (rt2) => this.tanaka(rt2),
        say: [['小早川の侍', '本丸から使いじゃ。正継殿は一族の腹と引き替えに、城の者を助けよと', 4.2], ['小早川秀秋', '……よかろう。城を開けさせよ', 3.4]] }),
      // ④ 本丸の天守
      // 正継・正澄・朝成は天守の前で床几に座り（討てない・tsugu）、旗本が打って出る。旗本が尽きると一族は天守に入って自害し、天守に火が回る
      DP.fight({ at: HON_YARD, title: '本丸', sub: '佐和山の頂、石垣と五層の天守', obj: '本丸の天守の前で石田正継の旗本を討て', max: 200, noRefill: true,   // 十八日は開城の約束の後の乱入で、本丸は短い斬り合いで終わった
        say: [['小早川の侍', '本丸の門じゃ。城を受け取りに上れ']],
        onEnd: (rt2) => this.burn(rt2),
        foes: (rt2) => { this.tsugu(rt2); return [keep('石田正継の旗本', HON_YARD, [{ type: 'samurai', n: 6 }, { type: 'ashigaru', n: 4 }, { type: 'gun', n: 2 }], { morale: 100, seek: 12, noRout: 40, noGuard: true, ck: 10 })]; },   // 11/18 戦の長さ（act bot 490〜542秒＝八分半）：百→六十五秒。本人が曲輪に入るまで段は閉じない（k07Inside）   // 四十秒で崩れると、主人公が本丸の門に着く前に段が済んだ（11/7）   // 侍十二では、本丸の門で囲まれて主人公が討たれる回があった（史実も乱入の後の短い斬り合い）
        reward: '本丸に攻め入った' }),
    ]);
  },

  begin(rt) {
    const F = rt.flags;
    if (F.begun) return;
    F.begun = true; F.t0 = rt.t;
    rt.setPhase('siege');
    // 11/21 20:55 UTC クラウド持ち主（K582 携帯の見なし act bot 二回とも ★★「馬に乗ろうとしても乗れなかった」6回）：
    //   山城の尾根道と狭い門を攻め上る戦。位の高い者も馬を麓の陣に預け、徒で登る（有岡の夜討ちと同じ手）。空馬の手綱も出さない
    { const P = rt.player;
      if (P) { if (P.mounted) { rt.army.setMounted(P.u, false); P.mounted = false; } P.canRide = false; P.mayRide = false; if (P.u) P.u.mayRide = false; } }
    this.south(rt);
    sfx('horagai', 0.8);
    rt.after(1.2, () => sfx('taiko', 0.8));
    // 11/17 K355 iMac n-kwatch（大乱関ヶ原 6巻から：関ヶ原の二日後、寝返った諸将が三成の本拠の寄せ手の先頭に立つ気まずさ）。足軽の小声一つ
    rt.after(20, () => { if (!F.ending && !rt.over) rt.say('小早川の足軽', '二日前まで治部の味方じゃった我らが、一番に攻めるとはな……', 3.4); }, true);
    // 寄せ手の竹束：内堀の手前の田に並べ、櫓と土塁の上の鉄砲・矢を受ける（陰にいる味方は前からの矢玉を八割五分防ぐ）
    patchGunCover(rt);
    // 12/08 kaito K826「あえて入り口が曲がってるんでしょ。鉄砲がこの正面と左から狙ってくるようにすればいい」：
    //   大手の枡形を囲む塀・土塁の上（門の口から二十二m の内）に石田の鉄砲衆を据え、曲がり口へ入る寄せ手を正面と横から撃つ。侍屋敷の段を越えたら下ろす（?k826=0 で前）
    if (!/[?&]k826=0\b/.test(globalThis.location?.search || '')) rt.after(1, () => sawaMasu(rt), true);
    for (const [x, z] of [[138, -5], [138, 5], [136, -16], [136, 16], [134, -26], [134, 26], [140, -34], [140, 34]]) addTaba(rt, x, z, 0, { fixed: true, rot: -Math.PI / 2 });
    // 三の丸の尾根：登る寄せ手へ、三の丸の守りが石と丸太を落とす（三の丸を落とすまで）
    //   落ちる筋は尾根の道の六歩ほど脇の斜面（道の真上だと、一つの石で登る列の十五人が倒れ、尾根で隊が崩れた）。列の端の者だけが巻き込まれる
    F.rocks = makeRockTraps(rt, { posts: [{ id: 'san', team: 1, stock: 2, interval: [16, 24],
      lane: [[20, -99], [30, -94.5], [48, -80.5], [64, -60.5]], active: () => (F.dp?.i ?? -1) === 3 },
      // 大手門の上から土橋へ、二の丸の下の段の門から尾根の道へ（十の3）。門が破れるまで
      { id: 'ote', team: 1, stock: 4, interval: [10, 16], lane: [[121, -1.5], [127, -0.5], [135, 0]], active: () => !F.gateOpen.ote },
      // 落ちる筋は門前の道の五歩脇の斜面（道の真上だと、門前で待つ主人公に石が続けて当たり、助けなしの流しで討たれた）
      { id: 'ni3', team: 1, stock: 3, interval: [12, 18], lane: [[-13, -88], [-13, -94], [-12, -100]], active: () => (F.dp?.i ?? -1) === 5 && !F.gateOpen.ni3_n }] });
    depthStart(rt, this.dctx(rt), this.dsteps(rt), (rt2) => this.win(rt2));
    // 共通の放置・時間切れでは曲輪を落とさない。主人公がその曲輪へ入り、
    // 守りを崩した時だけ次へ進む（本丸は田中勢の実際の乱入も待つ）。
    for (const s of F.dp.steps) if (s.kind === 'fight' || s.kind === 'move') {
      s.idleAdvance = false;
      s.limit = Infinity;
      s.noHardCap = true;
      // 11/29 09:50 UTC クラウド sawayama 持ち主（K582・act bot 六本に一本 刻限負け 1079秒）：移る段『三の丸の尾根の下へ行け』は
      //   本人が着くまで待つ作り（limit 無し）で、ピンへ三十一m より寄れないまま四百八十秒止まった。
      //   北の口を抜けて上限を過ぎ、ピンの四十m 内にいれば次の三の丸のピンへ引き継ぐ。
      if (s.kind === 'move') {
        const mtick = s.tick;
        s.tick = (rt2, C, m, ctx, el, dt) => {
          if (!C.arr && el > (s.max || 90) && C.at) {
            const p = rt2.player.u.pos;
            if (p.z < -26 && Math.hypot(p.x - C.at.x, p.z - C.at.z) < 40) { C.arr = true; C.arrT = el; rt2.unmark('dp'); rt2.unzone('dp'); if (!s.noCheck) rt2.objDone('dp'); }
          }
          return mtick(rt2, C, m, ctx, el, dt);
        };
        continue;
      }
      if (s.kind !== 'fight') continue;
      const yardId = { 0: 'ote', 3: 'san', 5: 'ni3', 6: 'ni1', 8: 'hon' }[F.dp.steps.indexOf(s)];
      const yard = PLAN.kuruwa.find((k) => k.id === yardId);
      // 12/26 18:10 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 1754-2・1806・1807 の足跡）：段4『宇多頼忠を討て』が、本人が三の丸の内 (13,-106) で前の段の逃げる兵を二人討っただけで
      //   共通の K1489（k1489_task.js の fight の決め：本人の討ち二人＋前に敵の居ない六秒）に締められ、段の onEnd（udaEnd）が命 456 のままの宇多を本人から五十m 先で倒していた（名のある将 本人0）。
      //   宇多の段は済みをこの戦の tick（宇多の討死と曲輪の取り）だけで決める＝fin89（?k1226k07fn=0 で前）
      if (K1226FN && yardId === 'ni1') s.fin89 = true;
      // 潰走も虎口と尾根の道を通って本丸へ退く。向きだけで逃がすと、
      // 三の丸・二の丸の塀の内に数十人が溜まり続ける。
      const retreat = ['ote', 'san', 'ni3', 'ni1'].includes(yardId)
        ? ROUTE.slice(Math.ceil(routeAt((yard.poly[0][0] + yard.poly[1][0]) / 2,
          (yard.poly[0][1] + yard.poly[2][1]) / 2, RT).s)) : null;
      const tick = s.tick;
      s.tick = (rt2, C, m, ctx, el, dt) => {
        if (retreat) for (const g of C.groups) if (!g.fleePath) g.fleePath = retreat;
        const p = rt2.player.u.pos;
        const inside = !!yard && p.x > yard.poly[0][0] && p.x < yard.poly[1][0] && p.z > yard.poly[0][1] && p.z < yard.poly[2][1] && Math.abs(p.y - yard.level) < 3;
        C.k07Inside = inside;
        // 11/18 戦の長さ（十分前後→4〜7分）：守りの六割半が崩れた後は、曲輪の口の六歩内まで来れば入ったと見なす（口の外から曲輪の奥まで歩き直させない）
        const edge = yard ? Math.hypot(Math.max(yard.poly[0][0] - p.x, 0, p.x - yard.poly[1][0]), Math.max(yard.poly[0][1] - p.z, 0, p.z - yard.poly[2][1])) : 99;
        // 11/18 04:46 UTC act bot：段3（二の丸の下の段）で本人が門の外の尾根を行き来し、曲輪に入らないまま十三分止まって日暮れの負け。
        //   段の始めから max＋四十秒を過ぎたら、半ば崩れで守りを退かせ、口の十四歩内まで来れば入ったと見なす（描かずの通し四回は段3が45〜120秒）
        const late = C.t0 != null && rt2.t - C.t0 > s.max;   // 12/05 13:00 UTC 持ち主 クラウド（act bot 941〜1052秒・段1 137〜165秒で本人は門の外）：max＋四十→max
        // 11/18 21:05 UTC クラウド持ち主：act bot 一回で宇多を討った〔済〕の後、本人が崩れた兵を追って尾根を下り、曲輪へ戻るまで七十秒段が明けなかった（538→608秒）。
        //   守りが崩れて戻りを待つのが十五秒を越えたら、本丸のほかは本人の居場所を問わず段を明ける（次の段のピンが先を指す）
        const retLong = yardId !== 'hon' && C.k07Entered && C.k07RetT != null && rt2.t - C.k07RetT > 15;
        // 開いた門の間で段差や残兵に阻まれても、長く攻めた後は門口への到達を記録する。
        // 制圧は別に判定し、すぐに勝ちにはしない。
        const gateId = { ote: 'ote', san: 'san_e', ni3: 'ni3_n', ni1: 'ni1_n', hon: 'hon' }[yardId];
        // 開いた門の前まで長く攻めたら到達を記録する。守りの制圧は別に確かめる。
        const gate = gateId && (SHUT[gateId].at || (gateId === 'san_e' ? [18, -106] : gateId === 'hon' ? [-8, -18] : null));
        // 守りが崩れた後、開いた門の坂で残兵や段差に押し戻されても、
        // 門の近くまで攻めたことを記録する。制圧前は従来の距離を保つ。
        const gateReach = C.k07SectionReady ? 14 : 8;
        const atOpenGate = late && gate && rt2.flags.gateOpen?.[gateId] &&
          Math.hypot(p.x - gate[0], p.z - gate[1]) < gateReach && Math.abs(p.y - yard.level) < 7;
        C.k07AtOpenGate = !!atOpenGate;
        // 12/19 14:40 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 1412〔失〕888秒・足跡 POSLOG 二秒）：宇多の段で本人が鉄砲を避けて西の斜面を回り、
        //   曲輪を越えて本丸の門の前 (-8,-18) に出て、曲輪 (-8,-34) へ降りられず五百秒立った。曲輪に入った印（k07Entered）が立たないので
        //   宇多の保険（udaCap）も段の閉じも掛からず、宇多は逃げたまま生き続けて日暮れの負け。段の max を過ぎて本丸の門の十m 内にいれば、
        //   曲輪の上の口まで攻め上ったと数える（宇多の段だけ・?k1219hm=0 で前）
        const pastHon = K1219HM && yardId === 'ni1' && late && Math.hypot(p.x + 8, p.z + 18) < 10;
        const atYard = inside || retLong || atOpenGate || pastHon || (!!C.k07SectionReady && (edge < 6 || (late && edge < 14)) && Math.abs(p.y - yard.level) < 4);
        // 守りを崩して門口まで攻めた場合も到達を記録する。
        // 門口を到達と認めながら記録しないと、曲輪の外へ押し戻された後に
        // 段の終了や本丸の乱入が待ち続ける。
        if (atYard && !retLong) {
          C.k07Entered = true;
          C.k07EnteredAt ??= rt2.t;
        }
        if (atYard && !retLong) {
          // 到達と認めた各曲輪の門口でも攻めた時間を数える。離れて待つ時間は数えない。
          C.k07FightTime = (C.k07FightTime || 0) + dt;
        }
        // 曲輪へ攻め入り、その周辺で十五秒以上戦った参加を記録する。
        // 門口で押し戻された時間も数えないと、制圧後に共通判定だけが閉じず待ち続ける。
        // 12/24 07:45 UTC 佐和山の一時間の持ち主（act bot --mobile 0717 の★★ 564秒：本丸の旗本が皆崩れた後、本人が「持ち場」のピンに着いても、曲輪の内で十五秒を数え終える 583秒まで
        //   札も台詞も変わらず何も起きなかった）：守りの組が皆崩れ（二人以下・皆逃げ）、後の寄せも無い時は、曲輪に入って四秒で場を取ったと数える（守りが残る間は前の十五秒・?k1224ft=0 で前）
        const ftNeed = K1224FT && (yardId !== 'ote' || K1224FTO) && !C.later.length && !C.pend?.length && C.groups.length && C.groups.every((g) => !g || g.routed || (!g._dpFill && (g.count <= 2 || g.units.every((u) => !u.alive || u.fleeing)))) ? 4 : 15;
        if ((C.k07FightTime || 0) >= ftNeed || (C.k07Entered && (C.nearT || 0) >= ftNeed)) C.nearT = Math.max(C.nearT || 0, el * 0.5 + dt);
        let cleared = tick(rt2, C, m, ctx, el, dt);
        // 共通の呼び戻しは遠い残兵を攻めへ戻す。制圧後の退却は、
        // 主人公の戻りや田中勢の到着を待つ間も取り消さない。
        for (const g of C.groups) if (g._spOut && !g.routed) {
          g.noRout = false; g.morale = 0; g.order = 'retreat';
        }
        // 外へ残兵を追った時も戦力の減りを調べ、制圧する曲輪へ戻す。
        // 戻るまでは退却も達成も起こさない。宇多の討死は udaTick の接敵判定に任せる。
        // 新手を待つ間にも各組の出現数を覚える。先の組が全滅・退場した後に
        // 初めて数えると、出現数が零となり、守りを崩しても段が閉じない。
        if (rt2.t >= (C.k07ReadyAt || 0)) {
          C.k07ReadyAt = rt2.t + 0.5;
          if (C.later.length || C.pend?.length || C.groups.some((g) => g._dpFill)) {
            // 新手を待つ間は以前の制圧判定を持ち越さない。
            C.k07SectionReady = false;
            sectionTaken(rt2, C.groups, { few: 0, keep: true });
          } else {
          // 各段の刻限は即達成にせず、曲輪の内で戦った時間として使う。
          // 長く攻めて半数を崩した後は守備を退かせ、塀裏の残兵で止めない。
          C.k07SectionRatio = yardId === 'san' || (late && yardId === 'ote') ? 0.4 : C.k07FightTime >= s.max || late ? 0.5 : 0.65;   // 12/05 13:00 UTC：三の丸 0.5→0.4（足跡：段2 は三の丸の外の坂で百四十秒・四割崩れが百十秒目）。大手も遅れたら0.4（段1 は継ぎ足し込みで守り七十九人・本人は門の外で 161〜264秒）   // 三の丸は長谷川の手引きで一夜で落ちた：半ば崩れれば正澄は本丸へ退く
          // 全員が退いた組や出現できなかった組も、共通判定で守りが尽きていれば門口への到達を認める。
          C.k07SectionReady = cleared || sectionTaken(rt2, C.groups, { few: 0, keep: true, ratio: C.k07SectionRatio });
          }
        }
        C.k07Return = !atYard && (cleared || C.k07SectionReady);
        if (C.k07Return) C.goal = C.at;
        // 11/19 クラウド29（中学生 bot 777秒：本丸の段で旗本を崩した後、本人が曲輪の外に居て、守りの組が尽きて赤い印も消え『印も無い・敵もいない』まま三十秒迷った）：
        //   曲輪へ戻る間は、曲輪の真ん中にピンを立てる（守りの組が残る間は組の赤い印を上書きしない）
        // 共通の段は残り二人以下や全員逃走中の組を印の対象から外す。
        // 同じ条件で戻り先を示さないと、残兵がいても敵の印も戻り先も消える。
        const markedFoe = C.groups.some((g) => g && !g.routed && (g._dpFill || (g.count > 2 && g.units.some((u) => u.alive && !u.fleeing))));
        // 制圧できる状態なら、塀の裏の残兵より戻り先を優先する。
        // 共通の更新が毎回敵を指し直すため、戻る間は目印も付け直す。
        if (C.k07Return && (C.k07SectionReady || !markedFoe)) {
          C.k07RetMark = true;
          rt2.marker('dp', { x: C.at.x, z: C.at.z }, ({ ote: '大手', san: '三の丸', ni3: '二の丸の下の段', ni1: '二の丸の上の段', hon: '本丸' }[yardId] || '曲輪'), { h: 3 });
        } else if (C.k07RetMark) { C.k07RetMark = false; if (!markedFoe) rt2.unmark('dp'); }
        { const gm = K1219NM && yardId === 'ni1' && !C.k07Return && !inside && !rt2.flags.udaDead && markedFoe &&
            Math.abs(p.x + 8) > 5 && p.z > -62 && p.z < -24 && edge > 2 && !(K1227MN && k07UdaSeen(rt2));
          // 12/27 00:30 UTC クラウド 佐和山の一時間の持ち主（act bot 0018 の足跡 一秒）：宇多が門の下へ出て本人の十m 内にいるのに、印が『二の丸の門』を指し続け、
          //   本人（bot）は門の脇 (-20,-50) へ回って塀を隔て、宇多の待ちの二十秒が過ぎた。宇多が十六m 内・同じ段・塀なしに見える間は門の印を出さない（?k1227k07mn=0 で前）
          // 共通の markFirst は組が替わった時だけ印を付け直す（C.marked）。替わった時だけ門の印を上書きし、外れたら C.marked を空けて組の印へ戻す
          if (gm) { if (!C.k07GateMark || C.k07GateMarkG !== C.marked) { C.k07GateMark = true; C.k07GateMarkG = C.marked; rt2.marker('dp', { x: -8, z: -47 }, '二の丸の門', { h: 3 }); } }
          else if (C.k07GateMark) { C.k07GateMark = false; C.k07GateMarkG = null; C.marked = null; } }
        if (C.k07Return && C.k07SectionReady && yardId !== 'hon') C.k07RetT ??= rt2.t; else if (!retLong) C.k07RetT = null;
        // 曲輪の内か口まで攻め入り守りを崩せば残兵は退く。塀の裏の数人を全滅まで追わせない。
        // 宇多本人の討ち取りと、本丸への田中勢の乱入は従来どおり必要。
        if (!cleared && atYard && !C.later.length && !C.pend?.length && (yardId !== 'ni1' || rt2.flags.udaDead)) {
          if (!C.k07SectionTaken && rt2.t >= (C.k07SectionAt || 0)) {
            C.k07SectionAt = rt2.t + 0.5;
            // 場所は上の atYard で判定済み。中央の旗まで八歩という二重の条件を付けると、
            // 門口で守りを崩しても残兵が退かず、いつまでも同じ段で止まる。
            C.k07SectionTaken = sectionTaken(rt2, C.groups, { few: 0, ratio: C.k07SectionRatio ?? 0.65,
              // 頭が生きた組は士気零だけでは退かない。制圧後は退く下知を出し、尾根の退路へ向かわせる。
              retreat: (g) => { g.noRout = false; g.morale = 0; g.order = 'retreat'; },
            });
          }
          cleared = !!C.k07SectionTaken;
        }
        C.k07Cleared = !!cleared;
        // 一度入って外へ戻った時も、曲輪へ入り直すまでは達成しない。
        // 乱入を告げた後の正継・朝成・東雲斎の言葉を終えてから落城へ進む。
        const enteredAt = rt2.flags.tanakaInT;
        // 共通の判定は隊の潰走でも済む。宇多本人の討死は、段を終える前に確かめる。
        // 終了処理で生存中の宇多を倒してから✔を付ける順にはしない。
        // 11/18 cloud-10：本丸の段の保険（act bot 七回のうち二回、本丸の段が六百秒を越えて止まり時間切れ）。三百秒を越えたら田中勢の乱入を告げ、
        //   旗本の六割半が崩れていれば本人の居場所を問わず済にする
        if (C.at === HON_YARD) {
          C.k07HonT ??= rt2.t;
          // 11/19 cloud-10 中学生 bot：旗本が崩れた後、田中勢が水の手から本丸へ着くのを三十秒余り待ち、印も敵も無い間が続いた（564秒）
          //   →本人が本丸の内で旗本を崩したら、八秒で田中勢の乱入を告げる（乱入は開城の約束の後・史実の順は変えない）
          if ((cleared || C.k07SectionReady) && !rt2.flags.tanakaIn && rt2.flags.tanakaGo) {   // 本人の居場所は問わない（中学生 bot は本丸の外で待っていた）
            C.k07HonClrT ??= rt2.t;
            if (rt2.t - C.k07HonClrT > 8) this.tanakaIn(rt2, true);
          }
          // 長引けば田中勢の乱入を告げる。落城には旗本を崩すことも必要。
          if (C.k07Entered && rt2.flags.tanakaGo && rt2.t - C.k07HonT > 120) {
            const F2 = rt2.flags;
            if (!F2.tanakaIn) this.tanakaIn(rt2, true);
            if ((C.k07SectionReady || cleared) && F2.tanakaIn) return rt2.t - F2.tanakaInT >= 15.4;
          }
        }
        // 11/18 cloud-10：曲輪の段の保険（act bot：宇多を討ち札が「済」になった後、本人が二の丸へ戻れず五百七十秒止まり時間切れ）。
        //   守りが崩れて（宇多の段は宇多の討死も）九十秒たてば、本人の居場所を問わず段を済にする（本丸は上の保険）
        // 11/26 16:50 UTC クラウドす（K674・act bot 1070秒の時間切れ：段2 294秒・段3 276秒・段4 152秒で本丸の段の初めが905秒＝続きの段の五つが入らない）：
        //   曲輪ごとに締めの秒を置く。本人が一度攻め入った後なら、残兵を退かせて段を明ける。
        //   宇多は討死を確かめてから段を明ける。近くで戦っている時は udaTick の保険まで斬り合える。
        const hardT = { ote: 150, san: 120, ni3: 110, ni1: 140 }[yardId];
        if (hardT && C.k07SectionReady && C.k07EnteredAt != null && rt2.t - C.k07EnteredAt > hardT && (yardId !== 'ni1' || rt2.flags.udaDead)) {
          for (const g of C.groups) if (g.count && !g.routed) { g.noRout = false; g.morale = 0; g.order = 'retreat'; }
          return true;
        }
        const doneHere = !C.later.length && !C.pend?.length && (cleared || C.k07SectionReady) && (yardId !== 'ni1' || !!rt2.flags.udaDead);
        if (doneHere && C.k07Entered && C.at !== HON_YARD) { C.k07DoneAt ??= rt2.t; if (rt2.t - C.k07DoneAt > 10) return true; }
        return cleared && atYard && (yardId !== 'ni1' || !!rt2.flags.udaDead) && (C.at !== HON_YARD ||
          (rt2.flags.tanakaIn && enteredAt != null && rt2.t - enteredAt >= 15.4));
      };
    }
  },

  // 本丸の奥：城の総大将の石田正継と、三の丸から退いた正澄、正澄の子の朝成は天守の前で床几に座る（O・AR3）。
  //   討てない（名の札は出る）。前で旗本が打って出て、旗本が尽きると天守に入って自害する（史実）
  tsugu(rt) {
    const F = rt.flags;
    if (F.tsugu) return;
    // 本丸の段では南の小川の手を太鼓丸の下へ退かせる（正継の旗本が本丸を出て太鼓丸の小川勢へ打ちかかり、本丸の外の南の尾根で斬り合っていた・11/7）
    if (F.south && F.south.count) { F.south.order = 'hold'; F.south.anchor = { x: 70, z: 56 }; F.south.seekRange = 8; F.south.aggro = 3; }
    // 天守の土台は中心（-14, 0）から東へ約六歩まである。土台の中に座らせず、東の広場で三人の姿と名を見せる。
    // 守りの旗本は段の隊で出す。三人の座に護衛を自動追加せず、本丸の外への出現位置の補正も掛けない。
    F.tsugu = enemyGroup(rt, { fixed: true, noGuard: true, noRetinue: true, faction: 'ishida', name: '石田一族', anchor: { x: HON_YARD.x, z: HON.z + 6 }, facing: -Math.PI / 2, order: 'hold', aggro: 0, seekRange: 1, width: 5, morale: 100, noRout: true },
      dress(['石田正継', '石田正澄', '石田朝成'].map((name) => ({ type: 'busho', n: 1, o: { name, hat: 'kabuto_m', invuln: true, horse: false } })), ISHIDA));
    for (const u of F.tsugu.units) { u._crouch = true; u.noTarget = true; }
  },

  // 三の丸の隊が崩れたら、正澄は本丸へ退く（尾根の奥へ歩いて、見えなくなった所で下げる。十八日に本丸の天守の前に座る）
  sumiOut(rt) {
    const F = rt.flags;
    const u = rt.army.units.find((v) => v.alive && v.team === 1 && v.name === '石田正澄');
    if (!u) return;
    F.sumiU = u; F.sumiT = rt.t;
    u.noTarget = true;
    // 段の終わりの潰走は出現位置から逃げるだけなので、本丸へ続く尾根を退路にする。
    // 狙っていた寄せ手への太刀も止め、「退いた」の知らせの後に斬り合いへ戻さない。
    if (u.group) u.group.fleePath = [[-8, -96], [-8, -84], [-8, -72], [-8, -62], [-8, -50], [-8, -40], [-8, -28], [-8, -18]];
    u.fleeing = true; u.fleePathIdx = 0;
    u.target = null; u.atk = null; u.swing = null; u.bind = null; u.watch = null;
    u.aiT = 0;
    rt.say('小早川の侍', '正澄は本丸へ退いたぞ！　三の丸は我らの物じゃ', 3.4);
  },
  sumiTick(rt) {
    const F = rt.flags, u = F.sumiU;
    if (!u) return;
    const p = rt.player.u.pos, d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
    // 12/25 22:10 UTC クラウド 佐和山の一時間の持ち主（CLAUDE.md の一番の禁止）：退く正澄は三十四m 外か十四秒で消していたが、画面に映っていても消えた。
    //   映っている間は尾根の退路を退かせ続け、画面の外へ出てから下げる（?k1225k07vw=0 で前）
    if (!u.alive) { F.sumiU = null; return; }
    if ((d > 34 || rt.t - F.sumiT > 14) && k07Hid(u)) {
      // 12/26 18:35 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 六本の足跡 POSLOG_X）：正澄を下げると、輪の旗本（taisho_guard の名の無い四人）が
      //   大将を失った組に戻って三の丸から尾根の東 (52〜57,-80) へ打って出て、段3 の初めの本人を六十〜百秒引き留めた（討ち取りも動きも無し）。
      //   正澄に付いて本丸へ退いた事にして、同じ尾根の退路で退かせる（数と強さは同じ・?k1226k07sr=0 で前）
      const rg = u.oGuardG;
      rt.army.despawn(u); F.sumiU = null;
      if (rg && rg.count && !/[?&]k1226k07sr=0\b/.test(globalThis.location?.search || '')) {
        rg.noRout = false; rg.morale = 0; rg.order = 'retreat'; rg.fleePath = u.group?.fleePath || [[-8, -96], [-8, -84], [-8, -72], [-8, -62], [-8, -50], [-8, -40], [-8, -28], [-8, -18]];
      }
    }
  },

  // 二の丸の上の段が済んだ時、宇多頼忠がまだ生きていれば、退くところを寄せ手に討たれる
  udaEnd(rt, soft = false) {
    const u = rt.army.units.find((v) => v.alive && v.team === 1 && v.name === '宇多頼忠');
    if (!u) { rt.flags.udaDead = true; return; }
    // 12/26 22:20 UTC クラウド 佐和山の一時間の持ち主（K1497・act bot 三本とも名のある将 本人0）：udaTick の保険（soft）の倒しは共通の K708 が
    //   本人でない味方の本物の一撃に置き換えるので、本人が宇多と槍を合わせている最中でも首は必ず味方に取られた。
    //   本人が六m 内・同じ段で、八秒内に宇多へ刃を当てていれば、保険は落とさずに老将の息が上がった事にして命を一割二分まで（一度だけ）、
    //   二十秒だけ本人のとどめを待つ（その間は味方のとどめも止める）。二十秒で討てなければ前の通り保険が落とす。段の閉じ・続きから（soft でない）は前のまま
    if (K1226MH && soft) {
      const F = rt.flags, pu = rt.player.u, C = F.dp?.cur;
      const udd = pu?.alive ? Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) : 1e9, sameLv = pu?.alive && Math.abs(u.pos.y - pu.pos.y) < 3;
      // 12/27 00:15 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 0002：名のある将 本人0／味方1「宇多頼忠 味方10m」＝本人が十m 先にいるのに保険が倒しを頼み、味方の傷の失血で果てた）：
      //   刃を当てていなくても、本人が十六m 内・同じ段・塀を隔てずにいれば同じ二十秒の待ちを与える（?k1227k07mn=0 で前）
      const near = K1227MN && sameLv && udd < 16 && !rt.army.wallBetween(pu.pos, pu.team, u.pos, false);
      const eng = near || (pu?.alive && C?.udaMeHitT != null && rt.t - C.udaMeHitT < 8 && sameLv && udd < 6);
      // 12/27 08:35 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 0823・0823-2 の足跡 POSLOG_X＝名のある将 本人 0/2）：保険は本人が宇多の二十二〜三十六m 先
      //   （息が切れて退いた・二の丸の門の外で十四〜十九m）の時に落ち、K708 が味方の鉄砲の一発に置き換えて首を味方に取られた。本人が四十五m 内・同じ段の高さなら、
      //   刃を当てていなくても四十秒だけ本人のとどめを待つ（命・強さ・段の秒の上限は同じ。四十秒で討てなければ前の通り。?k1227k07uw=0 で前）
      // 01/02 08:05 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 0743：名のある将 本人0／味方1『宇多頼忠 味方18m』＝宇多の隊が崩れて宇多が上の段の北の口 (-9,-45) で逃げる兵になり、
      //   本人は十八m 下の坂 (-8,-63) にいたが、段の高さが六m より違うので四十秒の待ちが付かず、八秒の見張りの倒しを K708 が味方の一撃に替えて首を味方に取られた）。
      //   逃げる宇多に本人が三十m 内なら、高さが十四m 内まで同じ四十秒の待ちを与える（命・強さ・数・段の秒の上限は同じ・?k0102uf2=0 で前）
      const wait45 = (K1227UW && !eng && pu?.alive && udd < 45 && Math.abs(u.pos.y - pu.pos.y) < 6) || (K0102UF2 && !eng && pu?.alive && u.fleeing && udd < 30 && Math.abs(u.pos.y - pu.pos.y) < 14);
      if (F.udaGrace == null && wait45) { F.udaGrace = rt.t + 40; u.heroReach = 90; u.heroWaitS = 180; u.heroWaitT = rt.army.time; u.officerSaved = true; }
      if (F.udaGrace == null && eng) { F.udaGrace = rt.t + 20; u.hp = Math.min(u.hp, (u.maxHp || 456) * 0.12); u.heroReach = 90; u.heroWaitS = 180; u.heroWaitT = rt.army.time; if (K1227MN) u.officerSaved = true; }   // 12/27 足跡 0018：待ちの四秒後に近習の立ち直り（officerStand）が命を五十五→百六十へ戻し八秒退かせていた
      if (F.udaGrace != null && rt.t < F.udaGrace) return;
    }
    // 名のある将は討ち手がいると組頭の立ち直り（officerStand）で死なず、札だけ出て④に✔が付かなかった。討ち手なしで倒す
    u.invuln = false; u.hp = 0;
    // 12/26 17:55 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 1745 の足跡 一秒・POSLOG_X）：udaEnd の倒しは共通の K708（k708Gate）が止めて
    //   本物の一撃を待たせるが、udaTick が付けた heroReach 90・heroWaitS 180 のまま（共通の heroFinishCap が味方の刃を命の一割五分で止める）で、
    //   段が明けた後も宇多頼忠（命 68）が二の丸の門 (-9,-48) に名札ごと八十秒余り生きて残った。倒しを頼んだ後は味方の本物の一撃で倒れるようにする（?k1226k07ud=0 で前）
    if (K1226UD) { u.heroReach = 0; u.heroWaitS = 0; u.mustLive = false; }
    rt.army.kill(u, null);
    rt.flags.udaDead = true;
    // 札は共通の「宇多頼忠が討たれた」の一つだけ（前は「宇多頼忠、果つ」と二枚続いた・11/7）
  },

  // 二の丸の上の段：宇多の隊の兵が持ち場を離れて本丸の向こう（南の太鼓丸）へ走れば、そこで追わせない。
  //   段の外へ出た兵は本丸へ退いた事にして下げ、宇多が逃げかけた時は追いついた寄せ手が討つ（主人公が南の尾根まで六分追い回した・11/7）
  udaTick(rt) {
    const F = rt.flags, D = F.dp;
    if (!D || !D.on || D.i !== 6 || !D.cur?.groups) return;
    // 12/25 g1225ud：この段で足を押した秒の合計（戦の時刻の差・一回の上限0.5秒。間引きの前で毎コマ数える）。曲輪の外を迷う人（11/17）は押している
    if (K1225UD) { const C = D.cur; if (rt.player.inX || rt.player.inZ) C.udaPush = (C.udaPush || 0) + Math.min(0.5, rt.t - (C.udaPushAt ?? rt.t)); C.udaPushAt = rt.t; }
    if ((F.udaT || 0) > rt.t) return;
    F.udaT = rt.t + 0.5;
    // 11/18 クラウド持ち主（act bot 段4が二百九十秒・宇多の隊へ十一mまでしか寄れず曲輪に入れなかった）：
    //   二分五十秒の保険は、本人が曲輪へ入る前にも効かせる（前は入るまで何も数えなかった）
    // 11/19 03:15 UTC クラウド持ち主：act bot 十八本のうち十本で宇多は百四十秒の保険で落ち、本人が討てなかった（名のある将 本人0/他1）。
    //   足跡では本人が宇多と槍を合わせて（二歩内）十〜三十秒、宇多の命 456 が 260〜370 まで減った所で保険が落としていた。
    //   本人が宇多の四歩内で斬り合っている間は、保険を百七十五秒まで待つ
    const pu = rt.player.u, udaU0 = !F.udaDead && rt.army.units.find((v) => v.alive && v.team === 1 && v.name === '宇多頼忠');
    // 11/19 04:00 UTC クラウド持ち主：その後の act bot 六本でも宇多は五本が保険で落ちた（本人0/他1）。本人は八歩ほどまで寄っても、
    //   馬上の宇多（命456）を削り切る前に保険か味方の寄せ（reached）が落とした → 本人が八歩内に来て段が八十秒を過ぎたら、
    //   老いた宇多は息が上がった事にして命を四割まで（一度だけ）。保険の延ばしも八歩内で効かせ、味方の寄せの保険はその間待つ
    // 12/05 11:00 UTC クラウド 佐和山の一時間の持ち主（K582・act bot --mobile 832秒 達成・名のある将 本人0／味方1「宇多頼忠 味方43m 待90」）：
    //   共通の決まり（heroFinishCap）は本人が四十m より遠いと四十五秒で味方にとどめを許す。段4の目標は「宇多頼忠を討て」なので、
    //   本人が九十m 内にいる間は百二十秒まで味方のとどめを待つ（その先は udaCap の保険が落とす。宇多の命と強さは同じ）
    // 12/05 11:45 UTC 同じ持ち主の続き：heroWaitS 120 は共通の「本人が四十m 内なら百八十秒待つ」を上書きして縮めていた
    //   （act bot の三本目は本人が宇多の十六m まで寄ったのに百二十秒で味方が討った）→ 四十m 内は百八十秒・その外は百二十秒。
    //   本人が十六m 内にいる間は段の保険（udaCap）も百七十五秒まで待つ
    const udaPd = udaU0 && pu && pu.alive ? Math.hypot(udaU0.pos.x - pu.pos.x, udaU0.pos.z - pu.pos.z) : 1e9;
    if (udaU0) { udaU0.heroWaitS = udaPd <= 40 ? 180 : 120; udaU0.heroReach = 90; }
    // 12/27 06:35 UTC クラウド 佐和山の持ち主（act bot 0602-2・0606・0618＝名のある将 本人 0/3・宇多は本人の 27〜32m 先で味方の傷の失血で果てた units.js 2841）：
    //   本人が宇多の四十五m 内にいる間は、共通の『本人の手で討たせたい将』（takeNonPlayer・長篠城・道明寺と同じ）にして本人でない者の傷を四分の一に・失血で果てない。
    //   遠い時は外す（段の保険 udaEnd はそのまま・宇多の命と強さは同じ・?k1227ut=0 で前）
    if (udaU0 && !/[?&]k1227ut=0\b/.test(globalThis.location?.search || '')) udaU0.takeNonPlayer = udaPd < 45 ? 0.25 : null;
    // 12/27 12:05 UTC クラウド 佐和山の一時間の持ち主（K1497・act bot --mobile 1154・1157＝名のある将 本人 0/2『宇多頼忠 味方12〜13m』army_combat.js:648＝四分の一の傷でも
    //   寄せ手が多く積もって本人の十二m 先で味方が討った）：道明寺の又兵衛（K1223DM）と同じく、本人が四十五m 内の間は本人でない者の傷で命三割五分より下へ削らない。
    //   段の保険 udaEnd・命・強さ・数は同じ。本人が離れれば四分の一のまま（?k1227k07fl=0 で前）
    if (udaU0 && udaU0.takeNonPlayer != null && udaPd < 45 && udaU0.hp < (udaU0.maxHp || 456) * 0.35 && !/[?&]k1227k07fl=0\b/.test(globalThis.location?.search || '')) udaU0.takeNonPlayer = 0;
    const udaClose = !!(udaU0 && !udaU0.fleeing && udaPd < 8 && Math.abs(udaU0.pos.y - pu.pos.y) < 3);
    if (udaClose && !F.udaWeak && D.cur.t0 != null && rt.t - D.cur.t0 > 80) { F.udaWeak = true; udaU0.hp = Math.min(udaU0.hp, (udaU0.maxHp || 456) * 0.4); }
    const udaCap0 = (udaClose || (udaU0 && !udaU0.fleeing && udaPd < 16)) ? 175 : 140;
    // 12/26 18:20 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 1812 の足跡：本人が段4 の百三十七秒目に曲輪へ入り宇多の十八m に着いた五秒後、百四十秒の保険が命 456 の宇多を倒した）：
    //   本人が曲輪に入って宇多の四十五m 内にいる間は、保険を入った時から四十五秒先まで待つ（二百四十秒まで・?k1226k07uc=0 で前）
    const udaCap = K1226UC && D.cur.k07EnteredAt != null && D.cur.t0 != null && udaU0 && !udaU0.fleeing && udaPd < 45 ? Math.min(240, Math.max(udaCap0, D.cur.k07EnteredAt - D.cur.t0 + 45)) : udaCap0;
    // 門口で押し戻されて入場を記録できなくても、開門後に二の丸の近くで
    // 長く攻め続けた場合は、寄せ手が退く宇多を討つ。
    const nearGate = F.gateOpen?.ni1_n && pu && Math.hypot(pu.pos.x - NI1_MOUTH.x, pu.pos.z - NI1_MOUTH.z) < 14 && Math.abs(pu.pos.y - 45) < 7;
    // 12/25 K780（曲輪に一度入れば、外へ出て何もしなくても時間で宇多が討死していた）：時間の討死は、本人が曲輪・開いた門の前に居る・宇多の四十m 内・
    //   この段で刃を当てた・討った・足を合わせて十秒押した時だけ。どれでもなければ宇多は生きたままで、日暮れの負け・打ち切りへ。秒は前のまま
    const udaHere = !K1225UD || !!(nearGate || D.cur.k07Inside || D.cur.k07AtOpenGate || udaPd <= 40 || D.cur.udaHit || D.cur.udaPush >= 10 || (rt.stats?.kills || 0) > (D.cur.k0 || 0));
    if (!F.udaDead && udaHere && (D.cur.k07Entered || nearGate) && D.cur.t0 != null && rt.t - D.cur.t0 > udaCap) this.udaEnd(rt, true);
    // 12/27 11:45 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 1128〔失〕1001秒・足跡 POSLOG 二秒）：本人が曲輪の外の門の坂 (-11,-70) で宇多と槍を合わせて命 456→8 まで削り、
    //   宇多の隊は崩れて宇多も逃げる兵になって本丸の門の内 (-6,-19) へ退いたが、本人は曲輪へ入っていない（k07Entered 無し）ので下の「隊が崩れて八秒で討たれる」の見張りまで届かず、
    //   宇多は命を六十八まで戻して三百秒生き残り、段4 が五百三十四秒の打ち切りで負けた。崩れて逃げる宇多の見張りは、曲輪へ入る前にも効かせる（本人が戦った時だけ＝udaHere。?k1227k07uf=0 で前）
    if (K1227UF && !D.cur.k07Entered && !F.udaDead) {
      const fl0 = D.cur.groups.every((g) => g.units.every((u) => !u.alive || u.gone || u.fleeing));
      if (fl0 && udaU0 && udaU0.fleeing) { F.udaFleeT ??= rt.t; if (udaHere && rt.t - F.udaFleeT > 8) { this.udaEnd(rt, true); return; } } else F.udaFleeT = null;
    }
    // 01/02 07:05 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 0652・0701 の足跡：本人が北の門の外 (-8,-42〜-49) にいる間に、宇多（持ち場 hold・寄り六）が
    //   上の段の南の口を越えて本丸の門の前 (-8,-24)〜(6,-18) へ出て、本人の二十〜四十七m 先のまま百秒余り、二本は他が討った＝名のある将 本人0）。
    //   下の「南の口を越えたら上の段へ呼び戻す」は本人が曲輪へ入った後しか効かなかったので、入る前も同じに呼び戻す（宇多の命・強さ・数は同じ・?k0102uy=0 で前）
    // 01/02 07:28 UTC 同じ回の続き（act bot 0716・足跡 四分の一秒）：隊は上の段 (-8,-34) に組んだのに、馬上の宇多だけが本丸の内 (-21,12) に立ち、閉じた本丸の門の内に詰まった。
    //   越前一向の侍大将（K1224iklead）と同じく、段の頭の三十秒のうちに宇多が自分の隊の真ん中から三十m より離れ、宇多も行き先の兵も画面に映っていなければ、その兵の脇へ戻す（?k0102uy=0 で前）
    if (K0102UY && !F.udaDead && !F.udaLeadOk && D.cur.t0 != null && rt.t - D.cur.t0 < 30) for (const g of D.cur.groups) {
      const L = g.units.find((u) => u.alive && u.name === '宇多頼忠');
      if (!L || L.fleeing) continue;
      let cx = 0, cz = 0, n = 0;
      for (const u of g.units) if (u !== L && u.alive && !u.gone) { cx += u.pos.x; cz += u.pos.z; n++; }
      if (!n) continue; cx /= n; cz /= n;
      if (Math.hypot(L.pos.x - cx, L.pos.z - cz) < 30) { F.udaLeadOk = true; continue; }
      if (L.offscreen === false) continue;
      let m = null, md = 1e9;
      for (const u of g.units) if (u !== L && u.alive && !u.gone && u.offscreen !== false) { const d = Math.hypot(u.pos.x - cx, u.pos.z - cz); if (d < md) { md = d; m = u; } }
      if (!m) continue;
      L.pos.x = m.pos.x + 1.2; L.pos.z = m.pos.z; L.pos.y = rt.world.heightAt ? rt.world.heightAt(L.pos.x, L.pos.z) : m.pos.y;
      if (L.vel) L.vel.x = L.vel.z = 0; if (L.mesh) L.mesh.position.copy(L.pos); L.warpedOnce = true; F.udaLeadOk = true;
    }
    if (K0102UY && !D.cur.k07Entered && !F.udaDead) for (const g of D.cur.groups) {
      const L = g.units.find((u) => u.alive && u.name === '宇多頼忠');
      if (!L || L.fleeing || g.routed) continue;
      if (L.pos.z > -26 || L.pos.x > 2 || L.pos.y > 47) { g.anchor = { x: NI1.x, z: NI1.z }; g.order = 'hold'; g._udaPulled = true; if (!F.gateOpen?.ni1_n) g.seekRange = 3; else g.seekRange = 8; }
      else if (g._udaPulled && L.pos.z < -30 && L.pos.x < 0) { g._udaPulled = false; if (F.gateOpen?.ni1_n) g.seekRange = 14; }
    }
    if (!D.cur.k07Entered && !F.udaDead) return;
    // 宇多が討たれたら隊は主を失って崩れる（史実の決まり：組の頭が討たれた組は退く）。前は崩れない（noRout 400）ままで、討った後も八十秒斬り合いが続いた（11/6 流し）
    if (F.udaDead) for (const g of D.cur.groups) if (g.count && !g.routed) {
      // 生きた組頭が士気だけで立ち直って段が閉じなくなるのを防ぐ。
      // 共通の呼び戻しが動いた後も、主を失った隊は尾根の退路へ退く。
      g._udaLost = true; g.noRout = false; g.morale = 0; g.order = 'retreat';
    }
    // 11/18 クラウド kaito2 K365：隊が崩れて宇多だけが本丸の側へ逃げ、本人が追って曲輪の外へ出ると、宇多は生きたまま・本人は曲輪の外で、
    //   「④ 14/14」のまま八十秒余り何も起きなかった（874×402 の写真）。隊の全員が逃げる兵になって八秒たてば、宇多は落ちる途中で討たれた事にする
    // 11/17 クラウド kaito2：宇多の隊が本丸の側へ下がり、本人が追って曲輪の外（-7,-18）・本丸の西を十分あまり迷い、日暮れで失敗した（まとめの枝の act bot）。
    //   段4が四分を越えたら、曲輪の外にいても宇多は落城の時の討死とする（印は二の丸の上の段へ戻る＝k07Return）
    if (!F.udaDead && udaHere && D.cur.t0 != null && rt.t - D.cur.t0 > udaCap) { this.udaEnd(rt, true); return; }   // 11/18 戦の長さ：四分→二分五十秒→二分二十秒（act bot で段4が百〜百三十秒・戦の全体が七〜八分）
    // 11/18 描かずの通し：宇多（命456）が隊の頭のまま南の口から本丸の門の内（-19,-8）へ歩き、本人が寄れずに段が延びた。
    //   崩れていない間に曲輪の南の口を越えたら、宇多の組を二の丸の上の段へ呼び戻し、追う間合いを曲輪の内に縮める
    if (!F.udaDead) for (const g of D.cur.groups) {
      const L = g.units.find((u) => u.alive && u.name === '宇多頼忠');
      if (!L || L.fleeing || g.routed) continue;
      if (L.pos.z > -26 || L.pos.y > 47) { g.anchor = { x: NI1.x, z: NI1.z }; g.order = 'hold'; g.seekRange = 8; g._udaPulled = true; }
      else if (g._udaPulled && L.pos.z < -30) { g.seekRange = 14; g._udaPulled = false; }
      // 12/26 21:15 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 2058-2 の足跡 二秒：段4 が二百七十六秒・名のある将 本人0／味方1）：
      //   宇多の組（持ち場 hold・寄り十六m）が退く本人を追って二の丸の上の段 (-8,-34) から尾根を四十m 下り、下の段の口 (-7,-78) まで出て、
      //   そこで味方に討たれた（目標は『二の丸の上の段で宇多頼忠を討て』）。宇多が中の段の下（z −五十六より北）へ出たら、上の段の口へ呼び戻す
      //   （戻るまで寄り六m・上の門の内 z −四十六まで戻れば前の寄りへ。宇多の命・強さ・組の数は同じ・?k1226k07ul=0 で前）
      if (K1226UL && !g._udaPulled) {
        if (L.pos.z < -56) { g.anchor = { x: NI1.x, z: -38 }; g.order = 'hold'; g.seekRange = 6; g._udaLeash = true; }
        else if (g._udaLeash && L.pos.z > -46) { g.seekRange = 14; g._udaLeash = false; }
      }
    }
    // 12/25 04:10 UTC 佐和山の一時間の持ち主（act bot --mobile 0349-2・0350：段4『宇多頼忠を討て』が 187〜254 秒・宇多は本人の 17〜37m 先で味方の傷の失血で果て、名のある将 本人0/他1）：
    //   本人が曲輪に入って四十五m 内・八m より遠いまま段が四十秒を過ぎたら、宇多の組の持ち場を三秒ごとに本人の方へ（二の丸の上の段の真ん中から十m 内に限る）。
    //   宇多の命・強さ・組の数・描く物は同じ・?k1225uda=0 で前
    if (!F.udaDead && K1225UDA && pu?.alive && udaPd > 8 && udaPd < 45 && D.cur.t0 != null && rt.t - D.cur.t0 > 40 && rt.t >= (F._udaSeekT || 0)) {
      F._udaSeekT = rt.t + 3;
      for (const g of D.cur.groups) {
        const L = g.units.find((u) => u.alive && u.name === '宇多頼忠');
        if (!L || L.fleeing || g.routed || g._udaPulled || g._udaLeash) continue;
        let dx = pu.pos.x - NI1.x, dz = pu.pos.z - NI1.z; const dl = Math.hypot(dx, dz);
        if (dl > 10) { dx *= 10 / dl; dz *= 10 / dl; }
        g.anchor = { x: NI1.x + dx, z: Math.min(NI1.z + dz, -28) }; g.order = 'hold'; g.seekRange = 16;
      }
    }
    if (!F.udaDead) {
      const fleeing = D.cur.groups.every((g) => g.units.every((u) => !u.alive || u.gone || u.fleeing));
      const udaU = fleeing && rt.army.units.find((u) => u.alive && u.team === 1 && u.name === '宇多頼忠');
      if (udaU) { F.udaFleeT ??= rt.t; if (udaHere && rt.t - F.udaFleeT > 8) { this.udaEnd(rt, true); return; } } else F.udaFleeT = null;
    }
    // 門口への到達も認めた後は、開いた門の前で攻め続ける場合も数える。
    // 曲輪と門口の両方から離れた間は保険を動かさない。
    if (!D.cur.k07Inside && !D.cur.k07AtOpenGate) return;
    // 段の初めの十五秒は数えない：出た一コマで宇多が「南へ抜けた」と見なされて果て、④の斬り合いが無いまま段が済んだ（11/6 流しで再び出た）
    // 門の外で待った時間では討死させない。主人公が曲輪に入ってからの斬り合いを数える。
    const el = D.cur.k07FightTime || 0;
    if (el < 15) return;
    // 時間や退く位置だけでは討死にしない。壁・段差を隔てず、戦える寄せ手が槍の届く所にいる時だけ補う。
    const uda = !F.udaDead && rt.army.units.find((u) => u.alive && u.team === 1 && u.name === '宇多頼忠');
    const reached = uda && rt.army.units.some((u) => u.alive && u.team === 0 && !u.isStruct && !u.fleeing &&
      !u.downed && !u.dying && !u.woundOut && !u.gone && Math.abs(u.pos.y - uda.pos.y) < 3 &&
      (u.pos.x - uda.pos.x) ** 2 + (u.pos.z - uda.pos.z) ** 2 < 16 && !rt.army.wallBetween(u.pos, u.team, uda.pos, false));
    if (reached && el > (udaClose ? 110 : 65)) { this.udaEnd(rt, true); return; }   // 11/18 戦の長さ：百二十→九十→六十五秒（04:40 UTC act bot 423・485秒・段4が九十九〜百三十一秒）
    // 曲輪の内で四分戦っても宇多へ寄れない（段差・塀の裏に籠もる）時は、落城の時の討死として寄せ手が討つ（11/17 bot：宇多へ10mまでしか寄れず十二分止まった）
    if (uda && el > 240) { this.udaEnd(rt, true); return; }
    for (const g of D.cur.groups) for (const u of g.units.slice()) {
      if (!u.alive) continue;
      // 本丸の南（太鼓丸の側）へ抜けた者、本丸へ向けて逃げる者だけ（段の初めに隊が丸ごと消えて、宇多の段が一秒で済んだ・11/7）
      const away = u.pos.z > HON.z + 8 && u.pos.z < 200 && Math.hypot(u.pos.x - NI1.x, u.pos.z - NI1.z) > 40;
      if (u.name === '宇多頼忠') { if (away && reached) this.udaEnd(rt, true); continue; }
      if (away && k07Hid(u)) rt.army.despawn(u);
    }
  },

  // 田中吉政の手：十八日、搦手（西・琵琶湖の側）の水の手から西の丸を抜け、本丸の西の口へ乱入する（説）
  tanaka(rt) {
    const F = rt.flags;
    if (F.tanakaGo || !F.tanaka) return;
    // 休みの始まりには、まだ開城の使いも秀秋の承知も出ていない。
    // 話を聞き終えてから開門し、水の手の隊を動かす。
    const D = F.dp;
    if (!D || D.i < 7 || (D.i === 7 && rt.t - D.cur.t0 < OPEN_CASTLE_WAIT)) return;
    F.tanakaGo = true;
    F.tanaka.fixed = false; F.tanaka.aggro = 12; F.tanaka.seekRange = 60;
    // 水の手から西の丸の尾根を登り、西の丸を抜けて本丸の西の口へ（まっすぐ寄せると西の丸の土塁の下に詰まった）
    F.tanaka.order = 'path'; F.tanaka.path = KARAME_ROUTE.map((p) => p.slice()); F.tanaka.pathIdx = 0;
    F.tanaka._k07Karame = true;
    F.tanaka.formation = 'column'; F.tanaka.roadColumn = true; F.tanaka.followColumnRoad = true;
    // 西の丸の口では一列に詰める。二列の端は馬の持ち場の揺れで道幅を外れ、切岸の下で止まる。
    F.tanaka.colW = 1;
    F.tanaka.dmgMult = 0.7;
    F.tanakaT = rt.t;
    this.openGate(rt, 'hon');   // 開城の使いの後、城方が本丸の門を開けた
    rt.scene.add(nobori(rt.world, KARAME.x + 4, KARAME.z - 4, 'maru', 6));
    rt.army.play('toki', KARAME, 1.4);
  },

  // 田中勢が本丸の西の口に着いたら乱入を告げる（言った物が本当にそこにいる）
  tanakaIn(rt, force = false) {
    const F = rt.flags;
    // 本丸の座標だけでは乱入にしない。開城を承知し、水の手から進軍を始めた後に限る。force は本丸の段の保険（三百秒）
    if (F.ending || F.tanakaIn || !F.tanaka) return;
    if (!force) {
    if (!F.tanakaGo || F.tanakaT == null) return;
    const since = rt.t - F.tanakaT;
    if (since < OPEN_CASTLE_WAIT) return;   // 早く着いても開城の話を遮らず、約束の後に乱入を告げる
    // 石垣の下を通る兵や、倒れた兵・離脱する兵を、本丸へ乱入した兵として数えない。
    const level = PLAN.kuruwa.find((k) => k.id === 'hon').level;
    const near = F.tanaka.units.some((u) => u.alive && !u.downed && !u.dying && !u.woundOut && !u.gone && !u.fleeing &&
      u.pos.x >= -24 && u.pos.x <= 4 && u.pos.z >= -18 && u.pos.z <= 16 && Math.abs(u.pos.y - level) < 3);
    if (!near) return;
    }
    F.tanakaIn = true;
    F.tanakaInT = rt.t;
    F.tanaka.order = 'attack'; F.tanaka.anchor = { x: HON_YARD.x, z: HON_YARD.z };
    rt.say('田中吉政', '水の手は田中が破った。本丸へ乗り込め', 3.4);
    // 再開で flags が替わった後は、前の乱入の台詞を新しい戦へ持ち越さない。
    const current = () => !rt.over && rt.flags === F && !F.ending;
    rt.after(3.8, () => { if (current()) rt.say('石田正継', '……内府も念の入ったことよ', 3.6); });
    rt.after(7.8, () => { if (current()) rt.say('石田朝成', '約束を違えたか。祖父上、天守は我らが守りまする！', 3.6); });
    // 家臣の土田東雲斎は蔵の金銀を投げて寄せ手に拾わせ、正継らの自害の時を稼いだ（歴史街道ほか）
    rt.after(11.8, () => { if (current() && !F.touun) { F.touun = true; rt.say('土田東雲斎', '蔵の金銀を撒け。殿の御最期の時を稼ぐのじゃ', 3.6); } });
  },

  // 十七日の日暮れ：攻めが止み、三の丸の長谷川守知が兵を連れて城を出て、尾根を下って小早川の先陣に付く（言った物が本当にそこにいる。AT の1）
  dusk(rt) {
    const F = rt.flags;
    if (F.hasegawa) return;
    F.dusk = true;
    rt.world.setTime('dusk');
    this.clearPerch(rt, (p) => p.x > 70);   // 大手門と左右の櫓
    this.openGate(rt, 'san_e');   // 長谷川の手が三の丸の門を内から開けて出る
    // 三の丸の門と櫓の上は長谷川が受け持った大坂の鉄砲衆。日暮れに長谷川と共に櫓を降りて城を出る（主人公は大手にいて見えない）。
    //   残すと下から斬れない射手の下に寄せ手が詰まり、三の丸へ入れなかった
    const A = rt.army;
    for (const u of A.units.slice()) if (u.alive && u.team === 1 && u.perch && u.pos.z < -90) {
      // 共通の退場処理で、射手に刺さった矢と攻撃の参照も片付ける。
      A.despawn(u);
    }
    F.hasegawa = allyGroup(rt, { faction: 'oda', name: '長谷川守知の手', anchor: { x: 20, z: -102 }, facing: Math.PI / 2, width: 8, aggro: 6, noRout: true, order: 'attack', seekRange: 20, fixed: true, queue: SW_Q, ...(K1249TE2 ? { capKeep: 10 } : {}) },   // 12/23 K1249 ④：上限 150 で長谷川一人だった（三の丸で本人の近くの味方）。兵を十人まで出す（?k1249te2=0 で前）
      dress([{ type: 'busho', n: 1, o: { name: '長谷川守知', invuln: true, horse: true } }, { type: 'samurai', n: 4 }, { type: 'gun', n: 4 }, { type: 'ashigaru', n: 6 }], TANAKA));
    F.hasegawa.anchor = { x: 76, z: -52 };
    // 12/20 K1249 ④（kaito の写真 sawayama_1219：三の丸の尾根で味方 14,560 なのに画面に兵が一人もいない）：本人の手勢（二十一人）は段1 の大手門の前
    //   (120,0) で七十秒までに討ち尽くされ（描かずの数え 0〜70秒）、日暮れから後は本人の周りに自分の隊がいなかった。日暮れの止み（攻めの止み）に、
    //   本人の近くの小早川の名の無い組（後備え・二陣・野の備。六人は元の組に残す）から兵を回して手勢を十六人まで立て直す
    //   （兵はその場のまま組だけ替える＝飛びも湧きも無い。数は回すだけで増やさない）。?k1249te=0 で前
    if (K1249TE && F.mine && rt.player.u) this.refillMine(rt, 16, true);
  },

  // 12/20 K1249 ④ 手勢の立て直し（日暮れの十六人。12/23 からは三の丸の段で八人を割った時も十二人まで）。兵はその場のまま組だけ替える
  refillMine(rt, n, dusk) {
    const F = rt.flags, A = rt.army;
    {
      const g = F.mine, P = rt.player.u.pos;
      const able = (u) => u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.rearWound && !u.downed && !u.dying && !u.perch && !u.climb;
      let want = n - g.units.filter(able).length;
      if (want <= 0) return 0;
      const donors = [...new Set(A.units.filter((u) => u.alive && u.team === 0 && u.group).map((u) => u.group))]
        .filter((d) => d !== g && !d.isPlayerSquad && !d.routed && /^小早川の(後備え|二陣|備)/.test(d.name || ''))
        .sort((p, q) => Math.hypot(p.center().x - P.x, p.center().z - P.z) - Math.hypot(q.center().x - P.x, q.center().z - P.z));   // 本人に近い組から（兵はその場のまま組だけ替える。遠くから回すと大手門の外で百m 遅れた）
      for (const d of donors) {
        if (want <= 0) break;
        const pool = d.units.filter((u) => able(u) && !u.name && !u.invuln && u.type !== 'busho' && u !== d.leader && !u.mounted);
        const take = pool.slice(0, Math.min(want, Math.max(0, d.units.filter(able).length - 6)));
        for (const u of take) {
          d.units.splice(d.units.indexOf(u), 1);
          u.group = g; u.slot = g.units.length; g.units.push(u);
          u.target = null; u.atk = null; u.aiT = 0; u.moveTo = null;
        }
        for (let i = 0; i < d.units.length; i++) d.units[i].slot = i;
        d.initial = Math.max(0, (d.initial || 0) - take.length);
        want -= take.length; F._k1249n = (F._k1249n || 0) + take.length;
      }
      g.initial = Math.max(g.units.length, 1); g.routed = false; g.wavered = false; g.morale = Math.max(g.morale || 0, 80);
      if (dusk) { g.order = 'hold'; g.anchor = { x: P.x + 3, z: P.z + 3 }; }
      return n - want;
    }
  },

  // 味方の手は虎口を通って次の持ち場へ。壁越し・段違いの敵では行軍を止めない。
  hurry(rt) {
    const F = rt.flags, C = F.dp && F.dp.on && F.dp.cur;
    if (!C || !C.at || C.s.kind === 'rest') {
      // 段が替わっても門口の待ちと狭い隊列を残さない。
      for (const g of rt.army.groups) if (g._k07Mouth || g._k07W) {
        if (g._k07W) { g.width = g._k07W.w; g._k07W = null; }
        if (g._k07Mouth) { g._k07Mouth = null; if (g.count && !g.routed) g.order = 'attack'; }
      }
      // 12/23 23 UTC クラウド 佐和山の一時間の持ち主（22:35 の残り・act bot 759秒）：行軍の途中（_k07Go）で段が休み・続きの段（行き先の無い段）に替わると、
      //   長谷川守知の手（12人）が order 'move' のまま行き先無しで (-12,-12) に十数秒立った。行軍の印を外し、元の歩み・陣形へ戻して、
      //   休みの段はその場で控え、ほかは今の場所から寄せる（下の『着いた』時の戻しと同じ）。?k1223gr=0 で前
      if (K1223GR) for (const g of rt.army.groups) if (g._k07Go && g.team === 0) {
        g._k07Go = null; g.speed = g._k07Sp; g.fire = g._k07Fire;
        g.formation = g._k07Form; g.colW = g._k07Cols;
        if (!g.count || g.routed) continue;
        const c = g.center();
        g.order = C && C.s.kind === 'rest' ? 'hold' : 'attack'; g.seekRange = 12; g.dest = null;
        g.anchor = { x: c.x, z: c.z };
      }
      return;
    }
    if ((F.hurryT || 0) > rt.t) return;
    F.hurryT = rt.t + 1;
    // 12/23 K1249 ④ の続き（クラウド 佐和山の持ち主・描かずの足跡 _k07_k1249probe.mjs）：日暮れに立て直した手勢（20人）は道を 4.4 の歩みで進み、
    //   駆ける本人に三の丸の坂で四十〜七十六m 遅れた（106〜159秒・本人の三十m 内の味方 10〜17）。本人から十四m より遠い手勢の兵は追いつく駆け（共通の
    //   army_move の _catchRun。二十八m より遠ければ 6.8）で進む。数・行き先・強さは同じ。?k1249te=0 で前
    if (K1249TE && F.mine && rt.player.u && rt.player.u.alive) {
      const P = rt.player.u.pos;
      for (const u of F.mine.units) if (u.alive && !u.isPlayer) { const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z); u._catchRun = d > 28 ? 6.8 : d > 14 ? 6.0 : 0; }
    }
    // 12/23 K1249 ④ の四つ目（描かずの足跡 PHONE=1）：三の丸の東の門の前（196〜213秒）で手勢が討たれて十六→六人になり、本人の30m 内の味方 7〜12。
    //   日暮れの後、手勢の戦える兵が八人を割ったら十五秒ごとに十二人まで、本人に近い小早川の名の無い組から回す（数は回すだけ）。?k1249te3=0 で前
    if (K1249TE3 && F.dusk && !F.day18 && F.mine && rt.player.u && rt.player.u.alive && rt.t > (F._k1249rf || 0)) {
      F._k1249rf = rt.t + 15;
      const live = F.mine.units.filter((u) => u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.downed && !u.dying).length;
      if (live < 8) this.refillMine(rt, 12, false);
    }
    // 11/18 09:45 UTC クラウド持ち主：段4の二の丸の門が破れて十二秒の後も、後から着く名の無い攻めの組（七〜九人）が門の口（幅四・四歩）へ
    //   流れ込んで詰まり、本人が曲輪へ入れず討ち取り0〜1（act bot 足跡）。本人が門をくぐるまで（長くて四十秒）、手勢と先手のほかの寄せ手は
    //   門の外の中の段で左右に分かれて待つ。本人が入れば後から続く
    // 11/18 21:50 UTC クラウド持ち主：252秒 二の丸の下の段の門 (-8,-87) の前でも味方が口に縦に詰まり、本人が兵の中に埋もれた（写真 normal_8s_166s_252s_2110）
    //   → 同じ待ちを二の丸の下の段の門（ni3_n）にも掛ける
    const pu = rt.player.u, mk = F.dp.i === SHUT.ni3_n.stage ? 'ni3_n' : 'ni1_n', mo = SHUT[mk];
    // 12/05 15:10 UTC 佐和山の一時間の持ち主（K582・act bot --mobile 足跡 1448）：二の丸の門が破れて四十秒で待ちが解けると、中の段 (-8,-55) にいた本人の
    //   二・二歩内に味方が七〜十二人詰まり、本人は門の下で百十秒動けず段4 の討ち取り1（宇多の隊は味方が討った）。二の丸の門は本人がくぐるまで七十秒待たせる
    const mouth = F.dp.i === mo.stage && F.gateOpen[mk] && pu && pu.alive && pu.pos.z < mo.at[1] + 1.5 &&
      rt.t - (F.gateOpenT?.[mk] ?? rt.t) < (mk === 'ni1_n' ? 70 : 40);
    for (const g of rt.army.groups) {
      // 12/05 15:25 UTC 佐和山の一時間の持ち主（act bot 足跡 1457）：二の丸の門の口 (-8,-44) で本人が手勢・先手と一緒に詰まり九十秒（二・二歩内に四〜九人）。
      //   二の丸の門では先手（脇坂）も本人がくぐるまで待たせる（手勢は本人に付いて行く）
      if (g.team !== 0 || !g.count || g.routed || g === F.mine || (g === F.saki && mk !== 'ni1_n') || g === pu?.group) { if (g) { g._k07Mouth = null; if (g._k07W) { g.width = g._k07W.w; g._k07W = null; } } continue; }
      if (!mouth) {
        if (g._k07Mouth) { g._k07Mouth = null; g.order = 'attack'; g.anchor = { x: C.at.x, z: C.at.z }; }
        if (g._k07W) { g.width = g._k07W.w; g._k07W = null; }
        continue;
      }
      const c = g.center();
      // 11/19 00:50 UTC クラウド持ち主：門が破れた時に本人が中の段の口 (-8,-62〜-66) にいると、門の十六歩の外で本人のすぐ後ろの組（長谷川の手・
      //   名の無い攻めの組）が待たずに同じ口へ押し寄せ、本人が二十秒余り一歩ずつしか進めなかった（act bot 足跡 寄3〜5）。本人の六歩内の組も待たせる
      const nearMe = Math.hypot(c.x - pu.pos.x, c.z - pu.pos.z) < 6;
      if (!g._k07Mouth && !nearMe && (Math.hypot(c.x - mo.at[0], c.z - mo.at[1]) > 16 || c.z > mo.at[1] + 1)) continue;
      // 11/18 16:00 UTC クラウド持ち主：待つ所が門の九歩手前（-8±5,-52）＝本人が門へ登る細い尾根の道の上で、本人がその組の中に
      //   四十秒余り挟まって門をくぐれず討ち取り0（act bot 足跡 -51〜-54）。待つ所を道の脇の十六歩手前（-8±7,-59）へ下げる
      // 11/18 18:05 UTC クラウド cloud-k07：(-8±7,-59) も尾根の道の上で、本人が -60〜-65 で待つ組に挟まれ六十秒門へ寄れず段4の討ち取り0（act bot 足跡 POSLOG）。
      //   本人より門に近い組は先に門をくぐらせ（待たせない）、本人より後ろの組だけを本人の七歩後ろで待たせる
      // 同じ足跡：本人より前でも、まだ中の段の内（-50 より南）にいる組は門の一筋を塞ぐ。先へ通さず中の段の脇で待たせる
      const midYard = mk === 'ni1_n' && c.z < -50 && c.z > -62;
      if (c.z > pu.pos.z + 2 && !midYard) { if (g._k07Mouth) { g._k07Mouth = null; g.order = 'attack'; g.anchor = { x: C.at.x, z: C.at.z }; } if (g._k07W) { g.width = g._k07W.w; g._k07W = null; } continue; }
      g._k07Mouth = g._k07Mouth || (c.x < mo.at[0] ? -7 : 7);
      let wz = Math.min(mo.at[1] - 16, pu.pos.z - 7);
      // 11/19 03:25 UTC クラウド持ち主：中の段へ先に上がった名の無い組（-15,-59）が、本人が口の下 (-8,-63〜-69) に来ると待つ所を -78 へ替えられ、
      //   幅五歩の口を本人と逆向きに下って百二十秒詰まらせた（act bot 足跡）。もう中の段にいる組は口へ戻さず、中の段の脇 (-56) で待つ
      if (mk === 'ni1_n' && c.z > -61) wz = -56;
      else if (mk === 'ni1_n' && wz < -61 && wz > -74) wz = -78;   // 中の段と下の段の間の細い尾根では待たせず、下の段の内の広い所で
      // 12/05 16:50 UTC 佐和山の一時間の持ち主（K582・16:28 の残り）：待つ組が横に広がって（幅五〜八人）門の下の細道 (-8,-44〜-50) と中の段の一筋を
      //   塞ぎ、本人が曲輪へ入るまで百五十秒。待つ間は二人の幅の縦の列にして塀の際に細く並ばせる（待ちが解ければ元の幅へ）
      if (mk === 'ni1_n') { if (!g._k07W) g._k07W = { w: g.width }; g.width = 2; }
      g.order = 'hold'; g.anchor = { x: mo.at[0] + g._k07Mouth, z: wz }; g.dest = null;
    }
    // 大手を抜いた鉄砲衆も尾根の道で次の曲輪へ送る。攻めの下知だけでは
    // 段違いの敵を遠くから狙い続け、二の丸の下で止まっていた。
    for (const g of rt.army.groups) {
      const reinforcement = g.team === 0 && g.isReserve && !g.stay;
      if (g !== F.mine && g !== F.saki && g !== F.hasegawa &&
        !(g === F.tabaGun && F.dp.i >= 2 && F.gateOpen.ote) && !reinforcement) continue;
      if (!g || !g.count || g.routed || g._k07Mouth) continue;
      const guns = g === F.tabaGun;
      if (guns) g.width = 4;
      // 倒れた兵を待って要を後ろへ戻し続けない。行軍できる兵だけで足並みを測る。
      const c = g._k07Center || (g._k07Center = { x: 0, z: 0 });
      let n = 0; c.x = 0; c.z = 0;
      for (const u of g.units) {
        if (!u.alive || u.downed || u.dying || u.woundOut || u.rearWound || u.evacuatedWound || u.gone || u.fleeing) continue;
        c.x += u.pos.x; c.z += u.pos.z; n++;
      }
      if (!n) continue;
      c.x /= n; c.z /= n;
      const d = Math.hypot(c.x - C.at.x, c.z - C.at.z);
      const from = g._k07Probe || (g._k07Probe = { x: 0, y: 0, z: 0 });
      from.x = c.x; from.z = c.z; from.y = rt.world.heightAt(c.x, c.z);
      const to = g._k07Target || (g._k07Target = { x: 0, y: 0, z: 0 });
      to.x = C.at.x; to.z = C.at.z; to.y = rt.world.heightAt(to.x, to.z);
      const arrived = d < 8 && Math.abs(from.y - to.y) < 3 && !rt.army.wallBetween(from, g.team, to, false);
      // 倒れた者や負傷離脱中の者は行軍を止める相手に数えない。
      const foe = rt.army.units.some((o) => o.alive && o.team === 1 && !o.isStruct && !o.fleeing && !o.noTarget && !o.invuln && !o.perch &&
        !o.downed && !o.dying && !o.woundOut && !o.gone &&
        (o.pos.x - c.x) ** 2 + (o.pos.z - c.z) ** 2 < (guns ? 900 : 36) && Math.abs(o.pos.y - from.y) < 3 && !rt.army.wallBetween(from, g.team, o.pos, false));
      // 12/27 02:40 UTC クラウド 佐和山の一時間の持ち主（K781・act bot 0123 の足跡：段2 で本人が三の丸の内 (13,-100) に入ると、手勢・脇坂の先手・長谷川の手は
      //   東の門の外で打って出た守りと斬り合ったまま要が門の外に残り、本人の近くの味方は三人・敵二十六に八秒で囲まれた＝大軍対大軍が崩れる）。
      //   段2 で本人が三の丸の内にいて、斬り合い中の味方の組が門の東の外（十二m より遠く）なら、要を門の内 (12,-106) へ置き、斬りながら門をくぐらせる（敵の数と強さは同じ）
      if (K1227SI && foe && !guns && F.dp.i === 3 && pu && (g === F.mine || g === F.saki || g === F.hasegawa) &&
        pu.pos.x > -12 && pu.pos.x < 18 && pu.pos.z > -118 && pu.pos.z < -96 && c.x > 17 && c.z > -122 && c.z < -88 &&
        Math.hypot(c.x - pu.pos.x, c.z - pu.pos.z) > 12) {
        g.order = 'attack'; g.seekRange = Math.max(g.seekRange || 0, 14); g.anchor.x = 12; g.anchor.z = -106; g.dest = null;
      }
      if (g._k07Go && g._k07Go !== C.at) {
        g._k07Go = null; g.speed = g._k07Sp; g.fire = g._k07Fire;
        g.formation = g._k07Form; g.colW = g._k07Cols;
      }
      // 閉じた門の前では縦隊のまま門の一点へ詰めず、門の前に横に並んで破るのを待つ
      //   （11/18 クラウドせ act bot：手勢13人が二の丸の下の段の門の前 (-8,-88) に二度重なった）。
      let ram = null;
      if (!guns) for (const [id, s] of Object.entries(SHUT)) {
        if (s.at && s.stage === F.dp.i && !F.gateOpen[id] && Math.hypot(c.x - s.at[0], c.z - s.at[1]) < 10) ram = s;
      }
      if (ram) {
        if (g._k07Go) {
          g._k07Go = null; g.speed = g._k07Sp; g.fire = g._k07Fire;
          g.formation = g._k07Form; g.colW = g._k07Cols;
        }
        if (!g._k07Ram) g._k07Ram = [g.formation, g.width];
        g.formation = 'line'; g.width = 6; g.order = 'hold'; g.seekRange = 8;
        // 11/18 クラウド持ち主：手勢・脇坂の先手・長谷川の手が同じ門の一点を要にして一つに重なった（541秒・668秒）。
        //   隊ごとに門から外へ一歩半ずつ下げ、門前に横陣が重なりあって並ぶ形にする（四歩ずつ下げると門前の本人が一人になり、
        //   二の丸の下の段の門で宇多の足軽に討たれた・act 336秒）
        const fx = C.at.x - ram.at[0], fz = C.at.z - ram.at[1], fl = Math.hypot(fx, fz) || 1;
        const back = 1.5 * (g === F.mine ? 0 : g === F.saki ? 1 : g === F.hasegawa ? 2 : 1.5);
        g.anchor = { x: ram.at[0] - fx / fl * back, z: ram.at[1] - fz / fl * back };
        g.facing = Math.atan2(fx, fz);
        continue;
      }
      if (g._k07Ram) { [g.formation, g.width] = g._k07Ram; g._k07Ram = null; }
      if (!arrived && !foe) {
        // 11/22 11:55 UTC クラウド sawayama 持ち主（K582・act bot 携帯の見なし 足跡に隊の要と兵）：脇坂の先手（二十一人）が侍屋敷の谷戸と尾根の登り
        //   (80〜108,-14〜-42) で要の引き戻し（遅れの補い）と縦隊の詰まりで四百秒余り行き来し、段5 の本丸の坂でも尾根の下 (45,-84) に残って
        //   本人が一人で旗本に囲まれ討たれた（三本に二本）。本人から五十m より遠く、二十秒 大手の道を一点も進めない手は、本人の見えない所だけで
        //   道の次の二つ先の点へ兵を送る（着く先も本人から三十m より遠い時だけ。数・勝ち負けは変わらない）
        if (pu && (g === F.saki || g === F.mine || g === F.hasegawa)) {
          routeAt(c.x, c.z, RA);
          const pr = g._k07Adv || (g._k07Adv = { s: RA.s, t: rt.t });
          const lag50 = K1249TE && g === F.mine && Math.hypot(c.x - pu.pos.x, c.z - pu.pos.z) > (K1249TE2 ? 36 : 50);   // 12/23：手勢は三十六m（夜の三の丸の入りで本人の後ろ五十〜七十m）
          if (RA.s > pr.s + 0.5 && !lag50 || C.at !== pr.at) { pr.s = RA.s; pr.t = rt.t; pr.at = C.at; }
          // 12/20 K1249 ④：手勢は本人の隊。本人から五十m より遠く遅れたら、進んでいても六秒ごとに道の先へ送る（本人の見えない所だけ・送り方は下の通り）。?k1249te=0 で前
          else if ((rt.t - pr.t > (lag50 ? (K1249TE2 ? 3 : 6) : 20)) && Math.hypot(c.x - pu.pos.x, c.z - pu.pos.z) > (lag50 ? 36 : 50)) {
            routeAt(C.at.x, C.at.z, RB);
            const i = Math.min(Math.floor(RA.s) + 2, Math.floor(RB.s), ROUTE.length - 1);
            const [tx, tz] = ROUTE[i], [qx, qz] = ROUTE[i - 1], ql = Math.hypot(qx - tx, qz - tz) || 1, bx = (qx - tx) / ql, bz = (qz - tz) / ql;
            if (i > RA.s && Math.hypot(tx - pu.pos.x, tz - pu.pos.z) > 30) {
              let k = 0;
              // 道の上に二列の縦隊で、来た向き（一つ手前の点の側）へ並べる
              for (const u of g.units) {
                // 11/22 14:25 UTC クラウド sawayama 持ち主（act bot ★『兵が一息で飛んだ』手勢・脇坂の先手 (82,-40)→(89,-26)）：柵をよじ登る途中の兵を移すと、
                //   よじ登り（siege_ladder.js updateWallClimbs）が元の柵の上へ引き戻していた。よじ登り・塀の上の兵は移さない
                if (!u.alive || u.downed || u.dying || u.fleeing || u.gone || u.woundOut || u.climb || u.perch || Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) < (lag50 && K1249TE2 ? 34 : 45)) continue;
                const row = Math.min(Math.floor(k / 2) * 1.4, ql * 0.8), side = ((k % 2) - 0.5) * 1.6; k++;
                const x = tx + bx * row - bz * side, z = tz + bz * row + bx * side;
                u.pos.set(x, rt.world.heightAt(x, z), z); if (u.vel) u.vel.x = u.vel.z = 0; if (u.mesh) u.mesh.position.copy(u.pos);
                // 11/22 12:55 UTC：見えない所で意図して移した一度なので飛びと数えない（act bot ★★ 兵が一息で飛んだ 49回 (112,-7)→(114,0) の元）
                u.warpedOnce = true; u.target = null; u.moveTo = null; u._farWant = null;
              }
              if (k) { g.anchor.x = tx; g.anchor.z = tz; }
            }
            pr.s = RA.s; pr.t = rt.t;
          }
        }
        if (!g._k07Go) {
          g._k07Go = C.at; g._k07Sp = g.speed; g._k07Fire = g.fire;
          g._k07Form = g.formation; g._k07Cols = g.colW;
          g.anchor = { x: c.x, z: c.z };
        }
        // 横陣の全員を一つの整列点へ寄せず、虎口を通れる二列で進む。
        g.formation = 'column'; g.colW = 2;
        g.speed = Math.max(g._k07Sp || 0, 4.4); g.order = 'move';
        // 新手を放した時の追撃相手を残すと、移動の下知より古い敵を優先してしまう。
        g.focus = null;
        // 混成の手勢の鉄砲も、撃てる段へ着くまで銃を下げる。
        // 鉄砲隊だけを止めると、混成隊の射手が遠い敵を狙って道に残る。
        g.fire = false;
        // 虎口で縦に伸びた隊の中心は、整列済みでも要より六歩以上後ろになる。
        // 要との距離で戻すと二の丸の下で進めない。各兵の持ち場からの遅れだけを補う。
        const home = g._k07Slot || (g._k07Slot = { x: 0, z: 0 });
        let hx = 0, hz = 0;
        for (const u of g.units) {
          if (!u.alive || u.downed || u.dying || u.woundOut || u.rearWound || u.evacuatedWound || u.gone || u.fleeing) continue;
          g.slotPos(u.slot, g.initial, home); hx += home.x; hz += home.z;
        }
        const lagX = c.x - hx / n, lagZ = c.z - hz / n;
        if (Math.hypot(lagX, lagZ) > 6) { g.anchor.x += lagX; g.anchor.z += lagZ; }
        // 共通の新手の解放や号令でdestが消えても、行軍の印は残る。
        // 一度作った行き先を使い回し、毎秒の進軍で空の参照を渡さない。
        const dest = g._k07Dest || (g._k07Dest = { x: 0, z: 0 });
        wayNext(g.anchor, C.at, dest);
        g.dest = dest;
        // 12/23 K1249 ④：本人から二十五m より遅れた手勢は、共通の足並み（marchPace の徒 3.6 まで・遅れたら待つ）を待たず、毎秒 要を道の先へ八m 出し、
        //   遅れた兵は上の _catchRun（6.0〜6.8）で駆けて付く（駆ける本人に三の丸の坂で五十〜七十m 遅れた）。?k1249te=0 で前
        if (K1249TE && g === F.mine && pu && Math.hypot(c.x - pu.pos.x, c.z - pu.pos.z) > 25) {
          const ax = dest.x - g.anchor.x, az = dest.z - g.anchor.z, al = Math.hypot(ax, az);
          if (al > 0.5) { const s = Math.min(8, al); g.anchor.x += ax / al * s; g.anchor.z += az / al * s; wayNext(g.anchor, C.at, dest); }
        }
        // 12/23 K1249 ④ の三つ目（クラウド 佐和山の持ち主・描かずの足跡 PHONE=1 _k07_k1249probe.mjs）：携帯の上限の経路では三の丸の坂（116〜133秒）で
        //   手勢が本人の二十三〜三十四m 後ろに残り、本人の三十m 内の味方 5〜8（要が毎秒八m しか出ず、兵は要の持ち場へ駆けるだけ）。
        //   本人が道の上にいて、手勢の中心より道の先へ十六m より離れたら、要を本人の五m 後ろの道の上へ置く（兵は _catchRun で駆けて付く。飛びは無い）
        //   長谷川の手（本人の前を行く味方）は本人の六m 前の道の上へ
        if (K1249TE3 && (g === F.mine || g === F.hasegawa) && pu && Math.hypot(c.x - pu.pos.x, c.z - pu.pos.z) > 16) {
          const gs = routeAt(c.x, c.z, RA).s, pp = routeAt(pu.pos.x, pu.pos.z, RB), fw = g === F.hasegawa;
          if (pp.d < 6 && pp.s > gs + 0.3) {
            const i = Math.max(0, Math.min(ROUTE.length - 2, Math.floor(pp.s) + (fw ? 1 : 0))), [qx, qz] = ROUTE[i];
            const bx = qx - pp.x, bz = qz - pp.z, bl = Math.hypot(bx, bz), k = bl > 0.5 ? Math.min(fw ? 6 : 5, bl) / bl : 0;
            g.anchor.x = pp.x + bx * k; g.anchor.z = pp.z + bz * k; wayNext(g.anchor, C.at, dest);
          }
        }
      } else if (g._k07Go) {
        g._k07Go = null; g.speed = g._k07Sp; g.fire = g._k07Fire;
        g.formation = g._k07Form; g.colW = g._k07Cols;
        g.order = C.s.kind === 'move' ? 'hold' : 'attack'; g.seekRange = 12;
        // 接敵で止まる時は今の場所から戦う。曲輪の中心へ要を飛ばさない。
        g.anchor.x = c.x; g.anchor.z = c.z;
      }
      // 12/27 K781 クラウド 佐和山の持ち主（act bot 0123 段2 で倒れた：本人が三の丸の内 (13,-100) で味方三人・敵二十六人に囲まれ八秒で命73→19。
      //   手勢・先手・長谷川の手は東の門の外で接敵して止まったまま＝曲輪の内は本人一人）。段2 で本人が三の丸の塀の内にいて、隊が塀の外の門の四十m 内に
      //   止まっていれば、門の前 (22,-106) を経て本人の三m 東の曲輪の内へ要を置き、一緒に戦わせる（上の 02:40 の K1227SI は斬り合い中の組だけ。こちらは接敵せず止まった組も。敵の数・強さは変えない K1497。?k1227k07si2=0 で前）
      if (K1227SI2 && F.dp.i === 3 && pu && (g === F.mine || g === F.saki || g === F.hasegawa) && pu.pos.x > -12 && pu.pos.x < 18 && pu.pos.z > -118 && pu.pos.z < -96 &&
        !(c.x > -12 && c.x < 17 && c.z > -118 && c.z < -96) && Math.hypot(c.x - 18, c.z + 106) < 40) {
        g.order = 'attack'; g.seekRange = Math.max(g.seekRange || 0, 12); F._k1227si = (F._k1227si || 0) + 1;
        if (c.x > 20 && Math.abs(c.z + 106) > 2.5) { g.anchor.x = 22; g.anchor.z = -106; }
        else { g.anchor.x = Math.max(-9, Math.min(14, pu.pos.x + 3)); g.anchor.z = Math.max(-115, Math.min(-99, pu.pos.z)); }
      }
      if (guns && (arrived || foe)) {
        g.fire = true; g.order = 'hold';
        // 11/19 00:50 UTC クラウド持ち主：段4で小早川の鉄砲衆が中の段の口と道の上 (-8,-48〜-66) で構えて動かず、本人と手勢の通り道を塞いだ（act bot 足跡）。
        //   尾根道の上で構える時は道の脇の中の段 (-8±6,-60〜-52) へ寄って撃つ
        if (F.dp.i === 6 && Math.abs(c.x + 8) < 4 && c.z > -67 && c.z < -45) {
          g.anchor = { x: -8 + (c.x < -8 ? -6 : 6), z: Math.max(-58, Math.min(-52, c.z)) };
        }
      }
    }
  },

  // 落とした曲輪の櫓の上の射手は、寄せ手の鉄砲に撃たれて一人ずつ倒れる（下から斬れない射手が残り、味方の隊がその下に詰まっていた）
  clearPerch(rt, test) {
    const F = rt.flags, army = rt.army;
    let k = 0;
    for (const u of army.units) if (u.alive && u.team === 1 && u.perch && test(u.pos)) {
      rt.after(1 + k++ * 0.8, () => {
        // 終了・再開の後に、前の櫓の射手を今の軍勢の討死として数えない。
        if (rt.over || rt.flags !== F || rt.army !== army || F.ending || !u.alive || u.gone) return;
        u.hp = 0; army.kill(u, null);
      });
    }
  },

  // 門を開ける（破る・内から開ける）。開いた門は当たりを抜く
  openGate(rt, id) {
    const F = rt.flags;
    if (F.gateOpen[id]) return;
    F.gateOpen[id] = true;
    (F.gateOpenT ||= {})[id] = rt.t;
    const g = F.C.gateObjs && F.C.gateObjs[id];
    if (g) for (const d of [g, g.outer, g.inner]) if (d && d.struct) { d.open && d.open(); Object.assign(d.struct, { solidR: 0, passable: true, opened: true, noTarget: true, fireProof: true }); }
  },

  // 寄せ手が門前に四人以上で十秒詰めれば掛矢で破る。詰められなくても段の初めから wait 秒で破れる（二の5）
  gates(rt, dt) {
    const F = rt.flags, D = F.dp;
    if (!D || !D.on) return;
    for (const [id, s] of Object.entries(SHUT)) {
      if (F.gateOpen[id]) continue;
      if (D.i > s.stage) { this.openGate(rt, id); continue; }
      if (D.i < s.stage || !s.at) continue;
      F.gateT0[id] ??= rt.t;
      // 門が破れるまで、段の守りは門の内に構えて待つ（閉じた門の扉越しに槍で突き出て、門前の主人公が十秒ほどで討たれていた）
      const hold = s.stage >= 5 && D.cur && D.cur.groups;
      if (hold) for (const g of D.cur.groups) {
        g._k07Gate ??= { aggro: g.aggro, seek: g.seekRange };
        g.order = 'hold'; g.aggro = 3; g.seekRange = 3;
      }
      let n = 0;
      const gateY = rt.world.heightAt(s.at[0], s.at[1]);
      // 別の段の兵や、倒れた兵・退く兵は掛矢を打てない。門前で戦える寄せ手だけを数える。
      for (const u of rt.army.units) if (u.alive && u.team === 0 && !u.isStruct && !u.fleeing && !u.downed && !u.dying && !u.woundOut && !u.gone &&
        Math.abs(u.pos.y - gateY) < 3 && (u.pos.x - s.at[0]) ** 2 + (u.pos.z - s.at[1]) ** 2 < 100) n++;
      if (n >= 4) F.ramT[id] = (F.ramT[id] || 0) + dt;
      else F.ramT[id] = 0;   // 四人が門前を離れたら詰め直す。離れた前後の時間を足して破らない。
      if ((F.ramT[id] || 0) > 10 || rt.t - F.gateT0[id] > s.wait) {
        this.openGate(rt, id);
        // 破れた後、守りは曲輪の中の持ち場で迎え、門の口へ一度にどっと出ない（門前の主人公が十数本の槍に一度に囲まれて討たれた。助けなしの流し）。
        //   八秒は持ち場の近くだけを突き、その間に寄せ手の隊が門をくぐる
        if (hold) for (const g of D.cur.groups) if (g._k07Gate) {
          const o = g._k07Gate; g._k07Gate = null;
          g.order = 'attack'; g.aggro = o.aggro; g.anchor = { x: D.cur.at.x, z: D.cur.at.z }; g.seekRange = 9;
          rt.after(8, () => { if (g.count) g.seekRange = o.seek; });
        }
        // 破れた後も三つの隊を曲輪の同じ一点へ寄せない（脇坂の先手が手勢に重なった）。左右へ五歩ずつ散らす
        if (hold) [F.mine, F.saki, F.hasegawa].forEach((g, j) => {
          if (!g || !g.count || g.routed) return;
          const dx = D.cur.at.x - s.at[0], dz = D.cur.at.z - s.at[1], dl = Math.hypot(dx, dz) || 1, side = [0, 5, -5][j];
          g.order = 'attack'; g.anchor = { x: D.cur.at.x - dz / dl * side, z: D.cur.at.z + dx / dl * side }; g.seekRange = Math.max(g.seekRange || 0, 30);
        });
        // 11/18 09:10 UTC クラウド持ち主：段4の二の丸の門（幅四・四歩）が破れると、寄せ手の全部が一つの口へ流れ込み、口の七歩内に味方二十〜三十人、
        //   本人の二歩内に九〜十二人詰まって本人が曲輪に入れず、宇多の段の百秒余り討ち取り0（act bot 足跡）。手勢と先手だけを先に通し、
        //   ほかの寄せ手は門の外の中の段で十二秒待たせる
        if (hold && s.stage === 6) for (const g of rt.army.groups) {
          if (g.team !== 0 || !g.count || g === F.mine || g === F.saki || g === rt.player.u?.group || g.routed) continue;
          const c = g.center(); if (Math.hypot(c.x - s.at[0], c.z - s.at[1]) > 20) continue;
          g.order = 'hold'; g.anchor = { x: s.at[0], z: s.at[1] - 10 };
          rt.after(12, () => { if (g.count && !g.routed && D.cur) { const a = D.cur.at || { x: s.at[0], z: s.at[1] }; g.order = 'attack'; g.anchor = { x: a.x, z: a.z }; } });   // 12/24 03:30 act bot 0320 で落ちた：十二秒後の段が的の無い段（休み・移る）だと D.cur.at が無い→門の的へ
        }
        sfx('gateBreakWood', 0.8);
        rt.say(s.say[0], s.say[1], 3);
      }
    }
  },

  // 十八日の夜明け
  // 11/18 ⑥ 写真：夜の三の丸の尾根で、白く寄せた細い草の株が自ら光り（grassLift）、暗い斜面に骨のように浮いた。
  //   夜の間だけ草の株の色を落として光りを消し、夜明けに戻す（材質は共用。次の戦の初めに timeslipField が数値を入れ直す）
  nightGrass(rt, on) {
    rt.scene.traverse((o) => {
      const m = o.isInstancedMesh && o.material;
      if (!m || !m.customProgramCacheKey || m.customProgramCacheKey() !== 'tsGrassBlade4') return;
      const d = m.userData.k07Day || (m.userData.k07Day = { c: m.color.getHex(), e: m.emissive.getHex() });
      if (on) { m.color.setHex(d.c).multiplyScalar(0.5); m.emissive.setHex(0); }
      else { m.color.setHex(d.c); m.emissive.setHex(d.e); delete m.userData.k07Day; }
    });
  },

  dawn(rt) {
    const F = rt.flags;
    if (F.day18) return;
    F.day18 = true; F.dusk = false; F.night = false;
    rt.world.setTime('morning');
    this.nightGrass(rt, false);
    // 11/18 クラウド k365-cloud-27（zensen_1118 ③塊と幟 ✕）：二の丸の段を攻める間、本人の回りの味方が十数人しかいなかった
    //   （200〜330秒の流しで本人の40m内の味方 11〜15人、味方の全部は約280人＝小早川の二陣・後備えが大手の外の田に残っていた）。
    //   夜のうちに三の丸へ上がった体で、小早川の二陣を三の丸の内に並べ、二の丸の段を見上げて待たせる（本物の兵・上限の内。新しく作らない）
    const ni = { x: NI3.x, z: NI3.z };
    const san = PLAN.kuruwa.find((k) => k.id === 'san');
    // 11/17 クラウド持ち主：並べた列が三の丸の東の口 (18,-106) から北の口 (-8,-96) への道を塞ぎ、本人が東の口 (20,-104) で詰まって
    //   二の丸の下の段へ入れず、日暮れの負けになった（act bot 1065秒・段3/5）。列は曲輪の南の奥（z -117〜-110）に詰め、道から四歩離す。
    //   夜の間に上がった体なので、一度だけの移しは飛びと数えない（warpedOnce）
    const inSan = (x, z) => x > -11 && x < 12 && z > -118 && z <= -110;
    let k = 0;
    for (const g of rt.army.groups || []) {
      if (!g || g.team !== 0 || !/^小早川の二陣/.test(g.name || '')) continue;
      const live = (g.units || []).filter((u) => u.alive && !u.gone);
      if (!live.length || !san) continue;
      let sx = 0, sz = 0, n = 0;
      for (const u of live) {
        const x = -10 + (k % 13) * 1.65, z = -117 + Math.floor(k / 13) * 1.6;
        if (!inSan(x, z)) break;
        k++; n++; sx += x; sz += z;
        u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt ? rt.world.heightAt(x, z) : u.pos.y;
        u.target = null; u.moveTo = null; u.aiT = 0; u.warpedOnce = true;
        if (u.mesh) u.mesh.position.copy(u.pos);
      }
      if (!n) continue;
      const ax = sx / n, az = sz / n;
      g.anchor = { x: ax, z: az }; g.order = 'hold'; g.facing = Math.atan2(ni.x - ax, ni.z - az); g.seekRange = 10; g.aggro = 6;
    }
  },

  // 南の尾根：太鼓丸（篝尾口）は山田上野之助・隼人の父子が守った（『佐和山落城記』）。関ヶ原で寝返った小川祐忠（朽木・赤座と共に加わった）の手が太鼓丸へ取り付く。見せかけでなく本物の兵どうしが斬り合う（谷戸の向こうに見える）
  south(rt) {
    const F = rt.flags;
    if (F.south) return;
    F.south = allyGroup(rt, { faction: 'oda', name: '小川祐忠の手', anchor: { x: 96, z: 44 }, facing: -Math.PI / 2, width: 10, aggro: 12, noRout: true, order: 'attack', seekRange: 70, fixed: true, queue: SW_Q },
      dress([{ type: 'busho', n: 1, o: { name: '小川祐忠', invuln: true, horse: true } }, { type: 'samurai', n: 4 }, { type: 'ashigaru', n: 18 }, { type: 'gun', n: 4 }], TANAKA));
    F.south.anchor = { x: TAIKO.x + 22, z: TAIKO.z };
    F.southFoe = enemyGroup(rt, { fixed: true, faction: 'ishida', name: '山田上野之助の手', anchor: { x: TAIKO.x + 18, z: TAIKO.z + 4 }, facing: Math.PI / 2, order: 'hold', aggro: 12, width: 10, morale: 95, queue: SW_Q },
      dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10 }, { type: 'gun', n: 3 }], ISHIDA));
    F.southFoe.dmgMult = 0.3; F.south.dmgMult = 0.35;
  },

  // 本丸の段の終わり：天守に火が回る（『石田軍記』『卜斎記』の炎上の説・落城）
  burn(rt) {
    const F = rt.flags;
    if (F.burned) return;
    F.burned = true;
    // 旗本が尽き、一族は天守へ入る（床几の三人は火と煙が上がってから下げる）。天守の層に火が回る
    const army = rt.army, family = F.tsugu;
    rt.after(3.5, () => {
      if (rt.over || rt.flags !== F || rt.army !== army || !F.burned || F.tsugu !== family) return;
      // 12/25 22:10 UTC（一番の禁止）：天守へ入る一族は画面の外の者から下げ、映っている者は一秒ごとに見直す（?k1225k07vw=0 で前）
      const inTower = (n) => {
        if (rt.over || rt.flags !== F || rt.army !== army || F.tsugu !== family) return;
        let left = 0;
        for (const u of (family?.units || []).slice()) if (u.alive) { if (k07Hid(u)) army.despawn(u); else left++; }
        if (left && n < 240) rt.after(1, () => inTower(n + 1), true);
      };
      inTower(0);
    });
    const T = { x: HON.x - 4, z: HON.z + 2 };
    // 炎は天守の壁の外の面と屋根の上に出す（真ん中に置くと壁の内に隠れて、外から火が見えなかった）。黒煙の柱を頂から
    const W = rt.world;
    if (W.addFire) {
      for (const [dx, dz, h, s] of [[6.2, 0, 5, 3.2], [0, -5.6, 9, 3], [-6.2, 1, 12.5, 2.8], [3, 5.6, 15.5, 2.6], [0, 0, 20.5, 3.4]]) W.addFire(T.x + dx, T.z + dz, { size: s, h, blackSmoke: true });
      for (const [x, z, s] of [[HON.x + 6, HON.z - 8, 2], [NI1.x, NI1.z, 1.6], [SAN.x, SAN.z, 1.6]]) W.addFire(x, z, { size: s, h: 2 });
    }
    if (W.addSmokeColumn) W.addSmokeColumn(T.x, W.heightAt(T.x, T.z) + 24, T.z, { size: 4, black: true });
    // 12/25 23:30 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 2313 の足跡：本丸が落ちた後も本丸の櫓門の上の射手二人（櫓門の守り）と隅櫓の守りが
    //   落城の後の続きの段の終いまで残り、本人は本丸の門の内 (-8,-17) で射手の真下に百三十五秒立った＝落ちた本丸に城方の射手が居続け、続きの段『湖岸の残兵』は本人抜きで済んだ）：
    //   大手・三の丸と同じく、本丸の櫓の射手も天守に火が回った時に寄せ手の鉄砲に撃たれて一人ずつ倒れる（消さずに討死。?k1225k07hp=0 で前）
    if (K1225HP) this.clearPerch(rt, (p) => p.z > -27 && Math.abs(p.x - HON.x) < 26);
  },

  win(rt) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    this.burn(rt);
    rt.setPhase('end');
    sfx('horagai', 0.9);
    rt.player.u.invuln = true;
    // 締め（十九秒）：視点は主人公に任せ、落城の字と台詞を見せてから結果へ。
    //   共通の「合戦に勝利」の札は finish で出て、落城の字の上に重なって隠していたので、finish は字と台詞の後に呼ぶ
    // 再開前の落城が、新しい戦の台詞・戦功・結果を上書きしない。
    const ending = F.endReservation = {}, player = rt.player.u;
    const current = () => !rt.over && rt.flags === F && F.ending && F.endReservation === ending &&
      rt.player.u === player && player.alive && !player.downed && !player.dying;
    const say = (t, f) => rt.after(t, () => { if (current()) f(); });
    say(0.3, () => { if (!F.touun) { F.touun = true; rt.say('土田東雲斎', '蔵の金銀を撒け。殿の御最期の時を稼ぐのじゃ', 3.4); } });
    say(3.9, () => rt.say(nm(rt), '天守に火が！　正継殿・正澄殿・朝成殿は、天守で腹を召されたと', 3.8));
    say(4.2, () => rt.banner('佐和山城、落城', '慶長五年九月十八日　天守に火が回る'));
    say(8.2, () => rt.say('小早川秀秋', '……治部は城に戻れなんだ。主のおらぬ城を、我らは落としたのよ', 4));
    say(12.4, () => rt.banner('正継・正澄・朝成、天守に果つ', '二日の戦で佐和山城は落ちた'));
    // 11/19 クラウド29（司令塔の決め：城攻めの終わりの絵）：落城の後、味方の組が旗の下に集まり三度の勝鬨（army.celebrate＝本物の兵・字は出さない）（天守の自害の知らせの後に）
    say(14, () => rt.army.celebrate(rt.player.u.team));
    // 確かめの紙 Y6 の伝えを、秀秋の言葉の後、結果へ移る前に届ける。
    say(12.4, () => rt.say('小早川の侍', '女たちは、本丸の下の谷へ身を投げたと……', 2.8));
    // K306 の続き（11/18 クラウド k365-cloud-42）：乗り込んだ者は、城の中が荒壁のままで飾りも無いのに驚いた（『常山紀談』）
    say(15.4, () => rt.say('小早川の足軽', '城の中は荒壁ばかり、座敷に飾りの一つも無い。治部は己には何も貯めなんだのか', 3.2));
    // 11/8：寄せ手の大軍が城へ押し出す。「三成はおらぬ・逃げたか」は共通の落城の流れ（castle_fall_data.js）が finish の後に出す
    say(9, () => hoi.advance(rt));
    // 主の任務の済みも締めの直前に（共通の goalsDoneTick は主の任務が済んで二秒半で勝ちに締め、締めの十五秒を切っていた）
    say(18.7, () => {
      rt.objDone('main');
      rt.award((t) => { t.main = true; t.special = { label: '佐和山城を落とした', pts: 40 }; }, '佐和山城が落ちた');
      rt.finish({ scriptedEnd: true }, 4);
    });
  },
  lose(rt) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    rt.setPhase('end');
    rt.objFail('main');
    rt.tracker.main = false;
    rt.banner('日が暮れ切った', '城はまだ落ちぬ');
    rt.say('小早川秀秋', '日が暮れたか。今日のうちに落とせなんだ', 4);
    rt.finish({ failureReason: '日が暮れるまでに本丸を落とせなかった' }, 6);
  },

  update(rt, dt) {
    const F = rt.flags;
    hata.tick(rt, dt);
    if (F.ending) return;
    // 11/21 cloud-21（司令塔・徳川編の章の通しで234秒に倒れた：三の丸の守り・侍屋敷の伏兵の足軽に195の傷）：敵は弱めず、
    //   深手で囲まれたら近くの味方の組が本人の脇へ寄る（共通の sideGuard）
    sideGuard(rt, { shot: true, key: '_swSG' });
    // 12/24 04 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 0349 の止まり：106・126・231秒『小川祐忠の手 ord=attack 型=敵が遠く歩けず』(23,41)→(10,35)）：
    //   南の尾根の山田上野之助の手（十五人）を討ち尽くした後も、小川の手は攻めの号令のまま七十m 先の塀の裏の鉄砲衆へ向いて歩けず立っていた（fixed）。
    //   山田の手が尽きたら、取った太鼓丸の下のその場で構え（向きは南の尾根の上）にする。本丸の段の退き（上の 1528 行）は前のまま
    if (K1224OG && F.south && F.south.order === 'attack' && F.southFoe && !F.southFoe.count && F.south.count) {
      const c = F.south.center ? F.south.center() : null;
      // 12/24 05:50 同（act bot 0547：小川の手が『持ち場へ歩けず』六回 (17,38)→(12,36)＝その場の中心を持ち場にすると陣の並びの先が太鼓丸の塀の斜面に掛かり、塀の裏の鉄砲衆の二十五m 内で歩けず立った）：
      //   持ち場は取った尾根の東の平ら (22,40)（太鼓丸から三十m 余り・106秒の止まりで兵が立てた所）へ下げる。?k1224og2=0 で前（その場）
      F.south.order = 'hold'; if (K1224OG2) F.south.anchor = { x: TAIKO.x + (K1224OG3 ? 40 : 32), z: TAIKO.z + 6 }; else if (c) F.south.anchor = { x: c.x, z: c.z }; F.south.seekRange = 14; F.south.aggro = 8;
    }
    if (K1219HG && rt.flags.dp?.on && rt.flags.dp.i === 8) {
      const PU = rt.player?.u;
      const atHon = PU && (Math.hypot(PU.pos.x + 8, PU.pos.z + 18) < 14 || (PU.pos.x > -24 && PU.pos.x < 4 && PU.pos.z > -18 && PU.pos.z < 16 && PU.pos.y > 47));
      if (atHon) sideGuard(rt, { key: '_swHonSG', hp: 9, nearR: 10, nearN: 3, R: 70, max: 3, cd: K1219HS ? 12 : 20, shot: K1219HS });
    }
    // 12/19 21 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 2057 足跡 POSLOG：段2 討0）：三の丸の守り七〜十四人が門から打って出て、
    //   先に駆け上がった本人に一人で当たり、味方は後ろに残った。本人は気力三で背を向け、大手の門 (116,-6) まで百m 退いて段2 の百五十秒を討0 で過ごした。
    //   段2・段3 で本人の十二m 内に敵が四人以上いれば、命に関わらず七十m 内の味方の近い三組を本人の横へ上げる（敵は弱めない・兵は足さない・十五秒ごと）。?k1219sn=0 で前
    if (K1219SN && rt.flags.dp?.on && (rt.flags.dp.i === 3 || rt.flags.dp.i === 5)) sideGuard(rt, { key: '_swSanSG', hp: 9, nearR: 12, nearN: 4, R: 70, max: 3, cd: 15 });
    if (K1219TB && F.k652m === 'on') {
      const D = F.dp, C = D && D.on && D.cur, PU = rt.player?.u;
      // 07:15 同（act bot 0656-3〔失〕737秒：湖岸の段で返した残兵の最後の一人も本人の二十二m 先で味方に討たれ、段の兵が0のまま本人は二百秒立ち、K780 で負け）：
      //   段の兵が本人の二十五m 内に来た事があり、その後に段の兵が一人も残らなければ、場で残兵を迎えた（した）と数える（s.didMission・下の続きの段の包み）
      if (C && C.s.kind === 'fight' && PU?.alive && !C._k07Gone) {
        let live = 0;
        for (const g of C.groups || []) for (const u of g?.units || []) if (u.alive && !u.gone) { live++; if (!C._k07Saw && Math.hypot(u.pos.x - PU.pos.x, u.pos.z - PU.pos.z) < 25) C._k07Saw = true; }
        if (!live && C._k07Saw && !C.later?.length && !C.pend?.length) C._k07Gone = true;
      }
      if (C && C.s.kind === 'fight' && !C._k07Tb && PU?.alive && !C.later?.length && !C.pend?.length && (rt.stats?.kills || 0) - (C.k0 || 0) < 2) {
        const gs = (C.groups || []).filter((g) => g && g.count);
        const sp = (g) => g.routed || (K1219SP && !g._dpFill && (g.count <= 2 || g.units.every((u) => !u.alive || u.fleeing)));
        // 12/24 06:10 UTC 佐和山の持ち主（act bot 0604 の★★ 642秒：本人が印『湖岸の残兵・崩れかけ』に着いて六秒、崩れかけ（wavered・士気三十未満）の組は逃げ切らず寄りもせず何も起きない）：
        //   崩れかけの組の真ん中の十五m 内に本人が着いたら、その組も「崩れた」と数え、待ちを二秒にして残兵を返させる（新しく湧かせない・強さは同じ・?k1224wv=0 で前）
        // 12/25 23:35 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 2323 の足跡：続きの段『湖岸の残兵』が本人の五十m 先 (-99,17) で崩れかけになり、
        //   (-225,216) まで二百m 余り逃げ続け、本人は百八十秒追うだけで討0・戦は二十一分に延びた）：崩れかけの組が本人の四十m より遠い時も、
        //   湖の岸で舟を失った残兵として二秒で返して来させる（新しく湧かせない・強さは同じ・?k1225k07wf=0 で前）
        const wv = (g) => K1224WV && (g.wavered || (g.morale ?? 100) < 30) && g.center && (() => { const c = g.center(); const d = Math.hypot(c.x - PU.pos.x, c.z - PU.pos.z); return d < 15 || (K1225WF && d > 40); })();
        if (gs.length && gs.every((g) => sp(g) || wv(g))) {
          if (rt.t - (C._k07TbAt ??= rt.t) >= (gs.some(wv) ? 2 : 5)) {
            C._k07Tb = true;
            for (const g of gs) {
              g.routed = false; g.order = 'attack'; g.focus = PU; g.morale = 60; g.wavered = false; g.fleeSet = false; g.marching = false; g.dest = null; g.path = null;
              g.noRout = true; rt.after(25, () => { g.noRout = false; });
              for (const u of g.units) if (u.alive && !u.gone) { u.fleeing = false; u.routIn = undefined; u.target = null; u.atk = null; u.confused = 0; u.aiT = 0.2 + Math.random() * 0.6; }
            }
            C.marked = null;
            C._k07TbT = rt.t;
            rt.say?.('小早川の侍', '逃げ場を失うた残兵が返して来るぞ！', 3);
          }
        } else C._k07TbAt = null;
      }
      // 12/25 06:30 UTC 佐和山の一時間の持ち主（act bot --mobile 0604 の★★三つ 823〜851秒：続きの段『屋敷の籠もり・崩れかけ』の印＝組の生きた兵の真ん中に本人が着いても、
      //   残る兵は左右に二十五m より遠く分かれていて（真ん中には誰もいない）、本人の討ちが二を越えていたので上の『返す』にも当たらず、何も起きないまま五十秒）：
      //   印の真ん中の十五m 内に本人が着いて、段の兵が本人の二十五m 内に一人もいない時が四秒続けば、残る兵を本人へ返させる（三十秒に一度まで・新しく湧かせない・強さは同じ・?k1225em=0 で前）
      if (K1225EM && PU?.alive && C && C.s.kind === 'fight' && !C._k07Gone && !C.later?.length && !C.pend?.length && rt.t >= (C._k07EmCd || 0)) {
        let n = 0, sx = 0, sz = 0, near = false;
        for (const g of C.groups || []) for (const u of g?.units || []) if (u.alive && !u.gone && u.pos) { n++; sx += u.pos.x; sz += u.pos.z; if (Math.hypot(u.pos.x - PU.pos.x, u.pos.z - PU.pos.z) < 25) near = true; }
        if (n && !near && Math.hypot(sx / n - PU.pos.x, sz / n - PU.pos.z) < 15) {
          if (rt.t - (C._k07EmAt ??= rt.t) >= 4) {
            C._k07EmAt = null; C._k07EmCd = rt.t + 30;
            for (const g of C.groups || []) if (g && g.count) {
              g.routed = false; g.order = 'attack'; g.focus = PU; g.morale = Math.max(g.morale ?? 0, 60); g.wavered = false; g.fleeSet = false; g.marching = false; g.dest = null; g.path = null;
              for (const u of g.units) if (u.alive && !u.gone) { u.fleeing = false; u.routIn = undefined; u.target = null; u.atk = null; u.confused = 0; u.aiT = 0.2 + Math.random() * 0.6; }
            }
            rt.say?.('小早川の侍', '散った残兵がこちらへ返して来るぞ！', 3);
          }
        } else C._k07EmAt = null;
      }
      if (K1219SP && PU?.alive && C && C.s.kind === 'fight' && C._k07TbT != null && !C._k07Gone && rt.t - C._k07TbT >= 45 && !C.later?.length && !C.pend?.length) {
        let nearU = false;
        for (const g of C.groups || []) for (const u of g?.units || []) if (u.alive && !u.gone && Math.hypot(u.pos.x - PU.pos.x, u.pos.z - PU.pos.z) < 25) nearU = true;
        if (!nearU) C._k07Gone = true;
      }
    }
    // 12/13 01:40 UTC クラウド佐和山の持ち主（K582・act bot --mobile 0118 の一秒の足跡に舵の名）：二の丸の下の段で、取った三の丸の塀に
    //   共通の K826『塀の裏の城方の鉄砲衆』（wall_volley.js）が付いて回り、本人が三の丸へ入るたびに撃たれて庇い（botCovering）で東の門の外へ戻り、
    //   門口 (20,-104) に三百秒（〔失〕924秒）。描かずで同じ所に一人で置くと、三秒ごとに弾を当てても八秒で門を抜ける＝止めるのは落ちた三の丸の撃ち手。
    //   三の丸は段2 で取った曲輪なので、二の丸の下の段とその次の段で本人が三の丸か東の門の外にいる間は塀の撃ち手を据えず、据えた組は本人から遠ざかる向きへ退かせる（八王子・木津川口の手）。?k1213wg=0 で前
    if (!K1213WG_OFF) {
      const D = F.dp, PU = rt.player?.u;
      const off = !!(D && D.on && (D.i === 5 || D.i === 6) && PU && PU.alive && PU.pos.x > -14 && PU.pos.x < 34 && PU.pos.z > -121 && PU.pos.z < -90);
      rt.def.noAutoWallGuns = off;
      if (off && !F._k07WgOff) {
        F._k07WgOff = true;
        if (rt._p7Until) for (let i = rt._p7Until.length - 1; i >= 0; i--) if (rt._p7Until[i].g.k826) rt._p7Until.splice(i, 1);
        const PP = PU.pos;
        for (const g of rt.army.groups) if (g.k826 && !g.routed && g.count) { const c = g.center(), dx = c.x - PP.x, dz = c.z - PP.z, l = Math.hypot(dx, dz) || 1; g.noRout = false; g.morale = 0; g.order = 'retreat'; g.focus = null; g.path = null; g.onArrive = null; g.fleeDir = { x: dx / l, z: dz / l }; g.fleeSet = true;
          //   01:50 同（直した後の足跡：退かせた組の三〜六人が塀の上に据わったまま（u.perch）残った）→木津川口と同じく崩れて逃げる者にし、塀の足場から下ろす（撃ち手に数えない）
          if (!K1213WG2_OFF) { g.order = 'flee'; g.routed = true; rt.army.routStep?.(g, 0); }
          for (const u of g.units) if (u.alive) { u.target = null; if (!K1213WG2_OFF) { u.fleeing = true; u.perch = null; } } }
      } else if (!off && F._k07WgOff) { F._k07WgOff = false; if (rt._k826) rt._k826.made = 0; }
    }
    // 11/21 クラウド k07（K564 重くない）：携帯の見なしで生きた兵が 280〜331（上限 250）。道の始めの行軍の列（飾りの味方十八人・march_open.js）が
    //   段の掛け替えで「攻め」にされ、休ませ（idle_park）にも入らず、戦の終わりまで大手の外に立ち続けていた。
    //   大手の段（段0）が済んだら、列の誰もが本人の七十m の外なら外す（関ヶ原・天王寺岡山・真田丸と同じ手。数の札は despawn で足し戻る）
    { const mg = F.marchG, MP = rt.player?.u;
      if (MEM_TIGHT && mg && !F._mgOff && (F.dp?.i || 0) >= 1 && MP?.alive && (F._mgT = (F._mgT || 0) - dt) <= 0) {
        F._mgT = 1;
        const us = (mg.units || []).filter((u) => u.alive && !u.gone);
        if (!us.length) F._mgOff = true;
        // 12/25 22:10 UTC（一番の禁止）：七十m 外でも画面に映っている兵は外さず、画面の外の兵だけ外す。全部外れたら終える（?k1225k07vw=0 で前）
        else if (!us.some((u) => Math.hypot(u.pos.x - MP.pos.x, u.pos.z - MP.pos.z) < 70)) { let left = 0; for (const u of us) { if (!k07Hid(u)) { left++; continue; } try { rt.army.despawn(u); } catch (e) { /* そのまま */ } } if (!left) F._mgOff = true; }
      } }
    // 11/28 16:20 UTC クラウド佐和山の持ち主（K564 落ちない）：記憶4GB の携帯（MEM_BUDGET.real 205）の描かずの数え（tools/_k07_countprobe.mjs PHONE=1 QS=&mem=4）で
    //   大手の段（20〜90秒）に 258〜276（越え53〜71）。越えた分は持ち場で動かず待つ味方＝搦手の田中の手（本人から二百十m・二十四人）・
    //   本人の後ろ（カメラの後ろ六十〜七十m）の小早川の本陣・朽木・赤座の陣・行軍の列。紀州（t04b_ota/memtrim.js）と同じ手で、
    //   三秒ごとに、本人とカメラから百m 外（カメラの後ろは四十m 外）・hold・斬り合っていない味方の組の名の無い徒の兵を遠い組から外す（一組六人・田中の手は八人・二百五十m 外は四人まで残す）。
    //   敵（段の守り・後で掛かる新手）・名のある将と供回り・旗持ち・馬・本人の組・前で斬り合う組は減らさない。記憶の多い端末とパソコンは今まで通り
    { const MP = rt.player?.u;
      // 11/28 20:50 UTC クラウド佐和山の持ち主（K564）：段の始め（大手の段の二十秒）に寄せと守りが一度に出て 205→237 が五秒続いた（三秒ごとの手が二度要る）。段が替わってから六秒は毎コマ外す
      const dI = F.dp ? F.dp.i : -1; if (F._swCapI !== dI) { F._swCapI = dI; F._swCapFast = 6; }
      if (F._swCapFast > 0) { F._swCapFast -= dt; F._swCapT = 0; }
      if (isTouch && MP?.alive && (F._swCapT = (F._swCapT || 0) - dt) <= 0) {
        // 11/30 UTC クラウドさ（K659・mem_budget 240 --mobile で山 263）：記憶を返さない iPhone は三秒の間に寄せと新手が入り越えた。予算の無い携帯は一秒ごとに回す（下げすぎると味方の新手が出て却って増えた）
        F._swCapT = F._swCapFast > 0 || !MEM_BUDGET.real ? 0.25 : 3;   // 11/30 14:20 UTC stall_kick 係 Mac（K659）：一秒ごとでは新手の一秒で 252。予算の無い携帯は四分の一秒ごとに数える（越えた時だけ外す・数えは軽い）
        // 11/30 stall_kick 係 Mac（K659・mem_budget 300 --mobile 描かずで山 259〜261＝大手の段 50〜76秒に一秒の間の新手で 252〜260）：予算の無い携帯は 244 まで外し、次の一秒の新手が来ても 250 の内に収める
        let over = -(MEM_BUDGET.real || 244); for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') over++;
        if (over > 0) {
          const me = MP.pos, cam = rt.camera?.position;
          const farR = (p, R) => !p || Math.hypot(p.x - me.x, p.z - me.z) > R && (!cam || Math.hypot(p.x - cam.x, p.z - cam.z) > R);
          const fw = cam && rt.camera.getWorldDirection ? rt.camera.getWorldDirection(F._swFw || (F._swFw = cam.clone())) : null;
          const behind = (p) => fw && cam && ((p.x - cam.x) * fw.x + (p.z - cam.z) * fw.z) < -0.3 * Math.hypot(p.x - cam.x, p.z - cam.z);
          const hide = (p) => farR(p, 100) || (behind(p) && farR(p, 20));   // 11/28 17:00 UTC：カメラの後ろ（前から百七度より外＝画面の外）は二十m 外から（段3より後の峰の分は本人の後ろ三十〜七十m の後備え）
          // 11/28 19:55 UTC クラウド佐和山の持ち主（K564）：控えの陣（小早川の本陣・朽木・赤座・井伊の陣・田中の手）は兵の全部が将の供回り（lord_retinue の officerGuard）に付き、
          //   一人も外せず大手の段の峰 250（予算205）のまま残っていた。動かず控える陣で、画面の外（カメラの後ろ二十m 外か百m 外）の時だけ、供回りも名の無い徒は外してよい（将・旗・馬上は残す・下の lo の数は残す）
          const camp = (g) => g.order === 'hold' && (g === F.tanaka || /の(本)?陣$/.test(g.name || ''));
          const hard = (u, g) => u.name || u.isPlayer || u.isSub || u.invuln || u.mustLive || u.mounted || u.stdHeld || u.isStandard || u.keep || u.type === 'busho' || (u.officerGuard?.alive && !camp(g));
          const gs = [];
          for (const g of rt.army.groups) {
            if (g.team !== 0 || g.isPlayerSquad || g.routed || (g.order !== 'hold' && g.order !== 'attack') || !g.units) continue;   // 11/28 16:50 UTC クラウド佐和山の持ち主：攻めの組も、遠く・斬り合っていない時は同じく減らす（大手の段の峰253・越え48 の分は小川の手・遠い先手）
            const us = g.units.filter((u) => u.alive && !u.gone && u.pos);   // 12/1：位置の無い兵（来る前の新手など）は数えない（TypeError x）
            const lo = g === F.tanaka ? 8 : us.every((u) => farR(u.pos, 250)) ? 4 : 6;
            if (us.length <= lo || us.some((u) => u.atk || u.fleeing || (u.target && u.target.alive && u.target.pos && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 30) || !hide(u.pos))) continue;
            const c = g.center ? g.center() : us[0].pos;
            gs.push({ g, us, lo, d: Math.hypot(c.x - me.x, c.z - me.z) });
          }
          gs.sort((a, b) => b.d - a.d);
          for (const { g, us, lo } of gs) {
            if (over <= 0) break;
            const cut = us.filter((u) => !hard(u, g) && k07Hid(u)).reverse();   // 12/25 22:10 UTC（一番の禁止）：画面に映っている兵は上限の削りでも外さない
            for (let k = 0; k < cut.length && over > 0 && us.length - k > lo; k++) { try { rt.army.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
          }
        }
      } }
    // 続きの段も敵を崩すまで待つ。刻限だけで未達のまま次へ進み、勝ちになるのを防ぐ。
    if (F.k652m === 'on' && F.dp?.steps && !F._swMoreLimits) {
      F._swMoreLimits = true;
      for (const s of F.dp.steps) if (s.kind === 'fight') {
        s.limit = Infinity; s.noHardCap = true; s.idleAdvance = false;
        if (K1219TB) { const dm = s.didMission; s.didMission = (rt2, C) => !!(dm?.(rt2, C) || C._k07Gone); }   // 12/19 段の兵が場で尽きた（上の update の K1219TB）
        const tick = s.tick;
        s.tick = (rt2, C, m, ctx, el, dt) => {
          const done = tick(rt2, C, m, ctx, el, dt);
          // 本人が二人以上討ち、敵の大半が崩れたら、塀の裏の残兵を追わず退かせる。
          // 出現待ちの敵がいる間は終えず、本人が戦わないまま進むこともない。
          if (!done && !C.later.length && !C.pend?.length && (rt2.stats?.kills || 0) - (C.k0 || 0) >= 2 &&
              sectionTaken(rt2, C.groups, { few: 0, ratio: 0.75 })) return true;
          // 12/12 19:20 UTC クラウド佐和山の持ち主（K582 act bot --mobile 1901 の二本：続きの段の組がみな背を向けて逃げ、本人の討ちが二に届かず、
          //   印（goalSignTarget は逃げる兵を指さない）も消えて、本人は百七十〜二百三十秒立ったまま＝一本は進みの見張りで〔失〕1380秒）：
          //   本人がこの段の敵に十二m 内まで寄ったか一人でも討ち、出待ちの敵もおらず、背を向けていない兵が十二秒いなければ、段を済ませる。?k1212fl=0 で前
          if (!done && !/[?&]k1212fl=0\b/.test(globalThis.location?.search || '') && !C.later.length && !C.pend?.length) {
            const P = rt2.player?.u?.pos;
            let fight = 0, live = 0, away = 0;
            for (const g of C.groups || []) for (const u of g?.units || []) if (u.alive && !u.gone) {
              live++;
              if (!u.fleeing && !g.routed) fight++;
              else if (!P || Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 25) away++;
              if (P && !C._swNear && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 12) C._swNear = true;
            }
            if (fight) C._swFleeAt = null;
            else if ((C._swNear || (rt2.stats?.kills || 0) - (C.k0 || 0) >= 1) && rt2.t - (C._swFleeAt ??= rt2.t) >= 12) return true;
            // 12/12 22:05 UTC クラウド佐和山の一時間の持ち主（act bot --mobile 2145-2 〔失〕1030秒・足跡 784〜1030秒）：麓の侍屋敷の段で『屋敷の籠もり』が
            //   本人の二十m 先で味方に崩されて逃げ去り、組に生きた兵が一人も残らないのに、本人が寄っていない・討っていないので段が明けず、印も消えて二百四十秒立ったまま〔失〕。
            //   段の兵が一人も場に残らない（みな討たれたか去った）時は、十二秒で段を済ませる（する事が無いまま止めない・?k1212fl2=0 で前）
            else if (!live && !/[?&]k1212fl2=0\b/.test(globalThis.location?.search || '') && rt2.t - (C._swFleeAt ??= rt2.t) >= 12) return true;
            // 12/12 23:10 UTC クラウド佐和山の一時間の持ち主（act bot --mobile 2251-2 〔失〕1069秒・足跡 824〜1069秒）：上と同じ麓の侍屋敷の段で、『屋敷の籠もり』が
            //   本人の十一〜二十m 先で味方に崩され、背を向けた兵は生きたまま二十五m の外へ走り去った（場に残るので上の「一人も残らない」に当たらない）。本人は十二m 内に入らず討ちも0で、
            //   印も消えて二百三十秒立ったまま〔失〕。残る兵がみな背を向けて二十五m の外にいれば、去ったのと同じに十二秒で済ませる（?k1212fl3=0 で前）
            else if (live && away === live && !/[?&]k1212fl3=0\b/.test(globalThis.location?.search || '') && rt2.t - (C._swFleeAt ??= rt2.t) >= 12) return true;
          }
          return done;
        };
      }
    }
    // 同じ場所を往復するだけでは攻めが進んだことにしない。
    // 行き先への前進、討ち取り、守りの減少や傷を進みとして数える。
    const stalled = F.dp?.on && F.dp.cur;
    if (stalled && (stalled.s.kind === 'fight' || stalled.s.kind === 'move') && rt.t >= (stalled.k07WatchAt || 0)) {
      stalled.k07WatchAt = rt.t + 1;
      const p = rt.player.u.pos, goal = stalled.goal || stalled.at;
      const distance = goal ? Math.hypot(p.x - goal.x, p.z - goal.z) : Infinity;
      const kills = rt.stats?.kills || 0;
      let remaining = 0, hp = 0;
      for (const g of stalled.groups || []) if (g && !g.routed) for (const u of g.units || []) {
        if (u.alive && !u.fleeing && !u.woundOut) { remaining++; hp += Math.max(0, u.hp || 0); }
      }
      const watch = stalled.k07Watch ||= { distance, kills, remaining, hp, t: rt.t };
      if (distance < watch.distance - 8 || kills > watch.kills || remaining < watch.remaining || hp < watch.hp - 20) {
        watch.distance = distance; watch.kills = kills; watch.hp = hp; watch.t = rt.t;
      }
      // 新手が加わった時も、その後の損耗を数えられるよう基準を更新する。
      if (remaining > watch.remaining || hp > watch.hp) watch.hp = hp;
      watch.remaining = remaining;
      if (rt.t - watch.t > (F.k652m === 'on' ? 240 : 300)) {
        F.ending = true;
        F.dp.on = false;
        rt.objFail('dp');
        rt.finish({ failureReason: F.k652m === 'on' ? '残る石田勢を退けられなかった' : '攻めが進まず、味方の備が崩れた', timeUp: true, scriptedEnd: true }, 4);
        return;
      }
    }
    depthTick(rt, dt);
    tickTabas(rt, dt);
    if (F.rocks) F.rocks.tick(dt);
    // 続きの段は番号を振り直すため、元の曲輪の門や守備の下知を掛けない。
    const D = F.k652m === 'on' ? null : F.dp;
    if (D) this.gates(rt, dt);
    if (D && D.on && D.i >= 7) { this.tanaka(rt); this.tanakaIn(rt); }
    if (D) this.hurry(rt);
    // 11/18 クラウド持ち主（act bot 507秒 達成・本人の討ち取り6／味方177「斬り合う相手が少なくて退屈」）：
    //   斬り合いの段で本人から二十五歩より遠い味方の隊は刃を半分に（遠くで先に討ち切らず、本人の行く先に相手を残す）。本人のそばの隊・敵の数と強さは同じ
    if (D && D.on && D.cur?.s?.kind === 'fight' && (F.farT = (F.farT || 0) - dt) <= 0) {
      F.farT = 1;
      const P = rt.player.u.pos, c = F._farC || (F._farC = {});
      // 12/24 20:50 UTC 佐和山の一時間の持ち主（act bot --mobile 1505・1506 の三本とも★「斬り合う相手が少なくて退屈」・描かずの数え _k07_nearprobe：
      //   三の丸の上で本人の二十五m 内に味方 40〜50・敵 2〜3＝味方が敵を取り尽くす）：本人の二十五m 内に味方が二十五人を越え敵が四人以下の間は、
      //   そばの味方の刃をさらに四割に（敵の数・強さ・本人の刃は同じ。描く物は変えない）。?k1224cr=0 で前
      let crowd = 1;
      if (K1224CR) {
        let an = 0, en = 0;
        for (const g of rt.army.groups) {
          if (!g.count || g.routed) continue;
          for (const u of g.units) if (u.alive && Math.abs(u.pos.x - P.x) < 25 && Math.abs(u.pos.z - P.z) < 25 && (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2 < 625) { if (g.team === 0) an++; else if (!u.fleeing) en++; }
        }
        if (an > 25 && en <= 4) { crowd = 0.4; F._swCrN = (F._swCrN || 0) + 1; }
      }
      // 12/24 22:30 UTC 佐和山の一時間の持ち主（cr を入れた main で act bot --mobile 2217・2220 の二本とも★「斬り合う相手が少ない」：段ごとの本人の討ち 6・2・1・2・1 と 0・1・0・5・3、
      //   味方の討ち取り79。味方の刃を何度下げても、本人のそばの敵を味方が先に討つ）：本人の二十五m 内に真ん中がある敵の組（段の組）は、本人でない兵の刃を三割五分に
      //   （army_combat の共通の npcTakeMult・鳥取と同じ口）。本人が離れると元に戻す＝本人のいない所の段は今まで通り進む。敵の数・強さ・本人の刃・描く物は同じ。?k1224nt=0 で前
      if (K1224NT) for (const g of rt.army.groups) {
        if (g.team !== 1 || !g.count) continue;
        const gc = g.center(c);
        const on = !g.routed && Math.abs(gc.x - P.x) < 25 && Math.abs(gc.z - P.z) < 25 && (gc.x - P.x) ** 2 + (gc.z - P.z) ** 2 < 625;
        if (on) { if (g._k07Nt !== true) { g._k07Nt = true; g._k07NtPrev = g.npcTakeMult; } g.npcTakeMult = 0.35; F._swNtN = (F._swNtN || 0) + 1; }
        else if (g._k07Nt) { g._k07Nt = false; g.npcTakeMult = g._k07NtPrev; }
      }
      for (const g of rt.army.groups) {
        if (g.team !== 0 || !g.count || g.routed || g === F.south || g === F.tanaka) continue;
        g._k07Dmg ??= g.dmgMult ?? 1;
        g.center(c);
        // 11/18 14:55 UTC クラウド持ち主：act bot で段2（三の丸）・段3（二の丸の下の段）の本人の討ち取りが0（味方132）＝
        //   本人のそばの手勢と先手（刃1.5）が先に討ち切る。斬り合いの段の間だけ手勢と先手の刃を六割に（曲輪の崩れの決まりと段の保険は同じ）
        // 11/18 16:15 UTC クラウド持ち主：段1（大手）も act bot の本人の討ち取りが0〜1（門の外で四十秒待ち、入ると脇坂・小早川の組が先に討ち切る）。段1だけは本人のそばの寄せ手の刃をみな六割に
        // 11/19 05:00 UTC クラウド持ち主：段1は六割でも本人が大手の門の外 (119〜143,0) で組と脇坂の先手に挟まれ、九十秒で討ち取り0〜2・味方が二十人を討つ（act bot 足跡 五本）
        //   → 段1だけ本人のそばの寄せ手の刃を四割に（段1は新手の継ぎ足しが無く、長さは百五十秒の上限で収まる）
        // 11/28 12:50 UTC クラウド佐和山の持ち主（K582・ledger 4526「段3・4で敵の多くを味方が先に討つ」）：段3（D.i 5）は六割でも本人の討ち取り0、
        //   段4（D.i 6）はそばの隊の刃が既定のままだった。段3・段4は段1と同じく本人のそばの寄せ手の刃を四割に（遠い隊の半分・敵の数は同じ）
        // 12/05 08:00 UTC クラウド 佐和山の一時間の持ち主（K582・act bot --mobile 891秒 達成・本人の討ち取り11／味方181・段1〜段3 は討1ずつ）：
        //   受けを固くしても味方の先討ちが十六倍。段2（D.i 3）も四割に揃え、二十五m より遠い隊の刃を半分から三割に（敵の数と強さ・本人の刃は同じ）
        const near = (D.i === 0 || D.i === 3 || D.i === 5 || D.i === 6) ? 0.4 : (g === F.mine || g === F.saki) ? 0.6 : 1;   // 11/18 18:20 UTC cloud-k07：段2・段3も本人の討ち取り0〜1（act bot 九回）＝そばの長谷川・小早川の二陣が先に討つ。段1と同じく本人のそばの寄せ手をみな六割に
        // 12/05 10:10 UTC クラウド 佐和山の一時間の持ち主（K582・act bot --mobile 三本で段4の本人の討ち取り 0・0・1／宇多の隊17）：二の丸の門が破れた時に
        //   本人が門の口で傷を受けて二十m 退くと、後ろの田中・脇坂の組が先に門をくぐって宇多の隊を討ち切った（足跡 0955）。段4は本人が上の段に入るまで味方の刃を四割のさらに四割に
        // 12/20 02:40 UTC 佐和山の一時間の持ち主（act bot --mobile 0211・0211-2・0228 の三本とも段1 の本人の討ち0：本人が大手の外から枡形へ歩く四十秒の間に
        //   侍屋敷の守りが三十秒で崩れかけ、味方の手勢・脇坂が討ち切った）。段1 も段4 と同じく、本人が大手の曲輪に入るまで味方の刃を四割のさらに四割に。?k1220o1=0 で前
        // 12/24 03:00 UTC 佐和山の一時間の持ち主（act bot --mobile 0242・0248 の二本とも段3 の本人の討ち0：0248 は本人が三の丸の東の門の外 (29〜32,-105) にいる間に、
        //   三の丸の内から先に出た手勢・長谷川の手が二の丸の下の段の守りを四秒で崩れかけにし、段3 が二十六秒で明けた）。段3 も段1・段4 と同じく、本人が曲輪に入るまで四割のさらに四割に。?k1224ni=0 で前
        // 12/25 21:20 UTC 佐和山の一時間の持ち主（act bot --mobile 2112：段2 の二百七秒で本人の討0・味方の討ち取り82＝本人が三の丸の外の坂を登る間に
        //   手勢・長谷川の手が三の丸の守りを討ち切った）。段2 も段1・段3・段4 と同じく、本人が曲輪に入るまで四割のさらに四割に。?k1225k07n2=0 で前
        const notIn = (D.i === 6 || (D.i === 0 && K1220O1) || (D.i === 5 && K1224NI) || (D.i === 3 && K1225N2)) && !D.cur?.k07Inside ? 0.4 : 1;
        g.dmgMult = (Math.hypot(c.x - P.x, c.z - P.z) > 25 ? g._k07Dmg * 0.3 : g._k07Dmg * near * crowd) * notIn;
      }
      // 11/22 11:10 UTC クラウド sawayama 持ち主（K582・act bot 携帯の見なし 六本のうち四本が段5で倒れた）：倒した傷の主は名の無い石田の四人の組
      //   （taisho_guard.js が石田の名のある将に付ける旗本の輪）で、一太刀31＝正継の旗本（段の隊・刃0.3）の倍。輪は将の組の倍率を写すが、
      //   段の隊の刃（dctx の0.3）には揃わず、本丸の門の坂で本人を七秒で討った。石田の将の輪の刃を段の隊と同じ0.3までに抑える（数と動きは同じ）
      for (const g of rt.army.groups) if (g.team === 1 && g.taishoGuard && !(g.dmgMult <= 0.3)) g.dmgMult = 0.3;
      // 12/05 06:45 UTC クラウド 佐和山の一時間の持ち主（K582・act bot --mobile 二本で本人の討ち取り2〜10・段2〜4 討0。刃を四割にしても味方が先に討ち切る）：
      //   味方の刃をさらに下げる代わりに、斬り合いの段の間だけ敵の隊の受けを固くする（army_combat.strike の defMult＝兵の当たりだけを割る。
      //   本人の刃は army.damage へ直に入り defMult で割られない）。敵の数・強さ・本人の受ける傷は同じ。名の有る将の輪と床几の三人は触らない
      for (const g of rt.army.groups) if (g.team === 1 && g.count && !g.taishoGuard && g !== F.tsugu && !(g.defMult >= 1.8)) g.defMult = 1.8;
      // 11/22 15:10 UTC クラウド sawayama 持ち主（K582・act bot 携帯の見なし 三本に二本 段5で倒れた・二秒の足跡）：倒れる前の十秒に
      //   本人の二十五m 内へ「石田一族」（床几の三人・討てない invuln）が attack で出て来ていた（天守の前から三十m 余り下の門の坂まで）。
      //   討てない将が打って出て本人を斬ると勝ち目が無い。床几の三人は天守に入るまで天守の前に座ったまま（hold・刃0）に戻す
      const T = F.tsugu;
      if (T && T.count && !F.burned) {
        if (T.order !== 'hold' || T.focus) { T.order = 'hold'; T.focus = null; T.dest = null; T.stay = true; T.seekRange = 1; T.aggro = 0; T.anchor = { x: HON_YARD.x, z: HON.z + 6 }; }
        T.dmgMult = 0;
      }
    }
    // 11/19 14:20 UTC k365-cloud-42（中学生 bot 足跡）：本人が大手から尾根を登る間（本人が三の丸の九十歩手前）に味方が三の丸を落とし切り、
    //   段2の本人の討ち取り0・百七十〜三百秒の百三十秒は本人の二十五歩内に敵が一人もいなかった。
    //   三の丸・二の丸の下の段の隊は、本人が段の場の四十歩内へ来るまで受けを三倍・崩れない（本人が着くまで曲輪が残る。三倍だけでは士気で崩れて逃げ、段2 討0 の回が残った）。着いたら元へ。敵の刃と数は同じ
    if (D && D.on && (F.k07DefT = (F.k07DefT || 0) - dt) <= 0) {
      F.k07DefT = 0.5;
      const at = D.cur?.at, P = rt.player.u?.pos;
      const far = (D.i === 3 || D.i === 5) && at && P && Math.hypot(P.x - at.x, P.z - at.z) > 40;
      const mine = D.cur?.groups || [];
      for (const g of F._k07DefG || []) { if (g._k07Def != null) { g.defMult = g._k07Def; g.noRout = g._k07NoRout; g._k07Def = null; } }
      F._k07DefG = [];
      // 11/21 08:20 UTC クラウドか（Opus・K582 act bot 足跡 POSLOG）：段2で三の丸の守りが曲輪を打って出て尾根 (52〜55,-74〜-82) で味方と斬り合う間、
      //   本人は二十〜三十歩下 (73〜77,-52〜-61) にいても段の場 (4,-105) から七十歩離れているので守りが三倍・崩れないまま二百六十秒（段2 討6→19・打ち切り 1075〜1086秒・二本とも任務失敗）。
      //   段の場から遠くても、その組の真ん中が本人の四十歩内にいれば三倍にしない（本人のそばで斬り合っている組は崩れてよい）
      const gc = F._k07DefC || (F._k07DefC = {});
      if (far) for (const g of mine) if (g.team === 1 && g.count && !g.routed && (g.center(gc), Math.hypot(gc.x - P.x, gc.z - P.z) > 40)) {
        if (g._k07Def == null) { g._k07Def = g.defMult || 1; g.defMult = g._k07Def * 3; g._k07NoRout = g.noRout; g.noRout = true; }
        F._k07DefG.push(g);
      }
    }
    this.sumiTick(rt);
    this.udaTick(rt);
    // 11/19 04:15 UTC クラウド持ち主：act bot 足跡（POSLOG 三本）で段4（宇多）は始め気力100でも、二の丸の中の段への急な登りと斬り合いで
    //   六十秒ほどで二十〜三十に尽き、本人が「退」で口の下 (-8,-56〜-62) へ下がり、宇多の隊（-8,-35）の十〜十六歩手前を行き来して討ち取り0〜2。
    //   段4の間に一度だけ、気力が三割半を切り八歩内に敵がいなければ息を整えた事にして気力を満たす（樫井・今福と同じ形。敵の数と強さは同じ）
    // 11/19 04:15 UTC：一度だけでは489秒の回に満たした二十秒後また尽きて段4 討0 → 二十五秒を空けて二度まで
    // 11/19 04:20 UTC：段3（二の丸の下の段）も尾根の登りで気力が四〜五割に落ちて段の討ち取りが0〜1の回 → 三の丸・二の丸の下の段・宇多の段のそれぞれで二度まで
    if (D && D.on && F.k07BreathI !== D.i) { F.k07BreathI = D.i; F.k07Breath = 0; }
    if (D && D.on && (D.i === 3 || D.i === 5 || D.i === 6) && (F.k07Breath || 0) < 2 && rt.t > (F.k07BreathT || 0) && rt.player?.maxSta && rt.player.sta < rt.player.maxSta * 0.35) {
      const pu = rt.player.u, near = pu && rt.army.units.some((u) => u.alive && u.team === 1 && !u.fleeing && Math.abs(u.pos.x - pu.pos.x) < 8 && Math.abs(u.pos.z - pu.pos.z) < 8);
      if (pu && !near) { F.k07Breath = (F.k07Breath || 0) + 1; F.k07BreathT = rt.t + 25; rt.player.sta = rt.player.maxSta; }
    }
    huntPlayer(rt, dt);
    // 11/18 クラウド持ち主：三の丸・二の丸から崩れて退いた兵（二十余り）が、閉じた本丸の門の前（二の丸の上の段の奥）に溜まり、
    //   宇多の段と本丸の段で本人の二十歩内に「崩れ」が二十人余り立ったまま残った（描かずの通し 380〜420秒）。
    //   退路の終わり（本丸の門の前〜本丸の広場）まで来た崩れの兵は、門の潜りから本丸の内へ逃げ込んだとして退場させる。今の段の隊と名のある将は外す。本人の八歩内では消さない
    if ((F._k07InT = (F._k07InT || 0) - dt) <= 0 && D && D.on) {
      F._k07InT = 1;
      const P = rt.player.u?.pos, cur = new Set(D.cur?.groups || []);
      // 11/18 07:40 UTC クラウド持ち主（act bot「9分で6人」）：描かずの通しで、三の丸の崩れが閉じた二の丸の下の段の門 (-8,-87) の前に四十三人、
      //   二の丸の下の段の崩れが閉じた二の丸の門 (-8,-43) の前に七十人溜まり、本人の二十歩内が逃げる兵で埋まって味方が門をくぐれず、
      //   本人は宇多の隊に一人で当たって命が半分になり、六十秒退いて討ち取りが4のまま。閉じた門の九歩内まで来た崩れの兵も、潜りから内へ逃げ込んだとして退場
      // 12/12 22:10 UTC クラウド佐和山の一時間の持ち主（act bot --mobile 2152 〔失〕825秒・足跡 478〜825秒）：段3（二の丸の下の段）の守りの残り一人が
      //   尾根を上って二の丸の上の段の閉じた門 (-8,-43) の辺りへ逃げ、本人がその門の前 (-8,-40) で三百五十秒突き続けても討てず（塀越し・高さ違い）、段が明けず進みの見張りで〔失〕。
      //   段3 の守りの残りが二人までで、みな下の段より上（z -62 より北）へ上がって十五秒たてば、上の段へ退いたとして下げる（?k1212up=0 で前）
      if (D.i === 5 && !/[?&]k1212up=0\b/.test(globalThis.location?.search || '')) {
        const left = [];
        for (const g of cur) for (const u of g?.units || []) if (u.alive && !u.gone && !u.isStruct) left.push([u, g]);
        //   中の段の加勢（出所 z -56）が出たまま本人と当たっていない時は下げない：逃げているか、本人が十二m 内で当たりあぐねている者だけ
        if (left.length && left.length <= 2 && left.every(([u, g]) => !u.name && u.pos.z > -62 && (u.fleeing || g.routed || (P && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 12)))) {
          if (rt.t - (F._k07UpT ??= rt.t) >= 15) { for (const [u] of left) if (k07Hid(u)) rt.army.despawn(u); F._k07UpT = null; }
        } else F._k07UpT = null;
      }
      const shut = Object.entries(SHUT).filter(([k, s]) => s.at && !F.gateOpen?.[k]).map(([, s]) => s.at);
      for (const g of rt.army.groups) {
        if (g.team !== 1 || !g.routed || !g.count || cur.has(g) || g === F.tsugu) continue;
        for (const u of g.units.slice()) if (u.alive && !u.name && ((u.pos.z > -31 && Math.abs(u.pos.x + 6) < 14) || shut.some(([x, z]) => Math.hypot(u.pos.x - x, u.pos.z - z) < 9))
          && !(P && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 8) && k07Hid(u)) rt.army.despawn(u);
      }
      // 12/23 12:55 UTC クラウド佐和山の一時間の持ち主（10:45 の【次】）：act bot 1027 の段3 で、背を向けた三の丸の守り（16,-96）と石田鉄砲衆（16,-111・高さ+3.8）が
      //   三の丸の東の門の脇で二百秒同じ所に立ったまま（逃げても動かない兵）、その間 本人は門の外で舵『門口』『門脇』を行き来して二百四十秒入れなかった。
      //   逃げの向きの振り（army_think の三秒ごと）でも抜けられない袋に入った兵。逃げる敵（名の無い者）が二十秒一m も動かなければ、画面の外なら逃げ延びたとして下げ、
      //   画面の内でも四十秒なら下げる。本人の八m 内では下げない（数え：F._swFlStN・?k1223fl=0 で前）
      if (!/[?&]k1223fl=0\b/.test(globalThis.location?.search || '')) {
        const out = [];
        for (const u of rt.army.units) {
          if (!u.alive || u.gone || u.team !== 1 || !u.fleeing || u.name || u.isStruct) continue;
          const FS = (F._swFlSt ||= new WeakMap()), s = FS.get(u);
          if (!s || Math.hypot(u.pos.x - s.x, u.pos.z - s.z) > 1) { FS.set(u, { x: u.pos.x, z: u.pos.z, t: rt.t }); continue; }
          const st = rt.t - s.t;
          if (st < 20 || (P && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 8)) continue;
          if (u.offscreen !== false || (st >= 40 && K1225VW_OFF)) out.push(u);
        }
        for (const u of out) { F._swFlSt.delete(u); try { rt.army.despawn(u); } catch (e) { /* そのまま */ } F._swFlStN = (F._swFlStN || 0) + 1; }
      }
    }
    // 11/29 00:50 UTC クラウド佐和山の持ち主（K582 act bot --mobile --q=mem=4 633秒 ★「崩れた部隊が、また戦っている」石田一族・石田正継の旗本 flee 二回）：
    //   続きの段（tokugawa_more2）は始めに残る敵の組をみな flee にするが、床几の三人（討てない・天守で自害）と旗本の名のある者は狙いを持ったままだった。
    //   続きの段の間は、崩れた敵の組の兵の狙いを外して背を向けさせる。床几の三人は天守に入った（火が回った）ので下げる。櫓・舟の上の兵は外す。数と強さは同じ
    // 12/25 20:30 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 1837 の★★ 835秒『屋敷の籠もり 8人が (4,-19) で一点に重なり行き先無』）：
    //   束ねた段が刻切れで済むと、残った後の組は routAll で士気0 になるだけで崩れ切らず（二割を切るまで組は崩れない）、次の段の組でないので段の手も掛からず立ったままだった。
    //   続きの段が替わった時、前の段の組で残った者は本人から離れる向きへ崩れて逃がす（timeoutFlee と同じ形・数と強さは同じ・?k1225k07lf=0 で前）
    // 12/25 21:35 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 2119 で 633秒に倒れた：段3 の中の段の加勢が段の済んだ後も本丸の下 (-8,-18) へ退いて
    //   『平常』に立ち直り、段4 の本人を鉄砲と弓で 161 削った。段4 の宇多の隊は討0）：本の段（続きの段の前）でも、段が替わった時に前の段の残りの組は崩れたまま立ち直らせない
    //   （逃げ道は今まで通り尾根の道を本丸へ・画面の外で下げる決まりも同じ・?k1225k07lf2=0 で前）
    if ((F.k652m === 'on' || !/[?&]k1225k07lf2=0\b/.test(globalThis.location?.search || '')) && !F.ending && F.dp && !/[?&]k1225k07lf=0\b/.test(globalThis.location?.search || '')) {
      const cur = F.dp.on ? F.dp.cur : null;
      if (F._k07LfC && F._k07LfC !== cur) {
        const P = rt.player?.u?.pos, keep = new Set(cur?.groups || []);
        for (const g of F._k07LfC.groups || []) {
          if (!g || !g.count || keep.has(g) || g === F.tsugu || (g.routed && g.fleeSet)) continue;
          const c = g.center(); let dx = P ? c.x - P.x : 0, dz = P ? c.z - P.z : 1; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
          g.routed = true; g.order = 'flee'; g.noRally = true; g.noRout = false; g.fleeSet = true; if (F.k652m === 'on' || !g.fleePath) g.fleeDir = { x: dx, z: dz }; g.dest = null; g.path = null; g.focus = null; g.fixed = false; g.assault = null; g.noAI = false; g.keepMoveOrder = false;
          for (const u of g.units) if (u.alive && !u.isPlayer && !u.fleeing && !u.perch && !u.isStruct) { u.routIn = Math.random() * 0.8; u.target = null; u.atk = null; u.swing = null; u.bind = null; u.moveTo = null; u.moraleFleeDir = null; }
          F._k07LfN = (F._k07LfN || 0) + 1;
        }
      }
      F._k07LfC = cur;
    }
    if (F.k652m === 'on' && !F.ending && (F._swRoutT = (F._swRoutT || 0) - dt) <= 0) {
      F._swRoutT = 0.5;
      for (const g of rt.army.groups) {
        if (g.team !== 1 || !g.routed || !g.count) continue;
        for (const u of g.units.slice()) {
          if (!u.alive || u.gone || u.perch || u.isStruct) continue;
          if (g === F.tsugu) { if (k07Hid(u)) rt.army.despawn(u); continue; }
          if (u.fleeing && !u.target && !u.atk) continue;
          u.target = null; u.atk = null; u.swing = null; u.bind = null; u.fleeing = true;
        }
      }
    }
    // 12/05 04:15 UTC クラウド佐和山の持ち主（act bot --mobile 668秒 ★★ 続きの段の『街道の殿』（十人）が本丸の東の坂の下 (48,-10) で attack のまま重なり6組）：
    //   本人を狙う寄せが本丸の東の空堀と坂に阻まれて登れず、一点に詰まった。続きの段の寄せの組が十秒一・五m も動かず、本人から二十五m より遠く、
    //   兵がみな画面の外で、八m 内に味方がいなければ、歩いて本人へ届く尾根の道（続きの段の出所と同じ所）へ置き直す（数と強さは同じ）
    // 12/25 03:30 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 0314・0319 の足跡：続きの段『搦手の落ち手』『屋敷の籠もり』『湖岸の残兵』は
    //   共通の K712（新しい波は百二十m より遠くから・kaito）で本人の百三十〜百八十m 先 (54,146)・(83,180) に出て、歩みで八十秒かけて寄り、その間 本人は討0 で立つ）：
    //   続きの段の組の兵は、本人から五十m より遠い間だけ駆ける（k780 の逆寄せの波と同じ u._catchRun 6・着けば歩みに戻す）。出所・数・強さ・描く物は同じ。?k1225k07run=0 で前
    if (K1225RUN && F.k652m === 'on' && !F.ending && F.dp?.on && (F._swRunT = (F._swRunT || 0) - dt) <= 0) {
      F._swRunT = 1;
      const P = rt.player?.u?.pos;
      if (P) for (const g of F.dp.cur?.groups || []) {
        if (!g || g.team !== 1 || !g.count) continue;
        for (const u of g.units) {
          if (!u.alive || u.gone) continue;
          const run = !g.routed && !u.fleeing && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 50 ? 6 : 0;
          if ((u._catchRun || 0) !== run) u._catchRun = run;
        }
      }
    }
    if (F.k652m === 'on' && !F.ending && F.dp?.on && (F._swHuT = (F._swHuT || 0) - dt) <= 0) {
      F._swHuT = 1;
      const P = rt.player?.u?.pos;
      for (const g of F.dp.cur?.groups || []) {
        if (!P || g.team !== 1 || !g.count || g.routed || g.order !== 'attack') continue;
        const gc = g.center(), s = g._swHuSt;
        if (!s || Math.hypot(gc.x - s.x, gc.z - s.z) > 1.5) { g._swHuSt = { x: gc.x, z: gc.z, t: rt.t }; continue; }
        if (rt.t - s.t < 10 || Math.hypot(gc.x - P.x, gc.z - P.z) < 25) continue;
        const al = g.units.filter((u) => u.alive && !u.gone && !u.isStruct && !u.perch);
        if (!al.length || !al.every((u) => u.offscreen !== false) || rt.army.units.some((u) => u.alive && u.team === 0 && Math.abs(u.pos.x - gc.x) < 8 && Math.abs(u.pos.z - gc.z) < 8)) continue;
        let to = MORE.k07_sawayama.fromAt(rt);
        if (Math.hypot(to.x - P.x, to.z - P.z) < 18) to = { x: NI1.x, z: NI1.z };   // 本丸の内の出所は本人に近い＝目の前に湧かせず、本丸の門の下の二の丸の道へ
        if (Math.hypot(to.x - P.x, to.z - P.z) < 18) continue;
        al.forEach((u, i) => {
          const x = to.x + ((i % 4) - 1.5) * 1.6, z = to.z + Math.floor(i / 4) * 1.7 * (to.z < P.z ? -1 : 1);
          u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt ? rt.world.heightAt(x, z) : u.pos.y;
          u.warpedOnce = true;   // 12/19 10 UTC：画面の外の意図した置き直し＝飛びと数えない（act bot ★『兵が一息で飛んだ』屋敷の籠もり (-78,-35)→(-8,-52) の元）
        });
        g.anchor = { x: to.x, z: to.z }; g._swHuSt = null;
        (F._swHuN = (F._swHuN || 0) + 1);
      }
      // 12/12 19:10 UTC クラウド佐和山の持ち主（K582 続きの段三つ目『湖の舟入り』の時切れ・三本に一本）：act bot 1430-2 で本人が本丸の (-3,-16) から
      //   行き先 (2,-16)＝寄せる組の一番近い兵（goalSignTarget）へ二百四十秒進めず負けた。そこは本丸の南東の隅櫓 hon_ne (0,-14) と石垣の隅の間の袋で、
      //   上の置き直しは組の真ん中が本人から二十五m 内だと掛からない。続きの段の兵が一人で十二秒一m も動かず、本人と斬り合わず（三m より遠い）、
      //   本人の二十五m 内にいれば、画面の外なら出所（fromAt）へ置き直し、画面の内で二十秒なら隅で討ち死にした事にして下げる（数え：F._swStuckN）。?k1212st=0 で前
      if (!/[?&]k1212st=0\b/.test(globalThis.location?.search || '') && P) for (const g of F.dp.cur?.groups || []) {
        if (g.team !== 1 || !g.count) continue;
        for (const u of g.units.slice()) {
          if (!u.alive || u.gone || u.isStruct || u.perch || u.fleeing) continue;
          const s = u._swSt, dP = Math.hypot(u.pos.x - P.x, u.pos.z - P.z);
          if (!s || Math.hypot(u.pos.x - s.x, u.pos.z - s.z) > 1 || dP < 3 || dP > 25) { u._swSt = { x: u.pos.x, z: u.pos.z, t: rt.t }; continue; }
          const st = rt.t - s.t;
          if (st < 12) continue;
          if (u.offscreen !== false) {
            const to = MORE.k07_sawayama.fromAt(rt);
            if (Math.hypot(to.x - P.x, to.z - P.z) < 8) continue;
            u.pos.x = to.x + (Math.random() - 0.5) * 3; u.pos.z = to.z + (Math.random() - 0.5) * 3;
            if (rt.world.heightAt) u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z);
            u.warpedOnce = true; u._swSt = null; F._swStuckN = (F._swStuckN || 0) + 1;
          } else if (st >= 20 && K1225VW_OFF) { rt.army.despawn(u); F._swStuckN = (F._swStuckN || 0) + 1; }
        }
      }
    }
    // 12/23 12:10 UTC クラウド佐和山の持ち主（10:45 の行の【次】・act bot 1027 の段3 で本人が三の丸の東の門の外を二百四十秒うろついた所）：
    //   十m 内の城方の兵が二人、逃げる印のまま二百秒一歩も動かず立っていた（逃げる道が石垣と塀に塞がれた・見た目は凍った兵）。
    //   城方の名の無い兵が逃げる印のまま十五秒一m も動かなければ：画面の外なら逃げ延びた事にして下げる。画面の内なら、得物を持ち組が崩れていない者は
    //   追い詰められて向き直り（三十秒は逃げない）、得物を捨てた者・崩れた組の者はその場で膝をついて降る（十秒で連れ去り・数えは F._swFlStN）。?k1223fl=0 で前
    if (!/[?&]k1223fl=0\b/.test(globalThis.location?.search || '') && !F.ending && (F._swFlT = (F._swFlT || 0) - dt) <= 0) {
      F._swFlT = 1;
      const A = rt.army, now = A.time;
      for (const u of A.units) {
        if (!u.alive || u.gone || u.team !== 1 || !u.fleeing || u.name || u.isTaisho || u.invuln || u.noTarget || u.surrender ||
          u.isStruct || u.perch || u.woundOut || u.downed || u.dying || u._k153Leave != null || u.type === 'busho') { UX(u)._swFl = null; continue; }
        const s = UX(u)._swFl;
        if (!s || Math.hypot(u.pos.x - s.x, u.pos.z - s.z) > 1) { UX(u)._swFl = { x: u.pos.x, z: u.pos.z, t: now }; continue; }
        if (now - s.t < 15) continue;
        UX(u)._swFl = null; F._swFlStN = (F._swFlStN || 0) + 1;
        if (u.offscreen !== false) { A.despawn(u); continue; }
        if (u.wpn && u.wpn.parent && u.wpnKind !== 'none' && !u.group?.routed) {
          u.fleeing = false; u.moraleFleeDir = null; u.fright = 0; u.backUntil = 0; u.squadRallyTo = null; u.moveTo = null; u.aiT = 0; u.turnBack = now + 30;
        } else if (u.wpn && u.wpn.parent && A.dropWeapon) {
          A.dropWeapon(u); u.wpn = null; u.wpnKind = 'none';
          u.surrender = now + 10; u.noTarget = true; u.fleeing = false; u.target = null; u.atk = null; u.swing = null; u.aiT = 0;
          u.hit = { kind: 'kneel', t: 0, dur: 1.2, from: 'front', side: 1, part: 'torso', res: 'gap', heavy: true, wkind: 'thrust' };
          u.lastHit = u.hit; u.lastKneelT = now; u.stagger = Math.max(u.stagger || 0, 1.0);
        } else {
          u.surrender = now + 10; u.noTarget = true; u.fleeing = false; u.target = null; u.atk = null; u.swing = null; u.aiT = 0;
          u.hit = { kind: 'kneel', t: 0, dur: 1.2, from: 'front', side: 1, part: 'torso', res: 'gap', heavy: true, wkind: 'thrust' };
          u.lastHit = u.hit; u.lastKneelT = now; u.stagger = Math.max(u.stagger || 0, 1.0);
        }
      }
    }
    // 12/23 17:10 UTC クラウド佐和山の持ち主（act bot 1652 の★『行き先があるのに二十秒動かない兵』101秒）：大手の外の田（x 112 より東）で、
    //   小早川の備 南の野・北の野の攻めの組が、内堀と土塁の向こうの「大手の櫓下の石田勢」を的にして塀の前で二十秒立ち尽くした。
    //   大手の外の味方の攻めの組の兵が十五秒一m も動かず、一番近い敵が塀の向こうなら：大手門が閉じている間はその場で控え（hold・順を待つ寄せ手）、
    //   門が開いた後は門前の土橋 (124,0) へ回してから攻めに戻す（数え F._swWhN・?k1223wh=0 で前）
    if (!/[?&]k1223wh=0\b/.test(globalThis.location?.search || '') && !F.ending && (F._swWhT = (F._swWhT || 0) - dt) <= 0) {
      F._swWhT = 1;
      const A = rt.army, now = A.time, open = !!F.gateOpen?.ote;
      for (const g of A.groups) {
        if (g.team !== 0 || g.isPlayerSquad || g === F.mine || g === F.saki || g === rt.player.u?.group || g.routed || !g.units) continue;
        // 12/23 18:30 UTC 佐和山の持ち主（act bot 1711 の★ 80秒 北の野 二＝行き先が塀の向こうの move の組が塀の前で二十秒）：move の組も見る。
        //   門が閉じている間は控え、開いたら土橋 (124,0) を経て元の行き先へ戻す（?k1223wm=0 で前＝attack の組だけ）
        // 12/24 03:20 UTC 佐和山の持ち主（act bot 0300 の★ 98秒 北の野 二・行き先 (112,-15)＝侍屋敷の東の土塁 x116 の内なのに x112 の境で外れた）：行き先の境を土塁の筋 x116 に（?k1224wm=0 で前）
        const reArrive = (q) => { const o = q._swWhMv; if (o) { q._swWhMv = null; q.order = 'move'; q.dest = o.dest; q.onArrive = o.onArrive; q.keepMoveOrder = o.keep; } else { q.order = 'attack'; q.aggro = 18; q.seekRange = 30; q.dest = null; q.onArrive = null; q.keepMoveOrder = false; } };
        // 12/27 07:40 UTC 佐和山の持ち主（act bot 0630 の★ 南の野 一 が土橋 (124,1) への move で二十秒止まる）：内堀は x 122〜134・z ±10〜±50 の水で、
        //   南の野・北の野 (131,±38) から土橋へ真っ直ぐ向かうと堀の岸に当たって止まる。堀の外の岸（x 121 より東で z が ±9 の外）からは、
        //   先に土橋の外の口 (142,0) へ回してから土橋へ（?k1227tb=0 で前）
        const toBridge = (q) => { const c = q.center ? q.center() : null; q.order = 'move'; q.keepMoveOrder = true;
          if (K1227TB && c && c.x > 121 && Math.abs(c.z) > 9) { q.dest = { x: 142, z: 0 }; q.onArrive = (r) => { r.order = 'move'; r.dest = { x: 124, z: 0 }; r.keepMoveOrder = true; r.onArrive = reArrive; }; }
          else { q.dest = { x: 124, z: 0 }; q.onArrive = reArrive; } };
        if (g._swWh && open && g.order === 'hold') { g._swWh = false; toBridge(g); continue; }
        const mv = g.order === 'move' && g.dest && !g._swWhMv && g.dest.x < (/[?&]k1224wm=0\b/.test(globalThis.location?.search || '') ? 112 : 116) && !/[?&]k1223wm=0\b/.test(globalThis.location?.search || '');
        if (g.order !== 'attack' && !mv) continue;
        let hit = false;
        for (const u of g.units) {
          if (!u.alive || u.gone || u.isStruct || u.perch || u.fleeing || u.atk || u.pos.x < 112) { UX(u)._swWh = null; continue; }
          // 12/24 05:50 UTC 佐和山の持ち主（act bot 0541 の★ 94秒 南の野 二・(132,33)→行き先 (113,11)・塀あり・速0.46）：塀に沿って滑って一m より動くので
          //   止まりの見張りが毎度戻り、二十秒行き先へ近づかないのに掛からなかった。move の組は「行き先へ一m 近づいたか」で見る（?k1224wp=0 で前）
          const s = UX(u)._swWh, wp = mv && !/[?&]k1224wp=0\b/.test(globalThis.location?.search || ''), dd = wp ? Math.hypot(u.pos.x - g.dest.x, u.pos.z - g.dest.z) : 0;
          if (!s || (wp ? dd < s.d - 1 : Math.hypot(u.pos.x - s.x, u.pos.z - s.z) > 1)) { UX(u)._swWh = { x: u.pos.x, z: u.pos.z, t: now, d: dd }; continue; }
          if (now - s.t < 15) continue;
          UX(u)._swWh = null;
          const e = mv ? g.dest : A.nearestEnemy(u, 60, (o) => !o.fleeing && !o.isStruct && !o.downed && !o.dying)?.pos;
          let w = false; try { w = !!(e && A.wallBetween(u.pos, u.team, e, false)); } catch (er) { w = false; }
          // 12/27 06 UTC 佐和山の持ち主（act bot 0606 の★ 95秒 南の野 二・(131,38)→行き先 (112,11)・近い敵 44m 間に塀・速0.46）：行き先への真っ直ぐの筋に塀が無くても
          //   道が土塁で塞がれて十五秒近づけない。move の組は一番近い敵との間の塀でも見る（?k1227wd=0 で前）
          if (!w && mv && !/[?&]k1227wd=0\b/.test(globalThis.location?.search || '')) {
            const q = A.nearestEnemy(u, 60, (o) => !o.fleeing && !o.isStruct && !o.downed && !o.dying)?.pos;
            try { w = !!(q && A.wallBetween(u.pos, u.team, q, false)); } catch (er) { w = false; }
          }
          // 12/27 07:55 UTC 佐和山の持ち主（act bot 0731・0740 の『敵を前に20秒』51〜66秒 小早川の備 南の野 一・二 attack (131,36〜41)）：内堀の外の岸に当たって
          //   止まるが、水堀は塀でないので上の見張りに掛からなかった。内堀の岸の帯（x 119〜138・z ±9〜±54）で十五秒動かない兵も塞がれたと見る（?k1227tb=0 で前）
          if (!w && K1227TB && u.pos.x > 119 && u.pos.x < 138 && Math.abs(u.pos.z) > 9 && Math.abs(u.pos.z) < 54) w = true;
          if (w) { hit = true; break; }
        }
        if (!hit) continue;
        F._swWhN = (F._swWhN || 0) + 1;
        const c = g.center ? g.center() : null;
        if (mv) g._swWhMv = { dest: g.dest, onArrive: g.onArrive, keep: g.keepMoveOrder };
        if (!open && c) { g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.onArrive = null; g._swWh = true; }
        else toBridge(g);
      }
    }
    // 11/29 00:55 UTC クラウド佐和山の持ち主（K582 act bot --mobile --q=mem=4 四本に一本 584秒倒れ）：本丸の段で本人が天守の前 (-1〜-8,-9〜-13) に入ると、
    //   石田正継の旗本の騎馬が横から一当て24ずつ三度（571・580・584秒）で討った（段の隊の侍・足軽の刃は8〜20）。本丸は石垣と塀の内の狭い広場で、
    //   ここで守る旗本は徒で戦う（塀の内は徒の決まり・K315）。本丸の段の敵の騎馬は馬を下ろす（数と刃の倍率は同じ）
    if (D && D.on && D.i === 8 && (F._swDisT = (F._swDisT || 0) - dt) <= 0) {
      F._swDisT = 0.5;
      for (const g of D.cur?.groups || []) for (const u of g.units) if (u.alive && !u.gone && u.mounted && rt.army.setMounted) rt.army.setMounted(u, false);
    }
    parkFarGuards(rt);
    // 11/21 20:45 UTC クラウド持ち主（K582 携帯の見なし act bot 481秒 ★★）：大手の外の田の塊（fujin_layout の小早川の二陣 二の手・十一人）が
    //   (164,1) で move のまま一点に重なって止まった（行き先35m・重なり9組）。move のまま十秒一・五 m も動かない小早川の二陣の手は、
    //   その場を持ち場にして構えさせる（槍の並びで散る。有岡の遠くの備と同じ手。数と強さは同じ）
    if ((F._swMvT = (F._swMvT || 0) - dt) <= 0) {
      F._swMvT = 1;
      for (const g of rt.army.groups) {
        // 11/21 21:15 UTC：井伊の後備え 二（七人）も (166,1) で同じく重なった（act bot 286秒）→ 大手の外の田（x 140 より東）の味方の塊はみな同じ手
        // 11/21 22:20 UTC：井伊の後備え 二（六人）が持ち場の無いまま（行き先無）move で (166,1) に重なった（act bot 376秒）→ 持ち場でなく塊の真ん中が x 140 より東かで見る
        // 11/22 13:10 UTC：行軍の列（十八人）も大手の段が済んだ後は同じ手（act bot 156秒 ★★ (141,0) で attack のまま重なり10組）
        // 11/28 07:55 UTC クラウド佐和山の持ち主（act bot --mobile 126秒 ★★ 行軍の列 十八人が (136,0) で attack・行き先無のまま重なり10組）：
        //   大手の段の間は列を外していたので、田の外（x 140 より西）で止まった列はどちらの手にも掛からなかった。
        //   六十秒より後は大手の段の間も、止まった列を下の『構えさせる』手に入れる（歩いている間・始めの行軍は十秒一・五m 動くので掛からない）
        //   大手の外の田（x 140 より東）の手は大手の段の間は掛けない（前の通り）
        if (!g || g.team !== 0 || !g.count) continue;
        // 12/05 07:15 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 101・121秒 ★★ 行軍の列の残り六人が田 (173,67) で attack・行き先3m のまま重なり6組）：
        //   列の本体（十人以上）は田の行軍を外したまま、列から残った十人未満の手は田の塊と同じ手（升目に並べ直す・構えさせる）に入れる
        if (g === F.marchG && !((F.dp?.i || 0) >= 1) && (rt.t < 60 || (g.center().x > 140 && g.count >= 10))) continue;
        const gc = g.center();
        // 11/22 14:05 UTC クラウド sawayama 持ち主（K582 携帯 act bot 301秒 ★★）：小早川の後備え 二の手（六人）が大手の内 (108,3) で
        //   attack・行き先無のまま一点に重なった（重なり6組・考えの間引き5・散らし無）。田の外でも、二十m 内に生きた敵のいない attack の手が
        //   十秒一・五m も動かなければ、その場を持ち場にして構えさせる（本人の組・脇坂の先手・長谷川の手は外す。数と強さは同じ）
        // 11/22 15:15 UTC クラウド sawayama 持ち主（携帯 act bot 221秒 ★★）：小早川の後備え 二の手（七人）が尾根の下 (81,-13) で move・行き先無のまま重なった（重なり5組）。move で行き先の無い手も同じく構えさせる
        // 11/28 19:05 UTC クラウド佐和山の持ち主（act bot --mobile --q=mem=4 703秒 ★★ 田中の後備え 二の手（六人）が (-28,-14) で move・行き先二十m のまま重なり6組）：
        //   行き先のある move は外していた。行き先が二十五m 内で十秒一・五m も動かない手は、着いたと見て同じく構えさせる
        // 12/28 14:20 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 1402-3 961秒 ★★ 田中の後備え 一の手（十二人）が (-33,-15) で move・行き先二十八m のまま重なり28組）：
        //   二十五m では届かなかった。三十五m 内まで同じく構えさせる（?k1228k07nd=0 で前）
        const nearDest = g.order === 'move' && g.dest && Math.hypot(g.dest.x - gc.x, g.dest.z - gc.z) < (K1228K07ND ? 35 : 25);
        // 12/05 03:55 UTC クラウド佐和山の持ち主（act bot --mobile 381秒 ★★ 小早川の後備え 二の手（六人）が二の丸の上の尾根道 (-8,-47) で attack・行き先四十八m のまま重なり8組）：
        //   attack は行き先の遠近によらず、二十m 内に敵のいないまま十秒一・五m も動かなければ構えさせる（move は前の通り行き先の無い時と近い時だけ）
        // 12/05 17:15 UTC 佐和山の一時間の持ち主（act bot --mobile 206秒 ★★ 小早川の後備え 北 二（六人）が大手の内 (117,10) で hold・持ち場六十七m のまま重なり10組）：
        //   持ち場が二十五m より遠い hold が十秒一・五m も動かない（道が塞がって着けない）時も、同じくその場で構えさせる（門の口の待ちの組は外す）
        const farHold = g.order === 'hold' && !g._k07Mouth && g.anchor && Math.hypot(g.anchor.x - gc.x, g.anchor.z - gc.z) > 25;
        if ((g.order === 'attack' || farHold || (g.order === 'move' && (!g.dest || nearDest))) && gc.x <= 140 && g.count >= 5 && !g.isPlayerSquad && g !== F.mine && g !== F.saki && g !== F.hasegawa && !g.routed) {
          const s = g._swAtSt;
          if (!s || Math.hypot(gc.x - s.x, gc.z - s.z) > 1.5) { g._swAtSt = { x: gc.x, z: gc.z, t: rt.t }; continue; }
          if (rt.t - s.t < 10) continue;
          // 11/28 10:55 UTC クラウド佐和山の持ち主（act bot --mobile 202秒 ★★ 行軍の列 十六人が大手の土橋 (132,0) で attack のまま重なり10組）：
          //   閉じた大手門の向こうの守りと櫓の上の射手（届かない相手）を『近くの敵』と数えて構えさせなかった。櫓の上と塀の向こうの敵は数えない
          // 12/25 07:25 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 0705 567秒 ★★ 朽木の後備え 二（十九人・鉄砲十と足軽九）が二の丸の門の内 (-8,-37) で
          //   attack・行き先四十六m のまま一点に重なり14組・遠くで考えを間引かれた十九人）：二十m 内に宇多の隊がいたので構えさせず、重なったまま立った。
          //   十秒一・五m も動かず兵の半分より多くが〇・五m 内に重なった attack の手は、近くに敵がいても構えさせる（構えの並びで散り、近い敵とは持ち場から戦う。数と強さは同じ）。?k1225k07st=0 で前
          let stacked = false;
          if (g.order === 'attack' && !/[?&]k1225k07st=0\b/.test(globalThis.location?.search || '')) {
            const al = g.units.filter((u) => u.alive && !u.gone && !u.mounted);
            let close = 0;
            for (let i = 0; i < al.length; i++) for (let j = i + 1; j < al.length; j++) if ((al[i].pos.x - al[j].pos.x) ** 2 + (al[i].pos.z - al[j].pos.z) ** 2 < 0.25) close++;
            stacked = al.length >= 5 && close > al.length / 2;
          }
          if (!stacked && rt.army.units.some((u) => u.alive && !u.gone && u.team === 1 && !u.isStruct && !u.perch && Math.abs(u.pos.x - gc.x) < 20 && Math.abs(u.pos.z - gc.z) < 20
            && !rt.army.wallBetween(gc, 0, u.pos, false))) { s.t = rt.t; continue; }
          g._swAtSt = null;
          g.order = 'hold'; g.anchor = { x: gc.x, z: gc.z }; g.dest = null; g.onArrive = null; g.formation = 'yari';
          continue;
        }
        g._swAtSt = null;
        if (!(/^小早川の二陣/.test(g.name || '') || (g.anchor && g.anchor.x > 140) || gc.x > 140)) continue;
        // 11/21 21:25 UTC：井伊の後備え 一（七人）は attack のまま (167,0) で重なった（act bot 346秒）。田の塊は敵のいない外の田なので attack も同じ
        const east = (g.anchor && g.anchor.x > 140) || gc.x > 140;
        // 11/22 04:45 UTC クラウド持ち主（K582 act bot 461秒 ★★ 小早川の二陣 二の手 (165,1)）：hold にした後も、本人が城の内（百五十m 超え先）にいて
        //   考えを間引かれた田の塊は重なったまま散らなかった。本人の八十m の外（見えない遠さ）で半分の兵が0.5m 内に重なる東の塊は、
        //   その場で西を向いた五列の升目に並べ直す（一度の移しは飛びと数えない。数と強さは同じ）
        // 11/28 09:05 UTC クラウド佐和山の持ち主（K582 act bot --mobile 61秒 ★★ 小早川の旗本 後ろ南 一（七人）が (179,37) で hold のまま重なり4組）：
        //   本人が大手の内（七十八m）にいて八十m の内だったので散らさなかった。升目の並べ直しは一人三・五m 内の小さな動きなので、四十五m の外なら散らす
        //   11/28 09:00 UTC 同（act bot --mobile 60秒 ★★ 小早川の二陣 二の手（七人）が (175,0) で hold のまま重なり7組・本人は (133〜140,0) で三十五〜四十二m）：
        //   本人は西の大手門を向いて東の田は背の後ろ。四十五m 内でも、塊の兵がみな画面の外（後ろ）なら散らす
        //   升目の並べ直しは塊の真ん中が田（x 140 より東）にある時だけ。持ち場が田でも大手の内に入った塊（松野の備）を並べ直すと、
        //   大手の東の塀の内の隅 (115,-26) から十二m 飛んで塀に掛かった（act bot 731秒・足跡の仕掛け）
        const al0 = gc.x > 140 && rt.player.u ? g.units.filter((u) => u.alive && !u.gone && !u.isPlayer && !u.mounted) : null;
        if (al0 && (Math.hypot(gc.x - rt.player.u.pos.x, gc.z - rt.player.u.pos.z) > 45 || (al0.length && al0.every((u) => u.offscreen)))) {
          const al = al0;
          let close = 0;
          for (let i = 0; i < al.length; i++) for (let j = i + 1; j < al.length; j++) if ((al[i].pos.x - al[j].pos.x) ** 2 + (al[i].pos.z - al[j].pos.z) ** 2 < 0.25) close++;
          if (al.length >= 5 && close > al.length / 2) {
            al.forEach((u, i) => {
              const x = gc.x + Math.floor(i / 5) * 1.6, z = gc.z + ((i % 5) - 2) * 1.7;
              u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt ? rt.world.heightAt(x, z) : u.pos.y;
              u.target = null; u.moveTo = null; u.aiT = 0; u.warpedOnce = true; u._farWant = null;
              if (u.mesh) u.mesh.position.copy(u.pos);
            });
            g.order = 'hold'; g.anchor = { x: gc.x, z: gc.z }; g.dest = null; g.onArrive = null; g.facing = -Math.PI / 2; g._swMvSt = null;
            continue;
          }
        }
        if (!(g.order === 'move' || (east && g.order === 'attack')) || g.routed || !g.count) { g._swMvSt = null; continue; }
        const c = g.center(), s = g._swMvSt;
        if (g.order === 'attack' && c.x < 140) { g._swMvSt = null; continue; }   // 大手の門で斬り合う組は外す
        if (!s || Math.hypot(c.x - s.x, c.z - s.z) > 1.5) { g._swMvSt = { x: c.x, z: c.z, t: rt.t }; continue; }
        if (rt.t - s.t < 10) continue;
        g._swMvSt = null;
        g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.onArrive = null; g.formation = 'yari';
      }
    }
    // 本丸の旗本は本丸の天守の前の広場を守り、本丸の門の外（二の丸）へ打って出ない。前は 'attack' で四十歩下の二の丸まで出て、
    //   主人公が本丸に一度も入らないまま⑤が済んだ（11/6 描いて遊んだ二回とも）
    //   二の丸の下・上の守りも、開門後は段の内に留める。三の丸の出口へ突進して門前の寄せ手を囲まない。
    //   宇多の隊も同じく、二の丸の門が破れた後は二の丸の上の段に留まる（本丸の西の口から本丸の内へ下がり、④が二百秒を超えた・11/6 流し）
    // 11/18 クラウド kaito2 K365：二の丸の門が破れても本人が門の外（-8,-55）に留まると、宇多の隊は上の段の持ち場で待ち続け、
    //   874×402 の写真で「④ 17/17」のまま百秒余り何も起きず、act bot も一度④で四百八十秒止まった。門が破れて四十五秒、本人が曲輪に入らなければ、
    //   宇多の隊は門の内の口（-8,-40）まで出て斬り結ぶ
    if (D && D.on && D.i === 6 && F.gateOpen.ni1_n) F.ni1OpenT ??= rt.t;
    // 11/18 23:05 UTC クラウド持ち主：act bot 足跡（POSLOG 八回）で、門が破れてから本人が中の段（-8,-50〜-65）と門の脇に四十〜九十秒立ち、
    //   宇多の隊は門の内で待つまま、段4の本人の討ち取り0〜1（3回に2回）。四十五秒→二十秒で門の内の口まで出す
    // 門口に隊全体を集めると坂を塞ぐため、持ち場は曲輪の内に保つ。
    const holdAt = D && D.on && D.cur?.groups ? (D.i === 8 ? HON_YARD : D.i === 5 && F.gateOpen.ni3_n ? NI3 : D.i === 6 && F.gateOpen.ni1_n ? NI1 : null) : null;
    // 共通の段の誘導が遠ざかった隊を攻めへ戻しても、守備の命令を保つ。
    // 制圧後の退く下知は戻さない。本丸は乱入の台詞を待つため、制圧した後もこの段で更新が続く。
    if (holdAt) for (const g of D.cur.groups) if (g.count && !g._udaLost && !g._spOut && !g.routed && g.order !== 'retreat' && g.order !== 'flee') {
      if (!g._k07Hold) { g._k07Hold = true; g.anchor = { x: holdAt.x, z: holdAt.z }; }
      g.order = 'hold'; g.anchor.x = holdAt.x; g.anchor.z = holdAt.z; g.aggro = D.i === 5 ? 5 : D.i === 6 ? 6 : 9; g.seekRange = g.aggro;
    }
    // 12/26 12:50 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 描かず 1236 の足跡：二の丸の下の段で本人が傷を負って三の丸の内 (10,-113) へ退くと、
    //   守りの八人が門を出て十五m 下まで追い、息の切れた本人を囲んで十七秒で倒した。10:52 の行の 1020・1035 も同じ段で囲まれて倒れた）：
    //   本人の命が半分を切って曲輪から二十四m より外へ退いた間は、曲輪から十六m より外へ出た守りは追わずに持ち場へ戻る（城方は曲輪を守る・数と強さは同じ・消さない）。?k1226k07lsh=0 で前
    // 12/26 23:10 UTC 同じ持ち主（act bot --mobile 2257 の足跡：段2 で本人が気力切れの『避』で三の丸 (4,-107) から大手の道 (116,-15) まで百四十m 退くと、
    //   三の丸の守り十七人が尾根を下ってずっと追い、大手の道で本人を囲んで倒した）：段2 も、本人が三の丸から四十五m より外へ退いた間は、
    //   三の丸から三十五m より外へ出た守りは追わずに持ち場へ戻る（命の多少は問わない・数と強さは同じ・消さない）。?k1226k07sh2=0 で前
    // 12/27 08:45 UTC 同じ持ち主（act bot --mobile 0832 の足跡 POSLOG_X：段4（D.i 6）で本人が二の丸の下の段 (-7,-95) で気力切れの『避』で三の丸の内 (10,-117) へ退くと、
    //   宇多頼忠の隊が二の丸の上の段 (-8,-33) から尾根を (-4,-62) まで下って追い、609秒で本人を囲んで倒した＝17713 の『段4 で宇多の組が尾根を下って追う』と同じ）：
    //   段4 も、本人が上の段から四十m より外にいる間は、上の段から二十二m より外へ出た宇多の隊は追わずに持ち場へ戻る（門の内の口 (-8,-40) までは出る・数と強さは同じ・消さない）。?k1227k07ls6=0 で前
    // 12/28 07:55 UTC 同じ持ち主（act bot --mobile 0751 の足跡 POSLOG_X：段5（D.i 8）の初めに本人が二の丸の上の段 (-7,-38) にいると、
    //   石田正継の旗本九人が本丸の広場 (-3,-8) から門 (-8,-17) を出て二の丸の上の段 (-10,-34〜-5,-39) まで二十六〜三十一m 下って本人を囲み、
    //   侍の一太刀24で 671秒 命100→709秒 0（上の『本丸の門の外（二の丸）へ打って出ない』決めが、兵一人ずつの追いで破られていた）：
    //   段5 も、本人が本丸の広場から十五m より外（門の外）にいる間は、広場から十四m より外へ出た旗本は追わずに持ち場へ戻る（門の口までは出る・数と強さは同じ・消さない）。?k1228k07hb=0 で前
    // 12/28 10:10 UTC 同じ持ち主（act bot --mobile 0951 の〔失〕589秒：段4 の初めに本人が二の丸の上の段の西 (-20,-39) で宇多の隊と斬り合う間、
    //   共通の K826『塀の裏の城方の鉄砲衆』が背から矢を一発四十ずつ重ね（受けた傷 223 のうち 124）、三十秒で倒れた。岩石城 12/12 と同じ根）：
    //   塀の裏の鉄砲衆の本人への当たりは五秒の内に合わせて十まで。越えた分は二割（撃つ数・音・煙・怯み・味方への当たりは同じ・兵は消さない）。?k1228k07wc=0 で前
    if (K1228WC && !F._k07WcOn && rt.player?.takeDamage) {
      F._k07WcOn = true;
      const P = rt.player, td = P.takeDamage;
      P.takeDamage = function (a, src) {
        const k826 = !!src?.group?.k826, hp0 = this.u.hp;
        let tk = td.call(this, a, src);
        if (k826 && tk > 0) {
          const w = F._k07Wc || (F._k07Wc = { t: -1e9, sum: 0 });
          if (rt.t - w.t > 5) { w.t = rt.t; w.sum = 0; }
          const lost = Math.max(0, hp0 - this.u.hp), room = Math.max(0, 10 - w.sum), keep = Math.min(lost, room) + Math.max(0, lost - room) * 0.2;
          if (this.u.alive && lost > keep) this.u.hp = Math.min(this.u.maxHp, this.u.hp + (lost - keep));
          w.sum += keep; tk = Math.min(tk, keep);
        }
        return tk;
      };
    }
    const lshI = D && D.on && D.cur?.groups ? (D.i === 5 ? 5 : D.i === 3 && K1226SH2 ? 3 : D.i === 6 && K1227LS6 ? 6 : D.i === 8 && K1228HB ? 8 : 0) : 0;
    if (K1226LSH && lshI && !(F._k07LshAt > rt.t)) {
      F._k07LshAt = rt.t + 0.5;
      const PU = rt.player?.u, Y = lshI === 5 ? NI3 : lshI === 6 ? NI1 : lshI === 8 ? HON_YARD : SAN, far = lshI === 5 ? 24 : lshI === 6 ? 40 : lshI === 8 ? 15 : 45, keepR = lshI === 5 ? 16 : lshI === 6 ? 22 : lshI === 8 ? 14 : 35;
      if (PU?.alive && (lshI !== 5 || PU.hp < PU.maxHp * 0.5) && Math.hypot(PU.pos.x - Y.x, PU.pos.z - Y.z) > far) {
        for (const g of D.cur.groups) if (g && g.count && !g.routed) for (const u of g.units) {
          if (!u.alive || u.gone || u.fleeing || Math.hypot(u.pos.x - Y.x, u.pos.z - Y.z) <= keepR) continue;
          const home = g.slotPos ? g.slotPos(u.slot, g.initial) : Y;
          u.target = null; u.atk = null; u.charging = false; u.watch = null; u.moveTo = { x: home.x, y: 0, z: home.z }; u.aiT = Math.max(u.aiT || 0, 1.2);
        }
      }
    }
    // 12/28 09:30 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 0909-2 の★★★『兵が戦場の外に出た 味方の騎馬 (-1583,-336)』719秒 2930回・
    //   ★『一息で飛んだ 使番【号令 hold】(-284,-116)→(-243,-116)』446秒）：noCavalryMix（12/27）の後も出た外の騎馬は、名の無い混ぜの騎馬でなく
    //   使番（denrei.js の点で走る使番を本物にした騎馬・courier.js の行き交う騎馬＝組 isRunner）。兵の歩みは端（moveLim）で止まるので、
    //   位置を直に書く所（点から本物への替え・使い回し）から端の外へ出ている。根の一か所は共通の denrei.js だが、六本に一本ほどで足跡が取れず（12/27 の _k07_out 四本・今日三本で出ず）、
    //   この戦では一秒に一度、端の外に出た使番を端の三歩内へ戻す（戻す所が本人の八十m より遠い時だけ＝映らない所・飛びと数えない・数と強さは同じ）。?k1228k07rn=0 で前
    if (K1228RN && !(F._k07RnT > rt.t)) {
      F._k07RnT = rt.t + 1;
      const lim = rt.world?.def?.moveLim || 176, FL = lim - 3, P = rt.player?.u?.pos;
      for (const g of rt.army.groups) {
        if (!g.isRunner || g.team !== 0) continue;
        if (g.dest && (Math.abs(g.dest.x) > FL || Math.abs(g.dest.z) > FL)) { g.dest.x = Math.max(-FL, Math.min(FL, g.dest.x)); g.dest.z = Math.max(-FL, Math.min(FL, g.dest.z)); }
        for (const u of g.units) {
          if (!u.alive || u.gone || !(Math.abs(u.pos.x) > lim || Math.abs(u.pos.z) > lim)) continue;
          const x = Math.max(-FL, Math.min(FL, u.pos.x)), z = Math.max(-FL, Math.min(FL, u.pos.z));
          if (P && Math.hypot(x - P.x, z - P.z) < 80) continue;
          u.pos.x = x; u.pos.z = z; if (rt.world.heightAt) u.pos.y = rt.world.heightAt(x, z);
          if (u.mesh && u.mesh.position !== u.pos) u.mesh.position.copy(u.pos);
          u.warpedOnce = true; F._k07RnN = (F._k07RnN || 0) + 1;
        }
      }
    }
    // 櫓門の上の射手（中の窓の場所が無く、屋根の瓦の上に立っていた）は置かない。横矢は左右の隅櫓の窓から（十一の2・十一の3）
    if (!F.gatePerchOff && rt.perch?.started) {
      F.gatePerchOff = true;
      for (const p of rt.perch.posts) if (p.kind === 'gate' && !(p.spots && p.spots.length) && p.group) for (const u of p.group.units.slice()) if (u.alive) rt.army.despawn(u);
    }
    // 城方の数の棒：城方の本物の兵の延べ（討った数＋今いる数）から、二千八百の減り方を決める（前は二十五人ずつ引き、③の初めに 0 になった）
    if ((F.eT || 0) <= rt.t) { F.eT = rt.t + 1; let n = 0; for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.isStruct) n++; F.eMax = Math.max(F.eMax || 0, (F.ek || 0) + n); }
    // 十七日の夜：長谷川の手引きで三の丸を夜のうちに攻める（夜の戦は夜に）
    // 11/18 ⑥ 写真：「日が暮れた。攻めは止みじゃ」の後も三の丸の尾根の登り（120秒）が真昼のままだった。夜への四十五秒の移ろいを日暮れの段から始める
    if (D && D.on && D.i >= 1 && D.i < 4 && !F.night) { F.night = true; rt.world.setTime('night'); this.nightGrass(rt, true); }
    // 11/26 クラウドす（K674）：本丸が落ちた後の続きの段（tokugawa_more2.js k07_sawayama）の間は日暮れの負けにしない（打ち切りは pacingCap）
    if (F.begun && !F.k652m) kokugen(rt, LIMIT - (rt.t - F.t0));   // 刻限の赤い線（kokugen.js）
    if (F.k652m) { /* 続きの段 */ }
    else if (F.begun && rt.t - F.t0 > LIMIT) this.lose(rt);
    else if (F.begun && !F.warned && rt.t - F.t0 > LIMIT - 60) { F.warned = true; rt.say('小早川の侍', '西の空が赤い！　日が暮れる、急げ', 3.5); }
  },

  onPlayerHit(rt, t) {
    const C = rt.flags.dp?.cur;
    if (C && t.team !== rt.player.u.team) C.udaHit = true;
    if (C && t.name === '宇多頼忠') C.udaMeHitT = rt.t;
  },
  onKill(rt, v, k) {
    const F = rt.flags;
    // 人数の棒と同じく、門・塀などの破壊は兵の損失に含めない。
    if (!v.isStruct) {
      if (v.team === 1) F.ek++;
      else if (v.team === 0) F.ak++;
    }
    if (v.name === '宇多頼忠') { F.udaDead = true; if (k === rt.player.u) rt.award((t) => { t.special = { label: '宇多頼忠を討ち取った', pts: 20 }; }, '宇多頼忠を討ち取った'); }
  },
  onRout(rt, g) {
    if (g.team === 1 && g.name) rt.say('足軽', `${g.name}が崩れた！`, 2.5);
  },
};

// 右上の目標の一行は、五つの目標の言い方だけ（休み・行き着く段で別の言い方や番号に替えない・十の1）。休みと行き着く段では次の目標を出す
const alive2 = (gs) => (gs || []).some((g) => g && g.count > 0 && !g.routed);
const GOALS = ['大手門の内の侍屋敷で石田勢を討て', '三の丸から石田正澄の隊を追い落とせ', '二の丸の下の段の石田勢を討て', '二の丸の上の段で宇多頼忠を討て', '本丸の天守の前で石田正継の旗本を討て'];
// 右上の①〜⑤（goals5.js）：段の進みと、相手の将の様子で済ませる（三3・三4・九2）。
//   段の長さは史実の流れ（日暮れの止み・夜の三の丸）で決まるので、目標ごとの時切れの ✕ と残りの時計は付けない（始まりの台詞の間に時計が減っていた・十の2）。
//   goals5.js は sec の無い目標に二百秒を足すので、組み立ての間だけ sec を 1 と見せ、組み立てた後は 0（時計なし）を返す
const DP_I = (rt) => (rt.flags.k652m ? 99 : rt.flags.dp ? (rt.flags.dp.on ? rt.flags.dp.i : 99) : -1);
k07_sawayama.goals5 = (rt) => {
  const F = rt.flags, cur = (k) => () => (DP_I(rt) === k ? F.dp.cur?.groups || [] : []);
  const list = [
    { text: '大手門の内の侍屋敷で石田勢を討つ', check: () => DP_I(rt) >= 1, groups: cur(0) },
    { text: '三の丸から石田正澄の隊を追い落とす', check: () => DP_I(rt) >= 4, groups: cur(3) },
    { text: '二の丸の下の段の石田勢を討つ', check: () => DP_I(rt) >= 6, groups: cur(5) },
    { text: '二の丸の上の段で宇多頼忠を討つ', check: () => DP_I(rt) >= 7 && !!F.udaDead, groups: cur(6) },
    { text: '本丸の天守の前で石田正継の旗本を討つ', check: () => DP_I(rt) >= 9 && !!F.burned, groups: cur(8) },
  ];
  // 全滅・退場で組の兵が片付いても、出した人数を分母に残す。
  // 田中勢の乱入待ちの間にも、本丸の旗本の人数を消さない。
  return list.map((g, k) => {
    const stage = [0, 3, 5, 6, 8][k];
    let total = 0, beaten = 0;
    const count = () => {
      const groups = g.groups();
      if (DP_I(rt) === stage) {
        let all = 0, left = 0;
        for (const group of groups) for (const u of group.units || []) {
          all++;
          if (u.alive && !u.gone && !u.fleeing) left++;
        }
        total = Math.max(total, F.dp.cur?.nTot || 0, all);
        beaten = Math.max(beaten, total - left);
      }
      return total ? [Math.min(beaten, total), total] : null;
    };
    return Object.defineProperty({ kind: 'stage', k, ...g, count }, 'sec', { get: () => (rt._g5?.goals?.length ? 0 : 1), enumerable: true });
  });
};
k07_sawayama.missionHeading = (rt) => {
  // 12/12 21:55 UTC クラウド佐和山の一時間の持ち主（act bot --mobile 2145 の足跡 695〜781秒）：本丸の後の続きの段（搦手・麓の侍屋敷・湖の舟入り）は
  //   段の番号が 1・3・5・6 と振り直されるので、右上の札が「大手門の内の侍屋敷で石田勢を討て」「宇多頼忠を討て」と済んだ古い任務に戻っていた。
  //   続きの段の間は、その段の任務の字を出す（越前・三木・高遠と同じ型・?k1212sh=0 で前）
  if (rt.flags.k652m === 'on' && !/[?&]k1212sh=0\b/.test(globalThis.location?.search || '')) { const o = rt.objectives?.find((x) => x.id === 'dp'); if (o?.text) return o.text; }
  // 日暮れで途中の段を終えても、未到達の本丸へ目標を替えない。
  const i = rt.flags.dp?.i ?? 0;
  const k = i <= 0 ? 0 : i <= 3 ? 1 : i <= 5 ? 2 : i === 6 ? 3 : 4;
  return '①②③④⑤'[k] + GOALS[k];
};
// 城方：まだ出ていない曲輪の兵（後の段の分）を見込んで延べを三百二十より少なく見ない。落ちるまでは本丸に残る兵を数える（0 にしない）
k07_sawayama.force = (rt) => {
  // 天守に火が回っても、南の曲輪や櫓に残る守りまで零にはしない。
  let remaining = 0;
  for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.isStruct) remaining++;
  const F = rt.flags, all = Math.max(320, (F.eMax || 0) + 60);
  const estimate = F.burned ? remaining : Math.max(180, remaining, Math.round(2800 * (1 - (F.ek || 0) / all)));
  // 後の曲輪の兵が出て延べ人数が増えても、討たれた城兵の数を巻き戻さない。
  const b = Math.max(remaining, Math.min(F.forceEnemy ?? 2800, estimate));
  F.forceEnemy = b;
  return { a: Math.round(15000 - (F.ak || 0) * 20), a0: 15000, b, b0: 2800 };
};
// 11/22 01:50 UTC クラウド sawayama 持ち主（K582 act bot 携帯 0141 ★★「馬に乗ろうとしても乗れなかった」6回）：本人は徒で登る戦（begin で canRide を外す）なのに、
//   討たれた宇多・正澄の空馬へ手を伸ばし続けた。この戦では空馬に手を出さない
k07_sawayama.botMountAllowed = () => false;
k07_sawayama.sides = { a: { name: '東軍', mon: 'kobayakawa' }, b: { name: '石田方', mon: 'ishida' } };
// 落城の場面だけでなく、最後の結果の札にも佐和山の結末を残す。
k07_sawayama.winWord = '佐和山城、落城';
k07_sawayama.victoryCaption = '正継・正澄・朝成、天守に果つ';
// 始まりの札で折れないように短く（「秋・払／暁」と折れていた・五4）
k07_sawayama.date = (rt) => (rt.flags.day18 ? '慶長五年（1600）九月十八日　朝' : rt.flags.night ? '慶長五年（1600）九月十七日　夜' : rt.flags.dusk ? '慶長五年（1600）九月十七日　日暮れ' : '慶長五年（1600）九月十七日　払暁');
// 始まりの札：題は一行に収まる名、二三行の本文（五4）
k07_sawayama.introName = '佐和山城攻め';
// 12/12 クラウド 佐和山の持ち主（重さ）：段の途中で出る名のある将（馬つき・具足）を出る一コマで作る山（描かず・iPhone 横の真似で 南の尾根の小川祐忠 addUnit 20ms＋setMounted 5ms）を、
//   支度で形を温めて取り置く（army_reserve.js warmNamedLater・def.namedLater）。姿の鍵は出る時と同じ（田中の旗の味方・石田の具足の敵）。姿・数・強さ・出る刻は同じ。?apx nof41busho で前
k07_sawayama.namedLater = [
  { type: 'busho', team: 0, faction: 'oda', o: { ...TANAKA, name: '小川祐忠', invuln: true, horse: true } },
  { type: 'busho', team: 0, faction: 'oda', o: { ...TANAKA, name: '長谷川守知', invuln: true, horse: true } },
  { type: 'busho', faction: 'ishida', o: { ...ISHIDA, name: '宇多頼忠', hat: 'kabuto_m', horse: true } },
  { type: 'busho', faction: 'ishida', o: { ...ISHIDA, name: '石田正澄', hat: 'kabuto_m', horse: true, invuln: true } },
];
k07_sawayama.introText = '関ヶ原の二日後。主の三成のいない佐和山城を、小早川秀秋ら一万五千が囲む。大手門を破り、尾根の曲輪を一つずつ落として、山の頂の本丸へ攻め上る。';
k07_sawayama.canSkip = (rt) => (rt.phase === 'brief' && rt.t > 3 ? '下知まで待つ' : '');
k07_sawayama.skip = (rt) => { for (const tm of rt.timers) tm.t = Math.min(tm.t, 0.2); };
k07_sawayama.history = '慶長五年（1600）九月十五日、関ヶ原で西軍が敗れると、東軍は三成の本拠・佐和山城へ向かった。城は琵琶湖を見下ろす佐和山の頂に五層の天守を持つ山城で、三成は戻らず、父の石田正継、兄の正澄とその子の朝成、三成の舅の宇多頼忠らが二千八百ほどで守った。家康は城の南の正法山に陣を取り、小早川秀秋を先鋒に脇坂安治・朽木元綱・小川祐忠・赤座直保・井伊直政・田中吉政らおよそ一万五千が十七日の明け方から大手と搦手から攻めた。日暮れに攻めが止むと、三の丸を守っていた長谷川守知が兵を連れて城を出て東軍の先に立ち、十八日に城は落ちた。正継・正澄・朝成・宇多頼忠と三成の妻は自害したと伝えられる（正澄は討ち取られたとの伝えもある）。三成本人は関ヶ原の後に逃れ、九月二十一日に近江で田中吉政の手に捕らえられた。三成の子の重家は出家して生き延びた。\n曲輪の並びと寸法は遊びのために縮めて復元したもので、攻め口の細かい道筋は推定である。内応や裏切りの伝えなど、史料により異なる点もある。';
k07_sawayama.bushou = [{ name: '石田正継', g: /正継/ }, { name: '石田正澄', g: /正澄/ }, { name: '宇多頼忠', g: /頼忠/ }, { name: '石田朝成', g: /朝成/ }];

const rt_gateOpen = (b, id) => !!b.flags.gateOpen?.[id];
// 11/22 10:55 UTC クラウド sawayama 持ち主：倒れた時の三秒の足跡に、退きの印（b_depth の dpBack）と舵の名・段の番号を足す
k07_sawayama.botDbg = (b) => `${b.flags.dpBack ? '退' : ''}${b._k07St || ''}#${b.flags.dp?.i ?? ''}`;
k07_sawayama.botBrain = (b, inp, { goTo, patientStrike }) => {
  const p = b.player, u = p.u, F = b.flags;
  inp.quickCmd = null;
  if (!u.alive || F.ending) return;
  // 落城後は段の番号が振り直されるため、城攻めの曲輪への誘導を使わない。
  // 続きの段の敵と持ち場を、その段の案内に従って追う。
  if (F.k652m === 'on') {
    if (!F.dp?.on) return;
    depthBot(b, inp, goTo);
    // 12/24 03:20 UTC 佐和山の一時間の持ち主（act bot --mobile 0256 の足跡：続きの段『麓の侍屋敷』(-34,-28)・『湖の岸』(-36,0) で本人が本丸の内 (-7〜3,-9〜-14) から
    //   的へ真っ直ぐ石垣を押して百秒動かず、田中の手が討ち切って本人の討ち 0）。本丸の内にいて的が本丸の外なら、西の的は西の口 (-24,-4)、南の的は本丸の門 (-8,-18) を抜けさせる（?k1224hx=0 で前）
    const g = F.dp.cur?.goal || F.dp.cur?.at;
    if (g && !/[?&]k1224hx=0\b/.test(globalThis.location?.search || '') && u.pos.x > -24 && u.pos.x < 4 && u.pos.z > -18 && u.pos.z < 16 && u.pos.y > 45 &&
        (g.x < -24 || g.z < -18) && !b.army.nearestEnemy(u, 3.5, (o) => !o.downed && !o.dying && !o.fleeing && !o.isStruct && !o.perch)) {
      const west = g.x < -24 && g.z > -40;
      const [tx, tz] = west ? (Math.abs(u.pos.z + 4) > 1.5 && u.pos.x > -20 ? [-20, -4] : [-30, -4]) : (Math.abs(u.pos.x + 8) > 1.5 && u.pos.z > -14 ? [-8, -14] : [-8, -24]);
      inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.leftPressed = false;
      p.yaw = Math.atan2(tx - u.pos.x, tz - u.pos.z); inp.axis = null; inp.k.add('KeyW'); inp.runHeld = p.sta > p.maxSta * 0.3; b._k07St = '本出' + tx + ',' + tz;
    }
    return;
  }
  // 尾根の上の段（二の丸・本丸）では、斬り合いの場へ城の道（二の丸の奥の口→本丸の門）を通って行く。真っ直ぐ向かうと本丸の石垣に当たって外を回り、
  //   本丸に一度も入らないまま⑤が済んだ（11/6 描いて遊んだ二回とも）
  const D = F.dp, C = D && D.on && D.cur;
  // 五秒動けない時は八秒、道案内を使わない（下の三つの段の動きで同じ物差し）
  const SB = F._sb || (F._sb = { x: u.pos.x, z: u.pos.z, t: b.t, off: 0 });
  if (Math.hypot(u.pos.x - SB.x, u.pos.z - SB.z) > 1.5) { SB.x = u.pos.x; SB.z = u.pos.z; SB.t = b.t; }
  else if (b.t - SB.t > 5 && b.t > SB.off) { SB.off = b.t + 8; SB.t = b.t; }
  // 11/18 16:05 UTC クラウド持ち主：act bot で段3（二の丸の下の段）の守りが崩れた後、三の丸の東門の脇（21,-102）で
  //   道案内の整列点（22,-106）へ寄れず八百秒動かずに日暮れの負け（1065秒）。動けない間は道案内を外して曲輪へ直に向かう
  // 11/18 17:20 UTC クラウド持ち主：act bot 段3で三の丸の南の塀際 (2〜16,-118) を小刻みに行き来し（一歩半より動くので上の物差しに掛からない）、
  //   矢を受けたまま八百秒動けず日暮れの負け（1065秒）。斬り合いの段で曲輪の的へ二十五秒近づけない時も、十二秒は道案内を外して的へ直に向かう
  if (C && C.s.kind === 'fight' && C.at) {
    const dg = Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z), PG = F._k07Prog;
    if (!PG || PG.c !== C || dg < PG.d - 3) F._k07Prog = { c: C, d: dg, t: b.t };
    else if (b.t - PG.t > 25 && dg > 14) { SB.off = Math.max(SB.off, b.t + 12); PG.t = b.t; PG.d = dg; }
  }
  const unstick = b.t <= SB.off && SB.off > 0;
  // 12/20 02:20 UTC 佐和山の一時間の持ち主（act bot --mobile 0205 本丸の段で〔失〕：旗本の残り一人を追って本丸の西の西の丸の東の塀の内 (-34,-12) へ出た本人が、
  //   天守の前の的 (-3,-8) へ真っ直ぐ東へ押して西の丸の東の塀に当たり二百七十秒動かず、曲輪に入らないので段が閉じず刻限負け 1066秒）。
  //   本丸の段で曲輪の外の西（西の丸とその東の間）にいて三歩内に敵がいなければ、西の丸の東の口 (-34,-4) の筋 z=-4 へ寄せ、本丸の西の口 (-24,-4) から入る。?k1220nw=0 で前
  if (C && C.s.kind === 'fight' && D.i === 8 && !C.k07Inside && K1220NW && u.pos.x > -62 && u.pos.x < -22 && u.pos.z > -16 && u.pos.z < 8 &&
    !b.army.nearestEnemy(u, 3, (o) => !o.downed && !o.dying && !o.fleeing && !o.isStruct && !o.perch && Math.abs(o.pos.y - u.pos.y) < 3)) {
    const onLine = Math.abs(u.pos.z + 4) < 1.5;
    const tx = u.pos.x <= -34 ? (onLine ? -29 : -37) : (onLine ? -18 : -29);
    inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.leftPressed = false;
    goTo(p, inp, tx, -4, 1.2, true); inp.runHeld = p.sta > p.maxSta * 0.3; b._k07St = '西口' + tx;
    return;
  }
  // 守りが崩れた後は追撃を止め、曲輪の中まで登る。一度入って外へ出た時も戻る。
  if (C && C.s.kind === 'fight' && (C.k07Cleared || C.k07Return) && !C.k07Inside) {
    const q = unstick ? C.at : sawayamaWay(b.army, u, C.at);
    inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.leftPressed = false;
    goTo(p, inp, q.x, q.z, Math.min(1.5, q.botRadius ?? 1.5), true); inp.runHeld = true;
    return;
  }
  if (C && C.s.kind === 'fight' && D.i >= 5 && C.goal && !b.army.nearestEnemy(u, 7, (o) => !o.downed && !o.dying && !o.woundOut && !o.gone && !o.fleeing && !o.noTarget && !o.perch && !o.invuln && !o.isStruct && Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, u.team, o.pos, false))) {
    // ④（二の丸の上の段）で本丸の門の前（南）まで上がってしまった時は、二の丸の中へ戻る（11/9 流し：本丸の門の前で矢を受けながら八分立ち往生）
    //   門の外（北）の口で立ち止まった時も、門をくぐって中へ（11/9 流し：破れた門の外で九分矢を受けていた）
    const back = D.i === 6 && (u.pos.z > -27 || (u.pos.z < -39.5 && u.pos.z > -52 && Math.abs(u.pos.x + 8) < 9 && rt_gateOpen(b, 'ni1_n')));
    // 11/18 23:10 UTC クラウド持ち主：⑤（本丸）の初めに本人が二の丸の中の段から尾根を下り (-31,-70) まで百秒さまよった（act bot 足跡・段5 討ち取り0）。
    //   段の的の組の中心が本丸から遠い時（崩れた組の残りで中心がずれる）は、本丸の天守の前へ向かう
    const far8 = D.i === 8 && Math.hypot(C.goal.x - HON_YARD.x, C.goal.z - HON_YARD.z) > 14;
    const want = back ? { x: NI1.x, z: NI1.z } : far8 ? { x: HON_YARD.x, z: HON_YARD.z } : { x: C.goal.x, z: C.goal.z }, q = unstick ? want : sawayamaWay(b.army, u, want);
    // 曲輪へ戻る時も、前の斬り合いの後退・横移動・攻撃を残さない。
    if (((back || far8) && q === want) || (q !== want && q.active)) {
      inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.leftPressed = false;
      goTo(p, inp, q.x, q.z, Math.min(1.5, q.botRadius ?? 1.5), true); inp.runHeld = true; return;
    }
  }
  // 大手と三の丸（D.i < 5）は開けた曲輪：曲輪の奥で構える守りへ自分から寄る（11/9 流し：入口に立ったまま、三十歩奥の守りに新手が足され続けて五分かかった）
  // 塀・枡形の向こうの敵は追わず、門を通る段の動きへ任せる。それでも五秒動けない時は、八秒は追わずに段の動き（depthBot）へ任せる（11/9 流し：大手の枡形の前で十五分）
  if (C && C.s.kind === 'fight' && D.i < 5 && b.t > SB.off) {
    // 11/19 06:05 UTC クラウド持ち主：段2（三の丸）で打って出た守り二十六人が尾根の坂の上 (34,-98) で味方と斬り合う間、本人は十八歩下 (49〜53,-88〜-93) に
    //   五十秒立ち討ち取り0（act bot 足跡）＝坂の高さの違いが四を越えて「高さの違う敵」と見て追わなかった。三の丸の尾根の段は遠い敵ほど高さの違いを許す（寄れば同じ坂の上で揃う）
    const dyOk = (o) => Math.abs(o.pos.y - u.pos.y) < (D.i === 3 ? Math.max(4, 0.4 * Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z)) : 4);
    const e = b.army.nearestEnemy(u, 50, (o) => !o.downed && !o.dying && !o.woundOut && !o.gone && !o.fleeing && !o.noTarget && !o.perch && !o.invuln && !o.isStruct && dyOk(o) && !b.army.wallBetween(u.pos, u.team, o.pos, false));
    // 11/18 18:15 UTC クラウド cloud-k07：段2で三の丸の東の口 (18,-106) の外 (35〜41,-95〜-100) から、塀の内の正澄の旗本へ真っ直ぐ寄ろうとして
    //   塀に当たり八十秒止まった（act bot 足跡・討ち取り0・段2が百六十〜百九十七秒）。曲輪の内の敵へ外から向かう時は、門を通る段の動き（depthBot）へ任せる
    const yardOf = (q) => PLAN.kuruwa.find((y) => { const pp = y.poly; return q.x > pp[0][0] && q.x < pp[1][0] && q.z > pp[0][1] && q.z < pp[2][1]; });
    if (e && yardOf(e.pos) && yardOf(e.pos) !== yardOf(u.pos) && Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) > 4) { depthBot(b, inp, goTo); return; }
    if (e) {
      const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (p.lock && p.lock !== e) inp.e.add('KeyQ');
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (d > 2.2) { goTo(p, inp, e.pos.x, e.pos.z, 2.2); inp.runHeld = d > 7; } else inp.k.delete('KeyW');
      if (patientStrike) patientStrike(p, inp, e, d, true);
      return;
    }
  }
  if (F.dp && F.dp.on) { depthBot(b, inp, goTo); return; }
  inp.k.delete('KeyW');
  goTo(p, inp, START.x - 6, START.z, 3);
};

const dpAt = (k) => (rt) => (rt.flags.dp?.i ?? -1) >= k || (rt.flags.dp && !rt.flags.dp.on && rt.flags.begun);
STAGES.k07_sawayama = [['大手門の内の侍屋敷で石田勢を討つ'], ['三の丸から石田正澄の隊を追い落とす', dpAt(3)], ['二の丸の下の段の石田勢を討つ', dpAt(5)], ['二の丸の上の段で宇多頼忠を討つ', dpAt(6)], ['本丸の天守の前で石田正継の旗本を討つ', dpAt(8)]];

// 11/21 クラウド K564（重くない）：佐和山は本人の外の本物の兵が二百四十余りいて、更新が全64戦で二番目に重かった（k399_heavy 336ms・
//   描かずの4倍遅くで 1コマ 86ms／山崎 30ms）。共通の休ませ（idle_park.js）は味方の組だけなので、山の上の櫓・隅櫓の射手と、
//   本人から遠い城方の待つ組（本人から百十m より遠く、味方の兵が五十m 内にいない・狙う相手も無い）を 0.5 秒ごとに休ませる。
//   兵の並び（army.units）からは外さないので、数え・勝ち負けは変わらない。遠景の束で同じ場所に描かれる。本人か味方が寄れば戻す
// 12/26 JPjoy：本丸の段の旗本が、湧く時に城の外の陣へ移され（spawn_hide）、天守の前で構える下知のまま遠くで眠って戻らず、段が閉じなかった（刻限負け）。
//   今の段の的の組で、持ち場（anchor）から二十五m より遠い兵は眠らせない（着いた守り・段の的でない組は前の通り）。?g1226hn=0 で前
const HN = !/[?&]g1226hn=0(&|$)/.test(globalThis.location?.search || '');
function parkFarGuards(rt) {
  const F = rt.flags; if ((F._pfT || 0) > rt.t) return;
  F._pfT = rt.t + 0.5;
  if (typeof location !== 'undefined' && /[?&]nopark\b/.test(location.search)) return;
  const me = rt.player?.u; if (!me) return;
  const P = me.pos, A = rt.army, ours = [];
  for (const o of A.units) if (o.alive && o.team === me.team && !o.isStruct && !o.idleSkip) ours.push(o.pos);
  // 櫓の上の射手は本人から百十m より遠ければ休ませる（寄せ手の足軽が下にいても、本人の見えない所の矢合わせは遠景の束で足りる）。地の上の待つ組は味方が五十m 内に来れば起こす
  const far = (x, z, perch) => {
    if (Math.hypot(x - P.x, z - P.z) < 110) return false;
    if (perch) return true;
    for (let i = 0; i < ours.length; i++) { const q = ours[i]; if (Math.abs(q.x - x) < 50 && Math.abs(q.z - z) < 50) return false; }
    return true;
  };
  for (const g of A.groups) {
    if (g.team === me.team || !g.units?.length) continue;
    const holdG = !g.routed && (g.order === 'hold' || g.order === 'yari') && !g.marching && (g.anchorSpeed || 0) < 0.1;
    const a = HN && F.dp?.on && F.dp.cur?.groups?.includes(g) ? g.anchor : null;
    for (const u of g.units) {
      if (u.idleSkip && !u._pfk) continue;   // ほかの手が休ませた兵はその手に任せる
      const on = !F.ending && u.alive && !u.gone && !u.name && u.type !== 'busho' && !u.mounted && !u.isStandard && !u.stdHeld && !u.isStruct &&
        (u.perch || !u.target && !u.atk) && !u.fleeing && (u.perch || holdG) && far(u.pos.x, u.pos.z, !!u.perch) &&
        !(a && Math.hypot(u.pos.x - a.x, u.pos.z - a.z) > 25);
      if (!!u._pfk === on) continue;
      u._pfk = on; u.idleSkip = on;
      if (on && u.mesh?.parent) { u._pfParent = u.mesh.parent; u.mesh.parent.remove(u.mesh); }
      else if (!on && u.mesh && !u.mesh.parent && u._pfParent) { u._pfParent.add(u.mesh); u._pfParent = null; }
    }
  }
}
// 12/20 iMac 重さ omosa-fps：景物の束（static_batch.js）は 32m の升に同じ材質が六つ以上ある所だけまとめるので、佐和山では束が一つもできていなかった（groups 0・一つずつ描く景物 65）。
//   三木・金ヶ崎・長島・小田原・根来と同じく、升を 100m に広げ二つからまとめる（形・材質・見た目は同じ・束の作りは読み込みの内）。?k1220sbs=0 で前
if (!/[?&]k1220sbs=0(&|$)/.test(typeof location !== 'undefined' ? location.search : '')) { k07_sawayama.staticBatchCell = 100; k07_sawayama.staticBatchMinN = 2; }
// 12/24 16時 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 1547：達成 841秒 討16 だが、締めの後の逆寄せ（共通の k780_jikan）の波が
//   山の上の見えない所 95m 先に出て、持ち場に立ったまま 704〜790秒は 103→132→111m と寄らず、本人の討0 のまま百四十秒歩くだけだった）：
//   天王寺砦・越前・上田と同じ共通の口で、波は出た時から本人へ寄せ（def.k780FocusMe）、本人から二十二m より遠い兵は駆ける（def.k780RunFar）。数と強さは同じ・?k1224k07fm=0 で前
if (!/[?&]k1224k07fm=0\b/.test(globalThis.location?.search || '')) {
  k07_sawayama.k780RunFar = 22;
  k07_sawayama.k780FocusMe = (rt, W) => !!(W?.g?.count && rt.player?.u?.alive);
}
// 12/25 01:55 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 0145：締め 688秒の後の逆寄せの波十二人が本人へ寄せても 74→50→40→50m で止まり、
//   その間に味方に 12→5 人まで削られて本人の討0 のまま次へ移った＝任務を本人がやらずに済む）：波の組は本人でない兵の刃を三割五分に（共通の npcTakeMult・段の nt と同じ口）、
//   寄せる先（anchor）を三秒ごとに本人の辺りへ（越前と同じ手）。数・強さ・本人の刃・描く物は同じ・?k1225k07wv=0 で前
if (!/[?&]k1225k07wv=0\b/.test(globalThis.location?.search || '')) {
  const wt0 = k07_sawayama.k780WaveTick;
  k07_sawayama.k780WaveTick = function (rt, W, dt) {
    const r = wt0?.call(this, rt, W, dt);
    if (!W?.g || W.g.routed || !(W.g.count > 0)) return r;
    if (!W._k07wv) { W._k07wv = true; W.g.npcTakeMult = 0.35; }
    if ((W._k07wvT = (W._k07wvT || 0) - (dt || 0)) > 0) return r;
    W._k07wvT = 3;
    const p = rt.player?.u?.alive ? rt.player.u.pos : null;
    if (p) W.g.anchor = { x: p.x, z: p.z };
    return r;
  };
}
export { k07_sawayama };
export default k07_sawayama;
// 11/21 22:15 UTC クラウド sawayama 持ち主（K582・act bot 携帯の見なし 二秒の足跡）：段2で尾根の上 (48,-104) から生き残りの避け（退・避）が
//   三の丸の南の塀の外を西へ回り (-12,-106)、二の丸の下の段の守りの中 (-8,-84) へ出て倒れた（段2 で負け）。段2の避けの一歩は、
//   三の丸の南の外（z<-117・x<20）と西の外（x<-12）へ、さらに西へ踏み込む向きを選ばない（東へ戻る一歩は許す）
k07_sawayama.botRetreatStepAllowed = (b, step) => {
  const dp = b.flags.dp;
  // 12/25 07:00 UTC クラウド 佐和山の一時間の持ち主（act bot --mobile 0612〔失〕438秒：二の丸の下の段（dp.i 5）で気力切れの避けが
  //   三の丸の内を南東の隅 (10,-118) へ退き、塀の隅で二の丸の下の段の守りに囲まれて倒れた）。段3〜5 で三の丸の内にいる間は、
  //   南の塀の際（z<-113）へさらに南へ・東の塀の際（x>13・門の口の外）へさらに東へ踏む一歩を選ばない（隅へ追い込まれない・bot の手だけ）。?k1225k07cn=0 で前
  if (dp && dp.on && dp.i >= 3 && dp.i <= 5 && !/[?&]k1225k07cn=0\b/.test(globalThis.location?.search || '')) {
    const P = b.player.u.pos;
    if (P.x > -12 && P.x < 18 && P.z > -118 && P.z < -96) {
      if (step.z < -113 && step.z < P.z) return false;
      if (step.x > 13 && step.x > P.x && Math.abs(step.z + 106) > 3) return false;
    }
  }
  if (!dp || !dp.on || dp.i !== 3) return true;
  const deep = (step.x < 20 && step.z < -117) || step.x < -12;
  return !deep || step.x >= b.player.u.pos.x;
};
// 11/22 15:00 UTC クラウド sawayama 持ち主（K582・act bot 携帯の見なし 三本に一本 段5 で倒れた・11:25 の足跡）：本丸の門の坂で傷を受けると
//   共通の survive が坂の下（二の丸の側）の味方へ退かせ、坂を南へ背を向けて下り、背から石田の旗本に斬られ続けた。
//   段5 で門の坂 (-22〜8, -17〜-34) にいて五m 内に槍・侍・名のある将が居て命が四割五分より多い間は、背を見せて下らず構えて受ける
//   （真田丸・高遠と同じ botDuel の口。敵は弱めない・遊びは変えない）
k07_sawayama.botDuel = (b) => {
  const dp = b.flags.dp, u = b.player && b.player.u;
  // 12/12 19:55 UTC クラウド佐和山の一時間の持ち主（描かずの試し：移る段で侍屋敷の伏兵の槍足軽に寄られると、共通の survive が背を向けて退かせ、
  //   伏兵に付かれたまま侍屋敷を大手まで三十五秒逃げ回った）。移る段（dp.i 2）で侍屋敷の内にいて命が四割五分より多く、四m 内に同じ高さの敵がいれば受けて払う
  //   （払うのは sawayamaSteer の『北口払い』）。?k1212fh=0 で前
  if (dp && dp.on && dp.i === 2 && u && u.alive && u.hp > u.maxHp * 0.45 && !/[?&]k1212fh=0\b/.test(globalThis.location?.search || '')) {
    const P = u.pos;
    if (P.x > 74 && P.x < 116 && P.z > -26 && P.z < 26 &&
        b.army.units.some((e) => e.alive && !e.fleeing && !e.dying && !e.downed && !e.isStruct && !e.perch && e.team !== u.team && e.type !== 'gun' && e.type !== 'bow' && Math.abs(e.pos.y - P.y) < 1.5 && Math.hypot(e.pos.x - P.x, e.pos.z - P.z) < 4)) return true;
  }
  // 12/12 20:00 UTC クラウド佐和山の一時間の持ち主（act bot --mobile 1949 〔失〕927秒：宇多の段（dp.i 6）で本人が二の丸の上の段の門の内 (-8,-40) に
  //   四百五十秒立ち、鉄砲の傷106。描かずの試しで同じ所に置くと、二m 先の宇多の隊の足軽と向き合ったまま共通の survive が構えだけを続け、三十秒一度も突かなかった）。
  //   宇多の段で二の丸の上の段の門の前後 (-22〜8, -48〜-26) にいる時も、本丸の門の坂と同じく受けて払う。?k1212ud=0 で前
  const ud = dp && dp.on && dp.i === 6 && !/[?&]k1212ud=0\b/.test(globalThis.location?.search || '');
  // 12/27 22:50 UTC クラウド 佐和山の一時間の持ち主（K1497・act bot --mobile 描かず 2241 三本の足跡 POSLOG_X：名のある将 本人 0/3。宇多の命 456 は三本とも本人の刃で一度も減らず、
  //   減ったのは筋書きの息切れ（四割・二割五分・一割二分）だけ。2241-3 では宇多が尾根を z −五十八〜−六十九 まで下り、本人は命 100/100 のまま宇多の五〜九m で
  //   共通の survive の『避』を五十秒続けて一度も打ち込まなかった＝上の門の前後の箱 (z −48〜−26) の外だった）：宇多の段で、宇多が逃げずに本人の十m 内・同じ高さにいて
  //   本人の命が四割五分より多い間は、箱の外でも受けて立つ（試しの遊び手の頭だけ・宇多の命と強さ・遊びは同じ・?k1227k07ud2=0 で前）
  if (ud && u && u.alive && u.hp > u.maxHp * 0.45 && !/[?&]k1227k07ud2=0\b/.test(globalThis.location?.search || '')) {
    const U = b.army.units.find((e) => e.alive && e.team !== u.team && e.name === '宇多頼忠');
    if (U && !U.fleeing && Math.abs(U.pos.y - u.pos.y) < 2.5 && Math.hypot(U.pos.x - u.pos.x, U.pos.z - u.pos.z) < 10) return true;
  }
  if (!dp || !dp.on || (dp.i !== 8 && !ud) || !u || !u.alive || u.hp <= u.maxHp * 0.45 || (!ud && dp.cur?.k07Inside)) return false;
  const P = u.pos;
  if (P.x < -22 || P.x > 8 || P.z > -17 || P.z < (ud ? -48 : -34) || (ud && P.z > -26)) return false;
  return b.army.units.some((e) => e.alive && !e.fleeing && !e.dying && !e.downed && !e.isStruct && e.team !== u.team && e.type !== 'gun' && e.type !== 'bow' && Math.hypot(e.pos.x - P.x, e.pos.z - P.z) < 5);
};
// K674（11/26 Sanae）：本丸の後の続きの段（tokugawa_more2.js の k07_sawayama）は書いたが、act bot が本丸の前で時間切れか倒れ（三回中三回・足す前も倒れた）続きの段まで届かず未確認＝呼び出しは止めてある
import { moreSteps, MORE } from './tokugawa_more.js';
import { timeslipFieldK } from './timeslip_field.js';
import { tenshuK } from './props.js';
import { allyGroupK } from './bhelp.js';
// 続きの寄せは各段の開始時の居場所を中心にする。前の段から動いた後も、古い場所へ味方や敵を向かわせない。
MORE.k07_sawayama.followPlayer = true;
// 続きの五段は塀際の残兵で長引かないよう、一段七十五秒までとする。
// 敵を崩せなければ刻限切れとなり、勝手に達成にはしない。
MORE.k07_sawayama.limit = 75;
// 続きの敵を元の開始地点から遠い崖や塀の向こうに出すと、寄せ合えないまま刻限になる。
// 本丸の内なら広場の反対側、外なら開いた本丸の門へ続く二の丸の道に出す。
MORE.k07_sawayama.fromAt = (rt) => {
  const p = rt.player.u.pos;
  if (p.x > -24 && p.x < 4 && p.z > -18 && p.z < 16) {
    // 門際から広場の反対端へ出すと、塀を隔てて寄せ合えない。
    // 同じ本丸の内で、主人公から離れた側の開けた場所に出す。
    return { x: p.x < -10 ? -6 : -16, z: Math.max(-12, Math.min(10, p.z)) };
  }
  return { x: -8, z: p.z > -43 ? -52 : -34 };
};
// 12/12 08:40 UTC クラウド佐和山の持ち主（K582 搦手の段の時切れ・三本に一本）：本丸の頂は狭く、fromAt の所が画面に見えると
//   K153 の見えない所の探し（hideFrom0）が本丸の外の石垣の下や 95〜185m 先の坂の下を選び、hunt の組が登れず本人へ寄らないまま
//   進みの見張り（240秒）で負けた。鳥取と同じ hideLevel（高さの差四m 内・三十六m 内だけ。無ければ fromAt の所で画面から外れるのを待つ）。?k1212hl=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1212hl=0\b/.test(location.search))) MORE.k07_sawayama.hideLevel = true;
// 12/12 19:00 UTC クラウド佐和山の持ち主（K582 湖岸の段の時切れ・act bot 1430-2）：本人が本丸の内にいると、見えない所の探しが
//   本丸の東の隅櫓（hon_ne (0,-14)・hon_se (0,12)）の陰＝石垣の隅を選び、湖岸の残兵がそこで固まって本人が (-3,-16) から寄れず〔失〕。
//   本丸の内の出所は隅櫓の西（x≦-5）・南北の石垣から二m 内側へ戻す（本丸の外の出所はそのまま）。?k1212sk=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1212sk=0\b/.test(location.search))) MORE.k07_sawayama.clampFrom = (rt, p) => (p.x > -26 && p.x < 6 && p.z > -20 && p.z < 18 ? { x: Math.min(p.x, -5), z: Math.max(-13, Math.min(11, p.z)) } : p);
for (const row of MORE.k07_sawayama.rows) if (row.fight) {
  row.fight.limit = 75;
  row.fight.max = 75;
}
moreSteps(k07_sawayama, MORE.k07_sawayama);
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名
addMeisho(k07_sawayama, [['佐和山城の本丸', HON], ['大手', OTE], ['三の丸', SAN], ['西の丸', NISHI], ['太鼓丸', TAIKO], ['法華丸', HOKKE], ['搦手', KARAME]]);
