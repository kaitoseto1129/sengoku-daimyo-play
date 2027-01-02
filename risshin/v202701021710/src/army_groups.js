// Army の手法：隊の動き（updateGroups・崩れ・立て直し・陣形の形・勝鬨）
// （units.js から分けた。中身は元のまま。外の係は今までどおり units.js から import してよい）
import { angleDiff } from './units.js';
import { doomStand } from './k708_real_death.js';
import { S as CD_S } from './settings.js';
import { groupSignal, signalWait } from './army_signals.js';
import { localClear, localPoint } from './army_local_way.js';
import { headUp, groupHead, surrenderOnRout } from './army_morale.js';
import { kakareCap } from './kakare.js';
import { K1976, nibanOshidashi, hatamotoEnmaru } from './k1976.js';   // 12/30 K1976：?k1976=1 で隊列の崩れた組は六割残っていても崩れる
import { check as yariMaeCheck } from './yari_mae.js';   // 12/09 kaito 関ヶ原「前線が崩れたら『槍、前へ』で撃ち手は後ろへ」（?yarimae=0 で前）
const SF0102 = !(typeof location !== 'undefined' && /[?&]k0102sf=0(&|$)/.test(location.search));   // 1/02 クラウドさ：的へ歩く「かかれ」の組は要を兵の真ん中に付けて歩かせる
const SB0102 = !(typeof location !== 'undefined' && /[?&]k0102sb=0(&|$)/.test(location.search));   // 1/02 クラウドさ：的へ寄せる「かかれ」の組は並び直しで要を元の持ち場へ戻さない
import { NE82SP, ne82Wrap } from './ne82_slot.js';   // 根の帳 N7：slotPos の二つ引数の包みを巻き直す（?ne82sp=1 の時だけ）
import { N4 } from './k1224_irekae.js';
const K1224RL = N4('k1224rl');

const K1212RD = typeof location === 'undefined' || !/[?&]k1212rd=0(&|$)/.test(location.search);   // 12/12 崩れの得物落としを一コマ二人まで（routStep）
// 12/26 kaito2 毎時（K265 刀根坂の布陣図の照らしで見つけた全戦共通の根）：戦の側が g.slotPos を (i, n) の二つだけで包むと（刀根坂の退く殿・志賀・長島・信貴山・比叡山・
//   battle_army_kit の寄せ）、「席を三つ目の入れ物に書かせて返りを見ない」呼び方は何も書かれず、入れ物の初めの (0,0) が席になる。遠い兵を持ち場へ据える手（tidyFar）が
//   刀根坂『山崎吉家の手』九人・『斎藤龍興の手』を陣から七十m 離れた戦場の真ん中 (0,0) の一点へ据えていた。返った席を入れ物へ写して使う。?try=1 の裏・?k1226sp=0 で前
const K1226SP = typeof location !== 'undefined' && /[?&]try=1(&|$)/.test(location.search) && !/[?&]k1226sp=0(&|$)/.test(location.search);
const slotInto = (g, i, n, p) => { const r = g.slotPos(i, n, p); if (K1226SP && r && r !== p) { p.x = r.x; p.z = r.z; } return p; };
// K1756 12/30：道を走る使番（courier.js が毎コマ置く）まで持ち場へ据え、次のコマで道へ戻る行き来になっていた。?k1756tc=0 で前
const K1756TC = typeof location === 'undefined' || !/[?&]k1756tc=0\b/.test(location.search);
const K1344 = typeof location === 'undefined' || !/[?&]k1344=0(&|$)/.test(location.search);   // 12/25 K1344：遠い兵を本人の見える内へ据え直さない
const SIDES = [-1, 1];

// 山腹で持ち場を詰める時も、先に置いた兵との間隔を残す。
function fitClear(army, g, q, mountain) {
  // 間隔の比べ（軽い）を足場の歩き確かめ（重い）より先にする。答えは同じ（K374 比叡山の山腹で一コマ約2ms）。
  if (mountain) {
    for (let i = 0; i < g._fitTakenN; i++) {
      const p = g._fitTaken[i];
      if ((p.x - q.x) ** 2 + (p.z - q.z) ** 2 < 0.64) return false;
    }
  }
  if (!localClear(army, g.anchor, q, mountain)) return false;
  if (mountain) {
    const p = g._fitTaken[g._fitTakenN] || (g._fitTaken[g._fitTakenN] = { x: 0, z: 0 });
    p.x = q.x; p.z = q.z; g._fitTakenN++;
  }
  return true;
}

// Army の手法（units.js の class Army に足す）
// 11/6 kaito BX・十六の1「戦場では兵も馬も走る（散歩のように歩かない）」：戦の中で動く隊の要は、駆け足より遅くしない。
//   徒歩の隊は毎秒 3.4m（行軍の縦隊は 3.0m）・騎馬の隊は毎秒 6.5m。わざと遅くした隊（竹束を押す・荷を運ぶ・城下の人＝1.6 未満）、
//   noRun の隊、主人公の組・供は今まで通り。敵の前で下がる隊（向き合ったままの引き足）も速めない。
// 進む時の並びの順（小さいほど前）：鉄砲・弓・旗と槍・侍・騎馬・大将・小者
function marchRank(u) {
  if (u.type === 'gun') return 0;
  if (u.type === 'bow') return 1;
  if (u.banner || u.stdHeld) return 2;
  if (u.type === 'busho') return 5;
  if (u.type === 'cavalry' || u.mounted) return 4;
  if (u.type === 'ashigaru') return 2;
  if (u.type === 'porter') return 6;
  return 3;
}
// 生きている兵どうしで持ち場の番号を入れ替えるだけ（討たれた者の番号は動かさない＝重なりを作らない）
function marchSort(g) {
  const us = [];
  for (const u of g.units) if (u.alive && !u.isPlayer && u.slot >= 0 && !u.fleeing) us.push(u);
  if (us.length < 4) return;
  const slots = us.map((u) => u.slot).sort((a, b) => a - b);
  us.sort((a, b) => marchRank(a) - marchRank(b) || a.slot - b.slot);
  const ty = g._slotTypes;
  for (let k = 0; k < us.length; k++) {
    const u = us[k]; u.slot = slots[k];
    if (ty && u.slot < ty.length) ty[u.slot] = u.type === 'cavalry' || u.mounted ? 'cavalry' : u.type;
  }
  g._mix = null;
}
function battlePace(g) {
  if (g.noRun || !(g.speed >= 1.6) || g.isPlayerSquad || g.isTomo) return 0;
  if (g.order === 'retreat' && g._foeNear) return 0;
  if (!(g._cavN-- > 0)) {   // 馬の多い隊かは二百回に一度だけ数え直す（乗り降り・討たれで変わる）
    let m = 0, n = 0;
    for (const u of g.units) if (u.alive) { n++; if (u.mounted) m++; }
    g._cav = n > 0 && m * 2 > n; g._cavN = 200;
  }
  return g._cav ? 6.5 : g.march ? 3.0 : 3.4;
}

export const ArmyGroups = {

  // ---------------- 部隊の更新 ----------------
  // 12/01 K738（6章の手3）：毎コマの updateGroups・shapeGroup の巡りは for…of でなく番号で読む（入れ物を作らない・同じ順・同じ値）
  updateGroups(frameDt) {
    for (let _a = this.groups, _k = 0, g; _k < _a.length && (g = _a[_k], true); _k++) {
      if (NE82SP && g.slotPos.length === 2) ne82Wrap(g);
      g.qualityGroupDt = (g.qualityGroupDt || 0) + frameDt;
      const changed = g.qualityOrder !== g.order || g.qualitySignal !== g.signalSerial;
      if (g.qualityFar && !changed && g.qualityGroupDt < 0.6) continue;
      const dt = g.qualityGroupDt; g.qualityGroupDt = 0;
      g.qualityOrder = g.order; g.qualitySignal = g.signalSerial;
      if (g._tateRe && (g._tatePath ? g.order !== 'path' || g.path !== g._tatePath || g.pathIdx > g._tateIdx : g.order !== 'move' || g.dest !== g._tateDest)) {
        g._tateRe = false; g._tatePath = null; g._tateDest = null;
      }
      for (let _a = g.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) if (u.loopWall && (!u.loopWall.alive || u.loopWall.opened)) { if (u.moveTo === u.loopP) u.moveTo = null; this.freeSama(u); }
      const n = g.count;
      if (n === 0) continue;
      // 死傷・逃亡で失った仲間は、声を掛けるだけでは戻らない。
      // 戦固有の不退転と町の者は、この共通の崩れ判定から外す。
      if (!g.noRout && !g.civ && g.initial > 0) {
        // 未上陸の控えは、目前で戦う隊の死傷を薄めない。
        // オンラインの名目1000の備（g.pvpBack・army4k.js）だけは、描かれない後ろの兵（reserveCount）も立っている者に数える（前の数十人の死傷で千人が崩れない）
        let ready = g.pvpBack ? (g.reserveCount || 0) : 0, represented = g.initial + (g.pvpBack ? (g.reserveCount || 0) : 0);
        for (let _a = g.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) {
          // 旗へ呼び戻せる個人の退避を、取り戻せない死傷と同じに数えない。
          const returning = g.isPlayerSquad && !g.routed && !g.noRally && !g.fleePath?.length && u.moraleFleeDir &&
            !u.gone && !u.dropped && u.wpnKind !== 'none' && !u.rearWound && !u.noTarget && !u.downed &&
            !(u.pinT > this.time) && !u.dragging && u.hp >= u.maxHp * 0.35;
          if (u.alive && (!u.fleeing || returning) && !u.woundOut) ready++;
          // 無傷の置き換えは退場時に初期人数と持ち場を詰めている。
        }
        if (represented > 0) { g._leftFrac = ready / represented; g.morale = Math.min(g.morale, Math.max(0, 100 - 97.5 * (1 - ready / represented))); }   // K645①：兵が二割を切ってから崩れる（以前は 130＝四割）
      }
      // 崩れた部隊は、戦の筋書きが号令を出しても逃げ続ける（bot の報告から。自分の組は号令で立て直せる）
      if (g.routed && g.order !== 'flee' && !g.isPlayerSquad) g.order = 'flee';
      // 背を向けてよいのは、退く下知が出た時と、その組の頭（侍大将・組頭）が討たれた時だけ。頭が生きている組は死ぬまで向かってくる（十八の4・二十二の1）。
      //   11/7 共通：頭を決めていない組も、武将・侍・足軽大将の順に頭を一人決めて同じ決まりに（groupHead）
      // 11/12 爽快感2 押し崩し：士気の尽きた敵の組（頭は名の無い侍・足軽大将）は、目の前の 9m に自分の倍近い敵が詰めると、
      //   頭ごとまとめて背を向ける（一人ずつ倒さなくても隊が割れる）。名のある武将の組・不退転・自分の側の組は今までどおり
      let pushBreak = false;
      if (!g.routed && !g.noRout && !g.civ && !g.isPlayerSquad && g.morale < 12 && n >= 4 &&
          ((g._pushChkT = (g._pushChkT || 0) - dt) <= 0)) {
        g._pushChkT = 0.5;
        const pTeam = this.groups.find((o) => o.isPlayerSquad)?.team;
        const h = groupHead(g);
        if ((pTeam === undefined || g.team !== pTeam) && h && !h.name && h.type !== 'busho' && !h.isTaisho &&
            !g.units.some((u) => u.alive && (u.name || u.isTaisho || u.invuln))) {
          const c = g.center();
          let foes = 0, mine = 0;
          for (let _a = g.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) if (u.alive && !u.fleeing && !u.woundOut) mine++;
          this.forNear(c.x, c.z, 9, (o) => { if (o.alive && o.team !== g.team && !o.fleeing && !o.woundOut && !o.civ && !o.noTarget && Math.hypot(o.pos.x - c.x, o.pos.z - c.z) <= 9) foes++; });
          pushBreak = (g._leftFrac ?? 1) < 0.2 && foes >= 4 && foes >= mine * (g.morale < 5 ? 1 : 1.5);   // K645①：押し崩しも二割を切ってから
        }
      }
      if (!g.routed && (g.winRout || !g.noRout && !this.noRout && (g.morale < 22 && (g._leftFrac ?? 0) < 0.2 && (!headUp(g) || pushBreak) || K1976 && (g._leftFrac ?? 1) < 0.5 && (g.integrity ?? 100) < 25 && (!headUp(g) || (g._leftFrac ?? 1) < 0.35)))) {   // kaito_play_1211 の16：勝ちの締めでは頭や兵が残る敵の組も背を向ける（battle.js winRout）   // K645①：頭が討たれても、兵が二割を切るまでは組として崩れない（個人は恐れで退く）
        g.routed = true; g._routWhy = pushBreak ? 'push' : 'head';
        g.order = 'flee';
        // 崩れは「ほつれ」から：後ろの段と端の者が先に逃げ出し、前の中ほどの者は 1〜3 秒遅れて背を向ける
        const c = g.center(), f = g.forward();
        // 逃げる向きが決まっていなければ、近くの敵の重心から離れる向きへ（敵が見えなければ隊の後ろへ）
        if (!g.fleeSet) {
          let ex = 0, ez = 0, en = 0;
          this.forNear(c.x, c.z, 50, (o) => { if (o.alive && o.team !== g.team && !o.fleeing && Math.hypot(o.pos.x - c.x, o.pos.z - c.z) <= 50) { ex += o.pos.x; ez += o.pos.z; en++; } });
          let dx = en ? c.x - ex / en : -f.x, dz = en ? c.z - ez / en : -f.z;
          const dl = Math.hypot(dx, dz);
          if (dl > 0.5) { dx /= dl; dz /= dl; } else { dx = -f.x; dz = -f.z; }
          // 退く先は自分の城・本陣の方（同じ方の総大将の居場所）。四方八方に散らない（十八の4・BZ「大坂城の方へ退く」）。
          //   本陣が敵の向こうにある時（逃げる向きと真逆）は、敵から離れる向きのまま
          let home = null;
          for (let _a = this.units, _k = 0, o; _k < _a.length && (o = _a[_k], true); _k++) if (o.alive && o.isTaisho && o.team === g.team && o.group !== g) { home = o; break; }
          if (home) {
            let hx = home.pos.x - c.x, hz = home.pos.z - c.z;
            const hl = Math.hypot(hx, hz);
            if (hl > 15) { hx /= hl; hz /= hl; if (hx * dx + hz * dz > -0.3) { dx = hx; dz = hz; } }
          }
          g.fleeDir = { x: dx, z: dz };
        }
        let dMin = 0, dMax = 0, lMax = 0;
        const al = g.units.filter((u) => u.alive);
        for (const u of al) {
          const dx = u.pos.x - c.x, dz = u.pos.z - c.z, d = dx * f.x + dz * f.z, l = Math.abs(dx * f.z - dz * f.x);
          dMin = Math.min(dMin, d); dMax = Math.max(dMax, d); lMax = Math.max(lMax, l);
        }
        for (const u of al) {
          const dx = u.pos.x - c.x, dz = u.pos.z - c.z;
          const fr = dMax - dMin > 0.5 ? ((dx * f.x + dz * f.z) - dMin) / (dMax - dMin) : 0.5;
          const ed = lMax > 0.5 ? Math.abs(dx * f.z - dz * f.x) / lMax : 0;
          // 後ろの段は 0.2〜0.6 秒、前の段の端は 1.5 秒ほど、前の中ほどは 3 秒ほど踏みとどまる
          u.routIn = u.isPlayer ? 0 : 0.2 + 1.9 * fr * (1 - 0.5 * ed) * (0.85 + Math.random() * 0.3) + Math.random() * 0.4;
          // 崩れた時に振りかぶっていた一撃は捨てる（背を向けるまでの間に、また斬りかかって見えないように）
          if (!u.isPlayer) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; u.cheer = 0; }
        }
        // 11/11 押し崩し：崩れた隊の近く（28m）で敵が迫っている味方の隊は、動揺して崩れやすくなる（一気に崩れる流れ）
        if (!g.isPlayerSquad) for (let _a = this.groups, _k = 0, o; _k < _a.length && (o = _a[_k], true); _k++) {
          if (o === g || o.team !== g.team || o.routed || o.noRout || o.civ || o.isPlayerSquad || !o.count) continue;
          const oc = o.center();
          if (Math.hypot(oc.x - c.x, oc.z - c.z) > 28) continue;
          let near = false;
          this.forNear(oc.x, oc.z, 20, (e) => { if (!near && e.alive && e.team !== g.team && !e.fleeing) near = true; });
          if (near) o.morale = Math.max(0, o.morale - 9);
        }
        if (K1976) nibanOshidashi(this, g, c, f);   // 12/30 K1976③：後ろに控える組が崩れた所へ押し出す（?k1976=1・既定切）
        surrenderOnRout(this, g);
        this.routStep(g, 0);
        if (!this.withdrawal && g.onRout) g.onRout(g);
        if (this.hooks.onRout) this.hooks.onRout(g);
      }
      if (g.routed && (g._routLeft || (g._routChkT = (g._routChkT || 0) - dt) <= 0)) { g._routChkT = 0.5; this.routStep(g, dt); }
      if (g.routed) this.rallyRouted(g, dt);
      if (g.victory) this.victoryCall(g);
      // 斬り合いが収まったら、組頭の「並び直せ」の声で一斉に持ち場へ戻る（一人ずつばらばらに戻らない）
      if (!g.routed && !g.isPlayerSquad) {
        if (!(g._engAt > this.time)) {
          // 初回はすぐ確認し、半秒ごとの全兵走査は隊ごとの八つの時刻へ分散する。
          // 長い停止や増援の後も同じ時刻へ戻し、次の確認が全隊で重ならないようにする。
          const phase = ((g.id || 0) % 8) / 8;
          g._engAt = (Math.floor(this.time * 2 - phase) + 1 + phase) * 0.5;
          const eng = g.units.some((u) => u.alive && u.target && !u.target.isStruct && u.target.alive && Math.abs(u.target.pos.x - u.pos.x) + Math.abs(u.target.pos.z - u.pos.z) < 6);
          if (eng) g._wasEng = this.time;
          else if (g._wasEng && this.time - g._wasEng > 2.5) {
            g._wasEng = 0;
            const voiceReady = u => u?.alive && !u.fleeing && !u.woundOut && !u.rearWound && !u.downed && !(u.pinT > this.time) && !(u.stagger > 0) && !u.dragging && !u.climb;
            const L = voiceReady(g.leader) ? g.leader : g.units.find(u => voiceReady(u) && (u.banner || u.stdHeld));
            if (L && L.camD < 50) this.play('eshout', L.pos, 0.5);
            for (let _a = g.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) if (u.alive && !u.target) u.aiT = 0.1 + Math.random() * 0.15;
          }
        }
      }
      // 崩れかけた敵勢は一度だけ後ろへ下がって立て直そうとする
      // 崩れかけた隊から、弱気な叫びが上がる（近くの隊だけ）
      if (!g.routed && !g.wavered && g.morale < 30 && n >= 3 && this.hooks.onWaver) {
        g.wavered = true;
        const P = this.playerUnit;
        const c = g.center();
        if (P && Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 40) this.hooks.onWaver(g);
      }
      if (g.morale > 55) g.wavered = false;
      // 敵味方とも、崩れる前の立て直しは一度だけ。
      const reN = g.regrouped === true ? 1 : (g.regrouped || 0);
      const reMax = 1;
      if (!g.isPlayerSquad && !g.routed && !g.noRout && reN < reMax && g.morale < 35 && g.morale >= 22) {
        g.regrouped = reN + 1; g.regroupT = 6; g.regroupRecovered = false; g.regroupStart = this.time;
        // 知らせ（「敵が下がって立て直そうとしている」）は敵の隊の時だけ
        if (g.team !== 0 && this.hooks.onRegroup) this.hooks.onRegroup(g);
      }
      if (g.regroupT > 0) {
        g.regroupT = Math.max(0.1, g.regroupT - dt);
        if (!(g.regroupCheck > this.time) && this.time - g.regroupStart >= 3) {
          g.regroupCheck = this.time + 0.5;
          let ready = 0, arrived = 0, danger = false;
          const fx = Math.sin(g.facing), fz = Math.cos(g.facing);
          for (let _a = g.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) {
            if (!u.alive || u.fleeing || u.woundOut || u.rearWound || u.noTarget || u.dropped) continue;
            ready++;
            const slot = g.slotPos(u.slot, g.initial, g._slotProbe);
            const q = localPoint(this, u, u.moralePoint, g.anchor.x + (slot.x - g.anchor.x) * 0.6 - fx * 10, g.anchor.z + (slot.z - g.anchor.z) * 0.6 - fz * 10);
            if (Math.hypot(q.x - u.pos.x, q.z - u.pos.z) < 3 && (u.pos.x - g.anchor.x) * fx + (u.pos.z - g.anchor.z) * fz < -5 && !u.downed && !(u.pinT > this.time)) arrived++;
            if (u.atk || u.swing || this.nearestEnemy(u, 9, o => Math.abs(o.pos.y - u.pos.y) < 3 && localClear(this, u.pos, o.pos))) danger = true;
          }
          if (ready && arrived >= Math.ceil(ready * 0.7) && !danger) {
            g.regroupRecovered = true; g.regroupT = 0;
            // 死傷の上限は戻さず、鎮まった恐怖だけを戻す。
            for (let _a = g.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) if (u.alive && !u.fleeing && !u.woundOut && !u.rearWound) u.fright = Math.max(0, (u.fright || 0) - 8);
            if (this.hooks.onRegroupReady) this.hooks.onRegroupReady(g);
          }
        }
      }
      // 敵味方とも組頭が鼓舞する。退く下知や、筋書きで崩れた士気は戻さない。
      // 頭の指定がない組も侍が声を掛ける。指定された大将や討死の判定は変えない。
      if (g._rallyLeader === undefined) g._rallyLeader = g.units.find((u) => u.type === 'busho') || g.units.find((u) => u.type === 'samurai') || null;
      const rallyLeader = g.leader || g._rallyLeader;
      if (!g.isPlayerSquad && !g.routed && g.morale >= 22 && g.order !== 'retreat' && g.order !== 'flee' && rallyLeader && rallyLeader.alive && !rallyLeader.fleeing && !rallyLeader.woundOut && !rallyLeader.rearWound && !rallyLeader.downed && !(rallyLeader.pinT > this.time) && !(rallyLeader.stagger > 0) && g.units.some((u) => u.alive && u.target)) {
        g.rallyT = (g.rallyT ?? 8 + Math.random() * 6) - dt;
        if (g.rallyT <= 0) {
          g.rallyT = 12 + Math.random() * 6; g.morale = Math.min(100, g.morale + 6); if (!rallyLeader.restThreat && !rallyLeader.atk && !rallyLeader.swing) rallyLeader.cheer = 1; this.play('eshout', rallyLeader.pos, 0.7);
          // 采配に応えて、手の空いた兵が「応」と得物を突き上げる
          for (let _a = g.units, _k = 0, o; _k < _a.length && (o = _a[_k], true); _k++) if (o.alive && o !== rallyLeader && !o.atk && !o.swing && !o.fleeing && !o.restThreat && !o.woundOut && !o.rearWound && !o.downed && !(o.pinT > this.time) && !(o.stagger > 0) && !o.dragging && !o.climb && !o.bind && Math.random() < 0.45) o.cheer = 0.6 + Math.random() * 0.3;
        }
      }
      if (K1976) hatamotoEnmaru(this, g);   // 12/30 K1976④：総大将の組は隊列が乱れたら円陣に（?k1976=1・既定切）
      // 組頭がいるだけで打ち合い中の恐怖を消さない。安全な所で息を整える。
      if (!g.routed) {
        const danger = g.units.some((u) => u.alive && !u.fleeing && (u.restThreat || u.atk || u.swing));
        g.calmT = danger ? 0 : (g.calmT || 0) + dt;
        if (g.calmT > 4) {
          if (g.leader && g.leader.alive && !g.leader.fleeing && !g.leader.woundOut && !g.leader.rearWound && !g.leader.downed && !(g.leader.pinT > this.time)) g.morale += 0.4 * dt;
          if (g.isPlayerSquad && g.morale < 85) g.morale += dt;
        }
      }
      g.morale = Math.max(0, Math.min(100, g.morale));
      this.uniqueSlots(g);
      this.fitGroupSlots(g);
      groupSignal(this, g);
      const waiting = signalWait(this, g);
      if (!waiting && (g.order === 'move' || g.order === 'retreat') && g.dest) {
        const dx = g.dest.x - g.anchor.x, dz = g.dest.z - g.anchor.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.3) {
          // 口（army.chokes）で兵が詰まっている時は、要（anchor）も足並みに合わせて足踏みする
          //   （下知を出しても、隊の動きがすぐには追いつかない＝反応が遅れて見える）
          let sp = Math.max(g.speed, battlePace(g));
          // 11/3 kaito AP13「戦では兵は歩かず走る」：敵の 60m の内へ寄せる隊（退く・行軍の縦隊は除く）は駆け足で
          if (g.order === 'move' && !g.march && !g.noRun && g._foeRun) sp = Math.max(sp, 3.9);
          // 11/3 kaito BH：味方の隊は自分と同じ速さで進む。自分が隊の先へ出たら（80m の内）駆け足で追う
          if (g.order === 'move' && g.team === 0 && !g.noRun && !g.isPlayerSquad && !g.isTomo && this.playerUnit?.alive) {
            const pu = this.playerUnit, ahead = ((pu.pos.x - g.anchor.x) * dx + (pu.pos.z - g.anchor.z) * dz) / d;
            if (ahead > 10 && ahead < 80) sp = Math.max(sp, 3.9);
          }
          if (this.chokes && this.chokes.length && g.units.some((u) => u.alive && u._gated)) {
            const c = g.center(g._centerProbe), lag = Math.hypot(c.x - g.anchor.x, c.z - g.anchor.z);
            if (lag > n * 0.6 + 6) sp = g.speed * 0.25;
          }
          if (this._kakare) { const kc = kakareCap(this, g); if (kc) sp = Math.min(sp, kc); }   // 12/09 kaito：かかれまでは歩いて寄せる（kakare.js）
          // 12/14 kaito「進む時はみんな隊列を」：要が兵の足より先へ走り、兵が置き去りになって散らばっていた（関ヶ原の井伊の手は平均25m遅れ）。
          //   半秒ごとに持ち場からの遅れ（平均）を見て、遅れたら歩みを落とし、大きく遅れたら待つ（十二秒待っても揃わなければ歩きで進む）
          if (g.order === 'move' && !g.isPlayerSquad && !g.isTomo) {
            sp = this.marchPace(g, sp, dt);
          }
          const s = Math.min(d, sp * dt);
          g.anchor.x += dx / d * s; g.anchor.z += dz / d * s;
          if (d > 2 && g.order !== 'retreat') g.facing = Math.atan2(dx, dz);
        } else if (g.onArrive && this.groupArrived(g)) { const f = g.onArrive; g.onArrive = null; f(g); }
      }
      if (!waiting && g.order === 'path' && g.path) {
        const p = g.path[g.pathIdx];
        if (p) {
          const dx = p[0] - g.anchor.x, dz = p[1] - g.anchor.z;
          const d = Math.hypot(dx, dz);
          // 隊列の最後尾が遅れすぎたら先頭を待たせる
          const c = g.center(g._centerProbe);
          const lag = Math.hypot(c.x - g.anchor.x, c.z - g.anchor.z);
          // 列が伸びすぎたら先頭は止まって待ち、少し伸びた時は歩みを落とす（列が伸び縮みして見える）
          //   六秒詰まった時は道幅と持ち場を伝え直し、後列を置き去りにしない。
          if (!(g._tailCheckAt > this.time)) {
            g._tailCheckAt = this.time + 0.5; g._tailLag = 0;
            for (let _a = g.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) if (u.alive && !u.fleeing && !u.woundOut && !u.rearWound && !u.noTarget && !u.downed && !(u.pinT > this.time)) {
              // 半秒ごとの全員の点検でも、設営時の座標を使い回す。
              const home = g.slotPos(u.slot, g.initial, g._slotProbe);
              g._tailLag = Math.max(g._tailLag, Math.hypot(home.x - u.pos.x, home.z - u.pos.z));
            }
          }
          // g.tailTol：長い九十九折りを登る縦隊（木ノ芽峠の先手・後備え）は、列の伸びをこの m だけ多めに許して歩みを落とさない（既定 0＝今まで通り）
          const tol = g.tailTol || 0, tailLag = Math.max(0, (g._tailLag || 0) - tol);
          const rawFar = tailLag > 10 || lag > n * 1.2 + 10 + tol;
          g._waitT = rawFar ? (g._waitT || 0) + dt : 0;
          if (rawFar && g._waitT > 6 && !(g._routeHelpAt > this.time)) {
            g._routeHelpAt = this.time + 2; g._fitAt = 0;
            this.fitGroupSlots(g);
            for (let _a = g.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) if (u.alive && !u.fleeing && !u.target) u.aiT = 0;
          }
          // 十五秒待っても届かない者（持ち場が崖や建物の中・追手と組み合ったまま）で、隊を止め続けない。
          //   比叡山の先手・金ヶ崎の殿が一人の遅れで何分も止まり、戦が進まなかった（10/27）。遅れた者は自分の持ち場を追って歩く。
          const overdue = rawFar && g._waitT > 15;
          const far = rawFar && !overdue;
          let gsp = Math.max(g.speed, battlePace(g));
          if (this._kakare) { const kc = kakareCap(this, g); if (kc) gsp = Math.min(gsp, kc); }   // 12/09 kaito：かかれまでは歩いて寄せる（kakare.js）
          let sp = far ? 0 : overdue ? gsp * 0.7 : tailLag > 5 || lag > n * 0.9 + 6 + tol ? gsp * (g.march || g.noRun ? 0.3 : 0.55) : gsp;   // 11/6 BX：駆ける隊は遅れを待つ時も歩きまで落とさない
          if (!far && !g.isPlayerSquad && !g.isTomo) sp = this.marchPace(g, sp, dt);   // 12/14 隊列：道を進む隊も、持ち場から遅れた兵を待つ
          const next = g.path[g.pathIdx + 1], probe = g._routeProbe || (g._routeProbe = { x: 0, y: 0, z: 0 });
          let narrowTurn = false;
          if (next && Math.abs(angleDiff(g._face ?? g.facing, Math.atan2(next[0] - p[0], next[1] - p[1]))) > 0.35) {
            const h = Math.atan2(next[0] - p[0], next[1] - p[1]), w = Math.max(2, g.halfWidth());
            for (const side of SIDES) {
              probe.x = p[0] + Math.cos(h) * w * side; probe.z = p[1] - Math.sin(h) * w * side;
              if (!localClear(this, g.anchor, probe)) narrowTurn = true;
            }
          }
          if (d < 1 && !far && (!narrowTurn || tailLag < 3.5 || overdue)) g.pathIdx++;
          else if (d >= 1) {
            g.anchor.x += dx / d * Math.min(d, sp * dt);
            g.anchor.z += dz / d * Math.min(d, sp * dt);
            const want = Math.atan2(dx, dz);
            g.facing += angleDiff(g.facing, want) * Math.min(1, dt * 2);
          }
        } else if (g.onArrive && this.groupArrived(g)) { const f = g.onArrive; g.onArrive = null; f(g); }
      }
      g._readyCount = n;
      this.shapeGroup(g, dt);
    }
  },

  // 一秒ごとに、生きている兵の持ち場の番号が重なっていないかを見る。組替え・増援・人数の詰めで同じ番号が二人に付くと、
  //   二人とも同じ一点を目指して重なったまま止まる（kaito 10/27）。重なった者だけ、空いている番号へ移す。
  uniqueSlots(g) {
    if (g._slotChkAt > this.time) return;
    // 初回はすぐ直し、以後は一秒を十六に分けて隊ごとに散らす。停止後も同時刻へ戻さない。
    const phase = ((g.id || 0) % 16) / 16;
    g._slotChkAt = Math.floor(this.time - phase) + 1 + phase;
    const used = g._slotUsed, pass = ++g._slotPass, dup = g._slotDuplicates;
    // 表を消して登録し直すと毎秒内部の領域を作り直すので、今回の検査番号で区別する。
    dup.length = 0;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.slot < 0) continue;
      if (used.get(u.slot) === pass) dup.push(u); else used.set(u.slot, pass);
    }
    if (!dup.length) return;
    let s = 0;
    for (const u of dup) {
      while (used.get(s) === pass) s++;
      u.slot = s; used.set(s, pass);
    }
    dup.length = 0;
    g._mix = null;
  },

  // 半秒ごとに道幅と持ち場を整える。入れ物は隊が持ち、通れない端を到着条件にしない。
  fitGroupSlots(g) {
    if (g._fitAt > this.time || g.routed || g.civ) return;
    const mountain = !!this.world.def.mountainFormation;
    // 守備位置が固定の円陣も、退く下知では幕の口へ幅を詰める。
    if ((g.fixed || g.formation === 'ring') && g.order !== 'path' && g.order !== 'move' && g.order !== 'retreat' && !g.onArrive) {
      g._routeCols = 0; g._slotFit = null; return;
    }
    if (!mountain && g.order !== 'move' && g.order !== 'path' && g.order !== 'retreat' && !g.onArrive) { g._routeCols = 0; g._slotFit = null; return; }
    // 道に沿う二列の持ち場は、要からの直線で測らない。折れの内側の切岸を横切ってしまう。
    if (g.roadColumn && g.order === 'path' && g.pathIdx > 0 && g.formation === 'column') {
      g._routeCols = 0; g._slotFit = null; return;
    }
    // 初回はすぐ調べ、以後は半秒を八つに分けた隊ごとの時刻へ散らす。
    // 遅いコマや増援の後も同じ時刻へ戻し、全隊が再び同時に調べないようにする。
    const phase = ((g.id || 0) % 8) / 8;
    g._fitAt = (Math.floor(this.time * 2 - phase) + 1 + phase) * 0.5;
    const q = g._fitProbe || (g._fitProbe = { x: 0, y: 0, z: 0 });
    const fit = g._slotFit || (g._slotFit = []);
    if (mountain) { g._fitTaken ||= []; g._fitTakenN = 0; }
    g._fittingSlots = true;
    g._routeCols = 0;
    if ((g.order === 'path' || g.order === 'move' || g.order === 'retreat') && g.formation !== 'ring' && !g.cav && !g.isGun && !g.cavShare) {
      const layout = g.layout(g.initial, g._slotLayout), h = g._face ?? g.facing;
      let width = layout.cols;
      for (; width > 1; width--) {
        let clear = true;
        for (const side of SIDES) {
          q.x = g.anchor.x + Math.cos(h) * layout.sp * (width - 1) * 0.5 * side;
          q.z = g.anchor.z - Math.sin(h) * layout.sp * (width - 1) * 0.5 * side;
          if (!localClear(this, g.anchor, q, mountain)) clear = false;
        }
        if (clear) break;
      }
      g._routeCols = width;
    }
    for (const u of g.units) if (u.alive && !u.fleeing && !u.woundOut && !u.rearWound) {
      const slot = g.slotPos(u.slot, g.initial, g._slotProbe), p = fit[u.slot] || (fit[u.slot] = { x: 0, z: 0 });
      p.x = p.z = 0;
      // 歩みだけ場内に収めると、到着判定が場外の持ち場を待ち続ける。
      const lim = (this.world.def.moveLim || 176) - 0.3;
      q.x = Math.max(-lim, Math.min(lim, slot.x));
      q.z = Math.max(-lim, Math.min(lim, slot.z));
      if (fitClear(this, g, q, mountain)) { p.x = q.x - slot.x; p.z = q.z - slot.z; continue; }
      // 要へ向かって幅を詰める。壁の反対側を持ち場にしない。
      //   詰めきって要の一点に皆を重ねない（kaito 10/27「一箇所に重なって動かない」）：四分の一まで詰めても通れなければ、
      //   要のまわりへ一人ずつ違う所（ひまわりの種の並び）を探す。
      let ok = false;
      for (let i = 1; i <= 5 && !ok; i++) {
        const k = 1 - i * 0.15;
        q.x = Math.max(-lim, Math.min(lim, g.anchor.x + (slot.x - g.anchor.x) * k));
        q.z = Math.max(-lim, Math.min(lim, g.anchor.z + (slot.z - g.anchor.z) * k));
        if (fitClear(this, g, q, mountain)) { p.x = q.x - slot.x; p.z = q.z - slot.z; ok = true; }
      }
      for (let j = 0; j < (mountain ? 12 : 3) && !ok; j++) {
        const m = Math.max(0, u.slot) + j * 7 + 1, a = m * 2.39996, r = 1.2 * Math.sqrt(m);
        q.x = Math.max(-lim, Math.min(lim, g.anchor.x + Math.sin(a) * r));
        q.z = Math.max(-lim, Math.min(lim, g.anchor.z + Math.cos(a) * r));
        if (fitClear(this, g, q, mountain)) { p.x = q.x - slot.x; p.z = q.z - slot.z; ok = true; }
      }
      // どこも通れない狭い所だけ、前と同じく要へ寄せる（押し合いが体を分ける）。
      if (!ok && mountain) {
        // 狭い場所でも全員を要へ重ねない。空くまで今いる足場を持ち場にする。
        p.x = u.pos.x - slot.x; p.z = u.pos.z - slot.z;
      } else if (!ok && localClear(this, g.anchor, g.anchor)) { p.x = g.anchor.x - slot.x; p.z = g.anchor.z - slot.z; }
    }
    g._fittingSlots = false;
  },

  // 要だけ先へ着いても次の任務へ進まない。戦ごとの指定があれば人数と範囲を優先する。
  groupArrived(g) {
    if (g._arriveCall === g.onArrive && g._arriveCheckAt > this.time) return false;
    g._arriveCall = g.onArrive; g._arriveCheckAt = this.time + 0.5;
    const status = g.arrivalStatus || (g.arrivalStatus = {});
    let ready = 0, arrived = 0, blocked = 0, gated = 0, delayed = 0;
    const radius = g.arriveRadius ?? 3.5;
    // 到着を待つ時だけ半秒ごとに持ち場を調べる。長い縦隊の後列も持ち場で判定する。
    for (const u of g.units) {
      if (!u.alive || u.gone || u.fleeing || u.woundOut || (u.noTarget && !g.arriveNoncombat)) continue;
      ready++;
      if (u.climb || u.downed || u.pinT > this.time) { delayed++; continue; }
      const slot = g.slotPos(u.slot, g.initial, g._slotProbe);
      if (this.wallBetween(u.pos, -1, slot)) { blocked++; continue; }
      if (u._gated) { gated++; continue; }
      if ((u.pos.x - slot.x) ** 2 + (u.pos.z - slot.z) ** 2 <= radius * radius) arrived++;
      // 近くの歩ける場所へ着いた兵は従来どおり数える。坂の内の持ち場は待つ理由だけに使う。
      else if (!this.world.walkable(slot.x, slot.z)) blocked++;
    }
    status.ready = ready; status.arrived = arrived; status.blocked = blocked; status.gated = gated; status.delayed = delayed;
    status.needed = Math.min(ready, g.arriveCount ?? Math.ceil(ready * 0.6));
    return ready > 0 && arrived >= status.needed;
  },

  // 崩れた隊の兵を、決まった遅れ（u.routIn）の順に逃がす。徒歩の兵は武器を捨てる。
  routStep(g, dt) {
    let left = 0;
    for (const u of g.units) {
      // 本人は自分で退く。隊の崩れで操作を奪ったり、得物を消したりしない。
      if (u.isPlayer) { u.routIn = undefined; continue; }
      if (doomStand(this, u)) { u.routIn = undefined; continue; }   // 討つと決めた名のある将は組が崩れても背を向けない（army_think.js DOOM_STAND）
      // 崩れた後にこの隊へ加わった者も、少し遅れて一緒に逃げる
      if (u.alive && !u.fleeing && u.routIn === undefined && !u.isPlayer) { u.routIn = 0.3 + Math.random() * 0.6; u.target = null; u.atk = null; }
      if (!u.alive || u.fleeing || u.routIn === undefined) continue;
      // 背を向けるまでの間も、斬りかからない（後ずさるだけ）
      if (u.target && !u.isPlayer) { u.target = null; u.atk = null; }
      u.routIn -= dt;
      if (u.routIn > 0) { left++; continue; }
      // 12/12 13時 クラウド 関ヶ原の持ち主（重さ・_f19_hikkakari 518.8秒 74ms＝崩れた隊の六人が同じコマで得物を落とし dropWeapon 37ms）：
      //   得物を地へ置く者は一コマ二人まで。残りは次のコマに背を向ける（遅れは数十 ms・数と順は同じ。?k1212rd=0 で前）
      if (K1212RD && u.wpn && u.wpn.parent && !u.dropped && !u.mounted) {
        if (this._rdT !== this.time) { this._rdT = this.time; this._rdN = 0; }
        if (++this._rdN > 2) { u.routIn = 1e-4; left++; continue; }
      }
      u.routIn = undefined;
      u.fleeing = true; u.target = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; u.cheer = 0; u.fleeT = this.time;
      if (u.wpn && u.wpn.parent && !u.dropped && !u.mounted) {
        this.dropWeapon(u);
        // 地面の武器を手の動きで回したり、骨のある人へ再び持たせたりしない。
        u.wpn = null; u.wpnKind = 'none';
        // 逃げる者の半分ほどは陣笠も脱ぎ捨てる（潰走の跡が地面に残る）
        if (Math.random() < 0.5) this.dropHat(u);
      }
    }
    g._routLeft = left;
  },

  // 再集結：崩れて逃げた味方の隊（自分の組は除く）は、敵のいない所まで逃げ切ると、組頭の旗の下にもう一度集まる（一度だけ）
  //   得物を捨てた者は逃げ続ける。敵の隊は戻らない（戦の定義が「崩した」ことを任務の成否に使うため）。g.noRally で止められる
  rallyRouted(g, dt) {
    if (g.isPlayerSquad) { this.rallySquad(g, dt); return; }
    if (g.team !== 0 || g.isPlayerSquad || g.noRally || g.civ || g.rallied || g.noRout ||
        !g.leader || !g.leader.alive || g.leader.dropped || g.leader.woundOut || g.leader.rearWound || g.leader.noTarget || g.leader.downed || g.leader.pinT > this.time) return;
    if (g._routAt === undefined) g._routAt = this.time;
    if ((g._rlT = (g._rlT || 0) - dt) > 0) return;
    g._rlT = 1;
    if (this.time - g._routAt < 16 || g._routLeft) return;
    const keep = g.units.filter((u) => u.alive && !u.isPlayer && !u.dropped && !u.downed && !(u.pinT > this.time) && !u.dragging && !u.woundOut && !u.rearWound && !u.noTarget && u.type !== 'porter');
    if (keep.length < Math.max(4, g.initial * 0.45)) {
      if (!g._rallyUnableSaid) { g._rallyUnableSaid = true; if (this.hooks.onRallyUnable) this.hooks.onRallyUnable(g); }
      return;
    }
    let x = 0, z = 0;
    for (const u of keep) { x += u.pos.x; z += u.pos.z; }
    const c = { x: x / keep.length, z: z / keep.length };
    // 敵が 45m の内にいれば、まだ逃げる
    let foe = false;
    this.forNear(c.x, c.z, 45, (o) => { if (!foe && o.alive && o.team !== g.team && !o.fleeing && !o.noTarget && Math.hypot(o.pos.x - c.x, o.pos.z - c.z) < 45 && Math.abs(o.pos.y - keep[0].pos.y) < 3 && localClear(this, keep[0].pos, o.pos)) foe = true; });
    if (foe) return;
    // 旗持ち（いなければ一番先を逃げた者）の所へ集まる。向きは来た方（敵のいる方）
    const fb = keep.find((u) => u.banner) || keep[0];
    g.routed = false; g.rallied = true; g.order = 'hold'; g.focus = null;
    g.anchor = { x: fb.pos.x * 0.5 + c.x * 0.5, z: fb.pos.z * 0.5 + c.z * 0.5 };
    g.facing = Math.atan2(-g.fleeDir.x, -g.fleeDir.z); g._face = g.facing;
    g.morale = 42; g.wavered = false; g.regrouped = Math.max(1, g.regrouped || 0); g.regroupT = 0;
    g.marching = false; g.dest = null; g.path = null;
    for (const u of keep) { u.fleeing = false; u.routIn = undefined; u.target = null; u.atk = null; u.confused = 0; u.aiT = 0.3 + Math.random() * 1.2; }
    // 組頭が采配を振って「集まれ」の声、兵は旗の下へ駆け寄る
    const L = g.leader && g.leader.alive && !g.leader.dropped ? g.leader : fb;
    L.cheer = 1;
    this.play('eshout', L.pos, 0.8);
    if (this.hooks.onRally) this.hooks.onRally(g);
  },

  // 11/18 K365：自分の組は崩れると二度と戻らず、号令も「届かず」のままだった（森部の槍止めの段で組の二隊が逃げ続けた）。
  //   組頭（本人）が生きていれば、逃げ出して八秒たち組の中ほどの十二m 内に敵がいなくなった所で（二十秒たてば敵が近くても）「ついて来い」に戻して本人の後ろへ集める。
  //   人数は足さない（動ける者が一人以下の時は battle.js の regroupSquad が隣の隊から回す）。g.noRally で止められる
  rallySquad(g, dt) {
    const P = this.playerUnit;
    // 12/24 K1224N4：決着の退き口（withdrawal）では、勝った側の自分の組まで立て直しが止まり「逃」のまま残っていた（有岡 12/12・号令『続け』の四人）→ 止めるのは退く側だけ。?try=1・?k1224rl=0 で前
    if (g.noRally || this.withdrawal && !(K1224RL && this.withdrawLosing !== undefined && this.withdrawLosing !== g.team) || !P?.alive || P.team !== g.team) return;
    if (g._routAt === undefined) g._routAt = this.time;
    if ((g._rlT = (g._rlT || 0) - dt) > 0) return;
    g._rlT = 1;
    if (this.time - g._routAt < 8) return;
    const keep = g.units.filter((u) => u.alive && !u.dropped && !u.downed && !u.dragging && !u.woundOut && !u.rearWound && !u.noTarget);
    if (!keep.length) return;
    let x = 0, z = 0;
    for (const u of keep) { x += u.pos.x; z += u.pos.z; }
    x /= keep.length; z /= keep.length;
    let foe = false;
    this.forNear(x, z, 12, (o) => { if (!foe && o.alive && o.team !== g.team && !o.fleeing && !o.noTarget && !o.civ && Math.hypot(o.pos.x - x, o.pos.z - z) < 12) foe = true; });
    if (foe && this.time - g._routAt < 20) return;
    g.routed = false; g.rallied = true; g.order = 'follow'; g.focus = null; g._routAt = undefined;
    g.morale = Math.max(g.morale || 0, 40); g.wavered = false; g.marching = false; g.dest = null; g.path = null;
    g.anchor = { x: P.pos.x, z: P.pos.z };
    for (const u of keep) { u.fleeing = false; u.routIn = undefined; u.target = null; u.atk = null; u.confused = 0; u.aiT = 0.3 + Math.random() * 1.2; }
    if (this.hooks.onRally) this.hooks.onRally(g);
  },

  // K353①：遠くへ動く隊を縦隊に組ませるか（shapeGroup が毎コマ聞く。行き先までの残りは半秒ごとに測る）
  autoMarch(g) {
    // 山の細道の戦（mountainFormation：小谷・比叡山…）は道幅に合わせた持ち場の詰め（fitGroupSlots）が要り、縦隊の持ち場が切岸に掛かって織田の新手が二十秒止まった（小谷 53回・11/17 act bot）。道に沿う縦隊（roadColumn）の隊も自分の並びを使う
    if (this.world.def.mountainFormation || g.roadColumn || g.fixed && g.order !== 'move' || g.formation === 'column') return false;   // 紙4（12/10 JPjoy・稲生の行軍の列が fixed で組まなかった）：fixed でも「行け」で遠くへ歩く間は縦隊に   // 持ち場が決まった隊・もう縦の隊も（小谷の織田の新手は fixed）
    if (this.world.def.noAutoMarch || g.cav || g.cavShare > 0.1 || g.isGun || g.isPlayerSquad || g.routed || g.civ || g.formation === 'ring' || (g.count ?? 0) < 6) return false;
    // 「かかれ」の隊も、大将の頭（ai.js の press・join）で持ち場ごと前へ歩く間は、60m 内に敵が来るまで縦隊で進む（一人ずつ遠い敵へ寄って塊が崩れていた）
    // 「待て」でも持ち場ごと運ばれて歩く隊（戸次川の旗本が備の塊に付く followFoe・depth_real の備が陣立てに付く）も同じ
    if (g.order === 'attack' || g.order === 'hold') {
      if (g.focus || g._foe60 || g.stay && !g._far || g.fixed || g.order === 'hold' && g._foeT === undefined) return false;
      if (g._amOn) { if ((g.anchorSpeed || 0) < 0.15) g._amOn = false; }
      else if ((g.anchorSpeed || 0) > 0.6) g._amOn = true;
      return !!g._amOn;
    }
    if (g.order !== 'move' && g.order !== 'path') return false;
    // 道を進む・行く隊は、20m 内に敵が来るまで縦隊を崩さない（38m で崩すと、桶狭間の行軍の段でも一度も組まなかった）
    if (g._foe20) return false;
    if (!(g._amAt > this.time)) {
      g._amAt = this.time + 0.5;
      const t = g.order === 'move' ? g.dest : g.path && g.path[g.path.length - 1];
      const tx = t ? (t.x ?? t[0]) : NaN, tz = t ? (t.z ?? t[1]) : NaN;
      const left = Number.isFinite(tx) ? Math.hypot(tx - g.anchor.x, tz - g.anchor.z) : 0;
      g._amOn = g._amOn ? left > 12 : left > 30;
    }
    return !!g._amOn;
  },

  // K360④（11/17 n-atsumi・kaito「隊列なら前に鉄砲隊を置いて撃てる」）：鉄砲・弓の混じった隊は、敵が近くにいない間に一度だけ、
  //   鉄砲・弓の者を前の列の持ち場（小さい番号）へ入れ替える。名のある者・旗持ち・組頭の持ち場は動かさない。騎馬混じり・鉄砲組・自分の組は除く
  gunsForward(g) {
    if (g._gunFwd || g.isGun || g.cav || g.cavShare > 0.1 || g.isPlayerSquad || g.routed || g._foeNear || g.marching || g.formation === 'ring' || g.formation === 'column') return;
    if (g.order !== 'hold' && g.order !== 'attack' && g.order !== 'yari') return;
    if (this.foeNear(g, 38)) return;   // 敵が間近の時は入れ替えない（入れ替えの歩きで隙を作らない）
    g._gunFwd = true;
    const free = g.units.filter((u) => u.alive && !u.gone && !u.isPlayer && !u.name && !u.stdHeld && u !== g.leader && u.type !== 'busho' && !u.mounted && u.slot >= 0);
    const shoot = free.filter((u) => (u.type === 'gun' || u.type === 'bow') && !u.sidearm), rest = free.filter((u) => !shoot.includes(u));
    if (!shoot.length || !rest.length) return;
    const slots = free.map((u) => u.slot).sort((a, b) => a - b);
    let i = 0;
    for (const u of shoot) u.slot = slots[i++];
    for (const u of rest) u.slot = slots[i++];
    g._fitAt = 0;
  },

  // 隊の形を整える：横の並びと歩調を保ち、鉄砲は段を入れ替える
  shapeGroup(g, dt) {
    if (!g._gunFwd && !(g._gfAt > this.time)) { g._gfAt = this.time + 2; this.gunsForward(g); }
    if (this._yariMae) yariMaeCheck(this, g);
    // 隊の要（anchor）の動く速さ（兵がそれに歩調を合わせる）
    if (g._ax === undefined) { g._ax = g.anchor.x; g._az = g.anchor.z; g.anchorSpeed = 0; }
    this.glideHold(g, dt);
    this.faceFoe(g);
    const av = Math.hypot(g.anchor.x - g._ax, g.anchor.z - g._az) / Math.max(dt, 1e-3);
    g.anchorSpeed += (Math.min(9, av) - g.anchorSpeed) * Math.min(1, dt * 4);
    g._ax = g.anchor.x; g._az = g.anchor.z;
    // 11/20 K481（kaito「見た目の強化」・三方ヶ原の武田の突撃 K467・k365-cloud-33）：def.chargeDust の戦だけ、駆けて寄せる塊（兵の速さの平均が秒2.6m 超）の後ろに
    //   高く舞う土煙を立て、大勢が来るのが遠くから分かるようにする。雨・川の中は出さない（ぬかるみ muddy 0.35 超の戦＝長篠・関ヶ原は、低く暗い泥しぶきの霞＝world_haze chargeCloud）。塊ごとに2.5秒に一つ、全体で一秒に二つまで、
    //   本人から 260m 内。煙は寄せの土煙だけの枠（world_haze chargeVeil 二十四粒・一つの束）。見通し（敵を見つける遠さ）には数えない
    const W = this.world;
    if (W && W.def.chargeDust && W.chargeVeil && !g.routed && !g.civ && (g.count ?? 0) >= 6 && this.time >= (g._cdAt || 0) && !(W.rainLevel > 0.3) && !CD_S.reduceMotion) {
      g._cdAt = this.time + 2.5;
      let sx = 0, sz = 0, sp = 0, n = 0, fx = 0, fz = 0;
      for (let _a = g.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) { if (!u.alive || u.gone || u.fleeing) continue; const v = Math.hypot(u.mv.x, u.mv.z); sp += v; fx += u.mv.x; fz += u.mv.z; sx += u.pos.x; sz += u.pos.z; if (++n >= 12) break; }
      const P = this.world.camRef?.position;
      if (n >= 4 && sp / n > 2.6 && (!P || Math.hypot(sx / n - P.x, sz / n - P.z) < 260)) {
        if (this.time >= (this._cdReset || 0)) { this._cdReset = this.time + 1; this._cdN = 0; }
        if ((this._cdN || 0) < 2) {
          this._cdN = (this._cdN || 0) + 1;
          const l = Math.hypot(fx, fz) || 1, cx = sx / n - fx / l * 6, cz = sz / n - fz / l * 6;   // 寄せる塊の少し後ろ（蹴立てた土が後ろへ残る）
          if (!W.inWaterAt || !W.inWaterAt(cx, cz)) W.chargeCloud?.(cx, cz, g.cav || g.cavShare > 0.3);
        }
      }
    }
    // 横隊は遠くへの移動でも横の並びを守る。縦隊は明示された行軍だけ。
    // 11/17 iMac n-atsumi（台帳 K353①・kaito「移動する時にちゃんと陣を組んでいかないと、ただみんなで散歩してるみたいに見える。全戦に対してそう」）：
    //   遠く（残り30m 超）へ動く隊は、近くに敵がいない間は縦隊（行軍）に組んで進む。残り12m で今までの横の並びへ開く（_deployT の扇）。
    //   除く：騎馬・騎馬混じり・鉄砲組・自分の組・崩れ・円陣・6人未満・g.march === false の隊・def.noAutoMarch の戦
    const march = g.march === true && (g.order === 'move' || g.order === 'path') || g.isPlayerSquad && g.order === 'follow' && !!g._sqMarch && !g.routed && (g.count ?? 0) >= 3 || g.march !== false && this.autoMarch(g);   // 紙4（12/10 JPjoy）：自分の組も歩く間は縦隊（player_command.js の _sqMarch）
    g._foeT = (g._foeT || 0) - dt;
    if (g._foeT <= 0 && (g.order === 'move' || g.order === 'path' || g.order === 'retreat' || g.order === 'attack' || g.order === 'hold' && (g.anchorSpeed > 0.4 || g._amOn))) { g._foeT = 0.5 + Math.random() * 0.2; g._foeNear = this.foeNear(g, 38); g._foe60 = g._foeNear || this.foeNear(g, 60); g._foe20 = g._foeNear && this.foeNear(g, 20); g._foeRun = g.order === 'move' && g._foe60; }
    // 停止は前から伝わる。後ろの段は歩いていた時の遅れを詰めて止まる。
    if (av < 0.05 && (g._advanceSpeed || 0) > 0.05) { g._stopT = this.time; g._stopSpeed = Math.min(4, g._advanceSpeed); }
    g._advanceSpeed = Math.min(9, av);
    g._t = this.time;
    const impulse = Math.abs(av - (g._lastAv ?? av)) / Math.max(dt, 0.001);
    const disorder = Math.min(1.5, Math.max(0, (av - 2.4) * 0.3) + Math.min(1, impulse * 0.06));
    g._wob = (g._wob || 0) + (disorder - (g._wob || 0)) * Math.min(1, dt * 2);
    g._lastAv = av;
    let rough = 0;
    const h = g._face ?? g.facing, fx = Math.sin(h), fz = Math.cos(h);
    for (let _a = g.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) {
      // 前のコマの押され方を置いておき、兵の更新順で支えの強さを変えない。
      u._lineRecoil = u.alive && !u.fleeing ? Math.max(0, -(u.push.x * fx + u.push.z * fz)) : 0;
      // 11/20 クラウドさ K459（kaito「後ろで何もないのに兵がゴキブリのようにせわしなく動き回る」）：止まって待つ隊（要が動かない）は足もとの乱れを数えない。
      //   前は持ち場へ寄る小さな歩みで乱れが立ち、乱れが持ち場をずらし、ずれた持ち場へまた歩く…で、戸次川の後ろの備が30秒に10m・20回向きを替えて動き続けた
      if (u.alive && !u.fleeing && u.moving > 0.1 && (g.anchorSpeed > 0.3 || g.marching)) rough = Math.max(rough, u._gated ? 1 : u._terrainFx?.loose ? 1 : Math.max(0, 1 - (u._terrainFx?.spd ?? 1)));
    }
    g._terrainLoose = (g._terrainLoose || 0) + (rough - (g._terrainLoose || 0)) * Math.min(1, dt * (rough > (g._terrainLoose || 0) ? 3 : 1.2));
    // 拍子は隊で一度だけ進める。兵が見えなくても、同じ歩調が続く。
    g._ph = (g._ph || 0) + dt * (3 + Math.min(1, g.anchorSpeed / 2.4) * 6);
    // 陣形を変えた直後の 2 秒は、並び直しの隙（受けにくく、当たりやすい）
    if (g._form0 !== undefined && g._form0 !== g.formation) {
      g._reformT = this.time + 2;
      // 槍衾に構える時は、一斉に穂先が下りる「ザッ」（具足の擦れと柄の打つ音）
      // K635③：木の柄の一斉の擦れ（yariBrace・人数で厚く）と具足の擦れ。前は門の板の音（wood）を一つ鳴らしていた
      if (g.formation === 'yari') { const c = g.anchor; this.play('yariBrace', c, 0.5 + Math.min(0.6, (g.count || 0) / 60)); this.play('kozane', c, 1); }
    }
    g._form0 = g.formation;
    // 12/14 kaito「進む時はみんな隊列を」：進み出す時に一度だけ、備の並びを組み直す（前に鉄砲・弓・旗と槍、中ほどに侍、後ろに騎馬と大将）。
    //   戦い始めたら（打ち合い・かかれ・崩れ）解き、次に進む時にまた組む
    if (g._marchOrd && (g.order === 'attack' || g.order === 'assault' || g.routed || g._meleeUntil > this.time)) g._marchOrd = false;
    else if (!g._marchOrd && (g.order === 'move' || g.order === 'path') && !g.isPlayerSquad && !g.isTomo && !g.cav && !g.isGun && !g.routed && !g.noMarchOrder && g.formation !== 'ring' && g.formation !== 'loose') {
      g._marchOrd = true; marchSort(g);
    }
    // 縦隊から横陣へ開く時刻（先頭から扇のように開く。後ろの者ほど遅れて横へ出る）
    if (g.marching && !march) g._deployT = this.time;
    g.marching = march;
    if (g._stepForm !== g.formation || g._stepMarch !== march || g._stepN !== g.initial || g._stepWidth !== g.width || g._stepSpacing !== g.spacing || g._stepYari !== g.yariRanks || g._stepRanks !== g.ranks || g._stepColW !== g.colW || g._stepGun !== g.isGun || g._stepCav !== g.cav || g._stepRouteCols !== g._routeCols || g._stepStretch !== g.stretch) {
      g._stepCols = g.layout(g.initial).cols;
      g._stepForm = g.formation; g._stepMarch = march; g._stepN = g.initial; g._stepWidth = g.width; g._stepSpacing = g.spacing;
      g._stepYari = g.yariRanks; g._stepRanks = g.ranks; g._stepColW = g.colW; g._stepGun = g.isGun; g._stepCav = g.cav; g._stepRouteCols = g._routeCols; g._stepStretch = g.stretch;
    }
    // 向きを変える：一斉にくるりと回らず、横に広い隊ほどゆっくり回る（外側の兵が歩いて回り込める速さ）
    if (g._face === undefined) g._face = g.facing;
    // 道の縦隊は列ごとに曲がる。後列全員が一斉に旋回できるまで待たせない。
    if (g.roadColumn && g.order === 'path' && g.pathIdx > 0 && g.formation === 'column') g._face = g.facing;
    const df = angleDiff(g._face, g.facing);
    if (Math.abs(df) > 1e-4) {
      const rate = Math.max(0.3, Math.min(1.6, 3 / Math.max(1, g.halfWidth())));
      // 大きな向き変え（15° より大きい）は、曲がる側の端を軸にした旋回に見せる：内の端はほぼその場で、外の端が大回りする
      //   （要 anchor は動かさない。回っている間だけ並びをずらし、回り終えるころに元へ戻す）
      const W = g._wh;
      if (!W || Math.sign(df) !== W.s) g._wh = Math.abs(df) > 0.26 && (g.formation === 'line' || g.formation === 'yari') && !g.marching && !g.isPlayerSquad
        ? { h0: g._face, s: Math.sign(df), p: -Math.sign(df) * g.halfWidth(), tot: Math.abs(df) } : null;
      let clear = true;
      const probe = g._turnProbe || (g._turnProbe = { x: 0, y: 0, z: 0 });
      if (!(g._turnCheckAt > this.time)) {
        // 初回はすぐ確認し、以後は隊ごとの時刻へ散らす。停止後の追い付き走査はしない。
        const phase = ((g.id || 0) % 16) * 0.2 / 16;
        g._turnCheckAt = (Math.floor((this.time + phase + 1e-9) / 0.2) + 1) * 0.2 - phase;
        const step = Math.sign(df) * Math.min(Math.abs(df), rate * 0.2);
        const cs = Math.cos(step), sn = Math.sin(step);
        for (let _a = g.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) if (u.alive && !u.fleeing && !u.woundOut && !u.rearWound) {
          const x = u.pos.x - g.anchor.x, z = u.pos.z - g.anchor.z;
          probe.x = g.anchor.x + x * cs + z * sn;
          probe.z = g.anchor.z - x * sn + z * cs;
          if (!localClear(this, u.pos, probe)) { clear = false; break; }
        }
        g._turnClear = clear;
      }
      if (g._turnClear !== false) g._face += Math.sign(df) * Math.min(Math.abs(df), rate * dt);
    } else g._wh = null;
    if (g._wh) {
      const W = g._wh, left = Math.abs(angleDiff(g._face, g.facing)), w = Math.min(1, left / Math.max(0.01, W.tot));
      const ox = W.p * (-Math.cos(W.h0) + Math.cos(g._face)), oz = W.p * (Math.sin(W.h0) - Math.sin(g._face));
      const offset = g._whPoint || (g._whPoint = { x: 0, z: 0 });
      offset.x = ox * w; offset.z = oz * w; g._whOff = offset;
    } else g._whOff = null;
    // 伏兵は隠れた移動でも旗を伏せる。敵を迎える時に姿と旗をそろえて明かす。
    if (g.hideFlags) {
      const up = !g.hidden && !g._ai?.ambushWait && (g.order === 'attack' || g.units.some(u => u.alive && !u.fleeing && (u.atk || u.swing)));
      for (let _a = g.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) if (u.flag) u.flag.visible = up;
      if (up) g.hideFlags = false;
    }
    // 号令を待っていた鉄砲組（holdFire）が「放て」を受けたら、その場で一斉に撃つ（組頭の号令を待たない）
    if (g.isGun) { if (g._hf && !g.holdFire) g.vCall = this.time; g._hf = !!g.holdFire; }
    // 鉄砲の段：前の段の者が倒れていたら、次の者を前へ
    if (g.isGun && g.front) {
      const n = g.initial, { cols, R } = g.layout(n);
      if (R > 1) for (let c = 0; c < cols; c++) {
        const cnt = Math.floor((n - 1 - c) / cols) + 1;
        let fr = g.front[c] || 0;
        for (let k = 0; k < cnt; k++) { const u = this.gunSlots(g)[c + fr * cols]; if (u && u.alive && u.type === 'gun' && !u.sidearm && !u.fleeing && !u.woundOut && !u.rearWound && !u.noTarget && u.gunAmmo !== 0) break; fr = (fr + 1) % cnt; }
        g.front[c] = fr;
      }
    }
  },

  // 12/14 kaito「隊列を組んでない組は一切なくして」：構える組の要（anchor）を台本が遠くへ一度に移すと、兵が一人ずつ新しい持ち場へ歩き、
  //   隊列がばらけた（関ヶ原の寺沢・旗本の前の備が8〜14m ばらけて歩いた）。一度に4mより飛んだ要は元へ戻し、隊列のまま駆け足で運ぶ。
  //   兵ごと移された（兵の真ん中が新しい要のそば）時は運ばない。g.noGlide で止められる
  glideHold(g, dt) {
    const hold = (g.order === 'hold' || g.order === 'yari' || g.order === 'attack' && !g._foeNear) && !g.isPlayerSquad && !g.routed && !g.noGlide && g.formation !== 'ring' && !(g.stay && g._hasCrouch);
    if (!g._glideTo) this.regroup(g);
    if (hold) {
      const jd = Math.hypot(g.anchor.x - g._ax, g.anchor.z - g._az);
      if (jd > 4) {
        const c = g.center(g._centerProbe);
        if (Math.hypot(c.x - g._ax, c.z - g._az) < Math.hypot(c.x - g.anchor.x, c.z - g.anchor.z) - 2) {
          const q = g._glideTo || (g._glideTo = { x: 0, z: 0 });
          q.x = g.anchor.x; q.z = g.anchor.z;
          g.anchor.x = g._ax; g.anchor.z = g._az;
        }
      }
    }
    const q = g._glideTo;
    if (!q) return;
    if (!hold) { g._glideTo = null; return; }
    const dx = q.x - g.anchor.x, dz = q.z - g.anchor.z, d = Math.hypot(dx, dz);
    if (d < 0.3) { g.anchor.x = q.x; g.anchor.z = q.z; g._glideTo = null; return; }
    const sp = this.marchPace(g, Math.max(g.speed || 2.2, 3.4), dt), k = Math.min(d, sp * dt);
    g.anchor.x += dx / d * k; g.anchor.z += dz / d * k;
  },
  // 12/14 kaito「隊列を組んでない組は一切なくして」：要（anchor）だけが兵から遠くに置かれた組（出した時の持ち場と兵の場所が違う・起こされて
  //   要が敵の方へ三十m 飛んだ）は、兵が一人ずつ遠くの持ち場へ駆け、ばらけたまま走った（桶狭間の織田の待ちの備・今川の起きた備が平均30m）。
  //   一秒に一度、相手を持たない兵の持ち場からの遅れの平均が8mを越え、兵の真ん中が要から8mより遠い時は、要を兵の真ん中へ戻して並び直し、
  //   そこから隊列のまま運ぶ（move は行き先のまま・構え／かかれは元の要へ glide）。同じ組は十五秒に一度まで。g.noGlide で止められる
  regroup(g) {
    if (g._rgT > this.time) return;
    g._rgT = this.time + 1 + (g.id % 10) * 0.05;
    if (g.isPlayerSquad || g.isTomo || g.routed || g.noGlide || g.formation === 'ring' || (g.count ?? 0) < 4) return;
    const o = g.order;
    // 1/02 クラウドさ（姉川 ?fawhy=1 の崩れの一位「味方の新手」attack・yari・要の速さ 0）：的（g.focus）へ歩く「かかれ」の組は、兵が的の点＋並びの差へ歩くのに
    //   要が出た所に残り、持ち場から八〜百m 離れて見えた。誰も斬り合っていない間は、一秒に一度、要を兵の真ん中へ付けて歩かせる
    //   （兵の行き先は的＋持ち場の差なので要を動かしても変わらない＝army_think の SF0102・units.js 遠景）。?k0102sf=0 で前
    if (SF0102 && o === 'attack' && !g.stay && g.focus?.alive) {
      let cx = 0, cz = 0, n = 0;
      for (const u of g.units) {
        if (!u.alive || u.isPlayer || u.fleeing || u.woundOut || u.downed || u.wkClash) continue;
        if (u.target || u.atk) return;
        cx += u.pos.x; cz += u.pos.z; n++;
      }
      if (n < 4) return;
      cx /= n; cz /= n;
      if (Math.hypot(cx - g.anchor.x, cz - g.anchor.z) < 3) return;
      g._glideTo = null; g.anchor = { x: cx, z: cz }; g._ax = cx; g._az = cz; g._fitAt = 0;
      return;
    }
    if (g._foeNear) return;
    if (!(o === 'move' && g.dest || o === 'hold' || o === 'yari' || o === 'attack' && !g.stay)) return;
    const p = g._slotProbe || (g._slotProbe = { x: 0, z: 0 });
    let s = 0, n = 0, cx = 0, cz = 0;
    for (const u of g.units) {
      if (!u.alive || u.isPlayer || u.fleeing || u.woundOut || u.downed || u.wkClash) continue;
      if (u._crouch) { g._hasCrouch = true; return; }
      if (u.target || u.atk) return;
      slotInto(g, u.slot, g.initial, p); const dd = Math.hypot(p.x - u.pos.x, p.z - u.pos.z);
      if (dd > 120) continue;   // はるか遠くに残った者（台本の将など）で真ん中をずらさない
      s += dd; cx += u.pos.x; cz += u.pos.z; n++;
    }
    if (n < 4 || s / n < 8) return;
    cx /= n; cz /= n;
    if (Math.hypot(cx - g.anchor.x, cz - g.anchor.z) < 8) return;
    // 1/02 クラウドさ（姉川・柴田勝家の備が隊列の崩れ二位 84）：的（g.focus）へ寄せる「かかれ」の組は、遠景の兵が的の周りの持ち場へ歩くのに（units.js 遠景）、
    //   並び直しの後に要が元の持ち場へ glide で戻り、要と兵が百五十m 離れた（寄れば兵が元の所へ引き返す）。要を兵の真ん中に置いたまま、間も三秒に（?k0102sb=0 で前）
    const toFoe = SB0102 && o === 'attack' && g.focus?.alive;
    g._rgT = this.time + (toFoe ? 3 : 15);
    if (o !== 'move' && !toFoe) { const q = g._glideTo || (g._glideTo = { x: 0, z: 0 }); q.x = g.anchor.x; q.z = g.anchor.z; }
    g.anchor = { x: cx, z: cz }; g._ax = cx; g._az = cz; g._fitAt = 0;
  },
  // 12/14 kaito「目標地点と逆の向きをしているのとかおかしい」：止まって構える組は、60m 内の一番近い敵に背を向けていたら敵の方へ向き直る（一秒に一度）。
  //   座所の組（g.stay）・円陣・g.noAutoFace は台本の向きのまま
  faceFoe(g) {
    if (g.isPlayerSquad || g.routed || g._glideTo || !(g.order === 'hold' || g.order === 'yari') || g.anchorSpeed > 0.3) return;
    if (g._afT > this.time) return;
    g._afT = this.time + 1 + (g.id % 10) * 0.05;
    this.tidyFar(g);
    this.pinUnreach(g);
    if (g.noAutoFace || g.formation === 'ring') return;
    if (g.units.some((u) => u.alive && u._crouch)) return;   // 床几に座る大将の組は台本の向きのまま
    const a = g.anchor;
    let best = null, bd = 60;
    this.forNear(a.x, a.z, 60, (o) => {
      if (!o.alive || o.team === g.team || o.fleeing || o.noTarget || o.civ || o.isStruct) return;
      const d = Math.hypot(o.pos.x - a.x, o.pos.z - a.z);
      if (d < bd) { bd = d; best = o; }
    });
    if (!best) return;
    const want = Math.atan2(best.pos.x - a.x, best.pos.z - a.z);
    if (Math.abs(angleDiff(g._face ?? g.facing, want)) > 2.09) g.facing = want;
  },

  // 12/14 kaito「隊列を組んでない組は一切なくして」・「柵や崖で着けない組は着ける所へ持ち場をずらす」：止まって構える組で、持ち場から2.5mより外れて
  //   止まったままの兵は、一度持ち場へ歩かせ直す。三秒たっても0.5m も寄れない（柵・崖・人垣の向こう）時は、立つ所を持ち場にずらす（g._pinOff・要と向きが変われば元へ）。
  //   一秒に一度（faceFoe の中）。名のある将・座る者・相手を持つ者は除く
  pinUnreach(g) {
    if (g._foeNear || g.units.some((u) => u.alive && (u.target || u.atk))) return;
    const p = g._slotProbe || (g._slotProbe = { x: 0, z: 0 }), h = g._face ?? g.facing, t = this.time;
    for (const u of g.units) {
      if (!u.alive || u.isPlayer || u.fleeing || u.name || u._crouch || u.woundOut || u.downed || u.climb || u.perch || u.wkClash || u.slot < 0) { if (u) u._pu = null; continue; }
      slotInto(g, u.slot, g.initial, p);
      const d = Math.hypot(p.x - u.pos.x, p.z - u.pos.z);
      if (d < 2.5) { u._pu = null; continue; }
      const P = u._pu;
      if (!P) { u._pu = { x: u.pos.x, z: u.pos.z, t, d }; u.settled = false; u._settled = false; u.aiT = 0; continue; }
      if (d < P.d - 0.5) { P.x = u.pos.x; P.z = u.pos.z; P.t = t; P.d = d; continue; }   // 寄れている
      if (t - P.t < 3) continue;
      const po = g._pinOff || (g._pinOff = []), q = po[u.slot] || (po[u.slot] = { x: 0, z: 0, ax: 0, az: 0, h: 0 });
      const on = Math.abs(q.ax - g.anchor.x) < 1 && Math.abs(q.az - g.anchor.z) < 1 && Math.abs(q.h - h) < 0.2, ox = on ? q.x : 0, oz = on ? q.z : 0;
      q.x = ox + u.pos.x - p.x; q.z = oz + u.pos.z - p.z; q.ax = g.anchor.x; q.az = g.anchor.z; q.h = h;
      u._pu = null;
    }
  },
  // 12/14 kaito「隊列を組んでない組は一切なくして」：構えて止まる組で、持ち場から2.5mより外れて立つ兵（出した時の並びと持ち場が違う・
  //   遠くで眠っていた）を、目に見えない遠さ（カメラから80mより遠い）にいる間だけ持ち場へ据える。近づいた時に兵が一人ずつ歩いて並び直す姿を見せない。
  //   名のある将・座る者・相手を持つ者は動かさない
  tidyFar(g) {
    const W = this.world;
    if (!W || !W.heightAt) return;
    const p = g._slotProbe || (g._slotProbe = { x: 0, z: 0 });
    for (const u of g.units) {
      // 12/14 天王寺の持ち主（act bot「兵が一息で飛んだ」★★★：80〜240m 先の本願寺の二の手が十m ずつ据え直されて見えていた）：遠い備は携帯130m・PC170m まで描くので、
      //   据えるのは描く遠さの外（180m）だけにし、意図した移しの印（warpedOnce）を付ける
      if (!u.alive || u.isPlayer || (u.isCourier && K1756TC) || u.fleeing || u.target || u.atk || u.name || u._crouch || u.woundOut || u.downed || u.climb || u.perch || u.wkClash || !(u.camD > 180)) continue;
      slotInto(g, u.slot, g.initial, p);
      if (Math.hypot(p.x - u.pos.x, p.z - u.pos.z) < 2.5) continue;
      // 12/25 K1344（Kaito zensen・kaito「近づいたら兵がワープしてくる」・全戦共通）：兵の今の所が描く遠さの外（180m）でも、据える先（持ち場）が本人の見える内だと、
      //   遠くの兵が一コマで 115〜220m 跳んで本人の 57〜81m に現れた（関ヶ原 描かず：大谷吉勝 179秒 (-217,84)→(-94,52)・大谷吉継の本陣・平塚為広・福島正則の手）。
      //   据える先もカメラから 180m より遠い時だけ据え、近い時は据えずに歩かせる（pinUnreach と兵の頭が持ち場へ歩かせる）。?k1344=0 で前
      if (K1344 && this._tfX != null && Math.hypot(p.x - this._tfX, p.z - this._tfZ) <= 180) continue;
      const y = W.heightAt(p.x, p.z);
      if (W.walkable && !W.walkable(p.x, p.z, y)) continue;
      u.pos.x = p.x; u.pos.z = p.z; u.pos.y = y; u.moveTo = null; u.heading = g._face ?? g.facing; u.warpedOnce = true;
      if (u.mesh) u.mesh.position.copy(u.pos);
    }
  },

  // 進む隊の歩み（12/14 kaito「進む時はみんな隊列を」）：半秒ごとに持ち場からの遅れ（平均）を見て、
  //   遅れたら歩きへ落とし、大きく遅れたら要を待たせる（十二秒待っても揃わなければ歩きで進む）。ai.js の備の寄せも使う
  marchPace(g, sp, dt) {
    if (!(g._mvLagAt > this.time)) {
      g._mvLagAt = this.time + 0.5;
      let s = 0, c = 0, far = 0, foot = false, v = 0;
      for (const u of g.units) if (u.alive && !u.isPlayer && !u.fleeing && !u.woundOut && !u.rearWound && !u.downed && !u.target && !(u.pinT > this.time)) {
        if (!u.mounted) foot = true;
        v += Math.hypot(u.mv.x, u.mv.z);
        const home = g.slotPos(u.slot, g.initial, g._slotProbe), dd = Math.hypot(home.x - u.pos.x, home.z - u.pos.z);
        if (dd < 40) { s += dd; c++; } else far++;
      }
      g._mvLag = far > c ? 40 : c ? s / c : 0; g._mvFoot = foot; g._mvV = c ? v / c : 0;   // 12/14：大半が40m より後ろ（要だけが先へ飛んだ）なら待つ
    }
    const lag = g._mvLag || 0;
    // 12/24 クラウド k06 持ち主（kaito 12/19「井伊と松平が遅い」）：戦の定義が徒にも駆け足（u._catchRun）を付けた隊は g.footRunCap（m/秒）まで要を出す。
    //   遅れの間も待たない（兵は駆け足 5.2 で追い付く）。平均十二m より遅れた時だけ七割（付けない隊は下の今まで通り）
    if (g.footRunCap) { g._mvWait = 0; return Math.min(sp, g.speed || sp, g.footRunCap * (lag > 12 ? 0.7 : 1)); }   // 速さは戦の定義の g.speed に従う（共通の battlePace で上げない）
    // 徒の混じる組は、徒が走り続けられる速さ（3.6）より先へ要を出さない（馬の速さで駆けて徒を置き去りにしない）
    if (g._mvFoot) sp = Math.min(sp, 3.6);
    // 12/19 クラウド（持ち主 k02）：筋書きが「駆けて寄せる」とした隊（g.paceFree）は遅れた兵を待たず、遅れの間は駆け足（徒3.0）で進む（遅れた兵は駆けて追い付く）。
    //   要の歩みを兵の歩みの六割五分へ落とすと、兵も要に合わせて歩むので一秒に一〜二m の輪から抜けられなかった（河田の砦の段で味方が五十〜百m 遅れた）
    if (g.paceFree) { g._mvWait = 0; return lag > 3.5 ? Math.min(sp, g._mvFoot ? 3.0 : 3.6) : sp; }
    g._mvWait = lag > 6.5 ? (g._mvWait || 0) + dt : 0;   // 12/14 隊列 四：崩れ（平均6m 越え）の手前で待つ
    if (lag > 6.5 && g._mvWait < 12) return 0;
    // 遅れたら、兵が実際に歩めている速さ（疲れ・馬の将の待ちを含む）の八割へ落として追い付かせる（駆け足のまま・歩きより遅くはしない）
    if (lag > 3.5) return Math.min(sp, g._mvFoot ? 3.0 : 3.6, Math.max(1.6, (g._mvV || 0) * 0.65));   // 12/14 kaito「ノシノシゆっくり進むのもおかしい」：待つ間も駆け足（遅れた兵は走って追い付く）   // 歩き（遅れた兵は駆けて追い付ける）
    return sp;
  },

  // 隊の要の近くに敵がいるか
  foeNear(g, r) {
    let hit = false;
    const a = g.anchor;
    this.forNear(a.x, a.z, r, (o) => { if (!hit && o.alive && o.team !== g.team && !o.fleeing && !o.noTarget && (o.pos.x - a.x) ** 2 + (o.pos.z - a.z) ** 2 < r * r) hit = true; });
    return hit;
  },

  // 勝鬨：その陣営の兵が槍を掲げる
  // 勝鬨：隊ごとに旗（なければ組頭）の下へ寄り、「えい、えい」「おう」を三度。一度目は勝った時すぐ（得物を掲げる）
  celebrate(team) {
    for (const u of this.units) if (u.alive && u.team === team && !u.isPlayer && !u.fleeing && !u.group?.routed && !u.woundOut && !u.rearWound && !u.death?.aid && !u.dragging && !u.bind && !u.climb && !u.downed && !(u.pinT > this.time) && !(u.stagger > 0) && !u.restThreat && !u.atk && !u.swing) u.cheer = 1.2 + Math.random() * 0.4;
    for (const g of this.groups) {
      if (g.team !== team || g.routed || !g.count || g.victory) continue;
      const ready = u => u.alive && !u.isPlayer && !u.fleeing && !u.woundOut && !u.rearWound && !u.downed && !(u.pinT > this.time) && !u.dragging && !u.climb && !u.bind && !(u.stagger > 0) && !u.death?.aid && !u.restThreat;
      const fb = g.units.find(u => ready(u) && (u.banner || u.stdHeld)) || (g.leader && ready(g.leader) ? g.leader : null) || g.units.find(ready);
      if (!fb) continue;
      const at = localPoint(this, fb, fb.moralePoint, fb.pos.x, fb.pos.z);
      g.victory = { t: this.time, at: { x: at.x, z: at.z }, by: fb, k: 0 };
      for (const u of g.units) if (u.alive && !u.isPlayer) u.aiT = Math.random() * 0.4;
    }
  },
  // 勝鬨の三度の声（updateGroups から）：集まり始めて 2.5 秒ごと
  victoryCall(g) {
    const V = g.victory;
    if (V && (g.routed || !V.by?.alive || V.by.woundOut || V.by.rearWound || V.by.downed || V.by.pinT > this.time || this.foeNear(g, 12))) { g.victory = null; for (const u of g.units) u.cheer = 0; return; }
    if (!V || V.k >= 3 || this.time - V.t < 2.5 + V.k * 1.9) return;
    V.k++;
    for (const u of g.units) if (u.alive && !u.isPlayer && !u.fleeing && !u.woundOut && !u.rearWound && !u.dragging && !u.bind && !u.climb && !u.downed && !(u.pinT > this.time) && !(u.stagger > 0) && !u.restThreat && !u.atk && !u.swing) u.cheer = 0.9 + Math.random() * 0.2;
    this.play(V.k % 2 ? 'shout' : 'eshout', V.at, 0.9);
  }
};
