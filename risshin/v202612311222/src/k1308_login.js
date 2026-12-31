// K1308（kaito 12/22「ログイン毎日連続でしたら武器がもらえるとか武器のレベルアップとかがあるとログイン率が上がる」）
//   ホームを開いたその日の一度目に「毎日の陣触れ」の札。続けて来た日数（七日で一巡）で、銭・槍の鍛え（+1〜+10）・新しい武器を渡す。
//   一日空くと一日目から。七日目は大物の槍（巡るたびに大身槍→十文字槍→長柄槍）。
//   鍛え：G.forge[品の id] = 段。突きの威力が一段 4% 増す（player_hurt.js の spearDmg）。課金で買う物にはしない。
//   日の覚えは端末（localStorage）、渡した品と鍛えは筋書きの保存（G.owned・G.forge・G.kan）。練習・試し・bot では出さない。?k1308=0 で前
import { ITEMS, save } from './state.js';
import { itemShot } from './item_shots.js';
import { sfx } from './audio.js';
import { K1444EN, tr } from './i18n.js';
import { grant, giftLine, canSaveNext } from './manpai.js';   // 廿九⑭ 書けなければ渡さない（?manpai=0 で前）
import { K1309, shareGame, shareReward, sharedToday, refGift } from './k1309_share.js';

import { K1308, FORGE_MAX, FORGE_STEP, forgeOf } from './k1308_forge.js';
// K1444：英語の時は札の字をここで組む（字が部品に割れるので、表の引き当てでは日本語が残った）
const T = (ja, en) => (K1444EN ? en : ja), nm = (s) => (K1444EN ? tr(s) : s);
const KEY = 'risshin_login_v1';
const SHOT = { spear0: 'spear:su', spear1: 'spear:su', spear2: 'spear:omi', spear3: 'spear:naga', spear4: 'spear:jumonji', spear5: 'spear:short', katana: 'sword', yumi: 'bow', teppo: 'gun:nami' };
const BIG = ['spear2', 'spear4', 'spear3'];
// 七日の品（d＝その巡りの何日目 0〜6・c＝何巡目）
export function rewardOf(d, c) {
  return [
    { kan: 0.3 },
    { forge: 1 },
    { item: 'spear1', forge: 1 },
    { kan: 0.6 },
    { forge: 1 },
    { item: 'katana', kan: 0.8 },
    { item: BIG[c % BIG.length], forge: 2 },
  ][d];
}
const today = (t = new Date()) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
const dayNum = (s) => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
function read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
function write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); return true; } catch (e) { return false; } }
let missed = false;   // 今の起動で受け取れなかった（書けるようになるまで札を出し直さない）
// 今日の札の中身（もう受け取っていれば null）
export function loginToday(now = new Date()) {
  const o = read(), t = today(now);
  if (o.last === t) return null;
  const gap = o.last ? dayNum(t) - dayNum(o.last) : 99;
  const streak = gap === 1 ? (o.streak || 0) + 1 : 1;
  return { t, streak, total: (o.total || 0) + 1, d: (streak - 1) % 7, c: Math.floor((streak - 1) / 7), broke: !!o.last && gap > 1 && (o.streak || 0) > 1 };
}
// 受け取る（G に入れて保存）。渡した物の字の並びを返す。書けなければ何も変えず null
export function loginClaim(G, L) {
  const r = rewardOf(L.d, L.c), got = [];
  const give = () => {
  if (r.item && ITEMS[r.item]) {
    if (!G.owned.includes(r.item)) { G.owned.push(r.item); got.push(nm(ITEMS[r.item].name)); if (ITEMS[r.item].slot === 'weapon' && (ITEMS[r.item].mult || 0) > (ITEMS[G.equip.weapon]?.mult || 0)) G.equip.weapon = r.item; }
    else if (!r.kan && !r.forge) r.forge = 1;   // 持っている品は鍛えに替える
  }
  if (r.forge) { G.forge = G.forge || {}; const id = G.equip.weapon; const b = G.forge[id] | 0; G.forge[id] = Math.min(FORGE_MAX, b + r.forge); if (G.forge[id] > b) got.push(T(`${ITEMS[id]?.name || '槍'}を鍛える +${G.forge[id]}`, `${nm(ITEMS[id]?.name || '槍')} forged to +${G.forge[id]}`)); else r.kan = (r.kan || 0) + 0.5; }
  if (r.kan) { G.kan = (G.kan || 0) + r.kan; got.push(`${T('銭', 'Coins')} ${Math.round(r.kan * 1000).toLocaleString('ja-JP')}`); }
  };
  if (!grant(G, [KEY], () => write({ last: L.t, streak: L.streak, total: L.total }), give, save)) return null;
  // K1325（テストプレイ：受け取った後もホームの右上が「銭 0」のまま）：受け取ったらホームの銭の数を書き直す。?k1325=0 で前
  if (typeof document !== 'undefined' && !/[?&]k1325=0/.test(location.search)) { const e = document.getElementById('hub-zeni'); if (e) e.textContent = Math.round((G.kan || 0) * 1000).toLocaleString(); }
  return got;
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CSS = `<style id="k1308-css">
.k1308{position:fixed;inset:0;z-index:70;display:grid;place-items:center;background:#000a;font:15px/1.45 var(--iro-ji,) "Noto Serif JP","Hiragino Mincho ProN",serif;color:var(--iro-sumi-2,#2a1d10)}
.k1308 .bd{width:min(760px,94vw);max-height:94vh;overflow:auto;background:linear-gradient(var(--iro-kin-1,#f6ecd2),var(--iro-washi,#e9d9b2));border:2px solid var(--iro-kin,#b08d4a);border-radius:6px;box-shadow:0 10px 40px #000a;padding:14px 16px 16px;position:relative}
.k1308 h2{margin:0 0 2px;text-align:center;font-size:24px;letter-spacing:.2em;color:var(--iro-kin-6,#3a2410)}
.k1308 .sub{text-align:center;font-size:14px;color:var(--iro-kin-5,#6b4a22);margin-bottom:10px}.k1308 .sub b{color:var(--iro-shu-4,#a3241a);font-size:17px}
.k1308 .row{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}
.k1308 .dy{position:relative;border:1px solid var(--iro-kin,#b9995a);border-radius:4px;background:linear-gradient(var(--iro-ai,#5b7fb0),var(--iro-ai-5,#2f4f80));color:var(--iro-washi-0,#fff);text-align:center;padding:4px 2px 6px;min-height:104px;display:flex;flex-direction:column;align-items:center;gap:2px}
.k1308 .dy .n{font-size:12px;opacity:.9}.k1308 .dy .ic{width:100%;height:56px;display:grid;place-items:center;font-size:26px;font-weight:700;color:var(--iro-kin-1,#f6e3a0);text-shadow:0 1px 3px #000}
.k1308 .dy .ic img{max-width:100%;max-height:56px;filter:drop-shadow(0 2px 3px #000)}
.k1308 .dy .t{font-size:12px;line-height:1.25}
.k1308 .dy.done{filter:grayscale(.7) brightness(.8)}.k1308 .dy.done::after{content:"✓";position:absolute;top:2px;right:5px;color:var(--iro-kin-1,#ffe28a);font-size:18px}
.k1308 .dy.now{outline:3px solid var(--iro-kin-2,#ffcf4a);box-shadow:0 0 14px var(--iro-kin-2,#ffcf4a);background:linear-gradient(var(--iro-shu,#b8432f),var(--iro-shu-4,#7a1f14))}
.k1308 .dy.big{background:linear-gradient(var(--iro-kin-5,#7a5a20),var(--iro-kin-6,#3e2a0c))}.k1308 .dy.big.now{background:linear-gradient(var(--iro-kin,#c9a23a),var(--iro-kin-5,#7a5410))}
.k1308 .go{display:block;margin:14px auto 0;min-height:52px;min-width:220px;border-radius:4px;border:1px solid var(--iro-kin-2,#e8c77a);background:var(--iro-shu-4,#8a1f17);color:var(--iro-washi-0,#fff);font:inherit;font-size:18px;font-weight:700;cursor:pointer}
.k1308 .sh{display:block;margin:8px auto 0;min-height:46px;min-width:220px;border-radius:4px;border:1px solid var(--iro-kin-4,#8a6a32);background:var(--iro-washi,#f3e3bb);color:var(--iro-kin-6,#3a2410);font:inherit;font-size:15px;cursor:pointer}.k1308 .sh:disabled{opacity:.55;cursor:default}
.k1308 .got{text-align:center;margin-top:10px;font-size:16px;color:var(--iro-shu-4,#7a1f14);font-weight:700;min-height:1.4em}
.k1308 .fg{text-align:center;font-size:13px;color:var(--iro-kin-5,#6b4a22);margin-top:6px}
@media (max-height:430px){.k1308 .dy{min-height:84px}.k1308 .dy .ic{height:40px}.k1308 .dy .ic img{max-height:40px}.k1308 h2{font-size:20px}.k1308 .go{min-height:46px;margin-top:8px}}
</style>`;
// K1350（kaito 12/23「銭の実物の絵を入れたり、もっと毎日ログインしたくなるように雰囲気を変えてカッコよく」）：黒漆と金の札・合戦の絵の地・
//   銭は永楽通宝の絵（描いて作る）・鍛えは槌と火花の絵・今日の札は脈打つ光・受け取ると朱印が押され銭が舞う。?k1350=0 で前の紙の札
export const K1350 = !(typeof location !== 'undefined' && (globalThis.__k71off ? globalThis.__k71off('k1350') : /[?&]k1350=0/.test(location.search)));
const ART = {};
function coinUrl(n = 1) {
  if (ART['c' + n]) return ART['c' + n];
  const cv = document.createElement('canvas'); cv.width = cv.height = 160; const g = cv.getContext('2d');
  const one = (x, y, r) => {
    const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); gr.addColorStop(0, '#fff0b0'); gr.addColorStop(0.45, '#d9a032'); gr.addColorStop(1, '#6e4210');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.lineWidth = r * 0.09; g.strokeStyle = '#5a3408'; g.stroke(); g.lineWidth = r * 0.05; g.strokeStyle = '#ffe9a0aa'; g.beginPath(); g.arc(x, y, r * 0.86, 0, 7); g.stroke();
    const h = r * 0.26; g.fillStyle = '#1a0f04'; g.fillRect(x - h, y - h, h * 2, h * 2); g.strokeStyle = '#ffe9a0aa'; g.lineWidth = r * 0.05; g.strokeRect(x - h - r * 0.06, y - h - r * 0.06, h * 2 + r * 0.12, h * 2 + r * 0.12);
    g.fillStyle = '#5a3408'; g.font = `900 ${r * 0.42}px "Noto Serif JP","Hiragino Mincho ProN",serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    [['永', 0, -0.58], ['樂', 0, 0.6], ['通', 0.58, 0], ['寳', -0.58, 0]].forEach(([c, dx, dy]) => g.fillText(c, x + dx * r, y + dy * r + r * 0.03));
  };
  if (n >= 3) { one(52, 96, 46); one(108, 100, 46); one(80, 60, 50); } else if (n === 2) { one(58, 92, 50); one(102, 66, 52); } else one(80, 80, 66);
  return (ART['c' + n] = cv.toDataURL());
}
function forgeUrl() {
  if (ART.f) return ART.f;
  const cv = document.createElement('canvas'); cv.width = cv.height = 160; const g = cv.getContext('2d');
  // 金床
  g.fillStyle = '#2a2a2e'; g.beginPath(); g.moveTo(22, 112); g.lineTo(138, 112); g.lineTo(124, 126); g.lineTo(100, 126); g.lineTo(96, 146); g.lineTo(64, 146); g.lineTo(60, 126); g.lineTo(36, 126); g.closePath(); g.fill();
  g.fillStyle = '#6a6a72'; g.fillRect(22, 106, 116, 8);
  // 赤く焼けた刃
  const bl = g.createLinearGradient(30, 0, 130, 0); bl.addColorStop(0, '#ff5a1a'); bl.addColorStop(0.5, '#ffd27a'); bl.addColorStop(1, '#ff7a2a'); g.fillStyle = bl; g.beginPath(); g.moveTo(30, 104); g.lineTo(122, 98); g.lineTo(132, 102); g.lineTo(30, 106); g.closePath(); g.fill();
  // 槌
  g.save(); g.translate(98, 54); g.rotate(-0.6); g.fillStyle = '#7a4a22'; g.fillRect(-5, 0, 10, 70); g.fillStyle = '#3a3a40'; g.fillRect(-24, -16, 48, 22); g.fillStyle = '#8a8a92'; g.fillRect(-24, -16, 48, 5); g.restore();
  // 火花
  g.strokeStyle = '#ffd27a'; g.lineWidth = 3; g.lineCap = 'round';
  for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.15 + i * 0.09), l = 18 + (i * 7) % 20; g.beginPath(); g.moveTo(80 + Math.cos(a) * 10, 98 + Math.sin(a) * 10); g.lineTo(80 + Math.cos(a) * (10 + l), 98 + Math.sin(a) * (10 + l)); g.stroke(); }
  return (ART.f = cv.toDataURL());
}
const CSS50 = `<style id="k1350-css">
.k1308.k50{background:linear-gradient(#000c,#000d),url(assets/story/okehazama.webp) center/cover;color:var(--iro-washi,#f1e6c8)}
.k1308.k50 .bd{width:min(800px,96vw);background:linear-gradient(160deg,var(--iro-sumi-2,#241a10),var(--iro-sumi-0,#0d0905) 60%,var(--iro-sumi,#1a1209));border:1px solid var(--iro-kin,#c9a24a);outline:1px solid var(--iro-kin-5,#6a4e1e);outline-offset:4px;border-radius:4px;box-shadow:0 0 0 9px #0008,0 16px 50px #000;padding:12px 18px 14px}
.k1308.k50 .bd::before,.k1308.k50 .bd::after{content:"";position:absolute;width:34px;height:34px;border:3px solid var(--iro-kin-2,#e2bf6a);pointer-events:none}
.k1308.k50 .bd::before{left:6px;top:6px;border-right:0;border-bottom:0}.k1308.k50 .bd::after{right:6px;bottom:6px;border-left:0;border-top:0}
.k1308.k50 h2{color:var(--iro-kin-2,#f3d68a);font-size:28px;font-weight:900;letter-spacing:.32em;text-shadow:0 2px 0 #000,0 0 18px rgba(var(--iro-kin-c,201,118,42),0.6)}
.k1308.k50 .sub{color:var(--iro-washi-3,#cdb98a)}.k1308.k50 .sub b{color:var(--iro-shu-2,#ff5a3a);font-size:22px;text-shadow:0 0 10px rgba(var(--iro-shu-2-c,255,58,26),0.533)}
.k1308.k50 .row{gap:8px;align-items:end}
.k1308.k50 .dy{background:linear-gradient(var(--iro-sumi-3,#2c2217),var(--iro-sumi,#16100a));border:1px solid var(--iro-kin-4,#8a6a32);border-radius:6px;color:var(--iro-washi,#e8dcc0);min-height:112px;padding:5px 2px 7px;transition:transform .2s}
.k1308.k50 .dy .n{color:var(--iro-kin,#c9a24a);font-weight:700;letter-spacing:.05em}
.k1308.k50 .dy .ic img{max-height:54px}
.k1308.k50 .dy .t{font-weight:700}
.k1308.k50 .dy.done{filter:brightness(.6) saturate(.6)}
.k1308.k50 .dy.done::after{content:"受";top:50%;left:50%;right:auto;width:46px;height:46px;margin:-23px 0 0 -23px;display:grid;place-items:center;border:3px solid var(--iro-shu,#d2281a);border-radius:50%;color:var(--iro-shu,#e0301f);font:900 24px var(--iro-ji,) "Noto Serif JP",serif;transform:rotate(-14deg);background:rgba(var(--iro-shu-c,210,40,26),0.133);filter:none}
.k1308.k50 .dy.now{transform:scale(1.1);z-index:1;outline:0;background:linear-gradient(var(--iro-shu-4,#a3261a),var(--iro-shu-6,#4a0c06));border:2px solid var(--iro-kin-2,#ffd77a);animation:k50p 1.6s ease-in-out infinite}
.k1308.k50 .dy.now .n{color:var(--iro-kin-1,#ffe7a0)}
@keyframes k50p{0%,100%{box-shadow:0 0 10px rgba(var(--iro-kin-2-c,255,184,74),0.533),0 0 0 2px rgba(var(--iro-kin-2-c,255,215,122),0.267)}50%{box-shadow:0 0 26px var(--iro-kin-2,#ffcf5a),0 0 0 5px rgba(var(--iro-kin-2-c,255,215,122),0.4)}}
.k1308.k50 .dy.big{background:linear-gradient(var(--iro-kin-5,#7a5418),var(--iro-sumi-2,#2e1e06));border:2px solid var(--iro-kin-2,#f3d68a);overflow:hidden;min-height:124px}
.k1308.k50 .dy.big::before{content:"";position:absolute;inset:-40% auto -40% -60%;width:40%;background:linear-gradient(90deg,transparent,rgba(var(--iro-washi-0-c,255,255,255),0.4),transparent);transform:skewX(-20deg);animation:k50s 2.8s ease-in-out infinite}
@keyframes k50s{0%,55%{left:-60%}100%{left:130%}}
.k1308.k50 .dy.stamp::after{animation:k50st .45s cubic-bezier(.2,1.6,.4,1) both}
@keyframes k50st{0%{transform:rotate(-14deg) scale(2.6);opacity:0}100%{transform:rotate(-14deg) scale(1);opacity:1}}
.k1308.k50 .fg{color:var(--iro-kin,#bfa774)}.k1308.k50 .got{color:var(--iro-kin-2,#ffd77a);text-shadow:0 0 10px var(--iro-kin,#c9762a)}
.k1308.k50 .go{background:linear-gradient(var(--iro-shu,#c8301f),var(--iro-shu-5,#6e0f08));border:2px solid var(--iro-kin-2,#f3d68a);font-weight:900;letter-spacing:.3em;box-shadow:0 4px 16px #000,0 0 18px rgba(var(--iro-shu-c,200,48,31),0.4);min-width:260px}
.k1308.k50 .sh{background:none;border:0;color:var(--iro-kin,#bfa774);text-decoration:underline;min-height:44px;font-size:14px}
.k1308.k50 .stk{position:absolute;left:14px;top:8px;display:flex;align-items:center;gap:2px;padding:2px 12px 2px 6px;background:radial-gradient(ellipse at 30% 50%,var(--iro-shu-5,#5a1408),var(--iro-sumi,#1a0804) 75%);border:2px solid var(--iro-kin-2,#f3d68a);border-radius:10px;box-shadow:0 0 18px rgba(var(--iro-shu-2-c,255,90,26),0.533);z-index:2}
.k1308.k50 .stk b{font:900 46px/1 var(--iro-ji,) "Noto Serif JP",serif;background:linear-gradient(var(--iro-kin-1,#fff3b0),var(--iro-kin-2,#ffb43a) 55%,var(--iro-shu,#e0401a));-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 8px var(--iro-shu-2,#ff7a2a));min-width:.6em;text-align:center}
.k1308.k50 .stk span{font:900 14px/1.15 var(--iro-ji,) "Noto Serif JP",serif;color:var(--iro-kin-1,#ffe08a);letter-spacing:.1em}
.k1308.k50 .stk svg{animation:k61 1.2s ease-in-out infinite alternate;transform-origin:50% 100%}
@keyframes k61{from{transform:scale(1)}to{transform:scale(1.12,1.18)}}
.k1308.k50 .k61in{position:fixed;inset:0;z-index:72;display:flex;align-items:center;justify-content:center;gap:10px;background:radial-gradient(circle,rgba(var(--iro-shu-6-c,58,12,4),0.933),#000e 70%);pointer-events:none;animation:k61i 2.3s ease-in both}
.k1308.k50 .k61in b{font:900 170px/1 var(--iro-ji,) "Noto Serif JP",serif;background:linear-gradient(var(--iro-kin-1,#fff3b0),var(--iro-kin-2,#ffb43a) 55%,var(--iro-shu,#e0401a));-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 22px var(--iro-shu-2,#ff6a1a));animation:k61b .5s cubic-bezier(.2,1.6,.4,1) both}
.k1308.k50 .k61in b small{font-size:70px}
.k1308.k50 .k61in span{font:900 72px/1 var(--iro-ji,) "Noto Serif JP",serif;color:var(--iro-washi-0,#fff);text-shadow:0 0 18px var(--iro-shu-2,#ff6a1a),0 4px 0 #000;animation:k61b .5s .25s cubic-bezier(.2,1.6,.4,1) both}
.k1308.k50 .k61in svg{animation:k61 .5s ease-in-out infinite alternate}
@keyframes k61b{from{transform:scale(2.4);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes k61i{0%,62%{transform:none;opacity:1}100%{transform:translate(-40vw,-42vh) scale(.18);opacity:0}}
.k1308.k50.k61on .stk{animation:k61s .4s 2s cubic-bezier(.2,1.6,.4,1) both}
@keyframes k61s{from{transform:scale(1.8);opacity:0}to{transform:none;opacity:1}}
@media (max-height:430px){.k1308.k50 .k61in b{font-size:130px}.k1308.k50 .k61in span{font-size:56px}.k1308.k50 .k61in svg{width:90px;height:117px}}
.k1308.k50 .fly{position:fixed;width:44px;height:44px;pointer-events:none;z-index:71;animation:k50f 1.1s cubic-bezier(.2,.7,.3,1) forwards}
@keyframes k50f{0%{transform:translate(0,0) rotate(0) scale(.6);opacity:1}100%{transform:translate(var(--x),var(--y)) rotate(540deg) scale(1);opacity:0}}
@media (prefers-reduced-motion:reduce){.k1308.k50 .dy.now,.k1308.k50 .dy.big::before{animation:none}}
@media (max-height:430px){.k1308.k50 .bd{padding:8px 14px 10px}.k1308.k50 .dy{min-height:88px}.k1308.k50 .dy.big{min-height:98px}.k1308.k50 h2{font-size:22px}.k1308.k50 .dy .ic{height:42px}.k1308.k50 .dy .ic img{max-height:42px}}
</style>`;
function tileOf(d, c) {
  const r = rewardOf(d, c), it = r.item && ITEMS[r.item];
  const t = [it ? nm(it.name) : '', r.forge ? `${T('鍛え', 'Forge')} +${r.forge}` : '', !it && r.kan ? `${T('銭', 'Coins')} ${Math.round(r.kan * 1000)}` : ''].filter(Boolean).join('<br>');
  const ic = it ? `<span data-shot="${SHOT[r.item] || ''}">${T('槍', '')}</span>` : r.forge ? T('鍛', '⚒') : T('銭', '●');
  if (K1350 && typeof document !== 'undefined' && !it) return { t, ic: `<img src="${r.forge ? forgeUrl() : coinUrl(r.kan >= 0.6 ? 3 : 1)}" alt="">`, big: d === 6 };
  return { t, ic, big: d === 6 };
}
// ホームが開いた時に呼ぶ。今日の札が無ければ何もしない
export function loginIfReady(G, onDone) {
  if (!K1308 || !G || G.practice || G.lord || G.trialStep != null || /[?&](bot|autoplay|norender)/.test(location.search)) return false;
  // K1337（kaito 12/20「色々複雑なんだよ」・bugs_daily 12/23 の4：初めて［始める］を押した直後、名も戦も知らない内に七日の札が出る）：
  //   まだ一戦も終えていない人には出さず、初めの戦から帰ったホームで出す（その日の札は消えない）。?k1337jin=0 で前
  if (!(G.battle > 0) && !(G.journal && G.journal.length) && !(globalThis.__k71off ? globalThis.__k71off('k1337jin') : /[?&]k1337jin=0/.test(location.search))) return false;
  if (missed && !canSaveNext(G.slot)) return false;
  const L = loginToday(); if (!L) return false;
  if (document.querySelector('.k1308')) return true;
  if (!document.getElementById('k1308-css')) document.head.insertAdjacentHTML('beforeend', CSS);
  if (K1350 && !document.getElementById('k1350-css')) document.head.insertAdjacentHTML('beforeend', CSS50);
  const el = document.createElement('div'); el.className = 'k1308' + (K1350 ? ' k50' : ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', T('毎日の陣触れ', 'Daily muster'));
  const tiles = [...Array(7).keys()].map((d) => { const x = tileOf(d, L.c); return `<div class="dy${d < L.d ? ' done' : ''}${d === L.d ? ' now' : ''}${x.big ? ' big' : ''}"><span class="n">${T(`${d + 1}日目`, `Day ${d + 1}`)}</span><span class="ic">${x.ic}</span><span class="t">${x.t}</span></div>`; }).join('');
  const fg = forgeOf(G);
  // K1361（kaito 12/23「続けた日数は大きく目立つ感じにした方が、ゲームする側の人もやる気になれる」）：左上に炎と大きな朱金の数の札。?k1361=0 で前
  const big = K1350 && !(globalThis.__k71off ? globalThis.__k71off('k1361') : /[?&]k1361=0/.test(location.search));
  const FL = '<svg viewBox="0 0 40 52" width="34" height="44" aria-hidden="true"><defs><linearGradient id="k61f" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff3a10"/><stop offset=".6" stop-color="#ff9a1a"/><stop offset="1" stop-color="#ffe27a"/></linearGradient></defs><path d="M20 2c4 10 16 16 16 30a16 16 0 0 1-32 0c0-8 5-12 7-18 2 5 4 7 6 7-2-7 0-14 3-19z" fill="url(#k61f)" stroke="var(--iro-shu-5,#5a1404)" stroke-width="2"/><path d="M20 26c3 5 8 7 8 14a8 8 0 0 1-16 0c0-5 4-8 8-14z" fill="var(--iro-kin-1,#fff3b0)"/></svg>';
  const STK = big ? `<div class="stk">${FL}<b>${L.streak}</b><span>${T('日<br>連続', 'DAY<br>STREAK')}</span></div>` : '';
  el.innerHTML = `<div class="bd">${STK}<h2>${T('毎日の陣触れ', 'Daily Muster')}</h2><div class="sub">${big ? '' : T(`続けて <b>${L.streak}</b> 日`, `Streak: <b>${L.streak}</b>`)}${L.broke ? T('（一日空いたので一日目から）', ' (missed a day, back to Day 1)') : ''}${big && !L.broke ? '' : T('・', ' · ')}${T('七日目は大物の槍', 'Day 7: a great spear')}</div><div class="row">${tiles}</div>
    <div class="fg">${T('いまの槍：', 'Your weapon: ')}${esc(nm(ITEMS[G.equip.weapon]?.name || ''))}${fg ? ` +${fg}${T(`（突き ${Math.round(fg * FORGE_STEP * 100)}% 増し）`, ` (thrust +${Math.round(fg * FORGE_STEP * 100)}%)`)}` : ''}</div><div class="got"></div><button type="button" class="go">${T('受け取る', 'Claim')}</button>${K1309 ? `<button type="button" class="sh"${sharedToday() ? ' disabled' : ''}>${sharedToday() ? T('今日は広めた', 'Shared today') : T('友に広める（銭 500・一日一度）', 'Share with friends (500 coins, once a day)')}</button>` : ''}</div>`;
  document.body.appendChild(el);
  // K1361 追い（kaito「最初に大きく五日間継続みたいに出す」）：開いた直後に炎と「N日 連続！」を画面いっぱいに出し、左上の日数の札へ縮んで収まる
  if (big && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const it = document.createElement('div'); it.className = 'k61in'; it.setAttribute('aria-hidden', 'true');
    it.innerHTML = `${FL.replace('width="34" height="44"', 'width="120" height="156"').replace('k61f', 'k61g').replace('url(#k61f)', 'url(#k61g)')}<b>${L.streak}<small>${T('日', '')}</small></b><span>${T('連続！', 'DAY STREAK!')}</span>`;
    el.appendChild(it); el.classList.add('k61on'); setTimeout(() => { it.remove(); el.classList.remove('k61on'); }, 2300);
  }
  el.querySelectorAll('[data-shot]').forEach((sp) => { const k = sp.dataset.shot; if (k) itemShot(k).then((u) => { if (u && sp.isConnected) sp.innerHTML = `<img src="${u}" alt="">`; }).catch(() => {}); });
  const go = el.querySelector('.go');
  const sh = el.querySelector('.sh');
  if (sh) sh.onclick = async () => { const r = await shareGame(); if (!r) return; const g = shareReward(G); if (g === null) { el.querySelector('.got').textContent = nm(giftLine()); return; } el.querySelector('.got').textContent = g ? T(`広めてくれた礼に ${g}`, `Thanks for sharing: ${g}`) : T('写しました', 'Copied'); sh.disabled = true; sh.textContent = K1444EN ? 'Shared today' : '今日は広めた'; };
  go.onclick = () => {
    if (go.dataset.done) { el.remove(); onDone?.(); return; }
    const got = loginClaim(G, L); sfx('ui');
    if (!got) { missed = true; el.querySelector('.got').textContent = nm(giftLine()); go.textContent = T('閉じる', 'Close'); go.dataset.done = '1'; return; }
    const rg = refGift(G); if (rg) got.push(rg + T('（友の便りの贈り物）', ' (gift from your friend’s invite)'));
    el.querySelector('.got').textContent = T(got.join('・') + ' を受け取った', 'Received: ' + got.join(', '));
    const nowEl = el.querySelector('.dy.now'); nowEl?.classList.replace('now', 'done');
    if (K1350 && nowEl && !matchMedia('(prefers-reduced-motion: reduce)').matches) { nowEl.classList.add('stamp'); const r0 = nowEl.getBoundingClientRect();
      for (let i = 0; i < 14; i++) { const im = document.createElement('img'); im.className = 'fly'; im.src = coinUrl(1); im.alt = ''; const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, d = 120 + Math.random() * 160;
        im.style.cssText = `left:${r0.left + r0.width / 2 - 22}px;top:${r0.top + r0.height / 2 - 22}px;--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d + 60}px;animation-delay:${i * 0.03}s`; el.appendChild(im); setTimeout(() => im.remove(), 1500); } }
    const f2 = forgeOf(G); el.querySelector('.fg').textContent = `${T('いまの槍：', 'Your weapon: ')}${nm(ITEMS[G.equip.weapon]?.name || '')}${f2 ? ` +${f2}${T(`（突き ${Math.round(f2 * FORGE_STEP * 100)}% 増し）`, ` (thrust +${Math.round(f2 * FORGE_STEP * 100)}%)`)}` : ''}`;
    go.textContent = T('閉じる', 'Close'); go.dataset.done = '1';
  };
  return true;
}
