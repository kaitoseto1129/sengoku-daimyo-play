// ======================================================================
// 徳川編 1　伏見城の戦い（慶長五年 1600・七月十九日〜八月一日）　関ヶ原の戦いの最初の戦、死守の戦
// 筋書きの正：docs/chapter3_tokugawa.md の「1. 伏見城」、docs/battle_events_1101.md
// 徳川家康は会津征伐へ発つ前、伏見城を鳥居元忠に預け「死守せよ」と別れた。石田三成らが挙兵すると、
// 宇喜多秀家・小早川秀秋・島津義弘・長束正家ら西軍四万ほどが、千八百ほどの城を囲む。城は十日あまり持ちこたえたが、
// 甲賀衆の内応で松の丸から火を放たれ、本丸へ攻め入られる。元忠は最後まで戦って討死し、城は炎上して落ちた（落ちた刻を昼ごろとも夕とも伝える）。
// 勝利条件＝時間を稼ぎ、最後まで城を守って死ぬ（城は史実どおり落ちる。主人公は元忠の手勢として持ち場を守る）。
// 段：⓪七月十九日・打って出て長束と玄以の屋敷を焼く ①七月二十二日・三の丸の虎口で宇喜多勢 ②七月二十三日・大手の曲輪の島津勢 ③七月二十九日・二の丸の口へ回る
//     ④八月一日・松の丸の甲賀衆の内応と長束・小早川勢 ⑤本丸の口で元忠と最後まで ⑥雑賀孫一の鉄砲衆
// 11/4 AP〜AT：見せかけの軍勢と目の前の乱戦（addDistantArmy・addClash）を外し、城を囲む宇喜多・小早川・島津の陣も本物の兵に。
//   総大将の宇喜多秀家は南の外の本陣から出ない。旗は徳川・宇喜多・小早川・島津と、紋の確かでない家の丸だけ。兵の比 1800：40000。
//   手本と出所：docs/battle_refs/k01_fushimi.md
// 負け方：主人公が討たれる。持ち場が未達でも、経過時間だけでは落城させない。
// 向き：北が -z（本丸）、南が +z（大手）。西軍は南から攻め上る。
// 地形：国土地理院の標高（dem_fushimi.js・tools/dem.mjs の fushimi）。水平は実の 1/4、高さは 0.2 倍。
// ======================================================================
import { SHIME } from './shime_1231.js';
import { fujinRealN } from './fujin_layout.js';
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { isTouch as IMAC_TOUCH } from './touch.js';
import { demSample } from './dem.js';
import { sideGuard } from './guard_refill.js';
import DEM from './dem_fushimi.js';
import { nobori, kagaribi, hut, dorui, tawara, takataba, jinmaku, SOLIDS } from './props.js';
import { RANKS, ladderStep } from './state.js';
import { STAGES, stageNow } from './stages.js';
import { sfx } from './audio.js';
import { allyGroup, enemyGroup, nm, prewarmSteps } from './bhelp.js';
import { distToPolyline } from './world.js';
import { heightOf, buildCastlePlan, buildCastlePlanSteps, rectPoly } from './castle_plan.js';
import { setCastleMask } from './castle_mask.js';
const K1756B8_OFF = typeof location !== 'undefined' && /[?&]k1756b8=0\b/.test(location.search);
import { interiorBase, GATE_LIFT } from './yagura_inside.js';
import * as DP from './b_depth.js';
import { pruneFar } from './depth_reserve.js';
import { NAKA, nakaRoomAt } from './naka.js';
import { realCapOf } from './device_tier.js';
import { hiddenSpot, seenSpot } from './spawn_sight.js';   // 12/28 ⑨⑩の寄せの組む所（k01Born9）   // 11/28 K564 伏見の持ち主：携帯の本物の兵の上限
import { depthStart, depthTick, depthBot, depthJump } from './b_depth.js';
import { routeTools } from './b_k_route.js';
import { timeslipField } from './timeslip_field.js';
import { customFlag } from './b_inabayama.js';
import { revealName } from './battle_intel.js';
import { placePlayer, moveOrAsk, askThen } from './b_opening.js';
import { marchOpen } from './march_open.js';   // K474 進軍から始める
import { install as installYose, depthPlan as fushimiDepth } from './k01_fushimi/yose.js';   // 寄せ手の備の層・梯子・櫓の火・落城の締め（toku15 の 1）
import { isEn, addEn } from './i18n.js';
import { jikanHold } from './k780_jikan.js';
import { viaGoal, graphPick } from './michi_via.js';   // 12/26 始めの▼を櫓門の口へ（?michi2=0 か ?k1226k01=0 で前）
import { K01_VIA_NODES, K01_PATH } from './k01_fushimi/via_nodes.js';
import { routePick } from './route_pick.js';
import { FB, FB_HALF, FB_LIM } from './k01_fushimi/wide.js';   // 12/09 クラウドわ K834：城と大手の前は絵図のまま・その外の寄せ手の野だけ伸ばす（?k824=0 で前）
import { drainSteps } from './setup_steps.js';
import { installK } from './k01_fushimi/yose.js';
import { timeslipFieldK } from './timeslip_field.js';
import { hutK } from './props.js';
import { allyGroupK } from './bhelp.js';
// K516 英語版：英語の時だけ戦の字の英訳を読む（日本語の時は読まない・重さ0）
if (isEn()) { try { addEn((await import('./i18n_k01_fushimi.js')).default); } catch (e) {} }

// 12/26（tameshi_1226_l #3）：始め、▼が本丸の櫓門の石垣の向こうの大手の曲輪を指し、釦「大手の道へ向かう」を押さず真っすぐ歩くと石垣の袖で止まった。
//   ▼を消すと押さない人の行き先が無くなるので、通れる口を指す（歩いて大手の曲輪へ下りられる。釦・段・台詞は同じ）。
//   効かせるのは寄せ手の来る前と一つ目の持ち場の間と、移しの釦が出ている間だけ（後の段の▼は fushimiWay のまま）
const K1226K = !(typeof location !== 'undefined' && /[?&]k1226k01=0(&|$)/.test(location.search));
const K01_NET = graphPick(K01_VIA_NODES), K01_LINE = routePick(K01_PATH);
const K01_VIA = (rt, p, aim) => (Math.abs(p.x) < 4 ? K01_LINE : K01_NET)(rt, p, aim);

// ---- 場所（ゲームの座標） ----
const SAN = { x: 0, z: 32 };          // 三の丸（家忠・近正の持ち場。名護屋丸は別の曲輪で、遊びでは置いていない）。主人公の持ち場の始まり
const OTE = { x: 0, z: 70 };          // 大手の曲輪
const NI = { x: 0, z: -8 };           // 二の丸
const MATSU = { x: 34, z: -20 };      // 松の丸（内応の火の手が上がる）。本丸の北東（battle_learn。前は西に置いていた）
const HON = { x: 0, z: -46 };         // 本丸
const SOUTH = FB.fw(0, 150);       // 西軍の寄せ口
// 脱出の行き先：本丸の裏（北）の崩れた石垣から城の外へ（正門からは出ない）
const ESC = { x: 0, z: -86 };
const STAGE_DATES = { 0: ['七月二十二日', '宇喜多勢が大手へ寄せる'], 1: ['七月二十三日', '島津勢が三の丸へ乗り込む'], 3: ['七月二十九日', '総攻めが迫る。二の丸へ'], 6: ['八月一日　昼', '松の丸に内応の火'], 8: ['八月一日　夕', '本丸に火が回る'] };
// 城を囲む西軍の陣（宇喜多＝南の外・小早川＝西・島津＝南東・石田＝南西。石田は七月二十九日に着く）
// 毛利秀元（と吉川広家）＝東。寄せ手に加わった事は確か（ja.wikipedia・日本史ウィキコーパス）だが、取り付いた方角を示す史料は無く推定（11/6 布陣の照らし合わせで、毛利の陣が無かった）
const CAMPS = [[0, 178], [-96, 30], [92, 104], [-70, 150], [104, 22]].map(([x, z]) => FB.fw(x, z));   // 12/09 K834
// 七月十九日に城方が打って出て焼いた、長束正家・前田玄以の屋敷（大手の外の南西の町）
const YASHIKI = FB.fw(-30, 104);
const HOUSES = [[-36, 108, 0.2], [-24, 112, -0.1], [-34, 96, 0.1]].map(([x, z, r]) => [FB.wx(x), FB.wz(z), r]);
// 寄せ手が築いた築山（大筒を据えて城を撃つ）。大手の外の南
const TSUKIYAMA = FB.fw(22, 126);
// 太鼓の丸（上林竹庵の持ち場）：二の丸の東
const TAIKO = { x: -32, z: -6 };   // 位置を示す確かな図は無い。松の丸を北東へ移したので、二の丸の西に置く

// 裏口の外まで道を通す。中央で終えると脱出先が道から四十歩離れ、
// 案内の対象外になって天守や北の石垣へ直進し続けていた。
const ROUTE = [FB.fp([0, 160]), FB.fp([0, 130]), FB.fp([0, 100]), [0, 84], [OTE.x, OTE.z], [0, 60], [0, 46], [SAN.x, SAN.z], [0, 20], [0, 4], [NI.x, NI.z], [0, -20], [0, -34], [HON.x, HON.z], [0, -62], [ESC.x, ESC.z]];

const TORII = { flag: 'tokugawa' };
const WEST = { armor: 0x2c2a26, lace: 0x6a5a3a, flag: 'ukita' };
// 雑賀の鈴木家の八咫烏の旗（b_saika.js の雑賀衆と同じ絵。どちらが先に描いても同じ布になる）
function crowTex(...a) { return drainSteps(crowTexK(...a)); }
function* crowTexK() {
  return customFlag('yatagarasu', (g) => {
    g.translate(64, 84); g.scale(40, 40);
    g.beginPath(); g.ellipse(0, 0.05, 0.5, 0.36, -0.2, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(0.42, -0.36, 0.2, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(0.58, -0.42); g.lineTo(0.9, -0.34); g.lineTo(0.58, -0.28); g.closePath(); g.fill();
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(-0.1, -0.1); g.quadraticCurveTo(-0.5, -0.9 * (sd > 0 ? 1 : 0.8), -0.95, -0.55 + sd * 0.1); g.quadraticCurveTo(-0.55, -0.2, -0.2, 0.2); g.closePath(); g.fill(); }
    g.beginPath(); g.moveTo(-0.45, 0.2); g.lineTo(-0.95, 0.5); g.lineTo(-0.5, 0.36); g.closePath(); g.fill();
    g.lineWidth = 0.07;
    for (const dx of [-0.12, 0.04, 0.2]) { g.beginPath(); g.moveTo(dx, 0.35); g.lineTo(dx - 0.05, 0.85); g.stroke(); }
    g.fillStyle = '#e9e3d4'; g.beginPath(); g.arc(0.48, -0.4, 0.05, 0, Math.PI * 2); g.fill();
  });
}
const dress = (list, lk) => list.map((s) => ({ ...s, o: { ...lk, ...(s.o || {}) } }));

// 放置や段の保険時間では達成させない。持ち場へ本人が着き、
// 守る段は必要な在陣時間も満たしてから次へ移る。
// 11/17 クラウド K358：指示書（docs/fushimi_spec_1109.md）の長さは15分。開戦（begin）から七百六十秒を過ぎたら、守りの段は
//   寄せが出尽くして本人が当たれば六秒の在陣で済ます（まとめの枝の act bot で 1151 秒に延びた）
// 12/23 05 UTC クラウド 伏見の一時間の持ち主（K804 の12〜18分：act bot --mobile 描かず 0500 の3本＝611・649・706秒、どれも十二分に届かず。
//   伏見の締め（裏口から抜ける）は k780 の逆寄せを使わない（k01Ending）ので、斬り合いの持ち場⑤⑥⑧の持ちこたえる秒を延ばす（西 40→56・東 42→56・本丸 36→48）。
//   寄せの手・数・強さは同じ（持ち場に寄せ手が居ない時の次の手は前からある）。?k01dur=0 で前
const K01DUR = !(typeof location !== 'undefined' && /[?&]k01dur=0\b/.test(location.search));
const k01Late = (rt) => rt.flags.t0 != null && rt.t - rt.flags.t0 > 760;
function requirePresence(s, contactNames = null) {
  if (s.kind === 'rest') return s;
  s.idleAdvance = false;
  s.limit = Infinity;
  // 長く移動してから持ち場に着いた場合も、そこで実際に務めた時間を
  // 共通の任務判定へ渡す。経過時間の半分を現地で過ごす条件だけでは、
  // 防衛を終えても段が進まなくなる。
  s.didMission = (rt, C) => s.kind === 'fight'
    ? (C.k01FightInT || 0) >= 30
    : s.kind === 'hold' && !!C.k01Engaged &&
      (C.k01InT || 0) >= (k01Late(rt) ? 6 : (s.max - 35) * 0.45);
  // 共通の四分・七分の打ち切りでも未達の段を飛ばさない。
  // 在陣・接敵を待つ伏見では、刻だけで屋敷の放火や落城へ進めない。
  s.noHardCap = true;
  const tick = s.tick;
  s.tick = (rt, C, m, ctx, el, dt) => {
    const p = rt.player.u;
    // 11/17 クラウド K358（iMac n-kwatch の検品：455秒 本丸へ退く道に本人ひとり）：退く段では手勢が本人の後ろに付いて来る（一秒に一度、本人の所を寄り所にする）
    if (s.kind === 'move' && el >= (C.k01MineT || 0)) {
      C.k01MineT = el + 1;
      const M = rt.flags.mine;
      // 11/19 02:00 UTC クラウド持ち主（⑥写真 300秒「二の丸へ退く」：手勢が本人の後ろ＝カメラの外に付き、画には本人ひとりが坂を歩く）：
      //   「味方の後退を援護せよ」の通り、手勢は本人の五歩先（行き先の側）を退き、本人が殿になる。行き先まで八歩を切れば本人の所
      if (M && M.count && !M.routed && p.alive) {
        const to = C.goal, dx = to ? to.x - p.pos.x : 0, dz = to ? to.z - p.pos.z : 0, d = Math.hypot(dx, dz);
        M.stay = false; M.noAI = false; M.fixed = false; M.order = 'attack'; M.seekRange = 12;
        M.anchor = d > 8 ? { x: p.pos.x + dx / d * 5, z: p.pos.z + dz / d * 5 } : { x: p.pos.x, z: p.pos.z + 3 };
      }
    }
    // 11/18 夜50-13（act bot 416秒：味方の新手十人が松の丸の北東の隅 (44,−13) で行き先無しのまま一点に重なり止まった）：
    //   味方の新手が本人と別の曲輪にいる・石垣を隔てる時は、本人の所を寄り所にして寄せる（二秒に一度だけ見る）
    if (p.alive && el >= (C.k01FreshT || 0)) {
      C.k01FreshT = el + 2;
      for (const g of rt.army.groups) {
        if (g.team !== 0 || g.name !== '味方の新手' || !g.count || g.routed) continue;
        let x = 0, z = 0, n = 0;
        for (const u of g.units) if (u.alive && !u.gone) { x += u.pos.x; z += u.pos.z; n++; }
        if (!n) continue;
        const c = { x: x / n, y: rt.world.heightAt(x / n, z / n), z: z / n };
        if (Math.hypot(c.x - p.pos.x, c.z - p.pos.z) < 14 && !rt.army.wallBetween(p.pos, -1, c, false)) continue;
        // 11/18 07:40 クラウド持ち主（act bot 738秒：味方の新手十二人が本丸の石垣の南の外 (11,−29) で、内の本人へ真っ直ぐ寄せて一点に重なり止まった）：
        //   石垣を隔てる時は、口の外→口の内の順に寄り所を置く（本丸の口 (0,−34)・二の丸の奥の口 (0,−20)）
        g.stay = false; g.fixed = false; g.order = 'attack'; g.seekRange = 12; g.anchor = freshVia(c, p.pos) || { x: p.pos.x, z: p.pos.z + 3 };
      }
    }
    const d = C.at ? Math.hypot(p.pos.x - C.at.x, p.pos.z - C.at.z) : Infinity;
    // 平面の距離だけでは、石垣の下や塀の外からも持ち場を守った扱いになる。
    // 同じ高さの、壁を隔てていない場所まで本人が入る必要がある。
    // 後退・脱出は案内が消える八歩内まで戻る。守備用の広い輪を
    // 使うと、一度着いてから追い手に押し戻されても城外へ脱出した扱いになる。
    // 11/17 クラウド：二の丸の口の内 (0,2) は持ち場 (0,-6) から八歩ちょうどで、追い手と斬り合う bot が着いた扱いにならず止まった。口の線より内（9.5歩）なら着いた事にする（壁越しは下で外す）
    const radius = s.kind === 'move' ? 9.5 : (C.botRadius || 14) + 8;
    const onGround = C.at && d < radius && Math.abs((p.pos.y ?? 0) - (rt.world?.heightAt(C.at.x, C.at.z) ?? C.at.y ?? 0)) < 3;
    const inPlace = onGround && !rt.army.wallBetween(p.pos, -1, C.at, false);
    C.k01InPlace = !!(p.alive && inPlace && d < (C.botRadius || 14) + 8);
    // 味方が遠くで寄せ手を倒しただけでは、本人が敵と当たった事にしない。
    // 共通の段が残兵を崩す前に、本人まで寄せが届いたか覚える。
    // 口へ向かう途中で迎え撃った寄せも接敵として覚える。持ち場の
    // 輪の外で甲賀衆・長束勢を退けると、戻っても相手が残らず
    // 永久に段が終わらなかった。在陣時間と達成時の場所は別に確かめる。
    if (s.kind === 'hold' && !C.k01Engaged && p.alive && el >= (C.k01ContactT || 0)) {
      C.k01ContactT = el + 0.25;
      for (const g of C.groups) {
        if (contactNames && !contactNames.includes(g.name)) continue;
        // 目前で味方に押し返された寄せも、本人まで届いた敵。
        // 敗走・負傷の印が先に付くと接敵を永久に拾えなかった。
        // 走査の間に目前で討たれた兵も数える。消去済みの兵や、
        // 遠くの死体・石垣越しの戦闘では接敵した扱いにしない。
        for (const u of g.units) if (!u.gone && (u.alive || u.hp <= 0) &&
          Math.hypot(u.pos.x - p.pos.x, u.pos.z - p.pos.z) < 30 &&
          Math.abs((u.pos.y ?? 0) - (p.pos.y ?? 0)) < 3 &&
          !rt.army.wallBetween(p.pos, p.team, u.pos, false)) {
          if (contactNames) {
            // 二の丸は島津勢との接敵だけでは足りない。目標に書いた
            // 甲賀衆と長束勢を、それぞれ本人が受けた事を覚える。
            const seen = C.k01Contacts || (C.k01Contacts = {});
            seen[g.name] = true;
            C.k01Engaged = contactNames.every((name) => seen[name]);
          } else C.k01Engaged = true;
          break;
        }
      }
    }
    // 本人に寄せが届く前は、刻だけで敵の士気を削らない。
    // 波は全て出すが、接敵を待たずに残兵が崩れると達成条件を満たせなくなる。
    const holdEl = s.kind === 'hold' && !C.k01Engaged ? Math.min(el, s.max - 35 - 0.001) : el;
    // 接敵待ちでは共通の時計を止めるため、そちらの八秒ごとの
    // 寄せ直しも止まっていた。実際の経過で下知を更新し、
    // 別の曲輪の味方を追った組を、門を通って持ち場へ戻す。
    // 最初の接敵後も続ける。共通の寄せ直しは三十歩以内では
    // 狙いを解かず、門外の味方を追う後続が本丸へ入らなかった。
    // 11/18 クラウド見回り：二の丸の西の小早川勢は、石垣の上の鉄砲に撃たれて五秒で崩れ、本人の輪へ一人も来なかった。輪に届くまで崩さない
    if (s.kind === 'hold' && C.at && C.at.x === -14 && C.at.z === -7) for (const g of C.groups) {
      if (g.routed || !g.count || g._k01WestIn) continue;
      if (g.units.some((u) => u.alive && Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) < (C.botRadius || 12) + 4)) { g._k01WestIn = true; g.noRout = false; } else g.noRout = true;
    }
    if (s.kind === 'hold' && el >= (C.k01ApproachT || 0)) {
      C.k01ApproachT = el + 8;
      for (const g of C.groups) {
        if (g.routed || !g.count) continue;
        g.order = 'attack'; g.seekRange = 90; g.focus = null;
        const lead = g.units.find((u) => u.alive && !u.fleeing);
        let way = lead ? fushimiWay(rt.army, lead, C.at) : C.at;
        // 12/05 08:20 UTC クラウド伏見の一時間の持ち主（POSLOG 0805：⑩で段の組が本丸の口の外 (0,−29〜−33) の点へ八秒ごとに戻され、旗の本人の十五m 内が0のまま⑩が百六十四秒）：
        //   ⑨⑩で本丸の口の外の土橋に着いた組は、口を抜けた本丸の内 (0,−40) へ向ける（数と刃は同じ）
        if (lead && C.at.z < -45 && Math.abs(lead.pos.x) < 6 && lead.pos.z < -24 && lead.pos.z > -35) way = { x: 0, z: -40 };
        g.anchor.x = way.x; g.anchor.z = way.z;
      }
    }
    // 戦う段でも、別の曲輪の味方を追って持ち場から離れた寄せ手を戻す。
    // 敵を消したり刻だけで段を終えたりせず、本人が迎え撃てるようにする。
    // 12/05 04:15 UTC クラウド伏見の一時間の持ち主（POSLOG 0403-3：①の二番手は生まれてすぐ共通の組の頭（ai.js の seek）で探す広さ四十m 余りに広げられ、
    //   隅櫓の東の外の松平家忠を追って大手の外 (33,88) まで出た・段129秒）：段の spec.seekCap を書いた組は、毎コマその広さで止める（共通の ai.js は他の戦に効くので触らない）
    if (s.kind === 'fight') for (const g of C.groups) if (g.seekCap != null && g.seekRange > g.seekCap && !g.routed) g.seekRange = g.seekCap;
    if (s.kind === 'fight' && C.at && el >= (C.k01FightApproachT || 0)) {
      C.k01FightApproachT = el + 8;
      for (const g of C.groups) {
        if (g.routed || !g.count) continue;
        const c = g.center();
        if (!c) continue;
        // 門の外でも平面では三十歩以内になる。本丸の火の段などで
        // 石垣越しの敵を放置せず、口を通って持ち場へ寄せ直す。
        if (Math.hypot(c.x - C.at.x, c.z - C.at.z) <= 30 &&
          !rt.army.wallBetween({ x: c.x, y: rt.world.heightAt(c.x, c.z), z: c.z }, -1, C.at, false)) continue;
        // 12/05 04:05 UTC クラウド伏見の一時間の持ち主（POSLOG：①の二番手が探す広さ90で松の丸の甲賀衆 (31,−13) を追い、本人の居る三の丸から外れた）：段の spec.seekCap を守る
        g.order = 'attack'; g.seekRange = Math.min(90, g.seekCap ?? 90); g.focus = null;
        const lead = g.units.find((u) => u.alive && !u.fleeing);
        const way = lead ? fushimiWay(rt.army, lead, C.at) : C.at;
        g.anchor.x = way.x; g.anchor.z = way.z;
      }
    }
    // 12/05 07:50 UTC クラウド伏見の一時間の持ち主（POSLOG 0704：⑩元忠殿の旗で、段の敵 12〜34 が本丸の口 (0,−30) の味方と斬り合ったまま、
    //   旗の下の本人の十五m 内は約五十五秒 0〜1。全組を寄せ直す試し 0709 は倒れ1/3）：本人が旗の輪に居て十五m 内の敵が十秒いなければ、
    //   旗に近い組から九人までだけを一度だけ旗へ寄せ直す（数と刃は同じ・残りは口の味方と斬り合ったまま）
    // 12/05 08:15 UTC 同じ持ち主（POSLOG 0751-2：①東の隅櫓で先の島津勢を三の丸の味方が討ち尽くし、本人は櫓の前 (12,38) に敵0で二十五秒立った・討ち取り0）：
    //   本人が櫓の輪に着いていて先の組が尽きたら、二番手（梯子を続いて越えた島津勢）を四十四秒を待たずに出す（共通の whenClear・数と刃は同じ）
    if (s.kind === 'fight' && C.at && C.at.x === 16 && C.at.z === 38 && C.k01InPlace && C.later?.length) for (const w of C.later) w.whenClear = true;
    // 12/05 08:00 UTC 同じ持ち主（POSLOG 0751：⑨本丸 (2,−54) でも段の敵が本丸の口の外 (0,−32) に五十秒溜まり、二十m 奥の本人の十五m 内は 0・⑨は 83〜104秒）：⑨にも同じ寄せ直しを一度
    const k01PullKey = C.at && ((C.at.x === -4 && C.at.z === -49) || (C.at.x === 2 && C.at.z === -54) || (C.at.x === 1 && C.at.z === -47)) ? C.at.x + ',' + C.at.z : null;
    if (s.kind === 'hold' && k01PullKey && p.alive && inPlace && C.k01FlagPulled !== k01PullKey) {
      const pp = p.pos, near = C.groups.some((g) => g.units?.some((u) => u.alive && !u.fleeing && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 15));
      if (C.k01FlagIdleKey !== k01PullKey) { C.k01FlagIdleKey = k01PullKey; C.k01FlagIdle = 0; }
      C.k01FlagIdle = near ? 0 : (C.k01FlagIdle || 0) + (dt || 0);
      if (C.k01FlagIdle >= 10) {
        C.k01FlagPulled = k01PullKey;
        const live = (g) => g.units.filter((u) => u.alive && !u.fleeing);
        const gs = C.groups.filter((g) => !g.routed && g.count && live(g).length)
          .map((g) => { const c = g.center(); return { g, d: Math.hypot(c.x - C.at.x, c.z - C.at.z) }; })
          .sort((a, b) => a.d - b.d);
        let n = 0;
        for (const { g } of gs) {
          const us = live(g);
          if (n && n + us.length > 9) continue;
          n += us.length;
          g.order = 'attack'; g.focus = null; g.anchor.x = C.at.x; g.anchor.z = C.at.z;
          for (const u of us) if (u.target && u.target.team !== 1 && u.target !== p) u.target = null;
          if (n >= 9) break;
        }
      }
    }
    // 12/12 09:50 UTC クラウド伏見の一時間の持ち主（台帳 9575・act bot --mobile POSLOG 0648：⑨本丸で本人の二十五m 内に寄せ手十〜十三人が居るのに十m 内は0のまま
    //   ＝十五m の一度だけの寄せ直しが掛からない。侍大将の組は口の味方と斬り合い本人へ寄らない）：⑨だけ、本人が輪に居て十m 内（同じ高さ・塀を挟まない）の敵が八秒0なら、
    //   本人に近い組から六人までを本人の六m 前へ寄せ直す。十二秒おきに何度でも（数と刃は同じ・__apx.k01pull9=0 で前）
    // 12/12 10:40 UTC 同じ持ち主（09:50 の残り：bot が輪の西 (−8,−45) へ出ると inPlace が外れ掛からず、⑨の討ち取り 1・2・0）：
    //   輪に居なくても、本丸の内（持ち場の二十八m 内・同じ高さ）なら掛ける（__apx.k01pull9in=0 で輪の内だけ）
    const k01In9 = inPlace || (globalThis.__apx?.k01pull9in !== 0 && d < 28 && Math.abs((p.pos.y ?? 0) - (rt.world?.heightAt(C.at.x, C.at.z) ?? 0)) < 3);
    // 12/26 14:50 UTC クラウド伏見の一時間の持ち主（台帳 17208：act bot 1312 の3本とも⑨の本人の討ち0）：12/19 に持ち場を (2,−54)→(1,−47) へ移した時、
    //   この寄せ直しの鍵が '2,-54' のまま残り、⑨で一度も掛かっていなかった。今の持ち場でも掛ける。あわせて、本人の六m 内（同じ高さ・塀を挟まない）に
    //   居ながら脇の味方と斬り合う寄せ手を、四秒ごとに二人まで本人へ向け直す（数と刃は同じ・__apx.k01tgt9=0 で前）
    if (s.kind === 'hold' && (k01PullKey === '2,-54' || k01PullKey === '1,-47') && p.alive && k01In9 && globalThis.__apx?.k01pull9 !== 0) {
      const pp = p.pos, py = pp.y ?? 0;
      if (globalThis.__apx?.k01tgt9 !== 0 && el >= (C.k01Tgt9T || 0)) {
        C.k01Tgt9T = el + 4;
        let onMe = 0; const cand = [];
        for (const g of C.groups) for (const u of g.units || []) {
          if (!u.alive || u.fleeing || u.isStruct || Math.abs((u.pos.y ?? 0) - py) >= 3) continue;
          const dd = Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z);
          if (dd >= 6) continue;
          if (u.target === p) onMe++; else if (!rt.army.wallBetween(pp, p.team, u.pos, false)) cand.push([dd, u]);
        }
        cand.sort((a, b) => a[0] - b[0]);
        for (const [, u] of cand) { if (onMe >= 2) break; u.target = p; u.moveTo = null; u.aiT = 1.5; onMe++; }
      }
      // 12/26 18:15 UTC クラウド伏見の一時間の持ち主（act bot 1804 POSLOG 670〜757秒：⑨の本丸で本人は命100・気力100 のまま九十秒、二十五m 内に寄せ手17〜38 が
      //   居るのに本人へ来る者0＝十m 内に脇の味方と斬り合う寄せ手が一人でも居ると「近い」と見て寄せ直しが掛からなかった）：
      //   「近い」は十m 内で本人を狙う寄せ手だけにする（数と刃は同じ・__apx.k01idle9t=0 で前）
      const k01OnlyMe = globalThis.__apx?.k01idle9t !== 0;
      const close = C.groups.some((g) => g.units?.some((u) => u.alive && !u.fleeing && (!k01OnlyMe || u.target === p) && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 10 && Math.abs((u.pos.y ?? 0) - py) < 3));
      C.k01Idle9 = close ? 0 : (C.k01Idle9 || 0) + (dt || 0);
      //   ただし本人の命が六割を切った時と、十五m 内に寄せ手が八人を超える時は寄せ直さない。寄せ直す組も七人以上の組は外す（act bot 1812：⑨で十一人の先手の備まで寄り命68→0）
      const k01Crowd9 = k01OnlyMe && (p.hp < p.maxHp * 0.6 || C.groups.reduce((a, g) => a + (g.units || []).filter((u) => u.alive && !u.fleeing && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 15).length, 0) > 8);
      if (C.k01Idle9 >= 8 && el >= (C.k01Pull9T || 0) && !k01Crowd9) {
        C.k01Pull9T = el + 12; C.k01Idle9 = 0;
        const live = (g) => g.units.filter((u) => u.alive && !u.fleeing);
        const gs = C.groups.filter((g) => !g.routed && g.count && live(g).length)
          .map((g) => { const c = g.center(); return { g, d: Math.hypot(c.x - pp.x, c.z - pp.z) }; })
          .filter((o) => o.d < 40).sort((a, b) => a.d - b.d);
        let n = 0;
        for (const { g } of gs) {
          const us = live(g);
          if ((n || k01OnlyMe) && n + us.length > 6) continue;
          n += us.length;
          g.order = 'attack'; g.focus = null; g.anchor.x = pp.x; g.anchor.z = Math.min(-40, pp.z + 6);
          for (const u of us) if (u.target && u.target.team !== 1 && u.target !== p) u.target = null;
          if (n >= 6) break;
        }
      }
    }
    // 隅櫓・破城隊の主力を退けても、壁際の残兵だけで止めない。
    // 本人が持ち場におり、後続が尽き、六割以上を崩した時だけ
    // 長く残った敵を退かせる。刻だけでは達成させない。
    let k01FightRepelled = false, k01FightReturn = false;
    if (s.kind === 'fight' &&
      el > s.max + 15 && !C.later?.length && !C.pend?.length && !C.groups.some((g) => g._dpFill) && C.nTot > 0) {
      let left = 0;
      // 敗走中・戦線を離れた負傷兵は、門を攻め続ける残兵に数えない。
      // 組の人数にはまだ含まれるため、六割を退けても救援が終わらなかった。
      for (const g of C.groups) if (!g.routed) for (const u of g.units)
        if (u.alive && !u.fleeing && !u.woundOut) left++;
      if (left <= C.nTot * 0.4) {
        k01FightReturn = true;
        k01FightRepelled = C.k01InPlace;
        if (k01FightRepelled) for (const g of C.groups) if (!g.routed && g.count) {
          g.noRout = false; g.morale = 0;
        }
      }
    }
    // 11/18 クラウド k365-cloud-09（描かずの通し・③三の丸の門）：敵は85人中6人まで減ったのに、本人が持ち場から少し離れた間は上の決まりに掛からず、
    //   討たれた兵の中で三十秒、残りの数人が崩れるのを待っていた（300秒の写真＝57/57 のまま立つだけ）。一割を切った残兵は、持ち場に関わらず七十秒で崩す
    if (s.kind === 'fight' && el > 70 && !C.later?.length && !C.pend?.length && !C.groups.some((g) => g._dpFill) && C.nTot > 0) {
      let left = 0;
      for (const g of C.groups) if (!g.routed) for (const u of g.units) if (u.alive && !u.fleeing && !u.woundOut) left++;
      if (left <= C.nTot * 0.1) for (const g of C.groups) if (!g.routed && g.count) { g.noRout = false; g.morale = 0; }
    }
    // 寄せが全部出た後、持ち場から六十歩より遠くへ迷い出た組は崩す。最後の防衛の「天守へ寄せる宇喜多勢」十五人が
    //   大手門の外 (15,92) に居残り、本人が元忠殿の旗の下に十二分立っても段が終わらなかった（11/11 クラウドす act bot）
    if (s.kind === 'hold' && C.at && C.waves && !C.waves.some((w) => !w.if || w.k01Required) && el > 20 && !(C.k01StrayT > el)) {
      C.k01StrayT = el + 2;
      for (const g of C.groups) {
        if (g.routed || !g.count) continue;
        // 甲賀衆・長束勢は両方と当たる事が必要。届く前に
        // この救済で退かせると、相手が消えて永久に終わらない。
        if (contactNames?.includes(g.name) && !C.k01Contacts?.[g.name]) {
          // 11/17 クラウド K358 act bot：長束勢が松の丸の内 (44,-12) で団子になって止まり、本人に届かず「二の丸の東を食い止めよ」が
          //   十分近く終わらなかった。本人が持ち場に立ち、段の長さ＋六十秒を過ぎても六十秒続けて来ない組は、当たった事にして崩す
          g._k01NoCome = C.k01InPlace && el > (s.max || 60) + 60 && !g.units.some((u) => u.alive && !u.fleeing &&
            Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) < (C.botRadius || 14) + 8) ? (g._k01NoCome || 0) + 2 : 0;
          if (g._k01NoCome < 60) continue;
          const seen = C.k01Contacts || (C.k01Contacts = {});
          seen[g.name] = true;
          C.k01Engaged = contactNames.every((name) => seen[name]);
          g.noRout = false; g.morale = 0;
          continue;
        }
        // 寄せて来る途中の組は崩さない。四十秒続けて遠いままの組だけ
        const far = g.units.every((u) => !u.alive || u.fleeing || Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) > 60);
        g._k01Far = far ? (g._k01Far || 0) + 2 : 0;
        if (g._k01Far >= 40) { g._k01WestIn = true; g.noRout = false; g.morale = 0; }
        // 11/13 MB二（見回り：act bot が「本丸で最後まで持ちこたえろ」で 354→1260 秒止まった。速回しで追うと、天守へ寄せる組が本丸の口の外 (13,-19) で
        //   攻めの号令のまま立ち止まり、十歩の内の本人に届かず、六十歩の内なので上の決まりでも崩れなかった）：持ち場の外で四十秒動かない組も崩す
        const still = g.units.every((u) => !u.alive || u.fleeing || (Math.hypot(u.vel?.x || 0, u.vel?.z || 0) < 0.25 && Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) > (C.botRadius || 14) + 4));
        g._k01Still = still ? (g._k01Still || 0) + 2 : 0;
        if (g._k01Still >= 40) { g._k01WestIn = true; g.noRout = false; g.morale = 0; }
        // 寄せが全部出て、段の長さ＋六十秒を過ぎても本人の輪に届かない残りの組は、本人が持ち場に立っている限り崩す（本丸の口の外で小さく動き続ける組で、上の二つの決まりに掛からず 600 秒止まった）
        if (C.k01InPlace && el > (s.max || 60) + 60 && !g.units.some((u) => u.alive && !u.fleeing && Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) < (C.botRadius || 14) + 8)) { g._k01WestIn = true; g.noRout = false; g.morale = 0; }
      }
    }
    // 持ち場に着く前に味方が寄せを討ち尽くした場合は、接敵を
    // 待つだけで段が止まる。まだ会っていない手を、持ち場へ再び寄せる。
    if (s.kind === 'hold' && C.k01InPlace && !C.k01Engaged && el > 45 && el >= (C.k01ReturnWave || 0)) {
      const missing = contactNames ? contactNames.find((name) => !C.k01Contacts?.[name]) : null;
      const pending = C.waves?.some((w) => !w.if || w.k01Required);
      const active = C.groups.some((g) => (!missing || g.name === missing) && !g.routed && g.units.some((u) => u.alive && !u.fleeing && !u.woundOut));
      // 同じ寄せが味方に倒され続けても、無限に新手を増やさない。
      // 再出撃は相手ごとに一度とし、届かなければ下の在陣による救済へ渡す。
      const returnKey = missing || '後続';
      const returned = C.k01Returned || (C.k01Returned = {});
      if (!pending && !active && !returned[returnKey]) {
        returned[returnKey] = true;
        const east = C.at.x === 8 && C.at.z === -7;
        const from = east ? { x: 21, z: -12 } : C.at.z < -40 ? { x: 0, z: -29 } : C.at.x < 0 ? { x: -20, z: -11 } : { x: 0, z: 88 };
        const name = missing || '持ち場へ寄せる後続';
        const flag = missing === '寝返った甲賀衆' || missing === '長束勢' ? 'maru' : C.at.x < 0 && C.at.z > -40 ? 'kobayakawa' : 'ukita';
        C.waves.push({ t: el, foes: () => k01CapList(rt, [keep(name, from, flag, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 6 }], { dmg: 0.22, seek: 30 })]) });
        C.k01ReturnWave = el + 45;
      }
    }
    // 混戦を避けて遅らせた必須の寄せは、最後の出番まで待つ。
    // 接敵を待つ間も後続の寄せは実際の経過で出す。守備の刻だけを
    // 止めると、後の波が出ず、接敵も段の完了も待ち続ける。
    if (s.kind === 'hold') C.waveElapsed = el;
    let finished = tick(rt, C, m, ctx, holdEl, dt);
    // 共通の段は残兵を追い続けるため、主力を退けた後は持ち場へ案内する。
    // 実際の完了と残兵の退却は、本人が持ち場へ戻ってから行う。
    if (k01FightReturn) C.goal = C.at;
    if (k01FightRepelled) finished = true;
    // 12/05 05:50 UTC クラウド伏見の一時間の持ち主（act bot --mobile POSLOG 0536：⑦「本丸へ退け」の口に着いた後、待ち伏せの残りが二の丸で逃げるだけなのに
    //   共通の「着いて二十五秒」まで本丸の口に敵0で立ち、続く⑧の静けさ十四秒と合わせ三十秒なにも起きなかった）：退く段は口の内に着き、
    //   二十m 内に逃げていない待ち伏せの兵が四秒いなければ次へ（待ち伏せの数と刃は同じ）
    // 12/27 13:05 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 描かず --speed=4 THREE_LOCAL POSLOG 1245 の3本：達成3/3 だが⑦「本丸へ退け」が
    //   着いた後 110〜150秒（1245-3 609→761秒 本人の討ち1・1245 619→731秒 討ち0）、口の外 (−1,−31) で敵0 のまま立った＝12/27 の sh15 で着きは口の十五m 内で
    //   消えなくなったが、この静けさの決まりは九・五m 内（inPlace）だけで、九・五〜十五m の間は段の上限まで待った）：殿の追い手を出して十五秒の後は、
    //   着きを残す同じ十五m 内で静けさ四秒なら、口の内の持ち場へピンと輪を戻して呼び入れ、内に入れば同じ決まりで次へ
    //   （口の外のまま次へ進むと⑧で門を閉めて本人が外に残る・11/18。追い手の数と刃・待ち伏せの決まりは同じ・__apx.k01shq=0 で前）
    const k01ShBand = !inPlace && C._k01sh === 2 && C.arrT != null && el > C.arrT && d < (globalThis.__apx?.k01sh2r ?? 15) && globalThis.__apx?.k01shq !== 0;
    if (s.kind === 'move' && C.arr && (inPlace || k01ShBand) && p.alive && !finished) {
      const pp = p.pos, foeNear = (C.groups || []).some((g) => g.units?.some((u) => u.alive && !u.fleeing && !u.isStruct && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 20));
      C.k01Quiet = foeNear ? 0 : (C.k01Quiet || 0) + (dt || 0);
      if (C.k01Quiet >= 4 && inPlace) finished = true;
      else if (C.k01Quiet >= 4 && !C.k01ShPin) { C.k01ShPin = true; rt.marker('dp', C.at, s.label || C.label || '持ち場', { h: 3 }); rt.zone('dp', C.at.x, C.at.z, s.r || 8); }
    }
    if (C.k01ShPin && inPlace && p.alive) { C.k01ShPin = false; rt.unmark('dp'); rt.unzone('dp'); }
    // 救援の敵が門や建物の向こうに残っても、持ち場に着いた後に
    // 所定の刻を過ぎても戦えば城の防衛は次の局面へ移る。倒し切れなかった時は
    // 時間切れとして扱い、残兵の数に応じた成否は共通の判定に任せる。
    // 長く道に迷ってから着いた時も、到着した瞬間に刻切れにせず、
    // 持ち場で戦う時間を残す。離れた間は数えない。
    if (s.kind === 'fight' && C.k01InPlace) C.k01FightInT = (C.k01FightInT || 0) + dt;
    if (s.kind === 'fight' && el > s.max + 45 && (C.k01FightInT || 0) >= 30 && C.k01InPlace && !C.later?.length && !C.pend?.length && !C.groups.some((g) => g._dpFill)) {
      // 負傷して戦線を離れた兵は、退けた人数に含める。
      // 共通の人数には残るため、壁の向こうの負傷兵で失敗にしない。
      let left = 0;
      for (const g of C.groups) if (!g.routed) for (const u of g.units)
        if (u.alive && !u.fleeing && !u.woundOut) left++;
      C.timeout = left > Math.max(4, (C.nTot || 0) * 0.4);
      finished = true;
    }
    // 残兵が別の曲輪で動けなくなると、共通の戦う段はその兵を
    // 行き先にし続ける。刻限後は持ち場へ戻し、到着してから判定する。
    if (s.kind === 'fight' && el > s.max + 45 && !C.later?.length && !C.pend?.length && C.at) C.goal = C.at;
    // 移動段の平面距離だけの到着を残さない。門の外で到着扱いに
    // なったり、追い手に押し戻された時は、改めて口を通って退く。
    // 到着の記憶が残ると、退く途中で追い手を追い続けてしまう。
    // 12/27 09:00 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 描かず 0839-2 POSLOG：⑦「本丸へ退け」で 583秒に口の内 (0,−40) に着き、殿の追い手（二の丸から追う島津勢）が
    //   口 (0,−37) に出て本人が門の外 (0,−34) で迎え撃つと着いた事が消え、ピンが戻って 539〜636秒の九十七秒 本人の討ち0のまま段が進まなかった）：
    //   殿の追い手を出した後（_k01sh 2）は、口の十二m 内で斬り合う間は着いた事を消さない（追い手の数と刃・段の終わりの決まりは同じ・__apx.k01sh2=0 で前）
    //   同じ日 09:15：直しの後の 0852 の1本で、追い手を追って口の十一〜十二m (−1,−31) に出た所で着きが消え百三十秒立った＝十五m に（__apx.k01sh2r=12 で十二m）
    if (s.kind === 'move' && !inPlace && !(C._k01sh === 2 && C.arr && d < (globalThis.__apx?.k01sh2r ?? 15) && p.alive && globalThis.__apx?.k01sh2 !== 0)) {
      // 12/19 23:55 UTC クラウド伏見の一時間の持ち主（act bot --mobile POSLOG 2339：⑦「本丸へ退け」で口 (−2,−37) に着いた後、追い手を避けて (−6,−33) へ四m 下がると
      //   着いた事だけ消え、ピンは着いた時に外したままだった＝行き先が無いまま百五十秒立ち、命53→14 まで追い手に削られた）：着いた事を消す時はピンと輪も戻す（?k1219pin=0 で前）
      if (C.arr && !(typeof location !== 'undefined' && /[?&]k1219pin=0\b/.test(location.search))) { rt.marker('dp', C.at, s.label || C.label || '持ち場', { h: 3 }); rt.zone('dp', C.at.x, C.at.z, s.r || 8); }
      C.arr = false; C.arrT = undefined; C.goal = C.at;
    }
    // 壁と高さを確かめた持ち場の輪は在陣・完了で共通にする。
    // 輪の外縁で戦い続けると在陣時間だけ増え、到着が記録されず止まっていた。
    if (p.alive && inPlace) C.present = true;
    // 共通の在陣時間は持ち場の三十歩外でも増える。一瞬だけ着いて
    // 離れた後、味方だけが敵を倒しても守り抜いた扱いにはしない。
    // 寄せ手が届く前の待ち時間は含めない。遅れて接敵した直後に
    // 敵が崩れても、それまで立っていた時間だけで守備達成にしない。
    // 11/17 クラウド K358（一戦が20分を超える・照らし直し recheck.md）：持ち場の輪の少し外（同じ曲輪・同じ高さ・壁越しでない二十四歩の内）で
    //   寄せ手と斬り合う間も「守った時」に数える。輪の内だけを数えると、斬り合いで押し出されるたびに本丸の段が百四十〜三百秒に延びた
    const k01Near = inPlace || (C.at && d < (C.botRadius || 14) + 24 && Math.abs((p.pos.y ?? 0) - (rt.world?.heightAt(C.at.x, C.at.z) ?? 0)) < 3 &&
      !rt.army.wallBetween(p.pos, -1, C.at, false));
    if (s.kind === 'hold' && C.k01Engaged && p.alive && k01Near) C.k01InT = (C.k01InT || 0) + dt;
    // 籠城は全滅させる任務ではない。接敵後に所定の刻を持ち場で
    // 守り、後続も出尽くしたら退く。士気を零にしても崩れない
    // 残兵が門外にいるだけで、無期限に次の下知を止めない。
    // 11/18 クラウド持ち主：空きの時だけ出る手（if 付き）は待たない。⑨の空きの手を百十二秒まで延ばしたら、段の終わりまで延びた
    // 12/05 05:00 UTC クラウド伏見の一時間の持ち主（act bot --mobile 3本：⑨本丸＋⑩元忠殿の旗が二段で146〜186秒＝守る刻 36・30秒に段の長さ＋5秒（刻＋40秒）の待ちが重なり、
    //   守る段はみな刻の二倍余りに延び一戦が675〜886秒）：接敵の後に持ち場で刻だけ守ったら、段に入って刻＋15秒で済ませる（守る刻・寄せの数と刃は同じ）
    if (s.kind === 'hold' && C.k01Engaged && !C.waves?.some((w) => !w.if || w.k01Required) &&
      (C.k01InT || 0) >= (k01Late(rt) ? 6 : s.max - 35) && el >= (k01Late(rt) ? 20 : s.max - 20)) finished = true;
    // 関所 2（11/10）：寄せが全部出て全部崩れた後も、本人が持ち場に立ち続けたら守り抜いた事にする。
    //   二の丸の西の小早川勢が石垣の外（太鼓の丸）で上林の手と斬り合ったまま崩れ、本人に届かず、段が十分以上終わらなかった
    // 甲賀衆・長束勢は両方との接敵が必須。この救済で接敵済みに替えない。
    // 共通の守備段は残兵二人以下・全員敗走も退けた扱いにする。
    // ここだけ全滅を待つと、接敵前に味方が主力を崩した段が終わらない。
    // 持ち場を離れたら待ち直し、必要な在陣時間も水増ししない。
    // 二の丸の東でも、両方の寄せが出て味方に退けられた後は、
    // 持ち場で守り続ければ進める。消えた敵との接触を待ち続けない。
    const k01NamedCleared = !contactNames || contactNames.every((name) =>
      C.groups.some((g) => g.name === name) && C.groups.every((g) =>
        g.name !== name || g.routed || g.count <= 2 || g.units.every((u) => !u.alive || u.fleeing)));
    if (s.kind === 'hold' && k01NamedCleared && !C.k01Engaged && p.alive && inPlace && d < (C.botRadius || 14) + 8 && C.waves && !C.waves.some((w) => !w.if || w.k01Required) &&
      C.groups.length && C.groups.every((g) => !g._dpFill && (g.routed || g.count <= 2 || g.units.every((u) => !u.alive || u.fleeing)))) {
      C.k01ClearT = (C.k01ClearT || 0) + dt;
      if (C.k01ClearT >= 12) C.k01Engaged = true;
    } else C.k01ClearT = 0;
    // 11/14 クラウドゆ act bot：本丸の段で本人が持ち場 (0,-45) に四百七十秒立ち続けても寄せが本人の三十歩・同じ高さに来ず、接敵の記憶が付かず 1260秒で切り上げ。
    //   寄せが全部出て段の長さ＋四十五秒、本人が持ち場に立つなら接敵した事にする（詰まらない決まり。甲賀衆・長束勢の段は除く）
    if (s.kind === 'hold' && !contactNames && !C.k01Engaged && p.alive && inPlace && d < (C.botRadius || 14) + 8 && C.waves && !C.waves.some((w) => !w.if || w.k01Required) && el > (s.max || 60) + 45) C.k01Engaged = true;
    // 11/17 K358 iMac n-kwatch：甲賀衆・長束勢の段（二の丸の東）だけ救いが無く、act bot は持ち場 (7,-7) に八百秒立ったまま 1260秒で打ち切り（寄せ手が本人まで来なかった）。
    //   寄せが全部出て段の長さ＋七十五秒、本人が持ち場に立ち続けたら、両方と当たった事にする（それまでは今までどおり接敵を待つ）
    if (s.kind === 'hold' && contactNames && !C.k01Engaged && p.alive && inPlace && d < (C.botRadius || 14) + 8 && C.waves && !C.waves.some((w) => !w.if || w.k01Required) && el > (s.max || 60) + 75) C.k01Engaged = true;
    // 到着した記憶だけでは足りない。屋敷を離れた後に味方が番兵を
    // 倒しても、遠くから火を掛けたり、次の持ち場へ進めたりしない。
    // 敵を追い払った後は持ち場へ戻す。無関係な敵を追って塀の上で
    // 止まる対策を、時間だけの自動達成にしてはならない。
    if (finished && C.at) C.goal = C.at;
    // 11/17 K358 iMac n-kwatch（詰まらない決まり）：持ち場の在陣と接敵の判定に本人が届かない時（塀・石垣の際）、段が八百秒を超えて止まり、
    //   act bot は四回とも1260秒で打ち切りの失敗だった（止まる段は回ごとに隅櫓・二の丸の東・元忠殿の旗と替わった）。どの段も百五十秒を超えたら先へ進める（三百秒では九段で二十分を超えた）
    // 11/18 クラウド kaito2（K365・全戦の一枚表）：百五十秒×九段＝千三百五十秒が打ち切り（1260秒）を越え、act bot が⑧で時切れの失敗（1049秒に⑧）。百二十秒に（九段で千八十秒）
    // 刻限でも守備の持ち場と接敵、必須の寄せを飛ばさない。
    const k01HoldReady = s.kind === 'hold' && inPlace && C.k01Engaged &&
      (C.k01InT || 0) >= (k01Late(rt) ? 6 : s.max - 35) && !C.waves?.some((w) => !w.if || w.k01Required);
    // 戦う段や退く段は、刻限だけで敵や行き先を飛ばさない。
    if (el > 120 && p.alive && k01HoldReady) return true;
    // 11/18 クラウド K358（指示書の15分）：段ごとの上限があっても段が十二あり、まとめの枝の act bot で 1260 秒の打ち切りになった。
    //   開戦から八百四十秒を過ぎたら、脱出の段（⑪）より前の段は一つずつ済ませて脱出へ進める（落城の筋は変えない）
    // 11/18 クラウドさ（act bot：前夜の場の後の開戦から八百四十秒で脱出に入っても、脱出と落城の場に百二十秒かかり一戦が1035秒＝十七分。指示書は十五分・CP5 脱出は十四分ごろ）：開戦から七百二十秒に
    // 11/18 クラウドさ（act bot 3回：七百二十秒の後に本丸の二段へ入ると三秒で済み、天守の前の最後の防衛の寄せが一人も来ないまま脱出になった）：
    //   本丸の二段（⑨⑩）だけは寄せが届く三十秒を残す（一戦は十四分ほどのまま）
    // 11/18 クラウド持ち主（act bot 881秒：「二の丸へ退け」(0,3) に四十秒・「本丸へ退け」(0,−37) に八十秒、口の内に立ったまま段が百二十秒の上限まで延び、本丸へ退くは〔失〕）：
    //   口の線より内の小さな輪（s.k01R）に二十秒いれば着いて退いた事にする（門の櫓の下で壁越しの判定が揺れ、着きの時が毎コマ戻っていた）
    if (s.kind === 'move' && s.k01R) {
      if (p.alive && onGround && d < s.k01R) C.k01MvT = (C.k01MvT || 0) + (dt || 0);
      else C.k01MvT = 0;
    }
    if (s.kind === 'move' && s.k01R && (C.k01MvT || 0) >= 20 && p.alive) { C.arr = true; C.present = true; return true; }
    // 裏口は案内が消える輪と共通の到着の輪に差がある。城外へ出て
    // 壁を隔てず二十秒留まった時も到着とし、脱出を止めない。
    if (s.kind === 'move' && rt.flags.dp?.i === 12) {
      C.k01EscapeT = p.alive && inPlace ? (C.k01EscapeT || 0) + dt : 0;
      if (C.k01EscapeT >= 20) { C.arr = true; C.present = true; return true; }
    }
    if (rt.flags.t0 != null && rt.t - rt.flags.t0 > 720 && (rt.flags.dp?.i ?? 99) < 11 && el > ((rt.flags.dp?.i ?? 0) >= 9 ? 30 : 3) && p.alive && k01HoldReady) return true;
    return p.alive && inPlace && finished && !!C.present && d < (C.botRadius || 14) + 8 && (s.kind !== 'hold' ||
      !!C.k01Engaged && d < (C.botRadius || 14) + 8 && (C.k01InT || 0) >= (k01Late(rt) ? 6 : (s.max - 35) * 0.45));
  };
  return s;
}

// ---- 地形：木幡山の丘。南は低く、北の本丸ほど高い ----
const XY = 4, SC = 0.2, C0 = demSample(DEM, 0, 0);
function base(x, z) {
  const n = (demSample(DEM, x * XY, z * XY) - C0) * SC;
  return 3 + Math.max(-3, n) + 0.2 * Math.sin(x * 0.07) * Math.cos(z * 0.06);
}
const lv = (cx, cz, up) => (b) => b(cx, cz) + up;
// 三の丸・二の丸・松の丸は踏み固めた土の平場にする（白い砂利の平場が真夏の日に照って、雪の曲輪に見えていた）
const PLAN = {
  mon: 'tokugawa', name: '伏見城', type: 'hirayama', year: 1600, gateSlope: 7, lifeNoFlags: true,
  stoneAllGaps: true, stoneSolid: 'player',   // 関所 2（11/10）：二つ目からの口でも石垣と塀を切り、塀の線に本人だけの当たりを置く（塀を抜けて歩けた・口の上に塀が続いていた。寄せ手まで止めると石垣の外に溜まって段が終わらなかった）
  kuruwa: [
    // 大手の曲輪も石垣（柵と逆茂木の囲いでは豊臣の伏見城の大手に見えず、三の丸の虎口の前に逆茂木が並んで見えた。critic60）
    { id: 'ote', name: '大手の曲輪', level: lv(0, 70, 0.4), wall: 'ishigaki', kind: 'san', poly: rectPoly(-22, 22, 60, 84), gapAt: [[0, 84], [0, 60]], gapW: 6, floor: false },
    { id: 'san', name: '三の丸', level: lv(0, 32, 2.5), wall: 'ishigaki', kind: 'ni', poly: rectPoly(-28, 28, 20, 46), gapAt: [[0, 46], [0, 20]], gapW: 5, floor: false },
    // 二の丸の東の口は松の丸と向かい合う（八月一日、寝返った甲賀衆がここを開けて二の丸へ入る。前は口が無く、甲賀衆が石垣の外に溜まって二の丸の西へ来なかった）
    { id: 'ni', name: '二の丸', level: lv(0, -8, 4.5), wall: 'ishigaki', kind: 'ni', poly: rectPoly(-24, 24, -20, 4), gapAt: [[0, 4], [0, -20], [24, -12], [-24, -12]], gapW: 5, floor: false },
    { id: 'matsu', name: '松の丸', level: lv(34, -20, 4.5), wall: 'ishigaki', kind: 'koshi', poly: rectPoly(26, 48, -32, -10), gapAt: [[26, -13]], gapW: 5, floor: false },
    { id: 'hon', name: '本丸', level: lv(0, -46, 6.5), wall: 'ishigaki', kind: 'hon', poly: rectPoly(-20, 20, -62, -34), gapAt: [[0, -34], [0, -62]], gapW: 5 },   // 北の口＝落城の時に主人公が抜ける、裏の崩れた石垣
    // 西の丸（内藤家長の持ち場）：本丸の西の一段低い曲輪
    { id: 'nishi', name: '西の丸', level: lv(-40, -52, 5.2), wall: 'ishigaki', kind: 'koshi', poly: rectPoly(-56, -26, -64, -40), gapAt: [[-26, -52]], gapW: 5 },
  ],
  // 曲輪の間を切る空堀（丘の城の伏見城。通る所だけ土橋を残す）。docs/battle_refs/k01_fushimi.md
  hori: [
    { kind: 'karabori', pts: [[-30, 53], [-7, 53]], w: 6, deep: 2.4 }, { kind: 'karabori', pts: [[7, 53], [30, 53]], w: 6, deep: 2.4 },
    { kind: 'karabori', pts: [[-30, 12], [-7, 12]], w: 6, deep: 2.6 }, { kind: 'karabori', pts: [[7, 12], [30, 12]], w: 6, deep: 2.6 },
    { kind: 'karabori', pts: [[-22, -27], [-7, -27]], w: 5, deep: 2.6 }, { kind: 'karabori', pts: [[7, -27], [24, -27]], w: 5, deep: 2.6 },
  ],
  koguchi: [
    // 櫓門は室内・通路と同じ形を保つ。固定の扉を含む別の門を重ねない。
    // 大手門：御香宮の表門（伝・伏見城の大手門）の薬医門の形
    { id: 'ote_s', name: '大手門', from: 'out', to: 'ote', kind: 'hira', at: [0, 84], rot: 0, w: 5, gate: 'yakui' },
    { id: 'ote_n', name: '大手の奥の木戸', from: 'ote', to: 'out', kind: 'hira', at: [0, 60], rot: 0, w: 5 },
    { id: 'san_s', name: '三の丸の虎口', from: 'out', to: 'san', kind: 'hira', at: [0, 46], rot: 0, w: 5, gate: 'yagura', noKit: true },
    { id: 'san_n', name: '三の丸の奥の口', from: 'san', to: 'out', kind: 'hira', at: [0, 20], rot: 0, w: 4.4 },
    { id: 'ni_s', name: '二の丸の口', from: 'out', to: 'ni', kind: 'hira', at: [0, 4], rot: 0, w: 4.4, gate: 'yagura', noKit: true },
    { id: 'ni_n', name: '二の丸の奥の口', from: 'ni', to: 'out', kind: 'hira', at: [0, -20], rot: 0, w: 4.4 },
    // 塀の隙間だけでは切岸が残る。東西からの寄せにも坂を通す。
    { id: 'ni_e', name: '二の丸の東の口', from: 'out', to: 'ni', kind: 'hira', at: [24, -12], rot: Math.PI / 2, w: 5 },
    { id: 'ni_w', name: '二の丸の西の口', from: 'out', to: 'ni', kind: 'hira', at: [-24, -12], rot: Math.PI / 2, w: 5 },
    { id: 'matsu_w', name: '松の丸の西の口', from: 'matsu', to: 'out', kind: 'hira', at: [26, -13], rot: Math.PI / 2, w: 5 },
    { id: 'hon_s', name: '本丸の口', from: 'out', to: 'hon', kind: 'hira', at: [0, -34], rot: 0, w: 4.4, gate: 'yagura', noKit: true },
    // 隙間だけでは切岸が急なまま残る。門を建てず、崩れた石垣の
    // 通り道にも他の口と同じ坂を作って城外へつなぐ。
    { id: 'hon_n', name: '本丸の裏口', from: 'hon', to: 'out', kind: 'hira', at: [0, -62], rot: 0, w: 5 },
  ],
  // 門へ寄る敵を横から撃つ二重の隅櫓（三の丸の表・本丸の表の角）
  yagura: [
    { id: 'san_w', kind: 'sumi', at: [-24, 42] }, { id: 'san_e', kind: 'sumi', at: [24, 42] },
    { id: 'hon_w', kind: 'sumi', at: [-16, -38] }, { id: 'hon_e', kind: 'sumi', at: [16, -38] },
  ],
  // 本丸の北西に五重の天守（慶長二年の木幡山の天守。落城で焼けた）
  lordSeat: { kind: 'tenshu', at: [-9, -53], b: 9, floors: 5, base: 4, name: '天守', where: '本丸の天守' },
  paths: [{ id: 'ote', kind: 'ote', pts: ROUTE.slice(2) }],
};
let HEIGHT_FN = null;
function height(x, z) { if (!HEIGHT_FN) HEIGHT_FN = heightOf(PLAN, FB.k > 1 ? (x, z) => { const q = FB.fu(x, z); return base(q.x, q.z); } : base, 3); return HEIGHT_FN(x, z); }   // 12/09 K834：城の外の起伏は前の式を写しで読み戻す

// 門下は通し、梁・渡櫓・屋根へ視点だけが入り込むのを防ぐ。
// 部品の隙間や描画の間引きに依存せず、伏見の三つの櫓門を囲う。
function fushimiGateCamera(W, walls = []) {
  const previous = W.cameraBlockFraction;
  const boxes = PLAN.koguchi.filter(g => g.gate === 'yagura').flatMap(g => {
    const [x, z] = g.at, rot = g.rot || 0, w = g.w || 5;
    const y = interiorBase(W, x, z, w + 5.6, 4.2, rot);
    const gate = { x, z, y, c: Math.cos(rot), s: Math.sin(rot) };
    return [{ ...gate, hw: (w + 5.6) / 2, hz: 2.1, low: 3.325 + GATE_LIFT, high: 6 + GATE_LIFT },
      { ...gate, hw: (w + 7.2) / 2, hz: 2.8, low: 6 + GATE_LIFT, high: 7.9 + GATE_LIFT }];
  });
  // 束ねた石垣と土塀は、門の箱だけでは視点を止められない。
  // 実際に建てた塀の線を使い、開口を塞がずに裾から瓦まで遮る。
  // 組み立て時だけ箱を作り、毎コマの形の拾い直しを避ける。
  for (const w of walls) {
    if (w.k !== 's' || !w.playerOnly || !Number.isFinite(w.yTop)) continue;
    const dx = w.bx - w.ax, dz = w.bz - w.az, len = Math.hypot(dx, dz);
    if (len < 0.01) continue;
    // dobei の棟瓦は塀の足元から 2.705m。yTop は足元から
    // 2.25m なので、0.25m だけでは棟の上部が判定からはみ出す。
    // 瓦の厚みまで覆い、終盤に横を向いても瓦の中へ入れない。
    boxes.push({ x: (w.ax + w.bx) / 2, z: (w.az + w.bz) / 2, y: w.yTop,
      c: dx / len, s: -dz / len, hw: len / 2, hz: 1.1, low: -9.5, high: 0.6 });
    // 土塀より下は、天端の石敷きと外へ反った石垣の裾まで覆う。
    // 塀の幅だけでは、張り出した石の中まで視点が入ってしまう。
    // 高い所の幅と門の開口は広げず、通れる所を塞がない。
    boxes.push({ x: (w.ax + w.bx) / 2, z: (w.az + w.bz) / 2, y: w.yTop,
      c: dx / len, s: -dz / len, hw: len / 2, hz: 2.8, low: -9.5, high: -1.9 });
  }
  W.cameraBlockFraction = function (from, to) {
    let hit = previous?.call(this, from, to) ?? null;
    for (const g of boxes) {
      let enter = 0, exit = 1;
      const ax = from.x - g.x, az = from.z - g.z;
      const dx = to.x - from.x, dz = to.z - from.z;
      for (let axis = 0; axis < 3; axis++) {
        const a = axis === 0 ? ax * g.c - az * g.s : axis === 1 ? from.y - g.y : ax * g.s + az * g.c;
        const d = axis === 0 ? dx * g.c - dz * g.s : axis === 1 ? to.y - from.y : dx * g.s + dz * g.c;
        const low = axis === 0 ? -g.hw : axis === 1 ? g.low : -g.hz;
        const high = axis === 0 ? g.hw : axis === 1 ? g.high : g.hz;
        if (Math.abs(d) < 1e-8) { if (a < low || a > high) { exit = -1; break; } }
        else {
          const t0 = (low - a) / d, t1 = (high - a) / d;
          enter = Math.max(enter, Math.min(t0, t1));
          exit = Math.min(exit, Math.max(t0, t1));
        }
        if (enter > exit) break;
      }
      if (enter <= exit && (hit === null || enter < hit)) hit = enter;
    }
    return hit;
  };
}

const { way: routeWay } = routeTools(ROUTE, 'k01');
// 道の曲がり角は 1.5 歩まで寄らないと次へ移らないのに、着いたと見なす輪が 2 歩だった。
// 曲がり角の 2 歩手前（三の丸の虎口・大手の曲輪の口）で、遊ぶ頭が「着いた」と立ち止まり続けた（11/5 描いて遊んで見つけた）
// 曲輪の内か（塀・柵の線から一歩内）
// 12/01 K738 stall_kick 係 Mac（伏見 alloc_prof の上位 fushimiWay・30コマ 3.5MB）：some の閉包を毎回作らず番号読み（同じ式・同じ答え）
const inKuruwa = (x, z) => { const K = PLAN.kuruwa; for (let i = 0; i < K.length; i++) { const k = K[i]; if (x > k.poly[0][0] + 1 && x < k.poly[1][0] - 1 && z > k.poly[0][1] + 1 && z < k.poly[2][1] - 1) return true; } return false; };
// 曲輪の四角の内か（x0..x1・z0..z1 の向きを問わず、縁から m 歩まで）。前は曲輪ごとに閉包 inside を作っていた
const k01Inside = (px, pz, m, x0, z0, x1, z1) => px > Math.min(x0, x1) - m && px < Math.max(x0, x1) + m && pz > Math.min(z0, z1) - m && pz < Math.max(z0, z1) + m;
// 城の外（曲輪の脇）から曲輪の内へ向かう者は、塀を回って大手門の前（z=96）から入る。
//   島津勢を追って大手の曲輪の東の柵の外へ出た主人公が、柵の角に突っかかったまま二の丸へ戻れず、八月一日を一人で外で過ごした
// 11/22 09:50 UTC クラウド伏見の持ち主（K582 act bot --mobile 日本語3本に1本：⑩で本人が本丸の口の外 (−8,−33) に居て、天守へ寄せる組が
//   本人の十四m 南（背）に湧き、⑨の残りと挟まれ命八十一から七秒で倒れた）：本人が本丸の口の外（z>−36）に居る時だけ、湧く所を二十m 南に（数と刃は同じ）
function k01Lead(rt) { const z = rt.player?.u?.pos.z ?? -99; return z + (z > -36 ? 20 : 14); }
// 12/12 07:55 UTC クラウド伏見の一時間の持ち主（K781・act bot --mobile POSLOG 0737：⑩元忠殿の旗の 553〜602秒、本人が天守 (−9,−53) の北の陰 (−8,−59) に立ち、
//   天守へ寄せる組は本人の十四m 南（旗の前の元忠の本陣 (−2,−44) の上）に湧いて本陣と斬り合うだけ＝本人の討ち取りは五十秒 8 のまま）：
//   本人が天守の北（z<−55）に居る時だけ、⑩の寄せは天守の陰の東か西（本人と同じ北の際・本人の十四m 横）から出す（数と刃は同じ）
function k01Spot10(rt, p) { const u = rt.player?.u; if (!u || u.pos.z > -55) return p; let x = u.pos.x + 14; if (x > 17) x = u.pos.x - 14; return { x: Math.max(-17, Math.min(17, x)), z: Math.max(-60, u.pos.z) }; }
// 旗は読み込みの時に一度だけ読む（fushimiWay は兵ごと・毎コマ呼ばれる）
const K01SE3 = !/[?&]k01se3=0(&|$)/.test(globalThis.location?.search || ''), K01SE4 = !/[?&]k01se4=0(&|$)/.test(globalThis.location?.search || '');
function fushimiWay(army, u, want) {
  const x = u.pos.x, z = u.pos.z;
  // 同じ曲輪の内では各兵の持ち場へ進む。中央の道へ戻すと、
  // 三の丸の東へ向かう兵まで門の中心へ集まり、横へ広がる途中で
  // また中央へ戻されていた。建物よけは共通の歩行処理に任せる。
  for (let ki = 0, K = PLAN.kuruwa; ki < K.length; ki++) {
    const k = K[ki], x0 = k.poly[0][0], z0 = k.poly[0][1], x1 = k.poly[2][0], z1 = k.poly[2][1];
    if (x > x0 + 1 && x < x1 - 1 && z > z0 + 1 && z < z1 - 1 &&
      want.x > x0 + 1 && want.x < x1 - 1 && want.z > z0 + 1 && want.z < z1 - 1) return want;
  }
  // 12/19 16 UTC クラウド 伏見の持ち主（act bot --mobile 1541-2：②破城隊の段の 352〜620秒、本人が三の丸の北西の角の外 (−29,47)＝石垣と空堀の間の細い帯に
  //   速0 のまま二百六十秒立ち、段が 233→799秒に延びた。描かずの探りで同じ所に置くと四十秒動かない＝曲輪の輪（二・二m の余り）の内と見て
  //   三の丸の虎口 (0,46) へ石垣の面に沿って真っすぐ向け、石垣に突っかかった）：本人がこの帯（三の丸の外・空堀の手前）に居て門の前へ向かう時は、
  //   先に石垣から離れて帯の真ん中 (z 48.8) へ出てから門の前へ寄せる（本人の案内だけ・?k1219strip=0 で前）
  if (u.isPlayer && globalThis.__apx?.k1219strip !== 0 && !/[?&]k1219strip=0\b/.test(typeof location !== 'undefined' ? location.search : '') &&
    z > 45.6 && z < 51 && Math.abs(x) > 4 && Math.abs(x) < 34 && want.z > 44 && want.z < 60 && Math.abs(want.x) < 8) {
    const q = u._k01Strip || (u._k01Strip = { x: 0, z: 48.8, botRadius: 0.8 });
    if (Math.abs(z - 48.8) > 0.9) { q.x = x - Math.sign(x) * 0.6; q.z = 48.8; } else { q.x = Math.sign(x) * 2; q.z = 48.8; }
    return q;
  }
  // 本丸へ入る時は空堀の土橋と南の口を順に通す。
  // 中央の道への距離が短い区間では共通の案内が直進を返し、
  // 斜めから来た寄せ手が空堀・本丸の石垣の脇で止まっていた。
  // 二の丸の内では先にそちらの口を出るので、空堀の北側だけで案内する。
  // 11/18 クラウド持ち主（act bot POSLOG 902秒：⑥で松の丸へ追って出た本人が、二の丸と松の丸の間の狭い隙 (25,−23) に七十秒、⑦で (25,−27) に百三十秒突っかかった。
  //   東の口 (25,−12) へ隙を真っすぐ・本丸の口へ西へ真横に向かい、二の丸の北東の角と空堀の端に当たっていた）：隙からは空堀と本丸の石垣の間 (−31) へ北に出て西へ回す
  if (x > 22.5 && x < 27.5 && z < -20.5 && z > -33.5 && want.x < 22 && want.z < 4 && want.z > -62) {
    const q = u._k01Gap || (u._k01Gap = { x: 0, z: 0, botRadius: 1 });
    // 11/18 21:00 UTC クラウド持ち主（描かずの歩き：x=24.9 の筋は z=−22.7〜−33.1 の袋で、西・北・南は当たりに止められ、東の松の丸へだけ抜けられる。
    //   act bot は⑤で (25,−30) に五十秒立った）：袋の内（x>24.4）からは東の松の丸の内 (28.5, 同じ z) へ出し、松の丸の口から二の丸へ回す（下の松の丸の案内）
    if (x > 24.4) { q.x = 28.5; q.z = Math.max(-30, Math.min(-14, z)); return q; }
    if (z > -29.8) { q.x = Math.min(x, 24.2); q.z = -31; } else { q.x = 0; q.z = -31; }
    return q;
  }
  // 同じ時：空堀の北から二の丸へは、空堀の土橋 (x=0) と二の丸の奥の口 (0,−20) を通す（真っすぐだと二の丸の北の石垣に当たる）
  if (z <= -20.5 && z > -33.5 && Math.abs(x) < 22.5 && Math.abs(want.x) < 23 && want.z > -19.5 && want.z < 4) {
    const q = u._k01NiN || (u._k01NiN = { x: 0, z: 0, botRadius: 0.8 });
    q.x = 0; q.z = Math.abs(x) <= 1.5 ? -15 : Math.abs(x) <= 6 ? z : (z > -27 ? -22.5 : -31);
    return q;
  }
  // 11/22 09:10 UTC クラウド伏見の持ち主（K516・K582 英語の act bot POSLOG：⑥で松の丸の東 (51,−22) へ追って出た本人が南の低い所 (42,−46) へ下り、
  //   ⑦〜⑨の二百秒を本丸の東の外 (23,−35) に立ったまま（速0）、⑨で寄せ手に囲まれ倒れた）：描かずの歩きで、本丸の東の外の低い所の北の縁 z=−34.7 は
  //   x 23〜50 では上がれず（北の松の丸が一段高い）、x 52 から東でだけ北へ上がれる。下の脇の通りの案内（同じ x の −31 へ北に出す）は東では縁に止まる。
  //   本丸の東の外の低い所からは、先に東の上がり口 (54, 同じ z) へ出て、北の (54,−28) へ上がってから戻す
  if (x > 19.5 && x < 57 && z <= -34.2 && z > -66 && want.x < 50 && want.z < 4 && want.z > -62 && !inKuruwa(x, z)) {
    const q = u._k01Low || (u._k01Low = { x: 0, z: 0, botRadius: 1 });
    if (x < 51.5) { q.x = 54; q.z = Math.max(-44, Math.min(-37, z)); } else { q.x = 54; q.z = -28; }
    return q;
  }
  //   上がった後（松の丸の東の塀の外 x≧48.5）は、本丸へ真っすぐ向けると南西の縁から低い所へ下りてしまう（POSLOG 498〜512秒）。
  //   松の丸の北の塀の外 (45,−8.5) へ回し、下の松の丸の案内（二つの曲輪の間から二の丸の東の口・土橋）に渡す
  if (x >= 48.5 && x < 60 && z > -34.2 && z < -7.5 && want.z < -33 && want.z > -62 && Math.abs(want.x) < 22) {
    const q = u._k01Low || (u._k01Low = { x: 0, z: 0, botRadius: 1 });
    if (z < -9.5) { q.x = 54; q.z = -8.5; } else { q.x = 45; q.z = -8.5; }
    return q;
  }
  // 11/18 クラウドさ（act bot 2回：本丸の段で手当てに西の丸の味方へ下がった後、本丸の西の石垣と西の丸の間の通り (−23,−35〜−38) から
  //   本丸の口へ真横に向かい、本丸の石垣の角に百秒以上突っかかった）：本丸の東西の脇の通りからは、まず空堀と石垣の間 (同じ x, −31) へ北に出る
  // 11/22 15:00 UTC クラウド伏見の持ち主（K516・K582 英語の act bot --mobile POSLOG 1450：⑩で天守の前の北の際 (−16,−62) から旗 (−4,−49) へ戻る時、
  //   北の口 (0,−62) を通らず本丸の西の脇の通り (−21,−46) を南へ回って南の口の外 (−13,−33) へ出、寄せ手の中で命64→11 に削られ倒れた）：
  //   本丸の北（天守の前）からは、先に北の口の真ん中 (0, 外) へそろえてから口を通して内へ入れる
  // 11/22 16:00 UTC クラウド伏見の持ち主（K516・K582 英語の act bot --mobile POSLOG 1549：⑪で本丸の西 (−14,−44) から裏口へ向かう道が元忠の旗 (−4,−49) の脇を通り、
  //   旗へ群がる宇喜多の侍大将・新手・天守へ寄せる組の十余人に体で塞がれて (−4,−47) に五十秒、命78→0）：本丸の内から北の口の外へ抜ける時は、
  //   旗の群れを避けて同じ側の石垣沿い (±12, −57) を北へ上がり、北の口の前 (0,−59) へ回してから出す
  // 12/24 07:50 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 描かず 0739 の 789秒「前へ進もうとしても進めない」：⑪で天守の北の際 (−4,−59) から
  //   元忠の旗 (−4,−49) へ真っすぐ南へ向かう筋が天守（x −13.5〜−4.5・z −57.5〜−48.5）の北東の角を擦って止まった）：天守の北から南へは、
  //   東の半分なら天守の東の外 x=−2.5、西の半分なら西の外 x=−16.5 へ寄せてから下ろす（__apx.k01tenN=0 で前）
  // 12/24 14:40 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 描かず 1421 の 694秒「前へ進もうとしても進めない」：(−4,−59) から本丸の口そのもの (0,−34) へ向かう時、
  //   行き先が z<−36 でないためこの筋を外れて天守の北東の角を擦った）：行き先が本丸の口（z<−33）でも同じ筋を通す（__apx.k01tenN2=0 で前）
  if (globalThis.__apx?.k01tenN !== 0 && z <= -57 && z > -62.3 && x > -15.5 && x < -3 && want.z > -57.5 && want.z < (globalThis.__apx?.k01tenN2 === 0 ? -36 : -33) && Math.abs(want.x) < 19) {
    const q = u._k01TenN || (u._k01TenN = { x: 0, z: 0, botRadius: 0.8 });
    const sx = x >= -9 ? -2.5 : -16.5;
    q.x = sx; q.z = Math.abs(x - sx) < 0.8 ? -47.5 : z;
    return q;
  }
  if (Math.abs(x) < 19 && z > -61 && z < -36 && want.z < -64 && Math.abs(want.x) < 19) {
    const q = u._k01Out || (u._k01Out = { x: 0, z: -59, botRadius: 1 });
    // 11/28 07:20 UTC クラウド伏見の一時間の持ち主（?lang=en・--mobile の act bot 992秒：⑫で (−12,−47) に九十秒立ち、「裏口から城を抜けよ」が〔失〕）：
    //   西の筋 x=−12 は天守（lordSeat (−9,−53)・幅九＝x −13.5〜−4.5）の真ん中を通っていた。西は天守の外 x=−16.5 を北の際 (−59) まで上がり、
    //   天守の東 (x≧−4) からは東の筋 (12,−57) へ回す
    // 11/28 13:05 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 1248 の 907秒：⑫で本丸の南の際 (−11,−36) から西の筋へ向かう一点目 (−16.5,−36) が
    //   西の隅櫓（hon_w (−16,−38)・幅5.6＝x −18.8〜−13.2・z −40.8〜−35.2）の中にあり、櫓に当たって四十秒動けず島津勢に囲まれ倒れた）：
    //   櫓の高さ（z>−42）では、まず今の筋のまま北へ (−44.5) 上がってから西へ回す
    if (x < -4 && z > -58.5) {
      if (z > -42 && x > -13.5) { q.x = Math.min(x, -5); q.z = -44.5; }
      else { q.x = -16.5; q.z = x > -14 && z > -49 ? Math.max(z, -47.5) : -59; }
    }
    else if (z > -55.5) { q.x = 12; q.z = -57; } else if (Math.abs(x) > 1.5) { q.x = 0; q.z = -60; } else { q.x = 0; q.z = -64; }
    return q;
  }
  if (z <= -62.3 && z > -80 && Math.abs(x) < 19.5 && want.x > -19 && want.x < 19 && want.z < -35 && want.z > -61) {
    const q = u._k01North || (u._k01North = { x: 0, z: -64, botRadius: 0.8 });
    if (Math.abs(x) > 1.5) { q.x = 0; q.z = Math.min(z - 1, -63.5); } else { q.x = 0; q.z = Math.max(-58, want.z); }
    return q;
  }
  // 12/05 09:00 UTC クラウド伏見の一時間の持ち主（act bot --mobile 0835-2 の 556秒「前へ進もうとしても進めない」：⑪で本丸の南西の角の外 (−21,−36) から
  //   本丸の口そのもの (0,−34) へ向かう時、行き先が z<−35 でないためこの脇の通りの案内を外れ、角の石垣に押し付けた）：口そのもの（z<−33.5）へ向かう時も先に北の (−31) へ出す
  if (Math.abs(x) > 19.5 && Math.abs(x) < 30 && z <= -32.5 && z > -66 && want.x > -19 && want.x < 19 && want.z < -33.5 && want.z > -61) {
    const q = u._k01Side || (u._k01Side = { x: 0, z: -31, botRadius: 1 });
    q.x = Math.sign(x) * Math.max(21.5, Math.min(24, Math.abs(x))); q.z = -31;
    return q;
  }
  // 11/18 クラウドさ（act bot：④の静けさの間に共通の退避で二の丸の口の外 (−4,15) へ出、⑤で印「二の丸の西」へ真っすぐ向かって
  //   口の脇の石垣 (5,4) に四十秒突っかかった）：二の丸の南の土橋から内へは、先に口の真ん中 (0, z) へ揃えてから口を通す
  // 12/05 11:40 UTC クラウド伏見の一時間の持ち主（act bot --mobile 1100-3：⑥で本人が口の外の石垣の裾 (−6,4〜5) に七十五秒、行き先は口そのもの (0,4)）：
  //   口そのもの（z 3〜4.5）へ向かう時もこの案内に入れ、裾（|x| 1.5〜9・z<5.5）からは先に南 (同じ x, 6.6) へ下ろしてから口の前へ回す
  if (z > 3.2 && z < 20 && want.x > -23 && want.x < 23 && (want.z < 3 || (want.z < 4.5 && Math.abs(want.x) < 2.5)) && want.z > -19) {
    const q = u._k01Ni || (u._k01Ni = { x: 0, z: 0, botRadius: 0.5 });
    if (Math.abs(x) > 1.5 && Math.abs(x) < 9 && z < 5.5) { q.x = x; q.z = 6.6; return q; }
    // 11/18 21:00 UTC クラウド持ち主（描かずの歩き：二の丸の南東の角の外 (26.7,5.1) から口の前 (0,6.5) へ西へ向かうと、角の石垣の裾に止まって動かない）：
    //   角の外（|x|>24.5）では、先に裾より南 (同じ x, 8.6) へ下りてから西（東）へ回す
    if (Math.abs(x) > 24.5 && z < 8.2) { q.x = x; q.z = 8.6; return q; }
    q.x = 0; q.z = Math.abs(x) > 1 ? Math.max(6.5, Math.min(z, 12)) : 0;
    return q;
  }
  // 11/18 21:00 UTC クラウド持ち主（描かずの歩き：松の丸の内 (27.5,−30) から本丸へ西へ真っすぐ向け、松の丸の西の袋へ戻って足踏み）：松の丸の内（x≧24.4）は下の松の丸の案内に任せる
  if (z <= -22.2 && z > -35.2 && x < 24.4 && want.x > -19 && want.x < 19 && want.z < -35 && want.z > -61) {
    const q = u._k01Hon || (u._k01Hon = { x: 0, z: 0, botRadius: 0.5 });
    q.x = 0;
    // 11/17 クラウド K358：真ん中に揃ったら門の内の一点（-35.5・輪 0.5）でなく本丸の持ち場へまっすぐ。act bot が本丸の口の段差 (0,-34.5) で
    //   その一点に届かず百四十秒押し続け、「本丸へ退け」が終わらなかった（段が替わり持ち場を直に指すと七秒で入れた）
    // 12/28 13:30 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 描かず 1317-2 POSLOG 一秒刻み：⑦「本丸へ退け」の 560〜1261秒、本人が土橋 (−1.2,−23) に速0 のまま七百秒立ち任務失敗。
    //   戦の頭は毎回この案内の一点 (0,−23)（輪〇・五）へ goTo の輪一・五で向けており、真ん中から一〜一・五m の間では「着いた」と止まって、真ん中へ揃わず先へも進まなかった）：
    //   本人は真ん中から一・六m（呼ぶ側の輪一・五より広く、口の幅四・四の半分より狭い）の内なら揃ったと見て持ち場へ向ける（寄せ手の案内は同じ・__apx.k01hx=0 で前）。紙 docs/specs/k01_honguchi_1228.md
    const ax = u.isPlayer && globalThis.__apx?.k01hx !== 0 ? 1.6 : 1;
    q.z = Math.abs(x) > ax ? (z > -30 ? -23 : -31) : Math.max(-60, want.z);
    return q;
  }
  // 松の丸から二の丸へは、向かい合う東西の口を通る。
  // 中央の道から三十歩以上離れた甲賀・長束勢は道案内の対象外になり、
  // 口を開けただけでは二の丸の石垣へ真っすぐ進んで詰まっていた。
  if (x > 22 && x < 49 && z > -32 && z < -7 && want.x > -22 && want.x < 22 && want.z < 4) {
    const q = u._k01East || (u._k01East = { x: 0, z: -12, botRadius: 0.5 });
    // 松の丸の北の塀の外から z=-12 へ直進すると塀に突き当たる。
    // 新手が (29,-10) に重なった所。まず北西の角を回り、
    // 二つの曲輪の間から東の口へ入る。本丸へ向かう兵も同じ口を通す。
    if (z >= -10 && x > 25.5) {
      q.x = 25; q.z = Math.max(z, -8);
      return q;
    }
    // 曲輪の間（x=24〜26）へ押し出された兵も、まず口の正面へ
    // 揃える。斜めに x=20 へ向かうと、二の丸の口の脇の石垣に詰まる。
    // 11/18 クラウド見回り：松の丸の奥から同じ x のまま z=-12 の一本の線へ揃えると、東の塀の内（x=46〜48）に
    //   寝返った甲賀衆と長束勢が溜まって一点に重なり、一列に流れた（1m の内に最多6〜8人）。
    //   松の丸の奥（x>29.5）からは口の前 (28.5, 筋) へ斜めにまっすぐ向かう。筋は口の幅（5歩）の内で五つに分ける
    const gz = -12.3 + (((u.slot ?? 0) % 5) - 2) * 0.75;
    // 11/18 クラウド kaito2：口の前 (28.5) は奥への切り替え (29.5) から一歩しか無く、混んだ組は着いたと見て x=31 の手前で止まり、
    //   十七人が二十秒重なった（act bot 501秒）。行き先を切り替えの線より三歩内の口の際 (26.8) に置き、必ず線を越えさせる
    if (x > 29.5) q.x = 26.8;
    else q.x = Math.abs(z - gz) > 1 ? (x > 26 ? Math.max(29, x) : x) : 20;
    q.z = gz;
    return q;
  }
  // 11/18 19:50 UTC クラウド持ち主（act bot POSLOG 793秒・討ち取り6：⑥で味方を庇って二の丸の東の石垣の外 (27,3) へ出た本人が、
  //   持ち場 (8,−7) へ真っすぐ西へ向かい石垣の斜面に六十秒突っかかった（速0・寄0）。上の松の丸の案内は z<−7 だけ）：
  //   二の丸の東の外（松の丸の北）からは、二つの曲輪の間の x=25 の筋へ寄せてから南へ下り、東の口へ回す
  if (x > 24.5 && x < 45 && z >= -7 && z < 19 && want.x > -22 && want.x < 22 && want.z > -19 && want.z < 3) {
    // 11/18 21:00 UTC クラウド持ち主（act bot POSLOG 13分で6人：⑥の (27,3) に五十秒。描かずの歩きで x=25 の筋は二の丸の石垣の裾 (x≦26.7) の中で、
    //   松の丸の裾とも重なり通れない）：二の丸の東の外からは、南の角の裾の外 (同じ x, 8.6) へ下り、南の口から入る（上の南の土橋の案内へつなぐ）
    const q = u._k01NE || (u._k01NE = { x: 27, z: 8.6, botRadius: 0.6 });
    q.x = Math.max(x, 27); q.z = 8.6;
    return q;
  }
  // 太鼓の丸へ寄せた小早川勢も、西の口へ回して二の丸へ入れる。
  // 中央の道へ直進すると西の石垣（x=-24）に突き当たり、
  // 口を開けてあっても四方からの乗り込みに加われなかった。
  // 西の石垣は x=-24。すでに内側の兵まで外へ戻すと、
  // 口から外れた石垣へ向かってしまう。口の直前では横へ押し戻さず、
  // まず同じ x のまま口の正面へそろえる（東の口と同じ）。
  // 11/18 クラウド見回り：西の石垣の上（x=-24）の味方の鉄砲を狙う寄せ手は案内の外で、石垣の外の (-38,-20) に十五秒溜まって崩れた。石垣の上の相手も口へ回す
  if (x < -25 && x > -80 && z > -32 && z < 4 && want.x > -25 && want.x < 22 && want.z > -21 && want.z < 4) {
    const q = u._k01West || (u._k01West = { x: 0, z: -12, botRadius: 0.5 });
    const gz = -12 + (((u.slot ?? 0) % 5) - 2) * 0.75;   // 東の口と同じく、口の幅の内で五つの筋に分ける
    q.x = Math.abs(z - gz) > 1 ? (x < -26 ? Math.min(-29, x) : x) : -20;
    q.z = gz;
    return q;
  }
  // 01/02 12 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 描かず 1150-2 POSLOG：⑦「本丸へ退け」で手当てに三の丸の南東の外 (29,19) へ退いた本人が、
  //   七百秒 速0 のまま時間切れ。描かずの探りで▼の行き先を引くと (29,19〜23)→(0,20)（三の丸の縁二・二m の内と見て奥の口へ＝石垣の外を西へ擦る）、
  //   (31,19)→(31,97)（城の外から本丸へは大手門から入る＝北へ大回り）で、二つの間を行き来していた）：本人が三の丸の南東の外（石垣の外の低い帯）に居て
  //   南（二の丸・本丸）へ向かう時は、先に南の低い所 (同じ x, 14.5) へ下り、道（(0,14) から二の丸の口）へつなぐ（本人の案内と▼だけ・寄せ手は同じ・?k01se3=0 で前）
  // 01/02 15 UTC クラウド 伏見の一時間の持ち主（checklist 2928・2987：描かずの探りで、三の丸の東西の外（|x| 29〜33・z 19〜25）から二の丸・本丸へ向かう者の▼を
  //   一歩ずつ引くと、縁二・二m の内では奥の口 (0,20) へ石垣の線を擦り、一歩外（|x|>30.2）では大手門 (±31,97) へ北へ大回りして城を縦に抜けた（寄せ手も同じ・西も同じ）。
  //   se3 を東西の両方・三の丸の脇の帯の全部（z 15.5〜46）に広げる（本人と▼だけ。寄せ手にも掛けた形は重さの帳 ✕ 中央 +16%＝寄せ手が早く本丸へ着き斬り合いが増えた疑い・枝 claude/k01-se4-0102 の一つ目）：南へ下りて (±29〜31, 14.5) から道へつなぐ（?k01se4=0 で se3 のまま）
  if (u.isPlayer && (K01SE4 || x > 0) && K01SE3 && Math.abs(x) > 28.2 && Math.abs(x) < 40 && z > 15.5 && z < (K01SE4 ? 46 : 30) && want.z < 4 && Math.abs(want.x) < 24) {
    const q = u._k01SE3 || (u._k01SE3 = { x: 0, z: 14.5, botRadius: 0.8 });
    q.x = Math.sign(x) * Math.max(Math.abs(x), z > 30 ? 31 : 29); q.z = 14.5;
    return q;
  }
  // 関所 2（11/10）：石垣の上の塀に当たりを置いたので、曲輪の内から外の行き先へは、行き先に近い口を通って出す。
  //   大手の曲輪の北東の隅から三の丸の東の隅櫓へ真っすぐ向かい、塀の角に二十秒以上突っかかった
  for (let ki = 0, K = PLAN.kuruwa; ki < K.length; ki++) {
    const k = K[ki], x0 = k.poly[0][0], z0 = k.poly[0][1], x1 = k.poly[2][0], z1 = k.poly[2][1];
    if (!k01Inside(x, z, 2.2, x0, z0, x1, z1) || k01Inside(want.x, want.z, 2.2, x0, z0, x1, z1)) continue;
    let best = null, bd = Infinity;
    for (let gi = 0, GA = k.gapAt, gn = GA ? GA.length : 0; gi < gn; gi++) { const g = GA[gi]; const d = Math.hypot(g[0] - want.x, g[1] - want.z) + Math.hypot(g[0] - x, g[1] - z) * 0.5; if (d < bd) { bd = d; best = g; } }
    // 幅五歩の口の三歩手前で案内を解くと、脇の石垣へ斜めに
    // 進んでしまう。到着の輪より内まで口の中央へ案内する。
    if (!best) break;
    const q = u._k01Gate || (u._k01Gate = { x: 0, z: 0, botRadius: 1 });
    q.x = best[0]; q.z = best[1];
    // 11/17 クラウド：口の真ん中に着くと案内が解け、ほかの案内が曲輪の内へ戻して口の上で足踏みした
    //   （act bot が大手の北の口 (1,59)・三の丸の北の口 (-1,20) で十分止まった）。口に着いたら、口を抜けた外の四歩先へ出す。
    //   口の線を越えた後（曲輪の縁の外の二歩の内）も外へ出し続ける。越えた所で口の真ん中へ戻され、南北に足踏みした（三の丸の北の口 z=18.4）
    const ox = best[0] <= Math.min(x0, x1) + 0.5 ? -1 : best[0] >= Math.max(x0, x1) - 0.5 ? 1 : 0;
    const oz = ox ? 0 : (best[1] <= Math.min(z0, z1) + 0.5 ? -1 : 1);
    const past = ox ? (x - best[0]) * ox > 0 : (z - best[1]) * oz > 0;
    if (Math.hypot(best[0] - x, best[1] - z) < 1.6 || (past && Math.abs(ox ? z - best[1] : x - best[0]) < 2.5)) {
      q.x = best[0] + ox * 4; q.z = best[1] + oz * 4;
    }
    return q;
  }
  // 回り道は三の丸より南（大手の脇）の外だけ。前は二の丸と本丸の間の空堀の脇に立つ者まで大手門の前へ回され、
  //   本丸へ寄せる寄せ手が二の丸の北の石垣に溜まって、本丸の口へ一人も来なかった（11/7 描いて遊んで見つけた）
  // 大手の石垣の幅の内なら、道案内で土橋の中央へ戻す。
  // 土橋の脇（例 x=8,z=53）から南へ戻すと、大手の北の石垣に突き当たる。
  // 城外を回る者も、三の丸の幅（左右28歩）より外へ出てから南下する。
  // 関所 2（11/10）：曲輪の間の道（三の丸の門の前の土橋など）へ戻る時も同じ。塀に当たりを置いたので、大手の東の塀の外の角で突っかかった
  const onRoad = Math.abs(want.x) < 9 && want.z > 16 && want.z < 92;
  if (z < 92 && z > 16 && Math.abs(x) > 22 && !inKuruwa(x, z) && (inKuruwa(want.x, want.z) || onRoad)) {
    // 横へ回り切る境目は x=31、行き先は x=32。到着の輪が
    // 1.2歩だと x=30.8 で止まり、南へ折り返す条件に届かない。
    const q = u._k01Out || (u._k01Out = { x: 0, z: 0, botRadius: 0.5 });
    if (z >= 90) { q.x = 0; q.z = 97; }
    else if (Math.abs(x) < 31) { q.x = Math.sign(x) * 32; q.z = z; }
    else { q.x = x; q.z = 97; }
    return q;
  }
  const q = routeWay(army, u, want);
  if (q !== want) q.botRadius = 1;
  return q;
}
// 寄せ手の組：from から寄せる。旗はその家の紋（紋の確かでない長束・甲賀は丸。雑賀の鈴木孫一は八咫烏）
// 11/18 21:58 UTC クラウド持ち主（act bot POSLOG・寄せ手の位置：⑨⑩の本丸の二段で、本物の兵が上限に詰まり、段の寄せが持ち場の前 (0,−23) でなく
//   二の丸に立って待つ備 (−4,−8)・(12,−12) から三十六歩を歩いて来た。⑨の三十六秒の大半と⑩の全部を、本人の四十歩先の寄せ手を待って過ごし、
//   二段で討ち取り0）：本丸の二段の寄せを出す前に、本人から四十五歩より遠い名の無い兵（大手・三の丸に残る兵）を外して、寄せをその場に出す
// 12/28 クラウド 伏見の一時間の持ち主：⑨⑩の寄せを、口の近くの本人から見えない所へ組む（無ければ共通の道へ任せる）。?k01born9=0 で前
const K01_BORN9_OFF = typeof location !== 'undefined' && /[?&]k01born9=0\b/.test(location.search);
const K01_BORN9B_OFF = typeof location !== 'undefined' && /[?&]k01born9b=0\b/.test(location.search);
function k01Born9(rt, from) {
  // 12/28 16:00 UTC 同じ持ち主（前の回の照らし：組の居所が陣のまま＝hiddenSpot の foe 型は本人の八十五〜百八十五m 先しか返さず、口から百十m の内に無いので null→最後の関所で南の陣へ）：
  //   口の所 from から本人と反対の向き（城の外へ）に一〜八十m を辿り、画面に映らず（seenSpot）・歩けて・本人の二十m より遠い一番手前に組む（目の前には出さない）。無ければ前の hiddenSpot。?k01born9b=0 で前
  const ok = (q) => rt.world?.walkable?.(q.x, q.z) !== false && !(rt.world?.waterDepthAt?.(q.x, q.z) > 0.25);
  const P = rt.player?.u?.pos;
  if (!K01_BORN9B_OFF && P) {
    let dx = from.x - P.x, dz = from.z - P.z, L = Math.hypot(dx, dz);
    if (L < 2) { dx = 0; dz = 1; L = 1; }
    dx /= L; dz /= L;
    for (let k = 0; k <= 80; k += 6) for (const sh of [0, 8, -8]) {
      const q = { x: from.x + dx * k - dz * sh, z: from.z + dz * k + dx * sh };
      if (Math.hypot(q.x - P.x, q.z - P.z) >= 20 && ok(q) && !seenSpot(rt, q.x, q.z, 8)) { rt.flags._k01b9 = (rt.flags._k01b9 || 0) + 1; return q; }
    }
  }
  let f = null; try { f = hiddenSpot(rt, { x: from.x, z: from.z }, ok, true); } catch (e) { f = null; }
  if (!f || !Number.isFinite(f.x) || (P && Math.hypot(f.x - P.x, f.z - P.z) < 60) || Math.hypot(f.x - from.x, f.z - from.z) > 110) return null;
  return { x: f.x, z: f.z };
}
const roomy = (rt, ws) => ws.map((w) => ({ ...w, foes: (...a) => {
  const me = rt.player?.u, cap = (IMAC_TOUCH ? realCapOf(rt.def) : (rt.def?.realCap ?? 250)) - 15 - (IMAC_TOUCH ? 0 : fujinRealN('k01_fushimi'));
  if (me) { let n = 0; for (const u of rt.army.units) if (u.alive && !u.gone && (IMAC_TOUCH || !u.isStruct) && !u.group?._fjR) n++;
    const over = n + 40 - cap; if (over > 0) pruneFar(rt, me, over, null, 45); }
  // 11/18 22:45 UTC クラウド持ち主（POSLOG の寄せ手の位置：⑩の二組が本丸の内 (2,−36) で出ず、二の丸 (5,−6)・(31,−24) に出て四十歩を歩いた＝
  //   共通の「見える所に湧かせない」（battle.js guardSpawn）が本人の目の先の本丸の口から、さらに奥の二の丸へずらしていた）：
  //   本丸の口（z<−26）から破って入る寄せは門から入るのが見える方が本当なので、ずらさない
  // 11/18 23:10 UTC クラウド持ち主（POSLOG で討ち手を数えた：⑩の寄せ手の討ち取り 味方の新手24・本人0＝⑧で本丸の兵に掛けた疲れ（刃四割）が、
  //   後から本物に替わった味方の新手には掛かっていなかった）：寄せを出すたび、まだ疲れの無い本丸の味方（本人の組の外）にも同じ四割を掛ける
  for (const g of rt.army.groups) if (g.team === 0 && g !== rt.flags.mine && !g.isPlayerSquad && !g._k01Tired) { g._k01Tired = true; g.dmgMult = (g.dmgMult ?? 1) * (g._k01Mid ? 0.8 : 0.4); }
  return w.foes(...a).map((sp) => (sp && sp.from && sp.from.z < -26 ? { ...sp, noGuard: true } : sp)); } }));
// 11/28 19:50 UTC クラウド 伏見の一時間の持ち主（K564・一歩ごとの数え 600秒 --mobile：一秒ごとの外し k01MemCap の後も⓪大手の 81〜124秒に 257〜281、
//   ①の頃に一瞬 296＝外せる遠い兵が尽きた所へ、寄せの波（二十人ずつ）が乗る。mem_budget の五秒ごとの測りでは 254 に見えていた）：
//   （11/28 21:15 続き：数え 251＝一秒の外しの前に寄せの組に付く者が一人乗る。余りを六→九人に）
//   携帯だけ、寄せの波を出す時に今の数と合わせて上限の六人手前を越えるなら、越えた分だけ足軽・弓・鉄砲を減らして出す（侍と名のある者は減らさない・一組に四人は残す）
function k01CapList(rt, specs, min = 4, types = ['ashigaru', 'bow', 'gun'], margin = 9) {
  if (!IMAC_TOUCH || !Array.isArray(specs)) return specs;
  let n = 0; for (const u of rt.army.units) if (u.alive && !u.gone) n++;
  let want = 0; for (const sp of specs) for (const e of sp?.list || []) want += e.n || 0;
  // 12/23 03 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 描かず POSLOG 0311：①東の隅櫓の島津勢 十二人が五人に・二番手 八人が四人に削られて出て、
  //   出た途端に「四人を切った組は崩す」（b_depth）で崩れ、段が十八秒・本人の討ち取り0で済んだ。一戦 482秒・八分）：削る前に、遠い待ちの兵
  //   （本人から百m→六十m 外の斬り合っていない名の無い者）を先に外して空きを作る（上限・前線・斬り合いは同じ。__apx.k01pre=0 で前）
  //   ①②の三の丸の段だけ（⑥二の丸の東まで掛けると甲賀衆・長束勢が削られずに三十余り揃い、0317 で本人が囲まれ倒れた）
  if (globalThis.__apx?.k01pre !== 0 && (rt.flags.dp?.i ?? 0) <= 2 && n + want > realCapOf(rt.def) - margin) {
    k01MemCap(rt, 0, want + margin - 8);
    n = 0; for (const u of rt.army.units) if (u.alive && !u.gone) n++;
  }
  const room = realCapOf(rt.def) - margin - n;
  let cut = want - Math.max(0, room);
  if (cut <= 0) return specs;
  const cut0 = cut;
  const out = specs.map((sp) => {
    if (!sp?.list || cut <= 0) return sp;
    const list = sp.list.map((e) => ({ ...e }));
    let tot = list.reduce((a, e) => a + (e.n || 0), 0);
    for (const ty of types) for (const e of list) {
      if (e.type !== ty || e.o?.name) continue;
      while (cut > 0 && e.n > 1 && tot > min) { e.n--; tot--; cut--; }
    }
    return { ...sp, list };
  });
  //   11/28 21:50 UTC クラウド 伏見の一時間の持ち主（一歩ごとの数え 600秒 --mobile：306秒「二の丸の口を破った宇喜多勢」が四人まで削っても 246→251）：
  //   寄せの波で削り切れない時は、出す前に遠い待ちの兵を先に外して空きを作る（前線と斬り合いは減らさない）
  if (cut > 0 && margin <= 9) k01MemCap(rt, 0, want - (cut0 - cut) + margin - 7);
  return out;
}
const k01CapStage = (rt, o) => {
  const w = (f) => (typeof f === 'function' ? (...a) => k01CapList(rt, f(...a)) : f);
  const ws = (L) => (L || []).map((x) => ({ ...x, foes: w(x.foes) }));
  const r = { ...o };
  if (o.foes) r.foes = w(o.foes);
  if (o.later) r.later = ws(o.later);
  if (o.ambush?.foes) r.ambush = { ...o.ambush, foes: w(o.ambush.foes) };
  if (typeof o.waves === 'function') r.waves = (...a) => ws(o.waves(...a));
  else if (o.waves) r.waves = ws(o.waves);
  return r;
};
// 11/28 クラウド 伏見の持ち主（K564）：mem_budget 240 --mobile で本物の兵 295・山 344（携帯の上限 250 越え）。越前・手取川と同じく、
//   携帯だけ三秒ごとに数え、上限（realCapOf＝記憶の予算か 250）を越えた分を、本人から百m→六十m より遠い名の無い兵で斬り合っていない者から外す（前線と斬り合いは減らさない）
const K01_MINE = new WeakSet();   // 本人の周りで味方からの傷を和らげた寄せ手（u に字を足さない）
const K01_MINE_OFF = typeof location !== 'undefined' && /[?&]k01mine=0(&|$)/.test(location.search);
const K01_MINE0_OFF = typeof location !== 'undefined' && /[?&]k01mine0=0(&|$)/.test(location.search);
const K01_LATE6_OFF = typeof location !== 'undefined' && /[?&]k01late6=0(&|$)/.test(location.search);
const K01_KOKA5_OFF = typeof location !== 'undefined' && /[?&]k01koka5=0(&|$)/.test(location.search);
const K01_NAGA5_OFF = typeof location !== 'undefined' && /[?&]k01naga5=0(&|$)/.test(location.search);
// 12/26 10:30 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 描かず POSLOG 1020：478秒 ⑥二の丸の東で寝返った甲賀衆十二・長束勢五が本人の二十五m 内で一度に attack、
//   二十一秒で命100→19→倒れ＝一の手が二十m の外を歩いて来る内に「二十m 内が五人を切った」と見て二の手・長束勢が入り、揃って着く）：
//   甲賀衆の二の手と長束勢の待ちは、本人の三十m 内の寄せ手で数える（遅くとも三十秒・三十八秒は同じ・数と刃は同じ・?k01r30=0 で前）
const K01_HOME6_OFF = typeof location !== 'undefined' && /[?&]k01home6=0(&|$)/.test(location.search);
const K01_HURT6_OFF = typeof location !== 'undefined' && /[?&]k01hurt6=0(&|$)/.test(location.search);
// 12/26 13:20 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 描かず 1259：⑤二の丸の西で本人の二・二m 内に小早川勢六人が一度に寄り、侍大将・侍の一太刀を重ね 344〜364秒に命100→0）：
//   ⑤の間、本人の二・五m 内に寄せ手が四人以上居る時は、近い三人だけが斬り合い、残りは五m へ下がって順番を待つ（数と刃は同じ・?k01wait5=0 で前）
const K01_CAP56_OFF = typeof location !== 'undefined' && /[?&]k01cap56=0(&|$)/.test(location.search);
const K01_WAITALL_OFF = typeof location !== 'undefined' && /[?&]k01waitall=0(&|$)/.test(location.search);
// 12/27 02:10 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 描かず 0145 581秒：本丸で寝返った甲賀衆の足軽に囲まれ命六割を切った本人を、
//   二の丸から追う島津勢の鉄砲が十三m から撃ち（一発34）倒した。⑥の甲賀衆だけの gun6 と同じ手を⑤〜終わりの全部の寄せ手の鉄砲へ）：
//   本人の三m 内に寄せ手が二人以上・命六割未満の間だけ、鉄砲を持つ寄せ手の組を込めたまま待たせる（holdFire。他の手が掛けた撃つなは触らない。
//   囲みが解けるか命が戻れば撃つ。兵の数と刃・兵の出し入れは同じ・?k01gunall=0 で前）
const K01_GUNALL_OFF = typeof location !== 'undefined' && /[?&]k01gunall=0(&|$)/.test(location.search);
function k01GunAll(rt) {
  const tick = () => { if (rt.over) return; const PP = rt.player?.u;
    let hold = false;
    if (PP?.alive && PP.hp < PP.maxHp * 0.6) { let n = 0; for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.isStruct && !u.fleeing && Math.abs(u.pos.x - PP.pos.x) < 3 && Math.abs(u.pos.z - PP.pos.z) < 3 && Math.hypot(u.pos.x - PP.pos.x, u.pos.z - PP.pos.z) < 3 && ++n >= 2) break; hold = n >= 2; }
    for (const g of rt.army.groups) if (g.team === 1 && (g._k01ga || (hold && !g.holdFire && g.units.some((u) => u.alive && u.type === 'gun')))) {
      if (hold && !g.holdFire) { g.holdFire = true; g._k01ga = true; } else if (!hold && g._k01ga) { g.holdFire = false; g._k01ga = false; } }
    rt.after(0.5, tick); };
  rt.after(0.5, tick);
}
const K01_WAIT5_OFF = typeof location !== 'undefined' && /[?&]k01wait5=0(&|$)/.test(location.search);
function k01Wait5(rt) {
  const tick = () => { if (rt.over || (rt.flags.dp?.i ?? 5) !== 5) return; const PP = rt.player?.u;
    if (PP?.alive) { const ring = []; for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.isStruct && !u.fleeing) { const d = Math.hypot(u.pos.x - PP.pos.x, u.pos.z - PP.pos.z); if (d < 2.5) ring.push([d, u]); }
      if (ring.length >= 4) { ring.sort((a, b) => a[0] - b[0]); for (const [d, u] of ring.slice(3)) { if (u.swing || rt.army.duel?.foe === u) continue; const k = 5 / Math.max(0.3, d); u.target = null; u.atk = null; u.moveTo = { x: PP.pos.x + (u.pos.x - PP.pos.x) * k, z: PP.pos.z + (u.pos.z - PP.pos.z) * k }; u.aiT = 2.5; } } }
    rt.after(1, tick); };
  rt.after(1, tick);
}
const K01_R6 = typeof location !== 'undefined' && /[?&]k01r30=0(&|$)/.test(location.search) ? 20 : 30;
const K01_INV_OFF = typeof location !== 'undefined' && /[?&]k01inv=0(&|$)/.test(location.search);
const K01_MEMVIS_OFF = typeof location !== 'undefined' && /[?&]k01memvis=0(&|$)/.test(location.search);
function k01MemCap(rt, dt, extra = 0) {
  const F = rt.flags, me = rt.player?.u;
  if (!IMAC_TOUCH || !me) return;
  if ((F._k01MemT = (F._k01MemT || 0) - dt) > 0 && !extra) return;
  //   11/28 18:50 UTC 続き（mem_budget 240 --mobile：240秒 261・山 269＝数えから門・荷運びを外していた分と、三秒の間に寄せが乗る分が上限を越えた）：
  //   測りと同じく生きている物を全部数え、一秒ごとに、上限の八人手前まで下げる
  F._k01MemT = 1;
  let n = 0; for (const u of rt.army.units) if (u.alive && !u.gone) n++;
  let left = n + extra - (realCapOf(rt.def) - 8);
  if (left <= 0) return;
  F._k01MemT = 0.5;
  // 12/25 12:40 UTC クラウド 伏見の一時間の持ち主（kaito 12/25「映っている兵が近づくと消えるのは一切禁止」）：外すのは、まず画面の外か霧の奥の兵だけ（一の通り）。
  //   それでも本当の上限（realCapOf）を越える時だけ、二の通りで画面の中の兵も選ぶ（その兵は units.js の despawn が消さずに歩いて画面の外へ退かせる）。?k01memvis=0 で前
  const cam = rt.camera?.position, fogF = Math.min(rt.scene?.fog?.far || 150, rt.camera?.far || 150);
  const unseen = (u) => K01_MEMVIS_OFF || !cam || u.offscreen === true || Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) > fogF;
  //   12/25 17:20 UTC 同じ持ち主（CLAUDE.md の一番の禁止「映っている兵が消えるのは一度でも一切禁止」）：二の通りでも、画面に映る兵はカメラの八十m 内の者だけを選ぶ
  //   （despawn が歩いて退かせるのは九十m 内だけ。八十〜霧の奥の手前に映る兵を選ぶと、その場で消えていた）。?k01memvis=0 で前
  const okU = (u, strict) => unseen(u) || (!strict && Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) < 80);
  for (const strict of [true, false]) {
  if (!strict && (K01_MEMVIS_OFF || left <= 8)) return;
  const idle = (u) => !u.group?.isPlayerSquad && !u.atk && !u.target && !u._k153Leave && okU(u, strict);
  left -= pruneFar(rt, me, left, idle, 100);
  if (left > 0) left -= pruneFar(rt, me, left, idle, 60);
  //   なお越える時（描かずの数え 240秒：外せる兵が無く 310＝筋書きの組は pruneFar が外さない）：城の外で動かずに囲む陣（camp・noAI の stay）の足軽を、
  //   本人から百m より遠い者から遠い順に、一つの陣に八人は残して外す（大将・旗と幟と篝火の林はそのまま）
  if (left <= 0) return;
  const far = [];
  for (const g of rt.army.groups) {
    //   11/28 続き（数え 295：陣は侍だけ残り、城の外で動かない寄せの備・先手（fixed）が百二十m に三十人ほど）：動かない敵の組も同じく、侍も外してよい（一組に六人は残す）
    const camp = g.noAI && g.stay;
    if (!(camp || g.fixed) || g.team === me.team) continue;
    const live = g.units.filter((u) => u.alive && !u.gone);
    if (live.some((u) => u.atk || u.target || Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 100)) continue;
    let can = live.length - (camp ? 8 : 6);
    for (const u of live) {
      if (can <= 0) break;
      if (u.name || u.type === 'busho' || u.keepReal || u._k153Leave || !okU(u, strict)) continue;
      const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
      if (d > 100) { far.push([d, u]); can--; }
    }
  }
  far.sort((a, b) => b[0] - a[0]);
  for (const [, u] of far) { if (left <= 0) break; try { rt.army.despawn(u); left--; } catch (e) { /* そのまま */ } }
  //   11/28 21:25 UTC クラウド 伏見の一時間の持ち主（一歩ごとの数え --mobile 255〜292秒：二の丸の口の寄せ（五人ずつ）が七秒ごとに乗り、外せる兵が尽きて 270 まで上がった）：
  //   なお越える時は、本人から五十m より遠く斬り合っていない名の無い兵を、敵味方を問わず遠い順に外す（本人の組・大将・名のある者・筋書きで残す者は外さない・一組に三人は残す）
  if (left <= 0) return;
  const rest = [], kept = new Map();
  for (const u of rt.army.units) {
    if (!u.alive || u.gone || u.isStruct || u.name || u.type === 'busho' || u.keepReal || u.mustLive || u.atk || u.target || u._k153Leave || !okU(u, strict)) continue;
    const g = u.group;
    if (!g || g.isPlayerSquad || g === F.mine || g === F.motochika) continue;
    const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
    if (d > 50) rest.push([d, u]);
  }
  rest.sort((a, b) => b[0] - a[0]);
  for (const [, u] of rest) {
    if (left <= 0) break;
    const g = u.group; let live = kept.get(g);
    if (live == null) { live = 0; for (const x of g.units) if (x.alive && !x.gone) live++; }
    if (live <= 3) continue;
    try { rt.army.despawn(u); left--; kept.set(g, live - 1); } catch (e) { /* そのまま */ }
  }
  }
}
// 携帯で城の外の陣を一つ立ててよい時か（K564）：一つ立てた後は一秒半あけ、遠い兵を外して今の数に十八人足しても上限の内なら立てる。二十秒待っても空かなければ立てる
function k01CampTurn(rt) {
  const F = rt.flags;
  if (F._k01CampAt != null && rt.t - F._k01CampAt < 1.5) return false;
  if (F._k01CampW == null) F._k01CampW = rt.t;
  if (!(rt.t - (F._k01CampP ?? -9) < 0.5)) { F._k01CampP = rt.t; k01MemCap(rt, 0, 18); }   // 外しは半秒に一度（毎コマ回さない）
  let n = rt.army.pendingSpawn || 0; for (const u of rt.army.units) if (u.alive && !u.gone) n++;   // 組み立て待ちの旗本も数える（12/05）
  if (n + 18 > realCapOf(rt.def) && rt.t - F._k01CampW < 20) return false;
  F._k01CampAt = rt.t; F._k01CampW = null;
  return true;
}
// 本人から d m より近い湧く所を、本人から見た向きのまま d m 先へずらす（本丸の脇の口の寄せ・11/22）
const k01Off = (rt, p, d = 14) => { const u = rt.player?.u; if (!u) return p; const dx = p.x - u.pos.x, dz = p.z - u.pos.z, l = Math.hypot(dx, dz); if (l >= d) return p; if (l < 0.5) return { x: p.x, z: p.z + d }; return { x: u.pos.x + dx / l * d, z: u.pos.z + dz / l * d }; };
// 12/12 クラウド 伏見の一時間の持ち主（天王寺の関所 点57・⓪の斬り合い 5／天王寺 12）：⓪の寄せ手の足軽は、共通の飛び道具三倍（yari_mae.js rangedList）と
//   混ぜ（mixList）で先手が鉄砲二十六・足軽十三になり、鉄砲が門の外 (0,115〜124) で撃ち続けた後に一列で大手門をくぐって、本人の前で斬り合うのは五人ほどだった。
//   大手門へ押し寄せる三つの手の足軽は槍のまま（o.noGun・比叡山の僧兵と同じ印）。書いた鉄砲・弓はそのまま撃つ
const K01_YARI = { noGun: true };
// 12/27 18:10 UTC クラウド 伏見の一時間の持ち主（自動の目 me_gate 12/28 01:30・02:53 JST：札「大手と三の丸で寄せ手を止めよ」の 75〜120 秒、映る敵 0。
//   根＝本人は朝の道から大手の曲輪の内へ北向きに歩いて入り、寄せ手は背の大手門 (0,84) の外から来るので、画は門に背を向けたまま）：
//   門が破られる時（⓪の一の手）に、本人が曲輪の内（門より内・持ち場 (0,64) の二十m 内）で門に六十度より背を向けていれば、〇・六秒かけて門へ向き直す（一度だけ・兵の数と刃・出し入れは触らない・?k01face0=0 で前）
const K01FACE0_OFF = typeof location !== 'undefined' && /[?&]k01face0=0(&|$)/.test(location.search);
// 12/27 20:55 UTC 続き（k01w0t で一の手が段の一秒目になると、本人はまだ持ち場へ歩いていて、向き直しを歩く向きが上書きし 89秒まで門に背を向けたまま）：
//   本人が歩いている間（〇・五秒で〇・三m より動く）は待ち、足が止まってから向き直す（待つのは八秒まで・__apx.k01facew=0 で前）
function k01FaceGate(rt, n = 0, last = null) {
  if (K01FACE0_OFF || (!n && rt.flags._k01face0)) return; rt.flags._k01face0 = true;
  const P = rt.player, u = P?.u; if (!u?.alive || u.pos.z > 83 || Math.hypot(u.pos.x, u.pos.z - 64) > 20) return;
  // 12/28 00:10 UTC クラウド 伏見の一時間の持ち主（自動の目の残り：⓪の begin 75秒→前に敵 79秒＝四秒・物差しは三秒。足が止まるのを〇・五秒おきに見て、向き直しに〇・六秒）：
  //   足の止まりを〇・二五秒おきに見て（同じ速さ〇・六m/秒で判じる・待つのは同じ八秒まで）、向き直しを〇・三六秒に（__apx.k01facef=0 で前）。紙 docs/specs/k01_facef_1228.md
  const FF = globalThis.__apx?.k01facef !== 0, PI0 = FF ? 0.25 : 0.5, NM = FF ? 32 : 16, NS = FF ? 6 : 10;
  if (globalThis.__apx?.k01facew !== 0 && n < NM && (!last || Math.hypot(u.pos.x - last.x, u.pos.z - last.z) > 0.6 * PI0)) { const l = { x: u.pos.x, z: u.pos.z }; rt.after(PI0, () => k01FaceGate(rt, n + 1, l)); return; }
  const want = Math.atan2(0 - u.pos.x, 86 - u.pos.z), d0 = Math.atan2(Math.sin(want - P.yaw), Math.cos(want - P.yaw));
  if (Math.abs(d0) < Math.PI / 3) return;
  for (let i = 1; i <= NS; i++) rt.after(i * 0.06, () => { if (!u.alive) return; const d = Math.atan2(Math.sin(want - P.yaw), Math.cos(want - P.yaw)); P.yaw += d / (NS + 1 - i); });
}
const keep = (name, from, flag, list, o = {}) => ({ name, from: { x: from.x, z: from.z }, faction: flag, width: o.width || 10, list: dress(list, { ...WEST, flag: flag === 'kobayakawa' ? 'sashi:kobayakawa:#ece6d6:#16140f' : flag }), seek: o.seek || 60, morale: o.morale || 94, ...(o.dmg ? { dmg: o.dmg } : {}), ...(o.mass != null ? { mass: o.mass } : {}) });
// 城の外の陣（本物の兵。動かずに城を囲む。総大将とその下の大将は前に出ない）
// 総大将（宇喜多秀家）は床几に座り、下の大将（小早川・島津）は馬上で旗本に囲まれる（AR3・AV7・Q）
const camp = (rt, name, at, flag, lead, list, facing, seat = false) => {
  // 11/28 19:55 UTC クラウド 伏見の一時間の持ち主（K564・一歩ごとの数え：①の始め 128秒に四つの陣が一度に五十四人立ち、241→296。一秒後の外しで八人ずつへ削っていた）：携帯だけ、上限を越える分は初めから立てない（一つの陣に八人は残す）
  if (IMAC_TOUCH) list = k01CapList(rt, [{ list }], 7, ['ashigaru', 'gun', 'bow', 'samurai'], 60)[0].list;   // 陣の後に布陣の表の備（arrive）と寄せが同じ一歩で乗る・外した兵は一歩の後に数えから抜けるので六十人の余りを残す
  const banner = lead === '小早川秀秋' ? 'sashi:kobayakawa:#ece6d6:#16140f' : flag;
  // 12/05 15:50 UTC クラウド 伏見の一時間の持ち主（④重さ・F19 の測り --mobile：137〜141秒に小早川・島津・毛利・長束の陣が一つずつ一コマで八人を作り、一コマ 142・165・154・71ms 止まった）：
  //   大将も旗本も一コマ二人ずつ組み立てる（bhelp の queue。大将一人でも馬廻十四人が付いて一コマ二百ms だったので 'rest' でなく全部・数と並びと刃は同じ。床几の大将は揃ってから座らせる。__apx.k01campq=0 で前）
  const g = enemyGroup(rt, { fixed: true, faction: flag, name, anchor: at, facing, order: 'hold', aggro: 3, width: 10, morale: 100, noRout: true, queue: rt.army.queueSpawn && globalThis.__apx?.k01campq !== 0 ? (gg) => { if (seat) { const u = gg.units.find((x) => x.name === lead); if (u) u._crouch = true; } } : undefined },
    dress([{ type: 'busho', n: 1, o: { name: lead, invuln: true, mustLive: true, onWound: () => {}, horse: !seat } }, ...list.map((e) => e.type === 'samurai' ? { ...e, o: { ...e.o, keep: true } } : e)], { ...WEST, flag: banner }));
  // 日付の札と使番で着陣を知った将は、遠い本陣でも既知の相手にする。
  // 頭上の名とは別に、案内の相手選びに残っていた未発見の判定をそろえる。
  revealName(rt, lead);
  if (seat) { const u = g.units.find((x) => x.name === lead); if (u) u._crouch = true; }
  // 陣は大将の頭（ai.js）に任せない。任せると「攻めよ」に替わり、床几の宇喜多秀家が本陣ごと大手の前まで出て来た（11/5 描いて遊んで見つけた）
  g.noAI = true; g.stay = true; g._home = { x: at.x, z: at.z };
  // 12/23 09:00 UTC クラウド 伏見の一時間の持ち主（K582・act bot --mobile POSLOG 0844：開戦から後、小早川秀秋・島津義弘・毛利秀元・長束正家・石田三成の陣の大将（invuln・mustLive）が
  //   持ち場から百〜百五十m 離れて二の丸まで出て、⑥で本人を的に斬り続けた＝討てない大将に囲まれ倒れる訳。全力の寄せ（all_out.js）が開戦二十秒・六十秒で陣の stay・noAI を外し、
  //   大将の印（isTaisho）が無い陣は movable が通していた）：陣は崩さぬ持ち場（stayFirm・noAIFirm）にして全力の寄せに使わない（数と刃は同じ。?k01campf=0 で前）
  if (!/[?&]k01campf=0(&|$)/.test(globalThis.location?.search || '')) { g.stayFirm = true; g.noAIFirm = true; g.k01Camp = true; }
  // 12/12 F44（全戦のやり直しの数え・伏見でやり直し一回に陣幕・篝火の組が四つずつ増えた）：写しが着陣の前だと、戻すたびに F.ukitaCamp などが消えて陣がもう一度立ち、
  //   前の周の陣幕・篝火の台が同じ所に重なって残った。立てる前に、この陣の前の飾りを場面から外す（幟は battle_retry.js の掃きが外す。形・材質は分け合う物があるので返さない）。?f44std=0 で前
  const f44 = !/[?&]f44std=0(&|$)/.test(globalThis.location?.search || '');
  if (f44) for (let i = rt.scene.children.length - 1; i >= 0; i--) { const o = rt.scene.children[i]; if (o.userData && o.userData.k01Camp === name) rt.scene.remove(o); }
  // 床几に座る本陣は、家紋を染めた陣幕で囲む（総大将の座る所が野に晒されていた）
  // 12/12 16:45 UTC クラウド伏見の一時間の持ち主（④重さ・描かず --mobile の CPU 標本：75秒の宇喜多の本陣の着到の一コマが 75ms＝陣幕（布の縫い合わせ）・幟十・篝火二を同じ一コマで作り 20〜30ms）：
  //   陣の飾りは一コマに一つか二つずつ、続くコマで立てる（置き場・数・形は同じ。兵は上で今まで通り立つ。?k01deco=0 で前）
  const back = Math.atan2(at.x, at.z);   // 城（原点）から陣の外へ向かう向き
  const steps = [];
  // 床几に座る本陣は、家紋を染めた陣幕で囲む（総大将の座る所が野に晒されていた）
  if (seat) steps.push(() => rt.scene.add(jinmaku(rt.world, at.x, at.z + 1, 22, 13, 5, { mon: flag })));
  steps.push(() => { rt.scene.add(nobori(rt.world, at.x - 6, at.z + 3, banner, 6)); rt.scene.add(nobori(rt.world, at.x + 6, at.z + 3, banner, 6)); });
  // 11/8 critic60 伏見（十二1・二3・BR）：四万の囲みが二十〜百の兵にしか見えなかった。見せかけの兵は足さず、陣の後ろに幟の林と篝火を並べ、
  //   四方の陣の奥に大軍が控える厚みを見せる（幟と篝火は既存の形を使い回す。兵の数は変えない）
  for (let i = 0; i < 8; i += 2) steps.push(() => {
    for (const j of [i, i + 1]) {
      const side = (j - 3.5) * 5.5, depth = 9 + (j % 3) * 4;
      const x = at.x + Math.cos(back) * side + Math.sin(back) * depth, z = at.z - Math.sin(back) * side + Math.cos(back) * depth;
      rt.scene.add(nobori(rt.world, x, z, banner, 5 + (j % 2)));
    }
  });
  for (const s of [-1, 1]) steps.push(() => rt.scene.add(kagaribi(rt.world, at.x + Math.cos(back) * s * 12 + Math.sin(back) * 6, at.z - Math.sin(back) * s * 12 + Math.cos(back) * 6)));
  // 立てた物に陣の印を付ける（やり直しの掃き・F44）
  const run = (fn) => { const m = f44 ? new Set(rt.scene.children) : null; fn(); if (m) for (const o of rt.scene.children) if (!m.has(o) && o.userData && !o.userData.unitRoot && !o.userData.std && !o.userData.flag && !o.userData.firePart) o.userData.k01Camp = name; };
  if (globalThis.__apx?.k01deco === 0 || !rt.after) for (const fn of steps) run(fn);
  else { run(steps[0]); steps.slice(1).forEach((fn, k) => rt.after(0.05 * (k + 1), () => { if (!rt.over && rt.army.groups.includes(g)) run(fn); }, true)); }
  return g;
};

// 11/20 クラウド k365-cloud-09（司令塔「伏見の act bot を敵を弱めずに三回続けて達成へ戻す」・act bot 5本のうち3本が⑩⑪で命一〜三割のまま囲まれて倒れた）：
//   ⑨→⑩・⑩→⑪の間（元忠の「ここでよい」の間）に、家来が本人の傷を縛り命を七割まで戻す（敵の数・強さ・一太刀は変えない。七割より多ければそのまま）
// 11/21 クラウド k365-cloud-09（司令塔の決め：設楽原の shGuard の形を伏見の全段へ。act bot 17本で倒れ9＝④⑦⑨⑩⑪ に散らばり、囲まれて十〜三十秒で倒れた）：
//   本人の命が四割五分を切り、三・五m 内に敵が三人以上いる時、四十五m 内の城方の組（台本で持ち場に縛った noAI・civ・鉄砲弓だけの組は除く）を本人の横へ寄せて
//   斬り合わせる（二十五秒に一度）。敵の数・強さ・同時に斬る数は変えない
function k01Guard(rt) {
  // 11/22 07:55 UTC クラウド伏見の持ち主（K582・act bot --mobile 0739 3本中2本：⑩天守の口で宇喜多・小早川・島津に囲まれ、命百から十五〜二十秒に足軽20を重ねて受け倒れた。
  //   一秒・三秒の上限の内でも続けて受けた）：本丸の二段（⑨⑩）だけ、城方の組が割って入るのを命七割五分・十二秒ごとに早める（寄せ手の数・刃・上限は変えない）
  const late = (rt.flags.dp?.i ?? 0) >= 9;
  sideGuard(rt, { key: '_k01GdT', hp: late ? 0.75 : 0.45, cd: late ? 12 : 25, skipGroup: (g) => !!g.noAI || g.units.every((w) => w.invuln) });   // 共通の sideGuard（guard_refill.js・cloud-21）
  // 11/21 クラウド k365-cloud-09：二の丸・本丸の侍大将（一人組で本人と斬り合う相手・11/18 の筋）は keep を付けて、共通の taisho_guard.js の旗本の輪（侍四人）を付けない
  //   （輪が付くと本人一人に五人が囲み、命百から六秒で倒れた・act bot 561秒）
  // 11/21 クラウド k365-cloud-09（act bot の倒れの一撃「名無しの侍60」＝共通の taisho_guard.js が敵の将（宇喜多の侍大将など）に付ける旗本の輪。
  //   名の無い四人の組で、刃の倍率が付いておらず 1（将の組と寄せは 0.24）。本丸で本人の脇に付いて一太刀六十を入れていた）：
  //   伏見では将の旗本の輪の刃を、その将の組と同じ倍率にそろえる（数・本人へ斬りかかる数は変えない）
  if ((rt.flags._k01TgT = (rt.flags._k01TgT || 0) - 0.016) <= 0) {
    rt.flags._k01TgT = 1;
    for (const g of rt.army.groups) if (g.taishoGuard && g.team === 1 && !g._k01TgDm) { const lg = g.taishoGuard.group; if (lg && lg !== g && lg.dmgMult != null) { g.dmgMult = lg.dmgMult; if (lg.dmgMultPlayer != null) g.dmgMultPlayer = lg.dmgMultPlayer; g._k01TgDm = true; } }
    // 11/22 12:50 UTC クラウド伏見の持ち主（K582・英語の act bot --mobile 1237：367秒 二の丸の口の頃に「宇喜多秀家先手の備」＝布陣の表（fujin_place）の本物の備に一太刀六十を受けて倒れた）：
    //   布陣の表の備は刃の倍率が付いておらず 1 のまま、本人へ向く組（_k01Hunt）に選ばれると max(1, 0.35)＝1 の重い一太刀になる。段の寄せ手と同じ 0.24 にそろえる（数・並び・向きは変えない）
    // 11/28 05:55 UTC クラウド伏見の持ち主（K582・K564 act bot --mobile 0534：504秒 ⑤の頃に三の丸の西の外 (−29,44) で「宇喜多秀家先手の備」から一太刀六十・六十・四十八を四秒で受けて倒れた）：
    //   この備は布陣の表でも depth_real でもなく、広い戦場（wide_field.js・陣立ての行を近づいた時に本物にする・g.wideReal）の備で、刃の倍率が無く 1 のままだった。同じ 0.24 に（数・並び・向きは同じ）
    //   11/28 06:10 続き（描かずの見取り 430秒：布陣の表・広い戦場の備は dmgMult が「無い」でなく 1 で入っていて（共通の armyhead）、12:50 の == null も効いていなかった）：1 か無い時に 0.24 へ（一度だけ）
    for (const g of rt.army.groups) if (g.team === 1 && !g._k01Dm && (g._fujinRow != null || g.wideReal || g._fjN) && (g.dmgMult == null || g.dmgMult === 1)) { g._k01Dm = true; g.dmgMult = 0.24; }
  }
}
const fushimiPatch = (rt) => { const u = rt.player?.u; if (u && u.alive && u.hp < u.maxHp * 0.7) u.hp = u.maxHp * 0.7; };
const k01_fushimi = {
  // 12/23 クラウド 伏見の一時間の持ち主（K582）：城の外の陣（camp）は全力の寄せに使わない（上の camp の stayFirm と組。?k01campf=0 で前）
  allOutSkip: (rt, g) => !!g.k01Camp,
  // 12/17 01 UTC クラウドか（全アカウント最優先・重さ・_f19 描かず iPhone 見なし 300秒：140〜145秒に小早川・島津・毛利・長束の陣が立つと、
  //   将と、lord_retinue が足す馬廻（その家の馬つきの侍）を出るコマで初めて組み、馬の形（家の馬具×毛色）28ms・体 15ms で一コマ 115〜170ms）：
  //   陣の将は段（steps）の外で出るので支度の温めに入っていなかった→陣の将を同じ姿で def.namedLater に温めだけ（_warmOnly・取り置かない）で並べ、
  //   def.waveWarmRet でその家の馬廻の見本も支度で作る（天王寺・岡山と同じ）。数・並び・姿は同じ。?k1217fwr=0 で前
  ...(typeof location !== 'undefined' && /[?&]k1217fwr=0\b/.test(location.search) ? {} : {
    waveWarmRet: true,
    namedLater: [['宇喜多秀家', 'ukita', true], ['小早川秀秋', 'kobayakawa'], ['島津義弘', 'shimazu'], ['毛利秀元', 'mori'], ['長束正家', 'toyotomi'], ['石田三成', 'ishida', true]]
      .map(([name, faction, seat]) => ({ type: 'busho', team: 1, faction, _warmOnly: true,
        o: { ...WEST, flag: name === '小早川秀秋' ? 'sashi:kobayakawa:#ece6d6:#16140f' : faction, name, invuln: true, mustLive: true, horse: !seat } })),
  }),
  calmStage: (rt) => !!rt.flags.beforeWar,   // 12/09 クラウドわ（release_gate K711③：開戦6秒の地図に敵の駒0）：七月十九日の札（28秒）までの前夜と家康の出立は寄せ手がまだ来ない静かな段（beforeWar で表・陣立て・新手と戦の音を止めている）
  realCap: IMAC_TOUCH ? 250 : 250 + fujinRealN('k01_fushimi'),   // 11/19 iMac army-10（kaito「天王寺レベルの軍勢」）：パソコンは布陣の表（fujin_layout.js）の分を上限に足す。携帯は今まで
  // 11/22 14:55 UTC クラウド伏見の持ち主（K516・K582 英語の act bot --mobile 1444：537秒 ⑥二の丸の東で「宇喜多秀家先手の備」から一太刀六十を三つ受けて倒れた。
  //   この備は布陣の表（_fujinRow）でなく、寄せの陣立て（yose.js）を近づいた時に本物にする depth_real.js の備で、12:50 の 0.24 が届かず刃の倍率 1 のままだった）：
  //   depth_real の敵の備も段の寄せ手と同じ 0.24 に（数・並び・向きは同じ）
  depthRealDmgMult: 0.24,
  // 自刃・血天井はこの戦で順に描く。共通の落城を重ねると、
  // 孫一が切腹を待つ前に「鳥居殿、討死」の知らせが割り込む。
  ownEnding: true,
  // 11/18 クラウド k365-cloud-09（開戦12秒 874×402）：騎馬の本人の視点が前を行く組の一列の背中と旗に塞がれ、大手の曲輪も寄せ手も見えなかった。岐阜と同じく少し上から
  camLift: 0.5,
  // 11/21 クラウド伏見の持ち主（K582・act bot を iPhone 横の見なしで：699秒 ⑨⑩本丸で足軽の一太刀25・侍30 が続いて倒れた）：
  //   寄せ手の刃の倍（dmg 0.2〜0.28）を何度下げても、構えずに受けた刃の床（足軽 命の五割・侍 六割 × 倍の下限 0.5）で 25・30 のまま効かなかった。
  //   本丸の二段（⑨⑩）だけ床を共通の下限の八割に（足軽 20・侍 24）。寄せ手の数と刃の倍は変えない
  // 11/21 17:05 UTC クラウド伏見の持ち主（K582・act bot --mobile 3本に1本：⑥二の丸の東で寝返った甲賀衆・長束勢と、家忠の討死で西から入った小早川勢に挟まれ
  //   命百から足軽25・侍30 を受け続けて454秒に倒れた）：二の丸の挟み撃ちの二段（⑤⑥）も、命が六割を切った時だけ床を八割に（小牧・長久手と同じ形）。寄せ手の数と刃の倍は変えない
  // 11/28 07:05 UTC クラウド伏見の一時間の持ち主（?lang=en・--mobile の act bot 3本に1本：⑨で破れた本丸の口 (0,−27) の宇喜多の侍大将と斬り合い、
  //   床の 24 を十六秒に五つ受けて 617秒に倒れた・受け流し34回）：⑨⑩で命が半分を切った後だけ、床を六割に（侍 18・足軽 15）。寄せ手の数と刃の倍は変えない
  // 11/29 02:20 UTC クラウド伏見の一時間の持ち主（K582・パソコンの act bot 0153：698秒 ⑩元忠殿の旗の西 (−15,−56) で天守へ寄せる宇喜多勢に背と横から床の二十を七秒に六つ・
  //   英語 --mobile 0207：724秒 ⑪の始めに⑨⑩の島津勢・宇喜多勢に囲まれ侍二十四・足軽二十を受け倒れた）：共通の player_hurt.js は floorMult を八割より下げない（0.6 は効いていなかった）。
  //   刃の倍の下限（floorGmMin・既定 0.5）の方で、⑩から後（元忠殿の旗・本丸の火）に命が七割五分を切った時だけ 0.375 に（足軽 15・侍 18）。寄せ手の数と刃の倍は変えない
  // 11/29 03:05 UTC クラウド伏見の一時間の持ち主（K516・K582 ?lang=en・--mobile の act bot 3本に1本：667秒 ⑨本丸で宇喜多の侍大将と (1,−73) で三十秒斬り合い、
  //   命八割三分から侍大将の床の一太刀十八〜二十四を七つ受けて倒れた）：⑨でも命が半分を切った後だけ、⑩と同じ 0.375 に（侍 18・足軽 15）。寄せ手の数と刃の倍は変えない
  floorGmMin(rt) { const i = rt.flags?.dp?.i ?? 0, P = rt.player?.u; return P && ((i >= 10 && P.hp < P.maxHp * 0.75) || (i === 9 && P.hp < P.maxHp * 0.5)) ? 0.375 : 0.5; },
  floorMult(rt) { const i = rt.flags?.dp?.i ?? 0, P = rt.player?.u; return i >= 9 && P && P.hp < P.maxHp * 0.5 ? 0.6 : i >= 9 || ((i === 5 || i === 6) && P && P.hp < P.maxHp * 0.6) ? 0.8 : 1; },
  // 落城の締めと結果の札をそろえ、城方が寄せ手を退けた勝利とは呼ばない。
  winWord: '伏見城、落城',
  victoryTitle: '伏見城、落城',
  victoryCaption: '四万の寄せ手を食い止め、内府様のための時を稼いだ',
  // 身の回りの合戦の跡（timeslip_field.js）。伏見城：慶長五年七月（旧暦の初秋・新暦の八月末の残暑）。白い砂利の曲輪も寄せ手の泥と倒れた槍・矢・旗で踏み荒らす
  timeslip: {
    wet: 0.1, dust: 0.75, trample: 0.45, debris: 1.4, arrows: 1.2, workGround: true,
    grass: 0x7e9a4c, grassTints: [0xffffff, 0xe4ecc4, 0xc8d49c], grassH: 1.1, grassLift: 0.2, grassShape: 'blade', tallGrass: 0.7,
    flagColors: [0xe6dfcc, 0x24211e, 0x9a2a20],
    // 11/17 クラウド K358（初めての目の写真）：二の丸の内に丈の高い草の株が並び、天下人の城の曲輪が野原に見えた。曲輪の内は草を生やさない（踏み跡と倒れた物は残す）
    // 11/18 クラウド（伏見の持ち主・200秒の写真）：曲輪の間の土橋（三の丸→二の丸の口）の真ん中に丈の高い白い草の株が立ち、城の大手道が野道に見えた。寄せ手と城兵が踏む中央の道も生やさない
    noGrass: (x, z) => inKuruwa(x, z) || (Math.abs(x) < 4.5 && z > -66 && z < 92),
  },
  // 打って出る手勢と一緒に、大手の曲輪の内で大手門（南）を向いて始める。
  //   前は三の丸の奥から始め、馬の主人公だけが先に屋敷へ着き、番兵に一人で囲まれて倒れた（critic60「味方は後ろに離れていた」）
  spawn: { x: 2, z: 72, heading: 0 },
  noWake: true,
  noFrontFill: true,       // 見せかけの軍勢を重ねない（AA・AF・AP9・AQ6）。見える兵は全部本物
  noDistantBattle: true,
  noLeaderFollow: true,    // 行き先の印は段ごとの一つだけ
  goalSignOnly: true,      // 地面の矢印・持ち場の輪を出さない（BH6）
  goalSignTriangle: true,  // 画面の端でも行き先は下向きの▼を保つ（五3）
  keepBattleSigns: true,   // 行き先の印を出している間も、武将名と両軍の数を残す（九3）
  noMiniMap: true,         // 11/8 critic60（N・五2）：右上の小さな地図が出たり消えたりした。地図は出さない
  // 12/07 クラウドか K781：左右・奥の備（sayu_army.js）を布陣図（docs/fujin/k01_fushimi.md）どおりに。
  //   斬り合ったのは塀に取り付いた宇喜多の先手・鍋島・小早川・小西・島津・長束（内の甲賀衆）・雑賀孫一 × 鳥居・松平家忠・近正・内藤家長・上林・深尾。
  //   毛利秀元・吉川広家・長宗我部と宇喜多の本陣（旗本）は囲みの外に立ったまま＝二線に立たせる。⑪からの自刃・落城の締めは翼を立てない
  sayu: {
    on: (rt) => { const i = rt.flags.dp?.i ?? 0; return i >= 1 && i <= 10; },
    first: /宇喜多|鍋島|小早川|小西|島津|長束|甲賀|雑賀|鳥居|松平家忠|松平近正|内藤家長|上林|深尾/,
    still: (name) => /毛利|吉川|長宗我部|旗本|本陣|二の手|後詰|荷駄/.test(name),
  },
  // 12/25 07:50 UTC クラウド 伏見の一時間の持ち主（K1497「走っただけでミッションクリア」）：段の印に着いただけで右上の行を進めない（済は段を果たした時だけ・?k1225k01=0 で前）
  goalArrOff: !(typeof location !== 'undefined' && /[?&]k1225k01=0(&|$)/.test(location.search)),
  goalsVisibleRows: 5,     // 今の目標を含む五件を順に並べる。共通の既定の一件表示では後の持ち場が分からない。
  // 12/30 K1756-37：共通の▼の道引きを入れると、早い段（四段目まで）で倒れた流しが main 1／9 → 6／11 に増えた。訳が分かるまで伏見は前のまま
  michiAuto: false,
  goalSignVia(rt, aim) {
    const D = rt.flags.dp;
    return K1226K && (!D?.on || D.i === 0 || rt._warpBtn || rt.flags.warpTo && Math.hypot(rt.flags.warpTo.x - rt.player.u.pos.x, rt.flags.warpTo.z - rt.player.u.pos.z) > 8) ? viaGoal(rt, aim, K01_VIA) : null;
  },
  // 11/8 critic60（三2）：持ち場に立っているのに▼が遠くの「100m」を指したまま。▼は今の段の持ち場（dp の印）だけを指し、着いたら消す
  goalSignTarget(rt) {
    const D = rt.flags.dp, C = D?.on ? D.cur : null;
    const fighting = C?.s.kind === 'fight';
    const moving = C?.s.kind === 'move';
    const holding = C?.s.kind === 'hold';
    // 討つ段の印は敵の組を追う赤い印。これを除くと屋敷・大手門・
    // 本丸への行き先まで消えるため、段に決めた場所を案内する。
    const m = rt.markers.find((q) => q.id === 'dp');
    // 二の丸へ一度着くと共通の移動段が印を外す。その後に追い手と
    // 戦って離れても、達成には持ち場へ戻る必要があるので案内を残す。
    const rest = C?.s.kind === 'rest' ? rt.flags.restNext : null;
    // 守備地点も共通の印に依存させない。印が隠れたり外れたりしても、
    // 未到着の持ち場への案内と地名を失わない。
    // 救援・守備も門と土橋を通す。持ち場を直接指すと、
    // 大手の曲輪から東の隅櫓へ向かう時に石垣を横切ってしまう。
    const at = moving || fighting || holding ? fushimiWay(rt.army, rt.player.u, C.at) : rest || (m && !m.red ? m.pos?.() : null);
    if (!at) return null;
    const p = rt.player.u.pos;
    // 別れの間は段がまだ無い。初期位置が持ち場の十二歩内でも、
    // 開戦前の案内まで到着扱いで消さない（全戦通しの開始時の指摘）。
    // 後退・脱出の到着判定は八〜九歩。十二歩で消すと未到着の
    // 十歩手前で行き先を失うため、移動中は八歩内まで残す。
    // 最後の守備も十歩内への到着が必要。守備の輪が狭い時は、
    // その内へ入るまで案内を消さない。
    const arrivedRadius = moving ? 8 : holding ? Math.min(12, C.botRadius || 14) : 12;
    if (C && at === C.at && Math.hypot(p.x - at.x, p.z - at.z) < arrivedRadius &&
      Math.abs((p.y ?? 0) - (rt.world?.heightAt(at.x, at.z) ?? at.y ?? 0)) < 3 &&
      !rt.army?.wallBetween(p, -1, at, false)) return null;
    const T = rt.flags._gsT || (rt.flags._gsT = { x: 0, z: 0, label: '' });
    T.x = at.x; T.z = at.z;
    T.label = moving && D.i === 12 && at !== C.at ? '本丸の裏口' : (fighting || moving || holding) ? (C.s.lbl || (m && typeof m.label === 'string' ? m.label : '') || '持ち場') : rest ? rest.label : typeof m.label === 'function' ? m.label() : m.label;
    return T;
  },
  kumiLead: false,         // 組頭の印も出さない（AV15）
  noHatamotoMass: true,    // 将の後ろの軽い作りの備を置かない（AF）
  noYaguraTask: true,
  noReinforcements: true,
  // 11/18 夜50-13（act bot 679秒：本丸の最後の段で騎馬の一太刀＝命の三割を四度受けて倒れた。描かずの通しで、西の丸から寄せる長束勢・天守へ寄せる宇喜多勢・破城隊にも
  //   共通の騎馬の混ぜ（bhelp.js horseList）で馬武者が入り、本丸・三の丸の内を馬で駆けていた）：城攻めの寄せ手は徒。騎馬の混ぜをこの戦では止める
  noCavalryMix: true,
  // 新手の中心だけでなく十八歩幅の隊全体が収まる所へ置く。
  // 二の丸と松の丸の隙間・石垣の斜面に横陣を作ると、
  // 出た直後から兵が塀際の一点へ押し込まれる。
  reserveWallOk: false,
  // 11/18 17:45 UTC クラウド持ち主（act bot POSLOG 633秒で倒れた：⑩元忠殿の旗の段で本人の二十五m 内に寄せ手百三十・内 新手の attack 四十。傷の一番は共通の新手 33）：数は減らさず、新手の一太刀を 0.45→0.35 に（三木と同じ）
  reserveDmgMult: 0.35,
  // 11/19 00:50 UTC クラウド持ち主（23:20 の残り「⑩で味方の新手がまだ 5〜20 を討つ」の訳＝共通の待つ備・前を埋める備が⑧の後も
  //   疲れの無い「味方の新手」（fullStrength）を本丸に出し続け、roomy の四割は寄せを出した時に居た組にしか掛からなかった）：
  //   ⑧「援軍は……ございませぬ」から後は味方の新手を出さない（史実どおり本丸の兵は減る一方）
  reserveNoAlly: (rt) => !!rt.flags?.k01NoAid,
  // 12/05 11:05 UTC クラウド 伏見の一時間の持ち主（K582・K564 物差し③・POSLOG_X：⓪大手の曲輪の 105〜125秒に、共通の敵の新手（待つ備）が本人の五十m 外に二十六→四十七人立って
  //   携帯の上限を先に埋め、筋書きの宇喜多勢の三の手（書き十六人）が八〜十人に削られていた）：携帯だけ、⓪の間は新しい待つ備を立てず枠を三の手に譲る（①から今まで通り）
  reserveYield: (rt) => IMAC_TOUCH && (rt.flags?.dp?.i ?? 0) === 0,
  // 11/19 04:20 UTC クラウド持ち主（act bot POSLOG 769秒で倒れた：⑩で本人の二十五m 内に寄せ手百三十（新手四十七＋⑨の組の残り）、本人が (−3,−65) で囲まれ⑪の裏口へも動けず）：
  //   本丸の段（⑨から）は、本人の二十五m 内に寄せ手が六十を越える間は共通の新手を出さない（出した新手は消さない）
  // 11/19 04:50 UTC クラウド持ち主（act bot POSLOG：④二の丸へ退いた所から⑤西の口まで本人の二十五m 内に新手七十〜八十、bot は避けて松の丸 (45,−15) まで逃げ、
  //   293〜672秒の三百八十秒 討ち取り0）：二の丸へ退く段（④から）も、寄せ手が四十を越える間は新手を出さない（本丸の段は六十のまま）
  reserveRelease(rt) {
    const D = rt.flags?.dp, me = rt.player?.u;
    // 12/19 07 UTC クラウド伏見の一時間の持ち主（act bot --mobile POSLOG_X 0652：①東の隅櫓の段の 239〜414秒、大手の外 (−23〜1,57〜95) で共通の新手が
    //   本人の十五m 内に二十二〜五十八人寄せ続け、bot は避けて隅櫓 (16,38) へ寄れず、新手の歩みの猶予（k712Grace）で段の上限百二十秒も切れず、
    //   段が百七十五秒「15/16」のまま止まって 414秒に倒れた）：①②も、本人の二十五m 内の寄せ手が二十五を越える間は新手を放たない（筋書きの組の数と刃は同じ・__apx.k01res12=0 で前）
    if (D && me && D.i >= 1 && D.i < 3 && globalThis.__apx?.k01res12 !== 0) {
      let n = 0;
      for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.isStruct && Math.abs(u.pos.x - me.pos.x) < 25 && Math.abs(u.pos.z - me.pos.z) < 25 && ++n > 25) return false;
      return true;
    }
    if (!D || D.i < 3 || !me) return true;
    // 12/05 14:00 UTC クラウド伏見の一時間の持ち主（act bot --mobile 1343-2 の 553〜569秒：⑫で裏口の外 (0,−75) に共通の新手（待つ備）が立ち、命14の本人を追った）：
    //   ⑫の脱出の間は新手を出さない（裏の崩れた石垣の外は寄せの備の外。元忠の旗へ群がる寄せ手は筋書きの組のまま）
    if (D.i >= 12) return false;
    // 12/12 12:30 UTC クラウド伏見の一時間の持ち主（act bot --mobile 1211 の2本とも倒れた：⑩の 748〜769秒に共通の新手の備が三→五と増え、本人の二十五m 内の寄せ手 57→80・十m 内 24→50、
    //   ⑪の内応の兵を討つ間に命78→0。もう一本は⑫で新手の弓・鉄砲 62 に撃たれ 865秒に倒れた）：元忠殿の旗の段（⑩）から後は新しい待つ備を立てない（出した新手は消さない）。
    //   ⑨の上限も六十→四十五（⑩へ持ち越す新手を減らす）。旗へ群がる寄せ手は筋書きの組のまま。__apx.k01res10=0 で前
    const apx = (typeof window !== 'undefined' && window.__apx) || {};
    if (apx.k01res10 !== 0 && D.i >= 10) return false;
    // 12/12 12:45 UTC 同じ持ち主（今の main で act bot --mobile 1233・1234・1241 の6本に倒れ5：⑤⑥二の丸の西と東で本人の四十五m 内に共通の新手の鉄砲・弓 四〜十と
    //   寝返った甲賀衆の鉄砲六・長束勢の弓 三〜十一が重なり、344〜525秒に倒れる）：⑤⑥だけ、本人の二十五m 内の寄せ手が二十を越える間は新手を放たない（筋書きの組の数と刃は同じ・__apx.k01res56=0 で前）
    const cap = D.i < 9 ? ((D.i === 5 || D.i === 6) && apx.k01res56 !== 0 ? 20 : 40) : apx.k01res10 !== 0 ? 45 : 60;
    let n = 0;
    for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.isStruct && Math.abs(u.pos.x - me.pos.x) < 25 && Math.abs(u.pos.z - me.pos.z) < 25 && ++n > cap) return false;
    return true;
  },
  reserveOk(rt, p) {
    const W = rt.world, me = rt.player?.u;
    const h = W.heightAt(p.x, p.z);
    if (me && Math.abs(h - me.pos.y) > 3) return false;
    const from = { x: p.x, y: h, z: p.z }, to = { x: 0, y: h, z: 0 };
    for (let dx = -9; dx <= 9; dx += 9) for (let dz = -9; dz <= 9; dz += 9) {
      to.x = p.x + dx; to.z = p.z + dz;
      if (Math.abs(W.heightAt(to.x, to.z) - h) > 2 ||
        W.walkable(to.x, to.z, h) === false ||
        rt.army.wallBetween(from, -1, to, false)) return false;
    }
    return true;
  },
  // 籠城では寄せ手を退けても追撃に出ない。共通の備の追撃判定と
  // 「味方が追撃に移った」の知らせを止め、次の持ち場を守る。
  noPursuit: true,
  // 落城は任務失敗ではない。共通の十八分の打ち切りで、脱出の
  // 途中を失敗にせず、本人の生還まで城固有の段で判定する。
  pacingWait: () => true,
  // 命懸けの戦場（docs/lethal_howto.md）。籠城の怖さは本丸へ迫る寄せ手と、討ち減らされる城方
  // lethal は入れない（11/8 bot：入れると三の丸の虎口の段で止まり、十八分で任務失敗になった。入れずに流すと九分半で達成）
  lethal: { max: 2, firstAt: 200, gap: 120 },   // 11/9 二巡（徳川D）：弱めて入れる（突然の討死は二つまで・三分過ぎから）
  fearKind: { kind: '籠城', note: '曲輪を一つずつ失い、本丸へ追い詰められる', w: { honjin: 1.8, losses: 1.3 }, line: '本丸まで来るぞ！' },  // 籠城で新手の味方は来ない（減った城方の所へ「新手が追いついた」と足軽八人が湧いていた）
  // 始まりの札：軍の名に兵の数を添え、二三行の筋（「味方 徳川勢 対 敵 西軍」だけで千八百対四万が分からなかった。critic60・五4）
  depth: fushimiDepth,   // 布陣図（docs/fujin/k01_fushimi.md）：寄せ手四万の備を城の三方に（k01_fushimi/yose.js）
  introSides: { a: '徳川勢　千八百', b: '寄せ手　四万' },
  introText: '家康が会津へ発ち、鳥居元忠が伏見城を預かる。石田三成らの大軍が城を囲み、援軍は来ない。曲輪を一つずつ守り、時を稼げ。',      // 隅櫓の「中へ入り、守りを追い出せ」の脇の目標を出さない（櫓は城方の持ち場。番号の目標と二つ目の▼になっていた）
  minutes: 13,
  world: {
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物
    seed: 1600719,
    time: 'day',
    // 11/19 K365 クラウド34：共通の日の回りは北へ回る向きだった。この地図（北が -z・東が +x）では東→南→西へ回すため向きを逆に（速さは同じ）。?sunold=1 で前
    ...(/[?&]sunold=1/.test(globalThis.location?.search || '') ? {} : { sunDriftSign: -1 }),
    groundHalf: FB_HALF,   // 12/09 K834（前 290）
    moveLim: FB_LIM,   // 12/09 K834（前 250）
    // 12/19 クラウド 伏見の持ち主（act bot --mobile 0334〜0359 の5本とも 61秒「兵が戦場の外に出た」(-106,-324)・「一息で飛んだ」→端 -290 36〜48回）：前を埋める味方の新手を端の群れへ移す時、
    //   ずれを見えない所 q でなく持ち場 p から測り (q−p) だけ外へ出ていた（spawn_hide.js F11 の見立てどおり）。伏見だけ F11 の直しを既定で入れる（?f11edge=0 で前）
    f11Edge: true,
    // 11/17 K168 クラウド kaito2：櫓門は坂の途中に建つ（三の丸の門 (0,46) は門の下の地面が 2.4〜4.2m）。床を真ん中の地面で決めると上の階の床まで 1.5m しかなく、
    //   門を通る兵の頭が上の階の壁に入った。小谷と同じく、床の端まで地面より上にそろえる（門の柱は柱ごとに地面まで下ろす yaguramon）
    interiorFit: true,
    paths: [ROUTE.slice(0, 8), ROUTE.slice(7)],
    height,
    moveWay: fushimiWay,
    // 11/18 クラウドさ（act bot 241秒：松平近正の手13人＝皆遠い軽い兵が、三の丸の外 (6,52) の寄り所へ三の丸の門 (0,46) を同じ一点で受け取り重なって止まる★★）：持ち場の番号で一歩ずつずらす（箕作・越前と同じ）
    farSpread: 'all',
    tint(x, z, h, c) {
      if (distToPolyline(x, z, ROUTE) < 3.2) { c.setRGB(c.r * 0.5 + 0.2, c.g * 0.5 + 0.17, c.b * 0.5 + 0.12); return; }
      if (z > FB.wz(100)) { c.setRGB(c.r * 0.6 + 0.22, c.g * 0.6 + 0.2, c.b * 0.5 + 0.06); return; }
      if (h > 10) c.setRGB(c.r * 0.76, c.g * 0.86, c.b * 0.72);
    },
    clear: (x, z) => distToPolyline(x, z, ROUTE) < 7 || PLAN.kuruwa.some((k) => x > k.poly[0][0] - 2 && x < k.poly[1][0] + 2 && z > k.poly[0][1] - 2 && z < k.poly[2][1] + 2) || CAMPS.some((c) => Math.hypot(x - c.x, z - c.z) < 16) || Math.hypot(x - YASHIKI.x, z - YASHIKI.z) < 18 || Math.hypot(x - TSUKIYAMA.x, z - TSUKIYAMA.z) < 12 || Math.hypot(x - TAIKO.x, z - TAIKO.z) < 9,
    trees: 380,
    tufts: 2200,
    treeDensity: (x, z) => (distToPolyline(x, z, ROUTE) < 9 || CAMPS.some((c) => Math.hypot(x - c.x, z - c.z) < 18) || Math.hypot(x - YASHIKI.x, z - YASHIKI.z) < 20 ? 0 : z > FB.wz(100) ? 0.1 : 1.0),
    groves: [{ ...FB.fw(-70, 40), r: 16, n: 18, kind: 'sugi' }, { ...FB.fw(70, -10), r: 16, n: 18, kind: 'sugi' }],
    fleeOut: (x, z, team) => (team === 1 ? z > FB.wz(210) : z < FB.wz(-150)),
  },

  *setup(rt) {
    yield 1; yield* crowTexK();
    yield 1; yield* installK(rt, rt.flags.k01s = {});
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield 1; yield* timeslipFieldK(rt);   // 身の回りの踏み荒らした地面・倒れた槍と旗・季節の草（def.timeslip）
    yield 1; const W = rt.world, F = rt.flags;
    F.ek = 0; F.ak = 0; F.ending = false; F.begun = false;
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield 1; F.C = yield* buildCastlePlanSteps(rt, PLAN, { baseHeight: base, edgeW: 3, team: 0, perchLook: TORII, interiorGuards: false, buildGates: true, buildTowers: true });
    // K1756-114（文句表「本丸の砂利が雪か氷のような青白いまだら」）：本丸の白い砂利の平場の塗り（castle_mask）だけを外し、三の丸・二の丸と同じ踏み固めた土に。床の当たり・城の側の多角形は同じ。?k1756b8=0 で前
    if (!K1756B8_OFF && rt.world._castlePolys) { const hon = PLAN.kuruwa.find((k) => k.id === 'hon').poly, P0 = rt.world._castlePolys, i = P0.indexOf(hon); if (i >= 0) { P0.splice(i, 1); rt.world._castleRanks?.splice(i, 1); setCastleMask(rt.world, []); } }
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield 1; fushimiGateCamera(W, SOLIDS);
    // 門は開けた形（味方が退き、寄せ手が攻め入る道を塞がない）
    for (const g of Object.values(F.C.gateObjs || {})) { yield 1; g.open(); Object.assign(g.struct, { solidR: 0, passable: true, opened: true, noTarget: true, fireProof: true }); }
    F.tkFlags = [];
    for (const [x, z] of [[-14, 66], [14, 66], [-16, 26], [16, 26], [-14, -14], [14, -14], [-10, -50], [10, -50]]) { yield 1; const f = nobori(W, x, z, 'tokugawa', 6); rt.scene.add(f); F.tkFlags.push(f); }
    yield;   // K112：組立てを段に分ける（描く支度はここで一コマ返す）
    // 内藤家長の大旗（西の丸）。家長が果てた後は、旗だけが倒れている
    F.naiFlag = nobori(W, -36, -46, 'tokugawa', 8); rt.scene.add(F.naiFlag);
    for (const [x, z] of [[-8, 70], [8, 34], [-8, -6], [8, -44]]) rt.scene.add(kagaribi(W, x, z));
    // 大手の外の長束・前田玄以の屋敷（七月十九日に城方が打って出て焼く）
    yield 1; for (const [x, z, r] of HOUSES) rt.scene.add((yield* hutK(W, x, z, 7, 5, r, { wall: 0x7f6b52, groundedHome: true, minka: false })));
    yield;   // K112：組立てを段に分ける（描く支度はここで一コマ返す）
    // 寄せ手の築山（大筒を据える盛り土）と、三の丸の前の空堀を埋める土俵（史実の昼夜の大筒・堀の埋め立て）
    yield 1; rt.scene.add(dorui(W, [TSUKIYAMA.x - 7, TSUKIYAMA.z, TSUKIYAMA.x + 7, TSUKIYAMA.z], 0, -1, { w: 6, h: 2.4, bareSoil: true }));
    for (const [x, z, r] of [[12, 53, 0.1], [17, 53.6, -0.2], [-13, 52.6, 0.2]]) rt.scene.add(tawara(W, x, z, r, 6));
    // 寄せ手が押し立てた竹束（城の鉄砲を防ぐ。前＝+z を城の北へ向ける）。大手の外と大手の曲輪の脇
    for (const [x, z] of [[-14, 92], [-11.6, 92.4], [-9.2, 92.6], [9.2, 92.6], [11.6, 92.4], [14, 92], [-18, 58], [-15.6, 58.2], [15.6, 58.2], [18, 58]]) rt.scene.add(takataba(W, x, z, Math.PI));
    // 11/19 クラウド持ち主（⑥写真 90・110・125秒「大手の曲輪を守る」）：大手の内（カメラの高さ 3.7m）からは石垣と塀が門の外を隠し、
    //   z 100〜116 に寄せる宇喜多勢（本物 約八十・組の幟 5.2m）が一本も見えず、門の口の数人だけの戦に見えた。
    //   大手の外に宇喜多の大幟（7m・塀の上に出る）を二列に立て、門の外に一万の寄せ手が詰める厚みを見せる（兵は足さない・K285）
    yield 1; for (const [x, z] of [[-16, 104], [-10, 104], [10, 104], [16, 104], [22, 104], [28, 104], [-13, 112], [-7, 112], [7, 112], [13, 112], [19, 112], [25, 112], [31, 112]].map(FB.fp)) rt.scene.add(nobori(W, x, z, 'ukita', 7));
    // 見せかけの軍勢は置かない（AA・AF・AQ6・AP9）。城を囲む西軍の陣も本物の兵。総大将の宇喜多秀家は南の外の本陣から出ない（AR3・AT3）
    // 寄せ手は段々に増える（七月二十二日 宇喜多・二十三日 小早川と島津）。陣は update で日付の段に着く
    // 11/19 iMac army-10：西軍の本物は寄せが始まるまで一人もいない＝布陣の表（fujin_layout.js）が使う敵の装束の手本が無い。西軍の手本をここで置く
    yield 1; { const T = rt._tpl || (rt._tpl = {}); if (!T.E) T.E = { o: { faction: 'ukita', formation: 'yari', morale: 80 }, list: dress([{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 19 }], WEST) }; }
    yield;
    // 12/05 16:05 UTC クラウド 伏見の一時間の持ち主（④重さ・F19 の測り --mobile）：段の途中で初めて立つ陣の大将（馬上の小早川・島津・毛利・長束、床几の宇喜多・石田）は
    //   一人目の作り（具足・馬・旗の布）に一人 150〜200ms かかり、137〜141秒の陣の着到が一コマずつ止まった。読み込みの間に同じ見た目を一度作って消す（長久手・鳶ヶ巣と同じ prewarm）
    if (globalThis.__apx?.k01campq !== 0) yield* prewarmSteps(rt, [['宇喜多秀家', 'ukita', false], ['小早川秀秋', 'kobayakawa', true], ['島津義弘', 'shimazu', true], ['毛利秀元', 'mori', true], ['長束正家', 'toyotomi', true], ['石田三成', 'ishida', false]]
      .map(([name, flag, horse]) => ({ team: 1, o: { faction: flag }, list: dress([{ type: 'busho', n: 1, o: { name, horse } }, { type: 'samurai', n: 1, o: { keep: true } }, { type: 'ashigaru', n: 1 }, { type: 'gun', n: 1 }], { ...WEST, flag: flag === 'kobayakawa' ? 'sashi:kobayakawa:#ece6d6:#16140f' : flag }) })));
    // 12/12 13:55 UTC クラウド伏見の一時間の持ち主（④重さ・spawn_scan 描かず --mobile 40ms 越え）：⑫の始め（519秒）に雑賀孫一の旗本（馬上の孫一・八咫烏の旗）を初めて作る一コマが 209ms
    //   （孫一の旗本九人 156ms＋旗に群がる組八人 26ms）。読み込みの間に同じ見た目を一度作って消す（数と姿は同じ・__apx.k01mago=0 で前）
    // 12/12 16:30 UTC クラウド伏見の一時間の持ち主（④重さ・描かず --mobile の addUnit の測り）：広い戦場（wide_field.js）の行の大将は名が「小早川秀秋 先手」「宇喜多秀家先手」など陣の大将と別の名で、
    //   先作りに当たらず、5.9秒に一人 50ms（＋旗本 24ms）・18.0秒に一人 75ms を一コマで作っていた。行の大将も読み込みの間に一度作って消す（数・姿は同じ・__apx.k01wide=0 で前）
    yield 1; if (globalThis.__apx?.k01wide !== 0) yield* prewarmSteps(rt, [['宇喜多秀家先手', 'ukita'], ['小早川秀秋 先手', 'kobayakawa'], ['鍋島勝茂', 'gyoyo'], ['長宗我部盛親', 'chosokabe'], ['小西行長', 'konishi'], ['吉川広家', 'mori']]
      .map(([name, flag]) => ({ team: 1, o: { faction: flag }, list: dress([{ type: 'busho', n: 1, o: { name, _fjLeader: true } }, { type: 'samurai', n: 1 }, { type: 'ashigaru', n: 1 }], { ...WEST, flag }) })));
    if (globalThis.__apx?.k01mago !== 0) yield* prewarmSteps(rt, [{ team: 1, o: { faction: 'yatagarasu' }, list: dress([{ type: 'busho', n: 1, o: { name: '雑賀孫一', hat: 'kabuto_m', horse: true } }, { type: 'samurai', n: 1, o: { keep: true } }, { type: 'gun', n: 1 }], { ...WEST, flag: 'yatagarasu' }) }]);
    yield;   // K112：組立てを段に分ける（描く支度はここで一コマ返す）
    // ---- 城方：千八百。鳥居元忠は本丸の天守の前の本陣で旗本に囲まれる。主人公は元忠の手勢として三の丸の虎口を受け持つ ----
    // 守将は筋書きの討死まで持ち場を守る。本人の誤撃でも共通の手傷による後退へ移さない。
    // 11/17 K168 クラウド kaito2：(-2,-48) は本丸の御殿の土台（x -15〜-3・z -58.4〜-47.6）に掛かり、開戦の一コマ目に旗本が土台の内に立っていた。御殿の前 (-2,-44) に置く
    yield 1; F.motochika = yield* allyGroupK(rt, { faction: 'tokugawa', name: '鳥居元忠の本陣', anchor: { x: -2, z: -44 }, facing: 0, width: 6, aggro: 3, order: 'hold', fixed: true, noRout: true, fullStrength: true },
      dress([{ type: 'busho', n: 1, o: { name: '鳥居元忠', invuln: true, onWound: () => {}, horse: false } }, { type: 'samurai', n: 14, o: { keep: true } }], { ...TORII, flag: 'sashi:torii:#ece6d6:#16140f' }));   // 本丸の旗本は鳥居の家の幟（白地に黒の鳥居・家紋 旗 馬印 072）
    yield 1; F.toriiU = F.motochika.units.find((u) => u.name === '鳥居元忠');
    F.motochika.stay = true;   // 本陣は本丸から出ない（共通の頭が八月一日に二の丸の敵へ出して、床几の元忠ごと本丸を空けた）
    if (F.toriiU) F.toriiU._crouch = true;   // 本丸の床几に腰を下ろす（最後の段で立って前に出る）
    yield 1; F.mine = yield* allyGroupK(rt, { faction: 'tokugawa', name: '手勢', anchor: { x: -4, z: 76 }, facing: 0, width: 10, aggro: 10, noRout: true, formation: 'yari' },
      dress([{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 10 }, { type: 'gun', n: 4 }], TORII));
    F.ie = yield* allyGroupK(rt, { faction: 'tokugawa', name: '松平家忠の手', anchor: { x: 9, z: 76 }, facing: 0, width: 10, aggro: 10, noRout: true, formation: 'yari' },
      dress([{ type: 'busho', n: 1, o: { name: '松平家忠', invuln: true, onWound: () => {}, horse: true } }, { type: 'samurai', n: 6, o: { keep: true } }, { type: 'ashigaru', n: 8 }, { type: 'gun', n: 3 }], TORII));
    yield;   // K112：組立てを段に分ける（描く支度はここで一コマ返す）
    // 家長の持ち場は始めから西の丸（籠城の持ち場の伝え）。前は三の丸の虎口に並び、夕の段で西の丸へ戻っていた（11/6 布陣の照らし合わせ）
    // 11/17 K168 クラウド kaito2：後ろの列が西の丸の小屋（(-51.1,-50.9)・幅4.5×3.3）の際で押し出されては戻り、壁の内へ入っていた → 持ち場を東へ2.5m・南へ2.5m（北の (-37.6,-45) の小屋にも前の列が掛からないよう）・南へ2.5m（北の (-37.6,-45) の小屋にも前の列が掛からないよう）
    yield 1; F.nai = yield* allyGroupK(rt, { faction: 'tokugawa', name: '内藤家長の手', anchor: { x: -37.5, z: -52.5 }, facing: Math.PI / 2, width: 10, aggro: 6, order: 'hold', fixed: true, noRout: true, formation: 'yari' },
      dress([{ type: 'busho', n: 1, o: { name: '内藤家長', invuln: true, onWound: () => {}, horse: true } }, { type: 'busho', n: 1, o: { name: '内藤元長', invuln: true, onWound: () => {}, horse: true } }, { type: 'samurai', n: 6, o: { keep: true } }, { type: 'ashigaru', n: 5 }, { type: 'gun', n: 6 }], TORII));   // 家長は鉄砲隊を指揮して射撃の線を保つ（指示書）
    yield 1; F.naiWest = true;
    F.nai.stay = true; F.nai.noAI = true;
    // 西の丸は家長と子の元長の父子が守った（『落穂集』・城史の伝え）。父子とも西の丸で果てる（naitoFall）
    // 三の丸は家忠と松平近正の二人の持ち場。太鼓の丸には宇治の茶師の家の上林竹庵（政重。家康に仕えた徳川方。甲賀衆ではない）
    yield 1; F.chika = yield* allyGroupK(rt, { faction: 'tokugawa', name: '松平近正の手', anchor: { x: SAN.x + 22, z: SAN.z + 4 }, facing: 0, width: 8, aggro: 8, noRout: true, formation: 'yari' },
      dress([{ type: 'busho', n: 1, o: { name: '松平近正', invuln: true, onWound: () => {}, horse: true } }, { type: 'samurai', n: 4 }, { type: 'ashigaru', n: 5 }, { type: 'gun', n: 2 }], TORII));
    F.chikuan = yield* allyGroupK(rt, { faction: 'tokugawa', name: '上林竹庵の手', anchor: TAIKO, facing: -Math.PI * 0.5, width: 6, aggro: 6, order: 'hold', fixed: true, noRout: true },
      dress([{ type: 'busho', n: 1, o: { name: '上林竹庵', invuln: true, onWound: () => {}, horse: true } }, { type: 'ashigaru', n: 6 }, { type: 'gun', n: 3 }], TORII));
    yield;   // K112：組立てを段に分ける（描く支度はここで一コマ返す）
    // 松の丸の甲賀衆（城方として持ち場に就く。八月一日、人質を取られて寝返る）。甲賀の侍を下知したのは深尾清十郎（『落穂集』）
    yield 1; F.koka = yield* allyGroupK(rt, { faction: 'tokugawa', name: '甲賀衆', anchor: { x: MATSU.x, z: MATSU.z + 2 }, facing: Math.PI / 2, width: 6, aggro: 3, order: 'hold', fixed: true, noRout: true },
      dress([{ type: 'busho', n: 1, o: { name: '深尾清十郎', invuln: true, onWound: () => {}, horse: true } }, { type: 'samurai', n: 2 }, { type: 'ashigaru', n: 6 }, { type: 'gun', n: 4 }], TORII));
    for (const g of [F.mine, F.ie, F.nai, F.chika]) { g.defMult = 1.25; g.dmgMult = 0.8; }
    const n = RANKS[rt.G.rank].squad;
    yield 1; if (n) rt.makeSquad({ x: 2, z: 69 }, 0, [{ kind: 'spear', n: Math.min(n, 12) }]);
    W.setTime('day');
    rt.flags.k01Date = '六月十八日';
    rt.setPhase('brief');
    // 11/22 クラウド 伏見の持ち主（K582 せっかちの bot が前置きで六十秒待つ）：前夜（六月十七日）と朝の出立（十八日）は、まだ寄せ手がいない。
    //   布陣の表の四万（fujin_layout の k01_fushimi）が t=0 から立ち、朝の列の脇へ島津の手が寄って二十五歩内に「敵」がいるので「飛ばす」が45〜67秒消えていた。
    //   本能寺の前夜と同じ flags.beforeWar で、七月十九日の札（寄せ手が着く）か開戦まで、表・陣立て・新手と戦の音を止める
    rt.flags.beforeWar = true;
    // 11/10 docs/fushimi_spec_1109.md：守り切る戦でなく「城を失うまでの時間を売る」戦。目標は「伏見城を守れ」とだけ言う（守り切れとは言わない）
    yield 1; rt.obj('main', '伏見城を守れ', 'main');
    // 行き先のピンは始めから切らさない（関所 3）。別れの間も、最初の持ち場（大手の曲輪）を指す
    rt.marker('dp', { x: 0, z: 64 }, '大手の曲輪', { h: 3 });
    // ---- K364 ④（docs/specs/drama_req_1117.md 49）：戦の前の夜、本丸で家康と元忠が別れる。「この城は落ちる」と二人とも分かっている。
    //   身分で見え方を変える：足軽大将候補より上は二人のそばで言葉を聞く。足軽までは離れた所から、二人の様子と侍のささやきだけ。
    //   史実の分け（docs/journey/k01_fushimi.md の K364 の節）：家康が六月十八日に伏見を発ち、元忠に城を預けた・城兵は千八百ほど は A。言葉は B。
    //   元忠が「兵は一人でも多く会津へ」と言った話は伝え（C）なので、古参の侍の「と聞く」にとどめる。
    yield 1; this.nightPart(rt);
  },

  // 前夜の本丸（約33秒）→暗転→朝の出立（dayPart）
  nightPart(rt) {
    const F = rt.flags, W = rt.world, T = F.k01s || {}, inner = ladderStep(rt.G || {}) >= 2;
    const P = rt.player.u, at = (u, x, z, h) => { u.pos.set(x, W.heightAt(x, z), z); u.mesh?.position.copy(u.pos); u.moveTo = null; if (h !== undefined) { u.heading = h; } };
    const L = (t, who, text, sec = 3.4) => rt.after(t, () => { if (!F.begun && !rt.over) rt.say(who, text, sec); });
    rt.cutT = rt.t;
    W.setTime('night', true); F.k01Date = '六月十七日';
    // 本丸の天守の前（元忠の床几）を、開けた東から見る（門や隅櫓の陰に立たせない）
    // 11/17 K168 クラウド kaito2：(14,-38) は本丸の東の建物の土台（x 11.6〜20.4・z -41.9〜-34.1）の内で、本人が前夜の場の間ずっと土台の中に立っていた。土台の西の際 (10,-38) へ
    // 11/18 クラウド k365-cloud-09（cloud-36 の見回り・開戦1秒 874×402）：(10,-38) からは天守の石の台が目の前を塞ぎ、本人が窪みに立って盛り土を見上げる画になった。
    //   東の建物の土台の南の外 (13,-45) から、西の家康の床几を正面に見る
    const px = inner ? 8 : 13, pz = inner ? -42 : -45, ph = Math.atan2(2 - px, -47 - pz);
    askThen(rt, px, pz, '城の持ち場へ向かう', () => { at(P, px, pz, ph); rt.player.yaw = ph; });   // K667
    if (T.ieyasu) { let i = 0; for (const u of T.ieyasu.units) if (u.alive) { at(u, u.name ? 2 : 4 + (i % 3) * 1.4, u.name ? -47 : -52 + Math.floor(i / 3) * 1.4, -Math.PI / 2); i++; } T.ieyasu.anchor = { x: 2, z: -47 }; }
    rt.banner('六月十七日の夜', '伏見城の本丸。明日、内府様は会津へ発たれる');
    if (inner) {
      L(2.5, '徳川家康', '上方で事が起これば、この城が真っ先に囲まれよう');
      L(7, '鳥居元忠', '承知の上にござる');
      L(11, '徳川家康', '残せる兵は、千八百ほどじゃ');
      L(15.5, '鳥居元忠', 'この城のことは、お任せあれ');
      L(20, '徳川家康', '…………', 2.6);
    } else {
      L(2.5, '鳥居の侍', '内府様と彦右衛門様が、二人きりで話しておられる');
      L(8, '鳥居の侍', '……声が低うて、聞こえぬ', 3);
      L(14, '鳥居の侍', '内府様が、長う黙っておられる', 3);
    }
    L(23, nm(rt), '（この城は、落ちる。お二人とも、分かっておられる）', 3.6);
    // K494 12/11 クラウド：名場面「別れの盃」（家康と元忠が夜更けまで酒を酌み交わした伝え・常山紀談）を前夜の段の台詞に（history の札だけだった）
    L(26.8, '古参の侍', 'お二人は、夜更けまで別れの盃を交わされた', 3);
    L(29.9, '古参の侍', '彦右衛門様は「兵は一人でも多う会津へ」と申された、と聞く', 3.2);
    // K582 12/11 クラウド：飛ばすと刻が後ろから鳴り、朝の段（33.4）の後にこの暗転（32）が鳴って景色が消えたまま＝戦場が止まり（veil_pause）寄せが0人だった。朝が始まった後は消さない
    rt.after(32, () => { if (!F.begun && !F.k01Morning) rt.scene.visible = false; });
    rt.after(33.4, () => {
      rt.scene.visible = true; F.k01Morning = true;
      if (F.begun) return;
      rt.cutT = rt.t;
      W.setTime('day', true); F.k01Date = '六月十八日';
      askThen(rt, this.spawn.x, this.spawn.z, '大手の前へ向かう', () => { at(P, this.spawn.x, this.spawn.z, this.spawn.heading); rt.player.yaw = this.spawn.heading; });   // K667
      if (T.ieyasu) { let i = 0; for (const u of T.ieyasu.units) if (u.alive) { at(u, -9 + (i % 4) * 1.4, 74 + Math.floor(i / 4) * 1.4); i++; } T.ieyasu.anchor = { x: -9, z: 74 }; }
      // K474（kaito 11/20「全部の戦を進軍から始める」・cloud-24 の連絡帳）：朝の出立は、城の者として堀端の道を東から西へ歩いて大手の前（spawn）へ着く。
      //   前夜の段が本人を本丸へ移すので、t=0 の道（def.marchIn）は効かない。ここで道を置いて march_open の列と歩かせる（南は建物で東西だけ歩ける）
      try {
        rt.def.marchIn = { road: [[74, 71], [38, 71.5], [8, 71.9]], name: '伏見の城の者の列', facing: 0 };
        moveOrAsk(rt, 74, 71, -Math.PI / 2, '大手の道へ向かう'); rt.player.yaw = -Math.PI / 2;
        marchOpen(rt);
      } catch (e) { console.error(e); } finally { delete rt.def.marchIn; }
      this.dayPart(rt);
    });
    rt.timers[rt.timers.length - 1].k01Key = true;   // 前置きの区切り（skip はここまでの刻だけ進める）
  },

  // 朝の出立：家康は旗本と大手門から出て、門が閉まる（k01_fushimi/yose.js の T.ieyasuGo が家康を動かす）
  dayPart(rt) {
    rt.flags.k01s?.ieyasuGo?.();
    rt.say('徳川家康', '城の者ども。……頼むぞ', 3.2);
    rt.after(3.6, () => rt.say('鳥居の侍', 'はっ。', 2.2));
    rt.after(21, () => { this.shut(rt, 'ote_s'); sfx('knock', 0.7); });
    rt.after(22.4, () => rt.say('鳥居の侍', '行かれましたな。', 2.6));
    rt.after(25.4, () => rt.say('鳥居元忠', 'ああ。', 2.2));
    // ---- 包囲されていく（南→西→東と、遠くの旗が増える）
    rt.after(28, () => { rt.flags.beforeWar = false; rt.flags.k01Date = '七月十九日'; rt.banner('七月十九日', '西の軍勢が伏見へ寄せる'); });
    // 小早川・島津・毛利の本陣は二十三日の段で着く。包囲の
    // 声だけで先に全陣を出すと、日付に合わせた着陣を壊してしまう。
    rt.after(31.5, () => rt.say('鳥居の侍', '……多いな。', 2.6));
    rt.after(35, () => rt.say('使番', '全周、敵勢！', 2.8));
    rt.after(38, () => { rt.say('鳥居元忠', '城を明け渡せとの使いは追い返した。', 3.2); });
    // 11/17 K355 iMac n-kwatch（大乱関ヶ原 5巻から：伏見で鳥居元忠を討った寄せ手の中に小早川秀秋がいた。秀秋は後に東へつき、北政所に「伏見の罪滅ぼし」と言われる）。
    //   寄せ手の旗を数える侍の一言で、太閤の甥が内府の城を攻める重さだけを先に置く（後の関ヶ原の寝返りへの伏線・自分の言葉）
    rt.after(47, () => { if (!rt.over) rt.say('鳥居の侍', '西に違い鎌の旗……金吾中納言まで寄せ手におるとは', 3.2); });
    rt.after(41.5, () => this.begin(rt));
    rt.timers[rt.timers.length - 1].k01Key = true;
  },

  // 門を閉めた絵にする（通り道は塞がない。寄せ手が破って入る時に開ける）
  shut(rt, id) {
    const g = rt.flags.C?.gateObjs?.[id], d = g && (g.door || g.mesh);
    if (d?.userData?.close) d.userData.close();
  },
  unshut(rt, id) { const g = rt.flags.C?.gateObjs?.[id]; if (g?.open) g.open(); },
  // 時間稼ぎの内部の値（DELAY_PROGRESS 0→100）。画面には出さず、使番の知らせと戦後の評価で見せる
  delay(rt, v) {
    const F = rt.flags;
    F.delay = Math.min(100, (F.delay || 0) + v);
    const lines = [[25, '徳川本隊、さらに東へ。'], [50, '敵軍、ここで足止めされております。'], [75, 'もう少しです。']];
    for (const [k, t] of lines) if (F.delay >= k && !(F.delaySaid || (F.delaySaid = {}))[k]) { F.delaySaid[k] = true; rt.after(1.5, () => rt.say('使番', t, 3)); break; }
  },

  // 戦の途中の保存（battle_checkpoint.js・K211 kaito「20〜30分の戦で途中が全部消えるのは最悪」）：段（①〜⑪）の始まりから続ける。
  //   段の番号は段の流れ（b_depth.js）の番号。飛ばした段の出来事（門の開け閉め・家忠らの討死・火）は resumeFx で音もなく起こす
  checkpointStep(rt) { const D = rt.flags.dp; return D && D.on ? D.i : -1; },
  resumeSteps: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((k) => [k, function (rt) {
    const F = rt.flags;
    if (!F.begun) this.begin(rt);
    if (!F.dp?.on) return;
    for (let j = F.dp.i; j < k; j++) this.resumeFx(rt, j);
    depthJump(rt, k);
  }]),
  // 続ける時の置き場：守る段・救う段はその持ち場の手前、退く段（③⑦⑪）は前の持ち場（行き先の手前に置くと着いただけで済む）
  resumeAt(rt, step) {
    const P = { 1: [8, 44], 2: [0, 46], 3: [0, 48], 4: [NI.x, NI.z + 2], 5: [-10, -5], 6: [6, -5], 7: [6, -5], 8: [HON.x, HON.z + 3], 9: [HON.x, HON.z + 1], 10: [-4, -46], 11: [-4, -47], 12: [-4, -48] }[step];
    return P ? { x: P[0], z: P[1] } : null;
  },
  resumeFx(rt, j) {
    const F = rt.flags;
    if (j === 3) { this.guardSan(rt); if (F.ie && !F.ieAway) { F.ieAway = true; Object.assign(F.ie, { anchor: { x: -17, z: -7 }, order: 'hold', fixed: true, stay: true, noAI: true, aggro: 10, facing: Math.PI / 2, focus: null }); } }
    if (j === 4) this.shut(rt, 'ni_s');
    if (j === 5) this.unshut(rt, 'ni_s');
    if (j === 6) this.ieFall(rt);
    if (j === 8) {
      this.shut(rt, 'hon_s'); this.burn(rt); this.naitoFall(rt);
      for (const nn of ['松平近正', '上林竹庵']) this.fall(rt, nn);
      this.fallAll(rt, [F.chika, F.chikuan]);
    }
    if (j === 9) this.unshut(rt, 'hon_s');
    if (j === 10) this.thin(rt);
  },
  begin(rt) {
    const F = rt.flags;
    if (F.begun) return;
    F.begun = true; F.t0 = rt.t; F.a0n = Math.max(1, allyN(rt)); F.delay = 0; F.beforeWar = false;
    // 12/25 08:20 UTC クラウド 伏見の一時間の持ち主（K1497「走っただけでミッションクリア」）：退く・抜ける段（b_depth の移る段）は口に着いた時に任務の札へ〔済〕が出ていた。
    //   移る段の済は出さない（札は次の段の札に黙って替わる。最後の裏口の札は段の終わりに外す。段の進み・兵は同じ・?k1225k01=0 で前）
    if (!K1225K01_OFF && !rt._k01od) { const od = rt.objDone; rt._k01od = od;
      rt.objDone = function (id, ...a) { const C = this.flags.dp?.on && this.flags.dp.cur;
        if (id === 'dp' && C && C.s.kind === 'move') return;
        return od.call(this, id, ...a); }; }
    // K582 12/11 クラウド（sek bot --mobile：前置きを飛ばすと朝の道の始め (74,71) のまま戦が始まり、大手の曲輪へ行けず六百秒立った）：飛ばした時は大手の前へ置く
    { const pu = rt.player?.u; if (F.k01Skipped) { rt._warpBtn?.remove(); rt._warpBtn = null; }   // 朝の道へ移る釦（K667）が残ると、押して道の始めへ戻ってしまう
      if (F.k01Skipped && pu?.alive && Math.hypot(pu.pos.x - this.spawn.x, pu.pos.z - this.spawn.z) > 30) { const sx = this.spawn.x, sz = this.spawn.z; pu.pos.set(sx, rt.world.heightAt(sx, sz), sz); pu.mesh?.position.copy(pu.pos); pu.moveTo = null; pu.heading = this.spawn.heading; rt.player.yaw = this.spawn.heading; } }
    rt.setPhase('siege');
    sfx('horagai', 0.8);
    rt.after(1.2, () => sfx('taiko', 0.8));
    rt.say('鳥居元忠', '持ち場につけ！', 2.6);
    // 12/12 11:10 UTC クラウド伏見の一時間の持ち主（天王寺の関所 点58・⓪の百m 内の斬り合い 3／天王寺 17：寄せ手が (0,116) から五十m 歩き、⓪の七十九秒の初めの三十秒近く斬り合いが無い）：
    //   ⓪の三つの手の出る所を大手門 (0,84) の外の土橋の先 z 104 へ十二m 寄せる（門の外のまま・本人の持ち場 (0,64) から四十m・数と刃は同じ・__apx.k01oteZ で替える）
    const OZ = globalThis.__apx?.k01oteZ ?? 104;
    const SW = { x: -22 * (OZ - 84) / 32, z: OZ }, S = { x: 0, z: OZ };
    // 12/25 11:05 UTC クラウド伏見の一時間の持ち主（K1497「一段ごとに本人が骨を折る量を」・kaito 12/06「何もしなくても段が進む」は不可。枝 k1497b の守る段の所を main へ）：
    //   act bot 0842 で⓪大手の曲輪は本人の討ち0のまま六十四秒の刻切れで〔済〕が出ていた（味方が先に討ち尽くす）→守る段は、その段で本人が一人も討たなかった時は
    //   〔済〕の印と音を出さず次の段の札へ黙って替える（段の進み・刻・兵の数と強さは同じ・?k1225k01=0 で前）
    const earn = (st) => { if (K1225K01_OFF) return st; const s0 = st.start, e0 = st.end;
      st.start = (rt2, C, ...a) => { C._k01k0 = rt2.stats?.kills ?? 0; return s0.call(st, rt2, C, ...a); };
      st.end = (rt2, C, ...a) => { if ((rt2.stats?.kills ?? 0) - (C._k01k0 ?? 0) >= 1) return e0.call(st, rt2, C, ...a);
        const od = rt2.objDone; rt2.objDone = function (id, ...b) { return id === 'dp' ? rt2.objRemove(id) : od.call(this, id, ...b); };
        try { return e0.call(st, rt2, C, ...a); } finally { rt2.objDone = od; } };
      return st; };
    // 12/25 13:10 UTC クラウド伏見の一時間の持ち主（K1497・act bot 1248：①東の隅櫓を救う討つ段も、本人の討ち0のまま味方が島津勢を討ち尽くし〔済〕が出た）：
    //   討つ段も守る段と同じく、その段で本人が一人も討たなければ〔済〕の印と音を出さず次の札へ替える（段の進み・兵の数と刃は同じ・?k01fearn=0 で前）
    const K01_FEARN_OFF = typeof location !== 'undefined' && /[?&]k01fearn=0(&|$)/.test(location.search);
    const cHold = (o) => earn(DP.hold(k01CapStage(rt, o))), cFight = (o) => (K01_FEARN_OFF ? (st) => st : earn)(DP.fight(k01CapStage(rt, o))), cMove = (o) => DP.move(k01CapStage(rt, o));
    // 12/23 13:50 UTC クラウド伏見の一時間の持ち主（K804：act bot 1204 の段の秒＝③二の丸へ退く 11〜23秒・⑦本丸へ退く 8〜11秒で、一戦が十二分に届かない）：
    //   退く口に着いた後、追って来る寄せ手の二の手を口の前で受ける殿を足す（着いて四秒後に出し、討ち終えるか約四十秒で次へ・__apx.k01shin=0 で前）。
    //   ③にも足した act bot 1352 の3本＝倒れ2（どちらも⑥ 383・449秒）で⑥の前の命が減るので、③は既定で切り（__apx.k01shin3=1 で入り）、⑥の後の⑦だけにした
    //   12/23 23:10 UTC 続き（枝 1223c の一行を main へ）：二の手も他の寄せと同じ k01CapList を通し、携帯では上限の九人手前を越える分を削って出す（数は上限の内で増えるだけで減る向き・重さは増えない・__apx.k01shcap=0 で前）
    const shingari = (st, spec) => { if (globalThis.__apx?.k01shin === 0) return st; const tk = st.tick;
      st.tick = (rt2, C, m, ctx, el) => { const r = tk(rt2, C, m, ctx, el);
        if (C.arr && !C._k01sh) { C._k01sh = true; C._k01shT = el; return false; }
        if (C._k01sh === true && el - C._k01shT > 4) { C._k01sh = 2; C.amb = { d: 1e9, say: spec.say, foes: globalThis.__apx?.k01shcap === 0 ? spec.foes : (...a) => k01CapList(rt2, spec.foes(...a)) }; C.arrT = el + 15; return false; }
        if (C._k01sh === true) return false;
        return r; };
      return st; };
    const stages = [
      // ⓪ 外郭（2〜5分）：大手の曲輪で宇喜多勢を受ける。まだ「守れている」
      // 12/05 10:50 UTC クラウド 伏見の一時間の持ち主（K582・K564 物差し③：--mobile で⓪の三つの手（書き十九〜二十人）が上限の空きに合わせて六人ずつに削られ、本人が敵0で六十秒立つ回があった）：
      //   携帯だけ、各手を出す直前に、その手の人数ぶん遠い待ちの兵（本人から百m→六十m→五十m 外の斬り合っていない名の無い者）を先に外して空きを作る（前線と斬り合いは減らさない）
      // 12/05 19:52 UTC クラウド伏見の一時間の持ち主（act bot --mobile 3本：⓪の本人の討ち取り 0〜2。POSLOG：寄せ手は (0,116) から五十m 歩き段の二十二秒目に着き、
      //   持ちこたえる刻 四十六秒が尽きた所で残りが皆崩れ（共通の el≧dur）、本人の十五m 内に敵 8〜35 が居たのは二十秒余り）：刻を六十四秒に（数と刃は同じ）
      cHold({ at: { x: 0, z: 64 }, r: 14, dur: 64, label: '大手の曲輪', obj: '大手の曲輪を守れ',
        say: [['鳥居の侍', '来たぞ！']],
        waves: () => [
          // 12/27 20:50 UTC クラウド 伏見の一時間の持ち主（me_gate の残り：札が出た 75秒（begin）から一の手の t6 の 81秒まで、本人の六十m 内の敵 0・描かず act bot --mobile 一秒刻み）：
          //   一の手を段の一秒目に出す（向き直し k01FaceGate も同じ時。数・刃・生まれ所 z104 は同じ・__apx.k01w0t=6 で前）。紙 docs/specs/k01_wave0_1227.md
          { t: globalThis.__apx?.k01w0t ?? 1, say: ['宇喜多の侍', '大手門を破れ！　一気に揉み潰せ'], foes: () => { this.unshut(rt, 'ote_s'); sfx('knock', 0.9); k01MemCap(rt, 0, 21); k01FaceGate(rt); return [keep('宇喜多勢の先手', S, 'ukita', [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 12, o: K01_YARI }, { type: 'gun', n: 5 }], { seek: 90 })]; } },
          { t: 12, foes: () => (k01MemCap(rt, 0, 20), [keep('宇喜多勢の二の手', SW, 'ukita', [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 12, o: K01_YARI }, { type: 'bow', n: 4 }], { seek: 90 })]) },
          { t: 32, foes: () => (k01MemCap(rt, 0, 17), [keep('宇喜多勢の三の手', S, 'ukita', [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10, o: K01_YARI }, { type: 'gun', n: 4 }], { seek: 90 })]) },
        ],
        noRefill: true, onEnd: (rt2) => this.delay(rt2, 15) }),
      // ① 東の隅櫓：梯子で石垣を越えた島津勢が三の丸の東へ入る（敵は一方向でない）
      // 11/17 K358 iMac n-kwatch：上限の無い戦う段は七分（b_depth.js AB_LIMIT）まで延び、act bot で隅櫓の段が128→757秒（新手の数は 22/22 で満ちたまま）・戦は1260秒で打ち切りの失敗だった。段の上限を戦の側で決める
      // 12/23 10:40 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 1027：①が 143→459秒の三百十六秒。本人は櫓に二十四m までしか寄れず、櫓の前へ引き戻す二手の
      //   戻りの猶予（b_depth の k712Grace・_k712BackAt 二十五秒）が戻すたびに延びて上限百二十秒が効かなかった）：①は上限で切る（hardLimit・敵の数と刃は同じ・__apx.k01hard1=0 で前）
      Object.assign(cFight({ at: { x: 16, z: 38 }, obj: '三の丸の東の隅櫓を救え', max: 90, limit: 120,
        say: [['使番', '東の隅櫓に梯子！　島津が乗り込みます！']],
      // 11/17 K168 クラウド kaito2：(20,40) は東の隅櫓の土台（x 19.6〜28.4・z 38.1〜45.9）の内で、乗り込んだ島津勢が土台の中に生まれ押し出されていた。櫓の前の空き地 (18,34) から出す
        // 12/05 03:50 UTC クラウド伏見の一時間の持ち主（act bot POSLOG：二番手が隅櫓 (16,38) を離れ二の丸の東 (30,−9) の味方を追い、本人は (0,18) で三十七m 届かず段が時切れの百五秒・①の討ち取り0〜1）：
        //   二手とも nudge の探す広さを二十六m で止め、櫓の前へ引き戻す（共通の spec.seekCap）
        // 先手も後続と同じ梯子から出す。出現位置が別の曲輪へずれると救援先に届かない。
        foes: () => [{ ...keep('梯子を越えた島津勢', { x: 18, z: 34 }, 'shimazu', [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 7 }, { type: 'gun', n: 2 }], { morale: 97, dmg: 0.26, seek: 26 }), seekCap: 26, noGuard: true }],
        // 11/19 06:45 UTC クラウド持ち主（act bot：本人が五十秒かけて隅櫓に着く前に三の丸の味方が島津勢を討ち尽くし、①の本人の討ち取り0〜3）：
        //   梯子は一度きりでない。二番手を同じ梯子の下から出す（本人が着く頃に櫓の前で斬り合う相手が残る）
        //   06:55 UTC：二十六秒では POSLOG で本人（大手の外で崩れた宇喜多勢と斬り合い、段の五十秒目に着く）が着く前に動揺して崩れた（①の討ち取り 0・0・1）→四十四秒・十八秒は崩れない
        later: [{ t: 44, say: ['島津の侍', '続け！　梯子を離すな'], foes: () => [{ ...keep('梯子を続いて越えた島津勢', { x: 18, z: 34 }, 'shimazu', [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 6 }], { morale: 97, dmg: 0.24, seek: 24 }), noRout: 18, seekCap: 26, noGuard: true }],
          // 12/26 15:05 UTC クラウド伏見の一時間の持ち主（act bot --mobile 1442：236秒、櫓の前 (6,47) で一の手の残り十と二の手八が重なり、本人の二m 内に囲まれ命99→0）：
          //   二の手は一の手の残りが四人を切るまで（遅くとも三十秒）待つ（共通の waitFew・数と刃は同じ・__apx.k01wf1=0 で前）
          ...(globalThis.__apx?.k01wf1 === 0 ? {} : { waitFew: 4, waitMax: 30 }) }],
        noRefill: true, onEnd: (rt2) => this.delay(rt2, 8) }), { hardLimit: globalThis.__apx?.k01hard1 !== 0 }),
      // ② 破城隊：掛矢と丸太で三の丸の門を叩く寄せ手
      // 12/24 17:55 UTC クラウド 伏見の一時間の持ち主（act bot 1528：二の手の七人が門の外の土橋に残って段が閉じず、本人は門の内に留まり 1226秒で切り上げ）：
      //   ③も①と同じく上限百二十秒で切る（hardLimit・敵の数と刃は同じ・__apx.k01hard3=0 で前）
      Object.assign(cFight({ at: { x: 0, z: 52 }, obj: '三の丸の門で破城隊を止めろ', max: 90, limit: 120,
        say: [['鳥居の侍', '門を叩いておるぞ！　破城隊じゃ']],
        // 11/19 04:05 UTC クラウド持ち主（act bot POSLOG：破城隊の印が段の始めに (10,102) に出て、門 (0,52) まで四十歩を歩く間、本人は門の内で十五秒待った＝共通の「見える所に湧かせない」が門の外の (0,62) を大手の外へずらした）：
        //   門の外の土橋 (0,74) から、ずらさずに出す（本人の居る三の丸の内からは門と塀に隠れる）
        // 12/24 08:25 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 描かず 0813：③の門の内で破城隊の足軽に背と囲みから一太刀25を四つ受け、命99→21→倒れた＝238秒。
        //   0520・0626 の倒れも同じ所）：破城隊の一太刀を⑤⑥の筋書きの組（0.22）に揃える（数・並び・寄せ方は同じ・__apx.k01hajod=0 で前の 0.26）
        foes: () => { sfx('crash', 0.8); return [{ ...keep('三の丸の門を破る破城隊', { x: 0, z: 74 }, 'ukita', [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 9 }], { dmg: globalThis.__apx?.k01hajod === 0 ? 0.26 : 0.22, seek: 30 }), noGuard: true }]; },
        // 11/18 クラウドさ（K281 厚みの物差し：200秒の30〜60m の敵が5人・破城隊の十一人だけで門の外が空いた）：大手の内の土橋 (0,88) に破城隊へ続く宇喜多の二の手を構えさせ、十二秒で門へ寄せる
        // 12/19 06 UTC クラウド伏見の一時間の持ち主（act bot --mobile 描かず 0558：②の門で破城隊と斬り合う間に、この組十七人が十二秒で寄せて背と横から囲み、
        //   受けた傷の百十二がこの組・528秒で命0）：⑥⑨の脇の組と同じく、本人の二十m 内に立つ寄せ手が八人を切ってから出す（遅くとも二十八秒。数と刃は同じ・__apx.k01hajo=0 で前）
        later: globalThis.__apx?.k01hajo === 0
          ? [{ t: 12, say: ['宇喜多の侍', '破城隊に続け！　門を押し破れ'], foes: () => [keep('破城隊に続く宇喜多勢', { x: 0, z: 88 }, 'ukita', [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 12 }, { type: 'gun', n: 3 }], { dmg: 0.24, seek: 60 })] }]
          : ((hd) => [12, 16, 20, 24, 28].map((t, i, a) => ({ t, if: (r) => { if (hd.done) return false; const p = r.player.u.pos;
            const n = r.army.units.filter((u) => u.alive && u.team === 1 && !u.fleeing && !u.isStruct && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 20).length;
            if (n >= 8 && i < a.length - 1) return false; hd.done = true; return true; },
            // 12/23 11:55 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 描かず 1146：この組の鉄砲三人が槍と一緒に本人へ寄り、一m 内から撃ち続け（受けた傷の八十五が鉄砲）③の門の内で命0）：
            //   鉄砲は槍の後ろの土橋 (0,88) に残して遠くから撃たせる（数と刃は同じ・__apx.k01hajog=0 で前）
            foes: () => { rt.say('宇喜多の侍', '破城隊に続け！　門を押し破れ', 3.5); return globalThis.__apx?.k01hajog === 0
              ? [keep('破城隊に続く宇喜多勢', { x: 0, z: 88 }, 'ukita', [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 12 }, { type: 'gun', n: 3 }], { dmg: 0.24, seek: 60 })]
              : [keep('破城隊に続く宇喜多勢', { x: 0, z: 88 }, 'ukita', [{ type: 'samurai', n: globalThis.__apx?.k01hajo2 === 0 ? 2 : 1 }, { type: 'ashigaru', n: globalThis.__apx?.k01hajo2 === 0 ? 12 : 6 }], { dmg: 0.24, seek: 60 }),
                 keep('土橋から撃つ宇喜多の鉄砲', { x: 0, z: 90 }, 'ukita', [{ type: 'gun', n: 3 }], { dmg: 0.24, seek: 12 })]; } }))
            // 12/24 15:05 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 描かず 1458：③の門の内でこの組十四人に横・背から囲まれ、受けた傷の百二がこの組・
            //   三秒で命36→3・299秒で倒れた）：十四人を七人ずつ二つに分け、後の七人は先の組を討ち終えるか四十六秒で出す（数と刃は同じ・__apx.k01hajo2=0 で前）
            // 12/24 23:30 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 描かず 2315：③の 72秒、先の組がまだ本人の脇に残るまま四十六秒の二の手が出て、
            //   先の組と二の手に囲まれ足軽の一太刀55〜67を続けて受け 338秒に倒れた）：二の手は、先の組の本人の二十m 内に立つ者が三人を切ってから出す
            //   （四十六・五十六・六十六秒に見て、遅くとも七十六秒。数と刃は同じ・__apx.k01hajo3w=0 で前）
            .concat(globalThis.__apx?.k01hajo2 === 0 ? [] : globalThis.__apx?.k01hajo3w === 0 ? [{ t: 46, whenClear: true, say: ['宇喜多の侍', 'まだじゃ！　門へ掛かれ'],
              foes: () => [keep('破城隊に続く宇喜多勢の二の手', { x: 0, z: 88 }, 'ukita', [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 6 }], { dmg: 0.24, seek: 60 })] }]
              : ((h2) => [46, 56, 66, 76].map((t, i, a) => ({ t, if: (r) => { if (h2.done) return false; const p = r.player.u.pos;
                const n = r.army.units.filter((u) => u.alive && u.team === 1 && !u.fleeing && u.group?.name === '破城隊に続く宇喜多勢' && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 20).length;
                if (n >= 3 && i < a.length - 1) return false; h2.done = true; return true; },
                foes: () => { rt.say('宇喜多の侍', 'まだじゃ！　門へ掛かれ', 3.5); return [keep('破城隊に続く宇喜多勢の二の手', { x: 0, z: 88 }, 'ukita', [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 6 }], { dmg: 0.24, seek: 60 })]; } })))({})))({}),
        noRefill: true, onEnd: (rt2) => { this.delay(rt2, 8); rt2.say('使番', '大手、破られました！', 2.8); rt2.after(3, () => rt2.say('使番', '西側も敵が入りました！', 2.8)); } }), { hardLimit: globalThis.__apx?.k01hard3 !== 0 }),
      // ③ 最初の後退：二の丸へ。追って来る寄せ手を後ろで止める殿
      (globalThis.__apx?.k01shin3 ? shingari : (st) => st)(cMove({ to: { x: NI.x, z: NI.z + 2 }, obj: '二の丸へ退け', label: '二の丸の口', r: 9, max: 70, limit: 120,
        say: [['鳥居元忠', '二の丸へ！']],
        // 11/18 クラウド（伏見の持ち主）：追い手は本人が (0,32) に来てから出て、その場（三の丸の近正の持ち場の前）を目指したので、近正の手と斬り合ったまま本人へ届かず、
        //   二の丸の口に着いた本人は25秒だれも来ないのを待った（stage_shot 200秒の通しで追い手は (0,76) へ崩れて去った）。早めに出し、行き先を二の丸の口の前に置く（殿）。
        //   本人を狙わせる（hunt）と act bot が道の途中で斬り合い、段が上限の120秒に届いて一度は倒れた。口の前で迎え撃つ形にした
        // 11/18 夜50-13（描かずの通し：追い手は (0,56) に出ても大手に残る近正の手へ向き直り (−6,82) で斬り合い、二の丸の口へ一人も来なかった）：探す輪を十歩にし、口の前の寄り所へ真っすぐ寄せる。寄り所は他の手へ引かれて動くので本人を狙わせる（新手は目の外の大手の奥 z76 に出るので、道の途中では追い付かず口の前で当たる。口まで六十歩で出すと城の西の外 (−43,39) に出て石垣を回り遅れた）。目の外へ遠ざける共通の手（guardSpawn）は大手の奥 (−5,75) へ出し、残る近正の手に討たれて一人も来なかった→本人の二十六歩後ろ（背の方で画面の外）の (0,56) にそのまま出す
        ambush: { d: 36, say: ['宇喜多の侍', '城兵が退くぞ！　付け入れ！'], foes: (rt2) => { const p = rt2.player.u.pos; return [Object.assign(keep('宇喜多勢の追い手', { x: 0, z: 56 }, 'ukita', [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 8 }, { type: 'gun', n: 2 }], { dmg: 0.26, seek: 10 }), { hunt: true, noGuard: true, off: { x: NI.x - p.x, z: NI.z + 7 - p.z } })]; } } }),
        { say: ['宇喜多の侍', '門を閉めさせるな！　押し込め！'], foes: (rt2) => { const p = rt2.player.u.pos; return [Object.assign(keep('宇喜多勢の追い手の二の手', { x: 0, z: 30 }, 'ukita', [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 7 }], { dmg: 0.22, seek: 14 }), { noGuard: true, off: { x: NI.x - p.x, z: NI.z + 6 - p.z } })]; } }),
      // ④ 門を閉め、数秒の静けさ → 外から門を叩く音「また来る。」
      DP.rest({ dur: 10, heal: 0.5, next: { x: -14, z: -7, label: '二の丸の西' },
        fn: (rt2) => {
          this.shut(rt2, 'ni_s'); this.delay(rt2, 10);
          // 11/18 クラウド見回り：上林の手を門の静けさの間に西の口の内（本人の脇）へ引き入れる。石垣の外に残すと⑤の小早川勢がそこで斬り合ったまま崩れ、本人に届かなかった
          { const ck = rt2.flags.chikuan; if (ck && ck.count) Object.assign(ck, { anchor: { x: -19, z: -3 }, fixed: false, stay: false, noAI: true, order: 'hold' }); }
          // 11/19 03:50 UTC クラウド持ち主（act bot POSLOG：⑤に入って二十秒、本人が印に着く前に小早川勢十四人が上林・家忠の手に討たれ残り二人。⑤⑥の八十秒ずつで本人の討ち取り2ずつ）：
          //   二の丸まで退いた兵は疲れている。本人の組でない味方の刃を五割に（数は減らさない。⑧の四割はこれを戻してから掛ける）
          for (const g of rt2.army.groups) if (g.team === 0 && g !== rt2.flags.mine && !g.isPlayerSquad && !g._k01Mid && !g._k01Tired) { g._k01Mid = true; g.dmgMult = (g.dmgMult ?? 1) * 0.5; }
          for (const k of [4, 5.4, 6.8, 8.2]) rt2.after(k, () => sfx('knock', 0.8));
          rt2.after(5, () => rt2.say(nm(rt2), 'また来る。', 2.4));
        } }),
      // ⑤ 二の丸の西：松平家忠の持ち場へ救援。一緒に押し返す（持ち場は z=-7 の空いた帯。z=-12〜-16 には厩と蔵が建つ）
      cHold({ at: { x: -14, z: -7 }, r: 12, dur: K01DUR ? 56 : 40, label: '二の丸の西', obj: '二の丸の西で家忠殿と押し返せ',
        say: [['松平家忠', '来てくれたか！　西の口が持たぬ']],
        waves: () => [
          // 11/18 クラウド見回り（245秒 874×402）：着いても敵が四十m 先の石垣の外で見えず、味方だけの「押し返す」になった。上林の手を内へ引き（④の静けさ）、寄せ手は本人の輪に届くまで崩さない（下の k01West）
          // 同じ見回り：小早川勢は石垣の外の上林の手と斬り合ったまま崩れた。上林の手を西の口の内（本人の脇）へ引き入れ、寄せ手を内へ誘う
          // 11/18 クラウド持ち主（act bot 3回とも「もっと強い奴と斬り合いたい」・名のある将の討ち取り 本人0）：西の口を破る小早川勢の先頭に侍大将（徒歩・名は伏せる）を立てる
          // 11/19 クラウドさ（act bot 2秒の POSLOG：侍大将は西の口の外 (−36,−12) の石垣の下に八十秒留まり、本人 (−14,−7) と塀を挟んだまま組ごと崩れて退いた）：生まれてすぐ西の口を入った内 (−19,−11) の先頭へ
          { t: 0, foes: () => { this.unshut(rt, 'ni_s'); if (!K01_WAIT5_OFF) k01Wait5(rt); if (!K01_GUNALL_OFF) k01GunAll(rt); rt.after(0.3, () => this.taishoFront(rt, '小早川の侍大将', -19, -11, Math.PI / 2)); rt.after(0.5, () => this.taishoHp(rt, '小早川の侍大将')); return [keep('二の丸の西へ寄せる小早川勢', { x: TAIKO.x - 20, z: TAIKO.z - 4 }, 'kobayakawa', [{ type: 'busho', n: 1, o: { name: '小早川の侍大将', hat: 'kabuto_m', keep: true } }, { type: 'samurai', n: 3 }, { type: 'ashigaru', n: 9 }, { type: 'gun', n: 1 }], { dmg: 0.24, morale: 100 })]; } },
          { t: 18, foes: () => [keep('二の丸の口を破った宇喜多勢', { x: 0, z: 14 }, 'ukita', [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 9 }], { dmg: 0.24 })] },
          // 11/19 クラウドさ（act bot 803秒：378秒に印「二の丸の西」に着いても六秒なにも起きない＝小早川勢の残りが西の口の外の石垣の下に留まった）：
          //   ⑨と同じく、持ち場の二十五m 内・本人の十八m 内に寄せ手が居ない時だけ、西の口を入った内 (−20,−11) から次の手
          ...[10, 18, 26, 34, 42, 50, 58].map((t) => ({ t, if: (r) => !r.army.units.some((u) => u.alive && u.team === 1 && !u.fleeing && !u.isStruct && Math.hypot(u.pos.x + 14, u.pos.z + 7) < 25 && Math.hypot(u.pos.x - r.player.u.pos.x, u.pos.z - r.player.u.pos.z) < 18),
            foes: () => [keep('西の口を破った小早川の新手', { x: -20, z: -11 }, 'kobayakawa', [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 5 }], { dmg: 0.22, seek: 30 })] })),
        ],
        // 12/19 10:25 UTC クラウド伏見の一時間の持ち主（act bot --mobile 1002・1008 の6本に4本が⑥で倒れた：⑥の始めから本人の二十五m 内に
        //   ⑤の寄せ手の残り（二の丸の西へ寄せる小早川勢十六〜十七・二の丸の口を破った宇喜多勢四〜十二）が東へ付いて来て、甲賀衆・長束勢と重なり気力0〜18で囲まれた）：
        //   家忠殿の「ここは任せろ」の通り、⑤の寄せ手の残りは⑥の間、二の丸の西の家忠勢の前に留まる（本人が八m 内に寄れば斬り合う。数と刃は同じ・__apx.k01west6=0 で前）
        noRefill: true, onEnd: (rt2) => { this.delay(rt2, 12); rt2.say('松平家忠', 'ここは任せろ。', 2.6);
          // 12/20 04:10 UTC クラウド伏見の一時間の持ち主（act bot --mobile 描かず POSLOG 0354-1：⑤で命99→35 に削られたまま⑥へ入り、
          //   甲賀衆・長束勢・小早川勢に寄られ 539秒に倒れた。④→⑤・⑧→⑨には息を継ぐ間（命五〜六割まで）があるのに⑤→⑥だけ無い）：
          //   家忠殿が西の口を引き受ける間に息を継ぎ、命が五割を切っていれば五割まで戻す（敵の数と刃は同じ・__apx.k01heal6=0 で前）
          { const PU = rt2.player?.u; if (globalThis.__apx?.k01heal6 !== 0 && PU?.alive && PU.maxHp && PU.hp < PU.maxHp * 0.5) PU.hp = PU.maxHp * 0.5; }
          if (globalThis.__apx?.k01west6 === 0) return;
          const W5 = /^(二の丸の西へ寄せる小早川勢|二の丸の口を破った宇喜多勢|西の口を破った小早川の新手)$/;
          const pin = (n) => { if (n <= 0 || rt2.over || (rt2.flags.dp?.i ?? 6) > 6) return; const PP = rt2.player?.u;
            // 12/19 13:20 UTC クラウド伏見の一時間の持ち主（act bot --mobile POSLOG 1249-1・1243-1 の⑥の倒れ2本：⑤から本人に付いて来た広い戦場の本物の備「宇喜多秀家先手の備」七人が
            //   ⑥の始めから本人の十二m 内に残り、甲賀衆・長束勢と重なって気力49→2・命100→0）：二の丸の内（z<20）に入ったこの備も、⑥の間は⑤の残りと同じく西の家忠勢の前に留める（数と刃は同じ・__apx.k01west6b=0 で前）
            const inNi = (g) => globalThis.__apx?.k01west6b !== 0 && (g.wideReal || g._fujinRow != null || g._fjN) && g.units.some((u) => u.alive && u.pos.z < 20 && Math.abs(u.pos.x) < 40);
            for (const g of rt2.army.groups) if (g.team === 1 && (W5.test(g.name || '') || inNi(g)) && g.count && !g.routed && g.order !== 'flee') {
              Object.assign(g, { anchor: { x: -15, z: -5 }, order: 'hold', aggro: 3, seekRange: 4, focus: null });
              // 12/19 15:50 UTC クラウド伏見の一時間の持ち主（act bot --mobile 1535：⑤の終わりに本人の八m 内に居た小早川勢が、⑥へ退く本人に (−4,−16)→(2,−23) と
              //   八m 内のまま付いて来て離れず、気力0の背に足軽・侍の一太刀11〜12を五つ受け命41→0）：西の口の前 (−15,−5) から十二m より離れた者は、本人が近くても持ち場へ戻す（__apx.k01leash6=0 で前）
              // 12/26 06:30 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 描かず 0605 の 489秒の倒れ：⑤の終わりに本人が西の口の前 (−17,−12) に居て、
              //   ⑥の東へ歩く道で留めた小早川勢の八m 内を通り、命57→31→4 と一太刀を受け続けた（八m 内は狙いを外さない）＝家忠殿の「ここは任せろ」が効かない）：
              //   ⑥の初めの十二秒だけ、命が六割を切った本人を狙う留めた組は八m 内でも狙いを外して持ち場へ戻す（数と刃は同じ・__apx.k01go6=0 で前）
              const go6 = globalThis.__apx?.k01go6 !== 0 && n > 118 && PP?.maxHp && PP.hp < PP.maxHp * 0.6;
              for (const u of g.units) if (u.alive && PP?.alive && u.target === PP && (go6 || Math.hypot(u.pos.x - PP.pos.x, u.pos.z - PP.pos.z) > 8 || (globalThis.__apx?.k01leash6 !== 0 && Math.hypot(u.pos.x + 15, u.pos.z + 5) > 12))) { u.target = null; u.aiT = 0; if (go6 || (globalThis.__apx?.k01leash6 !== 0 && Math.hypot(u.pos.x + 15, u.pos.z + 5) > 12)) { u.moveTo = { x: -15 + (Math.random() - 0.5) * 6, z: -5 + (Math.random() - 0.5) * 6 }; u.aiT = 1.5; } }
              // 12/26 10:35 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 描かず POSLOG 1025：⑥の 445〜471秒、留めた「二の丸の西へ寄せる小早川勢」十二人が
              //   持ち場 (−15,−5) から二十m 先の二の丸の東 (5,3) で本人を囲み、侍の一太刀十三を重ね命58→5（小早川勢から133）＝上の戻しは本人を狙う者だけで、
              //   本人の組の者・本人の脇の味方と斬り合う者は持ち場の外に残り、その場で本人へ向き直った）：⑥の間、持ち場から十四m より離れた者は狙いに関わらず持ち場へ戻す
              //   （数と刃は同じ・?k01home6=0 で前）
              if (!K01_HOME6_OFF) for (const u of g.units) if (u.alive && !u.atk && Math.hypot(u.pos.x + 15, u.pos.z + 5) > 14) { u.target = null; u.moveTo = { x: -15 + (Math.random() - 0.5) * 6, z: -5 + (Math.random() - 0.5) * 6 }; u.aiT = 1.5; } 
              // 12/27 15:10 UTC クラウド 伏見の一時間の持ち主（今の main の act bot --mobile 描かず --speed=4 THREE_LOCAL POSLOG 1458 の3本＝達成1・倒れ2：428秒・508秒 ⑥二の丸の真ん中 (1,1)・(−3,−3) で、
              //   留めた「二の丸の西へ寄せる小早川勢」が持ち場 (−15,−5) から十六m 先で本人へ斬りかかったまま（u.atk が残る者は上の戻しに掛からない）、寝返った甲賀衆と重なり命60→0。
              //   倒れの傷の四割（26・59）が小早川勢）：⑥の間、命が六割を切った本人を狙う留めた組の者は、持ち場から十m より離れていれば振りかぶりの途中でない限り斬り合いを解いて持ち場へ戻す
              //   （⑥の寄せ手の甲賀衆・長束勢は同じ・兵の数と刃・出し入れは触らない・?k01hurt6=0 で前）
              if (!K01_HURT6_OFF && PP?.alive && PP.maxHp && PP.hp < PP.maxHp * 0.6) for (const u of g.units) if (u.alive && !u.swing && (u.target === PP || u.atk) && Math.hypot(u.pos.x + 15, u.pos.z + 5) > 10 && rt2.army.duel?.foe !== u) { u.target = null; u.atk = null; u.moveTo = { x: -15 + (Math.random() - 0.5) * 6, z: -5 + (Math.random() - 0.5) * 6 }; u.aiT = 1.5; } }
            rt2.after(1, () => pin(n - 1)); };
          pin(130); } }),
      // ⑥ 別の方向から突破：松の丸の甲賀衆が寝返り、二の丸の東へ。少し後に家忠の討死を使番が知らせる（戻らない）
      cHold({ at: { x: 8, z: -7 }, r: 14, dur: K01DUR ? 56 : 42, label: '二の丸の東', obj: '二の丸の東を食い止めよ',
        say: [['鳥居の侍', '松の丸が燃えておる！　甲賀衆が寝返ったぞ']],
        waves: () => [
          // 11/21 23:50 UTC クラウド伏見の持ち主（K582・act bot --mobile 6回に1〜2回、444〜480秒に⑥東の口 (8,−7) で長束勢20と寝返った甲賀衆16が十一秒で一度に寄り、命百から倒れた）：
          //   長束勢は松の丸の甲賀衆の火の手を見てから寄せる形で、九秒遅らせる（数と刃は同じ・両方と当たる決まりも同じ）
          // 12/12 07:00 UTC クラウド伏見の一時間の持ち主（act bot --mobile POSLOG 0648：⑥の八十七秒で本人の二十五m 内の寄せ手は 0〜8人・本人の討ち取り1、
          //   寄せ手は甲賀衆十一人が二十五秒で味方に討たれて崩れた＝本人が斬り合う前に終わる）：⑥の間だけ本人の組でない味方の刃を六割に（⑤の五割に重ねて三割・数は同じ・段の終わりで戻す・__apx.k01east=0 で前）
          { t: 2, foes: () => { // 12/19 10:30 UTC クラウド伏見の一時間の持ち主（甲賀衆を二手に・⑤の残りを西に留めた後も act bot --mobile 6本に3本が⑥で、味方の刃三割のまま甲賀衆・長束勢・小早川先手の三十余に気力0〜11で囲まれ倒れた）：
            //   寄せ手が分かれて来るようになったので、⑥の味方の刃を六割へ落とす k01east は既定で止める（⑤の五割は残す・__apx.k01east=1 で前）
            if (window.__apx?.k01east === 1) for (const g of rt.army.groups) if (g.team === 0 && g !== rt.flags.mine && !g.isPlayerSquad && !g._k01East) { g._k01East = true; g.dmgMult = (g.dmgMult ?? 1) * 0.6; }
            // 12/19 09:40 UTC クラウド伏見の一時間の持ち主（今の main で act bot --mobile 描かず 0917〜0927 の7本＝達成1・倒れ6、そのうち4本が⑥：
            //   二の丸の東の南 (2〜14,4〜9) で寝返った甲賀衆十一人に背と横から一度に囲まれ、甲賀衆だけで45〜136を受けた）：
            //   甲賀衆は松の丸から二手に分かれて出る（六人と五人・七秒おき）。長束勢はその後へ五秒遅らせる（合わせの数と刃は同じ・__apx.k01koka2=0 で前）
            if (window.__apx?.k01koka2 === 0) return [keep('寝返った甲賀衆', MATSU, 'maru', [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 8 }, { type: 'gun', n: 1 }], { dmg: 0.24 })];
            // 12/24 20:50 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 描かず 1938：514秒 ⑥で甲賀衆の足軽と鉄砲に距0.8〜1.6で囲まれ、鉄砲だけで45を受け倒れた）：
            //   ③の土橋の鉄砲と同じく、甲賀衆の鉄砲一人は槍の組から分けて松の丸に残し遠くから撃たせる（数と刃は同じ・__apx.k01kokag=0 で前）
            if (window.__apx?.k01kokag === 0) return [keep('寝返った甲賀衆', MATSU, 'maru', [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 4 }, { type: 'gun', n: 1 }], { dmg: 0.24 })];
            return [keep('寝返った甲賀衆', MATSU, 'maru', [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 4 }], { dmg: 0.24 }),
              keep('松の丸から撃つ甲賀衆の鉄砲', MATSU, 'maru', [{ type: 'gun', n: 1 }], { dmg: 0.24, seek: 12 })]; } },
          // 12/23 07:25 UTC 同じ持ち主（長束勢を待たせた後の 0724-a：531秒 ⑥で甲賀衆の二手が七秒おきに揃い十五人に寄られ命87→43）：甲賀衆の二の手も、
          //   本人の二十m 内の寄せ手が八人を切ってから入れる（遅くとも二十一秒・数と刃は同じ・__apx.k01naga=0 で前）
          ...(window.__apx?.k01naga === 0 ? [{ t: 9, foes: () => window.__apx?.k01koka2 === 0 ? [] : [keep('寝返った甲賀衆', MATSU, 'maru', [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 4 }], { dmg: 0.24 })] }]
            : window.__apx?.k01koka2 === 0 ? [] : ((kg) => (K01_LATE6_OFF ? [9, 12, 15, 18, 21] : [9, 12, 15, 18, 21, 24, 27, 30]).map((t, i, a) => ({ t, k01Required: i === a.length - 1, if: (r) => { if (kg.done) return false; const p = r.player.u.pos;
              const n = r.army.units.filter((u) => u.alive && u.team === 1 && !u.fleeing && !u.isStruct && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < K01_R6).length;
              // 12/26 05:30 UTC 同じ持ち主（koka5 の act bot --mobile 0508-a：⑥の始めから⑤の小早川勢の残り五〜八が本人の二十m 内に留まり、門が開かぬまま
              //   二十一秒・三十秒に甲賀衆の二の手と長束勢が押し込みで揃い、481〜496秒に十三人に寄られ命63→0）：押し込みの時を甲賀衆の二の手は三十秒・長束勢は三十八秒へ遅らせる
              //   （小早川勢と同じ。数と刃は同じ・?k01late6=0 で前）
              // 12/26 05:10 UTC クラウド 伏見の一時間の持ち主（POSLOG 0348：481秒 ⑥二の丸の東で甲賀衆の二の手が一の手の残りと重なり本人の二十五m 内に十一人）：
              //   長束勢と同じく八→五（遅くとも二十一秒・数と刃は同じ・?k01koka5=0 で前）
              if (n >= (K01_KOKA5_OFF ? 8 : 5) && i < a.length - 1) return false; kg.done = true; return true; },
              foes: () => [keep('寝返った甲賀衆', MATSU, 'maru', [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 4 }], { dmg: 0.24 })] })))({})),
          // 12/23 07:20 UTC クラウド伏見の一時間の持ち主（act bot --mobile 描かず 0710 の3本＝達成2（746・758秒）・倒れ1（411秒 ⑥二の丸の南 (6,5) で
          //   甲賀衆十六と長束勢五に一度に寄られ、避けたまま速さ0で二十五秒囲まれ命0）：長束勢は、本人の二十m 内の寄せ手が八人を切ってから入れる
          //   （小早川勢と同じ。遅くとも三十秒・数と刃は同じ・__apx.k01naga=0 で前）
          ...(window.__apx?.k01naga === 0 || window.__apx?.k01koka2 === 0 ? [{ t: window.__apx?.k01koka2 === 0 ? 11 : 16, foes: () => [keep('長束勢', { x: MATSU.x + 6, z: MATSU.z + 4 }, 'maru', [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 8 }, { type: 'bow', n: 3 }], { dmg: 0.24 })] }]
            // 12/26 00:10 UTC クラウド 伏見の一時間の持ち主（act bot --mobile POSLOG 2353：甲賀衆四人が九m に居る内に長束勢が入り、544〜558秒に二組に挟まれ十四秒で命68→5）：
            //   長束勢は、本人の二十m 内の寄せ手が五人を切ってから入れる（八→五。遅くとも三十秒は同じ・数と刃は同じ・?k01naga5=0 で前）
            : ((ng) => (K01_LATE6_OFF ? [16, 19, 22, 25, 28, 30] : [16, 19, 22, 25, 28, 31, 34, 38]).map((t, i, a) => ({ t, k01Required: i === a.length - 1, if: (r) => { if (ng.done) return false; const p = r.player.u.pos;
              const n = r.army.units.filter((u) => u.alive && u.team === 1 && !u.fleeing && !u.isStruct && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < K01_R6).length;
              if (n >= (K01_NAGA5_OFF ? 8 : 5) && i < a.length - 1) return false; ng.done = true; return true; },
              foes: () => [keep('長束勢', { x: MATSU.x + 6, z: MATSU.z + 4 }, 'maru', [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 8 }, { type: 'bow', n: 3 }], { dmg: 0.24 })] })))({})),
          // 11/28 11:10 UTC クラウド伏見の一時間の持ち主（?lang=en・--mobile の act bot 3本に1本：560秒 ⑥二の丸の東 (5,8) で長束勢・甲賀衆・小早川勢の三組に
          //   同時に囲まれ倒れた）：家忠の討死の知らせは二十二秒のまま。西から入る小早川勢は、本人の二十m 内に立つ寄せ手が八人を切ってから入れる（遅くとも三十八秒）
          { t: 22, say: ['使番', '松平殿、討死！'], foes: () => { this.ieFall(rt); return []; } },
          ...((kob) => [22, 26, 30, 34, 38].map((t, i, a) => ({ t, k01Required: i === a.length - 1, if: (r) => { if (kob.done) return false; const p = r.player.u.pos;
            const n = r.army.units.filter((u) => u.alive && u.team === 1 && !u.fleeing && !u.isStruct && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 20).length;
            if (n >= 8 && i < a.length - 1) return false; kob.done = true; return true; },
            foes: () => [keep('二の丸の西を破った小早川勢', { x: -18, z: -8 }, 'kobayakawa', [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 8 }], { dmg: 0.24 })] })))({}),
          // 11/18 クラウド持ち主（act bot 804秒：段に入って百九秒の592秒に印「二の丸の東」へ戻っても六秒なにも起きない＝手が22秒で尽きていた）：
          //   ⑨と同じく、印の二十五m 内に寄せ手が居ない時だけ、東の口から松の丸の寝返り勢の後続（段の終わりは待たせない）
          // 12/12 13:12 UTC クラウド伏見の一時間の持ち主（act bot --mobile 1305-1：⑥の 302〜308秒、本人が東の口 (21,−12) に立った所へこの組が湧き、
          //   囲まれて六秒で命100→0（後続139））：⑨と同じく、本人から十四m より近い時は湧く所を本人から十四m 先へずらす（数と刃は同じ・__apx.k01ato=0 で前）
          ...[46, 56, 66, 76, 86, 96, 106].map((t) => ({ t, if: (r) => !r.army.units.some((u) => u.alive && u.team === 1 && !u.fleeing && !u.isStruct && Math.hypot(u.pos.x - 8, u.pos.z + 7) < 25),
            foes: () => [keep('東の口から入る甲賀衆の後続', globalThis.__apx?.k01ato === 0 ? { x: 21, z: -12 } : k01Off(rt, { x: 21, z: -12 }), 'maru', [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 6 }], { dmg: 0.24, seek: 30 })] })),
        ],
        // 11/19 04:05 UTC クラウド持ち主：④で掛けた味方の疲れ（刃五割）は⑤⑥の間だけ。残すと⑤⑥の寄せ手の残りが本丸の段へ流れ、act bot が⑨で二回続けて囲まれて倒れた
        // 11/28 06:50 UTC クラウド伏見の一時間の持ち主（?lang=en・--mobile の act bot 3本に1本：536秒 ⑦の間、段の終わりで崩れた長束勢十四人が
        //   松の丸の生まれ所 (40,−13) へ逃げ戻り、口が一つだけの曲輪の内で行き先無しのまま一点に重なり止まった）：段の終わりから十五秒後も
        //   松の丸の内に残り、本人から二十五m より遠い⑥の寄せ手は、燃える松の丸の東の外へ抜けたものとして下げる（本人の目の届く所の兵は消さない）
        // 12/24 01 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 描かず 0109・0118 の二本とも：上林竹庵の手が竹庵一騎だけになって本丸の内 (−8,−45) に
        //   入り、討たれない印と空の onWound のまま寄せ手に打たれ続けた＝倒れない兵（止められた倒しの呼び38）。⑧の休みで刀も無く崩れ落ちていた）：
        //   太鼓の丸（二の丸の東）が破られた所で、竹庵をその場に留め、討たれる時は本当に倒れるようにする（⑧の fall は残りの締め・__apx.k01chik=0 で前）
        noRefill: true, onEnd: (rt2) => { if (globalThis.__apx?.k01chik !== 0) this.postFall(rt2, '上林竹庵', rt2.flags.chikuan); this.delay(rt2, 12); for (const g of rt2.army.groups) if (g._k01Mid && !g._k01Tired) { g._k01Mid = false; g.dmgMult = (g.dmgMult ?? 0.5) / 0.5; }
          for (const g of rt2.army.groups) if (g._k01East) { g._k01East = false; g.dmgMult = (g.dmgMult ?? 0.6) / 0.6; }
          rt2.after(15, () => { if (rt2.over) return; const P = rt2.player?.u?.pos;
            for (const g of rt2.army.groups) if (g.team === 1 && /甲賀衆|長束勢/.test(g.name || '')) for (const u of g.units.slice())
              if (u.alive && u.pos.x > 27 && u.pos.x < 48 && u.pos.z > -32 && u.pos.z < -10 && (!P || Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 25)
                //   12/25 17:50 UTC 同じ持ち主（CLAUDE.md の一番の禁止「映っている兵が消えるのは一切禁止」）：画面に映る兵はカメラの八十m 内（despawn が歩いて退かせる）の者だけ下げる。?k01memvis=0 で前
                && (K01_MEMVIS_OFF || u.offscreen === true || (u.camD ?? 999) < 80 || (u.camD ?? 0) > Math.min(rt2.scene?.fog?.far || 150, rt2.camera?.far || 150))) rt2.army.despawn(u); }); } }),
      // ⑦ 本丸へ退く
      // 11/18 クラウドさ（act bot 915秒）：着きの輪が八m だと本丸の口 (0,-34) の外で「着いた」になり、⑧で門を閉めると本人が外に残った。
      //   ⑨⑩を二の丸の西 (−23,3)・本丸の西の外 (−23,−31) で過ごし、⑪の裏口へ寄れず打ち切りまで立った。着きは口を入った内で
      shingari(cMove({ to: { x: HON.x, z: HON.z + 4 }, obj: '本丸へ退け', label: '本丸の口', r: 5, max: 70, limit: 120,
        say: [['鳥居元忠', '本丸へ。門を閉めよ']],
        ambush: { d: 20, say: ['島津の侍', '残るは本丸ぞ！'], foes: () => [keep('二の丸を乗っ取った島津勢', { x: 0, z: -14 }, 'shimazu', [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 7 }])] } }),
        { say: ['島津の侍', '門を閉めさせるな！'], foes: (rt2) => { const p = rt2.player.u.pos; return [Object.assign(keep('二の丸から追う島津勢', { x: 0, z: -12 }, 'shimazu', [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 6 }], { dmg: 0.22, seek: 14 }), { noGuard: true, off: { x: HON.x - p.x, z: HON.z + 9 - p.z } })]; } }),
      // ⑧ 本丸だけが残る。援軍は来ない。内藤の大旗が西の丸に倒れている
      DP.rest({ dur: 14, heal: 0.6, next: globalThis.__apx?.k01h9at === 0 ? { x: HON.x + 2, z: HON.z - 8, label: '本丸' } : { x: HON.x + 1, z: HON.z - 1, label: '本丸' },
        fn: (rt2) => {
          this.shut(rt2, 'hon_s'); this.burn(rt2); this.naitoFall(rt2);
          // 11/28 10:20 UTC クラウド伏見の一時間の持ち主（K516・K582 英語の act bot --mobile 3本に1本：595秒、⑨の始めに本丸の口の外 (1,−26) で
          //   ⑥の「寝返った甲賀衆」と「二の丸の西を破った小早川勢」の残りに背から足軽二十を続けて受け命81→0。前の段の寄せ手が本丸の門を閉めた後も残り、⑨の寄せに重なっていた）：
          //   本丸の門を閉める時、本丸のそばに残る前の段の寄せ手（陣・名のある将でない組）は崩して退かせる（消さない。⑨⑩の寄せの数と刃は同じ）
          for (const g of rt2.army.groups) {
            // 11/29 04:12 UTC クラウド伏見の一時間の持ち主：段の寄せの組は fixed・k712here の印を持ち、g.fixed で外すとここが効いていなかった（⑩の終わりと同じ）。陣だけを外す
            if (g.team !== 1 || (g.fixed && !g.k712here) || g.noAI || g.routed || !g.count) continue;
            if (g.units.some((u) => u.alive && u.name)) continue;
            if (g.units.some((u) => u.alive && !u.isStruct && Math.hypot(u.pos.x - HON.x, u.pos.z - HON.z) < 50)) { g.noRout = false; g.morale = 0; }
          }
          rt2.flags.k01NoAid = true;   // ここから後は味方の新手を出さない（def.reserveNoAlly）
          // 11/18 21:10 UTC クラウド持ち主（act bot 3回の POSLOG：⑨の百秒余り、本人の二十五m 内の寄せ手が0〜6人。破って入る組を本丸の味方が先に討ち尽くし、
          //   本人の討ち取りは⑨⑩で0〜2）：十三日の籠城で本丸の兵は疲れ切っている。本人の組でない味方の刃を四割に（数は減らさない）
          for (const g of rt2.army.groups) if (g.team === 0 && g !== rt2.flags.mine && !g._k01Tired) { g._k01Tired = true; g.dmgMult = (g.dmgMult ?? 1) * (g._k01Mid ? 0.8 : 0.4); }
          for (const nn of ['松平近正', '上林竹庵']) this.fall(rt2, nn);
          this.fallAll(rt2, [rt2.flags.chika, rt2.flags.chikuan]);
          rt2.after(1, () => rt2.say('若い兵', '援軍は来ますか？', 2.6));
          rt2.after(5.5, () => rt2.say('使番', '援軍は……ございませぬ。', 2.8));
          rt2.after(8.8, () => rt2.say('鳥居元忠', 'そうか。', 2.2));
          for (const k of [10, 11.5, 13]) rt2.after(k, () => sfx('knock', 0.9));
          // 11/18 クラウド kaito2（act bot 0906：557秒 印「本丸」に着いて六秒なにも起きない＝8.8秒の「そうか。」から段の終わりの14秒まで台詞が無かった）：門を叩く音に合わせて一言
          rt2.after(11.6, () => rt2.say('鳥居の侍', '門を破りに来ます。構えよ！', 2.2));
        } }),
      // ⑨ 本丸：敵が中へ入る。元忠も前に出る。「殿、奥へ！」に退かない
      // 11/20 クラウド k365-cloud-09（司令塔の決め②：本人の背が壁になる守りの場所に輪）：本丸の真ん中 (0,−47) から、北の石垣（z −62）を背に・天守（−9,−53）を西の脇にした (2,−54) へ
      // 12/19 19:50 UTC クラウド伏見の一時間の持ち主（act bot --mobile POSLOG 1901：⑨の六十秒、本人は持ち場 (2,−54) の内に立ち近くの敵 0〜1、
      //   寄せ手 34 は本丸の口 (0,−37) の内で味方と組み、十五m 奥の本人へ来ない＝本人の斬り合いが空く・K780）：史実の元忠は本丸の門の内で寄せ手を迎えた。
      //   持ち場を口寄りの (1,−47) へ（輪の十二m が口の内に届く。敵の数と刃は同じ・__apx.k01h9at=0 で前）
      cHold({ at: globalThis.__apx?.k01h9at === 0 ? { x: HON.x + 2, z: HON.z - 8 } : { x: HON.x + 1, z: HON.z - 1 }, r: 12, dur: K01DUR ? 48 : 36, label: '本丸', obj: '本丸で最後まで持ちこたえろ',
        say: [['鳥居の侍', '殿、奥へ！'], ['鳥居元忠', '退かぬ。']],
        waves: () => roomy(rt, [
          // 11/18 クラウド持ち主（act bot 661秒「簡単すぎる・もっと強い奴と斬り合いたい」・名のある将の討ち取り0）：本丸へ破って入る一の手に、宇喜多の侍大将（徒歩・名は伏せる）を立てる
          // 11/18 クラウドさ（act bot 582秒：印「本丸」に着いても六秒なにも起きない）：一の手は二の丸の内 (0,-16) でなく、本丸の口の前の土橋 (0,-23) から。門が破れてすぐ十m 先に寄せ手が見える
          // 11/18 クラウド持ち主（act bot 3回 名のある将の討ち取り0：1秒の POSLOG で侍大将は組の後ろ (−14,33) に生まれ、本丸の口の南 (5,−18) で止まり、本人に一度も届かず hp456 のまま残った）：
          //   侍大将だけは破れた門の内 (0,−29) の先頭に立てる。十六歩内の本人へ共通の一騎打ちで挑む
          { t: 1, foes: () => { this.unshut(rt, 'hon_s'); sfx('crash', 0.8); rt.after(0.3, () => this.taishoAt(rt)); return [keep('本丸へ破って入る宇喜多の侍大将', { x: 0, z: Math.max(-29, (rt.player?.u?.pos.z ?? -99) + 9) }, 'ukita', [{ type: 'busho', n: 1, o: { name: '宇喜多の侍大将', hat: 'kabuto_m', keep: true } }], { dmg: 0.28, mass: 0 }), keep('本丸へ寄せる宇喜多勢', { x: 0, z: Math.max(-23, (rt.player?.u?.pos.z ?? -99) + 9) }, 'ukita', [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 7 }, { type: 'gun', n: 2 }], { dmg: 0.2 })]; } },
          // 12/05 13:15 UTC クラウド伏見の一時間の持ち主（act bot --mobile POSLOG_X 1257-3 の 396〜406秒：⑨の始めに本人が本丸の口の外 (0,−30) に居て、侍大将が一m 先 (0,−29) に湧き、
          //   ⑦から追ってきた新手と挟まれ命80→4→倒れた）：侍大将も宇喜多勢と同じく、本人が口の外に居る時は本人の九m 南から出す（数と刃は同じ）
          // 11/21 08:58 UTC クラウド伏見の持ち主（act bot 携帯の見なし 503秒：⑨の始めに本人が本丸の口の外 (−1,−24) に居て、宇喜多勢十六人がその上 (0,−23) に湧き、侍大将と挟まれ十二秒で倒れた）：
          //   本人が口の外に居る時だけ、宇喜多勢は本人の九m 南（寄せ手の来る側）から出す。数と刃は同じ
          // 11/21 クラウド伏見の持ち主（K582 の関所・act bot を iPhone 横の見なしで3回：2回が⑨本丸の始め 504〜564秒に倒れた＝侍大将と斬り合う間に
          //   この組の足軽・侍に背から一太刀25〜30 を続けて受けた）：侍大将の一騎打ちの刃（0.28）はそのまま、取り巻く宇喜多勢だけ後の新手と同じ 0.22 に（数は同じ）
          // 11/18 18:10 UTC クラウド持ち主（act bot 2回の倒れの傷に長束勢 25・足軽の一太刀25＝命の四分の一）：この段の他の手と同じ一太刀 0.28 に（数は同じ）
          // 11/19 07:00 UTC クラウド持ち主（act bot 6回で2回⑨⑩で倒れた：⑨で命 94→35 に削られ⑩で尽きる）：二の手の長束・島津の一太刀を 0.28→0.24。数は減らさない
          // 11/22 03:50 UTC クラウド伏見の持ち主（K582・英語の act bot --mobile 3本に1本：548秒、侍大将の後に本人が口の内の西 (−11,−37) へ寄った所へ
          //   長束勢が本人の十m 脇 (−14,−27) に湧き（本丸の口の寄せは見える所に湧かせない決まりを外している）、背から一太刀二十を六秒に六つ受けて命97→0）：
          //   脇の二組は本人から十四m より近い時だけ、本人から湧く所への向きのまま十四m 先へずらして出す。数と刃は同じ
          // 11/28 10:50 UTC クラウド伏見の一時間の持ち主（?lang=en・--mobile の act bot 3本に1本：589秒、本丸の口の内 (−1,−28) で侍大将と斬り合う間に
          //   長束勢に背と横から足軽の一太刀二十を続けて受け命84→0）：脇の二組は、本人の二十m 内に立つ寄せ手が八人を切ってから出す（遅くとも三十秒。数と刃は同じ）
          ...((sd) => [14, 18, 22, 26, 30].map((t, i, a) => ({ t, k01Required: i === a.length - 1, if: (r) => { if (sd.done) return false; const p = r.player.u.pos;
            const n = r.army.units.filter((u) => u.alive && u.team === 1 && !u.fleeing && !u.isStruct && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 20).length;
            if (n >= 8 && i < a.length - 1) return false; sd.done = true; return true; },
          foes: () => [keep('西の丸から寄せる長束勢', k01Off(rt, { x: -14, z: -27 }), 'toyotomi', [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 4 }, { type: 'gun', n: 2 }], { dmg: 0.2 }), keep('東から寄せる島津勢', k01Off(rt, { x: 16, z: -27 }), 'shimazu', [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 4 }, { type: 'gun', n: 2 }], { dmg: 0.2 })] })))({}),
          { t: 24, foes: () => [keep('本丸へ寄せる小早川勢', { x: 8, z: -18 }, 'kobayakawa', [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 7 }, { type: 'bow', n: 3 }], { dmg: 0.17 })] },
          // 11/18 クラウド kaito2（act bot 6回で2回この段で倒れた：0256 は小早川の足軽の一太刀が25ずつ四つ・0241 は新手と侍）：三の手の小早川の刃を0.28→0.2。数は減らさない
          // 11/18 夜50-13（act bot 668秒：印「本丸」に着いても六秒なにも起きない＝三の手までが崩れた後、段の残りに寄せ手が居ない）：⑩と同じく、本丸の印の二十五m 内に寄せ手が居ない時だけ、破れた口から次の手
          // 11/18 クラウド持ち主（act bot 803秒：段に入って九十七秒の711秒に印「本丸」へ戻っても六秒なにも起きない＝空きの時の手が72秒で尽きていた）：空きの時の手を百二十秒まで続ける
          //   （直した後の act bot 715秒：段に入って六十五秒の538秒に同じ＝56秒と72秒の間が空いていた）：空きを見るのを八秒ごとに
          // 壁の向こうや天守台の敵は、本人が迎え撃てる敵として数えない。
          ...[40, 48, 56, 64, 72, 80, 88, 96, 104, 112, 120, 128, 136].map((t) => ({ t, if: (r) => { const P = r.player.u; return !r.army.units.some((u) => u.alive && u.team === 1 && !u.fleeing && !u.isStruct && Math.hypot(u.pos.x - HON.x, u.pos.z - (HON.z - 1)) < 25 && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 18 && Math.abs((u.pos.y ?? 0) - (P.pos.y ?? 0)) < 3 && !r.army.wallBetween(u.pos, 1, P.pos)); },
            
            foes: () => [keep('本丸へ破って入る宇喜多の新手', { x: 0, z: -29 }, 'ukita', [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 6 }], { dmg: 0.22, seek: 30 })] })),
        ]),
        noRefill: true, onEnd: (rt2) => {
          this.delay(rt2, 13); rt2.player.treatWounds(0.8); fushimiPatch(rt2);
          // 11/26 クラウド Sonnet（K674・act bot：⑨の残りと⑩の新手が重なり敵60〜100人で⑩の始めに命100→0）：⑨の終わりに、本丸に残る寄せ手の兵を一人おきに退かせる（侍大将は残す。数は⑩で足りる）
          let k = 0;
          // 段の寄せ手も固定出現の印を持つため、陣だけを除く。
          for (const g of rt2.army.groups) { if (g.team !== 1 || (g.fixed && !g.k712here) || g.routed) continue; for (const u of g.units) if (u.alive && !u.isStruct && u.name !== '宇喜多の侍大将' && Math.hypot(u.pos.x - HON.x, u.pos.z - HON.z) < 45 && (k++ % 2)) { u.civ = true; rt2.army.kill(u, null); } }
        } }),
      // ⑩ 最後の防衛：元忠と並んで戦う。周りの味方が一人ずつ倒れる
      // 11/17 K358：act bot は元忠殿の旗の十一m までしか寄れず（天守の際の石垣）、この段で十八分の打ち切りまで止まった。輪を十四m に・上限を付ける
      cHold({ at: { x: -4, z: -49 }, r: 14, dur: 30, limit: 90, label: '元忠殿の旗', obj: '本丸で最後まで持ちこたえろ',
        say: [['鳥居の侍', 'ここまでですか。'], ['古参の侍', 'まだだ。殿がおられる。']],
            // 11/26 クラウド Sonnet（K674・act bot 3回に1回しか達成せず：⑩の旗で命100→0 を十五秒で受け、本丸の残りの寄せ手に重なる）：⑩の新手の刃を 0.2→0.15。数は同じ
        waves: (rt2) => {
          this.thin(rt2);
          return roomy(rt2, [
            // 11/21 21:50 UTC クラウド伏見の持ち主（K516 英語の act bot --mobile 4回に2回、⑩の始め 602〜648秒に倒れた：本人が本丸の口の内 (−5,−33) に居て、
            //   天守へ寄せる組がその上 (0,−30) に湧き、命百から八秒で尽きた）：⑨と同じく、本人が口のそばに居る時だけ寄せ手は本人の九m 南から出す。数と刃は同じ
            // 11/21 クラウド伏見の持ち主（K582・act bot を iPhone 横の見なしで：⑩天守の口の 655〜683秒に足軽の一太刀25 を四度受けて倒れた）：天守へ寄せる三組の刃を本丸の小早川勢と同じ 0.2 に（数は同じ）
            // 11/22 08:55 UTC クラウド伏見の持ち主（K516・K582 英語の act bot --mobile 3本に1本：690秒、本人が旗から北の本丸の口の内 (−21,−38) へ寄った所へ
            //   天守へ寄せる小早川勢が九m 先 (3,−29) に湧き、二秒で横と背から床の一太刀二十・侍二十四を重ね命64→13）：三組とも本人の十四m 先から出す（長束・島津の k01Off と同じ間合い。数と刃は同じ）
            { t: 3, foes: () => [keep('天守へ寄せる宇喜多勢', k01Spot10(rt2, { x: 0, z: Math.max(-30, k01Lead(rt2)) }), 'ukita', [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 6 }], { dmg: 0.15, seek: 30 })] },
            // 11/28 14:55 UTC クラウド伏見の一時間の持ち主（K582・英語の act bot --mobile 14:35 の回 658秒：⑨から残った宇喜多の侍大将と (11,−55) で斬り合う間に
            //   この組が湧き、横から侍大将の二十四・背から足軽の二十を七秒に五つ受け命100→0）：侍大将が本人の十二m 内に生きている間は、この組を待たせる
            //   （⑨の脇の二組と同じ形。遅くとも三十五秒で出す。数と刃は同じ）
            ...((sd) => [15, 19, 23, 27, 31, 35].map((t, i, a) => ({ t, k01Required: i === a.length - 1, if: (r) => { if (sd.done) return false; const p = r.player.u.pos;
              if (i < a.length - 1 && r.army.units.some((u) => u.alive && u.name === '宇喜多の侍大将' && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 12)) return false; sd.done = true; return true; },
            foes: () => [keep('天守へ寄せる小早川勢', k01Spot10(rt2, { x: 3, z: Math.max(-29, k01Lead(rt2)) }), 'kobayakawa', [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 6 }], { dmg: 0.15, seek: 30 })] })))({}),
            // 11/18 クラウドさ（act bot 785秒：⑨から遅れて旗に着くと、一・二の手は崩れて逃げた後で六秒なにも起きない）：旗の二十五m 内に寄せ手が居ない時だけ、本丸の口から次の手
            // 11/18 クラウド持ち主（act bot POSLOG：⑩の 668〜711秒、印の十六歩に立っても寄せ手は逃げる二人だけで四十秒なにも起きない＝空きの手が66秒で尽きていた）：⑨と同じく八秒ごとに上限の九十秒まで
            // 12/05 13:55 UTC クラウド伏見の一時間の持ち主（act bot --mobile POSLOG 1335-2：⑩の 531〜610秒、本人が旗の脇 (−6,−46) に八十秒立ち討ち取り18のまま。
            //   本人の二十五m 内の寄せ手十一〜二十人は天守台の上や塀の向こうで城方と斬り合い、本人の十二m 内は0＝十八m 内に居るだけで空きの手が出なかった）：
            //   空きの手の見張りは、本人と同じ高さ（三m 内）で塀を挟まない寄せ手だけを数える（出る手の数と刃は同じ）
            // 12/12 07:55 UTC クラウド伏見の一時間の持ち主（K781・POSLOG 0737：本人の十八m 内の寄せ手十三〜十九人が旗の前の元忠の本陣と斬り合うだけで、本人の討ち取りは五十秒動かなかった）：
            //   数えるのは本人を的にしている者か本人の九m 内の者だけ（出る手の数と刃は同じ）
            ...[30, 38, 46, 54, 62, 70, 78, 86].map((t) => ({ t, if: (r) => { const P = r.player.u; return !r.army.units.some((u) => u.alive && u.team === 1 && !u.fleeing && !u.isStruct && Math.hypot(u.pos.x + 4, u.pos.z + 49) < 25 && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 18 && Math.abs((u.pos.y ?? 0) - (P.pos.y ?? 0)) < 3 && !r.army.wallBetween(u.pos, 1, P.pos) && (u.target === P || Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 9)); },
              foes: () => [keep('天守へ寄せる宇喜多の新手', k01Spot10(rt2, { x: 0, z: Math.max(-31, k01Lead(rt2)) }), 'ukita', [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 5 }], { dmg: 0.15, seek: 30 })] })),
          ]);
        },
        noRefill: true, onEnd: (rt2) => {
          this.delay(rt2, 12);
          // 11/18 クラウド（伏見の持ち主）：act bot が最後の段（裏口から抜ける）で倒れた（811秒・cloud-49）。⑩の新手（seek 30）が残ったまま本人を追い、
          //   抜ける道で背中から斬られた。史実どおり寄せ手は元忠の旗へ群がる：本丸の内に残る寄せ手を旗の前へ寄せ、本人へは四歩より近い時だけ構える。手当ては⑨と同じ
          // 11/19 クラウド k365-cloud-09（中学生 bot 2回とも：⑪の四〜五秒で、⑩から本人に斬り掛かっていた島津勢・宇喜多勢の兵に命三割から二太刀で倒れた（745・778秒））：
          //   組を旗の前へ寄せても、兵一人ずつの的（target）が本人のまま残り追ってきた。旗へ寄せる組の兵は本人を的から外す（寄せ手の数・強さは変えない）
          const P = rt2.player?.u, held = [];
          for (const g of rt2.army.groups) {
            // 11/29 03:55 UTC クラウド伏見の一時間の持ち主（K582 act bot --mobile 2本とも⑪で倒れた・POSLOG：⑪の 687秒に「天守へ寄せる小早川勢」が attack・寄せ先 (−2,−53) のまま）：
            //   段の寄せ（b_depth の新手）は fixedSpawn で fixed かつ k712here の印を持ち、g.fixed で外すとここが一つも効いていなかった。陣（k712here の無い fixed）だけを外す
            if (g.team !== 1 || (g.fixed && !g.k712here) || g.routed || !g.count) continue;
            if (!g.units.some((u) => u.alive && (Math.hypot(u.pos.x - HON.x, u.pos.z - HON.z) < 40 || P && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 25))) continue;
            // 11/29 02:20 UTC クラウド伏見の一時間の持ち主（K582・パソコンと英語 --mobile の act bot 2本：⑪へ移った 666〜678秒、旗の北 (−6,−59) で
            //   ⑨⑩の島津・宇喜多・小早川勢に囲まれ八秒に命89→0）：寄せる先を旗の南 (−3,−42)（本人が⑪の内応の兵へ向かう道の上）から旗の南東 (8,−43) へ。構える間合いを四→三歩（数と刃は同じ）
            // 12/05 09:45 UTC クラウド伏見の一時間の持ち主（act bot --mobile 0943：⑪の 550〜556秒、旗の南東へ寄せた島津勢の鉄砲に十三m 先から一発十六・弓に十七m 先から撃たれ、
            //   斬り合いと重なり六秒で命100→16、574秒に鉄砲で倒れた）：⑪の間、寄せ集めた⑨⑩の残りは鉄砲・弓を放たない（旗の元忠へ群がる組。数と斬る刃は同じ）
            //   POSLOG（同じ回）：旗の南東 (8,−43) は内応の兵の出る台所 (13,−54) から十一m で、⑪の本人の十五m 内の敵が 49〜58。寄せる先を旗の西 (−14,−40)（台所から二十八m・裏口の道の外）へ
            Object.assign(g, { anchor: { x: -14, z: -40 }, order: 'hold', aggro: 3, seekRange: 3, focus: null, fire: false, holdFire: globalThis.__apx?.k01hf !== 0, noRout: true });
            for (const u of g.units) if (u.alive && u.target === P) { u.target = null; u.aiT = 0; }
            g._k01Held = true;
            held.push(g);
          }
          // 11/29 04:05 UTC クラウド伏見の一時間の持ち主（K582 POSLOG 0351：寄せ先を替えても⑪の十秒で attack・探す広さ30 に戻り、本人の脇へ寄せ直して命70→0）：
          //   ⑪の始めの二十秒は一秒ごとに寄せ先と構えを掛け直す（数と刃は同じ）
          // 11/29 06:00 UTC クラウド 伏見の一時間の持ち主（英語の act bot --mobile 0550：⑪の二十秒の後に島津・小早川・長束勢が attack に戻り、本丸の北の際 (0,−58) で
          //   内応の兵と斬り合う本人を背から囲み、四十秒で命69→0）：掛け直しは⑪の続く間（九十秒まで）ずっと（数と刃は同じ）
          // 12/05 11:55 UTC クラウド伏見の一時間の持ち主（act bot --mobile 1138 の 529秒：⑪で寄せ集めた西の丸から寄せる長束勢の鉄砲に九m 先から一発・弓にも撃たれ、
          //   囲みと重なり命61→0）：fire:false の組も共通の closeShot（四十五歩の内の本人には撃つ）で撃っていた。⑪の間だけこの戦の world.def（戦ごとの写し）に
          //   strictFireOrders を立て、寄せ集めた組の撃つなを本人にも守らせる（数と斬る刃は同じ。⑪の終わりに戻す）
          { const wd = rt2.army.world?.def; if (wd) wd.strictFireOrders = true; }
          // 12/12 04:05 UTC クラウド伏見の一時間の持ち主（act bot --mobile 0356 の1本：⑪の 652〜664秒、内応の兵を追って本丸の南の口の内 (−6,−34) に立った本人が、
          //   旗の西 (−14,−40) に寄せ集めた⑨⑩の天守へ寄せる宇喜多勢・小早川勢（各三十）の端の者に「構えの間合い三歩」で斬られ、十二秒で命100→0）：
          //   掛け直しの一秒ごとに、寄せ集めた組の者で本人の六m 内に居て本人と斬り結んでいない者は、寄せ先へ下がらせる（数と刃は同じ・__apx.k01away=0 で前）
          // 12/12 08:15 UTC クラウド伏見の一時間の持ち主（act bot --mobile 0805 の1本：⑪の 634〜639秒、本丸の西 (−13,−47) で内応の兵と斬り合う本人を
          //   「西の丸から寄せる長束勢」の鉄砲が十m 先から一発十六・二十七で撃ち、647秒に倒れた＝⑩の終わりに本丸の四十m の外（西の丸の内）に居た組は寄せ集めから漏れ、撃つなが掛かっていなかった）：
          //   掛け直しの一秒ごとに、本人の四十五歩の内に兵の居る寄せ手の組（内応の兵のほか）にも撃つなを掛ける（数と斬る刃は同じ・__apx.k01nofire=0 で前）
          // 12/12 21:45 UTC クラウド伏見の一時間の持ち主（act bot --mobile 2131 の1本：⑪の終わり 631〜637秒、寄せ集めた「本丸へ寄せる小早川勢」の弓の者が本人の一m 内で
          //   打ち掛かりの最中のまま弓で斬り続け命48→0＝上の下がりは打ち掛かり中の者を外していた）：寄せ集めた組の弓・鉄砲の者は、打ち掛かりの最中でも六m 内なら寄せ先へ下がらせる（数と刃は同じ・__apx.k01bowaway=0 で前）
          const away = globalThis.__apx?.k01away !== 0;
          // 12/12 13:10 UTC クラウド伏見の一時間の持ち主（act bot --mobile 1224 の倒れ：⑪ 750秒に鉄砲136・弓80 の削り。撃つなを掛けた組がなお撃っていた）：
          //   共通の K826（鉄砲の戦では g.fire=false でも本人へは撃つ・holdFire だけは守る）が伏見の撃つなを破っていた。⑪⑫で撃つなを掛ける組には holdFire も立てる
          //   （寄せ手の射手は込めたまま撃たない。数・刃・斬り合いは同じ・__apx.k01hf=0 で前）
          // 12/24 23:20 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 描かず 2105 の倒れ：⑪で「火を放った内応の兵」と広い戦場の本物の備「宇喜多秀家先手の備」に距1.5で同時に囲まれた＝
          //   ⑩の終わりに本丸の四十m の外に居た広い戦場・布陣の表の備（陣の fixed）は寄せ集めから漏れ、⑪の間に本人へ寄った）：掛け直しの一秒ごとに、本人の二十五m 内に兵の居る
          //   広い戦場・布陣の表の備も寄せ集めに加え、旗の西へ下げる（数と刃は同じ・__apx.k01wide11=0 で前）
          const reHold = (n) => { if (n <= 0 || rt2.over || (rt2.flags.dp?.i ?? 0) > 11) return; const PP = rt2.player.u;
            if (globalThis.__apx?.k01wide11 !== 0 && PP?.alive) for (const g of rt2.army.groups) if (g.team === 1 && !g._k01Held && (g.wideReal || g._fujinRow != null || g._fjN) && g.count && !g.routed && g.units.some((u) => u.alive && Math.hypot(u.pos.x - PP.pos.x, u.pos.z - PP.pos.z) < 25)) { g._k01Held = true; g.noRout = true; held.push(g); }
            for (const g of held) if (g.count && !g.routed && g.order !== 'flee') { Object.assign(g, { anchor: { x: -14, z: -40 }, order: 'hold', aggro: 3, seekRange: 3, focus: null, fire: false, holdFire: globalThis.__apx?.k01hf !== 0 }); g.units.forEach((u, j) => { if (!u.alive) return; if (u.target === P) { u.target = null; u.aiT = 0; } if (away && PP?.alive && ((!u.atk && rt2.army.duel?.foe !== u) || (globalThis.__apx?.k01bowaway !== 0 && (u.type === 'bow' || u.type === 'gun'))) && Math.hypot(u.pos.x - PP.pos.x, u.pos.z - PP.pos.z) < 6) { u.target = null; u.moveTo = { x: -16.4 + (j % 5) * 1.2, z: -40 - (j % 3) * 1.2 }; u.aiT = 1.2; } }); } if (PP?.alive && globalThis.__apx?.k01nofire !== 0) for (const g of rt2.army.groups) if (g.team === 1 && g.fire !== false && g.name !== '火を放った内応の兵' && g.units.some((u) => u.alive && Math.abs(u.pos.x - PP.pos.x) + Math.abs(u.pos.z - PP.pos.z) < 45)) { g.fire = false; g.holdFire = globalThis.__apx?.k01hf !== 0; }
            // 12/26 11:00 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 描かず 1046：⑪で避けて気力89→11 の本人を内応の兵四人が囲み、二十七秒に命95→24。前の回の倒れ（0727・0745）も気力の尽きた所に四人）：
            //   気力が二割を切った本人の三・五m 内に内応の兵が三人以上居る時は、近い二人だけが斬り合い、残りは五m へ下がって順番を待つ（数と刃は同じ・?k01wait11=0 で前）
            // 12/26 16:05 UTC 同じ持ち主（wf1 の act bot --mobile 描かず 1548：⑪の六十五秒、本丸の奥 (−3,−54) で気力は四割まで戻っても内応の兵二人に挟まれ続け、本人の討ち0のまま命77→0）：
            //   本人の命が四割を切った時も同じく順番を待たせ、その時は近い一人だけが斬り合う（数と刃は同じ・?k01wait11h=0 で前）
            const lowHp11 = globalThis.__apx?.k01wait11h !== 0 && PP?.alive && PP.maxHp > 0 && PP.hp < PP.maxHp * 0.4;
            if (globalThis.__apx?.k01wait11 !== 0 && PP?.alive && rt2.player.maxSta > 0 && ((rt2.player.sta || 0) < rt2.player.maxSta * 0.2 || lowHp11)) {
              const ring = []; for (const g of rt2.army.groups) if (g.name === '火を放った内応の兵') for (const u of g.units) if (u.alive && !u.fleeing) { const d = Math.hypot(u.pos.x - PP.pos.x, u.pos.z - PP.pos.z); if (d < 3.5) ring.push([d, u]); }
              const keepN = lowHp11 ? 1 : 2;
              if (ring.length > keepN) { ring.sort((a, b) => a[0] - b[0]); for (const [d, u] of ring.slice(keepN)) { if (u.swing || rt2.army.duel?.foe === u) continue; const k = 5 / Math.max(0.3, d); u.target = null; u.atk = null; u.moveTo = { x: PP.pos.x + (u.pos.x - PP.pos.x) * k, z: PP.pos.z + (u.pos.z - PP.pos.z) * k }; u.aiT = 2.5; } }
            }
            rt2.after(1, () => reHold(n - 1)); };
          reHold(90);
          rt2.player.treatWounds(0.6);
          // 12/13 01:50 UTC クラウド伏見の一時間の持ち主（act bot --mobile 0003 の倒れ：⑩の終わりから気力二〜十四のまま⑪へ入り、受けも打ちも出来ず内応の兵七人に囲まれた）：
          //   元忠殿の「ここでよい。行け。」の間に息を整える＝⑪の始めに気力を六割まで戻す（刃・数・命は同じ・__apx.k01sta11=0 で前）
          if (globalThis.__apx?.k01sta11 !== 0) { const pl = rt2.player; if (pl && pl.maxSta > 0) { pl.sta = Math.max(pl.sta || 0, pl.maxSta * 0.6); pl.winded = false; } }
          fushimiPatch(rt2);
          rt2.say('鳥居元忠', 'ここでよい。', 2.6);
          rt2.after(3, () => rt2.say('鳥居元忠', '行け。', 2.2));
        } }),
      // ⑪ 甲賀衆の火（K674 11/26・十つ目の段）：史実の伏見は甲賀衆（山口宗永の手の者）の内応で曲輪に火が放たれた。本丸の火を放った内応の兵を、元忠殿の旗の前で討つ（脱出の前）
      cFight({ at: { x: -4, z: -49 }, obj: '本丸に火を放った内応の兵を討て', max: 70, limit: 90,
        say: [['鳥居の侍', '殿、台所に火が！　内から手引きした者がおります'], ['古参の侍', '斬れ。火を広げさせるな']],
        // 12/05 05:20 UTC クラウド伏見の一時間の持ち主（act bot --mobile POSLOG 0506：内応の兵が本丸の外の二の丸の奥 (0,−25) に湧き、崩れかけて二の丸 (−10,−10) に居残り、
        //   本丸の旗の前の本人と石垣を隔てて九十秒届かず⑪が121秒に延びた）：史実の通り本丸の内＝火の出た東の台所の前 (13,−54) から出す（数と刃は同じ）
        //   （続き 05:30：共通の「見える所に湧かせない」が城の外の東 (51,−44) へずらしていた＝本丸の内から出る組なので、⑩の寄せと同じくずらさない）
        // 12/05 10:10 UTC クラウド伏見の一時間の持ち主（⑨⑩の残りを旗の西へ離した後の act bot --mobile 3本に1本：⑪ 527〜567秒、内応の兵の足軽の一太刀15〜20 を続けて受け命100→0。
        //   本人がこの段で二十二人を討つ厚い斬り合いになった）：内応の兵の刃を 0.2→0.16（⑩の新手の 0.15 に並べる。数は同じ）
        // 12/12 13:20 UTC クラウド伏見の一時間の持ち主：⑪の内応の兵の刃を 0.16→0.12 にしても act bot --mobile 1311 の3本で一太刀は足軽20・侍24 のまま（keep の dmg が一太刀に効いていない）。0.16 に戻した。
        //   残り：⑪で内応の兵七人に囲まれ十秒で倒れる（3本とも・内応の兵 80〜148）。一太刀の大きさの出所（b_depth か斬り合いの共通）を次に調べる
        // 12/12 14:00 UTC クラウド伏見の一時間の持ち主（act bot --mobile 1311・1320・1325 の倒れ6本に4本：⑪で内応の兵七人が一度に本人を囲み十秒で倒れる）：
        //   七人を一度に出さず、先の四人（侍1・足軽3）を出し、残りの三人（侍1・足軽2）は十四秒後か先の四人を討ち終えた時に台所の奥から出す（数と刃は同じ・__apx.k01w11=0 で前）
        foes: () => globalThis.__apx?.k01w11 === 0 ? [{ ...keep('火を放った内応の兵', { x: 13, z: -54 }, 'ukita', [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 5 }], { dmg: 0.16, seek: 30 }), noGuard: true }]
          // 12/20 04:15 UTC クラウド伏見の一時間の持ち主（act bot --mobile 描かず POSLOG 0400-1：⑪で先の内応の兵が一度に寄り、気力3の本人を囲んで 873秒に倒れた＝12/19 22:00 の枝 fushimi-2154 の直しが main に無かった）：
          //   先の四人をさらに二つに分け、侍1・足軽1 を先に、足軽2 を八秒後に台所の脇 (14,−51) から（数と刃は同じ・__apx.k01w11s=0 で前）
          : globalThis.__apx?.k01w11s === 0 ? [{ ...keep('火を放った内応の兵', { x: 13, z: -54 }, 'ukita', [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 3 }], { dmg: 0.16, seek: 30 }), noGuard: true }]
          : [{ ...keep('火を放った内応の兵', { x: 13, z: -54 }, 'ukita', [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 1 }], { dmg: 0.16, seek: 30 }), noGuard: true }],
        // 12/23 01:40 UTC クラウド伏見の一時間の持ち主（12/20 05:33 の枝 fushimi-w11w-1220 が main に無かった・act bot 0523 の⑪の倒れ＝八秒後と十四秒後の組が先の組と重なって本人を囲む）：
        //   八秒後の足軽二人は十二秒か先の組を討ち終えた時に、最後の三人は三十秒に（同じコマに二つの組が出ないよう刻だけ）。数と刃は同じ（?k01w11w=0 で前）
        // 12/26 06:45 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 描かず 0613 の倒れ2本：⑪の三十秒に最後の三人が先の組の残りと重なり、気力6〜1の本人を四人で囲み命59→0）：
        //   最後の三人は先の組を討ち終えた時か四十二秒に（数と刃は同じ・?k01w11l=0 で前）
        // 12/26 07:40 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 描かず 0727 の倒れ2本：⑪の十二秒に台所の脇の足軽二人が先の侍・足軽と重なり、本人を四人で囲み十三〜十五秒に命89→34・81→13）：
        //   足軽二人も先の組を討ち終えた時か二十二秒に（数と刃は同じ・?k01w11m=0 で前）
        later: globalThis.__apx?.k01w11 === 0 ? [] : [...(globalThis.__apx?.k01w11s === 0 ? [] : [{ ...(globalThis.__apx?.k01w11w === 0 ? { t: 8 } : globalThis.__apx?.k01w11m === 0 ? { t: 12, whenClear: true } : { t: 22, whenClear: true }), foes: () => [{ ...keep('火を放った内応の兵', { x: 14, z: -51 }, 'ukita', [{ type: 'ashigaru', n: 2 }], { dmg: 0.16, seek: 30 }), noGuard: true }] }]), { ...(globalThis.__apx?.k01w11w === 0 ? { t: 14, whenClear: true } : globalThis.__apx?.k01w11l === 0 ? { t: 30 } : { t: 42, whenClear: true }), foes: () => [{ ...keep('火を放った内応の兵', { x: 15, z: -57 }, 'ukita', [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 2 }], { dmg: 0.16, seek: 30 }), noGuard: true }] }],
        noRefill: true, onEnd: (rt2) => { this.delay(rt2, 6); rt2.player.treatWounds(0.6); const wd = rt2.army.world?.def; if (wd) wd.strictFireOrders = false; } }),
      // ⑫ 脱出：正門でなく本丸の裏の崩れた石垣から、数人で城の外へ。振り返ると元忠の旗の周りに敵が集まる
      cMove({ to: ESC, obj: '本丸の裏口から城を抜けよ', label: '城の外', r: 8, max: 90,
        say: [['鳥居の侍', 'こちらへ！　裏の石垣が崩れております']],
        onEnd: (rt2) => { if (!K1225K01_OFF && rt2.objRemove) rt2.objRemove('dp'); },   // K1497：裏口の札は〔済〕にせず黙って外す
        ambush: { t: 4, foes: () => { this.lastStand(rt); return []; } } }),
    ];
    const LBL = { 0: '大手の曲輪', 1: '東の隅櫓', 2: '三の丸の門', 3: '二の丸の口', 5: '二の丸の西', 6: '二の丸の東', 7: '本丸の口', 9: '本丸', 10: '元忠殿の旗', 11: '本丸の火', 12: '城の外' };
    stages.forEach((s, i) => { s.lbl = LBL[i] || ''; });
    // 12/25 19:00 UTC クラウド 伏見の一時間の持ち主（K1497・K806・17:50 の [未]：act bot 1729 で⑪「本丸に火を放った内応の兵を討て」が味方だけで十三秒に済み本人の討ち0、
    //   ⑥「二の丸の東を食い止めよ」も百二秒で本人の討ち0＝味方が寄せ手を先に討ち尽くす）：この二つの段の寄せ手は、本人でない者からの傷だけを和らげる
    //   （共通の takeNonPlayer。⑪の内応の兵と⑥の甲賀衆・長束勢は半分（⑪を四分の一にした act bot 1910 は⑪で内応の兵に囲まれ996秒に倒れた・__apx.k01own11 で替える）。本人の刃・兵の数・寄せ手の刃は同じ・?k01own=0 で前）
    if (!(typeof location !== 'undefined' && /[?&]k01own=0(&|$)/.test(location.search))) {
      const own = (i, names, f) => { const st = stages[i], tk = st.tick; st.tick = function (rt2, C, ...a) {
        for (const g of (C.groups || [])) if (g && names.includes(g.name)) for (const v of g.units) if (v.takeNonPlayer == null) v.takeNonPlayer = f;
        return tk.call(this, rt2, C, ...a); }; };
      own(11, ['火を放った内応の兵'], globalThis.__apx?.k01own11 ?? 0.5); own(6, ['寝返った甲賀衆', '長束勢'], 0.5);
    }
    stages[3].k01R = 8; stages[7].k01R = 4;   // 退く段の口の内の輪（二の丸の口 z<4・本丸の口 z<−38）
    depthStart(rt, { faction: 'ukita', flag: 'ukita', armor: WEST.armor, friends: () => [F.mine, ...(F.ieAway ? [] : [F.ie]), ...(F.sanGuard ? [] : [F.chika])], scale: 2.2, backing: false, fixedSpawn: true, dmg: 0.38, botSeek: 40,
      routeFight: true, withdrawWay: fushimiWay,
      // 12/19 21:00 UTC クラウド 伏見の一時間の持ち主（act bot --mobile POSLOG 2051：⑪の内応の兵が台所 (13,−54) でなく城の外の東 (55,−36) に出て、八十秒かけて本丸へ歩く間、
      //   本人は旗の前で寄せ手に囲まれ気力 77→2 で倒れた＝共通の隠し（spawn_hide）が新しい組を端・城の奥の群れへ移していた）：内応の兵は本丸の内から出る組なので、出所のまま（popOk）出す
      //   （数と刃は同じ・__apx.k01born11=0 で前）
      // 12/28 15:20 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 描かず 1502〜1511 の五本とも：⑨本丸・⑩元忠殿の旗の二百秒、本人の四十五m 内の寄せ手 0〜2・討ち取り 0〜1、
      //   味方三十〜四十二が立つだけ＝最後の守りが空。POSLOG_X：⑨⑩の寄せ（侍大将・長束・島津・小早川・宇喜多の新手）は本丸の口 (0,−29) に組まれた後、共通の最後の関所
      //   （spawn_hide lastGate・本人の六十m 内）で城の南の陣 (−44,166)・(−84,58)・(84,71) へ移され、百〜二百m を歩く間に気力 0〜15 に落ちて崩れ、本丸へ一組も届かなかった）：
      //   ⑨⑩の本丸・天守へ寄せる組は、口の近くの本人から見えない所（spawn_sight hiddenSpot・本人の七十八m の外・塀を挟まない）に組んで歩かせる（目の前には出さない・数と刃は同じ・?k01born9=0 で前）
      foeBorn: (r, from, spec) => (spec?.name === '火を放った内応の兵' && globalThis.__apx?.k01born11 !== 0 ? { x: from.x, z: from.z }
        : !K01_BORN9_OFF && [9, 10].includes(r.flags.dp?.i) && /^(本丸へ|天守へ|西の丸から寄せる長束|東から寄せる島津)/.test(spec?.name || '') ? k01Born9(r, from) : null),
      // 前の段の侍大将も、目前で斬りかかれば応戦できる。遠くへ追わない。
      // 内応の兵を討つ間は、元忠の旗へ寄せた前の段の兵を追って
      // その集団へ入り込まず、今の任務の敵を探す。
      botFoeAllowed: (u) => !!F.dp?.cur?.groups.includes(u.group) ||
        (u.alive && !((F.dp?.i === 11) && u.group?._k01Held) && Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) < 4 &&
          !rt.army.wallBetween(rt.player.u.pos, rt.player.u.team, u.pos, false)),
      // 平面の輪に入っただけでは待たない。塀の外・石垣の下で
      // 立ち止まると、在陣も到着の記憶も付かず段が終わらない。
      idleWait: (r, C) => C.s.kind === 'hold' && C.k01InPlace && !!C.present },
    stages.map((s, i) => {
      if (s.kind === 'rest' && s.next) { const st = s.start; s.start = (r, C, m, ctx) => { st(r, C, m, ctx); r.flags.restNext = s.next; }; }
      return requirePresence(s, i === 6 ? ['寝返った甲賀衆', '長束勢'] : null);
    }), (rt2) => this.win(rt2));
  },

  // 本丸へ破って入る宇喜多の侍大将を、破れた門の内の先頭へ（組の後ろに生まれて門の外で止まった）
  taishoAt(rt) {
    const u = rt.army.units.find((x) => x.alive && x.name === '宇喜多の侍大将'), W = rt.world;
    if (!u || !W) return;
    // 11/18 クラウド持ち主（act bot の記録：侍大将が組の後ろ (21,9) から破れた門の内 (0,−29) へ一息で飛ぶ＝門の前で本人の目の前に湧いた）：
    //   侍大将は自分だけの組で門の内 (0,−29) に生まれる（keep の一人組）。ここで動かさず、堅さと崩れないことだけを決める
    // 11/18 クラウドさ（act bot：本人の二〜三m 内に五分いても hp456→270 で残り、名のある将の討ち取り0のまま⑪へ）：本丸の段の長さ（約二百秒）で討てる堅さに
    //   共通の名のある将の一・五倍（lord_retinue.js）が後から掛かり三九〇になったので、その一度きりの印も付ける
    u._retHp = true; u.maxHp = Math.min(u.maxHp, 260); u.hp = Math.min(u.hp, u.maxHp);
    //   深手で組ごと崩れて城の外へ逃げ去り（hp60 で (0,14)→(−11,63)）討てなかった＝本丸へ破って入った組は崩れずに斬り死にする
    if (u.group) u.group.noRout = true;
    // 11/18 クラウドさ 続き18（cloud の act bot：本人の刃で hp34 まで減っても討たれず本丸の内を歩き回った）：一人組の侍大将は「供回りを失った将」（officer.js officerBroken）
    //   として持ち場の六歩奥へ退き、二歩へ追い詰められるまで刀を振るわなかった。本丸へ破って入った侍大将は退かず斬り結ぶ
    u.allyFight = true;
    // 11/19 01:00 UTC クラウド持ち主（act bot 3回のうち1回 名のある将 本人0/味方1＝侍大将を味方が先に討つ回が残る。18:05 の invuln は bot が避けたので入れない）：
    //   本人でない者からの傷だけを四分の一に（共通の takeNonPlayer・今福の守将と同じ）。本人の刃はそのまま
    u.takeNonPlayer = 0.25;
    // 12/05 20:05 UTC クラウド伏見の一時間の持ち主（act bot --mobile POSLOG_X 1953 の1本：この組に共通の供回り（lord_retinue）が、侍大将を門の内へ移す前の
    //   湧いた所（見える所に湧かせない決まりでずれた (−47,41)・(17,8) など）に十〜十四人作られ、⑨の間 本丸の外の二の丸・大手 (−46,86) をさまよって本丸へ来なかった）：
    //   侍大将は一人組の作りなので供回りを付けず、置き去りの者（侍大将から二十m 外）を外して本物の兵の空きを本丸の寄せ手へ回す（前線の数と刃は同じ・__apx.k01ret=0 で前）
    if (u.group && !(typeof window !== 'undefined' && window.__apx && window.__apx.k01ret === 0)) {
      u.group.noRetinue = true;
      for (const v of u.group.units.slice()) if (v !== u && v.alive && Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z) > 20) rt.army.despawn(v);
      // 12/05 21:50 UTC クラウド伏見の一時間の持ち主（act bot --mobile 2138-2 の 514秒：この組の侍一人が二の丸の口の内 (−1,−3) で行き先 (1,2) を前に二十秒動かず＝
      //   二十m 内に残った供回りが、門の内の侍大将の持ち場へ塀ごしに向かい詰まった。2013〜2021 の九人も斬り合う前に残った同じ者）：
      //   三秒・八秒に、侍大将から六m 外で四m 内に敵の居ない供回りを外す（一人組の作りに戻す・前線の数と刃は同じ）
      const sweep = () => { const g = u.group; if (!g || !u.alive) return; for (const v of g.units.slice()) if (v !== u && v.alive && !v.isPlayer && Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z) > 6 && !(v.target && v.target.alive && (!v.target.pos || Math.hypot(v.target.pos.x - v.pos.x, v.target.pos.z - v.pos.z) < 4))) rt.army.despawn(v); };
      rt.after(3, sweep); rt.after(8, sweep);
    }
  },
  // 11/18 クラウドさ（act bot：⑤の小早川の侍大将は hp456 のまま⑤の終わりに西へ退き、本人の討ち取りにならない回が多い）：段の四十秒で討てる堅さに
  // 生まれて0.3秒の内に、口を入った内の先頭へ置き直す（出る所を決めただけ。飛びと数えない）
  taishoFront(rt, name, x, z, h) {
    const u = rt.army.units.find((v) => v.alive && v.name === name), W = rt.world;
    if (!u || !W) return;
    u.pos.set(x, W.heightAt(x, z), z); u.mesh?.position.copy(u.pos); u.moveTo = null; u.heading = h; u.warpedOnce = true;
  },
  taishoHp(rt, name) {
    const u = rt.army.units.find((x) => x.alive && x.name === name);
    if (u) { u._retHp = true; u.maxHp = Math.min(u.maxHp, 260); u.hp = Math.min(u.hp, u.maxHp); u.allyFight = true; u.takeNonPlayer = 0.25; }   // 続き18（11/19：味方からの傷は四分の一＝taishoAt と同じ）：供回りが討たれても退かず斬り結ぶ
  },
  // 家忠は二の丸の西で果てる（使番が知らせる。主人公は見ていない）
  ieFall(rt) {
    const F = rt.flags;
    this.fall(rt, '松平家忠');
    this.fallAll(rt, [F.ie]);
  },
  // 最後の防衛：元忠の本陣も手勢も、数人を残して倒れていく（一人ずつ）
  thin(rt) {
    const F = rt.flags;
    const list = [];
    for (const g of [F.motochika, F.mine]) if (g) { let keepN = g === F.motochika ? 3 : 2; for (const u of g.units) if (u.alive && u.name !== '鳥居元忠') { if (keepN > 0) keepN--; else list.push(u); } }
    list.forEach((u, k) => rt.after(1 + k * 1.6, () => { if (u.alive && !F.ending) { u.civ = true; rt.army.kill(u, null); } }));
    if (F.motochika) F.motochika.anchor = { x: -5, z: -51 };
  },
  // 脱出の間：元忠の旗の周りに寄せ手が集まる（雑賀の鈴木孫三郎＝重朝が対峙する）
  lastStand(rt) {
    const F = rt.flags;
    if (F.lastG) return;
    // 11/28 21:30 UTC クラウド 伏見の一時間の持ち主（K564・一歩ごとの数え --mobile 715秒：孫一の旗本と旗に群がる組が同じ一歩に十九人立ち 243→259）：
    //   携帯だけ、立てる前に遠い待ちの兵をその分だけ外し、旗に群がる組は上限の九人手前を越える分だけ鉄砲・侍を減らす（一組に四人は残す）
    if (IMAC_TOUCH) k01MemCap(rt, 0, 20);
    this.magoichi(rt);
    revealName(rt, '雑賀孫一');
    rt.say('雑賀孫一', '雑賀の鈴木孫三郎、見参！', 2.6);
    if (F.magoG) Object.assign(F.magoG, { anchor: { x: 4, z: -44 }, facing: Math.PI });
    // 12/05 12:45 UTC クラウド伏見の一時間の持ち主（act bot --mobile 1147-2 の 803秒：⑫で本人のすぐ脇の「東から寄せる島津勢」の足軽が六秒何もしない＝⑪で旗の西 (−14,−40) へ
    //   寄せ集めた組（構えの間合い三歩）が⑫でも立ったままだった）：史実どおり⑫の寄せ手は元忠の旗へ群がる。寄せ集めた組を旗の西の際 (−8,−46) へ歩かせ、旗の城方へ構えさせる
    //   （本人へは三歩より近い時だけ。数・刃・撃つなは同じ）
    for (const g of rt.army.groups) if (g._k01Held && g.count && !g.routed && g.order !== 'flee') {
      Object.assign(g, { anchor: { x: -8, z: -46 }, order: 'hold', aggro: 3, seekRange: 6, focus: null, fire: false, holdFire: globalThis.__apx?.k01hf !== 0, facing: Math.PI / 2 });
      for (const u of g.units) if (u.alive && !u.target) u.aiT = 0;
    }
    //   （続き 14:00：同じ回で既に放たれていた新手が裏口の外 (0,−75) の抜け道に立っていた）：裏口の外（本丸の北の石垣より外 z<−64・x ±30 内）の新手は、
    //   今の所から東へ二十五m 外して立たせ、本人を的から外す（消さない。数と刃は同じ）
    { const P = rt.player?.u;
      for (const g of rt.army.groups) if (g.team === 1 && (g.isReserve || g._rsv) && g.count && !g.routed && g.units.some((u) => u.alive && Math.abs(u.pos.x) < 30 && u.pos.z < -64)) {
        const c = g.center({ x: 0, y: 0, z: 0 });
        Object.assign(g, { anchor: { x: Math.max(c.x, 0) + 25, z: Math.min(-66, c.z) }, order: 'hold', aggro: 3, seekRange: 3, focus: null, fire: false, holdFire: globalThis.__apx?.k01hf !== 0, stay: true });
        for (const u of g.units) if (u.alive && u.target === P) { u.target = null; u.aiT = 0; }
      } }
    // 12/12 06:15 UTC クラウド伏見の一時間の持ち主（act bot --mobile 0603 の 609〜647秒：⑫で裏口へ抜ける本人 (4,−54)→(0,−62) を、
    //   本丸に残った「本丸へ寄せる小早川勢」の弓（十四〜十八m）と新手の鉄砲（背から十m）が撃ち続け、命67→0 で倒れた）：
    //   ⑫の寄せ手は元忠の旗へ群がる（史実）。本人の三十m 内に残った寄せ手の組は弓・鉄砲を放たず、本人を的にしていた射手は的を外す（数・刃・斬り合いは同じ・__apx.k01esc=0 で前）
    //   撃つなの下知は近い本人にも守らせる（⑪の終わりで外した strictFireOrders を⑫の間だけ戻す）
    if (window.__apx?.k01esc !== 0) { const P = rt.player?.u, wd = rt.army.world?.def; if (wd) wd.strictFireOrders = true;
      if (P) for (const g of rt.army.groups) if (g.team === 1 && g.count && !g.routed && g.fire !== false && g.units.some((u) => u.alive && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 30)) {
        g.fire = false; g.holdFire = globalThis.__apx?.k01hf !== 0;
        for (const u of g.units) if (u.alive && u.target === P && (u.type === 'bow' || u.type === 'gun')) { u.target = null; u.aiT = 0; }
      } }
    F.lastG = enemyGroup(rt, { fixed: true, faction: 'yatagarasu', name: '元忠の旗に群がる寄せ手', anchor: { x: -3, z: -44 }, facing: Math.PI, order: 'hold', aggro: 2, width: 8, morale: 100, noRout: true },
      dress(k01CapList(rt, [{ list: [{ type: 'samurai', n: 6 }, { type: 'gun', n: 4 }] }], 4, ['gun', 'samurai'])[0].list, { ...WEST, flag: 'yatagarasu' }));
    F.lastG.noAI = true; F.lastG.stay = true; F.lastG.civ = true; F.lastG.dmgMult = 0.26;
    // 11/28 14:05 UTC クラウド 伏見の一時間の持ち主（?lang=en・--mobile の act bot 1357 の 900〜919秒：⑫で天守の北の際 (−16,−59)→(0,−60) を裏口へ抜ける本人を、
    //   旗に群がる組の鉄砲四挺が七〜十八歩から撃ち（一発27・28、鉄砲の傷137）命93→0 で倒れた）：この組の的は元忠の旗の城方。抜ける本人への弾と刃は四割弱に（数・狙い・城方への刃は同じ）
    F.lastG.dmgMultPlayer = 0.1;
    for (const u of F.lastG.units) u.civ = true;
    let keepN = 2;
    for (const u of (F.mine?.units || []).slice()) if (u.alive) { if (keepN > 0) { keepN--; continue; } u.civ = true; rt.army.kill(u, null); }
  },

  // 段の間で果てる城方の将（使番の「討たれた」は重ねない）
  // 三の丸・太鼓の丸の手の者も持ち場で果てる（大将だけ倒すと、残った兵を追って本丸の寄せ手が三の丸へ引き返した）
  fallAll(rt, gs) {
    for (const g of gs) { if (g) g.civ = true; for (const u of (g?.units || []).slice()) if (u.alive) { u.invuln = false; u.civ = true; rt.army.kill(u, null); } }
  },
  // 持ち場が破られた将：その場に留まり、寄せ手に討たれれば倒れる（討たれない印と空の onWound を外す。civ は付けない＝寄せ手の的のまま）
  postFall(rt, n, g) {
    const u = rt.army.units.find((x) => x.name === n && x.alive);
    if (!u) return;
    u.invuln = false;
    u.onWound = (src) => { u.onWound = null; if (u.alive) { u.hp = 0; rt.army.kill(u, src); } };
    if (g && g.count) Object.assign(g, { anchor: { x: u.pos.x, z: u.pos.z }, order: 'hold', fixed: true, stay: true, noRout: true });
  },
  fall(rt, n) {
    const u = rt.army.units.find((x) => x.name === n && x.alive);
    if (u) { u.invuln = false; u.civ = true; rt.army.kill(u, null); }
  },
  // 三の丸を任された家忠・近正は、主人公の二の丸への移動に付いて行かない。
  guardSan(rt) {
    const F = rt.flags;
    if (F.sanGuard) return;
    F.sanGuard = true;
    for (const [g, x] of [[F.ie, -8], [F.chika, 8]]) if (g) {
      Object.assign(g, { anchor: { x: SAN.x + x, z: SAN.z + 4 }, order: 'hold', fixed: true,
        noAI: true, stay: true, aggro: 10, facing: 0, focus: null });
    }
  },
  // 内藤家長は「西の丸で死ぬ」と言って西の丸の持ち場へ戻る（主人公と本丸へは来ない。⑤で西の丸が破られて討死）
  naitoWest(rt) {
    const F = rt.flags, g = F.nai;
    if (F.naiWest || !g) return;
    F.naiWest = true;
    Object.assign(g, { anchor: { x: -37.5, z: -52.5 }, order: 'hold', fixed: true, aggro: 6, facing: Math.PI / 2 });
  },
  // ⑤：西の丸が破られ、家長と手の者は西の丸で果てる（寄せ手が西の丸に留まって組み合わず、本丸へ向かう）
  naitoFall(rt) {
    const F = rt.flags;
    this.naitoWest(rt);
    // 隊にも civ を付ける（付けないと、果てる家長の手が「味方の兵が退き始めた」を八秒おきに四度出した）
    if (F.nai) F.nai.civ = true;
    for (const u of (F.nai?.units || []).slice()) if (u.alive) { u.invuln = false; u.civ = true; rt.army.kill(u, null); }
    if (F.naiFlag) { F.naiFlag.rotation.z = 1.4; F.naiFlag.position.y += 0.4; }
  },

  // 雑賀孫一と旗本：二の丸の北の脇から本丸を向いて鉄砲衆を下知する（馬上・討てない）。土橋の道は塞がない
  magoichi(rt) {
    const F = rt.flags;
    if (F.magoG) return;
    // 12/12 14:10 UTC クラウド伏見の一時間の持ち主（④重さ・spawn_scan 描かず --mobile：先作りの後も⑫の始めに旗本九人を一コマで作り 102ms）：孫一はその場で、侍と鉄砲は一コマ二人ずつ（queue 'rest'・数と並びは同じ）
    F.magoG = enemyGroup(rt, { fixed: true, faction: 'yatagarasu', name: '雑賀孫一の旗本', anchor: { x: 13, z: -16 }, facing: Math.PI, order: 'hold', aggro: 2, width: 6, morale: 100, noRout: true, ...(globalThis.__apx?.k01mago !== 0 ? { queue: 'rest' } : {}) },
      // 共通の負傷処理は、討たれない印だけの敵将を本人の一撃で討つ。
      // 孫一は元忠の最期まで持ち場に残り、戦後も生きる。
      dress([{ type: 'busho', n: 1, o: { name: '雑賀孫一', hat: 'kabuto_m', horse: true, invuln: true, mustLive: true, onWound: () => {} } }, { type: 'samurai', n: 6, o: { keep: true } }, { type: 'gun', n: 2 }], { ...WEST, flag: 'yatagarasu' }));
    F.magoG.noAI = true; F.magoG.stay = true;
    // 11/18 クラウドさ：討てない馬上の孫一の一太刀は命の二割（60）のまま三度で本人が倒れていた（act bot 878秒）。ほかの寄せ手と同じ重さに
    F.magoG.dmgMult = 0.26;
  },

  // 長束・前田玄以の屋敷に火（七月十九日の出撃）
  burnYashiki(rt) {
    const F = rt.flags;
    if (F.yashikiBurned) return;
    F.yashikiBurned = true;
    if (rt.world.addFire) for (const [x, z] of HOUSES) rt.world.addFire(x, z, { size: 2.2, h: 2 });
  },

  // 寄せ手の陣は日付の段で着く（k=1：宇喜多。k=2：小早川・島津）
  camps(rt, k) {
    const F = rt.flags;
    // 軽い備も本物の陣と同じ日まで待つ。後から足した遠景だけが
    // 家康との別れの時点から全軍を並べ、段々に囲まれる流れを壊していた。
    for (const s of F.depth?.B?.sonae || []) {
      const first = s.id === 'ukita1' || s.id === 'ukita2' || s.id === 'ukita';
      if (k >= (first ? 1 : 2)) s.arrive = 0;
    }
    if (k >= 1 && !F.ukitaCamp) F.ukitaCamp = camp(rt, '宇喜多秀家の本陣', CAMPS[0], 'ukita', '宇喜多秀家', [{ type: 'samurai', n: 16 }, { type: 'gun', n: 4 }], Math.PI, true);
    // 11/28 20:00 UTC クラウド 伏見の一時間の持ち主（K564）：四つの陣（八人ずつ・三十二人）を立てる前に、携帯は遠い待ちの兵をその分だけ先に外す（一歩ごとの数え 241→277 の山）
    // 11/28 21:10 UTC クラウド 伏見の一時間の持ち主（K564・一歩ごとの数え --mobile：121秒に小早川・島津・毛利・長束の四つの陣が同じ一歩に四十四人立ち、240→264。
    //   先の外しは遠い待ちの兵が尽きて二十二人しか外せなかった）：携帯だけ、四つの陣を一つずつ、遠い兵を外して空きを作ってから立てる（空かなければ二十秒で立てる）
    if (k >= 2 && IMAC_TOUCH && !F.natsukaCamp && !k01CampTurn(rt)) return;
    if (k >= 2 && !F.kobaCamp) {
      F.kobaCamp = camp(rt, '小早川秀秋の陣', CAMPS[1], 'kobayakawa', '小早川秀秋', [{ type: 'samurai', n: 10 }, { type: 'ashigaru', n: 6 }], Math.PI * 0.6);
      if (IMAC_TOUCH) return;
    }
    if (k >= 2 && !F.shimaCamp) {
      F.shimaCamp = camp(rt, '島津義弘の陣', CAMPS[2], 'shimazu', '島津義弘', [{ type: 'samurai', n: 8 }, { type: 'gun', n: 6 }], -Math.PI * 0.8);
      if (IMAC_TOUCH) return;
    }
    if (k >= 2 && !F.moriCamp) {
      F.moriCamp = camp(rt, '毛利秀元の陣', CAMPS[4], 'mori', '毛利秀元', [{ type: 'samurai', n: 8 }, { type: 'gun', n: 4 }], -Math.PI * 0.5);
      if (IMAC_TOUCH) return;
    }
    // 七月二十九日：石田三成が伏見に着き、総攻めを下知する（床几に座る。旗は大一大万大吉）
    // 長束正家（generals_toyo_toku 1：必須）：屋敷を焼かれた長束の陣は大手の南西。松の丸の甲賀衆の内応を仕掛けた（『落穂集』）
    if (k >= 2 && !F.natsukaCamp) F.natsukaCamp = camp(rt, '長束正家の陣', FB.fw(-46, 186), 'toyotomi', '長束正家', [{ type: 'samurai', n: 8 }, { type: 'gun', n: 4 }], Math.atan2(46, -186));
    if (k >= 3 && !F.ishidaCamp) F.ishidaCamp = camp(rt, '石田三成の陣', CAMPS[3], 'ishida', '石田三成', [{ type: 'samurai', n: 10 }, { type: 'gun', n: 4 }], Math.atan2(-CAMPS[3].x, -CAMPS[3].z), true);
  },

  // 松の丸の甲賀衆が寝返る：城方の持ち場から消え、同じ所から「寝返った甲賀衆」として寄せる（④の波）
  turnKoka(rt) {
    const F = rt.flags;
    if (F.kokaTurned) return;
    F.kokaTurned = true;
    // 下知の深尾清十郎は寝返らず、内応の火の中で果てる（寝返りの組へは入れない）
    this.fall(rt, '深尾清十郎');
    for (const u of (F.koka?.units || []).slice()) if (u.alive) { F.k01KokaOut = (F.k01KokaOut || 0) + 1; rt.army.despawn(u); }   // 寝返った分は札から引く（K1756-114）
  },

  // 八月一日の昼（午の刻）：火はまず松の丸から。まだ昼の光で、本丸と天守は燃えていない
  burnMatsu(rt) {
    const F = rt.flags;
    if (F.matsuBurned) return;
    F.matsuBurned = true;
    // 火は石垣の上の建物の高さで燃やし、黒い煙の柱を高く上げる（地の高さの小さな火は石垣に隠れ、二の丸から火も煙も見えなかった。critic60）
    if (rt.world.addFire) for (const [x, z, s] of [[MATSU.x, MATSU.z, 3.2], [MATSU.x + 8, MATSU.z + 4, 2.6], [MATSU.x - 7, MATSU.z - 5, 2.4]]) rt.world.addFire(x, z, { size: s, h: 4, blackSmoke: true });
    if (rt.world.addSmokeColumn) rt.world.addSmokeColumn(MATSU.x, rt.world.heightAt(MATSU.x, MATSU.z) + 8, MATSU.z, { size: 3.4, black: true });
  },
  burn(rt) {
    const F = rt.flags;
    this.burnMatsu(rt);
    if (F.burned) return;
    F.burned = true;
    rt.world.setTime('dusk', true);   // 八月一日の夕へ時が飛ぶ段。移ろわせずに夕の光へ
    // 天守は石垣の台（4）の上に五重。火を各重の高さに置き、天守と本丸の櫓が燃え上がって見えるように（地の高さの火だけで、天守が燃えていなかった。critic60）
    for (const [x, z, s, h] of [[NI.x - 12, NI.z - 6, 1.8, 2], [HON.x + 13, HON.z - 6, 2.2, 2], [-9, -53, 3.4, 6], [-7, -51, 3, 10], [-10, -55, 2.6, 14], [-16, -38, 2.4, 6], [16, -38, 2.4, 6]]) {
      if (rt.world.addFire) rt.world.addFire(x, z, { size: s, h, blackSmoke: h > 2 });
    }
    // 11/18 K365 k365-cloud-33：上の火は天守の真ん中＝塔の中に置かれ、外からは窓の細い橙しか見えず、天守が燃えていなかった（夕の38m 先の写真）。
    //   一重と二重の壁の外へ炎を噴き出させる（一重は四方、二重は開けた東と南。塔の幅は台の上で約9m、重ごとに細る）
    if (rt.world.addFire) for (const [dx, dz, s, h] of [[5.4, 0, 3, 5], [-5.4, 0, 2.6, 5], [0, 5.4, 3, 5], [0, -5.4, 2.6, 5], [4.6, 1, 2.4, 9], [1, 4.6, 2.4, 9]]) {
      rt.world.addFire(-9 + dx, -53 + dz, { size: s, h, blackSmoke: false });
    }
    if (rt.world.addSmokeColumn) rt.world.addSmokeColumn(-9, rt.world.heightAt(-9, -53) + 20, -53, { size: 4, black: true });
  },

  // 城の外から落ちた伏見城を見る：元忠の旗の周りに敵、元忠討死、徳川の旗が下がり寄せ手の旗が上がる。使番「徳川本隊は無事、東へ。」
  // 落城の瞬間に負けの札は出さない（任務達成）
  win(rt) {
    const F = rt.flags;
    if (F.ending) return;
    // 12/23 23:40 UTC クラウド 伏見の一時間の持ち主（K804 の12〜18分：act bot 2301 で 622秒。退く段・裏口は筋で短く、持ちこたえる秒を延ばしても縮まなかった）：
    //   裏口から城の外へ抜けた所で、十二分より前なら、本丸の裏から追って来る寄せ手の新手を共通の逆寄せ（k780・本人が討たないと進まない）で退けてから落城の締めへ。
    //   締めの台詞・見出しは波の後（k780Resume で win を呼び直す）。真田丸の k11AwaitWave と同じ形。__apx.k01jikan=0 で前
    if (F.k01AwaitWave) return;
    if (globalThis.__apx?.k01jikan !== 0 && !F.k01Jikan && rt.player.u.alive) {
      F.k01Jikan = true;
      const m0 = rt.tracker.main; rt.tracker.main = true;
      if (jikanHold(rt, {}, 24)) { F.k01AwaitWave = true; return; }
      rt.tracker.main = m0;
    }
    F.ending = true;
    this.burn(rt);
    this.lastStand(rt);
    rt.setPhase('end');
    rt.objDone('main');
    const dl = Math.round(Math.max(F.delay || 0, 60));
    rt.award((t) => { t.main = true; t.special = { label: `時を稼いだ（${dl}／100）`, pts: 20 + Math.round(dl / 5) }; }, '伏見城で時を稼いだ');
    rt.player.u.invuln = true;
    rt.after(0.5, () => rt.say('雑賀孫一', '腹を召されるまで、お待ち申す。', 2));
    rt.after(2.5, () => {
      this.fall(rt, '鳥居元忠');
      sfx('fall', 0.8);
      for (const f of F.tkFlags || []) f.visible = false;
      for (const [x, z] of [[-8, -46], [8, -46], [0, -8], [-12, 28], [12, 28]]) rt.scene.add(nobori(rt.world, x, z, 'ukita', 6));
    });
    rt.after(3.5, () => rt.banner('鳥居元忠、自刃', '孫一が首を取り、城方の多くが本丸で果てた'));
    rt.after(6.5, () => rt.banner('血天井', '城兵の血に染まった床板は、のちに京の寺々へ伝わる'));
    rt.after(8.5, () => { sfx('messenger', 0.7); rt.say('使番', '徳川本隊は無事、東へ。', 3.4); });
    // K306 の続き（11/19 クラウド k365-cloud-42）：元忠は籠城の前に倅の忠政へ遺言の書状を残し、主のために城を枕に死ぬのが本望と説いた（「鳥居元忠遺言状」）
    rt.after(15.5, () => { if (!rt.over || SHIME) rt.say('古参の侍', '殿は籠る前、倅の忠政様へ書き置きを残された。主のために城を枕に死ぬは本望、と', 3.6); });
    F.k01s?.ending?.();   // 「伏見城　落城」→「任務達成」（k01_fushimi/yose.js）
    rt.finish({ scriptedEnd: true, k01Ending: true }, 24);
  },

  // 11/28 21:40 UTC クラウド 伏見の一時間の持ち主（K564・一歩ごとの数え --mobile：一秒ごとの外しは段の寄せより先に回るので、寄せが立った一歩だけ 251〜258 に乗った）：
  //   携帯だけ、段を進めた後に上限を越えていたら、その一歩の内に遠い待ちの兵を外して上限の内へ戻す（越えない時は数えるだけ）
  update(rt, dt) {
    const r = this.update0(rt, dt);
    if (IMAC_TOUCH && rt.player?.u && !rt.flags.ending) {
      let n = 0; for (const u of rt.army.units) if (u.alive && !u.gone) n++;
      if (n > realCapOf(rt.def) - 2) k01MemCap(rt, 0, 1);
    }
    return r;
  },
  update0(rt, dt) {
    const F = rt.flags;
    k01Prelude(rt);
    if (F.ending) return;
    k01MemCap(rt, dt);
    // 12/25 14:45 UTC クラウド 伏見の一時間の持ち主（K1497・kaito 12/06「何もしなくても段が進むのは不可」。act bot --mobile 1439：808秒で本人の討ち8・味方の討ち157、
    //   ⓪①②⑤の四段は本人の討ち0＝本人の周りの寄せ手を味方が先に討ち尽くし「斬り合う相手が少なくて退屈」）：段の間、本人の三十m 内の名の無い寄せ手は
    //   本人でない者から受ける傷を六割に（本人の一撃は同じ・兵の数と刃は同じ。遠くの斬り合いは変えない）。半秒に一度だけ見る。?k01mine=0 で前
    if (!K01_MINE_OFF && F.dp?.on && !(rt.t - (F._k01MineT ?? -9) < 0.5)) {
      F._k01MineT = rt.t; const me = rt.player?.u, mine = K01_MINE;
      if (me) for (const u of rt.army.units) {
        if (!u.alive || u.gone || u.team === me.team || u.isStruct || u.name || u.isTaisho || u.type === 'busho') continue;
        const near = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 30;
        // 12/25 22:15 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 4本 2146〜2159：⓪大手の曲輪の本人の討ちが 5・1・2・2＝三つの手五十五人の大半を大手の味方が先に討つ）：
        //   ⓪の間だけ六割→四割（本人の一撃・兵の数と刃は同じ・?k01mine0=0 で前）
        if (near && u.takeNonPlayer == null) { u.takeNonPlayer = (F.dp.i === 0 && !K01_MINE0_OFF) ? 0.4 : 0.6; mine.add(u); }
        else if (!near && mine.has(u)) { u.takeNonPlayer = undefined; mine.delete(u); }
      }
    }
    // 12/25 23:15 UTC クラウド 伏見の一時間の持ち主（K582・act bot --mobile 描かず 2303：②③の三の丸の門の内 (−4,48) で、広い戦場の本物の備「小早川秀秋 先手の備」「宇喜多秀家先手の備」の
    //   大将（wide_field.js が討たれない印 invuln を付ける）に本人が九十秒斬られ続け、武将の傷109 で 359秒に倒れた＝討てない者に囲まれて抜けられない）：
    //   討たれない大将（広い戦場・布陣の表の備）は、本人の十m 内で本人を的にしたら的を外し、本人から離れた十四m 先へ下がる（兵は消さない・数と刃は同じ・?k01inv=0 で前）
    if (!K01_INV_OFF && F.dp?.on && !(rt.t - (F._k01InvT ?? -9) < 0.5)) {
      F._k01InvT = rt.t; const me = rt.player?.u;
      if (me?.alive) for (const g of rt.army.groups) {
        if (g.team === me.team || !(g.wideReal || g._fujinRow != null || g._fjN)) continue;
        for (const u of g.units) {
          if (!u.alive || !u.invuln) continue;
          const dx = u.pos.x - me.pos.x, dz = u.pos.z - me.pos.z, d = Math.hypot(dx, dz);
          if (d >= 10 || (u.target !== me && d >= 4)) continue;
          u.target = null; const k = 14 / Math.max(0.5, d);
          u.moveTo = { x: me.pos.x + dx * k, z: me.pos.z + dz * k }; u.aiT = 2.5;
        }
      }
    }
    // 11/22 01:58 UTC クラウド伏見の持ち主（K582・act bot --mobile 0136・0151：⑨⑩本丸で命九十五から四秒の内に侍大将34・侍24・足軽20・5 を囲まれて一度に受け倒れた）：
    //   天王寺砦と同じく、本丸の二段（⑨⑩）だけ一秒に受ける傷の合わせを命の三割までに（寄せ手の数・刃の倍・斬り合いは変えない）
    const PL = rt.player;
    if (PL && !PL._k01Cap) {
      PL._k01Cap = true;
      const td = PL.takeDamage;
      PL.takeDamage = function (a, s) {
        // 12/27 03:00 UTC クラウド 伏見の一時間の持ち主（今の main の act bot --mobile 描かず 0249 の3本で倒れ2：513秒 ⑥二の丸で寝返った甲賀衆と小早川勢の足軽の床の一太刀（二十）を
        //   一秒に二つ受け命29→3→0。一秒三割・三秒の上限と「二秒半の内の一太刀は命一を残す」は本丸の二段より後だけだった）：二の丸の段（⑤〜）にも同じ上限を（寄せ手の数・刃・床は同じ・?k01cap56=0 で前）
        const capFrom = K01_CAP56_OFF ? 9 : 5;
        if (!((rt.flags.dp?.i ?? 0) >= capFrom && s && !s.isStruct && a > 0)) return td.call(this, a, s);
        const M = this.u.maxHp || 100, w = Math.floor(rt.t);
        if (this._k01W !== w) { this._k01W = w; this._k01A = 0; }
        // 11/22 07:00 UTC クラウド伏見の持ち主（act bot --mobile 0652：⑩で命六十七から八秒、一秒ごとは三割の内でも新手と天守へ寄せる宇喜多勢に続けて受け倒れた）：
        //   三秒の合わせも命の四割五分までに（寄せ手の数・刃・斬り合いは同じ。城方の組が割って入る間を作る）
        const now = rt.t, q = (this._k01Q || []).filter((e) => now - e[0] < 3), sum = q.reduce((m, e) => m + e[1], 0);
        // 12/12 13:25 UTC クラウド伏見の一時間の持ち主（act bot --mobile 1311 の3本とも：⑪で内応の兵七人に囲まれ、床の一太刀（足軽20・侍24）を三秒に四割五分ずつ受け十秒で倒れた。
        //   keep の刃を下げても床が一太刀を二十に戻す）：⑪の間だけ三秒の合わせを命の三割五分までに（内応の兵の数・刃・床は同じ・__apx.k01q11=0 で前）
        // 12/12 14:15 UTC クラウド伏見の一時間の持ち主（act bot --mobile 1408 の3本とも倒れ：⑨⑩の本丸の口 (0,−40) で天守へ寄せる宇喜多勢・小早川勢に囲まれ、足軽の十五を続けて九秒で命100→0）：
        //   三秒の三割五分を⑨⑩にも（寄せ手の数・刃・床は同じ・__apx.k01q910=0 で前）
        const q3 = ((rt.flags?.dp?.i === 11 && globalThis.__apx?.k01q11 !== 0) || ((rt.flags?.dp?.i === 9 || rt.flags?.dp?.i === 10) && globalThis.__apx?.k01q910 !== 0)) ? 0.35 : 0.45;
        const room = Math.min(M * 0.3 - this._k01A, M * q3 - sum);
        this._k01Q = q;
        if (room <= 0) { this.u.hitKind = null; this.u.hitHorse = false; return 0; }
        // 11/22 08:55 UTC クラウド伏見の持ち主（K516・K582 英語の act bot --mobile 3本に1本ずつ二度：⑩で命百から六秒・命64から二秒で倒れた）：
        //   上の二つの上限は刃（a）を削るだけで、そのあと takeDamage の中の床（構えずに受けた一太刀は足軽でも命の二割）が掛かり、
        //   削った一太刀も二十に戻っていた（三秒に二十を三つ＝六割）。床の後の傷も同じ上限の内に収める（寄せ手の数・刃・床の決まりは同じ）
        let r = Math.min(td.call(this, Math.min(a, room), s), room);
        // 11/28 16:50 UTC クラウド 伏見の一時間の持ち主（K516・K582 英語の act bot --mobile 1635：⑩元忠の旗の北 (−4,−65) で命47から
        //   680秒に足軽20・681秒に侍24 を一秒の内に続けて受け倒れた＝上の上限の内で二太刀続いた）：本丸の二段だけ、前の傷から二秒半の内の一太刀では命一を残す
        //   （一太刀で倒れる事は残る。寄せ手の数・刃・床は同じ）
        if (r > 0 && this.u.hp - r < 1 && now - (this._k01L ?? -9) < 2.5) r = Math.max(0, this.u.hp - 1);
        if (r > 0) this._k01L = now;
        this._k01A += r; if (r > 0) q.push([now, r]);
        return r;
      };
    }
    depthTick(rt, dt);
    // 12/05 08:55 UTC クラウド伏見の一時間の持ち主（act bot --mobile POSLOG_X 3本：⑥で崩れた長束勢・寝返った甲賀衆の残り一〜三人が、
    //   口が二の丸に向かう一つだけの松の丸の内 (36,−12)・(39,−18) で逃げる先が無く、⑦から終わりまで二百五十秒その場で足踏みしていた。
    //   ⑥の終わりの一度の下げ（十五秒後）は、その後に松の丸へ逃げ戻った者を拾えなかった）：四秒ごとに、松の丸とその東の外で
    //   逃げている甲賀衆・長束勢（北の塀の外 (47,−5) に止まる者も）のうち本人から二十五m より遠い者は、燃える松の丸の東の外へ抜けたものとして下げる（本人の目の届く所の兵は消さない・数と刃は同じ）
    if (!rt.over && !(F._k01FleeT > rt.t && F._k01FleeT < rt.t + 5)) {
      F._k01FleeT = rt.t + 4; F._k01FleeN = F._k01FleeN || 0;
      const P = rt.player?.u?.pos;
      for (const g of rt.army.groups) if (g.team === 1 && /甲賀衆|長束勢/.test(g.name || '')) for (const u of g.units.slice())
        if (u.alive && (u.fleeing || g.routed) && u.pos.x > 25 && u.pos.x < 75 && u.pos.z > -36 && u.pos.z < 4 && (!P || Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 25)) { try { rt.army.despawn(u); F._k01FleeN++; } catch (e) { /* そのまま */ } }
    }
    F.k01s?.tick?.(dt);
    const D = F.dp;
    const i = D && D.on ? D.i : -1;
    // 11/18 クラウドさ 続き16（act bot：⑤の小早川の侍大将は二の丸の西の口の外 (−30,−10) で本人の三十〜四十歩先に立ち、⑨の宇喜多の侍大将は本人の二〜十歩にいても
    //   本人が組の足軽ばかり斬って本人の傷0のまま、どちらも討たれず「もっと強い奴と斬り合いたい」）：稲葉山と同じく、侍大将が自ら本人へ寄って斬り掛かる。
    //   本人が深手の時・崩れた組・段の高さが違う時は寄らない。石垣の向こうなら、まず西の口・本丸の口の内へ入る
    if (!rt.over && !(F.taiSeekAt > rt.t)) {
      F.taiSeekAt = rt.t + 1;
      const P = rt.player.u;
      if (P?.alive && !P.downed && !P.dying && P.hp > P.maxHp * 0.35) for (const u of rt.army.units) {
        if (!u.alive || u.gone || u.fleeing || u.woundOut || u.team === P.team || !/^(小早川|宇喜多)の侍大将$/.test(u.name || '')) continue;
        // 最後の防衛の後は、侍大将も元忠の旗へ向かう。追跡を掛け直すと脱出を背後から妨げる。
        if (u.name === '宇喜多の侍大将' && i >= 11) continue;
        if (!u.group || u.group.routed || rt.army.duel?.foe === u) continue;
        const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
        // 小早川の侍大将は西の外で上林・家忠の手を追って (−46,24) まで流れ、本人の五十歩先で段を終えた（同じ act bot の次の回）。二の丸の段の間は西の外の遠くからも口へ戻す
        const ko = u.name[0] === '小', outW = ko && u.pos.x < -24 && P.pos.x > -24;
        if (d > (outW && i >= 5 && i <= 6 ? 75 : 36) || d < 2.5 || Math.abs(u.pos.y - P.pos.y) > 4) continue;
        if (outW || rt.army.wallBetween(u.pos, -1, P.pos, false)) {
          //   西の口 (−24,−12) の外の前 (−29,−12) を通ってから内へ（斜めに向かうと口の北の石垣に当たる）
          const g = ko ? (outW ? (u.pos.x < -27 && Math.abs(u.pos.z + 12) > 2.5 ? { x: -29, z: -12 } : { x: -20, z: -12 }) : null) : (u.pos.z > -34 && P.pos.z < -34 ? { x: 0, z: -38 } : null);
          if (g) { u.target = null; u.moveTo = g; u.aiT = 0.8; }
          continue;
        }
        u.target = P; u.moveTo = { x: P.pos.x, z: P.pos.z }; u.aiT = 0.8;
      }
      // 11/21 12:55 UTC クラウド伏見の持ち主（K582・携帯の見なし act bot 3回のうち1回 549秒：⑨本丸で本人が島津・長束の足軽と斬り合う間、
      //   宇喜多の侍大将が背から一太刀24 を五度＝十一秒で 59→12 で倒れた）：本人が深手（三割五分以下）の時、本人の三歩内にいる侍大将は
      //   五歩まで間合いを取って構え直す（二秒・刃と堅さは同じ。城方の組が割って入る間を作る）
      else if (P?.alive && !P.dying) for (const u of rt.army.units) {
        if (!u.alive || u.team === P.team || !/^(小早川|宇喜多)の侍大将$/.test(u.name || '') || rt.army.duel?.foe === u) continue;
        const dx = u.pos.x - P.pos.x, dz = u.pos.z - P.pos.z, d = Math.hypot(dx, dz);
        if (d > 3 || d < 0.01) continue;
        u.target = null; u.moveTo = { x: P.pos.x + dx / d * 5, z: P.pos.z + dz / d * 5 }; u.aiT = 2;
      }
    }
    // 11/28 09:00 UTC クラウド 伏見の一時間の持ち主（英語の act bot --mobile 0849 の 251秒：朝の出立の「伏見の城の者の列」十六人が、斬り合いに出て三の丸へ入った後、
    //   持ち場の大手の曲輪 (8,79) へ戻ろうと三の丸の南の石垣の内 (9,44) に押し付けて一点に重なり止まった（重なり十五組））：
    //   歩き終えた列が持ち場で待つ時、持ち場との間に石垣があれば、その場（今いる曲輪）を持ち場にする（四秒ごと・数と刃は同じ）
    // 12/05 06:05 UTC クラウド伏見の一時間の持ち主（act bot --mobile 0544・0554 の止まり：朝の出立の「伏見の城の者の列」十八人が、⓪〜②の大手の曲輪 (8,79)
    //   ＝大手門 (0,84) の八m 内で、門を破って入る宇喜多勢を前に槍を構えたまま五十秒動かなかった。行軍の列は aggro 0・探す広さ0 のままだった）：
    //   列が歩き終えたら持ち場の城兵として、近くへ来た寄せ手とは斬り合う（構えの間合い八m・探す広さ十二m。持ち場は今のまま・数と刃は同じ）
    { const mg = F.marchG;
      if (mg && mg._marchDone && mg.count && !mg._k01Arm) { mg._k01Arm = true; mg.aggro = Math.max(mg.aggro || 0, 8); mg.seekRange = Math.max(mg.seekRange || 0, 12); } }
    { const mg = F.marchG;
      if (mg && mg._marchDone && mg.count && mg.anchor && !(F._k01MgT > rt.t)) {
        F._k01MgT = rt.t + 4;
        const c = mg.center?.();
        if (c && mg.order === 'hold' && Math.hypot(c.x - mg.anchor.x, c.z - mg.anchor.z) > 10 && rt.army.wallBetween({ x: c.x, y: rt.world?.heightAt?.(c.x, c.z) ?? 0, z: c.z }, -1, { x: mg.anchor.x, y: rt.world?.heightAt?.(mg.anchor.x, mg.anchor.z) ?? 0, z: mg.anchor.z })) { mg.anchor.x = c.x; mg.anchor.z = c.z; }
      } }
    // 遠くで思考を間引いた城兵が門の脇で一点に重なった時は、
    // 歩ける同じ側へ少しずつ広げる。戦闘中の兵や塀越しは動かさない。
    { const mg = F.marchG;
      if (mg && mg._marchDone && mg.count && !(F._k01SpreadT > rt.t)) {
        F._k01SpreadT = rt.t + 1;
        const us = mg.units;
        for (let j = 0; j < us.length; j++) {
          const u = us[j];
          if (!u.alive || u.gone || u.fleeing || u.downed || u.atk || u.perch || u.climb || !(u.qualityAbstract || u.farSim)) continue;
          let overlap = false;
          for (let k = 0; k < us.length; k++) { const v = us[k]; if (v !== u && v.alive && !v.gone && Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z) < 0.7) { overlap = true; break; } }
          if (!overlap) continue;
          const a = j * 2.39996, x = u.pos.x + Math.cos(a) * 0.7, z = u.pos.z + Math.sin(a) * 0.7;
          const y = rt.world.heightAt(x, z);
          if (rt.world.walkable?.(x, z) === false || Math.abs(y - u.pos.y) > 1 || rt.army.wallBetween(u.pos, -1, { x, y, z }, false) || rt.army.solidBlocked?.(u, x, z) || rt.army.solidCrossed?.(u, u.pos.x, u.pos.z, x, z)) continue;
          u.pos.x = x; u.pos.z = z; u.pos.y = y;
        }
      } }
    // 11/28 14:50 UTC クラウド 伏見の一時間の持ち主（K564・act bot --mobile 13:15 の回：⑨⑩の本丸の段で、朝の出立の「伏見の城の者の列」が
    //   松の丸 (41,−18) に「攻め」のまま三分立ち、本丸の本人から遠いまま生きた兵の枠をふさいでいた）：上田と同じ手で、本丸の段（⑨から）は
    //   列の誰もが本人の七十m の外（または四十m の外でカメラの後ろ）なら外す（本丸の脇を固める k01Guard は四十五m 内の組だけを使う）
    // 12/05 17:50 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 1737 の3本目：列十七人が大手の曲輪 (8,79) に「持ち場」のまま 91〜371秒、
    //   本人が二の丸・本丸へ退いた後も敵を前に二十秒止まる★を四度出した）：外す刻を本丸の段（⑨）から外郭を退く段（④）へ早める。外す形は同じ（本人の目の外だけ）
    { const mg = F.marchG;
      if (mg && !F._k01MgOff && i >= 3 && rt.player?.u?.alive && (F._k01MgOffT = (F._k01MgOffT || 0) - dt) <= 0) {
        F._k01MgOffT = 1;
        const p = rt.player.u.pos, cam = rt.camera?.position, us = (mg.units || []).filter((u) => u.alive && !u.gone);
        if (!us.length) F._k01MgOff = true;
        else if (!us.some((u) => {
          const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
          if (d < 40) return true;
          return d < 70 && (!cam || (u.pos.x - cam.x) * (p.x - cam.x) + (u.pos.z - cam.z) * (p.z - cam.z) > 0);
        })) { for (const u of us) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } } F._k01MgOff = true; }
      } }
    // 段の替わり目：外郭を退く時、近正は三の丸に残り、家忠は二の丸の西の持ち場へ先に回る
    if (i !== F.lastI) {
      F.lastI = i;
      // 別れから包囲、内応、落城へ時が飛ぶ所は日付を知らせる。
      if (STAGE_DATES[i]) { F.k01Date = STAGE_DATES[i][0]; rt.banner(...STAGE_DATES[i]); }
      if (i === 3) this.guardSan(rt);
      if (i === 3 && F.ie && !F.ieAway) { F.ieAway = true; Object.assign(F.ie, { anchor: { x: -17, z: -7 }, order: 'hold', fixed: true, stay: true, noAI: true, aggro: 10, facing: Math.PI / 2, focus: null }); }
      if (D?.cur?.s.kind !== 'rest') F.restNext = null;
      // 11/19 01:10 UTC クラウド持ち主（act bot 0059：小早川の侍大将が二の丸の段の後も西の外に残り、本人から九十三歩先で味方に討たれた＝名のある将 味方1）：
      //   二の丸の段が過ぎたら、まだ生きている小早川の侍大将は刃で倒れず手傷で退く（共通の mustLive）。本人の届かない所で味方の手柄にしない
      if (i >= 7) for (const u of rt.army.units) if (u.alive && u.name === '小早川の侍大将') u.mustLive = true;
    }
    // 守る段の間、持ち場で戦っていれば時が稼げる（内部の値。画面には出さない）
    if (D?.cur?.s.kind === 'hold' && D.cur.k01Engaged && D.cur.k01InPlace) this.delay(rt, dt * 0.12);
    // 本丸の段からの寄せ手は元忠を目当てに本丸へ寄せる
    if (i >= 9 && D.cur && F.toriiU) for (const g of D.cur.groups) if (!g._k01) { g._k01 = true; g.focus = F.toriiU; }
    // 11/19 クラウド kaito2（司令塔・cloud-29 の中学生 bot：⑨本丸で703秒に倒れた＝小早川・島津・宇喜多の侍大将に囲まれ疲れて尽きた）：敵は弱めず（決まり）、
    //   本丸の段（⑨⑩）で本人が三人以上（命が三割五分を切れば二人）に囲まれたら、近くの城方の組（四十五m 内・二組）が本人の脇へ割って入る（金ヶ崎の退き口と同じ形）
    k01Guard(rt);
    // 11/20 クラウド k365-cloud-09（司令塔の決め：同時に斬る数は縛らず、本丸の段の始めから城方の組を本人の左右と後ろに置く）：
    //   ⑨⑩の間、寄せ手が四歩半内にいない時は、近い城方の三組（六十m 内）を本人の左・右・後ろ（寄せ手の来る南＝+z を前に）の五歩へ寄せて構えさせる
    // 内応の兵との戦いでも、前の寄せ手が残るため城方の援護を続ける。
    if (i >= 9 && i <= 11 && rt.player?.u?.alive && (F.k01FlankT = (F.k01FlankT || 0) - dt) <= 0) {
      F.k01FlankT = 1;
      const P = rt.player.u.pos;
      // 11/21 クラウド k365-cloud-09（K582 の関所・act bot 5本に1本：⑨で本人が持ち場から十五〜二十五歩の西 (−21,−34) へ斬り込み、小早川勢の足軽に囲まれ八秒で倒れた）：
      //   寄せ手が近い間も、脇の組を本人の左右と後ろへ付け直す（持ち場が二歩より動いた時だけ。斬り合い中の組は寄る敵と組んだまま）
      const foe = rt.army.nearestEnemy(rt.player.u, 4.5), close = !!foe;
      //   （act bot 3本に1本：⑨の始めに本丸の口の土橋で宇喜多の侍大将と一騎で斬り合い、命七割半から八秒で倒れた）本人へ斬りかかる一番近い敵を、脇の組の的にする
      for (const g of rt.army.groups) if (g._k01Flank && !g.routed && g.count) { if (foe && foe.alive) g.focus = foe; else if (g.focus && !g.focus.alive) g.focus = null; }
      {
        const ns = rt.army.groups.filter((g) => g.team === 0 && !g.isPlayerSquad && g !== F.mine && !g.routed && !g.civ && !g.fixed && g.count >= 3 && !(g._rescueT > rt.t) && (!close || g._k01Flank))
          .map((g) => { const c = g.center(); return { g, d: c ? Math.hypot(c.x - P.x, c.z - P.z) : 1e9 }; }).filter((o) => o.d < 60).sort((a2, b2) => a2.d - b2.d).slice(0, 3);
        const OFF = [[-5, 1], [5, 1], [0, -5]];
        ns.forEach(({ g }, k) => { const at = { x: P.x + OFF[k][0], z: P.z + OFF[k][1] }; if (close && g.anchor && Math.hypot(g.anchor.x - at.x, g.anchor.z - at.z) < 2) return; g.order = 'hold'; g.anchor = at; g.facing = 0; g.aggro = Math.max(g.aggro || 0, 8); g.stay = false; g.dest = null; g.onArrive = null; g._k01Flank = true; });
      }
    }
    // 12/19 21:05 UTC クラウド 伏見の一時間の持ち主（act bot --mobile POSLOG 2059 の2本とも⑥で倒れた：⑤の寄せ手の残り「二の丸の西へ寄せる小早川勢」十七〜二十七が⑥でも本人を追い、
    //   二の丸の真ん中 (−6,−10)・(−5,3) で⑥の甲賀衆・長束勢と挟まれ十三秒で命100→16）：⑤の寄せ手の残りは、⑥の間は破った西の口 (−16,−8) に留まり口を押さえる
    //   （消さず・数と刃は同じ・寄る広さ六m の内へ来た者とは斬り合う・__apx.k01h6=0 で前）
    if (i === 5 && D?.cur) for (const g of D.cur.groups) g._k01S5 = true;
    if (i === 6 && globalThis.__apx?.k01h6 !== 0 && (F.k01H6T = (F.k01H6T || 0) - dt) <= 0) {
      F.k01H6T = 1;
      for (const g of rt.army.groups) if (g._k01S5 && g.team === 1 && g.count && !g.routed && g.order !== 'flee' && !D?.cur?.groups.includes(g)) {
        Object.assign(g, { anchor: { x: -16, z: -8 }, order: 'hold', aggro: 6, seekRange: 6, focus: null });
        for (const u of g.units) if (u.alive && u.target === rt.player.u && Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) > 4) { u.target = null; u.aiT = 0; }
      }
    }
    // 12/19 18:40 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 1827〜1835 の9本が全部⑤⑥の二の丸で、⑤の寄せ手の残りと甲賀衆・長束勢・新手の三十〜四十余に囲まれ倒れた）：
    //   割って入る救いを⑤⑥の二の丸の守りにも（敵の数・刃は同じ・味方が寄るだけ・__apx.k01sur56=0 で前）
    //   同じ 1845-c：⑦本丸へ退く道 (−1,−33) で島津勢・小早川勢の七人に寄られ気力3で倒れた＝⑦の退きにも（__apx.k01sur7=0 で前）
    // 12/23 06:45 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 0626：③「三の丸の門で破城隊を止めろ」の五十二秒目、門の内で破城隊・続く宇喜多勢・小早川の先手に囲まれ退きながら命0＝285秒。
    //   前の回 0520 の 321秒の倒れも同じ所）：割って入る救いを③の門の守りにも（敵の数・刃は同じ・味方が寄るだけ・__apx.k01sur2=0 で前）
    if (((i >= 9 && i <= 11) || ((i === 5 || i === 6) && globalThis.__apx?.k01sur56 !== 0) || (i === 7 && globalThis.__apx?.k01sur7 !== 0) || (i === 2 && globalThis.__apx?.k01sur2 !== 0)) && rt.player?.u?.alive && (F.k01SurT = (F.k01SurT || 0) - dt) <= 0) {
      F.k01SurT = 0.5;
      const me = rt.player.u, P = me.pos;
      let n = 0; for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.fleeing && !u.isStruct && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 4.5) n++;
      // 11/20 クラウド k365-cloud-09（全戦の K463 で本人へ同時に斬りかかれる数が三→四人・枠0.9→0.7秒になり、act bot 3回に2回が⑨で四人に二秒で斬られた）：
      //   二人に寄られたら（命が五割を切れば一人でも）割って入る・三組まで・六十m 内から（敵の数・強さは変えない）
      // 12/19 20:50 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 1845-h・1958：⑪で気力一割のまま旗の前 (−8,−47)・本丸の北 (−3,−54) で内応の兵に囲まれ倒れた）：
      //   ⑪の間は気力が二割五分を切って一人に寄られた時も割って入る（敵の数・刃は同じ・味方が寄るだけ・__apx.k01sur11=0 で前）
      const tired11 = i === 11 && globalThis.__apx?.k01sur11 !== 0 && me.maxSta > 0 && (me.sta ?? me.maxSta) < me.maxSta * 0.25;
      if (n >= 2 || (n >= 1 && (me.hp < me.maxHp * 0.5 || tired11))) {
        const ns = rt.army.groups.filter((g) => g.team === 0 && !g.isPlayerSquad && g !== F.mine && !g.routed && !g.civ && !g.fixed && g.count >= 3)
          .map((g) => { const c = g.center(); return { g, d: c ? Math.hypot(c.x - P.x, c.z - P.z) : 1e9 }; }).filter((o) => o.d < 60).sort((a2, b2) => a2.d - b2.d).slice(0, 3);
        for (const { g } of ns) if (!(g._rescueT > rt.t)) { g._rescueT = rt.t + 6; g.order = 'move'; g.dest = { x: P.x, z: P.z }; g.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; q.aggro = 12; q.seekRange = 16; }; }
      }
    }
    // 12/23 10:30 UTC クラウド 伏見の一時間の持ち主（陣の stayFirm と長束勢・甲賀衆の二の手を合わせた act bot --mobile 1020：508秒 ⑥二の丸で、共通の待つ備の「新手」の鉄砲が
    //   一m 内から撃ち続け、三秒で命80→40→倒れた。受けた傷の一番は鉄砲121）：⑤⑥の間だけ、共通の新手の一太刀を筋書きの組（0.22〜0.24）に揃える（数は同じ・__apx.k01res56d=0 で前）
    if ((i === 5 || i === 6) && globalThis.__apx?.k01res56d !== 0) for (const g of rt.army.groups) if (g.team === 1 && g.name === '新手' && !g._k01d56) { g._k01d56 = true; g.dmgMult = Math.min(g.dmgMult ?? 1, 0.22); }
    // 12/26 23:05 UTC クラウド 伏見の一時間の持ち主（K1226TW2＋wf1b の act bot --mobile 描かず 2254 の3本とも倒れ：392秒 ⑤二の丸の西・816秒 本丸の口・935秒 天守の前で、
    //   どれも命の減った本人の二m 内に足軽・侍が四人以上寄って背と横から一太刀を重ねた（⑤と⑪の順番待ちは命の減った時に掛からない・他の段には無い）：
    //   ⑤⑪の他の段も、本人の命が六割を切ったら二・五m 内の寄せ手は近い二人だけが斬り合い、残りは五m へ下がって順番を待つ（命四割未満は一人。⑤は命六割未満で三人→二人。数と刃は同じ・?k01waitall=0 で前）
    if (!K01_WAITALL_OFF && i >= 0 && i !== 11 && rt.t > (F._k01WaT || 0)) {
      F._k01WaT = rt.t + 1;
      const PP = rt.player?.u;
      if (PP?.alive && PP.maxHp > 0 && PP.hp < PP.maxHp * 0.6) {
        const ring = []; for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.isStruct && !u.fleeing) { const d = Math.hypot(u.pos.x - PP.pos.x, u.pos.z - PP.pos.z); if (d < 2.5) ring.push([d, u]); }
        const keepN = PP.hp < PP.maxHp * 0.4 ? 1 : 2;   // 命四割未満は近い一人だけ（⑪の k01wait11h と同じ）
        if (ring.length > keepN) { ring.sort((a, b) => a[0] - b[0]); for (const [d, u] of ring.slice(keepN)) { if (u.swing || rt.army.duel?.foe === u) continue; const k = 5 / Math.max(0.3, d); u.target = null; u.atk = null; u.moveTo = { x: PP.pos.x + (u.pos.x - PP.pos.x) * k, z: PP.pos.z + (u.pos.z - PP.pos.z) * k }; u.aiT = 2.5; } }
      }
    }
    // 守る段の刻を四十秒過ぎても、塀の外で詰まった寄せ手の残りが段を止めていた。残りは崩れて退く
    if (i >= 0 && D.cur && D.cur.s.kind === 'hold' && D.cur.k01Engaged && rt.t - D.cur.t0 > D.cur.s.max - 35 + 40) for (const g of D.cur.groups) if (g.count && !g.routed) { g.noRout = false; g.morale = 0; }
    // 11/19 05:55 UTC クラウド持ち主（act bot POSLOG 3回のうち2回：宇喜多の侍大将が hp二百三十〜二百五十のまま⑨の終わりに「逃」になり、城の外 (−193,−84) まで去って
    //   名のある将 本人0）：一人組の侍大将は共通の「四人に満たない組は崩れやすく」と上の「刻が過ぎたら崩れる」で毎回崩れていた。
    //   ⑨の刻（四十秒の延びまで）の間、手傷の浅い（命の三割より上）宇喜多の侍大将の組は崩さず、崩れていたら本人の方へ戻す（深手なら今までどおり退く）。
    //   ⑩まで残すと本人が深手の間も脇に立ち続け倒れが増えた（act bot 3回で2回）ので、⑨だけ・本人の命が四割より上の時だけ
    const P9 = rt.player.u, C9 = D?.cur;
    if (i === 9 && C9 && C9.s.kind === 'hold' && rt.t - C9.t0 <= C9.s.max + 40 && P9?.alive && P9.hp > P9.maxHp * 0.4) for (const u of rt.army.units) {
      if (!u.alive || u.name !== '宇喜多の侍大将' || !u.group || u.hp <= u.maxHp * 0.3) continue;
      const g = u.group;
      g.noRout = true; g.morale = 100;
      if (g.routed || u.fleeing) { g.routed = false; g.order = 'attack'; g.focus = null; g.fleeSet = false; u.fleeing = false; u.routIn = undefined; u.target = null; u.aiT = 0.3; }
    }
    // 石田の着陣は七月二十九日の知らせとそろえる。開戦直後に
    // 全陣を出すと、二十二日の段から石田三成が城を囲んでしまう。
    if (F.begun) this.camps(rt, i >= 3 ? 3 : i >= 1 ? 2 : 1);
    // 毎コマ配列を作らない（11/18 クラウド持ち主：重さ）
    for (const key of CAMP_KEYS) { const g = F[key]; if (g && g.count && g.order !== 'hold') { g.order = 'hold'; g.anchor = { ...g._home }; } }
    const holding = i >= 0 && D.cur && D.cur.s.kind === 'hold';
    // 12/05 21:15 UTC クラウド伏見の一時間の持ち主（act bot --mobile 5本で⓪の本人の討ち取り 0〜4・受けた傷0。POSLOG_X：本人へ向いた宇喜多勢の先手の十九人のうち本人の六m 内は一〜四、
    //   味方の六m 内は八〜二十三＝共通の sendFriends が家忠の手を持ち場の真ん中 (0,69) に置き、手勢と近正の手も左右六m で囲んで、寄せ手は本人の前の味方と斬り合っていた）：
    //   ⓪の間だけ、味方は大手の道の左右（x ±11）と本人の後ろ（z 56）に構え、寄せる道の真ん中を本人の持ち場として空ける。左右の構えの寄る広さは九m（数と刃は同じ・__apx.k01lane=0 で前）
    if (i === 0 && holding && !F._k01Lane && globalThis.__apx?.k01lane !== 0) {
      F._k01Lane = true;
      const lane = [[F.mine, -11, 68], [F.ieAway ? null : F.ie, 11, 68], [F.sanGuard ? null : F.chika, 0, 56]];
      // 12/12 05:40 UTC クラウド伏見の一時間の持ち主（天王寺の関所 180秒：⓪の百m 内の斬り合い 3・本人の討ち取り0＝左右の構えの寄る広さ九m は道の真ん中まで十一m に届かず、
      //   門を抜けて道の左右へ散る寄せ手とも斬り結ばなかった）：左右の構えの寄る広さを十m に（道の真ん中の一m は本人の持ち場のまま・__apx.k01laneAg で替える）
      const AG = globalThis.__apx?.k01laneAg ?? 10;
      for (const [g, x, z] of lane) if (g && g.count) { g.anchor = { x, z }; g.aggro = z < 60 ? 6 : AG; }
    } else if (i !== 0 && F._k01Lane && !F._k01LaneOff) {
      F._k01LaneOff = true;
      for (const g of [F.mine, F.ie, F.chika]) if (g) g.aggro = 16;
    }
    if (F.mine) F.mine.stay = !!holding;
    if (!F.ieAway && F.ie) F.ie.stay = !!holding;
    if (!F.sanGuard && F.chika) F.chika.stay = !!holding;
    // 城方は退かない（「味方の兵が退き始めた」を出さない）
    if (i >= 5) for (const g of rt.army.groups) if (g.team === 0 && !g.civ && g.count) g.morale = Math.max(g.morale ?? 100, 70);
    // 築山の大筒：包囲から落城まで、昼夜に城を撃つ
    if (F.begun && rt.t > (F.cannonT || 0)) {
      F.cannonT = rt.t + 7 + Math.random() * 5;
      const y = rt.world.heightAt(TSUKIYAMA.x, TSUKIYAMA.z) + 3;
      sfx('thunder', 0.55);
      rt.army.smoke(TSUKIYAMA.x + (Math.random() - 0.5) * 8, y, TSUKIYAMA.z - 2, 0, -1, 1);
    }
    // 城方の鉄砲：守る段の間、塀と櫓から寄せ手へ撃ち下ろす煙。内藤家長の鉄砲隊は西の丸で最後まで射撃の線を保つ
    if (holding && rt.t > (F.wallGunT || 0)) {
      F.wallGunT = rt.t + 2.5 + Math.random() * 3;
      const spots = i <= 2 ? [[-24, 42], [24, 42], [-12, 46], [12, 46], [-20, 60], [20, 60]] : i <= 6 ? [[-20, 4], [20, 4], [24, -12], [-30, -44], [-36, -42]] : [[-16, -38], [16, -38], [-10, -34], [10, -34]];
      for (let k = 0; k < 2; k++) {
        const [x, z] = spots[Math.floor(Math.random() * spots.length)];
        rt.army.smoke(x, rt.world.heightAt(x, z) + 4.5, z, 0, 1, 1);
      }
      sfx('volley', 0.35);
    }
    // 11/18 クラウド持ち主（act bot「簡単すぎる」・討ち取り31・倒れ0）：守る段（大手の曲輪・二の丸の西・二の丸の東）で、
    //   本人から二十歩内に来た寄せ手の組を一つだけ本人へ向ける（根白坂・木津川口の huntPlayer と同じ形）。数と強さは変えない
    // 11/18 07:55 クラウド持ち主（act bot 3回：⑩元忠殿の旗の段で本人の三十m 内に寄せ手十六人・最も近い十三m なのに本人の討ち取り0。
    //   寄せ手は全部元忠を目当て（focus）にし、旗本が先に受けて本人へ来なかった）：⑩でも組を一つだけ本人へ向ける（元忠目当ての組も選べる）
    //   次の回（act bot 0758）は⑨本丸の段二百二十秒で本人の討ち取り0だった→⑨も同じく（本人の命が六割半を切れば放す）
    if (i === 0 || i === 5 || i === 6 || i === 9 || i === 10 || i === 11) huntPlayer(rt, F, dt, false, i >= 9 ? F.toriiU : null); else if (F._hunter) huntPlayer(rt, F, dt, true);
    secondHunter(rt, F, dt, i);
    slopeEngage(rt, F, dt);
    if (i >= 12 && !F.magoNamed) { F.magoNamed = true; revealName(rt, '雑賀孫一'); }
    // 甲賀衆の内応の火（二の丸の東の段）→ 本丸だけが残った時に天守へ火が回る
    if (i >= 6) { this.turnKoka(rt); this.burnMatsu(rt); }
    if (i >= 8) this.burn(rt);
    // 本丸の段：元忠も前へ出て戦う（守られる大将でなく、一緒に最後まで残る）
    if (i >= 9 && !F.toriiOut && F.motochika) { F.toriiOut = true; if (F.toriiU) F.toriiU._crouch = false; F.motochika.stay = false; F.motochika.anchor = { x: HON.x, z: HON.z }; F.motochika.aggro = 16; }
    //   11/18 クラウドさ（act bot 714秒：⑨の567秒、本陣が本丸の芯 (0,−46) に立ち、口 (0,−29) から入った寄せ手と本人の斬り合いを二十秒見ていた＝aggro 8 では十七m 先へ届かない）：本丸の内（十六m）へ入った寄せ手には本陣も出て斬り結ぶ
    //   続き21（act bot 804秒：642s 本陣が (8,−50) で塀を挟まない二十五m 内の寄せ手を前に二十秒止まった＝hold・fixed の隊は芯からの aggro 十六 の外へ出ない）：本丸の段は一秒おきに、塀を挟まない二十四m 内の寄せ手へ手の空いた旗本を向ける
    //   続き22（act bot 787秒：481〜617s の二の丸・本丸へ退く段でも、本陣が (−2,−43) で塀を挟まない寄せ手を前に二十秒ずつ四度止まった）：二の丸の段から同じ向けを効かせる
    if (i >= 5 && F.motochika?.count && rt.t > (F.honSeekT || 0)) {
      F.honSeekT = rt.t + 1;
      const c = F._honC || (F._honC = { x: 0, y: 0, z: 0 });
      F.motochika.center(c); c.y = rt.world.heightAt(c.x, c.z);
      //   続き23（act bot 744秒：653s 本陣が (−3,−49) で二十秒止まった＝見張りは二十五m で数えるのに向けは二十四m・z −30 まで）：三十m・z −28 まで見る（塀を挟めば出ないのは同じ）
      const e = rt.army.nearestEnemy({ pos: c, team: F.motochika.team }, 30, (o) => !o.fleeing && !o.downed && o.pos.z < -28);
      if (e && !rt.army.wallBetween(c, F.motochika.team, e.pos)) { let k = 0; for (const u of F.motochika.units) if (u.alive && !u.target && !u.downed && u !== F.toriiU) { const an = k++ * 2.4; u.target = e; u.moveTo = { x: e.pos.x + Math.cos(an) * 1.5, z: e.pos.z + Math.sin(an) * 1.5 }; u.aiT = 0.8; } }   // 一点に重ならないよう者ごとに散らす（12/05 17:00）
    }
    //   11/18 クラウド kaito2（続き22の残り：三の丸に残った松平近正の手が (14,31) で寄せ手を前に二十秒ずつ三度止まった＝guardSan の noAI・aggro 十 の外の寄せ手へ出ない）：
    //   三の丸・二の丸の西に残った家忠・近正の手も、一秒おきに塀を挟まない二十m 内の寄せ手へ手の空いた者を向ける（持ち場の輪は fixed のまま）
    if (i >= 3 && rt.t > (F.sanSeekT || 0)) {
      F.sanSeekT = rt.t + 1;
      const c = F._sanC || (F._sanC = { x: 0, y: 0, z: 0 });
      //   本丸の段（⑨⑩）では手勢の残りも同じ（act bot 0901：手勢の残り一人が本丸 (−3,−50) で寄せ手を前に二十秒ずつ四度止まった）
      for (const g of [F.chika, F.ie, i >= 9 ? F.mine : null]) {
        if (!g?.count || g.civ) continue;
        g.center(c); c.y = rt.world.heightAt(c.x, c.z);
        const e = rt.army.nearestEnemy({ pos: c, team: g.team }, 20, (o) => !o.fleeing && !o.downed && Math.abs(o.pos.y - c.y) < 3);
        // 12/05 17:00 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 1643 の 401秒★★「隊が一点に重なって止まる」松平近正の手12人・(7,25)・重なり10組）：
        //   手の空いた者の行き先を皆同じ敵の一点にしていたので、敵が倒れると一点に重なって立った→者ごとに敵の周りへ一・五m ずつ散らす（向ける敵と数は同じ）
        if (e && !rt.army.wallBetween(c, g.team, e.pos)) { let k = 0; for (const u of g.units) if (u.alive && !u.target && !u.downed && !u.civ) { const an = k++ * 2.4; u.target = e; u.moveTo = { x: e.pos.x + Math.cos(an) * 1.5, z: e.pos.z + Math.sin(an) * 1.5 }; u.aiT = 0.8; } }
      }
    }
  },
  onKill(rt, v) {
    const F = rt.flags;
    if (v.team === 1) F.ek++; else F.ak++;
  },
  onRout(rt, g) {
    // 落城の締めで寄せ手の本陣まで「崩れた」と叫んでいた（勝ったのは寄せ手）。締めでは言わない
    if (g.team === 1 && g.name && !rt.flags.ending) rt.say('足軽', `${g.name}が崩れた！`, 2.5);
  },
};

// 味方の新手の寄り所：本人が本丸・二の丸の内で、隊がその外なら、口を通す一つ先の点。要らない時は null
const inHonQ = (q) => Math.abs(q.x) < 20 && q.z < -34 && q.z > -62;
const inNiQ = (q) => Math.abs(q.x) < 24 && q.z < 4 && q.z > -20;
function freshVia(c, P) {
  if (inHonQ(P) && !inHonQ(c)) {
    if (inNiQ(c)) return Math.abs(c.x) > 2.5 ? { x: 0, z: -16 } : { x: 0, z: -30 };
    if (c.z < -20 && c.z > -34 && Math.abs(c.x) < 30) return Math.abs(c.x) > 2.5 ? { x: 0, z: -30 } : { x: 0, z: -39 };
    return null;
  }
  if (inNiQ(P) && !inNiQ(c) && c.z <= -20 && c.z > -34 && Math.abs(c.x) < 30) return Math.abs(c.x) > 2.5 ? { x: 0, z: -24 } : { x: 0, z: -15 };
  return null;
}

const CAMP_KEYS = ['ukitaCamp', 'kobaCamp', 'shimaCamp', 'ishidaCamp', 'moriCamp', 'natsukaCamp'];

// 12/05 15:05 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 1437-2 の 565秒★「自分のすぐそばの敵が6秒以上なにもしない」・本丸へ寄せる小早川勢の足軽・見0）：
//   POSLOG_X で本丸の口の坂 (−2,−38) に本人より二m 低い寄せ手が二・三歩先で立っていた。共通の打ち掛かり（depth_reserve.js engageNear）は高さの差一・八m までしか見ず、
//   坂の口では届く所の敵を拾えなかった→伏見の曲輪の口（坂のある所）の六m 内だけ、高さの差一・八〜三m・塀を挟まない・狙いも振りも無い敵を、二度続けて見つけたら（三秒）本人へ打ち掛からせる（数と刃は同じ）
const SLOPE_GATES = [[0, 84], [0, 60], [0, 46], [0, 20], [0, 4], [0, -20], [24, -12], [-24, -12], [26, -13], [0, -34], [0, -62], [-26, -52]];
function slopeEngage(rt, F, dt) {
  if ((F._slT = (F._slT || 0) - dt) > 0) return;
  F._slT = 1.5;
  const P = rt.player?.u;
  if (!P?.alive || P.noTarget || rt.over) return;
  let gate = false;
  for (const [x, z] of SLOPE_GATES) if (Math.abs(P.pos.x - x) < 6 && Math.abs(P.pos.z - z) < 6) { gate = true; break; }
  // 12/05 16:15 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 1536-3 の 559秒★「自分のすぐそばの敵が6秒以上なにもしない」・天守へ寄せる小早川勢・塀0）：
  //   口の外の本丸の中（天守台の脇・元忠殿の旗の所）でも同じ立ち尽くしが出た→本丸の中（x ±20・z −62〜−34）では高さの差の下限を外し、三・五m 内で塀を挟まず狙いも振りも無い敵を二度続けて（三秒）本人へ打ち掛からせる（数と刃は同じ・__apx.k01honeng=0 で前）
  const hon = !gate && globalThis.__apx?.k01honeng !== 0 && Math.abs(P.pos.x) < 20 && P.pos.z > -62 && P.pos.z < -34;
  if (!gate && !hon) return;
  for (const u of rt.army.units) {
    if (!u.alive || u.gone || u.team === P.team || u.civ || u.isStruct || u.fleeing || u.noTarget || u.perch || u.target || u.atk || u.woundOut || u.type === 'dummy' || u.type === 'porter' || (u.type === 'gun' || u.type === 'bow') && !u.sidearm) { u._slN = 0; continue; }
    const dy = Math.abs(u.pos.y - P.pos.y);
    if ((!hon && dy <= 1.8) || dy >= 3 || Math.abs(u.pos.x - P.pos.x) > 3.5 || Math.abs(u.pos.z - P.pos.z) > 3.5 || (u.group && u.group.order === 'hold') || rt.army.wallBetween(u.pos, u.team, P.pos)) { u._slN = 0; continue; }
    if ((u._slN = (u._slN || 0) + 1) >= 2) { u._slN = 0; u.target = P; u.moveTo = null; u.aiT = 1.5; }
  }
}

// 12/05 16:45 UTC クラウド 伏見の一時間の持ち主（15:15 の台帳の「済?」secondHunter が main に入っていなかったので入れ直す）：
//   本人へ向く寄せ手の組（huntPlayer）は一つだけで、本人が先に討ち尽くすと次まで間が空き、受けた傷0・受け流し2回で21人の回があった（act bot --mobile 6本に2本「無傷で大勢討つ」★）。
//   守る段（⓪⑤⑥⑨⑩）で本人が六十秒傷を受けず命九割八分以上の時だけ、二十m 内（同じ高さ・塀を挟まない）の寄せ手の組をもう一つ本人へ向ける。
//   命八割を切るか段が替われば放す（数と刃は同じ・__apx.k01hunt2=0 で前）
function secondHunter(rt, F, dt, i) {
  const P = rt.player.u;
  if (!P) return;
  if (F._sh2P == null || P.hp < F._sh2P - 0.01) F._sh2Q = 0; else F._sh2Q = (F._sh2Q || 0) + dt;
  F._sh2P = P.hp;
  const defend = i === 0 || i === 5 || i === 6 || i === 9 || i === 10;
  let g = F._hunter2;
  if (g && (!defend || F._sh2I !== i || !P.alive || P.hp < P.maxHp * 0.8 || g.routed || !g.count || g.focus !== P)) {
    if (g.focus === P) { g.focus = null; for (const u of g.units) if (u.target === P) { u.target = null; u.aiT = 0; } }
    g = F._hunter2 = null;
  }
  if (g && defend) rearHunter(rt, F, dt, P);
  if (g || !defend || !P.alive || globalThis.__apx?.k01hunt2 === 0 || F._sh2Q < 60 || P.hp < P.maxHp * 0.98) return;
  if ((F._sh2T = (F._sh2T || 0) - dt) > 0) return;
  F._sh2T = 0.5;
  for (const c of rt.army.groups) {
    if (c.team !== 1 || c.focus || c.isPlayerSquad || c === F._hunter || c.routed || !c.count || c.order !== 'attack') continue;
    let near = false;
    for (const u of c.units) {
      if (!u.alive || u.fleeing || u.woundOut || Math.abs((u.pos.y ?? 0) - (P.pos.y ?? 0)) >= 3) continue;
      if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 20 && !rt.army.wallBetween(u.pos, c.team, P.pos)) { near = true; break; }
    }
    if (!near) continue;
    c.focus = P; F._hunter2 = c; F._sh2I = i; F._sh2Q = 0;
    return;
  }
}

// 12/05 18:50 UTC クラウド 伏見の一時間の持ち主（17:18 の [未]「無傷で大勢討つ」★が二つ目の組でも3本に1本残る）：
//   本人へ向いた刃は皆、前から来て受け流しで止まる（受け流し 24〜77回・受けた傷0）。本人の受けは前の左右七十五度だけ。
//   二つ目の組を向けても三十秒なお傷を受けない時だけ、向いた二組のうち本人の八m 内で前に居る刀・槍の者を三秒ごとに二人まで本人の背（二・四m 後ろ）へ回らせる
//   （寄せ手が四方から群がる籠城の終わりの形・背の初太刀は共通の「後ろだ」の合図と受けの間が出る・数と刃は同じ・__apx.k01rear=0 で前）
function rearHunter(rt, F, dt, P) {
  if (globalThis.__apx?.k01rear === 0 || !P.alive || F._sh2Q < 30 || P.hp < P.maxHp * 0.98) return;
  if ((F._rhT = (F._rhT || 0) - dt) > 0) return;
  F._rhT = 3;
  const t = rt.army.time, sh = Math.sin(P.heading), ch = Math.cos(P.heading);
  let n = 0;
  for (const g of [F._hunter, F._hunter2]) {
    if (!g || g.focus !== P) continue;
    for (const u of g.units) {
      if (n >= 2) return;
      if (!u.alive || u.fleeing || u.woundOut || u.mounted || u.type === 'gun' || u.type === 'bow' || u.type === 'busho' || u._k01RearT > t) continue;
      const dx = u.pos.x - P.pos.x, dz = u.pos.z - P.pos.z, d = Math.hypot(dx, dz);
      if (d > 8 || (dx * sh + dz * ch) / (d || 1) < 0.25 || Math.abs((u.pos.y ?? 0) - (P.pos.y ?? 0)) >= 1.8) continue;
      const side = (n ? -1 : 1) * 1.1;
      const x = P.pos.x - sh * 2.4 + ch * side, z = P.pos.z - ch * 2.4 - sh * side;
      if (rt.army.wallBetween(u.pos, u.team, { x, z }) || rt.army.wallBetween({ x, z }, u.team, P.pos)) continue;
      u.target = null; u.atk = null; u.moveTo = { x, z }; u.aiT = 1.6; u._k01RearT = t + 12;
      F.rearSent = (F.rearSent || 0) + 1; n++;
    }
  }
}

// 本人の命が六割半を切ったら・塀を挟んだら・組が崩れたら・段が替わったら（off）放す
function huntPlayer(rt, F, dt, off = false, steal = null) {
  if (!off && (F._huntT = (F._huntT || 0) - dt) > 0) return;
  F._huntT = 0.5;
  const P = rt.player.u;
  const on = !off && P?.alive && P.hp >= P.maxHp * 0.65;
  const ok = (g) => {
    if (!on || g.routed || !g.count || g.order !== 'attack') return false;
    // 内応の兵を討つ段では、前の防衛から残った組ではなく今の敵を向ける。
    if (F.dp?.i === 11 && !F.dp.cur?.groups.includes(g)) return false;
    // 隊の中心が門外に残っていても、本人の近くまで入った兵がいれば
    // その隊を向ける。塀越しや高さの違う兵は数えない。
    const range = (F.dp?.i ?? 0) >= 9 ? 26 : 20;
    for (const u of g.units) {
      if (!u.alive || u.fleeing || u.woundOut || Math.abs((u.pos.y ?? 0) - (P.pos.y ?? 0)) >= 3) continue;
      if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < range && !rt.army.wallBetween(u.pos, g.team, P.pos)) return true;
    }
    return false;
  };
  let cur = F._hunter;
  if (cur && (cur.focus !== P || !ok(cur))) {
    if (cur.focus === P) { cur.focus = null; for (const u of cur.units) if (u.target === P) { u.target = null; u.aiT = 0; } }
    if (cur._k01Hunt) { cur.dmgMultPlayer = null; cur._k01Hunt = false; }   // 本人の命が六割五分を割って向けを外したら、本人への重い一太刀も外す
    cur = F._hunter = null;
  }
  if (cur || !on) return;
  for (const g of rt.army.groups) if (g.team === 1 && (!g.focus || (steal && g.focus === steal)) && !g.isPlayerSquad && ok(g)) {
    g.focus = P; F._hunter = g;
    // 11/18 夜50-13（寄せ手の騎馬の混ぜを止めた後の act bot 6回：受けた傷0〜7・討ち取り7の回あり＝命懸けの籠城に見えない）：本人へ向いた組だけ、本人への一太刀を〇・四五倍まで（ほかの寄せ手は〇・二〜〇・二六のまま）
    // 11/19 夜50-13（act bot 4回中2回 本丸の段で倒れた：本人へ向いた小早川・宇喜多の足軽の一太刀25・侍30が続いた）：重い一太刀は本丸より前の段だけ・0.45→0.35
    // 12/19 16 UTC クラウド 伏見の持ち主（act bot --mobile 1551：⑩元忠殿の旗で、本人へ向いた『小早川秀秋 先手の備』の侍の一太刀17〜18 を背から続けて受け 738秒に倒れた）：
    //   上の 11/19 の書きの通り、重い一太刀は本丸より前の段（⑩より前）だけにする（向ける事・数・ほかの刃は同じ・__apx.k01hv9=0 で前）
    if (g.dmgMultPlayer == null && !steal && ((rt.flags.dp?.i ?? 0) < 9 || globalThis.__apx?.k01hv9 === 0)) { g.dmgMultPlayer = Math.max(g.dmgMult ?? 1, 0.35); g._k01Hunt = true; }
    return;
  }
}

// 城方の数は、始めにいた本物の城方の兵の残りの割合で千八百を割る（前は一人倒れるごとに二十五減らし、
//   八月一日夕の段でもう「0」と出て、元忠の本陣と手勢が本丸で戦っている間ずっと 0 のままだった）。寝返った甲賀衆の分も減る
const K01_SHED_OFF = typeof location !== 'undefined' && /[?&]k01shed=0(&|$)/.test(location.search);
const k01Lost = new WeakMap();   // 戦ごとに、失った数に一度数えた城方の兵
const allyN = (rt) => { let n = 0; for (const u of rt.army?.units || []) if (u.alive && u.team === 0 && !u.civ && !u.isStruct && u.type !== 'dummy') n++; return n; };
k01_fushimi.force = (rt) => {
  const F = rt.flags;
  // 籠城で援軍は来ないので、出した数より増やさない（新手の足軽が追いつくと 1,562 → 1,608 と増えていた。critic60）
  const real = allyN(rt);
  // 12/31 04 UTC クラウドせ（K1756-114 伏見「味方が減るのに誰も倒れない」・12/30 の取り下げの作り直し）：携帯の数の上限（k01MemCap）・K1341a の下がる者は
  //   画面の外か歩いて退かせた無傷の城方を despawn で外す（u._shrunk）。生きている数（allyN）で割ると、外した分が討死の様に減っていた。
  //   12/30 の _shedN の足し戻しは、外した後に新手で埋め直す分まで足して札が 602 秒動かなかった＝数えの元を「生きている数」から「失った数」に変える：
  //   始まり（a0n）から後に倒れた・傷で抜けた城方（!alive かつ無傷で外した印 _shrunk が無い者）と寝返った甲賀衆だけを一度ずつ数えて引く。?k01shed=0 で前
  let remaining = real;
  if (!K01_SHED_OFF && F.a0n) {
    const seen = k01Lost.get(rt) || (k01Lost.set(rt, new WeakSet()), k01Lost.get(rt));
    for (const u of rt.army?.units || []) {
      if (u.alive || u.team !== 0 || u.civ || u.isStruct || u.type === 'dummy' || u.isPlayer || seen.has(u)) continue;
      seen.add(u); if (!u._shrunk) F.k01Lost = (F.k01Lost || 0) + 1;
    }
    remaining = Math.max(0, F.a0n - (F.k01Lost || 0) - (F.k01KokaOut || 0));
  }
  // 本丸で戦う生存者がいる間だけ下限を保つ。全滅後に架空の十人を残さない（生きている本物が 0 なら 0）。
  const a = F.a0n ? Math.min(F.aShown ?? 1800, real ? Math.max(10, Math.round(1800 * Math.min(1, remaining / F.a0n))) : 0) : 1800;
  F.aShown = a;
  // 11/18 クラウド kaito2（K365 両軍の人数）：寄せ手の討死一人を四十人にすると、七分で 40,000→31,400 と九千が減って見えた（史実の寄せ手の損は十三日で三千ほど）。十五人に
  return { a, a0: 1800, b: Math.max(0, 40000 - (F.ek || 0) * 15), b0: 40000 };
};
// 八月一日の城方は退かない。内藤家長が西の丸で果てた時、共通の知らせが「味方の兵が退き始めた」と出していた（鳥居の侍の台詞が既に知らせている）
// 「敵の隊が崩れた」「味方の隊が崩れた」の札も出さない（八秒おきに出て、持ち場で果てる城方まで「崩れた」と出していた。森部の kaito 11/6 を全戦に）
k01_fushimi.bannerAllowed = (rt, t) => !(((rt.flags.dp?.i ?? 0) >= 6 && /味方の兵が退き始めた/.test(t)) || /隊が崩れた/.test(t));
// 危機の知らせでも今の持ち場を変えない。二の丸の守備中に
// 本丸の元忠の旗へ呼んだり、後退の下知を引き留めたりしない。
k01_fushimi.missionDangerSpeech = (rt) => {
  const i = rt.flags.dp?.i ?? 0;
  if (i >= 12) return '本丸の裏口へ。城を抜け、内府様へ届けよ';
  if (i >= 9) return '味方は討ち減らされた。元忠殿の旗の下で戦え';
  if (i >= 7) return '本丸へ退け。元忠殿の旗の下へ寄れ';
  if (i === 6) return '二の丸の東を食い止めよ。持ち場を離れるな';
  if (i >= 4) return '二の丸の西へ。家忠殿と押し返せ';
  if (i === 3) return '二の丸へ退け。味方の後退を援護せよ';
  return '味方が討ち減らされておる。持ち場の旗の下へ寄れ';
};
k01_fushimi.sides = { a: { name: '徳川勢', mon: 'tokugawa' }, b: { name: '寄せ手', mon: 'ukita' } };
// 12/12 21:40 UTC クラウド 伏見の一時間の持ち主：全戦の物差し 9（touch.js K1212_9）で指の端末の「守る」の丸が消え、act bot --mobile が 4/4 倒れ。
//   指の端末では打ち込みの最中でなければ前と横の斬りを自動で受ける（player_hurt.js の autoG・受け流しは出ない・?k1212ag=0 で前）
k01_fushimi.touchAutoGuard = true;
k01_fushimi.date = (rt) => (rt.flags.burned ? '慶長五年（1600）八月一日　夕・本丸に火' : rt.flags.matsuBurned ? '慶長五年（1600）八月一日　昼・松の丸に火' : `慶長五年（1600）${rt.flags.k01Date || '六月十八日'}　${rt.flags.k01Date === '六月十七日' ? '夜' : '昼'}`);
// 11/28 09:50 UTC クラウド伏見の一時間の持ち主（K582・せっかちの bot --mobile 2本とも「62秒 brief のまま何もする事が無い」＝11/22 の [未] の元）：
//   前置き（前夜の本丸〜朝の出立・七十五秒）の「下知まで待つ」札は canSkip が出しても、共通の札の並べ（hud_notices の skiphint は raid・町・道場の外で並べない）に
//   隠され、874×402 で大きさ0のまま一度も見えず押せなかった（描かずの見取りで rect 0・display none）。山崎の大返し（K690）と同じく、前置きの間だけ札を必ず出す
const K01_PRELUDE_CSS = `
html:root body #hud#hud#hud#hud.k01-prelude #battle-notices#battle-notices:has(> #skiphint:not([hidden])) { display:block !important; visibility:visible !important; }
html:root body #hud#hud#hud#hud.k01-prelude #skiphint#skiphint#skiphint:not([hidden]) { display:flex !important; visibility:visible !important; opacity:1 !important; pointer-events:auto !important; z-index:30; }
html.touch body #hud#hud#hud#hud.k01-prelude #skiphint#skiphint#skiphint:not([hidden]) { position:fixed !important; left:auto !important; transform:none !important; right:calc(12px + env(safe-area-inset-right, 0px)) !important; top:calc(236px + env(safe-area-inset-top, 0px)) !important; bottom:auto !important; width:auto !important; max-width:240px; min-height:44px; padding:0 14px; background:rgba(20,16,10,.86); border:1px solid #c9a24a; border-radius:8px; font-size:15px; color:#fff; }`;
function k01Prelude(rt) {
  const root = rt.hud?.root;
  if (!root || typeof document === 'undefined') return;
  const pre = rt.phase === 'brief' && !rt.over;
  if (!rt._k01PreStyle) {
    if (!pre) return;
    const style = rt._k01PreStyle = document.createElement('style');
    style.textContent = K01_PRELUDE_CSS;
    document.head.appendChild(style);
    const dispose = rt.dispose;
    rt.dispose = function () { root.classList.remove('k01-prelude'); style.remove(); return dispose.call(this); };
  }
  if (root.classList.contains('k01-prelude') !== pre) root.classList.toggle('k01-prelude', pre);
}
k01_fushimi.canSkip = (rt) => (rt.phase === 'brief' && rt.t > 3 ? '下知まで待つ' : '');
// K582 12/11 クラウド（sek bot --mobile：飛ばすと戦の後の段の刻（陣の着き）まで皆 0.2秒に潰れ、囲みの陣が一度に立って兵の上限が埋まり、⓪の寄せが0人で来なかった）：
//   前置きの区切り（前夜の終わり・朝の終わり）までの刻だけを、全部の刻から同じだけ引く（区切りが無ければ前の通り）
k01_fushimi.skip = (rt) => { rt.flags.k01Skipped = true;
  const key = rt.timers.find((tm) => tm.k01Key);
  if (!key) { for (const tm of rt.timers) tm.t = Math.min(tm.t, 0.2); return; }
  const d = Math.max(0, key.t - 0.2);
  for (const tm of rt.timers) tm.t = Math.max(Math.min(tm.t, 0.2), tm.t - d);
};
k01_fushimi.history = '慶長五年（1600）、徳川家康は会津の上杉景勝を討つため東へ発つ前に、京の入り口の伏見城を家臣の鳥居元忠に預けた。伝えでは、家康は「城を死守してくれ」と告げ、二人は別れの盃を交わしたという。七月、石田三成らが挙兵して西軍が成った。城方は七月十九日に打って出て、城の外の長束正家・前田玄以の屋敷を焼いた。寄せ手は日ごとに増え、二十二日に宇喜多秀家、二十三日に小早川秀秋らが加わり、毛利秀元・吉川広家・小西行長・鍋島勝茂・長束正家らも寄せて四万ほどになり（攻め始めを十九日とも二十五日とも伝える）、築山に据えた大筒や鉄砲で昼夜城を撃ち、堀を埋めて迫った。城には鳥居元忠（本丸）・松平家忠と松平近正（三の丸）・内藤家長と元長の父子（西の丸）・深尾清十郎と甲賀衆（松の丸）・宇治の茶師の家の上林竹庵（太鼓の丸）・佐野綱正ら千八百ほどしかいなかったが、十日あまり持ちこたえた。八月一日の昼、甲賀衆の内応で松の丸から火の手が上がり、寄せ手は四方から一斉に乗り込んだ。元忠は足が不自由で刀を杖に戦ったと伝わり、雑賀孫一（鈴木重朝）が敬って腹を切るのを待ち、首を取ったともいう。城は炎上して落ちた（落ちた刻を昼ごろとも夕とも伝える）。城方の死者は三百数十とも八百とも全員とも伝わる。討死した者の血に染まった床板は、のちに京の寺々の天井に上げられ、血天井として今に残る。この足止めが、家康が東から戻って美濃へ進む時を稼いだ。\n島津義弘が初め城に入ろうとして断られたという話は江戸時代の書物の伝えで、確かではない。曲輪の並びと寸法は遊びのために縮めて復元したもので、内応や元忠の最期の細部は伝えにより異なる。';
k01_fushimi.bushou = [{ name: '鳥居元忠', g: /元忠/ }, { name: '雑賀孫一', g: /孫一/ }];

// 11/18 クラウドさ：これが無いと段（b_depth）の間は playbot が共通の depthBot だけを呼び、下の頭（門を閉める静けさ・着いた後に奥へ・本丸の二段で持ち場へ戻す）が一度も走っていなかった
//   （描かずの一コマずつの記録：本丸の口の内 (0,−37) で着いた途端に北の待ち伏せへ向き直り、口の段差を百秒出入りした）
k01_fushimi.botBrainDepth = true;
const K01_BOT_R9 = 15;   // ⑨の bot が相手に選ぶ輪（破れた口の敷居 z≥−32 まで。戻す輪は十四のまま）
k01_fushimi.botBrain = (b, inp, { goTo }) => {
  const p = b.player, u = p.u, F = b.flags;
  inp.quickCmd = null;
  if (!u.alive || F.ending) return;
  if (F.dp && F.dp.on) {
    // 11/18 21:50 UTC クラウド持ち主（act bot：⑨で本人が本丸の口 (0,−33) に立ち、二十五m 内の寄せ手二十余と六十秒組まない）：
    //   ⑨の持ち場の輪は本丸の真ん中 (0,−47) から十二m で、破れた口とその前 (0,−34〜−30) へ詰める寄せ手が輪の外として相手に選ばれなかった。
    //   bot の相手選びだけ、⑨は口の敷居の一歩外（十五m）までを含める。戻す輪は十四のまま（十七m・戻す輪十九にした回は本人が土橋 (0,−24) まで出て
    //   寄せ手十余に囲まれ命29・討ち取り0になったので戻した）。段の在陣・人数の数えは変えない
    const C9 = F.dp.cur, r9 = (F.dp.i ?? 0) === 9 && C9 && C9.s.kind === 'hold' ? C9.botRadius : 0;
    if (r9) C9.botRadius = K01_BOT_R9;
    depthBot(b, inp, goTo);
    if (r9) C9.botRadius = r9;
    // 12/13 00:00 UTC クラウド伏見の一時間の持ち主（act bot --mobile 2343-3：⑨「本丸で最後まで持ちこたえろ」の 446秒から本人が天守の内 (−5,−55)（一階・印「階段の上り口」）に入ったまま、
    //   持ち場 (2,−54) と同じ高さでないので着いた扱いにならず、寄せ手も壁で寄らず、1260秒の打ち切りまで段が進まなかった）：⑨〜⑪で本人が建物の内に居て持ち場が外なら、
    //   上の階は階段の上り口へ下り、一階は戸の内→戸の外へ歩いて出す（bot の手だけ・数と刃は同じ・__apx.k01naka=0 で前）
    { const Dn = F.dp, Cn = Dn.cur, R = NAKA.cur, ki = Dn.i ?? 0;
      if (R && Cn && Cn.at && (Cn.s.kind === 'hold' || Cn.s.kind === 'fight') && ki >= 9 && ki <= 11 && globalThis.__apx?.k01naka !== 0) {
        const ar = nakaRoomAt(Cn.at.x, Cn.at.z, b.world.heightAt(Cn.at.x, Cn.at.z));
        if (!ar || ar.I !== R.I) {
          const I = R.I; let w = null;
          if (R.lv.k > 0 && I.stairs?.[R.lv.k - 1]) { const st = I.stairs[R.lv.k - 1], q = st.points[st.points.length - 1]; const [x, z] = I.P(q.x, q.z); w = { x, z }; }
          else if (I.doorIn && I.doorOut) w = Math.hypot(u.pos.x - I.doorIn.x, u.pos.z - I.doorIn.z) > 1.2 ? I.doorIn : I.doorOut;
          if (w) {
            if (!b.army.nearestEnemy(u, 2.5, (o) => !o.fleeing && !o.noTarget)) { inp.k.delete('KeyE'); inp.leftPressed = false; }
            goTo(p, inp, w.x, w.z, 0.6); return;
          }
        }
      } }
    // 11/18 クラウドさ：門を閉める静けさの段（④⑧ rest）で、共通の段の頭が十四歩内の敵を追って閉める前の門を出、
    //   act bot が本丸の外へ出たまま⑨⑩の二段を城の北 (−5,90) で過ごし、⑪の裏口へ寄せ手の中を戻って倒れた。静けさの間は、すぐ脇（三歩）の敵だけを払い、門の内に留まる
    { const Cr = F.dp.cur;
      if (Cr && Cr.s.kind === 'rest' && !F.dpBack) {
        const near = b.army.nearestEnemy(u, 3, (o) => !o.fleeing && !o.noTarget && !b.army.wallBetween(u.pos, u.team, o.pos, false));
        if (!near) { inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.leftPressed = false; inp.runHeld = false;
          // 門の外で静けさに入った時は、閉まる前に次の持ち場（門の内）へ歩いて入る
          const nx = F.restNext; if (nx && Math.hypot(u.pos.x - nx.x, u.pos.z - nx.z) > 8) goTo(p, inp, nx.x, nx.z, 4); }
        // 11/28 08:50 UTC クラウド 伏見の一時間の持ち主（英語の act bot --mobile 0840：⑧の静けさの十四秒に、着いた本丸の口の内 (0,−37) から
        //   「本丸へ退け」の待ち伏せの島津勢を追って口の外の土橋 (−1,−20) へ出、⑨の始めに破って入る宇喜多の侍大将と口の外で組んで 623秒に倒れた）：
        //   ⑧（本丸の静けさ）で口の線（z −34）より南へ出たら、脇の敵に構わず本丸の内の行き先へ歩いて戻る（bot の手だけ・遊びの数と刃は同じ）
        else if ((F.dp.i ?? 0) === 8 && F.restNext && u.pos.z > -36) { const w = fushimiWay(b.army, u, F.restNext); inp.k.delete('KeyE'); inp.leftPressed = false; goTo(p, inp, w.x, w.z, 1); }
      } }
    // 11/18 クラウドさ（act bot：「本丸へ退け」に着いた後、本丸の口の敷居 (0,−35) で六十七秒立った）：着いた後は共通の頭が待ち伏せの組の方を向き、
    //   本人が口の内外を出入りして着きが消えては付き直し、二十五秒の待ちが満ちなかった。着いた後は、すぐ脇の敵がいなければ行き先の奥へ入る
    { const Cm = F.dp.cur;
    // 12/27 23:10 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 描かず 2248 POSLOG：③「二の丸へ退け」で 294秒に口の内 (8,−8) に着いた後、待ち伏せを追って口の外 (−9,5) へ出て着きが消え、
    //   三歩内に小早川秀秋 先手の備が一〜六人いる間は下の「奥へ入る」が掛からず、587秒まで二百二十秒 本人の討ち0のまま段が進まなかった）：
    //   移る段で一度着いた後に着きが消えて十五秒たったら、脇の敵に構わず口を通って行き先へ戻る（退く者は追われながら退く・bot の手だけ・数と刃は同じ・__apx.k01back3=0 で前）。紙 docs/specs/k01_back3_1227.md
      if (Cm && Cm.s.kind === 'move' && Cm.at && !F.dpBack && globalThis.__apx?.k01back3 !== 0) {
        // 同じ日 23:10 続き（act bot 2301 の2本：⑦「本丸へ退け」で口 (0,−42) の十八m 手前 (−1,−24) に二百六十〜四百三十秒、二の丸を乗っ取った島津勢三〜五と組んだまま本人の討ち0・着かず）：
        //   着く前も、二十秒 行き先へ二m 寄れず討ちも増えなければ同じく口へ向けて歩く（__apx.k01stuck7=0 で前）
        const dd = Math.hypot(u.pos.x - Cm.at.x, u.pos.z - Cm.at.z), kk = b.stats?.kills ?? 0;
        if (Cm.arr || Cm._k01bd == null || dd < Cm._k01bd - 2 || kk !== Cm._k01bk) { Cm._k01bd = dd; Cm._k01bk = kk; Cm._k01bt = b.t; }
        const stuck = !Cm.arr && globalThis.__apx?.k01stuck7 !== 0 && b.t - Cm._k01bt > 20;
        if (Cm.arr) Cm._k01wa = b.t;
        // 12/28 14:30 UTC クラウド 伏見の一時間の持ち主（13:24 の act bot 1213秒の一本：⑦で口の内外 (−1,−32) に詰まる寄せ手七人の体に押され、上の歩きが斬らずに二百秒 討ち0）：
        //   構わず歩いても三十五秒 二m 寄れず討ちも増えない時は、すぐ脇（二・五m）の敵を斬りながら歩く（討てば歩きに戻る・bot の手だけ・数と刃は同じ・__apx.k01cut7=0 で前）
        else if ((stuck || (Cm._k01wa != null && b.t - Cm._k01wa > 15)) && dd > 2.5) { const w = fushimiWay(b.army, u, Cm.at);
          const cut = globalThis.__apx?.k01cut7 !== 0 && b.t - Cm._k01bt > 35 && b.army.nearestEnemy(u, 2.5, (o) => !o.fleeing && !o.noTarget);
          if (!cut) { inp.k.delete('KeyE'); inp.leftPressed = false; } goTo(p, inp, w.x, w.z, 1.5); return; }
      }
    // 11/18 クラウドさ（act bot 三回：二の丸の口 (1,3)・本丸の口の内 (0,−37) で、着きの輪の一歩外に五十〜百秒、走る構えのまま進まなかった。
    //   壁も味方の詰まりも無い（描かずの歩きで素通し）＝共通の退く歩きの止まる輪 4 と段の着きの輪 5〜9 の境目で足踏み）：行き先の十二歩内からも奥へ入れる
      if (Cm && Cm.s.kind === 'move' && (Cm.arr || Math.hypot(u.pos.x - Cm.at.x, u.pos.z - Cm.at.z) < 12) && !F.dpBack && Cm.at && Math.hypot(u.pos.x - Cm.at.x, u.pos.z - Cm.at.z) > 2.5 &&
          !b.army.nearestEnemy(u, 3, (o) => !o.fleeing && !o.noTarget && !b.army.wallBetween(u.pos, u.team, o.pos, false))) {
        const w = fushimiWay(b.army, u, Cm.at); inp.leftPressed = false; goTo(p, inp, w.x, w.z, 1.5);
      } }
    // 11/17 クラウド：本丸の守りの段で、手当てに下がる先が松の丸の角 (25,-33) の味方になり、本丸の外で斬られ続けて段が終わらなかった。
    //   守る持ち場から二十四歩より離れて下がる時は、持ち場（口を通る道）へ戻って味方の中で手当てする
    const C = F.dp.cur, at = C && C.at;
    // 敵を退けても持ち場の壁際に残ると、段は到着を待つ一方、
    // 共通の頭は残兵を追い続ける。近くに敵がいなければ口から持ち場へ戻る。
    if (C && at && (C.s.kind === 'fight' || C.s.kind === 'hold') && !C.k01InPlace &&
        b.t - C.t0 > 20 && !b.army.nearestEnemy(u, 5, (o) => !o.fleeing && !o.noTarget && !b.army.wallBetween(u.pos, u.team, o.pos, false))) {
      const w = fushimiWay(b.army, u, at);
      inp.leftPressed = false; goTo(p, inp, w.x, w.z, 1); return;
    }
    // 11/18 クラウドさ（act bot 727秒：⑩で本丸の口の外 (−6,−31)・旗から十八歩に六十秒立ち、輪の外なので寄せ手も狙わなかった）：本丸の二段は輪の二歩外から戻す
    // 11/18 クラウドさ（POSLOG：⑥「二の丸の東」の百二十秒を、西から破った小早川勢を追って持ち場 (8,−7) の三十歩西 (−10〜−24, 1〜5) で過ごし、東の甲賀衆に一度も当たらなかった）：⑥は輪の六歩外から戻す
    // 11/18 19:55 UTC クラウド持ち主：⑥も戻す輪は持ち場の輪の二歩外（南の口の外 (0,11) の十九歩半に百秒立った）
    const east = C && C.s.kind === 'hold' && (F.dp.i ?? 0) === 6;
    const late = C && C.s.kind === 'hold' && (F.dp.i ?? 0) >= 9;
    // 11/21 21:20 UTC クラウド 伏見の持ち主（act bot --mobile POSLOG 446秒：③破城隊の段の百二十秒を大手門 (0,84) の外まで追って過ごし、
    //   ④の頃に城の外 (0,116〜149) で宇喜多秀家先手の備に囲まれて倒れた）：③も門 (0,52) から三十歩より外へ出たら門の内へ戻す
    // 12/19 08:40 UTC クラウド伏見の一時間の持ち主（act bot --mobile 描かず 0818：①東の隅櫓 (16,38) の段の 149〜260秒、本人が共通の避けで大手の外 (−4〜−23,75〜85) へ下がり続け、
    //   櫓から四十m 離れたまま宇喜多秀家先手の備と新手 六十余に囲まれ倒れた。②には三十歩の戻しがあり①には無かった）：①も持ち場から三十歩より外なら門の内へ戻す（bot の手だけ・数と刃は同じ・__apx.k01r1=0 で前）
    const ram = C && C.s.kind === 'fight' && ((F.dp.i ?? 0) === 2 || ((F.dp.i ?? 0) === 1 && globalThis.__apx?.k01r1 !== 0));
    // 11/22 10:50 UTC クラウド伏見の持ち主（act bot --mobile 1034：⑩で本人が本丸の口の際 (−5,−33)・旗から十五歩に立ち、10:20 の botEvacuating（南の際は戻る）で
    //   斬り返しを止めたのに、戻す輪（十六歩）の内なので歩いても戻らず、小早川勢と宇喜多の侍大将に十秒受け続けて倒れた）：南の際に居る時は輪の真ん中へ歩いて戻す（bot の手だけ）
    const south10 = late && (F.dp.i ?? 0) === 10 && !F.dpBack && u.pos.z > -38 && Math.abs(u.pos.x) < 20;
    // 11/28 07:55 UTC クラウド 伏見の一時間の持ち主（英語の act bot --mobile POSLOG 0745：⑩で命が満ちたまま、西の丸から寄せる長束勢を追って
    //   本丸の北の裏口の外 (0,−64)・旗 (−4,−49) から十五歩＝戻す輪の内に二十秒出て、07:18 の回はそこで囲まれ倒れた）：⑨⑩で北の際（z<−58）を越えたら輪の真ん中へ歩いて戻す（bot の手だけ）
    // 11/28 12:10 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 1157：⑨で命が四割を切って退く（dpBack）間、北の際 (−9〜−1,−63) に二十四秒留まり、
    //   退く先が北の裏口 (0,−62) の方になって西の丸から寄せる長束勢に背と横から足軽二十を続けて受け 744秒に倒れた）：退く間も北の際を越えていれば輪の真ん中へ戻す（bot の手だけ・数と刃は同じ）
    const north10 = late && ((F.dp.i ?? 0) === 9 || (F.dp.i ?? 0) === 10) && u.pos.z < -58;
    if (north10 && at) { const w = fushimiWay(b.army, u, at); inp.k.delete('KeyE'); inp.leftPressed = false; goTo(p, inp, w.x, w.z, 1); return; }
    if (south10 && at) { const w = fushimiWay(b.army, u, at); inp.k.delete('KeyE'); inp.leftPressed = false; goTo(p, inp, w.x, w.z, 1); return; }
    // 11/29 00:50 UTC クラウド 伏見の一時間の持ち主（act bot パソコン POSLOG 0045 の 702秒：⑪「本丸に火を放った内応の兵を討て」で共通の退避が本人を
    //   本丸の西の際 (−19,−43)・旗 (−4,−49) から十六歩へ下げ、八十五秒そこで小早川勢に受け続けて命83→0）：⑪も旗の十歩より外なら旗の前へ戻す（bot の手だけ・数と刃は同じ）
    // 11/29 01:20 UTC 同じ（act bot パソコン POSLOG 0109：⑩で本丸の東の際 (11,−54)・旗から十五歩＝戻す輪の内に六十秒立ち、東から寄せる島津勢・長束勢の足軽に横から囲まれ六秒で命100→0）：
    //   ⑩は旗の十一歩より外なら旗の前へ戻す（bot の手だけ・数と刃は同じ）
    // 11/29 06:40 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 0613 の 756秒：⑪の六十秒を旗の北十歩 (−6,−59)＝十歩の輪の縁の内に立ち、
    //   南から来る内応の兵を待つ間に島津・宇喜多の新手に命100→0 と削られた）：⑪で北の際（z<−56）に居る時も旗の前へ戻す（bot の手だけ・数と刃は同じ）
    const fire = C && C.s.kind === 'fight' && (F.dp.i ?? 0) === 11;
    // 手当てに退く間も西の端で止まらず、城方のいる旗へ戻る。
    // 12/13 00:05 UTC クラウド伏見の一時間の持ち主（act bot --mobile 2338-2・2352 の倒れ3本とも：⑪に命五〜七割・気力一〜三割で入り、旗の東十m (6,−50〜−52) で
    //   内応の兵と寄せ集めた組に背から囲まれ十秒ほどで倒れた）：⑪で命が五割五分を切ったら、旗の五歩の内（元忠と城方の組の中）まで下がって受ける（bot の手だけ・数と刃は同じ・__apx.k01fire55=0 で前）
    const fireLow = fire && at && globalThis.__apx?.k01fire55 !== 0 && u.hp < u.maxHp * 0.55 && Math.hypot(u.pos.x - at.x, u.pos.z - at.z) > 5;
    if (fire && at && (fireLow || Math.hypot(u.pos.x - at.x, u.pos.z - at.z) > 10 || u.pos.z < -56)) { const w = fushimiWay(b.army, u, at);
      if (!b.army.nearestEnemy(u, 2.5, (o) => !o.fleeing && !o.noTarget)) { inp.k.delete('KeyE'); inp.leftPressed = false; }
      goTo(p, inp, w.x, w.z, 1); return; }
    if ((F.dpBack || late || east || ram) && at && (C.s.kind === 'hold' || C.s.kind === 'fight') && Math.hypot(u.pos.x - at.x, u.pos.z - at.z) > (ram && !F.dpBack ? ((F.dp.i ?? 0) === 2 && globalThis.__apx?.k01r2 !== 0 ? 18 : 30) : east && !F.dpBack ? (C.botRadius || 14) + 2 : late && !F.dpBack ? ((F.dp.i ?? 0) === 10 ? 11 : (C.botRadius || 14) + 2) : 24)) {
      const w = fushimiWay(b.army, u, at);
      inp.k.delete('KeyE'); goTo(p, inp, w.x, w.z, 1);
    }
    return;
  }
  inp.k.delete('KeyW');
  goTo(p, inp, 2, 72, 3);
};

// 11/18 クラウドさ：退く段（二の丸へ・本丸へ・裏口）で、共通の退避（survive）が近い味方の方＝三の丸の北へ本人を下げ、
//   act bot が「二の丸へ退け」の百二十秒を三の丸の門 (3,48) で斬り合ったまま過ごし、そのまま気力が尽きて (−23,85) の城の外で
//   次の二段（二の丸の西・東）を二百秒立っていた。着く前の退く段は、深手でない限り段の退き道（depthWithdraw・fushimiWay）に任せる
// 11/18 クラウドさ（act bot 802秒：本丸の二段⑨⑩で、気力が尽きるたび共通の退避が本人を二の丸・三の丸の北 (6,47) へ下げ、本丸へ一度も入らないまま脱出になった）：
//   本丸の二段で持ち場の二十四歩より外にいる時も、深手でない限り段の頭（持ち場へ戻る道・fushimiWay）に任せる
// 11/19 クラウド k365-cloud-09（中学生 bot：⑪の脱け出しで命三割を切ると共通の退避に替わり、本丸の西 (−21,−37) で立ち回って倒れた）：
//   ⑪は城を抜けるのが身を守る手。命が少なくても裏口への道を先にする
k01_fushimi.botEvacuating = (b) => { const D = b.flags.dp, C = D?.on && D.cur, u = b.player?.u;
  if (C && u && C.s.kind === 'move' && !C.arr && (D.i ?? 0) >= 12) return true;
  // 11/21 クラウド k365-cloud-09（act bot 654秒：⑨⑩で命が三割五分を切ると共通の退避に替わり、南の口の際 (21,−33) で寄せ手の只中に残って倒れた）：
  //   本丸の守りの段も、命が少なければなおさら石垣を背にした輪（城方の組が左右と後ろに構える所）へ戻る
  // 11/22 10:20 UTC クラウド伏見の持ち主（英語の act bot 1010：⑩で本人が本丸の内の南の石垣の際 (−9,−34)・輪の縁に二十秒立ち、口から入る寄せ手に背から受けて倒れた）：
  //   ⑩で南の際（z>−38）に居る時は、命が多くても輪の真ん中へ戻る（bot の手だけ・遊びの数と刃は同じ）
  if (C && u && C.s.kind === 'hold' && (D.i ?? 0) === 10 && !!C.at && u.pos.z > -38 && Math.abs(u.pos.x) < 20) return true;
  // 11/22 15:05 UTC クラウド伏見の持ち主（K516・K582 英語の act bot --mobile 1457：456秒 ⑥二の丸の東の段で命が三割五分を切ると共通の退避に替わり、
  //   二の丸の南の口の外 (−3,7)→(−7,19)＝寄せ手の側へ下がって、宇喜多の備と小早川勢に囲まれ倒れた）：⑥も⑨⑩と同じく、命が少なければ持ち場の輪（味方の中）へ戻る
  // 11/28 07:50 UTC クラウド 伏見の一時間の持ち主（英語の act bot --mobile 07:18 の 524秒：⑤二の丸の西で命が少なくなっても共通の退避で輪の外へ下がり、足軽に囲まれ倒れた）：⑤も同じく輪へ戻る
  // 12/19 18:30 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 1707：⑥で共通の避けが持ち場 (8,−7) から十二m 東 (20,3) へ流し、気力 67→7 のまま囲まれ倒れた）：
  //   ⑥で気力が三割五分を割り、持ち場から十m を越えたら、避けを止め段の頭で持ち場へ戻す（bot の手だけ・数と刃は同じ・__apx.k01sta6=0 で前）
  if (C && u && C.s.kind === 'hold' && D.i === 6 && !!C.at && globalThis.__apx?.k01sta6 !== 0 && b.player.sta < b.player.maxSta * 0.35 && Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) > 10) return true;
  if (C && u && C.s.kind === 'hold' && ((D.i ?? 0) >= 9 || D.i === 6 || D.i === 5) && !!C.at && Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) > (C.botRadius || 14) * 0.5) return u.hp <= u.maxHp * 0.35 || Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) > (C.botRadius || 14) + 2;
  // 11/29 00:50 UTC クラウド 伏見の一時間の持ち主（act bot パソコン 702秒：⑪で共通の退避が本丸の西の際 (−19,−43) へ下げたまま倒れた）：⑪も旗の十歩より外なら段の頭で旗の前へ戻る
  if (C && u && C.s.kind === 'fight' && (D.i ?? 0) === 11 && !!C.at && (Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) > (globalThis.__apx?.k01fire55 !== 0 && u.hp < u.maxHp * 0.55 ? 5 : 10) || u.pos.z < -56)) return true;
  // 11/29 05:10 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 0448：619秒 ⑩の始めに本丸の北の際 (−2〜−10,−60) で三組に囲まれ、命が減っても斬り合ったまま六秒で倒れた。
  //   達成の回は同じ所で共通の退避に替わり (−15,−57) へ抜けて無傷）：⑩で北の際（z<−58）に居て命が一割でも減ったら共通の退避に任せる（bot の手だけ・数と刃は同じ）
  if (C && u && C.s.kind === 'hold' && (D.i ?? 0) === 10 && !!C.at && u.pos.z < -58 && u.hp < u.maxHp * 0.9) return true;
  if (!C || !u || u.hp <= u.maxHp * 0.35) return false;
  if (C.s.kind === 'move' && !C.arr) return true;
  // 12/19 08:40 UTC 同じ（上の①の倒れ）：①②で持ち場から三十歩より外に居る間は、共通の避けに任せず段の頭で門の内へ戻る（命三割五分までは。__apx.k01r1=0 で前）
  if (C.s.kind === 'fight' && (D.i === 1 || D.i === 2) && !!C.at && globalThis.__apx?.k01r1 !== 0 && Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) > 30) return true;
  // 12/19 08:55 UTC 同じ（act bot --mobile 0845-2 の 301〜342秒：②で共通の避けが本人を三の丸の西の塀際 (−21,54)・門から二十一歩へ下げ、速さ0のまま破城隊の足軽に命92→0）：
  //   ②は門から十八歩より外なら段の頭で門の前へ戻す（命三割五分まで・bot の手だけ・__apx.k01r2=0 で前）
  if (C.s.kind === 'fight' && D.i === 2 && !!C.at && globalThis.__apx?.k01r2 !== 0 && Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) > 18) return true;
  // 11/18 クラウドさ（POSLOG：⑨で本人が本丸の口の外 (−3,−32)〜(−6,−24)・旗から十五〜二十三歩に百秒、⑩で本丸の西の脇の通り (−21,−35〜−41) に五十秒、
  //   共通の退避で下がったまま立った。二十四歩の内なので段の頭が戻せなかった）：本丸の二段は、段の頭が戻す輪（持ち場の輪の二歩外）とそろえる
  // 11/18 19:55 UTC クラウド持ち主（act bot POSLOG 803秒：⑥の百秒を二の丸の南の口の外 (0,11)・持ち場から十九歩半に立ち、石垣の内の寄せ手三十余と一度も組まなかった）：戻す輪を持ち場の輪の二歩外に（本丸の二段と同じ）
  if (C.s.kind === 'hold' && (D.i ?? 0) === 6 && !!C.at && Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) > (C.botRadius || 14) + 2) return true;
  return C.s.kind === 'hold' && (D.i ?? 0) >= 9 && !!C.at && Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) > (C.botRadius || 14) + 2; };

// 11/22 15:45 UTC クラウド伏見の持ち主（K516・K582 英語の act bot --mobile POSLOG 1536：⑥で鉄砲を避ける横歩き（庇）を十五秒ごとに繰り返すうち、
//   持ち場 (8,−7) から東の外 (27,−21)・二十四歩へ流れ、長束勢の足軽に一太刀二十五〜三十三を四つ受けて倒れた）：
//   守る段（hold）では、避け足が持ち場の輪の外へ出て、しかも旗から遠ざかる向きの時は避けずに構える（bot の手だけ・遊びの数と刃は同じ）
k01_fushimi.botCoverBlocked = (b, from, to) => { const D = b.flags.dp, C = D?.on && D.cur;
  if (!C || C.s.kind !== 'hold' || !C.at) return false;
  const r = C.botRadius || 14, d0 = Math.hypot(from.x - C.at.x, from.z - C.at.z), d1 = Math.hypot(to.x - C.at.x, to.z - C.at.z);
  return d1 > r * 0.7 && d1 > d0; };
// 11/28 07:40 UTC クラウド 伏見の一時間の持ち主（K516・K582 英語の act bot --mobile 07:18：⑩で退きの避けの足が本丸の北の口の外 (0,−64) へ出て、
//   石垣の外の寄せ手に囲まれ倒れた）：守る段（hold）では、退きと避けの一歩が持ち場の輪の二歩外へ出て旗から遠ざかる時と、
//   ⑨⑩で本丸の北の際（z<−58）を越える時は、その一歩を選ばない（bot の手だけ・遊びの数と刃は同じ）
k01_fushimi.botRetreatStepAllowed = (b, q) => { const D = b.flags.dp, C = D?.on && D.cur, u = b.player?.u;
  if (!C || !u || !C.at || !q) return true;
  const i = D.i ?? 0;
  // 内応の兵を討つ段でも、旗の西や台所の出口へ退き続けない。
  // 既に輪の外なら旗へ戻る一歩は残し、輪の内では五歩までに収める。
  if (i === 11 && C.s.kind === 'fight') {
    if (q.z < -56 && q.z < u.pos.z) return false;
    const d0 = Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z);
    return Math.hypot(q.x - C.at.x, q.z - C.at.z) <= Math.max(5, d0);
  }
  if (C.s.kind !== 'hold') return true;
  if ((i === 9 || i === 10) && q.z < -58 && q.z < u.pos.z) return false;
  const r = (C.botRadius || 14) + 2, d0 = Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z), d1 = Math.hypot(q.x - C.at.x, q.z - C.at.z);
  return !(d1 > r && d1 > d0); };
// 12/13 01:10 UTC クラウド伏見の一時間の持ち主（act bot --mobile 0058：⑩の 444〜484秒、命九割五分〜満ちたまま共通の避けの駆け足で気力49→3、
//   ⑪に気力1〜17で入って旗の西 (−14,−47) へ退き、内応の兵に囲まれ命100→0）：本丸の守りの二段（⑨⑩）で命が六割より多く気力が五割を切った間は、避けを歩きにして気力を残す（bot の手だけ・__apx.k01walk=0 で前）
k01_fushimi.botWalkRetreat = (b) => { const D = b.flags.dp, C = D?.on && D.cur, u = b.player?.u;
  //   同じ日 01:10 の試し（act bot --mobile 0104 の3本）：⑪でも歩きにすると、内応の兵の囲みから歩いて抜ける間に命100→49 と削られた。⑨⑩の守りで気力が五割を切った時だけにする
  if (globalThis.__apx?.k01walk === 0 || !C || !u || u.hp <= u.maxHp * 0.6 || b.player.sta >= b.player.maxSta * 0.5) return false;
  // 12/19 18:35 UTC クラウド 伏見の一時間の持ち主（act bot --mobile 1822：⑥の 388〜403秒、命満ちたまま共通の避けの駆け足で気力 82→30→13、二の丸の南の口 (−2,3) で十七に囲まれ命91→0）：
  //   同じ 1827 の3本：⑤二の丸の西でも命百のまま避けの駆け足で気力 68→2〜10 に落ち、囲まれ倒れた。⑤⑥の守りでも、命が六割より多く気力が五割を切った間は避けを歩きに（bot の手だけ・__apx.k01walk6=0 で前）
  const i = D.i ?? 0; return (i === 9 || i === 10 || ((i === 5 || i === 6) && globalThis.__apx?.k01walk6 !== 0)) && C.s.kind === 'hold'; };
const dpAt = (k) => (rt) => (rt.flags.dp?.i ?? -1) >= k || (rt.flags.dp && !rt.flags.dp.on && rt.flags.begun);
// 11/18 クラウド（持ち主・⑥ 874×402 の写真）：右上の目標が二行に折れ（「二の丸の西で／家忠殿と押し返す」）、札が縦に伸びて地図を左へ押し出した。
//   目標は一行（CLAUDE.md 2章）。どの曲輪かはピンと地図で分かるので、札は九字までに縮める。段の数・順・判定は変えない
STAGES.k01_fushimi = [['大手の曲輪を守る'], ['東の隅櫓を救う', dpAt(1)], ['破城隊を止める', dpAt(2)], ['二の丸へ退く', dpAt(3)], ['西の口を押し返す', dpAt(5)], ['東の口を食い止める', dpAt(6)], ['本丸へ退く', dpAt(7)], ['本丸で持ちこたえる', dpAt(9)], ['本丸の内応の兵を討つ', dpAt(11)], ['裏口から城を抜ける', dpAt(12)]];

// 目標の札に別の刻限を重ねず、実際の段の達成だけで判定する。
// 守る段と日付の切り替えでは人数を出さない。字から相手を探す
// 共通の補完に任せると、寄せの途中の人数や次の段の兵を数えてしまう。
// 12/25 07:50 UTC クラウド 伏見の一時間の持ち主（K1497 kaito 12/25「走っただけでミッションクリアされる…10こミッションがあるなら10チェックしかいらない」）：
//   右上の十行のうち「二の丸へ退く」「本丸へ退く」「裏口から城を抜ける」は口へ歩いて着くだけで ✓ が出ていた（退く段は着いて十五秒の殿で終わる）。
//   この三行を表から外し、守る・討つ七つの任務に七つの ✓ だけにする（段の進み・兵の数と刃は同じ。退く・抜ける間はピンと台詞で案内・?k1225k01=0 で前）
const K1225K01_OFF = typeof location !== 'undefined' && /[?&]k1225k01=0(&|$)/.test(location.search);
const K01_WALK_ROWS = [3, 6, 9];
k01_fushimi.goals5 = () => STAGES.k01_fushimi.map((s, k) => ({ kind: 'stage', k, text: s[0],
  count: (rt) => { const now = stageNow(rt); return !rt.over && now?.i === k && rt.flags.dp?.on && rt.flags.dp.cur?.s.kind === 'fight' ? now.count : null; },
  check: (rt) => (rt.over && rt.tracker?.main === true) || (stageNow(rt)?.i ?? 0) > k })).filter((g) => K1225K01_OFF || !K01_WALK_ROWS.includes(g.k));
// 12/26 07:50 UTC クラウド 伏見の一時間の持ち主（K1497 kaito 12/25「達成しやすく、チェックマークが頻繁に現れると簡単すぎてプレイヤーに離脱される」）：
//   右上の行が七つ・〔済〕の札が十（大手 64秒→隅櫓→破城隊→二の丸へ退け→西→東→本丸へ退け→本丸→元忠殿の旗→内応）と、一段ごとに印が出ていた。
//   三の丸（大手・東の隅櫓・破城隊）・二の丸（退く・西・東）・本丸（退く・持ちこたえる・元忠殿の旗・内応の兵）の三つの任務にまとめ、
//   印は曲輪を一つ守り抜くごとに一つ（右上の行は三つ・札の〔済〕は三つ＋裏口）。段の判定・ピン・兵の数と刃・刻は同じ（札の字と行だけ）。?k1226k01g=0 で前
const K1226K01G_OFF = typeof location !== 'undefined' && /[?&]k1226k01g=0(&|$)/.test(location.search);
const K01_ROW_GROUPS = [['大手と三の丸で寄せ手を止める', 0, 2], ['二の丸で寄せ手を食い止める', 3, 5], ['本丸で最後まで持ちこたえる', 6, 8]];
if (!K1225K01_OFF && !K1226K01G_OFF) {
  k01_fushimi.goals5 = () => K01_ROW_GROUPS.map(([text, a, b]) => ({ kind: 'stage', k: b, text,
    count: (rt) => { const now = stageNow(rt); return !rt.over && now && now.i >= a && now.i <= b && rt.flags.dp?.on && rt.flags.dp.cur?.s.kind === 'fight' ? now.count : null; },
    check: (rt) => (rt.over && rt.tracker?.main === true) || (stageNow(rt)?.i ?? 0) > b }));
  k01_fushimi.missionGroups = [
    [/大手の曲輪|東の隅櫓|破城隊/, '大手と三の丸で寄せ手を止めよ'],
    [/二の丸/, '二の丸で寄せ手を食い止めよ'],
    [/本丸へ退け|本丸で最後|元忠殿|内応の兵/, '本丸で最後まで持ちこたえよ'],
    [/裏口/, '本丸の裏口から城を抜けよ'],
  ];
  k01_fushimi.monoKeepOpen = ['mono0', 'mono1', 'mono2'];
}

export { k01_fushimi };
export default k01_fushimi;
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名
addMeisho(k01_fushimi, [['本丸', HON], ['二の丸', NI], ['三の丸', SAN], ['松の丸', MATSU], ['大手', OTE]]);
// 12/23 23:40 UTC クラウド 伏見の一時間の持ち主（K804）：裏口の外の逆寄せが済んだら、落城の締め（win）へ戻す。共通の finish は呼ばせない
k01_fushimi.k780Resume = (rt) => { const F = rt.flags; if (!F.k01AwaitWave) return false; F.k01AwaitWave = false; (rt.def.win || k01_fushimi.win).call(rt.def.win ? rt.def : k01_fushimi, rt); return true; };
