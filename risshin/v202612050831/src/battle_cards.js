// K639 ⑥（kaito 11/22「一般の戦も諸大名戦と同じ形に」）：一般の戦の下中央に、名のある味方の隊の札（名と今の人数の棒）を小さく並べる。
//   諸大名戦（online/match_hud.js）の出陣武将の札と同じ形。字は隊の名と人数だけ。0.5 秒に一度だけ DOM を書き換える（描く回数は増やさない）。
//   隊＝rt.army.groups の味方（team 0）で名のある物。人数＝生きている兵／初めの兵（g.initial）。多い順に四つまで。
import { isEn, tr } from './i18n.js';
let root = null, rtOf = null;
const CSS = `
.bcards{position:fixed;left:50%;bottom:6px;transform:translateX(-50%);display:flex;gap:4px;pointer-events:none;z-index:9;font:600 12px/1.2 "Noto Serif JP","Hiragino Mincho ProN",serif;color:#f4ecd8;text-shadow:0 0 3px #000,0 0 6px #000}
.bcards .bc{width:80px;padding:3px 5px 4px;border-radius:6px;background:rgba(14,18,24,.72);border:1.5px solid #fff4}
.bcards .bc b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px;font-weight:600}
/* 12/05 クラウドか（renraku 12/05 04:12 鴫野の持ち主②）：「上杉の後備え 北一」「〃 南一」…の四枚が皆「上杉の後備…」で切れて見分けが付かなかった。名の後ろ（空白の後）は切らずに必ず見せ、前だけを「…」で縮める（下の名付けは nameParts） */
/* 12/05 10:40 UTC クラウド sune 持ち主（写真の目・232秒）：前の名（s）が flex:1 で余りの幅を取り、「供　　　二の手」と前と後ろが札の両端へ離れて一つの名に見えなかった→前は縮むだけ（0 1 auto）にし、後ろを前のすぐ右に付ける（長い名の「…」切りは同じ） */
.bcards .bc b.sp{display:flex;gap:3px}.bcards .bc b.sp s{min-width:0;flex:0 1 auto;overflow:hidden;text-overflow:ellipsis;text-decoration:none}.bcards .bc b.sp span{flex:0 0 auto}
.bcards .bc u{display:block;height:6px;margin-top:3px;background:#0008;border:1px solid #fff3;border-radius:3px;overflow:hidden;text-decoration:none}
.bcards .bc i{display:block;height:100%;background:#6fb3ff}
.bcards .bc.low{border-color:#f2a03a}.bcards .bc.low i{background:#f2a03a}
.bcards .bc.out{opacity:.4}
.bcards .bc em{display:block;font-style:normal;font-size:12px;opacity:.9}
html[lang="en"] .bcards .bc{width:124px}
/* 12/05 F42 K516：英語は札が広く（124px×4）、中央そろえだと iPhone 横（844）で左の本人の命の札（右端およそ 225px）に重なった。左を命の札の右に寄せる（広い画面では今まで通り中央） */
html[lang="en"] .bcards{left:max(232px,calc(50% - 254px));transform:none}
html[lang="en"] .bcards .bc b{white-space:normal;overflow-wrap:anywhere;line-height:1.2;max-height:calc(3 * 1.2em)}
@media (max-width:760px){.bcards{display:none}}
/* 12/05 クラウド 木津川口の持ち主（⑥写真の目・150秒 874×402）：横持ちでは長押しの作業釦（大筒を撃つ等）が下端 8px へ下り、下中央の隊の札の上に重なった→札が出ている間は、作業釦を札の上（下から 64px）へ上げる（戸口の作業・作業中の帯は今まで通り） */
@media (min-width:761px) and (max-height:500px){html body:has(.bcards > .bc) #hud #prompt.work-action:not([hidden]):not(.door-work){bottom:calc(64px + env(safe-area-inset-bottom, 0px)) !important}}
`;
// 札の名を前と後ろに分ける。日本語で空白のある名（「上杉の後備え 北一」）は、後ろ（北一）を残し、前の家の名（「上杉の」）は札では省く（幅80px に五字ほど）
//   ?bcname=0 で前（一行の「…」切り）
function nameParts(name) {
  const clean = String(name).replace(/[<>&]/g, '');
  if (isEn() || (typeof location !== 'undefined' && /[?&]bcname=0/.test(location.search))) return null;
  const i = clean.lastIndexOf(' ');
  if (i <= 0 || i >= clean.length - 1) return null;
  let head = clean.slice(0, i).trim(); const tail = clean.slice(i + 1).trim();
  if (!head || !tail || tail.length > 4) return null;
  const m = head.match(/^[^の]{1,4}の(.{2,})$/);
  if (m) head = m[1];
  return { head, tail };
}
export function updateTeamCards(rt) {
  if (typeof document === 'undefined') return;
  // 11/27 cloud-05（K516 英語の関所 --fit：武田編・上杉編の全戦で、英語の長い隊の名（Takeda Katsuyori’s bodyguards 3 など）が幅80px の一行で「…」に切れた）：英語の時だけ札を124px にし、名を三行まで折り返す（字は12pxのまま・四枚で画面の六割未満）
  // 12/05 クラウド sune 持ち主（⑥写真の目）：戦わず持ち場に立つだけの見送りの兵（g.noCard）は札に出さない（強右衛門の脱出で、川や雁峰山の頂でも『長篠城の城兵 50』の札が本人の組のように出ていた）
  const gs = (rt?.army?.groups || []).filter((g) => g.team === 0 && g.name && !g.noCard && g.name !== 'player' && !g.isPlayerSquad && (g.initial || 0) >= 4);
  if (!gs.length) return clearTeamCards();
  if (!document.getElementById('bcards-css')) { const st = document.createElement('style'); st.id = 'bcards-css'; st.textContent = CSS; document.head.appendChild(st); }
  if (!root || !root.isConnected || rtOf !== rt) { clearTeamCards(); root = document.createElement('div'); root.className = 'bcards'; root.setAttribute('aria-hidden', 'true'); document.body.appendChild(root); rtOf = rt; }
  // 12/05 クラウド 山崎の持ち主（⑥写真：大返しの夜、札四枚が全部「羽柴の後備…」で切れて見分けが付かなかった）：
  //   名のある将の率いる隊を先に並べる（同じ大きさの名無しの塊より前）。名の見分けは同じ日の nameParts（鴫野の持ち主）に任せる
  // 12/05 クラウド k13_domyoji の持ち主（写真 20・90・200秒 874×402）：札の四つが皆、遠く後ろで待つ布陣の表の厚みの塊（『松倉重政の寄せ手の後備え 一〜三』44人）で、
  //   本人と並んで戦う『水野勝成の先手』『本多忠政の隊』が出なかった。布陣の表の厚み（g._fujinRow）と名の無い束（遠くの備・行軍の列）は後へ回す（消さない。それしか無い戦は今まで通り）
  const pad = (g) => (g._fujinRow || g.name === '遠くの備' || g.name === '行軍の列' ? 1 : 0);
  const led = (g) => (g.units.some((u) => u.name && u.type === 'busho') ? 1 : 0);
  // 12/05 クラウド k06 持ち主（K749 写真 十秒）：real_focus.js が遠くで眠らせた名無し（g._rfBank・討たれていない）も札の数に足す（福島正則の隊が 34→7 と出ていた）
  const rows = gs.map((g) => ({ g, n: g.units.filter((u) => u.alive).length + (g._rfBank?.n || 0), l: led(g) })).sort((a, b) => pad(a.g) - pad(b.g) || (b.l - a.l) || (b.g.initial || 0) - (a.g.initial || 0)).slice(0, 4);
  const key = rows.map((r) => r.g.name + r.n).join('|');
  if (root.dataset.k === key) return; root.dataset.k = key;
  root.innerHTML = rows.map((r) => { const f = Math.max(0, Math.min(1, r.n / Math.max(1, r.g.initial))); return `<div class="bc${f <= 0.3 ? ' low' : ''}${r.n <= 0 ? ' out' : ''}">${(() => { const np = nameParts(r.g.name); return np ? `<b class="sp"><s>${np.head}</s><span>${np.tail}</span></b>` : `<b>${(isEn() ? tr(r.g.name) : r.g.name).replace(/[<>&]/g, '')}</b>`; })()}<u><i style="width:${Math.round(f * 100)}%"></i></u><em>${r.n}</em></div>`; }).join('');
}
export function clearTeamCards() { if (root) { try { root.remove(); } catch (e) { /* 無ければよい */ } } root = null; rtOf = null; }
