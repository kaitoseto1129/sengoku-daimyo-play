// 起きた出来事を画面の上に短く出し、戦う相手の姿を空ける（kaito 11/9 遊んだ声 18）。
//   出来事は senkyo.js の logEvent から拾う。ミッションが変わった時は hud_feedback.js の goalChanged から呼び、一瞬青く光らせる。
//   決まり：同じ文は八秒に一度・同時に三つまで・「動きを減らす」では光らせない。
import { onEvent } from './senkyo.js';
import { S } from './settings.js';
import { VIEW } from './viewport.js';   // 11/17 K365：innerWidth を毎コマ読まない（札を書き換えた後の配置のやり直しを避ける）

const SEEN = new Map();
let box = null;

function css() {
  if (document.getElementById('cc-style')) return;
  const st = document.createElement('style');
  st.id = 'cc-style';
  st.textContent = `
#center-call { position:absolute; left:0; right:0; top:40%; display:flex; flex-direction:column; align-items:center; gap:6px; pointer-events:none; z-index:6; }   /* 11/9 二巡（姉川）：右上の任務の札と進みの棒に重ならないよう、少し下げて幅を詰める */
#center-call .cc { font-family:var(--display, serif); font-weight:800; font-size:max(18px, calc(clamp(22px, 4.4vw, 44px) * var(--text-scale, 1))); letter-spacing:.12em; color:var(--iro-washi-0,#fff); -webkit-text-stroke:1px rgba(var(--iro-shu-6-c,30,6,4),.9); paint-order:stroke fill; text-shadow:0 2px 12px rgba(0,0,0,.85); padding:2px 16px; max-width:64vw; text-align:center; animation:cc-in 2.1s ease-out forwards; }
#center-call .cc { background:rgba(var(--iro-sumi-c,18,22,28),.94); border-radius:4px; animation-duration:5s; }
#center-call .cc { box-sizing:border-box; max-width:min(64vw, 100%); overflow-wrap:anywhere; }   /* 箱が釦を避けて狭まった時も、字を箱の外（釦の後ろ）へはみ出させない */
#center-call .cc.blue { color:var(--iro-washi-0,#e6f2ff); background:rgba(var(--iro-ai-6-c,12,39,69),.96); border:1px solid var(--iro-ai-2,#79b9eb); text-shadow:0 2px 4px var(--iro-ai-6,#061322); animation:cc-in 5s ease-out forwards, cc-blue .9s ease-out 1; }
/* 田野の五目標は右上に常時ある。知らせは左の細い欄へ置き、目標と重ねない。 */
@media (max-height:500px) {
 html:root body #hud:has(#h-prog[data-battle="tano"]) #center-call {
  left:calc(8px + env(safe-area-inset-left, 0px)); right:auto; top:calc(56px + env(safe-area-inset-top, 0px)); width:30vw;
 }
 html:root body #hud:has(#h-prog[data-battle="tano"]) #center-call .cc {
  box-sizing:border-box; max-width:100%; padding:4px 8px; font-size:max(15px,calc(15px * var(--text-scale,1))); letter-spacing:0; animation:none;
 }
}
@keyframes cc-in { 0% { opacity:0; transform:scale(1.15); } 12% { opacity:1; transform:none; } 72% { opacity:1; } 100% { opacity:0; } }
@keyframes cc-blue { 0% { filter:brightness(1.8) drop-shadow(0 0 18px var(--iro-ai-2,#4aa8ff)); } 100% { filter:none; } }
body.rm #center-call .cc, html.rm #center-call .cc { animation:none; }
@media (prefers-reduced-motion:reduce) { #center-call .cc { animation:none; } }
body:has(#pause:not([hidden])) #center-call, body:has(#intro:not([hidden])) #center-call { visibility:hidden; }
/* 中央の知らせが出ている間は、行き先の名札との重なりを防ぐ。 */
/* 右上の目標の札が五行ほど並ぶ間は、中央の呼び声をその札の左へ寄せる（札と重なって読めなかった。11/10 森部） */
html:root body #hud:has(#h-prog.goals-all-rows) #center-call { right:min(340px, 38vw); }
/* 携帯の横画面（高さ460以下）：大きな字が三行に折れて下の命の棒（#jk-vit）に重なった（11/11 野田・福島・大河内）。字を小さく、上へ寄せ、二行までに収める */
/* 携帯の横画面で右上の目標の札（goal-mode）が四行ほどになると、30% の高さの呼び声と横で重なった（11/11 稲葉山 874×402）。札の左へ寄せる */
@media (max-height:460px) { html:root body #hud:has(#h-prog.goal-mode) #center-call { right:min(340px, 38vw); } }
@media (max-height:460px) { #center-call { top:30%; } #center-call .cc { font-size:max(15px, calc(clamp(16px, 2.6vw, 24px) * var(--text-scale, 1))); letter-spacing:.06em; max-width:min(64vw, 100%); padding-top:4px; padding-bottom:4px; } }
/* 知らせは上の一枠。命と任務の二枚と合わせて三枚に収める。 */
html:root body #hud #center-call {
 top:calc(8px + env(safe-area-inset-top, 0px));
 left:calc(8px + env(safe-area-inset-left, 0px)); right:38vw; width:auto;
}
/* 11/18 K358 クラウド kaito2：金ヶ崎は両軍の数の帯（#armybar）を上の真ん中に常に出すので、上の一枠の知らせが帯に重なった（act bot 毎回）。帯の下へ */
html:root body #hud:has(#h-prog[data-battle="kanegasaki"]) #center-call { top:calc(54px + env(safe-area-inset-top, 0px)); }
/* 11/18 クラウド（金ヶ崎 874×402 の act bot）：上の真ん中の両軍の棒（#armybar）がある戦では、上の一枠の知らせが棒に重なった。棒の下へ */
html:root body #hud:has(#armybar:not(#h-prog #armybar):not([hidden])) #center-call { top:calc(52px + env(safe-area-inset-top, 0px)); left:calc(128px + env(safe-area-inset-left, 0px)); }
/* 12/30 Kaito 画面の係：上の両軍のゲージ（#k1514・12/28 から皆の既定）は上の真ん中 6〜71px（874×402）・6〜64px（1600×900）。上の一枠の知らせがゲージに重なった（岩村の act bot 三本とも・#k1514 と .cc.blue）。戦ごとに .cc.blue を消していた所を、ここ一か所でゲージの下へ。下へ下げると 844×390 で二行に折れて左の四つの釦（#side-ctl・x16〜248・y120〜）に掛かるので、箱は釦の右から（hud_jk.js の .map-back の 22vw・28vw の !important より強く）。?k1230cc=0 で前 */
${/[?&]k1230cc=0(&|$)/.test(globalThis.location?.search || '') ? '' : 'html:root body #hud#hud#hud#hud#hud:has(#k1514:not([hidden])) #center-call#center-call { top:calc(78px + env(safe-area-inset-top, 0px)) !important; left:calc(256px + env(safe-area-inset-left, 0px)) !important; right:38vw !important; width:auto !important; }'}
html:root body #hud #center-call .cc {
 max-width:100%; padding:4px 8px; font-size:max(16px,calc(16px * var(--text-scale,1)));
 line-height:1.4; letter-spacing:0; -webkit-text-stroke:0; animation:none;
}
`;
  document.head.appendChild(st);
}

export function centerCall(rt, text, blue = false) {
  const hud = document.getElementById('hud');
  if (!hud || !text || !rt || rt.def?.town || rt.def?.dojo || rt.def?.quietCenterCalls || rt.over || (rt._fall && !rt._fall.done)) return false;   // 落城の筆の字の間は中央の札を重ねない（11/16 owner）
  // 11/17 iMac の長の決め（Simple is the best・字の知らせは出さない）：出来事の字の知らせ（青でない札：「敵が横から回り込む」「〇〇の先手、突撃」「味方が追撃に移った」など）は出さない。
  //   戦の様子は兵の動き・旗・音で分からせる。任務が変わった時の青い札（missionCall）はそのまま
  if (!blue) return false;
  // 任務の全文は右上の五行にある。切り詰めた同じ任務を中央へ重ねない。
  if (rt.def?.key === 'tano' && (blue || box?.isConnected && box.children.length)) return false;
  const t = rt.t ?? 0, last = SEEN.get(text);
  // 同じ文は八秒に一度。出来事（青でない札）は三十秒に一度（11/13 姉川：「敵が横から回り込む」が十秒ごとに五回出た）
  if (last != null && t >= last && t - last < (blue ? 8 : 30)) return false;
  if (!box || !box.isConnected) { css(); box = document.createElement('div'); box.id = 'center-call'; box.setAttribute('aria-live', 'polite'); hud.appendChild(box); }
  if (box.children.length) return false;   // 常設の命・任務と合わせて三枚まで
  SEEN.set(text, t);
  const el = document.createElement('div');
  el.className = 'cc' + (blue ? ' blue' : '');
  if (S.reduceMotion) el.style.animation = 'none';
  el.textContent = text;
  box.appendChild(el);
  clearLeftButtons(box);
  setTimeout(() => el.remove(), 5000);
  return true;
}

// 11/13 司令塔の気づき（K217 の行）：右上の札を避けて左へ寄ると、左上の釦（保存・止める・設定・視点。z 30）の後ろに知らせの頭が潜って読めなかった。
//   釦が知らせの高さにある時は、知らせの箱の左の端を釦の右へ寄せる
const LEFT_BTNS = '#side-ctl:not([hidden]) .side-btn, #tc-pause, #tc-view, #tc-sound, #tc-set';
function clearLeftButtons(b) {
  b.style.left = '';
  const r = b.getBoundingClientRect(), top = r.top, bottom = Math.max(r.bottom, top + 60);
  let edge = 0;
  for (const el of document.querySelectorAll(LEFT_BTNS)) {
    if (el.hidden || el.offsetParent === null) continue;
    const q = el.getBoundingClientRect();
    if (q.width < 2 || q.left > VIEW.w * 0.4 || q.bottom < top - 4 || q.top > bottom + 4) continue;
    edge = Math.max(edge, q.right);
  }
  if (edge > r.left - 8) b.style.left = Math.round(edge + 8) + 'px';
}

// 時が飛ぶ所（暗転・「――二日後」など）：少し置いて、今の目標を画面の真ん中に短く出す（kaito 11/3 AT7 K183）。
//   字は右上の今の目標の一行から取る（同じ文の八秒あけ・三つまでの決まりは centerCall のまま）
export function timeSkipGoal(rt, delay = 3) {
  const go = () => {
    if (!rt || rt.over) return;
    const el = document.querySelector('#h-prog .pg-goals li.now span') || document.querySelector('#h-prog .pg-st > span:last-child');
    let t = (el?.textContent || '').replace(/[\u200b\u00ad]/g, '').replace(/^[0-9０-９①-⑳]+[／\/0-9０-９]*[　\s]*/, '').replace(/（[^）]*）$/, '').trim();
    if (!t) t = (rt.objectives || []).find((o) => o && o.kind === 'main' && !o.state)?.text || '';
    if (t) missionCall(rt, t);
  };
  if (rt?.after) rt.after(delay, go); else setTimeout(go, delay * 1000);
}

// ミッションが変わった時：先頭の文だけを大きく出す
export function missionCall(rt, text) {
  // 11/18 K358（iMac の検品・高遠）：任務の全文は右上の札にある。同じ文を左上の知らせに重ねない戦は def.noMissionCall
  if (rt?.def?.noMissionCall) return false;
  let s = String(text || '').split(/[。\n]/)[0].replace(/\s+/g, '');
  if (!s) return false;
  if (s.length > 20) s = s.slice(0, 20);
  return centerCall(rt, s, true);
}

let PURSUIT_AT = null, TAISHO_AT = null;
// K360（11/17 長「字の知らせは声か絵に」）：備の居る所から鬨の声（耳で向きが分かる。立体の音）。同じ備は二十秒に一度
const CRY_AT = new Map();
function warCry(rt, id, vol) {
  const S = (rt.sonae || []).find((s) => s.id === id), pos = S?.b?.pos;
  if (!pos || !rt.army?.play) return;
  const t = rt.t ?? 0, last = CRY_AT.get(id);
  if (last != null && t >= last && t - last < 20) return;
  CRY_AT.set(id, t);
  try { rt.army.play('eshout', pos, vol); } catch (e) { /* 声が無くても止めない */ }
}
const nameOf = (rt, id) => (rt.sonae || []).find((s) => s.id === id)?.name?.replace(/[（(][^）)]*[）)]/g, '') || '';
onEvent((rt, key, o) => {
  if (!rt || !rt.def || rt.over) return;
  const mine = o.team === rt.player?.u?.team, nm = nameOf(rt, o.who);
  let text = '';
  if (key === 'honjinDanger') text = mine ? '本陣が襲われている' : '敵の本陣へ迫っている';
  else if (key === 'gotsumeArrive') text = nm ? `${nm}、援軍に到着` : (mine ? '味方の援軍が着いた' : '敵の援軍が着いた');
  // 一つの備の崩れ・追い討ちを全軍の「総崩れ」「追撃」と言わない戦（姉川：物見の段で「敵が総崩れ」・押し返せの段で「味方が追撃に移った」が浮いた。owner-3 11/15）
  // 11/17 K358（戸次川の写真）：quietArmyCalls の戦は「敵が横から回り込む」も出さない（釣り野伏せを字で先に教えない＝戸次川の指示書の「やらないこと」）
  else if ((key === 'pursuit' || key === 'armyBroken' || key === 'flankOpen') && rt.def.quietArmyCalls) return;
  else if (key === 'pursuit') {
    // 追撃は複数の備が同じ時に動く。中央へ三行重ねず、二十秒に一度だけ短く出す（11/10 森部・墨俣：「柴田勝家の先手、追撃」が三行並んだ）
    // K360（11/17 検品：攻めの段や退く段に「味方が追撃に移った」が出て、その段の動きと食い違った・15戦ほど）：味方の追撃は字で知らせない（遠くの備の追撃も拾っていた）。敵が追って来る知らせは残す
    if (mine) return;
    const now = rt.t ?? 0;
    if (PURSUIT_AT != null && now >= PURSUIT_AT && now - PURSUIT_AT < 20) return;
    PURSUIT_AT = now;
    text = '敵が追ってくる';
  }
  else if (key === 'taishoDown') {
    // 八王子では曲輪の将の討死を、城全体の大将を自分で討った知らせと混同させない。
    // 討死の記録にある名を使い、無名の組頭も大将とは呼ばない。
    if (rt.def.key === 't11_hachioji' || rt.def.key === 'nodafukushima') text = o.v ? `${o.v}、討死` : `${mine ? '味方' : '敵'}の組頭が討たれた`;
    // 名の無い討死は出さない・名のある討死も二十秒に一度（11/14 mini係一：鴫野・木津川口で「敵の大将を討った」が40秒・60秒・85秒の写真に毎回残った＝備の大将が次々に倒れ八秒ごとに出直していた）
    // 名の無い「組頭」も名として数えない（戸次川の写真：「組頭を討った」が伊集院の先手の真ん中に浮いた）
    else if (!o.v || o.v === '組頭') return;
    else { const now = rt.t ?? 0; if (TAISHO_AT != null && now >= TAISHO_AT && now - TAISHO_AT < 20) return; TAISHO_AT = now; text = mine ? `${o.v}、討死` : `${o.v}を討った`; }
  }
  // 真田丸では、退きの下知前も寄せ手の崩れを全軍の壊滅と取り違えない。
  // K360（11/17 n-allgate の検品・太田城ほか「敵が総崩れ」の字の札）：総崩れも字で出さない。敵が崩れたら、自分の近くの味方から勝ちの声（崩れて逃げる姿は絵で見える）
  else if (key === 'armyBroken') { if (!mine && rt.army?.play && rt.player?.u?.pos) { const t = rt.t ?? 0, last = CRY_AT.get('_broken'); if (last == null || t < last || t - last >= 20) { CRY_AT.set('_broken', t); try { rt.army.play('eshout', rt.player.u.pos, 1.3); } catch (e) { /* 声が無くても止めない */ } } } return; }
  // K360（11/17 長の判断「字の知らせは出さない」・n-allgate の連絡）：横からの回り込みと備の突撃は字で出さない（敵の動きと旗・▼の絵で分かる）
  else if (key === 'flankOpen') { warCry(rt, o.who, 1.2); return; }   // 字の代わりに、回り込む備の方から鬨の声
  else if (key === 'zoneFall') text = '持ち場が落ちた';
  else if (key === 'lineRestored') text = nm ? `${nm}、立て直した` : '';
  else if (key === 'order' && (o.v === 'charge' || o.v === 'assault' || o.v === 'attack')) { warCry(rt, o.who, 1.0); return; }   // 字の代わりに、掛かる備の方から鬨の声
  if (text) centerCall(rt, text);
});
