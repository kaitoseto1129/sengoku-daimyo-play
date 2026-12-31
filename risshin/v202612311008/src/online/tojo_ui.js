// 登城帳の札（K600・docs/kaito_toyo_1121.md 67〜72）。openTojo(root, { save, onSave, onDone(goToyo), note（初めに出す一行） })。
//   上に「今月の登城武将 〇〇 14回登城で獲得 現在 N/14」。短い演出（城門→登城→印が一つ押される・約1.5秒・押せばすぐ終わる・全画面の強制は無し）。
//   巻物に「今月 N回目の登城」・28の印・今日・次・その先の褒美。受け取ると onDone（index.js が「本日の無料登用 5回［登用へ］［あとで］」へ）。
//   押せる所は 44px・間 8px。字は 13px 以上。「動きを減らす」の時は演出を飛ばす。
import { DAYS, view, claim, choicesOf, rewardOf } from './tojo.js';
import { face, esc } from './house.js';
import * as House from './house.js';
import { boxClaim, giftLine } from '../manpai.js';   // 廿九⑭ 書けなければ渡さない（?manpai=0 で前）
import { isEn, addEn } from '../i18n.js';
import { K1856, kumiOf, monthIds, keepKabuto, kumiPic } from '../tojo_kabuto.js';   // 登城するたびに兜が出来ていく
if (isEn()) import('./i18n_toyo.js').then((m) => addEn(m.default)).catch(() => {});   // K516：登城帳・軍団の編成の英訳

const TJ1223 = !/[?&]toyo1223=0/.test(location.search);   // 12/23 登用と毎日の理由の詰まりの直し（0 で前のまま）
const MARK = { SSR: '◆◆', SR: '◆', R: '▲', N: '■' };
const CSS = `
.tj{position:fixed;inset:0;z-index:9002;display:flex;align-items:center;justify-content:center;background:rgba(var(--iro-sumi-0-c,11,8,6),0.933);color:var(--iro-washi,#f1e9d6);font:15px/1.45 var(--iro-ji,) "Noto Serif JP","Hiragino Mincho ProN",serif;
  padding:max(8px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));box-sizing:border-box}
.tj *{box-sizing:border-box}
.tj-box{width:min(820px,100%);max-height:100%;display:flex;flex-direction:column;gap:6px;background:var(--iro-sumi-2,#1c1813);border:1px solid var(--iro-kin-4,#8a7350);border-radius:6px;padding:8px 12px;overflow:auto}
.tj-head{display:flex;align-items:center;gap:10px;border-bottom:1px solid var(--iro-sumi-4,#3a2f22);padding-bottom:6px}
.tj-face{width:44px;height:44px;flex:none;border:1px solid var(--iro-kin-4,#8a7350);border-radius:4px;overflow:hidden;background:#0006;display:flex;align-items:center;justify-content:center}
.tj-face img{width:100%;height:100%;object-fit:cover}
.tj-head .t{flex:1;min-width:0}.tj-head small{font-size:13px;color:var(--iro-washi-2,#cdbf9f)}
.tj-head b{color:var(--iro-kin-2,#e8c77a);font-size:17px;font-weight:600}
.tj-meter{height:6px;background:#0008;border-radius:3px;overflow:hidden;margin-top:3px}.tj-meter i{display:block;height:100%;background:var(--iro-kin,#c9a24a)}
.tj-main{display:flex;gap:10px;min-height:0}
.tj-aw{position:relative;flex:0 0 34%;min-width:150px;display:block;max-height:190px;overflow:hidden;border-radius:4px}.tj-aw .tj-anim{height:100%;max-height:none;aspect-ratio:auto}
.tj-gimg{position:absolute;left:50%;bottom:6%;height:82%;border:1px solid var(--iro-kin-4,#8a7350);border-radius:3px;transform:translateX(-50%);object-fit:contain;filter:drop-shadow(0 3px 6px #000c);pointer-events:none}
@media (max-height:430px){.tj-aw{max-height:150px}}
.tj-anim{flex:0 0 34%;min-width:150px;aspect-ratio:4/3;max-height:190px;border:1px solid var(--iro-sumi-4,#3a2f22);border-radius:4px;background:var(--iro-sumi-3,#2a231b);display:block;width:100%}
.tj-scroll{flex:1;min-width:0;background:var(--iro-washi,#e9dcc0);color:var(--iro-sumi-2,#2a1d12);border-radius:3px;padding:6px 8px;box-shadow:inset 0 0 0 3px var(--iro-washi-3,#c9b48a)}
.tj-scroll h2{margin:0 0 4px;font-size:16px;font-weight:600;color:var(--iro-shu-5,#5a1f17)}
.tj-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:3px}
.tj-c{position:relative;aspect-ratio:1;max-height:30px;border:1px solid var(--iro-washi-4,#a8916a);border-radius:2px;display:flex;align-items:center;justify-content:center;font-size:12px;color:var(--iro-kin-4,#7a6548)}
.tj-c.big{border-color:var(--iro-shu-5,#5a1f17);border-width:2px;color:var(--iro-shu-5,#5a1f17);font-weight:600}
.tj-c.on{background:var(--iro-shu,#b3261e);color:var(--iro-washi-0,#fff2dc);border-color:var(--iro-shu-5,#7a1410)}
.tj-c.now{outline:2px solid var(--iro-kin,#e8a33a);outline-offset:1px}
.tj-c.stamp{animation:tjStamp .35s ease-out}
@keyframes tjStamp{0%{transform:scale(2.2);opacity:0}70%{transform:scale(.92);opacity:1}100%{transform:scale(1)}}
.tj-rows{display:flex;gap:8px;flex-wrap:wrap}
.tj-r{flex:1 1 0;min-width:140px;border:1px solid var(--iro-sumi-4,#3a2f22);border-radius:4px;padding:4px 8px;background:#0004}
.tj-r small{display:block;font-size:13px;color:var(--iro-washi-2,#cdbf9f)}.tj-r.today{border-color:var(--iro-kin-2,#e8c77a);background:var(--iro-shu-6,#3a1d14)}
.tj button{font:inherit;color:inherit;min-height:44px;min-width:110px;border-radius:4px;cursor:pointer;border:1px solid var(--iro-kin-2,#e8c77a);background:var(--iro-shu-5,#5a1f17);padding:4px 12px}
.tj button.sec{background:#0007;border-color:var(--iro-kin-4,#8a7350)}
.tj button:disabled{opacity:.45;cursor:default}
.tj-foot{display:flex;justify-content:center;gap:8px;flex-wrap:wrap}
.tj-pick{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;max-height:150px;overflow:auto}
.tj-pick button{min-width:120px;background:var(--iro-sumi-2,#2a1d12);display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 10px}
.tj-pf{width:56px;height:56px}
.tj-msg{color:var(--iro-kin-2,#f3d68a);text-align:center;min-height:1.4em}
@media (max-height:430px){.tj-anim{max-height:150px}.tj-c{max-height:24px;font-size:12px}.tj-scroll h2{font-size:15px;margin-bottom:2px}}
@media (prefers-reduced-motion:reduce){.tj-c.stamp{animation:none}}
`;
// K1404（kaito 12/23「ログイン画面も二枚目を参考に作って」＝毎日の陣触れの札）：黒漆の板・金の角の鉤・字間の広い金の題・金縁の暗い札・今日の札は朱に光る・朱の受け取る釦・受け取ると銭が舞う。?k1404=0 で前
const K1404 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1404') : /[?&]k1404=0/.test(location.search));
const CSS2 = `
.tj{background:radial-gradient(ellipse at 50% 40%,rgba(var(--iro-sumi-2-c,42,26,16),0.933),rgba(var(--iro-sumi-0-c,5,3,2),0.957) 70%)}
.tj-box{position:relative;background:radial-gradient(ellipse at 50% 0%,var(--iro-sumi-3,#3a2414) 0%,var(--iro-sumi,#1a110a) 55%,var(--iro-sumi-0,#0d0805) 100%);border:1px solid var(--iro-sumi-5,#6b5330);border-radius:3px;box-shadow:0 0 0 4px var(--iro-sumi-0,#0d0805),0 0 0 5px var(--iro-sumi-4,#4a3820),0 14px 40px #000c;padding:12px 18px 14px}
.tj-box::before,.tj-box::after{content:"";position:absolute;width:34px;height:34px;pointer-events:none}
.tj-box::before{left:8px;top:8px;border-left:3px solid var(--iro-kin,#c9a24a);border-top:3px solid var(--iro-kin,#c9a24a)}
.tj-box::after{right:8px;bottom:8px;border-right:3px solid var(--iro-kin,#c9a24a);border-bottom:3px solid var(--iro-kin,#c9a24a)}
.tj-head{border-bottom:1px solid var(--iro-sumi-4,#4a3820);justify-content:center}
.tj-head b{color:var(--iro-kin-2,#f3d68a);font-size:19px;letter-spacing:.12em;text-shadow:0 0 10px rgba(var(--iro-kin-c,232,163,58),0.4)}
.tj-face{border-color:var(--iro-kin,#c9a24a);box-shadow:0 0 8px rgba(var(--iro-kin-c,232,163,58),0.333)}
.tj-meter{background:#000a;border:1px solid var(--iro-sumi-4,#4a3820)}.tj-meter i{background:linear-gradient(90deg,var(--iro-kin-4,#8a5a1a),var(--iro-kin-2,#f3d68a))}
.tj-anim{border-color:var(--iro-sumi-5,#6b5330);box-shadow:inset 0 0 20px #000a}
.tj-scroll{background:transparent;color:var(--iro-washi,#f1e9d6);box-shadow:none;padding:2px 0}
.tj-scroll h2{text-align:center;color:var(--iro-kin-2,#f3d68a);letter-spacing:.3em;font-size:18px;text-shadow:0 0 10px rgba(var(--iro-kin-c,232,163,58),0.333)}
.tj-grid{gap:5px}
.tj-c{max-height:34px;background:linear-gradient(var(--iro-sumi-2,#2a1d12),var(--iro-sumi,#150e08));border:1px solid var(--iro-sumi-5,#6b5330);border-radius:3px;color:var(--iro-washi-2,#cdbf9f)}
.tj-c.big{border:1px solid var(--iro-kin-2,#e8c77a);color:var(--iro-kin-2,#f3d68a);background:linear-gradient(var(--iro-sumi-3,#3a2814),var(--iro-sumi,#1d130a));box-shadow:inset 0 0 6px rgba(var(--iro-kin-2-c,232,199,122),0.267)}
.tj-c.on{background:linear-gradient(var(--iro-sumi-3,#3a2414),var(--iro-sumi,#1a110a));color:var(--iro-kin-4,#8a7350);border-color:var(--iro-sumi-4,#4a3820)}
.tj-c.on::after{content:"";position:absolute;inset:18%;border:2px solid rgba(var(--iro-shu-c,179,38,30),0.69);border-radius:50%;transform:rotate(-12deg)}
.tj-c.now{outline:none;background:linear-gradient(var(--iro-shu,#b3261e),var(--iro-shu-5,#6a120c));color:var(--iro-washi-0,#fff2dc);border:2px solid var(--iro-kin-2,#f3d68a);box-shadow:0 0 12px rgba(var(--iro-kin-2-c,243,176,74),0.8),0 0 24px rgba(var(--iro-kin-c,232,163,58),0.4);z-index:1}
.tj-c.now::after{display:none}
.tj-r{background:linear-gradient(var(--iro-sumi-2,#22170e),var(--iro-sumi-0,#120b06));border-color:var(--iro-sumi-4,#4a3820)}
.tj-r.today{border-color:var(--iro-kin-2,#f3d68a);background:linear-gradient(var(--iro-shu-5,#6a1a12),var(--iro-shu-6,#3a0e09));box-shadow:0 0 10px rgba(var(--iro-kin-c,232,163,58),0.333)}
.tj-msg{color:var(--iro-kin-2,#f3d68a);font-weight:600;letter-spacing:.06em}
.tj-foot button{min-width:220px;min-height:48px;background:linear-gradient(var(--iro-shu,#c8392b),var(--iro-shu-5,#7a1410));border:1px solid var(--iro-kin-2,#f3d68a);letter-spacing:.4em;font-size:18px;font-weight:600;box-shadow:0 2px 10px #000a,inset 0 1px 0 rgba(var(--iro-washi-0-c,255,255,255),0.2)}
.tj-foot button.sec{background:#0007;letter-spacing:.1em;font-size:16px}
.tj-coin{position:absolute;width:34px;height:34px;border-radius:50%;pointer-events:none;background:radial-gradient(circle at 40% 35%,var(--iro-kin-1,#ffe9a8),var(--iro-kin,#d9a73a) 45%,var(--iro-kin-4,#8a5a12) 100%);box-shadow:0 0 6px rgba(var(--iro-kin-c,232,163,58),0.6);animation:tjCoin 1.1s ease-out forwards}
.tj-coin::after{content:"";position:absolute;left:38%;top:38%;width:24%;height:24%;background:var(--iro-kin-6,#3a2410);border-radius:2px}
@keyframes tjCoin{0%{transform:translate(0,0) scale(.4);opacity:0}15%{opacity:1}100%{transform:translate(var(--dx),var(--dy)) rotate(var(--r)) scale(1);opacity:0}}
@media (prefers-reduced-motion:reduce){.tj-coin{display:none}}
`;
// 667×375 では印の表（7列×4段）が下の褒美の札に重なった。844×390 も褒美の字が二行の日と、黒漆の見た目（K1404）では重なる。横の携帯だけ 14列×2段にして全部見せる（?shippai=0 で前）
const CSS3 = typeof location !== 'undefined' && /[?&]shippai=0(&|$)/.test(location.search) ? '' : '@media (max-width:940px) and (max-height:430px){.tj-grid{grid-template-columns:repeat(14,minmax(0,1fr));gap:3px}.tj-c{max-height:24px}.tj-scroll h2{font-size:15px;margin-bottom:2px}}';
// K1854（aimi 12/30「ログイン画面でもう少しデカくして欲しい」）：札を画面いっぱい近くまで。印の升と絵は枠を埋め、その上で札ごと画面に合わせて広げる（PC・タブレットだけ。携帯の横は札がもう画面いっぱいなので、小さかった印の升を 14列2段→7列4段で大きく）。?k1854=0 で前
const K1854 = typeof location !== 'undefined' && !/[?&]k1854=0(&|$)/.test(location.search);
const CSS4 = `
.tj-msg:empty{display:none}.tj-msg.in{flex:2 1 0;min-width:0;margin:0;align-self:center}
@media (min-width:700px) and (min-height:500px){
.tj-main{gap:16px}.tj-aw{flex-basis:40%;max-height:none;min-height:264px}.tj-aw .tj-anim{position:absolute;inset:0;object-fit:cover}
.tj-grid{gap:7px}.tj-c{aspect-ratio:auto;max-height:none;height:50px;font-size:17px}.tj-c.on::after{inset:auto;width:34px;height:34px}
.tj-scroll h2{font-size:21px;margin-bottom:8px}.tj-face{width:52px;height:52px}
.tj-r{padding:8px 12px;font-size:16px}.tj-rows{margin:4px 0 6px}}
@media (max-height:430px){.tj{padding-top:max(4px,env(safe-area-inset-top));padding-bottom:max(4px,env(safe-area-inset-bottom))}
.tj-grid{grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}.tj-c{aspect-ratio:auto;max-height:none;height:28px;font-size:14px}.tj-c.on::after{inset:auto;width:22px;height:22px}}
`;
// K1856（aimi 12/30「兜が出来ていく案」）：左の絵は今作っている兜。受け取ると今日の部品が付き、下の棚に今月の四つ（まだの兜は影）が並ぶ
const CSS5 = `
.tj-kb{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:8px;border:1px solid var(--iro-sumi-5,#6b5330);background:radial-gradient(circle at 50% 38%,#8b7a5e,#4a3a28 48%,#1d140c 88%)}
.tj-kb .big{position:relative;flex:1 1 0;min-height:0;aspect-ratio:1;max-width:100%}
.tj-kb .big i{position:absolute;inset:0;filter:drop-shadow(0 4px 6px #0009)}
.tj-kb .big .kage{filter:brightness(0);opacity:.3}
.tj-kb .nx{opacity:0;animation:tjNx 1.8s ease-in-out infinite}
.tj-kb .nx.set{opacity:1;animation:tjSet .5s cubic-bezier(.2,1.3,.4,1)}
.tj-kb .big.done::before{content:"";position:absolute;inset:-6%;border-radius:50%;background:radial-gradient(circle,rgba(255,225,150,.75),rgba(255,205,110,0) 66%);animation:tjDone 1.4s ease-out both}
.tj-kb .sh{flex:none;display:grid;grid-template-columns:repeat(4,1fr);gap:6px;width:min(100%,240px)}
.tj-kb .sh span{position:relative;aspect-ratio:1;border:1px solid var(--iro-sumi-5,#6b5330);border-radius:3px;background:#0005}.tj-kb .sh i{position:absolute;inset:2px}
.tj-kb .sh .mada i{filter:brightness(0);opacity:.55}.tj-kb .sh .ima{border-color:var(--iro-kin-2,#f3d68a)}
.tj-kb .sh .own{background:rgba(var(--iro-kin-c,232,163,58),.28);border-color:var(--iro-kin,#c9a24a)}
@keyframes tjNx{0%,100%{opacity:.12}50%{opacity:.6}}
@keyframes tjSet{0%{transform:translateY(-16%) scale(1.12);opacity:0}100%{transform:none;opacity:1}}
@keyframes tjDone{0%{transform:scale(.3);opacity:0}35%{opacity:1}100%{transform:scale(1);opacity:.55}}
@media (max-height:430px){.tj-kb{flex-direction:row;padding:5px}.tj-kb .big{flex:0 1 auto;height:100%;aspect-ratio:auto;width:auto;flex:1 1 0}.tj-kb .big i{inset:auto;left:50%;top:50%;width:min(100%,138px);aspect-ratio:1;transform:translate(-50%,-50%)}.tj-kb .nx.set{animation:tjNxS .5s ease-out}.tj-kb .sh{grid-template-columns:1fr;grid-template-rows:repeat(4,1fr);gap:3px;width:auto;height:100%}.tj-kb .sh span{height:100%;min-height:0}}
@keyframes tjNxS{0%{opacity:0}100%{opacity:1}}
@media (prefers-reduced-motion:reduce){.tj-kb .nx,.tj-kb .nx.set,.tj-kb .big.done::before{animation:none}.tj-kb .nx{opacity:.4}.tj-kb .nx.set{opacity:1}}
.reduce-motion .tj-kb .nx,.reduce-motion .tj-kb .nx.set,.reduce-motion .tj-kb .big.done::before{animation:none}.reduce-motion .tj-kb .nx{opacity:.4}.reduce-motion .tj-kb .nx.set{opacity:1}
`;
// v＝tojo.js の view。受け取る前は昨日までの形に今日の部品が薄く明滅し、受け取ると付く
function kabutoPane(save, v, month) {
  const { id, dan } = kumiOf(month, Math.max(1, v.count)), got = v.todayGot, done = got && dan === 7, cur = Math.floor((Math.max(1, v.count) - 1) / 7);
  return `<span class="tj-aw tj-kb" role="img" aria-label="${isEn() ? `Helmet ${got ? dan : dan - 1}/7` : `兜 ${got ? dan : dan - 1}/7`}"><span class="big${done ? ' done' : ''}">${done ? '' : kumiPic(id, 7, 'kage')}${dan > 1 ? kumiPic(id, dan - 1) : ''}${kumiPic(id, dan, 'nx' + (got ? ' set' : ''))}</span>
    <span class="sh">${monthIds(month).map((k, i) => { const own = save.kabuto?.[k] || i < cur; return `<span class="${own ? 'own' : i === cur ? 'ima' : 'mada'}">${kumiPic(k, own || i > cur ? 7 : Math.max(1, got ? dan : dan - 1))}</span>`; }).join('')}</span></span>`;
}
const fitBox = (el) => { const b = el.querySelector('.tj-box'); if (!b) return; b.style.zoom = ''; if (innerWidth < 700 || innerHeight < 500) return;
  const z = Math.min(innerWidth * 0.94 / b.offsetWidth, innerHeight * 0.94 / b.scrollHeight, 2); if (z > 1.02) b.style.zoom = z.toFixed(3); };
const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('reduce-motion'); } catch (e) { return false; } };

// 城門→主人公が登城→印。t は 0〜1。字は使わない（絵だけ）
function drawGate(cv, t) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height;
  g.clearRect(0, 0, W, H);
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#5d6b78'); sky.addColorStop(1, '#c9b48a'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  // 石垣と城門（高麗門の形）
  g.fillStyle = '#6d6458'; g.beginPath(); g.moveTo(0, H * .62); g.lineTo(W * .3, H * .5); g.lineTo(W * .7, H * .5); g.lineTo(W, H * .62); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  const gx = W * .5, gy = H * .5, gw = W * .32, gh = H * .3;
  const open = Math.min(1, t / .35);
  g.fillStyle = '#20180f'; g.fillRect(gx - gw / 2, gy - gh, gw, gh);
  g.fillStyle = '#4a3523'; g.fillRect(gx - gw / 2, gy - gh, gw / 2 * (1 - open * .8), gh); g.fillRect(gx + gw / 2 - gw / 2 * (1 - open * .8), gy - gh, gw / 2 * (1 - open * .8), gh);
  g.fillStyle = '#2b2a2e'; g.beginPath(); g.moveTo(gx - gw * .7, gy - gh); g.lineTo(gx + gw * .7, gy - gh); g.lineTo(gx + gw * .5, gy - gh * 1.45); g.lineTo(gx - gw * .5, gy - gh * 1.45); g.fill();
  g.fillStyle = '#3a2a1c'; g.fillRect(gx - gw / 2 - 5, gy - gh, 5, gh); g.fillRect(gx + gw / 2, gy - gh, 5, gh);
  // 道
  g.fillStyle = '#a89470'; g.beginPath(); g.moveTo(gx - gw * .3, gy); g.lineTo(gx + gw * .3, gy); g.lineTo(gx + W * .2, H); g.lineTo(gx - W * .2, H); g.fill();
  // 主人公（手前から門へ歩む。小さくなっていく）
  const w = Math.min(1, Math.max(0, (t - .2) / .55)), py = H * .98 - (H * .98 - gy) * w, s = 1 - w * .62;
  if (w < 1) {
    g.fillStyle = '#1a140f'; g.beginPath(); g.ellipse(gx, py - 26 * s, 8 * s, 4 * s, 0, 0, Math.PI * 2); g.fill();
    g.fillRect(gx - 6 * s, py - 24 * s, 12 * s, 18 * s);
    g.fillStyle = '#7a1410'; g.fillRect(gx - 2 * s, py - 44 * s, 1.5 * s, 22 * s); g.fillRect(gx - 2 * s, py - 44 * s, 8 * s, 10 * s);
    const st = Math.sin(t * 40) * 3 * s; g.fillStyle = '#1a140f'; g.fillRect(gx - 5 * s + st, py - 7 * s, 3 * s, 7 * s); g.fillRect(gx + 2 * s - st, py - 7 * s, 3 * s, 7 * s);
  }
  // 印（朱の角印が押される）
  const k = Math.max(0, (t - .78) / .22);
  if (k > 0) {
    const sz = W * .2 * (1 + (1 - Math.min(1, k * 1.4)) * 1.2);
    g.globalAlpha = Math.min(1, k * 2); g.fillStyle = '#b3261e'; g.fillRect(W * .8 - sz / 2, H * .25 - sz / 2, sz, sz);
    g.strokeStyle = '#f3d6b0'; g.lineWidth = 2; g.strokeRect(W * .8 - sz * .36, H * .25 - sz * .36, sz * .72, sz * .72); g.globalAlpha = 1;
  }
}

export function openTojo(root, o = {}) {
  const save = o.save || {}, now = o.now || Date.now();
  if (!document.getElementById('tj-css')) { const s = document.createElement('style'); s.id = 'tj-css'; s.textContent = CSS + (K1404 ? CSS2 : '') + CSS3 + (K1854 ? CSS4 : '') + (K1856 ? CSS5 : ''); document.head.appendChild(s); }
  const el = document.createElement('div'); el.className = 'tj'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '登城帳');
  root.appendChild(el);
  let msg = o.note || '', stamped = false, raf = 0, lost = false;
  const v0 = view(save, now), month = new Date(now).getMonth() + 1;
  const keep = () => (K1856 ? keepKabuto(save, month, save.tojo.got[save.tojo.count] ? save.tojo.count : save.tojo.count - 1) : null);   // 今日の分は受け取ってから
  if (keep() != null) o.onSave?.(save);
  const draw = () => {
    const v = view(save, now), g = v.general;
    const cell = (n) => { const r = rewardOf(n, now); return `<div class="tj-c${r.big ? ' big' : ''}${n <= v.count ? ' on' : ''}${n === v.count ? ' now' : ''}${n === v.count && !stamped ? ' stamp' : ''}" aria-label="${n}回目 ${esc(r.label)}">${n <= v.count ? '印' : n}</div>`; };
    const row = (cls, head, r) => `<div class="tj-r ${cls}"><small>${head}</small>${r ? `${r.n}回目　${esc(r.label)}` : '今月の褒美はここまで'}</div>`;
    // 背の低い携帯は、受け取った知らせの一行ぶんの高さが無く、印の表が下の札に重なった：知らせは「次・その先」の場所へ出す
    const low = K1854 && msg && innerHeight <= 430, say = `<p class="tj-msg${low ? ' in' : ''}" role="status">${esc(msg)}</p>`;
    el.innerHTML = `<div class="tj-box">
      <div class="tj-head"><div class="tj-face" id="tj-face"></div><div class="t"><small>今月の登城武将</small>　<b>${esc(g ? g.name : '')}</b>　<small>${g ? `${MARK[g.rank]} ${g.rank}　` : ''}${v.genAt}回登城で獲得　現在 ${Math.min(v.count, v.genAt)}/${v.genAt}</small>
        <div class="tj-meter" aria-hidden="true"><i style="width:${Math.round(100 * Math.min(1, v.count / v.genAt))}%"></i></div></div></div>
      <div class="tj-main">${K1856 ? kabutoPane(save, v, month) : '<span class="tj-aw"><canvas class="tj-anim" width="320" height="240" aria-hidden="true"></canvas></span>'}
        <div class="tj-scroll"><h2>今月 ${v.count}回目の登城</h2><div class="tj-grid">${Array.from({ length: DAYS }, (_, i) => cell(i + 1)).join('')}</div></div></div>
      <div class="tj-rows">${row('today', v.todayGot ? '今日（受け取った）' : '今日', v.today)}${low ? say : row('', '次', v.next) + row('', 'その先', v.after)}</div>
      ${low ? '' : say}
      <div class="tj-foot">${v.today && !v.todayGot ? `<button data-a="get">受け取る</button>${lost ? '<button class="sec" data-a="done">閉じる</button>' : ''}` : TJ1223 && o.onGo ? '<button data-a="go">登用へ</button><button class="sec" data-a="done">あとで</button>' : '<button data-a="done">進む</button>'}</div></div>`;
    if (K1854) fitBox(el);
    stamped = true;
    const fe = el.querySelector('#tj-face'); if (g && fe) face(fe, g.name);
    const cv = el.querySelector('.tj-anim'); if (cv) drawGate(cv, 1);
    // 12/23 toyo-1223：門の絵が空だった。今月の登城武将の武者絵を門の前に立たせる（14回で来る人を絵で見せる。絵の無い人は門だけ）
    if (TJ1223 && g && !K1856) import('./portrait_art.js').then(async (P) => { const aw = el.querySelector('.tj-aw'); if (!aw || aw.querySelector('img') || !(await P.portraits()).has(g.id)) return; const im = new Image(); im.alt = ''; im.className = 'tj-gimg'; im.src = P.portraitSrc(g.id); if (P.K1672) im.style.cssText = 'border:0;bottom:0;height:100%';   /* 透き通しの 3D の写し */ aw.appendChild(im); }).catch(() => {});
  };
  // 演出：約1.5秒。押すとすぐ終わる。動きを減らす時は最後の絵だけ
  const play = () => {
    const cv = el.querySelector('.tj-anim'); if (!cv || reduced()) return;
    const t0 = performance.now(), D = 1500;
    const step = (ts) => { const t = Math.min(1, (ts - t0) / D); if (!cv.isConnected) return; drawGate(cv, t); if (t < 1) raf = requestAnimationFrame(step); };
    drawGate(cv, 0); raf = requestAnimationFrame(step);
  };
  const skip = () => { if (raf) { cancelAnimationFrame(raf); raf = 0; const cv = el.querySelector('.tj-anim'); if (cv) drawGate(cv, 1); } };
  const resultText = (r) => r.b ? `${MARK[r.b.rank]} ${r.b.rank} ${r.b.name}を登用した${r.dup ? `（重なり 武将印${r.seal}）` : ''}` : r.kin ? `小判 ${r.kin}を受け取った` : `武将印 ${r.seals}を受け取った`;
  const pickScreen = (r) => {
    const list = choicesOf(r, now);
    el.innerHTML = `<div class="tj-box"><div class="tj-head"><div class="t"><b>${esc(r.label)}</b><br><small>一人を選んで登用する</small></div></div>
      <div class="tj-pick">${list.map((b) => `<button data-a="pick" data-id="${b.id}"><span class="tj-face tj-pf" data-n="${esc(b.name)}" aria-hidden="true"></span>${MARK[b.rank]} ${b.rank}<br><b>${esc(b.name)}</b>${save.owned?.includes(b.name) ? '<br><small>持っている</small>' : ''}</button>`).join('')}</div>
      <div class="tj-foot"><button class="sec" data-a="back">選ばずに戻る</button></div></div>`;
    if (K1854) fitBox(el);
    el.querySelectorAll('.tj-pf').forEach((f) => face(f, f.dataset.n));
  };
  const onSize = () => (el.isConnected ? fitBox(el) : removeEventListener('resize', onSize));
  if (K1854) addEventListener('resize', onSize);
  const finish = () => { skip(); el.remove(); o.onDone && o.onDone(); };
  el.onclick = (e) => {
    skip();
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const a = b.dataset.a, v = view(save, now);
    if (a === 'done') return finish();
    if (a === 'go') { skip(); el.remove(); return o.onGo(); }   // 12/23：受け取った後の［登用へ］［あとで］をこの札で（前は［進む］の後にもう一枚「本日の褒美」の札が出た）
    if (a === 'back') { draw(); return; }
    if (a === 'get') { if (v.today.kind === 'pick3' || v.today.kind === 'sel') return pickScreen(v.today); }
    if (a === 'get' || a === 'pick') {
      let r = boxClaim(save, () => { const c = claim(save, a === 'pick' ? b.dataset.id : null, now); if (c) keep(); return c; }, (s) => o.onSave?.(s), House.refreshOnline);
      lost = r === false;
      if (lost) { msg = giftLine(); r = null; }
      try { r && window.risshinMetrics?.tojoClaim?.({}); } catch (e) {}
      if (r) msg = resultText(r);
      draw();
      // K1404：受け取ると銭が今日の札から舞い散る
      if (r && K1404 && !reduced()) { const box = el.querySelector('.tj-box'), c = el.querySelector('.tj-c.now') || el.querySelector('.tj-foot'); if (box && c) { const B = box.getBoundingClientRect(), C = c.getBoundingClientRect(), z = +box.style.zoom || 1;
        for (let i = 0; i < 9; i++) { const d = document.createElement('i'); d.className = 'tj-coin'; d.style.left = ((C.left - B.left + C.width / 2) / z - 17) + 'px'; d.style.top = ((C.top - B.top + C.height / 2) / z - 17) + 'px';
          const an = Math.random() * Math.PI * 2, rr = 60 + Math.random() * 90; d.style.setProperty('--dx', (Math.cos(an) * rr).toFixed(0) + 'px'); d.style.setProperty('--dy', (Math.sin(an) * rr - 40).toFixed(0) + 'px'); d.style.setProperty('--r', ((Math.random() - .5) * 540).toFixed(0) + 'deg'); d.style.animationDelay = (i * 40) + 'ms';
          box.appendChild(d); setTimeout(() => d.remove(), 1600); } } }
    }
  };
  draw(); play();
  return { el, close: () => { skip(); el.remove(); }, first: v0.count };
}
