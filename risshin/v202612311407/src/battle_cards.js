// K639 ⑥（kaito 11/22「一般の戦も諸大名戦と同じ形に」）：一般の戦の下中央に、名のある味方の隊の札（名と今の人数の棒）を小さく並べる。
//   諸大名戦（online/match_hud.js）の出陣武将の札と同じ形。字は隊の名と人数だけ。0.5 秒に一度だけ DOM を書き換える（描く回数は増やさない）。
//   隊＝rt.army.groups の味方（team 0）で名のある物。人数＝生きている兵／初めの兵（g.initial）。多い順に四つまで。
import { isEn, tr } from './i18n.js';
let root = null, rtOf = null;
const CSS = `
.bcards{position:fixed;left:50%;bottom:6px;transform:translateX(-50%);display:flex;gap:4px;pointer-events:none;z-index:9;font:600 12px/1.2 var(--iro-ji,) "Noto Serif JP","Hiragino Mincho ProN",serif;color:var(--iro-washi,#f4ecd8);text-shadow:0 0 3px #000,0 0 6px #000}
.bcards .bc{width:80px;padding:3px 5px 4px;border-radius:6px;background:rgba(var(--iro-sumi-c,14,18,24),.72);border:1.5px solid rgba(var(--iro-washi-0-c,255,255,255),0.267)}
.bcards .bc b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px;font-weight:600}
/* 12/05 クラウドか（renraku 12/05 04:12 鴫野の持ち主②）：「上杉の後備え 北一」「〃 南一」…の四枚が皆「上杉の後備…」で切れて見分けが付かなかった。名の後ろ（空白の後）は切らずに必ず見せ、前だけを「…」で縮める（下の名付けは nameParts） */
/* 12/05 10:40 UTC クラウド sune 持ち主（写真の目・232秒）：前の名（s）が flex:1 で余りの幅を取り、「供　　　二の手」と前と後ろが札の両端へ離れて一つの名に見えなかった→前は縮むだけ（0 1 auto）にし、後ろを前のすぐ右に付ける（長い名の「…」切りは同じ） */
.bcards .bc b.sp{display:flex;gap:3px}.bcards .bc b.sp s{min-width:0;flex:0 1 auto;overflow:hidden;text-overflow:ellipsis;text-decoration:none}.bcards .bc b.sp span{flex:0 0 auto}.bcards .bc b.sp.j{gap:0}
.bcards .bc u{display:block;height:6px;margin-top:3px;background:#0008;border:1px solid rgba(var(--iro-washi-0-c,255,255,255),0.2);border-radius:3px;overflow:hidden;text-decoration:none}
.bcards .bc i{display:block;height:100%;background:var(--iro-ai-2,#6fb3ff)}
.bcards .bc.low{border-color:var(--iro-kin,#f2a03a)}.bcards .bc.low i{background:var(--iro-kin,#f2a03a)}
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
/* 12/05 17:59 UTC クラウド八尾の持ち主（描く足跡の写真 204秒）：「の」で分けた名は間の 3px が空白に見え「井伊 の旗本」になった → 分けた所が「の」の時は間を空けない（b.sp.j） */
function nameParts(name) {
  const clean = String(name).replace(/[<>&]/g, '');
  if (isEn() || (typeof location !== 'undefined' && /[?&]bcname=0/.test(location.search))) return null;
  const i = clean.lastIndexOf(' ');
  // 12/05 16:05 UTC クラウド 鳥取の持ち主（写真 151秒 874×402）：空白の無い長い名「羽柴秀吉の旗本」が「羽柴秀吉の…」で切れ、何の隊か分からなかった
  //   →七字以上で最後の「の」から後ろが四字までなら、後ろ（「の旗本」）を残して前だけを「…」で縮める
  // 12/05 16:55 UTC クラウド八尾の持ち主（gate4 写真 424秒）：それでも「井伊…の旗本」「藤堂…の旗本」と前が切れた。前がちょうど四字の人の名（姓二字＋名二字）なら姓だけを見せる（「井伊の旗本」）。それ以外の長さは今まで通り「…」で縮める
  if (i <= 0) { const j = clean.lastIndexOf('の'); if (clean.length >= 7 && j > 0 && clean.length - j <= 4) return { head: j === 4 && !/[のノ]/.test(clean.slice(0, 4)) ? clean.slice(0, 2) : clean.slice(0, j), tail: clean.slice(j), join: 1 }; return null; }
  if (i >= clean.length - 1) return null;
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
  if (!root || !root.isConnected || rtOf !== rt) { clearTeamCards(); root = document.createElement('div'); root.className = 'bcards'; root.setAttribute('aria-hidden', 'true'); document.body.appendChild(root); rtOf = rt; root._cards = Array.from({ length: 4 }, () => { const c = document.createElement('div'); c.innerHTML = '<b></b><u><i></i></u><em></em>'; c._name = c.firstElementChild; c._bar = c.children[1].firstElementChild; c._count = c.children[2]; return c; }); for (const ms of [300, 1200, 3000]) setTimeout(fitCards, ms); }
  // 12/05 クラウド 山崎の持ち主（⑥写真：大返しの夜、札四枚が全部「羽柴の後備…」で切れて見分けが付かなかった）：
  //   名のある将の率いる隊を先に並べる（同じ大きさの名無しの塊より前）。名の見分けは同じ日の nameParts（鴫野の持ち主）に任せる
  // 12/05 クラウド k13_domyoji の持ち主（写真 20・90・200秒 874×402）：札の四つが皆、遠く後ろで待つ布陣の表の厚みの塊（『松倉重政の寄せ手の後備え 一〜三』44人）で、
  //   本人と並んで戦う『水野勝成の先手』『本多忠政の隊』が出なかった。布陣の表の厚み（g._fujinRow）と名の無い束（遠くの備・行軍の列）は後へ回す（消さない。それしか無い戦は今まで通り）
  const pad = (g) => (g._fujinRow || g.name === '遠くの備' || g.name === '行軍の列' ? 1 : 0);
  const led = (g) => (g.units.some((u) => u.name && u.type === 'busho') ? 1 : 0);
  // 12/05 クラウド k06 持ち主（K749 写真 十秒）：real_focus.js が遠くで眠らせた名無し（g._rfBank・討たれていない）も札の数に足す（福島正則の隊が 34→7 と出ていた）
  // 12/05 クラウド 設楽原の持ち主（⑥写真 120秒）：同じ名の組（大宮前の『野々村の鉄砲組』五組など）が札四枚のうち二枚を取り、見分けが付かなかった。
  //   同じ名の組は一枚にまとめ、人数と元の数を足す（?bcmerge=0 で前）
  const merge = !(typeof location !== 'undefined' && /[?&]bcmerge=0\b/.test(location.search));
  const byName = new Map(), rows0 = [];
  for (const g of gs) {
    const n = g.units.filter((u) => u.alive).length + (g._rfBank?.n || 0), ini = g.initial || 0;
    const r = merge && byName.get(g.name);
    if (r) { r.n += n; r.ini += ini; r.l = Math.max(r.l, led(g)); continue; }
    const nr = { g, n, ini, l: led(g) }; rows0.push(nr); if (merge) byName.set(g.name, nr);
  }
  const rows = rows0.sort((a, b) => pad(a.g) - pad(b.g) || (b.l - a.l) || b.ini - a.ini).slice(0, 4);
  // 12/05 20:20 UTC クラウド 戸次川の持ち主（写真 153秒 874×402）：「長宗我部信親の旗本」「長宗我部元親の旗本」が二枚とも「長宗…の旗本」で切れ見分けが付かなかった→戦が g.cardName（短い名・日本語の時だけ）を持てば札はそれを出す
  //   21:20 同じ持ち主（写真 235秒）：短い名は nameParts が分けない（七字未満）ので、分けない時の札にも短い名を出す（前は元の長い名に戻り「長宗我部信…」と切れていた）
  // 人数が減るたび四枚を作り直さず、最初に用意した札を使う。
  // 名と並びの変化も同じ枠へ反映し、人数だけの変化では子の要素を作らない。
  for (let i = 0; i < 4; i++) {
    const c = root._cards[i], r = rows[i];
    if (!r) { if (c.parentNode === root) root.removeChild(c); continue; }
    if (c.parentNode !== root) root.appendChild(c);
    const nm0 = r.g.cardName && !isEn() ? r.g.cardName : r.g.name, np = nameParts(nm0);
    const label = np ? `<s>${np.head}</s><span>${np.tail}</span>` : (isEn() ? tr(r.g.name) : nm0).replace(/[<>&]/g, '');
    const nameClass = np ? `sp${np.join ? ' j' : ''}` : '';
    if (c._label !== label) { c._label = label; c._name.innerHTML = label; }
    if (c._name.className !== nameClass) c._name.className = nameClass;
    const f = Math.max(0, Math.min(1, r.n / Math.max(1, r.ini)));
    const tone = `bc${f <= 0.3 ? ' low' : ''}${r.n <= 0 ? ' out' : ''}`, width = Math.round(f * 100) + '%';
    if (c.className !== tone) c.className = tone;
    if (c._width !== width) { c._width = width; c._bar.style.width = width; }
    if (c._n !== r.n) { c._n = r.n; c._count.textContent = String(r.n); }
  }
  fitCards();
}
// 12/05 15:50 UTC クラウド 鳥取の持ち主（look_phone 874×402：下中央の札四枚（247〜627）が右下の三つ目の釦（566〜622）に 56×19 重なった）：
//   狭い横持ちでは、札を左の命の札と右下の釦の間に収める。入らなければ後ろの札（人数の少ない方）から隠す。測るのは札を書き換える 0.5 秒に一度（要素は八つほど・軽い）
function fitCards() {
  if (!root || typeof innerWidth === 'undefined') return;
  const cs = [...root.children]; cs.forEach((c) => { c.style.display = ''; }); root.style.left = ''; root.style.transform = '';
  if (innerWidth > 1100) return;
  const br = root.getBoundingClientRect(); if (br.width < 2) return;
  let lim = innerWidth - 8;
  for (const b of document.querySelectorAll('#tc .tb')) { const r = b.getBoundingClientRect(); if (r.width < 2 || r.bottom < br.top || r.top > br.bottom) continue; lim = Math.min(lim, r.left - 8); }
  let minL = 8; const v = document.getElementById('jk-vit'); if (v) { const r = v.getBoundingClientRect(); if (r.width > 2 && r.bottom > br.top && r.top < br.bottom) minL = r.right + 8; }
  if (br.right <= lim && br.left >= minL) return;
  let w = br.width, n = cs.length;
  while (w > lim - minL && n > 1) { n--; w -= cs[n].getBoundingClientRect().width + 4; cs[n].style.display = 'none'; }
  const L = Math.max(minL, Math.min(br.left, lim - w));
  root.style.left = Math.round(L) + 'px'; root.style.transform = 'none';
}
export function clearTeamCards() { if (root) { try { root.remove(); } catch (e) { /* 無ければよい */ } } root = null; rtOf = null; }
