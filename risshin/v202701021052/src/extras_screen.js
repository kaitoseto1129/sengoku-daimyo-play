// 設定の入口：画面と音・日々のお題・武将の記録・武具の図鑑・実績・遊び方・クレジット・規約とプライバシー・問い合わせ
// ホームの「設定」から入る（kaito 11/3 AC で「記録」から名を変えた）。字は短く、押す所は 44px 以上
import { showScreen, topBack, contactMail } from './screens.js';
import { ITEMS } from './state.js';
import { sfx } from './audio.js';
import { dailyView, STREAK, myRefCode, refUsed, useRefCode, refCheck, refPaid } from './daily.js';
import { giftLine } from './manpai.js';
import { gcShow, hasGameCenter } from './native_bridge.js';
import { sendInquiry, canSendInquiry } from './count.js';
import { mailClick } from './feedback.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CSS = `<style>
  .ex { max-width: 760px; margin: 0 auto; color: var(--washi); font: 500 max(15px, calc(16px * var(--text-scale, 1))) var(--ui); line-height: 1.7; }
  .ex h2 { font: 800 max(20px, calc(24px * var(--text-scale, 1))) var(--display); letter-spacing: .14em; margin: 8px 0 12px; }
  .ex-g { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
  .ex-b { min-height: 64px; padding: 8px 10px; background: rgba(var(--iro-sumi-c,20,18,15),.82); border: 1px solid rgba(var(--iro-washi-c,236,228,210),.28); color: var(--washi); font: 700 max(15px, calc(16px * var(--text-scale, 1))) var(--ui); letter-spacing: .08em; cursor: pointer; }
  .ex-b:hover, .ex-b:focus-visible { border-color: var(--iro-kin-2,#e6c77a); outline: none; }
  .ex-q { display: flex; align-items: center; gap: 10px; min-height: 52px; padding: 6px 12px; margin-bottom: 8px; background: rgba(var(--iro-sumi-c,20,18,15),.82); border: 1px solid rgba(var(--iro-washi-c,236,228,210),.28); }
  .ex-q.done { border-color: var(--iro-kin-2,#e6c77a); } .ex-q.done::before { content: '✓'; color: var(--iro-kin-2,#e6c77a); font-weight: 800; }
  .ex-q span { flex: 1; } .ex-q small { color: var(--kin); }
  .ex-fl { display: flex; gap: 4px; margin-bottom: 12px; } .ex-fl i { width: 22px; height: 28px; background: rgba(var(--iro-washi-c,236,228,210),.15); border: 1px solid rgba(var(--iro-washi-c,236,228,210),.35); } .ex-fl i.on { background: var(--c); border-color: var(--iro-kin-2,#e6c77a); } .ex-fl i.nx { background: var(--c); opacity: .4; border: 1px dashed var(--iro-kin-2,#e6c77a); }
  .ex-it { padding: 8px 10px; background: rgba(var(--iro-sumi-c,20,18,15),.82); border: 1px solid rgba(var(--iro-washi-c,236,228,210),.28); min-height: 64px; } .ex-it.no { opacity: .35; } .ex-it b { display: block; } .ex-it small { color: var(--washi-dim); }
  .ex p { margin: 0 0 10px; } .ex ol { padding-left: 1.4em; margin: 0 0 12px; } .ex a { color: var(--iro-kin-2,#e6c77a); }
</style>`;
function view(title, body, back) {
  const s = showScreen(`${CSS}<div class="ex"><h2>${esc(title)}</h2>${body}</div>`);
  topBack(() => { sfx('ui'); back(); }, '戻る');
  return s;
}
export function extrasScreen(G, onLeave, o = {}) {
  const self = () => extrasScreen(G, onLeave, o);
  const btn = (k, t) => `<button type="button" class="ex-b" data-k="${k}">${t}</button>`;
  const s = view('設定', `<div class="ex-g">${o.settings ? btn('set', '画面と音') : ''}${btn('daily', '今日のお題')}${btn('busho', '武将の記録')}${btn('gear', '武具の図鑑')}${btn('ach', '実績')}${hasGameCenter() ? btn('gc', 'ランキング') : ''}${btn('how', '遊び方')}${btn('credit', 'クレジット')}${btn('terms', '規約・プライバシー')}${btn('mail', '問い合わせ')}</div>`, onLeave);
  const go = {
    set: () => o.settings(self),
    daily: () => dailyScreen(G, self),
    busho: () => import('./zukan.js').then((z) => z.zukanOpen('busho')),
    ach: () => import('./zukan.js').then((z) => z.zukanOpen('ach')),
    gear: () => gearScreen(G, self),
    gc: () => gcShow(),
    how: () => howScreen(self),
    credit: () => creditScreen(self),
    terms: () => termsScreen(self),
    mail: () => inquiryScreen(self),
  };
  for (const b of s.querySelectorAll('.ex-b')) b.onclick = () => { sfx('ui'); go[b.dataset.k](); };
}
export function dailyScreen(G, back) {
  const v = dailyView();
  // K318 の決め4：もらった飾りはその色で、次の飾りは影（縁だけその色）で並べる
  const flags = STREAK.map((r) => `<i class="${v.total >= r.d ? 'on' : v.next === r ? 'nx' : ''}" style="--c:${r.col}" title="${r.d}日"></i>`).join('');
  view('今日のお題', `<p>開いた日：${v.total}日${v.next ? `（あと${v.next.d - v.total}日で褒美）` : ''}</p><div class="ex-fl" role="img" aria-label="褒美の飾り ${STREAK.map((r) => `${r.d}日`).join('・')}">${flags}</div>
    ${v.items.map((q) => `<div class="ex-q${q.done ? ' done' : ''}"><span>${esc(q.name)} ${q.prog ? `<small>${q.prog}</small>` : ''}</span><small>${q.kan}貫</small></div>`).join('')}
    <h3 style="margin:16px 0 6px">友を誘う</h3>
    <p>自分の紋の番号：<b>${myRefCode()}</b>　<button type="button" class="ex-b" id="ref-send" style="min-height:44px">番号を送る</button></p>
    ${refPaid() ? '<p>友が自分の番号を入れた。前立の日輪をもらった</p>' : ''}
    ${refUsed() ? '<p>友の番号を入れた。前立の日輪をもらった</p>' : `<p class="ex-ref"><input id="ref-in" inputmode="numeric" maxlength="6" aria-label="友の紋の番号" placeholder="友の番号（六桁）" style="min-height:44px;width:10em;font-size:16px"> <button type="button" class="ex-b" id="ref-go" style="min-height:44px">友の番号を入れて日輪をもらう</button></p><p id="ref-msg" role="status"></p>`}`, back);
  refCheck().then((got) => {   // K318 紹介した側（12/04 kaito2 毎時二）
    const at = document.getElementById('ref-send'); if (!got || !at) return;
    if (got !== 'full') return dailyScreen(G, back);
    at.closest('p').insertAdjacentHTML('afterend', `<p role="status">${giftLine()}</p>`);
  });
  const send = document.getElementById('ref-send');
  if (send) send.onclick = async () => {
    const text = `戦国立身で一緒に出世しよう。紋の番号 ${myRefCode()}`;
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); send.textContent = '写した'; } } catch (e) { /* 送るのをやめた */ }
  };
  const go = document.getElementById('ref-go');
  if (go) go.onclick = () => {
    const r = useRefCode(document.getElementById('ref-in').value);
    if (r === 'ok') { sfx('ui'); dailyScreen(G, back); return; }
    document.getElementById('ref-msg').textContent = { bad: '番号が違う。六桁を確かめて', self: '自分の番号は入れられない', used: 'この端末では入れ済み', full: giftLine() }[r] || '';
  };
}
const SLOT = { weapon: '得物', hat: '頭', body: '胴', arm: '腕', thigh: '腿', shin: '脛', gun: '鉄砲', horse: '馬' };
export function gearScreen(G, back) {
  const own = new Set(G.owned || []);
  const ids = Object.keys(ITEMS);
  const got = ids.filter((id) => own.has(id)).length;
  const cells = ids.map((id) => { const it = ITEMS[id], has = own.has(id); return `<div class="ex-it${has ? '' : ' no'}"><b>${has ? esc(it.name) : '？'}</b><small>${esc(SLOT[it.slot] || '')}</small></div>`; }).join('');
  view('武具の図鑑', `<p>${got} / ${ids.length}</p><div class="ex-g">${cells}</div>`, back);
}
// 遊び方：絵で短く（一枚の絵に一言）
const HOW = [
  ['<path d="M8 50h48" stroke="currentColor" stroke-width="3"/><path d="M14 50V22l14-8 14 8v28" fill="none" stroke="currentColor" stroke-width="3"/><path d="M40 12v38" stroke="var(--iro-kin-2,#e6c77a)" stroke-width="3"/><path d="M41 13h14l-4 5 4 5H41z" fill="var(--iro-kin-2,#e6c77a)"/>', '出陣で戦を選ぶ'],
  ['<circle cx="18" cy="38" r="12" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="18" cy="38" r="5" fill="currentColor"/><circle cx="46" cy="38" r="12" fill="none" stroke="currentColor" stroke-width="3"/><path d="M38 38h16M46 30v16" stroke="currentColor" stroke-width="2.5"/>', '左で歩く・右で見る'],
  ['<path d="M32 8c-8 0-14 6-14 14 0 10 14 26 14 26s14-16 14-26c0-8-6-14-14-14z" fill="var(--iro-kin-2,#e6c77a)"/><circle cx="32" cy="22" r="5" fill="var(--iro-sumi,#14120f)"/><path d="M14 56h36" stroke="currentColor" stroke-width="3" stroke-dasharray="4 4"/>', 'ピンへ向かう'],
  ['<path d="M20 10v46" stroke="currentColor" stroke-width="3"/><rect x="21" y="12" width="24" height="18" fill="var(--iro-sumi,#14120f)" stroke="var(--iro-shu,#c8402c)" stroke-width="4"/><path d="M48 50 30 32" stroke="currentColor" stroke-width="4"/><path d="M28 30l-4-6 7 3z" fill="currentColor"/>', '赤い縁の旗が敵'],
  ['<rect x="12" y="40" width="10" height="14" fill="currentColor" opacity=".5"/><rect x="27" y="30" width="10" height="24" fill="currentColor" opacity=".75"/><rect x="42" y="16" width="10" height="38" fill="var(--iro-kin-2,#e6c77a)"/><path d="M47 6v8M43 10l4-4 4 4" fill="none" stroke="var(--iro-kin-2,#e6c77a)" stroke-width="2.5"/>', '手柄で位が上がる'],
  ['<path d="M18 54 46 12" stroke="currentColor" stroke-width="4"/><path d="M44 8l6-2-2 7z" fill="currentColor"/><circle cx="20" cy="22" r="10" fill="none" stroke="var(--iro-kin-2,#e6c77a)" stroke-width="3"/><path d="M20 16v12M16 20h8" stroke="var(--iro-kin-2,#e6c77a)" stroke-width="2"/>', '武具を買って次へ'],
];
export function howScreen(back) {
  const css = `<style>.ex-how { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; } .ex-how div { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 10px 6px; background: rgba(var(--iro-sumi-c,20,18,15),.82); border: 1px solid rgba(var(--iro-washi-c,236,228,210),.28); } .ex-how svg { width: 64px; height: 64px; color: var(--washi); } .ex-how b { font-size: max(15px, calc(15px * var(--text-scale, 1))); text-align: center; }</style>`;
  view('遊び方', `${css}<div class="ex-how">${HOW.map(([g, t], i) => `<div><svg viewBox="0 0 64 64" aria-hidden="true">${g}</svg><b>${i + 1}．${t}</b></div>`).join('')}</div>`, back);
}
export function creditScreen(back) {
  view('クレジット', `<p>作：kaito</p><p>標高：国土地理院 地理院タイル</p><p>3Dの頭：Lee Perry-Smith（CC BY 3.0）</p><p>胴丸のスキャン：Giravolt（CC BY 4.0）</p><p>人の動き：three.js の見本（Mixamo）</p><p>そのほかの写真・素材の出所も、作り手の控えにまとめてあります。</p>`, back);
}
export function termsScreen(back) {
  view('規約・プライバシー', `<p><b>プライバシー</b><br>名前・メール・位置など、あなたを特定する情報は集めません。進みの記録は、この端末（と、使う設定なら iCloud）にだけ置きます。不具合を直すため、名前の無い遊びの記録（どの戦を遊んだか・重さ・誤り）を Google アナリティクスと GoatCounter（数えるだけの集計）へ送ります。設定の「遊びの記録を送る」を切ると送りません。くわしくは https://kaitoseto1129.github.io/sengoku-daimyo-play/risshin-support/privacy.html</p><p><b>広告</b><br>アプリでは、戦に勝った後にだけ広告が出ます（戦の中・負けた後・題の画面には出ません）。広告の会社は、端末の広告用の番号を使う事があります。使わせるかは、初めに出る問いと端末の設定で選べます。前に『広告を消す』を買った人には出ません。</p><p><b>買い物</b><br>支払いは${window.__androidApp ? ' Google Play ' : ' App Store '}で行い、カードの番号などはこのゲームに届きません。買った品は、端末を替えても「購入を復元する」で戻せます。定期購読は売っていません。前に買った『広告を消す』の自動の更新は、端末の設定の「サブスクリプション」で止められます。利用の約束は Apple の標準の利用規約（https://www.apple.com/legal/internet-services/itunes/dev/stdeula/）に従います。</p><p><b>利用</b><br>個人で楽しむために使えます。史実をもとにした物語で、描き方には創作が混じります。</p><p><b>問い合わせ</b><br><a href="${esc(contactMail())}">メールを書く</a></p>`, back);
}

// K478：問い合わせの札。書いて「送る」を押せば作り手へ届く（メールの画面は要らない）。返事がほしい人だけメールの釦を使う
export function inquiryScreen(back) {
  const can = canSendInquiry();
  view('問い合わせ', `<p>不具合・ひとこと（240字まで）。名前や連絡先は書かないでください</p>
    <textarea id="iq-t" maxlength="240" rows="3" aria-label="不具合・ひとこと" style="width:100%;box-sizing:border-box;font:inherit;font-size:16px;resize:vertical"></textarea>
    <p class="note" id="iq-left" aria-live="off" style="margin:4px 0 8px;font-size:15px">あと240字</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      ${can ? '<button type="button" class="ex-b" id="iq-send" style="min-height:48px;flex:1">作り手へ送る</button>' : ''}
      <a class="ex-b" id="iq-mail" href="${contactMail().replace(/"/g, '&quot;')}" style="min-height:48px;flex:1;display:flex;align-items:center;justify-content:center;text-decoration:none">${can ? '返事がほしい：メールで送る' : 'メールで送る'}</a>
    </div>
    <p id="iq-st" role="status" aria-live="polite" style="margin:10px 0 0">${can ? '' : '遊びの記録を送らない設定のため、ここからは送れません。メールで送ってください'}</p>`, back);
  const t = document.getElementById('iq-t'), left = document.getElementById('iq-left'), st = document.getElementById('iq-st');
  t.addEventListener('input', () => { left.textContent = `あと${Math.max(0, 240 - t.value.length)}字`; });
  const send = document.getElementById('iq-send');
  if (send) send.onclick = () => {
    sfx('ui');
    if (!t.value.trim()) { st.textContent = '書いてから送ってください'; return; }
    if (sendInquiry(t.value)) { send.disabled = true; send.textContent = '送りました'; t.value = ''; left.textContent = 'あと240字'; st.textContent = 'ありがとうございます。作り手へ届きました（返事は出せません）'; }
    else st.textContent = '送れませんでした。メールで送ってください';
  };
  document.getElementById('iq-mail').addEventListener('click', (e) => mailClick(e, contactMail(), (m) => { st.textContent = m; }));
}
