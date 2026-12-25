// ======================================================================
// 大合戦の段（kaito 12/16「川辺でちょこちょこ敵を数人殺しただけなのになんで引くの　プレイヤーは大合戦を楽しみたいんだよ　こういうの他のミッションにもあるんちゃう」）
//   物見・小競り合いの後、両軍の本隊がぶつかる大合戦を一度も遊ばずに「退け」「移れ」「終わり」になる戦に、共通で足す段。
//   本人の持ち場の前の左・真ん中・右の三方から、敵の本隊の手が波で押し寄せ（名のある侍大将つき）、味方の本隊の備も本人の両脇に着いて斬り合う。
//   兵は全部本物（見せかけの遠くの兵は使わない・kaito 11/13 K285）。一度に出る敵の手は二つまで、波の間を二十五〜三十秒あけて本物の兵の上限を越えない。
//   段の間は味方の組を全部攻めに出す（light_battle の friendsSend を外す）。段の終わりに崩れ（kuzure）を書けば、味方の本隊の備が崩れて退く流れにつながる。
//   使い方（light_battle の段の表）：
//     bigStep({ at, dir: { x, z }（敵の来る向き）, obj, title, sub, foe: '武田', names: ['山県昌景の本隊', …], allies: [{ name, busho }], say, waves（足す叫び）, dur })
//   ?oog=0 で入れない（前のまま・見比べ用）
// ======================================================================
import { uS, uA, uG, uB } from './b_k_help.js';
import { allyGroup, enemyGroup } from './bhelp.js';
import { isTouch } from './touch.js';

export const OOG_OFF = typeof location !== 'undefined' && /[?&]oog=0\b/.test(location.search);

// 本人の 120m の内に一度に居てよい敵の数（本物の兵）。これを越える間は次の波を出さない
const ECAP = isTouch ? 75 : 95;
const foesNear = (rt, R) => { const me = rt.player?.u; if (!me) return 0; let n = 0; for (const u of rt.army?.units || []) if (u.alive && !u.isStruct && u.team !== me.team && u.team <= 1 && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < R) n++; return n; };
const samurai = (name) => ({ type: 'samurai', n: 1, o: { name } });

// 段の表（light_battle の hold の形）を作る。OOG_OFF の時は null（段の表から外す）
export function bigStep(o) {
  if (OOG_OFF) return null;
  const at = o.at, d0 = Math.hypot(o.dir.x, o.dir.z) || 1, fx = o.dir.x / d0, fz = o.dir.z / d0, sx = -fz, sz = fx;
  const P = (fwd, side) => ({ x: at.x + fx * fwd + sx * side, z: at.z + fz * fwd + sz * side });
  const foe = o.foe || '敵', N = o.names || [];
  const nm = (k, def) => N[k] || def;
  const a = o.ashi ?? (isTouch ? 18 : 22), s = o.sam ?? 4;   // 本物の数（light_battle は大合戦の段に数の倍を掛けない）
  const shouts = o.shouts || [
    ['見張り', `${foe}の本隊じゃ！　川を埋めて押してくる！`],
    ['組頭', '右からも来る！　列を崩すな！'],
    ['見張り', '左の手が押されておる！　加われ！'],
    ['組頭', `まだ来る！　${foe}の新手じゃ！`],
    ['見張り', '旗本の旗が前へ出た！　総がかりじゃ！'],
  ];
  // 波：左・真ん中・右から、二つずつ。後の波ほど本人の前へ寄せ、鉄砲・弓・騎馬を混ぜる
  const waves = [
    { t: 3, say: shouts[0], foes: [
      { name: nm(0, `${foe}の本隊の先手`), from: P(34, 0), list: [samurai(nm(0, `${foe}の先手`) + 'の侍大将'), uS(s), uA(a)] },
      { name: nm(1, `${foe}の本隊の右の手`), from: P(30, -24), list: [uS(s), uA(a - 2)] }] },
    { t: 30, say: shouts[1], foes: [
      { name: nm(2, `${foe}の本隊の左の手`), from: P(30, 26), list: [samurai(nm(2, `${foe}の左の手`) + 'の組頭'), uS(s), uA(a)] }] },
    { t: 58, say: shouts[2], foes: [
      { name: nm(3, `${foe}の二の備え`), from: P(32, -14), list: [samurai(nm(3, `${foe}の二の備え`) + 'の侍大将'), uS(s), uA(a), uG(3)] },
      { name: nm(4, `${foe}の騎馬`), from: P(28, 20), list: [uS(s + 1), uA(Math.round(a / 2))] }] },
    { t: 90, say: shouts[3], foes: [
      { name: nm(5, `${foe}の新手`), from: P(30, 6), list: [samurai(nm(5, `${foe}の新手`) + 'の侍大将'), uS(s), uA(a), uB(3)] }] },
    { t: 118, say: shouts[4], foes: [
      { name: nm(6, `${foe}の旗本の手`), from: P(26, -6), list: [samurai(nm(6, `${foe}の旗本`) + 'の侍大将'), uS(s + 1), uA(a)] },
      { name: nm(7, `${foe}の後の手`), from: P(30, 22), list: [uS(s), uA(a - 4)] }] },
  ];
  // 戦ごとの叫び（o.waves）は同じ刻の波の後ろに足す
  for (const w of o.waves || []) waves.push(w);
  return {
    kind: 'hold', big: { allies: o.allies || [], at, fx, fz, sx, sz, kuzure: o.kuzure },
    at, label: o.label || '本隊の前', obj: o.obj, r: o.r || 22, dur: o.dur || 140, title: o.title || '大合戦', sub: o.sub || '',
    say: o.say || [], waves, reward: o.reward, limit: (o.dur || 140) + 50, thin: true,
  };
}

// 段の始めと終わりを包む（b_depth の段の物：start・end）。味方の本隊の備を本人の両脇に立て、段の間は味方の組を全部攻めに出す
export function bigWrap(h, s, look = {}) {
  const B = s.big, s0 = h.start, e0 = h.end;
  h.start = function (rt, C, m, ctx) {
    const F = rt.flags; F._big = 1;
    try {
      // 味方が持ち場の 60m の内に四十人より多く居る戦（濃い戦）は足さない（本物の兵の数を増やしすぎない・重さ）
      let near = 0; for (const u of rt.army?.units || []) if (u.alive && u.team === 0 && !u.isPlayer && !u.isStruct && Math.hypot(u.pos.x - B.at.x, u.pos.z - B.at.z) < 60) near++;
      const L = near > 40 ? (B.allies || []).slice(0, 1) : B.allies || [];
      L.forEach((al, k) => {
        const side = (k % 2 ? 1 : -1) * (14 + 8 * Math.floor(k / 2));
        const ax = B.at.x + B.sx * side - B.fx * 4, az = B.at.z + B.sz * side - B.fz * 4;
        const list = [...(al.busho ? [{ type: 'busho', n: 1, o: { name: al.busho, horse: true, invuln: true, mustLive: true } }] : []), uS(isTouch ? 3 : 4), uA(isTouch ? 14 : 18)];
        const g = allyGroup(rt, { name: al.name, flag: look.flag, anchor: { x: ax, z: az }, facing: Math.atan2(B.fx, B.fz),
          fullStrength: true, noRout: true, aggro: 30, seekRange: 40, morale: 95, order: 'hold', queue: 'rest' }, look.dress ? look.dress(list) : list);
        if (g) (F._bigAllies || (F._bigAllies = [])).push(g);
      });
    } catch (e) { console.warn('oogassen allies', e); }
    return s0.call(this, rt, C, m, ctx);
  };
  // 本物の兵の数の蓋：本人の 120m の内の生きた敵が ECAP を越えている間は、まだ出ていない波を遅らせる（落とさない）。段の上限もその分のばす。一秒に一度だけ数える
  //   （戦場の全部の兵で数えると、布陣の表の遠い備まで入って段の始めから蓋が掛かり、二分近く敵が来なかった。12/16 描かずの流し）
  const t0 = h.tick;
  h.tick = function (rt, C, m, ctx, el, dt) {
    if ((C._oogT = (C._oogT || 0) - dt) <= 0) { C._oogT = 1; C._oogN = foesNear(rt, 120); }
    if (C._oogN > ECAP && C.waves?.length) { if (!C._oogCp) { C._oogCp = 1; C.waves = C.waves.map((w) => ({ ...w })); } for (const w of C.waves) w.t += dt; if (h.limit != null) h.limit += dt; h.max += dt; }
    return t0.call(this, rt, C, m, ctx, el, dt);
  };
  h.end = function (rt, C, m) {
    const F = rt.flags; F._big = 0;
    // 崩れ：味方の本隊の備は押し崩されて退く（本人の後ろへ流れる）。書かない戦は残って戦い続ける
    if (B.kuzure) for (const g of F._bigAllies || []) { try { g.noRout = false; g.morale = Math.min(g.morale || 0, 10); } catch (e) { /* 落ちない */ } }
    F._bigAllies = [];
    return e0.call(this, rt, C, m);
  };
  return h;
}

// ======================================================================
// 全戦への一括（docs/status/big_battle_1216.md の light_battle 型の戦）：段の表の中で、初めて退く・帰る段より前の一番大きい受け（hold）か激突（fight）の段を、
//   この大合戦の段に替える。段の任務の札の文・題・台詞・褒美はその段のまま、敵の手の名もその段の手の名を使う（史実の名を崩さない）。
//   退く段が後に続く時は崩れ（kuzure）を付け、味方の本隊が押し崩されてから退く流れにする。味方の本隊の備は名の無い「〜の本隊」の二つ（将を二人にしない）
// ======================================================================
const AUTO = new Set(['i14_satta', 's08_sekigahara', 'if03_kanegasaki', 'h07_wakamiko', 'm15_nangu', 'e15_hasedo', 'e04_koriyama', 'if14_sekigahara', 'if11_komaki', 'if12_odawara',
  'e05_suriagehara', 'h09_hachigata', 'm10_takamatsu', 'e03_hitotoribashi', 'e01_soma', 'd02_minowa', 'h10_odawara_h', 's12_takahara', 'c12_okamoto', 'c14_takao', 'c05_sogo', 'i08_otaka', 'i09_marune']);
const RETREAT = /退|引き揚|引け|帰|落ち|逃/;
const foesOf = (s) => [...(s.foes || []), ...(s.waves || []).flatMap((w) => w.foes || []), ...(s.later || []).flatMap((w) => w.foes || [])].filter((f) => f && Array.isArray(f.list));
const menOf = (s) => foesOf(s).reduce((t, f) => t + f.list.reduce((a, u) => a + (u && u.type !== 'busho' ? u.n || 0 : 0), 0), 0);
const short = (n) => String(n || '敵').replace(/の軍$|軍$|勢$/, '');
export function autoBig(S) {
  if (OOG_OFF || !S || !AUTO.has(S.id) || !Array.isArray(S.steps) || S.steps.some((s) => s?.big)) return S;
  const ret = S.steps.findIndex((s) => s && s.kind === 'move' && RETREAT.test(s.obj || ''));
  const end = ret >= 0 ? ret : S.steps.length;
  let best = -1, bm = -1;
  for (let i = 0; i < end; i++) { const s = S.steps[i]; if (!s || (s.kind !== 'hold' && s.kind !== 'fight') || !s.at || s.target) continue; const m = menOf(s) + (s.kind === 'hold' ? 1 : 0); if (m > bm) { bm = m; best = i; } }
  if (best < 0) return S;
  const s = S.steps[best], F = foesOf(s).map((f) => f.from).filter((p) => p && typeof p.x === 'number');
  let dir = { x: 0, z: 1 };
  if (F.length) { const mx = F.reduce((t, p) => t + p.x, 0) / F.length, mz = F.reduce((t, p) => t + p.z, 0) / F.length; if (Math.hypot(mx - s.at.x, mz - s.at.z) > 2) dir = { x: mx - s.at.x, z: mz - s.at.z }; }
  const foe = short(S.sides?.b?.name), me = short(S.sides?.a?.name);
  const names = [...new Set(foesOf(s).map((f) => f.name).filter(Boolean))];
  const big = bigStep({ at: s.at, dir, obj: s.obj, title: s.title || '大合戦', sub: s.sub || `${me}と${foe}の本隊がぶつかる`, foe, label: s.label,
    names: [...names, ...names.map((n) => (/新手$/.test(n) ? n.replace(/の?新手$/, 'の後の手') : n + 'の新手'))], allies: [{ name: `${me}の本隊の先手` }, { name: `${me}の本隊の二の手` }],
    say: [...(s.say || []), ['組頭', '本隊どうしがぶつかるぞ！　列を崩すな！', 3]], reward: s.reward, dur: Math.max(s.dur || 75, 130), kuzure: ret > best && ret >= 0 });
  if (!big) return S;
  S.steps = S.steps.slice(); S.steps[best] = big;
  return S;
}

// ======================================================================
// 独自の作りの戦（段の表を持たない b_kanegasaki.js・b_shiga.js…）への口：bigPushOn(def, { when(rt), names, allies, title, sub, say, dur })
//   when(rt) が初めて真になった時から dur 秒（既定 130）、本人の前（本人の 150m の内の敵の真ん中の向き・居なければ本人の向き）の左・真ん中・右から、
//   敵の本隊の手が五つの波で押し寄せる（名のある侍大将つき・寄せて本人を狙う）。始めに味方の本隊の備を本人の両脇へ二つ（近くの味方が四十人より多ければ一つ・兵が多すぎれば無し）。
//   戦の段は止めない（段の進みは今まで通り）。退き戦では退く途中にも押し寄せが続く（kaito「退く前か退く途中に大軍が押し寄せる斬り合い」）。
//   本物の兵の数の蓋（パソコン 300・携帯 270）を越えている間は次の波を待つ。?oog=0 で入れない
// ======================================================================
const PUSH_T = [2, 30, 58, 90, 118];
// 12/16 クラウドせ（重さ）：波の手の侍（uS）と騎馬を足軽と同じく一コマ二人ずつに（その場で作るのは名のある侍大将の一人だけ。数・並びは同じ）。
//   金ヶ崎 284秒 朝倉景鏡の本隊の波で侍・騎馬七人を一コマで作り 56ms。?k1216oq=0 で前
const OOG_K1216Q = !(typeof location !== 'undefined' && /[?&]k1216oq=0/.test(location.search));
export function bigPushOn(def, cfg) {
  if (OOG_OFF || !def) return def;
  const u0 = def.update;
  def.update = function (rt, dt) {
    const r = u0?.call(this, rt, dt);
    try { pushTick(rt, dt, cfg); } catch (e) { if (!rt.flags._oogErr) { rt.flags._oogErr = 1; console.warn('oogassen push', e); } }
    return r;
  };
  return def;
}
function pushTick(rt, dt, cfg) {
  const F = rt.flags, me = rt.player?.u;
  if (!me?.alive || rt.ended) return;
  let P = F._oogP;
  if (!P) {
    if (F._oogDone || !cfg.when(rt)) return;
    P = F._oogP = { t: 0, k: 0 };
    if (cfg.title !== false) rt.banner?.(cfg.title || '大合戦', cfg.sub || '');
    (cfg.say || []).forEach(([w, t, d], i) => rt.after ? rt.after(0.4 + i * 3.4, () => rt.say(w, t, d || 3.2)) : rt.say(w, t, d || 3.2));
  }
  P.t += dt;
  if (P.t > (cfg.dur || 130) || P.k >= PUSH_T.length) { F._oogP = null; F._oogDone = 1; return; }
  if (P.t < PUSH_T[P.k]) return;
  let all = 0, nearA = 0; const p = me.pos; let ex = 0, ez = 0, en = 0;
  for (const u of rt.army?.units || []) {
    if (!u.alive || u.isStruct) continue; all++;
    const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
    if (u.team === me.team) { if (d < 60 && !u.isPlayer) nearA++; } else if (d < 150) { ex += u.pos.x; ez += u.pos.z; en++; }
  }
  if (en > ECAP) return;   // 本人のまわりの敵が減るまで次の波を待つ（重さ）
  let fx, fz;
  if (en) { fx = ex / en - p.x; fz = ez / en - p.z; } else { const h = me.heading ?? 0; fx = Math.sin(h); fz = Math.cos(h); }
  const L = Math.hypot(fx, fz) || 1; fx /= L; fz /= L; const sx = -fz, sz = fx;
  const at = (fw, sd) => ({ x: p.x + fx * fw + sx * sd, z: p.z + fz * fw + sz * sd });
  const sideB = rt.def?.sides?.b || {}, sideA = rt.def?.sides?.a || {};
  const foeTeam = me.team === 0 ? 1 : 0, foeSide = me.team === 0 ? sideB : sideA, mySide = me.team === 0 ? sideA : sideB;
  const N = cfg.names || [], foe = String(foeSide.name || '敵').replace(/の軍$|軍$|方$/, '');
  const a = isTouch ? 18 : 22, k = P.k;
  if (k === 0 && cfg.allies !== false) {
    const AL = (cfg.allies || [{ name: `${String(mySide.name || '味方').replace(/の軍$|軍$|方$/, '')}の本隊の先手` }, { name: `${String(mySide.name || '味方').replace(/の軍$|軍$|方$/, '')}の本隊の二の手` }]).slice(0, nearA > 40 ? 1 : 2);
    AL.forEach((al, i) => {
      const q = at(-4, i ? 14 : -14);
      const list = [...(al.busho ? [{ type: 'busho', n: 1, o: { name: al.busho, horse: true, invuln: true, mustLive: true } }] : []), uS(isTouch ? 3 : 4), uA(isTouch ? 14 : 18)];
      allyGroup(rt, { name: al.name, team: me.team, faction: mySide.faction, anchor: q, facing: Math.atan2(fx, fz), fullStrength: true, noRout: true, aggro: 30, seekRange: 40, morale: 95, order: 'hold', queue: 'rest' }, list);
    });
  }
  const W = [[[34, 0], [30, -24]], [[30, 26]], [[32, -14], [28, 20]], [[30, 6]], [[26, -6], [30, 22]]][k];
  W.forEach(([fw, sd], j) => {
    const nm = N[(k * 2 + j) % Math.max(1, N.length)] || `${foe}の本隊の${['先手', '右の手', '左の手', '二の備え', '騎馬', '新手', '旗本の手', '後の手'][(k * 2 + j) % 8]}`;
    const list = [...(j === 0 ? [{ type: 'samurai', n: 1, o: { name: `${nm}の侍大将` } }] : []), uS(4), uA(j ? a - 4 : a), ...(k === 2 ? [uG(3)] : k === 3 ? [uB(3)] : [])];
    enemyGroup(rt, { name: nm, team: foeTeam, faction: foeSide.faction, anchor: at(fw, sd), facing: Math.atan2(-fx, -fz), order: 'attack', aggro: 40, seekRange: 60, morale: 90, queue: 'foot', ...(OOG_K1216Q ? { queueLead: 1 } : {}) }, list);
  });
  const sh = (cfg.shouts || [])[k] || [['見張り', `${foe}の本隊じゃ！　押し寄せてくる！`], ['組頭', '右からも来る！　列を崩すな！'], ['見張り', '左の手が押されておる！　加われ！'], ['組頭', `まだ来る！　${foe}の新手じゃ！`], ['見張り', '旗本が前へ出た！　総がかりじゃ！']][k];
  rt.say(sh[0], sh[1], 3.2);
  try { rt.army.play?.('eshout', at(30, 0), 1.6); } catch (e) { /* 音が無くても進む */ }
  P.k++;
}
// 任務の札の文で段を見分ける（独自の戦の when）
export const byMission = (re) => (rt) => { try { if (typeof rt.flags?.dObjText === 'string') return re.test(rt.flags.dObjText); const D = rt.def, k = D.missionOf?.(rt); const M = typeof D.missions === 'function' ? D.missions(rt) : D.missions; const t = M?.[k]; return typeof t === 'string' && re.test(t); } catch (e) { return false; } };
