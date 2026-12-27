// 12/16 Kaito（全217戦の報告 2章「斬り合う相手が少なくて退屈」93戦・「行き先の印に着いても、6秒なにも起きない」12戦・「任務札が長く変わらないのに、何も起きない」8戦）：
//   8章「近接戦を主題とする戦で、60秒以上敵と接触しない時間を作らない」「着いて6秒無反応を0件」を、戦ごとの継ぎ当てでなく一か所で。
//   一秒ごとに見て、①本人の 18m 内に戦える敵がいない時間が 35 秒続いた、②行き先の印の 10m 内に着いて 4 秒、任務札も変わらず敵もいない、の時に、
//   本人に一番近い敵の組（塀・柵の向こうでない・待ち伏せや筋書きで待たせた組でない）を本人へ押し寄せさせ、味方の組頭の一声を掛ける（字は足さない・声と動きで分からせる）。
//   敵の数・一太刀の強さは変えない（殺意と不利は下げない）。戦の def.noLullPush で切れる・?lull=0 で前の通り
const OFF = typeof location !== 'undefined' && /[?&]lull=0\b/.test(location.search);
const LP_OFF = typeof location !== 'undefined' && /[?&]k1219lp=0\b/.test(location.search);
// 12/25 K278（act bot 天王寺・岡山 291秒「印『本陣の前』に着いても6秒なにも起きない」）：着いた時に寄せられる敵の組が無い（筋書きで据えた組ばかり・寄せた直後の二十五秒の内）と、
//   声も動きも無いまま帰っていた。着いた印ごとに一度、組頭の「ここで備えよ」の一声だけは掛ける（敵・数・強さは変えない）。?k1225arr=0 で前
const AR_OFF = typeof location !== 'undefined' && /[?&]k1225arr=0\b/.test(location.search);
const HOLD_LINES = ['ここで備えよ。じきに来るぞ！', '持ち場はここじゃ。槍を揃えて待て！', '敵はまだ見えぬ。気を抜くな！'];
const holdSay = (rt) => { if (AR_OFF) return; rt._holdN = (rt._holdN || 0) + 1; try { rt.say?.('組頭', HOLD_LINES[rt._holdN % HOLD_LINES.length], 2.6); } catch (e) { /* 声が出せなくても戦は進む */ } };
const LINES = ['来るぞ、槍を揃えよ！', '敵が寄せて来た。構えい！', '新手じゃ、怯むな！', '向こうから来おった。迎え撃て！'];

function markerPos(rt) {
  const ms = rt.markers || [];
  for (const m of ms) {
    if (m.red || m.id === 'horse-loose' || m.waitAction || m.waitGuide) continue;
    const q = typeof m.pos === 'function' ? m.pos() : m.pos;
    if (q && Number.isFinite(q.x) && Number.isFinite(q.z)) return { key: (m.id || '') + ':' + Math.round(q.x / 5) + ',' + Math.round(q.z / 5), q };
  }
  return null;
}

export function lullPushTick(rt) {
  if (OFF || !rt || rt.def?.noLullPush || rt.def?.town || rt.def?.dojo || rt.over || rt.disposed) return;
  const P = rt.player?.u, A = rt.army;
  if (!P || !P.alive || !A || P.noTarget) return;
  const t = rt.t || 0;
  const S = rt._lull || (rt._lull = { next: 0, contact: t, arr: null, done: new Set(), pushT: -1e9 });
  if (t < S.next) return;
  S.next = t + 1;
  // 始まる前・説明・前置きの章・止めた間は数えない（数え始めも今に寄せる）
  if (rt.flags?.beforeWar || rt._prologue || (rt.prelude && rt.prelude !== 'done') || rt.hud?.introWaiting || rt.phase === 'brief' || rt.paused || t < 20) { S.contact = t; S.arr = null; return; }
  const foe = A.nearestEnemy(P, 18, (o) => !o.fleeing && !o.isStruct && !o.civ && !o.noTarget);
  // 数え（bot の記録 rep.lull）：敵と触れない一番長い間と、押し寄せた回数
  S.maxGap = Math.max(S.maxGap || 0, t - S.contact);
  if (foe) { S.contact = t; S.arr = null; return; }
  const objKey = (rt.objectives || []).map((o) => o.text + (o.state || '') + (o.progress || '')).join('|');
  let why = '', arrived = false;
  if (t - S.contact >= 35) why = 'lull';
  const mk = markerPos(rt);
  if (mk && Math.hypot(mk.q.x - P.pos.x, mk.q.z - P.pos.z) <= 10 && !S.done.has(mk.key)) {
    if (!S.arr || S.arr.key !== mk.key) S.arr = { key: mk.key, t, obj: objKey };
    else if (S.arr.obj !== objKey) S.done.add(mk.key);   // 着いて札が変わった＝何か起きた
    else if (t - S.arr.t >= 4) { why = why || 'arrive'; arrived = true; S.done.add(mk.key); }
  } else if (S.arr && (!mk || S.arr.key !== mk.key)) S.arr = null;
  if (!why) return;
  if (t - S.pushT < 25) { if (arrived) holdSay(rt); return; }
  // 押し寄せる組を選ぶ：本人から 220m 内で一番近い、戦える敵の組
  let best = null, bd = 220;
  for (const g of A.groups) {
    if (g.team === P.team || g.routed || !g.count || g.count < 3 || g.civ || g.hidden || g.ambush || g.guard || g.fixed || g.interiorHold || g.honjin || g.isTaisho) continue;
    if (g.stay && !(g._rsv || g.isReserve || g._far)) continue;   // 筋書きが待たせた組は動かさない（共通の待つ備・遠くの備だけ起こす）
    if (g.order === 'attack' && g.focus === P) continue;
    // 12/19 15:00 UTC クラウド 関ヶ原の持ち主（act bot 携帯 描かず POSLOG の order の見張り＝816秒 path>attack@lull_push.js:57）：島津の段の始めに『島津義弘の隊』（筋書きで道すじを歩かせる noAI の path）を
    //   ここが本人へ押し寄せさせ、隊ごと道を外れて本人の六歩内に敵三十人（bot は「避」のまま）・義弘が戦場を脱せなかった。筋書きが道を歩かせている組（noAI の path・move）は取らない（他の組を寄せる）。?k1219lp=0 で前
    if (!LP_OFF && g.noAI && (g.order === 'path' || g.order === 'move')) continue;
    const c = g.center(); if (!c || !Number.isFinite(c.x)) continue;
    const d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z);
    if (d >= bd || d < 8) continue;
    if (A.wallBetween && A.wallBetween({ x: c.x, y: P.pos.y, z: c.z }, -1, P.pos)) continue;
    bd = d; best = g;
  }
  if (!best) { if (arrived) holdSay(rt); return; }
  S.pushT = t; S.contact = t - 20;   // 来るまでの間は数え直さない（着くまで二十秒ほど見る）
  best.stay = false; best.order = 'attack'; best.focus = P; best.march = false; best.dest = null; best.path = null;
  best.seekRange = Math.max(best.seekRange || 0, Math.min(90, bd + 10)); best.aggro = Math.max(best.aggro || 0, 18);
  rt._lullN = (rt._lullN || 0) + 1; S.n = (S.n || 0) + 1; if (why === 'arrive') S.nArr = (S.nArr || 0) + 1;
  try { rt.say?.('組頭', LINES[rt._lullN % LINES.length], 2.6); } catch (e) { /* 声が出せなくても寄せは続く */ }
}

// 12/25 K467（kaito「敵の大軍が攻めてくる：寄せで十人ほどしか来ない」）：戦ごとに継がず一か所で。本人が斬り合いの中にいる（40m 内に敵3人以上）のに
//   40m 内の敵が24人に届かない状態が4秒続いたら、近くの手の空いた敵の組（多くて4組）を一緒に本人へ寄せる。兵は足さない・強さも変えない。
//   筋書きが持つ組（伏兵・守り・本陣・道を歩かせる noAI・待たせた組）と、塀や崖の向こうの組は動かさない。45秒に一度まで。?try=1 の裏・?k1471a=0 で前
const MP_WANT = 24, MP_MIN = 3, MP_GAP = 45, MP_GROUPS = 4, MP_FAR = 130;
export function massPushTick(rt) {
  if (!(globalThis.__k71off ? !globalThis.__k71off('k1471a') : false)) return;
  if (!rt || rt.def?.noLullPush || rt.def?.lullDraw === false || rt.def?.town || rt.def?.dojo || rt.over || rt.disposed) return;
  const P = rt.player?.u, A = rt.army;
  if (!P || !P.alive || !A || P.noTarget) return;
  const t = rt.t || 0;
  const S = rt._mass || (rt._mass = { next: 30, thin: null, last: -1e9, n: 0, groups: 0, chk: null, log: [] });
  if (t < S.next) return;
  S.next = t + 1;
  if (rt.flags?.beforeWar || rt.flags?.ending || rt._prologue || (rt.prelude && rt.prelude !== 'done') || rt.phase === 'brief' || rt.paused ||
      rt.aftermath || rt.withdrawal || P.hp < P.maxHp * 0.5) { S.thin = null; return; }
  let near = 0;
  for (const u of A.units) {
    if (u.team === P.team || !u.alive || u.gone || u.fleeing || u.isStruct || u.civ || u.noTarget) continue;
    const dx = u.pos.x - P.pos.x, dz = u.pos.z - P.pos.z;
    if (dx * dx + dz * dz < 1600) near++;
  }
  if (S.chk && t >= S.chk[0] + 20) { S.log.push([Math.round(S.chk[0]), S.chk[1], near]); S.chk = null; }   // 確かめの数え：寄せた時と二十秒後の40m内の敵
  if (near < MP_MIN || near >= MP_WANT) { S.thin = null; return; }
  if (S.thin == null) S.thin = t;
  if (t - S.thin < 4 || t - S.last < MP_GAP) return;
  const list = [], mk = markerPos(rt);
  for (const g of A.groups) {
    if (g.team === P.team || g.routed || !g.count || g.count < 5 || g.civ || g.people || g.hidden || g.ambush || g.guard || g.campGuard || g.formation === 'ring' ||
        g.interiorHold || g.honjin || g.isTaisho || g.noEngage || g.retreatOnly || g.peaceful || g.noLull || g.isRunner || g.marching || g._charge ||
        g._k781Hold || g._hideWalk || g.noAI || g.focus === P || /本陣|旗本|馬廻/.test(g.name || '')) continue;
    // すでに「かかれ」の組か、布陣の表の構えた塊だけ（筋書きが待たせた組・道を歩かせる組は取らない）
    if (!(g.order === 'attack' || (g._fjR && g.order === 'hold' && !g.stay))) continue;
    const c = g.center(); if (!c || !Number.isFinite(c.x)) continue;
    const d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z);
    if (d < 30 || d > MP_FAR) continue;
    if (mk && Math.hypot(c.x - mk.q.x, c.z - mk.q.z) < 40) continue;   // 行き先の印で本人を待つ組は前に呼ばない（着いた時に誰もいなくなる）
    if (A.wallBetween && A.wallBetween({ x: c.x, y: P.pos.y, z: c.z }, -1, P.pos)) continue;
    let y = null; for (const u of g.units) if (u.alive) { y = u.pos.y; break; }
    if (y == null || Math.abs(y - P.pos.y) > 8) continue;
    list.push({ g, d });
  }
  list.sort((a, b) => a.d - b.d);
  let sum = near, k = 0;
  for (const { g, d } of list) {
    if (sum >= MP_WANT + 8 || k >= MP_GROUPS) break;
    g.order = 'attack'; g.focus = P; g.fixed = false; g.stay = false;   // 布陣の表の隊は fixed（持ち場の並び）なので、寄せる時は外す
     g.march = false; g.dest = null; g.path = null; g.allOutRun = true;
    g.seekRange = Math.max(g.seekRange || 0, Math.min(MP_FAR + 10, d + 10)); g.aggro = Math.max(g.aggro || 0, 18);
    sum += g.count; k++;
  }
  if (!k) return;
  S.last = t; S.thin = null; S.n++; S.groups += k; S.chk = [t, near];
}
