// 天下の地図の記録を開く時に一度だけ、型の違う欄を直す（japan.js の ensureJapan が prep・initNaisei の前に呼ぶ）。
// 直すのは「有って、型が違う」欄だけ。無い欄と、null に意味のある欄（post・at・b・order など）は触らないので、正しい記録は一字も変わらない。
// 数の形の字（"200"）は数にする。直せない欄は落とす（後の prep・initNaisei が補う物）か、初めの値にする。人・城・家の行は捨てない。
import { MAP_SCENARIOS } from './japan_data.js';
import { MIBUN, TORIDE_COST } from './naisei.js';
import { BUSHO } from './generals_data.js';

const object = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const asNum = (v) => (isNum(v) ? v : typeof v === 'string' && v.trim() && Number.isFinite(+v) ? +v : undefined);
// o[k] が有れば数にする。直せなければ d（d が無ければ欄を落とす）。keepNull：null に意味がある欄
function num(o, k, d, keepNull) {
  const v = o[k];
  if (v === undefined || (v === null && keepNull) || isNum(v)) return;
  const n = asNum(v) ?? d;
  if (n === undefined) delete o[k]; else o[k] = n;
}
const str = (o, k) => { if (o[k] !== undefined && typeof o[k] !== 'string') delete o[k]; };
// 城や家の番号を鍵にした「数の表」。表でなければ落とす（prep が空で作り直す）
function table(J, key, d) {
  if (J[key] === undefined) return;
  if (!object(J[key])) { delete J[key]; return; }
  for (const k of Object.keys(J[key])) num(J[key], k, d);
}
// 欄の集まり（null に意味がある）。物でないか、要の数が直せなければ丸ごと無しにする（評定・報せなど、作り直される物）
function record(J, key, need, more = []) {
  const r = J[key];
  if (r === undefined || r === null) return null;
  const ok = object(r) && need.every((k) => asNum(r[k]) !== undefined);
  if (!ok) { J[key] = null; return null; }
  for (const k of [...need, ...more]) num(r, k);
  return r;
}

export function cleanJapan(J) {
  const D = MAP_SCENARIOS[J.scn];
  if (!D) return J;
  const castle = new Map(D.castles.map((c) => [String(c.id), c]));
  // 城と家の番号は、地図に有る物だけ（無い番号は札で名が引けず落ちる）
  const isClan = (v) => Object.hasOwn(D.clans, v), isCastle = (v) => castle.has(String(v));
  // 持ち主：直せない城は、その地図の初めの持ち主へ
  for (const id of Object.keys(J.own)) {
    num(J.own, id, castle.get(id)?.clan);
    if (castle.has(id) && !isClan(J.own[id])) J.own[id] = castle.get(id).clan;
  }
  num(J, 'pl', undefined, true);
  for (const k of ['taken', 'lost']) num(J, k, 0);
  for (const k of ['kou', 'levy', 'spyAct', 'acted', 'envoy', 'shiroSpent', 'lastTaken']) num(J, k);
  num(J, 'post', null, true);
  if (J.post != null && !isCastle(J.post)) J.post = null;
  if (J.cmdT !== undefined && J.cmdT !== null && (asNum(J.cmdT) === undefined || asNum(J.cmdN) === undefined)) { delete J.cmdT; delete J.cmdN; }
  num(J, 'cmdT'); num(J, 'cmdN');
  // 身分は表の番号（0〜MIBUN の終わり）。外れると札が開けない
  num(J, 'mibun');
  if (J.mibun != null && !(Number.isInteger(J.mibun) && MIBUN[J.mibun])) { if (J.lordInit) J.mibun = MIBUN.length - 1; else delete J.mibun; }

  for (const k of ['pact', 'grudge', 'fallen', 'scout', 'rewardT', 'koku', 'fort']) table(J, k);
  table(J, 'marry', 0);   // 婚姻は「欄が有る」事に意味があるので、直せなくても残す
  if (J.ev !== undefined) { if (!object(J.ev)) delete J.ev; else for (const k of Object.keys(J.ev)) if (typeof J.ev[k] !== 'boolean') num(J.ev, k, 1); }

  if (J.dom !== undefined) {
    if (!object(J.dom)) delete J.dom;
    else for (const id of Object.keys(J.dom)) {
      const d = J.dom[id], c = castle.get(id);
      if (!object(d)) { delete J.dom[id]; continue; }   // initNaisei が城の値を作り直す
      const k0 = c?.koku ?? 0;
      num(d, 'k', k0);
      num(d, 's', Math.round((k0 / 40) * ({ hira: 1.2, yama: 0.9, toride: 0.5 }[c?.type] ?? 1)));
      num(d, 'h', Math.round((d.k ?? k0) * 0.03 / 10) * 10);
      num(d, 'm', 60);
      num(d, 'kt', 0); num(d, 'kj'); num(d, 'kn', -9); num(d, 'food');
      if (d.shiro !== undefined && !object(d.shiro)) delete d.shiro;
    }
  }
  if (J.bank !== undefined) {
    if (!object(J.bank)) delete J.bank;
    else for (const cid of Object.keys(J.bank)) {
      const b = J.bank[cid];
      if (!object(b)) delete J.bank[cid];   // initNaisei が蔵を作り直す
      else { num(b, 'g'); num(b, 'f'); }
    }
  }
  if (J.toride !== undefined) {
    if (!object(J.toride)) delete J.toride;
    else for (const id of Object.keys(J.toride)) {
      const f = J.toride[id];
      if (!object(f)) { delete J.toride[id]; continue; }
      num(f, 'until', (asNum(J.turn) ?? 0) + TORIDE_COST.days);
      num(f, 'clan', J.own[id]);
      if (f.clan !== undefined && !isClan(f.clan)) f.clan = J.own[id];
    }
  }

  if (J.lord !== undefined) {
    if (!object(J.lord)) delete J.lord;
    else for (const id of Object.keys(J.lord)) str(J.lord, id);   // 空いた城主は initNaisei が補う
  }
  if (J.gen !== undefined) {
    if (!object(J.gen)) delete J.gen;
    else for (const n of Object.keys(J.gen)) {
      const known = Object.hasOwn(BUSHO, n);
      if (!object(J.gen[n])) J.gen[n] = { c: -1, at: null, loy: 70, ...(known ? {} : { s: [50, 50, 50, 50], b: null, tr: '', lk: 'm1' }) };
      const e = J.gen[n];
      num(e, 'at', null, true);
      if (e.at != null && !isCastle(e.at)) e.at = null;
      num(e, 'c', J.own[e.at] ?? -1);
      if (e.c !== undefined && e.c !== -1 && !isClan(e.c)) e.c = J.own[e.at] ?? -1;
      num(e, 'loy', e.me ? 100 : 70);
      num(e, 'b', null, true);
      if (e.s !== undefined && e.s !== null) {
        if (!Array.isArray(e.s) || e.s.length < 4) { if (known) delete e.s; else e.s = [50, 50, 50, 50]; }
        else for (let i = 0; i < 4; i++) num(e.s, i, 50);
      }
      if (e.dead !== undefined && e.dead !== null && typeof e.dead !== 'boolean') num(e, 'dead', e.dead ? 1 : 0);
      for (const k of ['tr', 'lk', 'bio', 'k']) str(e, k);
    }
  }
  if (J.me !== undefined && typeof J.me !== 'string') { const me = Object.keys(J.gen || {}).find((n) => J.gen[n].me); if (me) J.me = me; else delete J.me; }

  if (J.hist !== undefined) {
    const rows = Array.isArray(J.hist) ? J.hist.filter((h) => object(h) && object(h.c)) : [];
    for (const h of rows) { num(h, 't', 0); for (const k of Object.keys(h.c)) num(h.c, k, 0); }
    if (!rows.length) delete J.hist;   // prep が今の形勢で作り直す
    else if (rows.length !== J.hist.length) J.hist = rows;
  }
  if (J.threats !== undefined) {
    if (!Array.isArray(J.threats)) delete J.threats;
    else {
      const ok = J.threats.filter((x) => object(x) && isCastle(asNum(x.to)) && asNum(x.from) !== undefined && isClan(asNum(x.clan)));
      for (const x of ok) for (const k of ['from', 'to', 'clan', 't']) num(x, k);
      if (ok.length !== J.threats.length) J.threats = ok;
    }
  }
  // 以下は一季の間だけの物。要の数が直せなければ無しにする
  for (const m of Array.isArray(J.moves) ? J.moves : []) if (object(m)) for (const k of ['from', 'to', 'clan', 'def']) num(m, k);
  for (const l of Array.isArray(J.log) ? J.log : []) if (object(l)) num(l, 't', asNum(J.turn) ?? 0);
  if (record(J, 'order', ['cid', 'until'], ['t']) && !isCastle(J.order.cid)) J.order = null;
  record(J, 'flow', ['g', 'f', 'h'], ['t']);
  if (record(J, 'allianceOffer', ['cid'], ['t']) && !isClan(J.allianceOffer.cid)) J.allianceOffer = null;
  record(J, 'promo', ['t']);
  for (const l of [J.report?.lines, J.report?.rest].flatMap((a) => (Array.isArray(a) ? a : []))) if (object(l)) num(l, 't', asNum(J.turn) ?? 0);
  if (record(J, 'report', ['t'], ['more']) && !(Array.isArray(J.report.lines) && J.report.lines.every(object) && (J.report.rest === undefined || Array.isArray(J.report.rest) && J.report.rest.every(object)))) J.report = null;
  const hy = record(J, 'hyo', ['t', 'said', 'decided']);
  if (hy) {
    if (!Array.isArray(hy.items) || !hy.items.every((it) => object(it) && (it.cid == null || isCastle(asNum(it.cid))))) J.hyo = null;
    else for (const it of hy.items) { num(it, 'cid', undefined, true); num(it, 'pr'); }
  }
  if (object(J.did)) num(J.did, 't');
  return J;
}
