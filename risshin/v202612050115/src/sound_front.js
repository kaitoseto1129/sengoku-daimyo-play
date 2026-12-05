// K749（kaito 12/05 音の要件書 docs/kaito_sound_1205.md）：戦況の段（5章）を戦線ごと（左翼・中央・右翼）に持ち、
//   ①遠い戦線を無音にしない・戦況で中身を替える（21章）②戦線が崩れたら使番が知らせる（21-1）③鬨は場面だけ（9章）
//   ④曲を戦況で下げる・止める（25・26章）⑤後ろ・横の危険を声で知らせる（23章・端末の小さな口でも分かる）。
// 兵や形は足さない。半秒に一度、今いる隊と兵を数えるだけ（入れ物は使い回し、毎コマ作らない）。
// ?k749=0 で前の鳴り方に戻る（この部品は何もしない）。
import { frontSound, tokiMoment, musicDip, k749On, k749Stat } from './audio.js';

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
const DANGER = { rear: ['後ろにも敵じゃ！　固まって一方を破れ！'], side: ['横へ回られるぞ！　囲まれる前に動け！'], horse: ['騎馬が来るぞ！', '馬蹄の音じゃ……騎馬が来る！'] };

function front(i) {
  return { i, st: CALM, want: CALM, hold: 0, since: 0, side: '', an: 0, en: 0, aFlee: 0, eFlee: 0, fight: 0, gap: 9e9, gap0: 9e9, closing: 0,
    x: 0, z: 0, n: 0, hadFight: false, quietT: 0, hist: new Float32Array(20), hi: 0, loss: 0, farT: 2 + i, until: 0, said: 0, enteredT: -99, k: 1 };
}

export function createSoundFronts(rt) {
  const on = k749On() && !rt.def.dojo && !rt.def.town;
  const F = [front(0), front(1), front(2)];
  const tmp = { x: 0, z: 0 }, band = new Map();
  let scanT = 0.3, pf = 1, msgT = -99, dangerT = -99, lastMusic = -1, allyHist = new Float32Array(40), ahi = 0, bigLossT = -99;
  const stat = k749Stat.front = { trans: [], reports: [], danger: 0, dips: 0 };
  function bandOf(s, w) { return s > w ? 0 : s < -w ? 2 : 1; }
  function scan(dt) {
    const army = rt.army, P = rt.player?.u;
    if (!army || !P) return;
    const team = P.team;
    // 両軍の重心（隊の中心を人数で重み付け）
    let ax = 0, az = 0, an = 0, ex = 0, ez = 0, en = 0;
    for (const g of army.groups) {
      if (g.hidden || g.people || g.civ) continue;
      const n = g.count; if (!n) continue;
      g.center(tmp);
      if (g.team === team) { ax += tmp.x * n; az += tmp.z * n; an += n; } else { ex += tmp.x * n; ez += tmp.z * n; en += n; }
    }
    let fx = Math.sin(rt.player.yaw || 0), fz = Math.cos(rt.player.yaw || 0), mx = P.pos.x, mz = P.pos.z;
    if (an && en) { ax /= an; az /= an; ex /= en; ez /= en; const d = Math.hypot(ex - ax, ez - az) || 1; fx = (ex - ax) / d; fz = (ez - az) / d; mx = (ax + ex) / 2; mz = (az + ez) / 2; }
    const lx = fz, lz = -fx;   // 敵へ向いた時の左
    // 帯の幅：隊の横の広がりの三分の一（少なくとも25m）
    let wide = 0;
    for (const g of army.groups) { if (g.hidden || g.people || g.civ || !g.count) continue; g.center(tmp); wide = Math.max(wide, Math.abs((tmp.x - mx) * lx + (tmp.z - mz) * lz)); }
    const w = Math.max(25, wide / 3);
    for (const f of F) { f.an = f.en = f.aFlee = f.eFlee = f.fight = f.n = 0; f.x = f.z = 0; f.gap = 9e9; }
    band.clear();
    for (const g of army.groups) {
      if (g.hidden || g.people || g.civ) continue;
      const n = g.count; if (!n) continue;
      g.center(tmp);
      const b = bandOf((tmp.x - mx) * lx + (tmp.z - mz) * lz, w), f = F[b];
      band.set(g, b);
      const ally = g.team === team;
      let flee = 0, fight = 0, sx = 0, sz = 0;
      for (const u of g.units) { if (!u.alive || u.isStruct) continue; if (u.fleeing || g.routed) flee++; if (u.target || u.atk) { fight++; sx += u.pos.x; sz += u.pos.z; } }
      if (ally) { f.an += n; f.aFlee += flee; } else { f.en += n; f.eFlee += flee; }
      f.fight += fight;
      if (fight) { f.x += sx; f.z += sz; f.n += fight; }
    }
    // 戦線の間合い：同じ帯の味方と敵の隊の中心の一番近い所
    for (const g of army.groups) {
      const b = band.get(g); if (b == null || g.team !== team) continue;
      const a = g.center(tmp), axx = a.x, azz = a.z, f = F[b];
      for (const h of army.groups) { if (h.team === team || band.get(h) !== b) continue; const c = h.center(tmp); const d = Math.hypot(c.x - axx, c.z - azz); if (d < f.gap) { f.gap = d; if (!f.n) { f.x = (axx + c.x) / 2; f.z = (azz + c.z) / 2; } } }
    }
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
      f.hist[f.hi++ % 20] = f.an; const old = f.hist[f.hi % 20]; f.loss = old > 3 ? Math.max(0, (old - f.an) / old) : 0;
      if (f.fight) { f.hadFight = true; f.quietT = 0; } else f.quietT += dt;
      const aF = f.an ? f.aFlee / f.an : 0, eF = f.en ? f.eFlee / f.en : 0;
      let want, side = '';
      if (rt.over || rt.aftermath) want = AFTERMATH;
      else if (f.an + f.en === 0) want = f.hadFight ? AFTERMATH : CALM;
      else if (aF >= 0.5 && f.an >= 3) { want = ROUT; side = 'ally'; }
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
    if (st === CHARGE || (st === CONTACT && was < CONTACT) || ((st === COLLAPSE || st === ROUT) && side === 'foe')) tokiMoment(mine ? 6 : 4);
    // 遠い戦線の鬨は前列→中列→後列へ広げる（自分の戦線は兵の声が鳴らす）
    if (!mine && (st === CHARGE || (st === ROUT && side === 'foe'))) farCall(f, 'toki', 1);
    // 使番（21-1）：自分のいない戦線が崩れた・退いた・敵が崩れた時、少し遅れて知らせる
    if (!mine && rt.t - msgT > 45 && !rt.def.noFrontMessenger && !(rt.prelude && rt.prelude !== 'done') && f.said !== st) {
      const r = st === COLLAPSE && side === 'ally' ? REPORT.allyBreak : st === ROUT && side === 'ally' ? REPORT.allyRout : (st === ROUT || st === COLLAPSE) && side === 'foe' ? REPORT.foeRout : null;
      if (r) { f.said = st; msgT = rt.t; const delay = 4 + Math.random() * 4, text = r.text(SIDE[f.i]); rt.after?.(delay, () => report(r, text)); }
    }
    // 曲（25・26章）：自分の戦線の段で下げる
    if (mine) music(st, side);
  }
  function report(r, text) {
    if (rt.over || !rt.player?.u.alive) return;
    stat.reports.push([Math.round(rt.t), text]);
    // 字幕の出る戦は台詞の札（say が使番の声も鳴らす）。出ない戦は声の束から
    try { rt.say('使番', text, 4); } catch (e) { /* 札なし */ }
    const ws = rt.warSpeech; if (ws?.bark) for (const v of [text, ...r.voice]) if (ws.bark(v)) break;
    musicDip(0.45, 4);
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
    const dur = frontSound(kind, dx, dz, d, k * f.k);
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
    if (rt.t - dangerT < 20 || !rt.player?.u.alive) return;
    const P = rt.player.u, yaw = rt.player.yaw || 0, hx = Math.sin(yaw), hz = Math.cos(yaw);
    let rear = 0, side = 0, horse = 0;
    rt.army.forNear(P.pos.x, P.pos.z, 22, (u) => {
      if (!u.alive || u.team === P.team || u.isStruct || u.fleeing || !(u.target === P || u.order === 'attack' || u.atk || u.group?.order === 'attack')) return;
      const dx = u.pos.x - P.pos.x, dz = u.pos.z - P.pos.z, d = Math.hypot(dx, dz) || 1, c = (dx * hx + dz * hz) / d;
      if (u.mounted || u.type === 'cav' || u.horse) horse++;
      if (c < -0.5) rear++; else if (c < 0.25) side++;
    });
    const ws = rt.warSpeech; if (!ws?.bark) return;
    const kind = horse >= 2 ? 'horse' : rear >= 3 ? 'rear' : side >= 4 ? 'side' : null;
    if (!kind) return;
    dangerT = rt.t; stat.danger++;
    ws.bark(DANGER[kind][Math.floor(Math.random() * DANGER[kind].length)]);
  }
  return {
    on,
    tick(dt, active) {
      if (!on || !rt.player?.u) return;
      scanT -= dt;
      if (scanT <= 0) { const step = 0.5 - scanT; scanT = 0.5; scan(step); if (active) danger(); }
      if (active && !rt.aftermath && !rt.over) farLayer(dt);
    },
    // 確かめ用：'L:HEAVY C:CALM R:APPROACH *C'
    snap() { return on ? F.map((f) => 'LCR'[f.i] + ':' + STATES[f.st] + (f.side ? '/' + f.side : '')).join(' ') + ' *' + 'LCR'[pf] : ''; },
    mood() { return on ? STATES[F[pf].st] : ''; },
    state(i = pf) { return STATES[F[i].st]; },
    fronts: F,
  };
}
