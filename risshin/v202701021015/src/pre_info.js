// K729（要件書 6-3 ステージ詳細・出陣確認）：戦の前の一枚に、勝ち負けの条件・任務の段・味方と敵の武将を足す（12/05 iMac 群れの係）。
//   字は今ある表から引くだけ（任務の段＝stages.js の STAGES・武将＝bushou_roster.js の BATTLE_BUSHOU）。新しい字は「勝ち」「負け」などの見出しだけ。
//   表は戦の前の一枚を開いた後に読む（本陣の読み込みを重くしない）。英語の時は、その戦の訳の表（i18n_<id>.js）も読み、訳せない欄は出さない（日本語を混ぜない）。
import { K1495, HAN } from './k1495_iro.js';
import { isEn, addEn, tr } from './i18n.js';
import { K1348, medalRow, missionSvg, missionKind, MEDAL_CSS } from './mission_icons.js';

addEn([['勝ち', 'Win'], ['負け', 'Lose'], ['任務', 'Missions'], ['味方の武将', 'Allied generals'], ['敵の武将', 'Enemy generals'],
  ['命が尽きる', 'You fall in battle']]);
addEn([[/^ほか(\d+)人$/, (m) => `and ${m[1]} more`]]);

const K1290 = !/[?&]k1290=0(&|$)/.test(globalThis.location?.search || '');
// K1860 Y17（aimi 12/30「任務五つ・味方・敵の字が小さく詰まる」）：戦の札（K1859）では、初めの任務だけ大きく全文、残りは短い見出し（文の最後の読点より後＝今ある字だけ）を二列に。
//   味方と敵は家紋と兵の数（battle_detail_data.js の c）を大きく、名は小さく。?y17=0 で前
export const Y17 = !/[?&]y17=0(&|$)/.test(globalThis.location?.search || '');
const short = (t) => { const s = t.slice(t.lastIndexOf('、') + 1); return s.length >= 4 ? s : t; };
const JA = /[぀-ヿ㐀-鿿]/;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// 英語の時：訳して日本語が残れば null（その欄を出さない）
const say = (s) => { if (!isEn()) return s; const o = tr(s); return JA.test(o) ? null : o; };

// その戦の年の名で出す（名簿は後の名で一人にまとめている。考証：木下→羽柴は天正元年〔1573〕、松平元康→家康は永禄六年・徳川は永禄九年末）
const nameIn = (n, y) => !y ? n : n === '羽柴秀吉' && y < 1573 ? '木下藤吉郎' : n === '徳川家康' && y < 1563 ? '松平元康' : n === '徳川家康' && y < 1567 ? '松平家康' : n;
// K1348（遊んだ人の声 P38・12/23）：任務の数・順・勝つ条件を絵で。任務を一つずつ丸の絵（旗＝行く・槍＝戦う・兜＝将を討つ・盾＝守る・炎・門）で並べ、
//   全部に✓が付くと勝ち（金の印）。負けは空になった命の棒。前にあった「任務を全部（N）果たす。最後は…」の文は外した（字を減らす）
const CSS = MEDAL_CSS + `
#screen .pc .pi .mi-row { gap:3px; row-gap:8px; align-self:center; }
#screen .pc .pi .pi-row.pi-winrow { display:flex; gap:8px; grid-column:1 / -1; }
#screen .pc .pi .pi-winrow .pi-k { width:auto; min-width:0; flex:none; }
#screen .pc .pi .mi-row .mi + .mi::before { width:3px; }
#screen .pc .pi .pi-seal { width:34px; height:34px; flex:none; }
#screen .pc .pi .pi-life { display:inline-block; vertical-align:middle; width:64px; height:12px; margin-right:8px; }
#screen .pc .pi .pi-steps.k1348 { list-style:none; padding-left:0; }
#screen .pc .pi .pi-steps.k1348 li { display:flex; align-items:center; gap:8px; margin:0 0 4px; }
#screen .pc .pi .pi-steps.k1348 li > i { display:inline-flex; width:20px; height:20px; flex:none; color:var(--iro-kin,#d9b24f); }
#screen .pc .pi .pi-steps.k1348 li > i svg { width:100%; height:100%; }
#screen .pc .pi .pi-steps.k1348 li > b { margin-left:auto; display:inline-flex; align-items:center; gap:3px; color:var(--iro-shu-1,#ff8a78); font-variant-numeric:tabular-nums; white-space:nowrap; }
#screen .pc .pi .pi-steps.k1348 li > b svg { width:15px; height:15px; }
`;
const SEAL = K1495 ? HAN.replace('<svg', '<svg class="pi-seal"') : '<svg class="pi-seal" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45" fill="var(--iro-kin,#c9a24a)" stroke="var(--iro-kin-1,#fff3ba)" stroke-width="4"/><path d="M28 52L44 68L73 34" fill="none" stroke="var(--iro-sumi,#14120f)" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const LIFE = '<svg class="pi-life" viewBox="0 0 64 12" aria-hidden="true"><rect x="1" y="1" width="62" height="10" rx="3" fill="var(--iro-sumi,#1a1613)" stroke="var(--iro-shu-4,#a03024)" stroke-width="2"/><rect x="3" y="3" width="5" height="6" rx="1" fill="var(--iro-shu,#d8392b)"/></svg>';

const names = (list, y, MAX = 5) => {
  const shown = list.slice(0, MAX).map((n) => say(nameIn(n, y)));
  if (shown.some((x) => x == null)) return null;
  const more = list.length > MAX ? say(`ほか${list.length - MAX}人`) : '';
  return esc(shown.join('・')) + (more ? `　${esc(more)}` : '');
};

export async function fillPreInfo(id, el) {
  if (!el || !id) return;
  try {
    const [S, R] = await Promise.all([import('./stages.js'), import('./bushou_roster.js')]);
    if (isEn()) await Promise.all([import(`./i18n_${id}.js`).then((m) => addEn(m.default)).catch(() => {}), import('./i18n_pre_info.js').then((m) => addEn(m.default)).catch(() => {})]);
    if (!el.isConnected) return;
    // K1254（12/20 クラウド・全戦の遊び）：戦が自分の段の表（def.stagesOverride）を持つ稲生は、戦の中と同じ五つの任務を出す（?k1254pre=0 で前）
    let over = null;
    if (id === 'inou' && !/[?&]k1254pre=0\b/.test(globalThis.location?.search || '')) { try { over = (await import('./inou/k1212.js')).K1212_PRE?.() || null; } catch (e) { over = null; } }
    if (!el.isConnected) return;
    // 表（mission_table.js）は戦の中の右上と同じ並び。豊臣・徳川の戦は STAGES が戦の本体を読むまで空なので、これが無いと任務の数が出ない
    let table = null, counts = [];
    if (K1348) { try { table = (await import('./mission_table.js')).MISSION_TABLE[id] || null; } catch (e) { table = null; } if (!el.isConnected) return; }
    if (table && !over) { counts = table.map((x) => (Array.isArray(x) ? x[1] : 0)); table = table.map((x) => (Array.isArray(x) ? x[0] : x)); }
    if (table && !over) { try { const N = await import('./k1228_ninmu.js'); table = table.map((x) => N.ninmuText(id, x)); } catch (e) { /* 前の字のまま */ } if (!el.isConnected) return; }   // 12/28 任務の見直し：戦の中の右上と同じ字の直しを通す
    let steps = over || table || (S.STAGES[id] || []).map((e) => (Array.isArray(e) && typeof e[0] === 'string' ? e[0] : null)).filter(Boolean);
    try { const N = await import('./ninmu10.js'), S2 = await import('./state.js'); steps = steps.map((x) => N.ninmuMap(x, S2.scenarioKey() + ':' + id)); } catch (e) { /* 前の字のまま */ } if (!el.isConnected) return;   // K1848：戦の中の札と同じ字
    const rows = [];
    // 勝ち＝最後の段を果たす（stages.js の決まり）。負け＝本人の命が尽きる（どの戦も同じ）
    const win = steps.length ? say(steps[steps.length - 1]) : null;
    // K1290（kaito 12/21「全部のミッションの数を出陣の前に示すべき。敵をどの程度倒すことで合戦に勝利するのか」）：任務の数を見出しに、勝ちの行に「任務を全部（N）果たす」。?k1290=0 で前
    // 任務の丸と勝ちの✓は一行に収める（携帯で折れて✓が釦の下へ隠れた）。九つより多い時だけ折る
    const mi = Math.max(18, Math.min(28, Math.floor(((el.clientWidth || 311) - 60 - 37 - 3 * (steps.length - 1)) / (steps.length + .3))));
    if (K1348 && steps.length) rows.push(`<style>${CSS}</style><div class="pi-row pi-winrow"><span class="pi-k pi-win" style="align-self:center">${esc(say('勝ち'))}</span><span class="mi-row" style="--mi:${mi}px" role="img" aria-label="${esc(say('任務'))} ${steps.length}">${medalRow(steps.map((text) => ({ text })))}${SEAL}</span></div>`);
    else if (win && K1290 && steps.length > 1 && !isEn()) rows.push(`<div class="pi-row"><span class="pi-k pi-win">${esc(say('勝ち'))}</span><span>任務を全部（${steps.length}）果たす。最後は「${esc(win)}」</span></div>`);
    else if (win) rows.push(`<div class="pi-row"><span class="pi-k pi-win">${esc(say('勝ち'))}</span><span>${esc(win)}</span></div>`);
    rows.push(`<div class="pi-row"><span class="pi-k pi-lose">${esc(say('負け'))}</span><span>${K1348 ? LIFE : ''}${esc(say('命が尽きる'))}</span></div>`);
    const st = steps.map(say);
    const y17 = !!el.closest('.k59.y17');   // 付けるかは hub.js の一か所（英語・縦の画面は前のまま）
    if (K1348 && steps.length && !st.some((x) => x == null)) rows.push(`<div class="pi-row pi-top"><span class="pi-k">${esc(say('任務'))} <b class="pi-n">${st.length}</b></span><ol class="pi-steps k1348">${st.map((t, i) => `<li${y17 && !i ? ' class="y17-1"' : ''}><i>${missionSvg(missionKind(steps[i]))}</i><span>${esc(y17 && i ? short(t) : t)}</span>${counts[i] ? `<b aria-label="${counts[i]}">${missionSvg('fight')}${counts[i]}</b>` : ''}</li>`).join('')}</ol></div>`);
    else if (!K1348 && steps.length > 1 && !st.some((x) => x == null)) rows.push(`<div class="pi-row pi-top"><span class="pi-k">${esc(say('任務'))}${K1290 ? ` <b class="pi-n">${st.length}</b>` : ''}</span><ol class="pi-steps">${st.map((t) => `<li>${esc(t)}</li>`).join('')}</ol></div>`);
    const all = R.BATTLE_BUSHOU[id] || [];
    const side = (k) => all.filter((n) => R.ROSTER[n]?.battles?.[id]?.[0] === k);
    let det = null;
    if (y17) { try { det = await (await import('./battle_detail.js')).detailOf(id); } catch (e) { det = null; } if (!el.isConnected) return; }
    if (det?.s) {
      const mons = (await import('./battle_mon.js')).versusHtml(id).match(/<img[^>]*>/g) || [];
      rows.push(`<div class="y17-sides">${[0, 1].map((k) => `<div class="y17-s y17-s${k}"><div class="y17-h">${mons[k] || ''}<span><small>${k ? '敵' : '味方'}　${esc(det.s[k].n)}</small><b>${esc(det.s[k].c.replace(/（.*$/, '').replace(/^およそ\s*/, ''))}</b></span></div><p>${names(side(k), R.BATTLE_YEAR?.[id], innerHeight < 500 ? 2 : 4) || ''}</p></div>`).join('')}</div>`);
    } else for (const [k, label] of [[0, '味方の武将'], [1, '敵の武将']]) {
      const h = side(k); if (!h.length) continue;
      const v = names(h, R.BATTLE_YEAR?.[id]); if (v) rows.push(`<div class="pi-row"><span class="pi-k">${esc(say(label))}</span><span>${v}</span></div>`);
    }
    el.innerHTML = rows.join('');
    el.hidden = !rows.length;
    return { steps };
  } catch (e) { el.hidden = true; }
}
