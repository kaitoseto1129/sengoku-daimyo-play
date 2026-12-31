// K749（kaito 12/05 音の要件書 docs/kaito_sound_1205.md）：戦況の段（5章）を戦線ごと（左翼・中央・右翼）に持ち、
//   ①遠い戦線を無音にしない・戦況で中身を替える（21章）②戦線が崩れたら使番が知らせる（21-1）③鬨は場面だけ（9章）
//   ④曲を戦況で下げる・止める（25・26章）⑤後ろ・横の危険を声で知らせる（23章・端末の小さな口でも分かる）。
// 兵や形は足さない。半秒に一度、今いる隊と兵を数えるだけ（入れ物は使い回し、毎コマ作らない）。
// ?k749=0 で前の鳴り方に戻る（この部品は何もしない）。
import { frontSound, tokiMoment, musicDip, k749On, k749Stat } from './audio.js';
import { k782Profile } from './sound_k782.js';
import { heichouSquads } from './heichou_army.js';   // 兵の帳（?heichou=1 の時だけ値を返す）   // K782 38章 戦ごとの音の型・27章 曲を止める場面
// 12/12 F44（K564 記憶：戦を止めても真田丸の戦が丸ごと残った＝確かめの控え k749Stat.front.sv が前置きの物 rt.prelude〔組 → 戦〕を持ち続けた）。?f44cf=1 の時だけ（既定は前のまま）字だけを控える
const F44CF = !(typeof location !== 'undefined' && /[?&]f44cf=0(&|$)/.test(location.search));   // 12/12 司令塔の認めで既定入り（?f44cf=0 で前）

export const STATES = ['CALM', 'ALERT', 'APPROACH', 'CHARGE', 'CONTACT', 'HEAVY', 'COLLAPSE', 'ROUT', 'AFTERMATH'];
const [CALM, ALERT, APPROACH, CHARGE, CONTACT, HEAVY, COLLAPSE, ROUT, AFTERMATH] = STATES.map((_, i) => i);
// 上がりの強さ（下がる時はゆっくり替える）
const RANK = [0, 1, 2, 3, 4, 5, 6, 6, 7];
const SIDE = ['左翼', '中央', '右翼'];
// 使番の知らせ（字幕の出る戦は台詞の札、出ない戦は声の束にある言葉で）。素材の側（F45）が録れば TEXT の声がそのまま鳴る
const REPORT = {
  allyBreak: { text: (s) => s + '、崩れました！', voice: ['崩れるぞ！', '列が崩れる！'] },
  allyRout: { text: (s) => s + '、退いております！', voice: ['退け、退けい！', '下がれ、退け！'] },
  foeRout: { text: (s) => s + 'の敵、崩れましたぞ！', voice: ['敵は総崩れじゃ！', '敵が崩れまするぞ！'] },
};
// 自分の戦線の段が替わった時の一声（6・7・8・10・11章）。声の束にある言葉だけ（無ければ鳴らない）。役：足軽＝発見・恐れ／組頭＝構え・かかれ・退き
const STATE_VOICE = {
  [ALERT]: ['敵じゃ！', '敵が来たぞ！'],
  [APPROACH]: ['構えよ！', '穂先をそろえよ！', '腰を落とせ、ひるむな！'],
  [CHARGE]: ['かかれ！', '突っ込め！', '押せ、押せ！'],
  allyCollapse: ['列が崩れる！', '押されておるぞ！', '持たぬ……！'],
  allyRout: ['固まって退け！　散れば討たれる！', '退け、退けい！', '負傷の者を担げ、置いて行くな！'],
  foeBreak: ['敵が崩れた！　今ぞ、押せ！', '敵が背を見せた！　追え！', '深入りじゃ、戻れ！'],
  // 開戦前（6章）：まだ敵が来ない間の小声。一戦に二度まで・四十秒あける
  calm: ['手が震えて槍が持てぬ……', '国の母に、なんと言えば……', '火縄の匂いじゃ……撃って来るぞ！'],
};
const DANGER = { rear: ['後ろにも敵じゃ！　固まって一方を破れ！'], side: ['横へ回られるぞ！　囲まれる前に動け！'], horse: ['騎馬が来るぞ！', '馬蹄の音じゃ……騎馬が来る！'] };

function front(i) {
  return { i, st: CALM, want: CALM, hold: 0, since: 0, side: '', an: 0, en: 0, aFlee: 0, eFlee: 0, fight: 0, gap: 9e9, gap0: 9e9, closing: 0,
    x: 0, z: 0, n: 0, dead: 0, deadCum: 0, hadFight: false, quietT: 0, hist: new Float32Array(20), hi: 0, loss: 0, farT: 2 + i, until: 0, said: 0, enteredT: -99, k: 1 };
}

export function createSoundFronts(rt) {
  const on = k749On() && !rt.def.dojo && !rt.def.town;
  const F = [front(0), front(1), front(2)];
  const tmp = { x: 0, z: 0 }, band = new Map(), G = [];   // G：隊ごとの中心（半秒に一度だけ数え、入れ物は使い回す）
  const dangerAt = { rear: -99, side: -99, horse: -99 }, dangerWas = { rear: false, side: false, horse: false };
  let heard = false, dangerDue = false, scanT = 0.3, pf = 1, msgT = -99, dangerT = -99, lastMusic = -1, allyHist = new Float32Array(40), ahi = 0, bigLossT = -99;
  const stat = k749Stat.front = { trans: [], reports: [], danger: 0, dips: 0, sv: [], cut: 0 };
  // 根3（12/09 クラウドす）：前は帯の中の味方の人数の減りを「討たれた」と見ていた。隊が帯をまたいで動くだけで減って見え、
  //   開戦前に「右翼、崩れました！」が出た。今は隊ごとの本当の減り（前の半秒の人数との差）だけを数える。
  //   使番の知らせは、左右に広がった戦（隊の横の広がり 60m 以上）で、その戦線に兵が揃っている時だけ・同じ知らせは一戦に一度・三度まで。?k_ne3=0 で前
  const NE3 = !(typeof location !== 'undefined' && /[?&]k_ne3=0(&|$)/.test(location.search || ''));
  const prevN = new WeakMap(), reportSaid = new Set();
  const HSND = !(typeof location !== 'undefined' && /[?&]hsnd=0(&|$)/.test(location.search || '')), HQ = [], NOU = [];
  const SF12 = !(typeof location !== 'undefined' && /[?&]k1212sf=0(&|$)/.test(location.search || '')), EB = [[], [], []];
  let spread = 0;
  const prof = on ? k782Profile(rt) : null;
  function bandOf(s, w) { return s > w ? 0 : s < -w ? 2 : 1; }
  function scan(dt) {
    const army = rt.army, P = rt.player?.u;
    if (!army || !P) return;
    const team = P.team;
    // 両軍の重心（隊の中心を人数で重み付け）
    let ax = 0, az = 0, an = 0, ex = 0, ez = 0, en = 0, gn = 0;
    for (const g of army.groups) {
      if (g.hidden || g.people || g.civ) continue;
      const n = g.count; if (!n) continue;
      const c = G[gn] || (G[gn] = { g: null, x: 0, z: 0, n: 0, b: 0 }); gn++;
      g.center(c); c.g = g; c.n = n;
      tmp.x = c.x; tmp.z = c.z;
      if (g.team === team) { ax += tmp.x * n; az += tmp.z * n; an += n; } else { ex += tmp.x * n; ez += tmp.z * n; en += n; }
    }
    // 兵の帳（12/27・heichou_1226.md 決まり 6「音も帳から」）：体の無い帳の隊（布陣の取っておきの行・後詰め）も戦線に入れ、
    //   その斬り合いを向きつきの遠い音で鳴らす。入れ物は隊の数だけ使い回す。崩れの知らせ（f.dead）には数えない（帳だけで知らせを出さない・決まり 5）。?hsnd=0 で切
    if (HSND) heichouSquads(rt.world, (x, z, t, n, fight) => {
      const c = G[gn] || (G[gn] = { g: null, x: 0, z: 0, n: 0, b: 0 }), q = HQ[gn] || (HQ[gn] = { team: 0, units: NOU, _hq: true, _hF: 0 }); gn++;
      q.team = t; q._hF = fight ? Math.min(10, Math.max(1, Math.round(n * 0.1))) : 0; c.x = x; c.z = z; c.g = q; c.n = n; stat.hq = (stat.hq || 0) + 1; if (fight) stat.hqF = (stat.hqF || 0) + 1;
      if (t === team) { ax += x * n; az += z * n; an += n; } else { ex += x * n; ez += z * n; en += n; }
    });
    let fx = Math.sin(rt.player.yaw || 0), fz = Math.cos(rt.player.yaw || 0), mx = P.pos.x, mz = P.pos.z;
    if (an && en) { ax /= an; az /= an; ex /= en; ez /= en; const d = Math.hypot(ex - ax, ez - az) || 1; fx = (ex - ax) / d; fz = (ez - az) / d; mx = (ax + ex) / 2; mz = (az + ez) / 2; }
    const lx = fz, lz = -fx;   // 敵へ向いた時の左
    // 帯の幅：隊の横の広がりの三分の一（少なくとも25m）
    let wide = 0;
    for (let i = 0; i < gn; i++) { const c = G[i]; wide = Math.max(wide, Math.abs((c.x - mx) * lx + (c.z - mz) * lz)); }
    const w = Math.max(25, wide / 3); spread = wide;
    for (const f of F) { f.an = f.en = f.aFlee = f.eFlee = f.fight = f.n = f.dead = 0; f.x = f.z = 0; f.gap = 9e9; }
    band.clear();
    for (let i = 0; i < gn; i++) {
      const c = G[i], g = c.g, n = c.n;
      const b = c.b = bandOf((c.x - mx) * lx + (c.z - mz) * lz, w), f = F[b];
      band.set(g, b);
      const ally = g.team === team;
      let flee = 0, fight = 0, sx = 0, sz = 0;
      for (const u of g.units) { if (!u.alive || u.isStruct) continue; if (u.fleeing || g.routed) flee++; if (u.target || u.atk) { fight++; sx += u.pos.x; sz += u.pos.z; } }
      if (g._hF) { fight += g._hF; sx += c.x * g._hF; sz += c.z * g._hF; }
      if (ally && g._hq) f.an += n; else if (ally) { f.an += n; f.aFlee += flee; const p = prevN.get(g); if (p != null && p > n) f.dead += p - n; prevN.set(g, n); } else { f.en += n; f.eFlee += flee; }
      f.fight += fight;
      if (fight) { f.x += sx; f.z += sz; f.n += fight; }
    }
    // 戦線の間合い：同じ帯の味方と敵の隊の中心の一番近い所
    // 12/12 クラウドし（重さ）：味方の隊×敵の隊の総当たり（設楽原は数百の隊で一コマ 30ms 越え）を、帯ごとの敵の並びと二乗の間合いに。
    //   比べる順と選ぶ組は前と同じ（答えは同じ）。?k1212sf=0 で前
    if (SF12) {
      EB[0].length = EB[1].length = EB[2].length = 0;
      for (let j = 0; j < gn; j++) { const c = G[j]; if (c.g.team !== team) EB[c.b].push(c); }
      for (const f of F) f.gap = 9e18;
      for (let i = 0; i < gn; i++) {
        const a = G[i]; if (a.g.team !== team) continue;
        const f = F[a.b], E = EB[a.b], ax0 = a.x, az0 = a.z;
        for (let j = 0; j < E.length; j++) { const c = E[j], dx = c.x - ax0, dz = c.z - az0, d2 = dx * dx + dz * dz; if (d2 < f.gap) { f.gap = d2; if (!f.n) { f.x = (ax0 + c.x) / 2; f.z = (az0 + c.z) / 2; } } }
      }
      for (const f of F) f.gap = f.gap < 9e18 ? Math.sqrt(f.gap) : 9e9;
      EB[0].length = EB[1].length = EB[2].length = 0;
    } else
    for (let i = 0; i < gn; i++) {
      const a = G[i]; if (a.g.team !== team) continue;
      const f = F[a.b];
      for (let j = 0; j < gn; j++) { const c = G[j]; if (c.g.team === team || c.b !== a.b) continue; const d = Math.hypot(c.x - a.x, c.z - a.z); if (d < f.gap) { f.gap = d; if (!f.n) { f.x = (a.x + c.x) / 2; f.z = (a.z + c.z) / 2; } } }
    }
    for (let i = 0; i < gn; i++) G[i].g = null;   // 隊を掴んだままにしない（戦の後に残さない）
    // 自分のいる帯
    pf = bandOf((P.pos.x - mx) * lx + (P.pos.z - mz) * lz, w);
    // 味方全体の減り（大勢の討死で曲を下げる）
    allyHist[ahi++ % 40] = an;
    const an20 = allyHist[ahi % 40];
    if (an20 > 20 && an < an20 * 0.6 && rt.t - bigLossT > 30) { bigLossT = rt.t; musicDip(0.2, 10); stat.dips++; }
    const t = rt.t;
    for (const f of F) {
      if (f.n && f.fight) { f.x /= f.n; f.z /= f.n; }
      f.closing = f.gap0 < 9e8 && f.gap < 9e8 ? (f.gap0 - f.gap) / dt : 0; f.gap0 = f.gap;
      if (NE3) { f.deadCum += f.dead; f.hist[f.hi++ % 20] = f.deadCum; const d = f.deadCum - f.hist[f.hi % 20]; f.loss = f.an + d > 3 ? d / (f.an + d) : 0; }
      else { f.hist[f.hi++ % 20] = f.an; const old = f.hist[f.hi % 20]; f.loss = old > 3 ? Math.max(0, (old - f.an) / old) : 0; }
      if (f.fight) { f.hadFight = true; f.quietT = 0; } else f.quietT += dt;
      const aF = f.an ? f.aFlee / f.an : 0, eF = f.en ? f.eFlee / f.en : 0;
      let want, side = '';
      if (rt.over || rt.aftermath) want = AFTERMATH;
      else if (f.an + f.en === 0) want = f.hadFight ? AFTERMATH : CALM;
      else if (aF >= 0.5 && f.an >= 3 && (f.hadFight || !NE3)) { want = ROUT; side = 'ally'; }
      else if (eF >= 0.5 && f.en >= 3 && f.hadFight) { want = ROUT; side = 'foe'; }
      else if ((aF >= 0.2 || f.loss >= 0.3) && f.an >= 3 && f.fight) { want = COLLAPSE; side = 'ally'; }
      else if (eF >= 0.25 && f.en >= 3 && f.fight) { want = COLLAPSE; side = 'foe'; }
      else if (f.fight >= 10) want = HEAVY;
      else if (f.fight >= 1) want = f.st === HEAVY ? HEAVY : CONTACT;
      else if (f.hadFight && (f.en === 0 || eF > 0.8) && f.quietT > 15) want = AFTERMATH;
      else if (f.gap < 70 && f.closing > 1.2) want = CHARGE;
      else if (f.gap < 170 && f.closing > 0.3) want = APPROACH;
      else if (f.gap < 320) want = f.st >= APPROACH && f.st <= CHARGE && f.gap < 200 ? f.st : ALERT;
      else want = CALM;
      if (want !== f.want) { f.want = want; f.hold = 0; }
      f.hold += dt;
      if (want !== f.st && f.hold >= (RANK[want] > RANK[f.st] ? 1 : 5)) enter(f, want, side, t);
    }
  }
  function enter(f, st, side, t) {
    const was = f.st; f.st = st; f.side = side; f.since = t; f.hold = 0; f.enteredT = t;
    if (stat.trans.length < 200) stat.trans.push([Math.round(t), SIDE[f.i], STATES[was], STATES[st], side]);
    const mine = f.i === pf;
    // 鬨の場面（9章）：突撃の始まり・最初の接敵・敵の一線が崩れた時だけ、鬨を許す
    // K782 38章：比叡山はふつうの勝ち鬨を抑える（敵の崩れで鬨を許さない）
    if (st === CHARGE || (st === CONTACT && was < CONTACT) || ((st === COLLAPSE || st === ROUT) && side === 'foe' && !prof?.noFoeToki)) tokiMoment(mine ? 6 : 4);
    // 遠い戦線の鬨は前列→中列→後列へ広げる（自分の戦線は兵の声が鳴らす）
    if (!mine && (st === CHARGE || (st === ROUT && side === 'foe' && !prof?.noFoeToki))) farCall(f, 'toki', 1);
    // 使番（21-1）：自分のいない戦線が崩れた・退いた・敵が崩れた時、少し遅れて知らせる
    if (!mine && rt.t - msgT > 45 && !rt.def.noFrontMessenger && !(rt.prelude && rt.prelude !== 'done') && f.said !== st) {
      const r = st === COLLAPSE && side === 'ally' ? REPORT.allyBreak : st === ROUT && side === 'ally' ? REPORT.allyRout : (st === ROUT || st === COLLAPSE) && side === 'foe' ? REPORT.foeRout : null;
      const text = r && r.text(SIDE[f.i]);
      const real = !NE3 || (spread >= 60 && reportSaid.size < 3 && !reportSaid.has(text) && (side === 'ally' ? f.an : f.en) >= 20);
      if (r && !real) stat.cut++;
      if (r && real) { reportSaid.add(text); f.said = st; msgT = rt.t; const delay = 4 + Math.random() * 4; rt.after?.(delay, () => report(r, text)); }
    }
    // 曲（25・26章）：自分の戦線の段で下げる
    if (mine) { music(st, side); if (stat.sv.length < 40) stat.sv.push([Math.round(t), STATES[st], heard ? 1 : 0, F44CF && rt.prelude && typeof rt.prelude === 'object' ? 'run' : rt.prelude || '']); if (heard) stateVoice(st, side, was); }
  }
  function report(r, text, n = 0) {
    if (rt.over || !rt.player?.u.alive) return;
    if (!n) { stat.reports.push([Math.round(rt.t), text]); try { rt.say('使番', text, 4); } catch (e) { /* 札なし */ } }
    // 字幕の出る戦は台詞の札（say が使番の声も鳴らす）。出ない戦は声の束から。声の口が塞がっていたら三秒おきに三度まで言い直す
    const ws = rt.warSpeech; let said = false;
    if (ws?.bark) for (const v of [text, ...r.voice]) if (ws.bark(v)) { said = true; break; }
    if (said) { musicDip(0.45, 4); stat.reportVoiced = (stat.reportVoiced || 0) + 1; }
    else if (n < 3 && ws?.bark) rt.after?.(3, () => report(r, text, n + 1));
  }
  const voiceUsed = new Map();
  function sayOne(list, n = 0) {
    const ws = rt.warSpeech; if (!ws?.bark || !list) return false;
    // 同じ言葉は一戦に一度（足りなければ二度目も）・直前と違う物から
    const order = list.slice().sort((a, b) => (voiceUsed.get(a) || 0) - (voiceUsed.get(b) || 0) || Math.random() - 0.5);
    for (const v of order) if (ws.bark(v)) { voiceUsed.set(v, (voiceUsed.get(v) || 0) + 1); stat.voices = (stat.voices || 0) + 1; return true; }
    // 声の口が塞がっていた（直前の声の八秒の間）時は、三秒おきに二度まで言い直す
    // 開戦すぐは声の束がまだ読み終わらない事がある（ready が立つまで十五秒まで待つ）
    if (n < (ws.ready ? 2 : 5)) rt.after?.(3, () => { if (!rt.over) sayOne(list, n + 1); });
    return false;
  }
  function stateVoice(st, side, was) {
    if (!rt.player?.u.alive || rt.over || (rt.prelude && rt.prelude !== 'done')) return;
    // 7章：敵を初めて見た時（静かな段から上がった時）は、まず「敵じゃ！」
    if (was === CALM && st > CALM && st !== AFTERMATH && !voiceUsed.has('_seen')) { voiceUsed.set('_seen', 1); sayOne(STATE_VOICE[ALERT]); }
    else if (st === APPROACH || st === CHARGE) sayOne(STATE_VOICE[st]);
    else if (st === COLLAPSE && side === 'ally') sayOne(STATE_VOICE.allyCollapse);
    else if (st === ROUT && side === 'ally') sayOne(STATE_VOICE.allyRout);
    else if ((st === ROUT || st === COLLAPSE) && side === 'foe') sayOne(STATE_VOICE.foeBreak);
  }
  let calmSaid = 0, calmT = 25;
  function calmVoice(dt) {
    const f = F[pf]; if ((f.st !== CALM && f.st !== ALERT) || calmSaid >= 2 || rt.over) return;
    calmT -= dt; if (calmT > 0) return;
    calmT = 40 + Math.random() * 30;
    if (sayOne(STATE_VOICE.calm)) calmSaid++;
  }
  function music(st, side) {
    const k = st === APPROACH ? 0.75 : st === COLLAPSE && side === 'ally' ? 0.5 : st === ROUT && side === 'ally' ? 0.4 : st === AFTERMATH ? 0.3 : 1;
    if (k < 1 && k !== lastMusic) { musicDip(k, st === AFTERMATH ? 20 : 8); stat.dips++; }
    lastMusic = k;
  }
  // 遠い戦線の音を一つ（一つの戦線から同時に一つまで・30章）
  function farCall(f, kind, k) {
    const P = rt.player.u.pos, dx = f.x - P.x, dz = f.z - P.z, d = Math.hypot(dx, dz);
    if (d < 30 || d > 600 || rt.t < f.until) return;
    // 24章 戦ごとの型：水軍は足音の代わりに打ち合い・夜は怒号を短い叫びに・雨は遠い音を雨がかき消す
    const D = rt.world?.def || {};
    if ((D.seaSound || D.naval) && (kind === 'tramp' || kind === 'flee')) { if (kind === 'flee') return; kind = 'clash'; }
    if (rt.world?.timeKey === 'night' && kind === 'roar') kind = 'panic';
    if ((rt.world?.rainLevel || 0) > 0.4) k *= 0.7;
    const dur = frontSound(kind, dx, dz, d, k * f.k * (prof ? prof.farK : 1));
    if (dur) f.until = rt.t + dur;
  }
  function farLayer(dt) {
    for (const f of F) {
      if (f.i === pf && f.n && Math.hypot(f.x - rt.player.u.pos.x, f.z - rt.player.u.pos.z) < 30) continue;   // 自分の戦線の近い所は兵の音が鳴る
      f.farT -= dt; if (f.farT > 0) continue;
      const s = f.st, age = rt.t - f.since;
      if (s === CALM || s === ALERT || s === AFTERMATH) { f.farT = 3; continue; }
      if (s === APPROACH) { f.farT = 9 + Math.random() * 6; farCall(f, 'tramp', 0.6); continue; }
      if (s === CHARGE) { f.farT = 5 + Math.random() * 3; farCall(f, 'tramp', 1); continue; }
      if (s === CONTACT || s === HEAVY) {
        const heavy = s === HEAVY;
        f.farT = (heavy ? 3 : 5) + Math.random() * 3;
        farCall(f, Math.random() < (heavy ? 0.35 : 0.2) ? 'roar' : 'clash', heavy ? 1 : 0.7);
        continue;
      }
      if (s === COLLAPSE) { f.farT = 2.5 + Math.random() * 2; farCall(f, Math.random() < 0.6 ? 'panic' : 'clash', 1); continue; }
      if (s === ROUT) {
        // 遠ざかる：足音が十二秒かけて小さくなり、その後は静か
        if (age > 14) { f.farT = 4; continue; }
        f.farT = 2.5 + Math.random() * 1.5; farCall(f, Math.random() < 0.75 ? 'flee' : 'panic', Math.max(0.15, 1 - age / 12));
      }
    }
  }
  // 後ろ・横・騎馬の危険を声で（端末の口でも分かる・23章）
  function danger() {
    if (!rt.player?.u.alive) return;
    const P = rt.player.u, yaw = rt.player.yaw || 0, hx = Math.sin(yaw), hz = Math.cos(yaw);
    let rear = 0, side = 0, horse = 0;
    rt.army.forNear(P.pos.x, P.pos.z, 22, (u) => {
      if (!u.alive || u.team === P.team || u.isStruct || u.fleeing || !(u.target === P || u.order === 'attack' || u.atk || u.group?.order === 'attack')) return;
      const dx = u.pos.x - P.pos.x, dz = u.pos.z - P.pos.z, d = Math.hypot(dx, dz) || 1, c = (dx * hx + dz * hz) / d;
      if (u.mounted || u.type === 'cav' || u.horse) horse++;
      if (c < -0.5) rear++; else if (c < 0.25) side++;
    });
    const ws = rt.warSpeech; if (!ws?.bark) return;
    const now = { horse: horse >= 2, rear: rear >= 3, side: side >= 4 };
    // 新しく起きた危険だけ（続いている間は繰り返さない）。同じ知らせは六十秒あける（27-2）
    let kind = null;
    for (const k of ['horse', 'rear', 'side']) if (now[k] && !dangerWas[k] && rt.t - dangerAt[k] > 60) { kind = k; break; }
    Object.assign(dangerWas, now);
    if (!kind || rt.t - dangerT < 15) return;
    dangerT = rt.t; dangerAt[kind] = rt.t; stat.danger++;
    ws.bark(DANGER[kind][Math.floor(Math.random() * DANGER[kind].length)]);
  }
  return {
    on,
    tick(dt, active, audible = active) {
      if (!on || !rt.player?.u) return;
      heard = audible;
      prof?.tick(dt, F[pf].st, audible);
      scanT -= dt;
      // 一コマに重ねない：数え・危険の声・遠い音をそれぞれ別のコマで（30fps を落とさない）
      if (scanT <= 0) { const step = 0.5 - scanT; scanT = 0.5; scan(step); dangerDue = true; return; }
      if (dangerDue) { dangerDue = false; if (active) danger(); if (audible) calmVoice(0.5); return; }
      if (active && !rt.aftermath && !rt.over) farLayer(dt);
    },
    // 確かめ用：'L:HEAVY C:CALM R:APPROACH *C'
    snap() { return on ? F.map((f) => 'LCR'[f.i] + ':' + STATES[f.st] + (f.side ? '/' + f.side : '')).join(' ') + ' *' + 'LCR'[pf] : ''; },
    mood() { return on ? STATES[F[pf].st] : ''; },
    state(i = pf) { return STATES[F[i].st]; },
    fronts: F,
  };
}
