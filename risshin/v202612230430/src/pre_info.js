// K729（要件書 6-3 ステージ詳細・出陣確認）：戦の前の一枚に、勝ち負けの条件・任務の段・味方と敵の武将を足す（12/05 iMac 群れの係）。
//   字は今ある表から引くだけ（任務の段＝stages.js の STAGES・武将＝bushou_roster.js の BATTLE_BUSHOU）。新しい字は「勝ち」「負け」などの見出しだけ。
//   表は戦の前の一枚を開いた後に読む（本陣の読み込みを重くしない）。英語の時は、その戦の訳の表（i18n_<id>.js）も読み、訳せない欄は出さない（日本語を混ぜない）。
import { isEn, addEn, tr } from './i18n.js';

addEn([['勝ち', 'Win'], ['負け', 'Lose'], ['任務', 'Missions'], ['味方の武将', 'Allied generals'], ['敵の武将', 'Enemy generals'],
  ['命が尽きる', 'You fall in battle']]);
addEn([[/^ほか(\d+)人$/, (m) => `and ${m[1]} more`]]);

const K1290 = !/[?&]k1290=0(&|$)/.test(globalThis.location?.search || '');
const JA = /[぀-ヿ㐀-鿿]/;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// 英語の時：訳して日本語が残れば null（その欄を出さない）
const say = (s) => { if (!isEn()) return s; const o = tr(s); return JA.test(o) ? null : o; };

// その戦の年の名で出す（名簿は後の名で一人にまとめている。考証：木下→羽柴は天正元年〔1573〕、松平元康→家康は永禄六年・徳川は永禄九年末）
const nameIn = (n, y) => !y ? n : n === '羽柴秀吉' && y < 1573 ? '木下藤吉郎' : n === '徳川家康' && y < 1563 ? '松平元康' : n === '徳川家康' && y < 1567 ? '松平家康' : n;
const names = (list, y) => {
  const MAX = 5, shown = list.slice(0, MAX).map((n) => say(nameIn(n, y)));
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
    const steps = over || (S.STAGES[id] || []).map((e) => (Array.isArray(e) && typeof e[0] === 'string' ? e[0] : null)).filter(Boolean);
    const rows = [];
    // 勝ち＝最後の段を果たす（stages.js の決まり）。負け＝本人の命が尽きる（どの戦も同じ）
    const win = steps.length ? say(steps[steps.length - 1]) : null;
    // K1290（kaito 12/21「全部のミッションの数を出陣の前に示すべき。敵をどの程度倒すことで合戦に勝利するのか」）：任務の数を見出しに、勝ちの行に「任務を全部（N）果たす」。?k1290=0 で前
    if (win && K1290 && steps.length > 1 && !isEn()) rows.push(`<div class="pi-row"><span class="pi-k pi-win">${esc(say('勝ち'))}</span><span>任務を全部（${steps.length}）果たす。最後は「${esc(win)}」</span></div>`);
    else if (win) rows.push(`<div class="pi-row"><span class="pi-k pi-win">${esc(say('勝ち'))}</span><span>${esc(win)}</span></div>`);
    rows.push(`<div class="pi-row"><span class="pi-k pi-lose">${esc(say('負け'))}</span><span>${esc(say('命が尽きる'))}</span></div>`);
    const st = steps.map(say);
    if (steps.length > 1 && !st.some((x) => x == null)) rows.push(`<div class="pi-row pi-top"><span class="pi-k">${esc(say('任務'))}${K1290 ? ` <b class="pi-n">${st.length}</b>` : ''}</span><ol class="pi-steps">${st.map((t) => `<li>${esc(t)}</li>`).join('')}</ol></div>`);
    const all = R.BATTLE_BUSHOU[id] || [];
    const side = (k) => all.filter((n) => R.ROSTER[n]?.battles?.[id]?.[0] === k);
    for (const [k, label] of [[0, '味方の武将'], [1, '敵の武将']]) {
      const h = side(k); if (!h.length) continue;
      const v = names(h, R.BATTLE_YEAR?.[id]); if (v) rows.push(`<div class="pi-row"><span class="pi-k">${esc(say(label))}</span><span>${v}</span></div>`);
    }
    el.innerHTML = rows.join('');
    el.hidden = !rows.length;
  } catch (e) { el.hidden = true; }
}
