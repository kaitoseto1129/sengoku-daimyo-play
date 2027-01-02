// 隊列の見張り（12/14 kaito「隊列を組んでない組は一切なくして」「どこに向かってんねん」「目標地点と逆の向きをしているのとかおかしい」）
// bot（playbot.js）が一秒に一度だけ数える。描かない。毎コマの探しは足さない。
//   unformed：戦っていない（誰も相手を持たない）四人以上の組で、持ち場からの遅れ（40m 内の者）の平均が 6m を越えた組（組×秒）
//   stray   ：戦っていない組で、持ち場から40m より外れた者（一秒の中の一組の一番多い数）
//   aimless ：三十秒より長く進み続け、行き先（dest・path・狙い）を持たない組の数
//   back    ：相手を持たず（敵を見たまま後ずさる者は除く）に秒速1m より速く進む兵のうち、体の向きと進む向きが120度より開いた兵（一秒の中の一番多い数）
//   faceAway：止まって構える組（hold・yari・attack・idle）で、60m 内の一番近い敵に背（120度より）を向けた組（組×秒）
// 12/19 クラウド岐阜城：?fawhy=1 で崩れた組の訳（order・形・遅れ）を bot の記録の form.why に出す（既定は前と同じ）
try { if (typeof location !== 'undefined' && /[?&]fawhy=1/.test(location.search)) globalThis.__faWhy = 1; } catch (e) { /* 無い時は出さない */ }
const ad = (a, b) => { let d = (a - b) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); };

export function formAuditTick(b, dt) {
  const A = b?.army; if (!A) return;
  const S = b._formAudit || (b._formAudit = { acc: 0, unformed: {}, aimless: {}, back: 0, backAt: '', faceAway: {}, mv: new Map() });
  if ((S.acc += dt) < 1) return;
  S.acc = 0;
  if (globalThis.__faWhy && !A._faBorn && typeof A.addGroup === 'function') {   // 名無しの組の生まれを記す（?fawhy=1 だけ・既定は触らない）
    A._faBorn = 1; const add0 = A.addGroup;
    A.addGroup = function (o, ...r) { const g = add0.call(this, o, ...r); if (g && !g.name) { try { g._born = (new Error().stack || '').split('\n').slice(2, 4).map((l) => (l.match(/([\w.]+\.js):(\d+)/) || []).slice(1).join(':')).join('<'); } catch (e) { /* 記せない時は無し */ } } return g; };
  }
  const probe = S.p || (S.p = { x: 0, z: 0 });
  for (const g of A.groups) {
    if (g.isPlayerSquad || g.routed || g.count < 4 || g.civ || g.clashSide) continue;   // 軽い兵から起こした乱戦の群れ（world_army の備の兵）は数えない
    let fight = false, s = 0, c = 0, far = 0;
    for (const u of g.units) {
      if (!u.alive || u.fleeing || u.isPlayer || u.woundOut || u.wkClash) continue;
      if (u.target || u.atk) { fight = true; break; }
      const p = g.slotPos(u.slot, g.initial, probe), dd = Math.hypot(p.x - u.pos.x, p.z - u.pos.z);
      if (dd < 40) { s += dd; c++; } else far++;   // 40m より外れた者は隊列の遅れでなく「はぐれ」として別に数える（marchPace と同じ物差し）
    }
    if (!fight && far) S.stray = Math.max(S.stray || 0, far);
    // 12/27 クラウド 天王寺砦の持ち主：名の無い組（供回りの輪・足した組）は「t0 」とだけ出て誰か分からなかった。名が無い時だけ将の名・数・要を添える（数え方は同じ）
    //   ?fawhy=1 の時は、名無しの組を作った所（呼び出しの二段上のファイルと行）も添える
    const key = `t${g.team} ${g.name || `〔名無し ${g.leader?.name || g.units.find((u) => u.alive)?.type || ''}${g._born ? '・' + g._born : ''}〕`}`;
    if (!fight && c && s / c > 6) {
      S.unformed[key] = (S.unformed[key] || 0) + 1;
      if (globalThis.__faWhy) { const w = S.why || (S.why = {}), u0 = g.units.find((u) => u.alive), k = `${key}|${g.order}|${g.formation}${g.marching ? '/M' : ''}|${u0?.wkFrom ? 'wk' : ''}${g.stay ? 's' : ''}${g._glideTo ? 'gl' : ''}|L${Math.round(s / c / 4) * 4}|c${Math.min(200, Math.round((u0?.camD || 0) / 50) * 50)}|as${(g.anchorSpeed || 0).toFixed(0)}`; w[k] = (w[k] || 0) + 1; }
    }
    const moving = g.anchorSpeed > 0.3, m = S.mv.get(g) || 0;
    S.mv.set(g, moving ? m + 1 : 0);
    if (m + 1 > 30 && moving && !g.dest && !g.path && !g.focus && !g._glideTo) S.aimless[key] = 1;
    if (!moving && !fight && (g.order === 'hold' || g.order === 'yari' || g.order === 'attack' || g.order === 'idle')) {   // 行く・道の途中で遅れを待つ組は行く先を向いたままでよい（着いて構える組だけ）
      let best = null, bd = 60;
      A.forNear(g.anchor.x, g.anchor.z, 60, (o) => { if (o.alive && o.team !== g.team && !o.fleeing && !o.noTarget && !o.civ && !o.isStruct) { const d = Math.hypot(o.pos.x - g.anchor.x, o.pos.z - g.anchor.z); if (d < bd) { bd = d; best = o; } } });
      if (best && ad(g._face ?? g.facing, Math.atan2(best.pos.x - g.anchor.x, best.pos.z - g.anchor.z)) > 2.09) S.faceAway[key] = (S.faceAway[key] || 0) + 1;
    }
  }
  let back = 0;
  for (const u of A.units) {
    if (!u.alive || u.isPlayer || u.fleeing || u.target || u.atk || u.isStruct || u.backUntil > A.time || u._awayFace != null || u.pressBack || u.combatRetreat) continue;   // 敵を見たまま後ずさる（K016）は数えない
    const v = Math.hypot(u.mv.x, u.mv.z);
    if (v > 1 && ad(u.heading, Math.atan2(u.mv.x, u.mv.z)) > 2.09) { back++; if (!S.backAt) S.backAt = `${u.type} ${u.group?.name || ''}（${u.group?.order || ''}）`; }
  }
  S.back = Math.max(S.back, back);
}

// 戦の終わりの一行（数と、多い組の名）
export function formAuditReport(b) {
  const S = b?._formAudit; if (!S) return null;
  const top = (o) => Object.entries(o).sort((a, z) => z[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} ${v}`).join('・');
  const sum = (o) => Object.values(o).reduce((a, v) => a + v, 0);
  return { unformed: sum(S.unformed), unformedTop: top(S.unformed), aimless: Object.keys(S.aimless).length, aimlessTop: Object.keys(S.aimless).slice(0, 3).join('・'),
    back: S.back, backAt: S.backAt, stray: S.stray || 0, faceAway: sum(S.faceAway), faceAwayTop: top(S.faceAway), ...(S.why ? { why: Object.entries(S.why).sort((a, z) => z[1] - a[1]).slice(0, 30) } : {}) };
}
