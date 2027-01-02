// 旧越前の入口も、実寸の木ノ芽峠の定義を使う。
// 縮めた二砦・敵だけ弱い傷・時刻による救済・本陣への斬り込みは重ねない。
import { SHIME } from './shime_1231.js';
// 01/01 K1832 ④ 前の戦に勝った人にだけ始めの台詞を替える（docs/specs/k1832_noda_0101.md）
import { maeKatta } from './cleared.js';
import { mobHelp } from './mob_help.js';
import { RANKS } from './state.js';
import { kinome, kinomeCourtLevel, echizenValleyGroves } from './b_kinome.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dirtTex } from './nature.js';
import { KINOME_PLAN, KINOME_ROADS, ROAD, EXIT_KANNON, EXIT_KINOME, GATE_KANNON, GATE_KINOME, SAIKOJI_HON, HACHIBUSE_HON, KX, KZ } from './castles/kinome.js';
import { inPoly as ecInPoly } from './castle_plan.js';
import { sakamogi, yagura, solidRect } from './props.js';
import { flagTexture } from './textures.js';
import { distToPolyline } from './world.js';
import { distToSeg } from './units.js';
import { addDeck, groundAt } from './floors.js';
import { timeslipField } from './timeslip_field.js';
import { tabaGeo } from './taketaba.js';
import { drawGroundAt, guardDrawCamera, avoidCameraBodies } from './render_camera.js';
import { sfx } from './audio.js';
import { isTouch } from './touch.js';
import { fujinRealN, FUJIN } from './fujin_layout.js';
import { allyFollowTick, foeWakeHold } from './ally_follow.js';
import { S } from './settings.js';
import { NAKA } from './naka.js';
import { dressStage } from './stage_dress.js';
import { allyGroup, enemyGroup } from './bhelp.js';
import { goalsTick } from './hud_goals.js';
import { pruneFar } from './depth_reserve.js';
import { kinomeRunnerField } from './b_kinome_field.js';
import * as EC_GORYU from './echizen/goryu.js';
import * as EC_KURUWA from './echizen/kuruwa.js';
import * as EC_SEIEI from './echizen/seiei.js';
import * as EC_FUCHU from './echizen/fuchu.js';   // 15分の構成（docs/oda15_plan_1108.md 18）：段の中身は echizen/ に一段一ファイル
import { isEn, addEn } from './i18n.js';
import { jikanOn, jikanPin, JIKAN } from './k780_jikan.js';
import { seenSpot, inFrameSpot } from './spawn_sight.js';
import { ikkoMemCap } from './echizen_ikko/memcap.js';
import { MEM_BUDGET, realCapOf, REALCAP_Q } from './device_tier.js';   // 11/22 K564 記憶4GB 以下の携帯（予算205）で本物の兵を予算の内へ（mem=4 の描かずの数え 30秒 225＞205・越前一向と同じ手）
// 12/12 F44（K564 記憶：戦を止めても越前の戦が丸ごと残った＝道案内の控え EC_FOLLOW〔この置き場の一つの物〕が rt と flags を持ち続けた）。?f44cf=1 の時だけ（既定は前のまま）、戦の片付けで手放す
const EC_FS2 = !(typeof location !== 'undefined' && /[?&]k1213efs=0(&|$)/.test(location.search));   // 12/13 hold の重なりの並べ直しを二秒で
const F44CF = !(typeof location !== 'undefined' && /[?&]f44cf=0(&|$)/.test(location.search));   // 12/12 司令塔の認めで既定入り（?f44cf=0 で前）
// K516 英語版：英語の時だけ越前・木ノ芽峠の字の表を読む（日本語の時は読まない・重さ0）。クラウド 越前の持ち主 11/21
const K835T = !/[?&]k835t=0(&|$)/.test(globalThis.location?.search || '');
if (isEn()) import('./i18n_echizen.js').then((m) => { addEn(m.default); addEn(m.PATTERNS); addEn([[echizen.history, m.HISTORY_ECHIZEN], [kinome.history, m.HISTORY_KINOME]]); }).catch(() => {});

// 段ごとの下知は、小言を消す古い語句の制限で落とさない。
const ECH_STORY_LINES = new Set([
  '主郭から精鋭が打って出たぞ！　副郭で踏みとどまれ！',
  '追いついたぞ。坂の上に殿が踏みとどまっておる！',
  '一揆勢は府中へ退いた。峠は押さえたぞ',
  '別手は東の城へ向かう。おぬしの組は本道の次の木戸へ',
  '別手は西の城へ向かう。おぬしの組は本道の次の木戸へ',
]);

// 11/5 fix61（kaito 九1・九3・十1）：右上は①〜⑤を最初から全部並べ、済んだ物に印（hud_goals の札）。両軍の今の兵の数の棒も上に常に出す。
//   共通の任務札は一行だけ（missionSingleLine）なので、その後に目標の札を重ねて置き換える（有岡と同じ作り）。時の字は出さない。
const ECH_BOARD_CSS = `
html:root body #hud#hud#hud.ech-goals #armybar:not([hidden]) { display:grid !important; visibility:visible !important; opacity:1 !important; }
html:root body #hud#hud#hud.ech-goals #armybar .clock { visibility:hidden !important; }
html:root body:has(#intro:not([hidden]) > .card) #hud#hud#hud.ech-goals #armybar { visibility:hidden !important; }
html:root body #hud#hud#hud.ech-goals #h-prog#h-prog.goal-mode > :not(.pg-goals) { display:none !important; }
html:root body #hud#hud#hud.ech-goals #h-prog#h-prog.goal-mode > .pg-goals { display:block !important; }
html:root body #hud#hud#hud.ech-goals #h-prog#h-prog.goal-mode {
 left:auto !important; right:calc(12px + env(safe-area-inset-right, 0px)) !important; transform:none !important;
 top:calc(min(28vh, 126px) + env(safe-area-inset-top, 0px)) !important; bottom:auto !important;
 width:auto !important; min-width:0 !important; max-width:min(340px, 38vw) !important; box-sizing:border-box;
 padding:8px 12px 9px 10px !important; background:rgba(14,12,10,.7) !important; border:none !important; border-radius:6px !important;
}
html:root body #hud#hud#hud.ech-goals #h-prog#h-prog.goal-mode .pg-goals li { display:flex !important; white-space:normal !important; align-items:flex-start; color:#e6dfd2 !important; }
html:root body #hud#hud#hud.ech-goals #h-prog#h-prog.goal-mode .pg-goals li i { margin-top:3px; }
html:root body #hud#hud#hud.ech-goals #h-prog#h-prog.goal-mode .pg-goals li span { color:inherit !important; background:none !important; }
html:root body #hud#hud#hud.ech-goals #h-prog#h-prog.goal-mode .pg-goals li.now { color:#fff !important; }
html:root body #hud#hud#hud.ech-goals #h-prog#h-prog.goal-mode .pg-goals li.done { color:#cfc9bc !important; }
html:root body #hud#hud#hud.ech-goals #h-prog#h-prog.goal-mode .pg-goals :is(h3 b, li em.tm) { display:none !important; }`;
function echGoalBoard(rt) {
  const hud = rt.hud;
  if (!hud?.root || typeof document === 'undefined') return;
  hud.root.classList.add('ech-goals');
  const style = document.createElement('style');
  style.textContent = ECH_BOARD_CSS;
  document.head.appendChild(style);
  const progress = hud.progress;
  hud.progress = function (battle) {
    const out = progress.call(this, battle);
    if (battle === rt && this.prog && !rt.over) {
      const def = rt.def, one = def.missionSingleLine;
      def.missionSingleLine = false;
      try { goalsTick(this.prog, rt); } finally { def.missionSingleLine = one; }
    }
    return out;
  };
  const dispose = rt.dispose;
  rt.dispose = function () {
    hud.progress = progress;
    if (hud.prog) hud.prog.classList.remove('goal-mode');
    hud.root.classList.remove('ech-goals'); style.remove();
    return dispose.call(this);
  };
}

// kaito 10/31：寄せる敵は、ほかの者より本人を多く狙う。本人から三十歩内で打ちかかる組を本人へ向ける
//   （三歩半内の別の敵には先に応じる）。本人が深手の時と、定義が門・櫓へ向けた組は外す。共通の兵の考えは触らない。
function huntPlayer(rt, dt) {
  const F = rt.flags;
  if ((F._huntT = (F._huntT || 0) - dt) > 0) return;
  F._huntT = 0.5;
  const P = rt.player.u;
  if (!P?.alive) return;
  // 11/1：郭の中の乱戦の間、木戸前で三組・四組が一度に本人へ集まり、倒れる戦が増えた。本人へ向ける組は二つまで、深手の目安も半ばに。
  const weak = P.hp < P.maxHp * 0.5;
  let hunters = 0;
  for (const g of rt.army.groups) if (g.team === 1 && g.focus === P && g.count && !g.routed) hunters++;
  for (const g of rt.army.groups) {
    if (g.team !== 1 || !g.count || g.noHunt) continue;
    const mine = g.focus === P;
    if (g.focus && !mine) continue;
    if (g.routed || weak || g.order !== 'attack' || g.isPlayerSquad) { if (mine) { g.focus = null; hunters--; } continue; }
    const c = g.center(), d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z);
    // 同じ距離でも塀の向こうには寄せない。追跡中に壁を挟んだ時も
    // 注視を返し、兵自身が通れる所の敵を選べるようにする。
    if (d < 45 && rt.army.wallBetween(c, -1, P.pos, false)) {
      if (mine) { g.focus = null; hunters--; }
      continue;
    }
    if (!mine && d < 30 && hunters < 2) { g.focus = P; hunters++; }
    else if (mine && d > 45) { g.focus = null; hunters--; }
  }
}
// 11/28 12:15 UTC クラウド越前の持ち主（act bot 信長の版 574秒 hon「すぐそばの敵が6秒以上なにもしない」＝府中の一揆勢・attack・狙い無し）：
//   二十四人に囲まれた中で、三歩半の内に立つ狙いの無い敵（手傷で下がる者・鉄砲弓は除く）は、塀を挟まなければ本人へ打ちかかる（山崎・一宮と同じ形）。
//   本人が深手（半ば未満）の時は寄せない huntPlayer の決まりに合わせて外す。敵の数・刃は変えない。
function wakeBeside(rt) {
  const F = rt.flags; if ((F._wakeAt || 0) > rt.t) return; F._wakeAt = rt.t + 0.5;
  const P = rt.player?.u; if (!P?.alive || P.noTarget || P.hp < P.maxHp * 0.5) return;
  for (const u of rt.army.units) {
    if (!u.alive || u.gone || u.team === P.team || u.fleeing || u.woundOut || u.noTarget || u.target || u.civ || u.isStruct || (!u.sidearm && (u.type === 'gun' || u.type === 'bow'))) continue;
    if (Math.abs(u.pos.x - P.pos.x) > 3.6 || Math.abs(u.pos.z - P.pos.z) > 3.6) continue;
    if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 3.6 && Math.abs(u.pos.y - P.pos.y) < 3 && !rt.army.wallBetween?.(u.pos, u.team, P.pos)) { u.target = P; u.aiT = 0; }
  }
}
// 11/28 14:30 クラウド 越前の持ち主（act bot 1423 の511秒：続きの段（K674・oda_more2.js）の府中の道で本人が十八人に一人で囲まれ倒れた）：
//   前田・佐々・蜂屋らの手は峠道の殿の所 (1,-412) に attack のまま残り、本人が鉢伏・府中の方へ八十m 余り離れると段の味方（本人の八十m 内）から外れていた。
//   続きの段の間は、名のある手を近い順に四つまで本人の後ろ十〜十八m へ歩いて付いて来させる（兵は足さず・置き直さない。斬り合い中の手は動かさない）
const ECH_HANDS = /^(前田利家|佐々成政|不破光治|柴田勝家|滝川一益|蜂屋頼隆|明智光秀|羽柴秀吉|丹羽長秀|織田の将)の手/;   // 12/18 束04：峠口の仕寄り（前の『羽柴秀吉の手』）は布陣図の『織田の将の手』に改名。付いて来る手の数は前と同じ
const EC_MO_OFF = typeof location !== 'undefined' && /[?&]k1219emo=0\b/.test(location.search);
const EC_MO2_OFF = typeof location !== 'undefined' && /[?&]k1223emo2=0\b/.test(location.search);
const EC_MORE_FOES = /^(峠の一揆勢|木の間の一揆勢|山道の殿|岩の上の一揆|府中の一揆勢|畦の鉄砲組)/;
function echFollowMore(rt) {
  // 12/23 15:35 UTC クラウド 越前の持ち主（act bot --mobile 1521 の 447秒 倒れ★★：殿の段（hon・続きの段の前）の峠道 (0,-410) で
  //   『山道の殿』『府中の一揆勢』の鉄砲が二十二〜三十m から 30・33・28… を十五秒で重ね命 110→0。六割の決まりが続きの段（k652m）に入ってからしか掛からず、
  //   同じ組が先に峠道へ出た殿の段では素の刃だった）：同じ組は段を問わず、出た時から本人へ当たる時だけ六割に（数・撃つ間・味方への強さは同じ・?k1223emo2=0 で前）
  const F = rt.flags; if (rt.over || (EC_MO2_OFF && F.k652m !== 'on')) return;
  if ((F._efmT || 0) > rt.t) return; F._efmT = rt.t + 2;
  const P = rt.player?.u; if (!P?.alive) return;
  // 12/19 21:50 UTC クラウド 越前の持ち主（act bot --mobile 2133 の 517秒 倒れ★★「何でやられたか分からない」：続きの段『峠の奥の道』で本人が (-1,-437) に立って斬り合う間、
  //   『峠の一揆勢』の鉄砲二挺が十二〜二十m の後ろ（見 −1＝本人の背）から五発 19・11・15・27・29 を十五秒で重ね、命 110→0）：
  //   続きの段の一揆の組（峠・木の間・山道・岩の上・府中・畦）は、本人へ当たる時だけ六割に（共通の g.dmgMultPlayer＝弾にも効く。数・撃つ間・味方への強さは同じ・?k1219emo=0 で前）
  if (!EC_MO_OFF) for (const g of rt.army.groups) {
    if (g.team === P.team || g._ecMo || !EC_MORE_FOES.test(g.name || '')) continue;
    g._ecMo = true; g.dmgMultPlayer = Math.min(g.dmgMultPlayer ?? (g.dmgMult ?? 1), (g.dmgMult ?? 1) * 0.6);
  }
  if (F.k652m !== 'on') return;
  const p = P.pos, f = P.heading ?? 0;
  const hands = rt.army.groups.filter((g) => g.team === P.team && g.count > 2 && !g.routed && g.order !== 'flee' && !g.isPlayerSquad && !g.isRunner && g.center && ECH_HANDS.test(g.name || ''))
    .map((g) => { const c = g.center(); return { g, c, d: Math.hypot(c.x - p.x, c.z - p.z) }; })
    .sort((a, b) => a.d - b.d).slice(0, 4);
  hands.forEach(({ g, c, d }, i) => {
    if (d < 22) return;
    // 斬り合いの間合い（六m）に敵がいる手はそのまま
    if (rt.army.units.some((e) => e.alive && e.team !== P.team && !e.fleeing && !e.isStruct && !e.civ && Math.abs(e.pos.x - c.x) < 6 && Math.abs(e.pos.z - c.z) < 6)) return;
    const k = i - 1.5, back = 10 + (i % 2) * 8;
    g.anchor = { x: p.x - Math.sin(f) * back + Math.cos(f) * k * 6, z: p.z - Math.cos(f) * back - Math.sin(f) * k * 6 };
    g.order = 'attack'; g.stay = false; g.calm = false; g.seekRange = Math.max(g.seekRange || 0, 40); g.aggro = Math.max(g.aggro || 0, 40);
    g.path = null; g.assault = null; g.focus = null; g.dest = null; g.echCourt = null; g._echIdle = null; g._fitAt = 0;
  });
}
// 10/31 mini の点付け：開戦25秒の本人の位置と向きは流すたびに変わり、決まった所に置いた押し合いが画面から外れた。
// 開戦から win 秒の間、本人の前（カメラの向く先）の foeD 歩へ近い敵の組を、allyD 歩へ味方の組を寄せ続け、
// 画面の正面で斬り合わせる。兵は足さず、瞬間移動もしない（歩いて寄る）。時が過ぎたら元の下知へ戻す。
function endHeroFrontClash(rt) {
  const H = rt.flags._hfc;
  if (!H || H.done) return;
  for (const [g, s] of H.saved) {
    // 新しい下知で動き始めた隊にも、演出だけの判断停止を残さない。
    const borrowed = g.noAI;
    if (borrowed) g.noAI = s.noAI;
    // 既に敗走した組や、新しい下知で郭へ向かった組を古い命令へ戻さない。
    if (g.routed || g.order !== 'hold' || !borrowed) continue;
    g.order = s.order; g.path = s.path; g.pathIdx = s.pathIdx; g.noAI = s.noAI; g.aggro = s.aggro;
    // 下知だけ戻しても、持ち場と向きが本人の前のままだと元の隊列へ戻れない。
    g.anchor.x = s.x; g.anchor.z = s.z; g.facing = s.facing;
  }
  H.saved.clear(); H.done = true;
}
function heroFrontClash(rt, dt, o = {}) {
  const F = rt.flags, P = rt.player.u;
  const H = F._hfc || (F._hfc = { t: 0, t0: rt.t, saved: new Map() });
  if (H.done) return;
  if (rt.t - H.t0 > (o.win ?? 50) || rt.over || F.ending || !P?.alive || (o.active && !o.active(rt))) {
    endHeroFrontClash(rt); return;
  }
  if ((H.t -= dt) > 0) return;
  H.t = 0.5;
  const e = rt.camera?.matrixWorld?.elements;
  let fx = e ? -e[8] : 0, fz = e ? -e[10] : 0, L = Math.hypot(fx, fz);
  if (L < 0.3) { fx = Math.sin(P.heading); fz = Math.cos(P.heading); L = 1; }
  fx /= L; fz /= L;
  // 戦の視点が決まった向き（例：表門）を見る時は、その向きを使う
  const D = o.dir && o.dir(rt);
  if (D) { const l = Math.hypot(D.x, D.z) || 1; fx = D.x / l; fz = D.z / l; }
  const pick = (foe, want, d) => {
    let x = P.pos.x + fx * d, z = P.pos.z + fz * d;
    if (o.clamp) ({ x, z } = o.clamp(x, z));
    // 前が塀・柵の向こうなら、本人の手前の側（壁の内）まで縮める
    for (let k = 0; k < 3 && rt.army.wallBetween(P.pos, -1, { x, y: P.pos.y, z }); k++) { d *= 0.6; x = P.pos.x + fx * d; z = P.pos.z + fz * d; if (o.clamp) ({ x, z } = o.clamp(x, z)); }
    const list = [];
    for (const g of rt.army.groups) {
      if ((g.team !== P.team) !== foe || g.isPlayerSquad || g.routed || g.count < 2 || (o.skip && o.skip(g, foe))) continue;
      if (g.assault || g.siegeAI || g.units.some((u) => u.alive && (u.type === 'busho' || u.isLord || u === rt.flags.nb))) continue;
      const c = g.center(), r = Math.hypot(c.x - x, c.z - z);
      // 塀・柵・門の向こうの組は寄せない（壁に詰まって突っ立つ）
      if (r < (o.reach ?? 70) && !rt.army.wallBetween({ x: c.x, y: P.pos.y, z: c.z }, -1, { x, y: P.pos.y, z })) list.push([r, g]);
    }
    list.sort((a, b) => a[0] - b[0]);
    const out = []; let n = 0;
    for (const [, g] of list) { if (n >= want) break; out.push(g); n += g.count; }
    out.forEach((g, k) => {
      if (!H.saved.has(g)) H.saved.set(g, { order: g.order, path: g.path, pathIdx: g.pathIdx, noAI: g.noAI, aggro: g.aggro,
        x: g.anchor.x, z: g.anchor.z, facing: g.facing });
      const side = (k - (out.length - 1) / 2) * 6 + (foe ? 0 : 1.5);
      g.order = 'hold'; g.noAI = true; g.aggro = Math.max(g.aggro || 0, 9);
      if (g.focus && g.focus !== P) g.focus = null;
      g.anchor.x = x + fz * side; g.anchor.z = z - fx * side;
      g.facing = foe ? Math.atan2(-fx, -fz) : Math.atan2(fx, fz);
    });
  };
  pick(true, o.foeN ?? 22, o.foeD ?? 15);
  pick(false, o.allyN ?? 16, o.allyD ?? 9);
}
// 実際の構え方に合わせる。携帯と切替式では長押しを強いない。
function passGuardAction() {
  return isTouch ? '「構え」を押す' : S.guardToggle ? '右押しで構える' : '右押しを押し続ける';
}

// 山肌だけが空色へ消えると、道と木が空中に浮いて見える。
// 土と樹木を同じ距離の霞へそろえる。高さによる濃淡の差で幹だけ残さない。
function passSoilFog(mat) {
  const compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.customProgramCacheKey = () => `${key}|越前の地面と森の霞の抜け・山の肩`;
  mat.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', THREE.ShaderChunk.fog_fragment)
      // 嵐の二百メートルで山肌を消すと、百九十メートル先からの尾根が見えない。
      // 地面と森だけ同じ四百八十メートルの霞へ延ばす。兵の見通しと雨量は保つ。
      .replace('float fogVis = max(20.0, floor(fogFar));',
        'float fogVis = max(480.0, floor(fogFar));')
      // 共通の霞に補正が足されても、高さを使う式全体を差し替える。
      // 古い式との完全一致では補正が外れ、谷の土だけ先に抜けてしまう。
      .replace(/float fogFactor = [^;\n]*\bfogPath\b[^;\n]*;/,
        'float fogFactor = max(1.0 - exp(-fogPath / fogVis * 1.2), smoothstep(fogVis * 0.55, fogVis, fogD));')
      // 木ノ芽峠から受け継ぐ谷底の緑の霞は、土だけ色が違って遠い山を板に見せる。
      // 森と同じ霞の色へ戻す。高さや兵の足場は変えない。
      .replace(/vec3 fogC = [^;]+;/, 'vec3 fogC = fogColor;')
      // 霞み切った土も不透明のままだと、遠い地形の三角形が空を切る。
      // 色の霞がほぼ白くなるまで待つと、嵐でも八百メートル先の山の面が残る。
      // 見通しの距離で土と森を一緒に抜き、遠い尾根の直線を空へなじませる。
      .replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogC, fogFactor );',
        `gl_FragColor.rgb = mix( gl_FragColor.rgb, fogC, fogFactor );
         // 点で抜くと明るい空が網目に透け、遠い斜面に白い点の横縞が出た（10/28）。抜かずに霞の色へ溶かす。
         gl_FragColor.rgb = mix( gl_FragColor.rgb, fogC, smoothstep(fogVis * 0.9, fogVis * 1.8, fogD) );`);
  };
  mat.needsUpdate = true;
}

// 目の位置だけでなく、本人までの線も土の上へ出す。峠だけの補正。
function passGroundAt(W, x, z) {
  let y = Math.max(W.heightAt(x, z), drawGroundAt(W, x, z));
  // 郭の土も描く地面。格子だけを読むと、縁で目線が平場の裏へ入る。
  for (const c of courts) if (x >= c.x0 && x <= c.x1 && z >= c.z0 && z <= c.z1)
    y = Math.max(y, c.y + .04);
  return y;
}
function passGroundView(W, target, eye) {
  const dx = eye.x - target.x, dz = eye.z - target.z, length = Math.hypot(dx, dz);
  const samples = Math.max(16, Math.min(64, Math.ceil(length / .15)));
  let blocked = eye.y < passGroundAt(W, eye.x, eye.z) + .8;
  for (let i = 1; i <= samples && !blocked; i++) {
    const t = i / samples;
    blocked = target.y + (eye.y - target.y) * t < passGroundAt(W, target.x + dx * t, target.z + dz * t) + .65;
  }
  if (!blocked) return false;
  let reach = Math.min(1, 3.2 / Math.max(length, .01));
  for (let attempt = 0; attempt < 8; attempt++) {
    let y = target.y + 1.1;
    const nearSamples = Math.max(16, Math.ceil(length * reach / .15));
    for (let i = 1; i <= nearSamples; i++) {
      const t = i / nearSamples, h = passGroundAt(W, target.x + dx * reach * t, target.z + dz * reach * t) + .8;
      y = Math.max(y, target.y + (h - target.y) / t);
    }
    eye.set(target.x + dx * reach, y, target.z + dz * reach);
    if (y <= target.y + 3.6) break;
    reach *= .65;
  }
  return true;
}

// 任務・ピン・頭上の印は同じ残敵を読む。退いた兵や建物は追わせない。
const passFighter = EC_FUCHU.fighter;
const EC_PZ_OFF = /[?&]k1227epz=0\b/.test(globalThis.location?.search || '');
const EC_PG_OFF = /[?&]k1223epg=0\b/.test(globalThis.location?.search || '');
const PASS_COURTS = ['kannon', 'kinome_sou', 'kinome_fuku', 'kinome_hon'];
// 郭内の守兵へ向かう道を本道へ戻さない。途中も郭内で、木・岩・塀を避けて歩ける時だけ使う。
function passCourtClear(army, u, want, zone) {
  if (!zone?.test(u.pos.x, u.pos.z) || !zone.test(want.x, want.z) ||
      army.wallBetween(u.pos, -1, want, false)) return false;
  const field = kinomeRunnerField(army);
  const n = Math.ceil(Math.hypot(want.x - u.pos.x, want.z - u.pos.z) / 1.2);
  for (let i = 1; i <= n; i++) {
    const x = u.pos.x + (want.x - u.pos.x) * i / n, z = u.pos.z + (want.z - u.pos.z) * i / n;
    if (!zone.test(x, z) || field.blocked(x, z)) return false;
  }
  return true;
}
// 奥の曲輪へ精鋭が打って出ている間の右上の一行（K835 の19番：精鋭がまだ30m 内に来ていない間は相手を言う・?k835t=0 で前）
function ecSeieiTxt(rt) {
  const me = rt.player.u;
  return K835T && !rt.army.units.some((u) => u.alive && !u.gone && !u.fleeing && !u.isStruct && u.team !== me.team && u.type !== 'dummy' && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 30) ? '打って出た一揆の精鋭を迎え撃て' : '奥の曲輪を守れ';
}
function passZone(rt) {
  const F = rt.flags;
  const zones = F.SZ?.byId;
  if (!zones) return null;
  // 勝ちの判定と同じく、制圧済みでも残敵が戻った手前の郭へ案内する。
  // 12/27 クラウド kinome-k495-1227（act bot 396秒★★「木の芽峠城・木戸内へ進め」に着いて六秒なにも起きない＝木戸内は敵0なのに持ち主が戻る前の数秒、本人を手前の郭へ呼び戻していた）：
  //   一度落とした観音丸・木戸内は、敵が一人もいない間は行き先にしない（残敵が戻った時は前の通り）。?k1227epz=0 で前
  for (const id of PASS_COURTS) {
    const zone = zones[id];
    const emptied = !EC_PZ_OFF && !(zone?.enemies > 0) && (id === 'kannon' ? F.kannonFell : id === 'kinome_sou' && F.souFell);
    if (zone && !emptied && (zone.owner !== 'friend' || zone.enemies > 0 ||
        id === 'kinome_fuku' && EC_SEIEI.active(rt))) return zone;
  }
  return zones.kinome_hon;
}

// 本道の小勢は、塀で隔てられていない寄せ手を開門前でも迎え撃つ。
function passRoadEngage(rt) {
  const F = rt.flags;
  if (rt.t < F.roadEngageAt) return;
  F.roadEngageAt = rt.t + .5;
  for (const b of F.roadGuards || []) {
    const g = b.real;
    if (!g?.count || g.routed || b._roadEngaged) continue;
    const p = rt.player.u.pos, a = F.ake?.pos, c = b.pos;
    const near = Math.hypot(c.x - p.x, c.z - p.z) < 45 && !rt.army.wallBetween(c, -1, p, false) ||
      a && Math.hypot(c.x - a.x, c.z - a.z) < 35 && !rt.army.wallBetween(c, -1, a, false) ||
      rt.army.units.some(u => u.team === rt.player.u.team && EC_FUCHU.pursuer(u) &&
        Math.hypot(c.x - u.pos.x, c.z - u.pos.z) < 35 &&
        !rt.army.wallBetween(c, -1, u.pos, false));
    if (!near) continue;
    b._roadEngaged = true;
    g.stay = false;
    b.order({ id: 'attack' });
  }
}
// 時計だけで木戸を壊さない。門前に本人と打ち手がそろった時、止まった寄せを戻す。
function resumeKinomeGateAssault(rt) {
  const F = rt.flags, st = F.gateKinome?.struct;
  if (!F.kannonFell || F.souFell || !st?.alive) return;
  F.echKannonFellT ??= rt.t;
  // 11/18 16:00 クラウド echizen 持ち主（act bot の位置の記録 ez_pos3・4：本人が木戸の前 (-3,-147) に着いてから八十〜百秒、討ち取りの増えないまま立つ＝止まった寄せが観音丸の落ちから百五十秒まで戻らない）：百五十→七十秒
  if (rt.t - F.echKannonFellT <= 70 || rt.t < (F.echGateHelpAt || 0)) return;
  const x = (st.seg[0] + st.seg[2]) / 2, z = (st.seg[1] + st.seg[3]) / 2;
  const p = rt.player.u;
  if (!p.alive || Math.hypot(p.pos.x - x, p.pos.z - z) >= 24) return;
  let resumed = false;
  for (const b of F.attackers || []) {
    const g = b.real;
    if (b._route || !g?.count || g.routed || g.order === 'flee' || b.cmd.id === 'hold' ||
        !b.assault || b.assault() !== st) continue;
    if (!g.units.some(u => EC_FUCHU.pursuer(u) && u.type !== 'bow' && u.type !== 'gun' &&
        Math.hypot(u.pos.x - x, u.pos.z - z) < 12)) continue;
    b.order({ id: 'assault' });
    g.stay = false;
    resumed = true;
  }
  if (!resumed) return;
  F.echGateHelpAt = rt.t + 8;
  if (!F.echGateHelpSaid) {
    F.echGateHelpSaid = true;
    rt.say('組頭', '木ノ芽峠城の木戸へ寄せよ。木戸を打つ者を守れ！', 3.4);
  }
}
function passGate(rt) {
  const F = rt.flags, zone = passZone(rt);
  return zone === F.SZ?.byId.kannon ? F.gateKannon
    : zone === F.SZ?.byId.kinome_sou ? F.gateKinome : null;
}
function passNearestFoe(rt) {
  const F = rt.flags, me = rt.player.u, zone = passZone(rt);
  const opening = !F.step;
  if (!opening && (!zone?.test(me.pos.x, me.pos.z) || passGate(rt)?.struct.alive)) return null;
  // 郭内の印も、本人が追える高さと迂回路で選んだ守兵へそろえる。
  if (!opening && F.echizenCourtTarget) return F.echizenCourtTarget();
  // 四分の一秒ごとに探索し、討った瞬間は間引きを待たず選び直す。
  const previous = F.passFoe;
  const openingGroup = F.roadGuards?.[0]?.real, sallyGroup = F.gateSally?.real;
  const previousReady = passFighter(previous) && (opening
    ? previous.group === openingGroup || previous.group === sallyGroup : zone.test(previous.pos.x, previous.pos.z));
  if (rt.t < F.passFoeAt && F.passFoeZone === zone && F.passFoeOpening === opening &&
      (previous === null || previousReady)) return previous;
  F.passFoeAt = rt.t + .25; F.passFoeZone = zone; F.passFoeOpening = opening;
  let best = Infinity, chosen = null;
  for (const u of rt.army.units) {
    if (!passFighter(u) || u.team === me.team || u.invuln ||
        (opening ? u.group !== openingGroup && u.group !== sallyGroup : !zone.test(u.pos.x, u.pos.z))) continue;
    // 同じ郭にいるなら、壁越しの近い兵より通れる所の守兵を先にする。
    const d = (u.pos.x - me.pos.x) ** 2 + (u.pos.z - me.pos.z) ** 2 +
      (rt.army.wallBetween(me.pos, -1, u.pos, false) ? 1000000 : 0);
    if (d < best) { best = d; chosen = u; }
  }
  // 並んだ二人の前後が少し入れ替わっても、印をちらつかせない。
  if (chosen && previousReady && !rt.army.wallBetween(me.pos, -1, previous.pos, false) && F.passFoeZone === zone &&
      Math.sqrt(best) + 2 >= Math.hypot(previous.pos.x - me.pos.x, previous.pos.z - me.pos.z)) chosen = previous;
  F.passFoe = chosen;
  return chosen;
}

const echizen = Object.defineProperties({}, Object.getOwnPropertyDescriptors(kinome));
// 11/19 cloud-05（歴史好きの見回り）：味方の丹羽長秀（1585年まで生きる）だけ討たれない印が無かった。刃で倒れず手傷で退く（army_combat の def.survives）
echizen.survives = ['丹羽長秀'];
const EC_1211_OFF = typeof location !== 'undefined' && /[?&]k1211ec=0(&|$)/.test(location.search);
// 12/12 クラウド 越前の持ち主（act bot 0307・0313：82秒・134秒に『明智光秀の仕寄り』『不破光治の手 二』が (25,-573)→(-2,-289) と一息に二百八十m 飛んだ★★ 12〜23回）：
//   後ろの八十m へ移すのは、カメラが峠の上（+z）を向いて後ろが画面の外の時だけ。後ろを向いている時は移さず、歩いて来させる
const ecCamBack = () => { const cam = EC_FOLLOW.rt?.camera; if (!cam?.getWorldDirection) return false; cam.getWorldDirection(EC_CAM_DIR); return EC_CAM_DIR.z < 0.2; };
const EC_CAM_DIR = new THREE.Vector3();
const EC_1223KH_OFF = typeof location !== 'undefined' && /[?&]k1223ekh=0\b/.test(location.search);
const EC_1224TS_OFF = typeof location !== 'undefined' && /[?&]k1224ets=0\b/.test(location.search);
const EC_CASTLE_GUARDS = ['saikojiMae', 'saikojiHon', 'hachibuseMae', 'hachibuseHon'];
const EC_1212_OFF = typeof location !== 'undefined' && /[?&]k1212ec=0\b/.test(location.search);
const EC_SP_OFF = typeof location !== 'undefined' && /[?&]k1227esp=0\b/.test(location.search);   // 12/27 クラウド 越前の持ち主：精鋭の逆襲の間、印を足元でなく駆け下りる精鋭へ
const EC_HM_OFF = typeof location !== 'undefined' && /[?&]k1225ehm=0\b/.test(location.search);   // 12/25 クラウド 越前の持ち主：主郭を押さえた後の待ちの間、印を足元に立てない
const EC_1223_BACK_OFF = typeof location !== 'undefined' && /[?&]k1223ecb=0\b/.test(location.search);   // 12/23 kaito2 毎時二：一度取った郭が敵へ戻った時も残敵を崩して戻す
// 12/24 直し2：?try=1 の時だけ効かせる（globalThis.__k71off('k1223ecb')）
let ecBv; const ecBackOff = () => (ecBv ??= EC_1223_BACK_OFF || (globalThis.__k71off?.('k1223ecb') ?? true));
const EC_FOLLOW = { back: Math.PI, want: 100, hop: (c, to, P) => (Math.hypot(c.x - P.x, c.z - P.z) > 150 && c.z < P.z - 150 && !ecCamBack() ? { x: 0, z: P.z - 80 } : null), via: (c, to) => {
  // 本道の木戸（観音丸・木ノ芽峠城）をまたぐ時は、口の手前と先の点を通る（塀へ真っすぐ当たらない）
  const F = EC_FOLLOW.F, up = to.z > c.z, p = [];
  for (const g of [F?.gateKannon, F?.gateKinome]) { const q = g?.struct?.seg; if (!q) continue; const mx = (q[0] + q[2]) / 2, mz = (q[1] + q[3]) / 2; if ((c.z - mz) * (to.z - mz) < 0) p.push([mx, mz, up]); }
  p.sort((a, b) => (up ? a[1] - b[1] : b[1] - a[1]));
  return p.flatMap(([x, z]) => [[x, z + (up ? -8 : 8)], [x, z + (up ? 8 : -8)]]);
}, groups: (rt) => ecFollowGroups(rt) };
// 12/27 20時 UTC クラウド 越前の一時間の持ち主（act bot --mobile 描かず THREE_LOCAL POSLOG 1943・1948：終の逆寄せ（552〜815秒）で本人の四十五m 内の味方 8〜22・十二m 内 0〜2、
//   新手は二十〜二十八人。戦場の味方は六十五人いるのに、布陣の表の塊（F._fj）は使い切って一〜二人しか残らず、味方の新手 四人・一人が主郭の下 (23,60)・(2,73) で
//   hold のまま百秒以上立つ（四百五十m 後ろ・遠くの本物）＝本人一人で波を受ける）：逆寄せの間だけ、付いて来させる組に、二人以上で四十m 内に敵のいない
//   味方の組（本人の組・作り物を除く）も足す（湧かせない・歩いて来る・共通の ally_follow.js のまま・兵の数は同じ・?k1227eaf=0 で前）
// 20:50 UTC：main の上の act bot 2044 でも四十五m 内の味方 27→10→1 と物差し（前 8〜22）が動かず、根は味方が討たれて減る事なので既定で外す（?k1227eaf=1 で入る）
const EC_AF_OFF = !(typeof location !== 'undefined' && /[?&]k1227eaf=1(&|$)/.test(location.search));
function ecFollowGroups(rt) {
  const F = rt.flags, base = F._fj || [];
  if (EC_AF_OFF || !jikanOn(rt)) return base;
  const out = [...base], my = rt.player?.u?.team ?? 0;
  for (const g of rt.army.groups) {
    if (g.team !== my || g.isPlayerSquad || g.routed || !(g.count >= 2) || base.includes(g) || g.name === '取って返す新手') continue;
    const c = g.center?.(); if (!c) continue;
    let foe = false;
    for (const q of rt.army.units) if (q.alive && q.team !== my && !q.isStruct && !q.fleeing && Math.abs(q.pos.x - c.x) < 40 && Math.abs(q.pos.z - c.z) < 40) { foe = true; break; }
    if (!foe) out.push(g);
  }
  return out;
}
(globalThis.__f18leakHooks ||= []).push(() => { EC_FOLLOW.F = null; EC_FOLLOW.rt = null; });   // 12/19 F18（?f18leak=1 の時だけ）：前の戦の flags（F.courtEnemy → World・Battle）を戦の後まで掴まない（F44 の片付けは rt の一致の時だけ F を外す）
echizen.fujinWakeHold = (rt, g) => { EC_FOLLOW.F = rt.flags; return !EC_1211_OFF && foeWakeHold(rt, g); };
echizen.stackPath = true; // 11/18 よ：act bot 436秒 前田利家の手8人が path のまま重なる。path 組も5人から渦に散らす
// 12/12 20:40 UTC クラウド 越前の持ち主（act bot 2014 の 426秒：『柴田勝家の手 一』六人が move のまま (-17,107) に重なる・散らし無）：move の組も共通の渦の散らしに入れる（信貴山・金ヶ崎と同じ・?k1212esm=0 で前）
if (!(typeof location !== 'undefined' && /[?&]k1212esm=0/.test(location.search))) echizen.stackMove = true;
// 稲生と同じ共有の仕組みを使い、任務以外の指図・歩数・白い輪を出さない。
// 11/1：共通の既定（本人へ四人が同時・一太刀五割）で bot が倒れて負けた。一太刀を一割八分に、刃の後4秒は次を通さず、同時に打つのは二人まで（木ノ芽峠の登録は変えない）
// K365 クラウド（11/18）：主郭を落とした後、殿（西光寺真敬）は観音丸の北口の先（約六百m 戻る）にいて、K360⑦の後の act bot は殿と打ち合う最中に共通の打ち切り（1080秒）に掛かった。
//   打ち切りだけを二十一分へ延ばす（筋書きの長さは変えない。共通の def.pacingCap の使い方）
// 11/22 クラウド 越前の持ち主（K564）：記憶4GB 以下の携帯（予算205）では、峠口の南の野の後続（布陣の表）が開戦に上限＋12 まで立ち、三十〜六十秒に本物 219〜225。
//   その端末だけ表の上乗せを −12 にして、近い備も予算の内で立てる（遠い備は今まで通り近づけば立つ。記憶の多い端末とパソコンは変えない）
if (isTouch && MEM_BUDGET.real && FUJIN.echizen) FUJIN.echizen.tRoom = -12;
// 11/30 stall_kick 係（K659）：記憶の分からない iPhone（予算無し）では表の上乗せが 0 のままで、mem_budget 300 --mobile の一秒ごとの数えが 0〜50秒ずっと 251〜272（上限250 越え）。
//   越えの元は本人の五〜四十m に立つ表の備（佐々・明智の仕寄り・羽柴・柴田 各五〜六人）で、近いので外しで外せなかった→伊賀と同じく携帯だけ表の空きを二十四引く（パソコンは変えない）
else if (isTouch && FUJIN.echizen) FUJIN.echizen.tRoom = -24;
Object.assign(echizen, { pacingCap: 1260, realCap: 250 + (isTouch ? 0 : fujinRealN('echizen')) });   // 11/19 army-03：realCap は布陣の表の分（パソコン）
Object.assign(echizen, { cutFloor: 0.35, playerTaken: 0.35, meleeGrace: { rate: 1, burst: 1, interval: 4 }, world: { ...kinome.world, noboriBand: 2, blockForm: true } });
// K365 クラウド（11/18 kaito の直し）：「同時に打ってくる敵を三人まで」は使わない。playerAtkMax を外し共通の既定（四人）に戻す
// 11/8 critic60 echizen（九1・五6）：右上の目標の札に小さな地図がかぶさり、字が半分隠れた。画面に出すのはピン・名・人数・目標・命だけ（Simple）。小さな地図を出さない
echizen.noMiniMap = true;
echizen.heroAssist = true;   // 11/19 04:30：本人が四分の一を削った名無しの兵は本人の手柄（setup の heroAssistAll と対）
echizen.reserveFrom = 40;   // 待つ備を観音丸の頃から立てる（90秒で 30〜60m に敵40人。11/13 クラウドG）
// 11/13 MB係四：前を埋める新手が、まだ落ちていない郭（観音丸）の中に湧き、守兵の残りが 9→31 と増えて郭が落ちず時間切れ（act bot）。城兵の新手は郭の中に置かない（落ちた郭に置くと「残る守兵」に数えられ勝ちにならない）
// 11/15 クラウドわ：四城の後（殿の段）は一揆勢が府中へ崩れた後なので、敵の新手を出さない。前は殿の周りに新手が湧き続け、
//   本人が殿の兵でない新手に削られて退き、殿の段で六百秒余り時切れした（act の通し・新手17・32人の組）
// 11/17 23:30 クラウド（木ノ芽の持ち主）：木戸内・副郭の段は待つ新手を放たない（下の reserveRelease）のに置くのは続き、峠道 (0,-185) に新手十五人が hold で立ち、
//   本人が木戸の手前で百十秒それと打ち合って段が百八十秒かかった（act bot 2319・連絡帳 11/19 07:50 の「(0,-145) の hold の重なり」も同じ組）。放てない二段では敵の新手を置かない
echizen.reserveOk = (rt, p, foe) => !(foe && rt.flags.echAdv) && !(foe && (rt.phase === 'kinome' || rt.phase === 'fuku')) && (!foe || !(rt.flags.SZ?.zones || []).some((z) => z.test?.(p.x, p.z)));
echizen.reserveDmgMult = 0.15;   // 11/14 クラウド：0.3 でも観音丸の段で新手が倒れの傷の一番（106・一太刀七で囲む）。厚みは残し一太刀を更に半分に
echizen.frontFillSize = 22; echizen.frontFillLimit = 8;   // 11/13 MB係四：木戸の前で新手が倒れの傷の一番（act bot 138）。前を埋める組を小さく・一太刀を三割に
// 11/17 22:20 クラウド02（長さ合わせ・act bot 1071秒）：木戸内・副郭の段の峠道では、前を埋める新手（_rsv）が坂の上下に十六〜三十六人立ったまま打ち合わず（高さの差で斬り合いに入らない）、本人が囲まれて四百秒退き続けた。この二段は新手を出さない（郭の守兵と本道の小勢・精鋭は残る）
// 11/21 12:40 kinome 持ち主（K582・信長で出陣の act bot 5回で達成1）：信長（大将）が先手の後ろにいる間も前を埋める新手が本人の四十五m 前＝味方の列の後ろに湧き、
//   初めの場 (4,-872) で信長が新手に囲まれ倒れた（303秒・新手の傷89）。信長で遊ぶ時は、本人が先手の中ほどから四十m 内にいる時だけ新手を出す
const kinomeLordRear = (r) => { if (!r.G?.lord) return false; const a = r.flags?.ake, p = r.player?.u?.pos; if (!a?.real || a.real.routed || !p || !(a.aliveNominal?.() > 0)) return false; const c = a.real.center(); return Math.hypot(p.x - c.x, p.z - c.z) > 40; };
echizen.frontFillWhen = echizen.reserveRelease = (r) => r.phase !== 'kinome' && r.phase !== 'fuku' && r.phase !== 'hon' && !kinomeLordRear(r);   // 11/18 主郭の段も（副郭の残りに新手十三人が足され百秒）   // 待つ新手を放つのも同じ（22:30 放たれた新手が坂で十五〜三十八人立ち続けた）
// 12/05 05:25 クラウド 越前の持ち主（K582 副郭「守兵へ」の印に着いて六秒★★・二本流して出ず）：bot の「着いても六秒」の記録へ、郭の残り・狙う守兵の組・間・高さの差を足す（画面には出ない）
echizen.arriveNote = (b) => { const F = b.flags, z = F.SZ && passZone(b), u = b.player?.u, t = F.echizenCourtTarget?.(); if (!z || !u) return ''; return `${z.id} 敵${z.enemies} 味${z.friends}/${z.need} 内${z.test(u.pos.x, u.pos.z) ? 1 : 0}` + (t ? ` 狙${t.group?.name || '?'}:${t.group?.order || ''} 間${Math.round(Math.hypot(t.pos.x - u.pos.x, t.pos.z - u.pos.z))} 高${Math.round(t.pos.y - u.pos.y)}` : ' 狙無') + (F.echElite && !F.echElite.done ? ' 精鋭' : ''); };
echizen.reserveSize = 20; echizen.reserveNoWave = true;   // 新手は一太刀を半分・一組二十人・間合いが空いても本人へ駆けさせない（本丸の段で新手に囲まれ倒れた。11/13 クラウドG）
Object.assign(echizen, {
  goalSignOnly: true,   // 11/4 p100_echizen（AL・AV15・⑧）：行き先の印は頭上の金の▼一つだけ（白い大きな矢印を重ねない）
  missionSingleLine: true, goalsAllRows: true, hideMissionDots: true, hideGuideSteps: true,
  // 城内の守りが残る間に共通の軍勢が追撃を始めない。四城制圧後はこの戦の殿・府中への下知で追う。
  noPursuit: true,
  noPlayerFoot: true, quietMiss: true, noSiegeCards: true, noDodgeCard: true,
  nearbyAllySignLimit: 0, enemyTriangleSigns: true, mapMissionEnemy: true,
  enemySignMaxPixels: 22,   // 通し確認：目前の敵印も画面を覆わず、共通の大きさの上限へ収める。
  foeSignMaxPixels: 22,     // 実兵の▼にも同じ上限を使う。軽い兵の指定だけでは目前の印が大きくなる。
  nameRange: 240,   // 峠の二陣・本陣と殿の将の名を、近づく前から共通の名札に出す。
  nameTagLimit: 12,   // 五つの目標と使番の知らせが出ても、見える武将の名札の枠を残す。
  waitForPortrait: true,   // 保存した顔が無い時は黒い影を出さず、本人の顔を撮って一度だけ出す。
  missionPinCaption: '', missionDetail: () => '', missionStatus: () => '',
  missions: ['観音丸の木戸前を守れ', '観音丸の木戸へ味方と進め', '観音丸の木戸を破れ', '観音丸の郭へ進め', '観音丸の守兵を討て', '観音丸の郭を味方と守れ', '峠道の殿を討て'],   // 12/11 kaito 実機 7・18：「味方を集めよ」は待つだけで何をするか分からない
  missionOf(rt) {
    if (rt.flags.echAdv) return 6;
    if (!rt.flags.step) return 0;
    const gate = passGate(rt)?.struct, me = rt.player.u.pos, zone = passZone(rt);
    if (gate?.alive) {
      const hand = rt.interacts.find(it => it.id === '_gram');
      const at = hand && (typeof hand.pos === 'function' ? hand.pos() : hand.pos);
      return at && Math.hypot(at.x - me.x, at.z - me.z) < hand.r ? 2 : 1;
    }
    if (!zone?.test(me.x, me.z)) return 3;
    if (zone.enemies > 0 || passNearestFoe(rt)) return 4;
    return zone.friends < zone.need ? 5 : 0;
  },
  missionHeading(rt) {
    if (rt.flags.ending || rt.over) return rt.tracker.main ? '峠を取った' : '味方と退け';
    if (rt.flags.echFuchu) return '峠道を進み、残る一揆勢を討て';
    const foe = this.missionSignTarget(rt);
    if (foe?.name) return `${foe.name}を倒せ`;
    const stage = this.missionOf(rt);
    if (rt.flags.echAdv) return this.missions[stage];
    const place = passZone(rt) === rt.flags.SZ?.byId.kannon ? '観音丸' : '木ノ芽峠城';
    if (stage === 0 && rt.flags.step) return `${place}の郭を味方と守れ`;
    if (stage === 1) return `${place}の木戸へ味方と進め`;
    return this.missions[stage].replaceAll('観音丸', place);
  },
  // 阿波賀三郎は鉢伏の守将。本道の任務を遠い別の城へ向けない。
  commanderTarget(rt) {
    const u = rt.flags.d?.hachibuseHon?.taishoU, p = rt.player.u.pos;
    return !rt.over && !rt.flags.ending && !rt.flags.echAdv && passFighter(u) &&
      Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 35 ? u : null;
  },
  missionSignTarget(rt) { return rt.flags.echAdv ? echTailTarget(rt) : this.commanderTarget(rt) || passNearestFoe(rt); },
  namedGuideTarget(rt) { return this.commanderTarget(rt); },
  missionPin(rt) {
    const F = rt.flags, me = rt.player.u.pos;
    if (rt.over || F.ending || !rt.player.u.alive) return null;
    const q = F.passPin || (F.passPin = { x: 0, z: 0, r: 3, hide: 3 });
    const zone = passZone(rt), gate = passGate(rt)?.struct, stage = this.missionOf(rt);
    const enemy = this.missionSignTarget(rt);
    q.unit = null; q.enemy = false; q.route = false; q.waiting = false; q.arrived = false;
    q.defend = false; q.always = false; q.approach = false; q.silent = true;
    q.r = q.hide = 3;
    let pos;
    if (F.echAdv && enemy && !F.echExitAt) {
      // 木ノ芽峠城の木戸内の殿：近い一人を指す
      pos = enemy.pos; q.unit = enemy; q.enemy = true; q.approach = true; q.r = q.hide = .2;
    } else if (F.echAdv) {
      // 落城後は峠道の木ノ芽峠城の木戸、殿を崩した後は勝ちの判定と同じ北口を指す。
      if (!F.echExitAt) return null;
      pos = echExitWay(rt, rt.player.u);
      q.route = true; q.r = q.hide = .5;
    } else if (!F.step) {
      // 本人の働きが必要な相手を指す。味方が討ち切った後は木戸へ進める。
      if (enemy) {
        pos = enemy.pos; q.unit = enemy; q.enemy = q.approach = true; q.r = q.hide = .2;
      } else if (gate?.alive) {
        const s = gate.seg;
        pos = s ? { x: (s[0] + s[2]) / 2, z: (s[1] + s[3]) / 2 - 2 } : gate.pos;
        q.r = q.hide = .5;
      } else {
        pos = F.echizenCourtPoint(); q.route = true; q.r = q.hide = .5;
      }
    } else if (enemy) {
      // 刃の届く間も行き先を消さず、同じ守兵を指し続ける。
      pos = enemy.pos;
      q.unit = enemy; q.enemy = true; q.approach = true; q.r = q.hide = .2;
    } else if (gate?.alive) {
      const hand = rt.interacts.find(it => it.id === '_gram');
      pos = stage === 2 && hand ? (typeof hand.pos === 'function' ? hand.pos() : hand.pos) : F.roadPoint;
      q.r = q.hide = .5;
    } else if (!zone.test(me.x, me.z)) {
      // 奥の郭へも山道をたどる。木戸内の制圧後に中心へ直進させると、
      // 塀がなくても急斜面へ迷い込み、味方から離れてしまう。
      pos = F.echizenCourtPoint();
      q.r = q.hide = .5; q.route = true;
    } else {
      // 自動操作と同じ集合・守備の点を示す。人数がそろった後は
      // 今の場所で守り、遠い郭の中心へ走って保持を途切れさせない。
      pos = F.echizenCourtPoint();
      q.r = q.hide = 8;
      q.waiting = q.defend = stage === 0 || stage === 5;
    }
    if (!pos) return null;
    q.x = pos.x; q.z = pos.z;
    // 壁だけでなく、九十九折りの間の急斜面も既存の道で回る。
    if (!q.waiting && !q.route) {
      const way = rt.world.def.runnerWay(rt.army, rt.player.u, pos);
      if (Math.hypot(way.x - pos.x, way.z - pos.z) > .1) {
        q.x = way.x; q.z = way.z; q.unit = null; q.enemy = false; q.route = true; q.r = q.hide = .5;
      }
    }
    q.arrived = q.waiting && Math.hypot(q.x - me.x, q.z - me.z) < q.r;
    // 11/10 関所3：共通の印は行き先の六歩内で消える。道の点は本人の少し先へ動くので、峠道を登る間も印が三百秒近く消えていた。
    //   道をたどる印は着いても消さない。郭で守る点だけは、立っている間は頭上に出さない（守りの輪の内）
    q.hideDistance = q.waiting ? q.r : 0;
    return q;
  },
  bannerAllowed: (rt, text) => rt.over || !!rt.flags.ending || /討ち取|討死|落城/.test(text),
});
// 『信長公記』巻八：十五日は風雨。光秀・秀吉は海側、信長は敦賀。
// https://ja.wikisource.org/wiki/信長公記#巻八（七）越前御進発賀越両国被仰付之事
// 峠口の各備を特定の将に割り振る根拠はないので、共通の織田の旗にする。
echizen.passAttackFlag = 'oda';
// 11/4 p100_echizen（AA・AF・AQ3・④⑥）：峠口で戦う備えは全員を本物の兵にする（遠景の兵の並びを近くに残さない）。
//   織田三万余に一揆は記録なし（docs/battle_refs/echizen.md）。木戸の前と観音丸では織田の先手が一揆勢のおよそ一倍半。
//   奥の城の守りは本物を四人ずつにして枠を空け、東西の別手にも制圧に要る兵を残す。
const PASS_BUTAI = {
  '織田の先手（峠口）': 64, '織田の先手（東の別手）': 20, '織田の西の別働': 12,
  '観音丸城の守兵': 40, '木戸前に打って出た一揆勢': 24,
};
// 11/5 fix61：一戦が二分で終わっていた（kaito 一の5・二の5）。観音丸の北口から上の峠道（九十九折り）の登り口に、
//   退く一揆勢の殿（しんがり）を本物の二十八人で置く（部隊の遠近の入れ替えをしない常の組。遠くで仮の姿に替わらない）。
//   殿の場所と数は推定（史料は「峠の一揆勢は府中へ退いた」だけ。docs/battle_refs/echizen.md）。
const TAIL_FROM = ROAD[ROAD.findIndex(p => p[1] === EXIT_KANNON[1]) + 1];
// 折れ目の先は横の傾きが急で槍を交えられない（高さ七メートル違いで刃が届かず、bot が四分立ち往生した）。
//   北口から折れ目までの真っすぐな登り（道の横が緩い）の上の方に構える。
const TAIL_AT = { x: EXIT_KANNON[0] + (TAIL_FROM[0] - EXIT_KANNON[0]) * .6, z: EXIT_KANNON[1] + (TAIL_FROM[1] - EXIT_KANNON[1]) * .6 };
const TAIL_FACING = Math.atan2(EXIT_KANNON[0] - TAIL_AT.x, EXIT_KANNON[1] - TAIL_AT.z);   // 坂の下の観音丸の北口を向く
// 一揆勢の姿：素の小袖に鉢巻（甲冑・陣笠を着ない。長島の門徒と同じ作り。docs/battle_learn/echizen.md「粗末な腹巻・鉢巻・素の小袖」）
const IKKO_KOSODE = { kosode: 1, kosodeCol: 0x484339, cloth: 0x34332e, hat: 'hachimaki', sode: false, kote: 0, menpo: 0 };
echizen.passButai = (o) => {
  const n = PASS_BUTAI[o.name];
  // 11/6 fixc0917_echizen：木戸前と観音丸の一揆勢を織田の足軽と同じ陣笠・桶側胴にしない
  if (n && o.team === 1) return { nominal: n, real: n, maxReal: n, nearReal: n, look: IKKO_KOSODE };
  if (n) return { nominal: n, real: n, maxReal: n, nearReal: n };
  if (o.team === 1 && !o._roadPost && !/本道/.test(o.name || '')) return { real: Math.min(4, o.nominal || 4), maxReal: 4, nearReal: 4 };
  return null;
};
// 観音丸の入口は土の坂を見せる。推定の敷石を黒い横板として重ねない。
echizen.earthenGateApproach = true;
// 11/6 fix4_echizen（専門家の目・五1）：布陣図に「推定」「名は不明」の断り書きを出さない。峠口の大将は丹羽長秀（天正三年七月に惟住の姓を賜る）、
//   木ノ芽峠の一揆の将は石田の西光寺真敬（信長公記「木目峠、石田の西光寺」・福井県史「石田西光寺真敬も木ノ芽峠で戦死」）。
const JIN_ODA = { hq: ['峠口の本陣', '丹羽長秀'], akechi: ['先手（観音丸の木戸）', '先手の組頭'], hashiba: ['東尾根の別手', '別手の組頭'], west: ['西尾根の別手', '別手の組頭'], reserve: ['後備え', '後備えの組頭'] };
const JIN_IKKO = { kannon: '観音丸の衆徒', sou: '西光寺の衆徒', fuku: '西光寺の衆徒', saikoji: '西光寺の衆徒',saikojiMae: '本覚寺の衆徒', saikojiHon: '本覚寺の衆徒', hachibuseMae: '専修寺の衆徒', ambush: '東尾根の衆徒' };
echizen.jinkei = kinome.jinkei.map(plan => plan.team === 0 ? {
  ...plan, name: '峠口の寄せ', source: '', numbers: '',
  sonae: plan.sonae.map(s => ({ ...s, flag: 'oda', mon: 'oda', role: JIN_ODA[s.id]?.[0] || s.role, general: JIN_ODA[s.id]?.[1] || s.general })),
} : {
  ...plan, name: '木ノ芽峠の城砦群', source: '', numbers: '',
  sonae: plan.sonae.map(s => ({ ...s, role: String(s.role).replace(/木の芽/g, '木ノ芽'), general: JIN_IKKO[s.id] || s.general })),
});
echizen.sides = {
  a: { name: '織田勢（峠口）', mon: 'oda' },
  b: { name: '越前一向一揆', mon: 'namu' },
};
// 12/12 09時 クラウド 越前の持ち主（重さ・_f19 描かず iPhone 横の真似 SPAWNLOG：77.6秒 観音丸の寄せの七十秒で前田・佐々・不破の手〔馬上の名の将三人〕を一コマで作り
//   58＋113＋80ms＝一コマ 250ms 近く止まった）：三人の将の馬つきの形を支度で温めて取り置く（army_reserve.js warmNamedLater・def.namedLater）。
//   手の足軽・侍は echizen/goryu.js で一コマ二人ずつ（queue 'rest'）。姿・数・強さ・出る刻は同じ。?apx nof41busho で前
echizen.namedLater = EC_GORYU.HANDS.map(([name, flag, weapon]) => ({ type: 'busho', team: 0, faction: 'oda', o: { name, invuln: true, horse: true, flag, ...(weapon ? { weapon } : {}) } }))
// 12/12 15時 クラウド 越前の持ち主（_f19 描かず iPhone 横の真似 SPAWNLOG：416.1秒 殿の段の始めに『柴田勝家の手』〔馬上の柴田＋侍六〕を一コマで作り 55ms）：
//   柴田の馬つきの形も支度で温め、手の侍は一コマ二人ずつ（queue 'rest'）。姿・数・強さ・出る刻は同じ。?apx ecShibataQ0 で前
if (!globalThis.__apx?.ecShibataQ0) echizen.namedLater.push({ type: 'busho', team: 0, faction: 'oda', o: { name: '柴田勝家', invuln: true, horse: true } });
echizen.date = () => '天正三年（1575）八月十五日　風雨';
// 11/6 fixc0917_echizen（kaito 十1・五4・十二1）：始まりの札の「勝つには」を右上の五つの終わり（⑤）とそろえ、両軍の規模も札に書く
echizen.introGoal = '味方と観音丸・木ノ芽峠城・西光寺丸・鉢伏城を押さえる。峠道の西光寺真敬を討ち、残る一揆勢を追い討つ';
echizen.introSides = { a: '織田勢　三万余', b: '越前一向一揆　二万' };
// 上の数の棒（kaito 一1・十二1・十二2「380 対 308」「266 から 68 へ一度に減る」「殿の間ずっと 68」）：
//   両軍の規模（織田 三万余・一揆 二万。army_scale.js と同じ）を出し、描く兵が討たれるたびに減る。観音丸が落ちた後は、
//   峠の砦を捨てて府中へ退く一揆勢の分だけ少しずつ減る（一度に跳ばない）
echizen.force = (rt) => {
  const F = rt.flags;
  const retreatT = F.echRetreatT ?? (F.echAdv ? F.echAdvT : null);
  const fled = retreatT == null ? 0 : Math.min(9000, Math.max(0, rt.t - retreatT) * 60);
  return { a: Math.max(0, 30000 - (F.ak || 0) * 8), a0: 30000, b: Math.max(0, 20000 - (F.ek || 0) * 15 - fled), b0: 20000 };
};
// 木戸・柵・民は兵の討死ではない。共通の討取り通知には建物の破壊も届く。
echizen.onKill = function (rt, victim) {
  if (victim.isStruct || victim.civ || victim.type === 'dummy' || victim.type === 'porter') return;
  return kinome.onKill.call(this, rt, victim);
};
// ④で北口を出た本人を「前に出すぎ」と叱らない（目標の行き先どおりに進んでいる。kaito 一5・九4）
echizen.noLeaderFollow = (rt) => !!rt.flags.echAdv || !!(rt.flags.gateKannon && !rt.flags.gateKannon.struct.alive);   // 木戸が開いた後（郭へ入れ・北口を出よ）も
echizen.mapNotes = rt => rt.flags.echizenMapNotes;
echizen.history = '前の年（天正二年）、越前では一揆が起こり、信長が置いた守護代の桂田長俊（前波吉継）も富田長繁も朝倉景鏡も討たれ、本願寺から下間頼照が来て、越前は一揆の持つ国になった。天正三年八月十五日、強い風雨の中、織田勢三万余が敦賀から越前へ攻め入った。信長は敦賀にいた。海の側の杉津口は明智光秀・羽柴秀吉らが破り、堀江景忠が寝返って、一揆の大将の下間頼照は逃げた。その夜、府中の龍門寺が焼かれ、木ノ芽峠・鉢伏・今城・火燧の一揆勢は峠を捨てて府中へ退き、待ち受けた羽柴・明智の手に討たれた。木ノ芽峠を守った石田の西光寺真敬も峠で討死したと寺の由緒書は伝える。';
// 北陸道の関門と寺院衆徒の守備は『福井県史』による。
// https://www.library-archives.pref.fukui.lg.jp/fukui/07/kenshi/T2/T2-5-01-03-01-10.htm
// 民の人数・里の位置・細道は推定。城下町や江戸期の茶屋を峠に足さない。
// 既存の麓の里（-130, -970）と敦賀側の街道に置き、城の堂の守兵とは別にする。
const lowerTurn = ROAD[3], lowerBack = ROAD[2];
const lowerLength = Math.hypot(lowerBack[0] - lowerTurn[0], lowerBack[1] - lowerTurn[1]);
const peopleWatch = [lowerTurn[0] + (lowerBack[0] - lowerTurn[0]) * 30 / lowerLength,
  lowerTurn[1] + (lowerBack[1] - lowerTurn[1]) * 30 / lowerLength];
// 九十九折りを逆に下る。麓では谷川の東岸を保ち、後詰の陣も横切らない。
const PEOPLE_PATHS = [
  [peopleWatch, ...ROAD.slice(0, 3).reverse(), [-80, -890], [-92, -920], [-92, -1052]],
  [[-92, -952], [-92, -1052]],
  [[-130, -993], [-110, -1008], [-92, -1020], [-92, -1052]],
];
const peopleRoute = path => path.slice(1).map(([x, z]) => ({ x, z }));
echizen.civilianCrowd = {
  bounds: { minX: -220, maxX: 180, minZ: -1058, maxZ: -610 },
  fireSize: 1,
  bands: [
    { x: peopleWatch[0], z: peopleWatch[1], kinds: ['merchant', 'townsman', 'monk', 'farmer'],
      mode: 'watch', route: peopleRoute(PEOPLE_PATHS[0]) },
    { x: -92, z: -952, kinds: ['farmer', 'woman', 'child', 'elder'],
      mode: 'watch', route: peopleRoute(PEOPLE_PATHS[1]) },
    { x: -130, z: -993, kinds: ['farmer', 'woman', 'child'],
      mode: 'watch', route: peopleRoute(PEOPLE_PATHS[2]) },
  ],
};
// 民は war_people の共有形で描く。兵の名簿・戦功・当たりには加えない。
const ECHIZEN_PATHS = [...KINOME_ROADS, ...PEOPLE_PATHS];
function peoplePathDistance(x, z) {
  let d = Infinity;
  for (const path of PEOPLE_PATHS) d = Math.min(d, distToPolyline(x, z, path));
  return d;
}
// 押さえた郭の入口へ戻さず、奥の口から先の道を案内する。
const kannonRoadStart = ROAD.findIndex(p => p[1] === EXIT_KANNON[1]);
const kinomeRoadStart = ROAD.findIndex(p => p[1] >= EXIT_KINOME[1]);
// 次の木戸へ進む時だけ、確保した郭の奥の口から先を歩く。
// 退避や使番の経路には使わず、配列は準備時から使い回す。
const kannonForwardPaths = [ROAD.slice(kannonRoadStart)];
const kinomeForwardPaths = [[EXIT_KINOME, ...ROAD.slice(kinomeRoadStart)]];
echizen.roadGuideStart = rt => rt.flags.souFell ? kinomeRoadStart
  : rt.flags.kannonFell ? kannonRoadStart : 0;
// まだ越えていない木戸より先の道へ投影すると、折れ目と残り距離が逆戻りする。
echizen.boundRoadGuide = true;
// 11/6 fix4_echizen（五4）：始まりの札は二三行だけ。操作の案内は書かない
echizen.introText = () => '風雨の峠道。観音丸の一揆勢を押し返せ。退く敵を追って木戸を抜け、郭を取れ。';
// 背の低い横画面でも、人物紹介より先に最初の下知と勝つ条件を読む。
echizen.introTaskFirst = true;
// 人物名だけが釦の上で切れないよう、紹介は自分で開いて読む。
echizen.introPeopleFolded = true;
// 横画面で用語の説明が軍名を押し下げないよう、開始札だけ短くする。
// 両軍の名と規模は上（introSides）で一度だけ決める
echizen.immediateTaskChanges = true;
echizen.reserveCombatCues = true;
// 最初は敵を受ける持ち場。共通の移動練習や近い敵の札で下知を消さない。
echizen.keepOpeningTaskLabel = true;
echizen.keepTaskLabel = true;
// 接敵中も、城内の任務を携帯用の「旗へなぞる」で置き換えない。
echizen.keepCombatTask = true;
echizen.keepCombatTaskDetail = true;
echizen.keepCombatTaskHeading = true;
echizen.keepDestinationTask = true;
// 構える操作で制圧や進軍の下知を消さない。釦は地面の兵を追わず指元へ固定する。
echizen.keepTaskWithGuard = true;
echizen.compactWaitGuard = true;
// 遠い守兵に反応して、何もいない平場で構え続ける案内を出さない。
// 押し始めた構えは、本人が指を離すまで保つ。
echizen.waitGuardAllowed = (rt, enemy) => {
  if (rt.hud.waitGuardHeldBattle === rt || !rt.flags.step) return true;
  const u = rt.player.u;
  return !!enemy?.alive && Math.abs(enemy.pos.y - u.pos.y) < 3 &&
    Math.hypot(enemy.pos.x - u.pos.x, enemy.pos.z - u.pos.z) <= (enemy.reach || 2) + 2 &&
    !rt.army.wallBetween(u.pos, -1, enemy.pos, false);
};
echizen.openingWait = rt => !rt.flags.step;
echizen.taskText = (rt, text) => {
  if (text === '味方のそばで構え、門外の小勢を受けよ')
    return `味方の旗へ。${passGuardAction()}`;
  // 「次の木戸」だけでは、確保した観音丸へ戻るのか区別できない。
  if (text === '本道の印へ。次の木戸へ進め')
    return '本道から木ノ芽峠城へ';
  if (text === '進み太鼓と法螺貝。竹束と木戸へ進み、味方と中の敵を討て')
    return '竹束と木戸へ。開いたら味方と中へ';
  // 届かない所で長押しを促さない。掛矢に届いた時の指図だけ操作名へ替える。
  if (text === '木戸の前へ。味方と進め') return '木戸へ。味方と進め';
  if (text === '「打つ」を長押しして木戸を破れ') return '木戸を打ち破れ';
  return text;
};
// 峠の補正で視点を動かした後も、味方の胴や馬の内側から見せない。
echizen.nearAllySolidBody = true;
// 門の屋根や柵を画面中央の長方形で切り抜かない。
// 目の直前の部材は共通の距離判定と、この戦の門の透かしで避ける。
echizen.nearSceneryScreenCut = false;
// 七メートルより後ろの長槍も、穂先は肩越しの視点まで届く。
// 既存の遮り判定の探索だけ広げ、兵と槍の当たりは変えない。
echizen.nearLongWeaponRadius = 10;
// 落ち槍は持ち手から離れて残る。穂先が届く十メートルまで遮りを調べる。
echizen.nearGroundSpearRadius = 10;
echizen.nearGroundSpearClearance = .8;
// 自分の構えた槍を旗と同じ遮蔽物として消すと、素手で戦って見える。
// 既存の指定で本人の槍を残す。周りの長柄を避ける判定と当たりは保つ。
echizen.keepPlayerWeapon = true;
// 携帯横で大きな矢印が兵の胴を覆わないよう、既存の小さい移動印を使う。
echizen.compactDestinationSign = true;
echizen.compactTravelArrow = true;
// 間近の敵を太い額縁で覆わず、細い四隅と刀の印で示す。
// 押せる攻撃札の大きさ・敵の選び方・当たりは既存のまま。
echizen.cornerEnemyGuide = true;
echizen.subtleTargetFrames = true;
// 線画の人型は接写で本人から離れて見える。敵の印と自分の足元の輪で区別する。
echizen.noUnitContrast = true;
echizen.compactPlayerSign = true;
// 小さい輪の下限も渡す。短縮の指定だけでは共通の大きな輪が残る。
echizen.playerSignMinScale = .4;
echizen.playerSignScale = .65;
// 足元の輪と別に本人を額縁で囲まず、目前の敵の四隅を残す。
echizen.playerFootSignOnly = true;
// 急坂で手前へ広がる輪は画面の三分の一まで。十字の手当て印は残す。
echizen.compactDestinationArea = true;
echizen.compactFloorGuides = true;
echizen.groundCombatMarkers = true;
// 退く先と敵を、画面を横切る一本の帯でつながない。
// 指元の短い矢印と退避先の小さい旗を残し、兵の姿と足場を空ける。
echizen.shortRetreatGesture = true;
// 現在の描画はこの長さを読む。古い短縮指定だけでは旗まで太い線が残る。
echizen.retreatLinkLength = 72;
echizen.retreatArrowLength = 72;
// 現在の画面側が読む指定。古い指定だけでは、退避先まで長い点線が残る。
echizen.singleRetreatArrow = true;
echizen.compactRetreatSign = true;
echizen.compactRetreatArea = true;
echizen.compactCombatGuides = true;
// 「ここへ」だけでは退く理由が分からない。傷・包囲と次の行動を残す。
echizen.keepRetreatReason = true;
// 携帯のなぞる操作も補足へ置き、退く理由を本文に残す。
echizen.keepRetreatGestureReason = true;
// 出血中の共通の短縮でも、深手・囲まれた理由と退く先を残す。
echizen.keepWoundRetreatReason = true;
// 残り歩数は退く輪の縁までを一度だけ示す。着いた後は木戸の距離を混ぜない。
echizen.singleRetreatDistance = true;
// 止血後の小さな手足の傷だけで、攻城の下知を退避へ替え続けない。
// 傷の効き目と、出血・深手・包囲・息切れによる退避は共通の判定を保つ。
echizen.retreatForLimbWounds = false;
// 手当ての陰が見つからなくても、通常の退き先を毎回足元から動かさない。
echizen.separateTreatmentRetreat = true;
// 包囲から逃げる間も、布が残る負傷者は止血できる味方の後ろへ導く。
// 退き太鼓で指定された本道は、その下知を優先する。
echizen.preferTreatmentRetreat = rt => !rt.flags.retreatMarked &&
  rt.missionGuide?.marker?.guideArea !== 'retreat';
// 道の帯に重なるだけで急斜面も歩ける扱いになる。退避の印と自動操作は
// 実際の勾配も調べ、本道の脇の切岸へ逃がさない。地形と進軍の道は保つ。
echizen.retreatPointAllowed = (rt, point) => {
  const W = rt.world, p = rt.player.u.pos;
  const slope = W.slopeTan(point.x, point.z);
  if (slope <= .7) return true;
  // 押し出されて既に急坂へ乗った時まで全方向を拒むと、本道へ戻れない。
  // 今より急でない足場へ、等高線に沿って戻る歩みだけ残す。
  // 高低差・途中の段差・柵は共通の退避探索と下の経路判定でも調べる。
  if (slope > W.slopeTan(p.x, p.z) + .001) return false;
  const y = groundAt(W, point.x, point.z, p.y);
  return Math.abs(y - p.y) <= Math.hypot(point.x - p.x, point.z - p.z) * .7 + .15;
};
// 広い曲輪では、道の近さだけでは味方から離れる退避を止められない。
// 同じ足場で支えられる味方を半秒ごとに一人探し、その周りを退き先にする。
// 手当ての陰と退き太鼓の行き先は、それぞれ既存の下知を優先する。
function passRetreatSupportAllowed(rt, point) {
  if (rt.hud.retreatGuide?.treatment || rt.flags.retreatMarked ||
      rt.missionGuide?.marker?.guideArea === 'retreat') return true;
  const u = rt.player.u, p = u.pos;
  const support = rt.flags.echizenRetreatSupport ||
    (rt.flags.echizenRetreatSupport = { at: -1, ally: null });
  if (rt.t >= support.at || support.ally && (!support.ally.alive || support.ally.gone || support.ally.fleeing)) {
    support.at = rt.t + .5; support.ally = null;
    let best = 64;
    for (const a of rt.army.units) {
      if (a === u || !a.alive || a.gone || a.fleeing || a.woundOut || a.noTarget || a.civ ||
          a.isStruct || a.farSim || a.downed || a.group?.hidden || a.group?.routed ||
          a.type === 'dummy' || a.type === 'porter' || a.team !== u.team || Math.abs(a.pos.y - p.y) >= 3) continue;
      const distance = Math.hypot(a.pos.x - p.x, a.pos.z - p.z);
      if (distance >= best || rt.army.wallBetween(p, -1, a.pos) || rt.army.terrainBlocks(p, a.pos)) continue;
      best = distance; support.ally = a;
    }
  }
  const a = support.ally;
  if (!a) return true;
  // 味方のすぐ後ろへ四メートル退く余地は残す。
  // 既に孤立している時は、今より味方から離れる旗を出さない。
  const margin = Math.max(12, Math.hypot(a.pos.x - p.x, a.pos.z - p.z));
  return Math.hypot(point.x - a.pos.x, point.z - a.pos.z) <= margin;
}
echizen.botRetreatStepAllowed = (rt, point) => {
  const p = rt.player.u.pos, length = Math.hypot(point.x - p.x, point.z - p.z);
  if (rt.army.wallBetween(p, -1, point)) return false;
  if (!passRetreatSupportAllowed(rt, point)) return false;
  // 勾配だけで選ぶと、追う敵から離れるたびに本道と味方からも離れていく。
  // 道肩と郭で退き先を探す。既に外へ押された時は、戻れる方向を残す。
  const routeMargin = Math.max(6, passRetreatDistance(p.x, p.z) + .05);
  if (passRetreatDistance(point.x, point.z) > routeMargin) return false;
  // 線だけ通っても、肩が柵の端へ当たる道には退く印を置かない。
  // 既に柵へ寄っている時は、今より離れる歩みを認める。
  const route = rt.flags.echizenRetreatSegment || (rt.flags.echizenRetreatSegment = [0, 0, 0, 0]);
  route[0] = p.x; route[1] = p.z; route[2] = point.x; route[3] = point.z;
  for (const s of rt.army.structs) {
    if (!s.alive || s.opened || !s.seg || s.yTop != null && p.y >= s.yTop - .05) continue;
    const clearance = Math.min(.6, distToSeg(p.x, p.z, s.seg));
    const distance = Math.min(distToSeg(point.x, point.z, s.seg),
      distToSeg(s.seg[0], s.seg[1], route), distToSeg(s.seg[2], s.seg[3], route));
    if (distance < clearance - .001) return false;
  }
  const steps = Math.max(1, Math.ceil(length / .75));
  const sample = rt.flags.echizenRetreatSample || (rt.flags.echizenRetreatSample = { x: 0, z: 0 });
  let previous = groundAt(rt.world, p.x, p.z, p.y);
  for (let i = 1; i <= steps; i++) {
    sample.x = p.x + (point.x - p.x) * i / steps;
    sample.z = p.z + (point.z - p.z) * i / steps;
    // 折れた道の別の段へ直線で逃がさず、途中も道肩か郭を通す。
    if (passRetreatDistance(sample.x, sample.z) > routeMargin) return false;
    const y = groundAt(rt.world, sample.x, sample.z, previous);
    sample.y = y;
    if (!rt.world.walkable(sample.x, sample.z, y) || !echizen.retreatPointAllowed(rt, sample) ||
        Math.abs(y - previous) > length / steps * .7 + .15) return false;
    previous = y;
  }
  return true;
};
// 十字を出してから試し役だけが段差を拒むと、行けない印へ案内し続ける。
// 人が見る印も、同じ細かな足場と柵の判定を通す。
echizen.retreatPathAllowed = echizen.botRetreatStepAllowed;
echizen.retreatGroundAt = (rt, x, z, y) => groundAt(rt.world, x, z, y);
// 画面と試し役で別々の後方を探すと、印へ着かず歩き続ける。
// 半秒ごとに安全と足場を確かめた、画面の十字と同じ行き先を使う。
echizen.botTreatmentPoint = rt => {
  const point = rt.hud.retreatDestination(rt, null, true);
  // 11/10 正式の流し：峠の主郭の段で手当ての十字が観音丸の味方（六百歩下）に出て、九十九折りを下り続け刻限が切れた。四十歩より遠い十字へは向かわない
  if (point && Math.hypot(point.x - rt.player.u.pos.x, point.z - rt.player.u.pos.z) > 40) return null;
  return point?.valid && echizen.botRetreatStepAllowed(rt, point) ? point : null;
};
// 退く時も画面の印と同じ行き先を使う。別の味方へ向かって柵際に戻らない。
// 手当て先の探索と競合させず、画面が選んだ印を借りる。
echizen.botRetreatWay = (rt, back) => {
  // 印を追う場合も同じ退き始めを保ち、本道を下り続けない。
  const me = rt.player.u.pos, R = rt.flags.echBotBack || (rt.flags.echBotBack = { x: me.x, z: me.z, t: rt.t });
  if (rt.t - R.t > 3) { R.x = me.x; R.z = me.z; }
  R.t = rt.t;
  if (Math.hypot(me.x - R.x, me.z - R.z) > 35) return me;
  const cue = rt.hud.retreatGuide;
  const point = cue?.active && cue.valid ? cue : rt.hud.retreatDestination(rt, null, false);
  if (point?.valid && echizen.botRetreatStepAllowed(rt, point)) return point;
  // 印が見つからない時の本道への戻りにも、柵・途中の勾配を調べる。
  // 使番の経路だけでは急坂への直進が残る。通れなければ構えてその場で待つ。
  // 11/10 クラウドの正式の流し：主郭の段で退き続け、本道の九十九折りを五百歩余り下って観音丸の先まで戻り刻限が切れた。
  //   一度の退きは退き始めから三十五歩まで。それより先へは下がらず、その場で構えて待つ
  const way = kinome.world.runnerWay(rt.army, rt.player.u, back);
  return echizen.botRetreatStepAllowed(rt, way) ? way : rt.player.u.pos;
};
// 「丸」は城の曲輪とも読める。十字の印が手当ての場所だと伝える。
echizen.treatmentApproachLabel = '十字へ退き、手当て';
// 共通の指なぞり案内で、十字を「旗」と呼び直さない。
echizen.treatmentMoveCaption = '十字へ退け。着いたら手当て';
echizen.treatmentTaskGuidance = true;
echizen.treatmentCrossSign = true;
// 移動中・画面外でも、手当て先を集合の旗に取り違えない。
echizen.treatmentDestinationCross = true;
// 手当ての待ち時間中も、まだ十字へ着いていない人を立ち止まらせない。
// 回復量・安全な場所の判定・再使用までの時間は変えない。
echizen.treatmentGuideLabel = (rt, cue) => {
  const p = rt.player;
  if (p.treatmentLeft <= 0) return '布は使い切った。構えて味方の後ろへ';
  if (p.mounted) return '馬を降りて手当て';
  if (p.treatmentReady) return p.treating ? '手当てをそのまま押し続けよ' : '「手当て」を三秒長押し';
  if (!cue?.valid) return '味方の旗へ退け。手当てには味方が要る';
  // 通常の退き先は手当ての十字ではない。実際に出ている印へ案内する。
  if (!cue.treatment) {
    if (Math.hypot(cue.x - p.u.pos.x, cue.z - p.u.pos.z) >= cue.radius)
      return '味方の後ろへ。構えて退く印へ';
    return 'ここで構え、味方の後ろで手当て';
  }
  if (Math.hypot(cue.x - p.u.pos.x, cue.z - p.u.pos.z) >= cue.radius)
    return '十字へ退き、手当て';
  if (p.treatmentNext > rt.t)
    return `ここで待て。次の手当てまであと${Math.ceil(p.treatmentNext - rt.t)}秒`;
  if (p.aiming || p.draw > 0 || p.chargeT > 0) return '狙いを外し、ここで止まれ';
  if (Math.hypot(p.u.vel.x, p.u.vel.z) >= .3) return 'ここで足を止めて手当て';
  // 十字は敵と味方の位置から選んだ安全な場所。被弾直後の待ち時間を
  // 「敵が離れたら」と言い換えると、着いた人がまた歩き出してしまう。
  const wait = Math.max(0, 6 - p.u.lastHitT, p.inCombatT);
  if (wait > 0) return `ここで待て。手当てまであと${Math.ceil(wait)}秒`;
  return 'ここで止まれ。敵が離れたら手当て';
};
// 退避で本道の札を隠す間は、その理由と、止まってよい場所を伝える。
echizen.retreatGuideLabel = (rt, reached) => {
  if (rt.hud.retreatGuide?.treatment)
    return echizen.treatmentGuideLabel(rt, rt.hud.retreatGuide);
  // 退く印へ着いた後も出血中なら、使える手当てを先に伝える。
  // 安全・残り回数・待ち時間の判定は本人の準備済みの値を使う。
  if (reached && rt.player.treatmentReady)
    return rt.player.treating ? '手当てをそのまま押し続けよ' : '止まって「手当て」を三秒長押し';
  // 退避先が集合の旗でも、出血が止まったことにはならない。
  // 布が残る時は次の手当てまで伝え、構え続けるだけで終わらせない。
  if (reached && rt.player.u.wounds?.bleed > .0001 && rt.player.treatmentLeft > 0)
    return '構えて待て。敵が離れたら手当て';
  if (reached) return rt.player.sta < 20 ? 'ここで構え、息を整えよ' : 'ここで構え、敵を受けよ';
  // 通れる退避先がない間は、切岸へ向けて曖昧な移動を促さない。
  // 場所は従来どおり探し直し、道が通れば退く印の案内へ戻す。
  if (!rt.hud.retreatGuide?.valid)
    return '退く道がない。構えて味方を待て';
  // 構えを知らないまま旗へ背を向けて走らせない。構えるまでは操作名、
  // 構えた後は敵を向いたまま退く動作を、一枚の札で伝える。
  // 構えは自動で退く操作ではない。印へ向き直らず、後ろへ歩くことも伝える。
  const move = rt.player.guard ? '敵を向き、印へ後ろ歩き' : `${passGuardAction()}。印へ後ろ歩き`;
  if (rt.player.u.wounds?.bleed > .0001)
    return `血が出ておる。${move}`;
  const reason = rt.player.u.hp < rt.player.u.maxHp * .3 ? '深手じゃ' : rt.player.u.mobbed ? '囲まれた'
    : rt.player.sta < 20 ? '息を整えよ' : rt.flags.retreatMarked ? '退けとの下知じゃ'
      : rt.player.u.hp < rt.player.u.maxHp * .55 ? '傷が深い' : '敵が迫る';
  return `${reason}。${move}`;
};
// 遠くで木戸が開いても、柵を横切らせず本道から口へ案内する。
echizen.guideMarker = rt => {
  const F = rt.flags;
  if (!F.step) return 'ake';
  const gate = passGate(rt);
  if (F.echAdv || gate?.struct.alive) return 'road';
  return 'echizen-court';
};

// 越前の入口二郭だけを整える。共通の木ノ芽峠の定義や縄張りは変えない。
const courts = KINOME_PLAN.kuruwa.filter(k => k.id === 'kannon' || k.id === 'kinome_sou').map(k => {
  const x0 = Math.min(...k.poly.map(p => p[0])), x1 = Math.max(...k.poly.map(p => p[0]));
  const z0 = Math.min(...k.poly.map(p => p[1])), z1 = Math.max(...k.poly.map(p => p[1]));
  // 小郭が重なる所の八十センチ高い地面を、入口の床へ広げない。
  const y = kinomeCourtLevel(k);
  return { id: k.id, x0, x1, z0, z1, y, mouths: k.gapAt };
});

// 全郭の平場も退避に使う。境界は準備時に一度取り、探索中は数だけ読む。
const retreatCourts = KINOME_PLAN.kuruwa.map(k => ({
  x0: Math.min(...k.poly.map(p => p[0])), x1: Math.max(...k.poly.map(p => p[0])),
  z0: Math.min(...k.poly.map(p => p[1])), z1: Math.max(...k.poly.map(p => p[1])),
}));
function passRetreatDistance(x, z) {
  let d = Infinity;
  for (const c of retreatCourts) {
    d = Math.min(d, Math.hypot(Math.max(c.x0 - x, 0, x - c.x1),
      Math.max(c.z0 - z, 0, z - c.z1)));
    if (d === 0) return 0;
  }
  for (const path of KINOME_ROADS) d = Math.min(d, distToPolyline(x, z, path));
  return d;
}

// 身の回りの当時の場。天正三年八月十五日は今の九月半ば・大風雨（『信長公記』）。
// 北陸道の峠道はぬかるみ、轍と水たまり。木戸の前と郭の内ほど、倒れた槍・一揆方の白い旗・刺さった矢・折れた枝が多い。
echizen.timeslip = {
  wet: 1, dust: 0.05, trample: 0.3, debris: 1, arrows: 0.6, branches: 0.06,
  // 大風雨の暗い昼。水たまりが白い染み（雪）に見えないよう映りを落とし、泥も濡れた焦げ茶に。
  poolDim: 0.32, mudColor: 0x4a3e32,
  grass: 0x6e8a4a, grassTints: [0xffffff, 0xe0eac4, 0xc4d29c], grassH: 1.1, tallGrass: 0.85,
  flagColors: [0xece8dc, 0x24221e, 0x3a3428],
  fights: (rt) => {
    const F = rt.flags, out = [];
    for (const g of [F.gateKannon, F.gateKinome]) { const q = g?.struct?.seg; if (q) out.push([(q[0] + q[2]) / 2, (q[1] + q[3]) / 2, 30]); }
    for (const id of ['kannon', 'kinome_sou']) { const c = F.C?.kuruwa?.[id]?.centroid; if (c) out.push([c.x, c.z, 24]); }
    return out;
  },
};
// 峠口（観音丸の木戸の前）。寄せ手の来る道の向きと、道に直角の向き。配置は推定。
const ENTRY = (() => {
  const i = ROAD.findIndex(p => Math.hypot(p[0] - GATE_KANNON.x, p[1] - GATE_KANNON.z) < 1);
  const a = ROAD[Math.max(0, i - 1)], len = Math.hypot(a[0] - GATE_KANNON.x, a[1] - GATE_KANNON.z) || 1;
  const dx = (a[0] - GATE_KANNON.x) / len, dz = (a[1] - GATE_KANNON.z) / len;
  return { dx, dz, at: (d, o) => [GATE_KANNON.x + dx * d + dz * o, GATE_KANNON.z + dz * d - dx * o] };
})();
// 道の両脇の杉。林の共有の形を使い、道の上には置かない。
const ENTRY_CEDARS = [[14, 15], [14, -15], [26, 19], [26, -19], [38, 15], [38, -16]].map(([d, o]) => {
  const [x, z] = ENTRY.at(d, o);
  return { x, z, r: 3, n: 3, kind: 'sugi' };
});

echizen.world = {
  ...kinome.world,
  muddy: 0.45,   // 雨の峠道はぬかるむ（10/28）
  wetStart: 1,   // 前夜からの大風雨。開戦の時から土は濡れて暗い（乾いた黄土の一枚に見えていた。10/28）
  // おかしい所 535（12/10 クラウドわ）：277秒 本道の尾根の両脇の急な面（十五m の格子の一つで二十〜四十m 落ちる）が白い岩肌の帯に描かれ、地面の切れ目に見えた。
  //   志賀・比叡山と同じ共通の切岸の草（world_terrain.js def.cliffTurf）で、急な面にも草と根を斑に残し、雨溝と岩だけ土を見せる（形・高さ・当たりは変えない・?k535=0 で前）
  cliffTurf: /[?&]k535=0(&|$)/.test(globalThis.location?.search || '') ? 0 : 0.85,
  // 持ち場から見える右の斜面に杉と雑木の林（裸の草の斜面だった。10/28）。郭と道には木を置かない。
  // 大風雨（『信長公記』）。草木の揺れを強める。形と数は変えない。
  windStrength: 1.5,
  // 角の立つ八十面の岩でなく、丸みのある自然石の形を全画質で使う。
  roundRocks: true,
  paths: ECHIZEN_PATHS,
  // 逃げる細道を木で塞がず、里の家や谷川の当たりはそのまま読む。
  clear: (x, z) => kinome.world.clear(x, z) || peoplePathDistance(x, z) < 4,
  groves: [...(kinome.world.groves || []), ...ENTRY_CEDARS, { x: -30, z: -612, r: 9, n: 12 }, { x: -12, z: -611, r: 6, n: 7 }, { x: -50, z: -618, r: 10, n: 10 }, { x: -30, z: -630, r: 10, n: 10 },
    { x: -22, z: -597, r: 7, n: 8, kind: 'sugi' }, { x: -40, z: -592, r: 10, n: 12, kind: 'sugi' },
    // 峠の東の平場の奥（25秒で木戸を抜けた時の右手・正面の奥）も、雨に煙る杉林で閉じる（空いた灰の平らな野に見えていた。10/28）。
    { x: 45, z: -560, r: 10, n: 12, kind: 'sugi' }, { x: 72, z: -578, r: 11, n: 13, kind: 'sugi' }, { x: 66, z: -604, r: 10, n: 12, kind: 'sugi' },
    { x: 40, z: -618, r: 9, n: 10, kind: 'sugi' }, { x: 20, z: -548, r: 8, n: 9, kind: 'sugi' }, ...echizenValleyGroves(),
    // 峠の斜面の雑木（杉ばかりだった。10/29）。持ち場から木戸までの道の両肩と、木戸の先の右手。
    // 11/1：一つの輪に五本の雑木が重なり、持ち場の左手で一つの丸い塊に見えた。二本にして一本ずつの木に見せる。
    ...[[7, 15], [7, -15], [18, 25], [18, -25], [32, 27], [32, -28]].map(([d, o]) => { const [x, z] = ENTRY.at(d, o); return { x, z, r: 5, n: 2, kind: 'broad' }; }),
    { x: 28, z: -556, r: 7, n: 7, kind: 'broad' }, { x: 38, z: -540, r: 6, n: 5, kind: 'broad' }],
  valleyGroves: true,
  compactScenery: true,
  infantryWeight: true,
  groundPhoto: { dirt: 'kanegasaki', mudFromSoil: true },   // 10/30 c_ground_photo2：茶の一枚の土を戦ごとの写真（CC0）に。泥も同じ写真で絵は増やさない（林の道の落ち葉の土。金ヶ崎と同じ写真）
  noHaori: true,
  variedInfantry: true,
  variedLoanArmor: true,
  variedHeadgear: true,
  meleeGroundedFeet: true,
  contactShadows: true,
  groundedSlopeRocks: true,
  rockDrawGround: true,
  // 雨の峠を敷石に見せない。土塊の升の境で陰と凹凸を切らず、
  // 泥の窪みは踏まれた所へ絞る。既存の斑と材質を使う。
  softEarthCrust: true,
  subtleMudRelief: true,
  // 広い山へ薄めた草を道肩へ戻し、湿った裸地と群落をつなぐ。
  roadsideGrass: true,
  // 法線が曲がる道肩でも、土と草の模様の向きを保つ。
  stableSlopeGrain: true,
  // 道の留め木と根を、描く三角形の坂へ沿わせる。
  groundedPassDetails: true,
  // 推定の横板を九メートルごとに並べず、踏まれた土と道肩の根を見せる。
  noPassPlanks: true,
  curvedRockTufts: true,
  litRockTufts: true,
  variedMarch: true,
  livingSpearHedge: true,
  rearSpearSupport: true,
  reachableSpearGrip: true,
  // 門へ続く後列は、待機・移動中の長柄を立てて運ぶ。
  // 狙い・突き・受けは既存の姿へ戻し、人数と攻撃の判定は保つ。
  allySpearSpread: true,
  // 倒れた指物を坂に大きな板として残さず、共有の折れた布を使う。
  crumpledFlags: true,
  // 個別描画の遠い徒歩兵も、胴だけを浮かせず既存の軽い脚を残す。
  wholeInfantrySilhouette: true,
  // 骨入りの兵が遠目の姿へ替わる時も、草摺と臑当の間の袴を残す。
  // 脚の表示だけでは中の布が省かれる。既存の共有形へ含めて描く。
  completeCrowdLegs: true,
  // 急な谷へ大きな板の靄を立てず、地面と森に掛かる距離の霞を使う。
  groundMistScale: 0,
  // 風雨の峠に日差しの柱を足さない。開戦直後の雨量の立ち上がりにも適用する。
  noShafts: true,
  // 地図の外の山だけ霧を無視すると、雨空に灰色の板の輪郭が残る。
  // 峠の輪郭にも既存の距離の霞を掛ける。歩く山肌と縄張りは動かさない。
  passRidgeFog: true,
  // 雨空を切る遠景の幕は重ねず、歩ける山肌と空で峠を見せる。
  noPassRidges: true,
  // 道を下って近づける谷の杉も、黒い三角形で視界を塞がない。
  naturalValleyTrees: true,
  // 雨の跳ねを白い草むらのように大きく立てない。
  rainSplashScale: .4,
  // 遠い矢を太い黒棒へ拡大しない。射撃・当たり・風切りはそのまま。
  naturalArrowRain: true,
  // 胴や骨の倍率を刺さった矢へ重ねず、飛来時の長さを保つ。
  lifeSizePinnedArrows: true,
  pinnedArrowAxisScale: true,
  // 描く直前の体格変更にも、矢自身の行列更新で追従する。
  pinnedArrowRenderScale: true,
  // 本人に当たらない味方の援護射撃で、持ち場から退く案内を出さない。
  enemyArrowWarnings: true,
  // 外れ矢が門前に積もり、太い黒い破片の山に見えるのを避ける。
  // 飛んでいる矢・兵や物への当たり・兵に刺さる矢はそのまま。
  noGroundArrows: true,
  // 門の割れ木は一片ごとの木色を使い、二重の茶で黒い短冊にしない。
  naturalWoodDebris: true,
  // 坂で割れ木を水平に寝かせると、片端が浮き、反対側が土へ刺さる。
  // 着地した時だけ足元の傾きを読み、同じ破片の形を坂へ沿わせる。
  groundedWoodDebris: true,
  // 四隅の補間ではなく、目に見える土の三角形と郭の平場へ置く。
  groundDetailAt: passGroundAt,
  groundStains: true,
  // 杉の一直線の円錐を枝の段へ。既存の共有形を使い、木の数は増やさない。
  layeredNeedles: true,
  // 杉を木全体の交差した板（切り絵）へ替えず、枝房の奥行きを残す（10/28）。
  nearCedarBranches: true,
  raggedNeedles: true,
  brokenNeedleTiers: true,
  // 10/30 vis_h：杉の葉房が明るい黄緑の板の重ねに見えた（点付け）。比叡山の杉と同じ写真の葉房の作り（形・絵は共用）へそろえる。
  cedarBoughs: true, cedarBoughPitch: 1.3, cedarBoughWidth: 1.1, farCedarPitch: 1.0, keepNeedleLayers: true,
  // 画面が暗かった（点付け）。雨の峠の日と空の回り光を上げる（光の値だけ。霧の距離・見通しは変えない）。
  stormLift: 1.35,
  // 10/31 雨の日差しが真上から一様で、兵の顔と胴が平らだった。雲越しの日を斜めから当て、陰の側を残す。
  // 11/6 fixc0917_echizen（kaito「十五日は風雨なのに木の影と日の光がくっきり」）：日の光を弱め、空の明るさで照らす（影を立てない）
  stormLight: { sunI: 0.7, hemiI: 2.9, sunPos: [-70, 80, 55] },
  nightLift: 1.5,   // 観音丸を落とした後は夜（府中が焼かれた夜に峠の一揆勢が退いた）。月夜の兵が白く浮かないよう持ち上げを下限に
  // 兵だけの白い補光を止め、地面と同じ月光と篝火で照らす。人の形と材質は変えない。
  unitNightScale: 0, nightFill: .4, nightMoonMin: .5,
  // 12/31 クラウドし（K1756-69 ⑥）：峠の上の雨の夜は、共通の夜の土の沈め 0.52 と濡れが重なり、地面が一コマの六割以上で黒くつぶれた（その場で夜にした峠の上 63%）。土の沈めだけ弱める（光・霧・兵は今のまま）
  nightGroundDim: 0.2,
  unevenCrowns: true,
  // 遠景も枝の輪郭を崩し、雑木の重複頂点は一緒に動かして樹冠を裂かない。
  softFarNeedles: true,
  closedFarCrowns: true,
  // 木や据え物を置く前から、描く地面の三角形と同じ高さを読む。
  terrainTriangles: true,
  // 携帯でも足場と同じ格子を描く。粗い別の三角形が目線を覆わないようにする。
  keepTerrainGrid: true,
  // 11/6 fixc2220（critic60「峠が平らな野原に見える」）：郭と道の高さはそのまま、道から離れた左右の山肌だけを高くする。
  height(x, z) { return passSpine.call(this, x, z, passRamp.call(this, x, z, passCourtHeight.call(this, x, z) + passFlanks(x, z))); },
};
// 12/30 K1756-69（文句表 木ノ芽峠「峠の地形が壊れて見える・塀のように薄い尾根道」）：z 90〜170 の本道は真ん中371m・横16m で325〜331m（約68度）・
//   60m でまた345〜366m と、道だけが刃の形に残っていた。道の両脇の溝だけを、道から一割五分勾配（約27度）で下る面まで埋める（高い所は削らない）。?k1756k69=0 で前。
const K69 = !/[?&]k1756k69=0(&|$)/.test(globalThis.location?.search || '');
function passSpine(x, z, h) {
  if (!K69 || z <= 70 || z >= 230) return h;
  const ax = Math.abs(x);
  if (ax <= 8 || ax >= 70) return h;
  const want = passRamp.call(this, 0, z, passCourtHeight.call(this, 0, z)) - (ax - 8) * .5;
  if (want <= h) return h;
  return h + (want - h) * Math.min(1, (z - 70) / 20, (230 - z) / 30, (70 - ax) / 10);
}
// おかしい所 534（12/10 クラウドわ）：副郭から主郭への本道（x=0・z 0→88）は、z 30〜62 で五十度を超える坂（二歩で四m 上がる所も）、
// その先は主郭の高さの平らな尾根だった。携帯では地面が壁のように立ち、馬が壁を登って見えた（255〜322秒）。
// 本道の上り（郭の床の高さ→主郭の木戸の高さ）を z 0→88 の一様な坂（約三十度）にならし、道の両脇八m は道と同じ、三十二m で元の地面へ戻す（地面の格子は十五m なので一つ外の列まで坂に乗せる）。
// 二つの端の高さは元のまま（木戸・郭・柵の高さは動かない）。?k534=0 で前。
const K534 = !/[?&]k534=0(&|$)/.test(globalThis.location?.search || '');
const RAMP = { z0: 0, z1: 88, in: 8, out: 32, h0: null, h1: null };
function passRamp(x, z, h) {
  if (!K534 || z < RAMP.z0 || z > RAMP.z1) return h;
  const ax = Math.abs(x);
  if (ax >= RAMP.out) return h;
  if (RAMP.h0 === null) {
    RAMP.h0 = passCourtHeight.call(this, 0, RAMP.z0);
    RAMP.h1 = passCourtHeight.call(this, 0, RAMP.z1);
  }
  const road = RAMP.h0 + (RAMP.h1 - RAMP.h0) * (z - RAMP.z0) / (RAMP.z1 - RAMP.z0);
  const s = Math.max(0, Math.min(1, (RAMP.out - ax) / (RAMP.out - RAMP.in)));
  return h + (road - h) * s * s * (3 - 2 * s);
}
function passCourtHeight(x, z) {
    const raw = kinome.world.height.call(this, x, z);
    for (const c of courts) {
      const outside = Math.hypot(Math.max(c.x0 - x, 0, x - c.x1),
        Math.max(c.z0 - z, 0, z - c.z1));
      if (outside >= 96) continue;
      const inside = Math.min(x - c.x0, c.x1 - x, z - c.z0, c.z1 - z);
      // 平場の直前だけ元の高い道を残すと、柵際に二十メートル以上の尾根ができる。
      // 門・奥の口は格子一つ分の肩まで平らに通す。
      // 三メートル幅の土塁は十五メートルの格子で尖るので、外側だけへ広げる。
      let mouth = 1;
      for (const [mx, mz] of c.mouths) {
        const t = Math.max(0, Math.min(1, (Math.hypot(x - mx, z - mz) - 16) / 16));
        mouth = Math.min(mouth, t * t * (3 - 2 * t));
      }
      const edge = Math.sin(Math.PI * Math.min(1, outside / 36));
      const bank = 1.3 * edge * edge * mouth;
      if (inside >= 0) return c.y + bank;
      // 粗い格子でも平場から道の肩へ連続する土の斜面を作る。
      // 郭の高さと床は動かさず、二郭から離れた山・堀・他の戦には触れない。
      const reach = outside * .4;
      const graded = c.y + bank + Math.max(-reach, Math.min(reach, raw - c.y - bank));
      const t = Math.max(0, Math.min(1, (outside - 48) / 48));
      return graded + (raw - graded) * t * t * (3 - 2 * t);
    }
    return raw;
}
// 木ノ芽峠は北陸道が尾根の鞍部を越える峠（標高六百余m）。観音丸・木ノ芽峠城はその鞍部を挟む。
//   道から四十メートル・郭から九十六メートルの足場は動かさず、その外の東西の山肌を峠より高く持ち上げ、
//   峠道が両側の山に挟まれた鞍部に見えるようにする。奥の四城（z −146 より北）と北の府中への下りには掛けない。
function passFlanks(x, z) {
  // 霧の奥にしか山が無かったため、道と郭を避けて近い斜面から立ち上げる。
  const side = Math.abs(x) - 65;
  if (side <= 0 || z > -150) return 0;
  let clear = Infinity;
  for (const road of ECHIZEN_PATHS) {
    clear = Math.min(clear, distToPolyline(x, z, road));
    if (clear <= 40) return 0;
  }
  for (const c of courts) clear = Math.min(clear,
    Math.hypot(Math.max(c.x0 - x, 0, x - c.x1), Math.max(c.z0 - z, 0, z - c.z1)) - 56);
  const safe = Math.max(0, Math.min(1, (clear - 40) / 56));
  const s = Math.min(1, side / 230), sm = s * s * (3 - 2 * s);
  const n = Math.min(1, (-150 - z) / 110), nm = n * n * (3 - 2 * n);
  const crest = .82 + .18 * Math.sin(z * .013 + (x > 0 ? 1.7 : .4)) * Math.cos(z * .0071 + x * .004);
  return 150 * sm * nm * crest * safe * safe * (3 - 2 * safe);
}
Object.assign(echizen.world, {
  // K564（11/21 クラウド 越前の持ち主）：携帯は 14m より先の竹束を軽い形に（taketaba.js）。観音丸の前に一つ 4308三角の束が十四並び、六万三角を毎コマ描いていた
  tabaLite: true,
  // 11/18 K358 クラウド kaito2：本人を徒歩にすると副郭・主郭で倒れが増え、馬の速さを抑えると刻限切れが増えた（act bot）。馬はそのまま（組頭の馬・関所の5）
  // 11/18：356 行の幟の林・厚い塊（K292）は 928 行の作り直しで消えていた。ここで入れると味方の備が厚い四角になり、郭へ入る数が減って act bot が三回中一回しか達成しなかったので入れない
  // 土色だけから草の量を逆算すると、道の外まで裸の斜面になる。
  // 数は増やさず、道の肩に低い草の群落と湿った裸地を交互に残す。
  grassMix(x, z, pathDistance) {
    const edge = Math.max(0, Math.min(1, (pathDistance - 1.2) / 2.8));
    const patch = .5 + .5 * Math.sin(x * .31 + Math.sin(z * .17)) * Math.cos(z * .23);
    // 九月の大雨の峠。道の外は草の斜面（灰色の裸地の一枚に見えていた。10/28）
    return edge * (.45 + .5 * patch);
  },
  tint(x, z, h, color) {
    let d = Infinity;
    for (const road of ECHIZEN_PATHS) d = Math.min(d, distToPolyline(x, z, road));
    // 道の肩を草地へなじませ、坂に貼った一枚の板のような境を減らす。
    const t = Math.max(0, Math.min(1, (d - 5) / 6));
    const blend = t * t * (3 - 2 * t);
    // 大風雨の峠の土は水を吸って暗い。乾いた黄土の一枚に見えていた（10/28）
    color.setRGB(.30 - .08 * blend, .24 + .07 * blend, .16 + .02 * blend);
  },
});

// 写真の丸太組・板囲い・縄掛けを、小さな仕寄りの陣具に使う。
// 城の共有部品は変えず、本道と郭の中央には何も置かない。配置は推定。
// 木戸の前に逆茂木の列（道の幅だけ開ける）と、踏まれた道のぬかるみの照り。
// 逆茂木は飾りで、当たりと兵の数は変えない。水たまりは一つの形にまとめて一回で描く。
function passEntranceScenery(rt) {
  const W = rt.world, rot = Math.atan2(ENTRY.dx, ENTRY.dz), added = [];
  for (const [d, o, len] of [[10, 7.5, 5], [10, 12.8, 5], [10, -7.5, 5], [10, -12.8, 5], [17, 9, 4.5], [17, -9, 4.5]]) {
    const [x, z] = ENTRY.at(d, o), m = sakamogi(W, x, z, rot, len);
    rt.scene.add(m); added.push(m);
  }
  const parts = [], R = (k) => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  // 峠口の十一と、木戸から先の本道（観音丸を抜けて木ノ芽峠城の木戸まで）の轍の窪み。
  const spots = [];
  for (let k = 0; k < 11; k++) spots.push(ENTRY.at(2.5 + k * 2.9 + R(k) * 1.2, (R(k + 20) - .5) * (k % 3 ? 3.2 : 6)));
  const gi = ROAD.findIndex(p => Math.hypot(p[0] - GATE_KANNON.x, p[1] - GATE_KANNON.z) < 1);
  for (let i = Math.max(0, gi); i < ROAD.length - 1 && ROAD[i][1] < EXIT_KINOME[1]; i++) {
    const [ax, az] = ROAD[i], [bx, bz] = ROAD[i + 1], len = Math.hypot(bx - ax, bz - az);
    for (let u = 9; u < len; u += 24) {
      const t = u / len, j = spots.length, o = (R(j + 20) - .5) * 3;
      spots.push([ax + (bx - ax) * t - (bz - az) / len * o, az + (bz - az) * t + (bx - ax) / len * o]);
    }
  }
  for (let k = 0; k < spots.length; k++) {
    const [cx, cz] = spots[k], sx = 1.3 + R(k + 40) * 1.5, sz = .7 + R(k + 60) * .9, yaw = R(k + 80) * 3;
    const g = new THREE.CircleGeometry(1, 16), P = g.attributes.position;
    const edge = new Float32Array(P.count); edge.fill(1, 1);
    const f1 = 1 + (k % 3), f2 = 3 + (k % 2), cs = Math.cos(yaw), sn = Math.sin(yaw);
    for (let i = 0; i < P.count; i++) {
      const lx = P.getX(i), ly = P.getY(i), a = Math.atan2(ly, lx);
      const m = i ? 1 + Math.sin(a * f1 + k) * .22 + Math.sin(a * f2 + k * 2) * .1 : 0;
      const px = lx * m * sx, pz = -ly * m * sz;   // 上から見て表になる向きへ
      const x = cx + px * cs - pz * sn, z = cz + px * sn + pz * cs;
      P.setXYZ(i, x, drawGroundAt(W, x, z) + .03, z);
    }
    g.setAttribute('puddleEdge', new THREE.BufferAttribute(edge, 1));
    g.deleteAttribute('uv'); g.computeVertexNormals(); parts.push(g);
  }
  const geo = mergeGeometries(parts); for (const g of parts) g.dispose();
  // 法線は上向きにそろえ、空と雨雲を鈍く映す。縁は泥色へ移して透かす。
  const n = geo.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  const mat = new THREE.MeshPhongMaterial({ color: 0x2c302f, emissive: 0x111417, shininess: 90, specular: 0x7d8684,
    transparent: true, opacity: .78, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute float puddleEdge; varying float vPuddleEdge;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vPuddleEdge = puddleEdge;');
    sh.fragmentShader = 'varying float vPuddleEdge;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float mudEdge = smoothstep(0.45, 0.9, vPuddleEdge);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.12, 0.1, 0.075), mudEdge);
        diffuseColor.a *= 1.0 - smoothstep(0.7, 1.0, vPuddleEdge);`)
      .replace('#include <specularmap_fragment>', '#include <specularmap_fragment>\n specularStrength *= 1.0 - mudEdge;');
  };
  const pools = new THREE.Mesh(geo, mat);
  pools.name = 'passEntryPools';
  pools.receiveShadow = true; pools.renderOrder = 1;
  rt.scene.add(pools);
  const dispose = rt.dispose;
  rt.dispose = function (...args) {
    rt.scene.remove(pools); geo.dispose(); mat.dispose();
    for (const m of added) rt.scene.remove(m);
    return dispose.apply(this, args);
  };
}

// 観音丸の木戸の内脇に、木戸を見張る井楼を一つ。
const ECH_GATE = { value: new THREE.Vector3(1e6, 1e6, 0) };
function passFortScenery(rt) {
  const F = rt.flags, W = rt.world, zone = F.C?.kuruwa?.kannon, q = F.gateKannon?.struct?.seg;
  if (!zone?.centroid || !q) return;
  const gx = (q[0] + q[2]) / 2, gz = (q[1] + q[3]) / 2, cx = zone.centroid.x, cz = zone.centroid.z;
  ECH_GATE.value.set(gx, gz, 46);
  // 10/31 点付け：木戸が小さく（三メートル）、兵に隠れて写らなかった。見た目の門構えと扉だけ一回り大きく（当たりの幅は変えない）。
  { const G = F.gateKannon, S = 1.55;
    if (G.frame) { G.frame.scale.set(S, 1.5, 1.2); G.frame.updateMatrixWorld(true); }
    if (G.mesh) { G.mesh.scale.set(S, 1.45, 1); G.mesh.updateMatrixWorld(true); } }
  const dx = cx - gx, dz = cz - gz, len = Math.hypot(dx, dz) || 1, ux = dx / len, uz = dz / len;
  // 井楼は木戸の内脇。郭の内で道の芯から十メートル外す。
  for (const side of [1, -1]) {
    // 木戸から郭の奥へ抜ける兵の筋を塞がないよう、塀際（芯から十七メートル）に寄せる。
    const x = gx + ux * 7 + uz * side * 17, z = gz + uz * 7 - ux * side * 17;
    if (!zone.test(x, z)) continue;
    rt.scene.add(yagura(W, x, z, { kind: 'seiro', rot: Math.atan2(ux, uz) }));
    break;
  }
  // 11/4 p100_echizen（kaito AA・AF・AP9・AV4）：近づける所の見せかけの軍勢（木戸の奥の遠景の一揆勢・郭の中の作り物の乱戦・持ち場脇の味方の塊）は置かない。
  //   木戸の前と郭の中には本物の兵だけを立てる（打って出た一揆勢・観音丸城の守兵・織田の先手）。
  // 木戸は共通の部品（kido の冠木門）のまま門構えを一回り大きく見せる（扉は破れて飛ぶ形を保つ）。当たり・口の幅・耐久は元のまま。
  for (const g of [F.gateKannon, F.gateKinome]) {
    if (g?.frame) g.frame.scale.set(1.3, 1.35, 1.3);
  }
}

// 10/30 vis_h（点付け：杉が板の重ね・画面が暗い）。
// 杉の写真の葉房は比叡山と同じく暗い深緑へ沈め、房の根元ほど暗くして、明るい黄緑の板の均一さを崩す（絵・形・描く回数は増やさない）。
// 雨の峠の写しの露出を少し上げる（光の値だけ）。
function passCedarAndLight(rt) {
  const W = rt.world;
  for (const m of new Set((W.treeMeshes || []).map((t) => t.material).flat())) {
    const kind = m?.userData?.leafPhoto;
    if (!m?.color || (kind !== 'cedar' && kind !== 'broad') || m.userData.passDeep) continue;
    m.userData.passDeep = true;
    // 道脇の雑木の写真の葉も、雨の峠では明るい黄緑の板に浮いた。杉ほどではなく沈める。
    // 写真の読込完了時に材質の色が設定し直されるため、峠の掛け色は描く処理へ残す。
    // 読込の前後で葉が黄緑へ戻らず、共有の写真や他の戦の材質も変えない。
    const tint = kind === 'cedar' ? 'vec3(0.56, 0.62, 0.56)' : 'vec3(0.66, 0.68, 0.6)';
    const prev = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = function (sh, r) {
      prev.call(this, sh, r);
      sh.fragmentShader = sh.fragmentShader.replace('#include <alphamap_fragment>', `#include <alphamap_fragment>
        #ifdef USE_MAP
        { float pk = 0.56 + 0.4 * smoothstep(0.1, 0.8, abs(vMapUv.y - 0.5) * 2.0) + 0.08 * sin(vMapUv.x * 23.0 + vMapUv.y * 17.0);
          diffuseColor.rgb *= pk * vec3(0.86, 0.9, 0.92) * ${tint}; }
        #endif`);
    };
    m.customProgramCacheKey = () => key + '|passDeep';
    m.needsUpdate = true;
  }
  if (!W.passLookOf) {
    const lookOf = W.passLookOf = W.lookOf.bind(W);
    W.lookOf = (key) => { const L = lookOf(key); if (key === 'storm' && L.grade) L.grade.exposure *= 1.18; return L; };
    if (W.timeKey) W.setTime(W.timeKey);
  }
}

function passCampScenery(rt) {
  const W = rt.world, sites = [];
  const roadDistance = (x, z) => {
    let d = Infinity;
    for (const path of ECHIZEN_PATHS) d = Math.min(d, distToPolyline(x, z, path));
    return d;
  };
  const proposed = [[-80, -554, .2], [36, -128, -.3], [-30, -3, .1], [-26, 182, -.2]];
  // 陣幕と竹束まで含む足元を回転後の座標で調べる。
  // 中心だけ平らでも、道肩の斜面へ柱や幕の裾を浮かせない。
  const siteHeight = (x, z, rot) => {
    const sn = Math.sin(rot), cs = Math.cos(rot);
    let low = Infinity, high = -Infinity;
    for (let dx = -2; dx <= 4; dx++) for (let dz = -2; dz <= 4; dz++) {
      const y = W.heightAt(x + dx * cs + dz * sn, z - dx * sn + dz * cs);
      if (!Number.isFinite(y)) return null;
      low = Math.min(low, y); high = Math.max(high, y);
    }
    return high - low <= .2 ? high : null;
  };
  // 麓の荷解き場は、急坂と川を避けて道肩の平らな所を二つだけ探す。
  for (const z of [-805, -733]) {
    for (const x of [13, -13, 18, -18]) {
      if (roadDistance(x, z) < 10) continue;
      const rot = x > 0 ? -.4 : .4;
      if (siteHeight(x, z, rot) === null) continue;
      proposed.push([x, z, rot]); break;
    }
  }
  for (const [x, z, rot] of proposed) {
    if (roadDistance(x, z) < 9 || NAKA.list.some(I => {
      const lv = I.levels[0];
      return Math.abs(x - I.x) < lv.w / 2 + 6 && Math.abs(z - I.z) < lv.d / 2 + 6;
    })) continue;
    const y = siteHeight(x, z, rot);
    if (y === null) continue;
    sites.push({ x, z, rot, y });
  }
  if (!sites.length) return;
  const core = [], detail = [], dummy = new THREE.Object3D(), color = new THREE.Color();
  const box = new THREE.BoxGeometry(1, 1, 1);
  const pole = new THREE.CylinderGeometry(1, 1, 1, 6);
  const ring = new THREE.TorusGeometry(1, .045, 3, 8);
  const place = (list, source, tint, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => {
    const g = source.clone().toNonIndexed();
    dummy.position.set(x, y, z); dummy.scale.set(sx, sy, sz); dummy.rotation.set(rx, ry, rz);
    dummy.updateMatrix(); g.applyMatrix4(dummy.matrix);
    color.setHex(tint);
    const a = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) { a[i] = color.r; a[i + 1] = color.g; a[i + 2] = color.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); list.push(g);
  };
  // 開いた片流れの陣小屋。雨を落とす板屋根と、裏の葦簀だけにする。
  for (const x of [-1.5, 1.5]) for (const z of [-1.2, 1.2]) {
    const h = z < 0 ? 2.1 : 1.65;
    place(core, pole, 0x554534, x, h / 2 - .12, z, .085, h + .24, .085);
    place(detail, ring, 0x8c7955, x, h - .2, z, .11, .11, .11, Math.PI / 2);
  }
  for (let i = 0; i < 9; i++) {
    place(core, box, i % 3 ? 0x635440 : 0x78674e, -1.6 + i * .4, 1.94, 0,
      .405, .055, 2.85, .185);
    place(detail, box, 0x443a2d, -1.6 + i * .4, 1.96, 0, .025, .018, 2.8, .185);
  }
  place(core, box, 0x777052, 0, .8, 1.2, 3, 1.4, .045);
  for (let i = 0; i < 20; i++)
    place(detail, pole, i % 2 ? 0x92845c : 0x6c6847, -1.43 + i * .15, .8, 1.23, .025, 1.42, .025);
  // 道へ張り出さない短い陣幕。裾を落とし、折れと縫い目を形で残す。
  const cloth = new THREE.PlaneGeometry(4.2, 1.25, 12, 3), p = cloth.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    p.setXYZ(i, x, y - .1 * Math.cos(x * 1.5), .08 * Math.sin(x * 8) + .07 * Math.sin(x * 2 + y));
  }
  cloth.computeVertexNormals();
  place(core, cloth, 0xb5ad8d, .3, 1, 3, 1, 1, 1);
  for (const x of [-1.8, .3, 2.4]) {
    place(core, pole, 0x5c503a, x, .85, 3, .045, 1.9, .045);
    place(detail, box, 0x776c51, x, 1, 2.96, .018, 1.12, .012);
  }
  // 勢力の分からない無地の飾り旗は置かず、軍勢の家紋の旗だけを残す。
  // 竹束の予備。竹の節・切り口・二段の縄は近い時だけ描く。
  for (let b = 0; b < 2; b++) {
    const bx = 2.5 + b * .75;
    place(core, pole, 0x777553, bx, .88, 1, .28, 1.8, .28, 0, 0, -.08);
    for (let j = 0; j < 7; j++) {
      const a = j * Math.PI * 2 / 7, x = bx + Math.cos(a) * .25, z = 1 + Math.sin(a) * .25;
      place(detail, pole, j % 2 ? 0x999269 : 0x73764d, x, .88, z, .055, 1.8 - j % 3 * .06, .055);
      for (const y of [.4, 1.05, 1.65]) place(detail, pole, 0xa19a71, x, y, z, .06, .035, .06);
      place(detail, pole, 0xb7a47b, x, 1.79 - j % 3 * .06, z, .038, .012, .038);
    }
    for (const y of [.48, 1.3]) place(detail, ring, 0x746044, bx, y, 1, .32, .32, .32, Math.PI / 2);
  }
  // 雨除けの下の炊事釜と薪。風雨なので野外の大きな炎や土埃は足さない。
  place(core, pole, 0x292a25, -.6, .33, .3, .3, .45, .3);
  place(detail, ring, 0x48483c, -.6, .57, .3, .31, .31, .31, Math.PI / 2);
  for (let i = 0; i < 8; i++)
    place(detail, pole, i % 2 ? 0x534334 : 0x746046, .6 + i % 4 * .17, .1 + Math.floor(i / 4) * .15, .6,
      .075, .85, .075, Math.PI / 2, i * .12);
  for (let i = 0; i < 3; i++) {
    place(core, pole, 0x978363, .2 + i * .55, .3, -.7, .24, .55, .24, 0, 0, Math.PI / 2);
    for (const x of [-.15, .15]) place(detail, ring, 0x6c6047, .2 + i * .55 + x, .3, -.7, .245, .245, .245, 0, Math.PI / 2);
  }
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const meshes = [];
  for (const [parts, far] of [[core, 140], [detail, 48]]) {
    const geo = mergeGeometries(parts), mesh = new THREE.InstancedMesh(geo, mat, sites.length);
    for (let i = 0; i < sites.length; i++) {
      const s = sites[i];
      dummy.position.set(s.x, s.y, s.z); dummy.rotation.set(0, s.rot, 0); dummy.scale.setScalar(1);
      dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true; mesh.receiveShadow = true;
    W.viewCull([mesh], 0, far, false); rt.scene.add(mesh); meshes.push(mesh);
    for (const g of parts) g.dispose();
  }
  for (const g of [box, pole, ring, cloth]) g.dispose();
  // 雨除けの釜から細く流れる炊煙。全地点で一束、各三粒だけ。
  // 時刻は描く時に渡し、毎コマの作り直しや粒ごとの計算はしない。
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d'), gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  gradient.addColorStop(0, 'rgba(220,220,210,0.5)'); gradient.addColorStop(1, 'rgba(220,220,210,0)');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 32, 32);
  const smokeTex = new THREE.CanvasTexture(canvas), smokeGeo = new THREE.BufferGeometry();
  const positions = [], phases = [];
  for (const s of sites) for (let i = 0; i < 3; i++) {
    positions.push(s.x - .6 * Math.cos(s.rot) + .3 * Math.sin(s.rot), s.y + .6,
      s.z + .6 * Math.sin(s.rot) + .3 * Math.cos(s.rot));
    phases.push(i / 3 + sites.indexOf(s) * .17);
  }
  smokeGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  smokeGeo.setAttribute('passPhase', new THREE.Float32BufferAttribute(phases, 1));
  const smokeMat = new THREE.PointsMaterial({ map: smokeTex, color: 0xa7a89c, size: .8,
    transparent: true, opacity: .18, depthWrite: false });
  const clock = { value: 0 };
  smokeMat.onBeforeCompile = shader => {
    shader.uniforms.passTime = clock;
    shader.vertexShader = 'uniform float passTime; attribute float passPhase; varying float passSmokeAlpha;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float age = fract(passTime * 0.24 + passPhase);
        transformed += vec3(age * 2.8, age * 1.35, -age * 1.2);
        passSmokeAlpha = sin(age * 3.14159);`).replace('#include <project_vertex>', `#include <project_vertex>
        passSmokeAlpha *= 1.0 - smoothstep(36.0, 55.0, length(mvPosition.xyz));`);
    shader.fragmentShader = 'varying float passSmokeAlpha;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= passSmokeAlpha;');
  };
  const smoke = new THREE.Points(smokeGeo, smokeMat);
  smokeGeo.computeBoundingSphere(); smokeGeo.boundingSphere.radius += 4;
  smoke.onBeforeRender = () => { clock.value = rt.t; };
  rt.scene.add(smoke);
  const dispose = rt.dispose;
  rt.dispose = function (...args) {
    rt.scene.remove(smoke); smokeGeo.dispose(); smokeMat.dispose(); smokeTex.dispose();
    for (const m of meshes) { rt.scene.remove(m); m.geometry.dispose(); m.dispose(); }
    mat.dispose();
    return dispose.apply(this, args);
  };
}

// 11/6 fixc2103_echizen（kaito「観音丸の守り手が塀の内・櫓から撃ってこない」城攻めの決まり）：観音丸の今の塀を狭間に借り、
//   木戸へ寄せる先手と本人へ鉄砲と矢を射かける（共通の城攻め部品 siege_kit。兵も塀も足さない。竹束と塀の陰は当たらない）。郭が落ちるまで。
echizen.siegeKit = (rt) => {
  const s = rt.flags.gateKannon?.struct?.seg;
  if (!s) return null;
  return {
    plan: { x: (s[0] + s[2]) / 2, z: (s[1] + s[3]) / 2, rot: Math.PI, W: 20, yokoya: false, moat: false, kirigishi: 0, umadashi: false, sakamogi: false, shiyori: false },
    build: { team: 1, gate: false, walls: false, bridge: false, umadashi: false, sakamogi: false, shiyori: false, heads: true,
      fire: { hurt: .3, near: 90, close: 26, base: .9, peak: 3.2, arrows: .5, needMen: true } },
    borrow: { r: 75, name: '観音丸城' },   // 撃つのは塀の近くに逃げずに残る守兵がいる間だけ（needMen）。落ちた後は皆退くので止む
  };
};

// 木戸前の下知は、味方だけの討取りや三十秒の時計では済ませない。
// 敵を味方が討ち切った時も、本人が木戸を打てば進める。
const EC_OK_OFF = typeof location !== 'undefined' && /[?&]k1225eok=0\b/.test(location.search);
function ecOpenOk(rt) {
  const F = rt.flags, g0 = F.roadGuards?.[0], k = F.echOpenKills || 0;
  return EC_OK_OFF || F.echOpenOk || k >= 2 || (k >= 1 && (!g0 || g0.aliveNominal() <= 0)) || rt.t >= 60;
}
echizen.assault = function (rt) {
  if (!rt.flags.echOpeningHit) return;
  if (!rt.flags.step && !ecOpenOk(rt)) return;   // 12/25 07:00 UTC 越前の持ち主（下の ok1 と同じ。木ノ芽の十六秒・三十秒の呼びもここで止める）
  return kinome.assault.call(this, rt);
};

// 12/25 クラウド 越前の持ち主（重さ）：K697 の写し（侍・足軽・小袖と僧の立ち姿と座り姿の近い・遠い）を戦の初めに一つずつ先に作る（CACHE に先に入るだけ・形は同じ）
function ecWarmTick(rt) {
  const F = rt.flags; F._ecKw = F._ecKw || new Set();
  if (rt.over || (rt.t || 0) > 120) return;
  let built = false, left = 0;
  if ((rt.t || 0) >= 4 && !(rt.army?.spawnJobs && rt.army.spawnJobs.length)) {
    for (const look of [{ tier: 1 }, {}, { sohei: true }]) {
      if (built) break;
      const D = k1345Kind(look, null); if (!D || !D.lod || (look.sohei && D.key !== 't') || (look.tier && D.key !== 's')) { left++; continue; }
      let far = D.lod.length - 1; for (let i = 1; i < D.lod.length; i++) { const gg = D.lod[i]; if ((gg.index ? gg.index.count : gg.attributes.position.count) / 3 <= 3500) { far = i; break; } }
      for (const sit of [false, true]) for (const lv of [0, far]) {
        const key = D.key + lv + (sit ? 'q' : ''); if (built || F._ecKw.has(key)) continue;
        const R0 = Math.random; let x = 0x4ec1 + F._ecKw.size;
        Math.random = () => ((x = (Math.imul(x, 1103515245) + 12345) >>> 0) / 4294967296);
        try { k1345Geo(D, lv, sit); } catch (e) { /* 戦の中で作る */ } finally { Math.random = R0; }
        F._ecKw.add(key); built = true;
      }
    }
    if (!built && !left) return;
  }
  rt.after(0.5, () => ecWarmTick(rt));
}
// 1/02 クラウド 持ち主：kinome（台帳 12/28 の【未】塀越しに止まる波の根＝兵ごとの moveTo）：波に focus（本人）が付くと army_think.js 1338 が
//   兵ごとに本人の点へまっすぐ歩かせ、本人が郭（観音丸ほか）の中だと柵に当たって二十〜三十秒止まっていた（act bot 携帯 0314 の三波目 22m・討0・了着）。
//   皆が通る一か所＝army.doorVia（本能寺・一宮と同じ口）に、兵と相手の間に柵がある時だけ、相手（または兵）の居る郭の口（gapAt の外四m・内四m）と
//   角の外四m を辿る一番短い道の一つ目の点を返す。兵・人数・強さ・出所は同じ・兵を消さない・移さない。一人 0.4 秒に一度（viaDoor）。?k0102dv=0 で前
// 1/02 05:30 既定を入に戻す（塀の場の試しで柵止 波あたり 切 5/9 → 入 1/10・重さの帳は下の紙）。?k0102dv=0 で前
const EC_DV_OFF = /[?&]k0102dv=0\b/.test(globalThis.location?.search || '');
const EC_DV_SP_OFF = /[?&]k0102dvs=0\b/.test(globalThis.location?.search || '');   // 口の点の散らし（1/02 05:35）を切って前
const EC_DV_K = KINOME_PLAN.kuruwa.filter((k) => k.gapAt?.length && k.poly?.length >= 3).map((k) => {
  const cx = k.poly.reduce((s, p) => s + p[0], 0) / k.poly.length, cz = k.poly.reduce((s, p) => s + p[1], 0) / k.poly.length;
  const nodes = [];
  // 1/02 05:35 クラウド 持ち主：kinome（?k0102dv=1 の act bot 0342-2 の 212 秒・0504 on3 の 176 秒：東尾根の伏せ勢 十九人が同じ口の点へ寄って一点に重なった。
  //   ?k0102dv 切の六本では出ず）：点ごとに散らす向き（口は柵に沿う横・角は外へ）を持たせ、兵ごとの散らし（-0.5〜0.5）で口の幅（三m）の内にばらす
  for (const [x, z] of k.poly) { const l = Math.hypot(x - cx, z - cz) || 1; nodes.push({ x: x + (x - cx) / l * 4, z: z + (z - cz) / l * 4, y: 0, sx: (x - cx) / l * 3, sz: (z - cz) / l * 3, out: 1 }); }
  for (const [x, z] of k.gapAt) { const l = Math.hypot(x - cx, z - cz) || 1, nx = (x - cx) / l, nz = (z - cz) / l; nodes.push({ x: x + nx * 4, z: z + nz * 4, y: 0, sx: -nz * 2.4, sz: nx * 2.4 }, { x: x - nx * 4, z: z - nz * 4, y: 0, sx: -nz * 2.4, sz: nx * 2.4 }); }
  return { poly: k.poly, nodes, vis: null };
});
function ecDoorVia(rt, u, to) {
  const A = rt.army;
  if (!u?.pos || !to || !A?.wallBetween || !A.wallBetween(u.pos, -1, to)) return null;
  const ks = EC_DV_K.filter((k) => ecInPoly(k.poly, to.x, to.z) || ecInPoly(k.poly, u.pos.x, u.pos.z));
  if (!ks.length) return null;
  const N = [];
  for (const k of ks) {
    if (!k.vis) {   // 郭の中の点どうしの見通しは変わらないので、初めの一度だけ数える（柵が破れて開いた後は通れる所が増えるだけ）
      k.ok = k.nodes.map((q) => !rt.world?.walkable || rt.world.walkable(q.x, q.z));
      k.vis = k.nodes.map((a, i) => k.nodes.map((b, j) => i !== j && k.ok[i] && k.ok[j] && !A.wallBetween(a, -1, b)));
    }
    k.nodes.forEach((q, i) => { if (k.ok[i]) N.push(q); });
  }
  const n = N.length, d = new Float64Array(n).fill(Infinity), done = new Uint8Array(n);
  const pair = (a, b) => { for (const k of ks) { const i = k.nodes.indexOf(a), j = k.nodes.indexOf(b); if (i >= 0 && j >= 0) return k.vis[i][j]; } return !A.wallBetween(a, -1, b); };
  for (let i = 0; i < n; i++) if (!A.wallBetween(N[i], -1, to)) d[i] = Math.hypot(N[i].x - to.x, N[i].z - to.z);
  for (;;) {   // 相手から辿る（点は多くて十数）
    let i = -1;
    for (let k = 0; k < n; k++) if (!done[k] && d[k] < Infinity && (i < 0 || d[k] < d[i])) i = k;
    if (i < 0) break;
    done[i] = 1;
    for (let k = 0; k < n; k++) if (!done[k]) { const v = d[i] + Math.hypot(N[k].x - N[i].x, N[k].z - N[i].z); if (v < d[k] && pair(N[i], N[k])) d[k] = v; }
  }
  const R = EC_DV_SP_OFF ? 0 : (u._dvR ??= Math.random() - 0.5), P = u._dvP || (u._dvP = { x: 0, y: 0, z: 0 });   // 兵ごとに一度だけ決める散らし・点は兵ごとに一つを使い回す（毎回 new しない）
  let best = -1, bd = Infinity;
  for (let i = 0; i < n; i++) {
    if (d[i] === Infinity) continue;
    const r = N[i].out ? R + 0.5 : R;
    P.x = N[i].x + (N[i].sx || 0) * r; P.z = N[i].z + (N[i].sz || 0) * r;   // この兵の寄る所（口の幅の内・角の外）
    const dd = Math.hypot(P.x - u.pos.x, P.z - u.pos.z);
    if (dd < 1.5) continue;   // 着いた点は次の点へ
    const v = dd + d[i];
    if (v < bd && !A.wallBetween(u.pos, -1, P)) { bd = v; best = i; }
  }
  if (best < 0) return null;
  rt.flags._ecDvN = (rt.flags._ecDvN || 0) + 1;   // 口へ回した回数（記録だけ）
  const r = N[best].out ? R + 0.5 : R;
  P.x = N[best].x + (N[best].sx || 0) * r; P.z = N[best].z + (N[best].sz || 0) * r;
  return P;
}
echizen.setup = function* (rt) {   // K112：木ノ芽の setup の段を yield* で回す（battle.js finishBuild）
  if (!EC_DV_OFF && !rt.army.doorVia) rt.army.doorVia = (u, to) => ecDoorVia(rt, u, to);
  // 11/19 04:30 クラウド echizen 持ち主（act bot 0415-2：506秒で本人の討ち取り7・味方の討ち取り167＝「斬り合う相手が少ない」）：本人が命の四分の一を削った兵は、
  //   味方の組がとどめでも本人の手柄（小谷・今福・関ヶ原と同じ def.heroAssist・army_combat.js heroAssistAll）
  rt.army.heroAssistAll = true;
  const damage = rt.army.damage;
  rt.army.damage = function (target, amount, source, options) {
    const hp = target?.hp;
    const result = damage.call(this, target, amount, source, options);
    const elite = rt.flags.echElite;
    if (elite && !elite.done && source === rt.player.u && target?.group === elite.g && target.hp < hp)
      elite.foughtAt ??= rt.t;
    const chase = rt.flags.echFuchu;
    if (chase?.s === 1 && source === rt.player.u && target?.group === chase.g && target.hp < hp)
      chase.foughtAt ??= rt.t;
    if (!rt.flags.step && source === rt.player.u && target?.team === 1 && target.hp < hp &&
        (target === rt.flags.gateKannon?.struct || target.group === rt.flags.gateSally?.real ||
         target.group === rt.flags.roadGuards?.[0]?.real)) {
      rt.flags.echOpeningHit = true;
      if (hp > 0 && !(target.hp > 0) && !target.isStruct) rt.flags.echOpenKills = (rt.flags.echOpenKills || 0) + 1;
    }
    // 郭に立つだけでは、四十秒後に守兵を退かせる時計を始めない。
    // 本人がその郭の守兵へ実際に一撃を当てた事を記録する。
    if (source === rt.player.u && target?.team === 1 && !target.isStruct && target.hp < hp &&
        rt.flags.defenders?.some(b => b.real === target.group)) {
      for (const key of PASS_COURTS) {
        if (rt.flags.C?.kuruwa?.[key]?.test(target.pos.x, target.pos.z)) rt.flags['breachHit_' + key] = true;
      }
    }
    return result;
  };
    // 12/12 15時 クラウド 越前の持ち主（act bot --mobile 描かず 1528：観音丸の郭の段 55・57秒に「塀の裏の城方の鉄砲衆」（K826・塀越しで斬れない）が十二〜三十m から一発十八を重ね、
    //   鉄砲65・足軽49 で64秒に倒れた〔失〕）：信貴山・岩石城と同じ手で、塀の裏の鉄砲衆の本人への当たりは五秒の内に合わせて八まで。越えた分は一割
    //   （撃つ数・音・煙・怯み・味方への当たりは同じ）。返り値と、内で減った命の両方を締める。?k1212ecg=0 で前
    if (!(typeof location !== 'undefined' && /[?&]k1212ecg=0\b/.test(location.search))) { const P = rt.player, td = P.takeDamage; P.takeDamage = function (a, s) {
      const k826 = s?.group?.k826 && this.u.hitKind === 'gun', hp0 = this.u.hp; let tk = td.call(this, a, s);
      if (k826 && tk > 0) {
        const w = rt.flags._k826w || (rt.flags._k826w = { t: -1e9, sum: 0 });
        if (rt.t - w.t > 5) { w.t = rt.t; w.sum = 0; }
        const lost = Math.max(0, hp0 - this.u.hp) || tk, room = Math.max(0, 8 - w.sum), keep = Math.min(lost, room) + Math.max(0, lost - room) * 0.1;
        if (this.u.alive && hp0 - this.u.hp > keep) this.u.hp = Math.min(this.u.maxHp, hp0 - keep);
        w.sum += keep; tk = Math.min(tk, keep);
      }
      return tk;
    }; }
    { const P = rt.player, td = P.takeDamage, k = rt.def.cutFloor; P.takeDamage = function (a, s) { const m = this.u.hitKind === 'gun' || this.u.hitKind === 'arrow'; const d = td.call(this, a, s); if (m && d > 0 && !rt.flags.step) return d * 0.35;   /* 11/9：開戦の木戸前で塀の上の鉄砲・弓に三十秒で討たれていた（遊び手の bot）。木戸前の間だけ矢玉を軽く */ const hp = rt.flags.SZ?.byId?.kinome_hon?.pos, honNear = hp && (Math.hypot(this.u.pos.x - hp.x, this.u.pos.z - hp.z) < 40 || ecHonGateNear(this.u.pos)); const fp = rt.flags.SZ?.byId?.kinome_fuku?.pos, fukuNear = fp && Math.hypot(this.u.pos.x - fp.x, this.u.pos.z - fp.z) < 40; const kanNear = [['kannon', GATE_KANNON], ['kinome_sou', GATE_KINOME]].some(([id, gp]) => { const z = rt.flags.SZ?.byId?.[id]; return z && z.owner !== 'friend' && (z.test(this.u.pos.x, this.u.pos.z) || gp && Math.hypot(this.u.pos.x - gp.x, this.u.pos.z - gp.z) < 30); }); if (m && d > 0 && (fukuNear || kanNear || honNear && !EC_HB_OFF)) return d * 0.6;   /* 11/18 クラウド02：副郭の弓衆の矢（一本11）で232秒に倒れた。副郭の40m内の矢を六割 */ return s && !s.isStruct && !m && d > 0 ? d * k * (honNear ? 0.45 : kanNear ? 0.55 : 1) * (rt.flags._ecSurrT > rt.t ? 0.5 : 1) : d; }; }   /* 11/17 20:55 クラウド02：kaito の直しで同時に打つ敵が四人に戻り、観音丸の郭で囲まれて94秒で倒れた（act bot 1/3）。観音丸・惣郭（木戸内で151秒にも）を取るまでその35m内の刃を五割五分（78秒で倒れた回も）。主郭の40m内は四割五分（22:25 主郭の守り二十八人に494秒で倒れた） */   // 11/1：刃の一太刀を def.cutFloor 倍に（共通の一太刀五割・六割は変えず、この戦だけ）。11/18 クラウド02：主郭の40m内はさらに六割（主郭の守り三十六人の床の一太刀15が2〜3秒おきに入り act bot が倒れた。組の倍率は床に効かない）
    // 12/24 08:45 UTC クラウド 越前の一時間の持ち主（act bot --mobile POSLOG 0831 の 443〜466秒：西光寺真敬の殿を崩した後の峠道の追い（fuchu.js）で、
    //   踏みとどまる「崩れた一揆勢」十二人（士気百・崩れない）に息6 のまま囲まれ、刃の一太刀十五が一秒に二つ入り二十三秒で命 110→0〔失〕★★）：
    //   崩れた残りの衆（飢えと疲れの末の念仏の踏みとどまり）の刃の本人への当たりだけ六割に（数・寄せ・味方への当たりは同じ。返り値と内で減った命の両方を締める・?k1224efd=0 で前）
    if (!(typeof location !== 'undefined' && /[?&]k1224efd=0\b/.test(location.search))) { const P = rt.player, td = P.takeDamage; P.takeDamage = function (a, s) {
      const hp0 = this.u.hp, blade = !(this.u.hitKind === 'gun' || this.u.hitKind === 'arrow'), tk = td.call(this, a, s);
      if (!(tk > 0) || !blade || s?.group !== rt.flags.echFuchu?.g) return tk;
      const keep = tk * 0.6;
      if (this.u.alive && hp0 - this.u.hp > keep) this.u.hp = Math.min(this.u.maxHp, hp0 - keep);
      return keep;
    }; }
  // 資料本の足軽：黒褐色の貸し胴と草摺、赤茶の漆の陣笠。金色の総具足にはしない。
  // 既存の陣笠・桶側胴・素懸威を共用し、兵・形・材質の種類を増やさない。
  const addUnit = rt.army.addUnit;
  yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
  const armors = [0x302820, 0x3d2a23, 0x272522], hats = [0x602d24, 0x422c24, 0x292522];
  rt.army.addUnit = function (group, options) {
    if (['ashigaru', 'bow', 'gun'].includes(options.type) && !options.sohei && !options.name) {
      const v = group.initial % 3;
      options = { ...options, armor: armors[v], hat: 'jingasa', hatColor: hats[v],
        doStyle: v === 1 ? 'sugake' : 'okegawa', kote: 3, sode: false };
    }
    if (options.name === '阿波賀三郎') options = { ...options, flagScale: 2.2 };
    return addUnit.call(this, group, options);
  };
  // 長い戦名の最後の一文字だけが次の行へ落ちないよう、越前の札だけ整える。
  const layout = document.createElement('style');
  yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
  layout.textContent = `
  /* K365 クラウド（act bot 874×402）：行き先の印の字の札（208×116）が上の中央の知らせ（.cc）に重なった。字は出さず印だけ（kaito 10/23 字は使わない） */
  #hud.echizen #goal-sign .gs-tag span { display:none !important; }
  /* 同じ bot：上の縁に寄った行き先の印（42×86〜114）が上の中央の知らせ（.cc・y 8〜38）に重なった。知らせを印の下（128px）へ下げる */
  html:root body #hud.echizen #center-call#center-call { top:calc(128px + env(safe-area-inset-top,0px)) !important; }
  /* 11/28 クラウド 越前の持ち主（act bot 874×402 の二本：100・180秒）：下げた知らせ（.cc.blue・y128〜160）に郭を取った印 #cp-clear（96×96・y123〜）が重なった。知らせが出ている間は印を隠す（知らせが同じ事を伝える） */
  html:root body #hud:has(#h-prog[data-battle="echizen"]):has(#center-call .cc.blue) #cp-clear { visibility:hidden !important; }
  /* 負傷は画面の縁だけで知らせ、雨空と戦場の色を覆わない。 */
  body:has(#hud.echizen) #vignette.hurt,
  body:has(#hud.echizen) #vignette.dying {
    animation:none !important; background:none !important;
    box-shadow:inset 0 0 28px rgba(110,34,24,.25) !important;
  }
  /* 掛矢の札は字を消し、掛矢の形だけの釦にする（10/29 採点「打つ 長押し」）。押す・長押しの働きと進み具合の帯は残す。 */
  html body #hud.echizen #prompt[data-action="打つ"] [data-work] > :is(span, small) { display:none !important; }
  html body #hud.echizen #prompt[data-action="打つ"] [data-work] { min-width:56px !important; min-height:56px !important; }
  html body #hud.echizen #prompt[data-action="打つ"] [data-work]::before { content:''; display:block; width:40px; height:40px; margin:0 auto; background:center / contain no-repeat url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Cpath d='M9 35L24 16' stroke='%2314120f' stroke-width='7' stroke-linecap='round'/%3E%3Cpath d='M9 35L24 16' stroke='%23fff3ba' stroke-width='3.5' stroke-linecap='round'/%3E%3Crect x='17' y='4' width='20' height='13' rx='3' transform='rotate(38 27 10.5)' fill='%23fff3ba' stroke='%2314120f' stroke-width='3'/%3E%3C/svg%3E"); }
  html body #hud.echizen #prompt[data-action="打つ"] > kbd, html body #hud.echizen #prompt[data-action="打つ"] > small { display:none !important; }
  /* 傷の長い文で格子の最小幅が広がると、残りと帯だけ墨の外へ出る。
     札の幅の中で傷を折り返し、命の帯も同じ幅へ収める。 */
  html body #hud.echizen .bl #h-hp.hp {
    grid-template-columns:max-content minmax(0, 1fr) !important;
    max-width:calc(100vw - 40px); min-width:0;
  }
  html body #hud.echizen .bl #h-hp.hp > :is(i,em) {
    min-width:0; max-width:100%; box-sizing:border-box;
  }
  /* 傷の印と「けがで 足がおそい」が同じ行に収まる幅を持たせる。 */
  html body #hud.echizen .bl #h-hp.hp:has(em:not([hidden])) {
    width:max(208px, calc(192px * var(--text-scale, 1) + 16px)) !important;
  }
  html body #hud.echizen .bl #h-hp.hp em {
    justify-self:stretch; white-space:normal !important;
    overflow-wrap:anywhere !important; word-break:normal !important;
    font-size:max(16px, calc(16px * var(--text-scale, 1))) !important;
    text-wrap:pretty;
  }
  html body #hud.echizen .bl #h-hp.hp em small {
    min-width:0; max-width:100%; white-space:normal;
    overflow-wrap:anywhere; word-break:normal;
  }
  /* 下知を読む間は、戦場の行き先札と頭上の描画を本文へ重ねない。 */
  #hud:has(#intro[data-battle="echizen"]:not([hidden])) :is(#mission-goal,#mission-target-lines,#mission-flag-frame,#overlay,.field-names) {
    visibility:hidden !important;
  }
  /* 開始札は最初の画面更新より先に出る。札自身の戦名で指定する。 */
  #hud #intro[data-battle="echizen"] .card .sides {
    font-size:max(15px, calc(16px * var(--text-scale, 1))); letter-spacing:0;
  }
  /* 日付・風雨・「もしも」を語の途中で切らず、まとまりごとに折り返す。 */
  #hud #intro[data-battle="echizen"] .card .date {
    font-size:max(13px, calc(13px * var(--text-scale, 1)));
    letter-spacing:.04em; line-height:1.6; white-space:normal;
    word-break:keep-all; overflow-wrap:normal; text-wrap:balance;
  }
  /* 勝つ条件の末尾一文字を次の行へ残さず、読む文の行長を整える。 */
  #hud #intro[data-battle="echizen"] .intro-reading p { text-wrap:pretty; }
  /* 本文の終わりを釦へ詰めず、送って読んだ後にも余白を残す。 */
  #hud #intro[data-battle="echizen"] .intro-reading {
    flex:1 1 auto; min-height:0; overflow-y:auto; overscroll-behavior:contain;
    touch-action:pan-y; padding-bottom:12px; scroll-padding-bottom:12px;
  }
  #hud #intro[data-battle="echizen"] #intro-go { flex-shrink:0; }
  #hud #intro[data-battle="echizen"] .intro-people summary {
    box-sizing:border-box; min-height:44px; padding:10px 8px; margin-top:8px;
    color:#f2cd72; font-size:max(15px, calc(15px * var(--text-scale, 1)));
    line-height:1.6; text-decoration:underline; cursor:pointer;
  }
  #hud #intro[data-battle="echizen"] .intro-people summary:focus-visible {
    outline:3px solid var(--kin); outline-offset:-3px; box-shadow:0 0 0 2px #14120f;
  }
  /* 「今」と本文を並べる共通の横組みを戻し、本文へ札の全幅を渡す。 */
  html body #hud.echizen #battle-notices:not(.choosing) #objectives:not(.expand) li.cur {
    display:block !important; width:100%; box-sizing:border-box;
  }
  html body #hud.echizen #battle-notices #objectives:not(.expand) li.cur::before { display:none !important; }
  /* 行動欄を畳む退避中も本文を残す。共通の「行動あり」で本文まで消すと空札になる。 */
  html body #hud.echizen #battle-notices:not(.choosing) #objectives#objectives.keep-combat-task:not(.expand) #obj-list,
  html body #hud.echizen #battle-notices:not(.choosing) #objectives#objectives.keep-combat-task:not(.expand) #obj-list li.cur,
  html body #hud.echizen #battle-notices:not(.choosing) #objectives#objectives.keep-combat-task:not(.expand) #obj-list li.cur :is(.obj-text,.obj-now) {
    display:block !important;
  }
  html body #hud.echizen #battle-notices #objectives:not(.expand) li.cur :is(.obj-text,.obj-now) {
    display:block; width:auto !important; min-width:0; max-width:100%;
    white-space:normal !important; overflow-wrap:anywhere; line-height:1.4 !important;
    text-wrap:pretty;
  }
  /* 退く札へ切り替わった間は、攻める補足と構えの重複札を畳む。
     任務の一覧を開けば本来の下知を読める。携帯・卓上端末で共通にする。 */
  /* 通れる退路がない時は travel-retreat が付かない。その間も同じ下知を二度出さない。 */
  html body #hud.echizen.retreat-priority #battle-notices #objectives:not(.expand) .battle-action,
  html body #hud.echizen.retreat-priority #battle-notices #objectives:not(.expand) li.cur > small:not(.goal-place),
  html body #hud.echizen.retreat-priority #battle-notices #objectives:not(.expand) .obj-cue {
    display:none !important;
  }
  @media (min-height:501px) {
    /* 勝つ条件が釦の上で切れないよう、背の高い画面でも読む幅を確保する。 */
    html body #hud #intro[data-battle="echizen"] > .card.card {
      width:min(620px, calc(100vw - 32px)); height:min(600px, 72dvh);
    }
    /* 人物紹介が下に続くことを、切れた字だけで知らせない。 */
    #hud #intro[data-battle="echizen"] > .card::after {
      content:none; order:1; flex:0 0 auto;
      font-size:max(13px, calc(13px * var(--text-scale, 1)));
      line-height:1.4; color:#ece4d2;
    }
    #hud #intro[data-battle="echizen"] #intro-go { order:2; }
    #hud #intro[data-battle="echizen"] .card .ttl { font-size:max(24px, calc(clamp(24px, 2.4vw, 32px) * var(--text-scale, 1))); line-height:1.4; letter-spacing:.04em; padding-left:0; text-wrap:balance; }
    /* 任務と声を左の一列へ。小地図と右上の回避案内を空ける。 */
    html body #hud.echizen.mission-visible #battle-notices:not(.choosing):not(:has(#objectives.expand)) {
      left:16px !important; right:auto !important; top:104px !important;
      width:min(320px, 30vw) !important; max-height:calc(100% - 304px) !important;
    }
    html body #hud.echizen #battle-notices:not(.choosing) > :is(#objectives,#battle-message) {
      position:relative !important; inset:auto !important; transform:none !important;
      width:100% !important; height:auto !important; flex:0 0 auto; min-width:0;
    }
    /* 地面の印へ付く共通指定も戻す。札だけ右上や画面外へ抜けさせない。 */
    html body #hud.echizen #battle-notices:not(.choosing) #objectives.ground-order:not(.expand) {
      position:relative !important; inset:auto !important; transform:none !important;
      width:100% !important; max-width:100% !important;
    }
    html body #hud.echizen #battle-notices #objectives:not(.expand) :is(li.cur,.obj-text,.obj-now,.battle-action) {
      white-space:normal !important; overflow-wrap:anywhere; height:auto !important;
      max-height:none !important; overflow:visible; line-height:1.4 !important;
    }
  }
  @media (orientation:landscape) and (max-height:500px) {
    /* 共通欄の三割の高さでは下段の歩数が切れる。今の札を上の一列へ収める。
       退避札もここに固定し、旗を追って命の表示へ重ならないようにする。 */
    html body #hud.echizen #battle-notices:not(.choosing):not(:has(#objectives.expand)) {
      position:fixed !important; left:calc(50% - 160px) !important; right:auto !important;
      top:calc(16px + env(safe-area-inset-top, 0px)) !important; bottom:auto !important;
      width:320px !important; max-width:calc(100vw - 32px) !important;
      height:auto !important; max-height:min(180px, calc(100dvh - 152px)) !important;
      overflow-y:auto; mask-image:none !important; -webkit-mask-image:none !important;
    }
    html body #hud.echizen.single-guide #battle-notices:not(.choosing) #objectives:not(.expand):is(.ground-order,.travel-retreat.destination-sign,.linked-destination) {
      position:relative !important; inset:auto !important; transform:none !important;
      width:100% !important; max-width:100% !important;
      height:auto !important; max-height:none !important; overflow:visible !important;
    }
    html body #hud.echizen #battle-notices:not(.choosing) #objectives:not(.expand) #obj-list {
      height:auto !important; max-height:none !important; overflow:visible !important;
    }
    /* 兵の頭上の大札を指元へ移す。左利きの並びと文字拡大にも合わせる。 */
    html.touch body #hud.echizen #wait-guard {
      left:auto !important; right:calc(16px + env(safe-area-inset-right, 0px)) !important;
      top:auto !important; bottom:calc(112px + env(safe-area-inset-bottom, 0px));
      width:216px; min-height:72px; max-height:calc(100dvh - 200px);
      padding:6px; border-width:2px; border-radius:10px; overflow-y:auto;
      grid-template-columns:28px minmax(0, 1fr); column-gap:6px; row-gap:2px;
    }
    html.touch.tc-sw body #hud.echizen #wait-guard {
      right:auto !important; left:calc(16px + env(safe-area-inset-left, 0px)) !important;
    }
    html.touch body #hud.echizen #wait-guard svg:first-child { width:28px; height:40px; }
    html.touch body #hud.echizen #wait-guard svg + svg { display:none; }
    html.touch body #hud.echizen #wait-guard span {
      font-size:max(16px, calc(16px * var(--text-scale, 1))); white-space:normal;
      word-break:normal; overflow-wrap:anywhere;
    }
    html.touch body #hud.echizen #wait-guard small {
      font-size:max(13px, calc(13px * var(--text-scale, 1))); word-break:normal; overflow-wrap:anywhere;
    }
    html.touch body #hud.echizen.wait-guard-active #objectives:not(.expand) .battle-action:has(.guard-caption) {
      display:none !important;
    }
    /* 携帯でも、下知を送る操作の説明は重ねない。 */
    #hud #intro[data-battle="echizen"] > .card::after {
      content:none; order:1; flex:0 0 auto;
      font-size:max(13px, calc(13px * var(--text-scale, 1)));
      line-height:1.4; color:#ece4d2;
    }
    #hud #intro[data-battle="echizen"] #intro-go { order:2; }
    /* 下知の途中で釦に切られないよう、横幅と読む高さを確保する。 */
    html body #hud #intro[data-battle="echizen"] > .card.card {
      width:min(620px, calc(100vw - 32px));
      max-height:calc(100dvh - 16px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)) !important;
      padding:8px 16px;
    }
    /* 携帯横でも札を一列へ戻す。地面の印に付く幅指定で操作名を切らない。 */
    html body #hud.echizen #battle-notices:not(.choosing) > :is(#objectives,#battle-message),
    html body #hud.echizen #battle-notices:not(.choosing) #objectives.ground-order:not(.expand) {
      position:relative !important; inset:auto !important; transform:none !important;
      width:100% !important; max-width:100% !important; box-sizing:border-box;
      height:auto !important; flex:0 0 auto; min-width:0;
    }
    html body #hud.echizen #battle-notices #objectives:not(.expand) li.cur {
      height:auto !important; max-height:none !important; overflow:visible !important;
    }
    /* 退く指図は任務欄へ集める。行動欄の同じ文を重ねず、一覧は開ける。 */
    html body #hud.echizen.retreat-priority #battle-notices #objectives.has-action:not(.expand) .battle-action:not([hidden]) {
      display:none !important;
    }
    html body #hud.echizen.retreat-priority #battle-notices #objectives.has-action:not(.expand) #obj-list {
      display:block !important;
    }
    /* 退避の共通欄は行動欄を隠す。本文まで畳んで旗だけを残さない。 */
    html body #hud.echizen.cover-guidance #battle-notices:not(.choosing) #objectives.travel-retreat:not(.expand),
    html body #hud.echizen #battle-notices #objectives.travel-retreat:not(.expand) #obj-list {
      display:block !important; visibility:visible !important;
    }
    /* 「味方と進め」の末尾と、退く指図を一行の札からはみ出させない。 */
    html body #hud.echizen #battle-notices #objectives:not(.expand) li.cur :is(.obj-text,.obj-now),
    html body #hud.echizen #battle-notices #objectives:not(.expand):not(.travel-retreat) .battle-action:not([hidden]) {
      min-width:0; max-width:100%; white-space:normal !important;
      overflow-wrap:anywhere !important; word-break:normal !important;
      height:auto !important; max-height:none !important;
      overflow:visible !important; text-overflow:clip; line-height:1.4 !important;
      display:block !important; -webkit-line-clamp:unset !important; line-clamp:unset !important;
    }
    #hud #intro[data-battle="echizen"] .card .ttl { font-size:max(20px, calc(24px * var(--text-scale, 1))); letter-spacing:.04em; }
    #hud #intro[data-battle="echizen"] .intro-reading p { margin:6px 0; }
    #hud #intro[data-battle="echizen"] .card .date { margin-bottom:4px; }
    #hud #intro[data-battle="echizen"] .card .rule { margin:6px auto; }
  }`;
  rt.hud.root.appendChild(layout);
  // 本道の印は三十秒後に作られる。作る時にも山道の指定を渡す。
  // 土の平場を建物の床と取り違えて「下の階」と案内しない。
  const marker = rt.marker;
  yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
  rt.marker = function (id, pos, label, options) {
    if (id === 'road' || id === '_gate' || id === 'ake')
      options = { ...options, groundGuide: true };
    if (id === 'road') options = { ...options, guideAlways: true };
    return marker.call(this, id, pos, label, options);
  };
  // 旧任務の距離・人数の補足を蓄えず、一行とピンに任せる。
  const progress = rt.objProgress;
  rt.objProgress = function (id) { return progress.call(this, id, ''); };
  // 携帯横の二行で読み切れる長さにする。台詞の枠は増やさない。
  const say = rt.say;
  rt.say = function (speaker, text, ...args) {
    if (speaker === '明智光秀') speaker = '組頭';
    // 11/6 fix4_echizen（言葉）：組頭が上の将を名で呼び捨てにしない。仕組みの言葉（構え）を台詞に入れない
    if (/海側は明智光秀・羽柴秀吉/.test(text)) text = '海の側は惟任殿・羽柴殿の手じゃ。我らはこの木戸を開く';
    if (text === '木戸を打つ者を守れ。矢玉は構えで防げぬ。竹束の陰へ！') text = '木戸を打つ者を守れ。矢玉が来る、竹束の陰へ！';
    if (text === '者ども、竹束を前へ！　押し立てて寄せよ！')
      text = '進み太鼓と法螺貝じゃ。竹束を前へ、木戸へ寄せよ！';
    // 別手への下知を、遊び手の本道の任務と取り違えさせない。
    if (text === '手前は先に東の尾根より、西光寺丸城を衝き申す')
      text = '別手は東の城へ向かう。おぬしの組は本道の次の木戸へ';
    if (text === '先に西の鉢伏城の高みの旗へ登れ')
      text = '別手は西の城へ向かう。おぬしの組は本道の次の木戸へ';
    if (text === '木戸が開いたぞ。槍をそろえ、中へ続け！' ||
        text === '次の木戸も開いた。味方と中の敵を討て') {
      // 木戸ごとの一度の下知に合わせる。普段の案内では鳴らし直さない。
      sfx('sig_kakari', .8);
      text = '懸かり太鼓じゃ。槍をそろえ、木戸の中へ！';
      rt.after(1.2, () => {
        if (!rt.over && !rt.flags.ending && rt.player.u.alive) sfx('toki', .65);
      });
    }
    if (text === 'これ以上は支えられぬ。組を集め、来た道を退け！') {
      sfx('sig_nobiki', .85);
      text = '退き太鼓じゃ。組を集め、来た本道を退け！';
      rt.obj('echizen-retreat', '退き太鼓。組を集め、来た本道を退け', 'order', true);
    }
    // 11/6 fix4_echizen：10/26 から戦の間の台詞が全部消え、杉津口の寝返りの知らせ・付け入り・殿の将の名が届かず、物語が分からなかった。
    //   物語の台詞（知らせ・名のある将・組頭の太鼓と付け入りと殿）だけ出す。共通の「前に出すぎ」「東の旗へ寄れ」などの指図と、崩れるたびの一言は出さない
    const story = speaker === '組頭' ? ECH_STORY_LINES.has(text) || /敦賀|惟任殿|穂先をそろえよ|付け入|木戸を閉め|太鼓じゃ|府中へ退く|西光寺|竹束/.test(text)
      : speaker !== '足軽' || /火縄/.test(text);
    // 11/6 fixc0917_echizen：殿へ懸かる柴田らが共通の崩れの一言（「無念」「固まって退け」）を言い、勝ち戦の中で味方の将が退くように聞こえた
    if (!rt.over && !rt.flags.ending && /無念|固まって退け|背を向けるな/.test(text)) return;
    // 11/6 fixc2103_echizen（critic60 57行）：開戦すぐ「者ども、ついて来い！」が1秒と5秒で二度続いた。同じ文は8秒に一度まで
    if (rt.over || rt.flags.ending || story) {
      const said = rt.flags._echSaid || (rt.flags._echSaid = new Map());
      if (said.get(text) > rt.t) return;
      said.set(text, rt.t + 8);
      return say.call(this, speaker, text, ...args);
    }
  };
  const objective = rt.obj;
  yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
  rt.obj = function (id, text, ...args) {
    if (id === 'main' && text === '本道を登れ。観音丸の木戸を破り、味方と中の敵を討て')
      text = '進み太鼓と法螺貝。竹束と木戸へ進み、味方と中の敵を討て';
    if (id === 'main' && text === '木戸が開いた。味方と入り、観音丸の守りを崩せ')
      text = '観音丸の郭へ入り、味方と守兵を討て';
    // 12/11 kaito 実機 19「違う場面の任務が残る」：観音丸の木戸がもう破れた後に「観音丸の木戸を破れ」へ戻さない（描かずの通し 31秒で 郭へ入れ→木戸を破れ→郭へ入れ と替わった）
    if (id === 'main' && text === '本道を登り、観音丸の木戸を破れ' && rt.flags.gateKannon?.struct && !rt.flags.gateKannon.struct.alive)
      text = '観音丸へ入り、守兵を打ち破る';
    // 12/28 08:40 UTC クラウド 越前の一時間の持ち主（act bot --mobile 0822 の任務の流れ 30秒：木戸が破れた時『観音丸の郭へ入り、味方と守兵を討て』→
    //   同じ秒に木ノ芽峠の写しの『観音丸へ入り、守兵を打ち破る』→ 32秒『観音丸の中の守兵を討て』と二秒に三度替わった）：同じ事を言う二つの札を一つの言い方にそろえる
    //   （木戸が破れた後の『観音丸へ入り…』は郭の札の文に置き換え、右上の一行を替えない・?k1228ekn=0 で前）
    if (id === 'main' && text === '観音丸へ入り、守兵を打ち破る' && !/[?&]k1228ekn=0\b/.test(globalThis.location?.search || ''))
      text = '観音丸の郭へ入り、味方と守兵を討て';
    // 1/02 11:20 UTC クラウド 持ち主：kinome（act bot --mobile 1055 の任務の流れ 305秒『主郭へ入り、残る守兵を打ち破る』→ 338秒『奥の本陣へ。開いた口を通れ』：
    //   同じ郭を一戦の中で『主郭』と『奥の本陣』の二つの名で呼んだ＝K173 の場所の名は一つ。越前の郭の札の名（3653 行の奥の本陣）にそろえる・?k0102ehn=0 で前）
    if (id === 'main' && text === '主郭へ入り、残る守兵を打ち破る' && !/[?&]k0102ehn=0\b/.test(globalThis.location?.search || ''))
      text = '奥の本陣へ入り、残る守兵を討て';
    // 1/02 11:50 UTC クラウド 持ち主：kinome（act bot --mobile 1103 の任務の流れ 247秒：奥の曲輪が落ちた時、写しの元の『奥の本陣へ入り…』が出て同じ秒に
    //   郭の札の『奥の曲輪を守れ』へ戻った＝精鋭の逆襲（EC_SEIEI.start は onZoneFall の後に始まる）の間は郭の札が奥の曲輪を指す）：
    //   精鋭の段が済むまでは、初めから郭の札と同じ言い方にする（?k0102ehs=0 で前）
    if (id === 'main' && text === '奥の本陣へ入り、残る守兵を討て' && !rt.flags.echElite?.done && rt.flags.SZ?.byId?.kinome_hon && !/[?&]k0102ehs=0\b/.test(globalThis.location?.search || ''))
      text = ecSeieiTxt(rt);
    if (id === 'main' && text === '木戸を通れ。味方と木戸内の守りを崩せ')
      text = '木ノ芽峠城の木戸内へ入り、味方と守兵を討て';
    // 11/18 08:20 クラウド echizen 持ち主（act bot 110秒：「印へ進み、次の木戸を破れ」＝K173 の場所の名が無い言い方）：行き先の名で言う
    if (id === 'main' && text === '印へ進み、次の木戸を破れ')
      text = '本道を登り、木ノ芽峠城の木戸を破れ';
    // 11/5 fix61（kaito 三1）：任務の字に「崩す」を使わない。場所と行いで言う
    if (typeof text === 'string') text = text.replace(/崩せ/g, '討て').replace(/崩す/g, '討つ').replace(/門の外の守りの小勢/g, '木戸前に打って出た一揆勢');
    return objective.call(this, id, text, ...args);
  };
  // 既存の十秒後の手ほどき一回を、押す操作まで分かる言葉にする。
  const after = rt.after;
  rt.after = function (seconds, fn) {
    if (seconds === 10 && this.phase === 'brief') fn = () => {
      if (!rt.over && !rt.flags.ending && !rt.flags.step && rt.player.u.alive)
        rt.say('組頭', '穂先をそろえよ。列を離れず、味方と受けよ', 5);
    };
    return after.call(this, seconds, fn);
  };
  // 12/25 クラウド 越前の持ち主（重さ・引っかかり 50ms 超）：_f19（描かず・iPhone 横の真似・CPU の標本）で 545秒『府中の一揆勢』の騎馬一騎 73ms・1.1秒『織田の後備え』の侍 47ms の中身は
  //   k1345Geo（K697S の三万二千の三角を骨で曲げる写し・立ち姿 32ms・座り姿 17ms）を戦の中で初めて作っていた事。賤ヶ岳・長久手と同じく読み込みの間に作り、
  //   侍の形が後から読めた時は戦の前の札の間に作る（k1345WarmLate）。形・見た目は同じ。?k1225ekw=0 で前
  if (!/[?&]k1225ekw=0(&|$)/.test(globalThis.location?.search || '')) { try { yield* k1345WarmSteps(); k1345WarmLate(rt); } catch (e) { /* 戦の中で作る */ } }
  //   同じ回の続き：一揆の僧・小袖（K697T＝'t'）は k1345WarmSteps に無く、後から読めた形もあるので、開戦四秒〜百二十秒の間、兵を一人ずつ作るコマを避けて一つ半秒に一つずつ作る
  //   （天王寺砦の k1225kw と同じ手。three の名札の乱数は別の乱数で回す＝戦の並びは同じ）。?k1225ekw=0 で前
  if (!/[?&]k1225ek[wt]=0(&|$)/.test(globalThis.location?.search || '')) ecWarmTick(rt);
  try { const ks = kinome.setup.call(this, rt); if (ks && typeof ks.next === 'function') yield* ks; } finally { rt.after = after; }
  yield;   // K112：木ノ芽の setup の後で一コマ返す
  passRoadEngage(rt);
  // 打って出る二十四人は passButai で始まりの札の前から準備し、後から重ねて足さない。
  // 開戦25秒（10/31）：木戸前に打って出た一揆勢は、先手と二十八秒まで崩れず揉み合い、互いの傷も浅い（兵の数は同じ）。後からは常の通り崩れて退く
  { const g = rt.flags.gateSally?.real;
    // 二十四人を本人一人へ集めない。後から兵を足す処理に頼らず、準備時に指定する。
    if (g) { g.noHunt = true; const dm = g.dmgMult; g.noRout = true; g.defMult = 1.8; g.dmgMult = (dm ?? 1) * 0.45;   // 長く揉み合う分、刃も浅く（本人が囲まれて倒れないように）
      rt.after(28, () => { g.noRout = false; g.defMult = 1; g.dmgMult = dm; }); } }
  // 木戸を打つ手の釦は一語だけ。「掛矢で観音丸城の木戸を打つ」の長い札が画面に残っていた（10/28）。
  { const add = rt.addInteract; rt.addInteract = function (id, pos, label, fn, o) { if (typeof label === 'string' && label.startsWith('掛矢で')) label = '打つ'; return add.call(this, id, pos, label, fn, o); }; }
  passCampScenery(rt);
  passEntranceScenery(rt);
  echGoalBoard(rt);
  // 峠道の殿：初めは峠道を固めて槍を構え、観音丸が落ちるまでは下りて来ない
  {
    const look = { armor: 0x3a342c, hat: 'hachimaki', lace: 0x5a5040, cloth: 0x4a4236 };
    rt.flags.echTail = enemyGroup(rt, { fixed: true, faction: 'ikko', flag: 'namu', name: '峠道の殿の一揆勢', anchor: { ...TAIL_AT }, facing: TAIL_FACING,
      formation: 'yari', yariRanks: 4, width: 7, order: 'hold', stay: true, aggro: 6, seekRange: 6, noRout: true, noHunt: true, fleeDir: { x: 0, z: 1 } },
    // 11/6 fix4_echizen：殿の将は石田の西光寺真敬（信長公記「木目峠、石田の西光寺」。福井県史：寺の由緒書に木ノ芽峠で戦死）。
    //   坊主の大将は馬上で、侍四人が旗本として囲む。討てば「討ち取ったり」（名のある将だけ）
    // 11/6 fixc0917_echizen（kaito「一揆勢が織田の足軽と同じ陣笠・黒い胴」）：門徒の槍・弓・鉄砲は素の小袖に鉢巻（長島の門徒と同じ作り）。侍だけ暗い腹巻
      [{ type: 'busho', n: 1, o: { ...look, name: '西光寺真敬', horse: true } }, { type: 'samurai', n: 4, o: { ...look } },
        ...[ ['ashigaru', 15], ['bow', 4], ['gun', 4] ].map(([type, n]) => ({ type, n, o: { ...IKKO_KOSODE } }))]);
    // 槍の列より先に将へ当たっても、名乗り前だけ命が多くならない。
    const lord = rt.flags.echTail.units.find(q => q.type === 'busho');
    if (lord) {
      lord.maxHp = Math.min(lord.maxHp || 320, 320);
      lord.hp = Math.min(lord.hp, lord.maxHp);
    }
  }
  // 身の回りの当時の場（timeslip_field.js）。板の間・台の上は床に隠れるので置かない。
  {
    const W = rt.world;
    const skip = (x, z) => groundAt(W, x, z, W.heightAt(x, z) + 30) > W.heightAt(x, z) + 0.25;
    echizen.timeslip.skip = skip;
    // 共用の定義から、終わった戦の地形・建物・兵を抱え込まない。
    // 古い支度を取り消す時は、次の戦が付けた判定を残す。
    rt.cleanupTasks.add(() => { if (echizen.timeslip.skip === skip) delete echizen.timeslip.skip; });
  }
  timeslipField(rt);
  // 11/4 p100_echizen：八月十五日、信長は敦賀にいて峠へは来ていない（翌十六日に府中へ。信長公記）。
  //   前は縮める前の座標（z -198）で一揆の本陣の脇に信長の本陣が立っていたので外した。
  // 11/5 fix61：大きな働きを褒める上役は、峠にいない明智光秀（海の側の杉津口）でなく、その場の組頭
  rt.flags.bossName = '組頭';
  // K306（11/17 クラウド k365-26）：薄かった前夜と物見を、始まりの声で入れる（journey 5章「前夜の風雨の陣・杉津口の堀江景忠の寝返りの密使」）。
  //   十四日の夜の物見が峠の四城の篝火を数え、杉津口から密使が来ていた事を始めに置き、後の「堀江が寝返った」（echLord の知らせ）の伏線にする
  rt.after(1.2, () => { if (!rt.over && !rt.flags.ending) rt.say('物見', '昨夜、峠の四城に篝火。一揆の旗を確かめました', 4.2); });
  rt.after(6, () => { if (!rt.over && !rt.flags.ending) rt.say('組頭', maeKatta(rt, 'shitaragahara') ? '設楽原の柵を守った組じゃ。殿は敦賀におわす。今日、峠の一揆を討って越前へ入る' : '殿は敦賀におわす。今日、峠の一揆を討って越前へ入る', 4.5); });
  rt.after(12, () => { if (!rt.over && !rt.flags.ending) rt.say('組頭', '昨夜、杉津口の堀江から密使が来た。寝返りはまだ確かでない', 4.2); });
  // 11/4 jin_echizen（AV7・AW6・BH2）：峠口の二陣は滝川一益・蜂屋頼隆（敦賀の歴史）。馬上で、侍の旗本に囲まれて先手の後ろの本道に控え、
  //   観音丸の木戸が開いたら郭へ押し入る。峠口の大将の丹羽長秀は後ろの本陣で座る（echizen.taisho）。
  { const g0 = rt.flags.gateKannon?.struct?.seg, gx = g0 ? (g0[0] + g0[2]) / 2 : GATE_KANNON.x, gz = g0 ? (g0[1] + g0[3]) / 2 : GATE_KANNON.z;
    // 先手の真後ろ（木戸から見て先手の向こう十四歩）。本道の曲がりの外へ出さない
    const a0 = rt.flags.ake?.pos || { x: gx, z: gz - 12 }, al = Math.hypot(a0.x - gx, a0.z - gz) || 1;
    const back = [a0.x + (a0.x - gx) / al * 14, a0.z + (a0.z - gz) / al * 14];
    rt.flags.niJin = [['滝川一益', -4], ['蜂屋頼隆', 4]].map(([name, ox]) => allyGroup(rt,
      { faction: 'oda', name: `${name}の手`, fixed: true, fullStrength: true, noGuard: true, anchor: { x: back[0] + ox, z: back[1] }, facing: 0, width: 3, aggro: 12, order: 'hold' },   // 11/18 クラウド echizen 持ち主：打って出た一揆が十m 余りに来ても二十秒立つだけだった（act bot）→ 十二m で迎える
      [{ type: 'busho', n: 1, o: { name, invuln: true, horse: true } }, { type: 'samurai', n: 6 }]));
    // 12/25 14:10 UTC クラウド 越前の一時間の持ち主（act bot --mobile 1400 の POSLOG_X：蜂屋頼隆の手が観音丸の段 105秒に士気で崩れ（flee）、
    //   崩れた手は場面替え（kuruwa.js roadCut）で運ばれず、七百秒 観音丸 (3〜-185,-446〜-614) を逃げ回って段の味方から外れた。
    //   1244 の 104秒の★（蜂屋の手の足軽が行き先 (17,-578) のまま二十秒）も同じ手）：二陣は前田・佐々・不破の手（goryu.js）と同じく崩れない。?apx ecNiJinRout で前
    if (!globalThis.__apx?.ecNiJinRout) for (const g of rt.flags.niJin) g.noRout = true;
    rt.flags.niJinGate = { x: gx, z: gz }; }

  const opening = rt.flags.ake.pos;
  rt.flags.passOpeningPost = { x: opening.x, z: opening.z };
  passFortScenery(rt);
  passCedarAndLight(rt);
  // 下知の音は従来どおり鳴らし、指図の字幕だけを抑える。終幕の史実は残す。
  const shortBark = rt.bark;
  rt.bark = function (...args) {
    if (rt.over || rt.flags.ending) return shortBark.apply(this, args);
  };

  // 動く備えの注記は元の物を借りる。道・川の注記は準備時に一度だけ足す。
  // 共通定義が更新する mapNotes へ入れると、部隊の下知と取り違えるため別に持つ。
  rt.flags.echizenMapNotes = [...rt.flags.mapNotes,
    { pos: { x: ROAD[2][0], z: ROAD[2][1] }, text: '北陸道' },
    { pos: { x: -156, z: -950 }, text: '麓の谷川' },
  ];

  // 矢そのものと竹束で伝え、独立した指図の字幕を増やさない。
  rt.army.hooks.onArrowRain = () => {};

  // 郭の外へ出たら、近い口へ本道を逆にたどる。制圧前に先の曲がり角へ送らない。
  // 目印と自動操作は同じ点を使い、二つの案内が食い違わないようにする。
  const courtPoint = { x: 0, z: 0 }, courtMouth = { x: 0, z: 0 };
  let courtTarget = null;
  // 12/12 14時 クラウド 越前の持ち主（act bot 1410 の225〜240秒★★「木戸内へ進め」の印に着いても六秒なにも起きない＝印が K826『塀の裏の城方の鉄砲衆』の
  //   一人を追い、本人が木戸から西へ六十m 離れた）：郭の数え（siege_zones.js）が外す塀の裏の撃ち手は、印の的にもしない（?k1212ec=0 で前）
  const courtFighter = o => passFighter(o) && (EC_1212_OFF || !o.group?.k826);
  const courtEnemy = o => {
    const u = rt.player.u, zone = passZone(rt);
    return courtFighter(o) && Math.abs(o.pos.y - u.pos.y) < 3 &&
      zone.test(o.pos.x, o.pos.z);
  };
  rt.flags.echizenCourtEnemy = courtEnemy;
  // 塀の向こうの守兵を除外し切ると、残敵がいるのにその場で待ち続ける。
  // 見通せる相手を先にし、残りは既存の口を通る道で追う。
  const visibleCourtEnemy = o => courtEnemy(o) &&
    !rt.army.wallBetween(rt.player.u.pos, -1, o.pos, false);
  // 11/16 iMac n-atsumi（act bot 1080秒で時間切れ：副郭で「守兵を探せ」のまま538秒から止まった）：郭の残りの数（siege_zones）は高さを問わず数えるが、
  //   ここは本人との高さの差3m 内の守兵だけを狙うので、櫓・段の上の守兵が残ると行き先が出なかった。最後に高さを問わず郭の中の守兵を指す
  const anyCourtEnemy = o => courtFighter(o) && passZone(rt).test(o.pos.x, o.pos.z);
  // 11/18 kinome-owner-1118c（act bot r5：副郭で「守兵を探せ」のまま本人が四十秒立つ・櫓の中の守り二人が残る）：
  //   雨の見通し（weatherSight）と組の索敵の省きで nearestEnemy が櫓の中の守りを返さない時がある。郭の数えと同じく、見通しを問わず兵を直に探す
  const scanCourtEnemy = () => {
    const u = rt.player.u; let best = null, bd = Infinity;
    for (const o of rt.army.units) {
      if (o.team === u.team || !anyCourtEnemy(o)) continue;
      const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  };
  rt.flags.echizenCourtTarget = () => rt.army.nearestEnemy(rt.player.u, 180, visibleCourtEnemy) ||
    rt.army.nearestEnemy(rt.player.u, 180, courtEnemy) || rt.army.nearestEnemy(rt.player.u, 180, anyCourtEnemy) || scanCourtEnemy();
  rt.flags.echizenCourtPoint = () => {
    // 12/05 08:45 クラウド 越前の一時間の持ち主（act bot 0826 位置の記録 423〜451秒：続きの段（k652m）の最中も「峠道の殿へ」の印が西 (-143,-369) を指したまま、
    //   本人が段の一揆勢 (-3〜-20,-371) から百二十m 離れて三十秒歩き、二十五m 内の敵0）：続きの段の間は段の一番近い敵を指す（印の名は消す）
    if (rt.flags.k652m === 'on') { const q = echizen.missionPin?.(rt); if (q) { courtPoint.x = q.x; courtPoint.z = q.z; return courtPoint; } }
    // 12/12 14時 クラウド 越前の持ち主（act bot 1401 の667秒★★「峠道の殿へ」の印に着いても六秒なにも起きない）：共通の逆寄せ（k780_jikan「取って返す新手」）の間も、
    //   殿の段の印が本人の立つ主郭の点 (0,-408) を指したままだった→逆寄せの間は新手の一番近い兵（jikanPin）を指し、波の間は出さない（?k1212ec=0 で前）
    if (!EC_1212_OFF && jikanOn(rt)) { const q = jikanPin(rt); if (!q) return null; courtPoint.x = q.x; courtPoint.z = q.z; return courtPoint; }
    // 12/12 クラウド 越前の持ち主（act bot 0307 の472秒・0313 の665・686秒★★「峠道の殿へ」の印に着いても六秒なにも起きない＝殿の段でも印が主郭（敵0）の本人の立つ所を指していた）：
    //   殿の段は任務の印（missionPin）と同じく、殿の近い一人か峠道の先（echExitAt）を指す。どちらも無ければ出さない（?k1212ec=0 で前）
    if (rt.flags.echAdv && !EC_1212_OFF) {
      const foe = rt.flags.echExitAt ? null : echTailTarget(rt);
      const to = foe?.pos || (rt.flags.echExitAt && echExitWay(rt, rt.player.u));
      if (!to) return null;
      courtPoint.x = to.x; courtPoint.z = to.z; return courtPoint;
    }
    // 制圧済みの観音丸へ残敵が戻った時も、札と同じ郭の口へ案内する。
    const pending = passZone(rt);
    const c = courts.find(c => rt.flags.SZ.byId[c.id] === pending), u = rt.player.u;
    const zone = pending;
    // 12/25 04時 UTC クラウド 越前の一時間の持ち主（12/23 20:28 の残り②・12/24 06:25 も：act bot 536秒・370秒「行き先」の印に着いて六秒なにも起きない＝kinome_hon 敵0 味13）：
    //   主郭を押さえた後、別手の城が崩れて殿の段（echAdv）に入るまでの数秒、印が郭の内の本人の足元（u.pos）を指していた。押さえた主郭に敵がいない間は印を出さない（?k1225ehm=0 で前）
    if (!EC_HM_OFF && zone === rt.flags.SZ.byId.kinome_hon && zone.owner === 'friend' && !(zone.enemies > 0)) return null;
    // 12/27 17時 UTC クラウド 越前の一時間の持ち主（act bot --mobile 描かず 1722 の 295〜303秒・1716 の 261〜271秒：副郭を押さえた直後、精鋭の逆襲（seiei.js）が
    //   主郭から駆け下りる間、印「味方と副郭を守れ」が本人の足元を指し、二十五m 内の敵0で十秒余り立つだけ）：逆襲の間で副郭に敵がまだいない時は、
    //   駆け下りる精鋭の一番近い一人を指して迎え撃たせる（兵の数・強さ・湧き・出し入れ・描く物は同じ・?k1227esp=0 で前）
    if (!EC_SP_OFF && zone === rt.flags.SZ.byId.kinome_fuku && zone.owner === 'friend' && !(zone.enemies > 0) && EC_SEIEI.active(rt)) {
      const u0 = rt.player.u; let best = null, bd = Infinity;
      for (const q of rt.flags.echElite?.g?.units || []) if (q.alive && !q.dying && !q.fleeing) { const d = Math.hypot(q.pos.x - u0.pos.x, q.pos.z - u0.pos.z); if (d < bd) { bd = d; best = q; } }
      if (best && bd > 3) { courtPoint.x = best.pos.x; courtPoint.z = best.pos.z; return courtPoint; }
    }
    if (zone.test(u.pos.x, u.pos.z)) {
      // 中に入った後も「口へ」の札で遠い中心を指さない。
      // 見通せる守兵へ向き、守兵がいなければ中で味方を待つ。
      const enemy = courtTarget = rt.flags.echizenCourtTarget();
      // 柵際で止まると、組の兵が郭外に残り続ける。守兵がいなければ中へ寄る。
      const center = zone.pos;
      // 守る人数がそろったら本人の場所で待つ。郭の中心まで走らせると
      // 「守れ、あと三秒」の最中にも遠い印へ誘導し、制圧が途切れる。
      const gather = !enemy && zone.friends < zone.need;
      // 塀の向こうでも集合を諦めず、守兵へ寄る時と同じ口・建物の迂回路を使う。
      // 塀が無くても木や通れない地面があるため、直線へ案内しない。
      const want = enemy ? enemy.pos : gather ? center : u.pos;
      let next = enemy || gather ? rt.world.def.runnerWay(rt.army, u, want) : want;
      // 12/05 09:20 クラウド 越前の一時間の持ち主（act bot 0909 位置の記録 205〜229秒：副郭の内 (-1,-5) で「副郭の守兵へ」の印が三十八m 先の弓衆 (0,33) と
      //   本人の後ろの本道の点 (0,-9)・(0,1) の間で跳ね、本人の足元に着いた印で六秒なにも起きない★★）：道の点が本人より守兵から遠い（後ろへ戻す）時、
      //   本人と守兵の間に塀が無ければ守兵を直に指す
      if (enemy && next !== want && Math.hypot(next.x - want.x, next.z - want.z) > Math.hypot(u.pos.x - want.x, u.pos.z - want.z) - 1 &&
          !rt.army.wallBetween(u.pos, -1, want, false)) next = want;
      courtPoint.x = next.x; courtPoint.z = next.z;
      return courtPoint;
    }
    courtTarget = null;
    // 副郭・主郭を攻略する間も、済んだ木戸内へ引き返さない。
    if (!c) {
      // 11/10 クラウドの流し（携帯の bot）：副郭から主郭の真ん中へ真っすぐ向けると、副郭の西の塀際で四百秒止まった。
      //   その郭の口（副郭は南の口・主郭は副郭の北の口）の三歩内側を先に指す
      const gaps = KINOME_PLAN.kuruwa.find(k => k.id === zone.id)?.gapAt;
      if (gaps?.length) {
        let best = Infinity, gx = 0, gz = 0;
        for (const [x, z] of gaps) { const d = Math.hypot(u.pos.x - x, u.pos.z - z); if (d < best) { best = d; gx = x; gz = z; } }
        if (best > 4) {
          courtMouth.x = gx; courtMouth.z = gz + (gz < zone.pos.z ? 3 : -3);
          const next = rt.world.def.runnerWay(rt.army, u, courtMouth);
          courtPoint.x = next.x; courtPoint.z = next.z;
          return courtPoint;
        }
      }
      const next = rt.world.def.runnerWay(rt.army, u, zone.pos);
      courtPoint.x = next.x; courtPoint.z = next.z;
      return courtPoint;
    }
    let nearest = Infinity;
    for (const [x, z] of c.mouths) {
      const d = Math.hypot(u.pos.x - x, u.pos.z - z);
      if (d >= nearest) continue;
      nearest = d; courtMouth.x = x;
      // 柵の線で止まらず、口の三メートル内側まで入る。
      courtMouth.z = z + (z < (c.z0 + c.z1) / 2 ? 3 : -3);
    }
    const next = rt.world.def.runnerWay(rt.army, u, courtMouth);
    courtPoint.x = next.x; courtPoint.z = next.z;
    return courtPoint;
  };
  rt.marker('echizen-court', rt.flags.echizenCourtPoint,
    () => {
      // 11/19 08:50 クラウド echizen 持ち主（act bot 位置の記録 p9〜p11：主郭を落とした後の殿の段も、印の名（読み上げ）が「木の芽峠城・主郭へ進め」のままだった）
      if (rt.flags.k652m === 'on') return '';
      if (!EC_1212_OFF && jikanOn(rt)) return '';   // 逆寄せの間は印の名を消す（新手を指す）
      if (rt.flags.echAdv) return '峠道の殿へ';
      const zone = passZone(rt);
      if (zone.test(rt.player.u.pos.x, rt.player.u.pos.z)) {
        if (courtTarget) return `${zone.name}の守兵へ`;
        if (zone.enemies) return `${zone.name}の守兵を探せ`;
        return `味方と${zone.name}を守れ`;   // 12/11 kaito 実機 7・18：「〜に味方を集めよ」（待つだけ）を出さない
      }
      return `${zone.name}へ進め`;
    }, { h: 1, groundGuide: true, guideAlways: true, hideNear: 2, hideOnArrival: true });
  const roadMarker = rt.markers.find(m => m.id === 'road');
  if (roadMarker) { roadMarker.groundGuide = true; roadMarker.guideAlways = true; }

  const W = rt.world, pos = [], uv = [], indices = [];
  // 手前の板状の雨筋を省く。風雨・濡れ・射撃への影響は元の更新を使う。
  W.updateNearRain = function () { this.rainNear.visible = false; };
  // 半透明の線で奥行きを塞ぐと、後から描く旗や葉が雨筋の形に欠ける。
  W.rain.material.depthWrite = false;
  const updateWorld = W.update;
  W.update = function (dt, focus) {
    updateWorld.call(this, dt, focus);
    if (!this.rain.visible) return;
    this.rain.material.opacity *= .7;
    this.splashPts.geometry.setDrawRange(0, Math.floor(this.splashT.length / 2) * 6);
    this.splashPts.material.color.setHex(0x92938d);
    this.splashPts.material.opacity = .18 * this.rainLevel;
  };
  // 郭の奥口への直線は長屋の戸口を横切る。建物の四隅を設営時に取り、
  // 外壁を回る短い道を札と自動操作で共有する。室内へ入った時は戸口へ戻す。
  const passHalls = NAKA.list.filter(I => I.kind !== 'gate' && I.kind !== 'yagura' && !I.rot).map(I => {
    const lv = I.levels[0], x0 = I.x - lv.w / 2 - 1.2, x1 = I.x + lv.w / 2 + 1.2;
    const z0 = I.z - lv.d / 2 - 1.2, z1 = I.z + lv.d / 2 + 1.2;
    return { I, x0, x1, z0, z1, corners: [
      { x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 },
    ] };
  });
  const crossesHall = (a, b, h) => {
    let lo = 0, hi = 1;
    for (let axis = 0; axis < 2; axis++) {
      const p = axis ? a.z : a.x, d = (axis ? b.z : b.x) - p;
      const min = (axis ? h.z0 : h.x0) + .65, max = (axis ? h.z1 : h.x1) - .65;
      if (Math.abs(d) < .00001) { if (p <= min || p >= max) return false; }
      else {
        const t0 = (min - p) / d, t1 = (max - p) / d;
        lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1));
      }
      if (lo >= hi) return false;
    }
    return true;
  };
  const hallPoint = { x: 0, z: 0, botRadius: .45 };
  const aroundHall = (u, want) => {
    for (const h of passHalls) {
      const I = h.I, lv = I.levels[0], p = u.pos;
      if (I.disabled || Math.abs(p.y - lv.y) > 4) continue;
      const atDoor = Math.abs(p.x - I.doorIn.x) < .4 &&
        (p.z - I.z) * I.door.side >= lv.d / 2 - .3 &&
        (p.z - I.z) * I.door.side < (I.doorOut.z - I.z) * I.door.side - .5;
      if (atDoor || Math.abs(p.x - I.x) < lv.w / 2 + .2 && Math.abs(p.z - I.z) < lv.d / 2 + .2) {
        // 奥の壁へ向けず、まず戸口の幅に体をそろえてから外へ歩く。
        hallPoint.x = I.doorIn.x;
        hallPoint.z = Math.abs(p.x - I.doorIn.x) > .35 ? I.doorIn.z : I.doorOut.z;
        return hallPoint;
      }
      if (!crossesHall(p, want, h)) continue;
      let best = Infinity, first = null;
      for (const a of h.corners) {
        if (crossesHall(p, a, h) || rt.army.wallBetween(p, -1, a, false)) continue;
        for (const b of h.corners) {
          if (crossesHall(a, b, h) || crossesHall(b, want, h) ||
              rt.army.wallBetween(a, -1, b, false) || rt.army.wallBetween(b, -1, want, false)) continue;
          const distance = Math.hypot(p.x - a.x, p.z - a.z) + Math.hypot(a.x - b.x, a.z - b.z) +
            Math.hypot(b.x - want.x, b.z - want.z);
          if (distance < best) {
            best = distance;
            first = Math.hypot(p.x - a.x, p.z - a.z) < .6 ? b : a;
          }
        }
      }
      if (first) { hallPoint.x = first.x; hallPoint.z = first.z; return hallPoint; }
    }
    return want;
  };
  const exitPoint = { x: 0, z: 0, botRadius: .6 };
  const courtWay = (army, u, want) => {
    if (!u.isPlayer || rt.flags.echAdv) return null;
    const zone = passZone(rt);
    if (!zone?.test(u.pos.x, u.pos.z) || !zone.test(want.x, want.z)) return null;
    const next = aroundHall(u, want);
    return passCourtClear(army, u, next, zone) ? next : null;
  };
  W.def.runnerWay = (army, u, want) => courtWay(army, u, want) || kinome.world.runnerWay(army, u, want);
  const roadWay = (u, want) => {
    const F = rt.flags;
    const goal = F.echAdv ? F.echExitAt : F.roadPoint;
    if (!u.isPlayer || !F.step || !goal ||
        Math.hypot(want.x - goal.x, want.z - goal.z) >= .1) return null;
    // 平場の中から遠い折れ目へ投影すると、横の柵へ向かったり入口へ戻る。
    // 確保した郭では先に奥の口の内側へ寄り、そのまま三メートル外へ抜ける。
    // 11/15 クラウドわ：四城の後の殿の段も、観音丸の郭の内へ戻ったら北口から出す。前は道の芯へ投影して堂の脇で
    //   南へ歩き続け、act の bot が殿の段を六百秒余り出られなかった（跡 -18,-445）
    const held = F.echAdv ? (F.SZ.byId.kannon.test(u.pos.x, u.pos.z) ? 'kannon' : null)
      : F.souFell ? 'kinome_sou' : F.kannonFell ? 'kannon' : null;
    if (held && F.SZ.byId[held].test(u.pos.x, u.pos.z)) {
      const mouth = held === 'kinome_sou' ? EXIT_KINOME : EXIT_KANNON;
      exitPoint.x = mouth[0];
      exitPoint.z = mouth[1] + (Math.abs(u.pos.x - mouth[0]) < 2 && u.pos.z > mouth[1] - 4.2 ? 3 : -3);
      return aroundHall(u, exitPoint);
    }
    return kinome.world.runnerWay(rt.army, u, want,
      F.echAdv ? undefined : F.souFell ? kinomeForwardPaths : F.kannonFell ? kannonForwardPaths : undefined);
  };
  // 手当ての十字は既に柵・勾配を調べた行き先。本道へ再投影すると、
  // 安全な平場から柵際へ戻ってしまう。範囲の内側まで歩いて止まる。
  const retreatPoint = { x: 0, z: 0, botRadius: .45 };
  W.def.moveWay = (army, u, want) => {
    const cue = rt.hud.retreatGuide;
    if (u.isPlayer && cue?.active && cue.valid &&
        Math.hypot(want.x - cue.x, want.z - cue.z) < .1 &&
        echizen.botRetreatStepAllowed(rt, cue)) {
      retreatPoint.x = cue.x; retreatPoint.z = cue.z;
      return retreatPoint;
    }
    return courtWay(army, u, want) || roadWay(u, want) || kinome.world.moveWay(army, u, want);
  };
  // 札と地面の印も、自動操作と同じ道の芯・折れ目へ向ける。
  // 木戸内へ入る案内は既に途中の点なので、二重に経路を探さない。
  W.def.guideWay = (u, want) => roadWay(u, want) || want;
  W.def.guideMarkerWay = true;
  // 共通の山並みは目線を中心に半径330〜440mで動く。
  // 広い峠では実際の尾根の内側に入り、頭上に板の裏が見える。
  // この戦は実地形と、dressPass が地図の外へ置く山並みを使う。
  W.mountains.visible = false;
  // 六百メートルで高い山肌を切ると、切り口が空を横切る直線になる。
  // 地図の対角より先まで地面を描き、既存の霞と木・兵の間引きは保つ。
  const cameraFar = rt.camera.far;
  rt.camera.far = Math.max(cameraFar, W.half * 4);
  rt.camera.updateProjectionMatrix();
  // 空の球を遠方へ押すと、映り込み用の小さな球まで同じ深さになる。
  // 背景だけ画面を覆う三角形にし、雲・色・雨量は従来の入れ物を読む。
  // 視点の高さや遠方の切り取りに依存せず、毎コマ形や材質を作らない。
  const skyUniforms = { ...W.skyMat.uniforms,
    passProjection: { value: rt.camera.projectionMatrixInverse },
    passView: { value: rt.camera.matrixWorld } };
  const skyMaterial = new THREE.ShaderMaterial({
    uniforms: skyUniforms, depthTest: false, depthWrite: false, fog: false,
    vertexShader: `uniform mat4 passProjection, passView; varying vec3 vP;
      void main() {
        vP = mat3(passView) * (passProjection * vec4(position.xy, 1.0, 1.0)).xyz;
        gl_Position = vec4(position.xy, 1.0, 1.0);
      }`,
    fragmentShader: W.skyMat.fragmentShader,
  });
  W.sky.geometry.dispose();
  W.sky.geometry = new THREE.BufferGeometry();
  W.sky.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  W.sky.material = skyMaterial;
  W.sky.frustumCulled = false;
  W.sky.onBeforeRender = (renderer, scene, camera) => {
    skyUniforms.passProjection.value = camera.projectionMatrixInverse;
    skyUniforms.passView.value = camera.matrixWorld;
  };
  for (const c of courts) {
    const y = rt.flags.C.kuruwa[c.id].level, first = pos.length / 3;
    // 兵の足場は保ち、下の地面と同じ土・泥・草の斑を四メートルの格子で受ける。
    const nx = Math.ceil((c.x1 - c.x0) / 4), nz = Math.ceil((c.z1 - c.z0) / 4);
    for (let iz = 0; iz <= nz; iz++) for (let ix = 0; ix <= nx; ix++) {
      const x = c.x0 + (c.x1 - c.x0) * ix / nx, z = c.z0 + (c.z1 - c.z0) * iz / nz;
      pos.push(x, y + .04, z); uv.push(x * .23, z * .23);
      if (ix < nx && iz < nz) {
        const a = first + iz * (nx + 1) + ix, b = a + nx + 1;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    addDeck({ ...c, y: y + .04, name: '門内の土の平場' });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices); geo.computeVertexNormals();
  // 周囲の地表から混合率を補間し、別の茶色い長方形を貼り付けない。
  const sourceGeo = W.terrain.geometry, segments = sourceGeo.parameters.widthSegments;
  for (const name of ['splat', 'water', 'groundCover', 'color']) {
    const source = sourceGeo.attributes[name]; if (!source) continue;   // 色も写す（平場だけ明るい砂色の板に見えていた。10/28）
    const size = source.itemSize;
    const values = new Float32Array(pos.length / 3 * size);
    for (let i = 0; i < pos.length / 3; i++) {
      const gx = Math.max(0, Math.min(segments - .0001, (pos[i * 3] + W.half) / (2 * W.half) * segments));
      const gz = Math.max(0, Math.min(segments - .0001, (pos[i * 3 + 2] + W.half) / (2 * W.half) * segments));
      const ix = Math.floor(gx), iz = Math.floor(gz), tx = gx - ix, tz = gz - iz;
      const a = iz * (segments + 1) + ix, b = a + segments + 1;
      for (let j = 0; j < size; j++) values[i * size + j] =
        (source.array[a * size + j] * (1 - tx) + source.array[(a + 1) * size + j] * tx) * (1 - tz)
        + (source.array[b * size + j] * (1 - tx) + source.array[(b + 1) * size + j] * tx) * tz;
    }
    geo.setAttribute(name, new THREE.BufferAttribute(values, size));
  }
  // 大風雨に打たれた峠の土は暗く冷えた色。明るい黄土の板に見えていた（10/28）。郭の平場も同じ材質を写す。
  W.terrain.material.color.setRGB(.6, .58, .54);
  // 雨を吸った土は黄土でなく暗い焦げ茶。乾いた黄の土の段に見えていた（10/28）。草の緑は残し、土の色だけ沈める。
  { const m = W.terrain.material, compile = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.customProgramCacheKey = () => `${key}|越前の濡れ土`;
    m.onBeforeCompile = function (shader, renderer) {
      compile.call(this, shader, renderer);
      shader.fragmentShader = shader.fragmentShader.replace('diffuseColor.rgb *= col;', `
        // 灰がかった土も土として沈める（霧の下で白い板に見えていた。10/28 二度目）。草の緑だけ残す。
        float passEarth = clamp((col.r - col.g) * 6.0 + 0.62, 0.0, 1.0) * (1.0 - clamp((col.g - col.r) * 8.0, 0.0, 1.0));
        float passLum = dot(col, vec3(0.3, 0.59, 0.11));
        col = mix(col, vec3(passLum) * vec3(0.8, 0.66, 0.5), passEarth * 0.6);
        col *= mix(0.9, 0.5, passEarth);
        // 10/31 点付け：木戸の前の敷石の升が石畳に見えた。峠の土の道に戻す（敷石の斑は描かない）。
        diffuseColor.rgb *= col;`);
      shader.uniforms.uEchGate = ECH_GATE;
      shader.fragmentShader = 'uniform vec3 uEchGate;\nfloat echPaved = 0.0;\n' + shader.fragmentShader;
      // 雨を吸った土は照りを持つ。草は艶を足さず、茶の地肌だけ粗さを下げて濡れた光を返す（乾いた一枚の土に見えた。10/29）。
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', `
        {
          float wetEarth = clamp((diffuseColor.r - diffuseColor.g) * 14.0 + 0.35, 0.0, 1.0) * (1.0 - clamp((diffuseColor.g - diffuseColor.r) * 10.0, 0.0, 1.0));
          wetEarth = max(wetEarth, echPaved * 0.7);
          roughnessFactor = mix(roughnessFactor, min(roughnessFactor, 0.34), wetEarth * 0.85);
          diffuseColor.rgb *= mix(1.0, 0.82, wetEarth);
        }
        #include <normal_fragment_begin>`);
    };
    m.needsUpdate = true; }
  const soilMaterial = W.terrain.material.clone(), soilCompile = W.terrain.material.onBeforeCompile;
  const soilKey = W.terrain.material.customProgramCacheKey();
  soilMaterial.alphaTest = .5;
  soilMaterial.polygonOffset = true; soilMaterial.polygonOffsetFactor = -2; soilMaterial.polygonOffsetUnits = -2;
  const floor = new THREE.Mesh(geo, soilMaterial);
  // 土の縁を幅のある不揃いな斑へ。歩く床・柵・口は残す。
  const edgeSoil = courts.map(c => `
    passSoilEdge = max(passSoilEdge, smoothstep(0.0, 12.0, min(
      min(vPassSoil.x - ${c.x0.toFixed(4)}, ${c.x1.toFixed(4)} - vPassSoil.x),
      min(vPassSoil.y - ${c.z0.toFixed(4)}, ${c.z1.toFixed(4)} - vPassSoil.y))
      + sin(vPassSoil.x * 0.41) * sin(vPassSoil.y * 0.33) * 2.0));`).join('');
  floor.material.customProgramCacheKey = () => `${soilKey}|越前の平場の土の細かな縁`;
  floor.material.onBeforeCompile = function (shader, renderer) {
    soilCompile.call(this, shader, renderer);
    shader.vertexShader = 'varying vec2 vPassSoil;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvPassSoil = (modelMatrix * vec4(transformed, 1.0)).xz;');
    shader.fragmentShader = 'varying vec2 vPassSoil;\n' + shader.fragmentShader.replace('#include <alphamap_fragment>',
      // 半分の濃さで一斉に切ると、縁がまた大きな一枚の板になる。
      // 一画素の抜きで下の土へなじませ、透過の描画順や面は増やさない。
      `#include <alphamap_fragment>\nfloat passSoilEdge = 0.0;${edgeSoil}
       float passSoilGrain = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
       if (passSoilEdge <= passSoilGrain) discard;`);
  };
  floor.receiveShadow = true; rt.scene.add(floor);

  // 土だけの霞では梢と幹が濃く残る。共有材質ごとに一度だけ森にも同じ霞を使う。
  const fogMaterials = new Set();
  const fogMesh = mesh => {
    if (!mesh?.material) return;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of materials) if (!fogMaterials.has(mat)) {
      fogMaterials.add(mat); passSoilFog(mat);
      if (mat.map && mat.alphaTest > 0) {
        // 縮小された葉の薄い余白まで増幅すると、遠景に四角い板が残る。
        // 既存の葉の抜きだけを整え、幹・木の本数・描画回数は保つ。
        const compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
        mat.customProgramCacheKey = () => `${key}|越前の遠い葉の余白`;
        mat.onBeforeCompile = function (shader, renderer) {
          compile.call(this, shader, renderer);
          shader.fragmentShader = shader.fragmentShader.replace(
            'diffuseColor.a *= 1.0 + mipL * 0.28;',
            'if (diffuseColor.a < 0.12) discard;\n diffuseColor.a *= 1.0 + min(mipL, 2.0) * 0.15;');
        };
      }
    }
  };
  for (const mesh of [floor, W.terrain, W.farLand, ...W.treeMeshes, ...(W.farTreeMeshes || [])]) fogMesh(mesh);
  for (const batch of W.cullList || []) for (const source of batch.orig) fogMesh(source.m);
  for (const mesh of rt.scene.children) {
    if (mesh.isMesh && mesh.geometry.attributes.color && mesh.material.vertexColors &&
        mesh.material.map === dirtTex() && mesh.material.side === THREE.DoubleSide) {
      // 二メートル刻みの道の帯は、地表の格子の折れ目をまたいで
      // 土へ埋まり、残った三角形が黒い板に見える。越前は地表に
      // 焼き込んだ道の色を使う。道筋・足場・肩の草石は保つ。
      mesh.visible = false;
    }
  }

  // 近い木の抜きを一画素の細かな粒へ。形も影も増やさず、遠い木は従来のまま。
  for (const mesh of W.treeMeshes) {
    const mat = mesh.material, compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
    mat.customProgramCacheKey = () => `${key}|越前の細かな葉抜き`;
    mat.onBeforeCompile = function (shader, renderer) {
      compile.call(this, shader, renderer);
      shader.fragmentShader = shader.fragmentShader.replace(
        'diffuseColor.a *= smoothstep(1.5, 4.5, length(vViewPosition));',
        `if (length(vViewPosition) < 4.5) {
          vec2 passPixel = floor(gl_FragCoord.xy);
          float passGrain = fract(52.9829189 * fract(dot(passPixel, vec2(0.06711056, 0.00583715))));
          if (passGrain > smoothstep(1.2, 4.5, length(vViewPosition))) discard;
        }`).replace(
        'fract((q.x * 2.0 + q.y * 3.0) * 0.2 + fract(q.y * 0.5) * 0.5)',
        'fract(52.9829189 * fract(dot(q, vec2(0.06711056, 0.00583715))))');
    };
    mat.needsUpdate = true;
  }
  // 据えた物と運ぶ物の両方に、越前だけの切り口を使う。三か所の縄は既存の形を残す。
  const plainTaba = tabaGeo(), passTaba = tabaGeo(false, true);
  rt.scene.traverse(mesh => { if (mesh.isMesh && mesh.geometry === plainTaba) mesh.geometry = passTaba; });

  // 木戸・物見・竹束が手前で目線を塞ぐ時に透かす。弾除けの働きは変えない。
  // 材質・箱・線は初めに用意し、動く竹束も同じ参照で調べる。
  const viewParts = [], viewGroups = [], viewMeshes = new Set(), F = rt.flags;
  const addViewPart = (mesh, group = null) => {
    if (!mesh.isMesh || !mesh.material || viewMeshes.has(mesh)) return;
    viewMeshes.add(mesh);
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    const materials = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).map(mat => {
      const copy = mat.clone(), compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
      const visibility = { value: 1 };
      copy.userData.passVisibility = visibility;
      // 網目の抜きは携帯で黒い幕に見える。遮る面だけ滑らかに薄くする。
      copy.transparent = true; copy.depthWrite = true; copy.alphaHash = false;
      copy.forceSinglePass = true;
      copy.customProgramCacheKey = () => `${key}|越前の門の薄い透かし`;
      copy.onBeforeCompile = function (shader, renderer) {
        compile.call(this, shader, renderer);
        shader.uniforms.passVisibility = visibility;
        shader.fragmentShader = 'uniform float passVisibility;\n' + shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          'diffuseColor.a *= passVisibility;\n #include <opaque_fragment>');
      };
      return copy;
    });
    mesh.material = Array.isArray(mesh.material) ? materials : materials[0];
    viewParts.push({ mesh, materials, group, blocked: false, faded: false });
  };
  for (const part of [F.gateKannon, F.gateKinome, F.gateSaikoji, F.gateHachibuse,
    F.towerKannon, F.towerKinome, F.towerSaikoji, F.towerHachibuse]) {
    // 柱だけが薄れ、屋根が宙に残らないよう、一つの建物は一緒に透かす。
    const group = { blocked: false };
    viewGroups.push(group);
    for (const root of [part.mesh, part.frame]) if (root) root.traverse(mesh => addViewPart(mesh, group));
  }
  for (const tb of F.tabas || []) tb.m.traverse(mesh => addViewPart(mesh));   // tabaLite の LOD は近い形と軽い形の二つ
  // 束ねた板塀は、描く面の拾い直しを待つと視点だけが外へ抜ける。
  // 歩行と同じ塀から薄い箱を一度作り、開いた口と壊れた塀は通す。
  const cameraWalls = F.C.walls.filter(s => s.seg).map(s => {
    const [ax, az, bx, bz] = s.seg, length = Math.hypot(bx - ax, bz - az);
    const foot = Math.min(W.heightAt(ax, az), W.heightAt(bx, bz));
    return { s, ax, az, length, tx: (bx - ax) / length, tz: (bz - az) / length,
      bottom: foot - .3, top: Math.max(W.heightAt(ax, az), W.heightAt(bx, bz)) + (s.h || 1.8) + .25 };
  });
  const cameraBlock = W.cameraBlockFraction;
  W.cameraBlockFraction = (from, to) => {
    let hit = cameraBlock?.call(W, from, to) ?? null;
    const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
    for (const w of cameraWalls) {
      if (!w.s.alive || w.s.opened || !w.length) continue;
      const x = from.x - w.ax, z = from.z - w.az;
      let lo = 0, hi = hit ?? 1;
      for (let axis = 0; axis < 3; axis++) {
        const p = axis === 0 ? x * w.tx + z * w.tz : axis === 1 ? -x * w.tz + z * w.tx : from.y;
        const d = axis === 0 ? dx * w.tx + dz * w.tz : axis === 1 ? -dx * w.tz + dz * w.tx : dy;
        const a = axis === 0 ? -.25 : axis === 1 ? -.35 : w.bottom;
        const b = axis === 0 ? w.length + .25 : axis === 1 ? .35 : w.top;
        if (Math.abs(d) < .000001) {
          if (p < a || p > b) { hi = -1; break; }
        } else {
          const t0 = (a - p) / d, t1 = (b - p) / d;
          lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1));
          if (lo > hi) break;
        }
      }
      if (lo <= hi && lo > .0001 && lo < 1) hit = lo;
    }
    return hit;
  };
  const cameraTick = rt.player.updateCamera, direction = new THREE.Vector3();
  const target = new THREE.Vector3(), eye = new THREE.Vector3(), candidate = new THREE.Vector3();
  const box = new THREE.Box3(), ray = new THREE.Ray(), hit = new THREE.Vector3();
  let downView = false, fadeT = 0;
  const cameraGround = {};
  F.echizenCameraGround = cameraGround;
  rt.player.updateCamera = function (dt, camera) {
    // 開始札の間は低い所からの引きを止め、竹束の後ろの兵へ潜らない。
    if (rt.hud.introWaiting) this.introT = 0;
    cameraTick.call(this, dt, camera);
    const u = this.u, p = camera.position;
    // 空の球も峠の目線へ上げる。地表から三百メートル登っても
    // 球の端と遠方の切り取りで空に三角の色違いを残さない。
    if (!rt.game.photo) {
      if (!u.alive) {
        if (!downView) {
          target.copy(u.pos); target.y += 1.4;
          let score = Infinity;
          // 深手では高さで斜面を避けない。低い位置から見通せる側へ回る。
          for (const radius of [6, 9, 12]) for (let i = 0; i < 16; i++) {
            const angle = this.yaw + Math.PI + i * Math.PI / 8;
            const x = u.pos.x + Math.sin(angle) * radius, z = u.pos.z + Math.cos(angle) * radius;
            const y = groundAt(W, x, z, u.pos.y) + 1.5;
            if (Math.abs(y - target.y) > radius * .3) continue;
            candidate.set(x, y, z);
            let clear = true;
            for (let j = 1; j <= 12; j++) {
              const f = j / 12, sx = target.x + (x - target.x) * f, sz = target.z + (z - target.z) * f;
              if (target.y + (y - target.y) * f < W.heightAt(sx, sz) + .3) { clear = false; break; }
            }
            if (!clear || this.camBlockHit(target, candidate) !== null) continue;
            const cost = Math.abs(y - target.y) + Math.min(i, 16 - i) * .3 + radius * .05;
            if (cost < score) { score = cost; eye.copy(candidate); }
          }
          if (score === Infinity) {
            // 狭い所でも真上へ逃がさず、倒れた場所から戦場へ目を向ける。
            eye.copy(u.pos); eye.y = groundAt(W, eye.x, eye.z, u.pos.y) + 1.5;
            target.set(eye.x + Math.sin(this.yaw) * 8, eye.y, eye.z + Math.cos(this.yaw) * 8);
          }
          downView = true;
        }
        p.copy(eye); camera.up.set(0, 1, 0); camera.lookAt(target);
        this.camPos.copy(p);
      } else {
        downView = false;
        if (!rt.over && !this.aiming && this.fpK <= .5) {
          target.copy(u.pos); target.y += 1.4;
          if (passGroundView(W, target, p)) {
            const wall = this.camBlockHit(target, p);
            if (wall !== null) {
              p.lerpVectors(target, p, Math.max(0, wall - .25 / Math.max(.25, target.distanceTo(p))));
              passGroundView(W, target, p);
            }
            camera.up.set(0, 1, 0); camera.lookAt(target);
            this.camPos.copy(p);
          }
        } else if (!rt.over) {
          const y = groundAt(W, p.x, p.z, u.pos.y) + .8;
          if (p.y < y) {
            camera.getWorldDirection(direction); p.y = y;
            camera.up.set(0, 1, 0); direction.add(p); camera.lookAt(direction);
            this.camPos.copy(p);
          }
        }
      }
    }
    // 目の中心だけでなく手前の四隅も土の上へ。重傷の静止視点にも毎回適用する。
    if (!rt.game.photo) {
      if (u.alive && !this.aiming && this.fpK <= .5) {
        target.copy(u.pos); target.y += 1.4;
        const x = p.x, y = p.y, z = p.z;
        avoidCameraBodies(rt.army.units, u, target, p);
        if (p.x !== x || p.y !== y || p.z !== z) {
          passGroundView(W, target, p);
          camera.up.set(0, 1, 0); camera.lookAt(target);
        }
      }
      guardDrawCamera(W, camera, cameraGround);
      // 共通の補正は格子の地面だけを読む。重ねた土の手前の四隅も守る。
      camera.updateMatrixWorld();
      const e = camera.matrixWorld.elements;
      const h = camera.near * Math.tan(camera.fov * Math.PI / 360) / camera.zoom;
      let lift = 0;
      for (let i = 0; i < 5; i++) {
        const dx = i === 0 ? 0 : (i & 1 ? h : -h) * camera.aspect;
        const dy = i === 0 ? 0 : (i & 2 ? h : -h), dz = i === 0 ? 0 : -camera.near;
        const x = p.x + e[0] * dx + e[4] * dy + e[8] * dz;
        const y = p.y + e[1] * dx + e[5] * dy + e[9] * dz;
        const z = p.z + e[2] * dx + e[6] * dy + e[10] * dz;
        for (const c of courts) if (x >= c.x0 && x <= c.x1 && z >= c.z0 && z <= c.z1)
          lift = Math.max(lift, c.y + .12 - y);
      }
      if (lift > 0) { p.y += lift; camera.updateMatrixWorld(); }
      this.camPos.copy(p);
    }
    W.sky.position.copy(p);
    fadeT -= dt;
    if (fadeT > 0) return;
    fadeT = .12;
    camera.getWorldDirection(direction); ray.set(p, direction);
    for (const group of viewGroups) group.blocked = false;
    for (const part of viewParts) {
      const mesh = part.mesh;
      mesh.updateWorldMatrix(true, false);
      // 12/19 クラウドせ：後から形が差し替わると囲みが空で落ちた（開戦の一歩目）。無ければその場で求める。
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
      box.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld).expandByScalar(.8);
      // 中心線の外の門柱も、目のすぐ脇で画面を覆う間は透かす。
      part.blocked = mesh.visible && (box.distanceToPoint(p) < 4 ||
        (ray.intersectBox(box, hit) !== null && hit.distanceToSquared(p) < 36));
      if (part.group && part.blocked) part.group.blocked = true;
    }
    for (const part of viewParts) {
      const faded = !rt.game.photo && part.mesh.visible && (part.group ? part.group.blocked : part.blocked);
      if (part.faded === faded) continue;
      part.faded = faded;
      // 目を遮る屋根と柱だけ薄くし、点々の幕を戦場へ重ねない。
      // 視点が離れたら全て戻す。材質の再作成・再コンパイルはしない。
      // 薄く残すと、内側から見た竹束や屋根が霧の中の透けた建物の絵として二重に重なる。遮る間は描かない。
      for (const mat of part.materials) {
        mat.userData.passVisibility.value = 1;
        mat.visible = !faded;
      }
    }
  };
  // 郭の守兵も開戦から索敵する。塀と本来の持ち場を保ち、時計で応戦を止めない。
  // 深手は出血の共通札一つに任せ、同じ退避の声を重ねない。
  rt.player.treatmentHint = true;
  rt.retreatCallN = 4;
  // 持ち場の手前の道肩に半ば埋まった岩と根の草、捨てた俵・材木、踏まれた泥（共通の stage_dress）。
  // 陣小屋・柵・幟は既にあるので足さない。道の上と篝火（大風雨）は置かない。
  // 開戦の旗（ake）の所から西の陣小屋を向く画面が最初の二十五秒に写る（10/28 の採点の画面）。
  dressStage(rt, { at: rt.flags.passOpeningPost, heading: -1.75, huts: 0, fence: false, flag: false, yagura: false, clutter: 5, fire: false, rocks: 0, wet: .9, // 角の立つ大岩が画面の右下を塞いだ（10/29 18:10 採点）。岩は置かない。
    avoid: (x, z) => {
      if (ECHIZEN_PATHS.some(path => distToPolyline(x, z, path) < 4)) return true;
      // 開戦位置の材木も長さ全体を支える。中心が平らでも道肩へ端を浮かせない。
      let low = Infinity, high = -Infinity;
      for (let dx = -2.2; dx <= 2.2; dx += .55) for (let dz = -2.2; dz <= 2.2; dz += .55) {
        const y = rt.world.heightAt(x + dx, z + dz);
        low = Math.min(low, y); high = Math.max(high, y);
      }
      return !Number.isFinite(high - low) || high - low > .2;
    } });
  const dispose = rt.dispose;
  rt.dispose = function (...args) {
    layout.remove();
    rt.camera.far = cameraFar;
    rt.camera.updateProjectionMatrix();
    W.sky.geometry.dispose();
    skyMaterial.dispose();
    return dispose.apply(this, args);
  };
};

// 10/30：木戸の前の押し合いで、組の後ろの者を突っ立たせない（20人中1人しか動かなかった）。
// 先手と打って出た一揆勢の徒歩の兵だけ。届く者は今までどおり斬り、届かぬ者は斬り結ぶ前の味方の背へ詰めて押し、
// 前に味方のいない者は敵の脇へ出て槍を合わせる。兵・形・材質は足さず、行き先と見張る相手だけを替える。
function gatePress(rt) {
  const F = rt.flags, P = rt.player.u, A = rt.army;
  const groups = [F.ake?.real, F.gateSally?.real];
  if (!groups[1] || !groups[1].count || groups[1].routed) return;
  for (const g of groups) {
    if (!g || !g.count) continue;
    for (const u of g.units) {
      if (!u.alive || u.fleeing || u.mounted || u.woundOut || u.downed || u.gone || u.atk || u.swing || u.hit
        || u.type === 'gun' || u.type === 'bow' || u.dragging) continue;
      if (Math.abs(u.pos.x - P.pos.x) > 32 || Math.abs(u.pos.z - P.pos.z) > 32) continue;
      if (u.moveTo === u._pressPt) u.moveTo = null;
      if (u.pressBack?._pressBy === u) u.pressBack._pressBy = null;
      u.pressBack = null;
      const tg = u.target;
      // 共通の壁よけを、この押し合いの補助で上書きしない。
      // 塀の向こうや戦えない負傷兵へ寄せると、木戸前の列が壁に張り付く。
      const canPress = o => passFighter(o) && o.team !== u.team &&
        Math.abs(o.pos.y - u.pos.y) < 2 && !A.wallBetween(u.pos, -1, o.pos, false);
      const foe = canPress(tg) ? tg : A.nearestEnemy(u, 12, canPress);
      if (!foe) continue;
      const fx = foe.pos.x - u.pos.x, fz = foe.pos.z - u.pos.z, d = Math.hypot(fx, fz) || 1;
      const reach = u.reach || 2;
      if (tg === foe && d <= reach + 0.4) continue;
      // 前で斬り結ぶ同じ組の者（敵に自分より近い者）の背へ
      let fr = null, best = 20;
      for (const o of g.units) {
        // 負傷して離脱した者の背を追うと、後列も戦えない場所で止まる。
        if (o === u || !EC_FUCHU.pursuer(o) || o.mounted || o.type === 'gun' || o.type === 'bow') continue;
        const ot = o.swing?.target || o.atk?.target || o.target;
        if (!canPress(ot)) continue;
        if (Math.hypot(ot.pos.x - o.pos.x, ot.pos.z - o.pos.z) > (o.reach || 2) + 1) continue;
        if (Math.hypot(foe.pos.x - o.pos.x, foe.pos.z - o.pos.z) > d - 0.6) continue;
        const k = (o.pos.x - u.pos.x) ** 2 + (o.pos.z - u.pos.z) ** 2;
        if (k < best && !(o._pressBy && o._pressBy !== u && o._pressBy.alive && o._pressBy.pressBack === o)) { best = k; fr = o; }
      }
      const pt = u._pressPt || (u._pressPt = { x: 0, z: 0 });
      u.watch = foe;
      if (fr) {
        const ot = fr.swing?.target || fr.atk?.target || fr.target;
        const bx = fr.pos.x - ot.pos.x, bz = fr.pos.z - ot.pos.z, bl = Math.hypot(bx, bz) || 1;
        pt.x = fr.pos.x + bx / bl * 1.05; pt.z = fr.pos.z + bz / bl * 1.05;
        u.pressBack = fr; fr._pressBy = u;
      } else {
        // 前が空いている：敵の脇（左右に一歩ずらす）の間合いへ出る
        const side = u.id % 2 ? 1 : -1, r = reach * 0.85;
        pt.x = foe.pos.x - fx / d * r + (-fz / d) * side * 0.9; pt.z = foe.pos.z - fz / d * r + (fx / d) * side * 0.9;
        u.pressBack = null;
      }
      if (A.wallBetween(u.pos, -1, pt, false) || !rt.world.walkable(pt.x, pt.z)) {
        if (fr && fr._pressBy === u) fr._pressBy = null;
        u.pressBack = null;
        continue;
      }
      u.moveTo = pt;
    }
  }
}

// 11/16 クラウドせ（K281 越前の厚み）：本物の兵が 225〜235 人で上限 250 に詰まり、待つ備（新手 28 人）が作れず
//   本人から 30〜60m の敵が 90秒25・200秒1 だった（150m より先に峠口へ残った味方が 50〜104 人）。
//   四秒ごとに、本人から 130m より遠い名の無い味方を外して、新手一組ぶんの枠（上限−32）を空ける。敵の守兵（後の郭の数え）は外さない。
function echizenRoom(rt) {
  const F = rt.flags, me = rt.player?.u;
  if (!me || F.echAdv || rt.t < (echizen.reserveFrom ?? 40) || (F._roomT || 0) > rt.t) return;
  F._roomT = rt.t + 4;
  let n = 0; for (const u of rt.army.units) if (u.alive && !u.gone) n++;
  const over = n - ((rt.def?.realCap ?? 250) - 32);
  if (over > 0) pruneFar(rt, me, over, (u) => u.team === me.team && !u.group?.isPlayerSquad, 130);
}
// 11/22 クラウド 越前の持ち主（K564）：記憶4GB 以下の携帯（?mem=4・MEM_BUDGET.real＝205）で本物の兵が予算を越えた（描かずの数え 30秒 225・60秒 219）。
//   先に本人から百三十m より遠い名の無い味方（峠口に残る先手・行軍の列）を外し、なお越える時だけ越前一向の手（遠く見えない待ちの組を六人まで）。
//   記憶の多い端末とパソコンは今まで通り。前線の兵と斬り合いは減らさない
function echizenMemCap(rt, dt) {
  const F = rt.flags, me = rt.player?.u;
  //   11/28 クラウド 越前の持ち主（K564）：記憶の分からない iPhone（MEM_BUDGET.real 無し）で release_gate --mobile の本物の兵の山が 279（上限 250 越え）。
  //   鳶ヶ巣と同じく、予算が無くても戦の上限（realCapOf＝250）で外す。越えた時は 0.5 秒後に数え直す
  if (!isTouch || !me) return;
  if ((F._ecMemT = (F._ecMemT || 0) - dt) <= 0) {
    // 12/05 クラウド 越前の持ち主（K659・一秒ごとの携帯の描かずの数え）：100秒に一揆の新手（十七人）が湧いた所で 270＝上限250 を一〜三秒越えていた（数え直しが三秒ごと）。
    //   一秒ごとに数え直し、越えた時は次の一秒を待たず 0.5 秒後に外す（数えは兵の数だけの軽い巡り）
    F._ecMemT = 1;
    let n = 0; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') n++;
    const over = n - realCapOf(rt.def);
    if (over > 0) F._ecMemT = 0.5;
    // 11/28 22:50 クラウド 越前の持ち主（K582・act bot 信長の版 --mobile 2230・2241・2243：7本中5本 100秒で「先手も後備えも別手も崩れた」の負け）：
    //   信長で遊ぶ時は本人が後ろの本陣に居て、先手・後備え・東西の別手が皆 六十〜百三十m より遠く、名の無い備なので外しで空になり崩れた。
    //   負けを決める四つの備は、生きた兵が八人以下なら外さない（足軽の版は本人がその中に居るので今まで通り）
    const wingN = new Map();
    for (const b of [F.ake, F.reserve, F.east, F.west]) { const g = b?.real; if (g?.units) wingN.set(g, g.units.filter((v) => v.alive && !v.gone).length); }
    const wingKeep = (u) => { const c = wingN.get(u.group); if (c == null) return false; if (c <= 8) return true; wingN.set(u.group, c - 1); return false; };
    let left = over > 0 ? over - pruneFar(rt, me, over, (u) => u.team === me.team && !u.group?.isPlayerSquad && !u.atk && !wingKeep(u), 130) : 0;
    // 行軍の列（飾り・狙われず斬り合わない十八人）は、着いた後か本人とカメラから四十m 外・カメラの後ろの者から外す（三人は残す）
    const mg = rt.flags.marchG, cam = rt.camera?.position;
    if (left > 0 && mg?.units) {
      const fw = cam && rt.camera.getWorldDirection ? rt.camera.getWorldDirection(new THREE.Vector3()) : null;
      const live = mg.units.filter((u) => u.alive && !u.gone && !u.name && u.type !== 'busho');
      for (const u of live.reverse()) {
        if (left <= 0 || mg.units.filter((v) => v.alive && !v.gone).length <= 3) break;
        const dm = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
        const bh = fw && cam && ((u.pos.x - cam.x) * fw.x + (u.pos.z - cam.z) * fw.z) < 0;
        if (dm < 40 && !bh) continue;
        try { rt.army.despawn(u); left--; } catch (e) { /* そのまま */ }
      }
    }
    // 11/28 クラウド 越前の持ち主（K564・探りの数え）：116秒 木ノ芽の段で山 275＝味方の後ろの塊が皆 百三十m の内に居て外れなかった。
    //   なお越える時は、六十m より遠い名無しの味方で、斬り合っていない（狙い無し・攻め無し）者から遠い順に外す（前線と斬り合いは減らさない）
    if (left > 0) left -= pruneFar(rt, me, left, (u) => u.team === me.team && !u.group?.isPlayerSquad && !u.atk && !u.target && !wingKeep(u), 60);
    // 11/28 18:20 クラウド 越前の持ち主（K564・探りの数え 85秒 木ノ芽の段 山 271）：残りは布陣図の後ろの備（fujin_place の keep＝u.keepReal・十七組 4〜6人）で pruneFar が外さない。
    //   なお越える時だけ、六十m より遠く斬り合っていない keepReal の名無しの味方を遠い順に外す。一組は三人まで残す（K127 振り返ると備が見える）
    if (left > 0) {
      const cand = [];
      for (const u of rt.army.units) {
        if (!u.alive || u.gone || !u.keepReal || u.team !== me.team || u.name || u.isPlayer || u.isSub || u.type === 'busho' || u.isStruct || u.atk || u.target || !u.group || u.group.isPlayerSquad || wingN.has(u.group)) continue;
        const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
        if (d > 60) cand.push([d, u]);
      }
      cand.sort((a, c) => c[0] - a[0]);
      const gl = new Map();
      for (const [, u] of cand) {
        if (left <= 0) break;
        const g = u.group;
        if (!gl.has(g)) gl.set(g, (g.units || []).filter((v) => v.alive && !v.gone).length);
        if (gl.get(g) <= 3) continue;
        try { rt.army.despawn(u); gl.set(g, gl.get(g) - 1); left--; } catch (e) { /* そのまま */ }
      }
    }
  }
  // 11/28 19:40 クラウド 越前の持ち主（K564・_ech_memcount MOBILE=1 の数え：記憶の分からない iPhone で 30秒 264・60秒 261＝上限250越え）：
  //   越前一向の手は MEM_BUDGET.real が無いと上限が無限で何もしなかった。予算が無い時は戦の上限（realCapOf＝250）を渡す（記憶4GB の携帯は今まで通り予算205）
  ikkoMemCap(rt, dt, MEM_BUDGET.real == null ? realCapOf(rt.def) : undefined);
}
// 11/18 クラウド（echizen 持ち主・act bot 298秒 kinome）：郭を落とすたびの組の補い（b_kinome onZoneFall）の間に、組が皆 負傷・逃亡のまま
//   「続け」を出しても誰も居なかった。段の途中でも、動ける組が四分の一以下のまま八秒なら（92秒 観音丸で十四人のうち十一人が動けない）後から登る味方から組に入れる（段ごとに二度まで・三十秒あけ・八秒待つ・本人の後ろ五m）
function squadMendMid(rt, dt) {
  const F = rt.flags, want = Math.min(RANKS[rt.G?.rank]?.squad || 0, 12);
  if (want < 2 || rt.over || F.ending || !rt.squad) return;
  const key = 'mid_' + (F.echAdv ? 'adv' : rt.phase);
  // 11/18 03:40 クラウド echizen 持ち主（act bot 511秒 hon：「続け」の組六人中五人が三百五十m 先へ逃げたまま組に数わる・繕いは段に二度で尽きていた）：
  //   四十m より遠くへ逃げた名無しの者は、繕いを待たず二秒ごとに組の名簿から外す。繕いは段ごとに三度まで
  if ((F._sqPruneT = (F._sqPruneT || 0) - dt) <= 0) {
    F._sqPruneT = 2; const p = rt.player.u.pos;
    for (let i = rt.squad.length - 1; i >= 0; i--) { const u = rt.squad[i]; if (u.alive && u.fleeing && !u.roster && !u.isPlayer && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 40) rt.squad.splice(i, 1); }
  }
  // 11/19 02:35 クラウド echizen 持ち主：二十四m に縮めた版は戻した（act bot 0226 が観音丸 102秒で倒れた＝四十m 内の組の立て直し squadRally の前に組から外れる）
  let able = 0;   // 毎コマ配列を作らずに数える
  // 11/18 22:50 クラウド echizen 持ち主（act bot 2240・2241 の 219・242秒 kinome：「続け」の組四人のうち三人が後ろへ下がる手負い（rearWound）＝逃げでないので
  //   動ける者に数わり、繕いが始まらなかった）：後ろへ下がる手負い・戦えぬ手負いも動けない者に数える
  for (const u of rt.squad) if (u.alive && !u.downed && !u.fleeing && !u.rearWound && !u.woundOut) able++;
  // 11/18 kinome-owner-1118d（act bot 156秒 kinome：組の七人が皆 逃げたまま「続け」）：段ごとの二度を使い切っても、動ける者が一人もいなければ四度まで足す
  if (((F.squadMend ||= {})[key] || 0) >= (able ? 3 : 4) || rt.t - (F._mendAt ?? -99) < 30) return;
  // 11/18 03:30 クラウド echizen 持ち主（act bot 416秒 hon：「続け」の組十人中七人が逃げたまま＝四分の一の決まりに届かず繕わない）：五分の二以下で繕う
  F._mendT = able * 5 > want * 2 ? 0 : (F._mendT || 0) + dt;
  if (F._mendT < 8) return;
  F._mendT = 0; F.squadMend[key] = (F.squadMend[key] || 0) + 1; F._mendAt = rt.t;
  const p = rt.player.u.pos, a = rt.player.yaw || 0;
  // 11/18 02:40 クラウド echizen 持ち主：逃げた名無しの者は組の名簿から外し、ただの退く味方にする（act bot：主郭の段で「続け」の組の十人中九人が逃げたまま組に数わっていた）
  for (let i = rt.squad.length - 1; i >= 0; i--) { const u = rt.squad[i]; if (u.alive && (u.fleeing || u.rearWound || u.woundOut) && !u.roster && !u.isPlayer) rt.squad.splice(i, 1); }   // 後ろへ下がる手負いも外す
  try { rt.makeSquad({ x: p.x - Math.sin(a) * 5, z: p.z - Math.cos(a) * 5 }, a, [{ kind: 'spear', n: want - able, members: [] }]); } catch (e) { /* 呼べなければ今の組のまま */ }
}

// 11/18 kinome-owner-1118c（act bot r2：64秒・135秒 観音丸の木戸前で組の十〜十四人が崩れて逃げ、477秒にも逃げたまま「続け」）：
//   一度崩れた組は得物を捨てて戻らない（army_groups.js rallySquad は捨てた者を集めない）。本人が組の四十m 内で命が四割より多い間は（二十五m では本道を駆け上がる本人に遅れた組が 205秒に崩れた）、
//   組頭の声の届く所として組を崩さない（傷つく・倒れるのは今のまま）。本人が離れるか深手なら、今まで通り崩れる
function squadRally(rt, g, al) {
  const F = rt.flags;
  g._ekRallyT = 0; g.routed = false; g.morale = Math.max(g.morale || 0, 50); g.order = 'follow'; g.focus = null;
  for (const u of al) {
    if (u.fleeing && (u.wpnKind === 'none' || !u.wpn)) { try { rt.army.drawSidearm(u); } catch (e) { continue; } }
    u.fleeing = false; u.routIn = undefined; u.moraleFleeDir = null; u.fright = 0; u.target = null; u.atk = null; u.confused = 0; u.aiT = 0.5; u._ekFleeT = 0; u._ekRosT = 0;
    if (!rt.squad.includes(u)) rt.squad.push(u);
  }
  if (!F._ekRallySaid || rt.t - F._ekRallySaid > 30) { F._ekRallySaid = rt.t; rt.say('組の者', '頭は討たれたが、まだ戦える！　お主に付いて参る！', 3); }
}

// 11/18 07:20 クラウド echizen 持ち主（echizen-owner-1118h・act bot 268秒 hon：頭の討たれた組（初め二十人）の残る七人が皆 逃げたまま「続け」＝敵が27m にいて八秒待ちの立て直しが始まらない）：
//   本人が「続け」「掛かれ」を叫んだ時は、本人が深手（三割未満）でなく、本人の八m 内に敵がいなければ、本人の三十m 内の崩れた組の者をその場で呼び戻す（組頭の声）。
//   三十m より遠くへ逃げた名無しは組から外す（空いた所は squadMendMid が後ろから足す）
function squadCallBack(rt, id) {
  if (!['follow', 'attack', 'focus', 'yari', 'rally'].includes(id) || !rt.squad || rt.over || rt.flags.ending) return;
  const P = rt.player?.u;
  if (!P?.alive || P.hp < (P.maxHp || 110) * 0.3) return;
  // 11/19 04:25 クラウド echizen 持ち主（act bot 0411 325秒 hon：「続け」の組八人が皆 逃・頭無・四十四m＝本人が斬り合いの最中（八m 内に敵）で呼び戻さず、
  //   名簿持ちの家来は四十二m の外でも組から外せず残っていた）：斬り合いの最中でも呼び戻す（組頭の声）。名簿持ちの家来は七十m まで主の声に戻る
  for (let i = rt.squad.length - 1; i >= 0; i--) { const u = rt.squad[i]; if (u.alive && u.fleeing && !u.roster && !u.isPlayer && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 42) rt.squad.splice(i, 1); }
  // 11/19 02:52 クラウド echizen 持ち主（act bot 0218・0246 hon：「続け」で組の皆が二十九〜三十五m で逃げたまま）：呼び戻す遠さを三十→四十二m に
  for (const g of rt.squadGroups || []) {
    if (!g.routed) continue;
    const al = g.units.filter((q) => q.alive && !q.gone && !q.isPlayer && !q.downed && !q.woundOut && !q.rearWound && !q.dragging && Math.hypot(q.pos.x - P.pos.x, q.pos.z - P.pos.z) < (q.roster ? 70 : 42));
    if (al.length) squadRally(rt, g, al);
  }
}

function squadSteady(rt, dt) {
  const F = rt.flags, P = rt.player?.u;
  if ((F._sqSteadyT = (F._sqSteadyT || 0) - dt) > 0 || !P) return;
  F._sqSteadyT = 1;
  const strong = P.alive && P.hp > (P.maxHp || 110) * 0.4 && !F.ending;
  // 11/18 夜50-05（act bot 95秒 kannon・292秒：組頭の討たれた本人の組（初め二十人）が崩れ、残る八人が皆 逃げたまま「続け」に応えない）：
  //   崩れた本人の組は、本人が深手でなく、組の者と本人の二十五m 内に敵がいない時が八秒続けば、本人の声で立て直す（士気を半ばへ・逃げを止める）
  for (const g of rt.squadGroups || []) {
    if (!g.routed || !strong) { g._ekRallyT = 0; continue; }
    const al = g.units.filter((q) => q.alive && !q.gone && !q.isPlayer && !q.downed && !q.woundOut && !q.rearWound && !q.dragging);
    if (!al.length) continue;
    let foe = false;
    for (const q of [P, ...al]) {
      rt.army.forNear?.(q.pos.x, q.pos.z, 25, (o) => { if (!foe && o.alive && o.team !== P.team && !o.fleeing && !o.civ && !o.isStruct && Math.hypot(o.pos.x - q.pos.x, o.pos.z - q.pos.z) < 25) foe = true; });
      if (foe) break;
    }
    if (foe) { g._ekRallyT = 0; continue; }
    if ((g._ekRallyT = (g._ekRallyT || 0) + 1) < 8) continue;
    squadRally(rt, g, al);
  }
  // 11/18 kinome-owner-1118d（act bot 156秒 kinome・405秒 hon：頭の討たれた初めの組（二十人）の七人が皆 逃げたまま「続け」）：
  //   逃げて十二秒たっても戻らない名無しの者は、組の名簿から外してただの退く味方にする（空いた所は squadMendMid が後ろから足す）
  if (rt.squad) for (let i = rt.squad.length - 1; i >= 0; i--) {
    const u = rt.squad[i];
    if (!u.alive || u.isPlayer || u.roster || !u.fleeing) { if (u.alive) u._ekFleeT = 0; continue; }
    if ((u._ekFleeT = (u._ekFleeT || 0) + 1) > 12) rt.squad.splice(i, 1);
  }
  // 11/18 04:45 クラウド echizen 持ち主（echizen-owner-1118e・act bot 258秒 fuku・569秒 end：「続け」の組に逃げたままの五人＝名簿持ちの家来）：
  //   名簿持ちは組から外せない。得物を捨てた者は rallySquad が集めないので、逃げて十二秒たち、本人が深手でなく二十五m 内に敵がいなければ、
  //   脇差を抜いて崩れていない本人の組へ戻る（家来は主の元へ帰る）
  const home = strong && (rt.squadGroups || []).find((g) => !g.routed && g.units.some((q) => q.alive && !q.fleeing && !q.isPlayer));
  // 11/18 08:45 クラウド echizen 持ち主（act bot 221秒 kinome：組頭の討たれた組（初め二十人）の名簿持ち五人が皆 逃げたまま「続け」＝戻る先の組が無い）：
  //   崩れていない組が無い時は、逃げて十二秒・二十五m 内に敵のいない名簿持ちが脇差を抜き、自分の組を本人の声で立て直す（squadRally）
  if (strong && rt.squad) for (const u of rt.squad) {
    if (!u.alive || u.isPlayer || !u.roster || !u.fleeing || u.downed || u.woundOut || u.rearWound || u.dragging) { if (u.alive && u.roster) u._ekRosT = 0; continue; }
    if ((u._ekRosT = (u._ekRosT || 0) + 1) <= 12) continue;
    let foe = false;
    rt.army.forNear?.(u.pos.x, u.pos.z, 25, (o) => { if (!foe && o.alive && o.team !== u.team && !o.fleeing && !o.civ && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 25) foe = true; });
    if (foe) continue;
    if (!home) { if (u.group?.routed) { try { squadRally(rt, u.group, [u]); } catch (e) { /* 立て直せなければ今のまま */ } } continue; }
    if (u.wpnKind === 'none' || !u.wpn) { try { rt.army.drawSidearm(u); } catch (e) { continue; } }
    if (u.group !== home) {
      const og = u.group; if (og?.units) og.units = og.units.filter((q) => q !== u); u.group = home; home.units.push(u); home.initial = Math.max(home.initial || 0, home.units.length);   // 初めの数も足す（人数が初めより多いと数えない）
      // 11/18 19:30 クラウド echizen 持ち主（act bot 330秒 fuku・描かずの通し 353秒：移った名簿持ちが元の組の持ち場番号17のまま、八人の組の
      //   並びの外を目指して百四十m 後ろで三十秒立ち、歩いても追い付かなかった）→ 移った組の空いている一番小さい番号へ付け替える
      const used = new Set(home.units.filter((q) => q !== u && q.alive && !q.gone).map((q) => q.slot));
      let s = 0; while (used.has(s)) s++; u.slot = s; home._slotChkAt = 0; home._fitAt = 0;
    }
    u.fleeing = false; u.routIn = undefined; u.target = null; u.atk = null; u.confused = 0; u.aiT = 0.5; u._ekRosT = 0;
  }
  for (const g of rt.squadGroups || []) {
    if (g.routed) continue;
    const c = g.center();
    g.noRout = strong && Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 40;
  }
}

// 12/12 19:50 UTC クラウド 越前の持ち主（19:20 の残り【未】・act bot 1836：行軍の列（march_open.js の飾り）の二人が峠口 (26,-583) で
//   55〜261秒 path のまま立つ。march_open の掛け直しは九十秒で終わり、着かない者が歩みの姿で残る）
//   → 九十五秒を過ぎて列が道の歩み（path）のまま真ん中が八秒で一m も進まなければ、その場で着いた事にして槍を揃えて待たせる（数・場所は同じ・?k1212ems=0 で前）
const EC_MS_OFF = typeof location !== 'undefined' && /[?&]k1212ems=0/.test(location.search);
function echizenMarchSettle(rt) {
  if (EC_MS_OFF || rt.t < 95 || rt.t < (rt.flags.ecMsAt || 0)) return;
  rt.flags.ecMsAt = rt.t + 2;
  // 列は march_open の F.marchG だけでなく march_prologue.js の『行軍の列』（g.prologue・数組）もある（act bot 1954・2002：(26,-583) の三人はこちら）
  for (const g of rt.army.groups) {
    if (!g.marchDeco || g.team !== 0 || !g.units) continue;
    if (g.order !== 'path') { g._ecMsC = null; g._ecMsK = 0; continue; }   // 着いた後に道の歩みへ戻される事がある（form=yari のまま ord=path）
    if (rt.t < (g._ecMsAt || 0)) continue;
    g._ecMsAt = rt.t + 8;
    // 列の真ん中は道の詰まりで揺れて一m を越える事がある（1954〜2006 の六本で掛からず）→ 道の点（pathIdx）が二回続けて進まない事でも見る
    const c = g.center?.(); if (!c) continue;
    const last = g._ecMsC; g._ecMsC = { x: c.x, z: c.z, i: g.pathIdx | 0 };
    if (!last || (Math.hypot(c.x - last.x, c.z - last.z) > 1 && last.i !== (g.pathIdx | 0))) { g._ecMsK = 0; continue; }
    if (last.i === (g.pathIdx | 0) && !g._ecMsK) { g._ecMsK = 1; continue; }   // 点の止まりは二回（十六秒）続いた時だけ
    g._marchDone = true; g.order = 'hold'; g.path = null; g.formation = 'yari'; g.yariRanks = 3; g._ecMsC = null;
    if (g.anchor) { g.anchor.x = c.x; g.anchor.z = c.z; }
    for (const u of g.units) if (u.alive) { u.moveTo = null; if (u.vel) u.vel.x = u.vel.z = 0; }
  }
}
// 12/12 20:05 UTC クラウド 越前の持ち主（act bot --mobile 1944 の★★：321秒 主郭の段で『鉢伏城の衆徒 一』十九人が attack のまま (-45,32) に重なり、
//   散らしの一秒後にまた一点へ戻る＝行き先（十三m 先）が柵の向こうで塞がれ、斬る相手もいない）
//   （act bot 1959：266秒 副郭の段でも同じ組が本人の四十二m 先・塀の向こうで重なり直した）
//   → 斬り合わず本人の十五m 内にもいない一揆の attack の組が、散らされて十秒内に兵の半分より多く 0.5m 内へ重なり直したら、その場で待ち（hold）に替える
//     （持ち場の印は今の所。次の散らしで渦に開いて戻らない。数・強さは同じ・本人の十五m 内に一人でもいれば触らない・?k1212efs=0 で前）
const EC_FS_OFF = typeof location !== 'undefined' && /[?&]k1212efs=0/.test(location.search);
const EC_WH_OFF = typeof location !== 'undefined' && /[?&]k1225ewh=0\b/.test(location.search);
const EC_KD_OFF = typeof location !== 'undefined' && /[?&]k1219ekd=0/.test(location.search);
const EC_KD2_OFF = typeof location !== 'undefined' && /[?&]k1219ekd2=0/.test(location.search);
const EC_KD3_OFF = typeof location !== 'undefined' && /[?&]k1219ekd3=0/.test(location.search);
const EC_HSU_OFF = typeof location !== 'undefined' && /[?&]k1226ehs=0/.test(location.search);
const EC_MV_OFF = typeof location !== 'undefined' && /[?&]k1219emv=0/.test(location.search);
const EC_MV5_OFF = typeof location !== 'undefined' && /[?&]k1219emv5=0/.test(location.search);   // 12/19 12時 act bot 1155 の★★ 176秒『東尾根の伏せ勢 二 二』十八人が行き先4m の move で重なる→着いたと見る幅を三m→五m
const EC_MVN_OFF = typeof location !== 'undefined' && /[?&]k1219emvn=0/.test(location.search);
const EC_FS3_OFF = typeof location !== 'undefined' && /[?&]k1219efs3=0/.test(location.search);
const EC_FS4_OFF = typeof location !== 'undefined' && /[?&]k1219efs4=0/.test(location.search);
const EC_FS5_OFF = typeof location !== 'undefined' && /[?&]k1219efs5=0/.test(location.search);
const EC_PH_OFF = typeof location !== 'undefined' && /[?&]k1226eph=0/.test(location.search);
const EC_SR_OFF = typeof location !== 'undefined' && /[?&]k1226esr=0/.test(location.search);
const EC_PW_OFF = typeof location !== 'undefined' && /[?&]k1226epw=0/.test(location.search);
const EC_FO_OFF = typeof location !== 'undefined' && /[?&]k1227efo=0/.test(location.search);
const EC_EJR_OFF = typeof location !== 'undefined' && /[?&]k1227ejr=0/.test(location.search);
// 12/27 22:30 UTC クラウド 越前の一時間の持ち主（K1227EAF の根・act bot --mobile 描かず THREE_LOCAL POSLOG_X 2217 の 500〜816秒：終の逆寄せの三百秒、峠道へ回した『佐々成政の手』九人・『不破光治の手』六人が
//   hold のまま (1,-459)・(3,-456)＝本人の六十〜九十m 東で十二〜二十五m 低い所に立ち、『前田利家の手』十人は attack のまま (-15,-242)＝本人の百六十m 北の山の上に立ち通し＝本人のそばの味方が薄い元）：
//   本人の脇へ寄せる見張り（k1226eju）を峠道の手の hold にも掛け、届く遠さを百五十→二百m に（兵は足さず減らさず・湧かせない・描き方と出し入れは触らない・?k1227eho=0 で前）
const EC_EHO_OFF = typeof location !== 'undefined' && /[?&]k1227eho=0/.test(location.search);
const EC_GW_OFF = typeof location !== 'undefined' && /[?&]k1227egw=0/.test(location.search);
const EC_GL_OFF = typeof location !== 'undefined' && /[?&]k1219egl=0/.test(location.search);
const EC_FC_OFF = typeof location !== 'undefined' && /[?&]k1219efc=0/.test(location.search);   // 12/19 18:35 柵に貼り付く一揆の move を柵の手前の待ちへ
const EC_FC2_OFF = typeof location !== 'undefined' && /[?&]k1219efc2=0/.test(location.search);   // 12/19 20時 行き先無の move も柵の待ちへ・待ちへ替えた組に寄せの出し直しを四十五秒止める
const EC_MS2_OFF = typeof location !== 'undefined' && /[?&]k1220ems=0/.test(location.search);   // 12/20 行き先の遠い move のまま重なって止まる一揆の組も待ちへ
const EC_FP_OFF = typeof location !== 'undefined' && /[?&]k1219efp=0/.test(location.search);   // 12/19 15時 並べ直した絵の兵を置いた所に留める
// 12/23 03時 クラウド 越前の持ち主（act bot --mobile 0312 の★ 126秒 kinome：『鉢伏から木戸内へ加勢の門徒』の足軽二人が move・行き先10m のまま本人のすぐそばで六秒なにもしない）：
//   郭へ歩く（move）一揆の組の兵が本人の六m 内に来て相手が無ければ、本人へ向かせる（本人に掛かる者が三人までの間だけ・数と強さは同じ・?k1223emn=0 で前）
// 12/26 13:40 UTC クラウド 越前の一時間の持ち主（act bot 1237 の★★ 207秒『東尾根の伏せ勢 二 二』十九人・絵の兵18 が move・行き先0m のまま (-20,-92) に十組重なる）：
//   並べ直しは本人から四十五m より遠い絵の兵だけで、本人が木戸の段で四十五m 内にいると重なったままだった→四十五m 内でも画面の枠の外の絵の兵は、枠の外の席へ並べ直す（映っている兵は動かさない・兵を消さない・?k1226enr=0 で前）
const EC_NR_OFF = typeof location !== 'undefined' && /[?&]k1226enr=0/.test(location.search);
const EC_MD_OFF = typeof location !== 'undefined' && /[?&]k1223emd=0/.test(location.search);
const EC_HK_OFF = typeof location !== 'undefined' && /[?&]k1224ehk=0/.test(location.search);
const EC_HD_OFF = typeof location !== 'undefined' && /[?&]k1224ehd=0\b/.test(location.search);   // 12/24 13時 主郭で命六割を切れば二十秒の崩れ   // 12/24 10時 主郭の崩れは本人が三人討つか六十秒の後
const EC_HT_OFF = typeof location !== 'undefined' && /[?&]k1224eht=0/.test(location.search);   // 12/24 09時 峠口の本陣（丹羽長秀の旗本）の遠い重なりも並べ直す
const EC_DF_OFF = typeof location !== 'undefined' && /[?&]k1223edf=0/.test(location.search);
const EC_MN_OFF = typeof location !== 'undefined' && /[?&]k1223emn=0/.test(location.search);
function echizenMoveNearFoe(rt) {
  const F = rt.flags, me = rt.player?.u;
  if (EC_MN_OFF || !me?.alive || me.noTarget || rt.t < (F.ecMnAt || 0)) return;
  F.ecMnAt = rt.t + 0.5;
  const P = me.pos;
  let onMe = 0;
  for (const g of rt.army.groups) {
    if (g.team !== 1 || g.order !== 'move' || g.routed || !g.units?.length) continue;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.fleeing || u.downed || u.noTarget || u.isStruct || u.civ) continue;
      const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z);
      if (d > 6 || Math.abs(u.pos.y - P.y) > 3) continue;
      if (u.target === me) { onMe++; continue; }
      if (u.target || u.atk || onMe >= 3) continue;
      if (rt.army.wallBetween(u.pos, -1, P, false)) continue;
      u.target = me; u.aiT = Math.min(u.aiT || 0, 0.3); onMe++;
    }
  }
}
function echizenFarStackHold(rt) {
  const F = rt.flags, me = rt.player?.u?.pos;
  if (EC_FS_OFF || !me || rt.t < (F.ecFsAt || 0)) return;
  F.ecFsAt = rt.t + 1;
  // 12/19 15時 クラウド 越前の持ち主（act bot --mobile 1304 の★★ 256秒『鉢伏城の衆徒 二』十八人が hold のまま重なる・絵の兵17・散らし二秒前）：
  //   下の並べ直しで絵の兵を渦の席へ置いても、持ち場（anchor）を移した後の行き先（_farWant）が皆一点へ寄り、次の数秒で重なり直していた。
  //   並べ直した兵は、次の呼びで新しい行き先が出来た所で、置いた席を持ち場として留める（units.js の _farPin・depth_reserve と同じ。号令・合図・行き先が変われば外れる。?k1219efp=0 で前）
  if (!EC_FP_OFF && rt._ecFpL?.length) rt._ecFpL = rt._ecFpL.filter((e) => {
    const u = e.u, g = u.group;
    if (!u.alive || u.gone || !g || g.order !== e.o || rt.t > e.t) return false;
    if (!u._farWant) return true;
    u._farPin = { x: e.x, z: e.z, o: g.order, s: g.signalSerial, qx: u._farWant.x, qz: u._farWant.z, sc: true };
    return false;
  });
  // 12/19 18:35 UTC クラウド 越前の持ち主（描かずの足跡 _ech_hachi_trace.mjs 227〜276秒：『鉢伏城の衆徒 一』二十人余りが move・行き先 (-34,25) のまま
  //   x −43.3 の柵に押し付けられ（u.stk.br＝柵・進み0）、柵に沿って五十秒ずり下がり、柵の際に並んだまま崩れた＝本人の見える所で柵に貼り付く人の壁）：
  //   柵に止められた者が半分を越えて六秒続く一揆の move の組は、柵の手前四m（行き先と逆の側）に持ち場を取り直して待ち（hold）に替える（柵越しに郭を睨む・?k1219efc=0 で前）
  if (!EC_FC_OFF) for (const g of rt.army.groups) {
    // 12/19 20時 同じ持ち主（act bot --mobile 1845 の 256秒『鉢伏城の衆徒 一』十人が move・行き先無のまま (-101,30)＝x −100.4 の柵の際に重なる）：
    //   行き先の無い move の組も、柵に止められた者が半分を越えて六秒続けば同じに今の所で待ちへ（?k1219efc2=0 で前）
    const noDst = !EC_FC2_OFF && !g.dest && !g.path?.length;
    if (g.team !== 1 || g.order !== 'move' || (!g.dest && !noDst) || g._glideTo || g.isPlayerSquad) { g._ecFcSt = null; continue; }
    const al = g.units.filter((u) => u.alive && !u.gone && !u.fleeing && !u.downed);
    const nF = al.filter((u) => u.stk?.br === '柵' && (noDst || Math.hypot(u.pos.x - g.dest.x, u.pos.z - g.dest.z) > 6)).length;
    if (al.length < 5 || nF * 2 <= al.length) { g._ecFcSt = null; continue; }
    if (g._ecFcSt == null) { g._ecFcSt = rt.t; continue; }
    if (rt.t - g._ecFcSt < 6) continue;
    g._ecFcSt = null;
    let cx = 0, cz = 0; for (const u of al) { cx += u.pos.x; cz += u.pos.z; }
    cx /= al.length; cz /= al.length;
    const dx = noDst ? 0 : g.dest.x - cx, dz = noDst ? 0 : g.dest.z - cz, d = Math.hypot(dx, dz) || 1;
    g.order = 'hold'; g.path = null; g.dest = null; g.onArrive = null; g._fjMoving = false; g.keepMoveOrder = false;
    const ax = cx - dx / d * 4, az = cz - dz / d * 4;
    if (g.anchor) { g.anchor.x = ax; g.anchor.z = az; } else g.anchor = { x: ax, z: az };
    if (!noDst) g.facing = Math.atan2(dx, dz);
    //   描かずの足跡（2回目）で、待ちに替えた九秒後に布陣の寄せ（fujin_place.js K466：塊が武将の組へ付いて歩く）が同じ柵の向こうへ歩けを出し直し、また貼り付いた→寄せの出し直しを四十五秒止める
    g._k466Wt = rt.t + 45; g._k466Pg = null;
    for (const u of al) if (!u.atk) { u.moveTo = null; u.target = null; }
  }
  // 12/20 04:30 UTC クラウド 越前の持ち主（act bot --mobile 0424 の★★ 266秒『鉢伏城の衆徒 二』二十人が move のまま (-76,17) に二十一組重なる・兵の行き先2m・絵の兵19・散らし六秒前）：
  //   行き先（dest）が遠く着いてもいない move の組は、上の柵（stk.br＝柵）・下の着いた組のどちらにも掛からず、塀・坂で押し止められたまま重なり続けた。
  //   本人から四十五m より遠い一揆の move の組が、半分を越えて重なり真ん中が八秒で一・五m も動かなければ、今の所で待ち（hold）に替え、寄せの出し直しを四十五秒止める（?k1220ems=0 で前）
  if (!EC_MS2_OFF) for (const g of rt.army.groups) {
    if (g.team !== 1 || g.order !== 'move' || !g.dest || g._glideTo || g.isPlayerSquad) { g._ecMs = null; continue; }
    const al = g.units.filter((u) => u.alive && !u.gone && !u.fleeing && !u.downed);
    // 同じ回の 0459 の★★ 296秒『鉢伏城の衆徒 一』十人が move のまま (-49,17) に六組重なる・振る者一人＝振る者が一人でもいると外していた→振る者が四分の一より少なければ見る（振っている者はそのまま）
    if (al.length < 5 || al.filter((u) => u.atk).length * 4 >= al.length || al.some((u) => Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 45)) { g._ecMs = null; continue; }
    let close = 0, cx = 0, cz = 0;
    for (let i = 0; i < al.length; i++) { cx += al[i].pos.x; cz += al[i].pos.z; for (let j = i + 1; j < al.length; j++) { const dx = al[i].pos.x - al[j].pos.x, dz = al[i].pos.z - al[j].pos.z; if (dx * dx + dz * dz < 0.25) close++; } }
    cx /= al.length; cz /= al.length;
    if (close <= al.length * 0.5) { g._ecMs = null; continue; }
    if (!g._ecMs || Math.hypot(cx - g._ecMs.x, cz - g._ecMs.z) > 1.5) { g._ecMs = { t: rt.t, x: cx, z: cz }; continue; }
    if (rt.t - g._ecMs.t < 8) continue;
    g._ecMs = null;
    g.order = 'hold'; g.path = null; g.dest = null; g.onArrive = null; g._fjMoving = false; g.keepMoveOrder = false;
    if (g.anchor) { g.anchor.x = cx; g.anchor.z = cz; } else g.anchor = { x: cx, z: cz };
    g._k466Wt = rt.t + 45; g._k466Pg = null;
    for (const u of al) if (!u.atk) { u.moveTo = null; u.target = null; }
  }
  for (const g of rt.army.groups) {
    // 12/19 07:20 UTC クラウド 越前の持ち主（act bot --mobile 0703 の★★ 136秒『東尾根の伏せ勢 三 一』十九人が move・行き先0m のまま (21,-87) に二十八組重なる・
    //   考えを省いた兵十八・散らし4秒前＝布陣の寄せ（fujin_place.js）の行き先に着いたのに、歩かない絵の兵は着きの呼び（onArrive）が来ず move のまま重なり直す）→
    //   行き先の三m 内に真ん中が着いた敵の move の組も、下の attack と同じに重なりを四秒見て待ち（hold）に替える（持ち場は今の所・?k1219emv=0 で前）
    // 12/19 13時 クラウド 越前の持ち主（act bot --mobile 1251-2 の★★ 246秒『鉢伏城の衆徒 一』五人が move・行き先無のまま (-100,30) に十組重なる）：
    //   行き先（dest）も道（path）も無い move の組は着いた組と同じに見る（?k1219emvn=0 で前）
    const mvNone = !EC_MV_OFF && !EC_MVN_OFF && g.order === 'move' && !g.dest && !g.path?.length;
    const mvArr = mvNone || !EC_MV_OFF && g.order === 'move' && g.dest && (() => { const c = g.center(); return c && Math.hypot(c.x - g.dest.x, c.z - g.dest.z) < (EC_MV5_OFF ? 3 : 5); })();
    // 12/19 15:50 UTC クラウド 越前の持ち主（act bot --mobile 1520 の★★ 421秒 hon『味方の新手』十二人が attack・行き先30m のまま (14,37) に重なる・絵の兵11・散らし10秒前）：
    //   一揆の組と同じに、斬り合わず本人の十五m 内にもいない味方の新手の attack の重なりも待ちへ（二十五m 内に敵が来れば殿の前の見回りで打って掛かる・?k1219efs5=0 で前）
    const allyRsv = !EC_FS5_OFF && g.team === 0 && g.name === '味方の新手' && g.order === 'attack';
    if ((g.team !== 1 && !allyRsv) || (g.order !== 'attack' && !mvArr) || g.isPlayerSquad) continue;
    // 12/25 18:45 UTC クラウド 越前の一時間の持ち主（act bot --mobile 描かず 1823 の逆寄せ 640〜685秒：四波目『取って返す新手』十人が出所 (-54,-416) に湧いた所で
    //   一つに固まっていたのを、この重なりの直しが「斬り合わず本人の十五m 内にいない attack の重なり」と見て待ち（hold）に替え、本人の二十m 先に四十五秒立って討0）：
    //   逆寄せの波（今の波と取って返す新手）は触らない（波は k780WaveTick が三秒ごとに本人の辺りへ寄せる。数・強さは同じ・?k1225ewh=0 で前）
    if (!EC_WH_OFF && (g === rt._k780j?.wave?.g || g.name === '取って返す新手')) { g._ecStk = null; continue; }
    // 12/19 05:40 UTC クラウド 越前の持ち主（act bot --mobile 0516 の★★ 271秒『鉢伏城の衆徒 一』が hold のまま (-101,30) に重なる）：
    //   描かずの記録で、助けの送り（army_relief.js send）が組を七十六m 先の崩れた所へ attack で出し、要は共通の glideHold が隊列のまま運ぶ途中（_glideTo）なのに、
    //   運び始めの列の詰まりをここで「重なり」と見て待ち（hold）に替え、要も今の所へ戻していた＝助けに行かず持ち場で重なり続けた。運ぶ途中の組は触らない（?k1219egl=0 で前）
    if (g._glideTo && !EC_GL_OFF) { g._ecStk = null; continue; }
    // 12/12 21:12 UTC（act bot 2107 の 306秒：『鉢伏城の衆徒 二』二十人が attack のまま (-44,29) に重なり『散らし 43秒前』・振る者二人＝共通の散らしは振る者がいると触らない）：
    //   振る者が四分の一より少なく、散らしから十秒より後でも、四秒続けて重なっていれば同じに待ちへ替える（振っている者はそのまま）
    const al = g.units.filter((u) => u.alive && !u.gone && !u.fleeing && !u.downed);
    const nAtk = al.filter((u) => u.atk).length, fresh = g._sgAt != null && rt.t - g._sgAt <= 10;
    if (al.length < 5 || (fresh ? nAtk > 0 : nAtk * 4 >= al.length) || al.some((u) => Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 15)) { g._ecStk = null; continue; }
    let close = 0;
    for (let i = 0; i < al.length; i++) for (let j = i + 1; j < al.length; j++) { const dx = al[i].pos.x - al[j].pos.x, dz = al[i].pos.z - al[j].pos.z; if (dx * dx + dz * dz < 0.25) close++; }
    if (close <= al.length * 0.5) { g._ecStk = null; continue; }
    if (!fresh) { if (g._ecStk == null) { g._ecStk = rt.t; continue; } if (rt.t - g._ecStk < 4) continue; }
    g._ecStk = null;
    let cx = 0, cz = 0; for (const u of al) { cx += u.pos.x; cz += u.pos.z; }
    cx /= al.length; cz /= al.length;
    g.order = 'hold'; g.path = null; if (mvArr) { g.dest = null; g.onArrive = null; g._fjMoving = false; g.keepMoveOrder = false; }
    // 12/19 20時 同じ持ち主：move の重なりを待ちへ替えても、布陣の寄せ（fujin_place.js K466）が十秒ほどで同じ所へ歩けを出し直し、また重なっていた（1251・1518・1845 の鉢伏）
    //   →待ちへ替えた move の組は、柵の直しと同じに寄せの出し直しを四十五秒止める（?k1219efc2=0 で前）
    if (mvArr && !EC_FC2_OFF) { g._k466Wt = rt.t + 45; g._k466Pg = null; }
    if (g.anchor) { g.anchor.x = cx; g.anchor.z = cz; } else g.anchor = { x: cx, z: cz };
    for (const u of al) if (!u.atk) { u.moveTo = null; u.target = null; }
  }
  // 12/12 20:55 UTC クラウド 越前の持ち主（act bot 2047 の 266秒：『鉢伏城の衆徒 一』五人が hold のまま (-100,30) に重なり『散らし 5秒前』＝
  //   皆考えを省いた絵の兵で、渦の置き先が塀・建物で塞がり置かれず戻る）→ 散らしの後も五秒より長く重なる hold の組で、皆考えを省いた兵か遠くの兵・本人から四十五m より遠い時は、
  //   三〜十五m 内の歩けて塀を挟まない所へ一度だけ渦の形に並べ直し、持ち場もそこへ（数・強さは同じ・見えない遠さ・?k1212efs=0 で前）
  // 12/13 00:50 UTC クラウド 越前の持ち主（act bot --mobile 0041 の★★ 261秒：『鉢伏城の衆徒 一』六人が hold のまま (-101,30) に重なり『散らし 4秒前』）：
  //   共通の散らし（depth_reserve.js holdUnstack）は重なりを四秒見てから散らし直し、そのたびに _sgAt が新しくなるので、五秒待つと並べ直しの窓がほとんど来ない→二秒で並べ直す（?k1213efs=0 で前）
  for (const g of rt.army.groups) {
    // 12/19 15時 同じ持ち主（act bot --mobile 1518 の★★ 261秒『鉢伏城の衆徒 一』五人・絵の兵5 が move・行き先無のまま (-100,30) に重なる・散らし六秒前）：
    //   上で待ちへ替えても move を付け直され、並べ直しは hold だけだった。行き先も道も無い move の組も並べ直す（?k1219efp=0 で前）
    const mvN = !EC_FP_OFF && g.order === 'move' && !g.dest && !g.path?.length;
    // 12/20 00:45 UTC クラウド 越前の持ち主（act bot --mobile 0028 の★★ 236秒『鉢伏城の衆徒 一』六人・絵の兵5 が attack・行き先無のまま (-100,30) に十五組重なる）：
    //   hold と行き先無の move だけ並べ直していた→行き先も道も無い attack の組も同じく並べ直す（席の決まり・数・強さは同じ・?k1220efa=0 で前）
    const atN = !EC_FA_OFF && g.order === 'attack' && !g.dest && !g.path?.length;
    // 12/23 03時 クラウド 越前の持ち主（act bot --mobile 0304 の★★ 326秒『本覚寺・西光寺の衆徒（前郭）』六人・絵の兵6 が move・行き先3m のまま (49,39) に十組重なる・散らし三秒前）：
    //   行き先に着いた（真ん中が五m 内）move の組も、行き先無の move と同じに並べ直す（席の決まり・数・強さは同じ・?k1223emd=0 で前）
    const mvD = !EC_MD_OFF && g.order === 'move' && g.dest && (() => { const c = g.center?.(); return c && Math.hypot(c.x - g.dest.x, c.z - g.dest.z) < 5; })();
    // 12/24 09:40 UTC クラウド 越前の持ち主（act bot --mobile 0933-2 の★★ 212秒『丹羽長秀の旗本』五人・絵の兵5 が hold・行き先無のまま峠口の本陣 (30,-649) に六組重なる・散らし四秒前）：
    //   並べ直しは一揆（team 1）の組だけだった→本人から遠い味方の大将の旗本（hold）も同じに並べ直す（席の決まり・数・強さは同じ・?k1224eht=0 で前）
    // 12/26 03:40 UTC クラウド 越前の一時間の持ち主（act bot --mobile 0325 の★★ 247秒『味方の新手』十一人・絵の兵11 が hold・行き先1m のまま本人の六十余m 後ろ (19,-36) に十五組重なる・散らし0秒前）：
    //   上の重なりの直し（3085）は味方の新手の attack を待ちへ替えるが、この並べ直しは一揆の組と旗本だけだった→本人から四十五m より遠い味方の新手の待ちも同じに並べ直す（席の決まり・数・強さは同じ・?k1226ers=0 で前）
    const htA = !EC_HT_OFF && g.team === 0 && g.order === 'hold' && (/の旗本$/.test(g.name || '') || !EC_RS_OFF && g.name === '味方の新手');
    if ((g.team !== 1 && !htA) || (g.order !== 'hold' && !mvN && !atN && !mvD) || g._sgAt == null || rt.t - g._sgAt < (EC_FS2 ? 2 : 5) || rt.t - g._sgAt > 20 || g._ecFsWarp === g._sgAt || g.isPlayerSquad) continue;
    // 12/13 00:58 UTC（act bot 0053 の★★ 296秒『鉢伏城の衆徒 二』二十人が hold で重なる・絵の兵13・振る者1＝皆が絵の兵でないので並べ直さなかった）：
    //   本人から四十五m より遠い組なら、振っていない絵の兵が五人以上・六割以上の時は、その者だけを並べ直す（振る者・本物の兵は触らない。?k1213efs=0 で前）
    const al0 = g.units.filter((u) => u.alive && !u.gone && !u.fleeing && !u.downed);
    const ecOut = (x, z, r) => !EC_NR_OFF && !inFrameSpot(rt, x, z, r);   // 画面の枠の外（12/26 ?k1226enr）
    const okU = (u) => (u.qualityAbstract || u.farSim) && !u.atk && !u.perch && !u.climb && (Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > 45 || ecOut(u.pos.x, u.pos.z, 2));
    // 12/19 13:30 UTC クラウド 越前の持ち主（act bot 1304 の★★ 256秒『鉢伏城の衆徒 二』十八人 hold の重なり・絵の兵17）：本人が副郭・主郭の段で
    //   この組から四十五m 前後にいると、組の一部が四十五m の内に入り「皆が遠い」に掛からず、残りの皆を見る形でも内の者で外れ、並べ直しが来なかった→
    //   遠い者だけを数える形を、組の皆が遠くない時にも使う（近い者・振る者・本物の兵は触らない・?k1219efs3=0 で前）
    const al = EC_FS2 && (!EC_FS3_OFF || al0.every((u) => Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > 45)) ? al0.filter(okU) : al0;
    if (al.length < 5 || (EC_FS2 ? al.length < al0.length * 0.6 || !al.every(okU) : !al.every(okU))) continue;
    let close = 0;
    for (let i = 0; i < al.length; i++) for (let j = i + 1; j < al.length; j++) { const dx = al[i].pos.x - al[j].pos.x, dz = al[i].pos.z - al[j].pos.z; if (dx * dx + dz * dz < 0.25) close++; }
    if (close <= al.length * 0.5) continue;
    g._ecFsWarp = g._sgAt;
    let cx = 0, cz = 0; for (const u of al) { cx += u.pos.x; cz += u.pos.z; }
    cx /= al.length; cz /= al.length;
    const W = rt.world, A = rt.army, y0 = al[0].pos.y, h0 = W?.heightAt?.(cx, cz) ?? y0;
    const spots = (ox, oz) => { const out = []; for (let k = 0; out.length < al.length && k < al.length * 4; k++) { const r = 1.3 * Math.sqrt(k + 0.5), a = k * 2.4, x = ox + Math.cos(a) * r, z = oz + Math.sin(a) * r; if (W?.walkable?.(x, z) === false || Math.abs((W?.heightAt?.(x, z) ?? h0) - h0) > 2 || A.wallBetween?.({ x: ox, y: y0, z: oz }, 1, { x, z }) || (A.solidBlocked && A.solidBlocked(al[0], x, z)) || (Math.hypot(x - me.x, z - me.z) < 45 && !EC_NR_OFF && !ecOut(x, z, 2))) continue; out.push({ x, z }); } return out; };
    let best = null;
    for (let rr = 3; rr <= 15 && !best; rr += 3) for (let k = 0; k < 8 && !best; k++) {
      const ox = cx + Math.cos(k * 0.785) * rr, oz = cz + Math.sin(k * 0.785) * rr;
      if (W?.walkable?.(ox, oz) === false || A.wallBetween?.({ x: cx, y: y0, z: cz }, 1, { x: ox, z: oz }) || Math.hypot(ox - me.x, oz - me.z) < 45 && !ecOut(ox, oz, 4)) continue;
      const sp = spots(ox, oz); if (sp.length >= al.length) best = { ox, oz, sp };
    }
    // 12/19 15:40 UTC クラウド 越前の持ち主（act bot --mobile 1352 の 221秒・1358 の 251秒『鉢伏城の衆徒 一』五人が (-100,30) で重なる★★・絵の兵5）：
    //   鉢伏の山城は坂と塀が詰まり、三〜十五m の八方に五人分の歩ける平らな席が無いと並べ直しが来ず、重なりが残った。
    //   見つからない時だけ、十八〜二十七m・十二方と重なった真ん中そのものも探す（席の決まり＝歩ける・高さ二m 内・塀を挟まない は同じ・?k1219efs4=0 で前）
    if (!best && !EC_FS4_OFF) {
      for (let rr = 18; rr <= 27 && !best; rr += 3) for (let k = 0; k < 12 && !best; k++) {
        const ox = cx + Math.cos(k * 0.5236) * rr, oz = cz + Math.sin(k * 0.5236) * rr;
        if (W?.walkable?.(ox, oz) === false || A.wallBetween?.({ x: cx, y: y0, z: cz }, 1, { x: ox, z: oz }) || Math.hypot(ox - me.x, oz - me.z) < 45 && !ecOut(ox, oz, 4)) continue;
        const sp = spots(ox, oz); if (sp.length >= al.length) best = { ox, oz, sp };
      }
      if (!best && (Math.hypot(cx - me.x, cz - me.z) >= 45 || ecOut(cx, cz, 4))) { const sp = spots(cx, cz); if (sp.length >= al.length) best = { ox: cx, oz: cz, sp }; }
    }
    if (!best) continue;
    al.forEach((u, i) => { const q = best.sp[i]; u.pos.x = q.x; u.pos.z = q.z; u.pos.y = W?.heightAt?.(q.x, q.z) ?? u.pos.y; u.moveTo = null; u._farWant = null; u.target = null; u.warpedOnce = true; if (!EC_FP_OFF) { u._farPin = null; (rt._ecFpL || (rt._ecFpL = [])).push({ u, x: q.x, z: q.z, o: g.order, t: rt.t + 6 }); } });
    if (g.anchor) { g.anchor.x = best.ox; g.anchor.z = best.oz; } else g.anchor = { x: best.ox, z: best.oz };
  }
}
echizen.update = function (rt, dt) {
  // 12/24 18時 UTC クラウド 越前の一時間の持ち主（act bot 1552・1611：本人と味方の新手十人が観音丸の北の塀の内 (-15,-441) で千秒・一点に重なって止まる）：
  //   郭の中の長屋 (-20.5,-442.7) と小屋 (-11.3,-442.5) の当たりの間が〇・七五m しか空かず（兵の体の幅〇・九m より狭い）、押し戻しが左右から当たって挟まる。
  //   並ぶ四角の当たりの間が一・二m より狭い所は当たりで埋め、建物の外を回らせる（?k1224egp=0 で前）
  if (!EC_GP_OFF && !rt.flags._ecGapFill && rt.army.solids?.length) { rt.flags._ecGapFill = 1; ecFillSolidGaps(rt.army.solids); }
  // 12/11 クラウド（kaito_play_1211 の30・31「味方が少ない・自分一人が残る」）：描かずの act の通しで、木戸内の段（141〜201秒）に本人の三十m 内が
  //   味方4〜13・一揆46〜107、奥の曲輪（241〜301秒）が味方1〜11・一揆27〜63（命33）。織田の表の塊は峠口の南の持ち場に残り、一揆の表の塊だけが寄っていた。
  //   → 近い織田の塊が本道の木戸の口を通って本人の後ろへ歩いて付き、一揆の表の塊は近くの味方が揃うまで起こさない（共通の ally_follow.js。?k1211ec=0 で前）。
  if (!EC_1211_OFF && rt.flags.step) { if (F44CF && EC_FOLLOW.rt !== rt && rt.cleanupTasks) rt.cleanupTasks.add(() => { if (EC_FOLLOW.rt === rt) { EC_FOLLOW.rt = null; EC_FOLLOW.F = null; } }); EC_FOLLOW.F = rt.flags; EC_FOLLOW.rt = rt; allyFollowTick(rt, null, EC_FOLLOW); }
  // 郭へ進む下知を出す前に、木戸前の押し合いの借りた命令を返す。
  if (rt.flags.gateKannon && !rt.flags.gateKannon.struct.alive) endHeroFrontClash(rt);
  // 崖や出血で先に alive が落ちた時も、共通の重傷・やり直し・結果へ渡す。
  // 兵を立たせ直さず、既に出ているやり直しの札はそのまま待つ。
  if (!rt.player.u.alive) {
    if (!rt.over && !rt.flags.ending && !rt.retryOpen) rt.playerDown();
    return;
  }
  echizenRoom(rt);
  echizenMemCap(rt, dt);
  echizenMarchSettle(rt);
  echizenFarStackHold(rt);
  echizenMoveNearFoe(rt);
  if (rt.player && !rt.player._ekCallBack) {   // 号令の時に崩れた組を呼び戻す（squadCallBack）
    const cmd = rt.player.command?.bind(rt.player);
    if (cmd) { rt.player._ekCallBack = true; rt.player.command = (id, ...a) => { try { squadCallBack(rt, id); } catch (e) { /* 号令は通す */ } return cmd(id, ...a); }; }
  }
  squadMendMid(rt, dt);
  squadSteady(rt, dt);
  closeBowDraw(rt, dt);
  kinomeGateWear(rt, dt);
  if (rt.flags.echAdv) {
    echizenAdvanceTick(rt);
    echFollowMore(rt);
    return;
  }
  const openingGuard = rt.flags.roadGuards?.[0];
  // 味方が敵と木戸を先に片付けた場合も、本人の入城で続けられる。
  // 開いた木戸の前で立つだけでは最初の下知を終えない。
  if (!rt.flags.step && rt.flags.gateKannon && !rt.flags.gateKannon.struct.alive &&
      rt.flags.SZ?.byId?.kannon?.test(rt.player.u.pos.x, rt.player.u.pos.z))
    rt.flags.echOpeningHit = true;
  // 何もしなくても物語は進む（kaito K203 11/14）：本人が一分より長く何も押さず六十秒たったら、味方の先手の一撃で寄せを始める（押せば今まで通り本人の一撃で）
  // 12/11 kaito 実機 1・17「勝手に進む」（12/06「任務は本人がやらないと進まない」）：何も押さずに六十秒で寄せを始めるのはやめる（?k1211_1=0 で前）
  if (/[?&]k1211_1=0\b/.test(typeof location !== 'undefined' ? location.search : '') && !rt.flags.step && !rt.flags.echOpeningHit && rt.t >= 60 && (rt.player.idleIn || 0) > 60) rt.flags.echOpeningHit = true;
  // 11/21 kinome 持ち主（K582・信長で出陣の act bot 1321：本人が先手の後ろから一撃も当てられず、段1のまま395秒で伏せ勢に囲まれ倒れた）：
  //   総大将は先手の一撃を待たない。信長で遊ぶ時は開戦から百秒で寄せを始める（足軽で遊ぶ時は今まで通り本人の一撃で）
  if (!rt.flags.step && !rt.flags.echOpeningHit && rt.G?.lord && rt.t >= 100) rt.flags.echOpeningHit = true;
  // 12/25 07:00 UTC クラウド 越前の持ち主（台帳 05:45 の残り：段1『門の外の小勢を、味方と打ち破る』が本人の一撃と三十秒の時計だけで二十〜三十二秒・本人の討0 のまま済む＝
  //   K1497「達成しやすい段を続けない・本人が骨を折る量を」・kaito 12/06「任務は本人がやらないと進まない」）：本人が門外の小勢か打って出た一揆勢を
  //   二人討つ（門外の二人が尽きていれば一人）まで段2 へ進めない。六十秒たてば前の通り（詰まらないように）。数・強さは同じ。?k1225eok=0 で前
  const ok1 = EC_OK_OFF ? (!openingGuard || openingGuard.aliveNominal() <= 0 || rt.t >= 30) : ecOpenOk(rt);
  if (!rt.flags.step && rt.flags.echOpeningHit && ok1) this.assault(rt);
  // 時計だけで本人の一撃を捏造しない。寄せは実際の命中か本人の入城で進める。
  {
    // 観音丸は味方の寄せだけでは落ちない：本人が郭の中で30秒戦うまでは、押さえの時間が数え始まらない。
    // 11/4 jin_echizen（AP8・BA3）：前は開戦から240秒まで待たせ、守兵のいない郭で二分立ち尽くしていた。待ちの時計はやめ、郭の守兵との斬り合いで長さを作る。
    const FF = rt.flags, kz = FF.SZ?.byId?.kannon, pu = rt.player.u;
    // 11/17 21:10 クラウド02（長さ合わせ）：木戸内の門が破れて90秒たっても守兵三十〜四十五と斬り合い続け、木戸内だけで三百秒かかった（act bot 853〜1065秒）。
    //   観音丸と同じく、門が開いて90秒たてば木戸内の守兵は北へ崩れ、郭は味方の物になる
    { const sz = FF.SZ?.byId?.kinome_sou, gk = FF.gateKinome?.struct;
      if (sz && FF.kannonFell && !FF.souFell && sz.owner !== 'friend' && gk && !gk.alive && pu.alive) {
        FF.souOpenT ??= rt.t;
        if (rt.t - FF.souOpenT > 90) {
          for (const g of rt.army.groups) {
            if (g.team !== 1 || g.routed || !g.units.some((q) => q.alive && !q.fleeing && sz.test(q.pos.x, q.pos.z))) continue;
            g.routed = true; g.order = 'flee'; g.morale = 0; g.focus = null; g.noRout = false; g.fleeDir = { x: 0, z: 1 };
            for (const q of g.units) { q.fleeing = true; q.target = null; q.aiT = 0; }
          }
          sz.owner = sz.state = 'friend'; sz.enemies = 0;
          try { this.onZoneFall?.(rt, 'kinome_sou'); } catch (e) { /* 札だけ */ }
        }
      } }
    // 11/17 21:30 クラウド02（長さ合わせ）：落とした観音丸・木戸内へ一揆勢が戻り込むと、札と印（passZone）が本人を三百m後ろへ戻し、三百秒迷った（act bot 1038秒）。
    //   本人が六十m より先へ進んでいる時は、戻り込んだ残敵を十五秒で崩す（勝ちの判定と札は同じ郭の残敵を見るので、ここで数を0にする）
    for (const id of ['kannon', 'kinome_sou']) {
      const z = FF.SZ?.byId?.[id];
      // 12/23 kaito2 毎時二（K495 の撮り直し・act bot --mobile 描かず 1159：353秒 主郭の段で印が六百m 後ろの「観音丸城へ進め」に戻り、本人が (0,-292)〜(143,-331) を行き来したまま
      //   千五百秒の時切れ）：郭が敵へ戻るのは残敵が味方より多くて七秒（b_kinome.js hold 7）、ここの崩しは十五秒待ち＝先に敵の物へ戻り、戻った後は下の「味方の物の時だけ」で
      //   二度と崩されなかった。一度取った郭は、敵の物へ戻っていても本人が六十m より先にいれば残敵を崩して味方の物へ戻す。待ちも七秒より短い五秒に。?k1223ecb=0 で前
      if (z && z.owner === 'friend') z.ecWasOurs = true;
      const back = !ecBackOff() && !!z && z.ecWasOurs && z.owner !== 'friend';
      if (!z || !back && (z.owner !== 'friend' || !z.enemies) || !z.pos || Math.hypot(pu.pos.x - z.pos.x, pu.pos.z - z.pos.z) < 60) { if (z) z.ecBackT = null; continue; }
      z.ecBackT ??= rt.t;
      if (!back && rt.t - z.ecBackT < (ecBackOff() ? 15 : 5)) continue;
      z.ecBackT = null;
      if (back) { z.owner = z.state = 'friend'; z.retakeT = 0; }
      for (const g of rt.army.groups) {
        if (g.team !== 1 || g.routed || g.isReserve || g._rsv || g._far || !g.units.some((q) => q.alive && !q.fleeing && z.test(q.pos.x, q.pos.z))) continue;
        g.routed = true; g.order = 'flee'; g.morale = 0; g.focus = null; g.noRout = false; g.fleeDir = { x: 0, z: 1 };
        for (const q of g.units) { q.fleeing = true; q.target = null; q.aiT = 0; }
      }
      // 11/29 クラウド 越前の持ち主（act bot --mobile 0015：主郭の段 230秒から千五百六十秒の時切れまで、印が三百m 後ろの「観音丸城へ進め」に戻ったまま）：
      //   崩れて逃げ切った守りの備は本物の組を手放す（butai.js growReal）ので、郭の数え（b_kinome_field.js）が名目の残りを郭の敵に数え直し、上の0がすぐ戻っていた。
      //   郭に残る備の名目も、ここで散った事にする（本物の組は崩す）
      // 12/24 01:45 UTC クラウド 越前の一時間の持ち主（act bot --mobile 描かず THREE_LOCAL POSLOG 0114＝千四百七十秒 時切れ★★★：副郭の段の186秒から終わりまで、
      //   印「観音丸城へ進め」が本人を三百m 後ろへ戻し、本人は (0,-220)〜(143,-331) を往き来した）：郭に陣取る備（名目）の本物の組が郭の外（峠道）へ出ていると、
      //   上の崩しは郭の内の兵の組しか崩さず、下の名目も「本物の組がまだ崩れていない」で飛ばされ、名目の残りが郭の敵に数え続けられた。
      //   郭に陣取る備は、本物の組が郭の外にいても一緒に崩して名目を散らす（峠道の殿の組は除く・?k1224ekb=0 で前）
      const EKB = !/[?&]k1224ekb=0\b/.test(globalThis.location?.search || '');
      for (const b of FF.defenders || []) {
        if (!b?.pos || !z.test(b.pos.x, b.pos.z)) continue;
        if (b.real && !b.real.routed && b.real.order !== 'flee') {
          if (!EKB || b.real === FF.echTail) continue;
          const g = b.real; g.routed = true; g.order = 'flee'; g.morale = 0; g.focus = null; g.noRout = false; g.fleeDir = { x: 0, z: 1 };
          for (const q of g.units) { q.fleeing = true; q.target = null; q.aiT = 0; }
        }
        b.lost = b.nominal;
      }
      z.enemies = 0;
    }
    if (kz && !FF.kannonFell) {
      // 11/15 クラウド：act bot が観音丸の郭へ入れず「守兵 残り20」のまま千秒止まった。寄せの始まりから六分を過ぎたら、郭の守兵は北へ退き、郭は味方の物になる
      if (FF.step) FF.kannonT0 ??= rt.t;
      if (FF.kannonT0 != null && rt.t - FF.kannonT0 > 360 && pu.alive) {
        for (const g of rt.army.groups) {
          if (g.team !== 1 || g.routed || !g.units.some((q) => q.alive && !q.fleeing && kz.test(q.pos.x, q.pos.z))) continue;
          g.routed = true; g.order = 'flee'; g.morale = 0; g.focus = null; g.noRout = false; g.fleeDir = { x: 0, z: 1 };
          for (const q of g.units) { q.fleeing = true; q.target = null; q.aiT = 0; }
        }
        kz.owner = kz.state = 'friend'; kz.enemies = 0;
        try { this.onZoneFall?.(rt, 'kannon'); } catch (e) { /* 札だけ */ }
      }
      // 11/18 01:20 クラウド kinome 持ち主（act bot fuchu_pos_3）：観音丸の守兵が百四十五秒で逃げ切った後も、木戸の外（-25,-585）で新手と打ち合い、
      //   本人が郭の内へ入らないので段が三百六十五秒まで進まなかった。木戸が破れ・郭の守兵の立つ者が二人以下で・本人が郭の七十m 内に十五秒いれば、郭は味方の物
      if (pu.alive && !FF.gateKannon?.struct?.alive && kz.pos) {
        let left = 0;
        for (const g of rt.army.groups) {
          if (g.team !== 1 || g.routed || !String(g.name || '').startsWith('観音丸城の守兵')) continue;
          // 11/18 22:50 同（act bot 2227 の位置の記録）：守兵二十八〜三十四人が郭の北の外 (-28,-438)・(-70,-389) へ出て行き、郭の内の敵は三人なのに
          //   「残り」に数えて二百三十秒まで進まなかった。郭の内（と口から十m）に立つ者だけを数える
          for (const q of g.units) if (q.alive && !q.fleeing && (kz.test(q.pos.x, q.pos.z) || Math.hypot(q.pos.x - pu.pos.x, q.pos.z - pu.pos.z) < 10)) left++;
        }
        // 11/18 22:30 クラウド echizen 持ち主（act bot 2214・位置の記録）：郭の真ん中 (-50,-510) は口 (-4,-585) から約九十m あり、口で敵の新手と打ち合う本人は
        //   七十m の内に入らず、守兵が百二十六秒で皆 逃げた後も段が二百五十秒まで進まなかった。破れた木戸から三十五m 内も「近い」に数える
        const gs = FF.gateKannon?.struct?.seg, gp = gs && { x: (gs[0] + gs[2]) / 2, z: (gs[1] + gs[3]) / 2 };
        const near = Math.hypot(pu.pos.x - kz.pos.x, pu.pos.z - kz.pos.z) < 70 || !!gp && Math.hypot(pu.pos.x - gp.x, pu.pos.z - gp.z) < 35;   // 45 では、新手を避けて木戸の東 (40,-595) へ下がった本人が届かず三百七十秒（act bot 0120 の五回目）
        FF.kannonEmptyT = left <= 2 && near ? (FF.kannonEmptyT || 0) + dt : 0;
        // 11/22 07:50 クラウド 越前の持ち主（信長で出陣の act bot 0722 の684秒・0733 の518秒・位置の記録）：木戸が破れ、郭の内に立つ敵が一人もいないのに、
        //   深手の信長が本道の曲がり角 (115,-630)（木戸から百二十m）で息を継ぐ間は「近い」に入らず、段が六分の時切れ（460秒）まで進まなかった。
        //   木戸が破れて郭の内に立つ敵が0の時は、本人がどこにいても二十五秒で郭は味方の物（数と寄せは変えない）
        let bare = left === 0;
        if (bare) for (const g of rt.army.groups) { if (g.team === 1 && !g.routed && g.units.some((q) => q.alive && !q.fleeing && kz.test(q.pos.x, q.pos.z))) { bare = false; break; } }
        FF.kannonBareT = bare ? (FF.kannonBareT || 0) + dt : 0;
        if (FF.kannonBareT > 25) FF.kannonEmptyT = 16;
        if (FF.kannonEmptyT > 15) {
          for (const g of rt.army.groups) {
            if (g.team !== 1 || g.routed || g._rsv || g.isReserve || !String(g.name || '').startsWith('観音丸城の守兵') && !g.units.some((q) => q.alive && !q.fleeing && kz.test(q.pos.x, q.pos.z))) continue;   // 郭の外へ出た守兵も一緒に退く
            g.routed = true; g.order = 'flee'; g.morale = 0; g.focus = null; g.noRout = false; g.fleeDir = { x: 0, z: 1 };
            for (const q of g.units) { q.fleeing = true; q.target = null; q.aiT = 0; }
          }
          kz.owner = kz.state = 'friend'; kz.enemies = 0;
          try { this.onZoneFall?.(rt, 'kannon'); } catch (e) { /* 札だけ */ }
        }
      }
      // 11/18 01:55 クラウド kinome 持ち主（act bot r4 の三回とも：観音丸の段の百〜二百秒に、組が八〜九人のうち皆、逃げたか倒れたまま）。
      //   郭が落ちる時の組の足し（b_kinome.js onZoneFall）を待たず、観音丸の寄せの途中で組が一人以下になったら、一度だけ後ろから足りない分を入れる
      if (pu.alive && !FF.squadMend?.kannonMid && FF.kannonT0 != null && rt.t - FF.kannonT0 > 30 && rt.squad && rt.makeSquad) {
        const want = Math.min(rt.squadSize0 ??= rt.squad.length, 12);
        const able = rt.squad.filter((u) => u.alive && !u.downed && !u.fleeing).length;
        if (want >= 3 && able <= 1) {
          (FF.squadMend ||= {}).kannonMid = true;
          const a = rt.player.yaw || 0;
          try { rt.makeSquad({ x: pu.pos.x - Math.sin(a) * 5, z: pu.pos.z - Math.cos(a) * 5 }, a, [{ kind: 'spear', n: want - able, members: [] }]); } catch (e) { /* 呼べなければ今の組のまま */ }
        }
      }
      if (kz.test(pu.pos.x, pu.pos.z) && pu.alive) FF.kannonIn = (FF.kannonIn || 0) + dt;
      if (FF.kannonHold0 == null) FF.kannonHold0 = kz.hold;
      // 郭に立っているだけでは守兵を退かせない。本人の一撃も必要。
      // 味方が既に討ち切った場合は、本人の入城後すぐ本来の制圧時間を数える。
      // 空の郭で三十秒待たせず、郭の外にいる間は味方だけで制圧させない。
      const open = pu.alive && kz.test(pu.pos.x, pu.pos.z) &&
        (kz.enemies === 0 || (FF.kannonIn || 0) >= 30 && (!!FF.breachHit_kannon || (rt.player.idleIn || 0) > 60));   // 立つだけの本人は味方の働きで（K203）
      // 11/14 K203：立つだけの本人（150秒動かない）には、味方三人で守兵三十一人は討ち切れない。郭の守兵が退き、味方が押さえる（立つだけの流しで 60秒の観音丸から進まなかった）
      const idleOpen = pu.alive && (rt.player.idleIn || 0) > 150;
      kz.hold = open || idleOpen ? FF.kannonHold0 : 1e9;
      if (!open && !idleOpen) kz.holdT = 0;
      // 観音丸も、塀の上の一人だけを探し続けさせない。木戸を抜けた本人と
      // 味方が郭を押し、斬れる守兵が二十五秒いない時は、残兵が北へ退く。
      // 入城前・味方不在・応戦中には進めず、制圧は退却後の通常の判定に任せる。
      const stranded = pu.alive && !FF.gateKannon?.struct.alive &&
        kz.test(pu.pos.x, pu.pos.z) && kz.friends > 0 && kz.enemies > 0 &&
        !FF.echizenCourtTarget();
      FF.kannonStrandedT = stranded ? (FF.kannonStrandedT || 0) + dt : 0;
      // 11/1：郭の内を味方が三倍で押さえたら、本道から駆け下りた小勢の残りは踏みとどまらず退く（郭が空かず時間切れになった）。
      if (((open && kz.enemies && kz.friends >= 3 * kz.enemies) || FF.kannonStrandedT >= 25 || idleOpen && kz.enemies) &&
          (FF._kzRoutT = (FF._kzRoutT || 0) - dt) <= 0) {
        FF._kzRoutT = 2;
        for (const g of rt.army.groups) {
          if (g.team !== 1 || g.routed || !g.units.some((q) => q.alive && !q.fleeing && kz.test(q.pos.x, q.pos.z))) continue;
          g.routed = true; g.order = 'flee'; g.morale = 0; g.focus = null; g.noRout = false;
          g.fleeDir = { x: 0, z: 1 };
          for (const q of g.units) { q.fleeing = true; q.target = null; q.aiT = 0; }
        }
      }
    }
  }
  kinome.update.call(this, rt, dt);
  // K365 クラウド（司令塔の決め 11/18：越前を K360⑦の例外にせず、作りの側で）：観音丸・主郭で本人が三人以上に囲まれたら、
  //   近く（四十五m 内）の味方の組を二つ、本人の所へ駆け寄らせる（本能寺の供が庇うのと同じ考え。傷の重さは変えない）
  mobHelp(rt, 'echMob');
  passRoadEngage(rt);
  echCatchUp(rt);
  // 観音丸の寄せが七十秒を過ぎても郭が落ちない時、前田・佐々・不破の手が上がって来る（echizen/goryu.js）
  if (rt.flags.step && !rt.flags.kannonFell && !rt.flags.echGoryu && rt.t - (rt.flags.stepT ?? rt.t) > 70) EC_GORYU.start(rt, echGoryuCtx(rt));
  EC_GORYU.tick(rt, dt);
  kannonNorthWall(rt);
  echTailReinforce(rt);
  echHachiRelief(rt);
  // 12/23 23時 UTC クラウド 越前の持ち主（act bot --mobile 2020 の421秒★★『専修寺・阿波賀三郎の手（詰の郭）』六人が (-101,30) で一点に重なって止まる・号令 attack・行き先106m）：
  //   木ノ芽峠の砦攻め（b_kinome.js 12/19 ?k1219kh）と同じ根＝共通の前線を張る（all_out.js）が鉢伏・西光寺丸の詰の守兵を本道の前線へ送り、郭の柵に塞がれて重なっていた。
  //   越前の一戦でも城の守兵は自分の城に籠もる（布陣図どおり・別手が攻め寄せて城で斬り合う）＝全力の下知から外す。本物の組は本人が近づいて後から出来るので毎コマ見る（?k1223ekh=0 で前・数と強さは同じ）
  if (!EC_1223KH_OFF && !rt.flags.flankCollapse) for (const k of EC_CASTLE_GUARDS) { const b = rt.flags.d?.[k], g = b && (b.real || b.g); if (g && !g.histStay) g.histStay = true; }
  // 11/18 K358 クラウド kaito2（act bot の1080秒の刻限切れ）：峠道の殿は始めから本道の途中（z−400）に陣取り、城の段のうちに本人が引き返して突き続けた。
  //   最後の段（echAdv）までは殿を狙えず・殿も寄って来ない（場面替えの後ろの手）
  { const F = rt.flags, T = F.echTail; if (T && !T.routed) { const off = !F.echAdv; if (T._echOff !== off) { T._echOff = off; T.aggro = off ? 0 : 6; T.seekRange = off ? 0 : 6; for (const u of T.units) if (u.alive) { u.noTarget = off; if (off) u.target = null; } }
    // 12/05 18:25 クラウド 越前の一時間の持ち主（印を付けた act bot 1821 の 160〜212秒：殿の二十余のうち二人が殿の段の前に noTarget を外され（一騎打ちの見物の戻し等）、
    //   峠道の味方の手が「倒れない殿」に打ち掛かったまま止まった＝止められた倒しの呼び21）：殿の段の前は、殿の兵が的にならないのを毎秒見直す
    else if (off && rt.t >= (T._echOffAt || 0)) { T._echOffAt = rt.t + 1; for (const u of T.units) if (u.alive && !u.noTarget && !u.duelOpponent) { u.noTarget = true; u.target = null; }
      // 12/24 02時 UTC クラウド 越前の持ち主（act bot --mobile POSLOG 0226・0221 二本：殿の段の場面替えで本人が峠道の登り口 (0,-425) へ運ばれた時、殿（真敬と旗本の八人）は
      //   持ち場 TAIL_AT から百〜二百五十m 離れた所（(-5,-172)・(39,-562)・(8,-520)）に move の下知で出ていた→印が二百m 先の真敬を指して本人が峠道を往き来し、
      //   真敬は一度も斬り合わず四十五秒の時計で崩れた（名のある将 本人0）／印が本人の足元を指して三十秒立つ★★）：殿の段の前は、殿を峠道の持ち場に留める。
      //   下知が持ち場の hold から外れていれば戻し、本人から見えない（六十m より遠い）所で持ち場から四十m 離れた兵は持ち場の脇へ戻す（数と強さは同じ・?k1224ets=0 で前）
      if (!EC_1224TS_OFF) {
        if (T.order !== 'hold' || !T.stay || T.dest) { T.order = 'hold'; T.stay = true; T.dest = null; T.onArrive = null; T._k712Walk = false; }
        if (T.anchor) { T.anchor.x = TAIL_AT.x; T.anchor.z = TAIL_AT.z; }
        const P = rt.player.u, W = rt.world;
        for (const u of T.units) {
          if (!u.alive || u.duelOpponent || Math.hypot(u.pos.x - TAIL_AT.x, u.pos.z - TAIL_AT.z) < 40 || Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 60) continue;
          const x = TAIL_AT.x - 4 + Math.random() * 8, z = TAIL_AT.z - 4 + Math.random() * 8;
          if (Math.hypot(x - P.pos.x, z - P.pos.z) < 60) continue;
          u.pos.x = x; u.pos.z = z; u.pos.y = W.heightAt(x, z); if (u.vel) u.vel.x = u.vel.z = 0; u.warpedOnce = true; u.target = null;
        }
      } } } }
  EC_KURUWA.tick(rt, dt);   // 届かない守兵が残って郭が落ちない時（echizen/kuruwa.js）
  // 12/05 クラウド 越前の持ち主（act bot 1023-1 の位置の記録：場面替えの後、前田らの手は木戸の五十m 下 (0,-195) を path で歩き、本人だけが先に木戸の口へ着いて
  //   一揆勢五〜八人に六十秒ひとりで囲まれ段の討ち取り0）→ 前田らの手は木戸の二十m 下（KZ(-35)）へ置き、本人より先に口で一揆勢とぶつかる
  EC_KURUWA.roadCut(rt, { below: KZ(-62), at: { x: KX(0), z: KZ(-44) }, ahead: KZ(-35) });   // 観音丸の後の九十九折りを場面替え（echizen/kuruwa.js）
  EC_KURUWA.fukuCut(rt);    // 木戸内が落ちた後の副郭までの尾根道を場面替え（echizen/kuruwa.js）
  EC_SEIEI.tick(rt);        // 副郭へ打って出る一揆の精鋭（echizen/seiei.js）
  echizenFledIn(rt);
  echizenPathHelp(rt);
  echizenAdvanceTick(rt);
  const F = rt.flags, u = rt.player.u;
  if (rt.over || F.ending || F.echAdv || !u.alive) return;
  huntPlayer(rt, dt);
  wakeBeside(rt);
  // 11/13 MB係四：観音丸の中で守兵に囲まれ一分で倒れた（act bot 3回中3回）。囲まれて深手なら一人ずつ、近くの味方二組を助けに寄せる。
  if ((F._surT = (F._surT || 0) - dt) <= 0) {
    F._surT = 1.5; let near = 0;
    for (const g of rt.army.groups) if (g.team === 1 && g.count) for (const e of g.units) if (e.alive && Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) < 4) near++;
    // 11/18 03:50 クラウド echizen 持ち主（連絡帳 k365-cloud-17：段 hon 656〜677秒、退く深手の本人を足軽一人が1.5〜2.5m で追い七太刀）：命が三割を切れば一人に詰められても助けを寄せる
    const bad = (near >= 3 && u.hp < u.maxHp * 0.5) || (near >= 1 && u.hp < u.maxHp * 0.3);
    if (bad) { let n = 0;
      for (const g of rt.army.groups) { if (n >= 2 || g.team !== 0 || !g.count || g.isPlayerSquad || g.routed) continue;
        const c = g.center(); if (Math.hypot(c.x - u.pos.x, c.z - u.pos.z) > 40) continue;
        g.order = 'attack'; g.focus = null; g.dest = { x: u.pos.x, z: u.pos.z }; g.aggro = Math.max(g.aggro || 0, 9); n++; } }
  }
  // 打って出る二十四人は passButai で準備済み。更新時に十二人を重ねて足さない。
  // 11/6 fixc0917_echizen（kaito 九2「味方だけで片付く散歩ゲーム」）：打って出た一揆勢と郭の守兵は、本人が刃の届く所へ来るまで固く受ける。
  //   本人が寄れば常の固さに戻る（何もしなければ①③は進まない。負けにもしない）
  { const sg = F.gateSally?.real;
    if (sg?.count && rt.t > 28) { const c = sg.center(); sg.defMult = Math.hypot(c.x - u.pos.x, c.z - u.pos.z) < 16 ? 1 : 5; }
    const kg = F.d?.kannon?.real, zone = passZone(rt);
    if (kg?.count && !F.kannonFell) { const inside = !!zone?.test(u.pos.x, u.pos.z) || u.hp < u.maxHp * 0.7 || F.gateKannon && !F.gateKannon.struct?.alive && Math.hypot(u.pos.x - GATE_KANNON.x, u.pos.z - GATE_KANNON.z) < 10; kg.defMult = inside ? 1 : 5; kg.noRout = !inside; } }   // 11/18 23:50 クラウド echizen 持ち主（act bot：木戸が破れた後 54〜150秒、本人が口 (0,-588) に立ち、内の守兵三十〜四十が五倍の固さのまま＝十突きで一人・討ち取り7 のまま百秒）：破れた木戸の十m 内は刃の届く所なので常の固さ。11/13 MB係四：口の外で守兵に囲まれ、五倍の固さの相手に斬り返せず倒れた。深手なら常の固さ
  // 郭の守兵は郭から引き出さない（引き出すと郭が空になり、一戦が一分半で終わった）。木戸が破れるまでの間だけ。
  heroFrontClash(rt, dt, { foeN: 42, allyN: 28, reach: 110, foeD: 12, allyD: 7, active: (r) => !!r.flags.gateKannon?.struct.alive,
    // 打って出る隊まで正面の待機へ借りると、攻撃の下知が半秒後に上書きされる。
    skip: (g, foe) => foe && (g === F.gateSally?.real || (F.defenders || []).some((b) => b?.real === g)) });
  // kaito 10/31：門外の二人と打って出た一揆勢を別々に当てず、開戦の下知と同時に一つの群れで先手へ打ちかかる。
  // 開戦直後から打って出る。十二秒の待機では、木戸前の兵が五秒以上立ち尽くしていた。
  if (!F.waveOpen && F.gateSally?.aliveNominal() > 0) { F.waveOpen = true; F.gateSally.order({ id: 'attack' }); }
  // 本道に四十五歩おきに立つ小勢も、一組ずつ待たせない。観音丸の木戸が破れたら、全部が一斉に本道を駆け下りる。
  if (!F.waveRoad && F.gateKannon && !F.gateKannon.struct.alive) {
    F.waveRoad = true;
    for (const b of F.roadGuards || []) if (!b._openingPost && b.aliveNominal() > 0) { b._roadEngaged = true; b.order({ id: 'attack' }); }
  }
  gatePress(rt);
  echizenTsukeiri(rt);
  resumeKinomeGateAssault(rt);
  // 二陣（滝川・蜂屋）は木戸が開いたら郭の中へ押し入る
  if (F.niJin && !F.niJinGo && F.gateKannon && !F.gateKannon.struct.alive) {
    F.niJinGo = true;
    const c = F.SZ?.byId?.kannon?.pos, G = F.niJinGate;
    F.niJin.forEach((g, i) => {
      // 11/18 20:30 クラウド echizen 持ち主（描かずの通し：31秒に path を出しても使番待ちで hold に戻され、二十〜三十秒 口の外 (26,-591) で敵を前に立つ）：
      //   木戸の破れは二陣の将が目の前で見ている。自分の将の下知で押し入る（goryu.js の尾根道と同じ）
      g.directOrders = true;
      g.order = 'path'; g.formation = 'column'; g.colW = 2; g.pathIdx = 0; g.dest = null; g.aggro = 10;
      g.path = [[G.x + (i ? 2 : -2), G.z - 4], [G.x + (i ? 2 : -2), G.z + 8], ...(c ? [[c.x * 0.4 + G.x * 0.6 + (i ? 4 : -4), c.z * 0.4 + G.z * 0.6]] : [])];
      // 11/18 20:20 クラウド echizen 持ち主（act bot 2010 の 45秒：滝川の手が観音丸の口の内 (26,-592) で hold のまま、敵を前に二十秒止まる）：
      //   着いたら守兵へ掛かる（郭の中の六十m 内）。観音丸が落ちた後は 3264 行の所で尾根道へ上げる
      g.onArrive = (q) => { q.order = 'attack'; q.seekRange = 60; q.aggro = 60; q.stay = false; };
    });
  }
  // 11/19 03:20 クラウド echizen 持ち主（act bot 0318 の 30秒：蜂屋頼隆の手 九人が観音丸の口の外 (33,-593) で path・行き先無しのまま敵を前に二十秒立つ。
  //   道を歩き終えても手の六割が持ち場に揃わず「着いた」にならない）：観音丸が落ちる前、二陣が道のまま六秒二m も動かなければ、着いた事にして守兵へ掛からせる
  if (F.niJinGo && !F.kannonFell) for (const g of F.niJin || []) {
    if (!g?.count || g.routed || g.order !== 'path') { if (g) g._ecNjSt = null; continue; }
    const c = g.center(), S = g._ecNjSt;
    if (!S || Math.hypot(c.x - S.x, c.z - S.z) > 2) { g._ecNjSt = { x: c.x, z: c.z, t: rt.t }; continue; }
    if (rt.t - S.t < 6) continue;
    g._ecNjSt = null; g.path = null; g.dest = null;
    if (g.onArrive) { const f = g.onArrive; g.onArrive = null; f(g); } else { g.order = 'attack'; g.seekRange = 60; g.aggro = 60; g.stay = false; }
  }
  // 木戸を破られた郭の守りは、長くは踏みとどまらない（一揆勢は峠の奥へ退いた）。
  // 本人が守兵へ一撃を当て、郭の中で四十秒戦ったら残りを崩して奥へ退かせる。
  for (const [gate, fell, key] of [[F.gateKannon, F.kannonFell, 'kannon'], [F.gateKinome, F.souFell, 'kinome_sou']]) {
    if (fell || !gate || gate.struct.alive) { F['breachFight_' + key] = 0; continue; }
    // 本人が郭へ入る前の経過時間だけで守兵を退かせない。
    const zone = F.C?.kuruwa?.[key];
    // 郭を離れたら数え直す。出入りを繰り返した時間で、戻った直後に守兵を崩さない。
    // 11/18 17:35 クラウド echizen 持ち主（act bot の位置の記録：観音丸の口 (0,-584) で守兵四十が口に詰まり、本人が口の外で百二十秒斬り合っても中へ入れず時計が始まらない）：
    //   口から八m 内で守兵へ一撃を当てて斬り合う間も、郭の中で戦ったのと同じに数える
    const mouthNear = courts.find(c => c.id === key)?.mouths?.some(([mx, mz]) => Math.hypot(u.pos.x - mx, u.pos.z - mz) < 8);
    if (!F['breachHit_' + key] || !(zone?.test(u.pos.x, u.pos.z) || mouthNear)) { F['breachFight_' + key] = 0; continue; }
    const fought = F['breachFight_' + key] = (F['breachFight_' + key] || 0) + dt;
    if (fought < 40 || F['broke_' + key]) continue;
    F['broke_' + key] = true;
    for (const b of F.defenders || []) {
      const g = b?.real;
      if (!g || g.routed || !g.units?.some((q) => q.alive && zone?.test(q.pos.x, q.pos.z))) continue;
      g.routed = true; g.order = 'flee'; g.morale = 0; g.noRout = false; g.focus = null;
      g.fleeDir = { x: 0, z: 1 };
      for (const q of g.units) { q.fleeing = true; q.target = null; q.aiT = 0; }
    }
  }
  // 長い山道の列待ちを詰める。敵・味方の人数と斬り合いの速さは保つ。
  for (const b of F.attackers) if (b._route && b.real?.order === 'move') b.real.speed = 3.6;
  // 遠くでは寄る場所を伝え、実際に掛矢を使える範囲だけ操作を案内する。
  // 札の時刻を更新せず、同じ案内を声や知らせへ繰り返し流さない。
  F.gateGuideT = (F.gateGuideT || 0) - dt;
  if (F.gateGuideT <= 0) {
    F.gateGuideT = .25;
    // 十二秒で退避を打ち切った試し役も、その後に本当に手当て可能な
    // 場所へ着いたら布を使える。安全判定・待ち時間・布の枚数は保つ。
    if (rt.botTreatNext === Infinity && rt.player.treatmentReady) rt.botTreatNext = 0;
    const hand = rt.interacts.find(it => it.id === '_gram');
    if (hand && rt._gg?.cur?.alive) {
      const pos = typeof hand.pos === 'function' ? hand.pos() : hand.pos;
      const ready = pos && Math.hypot(pos.x - u.pos.x, pos.z - u.pos.z) < hand.r;
      const text = ready ? '木戸を打ち破れ' : '木戸の前へ。味方と進め';
      let changed = false;
      for (const o of rt.objectives) if (o.id === '_gate' && o.text !== text) { o.text = text; changed = true; }
      const order = rt.orderObjectives?.get('_gate');
      if (order && order.text !== text) { order.text = text; changed = true; }
      if (changed && rt.missionGuide) rt.missionGuide.scan = 0;
    }
    // 奥の二郭でも、守兵・味方の人数・守る時間を同じ任務札で伝える。
    const zoneId = !F.kannonFell ? 'kannon' : !F.souFell ? 'kinome_sou'
      : (F.SZ.byId.kinome_fuku.owner !== 'friend' || EC_SEIEI.active(rt)) ? 'kinome_fuku' : 'kinome_hon';
    const zone = F.SZ?.byId[zoneId];
    const gate = !F.kannonFell ? F.gateKannon : !F.souFell ? F.gateKinome : null;
    const name = zoneId === 'kannon' ? '観音丸' : zoneId === 'kinome_sou' ? '木戸内'
      : zoneId === 'kinome_fuku' ? '奥の曲輪' : '奥の本陣';
    const place = zoneId === 'kannon' ? `${name}の中` : name;
    if (F.step && zone && (!gate || !gate.struct.alive)) {
      const inside = zone.test(u.pos.x, u.pos.z);
      // 11/18 K358 クラウド kaito2（iMac の検品の未・段3の負け）：守りの秒読みは「味方が四人そろい敵0」が続かないと戻るので、本人が外の敵と斬り合ううちに
      //   「木戸内を守れ。あと6秒」のまま刻限で負けた（act bot 1080秒）。口が開いて150秒たてば、味方がそろわなくても郭の内の敵が0なら押さえられる（観音丸・木戸内だけ）
      if (zone.owner !== 'friend') {   // 11/18：副郭・主郭も（主郭で本人が五百秒立ったまま落ちなかった）
        const op = F.ecOpenAt || (F.ecOpenAt = {});
        op[zoneId] ??= rt.t;
        // 11/18 09:30 クラウド echizen 持ち主（長さ・act bot 642秒＝4〜7分より長い。副郭174秒・主郭222秒）：副郭・主郭は待ちを百→七十秒、崩れを九十→六十秒に詰める
        const deep = zoneId === 'kinome_fuku' || zoneId === 'kinome_hon';
        // 11/18 15:40 クラウド echizen 持ち主（長さ・描かずの通し 634秒：木戸内90・副郭94・主郭125秒）：副郭・主郭 七十→五十秒、木戸内 百→八十秒（観音丸は百のまま＝09:50 の試しで倒れた段）
        // 11/19 03:45 クラウド echizen 持ち主（長さ・描かずの通し 480・517秒：主郭と精鋭の段が百十三〜百十六秒）：主郭だけ 五十→三十五秒・崩れ 四十→三十秒
        if (rt.t - op[zoneId] > (zoneId === 'kinome_hon' ? 35 : deep ? 50 : zoneId === 'kinome_sou' ? 80 : 100) && zone.need > 0) { zone.ecNeed0 ??= zone.need; zone.need = 0; }
        // 11/28 15:40 クラウド echizen 持ち主（信長の版 act bot 1540-3 の254〜260秒 kinome★★「木戸内に味方を集めよ」に着いても六秒なにも起きない＝郭の敵0で味方の残り二人を十五秒待った）
        //   本人が郭の内・敵0で四秒待っても味方がそろわなければ、今いる味方の数で足りる事にして守りの秒読みへ進める
        // 12/26 20:10 UTC クラウド 越前の一時間の持ち主（act bot --mobile 1925 の★★ 263秒「味方と副郭を守れ」の印に着いて六秒敵0＝副郭の守兵が尽きた後、
        //   味方を四秒待ち＋守りの六秒の十秒を空の郭で立つだけ。精鋭の打って出はその後）：本人が空いた副郭に一秒いれば、その場で押さえて精鋭を打って出させる
        //   （待ちを削るだけ・兵の数・強さ・描き方は触らない・?k1226efq=0 で前）
        if (zoneId === 'kinome_fuku' && inside && zone.enemies === 0 && !F.echElite && !/[?&]k1226efq=0\b/.test(globalThis.location?.search || '')) {
          zone.ecFqT ??= rt.t;
          if (rt.t - zone.ecFqT > 1) { zone.ecNeed0 ??= zone.need; zone.need = Math.min(zone.need, zone.friends); zone.holdT = Math.max(zone.holdT || 0, zone.hold - 0.05); }
        } else if (zoneId === 'kinome_fuku') zone.ecFqT = null;
        if (inside && zone.enemies === 0 && zone.need > zone.friends) {
          zone.ecGatherT ??= rt.t;
          if (rt.t - zone.ecGatherT > 4) { zone.ecNeed0 ??= zone.need; zone.need = zone.friends; }
        } else zone.ecGatherT = null;   // 要る味方の数を0に＝敵0が守りの秒だけ続けば共通の手順（知らせ・士気・退き）で押さえる
        // 12/27 02:20 UTC クラウド 越前の一時間の持ち主（act bot --mobile 描かず 0201：310秒『奥の本陣を守れ。あと10秒』のまま三十八秒〔348秒で済〕・322秒★★ 本陣の印に着いて六秒なにも起きない＝郭の内 敵0・味方1・要る0）：
        //   郭の数え（b_kinome_field.js 112行）は z.need でなく z.initialNeed を見るので、上の三つ（三十五秒の待ち・空いた副郭・四秒の集め）で z.need を下げても秒読みが毎回0に戻っていた
        //   （木ノ芽 b_kinome.js 2856行が need と initialNeed を両方下げるのと同じに）。下げた時だけ initialNeed も合わせる。兵の数・強さ・描く物は同じ・?k1227ein=0 で前
        if (zone.need < zone.initialNeed && !/[?&]k1227ein=0(&|$)/.test(globalThis.location?.search || '')) zone.initialNeed = zone.need;
        // 11/17 21:45 クラウド02（長さ合わせ・act bot 887〜992秒の半分が副郭と主郭）：取りに掛かって150秒、本人が郭の30m内にいれば、残る守兵は崩れて退く（殿の組は除く）
        // 残りが二人以下で二十秒たてば、その二人も崩れて退く（主郭で最後の一人を九十秒追い回した。act bot 662秒）
        if (zone.enemies > 0 && zone.enemies <= 2) zone.ecFewT ??= rt.t; else zone.ecFewT = null;
        // 11/18 19:45 クラウド echizen 持ち主（act bot 1935：副郭の段で「守兵を討て（残り2人）」のまま千秒動かず時切れ）：崩れぬ組（noRout）の二人は下の崩れから外れていた。
        //   残り二人以下が四十五秒続けば、崩れぬ組も崩れて退く（殿の組は除く）
        if (zone.enemies > 0 && zone.enemies <= 2) zone.ecFew0 ??= rt.t; else zone.ecFew0 = null;
        // 11/19 08:25 クラウド echizen 持ち主（act bot 0814 297秒 fuku★★「副郭の守兵へ」に着いても六秒何も起きない・位置の記録 p4 256〜298秒：副郭の残り二人で四十秒止まる）→ 四十五→二十五秒
        const stubborn = zone.ecFew0 != null && rt.t - zone.ecFew0 > 25;
        const few = zone.ecFewT != null && rt.t - zone.ecFewT > 20;
        // 11/19 01:45 クラウド echizen 持ち主（act bot 0134-1 位置の記録 34〜166秒：観音丸の木戸が開いた後、本人は口 (-6,-586) で百三十秒、守兵三十五〜四十は hold のまま郭の内、
        //   討ち取り3・命四十八まで・観音丸の段 百四十八秒）→ 観音丸も、取りに掛かって七十五秒たち本人が郭の三十m 内なら残る守兵は崩れて退く（副郭・主郭は四十秒）
        // 11/19 05:40 クラウド echizen 持ち主（act bot 0536 位置の記録 44〜132秒：観音丸の口 (0,-582) で本人が守兵の塊に阻まれ九十秒・段が百三十秒）→ 観音丸 七十五→五十五秒
        // 11/19 07:50 クラウド echizen 持ち主（act bot 0735-3 位置の記録 59〜92秒：観音丸の口 (-1,-583) で本人が十二人に寄られ、命四十二・討ち取り0のまま三十秒）→ 観音丸 五十五→四十五秒
        // 11/19 08:40 クラウド echizen 持ち主（act bot 位置の記録 p4：木ノ芽峠城の木戸が破れて木戸内が落ちるまで九十五秒（110〜205秒）・本人の討ち取り0のまま、守兵二十五は hold で郭の内）→ 木戸内も六十秒で崩す
        const late = zoneId === 'kinome_hon' ? 30 : deep ? 40 : zoneId === 'kannon' ? 45 : zoneId === 'kinome_sou' ? 60 : Infinity;
        // 12/05 09:35 クラウド 越前の一時間の持ち主（act bot 0909-3：副郭の段が「守兵を討て（残り15人）」のまま二百秒（213〜413秒）・一戦711秒。位置の記録 0921-2 228秒：
        //   本人は副郭の内でも南の坂下 (-2,-5)＝郭の真ん中から三十九m、弓衆と物見櫓の守りは十〜十七m 高い所）：郭の内にいれば真ん中から三十m より遠くても崩れに数える
        // 12/05 12:40 クラウド 越前の一時間の持ち主（act bot 1227 の厚みの記録 290〜313秒：主郭の守兵三十七は本人が六十〜百m 先にいる間に、副郭が落ちた時から数えた三十秒で崩れ、
        //   本人が主郭へ着いた時は百m 内の敵0・討ち取り19のまま四十秒＝山場の主郭で一人も斬れない）：主郭だけは本人が三十m 内に着いた時から数えて二十秒で崩す
        const near = zone.pos && (inside || Math.hypot(u.pos.x - zone.pos.x, u.pos.z - zone.pos.z) < 30 || zoneId === 'kinome_hon' && ecHonGateNear(u.pos, 15));
        // 12/05 14:45 クラウド 越前の一時間の持ち主（act bot 1416〜1436 の位置の記録六本：副郭から主郭へ駆ける本人の三十m 内の味方は二〜八人、
        //   副郭を守る味方の手は本人の百二十m 後ろに残り、着いた時の八十m の寄せに一つも入らず、主郭の守兵三十余と独りで向き合った）：
        //   寄せは主郭の七十m 手前で掛け、百六十m 内の味方の手を本人の所へ（着いた時の二十秒の崩れの時計は同じ）
        const approach = zone.pos && Math.hypot(u.pos.x - zone.pos.x, u.pos.z - zone.pos.z) < 70;
        if (approach && zoneId === 'kinome_hon' && !F.ecHonHelp) {
          F.ecHonHelp = true;
          // 12/05 12:50 同（act bot 1232 312秒：主郭に着いた本人の三十m 内の味方は四人・三十〜六十m に二十人、守兵三十二が本人へ掛かり bot は「避」）：
          //   着いた時に本人のそばの味方が六人より少なければ、八十m 内の味方の手を郭の口を通して本人の所へ寄せ、着いたら守兵に懸からせる
          let mates = 0;
          for (const q of rt.army.units) if (q.alive && q.team === u.team && q !== u && !q.fleeing && Math.hypot(q.pos.x - u.pos.x, q.pos.z - u.pos.z) < 30) mates++;
          if (mates < 6) for (const g of rt.army.groups) {
            if (g.team !== u.team || g.isPlayerSquad || g.routed || !g.count || g.order === 'flee') continue;
            const c = g.center();
            if (Math.hypot(c.x - u.pos.x, c.z - u.pos.z) > 160) continue;
            EC_GORYU.toCourt(rt, g, { id: 'kinome_hon_help', pos: { x: u.pos.x, z: u.pos.z } });
            g.stay = false;
            g.onArrive = (q) => { q.order = 'attack'; q.seekRange = 40; q.aggro = 40; q.stay = false; };
          }
        }
        if (near && zoneId === 'kinome_hon' && (F.ecArrAt ||= {})[zoneId] == null) { F.ecArrAt[zoneId] = rt.t; F.ecArrK = rt.stats?.kills ?? 0; }
        // 12/24 10時 UTC クラウド 越前の持ち主（act bot --mobile 0940 POSLOG：本人が主郭に着いた 286秒に守兵十八が掛かって来たのに、二十秒の時計で 297秒に二十七人が皆崩れ、
        //   本人の討0 のまま主郭が落ちた＝流れで山場が済む・kaito 12/06）：主郭の二十秒の崩れは、着いてから本人が三人討った後か、着いて六十秒たった時に（?k1224ehk=0 で前）
        // 12/24 13時 UTC クラウド 越前の持ち主（act bot --mobile 1337 POSLOG：主郭に着いた 282秒に守兵三十二に囲まれ、六十秒を待つ間に討0 のまま 308秒で倒れた＝10時の直しの裏）：
        //   着いた後に本人の命が六割を切れば、六十秒を待たず元の二十秒の時計で崩す（?k1224ehd=0 で前）
        const honK = zoneId !== 'kinome_hon' || EC_HK_OFF || (rt.stats?.kills ?? 0) - (F.ecArrK ?? 0) >= 3 || rt.t - (F.ecArrAt?.[zoneId] ?? Infinity) > 60 || !EC_HD_OFF && u.hp < u.maxHp * 0.6;
        const from = zoneId === 'kinome_hon' ? (honK ? F.ecArrAt?.[zoneId] ?? Infinity : Infinity) : op[zoneId], lateN = zoneId === 'kinome_hon' ? 20 : late;
        if (few || stubborn || rt.t - from > lateN && zone.enemies > 0 && near) {
          zone.ecFewT = null;
          for (const g of rt.army.groups) {
            if (g.team !== 1 || g.routed || g === F.echTail || g.noRout && !stubborn || !g.units.some((q) => q.alive && !q.fleeing && zone.test(q.pos.x, q.pos.z))) continue;
            if (stubborn) g.noRout = false;
            g.routed = true; g.order = 'flee'; g.morale = 0; g.focus = null; g.fleeDir = { x: 0, z: 1 };
            for (const q of g.units) { q.fleeing = true; q.target = null; q.aiT = 0; }
          }
        }
      }
      // 11/18 03:35 クラウド echizen 持ち主（act bot 281秒 fuku：「副郭の守兵へ」の印に着いても守兵が二十m より遠く、六秒なにも起きない）：
      //   郭の内で本人が三秒ほぼ動かず（11/18 夜50-39：五秒だと bot の六秒の見張りに掛かった。三秒へ）、狙う守兵が二十m より遠い時は、その守兵の組が本人へ打って掛かる（郭の守兵は寄って来て斬り合う）
      // 11/28 11:20 クラウド 越前の持ち主（信長の版 act bot 1109 215秒 fuku★★・位置の記録：副郭の残り二人は「物見櫓の守り」（hold・櫓の上）で、
      //   本人の二十m 内なので下の呼びに掛からず、印は櫓の脇を行き来するだけで六秒なにも起きない）：郭の地べたの守兵が尽き、櫓の守りだけが残れば、
      //   すぐ組頭が一声かけ、六秒で櫓を捨てて奥へ逃げる（b_kinome.js の砦攻めと同じ手。この戦は def.key が違うので届いていなかった）
      if (inside && zone.enemies > 0 && zone.owner !== 'friend' && rt.t >= (F._ecPerchAt || 0)) {
        F._ecPerchAt = rt.t + 1;
        const perch = (g) => /物見櫓の守り|隅櫓の守り/.test(g?.name || '');
        let ground = 0, onTower = 0;
        for (const q of rt.army.units) {
          if (q.team !== 1 || !q.alive || q.isStruct || q.fleeing || q.group?.routed || !zone.test(q.pos.x, q.pos.z)) continue;
          // 12/23 13:05 UTC クラウド 越前の持ち主（act bot --mobile 描かず THREE_LOCAL 1252 の★★ 249秒「副郭の守兵へ」に着いても六秒なにも起きない・郭の残り二人＝物見櫓の守り（間9 高8）なのに櫓を捨てない）：
          //   地べたの数えに、郭の残り（siege_zones）が数えない兵（倒れた・傷で退いた・狙えない・待つ備・塀の裏の鉄砲衆）も入り、櫓だけ残っても「地べたがいる」となっていた→郭の残りと同じ数え方に（?k1223epg=0 で前）
          if (!perch(q.group) && !EC_PG_OFF && (!passFighter(q) || q.group?.isReserve || q.group?._rsv || q.group?._far || q.group?.k826)) continue;
          if (perch(q.group)) onTower++; else ground++;
        }
        if (onTower && !ground) {
          F._ecPerchT = (F._ecPerchZ === zoneId ? F._ecPerchT || 0 : 0) + 1; F._ecPerchZ = zoneId;
          const said = F._ecPerchSaid || (F._ecPerchSaid = new Set());
          if (!said.has(zoneId)) { said.add(zoneId); rt.say('組頭', '地べたの敵は崩れたぞ。櫓の上は捨て置け、じきに逃げ出す', 3.2); }
          // 12/20 05時 クラウド 越前の持ち主（act bot --mobile 0455 の★★ 248秒「副郭の守兵へ」に着いても六秒なにも起きない・残り二人は物見櫓の守り（間8 高8）＝櫓を捨てるまでの六秒が bot の六秒の見張りと重なる）→ 三秒で捨てる（?k1220epc=0 で前）
          if (F._ecPerchT >= (/[?&]k1220epc=0\b/.test(globalThis.location?.search || '') ? 6 : 3)) {
            F._ecPerchT = 0;
            for (const g of rt.army.groups) {
              if (g.team !== 1 || g.routed || !perch(g) || !g.units.some((q) => q.alive && zone.test(q.pos.x, q.pos.z))) continue;
              g.noRout = false; g.routed = true; g.order = 'flee'; g.morale = 0; g.focus = null; g.fleeDir = { x: 0, z: 1 };
              for (const q of g.units) { q.fleeing = true; q.target = null; q.aiT = 0; }
            }
          }
        } else F._ecPerchT = 0;
      }
      if (inside && zone.enemies > 0 && zone.owner !== 'friend') {
        // 11/28 クラウド 越前の持ち主（act bot 0429 258秒 fuku★★：本人が守兵を追って歩き続けると「三秒止まる」に掛からず、六秒なにも起きない）：
        //   止まったかでなく、郭の内で狙う守兵が二十m より遠いまま三秒たてば呼ぶ（近づけば数え直す）
        const S = F._ecCall, tgt = F.echizenCourtTarget?.();
        const far = !!tgt?.group && Math.hypot(tgt.pos.x - u.pos.x, tgt.pos.z - u.pos.z) > 20;
        if (!far) { if (S && S.t <= rt.t) F._ecCall = null; }
        else if (!S) F._ecCall = { t: rt.t };
        else if (rt.t - S.t > 1.5) {
          // 11/28 10:30 クラウド 越前の持ち主（act bot 1014-2 211・224秒 fuku★★：三秒待って呼んでも、守兵が二十m 内へ来る前に六秒たつ）：一・五秒で呼び、
          //   その郭で初めて呼んだ時は組頭が一言（守兵が向かって来る事を声で知らせる・郭ごとに一度）
          const g = tgt.group;
          g.order = 'attack'; g.stay = false; g.seekRange = Math.max(g.seekRange || 0, 40); g.aggro = Math.max(g.aggro || 0, 40); g.focus = null;
          // 12/05 05:30 クラウド 越前の持ち主（act bot 0513-2 219秒 fuku★★・着いた時の記録：狙う守兵は「副郭の弓衆」attack・間37m・高さ+3、六秒後も37m）：
          //   弓衆は呼んでも矢の間合いに留まり寄って来なかった。呼ばれた弓・鉄砲の兵は腰の刀を抜いて本人へ駆け下りる（army_think の詰め寄られた時と同じ手）
          for (const q of g.units) if (q.alive && !q.fleeing) { if ((q.type === 'bow' || q.type === 'gun') && !q.sidearm && !q.mounted && !q.perch && q.hand) rt.army.drawSidearm(q); q.target = u; q.aiT = 0; }
          F._ecCall = { t: rt.t + 10 };   // 十一秒半に一度まで
          const said = F._ecCallSaid || (F._ecCallSaid = new Set());
          if (!said.has(zoneId)) { said.add(zoneId); rt.say('組頭', '守兵がこちらへ打って出るぞ。構えて迎え討て！', 3); }
        }
      }
      // 12/26 08:50 UTC クラウド 越前の持ち主（act bot --mobile 0834 の任務の流れ 30〜32秒・0818 の 30〜52秒：観音丸の口の際で
      //   「観音丸の中へ。開いた口を通れ」と「観音丸の中の守兵を討て」が一秒ごとに入れ替わった）：一度入った郭は、出て四秒たつまで「中へ」の札に戻さない（?k1226ein=0 で前）
      if (inside) F._ecInZ = { id: zoneId, t: rt.t };
      // 12/26 17:30 UTC クラウド 越前の一時間の持ち主（act bot --mobile 1717 の任務の流れ：四秒の待ちの後も 31・35・40・42秒と観音丸の口の際で四度入れ替わった＝
      //   本人が口の際を四秒より長く出入りする）：一度入った郭は、その郭の間ずっと「中へ」に戻さない（ピンは守兵を指したまま・?k1226ein2=0 で四秒の前）
      const inStick = !/[?&]k1226ein2=0\b/.test(globalThis.location?.search || '');
      const inTxt = inside || !/[?&]k1226ein=0\b/.test(globalThis.location?.search || '') && F._ecInZ?.id === zoneId && (inStick || rt.t - F._ecInZ.t < 4);
      // 本道を取り終えた後の、別手を待つ下知を守備の秒数で上書きしない。
      const text = zoneId === 'kinome_hon' && zone.owner === 'friend' && F.fourCastleTask
        ? F.fourCastleTask
        : !inTxt ? `${place}へ。開いた口を通れ`
        // 12/05 16:40 クラウド 越前の一時間の持ち主（act bot 1615 の任務の流れ：副郭を押さえた後の精鋭の段 232〜261秒で、主の札が
        //   「奥の曲輪を守れ。あと0秒」→「奥の曲輪の守兵を討て（残り1人）」→「（残り14人）」と逆戻りし、二行目の「精鋭を押し返す」と同じ事を数で重ねた）：
        //   押さえた郭へ精鋭が打って出ている間は、主の札は秒も数も付けず「守れ」だけ（押し返すのは二行目の札）
        : zoneId === 'kinome_fuku' && zone.owner === 'friend' && EC_SEIEI.active(rt) ?
          // K835 の19番：精鋭がまだ30m 内に来ていない間は「守れ」でなく、相手を言う（?k835t=0 で前）
          ecSeieiTxt(rt)
        : zone.enemies > 0 ? `${place}の守兵を討て（残り${zone.enemies}人）`
        : zone.friends < zone.need ? rt.squad.length
          ? `${name}で「ついて来い」。あと${zone.need - zone.friends}人集めよ`
          : `${name}で味方を待て。あと${zone.need - zone.friends}人`
        // 11/18 05:25 クラウド echizen 持ち主（echizen-owner-1118f・act bot 75秒）：守りの秒がまだ数え始まらない間（hold=1e9）に「観音丸を守れ。あと1000000000秒」と出た。その間は秒を付けない
        : zone.hold > 1e6 ? `${name}を守れ` : `${name}を守れ。あと${Math.max(0, Math.ceil(zone.hold - zone.holdT))}秒`;
      // 12/27 22:30 UTC クラウド 持ち主：kinome（act bot --mobile 2208 の任務の流れ：32秒・114秒・204秒・345秒に、口が開いた札『観音丸の郭へ入り…』→
      //   『観音丸の中へ。開いた口を通れ』→『観音丸の中の守兵を討て』が一秒の内に三度替わり、右上の一行がちらついた）：口が開いて二秒の内に本人が入れば、
      //   「開いた口を通れ」の札を挟まず前の札のまま守兵の札へ移す（二秒たっても外なら前どおり口の札。?k1227gap=0 で前）
      const gapTxt = text === `${place}へ。開いた口を通れ` && !/[?&]k1227gap=0\b/.test(globalThis.location?.search || '');
      if (!gapTxt || F._ecGapZ?.id !== zoneId) F._ecGapZ = gapTxt ? { id: zoneId, t: rt.t } : null;
      const gapWait = gapTxt && rt.t - F._ecGapZ.t < 2;
      let changed = false;
      if (!gapWait) for (const o of rt.objectives) if (o.id === 'main' && (o.text !== text || o.progress)) {
        o.text = text; o.progress = ''; changed = true;
      }
      const order = rt.orderObjectives?.get('main');
      if (order && !gapWait && (order.text !== text || order.progress)) { order.text = text; order.progress = ''; changed = true; }
      if (changed && rt.missionGuide) rt.missionGuide.scan = 0;
    }
  }
  if (u.hp <= u.maxHp * .4 && !F.dangerTip) {
    F.dangerTip = true;
    if (!(u.wounds?.bleed > .0001)) rt.bark('深手じゃ。構えたまま、味方の後ろへ退け', true);
  }
  // 11/15 K338：主郭（kinome_hon）へ寄ると、主郭の守り三十六人（弓・鉄砲の混じり）の矢と刃を一人で受け、act bot が 454 秒で倒れた
  //   （弓 96・足軽 57）。天王寺の毛利と同じく、本人が郭の 40m 内にいる間だけ守兵の刃と矢を浅く（数は減らさない＝厚みはそのまま）。
  { const g = F.d?.kinomeHon?.real, hp = rt.flags.SZ?.byId?.kinome_hon?.pos;
    if (g && hp && u.pos) {
      const near = Math.hypot(u.pos.x - hp.x, u.pos.z - hp.z) < 40;
      if (near && !g._k338) { g._k338 = g.dmgMult ?? 1; g.dmgMult = g._k338 * 0.4; }
      else if (!near && g._k338) { g.dmgMult = g._k338; g._k338 = 0; }
    } }
  // 12/26 00:50 UTC クラウド 越前の持ち主（act bot --mobile 0032 の 296〜332秒・12/25 2340 の 307秒：主郭に本人が味方より先に着き（十m 内の味方0〜3）、
  //   主郭の守り（西光寺の衆徒）に囲まれ命 93→0 で倒れた〔失〕＝四本に二本）。木戸の段（?k1219ekd）・信長の旗本の遠い間と同じ型で、
  //   主郭の四十m 内で六m 内の敵が四人より多く十m 内の味方が三人より少ない間だけ、本人の受ける刃を半分に（_ecSurrT・数と寄せは変えない・?k1226ehs=0 で前）
  if (!EC_HSU_OFF && u.alive && u.pos && !(F._ecHsT > rt.t)) {
    F._ecHsT = rt.t + 0.5;
    const hp = rt.flags.SZ?.byId?.kinome_hon?.pos;
    if (hp && (Math.hypot(u.pos.x - hp.x, u.pos.z - hp.z) < 40 || ecHonGateNear(u.pos))) {
      let e6 = 0, a10 = 0;
      for (const q of rt.army.units) {
        if (!q.alive || q.isStruct || q === u) continue;
        const dx = Math.abs(q.pos.x - u.pos.x), dz = Math.abs(q.pos.z - u.pos.z);
        if (q.team === 1 && !q.fleeing && dx < 6 && dz < 6) e6++;
        else if (q.team === u.team && dx < 10 && dz < 10) a10++;
      }
      if (e6 > 4 && a10 < 3) F._ecSurrT = Math.max(F._ecSurrT || 0, rt.t + 1);
    }
  }
  // 11/22 06:30 クラウド echizen 持ち主（K582・信長で出陣の act bot 4回で倒れ1：信長は馬で本道のつづら折りを駆け上がり、徒の旗本百人は二百m 後ろ（20m 内に0人）。
  //   東の折れ (75〜140,-630) で東尾根の伏せ勢と西光寺丸の一揆十六人に一人で囲まれ、足軽の傷108で討たれた）。
  //   殿の段でも同じ（0628：峠道の殿へ一人で駆け下り、殿と崩れた一揆に囲まれ335秒で倒れた）。主郭の精鋭の逆襲も（0636：精鋭の侍の傷98で330秒）。
  //   信長で遊ぶ時、旗本が四十m より後ろにいる間だけ、本人の三十m 内の一揆の刃を浅く（数と寄せは変えない）。旗本が追いつけば元へ
  if (rt.G?.lord && u.pos && !(F._ecLoneT > rt.t)) {
    F._ecLoneT = rt.t + 1;
    let sx = 0, sz = 0, n = 0;
    for (const q of rt.squad || []) if (q.alive) { sx += q.pos.x; sz += q.pos.z; n++; }
    const lone = u.alive && n > 0 && Math.hypot(sx / n - u.pos.x, sz / n - u.pos.z) > 40;
    // 11/22 08:40 クラウド echizen 持ち主（K582 の 07:55 の行・POSLOG_X で測った）：旗本は共通の部品で既に全力で駆けている（army_think の速さ9）が、
    //   つづら折りで百五十〜二百三十m 遅れ、曲がり角 (73,-636) で六m 内に敵十一人が付き、四割の刃でも命 120→33（別の一本は 17）。
    //   六m 内に敵が六人より多く付いた間だけ四割を二割半に（旗本の遠い間だけ・数と寄せは変えない）
    let e6 = 0;
    if (lone) for (const q of rt.army.units) if (q.alive && q.team === 1 && !q.isStruct && Math.abs(q.pos.x - u.pos.x) < 6 && Math.abs(q.pos.z - u.pos.z) < 6) e6++;
    const k = e6 > 6 ? 0.25 : 0.4;
    // 11/22 15:40 クラウド echizen 持ち主（K582・今の main の lord act bot 8本で倒れ3：146・169・173秒、観音丸の段の東の折れ (139,-631) で
    //   西光寺丸の一揆・伏せ勢に囲まれ、一太刀5（床の一太刀・組の倍率は届かない）を二十秒受け 120→0）。旗本が遠く六m 内に敵が六人より多い間だけ、本人の受ける刃を半分に
    if (lone && e6 > 6) F._ecSurrT = rt.t + 1.5;
    for (const g of rt.army.groups) {
      // 刃の倍率を他の直し（K338 の主郭・観音丸の破れ口・木戸前の打って出）と重ねないよう、峠道の脇の一揆と伏せ勢だけ
      if (g.team !== 1 || !/^(東尾根の伏せ勢|西光寺丸の一向一揆|本覚寺の衆徒|峠道の殿の一揆勢|崩れた一揆勢|一揆の精鋭)/.test(g.name || '')) continue;
      const near = lone && g.units.some((q) => q.alive && Math.abs(q.pos.x - u.pos.x) < 30 && Math.abs(q.pos.z - u.pos.z) < 30);
      if (near && !g._ecLone) g._ecLone = g.dmgMult ?? 1;
      if (near) g.dmgMult = g._ecLone * k;
      else if (g._ecLone) { g.dmgMult = g._ecLone; g._ecLone = 0; }
    }
  }
  // 12/19 07:20 UTC クラウド 越前の持ち主（K582・act bot --mobile 0535 の 128秒・03:55 の行の 0307 の 143〜182秒：木戸の段（kinome）で、
  //   本人が木戸の口 (-1〜-38,-140〜-143) にいる間に東尾根の伏せ勢 二・三と木戸内の一揆勢に囲まれ、命 97→0 で倒れた＝六本に二本）。
  //   上の信長の『旗本が遠い間』と同じ型で、足軽・侍で遊ぶ時も木戸の段に限り、本人の十m 内の味方が二人より少なく六m 内に敵が六人より多い間だけ、
  //   本人の三十m 内の伏せ勢・木戸内の一揆の刃を四割に（数と寄せは変えない・味方が寄れば元へ・?k1219ekd=0 で前）
  if (!rt.G?.lord && !EC_KD_OFF && u.pos && !(F._ecKdT > rt.t)) {
    F._ecKdT = rt.t + 1;
    let e6 = 0, a10 = 0;
    // 12/19 20:15 UTC 同じ持ち主（act bot --mobile 2015 の 158〜195秒：段が副郭（fuku）へ移った後も本人は木戸の西 (-13〜-18,-143) で伏せ勢 二・三 に囲まれ、弓と槍で倒れた）
    //   →副郭の段の始めも、木戸の辺り（z −160〜−120）にいる間は同じに見る（?k1219ekd3=0 で前）
    const on = u.alive && (rt.phase === 'kinome' || (!EC_KD3_OFF && rt.phase === 'fuku' && u.pos.z > -160 && u.pos.z < -120));
    if (on) for (const q of rt.army.units) {
      if (!q.alive || q.isStruct || q === u) continue;
      const dx = Math.abs(q.pos.x - u.pos.x), dz = Math.abs(q.pos.z - u.pos.z);
      if (q.team === 1 && !q.fleeing && dx < 6 && dz < 6) e6++;
      else if (q.team === u.team && dx < 10 && dz < 10) a10++;
    }
    // 12/19 10:45 UTC 越前の持ち主（act bot --mobile 1033 の 152〜187秒：本人が木戸の西 (-36,-143) で東尾根の伏せ勢 三 に囲まれ（囲）命 52→0、敵 六人以下で和らげに入らなかった）→ 敵 四人より多い・味方 三人より少ないで入る（?k1219ekd2=0 で前の 六・二）
    // 12/19 20:10 UTC 同じ持ち主（act bot --mobile 2004 の 180〜188秒：木戸の段で東尾根の伏せ勢 二・三 に囲まれ（囲・背）一太刀 25〜29 を五度受けて倒れた。
    //   十m 内に味方が三人以上いて和らげに入らなかった）→ 六m 内の敵が十m 内の味方の倍以上なら、味方がいても囲まれと見る（?k1219ekd3=0 で前）
    const lone = on && (EC_KD2_OFF ? (e6 > 6 && a10 < 2) : (e6 > 4 && (a10 < 3 || (!EC_KD3_OFF && e6 >= a10 * 2))));
    for (const g of rt.army.groups) {
      if (g.team !== 1 || !/(東尾根の伏せ勢|木戸内の一揆勢|木戸内へ加勢の門徒)/.test(g.name || '')) continue;   // 07:25 act bot 0720 の 143秒：鉢伏から木戸内へ加勢の門徒の侍の刃（33）も入れる
      const near = lone && g.units.some((q) => q.alive && Math.abs(q.pos.x - u.pos.x) < 30 && Math.abs(q.pos.z - u.pos.z) < 30);
      if (near && !g._ecKd) { g._ecKd = g.dmgMult ?? 1; g.dmgMult = g._ecKd * 0.4; }
      else if (!near && g._ecKd) { g.dmgMult = g._ecKd; g._ecKd = 0; }
    }
  }
  if (!F.echizenGateCleared && !F.gateKannon.struct.alive) {
    F.echizenGateCleared = true;
    F.echizenIkkiCrowd?.retreat?.(30, 16); F.echizenIkkiHost?.retreat?.(40, 20);
    // 11/1：破った後、本人と味方は郭の中（乱戦の立つ所）へ入る。一揆勢が崩れて退いた後は乱戦ごと消し、道に軽い兵を残さない。
    for (const C of F.echizenFenceClash || []) { C.rout?.('B', { hideAfter: 8 }); rt.after(9, () => { if (C.mesh) C.mesh.visible = false; }); }
    // 11/1：破れた口へ本人が先に飛び込むと、味方が着くまで郭の守兵二十四人の刃を一人で受けて倒れた。味方が追いつく二十秒だけ刃を浅く。
    { const g = F.d?.kannon?.real;
      if (g && !g._breachSoft) { g._breachSoft = true; const dm = g.dmgMult; g.dmgMult = (dm ?? 1) * 0.3; rt.after(30, () => { g.dmgMult = dm; }); } }   // 11/1 rest_B：0.5・20秒でも act の bot が六秒で倒れた
    rt.objRemove('_gate');
    for (let i = rt.objectives.length - 1; i >= 0; i--) {
      const o = rt.objectives[i];
      if (/木戸を打ち破れ/.test(o.text) || /打つ/.test(o.text) && /長押し/.test(o.text)) rt.objRemove(o.id);
    }
    for (const [id, o] of rt.orderObjectives || [])
      if (/木戸を打ち破れ/.test(o.text) || /打つ/.test(o.text) && /長押し/.test(o.text)) rt.objRemove(id);
    if (!F.kannonFell) rt.obj('main', '観音丸の郭へ入り、味方と守兵を討て', 'main', true);
  }
};


// 12/05 クラウド 越前の持ち主（act bot 1018 の位置の記録 102〜160秒 kinome：本人が木戸内の口 (0,-147〜-172) で一揆勢五〜七人に狙われる間、
//   そばの味方十〜十九人（前田・蜂屋・佐々・不破の手）は号令 path のまま四m より遠い敵に構えず歩き過ぎ、本人は三十m 押し下げられ段の討ち取り0〜1）：
//   本人を狙う敵が六m 内に二人以上いる間、本人の二十五m 内を道で進む味方の手は九m 内の敵に構える（aggro を十五へ。離れたら元へ戻す）
function echizenPathHelp(rt) {
  const F = rt.flags, u = rt.player.u;
  if (!u?.alive || F.ending || rt.over || (F._ecPHt || 0) > rt.t) return;
  F._ecPHt = rt.t + 0.5;
  let n = 0;
  for (const q of rt.army.units) if (q.alive && q.team !== u.team && !q.fleeing && q.target === u && Math.hypot(q.pos.x - u.pos.x, q.pos.z - u.pos.z) < 6 && ++n >= 2) break;
  const on = n >= 2, kept = F._ecPH || (F._ecPH = new Map());
  for (const g of rt.army.groups) {
    if (g.team !== u.team || g.isPlayerSquad) continue;
    let want = false;
    if (on && g.order === 'path' && !g.routed && g.count) { const c = g.center(); want = Math.hypot(c.x - u.pos.x, c.z - u.pos.z) < 25; }
    // 12/26 19:40 UTC クラウド 越前の一時間の持ち主（act bot --mobile 描かず 1910 の止まり：137秒『明智の配下の仕寄り 一 二』二人が path の行き先に着いたまま
    //   木戸 (0,-153) で本人の脇に立ち、加勢の門徒を前に二十秒誰とも斬り合わない＝型「着いて待つ」）：本人の四十m 内で道の終わりに着いた味方の path の組は、
    //   十五m 内に同じ高さで塀を挟まない敵がいれば、本人が囲まれていなくても打って掛かる間合い（aggro）を上げる（数・強さは同じ・?k1226eph=0 で前）
    if (!want && !EC_PH_OFF && g.order === 'path' && !g.routed && g.count) {
      const c = g.center(), q0 = g.units.find((q) => q.alive && !q.fleeing);
      let arr = q0 && (!q0.moveTo || Math.hypot(q0.moveTo.x - q0.pos.x, q0.moveTo.z - q0.pos.z) < 2);
      // 12/26 21:30 UTC クラウド 越前の一時間の持ち主（act bot --mobile 描かず 2110 の止まり：137秒『織田の後備え 一 二』二人が path の行き先を持ったまま
      //   木戸 (3,-152) で一揆勢を前に二十秒歩けない＝型「敵の前で歩けず」・着いていないので上の構えに入らなかった）：
      //   道の途中でも組の真ん中が八秒二m も動かなければ、着いた組と同じに十五m 内の敵へ打って掛かる（?k1226epw=0 で前）
      if (!arr && q0 && c && !EC_PW_OFF) {
        const k = g._ecPW;
        if (!k || Math.hypot(c.x - k.x, c.z - k.z) > 2) g._ecPW = { x: c.x, z: c.z, t: rt.t };
        else if (rt.t - k.t >= 8) arr = true;
      }
      if (c && arr && Math.hypot(c.x - u.pos.x, c.z - u.pos.z) < 40) {
        const gy = q0.pos.y;
        rt.army.forNear?.(c.x, c.z, 15, (o) => { if (!want && o.alive && o.team !== u.team && !o.fleeing && !o.civ && !o.isStruct && Math.abs(o.pos.y - gy) < 3 && !rt.army.wallBetween(c, -1, o.pos, false)) want = true; });
      }
    }
    if (want && !kept.has(g)) { kept.set(g, g.aggro || 0); g.aggro = Math.max(g.aggro || 0, 15); }
    else if (!want && kept.has(g)) { if (g.aggro === Math.max(kept.get(g), 15)) g.aggro = kept.get(g); kept.delete(g); }
  }
}
// 11/4 p100_echizen（kaito 11/3 の手本 ref04〜07：山中城の付け入り）：大手の木戸の前へ打って出た一揆勢を迎え撃ち、
//   七割を討つと残りは木戸の内へ退く。退く敵の後ろについて、自分か味方が木戸の口まで追いすがれば木戸は閉まらず、そのまま郭へ入る。
//   三十秒のうちに誰も追いすがれなければ木戸を閉められ、掛矢で破る（今までの作り）。
function echizenTsukeiri(rt) {
  const F = rt.flags, g = F.gateSally?.real, st = F.gateKannon?.struct;
  if (!g || !st?.alive || F.tsukeiriDone || !F.waveOpen) return;
  if (!F.sallyBroke) {
    const all = g.units.length, up = g.units.filter((q) => q.alive && !q.fleeing).length;
    if (rt.t < 30 || up > all * 0.3) return;
    F.sallyBroke = true; F.sallyBrokeT = rt.t;
    const c = g.center(), dx = GATE_KANNON.x - c.x, dz = GATE_KANNON.z + 10 - c.z, L = Math.hypot(dx, dz) || 1;
    g.routed = true; g.order = 'flee'; g.morale = 0; g.noRout = false; g.focus = null; g.fleeDir = { x: dx / L, z: dz / L };
    for (const q of g.units) { q.fleeing = true; q.target = null; q.aiT = 0; }
    rt.say('組頭', '一揆勢が木戸へ退くぞ。後ろについて付け入れ！', 4);
    return;
  }
  const P = rt.player.u.pos, at = (q, r) => Math.hypot(q.x - GATE_KANNON.x, q.z - GATE_KANNON.z) < r;
  // 先手だけで付け入りを済ませず、本人も退く敵を追って木戸へ届く。
  // 11/19 01:30 クラウド echizen 持ち主（act bot 0122-3 位置の記録：一揆勢が崩れた時に本人は木戸の十二・七m（打って出た者を追って脇へ寄っていた）で付け入りを逃し、
  //   閉じた木戸の前で守兵四十の矢と槍を受けながら九十秒掛矢を待ち、命十九まで落ちた・観音丸の段百四十秒）→ 退く敵の後ろについて木戸の十五m 内なら付け入り
  const chase = rt.player.u.alive && at(P, 15);
  if (chase) {
    F.tsukeiriDone = F.tsukeiri = true;
    rt.army.damage(st, st.hp + 1, rt.player.u);
    rt.say('組頭', '木戸を閉めさせるな！　付け入ったぞ、郭へ押し込め！', 3.5);
  } else if (rt.t - F.sallyBrokeT > 30) {
    F.tsukeiriDone = true;
    rt.say('組頭', '木戸を閉められた！　掛矢で打ち破れ', 3.5);
  }
}

// 木戸を抜けた後、打ちかけてくる相手は受けるが、郭外の敵を追って制圧を中断しない。
// 印と同じ迂回路で敵へ寄る。堂や柵の向こうへ直進して、壁越しに突き続けない。
function passBotEnemyRoute(rt, inp, helpers, enemy) {
  const p = rt.player;
  const way = rt.world.def.runnerWay(rt.army, p.u, enemy.pos);
  // 壁の無い斜面でも道をたどる。敵へ直進して郭から離れ続けない。
  if (Math.hypot(way.x - enemy.pos.x, way.z - enemy.pos.z) <= .1 &&
      !rt.army.wallBetween(p.u.pos, -1, enemy.pos, false)) return false;
  if (p.lock) inp.e.add('KeyQ');
  inp.runHeld = true;
  helpers.goTo(p, inp, way.x, way.z, .5, true);
  return true;
}
const EC_BW_OFF = /[?&]k1219ebw=0(&|$)/.test(globalThis.location?.search || "");
const EC_BS_OFF = /[?&]k1224ebs=0\b/.test(globalThis.location?.search || '');
const EC_BJ_OFF = /[?&]k1224ebj=0\b/.test(globalThis.location?.search || '');
// 12/24 07:35 UTC 同じ持ち主（act bot --mobile POSLOG 0722 の 525〜563秒：逆寄せの二波目の十三人に本人が囲まれ、ピンの侍大将（波の奥）へ歩もうとして
//   三十秒その場に止まり、刃の届く兵を突かず討 20→22）：ピンの侍大将が四m より遠い間は、本人の十m 内の一番近い新手を先に突く（遊び手の頭だけ・?k1224ebj=0 で前）
const ecWaveFoe = (rt, u, lead) => {
  // 07:45 同（0733 の 437〜459秒：一波目の八人が本人の二十五m 内に来たのに、ピンの侍大将が波の後ろ七十m で、本人は波の脇を駆け抜けた）→ 十m 内の新手を先に
  if (EC_BJ_OFF || !lead || Math.hypot(lead.pos.x - u.pos.x, lead.pos.z - u.pos.z) < 4) return lead;
  let best = 10, hit = null;
  for (const q of rt._k780j?.wave?.g?.units || []) {
    if (!q.alive || q.fleeing || q.downed) continue;
    const d = Math.hypot(q.pos.x - u.pos.x, q.pos.z - u.pos.z);
    if (d < best) { best = d; hit = q; }
  }
  return hit || lead;
};
echizen.botBrain = function (rt, inp, helpers) {
  const F = rt.flags;
  if (F.echAdv) {
    const p = rt.player, u = p.u;
    inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.k.delete('KeyE');
    inp.leftPressed = false; inp.chargeHold = false; inp.quickCmd = null;
    inp.guardHold = false; inp.runHeld = false;
    if (!u.alive || rt.over || F.ending) return;
    // 12/24 07:20 UTC クラウド 越前の持ち主（act bot --mobile POSLOG 0712 の 645〜705秒：終の逆寄せの一波目が本人の十六m まで寄ったのに、
    //   府中の追い（fuchu.js）が退く残り一人の所を行き先（echExitAt）に書いたままで、下の逆寄せの口（!F.echExitAt）が外れ、
    //   本人は波に背を向けて南へ八十五m 歩き一波目の討0＝05:55 の残り［未］「逆寄せで bot が退いたまま波と斬り合わない」の根）：
    //   逆寄せの間は行き先が残っていても、画面のピンと同じ新手（jikanPin）へ先に寄る（遊び手の頭だけ・戦の中身は同じ・?k1224ebj=0 で前）
    if (!EC_BJ_OFF && F.echExitAt && !EC_BW_OFF && jikanOn(rt)) {
      const e = ecWaveFoe(rt, u, jikanPin(rt)?.unit);
      if (e && e.alive) {
        const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
        inp.runHeld = p.sta > p.maxSta * 0.5 && d > 15;
        if (d < 4) { p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z); helpers.patientStrike(p, inp, e, d); }
        helpers.goTo(p, inp, e.pos.x, e.pos.z, (p.weapon === 'sword' ? 1.9 : 2.8) * .85, true);
        return;
      }
    }
    const foe = F.echExitAt ? null : echTailTarget(rt);
    // 11/10 関所：観音丸の郭の中（-56,-398 あたり）で道の点へ向かったまま堂の脇に引っかかり、殿の前で九十秒・追撃で八十秒止まった。
    //   四秒で二歩も動けなければ、三秒だけ道の点をやめて相手（無ければ行き先の印）へ真っすぐ向かう
    const S = F.echBotStuck ||= { x: u.pos.x, z: u.pos.z, t: rt.t, until: -1 };
    if (Math.hypot(u.pos.x - S.x, u.pos.z - S.z) > 2) { S.x = u.pos.x; S.z = u.pos.z; S.t = rt.t; S.n = 0; }
    else if (rt.t - S.t > 4) { S.until = rt.t + 3; S.x = u.pos.x; S.z = u.pos.z; S.t = rt.t; S.n = (S.n || 0) + 1; }
    // 12/24 15時 UTC クラウド 越前の持ち主（act bot --mobile POSLOG 1552 の 471〜1560秒：殿を崩した後、本人が観音丸の北の塀の内 (-14,-441) で
    //   北口の内の点 (0,-440) へ向いたまま速さ0 で千秒余り立ち、峠道の追いが始まらず刻限で任務失敗）：三秒の真っすぐも効かず三度続けて止まれば、
    //   郭の内へ八m 下がってから口へ斜めに寄り直す（遊び手の頭だけ・戦の中身は同じ・?k1224ebs=0 で前）
    if (!EC_BS_OFF && S.n >= 3 && F.echExitAt && inKannon(u.pos)) {
      S.n = 0; S.detourUntil = rt.t + 3.5;
      S.dx = u.pos.x + (EXIT_KANNON[0] - u.pos.x) * .3; S.dz = u.pos.z - 8;
    }
    if (!EC_BS_OFF && rt.t < (S.detourUntil ?? -1)) {
      inp.runHeld = true;
      helpers.goTo(p, inp, S.dx, S.dz, 1, true);
      return;
    }
    // 11/15 クラウドわ：真敬が前へ出た後、真敬だけを突こうとして手前の殿の槍の列に体を止められ、
    //   届かない真敬へ空突きのまま約百九十秒止まった（描かずの通し 126〜316秒・-40,-403）。真敬が遠い間は、刃の届く殿の兵を先に突き崩す
    const blocker = (to, d) => {
      if (d <= 4) return null;
      let best = 3.2, hit = null;
      for (const q of tailFighters(F)) {
        if (q === to) continue;
        const e = Math.hypot(q.pos.x - u.pos.x, q.pos.z - u.pos.z);
        if (e < best) { best = e; hit = q; }
      }
      return hit;
    };
    const strikeAt = (to) => {
      const d = Math.hypot(to.pos.x - u.pos.x, to.pos.z - u.pos.z), b = blocker(to, d);
      const hit = b || to;
      p.yaw = Math.atan2(hit.pos.x - u.pos.x, hit.pos.z - u.pos.z);
      helpers.patientStrike(p, inp, hit, Math.hypot(hit.pos.x - u.pos.x, hit.pos.z - u.pos.z));
      return !!b;
    };
    if (rt.t < S.until && (foe || F.echExitAt)) {
      const to = foe?.pos || F.echExitAt;
      inp.runHeld = true;
      helpers.goTo(p, inp, to.x, to.z, foe ? (p.weapon === 'sword' ? 1.9 : 2.8) * .85 : 1, true);
      if (foe) strikeAt(foe);
      return;
    }
    if (foe) {
      // 列の兵が刃の内にいれば、道を回らずその場で突き崩す
      const d0 = Math.hypot(foe.pos.x - u.pos.x, foe.pos.z - u.pos.z), b0 = blocker(foe, d0);
      if (b0) { helpers.goTo(p, inp, b0.pos.x, b0.pos.z, (p.weapon === 'sword' ? 1.9 : 2.8) * .85, true); strikeAt(foe); return; }
      if (passBotEnemyRoute(rt, inp, helpers, foe)) return;
      // 木戸内の殿へ寄せて突く
      helpers.goTo(p, inp, foe.pos.x, foe.pos.z, (p.weapon === 'sword' ? 1.9 : 2.8) * .85, true);
      strikeAt(foe);
      return;
    }
    // 12/19 12時 クラウド 越前の持ち主（描かずの足跡 _ech_wave_probe.mjs 604〜722秒：終の逆寄せの間、本人が命百のまま (-18,-403) に百二十秒立ち、
    //   新手の一番近い兵が六〜十三m 先にいても寄らず、波は味方に討たれて本人の討0＝act bot の五波とも討0 の元）：殿も出口も無い間はここで何もせず返していた。
    //   逆寄せの間は、画面のピンと同じ新手の一番近い兵（jikanPin）へ寄り、刃の届く所なら突く（遊び手の頭だけ・戦の中身は同じ・?k1219ebw=0 で前）
    if (!F.echExitAt && !EC_BW_OFF && jikanOn(rt)) {
      const q = jikanPin(rt), e = ecWaveFoe(rt, u, q?.unit);
      if (e && e.alive) {
        const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
        inp.runHeld = p.sta > p.maxSta * 0.5 && d > 15;
        if (d < 4) { p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z); strikeAt(e); }
        helpers.goTo(p, inp, e.pos.x, e.pos.z, (p.weapon === 'sword' ? 1.9 : 2.8) * .85, true);
        return;
      }
    }
    if (p.lock) inp.e.add('KeyQ');
    if (!F.echExitAt) return;
    // 郭の堂と柵、北口の後ろの堀切をよけて、峠道の殿の前へ進む。
    const next = echExitWay(rt, u);
    inp.runHeld = true;
    helpers.goTo(p, inp, next.x, next.z, next.botRadius ?? 1, true);
    return;
  }
  // 本人の一撃が付け入りの条件。下知待ちの共通処理へ渡す前に、
  // 印と同じ打って出た隊へ寄る。味方が討ち切った時は木戸を打つ。
  if (!F.step && !F.echOpeningHit) {
    const p = rt.player, u = p.u;
    inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.k.delete('KeyE');
    inp.leftPressed = false; inp.chargeHold = false; inp.quickCmd = null;
    inp.guardHold = false; inp.runHeld = false;
    if (!u.alive || rt.over || F.ending) return;
    const foe = passNearestFoe(rt);
    if (foe) {
      if (passBotEnemyRoute(rt, inp, helpers, foe)) return;
      const distance = Math.hypot(foe.pos.x - u.pos.x, foe.pos.z - u.pos.z);
      if (p.lock && p.lock !== foe) inp.e.add('KeyQ');
      p.yaw = Math.atan2(foe.pos.x - u.pos.x, foe.pos.z - u.pos.z);
      helpers.goTo(p, inp, foe.pos.x, foe.pos.z, (p.weapon === 'sword' ? 1.9 : 2.8) * .85, true);
      helpers.patientStrike(p, inp, foe, distance);
      return;
    }
    const gate = F.gateKannon?.struct;
    if (gate?.alive) {
      if (p.lock) inp.e.add('KeyQ');
      const at = F.passOpeningGatePoint || (F.passOpeningGatePoint = { x: 0, z: 0 });
      at.x = (gate.seg[0] + gate.seg[2]) / 2 - gate.nx * 1.2;
      at.z = (gate.seg[1] + gate.seg[3]) / 2 - gate.nz * 1.2;
      const next = rt.world.def.runnerWay(rt.army, u, at);
      inp.runHeld = true;
      helpers.goTo(p, inp, next.x, next.z, .25, true);
      if (Math.hypot(u.pos.x - at.x, u.pos.z - at.z) < .6) {
        inp.k.delete('KeyW'); inp.runHeld = false;
        p.yaw = Math.atan2(gate.nx, gate.nz);
        const ram = rt.interacts.find(it => /^(_g)?ram/.test(it.id));
        const pos = ram && (typeof ram.pos === 'function' ? ram.pos() : ram.pos);
        if (pos && Math.hypot(pos.x - u.pos.x, pos.z - u.pos.z) < ram.r) inp.k.add('KeyE');
        else inp.leftPressed = !p.guard && p.time - (p.guardOffT ?? -9) > .45 && p.cd <= 0 && !p.pending;
      }
      return;
    }
  }
  // 札・ピンと同じ未制圧の郭へ向かう。副郭以降も遠い本道を追い越さない。
  const gate = passGate(rt);
  const zone = !gate?.struct.alive ? passZone(rt) : null;
  const followingRoad = F.kannonFell && gate?.struct.alive;
  if (!zone && !followingRoad) return kinome.botBrain(rt, inp, helpers);
  // 道脇から打ちかける兵も、退いた後までは追わない。
  // 共通の頭は十メートル以内の攻撃者へ寄るため、次の木戸へ移る間だけ
  // 構えて受けながら本道の印へ進む。
  const g = gate?.struct, p = rt.player, u = p.u;
  if (followingRoad && Math.hypot(u.pos.x - (g.seg[0] + g.seg[2]) / 2,
      u.pos.z - (g.seg[1] + g.seg[3]) / 2) > 12) {
    inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.k.delete('KeyE');
    inp.leftPressed = false; inp.chargeHold = false; inp.quickCmd = null;
    inp.guardHold = false; inp.runHeld = false;
    if (!u.alive || F.ending) return;
    if (p.lock) inp.e.add('KeyQ');
    if (rt.squad.length && !(rt.botCmdT > rt.t) && rt.squadGroups.some(group => group.order !== 'follow')) {
      inp.quickCmd = 'follow'; rt.botCmdT = rt.t + 2;
    }
    let attacker = null, distance = 4;
    for (const enemy of rt.army.threats || []) {
      const attacks = enemy.atk && enemy.atk.target === u && !enemy.atk.bow ||
        enemy.swing && !enemy.swing.done && enemy.swing.target === u || enemy.charging && enemy.target === u;
      if (!attacks || !enemy.alive || enemy.fleeing || enemy.noTarget || enemy.type === 'gun' || enemy.type === 'bow' ||
          Math.abs(enemy.pos.y - u.pos.y) >= 3) continue;
      const d = Math.hypot(enemy.pos.x - u.pos.x, enemy.pos.z - u.pos.z);
      const over = (enemy.wpnKind || enemy.lookWeapon) === 'spear' && d <= enemy.reach + .3;
      if (d >= distance || rt.army.wallBetween(u.pos, -1, enemy.pos, over)) continue;
      attacker = enemy; distance = d;
    }
    if (attacker) {
      // 次の木戸への移動中は、追手の振りかぶりのたびに立ち止まらない。
      // 守兵と戦う郭内は下の処理に任せ、本道では構えて味方と先へ抜ける。
      inp.guardHold = true;
      helpers.goTo(p, inp, F.roadPoint.x, F.roadPoint.z, 3);
    } else {
      inp.runHeld = true;
      helpers.goTo(p, inp, F.roadPoint.x, F.roadPoint.z, 3);
    }
    return;
  }
  if (zone && !zone.test(rt.player.u.pos.x, rt.player.u.pos.z)) {
    const p = rt.player, next = F.echizenCourtPoint();
    // 11/13 MB係四：口の外で囲まれ、構えたまま一歩も動けず百秒突かれて倒れた（act bot 4回中2回・観音丸の南）。
    //   三秒で一歩も動けず、四歩の内に敵がいれば、口へ向かうのをやめてその敵を斬る
    const ou = p.u, OS = F.echOutStuck ||= { x: ou.pos.x, z: ou.pos.z, t: rt.t };
    if (Math.hypot(ou.pos.x - OS.x, ou.pos.z - OS.z) > 3) { OS.x = ou.pos.x; OS.z = ou.pos.z; OS.t = rt.t; }
    // 11/19 07:40 クラウド echizen 持ち主（act bot 0720：観音丸の口の東 (8,-585) で、塀の向こうの守兵へ空突き（突き7・当たり0）のまま、
    //   背の守兵に三十秒突かれて倒れた）→ 塀を挟まない敵だけを選び、本人へ打ち掛かる者を先に斬る
    const reachable = (q) => !q.isStruct && !q.civ && Math.abs(q.pos.y - ou.pos.y) < 3 && !rt.army.wallBetween(ou.pos, -1, q.pos, false);
    const striker = (rt.army.threats || []).find((q) => q.alive && !q.fleeing && (q.atk?.target === ou && !q.atk.bow || q.swing && !q.swing.done && q.swing.target === ou) && Math.hypot(q.pos.x - ou.pos.x, q.pos.z - ou.pos.z) < 4 && reachable(q));
    const near = (rt.t - OS.t > 2 || ou.hp < ou.maxHp * 0.6) && (striker || rt.army.nearestEnemy(ou, 4, reachable));
    if (near) {
      const d = Math.hypot(near.pos.x - ou.pos.x, near.pos.z - ou.pos.z);
      if (p.lock && p.lock !== near) inp.e.add('KeyQ');
      p.yaw = Math.atan2(near.pos.x - ou.pos.x, near.pos.z - ou.pos.z);
      helpers.goTo(p, inp, near.pos.x, near.pos.z, (p.weapon === 'sword' ? 1.9 : 2.8) * .85, true);
      helpers.patientStrike(p, inp, near, d);
      return;
    }
    if (p.lock) inp.e.add('KeyQ');
    inp.guardHold = !!rt.army.nearestEnemy(p.u, 4);
    inp.runHeld = !inp.guardHold;
    // 既に口へ向かう経路の途中の点。再探索すると、口ではなく道の芯が目的地になる。
    inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.k.delete('KeyE');
    inp.leftPressed = false; inp.chargeHold = false; inp.quickCmd = null;
    if (rt.squad.length && !(rt.botCmdT > rt.t) && rt.squadGroups.some(g => g.order !== 'follow')) {
      inp.quickCmd = 'follow'; rt.botCmdT = rt.t + 2;
    }
    // 11/18 16:40 クラウド echizen 持ち主（echizen-owner-1118k・act bot 1627：観音丸の木戸が破れた後、口の東 (8,-580) で七十秒 速0、
    //   印は三歩内側 (0,-580)・四歩内に敵はおらず郭の守兵四十の矢で命が尽きた）→ 六秒で三歩も動けなければ、三秒だけ郭の真ん中へ真っすぐ向かう
    if (rt.t - OS.t > 6 && !(OS.until > rt.t)) { OS.until = rt.t + 3; OS.t = rt.t; }
    if (OS.until > rt.t && zone.pos) { helpers.goTo(p, inp, zone.pos.x, zone.pos.z, .6, true); return; }
    if (next) helpers.goTo(p, inp, next.x, next.z, .6, true);   // 12/13 F17：印を出さない間（逆寄せの波の間・殿の段の先が無い時）は echizenCourtPoint が null。遊び手（botBrain）だけが null の x を読んで止まっていた
    return;
  }
  if (!zone) return kinome.botBrain(rt, inp, helpers);
  // 共通の反撃は郭外の攻撃者も追う。郭内では案内と同じ守兵だけへ寄せる。
  // 見通せる平場の移動を本道へ投影し直すと、遠い守兵へ寄る途中で郭を出てしまう。
  inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.k.delete('KeyE');
  inp.leftPressed = false; inp.chargeHold = false; inp.quickCmd = null;
  inp.guardHold = false; inp.runHeld = false;
  if (!u.alive || F.ending) return;
  if (rt.squad.length && !(rt.botCmdT > rt.t) && rt.squadGroups.some(group => group.order !== 'follow')) {
    inp.quickCmd = 'follow'; rt.botCmdT = rt.t + 2;
  }
  const enemy = F.echizenCourtTarget();
  if (p.lock && p.lock !== enemy) inp.e.add('KeyQ');
  if (enemy) {
    if (passBotEnemyRoute(rt, inp, helpers, enemy)) return;
    const distance = Math.hypot(enemy.pos.x - u.pos.x, enemy.pos.z - u.pos.z);
    p.yaw = Math.atan2(enemy.pos.x - u.pos.x, enemy.pos.z - u.pos.z);
    helpers.goTo(p, inp, enemy.pos.x, enemy.pos.z, (p.weapon === 'sword' ? 1.9 : 2.8) * .85, true);
    helpers.patientStrike(p, inp, enemy, distance);
  } else {
    const next = F.echizenCourtPoint();
    if (next) helpers.goTo(p, inp, next.x, next.z, 2, true);   // 12/13 F17：同じ（印を出さない間は待つ）
  }
};

const echGoryuCtx = (rt) => ({ gate: () => rt.flags.gateKinome?.struct, kannonIn: { x: KX(-6), z: KZ(-105) }, kannonGate: { x: KX(0), z: KZ(-126) } });
// 戦の途中の保存（battle_checkpoint.js・K211 kaito「途中が全部消えるのは最悪」）：観音丸（1）・木戸内（2）・奥の曲輪（3）を押さえた所と、
//   四城を押さえた後の追い討ち（5）から続ける。郭の持ち主と木戸は保存に入らないので、続けた段より前の郭を味方の物にし、木戸を倒し、中の守兵を下げる
const ECH_ALL = ['kannon', 'kinome_sou', 'kinome_fuku', 'kinome_hon', 'saikoji_mae', 'saikoji_hon', 'hachibuse_mae', 'hachibuse_hon'];
echizen.checkpointStep = function (rt) {
  const F = rt.flags;
  if (F.echAdv) return 5;
  if (!F.step || !F.SZ) return -1;
  let n = 0;
  for (const id of PASS_COURTS.slice(0, 3)) { if (F.SZ.byId[id]?.owner === 'friend') n++; else break; }
  return n || -1;
};
echizen.resumeSteps = [1, 2, 3, 5].map((k) => [k, function (rt) {
  const F = rt.flags;
  if (!F.step) { F.echOpeningHit = true; F.echOpenOk = true; this.assault(rt); }
  const ids = k === 5 ? ECH_ALL : PASS_COURTS.slice(0, k);
  for (const st of [k >= 1 && F.gateKannon?.struct, k >= 2 && F.gateKinome?.struct]) if (st && st.alive) { st._shattered = true; st.alive = false; st.hp = 0; rt.army.structFall(st); }
  for (const id of ids) {
    const z = F.SZ.byId[id];
    if (!z || z.owner === 'friend') continue;
    for (const u of rt.army.units.slice()) if (u.alive && u.team === 1 && !u.isStruct && z.test(u.pos.x, u.pos.z)) rt.army.despawn(u);
    z.owner = z.state = 'friend'; z.fallen = true; z.enemies = 0; z.retakeT = 0;
    try { this.onZoneFall(rt, id); } catch (e) { console.error('郭の作り直し', id, e); }
  }
  if (k === 5) echizenAdvance(rt);
}]);
echizen.resumeAt = function (rt, step) {
  const id = step === 5 ? 'kinome_hon' : PASS_COURTS[step - 1], p = rt.flags.SZ?.byId[id]?.pos;
  return p ? { x: p.x, z: p.z } : null;
};
echizen.onZoneFall = function (rt, id) {
  // 目の前で押さえた郭の次の任務は、使番の到着を待たない。
  // 古い「守れ、あと一秒」と運搬中の札を、その場の下知で取り替える。
  // 遠い別手の知らせや、他の戦の使番は従来のままにする。
  const obj = rt.obj;
  rt.obj = function (key, text, kind, local) {
    // 1/02 12:00 UTC クラウド 越前の一時間の持ち主（1/02 11:15 の act bot 1103 の任務の流れ 247秒：副郭が落ちた時、写しの元の『主郭へ入り…』（包みで『奥の本陣へ入り、残る守兵を討て』）が出て、
    //   同じ秒に精鋭の段の郭の札『奥の曲輪を守れ』へ戻り右上の一行がちらついた）：副郭の落ちでは直ぐ後に精鋭が打って出るので、写しの主の札は出さない
    //   （主の札は郭の札の一か所＝3653 行が、精鋭の間は『迎え撃て／守れ』、押し返した後に『奥の本陣へ』を出す・?k0102efl=0 で前）
    if (key === 'main' && id === 'kinome_fuku' && !/[?&]k0102efl=0\b/.test(globalThis.location?.search || '')) return;
    return obj.call(this, key, text, kind, key === 'main' || local);
  };
  // 1/02 12:20 UTC クラウド 越前の一時間の持ち主（上の ?k0102efl と同じ根）：副郭の落ちで写しの大きな札が『弓衆を崩した。最後の本陣へ／奥の本陣の旗へ進め』と言い、
  //   同じ時に精鋭が打って出て組頭が『副郭で踏みとどまれ』と言う＝進めと留まれが一度に出る。越前は木ノ芽峠の後も四城が続くので『最後の』も違う。
  //   副郭の落ちの大きな札は精鋭の段に合わせる（?k0102efb=0 で前）
  const banner = rt.banner;
  if (id === 'kinome_fuku' && !/[?&]k0102efb=0\b/.test(globalThis.location?.search || ''))
    rt.banner = function (t, s, ...a) {
      if (t === '弓衆を崩した。最後の本陣へ') { t = '奥の曲輪の弓衆を崩した'; s = '主郭から一揆の精鋭が打って出る。副郭で迎え撃て'; }
      return banner.call(this, t, s, ...a);
    };
  try { kinome.onZoneFall.call(this, rt, id); } finally { rt.obj = obj; rt.banner = banner; }
  // 道の印と山道全体の残り距離も、制圧後の最初の更新でそろえる。
  rt.flags.statusAt = 0;
  // 観音丸だけで追撃へ飛ばさず、本道と東西の尾根を既存の隊で攻める。
  // 尾根道で前田・佐々・不破の手が合流し、崩れた先手に代わって木ノ芽峠城の木戸を破る（echizen/goryu.js）
  // 11/18 04:25 クラウド echizen 持ち主（echizen-owner-1118e・act bot 291秒 段 hon：蜂屋頼隆の手 8人が観音丸の北 (9,-585) で attack・行き先無しのまま重なる）：
  //   二陣（滝川・蜂屋）は観音丸へ押し入った後 hold のまま残り、本人が木ノ芽峠へ登っても置き去りだった。観音丸が落ちたら前田・佐々・不破の手と並べて尾根道を上げる
  //   （同じ列の道順・止まりの置き直し・郭への向け直し＝echizen/goryu.js）
  if (id === 'kannon' && rt.flags.kannonFell) {
    const G = rt.flags.echGoryu || EC_GORYU.start(rt, echGoryuCtx(rt));
    if (G && !G.up) for (const g of rt.flags.niJin || []) if (g?.count && !g.routed && !G.groups.includes(g)) G.groups.push(g);
    EC_GORYU.onKannonFell(rt, echGoryuCtx(rt));
  }
  // K365 クラウド（K360⑦の後の act bot：主郭の前で3回中2回倒れた）：奥の曲輪を取った所で息を整え、命を八割五分まで戻してから精鋭の逆襲を受ける（傷の重さは変えない）
  if (id === 'kinome_fuku') { const me = rt.player.u; if (me.alive && me.maxHp) me.hp = Math.max(me.hp, me.maxHp * 0.85); }
  if (id === 'kinome_fuku') EC_SEIEI.start(rt, { look: IKKO_KOSODE });   // 主防御線：主郭から一揆の精鋭が逆襲（echizen/seiei.js）
  if (id === 'kannon' && rt.flags.kannonFell) {
    this.releaseEast(rt);
    this.releaseWest(rt);
  }
};

// K495（11/21 04:30 UTC クラウド kaito2 持ち主）：峠道の殿の門徒（足軽・弓・鉄砲 二十余）は、観音丸が落ちてから本人の二百〜四百五十m 後ろで
//   構えたまま二百秒余り一度も斬り合わず、残る一揆勢の半分を占めた（act bot の位置の記録 84秒 226m・206秒 449m）。
//   観音丸が落ちたら門徒は殿の列を離れて木ノ芽峠城の木戸内の守りに加わり、本人が木戸を抜けた所で斬り合う。
//   真敬と侍四人（殿の旗本）は峠道に残り、終いの段で殿として名乗る（数えの外の旗本）
function echTailReinforce(rt) {
  const F = rt.flags, T = F.echTail;
  // 九十九折りの途中で山肌に押し出され、四人が二百秒同じ所 (71,-340) に止まった（act bot 3回）。十五秒動かなければ近くの織田勢へ斬り掛かる
  const M = F.echTailMon;
  if (M?.count && !M.routed && M.order === 'path') {
    const c = M.center(), S = M._echStuck;
    if (!S || Math.hypot(c.x - S.x, c.z - S.z) > 2) M._echStuck = { x: c.x, z: c.z, t: rt.t };
    else if (rt.t - S.t > 15) { M.order = 'attack'; M.path = null; M.stay = false; M.seekRange = 90; M.aggro = 90; M.formation = 'line'; for (const q of M.units) if (q.alive) { q.target = null; q.aiT = 0; } }
  }
  if (F.echTailSent || !F.kannonFell || F.echAdv || !T?.count) return;
  F.echTailSent = true;
  const sou = F.SZ?.byId?.kinome_sou;
  if (!sou?.pos || sou.owner === 'friend' || T.order !== 'hold') return;
  const move = T.units.filter((q) => q.alive && !q.fleeing && !q.isPlayer && q.type !== 'busho' && q.type !== 'samurai');
  if (move.length < 4) return;
  const c = move.reduce((a, q) => { a.x += q.pos.x / move.length; a.z += q.pos.z / move.length; return a; }, { x: 0, z: 0 });
  const g = rt.army.addGroup({ team: 1, faction: T.faction, name: '木戸内へ退く殿の門徒', anchor: { x: c.x, z: c.z }, facing: T.facing,
    formation: 'column', order: 'hold', aggro: 8, seekRange: 8, fleeDir: { x: 0, z: 1 } });
  for (const q of move) {
    T.units.splice(T.units.indexOf(q), 1);
    q.group = g; q.slot = g.initial++; g.units.push(q); q.target = null; q.aiT = 0;
  }
  T._slotUsed?.clear?.();
  // 木戸内まで九十九折りを登らせると、二十人の列が坂で詰まって二百秒かけても六十m しか進まなかった（act bot 3回）。
  //   その場で斬り掛からせても、織田勢は皆木ノ芽峠城へ登った後で、二十人は峠道で二百秒誰とも当たらなかった（act bot 3回）。
  //   観音丸が落ちた時、本人は二百m 余り先の峠道を登っている（雨と霧で後ろの峠道は見えない）。門徒は木戸内の奥へ先回りしていた事にして、
  //   木戸内の守りの後ろに入れ、本人が木戸を抜けた所で斬り合う
  const sp = Math.max(4, Math.sqrt(move.length) * 1.6);
  move.forEach((q, k) => {
    const a = k * 2.39996, r = sp * Math.sqrt((k + .5) / move.length);
    q.pos.x = sou.pos.x + Math.cos(a) * r; q.pos.z = sou.pos.z + 8 + Math.sin(a) * r;
    if (rt.world?.heightAt) q.pos.y = rt.world.heightAt(q.pos.x, q.pos.z);
    if (q.vel) { q.vel.x = 0; q.vel.z = 0; }
    q.path = null; q.warpedOnce = true;   // 見えない所で一度だけ移した（audit の飛びに数えない）
  });
  g.anchor.x = sou.pos.x; g.anchor.z = sou.pos.z + 8; g.facing = Math.PI;
  g.order = 'attack'; g.formation = 'line'; g.stay = false; g.seekRange = 40; g.aggro = 30; g.echCourt = 'kinome_sou';
  F.echTailMon = g;
}
// 12/04 kaito2 毎時（K495・k495_rear_probe の描かずの act）：観音丸が落ちた後、鉢伏城の詰の郭（-146,87）の阿波賀三郎の手の八人が
//   本人の百五十m より後ろで一度も斬り合わず、敵の後ろ止まりが 120秒 16%・180秒 20%・240秒 23% の半分を占めた。
//   鉢伏城は木ノ芽峠城と尾根続きの出城。観音丸が落ちた時、阿波賀は手の者を本城の木戸内の加勢へ出し、自分は詰の郭に残る事にする
//   （本人は二百m 余り下の峠道＝見えない所で一度だけ移す。阿波賀と侍は残し、commanderTarget の守将はそのまま）
const EHG_ON = !(typeof location !== 'undefined' && /[?&]k1225ehg=0/.test(location.search));
function echHachiRelief(rt) {
  const F = rt.flags;
  if (F.echHachiSent || !F.kannonFell || F.echAdv || F.flankCollapse || rt.over) return;
  // 本物の枠（二百四十五人）が埋まっていて本物にできない時がある（act 描かず 3回に1回、出ないまま本人が近づくと詰の郭に八人が戻った）。三秒ごとに試し直す
  if (rt.t < (F.echHachiTry || 0)) return;
  F.echHachiTry = rt.t + 3;
  if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('k495') === '0') { F.echHachiSent = true; return; }
  // 副郭へ置くと本人が木戸内で斬り合う百二十〜百八十秒に四人が副郭で待つだけだった（act 描かず）。本人が次に斬り合う木戸内の奥（木戸から十六m）へ入れる
  const B = F.d?.hachibuseHon, fuku = F.SZ?.byId?.kinome_sou;   // B は備（butai.js）・fuku は加勢の行き先（木戸内）
  if (!B || !fuku?.pos || fuku.owner === 'friend' || B.real?.routed) return;
  // 本人が遠い間、鉢伏の兵は軽い兵（絵）で本物は数人だけ。加勢に出す分を先に本物にしてから移す（本人は二百m 余り下＝見えない所）
  // 12/25 クラウド 越前の持ち主（重さ・_f19 描かず iPhone 横の真似）：観音丸が落ちたコマに十二人を一度に作り、echizen.update 24ms＋HUD 15ms＝一コマ 53ms（引っかかり）。
  //   一コマ三人までに分け、足りない間は次のコマで続ける（本人は二百m 余り下＝見えない所・移すのが数コマ遅れるだけ）。?k1225ehg=0 で前
  if (EHG_ON) {
    if (F.echHachiGrow == null) F.echHachiGrow = Math.max(0, Math.min(12, B.aliveNominal() - B.realCount()));
    if (F.echHachiGrow > 0) {
      const r0 = B.realCount();
      try { B.growReal(Math.min(3, F.echHachiGrow)); } catch (e) { /* 枠が無ければ今の本物だけ */ }
      const made = B.realCount() - r0;
      F.echHachiGrow = made > 0 ? F.echHachiGrow - made : 0;
      if (F.echHachiGrow > 0) { F.echHachiTry = rt.t; return; }
    }
  } else try { B.growReal(Math.min(12, B.aliveNominal() - B.realCount())); } catch (e) { /* 枠が無ければ今の本物だけ */ }
  const H = B.real;   // H はその本物の組
  if (!H?.units) return;
  // 備の後ろの八人は侍（b_kinome.js mkB の最後の列）。侍を残すと八人が詰の郭に立ったままだった。阿波賀の脇に侍を二人だけ残す
  const pick = (q) => q.alive && !q.gone && !q.fleeing && !q.isPlayer && !q.name && q.type !== 'busho' && q !== B.taishoU;
  const keep = new Set(H.units.filter((q) => pick(q) && q.type === 'samurai').slice(0, 2));
  const move = H.units.filter((q) => pick(q) && !keep.has(q));
  if (move.length < 3) { F.echHachiGrow = null; return; }
  // 阿波賀に付いた布陣図の塊（fujin_place.js の K466：武将の組が八人を切ると塊から十二人まで満たす）も一緒に出す。
  //   残すと、移した後に塊の兵が阿波賀の組へ移り、詰の郭にまた八〜九人が立った（描かずの記録 86→129秒 4→9人）
  const donors = rt.army.groups.filter((g) => g._fjR?._gu === B.taishoU && g !== H && !g.routed && g.units);
  for (const d of donors) for (const q of d.units) if (pick(q) && move.length < 24) { q._echFrom = d; move.push(q); }
  // 12/05 クラウド 越前の持ち主（K495・k495_rear_probe の act 描かず 0307）：鉢伏城の物見櫓（詰の城）の守り二人が 60〜300秒ずっと一度も撃たず、
  //   敵の後ろ止まり 60秒 12%・180秒 13% の一つ。阿波賀が手の者を出す時、櫓の射手も下ろして一緒に木戸内へ出す（櫓の床の留め u.perch を外す・見えない所で一度だけ移す）
  for (const tg of rt.army.groups) {
    if (tg.team !== 1 || tg === H || !/^鉢伏城の物見櫓.*の守り$/.test(tg.name || '') || !tg.units) continue;
    for (const q of tg.units) if (pick(q) && move.length < 26) { q._echFrom = tg; q.perch = null; move.push(q); }
  }
  F.echHachiSent = true;
  const g = rt.army.addGroup({ team: 1, faction: H.faction, name: '鉢伏から木戸内へ加勢の門徒', anchor: { x: fuku.pos.x, z: fuku.pos.z + 16 }, facing: Math.PI,
    formation: 'line', order: 'hold', aggro: 30, seekRange: 30, fleeDir: { x: 0, z: 1 } });
  for (const q of move) {
    const from = q._echFrom || H; q._echFrom = null;
    from.units.splice(from.units.indexOf(q), 1);
    q.group = g; q.slot = g.initial++; g.units.push(q); q.target = null; q.aiT = 0;
  }
  H._slotUsed?.clear?.();
  // 備の名目を残る本物だけにし、鉢伏に控えの本物を継ぎ足して八人がまた詰の郭に立つのを止める（butai.js growReal・update の討たれた数え）。
  //   出た門徒は副郭の組で斬り合い、両軍の数の札には新しい組として数えられる
  B.lost = Math.max(B.lost || 0, B.nominal - H.count); B._prevRealAlive = H.count;
  const sp = Math.max(4, Math.sqrt(move.length) * 1.6);
  move.forEach((q, k) => {
    const a = k * 2.39996, r = sp * Math.sqrt((k + .5) / move.length);
    q.pos.x = fuku.pos.x + Math.cos(a) * r; q.pos.z = fuku.pos.z + 16 + Math.sin(a) * r;
    if (rt.world?.heightAt) q.pos.y = rt.world.heightAt(q.pos.x, q.pos.z);
    if (q.vel) { q.vel.x = 0; q.vel.z = 0; }
    q.path = null; q.warpedOnce = true;   // 見えない所で一度だけ移した（audit の飛びに数えない）
  });
  g.order = 'attack'; g.stay = false; g.seekRange = 40; g.echCourt = 'kinome_sou';
}
echizen.win = function (rt) {
  const F = rt.flags;
  if (F.ending || rt.over || !rt.player.u.alive) return;
  // 本道の主郭（本陣）を押さえて四十秒たっても東西の別手が取れない城は、守兵が府中へ崩れて退き、味方の物になる
  //   （信長公記：峠の一揆勢は府中へ退いた。11/13 クラウドG：別手は二十人ほどで前郭の守兵に倒れ尽き、四城の勝ちが来ず時間切れ）
  if (F.SZ.byId.kinome_hon.owner === 'friend') {
    F.honHeldAt ??= rt.t;
    // 11/18 クラウド（木ノ芽の持ち主・act bot 590秒）：四十秒の待ちの間、本人は主郭で「守れ」の印の前に立つだけで五十秒動かなかった。十二秒に詰める
    // 11/19 02:40 クラウド echizen 持ち主（act bot 0228・0230：主郭で「守れ」の印に着いて六秒なにも起きない★）：十二→五秒・崩れの後の数えも十二→六秒
    if (rt.t - F.honHeldAt > 5) {
      const side = ['saikoji_mae', 'saikoji_hon', 'hachibuse_mae', 'hachibuse_hon'];
      const inSide = (x, z) => side.some((id) => F.SZ.byId[id].test(x, z));
      if (!F.flankCollapse) {
        F.flankCollapse = true; F.flankCollapseT = rt.t;
        if (side.some((id) => F.SZ.byId[id].owner !== 'friend')) rt.say('物見', '西光寺丸も鉢伏も、一揆勢が府中へ崩れ落ちておりまする', 3.5);
        // 城の守りの部隊は名目も尽きたものにする（本人が近づくと軽い隊から本物が出直し、城が敵に戻った）
        for (const bt of rt.butai || []) if (bt.team === 1 && inSide(bt.pos.x, bt.pos.z)) {
          bt.noSwitch = true; bt.lost = bt.nominal;
          try { bt.light?.army?.rout?.({ hideAfter: 8 }); } catch (e) { /* 軽い隊が無ければそのまま */ }
        }
        for (const id of side) if (F.SZ.byId[id].owner !== 'friend') { const z = F.SZ.byId[id]; z.owner = z.state = 'friend'; try { this.onZoneFall?.(rt, id); } catch (e) { /* 札だけ */ } }
      }
      // 崩れた後に城の中へ残る・戻る一揆勢も退かせ、城を敵に戻さない
      for (const g of rt.army.groups) {
        if (g.team !== 1 || g.routed || !g.units?.some((q) => q.alive && !q.fleeing && inSide(q.pos.x, q.pos.z))) continue;
        g.routed = true; g.order = 'flee'; g.morale = 0; g.noRout = false; g.focus = null; g.fleeDir = { x: 0, z: 1 };
        for (const q of g.units) { q.fleeing = true; q.target = null; q.aiT = 0; }
      }
      // 12/26 21:40 UTC クラウド 越前の一時間の持ち主（act bot --mobile 描かず 2117 の★★ 414秒：主郭を押さえた後「木の芽峠城の残る守兵を討て」の印（副郭）に着いて六秒、
      //   残り五人は鉢伏から加勢に来た『鉢伏城の衆徒 一』で四十m 先・二十二m 下の坂に立ち、寄って来ない＝城は崩れたのに加勢の衆徒だけ残る）：
      //   別手の城が崩れた後は、本道の郭へ加勢に出ていた西光寺丸・鉢伏の衆徒も府中へ退く。本人に掛かる者・本人の二十m 内に一人でもいる組は斬り合いのまま残す（?k1226esr=0 で前）
      if (!EC_SR_OFF) { const me = rt.player.u, P = me.pos;
        for (const g of rt.army.groups) {
          if (g.team !== 1 || g.routed || !/^(鉢伏|西光寺丸)/.test(g.name || '')) continue;
          if (g.units.some((q) => q.alive && !q.fleeing && (q.target === me || Math.hypot(q.pos.x - P.x, q.pos.z - P.z) < 20))) continue;
          g.routed = true; g.order = 'flee'; g.morale = 0; g.noRout = false; g.focus = null; g.fleeDir = { x: 0, z: 1 };
          for (const q of g.units) { q.fleeing = true; q.target = null; q.aiT = 0; }
        } }
      for (const id of side) { const z = F.SZ.byId[id]; z.owner = z.state = 'friend'; z.retakeT = 0; z.enemies = 0; }
    }
  }
  const ids = ['kannon', 'kinome_sou', 'kinome_fuku', 'kinome_hon',
    'saikoji_mae', 'saikoji_hon', 'hachibuse_mae', 'hachibuse_hon'];
  // K365 クラウド（11/18 act bot 1260秒の時切れ）：別手の城が崩れて三十秒たっても、府中へ退く一揆勢が郭の内を通る間は「残る守兵」に数えられ、
  //   本人が六百m 先の鉢伏まで追って時切れした。崩れた城（別手の四郭）は、三十秒の後は退く者を数えない
  const sideGone = F.flankCollapse && rt.t - F.flankCollapseT > 6;
  const sideIds = ['saikoji_mae', 'saikoji_hon', 'hachibuse_mae', 'hachibuse_hon'];
  if (ids.some(id => F.SZ.byId[id].owner !== 'friend' || (F.SZ.byId[id].enemies > 0 && !(sideGone && sideIds.includes(id))))) {
    // 本道を先に落としても、別手の城が残っていれば勝ちにしない。
    if (F.SZ.byId.kinome_hon.owner === 'friend') {
      // 本郭の旗だけで判断すると、前郭の残敵を無視して別の城へ案内する。
      const pending = ids.filter(id => F.SZ.byId[id].owner !== 'friend' || (F.SZ.byId[id].enemies > 0 && !(sideGone && sideIds.includes(id))));
      // 12/11 クラウド（kaito_play_1211 の17「任務が自分は何もしていないのに勝手に終わる」）：主郭を押さえた五秒後に東西の別手の城は府中へ崩れる作り（上）なのに、
      //   その五〜十一秒だけ「西光寺丸城・鉢伏城の残る守兵を討て」の札が出て、本人が何もせず（六百m 先）消えていた（描かずの act：335→340秒）。残りが別手の城だけの間は札を出さない。?k1211ec=0 で前
      if (!(typeof location !== 'undefined' && /[?&]k1211ec=0(&|$)/.test(location.search)) && pending.every((id) => sideIds.includes(id))) return;
      const names = pending.map(id => F.SZ.byId[id].name || F.C.kuruwa[id].name);
      // K365 クラウド（描かずの通し）：郭の名を全部つなぐと「西光寺丸城・前郭・西光寺丸城・本郭・鉢伏城・柵口・…」の六十字近い札になり、二行に収まらなかった。城の名だけにする
      const text = `${[...new Set(names.map((n) => String(n).split(/[・（]/)[0]))].join('・')}の残る守兵を討て`;
      F.fourCastleTask = text;
      if (rt.objectives.find(o => o.id === 'main')?.text !== text) {
        rt.obj('main', text, 'main', true);
      }
    }
    return;
  }
  // 四城の制圧だけで終わらず、名指した殿との決着へ進む。
  echizenAdvance(rt);
};
// 11/1 kaito の紙（木ノ芽峠）：砦をいくつも攻める→一揆勢が敗走→府中へ進む。
// 観音丸を押さえた頃、杉津口で堀江景忠が寝返り、下間頼照らが逃げた（信長公記・8月15日）。峠の砦の一揆勢は府中へ崩れる。
// 11/5 fix61：本人は観音丸の北口から峠道を追い、九十九折りの折れ目の手前で踏みとどまる殿を崩す。殿が崩れた時が勝ち（時が過ぎただけでは勝ちにしない）。
// 殿の前の峠道（追う時の行き先）
const TAIL_FRONT = { x: TAIL_AT.x + Math.sin(TAIL_FACING) * 9, z: TAIL_AT.z + Math.cos(TAIL_FACING) * 9 };
// 12/28 16:00 UTC クラウド 越前の一時間の持ち主（act bot --mobile 1546-2 の 480〜812秒：本人が殿の前 (-20〜-116,-381〜-405) で斬り合う間、殿の手前は本人の四十m 内・観音丸の口は百六十m の外で
//   k1228ehw の移す先が一つも無く、峠道へ回した『佐々成政の手』が本人の六百m 北・百九十m 高い所 (9,202) に hold のまま残った）：移す先に峠道の点（ROAD）も足す（?k1228ehs=0 で前の二つだけ）
// 1/01：ehx・ehs を既定で入（移すのは画面の外の兵を画面の外の所へだけ・近づく試しと重さは関所で・?k1228ehx=0／?k1228ehs=0 で前・紙 docs/specs/k1228ehx_0101.md）
const EC_EHS_OFF = typeof location !== 'undefined' && /[?&]k1228ehs=0\b/.test(location.search);
const EC_EHX_OFF = typeof location !== 'undefined' && /[?&]k1228ehx=0\b/.test(location.search);
const ecHwSpots = (u, W) => {
  const a = [TAIL_FRONT, { x: GATE_KANNON.x, z: GATE_KANNON.z + 8 }];
  if (EC_EHS_OFF) return a;
  //   本人より二十五m より高い・低い峠道の点は外す（九十九折りの上へ移すと、本人の脇まで折れを四百m 歩き下る＝1554-2 の『不破光治の手』y+100〜133）
  const r = ROAD.map(([x, z]) => ({ x, z })).filter((p) => !W?.heightAt || Math.abs(W.heightAt(p.x, p.z) - u.pos.y) < 25).sort((p, q) => Math.hypot(p.x - u.pos.x, p.z - u.pos.z) - Math.hypot(q.x - u.pos.x, q.z - u.pos.z));
  return [...a, ...r];
};
// 11/6 fixc2147_echizen：殿は北口のすぐ先で、郭の内から二十八歩内に入る。郭の内にいるうちに⑤へ移ると、
//   印と本人が北の柵越しに殿へ向き、柵に張り付いたまま一分余り出られなかった（遊んだ写真 210 秒）。郭の内にいる間は北口の外を指す
const inKannon = (p) => p.z < EXIT_KANNON[1] + 1 && p.x > -112 && p.x < 12;
// 12/24 02時 UTC クラウド 越前の持ち主（act bot --mobile 0221 の418秒・0234 の363〜380秒★★「峠道の殿へ」の印に着いても六秒なにも起きない）：北口の外の点が郭の境（inKannon）の四m 外しかなく、
//   bot は印の四m 手前（郭の境の内 (1,-437)）で着いた事になり、印も郭の内のまま本人の足元を指して三十秒立った→北口の外の点を峠道の口（TAIL_FRONT の所）まで出す（?k1224ets=0 で前）
const KANNON_OUT = { x: EXIT_KANNON[0], z: EXIT_KANNON[1] + (EC_1224TS_OFF ? 4 : 9) };
// 11/18 09:35 クラウド echizen 持ち主（echizen-owner-1118j・act bot 509秒 hon：前田利家の手が観音丸の北の塀の内 (-26,-439) で、
//   塀の向こう三十一m の峠道の殿へ向いたまま二十秒止まる。この所の重なりは何度も出た）：前田・佐々・不破・柴田らの手が
//   観音丸の北の塀の際（北口から六m より脇）で十二秒動かない時は、北口を通る道を引き直す（置き直しはしない）
function kannonNorthWall(rt) {
  const F = rt.flags;
  if (!F.kannonFell) return;
  // 11/28 11:45 クラウド 越前の持ち主（信長の版 act bot 1119 の403秒 hon：布陣図の塊「不破光治の手 一」（fujin_layout の分け）の足軽二人が
  //   北の塀の内 (-21,-445) で move・行き先 (-28,-172)・間に塀のまま二十秒動かない）：合流の手（goryu）・新手（echUp）だけでなく、同じ名の布陣図の塊も見る
  const hands = new Set([...(F.echGoryu?.groups || []), ...(F.echUp || []),
    ...rt.army.groups.filter((g) => g.team === 0 && !g.isPlayerSquad && /^(前田利家|佐々成政|不破光治|柴田勝家)の手/.test(g.name || ''))]);
  for (const g of hands) {
    if (!g?.count || g.routed || g.order === 'flee') continue;
    const c = g.center();
    if (!inKannon(c) || c.z < EXIT_KANNON[1] - 14) { g._echWall = null; continue; }
    // 11/18 23:45 クラウド echizen 持ち主（台帳 17:50 の残り・act bot 1732：佐々成政の手が北口そのもの (-14,-440) で path のまま止まった）：
    //   北口から六m 内の組は口を通る途中なので十二秒では見ないが、二十秒動かなければ同じく引き直す
    const mouth = Math.abs(c.x - EXIT_KANNON[0]) < 6;
    const S = g._echWall;
    if (!S || Math.hypot(c.x - S.x, c.z - S.z) > 2) { g._echWall = { x: c.x, z: c.z, t: rt.t }; continue; }
    if (rt.t - S.t < (mouth ? 20 : 12)) continue;
    const to = F.echAdv ? TAIL_FRONT : null;
    g.anchor.x = c.x; g.anchor.z = c.z; g.assault = null; g.focus = null; g.dest = null;
    g.order = 'path'; g.formation = 'column'; g.colW = 2; g.pathIdx = 0; g._fitAt = 0; g.stay = false;
    g.path = [[c.x, c.z], [EXIT_KANNON[0], EXIT_KANNON[1] - 5], [KANNON_OUT.x, KANNON_OUT.z], ...(to ? [[to.x, to.z]] : [])];
    g.echCourt = to ? 'echizen_tail' : null;
    g.onArrive = (q) => { q.order = 'attack'; q.seekRange = 60; q.aggro = 60; q.stay = false; };
    for (const u of g.units) if (u.alive && !u.isPlayer) { u.target = null; u.aiT = 0; }
    g._echWall = { x: c.x, z: c.z, t: rt.t + 8 };
  }
}
function echizenAdvance(rt) {
  const F = rt.flags;
  if (F.echAdv || F.ending || rt.over || !rt.player.u.alive) return;
  F.echAdv = true; F.echAdvT = rt.t;
  // 11/19 00:50 クラウド echizen 持ち主：主郭の守りの将（b_kinome.js D.kinomeHon＝西光寺真敬）を主郭で討った後も、峠道の殿にまた「西光寺真敬」が立ち名乗っていた（同じ人が二人）。
  //   主郭で真敬が討たれていれば、殿は真敬の下の坊官が率いる（逃げ延びた真敬なら、そのまま殿に立つ＝史実の通り峠で討たれる）
  { const hs = F.d?.kinomeHon?.taishoU;
    if (hs && !hs.alive) { F.echTailName = '西光寺の坊官'; const L = F.echTail?.units.find((q) => q.type === 'busho'); if (L) L.name = F.echTailName; } }
  for (const id of ['road', 'kannon', 'kinome', 'saikoji', 'hachibuse']) rt.unmark(id);
  // 12/23 12:50 UTC クラウド 越前の持ち主（act bot --mobile 描かず THREE_LOCAL POSLOG 1242：四城を押さえて峠道へ出た 407秒から終わりの 744秒まで、
  //   赤い『木の芽峠城・主郭の衆徒』の印（b_kinome.js の hon。主郭に本人が立たない間は主郭の真ん中を指す）が、峠道の本人の後ろ四百m の主郭 (0,151) を指し続けた）
  //   → 四城を押さえた時に主郭・副郭の赤い印も外す（?k1223ehm=0 で前）
  if (!/[?&]k1223ehm=0\b/.test(globalThis.location?.search || '')) for (const id of ['hon', 'fuku']) rt.unmark(id);
  rt.objDone('main');
  // 12/26 08:30 UTC クラウド 越前の持ち主（act bot --mobile 0818 の任務の流れ：四城を押さえた 348秒から終わりの 795秒まで、右上の一行目に
  //   『奥の本陣を守れ。あと0秒〔済〕』、二行目に『峠道の登り口で、西光寺の坊官の殿を討つ〔済〕』が四百五十秒残り、今の任務が三行目に押し出された）。
  //   副郭の精鋭の札（seiei.js ?k1226eer）と同じく、済の印を六秒見せたら札を黙って外す（?k1226eom=0 で前）
  if (!EC_EOM_OFF) rt.after(6, () => { if (rt.objectives.find((o) => o.id === 'main')?.state === 'done') rt.objRemove('main'); });
  rt.award((t) => { t.special = { label: '木ノ芽峠の四城を押さえた', pts: 24 }; }, '観音丸・木ノ芽峠城・西光寺丸・鉢伏城を押さえた');
  sfx('kane', 0.5);
  rt.banner('木ノ芽峠の四城を押さえた', '');
  // 奥の砦が燃える（字でなく火と煙で、一揆勢が峠の砦を捨てたと見せる）。木ノ芽峠城の奥の郭・西光寺丸・鉢伏の本当の場所（峠道の上には置かない）
  // 木戸からの固定距離では郭の外で燃えてしまう。各郭の内側に置き、
  // 通り道を空けたまま、退く時に捨てた砦の火と分かる位置へそろえる。
  for (const id of ['kinome_fuku', 'saikoji_hon', 'hachibuse_hon']) {
    // 別手が先に退いた城には、既に火と黒煙がある。重ねて増やさない。
    if (F.echBurningCourts?.has(id)) continue;
    const p = F.SZ.byId[id].pos;
    rt.world.addFire(p.x - 6, p.z, { size: 3.2, blackSmoke: true });
    (F.echBurningCourts ||= new Set()).add(id);
  }
  // 11/6 fixc0917_echizen（二2）：峠の一揆勢が退いたのは府中の龍門寺が焼かれた夜（信長公記）。観音丸を落とす頃に日が暮れ、知らせも夜の出来事の順にする
  rt.world.setTime?.('night');
  for (const id of ['kinome_sou', 'kannon']) {
    const p = F.SZ.byId[id].pos;
    rt.world.addFire(p.x - 6, p.z, { size: 3, blackSmoke: true });
  }
  if (!F.echSideReported) rt.say('使番', '杉津口は破れ、堀江景忠が寝返った！　府中の龍門寺にも火が掛かった！', 4.5);
  rt.after(5, () => rt.say('組頭', `背を突かれた一揆勢が、砦に火を掛けて府中へ退くぞ。峠道の${F.echTailName || '西光寺真敬'}の殿を討て！`, 4));
  // 峠道の殿は踏みとどまり、ほかの一揆勢は皆、府中の方（北・本道の座標が増える向き）へ逃げる
  const tail = F.echTail;
  if (tail?.count) { tail.seekRange = 10; tail.aggro = 10; }
  if (!EC_ETR_OFF) ecTailRejoin(rt, tail);
  // 01/02 08:20 UTC クラウド 越前の一時間の持ち主（k0102etr の【次】②：?k0102etr=1 の 0542 で殿 20 人が味方の手の一斉の懸かりで十三秒に 20→1・本人の討は一〜三）：
  //   殿の組も逆寄せの波と同じ共通の defMultNpc（本人でない者の刃に三倍固く）に。本人への強さ・兵の数・描き方は同じ（?k0102etn=0 で前・紙 docs/specs/k0102etr_echizen.md）
  if (!EC_ETN_OFF && tail?.count) tail.defMultNpc = Math.max(tail.defMultNpc || 0, 3);
  // 01/02 11:35 UTC 同じ持ち主（main の act bot 三本で殿の段 30・22・0 秒。0 秒の回は本人が着く 353.7 秒より前の 353.4 秒に殿の将が討たれ、名乗りも一騎打ちも無く段が済んだ）：
  //   殿の将は波の侍大将（5323 行）と同じ takeNonPlayer 0.2（本人でない者の刃を二割に・army_combat.js damage の一か所で矢弾も同じ）。本人の刃は同じ（?k0102etl=0 で前）
  if (!EC_ETL_OFF && tail?.count) { const L = tail.units.find((q) => q.type === 'busho'); if (L && L.takeNonPlayer == null) L.takeNonPlayer = 0.2; }
  for (const g of rt.army.groups) {
    if (g.team !== 1 || g.routed || g === tail) continue;
    g.routed = true; g.order = 'flee'; g.morale = 0; g.focus = null; g.noRout = false;
    g.fleeDir = { x: 0, z: 1 };
    for (const q of g.units) { q.fleeing = true; q.target = null; q.aiT = 0; }
  }
  for (const a of rt.world.armies || []) if (a.team === 1) a.noWake = true;
  F.echizenIkkiCrowd?.retreat?.(60, 24); F.echizenIkkiHost?.retreat?.(80, 26);
  // 柴田勝家と、後に府中を預かる前田利家・佐々成政・不破光治が本道を上がってくる（頭上に名）
  const up = (name, x, list, delay = 0) => {
    // 11/4：観音丸の木戸の外から郭を抜けて北口へ（前は縮める前の座標で、一揆の本陣の前に湧いていた）
    const g = allyGroup(rt, { faction: 'oda', name, fixed: true, fullStrength: true, noGuard: true, anchor: { x: GATE_KANNON.x + x, z: GATE_KANNON.z - 14 }, facing: 0, width: 4, aggro: 4, formation: 'column', ...(globalThis.__apx?.ecShibataQ0 ? {} : { queue: 'rest' }) }, list);
    g.order = 'path'; g.formation = 'column'; g.colW = 2; g.pathIdx = 0; g.dest = null;
    // 北口から峠道の折れ目を歩き、殿の手前から懸かる。尾根を真っすぐ抜けない
    g.path = [[GATE_KANNON.x + x, GATE_KANNON.z + 8], [EXIT_KANNON[0], EXIT_KANNON[1]], [TAIL_FRONT.x + x, TAIL_FRONT.z]];   // 11/18 クラウドグ三（act bot 530秒：佐々・前田の手が北口の脇 (-14,-440) の柵に二十秒余り詰まる）：北口の点は手ごとに横へずらさず口の真ん中を通す
    g.onArrive = (q) => { q.order = 'attack'; q.seekRange = 60; q.aggro = 60; q.stay = false; };
    // 11/18 クラウドグ三（act bot 266秒：不破の手8人が北口 (-20,-440) で前田・佐々の手と重なる）：手ごとに出を遅らせ、口を一つずつ通す
    if (delay) { g.order = 'hold'; rt.after(delay, () => { if (!rt.over && g.order === 'hold') g.order = 'path'; }); }
    return g;
  };
  F.echUp = [
    up('柴田勝家の手', 3, [{ type: 'busho', n: 1, o: { name: '柴田勝家', invuln: true, horse: true } }, { type: 'samurai', n: 6 }]),
    // 11/6 fix4_echizen（一2）：名のある将は徒で足軽三人に混ぜず、馬上で侍の旗本に囲む
    // 前田・佐々・不破は尾根道で先に合流している（echizen/goryu.js）。その手を峠道の殿へ回す
    ...(F.echGoryu ? F.echGoryu.groups.filter((g) => g.count && !g.routed && g.order !== 'flee').map((g) => {
      // 主郭から北口へ直進すると、郭の塀と九十九折りの山肌に詰まる。
      // 今いる郭から口と折れ角を逆順にたどり、殿の手前へ合流する。
      EC_GORYU.toCourt(rt, g, { id: 'echizen_tail', pos: TAIL_FRONT });
      g.stay = false;
      g.onArrive = (q) => { q.order = 'attack'; q.seekRange = 60; q.aggro = 60; q.stay = false; };
      return g;
    }) : [
      up('前田利家の手', -3, [{ type: 'busho', n: 1, o: { name: '前田利家', invuln: true, horse: true, weapon: 'spear' } }, { type: 'samurai', n: 4 }]),
      up('佐々成政の手', -8, [{ type: 'busho', n: 1, o: { name: '佐々成政', invuln: true, horse: true } }, { type: 'samurai', n: 4 }]),
      up('不破光治の手', 8, [{ type: 'busho', n: 1, o: { name: '不破光治', invuln: true, horse: true } }, { type: 'samurai', n: 4 }], 9),
    ]),
  ];
  // 峠口の先手も北口から峠道を追う（本人一人で殿に当たらない）
  for (const b of F.attackers || []) {
    const g = b?.real;
    if (!g?.count || g.routed) continue;
    b._route = null; b.assault = null;
    EC_GORYU.toCourt(rt, g, { id: 'echizen_tail', pos: TAIL_FRONT });
    g.stay = false;
    g.onArrive = (q) => { q.order = 'attack'; q.seekRange = 60; q.aggro = 60; q.stay = false; };
  }
  rt.obj('fuchu', `峠道の登り口へ進み、${F.echTailName || '西光寺真敬'}の殿を討つ`, 'main', true);
  // 目標の金の▼（goals5.js）も同じ所。北口→峠道の登り口→殿の前と道の点を順に指し、殿に当たったら殿の兵を指す
  // 四城攻略後は本道の奥にいる。観音丸へ戻さず、通れる本道で殿へ向かう。
  F.echWay = [TAIL_FRONT];
  F.echWayI = 0; F.echExitAt = F.echWay[0];
  EC_KURUWA.chaseCut(rt, { front: TAIL_FRONT });   // 殿の手前まで場面替え（echizen/kuruwa.js）
}
// 殿の兵で、まだ戦える者
const tailFighters = (F) => (F.echTail?.units || []).filter(passFighter);
// 殿に当たった後、殿のうち本人にいちばん近い者（印・bot が同じ相手を指す）
// 12/24 15時 UTC クラウド 越前の持ち主（act bot --mobile 1534 の373秒★★「峠道の殿へ」の印に着いても六秒なにも起きない・POSLOG 1540 の 373〜392秒：
//   殿を崩した後の峠道の追い（fuchu.js）で行き先が崩れた一揆勢の一番近い兵の所なのに、印と bot は峠道の道筋（九十九折り）の点 (0,-428)・(0,-408)・西の (-143,-369) を経て跳ねた）：
//   兵を指す行き先で、本人から八十m 内・間に塀が無ければ道筋を経ずその兵を直に指す（?k1224eew=0 で前）
const EC_EW_OFF = typeof location !== 'undefined' && /[?&]k1224eew=0\b/.test(location.search);
function echExitWay(rt, u) {
  const F = rt.flags, w = F.echExitAt;
  if (!EC_EW_OFF && F.echExitFoe && w && Math.hypot(w.x - u.pos.x, w.z - u.pos.z) < 80 && !rt.army.wallBetween(u.pos, -1, w, false)) return w;
  return rt.world.def.moveWay(rt.army, u, w);
}
function echTailTarget(rt) {
  const F = rt.flags;
  if (F.echTailBroke && F.echFuchu?.s === 1) {
    // 峠道で最後に踏みとどまる一揆勢（echizen/fuchu.js）
    const me = rt.player.u.pos;
    let best = Infinity, chosen = null;
    for (const q of F.echFuchu.g.units) {
      if (!passFighter(q)) continue;
      const d = (q.pos.x - me.x) ** 2 + (q.pos.z - me.z) ** 2 +
        (rt.army.wallBetween(me, -1, q.pos, false) ? 1e6 : 0);
      if (d < best) { best = d; chosen = q; }
    }
    return chosen;
  }
  if (!F.echGateReached || F.echTailBroke) return null;
  if (rt.t < F.echTailAt && passFighter(F.echTailU)) return F.echTailU;
  F.echTailAt = rt.t + .25;
  const me = rt.player.u.pos;
  let best = Infinity, chosen = null;
  for (const q of tailFighters(F)) {
    const d = (q.pos.x - me.x) ** 2 + (q.pos.z - me.z) ** 2 + (rt.army.wallBetween(me, -1, q.pos, false) ? 1e6 : 0);
    if (d < best) { best = d; chosen = q; }
  }
  return (F.echTailU = chosen);
}
function echizenAdvanceTick(rt, watchOnly) {
  const F = rt.flags, u = rt.player.u;
  // 11/18 17:30 クラウド echizen 持ち主（act bot 1707：主郭の段 391〜411秒、味方の新手 十二人が (22,71) で hold のまま二十五m 内の一揆勢を前に二十秒立つ＝殿の段の前なので下の見回りが効かない）：
  //   新手の見回りだけは観音丸が落ちた後の全ての段で回す
  if (!(F.echAdv || F.kannonFell) || F.ending || rt.over || !u.alive) return;
  // 12/26 15:40 UTC クラウド kinome 持ち主（act bot --mobile 1517 の任務の流れ：四城を押さえた 395秒から 563秒より後まで、右上の一行目に
  //   『奥の本陣を守れ。あと0秒〔済〕』が残った＝08:30 の直し（?k1226eom）は rt.after の六秒に頼り、本人が討たない間に筋書きの時計を預かる関（k1489_gate）に
  //   その時計ごと持って行かれると外れない）→ 時計に頼らず、毎コマ「済んで六秒たった主の札・殿の札」を黙って外す（?k1226eot=0 で前）
  if (watchOnly) F._ecAdvJN = (F._ecAdvJN || 0) + 1;
  if (!watchOnly && !EC_EOM_OFF && !EC_EOT_OFF) for (const [id, t0] of [['main', F.echAdvT], ['tail', F._ecTailDoneT]]) if (t0 != null && rt.t - t0 >= 6 && rt.objectives.find((o) => o.id === id)?.state === 'done') rt.objRemove(id);
  // 11/18 05:35 クラウド echizen 持ち主（echizen-owner-1118f・act bot 496〜536秒：味方の新手 十二人が峠道 (-20,111) で hold のまま、二十五m 内の一揆勢を前に六十秒立つ）：
  //   殿の段（phase end）は共通の新手の放ち（depth_reserve）が止まり、先に並べた味方の新手が持ち場に立ったままになる。二秒ごとに見て、二十五m 内に逃げていない敵がいれば打って掛かる
  if (rt.t >= (F._ecRsvAt || 0)) {
    F._ecRsvAt = rt.t + 2;
    for (const g of rt.army.groups) {
      if (g.team !== u.team || g.routed || !g.count || g.order !== 'hold' || !(g.isReserve || g._rsv || g.name === '味方の新手')) continue;
      // 11/18 16:30 クラウド echizen 持ち主（echizen-owner-1118k・act bot 1623 の位置の記録：殿の段の五十秒、味方の新手十二人が峠道の西 (-30,-415) で
      //   hold のまま立ち、三十m 先の殿の一揆勢と一度も当たらなかった）→ 殿に当たった後は四十m で見る
      const R = F.echGateReached && !F.echTailBroke ? 40 : 25;
      const c = g.center(); let foe = false;
      rt.army.forNear?.(c.x, c.z, R, (o) => { if (!foe && o.alive && o.team !== u.team && !o.fleeing && !o.civ && !o.isStruct && Math.hypot(o.pos.x - c.x, o.pos.z - c.z) < R) foe = true; });
      // 11/19 04:50 クラウド echizen 持ち主（act bot 0411 391秒・0433 356秒：味方の新手 十二人が hold のまま二十五m 内の敵を前に二十秒）：
      //   掛からせても、待つ備の並べ直し（depth_reserve.js place → hold）が毎コマ持ち場へ戻していた。掛かる時は待つ備の列（F._dr.A）から外す
      if (foe) { g.stay = false; g.fire = true; g.aggro = 25; g.seekRange = 30; g.order = 'attack'; g.dest = null; g.isReserve = false; const A = F._dr?.A, k = A ? A.indexOf(g) : -1; if (k >= 0) A.splice(k, 1); g._ecHoldSt = null; continue; }
      // 12/05 16:50 クラウド 越前の一時間の持ち主（act bot 1627 361秒 hon★★：味方の新手 十一人が主郭の口の外 (-13,124) で hold・持ち場まで二十八m のまま一点に重なって止まる＝
      //   郭の内の持ち場へ塀越しに真っ直ぐ寄ろうとして口の脇の塀に詰まる）：hold の新手が持ち場から十五m より遠いまま十秒動かなければ、待つ備の列から外し、その場を持ち場に横へ開いて構える
      const an = g.anchor, S = g._ecHoldSt;
      if (!an || Math.hypot(c.x - an.x, c.z - an.z) < 15 || !S || Math.hypot(c.x - S.x, c.z - S.z) > 3) { g._ecHoldSt = { x: c.x, z: c.z, t: rt.t }; continue; }
      if (rt.t - S.t < 10) continue;
      g._ecHoldSt = null; g.isReserve = false; g.dest = null; g.path = null; g.formation = 'line'; an.x = c.x; an.z = c.z;
      { const A = F._dr?.A, k = A ? A.indexOf(g) : -1; if (k >= 0) A.splice(k, 1); }
      for (const q of g.units) if (q.alive) { q.target = null; q.aiT = Math.random(); }
    }
    // 12/27 07:25 UTC クラウド 越前の一時間の持ち主（act bot --mobile 0714 の 608〜774秒：終の逆寄せの間、『佐々成政の手』一人が hold・持ち場へ歩けず (-29,-418)、
    //   『味方の新手』一人が hold・持ち場で待つ (3,-434)、『蜂屋頼隆の手』一人が attack・敵が遠く歩けず (-12,-436) で、近くの波の敵を前に二十秒×五回。上の見張りは名・号令ごとに分かれていて、
    //   取り残された一人ずつの手はどれにも掛からなかった）：逆寄せの間は、名を問わず味方の hold と attack の組が十秒動かず誰も斬り合っていなければ、
    //   同じ高さ（四m 内）で塀を挟まない四十m 内の一番近い敵へ掛からせる（兵は足さず減らさず・描き方と出し入れは触らない・?k1227egw=0 で前）
    if (!EC_GW_OFF && jikanOn(rt) && rt.t >= (F._ecGwAt || 0)) {
      F._ecGwAt = rt.t + 1;   // 一秒ごとに見る（毎コマ組を回さない）
      for (const g of rt.army.groups) {
        if (g.team !== u.team || g.routed || !g.count || g.noAI || g.stay && g.fixed || !(g.order === 'hold' || g.order === 'attack')) { g._ecGwSt = null; continue; }
        const c = g.center(), P = g._ecGwSt, u0 = g.units.find((q) => q.alive && !q.dying && !q.isPlayer);
        if (!u0 || !P || Math.hypot(c.x - P.x, c.z - P.z) > 3 || g.units.some((q) => q.alive && (q.atk || q.target?.alive && q.target.pos && Math.hypot(q.target.pos.x - q.pos.x, q.target.pos.z - q.pos.z) < 6))) { g._ecGwSt = { x: c.x, z: c.z, t: rt.t }; continue; }
        if (rt.t - P.t < 10) continue;
        g._ecGwSt = { x: c.x, z: c.z, t: rt.t };
        const e = rt.army.nearestEnemy?.(u0, 40, (o) => !o.fleeing && !o.noTarget && !o.civ && !o.isStruct && !o.group?.noAI && Math.abs(o.pos.y - u0.pos.y) < 4 && !rt.army.wallBetween(u0.pos, -1, o.pos, false));
        if (!e) continue;
        g.order = 'attack'; g.focus = e; g.dest = null; g.path = null; g.stay = false; g.isReserve = false;
        g.seekRange = Math.max(g.seekRange || 0, 40); g.aggro = Math.max(g.aggro || 0, 40);
        { const A = F._dr?.A, k = A ? A.indexOf(g) : -1; if (k >= 0) A.splice(k, 1); }
        for (const q of g.units) if (q.alive && !q.isPlayer) { q.target = null; q.aiT = Math.random(); }
      }
    }
    // 11/18 19:40 クラウド echizen 持ち主（act bot 1929 の 371秒 hon：味方の新手十二人が観音丸の北口の内 (-18,-442) で attack・行き先無しのまま重なって止まる。
    //   本人は四百五十m 先の主郭）：殿の段の前は、四十m 内に敵がおらず本人から百五十m より遠い味方の新手が十秒動かなければ、今の郭へ道で上げる（goryu.js toCourt）
    // 12/05 06:30 クラウド 越前の一時間の持ち主（act bot 0610-2 567秒：殿の段（echAdv）で味方の新手八人が峠道 (13,-137) で attack・行き先百二m のまま重なって止まる★★。
    //   本人は二百m 余り先）：殿の段でも見張り、郭へ上げる代わりに、その場で横に開いて構える（hold。二十五〜四十m に敵が来れば上の見回りで打って掛かる）
    {
      const courts = ['kinome_sou', 'kinome_fuku', 'kinome_hon'].map((id) => F.SZ?.byId?.[id]).filter((q) => q?.pos);
      const zc = courts.find((q) => q.owner !== 'friend') || courts[courts.length - 1];
      for (const g of rt.army.groups) {
        // 12/05 07:20 クラウド 越前の一時間の持ち主（act bot 0713：起きた布陣の表の塊『明智光秀の仕寄り 二 二』四人が本道 (10,-273) で attack のまま百秒止まる・本人は百五十m より先の奥の曲輪）：
        //   表の塊（fujin_wake の _fjWoke）も同じ見張りに入れ、十秒動かなければ今の郭へ道で上げる（殿の段はその場で構える）
        // 12/05 17:45 クラウド 越前の一時間の持ち主（act bot 1720 の 391秒★★『不破光治の手』五人が殿の前 (6,-432) で attack・行き先7m のまま一点に重なる／1730 の 376秒 同じ手七人が (3,-409) で path のまま二十秒）：
        //   殿の段は、峠道へ回した将の手（F.echUp）も attack と path の両方を同じ見張りに入れ、本人から三十m より遠く十秒動かなければその場で横に開いて構える
        // 12/26 20:20 UTC クラウド 越前の一時間の持ち主（act bot --mobile 1959 の 714〜754秒：終の逆寄せの間、峠道へ回した『前田利家の手』一〜二人が殿の前 (12,-390) で
        //   attack のまま六十秒、本人と波は五十m 西＝「敵が遠く歩けず」）：逆寄せの間、峠道へ回した将の手が本人から二十五〜百五十m で十秒動かず二十五m 内に敵がいなければ、
        //   本人の脇へ道で寄せる（兵は足さず減らさず・描き方は触らない・?k1226eju=0 で前）
        // 12/27 04:30 UTC クラウド 越前の一時間の持ち主（act bot --mobile 0423 の 407〜643秒：峠道へ回した『前田利家の手』一人が path を歩き終えたまま (5〜-20,-401) に立ち、
        //   「着いて待つ」「行き先無し」で二十秒×八回＝止まり十一回のうち八回。上の attack の見張りにも下の郭へ上げる見張り〔四十m 内に敵がいると数え直し〕にも掛からなかった）：
        //   逆寄せの間、path のまま十秒動かず誰も斬り合っていない（兵の的が六m より遠いのは斬り合いに数えない＝0426 の『佐々成政の手』）峠道の手は、六十m 内の一番近い敵へ掛からせる（兵は足さず減らさず・同じ ?k1227efo=0 で前）
        if (!EC_FO_OFF && jikanOn(rt) && F.echUp?.includes(g) && g.team === u.team && !g.routed && g.count && g.order === 'path') {
          const c = g.center(), P = g._ecFoSt, u0 = g.units.find((q) => q.alive && !q.dying);
          if (!u0 || !P || Math.hypot(c.x - P.x, c.z - P.z) > 3 || g.units.some((q) => q.alive && (q.atk || q.target?.alive && q.target.pos && Math.hypot(q.target.pos.x - q.pos.x, q.target.pos.z - q.pos.z) < 6))) g._ecFoSt = { x: c.x, z: c.z, t: rt.t };
          else if (rt.t - P.t >= 10) {
            g._ecFoSt = { x: c.x, z: c.z, t: rt.t };
            const e = rt.army.nearestEnemy?.(u0, 60, (o) => !o.fleeing && !o.noTarget && !o.civ && !o.isStruct);
            if (e) { g.order = 'attack'; g.path = null; g.focus = e; g.seekRange = Math.max(g.seekRange || 0, 60); g.aggro = Math.max(g.aggro || 0, 60); g.stay = false; continue; }
          }
        }
        // 12/28 15:55 UTC クラウド 越前の一時間の持ち主（act bot --mobile 描かず POSLOG_X 1540（750秒 達成 問題0）：峠道の手（F.echUp）の外の『前田利家の手』が
        //   郭へ上げる見張りで副郭 (38,-82) に hold にされたまま、終の段（518秒〜）の間ずっと本人の三百四十m 北・百六十〜百八十m 高い所に残る＝14:10 の k1228ehw は F.echUp だけを見ていた）：
        //   終の段は、郭へ上げられた（echCourt の付いた）味方の手も同じ移しに入れる＝二百m より遠く十秒動かず兵の皆が画面の枠の外なら、殿の手前か観音丸の口（本人から四十〜百六十m・枠の外）へ移し、
        //   六十m 内の敵へ掛からせる（映っている兵は動かさない・兵は足さず減らさず・湧かせない・?k1228ehx=0 で前）
        if (!EC_EHX_OFF && rt.phase === 'end' && g.echCourt && !F.echUp?.includes(g) && !g.isPlayerSquad && g.team === u.team && !g.routed && g.count && (g.order === 'attack' || g.order === 'hold')) {
          const c = g.center(), dP = Math.hypot(c.x - u.pos.x, c.z - u.pos.z), H = g._ecHxSt;
          if (dP <= 200 || !H || Math.hypot(c.x - H.x, c.z - H.z) > 3) g._ecHxSt = { x: c.x, z: c.z, t: rt.t };
          else if (rt.t - H.t >= 10) {
            g._ecHxSt = null;
            const al = g.units.filter((q) => q.alive && !q.dying && !q.fleeing && !q.woundOut && !q.rearWound);
            const to = al.length && !al.some((q) => inFrameSpot(rt, q.pos.x, q.pos.z, 3)) && ecHwSpots(u, rt.world)
              .find((p) => { const d = Math.hypot(p.x - u.pos.x, p.z - u.pos.z); return d >= 40 && d <= 160 && !inFrameSpot(rt, p.x, p.z, 8); });
            if (to) {
              const W = rt.world;
              al.forEach((q, i) => {
                const a = i * 2.39996, r = 2.2 * Math.sqrt(i + .5);
                q.pos.x = to.x + Math.cos(a) * r; q.pos.z = to.z + Math.sin(a) * r; if (W?.heightAt) q.pos.y = W.heightAt(q.pos.x, q.pos.z);
                if (q.vel) { q.vel.x = 0; q.vel.z = 0; } q.target = null; q.atk = null; q.moveTo = null; q.aiT = Math.random(); q.warpedOnce = true;
              });
              if (g.anchor) { g.anchor.x = to.x; g.anchor.z = to.z; } g._fitAt = 0; g.echCourt = null; g.path = null; g.dest = null; g.fixed = false;
              g.order = 'attack'; g.stay = false; g.seekRange = Math.max(g.seekRange || 0, 60); g.aggro = Math.max(g.aggro || 0, 60);
              const dd = Math.hypot(to.x - u.pos.x, to.z - u.pos.z) || 1;
              try { EC_GORYU.toCourt(rt, g, { id: `echizen_wave_${Math.round(rt.t)}`, pos: { x: u.pos.x + (to.x - u.pos.x) / dd * 6, z: u.pos.z + (to.z - u.pos.z) / dd * 6 } }); } catch (e) { /* 道が引けなければ attack のまま */ }
              g.onArrive = (q) => { q.order = 'attack'; q.seekRange = 60; q.aggro = 60; q.stay = false; };
              F._ecHxN = (F._ecHxN || 0) + 1;
              continue;
            }
          }
        }
        if (!/[?&]k1226eju=0\b/.test(globalThis.location?.search || '') && jikanOn(rt) && F.echUp?.includes(g) && g.team === u.team && !g.routed && g.count && (g.order === 'attack' || !EC_EHO_OFF && g.order === 'hold')) {
          const c = g.center(), dP = Math.hypot(c.x - u.pos.x, c.z - u.pos.z), u0 = g.units.find((q) => q.alive && !q.dying);
          const J = g._ecJuSt;
          // 12/27 02:40 UTC クラウド 越前の一時間の持ち主（act bot --mobile 0217 の 608〜754秒：終の逆寄せの間、峠道へ回した『佐々成政の手』一人・『不破光治の手』二人が
          //   (-36,-408) で attack・着いて待つのまま、六十m 内の波の敵を前に二十秒×十六回＝「敵を前に20秒止まった」21回。本人の二十五m 内か二十五m 内に敵がいて上の寄せから外れ、
          //   三十八m より遠い敵には隊の的が無く十四m しか見ない（army_think engage））：十秒動かず誰も斬り合っていない組は、六十m 内の一番近い敵を隊の的にする（兵は足さず減らさず・?k1227efo=0 で前）
          if (!EC_FO_OFF && g.order === 'attack' && u0 && J && Math.hypot(c.x - J.x, c.z - J.z) <= 3 && rt.t - J.t >= 10 && !(g.focus?.alive) && !g.units.some((q) => q.alive && (q.atk || q.target?.alive && q.target.pos && Math.hypot(q.target.pos.x - q.pos.x, q.target.pos.z - q.pos.z) < 6))) {
            const e = rt.army.nearestEnemy?.(u0, 60, (o) => !o.fleeing && !o.noTarget && !o.civ && !o.isStruct);
            if (e) { g.focus = e; g.seekRange = Math.max(g.seekRange || 0, 60); g.aggro = Math.max(g.aggro || 0, 60); g.stay = false; g._ecJuSt = { x: c.x, z: c.z, t: rt.t }; continue; }
          }
          // 12/27 14:55 UTC クラウド 越前の一時間の持ち主（K1227EJR・10:08 の枝 claude/echizen-1227-1000 と同じ直しを今の main に）：二十五m 内の「敵がいる」を同じ高さ（四m 内）・塀を挟まない敵だけに数える
          //   （塀の向こう・尾根の上の敵で数え直しになり、峠道の手が本人の脇へ寄らず立っていた・兵の数・強さ・湧き・出し入れ・描く物は同じ・?k1227ejr=0 で前）
          // 12/28 14:00 UTC クラウド 越前の一時間の持ち主（K1227EAF の【次】・act bot --mobile 描かず THREE_LOCAL POSLOG_X 1354（756秒 達成 問題0）の 511〜790秒：
          //   峠道へ回した『佐々成政の手』四〜五人が尾根道の途中 (-8,-37)＝本人の三百五十〜四百八十m 北・百七十〜百八十m 高い所で path が詰まって hold に替えられ（上の郭へ上げる見張り）、
          //   この寄せの届く遠さ二百m の外なので逆寄せの間ずっと残っていた＝11:50 の行の『高い所の手 hi が減らない』の根）：二百m より遠い手が十秒動かず、
          //   兵の皆が画面の枠の外（霧の先も外・spawn_sight の inFrameSpot）なら、殿の手前（TAIL_FRONT）か観音丸の口の、本人から四十〜百六十m で枠の外の所へ移し、そこから本人の脇へ道で寄せる
          //   （映っている兵は動かさない・兵は足さず減らさず・湧かせない・?k1228ehw=0 で前）
          if (!/[?&]k1228ehw=0\b/.test(globalThis.location?.search || '') && dP > (EC_EHO_OFF ? 150 : 200) && u0) {
            const H = g._ecHwSt;
            if (!H || Math.hypot(c.x - H.x, c.z - H.z) > 3) g._ecHwSt = { x: c.x, z: c.z, t: rt.t };
          }
          if (!/[?&]k1228ehw=0\b/.test(globalThis.location?.search || '') && dP > (EC_EHO_OFF ? 150 : 200) && u0 && g._ecHwSt && rt.t - g._ecHwSt.t >= 10) {
            g._ecHwSt = null;
            const al = g.units.filter((q) => q.alive && !q.dying && !q.fleeing && !q.woundOut && !q.rearWound);
            const to = al.length && !al.some((q) => inFrameSpot(rt, q.pos.x, q.pos.z, 3)) && ecHwSpots(u, rt.world)
              .find((p) => { const d = Math.hypot(p.x - u.pos.x, p.z - u.pos.z); return d >= 40 && d <= 160 && !inFrameSpot(rt, p.x, p.z, 8); });
            if (to) {
              const W = rt.world;
              al.forEach((q, i) => {
                const a = i * 2.39996, r = 2.2 * Math.sqrt(i + .5);
                q.pos.x = to.x + Math.cos(a) * r; q.pos.z = to.z + Math.sin(a) * r; if (W?.heightAt) q.pos.y = W.heightAt(q.pos.x, q.pos.z);
                if (q.vel) { q.vel.x = 0; q.vel.z = 0; } q.target = null; q.atk = null; q.moveTo = null; q.aiT = Math.random(); q.warpedOnce = true;
              });
              if (g.anchor) { g.anchor.x = to.x; g.anchor.z = to.z; } g._fitAt = 0; g.echCourt = null; g.path = null; g.dest = null;
              F._ecHwN = (F._ecHwN || 0) + 1;
              g._ecJuSt = { x: to.x, z: to.z, t: rt.t - 10 };
              continue;
            }
          }
          if (dP < 25 || dP > (EC_EHO_OFF ? 150 : 200) || !u0 || rt.army.nearestEnemy?.(u0, 25, EC_EJR_OFF ? undefined : (o) => Math.abs(o.pos.y - u0.pos.y) < 4 && !rt.army.wallBetween(u0.pos, -1, o.pos, false)) || !J || Math.hypot(c.x - J.x, c.z - J.z) > 3) { g._ecJuSt = { x: c.x, z: c.z, t: rt.t }; continue; }
          if (rt.t - J.t < 10) continue;
          g._ecJuSt = null;
          const ox = (c.x - u.pos.x) / (dP || 1) * 6, oz = (c.z - u.pos.z) / (dP || 1) * 6;
          EC_GORYU.toCourt(rt, g, { id: `echizen_wave_${Math.round(rt.t)}`, pos: { x: u.pos.x + ox, z: u.pos.z + oz } });
          g.stay = false;
          g.onArrive = (q) => { q.order = 'attack'; q.seekRange = 60; q.aggro = 60; q.stay = false; };
          continue;
        }
        const upG = !!F.echAdv && !!F.echUp?.includes(g);
        if (!zc || g.team !== u.team || g.routed || !g.count || !(g.order === 'attack' || upG && g.order === 'path') || !(g.isReserve || g._rsv || g.name === '味方の新手' || g._fjWoke || upG)) { g._ecRsvSt = null; continue; }
        const c = g.center();
        // 12/05 08:20 クラウド 越前の一時間の持ち主（印を付けた act bot 0809：前田利家の手 一 が本道 (-2,-245) で考えを止めた小勢の五十m 前に attack のまま立つ間、本人は六十五m 後ろ。
        //   台帳 07:55 の『明智光秀の仕寄り 二 二』東 (63,-95) も本人（主郭）から百四十m）：本人から百五十m 内は見張りの外だったので、表の塊だけは六十m 内を外す
        if (Math.hypot(c.x - u.pos.x, c.z - u.pos.z) < (upG ? 30 : g._fjWoke ? 60 : 150) || !F.echAdv && zc.pos.z - c.z < 60) { g._ecRsvSt = null; continue; }
        let foe = false;
        // 12/05 07:45 クラウド 越前の一時間の持ち主（印を付けた act bot：起きた表の塊が、筋書きで待つ敵＝殿の段の前の『峠道の殿の一揆勢』（-3,-411）・考えを止めた『本道の一揆の小勢』（0,-252）の五〜七m 前で百秒立つ）：
        //   筋書きで待つ敵は斬り合える敵に数えず、十秒動かなければ今の郭へ上げる
        // 12/05 09:45 クラウド 越前の一時間の持ち主（act bot 0934 の止まりの記録 251〜291秒：『明智光秀の仕寄り 二 二』六人・『織田の後備え 一 二』三人が東 (63〜66,-91) で attack のまま四十秒立つ＝
        //   07:55 の残りと同じ所）：塀の向こう・四m より高低のある敵（尾根の上・郭の塀の内）は斬り合えないので、止まりの見張りの「敵がいる」に数えない
        const gy = g.units.find((q) => q.alive)?.pos.y ?? 0;
        rt.army.forNear?.(c.x, c.z, 40, (o) => { if (!foe && o.alive && o.team !== u.team && !o.fleeing && !o.civ && !o.isStruct && !(o.group === F.echTail && !F.echAdv) && !o.group?.noAI && Math.hypot(o.pos.x - c.x, o.pos.z - c.z) < 40 &&
          Math.abs(o.pos.y - gy) < 4 && !rt.army.wallBetween(c, -1, o.pos, false)) foe = true; });
        const S = g._ecRsvSt;
        if (foe || !S || Math.hypot(c.x - S.x, c.z - S.z) > 3) { g._ecRsvSt = { x: c.x, z: c.z, t: rt.t }; continue; }
        if (rt.t - S.t < 10) continue;
        g._ecRsvSt = null; g.stay = false; g.fixed = false;
        if (F.echAdv) { g.order = 'hold'; g.dest = null; g.focus = null; g.path = null; g.formation = 'line'; g.anchor.x = c.x; g.anchor.z = c.z; for (const q of g.units) if (q.alive) { q.target = null; q.aiT = Math.random(); } continue; }
        // 12/05 18:20 クラウド 越前の一時間の持ち主（印を付けた act bot 1811 の 226〜266秒：『不破光治の手 一』『羽柴秀吉の手 二』『明智光秀の仕寄り』『柴田勝家の手 一』が
        //   郭へ上げられた後も（echCourt＝主郭）峠道の殿の十〜二十m 北 (5〜9,-391〜-395) で attack のまま立つ。本人は五百m 先の主郭。殿は筋書きで待つので味方からは倒れず、
        //   道を塞ぐ殿の旗本の前で郭への道が毎回切れていた）：殿の三十五m 内で止まった手は、本人から百二十m より遠ければ、一つ手前の郭（押さえた郭）の口へ移してから
        //   今の郭へ道で上げる（霧と雨で見えない所の移し。兵は足さず減らさず。?ectail=old で前）
        const T = F.echTail;
        if (T?.anchor && !T.routed && Math.hypot(c.x - T.anchor.x, c.z - T.anchor.z) < 35 && !(typeof location !== 'undefined' && /[?&]ectail=old\b/.test(location.search))) {
          const k = courts.indexOf(zc), back = k > 0 ? courts[k - 1] : null;
          const to = back ? { x: back.pos.x, z: back.pos.z } : { x: KX(0), z: KZ(-44) };
          if (Math.hypot(to.x - u.pos.x, to.z - u.pos.z) > 120) {
            const W = rt.world, al = g.units.filter((q) => q.alive && !q.fleeing && !q.woundOut && !q.rearWound);
            al.forEach((q, i) => {
              const a = i * 2.39996, r = 2.2 * Math.sqrt(i + .5);
              q.pos.x = to.x + Math.cos(a) * r; q.pos.z = to.z + Math.sin(a) * r; if (W?.heightAt) q.pos.y = W.heightAt(q.pos.x, q.pos.z);
              if (q.vel) { q.vel.x = 0; q.vel.z = 0; } q.target = null; q.atk = null; q.path = null; q.aiT = Math.random(); q.warpedOnce = true;
            });
            g.anchor.x = to.x; g.anchor.z = to.z; g._fitAt = 0; g.echCourt = null;
          }
        }
        try { EC_GORYU.toCourt(rt, g, zc); } catch (e) { /* 道が引けなければ今のまま */ }
      }
    }
  }
  if (!F.echAdv || watchOnly) return;
  if (!F.echGateReached) {
    // 峠道の点に着いたら次の点へ（印を尾根の斜面へ向けない）
    const w = F.echWay?.[F.echWayI];
    if (w && F.echWayI < F.echWay.length - 1 && Math.hypot(u.pos.x - w.x, u.pos.z - w.z) < 12) F.echExitAt = F.echWay[++F.echWayI];
    // 本人と味方の追手が、殿の前へ着いたかを調べる。
    const near = (q, r) => Math.hypot(q.x - TAIL_AT.x, q.z - TAIL_AT.z) < r;
    // 味方の追手にも応戦する。本人の到着と下知の達成は別に判定する。
    const tail = F.echTail;
    if (tail?.count && !tail.routed && tail.order === 'hold' &&
        (near(u.pos, 28) && !rt.army.wallBetween(u.pos, -1, TAIL_AT, false) ||
         rt.army.units.some(q => q.team === u.team && EC_FUCHU.pursuer(q) && near(q.pos, 28) &&
           !rt.army.wallBetween(q.pos, -1, TAIL_AT, false)))) {
      tail.seekRange = 40; tail.aggro = 40; tail.stay = false; tail.order = 'attack';
    }
    if (near(u.pos, 28) && !inKannon(u.pos) &&
        !rt.army.wallBetween(u.pos, -1, TAIL_AT, false)) {
      F.echGateReached = true;
      F.echGateReachedT = rt.t;
      // 12/26 00:40 UTC クラウド 越前の持ち主（K1497）：『登り口へ進み』は着いただけで、すぐ同じ名の『登り口で、殿を討つ』へ替わる。歩いただけの段に〔済〕を出さず札を替える（?k1226efr=0 で前）
      if (/[?&]k1226efr=0\b/.test(globalThis.location?.search || '')) rt.objDone('fuchu'); else rt.objRemove('fuchu');
      rt.obj('tail', `峠道の登り口で、${rt.flags.echTailName || '西光寺真敬'}の殿を討つ`, 'main', true);
      if (F.echTail) { F.echTail.seekRange = 40; F.echTail.aggro = 40; F.echTail.stay = false; F.echTail.order = 'attack'; }   // 殿は坂の上から槍を揃えて突き下ろし、追手を止めにかかる
      // 峠口の先手と柴田らの手も殿へ懸かる（本人一人に戦わせない）
      for (const g of [...(F.attackers || []).map(b => b?.real), ...(F.echUp || [])]) {
        if (!g?.count || g.routed) continue;
        // 遅れた隊の道順を本人の到着で打ち切らない。郭の口と折れ角を通ってから懸かる。
        if (g.order === 'path' && g.path?.[g.pathIdx]) continue;
        g.order = 'attack'; g.seekRange = 60; g.aggro = 60; g.stay = false;
      }
      sfx('sig_kakari', .8);
      rt.say('組頭', '石田の西光寺が殿に踏みとどまっておる。槍をそろえ、突き崩せ！', 3.5);
      F.echExitAt = inKannon(u.pos) ? KANNON_OUT : null;
    }
    return;
  }
  if (F.echFuchu) { EC_FUCHU.tick(rt); return; }   // 殿の後の追撃と余韻（echizen/fuchu.js）
  if (F.echExitAt && !inKannon(u.pos)) F.echExitAt = null;
  // 11/14 クラウドせ：殿に当たった後、殿の兵を追って観音丸の郭の内へ戻ると、北の柵越しに殿（真敬）を指したまま
  //   柵に張り付き、act の bot が刻限まで（1080秒）出られなかった（跡 -32,-440）。郭の内にいて相手が郭の外なら、北口の外を指す
  else if (!F.echTailBroke && inKannon(u.pos)) {
    const foe = F.echExitAt ? null : echTailTarget(rt);
    if (!foe || !inKannon(foe.pos)) F.echExitAt = KANNON_OUT;
  }
  if (!F.echTailBroke) {
    // 六割を討てば殿は崩れて府中へ退く（残りが散って斜面へ離れ、討ち切るまで終わらない事があった）
    // 11/6 fix4_echizen：数えるのは槍の前の列（侍・足軽）だけ。坂の上の弓・鉄砲と馬上の将は後ろに残るので、数に入れると終わらなかった。
    //   西光寺真敬を討てば、その場で殿は崩れる
    const front = q => q.type === 'samurai' || q.type === 'ashigaru';
    const all = (F.echTail?.units || []).filter(front).length, left = tailFighters(F).filter(front).length;
    const lord = F.echTail?.units.find(q => q.type === 'busho');
    // 将の準備が欠けた時も、討ち取っていない相手を勝ちに数えない。
    if (!lord) return;
    // 11/6 fixc0917_echizen（kaito「西光寺真敬の姿も名も出ない・▼の敵が立ったまま勝ち」）：槍の列が六割討たれたら、西光寺真敬が馬で本人へ懸かり一騎打ち。
    //   名札は十八歩内で出る。真敬を討った時だけ殿が崩れて勝ち（列が崩れただけでは勝ちにしない）
    // 敗走や狙い除外は討死ではない。命の残る真敬を討ち取りに数えない。
    // 名乗りから時間が過ぎても、真敬が生きていれば「殿を討つ」は終えない。
    if (lord.alive) {
      // K365 クラウド（11/18・act bot 1260秒の時切れ）：真敬は峠道の持ち場に踏みとどまるが、斜面の高さの違いで本人の槍が届かず、
      //   本人が真敬の前で百秒以上突き続けて崩せなかった。名乗りから九十秒たてば、真敬が本人の前へ詰め寄る（持ち場を本人の所へ移す）
      // 11/19 02:25 クラウド echizen 持ち主（act bot 0214：名乗りの後 本人は息切れで退き、真敬が詰め寄る三十秒の前に四十五秒の時計で殿が崩れ、名のある将 本人0）→ 詰め寄りを十五秒に
      if (F.echLordCame && rt.t - (F.echLordCameT ?? rt.t) > 15 && F.echTail?.anchor) {
        const me = rt.player.u.pos;
        F.echTail.anchor.x = me.x; F.echTail.anchor.z = me.z; F.echTail.seekRange = 30; F.echTail.aggro = 30;
      }
      // 11/19 01:20 クラウド echizen 持ち主（act bot 0112 位置の記録 367〜434秒：名乗った真敬は本人の前で踏みとどまるだけで、四十五秒の時計で殿ごと崩れ、
      //   本人の名のある将0・殿の段の討ち取り2）→ 名乗った後、本人が十五m 内・同じ高さなら一騎打ち（army_duel.js）を結ぶ。命は二百まで。本人の命が三割半を割れば解く
      { const pu = rt.player.u, A = rt.army;
        if (F.echLordCame && A.duelStart && !A.duel && !F.echTailDuel && pu.alive && pu.hp > (pu.maxHp || 100) * 0.45 &&
            Math.hypot(lord.pos.x - pu.pos.x, lord.pos.z - pu.pos.z) < 15 && Math.abs(lord.pos.y - pu.pos.y) < 3) {
          F.echTailDuel = rt.t; lord.maxHp = Math.min(lord.maxHp || 200, 200); lord.hp = Math.min(lord.hp, lord.maxHp);
          A.duelStart(lord, true);
        } else if (A.duel?.foe === lord && pu.alive && pu.hp < (pu.maxHp || 100) * 0.35 && A.duelEnd) { A.duelEnd(false, ''); lord.target = null; lord.atk = null; }
      }
      // 11/10 関所：槍の列が坂の上の弓・鉄砲に守られて六割まで減らず、殿の前で六分余り止まった（act の bot 1080秒の時切れ）。
      //   当たって六十秒たてば、列の減りを待たずに真敬が前へ出る。狭い峠道なので馬を降りて槍で立ちはだかる
      if ((all && left <= all * 0.4 || rt.t - (F.echGateReachedT ?? rt.t) >= 60 || rt.t - (F.echAdvT ?? rt.t) >= 10) && !F.echLordCame) {   // 11/18 クラウド02：殿の段に入って45秒でも出る（列も木戸も条件を満たさず真敬が一度も出ず刻限切れ）
        if (lord.mounted && rt.army.setMounted) { try { rt.army.setMounted(lord, false); } catch (e) { /* 馬が無くても進む */ } }
        F.echLordCame = true; F.echLordCameT = rt.t;
        // 殿の組ごと本人へ向けると、北口の柵を挟んで向き合ったまま動けなかった。真敬は峠道で踏みとどまり、印と本人が真敬を指す
        F.echTail.noRout = true; F.echTailU = lord; F.echTailAt = rt.t + 1e6;
        // 11/14 クラウドせ：攻めの下知のままだと真敬が追手を追って峠道の西の急な斜面（-35,-400）へずれ、
        //   高さの違いで槍がほとんど届かず六分も命が減らなかった（act の通し 504〜864秒・命 405→330）。峠道の持ち場に踏みとどまらせる
        F.echTail.order = 'hold'; F.echTail.stay = true; F.echTail.seekRange = 12; F.echTail.aggro = 12;
        if (F.echTail.anchor) { F.echTail.anchor.x = TAIL_AT.x; F.echTail.anchor.z = TAIL_AT.z; }
        // 命の上限は準備時にそろえる。名乗りで残りの命を切り落とさない。
        if (F.echTailName) rt.say(F.echTailName, '真敬様の仇じゃ！　仏の敵、ここは一歩も通さぬ！', 4); else rt.say('西光寺真敬', '石田の西光寺真敬なり！　仏の敵、ここは一歩も通さぬ！', 4);
      }
      // 11/18 K358 クラウド kaito2（act bot 1080秒の刻限切れ三度：峠道 z−400 で真敬の前で突き続けて終わらない）：名乗って150秒たっても討てなければ、
      //   殿は崩れて真敬は府中へ退く（「峠道の殿を破った」の札・勝ちの道は同じ）
      //   同じ act bot：本人が真敬の四十m 内で命四割半より上なら、一騎打ちを結べるよう八十秒まで崩さない
      const pu2 = rt.player.u, nearLord = lord.alive && pu2.alive && pu2.hp > (pu2.maxHp || 100) * 0.45 && Math.hypot(lord.pos.x - pu2.pos.x, lord.pos.z - pu2.pos.z) < 40;
      if (!F.echTailDuel && nearLord && rt.t - F.echLordCameT < 80) return;
      // 01/02 03:35 UTC クラウド 越前の一時間の持ち主（act bot --mobile 描かず 0324 の POSLOG_X：名乗った坊官を本人が四十m 内で七十秒斬り、命 456→8 まで削ったのに、
      //   八十秒の時計で殿ごと崩れて坊官は命 8 のまま府中へ逃げた＝「殿を討つ」の札の相手を討てずに段が替わる）：本人が四十m 内で坊官の命を三割半より下まで削っていれば、
      //   百二十秒までは崩さず討ち取らせる（兵は足さず減らさず・描く物は同じ・?k0102ecl=0 で前）
      if (!EC_ECL_OFF && !F.echTailDuel && nearLord && lord.hp < (Math.max(lord.maxHp || 0, 200)) * 0.35 && rt.t - F.echLordCameT < 120) return;
      if (!(F.echLordCame && rt.t - F.echLordCameT > 45) || rt.army.duel?.foe === lord && rt.t - F.echLordCameT < 75) return;   // 11/19：一騎打ちの最中は七十五秒まで崩さない   // 11/17 20:50 長さ合わせ：主郭の逃げ道100秒・名乗り25秒・崩れ70秒→11/18 名乗り10秒・崩れ45秒（main 653秒）（act bot 639〜843秒）
    } else {
      if (!(lord.hp <= 0)) return;
      F.echLordDown = true;
    }   // 勝ちの札を「西光寺真敬、討ち取ったり」にする（echizenWin）
    F.echTailBroke = true;
  }
  const g = F.echTail;
  if (g && !g.routed) {
    g.routed = true; g.order = 'flee'; g.morale = 0; g.noRout = false; g.focus = null; g.fleeDir = { x: 0, z: 1 };
    for (const q of g.units) { q.fleeing = true; q.target = null; q.aiT = 0; }
  }
  rt.objDone('tail'); F._ecTailDoneT = rt.t;
  if (!EC_EOM_OFF) rt.after(6, () => { if (rt.objectives.find((o) => o.id === 'tail')?.state === 'done') rt.objRemove('tail'); });
  // すぐ結果へ行かず、峠道を追って最後に踏みとどまる一揆勢を崩し、余韻の後で勝ち（echizen/fuchu.js）
  rt.banner(F.echLordDown ? `${F.echTailName || '西光寺真敬'}、討ち取ったり` : '峠道の殿を破った', '一揆勢は府中へ退く');
  // 11/10 クラウド：九十九折りの上（峠道の分かれ道）に置くと、殿を崩した後に折れ道を六百歩登り直し、刻限の間際（1058秒）だった。
  //   殿と同じ真っすぐな登りの先（折れ目の手前）で踏みとどまらせる
  EC_FUCHU.start(rt, { at: { x: EXIT_KANNON[0] + (TAIL_FROM[0] - EXIT_KANNON[0]) * .9, z: EXIT_KANNON[1] + (TAIL_FROM[1] - EXIT_KANNON[1]) * .9 }, back: { x: EXIT_KANNON[0] + (TAIL_FROM[0] - EXIT_KANNON[0]) * .78, z: EXIT_KANNON[1] + (TAIL_FROM[1] - EXIT_KANNON[1]) * .78 }, look: IKKO_KOSODE, win: echizenWin, done: (r) => (r.def?.fuchuDone ? r.def.fuchuDone(r) : EC_FUCHU.yoin(r)) });
}
const EC_EOM_OFF = /[?&]k1226eom=0\b/.test(globalThis.location?.search || '');
const EC_ECL_OFF = /[?&]k0102ecl=0\b/.test(globalThis.location?.search || '');
// 01/02 05:45 UTC クラウド 越前の一時間の持ち主（act bot --mobile 描かず THREE_LOCAL speed4 0525 の POSLOG_X：「峠道の登り口で、西光寺の坊官の殿を討つ」の段に入った時、
//   殿の組は将と侍の四〜五人だけ（門徒二十三人は観音丸が落ちた時に echTailReinforce で木戸内へ移り、そこで討たれている）。本人は着いて二十二秒で殿を討ち終え、
//   殿の段の討ち取りは一〜二人＝峠を塞ぐ殿が四人では殿に見えず、骨も折れない（K1497・物差し③）。
//   根＝門徒を木戸内へ回した後、殿を厚くし直す所が無い。直し＝四城を押さえて一揆勢が皆府中へ退く時（この下の崩しの前）に、退く一揆勢のうち
//   本人から百二十m より遠く画面の枠に映らない名の無い徒の兵を十六人まで殿の組に入れ、殿の持ち場（本人の五百m 余り先・枠の外）の後ろの列へ一度だけ移す
//   （退く門徒が殿に加わった事にする。兵は足さず減らさず・湧かせない・映っている兵は動かさない・名のある将と旗と騎馬は外す・一度きり・?k0102etr=1 で入）
// 兵を移す直しなので、近づく試し（描く）と重さの帳の前後を通すまで既定は切。?k0102etr=1 で入（12/28 16:45 の決まり）
const EC_ETN_OFF = /[?&]k0102etn=0\b/.test(globalThis.location?.search || '');
const EC_ETL_OFF = /[?&]k0102etl=0\b/.test(globalThis.location?.search || '');
const EC_ETR_OFF = !/[?&]k0102etr=1\b/.test(globalThis.location?.search || '');
function ecTailRejoin(rt, T) {
  const F = rt.flags, P = rt.player?.u?.pos;
  if (F._ecTrN != null || !T?.count || T.routed || !P || !rt.army?.units) return;
  F._ecTrN = 0;
  if (inFrameSpot(rt, TAIL_AT.x, TAIL_AT.z, 16) || Math.hypot(TAIL_AT.x - P.x, TAIL_AT.z - P.z) < 150) return;
  const ok = (q) => q.alive && !q.gone && !q.isPlayer && q.team === T.team && q.group && q.group !== T && q.group.team === T.team && !q.group.isReserve
    && (q.type === 'ashigaru' || q.type === 'samurai') && !q.name && !q.mounted && !q.isStruct && !q.civ && !q.isStandard && !q.stdHeld && !q.invuln && !q.keep && !q.mustLive
    && !q.atk && Math.hypot(q.pos.x - P.x, q.pos.z - P.z) >= 120 && !inFrameSpot(rt, q.pos.x, q.pos.z, 3);
  const pick = [];
  for (const q of rt.army.units) { if (pick.length >= 16) break; if (ok(q)) pick.push(q); }
  if (pick.length < 6) return;
  const fx = Math.sin(TAIL_FACING), fz = Math.cos(TAIL_FACING), W = rt.world;
  pick.forEach((q, k) => {
    const og = q.group, i = og.units.indexOf(q);
    if (i >= 0) og.units.splice(i, 1);
    og._slotUsed?.clear?.();
    q.group = T; q.slot = T.initial++; T.units.push(q);
    const row = 1 + Math.floor(k / 6), col = (k % 6) - 2.5;   // 侍の列の後ろへ六人ずつ
    q.pos.x = TAIL_AT.x - fx * row * 1.8 + fz * col * 1.5; q.pos.z = TAIL_AT.z - fz * row * 1.8 - fx * col * 1.5;
    if (W?.heightAt) q.pos.y = W.heightAt(q.pos.x, q.pos.z);
    if (q.vel) { q.vel.x = 0; q.vel.z = 0; }
    q.fleeing = false; q.target = null; q.aiT = 0; q.path = null; q.warpedOnce = true;   // 見えない所で一度だけ移した（audit の飛びに数えない）
  });
  T._slotUsed?.clear?.();
  F._ecTrN = pick.length;
}
const EC_EOT_OFF = /[?&]k1226eot=0\b/.test(globalThis.location?.search || '');
function echizenWin(rt) {
  const F = rt.flags;
  if (F.ending || rt.over || !rt.player.u.alive) return;
  F.ending = true;
  rt.setPhase('end'); rt.objProgress('main', '');
  for (const id of ['road', 'kannon', 'kinome', 'saikoji', 'hachibuse']) rt.unmark(id);
  rt.objDone('main');
  rt.tracker.main = true;
  rt.award((t) => { t.main = true; t.special = { label: '峠口を破った', pts: 20 }; }, '任務達成・木ノ芽峠の四城と峠道の殿を破り、府中へ道を開いた');
  sfx('kane', 0.5);
  rt.after(15, () => { if (!rt.over) rt.banner('木ノ芽峠を越えた', '一揆勢は府中へ敗走'); });
  rt.after(17.5, () => { if (!rt.over || SHIME) rt.say('柴田勝家', '峠は開いた。夜が明けたら府中へ下るぞ', 4); });
  rt.after(22.5, () => {
    if (rt.tracker.main) { rt.say('史実', '府中へ逃げた一揆勢は、その夜に羽柴・明智の手に討たれた（二千余）。', 4); rt.after(4.2, () => rt.say('史実', '府中は前田・佐々・不破が預かる。越前では多くの命が失われた', 4)); }   // K365（中学生 bot：一つの字幕が七十三字で長すぎた）
  });
  for (const b of F.attackers || []) if (b?.real && !b.real.routed && b.order) { b._route = null; b.assault = null; b.order({ id: 'hold' }); }
  rt.player.u.invuln = true;
  rt.finish({ scriptedEnd: true }, EC_FUCHU.LEN);
}
// 武将の名簿（bushou_roster.js）から、この戦に出てまだ場にいない武将を足す（11/01 bushou_17_32）。海側の明智・羽柴は出さない。杉浦玄任を足すと bot が負けたので出さない。
// 11/4 jin_echizen：名簿から足すと徒で旗本も無く本人の脇に立っていた（AV7）。峠口の将は setup で馬上・旗本付きで置く（滝川・蜂屋は二陣、柴田は観音丸の後に上がる）。
echizen.bushou = [];
// 峠口の大将は丹羽長秀（後ろの本陣で座る）。信長は敦賀、下間頼照は杉津口にいて峠にはいない（docs/battle_refs/echizen.md）
echizen.taisho = { a: { name: '丹羽長秀' }, b: null };
// 命懸けの戦場（lethal.js・docs/lethal_howto.md。11/9 係A：観音丸の前で bot が倒れる事があるので soft）
echizen.lethal = echizen.lethal ?? { soft: true };
// 11/18 04:40 クラウド echizen 持ち主（echizen-owner-1118e・厚みの物差し K281）：観音丸が落ちた後も、城兵の新手二十二〜二十六人が観音丸の北 (0,-600) に
//   残り、本人が木ノ芽峠へ登った後（90〜260秒）は四百m 後ろで何もせず立っていた（本人から30〜60m の敵は90秒5人・200秒26人）。
//   観音丸から木ノ芽峠の木戸内へ逃げ込んだ一揆勢として、本人から二百m より遠い（見えない）時に一度だけ木戸内の郭の奥へ置き直し、守兵と並べる。
//   木戸内の郭の中なので、門が開いて九十秒の崩れ（上の souOpenT）と戻り込みの崩れが同じく効く
function echizenFledIn(rt) {
  const F = rt.flags, me = rt.player?.u?.pos, sz = F.SZ?.byId?.kinome_sou, W = rt.world;
  // 観音丸が落ちた時に本人がまだ近いと置き直せないので、木戸内が落ちるまで二秒ごとに見る（組ごとに一度きり）
  if (!F.kannonFell || F.souFell || F.echAdv || !me || !sz?.pos || !sz.test || sz.owner === 'friend' || rt.t < (F.ecFledT ?? 0)) return;
  F.ecFledT = rt.t + 2;
  let i = F.ecFledN || 0;
  for (const g of rt.army.groups) {
    if (g.team !== 1 || g.routed || g._ecFled || !(g.isReserve || g._rsv || g.name === '新手') || !g.units.some((u) => u.alive && !u.gone && !u.fleeing)) continue;
    const c = g.center();
    if (Math.hypot(c.x - me.x, c.z - me.z) < 200 || Math.hypot(c.x - sz.pos.x, c.z - sz.pos.z) < 60) continue;
    // 11/18 08:25 クラウド echizen 持ち主（K281・thickness 200秒：木戸の前の本人から逃げ込んだ一揆勢が55〜60m＝30〜60m の敵8）：
    //   郭の奥の真ん中でなく、木戸から四十m ほど内（郭の真ん中から木戸へ三分の一寄せた所）に二の備えとして並べる。木戸の口は塞がない
    // 11/18 22:45 クラウド echizen 持ち主：木戸の struct には pos が無く（seg だけ）、木戸へ寄せる置き場が効かず郭の真ん中に並んでいた。seg の真ん中を使う
    const gs = F.gateKinome?.struct?.seg, gp = gs && { x: (gs[0] + gs[2]) / 2, z: (gs[1] + gs[3]) / 2 }, cx = gp ? sz.pos.x + (gp.x - sz.pos.x) * 0.33 : sz.pos.x, cz = gp ? sz.pos.z + (gp.z - sz.pos.z) * 0.33 : sz.pos.z;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.fleeing || u.woundOut) continue;
      let x = sz.pos.x, z = sz.pos.z;
      for (let k = 0; k < 6; k++) { const px = cx + ((i * 7) % 21) - 10, pz = cz + 6 - ((i * 3 + k * 5) % 14); if (sz.test(px, pz) && W?.walkable?.(px, pz) !== false) { x = px; z = pz; break; } }
      i++;
      u.pos.x = x; u.pos.z = z; u.pos.y = W.heightAt(x, z);
      u.vel && (u.vel.x = u.vel.z = 0); u.moveTo = null; u.target = null; u.aiT = 0; u.warpedOnce = true;
      u.mesh?.position.copy(u.pos);
    }
    g.isReserve = false; g._rsv = false; g.stay = false; g.fire = true; g.order = 'hold'; g.dest = null; g.focus = null; g.aggro = 14; g.seekRange = 30;
    g.name = '観音丸から逃げ込んだ一揆勢'; g._ecFled = true;
    if (g.anchor) { g.anchor.x = cx; g.anchor.z = cz; } g._fitAt = 0;
  }
  F.ecFledN = i;
}

// 11/18 04:50 クラウド echizen 持ち主（echizen-owner-1118e・act bot 197秒 観音丸：敵の新手の弓が本人から3.3m で六秒なにもしない）：
//   郭の中・塀の際で間合いを取り直せない弓は、本人から四m 半の内に三秒いたら弓を置いて脇差を抜き、本人へ斬り掛かる（高遠の塀上の射手と同じ）
// 11/19 01:40 クラウド echizen 持ち主（act bot 0128-1 位置の記録 129〜192秒：本人が木ノ芽峠城の木戸の口 (0,-150) に着いてから木戸が破れるまで五十秒余り、
//   その間 討ち取り0で囲み避けのまま・木戸内の段 百五十秒）→ 縄張り版（b_kinome.js）と同じく、木戸がきしみ始めた後（共通の掛矢の弱り・一秒に二分）、
//   本人が木戸の二十五m 内で打ち合っている間は、一秒にもう二分削る（合わせて四分＝二十秒余りで破れる）
function kinomeGateWear(rt, dt) {
  const F = rt.flags, s = F.gateKinome?.struct, me = rt.player?.u;
  if (!F.kannonFell || F.souFell || !s?.alive || !(s.maxHp > 0) || !me?.alive || !s.seg) return;
  const gx = (s.seg[0] + s.seg[2]) / 2, gz = (s.seg[1] + s.seg[3]) / 2;
  if (Math.hypot(me.pos.x - gx, me.pos.z - gz) >= 25) return;
  // 11/19 02:50 クラウド echizen 持ち主（act bot 位置の記録 d3：木戸の口 (0,-150) に 103〜193秒の九十秒立つ＝きしみの声が出るまで削りが始まらない）：
  //   本人が木戸の二十五m 内に十秒いれば、きしみを待たずに削り始める
  // 11/19 06:20 クラウド echizen 持ち主（位置の記録 posD1 111〜193秒：本人が木戸の口 (1,-145) で命満ちたまま八十秒・討ち取り0、木戸の破れ待ちが段の半分）：
  //   待ちを十→五秒、削りを一秒に二分→三分半に（掛矢の衆が打ち続ける間の破れは三十秒ほど）
  F._ecGateNearT = (F._ecGateNearT || 0) + (dt || 0.05);
  if (!F.gateCreakSaid?.kinome && F._ecGateNearT < 5) return;
  F._ecGateWearT = (F._ecGateWearT || 0) + (dt || 0.05);
  if (F._ecGateWearT >= 1) { F._ecGateWearT = 0; rt.army.damage(s, s.maxHp * 0.035, null); }
}

function closeBowDraw(rt, dt) {
  const F = rt.flags, me = rt.player?.u;
  if ((F._ecBowT = (F._ecBowT || 0) - dt) > 0 || !me?.alive) return;
  F._ecBowT = 1;
  rt.army.forNear?.(me.pos.x, me.pos.z, 4.5, (u) => {
    if (!u.alive || u.team === me.team || u.type !== 'bow' || u.sidearm || u.fleeing || u.mounted || u.civ || Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) > 4.5) return;
    if (u.perch) return;   // 塀の上・櫓の射手は持ち場のまま
    if ((u._ecBowN = (u._ecBowN || 0) + 1) < 3) return;
    try { rt.army.drawSidearm(u); } catch (e) { return; }
    u.target = me; u.aiT = Math.min(u.aiT || 0, 0.3);
  });
}

export { echizen };

// K365 クラウド 11/19（司令塔「越前200秒・門の前が二人で薄い」）：惣郭・副郭が落ちた後、本人は次の郭へ駆け、先手（明智の手）と後備えは
//   道筋を歩いて三十〜四十秒遅れ、本人の三十m 内の味方が七、八人になった（描かずの通し 241〜251秒）。
//   次の郭へ移る間（観音丸が落ちた後の kinome・fuku・hon の段）、本人の三十m 内の味方が十人に満たず、先手か後備えが四十m より遠い時だけ、その組の足を三割速める（兵は足さない）
function echCatchUp(rt) {
  const F = rt.flags;
  if (!F.kannonFell || F.ending || rt.over || !(F.echCatchAt <= rt.t) && F.echCatchAt !== undefined) return;
  F.echCatchAt = rt.t + 1;
  const p = rt.player.u.pos;
  // 12/05 クラウド 越前の持ち主（act bot 1326 の位置の記録：本人の組の二人が二百〜三百m 後ろを主郭の段まで歩き続けた）：
  //   本人の通った跡を一秒ごとに覚え、峠の城の段で本人の百五十m より後ろに置き去りの組の者（斬り合っていない）は、八〜十秒前の跡（本人の二十m 以上後ろ・画面の外）へ移す
  const tr = F._ecTrail || (F._ecTrail = []);
  tr.push({ x: p.x, z: p.z }); if (tr.length > 12) tr.shift();
  if (rt.phase === 'kinome' || rt.phase === 'fuku' || rt.phase === 'hon') {
    const back = tr.slice(0, 4).find((q) => Math.hypot(q.x - p.x, q.z - p.z) >= 20);
    if (back) for (const q of rt.squadGroups || []) for (const u of q.units) {
      if (q.routed || !u.alive || u.isPlayer || u.fleeing || u.woundOut || u.rearWound || u.target || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 150) continue;
      u.pos.x = back.x - 2 + Math.random() * 4; u.pos.z = back.z - 2 + Math.random() * 4; u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z);
      u.vel && (u.vel.x = u.vel.z = 0); u.warpedOnce = true;
    }
  }
  let near = 0;
  for (const u of rt.army.units) if (u.team === 0 && u.alive && !u.isStruct && !u.isPlayer && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 30) near++;
  for (const b of [F.ake, F.reserve]) {
    const g = b?.real;
    if (!g?.count) continue;
    const c = g.center(), far = Math.hypot(c.x - p.x, c.z - p.z) > 40;
    const want = near < 10 && far && (rt.phase === 'kinome' || rt.phase === 'fuku' || rt.phase === 'hon');
    if (!!g._echBoost === want) continue;
    g._echBoost = want;
    for (const u of g.units) if (u.alive) {
      if (want && !u._echSp) { u._echSp = u.speed; u.speed *= 1.3; }
      else if (!want && u._echSp) { u.speed = u._echSp; u._echSp = 0; }
    }
  }
}

// K674（11/26 Sanae）：勝った後の史実の続きの段。oda_more2.js
import { odaMoreKey, MORE2 as EC_MORE2 } from "./oda_more2.js";
import { k1345WarmSteps, k1345WarmLate, k1345Kind, k1345Geo } from './k1345_buhin.js';   // 12/25 K697 の写しの作り置き
// K674（11/26 クラウドか）：続きの段は本郭を取った時（win）でなく、峠道の殿を追い崩した後・余韻の前（fuchuDone）に入れる。
//   前は win に付けていたので、本郭が落ちた所で西光寺丸・鉢伏と殿より先に段が始まり、act bot では一度も出なかった（11/26 709秒・続きの段 0）
echizen.fuchuDone = function (rt) { EC_FUCHU.yoin(rt); };
{ const pin0 = echizen.missionPin, head0 = echizen.missionHeading, sign0 = echizen.missionSignTarget;
  // 段の敵は味方の群れと組み合い本人の四十歩先に留まり、行き先の印が無いと本人（と bot）が寄らず六十秒で切れた（11/26 描かずの確かめ）→ 段の一番近い敵を指す
  const dpFoe = (rt) => { const P = rt.player.u.pos; let best = null, bd = 1e9;
    // 11/29 クラウド 越前の持ち主（act bot 0213-3 の678秒 府中への道「印に着いても六秒なにも起きない」★★）：狙えない兵（noTarget・invuln・外した兵）も指していた→外す
    for (const g of rt.flags.dp?.cur?.groups || []) for (const u of g.units || []) { if (!u.alive || u.fleeing || u.gone || u.noTarget || u.woundOut || (u.invuln && !u.allyOk)) continue; const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z); if (d < bd) { bd = d; best = u; } }
    // 12/23 03:40 クラウド 越前の持ち主（act bot --mobile POSLOG 0330 の 522〜579秒：続きの段『鉢伏の山道へ逃れる一揆の殿を討て 4/5』の残り一人が逃げ（attack逃）で、
    //   逃げる兵を外していたので印が『持ち場』に替わり、本人は五十七秒立つだけ）：戦える兵が尽きて逃げる兵だけ残る時は、九十m 内の一番近い逃げる兵を指す（追い討ち・?k1223edf=0 で前）
    if (!best && !EC_DF_OFF) for (const g of rt.flags.dp?.cur?.groups || []) for (const u of g.units || []) { if (!u.alive || !u.fleeing || u.gone || u.noTarget || u.woundOut || (u.invuln && !u.allyOk)) continue; const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z); if (d < bd && d < 90) { bd = d; best = u; } }
    // 本人が十二m 内へ来たのに相手の無い指された敵は、本人へ向かせる（鉄砲・弓も撃ちに向く。崩れて退く組は向かせない）
    if (best && bd < 12 && !best.fleeing && !best.target && !best.group?.routed && best.group?.order !== 'flee' && rt.player.u.alive && !rt.player.u.noTarget) { best.target = rt.player.u; best.aiT = 0; }
    return best; };
  echizen.missionPin = function (rt, ...a) {
    if (rt.flags.k652m === 'on') { const u = dpFoe(rt); if (!u) return null; const q = rt.flags.dpPin || (rt.flags.dpPin = { x: 0, z: 0, r: 3, hide: 3 }); q.x = u.pos.x; q.z = u.pos.z; return q; }
    return pin0.call(this, rt, ...a); };
  echizen.missionSignTarget = function (rt, ...a) { if (rt.flags.k652m === 'on') return dpFoe(rt); return sign0.call(this, rt, ...a); };
  echizen.missionHeading = function (rt, ...a) {
    if (rt.flags.k652m === 'on') { const o = rt.objectives?.find((x) => x.id === 'dp'); return o?.text || '峠の奥へ一揆勢を追え'; }
    return head0.call(this, rt, ...a);
  }; }
odaMoreKey(echizen, 'echizen');
// 12/25 19:35 UTC クラウド 越前の一時間の持ち主（act bot --mobile 描かず THREE_LOCAL 1916 POSLOG：続きの三段『峠の奥の道』『鉢伏の山道』『府中への道』が
//   491〜568秒の七十七秒で済み、本人の討ちは三段で1（34→35）。段の場が史実の地の固い点 (0,-317)・(-4,-370) で本人から百m 先、湧いた敵は場の近くの味方に討たれて
//   本人は二十五m 内に敵0 のまま十八秒・十七秒で段が進んだ＝任務が本人のやらない所で進む・易しすぎる（kaito 12/06・K1497）。
//   → 天王寺・岡山口（K15）と同じく、段ごとに今の本人の所を場にし（followPlayer・出所は本人の高さ四m 内の歩ける所＝今の fromAt のまま）、刻限を二十五→四十秒（敵の数・強さ・任務・台詞は同じ）。?k1225efp=0 で前
// 12/25 20:40 UTC クラウド 越前の一時間の持ち主（台帳 19:55 の［未］：場を本人の所にしても三段とも四十秒の刻切れ timeoutWin で済み、本人の討ちは 34→36 と細い）
//   → 信貴山と同じ共通の手（tokugawa_more の killFirst）で、本人がその段で一人討つまでは刻切れを五十五秒まで延ばす（K780 の六十秒の負けより短く・討てば元の四十秒）。敵の数・強さは同じ。?k1225kf=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1225efp=0\b/.test(location.search)) && EC_MORE2?.echizen) {
  EC_MORE2.echizen.followPlayer = true;
  EC_MORE2.echizen.killFirst = 55; EC_MORE2.echizen.timeoutNoMark = true;   // 討たずに刻切れで済んだ段は〔済〕を出さず札を黙って外す（雑賀と同じ・?k1225tnm=0 で前）
  for (const r of EC_MORE2.echizen.rows || []) if (r.fight) r.fight.limit = 40;
}
// 12/27 08:50 UTC クラウド 越前の一時間の持ち主（act bot --mobile 描かず THREE_LOCAL POSLOG 0824 の 560〜640秒：続きの段『鉢伏の山道』『府中への道』で
//   『岩の上の一揆』『府中の一揆勢』が本人より十五〜五十三m 上の尾根の斜面に組まれ、『蜂屋頼隆の手』一人が追って (-81,-374) y174 から (-89,-351) y236 の尾根の上まで
//   百m 近く斜面を登り、八十八m 下の波の敵を前に止まる＝見えない出所を選ぶ共通の隠し（tokugawa_more hideFrom0）が高さの差 0.35×遠さ・七十六m まで選んでいた）
//   → 鳥取・高遠・沢山・小牧・田野と同じ hideLevel（高さの差四m 内・三十六m 内の見えない所だけ。無ければ元の出所を画面から外れるまで待つ）。敵の数・強さ・刻は同じ。
//   出し入れ・消す所は触らない（出す所の選び方だけ）。?k1227ehl=0 で前。紙 docs/specs/echizen_hl_1227.md
if (!(typeof location !== 'undefined' && /[?&]k1227ehl=0\b/.test(location.search)) && EC_MORE2?.echizen) EC_MORE2.echizen.hideLevel = true;
// 12/12 12時 クラウド 越前の持ち主（台帳 10:40 の［未］終の逆寄せの波で本人の討ち取りが0〜1）：
//   出所の無い共通の置き方（k830WaveSpot）はカメラの側＝本人の後ろの九十五m から湧かせ、後ろに厚い味方の手が先に波を受け、本人は三波で討1。
//   本人の前と左右の三十二〜四十五m から、味方の一番薄い所（その点と本人との道の十八m 内の味方の数が一番少ない所）を選んで「取って返す」。
//   歩ける・塀を挟まない所だけ。数・強さ・刻は同じ。?k1212ecw=0 で前
// 12/24 05:30 UTC クラウド 越前の持ち主（act bot --mobile 描かず THREE_LOCAL POSLOG 0522 の 322秒 倒れ★★・0242-2 の 331秒 倒れと同じ所）：主郭の口 (-2,94) で「主郭の衆徒」二十余人が寄る間、
//   主郭の弓の矢（一本九〜十一・背から）が刃の四割五分の外で丸ごと入り、十一秒で命 106→41（受けた傷 弓91）→ 副郭・観音丸と同じく主郭の四十m 内の矢も六割に（本人へ当たる時だけ・敵の数と強さは同じ・?k1224ehb=0 で前）
const EC_HB_OFF = typeof location !== 'undefined' && /[?&]k1224ehb=0\b/.test(location.search);
const EC_W_OFF = typeof location !== 'undefined' && /[?&]k1212ecw=0\b/.test(location.search);
const EC_WP2_OFF = typeof location !== 'undefined' && /[?&]k1225ewp=0\b/.test(location.search);
const EC_WF_OFF = typeof location !== 'undefined' && /[?&]k1226ewf=0\b/.test(location.search);
let ecWavePop = false;
const EC_H_OFF = typeof location !== 'undefined' && /[?&]k1219ech=0\b/.test(location.search);
echizen.k780WavePlace = (rt, p) => {
  if (EC_W_OFF || !p) return null;
  const W = rt.world, A = rt.army, tm = rt.player?.u?.team, cam = rt.camera;
  const half = W?.half || 1e9, lim = Math.min(rt.def?.moveLim || 1e9, half - 4) - 6;
  const al = [];
  for (const u of A?.units || []) if (u.alive && !u.gone && !u.isPlayer && u.team === tm && Math.abs(u.pos.x - p.x) < 70 && Math.abs(u.pos.z - p.z) < 70) al.push(u.pos);
  const fwd = cam ? Math.atan2(p.z - cam.position.z, p.x - cam.position.x) : Math.PI / 2;
  let best = null, bs = 1e9, hid = null, hs = 1e9;
  // 12/25 06:40 UTC クラウド 越前の持ち主（台帳 05:45 の残り：逆寄せの波は出所 40m を選んでも共通の隠し spawn_hide が 122〜178m 先の端の陣へ移し、
  //   着くまで四十〜六十秒）：前の扇（前の通り）に加えて後ろの半分も見て、今の画面に映らない出所があればそこに組む（k780PlacePop・popOk）。
  //   映る所しか無ければ前の通り（隠しに任せる）。数・強さ・刻は同じ。?k1225ewp=0 で前
  // 12/26 05:50 UTC クラウド 越前の一時間の持ち主（act bot --mobile 描かず THREE_LOCAL 0542 の逆寄せの跡：623秒 四十m の輪に出所が無く共通の置き方で九十五m 先・
  //   686秒 映る出所しか無く共通の隠しが端の陣へ移して百九十二m 先＝波が着くまで四十五秒、本人は立って待つだけ）：
  //   四十m の輪に映らない出所が無い時だけ、五十六・六十八・八十m の輪も同じ決まり（歩ける・崖と塀を挟まない・高さ十m 内）で見て、映らない所に組む（数・強さ・刻は同じ・?k1226ewf=0 で前）
  const rings = EC_WF_OFF ? [40, 34, 46] : [40, 34, 46, 56, 68, 80];
  for (const k of rings) for (let i = 0; i < (EC_WP2_OFF ? 11 : 20); i++) {
    if (k > 46 && i === 0 && (hid || EC_WP2_OFF)) break;
    const a = fwd + (i - 5) * Math.PI / 10, q = { x: p.x + Math.cos(a) * k, z: p.z + Math.sin(a) * k };
    if (Math.abs(q.x) > lim || Math.abs(q.z) > lim || W?.walkable?.(q.x, q.z) === false) continue;
    let ok = true;
    for (let j = 1; j < 8 && ok; j++) if (W?.walkable?.(q.x + (p.x - q.x) * j / 8, q.z + (p.z - q.z) * j / 8) === false) ok = false;
    // 12/19 10時 クラウド 越前の持ち主（描かずの足跡 _ech_wave_probe.mjs：二波目が本人 (-49,-398) 高さ140 に対し (-32,-364) 高さ193＝五十m 上の尾根に湧き、
    //   act bot 0955 では波が本人の十八m 先に四十五秒留まって本人の討0・0947 も五波で討0）：本人との高さの差が十m より大きい所と、
    //   道の途中で五m ごとに三・五m より急に上り下りする所（崖）には出さない。?k1219ech=0 で前
    if (ok && !EC_H_OFF && W?.heightAt) {
      let h0 = W.heightAt(q.x, q.z); if (Math.abs(h0 - W.heightAt(p.x, p.z)) > 10) ok = false;
      for (let j = 1; j <= 8 && ok; j++) { const h = W.heightAt(q.x + (p.x - q.x) * j / 8, q.z + (p.z - q.z) * j / 8); if (Math.abs(h - h0) > 3.5) ok = false; h0 = h; }
    }
    if (!ok) continue;
    try { if (A?.wallBetween?.(q, -1, p)) continue; } catch (e) { continue; }
    let n = 0; const seg = [q.x, q.z, p.x, p.z];
    for (const s of al) if (distToSeg(s.x, s.z, seg) < 18) n++;
    const sc = n + Math.min(Math.abs(i - 5), 20 - Math.abs(i - 5)) * 0.3;
    if (i < 11 && k <= 46 && sc < bs) { bs = sc; best = q; }
    if (!EC_WP2_OFF && sc < hs && !seenSpot(rt, q.x, q.z, 10)) { hs = sc; hid = q; }
  }
  ecWavePop = !!hid;
  if (hid) { best = hid; bs = hs; }
  if (best && rt._k780j) (rt._k780j.log || (rt._k780j.log = [])).push(`${rt.t | 0}:越(${best.x | 0},${best.z | 0})味${bs | 0}${hid ? '隠' : ''}`);
  return best;
};
Object.defineProperty(echizen, 'k780PlacePop', { configurable: true, get: () => ecWavePop });
// 同じ持ち主 12:20（act bot 1215：脇から出した波が出所に留まり、本人から 39→81m・44→63m と離れて味方の手と斬り合った）：
//   寄せる先（anchor）を三秒ごとに本人の辺りへ。相手を本人へ無理に向けはしない（10:40 の試し①は本人に四人掛けて bot が退き続けた）。?k1212ecw=0 で前
echizen.k780WaveTick = (rt, W, dt) => {
  if (EC_W_OFF || !W?.g || W.g.routed) return;
  // 12/19 13時 クラウド 越前の持ち主（台帳 12:15 の残り③：act bot 1243 の逆寄せ 三波とも本人の討0・波は本人の十二〜三十五m まで寄るのに、
  //   本人の二十m 内の厚い味方（三十〜六十人）の刃で先に崩れる＝任務を本人がやらずに済む）：新手は本人でない者の刃に二倍固く
  //   （岩崎城 t07 と同じ共通の defMultNpc・本人への強さと数は同じ）。?k1219enpc=0 で前
  // 12/19 23:55 UTC 同じ持ち主（act bot --mobile 2348：二倍でも波が本人の八〜十m で 25→7・11 人まで味方に減らされ本人の討0〜1）→ 三倍に（?k1219enpc3=0 で前の二倍）
  if (!EC_NPC_OFF && !W.g._ecNpc) { W.g._ecNpc = true; W.g.defMultNpc = Math.max(W.g.defMultNpc || 0, EC_NPC3_OFF ? 2 : 3); }
  // 12/20 00:00 UTC 同じ持ち主（act bot --mobile 2357：波が本人の八〜十三m に寄っても、本人は十五秒で命 110→65 まで削られ避けに入り、討0）：
  //   続きの段の一揆の組（fs8 の ?k1219emo）と同じく、波の刃も本人へ当たる時だけ六割に（数・寄せ・味方への強さは同じ・?k1220ewd=0 で前）
  if (!EC_WD_OFF && !W.g._ecWd) { W.g._ecWd = true; W.g.dmgMultPlayer = Math.min(W.g.dmgMultPlayer ?? (W.g.dmgMult ?? 1), (W.g.dmgMult ?? 1) * 0.6); }
  if ((W.ecAimT = (W.ecAimT || 0) - (dt || 0)) > 0) return;
  W.ecAimT = 3;
  const p = rt.player?.u?.pos;
  if (p) W.g.anchor = { x: p.x, z: p.z };
  // 12/23 09:45 UTC クラウド 越前の持ち主（act bot --mobile POSLOG 0932：逆寄せの三波 484〜664秒の間、本人は新手の弓（波十八人より多い時の二人）の狙いを
  //   避ける足（庇）で息を五〜三十まで使い切り、二十人に囲まれても三波で討1）：新手の弓は本人の三十m 内に来たら腰の刀を抜いて斬り込む
  //   （army_think の詰め寄られた時と同じ手・副郭の呼ばれた弓衆と同じ。数・強さは同じ・?k1223ewb=0 で前）
  if (p && !EC_WB_OFF && rt.army?.drawSidearm) for (const u of W.g.units) {
    if (!u.alive || u.fleeing || u.downed || u.type !== 'bow' || u.sidearm || u.mounted || u.perch || !u.hand || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 30) continue;
    rt.army.drawSidearm(u); u.target = rt.player.u; u.aiT = 0;
  }
  // 12/12 23:30 クラウド 越前の持ち主（act bot --mobile 2321 の 680秒★：取って返す新手の足軽が本人の脇で狙い無し・行き先二m のまま六秒立つ＝
  //   本人に掛かる数は埋まり、寄せる先が本人の上なので輪の中で止まる）：本人の八m 内で狙いの無い波の兵は、二十m 内の味方（本人でない）へ掛からせる。?k1212ewt=0 で前
  if (!p || EC_WT_OFF || !rt.army?.nearestEnemy) return;
  // 12/19 23:50 UTC クラウド 越前の持ち主（台帳 22:05 の［未］：逆寄せの波が本人の八〜十一m に四十五秒いて本人の討0（2136・2142））：
  //   本人に掛かる波の兵が三人に満たない間は、八m 内の狙い無しの兵を味方へ向け直さず本人へ掛からせる（掛かる数が埋まった時だけ前の通り味方へ。数・強さは同じ・?k1219ewp=0 で前）
  const me = rt.player.u;
  let onMe = 0; if (!EC_WP_OFF) for (const u of W.g.units) if (u.alive && !u.fleeing && !u.downed && u.target === me) onMe++;
  for (const u of W.g.units) {
    if (!u.alive || u.target || u.fleeing || u.downed || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 8) continue;
    if (!EC_WP_OFF && onMe < 3 && me?.alive) { u.target = me; u.aiT = 0.6; onMe++; continue; }
    const e = rt.army.nearestEnemy(u, 20, (o) => !o.isPlayer && !o.fleeing && !o.downed);
    if (e) { u.target = e; u.aiT = 0.6; }
  }
};
const EC_WB_OFF = /[?&]k1223ewb=0\b/.test(globalThis.location?.search || '');
const EC_WT_OFF = /k1212ewt=0/.test(globalThis.location?.search || '');
// 12/24 03:50 UTC クラウド 越前の持ち主（act bot --mobile POSLOG 0328 の 667〜763秒：波は本人の討五で次へ移るので、前の波の残り十五〜二十八人が崩れずに本人の周りで斬り合い続け、
//   次の新手二十人が重なって四十二人に囲まれ、本人は命 84→22・息 9 で避け続けて最後の六十秒の討ち 44→47）：新しい波が寄せて来た時（本人の五十m 内に着いた時）、
//   前の波の残りは入れ替わりに崩れて退く（一波ごとにまとまった新手と斬り合う。今の波の数・強さ・刻は同じ・?k1224eow=0 で前）
const EC_OW_OFF = /[?&]k1224eow=0\b/.test(globalThis.location?.search || '');
const EC_LP_OFF = /[?&]k1225elp=0\b/.test(globalThis.location?.search || '');
const EC_LG_OFF = /[?&]k1225elg=0\b/.test(globalThis.location?.search || '');
{ const wt0 = echizen.k780WaveTick;
  echizen.k780WaveTick = function (rt, W, dt) {
    const r = wt0.call(this, rt, W, dt);
    // 12/25 17:20 UTC クラウド 越前の一時間の持ち主（台帳 15:55 の［未］終の逆寄せの本人の討ちが細い・act bot --mobile 1708 の逆寄せの跡）：
    //   八波のうち送2・送6・送7 の三波が本人の討0 のまま十五〜二十秒で次へ替わった＝波の侍大将（命二倍）が出所の味方（味16〜31 隠）に先に討たれ、
    //   共通の leadDown で波ごと崩れて本人が斬り合う前に消えていた：波の侍大将は本人でない者の刃を二割に（今福の守将と同じ takeNonPlayer。本人への強さ・数は同じ・?k1225elp=0 で前）
    if (!EC_LP_OFF && W.lead && W.lead.alive && W.lead.takeNonPlayer == null) W.lead.takeNonPlayer = 0.2;
    // 同じ持ち主（act bot --mobile 1713 の跡「将2m」：八波とも侍大将は本人の一〜二m で十五〜二十秒に本人に討たれ、波の二十一人が本人の討0〜4 で崩れていた）：
    //   波の兵が六割より多く残り、侍大将の四m 内に供の兵が居る間は、侍大将は傷を三割しか受けない（供が身を挺す・諸大名戦の dmgTakenK と同じ。数・本人への強さは同じ・?k1225elg=0 で前）
    if (!EC_LG_OFF && W.lead?.alive && (W._lgT = (W._lgT || 0) - (dt || 0)) <= 0) {
      W._lgT = 0.5;
      const L = W.lead; let guard = false;
      if ((W.g.count || 0) > (W.n || 0) * 0.6) for (const u of W.g.units) { if (u !== L && u.alive && !u.fleeing && !u.downed && Math.hypot(u.pos.x - L.pos.x, u.pos.z - L.pos.z) < 4) { guard = true; break; } }
      L.dmgTakenK = guard ? 0.3 : undefined;
    }
    if (W.lead && !W.lead.alive && !W._ldLog && rt._k780j) { W._ldLog = true; const p = rt.player?.u?.pos; (rt._k780j.log || (rt._k780j.log = [])).push(`${rt.t | 0}:将${p ? Math.round(Math.hypot(W.lead.pos.x - p.x, W.lead.pos.z - p.z)) : '-'}m`); }
    if (EC_OW_OFF || W._ow24 || W.arr == null || !W.g?.count) return r;
    W._ow24 = true;
    const tm = rt.player?.u?.team;
    for (const g of rt.army?.groups || []) {
      if (!g || g === W.g || g.routed || g.name !== '取って返す新手' || g.team === tm || !(g.count > 0)) continue;
      g.order = 'flee'; g.routed = true; g.focus = null; g.noRout = false; g.fleeDir = { x: 0, z: 1 };
      try { rt.army.routStep?.(g, 0); } catch (e) { /* 前の通り */ }
      if (rt._k780j) (rt._k780j.log || (rt._k780j.log = [])).push(`${rt.t | 0}:替${g.count | 0}`);
    }
    return r;
  };
}
// 12/20 00:00 UTC クラウド 越前の持ち主（act bot --mobile 2348・2353：逆寄せの波が本人の十五〜二十m で止まり、本人も避けて立つ（止12〜34秒）間に味方に減らされ、本人の討0〜2）：
//   波の真ん中が本人の四十m 内に着いたら、本人へ寄せる（共通の k780_jikan.js の def.k780FocusMe・天王寺砦と同じ。数・強さは同じ・?k1220efm=0 で前）
const EC_FM_OFF = /[?&]k1220efm=0\b/.test(globalThis.location?.search || '');
echizen.k780FocusMe = (rt, W) => {
  if (EC_FM_OFF || !W?.g?.center || !W.g.count) return false;
  const c = W.g.center(), p = rt.player?.u?.pos;
  return !!p && Math.hypot(c.x - p.x, c.z - p.z) < 40;
};
// 12/20 00:35 UTC クラウド 越前の持ち主（act bot --mobile POSLOG 0023：逆寄せの五波とも bot は命七〜十割・息百のまま、
//   五歩内の順番待ちの波の兵（四〜六人）を「囲まれた」と数えて避け（避）続け、本人の討は五波で 5・0017 は討1）：
//   須磨（sune）と同じく、逆寄せの波の間は命が半ばより上なら受けて立つ（bot の頭だけ・兵の数・強さは同じ・?k1220ebd=0 で前）
const EC_BD_OFF = /[?&]k1220ebd=0\b/.test(globalThis.location?.search || '');
// 12/23 19:40 UTC クラウド 越前の持ち主（台帳 17:50 の照らし：act bot POSLOG 1732 の逆寄せの間 746〜769秒、命満ち・息百で『避』が立ち速さ0・討そのまま二十余秒）：
//   波を崩した後の間（S.gap・前の波の残り十五〜十八人が二十五m 内に居る）は S.wave が null で受けて立つ口が外れ、共通の退きへ落ちていた→
//   画面のピン・遊び手の頭（3755）と同じ jikanOn（波の間と波の合間）で受けて立つ（bot の頭だけ・波の数と強さは同じ・?k1223ebd2=0 で前）
const EC_BD2_OFF = /[?&]k1223ebd2=0\b/.test(globalThis.location?.search || '');
// 12/25 15:40 UTC クラウド 越前の一時間の持ち主（act bot --mobile 描かず THREE_LOCAL POSLOG 1527：観音丸の木戸の内で守兵十四人が本人の二〜四m に居る間、
//   命満ち（110）・息百でも『避』が立ち、五十四秒から百五十六秒まで百秒 討0 のまま塀ぞいに西へ下がり続け、守兵の突き・鉄砲に削られて倒れた＝任務失敗）：
//   観音丸を落とすまで、本人が観音丸の郭か郭の真ん中の四十m・木戸の三十m 内に居て命が半ばより上なら受けて立つ（bot の頭だけ・守兵の数と強さは同じ・?k1225eknd=0 で前）
const EC_KND_OFF = /[?&]k1225eknd=0\b/.test(globalThis.location?.search || '');
const ecKannonDuel = (b) => {
  if (EC_KND_OFF || b.flags?.kannonFell) return false;
  const u = b.player?.u, z = b.flags?.SZ?.byId?.kannon; if (!u?.alive || !z) return false;
  return z.test(u.pos.x, u.pos.z) || z.pos && Math.hypot(u.pos.x - z.pos.x, u.pos.z - z.pos.z) < 40 || Math.hypot(u.pos.x - GATE_KANNON.x, u.pos.z - GATE_KANNON.z) < 30;
};
echizen.botDuel = (b) => (!EC_BD_OFF && ((EC_BD2_OFF ? b._k780j?.wave && !b._k780j.done : jikanOn(b)) || ecKannonDuel(b)) && b.player?.u?.hp > b.player.u.maxHp * 0.5 ? true : null);
const EC_FA_OFF = /[?&]k1220efa=0\b/.test(globalThis.location?.search || '');
const EC_RS_OFF = /[?&]k1226ers=0(&|$)/.test(globalThis.location?.search || '');
const EC_WP_OFF = /[?&]k1219ewp=0\b/.test(globalThis.location?.search || '');
// 12/19 21:40 UTC クラウド 越前の持ち主（act bot --mobile 2129：終の逆寄せで新手二十五人が本人の九m へ着いて十五秒で『退』＝命が二割を切って締め、本人の討0。
//   台帳 10:25 からの［未］『終の逆寄せで本人の討0 が続く』の一つの根＝主郭・副郭の段の傷を持ったまま逆寄せに入り、斬り合う前に退きの線へ落ちる）：
//   逆寄せの始め（組頭の「槍を揃えよ」）に、段の変わり目と同じく傷を縛り息を整える＝命を七割まで戻す（岩崎城 t07 の段の変わり目と同じ。数・強さ・刻は同じ・?k1219ehs=0 で前）
const EC_HS_OFF = /[?&]k1219ehs=0\b/.test(globalThis.location?.search || '');
echizen.k780Start = (rt) => {
  const u = rt.player?.u; if (!u?.alive) return;
  const h0 = u.hp / (u.maxHp || 1);
  if (!EC_HS_OFF && h0 < 0.7) { u.hp = u.maxHp * 0.7; if (u.wounds) u.wounds.bleed = 0; }
  if (rt._k780j) (rt._k780j.log || (rt._k780j.log = [])).push(`${rt.t | 0}:命${Math.round(h0 * 100)}`);
};
const EC_NPC_OFF = /[?&]k1219enpc=0\b/.test(globalThis.location?.search || "");
const EC_GP_OFF = /[?&]k1224egp=0\b/.test(globalThis.location?.search || '');
function ecFillSolidGaps(SO) {
  const R = SO.filter((w) => w.k === 'r' && w.yTop == null && w.naka == null && !w.nat && Math.abs(w.s) < 0.01 && w.x1 - w.x0 > 2 && w.z1 - w.z0 > 2);
  const add = [];
  for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) {
    const a = R[i], b = R[j];
    const zo0 = Math.max(a.z0, b.z0), zo1 = Math.min(a.z1, b.z1), xo0 = Math.max(a.x0, b.x0), xo1 = Math.min(a.x1, b.x1);
    const gx = Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1), gz = Math.max(a.z0, b.z0) - Math.min(a.z1, b.z1);
    if (zo1 - zo0 > 1 && gx > 0 && gx < 1.2) { const x0 = Math.min(a.x1, b.x1), x1 = Math.max(a.x0, b.x0); add.push([(x0 + x1) / 2, (zo0 + zo1) / 2, gx + 0.2, zo1 - zo0]); }
    else if (xo1 - xo0 > 1 && gz > 0 && gz < 1.2) { const z0 = Math.min(a.z1, b.z1), z1 = Math.max(a.z0, b.z0); add.push([(xo0 + xo1) / 2, (z0 + z1) / 2, xo1 - xo0, gz + 0.2]); }
  }
  for (const [x, z, w, d] of add) solidRect(x, z, w, d);
  return add.length;
}
const EC_WD_OFF = /[?&]k1220ewd=0\b/.test(globalThis.location?.search || '');
const EC_NPC3_OFF = /[?&]k1219enpc3=0\b/.test(globalThis.location?.search || "");
// 12/12 19時 クラウド 越前の持ち主（重さ・_eikko_subspike 描かず iPhone 横の真似 640秒：本人が寄った時に建物の中を一棟ずつ組み、
//   206.5秒 木の芽峠城の番所 77ms・249.9秒 物見櫓 22ms・262.8秒 長屋 26ms・339.6秒 詰所 34ms で止まっていた）：
//   本人の通る四棟を読み込みの間に組む（naka.js nakaPrepare・鳥取・越前一向と同じ手・?nonakapre で前）
echizen.nakaPre = [[-35, -114], [15, 34], [-15, 34], [-15, 127]];

// 12/24 07:55 UTC クラウド 越前の一時間の持ち主（act bot --mobile 0738：逆寄せの八波が兵の上限で一〜四人ずつしか立たず（送0 /2/・送1〜3 /1/）、
//   一人の波はすぐ使い切りに数えられ八波を七十三秒で終え、470秒で締めた＝十二〜十八分に届かず、本人の逆寄せの討9）：田野（b_tano.js k780Live）と同じく、
//   新手を組む時に空きが波の人数に足りなければ、本人から八十m より遠く画面に映らない敵の名の無い徒の兵（先に崩れて逃げる者、次に持ち場の者）を退かせて枠を空ける
//   （落ち延びた事にする・討ち取りに数えない。名のある将・旗・騎馬・斬り合う兵・作り物は外さない・毎コマでなく波を組む時だけ・?k1224ekl=0 で前）
const EC_KL_OFF = /[?&]k1224ekl=0\b/.test(globalThis.location?.search || '');
echizen.k780Live = (rt, live) => {
  const S = rt._k780j, P = rt.player?.u?.pos, tm = rt.player?.u?.team ?? 0;
  if (EC_KL_OFF || !S || !P || !rt.army?.despawn) return live;
  let alive = 0; for (const u of rt.army.units) if (u.alive && !u.gone && !u.isPlayer) alive++;
  let want = (S.size || 14) - (Math.min(JIKAN.CAP, REALCAP_Q || Infinity) - alive - 2), freed = 0;
  if (want <= 0) return live;
  const ok = (u) => u.alive && !u.gone && !u.isPlayer && !u.name && u.type !== 'busho' && !u.isStruct && !u.civ && !u.keep && !u.mustLive && !u.invuln && !u.isStandard && !u.stdHeld && !u.mounted
    && u.team !== tm && u.group?.name !== '取って返す新手' && !u.atk && !(u.target && u.target.alive && !u.fleeing)
    && (u.offscreen || (u.camD ?? 0) >= 60) && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) >= 80;
  for (const pass of [0, 1]) for (const u of [...rt.army.units]) {
    if (want <= 0) break;
    if (!ok(u) || pass === 0 && !(u.fleeing || u.group?.routed)) continue;
    try { rt.army.despawn(u); freed++; want--; } catch (e) { /* そのまま */ }
  }
  if (freed) (S.log || (S.log = [])).push(`${rt.t | 0}:越空${freed}`);
  return live - freed;
};

// 12/24 08:35 UTC クラウド 越前の一時間の持ち主（台帳 08:10 の残り［未］：逆寄せの八波が本人の討で二十〜三十秒ごとに替わり、
//   八波（共通の既定の上限）で使い切って一戦 600〜630秒＝十二分に届かない回がある）：長篠（sune）・樫井・道明寺と同じく、
//   波の上限を二十に延ばし、共通の十三分（JIKAN.END）で締まるようにする（波の数・強さ・間は同じ・毎コマの重さは増えない・?k1224emw=0 で前）
if (!/[?&]k1224emw=0(&|$)/.test(globalThis.location?.search || '')) echizen.k780MaxWaves = 20;

// 12/26 03:20 UTC クラウド 越前の一時間の持ち主（台帳 12/26 00:15・01:05 の残り：act bot 0008 の 770秒・0048 の 768秒＝逆寄せの締め「新手も崩れた」の後、
//   崩れていない『取って返す新手』の侍・弓が本人の二〜三m で六秒なにもしない★）：天王寺（b_tennoji.js k780Resume）と同じく、
//   締めの時にまだ崩れていない新手の組を皆崩して退かせる（台詞の通り・消さずに逃げさせる・数・強さ・締めの刻は同じ・?k1226erz=0 で前）
const EC_RZ_OFF = /[?&]k1226erz=0(&|$)/.test(globalThis.location?.search || '');
echizen.k780Resume = (rt) => {
  if (EC_RZ_OFF || !rt.army?.groups) return false;
  const team = rt.player?.u?.team;
  for (const g of rt.army.groups) {
    if (!g || g.routed || g.name !== '取って返す新手' || g.team === team || !(g.count > 0)) continue;
    g.order = 'flee'; g.routed = true; g.focus = null; g.noRout = false; g.stay = false; rt.army.routStep?.(g, 0);
  }
  return false;   // 締めは前の通り（rt.finish へ）
};

// 12/26 12:30 UTC クラウド 越前の一時間の持ち主（act bot --mobile 描かず THREE_LOCAL 1212 の 657秒★「自分のすぐそばの敵が6秒以上なにもしない」：
//   三波目が本人の討で次へ替わった（636秒 了本）後、波の間（gap）は k780WaveTick が回らず、前の波の残り『取って返す新手』の足軽が
//   本人の脇で狙い無し・行き先0m のまま立っていた）：波の間も、本人の八m 内で狙いの無い前の波の兵は、本人に掛かる兵が三人に満たなければ本人へ、
//   満ちていれば二十m 内の味方へ掛からせる（波の最中の ?k1212ewt と同じ手・数・強さ・刻は同じ・?k1226egp=0 で前）
const EC_GAP_OFF = /[?&]k1226egp=0(&|$)/.test(globalThis.location?.search || '');
const EC_JW_OFF = /[?&]k1228ejw=0(&|$)/.test(globalThis.location?.search || '');
{ const ht0 = echizen.k780HoldTick;
  echizen.k780HoldTick = function (rt, dt) {
    const r = ht0 ? ht0.call(this, rt, dt) : undefined;
    const S = rt._k780j, me = rt.player?.u;
    // 12/28 11:40 UTC クラウド 越前の一時間の持ち主（11:15 の【未】の根）：逆寄せの間は共通の k780_jikan が戦の update を止める（S.frozen・battle.js jikanFrozen）ので、
    //   update から呼ぶ echizenAdvanceTick が一コマも回らず、逆寄せ向けの味方の見張り（k1226eju・k1227efo・k1227egw・k1227eho・新手の打ち掛かり）が一度も動いていなかった。
    //   逆寄せの間は、その見張りの所だけ（段・任務の札・締めは触らない）をここから回す（兵は足さず減らさず・描き方と出し入れは同じ・?k1228ejw=0 で前）
    if (!EC_JW_OFF && S && !S.done && !rt.over && me?.alive) { try { echizenAdvanceTick(rt, true); } catch (e) { /* そのまま */ } }
    if (EC_GAP_OFF || !S || S.wave || S.gap == null || S.done || !me?.alive || !rt.army?.units || rt.army.duel) return r;
    if ((S._egpT = (S._egpT || 0) - (dt || 0)) > 0) return r;
    S._egpT = 0.5;
    const p = me.pos; let onMe = 0;
    const near = [];
    rt.army.forNear?.(p.x, p.z, 8, (u) => {
      if (!u.alive || u.fleeing || u.downed || u.team === me.team || u.group?.name !== '取って返す新手' || u.group.routed) return;
      if (u.target === me) onMe++; else if (!u.target || !u.target.alive) near.push(u);
    });
    for (const u of near) {
      if (onMe < 3) { u.target = me; u.aiT = 0.6; onMe++; continue; }
      const e = rt.army.nearestEnemy?.(u, 20, (o) => !o.isPlayer && !o.fleeing && !o.downed);
      if (e) { u.target = e; u.aiT = 0.6; }
    }
    return r;
  };
}

// 12/26 12:45 UTC クラウド 越前の一時間の持ち主（act bot --mobile 描かず THREE_LOCAL 1230 の 356秒★★ 倒れ〔失〕・12/26 0032 の 332秒・12/25 2340 の 307秒と同じ根）：
//   主郭（kinome_hon）は南北に百m 余りあり、真ん中は (0,151)・口は (0,97)。本人が口の際 (-1,93〜97) で西光寺の衆徒（主郭の守り）に囲まれて三十六秒立ち命 108→0。
//   口は真ん中から五十四m で、主郭の「四十m 内」で効く刃の軽め（四割五分・囲まれた時の半分 ?k1226ehs）も、着いた時の二十秒の崩れ（三十m 内）も一つも掛かっていなかった。
//   主郭の口の二十五m 内も主郭の四十m 内と同じに数える（崩れの「着いた」は口の十五m 内から。数・寄せ・刻は同じ・?k1226ehg=0 で前）
const EC_HG_OFF = /[?&]k1226ehg=0(&|$)/.test(globalThis.location?.search || '');
function ecHonGateNear(p, r = 25) { return !EC_HG_OFF && !!p && Math.hypot(p.x - KX(0), p.z - KZ(20)) < r; }

// 12/26 14:35 UTC クラウド 越前の一時間の持ち主（K1497・act bot --mobile 描かず THREE_LOCAL 1417：達成 811秒・討93・一言「ちょっと簡単すぎるかも。もっと強い奴と斬り合いたい」。
//   逆寄せの記録で、二十一人の波が本人の五m に寄ってから三〜十五秒で本人が四分の一〔六人〕を討つと次の波へ移る〔了本〕を六度くり返した）：
//   木津川口（k1226kzhp）と同じに、次の波へ移るのは本人が波の四割〔九人〕を討った時に（共通の k780_jikan の def.k780DoneRate・既定は四分の一）。
//   一波ごとに骨を折らせ、波を細かく刻まない（人数・出所・寄せ方・刃・描く物は同じ。波の数は自ずと減る）。?k1226edr=0 で前
if (!/[?&]k1226edr=0(&|$)/.test(globalThis.location?.search || '')) echizen.k780DoneRate = 0.4;

// 12/26 14:45 UTC クラウド 越前の一時間の持ち主（K1497・上の四割の直しの後の act bot --mobile 描かず 1425：達成 790秒・討75・六波のうち三波が
//   波の侍大将が本人の二m に来て十五〜二十六秒で倒れて〔了将〕次の波へ移った＝四割の直しの後は大将を討つのが近道になり、遊び手の一言は「手応えがスカスカ」のまま）：
//   木津川口（k1226kzld）と同じに、波の侍大将（共通の k780_jikan で命二倍）を湧いた後に一度だけ命一・六倍に（大将を討てば波が崩れる決まり・人数・寄せ方・描く物は同じ）。?k1226eld=0 で前
if (!/[?&]k1226eld=0(&|$)/.test(globalThis.location?.search || '')) {
  const ecLdDone = new WeakSet();
  const wt1 = echizen.k780WaveTick;
  echizen.k780WaveTick = function (rt, W, dt) {
    const r = wt1 ? wt1.call(this, rt, W, dt) : undefined;
    const L = W?.lead;
    if (L && L.alive && !ecLdDone.has(L)) { ecLdDone.add(L); L.maxHp = (L.maxHp || 100) * 1.6; L.hp = Math.min(L.maxHp, (L.hp || 100) * 1.6); }
    return r;
  };
}

// 12/26 15:40 UTC クラウド 越前の一時間の持ち主（K1497・上の一・六倍の後の act bot --mobile 描かず 1525：六波のうち三波〔581・675・769秒〕が
//   波の侍大将が本人の一〜二m に来て〔了将〕。POSLOG_X で討った者を見ると三度とも本人の刃（味方ではない）＝命を増やしても、大将が一人で本人の前へ出て
//   数太刀で倒れ、波の兵を斬らずに次の波へ移る近道のまま）：大将は旗本に囲まれて戦う。共通の K613（厳しい本陣の総大将の旗本の身代わり・army_combat.js）と同じに、
//   波の兵が半ばより多く残り、大将の三・五m 内に手の空いた兵が居る間は、本人の一撃をその兵が受ける（兵がその場で本人へ向き直る）。居ない間（大将が一人で前へ出た）は大将の受ける傷を四割に。
//   （一度目の試し 1536 は身代わりだけで、大将が兵より先に本人の一m へ出るので三・五m 内に兵が居らず効かなかった＝了将三・討った者は本人）
//   大将の命・本人の強さ・人数・寄せ方・描く物は同じ。波を半ば崩せば大将へ届く＝一波ごとに骨を折らせる。?k1226esh=0 で前
if (!/[?&]k1226esh=0(&|$)/.test(globalThis.location?.search || '')) {
  const wt2 = echizen.k780WaveTick;
  echizen.k780WaveTick = function (rt, W, dt) {
    const r = wt2 ? wt2.call(this, rt, W, dt) : undefined;
    const L = W?.lead, A = rt?.army;
    if (L && L.alive && !L._ecSh) { L._ecSh = W.n || W.g?.count || 20; }
    if (A && !A._ecShW) {
      A._ecShW = true;
      const dmg = A.damage;
      A.damage = function (t, amount, src, opts) {
        if (t?._ecSh && t.alive && src?.isPlayer && t.group && !t.group.routed && (t.group.count || 0) > Math.max(4, t._ecSh * 0.5)) {
          let w = null, wd = 3.5;
          for (const o of t.group.units) { if (o === t || !o.alive || o.gone || o.fleeing || o.downed || o.woundOut || o.surrender || o.isPlayer) continue; const d = Math.hypot(o.pos.x - t.pos.x, o.pos.z - t.pos.z); if (d < wd) { wd = d; w = o; } }
          if (w) { w.target = src; t = w; } else amount *= 0.4;   // 旗本が三・五m 内に居ない（大将が一人で前へ出た）間は、大将自身が固く斬り合う（一太刀の傷を四割に）
        }
        return dmg.call(this, t, amount, src, opts);
      };
    }
    return r;
  };
}

// 12/26 16:30 UTC クラウド 越前の一時間の持ち主（K1497・上の身代わりの直しの残り【未】：1546 のように波の侍大将が兵より先に一人で本人の五m 内へ出ると、
//   身代わりが効かず四割の傷でも数太刀で倒れ〔了将〕、波の兵を斬らずに次の波へ移る）：大将は旗本の後ろから寄せる。
//   本人の十四m 内で、大将より本人に近い手の空いた兵が三人に満たない間は、大将の歩み（steer）を三割五分に落とす（兵が追い越して前に立つ）。
//   兵が前に立てば元の歩み。人数・命・刃・出所・描く物は同じ・兵を消さない。?k1226ebk=0 で前
if (!/[?&]k1226ebk=0(&|$)/.test(globalThis.location?.search || '')) {
  const wt3 = echizen.k780WaveTick;
  echizen.k780WaveTick = function (rt, W, dt) {
    const r = wt3 ? wt3.call(this, rt, W, dt) : undefined;
    const L = W?.lead, P = rt?.player?.u;
    if (!L || !L.alive || !P?.pos || !L.group) return r;
    const A = rt.army;
    if (A && !A._ecBkW) {   // 歩みを落とすのは近くの者の steer だけ（g.speed が u.speed に勝つので、速さの字でなく steer で絞る）
      A._ecBkW = true;
      const st = A.steer;
      A.steer = function (u, dt2, want, speed, face) { return st.call(this, u, dt2, want, u?._ecBkSlow ? speed * 0.35 : speed, face); };
    }
    const dL = Math.hypot(L.pos.x - P.pos.x, L.pos.z - P.pos.z);
    let ahead = 0;
    if (dL < 14 && !L.group.routed) {
      for (const o of L.group.units) {
        if (o === L || !o.alive || o.gone || o.fleeing || o.downed || o.woundOut || o.surrender) continue;
        if (Math.hypot(o.pos.x - P.pos.x, o.pos.z - P.pos.z) < dL + 0.5 && ++ahead >= 3) break;
      }
    }
    const slow = dL < 14 && dL > 2.2 && !L.group.routed && ahead < 3;
    L._ecBkSlow = slow;
    if (slow) W._ecBkN = (W._ecBkN || 0) + dt;
    return r;
  };
}

// 12/26 17:00 UTC クラウド（K1497・上の四割・命一・六倍・身代わりの後も、大将が兵より先に本人の一〜二m に出る回は三〜十五秒で倒れた）：
//   波の侍大将との斬り合いは三十二秒より早く終わらず、その間は次の波へ移らない（k780_jikan.js の def.k780LeadSec）。?try=1 の裏・?k1497e=0 で前
if (globalThis.__k71off?.('k1497e') === false) echizen.k780LeadSec = 32;


// 1/02 クラウド 持ち主：kinome（k0102dv の効きを数える物差し・記録だけ・挙動は同じ）：波の真ん中が本人の三十m 内で、間に柵があり、
//   本人の討ち取りが増えないまま二十秒続いたら、逆寄せの記録（rt._k780j.log）に「柵止」を一度書く（時間切れの了着と分けて数える）
{ const wtF = echizen.k780WaveTick;
  echizen.k780WaveTick = function (rt, W, dt) {
    const r = wtF ? wtF.call(this, rt, W, dt) : undefined;
    const P = rt.player?.u?.pos, c = W?.g?.count && W.g.center ? W.g.center() : null, k = rt.stats?.kills || 0;
    if (P && c && Math.hypot(c.x - P.x, c.z - P.z) < 30 && rt.army?.wallBetween?.(c, -1, P) && k === W._fsK) {
      const t0 = W._fsT || 0; W._fsT = t0 + dt;
      // 1/02 08:40 クラウド 持ち主：kinome：柵止の二十秒の中身を兵ごとに分ける（記録だけ）。十七秒で兵の位置を一度控え、二十秒で
      //   斬＝的（本人以外の相手）と四m 内で斬り合う・本＝的が本人・止＝的が無く三秒で一m も動かない・歩＝的が無く動いている・柵＝止のうち本人との間に柵。
      //   紙 docs/specs/k0102dv_kinome.md の「物差しの誤りの疑い」（柵の外の味方と斬り合う波を柵止と数えていないか）を数で確かめる
      if (t0 < 17 && W._fsT >= 17 && !W._fsDone) for (const u of W.g.units) if (u.alive) { u._fsX = u.pos.x; u._fsZ = u.pos.z; }
      // 歩の兵の中身（08:50）：寄＝三秒で本人へ近づいた m の和・口＝行き先が口の点（u.doorPt と同じ所）の人数・先＝行き先までの m の平均
      if (W._fsT >= 20 && !W._fsDone) {
        W._fsDone = true; const S = rt._k780j;
        let a = 0, b = 0, s = 0, w = 0, f = 0, yr = 0, mv = 0, mn = 0, dv = 0, pu = rt.player?.u;
        for (const u of W.g.units) {
          if (!u.alive || u.dying) continue;
          const T = u.target;
          if (T && T === pu) b++;
          else if (T && T.pos && Math.hypot(T.pos.x - u.pos.x, T.pos.z - u.pos.z) < 4) a++;
          else if (u._fsX != null && Math.hypot(u.pos.x - u._fsX, u.pos.z - u._fsZ) < 1) { s++; if (rt.army.wallBetween(u.pos, -1, P)) f++; }
          else {
            w++; if (u._fsX != null) yr += Math.hypot(P.x - u._fsX, P.z - u._fsZ) - Math.hypot(P.x - u.pos.x, P.z - u.pos.z);
            const m = u.moveTo; if (m) { mv += Math.hypot(m.x - u.pos.x, m.z - u.pos.z); mn++; if (u.doorPt && Math.abs(u.doorPt.x - m.x) < 0.01 && Math.abs(u.doorPt.z - m.z) < 0.01) dv++; }
          }
        }
        if (S) (S.log || (S.log = [])).push(`${rt.t | 0}:柵止（斬${a}本${b}止${s}柵${f}歩${w}・寄${yr | 0}m・口${dv}・先${mn ? (mv / mn) | 0 : '—'}m）`);
      }
    } else { W._fsT = 0; W._fsK = k; W._fsDone = false; }
    return r;
  };
}
