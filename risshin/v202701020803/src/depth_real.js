// 陣立ての表（army_depth.js の def.depth）の備に本物の兵を立てる共通の手（11/16 iMac n-atsumi・台帳 K341⑤ 厚み・K324・K338・K297）。battle.js が fujinTick の隣で毎コマ呼ぶ。
//   K285（noFake）で陣立ての軽い兵は空の入れ物になり、備は幟と名札だけで兵が一人もいなかった（設楽原・関ヶ原・長篠城・稲葉山・金ヶ崎・箕作・伏見・岐阜…）。
//   布陣の表（fujin_place.js）と同じ数の決まりで、本人の近くに来た備から一つずつ本物の備を置く（パソコン 史料の 12%・8〜36 人／携帯 2%・5〜9 人）。
//   本物の兵の上限（def.realCap・既定 250）より 40 人手前（def.depthRealRoom）で止める＝前を埋める新手（frontFill）と筋書きの寄せの枠を食わない（設楽原で先に越えて 30〜60m の敵が 56→35 に減った）。携帯は本人から遠く離れた待つだけの備を片付けて、近づけばまた立てる。
//   備が考え（depthTick）で動けば持ち場を付いて動かす。援軍（来る前 AWAY）・崩れた備・荷駄・本物の隊に結んだ備（bind）・川の中には立てない。
//   止める：戦の定義に depthReal: false（その戦が自分で本物を並べる時）。備ごとに o.real: false。
import { hiddenSpot } from './spawn_sight.js';
import { realFromLight } from './depth_reserve.js';
import { ST } from './army_depth.js';
import { noFakeOn, noFakeOwn } from './world_army_scene.js';
import { isTouch } from './touch.js';
import { blockLook, fujinFor, K794 } from './fujin_place.js';
import { realCapOf } from './device_tier.js';   // 11/20 記憶の予算

import { FLAT } from './flat_rule.js';
import { GENERALS } from './units_data.js';   // 12/31 K1996：陣立ての備の大将を名の付いた武将として立てる
import * as THREE from 'three';
const DR22 = typeof location === 'undefined' || !/[?&]k1222dr=0(&|$)/.test(location.search);
const _sFr = new THREE.Frustum(), _sPm = new THREE.Matrix4(), _sV = new THREE.Vector3(), _sSph = new THREE.Sphere(new THREE.Vector3(), 12);
function seenNow(rt, x, z) {
  const cam = rt.camera; if (!cam || !cam.projectionMatrix) return false;
  cam.updateMatrixWorld(); _sPm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _sFr.setFromProjectionMatrix(_sPm);
  const c = cam.position; if (Math.hypot(x - c.x, z - c.z) > Math.max(90, FLAT.far || 92) + 20) return false;
  _sSph.center.set(x, (rt.world?.heightAt?.(x, z) ?? 0) + 1, z);
  return _sFr.intersectsSphere(_sSph);
}
const K1212DR = typeof location === 'undefined' || !/[?&]k1212dr=0\b/.test(location.search);
// 12/31 K1996（kaito「完璧にして」・docs/specs/kacchu_sanpen_1231.md）：陣立ての備（bind の無い at の備）は大将の名を札にだけ使い、本物の兵に将を立てていなかった
//   （関ヶ原の黒田長政・細川忠興＝布陣図 docs/fujin/k06_sekigahara.md の「本物（黒田・細川・加藤）」なのに体が無い）。名の武将の表（GENERALS）にある大将だけ、
//   その備を本物に替える時に将を一人付ける（具足は武将の表と 3D の形のまま）。同じ名が一度でも場に出た・出す備えに入っている・前にここで立てた時は付けない（死んだ将が蘇らない）。?dr31=0 で前
const DR31 = typeof location !== 'undefined' && /[?&]dr31=1(&|$)/.test(location.search);   // 12/31 既定は切（重さの審査の問い3：関ヶ原で draw call 55→65。実機で 30fps を確かめるまで ?dr31=1 の時だけ）
function drLeaders(rt, s) {
  const nm = s && s.taisho; if (!DR31 || !nm || !GENERALS[nm]) return null;
  const A = rt.army, U = rt.flags._dr31 || (rt.flags._dr31 = new Set());
  if (U.has(nm) || A.units.some((u) => u.name === nm) || (A.reserveUnits || []).some((u) => u.name === nm)) return null;
  U.add(nm); return [nm];
}
export function depthRealTick(rt, enemyGroup, allyGroup) {
  const V = rt.flags.depth, E = rt.world?.emptyArmies;
  // noFake は戦の定義か世界の定義（戸次川は世界の側だけ）のどちらかに付く
  if ((!V && !E) || !rt.def || (typeof rt.def.depthReal === 'function' ? rt.def.depthReal(rt) === false : rt.def.depthReal === false) || !(noFakeOwn(rt.def) || noFakeOwn(rt.world?.def))) return;   // 12/23：書いた noFake だけ（既定の noFakeAuto では立て替えない・重さの帳）
  if (typeof location !== 'undefined' && location.search.includes('nodreal')) return;   // 前後の比べ用（遊ぶ人の画面では使わない）
  // 兵の装束が覚えられてから。11/19 k365-cloud-37（鳥取：装束を覚える大きな組が無く、遠い陣が空のまま）：三十秒を過ぎても覚えられない戦は、本物は立てず遠い陣の幟だけ立てる
  const tplOk = !!(rt._tpl && rt._tpl.E && rt._tpl.A);
  if (!tplOk && (rt.t || 0) < 30) return;
  const me = rt.player?.u; if (!me?.alive) return;
  const S = rt.flags._dReal || (rt.flags._dReal = { t: 0, m: new Map() });
  if ((rt.t || 0) < S.t) return;
  S.t = S.carryT ?? (rt.t || 0) + 1; S.carryT = null;   // 12/12 クラウドし：時間で次のコマへ回した続きは、元の一秒の刻みのまま
  const cap = (realCapOf(rt.def)) - (rt.def.depthRealRoom ?? 40), R = isTouch ? 140 : 190, P = rt.def.lazyFrom?.(rt) || me.pos, W = rt.world;   // K661 lazyFrom：側を入れ替えた写しは元の本人の所から
  let live = 0; for (let _a = rt.army.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) if (u.alive && !u.gone) live++;
  // 11/18 クラウド k365-cloud-37（K374 始めの止まり）：一秒ごとの見回りで、近づいた備を一コマに幾つも作っていた（始めに五つ六つが一度に立ち、兵の形作りで一コマ止まる）。
  //   一度に作る備は携帯一つ・パソコン二つまで。残りは次の秒に回す（立つ数と場所は同じ）
  let made = S.carry || 0, capFull = false; const budget = isTouch ? 1 : 2; S.carry = 0;   // 12/12 クラウドし：続きのコマは同じ一秒の数え（made）を引き継ぐ（一秒に立つ数は前と同じ）
  // 12/12 クラウドし（重さ・全戦・kaito 12/12「カクカクを無くすのを最優先」）：始め（20秒まで）の近い備は一コマ三つまで立てていて、天王寺 1.0秒に松平忠輝・水野勝成・浅野長晟の備を
  //   一コマで組み 67ms（iPhone 横の真似・描かず）。一コマに備を組む時間を 携帯 12ms・パソコン 24ms までにし、越えたら残りは次のコマへ（fujin_place.js の K1212FJ と同じ手。一つは必ず立てる）。
  //   立つ備・数・場所は同じ。?k1212dr=0 で前
  const dT0 = performance.now(), dMs = isTouch ? 12 : 24; S.carry0 = made;
  // 11/19 クラウドさ（kaito_now 2「本能寺の四方の通りを明智の本物の兵で埋める」）：携帯の備の厚み（史料の 2%・9 人まで）を戦ごとに上げられる（def.depthRealTouch {rate,max}。無ければ今のまま）。上限（realCap）は同じ
  const TT = rt.def.depthRealTouch;
  // 11/20 見回り④湧き出し：本人の75m内の備は、始め（20秒まで）は一コマの数の上限を外して先に立てる（上限があると始めの数秒の間に本人の60m内で急に現れた：設楽原・山崎）
  const place = (key, x, z, men, facing, team, flag, armor, name, must = false) => {
    // 11/21 k365-cloud-23（桶狭間の始めの一コマ 469ms）：近い備も一コマ三つまで。残りは十分の一秒後に（立つ数と場所は同じ）
    const near = (rt.t || 0) < 20 && Math.hypot(x - P.x, z - P.z) < 75;
    if (made >= budget && !(near && made < 3)) { if (near) S.t = Math.min(S.t, (rt.t || 0) + 0.1); return false; }
    if (K1212DR && made > (S.carry0 || 0) && performance.now() - dT0 > dMs) { if (S.carryT == null) S.carryT = S.t; S.carry = made; S.t = Math.min(S.t, (rt.t || 0) + 0.01); return false; }   // 12/12 クラウドし：一コマの時間を越えたら次のコマへ
    if (!tplOk) { capFull = true; return false; }
    // 11/18 クラウド（山中城）：動ける所（moveLim）の外の陣（出陣の段の麓の陣 z=280）に立てると、兵が端へ一息で引き戻された（bot「戦場の外」「6m 飛んだ」55回）。外の陣には立てない
    // K365 樫井：戦場の端から三十歩の内にも立てない（二つの枝を合わせ、狭い方の三十歩に）
    const lim = (rt.world?.def?.moveLim || rt.def.moveLim || 176) - 30;
    if (Math.abs(x) > lim || Math.abs(z) > lim) return true;
    // 細い道・切岸・曲輪の口には立てない（11/17 小谷：立てた備が山道と北木戸の口に立ち、小丸へ攻め入る筋を塞いで時間切れ。depth_real を切ると達成）。
    //   真ん中から 8m の周り八方がどれも歩けて、高さの差が 3m 内の平らな所だけ（だめなら次の秒にまた見る）
    const flatAt = (x, z) => { for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, qx = x + Math.cos(a) * 8, qz = z + Math.sin(a) * 8;
      if (W.walkable?.(qx, qz) === false || Math.abs((W.heightAt?.(qx, qz) ?? 0) - (W.heightAt?.(x, z) ?? 0)) > 3) return false;
    } return true; };
    if (!flatAt(x, z)) {
      // K794：軽く描いた備（must）は、持ち場が坂・細い所でも本人の側へ 10〜30m 寄せた平らな所に立てる（立たずに軽い描きだけ消える、を無くす）
      if (!must) return true;
      const d = Math.hypot(P.x - x, P.z - z) || 1; let ok = false;
      for (const k of [10, 20, 30]) { const qx = x + (P.x - x) / d * k, qz = z + (P.z - z) / d * k; if (flatAt(qx, qz)) { x = qx; z = qz; ok = true; break; } }
      if (!ok) return true;
    }
    // 味方の備はさらに40人手前で止める（金ヶ崎で味方の備が枠を取り、90秒の30〜60mの敵が 39→30 に減った。敵の厚みを先に）
    // K794：軽く描いた備が本人の 120m 内に来たら、本物の上限を十二人まで越えて立てる（fujin_place.js の 80m 内の決まりと同じ幅。軽い描きは 80m の内で消えるので、その前に本物へ）
    if (must ? live >= realCapOf(rt.def) + 12 - (isTouch ? 5 : 8) : live >= cap - (team === 1 ? 0 : 40)) { capFull = true; return false; }
    // 11/20 K470（spawn_sight.js）：戦の途中（20秒より後）は、見えている所に急に立てず、画面の外（横・奥）に立てて持ち場へ歩かせる。置けなければ次の秒に
    // 12/12 クラウド今福の持ち主：def.depthRealSpotOk(p, team)＝画面の外に立てる所を戦ごとに絞る（今福：堤の上だけ。川向こう z44 に立った味方の備が渡れず一戦じゅう止まった）
    let px = x, pz = z;
    // 12/22 kaito「急に敵が現れる」「急に兵が自分の前に」：軽い描きの無い入れ物（noFake）の備は、見えている所（画面の中・霧の手前）に何も無い所から立っていた（桶狭間 60m で十八人）。
    //   軽い描きが先に立っていない備（must でない）は、霧の先か画面の外にある間だけ立てる（見えている間は次の秒にまた見る）。?k1222dr=0 で前
    if (DR22 && !must && (rt.t || 0) > 20 && seenNow(rt, x, z)) return false;
    // 12/14 kaito「見えない所で湧かせて隠すのはやめ」：陣立ての備は軽い描きの立つ所でそのまま本物に入れ替える（?k1214edge=0 で前の隠す形）
    const inPlace = !(typeof location !== 'undefined' && /[?&]k1214edge=0\b/.test(location.search));
    if ((rt.t || 0) > 20 && !inPlace) {
      const q = hiddenSpot(rt, { x, z }, (p) => Math.abs(p.x) <= lim && Math.abs(p.z) <= lim && W.walkable?.(p.x, p.z) !== false && (!rt.def.depthRealSpotOk || rt.def.depthRealSpotOk(p, team)), team !== rt.player?.u?.team);   // K712：敵の備は本人の60m内に立てず120m先から歩かせる
      if (!q) return false;
      px = q.x; pz = q.z;
    }
    try {
      // 12/12 クラウド 真田丸の持ち主（全アカウント最優先の重さ）：_f19（描かず・iPhone 横の真似）で 268秒『長宗我部盛親の備』八人を一コマで作り 56ms
      //   → 携帯の戦の途中（20秒の後）は一コマ二人ずつ組み（fujin_place・wide_field と同じ realFromLight の o.queue）、揃った時に塊の並びと幟を付ける。数・並びは同じ。?apx の nodrqueue で前
      // 12/12 クラウドか（重さ・spawn_scan 描かず iPhone 見なし）：川中島 16〜19秒に深みの備 5〜12人を一コマで組み 33〜107ms（二十秒の前は一度に組んでいた）
      //   → 携帯は開戦二秒の後から一コマ二人ずつ（開戦の頭は warmStep が札の裏で回す）。数・並び・置き場は同じ。?apx の k1212dr20 で前の二十秒
      // 12/12 14:30 UTC クラウド k15持ち主（引っかかりゼロ・_f19 SPAWNLOG）：開戦の札は戦の時を止めるので、開戦 1.0〜1.1秒の備の立て（天王寺・岡山 水野勝成・浅野長晟の備 九人ずつ 23〜25ms・その一コマ 54〜65ms）は遊びの中で起きていた
      //   → 携帯は戦が動き出した後（t>0）は全部一コマ二人ずつ。支度の間（t=0）は前の通り一度に。?apx の k1212dr2 で前の二秒
      const dq = isTouch && (rt.t || 0) > ((typeof window !== 'undefined' && window.__apx?.k1212dr20) ? 20 : (typeof window !== 'undefined' && window.__apx?.k1212dr2) ? 2 : 0) && !(typeof window !== 'undefined' && window.__apx?.nodrqueue);
      const lookOf = (g) => { try { blockLook(rt, g, { x, z, facing, flag: flag || (team === 1 ? 'enemy' : 'oda'), ranks: 4, deep: true, dr: true, nbN: men >= 1000 ? 1 : 0, nobori: men >= 150 && !!flag && !(typeof location !== 'undefined' && location.search.includes('nonob')), side: team }); } catch (e) { /* 見た目だけ。作れなければ省く */ } };
      const _ld = drLeaders(rt, key);   // 12/31 K1996
      const n = realFromLight(rt, { ...(dq ? { queue: lookOf } : {}), x: px, z: pz, w: Math.max(10, Math.min(30, Math.sqrt(men) * 1.2)), count: men, facing, team,
        look: { flag, armor }, min: isTouch ? 5 : 8, noGuard: !!rt.def.depthRealNoGuard }, enemyGroup, allyGroup, isTouch ? (TT?.rate ?? 0.02) : 0.12, isTouch ? (TT?.max ?? 9) : 36, name, _ld);
      if (!n) { if (_ld) rt.flags._dr31?.delete(_ld[0]); S.m.set(key, null); return true; }
      n._fjN = name; if (_ld) n._drNm = _ld[0]; S.m.set(key, n); if (inPlace && px === x && pz === z) n._swapIn = true; live += n.count || n._qN || 0; made++;
      if (px !== x || pz !== z) { n.order = 'move'; n.dest = { x, z }; n.onArrive = (q) => { q.order = 'hold'; if (q.anchor) { q.anchor.x = x; q.anchor.z = z; } q.dest = null; q.onArrive = null; }; }   // K470：画面の外から持ち場へ
      if (team === 1 && rt.def.depthRealDmgMult != null) n.dmgMult = rt.def.depthRealDmgMult;   // 11/17 K358 iMac n-kiba：戦ごとに本物にした遠くの敵の備の打ち込みを、共通の待つ備（新手 0.45〜0.5）と揃えられる
      // 11/17 n-atsumi（台帳 K358・物差し3「太い塊と幟の林・大軍対大軍」）：天王寺・岡山の布陣の表の備と同じ見た目＝段の深い密な塊と、塊の後ろに家の幟の林。
      //   幟は大きな備（史料の兵 300 以上）だけ（幟の数で重くしない）。兵の数は変えない
      // 11/18 クラウド k365-cloud-37（K365「まばらな列・白い旗の板の格子を無くし、太い塊と幟の林に」）：deep＝肩の触れる奥へ深い塊（人数は同じ）。
      //   幟は史料の兵 150 以上の備に（300→150）。旗の無い備は軍の旗（呼び手が D.flag を渡す）。それでも家が分からない備は幟を立てない（白い板にしない）
      if (!dq) lookOf(n);
    } catch (e) { S.m.set(key, null); if (typeof window !== 'undefined') window.__depthRealErr = String(e && e.stack || e).slice(0, 300); }
    return true;
  };
  if (V) for (const D of [V.A, V.B]) {
    if (!D) continue;
    for (let _a = D.sonae, _k = 0, s; _k < _a.length && (s = _a[_k], true); _k++) {
      if (!s.o || s.o.show === false || s.o.bind || s.o.real === false || s.layer === 'konida') continue;
      const g = S.m.get(s);
      if (g) { if (K794 && !V.plan?.wake && V.vis?.get(s)?.g) g._k794L = true; keep(rt, S, s, g, P, s.x, s.z, s.state === ST.ROUTING); continue; }
      if (S.m.has(s) || s.state === ST.AWAY || s.state === ST.ROUTING || s.gone || s.men <= 0) continue;
      if (Math.hypot(s.x - P.x, s.z - P.z) > R || W.waterDepthAt?.(s.x, s.z) > 0.25) continue;
      const team = D.team === 1 ? 1 : 0;
      capFull = false;
      // K794：軽く描いた備（陣立ての sayuFar・army_depth_view.js）は 120m 内で本物へ必ず入れ替える
      //   陣立て表の wake の戦（K798・army_depth_view.js wakePlan：描いた兵が 60m で本物へ替わる）はそちらに任せる（二重に立てない）
      const must = K794 && !V.plan?.wake && !!V.vis?.get(s)?.g && V.vis.get(s).g.visible !== false && Math.hypot(s.x - P.x, s.z - P.z) < 120;
      if (!place(s, s.x, s.z, s.men, D.facing, team, s.flag || D.flag, s.armor || D.armor, s.taisho ? s.taisho + 'の備' : (s.o.name || '遠くの備'), must)) {
        continue;
      }
    }
  }
  // 11/16 iMac n-atsumi（K341⑤ 全戦へ）：陣立ての表の無い戦も、絵だけの禁止（noFake）で空になった軽い大軍（world_army_scene.js emptyDistantArmy）に、
  //   本人が近づいたら同じ数の決まりで本物の備を立てる。布陣の表の戦（fujin_place が並べる）・def.emptyReal:false の戦は除く。
  //   除く入れ物：40人未満・人を名指しした物（本陣・使番 people）・本陣・隠した物（visible=false の伏兵）・崩れた物・台本が本物に替え始めた物（take で減った）・
  //   自分で本物を出す備（fieldButai の realMax・本物がいる備）・敵味方の分からない物
  const why = {};   // 確かめ用（thickness.mjs の dbg.dreal）：入れ物を除いた訳の数
  if (typeof window !== 'undefined') window.__dRealDbg = { n: E ? E.length : 0, fj: !!rt.flags._fj, why };
  // 11/19 係（天王寺レベルの軍勢）：布陣の表が足すだけの備（表の withEmpty＝設楽原の柵の内・本能寺の通り）の戦は、入れ物の本物も前のとおり立てる
  if (E && rt.def.emptyReal !== false && !rt.def.fujinOwn && !(rt.flags._fj && !fujinFor(rt)?.withEmpty)) for (const e of E) {
    const { g, A, o } = e;
    const x = (A.cx || 0) + (A.off?.x || 0), z = (A.cz || 0) + (A.off?.z || 0);
    const r = S.m.get(e);
    if (r) { keep(rt, S, e, r, P, x, z, !!A.rout); continue; }
    const skip = (k) => { why[k] = (why[k] || 0) + 1; return true; };
    if (S.m.has(e) && skip('done') || A.rout && skip('rout') || g.visible === false && skip('hide') || (o.people || o.kind === 'honjin') && skip('people') || (o.count || 0) < 40 && skip('small')) continue;
    const team = o.team ?? A.team; if (team !== 0 && team !== 1) { skip('team'); continue; }
    const B = A.butaiRef; if (B && (B.realMax > 0 || (B.real && B.real.count > 0))) { skip('butai'); continue; }
    if (typeof g.left === 'function' && g.left() < e.n0) { skip('taken'); continue; }
    if (Math.hypot(x - P.x, z - P.z) > R) { skip('far'); continue; }
    if (W.waterDepthAt?.(x, z) > 0.25) { skip('wet'); continue; }
    const nm = o.name || (o.general && o.general.name ? o.general.name + 'の備' : '遠くの備');
    capFull = false;
    if (!place(e, x, z, o.count, A.facing ?? o.facing ?? 0, team, o.flag || o.mon || o.flagTex?.userData?.mon, o.armor, nm)) {
      // 11/19 クラウド k365-cloud-37（墨俣の120秒：川向こうの斎藤の控えが空）：本物の兵が上限で立てられない遠い陣は、人の形は作らずに家の幟の並びだけ立てる（陣の旗。K285 の絵の兵ではない・野田福島の付城と同じ）
      continue;
    }
  }
  // 11/18 クラウド 賤ヶ岳の持ち主：立てた備は戦の update の後にここで数が変わる（遠くの間引きで初めの数が下がり、後で戻った兵で「丹羽長秀の備 11/9 初めより多い」）。初めの数を今の数より下げない
  for (const g of S.m.values()) if (g && g.initial && g.initial < g.count) g.initial = g.count;
}

// 11/20 K470（kaito「旗だけ立つ所を無くす」）：上限で本物を立てられない遠い陣に家の幟だけ立てる campFlags（11/19）は、兵のいない旗そのものなので外した

// 立てた備：考えの側の持ち場へ付いて動く。携帯は遠く離れた待つだけの備を片付ける
function keep(rt, S, s, g, P, sx, sz, routing) {
  // 本人（とすぐ後ろのカメラ）から 9m 内の幟は隠す：間近の布が画面いっぱいの黒い板に見えた（11/17 稲葉山の四方の写真）
  if (g._nobs) for (const nb of g._nobs) { const v = Math.hypot(nb.position.x - P.x, nb.position.z - P.z) > 9; if (nb.visible !== v) nb.visible = v; }
  // 11/18 クラウドせ（金ヶ崎 act bot・probe：東の平地の『遠くの備』が kgEastRoad の道行き path のまま (86,-15) で百秒立ち尽くした）：
  //   戦の台本が道（path・move）を渡した備の持ち場を、考えの側の位置へ引き戻さない（六m 歩くたびに元へ戻され、兵が一歩も進まなかった）
  // 11/18 夜50-03：g.depthFree＝戦の台本が持ち場を受け取った備（金ヶ崎の先鋒を峠から下ろした後の hold も引き戻さない）
  if (g.routed || g.order === 'flee' || g.order === 'path' || g.order === 'move' || g.depthFree) return;
  const us = (g.units || []).filter((u) => u.alive && !u.gone);
  if (!us.length) return;
  // 11/17 クラウド kaito2（K365 樫井）：備が北へ下がると、付いて動く本物の兵が戦場の端（moveLim）の外へ出て端へ一息で飛んでいた。持ち場は端の三十歩内（塊の後ろの列の分）に収める
  // 12/11 クラウド（act bot --mobile 岐阜城 二本続けて 30秒★★：津田藤三郎の城下の備 南 (-158,55) の鉄砲が (-151,55) へ一息に七m 飛ぶ・八回）：
  //   布陣図どおり端の三十歩の内側より外に置いた備は、考えの側が動いていなくても、この収めだけで持ち場が六m を越えて動き兵が飛んでいた。
  //   考えの側の位置が今の持ち場から動いていない時は収めない（端の外へ出る兵は元から居ない）
  if (g.anchor && Math.hypot(sx - g.anchor.x, sz - g.anchor.z) <= 6) return keepFar(rt, S, s, g, P, us);
  { const lim = (rt.world.def?.moveLim || 176) - 30; sx = Math.max(-lim, Math.min(lim, sx)); sz = Math.max(-lim, Math.min(lim, sz)); }
  if (!routing && g.anchor && Math.hypot(sx - g.anchor.x, sz - g.anchor.z) > 6 && !(rt.world.waterDepthAt?.(sx, sz) > 0.25)) {
    const dx = sx - g.anchor.x, dz = sz - g.anchor.z;
    g.anchor.x = sx; g.anchor.z = sz;
    // 塊の後ろの幟も同じだけ動かす（K358）
    if (g._nobs) for (const nb of g._nobs) { nb.position.x += dx; nb.position.z += dz; nb.position.y = rt.world.heightAt(nb.position.x, nb.position.z); if (nb.userData.foot) { nb.userData.foot.x += dx; nb.userData.foot.z += dz; } }
  }
  keepFar(rt, S, s, g, P, us);
}
function keepFar(rt, S, s, g, P, us) {
  // K794：軽く描いた備はパソコンでも遠く離れれば片付ける（軽い描きが残る・近づけばまた本物。空いた枠で行く先の備を立てる）。パソコンは立てる 190m の 40m 先
  if ((!isTouch && !g._k794L) || g.order !== 'hold') return;
  let cx = 0, cz = 0, busy = false;
  for (const u of us) { cx += u.pos.x; cz += u.pos.z; if (u.target || u.atk || u.hp < (u.maxHp || u.hp)) busy = true; }
  cx /= us.length; cz /= us.length;
  if (busy || Math.hypot(cx - P.x, cz - P.z) < (isTouch ? 175 : 230)) return;
  if (g._drNm && us.some((u) => u.name === g._drNm)) rt.flags._dr31?.delete(g._drNm);   // 12/31 K1996：生きた将ごと片付けた時は、また近づいた時に立て直せるよう帳から外す（討たれた将は外さない）
  for (const u of us) { try { rt.army.despawn(u); } catch (e) { /* 外せなければそのまま */ } }
  if (rt._farNames && g._fjN) rt._farNames.delete(g._fjN);
  if (g._nobs) { for (const nb of g._nobs) nb.parent?.remove(nb); g._nobs = null; }   // 立て直す時に幟を二重にしない
  S.m.delete(s);
}
