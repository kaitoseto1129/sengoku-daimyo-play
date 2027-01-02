import { k2Plant } from './k2_ki.js';   // 01/01 T5 共通の木
// 01/01 K1832 ④ 前の戦に勝った人にだけ始めの台詞を替える（docs/specs/k1832_noda_0101.md）
import { maeKatta } from './cleared.js';
import { instLod } from './inst_lod.js';
import { battleJin, installBattleJinkei } from './b_jinkei_layout.js';
import { timeslipField } from './timeslip_field.js';
import { S, MEM_TIGHT } from './settings.js';
// ======================================================================
// 比叡山（元亀二年・1571 九月十二日）… docs/hiei-1571-spec.md（kaito 10/1）の第一〜第二段階（61章）
// 坂本（日吉社・里）→ 本坂（狭い山道・つづら折り・杉林・石段）→ 文殊楼 → 東塔（根本中堂・廻廊・中門・大講堂・僧坊の群れ）
// → 西塔（浄土院・にない堂・釈迦堂の前身）→ 横川（横川中堂）。筋書きは 46〜53章の P1〜P7（kaito 10/1：横川も掃討する区域に）。
//   ・横川（第三段階・26〜32章）は西塔から長い山道の先。西塔と同じく山道を掃討する。移動範囲はこの戦だけ moveLim で広げる
//   ・山麓から始める。根本中堂の前には出さない（46章）
//   ・全員を倒す戦にしない（mid6 49〜52章）：燃える山道を進む・手向かう者を退ける・次の区域への道を押さえる
//   ・城にしない（36〜39章）：天守・櫓・石垣・枡形・堀を置かない。守りは地形（急坂・狭い道・石段）と門と建物。
//     一時の逆茂木だけ少し（GAME_C）
//   ・人は僧兵だけにしない（54章）：僧兵・武装した神人や里の者・具足を着けた山の衆・逃げる僧・里の者・避難する人
//   ・火は建物ごと＋風向きで、一棟→一群→地区へ（temple1571.js）。鐘が鳴ると守りが警戒する（57章）
// 地形：terrain_hiei.js（国土地理院の標高。宇佐山の志賀の陣と同じ広域の切り出し）。建物と道：castles/hiei1571.js。
// ======================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lookParts } from './units.js';
import { naginata } from './humans.js';
import { sakamogi, palisade, paintGeo, jinmaku, stoneStepGeo, solidCircle, solidSeg, solidRect, stairUV, K0102DAN, stairCurbGeo } from './props.js';
import { flagTexture } from './textures.js';
import { RANKS } from './state.js';
import { sightPoint, sightScreenUnit } from './battle_sight.js';
import { goalsTick } from './hud_goals.js';
import { battleEvent, EVENT_FIRE_START } from './battle_events.js';
import { runnerBlocked } from './denrei.js';
import { enemyGroup, allyGroup, nm, unitPos, k712March } from './bhelp.js';
import { gone } from './b_inabayama.js';
import { Garan, makeTempleFire } from './temple1571.js';
import { P, PATHS, BUILDINGS, VALLEYS, TERRACES, TEMP_DEFENSES, pathById, pathPoint, height, onFlat } from './castles/hiei1571.js';
// 15分の構成（kaito 11/8 夜・docs/oda15_plan_1108.md の 12）：段の中身は hieizan/ の一段一ファイル
import * as SAKA from './hieizan/sakamoto.js';   // 0〜3分：坂本の湖岸から三塔を見上げ、里坊の僧兵を退ける
import { HK, KANE } from './hieizan/kane.js';   // 1/02 競4-2：⑤ 横川の鐘の綱を切る（?k0102hk=0 で前）
import * as SAITO from './hieizan/saito.js';     // 6〜15分：西塔の鐘・西塔・横川（もとの続きに時の保険）
import { hieiSpeech, hieiGaranLook, hieiGroundFoot, hieiTimberGrain, hieiRoomMaterial, rinboTexture } from './b_hieizan.js';
import { dressStage } from './stage_dress.js';
import { nakaRoomAt } from './naka.js';
import { interiorWaypoint, HIEI_NAIJIN_POST_SETBACK } from './interior_layouts.js';
import { FL, addDeck, addRamp, groundAt } from './floors.js';
import { contactLitter } from './army_ground.js';
import { dressSlope } from './terrain_slope.js';
import { drawGroundAt } from './render_camera.js';
import { barkTex } from './nature.js';
import { distToPolyline } from './world.js';
import { makeRockTraps } from './siege_rocks.js';
import { fireVolley } from './fire_volley.js';
import { realCapOf } from './device_tier.js';
import { tedoMemCap } from './tedorigawa/yasumi.js';   // K659 携帯の本物の兵の間引き（共通・上限を越える時だけ）
import { FUJIN } from './fujin_layout.js';
import { isEn, addEn } from './i18n.js';
import { hieiNearFire } from './hieizan/near_fire.js';   // おかしい所 408：携帯の視野に火と煙を（?k408=0 で前）
// 11/30 クラウドか（K659）：携帯で始めの三十五秒が 257〜274（上限250）＝三秒ごとに外しても、布陣の表が本人の八十m 内の備を上限＋12 まで立て直していた
//   → 田野・伊賀と同じく携帯だけ表の空きを十五引く（パソコンは tRoomPC 0＝今まで通り）
if (FUJIN.hieizan) Object.assign(FUJIN.hieizan, { tRoom: -15, tRoomPC: 0 });
const G1226OD = !/[?&]g1226od=0/.test(globalThis.location?.search || '');   // 12/26 途中から続ける の直し（JPjoy）
const K1211_413 = typeof location === 'undefined' || !/[?&]k1211_413=0(&|$)/.test(location.search);
const K1211_7 = typeof location === 'undefined' || !/[?&]k1211_7=0(&|$)/.test(location.search);

const hi = (rt) => !rt.G.lord && (rt.G.rank || 0) >= 4;
const hieiCallerReady = (u) => hieiReady(u);
function hieiCaller(group) {
  if (!group || group.routed) return null;
  for (const u of group.units) if (hieiCallerReady(u)) return u;
  return null;
}
// 鬨は戦える兵の位置から。声を出せない隊なら札と台詞も出さない。
function hieiVoice(rt, name, at, vol) {
  rt.army.playFar(name, at, vol);
  // 敵の声の到着と余韻を聞いてから次の下知を返す。緊急の退きは待たせない。
  const d = rt.distTo(at);
  rt.flags.hieiSignalUntil = Math.max(rt.flags.hieiSignalUntil || 0, rt.t + 3.2 + (d < 25 ? 0 : d / 340));
}
function hieiCry(rt, group, name, vol) {
  const caller = hieiCaller(group);
  if (!caller) return false;
  hieiVoice(rt, name, caller.pos, vol);
  return true;
}
// 光秀が倒れた時は、戦える供か先手が合図と鬨を引き継ぐ。
function hieiAllyCaller(rt) {
  const F = rt.flags;
  let caller = hieiCallerReady(F.akeU) && !F.command.routed ? F.akeU : null;
  if (!caller) for (const g of [F.command, F.akechi, F.teppo]) {
    caller = hieiCaller(g);
    if (caller) break;
  }
  // 先手まで崩れた時も、後続の伝令か本人が合図を引き継ぐ。
  if (!caller) for (const g of [...(F.oda || []), ...rt.squadGroups]) {
    caller = hieiCaller(g);
    if (caller) break;
  }
  if (!caller && hieiCallerReady(rt.player.u)) caller = rt.player.u;
  return caller;
}
function hieiSignal(rt, kind) {
  const F = rt.flags, caller = hieiAllyCaller(rt);
  if (caller) {
    rt.army.playFar('sig_' + kind, caller.pos, 0.85);
    // 共通の合図は最短でも八秒間隔。集合の二声目と退きの最後の鉦の余韻も残す。
    // 早く次を頼むと、札と下知だけ出て音が間引かれてしまう。
    const d = rt.distTo(caller.pos), tail = kind === 'kakari' ? 11 : kind === 'nobiki' ? 9.5 : 8;
    F.hieiSignalUntil = Math.max(F.hieiSignalUntil || 0, rt.t + tail + (d < 25 ? 0 : d / 340));
  }
}
// 合図は光秀の現在地から。敵を「退ける」任務を、味方の退却と取り違えない。
// 音は共通の合成音を使い、場面が変わる時だけ鳴らす。
function hieiOrder(rt, kind, id, text, cue, line, onDelivered = null) {
  // 組が崩れて退き始めたら、段の切り替わりで進みの音と下知を重ねない。
  if (id === 'main' && rt.flags.dangerAt !== undefined) return;
  // 退きから立ち直った時の集合予約より、新しい区域の下知を優先する。
  const F = rt.flags, step = F.step;
  const orderNo = F.hieiOrderNo = (F.hieiOrderNo || 0) + 1;
  const o = rt.obj(id, text, 'main', true);
  // 務めを終えた帰陣だけは、直前の合図の余韻を待つ。敗走の退きは待たせない。
  const closingWait = kind === 'nobiki' && F.dangerAt === undefined
    ? Math.max(0, (F.hieiSignalUntil || 0) - rt.t) : 0;
  // 任務と兵の移動はすぐ切り替え、音・合図の札・下知だけを一緒に届ける。
  // 退きは緊急なので待たせない。待つ間に次の区域や退却へ移れば予約を捨てる。
  const deliver = () => {
    if (kind !== 'nobiki') {
      if (F.ending || rt.over || F.dangerAt !== undefined || F.step !== step || F.hieiOrderNo !== orderNo || !rt.player.u.alive) return;
      const wait = (F.hieiSignalUntil || 0) - rt.t;
      if (wait > 0) { rt.after(wait, deliver); return; }
    }
    // 直前の敵の早鐘・伏兵の声も残し、味方の合図と並べて読めるようにする。
    const enemyCue = rt.t - (o.hieiEnemyCueT ?? -Infinity) < 30 ? o.hieiEnemyCue : '';
    o.hieiAllyCue = cue; o.hieiAllyCueT = rt.t;
    o.cue = enemyCue ? `${cue}／${enemyCue}` : cue; o.cueT = rt.t;
    // 半数割れで既に鳴らした退き太鼓を、十秒後の終幕で繰り返さない。
    if (kind !== 'nobiki' || rt.flags.dangerAt === undefined) hieiSignal(rt, kind);
    // 合図の下知を、前の区域の会話の後ろで待たせない。
    rt._sayGate = rt.t;
    rt.hud.subQ.length = 0; rt.hud.subT = 0;
    rt.say('明智光秀', line, 4);
    // 合図が延期された分だけ鬨も遅らせる。前の下知の予約からは声を出さない。
    if (kind === 'kakari') {
      // 早打ちの途中で声を重ねず、法螺と最後の大太鼓が届いてから鬨を返す。
      const cry = () => {
        if (F.ending || rt.over || F.dangerAt !== undefined || F.step !== step || F.hieiOrderNo !== orderNo || !rt.player.u.alive) return;
        const wait = (F.hieiSignalUntil || 0) - rt.t;
        if (wait > 0) { rt.after(wait, cry); return; }
        // 先手が崩れても、法螺を引き継いだ供や後続が鬨を返す。
        // 待つ間に倒れる兵もいるので、鳴らす時点で出どころを選び直す。
        const caller = hieiCaller(F.akechi) || hieiAllyCaller(rt);
        if (caller) hieiVoice(rt, 'toki', caller.pos, 0.75);
      };
      rt.after(Math.max(0, (F.hieiSignalUntil || 0) - rt.t), cry);
    }
    if (onDelivered) onDelivered();
  };
  if (closingWait > 0) rt.after(closingWait, deliver); else deliver();
  return closingWait;
}
// 敵の合図は下知と区別し、今の任務に添える。音源は鐘楼の位置を使う。
function hieiEnemyCue(rt, cue) {
  // 鐘や鬨の説明を前の区域の会話待ちにしない。緊急の退きの下知は残す。
  if (rt.flags.dangerAt === undefined) {
    rt._sayGate = rt.t;
    rt.hud.subQ.length = 0; rt.hud.subT = 0;
  }
  const o = rt.objectives.find((o) => o.id === 'main' && !o.state);
  if (!o) return;
  const allyCue = rt.t - (o.hieiAllyCueT ?? -Infinity) < 30 ? o.hieiAllyCue : '';
  o.hieiEnemyCue = cue; o.hieiEnemyCueT = rt.t;
  o.cue = allyCue ? `${allyCue}／${cue}` : cue; o.cueT = rt.t;
}
function hieiAlarm(rt, rec) {
  if (!rec || rec.state === 2) return false;
  // 鐘の中心は床から二・六メートル。音の経路が足す一・五メートルを差し引く。
  rec.bellAt.y = rec.y0 + 1.1;
  rt.army.playFar('bellRapid', rec.bellAt, 0.85);
  const d = rt.distTo(rec.bellAt);
  rt.flags.hieiSignalUntil = Math.max(rt.flags.hieiSignalUntil || 0, rt.t + 7.5 + (d < 25 ? 0 : d / 340));
  return true;
}
// 谷に溜まる霧（kaito 11/10「山の感じ」docs/kaito_hiei_mountain_1110.md）：本人より低い谷筋にだけ、大きく薄い靄を寝かせて置く。
// 尾根の道から見下ろすと、谷が白く沈んで奥行きが出る。既存の靄（mistVeil）の空きを使い、形・材質・描く回数は増やさない。
let hieiMistT = 0;
function hieiValleyMist(rt, dt) {
  const W = rt.world, M = W?.mistVeil, u = rt.player?.u;
  if (!M || !u || (hieiMistT -= dt) > 0) return;
  hieiMistT = 0.6;
  let n = 0;
  for (const p of M.list) if (p.hieiValley) n++;
  if (n >= 9 || M.list.length >= M.CAP - 2) return;
  const fade = rt.t < 300 ? 1 : Math.max(0.45, 1 - (rt.t - 300) / 400);
  for (let tries = 0; tries < 6; tries++) {
    const a = Math.random() * Math.PI * 2, r = 22 + Math.random() * 70;
    const x = u.pos.x + Math.cos(a) * r, z = u.pos.z + Math.sin(a) * r;
    if (x > 120 || W.heightAt(x, z) > u.pos.y - 3 || W.onRoad(x, z) || onFlat(x, z)) continue;
    const p = M.spare.pop() || {};
    for (const k in p) delete p[k];
    // 11/14 クラウドし（K110 霧）：尾根から見下ろすと、谷の霧が二十余mの白い塊の玉に見え、煙と変わらなかった。
    //   深い谷（本人より八m下）ほど広く薄く寝かせ、谷底に溜まる層に見せる（粒の数・形・材質は同じ）。
    const deep = Math.min(1, Math.max(0, (u.pos.y - W.heightAt(x, z) - 3) / 12));
    Object.assign(p, { x, z, t: 0, life: 55 + Math.random() * 30, s0: 26 + deep * 16 + Math.random() * 8, s1: 40 + deep * 22 + Math.random() * 10,
      a: (0.2 - deep * 0.07) * fade, rise: 0, fin: 0.12, hieiValley: 1, cy: NaN });   // 12/30 Kaito：消した cy を「まだ姿を求めていない」の NaN に戻す（world_haze.js flowVeil）
    M.list.push(p);
    return;
  }
}
// 姿：僧兵（裹頭・袈裟・薙刀）／武装した神人・里の者／武装した山の衆／織田
// K110（kaito 11/10 夜「山岳戦の感じがしない・綺麗すぎる」docs/kaito_hiei_mountain_1110.md）：
// 測ると山道（本坂より上・東塔・西塔・横川）の 30m 内の木は 0〜15 本で、杉林でなく疎らな野だった。
// 山の道の両脇 9〜15m に杉の小さな株を十一歩ごとに置き、道を杉の木立の間の切り通しにする。
// 道・平場（堂の段）・川の空きは clearGroves の確かめに任せる。携帯は株を減らす（形と材質は林と共用）。
function hieiPathCedars() {
  const out = [], step = 11, n = MEM_TIGHT ? 2 : 3;
  let k = 0;
  for (const p of PATHS) {
    if (p.id === 'sakamoto' || p.id === 'hiyoshi') continue;   // 里と日吉社は林にしない
    for (let i = 0; i + 1 < p.pts.length; i++) {
      const [x0, z0] = p.pts[i], [x1, z1] = p.pts[i + 1], L = Math.hypot(x1 - x0, z1 - z0);
      if (L < 1) continue;
      const nx = -(z1 - z0) / L, nz = (x1 - x0) / L;
      for (let d = 0; d < L; d += step) {
        const x = x0 + (x1 - x0) * d / L, z = z0 + (z1 - z0) * d / L;
        if (x > 100) continue;                                    // 麓の里坊の辺りは既存の並木
        for (const side of [-1, 1]) {
          const j = Math.sin(++k * 12.9898) * 43758.5453 % 1, off = 9 + Math.abs(j) * 6;
          out.push({ x: x + nx * off * side, z: z + nz * off * side, r: 3.5, n, kind: 'sugi' });
          // 11/14 iMac三：本坂は二列目（道から17〜26m）も杉の株にし、見上げた山腹を林の奥行きにする（禿げた草の丘に見えた）。
          //   足した分は下の trees を百本減らして相殺する（描く本数を増やさない）。
          if (p.id === 'honzaka') { const off2 = 17 + Math.abs(j * 7.31 % 1) * 9; out.push({ x: x + nx * off2 * side, z: z + nz * off2 * side, r: 4, n, kind: 'sugi' }); }
        }
      }
    }
  }
  return out;
}
// 11/14 iMac三（K110 森の厚み）：iPhone 横の写真で、本坂から見上げた山腹が草の禿げた丘に見えた。
// 木の本数（trees・slopeTrees）は変えず、山道から五十mより遠い、遊ぶ人が通らない奥の山の木を減らす。
// 減った分は同じ数まで置き直されるので、登る道から見える山腹の杉林が厚くなる（描く本数は同じ＝携帯の重さは増えない）。
// 遠い山肌は地面の杉林の色（slopeForest）が受け持つ。八mの升で一度だけ測って覚える。
let HIEI_WOOD = null;
function hieiWoodNear(x, z) {
  if (!HIEI_WOOD) {
    const C = 8, N = 64, g = new Uint8Array(N * N), segs = [];
    for (const p of PATHS) if (p.id !== 'sakamoto' && p.id !== 'hiyoshi') for (let i = 1; i < p.pts.length; i++) segs.push([p.pts[i - 1], p.pts[i]]);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const cx = (i - N / 2 + 0.5) * C, cz = (j - N / 2 + 0.5) * C;
      let d = Infinity;
      for (const [a, b] of segs) {
        const dx = b[0] - a[0], dz = b[1] - a[1];
        const t = Math.max(0, Math.min(1, ((cx - a[0]) * dx + (cz - a[1]) * dz) / (dx * dx + dz * dz || 1)));
        d = Math.min(d, Math.hypot(cx - a[0] - dx * t, cz - a[1] - dz * t));
      }
      g[i * N + j] = d < 50 ? 1 : 0;
    }
    HIEI_WOOD = { C, N, g };
  }
  const { C, N, g } = HIEI_WOOD, i = Math.floor(x / C + N / 2), j = Math.floor(z / C + N / 2);
  return i < 0 || j < 0 || i >= N || j >= N ? 0 : g[i * N + j];
}
// K291：『家紋・旗・馬印』の本願寺の六字名号を延暦寺へ流用せず、未確認の紋も付けない。
const SOHEI = { sohei: 1, armor: 0x2a2622, lace: 0xcfc7b4, cloth: 0xd8d2c2, hat: 'hachimaki', flag: null, mon: null };
// 11/13 K109-7（kaito 11/9「僧兵が兜の侍・ヒゲの侍・鉄砲兵になっている。僧兵は裹頭・薙刀で、鉄砲は持たせない」）：
//   神人・山の衆も裹頭の僧兵の姿にそろえ（色だけ少し変える）、兜・陣笠と鉄砲を外す（鉄砲は弓へ）。
const LAY = { sohei: 1, flag: null, hat: 'hachimaki', armor: 0x4a4034, lace: 0xb19a65, cloth: 0xcfc6b2, haori: null, mon: null };
const REM = { sohei: 1, flag: null, hat: 'hachimaki', armor: 0x3c362e, lace: 0xbdb39c, cloth: 0xd2cbb9, haori: null, mon: null };
// 坂本から見上げる東塔（根本中堂と大講堂の間の屋根の高さ）
// 世界の地形は視点から百四十歩までしか描かない（terrain_view.js）。坂本からは二百歩余りで、
// 尾根の先の伽藍の地面が切れて空に浮く。見上げの間だけ、本坂の上の空（百三十歩手前）から見せる。
const VISTA = { x: -52, z: -18, up: 10, eye: new THREE.Vector3(84, 58, 12), at: new THREE.Vector3(-36, 63, -12), zoom: 1.25 };
// 本坂の寄せ手は明智の手。水色桔梗は伝わる旗印を用いた復元で、当日の実物は未確認。
// 福知山市の紹介資料：https://www.city.fukuchiyama.lg.jp/uploaded/attachment/13053.pdf
// 本の足軽写真：黒茶の漆胴・紺の小袖・生成りの威糸。形と材質は共通の物を使う。
// 背の旗は水色を使わず織田の黄の地に（10/29：味方に水色・藍を写さない決まり。桔梗の紋は具足に残す）。
const ODA = { flag: 'oda', armor: 0x302723, cloth: 0x202f39, lace: 0xc7bea6, mon: 'akechi', haori: null };
// 足軽の低い陣笠を使い、将も陣羽織を重ねない。兵数・形の数は増やさない。
const K1749HZ_OFF = /[?&]k1749hz=0(&|$)/.test(globalThis.location?.search || '');
const monkSpec = (s) => {
  const { hat, ...o } = s.o || {};
  return { ...s, type: s.type === 'gun' ? 'bow' : s.type, o: { ...(s.type === 'samurai' && !o.weapon ? { ...o, weapon: 'spear' } : o), noGun: true } };
};
const dress = (list, lk) => list.map((s0) => { const s = lk.sohei ? monkSpec(s0) : s0; return { ...s, o: { ...(s.o?.name ? { flag: lk.flag } : lk),
  ...(lk === ODA && s.type === 'ashigaru' ? { hat: 'jingasa_n' } : {}), ...(s.o || {}), haori: null } }; });

// 坂本の通り・日吉社の参道から本坂と文殊楼まで約一メートルの格子へ。
// 開戦直後の石段や里坊脇も、幅三メートルの道を粗い面で潰さない。
// 外周一升で元の地面につなぎ、描く面と足・石段・案内の高さを同じ補間で読む。
function hieiRoadGround(W) {
  const source = W.terrain.geometry, step = W.step, divisions = 3;
  const cols = Math.round(W.half * 2 / step), stride = cols + 1;
  const i0 = Math.floor((W.half - 36) / step), i1 = Math.ceil((W.half + 176) / step);
  const j0 = Math.floor((W.half - 34) / step), j1 = Math.ceil((W.half + 24) / step);
  const x0 = -W.half + i0 * step, z0 = -W.half + j0 * step;
  const nx = (i1 - i0) * divisions, nz = (j1 - j0) * divisions, cell = step / divisions;
  const width = nx * cell, depth = nz * cell, coarseHeight = W.heightAt.bind(W);
  const geo = new THREE.PlaneGeometry(width, depth, nx, nz);
  geo.rotateX(-Math.PI / 2); geo.translate(x0 + width / 2, 0, z0 + depth / 2);
  const pos = geo.attributes.position, heights = new Float32Array(pos.count);
  const attrs = Object.entries(source.attributes).filter(([name]) => name !== 'position' && name !== 'normal');
  for (const [name, attr] of attrs) geo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(pos.count * attr.itemSize), attr.itemSize));
  // 細かい高さを先に全部読み、道・平場の外（法面と尾根）だけを二度ならす。
  //   元の高さは平場の重みの継ぎ目で三角の峰が並び、稜線が鋸の歯に見えた（10/28）。道・石段・平場の高さは変えない
  const fineH = new Float32Array(pos.count), soft = new Uint8Array(pos.count);
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const k = j * (nx + 1) + i, x = x0 + i * cell, z = z0 + j * cell;
    let fine = height(x, z);
    // 坂本まで細分する時も、大宮川の川底を元の地形で埋め戻さない。
    // この戦の小川には浅瀬の指定がなく、世界と同じ断面で掘る。
    for (const st of W.def.streams || []) {
      const d = distToPolyline(x, z, st.pts);
      if (d < st.w * 2) fine -= st.depth * Math.pow(1 - d / (st.w * 2), 1.5);
    }
    fineH[k] = fine;
    // 平場・道の内側（四方二メートルまで平場）だけ残し、縁の峰と法面をならす
    soft[k] = onFlat(x, z) && onFlat(x + 2, z) && onFlat(x - 2, z) && onFlat(x, z + 2) && onFlat(x, z - 2) ? 0 : 1;
  }
  const fineRaw = fineH.slice();
  for (let pass = 0; pass < 14; pass++) {   // 五〜十メートルの峰までならす（設営時だけ）
    const prev = fineH.slice();
    for (let j = 1; j < nz; j++) for (let i = 1; i < nx; i++) {
      const k = j * (nx + 1) + i;
      if (!soft[k]) continue;
      fineH[k] = prev[k] * 0.4 + (prev[k - 1] + prev[k + 1] + prev[k - nx - 1] + prev[k + nx + 1]) * 0.15;
    }
  }
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const k = j * (nx + 1) + i, x = x0 + i * cell, z = z0 + j * cell;
    const rim = Math.max(0, Math.min(1, i / divisions, (nx - i) / divisions, j / divisions, (nz - j) / divisions));
    // ならす幅は峰の角を丸める七十センチまで。法の高さ・石段の脇の土は大きく動かさない
    const raw = fineRaw[k], fine = raw + Math.max(-0.7, Math.min(0.7, fineH[k] - raw));
    const base = coarseHeight(x, z), y = base + (fine - base) * rim * rim * (3 - 2 * rim);
    heights[k] = y; pos.setXYZ(k, x, y, z);
    const ci = Math.min(cols - 1, i0 + Math.floor(i / divisions)), cj = Math.min(cols - 1, j0 + Math.floor(j / divisions));
    const tx = i0 + i / divisions - ci, tz = j0 + j / divisions - cj, a = cj * stride + ci;
    for (const [name, attr] of attrs) {
      const target = geo.attributes[name].array, n = attr.itemSize, values = attr.array;
      for (let c = 0; c < n; c++) {
        const A = values[a * n + c], B = values[(a + 1) * n + c], C = values[(a + stride) * n + c], D = values[(a + stride + 1) * n + c];
        target[k * n + c] = tx + tz <= 1 ? A + (B - A) * tx + (C - A) * tz : D + (C - D) * (1 - tx) + (B - D) * (1 - tz);
      }
    }
  }
  const indices = [], old = source.index.array;
  for (let k = 0; k < old.length; k += 3) {
    const a = old[k], b = old[k + 1], c = old[k + 2];
    const i = ((a % stride) + (b % stride) + (c % stride)) / 3;
    const j = (Math.floor(a / stride) + Math.floor(b / stride) + Math.floor(c / stride)) / 3;
    if (i <= i0 || i >= i1 || j <= j0 || j >= j1) indices.push(a, b, c);
  }
  source.setIndex(indices);
  geo.computeVertexNormals(); geo.computeBoundingSphere();
  // 細かい坂も本体の地面へつなぐ。別の面のままだと、描く直前の足場検査に
  // 坂だけが載らず、視点が切岸へ入る。追加の材質や描画は作らない。
  W.terrain.geometry = mergeGeometries([source, geo]);
  W.terrain.geometry.computeBoundingSphere();
  source.dispose(); geo.dispose();
  W.heightAt = function (x, z) {
    if (x <= x0 || x >= x0 + width || z <= z0 || z >= z0 + depth) return coarseHeight(x, z);
    const fx = (x - x0) / cell, fz = (z - z0) / cell, i = Math.min(nx - 1, Math.floor(fx)), j = Math.min(nz - 1, Math.floor(fz));
    const tx = fx - i, tz = fz - j, a = j * (nx + 1) + i;
    const A = heights[a], B = heights[a + 1], C = heights[a + nx + 1], D = heights[a + nx + 2];
    return tx + tz <= 1 ? A + (B - A) * tx + (C - A) * tz : D + (C - D) * (1 - tx) + (B - D) * (1 - tz);
  };
}

// 本坂の両脇の斜面を杉林の林床にする（10/28）。上から貼った草と土の絵は急な面で縦に伸び、
// 黄土色の汚れに見えた。三方向から世界の座標で貼り、落ち葉の茶・杉の赤い枯れ葉・羊歯と笹の下草・苔を斑に置く。
// 既存の絵（tMacro）だけを読み、面・描く回数・材質は増やさない。踏み跡（wear）の上と遠い山肌は元のまま。
// 置き場の写真（Poly Haven の CC0。docs/CREDITS.md）を一度だけ読み、読めたら done へ渡す。外へは取りに行かない。
function hieiPhotos(names, done) {
  const imgs = names.map((n) => { const im = new Image(); im.src = new URL('../assets/tex/' + n, import.meta.url).href; return im; });
  Promise.all(imgs.map((im) => im.decode())).then(() => done(imgs)).catch(() => {});
}
const hieiLin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
// 林床の写真：濡れた黒土（Brown Mud 02）に、踏まれた土の細かな粒（Park Dirt の濃淡）を重ねた一枚。
// 色は下の林床の色に掛ける比（写真÷平均）だけを使うので、明るさは今のまま、にじんだ模様が写真の粒になる。
function hieiFloorPhoto(u) {
  hieiPhotos(['ground_mud.jpg', 'ground_d_soil.jpg'], ([mud, soil]) => {
    const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N;
    const g = cv.getContext('2d');
    g.drawImage(mud, 0, 0, N, N);
    g.globalCompositeOperation = 'overlay'; g.globalAlpha = .55; g.drawImage(soil, 0, 0, N, N);
    const d = g.getImageData(0, 0, N, N).data, m = [0, 0, 0];
    for (let i = 0; i < d.length; i += 64) for (let k = 0; k < 3; k++) m[k] += hieiLin(d[i + k]);
    const n = d.length / 64;
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    u.hieiFloorMean.value.set(m[0] / n, m[1] / n, m[2] / n); u.hieiFloorTex.value = t;
  });
}
function hieiSugiFloor(mat) {
  const compile = mat.onBeforeCompile, key = mat.customProgramCacheKey;
  const gray = Object.assign(new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1), { needsUpdate: true });
  const U = { hieiFloorTex: { value: gray }, hieiFloorMean: { value: new THREE.Vector3(1, 1, 1) } };
  U.hieiFloorMean.value.setScalar(hieiLin(128));
  hieiFloorPhoto(U);
  mat.onBeforeCompile = (sh, renderer) => {
    compile.call(mat, sh, renderer);
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = 'uniform sampler2D hieiFloorTex; uniform vec3 hieiFloorMean;\n' + sh.fragmentShader.replace('col *= mix(0.94, 1.3, macro);', `{
      vec3 sw = pow(mix(abs(normalize(vWN)), abs(gN), 0.6), vec3(4.0)); sw /= (sw.x + sw.y + sw.z);
      #define SFT(sc, off) (texture2D(tMacro, vWP.zy * (sc) + (off)).r * sw.x + texture2D(tMacro, vWP.xy * (sc) + (off)).r * sw.z + texture2D(tMacro, vWP.xz * (sc) + (off)).r * sw.y)
      float s1 = SFT(0.11, 0.21), s2 = SFT(0.37, 0.57), s3 = SFT(1.45, 0.09);
      // 林床：濡れた黒土と、赤茶の杉の枯れ葉の吹き溜まり
      vec3 litter = mix(vec3(0.085, 0.07, 0.05), vec3(0.18, 0.11, 0.06), smoothstep(0.38, 0.7, s2 * 0.6 + s3 * 0.4));
      litter *= mix(0.78, 1.15, s3);
      // 羊歯と笹の下草：大きな斑の中に細かな葉の明暗
      float fern = smoothstep(0.5, 0.66, s1 * 0.65 + s2 * 0.35) * (1.0 - smoothstep(0.62, 0.9, slopeGrade));
      vec3 fernC = mix(vec3(0.07, 0.11, 0.04), vec3(0.17, 0.23, 0.08), smoothstep(0.35, 0.75, s3));
      litter = mix(litter, fernC, fern * mix(0.55, 0.95, s3));
      // 根と石の際の苔
      float sMoss = smoothstep(0.56, 0.68, s2) * (1.0 - fern);
      litter = mix(litter, vec3(0.09, 0.13, 0.045), sMoss * 0.7);
      // 写真の粒（二つの縮尺で繰り返しを崩す）。土の割れ・小石・落ち葉の陰が足元から十数歩先まで写る。
      #define HFP(sc, off) (texture2D(hieiFloorTex, vWP.zy * (sc) + (off)).rgb * sw.x + texture2D(hieiFloorTex, vWP.xy * (sc) + (off)).rgb * sw.z + texture2D(hieiFloorTex, vWP.xz * (sc) + (off)).rgb * sw.y)
      vec3 fph = (HFP(0.3, 0.0) * 0.6 + HFP(0.085, 0.33) * 0.4) / max(hieiFloorMean, vec3(0.002));
      float fpl = dot(fph, vec3(0.333));
      // 粒を少し強め、遠目でも土の割れと小石の陰が残るように
      litter *= clamp(pow(mix(vec3(fpl), fph, 0.5), vec3(1.5)), 0.25, 2.6);
      // 杉の赤茶の枯れ葉：写真の明るい粒に沿って散らす（斑の大きなにじみでなく、細かな葉の点）
      float needle = smoothstep(1.15, 1.6, fpl) * smoothstep(0.3, 0.6, s2) * (1.0 - fern);
      litter = mix(litter, vec3(0.26, 0.12, 0.05) * fpl, needle * 0.7);
      // 11/14 iMac八（K110「綺麗すぎる」）：同じ斑（読みは増やさない）で、杉の梢の陰の暗い溜まりと湿った苔、
      //   急な所の崩れた赤土の筋（雨で削れた肌）を足す。明るい枯れ草の丘の一色に見えないように。
      float canopy = smoothstep(0.38, 0.66, s1 * 0.55 + s2 * 0.45);
      litter *= mix(0.9, 0.45, canopy);
      litter = mix(litter, vec3(0.05, 0.085, 0.03) * mix(0.8, 1.3, s3), canopy * smoothstep(0.45, 0.6, s3) * (1.0 - fern) * 0.55);
      float scar = smoothstep(0.28, 0.5, slopeGrade) * smoothstep(0.6, 0.74, s1 * 0.5 + s3 * 0.5) * (1.0 - fern);
      litter = mix(litter, vec3(0.3, 0.17, 0.09) * mix(0.75, 1.15, fpl), scar * 0.75);
      #undef HFP
      // 11/14 iMac八：緩い山腹（本坂中腹の丘・石段の脇）も林床に。もとの 0.02〜0.12 では十数度の坂が草の丘のまま残った。
      //   造成した平場（ほぼ水平）と坂本の里（x 126 より東）は元の地面のまま。
      float sfK = max(smoothstep(0.02, 0.12, slopeGrade), smoothstep(0.004, 0.03, slopeGrade) * (1.0 - smoothstep(118.0, 128.0, vWP.x)))
        * (1.0 - smoothstep(0.2, 0.75, wear))
        * (1.0 - smoothstep(60.0, 140.0, soilViewDistance)) * (1.0 - surfaceWater);
      col = mix(col, litter, sfK * 0.95);
      #undef SFT
    }
    col *= mix(0.94, 1.3, macro);`);
  };
  mat.customProgramCacheKey = () => key.call(mat) + '|hieiSugiFloor3';
  mat.needsUpdate = true;
}

// 粗い遠景の端を戦場の境へ寄せる。坂本の切り土を遠景の面で覆わない。
// 設営時だけ頂点を動かし、足場・兵・面数・材質は変えない。
function hieiFarBoundary(W) {
  const geo = W.farLand?.geometry;
  if (!geo) return;
  const pos = geo.attributes.position, half = W.half;
  let edgeX = 0, edgeZ = 0;
  for (let i = 0; i < pos.count; i++) {
    const x = Math.abs(pos.getX(i)), z = Math.abs(pos.getZ(i));
    if (x <= half) edgeX = Math.max(edgeX, x);
    if (z <= half) edgeZ = Math.max(edgeZ, z);
  }
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const nx = Math.abs(Math.abs(x) - edgeX) < .001 ? Math.sign(x) * half : x;
    const nz = Math.abs(Math.abs(z) - edgeZ) < .001 ? Math.sign(z) * half : z;
    if (nx !== x || nz !== z) pos.setXYZ(i, nx, W.farH(nx, nz), nz);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals(); geo.computeBoundingSphere();
}

// 本の野戦兵器の丸木・横桟・縄と、清洲の板囲いを手本にした推定の景色。
// 城の櫓は置かず、坂本の道外に小さな荷場。本坂には暮らしの跡だけを置く。
// すべて設営時に既存の伽藍へ焼き込み、更新・透過材質・光源を増やさない。
function hieiCampaignScenery(G, W) {
  const box = new THREE.BoxGeometry(1, 1, 1);
  const pole = new THREE.CylinderGeometry(1, 1, 1, 6);
  const ring = new THREE.TorusGeometry(1, .045, 3, 8);
  const turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const direction = new THREE.Vector3();
  const record = (id, x, z, w, d, dist) => G.build({
    id, kind: 'landscape', x, z, w, d, dist, lite: true, noBurn: true, hist: 'GAME_C',
  });
  const part = (r, shape, x, y, z, sx, sy, sz, color, rot = 0) => {
    const g = shape.clone(); g.scale(sx, sy, sz); g.rotateY(rot); g.translate(x, y, z);
    G.add(r, 'plain', paintGeo(g, color));
  };
  const beam = (r, ax, ay, az, bx, by, bz, radius, color) => {
    direction.set(bx - ax, by - ay, bz - az);
    const length = direction.length();
    turn.setFromUnitVectors(up, direction.divideScalar(length));
    const g = pole.clone(); g.scale(radius, length, radius); g.applyQuaternion(turn);
    g.translate((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    G.add(r, 'plain', paintGeo(g, color));
  };
  const ground = (r, x, z) => W.heightAt(r.x + x, r.z + z) - r.y0;
  const tie = (r, x, y, z, radius) => {
    for (const dy of [-.045, .045]) {
      const g = ring.clone(); g.scale(radius, radius, radius); g.rotateX(Math.PI / 2);
      g.translate(x, y + dy, z); G.add(r, 'plain', paintGeo(g, 0x968467));
    }
  };
  const camp = record('hiei_roadside_loads', 188, -15, 9, 8, 'sakamoto');
  // 下端を地面に納めた生成りの陣幕。入口は南、先手の通る街道から離す。
  for (const x of [-4, 0, 4]) {
    const y = ground(camp, x, -3);
    beam(camp, x, y - .15, -3, x, y + 2.6, -3, .075, 0x65533c);
    tie(camp, x, y + 2.25, -3, .11);
  }
  for (let i = 0; i < 8; i++) {
    const x = -3.5 + i, y = ground(camp, x, -3);
    part(camp, box, x, y + 1.22, -3, .99, 2.1, .035, i % 3 ? 0xc1b799 : 0xb4aa8e);
    part(camp, box, x, y + .27, -2.97, .98, .18, .04, 0x82755c);
  }
  for (const x of [-4, 4]) {
    const y = ground(camp, x, 0);
    beam(camp, x, y - .15, 0, x, y + 2.4, 0, .075, 0x65533c);
    part(camp, box, x, y + 1.2, -1.5, .035, 2.05, 3, 0xbab092);
    // 小さな幟の反りは形に固定。文字を入れず、生成りの地に墨の桔梗だけ（味方に水色を使わない。10/29）。
    beam(camp, x, y, 0, x, y + 4.3, 0, .035, 0x6c6045);
    beam(camp, x, y + 4.15, 0, x + .76, y + 4.15, 0, .025, 0x6c6045);
    const cloth = new THREE.BoxGeometry(.7, 1.9, .025, 1, 5, 1);
    const pos = cloth.attributes.position;
    for (let j = 0; j < pos.count; j++) pos.setZ(j, pos.getZ(j) + .09 * Math.sin((pos.getY(j) + .95) * 3));
    cloth.computeVertexNormals(); cloth.translate(x + .38, y + 3.18, 0);
    G.add(camp, 'plain', paintGeo(cloth, 0xc4bba4));
    for (const side of [-1, 1]) for (let j = 0; j < 5; j++) {
      const a = j * Math.PI * 2 / 5;
      const petal = pole.clone(); petal.scale(.085, .012, .13); petal.rotateX(Math.PI / 2); petal.rotateZ(-a);
      petal.translate(x + .38 + Math.sin(a) * .1, y + 3.42 + Math.cos(a) * .1, side * .12);
      G.add(camp, 'plain', paintGeo(petal, 0x2c2824));
    }
  }
  // 丸木の片流れ小屋。葦の屋根を細い押縁で留め、奥に俵と薪を納める。
  const roofBase = Math.max(...[-1.5, 1.5].flatMap(x => [-2.3, -.5].map(z => ground(camp, x, z))));
  for (const x of [-1.5, 1.5]) for (const z of [-2.3, -.5]) {
    const y = ground(camp, x, z), h = roofBase + (z < -1 ? 2.1 : 1.6);
    beam(camp, x, y - .12, z, x, h, z, .07, 0x69533b);
    tie(camp, x, h - .15, z, .1);
  }
  for (let i = 0; i < 14; i++) {
    const x = -1.65 + i * .25;
    beam(camp, x, roofBase + 2.2, -2.6, x, roofBase + 1.5, -.2, .13, i % 3 ? 0x867550 : 0xa18e60);
  }
  for (const z of [-2.2, -.5]) {
    const y = roofBase + (z < -1 ? 2.15 : 1.65);
    beam(camp, -1.8, y, z, 1.8, y, z, .045, 0x4e4530);
  }
  for (let i = 0; i < 5; i++) {
    const x = -.9 + (i % 3) * .68, z = -1.5, y = ground(camp, x, z) + .28 + Math.floor(i / 3) * .48;
    part(camp, pole, x, y, z, .27, .65, .27, 0x9c8855, Math.PI / 2);
    tie(camp, x, y, z, .28);
  }
  // 荷車は本の行天橋の台車を手本にした低い板荷台。橋や攻城塔にはしない。
  const cy = ground(camp, 0, 2);
  for (let i = 0; i < 6; i++) part(camp, box, -.65 + i * .26, cy + .63, 2, .245, .1, 1.9, i % 2 ? 0x766044 : 0x685238);
  beam(camp, -1.2, cy + .44, 2, 1.2, cy + .44, 2, .1, 0x51422e);
  for (const x of [-.98, .98]) {
    const wheel = pole.clone(); wheel.scale(.46, .16, .46); wheel.rotateZ(Math.PI / 2);
    wheel.translate(x, cy + .46, 2); G.add(camp, 'plain', paintGeo(wheel, 0x7f6d4e));
    for (const offset of [-.18, .18]) part(camp, box, x, cy + .46 + offset, 2, .19, .05, .76, 0x514632);
    beam(camp, x * .72, cy + .57, 1.1, x * .72, cy + .72, 4.1, .055, 0x65533b);
  }
  // 荷台の竹束。節と二か所の縄だけを近景で見せる。
  for (let i = 0; i < 9; i++) {
    const x = -.36 + i % 3 * .27, y = cy + .84 + Math.floor(i / 3) * .22;
    beam(camp, x, y, 1.3, x, y, 2.8, .1, i % 2 ? 0x757d4a : 0x939061);
    for (const z of [1.65, 2.4]) {
      const g = ring.clone(); g.scale(.105, .105, .105); g.translate(x, y, z);
      G.add(camp, 'plain', paintGeo(g, 0xb0a27a));
    }
  }
  // 12/6 クラウドか K168：坂本の荷置きの陣幕（奥と東西の三面）・片流れ小屋・荷車が形だけで、兵も本人も素通りしていた。
  //   幕の線に細い当たり、小屋と荷車に箱の当たり（入口の南は空ける・?nok168hieicamp で前）。走り手の道は西の幕の外 1.5m へ
  if (!K168_HC) {
    solidSeg(camp.x - 4, camp.z - 3, camp.x + 4, camp.z - 3, .12);
    for (const x of [-4, 4]) solidSeg(camp.x + x, camp.z - 3, camp.x + x, camp.z, .12);
    solidRect(camp.x, camp.z - 1.4, 3.6, 2.2);
    solidRect(camp.x, camp.z + 2.4, 2.4, 3.2);
  }
  // 僧坊跡の脇に朽ちた板柵と薪。幅のある本道・礎石の中央を空ける。
  const yard = record('hiei_abandoned_yard', 68, -17, 5, 2, 'path');
  for (const x of [-2, 0, 2]) {
    const y = ground(yard, x, 0);
    beam(yard, x, y - .12, 0, x + .08, y + 1.25, 0, .065, 0x635541);
  }
  for (const h of [.45, 1]) beam(yard, -2, ground(yard, -2, 0) + h, 0, 2, ground(yard, 2, 0) + h, 0, .045, 0x77654d);
  if (!K168_HC) solidSeg(yard.x - 2.1, yard.z + .04, yard.x + 2.1, yard.z + .04, .1);   // 12/6 K168：朽ちた板柵も素通りしていた
  for (let i = 0; i < 9; i++) {
    const x = -1.7 + i * .42, y = ground(yard, x, 0);
    part(yard, box, x, y + .62, .08, .3, i === 4 ? .65 : 1.16, .06, i % 3 ? 0x776951 : 0x635943, .04 * (i % 3 - 1));
  }
  for (let i = 0; i < 8; i++) {
    const x = -.6 + (i % 4) * .27, z = 1.1, y = ground(yard, x, z) + .14 + Math.floor(i / 4) * .2;
    beam(yard, x, y, z - .4, x + .08, y, z + .4, .11, i % 2 ? 0x70533b : 0x57422f);
  }
  // 麓の田だけに刈り株を焼き込む。山上に田や城下町を広げない。
  const stubble = record('hiei_harvest_stubble', 184, 0, 12, 84, 'far');
  for (const z of [-38, -28, 28, 38]) for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) {
    const x = -5 + i * 1.4, zz = z - 2.4 + j * 1.5, y = ground(stubble, x, zz);
    part(stubble, box, x, y + .15, zz, .09, .3, .08, i % 3 ? 0xa69552 : 0x817541, .3 * j);
  }
  box.dispose(); pole.dispose(); ring.dispose();
}

const HIEI_TAN_KINDS = new Set(['chudo', 'chumon', 'kairo', 'kodo', 'do', 'romon']);
const HIEI_TAN = new THREE.Color(0xa83e28);
function hieiTan(g) {
  const c = g.attributes.color; if (!c) return;
  if (!g.boundingBox) g.computeBoundingBox();
  const b = g.boundingBox, e = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z].sort((p, q) => p - q);
  if (e[0] < .1 || e[1] > .7 || e[2] < 1.2) return;
  const r = c.getX(0), gg = c.getY(0), bl = c.getZ(0);
  if (!(r < .2 && r > bl * 1.3 && r >= gg)) return;
  for (let i = 0; i < c.count; i++) c.setXYZ(i, HIEI_TAN.r, HIEI_TAN.g, HIEI_TAN.b);
}
// 根本中堂の建具だけを別のまとめへ。木目を実寸で繰り返す。
class HieiHallGaran extends Garan {
  stairs(path, point, o = {}) {
    const rec = { id: 'stairs_' + path.id, kind: 'stairs', hist: 'GAME_C', dist: 'hieiSteps', ranges: [], state: 0, noBurn: true, x: 0, z: 0, w: 1, d: 1 };
    const w = (path.w || 1.6) * 1.8;
    const gradeAt = (s) => {
      if (s < (o.from || 0) || s > Math.min(path.L, o.to ?? path.L)) return 0;
      const q = point(path, Math.max(0, Math.min(path.L, s)));
      const sn = Math.sin(q.dir), cs = Math.cos(q.dir);
      return Math.abs(this.W.heightAt(q.x + sn * .35, q.z + cs * .35)
        - this.W.heightAt(q.x - sn * .35, q.z - cs * .35)) / .7;
    };
    let stride = .4;
    for (let s = o.from || 0; s <= Math.min(path.L, o.to ?? path.L); s += stride) {
      const q = point(path, s);
      // 枝道は本道の切り土と交わるため、断面表と実際の地面が違う。
      // 描く地面で勾配を測り、急な法面を石の梯子で覆わない。
      const sn = Math.sin(q.dir), cs = Math.cos(q.dir);
      const grade = Math.abs(this.W.heightAt(q.x + sn * .35, q.z + cs * .35)
        - this.W.heightAt(q.x - sn * .35, q.z - cs * .35)) / .7;
      stride = Math.max(.16, Math.min(.7, .2 / Math.max(.01, grade)));
      // 踏石の奥行きと同じ間隔で並べる。高さの差で一段飛ばすと、
      // 勾配が変わる所に穴や一本だけの石の列が残る。
      if (grade < (o.minG ?? .3) || grade > .9) continue;
      // 平場の小さな起伏に一、二列だけ石段を作ると、通路を塞ぐ横棒に見える。
      // 三段以上続く坂だけへ置く。道筋と通行の判定は保つ。
      const minGrade = o.minG ?? .3, valid = g => g >= minGrade && g <= .9;
      const before = valid(gradeAt(s - stride)), after = valid(gradeAt(s + stride));
      if (!(before && after || before && valid(gradeAt(s - stride * 2)) || after && valid(gradeAt(s + stride * 2)))) continue;
      const k = Math.round(s * 3), j = ((k * 37) % 7 - 3) / 3;
      // 一段を小ぶりの踏石へ分ける。目地は段ごとにずらし、長い一枚板に見せない。
      // 形は既存の欠け石を使い、設営時に同じ材質の一つの描画へまとめる。
      // 段ごとに石の数を変え（二〜四個）、大小の自然石を混ぜる。同じ数の列は灰の箱の格子に見えた（10/28）。
      // 11/6 fixc1721（kaito 八1・四5）：二〜四個の丸石を並べると「坂にばらまいた石ころ」に見えた。
      //   本坂の石段は横長の野面の段石を一段に一、二枚。段の縁が横に通り、石段と分かるようにする。
      const stones = [], treads = [], count = Math.max(1, Math.ceil(w / 1.7) + ((k * 5) % 2) - 1);
      let vertices = 0;
      const stepW = w * (.99 + j * .007), unitW = stepW / count;
      for (let n = 0; n < count; n++) {
        // 中の目地だけをずらす。両端は道幅を保ち、縦に通った格子を崩す。
        const edge = n => -stepW / 2 + n * unitW + (n > 0 && n < count ? unitW * .24 * Math.sin(k * 2.3 + n * 1.7) : 0);
        const x0 = edge(n), x1 = edge(n + 1), stoneW = x1 - x0, x = (x0 + x1) / 2;
        const left = this.W.heightAt(q.x + x0 * cs, q.z - x0 * sn);
        const right = this.W.heightAt(q.x + x1 * cs, q.z - x1 * sn);
        // 道の端から法面へはみ出す石を縦に引き伸ばさず、土の斜面を残す。
        if (Math.abs(right - left) > stoneW * .65) continue;
        // 欠けとずれを含めても隣の段へ届く奥行きにする。
        // 間隔と同じ奥行きでは石の縁の欠けが全段に横溝を作り、梯子に見える。
        // 坂の変わり目でも上下の踏石を重ね、奥行きの縮みで土の横溝を開けない。
        // 石の間に三〜六センチの目地を空け、湿った土を見せる。
        // 角のある板石でなく、上の丸い野面の自然石（10/29 採点：灰の角ばった箱）。
        const part = hieiStepStone(stoneW - .02 - .012 * (.5 + .5 * Math.sin(k * 3.1 + n * 4.7)), Math.max(.4, stride) * 1.6, k * 7 + n);
        // 色は実際の石ごとに決める。頂点の横位置で区切ると、一つの石の中に
        // 隣の石の色が入り、目地をずらしても長い板の縞に見えてしまう。
        // 石の違いは残し、格子に見えない程度に明暗を付ける（灰の箱の積み重ねに見えた。10/28）。
        const tone = .74 + .36 * (.5 + .5 * Math.sin(k * 3.7 + n * 5.3)) * (.75 + .25 * Math.sin(k * 1.3 + n * 2.9));
        // 自然石：石ごとに花崗岩の灰・錆びた茶・青みの灰を混ぜ、形も少し回して大小を付ける（10/28）。
        const hue = .5 + .5 * Math.sin(k * 5.1 + n * 3.3), warm = Math.max(0, hue - .45) * .9, cool = Math.max(0, .35 - hue) * .7;
        const colors = part.attributes.color;
        // 10/30：明るい灰は日なたで白い丸板に見えた。湿った花崗岩の暗い灰へ下げる。
        for (let v = 0; v < colors.count; v++) colors.setXYZ(v, .42 * tone * (1 + warm * .35 - cool * .12), .39 * tone * (1 + warm * .1), .34 * tone * (1 - warm * .2 + cool * .18));   // 11/15 owner-3：曇りの写真で段石が真っ黒な板に見えた。白い丸板（10/30）と黒の間の中ほどへ
        part.scale(1, 1, .86 + .14 * (.5 + .5 * Math.sin(k * 4.3 + n * 7.9)));
        part.rotateY(.08 * Math.sin(k * 6.1 + n * 2.3));
        part.translate(x, 0, .05 * Math.sin(k * 2.7 + n * 1.9));
        stones.push(part);
        // 石ごとに一枚の天端を保つ。頂点ごとに高さを拾うと、法面の境で
        // 三角形が折れ、踏石が尖った破片になる。横の傾きは水切り程度に抑える。
        const front = this.W.heightAt(q.x + x * cs - stride * .75 * sn, q.z - x * sn - stride * .75 * cs);
        const back = this.W.heightAt(q.x + x * cs + stride * .75 * sn, q.z - x * sn + stride * .75 * cs);
        vertices += part.attributes.position.count;
        treads.push({ end: vertices, x, w: stoneW - .018, zc: .05 * Math.sin(k * 2.7 + n * 1.9), hd: Math.max(.4, stride) * .8,
          y: Math.min(Math.max(front, back) + .015, Math.min(front, back) + .16),
          slope: Math.max(-.06, Math.min(.06, (right - left) / stoneW)) });
        // K1756-71（石段が灰の板）：踏石の奥が土に埋まっていた。見た目の天端だけ、石の四隅の地面の一番高い所の三センチ上へ上げる
        //   （歩く高さの床は前のまま）。?k1756b1=0 で前
        const T = treads[treads.length - 1]; let hi = -Infinity;
        for (const u of [-.5, .5]) for (const v of [-.5, .5]) { const lx = x + u * T.w, lz = v * stride * 1.2; hi = Math.max(hi, this.W.heightAt(q.x + lx * cs + lz * sn, q.z - lx * sn + lz * cs)); }
        // 上げ過ぎると足が石に沈む（四隅の高さのままだと中央値二十四センチ）。石の中ほどの歩く高さの六センチ上まで
        const walk = Math.max(T.y, this.W.heightAt(q.x + x * cs, q.z - x * sn));
        T.vy = K1756B1 ? Math.max(T.y, Math.min(hi + .03, walk + .06)) : T.y;
      }
      if (!stones.length) continue;
      const g = mergeGeometries(stones);
      for (const part of stones) part.dispose();
      const p = g.attributes.position, c = g.attributes.color, normals = g.attributes.normal, uv = g.attributes.uv;
      // 同じ座標には同じ欠けを付け、石の継ぎ目を裂かない。天端は歩く高さを保つ。
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const grain = .5 + .5 * Math.sin(x * 17 + z * 11 + k);
        // 輪郭を数センチずつ欠き、箱の直線を崩す。同じ座標は同じだけ動かし、継ぎ目を裂かない。
        p.setXYZ(i, x + .045 * Math.sin(x * 9.3 + z * 13.1 + k), y + .02 * Math.sin(x * 21 + z * 13 + k), z + .045 * Math.cos(x * 12.7 - z * 7.3 + k));
        const edge = Math.abs(x) > w * .32, top = normals.getY(i) > .5;
        // 端の石は苔が厚く、中の石は目地と縁だけ。側面の上の縁に苔、下は湿った土で暗く。
        const moss = (edge ? Math.max(0, grain - .4) * 1.3 : Math.max(0, grain - .6) * 1.0) * (top ? .8 : y > 0 ? 1.2 : .4);
        const lichen = top ? Math.max(0, Math.sin(x * 31 + z * 23 + k * 1.9) - .75) * 1.2 : 0;   // 白っぽい地衣の点
        // 頂点色は線形の値。灰色をそのまま入れると、画面では白い板になる。
        const shade = (top ? 1 : y > 0 ? .7 : .45) * (.86 + grain * .22);
        const m = Math.min(.85, moss);
        c.setXYZ(i, (c.getX(i) * (1 - m) + .07 * m + lichen * .1) * shade,
          (c.getY(i) * (1 - m) + .1 * m + lichen * .1) * shade,
          (c.getZ(i) * (1 - m) + .035 * m + lichen * .08) * shade);
      }
      // 各石の上り側の高さを天端に使い、前後を地面へ沿わせて斜めの板にしない。
      // 横断方向の傾きは残す。石の底は地中へ埋め、天端を足場にも渡す。
      const angle = q.dir, turnC = Math.cos(angle), turnS = Math.sin(angle);
      // 土の高さだけで歩くと、靴が踏石へ十六センチ沈む。
      // 石ごとの天端を近くの升へ登録する。毎コマ全段を探す坂は増やさない。
      for (const tread of treads) {
        const cx = q.x + tread.x * turnC - .025 * turnS;
        const cz = q.z - tread.x * turnS - .025 * turnC;
        addDeck({ cx, cz, x0: -tread.w / 2, x1: tread.w / 2,
          z0: -stride * .75, z1: stride * .75, rot: angle,
          y: tread.y, pad: 0, name: '比叡の踏石' });
      }
      let stone = 0;
      for (let i = 0; i < p.count; i++) {
        while (i >= treads[stone].end) stone++;
        // 厚さ二十センチの石は原点を挟んで上下十センチ。
        // 上面にも一センチほどの揺らぎがあり、十センチで分けると上面まで地中へ落ちる。
        const top = p.getY(i) > -.03, x = p.getX(i), z = p.getZ(i) - .025; const y0 = p.getY(i);
        const wx = q.x + x * turnC + z * turnS, wz = q.z - x * turnS + z * turnC;
        const y = this.W.heightAt(wx, wz);
        // 造成した道と横の法面が交わる所でも、一段を高い石の壁にしない。
        // 前後を同じ天端にし、坂に沿って曲がった薄板にしない。
        // 高い側は土へ埋め、低い側の出も十六センチまでに抑える。
        const tread = treads[stone].vy + (x - treads[stone].x) * treads[stone].slope;
        // 天端の角を少し落とし、石ごとに傾きと丸みを付ける（歩く高さは数センチの内）。
        // 天端は中ほどだけ歩く高さに置き、縁へ向けて十数センチ丸く落とす（野面石の肩）。縁の下は土へ埋める。
        const T = treads[stone], r = Math.min(1.2, Math.hypot((x - T.x) / (T.w / 2), (z - T.zc + .025) / T.hd));
        const crown = .02 * (.5 + .5 * Math.sin(x * 19 + z * 17 + k * 1.3)) + (K1756B1 ? .035 : .14) * Math.pow(r, 2.4);
        p.setXYZ(i, wx, top ? Math.max(tread - crown, Math.min(y, tread) - .05) : Math.min(y, tread) - .18, wz);
        uv.setXY(i, wx + (K1756B1 ? y0 : 0), wz + (K1756B1 ? y0 : 0));   // 立った面の肌が縦じまにならない

      }
      g.computeVertexNormals();
      // JP106-10（?k0102dan=1）：両脇に耳石を通して段の横腹の楔を隠し、立った面の肌の引き伸ばしをやめる。歩く床と当たりは変えない
      let stepG = g;
      if (K0102DAN) {
        const curbs = [], snD = Math.sin(q.dir), csD = Math.cos(q.dir);
        const rise = this.W.heightAt(q.x + snD * stride, q.z + csD * stride) - this.W.heightAt(q.x - snD * stride, q.z - csD * stride);
        const pitch = Math.atan2(rise, stride * 2), len = stride / Math.cos(pitch) + .08;
        for (const [T, side] of [[treads[0], -1], [treads[treads.length - 1], 1]]) {
          const x = T.x + side * (T.w / 2 + .06), c = stairCurbGeo(len, pitch, k + side);
          c.rotateY(q.dir); c.translate(q.x + x * csD, T.vy + side * T.w / 2 * T.slope - .1, q.z - x * snD);
          curbs.push(c);
        }
        stepG = mergeGeometries([g, ...curbs]); g.dispose(); for (const c of curbs) c.dispose();
        stairUV(stepG);
      }
      // 石の細粒は既存の敷石材質で共用する。世界座標の格子模様を重ねない。
      this._push(rec, 'paving', stepG);
    }
    this.recs.push(rec);
  }
  roadDetail(path) {
    const rec = { id: 'road_' + path.id, kind: 'landscape', hist: 'GAME_C', dist: 'path', ranges: [], state: 0, noBurn: true, x: 0, z: 0 };
    const surface = (q, offset, w, d, color, soft = false) => {
      const g = soft ? new THREE.CircleGeometry(.5, 12) : new THREE.PlaneGeometry(w, d, 1, 8);
      if (soft) g.scale(w, d, 1);
      else {
        // 土の擦れは両端を細くし、直線の縁と四角い切れ目を崩す。設営時だけ加工する。
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const y = p.getY(i), t = (y / d + .5) * Math.PI;
          p.setX(i, p.getX(i) * (.08 + .92 * Math.sin(t)) + w * .12 * Math.sin(y * 13 + q.x));
        }
      }
      g.rotateX(-Math.PI / 2); g.translate(offset, 0, 0); g.rotateY(q.dir); g.translate(q.x, 0, q.z);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i);
        // 曲がり角や別の道と重なる苔は置かない。中心と円周を設営時だけ測る。
        if (soft && this.W.onRoad(x, z)) { g.dispose(); return; }
        // 急な法面の苔は十二角の板が斜面から浮き、緑の染みに見えた（10/28）。平らな路肩だけに置く。
        if (soft && this.W.slopeTan && this.W.slopeTan(x, z) > .4) { g.dispose(); return; }
        p.setY(i, this.W.heightAt(x, z) + .012);
      }
      g.computeVertexNormals(); this._push(rec, soft ? 'hieiMoss' : 'plain', paintGeo(g, color));
    };
    // 轍は里の道だけ。山道の両縁には落ち葉・苔と小石をまとめて置く。
    for (let s = 1; s < path.L - 1; s += 2.8) {
      const q = pathPoint(path, s), k = Math.round(s), v = .5 + .5 * Math.sin(k * 2.7);
      if (path.id === 'sakamoto') for (const side of [-1, 1]) surface(q, side * (.85 + .025 * Math.sin(s)), .06 + v * .04, 2.5 + v * .3, 0x95836a);
      for (const side of [-1, 1]) {
        surface(q, side * (path.w + .7), .35 + v * .3, 1.1 + v, k % 3 ? 0x625134 : 0x4d6031, true);
        for (let i = 0; i < 3; i++) {
          const offset = side * (path.w * (.5 + i * .18)), along = (i - 1) * .5;
          const x = q.x + Math.cos(q.dir) * offset + Math.sin(q.dir) * along;
          const z = q.z - Math.sin(q.dir) * offset + Math.cos(q.dir) * along;
          const g = new THREE.OctahedronGeometry(.035 + v * .025);
          g.scale(1.3, .45, 1); g.translate(x, this.W.heightAt(x, z) + .025, z);
          this._push(rec, 'plain', paintGeo(g, k % 2 ? 0x8c8573 : 0x756e5d));
        }
      }
    }
    this.recs.push(rec);
  }
  add(rec, kind, geometry) {
    if (Array.isArray(geometry)) {
      for (const g of geometry) this.add(rec, kind, g);
      return;
    }
    // 山の上の坊の板屋根は、檜皮の焦げ茶に揃える（10/28）。白い板の屋根は遠目に平たい箱の蓋に見えた。
    // 坂本の里坊・社殿も檜皮葺きに（10/29：坂本から見上げる25秒の画面でも灰の板の蓋に見えた）。町家だけ板葺きのまま。
    // 材質は伽藍の既存の束を使い、描く回数は増やさない。
    if (kind === 'ita' && !(rec.dist === 'sakamoto' && rec.kind === 'minka')) kind = 'bark';
    // 遠くの谷の軽い坊も、灰色の板屋根を檜皮の焦げ茶へ。持ち場から見える屋根が平たい灰の蓋にならない。
    const roofColor = kind === 'plain' && rec.lite && geometry.attributes.color;
    if (roofColor && Math.abs(roofColor.getX(0) - .28) < .001 && Math.abs(roofColor.getZ(0) - .26) < .001) {
      const tone = .85 + .3 * ((rec.x * 7 + rec.z * 3) % 1 + 1) % 1;
      for (let i = 0; i < roofColor.count; i++) roofColor.setXYZ(i, .17 * tone, .095 * tone, .055 * tone);
    }
    // 中門の下は土の参道を残す。法面まで一枚の石で覆うと、
    // 地形に沿わせても灰色の大きな帯になる。柱・屋根・通行は保つ。
    if (rec.kind === 'chumon' && kind === 'wood') {
      geometry.computeBoundingBox();
      const b = geometry.boundingBox;
      if (b.min.y < 0 && b.max.y <= .21) { geometry.dispose(); return; }
    }
    if (kind === 'wood' || kind === 'stone' || kind === 'plain') hieiGroundFoot(this.W, rec, geometry);
    // 本坂の小堂の羽目板は白い漆喰の小壁に（黒い箱に見えた。10/29）。柱・長押の焦げ茶との対比で木組みを見せる。
    if (rec.id === 'honzaka_do' && kind === 'wood') {
      const c = geometry.attributes.color, wall = new THREE.Color(0x6e5840);
      if (c && Math.abs(c.getX(0) - wall.r) < .001 && Math.abs(c.getY(0) - wall.g) < .001 && Math.abs(c.getZ(0) - wall.b) < .001) {
        const white = new THREE.Color(0xd2c8b0);
        for (let i = 0; i < c.count; i++) c.setXYZ(i, white.r, white.g, white.b);
        return super.add(rec, 'plaster', geometry);
      }
    }
    // 11/14 K294（図鑑の比叡山「赤い堂が燃える」）：三塔の堂・中門・廻廊・楼門の柱と長押（伽藍の木組みの焦げ茶 0x4a3020）を丹塗りに。
    // 焼失前の色は未確認。延暦寺に今ある大講堂・文殊楼・横川中堂の丹塗りを手本に推した。僧坊・里坊・町家・蔵は素木のまま。
    // 色の番号は部材ごとに違う（柱は varyHex）ので、形で選ぶ：太さ10〜70cm・長さ1.2m以上の角材・丸柱で、焦げ茶の物だけ。格子・板・床・屋根は素のまま。
    if (kind === 'wood' && HIEI_TAN_KINDS.has(rec.kind)) hieiTan(geometry);
    if (rec.id !== 'konponchudo_1571' || kind !== 'wood') return super.add(rec, kind, geometry);
    const c = geometry.attributes.color, p = geometry.attributes.position;
    const wall = new THREE.Color(0x6e5840), band = new THREE.Color(0xd2c9b2);
    const is = color => c && Math.abs(c.getX(0) - color.r) < .001 && Math.abs(c.getY(0) - color.g) < .001 && Math.abs(c.getZ(0) - color.b) < .001;
    if (is(wall) || is(band)) {
      if (is(band)) {
        const plaster = new THREE.Color(0xa89b7d);
        for (let i = 0; i < c.count; i++) c.setXYZ(i, plaster.r, plaster.g, plaster.b);
      }
      const uv = geometry.attributes.uv, n = geometry.attributes.normal;
      for (let i = 0; i < uv.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        uv.setXY(i, (Math.abs(n.getX(i)) > .5 ? z : x) / 2, (Math.abs(n.getY(i)) > .5 ? z : y) / 2);
      }
      // 未指定の材質名は既存の木材を使う。
      return super.add(rec, 'hieiJoinery', geometry);
    }
    return super.add(rec, kind, geometry);
  }
  bake(rec, group) {
    if (rec.id === 'monjuro_1571') {
      // 楼門は柱と礎石を一つの形へまとめてから届くため、add の
      // 一本ずつの接地処理を通らない。六本の根元だけ現地の高さへ。
      const c = Math.cos(rec.rot || 0), s = Math.sin(rec.rot || 0);
      const posts = [], stone = new THREE.Color(0x8a857a);
      for (const x of [-rec.w / 2 - .3, rec.w / 2 + .3]) for (const z of [-1.6, 0, 1.6]) {
        posts.push({ x, z, y: this.W.heightAt(rec.x + x * c + z * s, rec.z - x * s + z * c) - rec.y0 });
      }
      group.traverse(mesh => {
        if (!mesh.isMesh) return;
        const g = mesh.geometry, p = g.attributes.position, colors = g.attributes.color;
        for (let i = 0; i < p.count; i++) {
          const y = p.getY(i);
          if (y > .281) continue;
          for (const post of posts) {
            const radius = Math.hypot(p.getX(i) - post.x, p.getZ(i) - post.z);
            if (radius > .41) continue;
            // 礎石を土へ少し埋め、柱の底を礎石の中へつなぐ。
            const base = colors && Math.abs(colors.getX(i) - stone.r) < .001
              && Math.abs(colors.getY(i) - stone.g) < .001 && Math.abs(colors.getZ(i) - stone.b) < .001;
            if (base) p.setY(i, y + post.y - .08);
            else if (y < .001) p.setY(i, Math.min(y, post.y + .18));
            break;
          }
        }
        g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
      });
    }
    super.bake(rec, group);
  }
  // 本坂の小堂の縁・柱・長押（10/29 採点：堂が黒い箱寄り）。登り口から見上げる面に、
  // 縁板と縁葛・束・礎石、壁から出た角柱と長押の木組みを見せる。入口の面は共通の踏板のまま。
  // 寸法は小堂の通例からの推定。木部は伽藍の木材の束へ設営時だけ加え、焼ける時も堂と一緒に消える。
  hallVeranda(r, b) {
    const lv = r.naka?.levels?.[0], floor = lv ? lv.y - r.y0 : .55, wallH = lv ? lv.h : 2.4;
    const doorSide = r.naka?.door?.side ?? 1, W2 = b.w / 2, D2 = b.d / 2, E = .85;
    const part = (w, h, d, x, y, z, color, axis) => {
      const g = this.proxyGeo.clone();
      g.scale(w, h, d);
      hieiTimberGrain(g, axis ?? (h >= w && h >= d ? 1 : w >= d ? 0 : 2), (x * .37 + y * .19 + z * .53) % 1);
      g.translate(x, y, z); this.add(r, 'wood', paintGeo(g, color));
    };
    const BOARD = 0x8f7a60, EDGE = 0x6c5640, POST = 0x7a6248, STONE = 0x8a857a;
    // 縁：入口でない三方。縁板は幅十五センチほどの板を目地を空けて並べる
    const sides = [[1, 0], [-1, 0], [0, -doorSide]];
    for (const [sx, sz] of sides) {
      // 隅の縁板は側面を通し、背面の木口を側面の内側で止める。
      // 同じ高さに直交する板を重ねず、元の三方の縁の外形を保つ。
      const along = sx ? b.d + E * 2 : b.w, cx = sx * (W2 + E / 2), cz = sz * (D2 + E / 2);
      if (r.naka) {
        // 見えている縁板の上端に足場を合わせる。余白で板の外へ床を広げない。
        // 棟の床へ登録し、燃え落ちる時も室内と一緒に片付ける。
        const [wx, wz] = r.naka.P(cx, cz), width = sx ? E : along, depth = sx ? along : E;
        const id = addDeck({ cx: wx, cz: wz, rot: r.rot || 0,
          x0: -width / 2, x1: width / 2, z0: -depth / 2, z1: depth / 2,
          y: r.y0 + floor - .005, name: '本坂の小堂の縁側', pad: 0 });
        r.innerDecks.push(FL.decks[id]);
      }
      const n = Math.round(E / .16);
      for (let i = 0; i < n; i++) {
        const o = -E / 2 + (i + .5) * E / n, tone = i % 3 ? BOARD : 0x857055;
        if (sx) part(E / n - .015, .05, along, cx + o * sx, floor - .03, 0, tone, 2);
        else part(along, .05, E / n - .015, 0, floor - .03, cz + o * sz, tone, 0);
      }
      // 縁葛（縁の外の框）と、それを受ける束・礎石
      if (sx) part(.12, .14, along, sx * (W2 + E), floor - .1, 0, EDGE, 2);
      else part(along, .14, .12, 0, floor - .1, sz * (D2 + E), EDGE, 0);
      const len = along, cnt = Math.max(2, Math.round(len / 1.5));
      for (let i = 0; i <= cnt; i++) {
        const t = -len / 2 + i * len / cnt, x = sx ? sx * (W2 + E - .06) : t, z = sx ? t : sz * (D2 + E - .06);
        part(.12, floor + .08, .12, x, (floor - .42) / 2, z, POST, 1);
        const st = new THREE.CylinderGeometry(.13, .17, .2, 7); st.translate(x, -.2, z);
        this.add(r, 'stone', paintGeo(st, STONE));
      }
    }
    // 壁から出た柱と長押・地覆。四面とも柱間一・八メートルほどで割る（入口の戸口は空ける）
    const top = floor + wallH;
    if (S.quality === 'high') {
      // 本坂の小堂は縁の頭上にも板張りの軒裏を設ける推定の造作。
      // 手本と限界は docs/battle_refs/hieizan-honzaka-eaves.md。
      // 桁を壁柱へ載せ、持ち出した垂木で板と鼻隠しを受ける。
      // 屋根下面（top + .34）より下、室内の天井と建具より上へ納める。
      for (const side of [-1, 1]) {
        part(b.w + .2, .12, .2, 0, top + .085, side * D2, EDGE, 0);
        part(.2, .12, b.d - .2, side * W2, top + .085, 0, EDGE, 2);
      }
      // 正背面へ隅を含め、側面はその間で止めて板と垂木を重ねない。
      for (const [sx, sz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const along = sx ? b.d : b.w + E * 2;
        const count = Math.max(2, Math.ceil(along / .3)), pitch = along / count;
        for (let i = 0; i < count; i++) {
          const t = -along / 2 + (i + .5) * pitch;
          const x = sx ? sx * (W2 + E / 2) : t;
          const z = sx ? t : sz * (D2 + E / 2);
          part(sx ? E : pitch - .003, .03, sx ? pitch - .003 : E,
            x, top + .24, z, i % 2 ? BOARD : 0x857055, sx ? 0 : 2);
          part(sx ? E + .1 : .06, .08, sx ? .06 : E + .1,
            x - sx * .05, top + .185, z - sz * .05, POST, sx ? 0 : 2);
        }
        if (sx) part(.08, .14, along, sx * (W2 + E), top + .185, 0, EDGE, 2);
        else part(along + .08, .14, .08, 0, top + .185, sz * (D2 + E), EDGE, 0);
      }
    }
    for (const face of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const [fx, fz] = face, len = fx ? b.d : b.w, cnt = Math.max(2, Math.round(len / 1.8));
      for (let i = 0; i <= cnt; i++) {
        const t = -len / 2 + i * len / cnt;
        if (fz === doorSide && Math.abs(t - (r.naka?.door?.lx ?? 0)) < (r.naka?.door?.w ?? 1.3) / 2 + .1) continue;
        const x = fx ? fx * (W2 + .03) : t, z = fx ? t : fz * (D2 + .03);
        part(.2, wallH + .05, .2, x, floor + wallH / 2, z, POST, 1);
      }
      for (const y of [floor + .1, floor + wallH * .72, top - .08]) {
        if (fx) part(.08, .16, len + .2, fx * (W2 + .09), y, 0, EDGE, 2);
        else if (!(fz === doorSide && y < top - .5)) part(len + .2, .16, .08, 0, y, fz * (D2 + .09), EDGE, 0);
      }
    }
  }
  build(b) {
    // 現在の比叡山にも、堂の内陣・僧坊の座敷と動く建具を適用する。
    // 小さな堂（常行堂・法華堂・戒壇院・中腹の小堂など）は檜皮葺き。中堂・講堂の大屋根は瓦のまま（10/28）。
    const r = super.build({ ...b, profile: 'hieizan', roof: b.roof || (b.kind === 'do' ? 'bark' : undefined) });
    if (r.kind === 'chumon' && r.cameraParts?.[0]) {
      // 中門の軒は柱より左右に二・二、前後に一・六メートル張り出す。
      // 小さい共通の箱の外へ出た軒裏に、視点が入り込むのを防ぐ。
      const roof = r.cameraParts[0], low = 3.4;
      roof.scale.set(b.w + 4.4, r.top - low, b.d + 3.2);
      roof.position.set(0, (low + r.top) / 2, 0).applyMatrix4(r.M);
      roof.updateMatrix();
    }
    if (b.id === 'monjuro_1571' && r.cameraParts?.[0]) {
      // 楼門の実形は、下の貫が高さ2.67、軒は幅＋4.4・奥行7.2まで張り出す。
      // 共通の小さい箱では貫と軒先へ視点が入り、屋根の裏が画面を覆う。
      const roof = r.cameraParts[0], low = 2.67;
      roof.scale.set(b.w + 4.4, r.top - low, 7.2);
      roof.position.set(0, (low + r.top) / 2, 0).applyMatrix4(r.M);
      roof.updateMatrix();
    }
    if (b.id === 'honzaka_do') this.hallVeranda(r, b);
    if (!r.naka || !['chudo', 'hondo'].includes(r.naka.kind)) return r;
    // 大講堂などの入れる堂にも、格天井と天蓋を受ける架構を設ける。
    // 焼失前の柱割は推定。内陣の須弥壇と左右の脇口、正面の参拝路を空ける。
    const lv = r.naka.levels[0], base = lv.y - r.y0, ceiling = base + lv.h - .11;
    // 梁・長押・吊り受けの木目は、材の長手へ同じ縮尺で通す。
    // 設営時に貼り方だけ変え、既存の木材とまとめ描きを使い回す。
    const timber = (w, h, d, x, y, z, color = 0x4a3020) => {
      const g = this.proxyGeo.clone();
      g.scale(w, h, d);
      const axis = h >= w && h >= d ? 1 : w >= d ? 0 : 2;
      hieiTimberGrain(g, axis, (x * .37 + y * .19 + z * .53) % 1);
      g.translate(x, y, z);
      super.add(r, 'wood', paintGeo(g, color)); g.dispose();
    };
    // 低い小堂は鴨居と天井の間に斗栱の高さを取れないため、柱列を増やさない。
    // 天蓋の吊り受けだけを壁際へ渡し、開いた格子戸の上を狭めない。
    if (lv.h <= 3) {
      lv.layout.altarSuspensionDrop = .16;
      // 吊り受けの横梁の端を白壁へ突き付けず、側柱を結ぶ桁の上へ掛ける。
      // 桁の上面は横梁の下面と揃え、両端は隅柱へ三センチ掛ける。
      // 低い堂の窓上枠・長押より上に納め、格天井と吊り棒は動かさない。
      // 焼失前の仕口は推定。既存の箱・木材の束へ設営時だけ加える。
      if (lv.layout.props.some(p => p.part === 'altar')) {
        for (const side of [-1, 1]) {
          timber(.16, .1, b.d - .16, side * (b.w / 2 - .08),
            base + lv.h - .21, 0);
        }
      }
      for (const altar of lv.layout.props) {
        if (altar.part !== 'altar') continue;
        for (const z of [-.32, .16]) {
          timber(b.w - .16, .1, .1, altar.x,
            base + lv.h - .11, altar.z + z * altar.d);
        }
      }
      return r;
    }
    // 繋梁の端を定間隔の柱の間へ落とさず、側壁にも同じ柱筋を通す。
    // 内陣境の梁も含め、窓を避けた内外共通の柱割にする。焼失前の柱割は推定。
    // 室内側は既存の柱をこの割付へ置き換え、柱を二重に増やさない。
    const bearings = lv.layout.rooms.map(room => (room.z0 + room.z1) / 2);
    const innerRoom = lv.layout.rooms.find(room => room.name === '内陣');
    if (innerRoom) bearings.push(innerRoom.z1 - HIEI_NAIJIN_POST_SETBACK);
    lv.wallPosts = [];
    for (const side of [-1, 1]) {
      const windows = (lv.windows || []).filter(v => v.face === 'x' && v.s === side);
      const positions = new Set([-b.d / 2, b.d / 2]);
      const clear = z => !windows.some(v => Math.abs(z - v.t) < v.w / 2 + .24);
      for (const z of bearings) if (clear(z)) positions.add(z);
      const count = Math.max(2, Math.round(b.d / 1.9));
      for (let i = 1; i < count; i++) {
        const z = -b.d / 2 + i * b.d / count;
        if (clear(z) && ![...positions].some(t => Math.abs(t - z) < .32)) positions.add(z);
      }
      for (const v of windows) for (const edge of [-1, 1]) positions.add(v.t + edge * (v.w / 2 + .08));
      lv.wallPosts.push({ face: 'x', side, positions: [...positions] });
      for (const z of positions) {
        // 隅柱は伽藍側にある。窓脇と梁受けの柱だけを既存の木部へまとめる。
        if (Math.abs(z) >= b.d / 2 - .2) continue;
        timber(.16, lv.h, .16, side * b.w / 2, base + lv.h / 2, z);
      }
    }
    const nageshi = base + 2.72;
    // 柱を梁まで貫通させず、柱頭の斗・肘木を順に積んで梁下面を受ける。
    // 低い堂でも長押の上端を柱で受けられる高さを残す。細かな仕口は推定。
    const postTop = Math.max(ceiling - .6, nageshi + .08);
    const bracketH = (ceiling - .3 - postTop) / 3;
    // 堂の柱を八角の棒で終えず、上端を少し絞った丸柱にする。
    // 焼失前の断面は推定。最大半径と通路の当たりは保ち、全堂で形を共有する。
    this.hallPostShape ||= new THREE.CylinderGeometry(.17, .18, 1, 16);
    // 柱間は下面を反らせた虹梁、側柱までの繋梁は水平な材とする。
    // 上端は既存の桁・格天井の下面へ揃え、設営時の木材の束へ含める。
    if (!this.hallRainbowShape) {
      const shape = new THREE.BoxGeometry(1, 1, 1, 12, 1, 1);
      const p = shape.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const t = p.getX(i) * 2;
        p.setY(i, p.getY(i) > 0 ? 0 : -.3 - .06 * t * t);
      }
      shape.computeVertexNormals();
      this.hallRainbowShape = shape;
    }
    // 堂内の丸柱も内陣境の角柱と同じく、足元を薄い根巻で保護する。
    // 焼失前の金具の細部は推定。丸い柱面へ沿わせ、床上二十四センチに納める。
    // 底を開けた筒を共用し、柱の上へ円盤を重ねず、焼失する木部の束へ含める。
    this.hallRootShape ||= new THREE.CylinderGeometry(.184, .184, .24, 16, 1, true);
    const rootWrap = (x, z, radius) => {
      const g = this.hallRootShape.clone();
      g.scale(radius / .18, 1, radius / .18); g.translate(x, base + .12, z);
      super.add(r, 'wood', paintGeo(g, 0x34312b)); g.dispose();
    };
    // 長押を留める釘頭は八角の釘隠しで覆う。焼失前の意匠は推定。
    // 柱際だけに納め、同じ形と木材のまとめ描きを使う。
    this.hallNailShape ||= new THREE.CylinderGeometry(.036, .036, .008, 8).rotateX(Math.PI / 2);
    const nail = (x, z, rot = 0) => {
      const g = this.hallNailShape.clone();
      g.rotateY(rot); g.translate(x, nageshi, z);
      super.add(r, 'wood', paintGeo(g, 0x34312b)); g.dispose();
    };
    const beamZ = [];
    for (const room of lv.layout.rooms) {
      const z = (room.z0 + room.z1) / 2;
      beamZ.push(z);
      const postX = b.w * (room.name === '内陣' ? .2 : .32);
      const span = postX * 2 + .36, t = postX * 2 / span;
      // 虹梁の柱芯での下面に斗栱を合わせる。平梁の高さでは上の肘木が埋まる。
      // 柱身と長押の高さは保ち、三段の組物だけを梁下面までの高さに納める。
      const roomBracketH = (ceiling - .3 - .06 * t * t - postTop) / 3;
      for (const x of [-postX, postX]) {
        const g = this.hallPostShape.clone();
        g.scale(1, postTop - base, 1);
        // 丸柱は周長と高さを別々に割り、縦木目を引き伸ばさない。
        hieiTimberGrain(g, 1, (x * .37 + z * .53) % 1, true, .36);
        g.translate(x, (base + postTop) / 2, z);
        super.add(r, 'wood', paintGeo(g, 0x634832)); g.dispose();
        rootWrap(x, z, .18);
        // 柱と柱頭の組物を同じ当たりで扱い、焼失時も堂と一緒に片付ける。
        const [wx, wz] = r.naka.P(x, z);
        const solid = solidCircle(wx, wz, .18);
        solid.yBot = lv.y; solid.yTop = r.y0 + ceiling;
        r.innerSolids.push(solid);
        // 斗と肘木で横梁を受け、細い格縁へ梁を吊った形にしない。
        timber(.36, roomBracketH, .36, x, postTop + roomBracketH * .5, z);
        timber(.64, roomBracketH, .22, x, postTop + roomBracketH * 1.5, z);
        timber(.22, roomBracketH, .64, x, postTop + roomBracketH * 2.5, z);
      }
      const beam = this.hallRainbowShape.clone();
      beam.scale(span, 1, .24);
      hieiTimberGrain(beam, 0, z * .53 % 1);
      beam.translate(0, ceiling, z);
      super.add(r, 'wood', paintGeo(beam, 0x4a3020)); beam.dispose();
      // 繋梁の木口を虹梁の端へ合わせ、下面を重ねず側柱まで渡す。
      const wallX = b.w / 2 - .08, endX = span / 2;
      for (const side of [-1, 1]) timber(wallX - endX, .3, .24,
        side * (wallX + endX) / 2, ceiling - .15, z);
      // 長押は柱を前後から抱く二枚にする。
      for (const side of [-1, 1]) {
        timber(postX * 2 + .36, .12, .07, 0, nageshi, z + side * .19);
      }
      // 柱列の長押を前後の壁・間仕切りまでつなぐ。柱筋の違う内外陣は別々に納める。
      // 横の長押の側面で止め、格子戸のある内陣境では二本溝より奥に置く。
      // 正面は持ち出した戸柱、背面は壁際の長押の内面に合わせる。細部は推定。
      const front = room.z0 + .11;
      const back = room.z1 >= b.d / 2 - .01 ? room.z1 - .27 : room.z1 - .11;
      for (const x of [-postX, postX]) for (const side of [-1, 1]) {
        // 横の長押の内側にも短い材を納め、柱の両脇で縦の長押を途切れさせない。
        // 横材の内面（十五・五センチ）で止め、交差する上面を重ねない。
        // 頭上の既存の幅に収め、格子戸の引き込みと内陣への脇口は保つ。
        for (const [a, c] of [[front, z - .225], [z - .155, z + .155], [z + .225, back]]) {
          if (c > a) timber(.07, .12, c - a, x + side * .19, nageshi, (a + c) / 2);
        }
        nail(x, z + side * .229);
        nail(x + side * .229, z, Math.PI / 2);
      }
    }
    // 内陣境も細い格縁だけで小壁を受けず、背面の柱と横梁で支える。
    // 焼失前の仕口は推定。中央の固定格子の裏に納め、左右の引き戸を空ける。
    // 礼盤の手前に残した余白へ張り出さず、柱の絵と当たりを同じ寸法にする。
    const naijin = lv.layout.rooms.find(room => room.name === '内陣');
    if (naijin) {
      // 調度の間取りと同じ柱芯を使う。旧来の十八センチでは、
      // 内陣境の梁・側柱も二センチずれ、共通の余白と食い違っていた。
      const z = naijin.z1 - HIEI_NAIJIN_POST_SETBACK, radius = .12;
      const post = this.hallPostShape.clone();
      post.scale(radius / .18, postTop - base, radius / .18);
      hieiTimberGrain(post, 1, z * .53 % 1, true, radius * 2);
      post.translate(0, (base + postTop) / 2, z);
      super.add(r, 'wood', paintGeo(post, 0x634832)); post.dispose();
      rootWrap(0, z, radius);
      const [wx, wz] = r.naka.P(0, z), solid = solidCircle(wx, wz, radius);
      solid.yBot = lv.y; solid.yTop = r.y0 + ceiling;
      r.innerSolids.push(solid);
      // 斗・肘木は鴨居より上へ収め、内陣境の梁を受ける。
      timber(.24, bracketH, .24, 0, postTop + bracketH * .5, z);
      timber(.52, bracketH, .18, 0, postTop + bracketH * 1.5, z);
      timber(.18, bracketH, .4, 0, postTop + bracketH * 2.5, z);
      timber(b.w - .16, .3, .24, 0, ceiling - .15, z);
      // 下の桁もこの梁の側面で継ぎ、交差する下面を重ねない。
      beamZ.push(z);
    }
    // 横梁の木口は側柱の内面で止まるため、柱へ突き付けるだけでは受けがない。
    // 柱頭から内側へ持ち送りを出し、梁端の下面を支える推定の納まりにする。
    // 内陣境の梁も同じ寸法で受け、窓・格子戸より上の既存の木材へまとめる。
    // 側柱は壁芯の内外へ各八センチ。受けはその内面から梁下へ張り出す。
    for (const z of beamZ) for (const side of [-1, 1]) {
      timber(.32, .12, .3, side * (b.w / 2 - .08), ceiling - .36, z);
      // 梁端は持ち送りへ載せるだけで終えず、側柱へ枘を差し込んで込栓で留める。
      // 焼失前の仕口は推定。枘は柱の中へ隠し、栓の木口だけ柱の両面へ出す。
      // 柱割を窓脇へ寄せた所には足さず、実際に梁を受ける柱がある所だけに納める。
      // 共通の箱・木材のまとめ描きを使い、建具と内陣の通路へは張り出さない。
      const row = lv.wallPosts.find(p => p.face === 'x' && p.side === side);
      if (!row?.positions.some(t => Math.abs(t - z) < .001)) continue;
      const jointX = side * (b.w / 2 - .01), jointY = ceiling - .15;
      timber(.14, .14, .08, jointX, jointY, z);
      timber(.035, .035, .184, jointX, jointY, z, 0x95704a);
    }
    // 内外陣の横梁を桁でつなぎ、四周の側柱まで天井の荷を渡す。
    // 桁の木口は横梁の側面へ納め、同じ高さで二本の材を貫通させない。
    beamZ.sort((a, c) => a - c);
    for (const x of [-b.w * .2, b.w * .2]) {
      let start = -b.d / 2 + .08;
      for (const z of beamZ) {
        if (z - .12 > start) timber(.18, .24, z - .12 - start,
          x, ceiling - .12, (start + z - .12) / 2);
        start = z + .12;
      }
      const end = b.d / 2 - .08;
      if (end > start) timber(.18, .24, end - start, x, ceiling - .12, (start + end) / 2);
    }
    // 天蓋と灯籠は薄い格天井板から直接吊らず、二本の桁に掛けた受け材から吊る。
    // 共通の内装が作る吊り棒の上端と、受け材の下面を同じ高さへ揃える。
    // 焼失前の仕口は推定。須弥壇の上だけに納め、内陣の脇口へ柱を増やさない。
    lv.layout.altarSuspensionDrop = .47;
    for (const altar of lv.layout.props) {
      if (altar.part !== 'altar') continue;
      for (const z of [-.32, .16]) timber(b.w * .4 + .18, .12, .1,
        altar.x, base + lv.h - .41, altar.z + z * altar.d);
    }
    // 九間の正面建具は根本中堂だけ。ほかの堂の戸口・窓割は共通のまま使う。
    if (b.id !== 'konponchudo_1571') return r;
    const h = b.h || 6.2, y = 1.5, bw = b.w / 9, z = b.d / 2 + .13;
    // 横桟の下面まで戸口より上へ納め、開けた格子戸の上端に重ねない。
    const entryTop = r.naka.levels[0].y - r.y0 + r.naka.door.h;
    const parts = [];
    const bar = (x, cy, w, height) => {
      const g = new THREE.BoxGeometry(w, height, .14);
      g.translate(x, cy, z); parts.push(paintGeo(g, 0x3d2b1e));
    };
    // 九間の蔀戸。中央の戸口は塞がず、敷居・鴨居と縦横の桟を付ける。
    for (let i = 0; i < 9; i++) {
      const x = -b.w / 2 + bw * (i + .5), low = i === 4 ? entryTop - y + .08 : .08, top = h - .75;
      for (const side of [-1, 1]) bar(x + side * (bw / 2 - .08), y + (low + top) / 2, .12, top - low);
      for (const height of [low, top]) bar(x, y + height, bw - .04, .12);
      for (let k = 1; k < 5; k++) bar(x - bw / 2 + k * bw / 5, y + (low + top) / 2, .055, top - low);
      for (let height = low + .55; height < top - .1; height += .55) bar(x, y + height, bw - .16, .055);
    }
    // 現存堂の架構を手本にした推定。柱頭・桁・軒裏を分け、大屋根の厚みを見せる。
    // 手本：https://www.hieizan.or.jp/renovation/overview.html （再建後の堂を当時の実寸とはしない）
    for (let i = 0; i <= 9; i++) {
      const x = -b.w / 2 + bw * i;
      bar(x, y + h - .4, .24, .7);
      bar(x, y + h - .05, .7, .18);
    }
    bar(0, y + h - .55, b.w + .6, .2);
    super.add(r, 'hieiJoinery', parts);
    return r;
  }
  collapse(rec, k) {
    // 水平な基準高さへ潰すと、斜面の下側に黒い屋根が浮く。
    // 最初の崩落時だけ、元の高さと各頂点の真下の瓦礫の高さを覚える。
    if (!rec.hieiRubble) rec.hieiRubble = rec.ranges.map(r => {
      const p = r.b.mesh.geometry.attributes.position, from = new Float32Array(r.count), to = new Float32Array(r.count);
      for (let i = 0; i < r.count; i++) {
        const j = r.start + i, x = p.getX(j), z = p.getZ(j);
        const ground = this.W.heightAt(x, z);
        from[i] = p.getY(j);
        // 同じ地点の頂点には同じ高さを使い、三角面の継ぎ目を裂かない。
        const heap = .12 + .22 * (1 + Math.sin(x * 1.7 + z * 2.3));
        to[i] = Math.min(from[i], ground + heap);
      }
      return { from, to };
    });
    super.collapse(rec, k);
    const end = rec.kind === 'chudo' || rec.kind === 'kodo' ? .42 : rec.kind === 'kura' ? .7 : .3;
    const fall = Math.min(1, (1 - rec.collapseScale) / (1 - end));
    for (let n = 0; n < rec.ranges.length; n++) {
      const r = rec.ranges[n], p = r.b.mesh.geometry.attributes.position, saved = rec.hieiRubble[n];
      for (let i = 0; i < r.count; i++) p.setY(r.start + i, saved.from[i] + (saved.to[i] - saved.from[i]) * fall);
      p.needsUpdate = true;
    }
    if (rec.state === 2 || fall >= 1) rec.hieiRubble = null;
  }
}

// 比叡山だけ、近い枝・柱・壁を抜く。大きな面も画素ごとの距離で判じる。
// 材質は開戦時に一度だけ作り、同じ元の材質には同じ物を使う。
function hieiNearLook(...a) { return drainSteps(hieiNearLookK(...a)); }
function* hieiNearLookK(rt, garan) {
  const mats = new Map();
  const nearMaterial = base => {
    if (!mats.has(base)) {
      const mat = base.clone(), compile = base.onBeforeCompile;
      const key = base.customProgramCacheKey();
      mat.transparent = false; mat.depthWrite = true;
      // この有限の視線だけで抜く。共通の至近処理を重ねない。
      mat.userData.camNearSolid = true;
      mat.onBeforeCompile = (sh, renderer) => {
        compile.call(base, sh, renderer);
        sh.vertexShader = 'varying vec3 vHieiNear; varying float vHieiNearHeight;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvHieiNear = mvPosition.xyz; vHieiNearHeight = (modelMatrix * vec4(transformed, 1.0)).y;');
        // 先に距離を頂点で測ると、長い軒の途中は近くても抜けない。
        // 本人を隠す手前だけ抜く。本人より先の戸や隣の壁は残す。
        if (T8SHIDA) T8_ME.value = rt.player.u.pos;   // 戦の始まる前の一コマ目から
        sh.uniforms.hieiNearPlayer = { value: rt.player.u.pos };
        sh.fragmentShader = 'varying vec3 vHieiNear; varying float vHieiNearHeight; uniform vec3 hieiNearPlayer;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
          vec3 sight = (viewMatrix * vec4(hieiNearPlayer + vec3(0.0, 1.3, 0.0), 1.0)).xyz;
          float along = dot(vHieiNear, sight) / max(dot(sight, sight), 0.01);
          // 頭と肩の幅だけ空け、横の建物まで網目状に透かさない。
          float sightLength = length(sight);
          float gap = length(vHieiNear - sight * along);
          float nearKeep = smoothstep(0.35, 0.55, length(vHieiNear));
          // 門の下では頭への細い視線より上に梁・軒が残り、画面を覆う。
          // 三人称の目から本人までの頭上だけ抜く。本人の奥の屋根と一人称は保つ。
          if (sightLength > 1.4 && along > 0.0 && along < 1.0 && vHieiNearHeight > hieiNearPlayer.y + 2.1) {
            // 廻廊では軒まで二・八歩以上ある。本人までの距離に合わせて
            // 頭上の抜きを伸ばし、離れた堂の屋根は六歩より先に残す。
            float eaveRadius = clamp(sightLength + 0.6, 2.4, 5.6);
            // 球の範囲だけで抜くと、横の里坊の壁まで大きく切れる。
            // 頭上の軒も視線の周りだけに絞り、側面と本人より奥の堂を残す。
            float eaveKeep = max(smoothstep(1.1, 1.5, gap), smoothstep(eaveRadius, eaveRadius + 0.4, length(vHieiNear)));
            nearKeep = min(nearKeep, eaveKeep);
          }
          if (along > 0.0 && along * sightLength < sightLength + 0.35) {
            float endKeep = smoothstep(sightLength + 0.15, sightLength + 0.35, along * sightLength);
            nearKeep = min(nearKeep, max(endKeep, smoothstep(0.95, 1.15, gap)));
          }
          // 足元の床と基礎は残す。柱を抜く輪で地面際まで白く切り抜かない。
          if (nearKeep < 0.5 && vHieiNearHeight > hieiNearPlayer.y + 0.08) discard;
          diffuseColor.a = 1.0;
        `);
      };
      mat.customProgramCacheKey = () => key + '_hiei_near_occluder_sight_eaves';
      mats.set(base, mat);
    }
    return mats.get(base);
  };
  const near = mesh => {
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(nearMaterial) : nearMaterial(mesh.material);
  };
  let mossMat;
  yield 1; for (const b of garan.buckets.values()) {
    if (!b.mesh) continue;
    if (b.mk === 'hieiMoss') {
      // 丸い苔の縁だけぼかす。全ての苔に一つの材質を使い、道や建物へ掛けない。
      yield 1; if (!mossMat) {
        yield 1; mossMat = MONK_MAT.clone(); mossMat.roughness = 1;
        mossMat.transparent = true; mossMat.depthWrite = false;
        mossMat.polygonOffset = true; mossMat.polygonOffsetFactor = -1;
        mossMat.onBeforeCompile = sh => {
          sh.vertexShader = 'varying vec2 vHieiMoss;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvHieiMoss = uv;');
          sh.fragmentShader = 'varying vec2 vHieiMoss;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\ndiffuseColor.a *= 1.0 - smoothstep(0.25, 0.5, length(vHieiMoss - 0.5));');
        };
        mossMat.customProgramCacheKey = () => 'hiei_moss';
      }
      b.mesh.material = mossMat; b.mesh.castShadow = false;
    } else if (b.dist === 'hieiSteps' || b.mk === 'paving') {
      // 石段は花崗岩の粒と凹凸の肌（10/29 採点：灰の箱の積み重ね）。敷石の白い細粒は石段にだけ替える。
      if (b.dist === 'hieiSteps') b.mesh.material = hieiStepMat();
      // 石段と敷石は足元の地面として残す。柱と同じ透かしを掛けない。
      b.mesh.material.userData.camNearSolid = true;
    } else {
      // 檜皮葺きは赤茶の薄皮を細かく葺き重ねた肌に（10/29 採点：屋根が暗い影だけ）。
      if (b.mk === 'bark') b.mesh.material = hieiHiwadaMat(b.mesh.material);
      if (b.mk !== 'stone' && b.mk !== 'plain') near(b.mesh);
    }
  }
  // 木の束全体を半透明にすると、重なった樹冠の奥に幹だけが見える。
  // 木は深さを保ち、カメラと本人の間の枝葉だけを抜く。形や株数は増やさない。
  yield 1; const treeMats = new Map();
  for (const mesh of rt.world.treeMeshes) {
    yield 1; const base = mesh.material;
    if (!treeMats.has(base)) {
      yield 1; const mat = base.clone(), compile = base.onBeforeCompile, key = base.customProgramCacheKey();
      mat.transparent = false; mat.depthWrite = true;
      mat.userData.camNearSolid = true;
      mat.onBeforeCompile = (sh, renderer) => {
        compile.call(base, sh, renderer);
        sh.uniforms.hieiSightPlayer = { value: rt.player.u.pos };
        // 揺れる木は project_vertex が展開済み。葉にも実際の距離を渡す。
        const vs = sh.vertexShader;
        sh.vertexShader = 'varying vec3 vHieiTreeView;\n' + (vs.includes('#include <project_vertex>')
          ? vs.replace('#include <project_vertex>', '#include <project_vertex>\nvHieiTreeView = mvPosition.xyz;')
          : vs.replace('gl_Position = projectionMatrix * mvPosition;', 'gl_Position = projectionMatrix * mvPosition;\nvHieiTreeView = mvPosition.xyz;'));
        sh.fragmentShader = 'varying vec3 vHieiTreeView; uniform vec3 hieiSightPlayer;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
          vec3 sight = (viewMatrix * vec4(hieiSightPlayer + vec3(0.0, 1.3, 0.0), 1.0)).xyz;
          float along = dot(vHieiTreeView, sight) / max(dot(sight, sight), 0.01);
          // 本人だけでなく目前の道と敵も見える幅を空ける。
          // 本人の八歩先までの有限の視線に留め、遠い森は残す。
          float sightLength = length(sight);
          float keep = smoothstep(0.45, 2.4, length(vHieiTreeView));
          if (along > 0.0 && along * sightLength < sightLength + 8.0) {
            float gap = length(vHieiTreeView - sight * along);
            float endKeep = smoothstep(sightLength + 6.0, sightLength + 8.0, along * sightLength);
            keep = min(keep, max(endKeep, smoothstep(1.5, 3.0, gap)));
          }
          // 画素の網目を重ねると、携帯では枝葉が破れた幕に見える。
          // 視線を塞ぐ部分だけを抜き、残す枝葉は不透明のまま描く。
          if (keep < 0.5) discard;
        `);
      };
      mat.customProgramCacheKey = () => key + '_hiei_tree_sight_clear';
      treeMats.set(base, mat);
    }
    mesh.material = treeMats.get(base);
  }
  // 室内は接近後に作られる。後から出来る壁や梁にも同じ材質を使う。
  return near;
}

// 比叡山だけの裹頭。共通の目だけの窓を使わず、鼻・口・頬まで顔を出す。
// 十二の顔を開戦時に作って使い回す。陰も頂点の色に残し、低画質でも布と肌を分ける。
const MONK_HEADS = new Map();
const MONK_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, side: THREE.DoubleSide });
function monkHeadLod(r, scene, camera) {
  const mesh = this;
  const a = mesh.matrixWorld.elements, b = camera.matrixWorld.elements;
  const near = !camera.isOrthographicCamera && (a[12] - b[12]) ** 2 + (a[13] - b[13]) ** 2 + (a[14] - b[14]) ** 2 < 225;
  mesh.geometry = near ? mesh.userData.hieiHead.head : mesh.userData.hieiHead.far;
}
function monkFaceFixed() {}
function monkGeometry(source, cloth = false, variant = 0) {
  const g = source.index ? source.toNonIndexed() : source.clone();
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
  const p = g.attributes.position, colors = g.attributes.color;
  const out = new Float32Array(p.count * 3), base = new THREE.Color([0xd9d1be, 0xe3dac8, 0xcac3b3][variant % 3]);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let shade;
    if (cloth) {
      const wrinkle = Math.sin(y * 120 + Math.atan2(x, z) * 14 + variant);
      shade = 0.91 + 0.08 * wrinkle;
      // 開口の内側と折り目の谷は、白い布より暗い。
      if (z > 0.045 && y > 1.475 && y < 1.68) shade *= 0.72;
    } else {
      const front = Math.max(0, Math.min(1, (z - 0.06) / 0.06));
      const rim = Math.exp(-(((y - 1.661) / 0.022) ** 2)) + 0.6 * Math.exp(-(((Math.abs(x) - 0.081) / 0.022) ** 2));
      const cheek = Math.exp(-(((Math.abs(x) - 0.057) / 0.025) ** 2) - ((y - 1.565) / 0.024) ** 2);
      const underNose = Math.exp(-((x / 0.018) ** 2) - ((y - 1.576) / 0.012) ** 2);
      shade = 1 - front * Math.min(0.42, rim * 0.27 + cheek * 0.12 + underNose * 0.18);
    }
    out[i * 3] = (cloth ? base.r : colors.getX(i)) * shade;
    out[i * 3 + 1] = (cloth ? base.g : colors.getY(i)) * shade;
    out[i * 3 + 2] = (cloth ? base.b : colors.getZ(i)) * shade;
  }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  return g;
}
function monkHead(look) {
  const v = (look.face | 0) % 12;
  if (MONK_HEADS.has(v)) return MONK_HEADS.get(v);
  const wrap = new THREE.SphereGeometry(1, 24, 18), p = wrap.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const fold = 0.0035 * Math.sin(y * 38 + Math.atan2(x, z) * 3 + v) + 0.0015 * Math.sin(y * 79 + x * 53);
    p.setXYZ(i, x * (0.12 + fold), 1.603 + y * (0.15 + fold), 0.006 + z * (0.142 + fold));
  }
  const ix = wrap.index.array, kept = [];
  for (let i = 0; i < ix.length; i += 3) {
    let x = 0, y = 0, z = 0;
    for (let j = 0; j < 3; j++) { x += p.getX(ix[i + j]) / 3; y += p.getY(ix[i + j]) / 3; z += p.getZ(ix[i + j]) / 3; }
    if (!(z > 0.048 && Math.abs(x) < 0.102 && y > 1.478 && y < 1.674)) kept.push(ix[i], ix[i + 1], ix[i + 2]);
  }
  wrap.setIndex(kept); wrap.computeVertexNormals();
  const pieces = [monkGeometry(wrap, true, v)]; wrap.dispose();
  for (const side of [-1, 1]) {
    const tail = new THREE.BoxGeometry(0.043, 0.22 + (v % 3) * 0.015, 0.009);
    tail.rotateZ(side * 0.12); tail.translate(side * 0.037, 1.425, -0.14);
    pieces.push(monkGeometry(tail, true, v)); tail.dispose();
  }
  const hood = mergeGeometries(pieces);
  const face = monkGeometry(lookParts(look).face), lo = monkGeometry(lookParts(look, false).face);
  const rec = { hood, face, head: mergeGeometries([face, hood]), far: mergeGeometries([lo, hood]) };
  for (const g of pieces) g.dispose(); lo.dispose();
  MONK_HEADS.set(v, rec);
  return rec;
}
function monkSoldiers(rt) {
  const add = rt.army.addUnit;
  rt.army.addUnit = function (group, options) {
    const u = add.call(this, group, options);
    if (u.look?.sohei && !u.look.kosode) {
      // 11/13 K109-7：長柄の僧兵は薙刀（kaito「裹頭・薙刀」）。弓はそのまま。
      naginata(u);
      // 袈裟・腹巻は元の装いのまま。骨入りの人にも共通の顔を覆う布を作らせない。
      u.look = { ...u.look, hat: 'hachimaki' };
      const rec = monkHead(u.look);
      u.head.geometry = rec.far; u.head.material = MONK_MAT;
      u.head.userData.hieiHead = rec; u.head.onBeforeRender = monkHeadLod;
    }
    return u;
  };
}
function monkNearHeads(rt) {
  // 12/01 K738 stall_kick 係 Mac（比叡山 alloc_prof の next ← monkNearHeads 68KB）：番号読みに（同じ順・同じ答え）
  for (let i1441 = 0, i1441A = rt.army.units; i1441 < i1441A.length; i1441++) { const u = i1441A[i1441];
    const h = u.human;
    if (!h || !u.look?.sohei || u.look.kosode) continue;
    if (h.hieiHood) { h.hieiHood.visible = !h.lodFar; continue; }
    const anchor = h.parts.kato || h.parts.pface;
    if (!anchor) continue;
    const rec = monkHead(u.look), hood = new THREE.Mesh(rec.hood, MONK_MAT);
    hood.matrixAutoUpdate = false; hood.matrix.copy(anchor.matrix);
    hood.castShadow = true; hood.receiveShadow = true; hood.visible = !h.lodFar;
    anchor.parent.add(hood); h.hieiHood = hood;
    // 実写の顔がまだ無い兵にも、まぶた・鼻筋・唇・頬の凹凸と縁の陰を残す。
    if (h.parts.pface) {
      h.parts.pface.geometry = rec.face; h.parts.pface.material = MONK_MAT;
      h.parts.pface.receiveShadow = true; h.parts.pface.onBeforeRender = monkFaceFixed;
    }
  }
}
// 笠の中心を保って縁を坂へ寝かせる。落ちた時だけ調べ、共通の形は変えない。
function hieiFallenHats(rt) {
  const A = rt.army, W = rt.world, dropHat = A.dropHat;
  const point = new THREE.Vector3(), normal = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0), turn = new THREE.Quaternion();
  A.dropHat = function (u) {
    if (u.hatOff) return;
    dropHat.call(this, u);
    const hat = u.hatOff;
    if (!hat?.isMesh) return;
    hat.updateMatrix(); point.set(0, 1.66, 0).applyMatrix4(hat.matrix);
    const x = point.x, z = point.z, y = u.pos.y, e = .4;
    normal.set(groundAt(W, x - e, z, y) - groundAt(W, x + e, z, y), 2 * e,
      groundAt(W, x, z - e, y) - groundAt(W, x, z + e, y)).normalize();
    hat.rotation.set(0, u.id * 2.4, 0);
    hat.quaternion.premultiply(turn.setFromUnitVectors(up, normal));
    hat.updateMatrix(); point.set(0, 1.66, 0).applyMatrix4(hat.matrix);
    hat.position.x += x - point.x; hat.position.z += z - point.z;
    contactLitter(hat, W, y);
  };
}
const near = (u, p, r) => u && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < r;
const K1756S = /[?&]k1756s=1(&|$)/.test(globalThis.location?.search || '');   // 既定は切（訳は bhelp.js K1756R）
// 12/30 クラウド m1（K1756-71）：中堂の守りは共通の「目の前に湧かせない」（bhelp.js K1228）で 110m 西の山の向こう (-150,-8) に立ち、真っ直ぐ歩いて
//   堂の裏の崖の上（8m 高い）と堂の中で止まり、本人の刃が届かず段が千秒閉じなかった。始めから西塔の道の奥（本人の 90m 先）に組み、
//   明智の手が西へ進むのと同じ道を逆に歩いて中門から打ち掛からせる。数・強さ・閉じる条件は同じ。?k1756hc=0 で前
const K1756HC = !/[?&]k1756hc=0(&|$)/.test(globalThis.location?.search || '');
const hieiCourtWay = () => [...pts('saito', 0, 8).reverse(), [-28, -25], [-21, -18], [-21.5, -11], [-21.5, -5.5], [-28, -5], [-34, -5]];
const K1756O1 = !/[?&]k1756o1=0(&|$)/.test(globalThis.location?.search || '');   // K1756 O1 の直し（12/29 K1794 で既定は入・?k1756o1=0 で前）
// 道の一部（i0〜i1 の折れ点）を、隊の歩く道筋にする
function nearHieiPath(x, z, r, skip = null) {
  for (const q of PATHS) if (q.id !== skip) for (let i = 1; i < q.pts.length; i++) {
    const [ax, az] = q.pts[i - 1], [bx, bz] = q.pts[i], dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l));
    if ((ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2 <= r * r) return true;
  }
  return false;
}
// 11/18 夜50-26（見回り ク五 act bot 293秒：本人が東塔 (-16,-28) へ抜けた後、置いて行かれた敵の新手の足軽が (77,-21) の法面で本人へ真っ直ぐ寄ろうとして20秒止まる）：
//   本人から六十m より遠く、狙いも斬り合いも無いまま十秒 1m も動けない敵の新手の兵は、山へ退いたとして外す（見えない所の詰まりで、本物の兵の枠も空く）
function hieiDropStrandedFoes(rt) {
  const me = rt.player.u, t = rt.t, pt = me.team;
  for (const u of rt.army.units) {
    const g = u.group;
    if (!u.alive || u.gone || u.team === pt || u.isPlayer || u.name || u.isStruct || u.civ || u.type === 'busho' || !g || !(g._rsv || g.isReserve) || u.atk) { u._hStr = null; continue; }
    const k = u._hStr;
    if (!k || Math.hypot(u.pos.x - k.x, u.pos.z - k.z) > 1) { u._hStr = { x: u.pos.x, z: u.pos.z, t }; continue; }
    if (t - k.t < 10 || Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 60) continue;
    try { rt.army.despawn(u); } catch (e) { /* 外せなければそのまま */ }
  }
}
// おかしい所 408（12/10）：携帯のカメラは本人の足元を見下ろし、屋根の上の炎も空の煙の柱も画面の外。「燃える坂本」「煙で前が見えぬ」と言うのに火が一度も映らなかった。
//   道の脇（芯から四〜六歩）の地べたで、焼け落ちた庇・柴垣・道端の小屋の残骸が燃える火を置き、焼け跡を敷く。地に据えるので宙に浮かない。煙の柱は一つおき（柱の数の限りを守る）。?k408=0 で前
const K408 = typeof location === 'undefined' || !/[?&]k408=0(&|$)/.test(location.search);
function groundFire(rt, x, z, size, smoke) {
  const W = rt.world;
  if (!K408 || !W || rt.over) return;
  try { W.addFire(x, z, { size, h: 0.12, blackSmoke: true, smoke }); if (W.addScorch) W.addScorch(x, z, size * 2.4, size * 1.8, x * 0.37); } catch (e) { console.warn(e); }
}
// 見下ろしの画面は本人の前後十歩ほどしか映らない（12/10 の探りで十六歩先の火は画面の上の外）。道の点ごとに一つ、芯から三歩半の脇へ、左右を替えて置く。
function roadsideFires(rt, P0, off = 3.5) {
  for (let k = 0; k + 1 < P0.length; k++) {
    const a = P0[k], b = P0[k + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, side = k % 2 ? -1 : 1;
    groundFire(rt, (a[0] + b[0]) / 2 - dz / l * off * side, (a[1] + b[1]) / 2 + dx / l * off * side, 1.1 + (k % 3) * 0.2, k % 4 === 0);
  }
}
const pts = (id, i0 = 0, i1) => pathById(id).pts.slice(i0, i1 === undefined ? undefined : i1 + 1).map(([x, z]) => [x, z]);
function walk(g, path, speed, onArrive, turnBack = false, freshRoute = false) {
  if (!g || !g.count || g.routed) return;
  const reset = turnBack || freshRoute;
  const oldHill = reset ? null : g._hillPath, oldIdx = g.pathIdx;
  if (!reset && g.order === 'path' && g.path) path = [...g.path.slice(g.pathIdx), ...path];
  // 後ろの列も曲がり角をたどる。直線の縦隊を回すと、後尾が里坊や急斜面へ振り出される。
  g._hillPath = [[g.anchor.x, g.anchor.z], ...path];
  g._hillFace = g._face ?? g.facing;
  if (!g._hillSlot) {
    g._hillSlot = g.slotPos;
    g._hillSlots = Array.from({ length: g.initial }, () => ({ x: 0, z: 0 }));
    g.slotPos = hillSlot;
  }
  for (const q of g._hillSlots) {
    // 段が変わっても、遅れた兵がまだ通っていない折れを残す。
    const join = !reset && q.join ? q.join.slice(q.joinI) : [];
    if (oldHill) join.push(...oldHill.slice(q.next, Math.min(oldIdx + 1, oldHill.length)));
    q.next = 1; q.join = join.length ? join : null; q.joinI = 0;
  }
  const leavesShrine = path.some(([x]) => x <= 138);
  for (const u of g.units) {
    const q = g._hillSlots[u.slot];
    if (!q) continue;
    q.unit = u;
    // 日吉社で戦って列を離れた兵は、参道を下って坂本の通りへ戻す。
    // 本坂の最初の点へ直行すると、里坊と参道脇の法面を横切ってしまう。
    // 本坂へ向かう道も最初は坂本の通り。最初の点だけで登山を判じない。
    if (leavesShrine && u.alive && u.pos.x > 128 && u.pos.x < 156 && u.pos.z < -3) {
      const road = pathById('hiyoshi').pts;
      let bi = 0, bd = Infinity;
      for (let i = 0; i < road.length; i++) {
        const d = Math.hypot(u.pos.x - road[i][0], u.pos.z - road[i][1]);
        if (d < bd) { bi = i; bd = d; }
      }
      // 帰りの参道を渡した後、古い「社へ入る道」を再び歩かせない。
      // 本坂の未通過の折れは順に残し、古い社前の点だけを取り除く。
      const join = (q.join || []).filter(([x, z]) => !(x > 128 && x < 156 && z < -3));
      q.join = [...road.slice(0, bi + 1).reverse(), [146, 4], ...join];
    }
  }
  // 11/6 fix61（kaito 一5）：味方の列は本人の歩み（3.7）に近い速さで登る。2.8 では本人が登り口・石段の下で五十秒待った。
  g.order = 'path'; g.path = path; g.pathIdx = 0; g.speed = g.team === 0 ? Math.max(3.5, speed || 2.4) : speed || 2.4; g.formation = 'column'; g.colW = 1;
  const [x, z] = path[path.length - 1];
  g.onArrive = onArrive || ((q) => { q.order = 'hold'; q.anchor = { x, z }; q.formation = 'column'; });
  if (g._command && !turnBack) walk(g._command, path, g.speed * 0.94, undefined, false, freshRoute);
}
function hillSlot(i, n) {
  if (!this._hillPath || this.formation !== 'column' || (this.order !== 'path' && this.order !== 'hold' && this.order !== 'attack')) return this._hillSlot(i, n);
  const q = this._hillSlots[i], cols = this.colW || 2;
  // 後から足された兵（slot が initial 以上）は持ち場の記録が無いので、元の並びに置く。
  if (!q) return this._hillSlot(i, n);
  // 倒れた前列の場所を空けたままにしない。生きた後列から順に詰める。
  // 兵固有の折れ点の記録は元の番号に残し、道を飛ばさない。
  let rank = 0;
  // 12/01 K738 stall_kick 係 Mac（比叡山 alloc_prof の next ← hillSlot 64KB）：番号読みに（同じ順・同じ答え）
  for (let i1557 = 0, i1557A = this.units; i1557 < i1557A.length; i1557++) { const u = i1557A[i1557]; if (u.slot < i && u.alive && !u.fleeing && !u.woundOut && !u.gone && !u.noTarget) rank++; }
  let back = Math.floor(rank / cols) * this.spacing * 1.3;
  const side = (rank % cols - (cols - 1) / 2) * this.spacing;
  let x = this.anchor.x, z = this.anchor.z;
  let fx = Math.sin(this._hillFace), fz = Math.cos(this._hillFace);
  let k = Math.min(this.pathIdx, this._hillPath.length - 1);
  for (; k >= 0; k--) {
    const p = this._hillPath[k], dx = x - p[0], dz = z - p[1], d = Math.hypot(dx, dz);
    if (d < 0.001) continue;
    fx = dx / d; fz = dz / d;
    if (back <= d) break;
    back -= d; x = p[0]; z = p[1];
    if (k === 0) { fx = Math.sin(this._hillFace); fz = Math.cos(this._hillFace); }
  }
  q.x = x - fx * back - fz * side;
  q.z = z - fz * back + fx * side;
  // 要が先へ進んでも、兵自身がまだ通っていない折れを飛ばさない。
  // 行き先だけを道上に置くと、遅れた兵はつづら折りの内側の急斜面を横切って詰まる。
  const u = q.unit;
  // 持ち場は1.6歩以内で到着扱いになる。曲がり角もその外側で次へ進める。
  while (u && q.join && q.joinI < q.join.length) {
    const p = q.join[q.joinI];
    if (Math.hypot(u.pos.x - p[0], u.pos.z - p[1]) < 1.8) q.joinI++;
    else { q.x = p[0]; q.z = p[1]; return q; }
  }
  while (u && q.next <= k) {
    const a = this._hillPath[q.next - 1], b = this._hillPath[q.next];
    const dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz) || 1;
    const tx = b[0] - dz / d * side, tz = b[1] + dx / d * side;
    if (Math.hypot(u.pos.x - tx, u.pos.z - tz) < 1.8) { q.next++; u._hillStall = null; continue; }
    // 11/18 夜50-26（act bot 231秒：明智光秀と供の衆が斬り合いで折れの内側 (75,3) へ押し出され、通り越した折れ (80,2) へ6m 下の法面を戻れず20秒詰まる・11回）：
    //   同じ折れへ向かったまま六秒 0.8m も動けなければ、その折れは飛ばして次の折れへ向かう
    const st = u._hillStall;
    if (!st || st.i !== q.next || Math.hypot(u.pos.x - st.x, u.pos.z - st.z) > 0.8) u._hillStall = { i: q.next, x: u.pos.x, z: u.pos.z, t: hieiClock };
    else if (hieiClock - st.t > 6 && q.next < k) { q.next++; u._hillStall = null; continue; }
    q.x = tx; q.z = tz; break;
  }
  return q;
}
const attackFrom = (q, r = 16) => { q.order = 'attack'; q.seekRange = Math.min(r, 16); q.formation = 'column'; };
let hieiClock = 0;   // 今の戦の時刻（arrived の待ちを数える。update が毎コマ入れる）
let hieiWho = null;  // 本人（arrived が、本人が持ち場に着いて先手を待つ間だけ数えるのに使う。update が毎コマ入れる）
const arrived = (g, p, r, waitRadius = r + 2) => {
  if (!g) return true;
  let alive = 0, near = 0, front = 0;
  for (const u of g.units) if (hieiResisting(u)) {
    alive++;
    // 一時の転倒を先手の全滅にせず、立ち直る兵の到着も待つ。
    if (!hieiReady(u)) continue;
    const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
    if (d < r) front++;
    const q = g._hillSlots ? g.slotPos(u.slot, g.initial) : null;
    // 一列の後尾は三十歩以上後ろになる。道上の持ち場へ着いた兵も数え、
    // 列を縮めたり、まだ曲がり角を通っていない兵を飛ばしたりしない。
    const inSlot = q && Math.hypot(u.pos.x - q.x, u.pos.z - q.z) < 3.5;
    if ((d < r + 12 || inSlot) && (!q || !q.join || q.joinI >= q.join.length)) near++;
  }
  g._hillNear = near; g._hillAlive = alive; g._hillFront = front;
  // 攻撃へ移った隊の要は敵を追って動く。到着は実際の前列と後続で判じる。
  // 前列三人と六割の後続が必要な条件は保ち、見えない要だけで待たせない。
  const full = !gone(g) && front >= Math.min(3, alive) && front > 0 && near >= Math.ceil(alive * 0.6);
  // 先手の前列が一人でも着いて八秒たてば進む。後続は山道で僧兵と打ち合いながら歩いて続く。
  //   後続の六割を待ち続けて本人が一分以上立ち尽くし、八分で打ち切られていた（10/27）。
  const key = p.x + ',' + p.z;
  if (full) { if (g._arrKey === key) g._arrSince = null; return true; }
  // 11/7：先手が討たれ尽くした時や、先手が皆よそで打ち合って前列が一人も着かない時に、文殊楼の前で段が進まず
  //   通しが二百秒以上止まった。待つ相手のいない時は待たせず、前列の誰も来ない時も本人の到着から十五秒で次へ。
  if (gone(g) || alive === 0) return true;
  // 本人が持ち場に着いて待つ時だけ数える。離れた間の時間を到着待ちに足さない。
  const waiting = hieiWho && Math.hypot(hieiWho.pos.x - p.x, hieiWho.pos.z - p.z) < waitRadius;
  if (!waiting) { if (g._arrKey === key) g._arrSince = null; return false; }
  if (g._arrKey !== key || g._arrSince == null) { g._arrKey = key; g._arrSince = hieiClock; }
  g._arrPoint = p; g._arrRadius = waitRadius;
  // 11/6 fixc1721（kaito 三2）：持ち場で何も起きないまま待たせない。前列が着いて八秒で次へ。
  // 12/11 kaito_play_1211 の7（待つだけの任務はやめる）：持ち場で先手の人数を八〜十五秒待たせない。着いて道が空いていれば二秒で次へ（?k1211hi=0 で前）
  return hieiClock - g._arrSince >= (K1211_HI ? 2 : front === 0 ? 15 : 8);
};
const K1211_HI = typeof location === 'undefined' || !/[?&]k1211hi=0(&|$)/.test(location.search);
const columnWait = (g, place) => K1211_HI ? `${place}を守れ` : g?._hillAlive
  ? g._hillFront < Math.min(3, g._hillAlive)
    ? `${place}を守れ。前列あと${Math.min(3, g._hillAlive) - g._hillFront}人を待つ`
    : g._hillNear < Math.ceil(g._hillAlive * .6)
      ? `${place}を守れ。後続あと${Math.ceil(g._hillAlive * .6) - g._hillNear}人を待つ`
      : `${place}で先手と合流`
  : '先手の戦える兵がいない。味方の旗へ戻れ';
// 携帯で距離の欄が省かれても、何人待つか分かる短い下知にする。
const columnTask = (g, place) => K1211_HI ? `${place}を守れ` : g?._hillAlive
  ? g._hillFront < Math.min(3, g._hillAlive)
    ? `${place}で前列をあと${Math.min(3, g._hillAlive) - g._hillFront}人待て`
    : `${place}で後続をあと${Math.max(0, Math.ceil(g._hillAlive * .6) - g._hillNear)}人待て`
  : '先手が戦えない。味方の旗へ戻れ';
// allow：道に残っても進んでよい守りの数（既定 0＝道が空いた時だけ）
const guardedRoad = (rt, p, allow = 0) => {
  let left = 0;
  for (const g of rt.flags.foes) if (!gone(g)) for (const u of g.units) {
    // 本道の掃討で、僧坊に入った敵まで全滅させる条件にしない。
    // 試し役も室内の敵は追わない。外へ出てきた守りは従来どおり数える。
    // 転倒は一時的で立ち直る。石段の下などでも、倒れた瞬間に掃討済みにしない。
    if (hieiResisting(u)
      && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 10
      // 案内が対象外にする別の段の兵を、本道の未掃討として数えない。
      // 同じ高さへ下りて来た守りは、従来どおり進軍を止める。
      && Math.abs(u.pos.y - rt.player.u.pos.y) < 2
      && !nakaRoomAt(u.pos.x, u.pos.z, u.pos.y)
      // 案内も試し役も追わない法面・壁の向こうの兵で、本坂の進軍を止めない。
      // 道へ出た兵と、本人から射線の通る道上の守りは引き続き退ける。
      && rt.world.onRoad(u.pos.x, u.pos.z)
      && !rt.army.wallBetween(rt.player.u.pos, rt.player.u.team, u.pos, false) && ++left > allow) return false;
  }
  return true;
};

// 復帰先も地図にある場所の名で示す。段が変わっても「本道」だけにしない。
const hieiRoadName = (F) => (F.step || 0) <= 1 ? '日吉社の参道'
  : F.step <= 3 ? '本坂' : F.step === 4 ? (F.bell2 ? '西塔への山道' : '根本中堂前の道')
    : F.step === 5 ? '西塔の山道' : '横川への山道';

// 到着を待つ間も、目前の守りと道への復帰を先に知らせる。突破の条件は変えない。
function roadProgress(rt, place) {
  const F = rt.flags;
  if (F._gHold) return `${hieiRoadName(F)}の味方の旗へ戻れ`;
  if (F.guideReturn.active) return `印をたどり、${hieiRoadName(F)}へ戻れ`;
  return Number.isFinite(F.guideRemaining)
    ? `${place} ${F.guideRemaining}m`
    : `印をたどり、${place}へ進め`;
}

// 鳥居へ着く前は道案内、着いてからは戦う相手を札と印に揃える。
function shrineGuideLabel(rt) {
  const F = rt.flags;
  if (F._gHold) return '日吉社の参道の味方の旗へ戻れ';
  if (F.guideReturn.active) return '日吉社の参道へ戻り、鳥居へ';
  return near(rt.player.u, F.hiyoshiG.anchor, 12)
    ? '鳥居の前の敵を、味方と退けよ'
    : '道の印をたどり、赤い鳥居へ';
}

function rallyProgress(rt, point, radius, place, onward) {
  const F = rt.flags;
  if (F._gHold) return `${hieiRoadName(F)}の味方の旗へ戻れ`;
  if (F.guideReturn.active) return `印をたどり、${hieiRoadName(F)}へ戻れ`;
  if (!near(rt.player.u, point, radius)) return roadProgress(rt, place);
  const ready = arrived(F.akechi, point, Math.max(10, radius));
  const clear = guardedRoad(rt, point);
  // 目前の敵と後続待ちを声でも区別する。近くの組頭の声にし、遠い光秀の使番を待たせない。
  const call = !clear ? 'fight' : !ready ? 'wait' : '';
  // 戸口への復帰・深手の手当て・退却中は、前進先の声を重ねない。
  const urgent = F.exitMarked || F.woundTask || F.dangerAt !== undefined
    || rt.player.u.hp <= rt.player.u.maxHp * .4;
  if (!urgent && call && (F.rallyCallPoint !== point || F.rallyCall !== call)
    && rt.t - (F.rallyCallT ?? -Infinity) >= 8) {
    F.rallyCallPoint = point; F.rallyCall = call; F.rallyCallT = rt.t;
    rt.say('組頭', !clear ? `${place}の敵を、味方と退けよ` : K1211_HI ? `${place}を守れ。すぐ先へ進むぞ` : `${place}を守れ。先手の列を待て`, 3);
  }
  if (!clear) return `${place}の敵を、味方と退けよ`;
  return ready ? onward : columnWait(F.akechi, place);
}

// 到着後は印も札と同じ下知にする。門の先へ進ませてから呼び戻さない。
function rallyGuideLabel(rt, point, radius, place, onward, arrivalRadius = Math.max(10, radius)) {
  const F = rt.flags;
  if (F.guideReturn.active) return `印に沿って${hieiRoadName(F)}へ戻る`;
  if (!near(rt.player.u, point, radius)) return onward;
  if (!guardedRoad(rt, point)) return `${place}の敵を退ける`;
  // 進行と同じ範囲で数え直す。広い本人の到着範囲で先手を数えない。
  const ready = arrived(F.akechi, point, arrivalRadius, Math.max(radius, arrivalRadius + 2));
  return ready ? `${place}で先手と合流` : columnTask(F.akechi, place);
}

// 布を使い切った時は巻くよう命じず、今できる退避か操作を札に出す。
function hieiTreatmentProgress(rt) {
  const p = rt.player;
  if (p.treatmentLeft <= 0) return '布は使い切った。味方の後ろで身を守れ';
  if (p.mounted) return '味方の後ろへ下がり、馬を降りよ';
  if (p.treatmentNext > rt.t) return `味方の後ろへ。手当てまであと${Math.ceil(p.treatmentNext - rt.t)}秒`;
  if (p.treatmentReady) return '止まったまま「手当て」を三秒長押し';
  return rt.flags.retreatPoint ? '退く印へ。味方の後ろで止まれ' : '来た道の味方へ戻り、後ろで止まれ';
}

// 使番は隊の要へ直進せず、坂本の通りと本坂の折れを通って下知を届ける。
// 道と投影用の入れ物は使い回し、歩けるかの調べも三分の一秒ごとにする。
const RUNNER_ROAD = [...pts('sakamoto'), ...pts('honzaka', 1), ...pts('todo', 1, 3),
  [-24, -5], [-21.5, -5.5], [-21.5, -11], ...pts('todo_n', 1), ...pts('saito', 1), ...pts('yokawa', 1)];
const RUNNER_SHRINE_E = [...pts('hiyoshi').reverse(), [158, 5], [170, 7], [184, 7]];
const RUNNER_SHRINE_W = [...pts('hiyoshi').reverse(), [146, 4], ...RUNNER_ROAD.slice(4)];
// 里坊の北へ押し出された兵は、家の裏を通って参道か東の通りへ戻る。
// 通りへの直線は里坊を横切り、既存の参道も二十歩の探索範囲から外れる。
// 12/6 K168：荷置きの陣幕（184〜192,-18〜-15）に当たりを付けたので、北の折れを幕の西の外 1.5m へ（?nok168hieicamp で前）
const K168_HC = typeof location !== 'undefined' && location.search.includes('nok168hieicamp'), RN_X = K168_HC ? 184 : 182.5;
const RUNNER_NORTH_E = [[143, -16], [148, -18], [168, -18], [RN_X, -18], [RN_X, 7], [170, 7], [158, 5]];
const RUNNER_NORTH_W = [[RN_X, -18], [168, -18], [148, -18], [143, -16], ...pts('hiyoshi').slice(0, 2).reverse(), [146, 4], ...RUNNER_ROAD.slice(4)];
const RUNNER_FROM = { x: 0, z: 0, s: 0, d: 0 }, RUNNER_TO = { x: 0, z: 0, s: 0, d: 0 };
const RUNNER_TEST = { x: 0, z: 0 };
const RUNNER_RT = { world: null, army: null };
const EXIT_NO_RECTS = [];
// 室内から本道へ直線を引かず、家具を避けて戸口の内側、外側の順に戻す。
function hieiExitWay(rt) {
  const F = rt.flags, p = rt.player.u.pos, room = nakaRoomAt(p.x, p.z, p.y);
  // 内側の点を離れた途端に案内を戻すと、敷居の前を往復して外へ出られない。
  // 戸口を抜けても、外の石段の下まで同じ出口を案内し続ける。
  if (F.exitInterior) {
    const I = F.exitInterior;
    if ((!room || room.I === I) && Math.hypot(p.x - I.doorOut.x, p.z - I.doorOut.z) > .6
      && Math.hypot(p.x - I.doorOut.x, p.z - I.doorOut.z) < 12) {
      F.exitWay.x = I.doorOut.x; F.exitWay.z = I.doorOut.z;
      F.exitWay.y = groundAt(rt.world, I.doorOut.x, I.doorOut.z, p.y);
      return F.exitWay;
    }
    F.exitInterior = null;
  }
  if (!room || !['hiei', 'hieizan'].includes(room.I.profile)) return null;
  const I = room.I, out = F.exitWay, local = F.exitLocal;
  const dx = p.x - I.x, dz = p.z - I.z;
  const ix = I.doorIn.x - I.x, iz = I.doorIn.z - I.z;
  if (Math.hypot(p.x - I.doorIn.x, p.z - I.doorIn.z) < .9) {
    F.exitInterior = I;
    out.x = I.doorOut.x; out.z = I.doorOut.z; out.y = groundAt(rt.world, out.x, out.z, p.y);
  } else {
    const lx = dx * I.c - dz * I.s, lz = dx * I.s + dz * I.c;
    const tx = ix * I.c - iz * I.s, tz = ix * I.s + iz * I.c;
    let best = Infinity;
    // 机の上へ乗った時は、道探しの始点も家具の外へ戻す必要がある。
    const rects = room.lv.layout.paths?.rects || EXIT_NO_RECTS;
    for (const r of rects) if (lx > r.x0 && lx < r.x1 && lz > r.z0 && lz < r.z1) {
      for (let k = 0; k < 4; k++) {
        const x = k === 0 ? r.x0 - .08 : k === 1 ? r.x1 + .08 : lx;
        const z = k === 2 ? r.z0 - .08 : k === 3 ? r.z1 + .08 : lz;
        if (Math.abs(x) > room.lv.w / 2 - .3 || Math.abs(z) > room.lv.d / 2 - .3) continue;
        let blocked = false;
        for (const v of rects) if (x > v.x0 && x < v.x1 && z > v.z0 && z < v.z1) { blocked = true; break; }
        const d = Math.hypot(x - lx, z - lz) + .1 * Math.hypot(x - tx, z - tz);
        if (!blocked && d < best) { best = d; local.x = x; local.z = z; }
      }
    }
    if (!Number.isFinite(best)) interiorWaypoint(room.lv.layout, lx, lz, tx, tz, local);
    out.x = I.x + local.x * I.c + local.z * I.s;
    out.z = I.z - local.x * I.s + local.z * I.c; out.y = room.lv.y;
  }
  return out;
}
// 11/18 k365-cloud-43（K365② 重さ）：同じ兵の同じ区間（25cm 刻み）を0.25秒の内に何度も調べ直していた
//   （道案内・使番・退きの候補選び。W.heightAt が描かずの自己時間の15.6%）。0.25秒の間は前の答えを使う。
// 軍は WeakRef で覚える（物で持つと、戦を出た後も前の戦の Army→World→Scene を掴み続けた。11/23 mem-retain 比叡山）
const RUNNER_MEMO = new Map(); let runnerMemoT = -1, runnerMemoArmy = null;
function runnerClear(army, u, a, b) {
  const tq = Math.floor((army.time || 0) * 4);
  if (tq !== runnerMemoT || runnerMemoArmy?.deref() !== army) { RUNNER_MEMO.clear(); runnerMemoT = tq; runnerMemoArmy = new WeakRef(army); }
  const key = u.id + ':' + Math.round(a.x * 4) + ':' + Math.round(a.z * 4) + ':' + Math.round(b.x * 4) + ':' + Math.round(b.z * 4);
  const memo = RUNNER_MEMO.get(key);
  if (memo !== undefined) return memo;
  const ok = runnerClearNow(army, u, a, b);
  RUNNER_MEMO.set(key, ok);
  return ok;
}
function runnerClearNow(army, u, a, b) {
  if (army.wallBetween(a, u.team, b, false)) return false;
  const W = army.world, player = u.isPlayer && army.hieiGuideWorld;
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (player ? .6 : 1.2));
  RUNNER_RT.world = army.world; RUNNER_RT.army = army;
  let previous = player ? groundAt(W, a.x, a.z, u.pos.y) : 0, px = a.x, pz = a.z;
  for (let i = 1; i <= n; i++) {
    const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n;
    let h = player ? groundAt(W, x, z, previous) : 0;
    // 使番の広い体幅と地面だけの高さで、本人が通った門・敷居を塞がない。
    // 上り下りは本人と同じ一歩の判定、壁は歩兵の体幅で調べる。
    if (player && !army.hieiGuidePlayer.canStep(px, pz, x, z, previous)) {
      // 六十センチの検査では、歩いて登れる石段も一段九十センチ超と誤る。
      // 止まった区間だけ二十センチ以下に分け、実際の一歩と同じ条件で調べる。
      const steps = Math.max(1, Math.ceil(Math.hypot(x - px, z - pz) / .2));
      let sx = px, sz = pz, sy = previous;
      for (let j = 1; j <= steps; j++) {
        const nx = px + (x - px) * j / steps, nz = pz + (z - pz) * j / steps;
        if (!army.hieiGuidePlayer.canStep(sx, sz, nx, nz, sy)) return false;
        const ny = groundAt(W, nx, nz, sy);
        RUNNER_RT.world = player;
        if (runnerBlocked(RUNNER_RT, nx, nz, .45, ny)) return false;
        sx = nx; sz = nz; sy = ny;
      }
      h = sy;
    }
    RUNNER_RT.world = player || W;
    if (runnerBlocked(RUNNER_RT, x, z, player ? .45 : .7, player ? h : undefined)) return false;
    previous = h; px = x; pz = z;
  }
  return true;
}
// 道上の二点でも、直線がつづら折りの外へ出るなら折れ点を通す。
// 本人が道外から戻る時も、合流後につづら折りを横切らせない。
// 道外にいる兵の戦いと、道へ入るまでの復帰の歩みは保つ。
function roadClear(army, u, a, b) {
  if (!runnerClear(army, u, a, b)) return false;
  const W = army.world;
  let joined = W.onRoad(a.x, a.z);
  if (!u.isPlayer && (!joined || !W.onRoad(b.x, b.z))) return true;
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .8);
  for (let i = 1; i <= n; i++) {
    const onRoad = W.onRoad(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n);
    if (joined && !onRoad) return false;
    joined = joined || onRoad;
  }
  return true;
}
// 休む印は道の中央寄りへ置く。道の端の法面は、道上判定だけでは除けない。
// 足一人分の余白と横断勾配を調べる。探索用の物や形は作り足さない。
function hieiRestPoint(rt, point) {
  const W = rt.world, x = point.x, z = point.z;
  for (const path of PATHS) {
    const margin = Math.max(.2, path.w - .55);
    for (let i = 1; i < path.pts.length; i++) {
      const a = path.pts[i - 1], b = path.pts[i];
      const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
      if (length < .001) continue;
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (length * length)));
      if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) > margin) continue;
      const nx = dz / length * .45, nz = -dx / length * .45;
      if (Math.abs(W.heightAt(x + nx, z + nz) - W.heightAt(x - nx, z - nz)) <= .35) return true;
    }
  }
  return false;
}
function runnerPoint(path, p, out, army, u) {
  out.d = Infinity;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    const x = a[0] + dx * t, z = a[1] + dz * t, d = Math.hypot(p.x - x, p.z - z);
    if (d >= out.d || army && d > 20) continue;
    if (army) { RUNNER_TEST.x = x; RUNNER_TEST.z = z; if (!roadClear(army, u, p, RUNNER_TEST)) continue; }
    out.x = x; out.z = z; out.s = i - 1 + t; out.d = d;
  }
}
// 本道への直線が塀や法面で塞がれた時だけ、近い小道と僧坊の外周をたどる。
// 点と探索の入れ物は設営時に作る。近い二十四歩だけ、失敗後は三秒あける。
function makeGuideDetour() {
  const points = [];
  const segment = (ax, az, bx, bz, spacing = 3) => {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / spacing));
    for (let i = 0; i <= n; i++) points.push({ x: ax + (bx - ax) * i / n, z: az + (bz - az) * i / n });
  };
  for (const path of PATHS) for (let i = 1; i < path.pts.length; i++) {
    // 狭い本坂だけ一歩刻みにする。三歩刻みでは石段の角の通れる点を飛ばす。
    const a = path.pts[i - 1], b = path.pts[i]; segment(a[0], a[1], b[0], b[1], path.id === 'honzaka' ? 1 : 3);
  }
  for (const b of BUILDINGS) if (b.enterable && !b.lite) {
    const c = Math.cos(b.rot || 0), s = Math.sin(b.rot || 0), w = b.w / 2 + 1.5, d = b.d / 2 + 1.5;
    const corners = [[-w, -d], [w, -d], [w, d], [-w, d]];
    for (let i = 0; i < 4; i++) {
      const a = corners[i], q = corners[(i + 1) % 4];
      segment(b.x + a[0] * c + a[1] * s, b.z - a[0] * s + a[1] * c,
        b.x + q[0] * c + q[1] * s, b.z - q[0] * s + q[1] * c);
    }
  }
  // 道から離れた法面にも復帰の折れを探す。入れ物は設営時に確保する。
  const groundStart = points.length;
  for (let z = -4; z <= 4; z++) for (let x = -4; x <= 4; x++) points.push({ x: 0, z: 0 });
  const fineStart = points.length;
  // 三歩刻みだけでは、足元の狭い曲がり角を丸ごと飛ばしてしまう。
  // 近い三歩だけ四分の三歩刻みで補う。点と探索の配列は設営時に共用する。
  for (let z = -4; z <= 4; z++) for (let x = -4; x <= 4; x++) {
    if (x % 4 === 0 && z % 4 === 0) continue;
    points.push({ x: 0, z: 0 });
  }
  return { points, groundStart, fineStart, local: new Int32Array(points.length), parent: new Int32Array(points.length), queue: new Int32Array(points.length),
    route: new Int32Array(points.length), length: 0, index: 0, key: null, retry: -1,
    forwardKey: null, goal: { x: 0, z: 0 } };
}
function guideDetour(rt, R, key, F = rt.flags, target = null) {
  const D = F.guideDetour, u = rt.player.u, p = u.pos;
  // 前へ進む迂回は本道をたどる。道を外れた本人の帰路は従来どおり探す。
  const clear = roadClear;
  if (D.key !== key) { D.key = key; D.length = 0; D.retry = -1; }
  // 試し役の到着半径と揃え、狭い角を一歩手前で飛ばさない。
  while (D.index < D.length && Math.hypot(p.x - D.points[D.route[D.index]].x, p.z - D.points[D.route[D.index]].z) < .35) D.index++;
  if (D.index < D.length && clear(rt.army, u, p, D.points[D.route[D.index]])) return D.points[D.route[D.index]];
  D.length = 0;
  if (rt.t < D.retry) return null;
  D.retry = rt.t + 3; D.parent.fill(-2);
  // 通常の道への復帰が失敗した時だけ、周囲十二歩の地面を調べる。
  // 次の探索まで座標を保ち、歩いている途中の印を動かさない。
  let ground = D.groundStart;
  for (let z = -4; z <= 4; z++) for (let x = -4; x <= 4; x++) {
    const q = D.points[ground++]; q.x = p.x + x * 3; q.z = p.z + z * 3;
  }
  for (let z = -4; z <= 4; z++) for (let x = -4; x <= 4; x++) {
    if (x % 4 === 0 && z % 4 === 0) continue;
    const q = D.points[ground++]; q.x = p.x + x * .75; q.z = p.z + z * .75;
  }
  let head = 0, tail = 0, count = 0;
  for (let i = 0; i < D.points.length; i++) {
    const q = D.points[i], d = Math.hypot(q.x - p.x, q.z - p.z);
    if (d > 24 || target && !rt.world.onRoad(q.x, q.z)) continue;
    D.local[count++] = i;
    if (d < 7 && clear(rt.army, u, p, q)) { D.parent[i] = -1; D.queue[tail++] = i; }
  }
  while (head < tail) {
    const i = D.queue[head++], a = D.points[i];
    if (!target) runnerPoint(R, a, RUNNER_TO, rt.army, u);
    if (target ? Math.hypot(a.x - target.x, a.z - target.z) < 7 && clear(rt.army, u, a, target) : RUNNER_TO.d < 1.2) {
      for (let k = i; k >= 0; k = D.parent[k]) D.route[D.length++] = k;
      for (let lo = 0, hi = D.length - 1; lo < hi; lo++, hi--) {
        const k = D.route[lo]; D.route[lo] = D.route[hi]; D.route[hi] = k;
      }
      D.index = 0;
      return D.points[D.route[0]];
    }
    for (let k = 0; k < count; k++) {
      const j = D.local[k];
      if (D.parent[j] !== -2) continue;
      const q = D.points[j];
      // 細かい地面同士は隣へだけつなぎ、遠い点への通行検査を増やさない。
      if (Math.hypot(q.x - a.x, q.z - a.z) > (i >= D.fineStart && j >= D.fineStart ? 1.1 : 7)) continue;
      if (!clear(rt.army, u, a, q)) continue;
      D.parent[j] = i; D.queue[tail++] = j;
    }
  }
  return null;
}
// 道探しが失敗した時は、実際に歩いた足跡を逆にたどる。
// 法面から本道への直線を作らず、一歩ずつ壁と足場を調べ直す。
function hieiBacktrack(rt) {
  const F = rt.flags, T = F.guideTrail, p = rt.player.u.pos;
  if (!F._gHold) {
    F.trailActive = false;
    T.checked = null;
    const last = T.count ? T.points[(T.start + T.count - 1) % T.points.length] : null;
    if (last && Math.hypot(last.x - p.x, last.z - p.z) < .6) return;
    // 転落や場所の飛び越しを、歩いて戻れる足跡として残さない。
    if (last && (Math.hypot(last.x - p.x, last.z - p.z) > 3 || Math.abs(last.y - p.y) > 1)) T.count = 0;
    const q = T.points[(T.start + T.count) % T.points.length];
    q.x = p.x; q.z = p.z; q.y = p.y;
    if (T.count < T.points.length) T.count++;
    else T.start = (T.start + 1) % T.points.length;
    return;
  }
  F.trailActive = false;
  while (T.count) {
    const q = T.points[(T.start + T.count - 1) % T.points.length];
    if (Math.hypot(q.x - p.x, q.z - p.z) < .35) { T.count--; continue; }
    // 通れない足跡の先へ印を飛ばさない。通常の道探しは引き続き行う。
    if (T.checked !== q || rt.t >= T.next) {
      T.checked = q; T.next = rt.t + .5;
      // 押し出されて最後の点が遠くなっても、近い古い点を調べる。
      // 三歩を超える点への直行は許さず、履歴は失敗時にも残す。
      T.clear = Math.hypot(q.x - p.x, q.z - p.z) <= 3
        && runnerClear(rt.army, rt.player.u, p, q);
      // 押し合いで最後の足跡だけが柱や階段の横へ隠れても、そこで戻り道を
      // 捨てない。三歩以内の古い足跡まで、壁と足場を調べ直してつなぐ。
      // 通れる点がない時は履歴を残し、半秒後に同じ範囲を調べる。
      if (!T.clear) for (let skip = 1; skip < Math.min(T.count, 8); skip++) {
        const back = T.points[(T.start + T.count - 1 - skip) % T.points.length];
        const d = Math.hypot(back.x - p.x, back.z - p.z);
        if (d < .35 || d > 3 || !runnerClear(rt.army, rt.player.u, p, back)) continue;
        T.count -= skip; T.checked = back; T.clear = true;
        break;
      }
    }
    if (!T.clear) return;
    F._gp.x = T.checked.x; F._gp.z = T.checked.z; F.trailActive = true;
    return;
  }
}
// 接敵で折れ点を通り過ぎても、古い印へ戻らない。半秒ごとに今いる道の区間を読み直す。
function hieiGuide(rt, R, key, F = rt.flags) {
  const u = rt.player.u, back = F.guideReturn;
  const D = F.guideDetour;
  // 道の上でも、次の折れへの直線が柱や法面を横切ることがある。
  // 一度選んだ迂回は折れ点に着くまで保ち、半秒後の最短投影で門へ戻さない。
  // 物陰へ退いて道を外れた後は、本道だけを使う前進の探索を続けない。
  // 先に地面を通る復帰経路へ切り替える。壁・崖の判定はそのまま守る。
  if (D.forwardKey === key && rt.world.onRoad(u.pos.x, u.pos.z)
      && Math.hypot(u.pos.x - D.goal.x, u.pos.z - D.goal.z) > .35) {
    if (rt.t >= back.t) {
      back.t = rt.t + .5;
      const q = roadClear(rt.army, u, u.pos, D.goal) ? D.goal : guideDetour(rt, R, key, F, D.goal);
      F._gHold = !q;
      if (q) { F._gp.x = q.x; F._gp.z = q.z; }
      // 接敵で別の区間へ押された時は、通れない古い角を持ち続けず現在地から選び直す。
      else D.forwardKey = null;
    }
    return;
  }
  if (D.forwardKey !== null) {
    D.forwardKey = null; D.key = null; D.length = 0; D.retry = -1; back.t = -1;
  }
  if (rt.t >= back.t || F._gKey !== key) {
    back.t = rt.t + .5; back.active = false;
    F._gKey = key;
    runnerPoint(R, u.pos, RUNNER_FROM, rt.army, u);
    // 最短の合流点が幹や塀で塞がれていても、同じ道の少し先へ戻れるか調べる。
    // 通常の投影が全て失敗した時だけ、半秒ごとに既存の入れ物で探す。
    if (!Number.isFinite(RUNNER_FROM.d)) for (let i = 1; i < R.length; i++) {
      const a = R[i - 1], b = R[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3));
      for (let j = 0; j <= n; j++) {
        const t = j / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
        const d = Math.hypot(x - u.pos.x, z - u.pos.z);
        if (d > 20 || d >= RUNNER_FROM.d) continue;
        RUNNER_TEST.x = x; RUNNER_TEST.z = z;
        if (!roadClear(rt.army, u, u.pos, RUNNER_TEST)) continue;
        RUNNER_FROM.x = x; RUNNER_FROM.z = z; RUNNER_FROM.s = i - 1 + t; RUNNER_FROM.d = d;
      }
    }
    F._gHold = !Number.isFinite(RUNNER_FROM.d);
    if (F._gHold) {
      const detour = guideDetour(rt, R, key, F);
      if (detour) { back.x = detour.x; back.z = detour.z; back.active = true; F._gHold = false; }
    } else { F.guideDetour.length = 0; F.guideDetour.retry = -1; }
    if (F._gHold) F.guideRemaining = null;
    if (Number.isFinite(RUNNER_FROM.d)) {
      F._gI = Math.min(R.length - 1, Math.floor(RUNNER_FROM.s) + 1);
      back.x = RUNNER_FROM.x; back.z = RUNNER_FROM.z;
      // 道幅の中へ戻ったら前進を再開する。中心線まで戻し続けると、
      // 狭い道で兵を避けるたびに横向きの案内が残ってしまう。
      // 次の折れまで道を通れるかは、この下の roadClear で引き続き調べる。
      if (RUNNER_FROM.d > 2.6 || RUNNER_FROM.d > 1.2 && !rt.world.onRoad(u.pos.x, u.pos.z)) {
        back.active = true;
      }
      let left = RUNNER_FROM.d;
      const a = R[Math.floor(RUNNER_FROM.s)], b = R[F._gI];
      left += Math.hypot(b[0] - a[0], b[1] - a[1]) * (1 - (RUNNER_FROM.s % 1));
      for (let i = F._gI + 1; i < R.length; i++) left += Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]);
      F.guideRemaining = Math.round(left);
      // 自動操作も画面と同じ区間へ戻す。戦っている間に別の古い折れ点を残さない。
      F._botKey = key; F._botI = F._gI;
    }
  }
  if (F._gHold) { F._gp.x = u.pos.x; F._gp.z = u.pos.z; return; }
  while (!back.active && F._gI < R.length - 1 && Math.hypot(R[F._gI][0] - u.pos.x, R[F._gI][1] - u.pos.z) < 1.8) {
    // 角に近いだけで次の区間へ向けると、狭いつづら折りの内側を切る。
    // 次の印まで道上を歩ける時だけ角を省き、通れなければ角まで進める。
    const next = R[F._gI + 1], dx = next[0] - u.pos.x, dz = next[1] - u.pos.z;
    const d = Math.hypot(dx, dz), k = d > 7 ? 7 / d : 1;
    RUNNER_TEST.x = u.pos.x + dx * k; RUNNER_TEST.z = u.pos.z + dz * k;
    if (!rt.world.onRoad(RUNNER_TEST.x, RUNNER_TEST.z) || !roadClear(rt.army, u, u.pos, RUNNER_TEST)) break;
    F._gI++;
  }
  if (back.active) {
    // 復帰先が遠い時も目前の歩ける区間を示す。谷の向こうの一点へ矢印を飛ばさない。
    // 距離の札は本道までの全距離を保ち、歩く向きだけ四歩先に置く。
    const dx = back.x - u.pos.x, dz = back.z - u.pos.z, d = Math.hypot(dx, dz), k = d > 4 ? 4 / d : 1;
    F._gp.x = u.pos.x + dx * k; F._gp.z = u.pos.z + dz * k;
    return;
  }
  const x = R[F._gI][0], z = R[F._gI][1], dx = x - u.pos.x, dz = z - u.pos.z;
  const d = Math.hypot(dx, dz), k = d > 7 ? 7 / d : 1;
  RUNNER_TEST.x = u.pos.x + dx * k; RUNNER_TEST.z = u.pos.z + dz * k;
  const close = roadClear(rt.army, u, u.pos, RUNNER_TEST) && rt.world.onRoad(RUNNER_TEST.x, RUNNER_TEST.z);
  // 通れる土でも、折れ線の外なら法面への近道にしない。
  if (!close) {
    // 道の端から角へ直行できなくても、今いる区間の中心へは戻れる。
    // 三歩刻みの迂回探しを始める前に、既に通れると調べた合流点を使う。
    // 八十センチ以内の点は試し役が到着扱いにするので、居残る印にはしない。
    if (Math.hypot(back.x - u.pos.x, back.z - u.pos.z) > .8
        && roadClear(rt.army, u, u.pos, back)) {
      back.active = true;
      F._gp.x = back.x; F._gp.z = back.z;
      return;
    }
    D.forwardKey = key; D.key = null; D.length = 0; D.retry = -1;
    D.goal.x = x; D.goal.z = z;
    const q = guideDetour(rt, R, key, F, D.goal);
    F._gHold = !q;
    if (q) { F._gp.x = q.x; F._gp.z = q.z; }
    return;
  }
  F._gp.x = close ? RUNNER_TEST.x : x; F._gp.z = close ? RUNNER_TEST.z : z;
}
// 印は目前の折れ点へ置き、札の距離は目的地までの道のりを示す。
// 印は七歩以内なので、足元の矢印も一歩余りから出して曲がる方向を伝える。
// 道を外れた時だけ、本道へ戻る点までを数える。
function hieiGuideDistance(rt, F = rt.flags) {
  const p = rt.player.u.pos;
  if (F.guideReturn.active) return Math.hypot(F.guideReturn.x - p.x, F.guideReturn.z - p.z);
  return F.guideRemaining ?? Math.hypot(F._gp.x - p.x, F._gp.z - p.z);
}
// 道への復帰や戸口からの退出を、近いだけの敵の構え方で隠さない。
// 本人へ届く打ち込みだけは受けられるように、守りの案内を残す。
function hieiMeleeGuide(rt, enemy) {
  const F = rt.flags, p = rt.player.u;
  // 倒れかけ・退避中の兵に残った攻撃の記録で、本道への復帰を止めない。
  if (!hieiReady(enemy)
    || !enemy.sidearm && (enemy.type === 'bow' || enemy.type === 'gun')) return false;
  const d = Math.hypot(enemy.pos.x - p.pos.x, enemy.pos.z - p.pos.z);
  if (Math.abs(enemy.pos.y - p.pos.y) >= 2 || rt.army.wallBetween(p.pos, p.team, enemy.pos, false)) return false;
  // 案内中の相手自身の打ち込みだけを残す。別の敵の攻撃を理由に、
  // 道の外の相手へ向き直らせない。本道へ戻る間も目前の一撃は受ける。
  // 狙っているだけの兵や打ち終えた振りは、目前の攻撃に数えない。
  const striking = enemy.atk?.target === p || enemy.swing?.target === p && !enemy.swing.done
    || enemy.charging && enemy.cv === 'in' && enemy.target === p;
  if (d <= 3 && striking) return true;
  if (F.exitMarked || F._gHold || F.guideReturn?.active || d > 7) return false;
  // 平常時にも本道の検査を通す。近いだけの法面・別の段・室内へは誘わない。
  return rt.world.onRoad(p.pos.x, p.pos.z) && rt.world.onRoad(enemy.pos.x, enemy.pos.z)
    && !nakaRoomAt(enemy.pos.x, enemy.pos.z, enemy.pos.y)
    && roadClear(rt.army, p, p.pos, enemy.pos);
}
// 足元の印が本人や門に隠れても、短い任務札で戻る向きを読めるようにする。
// 新しい行き先は探さず、通行を調べた直近の印と画面の向きだけを使う。
function hieiReturnTask(rt, text, destination) {
  const p = rt.player.u.pos, q = rt.flags._gp;
  const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
  if (d < .35) return text;
  const yaw = rt.player.yaw + (rt.player.camYawOff || 0);
  const right = -dx * Math.cos(yaw) + dz * Math.sin(yaw);
  const forward = dx * Math.sin(yaw) + dz * Math.cos(yaw);
  const turn = right >= 0 ? '右' : '左';
  if (forward < -d * .35) return `${turn}へ振り向き、${destination}`;
  if (Math.abs(right) > d * .65) return `${turn}へ向き、${destination}`;
  return text;
}
function stairsGuideLabel(rt) {
  const F = rt.flags;
  if (F._gHold) return '本坂の味方の旗へ戻れ';
  if (F.guideReturn.active) return '本坂の道へ戻る';
  if (near(rt.player.u, P.stairsFoot, 9)) {
    if (!guardedRoad(rt, P.stairsFoot)) return '本坂の石段の下の敵を退けよ';
    if (!F.stairsReady) return columnTask(F.akechi, '本坂の石段の下');
    return '先手と本坂の石段を登れ';
  }
  return '本坂の石段まで・道なり';
}
function hillRoad(from, to) {
  const north = from.x > 156 && from.z < -3 ? from : to.x > 156 && to.z < -3 ? to : null;
  if (north) {
    const other = north === from ? to : from;
    return other.x > 150 && other.z >= -3 ? RUNNER_NORTH_E : RUNNER_NORTH_W;
  }
  // 里坊の西へ追い出された兵も、参道を回って坂本の通りへ戻る。
  const shrine = from.x > 120 && from.z < -3 ? from : to.x > 120 && to.z < -3 ? to : null;
  const other = shrine === from ? to : from;
  return shrine ? other.x > 150 && other.z >= -3 ? RUNNER_SHRINE_E : RUNNER_SHRINE_W : RUNNER_ROAD;
}
// 退く時の帰路。山麓の参道も含め、各隊が来た道へ戻る。
function retreatPath(pos) {
  const path = hillRoad(pos, P.spawn);
  runnerPoint(path, pos, RUNNER_FROM);
  runnerPoint(path, P.spawn, RUNNER_TO);
  const from = RUNNER_FROM.s, to = RUNNER_TO.s;
  const bends = to > from ? path.slice(Math.floor(from) + 1, Math.ceil(to))
    : path.slice(Math.floor(to) + 1, Math.ceil(from)).reverse();
  return [[RUNNER_FROM.x, RUNNER_FROM.z], ...bends, [RUNNER_TO.x, RUNNER_TO.z]];
}
// 深手・組の崩れでは、敗北が決まる前から退く道を示す。道の読み直しは一秒おき。
function hieiRetreatGuide(rt) {
  const F = rt.flags, u = rt.player.u;
  if ((F.retreatGuideT ?? -1) > rt.t) return;
  F.retreatGuideT = rt.t + 1;
  const danger = u.hp <= u.maxHp * .4 || F.dangerAt !== undefined;
  if (!danger) {
    if (F.retreatPoint) { F.retreatPoint = null; rt.unmark('retreat'); }
    F.retreatRoute = null;
    return;
  }
  // 退き始めに帰路を作り、進む時と同じ幹・塀・道の折れの検査を通す。
  // 毎秒配列を作らず、前進の印とは別の入れ物で道への復帰もたどる。
  const guide = F.retreatGuide;
  if (!F.retreatRoute) { F.retreatRoute = retreatPath(u.pos); guide._gKey = null; }
  hieiGuide(rt, F.retreatRoute, 'retreat', guide);
  if (guide._gHold) {
    if (F.retreatPoint) { F.retreatPoint = null; rt.unmark('retreat'); }
    return;
  }
  if (!F.retreatPoint) {
    F.retreatPoint = guide._gp;
    rt.marker('retreat', () => rt.flags.retreatPoint, () => F.dangerAt !== undefined ? '来た道へ退く' : '道へ戻り、下がって手当て',
      { h: 2, guidePriority: 500, guideAlways: true, routeDistance: () => hieiGuideDistance(rt, guide) });
  }
}

// 共通の理由の文に、この戦だけ小さな図を添える。倒れた札ごとに一度だけ作る。
function hieiDownPicture(rt) {
  if (rt.player.u.alive) return;
  const rainMark = document.getElementById('rain-mark');
  if (rainMark) rainMark.hidden = true;
  const dialog = document.querySelector('.battle-retry');
  if (!dialog || dialog.querySelector('[data-hiei-wound]')) return;
  const h = rt.player.lastHit, known = h && (rt._downT ?? rt.t) - h.t < 6;
  const fire = known && h.kind === 'fire', fall = known && h.kind === 'fall';
  const from = known ? h.back ? '後ろ' : h.side ? '横' : '正面' : '';
  const weapon = known ? h.kind === 'gun' ? '鉄砲' : h.kind === 'arrow' ? '矢' : h.weapon === 'sword' ? '刀' : h.weapon === 'spear' ? '槍' : '打ち込み' : '';
  const label = fire ? '火で傷を負った' : fall ? '高い所から落ちた' : known ? `${from}から${weapon}` : '傷が重なった';
  const detail = known && h.mobbed ? '敵に囲まれていた' : known && (h.guardBroken || h.exhausted) ? '気力が足りなかった' : '本人から見た傷の図';
  const arrow = fire ? '<path d="M36 24 Q20 39 30 49 Q46 59 54 43 Q59 33 48 22 L44 36 Z" fill="#e38a74"/>'
    : fall ? '<path d="M14 15 H30 V42 M23 34 L30 42 L37 34"/>'
    : !known ? '<path d="M33 27 L51 45 M51 27 L33 45"/>'
    : h.back ? '<path d="M42 66 V49 M36 55 L42 49 L48 55"/>'
    : h.side ? '<path d="M75 36 H55 M61 30 L55 36 L61 42"/>'
    : '<path d="M42 6 V23 M36 17 L42 23 L48 17"/>';
  const picture = document.createElement('div'); picture.dataset.hieiWound = '';
  picture.style.cssText = 'display:flex;align-items:center;gap:8px;margin:0 0 8px;font-size:15px;line-height:1.4';
  picture.innerHTML = `<svg viewBox="0 0 80 72" role="img" aria-label="${label}。${detail}" style="display:block;width:80px;height:72px;flex-shrink:0"><g fill="none" stroke="#ece4d2" stroke-width="2"><circle cx="42" cy="30" r="5"/><path d="M42 35 V44 M34 39 H50 M42 44 L35 49 M42 44 L49 49"/></g><g fill="none" stroke="#e38a74" stroke-width="3" stroke-linejoin="round">${arrow}</g></svg><div aria-hidden="true">${label}<br>${detail}</div>`;
  dialog.querySelector('.retry-actions')?.before(picture);
}
// 横隊の持ち場が里坊や法面の中へ出た時は、歩ける参道へ寄せる。
function followSlot(i, n) {
  const want = this._followSlot(i, n), army = this._hieiArmy;
  if (this.order !== 'follow') return want;
  const q = this._followPoints[i];
  if (q.t > army.time) return q;
  q.t = army.time + 0.33; q.x = want.x; q.z = want.z;
  RUNNER_RT.world = army.world; RUNNER_RT.army = army;
  if (!runnerBlocked(RUNNER_RT, want.x, want.z)) return q;
  const u = this.units.find((o) => o.slot === i);
  if (!u) return q;
  runnerPoint(hillRoad(u.pos, want), want, RUNNER_TO);
  if (RUNNER_TO.d <= 20 && !runnerBlocked(RUNNER_RT, RUNNER_TO.x, RUNNER_TO.z)) {
    q.x = RUNNER_TO.x; q.z = RUNNER_TO.z;
  }
  return q;
}
function runnerWay(army, u, want) {
  if (u._fireJob && !u.target && !u.atk && !u.fleeing) want = u._fireJob.point;
  // 接敵中も参道を通す。敵を狙った途端に里坊や石段脇へ直進させない。
  const fighting = u.target?.alive && !u.target.isStruct && !u.fleeing && !u.group?.routed;
  if (!fighting && !u._fireJob && !u.group?.isRunner && !u.isPlayer && !(u.group?._hillPath && !u.target) && !(u.group?.isPlayerSquad && u.group.order === 'follow' && !u.target)) return want;
  const q = u._hieiWay || (u._hieiWay = { x: 0, z: 0, t: -1, active: false });
  if (q.t > army.time && (!q.active || Math.hypot(q.x - u.pos.x, q.z - u.pos.z) > 1)) return q.active ? q : want;
  q.t = army.time + 0.33; q.active = false;
  if (Math.hypot(want.x - u.pos.x, want.z - u.pos.z) < (u._fireJob ? 19 : 14) && roadClear(army, u, u.pos, want)) return want;
  const path = hillRoad(u.pos, want);
  runnerPoint(path, u.pos, RUNNER_FROM, army, u); runnerPoint(path, want, RUNNER_TO);
  if (!Number.isFinite(RUNNER_FROM.d) || RUNNER_TO.d > 20) return want;
  q.active = true;
  if (RUNNER_FROM.d > 1.2) { q.x = RUNNER_FROM.x; q.z = RUNNER_FROM.z; return q; }
  const forward = RUNNER_TO.s > RUNNER_FROM.s;
  let i = forward ? Math.floor(RUNNER_FROM.s) + 1 : Math.ceil(RUNNER_FROM.s) - 1;
  if (i >= 0 && i < path.length && Math.hypot(path[i][0] - u.pos.x, path[i][1] - u.pos.z) < 1.2) {
    const next = i + (forward ? 1 : -1);
    // 角の手前で次へ向けると、歩ける土でも本坂の内側の法面を横切る。
    // 本人は次の区間まで道上を通れる時だけ角を省く。
    if (!u.isPlayer) i = next;
    else if (next >= 0 && next < path.length) {
      RUNNER_TEST.x = path[next][0]; RUNNER_TEST.z = path[next][1];
      if (roadClear(army, u, u.pos, RUNNER_TEST)) i = next;
    }
  }
  if (i < 0 || i >= path.length || (forward ? i > RUNNER_TO.s : i < RUNNER_TO.s)) {
    q.x = RUNNER_TO.x; q.z = RUNNER_TO.z;
  } else { q.x = path[i][0]; q.z = path[i][1]; }
  if (!(u.isPlayer ? roadClear(army, u, u.pos, q) : runnerClear(army, u, u.pos, q)) && RUNNER_FROM.d > 0.2) { q.x = RUNNER_FROM.x; q.z = RUNNER_FROM.z; }
  return q;
}

// 建物を作った後、開戦前に列の端まで当たりを調べる。人も陣形の間隔も縮めない。
function outdoorBlocked(rt, x, z) {
  if (runnerBlocked(rt, x, z)) return true;
  for (const b of BUILDINGS) {
    if (b.lite || ['romon', 'chumon', 'kairo', 'roka', 'torii', 'haka'].includes(b.kind)) continue;
    const c = Math.cos(b.rot || 0), sn = Math.sin(b.rot || 0), dx = x - b.x, dz = z - b.z;
    if (Math.abs(dx * c - dz * sn) < b.w / 2 + .75 && Math.abs(dx * sn + dz * c) < b.d / 2 + .75) return true;
  }
  return false;
}
function placePeople(rt, g) {
  const slots = [], original = g.slotPos;
  for (const u of g.units) {
    const p = original.call(g, u.slot, g.initial), q = { x: p.x, z: p.z };
    if (outdoorBlocked(rt, q.x, q.z)) {
      let found = false;
      for (let r = 1.5; r <= 12 && !found; r += 1.5) for (let k = 0; k < 16; k++) {
        const a = k * Math.PI / 8, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r;
        if (outdoorBlocked(rt, x, z) || slots.some((v) => v && Math.hypot(v.x - x, v.z - z) < 1.3)
          || g.units.some((v) => v !== u && !slots[v.slot] && Math.hypot(v.pos.x - x, v.pos.z - z) < 1.3)) continue;
        q.x = x; q.z = z; found = true; break;
      }
    }
    slots[u.slot] = q;
    u.pos.set(q.x, rt.world.heightAt(q.x, q.z), q.z);
    u.mesh.position.copy(u.pos);
  }
  g.slotPos = function (i, n) {
    return this.order === 'hold' && !this.routed ? slots[i] || original.call(this, i, n) : original.call(this, i, n);
  };
}

// 火付けは近くの既存の足軽が行う。接敵・負傷・敗走を優先し、任務の成功条件には足さない。
function fireWork(rt, dt) {
  const F = rt.flags;
  for (const job of F.fireJobs) {
    if (!job.ready || job.done) continue;
    const rec = F.G.byId[job.id];
    // 11/17 K355（漫画の手がかり：信長の忍び・信長協奏曲の焼き討ち）：松明は堂へ投げ込む。弧を描いて飛び、軒に落ちて火が付く。
    if (job.flight) {
      const fl = job.flight, k = Math.min(1, (fl.t += dt) / 0.9);
      job.torch.position.set(fl.ax + (fl.bx - fl.ax) * k, fl.ay + (fl.by - fl.ay) * k + Math.sin(k * Math.PI) * 3.2, fl.az + (fl.bz - fl.az) * k);
      job.torch.rotation.x += dt * 9;
      if (k >= 1) {
        job.torch.visible = false; job.done = true;
        if (rec.state === 0 && !F.ending) {
          F.fire.ignite(rec, '放火');
          if (job.id === 'minka_5') rt.bark('坂本の町に火がかかった。北の堅田にも煙が見える');
        }
      }
      continue;
    }
    let u = job.unit;
    if (u && (!u.alive || u.fleeing || u.woundOut || u.target || u.atk || u.stagger > 0 || rt.t - job.started > 18)) {
      u._fireJob = null; u._crouch = false; job.torch.visible = false; job.unit = u = null; job.work = 0;
    }
    if (rec.state !== 0 || F.ending) {
      if (u) { u._fireJob = null; u._crouch = false; }
      job.torch.visible = false; job.done = true; continue;
    }
    if (!u && rt.t >= job.tryT) {
      job.tryT = rt.t + 1;
      let best = 18;
      for (const g of F.oda) if (g !== F.command && !g.routed) for (const v of g.units) {
        if (!v.alive || v.type !== 'ashigaru' || v.fleeing || v.woundOut || v.target || v.atk || v._fireJob || v.isStandard) continue;
        const d = Math.hypot(v.pos.x - job.point.x, v.pos.z - job.point.z);
        if (d < best && runnerClear(rt.army, v, v.pos, job.point)) { best = d; u = v; }
      }
      if (u) {
        job.unit = u; job.started = rt.t; u._fireJob = job;
        if (u._hieiWay) u._hieiWay.t = -1;
        u.mesh.add(job.torch); job.torch.visible = true;
      }
    }
    if (!u) continue;
    // 堂から七歩の内へ来たら、足を止めて振りかぶり、一秒で投げる
    if (!near(u, job.point, 7)) { job.work = 0; u._crouch = false; continue; }
    u.heading = Math.atan2(rec.x - u.pos.x, rec.z - u.pos.z);
    job.work += dt;
    if (job.work >= 1) {
      const wp = (fireWork._v || (fireWork._v = new THREE.Vector3()));
      job.torch.getWorldPosition(wp);
      rt.scene.add(job.torch);
      const by = rt.world.heightAt(rec.x, rec.z) + 2.6;
      job.flight = { t: 0, ax: wp.x, ay: wp.y, az: wp.z, bx: rec.x - Math.sin(u.heading) * 2, by, bz: rec.z - Math.cos(u.heading) * 2 };
      job.torch.position.set(wp.x, wp.y, wp.z);
      u._fireJob = null; u._crouch = false; job.unit = null;
    }
  }
}

// 民の在所と避難路。坂本の門前町・田畑、日吉社の裏山、三塔の谷道を使う。
// 坂本の暮らし：https://www.rekihaku.otsu.shiga.jp/event/jyousetsu/theme_2.html
// 八王子山：https://hiyoshitaisha.jp/faq/
// 人の配置・組み合わせと細かな道筋は推定。八王子山も史実では安全な避難先ではなかった。
const peopleRoute = (id, from = 0) => pathById(id).pts.slice(from).map(([x, z]) => ({ x, z }));
const PEOPLE_BANDS = [
  // 兵から離れた田畑・町外れで見物。東の琵琶湖へは入らず、畦沿いに南北へ逃げる。
  { x: 184, z: -38, kinds: ['farmer', 'farmer', 'woman', 'child', 'elder'],
    route: [{ x: 184, z: -48 }, { x: 180, z: -64 }, { x: 174, z: -82 }] },
  { x: 184, z: 40, kinds: ['townsman', 'merchant', 'woman', 'child', 'farmer'],
    route: [{ x: 184, z: 50 }, { x: 180, z: 66 }, { x: 174, z: 84 }] },
  // 日吉社の裏の登路。社殿や里坊を横切らず、八王子山へ向かう。
  // 鳥居から見える参道の分岐で、武器を持たない家族が裏山へ逃げる。
  { x: 143, z: -16, kinds: ['monk', 'townsman', 'woman', 'child'], route: peopleRoute('hachioji', 1) },
  { x: 148, z: -32, kinds: ['farmer', 'woman', 'elder', 'monk'], route: peopleRoute('hachioji', 4) },
  // 僧坊に籠もる僧と避難していた家族。段の開始でなく、兵・火の接近で逃げ出す。
  { x: 34, z: 40, mode: 'inside', kinds: ['monk', 'farmer', 'woman', 'child'], route: peopleRoute('mudoji', 3) },
  { x: -36, z: -43, mode: 'inside', kinds: ['monk', 'monk', 'woman', 'child', 'elder'], route: peopleRoute('todo_kita', 1) },
  { x: -34, z: 22, mode: 'inside', kinds: ['monk', 'farmer', 'woman', 'child'],
    route: [{ x: -34, z: 30 }, { x: -26, z: 36 }, { x: -12, z: 40 }] },
  { x: -128, z: -70, mode: 'inside', kinds: ['monk', 'woman', 'child', 'elder'], route: peopleRoute('saito_minami', 1) },
  { x: -133, z: -17, mode: 'inside', kinds: ['monk', 'monk', 'woman', 'child'], route: peopleRoute('saito_kitao') },
  { x: -116, z: -233, mode: 'inside', kinds: ['monk', 'farmer', 'woman', 'child', 'elder'],
    route: peopleRoute('kaishindani', 1) },
  { x: -80, z: -224, mode: 'inside', kinds: ['monk', 'merchant', 'woman', 'child'], route: peopleRoute('iimurodani') },
];

// 行き先・任務・残敵を、同じ持ち場から決める。道を外れた時は既存の帰路を優先する。
function hieiPost(rt) {
  const F = rt.flags;
  if (F.step <= 1) return F.hiyoDone ? P.trailhead : F.hiyoshiG?.anchor || P.trailhead;
  if (F.step === 2) return P.stairsFoot;
  if (F.step === 3) return P.monjuro;
  if (F.step === 4) return F.bell2 ? P.westGate : P.court;
  return F.step === 5 ? P.saito : P.yokawa;
}
function hieiPostRadius(F) {
  if (F.step <= 1) return F.hiyoDone ? 16 : 10;
  if (F.step === 3) return 6;
  return F.step === 2 || F.step === 4 && !F.bell2 ? 9 : 12;
}
// 西塔の堂の上に居座る者：基壇の上（三歩高い）か、堂の床（八十センチほど）の上。
// 11/11 クラウドわ：常行堂の床（-117,-50 高さ0.8）に弓が一人残り、本人を九m先から十二分射続けて刻限負けになった。
function saitoPerched(rt, v) {
  const up = v.pos.y - rt.world.heightAt(v.pos.x, v.pos.z);
  return up >= 1.5 || up >= .4 && outdoorBlocked(rt, v.pos.x, v.pos.z);
}
function hieiResisting(u) {
  return u?.alive && !u.gone && !u.dying && !u.rearWound && !u.woundOut && !u.fleeing && !u.noTarget && !u.group?.routed;
}
const K835T = !/[?&]k835t=0(&|$)/.test(globalThis.location?.search || '');
function hieiReady(u) {
  return hieiResisting(u) && !u.downed;
}
// 隊の人数には深手で戦列を離れた兵も残る。突破は戦える守り手で判じる。
function hieiDefeated(g) {
  if (!g || g.routed) return true;
  let ready = 0;
  // 転倒は数秒で立ち直る。倒れた瞬間を討死・敗退として目標を果たさない。
  for (const u of g.units) if (hieiResisting(u)) ready++;
  if (!ready) return true;
  // 隊長が討死・重傷で戦列を離れ、大半が倒れた守りまで最後の一人を探す条件にしない。
  // 到着や経過時間では崩さず、共通の敗走処理で実際に退いてから突破とする。
  const head = g._hieiLead || g.units[0], initial = g.initial || g.units.length;
  if (head && !hieiResisting(head) && initial - ready >= 2 && ready <= Math.ceil(initial * .2) && !g._k1756Hold) {   // K1756-71：本人の手柄の前は崩れさせない（?k1756o1=1）
    g.noRout = false;
    g.morale = Math.min(g.morale, 21);
  }
  return false;
}
function hieiNearest(rt, radius = Infinity) {
  const F = rt.flags, me = rt.player.u.pos, post = hieiPost(rt);
  let best = null, distance = Infinity;
  for (const g of F.foes || []) {
    if (gone(g) || g.civ) continue;
    for (const u of g.units) {
      if (!hieiReady(u) || u.downed || u.rearWound || nakaRoomAt(u.pos.x, u.pos.z, u.pos.y)) continue;
      const d = (u.pos.x - me.x) ** 2 + (u.pos.z - me.z) ** 2;
      // 奥の別の区域へ飛ばさず、今の道の敵と持ち場をふさぐ残敵から選ぶ。
      if (d >= distance || d > radius * radius
        || d > 18 * 18 && Math.hypot(u.pos.x - post.x, u.pos.z - post.z) >= 10) continue;
      // 最寄りを選ぶ前に通行を調べる。壁の向こうの一人で、道上の別の敵への案内を隠さない。
      if (Math.abs(u.pos.y - me.y) >= 2
        || !rt.world.onRoad(u.pos.x, u.pos.z)
        || !roadClear(rt.army, rt.player.u, me, u.pos)) continue;
      if (d < distance) { distance = d; best = u; }
    }
  }
  return best;
}


// 檜皮葺きの屋根の肌：軒と平行に三センチほどの葺き足の細い筋、赤茶の新しい皮と灰茶に褪せた皮の斑、
// 軒先ほど濃い雨だれと苔。屋根の絵の座標は横が軒沿い・縦が流れ（一単位二メートル）。設営時に一度だけ。
let _hieiHiwada = null;
function hieiHiwadaMat(base) {
  if (_hieiHiwada) return _hieiHiwada;
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const g = cv.getContext('2d'), img = g.createImageData(N, N), d = img.data;
  let seed = 9271;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const blobs = Array.from({ length: 18 }, () => [rnd() * N, rnd() * N, 20 + rnd() * 60, rnd()]);
  const rowJit = Array.from({ length: 64 }, () => rnd());
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let wx = 0;
    for (const [bx, by, r, k] of blobs) {
      const dx = Math.min(Math.abs(x - bx), N - Math.abs(x - bx)), dy = Math.min(Math.abs(y - by), N - Math.abs(y - by));
      const q = 1 - Math.min(1, Math.hypot(dx, dy) / r); wx += (k - .45) * q * q * 1.4;
    }
    const weather = Math.max(0, Math.min(1, .45 + wx));        // 1 で灰茶に褪せる
    const row = y % 8, course = row < 1 ? .62 : row < 2 ? .82 : 1;  // 葺き足の重なりの影
    const fib = .9 + .2 * Math.sin(x * .9 + rowJit[y >> 2] * 40) * Math.sin(x * .23 + y * .05);   // 皮の繊維
    const v = course * fib * (.9 + (rnd() - .5) * .14);
    const R = 156 * (1 - weather) + 132 * weather, G = 96 * (1 - weather) + 112 * weather, B = 64 * (1 - weather) + 94 * weather;
    const i = (y * N + x) * 4; d[i] = R * v; d[i + 1] = G * v; d[i + 2] = B * v; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(1, 1.6); map.anisotropy = 4;
  const bump = new THREE.CanvasTexture(cv); bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.copy(map.repeat);
  // 檜皮の繊維と剥げは写真（杉の皮・Poly Haven CC0）から。繊維を葺き足の流れ（軒へ下る向き）に通し、
  // 上の葺き重ねの段と褪せの斑に掛ける。読めるまでは上の絵のまま。設営時に一度だけ。
  const plain = new Uint8ClampedArray(d);
  hieiPhotos(['cedar.jpg'], ([bark]) => {
    const tmp = document.createElement('canvas'); tmp.width = tmp.height = N;
    const tg = tmp.getContext('2d'); tg.drawImage(bark, 0, 0, N, N);
    const b = tg.getImageData(0, 0, N, N).data;
    let mean = 0; for (let i = 0; i < b.length; i += 4) mean += b[i] + b[i + 1] + b[i + 2];
    mean /= N * N * 3;
    for (let i = 0; i < d.length; i += 4) {
      const k = Math.max(.45, Math.min(1.6, (b[i] + b[i + 1] + b[i + 2]) / 3 / mean));
      for (let c = 0; c < 3; c++) d[i + c] = plain[i + c] * (.3 + .7 * k);
    }
    g.putImageData(img, 0, 0); map.needsUpdate = true; bump.needsUpdate = true;
  });
  const m = base.clone();
  m.map = map; m.bumpMap = bump; m.bumpScale = 1.6; m.color = new THREE.Color(0xffffff);
  m.roughness = .9; m.metalness = 0;
  return (_hieiHiwada = m);
}

// 本坂の石段の自然石（10/29 採点：灰の角ばった箱）。上の半分を丸く膨らませ、平面の輪郭を石ごとに崩す。
// 下は地中へ埋めるので半球より少し深い所で切る。元の形は一つを設営時に使い回す。
let _hieiStoneBase = null;
const F24_HS_OFF = typeof location !== 'undefined' && /[?&]f24hs=0(&|$)/.test(location.search);
const K1756B1 = !/[?&]k1756b1=0(&|$)/.test(globalThis.location?.search || '');
// K1756-71 段石の形：Blender 5.3（bpy）で自作（上面が平ら・前の面が立つ野面石・48面）。一辺 1 の大きさ。
const HIEI_STEP_BLENDER = [0.019,0.066,0.451,0.451,0.068,-0.307,-0.028,0.063,-0.446,-0.5,0.028,0.36,-0.335,0.052,0.465,-0.465,0.052,0.335,-0.335,0.052,0.465,0.02,0.015,0.485,0.019,0.066,0.451,0.02,0.015,0.485,0.353,0.052,0.465,0.019,0.066,0.451,0.353,0.052,0.465,0.5,0.019,0.34,0.465,0.067,0.316,0.465,0.067,0.316,0.485,0.023,-0.33,0.451,0.068,-0.307,0.485,0.023,-0.33,0.335,0.068,-0.465,0.451,0.068,-0.307,0.335,0.068,-0.465,-0.03,0.018,-0.48,-0.028,0.063,-0.446,-0.03,0.018,-0.48,-0.353,0.071,-0.46,-0.028,0.063,-0.446,-0.353,0.071,-0.46,-0.5,0.025,-0.34,-0.465,0.052,-0.316,-0.5,0.025,-0.34,-0.465,0.052,0.335,-0.465,0.052,-0.316,-0.5,0.028,0.36,-0.362,-0.2,0.492,-0.36,0.029,0.5,-0.362,-0.2,0.492,0.02,0.015,0.485,-0.36,0.029,0.5,0.02,0.015,0.485,0.37,-0.2,0.479,0.38,0.034,0.5,0.37,-0.2,0.479,0.5,0.019,0.34,0.38,0.034,0.5,0.5,0.019,0.34,0.477,-0.2,-0.309,0.485,0.023,-0.33,0.485,0.023,-0.33,0.354,-0.2,-0.486,0.36,0.034,-0.5,0.354,-0.2,-0.486,-0.03,0.018,-0.48,0.36,0.034,-0.5,-0.03,0.018,-0.48,-0.364,-0.2,-0.499,-0.38,0.031,-0.495,-0.38,0.031,-0.495,-0.494,-0.2,-0.338,-0.5,0.025,-0.34,-0.5,0.025,-0.34,-0.503,-0.2,0.343,-0.5,0.028,0.36,-0.335,0.052,0.465,0.019,0.066,0.451,-0.465,0.052,0.335,0.019,0.066,0.451,0.353,0.052,0.465,0.465,0.067,0.316,0.451,0.068,-0.307,0.019,0.066,0.451,0.465,0.067,0.316,0.335,0.068,-0.465,-0.028,0.063,-0.446,0.451,0.068,-0.307,-0.028,0.063,-0.446,-0.353,0.071,-0.46,-0.465,0.052,-0.316,-0.028,0.063,-0.446,-0.465,0.052,-0.316,0.019,0.066,0.451,0.019,0.066,0.451,-0.465,0.052,-0.316,-0.465,0.052,0.335,-0.5,0.028,0.36,-0.36,0.029,0.5,-0.335,0.052,0.465,-0.335,0.052,0.465,-0.36,0.029,0.5,0.02,0.015,0.485,0.02,0.015,0.485,0.38,0.034,0.5,0.353,0.052,0.465,0.353,0.052,0.465,0.38,0.034,0.5,0.5,0.019,0.34,0.465,0.067,0.316,0.5,0.019,0.34,0.485,0.023,-0.33,0.485,0.023,-0.33,0.36,0.034,-0.5,0.335,0.068,-0.465,0.335,0.068,-0.465,0.36,0.034,-0.5,-0.03,0.018,-0.48,-0.03,0.018,-0.48,-0.38,0.031,-0.495,-0.353,0.071,-0.46,-0.353,0.071,-0.46,-0.38,0.031,-0.495,-0.5,0.025,-0.34,-0.5,0.025,-0.34,-0.5,0.028,0.36,-0.465,0.052,0.335,-0.5,0.028,0.36,-0.503,-0.2,0.343,-0.362,-0.2,0.492,-0.362,-0.2,0.492,0.028,-0.2,0.482,0.02,0.015,0.485,0.02,0.015,0.485,0.028,-0.2,0.482,0.37,-0.2,0.479,0.37,-0.2,0.479,0.484,-0.2,0.332,0.5,0.019,0.34,0.5,0.019,0.34,0.484,-0.2,0.332,0.477,-0.2,-0.309,0.485,0.023,-0.33,0.477,-0.2,-0.309,0.354,-0.2,-0.486,0.354,-0.2,-0.486,-0.034,-0.2,-0.483,-0.03,0.018,-0.48,-0.03,0.018,-0.48,-0.034,-0.2,-0.483,-0.364,-0.2,-0.499,-0.38,0.031,-0.495,-0.364,-0.2,-0.499,-0.494,-0.2,-0.338,-0.5,0.025,-0.34,-0.494,-0.2,-0.338,-0.503,-0.2,0.343];
function hieiStepStone(w, d, seed) {
  if (K1756B1) {
    const g = new THREE.BufferGeometry(), a = Float32Array.from(HIEI_STEP_BLENDER);
    for (let i = 0; i < a.length; i += 3) { const j = 1 + .05 * Math.sin(seed * 1.7 + a[i] * 9 + a[i + 2] * 7); a[i] *= w * j; a[i + 2] *= d * j; }
    g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(a.length / 3 * 2), 2));
    g.computeVertexNormals();
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(a.length).fill(1), 3));
    return g;
  }
  // 12/11 F24（K581 読み込み）：元の形を SphereGeometry のまま clone すると、写すたびに three が既定の球（32×16・561 頂点）を一度作ってから捨てる
  //   （clone＝new SphereGeometry().copy()。石の数だけで JS が 429MB を作って捨てていた）。元を素の BufferGeometry へ写しておく（頂点・索引・群は同じ。?f24hs=0 で前の通り）
  if (!_hieiStoneBase) { const sp = new THREE.SphereGeometry(.5, 8, 4, 0, Math.PI * 2, 0, Math.PI * .62); _hieiStoneBase = F24_HS_OFF ? sp : new THREE.BufferGeometry().copy(sp); }
  const g = _hieiStoneBase.clone(), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x);
    // 11/7（kaito の目：本坂の段石が両端の尖った灰色の丸太に見えた）：楕円を角の丸い長方形（四乗の超楕円）へ押し広げ、段石の両端を平らに切る。
    const ca = Math.abs(Math.cos(a)), sa = Math.abs(Math.sin(a)), sq = Math.pow(ca ** 4 + sa ** 4, -.25);
    const s = (1 + .06 * Math.sin(a * 3 + seed * 1.7) + .035 * Math.sin(a * 5 + seed * 2.9)) * sq;
    p.setXYZ(i, x * s * w, y * .4, z * s * d);
  }
  g.computeVertexNormals();
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
  return g;
}

// 石段の石の肌：花崗岩の黒雲母の粒・長石の白い粒・風化の斑と地衣。粒の凹凸も同じ絵で付ける。設営時に一度だけ。
let _hieiStepMat = null;
function hieiStepMat() {
  if (_hieiStepMat) return _hieiStepMat;
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const g = cv.getContext('2d'), img = g.createImageData(N, N), d = img.data;
  let seed = 1571;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const val = new Float32Array(N * N);
  // 大きな斑（風化と湿り）：数個の柔らかな丸を重ねる。端で繋がるよう巻き込む。
  // 10/30：地の明るさを下げ、風化の斑を強める（石の肌を白い板にしない）
  const blobs = Array.from({ length: 22 }, () => [rnd() * N, rnd() * N, 18 + rnd() * 50, (rnd() - .5) * .4]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = .7;
    for (const [bx, by, r, k] of blobs) {
      const dx = Math.min(Math.abs(x - bx), N - Math.abs(x - bx)), dy = Math.min(Math.abs(y - by), N - Math.abs(y - by));
      const q = 1 - Math.min(1, Math.hypot(dx, dy) / r); v += k * q * q;
    }
    val[y * N + x] = v + (rnd() - .5) * .1;
  }
  // 粒：黒い雲母と白い長石の小さな点
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * N | 0, y = rnd() * N | 0, k = rnd() < .55 ? -.32 : .22, r = rnd() < .2 ? 2 : 1;
    for (let a = 0; a < r; a++) for (let b = 0; b < r; b++) val[((y + b) % N) * N + (x + a) % N] += k * (.6 + rnd() * .4);
  }
  for (let i = 0; i < N * N; i++) {
    const v = Math.max(.15, Math.min(1, val[i]));
    d[i * 4] = v * 255; d[i * 4 + 1] = v * 250; d[i * 4 + 2] = v * 240; d[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(1.6, 1.6); map.anisotropy = 4;
  const bump = new THREE.CanvasTexture(cv); bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.copy(map.repeat);
  return (_hieiStepMat = new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 2.2, vertexColors: true, roughness: .93, metalness: 0 }));
}

// 本坂の登り口の法面の下草（10/28 採点：斜面がにじんだ土の一枚）。杉林の林床の熊笹と羊歯の株。
// 板の絵（交差した三枚）は横から見ると板に見えた（10/29）。葉を一枚ずつの細い反った帯で作り、根元から放射に広げる。
// 葉の色は頂点の色（根元は暗く、先は明るい緑、冬の熊笹の縁の枯れ色）。InstancedMesh で一回の描画。設営時だけ置き、毎コマの処理は無い。
// 12/28 T8（K1689e・?t8shida=1・既定は切）：目から本人までの視線にかぶさる株は、株ごと丸ごと描かない（網目に抜くと葉の点が画面に残り、三 m より先の株は本人を隠したまま）。
//   見るのは株の根の所一つで、足もと・本人より奥・脇の株は残す。形・数・描く回数は同じ。一人称（視線の長さがほぼ 0）では何も抜かない
const T8SHIDA = typeof location !== 'undefined' && /[?&]t8shida=1(&|$)/.test(location.search);
const T8_ME = { value: new THREE.Vector3(0, -9999, 0) };
function hieiUnderbrush(W, o) {
  let seed = 9173;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // 11/19 K374 クラウド12（三角の数）：葉の段（segs）を変えられる形の作り。十八 m より遠い株は同じ乱数の葉の並びで二段の形（110→44三角）
  const makeBrush = (segs) => {
  const blades = [], BL = 11;
  for (let i = 0; i < BL; i++) {
    const L = .6 + rnd() * .45, w = .06 + rnd() * .04, tilt = .45 + rnd() * .55;   // 長さ・幅・開き
    const p = new THREE.PlaneGeometry(1, 1, 1, segs), pos = p.attributes.position, col = [];
    const tone = .8 + rnd() * .4, dry = rnd() < .25;
    for (let v = 0; v < pos.count; v++) {
      const t = pos.getY(v) + .5, side = pos.getX(v);          // t：根元 0 → 先 1
      const width = w * Math.sin(Math.PI * Math.min(1, .15 + t * .95)) * (1 - t * .35);
      const out = Math.sin(tilt) * L * t + .08 * t * t * L, up = Math.cos(tilt) * L * t - (.35 + tilt * .3) * L * t * t;   // 反って先が垂れる
      pos.setXYZ(v, side * width * 2, up + Math.abs(side) * width * .4, out);   // 中の筋で少し折れる
      const base = .45 + .55 * t, edge = dry && t > .55 ? (t - .55) * 1.6 : 0;
      col.push((.2 * base + .3 * edge) * tone, (.3 * base + .16 * edge) * tone, (.1 * base + .05 * edge) * tone);
    }
    p.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    p.rotateY(i / BL * Math.PI * 2 + rnd() * .5);
    blades.push(p);
  }
  const geo = mergeGeometries(blades); geo.computeVertexNormals();
  for (const p of blades) p.dispose();
    return geo;
  };
  const s0 = seed, geo = makeBrush(5), s1 = seed; seed = s0; const farGeo = makeBrush(2); seed = s1;
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  // 11/18 K358 クラウド（874×402 の写真 300秒：文殊楼の脇で肩越しのカメラが熊笹の藪に入り、大きな葉が画面の三分の一を塞いで本人が見えなかった）：
  //   カメラから三m までの葉は描かない（網目に抜いて縁を和らげる）。形・数・描く回数は同じ。
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vCamD;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvCamD = -mvPosition.z;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCamD;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vCamD < 3.0 && fract(dot(floor(gl_FragCoord.xy), vec2(0.5, 0.25)) + 0.125) > (vCamD - 1.5) / 1.5) discard;');
  };
  if (T8SHIDA) {
    const c0 = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh) => {
      c0(sh); sh.uniforms.t8P = T8_ME;
      sh.vertexShader = 'uniform vec3 t8P;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        #ifdef USE_INSTANCING
        { vec3 t8c = (modelMatrix * instanceMatrix * vec4(0.0, 0.55, 0.0, 1.0)).xyz, t8s = t8P + vec3(0.0, 1.0, 0.0) - cameraPosition;
          float t8l = length(t8s), t8a = dot(t8c - cameraPosition, t8s) / max(t8l, 0.01);
          if (t8l < 12.0 && t8a > -1.6 && t8a < t8l - 0.3 && length(t8c - cameraPosition - t8s / max(t8l, 0.01) * t8a) < 1.7) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }
        #endif`);
    };
  }
  mat.customProgramCacheKey = () => 'hieiBrushNear' + (T8SHIDA ? 't8' : '');
  const mesh = new THREE.InstancedMesh(geo, mat, o.n);
  const pose = new THREE.Object3D(), color = new THREE.Color();
  let n = 0, ax = 0, az = 0, left = 0;
  for (let i = 0; i < o.n * 20 && n < o.n; i++) {
    // o.clump：笹は一株ずつ散らさず、数株の藪にまとめる（11/14 iMac八。数は同じ）
    const inClump = left > 0;
    const x = inClump ? ax + (rnd() - .5) * 2.6 : o.x0 + rnd() * (o.x1 - o.x0), z = inClump ? az + (rnd() - .5) * 2.6 : o.z0 + rnd() * (o.z1 - o.z0);
    if (inClump) left--;
    if (!o.allow(x, z)) continue;
    if (o.clump && !inClump) { ax = x; az = z; left = o.clump - 1; }
    // 道から二歩は空ける。低い視点の目の前に大きな株を立てない。
    if ([[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].some(([a, b]) => W.onRoad(x + a, z + b))) continue;
    const y = drawGroundAt(W, x, z);
    const slope = Math.hypot(drawGroundAt(W, x + .4, z) - drawGroundAt(W, x - .4, z), drawGroundAt(W, x, z + .4) - drawGroundAt(W, x, z - .4)) / .8;
    if (slope < (o.minSlope ?? .2) || slope > 3) continue;
    const s = (.9 + rnd() * .6) * (o.big || 1);
    pose.position.set(x, y - .04, z); pose.rotation.set((rnd() - .5) * .3, rnd() * Math.PI * 2, (rnd() - .5) * .3);
    pose.scale.set(s * (1 + rnd() * .4), s * (.8 + rnd() * .4) * (o.tall || 1), s * (1 + rnd() * .4)); pose.updateMatrix();
    mesh.setMatrixAt(n, pose.matrix);
    const v = .8 + rnd() * .4; mesh.setColorAt(n++, color.setRGB(v, v * (.95 + rnd() * .1), v * .9));
  }
  mesh.count = n; mesh.receiveShadow = true; mesh.computeBoundingSphere();
  W.scene.add(mesh);
  instLod(W.scene, mesh, farGeo);
}

// 本坂の登り口の杉の大木（10/28 採点：石段の両脇に杉の大木が無い）。延暦寺の参道に並ぶ杉の古木の太い幹。
// 25秒の画面（登り口の上で石段を見上げる）の左右に幹が立つ所へ置く。道から二歩半・堂の平場は空ける。
// 幹と枝葉の塊を一つずつ、InstancedMesh で二回の描画。設営時だけ置き、毎コマの処理は無い。
function hieiOldCedars(W, spots) {
  const ok = spots.filter(([x, z]) => ![[2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5], [0, 0]].some(([a, b]) => W.onRoad(x + a, z + b)) && !onFlat(x, z));
  if (!ok.length) return;
  if (k2Plant(W, 'sugi', ok.map(([x, z, s = 1]) => [x, drawGroundAt(W, x, z), z, 19 * (1 + (s - 1) * .5)]))) return;   // 01/01 T5：共通の木の大木（?k2ki=1。幹だけの柱に見えない）
  // 幹：根元が張り、上へ細る。縦の割れ目の樹皮を幹の周りに三巻き、高さに八回。根元の数歩は土に埋める。
  const trunk = new THREE.CylinderGeometry(.42, .62, 18, 12, 8, true);
  trunk.translate(0, 9 - .6, 0);
  const tp = trunk.attributes.position, tuv = trunk.attributes.uv;
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), y = tp.getY(i), z = tp.getZ(i), a = Math.atan2(z, x);
    // 根張り：下の二歩だけ四方へ太らせ、板根のうねりを付ける
    const flare = 1 + Math.max(0, 1.6 - y) * (.32 + .18 * Math.sin(a * 4));
    tp.setXYZ(i, x * flare, y, z * flare);
    tuv.setXY(i, tuv.getX(i) * 3, tuv.getY(i) * 8);
  }
  trunk.computeVertexNormals();
  const trunkMat = new THREE.MeshLambertMaterial({ map: barkTex('sugi'), color: 0xc29a7c, emissive: 0x2a1c14 });
  // 枝葉：幹の上の方に段を重ねる。濃い緑の閉じた円錐を重ねると、黒い切り絵の塔に見えた（10/30 点付け）。
  // 林の杉と同じ写真の葉房の形・材質・影の材質を使い回し、幹の上の高さへ持ち上げて置く（絵・形・材質は増やさない）。
  const src = (W.treeMeshes || []).find((m) => m.isInstancedMesh && m.material?.userData?.leafPhoto === 'cedar' && m.customDepthMaterial);
  if (!src) return;
  const tm = new THREE.InstancedMesh(trunk, trunkMat, ok.length), cm = new THREE.InstancedMesh(src.geometry, src.material, ok.length);
  cm.customDepthMaterial = src.customDepthMaterial;
  const pose = new THREE.Object3D(), tint = new THREE.Color();
  ok.forEach(([x, z, s = 1], i) => {
    pose.position.set(x, drawGroundAt(W, x, z), z); pose.rotation.set(0, i * 2.39, 0);
    pose.scale.set(s, 1 + (s - 1) * .5, s); pose.updateMatrix();
    tm.setMatrixAt(i, pose.matrix);
    // 葉房は幹の上の三分の二へ。下は幹だけが見え、見上げると梢が空へ抜ける。
    pose.position.y += 7.6 * (1 + (s - 1) * .5); pose.scale.set(s * 1.25, (1 + (s - 1) * .5) * .78, s * 1.2); pose.updateMatrix();
    cm.setMatrixAt(i, pose.matrix);
    cm.setColorAt(i, tint.setRGB(.5 + (i % 3) * .03, .58 + (i % 4) * .025, .46));
  });
  for (const m of [tm, cm]) { m.castShadow = true; m.receiveShadow = true; m.computeBoundingSphere(); W.scene.add(m); }
  // 葉房の影は林の杉と同じ落とし方に（影の描き方を一つ増やさない）。
  cm.castShadow = false;
}
// 杉林の法面の苔むした露岩（10/29 採点：斜面がにじんだ茶の模様のまま）。地衣の付いた岩の写真（Lichen Rock・Poly Haven CC0）を
// 崩した丸い岩に貼り、上を向いた面だけ苔の緑にする。半分以上を土に埋め、宙に浮かせない。
// 形一つ・材質一つ・InstancedMesh で一回の描画。設営時だけ置き、毎コマの処理は無い。
function hieiMossRocks(W, o) {
  let seed = 4271;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const geo = new THREE.IcosahedronGeometry(1, 2), p = geo.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + .16 * Math.sin(x * 3.1 + z * 2.3) + .1 * Math.sin(y * 5.3 + x * 4.1) + .07 * Math.sin(z * 7.7 - y * 3.9);
    p.setXYZ(i, x * k * 1.15, y * k * .62, z * k * .95);
  }
  geo.computeVertexNormals();
  const n = geo.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    // 上を向いた面は苔、横は地衣の灰、根元は湿った土の色
    const up = Math.max(0, n.getY(i)), moss = Math.min(1, Math.max(0, (up - .6) * 2.6 + .15 * Math.sin(p.getX(i) * 6 + p.getZ(i) * 5)));
    const low = Math.max(0, Math.min(1, -p.getY(i) * 2.5));
    col.push(1.05 - moss * .55 - low * .4, 1.02 - moss * .3 - low * .42, .95 - moss * .6 - low * .45);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, metalness: 0,
    map: Object.assign(new THREE.DataTexture(new Uint8Array([120, 118, 108, 255]), 1, 1), { needsUpdate: true }) });
  hieiPhotos(['bldg_stone.jpg'], ([img]) => {
    const t = new THREE.Texture(img); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4; t.repeat.set(1.5, 1.5); t.needsUpdate = true; mat.map = t;
  });
  const mesh = new THREE.InstancedMesh(geo, mat, o.n), pose = new THREE.Object3D(), color = new THREE.Color();
  const UP = new THREE.Vector3(0, 1, 0), normal = new THREE.Vector3(), spin = new THREE.Quaternion();
  let k = 0;
  for (let i = 0; i < o.n * 30 && k < o.n; i++) {
    const x = o.x0 + rnd() * (o.x1 - o.x0), z = o.z0 + rnd() * (o.z1 - o.z0);
    if (!o.allow(x, z)) continue;
    if ([[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].some(([a, b]) => W.onRoad(x + a, z + b))) continue;
    const s = .45 + Math.pow(rnd(), 1.6) * 1.1;
    // 岩の底を斜面に沿わせて傾け、下の三割ほどを土へ埋める（低い側が宙に浮かず、高い側も丸ごと埋まらない）
    const h = drawGroundAt(W, x, z), e = .6;
    normal.set(drawGroundAt(W, x - e, z) - drawGroundAt(W, x + e, z), 2 * e, drawGroundAt(W, x, z - e) - drawGroundAt(W, x, z + e)).normalize();
    pose.quaternion.setFromUnitVectors(UP, normal).multiply(spin.setFromAxisAngle(UP, rnd() * Math.PI * 2));
    pose.position.set(x, h, z).addScaledVector(normal, -s * .2);
    pose.scale.set(s * (.8 + rnd() * .5), s * (.7 + rnd() * .5), s * (.8 + rnd() * .5)); pose.updateMatrix();
    mesh.setMatrixAt(k, pose.matrix);
    const v = 1 + rnd() * .3; mesh.setColorAt(k++, color.setRGB(v, v, v * (.95 + rnd() * .08)));
  }
  mesh.count = k; mesh.castShadow = true; mesh.receiveShadow = true; mesh.computeBoundingSphere();
  W.scene.add(mesh);
}
// 11/14 iMac八（K110「綺麗すぎる」）：山腹の倒木と切り株・根張り。杉の山の荒れ（嵐で倒れた幹・伐った株）。
// 形は円柱一つ（株は立てて短く、倒木は寝かせて長く）・樹皮の絵は杉の林と同じ物・InstancedMesh で一回の描画、設営時だけ。
// 倒木は斜面の等高の向きに寝かせ、両端の地面へ沈める（宙に浮かせない）。道・平場・堂の際は空ける。
function hieiDeadwood(W, o) {
  let seed = 5381;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const geo = new THREE.CylinderGeometry(1, 1.12, 1, 9, 1, false);
  geo.translate(0, .5, 0);
  const p = geo.attributes.position, uv = geo.attributes.uv, n = geo.attributes.normal, col = [];
  for (let i = 0; i < p.count; i++) {
    const cut = n.getY(i) > .5;                        // 上の切り口：白っぽい木口
    col.push(cut ? 1.5 : 1, cut ? 1.3 : 1, cut ? 1.0 : 1);
    uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 1.5);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mat = new THREE.MeshLambertMaterial({ map: barkTex('sugi'), color: 0xb89a80, emissive: 0x2a1c14, vertexColors: true });
  const mesh = new THREE.InstancedMesh(geo, mat, o.n), pose = new THREE.Object3D(), tint = new THREE.Color();
  const UP = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
  let k = 0;
  for (let i = 0; i < o.n * 30 && k < o.n; i++) {
    const x = o.x0 + rnd() * (o.x1 - o.x0), z = o.z0 + rnd() * (o.z1 - o.z0);
    if (!o.allow(x, z, 1.8)) continue;
    const gx = drawGroundAt(W, x + .5, z) - drawGroundAt(W, x - .5, z), gz = drawGroundAt(W, x, z + .5) - drawGroundAt(W, x, z - .5);
    const log = rnd() < .45;
    if (log) {
      // 等高の向き（勾配に直角）。緩い所は好きな向き
      let ax = -gz, az = gx; const L0 = Math.hypot(ax, az);
      if (L0 < .05) { const a = rnd() * Math.PI * 2; ax = Math.cos(a); az = Math.sin(a); } else { ax /= L0; az /= L0; }
      const turn = (rnd() - .5) * .6, c = Math.cos(turn), s = Math.sin(turn); [ax, az] = [ax * c - az * s, ax * s + az * c];
      const len = 3.5 + rnd() * 5, r = .18 + rnd() * .2;
      const xa = x - ax * len / 2, za = z - az * len / 2, xb = x + ax * len / 2, zb = z + az * len / 2;
      if (!o.allow(xa, za, 1.2) || !o.allow(xb, zb, 1.2)) continue;
      const ya = drawGroundAt(W, xa, za), yb = drawGroundAt(W, xb, zb), ym = drawGroundAt(W, x, z);
      if (Math.abs(ya - yb) > len * .45 || Math.abs((ya + yb) / 2 - ym) > .5) continue;
      dir.set(xb - xa, yb - ya, zb - za);
      const L = dir.length(); dir.divideScalar(L);
      pose.quaternion.setFromUnitVectors(UP, dir);
      pose.position.set(xa, ya + r * .45, za);
      pose.scale.set(r, L, r);
    } else {
      const r = .3 + rnd() * .35, h = .35 + rnd() * .6;
      pose.quaternion.setFromAxisAngle(UP, rnd() * 6.28);
      // 坂の低い側でも根元が見えるよう、勾配の分だけ埋める
      pose.position.set(x, drawGroundAt(W, x, z) - Math.hypot(gx, gz) * r - .05, z);
      pose.scale.set(r, h + Math.hypot(gx, gz) * r, r);
    }
    pose.updateMatrix(); mesh.setMatrixAt(k, pose.matrix);
    const v = .7 + rnd() * .35; mesh.setColorAt(k++, tint.setRGB(v, v * .95, v * (.85 + rnd() * .1)));
  }
  mesh.count = k; mesh.castShadow = true; mesh.receiveShadow = true; mesh.computeBoundingSphere();
  W.scene.add(mesh);
}
// 本坂の中腹から東塔までの登り道（遊ぶ人が歩く筋）から、外の山腹までの距離。設営時だけ使う。
const HIEI_TRAILS = ['honzaka', 'todo', 'todo_n', 'todo_s', 'todo_e', 'todo_kodo', 'mudoji'];
function hieiTrailDist(x, z) {
  let d = Infinity;
  for (const id of HIEI_TRAILS) {
    const pts = pathById(id)?.pts || [];
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], dx = bx - ax, dz = bz - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t));
    }
  }
  return d;
}
// 置き物を置いてよい山腹か：道・平場（四方 pad m まで）・堂と門の足もと（pad＋一m半）・兵の通れない所を空ける。
function hieiWildSpot(W, rt, x, z, pad) {
  for (const [a, b] of [[0, 0], [pad, 0], [-pad, 0], [0, pad], [0, -pad]]) if (W.onRoad(x + a, z + b) || onFlat(x + a, z + b)) return false;
  for (const b of BUILDINGS) {
    const c = Math.cos(b.rot || 0), sn = Math.sin(b.rot || 0), dx = x - b.x, dz = z - b.z;
    if (Math.abs(dx * c - dz * sn) < b.w / 2 + pad + 1.5 && Math.abs(dx * sn + dz * c) < b.d / 2 + pad + 1.5) return false;
  }
  try { if (runnerBlocked(rt, x, z)) return false; } catch (e) { /* 設営の途中で当たりがまだ無い時は通す */ }
  return true;
}
// 石段の上の尾根（文殊楼の脇）と本坂の中腹の両脇に杉の大木。見上げた石段の先の空を梢で閉じる（11/14 iMac八・K110）。
// 林の杉より道に近く（六〜十一m）、梢が高いので、尾根の向こうが空でなく杉の森に見える。数は携帯で少なく。
function hieiRidgeCedars(W, rt) {
  const out = [], cap = MEM_TIGHT ? 20 : 34;
  let k = 0;
  for (const id of ['honzaka', 'todo', 'todo_s', 'todo_n']) {
    const p = pathById(id);
    for (let s = 0; s < p.L && out.length < cap; s += 7) {
      const q = pathPoint(p, s);
      if (q.x > 95) continue;
      const a = pathPoint(p, Math.min(p.L, s + 1)), dx = a.x - q.x, dz = a.z - q.z, L = Math.hypot(dx, dz) || 1;
      for (const side of [-1, 1]) {
        const j = Math.abs(Math.sin(++k * 7.77) * 9187.3 % 1);
        if (j < .3) continue;
        const off = 6.5 + j * 4.5, x = q.x - dz / L * off * side, z = q.z + dx / L * off * side;
        if (hieiTrailDist(x, z) < 5.5 || !hieiWildSpot(W, rt, x, z, 3)) continue;
        if (out.some(([ox, oz]) => Math.hypot(ox - x, oz - z) < 6)) continue;
        out.push([x, z, 1 + j * .3]);
      }
    }
  }
  return out;
}
// 伽藍と僧坊の平場の盛土側の法面に、穴太の野面積みを低く据える（11/11 クラウドす・docs/kaito_hiei_mountain_1110.md「石垣の段」）。
// 手本：坂本の里坊の穴太積み（自然石を加工せず横長に寝かせ、ゆるい勾配で積む・苔と隙間）。城の高石垣にはせず、法面の上の一〜三段だけ。
// 地面の高さと当たりは変えない（石は描く地面に沿わせて四割を埋める＝歩く面は今のまま。すり抜けの検査にも掛からない）。
// 形一つ・材質一つ・InstancedMesh で一回の描画、設営時だけ。道・石段・ほかの平場の上には置かない。
function hieiTerraceWalls(W, cap = 1700) {
  let seed = 9173;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // 角を丸めた箱（野面石の寝た塊）。二十面体の玉では、正面から五角の瓦を貼ったように見えた（11/11 クラウドし）
  // 11/19 K374 クラウド12（三角の数・1700個×48三角）：二十五 m より遠い石は分割一つの箱（12三角・角の丸めの平均の大きさ .88）
  const stoneBox = (seg) => {
  const geo = new THREE.BoxGeometry(2, 2, 2, seg, seg, seg), p = geo.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const corner = seg === 1 ? .88 : (Math.abs(x) + Math.abs(y) + Math.abs(z)) > 2.5 ? .8 : (Math.abs(x) + Math.abs(y) + Math.abs(z)) > 1.5 ? .9 : 1;
    const k = corner * (1 + .1 * Math.sin(x * 4.3 + z * 2.9 + y) + .06 * Math.sin(y * 6.1 - x * 3.3));
    p.setXYZ(i, x * k, y * k, z * k);
  }
  geo.deleteAttribute('normal'); geo.computeVertexNormals();
  const n = geo.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    // 天端（上向き）に苔、面は灰、下の目地は湿って暗く
    const up = Math.max(0, n.getY(i)), moss = Math.min(.55, Math.max(0, (up - .8) * 2.4));
    const low = Math.max(0, Math.min(1, -p.getY(i) * 1.6));
    col.push(.98 - moss * .5 - low * .38, .96 - moss * .26 - low * .4, .9 - moss * .56 - low * .42);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return geo;
  };
  const geo = stoneBox(2), farGeo = stoneBox(1);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .96, metalness: 0,
    map: Object.assign(new THREE.DataTexture(new Uint8Array([116, 114, 104, 255]), 1, 1), { needsUpdate: true }) });
  hieiPhotos(['bldg_stone.jpg'], ([img]) => {
    const t = new THREE.Texture(img); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4; t.repeat.set(1.2, 1.2); t.needsUpdate = true; mat.map = t;
  });
  // 曇りの山では野面石が真っ黒な角の塊に見えた（owner-3 11/15 写真）。石の肌を明るく持ち上げ、暗い面にも少し光を残す。
  mat.color.setScalar(1.45); mat.emissive = new THREE.Color(0x1c1a16);
  const mesh = new THREE.InstancedMesh(geo, mat, cap), pose = new THREE.Object3D(), color = new THREE.Color();
  const UP = new THREE.Vector3(0, 1, 0), nrm = new THREE.Vector3(), tan = new THREE.Vector3(), out = new THREE.Vector3(), m = new THREE.Matrix4();
  const g = (x, z) => drawGroundAt(W, x, z);
  const clear = (x, z) => !W.onRoad(x, z) && ![[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].some(([a, b]) => W.onRoad(x + a, z + b));
  let k = 0;
  for (const T of TERRACES) {
    const c = T.c ?? Math.cos(T.rot || 0), s = T.s ?? Math.sin(T.rot || 0);
    const toW = (lx, lz) => [T.x + lx * c + lz * s, T.z - lx * s + lz * c];
    // 四辺を 0.8m ごとに歩く。辺の外向き（ローカル）
    // 11/11 クラウドし：遠目に粒に見えた（石が小さく間が空き、四割埋まって小口が隠れていた）。
    //   石を幅八十センチ余りに大きくし、辺に沿って詰めて並べ、段ごとに半個ずらす（布積み崩し）。
    //   石の上面を法面と水平の間へ起こし、下り側の小口（前の面）を見せる。埋めるのは二割だけ。
    for (const [ax, az, bx, bz, ox, oz] of [
      [-T.w / 2, -T.d / 2, T.w / 2, -T.d / 2, 0, -1], [T.w / 2, -T.d / 2, T.w / 2, T.d / 2, 1, 0],
      [T.w / 2, T.d / 2, -T.w / 2, T.d / 2, 0, 1], [-T.w / 2, T.d / 2, -T.w / 2, -T.d / 2, -1, 0]]) {
      const L = Math.hypot(bx - ax, bz - az), owx = ox * c + oz * s, owz = -ox * s + oz * c;
      const elx = (bx - ax) / L, elz = (bz - az) / L, ewx = elx * c + elz * s, ewz = -elx * s + elz * c;
      for (let t = .55 + rnd() * .2; t < L - .5 && k < cap; t += .7 + rnd() * .08) {
        const lx = ax + (bx - ax) * t / L, lz = az + (bz - az) * t / L;
        const [rx, rz] = toW(lx, lz), top = g(rx, rz);
        // 盛土の側だけ（外へ二メートル半で七十センチ以上下がる所）。切土と平らな所は土のまま
        const drop = top - g(rx + owx * 2.5, rz + owz * 2.5);
        if (drop < .7) continue;
        const rows = Math.min(4, Math.max(1, Math.round(drop / .5)));
        // 段を法面に沿って外へ下ろす。一段の高さは三十五センチほど（上下の石が重なり、間に土を見せない）
        let d = .1;
        for (let r = 0; r < rows && k < cap; r++) {
          // この段の高さまで下がった所を探す
          while (d < 3.2 && top - g(rx + owx * d, rz + owz * d) < r * .35 + .08) d += .08;
          if (d >= 3.2) break;
          // 奇数の段は辺に沿って半個ずらす（縦の目地を通さない）
          const sh2 = (r % 2) * .36 + (rnd() - .5) * .08, jit = (rnd() - .5) * .08;
          const x = rx + owx * (d + jit) + ewx * sh2, z = rz + owz * (d + jit) + ewz * sh2;
          if (!clear(x, z) || onFlat(x, z)) break;
          // 石の上は法面と水平の中ほど（積んだ石の天端）、長い辺は辺に沿い、小口は外向き
          const e = .5;
          nrm.set(g(x - e, z) - g(x + e, z), 2 * e, g(x, z - e) - g(x, z + e)).normalize().add(UP).add(UP).add(UP).normalize();
          out.set(owx, 0, owz); tan.crossVectors(nrm, out).normalize(); out.crossVectors(tan, nrm).normalize();
          m.makeBasis(tan, nrm, out); pose.quaternion.setFromRotationMatrix(m);
          const sl = .44 + rnd() * .08, sh = .2 + rnd() * .06, sd = .4 + rnd() * .08;
          pose.position.set(x, g(x, z) - sh * .2, z);
          pose.scale.set(sl, sh, sd); pose.updateMatrix();
          mesh.setMatrixAt(k, pose.matrix);
          const v = .9 + rnd() * .3; mesh.setColorAt(k++, color.setRGB(v, v * (.97 + rnd() * .05), v * (.92 + rnd() * .08)));
          d += .2;
        }
      }
    }
  }
  mesh.count = k; mesh.castShadow = k > 0; mesh.receiveShadow = true; mesh.computeBoundingSphere();
  if (k) { W.scene.add(mesh); instLod(W.scene, mesh, farGeo, 25); }
  return k;
}
// 本坂の登り口で肩越しを向ける先（石段の上り・左に小堂の檜皮の屋根・両脇の杉）と、その範囲。
function hieiStairFoot(rt, u) {
  const F = rt.flags;
  return !F.ending && (F.step ?? 0) <= 2 && u.alive && u.pos.x > 110 && u.pos.x < 150 && Math.abs(u.pos.z - 2) < 12;
}
// 一覧と接敵・待機中の任務表示で、同じ場所と行いを使う。
const HIEI_GOALS = [
  '日吉社の鳥居の前で僧兵を退ける',
  '本坂を登り、石段の下の僧兵を退ける',
  '文殊楼の門を守る僧兵を破る',
  '燃える根本中堂の前へ攻め上る',
  '根本中堂の前の僧兵を退ける',
];
// 11/18 k365-cloud-42（act bot 293〜602秒 climb：新手の遠い兵（qualityAbstract）が根本中堂の際 (-48〜-56,-16) で、百m 先へ進んだ組の要へ
//   真っすぐ歩こうとして堂と塀に塞がれ、速さ 2.2 のまま二十五秒以上同じ所に立ち、隊が一点に重なって止まった★★）：
//   箕作（夜50-23）と同じく、本人から三十m 超の遠い兵が八秒で一m も動けず、組の要が十二m 超先なら、塞ぐ物の向こう（八m 内で要まで真っすぐ歩ける所）か
//   要のまわりの歩ける所へ移す。移す先も本人から三十m 超（跳ねて見えない）・人数と強さは変えない。二秒に一度だけ見る（hieiDropStrandedFoes と同じ時）
function hieiFarCatchUp(rt) {
  const me = rt.player?.u?.pos, W = rt.world, A = rt.army;
  if (!me) return;
  const okAt = (u, x, z, y0) => W.walkable?.(x, z) !== false && Math.abs(W.heightAt(x, z) - y0) <= 3 && Math.hypot(x - me.x, z - me.z) >= 30 && !(A.solids?.length && A.solidBlocked?.(u, x, z));
  // (x,z) から要まで二m おきに歩けて、段差が一・五m 内か（堂・塀・切岸を跨がない）
  const lineOk = (u, x, z, a0) => {
    const dx = a0.x - x, dz = a0.z - z, d = Math.hypot(dx, dz), n = Math.ceil(d / 2);
    let py = W.heightAt(x, z);
    for (let k = 1; k <= n; k++) { const t = k / n, sx = x + dx * t, sz = z + dz * t, sy = W.heightAt(sx, sz);
      if (W.walkable?.(sx, sz) === false || Math.abs(sy - py) > 1.5 || A.solids?.length && A.solidBlocked?.(u, sx, sz)) return false; py = sy; }
    return true;
  };
  for (const u of A.units) {
    if (!u.alive || u.gone || u.isPlayer || u.isStruct || u.fleeing || u.downed || u.climb || u.perch || u.naka != null || !(u.qualityAbstract || u.farSim)) { u._hfAt = null; continue; }
    const g = u.group, a0 = g?.anchor;
    const dA = a0 ? Math.hypot(u.pos.x - a0.x, u.pos.z - a0.z) : 0;
    if (!a0 || g.routed || g.hidden || Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 30 || dA < 12) { u._hfAt = null; continue; }
    const k = u._hfAt;
    if (!k || Math.hypot(u.pos.x - k.x, u.pos.z - k.z) > 1) { u._hfAt = { x: u.pos.x, z: u.pos.z, t: rt.t }; continue; }
    if (rt.t - k.t < 8) continue;
    let bx = NaN, bz = NaN;
    // 一：今の所の二〜八m 内で、要へ近づき、そこから要まで真っすぐ歩ける所（塞ぐ堂・切岸の向こうへ一つ跨ぐ）
    for (let r = 2; r <= 8 && bx !== bx; r += 2) for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6 + (u.id || 0) * 0.37, x = u.pos.x + Math.cos(a) * r, z = u.pos.z + Math.sin(a) * r;
      if (Math.hypot(x - a0.x, z - a0.z) > dA - r * 0.5 || !okAt(u, x, z, u.pos.y) || !lineOk(u, x, z, a0)) continue;
      bx = x; bz = z; break;
    }
    // 二：要のまわりの歩ける所（番号でずらす。本人から三十m 超の時だけ）
    if (bx !== bx) {
      const ay = W.heightAt(a0.x, a0.z);
      for (let i = 0; i < 12; i++) {
        const a = ((u.slot ?? u.id ?? 0) * 2.39996) + i * Math.PI / 6, r = 1.2 + 0.9 * Math.sqrt((u.slot ?? 0) % 16) + (i >> 2);
        const x = a0.x + Math.cos(a) * r, z = a0.z + Math.sin(a) * r;
        if (!okAt(u, x, z, ay) || Math.hypot(x - u.pos.x, z - u.pos.z) > 9) continue;   // 11/20 比叡山 兵が飛ぶ：要が遠い（北の石段の二の組が要まで18〜28m・山道を下る僧兵は70〜135m）時に一息で要へ置くと「飛ぶ」ので、今の所から九m 内だけ
        bx = x; bz = z; break;
      }
    }
    if (bx !== bx) { u._hfAt.t = rt.t - 4; continue; }   // 見つからなければ四秒後にまた
    u.pos.x = bx; u.pos.z = bz; u.pos.y = W.heightAt(bx, bz); u.mesh?.position.copy(u.pos);
    u._cpx = undefined; u.warpedOnce = true; u._farSepO = null; u._hfAt = null;
  }
}

const hiei_mtn = {
  // 12/12 19 UTC クラウドさ（重さ）：一棟で 50ms を越える大きな堂の中だけを読み込みの間に組む（naka.js nakaPrepare・?nonakapre で前）
  // 12/16 クラウドせ（重さ）：本人の行く道ぞいの小さな棟（坂本の里坊二・本坂の小堂・中腹の小堂・中腹の僧坊二）も、寄った時に一棟 66〜99ms を一コマで組んでいた（_se_spikeprof 0〜300秒 30.7・35.6・39.1・124.6・126・127.6秒）。
  //   これも読み込みの間に組む（一棟 2.3〜2.7MB・六棟）。?k1216hp=0 で前
  nakaPreNames: ['根本中堂', '西塔の釈迦堂（前身）', '東谷の僧坊'].concat(typeof location !== 'undefined' && /[?&]k1216hp=0/.test(location.search) ? [] : ['坂本の里坊', '本坂の小堂', '中腹の小堂', '中腹の僧坊']),
  enemyTactics: { flank: false }, // 11/18 夜50-26（act bot 108秒：僧兵の新手が頭 full/flank で法面の向こう (150,5) へ回ろうとし、つづら折り (68,10) で20秒止まる・7回）：山道では横へ回らず道を正面から攻める
  stackAllAttack: true, // 11/18 ク五：山道を下る僧兵8人（6人は絵の兵）が attack のまま (110,-9) に10組重なって止まった（act bot 71秒・散らし無）ので、狙いの無い attack の組も散らす
  stackPath: true,      // 11/17 ニ三：西塔へ続く織田の新手7人が path のまま (-36,-5) に重なって止まった（act bot 632秒）ので、小さな path の組も重なれば散らす
  quietArmyCalls: true, // 備ひとつの崩れで「敵が総崩れ」「味方が追撃に移った」を出さない（owner-3 11/15 写真）
  // 11/16 owner-3：共通の敵の新手を止めると本人100m 内の敵が 24→4 人に痩せた。細い山道でも重ならないよう、一組を小さく（十人）・前を埋める組も十人に
  frontFillSize: 10,   // 11/18 夜50-26：ここにあった reserveSize 10・reserveDist 32 は下の 30・40 に上書きされて効いていなかったので消した（動きは同じ）
  // 新手の置き場は山道か平場の近くだけ（11/14 クラウドさ：道から外れた斜面の窪み (80,-53)・(98,59) に置かれた味方の新手12人が、道へ出られず一点に重なって止まった）
  // 11/17 K358 iMac n-kiba（act bot 91・106秒：つづら折りの間 (76,5〜13) に待たせた新手12人が、並ぶ所の四方が急な法面で一点に重なって止まる）：
  //   置き場の四方 4m も歩ける所だけに待たせる（11/17 ニ三：比叡山 act bot 101秒 (73,3) で止まったため四方 7m・斜め 4m まで広げた）
  // 11/18 夜50-26（act bot 627秒：敵の新手が八王子山への逃げ道の脇 (113,-41) に置かれ、本道の行き先 (87,-9) へ法面を越えられず20秒止まる）：敵の新手は逃げ道の脇に置かない
  // 11/18 夜50-26（描かずの通し：僧兵の新手は上手 (39,-2)・(3,3) に湧き、つづら折りより下の持ち場 (96,8)・(114,-7) へ真っ直ぐ下りて
  //   崖の縁 (72,-3)・(68,10) で詰まる＝act bot 93〜108秒の20秒止まり）：敵の新手の持ち場は、つづら折りの上（x≦64）だけにする。下の段は道の僧兵が受け持つ
  reserveOk: (rt, p, foe) => !(foe && p.x > 64) && (onFlat(p.x, p.z) || nearHieiPath(p.x, p.z, 7, foe ? 'hachioji' : null)) && [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4], [7, 0], [-7, 0], [0, 7], [0, -7], [4, 4], [-4, 4], [4, -4], [-4, -4]].every(([a, c]) => rt.world.walkable(p.x + a, p.z + c) !== false),
  reserveWidth: 7,   // 11/17 K358 iMac n-kiba（act bot 106秒：山道の待つ備 12 人が 18m の横列に並べず (77,5) で一点に重なって止まる）：山道の幅に合わせて細く並べる
  rockAllyTaken: 0.3,   // 11/19 K358 iMac n-kiba（act bot 09:31・09:51 二回続けて「明智の手の戦える者が五分の一を割った」・f1ab49671e の本坂の石の後）：石の帯を列で登る味方は石の傷を三割に（敵の強さ・石の数は変えない）
  // 11/18 クラウド k365-cloud-13（見回りの act bot 六回に二回：本坂の石段で新手に明智の手が三分の一を割り十秒で負け）：新手の一太刀を 0.45→0.3 に（数・置き場は同じ）
  reserveDmgMult: 0.3,
  reserveFrom: 50, reserveDist: 40, reserveSize: 30,   // 陣の厚み（11/13 クラウドF・depth_reserve.js）：僧兵の新手（一組 30 人・携帯は半分。36 人では明智の手が三分の一を割り act bot が 526 秒で失敗 11/14）を 50 秒から、本人の 40m 先の山道に待たせる（46m では登りで 60m の外へ遅れ、28 人では 200 秒で 30〜60m が 38 人）
  // 命懸けの戦場（docs/lethal_field_spec_1108.md）。入れる前から bot が時切れなので、倒れすぎない強さ（11/10 命懸けの係）
  lethal: { soft: true },
  resumeSteps: [[1, 'p1'], [2, 'p2'], [3, 'p3'], [4, 'p4'], [5, 'p6'], [6, 'p7']],   // 戦の途中の保存（battle_checkpoint.js）：段の始まりを、段の関数を順に流して作り直す
  resumeAt(rt, step, from) {
    const F = rt.flags;
    // 再開では lossReady と元の人数も戻るため、通常の人数準備はもう走らない。
    // 支度時の先手だけを数えると、鉄砲・後続が残っていても三分の一を割って退却になる。
    F.hieiBack = rt.army.groups.find((g) => g.team === 0 && g.name === '明智の後続');
    if (F.lossReady) {
      const names = new Set([F.akechi?.name, F.teppo?.name, F.akechi2?.name, '明智の後続'].filter(Boolean));
      F.lossUnits = [...new Set([
        ...(rt.squad || []),
        ...rt.army.groups.filter((g) => g.team === 0 && names.has(g.name)).flatMap((g) => g.units),
      ])];
    }
    // 中堂の守りは到着時に出るため、段を流すだけでは参照が戻らない。
    // 共通の保存処理が復元した隊を、命中・敗退の判定と敵への案内へつなぎ直す。
    for (const [key, name] of [['chudoG', '根本中堂の前の僧兵'], ['courtBow', '廻廊の弓'], ['kodoG', '大講堂の僧兵']]) {
      const g = rt.army.groups.find((g) => g.team === 1 && g.name === name);
      if (!g) continue;
      F[key] = g;
      if (!F.foes.includes(g)) F.foes.push(g);
      g.noRout = true;
      // 復元された隊には途中の経路が無い。中庭から通常の攻撃へ戻す。
      attackFrom(g, 16);
    }
    // 再開では打って出た印だけが戻り、walk の経路は失われる。
    // 廻廊に弓を残したまま全滅を待たず、元の中庭への道を歩かせ直す。
    if (step === 4 && F.courtDone && F.courtSortie && !F.bell2 && !hieiDefeated(F.courtBow)) {
      walk(F.courtBow, [[-36, -7], [-36, -5]], 2.4, (q) => attackFrom(q, 16));
    }
    if (F.courtDone && !F.courtHand) {
      // 転倒は立ち直る。再開した瞬間に全員転倒中でも、本人の命中を待つ守りを残す。
      F.courtGuard = F.chudoG?.units.find(hieiResisting);
      if (F.courtGuard) F.chudoG.focus = rt.player.u;
    }
    if (step === 4 && F.bell2) {
      // 中堂制圧後も同じ第四段。済んだ中堂へ戻さず、西塔の入口を示す。
      rt.unmark('court');
      rt.marker('west', P.westGate, () => rallyGuideLabel(rt, P.westGate, 12, '西の道の入口', '西塔への山道・道なり'), { h: 2, guidePriority: 250, guideAlways: true, guideNear: 1.2, routeDistance: () => hieiGuideDistance(rt) });
    }
    return from;
  },
  // 再開を選ぶ間に残る兵まで討たれ、敗北の景色と人数が変わり続けないようにする。
  pauseRetry: true,
  retryReason: (rt, info) => !info.down && rt.flags.ending && rt.flags.lossInitial > 0
    && rt.flags.lossAlive * 5 < rt.flags.lossInitial ? '明智の手が五分の一を割り、退いた' : '',
  stageGoalsOnly: true, // 勝利の星も、戦場と同じ場所・行いの五つだけ。
  // 12/29 K1756-41（文殊楼の空の門の前で本人が 180〜193 秒待つ・四本とも）：全力の寄せ（all_out.js）が、まだ本人の来ていない上の守り（文殊楼・脇の弓・山の衆）を
  //   開戦 47 秒で 150m 下の鳥居へ走らせ、麓で討たれた残り一人が崖下に残って「門の守りを退けた」にならず、二百秒の切り上げまで何も起きなかった。
  //   持ち場で構える敵の組は、持ち場が本人から 60m より遠い間は寄せに使わない（近づけば今まで通り寄せる）。?k1756s=1 の時だけ
  allOutSkip: (rt, g) => K1756S && g.team !== rt.player?.u?.team && g.order === 'hold' && !!g.anchor && !!rt.player?.u && Math.hypot(g.anchor.x - rt.player.u.pos.x, g.anchor.z - rt.player.u.pos.z) > 60,
  foeNoRise: true, // 物差し 12/12 問4：段ごとの僧兵の新手で、敵の残りの札が 8→20 と戻らない（hud_army.countedForce）
  victoryTitle: '比叡山 制圧',
  victoryCaption: '山門 壊滅',
  goalsAllRows: true, // 共通の目標札にも五つを最初から並べる。
  goalsVisibleRows: 5, // 西塔・横川を含む七目標も、画面には今の五件まで。
  goalRowsAhead: true, // 最初から五件を並べ、後半は今の目標と続きが見えるようにする。
  armySignals: false, // 合図は各段の下知で出す。任務の文からは推測しない。
  // 関所4（11/10）：横川の終わりに「柴田勝家の手、追撃」「佐久間信盛の手、追撃」と出たが、柴田・佐久間は遠景の軽い隊で誰も追っていない。
  //   焼き討ちは掃討で、追撃の段は無い（hiei_spec）。共通の備の追撃を止める。
  noPursuit: true,
  // 11/6 fixc1721（kaito 九1・十1）：右上は目標①〜⑤を最初から全部並べ、済んだ物に印。途中で言い替えない。
  //   場所の名と行いだけ（三1）。数を討つ・深手の目標は置かない。並びは信長公記の順（坂本の火→本坂→文殊楼→根本中堂）。
  goals5: (rt) => {
    const F = (rt) => rt.flags, won = (rt) => !!rt.tracker?.main;
    return [
      { kind: 'stage', k: 0, text: HIEI_GOALS[0], noun: '日吉社の鳥居', check: (rt) => won(rt) || !!F(rt).hiyoDone || (F(rt).step || 0) >= 2 },
      { kind: 'stage', k: 0, text: HIEI_GOALS[1], noun: '本坂の石段', check: (rt) => won(rt) || (F(rt).step || 0) >= 3 },
      { kind: 'stage', k: 1, text: HIEI_GOALS[2], noun: '文殊楼', check: (rt) => won(rt) || (F(rt).step || 0) >= 4 },
      { kind: 'stage', k: 2, text: HIEI_GOALS[3], noun: '根本中堂', check: (rt) => won(rt) || !!F(rt).courtDone },
      { kind: 'stage', k: 2, text: HIEI_GOALS[4], noun: '根本中堂の前', check: (rt) => won(rt) || !!F(rt).bell2 },
      // 織田家編は西塔・横川へ続く。信長の戦は中堂までなので後の二件を出さない。
      { kind: 'stage', k: 3, text: '西塔の釈迦堂前で僧兵を退ける', noun: '西塔の釈迦堂', check: (rt) => won(rt) || (F(rt).step || 0) >= 6 },
      { kind: 'stage', k: 3, text: '逃げる人々を追わず、横川中堂の前の僧兵を退ける', noun: '横川中堂', check: won },
    // 登山や戦闘に手間取っても、知らせのない時間切れで目標を失敗にしない。
    ].slice(0, rt?.G?.lord ? 5 : 7).map((g) => ({ ...g, count: () => null, sec: Infinity }));
  },
  introSides: { a: '織田軍 約三万', b: '延暦寺の衆 約四千' },
  introPeople: [],
  // K583 遊び手の頼み「比叡山の地名」：開戦前の地図に、山麓から横川までの地名を焼く（座標は castles/hiei1571.js の P）
  introMapPlaces: [
    { name: '坂本', x: P.sakamoto.x, z: P.sakamoto.z }, { name: '日吉社', x: P.hiyoshi.x, z: P.hiyoshi.z },
    { name: '根本中堂', x: P.chudo.x, z: P.chudo.z }, { name: '西塔', x: P.saito.x, z: P.saito.z }, { name: '横川', x: P.yokawa.x, z: P.yokawa.z },
  ],
  survives: ['正覚院豪盛'],   // K1749：焼き討ちを逃れ、武田信玄を頼った
  nameRange: 60, // 光秀・柴田・丹羽・佐久間の名は遠くからも出す（九3・五2）
  // 声の役の僧兵頭は史料に名の無い人物。名札と「討ち取ったり」の大きな字は出さない（五3）。
  hideNameTag: (u) => /僧兵頭$/.test(u?.name || ''),
  hideGuideSteps: true,
  noPlayerFoot: true,
  quietMiss: true,
  keepBattleSigns: true, // 行き先の案内中も、武将名・人数の棒・目標一覧と敵全員の赤い▼を残す。
  enemyTriangleSigns: true,
  // 堂や斜面の陰でカメラから体が隠れる敵は透視しない。主人公からの見通しだけでは印が堂の上に残る。
  enemySignVisible: (rt, u) => !rt.flags.ending && !u.civ && !u.downed && !u.rearWound
    && !u.fleeing && !u.group?.routed && sightScreenUnit(rt, u),
  nearbyAllySignLimit: 0,
  noDodgeCard: true,
  noCouriers: true,
  compactMapAllies: true,
  missionPinCaption: '',
  missionDetail: () => '',
  missionStatus: () => '',
  missionTimeText: () => '',
  missions: ['日吉社の鳥居へ進む', '本坂の僧兵を退ける', '本坂の石段の下の僧兵を退ける', '根本中堂の前で合流する', '坂本へ下がる'],
  missionOf(rt) {
    const F = rt.flags;
    if (F.ending) return 3;
    if (F.dangerAt !== undefined || F.woundTask) return 4;
    if (F.exitMarked || F._gHold || F.guideReturn?.active) return 0;
    // 同じ画面の印と札から何度呼ばれても、道の検査は四分の一秒に一度。
    if (F.missionProbeAt === undefined || rt.t >= F.missionProbeAt) {
      F.missionProbeAt = rt.t + .25;
      const enemy = hieiNearest(rt), me = rt.player.u;
      // 建物や法面の向こうの敵は、本道の行き先と取り違えさせない。
      F.missionEnemy = enemy && Math.abs(enemy.pos.y - me.pos.y) < 2
        && rt.world.onRoad(enemy.pos.x, enemy.pos.z)
        && !nakaRoomAt(enemy.pos.x, enemy.pos.z, enemy.pos.y)
        && roadClear(rt.army, me, me.pos, enemy.pos) ? enemy : null;
    }
    if (hieiReady(F.missionEnemy)) return 1;
    return near(rt.player.u, hieiPost(rt), hieiPostRadius(F)) ? 2 : 0;
  },
  missionHeading(rt) {
    const F = rt.flags;
    const pre = SAKA.heading(rt);
    if (pre) return pre;
    if (F.dangerAt !== undefined) return `${hieiRoadName(F)}を戻り、坂本へ退く`;
    if (F.woundTask) return `${hieiRoadName(F)}の味方の後ろで身を守る`;
    if (F.step <= 1) return HIEI_GOALS[F.hiyoDone ? 1 : 0];
    if (F.step === 2) return HIEI_GOALS[1];
    if (F.step === 3) return HIEI_GOALS[2];
    if (F.step === 4) return F.bell2 ? '西塔への山道の入口へ進む' : HIEI_GOALS[F.courtDone ? 4 : 3];
    return F.step === 5 ? '西塔の釈迦堂の前の僧兵を退ける' : '横川中堂の前の僧兵を退ける';
  },

  // 総大将は足さず、声を担当する既存の僧兵頭を示す。退いた瞬間に印を外す。
  commanderSignTarget(rt) {
    const F = rt.flags;
    if (F.ending) return null;
    const g = F.step <= 1 ? F.hiyoshiG : F.step === 2 ? F.midG : F.step === 3 ? F.monjuG
      : F.step === 4 ? F.bell2 ? F.saitoG : F.chudoG : F.step === 5 ? F.shakadoG : F.yokawaG;
    return !gone(g) && hieiReady(g?._hieiLead) ? g._hieiLead : null;
  },
  commanderTarget(rt) {
    const u = this.commanderSignTarget(rt);
    return u && this.missionOf(rt) === 1 && hieiNearest(rt) === u ? u : null;
  },
  namedGuideTarget(rt) { return this.commanderSignTarget(rt); },
  missionSignTarget(rt) { return this.missionOf(rt) === 1 ? hieiNearest(rt) : null; },
  missionPin(rt) {
    const F = rt.flags;
    if (F.ending || rt.over || !rt.player.u.alive) return null;
    if (F.k652m === 'on' && F.dp?.cur?.bellPin) return F.dp.cur.bellPin;   // 鐘の綱（hieizan/kane.js）
    const q = F.standardPin || (F.standardPin = { x: 0, z: 0 });
    // 始まりの段：湖岸の辻、または里坊の僧兵（hieizan/sakamoto.js）
    if (SAKA.active(rt)) {
      const S = F.hieiSaka, u = S.k === 2 && S.g?.units.find(hieiReady);
      q.unit = u || null; q.enemy = !!u; q.waiting = false; q.arrived = false; q.route = false;
      // 関所3（11/10）：打って出る前後の待ちに本人の足元（176, 6）を指し、行き先のピンが見えなかった。湖岸の辻を指し続ける。
      const at = u ? u.pos : S.at;
      q.x = at.x; q.z = at.z; q.r = q.hide = u ? 2 : 4;
      q.always = !u;
      return q;
    }
    const stage = this.missionOf(rt), post = hieiPost(rt), me = rt.player.u.pos;
    // 開戦の下知中も、本人の足元へピンを重ねず参道の入口を示す。
    let at = F.step === 0 ? pathById('hiyoshi').pts[0] : F._gp || post;
    if (Array.isArray(at)) { q.x = at[0]; q.z = at[1]; at = q; }
    q.unit = null; q.enemy = false; q.waiting = false; q.arrived = false; q.route = true;
    q.r = q.hide = .8;
    if (stage === 4 && F.retreatPoint) at = F.retreatPoint;
    if (stage === 2) {
      at = post; q.waiting = true; q.arrived = true; q.route = false; q.r = q.hide = hieiPostRadius(F);
    } else if (stage === 1) {
      const u = hieiNearest(rt);
      // 本坂の折れや堂を横切らず、通れる時だけ残敵本人へピンを移す。
      if (u && Math.abs(u.pos.y - me.y) < 2 && rt.world.onRoad(u.pos.x, u.pos.z)
        && !nakaRoomAt(u.pos.x, u.pos.z, u.pos.y) && roadClear(rt.army, rt.player.u, me, u.pos)) {
        at = u.pos; q.unit = u; q.enemy = true; q.route = false; q.r = q.hide = 2;
      }
    }
    q.x = at.x; q.z = at.z;
    // 道の折れや持ち場に近づいても、任務の行き先は消さない。
    // 敵本人への案内だけは、届く間合いで頭上の赤い印へ引き継ぐ。
    q.always = !q.unit;
    return q;
  },
  bannerAllowed: (rt, text) => rt.over || !!rt.flags.ending || /討ち取|討死|勝|崩れ|鐘|火/.test(text),
  noHorse: true, // 組の編成は徒歩に揃え、細い本坂へ騎馬を足さない（名のある将だけは world.namedHorse で馬上）。
  mapBack: true, mapRange: 170,   // 11/16 K338（天王寺の物差し・K315）：右上の地図を戻し、坂本を囲む織田の各手も点で見せる
  // 逃げる者は追わない下知と、組を保って退く終幕に追撃の声を混ぜない。
  battleVoices: { enemy: 'tendai', lines: { ally: { rout: [
    '敵の一隊が退いた。深追いするな！',
    '敵が背を見せた。味方の列を整えよ！',
    '敵が槍を捨てた。追わず、道を押さえよ！',
  ] } } },
  compactIntro: true,
  noHorse: true, // 名のある増援と自分の騎馬組も徒歩にし、狭い本坂の視界を馬で塞がない。
  introTaskFirst: true,
  introPeopleFolded: true,
  hidePlayerSign: true, // 坂で本人から離れて見える白輪を隠し、道の印と取り違えさせない。
  noUnitContrast: true, // 具足や姿勢からずれる白い人型を重ねず、敵味方の頭上の印を残す。
  // 狭い本坂では顔・胴を別々に透かさない。視点に重なる味方だけ、
  // 既存の描画前後の仕組みで全身を避け、首や具足の内側を浮かせない。
  nearAllySolidBody: true,
  nearAllyWholeOcclusion: true,
  keepEnemySeen: true, // K109③ kaito 11/9「見えない敵に斬られる」：坂で視線を塞ぐ敵も隠さない（味方の避けは今のまま）
  bodyHeightGuides: true, // 徒歩の頭の高さに印を寄せ、石段の上下で宙に離さない。
  compactDodgeGuide: true, // 狭い参道の回避先を小さな印にし、前列の兵を覆わない。
  introText: '坂本の町へ攻め入る。明智の先手と日吉社の鳥居を抜け、本坂を登って根本中堂へ攻め上る。谷へ逃げる者は後の手に任せる。',
  openingMoveLabel: '上になぞり 鳥居へ',
  meleeApproachText: '赤い▼へなぞって進め',   // 12/10 クラウドせ：共通の敵の印が▼に（?k1209tri）
  // 11/4 jin（BH6・Simple）：敵を指す矢印と「構え」の案内は出さない。敵は頭上の▼で分かる。
  meleeGuide: () => false,
  waitGuardAllowed: hieiMeleeGuide,
  navigationEnemyAllowed: hieiMeleeGuide,
  guardGuideAllowed: () => false,
  guardStartText: '敵を向き、構えよ',
  guardWaitText: '構えて攻めを防げ',
  keepDestinationTask: true,
  keepRetreatReason: true,
  // 見回しの入力だけを待って、兵と任務が止まったままにならないようにする。
  // 案内は短く残し、向きを変えた後も合戦の時計は進める。
  pauseTurnPractice: false,
  dodgeTurnDuration: 3,
  dodgeTurnInterval: 16,
  dodgeTurnLabel(rt, right, touch) {
    const turn = right ? '右' : '左';
    const goal = rt.hud.retreatGuide?.active ? '味方へむく' : '印へむく';
    return `${turn}へ${touch ? 'なぞり' : '動かし'} ${goal}`;
  },
  // 目前に敵がいる間は、進路と受け構えを先に読めるよう首取りの札を休める。
  // 討ち取りや証人の記録は残し、敵が離れれば同じ亡骸から証を納められる。
  headBlocked(rt) {
    const p = rt.player.u;
    for (const u of rt.army.units) {
      if (hieiReady(u) && u.team !== p.team && !u.civ && !u.isStruct &&
          Math.abs(u.pos.y - p.pos.y) < 2 && Math.hypot(u.pos.x - p.pos.x, u.pos.z - p.pos.z) < 6) return true;
    }
    return false;
  },
  // 一時の退避と、組が崩れた時の撤退を言葉でも分ける。
  // 退避先・気力・損害の条件は共通の仕組みに任せる。
  coverGuidePlace: true, // 矢を避ける物陰を、本道へ戻る印や味方の旗と取り違えさせない。
  coverGuideLabel: '矢を避け、物かげへ',
  coverGuideTouchLabel: '長押しで\n物かげへ移動', // 携帯の二行の幅に収め、右端で文を切らない。
  compactGunAction: '矢だ。道なりに味方へ下がれ', // 物陰がない時も、横の法面へ飛び出さず本道を戻る。
  coverHitAllowed(rt, hit, q) {
    // 谷や僧坊の裏へ退避させない。射線・足場の共通検査に加え、
    // 本坂へすぐ戻れる道上の陰だけを使う。見つからなければ味方への退避に任せる。
    return rt.world.onRoad(q.x, q.z) && !nakaRoomAt(q.x, q.z, q.y)
      && roadClear(rt.army, rt.player.u, rt.player.u.pos, q);
  },
  // 柱の移動用の円だけでは、画面の敵の印は遮られない。
  // 鳥居の実寸と高さで測り、柱の向こうの兵を枠で透視させない。
  sightBlocked(rt, a, p, ay, by) {
    const posts = rt.flags.sightPosts;
    if (!posts) return false;
    const dx = p.x - a.x, dz = p.z - a.z, dy = by - ay, length2 = dx * dx + dz * dz;
    for (const post of posts) {
      if (post.rec.state === 2) continue;
      let low = .001, high = .999;
      if (Math.abs(dy) < .00001) { if (ay < post.bottom || ay > post.top) continue; }
      else {
        const t0 = (post.bottom - ay) / dy, t1 = (post.top - ay) / dy;
        low = Math.max(low, Math.min(t0, t1)); high = Math.min(high, Math.max(t0, t1));
        if (low > high) continue;
      }
      const x = a.x - post.x, z = a.z - post.z, c = x * x + z * z - .24 * .24;
      if (length2 < .000001) { if (c <= 0) return true; continue; }
      const b = x * dx + z * dz, disc = b * b - length2 * c;
      if (disc < 0) continue;
      const root = Math.sqrt(disc);
      if (Math.max(low, (-b - root) / length2) <= Math.min(high, (-b + root) / length2)) return true;
    }
    return false;
  },
  subtleTargetFrames: true, // 狙う相手の囲みを細くし、混戦の顔や槍を覆わない。
  footFrameMinDistance: 2.5, // 石段や味方の背で視点が寄った時、足を入れようと真下を向かない。
  clampCamera(rt, camera) {
    const p = rt.player.u;
    if (rt.player.fpK >= .5 || p.naka || rt.camera.isOrthographicCamera) return;
    const dx = camera.x - p.pos.x, dz = camera.z - p.pos.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < 1.44) return;
    const length = Math.sqrt(d2), y = p.pos.y + 1.3;
    let lift = 0;
    // 手前の味方の背で画面が埋まる時は、まず頭の上へ少し目線を上げる。
    // 本人へ寄せるだけだと、列の中では別の兵の顔まで迫ってしまう。
    // 11/17 owner-3（物差し④）：毎コマ全部の兵を二度回していた。カメラの2.5歩内の味方を一度だけ拾い、その短い並びを二度使う（動きは同じ）
    // 12/01 K738 stall_kick 係 Mac（比叡山 alloc_prof の next ← clampCamera 68KB）：三つの for…of は番号読みに（同じ順・同じ答え）
    const camNear = rt._hieiCamNear || (rt._hieiCamNear = []); camNear.length = 0;
    for (let i3286 = 0, i3286A = rt.army.units; i3286 < i3286A.length; i3286++) { const u = i3286A[i3286];
      if (u === p || !u.alive || u.gone || u.team !== p.team || u.isStruct
        || (u.pos.x - camera.x) ** 2 + (u.pos.z - camera.z) ** 2 > 6.25) continue;
      camNear.push(u);
    }
    for (let i3291 = 0, i3291A = camNear; i3291 < i3291A.length; i3291++) { const u = i3291A[i3291];
      const ux = u.pos.x - p.pos.x, uz = u.pos.z - p.pos.z;
      const along = (ux * dx + uz * dz) / d2;
      const gap2 = ux * ux + uz * uz - along * along * d2;
      const radius2 = u.mounted ? 1.44 : .64;
      if (along < .5 || along > 1.15 || gap2 >= radius2) continue;
      const entry = along - Math.sqrt(Math.max(0, radius2 - gap2)) / length;
      if (entry <= 0 || entry >= 1) continue;
      const needed = y + (u.pos.y + (u.mounted ? 3.25 : 2.25) - y) / entry - camera.y;
      if (needed > 0 && needed <= 1.2) lift = Math.max(lift, needed);
    }
    camera.y += Math.min(lift, Math.max(0, p.pos.y + 4.6 - camera.y));
    const dy = camera.y - y;
    let limit = 1;
    // 視点のすぐ手前の味方だけを避ける。敵や本人の近くの兵は隠さず、
    // 材質・まとめ描き・兵の当たりも変えない。数値だけで測る。
    for (let i3307 = 0, i3307A = camNear; i3307 < i3307A.length; i3307++) { const u = i3307A[i3307];
      const ux = u.pos.x - p.pos.x, uz = u.pos.z - p.pos.z;
      const along = (ux * dx + uz * dz) / d2;
      const gap2 = ux * ux + uz * uz - along * along * d2;
      // 騎馬は馬体・母衣と高い頭も含める。歩兵の高さでは馬上の将が
      // 視点の目の前にいても検査を抜け、門を出る道が隠れてしまう。
      const radius2 = u.mounted ? 1.44 : .64;
      if (along <= 0 || gap2 >= radius2) continue;
      const entry = along - Math.sqrt(Math.max(0, radius2 - gap2)) / length;
      if (entry < 1.2 / length || entry >= limit) continue;
      const cy = y + dy * entry;
      if (cy < u.pos.y + .15 || cy > u.pos.y + (u.mounted ? 3.1 : 2.1)) continue;
      limit = entry;
    }
    // K365 クラウド36（cloud-27：比叡の山道 t10 の鳥居の前、人垣の中でカメラが本人の背へ寄り、背と味方の顔だけになった）：
    //   手前の味方は共通の全身よけ（nearAllySolidBody・nearAllyWholeOcclusion）が描く間だけ隠すので、カメラは寄せない（形は一つ）。
    //   寄せるのは、味方の当たりが本人のすぐ後ろ（二・五m 内）で、全身よけの届かない遠い視点の時だけ
    if (limit < 1 && length * limit < 2.5 && length > 4.8) {
      camera.x = p.pos.x + dx * limit;
      camera.y = y + dy * limit;
      camera.z = p.pos.z + dz * limit;
    }
  },
  // 坂本の見上げ（setup の VISTA）：始めの数秒、視点を本坂の尾根の上へ運び、東塔の屋根の並びを見せる。
  // 見上げが終われば cineK と一緒に肩越しへ戻る。形・材質・兵は足さない。
  // 本坂の登り口（石段の下）では目線を少し上げ、石段の先の杉の梢と空を画面の上に入れる（10/29）。
  camLookUp: (rt, u) => hieiStairFoot(rt, u) ? .2 : 0,
  frameCamera(rt, pos, look) {
    const P = rt.player, k = P.cineK || 0;
    if (!P.cine?.crane && !(P.craneK > .01)) {
      if (P.craneK) { P.craneK = 0; rt.camera.zoom = 1; rt.camera.updateProjectionMatrix(); }
      // 石段を見せるために本人の向きを変えない。左右の視線は操作に任せ、坂への潜りだけ補正する。
      // 本坂の登りでは肩越しが足もとの斜面だけを映した（10/28）。登り口から文殊楼の下までは、
      // 先の地面が高い時は目を下げて見上げ、石段の先と杉の木立、脇の堂の屋根を画面の上に入れる。
      const u = P.u, on = !rt.flags.ending && u.pos.x > 0 && u.pos.x < 150 && Math.abs(u.pos.z) < 30 && !P.lock;
      P.slopeK = (P.slopeK || 0) + ((on ? 1 : 0) - (P.slopeK || 0)) * .08;
      if (P.slopeK > .01) {
        // 視線は本人の胸へ据え直される（player_camera の framePlayerCamera）。目の高さを下げて見上げにする。
        const dx = look.x - pos.x, dz = look.z - pos.z, d = Math.hypot(dx, dz) || 1;
        const ahead = groundAt(rt.world, u.pos.x + dx / d * 14, u.pos.z + dz / d * 14, u.pos.y);
        const floor = groundAt(rt.world, pos.x, pos.z, pos.y) + 1.1;
        if (ahead > u.pos.y + 1) {
          pos.y = Math.max(floor, pos.y - Math.min(1.6, pos.y - u.pos.y - .9) * P.slopeK);
          // 目だけ少し上へ向け、石段の先と堂の檜皮葺きの屋根を画面の上に入れる（10/28）。本人は画面の下に残る。
          look.y += .9 * P.slopeK;
        }
      }
      return;
    }
    P.craneK = P.cine?.crane ? k : Math.min(P.craneK, k);
    const e = P.craneK * P.craneK * (3 - 2 * P.craneK);
    pos.lerp(VISTA.eye, e);
    look.lerp(VISTA.at, e);
    const cam = rt.camera, zoom = 1 + (VISTA.zoom - 1) * e;
    if (Math.abs(cam.zoom - zoom) > .002) { cam.zoom = zoom; cam.updateProjectionMatrix(); }
  },
  treatmentApproachLabel: '十字の印へ下がって手当て',
  treatmentTaskGuidance: true,
  treatmentCrossSign: true,
  // 移動先の十字と札を揃える。止血の長押しは着いてから別に案内する。
  treatmentMoveCaption(rt) {
    if (rt.flags.ending || rt.flags.dangerAt !== undefined) return hiei_mtn.retreatGuideLabel(rt, false);
    return '十字へなぞって下がる';
  },
  keepRetreatGestureReason: true, // なぞる向きの補足で、退却の秒数や下がる理由を消さない。
  // 共通の「味方から敵と逆へ四歩」だけでは、曲がる本坂の法面が候補になる。
  // 設営時に用意した道の中央も調べる。安全・護衛・通行の条件は共通の検査を通す。
  treatmentHouses(rt) {
    const F = rt.flags, p = rt.player.u.pos, nearby = F.aidNearby;
    nearby.length = 0;
    for (const stop of F.aidStops) {
      const q = stop.approach;
      if ((q.x - p.x) ** 2 + (q.z - p.z) ** 2 <= 28 * 28) nearby.push(stop);
    }
    return nearby;
  },
  // 道案内の旗と手当ての場所を区別し、着く前に「止まれ」と言わない。
  treatmentGuideLabel(rt, cue) {
    const p = rt.player;
    if (p.mounted) return '馬を降りて手当て';
    if (p.treatmentLeft <= 0) return '布を使い切った。味方の後ろへ退け';
    if (p.treatmentReady) return p.treating ? '手当てを押し続けよ' : '「手当て」を三秒長押し';
    if (p.aiming || p.draw > 0 || p.chargeT > 0) return '狙いを外し、味方の後ろへ';
    if (!cue?.valid) return '構えて、道なりに味方の後ろへ';
    if (Math.hypot(cue.x - p.u.pos.x, cue.z - p.u.pos.z) >= cue.radius)
      return '十字の印へ下がって手当て';
    if (p.treatmentNext > rt.t) return `十字の印で待て。手当てまであと${Math.ceil(p.treatmentNext - rt.t)}秒`;
    return '十字の印で止まれ。敵が離れたら手当て';
  },
  // 試し役も画面と同じ、安全と道筋を検査した場所へ向かう。
  botTreatmentPoint(rt) {
    const cue = rt.hud.retreatDestination(rt, null, true);
    return cue?.valid && hiei_mtn.botRetreatStepAllowed(rt, cue) ? cue : null;
  },
  compactRetreatSign: true, // 近い兵を覆わない小さな退避の旗と矢印を使う。
  compactFloorGuides: true, // 近い視点で画面の三分の一を超える退避の輪は畳む。
  compactDestinationSign: true, // 狭い本坂で、行き先の旗と輪が前列の兵を覆わない大きさにする。
  singleDestinationArrow: true, // 道の角の矢印へ、足元からの別の矢印を重ねない。
  directionalDestinationArrow: true, // 見えている道の角へ向け、常に下を指す印にしない。
  compactFieldGuides: true, // 任務札の指の大きな絵を畳み、なぞる向きは字で残す。
  retreatForLimbWounds: false, // 止血後の足・腕のけがだけでは、登る任務を退避の札へ替え続けない。
  keepWoundRetreatReason: true,
  keepRetreatReason: true, // 出血や深手で下がる時も、行き先と理由を歩数で消さない。
  // 手で遊ぶ時の退避の印にも、道外へ下り続けない共通の道筋検査を使う。
  retreatPathAllowed(rt, point) {
    // 途中の復帰の一歩と、止まって休む場所は分ける。
    // 道へ近づいていても、法面や僧坊の中を退避先にはしない。
    return hieiRestPoint(rt, point)
      && !nakaRoomAt(point.x, point.z, groundAt(rt.world, point.x, point.z, rt.player.u.pos.y))
      && hiei_mtn.botRetreatStepAllowed(rt, point);
  },
  retreatPointAllowed(rt, point) {
    return hiei_mtn.botRetreatStepAllowed(rt, point);
  },
  retreatGuideLabel(rt, reached) {
    const F = rt.flags;
    if (F.ending) return reached ? '組を待ち、来た道へ退け' : '組と来た道へ退け';
    if (F.dangerAt !== undefined) return `来た道へ下がれ。組${F.lossAlive}人・あと${Math.max(0, Math.ceil(10 - (rt.t - F.dangerAt)))}秒`;
    const cue = rt.hud.retreatGuide;
    if (cue?.active && cue.valid && cue.treatment) return hiei_mtn.treatmentGuideLabel(rt, cue);
    // 出血の状態は命の札に出る。ここは移動と手当ての操作だけを伝える。
    if (rt.player.u.wounds?.bleed > .0001) return reached ? '止まって「手当て」を長押し' : '道なりに味方の後ろへ';
    if (rt.player.u.hp < rt.player.u.maxHp * .3) return reached ? '味方の後ろで手当て' : '味方の後ろへ下がれ';
    if (F.lossInitial > 0 && F.lossAlive * 2 <= F.lossInitial) return `組は${F.lossAlive}人。味方の旗へ戻れ`;
    if (rt.player.u.mobbed) return reached ? '味方と囲みを抜けよ' : '囲みを出て、味方へ';
    if (rt.player.sta < 20) return reached ? '止まって息を整えよ' : '息切れ。道の印で休め';
    if (!rt.world.onRoad(rt.player.u.pos.x, rt.player.u.pos.z)) return '道へ戻り、味方へ下がれ';
    if (rt.t < (rt.retreatUntil || 0)) return reached ? '味方の後ろで構えよ' : '打たれた。構えて味方へ';
    return reached ? '味方の後ろで構えよ' : '道なりに味方の後ろへ';
  },
  // 民は描画専用。兵の名簿・人数・当たり・戦功には入れない。形と材質は共通の民で使い回す。
  civilianCrowd: { evacuateAtStart: true, keepTogether: true, bounds: { minX: -278, maxX: 196, minZ: -278, maxZ: 278 }, bands: PEOPLE_BANDS },
  immediateTaskChanges: true, // 組の損害と退くまでの秒数は、携帯の「今」の札にもすぐ出す。
  // 山岳版の段で判じる。旧版の「二段目は門前」で石段への下知を消さない。
  // 共通の表示時の検査にも使い、待ち列に残った古い行き先を読ませない。
  speechAllowed(rt, speaker, text) {
    if (speaker !== '明智光秀' && speaker !== '組頭' && speaker !== '使番') return true;
    const F = rt.flags;
    // 終幕で消した待ち列とは別に、使番や予約に残った前進の下知も止める。
    if (F.ending) return /務めは終わりじゃ|退き太鼓じゃ。道は後の隊へ引き継ぐ|先手が持たぬ|列を離れるなと申した/.test(text);
    // 退避・道への復帰中は、同じ段の古い「進め」「列を待て」を重ねない。
    if ((F.dangerAt !== undefined || F.woundTask || F.exitMarked || F._gHold || F.guideReturn?.active)
      && /進め|登れ|登るぞ|抜ける|開け|退けよ|守れ|待て|合流|前を詰め|押さえ|道へ続け|釈迦堂の前へ/.test(text)) return false;
    if (F.step >= 2 && /鳥居.*(?:進め|抜ける|開け|退け)|登り口.*(?:守れ|待て|進め|登るぞ)/.test(text)) return false;
    if (F.step >= 3 && /石段の下.*(?:退け|守れ|待て|合流)|石段へ進め|細道じゃ/.test(text)) return false;
    if (F.step >= 4 && /門の守りを退け|門の前.*(?:退け|守れ|待て)|先手が揃えば門を抜ける/.test(text)) return false;
    if (F.bell2 && /根本中堂の前.*(?:進め|退け|守れ|待て|合流)|本人の組は本道へ続け/.test(text)) return false;
    if (F.step >= 5 && /道の入口.*(?:押さえ|退け|守れ|待て)|西の道の入口へ進め/.test(text)) return false;
    if (F.step >= 6 && /釈迦堂の前|西の道が開いた/.test(text)) return false;
    // 同じ段でも守りを退けた後は、済んだ戦いへ呼び戻さない。
    if (F.hiyoDone && /鳥居の前を抜ける|鳥居.*敵を.*退けよ/.test(text)) return false;
    if (/敵を.*退けよ|門の守りを退けよ/.test(text)) {
      const point = /鳥居/.test(text) ? F.hiyoshiG.anchor
        : /登り口/.test(text) ? P.trailhead : /石段の下/.test(text) ? P.stairsFoot
          : /門の前|門の守り/.test(text) ? P.monjuro : /横川中堂/.test(text) ? P.yokawa
            : /中堂の前/.test(text) ? P.court
            : /道の入口/.test(text) ? P.westGate : /釈迦堂/.test(text) ? P.saito : null;
      if (point && guardedRoad(rt, point)) return false;
    }
    // 同じ段でも、届くまでに列がそろったり敵が来たりする。古い待機の声を止める。
    if (/列を待て|列が揃えば|後ろの兵が着いて|後ろの列と合流/.test(text)) {
      const point = F.step === 1 ? P.trailhead : F.step === 2 ? P.stairsFoot
        : F.step === 3 ? P.monjuro : F.step === 4 ? F.bell2 ? P.westGate : P.court
          : F.step === 5 ? P.saito : P.yokawa;
      const radius = F.step === 1 ? 16 : F.step === 2 ? 9 : F.step === 3 ? 6
        : F.step === 4 && !F.bell2 ? 9 : 12;
      const arrivalRadius = F.step <= 1 || F.step === 3 || F.step === 4 && !F.bell2 ? 10 : 12;
      if (!near(rt.player.u, point, radius) || !guardedRoad(rt, point)
        || arrived(F.akechi, point, arrivalRadius)) return false;
    }
    return true;
  },
  keepTaskLabel: true, // 近い一人の敵の札で、本道を進む下知を置き換えない。
  keepTaskPanel: true, // 接敵しても、山道の任務を「この敵をたおす」だけへ替えない。
  keepCombatTaskHeading: true, // 携帯の接敵操作でも、鳥居・本坂などの行き先を残す。
  keepTaskWithGuard: true, // 構えている間も、鳥居や登り口へ進む下知を残す。
  keepGuardTaskLabel: true, // 狙う一人へ任務札を動かさず、道の行き先を保つ。
  arrivalLabel: '印のそば',
  distanceText: () => '',
  taskLabel(rt) { return this.missionHeading(rt); },
  rangeCueClearCenter: true, // 兵に届く札は、照準と気力の輪の下へ避ける。
  spacedCombatCues: true, // 気力と間合いの札を照準から離し、狙う兵の顔を空ける。
  reserveCombatCues: true, // 道の印も、照準や間合いの札を避けて置く。
  botOrders: true, // 道・木戸・供・退き口は、この戦の下知に従う。
  groundStandards: true, // 急な山道でも、隊旗の竿の根を地形に合わせて直立させる。
  // 狭い山道で前の僧兵に囲まれても、重なった槍で一息に倒れない（桶狭間・森部・志賀と同じ受けの猶予）。矢と火は別の危険として残す。
  meleeGrace: { rate: 0.009, burst: 0.08, interval: 4 },
  spawn: { x: P.spawn.x, z: P.spawn.z, heading: -Math.PI / 2 },
  // 身の回りの当時の場（timeslip_field.js）。元亀二年九月十二日は今の九月末。山の参道は乾き、焼け打ちの灰が地を這う。
  // 登り口・文殊楼・中門・根本中堂の前に、僧兵の捨てた笠と矢、折れた枝。急な山腹と湖には置かない。
  timeslip: {
    wet: 0, dust: 0.7, trample: 0.2, debris: 1, arrows: 0.7, branches: 0.08,
    grass: 0x8a9458, grassTints: [0xffffff, 0xe0e4c0, 0xc8c89a], grassH: 0.95, tallGrass: 0.6,
    flagColors: [0xe6dfcc, 0x24211e, 0xd8d2c2],
    maxSlope: 0.25,
    fights: [[P.trailhead.x, P.trailhead.z, 26], [P.monjuro.x, P.monjuro.z, 26], [P.court.x, P.court.z, 30], [P.chudo.x, P.chudo.z, 26], [P.saito.x, P.saito.z, 26]],
  },
  // 低い踏石は近くで透かす。段ごとのカメラ押し上げ・毎コマの全段検査は要らない。
  // 11/1：共通の既定（本人へ四人が同時に打つ・構えずに受けた一太刀は命の五割）で bot が倒れて負けた。寄せる数・敵の強さ・大軍の見た目は変えず、
  //   一太刀を一割八分（侍は二割）に、刃を受けた後の4秒は次の刃を通さない（同じ一瞬に二太刀・三太刀を浴びない）。
  cutFloor: 0.35,
  world: {
    noboriBand: 2,   // 11/14 K292（クラウドF）：無名の足軽・鉄砲の二人に一人を幟に。本坂の石段の縦列を崩さないよう備の四角（blockForm）は入れない
    noFake: true,   // 11/13 K285 MB係三：比叡山の本番はこの定義（b_hieizan.js だけに入れて効いていなかった）。絵だけの兵を作らない
    // 11/21 クラウド k365-cloud-13：前の playerAtkMax: 2（11/1 の係の判断・指示書と台帳に kaito の名指し無し）を外し、kaito 11/1 C の共通の既定（四人）に揃えた
    seed: 15710,
    southSun: false,   // 11/19 K365：南の日（既定）の外。前の日のまま
    // 現在の比叡山でも畳・襖・須弥壇を堂内の光へ揃える。材質は全棟で共有する。
    interiorMaterial: hieiRoomMaterial,
    moveLim: 280,           // この戦だけ：横川六谷の奥（z≈-268）まで。本道の掃討条件は変えない。
    // 関所（11/10）：横川中堂（z≈-215）が本物の地面（既定の ±180）の外で、遠景ののっぺりした緑の面の上で終わっていた。地面を ±240 へ広げる（頂点数は同じ）。
    groundHalf: 240,
    time: 'day',
    mist: false,           // 当日の霧は不明。煙は建物の火から生じる。山の上は森と霞に隠れて見えない（P1）
    smokeFogFloor: 60,     // 火の煙は残し、鳥居と目前の石段まで白い壁にしない。
    gunHazeScale: .55,     // 狭い参道の六挺の硝煙は、小さく短く流す。
    hazeColor: 0x99958b,
    noArrowRain: true,     // 三人の弓から数十本を追加しない。実際に射る矢の攻撃と遮蔽は残す。
    noHorse: true,         // 軍勢の自動乗馬も止める。狭い本坂は供・新手とも徒歩で登る。
    playerHorse: true,     // kaito 11/9：組頭以上には自分の馬。軍勢の徒歩とは分ける。
    namedHorse: true,      // 11/16 K338（K293・K315）：光秀・佐久間・柴田・丹羽の名のある将は馬上（journey ④「光秀が馬上で下知」）。軍勢は徒歩のまま
    autumn: true,          // 旧暦九月
    wind: [-0.86, -0.4],   // 当日の風向は不明。復元の湖から山へ吹き上げる風（火は西・北西へ広がる）
    muddy: 0.15,
    terrainTriangles: true, // 急な本坂でも、足と描く地面を同じ三角面に置く。
    terrainContactView: true, // 近い視点の四隅と中央も描く直前に地面の上へ戻し、斜面の裏を映さない。
    keepTerrainGrid: true, // 携帯でも描く地面を足場と同じ格子にし、石段・斜面の食い違いや土・足の浮きを防ぐ。
    prepareTerrain: hieiRoadGround,
    terrainContactFalls: true, // 坂を下る途中の高さの遅れを床と取り違えず、倒れた胴を実際の土へ下ろす。
    slopeContactFalls: true, // 寝た胴の真下で支え、坂の下側へ亡骸が浮くのを抑える。
    groundedFalls: true,
    settleSideFalls: true, // 横斬りでひねった体も、倒れ切る時は肩から地へ寝かせる。
    settleFallenLimbs: true, // 携帯の遠い骨の兵も、倒れ切った肘・膝を坂へ下ろす。
    slopeLitter: true,      // 落ちた笠・長柄も坂へ沿わせる。
    longitudinalSpearFalls: true, // 柄の実際の両端で坂を測り、中央の法線で長柄を宙へ跳ね上げない。
    terrainTags: true,     // 急斜面・石段・細道・森で速さと疲れが変わる（terrain_tags.js）
    climbTan: 1.4,         // 山の斜面は遅く疲れるが、道の外も登れる（崖ほどの所だけ登れない。法面や森に閉じ込めない）
    thinkFarHalf: 60,      // 11/18 クラウド13（司令塔の決め）：本人から60m より遠い名の無い兵の判断を二コマに一度（近くの手ざわりは同じ・1コマを軽く）
    maxWalkDrop: 1.2,      // 列を避ける横歩きや後ずさりで法面を下り続けず、石段と山道で下る。
    blockedHint: () => '足が止まったら、道の印へ向き直れ。崖は下りず、道をたどれ',
    // 世界の道は折れ線のまま、半幅も渡す。谷道を一律の広い道として判じない。
    paths: PATHS.map((p) => Object.assign(p.pts.slice(), { w: p.w, lv: p.lv, hist: p.hist })),
    moveWay: runnerWay,
    runnerWay,
    treePadMul: 1.1,       // 杉林は残し、携帯の視点にも道の両脇の枝がかぶらない空きを取る。
    cedarBoughs: true,     // 杉の樹冠を枝ごとの房にし、縦に長い葉の幕を作らない。
    cedarBoughPitch: 1.3,  // 葉房を枝に沿って寝かせ、梢から裾へ連なる板の輪郭を崩す。
    cedarBoughWidth: 1.1,
    farCedarPitch: 1.0,    // 遠景の三枚の房は垂らす。寝かせると霞の中で横板の棚に見えた（10/30 点付け：羽の板の葉）。
    roundNeedles: true,    // 板の葉ではなく、立体の針葉の段を使う。低画質にも残す。
    layeredNeedles: true,  // 枝の中段を張らせ、まっすぐな円錐の縁を崩す。形は林で共用する。
    raggedNeedles: true,   // 杉の枝先を不揃いにし、積んだ円錐の直線を崩す。
    brokenNeedleTiers: true, // 既存の垂れ枝の形を共用し、葉の段の平らな底を開く。
    keepNeedleLayers: true, // 作った杉の段を残す。少ない段を全部抜いて八面体に替えない。
    branchTrees: true,
    softFarNeedles: true,
    roundedFire: true,     // 既存の丸い火の舌を使い、三角の板に見える輪郭を抑える。
    groundedSlopeRocks: true, // 斜面の岩を地面へ沈め、宙に浮く底を見せない。
    curvedRockTufts: true, // 岩際の黒い三角の草を、既存の短く曲がる葉へ替える。
    litRockTufts: true,    // 根草の裏にも空の光を残し、黒い刃に見せない。
    slopeForest: .85,
    cliffTurf: 0.6, // 本坂の法面を土の一枚面にせず、草と根の斑で覆う（角ばった面が目立たないように。10/28）
    stableSlopeGrain: true, // 法線が曲がる山すそでも、土と草の斑を細い縞へ潰さない。
    height,
    clear: onFlat,
    water: { x: 198, level: 0.4 },   // 琵琶湖（坂本の東）
    // 日吉社の前を流れる大宮川。川筋・幅は縮尺に合わせた推定。
    // 出典：https://hiyoshitaisha.jp/faq/ 。参道の渡りは下で床も作る。
    streams: [{ pts: [[116, -20], [132, -15], [146, -15], [158, -19], [180, -25], [199, -29]], w: .8, depth: .5 }],
    tint(x, z, h, c) {
      if (x > 128 && Math.abs(z) < 34) return;                        // 坂本の里と田畑
      if (x < -24 && x > -66 && z > -24 && z < 13) { c.lerp({ r: 0.56, g: 0.53, b: 0.46 }, 0.5); return; }   // 中庭の白い砂
      c.setRGB(c.r * 0.8, c.g * 0.88, c.b * 0.78);                    // 杉の山は暗く
    },
    trees: 1400,           // 11/14 iMac三：本坂の二列目の杉（hieiPathCedars）の分を減らし、総本数を前と同じに
    nearCedarBranches: true, // 杉全体を縦長の交差板へ戻さず、共用の枝房と遠景用の粗い房を使う。
    tufts: 2600,
    treeDensity: (x, z) => (x > 128 && Math.abs(z) < 40 ? 0.04 : x < -10 && x > -90 && z > -45 && z < 25 ? 0.3 : 1),
    // 木を置く濃さだけ、山道から遠い奥の山を薄くする（同じ本数を登る道の山腹へ寄せる。hieiWoodNear）。地面の林の色は上のまま。
    treePlace: (x, z) => (x > 128 && Math.abs(z) < 40 ? 0.04 : x < -10 && x > -90 && z > -45 && z < 25 ? 0.3 : x < 128 && !hieiWoodNear(x, z) ? 0.1 : 1),
    sugiAt: (x, z) => (x > -12 && x < 118 && Math.abs(z) < 40 ? 0.9 : x < -10 ? 0.55 : 0.2),
    // 追加の木立は道・平場の空きを無視して置かれるため使わない。通常の杉林で囲む。
    // ただし本坂の登り口だけは、道と平場の空きを守る指定（clearGroves）で杉の大木を両脇に立てる。
    // 持ち場から見える石段の両脇が里の空き地のままで、杉の参道に見えなかった（10/28）。
    clearGroves: true,
    groves: [
      // 里坊（131,-9）・家（135,12）の敷地にかからない x 124 より西に置く。
      { x: 122, z: -8, r: 3, n: 6, kind: 'sugi' }, { x: 124, z: 17, r: 3, n: 6, kind: 'sugi' },
      { x: 114, z: -8, r: 4, n: 7, kind: 'sugi' }, { x: 109, z: 12, r: 4, n: 7, kind: 'sugi' },
      { x: 105, z: -9, r: 4, n: 6, kind: 'sugi' }, { x: 105, z: 9, r: 4, n: 6, kind: 'sugi' },
      // 25秒の画面（登り口の上、石段を見上げる）で、右の斜面と左の堂の奥に杉の幹が並ぶよう、道から九歩より外に足す（10/28）。
      { x: 108, z: -13, r: 3, n: 6, kind: 'sugi' },
      { x: 103, z: -13, r: 3, n: 5, kind: 'sugi' }, { x: 106, z: 13, r: 2.5, n: 5, kind: 'sugi' },
      // K110（kaito 11/10「山感が欲しい・杉檜の森が近くまで迫る」）：登り道の両脇の杉林。
      ...hieiPathCedars(),
    ],
    // 逃げる僧兵と人々は、山の奥（西）や谷、横川より先の山中へ消える
    fleeOut: (x, z, team) => team === 1 && (x < -240 || Math.abs(z) > 245),
  },

  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    yield 1; rt.cleanupTasks?.add(() => { RUNNER_RT.world = RUNNER_RT.army = null; hieiWho = null; });   // 道探しの入れ物に閉じた戦の兵を残さない（11/17 記憶の測り）
    // 麓では自分の馬を傍らに置き、本坂へはこれまで通り徒歩で出る。
    if (rt.player.mounted) {
      rt.player.toggleMount(true);
      // 支度の直後に馬の横へ立っていても、自動では乗り直さない。
      if (!rt.player.mounted) rt.player.autoMountAt = Infinity;
    }
    { const P = rt.player, td = P.takeDamage, k = rt.def.cutFloor; P.takeDamage = function (a, s) { const m = this.u.hitKind === 'gun' || this.u.hitKind === 'arrow'; const d = td.call(this, a, s); return s && !s.isStruct && !m && d > 0 ? d * k : d; }; }   // 11/1：刃の一太刀を def.cutFloor 倍に（共通の一太刀五割・六割は変えず、この戦だけ）
    const W = rt.world;
    const F = rt.flags;
    yield 1; hieiFarBoundary(W);
    // 登り口から石段を見上げた法面が土の一枚に見えた（10/28）。道と堂の平場を空け、苔の付いた露岩を半分埋めて据える。
    dressSlope(W, { x0: 98, x1: 128, z0: -18, z1: 18, rocks: 26, tufts: 0, minSlope: .25, buryRim: true,
      allow: (x, z) => !W.onRoad(x, z) && !(x > 110 && x < 122 && z > 8 && z < 18) && Math.abs(z - 1) > 3.2 });
    // 同じ法面と、25秒の画面で石段の左右に見える斜面へ熊笹と羊歯の株（10/28）。道・堂の平場・石段の筋は空ける。
    hieiUnderbrush(W, { n: 480, x0: 96, x1: 136, z0: -16, z1: 40,
      allow: (x, z) => !W.onRoad(x, z) && !onFlat(x, z) && !(x > 110 && x < 122 && z > 8 && z < 18) && Math.abs(z - 1) > 3.2 });
    // 石段の両脇の杉の大木（10/28）。右の法面に三本、左は堂の手前と奥に。左の手前の一本は堂の屋根を隠さない所へ（10/29）。
    // 奥の法面にも杉の木立を重ね、石段の両側を林にする（10/29 採点：斜面がにじんだ茶の模様）。
    yield 1; hieiOldCedars(W, [[118, -5.5, 1.15], [111, -6.5, 1.3], [104, -5.5, 1], [99, -7, 1.2], [119, 5.8, 1.25], [108, 7, 1.1], [101, 6.5, 1],
      [122, -9.5, 1.05], [115, -11, 1.25], [107, -10.5, 1.1], [101, -12, 1.2], [94, -9, 1.05], [123, -14, 1.3], [110, -15, 1.15],
      [104, 10.5, 1.15], [97, 9, 1.05], [93, 13, 1.2], [99, 15, 1.1], [124, 7, .95], ...hieiRidgeCedars(W, rt)]);
    // 苔むした露岩を法面と石段の脇の土へ半分埋める。道・堂の平場・石段の筋は空ける。
    hieiMossRocks(W, { n: 40, x0: 94, x1: 128, z0: -16, z1: 18,
      allow: (x, z) => !W.onRoad(x, z) && !onFlat(x, z) && !(x > 110 && x < 122 && z > 8 && z < 18) && Math.abs(z - 1) > 2.6 });
    // 11/14 iMac八（K110「石段まわりの丘が禿げた草の丘に見える」）：本坂の中腹から文殊楼・東塔の山腹（道から二十六mまで）に
    //   熊笹・羊歯の株、苔むした露岩、倒木と切り株を散らす。道・平場・堂の際は空ける。携帯は数を減らす（どれも一回の描画）。
    yield 1; {
      const wild = (x, z, pad = 1) => hieiTrailDist(x, z) < 26 && hieiWildSpot(W, rt, x, z, pad);
      // 道の近く（登る人の目に入る三〜十m）ほど濃く、奥ほど疎らに（同じ数を道の脇へ寄せる。場所から決まる数で間引く）
      const nearTrail = (x, z, lim) => { const d = hieiTrailDist(x, z); return d < lim && Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453 % 1) < 1.25 - d / lim; };
      const box = { x0: -70, x1: 96, z0: -52, z1: 48 };
      hieiUnderbrush(W, { ...box, n: MEM_TIGHT ? 520 : 820, big: 1.9, tall: 1.35, minSlope: .08, clump: 4, allow: (x, z) => nearTrail(x, z, 18) && wild(x, z, 1) });
      yield 1; hieiMossRocks(W, { ...box, n: MEM_TIGHT ? 60 : 90, allow: (x, z) => nearTrail(x, z, 16) && wild(x, z, 1.2) });
      hieiDeadwood(W, { ...box, n: MEM_TIGHT ? 36 : 56, allow: (x, z, pad) => nearTrail(x, z, 18) && wild(x, z, pad) });
    }
    // 伽藍と僧坊の平場の盛土側の法面に、穴太の野面積みの低い段（11/11 クラウドす）
    F.terraceStones = hieiTerraceWalls(W);
    yield 1; yield* timeslipFieldK(rt);   // 身の回りの参道の灰・捨てた笠と矢（def.timeslip）
    yield 1; F.aidStops = []; F.aidNearby = [];
    for (const path of PATHS) {
      if (path.lv > 2) continue;
      for (let s = 0; s <= path.L; s += 3) {
        const q = pathPoint(path, s);
        F.aidStops.push({ approach: { x: q.x, z: q.z } });
      }
    }
    // 斜めに少しずつ下ると、一歩の落差だけでは急な法面へ出られてしまう。
    // 道から急斜面へ踏み出すのを止め、押し出された後は本道へ戻す。
    const canStep = rt.player.canStep;
    // 道案内の通行検査からも呼ばれる。外側で使っている投影点を上書きしない。
    // 入れ物は設営時に一度だけ作り、歩くたびには増やさない。
    const stepPoint = { x: 0, z: 0 }, stepFrom = { d: 0 }, stepTo = { d: 0 };
    rt.player.canStep = function (x0, z0, x, z, y) {
      if (!canStep.call(this, x0, z0, x, z, y)) return false;
      if (W.onRoad(x, z)) return true;
      // 堂の床と外階段には、下の土とは別の足場がある。
      // 土の勾配だけで重ねて止めると、共通の検査を通った退出の一歩まで
      // 法面扱いになり、階段の途中で本道へ戻れなくなる。
      // 段差・転落の検査は上で済ませ、実際に拾える足場の上だけを通す。
      if (groundAt(W, x, z, y) > W.heightAt(x, z) + .05
        || groundAt(W, x0, z0, y) > W.heightAt(x0, z0) + .05) return true;
      const slope = W.slopeTan(x, z);
      // 兵の登坂限界（一・四）を本人の横歩きにも使うと、五十度の法面へ
      // 少しずつ進めてしまう。道外は三十五度ほどまでにし、石段は上で通す。
      // 斜面から緩い尾根へ一歩出る時も、本道から離れる方向には進ませない。
      if (slope <= .7 && W.slopeTan(x0, z0) <= .7) return true;
      // 兵に押されて道の縁を出た後も、横歩きで急斜面の奥へ進ませない。
      // 既に斜面にいる時は、本道へ近づく歩みと横によける歩みを残す。
      // 勾配の増減だけで止めると、道へ戻る途中の小さな起伏で閉じ込める。
      if (W.onRoad(x0, z0)) return false;
      const path = hillRoad(this.u.pos, this.u.pos);
      stepPoint.x = x0; stepPoint.z = z0;
      runnerPoint(path, stepPoint, stepFrom);
      stepPoint.x = x; stepPoint.z = z;
      runnerPoint(path, stepPoint, stepTo);
      return stepTo.d <= stepFrom.d + .000001;
    };
    // 帰路では本人が下りられる斜面も使う。壁や木の検査は共通のまま。
    yield 1; rt.army.hieiGuideWorld = Object.create(W);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    rt.army.hieiGuideWorld.def = { ...W.def, climbTan: Infinity };
    rt.army.hieiGuidePlayer = rt.player;
    // 11/17 K358 iMac n-kiba（act bot 二回：文殊楼の東の道ばたの法面 (18〜25, -1〜2) は勾配 1.4〜2.2 で、押されて入った敵が
    //   (22,1) から道へ出られず20秒立ち尽くした）：道に接するこの小さな法面だけは歩ける所に数える（ほかの崖はそのまま）
    // 11/18 クラウド13：歩ける所の判定で勾配を一コマ二千回近く引き直し、地面の高さを一コマ一万回以上読んでいた（1コマ22ms の一番の元）。
    //   地形は戦の中で変わらないので、勾配は 0.25m の升ごとに覚えて使い回す（升の数が増えすぎたら捨てる）。
    yield 1; {
      const slope0 = W.slopeTan.bind(W), SC = new Map();
      // 12/19 K365 F56（K564 比叡山の JS の山・?f56hiei=1 で入・既定は切）：上の Map は升の鍵と小数の値を三十万まで持ち（V8 では値ごとに数の箱・表の作り直し）、
      //   戦の三十秒で約 6MB 生き残っていた。決まった大きさ（2^18 升・3MB）の型付き配列の表に替える。同じ升が重なった時は求め直すだけ（同じ式＝答えは同じ）
      if (/[?&]f56hiei=1(&|$)/.test(globalThis.location?.search || '')) {
        const N = 1 << 18, KEY = new Int32Array(N).fill(-2147483648), VAL = new Float64Array(N);
        W.slopeTan = (x, z) => {
          const ix = Math.round(x * 4), iz = Math.round(z * 4), k = ix * 65536 + iz;
          if (k > 2147483647 || k < -2147483647) return slope0(ix / 4, iz / 4);   // 表に入らない遠い升は今まで通り求める（答えは同じ）
          const h = (Math.imul(ix, 73856093) ^ Math.imul(iz, 19349663)) & (N - 1);
          if (KEY[h] === k) return VAL[h];
          const v = slope0(ix / 4, iz / 4); KEY[h] = k; VAL[h] = v; return v;
        };
      } else
      W.slopeTan = (x, z) => {
        const k = Math.round(x * 4) * 65536 + Math.round(z * 4);
        let v = SC.get(k);
        if (v === undefined) { if (SC.size > 300000) SC.clear(); v = slope0(Math.round(x * 4) / 4, Math.round(z * 4) / 4); SC.set(k, v); }
        return v;
      };
    }
    yield 1; {
      const walk0 = W.walkable.bind(W);
      W.walkable = (x, z, y) => (x > 17 && x < 26 && z > -2 && z < 3) || walk0(x, z, y);
    }
    // 日陰の斜面にも空の光を回し、草と道の色を残す。この戦の昼だけ。
    const lookOf = W.lookOf.bind(W);
    W.lookOf = key => {
      const look = lookOf(key);
      if (key === 'day') { look.hemiGround.setHex(0x79745b); look.hemiI = Math.max(look.hemiI, 1.8); }
      // 杉の間に青空と白い積雲が抜けて見えた（10/29 点付け：手本は幹の間に白い曇り空が細く見え、光が柔らかく影が薄い）。
      // 昼の空だけを薄曇りの白へ替え、日差しを弱めて空からの回り光を上げる。見通しの距離は変えない。
      if (key === 'day') {
        look.sky.setHex(0xd9dcd8); look.top.setHex(0xbfc5c6); look.fog.setHex(0xc9ccc5);
        look.cover = 0.95; look.cloud = 0.95; look.sunI *= 0.55; look.hemiI *= 1.2;
        look.hemiSky.setHex(0xd2d6d2);
      }
      return look;
    };
    // 杉の葉房が明るい青緑の平らな羽の板に見えた（10/29 点付け）。杉林の葉は日の当たる面でも暗く沈み、房の奥ほど黒い。
    // この戦の林の杉の材質だけ、葉の色を暗い深緑へ沈め、房の根元側ほど暗くして、一枚の板の均一な明るさを崩す。
    yield 1; for (const m of new Set((W.treeMeshes || []).map((t) => t.material).flat())) {
      if (!m?.color || m.userData.leafPhoto !== 'cedar' || m.userData.hieiDeep) continue;
      m.userData.hieiDeep = true;
      m.color.multiply(new THREE.Color(0.62, 0.66, 0.6));
      const prev = m.onBeforeCompile, key = m.customProgramCacheKey();
      m.onBeforeCompile = function (sh, r) {
        prev.call(this, sh, r);
        sh.fragmentShader = sh.fragmentShader.replace('#include <alphamap_fragment>', `#include <alphamap_fragment>
          #ifdef USE_MAP
          { float hk = 0.7 + 0.3 * smoothstep(0.15, 0.75, abs(vMapUv.y - 0.5) * 2.0) + 0.05 * sin(vMapUv.x * 21.0 + vMapUv.y * 15.0);
            diffuseColor.rgb *= hk; }
          #endif`);
      };
      m.customProgramCacheKey = () => key + '|hieiDeep';
      m.needsUpdate = true;
    }
    // 地面を網目に抜かず、共通の視点の退避で斜面を避ける。この戦の材質だけ。
    W.terrain.material.userData.camNearSolid = true;
    yield 1; hieiSugiFloor(W.terrain.material);
    hieiSpeech(rt);
    monkSoldiers(rt);
    hieiFallenHats(rt);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    F.step = 0; F.ek = 0; F.ak = 0; F.foes = [];
    F.t0 = rt.t; F._gp = { x: P.spawn.x, z: P.spawn.z };
    F.guideReturn = { x: 0, z: 0, active: false, t: -1 };
    F.guideTrail = { points: Array.from({ length: 128 }, () => ({ x: 0, z: 0, y: 0 })), start: 0, count: 0 };
    F.trailActive = false;
    yield 1; rt.marker('hiei-backtrack', () => !F.ending && !F.exitMarked && F.trailActive ? F._gp : null, '歩いて来た道へ戻る',
      { h: 1.2, guidePriority: 550, guideAlways: true, guideNear: .35 });
    F.guideDetour = makeGuideDetour();
    F.retreatGuide = { _gp: { x: 0, z: 0 }, guideReturn: { x: 0, z: 0, active: false, t: -1 }, guideDetour: makeGuideDetour() };
    F.botRetreatGoal = { x: 0, z: 0 };
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    F.exitWay = { x: 0, z: 0, y: 0 }; F.exitLocal = { x: 0, z: 0 }; F.exitInterior = null;
    // 黒い屋根の前でも札を見分けられる下地と縁。この戦を離れたら外す。
    yield 1; const plaque = F.missionPlaque = document.createElement('style');
    plaque.textContent = `#hud #objectives { background: #2c2821 !important; opacity: 1 !important; box-shadow: inset 0 0 0 1px #c2a25a !important; }
      html body #hud #battle-notices:not(.choosing) #objectives.keep-guard-task:not(.expand):not([hidden]):not(.notice-muted) {
        display:block !important; background:#2c2821 !important; padding:8px !important;
        box-shadow:inset 0 0 0 1px #c2a25a !important;
        position:relative !important; inset:auto !important; width:100% !important;
        min-width:0 !important; max-width:100% !important;
      }
      html body #hud #battle-notices:not(.choosing) #objectives.keep-guard-task:not(.expand) #obj-list {
        display:block !important;
      }
      html body #hud #battle-notices:not(.choosing) #objectives.ground-order:not(.expand) {
        position:relative !important; inset:auto !important; width:100% !important;
        min-width:0 !important; max-width:100% !important;
      }
      /* 記号用の列へ本文が押し込まれないよう、今の任務は本文一段で組む。 */
      html body #hud #battle-notices #objectives:not(.expand) li.cur {
        display:block !important; width:100%; min-width:0; box-sizing:border-box;
      }
      html body #hud #battle-notices #objectives:not(.expand) li.cur .tag { display:none !important; }
      /* 構え方と山道の行き先は別の下知なので、一緒に残す。 */
      html body #hud #battle-notices:not(.choosing) #objectives.has-action:not(.keep-guard-task):not(.expand):has(.battle-action:not([hidden])) #obj-list {
        display:none !important;
      }
      html body #hud #battle-notices:not(.choosing) #objectives:not(.expand) #obj-list li.cur .obj-full {
        display:none !important;
      }
      html body #hud #battle-notices #objectives:not(.expand) li.cur :is(.obj-text,.obj-now) {
        display:block !important; width:auto !important; min-width:0; max-width:100%; white-space:normal !important; overflow-wrap:anywhere !important;
        word-break:normal !important; overflow:visible !important; text-overflow:clip;
      }
      html body #hud #battle-notices #objectives:not(.expand) li.cur .obj-now {
        font-size:max(18px, calc(18px * var(--text-scale, 1))) !important; line-height:1.4 !important;
      }
      @media (min-height:501px) {
        /* 共通の「任務あり」の上端配置より優先し、小地図との重なりを防ぐ。 */
        html body #hud #battle-notices:not(.choosing),
        html body #hud.mission-visible #battle-notices:not(.choosing):not(:has(#objectives.expand)) {
          left:auto !important; right:calc(208px + env(safe-area-inset-right, 0px)) !important;
          top:104px !important; width:min(320px, 30vw) !important; max-height:calc(100% - 304px) !important;
        }
        html body #hud #battle-notices:not(.choosing) > :is(#objectives,#battle-message,#tutorial,#banner,#situation,#skiphint) {
          position:relative !important; inset:auto !important; transform:none !important;
          width:100% !important; height:auto !important; min-width:0; max-width:100% !important;
          box-sizing:border-box; flex:0 0 auto; max-height:none !important;
        }
      }
      @media (min-width:601px) and (max-height:500px) {
        html.touch #hud #battle-notices:not(.choosing),
        html.touch.tc-low #hud #battle-notices:not(.choosing),
        html.touch body #hud.mission-visible #battle-notices:not(.choosing):not(:has(#objectives.expand)) {
          left:calc(76px + env(safe-area-inset-left, 0px)) !important;
          right:auto !important;
          width:min(300px, 36vw) !important;
          max-height:33vh !important;
        }
        /* 本文・前列の人数・距離の三段を切らない。戦場を空けるため補足は畳む。 */
        html.touch body #hud #battle-notices:not(.choosing) #objectives:not(.expand) {
          height:auto !important; max-height:none !important; overflow:visible !important;
          padding:8px !important; box-sizing:border-box;
        }
        html.touch body #hud #battle-notices #objectives:not(.expand) li.cur small:not(.goal-place) {
          display:none !important;
        }
      }
      /* 稲生の標準：戦中は右上のミッション一行だけ。行き先の横に同じ下知の札を重ねない（10/23）。 */
      html:root body #hud.prog-on.mission-only #battle-notices:not(.choosing):has(#obj-list) > #objectives:not(.expand) {
        display:none !important;
      }
      /* 11/7（五4）：始まりの札は戦の名・年・味方対敵・二三行・「戦いを始める」だけ。人物と戦場の説明の開閉と「勝つには」の一行は出さない（稲葉山と同じ） */
      html:root body:has(#hud.hiei-goals) #intro .intro-people, html:root body:has(#hud.hiei-goals) #intro .intro-reading > p:not(#intro-wait) { display:none !important; }`;
    yield 1; document.head.appendChild(plaque);
    // 11/6 fixc1721（kaito 九1・九3・十1）：右上は目標①〜⑤の並び（hud_goals の札）だけ。両軍の今の兵の数の棒は上に常に出す。
    //   戦の札（battle-order）は目標の並びを外すので、この戦の間だけ毎コマ並びを書く（森部と同じ作り）。
    const hud = rt.hud, hudProgress = hud.progress;
    // 近接の候補判定ではなく、傷が通った時に数える。弓・鉄砲も本人の働きに含める。
    const finishCap = rt.army.heroFinishCap;
    // 本人が戦う前に味方だけで守りを消し、命中の条件を果たせなくしない。
    // 中堂の先頭の一人にだけ余力を残す。本人の一撃が通った後は通常へ戻す。
    rt.army.heroFinishCap = function (target, amount, source) {
      // 12/28 K1756-71（?k1756o1=1）：中堂前の僧兵と廻廊の弓の戦える者が残り二人以下なら、本人の手柄の前は味方の手で半分の命より下げない（本人の相手を残す・k1489 の keepN と同じ考え）
      if (K1756O1 && !F.courtHand && target?.group?._k1756Hold && !source?.isPlayer && target.group.units.filter(hieiResisting).length <= 2) {
        return Math.max(0, Math.min(amount, target.hp - target.maxHp * .5));
      }
      if (!F.courtHand && target === F.courtGuard && !source?.isPlayer) {
        return Math.max(0, Math.min(amount, target.hp - target.maxHp * .5));
      }
      amount = finishCap.call(this, target, amount, source);
      // 受け止められた一撃も傷が通る。通常命中の通知だけに頼ると、
      // 受け続けた守りを倒しても本人の働きが数えられず進めなくなる。
      if (F.courtDone && source?.isPlayer && amount > 0 && target?.group &&
          [F.chudoG, F.courtBow, F.kodoG].includes(target.group)) F.courtHand = true;
      return amount;
    };
    yield 1; hud.root.classList.add('hiei-goals');
    hud.progress = function (battle) {
      const out = hudProgress.call(this, battle);
      if (battle === rt && this.prog && !rt.over) goalsTick(this.prog, rt);
      return out;
    };
    plaque.textContent += `
      html:root body #hud#hud#hud.hiei-goals #armybar:not([hidden]) { display:grid !important; visibility:visible !important; opacity:1 !important; }
      html:root body #hud#hud#hud.hiei-goals #armybar .clock { visibility:hidden !important; }
      html:root body:has(#intro:not([hidden]) > .card) #hud#hud#hud.hiei-goals #armybar { visibility:hidden !important; }
      html:root body #hud#hud#hud.hiei-goals #h-prog#h-prog.goal-mode > :not(.pg-goals) { display:none !important; }
      html:root body #hud#hud#hud.hiei-goals #h-prog#h-prog.goal-mode > .pg-goals { display:block !important; }
      html:root body #hud#hud#hud.hiei-goals #h-prog#h-prog.goal-mode {
        left:auto !important; right:calc(12px + env(safe-area-inset-right, 0px)) !important; transform:none !important;
        width:auto !important; min-width:0 !important; max-width:min(390px, 44vw) !important; box-sizing:border-box;
        padding:8px 12px 9px 10px !important; background:rgba(14,12,10,.7) !important; border:none !important; border-radius:6px !important;
      }
      html:root body #hud#hud#hud.hiei-goals #h-prog#h-prog.goal-mode .pg-goals li { display:flex !important; white-space:normal !important; align-items:flex-start; color:#e6dfd2 !important; }
      html:root body #hud#hud#hud.hiei-goals #h-prog#h-prog.goal-mode .pg-goals li i { margin-top:3px; }
      html:root body #hud#hud#hud.hiei-goals #h-prog#h-prog.goal-mode .pg-goals li span { color:inherit !important; background:none !important; }
      html:root body #hud#hud#hud.hiei-goals #h-prog#h-prog.goal-mode .pg-goals li.now { color:#fff !important; }
      html:root body #hud#hud#hud.hiei-goals #h-prog#h-prog.goal-mode .pg-goals li.done { color:#cfc9bc !important; }
      html:root body #hud#hud#hud.hiei-goals #h-prog#h-prog.goal-mode .pg-goals :is(h3 b, li em) { display:none !important; }
      #hud.hiei-goals #tugbar { display:none !important; }`;
    yield 1; const dispose = rt.dispose.bind(rt);
    rt.dispose = () => {
      rt.player.canStep = canStep;
      hud.progress = hudProgress;
      rt.army.heroFinishCap = finishCap;
      hud.root.classList.remove('hiei-goals');
      plaque.remove();
      document.getElementById('rain-mark')?.remove();
      return dispose();
    };

    // ---- 伽藍・坂本・本坂の建物（まとめて描く。史実の確度の札つき） ----
    const G = F.G = new HieiHallGaran(rt);
    { let tY = performance.now(); yield 1; for (const b of BUILDINGS) { yield 1; if (performance.now() - tY > 80) { yield; tY = performance.now(); } yield 1; G.build(b); } }   // K626：堂の多い山は 80ms ごとに一コマ返す
    // 11/17 K355（漫画の手がかり：信長協奏曲・信長の忍びの焼き討ち）：燃える根本中堂の前の石畳。中堂の正面（東）へ、幅六歩・長さ九歩の敷石の参道。
    //   石の割りは推定。地面に沿わせ（四十八枚の格子）、形と材質はこの一枚だけ。
    {
      const cv = document.createElement('canvas'); cv.width = cv.height = 256;
      const c = cv.getContext('2d');
      c.fillStyle = '#5c574e'; c.fillRect(0, 0, 256, 256);
      for (let row = 0, y = 0; y < 256; row++) {
        yield 1; const h = 34 + ((row * 37) % 17); let x = -((row * 23) % 40);
        while (x < 256) {
          const w = 44 + ((x * 13 + row * 29) % 30), v = 150 + ((x * 7 + row * 11) % 40);
          c.fillStyle = `rgb(${v},${v - 6},${v - 16})`; c.fillRect(x + 2, y + 2, w - 4, h - 4);
          x += w;
        }
        y += h;
      }
      const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2, 3); tex.colorSpace = THREE.SRGBColorSpace;
      const x0 = -47.8, x1 = -38.8, z0 = -8, z1 = -2;
      yield 1; const pg = new THREE.PlaneGeometry(x1 - x0, z1 - z0, 8, 6); pg.rotateX(-Math.PI / 2);
      const pa = pg.attributes.position;
      for (let i = 0; i < pa.count; i++) {
        yield 1; const wx = pa.getX(i) + (x0 + x1) / 2, wz = pa.getZ(i) + (z0 + z1) / 2;
        pa.setXYZ(i, wx, W.heightAt(wx, wz) + .04, wz);
      }
      pg.computeVertexNormals();
      const path = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ map: tex, roughness: .95, metalness: 0 }));
      path.receiveShadow = true; path.name = '根本中堂の前の石畳';
      rt.scene.add(path);
    }
    // 堂内・縁の柱を引き戸の操作にも渡す。現行の伽藍では未登録だったため、
    // 柱の向こうの引き手へ手を通して「開ける」を押せていた。
    // 追加の梁組まで作り終えた当たりを設営時に一度だけ借り、全棟で同じ判定を使う。
    yield 1; for (const r of G.recs) if (r.naka) {
      r.naka.doorPosts = r.innerSolids.filter(solid => solid.k === 'c');
    }
    F.valleyWays = VALLEYS.map((v) => pathById(v.path));
    for (const p of F.valleyWays) {
      yield 1; const v = VALLEYS.find((q) => q.path === p.id);
      if (v.dist !== 'yokawa') continue; // 新しい分岐に固い灯籠を増やして、本道の列を塞がない。
      G.lantern(p.pts[0][0] + 1.5, p.pts[0][1], v.dist);
    }
    // 三塔の山道・各堂の入口にも石段。寺なので城の切岸・堀・石垣は足さない。
    { let tY = performance.now(); for (const p of PATHS) { yield 1; if (performance.now() - tY > 80) { yield; tY = performance.now(); } yield 1; G.stairs(p, pathPoint, { minG: .32, dist: p.id.startsWith('entry_') ? BUILDINGS.find((b) => 'entry_' + b.id === p.id).dist : p.id === 'todo' ? 'todo' : 'path' }); } }   // K626：石段は 80ms ごとに一コマ返す
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    G.roadDetail(pathById('sakamoto'));
    G.roadDetail(pathById('honzaka'));
    // 現在の石橋を元亀二年へ写さず、参道の渡りを木橋として推定復元。
    // 板を一つの形から複製して伽藍へまとめ、足の床も同じ傾きにする。
    yield 1; const bridge = G.build({ id: 'omiya_bridge', name: '大宮川の木橋', kind: 'landscape', x: 0, z: 0, w: 1, d: 1, dist: 'sakamoto', lite: true, noBurn: true, hist: 'GAME_C' });
    const ax = 146, az = -10, bx = 142, bz = -18;
    const ya = W.heightAt(ax, az) + .08, yb = W.heightAt(bx, bz) + .08;
    const length = Math.hypot(bx - ax, bz - az), rise = yb - ya;
    const plank = new THREE.BoxGeometry(3.6, .22, Math.hypot(length, rise) / 12 - .015);
    const tilt = -Math.atan2(rise, length), turn = Math.atan2(bx - ax, bz - az);
    yield 1; for (let i = 0; i < 12; i++) {
      yield 1; const t = (i + .5) / 12, g = plank.clone();
      g.rotateX(tilt); g.rotateY(turn);
      g.translate(ax + (bx - ax) * t, ya + rise * t - .11 - bridge.y0, az + (bz - az) * t);
      G.add(bridge, 'plain', paintGeo(g, i % 3 ? 0x71604a : 0x63513e));
    }
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    plank.dispose();
    addRamp({ ax, az, bx, bz, w: 3.6, ya, yb });
    // 坂本の東の田畑。区画・畦・色は当時の近江の里として推定し、湖の手前に留める。
    const fields = G.build({ id: 'sakamoto_fields', name: '坂本の田畑', kind: 'landscape', x: 0, z: 0, w: 1, d: 1, dist: 'far', lite: true, noBurn: true, hist: 'GAME_C' });
    yield 1; for (const z of [-38, -28, 28, 38]) {
      yield 1; const g = new THREE.PlaneGeometry(12, 7, 3, 2); g.rotateX(-Math.PI / 2); g.translate(184, 0, z);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) pos.setY(i, W.heightAt(pos.getX(i), pos.getZ(i)) - fields.y0 + .03);
      g.computeVertexNormals(); G.add(fields, 'plain', paintGeo(g, 0x8b8749));
      for (const offset of [-3.5, 0, 3.5]) {
        // 中央一点の高さで水平に置くと、斜面側の畦が浮き、反対側は土に埋まる。
        // 一メートルごとの断面を同じ足場へ沿わせ、設営時に既存の束へまとめる。
        const ridge = new THREE.BoxGeometry(12, .12, .18, 12, 1, 1);
        ridge.translate(184, .06, z + offset);
        const rp = ridge.attributes.position;
        for (let i = 0; i < rp.count; i++) rp.setY(i, rp.getY(i) + W.heightAt(rp.getX(i), rp.getZ(i)) - fields.y0);
        ridge.computeVertexNormals();
        G.add(fields, 'plain', paintGeo(ridge, 0x665c3b));
      }
    }
    yield 1; for (const [x, z] of [[-6, -9.5], [-6, -2.5], [-23, -8.5], [-23, -1.5], [-34, -8.5], [-34, -1.5], [144, -2], [144, 8]]) G.lantern(x, z, x > 100 ? 'sakamoto' : 'todo');
    // 『耶蘇会士日本通信』所収のフロイスの焼き討ち報告：戦乱で僧坊が減り、谷々に残ったという。
    // 紹介：https://nihonsizatugaku.net/hieizan/
    // 旧跡との照合：https://www.jstage.jst.go.jp/article/aija/91/841/91_646/_pdf
    // 数と位置は確定できない。本道脇の礎石は、この戦より前の荒廃を表す推定の景色。
    // 礎石も角の欠けた石を使う。規格の四角い箱を斜面へ並べない。
    const stone = stoneStepGeo(0.55, 0.24, 0.55, 1571);
    yield 1; for (const [i, x, z] of [[0, 82, -9], [1, 68, -13], [2, 54, -10]]) {
      yield 1; const rec = G.build({ id: 'old_sobo_' + i, kind: 'sobo_ato', x, z, w: 4, d: 3, dist: 'path', lite: true, noBurn: true, hist: 'HIST_B' });
      rec.top = 0.3;
      for (const dx of [-1.8, 0, 1.8]) for (const dz of [-1.2, 1.2]) {
        const g = stone.clone(); g.translate(dx, W.heightAt(x + dx, z + dz) - rec.y0 + 0.05, dz);
        G.add(rec, 'plain', paintGeo(g, 0x77746b));
      }
    }
    stone.dispose();
    hieiCampaignScenery(G, W);
    // 根本中堂と大講堂を火の中心にし、西塔・横川の堂は進軍後に着火する。
    // 三塔への延焼は指示書の流れに沿う推定の演出。全ての僧坊は燃やさない。
    // 八王子山の焼き討ちは史料にあるが、避難先を守れた史実としては扱わない。
    yield 1; for (const r of G.recs) if (r.x < 128 && !['konponchudo_1571', 'daikodo_old', 'shakado_old', 'yokawa_chudo_1571'].includes(r.id)) r.noBurn = true;
    // 登山中の着火から境内の任務まで炎・煙の面を保つ。共通の火を使い、数は増やさない。
    // 大きな二堂だけ燃焼を長くし、四百八十秒の打ち切りと終幕より先に消さない。
    for (const id of ['konponchudo_1571', 'daikodo_old']) G.byId[id].dur = 540;
    yield 1; G.finish();
    // 鳥居は横木だけに当たりがある。柱にも本能寺と同じ軽い箱を付け、視点を寄せる。
    // 兵の通行の当たりはそのまま。形と材質は伽藍の物を使い回す。
    yield 1; F.sightPosts = [];
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; for (const r of G.recs) if (r.kind === 'torii' && !r.lite) {
      for (const side of [-1, 1]) {
        const p = new THREE.Mesh(G.proxyGeo, G.proxyMat);
        p.position.set(side * r.w / 2, 0, 0).applyMatrix4(r.M);
        const bottom = W.heightAt(p.position.x, p.position.z) - .3;
        const top = r.y0 + 4.6, h = top - bottom;
        F.sightPosts.push({ rec: r, x: p.position.x, z: p.position.z, bottom, top });
        p.position.y = bottom + h / 2; p.scale.set(.6, h, .6); p.rotation.y = r.rot || 0;
        p.userData.camBlock = true; p.matrixAutoUpdate = false; p.updateMatrix();
        rt.scene.add(p); r.cameraParts.push(p);
      }
    }
    // 古い無限の視線で堂の屋根まで薄くせず、手前の柱・軒だけを下の処理で抜く。
    yield 1; hieiGaranLook(rt, G, true);
    yield 1; F.nearMesh = yield* hieiNearLookK(rt, G);
    // 12/17 06 UTC クラウドわ：堂の中の作りは読み込みの終わり（battle.js nakaPrepare）に本人の近くの棟を組むが、至近を抜く写し（下の update の F.nearMesh）は
    //   開戦後の一コマ目に替えていたので、支度の組みに入らず 0.4秒に十余りの描き方が一度に組まれ一コマ 1.1秒（この箱）止まっていた。
    //   中の作りを組んだその時に替える（支度の前の棟は支度で、戦の中の棟は __inScenePrep の裏組みで組まれる）。?k1217hn=0 で前
    yield 1; if (!(typeof location !== 'undefined' && /[?&]k1217hn=0(&|$)/.test(location.search))) {
      const prevPrep = W.def.prepareInteriorMesh;
      W.def.prepareInteriorMesh = (mesh, room) => {
        prevPrep?.(mesh, room);
        if (!room || room.hieiNearFixed) return;
        mesh.traverse(m => { if (m.isMesh && !Array.isArray(m.material) && !m.material.transparent) F.nearMesh(m); });
        room.hieiNearFixed = true;
      };
    }
    yield 1; F.interiorLooks = G.recs.filter(r => r.naka).map(r => r.naka);
    // 棟の記録は高さを y0 に持つ。音の経路へ渡す座標は一つを使い回す。
    F.collapseAt = { x: 0, y: 0, z: 0 };
    F.fire = makeTempleFire(rt, G, {
      onIgnite: (r) => {
        if (r.kind === 'chudo') F.chudoFire = true;
        // 11/6 fix61（kaito 四6・二4）：棟の上の炎だけでは、中庭から見上げた中堂・大講堂が燃えて見えなかった。
        //   中庭に向いた正面の軒の外（軒の出の先）から火と黒煙を吹かせる。軒の内に置くと屋根に隠れて光だけになる。共通の addBlaze を使い、焼け落ちたら消す。
        if (r.id === 'konponchudo_1571' || r.id === 'daikodo_old') {
          const dx = P.court.x - r.x, dz = P.court.z - r.z, l = Math.hypot(dx, dz) || 1, off = Math.min(r.w, r.d) / 2 + 3.2;
          // 11/7：高さ二割では石段の中ほどに火の玉が一つ浮いて見えた（中庭の写真）。正面の戸口の上から軒へ、幅いっぱいに三つ（共通の上限）並べて堂の正面が燃えて見えるように。
          const fx = r.x + dx / l * off, fz = r.z + dz / l * off, h = r.y0 + (r.top || 10) * .45 - rt.world.heightAt(fx, fz);
          r.frontBlaze = rt.world.addBlaze(fx, fz, { w: Math.max(r.w, r.d) * .9, d: 1.5, h, rot: Math.atan2(dx, dz), n: 3, size: r.kind === 'chudo' ? 6 : 5 });
          // 共通の addBlaze が足す戸口の火の舌（最後の一つ）は、正面へずらした置き場では石段の中ほどに浮く火の玉に見えた（中庭の写真）。この戦では外す。
          const tongue = r.frontBlaze.fires.pop(); if (tongue) rt.world.removeFire(tongue);
        }
        battleEvent(rt, EVENT_FIRE_START, r, null, 1, r.kind === 'chudo', `${r.name}に火がかかった`);
      },
      onBurnt: (r) => {
        if (r.frontBlaze) { r.frontBlaze.stop(); r.frontBlaze = null; }
        // 同時に何棟落ちても重ね鳴らししない。音は崩れた棟から距離・遮蔽を通す。
        // 大堂の梁が落ちる響きは、近くの僧坊より遠くへ届く。
        const large = r.kind === 'chudo' || r.kind === 'kodo';
        if (rt.distTo(r) < (large ? 120 : 55) && rt.t - (F.collapseSoundT ?? -Infinity) >= 8) {
          F.collapseSoundT = rt.t;
          F.collapseAt.x = r.x; F.collapseAt.y = r.y0; F.collapseAt.z = r.z;
          rt.army.playFar('crash', F.collapseAt, large ? 0.9 : 0.55);
          // 近くで聞いた梁の折れる音を、短い警告と任務の札でも伝える。
          // 遠い倒壊や終幕では促さず、退きの合図も上書きしない。
          if (rt.distTo(r) < 45 && !F.ending && !rt.over && rt.player.u.alive &&
              F.dangerAt === undefined && rt.t - (F.collapseWarnT ?? -Infinity) >= 20) {
            F.collapseWarnT = rt.t;
            const o = rt.objectives.find((q) => q.id === 'main' && !q.state);
            if (o) {
              const previous = rt.t - (o.cueT ?? -Infinity) < 30 ? o.cue : '';
              const warning = `物音：${r.name}の梁が落ちた。軒下を離れ、${hieiRoadName(F)}の味方へ`;
              o.cue = previous ? `${previous}／${warning}` : warning; o.cueT = rt.t;
            }
            rt.bark(`足軽「${r.name}の梁が落ちたぞ！　軒下を離れ、${hieiRoadName(F)}の味方へ！」`, true);
          }
        }
        if (r.kind === 'shoro') rt.bark(`${r.name}が焼け落ちた`);
      },
    });
    yield 1; const shaftGeo = new THREE.CylinderGeometry(.045, .055, .7, 5);
    const flameGeo = new THREE.ConeGeometry(.1, .28, 5);
    const shaftMat = new THREE.MeshLambertMaterial({ color: 0x594329 });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffb04a });
    F.fireJobs = ['minka_5', 'konponchudo_1571', 'daikodo_old'].map((id) => {
      const b = G.byId[id], entry = pathById('entry_' + id);
      const p = entry ? entry.pts[entry.pts.length - 1] : [b.x + Math.sin(b.rot || 0) * (b.d / 2 + 1.6), b.z + Math.cos(b.rot || 0) * (b.d / 2 + 1.6)];
      const torch = new THREE.Group(), shaft = new THREE.Mesh(shaftGeo, shaftMat), flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.y = .45; torch.add(shaft, flame); torch.position.set(.35, 1, .35); torch.visible = false;
      return { id, point: { x: p[0], z: p[1] }, torch, ready: false, done: false, work: 0, tryT: 0, unit: null };
    });
    // 二組の描画の枠を使い回す。枝の多い逆茂木一組を簡素な柵へ替え、土盛りも足さない。
    yield 1; for (const d of TEMP_DEFENSES) rt.scene.add(d.kind === 'sakamogi'
      ? sakamogi(W, d.x, d.z, d.rot, d.len)
      : palisade(W, d.seg, { h: d.h, lightFence: true, terrainRails: true, solid: true, mound: false, noBrace: true }));

    // ---- 織田勢：明智光秀の手（自分の持ち場）と鉄砲。坂本のまわりに大軍（軽い作り） ----
    // 坂本の通りに整列する。背後へ振り直すと民家の裏から道へ戻れなくなる。
    yield 1; F.akechi = yield* allyGroupK(rt, { faction: 'oda', fixed: true, noRout: true, name: '明智の先手', anchor: { x: 158, z: 1 }, facing: -Math.PI / 2, width: 3, aggro: 9, formation: 'column', colW: 2 },
      dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 16 }], ODA));
    yield 1; F.command = yield* allyGroupK(rt, { faction: 'oda', fixed: true, fullStrength: true, noGuard: true, name: '明智光秀と供の衆', anchor: { x: 174, z: 6 }, facing: -Math.PI / 2, width: 2, formation: 'column', colW: 2, aggro: 4, seekRange: 8, guard: true, guardSight: 12, guardLeash: 3, noRing: true, noRout: true },
      // 11/4 jin（AV7・AY7）：光秀は馬上で、旗本（侍4・足軽4）に守られて先手の後ろを進む。
      // K1749（12/28）：供の侍四人の内の二人を、信長の下知を伝える右筆の武井夕庵（甫庵『信長記』）と、光秀に付いた雄琴の国衆 和田秀純（九月二日の光秀書状の宛先）に。人数は同じ
      dress([{ type: 'samurai', n: 1, o: { name: '武井夕庵', invuln: true } }, { type: 'samurai', n: 1, o: { name: '和田秀純', invuln: true } }, { type: 'busho', n: 1, o: { name: '明智光秀', invuln: true, horse: true } }, { type: 'samurai', n: 2 }, { type: 'ashigaru', n: 4 }], ODA));
    yield 1; F.akeU = F.command.units.find((u) => u.name === '明智光秀');
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    F.command.leader = F.akeU;
    F.akechi._command = F.command;
    // K291：『戦国の軍隊』当てる事2・15、『雑兵足軽』3。六人のまま鉄砲三人と槍の護衛三人。
    // 鉄砲を主力にせず、先手の後ろの坂本の通りで構える。旗は既存の永楽銭・具足の桔梗を保つ。
    F.teppo = yield* allyGroupK(rt, { faction: 'oda', fixed: true, noRout: true, name: '明智の鉄砲組', anchor: { x: 166, z: 7 }, facing: -Math.PI / 2, width: 3, aggro: 5, formation: 'line' }, dress([{ type: 'gun', n: 3 }, { type: 'ashigaru', n: 3 }], ODA));
    F.oda = [F.akechi, F.teppo, F.command];
    // 明智の先手は本坂の石段で長く打ち合う。組の数で負けが決まるので、受ける傷を少し軽くする（10/28 bot が三回に二回、本坂で先手を失った）
    // 11/7：bot の通し三回のうち二回、先手十一人・鉄砲・後続が石段の下で削られ「押し通せず」になった（七〜八対一の寄せ手が数十の僧兵に押し負ける）。
    //   先手は三倍・鉄砲と供は二倍の固さに（僧兵の数と強さは変えない）。
    yield 1; for (const g of F.oda) { g.defMult = g === F.akechi ? 3 : 2; g.dmgMult = 1; }
    const n = RANKS[rt.G.rank].squad || 0;
    if (n) rt.makeSquad({ x: P.spawn.x - 3, z: P.spawn.z + 3 }, -Math.PI / 2, [{ kind: 'spear', n }]);
    // 11/21 クラウド k365-cloud-13（K582 の act：本坂の石段で僧兵の侍の一太刀が続けて重なり205秒で倒れた）：本人の脇に付いて歩く
    //   明智の手の脇備え（侍二・足軽六）を一つ。本人のそばで僧兵と斬り合い、本人一人に寄せが集まらないようにする（敵の数・刃・同時に打つ数は変えない）
    if (!rt.G.lord) F.sideGuard = yield* allyGroupK(rt, { faction: 'oda', name: '明智の手の脇備え', anchor: { x: P.spawn.x - 2, z: P.spawn.z - 3 }, facing: -Math.PI / 2, order: 'follow', aggro: 12, width: 4, morale: 92, noRout: true, dmgMult: 0.6 },
      dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 6 }], ODA));
    // 組を持たぬ足軽は、自分が属する明智の先手を数える。距離や士気では負けにしない。
    F.lossUnits = [...rt.squad, ...F.akechi.units];
    yield 1; F.akechi.defMult = Math.max(F.akechi.defMult || 1, 1.6);   // 11/19 K358 iMac n-kiba（act bot 09:31・09:51・10:31 三回「明智の手の戦える者が五分の一を割った」・本坂の石と寄せの強まりの後）：敵は弱めず、明智の先手の固さを煙に迷う明智の兵（2）に近づける
    F.lossInitial = F.lossUnits.length;
    // 11/1 点付け（比叡山76：兵が灰・黒の同じ形で単調）：手ごとに具足の色を替える（黒・渋茶・朽葉・鉄紺。形と材質は共用）。
    const DA = (x, z, w, d, count, flag, seed, armor = 0x2a2622) => W.addDistantArmy({ x, z, w, d, count, facing: -Math.PI / 2, armor, flagTex: flagTexture(flag), seed });
    // 山を囲む織田の各手（11/3 p100）：始まりの所（168, 6）から七十歩より遠い坂本の北と南の山すそに置く。
    //   近くに軽い兵を置くと、寄った時に消える（kaito AF・AA）。山へ登る本人が近づかない所だけにする。
    //   11/4 jin（布陣図 fujin60 hieizan）：坂本の北の八王子山の口に柴田、そのさらに北に丹羽・中川、南（三井寺の方）に佐久間。
    //   11/7 布陣の照らし（fujin60 の距離・一歩＝十メートル）：前は北へ七、八十歩・南へ六十六歩と半分に縮んでいた。
    //   史実の距離（柴田 北へ約1.5km・丹羽と中川 北へ約2.5km・佐久間 南へ約1.5km）の比を保ったまま、遠景の隊を作れる所（始まりから百七十歩の内）に収める（一歩＝十メートルで約0.65倍）。
    yield 1; F.ringArmies = [[186, -104, 'kari', 0x5a4630], [176, -160, 'sujikai', 0x3a3a3e], [178, 108, 'sakuma', 0x4a3524], [150, 92, 'oda', 0x2e2a30]]
      .map(([x, z, f, a], i) => DA(x, z, 26, 12, 220, f, 1571 + i, a));
    // 11/3 p100：坂本の左右に置いた作り物の乱戦（addClash）はやめた（kaito AP9・AF：近くの作り物の大勢対大勢は出さない）。
    // 11/1 点付け（比叡山76：地面が一様で暗い土）：寄せ口の土に踏み跡・ぬかるみ・岩の根の草の斑を混ぜる（共通の stage_dress。物は足さない）。
    dressStage(rt, { at: { x: 156, z: 6, heading: -Math.PI / 2 }, huts: 0, fence: false, flag: false, yagura: false, fire: false, clutter: 0, rocks: 0, radius: 40, wet: 0.5, trodden: 0.9, seed: 1571 });
    // 三井寺の山岡景猶の屋敷に置いた本陣。南の遠景に置き、坂本の先手と分ける。
    // 座標と幕の形は推定。遠い本陣へ任務や開始位置を移さず、登山の筋は保つ。
    yield 1; const headquarters = jinmaku({ heightAt: (x, z) => W.farH(x, z) }, 64, 627, 24, 18, 6, { mon: 'oda', solid: false });
    headquarters.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; o.userData.camBlock = false; } });
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    rt.scene.add(headquarters);
    // 11/5（AV18）：幕の内に信長の旗本が座す。外の塊と同じ遠景の作りを幕の内に収める。
    // 11/7 布陣の照らし：三井寺（園城寺 35.0133,135.8531）は坂本の南約6.3km。前の (90,570) は約600m 北東にずれていた。
    yield 1; DA(64, 627, 14, 8, 40, 'oda', 1574);
    DA(64, 649, 22, 10, 160, 'oda', 1573);

    // ---- P1 山麓：日吉社の鳥居の前の神人と僧兵、里坊の弓 ----
    // 鳥居前の守りは持ち場で応戦する。平地用の回り込み・退却で里坊の裏へ移さない。
    // 開戦25秒の乱戦（10/30）：鳥居前の守りを厚くし、持ち場の前15mの鳥居先まで出し、先手と押し合いが続くように
    yield 1; F.hiyoshiG = yield* kCall(this, 'foe', rt, { name: '日吉社の神人と僧兵', noAI: true, anchor: { x: 151, z: -4 }, facing: Math.PI / 2, width: 7, aggro: 12, morale: 100, noRout: true, fleeDir: { x: -1, z: -0.6 } },
      [...dress([{ type: 'ashigaru', n: 8 }, { type: 'samurai', n: 2, o: { weapon: 'spear' } }], SOHEI), ...dress([{ type: 'ashigaru', n: 4 }], LAY)]);
    yield 1; F.satoboBow = yield* kCall(this, 'foe', rt, { name: '里坊の僧兵（弓）', anchor: { x: 134, z: -5 }, facing: Math.PI / 2, width: 4, aggro: 10, morale: 60, fleeDir: { x: -1, z: -0.3 } }, dress([{ type: 'bow', n: 3 }], SOHEI));

    // 開戦25秒の乱戦（10/30）：参道を下って先手へ打ち掛かる僧兵の一手。鳥居の守りの後から本人の前30〜40mより寄せる（段の進みには数えない）
    // 大軍対大軍（kaito 10/31）：参道の一手は鳥居の守りのすぐ後ろに詰め、開戦から一つの塊で先手へ押し寄せる。
    F.sandoG = yield* kCall(this, 'foe', rt, { name: '参道の僧兵', anchor: { x: 142, z: 1 }, facing: Math.PI / 2, width: 5, seekRange: 6, aggro: 6, morale: 85, fleeDir: { x: -1, z: 0 } },
      dress([{ type: 'ashigaru', n: 7 }], SOHEI));
    // 掛かる時刻は設営からでなく、坂本への下知（p1）から数える。
    yield 1; F.akechi2 = yield* allyGroupK(rt, { faction: 'oda', fixed: true, noRout: true, name: '煙に迷う明智の兵', anchor: { x: 180, z: 7 }, facing: -Math.PI / 2, width: 2, aggro: 10, formation: 'column', colW: 2, order: 'hold', seekRange: 12 },
      dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 9 }], ODA));
    F.akechi2.defMult = 2; F.akechi2.dmgMult = 1;
    F.oda.push(F.akechi2);
    for (const g of F.oda) g.historicalOrders = true;
    // 紙（battle_events_1101 12）の必須の人物：信長・丹羽・柴田・佐久間信盛。坂本に構える各手（頭上に名）。旗は各家（柴田＝雁・丹羽＝筋違い）。
    // 任務の数や段の進みには数えない。坂本の外れで持ち場を守るだけ（少人数・固定）。
    // 11/3 p100：信長は南の三井寺の本陣（幕と旗本の塊）から動かず、前に出さない（kaito AR3）。下知は使番が伝える。
    //   佐久間・柴田・丹羽は、それぞれの手の塊（上の ringArmies）の前に構える。
    yield 1; F.oldGen = yield* kMap([
      // K1749（12/28）：三将の手は遠いので開戦で八人ずつ＝二十四人になっていた。その枠を七将へ割り直す（三将は六人・足す四将は旗の侍と二人。後ろの塊は前のまま）。
      //   供の足し（lord_retinue）は止める（noRetinue）：足した四将にも十五人まで供が付き、山道を下る僧兵が 30→6 に減るのを busho_ba.mjs で見つけた
      //   中川重政＝後に山門領を分けられた五将の一人（丹羽と北の口）／池田恒興＝前夜の軍議で早朝の攻めを説く【伝】／木下藤吉郎＝囲みの一手【伝】／猪飼昇貞＝光秀に付いた堅田衆の頭【推】。出所は docs/fujin/hieizan.md
      ['佐久間信盛', { x: 178, z: 96 }, 'sakuma', 2, 3], ['柴田勝家', { x: 186, z: -92 }, 'kari', 2, 3], ['丹羽長秀', { x: 176, z: -148 }, 'sujikai', 2, 3],
      ['中川重政', { x: 170, z: -122 }, 'oda', 1, 0], ['木下藤吉郎', { x: 166, z: 72 }, 'oda', 1, 0], ['池田恒興', { x: 156, z: 92 }, 'ageha', 1, 0], ['猪飼昇貞', { x: 188, z: -64 }, 'oda', 1, 0],
    ], ([name, at, flag, sn, an]) => {
      // 11/4 jin（AV7・AP16）：馬上の将のまわりに旗本。
      const g = allyGroup(rt, { faction: 'oda', fixed: true, noRout: true, order: 'hold', noRetinue: true, guard: true, guardLeash: 3, name: name + 'の手', anchor: at, facing: -Math.PI / 2, width: 4, aggro: 3, seekRange: 6 },
        [{ type: 'busho', n: 1, o: { name, invuln: true, horse: true, flag } }, { type: 'samurai', n: sn, o: { flag } }, { type: 'ashigaru', n: an, o: { flag } }]);
      g.stay = true;   // K1749：開戦 90 秒に足した将が本人のそば (188,7) へ集まって重なっていた。布陣図の持ち場に立たせる
      return g;
    });
    yield 1; rt.after(1.5, () => { if (!F.ending) rt.say('使番', '殿の下知じゃ。山の衆は浅井・朝倉に与した。坂本から攻め上り、山の堂を焼け', 4); });
    rt.after(10, () => { if (!F.ending && F.step < 3) rt.say('佐久間信盛', '坂本の北口は柴田殿、さらに北は丹羽・中川両殿。南はわし、本坂は明智殿じゃ', 4); });
    yield 1; this.preparePeople(rt);
    yield 1; for (const g of F.foes) placePeople(rt, g);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    rt.world.setTime('day');
    rt.setPhase('brief');
    rt.banner('比叡山の麓・坂本', '鳥居の前の守りを退け、山への道を開く');
    yield 1; rt.obj('main', '日吉社の鳥居へ進み、守りの僧兵を退けよ', 'main');
    rt.obj('civ', '逃げる僧・里の者には刃を向けない', 'side');
    rt.say('明智光秀', maeKatta(rt, 'shiga') ? `宇佐山を守り通した${nm(rt)}か。鳥居の前を抜ける。先手とともに道を開け` : `${nm(rt)}、鳥居の前を抜ける。先手とともに道を開け`, 4);   // 01/01 K1832 ④：前の戦に勝った人にだけ中身を替える（数・出る時は同じ・?k1832m=0 で前）
    rt.after(5, () => { if (!F.ending && F.step < 2) rt.say('明智光秀', '中堂へ向かう。逃げる者は後の手に任せよ。列を保ち、僧兵を退けよ', 4); });
    // 湖岸から三塔を見上げる向きは本人に任せ、開戦直後も視点を動かさない。
    // 11/4 jin：光秀の頭上の印は出さない（行き先の▼と二つにしない。名札は武将の名で足りる）。
    // 任務の「鳥居」と印の「日吉社」が食い違っても、開戦の矢印を鳥居へ向ける。
    let ready = () => {
      rt.marker('hiyoshi', { x: 148, z: -4 }, '鳥居・日吉社', { h: 3, guidePriority: 250 });
      rt.after(6, () => { if (rt.phase === 'brief') this.p1(rt); });
    };
    // 15分の構成：始まりの段（坂本の湖岸）を挟んでから坂本の放火と日吉社へ（hieizan/sakamoto.js）
    //   その間、明智の先手と鉄砲組は鳥居の守りから十四歩東で控える（下知の前に斬り合って減らさない）。下知で元の持ち場へ進む。
    yield 1; if (!rt.G.lord) {
      const held = [F.akechi, F.teppo].filter(Boolean).map((g) => ({ g, anchor: { ...g.anchor }, order: g.order }));
      for (const h of held) {
        yield 1; h.g.anchor = { x: h.anchor.x + 14, z: h.anchor.z }; h.g.order = 'hold';
        for (const u of h.g.units) u.pos.x += 14;
      }
      const go = ready;
      ready = () => { for (const h of held) { h.g.anchor = h.anchor; h.g.order = h.order; } go(); };
    }
    if (rt.G.lord) ready();
    else SAKA.install(rt, { foe: (r, o, l) => this.foe(r, o, l), list: [...dress([{ type: 'ashigaru', n: 6 }, { type: 'samurai', n: 1, o: { weapon: 'spear' } }], SOHEI)],
      vista: { x: VISTA.x, z: VISTA.z, up: VISTA.up }, ready });
  },

  preparePeople(rt) {
    const F = rt.flags;
    // 山道の上から三組・三十人。本道の折れを通して下り、毎コマ兵を作らない。
    F.upperFoes = [8, 13, 18].map((i, k) => {
      const [x, z] = pathById('honzaka').pts[i];
      const g = this.foe(rt, { name: '山道を下る僧兵', anchor: { x, z }, facing: Math.PI / 2, width: 2, aggro: 10, morale: 80, formation: 'column', colW: 2 },
        dress([{ type: 'ashigaru', n: 9 }, { type: 'samurai', n: 1, o: { weapon: 'spear' } }], SOHEI));
      g.order = 'hold';
      // 接近した折れへ二つだけ下る。全組を登り口まで下ろして後尾へ重ねない。
      // 三組とも一つ目の組の持ち場の下（折れ6）まで下り、一つの塊で本人へ寄せる。
      g._downRoad = pts('honzaka', 6 + 2 * k, i - 1).reverse();   // 11/17 ニ三：三組が同じ折れ6で重なって止まった（act bot 86秒 (105,-11)）ので、組ごとに止まる折れを二つずつずらす
      return g;
    });
    // つづら折りの下の道に僧兵、上の折れに弓（上から射る）
    F.sw1 = this.foe(rt, { name: 'つづら折りの僧兵', anchor: { x: 83, z: 9 }, facing: Math.PI / 2, width: 4, aggro: 10, morale: 70, formation: 'yari', fleeDir: { x: -1, z: -0.4 } },
      [...dress([{ type: 'ashigaru', n: 4 }], SOHEI), ...dress([{ type: 'ashigaru', n: 1 }], LAY)]);
    F.sw1Bow = this.foe(rt, { name: '折れの上の僧兵（弓）', anchor: { x: 74, z: -13 }, facing: Math.PI / 2, width: 4, aggro: 12, morale: 60, fleeDir: { x: -1, z: 0 } }, dress([{ type: 'bow', n: 3 }], SOHEI));
    // 中腹の小堂：僧兵・神人・山の衆。指示書の裹頭・薙刀・弓を定義にも明記する。
    F.midG = this.foe(rt, { name: '中腹の小堂の衆', anchor: { x: 42, z: -8 }, facing: Math.PI / 2, width: 6, aggro: 12, morale: 75, fleeDir: { x: -1, z: -0.2 } },
      [...dress([{ type: 'ashigaru', n: 3 }, { type: 'samurai', n: 1, o: { weapon: 'spear' } }], SOHEI), ...dress([{ type: 'ashigaru', n: 2 }], LAY), ...dress([{ type: 'bow', n: 1 }], REM)]);
    // 文殊楼の守り（石段の上）と、門の内の武装した山の衆。鐘が鳴ると集まる
    F.monjuG = this.foe(rt, { name: '文殊楼の僧兵', anchor: { x: -9, z: -6 }, facing: Math.PI / 2, width: 5, aggro: 8, morale: 85, formation: 'yari', fleeDir: { x: -1, z: 0.2 } },
      dress([{ type: 'ashigaru', n: 5 }, { type: 'samurai', n: 1, o: { weapon: 'spear' } }], SOHEI));
    F.monjuBow = this.foe(rt, { name: '文殊楼脇の弓', anchor: { x: -16, z: -11 }, facing: Math.PI / 2, width: 4, aggro: 12, morale: 70, fleeDir: { x: -1, z: -0.2 } }, dress([{ type: 'bow', n: 3 }], SOHEI));
    F.remG = this.foe(rt, { name: '武装した山の衆', anchor: { x: -22, z: -3 }, facing: Math.PI / 2, width: 4, aggro: 8, morale: 90, fleeDir: { x: -1, z: 0.3 } },
      dress([{ type: 'samurai', n: 3, o: { weapon: 'spear' } }, { type: 'bow', n: 1 }], REM));
    F.mudojiG = this.foe(rt, { name: '無動寺谷の伏兵', anchor: { x: 46, z: 20 }, facing: -Math.PI / 2, width: 4, aggro: 14, morale: 70, fleeDir: { x: 0.2, z: 1 } }, dress([{ type: 'ashigaru', n: 4 }, { type: 'bow', n: 2 }], SOHEI));
    F.mudojiG.noAI = true;   // 谷の伏兵は谷で待つ（近づけば aggro で斬り合う）。共通の『一緒に突っ込む』『総がかり』『助け』に本坂へ引き出され、斜面の (80,23) で5人が重なって止まった（11/14 クラウドさ）
    F.saitoG = this.foe(rt, { name: '西塔からの加勢', anchor: { x: -100, z: -31 }, facing: Math.PI / 2, width: 4, aggro: 12, morale: 85, fleeDir: { x: -1, z: -0.3 } },
      [...dress([{ type: 'ashigaru', n: 4 }], SOHEI), ...dress([{ type: 'samurai', n: 2, o: { weapon: 'spear' } }], REM)]);
    this.saitoFoes(rt);
    // 横川までの長い尾根道にも、既存の八人のうち四人を分ける。
    // 人数は増やさず、小集団の抵抗を途中にも置く。配置は遊びの復元。
    this.yokawaFoes(rt);
    // 11/6 fixc1721（kaito 九2）：文殊楼と根本中堂の前の守りは、下の持ち場が崩れても先に逃げ散らない。
    //   その持ち場へ寄せ手が来た時に打って出て、戦って崩れる（p3・中堂の前で noRout を外す）。
    for (const g of [F.monjuG, F.monjuBow, F.remG, F.shakadoG, F.saitoBow2, F.yokawaG]) g.noRout = true;
    for (const [x, z] of [[12, -19], [16, 4]]) {
      const g = this.foe(rt, { name: '杉林の僧兵', anchor: { x, z }, facing: Math.PI / 2, order: 'hold', ambush: true, seekRange: 16, width: 3, aggro: 12, morale: 70, fleeDir: { x: -1, z: 0 } }, dress([{ type: 'ashigaru', n: 3 }], SOHEI));
      F.ambG = (F.ambG || []).concat(g);
    }
  },

  // 西塔の守り（にない堂・釈迦堂・弓）。12/31 iMac JPjoy（K1756-41・docs/specs/k1231_saito.md）：戦の八十秒から共通の総がかりに引き出されて坂の下まで二百m 下り、
  //   二百四十秒には討たれ、六百四十秒に本人が着く西塔に敵が一人も居なかった。無動寺谷・横川の守りと同じく持ち場に留め、本人が東塔に入る時に（百m 先・森の向こう）書いた人数へ組み直す。?k1231sa=0 で前
  saitoFoes(rt, again = false) {
    const F = rt.flags, K = (n) => K1231SA && again ? { capKeep: n, noSleepFar: true } : {};
    // にない堂（常行堂・法華堂）周辺の森の伏せ。東塔より道が狭く、森が深い（25章）
    F.ninaidoG = this.foe(rt, { ...K(5), name: 'にない堂の僧兵', formation: 'yari', anchor: { x: -110, z: -44 }, facing: Math.PI / 2, width: 4, aggro: 11, morale: 78, fleeDir: { x: -1, z: -0.3 } },
      [...dress([{ type: 'ashigaru', n: 4 }], SOHEI), ...dress([{ type: 'samurai', n: 1, o: { weapon: 'spear' } }], SOHEI)]);
    // 釈迦堂の守り（西塔の中心）
    F.shakadoG = this.foe(rt, { ...K(7), name: '西塔・釈迦堂の僧兵', anchor: { x: -124, z: -44 }, facing: Math.PI / 2, width: 5, aggro: 12, morale: 92, formation: 'yari', fleeDir: { x: -1, z: -0.4 } },
      [...dress([{ type: 'ashigaru', n: 5 }, { type: 'samurai', n: 1, o: { weapon: 'spear' } }], SOHEI), ...dress([{ type: 'bow', n: 1 }], REM)]);
    F.saitoBow2 = this.foe(rt, { ...K(2), name: '西塔の弓', anchor: { x: -125, z: -52 }, facing: Math.PI / 2, width: 3, aggro: 11, morale: 65, fleeDir: { x: -1, z: -0.3 } }, dress([{ type: 'bow', n: 2 }], SOHEI));
    if (!K1231SA) return;
    for (const g of [F.ninaidoG, F.shakadoG, F.saitoBow2]) { hieiPin(g, true); if (again) for (const v of g.units) v.keepReal = true; }
    if (again) F.shakadoG.noRout = F.saitoBow2.noRout = true;
  },

  yokawaFoes(rt) {
    const F = rt.flags;
    F.yokawaRoadG = this.foe(rt, { name: '横川への尾根道の僧兵', anchor: { x: -106, z: -124 }, facing: 0, width: 2, aggro: 10, morale: 70, formation: 'column', fleeDir: { x: 0, z: -1 } },
      dress([{ type: 'ashigaru', n: 3 }, { type: 'bow', n: 1 }], SOHEI));
    F.yokawaG = this.foe(rt, { name: '横川中堂の僧兵', anchor: { x: -94, z: -215 }, facing: 0, width: 5, aggro: 12, morale: 90, formation: 'yari', fleeDir: { x: 0, z: -1 } },
      [...dress([{ type: 'ashigaru', n: 2 }, { type: 'samurai', n: 1, o: { weapon: 'spear' } }], SOHEI), ...dress([{ type: 'bow', n: 1 }], SOHEI)]);
  },
  foe: kStep(function* (rt, o, list) {
    // 山道と堂の前に置く守りは、カメラの背後へ振り直さない。
    // 振り直すと坂本では湖際、東塔では根本中堂の当たりの中に出てしまう。
    const g = yield* enemyGroupK(rt, { faction: 'enryakuji', order: 'hold', dmgMult: 1, seekRange: 16, formation: list.every((q) => q.type === 'bow' || q.type === 'gun') ? 'line' : 'column', colW: 2, ...o, fixed: true }, list);
    rt.flags.foes.push(g);
    const lead = g.units.find((u) => u.type === 'samurai');
    if (lead) {
      g._hieiLead = lead;
      // K1749（12/30）：名のある頭（大講堂の正覚院豪盛）は「〜の僧兵頭」に書き換えない（書き換えで戦場から名が消え、比叡山が10人だった）。?k1749hz=0 で前
      if (K1749HZ_OFF || !list.some((q) => q.o?.name && q.o.name === lead.name)) lead.name = /僧兵$/.test(o.name)
        ? o.name.replace(/(?:神人と)?僧兵$/, '僧兵頭')
        : o.name.replace(/の衆$/, '') + 'の僧兵頭';
    }
    return g;
  }),
  // ===== P1 山麓：坂本の里に火がかかる。日吉社の前を抜け、本坂の登り口へ =====
  p1(rt) {
    const F = rt.flags;
    if (F.step >= 1) return;
    F.step = 1; F.stepT = rt.t; F.smokeCall = false; F.t1 = rt.t;
    rt.setPhase('climb');
    rt.unmark('ake');
    // K291：『戦の作法』当てる事1・2、『地図でスッと』共通1・6。
    // 湖岸で山を見ている間に参道の兵を乱戦へ出さず、法螺・太鼓の下知後に打ち掛かる。
    rt.after(7, () => {
      const g = F.sandoG;
      if (!F.ending && !rt.over && F.step === 1 && !gone(g)) { g.order = 'attack'; g.seekRange = 40; g.aggro = 16; }
    });
    rt.after(27, () => { if (!F.ending && !rt.over && !gone(F.hiyoshiG)) F.hiyoshiG.noRout = false; });
    // 11/6 fixc1721（kaito 四6・二4）：坂本への放火が攻めの合図（信長公記）。開戦の時に町の家と里坊から火と黒煙を上げる。
    // 11/10（hiei_spec 11/9「最初の火は主人公がつけない。遠くの一軒→別の方角→煙が増える→使番」）：
    //   開戦の一コマで三軒を焼かず、間を置いて一軒ずつ。大火災にはしない。
    // 11/20 P6（K428）：火は前触れなく立てない。織田勢（本人の側）から火矢が弧を描いて屋根へ飛び、着いてから燃え出す（fire_volley.js）
    const arrows = (id) => {
      const r = F.G.byId[id], p = rt.player.u.pos;
      if (!r || F.ending || rt.over || !Number.isFinite(r.x)) return;
      const d = Math.hypot(p.x - r.x, p.z - r.z) || 1, k = Math.min(1, 24 / d);
      fireVolley(rt, { from: [{ x: r.x + (p.x - r.x) * k, z: r.z + (p.z - r.z) * k }, { x: p.x, z: p.z }], at: [{ x: r.x, z: r.z, h: 3.5 }], n: 5, over: 1.2, max: 0, fromSpread: 10 });
    };
    for (const [s, id] of [[4, 'minka_2'], [14, 'satobo_2'], [24, 'minka_4']]) {
      rt.after(s - 2.2, () => arrows(id));
      rt.after(s, () => { if (!F.ending && F.fire.ignite(id, '坂本への火')) F.fire.tick(0.5); });
    }
    // 408：火の入った家の軒が通りへ崩れて燃える（本人の見下ろしの画面に入る所）
    for (const [s, x, z] of [[6, 152, 10.5], [16, 162, -4.5], [26, 170, 11.5]]) rt.after(s, () => { if (!F.ending) groundFire(rt, x, z, 1.7, false); });
    rt.after(30, () => { if (!F.ending) roadsideFires(rt, [[160, 5], [150, 5], [146, 4], [134, 3], [124, 2]]); });
    rt.after(27.8, () => arrows('hiyoshi_honden'));
    rt.after(28, () => { if (!F.ending && F.step <= 2) rt.say('使番', '火が入りました！', 3); });
    // 11/17 K355 iMac n-kiba（センゴク 7巻）：焼き討ちの突入は信長の鏑矢と陣太鼓が合図。長く抜ける鏑矢の笛を一度、進めの法螺と太鼓の前に鳴らす
    rt.army.playFar('kaburaya', rt.player.u.pos, 0.9);
    hieiOrder(rt, 'susume', 'main', '日吉社の鳥居へ進み、守りの僧兵を退けよ',
      '合図：法螺貝と陣太鼓。前へ進め', '法螺貝と陣太鼓を聞け。先手と鳥居へ進み、道を開け');
    rt.marker('hiyoshi', { x: 148, z: -4 }, () => shrineGuideLabel(rt),
      { h: 2, guidePriority: 250, guideAlways: true, guideNear: 1.2, routeDistance: () => hieiGuideDistance(rt) });
    // 鳥居の手前で長い一列を止めず、参道へ先手を入れる。
    // 山道へ移る時は walk が一列に戻す。兵数や攻撃力は変えない。
    // 開戦25秒の乱戦（10/30）：鳥居前の守りの手前で早く掛かり、本人の前で押し合う
    walk(F.akechi, [[153, 3]], 2.6, (q) => attackFrom(q, 16));
    F.akechi.colW = 2;
    // 供まで先手と同じ鳥居の足元へ詰めず、光秀は通りで後続を指揮する。
    // 登山へ移ると、先手に続く従来の道順へ戻る。
    walk(F.command, [[166, 6], [158, 5]], 2.4, undefined, true);
    walk(F.teppo, [[154, 8], [152, 7]], 2.4);
    rt.after(8, () => {
      // 堅田は北の湖側の遠景。距離を縮めず、煙一本で放火の合図を表す（位置は推定）。
      const W = rt.world;
      W.addSmokeColumn(190, W.farH(190, -520) + 3, -520, { size: 3 });
      F.fireJobs[0].ready = true;
    });
    rt.after(30, () => { if (F.fire.ignite('hiyoshi_honden')) rt.say('足軽', '……日吉の社にまで火を', 3); });
    // 鳥居前の鬨とその札・台詞を、進み太鼓や法螺の余韻に重ねない。
    // 待つ間も兵は戦い、次の持ち場へ移った時は古い声を捨てる。
    const reply = () => {
      if (F.ending || F.step !== 1 || gone(F.hiyoshiG) || !rt.player.u.alive) return;
      const wait = (F.hieiSignalUntil || 0) - rt.t;
      if (wait > 0) { rt.after(wait, reply); return; }
      if (!hieiCry(rt, F.hiyoshiG, 'eshout', 1.1)) return;
      hieiEnemyCue(rt, '鳥居前で敵の鬨。参道を守れ');
      if (F.dangerAt === undefined) rt.say('日吉社の僧兵頭', '鬨を上げよ！　鳥居の前で踏みとどまれ！　里の者を山へ逃がせ！', 3);
    };
    rt.after(10, reply);
  },

  // ===== P2 登山：狭い山道・つづら折り・杉林。小さな抵抗。鐘・叫び・前の煙 =====
  p2(rt) {
    const F = rt.flags;
    if (F.step >= 2) return;
    F.step = 2; F.stepT = rt.t; F.smokeCall = false;
    rt.unmark('hiyoshi');
    rt.banner('本坂', '狭い山道を登る。上から射られるぞ');
    hieiOrder(rt, 'susume', 'main', '本坂の石段を登り、攻め下る僧兵を退けよ',
      '合図：法螺貝と陣太鼓。本坂を登れ', '法螺貝と陣太鼓じゃ。細道を一人ずつ、前を詰めて登れ');
    // 本坂の上に見える煙は山上の二堂の火から来る。登山中から見せ場を作る。
    for (const id of ['konponchudo_1571', 'daikodo_old']) {
      F.fire.ignite(F.G.byId[id], '山上の堂への火');
      const job = F.fireJobs.find((j) => j.id === id); job.done = true;
    }
    for (const [x, z, size] of [[56, -8, 3.6], [8, -16, 4]]) rt.world.addSmokeColumn(x, rt.world.heightAt(x, z) + 8, z, { size });
    // 408：本坂の脇でも道端の小屋・柴が燃え、登る道に火と黒い煙が見える
    roadsideFires(rt, pathById('honzaka').pts);
    F.fire.tick(0.5);
    // 上の三組は接近した時に順に下ろす。先に短い道を下り切って待たせない。
    F.nextDownT = rt.t;
    rt.marker('stairs', P.stairsFoot, () => stairsGuideLabel(rt), { h: 2, guidePriority: 250, guideAlways: true, guideNear: 1.2, routeDistance: () => hieiGuideDistance(rt) });
    // 登り口へ着いた先頭を坂本へ引き返させない。遅れた兵の道順は walk が引き継ぐ。
    walk(F.akechi, pts('honzaka', 0, 19), 2.5, (q) => { q.order = 'hold'; q.aggro = 12; });
    walk(F.akechi2, [[170, 7], [158, 5], [146, 4], [134, 3], ...pts('honzaka')], 2.4);
    walk(F.teppo, [[138, 4], ...pts('honzaka', 0, 12)], 2.4);
    // 11/19 クラウド29（指示書 hiei_spec_1109『山道：上から矢・鉄砲・石・槍・伏兵』・中学生 bot：本坂の登りが約215秒、中ほど (110〜80) は斬る相手の無い列歩きが四十秒）：
    //   本坂の上の折れ二つから僧兵が石を転がす（共通の siege_rocks：『石じゃ！』の合図→帯の影→転がる）。本人がその下の区間にいる間だけ、一か所三つまで
    if (!F.rocks) F.rocks = makeRockTraps(rt, { posts: [
      { id: 'hz1', team: 1, stock: 3, interval: [14, 22], lane: [[56, -2], [64, 0], [69, -5], [73, -13], [77, -9]],
        active: () => F.step === 2 && !F.ending && rt.player.u.alive && rt.player.u.pos.x > 70 && rt.player.u.pos.x < 112 },
      { id: 'hz2', team: 1, stock: 3, interval: [14, 22], lane: [[22, -4], [30, -6], [40, -4], [48, -4], [56, -2]],
        active: () => F.step === 2 && !F.ending && rt.player.u.alive && rt.player.u.pos.x > 40 && rt.player.u.pos.x < 72 },
    ] });
    // 無動寺谷への分かれ道（別ルート・退き道・伏兵の谷）：本道を外れて谷へ下りれば、僧兵の伏兵が待つ
    // 11/4 jin：谷への分かれ道の印は出さない（印は行き先の▼一つだけ）。
    rt.after(14, () => {
      if (F.ending || rt.over || F.dangerAt !== undefined || F.step !== 2 || !rt.player.u.alive) return;
      rt.say('明智光秀', near(rt.player.u, P.stairsFoot, 9)
        ? !guardedRoad(rt, P.stairsFoot) ? '石段の下の敵を退けよ。味方と槍を揃えよ' : '石段の下を守れ。後ろの列と合流するぞ'
        : '谷へ下るな。道の印に沿って石段へ進め', 4);
    });
  },

  // 中腹の平場に着いた：東塔の鐘が鳴り、前に煙が上がる（東谷に火が上がる）
  bellTodo(rt) {
    const F = rt.flags;
    if (F.bell1) return;
    F.bell1 = true;
    const rang = hieiAlarm(rt, F.G.byId.todo_shoro);
    if (rang) { F.bell1At = rt.t; F.bell1Until = F.hieiSignalUntil; }
    hieiEnemyCue(rt, rang ? '東塔の早鐘。僧兵が門へ集まる' : '東塔の僧兵が門へ集まる');
    rt.say('明智光秀', rang ? '早鐘じゃ。文殊楼の僧兵に備えよ。列を離れるな' : '鐘楼は焼け落ちた。文殊楼の僧兵に備えよ。列を離れるな', 4);
    rt.banner(rang ? '東塔の鐘が鳴る' : '東塔の守りが集まる', '山の上の僧兵が集まってくる');
    // 文殊楼の鬨は p3 の応答で鳴らす。ここで重ねると早鐘が聞き取れない。
    for (const g of [F.monjuG, F.monjuBow, F.remG]) if (g) { g.aggro = 13; g.morale = Math.min(100, g.morale + 10); }
  },

  // 杉林の伏せ：狭い道の両側の木の間から
  ambush(rt) {
    const F = rt.flags;
    if (F.amb) return;
    F.amb = true;
    // 実際に出てきた伏兵の位置から一声。両側の声を同時に重ねない。
    let caller = null, distance = Infinity;
    for (const g of F.ambG) if (!gone(g)) {
      attackFrom(g, 16);
      const voice = hieiCaller(g);
      if (!voice) continue;
      const at = voice.pos, d = rt.distTo(at);
      if (d < distance) { caller = at; distance = d; }
    }
    if (!caller) return;
    hieiVoice(rt, 'eshout', caller, 1.4);
    hieiEnemyCue(rt, '杉林で鬨の声。伏兵が出る');
    rt.bark('杉林の鬨の声じゃ。伏兵が出た！　味方と槍を揃えよ', true);
  },

  // ===== P3 文殊楼：石段の上の楼門。ここで初めて東塔の大伽藍が見える =====
  p3(rt) {
    const F = rt.flags;
    if (F.step >= 3) return;
    rt.unmark('mudoji');
    F.step = 3; F.stepT = rt.t; F.smokeCall = false;
    rt.unmark('stairs');
    this.bellTodo(rt);
    rt.banner('文殊楼', '石段の上の楼門。東塔の入口');
    // 石段でも本人が向けた視点を保ち、戦っている途中にカメラを回さない。
    // 早鐘の六打と余韻を聞いてから味方の合図を返す。兵の寄せは待たせない。
    const signalDelay = Math.max(0, (F.hieiSignalUntil || 0) - rt.t);
    const orderNo = F.hieiOrderNo;
    if (signalDelay > 0 && F.dangerAt === undefined) {
      // 鐘楼が落ちて鳴らなかった時や、早鐘を聞き終えた後は、
      // 別の合図の余韻待ちを「寺の早鐘」と表示しない。
      const bellPending = rt.t < (F.bell1Until || 0);
      rt.obj('main', bellPending
        ? '文殊楼の門前で槍を揃えよ。早打ちで僧兵へかかれ'
        : '文殊楼の門前で槍を揃えよ。法螺と太鼓の早打ちでかかれ', 'main', true);
      if (bellPending) hieiEnemyCue(rt, '東塔の早鐘。僧兵が門へ集まる');
    }
    const charge = () => {
      if (F.ending || rt.over || F.dangerAt !== undefined || F.step !== 3 || F.hieiOrderNo !== orderNo || !rt.player.u.alive) return;
      hieiOrder(rt, 'kakari', 'main', '文殊楼を抜け、燃える堂の間の山道へ進め',
        '合図：法螺貝と陣太鼓の早打ち、その後の味方の鬨。懸かれ', '太鼓の早打ちじゃ。槍を揃え、味方の鬨に続いて文殊楼へ懸かれ！');
      // 11/6 fixc1721（kaito 九2）：目標に書いた文殊楼の僧兵は、門の前へ打って出て本当に槍を合わせる。
      for (const g of [F.monjuG, F.remG]) if (!gone(g)) { attackFrom(g, 16); g.aggro = 16; g.noRout = true; }
      // 門前の守りは、時間だけで背を向けず、実際に打ち破られるまで残る。
    };
    if (signalDelay > 0) rt.after(signalDelay, charge);
    else charge();
    rt.marker('monju', P.monjuro, () => rallyGuideLabel(rt, P.monjuro, 6, '門の前', '文殊楼へ・道なり'), { h: 2, guidePriority: 250, guideAlways: true, guideNear: 1.2, routeDistance: () => hieiGuideDistance(rt) });
    walk(F.akechi, pts('honzaka', 19, 22), 2.5, (q) => attackFrom(q, 30));
    walk(F.teppo, [...pts('honzaka', 12, 18)], 2.4, (q) => { q.order = 'hold'; q.anchor = { x: 6, z: -10 }; });
    rt.after(6, () => { if (!F.ending) F.fireJobs[1].ready = true; });
    // 味方の突撃の合図と鬨を先に聞かせ、守り手が残る時だけ門から応じる。
    const reply = () => {
      if (F.ending || F.step !== 3 || gone(F.monjuG) || !rt.player.u.alive) return;
      const wait = (F.hieiSignalUntil || 0) - rt.t;
      if (wait > 0) { rt.after(wait, reply); return; }
      if (!hieiCry(rt, F.monjuG, 'eshout', 1.1)) return;
      hieiEnemyCue(rt, '文殊楼で敵の鬨。石段を守れ');
      const shoro = F.G.byId.todo_shoro;
      // 退き始めた味方の下知を、遅れて届く敵の集合の声と取り違えさせない。
      if (F.dangerAt === undefined) {
        rt.say('文殊楼の僧兵頭', shoro && shoro.state !== 2
          ? '鬨を上げよ！　鐘を聞いた者は門へ！　この石段を渡すな！'
          : '鬨を上げよ！　門へ集まれ！　この石段を渡すな！', 3);
      } else {
        rt.bark('文殊楼から敵の鬨じゃ！　味方の退き太鼓に従い、来た道へ下がれ！', true);
      }
    };
    rt.after(signalDelay + 11, reply);
  },

  // ===== P4 根本中堂の周り：燃える堂の間を掃討。逃げ惑う人々と煙に混乱する味方 =====
  p4(rt) {
    const F = rt.flags;
    if (F.step >= 4) return;
    F.step = 4; F.stepT = rt.t; F.smokeCall = false;
    if (K1231SA) {
      for (const g of [F.ninaidoG, F.shakadoG, F.saitoBow2]) for (const v of [...(g?.units || [])]) if (v.alive && !v.gone && !near(v, rt.player.u.pos, 60)) try { rt.army.despawn(v); } catch (e) { /* 外せなければそのまま */ }
      this.saitoFoes(rt, true);
    }
    // 11/18 クラウド k365-cloud-13（874×402 の写真 280秒：「燃える根本中堂の前へ」で中堂の正面に立っても、火は棟と横の窓だけで画面に入らなかった）：
    //   庭（中堂の前）に向いた側の軒の二隅にも火を一度だけ足す（共通の火・煙は足さない）
    { const r = F.G?.byId?.konponchudo_1571;
      if (r && !F.chudoFrontFire) {
        F.chudoFrontFire = true;
        const c = Math.cos(r.rot || 0), sn = Math.sin(r.rot || 0), hw = Math.min(r.w / 2 - 1, 4.5), hd = r.d / 2 + .3;
        const pts = [[-hw, hd], [hw, hd], [-hw, -hd], [hw, -hd]].map(([lx, lz]) => ({ x: r.x + lx * c + lz * sn, z: r.z - lx * sn + lz * c }));
        pts.sort((a, b) => Math.hypot(a.x - P.court.x, a.z - P.court.z) - Math.hypot(b.x - P.court.x, b.z - P.court.z));
        for (const q of pts.slice(0, 2)) rt.world.addFire(q.x, q.z, { size: 2.6, h: 3.2, smoke: false });
      } }
    this.roadOpened(rt, 'monjuHand', '文殊楼の道を開いた', '道が開いた。先手と根本中堂の前へ進め');
    rt.unmark('monju');
    rt.banner('東塔へ入る', '根本中堂の火。堂の間を逃げる人々');
    hieiOrder(rt, 'susume', 'main', '根本中堂の前へ進み、槍を向ける僧兵を退けよ',
      '合図：法螺貝と陣太鼓。中堂前へ進め', '進み太鼓じゃ。火を避けて門を抜け、中堂前で先手と並べ。逃げる者は追うな');
    rt.objProgress('main', '根本中堂の前へ');
    rt.marker('court', P.court, () => rallyGuideLabel(rt, P.court, 9, '中堂の前', '根本中堂の前へ・道なり'), { h: 2, guidePriority: 250, guideAlways: true, guideNear: 1.2, routeDistance: () => hieiGuideDistance(rt) });
    walk(F.akechi, pts('todo', 0, 3), 2.5, (q) => attackFrom(q, 30));
    walk(F.teppo, pts('honzaka', 18, 22), 2.4, (q) => { q.order = 'hold'; q.anchor = { x: -18, z: -8 }; });
    // 11/13 K109-8（kaito「境内で行き止まり」）：文殊楼脇の弓は門の北の脇壁の奥（-18,-14）に残り、門の内の本人を撃ち続けた。
    //   act bot は門の内（-13,-7）で800秒止まった。門を抜けたら北谷への分かれ道から本道へ打って出て、斬り合える所で戦う。
    if (!hieiDefeated(F.monjuBow)) walk(F.monjuBow, [[-21.5, -11], [-21.5, -6]], 2.4, (q) => attackFrom(q, 16));
    // 煙で道を見失った味方。救い出しの任務にはしない
    walk(F.akechi2, [...pts('todo', 0, 1), [-21.5, -5.5], [-21.5, -11], ...pts('todo_n', 1, 2)], 2.3);
    F.lostT = rt.t + 8; F.lostN = 0;
    rt.after(8, () => { if (!F.ending) F.fireJobs[2].ready = true; });
    // 11/6 fix4：後ろの隊の行き先を選ぶ札はやめた（選ぶ画面は足さない。台詞の「本人の組」も遊びの言葉だった）。
  },

  courtDefenders(rt) {
    const F = rt.flags;
    // 中堂の戸口から打って出る。本人の到着前に味方だけで守りを消さない。
    // 関所（11/10）：共通の「見える所に湧かせない」で、守りの半ばが六十歩西の西塔の道（-99,-26）へずらされて動けず、
    //   中堂前の段が十分止まっていた。戸口から打って出る守りなので、この三組は持ち場に出す（noGuard）。
    // 鐘で堂に集まった守り。
    F.chudoG = this.foe(rt, { name: '根本中堂の前の僧兵', noGuard: true, formation: 'yari', anchor: K1756HC ? { x: -122, z: -27 } : { x: -40, z: -7 }, facing: Math.PI / 2, width: 6, aggro: 12, morale: 95, fleeDir: { x: -1, z: -0.4 } },
      dress([{ type: 'samurai', n: 1, o: { weapon: 'spear' } }, { type: 'ashigaru', n: 6 }], SOHEI));
    F.courtBow = this.foe(rt, { name: '廻廊の弓', noGuard: true, anchor: K1756HC ? { x: -124, z: -34 } : { x: -36, z: -10 }, facing: Math.PI / 2, width: 4, aggro: 12, morale: 70, fleeDir: { x: -1, z: -0.4 } }, dress([{ type: 'bow', n: 3 }], SOHEI));
    F.kodoG = this.foe(rt, { name: '大講堂の僧兵', noGuard: true, anchor: { x: -46, z: -27 }, facing: Math.PI / 2, width: 6, aggro: 10, morale: 85, fleeDir: { x: -1, z: -0.6 } },
      // K1749（12/28）：大講堂の衆の頭は正覚院豪盛（焼き討ちを逃れて武田を頼る＝討たれず手傷で退く survives。段の条件には数えない組）。名の無い一人と替える
      [...dress([{ type: 'ashigaru', n: 4 }, { type: 'samurai', n: 1, o: { name: '正覚院豪盛', weapon: 'spear' } }], SOHEI), ...dress([{ type: 'ashigaru', n: 2 }], LAY)]);
    for (const g of [F.chudoG, F.courtBow, F.kodoG]) g.noRout = true;
    if (K1756O1) for (const g of [F.chudoG, F.courtBow]) g._k1756Hold = true;   // 12/28 K1756-71：本人の手柄が付くまで崩れさせず、残り二人は本人に残す
    // 12/23 Kaito（本編65戦の通し）：端の群れから歩かせる共通の手（spawn_hide）がこの三組を四十〜二百m 先へ移し、歩いて来る間に味方に討たれ、
    //   残った一人が山へ流れて本人の一撃の条件が果たせず、中堂前の段が千秒止まった。戸口から打って出る守りはその場に出す（popOk）。?k1223hc=0 で前
    if (!/[?&]k1223hc=0(&|$)/.test(globalThis.location?.search || '')) for (const g of [F.chudoG, F.courtBow, F.kodoG]) g.popOk = true;
    if (K1756HC) {
      F.chudoG.formation = 'column';
      walk(F.chudoG, hieiCourtWay(), 3.2, (q) => attackFrom(q, 16));
      walk(F.courtBow, [[-122, -27], ...hieiCourtWay()], 3.2, (q) => attackFrom(q, 16));
    }
    F.courtGuard = F.chudoG.units.find(hieiReady);
    if (F.courtGuard) F.chudoG.focus = rt.player.u;
  },

  // 西塔の鐘：別の地区が警戒し、西塔から加勢が来る（P5 の入口）
  bellSaito(rt) {
    const F = rt.flags;
    if (F.bell2) return;
    F.bell2 = true; F.westT = rt.t;
    walk(F.akechi, [[-30, -5], [-24, -5], [-21.5, -5.5], [-21.5, -11], ...pts('todo_n', 1), ...pts('saito', 1, 4)], 2.3);
    walk(F.teppo, [[-17, -6], [-21.5, -5.5], [-21.5, -11], ...pts('todo_n', 1), ...pts('saito', 1, 4)], 2.2);
    rt.banner('西塔の加勢が来る', '西の山道から加勢が来る');
    rt.unmark('court');
    // K835 の19番（任務と中身の不一致）：西の山道の僧兵が前の段で皆いなくなっていた回は「破れ」と言わない（?k835t=0 で前）
    rt.obj('main', K835T && !F.saitoG?.units.some(hieiReady) ? '東塔を抜け、西塔への山道を進め' : '東塔を抜け、西塔への山道の僧兵を破れ', 'main');
    hieiEnemyCue(rt, '西の山道から敵の加勢');
    rt.marker('west', P.westGate, () => rallyGuideLabel(rt, P.westGate, 12, '西の道の入口', '西塔への山道・道なり'), { h: 2, guidePriority: 250, guideAlways: true, guideNear: 1.2, routeDistance: () => hieiGuideDistance(rt) });
    walk(F.saitoG, [[-96, -30], [-86, -27], [-76, -21]], 2.6, (q) => attackFrom(q, 28));
    // 早鐘の六打と余韻の後に応じる。鐘楼が失われていれば従来の間で呼ぶ。
    const reply = () => {
      if (F.ending || rt.over || F.step !== 4 || gone(F.saitoG) || !rt.player.u.alive) return;
      const wait = (F.hieiSignalUntil || 0) - rt.t;
      if (wait > 0) { rt.after(wait, reply); return; }
      if (!hieiCry(rt, F.saitoG, 'eshout', 1.1)) return;
      hieiEnemyCue(rt, '西の山道で鬨の声。加勢が来る');
      if (F.dangerAt === undefined) rt.say('西塔の僧兵頭', '鬨を上げよ！　西塔へは通さぬ。山道の敵を押し返せ！', 3);
    };
    // 加勢の進軍は止めず、早鐘とその説明だけ直前の法螺・太鼓の余韻を待つ。
    // 待つ間に西塔へ進んだり退き始めたら、古い警報で新しい下知を覆わない。
    const alarm = () => {
      if (F.ending || rt.over || F.step !== 4 || F.dangerAt !== undefined || !rt.player.u.alive) return;
      const wait = (F.hieiSignalUntil || 0) - rt.t;
      if (wait > 0) { rt.after(wait, alarm); return; }
      const rang = hieiAlarm(rt, F.G.byId.saito_shoro);
      if (rang) rt.banner('西塔の鐘が鳴る', '西の山道から加勢が来る');
      hieiEnemyCue(rt, rang ? '西塔の早鐘。西から加勢が来る' : '西の山道から敵の加勢');
      rt.say('明智光秀', rang ? '西塔の早鐘じゃ。西から加勢が来る！　道の入口を押さえ、後ろの列を通せ' : '西から加勢が来る！　道の入口を押さえ、後ろの列を通せ', 4);
      rt.after(rang ? 7.5 : 6, reply);
    };
    alarm();
  },

  // ===== P6 西塔：浄土院を抜け、にない堂の森を経て釈迦堂へ。密林・建物間の狭い戦い（19〜25章） =====
  p6(rt) {
    const F = rt.flags;
    if (F.step >= 5) return;
    F.step = 5; F.stepT = rt.t; F.smokeCall = false;
    this.roadOpened(rt, 'westHand', '西塔へ続く道を開いた', '道が開いた。浄土院の脇から釈迦堂の前へ進め');
    rt.unmark('west');
    rt.banner('西塔へ', '東塔の火が風に乗り、山全体へ広がる');
    F.fire.ignite('shakado_old', '西塔への火');
    // 山全体に火が広がる（紙 12）：東塔・西塔・横川の遠い堂から火と煙を上げる（一度だけ・数は少なく）
    if (!F.mtnFire) {
      F.mtnFire = true; for (const [x, z] of [[-140, 30], [-120, 90], [-60, -40]]) rt.world.addFire(x, z, { size: 2.4 });
      // 11/16 K109 iMac n-kwatch（kaito 11/9 ⑪「火をもっと広げる」）：光秀が「東塔も西塔も燃えておる」と言う時、本当に燃えている堂は二つ（根本中堂・大講堂）と
      //   遠い火の点三つだけだった（描かずに数えた 270秒）。坊（sobo）は重さのため燃えない作り（noBurn）なので、同じ軽い遠い火を山の坊の固まり六か所に足す
      //   （西谷・西塔の坊・北谷・横川の谷・古賀谷・西塔の南の谷。一度だけ・燃える堂の数と形は変えない）
      for (const [x, z] of [[-85, 3], [-145, -30], [-55, -50], [-90, -250], [-72, -205], [-170, -70]]) rt.world.addFire(x, z, { size: 3.2, blackSmoke: true });   // 霧の向こうでも読めるよう黒い煙の柱を立てる
    }
    rt.after(3, () => { if (!F.ending) rt.say('明智光秀', '東塔も西塔も火の中じゃ。煙で列を見失うな', 4); });
    // K835 の19番：釈迦堂の前（35m 内）に僧兵がもういない回は「退けよ」と言わない（?k835t=0 で前）
    const shakaHeld = !K835T || F.shakadoG?.units.some((u) => hieiReady(u) && Math.hypot(u.pos.x - P.saito.x, u.pos.z - P.saito.z) < 35);
    hieiOrder(rt, 'susume', 'main', shakaHeld ? '浄土院を荒らさず抜け、西塔の釈迦堂の僧兵を退けよ' : '浄土院を荒らさず抜け、西塔の釈迦堂の前へ進め',
      '合図：法螺貝と陣太鼓。西塔へ進め', '進み太鼓じゃ。浄土院を荒らすな。脇道から釈迦堂の前へ進め');
    rt.marker('west', P.saito, () => rallyGuideLabel(rt, P.saito, 12, '釈迦堂の前', '釈迦堂の前へ・道なり'), { h: 2, guidePriority: 250, guideAlways: true, routeDistance: () => hieiGuideDistance(rt) });
    F.jodoinShown = false;
    walk(F.akechi, pts('saito', 4), 2.3, (q) => attackFrom(q, 24));
    hieiAddLater(rt, '西塔へ続く織田の新手', pts('saito', 4), HIEI_COURT_WEST);
    walk(F.teppo, pts('saito', 4, 7), 2.1);
    rt.after(16, () => { if (!F.ending && F.step === 5) rt.bark(rallyProgress(rt, P.saito, 12, '釈迦堂の前', '印に沿って釈迦堂へ進め')); });
  },

  // ===== P7 横川：西塔からさらに北へ長い山道。横川中堂への山道を掃討する（26〜32章） =====
  p7(rt) {
    const F = rt.flags;
    if (F.step >= 6) return;
    F.step = 6; F.stepT = rt.t; F.smokeCall = false;
    rt.unmark('shakado'); rt.unmark('jodoin'); rt.unmark('west');
    rt.banner('横川へ', '長い山道の先、北の山中へ入る');
    F.fire.ignite('yokawa_chudo_1571', '横川への火');
    hieiOrder(rt, 'susume', 'main', '逃げる人々を追わず、横川中堂の僧兵を退けよ',
      '合図：法螺貝と陣太鼓。北の尾根道を進め', '法螺と太鼓じゃ。北の尾根道から横川へ進め。逃げる者は追わず、後の隊に道を引き継ぐ');
    rt.marker('yokawa', P.yokawa, () => rallyGuideLabel(rt, P.yokawa, 12, '横川中堂の前', '横川中堂の前へ・道なり'), { h: 2, guidePriority: 250, guideAlways: true, routeDistance: () => hieiGuideDistance(rt) });
    // K109：横川の八人は、麓や東塔の戦いの間に共通の総がかり・助けに引き出されて百m 余り先の谷へ下り、遠い兵の間引きでも外れ、
    //   着いた時の最後の段に相手がいなかった（描かずの通し 7回とも 0〜2人）。木下の手と同じく、この段の始めに霧の先の持ち場へ組み直す。
    //   人数は元の作りの八人のまま。前の残りは、本人から六十m より遠い者を外す
    if (K109OI) {
      for (const g of [F.yokawaRoadG, F.yokawaG]) for (const v of [...(g?.units || [])]) if (v.alive && !v.gone && !near(v, rt.player.u.pos, 60)) try { rt.army.despawn(v); } catch (e) { /* 外せなければそのまま */ }
      this.yokawaFoes(rt);
      F.yokawaG.noRout = true;
      for (const g of [F.yokawaRoadG, F.yokawaG]) { hieiPin(g, true); for (const v of g.units) v.keepReal = true; }
    }
    walk(F.akechi, pts('yokawa'), 2.2, (q) => attackFrom(q, 24));
    hieiAddLater(rt, '横川へ続く織田の新手', pts('yokawa'), pts('saito', 4));
    // 11/19 クラウド29（中学生 bot 3回：横川の段が123〜184秒・一戦653〜759秒。西塔の釈迦堂から尾根道の守りまで八十m、敵の居ない山道を歩くだけの間が続いた）：
    //   段の合図の後、本人が釈迦堂の辺りに居て十五歩内に敵がいなければ、暗転の間に尾根道の守りの二十m 手前（-110,-104）へ本人と組を進める
    rt.after(7, () => {
      const pu = rt.player.u;
      if (F.ending || rt.over || F.step !== 6 || !pu.alive || F.dangerAt !== undefined) return;
      if (Math.hypot(pu.pos.x + 110, pu.pos.z + 104) < 40 || rt.army.nearestEnemy(pu, 15)) return;
      rt.cutT = rt.t; rt.scene.visible = false; rt.after(0.6, () => { rt.scene.visible = true; }, true);
      const put = (o, x, z) => { o.target = null; o.atk = null; o.swing = null; o.bind = null; o.moveTo = null; o.aiT = 0; o.pos.set(x, rt.world.heightAt(x, z), z); if (o.vel) o.vel.x = o.vel.y = o.vel.z = 0; if (o.mesh) o.mesh.position.copy(o.pos); };
      put(pu, -110, -104);
      let k = 0; for (const g of rt.squadGroups || []) for (const v of g.units) if (v.alive && !v.gone && !v.isPlayer) { k++; put(v, -110 + ((k % 3) - 1) * 1.4, -98 + Math.floor(k / 3) * 1.4); }
      rt.say('明智光秀', '尾根道を進め。横川の守りを破れ', 3);
    });
    // 11/17 K355（漫画の手がかり：信長協奏曲・信長の忍びの焼き討ち）：山は三方から囲まれ、横川の奥（北）には木下藤吉郎の手が伏せて、逃げる者を討った。
    //   横川中堂の先、北の尾根の口に木下の手を置く（本人の行き先は変えない・人数は推定。兵は少なく、遠くに旗だけ見える）。
    if (!F.kinoshita) {
      const at = { x: P.yokawa.x - 6, z: P.yokawa.z - 16 };   // 地面の端（±240）の内
      F.kinoshita = allyGroup(rt, { faction: 'oda', fixed: true, noRout: true, order: 'hold', name: '木下藤吉郎の手', anchor: at, facing: 0, width: 4, aggro: 8, seekRange: 14 },
        [{ type: 'busho', n: 1, o: { name: '木下藤吉郎', invuln: true, horse: true } }, { type: 'samurai', n: 1 }, { type: 'ashigaru', n: 5 }]);
      if (K109OI) hieiKinoshitaWait(F, true);
      rt.after(6, () => { if (!F.ending && F.step === 6) rt.say('使番', '横川の奥の尾根には木下殿の手が伏せておる。山を逃げる者はそちらが受ける', 4); });
    }
  },

  // 開いた道へ既存の味方が進む時だけ、本人と配下の働きを記録する。
  // 守りを倒すたびに台詞を積まず、戦功と士気の変化を山場の突破に揃える。
  roadOpened(rt, hand, label, line) {
    const F = rt.flags;
    if (!F[hand] || F[hand + 'Done']) return;
    F[hand + 'Done'] = true;
    // この場の光秀の声が褒め言葉も兼ねる。共通の褒め言葉を重ねない。
    rt.praiseT = rt.t;
    rt.award((t) => t.side.push(label), label);
    for (const g of F.oda) if (!gone(g)) g.morale = Math.min(100, g.morale + 8);
    rt.say('明智光秀', `${nm(rt)}、${line}`, 4);
  },

  win(rt, why) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    rt.setPhase('end');
    rt.unmark('retreat'); F.retreatPoint = null;
    rt.unmark('mudoji');
    for (const id of ['hiei-exit', 'hiyoshi', 'trail', 'stairs', 'monju', 'court', 'kodo', 'chudoG', 'west', 'jodoin', 'shakado', 'yokawa', 'valley']) rt.unmark(id);
    rt.objDone('main');
    if (!F.civHurt) {
      rt.objDone('civ');
      rt.award((t) => t.side.push('非戦の者を討たなかった'), '逃げる者を追わず、務めを終えた');
    }
    rt.objRemove('danger');
    rt.objRemove('hiei-wound'); F.woundTask = false;
    rt.tracker.main = true;
    rt.award((t) => { t.main = true; t.special = { label: '燃える山道を掃討した', pts: 22 }; }, '任務達成・山道を掃討した');
    rt.banner('任務を果たした', why || '燃える山道の掃討を終え、味方が後を引き継いだ');
    // 戦闘中に待ち列へ入った声を終幕へ持ち越さず、引き継ぎと語りの間を空ける。
    rt._sayGate = rt.t;
    rt.hud.subQ.length = 0; rt.hud.subT = 0;
    let closingTail = 9;
    const closingWait = hieiOrder(rt, 'nobiki', 'withdraw', '後の隊へ道を引き継ぎ、仲間と坂本へ戻れ',
      '合図：法螺貝と退き太鼓。組をまとめて帰れ', `${nm(rt)}、退き太鼓じゃ。道は後の隊へ引き継ぐ。組をまとめ、坂本へ戻れ`, () => {
        // 実際に鳴らした伝令の距離と余韻に合わせ、語りと終幕も後ろへ送る。
        closingTail = Math.max(9, (F.hieiSignalUntil || rt.t) - rt.t);
        rt.after(closingTail, () => rt.say('語り', '信長公記は、八王子山へ逃れた僧や里の人々も、多くが命を落としたと記す', 5));
        rt.after(closingTail + 5.5, () => rt.say('語り', '焼き討ちの後、光秀は志賀郡を与えられた。次は東へ。武田信玄が動き出す', 5));
        if (rt.over) rt.endT = Math.max(rt.endT, closingTail + 11);
      });
    rt.player.u.invuln = true;
    rt.finish({ scriptedEnd: true }, closingWait + closingTail + 11);
  },

  lose(rt) {
    if (!rt.canFailMission()) return;
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true; rt.setPhase('end');
    for (const id of ['hiei-exit', 'mudoji', 'hiyoshi', 'trail', 'stairs', 'monju', 'court', 'kodo', 'chudoG', 'west', 'jodoin', 'shakado', 'yokawa', 'valley']) rt.unmark(id);
    rt.objRemove('civ');
    rt.objRemove('danger');
    rt.objRemove('hiei-wound'); F.woundTask = false;
    rt.objFail('main'); rt.tracker.main = false;
    rt.banner('山道を押し通せず', `明智の手の戦える者が五分の一を割った（${F.lossAlive}人／${F.lossInitial}人）。坂本へ退く`);
    rt._sayGate = rt.t;
    rt.hud.subQ.length = 0; rt.hud.subT = 0;
    hieiOrder(rt, 'nobiki', 'withdraw', '組をまとめ、来た山道を坂本へ戻れ',
      '合図：法螺貝と退き太鼓。退け', '退き太鼓じゃ。先手が持たぬ。組を離さず、来た山道を下がれ');
    // その段の短い道筋だけでなく、坂本までつながる道を戻す。
    // 各隊の位置から折れを選び、登りの残りの下知は捨てる。
    const back = retreatPath(rt.player.u.pos);
    rt.marker('retreat', { x: back[1][0], z: back[1][1] }, '来た山道へ退く', { h: 3 });
    for (const g of new Set([...F.oda, ...rt.squadGroups])) if (!gone(g)) {
      g.retreatOnly = true;
      walk(g, retreatPath(g.anchor), 2.2, null, true);
      for (const u of g.units) if (u.alive && !u.fleeing && !u.gone) {
        u.target = null; u.watch = null; u.aiT = 0;
      }
    }
    // 遠い伝令から届く退き太鼓も、最後の鉦まで聞いてから閉じる。
    const retreatTail = Math.max(9.5, (F.hieiSignalUntil || rt.t) - rt.t + 0.5);
    rt.player.u.invuln = true; rt.finish({ scriptedEnd: true, retreatSignalHandled: true, failureReason: `明智の手の戦える者が五分の一を割った（${F.lossAlive}人／${F.lossInitial}人）` }, retreatTail);
  },

  update(rt, dt) {
    const F = rt.flags;
    // 12/26：坂本の初めの段の途中で閉じて「途中から続ける」と、段0の続け方が戦の段を 'battle' にするので、下知（p1）の条件（'brief'）が揃わず、
    //   里坊の僧兵を退けても「日吉社の鳥居へ進み」のまま進まなかった。集まりの段へ戻す（?g1226od=0 で前）
    if (G1226OD && rt.resumedFrom === '@start' && !rt._odBrief) { rt._odBrief = true; if (rt.phase === 'battle' && !F.step) rt.setPhase('brief'); }
    // 11/30 クラウドか（K659）：携帯 mem_budget --mobile 300秒で山 273（0〜125秒と235秒に上限250 越え）。大河内・手取川と同じく、本人とカメラから遠く待つ名の無い組から上限まで外す（パソコンは動かない）
    tedoMemCap(rt, dt, realCapOf(rt.def));
    hieiClock = rt.t; hieiWho = rt.player.u;
    if ((F._strandT || 0) <= rt.t) { F._strandT = rt.t + 2; hieiDropStrandedFoes(rt); hieiFarCatchUp(rt); }
    // 11/19 クラウド29（中学生 bot POSLOG：文殊楼の段で本人が中庭の端 (-34,-27) に挟まり、『歩いて来た道へ戻る』の印が一歩先なのに八十秒動けず、
    //   戻りの案内の間は段も進まなかった・一戦942秒）：道へ戻る案内（_gHold・guideReturn）が出たまま本人が二十秒で一・五歩も動けなければ、
    //   十二歩内の歩ける道の上へそっと置き直す（敵の基壇下ろしと同じ探し方）
    { const pu = rt.player.u;
      if (pu?.alive && !F.ending && (F._gHold || F.guideReturn?.active)) {
        const k = F._pStuck;
        if (!k || Math.hypot(pu.pos.x - k.x, pu.pos.z - k.z) > 1.5) F._pStuck = { x: pu.pos.x, z: pu.pos.z, t: rt.t };
        else if (rt.t - k.t > 20) {
          let spot = null;
          for (let r = 2; r <= 12 && !spot; r += 1.5) for (let i = 0; i < 12; i++) {
            const a = i * Math.PI / 6, x = pu.pos.x + Math.sin(a) * r, z = pu.pos.z + Math.cos(a) * r;
            if (!outdoorBlocked(rt, x, z) && rt.world.onRoad(x, z) && Math.abs(rt.world.heightAt(x, z) - pu.pos.y) < 2.5) { spot = { x, z }; break; }
          }
          F._pStuck = null;
          if (spot) { pu.pos.set(spot.x, rt.world.heightAt(spot.x, spot.z), spot.z); if (pu.vel) pu.vel.x = pu.vel.y = pu.vel.z = 0; if (pu.mesh) pu.mesh.position.copy(pu.pos); }
        }
      } else F._pStuck = null;
    }
    // 門前や登り口では、本人が離れると arrived 自体が呼ばれない。
    // 道への復帰・退避中も毎コマ調べ、離れていた時間を合流待ちに足さない。
    // 12/01 K738 stall_kick 係 Mac（比叡山 alloc_prof の next ← update 60KB）：この update の毎コマの for…of は番号読みに（同じ順・同じ答え）
    for (let gi = 0, giA = F.oda; gi < giA.length; gi++) { const g = giA[gi]; if (g._arrSince != null && g._arrPoint
      && !near(hieiWho, g._arrPoint, g._arrRadius)) g._arrSince = null; }
    hieiDownPicture(rt);
    if (T8SHIDA && rt.player?.u?.pos) T8_ME.value = rt.player.u.pos;
    hieiValleyMist(rt, dt);
    for (let li = 0, liA = F.interiorLooks; li < liA.length; li++) { const I = liA[li]; if (I.mesh && !I.hieiNearFixed) {
      // 紙窓や灯明はそのまま。壁・梁・家具だけ、本人を隠す至近の部分を抜く。
      I.mesh.traverse(m => {
        if (m.isMesh && !Array.isArray(m.material) && !m.material.transparent) F.nearMesh(m);
      });
      I.hieiNearFixed = true;
    } }
    const hall = F.G?.byId.konponchudo_1571?.naka;
    if (hall?.mesh && !hall.hieiLightFixed) {
      // 窓の光を描く三枚の平面は、堂の外から灰色の板に見えるため外す。
      // 室内が初めて作られた時だけ調べ、灯明や共通の材質は変えない。
      hall.mesh.traverse((m) => {
        if (m.isMesh && m.geometry.type === 'PlaneGeometry' && m.material.blending === THREE.AdditiveBlending) m.visible = false;
      });
      hall.hieiLightFixed = true;
    }
    // 11/17 owner-3（物差し④）：頭巾の付け足し・見え隠れは全部の兵を回すので、毎コマでなく0.2秒ごとに
    if ((F._monkHeadT || 0) <= rt.t) { F._monkHeadT = rt.t + 0.2; monkNearHeads(rt); }
    for (let i = rt.markers.length - 1; i >= 0; i--) { const m = rt.markers[i]; if (m.group && gone(m.group)) rt.unmark(m.id); }
    if (F.fire) F.fire.tick(dt);
    hieiNearFire(rt, dt);
    if (F.fireJobs) fireWork(rt, dt);
    if (F.rocks) F.rocks.tick(dt);
    // 鳥居へ歩き出したら先手も動く。下知の六秒が終わるまで待たせない。
    F.hieiSaka?.tick?.();
    SAITO.tick(rt);
    if (!F.ending && F.step === 0 && rt.phase === 'brief' && rt.player.u.alive && !SAKA.active(rt)
      && rt.player.u.pos.x < P.spawn.x - 2) this.p1(rt);
    // K1451：勝った後の続きの段（k652m）の間は、本編の段の下知・印・道案内・退きの判定を止める
    //   （「横川中堂の前で先手と合流」の印が残り、本人を引き戻して続きの段の敵へ行けなかった）。?try=1 の裏・?k1451=0 で前
    if (F.k652m === 'on' && (!K1451_OFF || HK)) {   // 1/02 競4-2：鐘の段がある時は既定で止める（横川中堂の印と「山道へ戻れ」が続きの段の間も残り、鐘の印と取り合った）
      if (!F.k1451Clean) {
        F.k1451Clean = true; F._gHold = false; if (F.guideReturn) F.guideReturn.active = false;
        for (const id of ['hiei-exit', 'hiyoshi', 'trail', 'stairs', 'monju', 'court', 'kodo', 'chudoG', 'west', 'jodoin', 'shakado', 'yokawa', 'valley', 'mudoji', 'retreat']) rt.unmark(id);
        rt.objRemove('danger'); rt.objRemove('hiei-wound'); F.woundTask = false; rt.objDone('main');
      }
      return;
    }
    if (F.ending || F.step < 1 || !rt.player.u.alive) { rt.unmark('hiei-exit'); return; }
    // 本人の命中を待つ守り手は、味方から受けた傷の出血でも失わない。
    // 直接の傷は heroFinishCap で半分までに抑えるが、失血は別に進む。
    if (!F.courtHand && F.courtGuard?.alive && F.courtGuard.wounds) {
      F.courtGuard.wounds.bleed = 0;
    }
    // 筒先の火は〇・四五秒残るが、斉射は〇・一六秒以内に揃った三挺から。
    // 残り時間の差で発砲の間隔を測り、ばらばらの射撃を斉射と呼ばない。
    // 発砲音・弾・命中は実兵に任せ、合図のための空砲や追加の被害は作らない。
    // 太鼓・法螺・鬨の説明を斉射の下知で消さない。射撃そのものは止めない。
    if (!F.volleyNoted && F.dangerAt === undefined && rt.t >= (F.hieiSignalUntil || 0)) {
      let shots = 0, newestFire = 0;
      for (let vi = 0, viA = F.teppo.units; vi < viA.length; vi++) { const v = viA[vi]; if (v.alive && v.fireT > newestFire) newestFire = v.fireT; }
      for (let wi = 0, wiA = F.teppo.units; wi < wiA.length; wi++) { const v = wiA[wi]; if (v.alive && v.fireT > 0 && newestFire - v.fireT <= 0.16) shots++; }
      // 待ち時間を抜けた時に、消えかけの筒先の火を今の斉射として知らせない。
      if (shots >= 3 && newestFire >= 0.29) {
        F.volleyNoted = true;
        const o = rt.objectives.find((q) => q.id === 'main' && !q.state);
        if (o) {
          const cue = '合図：味方の鉄砲の斉射。槍の列を保って続け';
          const enemyCue = rt.t - (o.hieiEnemyCueT ?? -Infinity) < 30 ? o.hieiEnemyCue : '';
          o.hieiAllyCue = cue; o.hieiAllyCueT = rt.t;
          o.cue = enemyCue ? `${cue}／${enemyCue}` : cue; o.cueT = rt.t;
        }
        // 斉射の音と札に合わせ、前の区域の会話を待たずに下知を届ける。
        rt._sayGate = rt.t;
        rt.hud.subQ.length = 0; rt.hud.subT = 0;
        rt.say('明智光秀', '味方の鉄砲が揃って鳴ったぞ。槍の列を保って続け！', 4);
      }
    }
    hieiRetreatGuide(rt);
    if (!F.lossReady) {
      F.lossReady = true;
      // 11/7（kaito 十二3・一1）：bot の通しで石段の下の先手十八人だけが削られ、二回に一回「山道を押し通せず」で負けた。
      //   三万の寄せ手の明智の手は先手・鉄砲・後続で一つ。負けは明智の手の全部（組・先手・鉄砲・後続）が三分の一を割った時だけにする。
      // 15分の構成：始まりの段（坂本の湖岸）で討たれた者は数えない。下知の時に立っている者から数える
      F.lossUnits = [...new Set([...rt.squad, ...F.akechi.units, ...F.teppo.units, ...(F.akechi2 ? F.akechi2.units : [])])].filter((q) => q.alive && !q.woundOut);
      F.lossInitial = F.lossUnits.length;
    }
    for (let si = 0, siA = rt.squadGroups; si < siA.length; si++) { const g = siA[si]; if (!g._followSlot) {
      g._followSlot = g.slotPos; g._hieiArmy = rt.army;
      g._followPoints = Array.from({ length: g.initial }, () => ({ x: 0, z: 0, t: -1 }));
      g.slotPos = followSlot;
    } }
    const u = rt.player.u;
    // 道しるべ：任務の印は、道筋（本坂・東塔の小道）の少し先の点に置く（斜面や森へまっすぐ向かわせない）
    {
      const R = routeFor(F), key = F._routeKey;
      hieiGuide(rt, R, key);
      hieiBacktrack(rt);
    }
    const exit = hieiExitWay(rt);
    if (exit) {
      F._gp.x = exit.x; F._gp.z = exit.z;
      if (!F.exitMarked) {
        F.exitMarked = true;
        rt.marker('hiei-exit', F.exitWay, () => `戸口から${hieiRoadName(F)}へ戻る`, { h: 1.2, guidePriority: 600, guideAlways: true });
        rt.bark(`戸口の印から外へ出て、${hieiRoadName(F)}の印へ戻る`);
      }
    } else if (F.exitMarked) {
      F.exitMarked = false; F._gKey = null; F._botKey = null;
      rt.unmark('hiei-exit');
    }
    // 前の組が退くまで、次の十人を重ねて下ろさない。既存の兵だけを順に使う。
    // 大軍対大軍（kaito 10/31）：上の三組は一組ずつ下ろさず、最初の組へ近づいた時に三組そろって一つの塊で駆け下りる。
    if (F.step === 2 && rt.t >= F.nextDownT && gone(F.downActive)) {
      if (F.upperFoes.some((g) => !g._downSent && !gone(g) && Math.hypot(g.anchor.x - u.pos.x, g.anchor.z - u.pos.z) <= 24)) {
        let first = null;
        for (let ui = 0, uiA = F.upperFoes; ui < uiA.length; ui++) { const g = uiA[ui]; {
          if (g._downSent || gone(g)) continue;
          g._downSent = true; first ||= g;
          walk(g, g._downRoad, 1.8, q => attackFrom(q, 12));
        } }
        F.downActive = first; F.nextDownT = rt.t + 12;
        F.downCry = first;
      }
    }
    // 11/17 れ：中腹の小堂の衆が本人へ向かってまっすぐ東へ寄り、(73,3) の急な斜面の縁で重なって20秒止まった（act bot 72秒）。本坂の折れを下ってから攻める。
    if (F.step === 2 && F.midG && !F.midG._downSent && !gone(F.midG) && Math.hypot(F.midG.anchor.x - u.pos.x, F.midG.anchor.z - u.pos.z) <= 70) {
      F.midG._downSent = true;
      walk(F.midG, pts('honzaka', 0, 12).reverse(), 1.8, q => attackFrom(q, 12));
    }
    // 新手の移動は待たせず、鬨・札・下知だけ進み太鼓や退き太鼓の余韻の後へ。
    // 次の区域へ移った時や隊が崩れた時は捨て、戦える兵の現在地から鳴らす。
    if (F.downCry && (F.step !== 2 || F.downCry !== F.downActive || gone(F.downCry))) F.downCry = null;
    if (F.downCry && rt.t >= (F.hieiSignalUntil || 0)) {
      const g = F.downCry; F.downCry = null;
      if (hieiCry(rt, g, 'eshout', 1.1)) {
        hieiEnemyCue(rt, '本坂の上で鬨の声。新手が下る');
        rt.bark(F.dangerAt === undefined
          ? '本坂の上から敵の鬨じゃ！　新手が下る。前の列と槍を揃えよ'
          : '本坂の上から敵の鬨じゃ！　退き太鼓に従い、来た道へ下がれ', true);
      }
    }
    // 退く下知と戸口の案内を、到着判定や次の進軍で上書きしない。
    // 今の人数を先に数え、半数を割ったコマで勝利へ進むのも防ぐ。
    // 11/14 owner-3：段が替わるごとに、その時に立っている者（新手も）から数え直す。act bot で文殊楼・横川の前に、前の段の討死で負けていた。
    if (F.lossReady && F._lossStep !== F.step) {
      F._lossStep = F.step;
      const extra = F.oda.flatMap((g) => g.units || []);
      F.lossUnits = [...new Set([...F.lossUnits, ...extra])].filter((q) => q.alive && !q.woundOut && !q.fleeing && !q.gone);
      F.lossInitial = F.lossUnits.length;
    }
    let alive = 0;
    for (let mi = 0, miA = F.lossUnits; mi < miA.length; mi++) { const mate = miA[mi]; if (mate.alive && !mate.woundOut && !mate.fleeing && !mate.gone) alive++; }
    F.lossAlive = alive;
    // 11/19 K358 iMac n-kiba（act bot 09:31・09:51・10:31・15:11「明智の手の戦える者が五分の一を割った」・寄せと本坂の石の強まりの後）：敵は弱めず、
    //   三万の寄せ手の後詰を見せる。戦える者が三分の一を割ったら、明智の後詰六人を明智の先手の後ろに出し、退く数に加える（三度まで・二十秒おき）
    if (!exit && F.lossInitial > 0 && alive * 3 < F.lossInitial && (F.akeRein || 0) < 3 && rt.t >= (F.akeReinT || 0) && F.akechi?.center) {
      F.akeReinT = rt.t + 20; F.akeRein = (F.akeRein || 0) + 1;
      try {
        const c = F.akechi.center() || rt.player.u.pos;
        const g = allyGroup(rt, { faction: 'oda', noRout: true, name: '明智の後詰', anchor: { x: c.x + 6, z: c.z }, facing: -Math.PI / 2, width: 3, aggro: 9, formation: 'column', colW: 2, fullStrength: true },
          dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 5 }], ODA));
        if (g?.units?.length) { g.defMult = 1.6; g.order = 'attack'; g.seekRange = 30; F.lossUnits.push(...g.units); }
      } catch (e) { console.warn(e); }
    }
    // 11/6 fix61（kaito 十二3・一1）：三万の寄せ手が数人の討死で退かない。組と明智の先手を合わせて数え、三分の一を割った時だけ退く。
    // 11/14 owner-3：act bot で本人が先へ登る間に明智の手が22→6人になり負けた。三万の寄せ手は五分の一を割るまで退かない。
    const retreating = F.lossInitial > 0 && alive * 5 < F.lossInitial;
    const advanceStep = exit || retreating || F._gHold || F.guideReturn.active ? 0 : F.step;
    // 11/19 K358 iMac n-kiba（act bot 10:37 1080秒の打ち切り：本人が西塔への道の外 (-75,10) の高み（y70）に上がり、道へ戻れの待ち（_gHold・guideReturn）で段の決まりが動かず、釈迦堂の段の三百秒の切り上げにも届かなかった）：
    //   釈迦堂の段は三百二十秒たてば、戻れの待ちの間でも横川へ進める
    // 12/03 クラウドわ（K582 act bot --mobile：本人が釈迦堂の堂の中で戦い続け、戸口の案内（exit）の間は段が進まず1580秒で打ち切りの負け。
    //   もう一本は印から外れた (-147,-15) で二百秒立ち止まり、三百二十秒で横川へ）：堂の中でも進め、待ちを二百四十秒に詰める。?k582hiei=0 で前
    if ((k582hiei || !exit) && !retreating && F.step === 5 && rt.t - F.stepT > (k582hiei ? 240 : 320)) { for (const g of [F.shakadoG, F.saitoBow2, F.ninaidoG]) if (g && !g.routed) { g.noRout = false; g.morale = 0; g.order = 'retreat'; } this.p7(rt); }
    if (advanceStep === 1) {
      // 戦列を離れた負傷兵は隊の人数に残る。戦える守り手で突破を判じる。
      const cleared = hieiDefeated(F.hiyoshiG);
      // 札を出す前に数える。先手の要が遠い間も「兵０／０」にしない。
      // 先手は十メートル内で数え、本人の待ちは札の到着範囲と揃える。
      const ready = cleared && near(u, P.trailhead, 16) && arrived(F.akechi, P.trailhead, 10, 16);
      F.trailReady = ready;
      rt.objProgress('main', F._gHold ? '日吉社の参道の味方の旗へ戻れ' : F.guideReturn.active ? '日吉社の参道の印へ戻れ' : !cleared ? shrineGuideLabel(rt) : !near(u, P.trailhead, 16) ? '道しるべに沿い、本坂の登り口へ' : !guardedRoad(rt, P.trailhead) ? '本坂の登り口の敵を、味方と退けよ' : columnWait(F.akechi, '本坂の登り口'));
      if (cleared && !F.hiyoDone) {
        F.hiyoDone = true; rt.unmark('hiyoshi'); rt.bark('日吉社の前が開いた。登り口へ');
        rt.obj('main', '本坂の登り口へ進め', 'main');
        this.roadOpened(rt, 'hiyoHand', '本坂の登り口への道を開いた', '鳥居の守りを退けたな。先手は登り口へ進め！');
        // 登り口への直線は法面を横切る。鳥居から参道へ戻る近い道を指す。
        rt.marker('trail', P.trailhead, () => rallyGuideLabel(rt, P.trailhead, 16, '登り口', '登り口へ・道なり', 10), { h: 2, guidePriority: 250, guideAlways: true, guideNear: 1.2, routeDistance: () => hieiGuideDistance(rt) });
        // 鳥居の前で「かかれ」のまま待たせず、実際に登り口へ列を進める。
        // 参道へ戻った兵を、残った攻め道へもう一度戻さない。
        // 鳥居からの帰路は walk が兵ごとに付け、本坂の続きでは従来どおり折れを残す。
        walk(F.akechi, [[150, 5], [146, 4], [134, 3], [124, 2]], 2.6, undefined, false, true);
      }
      if (!F.trailWaitCalled && cleared && near(u, P.trailhead, 16) && !ready && guardedRoad(rt, P.trailhead)) {
        F.trailWaitCalled = true;
        rt.say('組頭', '登り口を守れ。先手の列が揃えば登るぞ', 4);
      }
      // 11/19 クラウド29（中学生 bot：登り口で『前列をあと2人待て』の後、先手が登り口を通り過ぎて着いた事にならず百秒余り）：本人が登り口で十五秒、敵の無い道に立てば先手を待たずに登る
      const trClear = cleared && near(u, P.trailhead, 16) && guardedRoad(rt, P.trailhead);
      F.trHoldT = trClear ? (F.trHoldT || 0) + dt : 0;
      if (trClear && (ready || F.trHoldT >= 15)) { rt.unmark('trail'); this.p2(rt); }
    } else if (advanceStep === 2) {
      if (u.pos.x < 64) this.bellTodo(rt);
      if (u.pos.x < 30) this.ambush(rt);
      // 11/13 K109-8：折れの上の弓（74,-13）を通り過ぎた本人を、法面の下から撃ち続けさせない（act bot が 70,-7 で1000秒止まった）。
      //   本人が折れを越えたら、弓は道を上がって斬り合える所へ打って出る。
      if (u.pos.x < 71 && !F.sw1BowOut && !hieiDefeated(F.sw1Bow)) { F.sw1BowOut = true; walk(F.sw1Bow, [[73, -13], [69, -5]], 2.4, (q) => attackFrom(q, 16)); }
      F.stairsReady = arrived(F.akechi, P.stairsFoot, 12);
      // 12/11 kaito_play_1211 の7（待つだけの任務をやめる）：石段の下の敵を退けて本人が着いたら、後ろの明智の列が駆け足で追いつく（本人を一人で登らせず、待つ間を短く・?k1211_7=0 で前）
      if (K1211_7 && near(u, P.stairsFoot, 9) && !F.stairsReady && guardedRoad(rt, P.stairsFoot) && F.akechi?.count && !F.akechi.routed) {
        F.akechi._k1211Speed ??= F.akechi.speed; F.akechi.speed = Math.max(F.akechi.speed || 0, 5.5);
      } else if (F.akechi?._k1211Speed !== undefined && F.stairsReady) { F.akechi.speed = F.akechi._k1211Speed; F.akechi._k1211Speed = undefined; }
      if (near(u, P.stairsFoot, 9) && F.stairsReady && guardedRoad(rt, P.stairsFoot)) { this.p3(rt); return; }
      // 11/11 テスター（比叡山④）：石段の下に一人二人の僧兵が残る（見えにくい・道の際で打ち合わない）と、
      //   先手が着いても次へ進まず迷った。本人と先手が石段の下に二十秒いて、残りが二人までなら登りへ移る（残りは登りの段で相手にする）。
      F.stairsHoldT = near(u, P.stairsFoot, 9) && F.stairsReady && guardedRoad(rt, P.stairsFoot, 2) ? (F.stairsHoldT || 0) + dt : 0;
      if (F.stairsHoldT >= 20) { this.p3(rt); return; }
      if (!F._gHold && !F.guideReturn.active && !F.stairsFightCalled && near(u, P.stairsFoot, 9) && !guardedRoad(rt, P.stairsFoot)) {
        F.stairsFightCalled = true;
        rt.say('組頭', '石段の下の敵を退けよ。先手と道を開け', 4);
      }
      if (!F._gHold && !F.guideReturn.active && !F.stairsWaitCalled && near(u, P.stairsFoot, 9) && !F.stairsReady && guardedRoad(rt, P.stairsFoot)) {
        F.stairsWaitCalled = true;
        rt.say('組頭', K1211_7 ? '石段の下の敵は退けた。後ろの兵が揃えば登るぞ' : '石段の下で列を待て。後ろの兵が着いてから登るぞ', 4);
      }
      rt.objProgress('main', F._gHold || F.guideReturn.active || near(u, P.stairsFoot, 9)
        ? stairsGuideLabel(rt) : roadProgress(rt, '石段の下'));
    } else if (advanceStep === 3) {
      rt.objProgress('main', rallyProgress(rt, P.monjuro, 6, '門の前', '石段を上り、文殊楼の門へ'));
      // 門脇の弓も突破の条件に含まれる。前の守りが崩れたら門前へ出し、
      // 道の外の射手を探して立ち尽くす隠れた全滅条件にしない。
      if (!F.monjuSortie && near(u, P.monjuro, 12) && hieiDefeated(F.monjuG) && !hieiDefeated(F.monjuBow)) {
        F.monjuSortie = true;
        walk(F.monjuBow, [[-16, -8], [-17, -6]], 2.4, (q) => attackFrom(q, 16));
        rt.say('文殊楼の僧兵頭', '弓の衆も門前へ出よ！　石段を守れ！', 3);
      }
      // 門前の十メートルが空いただけでは、離れた弓や打って出た守りを破った事にしない。
      const gateCleared = [F.monjuG, F.monjuBow, F.remG].every(hieiDefeated);
      // 11/19 クラウド29（中学生 bot：門の前で『前列をあと2人待て』のまま百秒余り）：門の守りが片付き本人が門の前で十五秒立てば、先手を待たずに中へ
      const monClear = gateCleared && near(u, P.monjuro, 6) && guardedRoad(rt, P.monjuro);
      F.monHoldT = monClear ? (F.monHoldT || 0) + dt : 0;
      // 12/29 K1756-41（門の前が空のまま 183〜193 秒）：守りの残りが道を外れて遠くに立つ時は、本人が門の前に立って三秒で門へ呼び戻す（道を引いて歩いて来る）。
      //   三十秒で戻れない残りは崩れて逃げる（二百秒の切り上げを待たない）。?k1756s=1 の時だけ
      const monAway = K1756S && !gateCleared && near(u, P.monjuro, 6) && guardedRoad(rt, P.monjuro);
      F.monAwayT = monAway ? (F.monAwayT || 0) + dt : 0;
      if (F.monAwayT > 3 && !F.monRecall) {
        F.monRecall = true;
        for (const g of [F.monjuG, F.monjuBow, F.remG]) if (g && !hieiDefeated(g) && !g.routed && g.center) {
          g.noAI = false; g.path = null; g.focus = null; g.order = 'attack'; g.seekRange = Math.max(g.seekRange || 0, 40);
          const c = g.center(); g.anchor = { x: c.x, z: c.z }; k712March(rt, g, P.monjuro);
        }
      }
      if (F.monAwayT > 30) for (const g of [F.monjuG, F.monjuBow, F.remG]) if (g && !g.routed) { g.noRout = false; g.morale = 0; g.winRout = true; }   // 'retreat' では崩れに数えず門が開かない（12/29 二本とも 191・194 秒）
      if (monClear && (arrived(F.akechi, P.monjuro, 10) || F.monHoldT >= 15)) this.p4(rt);
      // 11/18 クラウド k365-cloud-13（main の取り込み後の act bot：文殊楼の段が273→1080秒続き打ち切りで失敗）：門の段から二百秒たてば、
      //   門の守りは中堂へ退き、本人が門の前（二十歩）にいれば明智の先手の到着を待たずに中へ進む。三百秒で居場所によらず進める
      else if (rt.t - F.stepT > 200 && (near(u, P.monjuro, 20) || rt.t - F.stepT > 300)) {
        for (const g of [F.monjuG, F.monjuBow, F.remG]) if (g && !g.routed) { g.noRout = false; g.morale = 0; g.order = 'retreat'; }
        this.p4(rt);
      }
    } else if (advanceStep === 4) {
      if (!F.courtDone) arrived(F.akechi, P.court, 10);
      if (!F.courtDone) rt.objProgress('main', rallyProgress(rt, P.court, 9, '根本中堂の前', '堂の間の道をたどり、根本中堂の前へ'));
      // 明智の手が堂の間で詰まっても、本人が中堂の前に着いて八秒で守りが打って出る。
      if (!F.courtDone && near(u, P.court, 12)) F.courtNearT ??= rt.t; else if (!F.courtDone) F.courtNearT = undefined;
      // 11/17 K358 iMac n-kiba（act bot 19:51 1080秒の打ち切り：本人が (-38,-5) で堂の間に詰まり、中堂の前の段が274秒から八百秒動かなかった）：
      //   段から二百四十秒たてば、本人の居場所によらず中堂の守りが打って出る（文殊楼の段の二百・三百秒の切り上げと同じ手）
      if (!F.courtDone && ((near(u, P.court, 9) && arrived(F.akechi, P.court, 10)) || (F.courtNearT !== undefined && rt.t - F.courtNearT >= 8) || rt.t - F.stepT > 240)) {
        this.courtDefenders(rt);
        F.courtDone = true;
        rt.objProgress('main', '根本中堂の前で槍を向ける僧兵を退ける');
        rt.bark('根本中堂の前へ出た。槍を向ける僧兵を退けよ');
        // 11/6 fixc1721（kaito 九2・三3）：中堂の前の僧兵と大講堂の僧兵が、燃える堂を背に打って出る。戦って退けて勝ちにする。
        for (const g of [F.chudoG, F.kodoG]) if (!gone(g)) { if (!(K1756HC && g === F.chudoG && g.order === 'path')) attackFrom(g, 16); g.aggro = 18; g.noRout = true; }
        if (!gone(F.chudoG)) hieiCry(rt, F.chudoG, 'eshout', 1.1);
        rt.say('根本中堂の僧兵頭', '中堂を渡すな！　火の中でも退くな！', 3);
        // 本人が戦う前に時限で敗走させない。守りの noRout は保つ。
        // 15分の構成：明智の後続が根本中堂の前へ上がる（三万の寄せ手。兵が空にならない）。負けの物差しはここから数え直す
        if (!rt.G.lord && !F.hieiBack) {
          const back = F.hieiBack = allyGroup(rt, { faction: 'oda', fixed: true, noRout: true, name: '明智の後続', anchor: { x: -6, z: -6 }, facing: -Math.PI / 2, width: 3, aggro: 9, formation: 'column', colW: 2 },
            dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10 }], ODA));
          if (back) walk(back, [[-17, -6], [-28, -5], [-34, -5]], 2.4, (q) => attackFrom(q, 16));
          const alive = (F.lossUnits || []).filter((q) => q.alive && !q.woundOut);
          F.lossUnits = [...alive, ...(back?.units || [])]; F.lossInitial = F.lossUnits.length;
        }

      }
      if (F.courtDone && !F.bell2) {
        rt.objProgress('main', rallyProgress(rt, P.court, 9, '根本中堂の前', '根本中堂の前へ。味方と道を開け'));
        // 根本中堂の守りを退けてから、西塔・横川への進軍を始める。
        F.courtT ??= rt.t;
        // 時間だけで守りを崩さず、本人が攻め上り、実際に道が開いてから締める。
        // 大講堂の別働隊は中堂前の案内範囲の外。追って全滅させる隠れた条件にしない。
        // その隊が中堂前へ打って出た場合も、本道の残敵は guardedRoad で確かめる。
        // 廻廊に残った弓で通しが止まる時は、中庭へ打って出させる。
        // 時間だけで敗走・達成にせず、守りの敗退を最後まで確かめる。
        const courtLate = near(u, P.court, 20) && (hieiDefeated(F.chudoG) || rt.t - F.courtT > 8);
        if (courtLate && !F.courtSortie) {
          F.courtSortie = true;
          if (!hieiDefeated(F.courtBow)) walk(F.courtBow, [[-36, -7], [-36, -5]], 2.4, (q) => attackFrom(q, 16));
          if (hieiCaller(F.chudoG) || hieiCaller(F.courtBow)) rt.say('根本中堂の僧兵頭', '廻廊の衆も前へ出よ！　中堂を渡すな！', 3);
        }
        // 本人の実際の命中と守りの敗退を共に確かめる。到着と時間だけで果たさない。
        // 12/28 K1756-71（文句表 比叡山：根本中堂の前で七分何も起きない・172〜627 秒が任務３のまま）：描かず（旗なし）で止まった一本を写すと、
        //   本人の手柄は付き、本人は中堂前の点の十 m 内に居るのに、中堂の僧兵が最後の一人だけ本人の三 m 先 (-45,-5) に立ち続け、
        //   hieiDefeated が「戦える者が一人いる」で偽のまま 376 秒閉じなかった。?k1756o1=1 の時は、手柄の後九十秒たって中堂の僧兵と廻廊の弓の
        //   戦える者が合わせて一人以下なら、その一人を退かせて閉じる（hieiDefeated の「最後の一人を探す条件にしない」と同じ考え）
        const k1756Last = K1756O1 && F.courtHand && rt.t - F.courtT > 90 && [F.chudoG, F.courtBow].reduce((n, g) => n + (g && !g.routed ? g.units.filter(hieiResisting).length : 0), 0) <= 1;
        if (k1756Last) for (const g of [F.chudoG, F.courtBow]) if (g && !g.routed && g.units.some(hieiResisting)) { g.noRout = false; g.morale = 0; g.order = 'retreat'; }
        //   もう一つの止まり（旗なしの一本・282→793 秒超）：中堂の僧兵の組が本人の一撃の前に崩れて逃げ（routed）、本人の相手が居なくなる。
        //   旗ありは courtDefenders で印（_k1756Hold）を付け、本人の手柄が付くまで崩れさせず、残り二人は味方に討たせない（上の finishCap）。
        //   相手が居ないまま済ませる抜けは K1497（本人が何もしなくても進む）に当たるので置かない
        if (K1756O1 && F.courtHand) for (const g of [F.chudoG, F.courtBow]) if (g?._k1756Hold) { g._k1756Hold = false; }
        if (F.courtHand && near(u, P.court, 12) && guardedRoad(rt, P.court, k1756Last ? 1 : 0) &&
            ([F.chudoG, F.courtBow].every(hieiDefeated) || k1756Last) && rt.t - F.courtT > 15) {
          // 15分の構成：根本中堂の後も締めず、西塔の鐘・西塔・横川へ続ける（もとの P5〜P7。docs/oda15_plan_1108.md の 12）
          if (rt.G.lord) this.win(rt, '根本中堂の前の守りを退け、燃える東塔を押さえた');
          else {
            if (F.hieiBack) walk(F.hieiBack, [[-30, -5], [-24, -5], [-21.5, -5.5], [-21.5, -11], ...pts('todo_n', 1), ...pts('saito', 1, 4)], 2.2);
            rt.say('明智光秀', '中堂は押さえた。後続と西塔へ進むぞ', 3);
            this.bellSaito(rt);
          }
        }
      }
      if (F.bell2) {
        rt.objProgress('main', rallyProgress(rt, P.westGate, 12, '西の道の入口', '組と西の山道の印へ'));
        // 先手の待ちは arrived の二十秒上限で解く。兵を飛ばしたり、時間だけで残敵を飛ばしたりしない。
        if (near(u, P.westGate, 12) && arrived(F.akechi, P.westGate, 12) && guardedRoad(rt, P.westGate)) this.p6(rt);
      }
    } else if (advanceStep === 5) {
      const byJodoin = near(u, P.jodoin, 18);
      if (K1231SA) {
        // 道の脇の五人だけ、本人が寄ったら打って出る。釈迦堂の七人は持ち場で戦う（皆を放すと六十m 先まで散り、残った一人二人を待って二百秒の切り上げまで空の堂の前に立った・9本中6本）
        if (F.ninaidoG?.stayFirm && near(u, F.ninaidoG.anchor, 26)) hieiPin(F.ninaidoG, false);
        // 本人が堂の前に十五秒居て、残りが二十五m より遠くにしか居なければ退かせる（下の弓の決まりと同じ）
        F.k1231shaT = near(u, P.saito, 12) && !hieiDefeated(F.shakadoG) && F.shakadoG.units.every((v) => !hieiResisting(v) || !near(v, P.saito, 25)) ? (F.k1231shaT || 0) + dt : 0;
        if (F.k1231shaT > 15) { F.shakadoG.noRout = false; F.shakadoG.morale = 0; F.shakadoG.winRout = true; F.shakadoG.order = 'retreat'; }
      }
      if (byJodoin && !F.jodoinShown) { F.jodoinShown = true; rt.bark('浄土院の御廟を荒らすな。本道の列に続け'); }
      rt.objProgress('main', rallyProgress(rt, P.saito, 12, '釈迦堂の前', '印をたどり、釈迦堂の前へ'));
      // 堂の前が十メートルだけ空いても、打って出た守りを残して次へ進ませない。
      // 脇の射手は中堂と同じく前へ出し、森の中を探す条件にしない。
      if (!F.saitoSortie && near(u, P.saito, 18)) {
        F.saitoSortie = true; F.saitoSortieT = rt.t;
        if (K1231SA) hieiPin(F.saitoBow2, false);
        if (!hieiDefeated(F.saitoBow2)) walk(F.saitoBow2, [[-125, -48], [-123, -46]], 2.4, (q) => attackFrom(q, 16));
      }
      // 関所（11/10）：西塔の弓の一人が東の道（-73,-31）に引っ掛かり、釈迦堂の前へ来られず十分止まって刻限負けになった。
      //   呼び出して三十秒たっても堂の前から二十五歩より遠くにしか残っていない弓は、退かせて突破の数から外す。
      //   堂の基壇の上（三歩高い所）に残った弓も、本人も味方も寄れず十分止まった。釈迦堂の僧兵が崩れて四十五秒たてば同じく退かせる。
      // 転倒中の兵は立ち直る。中庭で戦える弓を、転倒や時間だけで退けた事にしない。
      const bowSince = rt.t - (F.saitoSortieT ?? rt.t);
      if (F.saitoSortie && !F.saitoBowLeft && !hieiDefeated(F.saitoBow2) && bowSince > 30 &&
          (hieiDefeated(F.shakadoG) && bowSince > 45 &&
          F.saitoBow2.units.every((v) => !hieiResisting(v) || saitoPerched(rt, v)) ||
          F.saitoBow2.units.every((v) => !hieiResisting(v) || Math.hypot(v.pos.x - P.saito.x, v.pos.z - P.saito.z) > 25))) {
        F.saitoBowLeft = true;
        F.saitoBow2.noRout = false; F.saitoBow2.morale = 0; F.saitoBow2.order = 'retreat';
      }
      // 関所（11/10）：にない堂（常行堂・法華堂）の基壇の上（地面より三〜四歩高い）に釈迦堂の僧兵・弓が上がり、
      //   上から本人を斬り続けるのに、本人も味方も寄れず十分止まった。二秒ごとに、基壇に上がった者を脇の地面へ下ろす。
      if (rt.t >= (F.saitoUnstickT || 0)) {
        F.saitoUnstickT = rt.t + 2;
        for (const g of [F.shakadoG, F.saitoBow2, F.ninaidoG]) for (const v of g?.units || []) {
          if (!hieiReady(v) || !saitoPerched(rt, v)) continue;
          let spot = null;
          for (let r = 2; r <= 12 && !spot; r += 1.5) for (let k = 0; k < 12; k++) {
            const a = k * Math.PI / 6, x = v.pos.x + Math.sin(a) * r, z = v.pos.z + Math.cos(a) * r;
            if (!outdoorBlocked(rt, x, z) && rt.world.onRoad(x, z)) { spot = { x, z }; break; }
          }
          if (!spot) continue;
          v.pos.set(spot.x, rt.world.heightAt(spot.x, spot.z), spot.z);
          if (v.mesh) v.mesh.position.copy(v.pos);
        }
      }
      // 11/19 クラウド29（中学生 bot POSLOG：釈迦堂の前に本人が着き僧兵も片付いたのに、明智の先手が後ろ (-42,-15) へ戻って着かず、百秒待って横川へ進んだ・一戦745秒）：
      //   石段の下と同じく、本人が釈迦堂の前で十五秒、敵の片付いた道に立てば、先手の着くのを待たずに横川へ進む
      const shaClear = [F.shakadoG, F.saitoBow2].every((g) => hieiDefeated(g) || g === F.saitoBow2 && F.saitoBowLeft) && near(u, P.saito, 12) && guardedRoad(rt, P.saito);
      F.shaHoldT = shaClear ? (F.shaHoldT || 0) + dt : 0;
      if (shaClear && (arrived(F.akechi, P.saito, 12) || F.shaHoldT >= 15)) this.p7(rt);
      // 11/18 クラウド k365-cloud-13（act bot：釈迦堂の段が487→1080秒続き打ち切り）：段から二百秒たてば、残る僧兵は横川へ退き、
      //   本人が釈迦堂の前（二十五歩）にいれば明智の先手の到着を待たずに進む。三百秒で居場所によらず進める
      else if (rt.t - F.stepT > 200 && (near(u, P.saito, 25) || rt.t - F.stepT > 300)) {
        for (const g of [F.shakadoG, F.saitoBow2, F.ninaidoG]) if (g && !g.routed) { g.noRout = false; g.morale = 0; g.order = 'retreat'; }
        this.p7(rt);
      }
    } else if (advanceStep === 6) {
      // 尾根道へ早く着いても、進みの合図が終わってから敵の鬨と札を出す。
      // 毎回の判定で今も戦える兵を探し、声の予約や位置を毎コマ作らない。
      if (!F.ridgeSeen && rt.t >= (F.hieiSignalUntil || 0) && near(u, F.yokawaRoadG.anchor, 24) && hieiCry(rt, F.yokawaRoadG, 'eshout', 1.1)) {
        F.ridgeSeen = true;
        hieiEnemyCue(rt, '尾根道で敵の鬨。横川への道を守れ');
        if (F.dangerAt === undefined) rt.say('横川の僧兵頭', '鬨を上げよ！　尾根道を守れ！　中堂へは通さぬ！', 3);
      }
      rt.objProgress('main', rallyProgress(rt, P.yokawa, 12, '横川中堂の前', roadProgress(rt, '横川中堂の前')));
      // 11/19 クラウド29：横川も同じく、本人が中堂の前で十五秒、敵の片付いた道に立てば先手を待たずに締める
      const yoBroke = hieiDefeated(F.yokawaG);
      const yoClear = yoBroke && near(u, P.yokawa, 12) && guardedRoad(rt, P.yokawa);
      F.yoHoldT = yoClear ? (F.yoHoldT || 0) + dt : 0;
      if (K109OI) yokawaOi(rt, yoBroke, dt);
      if (F.oiT > 0) { /* 先手が追う間は締めない */ }
      else if (yoClear && (arrived(F.akechi, P.yokawa, 12) || F.yoHoldT >= 15)) this.win(rt, '燃える堂の間を抜け、横川への山道の掃討を終えた');
      // 11/18 クラウド k365-cloud-13（見回りの act bot：横川の段が568→1080秒続き打ち切りで失敗）：横川の段から二百四十秒たてば、
      //   残る僧兵は山奥へ退き、本人が横川中堂の前（三十歩）にいれば明智の先手の到着を待たずに締める。三百六十秒で居場所によらず締める
      else if (!F.ending && rt.t - F.stepT > 240 && (near(u, P.yokawa, 30) || rt.t - F.stepT > 360)) {
        for (const g of [F.yokawaG, F.yokawaRoadG]) if (g && !g.routed) { g.noRout = false; g.morale = 0; g.order = 'retreat'; }
        this.win(rt, '燃える堂の間を抜け、横川への山道の掃討を終えた');
      }
    }
    // 11/18 クラウド k365-cloud-13（act bot：釈迦堂の段が460→1080秒続き打ち切り）：上の見張りは本人が道を外れて戻りの案内が出ている間
    //   （guideReturn・_gHold）は働かず、本人が谷の上で戦い続けると段が進まなかった。案内の状態によらず、長く止まった段だけは進める
    // 12/03 クラウドわ K582：堂の中（戸口の案内）にいる間も、長く止まった段だけは進める（釈迦堂で1580秒止まった）
    if (!F.ending && (k582hiei || !exit) && !retreating && advanceStep !== F.step) {
      const since = rt.t - F.stepT;
      if (F.step === 3 && since > 360) {
        for (const g of [F.monjuG, F.monjuBow, F.remG]) if (g && !g.routed) { g.noRout = false; g.morale = 0; g.order = 'retreat'; }
        this.p4(rt);
      } else if (F.step === 4 && since > 420 && !rt.G.lord) {
        // 11/21 クラウド k365-cloud-13（K582 の関所 act 3回の1回：中堂の前の段が290→1080秒続き打ち切り）：中堂の守りと廻廊の弓を退かせ、
        //   鐘がまだなら西塔へ、鐘の後なら西の道の段へ進める（ほかの段の見張りと同じ手）
        if (!F.courtDone) { this.courtDefenders(rt); F.courtDone = true; }
        for (const g of [F.chudoG, F.courtBow, F.kodoG]) if (g && !g.routed) { g.noRout = false; g.morale = 0; g.order = 'retreat'; }
        if (!F.bell2) { this.bellSaito(rt); F.stepT = rt.t - 240; }   // 鐘の後は西の道へ歩く間（三分）を残してから次の見張り
        else this.p6(rt);
      } else if (F.step === 5 && since > 360) {
        for (const g of [F.shakadoG, F.saitoBow2, F.ninaidoG]) if (g && !g.routed) { g.noRout = false; g.morale = 0; g.order = 'retreat'; }
        this.p7(rt);
      } else if (F.step === 6 && since > 420) {
        for (const g of [F.yokawaG, F.yokawaRoadG]) if (g && !g.routed) { g.noRout = false; g.morale = 0; g.order = 'retreat'; }
        this.win(rt, '燃える堂の間を抜け、横川への山道の掃討を終えた');
      }
    }
    // 勝ったコマで深手の札や前進の声を出し直さず、引き継ぎの下知を残す。
    if (F.ending) return;
    // 堂や崖越しの距離だけで合流にせず、道へ戻るまで札と声の行き先を保つ。
    if (!exit && !retreating && (F._gHold || F.guideReturn.active)) rt.objProgress('main', roadProgress(rt, hieiRoadName(F)));
    // 堂へ迷い込んだ時は、遠い目的地より目前の戸口を札と印で揃えて示す。
    if (exit && !F.ending) rt.objProgress('main', `戸口の印から外へ出て、${hieiRoadName(F)}の印へ戻る`);
    // 合図の余韻が終わり、まだ谷に近い時だけ一声。離れた後に古い警告を出さない。
    if (!F.ending && !rt.over && !F.valleyCry && rt.t >= (F.hieiSignalUntil || 0) && near(u, F.mudojiG.anchor, 18) && hieiCry(rt, F.mudojiG, 'eshout', 1.1)) {
      F.valleyCry = true;
      hieiEnemyCue(rt, '無動寺谷で鬨の声。谷に伏兵がいる');
      rt.bark(F.dangerAt === undefined
        ? `無動寺谷から敵の鬨じゃ！　谷へ踏み込むな。来た道を戻り、${hieiRoadName(F)}の味方へ`
        : '無動寺谷から敵の鬨じゃ！　退き太鼓に従え。谷を避け、来た道の味方へ戻れ', true);
    }
    // 煙で道を見失う味方。移動先は使い回し、下知を出す時だけ更新する。
    if (!exit && !retreating && F.step === 4 && !F.valleyOrder && F.akechi2 && !gone(F.akechi2) && F.akechi2.order !== 'path' && F.lostN < 3 && rt.t >= F.lostT) {
      F.lostT = rt.t + 8;
      const g = F.akechi2, at = LOST_POINTS[F.lostN % LOST_POINTS.length];
      g.order = 'move'; g.speed = 2; g.dest = at; g.onArrive = holdLost;
      if (F.lostN % 3 === 0) rt.say('足軽', LOST_LINES[(F.lostN / 3 | 0) % LOST_LINES.length], 3);
      F.lostN++;
      if (F.lostN === 3) {
        rt.say('明智光秀', F.bell2
          ? '根本中堂前の道に戻り、西塔への道の入口へ進め'
          : '根本中堂の前へ戻れ。味方と合流じゃ', 3);
        walk(g, [[-21, -18], ...pts('todo_n', 2), ...pts('saito', 1, 4)], 2.3);
      }
    }
    // 深手の間は前進の下知より退避を先に見せる。回復したら元の任務へ戻す。
    if (u.hp <= u.maxHp * .4 && F.dangerAt === undefined && !F.woundTask) {
      F.woundTask = true;
      rt.obj('hiei-wound', `傷が重い。${hieiRoadName(F)}の味方の後ろで身を守れ`, 'main', true);
    } else if ((u.hp > u.maxHp * .4 || F.dangerAt !== undefined) && F.woundTask) {
      F.woundTask = false; rt.objRemove('hiei-wound');
    }
    if (F.woundTask) rt.objProgress('hiei-wound', hieiTreatmentProgress(rt));
    // 人数が三分の一未満の状態を十秒保った時だけ敗北。本人の体力や先手の士気は条件にしない。
    if (!F.lossWarned && F.lossInitial > 0 && alive * 2 <= F.lossInitial && alive * 3 >= F.lossInitial) {
      F.lossWarned = true;
      rt.bark(`明智の手は${alive}人。これ以上討たれると退くぞ。味方と並べ`, true);
    }
    if (retreating) {
      if (F.dangerAt === undefined) {
        F.dangerAt = rt.t;
        if (F.woundTask) { F.woundTask = false; rt.objRemove('hiei-wound'); }
        F.hieiOrderNo = (F.hieiOrderNo || 0) + 1;
        hieiSignal(rt, 'nobiki');
        // 退き太鼓の後に、待ち列に残った進めの下知を読ませない。
        rt._sayGate = rt.t;
        rt.hud.subQ.length = 0; rt.hud.subT = 0;
        rt.say('明智光秀', '退き太鼓と低い法螺じゃ！　組を離さず、来た山道を下がれ！', 4);
        rt.bark('先手が崩れた。来た道へ下がれ！', true);
        F.retreatGuideT = -1;
        hieiRetreatGuide(rt);
      }
      const left = Math.max(0, Math.ceil(10 - (rt.t - F.dangerAt)));
      rt.objProgress('main', exit ? '戸口の印から外へ出て、来た道へ下がれ' : '進むのをやめ、来た道へ下がれ');
      if (F.dangerLeft !== left || F.dangerAlive !== alive) {
        F.dangerLeft = left; F.dangerAlive = alive;
        // 副任務は携帯では畳まれる。本人が見える最新の主札として、その場で知らせる。
        const o = rt.obj('danger', `組${alive}人。今すぐ下がれ（残り${left}秒）`, 'main', true);
        // 秒数の更新では鳴らし直さず、最初の退き合図を札に残す。
        o.cue = '合図：低い法螺貝と退き太鼓。来た道へ下がれ'; o.cueT = F.dangerAt;
        rt.objProgress('danger', `来た道へ下がれ。戦える者 ${alive}人／${F.lossInitial}人`);
      }
      rt.objProgress('danger', u.hp <= u.maxHp * .4
        ? `来た道へ下がれ。${hieiTreatmentProgress(rt)}`
        : `来た道へ下がれ。戦える者 ${alive}人／${F.lossInitial}人`);
      if (left === 0) this.lose(rt);
    } else if (F.dangerAt !== undefined) {
      const regroupDelay = Math.max(0, (F.hieiSignalUntil || F.dangerAt + 9) - rt.t);
      F.dangerAt = undefined; F.dangerLeft = undefined; F.dangerAlive = undefined; rt.objRemove('danger');
      F.retreatGuideT = -1;
      hieiRetreatGuide(rt);
      rt.bark('組が立ち直った。退きの下知は取り消し。味方の列で組を揃えよ');
      // 退きの音が鳴り終わってから集合を知らせる。再び崩れた時は鳴らさない。
      const regroupAt = F.regroupAt = rt.t;
      const orderNo = F.hieiOrderNo;
      rt.after(regroupDelay, () => {
        // 待つ間に登山・突撃などの下知が出たら、古い集合の法螺と札で上書きしない。
        if (F.ending || F.dangerAt !== undefined || F.regroupAt !== regroupAt || F.hieiOrderNo !== orderNo || !rt.player.u.alive) return;
        const task = rt.objectives.find((o) => o.id === 'main' && !o.state);
        if (!task) return;
        hieiOrder(rt, 'atsumare', 'main', task.text,
          '合図：長い法螺二声。味方の列で組を揃えよ',
          '長い法螺二声じゃ。組は持ち直した。味方の列へ集まれ。傷の重い者は後ろで手当てを受けよ');
      });
    }
  },

  onKill(rt, v, k) {
    const F = rt.flags;
    if (v.group && v.group.civ) {
      if (k && k.isPlayer && !F.civHurt) {
        F.civHurt = true;
        rt.objFail('civ');
        rt.violation('逃げる非戦の者を討った', ['明智光秀', '列を離れるなと申したはずじゃ。谷の者は後の手が討つ。中堂が先ぞ']);
      }
      return;
    }
    if (v.team === 1) F.ek = (F.ek || 0) + 1; else F.ak = (F.ak || 0) + 1;
    // 致命傷などで通常の命中処理を経ずに討ち取った場合も、本人の働きを残す。
    // 配下だけの討取りや、別の持ち場での討取りでは中堂の条件を果たさない。
    if (F.courtDone && v.team === 1 && k?.isPlayer &&
        v.group && [F.chudoG, F.courtBow, F.kodoG].includes(v.group)) F.courtHand = true;
    if (v.team === 1 && (k?.isPlayer || k?.group?.isPlayerSquad)) {
      if (v.group === F.hiyoshiG || v.group === F.satoboBow) F.hiyoHand = true;
      if (v.group === F.monjuG || v.group === F.monjuBow || v.group === F.remG) F.monjuHand = true;
      if (v.group === F.saitoG) F.westHand = true;
    }
  },
  onFinish(rt) {
    rt.flags.missionPlaque?.remove();
  },
  onRout(rt, g) {
    const F = rt.flags;
    // 退却と手当ての下知を先にし、敵が崩れた知らせで攻め直させない。
    if (F.ending || F.dangerAt !== undefined || F.woundTask || g.team !== 1 || g.civ || g._routSaid || !g.name || rt.t - (F.routSaidT ?? -99) < 8) return;
    let seen = false;
    for (const u of g.units) if (u.alive && !u.gone && !u.dying && !u.downed && !u.woundOut && !u.rearWound
      && sightPoint(rt, u.pos, 40)) { seen = true; break; }
    // 見えない遠方の敗走では、近くの戦況を伝える八秒の枠を使わない。
    if (!seen) return;
    g._routSaid = true; F.routSaidT = rt.t;
    // 通し記録 A095：同じ「崩れた」を順送りせず、退いた隊と道の変化を伝える。
    const line = g === F.sw1 ? 'つづら折りの僧兵が退いた。折れの先へ進めるぞ'
      : g === F.sw1Bow ? '本坂の折れの上から、弓の衆が退いていく'
        : g === F.midG ? '中腹の小堂の衆が道を離れた。石段へ続け'
          : g === F.monjuBow ? '文殊楼脇の弓の衆が門の持ち場を離れた'
            : g === F.courtBow ? '廻廊の弓の衆が中堂前から退いていく'
              : g.units.every((u) => u.type === 'bow') ? `${g.name}が弓を収めて退いていく`
                : `${g.name}が持ち場を離れた。深追いするな`;
    rt.say('足軽', line, 2.5);
  },
};

// 信長の三井寺本陣はこの切り出しの南の外。豪盛を架空の山の総大将にしない。
hiei_mtn.taisho = { a: null, b: null };
hiei_mtn.noHorse = true;
hiei_mtn.noWake = true;       // 軽い遠景の大軍を本物の兵へ増やさず、携帯向けの人数を守る
hiei_mtn.noTaishoRaid = true;   // 山では、殿を狙う別手を崖や谷の向こうに湧かせない（本坂を登る筋に絞る）
hiei_mtn.sides = { a: { name: '織田軍（明智の手）', mon: 'oda' }, b: { name: '延暦寺の守り手', mon: 'hikyaku' } }; // 11/6 fix61：上の棒の紋は天台の輪宝。南無阿弥陀仏の名号は一向宗の物で延暦寺に合わない
hiei_mtn.famous = []; // 光秀本人と供は開戦時に置く。後から別の隊へ足さない。
// 11/3 p100：両軍の総勢の目安（織田 三万・山の衆 四千ほど。言継卿記の死者三〜四千による）。
hiei_mtn.force = (rt) => {
  const F = rt.flags;
  // 12/11 kaito_play_1211 の5・おかしい所 413（描かずの act：始まりの四秒で 4000→3100・十九秒で 1600・七十九秒で下限の 300 に着き、その後十分止まる）：
  //   討ち取りの一人を二十五人に数え、坂本の始まりの斬り合いの討死まで数えていた。鳥居へ進む下知（段1）からの討ち取り（味方の分も）を一人四人に、段の進みで
  //   山の衆が崩れていく分を足し、減るだけで戻らない（?k1211_413=0 で前）
  if (!K1211_413) return { a: 30000 - (F.ak || 0), a0: 30000, b: Math.max(300, 4000 - (F.ek || 0) * 25), b0: 4000 };
  if ((F.step || 0) >= 1) F.ekAt1 ??= F.ek || 0;
  const kills = F.ekAt1 === undefined ? 0 : Math.max(0, (F.ek || 0) - F.ekAt1);
  const stepLoss = [0, 150, 350, 600, 850, 1100, 1350][Math.min(6, F.step || 0)] + (F.ending ? 300 : 0);
  F.hieiLossB = Math.max(F.hieiLossB || 0, Math.min(3700, stepLoss + kills * 4));
  return { a: 30000 - (F.ak || 0), a0: 30000, b: 4000 - F.hieiLossB, b0: 4000 };
};
// 印は一つだけ（kaito AL）：行き先の印を出す戦なので、ついていく相手の青い印・矢印は出さない。
hiei_mtn.noLeaderFollow = true;
hiei_mtn.date = () => '元亀二年（1571）九月十二日　秋';
hiei_mtn.canSkip = (rt) => (rt.phase === 'brief' && rt.t > 3 ? '下知を聞き、鳥居へ進む' : '');
hiei_mtn.skip = (rt) => { if (rt.phase === 'brief') hiei_mtn.p1(rt); };
hiei_mtn.history = '元亀二年九月十二日、織田信長は比叡山延暦寺を攻めた。延暦寺は前年の志賀の陣で浅井・朝倉を山にかくまい、信長の求めに応じなかった。信長公記は、坂本の町から山上の堂塔に火が放たれ、僧も俗も区別なく多くが討たれたと記す。兼見卿記・多聞院日記も焼き討ちと大きな犠牲を伝える。死者は数百とも数千とも言われ、焼けた広さにも諸説がある。正覚院豪盛は山を逃れ、のちに武田信玄を頼ったという。信長の本陣は三井寺の山岡景猶の屋敷に置かれ、坂本と堅田への放火が攻撃の合図となった。日吉社の裏の八王子山へ逃れた人々も、焼き討ちの犠牲となった。発掘で焼失が明確な根本中堂と大講堂を山上の火の中心にしたが、他の場所に火がなかったと断定するものではない。本陣・堅田の遠景と八王子山への細かな道筋は推定である。山には東塔・西塔・横川の三地区があり、堂と僧坊が谷々に散らばっていた。この戦の建物は、焼ける前の姿を推し量って作った。当日の天気・風向・時刻は確定できず、昼の明るさや湖から山へ吹く風、地面の湿りは景色のための推定である。両軍の総兵数も信長公記では確定できない。見える兵と遠景の軍勢は規模を縮めた表現で、史実の総勢や人数の比率を示さない。持ち場ごとの兵数と光秀の細かな登路・攻め順も、遊びのための復元として扱う。日吉社の前を流れる大宮川を補った。川筋・川幅と参道の木橋の姿は推定で、現在の石橋を当時の姿として写したものではない。この遊びでは、燃える堂と坂本の町の間の山道を上へ掃討し、刃向かう者とだけ戦い、逃げ惑う者を討たない形にしている。この下知は遊びのためのもので、史実の焼き討ちを非戦の者が守られた出来事として描くものではない。 『耶蘇会士日本通信』に収められたふろいすの焼き討ち報告は、谷々にあった僧坊が長い戦乱で減っていたと伝える。本道脇の礎石は、その荒廃を表す推定の景色であり、史料がこの場所の建物跡を示したわけではない。手紙は僧や女性、子どもも犠牲になったと伝えるが、人数や全ての経過が確定したわけではない。宣教師は布教の立場から仏教を厳しく評しており、その評価を山の人々すべての姿としては使わない。台詞は自分の言葉で短く言い直した。各持ち場の僧兵頭は声の役として作った人物で、実名や指揮の経過が確かめられた武将ではない。本人や配下が道の守りを退けると味方の士気が上がる仕組みと、横川で後の隊へ引き継ぐ下知も遊びのための補いである。焼き討ちの後、明智光秀は志賀郡を与えられ、坂本に拠点を築いた。『武功夜話』は後の時代の作で、成立や内容に疑いがあるため、今回の根拠には使っていない。';

// 素直な遊び手：その段の道筋（castles/hiei1571.js の道）をたどり、近い敵とは戦う。深手なら味方の中へ下がる
const K0101HR = !/[?&]k0101hr=0(&|$)/.test(globalThis.location?.search || '');
const HIEI_COURT_WEST = [[-30, -5], [-24, -5], [-21.5, -5.5], [-21.5, -11], [-21, -18], [-28, -25], [-38, -29], [-50, -24], [-60, -22], [-70, -20]];
const ROUTE = {
  1: (F) => F.hiyoDone ? [[143, -16], [148, -6], [150, 5], [146, 4], [134, 3], [124, 2]]
    : [[160, 5], [150, 5], [148, -6]],
  2: () => [[143, -16], [148, -6], [150, 5], [146, 4], [134, 3], ...pathById('honzaka').pts.slice(0, 20)],
  3: () => [...pathById('honzaka').pts.slice(17), [-20, -6]],
  // 中堂に着いただけでは西へ案内しない。守りを退けた鐘の合図を待つ。
  4: (F) => (!F.bell2 ? [[-8, -6], [-12, -6], [-17, -6], [-22, -5.5], [-26, -5], [-30, -5], [-38, -5]]
    : [[-30, -5], [-24, -5], [-21.5, -5.5], [-21.5, -11], [-21, -18], [-28, -25], [-38, -29], [-50, -24], [-60, -22], [-70, -20], [-76, -21]]),
  // 01/01 iMac JPjoy 五十三本目（docs/specs/k1231_saito.md の「中堂の庭へ戻って立つ」）：段5・6 の道は西の道の入口（-76,-21）・釈迦堂（-123,-44）から始まり、
  //   深手の退きの案内（hieiRetreatGuide）で中堂の庭まで下がった本人には戻る道が無く、印が足元に出たまま（_gHold「味方の旗へ戻れ」）段が時間の切り上げで進み、
  //   自動の遊び手は戦の終わりまで庭に立った（描かず 1100 秒で終わらず）。庭から西の入口までの来た道（段4 の鐘の後と同じ折れ）を頭につなぐ。?k0101hr=0 で前
  5: () => [...(K0101HR ? HIEI_COURT_WEST : []), ...pts('saito', 4)],
  6: () => [...(K0101HR ? [...HIEI_COURT_WEST, ...pts('saito', 4, 10)] : []), ...pts('yokawa')],
};
// 段や目的地が変わった時だけ道筋を作る。毎コマ配列を作らない。
function routeFor(F) {
  const key = F.step * 8 + (F.courtDone ? 1 : 0) + (F.bell2 ? 2 : 0) + (F.hiyoDone ? 4 : 0);
  // K365 クラウド（途中から続けるの通し）：途中の記録は flags の数だけを戻すので、_routeKey は戻って道（_route）が無く、印の道で落ちて戦が始まらなかった。道が無ければ作り直す
  if (F._routeKey !== key || !F._route) { F._routeKey = key; F._route = (ROUTE[F.step] || ROUTE[4])(F); }
  return F._route;
}
const LOST_POINTS = [{ x: -22, z: -24 }, { x: -28, z: -25 }, { x: -21, z: -18 }];
const LOST_LINES = ['煙で前が見えぬ！　道はどちらじゃ', '堂が崩れるぞ！　下がれ、下がれ', '味方はどこじゃ、声を出せ！'];
const canFight = (o) => !o.fleeing && !o.noTarget;
const holdLost = (g) => { g.order = 'hold'; g.anchor = g.dest; };
// 退避先の「味方の後ろ四歩」が道の外へ出ても、本道上へ寄せてから歩く。
// 共通の退避役からだけ呼び、敵への接近やほかの戦の歩みは変えない。
hiei_mtn.botRetreatWay = (rt, want) => {
  const u = rt.player.u, q = rt.flags.botRetreatGoal;
  runnerPoint(hillRoad(u.pos, want), want, RUNNER_TO);
  q.x = RUNNER_TO.x; q.z = RUNNER_TO.z;
  return runnerWay(rt.army, u, q);
};
// 共通の退避は横への一歩も選ぶ。行き先だけ道上に直しても法面へ流れるため、
// 四分の一秒ごとの候補にも本道の検査を通す。既に道外なら復帰の歩みを残す。
hiei_mtn.botRetreatStepAllowed = (rt, step) => {
  const u = rt.player.u, W = rt.world;
  if (W.onRoad(u.pos.x, u.pos.z)) {
    if (!W.onRoad(step.x, step.z)) return false;
  } else if (!W.onRoad(step.x, step.z)) {
    // 押し出された後も、敵から離れるだけの横歩きで法面を登り続けない。
    // 道へ近づく歩みと、幹をよける横歩きだけを残す。
    const path = hillRoad(u.pos, u.pos);
    runnerPoint(path, u.pos, RUNNER_FROM);
    runnerPoint(path, step, RUNNER_TO);
    // 一歩ごとに五センチを許すと、細かい入力で法面の奥へ歩き続けられる。
    // 計算の丸めだけを許し、道と並ぶ歩みと道へ戻る歩みを残す。
    if (RUNNER_TO.d > RUNNER_FROM.d + .000001) return false;
  }
  // 終点だけでは、道へ戻る直線が別の法面を横切る候補も通ってしまう。
  // 道へ着くまでは距離を増やさず、着いた後は道から出ない一歩を選ぶ。
  const path = hillRoad(u.pos, u.pos);
  runnerPoint(path, u.pos, RUNNER_FROM);
  let distance = RUNNER_FROM.d, onRoad = W.onRoad(u.pos.x, u.pos.z);
  const count = Math.max(1, Math.ceil(Math.hypot(step.x - u.pos.x, step.z - u.pos.z) / .6));
  for (let i = 1; i <= count; i++) {
    RUNNER_TEST.x = u.pos.x + (step.x - u.pos.x) * i / count;
    RUNNER_TEST.z = u.pos.z + (step.z - u.pos.z) * i / count;
    if (W.onRoad(RUNNER_TEST.x, RUNNER_TEST.z)) { onRoad = true; continue; }
    if (onRoad) return false;
    runnerPoint(path, RUNNER_TEST, RUNNER_TO);
    if (RUNNER_TO.d > distance + .000001) return false;
    distance = RUNNER_TO.d;
  }
  return roadClear(rt.army, u, u.pos, step);
};
hiei_mtn.botBrain = (b, inp, { goTo, patientStrike, strikeTarget }) => {
  const p = b.player, u = p.u, F = b.flags;
  inp.quickCmd = null;
  inp.k.delete('KeyW'); inp.k.delete('KeyE'); inp.k.delete('KeyS');
  if (!u.alive || F.ending) return;
  if (SAKA.bot(b, goTo, p, inp, patientStrike)) return;   // 始まりの段（坂本の湖岸）
  // 西塔・横川も下の戸口・退路・本道の案内に従う。
  // 近い道の点を独自に選ぶと、堂の壁や尾根の折れを横切り、復帰より先に前進して詰まる。
  if (!F.step) return;
  const exit = hieiExitWay(b);
  if (exit) {
    if (p.lock) inp.e.add('KeyQ');
    inp.guardHold = false;
    goTo(p, inp, exit.x, exit.z, .35);
    return;
  }
  // 深手の退避と手当ては、先に呼ばれる共通の survive に任せる。
  // 山だけの後ずさりを重ねると、狙いを外せず、打ち手と違う方を向いて受けてしまう。
  // 段の上（法面の上）の敵へ向かって詰まった時は、しばらく道筋へ戻る（石段から回り込む）
  const moved = F._fLast ? Math.hypot(F._fLast.x - u.pos.x, F._fLast.z - u.pos.z) : 1;
  if (!F._fLast) F._fLast = { x: 0, z: 0 };
  F._fLast.x = u.pos.x; F._fLast.z = u.pos.z;
  if (!F._canFight) F._canFight = (o) => hieiReady(o) && canFight(o) && Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, u.team, o.pos, false);
  // 正面の打ち手を先に受ける。近いだけの別の敵へ向くと、横からの槍を防げない。
  let attacker = null, ad = 8;
  for (const o of b.army.threats || []) {
    if (o.type === 'gun' || o.type === 'bow' || !o.alive || !F._canFight(o)) continue;
    const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
    if (d < ad) { attacker = o; ad = d; }
  }
  const candidate = b.t < (F._ignoreT || 0) ? null : hieiNearest(b, 11) || strikeTarget(b, 11);
  // 本道の掃討では、僧坊の中へ逃れた敵を追って登る列を離れない。
  // 外から届く攻撃はこれまで通り受ける。室内へ入った本人には出口を先に案内する。
  const cd = candidate ? Math.hypot(candidate.pos.x - u.pos.x, candidate.pos.z - u.pos.z) : Infinity;
  const atStairs = F.step === 2 && near(u, P.stairsFoot, 9);
  const stairsBlocked = atStairs && !guardedRoad(b, P.stairsFoot);
  // 近い打ち手は受けるが、通り過ぎた守りを追って登る列から引き返さない。
  // 石段の下に着いた後は、印が足元でも、道を塞ぐ近い敵へ向かう。
  const ahead = candidate && !F.guideReturn.active && F._gp
    // 持ち場へ着いたら、脇や背後の射手も退ける。足元の印との内積だけでは永遠に攻められない。
    && (stairsBlocked || near(u, hieiPost(b), Math.max(12, hieiPostRadius(F)))
      || (candidate.pos.x - u.pos.x) * (F._gp.x - u.pos.x) + (candidate.pos.z - u.pos.z) * (F._gp.z - u.pos.z) > 0);
  // 石段で列を待つ時や、本道から届かぬ法面の敵を見た時に、僧坊の裏まで追わない。
  // 目前の打ち込みは受ける。遠い敵への接近は、実際に通れる本道だけにする。
  // 石段の敵が道を塞ぐ間は戦う。先手待ちを優先して射手の前で立ち尽くさない。
  const waiting = atStairs && !F.stairsReady && !stairsBlocked;
  // 進めず道へ戻る七秒間は、こちらを狙う遠い敵も追わない。
  // 候補だけを外すと同じ打ち手を毎コマ選び直し、本坂で復帰が働かなかった。目前の槍は引き続き受ける。
  const e = (attacker && (ad <= 3 && hieiMeleeGuide(b, attacker) || b.t >= (F._ignoreT || 0) && !waiting && !F.guideReturn.active && !F._gHold
    && b.world.onRoad(attacker.pos.x, attacker.pos.z) && roadClear(b.army, u, u.pos, attacker.pos)) ? attacker : null)
    // 共通の候補に古い攻撃記録が残っていても、退いた兵へは戻らない。
    || (hieiReady(candidate) && !nakaRoomAt(candidate.pos.x, candidate.pos.z, candidate.pos.y)
    && (cd <= 3 && hieiMeleeGuide(b, candidate) || !waiting && !F._gHold && cd <= 7 && ahead && b.world.onRoad(candidate.pos.x, candidate.pos.z)
      && roadClear(b.army, u, u.pos, candidate.pos)) ? candidate : null);
  if (e) {
    F._fStuck = moved < 0.03 && Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) > 3 ? (F._fStuck || 0) + 1 : 0;
    if (F._fStuck > 50) { F._fStuck = 0; F._ignoreT = b.t + 7; }
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (p.lock && p.lock !== e) inp.e.add('KeyQ');
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    const reach = p.weapon === 'sword' ? 1.6 : 2.5;
    const approach = !waiting && !F.guideReturn.active && b.world.onRoad(u.pos.x, u.pos.z)
      && b.world.onRoad(e.pos.x, e.pos.z) && !nakaRoomAt(e.pos.x, e.pos.z, e.pos.y)
      && roadClear(b.army, u, u.pos, e.pos);
    // 近い敵でも、つづら折りの向こうなら追いかけて道を外れない。
    // 通れる道上の敵だけへ詰め、ほかは受けながら任務の印へ進む。
    if (d > reach && !e.charging && approach) goTo(p, inp, e.pos.x, e.pos.z, reach);
    // 毎コマのくじで構えを解かず、敵の振りを受け、隙に構えを解いてから突く。
    patientStrike(p, inp, e, d);
    // 復帰中は、目前の一撃を受けながら通れる印へ戻る。
    // 槍が届く敵が居続けても、法面で打ち合って登る列を置き去りにしない。
    if ((!F._gHold || F.trailActive) && (F.trailActive || F.guideReturn.active || d > reach && !approach)) {
      goTo(p, inp, F._gp.x, F._gp.z, .35);
    }
    // 槍の届かぬ間から構え続けると、登る列に遅れ、弓の射線に居残る。
    if (!attacker && d > reach + 1.5) inp.guardHold = false;
    return;
  }
  inp.guardHold = false;
  if (F._gHold) {
    if (F.trailActive) {
      if (p.lock) inp.e.add('KeyQ');
      goTo(p, inp, F._gp.x, F._gp.z, .2);
    } else {
      // 道しるべが通れる道を見つけられないまま立ち尽くさない。三秒たったら、近い道の点の一つ先へ歩く
      //   （11/8：根本中堂の前の段で十分立ったまま、明智の手が削られて負けた）
      F._gHoldT ??= b.t;
      if (b.t - F._gHoldT > 3) {
        const R = routeFor(F);
        const key = F.step * 8 + (F.courtDone ? 1 : 0) + (F.bell2 ? 2 : 0) + (F.hiyoDone ? 4 : 0);
        // 毎コマ近い点を選び直すと、二メートル進んだ所で前の点へ引き返す。
        // 復帰中の行き先を保ち、折れ点へ着いてから次の点へ進む。
        if (F._holdRouteKey !== key || F._holdRouteIndex == null) {
          let bi = 0, bd = Infinity;
          for (let i = 0; i < R.length; i++) { const d = Math.hypot(R[i][0] - u.pos.x, R[i][1] - u.pos.z); if (d < bd) { bd = d; bi = i; } }
          F._holdRouteKey = key;
          F._holdRouteIndex = Math.min(R.length - 1, bd < 2 ? bi + 1 : bi);
        }
        let q = R[F._holdRouteIndex];
        if (q && F._holdRouteIndex < R.length - 1 && Math.hypot(q[0] - u.pos.x, q[1] - u.pos.z) < .6) {
          q = R[++F._holdRouteIndex];
        }
        if (q) goTo(p, inp, q[0], q[1], .5);
      }
    }
    return;
  }
  F._gHoldT = null;
  F._holdRouteIndex = null;
  if (p.lock) inp.e.add('KeyQ');
  // 画面と同じ復帰の印へ寄る。別の折れ点を選んで法面へ進ませない。
  if (F.guideReturn.active) {
    goTo(p, inp, F._gp.x, F._gp.z, .35);
    F._botKey = null;
    return;
  }
  // 遠い折れ点への独自の近道を作らず、半秒ごとに通れると調べた画面の印へ進む。
  // 狭い角は八十センチ手前で止まらず、次の区間へ向ける位置まで寄る。
  goTo(p, inp, F._gp.x, F._gp.z, .35);
};


// 信長公記・兼見卿記・多聞院日記。三井寺の本陣と坂本→本坂→三塔。
// 山の守りの将・人数は不明。豪盛を討死する城将として置かない。
installBattleJinkei(hiei_mtn, [
  battleJin('三井寺の本陣と本坂の縦隊', 0, { x: 64, z: 627 }, -Math.PI / 2, [
    ['hiei_hq', '三井寺の本陣の控え', '織田の衆（将の名は不明）', null, { x: 64, z: 649 }, 'oda', 'oda', null, { named: false }],
    ['hiei_akechi', '本坂へ登る先手', '明智光秀の手', null, { x: 158, z: 1 }, 'oda', 'oda', (r) => r.flags.akechi, { form: 'column' }],
    ['hiei_command', '先手の後ろを進む供の衆', '明智光秀', null, { x: 174, z: 6 }, 'oda', 'oda', (r) => r.flags.command, { form: 'column' }],
    ['hiei_teppo', '先手の鉄砲', '明智光秀の手', null, { x: 166, z: 7 }, 'oda', 'oda', (r) => r.flags.teppo, { form: 'line' }],
    ['hiei_north', '坂本の北の口（約一・五キロ）', '柴田勝家の手', null, { x: 186, z: -104 }, 'oda', 'oda', null],
    ['hiei_north2', 'その先の北（約二・五キロ）', '丹羽長秀・中川重政の手', null, { x: 176, z: -160 }, 'oda', 'oda', null],
    ['hiei_south', '坂本の南（約一・五キロ）', '佐久間信盛の手', null, { x: 178, z: 108 }, 'oda', 'oda', null],
    ['hiei_south2', 'その先の南（約二・五キロ）', '木下藤吉郎・池田恒興の手', null, { x: 150, z: 92 }, 'oda', 'oda', null],   // docs/generals_oda_1108.md の12（藤吉郎も比叡を囲む一手）
  ], '信長の三井寺本陣はこの場の南の外。陣地と登山の順は復元。総兵数・持ち場別の兵数は不明。見える兵と遠景は縮小した表現で、総勢や人数の比率を示さない。'),
  battleJin('里坊と三塔に分かれた守り', 1, P.chudo, Math.PI / 2, [
    ['hiei_hiyoshi', '日吉社前・坂本の里坊', '神人と衆徒（将の名は不明）', null, { x: 146, z: -7 }, null, null, (r) => r.flags.hiyoshiG, { named: false }],
    ['hiei_honzaka', '本坂のつづら折り', '衆徒（将の名は不明）', null, { x: 83, z: 9 }, null, null, (r) => r.flags.sw1, { named: false, form: 'column' }],
    ['hiei_monju', '文殊楼・石段の上', '衆徒（将の名は不明）', null, { x: -9, z: -6 }, null, null, (r) => r.flags.monjuG, { named: false }],
    ['hiei_chudo', '東塔・根本中堂の前', '衆徒（将の名は不明）', null, { x: -40, z: -7 }, null, null, (r) => r.flags.chudoG, { named: false }],
    ['hiei_kodo', '東塔・大講堂の前', '正覚院豪盛', null, { x: -46, z: -27 }, null, null, (r) => r.flags.kodoG, { named: false }],
    ['hiei_saito', '西塔・にない堂', '衆徒（将の名は不明）', null, { x: -110, z: -44 }, null, null, (r) => r.flags.ninaidoG, { named: false }],
    ['hiei_yokawa', '横川中堂の前', '衆徒（将の名は不明）', null, { x: -94, z: -215 }, null, null, (r) => r.flags.yokawaG, { named: false }],
  ], '城の曲輪ではなく堂と山道ごとの守り。非戦の僧・里の者は備に数えず、家の旗を作らない。'),
]);

export { hiei_mtn };

// 11/14 owner-3（K109「味方が少ない」・act bot で横川の前に明智の手が37→6人で負けた）：
//   西塔・横川へ入る時、本人の後ろから織田の新手を一手ずつ足し、負けの人数にも加える。
// 01/01 iMac JPjoy 五十三本目（K0101HS・紙 docs/specs/k1231_saito.md）：新手は本人の脇（+6,+6）に作っていたが、見える所なので共通の出所ずらし（battle.js guardSpawn）が
//   道の無い山の中（西塔の段で (-45,100)＝百二十m 先）へ移し、十四人のうち二人だけが百三十秒かけて庭へ戻った＝本人は味方なしで西塔の守りに当たり、庭と行き来して段が時間の切り上げになった。
//   back（本人がこの段まで歩いて来た道・古い順）を渡した段は、その道を後ろへ戻って四十m より遠く画面の枠の外の点（無ければ一番遠い点）に立て、来た道をなぞって続かせる。?k0101hs=0 で前
const K0101HS = !/[?&]k0101hs=0(&|$)/.test(globalThis.location?.search || '');
function hieiAddLater(rt, name, road, back = null) {
  const F = rt.flags, u = rt.player.u;
  let at = { x: u.pos.x + 6, z: u.pos.z + 6 }, lead = null;
  if (K0101HS && back?.length) {
    let k = 0;
    for (let i = back.length - 1; i >= 0; i--) {
      const d = Math.hypot(back[i][0] - u.pos.x, back[i][1] - u.pos.z);
      let seen = true; try { seen = !!inFrameSpot(rt, back[i][0], back[i][1], 8); } catch (e) { seen = true; }
      if (d >= 70 || (d >= 40 && !seen)) { k = i; break; }
    }
    at = { x: back[k][0], z: back[k][1] }; lead = back.slice(k + 1);
    road = [...lead, ...road];
  }
  const to = lead ? { x: road[0][0], z: road[0][1] } : { x: 0, z: 0 };
  const g = allyGroup(rt, { faction: 'oda', fixed: true, noRout: true, name, anchor: at, facing: Math.atan2(to.x - at.x, to.z - at.z), ...(lead ? { noGuard: true, popOk: true } : {}), width: 4, aggro: 12, formation: 'column', colW: 2, order: 'hold', seekRange: 14 },
    dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 12 }], ODA));
  g.defMult = 2; g.dmgMult = 1; g.historicalOrders = true; F.oda.push(g);
  if (F.lossUnits) for (const q of g.units) if (q.alive) F.lossUnits.push(q);
  // 新しい山道の段は、その時に立っている者から数え直す（前の段の討死で次の段の始めから負けに近づけない）。
  if (F.lossUnits) { F.lossUnits = F.lossUnits.filter((q) => q.alive && !q.woundOut && !q.fleeing && !q.gone); F.lossInitial = F.lossUnits.length; }
  walk(g, road, lead ? 3 : 2.3, (q) => attackFrom(q, 24));   // 後ろから続く時は少し早足（本人の駆け足 5 に置いて行かれる・明智の先手は 2.3 のまま）
  return g;
}

// K674（11/26 Sanae）：勝った後の史実の続きの段。oda_more3.js（ODA_LINE の比叡山は hiei_mtn を写して使う）
import { odaMore2 } from './oda_more3.js';
import { drainSteps, kStep, kCall, kMap } from './setup_steps.js';
import { timeslipFieldK } from './timeslip_field.js';
import { allyGroupK, enemyGroupK } from './bhelp.js';
import { inFrameSpot } from './spawn_sight.js';
// K109（kaito 11/9「『○○組追撃』が出るなら、本当に味方が追撃しているのを見せる」「僧兵と全然出会わない」）。?try=1 の裏・?k109oi=0 で前
//   横川中堂の守りは本人が近づけば打って出る。崩れたら明智の先手が走って追い、北の尾根の木下の手が受ける。十秒見せてから段を締める。
//   追うのは槍を取った僧兵だけ（逃げる里の者は追わない）。兵は足さない。
// 12/25 K1602：?try=1 の裏から既定へ出す（?k109oi=0 で前）
const K109OI = !/[?&]k109oi=0(&|$)/.test(globalThis.location?.search || '');
if (K109OI && isEn()) import('./i18n_hieizan.js').then((m) => addEn(m.default)).catch(() => {});
const K1231SA = !/[?&]k1231sa=0(&|$)/.test(globalThis.location?.search || '');   // 西塔の守りを持ち場に留める（上の saitoFoes）
function hieiPin(g, on) { g.noAI = g.noAIFirm = g.stay = g.stayFirm = g.histStay = on; }
// 木下の手は本人が着く前に横川の守りを討ってしまうので、崩れるまでは伏せて手を出さない
function hieiKinoshitaWait(F, on) { const k = F.kinoshita; if (k) { k.aggro = on ? 0 : 14; k.seekRange = on ? 0 : 18; for (const u of k.units) u.noTarget = on; } }
function yokawaOi(rt, broke, dt) {
  const F = rt.flags, g = F.yokawaG, rd = F.yokawaRoadG, me = rt.player.u;
  if (rd?.stayFirm && near(me, rd.anchor, 26)) hieiPin(rd, false);   // 尾根道の四人は持ち場の道で戦う（遠くまで追って出さない）
  if (F.oiT > 0) {
    F.oiT -= dt;
    // 追う五人は、逃げる者の背の三歩後ろへ走る（隊の列の道順を待たせると、十秒の間に追い付かなかった）。追い付いても斬り倒さず、槍を立てて追い払う
    const prey = [...g.units, ...(rd?.units || [])].filter((q) => q.alive && !q.gone && q.fleeing && !q.woundOut && !q.dying);
    for (const c of F.oiMen) {
      if (!hieiReady(c) || !prey.length) continue;
      let b = prey[0], bd = Infinity;
      for (const q of prey) { const d = Math.hypot(q.pos.x - c.pos.x, q.pos.z - c.pos.z); if (d < bd) { bd = d; b = q; } }
      const to = c._oiTo || (c._oiTo = { x: 0, z: 0 }), k = bd > 3 ? (bd - 3) / bd : 0;
      to.x = c.pos.x + (b.pos.x - c.pos.x) * k; to.z = c.pos.z + (b.pos.z - c.pos.z) * k;
      c.target = null; c.watch = null; c.atk = null; c.moveTo = to; c.aiT = 0.5;
    }
    if (F.oiT <= 0) for (const c of F.oiMen) { c.moveTo = null; c.aiT = 0; }
    return;
  }
  if (F.oiT !== undefined || !g) return;
  if (!broke) {
    if (!near(me, P.yokawa, 26)) return;
    if (!F.yoOut) { F.yoOut = rt.t; hieiPin(g, false); g.order = 'attack'; g.seekRange = 45; g.aggro = 30; }
    // 半ばが倒れたら、僧兵頭が北の谷へ退く下知を出して崩れる（頭が討たれていれば、そのまま背を向ける）。最後の一人が堂の脇に残って段が止まっていた
    let n = 0; for (const u of g.units) if (hieiResisting(u)) n++;
    if (n <= Math.ceil((g.initial || 4) / 2) && rt.t - F.yoOut > 4 && !g.winRout) {
      if (hieiResisting(g._hieiLead)) rt.say('横川の僧兵頭', 'もはや支えきれぬ。西の谷へ退け！', 3);
      g.noRout = false; g.winRout = true;
      g.fleeDir = { x: -1, z: -0.25 }; g.fleeSet = true;   // 本人は南、木下の手は北。開いた西の谷へ逃げ、味方がその後ろを追う
    }
    return;
  }
  // 尾根道の生き残りも一緒に崩す（堂の脇に二人残り、道が空かずに百秒止まった回があった）
  if (rd && !rd.routed && !gone(rd) && !rd.winRout) { hieiPin(rd, false); rd.noRout = false; rd.winRout = true; rd.fleeDir = { x: -1, z: -0.25 }; rd.fleeSet = true; }
  const run = [...g.units, ...(rd?.units || [])].some((u) => u.alive && !u.gone && !u.dying && !u.woundOut);   // 崩れてから背を向けるまで 0.2〜3 秒の間がある
  // 追うのは、その時に本人のそばで一番人の多い味方の隊。先手が討ち減らされて三人に足りなければ、北の尾根に伏せた木下の手が出て追う
  let best = null, most = 2;
  for (const q of F.oda) {
    if (gone(q) || q.routed || q === F.command || q === F.kinoshita || q.isPlayerSquad) continue;
    let n = 0; for (const u of q.units) if (hieiReady(u) && near(u, me.pos, 45)) n++;
    if (n > most) { most = n; best = q; }
  }
  if (!best && !gone(F.kinoshita)) best = F.kinoshita;
  if (!run || !best) { F.oiT = 0; hieiKinoshitaWait(F, false); return; }
  F.oiT = 10; F.oiG = best;
  hieiKinoshitaWait(F, false);
  F.oiMen = best.units.filter((u) => hieiReady(u) && !u.mounted && !u.isPlayer && !u.stdHeld && !u.isStandard && u.type !== 'busho')
    .sort((a, b) => Math.hypot(a.pos.x - g.anchor.x, a.pos.z - g.anchor.z) - Math.hypot(b.pos.x - g.anchor.x, b.pos.z - g.anchor.z)).slice(0, 5);
  rt.bark(best === F.kinoshita ? '木下殿の手が出たぞ！　崩れた僧兵を追うぞ！' : '横川の僧兵が崩れたぞ！　明智の手、追え！');
}
const K1451_OFF = !/[?&]try=1(&|$)/.test(globalThis.location?.search || '') || /[?&]k1451=0(&|$)/.test(globalThis.location?.search || '');   // ?try=1 の裏
const k582hiei = !/[?&]k582hiei=0/.test(globalThis.location?.search || '');   // 12/03 クラウドわ K582（釈迦堂の段の打ち切り）
odaMore2(hiei_mtn, 'hieizan');

// 物差し 12/12 問1（任務は3〜6つ・名前と行き先が同じ物）：本編の八つの見出しと勝った後の続きの五段で、右上の一行が十三回替わり、
//   続きの段の間も「横川中堂の前の僧兵を退ける」のまま残っていた。判定と下知（台詞・ピン）はそのまま、見出しだけ六つに束ねる（?hiei13=1 で前）
export const HIEI_ROWS = ['坂本から日吉社の鳥居へ進み、僧兵を退ける', '本坂を登り、石段の下の僧兵を退ける', '文殊楼の門を破り、根本中堂の前の僧兵を退ける',
  '西塔・横川の堂前で僧兵を退ける', HK ? KANE : '山の谷々に残る僧兵を退ける', '坂本の口と湖の岸へ退く僧兵を止める'];
export function hieiRow(rt) {
  const F = rt.flags;
  let k = 0;
  if (F.k652m === 'on' || F.k652m === 'done') {
    const o = rt.objectives?.find((x) => x.id === 'dp' || x.id === 'main');
    k = /坂本の口|湖の岸/.test(o?.text || '') || F.hrow >= 5 ? 5 : 4;
  } else if (F.step >= 5 || F.step === 4 && F.bell2) k = 3;
  else if (F.step >= 3) k = 2;
  else if (F.step >= 2 || F.step === 1 && F.hiyoDone) k = 1;
  F.hrow = Math.max(F.hrow || 0, k);
  return F.hrow;
}
if (!/[?&]hiei13=1(&|$)/.test(globalThis.location?.search || '')) {
  hiei_mtn.hieiRow = hieiRow;
  // 右上の一覧（goals5）も同じ六行に。信長（lord）の戦は中堂までなので三行。済んだ印は hrow が先へ進んだ時（続きの最後は段が尽きた時）
  const NOUN = ['日吉社の鳥居', '本坂の石段', '根本中堂', '西塔・横川', HK ? '横川の鐘楼' : '山の谷々', '坂本の口と湖岸'];
  hiei_mtn.goals5 = (rt) => HIEI_ROWS.slice(0, rt?.G?.lord ? 3 : 6).map((text, i) => ({ kind: 'stage', k: i, text, noun: NOUN[i], count: () => null, sec: Infinity,
    check: (q) => (i < 3 && !!q.tracker?.main) || hieiRow(q) > i || i === 5 && q.flags.k652m === 'done' }));
  const head0 = hiei_mtn.missionHeading;
  hiei_mtn.missionHeading = function (rt, ...a) {
    const F = rt.flags;
    // 退く・身を守るはその場の下知なので、そのまま出す
    if (F.dangerAt !== undefined || F.woundTask || F.ending) return head0.call(this, rt, ...a);
    return HIEI_ROWS[hieiRow(rt)];
  };
}
