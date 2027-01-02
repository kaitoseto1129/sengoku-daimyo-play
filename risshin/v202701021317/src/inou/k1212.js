// ======================================================================
// 稲生の戦い 12/12 友達の遊びの声（docs/specs/inou_friend_1212.md・kaito 12/12）。?k1212=0 で前の流れ（b_inou_1109.js）
//   始まりの教え（絵と動き・字は一行・「次へ」）→ 任務五つ（各二分ほど）：
//   ① 佐久間隊に合流せよ ② 敵を自分で1人倒せ ③ 柴田勢を退かせよ ④ 林勢を自分で7人倒せ ⑤ 林美作守を討て
//   守るの丸は出さない（noGuardBtn）・騎乗は外す（noHorse）・白い吹き出しは出さない（speechAllowed）・兵は 敵 2/3・味方 1/2 より少なく。
// ======================================================================
import { k1438Flag } from '../k1438_buttons.js';
import * as THREE from 'three';
import { enemyGroup, allyGroup } from '../bhelp.js';
import { nobori } from '../props.js';
import { sfx } from '../audio.js';
import { isTouch } from '../touch.js';
import { ownTask } from '../k1489_task.js';
import { jikanBefore } from '../k780_jikan.js';
import { DEBAN, debanAto } from '../k0102_deban.js';

const K1220PIN = !/[?&]k1220pin=old/.test(globalThis.location?.search || '');
export const K1212 = !/[?&]k1212=0/.test(globalThis.location?.search || '');
const K1441 = !/[?&]k1441=0/.test(globalThis.location?.search || '');
// 12/25 JPjoy：任務③「柴田勢を退かせよ」が、味方の討った分だけで本人が何もしなくても④へ進んだ（kaito 12/06「任務は本人がやらないと進まない」）。?k1225in1=0 で前
const K1225IN1 = !/[?&]k1225in1=0(&|$)/.test(globalThis.location?.search || '');
// 12/25 JPjoy：当てた敵の▼が大きくならず、倒れ際に残らなかった（field_signs が読む値を今の稲生が書いていなかった）。?k1225in2=0 で前
const K1225IN2 = !/[?&]k1225in2=0(&|$)/.test(globalThis.location?.search || '');
// 1/02 クラウドし（K1997⑤・docs/specs/k0102_inou_hold2.md）：?root1227=1 の時だけ、取り置きの行を同じ刻に二度数えない（fujin_place.js の fujinTick は取り置き→取っておきの時と立てる時に同じ行を二度問い、一度目に足した 44 人で二度目が必ず枠の外になり、取り置きの行が一行も立たなかった）。旗なしは前のまま（旗なしで外すと視界の中に湧く）。?k0102sh=0 で前
const K0102SH = /[?&]root1227=1(&|$)/.test(globalThis.location?.search || '') && !/[?&]k0102sh=0(&|$)/.test(globalThis.location?.search || '');
// 12/26 JPjoy：「途中から続ける」で任務の印（flags.ph）だけが戻り、任務へ入る手（敵の寄せ・林勢・美作守）が走らず進めなかった。?tsuzuki=0 で前
const TSUZUKI = !/[?&]tsuzuki=0(&|$)/.test(globalThis.location?.search || '');
// 途中で出る敵の備の印（記録の groups・gx の鍵）
const WAVE_KEYS = ['1|林の先駆け', '1|林勢', '1|林美作守'];
const savedOf = (cp, key) => { const e = cp.gx?.[key]; return e ? { at: { x: e.x, z: e.z }, list: Object.entries(e.ty).map(([type, n]) => ({ type, n })) } : null; };
// 12/25 JPjoy（⑫の廿四）：任務②の先駆けが本人でない兵の刃と弾で尽き、深手で寝た一人（alive のまま・狙えない）が残る間、敵のいない所で四十〜六十秒待たされ、そのあと一人も討たずに③へ進んだ。
//   本人が一人討つまで、先駆けは本人でない兵の刃と弾を受けない（③と同じ手・指示書「自分が1人倒すまで味方が全部倒さないように」）。
//   本人が倒した相手が深手で寝た時（討ち取りの知らせは三十〜五十秒後）も、倒したその時に数える。?k1225in3=0 で前
const K1225IN3 = !/[?&]k1225in3=0(&|$)/.test(globalThis.location?.search || '');

// 12/28 あいみ「チュートリアル途中で出てくるのおかしい」：出陣の前の心得と稽古（k1351_tutorial.js）が同じ事を教えるので、戦が始まってからの五枚の教えは出さない。?k1228oshie=0 で前
const NOTUT = typeof location !== 'undefined' && !/[?&]k1228oshie=0(&|$)/.test(location.search);
// K1756-75（12/29 b2）：文句「信長が戦場にいない・一喝も無い・十人討つと柴田勢が一度に崩れる・札に信長の名が無い」。?k1756b2=0 で前
const K1756B = !/[?&]k1756b2=0(&|$)/.test(globalThis.location?.search || '');
const NOBU_AT = { x: 40, z: 128 };
// 01/01 iMac JPjoy 三十五本目（自動の目 1/1「本来の場面との違い」根④ 信長を前へ）：一喝の十二秒後に信長が列の百m 後ろ（z=128）へ戻り、林勢・林美作守の段（140 秒〜終わり）は本人から 142〜155m 離れたままだった
//   （描かず一本・_k0101_nobu_mae.mjs）。四十五本目が引き取り：今の main では④⑤が 40〜70 秒に縮み、戦の大半は終の段（信長は動かない）なので終の段も本人の後ろへ。公記は「信長、林美作にかかり合ひ…つき臥せ」。④は本人の隊のすぐ後ろ、⑤は美作守の脇（本人から見て横・六m）へ馬を進める。刃は前のまま無し（討つのは本人）。?k0101nm=0 で前
const K0101NM = K1756B && !/[?&]k0101nm=0(&|$)/.test(globalThis.location?.search || '');
// 01/01 iMac JPjoy 四十九本目（K0101M5・⑤「佐久間隊の左で林美作守を討て」）：美作守は「目の前に湧かせない」共通の部品で 110〜170m 先の見えない所に組まれ、出た途端に印と的が付くので、
//   佐久間隊の左で待つ筈の本人が一人で迎えに出て、佐久間隊から 31〜113m・25m 内の味方 0〜3 人の所で囲まれて打ち合っていた（描かず 24 本：⑤の長さの真ん中 190 秒。短い 59・65 秒は佐久間隊のそばで出会った回）。
//   美作守が佐久間隊か本人の 45m 内へ歩いて来るまで（出てから六十秒まで）は、印を佐久間隊に置いたまま・美作守の組を的にしない。着いたら前の通り。佐久間隊の将が居ない時は前のまま。?k0101m5=0 で前
const K0101M5 = !/[?&]k0101m5=0(&|$)/.test(globalThis.location?.search || '');
const K0101SK = K1756B && !/[?&]k0101sk=0(&|$)/.test(globalThis.location?.search || '');   // 四十八本目：本人の隊（佐久間隊）の底と終の段の付き（下の sakumaTsuku12）
const K0101OK = K0101SK && !/[?&]k0101ok=0(&|$)/.test(globalThis.location?.search || '');   // 五十四本目：終の段で本人が新手を追って走ると隊が 30〜50m 遅れる → 遠い間だけ駆け足（下の sakumaTsuku12・紙 docs/specs/k0101_inou_okure.md）
const GOAL = {
  tut: '教えを見よう',
  m1: '右前の佐久間隊の白い円に入れ',
  m2: '佐久間隊の前で自分で敵を1人討て',
  m3: K1756B ? '信長の前で柴田勢を退かせよ' : '佐久間隊の前で柴田勢を退かせよ',
  m4: '佐久間隊のそばで自分で林勢を7人討て',
  m5: '佐久間隊の左で林美作守を討て',
  end: '佐久間隊の左で林美作守を討て',
};
const STEPS = ['m1', 'm2', 'm3', 'm4', 'm5'];
// K1254（12/20 クラウド・全戦の遊び）：戦の前の札（pre_info.js）が古い段の表（stages.js の inou＝新六を探せ で終わる十一段）を出し、戦の中の五つの任務と合わなかった。戦の前の札にもこの五つを渡す
export const K1212_PRE = () => (K1212 ? STEPS.map((k) => GOAL[k]) : null);
const K078 = !/[?&]k078=0(&|$)/.test(globalThis.location?.search || '');
// 12/27 天王寺の関所（稲生・数の出し方は docs/specs/k078_inou_gate_1227.md）：②は柴田勢が百四十m 先で立って待ち、④⑤は林勢が本人の隊だけを追って前の列の前に敵がいなかった。?k1227ig=0 で前
const K1227IG = !/[?&]k1227ig=0(&|$)/.test(globalThis.location?.search || '');
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const unitLive = (u) => u.alive && !u.gone;
const live = (g) => g && g.units.some(unitLive);
const foeOk = (u) => u?.alive && u.hp > 0 && !u.gone && !u.dying && !u.downed && !u.fleeing && !u.group?.routing && !u.group?.inouRetiring;
const NONE = Object.freeze([]), FIGHT_STEPS = ['m2', 'm3', 'm4', 'm5'];
const countGroup = (g) => { let n = 0; if (g) for (const u of g.units) if (foeOk(u)) n++; return n; };
const countIn = (list) => { let n = 0; for (const g of list || NONE) n += countGroup(g); return n; };
const ZAKO = { armor: 0x2e2822, hatColor: 0x1c1916, lace: 0x6a4a30, cloth: 0x7a5236 };
const HAYA = (l) => l.map((s) => ({ ...s, o: { ...ZAKO, flag: 'nobukatsu', ...(s.o || {}) } }));
const SHIBA = (l) => l.map((s) => ({ ...s, o: { armor: 0x1d1b19, hatColor: 0x161412, lace: 0x3a3430, flag: 'kari', flagShape: 1, ...(s.o || {}) } }));
const N = (n) => (isTouch ? Math.max(3, Math.round(n * 0.8)) : n);

const SAKUMA_AT = { x: 21, z: 137 };   // 始まり（13,146・北向き）から右斜め前（右上の札に隠れない近さ）
const SAKUMA_TARGET = Object.freeze({ pos: SAKUMA_AT, label: '佐久間隊' });
const RING_R = 5;

// ---- 画面の重ね札（教え・真ん中の一行） ----
const CSS = `
#k12tut{position:fixed;inset:0;z-index:9000;background:rgba(var(--iro-sumi-0-c,8,7,6),.42);font-family:inherit;color:var(--iro-washi,#f3ead6);touch-action:none;user-select:none;-webkit-user-select:none}
#k12tut .ln{position:absolute;left:50%;top:18%;transform:translateX(-50%);font-size:17px;line-height:1.5;background:rgba(var(--iro-sumi-0-c,10,9,7),.86);padding:10px 18px;border-radius:10px;white-space:nowrap;max-width:92vw}
#k12tut .nx{position:absolute;left:50%;bottom:calc(14% + env(safe-area-inset-bottom,0px));transform:translateX(-50%);min-width:132px;min-height:48px;font-size:17px;font-weight:700;border-radius:24px;border:2px solid var(--iro-washi,#f3ead6);background:var(--iro-shu-4,#9b2a1c);color:var(--iro-washi-0,#fff)}
#k12tut .dots{position:absolute;left:50%;bottom:calc(14% + 58px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);display:flex;gap:8px}
#k12tut .dots i{width:9px;height:9px;border-radius:50%;background:rgba(var(--iro-washi-c,243,234,214),.35)}#k12tut .dots i.on{background:var(--iro-washi,#f3ead6)}
#k12tut .stk{position:absolute;left:calc(max(28px,env(safe-area-inset-left,0px) + 20px));bottom:calc(28px + env(safe-area-inset-bottom,0px));width:132px;height:132px;border-radius:50%;border:3px solid rgba(var(--iro-washi-c,243,234,214),.8);background:rgba(var(--iro-washi-c,243,234,214),.12)}
#k12tut .stk b{position:absolute;left:41px;top:41px;width:50px;height:50px;border-radius:50%;background:var(--iro-washi,#f3ead6);animation:k12stk 2.4s linear infinite}
@keyframes k12stk{0%{transform:translate(0,-38px)}25%{transform:translate(38px,0)}50%{transform:translate(0,38px)}75%{transform:translate(-38px,0)}100%{transform:translate(0,-38px)}}
#k12tut .drag{position:absolute;right:8%;top:30%;width:34%;height:44%;border:3px dashed rgba(var(--iro-washi-c,243,234,214),.75);border-radius:16px}
#k12tut .drag svg{position:absolute;inset:0;width:100%;height:100%}
#k12tut .drag .fg{position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-17px;border-radius:50%;background:rgba(var(--iro-washi-c,243,234,214),.9);animation:k12drag 3.2s ease-in-out infinite}
@keyframes k12drag{0%,100%{transform:translate(0,0)}20%{transform:translate(-60px,0)}40%{transform:translate(60px,0)}60%{transform:translate(0,-50px)}80%{transform:translate(0,50px)}}
#k12tut .glow{position:absolute;border-radius:12px;border:4px solid var(--iro-kin-2,#ffd76a);box-shadow:0 0 18px 6px rgba(var(--iro-kin-2-c,255,215,106),.75);animation:k12glow 1s ease-in-out infinite alternate}
@keyframes k12glow{from{opacity:.55}to{opacity:1}}
#k12tut .key{position:absolute;font-size:22px;font-weight:700;background:var(--iro-washi,#f3ead6);color:var(--iro-sumi-2,#1a1714);border-radius:8px;padding:6px 14px}
#k12tut .foe{position:absolute;left:50%;top:38%;transform:translateX(-50%);display:flex;gap:56px;align-items:flex-end}
#k12tut .foe div{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:16px}
#k12tut .foe svg{width:46px;height:96px}
#k12tut .win{position:absolute;left:50%;top:36%;transform:translateX(-50%);display:flex;gap:10px}
#k12tut .win i{width:34px;height:34px;border-radius:50%;border:3px solid var(--iro-washi,#f3ead6);display:flex;align-items:center;justify-content:center;font-style:normal;font-size:20px;color:var(--iro-kin-2,#ffd76a)}
#k12toast{position:fixed;left:50%;top:34%;transform:translateX(-50%);z-index:8000;pointer-events:none;font-size:20px;font-weight:700;color:var(--iro-washi-0,#fff);background:rgba(var(--iro-sumi-0-c,10,9,7),.78);padding:10px 22px;border-radius:12px;white-space:nowrap;transition:opacity .5s}
#k12toast .ok{color:var(--iro-kin-2,#ffd76a);margin-right:8px}
@media (prefers-reduced-motion: reduce){#k12tut *{animation:none!important}}
`;
function css() { if (!document.getElementById('k12css')) { const s = document.createElement('style'); s.id = 'k12css'; s.textContent = CSS; document.head.appendChild(s); } }
const FOE_SVG = '<svg viewBox="0 0 46 96"><path d="M13 4h20l-10 14z" fill="var(--iro-shu,#d8261c)" stroke="var(--iro-washi-0,#fff)" stroke-width="2"/><circle cx="23" cy="34" r="7" fill="var(--iro-sumi-3,#2e2822)"/><path d="M12 44h22l3 30h-8l-1 20h-10l-1-20h-8z" fill="var(--iro-sumi-3,#2e2822)"/></svg>';
function toast(rt, text, sec = 2.6) {
  if (typeof document === 'undefined') return;
  css();
  let el = document.getElementById('k12toast');
  if (!el) { el = document.createElement('div'); el.id = 'k12toast'; document.body.appendChild(el); }
  el.innerHTML = `<span class="ok">✓</span>${text}`; el.style.opacity = '1'; el.hidden = false;
  clearTimeout(el._t); el._t = setTimeout(() => { el.style.opacity = '0'; el._t = setTimeout(() => { el.hidden = true; }, 600); }, sec * 1000);
  rt.flags.k12toastText = text;
}
function rectOf(id) { const e = document.getElementById(id); if (!e || e.hidden || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return r.width ? r : null; }

// 教えの五枚。①スティック ②見回す ③視点と一時停止 ④赤い印と名 ⑤勝ち
function tutPage(i, touch) {
  if (i === 0) return touch ? { ln: '左の丸で歩く。大きく倒すと走る', html: '<div class="stk"><b></b></div>' }
    : { ln: 'ダブリュー・エー・エス・ディーで歩く。シフトで走る', html: '<div class="key" style="left:14%;bottom:46%">ダブリュー・エー・エス・ディー</div><div class="key" style="left:14%;bottom:34%">シフト</div>' };
  if (i === 1) return touch ? { ln: '右の空いた所をなぞると見回せる', html: '<div class="drag"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M50 14v72M14 50h72" stroke="var(--iro-washi,#f3ead6)" stroke-width="1.4" fill="none"/><path d="M50 8l-5 8h10zM50 92l-5-8h10zM8 50l8-5v10zM92 50l-8-5v10z" fill="var(--iro-washi,#f3ead6)"/></svg><span class="fg"></span></div>' }
    : { ln: 'マウスを動かすと見回せる', html: '<div class="drag"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M50 14v72M14 50h72" stroke="var(--iro-washi,#f3ead6)" stroke-width="1.4" fill="none"/><path d="M50 8l-5 8h10zM50 92l-5-8h10zM8 50l8-5v10zM92 50l-8-5v10z" fill="var(--iro-washi,#f3ead6)"/></svg><span class="fg"></span></div>' };
  if (i === 2) {
    if (k1438Flag()) {   // K1438：視点の切り替えは無い
      if (!touch) return { ln: 'エスケープで一時停止', html: '<div class="key" style="left:46%;top:42%">エスケープ</div>' };
      const r = rectOf('tc-pause'); return { ln: '光る丸で一時停止', html: r ? `<div class="glow" style="left:${r.left - 6}px;top:${r.top - 6}px;width:${r.width + 12}px;height:${r.height + 12}px"></div>` : '' };
    }
    if (!touch) return { ln: 'ブイで視点を切り替え。エスケープで一時停止', html: '<div class="key" style="left:40%;top:42%">ブイ</div><div class="key" style="left:52%;top:42%">エスケープ</div>' };
    let html = '';
    for (const id of ['tc-view', 'tc-pause']) { const r = rectOf(id); if (r) html += `<div class="glow" style="left:${r.left - 6}px;top:${r.top - 6}px;width:${r.width + 12}px;height:${r.height + 12}px"></div>`; }
    return { ln: '光る丸で、視点の切り替えと一時停止', html };
  }
  if (i === 3) return { ln: '赤い印が敵。名のある武将は名前が出る', html: `<div class="foe"><div>${FOE_SVG}</div><div><span>林美作守</span>${FOE_SVG}</div></div>` };
  return { ln: '任務を死なずに全部果たすと勝ち', html: '<div class="win"><i>✓</i><i>✓</i><i>✓</i><i>✓</i><i>✓</i></div>' };
}
function showTut(rt, done) {
  css();
  const touch = isTouch && !document.documentElement.classList.contains('pc-used');
  const el = document.createElement('div'); el.id = 'k12tut'; el.setAttribute('role', 'dialog');
  let i = 0;
  const draw = () => {
    const p = tutPage(i, touch);
    el.innerHTML = `${p.html}<div class="ln">${p.ln}</div><div class="dots">${[0, 1, 2, 3, 4].map((k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div><button type="button" class="nx">${i === 4 ? '始める' : '次へ'}</button>`;
    el.querySelector('.nx').addEventListener('click', (e) => { e.stopPropagation(); if (++i > 4) { el.remove(); done(); } else draw(); });
  };
  for (const ev of ['pointerdown', 'touchstart', 'mousedown', 'wheel']) el.addEventListener(ev, (e) => { if (!e.target.closest?.('.nx')) { e.stopPropagation(); } }, { passive: true });
  draw();
  document.body.appendChild(el);
  return el;
}

// ---- 地面の白い太い円（佐久間隊の入る所） ----
function makeRing(rt, at) {
  const geo = new THREE.RingGeometry(RING_R - 0.55, RING_R, 48);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, fog: false });
  const m = new THREE.Mesh(geo, mat);
  m.position.set(at.x, rt.world.heightAt(at.x, at.z) + 0.12, at.z);
  m.renderOrder = 2;
  rt.scene.add(m);
  return m;
}
// 本人の刃で命を減らした敵の▼を一度だけ大きくし、討った敵の▼は倒れ際に短く残す（大きさと消し方は field_signs.js）。
// 戦の軍勢にだけ包む。毎コマは何も作らない。
export function hitSigns(rt) {
  const damage = rt.army.damage;
  rt.army.damage = function (t, amount, src) {
    const hp = t?.hp, result = damage.apply(this, arguments);
    if (t && src?.isPlayer && t.team !== src.team && t.hp < hp) {
      const down = !t.alive || t.dying || t.hp <= 0 || t.downed || t.woundOut || t.rearWound;
      t.inouHitUntil = down ? 0 : rt.t + 0.9;
      if (down) t.inouDefeatUntil = rt.t + 1.2;
    }
    return result;
  };
}
// 印の付いた組（k12mine）は、本人でない兵の刃・弾・矢を受けない。弾だけの守り（gunGuard）では味方の弓と頭への一発が通ったので、傷の入口で止める。
export function ownFoes(rt) {
  const damage = rt.army.damage;
  rt.army.damage = function (t, amount, src) {
    if (t?.group?.k12mine && !src?.isPlayer) return;
    return damage.apply(this, arguments);
  };
}
function dropRing(rt, F) { if (!F.k12ring) return; rt.scene.remove(F.k12ring); F.k12ring.geometry.dispose(); F.k12ring.material.dispose(); F.k12ring = null; }

// 主人公以外の兵を止める・動かす（教えの間）
function freeze(rt, on) {
  for (const g of rt.army.groups) {
    if (g.isPlayerSquad) continue;
    if (on) { g._k12o = { noAI: g.noAI, order: g.order }; g.noAI = true; g.order = 'hold'; }
    else if (g._k12o) { g.noAI = g._k12o.noAI; g.order = g._k12o.order; g._k12o = null; }
  }
}

const K080FLAG = typeof location !== 'undefined' && /[?&]k080flag=1(&|$)/.test(location.search);
export function applyK1212(ino, H) {
  if (!K1212) return;
  const base = { setup: ino.setup, update: ino.update, onKill: ino.onKill, botBrain: ino.botBrain };
  const P0 = { x: 12, z: 136 };
  Object.assign(ino, {
    noHorse: true, noGuardBtn: true, pauseTurnPractice: false,
    enemyTriangleSigns: true,
    inouReactSigns: K1225IN2,
    // K080（kaito 11/3「林美作守の札が二つ＋印が三つ」）：⑤で美作守を指す札は名と赤い▼だけ。行き先の旗の箱を重ねない（根白坂と同じ旗。?k080flag=1 で前）
    goalEnemyNoFlag: !K080FLAG,
    // 2：全ての敵兵に赤い印（見える所・七十m 内）
    enemySignVisible(rt, u) {
      // 本人が倒した敵の頭上の▼は、倒れ際の短い間だけ残す（field_signs の inouDefeatUntil）
      if (K1225IN2 && u?.inouDefeatUntil > rt.t && !u.gone) { const q = rt.player.u.pos; return (u.pos.x - q.x) ** 2 + (u.pos.z - q.z) ** 2 < 4900; }
      if (!u?.alive || u.hp <= 0 || u.gone || u.dying || u.downed || u.camHidden || !u.mesh || u.mesh.visible === false) return false;
      const p = rt.player.u.pos; return (u.pos.x - p.x) ** 2 + (u.pos.z - p.z) ** 2 < 4900;
    },
    speechAllowed: () => false,   // 5：白い吹き出しは出さない
    introText: () => '弘治二年八月二十四日、昼。信長と弟の信勝が争っている。柴田勝家と林美作守は信勝方だ。信長方の足軽として佐久間隊に加われ。',
    nameFamous: ['林美作守', '柴田勝家', '佐久間隊', ...(K1756B ? ['織田信長'] : [])],
    hideNameTag: (u) => !['林美作守', '柴田勝家', '佐久間隊', ...(K1756B ? ['織田信長'] : [])].includes(u.name),
    checkpointStep: () => -1,
    // 8：処理落ち→敵の総数を前の 2/3（山 336→210 まで）、味方を前の 1/2（山 283→130 まで）。布陣図の左右の備（fujin_place.js）はこの数の内でだけ立てる
    // 12/15 kaito「敵の布陣が見えない」：数の枠で取り置いた行も、持ち場に軽い描き（fujin_light.js）で見せる（本物は枠が空けば立つ）
    fujinHoldLight: true,
    fujinRowHold(rt, r) {
      const F = rt.flags;
      if (F.k12cntT !== rt.t) {
        F.k12cntT = rt.t; let a = 0, e = 0;
        for (const u of rt.army.units) if (u.alive && !u.gone) { if (u.team === 0) a++; else e++; }
        F.k12cntA = a; F.k12cntE = e;
      }
      // 林美作守・柴田勝家は任務の本人だけ（⑤の前に布陣の行の代わりの名で二人目を出さない）
      if (r.leaders?.some((n) => n === '林美作守' || n === '柴田勝家')) r.leaders = r.leaders.filter((n) => n !== '林美作守' && n !== '柴田勝家');
      if (r.standIn === '林美作守' || r.standIn === '柴田勝家') r.standIn = null;
      if (K0102SH) { if (F.k12okT !== rt.t) { F.k12okT = rt.t; (F.k12ok ||= new Set()).clear(); } if (F.k12ok.has(r)) return false; }
      const add = Math.min(r.count || 44, r.blockMax || 44, 44), room = r.side ? 210 - F.k12cntE : 130 - F.k12cntA;
      if (room < add) return true;
      // 同じコマに続けて立つ行も、立てた分を数に入れて見る
      if (r.side) F.k12cntE += add; else F.k12cntA += add; if (K0102SH) F.k12ok.add(r);
      return false;
    },
    // 両軍の人数：七百と千七百を、今の本物の兵の残りの割合で示す
    force(rt) {
      // 12/25 テスターA5 の直しは ?try=1 の裏（?k1444a5=0 で前）
      const A5 = !(globalThis.window?.__k71off?.('k1444a5') ?? true);
      const F = rt.flags, o = F.k12force || (F.k12force = { a: 700, a0: 700, b: 1700, b0: 1700 });
      if (!F.allAlly) return o;
      const a = H.aliveIn(F.allAlly), e = countIn(F.shiba) + countIn(F.k12haya) + countGroup(F.hayaBoss) + countGroup(F.k12front);
      F.k12e0 = Math.max(F.k12e0 || 0, e);
      o.a = Math.max(0, Math.round(700 * a / (F.allAllyN || 1) / 10) * 10);
      // K1441（12/24・友達の声 4「敵の数が戻った」）：④で林勢の新手が立つたびに敵の数が増え直していた。一度減った数は戻さない（?k1441=0 で前）
      const nb = Math.max(0, Math.round(1700 * e / (F.k12e0 || 1) / 10) * 10);
      o.b = K1441 && F.k12bSeen ? Math.min(o.b, nb) : nb; F.k12bSeen = true;
      // 12/25 テスターA5：林勢が引いて 0 になると、上の「戻さない」で後から出る林美作守の組が数に戻れず「敵 0人」のまま討てと出た。終わるまでは美作守の組（出る前は五人）より下げない
      if (A5 && F.ph !== 'end') o.b = Math.max(o.b, F.ph === 'm5' && F.hayaBoss ? countGroup(F.hayaBoss) : 5);
      return o;
    },
    missionHeading(rt) { return GOAL[rt.flags.ph] || GOAL.m1; },
    missionProgress(rt) {
      const F = rt.flags;
      if (F.ph === 'm3') { const n = countIn(F.shibaLines); return K1225IN1 && n <= F.k12goal3 && F.k12pk <= F.k12pk3 ? '柴田勢を自分で1人倒せ' : `残り${n}人・${F.k12goal3}人以下に減らせ`; }
      if (F.ph === 'm4') return `${Math.min(7, F.k12pk4 || 0)}／7`;
      return '';
    },
    missionSignTarget(rt, range = 40) {
      const F = rt.flags, yoru = F.ph === 'm5' && F.k12bossYoru, single = F.ph === 'm2' ? F.k12front : F.ph === 'm5' && !yoru ? F.hayaBoss : null;
      const list = F.ph === 'm3' ? F.shibaLines : F.ph === 'm4' ? F.k12haya : null;
      if (!list && F.ph !== 'm2' && F.ph !== 'm5') return null;
      // ④ は近くの敵なら誰でも（林勢が尽きても、目の前の敵を指す）
      if (F.ph === 'm4' && range <= 14) { const e = rt.army.nearestEnemy?.(rt.player.u, range, foeOk); if (e) return e; }
      if (F.ph === 'm5' && !yoru && foeOk(F.hayaBossU)) return F.hayaBossU;
      // 同じコマのピン・頭上印・案内で、同じ隊を何度も探さない。
      // 距離の上限は最後に当て、呼び出しごとの範囲と同距離の選び順を保つ。
      const P = rt.player.u.pos, c = F.k12target || (F.k12target = {});
      if (c.t !== rt.t || c.ph !== F.ph || c.list !== list || c.single !== single || c.x !== P.x || c.z !== P.z || c.unit && !foeOk(c.unit)) {
        let best = null, bd = Infinity;
        for (let i = 0, n = list ? list.length : 1; i < n; i++) {
          const g = list ? list[i] : single;
          if (g) for (const u of g.units) { if (!foeOk(u)) continue; const d = (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2; if (d < bd) { bd = d; best = u; } }
        }
        c.t = rt.t; c.ph = F.ph; c.list = list; c.single = single; c.x = P.x; c.z = P.z; c.unit = best; c.d2 = bd;
      }
      return c.d2 < range * range ? c.unit : null;
    },
    missionPin(rt) {
      const t = this.pinTarget(rt);
      return t ? H.pinTo(rt, t.pos, t.label, t.enemy || t.unit || null) : H.pinTo(rt, null);
    },
    pinTarget(rt) {
      const F = rt.flags, S = F.sakumaU;
      if (F.ph === 'm1') return SAKUMA_TARGET;
      if (F.ph === 'tut' || F.ph === 'end') return null;
      // 12/20 全戦の改善候補（稲生 1:45）：④で佐久間隊の印に着くと、林勢が六十m の外にいて印が佐久間隊のまま六秒なにも起きなかった。
      //   ④も⑤と同じく、遠くても一番近い林勢へ印を移す（残りの数は任務の札の 0／7 のまま。?k1220pin=old で前）
      const far = F.ph === 'm5' || (F.ph === 'm4' && K1220PIN) || (F.ph === 'm3' && F.k12hold);   // ③の F.k12hold は味方の刃から残している間だけ（それより前に遠くを指すと、味方の列を離れて一人で敵中へ行ってしまう）
      const e = this.missionSignTarget(rt, far ? Infinity : 60);
      if (!e && !S?.alive) return null;
      const target = F.k12pin || (F.k12pin = {});
      target.pos = e ? e.pos : S.pos; target.label = e ? '' : '佐久間隊';
      target.enemy = e || null; target.unit = e ? null : S;
      return target;
    },

    setup(rt) {
      const F = rt.flags, W = rt.world;
      H.common(rt);
      F.groups = []; F.ph = 'tut'; F.phT = 0; F.dinT = 2; F.inLine = 0; F.lineT = 0;
      F.k12 = true; F.k12pk = 0;
      if (K1225IN2) hitSigns(rt);
      if (K1225IN3) ownFoes(rt);
      // ① 佐久間隊（十人ほど）：右斜め前・頭上に「佐久間隊」・足もとに白い太い円。果たすまで動かさない
      F.sakuma = allyGroup(rt, { name: '佐久間隊', fullStrength: true, anchor: { ...SAKUMA_AT }, facing: Math.PI, width: 4, aggro: 0, speed: 2.8, noAI: true, noRout: true, order: 'hold', formation: 'line', dmgMult: 0.5, defMult: 1.3, fixed: true },
        [{ type: 'samurai', n: 1, o: { name: '佐久間隊', invuln: true, keep: true, horse: false } }, { type: 'ashigaru', n: 8, o: { flagScale: 1 } }, { type: 'ashigaru', n: 1, o: { flagScale: 2 } }]);
      F.sakumaU = F.sakuma.units[0]; F.lead = F.sakumaU; F.kumiLeader = F.sakumaU;
      F.k12ring = makeRing(rt, SAKUMA_AT);
      // 信長は列の後ろに旗本と立つ（布陣図 docs/fujin/inou.md の「旗本・列の後ろ」）。③で列のすぐ後ろへ馬を進め、④の一喝の時に前へ出る
      if (K1756B) {
        F.k12nobu = allyGroup(rt, { name: '信長の旗本', fullStrength: true, anchor: { ...NOBU_AT }, facing: Math.PI, width: 3, aggro: 0, speed: 3.4, noAI: true, noRout: true, order: 'hold', formation: 'line', dmgMult: 0, defMult: 2, fixed: true },
          [{ type: 'busho', n: 1, o: { name: '織田信長', invuln: true, keep: true, horse: true } }, { type: 'samurai', n: 2, o: { invuln: true, flagScale: 1 } }]);
        if (F.k12nobu) for (const u of F.k12nobu.units) { u.keepReal = true; u.noTarget = true; }   // 敵に狙わせない（信長が的になると本人の受ける傷が減り、稲生が易しくなる・K1497）
      }
      // 左右の味方の備（K781：見渡した左右にも軍勢）。前の味方の半分より少なく
      // K078（12/27）：組を 8m おきに詰め、佐久間隊（③で x=14）を真ん中に一本の戦線にする（14〜48m おきで散らばって見えた。docs/specs/k078_inou_1227.md。?k078=0 で前）
      F.van = (K078 ? [[-2, 104], [6, 108], [22, 106], [30, 100]] : [[-22, 104], [-6, 108], [42, 106], [56, 100]]).map(([x, z]) => allyGroup(rt, { name: '味方の足軽', fullStrength: true, anchor: { x, z }, facing: Math.PI, width: 5, aggro: 0, speed: 2.8, noAI: true, noRout: true, order: 'hold', formation: 'line', dmgMult: 0.45, defMult: K1227IG ? 4 : 1.2, fixed: true },
        [{ type: 'ashigaru', n: N(K1227IG ? 15 : 11), o: { flagScale: 1 } }, { type: 'samurai', n: 1 }]));
      F.allAlly = [F.sakuma, ...F.van];
      F.allAllyN = H.aliveIn(F.allAlly);
      // 柴田勢（北の奥）：③で寄せる
      F.shibaLines = (K078 ? [-6, 2, 10, 18, 26, 34] : [-26, -12, 2, 16, 30, 44]).map((x, i) => {
        const g = enemyGroup(rt, { faction: 'nobukatsu', name: '柴田勢', anchor: { x, z: (K1227IG ? -16 : -40) - (i % 2) * 3 }, facing: 0, fleeDir: { x: 0, z: -1 }, width: 6, noRout: true, noAI: true, formation: 'line', morale: 100, dmgMult: K1227IG ? 0.25 : 0.45, defMult: 2.4, order: 'hold', aggro: 0, speed: 2.6, fixed: true },
          SHIBA([{ type: 'ashigaru', n: N(11) }, { type: 'ashigaru', n: 2, o: { flagScale: 1 } }, { type: 'samurai', n: 1 }]));
        if (g) { g.fire = false; F.groups.push(g); }
        return g;
      }).filter(Boolean);
      F.shibaG = enemyGroup(rt, { faction: 'nobukatsu', name: '柴田勝家', anchor: { x: 8, z: K1227IG ? -34 : -58 }, facing: 0, fleeDir: { x: 0, z: -1 }, width: 3, noRout: true, noAI: true, order: 'hold', aggro: 0, morale: 100, fixed: true },
        SHIBA([{ type: 'busho', n: 1, o: { name: '柴田勝家', invuln: true, keep: true, horse: false } }, { type: 'samurai', n: 4, o: { invuln: true } }]));
      F.shibaU = F.shibaG.units.find((u) => u.name === '柴田勝家');
      F.groups.push(F.shibaG);
      F.k12flagS = nobori(W, 10, K1227IG ? -36 : -60, 'kari', 7.5); rt.scene.add(F.k12flagS);
      F.shiba = [...F.shibaLines, F.shibaG];
      F.k12haya = [];
      for (const g of [...F.allAlly, ...F.shiba]) for (const u of g.units) u.keepReal = true;
      rt.obj('main', GOAL.tut, 'main');
    },

    go12(rt, ph) {
      const F = rt.flags;
      if (F.ph === ph) return;
      F.ph = ph; F.phT = rt.t;
      rt.obj('main', GOAL[ph] || GOAL.m5, 'main');
    },
    // 教えが済んだら兵が動き出し、最初の任務
    tutDone(rt) {
      const F = rt.flags;
      if (F.ph !== 'tut') return;
      freeze(rt, false);
      this.go12(rt, 'm1');
      // 柴田勢は①②のうちに田の向こうまで押し出す（待つ間も目の前に千の敵が寄せて来る）。斬り合うのは③から
      if (K1227IG) { F.shibaLines.forEach((g, i) => H.moveG(g, { x: g.anchor.x, z: 4 + (i % 2) * 2 }, 3.2, 'hold')); H.moveG(F.shibaG, { x: 8, z: -14 }, 3.2, 'hold'); }
    },
    // ① → ②：隊が前へ。前から敵の小隊四〜六人
    // re＝途中から続ける時（記録の備。null は先駆けを討ち尽くした後）
    m2(rt, re) {
      const F = rt.flags;
      dropRing(rt, F);
      if (re === undefined) toast(rt, '隊から離れず戦え');
      this.go12(rt, 'm2');
      H.moveG(F.sakuma, { x: 16, z: 92 }, 2.8, 'hold');
      if (K1756B && live(F.k12nobu)) H.moveG(F.k12nobu, { x: 40, z: 76 }, 4, 'hold');
      for (const g of F.van) H.moveG(g, { x: g.anchor.x, z: 84 }, 2.6, 'hold');
      // 12/15 14 UTC クラウドわ（重さ）：五人を一コマで組むと稲生の 1.6秒で 53〜61ms（D.m2 28〜29ms）。一コマ二人ずつ組む（queue 'rest'・数と並びは同じ・
      //   そろった時に keepReal・?apx k1215inou=0 で前）。そろうまでの三コマは「m2 から八秒」の待ちの内で、先駆けの討ち尽くしとは取り違えない
      const k12q = re === undefined && globalThis.__apx?.k1215inou !== 0 ? 'rest' : undefined;
      F.k12front = re === null ? null : enemyGroup(rt, { faction: 'nobukatsu', name: '林の先駆け', anchor: re?.at || { x: 16, z: 52 }, facing: 0, fleeDir: { x: 0, z: -1 }, width: 3, noRout: true, noAI: true, order: 'move', dest: { x: 16, z: 84 }, aggro: 0, speed: 2.8, dmgMult: 0.3, morale: 80, fixed: true, k712here: true, queue: k12q, onFull: k12q ? (q) => { for (const u of q.units) u.keepReal = true; } : undefined },
        HAYA(re?.list || [{ type: 'ashigaru', n: 4 }, { type: 'samurai', n: 1 }]));
      if (F.k12front) {
        F.groups.push(F.k12front);
        for (const u of F.k12front.units) u.keepReal = true;
        F.k12front.onArrive = (q) => H.fight(q, 16);
        if (K1225IN3) F.k12front.k12mine = true;
      }
      // 自分が一人倒すまで、味方は斬っても倒しきらない
      for (const g of F.allAlly) { g._k12dm = g.dmgMult; g.dmgMult = 0.02; }
      rt.after(6, () => { if (F.ph === 'm2') H.fight(F.sakuma, 12); });
    },
    // ② → ③：隊は進み続け、柴田勢とぶつかる
    m3(rt) {
      const F = rt.flags;
      for (const g of F.allAlly) if (g._k12dm != null) { g.dmgMult = g._k12dm; g._k12dm = null; }
      this.go12(rt, 'm3');
      if (F.k12front) F.k12front.k12mine = false;
      for (const g of F.allAlly) { g._k12dm = g.dmgMult; g.dmgMult = 0.12; }   // 柴田勢とは押し合いが二分ほど続く
      F.k12pk3 = F.k12pk; F.k12hold = false;
      F.k12n3 = countIn(F.shibaLines); F.k12goal3 = Math.ceil(F.k12n3 * 0.75);
      H.moveG(F.sakuma, { x: 14, z: 44 }, 3, 'attack');
      for (const g of F.van) H.moveG(g, { x: g.anchor.x, z: 40 }, 3, 'attack');
      F.shibaLines.forEach((g, i) => H.moveG(g, { x: g.anchor.x, z: 30 + (i % 2) * 2 }, 2.8, 'attack'));
      H.moveG(F.shibaG, { x: 8, z: 4 }, 2.4, 'hold');
      if (K1756B && live(F.k12nobu)) H.moveG(F.k12nobu, { x: 34, z: 40 }, 4, 'hold');
      
      rt.army.play?.('toki', { x: 12, z: 30 }, 1.3);
      // 林勢は③のうちに戦場の端から歩いて来る（突然は湧かせない・spawn_hide の決まり）。④の始まりに前の列へ着く
      if (K1227IG) rt.after(6, () => { if (F.ph === 'm3') this.hayaWave(rt, 4); });
    },
    // ③ → ④：柴田は本当に逃げて地図から消える。殿の林勢が隊の左から
    m4(rt) {
      const F = rt.flags;
      toast(rt, K1756B && live(F.k12nobu) ? '信長の大音声に柴田勢が崩れた' : '柴田勝家が退き始めた');
      for (const g of F.allAlly) if (g._k12dm != null) { g.dmgMult = g._k12dm; g._k12dm = null; }
      const rout = (g) => { if (live(g)) { H.retireG(g, { x: g.center().x, z: -160 }, 3.4); g.routing = true; } };
      if (K1756B && live(F.k12nobu)) {
        // 信長が本人の見ている側へ馬を進め、太鼓と大音声。主の声に近い列から順に背を向ける（一度に千が消えない）
        const P = rt.player.u.pos, e = rt.camera?.matrixWorld.elements || [0, 0, 0, 0, 0, 0, 0, 0, 1], L = Math.hypot(e[8], e[10]) || 1, fx = -e[8] / L, fz = -e[10] / L;
        const to = { x: Math.max(-60, Math.min(60, P.x + fx * 10 - fz * 3)), z: Math.max(-130, Math.min(140, P.z + fz * 10 + fx * 3)) };
        H.moveG(F.k12nobu, to, 7, 'hold');
        sfx('taiko', 1);
        rt.after(2.6, () => { if (!rt.over && live(F.k12nobu)) rt.army.play('eshout', F.k12nobu.center(), 1.8); });
        const order = F.shiba.filter(live).sort((a, b) => near(a.center(), P) - near(b.center(), P));
        order.forEach((g, i) => rt.after(3 + i * 0.7, () => rout(g)));
        // 一喝の後は列の後ろへ戻る（林勢との戦いは佐久間隊と本人の働き）
        if (!K0101NM) rt.after(12, () => { if (!rt.over && live(F.k12nobu)) H.moveG(F.k12nobu, NOBU_AT, 3.4, 'hold'); });
      } else for (const g of F.shiba) rout(g);
      this.go12(rt, 'm4');
      F.k12pk4 = 0;
      if (K1227IG) for (const g of F.van) if (live(g)) H.fight(g, 20);   // 前の列も林勢を迎え討つ
      if (!K1227IG || countIn(F.k12haya) < 24) this.hayaWave(rt, K1227IG ? 4 : 3);
      F.k12allyDm4 = true;
      for (const g of F.allAlly) { g._k12dm = g.dmgMult; g.dmgMult = 0.1; }
    },
    // line＝本人の隊でなく前の列へ向ける組の数え始め
    hayaWave(rt, k, line = 0) {
      const F = rt.flags, S = F.sakuma.center(), vans = K1227IG ? F.van.filter(live) : [];
      if (vans.length) {   // 一組は本人の隊へ、残りは前の列の各組へ（林勢は一本の戦線でぶつかる）
        for (let i = line; i < line + k; i++) {
          const t = i % (vans.length + 1) === 0 ? S : vans[(i - 1) % (vans.length + 1)].center();
          this.hayaGroup(rt, { x: Math.max(-70, t.x - 34), z: t.z - 6 - (i % 3) * 3 }, { x: t.x - 3, z: t.z - 2 }, [{ type: 'ashigaru', n: N(11), o: { flagScale: 1 } }, { type: 'samurai', n: 1 }]);
        }
        return;
      }
      for (let i = 0; i < k; i++) {
        const z = S.z - 8 + i * 8;
        this.hayaGroup(rt, { x: Math.max(-70, S.x - 52), z }, { x: S.x - 4, z }, [{ type: 'ashigaru', n: 6, o: { flagScale: 1 } }, { type: 'samurai', n: 1 }]);
      }
    },
    hayaGroup(rt, anchor, dest, list) {
      const F = rt.flags;
      const g = enemyGroup(rt, { faction: 'nobukatsu', name: '林勢', anchor, facing: Math.PI / 2, fleeDir: { x: -1, z: 0 }, width: 4, noRout: true, noAI: false, formation: 'line', morale: 90, dmgMult: K1227IG ? 0.15 : 0.35, defMult: 2, order: 'attack', k781solo: K1227IG, aggro: 16, seekRange: 40, speed: 3, dest, fixed: true, k712here: true, capSeat: DEBAN ? list.reduce((n, sp) => n + (sp.n ?? 1), 0) : 0, capOver: DEBAN ? 16 : 0 },
        HAYA(list));
      if (!g) return;
      for (const u of g.units) u.keepReal = true;
      debanAto(rt, g, HAYA(list), { x: -1, z: 0 }, { done: (us) => { for (const u of us || []) u.keepReal = true; }, gap: 3, times: 6 });   // 1/02 競4-2b：柴田勢が退く間に立つので席が一杯で 8→2 人に削られていた（?k0102db=0 で前）
      F.k12haya.push(g); F.groups.push(g);
    },
    // ④ → ⑤：林美作守を初めて出す（隊の左・名前つき・側近四人）
    m5(rt) {
      const F = rt.flags;
      // 果たした時、隊の周りに敵はいない
      // 本人の隊の周りの林勢は退く。前の列と斬り合っている組は戦い続ける（刃は弱いまま）
      const S0 = F.sakuma.center();
      for (const g of F.k12haya) if (live(g) && (!K1227IG || near(g.center(), S0) < 34)) { H.retireG(g, { x: -90, z: g.center().z }, 3.6); g.routing = true; }
      for (const g of F.allAlly) if (g._k12dm != null) { g.dmgMult = g._k12dm; g._k12dm = null; }
      if (K1227IG) for (const g of F.van) { g._k12dm = g.dmgMult; g.dmgMult = 0.1; }
      toast(rt, '林勢を退けた');
      this.go12(rt, 'm5');
      const S = F.sakuma.center();
      rt.after(3, () => this.bossIn(rt, { x: Math.max(-68, S.x - 40), z: S.z - 6 }, { x: S.x - 8, z: S.z }, [{ type: 'samurai', n: 4 }]));
    },
    // 林美作守と側近
    bossIn(rt, anchor, dest, guard) {
      const F = rt.flags;
      if (F.ph !== 'm5' || rt.over) return;
      F.hayaBoss = enemyGroup(rt, { faction: 'nobukatsu', name: '林美作守', anchor, facing: Math.PI / 2, fleeDir: { x: -1, z: -1 }, width: 3, noRout: true, noAI: false, order: 'attack', aggro: 14, seekRange: 40, morale: 100, dest, speed: 2.6, fixed: true, k712here: true },
        HAYA([{ type: 'busho', n: 1, o: { name: '林美作守', keep: true, horse: false } }, ...guard]));
      if (!F.hayaBoss) return;
      F.groups.push(F.hayaBoss);
      F.hayaBossU = F.hayaBoss.units.find((u) => u.name === '林美作守');
      // 7：雑兵より強いまま、攻め続ければちゃんと死ぬ（討たれない印・手傷の筋書きを外す）
      const B = F.hayaBossU;
      if (B) { B.invuln = false; B.mustLive = false; B.onWound = null; B.maxHp = B.hp = Math.min(B.maxHp || 200, Math.max(120, (rt.player.u.dmg || 20) * 9)); B.defMult = 1; }
      for (const u of F.hayaBoss.units) u.keepReal = true;
      if (K0101M5 && F.sakumaU?.alive) { F.k12bossYoru = rt.t; for (const u of F.hayaBoss.units) u.noTarget = true; }
      F.k12flagH = nobori(rt.world, B.pos.x + 2, B.pos.z - 2, 'nobukatsu', 7.5); rt.scene.add(F.k12flagH);
      H.fight(F.sakuma, 14); for (const g of F.van) if (live(g)) H.fight(g, 12);
    },
    // 途中から続ける（battle_checkpoint.js が記録の flags を戻した直後に一度）：今の任務へ入る手を走らせる。討った数は戻さない。
    //   途中で出る敵は記録の居た所と数で出す。返すのは、続けた後の詰めから外す備の印
    afterStartResume(rt, cp) {
      const F = rt.flags, ph = F.ph;
      if (!TSUZUKI || !F.k12) return null;
      if (ph === 'tut') { F.k12tutOn = false; return null; }   // 教えの途中で閉じた：もう一度教えから
      rt.obj('main', GOAL[ph] || GOAL.m5, 'main');
      const step = STEPS.indexOf(ph);
      if (step < 1) return null;
      dropRing(rt, F);
      if (ph === 'm2') { this.m2(rt, savedOf(cp, WAVE_KEYS[0])); return WAVE_KEYS; }
      if (ph === 'm3') {
        const { k12pk3, k12goal3, k12n3, k12hold } = F;
        this.m3(rt);
        Object.assign(F, { k12pk3, k12goal3, k12n3, k12hold });
        return WAVE_KEYS;
      }
      // ④⑤：柴田勢は退いた後
      for (const g of F.shiba) if (live(g)) { H.retireG(g, { x: g.center().x, z: -160 }, 3.4); g.routing = true; }
      for (const g of F.allAlly) { if (ph === 'm4') { g._k12dm = g.dmgMult; g.dmgMult = 0.1; } H.fight(g, 12); }
      const haya = savedOf(cp, WAVE_KEYS[1]);
      if (haya) {
        const all = haya.list.flatMap(({ type, n }) => Array(n).fill(type));
        for (let i = 0; i * 7 < all.length; i++) {
          const part = all.slice(i * 7, i * 7 + 7), z = haya.at.z + i * 8;
          this.hayaGroup(rt, { x: haya.at.x, z }, { x: F.sakuma.center().x - 4, z }, [...new Set(part)].map((type) => ({ type, n: part.filter((q) => q === type).length })));
        }
      }
      if (ph === 'm5') {
        for (const g of F.k12haya) if (live(g)) { H.retireG(g, { x: -90, z: g.center().z }, 3.6); g.routing = true; }
        const S = F.sakuma.center(), boss = savedOf(cp, WAVE_KEYS[2]), dest = { x: S.x - 8, z: S.z };
        // 側近の数は記録から将の一人分（samurai に数えてある）を引く。記録に無ければ出る前だったので、初めと同じく三秒後
        if (boss) this.bossIn(rt, boss.at, dest, boss.list.map(({ type, n }) => ({ type, n: type === 'samurai' ? n - 1 : n })).filter((q) => q.n > 0));
        else rt.after(3, () => this.bossIn(rt, { x: Math.max(-68, S.x - 40), z: S.z - 6 }, dest, [{ type: 'samurai', n: 4 }]));
      }
      return WAVE_KEYS;
    },
    end12(rt, byMe) {
      const F = rt.flags;
      if (F.ph === 'end') return;
      // テスターA の A12（12/25）：任務五つが 2分半〜3分半で終わった（作り替える前の段の一覧が残り、逆寄せが止まっていた）。締めの前に共通の逆寄せを出す。?try=1・?k1444a12=0 で前
      if (!(globalThis.__k71off ? globalThis.__k71off('k1444a12') : true)) { rt.def.k780IgnoreStages = true; rt.def.k780Stay = true; if (jikanBefore(rt, () => this.end12(rt, byMe))) return; }
      // K1756-75（b2）：締めの逆寄せが、本人の命が二割に下がった所で「退」になり四〜六分で終わっていた。稲生用の k780Stay（十二分までは退かない・命は二割で倒れない）が試しの旗の裏だけだった。?k1756b2=0 で前
      if (!/[?&]k1756b2=0(&|$)/.test(globalThis.location?.search || '')) rt.def.k780Stay = true;
      F.ph = 'end'; F.ending = true;
      toast(rt, byMe ? '林美作守を討ち取った' : '林美作守が討たれた', 3);
      if (byMe) rt.award((t) => t.side.push('林美作守を自ら討ち取った'), '');
      rt.award((t) => t.side.push('稲生の初陣から生きて戻った'), '');
      F.result = { kills: rt.stats?.kills || 0, help: 0, line: '良', alive: true, boss: !!byMe };
      if (!K1227IG) this.rout12(rt);
      rt.objDone('main'); rt.tracker.main = true; rt._closing = null; rt._closingDone = true;
      rt.finish({ scriptedEnd: true }, 4);
      // 共通の逆寄せ（k780_jikan）が勝ちを預かる間は、目の前の敵を引かせない（勝ちが決まってから総崩れ・下の update）
      if (K1227IG && rt.over) this.rout12(rt);
    },
    rout12(rt) {
      rt.flags.k12routed = true;
      for (const g of rt.army.groups) if (g.team !== rt.player.u.team && live(g)) { H.retireG(g, { x: g.center().x, z: -160 }, 3.4); g.routing = true; }
    },

    onKill(rt, v, k) {
      const F = rt.flags;
      if (F.k12target) F.k12target.t = undefined;
      if (!F.k12) return base.onKill?.call(this, rt, v, k);
      const me = k?.isPlayer && v.team !== rt.player.u.team && !v.k12counted;   // 倒した時に数えた深手の者は二度数えない
      if (me) F.k12pk++;
      if (F.ph === 'm2' && me) this.m3(rt);
      else if (F.ph === 'm4' && me) F.k12pk4++;   // 隊の左から来る林勢も、布陣の信勝方の備も、自分で討てば数える
      if (F.ph === 'm5' && v === F.hayaBossU) this.end12(rt, !!k?.isPlayer);
    },

    // 信長を前へ（K0101NM）。終の段（共通の続きの段 k780_jikan.js）の間は戦の update が止まる（jikanFrozen）ので、続きの段が毎コマ呼ぶ口 k780HoldTick からも呼ぶ
    nobuMae12(rt) {
      const F = rt.flags, P = rt.player.u;
      // 信長を前へ（K0101NM）：④は本人の隊の後ろ十二m、⑤は美作守の脇へ。二秒に一度、離れた時だけ寄せる
      if (K0101NM && (F.ph === 'm4' || F.ph === 'm5' || F.ph === 'end' && !rt.over) && live(F.k12nobu) && !(F.k12nobuT > rt.t) && !(F.ph === 'm4' && rt.t - F.phT < 12)) {
        F.k12nobuT = rt.t + 2;
        const B = F.ph === 'm5' && F.hayaBossU?.alive ? F.hayaBossU.pos : null, c = F.k12nobu.center();
        let to = null;
        if (B) { const dx = B.x - P.pos.x, dz = B.z - P.pos.z, L = Math.hypot(dx, dz) || 1; to = { x: B.x - dz / L * 6, z: B.z + dx / L * 6 }; if (near(c, to) > near(c, { x: B.x + dz / L * 6, z: B.z - dx / L * 6 })) to = { x: B.x + dz / L * 6, z: B.z - dx / L * 6 }; }
        else if (F.ph === 'end') to = { x: P.pos.x + 4, z: P.pos.z + 12 };   // 四十五本目：終の段（続きの新手・戦の大半）も本人の後ろ十二m。終の段は佐久間隊が本人に付かない（FIGHT_STEPS の外）ので本人を目当てに
        else if (live(F.sakuma)) { const S = F.sakuma.center(); to = { x: S.x + 4, z: S.z + 12 }; }
        if (to && near(c, to) > (B ? 4 : 10)) { const W = F.ph === 'end' ? 150 : 0;   // 終の段は新手を追って本人が広く動く（描かずで x=-119 まで）ので、囲いを 150m まで広げる
          H.moveG(F.k12nobu, { x: Math.max(W ? -W : -68, Math.min(W || 60, to.x)), z: Math.max(W ? -W : -130, Math.min(W || 140, to.z)) }, B ? 5 : 3.8, 'hold'); }
      }
    },
    // 本人の隊（佐久間隊）は本人について行く（離れすぎたら寄る）。
    // 四十八本目（K0101SK・紙 docs/specs/k0101_sakuma_tsuku.md）：隊の足軽 九人が 60→120 秒（④⑤）に全部討たれ、戦の残りの八割を本人が隊なしで戦っていた（残るのは討たれない組頭ひとり）。
    //   ①足軽が三人まで減ったら、その三人を組頭と同じ「討たせない」印（invuln・army_combat.js の傷の入口で敵の刃が甲冑に止まる）にして残す＝隊の底は組頭と足軽三人。兵は足さない・出し入れは触らない
    //     （hpFloor は本人の命の下限で、本人でない兵は一撃の倒れを外すだけ＝一本流して 3→2→1 人と減った）
    //   ②終の段（共通の続きの段・戦の大半）は戦の update が止まり、付きも FIGHT_STEPS の外で一度も寄らなかったので、続きの段の口 k780HoldTick からも呼ぶ。?k0101sk=0 で前
    sakumaTsuku12(rt) {
      const F = rt.flags, P = rt.player.u, G = F.sakuma;
      if (!G) return;
      if (K0101SK) {   // 十人の隊を一度なめるだけ（new 無し）。続きから戻った時も効くよう、覚えの印は持たず毎回見る
        let n = 0; for (const u of G.units) if (u.alive && !u.gone && !u.invuln) n++;
        if (n <= 3) for (const u of G.units) if (u.alive && !u.gone && !u.invuln) u.invuln = true;
      }
      if ((FIGHT_STEPS.includes(F.ph) || K0101SK && F.ph === 'end' && !rt.over) && live(G) && !(F.k12sup > rt.t)) {
        F.k12sup = rt.t + 2;
        const c = G.center();
        // 五十四本目（K0101OK）：終の段は本人が新手を追って駆ける（足 6.0）のに隊は歩み 3.4 で、30〜50m 遅れたままだった。28m より離れた間だけ、前から在る共通の駆け足の口
        //   （g.footRunCap と u._catchRun＝army_groups.js・army_move.js。関ヶ原①・戸次川と同じ物）で 5.2 に上げ、寄ったら外す。兵は足さない・出し入れは触らない。?k0101ok=0 で前
        const d = near(c, P.pos), run = K0101OK && F.ph === 'end' && d > 28 ? 5.2 : 0;
        if (K0101OK && (G.footRunCap || 0) !== run) { G.footRunCap = run; for (const u of G.units) u._catchRun = run; }
        if (d > 18) { H.moveG(G, { x: P.pos.x, z: P.pos.z + 3 }, run || 3.4, 'attack'); }
      }
    },
    k780HoldTick(rt, dt) { base.k780HoldTick?.call(this, rt, dt); if (rt.flags.k12) { this.nobuMae12(rt); if (K0101SK) this.sakumaTsuku12(rt); } },
    update(rt, dt) {
      const F = rt.flags;
      if (F.k12target) F.k12target.t = undefined;
      if (!F.k12) return base.update.call(this, rt, dt);
      // 3：始まりの教え。止めている間は戦の時が進まない。道具（bot・描かずの通し）は教えを飛ばす
      if (F.ph === 'tut') {
        if (!F.k12tutOn) {
          F.k12tutOn = true;
          const tool = NOTUT || typeof document === 'undefined' || globalThis.navigator?.webdriver && !/[?&]k12tut=1/.test(location.search) || /[?&](bot|autoplay)/.test(location.search) || globalThis.__norender;
          const game = globalThis.__game;
          if (tool || !game) { this.tutDone(rt); }
          else {
            freeze(rt, true);
            F.k12tutPrev = !!game.paused; game.paused = true;
            F.k12tutEl = showTut(rt, () => { F.k12tutEl = null; game.paused = F.k12tutPrev; this.tutDone(rt); });
            return;
          }
        } else if (F.k12tutEl) {
          // 止めたはずの時が進んだ＝自動の遊び手が回している。教えを畳んで進む
          F.k12tutEl.remove(); F.k12tutEl = null; this.tutDone(rt);
        }
      }
      base.update.call(this, rt, dt);
      if (K1227IG && F.ph === 'end' && rt.over && !F.k12routed) this.rout12(rt);
      if (K1225IN3 && F.ph === 'm2' && F.k12front) {
        const d = F.k12front.units.find((u) => u.dying && u.death?.source?.isPlayer);
        if (d) { d.k12counted = true; F.k12pk++; this.m3(rt); }
      }
      // 柴田・美作守の旗は本人について動く
      if (F.k12flagS) { const S = F.shibaU, v = !!S?.alive && !S.gone; F.k12flagS.visible = v; if (v) F.k12flagS.position.set(S.pos.x + 1.6, S.pos.y, S.pos.z - 1.2); }
      if (F.k12flagH) { const B = F.hayaBossU, v = !!B?.alive && !B.gone; F.k12flagH.visible = v; if (v) F.k12flagH.position.set(B.pos.x + 1.6, B.pos.y, B.pos.z - 1.2); }
      if ((F.k12scan = (F.k12scan || 0) - dt) > 0) return;
      F.k12scan = 0.25;
      const P = rt.player.u;
      if (F.ph === 'm1' && near(P.pos, SAKUMA_AT) < RING_R) this.m2(rt);
      else if (F.ph === 'm2') {
        // 先駆けが本人と斬り合わずに尽きた時（味方の手でも）は進める
        if (ownTask(rt, 'm2', 1, [F.k12front]) && !live(F.k12front) && rt.t - F.phT > 8) this.m3(rt);   // K1489：本人が討つまで済まない（k1489_task.js・?k1489=0 で前）
      } else if (F.ph === 'm3') {
        const own89 = ownTask(rt, 'm3', 5, F.shibaLines);   // K1489：本人の五人（?k1489=0 では常に真）
        const n = countIn(F.shibaLines), low = n <= F.k12goal3, mine = own89 && (!K1225IN1 || F.k12pk > F.k12pk3 || (rt._own89?.key === 'm3' && rt._own89.ok));
        // 本人が③で一人も討たないうちに数が届いたら、残りの柴田勢は本人でない兵の刃と弾を受けない（本人が崩す相手を残す）
        if (K1225IN1) for (const g of F.shibaLines) { g.npcTakeMult = low && !mine ? 0 : null; g.gunGuard = low && !mine ? 1e6 : 0; }
        F.k12hold = low && !mine;
        if (low && (mine || !n && own89)) this.m4(rt);   // 柴田勢が一人も残らない時は行き止まりにしない
      } else if (F.ph === 'm4') {
        ownTask(rt, 'm4', 7, F.k12haya);   // 右上の数だけ（済みの決めは下の F.k12pk4）
        if (F.k12pk4 >= 7) this.m5(rt);
        else if (countIn(F.k12haya) < (K1227IG ? 36 : 6) && !(F.k12waveT > rt.t)) { F.k12waveT = rt.t + 6; F.k12waveI = (F.k12waveI || 0) + 1; this.hayaWave(rt, 1, K1227IG ? F.k12waveI : 0); }
      } else if (F.ph === 'm5') {
        const B = F.hayaBossU;
        // K0101M5：寄って来る美作守の組は、佐久間隊か本人の 45m 内へ来たら（出てから六十秒で・将が倒れても）的に戻す
        if (F.k12bossYoru != null && F.hayaBoss) {
          const c = B?.alive ? B.pos : null;
          if (!c || rt.t - F.k12bossYoru > 60 || near(c, P.pos) < 45 || live(F.sakuma) && near(c, F.sakuma.center()) < 45) { F.k12bossYoru = null; for (const u of F.hayaBoss.units) u.noTarget = false; }
        }
        // 美作守との打ち合いの場は空ける：18m の内へ来た林勢の組は退く
        if (K1227IG && B?.alive) for (const g of F.k12haya) if (live(g) && !g.inouRetiring && near(g.center(), B.pos) < 18) { H.retireG(g, { x: -90, z: g.center().z }, 3.6); g.routing = true; }
        if (B) ownTask(rt, 'm5', 1, [F.hayaBoss]);
        if (B && (!B.alive || B.hp <= 0) && F.ph !== 'end') this.end12(rt, false);
        else if (!F.hayaBoss && rt.t - F.phT > 12) this.end12(rt, false);   // 兵の上限で美作守を立てられなかった時も、止まらず締める
      }
      this.nobuMae12(rt);
      this.sakumaTsuku12(rt);
    },

    botBrain(b, inp, o) {
      const F = b.flags;
      if (!F.k12) return base.botBrain.call(this, b, inp, o);
      const p = b.player, u = p.u;
      if (FIGHT_STEPS.includes(F.ph)) {
        const e = this.missionSignTarget(b, 14);
        if (e) {
          const d = near(e.pos, u.pos);
          p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
          if (d > 2.2) o.goTo(p, inp, e.pos.x, e.pos.z, 2.2); else inp.k.delete('KeyW');
          o.patientStrike(p, inp, e, d, true);
          return;
        }
      }
      const T = this.pinTarget(b);
      if (T) o.goTo(p, inp, T.pos.x, T.pos.z + (T.enemy ? 0 : 2), 1.5);
    },
  });
  ino.k1212Steps = STEPS;
  // 右上の目標の札（goals5.js）：任務五つ。済みは段が進んだ時
  ino.goals5First = true;
  ino.goals5 = () => STEPS.map((k, i) => ({ kind: 'stage', k: i, text: GOAL[k], sec: 1e6,
    check: (rt) => rt.flags.ph === 'end' || STEPS.indexOf(rt.flags.ph) > i }));
  // 右上の札の段（stages.js）：任務五つ。数は missionProgress の一行だけ（段の倒す数は出さない）
  ino.stagesOverride = STEPS.map((k, i) => [GOAL[k], i ? (rt) => { const j = STEPS.indexOf(rt.flags.ph); return rt.flags.ph === 'end' || j >= i; } : null, null, false]);
  void P0;
}
