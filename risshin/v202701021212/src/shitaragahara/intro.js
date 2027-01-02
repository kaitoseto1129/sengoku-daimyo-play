// ======================================================================
// 設楽原の決戦　導入の段（0〜3分）「柵の見回りと、物見の誘い出し」（docs/oda15_plan_1108.md 17）
//   ① 柵の内を歩いて鉄砲組の持ち場へ。着くと前田利家が玉込めを見せ、川向こうの武田の備の名が明かされる。
//   ② 一の柵の虎口を出て、連吾川の手前で武田の物見と槍を合わせる（信長公記：足軽が柵の外へ出て誘った）。
//   ③ 「退け」で柵の内へ駆け戻る。追って来た物見を、柵の鉄砲が一斉に撃ち倒す（柵と鉄砲の守りを最初に見せる）。
//   その後で夜明けの知らせ（鳶ヶ巣山）と真田の寄せ（本体の nfTick の step 0）へ渡す。
// 物見の兵は十人だけ（本物の兵の上限を守る）。字は台詞と任務の一行だけ。行き先は金の▼一つ。
// ======================================================================
import { enemyGroup } from './side.js';
import { sfx } from '../audio.js';
import { revealName } from '../battle_intel.js';

const near = (p, q, r) => Math.hypot(p.x - q.x, p.z - q.z) < r;

// ctx：{ SB, MOUTHS, nfGuns, black, ready }（本体の定数と道具）
export function start(rt, ctx) {
  const F = rt.flags, gz = ctx.SB.gates[0] + 4.5;
  const I = F.shIntro = {
    s: 0, at: rt.t, ctx,
    POST: { x: ctx.SB.x0 - 2 * ctx.SB.gap - 8, z: gz + 10 },     // 鉄砲組の後ろ（柵の内の道）
    OUT: { x: ctx.SB.x0 + 16, z: gz },                           // 一の柵の外、連吾川の手前
    BACK: { x: ctx.SB.x0 - ctx.SB.gap - 3, z: gz },              // 柵の内の持ち場
    MOUTH: { x: ctx.SB.x0 - ctx.SB.gap / 2, z: ctx.SB.gates[0] + 1 },   // 一の柵の口の内（一と二の柵の間）＝物見を受ける所（12/26 K1226MP）
    // 12/26 13:45 UTC クラウド 設楽原の一時間の持ち主（13:10 の行の残り「口の内でも本人の討0」）：POSLOG 1334＝物見五人が本人を狙って一の柵の線 (13〜14,−277〜−279) まで来たが、
    //   一の柵の口は K693 の木戸で閉じていて（真田の押し入りまで開かない）物見は入れず、本人は口の内 (9,−277) で四〜五m 離れて立ったまま＝槍が届かない。
    //   受ける所を木戸の真後ろ（一の柵の一・六m 内・木戸の真ん中の z）へ寄せ、馬防柵越しに槍で突き合わせる（槍の突きは柵の隙を通る・wallBetween の spear）。?k1226kd=0 で前
    ...(!(typeof location !== 'undefined' && /[?&]k1226kd=0(&|$)/.test(location.search)) ? { MOUTH: { x: ctx.SB.x0 - 1.6, z: ctx.SB.gates[0] - 3 } } : {}),
  };
  // 鉄砲組と槍組のすぐ後ろから始める。遠い空き地へ本人だけを離さない。
  const P = rt.player.u;
  P.pos.x = I.POST.x - 8; P.pos.z = I.POST.z + 4;
  P.pos.y = rt.world.heightAt(P.pos.x, P.pos.z);
  for (const q of rt.squadGroups || []) {
    for (const u of q.units) { u.pos.x = P.pos.x - 3 + Math.random() * 2; u.pos.z = P.pos.z + 3 + Math.random() * 4; u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z); }
    q.order = 'follow';
  }
  rt.after(1.5, () => { if (!F.ending && !rt.over && I.s === 0) rt.say('侍大将', '夜が明けた。鉄砲組の持ち場を見て回れ', 3.4); });
  // 11/17 iMac n-nagashino K354（本：センゴク天正記3巻 第26・29話「前夜」「柵を結う木槌の音」「川向こうの篝火」）：
  //   見回りの間を夜明け前の陣にする（空・篝火二つ・杭を打つ木槌の音・物見の声）。新しい段は足さず、今の見回りの段の中で見せる
  // 12/08 kaito 12/04「夜から始まり空が暗い→史実どおり明け方（卯の刻・日の出の後の明るさ）から」：夜の色を挟まず朝の光で始める（?shnight=1 で前）
  const NIGHT0 = typeof location !== 'undefined' && /[?&]shnight=1/.test(location.search);
  try { if (NIGHT0) { rt.world.setTime('night', true); rt.after(8, () => { try { rt.world.setTime('morning'); } catch (e) { /* なし */ } }); } else rt.world.setTime('morning', true); } catch (e) { /* 光が替えられなくても進む */ }
  I.fires = [];
  if (NIGHT0) for (const [dx, dz] of [[-4, -6], [3, 14]]) {
    const x = I.POST.x + dx, z = I.POST.z + dz;
    try { I.fires.push(rt.world.addFire(x, z, { size: 1.1, h: .2, smoke: true, lightRadius: 12, lightColor: 0xff8a3a, lightStrength: 1.4, lightDecay: 0 })); } catch (e) { /* 火が無くても進む */ }
  }
  for (let i = 0; i < 6; i++) rt.after(2.5 + i * 1.3 + (i > 2 ? 2 : 0), () => { if (!F.ending && !rt.over && I.s < 3) { try { sfx('knock', 0.5); } catch (e) { /* なし */ } } });
  rt.after(6, () => { if (!F.ending && !rt.over && I.s < 3) rt.say('足軽', '柵の縄をもう一度締め直せ。武田が来るぞ', 3); });
  rt.after(11, () => { if (!F.ending && !rt.over && I.s < 3) rt.say('物見', '川向こうの高台に、武田の旗が並んでおります', 3.2); });
  // K494（名場面・12/04 クラウドし）：長篠城の使い・鳥居強右衛門（三河物語ほかの伝え）。新しい段は足さず、見回りの声の一つにする
  rt.after(16, () => { if (!F.ending && !rt.over && I.s < 3) rt.say('足軽', '鳥居強右衛門は長篠城へ「後詰は来る」と叫び、磔にされたそうな', 3.8); });
  return I;
}

// 12/11 クラウド（kaito_play_1211 の19「任務と中身の不一致」）：見回りの段（s 0＝鉄砲組の持ち場へ歩く。物見はまだ出ていない）の間も右上の札が
//   「柵の内で武田の物見を撃ち退ける」で、印は持ち場を指していた（手放しの描かずの記録：三百秒この札のまま・近い敵は百七十m 先）。歩く間は行いの字を出す。?k1211sh=0 で前
const K1211 = !(typeof location !== 'undefined' && /[?&]k1211sh=0(&|$)/.test(location.search));
// 12/11 JPjoy（kaito「長篠、敵がいなかった」）：持ち場へ歩くまで物見も本隊も出ず、近い敵が百七十m 先のまま何分も続いた。
//   歩かなくても十五秒で持ち場に着いた扱い、さらに七秒で物見が寄せる（敵が必ず目の前へ来る）。?k1211nt=0 で前
const K1226KO = !(typeof location !== 'undefined' && /[?&]k1226ko=0(&|$)/.test(location.search));
const K1226MP = !(typeof location !== 'undefined' && /[?&]k1226mp=0(&|$)/.test(location.search));
const K1226S3 = !(typeof location !== 'undefined' && /[?&]k1226s3=0(&|$)/.test(location.search));
const K1891MM = !(typeof location !== 'undefined' && /[?&]k1891mm=0(&|$)/.test(location.search));
const K1211NT = !(typeof location !== 'undefined' && /[?&]k1211nt=0(&|$)/.test(location.search));
export function heading(rt) { const I = rt.flags.shIntro; return K1211 && I && I.s === 0 ? '柵の内を歩き、鉄砲組の持ち場へ行け' : null; }
export function active(rt) { const I = rt.flags.shIntro; return !!I && I.s < 9; }

export function pin(rt) {
  const I = rt.flags.shIntro;
  if (!I || I.s >= 9) return null;
  if (I.s === 0) return I.POST;
  // 12/26 13:00 UTC クラウド 設楽原の一時間の持ち主（12/26 12:25 の行の残り「物見の段の本人の討0」）：口をくぐる物見は一の柵の口 (13,-283) で
  //   味方の槍と当たって止まり、二と三の柵の間の持ち場 (4,-275.5) の本人まで来なかった。物見が湧いた後（段 2〜4）は▼を一の柵の口の内（一と二の柵の間）へ寄せ、
  //   本人が口で受けて槍を合わせる（柵の内のまま・柵の外へは出ない）。柵越しの▼は二の柵の口を回る点（ctx.hop）。?k1226mp=0 で前
  //   試し 1246：三の柵の奥 (-3,-260) から口を回る点が三の柵の上に出て七十秒立った＝二の柵の西の内（持ち場の六m 外）に居る間は、今まで通り持ち場を指す
  if (K1226MP && I.s >= 2 && I.s <= 4 && rt.player.u.pos.x < I.ctx.SB.x0 - I.ctx.SB.gap && !near(rt.player.u.pos, I.BACK, 6)) return I.BACK;
  if (K1226MP && I.s >= 2 && I.s <= 4) { const p = rt.player.u.pos; return (I.ctx.hop && I.ctx.hop(p, I.MOUTH, I.mpOut || (I.mpOut = { x: 0, z: 0 }))) || I.MOUTH; }
  // 11/17 K356（kaito「柵の外で出ておかしい」）：物見は柵の外へ誘いに出ず、柵の内の持ち場で寄せて来るのを待つ
  if (I.s === 1 || I.s === 2) return I.BACK;
  // 帰陣後の斉射を見届ける間も、柵外へ誘い直さず内側の持ち場を指す。
  if (I.s === 3 || I.s === 4) return I.BACK;
  return null;
}

// 12/12 F24：導入の段で▼を隠す近さ＝その段が「着いた」と数える輪（①持ち場 7m・②〜 柵の内の持ち場 12m で柵の内）。
//   前は 4m 固定で、着いて待っている間（敵が寄せるのを待つ段）も柵越しの▼が 4.9m 先に出たままだった（▼へ真っ直ぐ歩く人の真似が柵に 75 秒押し付け）。
//   着いていない間は null（今まで通りの近さ）
export function pinHide(rt) {
  const I = rt.flags.shIntro;
  if (!I || I.s >= 9) return null;
  const p = rt.player.u.pos;
  if (I.s === 0) return near(p, I.POST, 7) ? 7 : null;
  if (K1226MP && I.s >= 2 && I.s <= 4) return near(p, I.MOUTH, 3.5) && p.x < I.ctx.SB.x0 - 1 ? 3.5 : null;
  if (I.s <= 4) return near(p, I.BACK, 12) && p.x < I.ctx.SB.x0 - 2 ? 12 : null;
  return null;
}

// true の間は本体の step 0 を止める
export function tick(rt, dt) {
  const F = rt.flags, I = F.shIntro;
  if (!I || I.s >= 9) return false;
  const P = rt.player.u, p = P.pos, T = rt.t - I.at, c = I.ctx;
  // ① 鉄砲組の持ち場へ
  if (I.s === 0) {
    if (near(p, I.POST, 7) || (K1211NT && T > 15)) {
      I.s = 1; I.at = rt.t;
      rt.say('前田利家', '玉は込めてある。柵の内から、引き付けて放つ', 3.4);
      try { sfx('taiko', 0.5); } catch (e) { /* 音が無くても進む */ }
      for (const n of ['真田信綱', '真田昌輝', '内藤昌豊', '土屋昌次', '原昌胤', '山県昌景', '馬場信春', '武田勝頼']) { try { revealName(rt, n); } catch (e) { /* 名の無い将は飛ばす */ } }
      rt.after(3.6, () => { if (!F.ending && !rt.over && I.s === 1) rt.say('前田利家', '武田の物見じゃ。柵を出ず、引き付けよ', 4); });
    }
    return true;
  }
  // ② 柵の外、連吾川の手前へ。着くと武田の物見が段丘から下りて来る
  if (I.s === 1) {
    if (T < 7) return true;
    if ((near(p, I.BACK, 12) && p.x < c.SB.x0 - 2) || (K1211NT && T > 7)) {
      I.s = 2; I.at = rt.t;
      I.g = c.black(() => enemyGroup(rt, { faction: 'takeda', name: '武田の物見', fixed: true, noGuard: true, ...(K1226KO ? { capKeep: 10 } : {}), anchor: { x: I.OUT.x + 40, z: I.OUT.z - 6 }, facing: -Math.PI / 2, fleeDir: { x: 1, z: 0 }, aggro: 22, width: 8, morale: 90, speed: 3.4 },
        [{ type: 'samurai', n: 1, o: { flag: 'takeda' } }, { type: 'ashigaru', n: 9, o: { flag: 'takeda' } }]));
      I.g.order = 'attack'; I.g.seekRange = 50; I.g.aggro = 30; I.g.focus = P;
      // 12/31 K1891：寄せる途中の物見八人のうち五人を、遠い兵を眠らせる所（real_focus.js sleepFarFor）が 150m 先で外し、残り三人は侍が倒れると逃げた。桶狭間の前衛と同じ印で残す。
      //   また歩き（3.4）では柵まで七十五秒かかり、本人が柵の前で立って待った。川筋（柵の三十m 先）までは駆け足で寄せる。?k1891mm=0 で前
      if (K1891MM) { I.g.noSleepFar = true; I.g.speed = 5; }
      I.g.noMemCut = true;   // 12/26 13:55 UTC クラウド 設楽原の一時間の持ち主：携帯の数の見張り（tedoMemCap）が寄せる途中の物見五人を本人の四十二m で一度に外していた（映る兵が消える・tedorigawa/yasumi.js）
      I.n0 = c.ready(I.g);
      try { sfx('toki', 0.6); } catch (e) { /* なし */ }
      rt.say('組頭', '物見が柵へ来るぞ！　まだ撃つな！', 3.2);
    }
    return true;
  }
  // 物見と槍を合わせる。遠くで待っただけの三十五秒を交戦に数えない。
  if (I.s === 2) {
    const down = I.n0 - c.ready(I.g);
    for (const u of I.g.units) {
      const target = u.atk?.target || u.swing?.target || u.target;
      if (u.alive && !u.fleeing && !u.gone && !u.woundOut && !u.rearWound && !u.noTarget &&
          target?.alive && target.team !== u.team && !target.gone && !target.fleeing &&
          !target.woundOut && !target.rearWound && !target.noTarget && target.pos &&
          near(u.pos, target.pos, 8) && !rt.army.wallBetween(u.pos, -1, target.pos)) {
        I.fight = (I.fight || 0) + dt;
        break;
      }
    }
    // 11/17 K356：物見が柵の三十m 内へ来たか、柵越しに槍を合わせたか、寄せ始めて二十五秒で、柵の鉄砲が放つ（本人は柵の外へ出ない）
    const close = I.g.units.some((u) => u.alive && !u.fleeing && u.pos.x < c.SB.x0 + 30);
    // 12/26 11:50 UTC クラウド 設楽原の一時間の持ち主（12/26 11:00 の行・POSLOG 1049）：物見は一の柵の外 x14 で止まり、本人は二と三の柵の間の持ち場で
    //   柵を二つ挟んで十一m の睨み合い（柵越しの刃は wallBetween で当たらない）＝本人が一人も討てず、段は九十秒の行き止まり避けまで延びた。
    //   また物見は十人のはずが、本物の兵の上限（REALCAP 150）で名の無い兵が削られ二人しか湧かなかった＝湧く時に capKeep:10 で十人を出す（十人は導入の頭の決まりのまま）。
    //   柵へ寄った物見は大宮前の口（一→二の柵の口を順に）をくぐって持ち場へ斬り込む（虎口へ探りを入れる物見）。?k1226ko=0 で前
    if (K1891MM && close && I.g.speed === 5) I.g.speed = 3.4;
    // 12/31 K1891：道（path）に替えると縦列の頭が湧いた所へ戻り、柵の手前 67m から 110m まで引き返して二十五秒延びた。口は K693 の木戸で閉じていて道は通れないので、
    //   寄せ（attack）のまま柵へ来させ、柵の三十m 内へ入った時に声だけ出す
    if (K1891MM && !I.ko && close) { I.ko = true; I.koAt = rt.t; rt.say('組頭', '物見が虎口へ取り付いたぞ！　槍で突き伏せよ！', 3.2); }
    if (!K1891MM && K1226KO && !I.ko && c.inPath && (close || T > 14) && I.g.units.some((u) => u.alive && !u.fleeing)) {
      I.ko = true; I.koAt = rt.t;
      const ctr = I.g.center(), q = I.g;
      q.path = c.inPath(Math.max(ctr.x, c.SB.x0 + 3), I.BACK); q.pathIdx = 0; q.order = 'path'; q.formation = 'column'; q.colW = 2; q.roadColumn = true; q.dest = null;
      q.onArrive = (g) => { g.order = 'attack'; g.focus = rt.player.u; g.formation = 'loose'; g.seekRange = 30; g.aggro = 30; };
      rt.say('組頭', '物見が虎口へ入ったぞ！　槍で突き伏せよ！', 3.2);
    }
    //   道筋の先頭が口を抜けた後（道の終わり・十二秒）は寄せ（attack）に替え、兵ごとの口の回り（b_shitaragahara の shHop）で本人へ寄せる（試し 1204・1205：道のまま口の脇 (13,-284) で止まった）
    if (I.ko && I.g.order === 'path' && (I.g.pathIdx >= (I.g.path?.length || 0) || rt.t - I.koAt > 12 || I.g.units.some((u) => u.alive && !u.fleeing && near(u.pos, P.pos, 6) && !rt.army.wallBetween(u.pos, -1, P.pos)))) { I.g.order = 'attack'; I.g.focus = P; I.g.onArrive = null; }
    // 12/25 19:25 UTC クラウド 設楽原の一時間の持ち主（K1497・kaito 12/06「何もしなくても段が進むのは不可」）：前は本人が一太刀も合わせなくても、
    //   物見が柵の三十m に来るか二十五秒待つだけで段が済み ✓ が付いた。本人がこの段で一人討つまでは進めない（物見が皆倒れた・退いた時と、九十秒の行き止まり避けは別）。?k1225sc=0 で前
    if (I.k0 == null) I.k0 = rt.stats?.kills || 0;
    const k1225sc = !(typeof location !== 'undefined' && /[?&]k1225sc=0\b/.test(location.search));
    const mine = (rt.stats?.kills || 0) - I.k0 >= 1, nowN = c.ready(I.g); if (nowN > 0) I.seenN = true; const gone = I.seenN && nowN <= 0;   // 物見は少しずつ湧く（spawnJobs）。湧く前の 0 を『尽きた』と取らない
    // 12/26 クラウド 設楽原の一時間の持ち主（台帳 12/25 19:55 の残り「始めの段は三本とも本人の討0＝物見が柵の鉄砲で尽きる」・K1497）：
    //   「まだ撃つな！」の間（本人が一人討つまで）は、兵の鉄砲が物見を撃たない（本人の鉄砲と槍・刀は通る）。討った後と段③の「放てっ！」で外す。?k1226mo=0 で前
    const k1226mo = k1225sc && !(typeof location !== 'undefined' && /[?&]k1226mo=0\b/.test(location.search));
    if (k1226mo) for (const u of I.g.units) u.gunSpare = !mine && u.alive;
    if (k1225sc ? (mine && (down >= 4 || I.fight > 20 || close || T > 25)) || gone || T > 90 : (down >= 4 || I.fight > 20 || close || T > 25)) {
      I.s = 3; I.at = rt.t;
      for (const u of I.g.units) u.gunSpare = false;
      I.g.seekRange = 70; I.g.aggro = 40; I.g.order = 'attack';
    }
    return true;
  }
  // ③ 柵の内へ駆け戻る。追って来た物見を柵の鉄砲が撃つ
  if (I.s === 3) {
    // 12/26 17:25 UTC クラウド 設楽原の一時間の持ち主：kd で受ける所を一の柵の一・六m 内（x12.4）へ寄せたので、本人がそこに立つと x12 で『柵の内（x0−2＝12 より内）』に入らず、
    //   段③で永久に止まった（act bot --mobile 描かず 1708・1719 の二本とも 1300秒まで物見の段のまま・本人 (12,−281)）。受ける所に立っていれば柵の内と数え、四秒で必ず進める。?k1226s3=0 で前
    if (p.x < c.SB.x0 - 2 || (K1226S3 && (p.x < c.SB.x0 - 0.8 || T > 4))) {   // 11/17 K356：本人は初めから柵の内（駆け戻りは無い）
      I.s = 4; I.at = rt.t;
      c.nfGuns(rt, c.MOUTHS[0].z);
      I.gunsReady = c.guns().some((q) => !q.routed && q.units.some((u) =>
        u.type === 'gun' && !u.sidearm && u.gunAmmo !== 0 && u.alive && !u.fleeing && !u.gone && !u.woundOut && !u.rearWound && !u.noTarget &&
        Math.hypot(u.pos.x - I.BACK.x, u.pos.z - I.BACK.z) < 80));
      if (I.gunsReady) rt.say('野々村正成', '放てっ！', 1.8);
      // 下知だけを出し、射手の生死・装填・射線と命中は通常の鉄砲に任せる。
      // 本人が戻っただけで物見を直接倒すと、鉄砲組が全滅していても討死を作ってしまう。
    }
    return true;
  }
  // 残った物見は逃げ帰る。柵と鉄砲の守りを見届け、夜明けへ
  if (I.s === 4) {
    if (T > 2.5 && !I.fled) {
      I.fled = true;
      const q = I.g; q.noRout = false; q.morale = 0; q.routed = true; q.order = 'retreat'; q.dest = { x: 400, z: q.center().z }; q.fleeDir = { x: 1, z: 0 };
      for (const u of q.units) if (u.alive) u.fleeing = true;
      rt.say('前田利家', I.gunsReady ? '見たか。柵と鉄砲で寄せ手を受けるのじゃ' : '物見は退いた。深追いするな。柵の守りを固めよ', 3.4);
      rt.award((t) => { t.side.push('寄せた武田の物見を柵の内から撃ち退けた'); }, '物見を撃ち退けた', I.BACK);
    }
    if (T > 4.5) {   // K691（kaito 11/26「物見を撃ってから待ちが長い」）：8→4.5
      I.s = 9;
      for (const q of c.guns()) { q.fire = false; q.holdFire = true; }
      return false;
    }
    return true;
  }
  return false;
}
