// 討ち取りと、その証を別々に持つ。名乗りと最期の両方を見た者だけが証人になる。
import * as THREE from 'three';
import { sightPoint } from './battle_sight.js';
import { interiorBlocked } from './shironaka.js';
import { DEATH_END } from './units.js';
import { refreshNoticeReasons, headNoticeAllowed } from './notice_source.js';
import { VIEW } from './viewport.js';   // 11/17 K365：innerWidth を毎コマ読まない（札を書き換えた後の配置のやり直しを避ける）
import { inPoly } from './castle_plan.js';

const rearDuty = /(?:しんがり|殿軍).*(?:務め|守|果た|生き延び)|殿を務め/;
const eligible = (u) => u && !u.civ && !u.isStruct && u.type !== 'dummy';
const near = (rt, a, b, r) => Math.abs(a.pos.y - b.pos.y) <= 1.8 && Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z) <= r && !rt.army.wallBetween(a.pos, 0, b.pos);
const returned = (u) => u.alive && !u.fled && !u.fleeing;
// 名のある将の首は袋が一杯でも取れる。自分で討った名のある将は、証人がいなくても名乗りで知れ渡り記録に残る（kaito 11/2 Q）
// 歴史の負け戦。勝ちでなく、生きて退く事と組の生き残りで戦功を重く数える（state.js MeritTracker.lines）
const HIST_LOSS = new Set(['kanegasaki', 'mikatagahara', 'tennoji', 'honnoji', 'tedorigawa', 'nodafukushima', 'k04_kuisegawa', 'k05_ueda']);
export const histLossBattle = (rt) => !!(rt.def?.histLoss || [rt.tracker?.battle?.id, rt.def?.key, rt.def?.id].some((k) => HIST_LOSS.has(k)));
const lordFoe = (u) => !!(u && u.name && u.type === 'busho');

export function hearName(rt, foe) {
  if (rt.def.dojo || rt.def.town) return;
  foe.meritHearers = rt.army.units.filter((u) => eligible(u) && u.team === rt.player.u.team && !u.isPlayer && near(rt, u, foe, 24));
}

// 12/30 K1976（docs/specs/honjin_denrei_heitan_senkou_shiryou_1230.md K12・5 章の 7）：一番乗り＝敵の城の曲輪（buildCastlePlan が rt._k1228cas に書く）へ、
//   味方で一番先に入った者。前に外で見た兵だけを数える（城の中に湧いた兵・初めから中にいた兵は数えない）。一番槍と同じく、近くの味方が証人。
//   一秒に一度・本人の側の兵だけ。字は出さず、結果の手柄の欄に一番槍と同じ形で一行。?k1976nori=0 で前
const NORI = typeof location === 'undefined' || !/[?&]k1976nori=0(&|$)/.test(location.search);
export function meritFirstIn(rt) {
  if (!NORI || rt.over || rt.def.dojo || rt.def.town || !rt._k1228cas || !rt.player?.u) return;
  const now = rt.t || 0; if ((rt._noriT || 0) > now) return; rt._noriT = now + 1;
  // 乗り入れた後の三十秒に、乗り手の三十m 内（見通しの利く所）へ来た味方も証人（後に続いて入った者が見届ける。入った一瞬に一人で越えると証人が 0 になり、小谷の五本のうち四本で手柄が付かなかった）
  const fi = rt.meritFirstIn;
  if (fi) {
    if (now <= fi.until && fi.src.alive) for (const o of rt.army.units) if (eligible(o) && !o.isPlayer && o !== fi.src && o.alive && o.team === fi.src.team && !fi.witnesses.includes(o) && near(rt, o, fi.src, 30)) fi.witnesses.push(o);
    return;
  }
  const team = rt.player.u.team, L = rt._k1228cas;
  if (rt._noriN !== L.length) { rt._noriN = L.length; rt._noriPolys = []; for (const c of L) if (c.team !== team) for (const p of c.all || c.polys || []) rt._noriPolys.push(p); }
  const polys = rt._noriPolys; if (!polys.length) return;
  const counting = now >= 30;   // 開戦の三十秒は外で見るだけ（箕作で城の縁に並んだ味方の足軽が 1 秒目に「一番乗り」になった）
  const out = rt._noriOut || (rt._noriOut = new WeakSet());
  const us = rt.army.units;
  for (let i = 0, n = us.length; i < n; i++) {
    const u = us[i];
    if (!u.alive || u.gone || u.team !== team || !eligible(u)) continue;
    let inside = false;
    for (let k = 0; k < polys.length; k++) if (inPoly(polys[k], u.pos.x, u.pos.z)) { inside = true; break; }
    if (!inside) { out.add(u); continue; }
    if (!counting || !out.has(u)) continue;
    rt.meritFirstIn = { until: now + 30, src: u, witnesses: us.filter((o) => eligible(o) && !o.isPlayer && o !== u && o.alive && o.team === team && near(rt, o, u, 18)) };
    return;
  }
}

export function meritHit(rt, foe, src, kind, amount) {
  if (rt.over || rt.def.dojo || rt.def.town || rt.meritFirstSpear || !(amount > 0) || !eligible(foe) || foe.noHead || !eligible(src) || src.team !== rt.player.u.team || foe.team === src.team) return;
  const spear = src.isPlayer ? rt.player.weapon === 'spear' : kind === 'thrust' || src.weapon === 'spear';
  if (!spear || kind === 'gun' || kind === 'arrow' || kind === 'butt') return;
  // 他の味方が先なら、主人公へ一番槍を渡さない。証人がいなくても順番は変えない。
  rt.meritFirstSpear = { src, witnesses: rt.army.units.filter((u) => eligible(u) && !u.isPlayer && u !== src && u.team === src.team && near(rt, u, foe, 18)) };
}

// 11/11 専門家3（docs/experts_1111/combat.md）：狙う→動く→手応え→褒美の輪を「敵の組を崩す」で閉じる。
//   崩れた敵の組のうち、主人公・自分の組・配下が二人以上を討った（一人でも主人公がそばにいた）物だけを手柄にする。
//   その場は字を出さず、近くの味方が鬨を上げる。戦後の戦功に「敵の組を崩した」（一つ15・三つまで）。
// 自分の組の槍衾が騎馬の突撃を止めた：戦功「騎馬を止めた」（一つ10・三つまで）。字は戦後だけ
export function meritHorseStop(rt, t) {
  const p = rt.player?.u;
  if (!p || rt.over || rt.def.dojo || rt.def.town || t.team === p.team || t._meritStopped) return;
  t._meritStopped = true;
  rt.meritStops = (rt.meritStops || 0) + 1;
}

export function meritBreak(rt, g) {
  const p = rt.player?.u;
  if (!p || rt.over || rt.def.dojo || rt.def.town || !g || g.civ || g.team === p.team || g._meritBroke || !(g.initial >= 4)) return;
  let ours = 0;
  for (const r of rt.meritKills || []) if (r.foe.group === g && (r.src.isPlayer || r.src.isSub || r.src.isTomo || r.src.group?.isPlayerSquad)) ours++;
  const c = g.center(), close = p.alive && Math.hypot(p.pos.x - c.x, p.pos.z - c.z) < 18;
  if (ours < 2 && !(ours >= 1 && close)) return;
  g._meritBroke = true;
  (rt.meritBreaks || (rt.meritBreaks = [])).push(g.initial);
  if (!p.alive) return;
  let n = 0;
  rt.army.forNear(p.pos.x, p.pos.z, 20, (o) => {
    if (n < 12 && o.alive && o.team === p.team && !o.isPlayer && !o.civ && !o.fleeing && !o.atk && !o.swing && !o.downed && !o.woundOut && !o.climb && !o.bind) { o.cheer = 0.9 + Math.random() * 0.3; n++; }
  });
  if (n) rt.after(0.6, () => { if (!rt.over && p.alive) rt.army.play('shout', p.pos, 1); });
}

// 倒れ切った亡骸だけを選ぶ。別の階・壁の向こう・救助中の兵には札を出さない。
function headPos(rt, record) {
  const foe = record.foe, u = rt.player.u;
  // 首取りを止める判じ（全兵の見回し）は一コマに一度だけ。討ち取りの数だけ毎コマ回すと重い（K374 比叡山）。
  if (rt.def.headBlocked) {
    if (rt._headBlockT !== rt.t) { rt._headBlockT = rt.t; rt._headBlock = !!rt.def.headBlocked(rt); }
    if (rt._headBlock) return null;
  }
  if (record.head || foe.alive || foe.gone || foe.noHead || foe.death?.aid || !u.alive || rt.over || rt.player.mounted || (rt.meritBagCount || 0) >= 2 && !lordFoe(foe)) return null;
  if (foe.mounted ? foe.deadT < 4 : foe.death ? foe.death.t < DEATH_END : !(foe.deadT >= 1)) return null;
  // 袋に納める間のぼかしだけは、亡骸が隠れていても続けられる。
  // 描く枠（humans_runtime.js formGuard の _formHid：骨の人がまだ組めない・描かない流し）で隠れただけの亡骸は、そこに在るので取れる（K071：描かない bot で首袋が 0 だった）。
  if (!foe.mesh?.parent || (foe.mesh.visible === false && !foe._formHid && rt.meritHidden !== foe.mesh)) return null;
  const p = foe.mesh?.position || foe.pos;
  if (Math.abs(u.pos.y - p.y) > .8 || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) >= 2.6 ||
    rt.army.wallBetween(u.pos, -1, p) || interiorBlocked(rt.army.solids, u.pos, p, false, 1.6, .3) ||
    !sightPoint(rt, p, 2.6, false, .3)) return null;
  return p;
}

export function meritKill(rt, foe, src) {
  if (rt.over || rt.def.dojo || rt.def.town || !eligible(foe) || foe.alive || foe.gone || foe.noHead || !src || foe.team === src.team || src.team !== rt.player.u.team) return;
  // 味方の首取りも同じ長押しで扱う。誰の手柄かは最後の一撃を入れた者から変えない。
  const record = { foe, src, head: false, carrier: null, witnesses: (foe.meritHearers || []).filter((u) => returned(u) && u !== src && near(rt, u, foe, 18)) };
  const MK = rt.meritKills || (rt.meritKills = []);
  // 11/26 K675 Sanae（戦の中で増え続ける記録に上限）：百件ごとに、手柄の数え（finishMerit・meritBreak）にも首取りの札・知らせにも使わない記録
  //   ＝ふつうの味方（本人・寄騎・供・本人の組でない者）が名の無い兵を討ち、亡骸も片付いた（gone）物を落とす。
  //   残すと討たれた兵（形と覚え）を戦の終わりまでつかみ、桶狭間8分で千二百件あまりになっていた
  if (MK.length >= 100 && MK.length % 100 === 0) { let w = 0; for (const r of MK) if (!(r.foe.gone && !r.foe.name && !r.head && !(r.src.isPlayer || r.src.isSub || r.src.isTomo || r.src.group?.isPlayerSquad))) MK[w++] = r; MK.length = w; }
  MK.push(record);
  if (rt.def.uchisute || rt.def.noHead) return;
  // 味方も、倒した場を動かず三秒守れた時だけ証を納める。戦い続ける者へ自動で首は渡さない。
  if (!src.isPlayer && !src.mounted && !src.target?.alive) rt.after(3, () => {
    if (rt.over || record.head || foe.alive || foe.gone || foe.death?.aid || (foe.death && foe.death.t < DEATH_END) || !returned(src) || src.mounted || src.target?.alive || src.atk || src.stagger > 0 || src.lastHitT < 3 || !near(rt, src, foe, 2.6)) return;
    if (rt.army.units.some((u) => u.alive && eligible(u) && u.team !== src.team && near(rt, src, u, 6))) return;
    record.head = true; record.carrier = src;
    if (!rt.meritFirstHead) rt.meritFirstHead = record;
    rt.uninteract('head' + foe.id);
  });
  if (!src.isPlayer && !src.isSub && !src.isTomo) return;
  refreshNoticeReasons(rt);
  if ((rt.meritBagCount || 0) >= 2 && !lordFoe(foe)) {
    if (headNoticeAllowed(rt) && !record.witnesses.length && !rt._meritFullNoted) { rt._meritFullNoted = true; rt.bark('袋はいっぱい。証人がいなければ手柄にならない'); }
    return;
  }
  if (headNoticeAllowed(rt)) rt.hint('head');
  const id = 'head' + foe.id;
  rt.addInteract(id, () => headPos(rt, record), `首を袋に納める（${foe.name || '敵の兵'}）`, () => {
    const p = headPos(rt, record);
    if (!p || Math.hypot(p.x - rt.player.u.pos.x, p.z - rt.player.u.pos.z) >= 2.6) return;
    rt.uninteract(id);
    record.head = true;
    record.carrier = rt.player.u;
    rt.meritBagCount = (rt.meritBagCount || 0) + 1;
    if (rt.meritBagCount >= 2) {
      for (const r of rt.meritKills) rt.uninteract('head' + r.foe.id);
      rt.bark('袋は二つでいっぱい。これ以上は持てない');
    }
    if (!rt.meritFirstHead) rt.meritFirstHead = record;
    refreshNoticeReasons(rt);
    if (src.isPlayer) rt.award((t) => t.c.heads++, '討ち取りの証を得た');
    rt.bark('袋に納めた。討ち取りの証になる');
    if (rt.def.onHead) rt.def.onHead(rt, foe);
  }, { r: 2.6, hold: 3, gone: () => record.head || foe.gone });   // K662：首を納めたか亡骸が片付いたら札を外す（溜めない）
  const pu = rt.player.u;
  if (headNoticeAllowed(rt) && !record.witnesses.length && !pu.mobbed && !(pu.group?.order === 'retreat') && !rt.flags?.retreating) rt.bark('証がない。近くで首を袋に納めよ');
}

export function finishMerit(rt, info) {
  if (rt.def.dojo || rt.def.town) return;
  const t = rt.tracker;
  const scriptedLast = t.special;
  t.histLoss = histLossBattle(rt);
  // 退く務めを果たして終わった時は、ここで退きの成功。負けて退き口へ移る時は、退き口を生きて抜けた所で付ける（battle.js）
  t.retreatOk = t.histLoss && !info.down && t.main === true && !!rt.player.u.alive;
  // 証人が討死・敗走していれば証言は届かない。首袋は本人が帰った時だけ届く。
  t.c.ashigaru = t.c.samurai = t.c.subKills = t.c.heads = 0;
  t.busho.length = 0;
  let bagProofs = 0, spokenProofs = 0;
  for (const r of rt.meritKills || []) if (r.src.isSub || r.src.isTomo) r.src.kills = 0;
  for (const r of rt.meritKills || []) {
    const witness = r.witnesses.find(returned);
    const bag = r.head && returned(r.carrier) && (!r.carrier.isPlayer || !info.down);
    const named = r.src.isPlayer && lordFoe(r.foe);
    r.proven = !!(bag || witness || named);
    if (!r.proven) continue;
    if (r.src.isPlayer) {
      if (r.foe.type === 'busho') { t.busho.push(r.foe.name || '敵武将'); rt.grantTitle('busho'); }
      else if (r.foe.type === 'samurai') t.c.samurai++;
      else t.c.ashigaru++;
      if (bag) { t.c.heads++; bagProofs++; } else spokenProofs++;
      rt.grantTitle('firstBlood');
      if (r.foe.type === 'busho') t.special = { label: `討ち取りの証：${r.foe.name || '敵武将'}。${bag ? '首袋を差し出した' : witness ? `${witness.name || '味方の兵'}が名乗りと討ち取りを証言した` : '討ち取りの名乗りが戦場に響いた'}`, pts: 0 };
    } else {
      if (r.src.isSub || r.src.isTomo) r.src.kills++;
      if (r.src.isSub) t.c.subKills++;
    }
  }
  // 戦固有の「城将を討った」なども、倒しただけでは褒美にしない。追撃・制圧の任務は別の働き。
  t.specials = t.specials.filter((s) => {
    if (!(s.pts > 0) || /追い討/.test(s.label) || !/討ち取|を討った|を討つ/.test(s.label)) return true;
    return (rt.meritKills || []).some((r) => r.proven && (r.src.isPlayer || r.src.isSub) &&
      ((r.foe.name && s.label.includes(r.foe.name)) || (/城将|侍大将|一騎打ち/.test(s.label) && r.foe.type === 'busho')));
  });
  if (bagProofs || spokenProofs) t.special = { label: `討ち取りの証：首袋で${bagProofs}人分、味方の証言で${spokenProofs}人分を確かめた`, pts: 0 };
  const first = rt.meritFirstSpear;
  if (first?.src.isPlayer && first.witnesses.some(returned)) t.special = { label: '一番槍。味方が先駆けを証言した', pts: 30 };
  if (rt.meritFirstIn?.src.isPlayer && !info.down && rt.meritFirstIn.witnesses.some(returned)) t.special = { label: '一番乗り。味方が乗り入れを証言した', pts: 30 };   // K1976
  const brk = (rt.meritBreaks || []).length;
  const stp = rt.meritStops || 0;
  if (stp && !brk && !info.down) t.special = { label: stp === 1 ? '騎馬を止めた' : `騎馬を${stp}騎止めた`, pts: Math.min(stp, 3) * 10 };
  if (brk && !info.down) t.special = { label: brk === 1 ? '敵の組を崩した' : `敵の組を${brk}つ崩した`, pts: Math.min(brk, 3) * 15 };
  if (rt.meritFirstHead?.src.isPlayer && rt.player.u.alive && !info.down) t.special = { label: '一番首。最初の首袋を差し出した', pts: 30 };
  if (!info.down && t.main === true) for (const s of t.specials) if (rearDuty.test(s.label)) s.pts = Math.max(s.pts, 40);
  // 戦固有の働きを最後に残し、一騎打ちなど既存の実績の判定も保つ。
  const lastIndex = t.specials.indexOf(scriptedLast);
  if (lastIndex >= 0) { t.specials.splice(lastIndex, 1); t.specials.push(scriptedLast); }
  hideMerit(rt);
}

// 一つの閉じた布袋を使い回す。首や切断の絵は作らず、足元をぼかす。
export function meritPose(rt) {
  const u = rt.player.u;
  const collecting = !rt.over && u.alive && rt.holdId?.startsWith('head');
  if (!collecting) { hideMerit(rt); return; }
  if (!rt.meritBag) {
    rt.meritBag = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 6), new THREE.MeshLambertMaterial({ color: 0x79684e }));
    rt.meritBag.scale.set(1, 1.3, 0.8); rt.meritBag.name = 'meritBag';
    u.mesh.add(rt.meritBag);
    rt.meritBlur = document.createElement('div');
    // 12/05 長久手の持ち主 ⑥写真 60秒：180px 固定の濃い茶の丸が画の真ん中に大きな玉として浮いた。首の辺りだけ（約0.8m）を、遠さに合わせた大きさで薄くぼかす。
    rt.meritBlur.style.cssText = 'position:fixed;width:90px;height:90px;transform:translate(-50%,-50%);border-radius:50%;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);background:rgba(var(--iro-sumi-4-c,70,60,45),.22);pointer-events:none;z-index:2';
    rt.meritBlurPoint = new THREE.Vector3();
    rt.meritBlur.setAttribute('aria-hidden', 'true'); rt.meritBlur.setAttribute('data-merit-blur', '');
    document.body.appendChild(rt.meritBlur);
  }
  rt.meritBag.visible = true;
  rt.meritBlur.hidden = false;
  const record = rt.meritKills.find((r) => rt.holdId === 'head' + r.foe.id);
  if (record) {
    if (rt.meritHidden && rt.meritHidden !== record.foe.mesh) {
      rt.meritHidden.visible = rt.meritHiddenVisible;
      rt.meritHidden = null;
    }
    if (!rt.meritHidden) rt.meritHiddenVisible = record.foe.mesh.visible;
    rt.meritHidden = record.foe.mesh;
    rt.meritHidden.visible = false;
    const p = rt.meritBlurPoint.set(record.foe.pos.x, record.foe.pos.y + 0.3, record.foe.pos.z).project(rt.camera);
    const px = (p.x + 1) * VIEW.w * 0.5, py = (1 - p.y) * VIEW.h * 0.5;
    const q = rt.meritBlurPoint.set(record.foe.pos.x, record.foe.pos.y + 0.7, record.foe.pos.z).project(rt.camera);
    const dia = Math.round(Math.min(120, Math.max(36, Math.abs(q.y - p.y) * VIEW.h * 0.5 * 2)));
    rt.meritBlur.style.left = `${px}px`;
    rt.meritBlur.style.top = `${py}px`;
    rt.meritBlur.style.width = rt.meritBlur.style.height = `${dia}px`;
  }
  const bend = Math.sin(rt.holdPct * Math.PI);
  rt.meritBag.position.set(0.22, 0.85 - bend * 0.35, 0.35);
  u.body.rotation.x = 0.55 * bend;
  if (u.armL) u.armL.rotation.x = -0.7;
  if (u.armR) u.armR.rotation.x = -0.9;
}

function hideMerit(rt) {
  if (rt.meritHidden) { rt.meritHidden.visible = rt.meritHiddenVisible; rt.meritHidden = null; }
  if (rt.meritBag) rt.meritBag.visible = false;
  if (rt.meritBlur) rt.meritBlur.hidden = true;
}

export function disposeMerit(rt) {
  hideMerit(rt);
  rt.meritBlur?.remove();
  if (rt.meritBag) { rt.meritBag.removeFromParent(); rt.meritBag.geometry.dispose(); rt.meritBag.material.dispose(); }
}
