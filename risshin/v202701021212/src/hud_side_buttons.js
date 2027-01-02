import { G1218 } from './guide_1218.js';
import { k1438On, k1443On } from './k1438_buttons.js';   // K1438：左上は［止める］と［音］だけ
// 戦の画面の左の釦：音（押すと「曲」と「鉄砲・声」を別々に入り切りする小札。kaito 12/06）、保存、止める、設定（kaito 11/1 D「左に音のオン・オフのボタンなど。今は何もなさすぎる」。地図の釦は N で消した。設定は kaito 11/2）
//   パソコン：「戦の進行」の札（なければ章の帯）のすぐ下に二つを横に並べる（札の高さに合わせて置き直す。重ならない）。
//   指の端末：止める・視点は既にあるので、音と設定の釦だけを視点の釦の隣に置く。
//   形と字は一度だけ作り、毎コマは触らない（四分の一秒ごとに出す・隠すだけ）。
import { S, saveSettings, K1220UI, ATO } from './settings.js';   // K1220UI：12/20 kaito（UI-B）設定の釦を外し、音は入/切の一つの釦に（?k1220ui=0 で前）
import { k1862Tick } from './k1862_sukunaku.js';
import { setVolume } from './audio.js';
import { writeCheckpoint, readCheckpoint, resumable } from './battle_checkpoint.js';
import { checkpointStored, cpLine } from './manpai.js';   // 廿九⑭ 書けなかった時は「保存した」と言わない（?manpai=0 で前）
import { V1218 } from './play_voice_1218.js';   // 12/18 遊んだ人の声（?v1218=0 で前）

const SPEAKER = '<path d="M3 8h3.2L11 4v12l-4.8-4H3z" fill="currentColor"/>';
const ICON_ON = `<svg viewBox="0 0 20 20" aria-hidden="true">${SPEAKER}<path d="M13.4 7.2a4 4 0 0 1 0 5.6M15.6 5a7 7 0 0 1 0 10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;
const ICON_OFF = `<svg viewBox="0 0 20 20" aria-hidden="true">${SPEAKER}<path d="M13.5 7.5l5 5M18.5 7.5l-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const ICON_SET = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 20a12 12 0 1 0 0 24 12 12 0 0 0 0-24zm0 6a6 6 0 1 1 0 12 6 6 0 0 1 0-12z" fill="currentColor"/><path d="M29 6h6l1 7 5 2 6-4 4 4-4 6 2 5 7 1v6l-7 1-2 5 4 6-4 4-6-4-5 2-1 7h-6l-1-7-5-2-6 4-4-4 4-6-2-5-7-1v-6l7-1 2-5-4-6 4-4 6 4 5-2z" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/></svg>';
// 11/9 kaito：上の「音」の釦を「保存」に替える（音のオン・オフは設定の中の音量へ）。戦を止めずに途中保存する
const ICON_SAVE = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3h11l3 3v11H3z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M6 3v5h7V3M6 17v-5h8v5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';
const ICON_NOTE = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 14.5V4.5l8-2v10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><ellipse cx="6" cy="14.6" rx="2.4" ry="1.9" fill="currentColor"/><ellipse cx="14" cy="12.6" rx="2.4" ry="1.9" fill="currentColor"/></svg>';
const ICON_GUN = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M1.5 7.5h13l1.5-1h2.5v2.4l-5 .6-1.6 1.4H9.5l-2.3 4.6H4.4l1.6-4.6H1.5z" fill="currentColor"/><path d="M17 4l2-2M17.5 6.5l2 .2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>';
const CROSS = '<path d="M3 17L17 3" stroke="var(--iro-shu-1,#e8a08c)" stroke-width="2.4" stroke-linecap="round"/>';
const ICON_HOME = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2.5 9.5L10 3l7.5 6.5M4.5 8v9h4v-5h3v5h4V8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg>';
const ICON_PAUSE = '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="5" y="4" width="3.2" height="12" fill="currentColor"/><rect x="11.8" y="4" width="3.2" height="12" fill="currentColor"/></svg>';

// K1269（kaito 12/20「途中保存、音、設定、ホームボタンたちをもっと縮小するか、上にしてスマホの画面を目一杯使いたい」）：
//   指の端末の戦の釦（止める・視点・途中保存・音・設定・ホーム）を、画面の左上の一番上に一列で並べ、字を外した 44px 四方の絵だけの釦にする
//   （押せる大きさの決まり 44px は守る）。これまでは 52〜75px の字つきの釦が画面の上から四分の一ほど下に並び、左の上半分をふさいでいた。?k1269=0 で前
const K1269 = typeof location === 'undefined' || !/[?&]k1269=0(&|$)/.test(location.search);
const K1269CSS = `
html.touch.k1269 :is(#tc-pause,#tc-view,#tc-sound,#tc-aud,#tc-set,#tc-home){ width:44px !important; height:44px !important; min-height:44px !important; min-width:44px !important;
  padding:0 !important; font-size:0 !important; line-height:0 !important; gap:0 !important; display:flex; align-items:center; justify-content:center; border-radius:8px !important; }
html.touch.k1269 #side-ctl{ gap:6px !important; }
html.touch.k1269 #side-ctl .side-btn{ width:44px !important; min-height:44px !important; height:44px; padding:0 !important; gap:0 !important; border-radius:8px; }
html.touch.k1269 #side-ctl .side-btn > span{ display:none !important; }
html.touch.k1269 #side-ctl .side-btn svg{ width:22px; height:22px; }
html.touch.k1269 :is(#tc-sound,#side-sound).k1269-saved{ color:var(--iro-kin-2,#f0c86e) !important; border-color:var(--iro-kin-2,#f0c86e) !important; }
html.touch.k1269 :is(#tc-pause,#tc-view,#tc-sound,#tc-aud,#tc-set,#tc-home)[hidden]{ display:none !important; }
html.touch.k1269 :is(#tc-pause,#tc-view,#tc-sound,#tc-aud,#tc-set,#tc-home) > span{ display:none !important; }
html.touch.k1269 :is(#tc-pause,#tc-view,#tc-sound,#tc-aud,#tc-set,#tc-home) svg{ width:22px !important; height:22px !important; margin:0 !important; }
`;
const CSS = `
#side-ctl { position:fixed; left:max(16px, env(safe-area-inset-left)); top:120px; z-index:30;
  display:flex; flex-direction:row; gap:8px; pointer-events:none; }
#side-ctl[hidden], .side-btn[hidden] { display:none !important; }
.side-btn { pointer-events:auto; width:52px; min-height:52px; padding:4px 0 3px; box-sizing:border-box;
  display:flex; flex-direction:column; align-items:center; justify-content:center; gap:1px;
  background:rgba(var(--iro-sumi-c,20,18,15),.82); color:var(--iro-washi-0,#fff3df); border:1px solid rgba(var(--iro-washi-0-c,255,243,223),.45); border-radius:6px;
  font:600 12px/1.2 var(--iro-ji,) sans-serif; cursor:pointer; -webkit-tap-highlight-color:transparent; }
.side-btn svg { width:22px; height:22px; }
.side-btn:hover { background:rgba(var(--iro-sumi-3-c,40,34,28),.92); }
.side-btn:focus-visible { outline:2px solid var(--iro-kin-1,#fff3ba); outline-offset:2px; }
.side-btn.muted { color:var(--iro-shu-1,#e8a08c); border-color:rgba(var(--iro-shu-1-c,232,160,140),.6); }
#tc-sound, #tc-set, #tc-aud, #tc-home { position:fixed; z-index:31; }
#snd-pop { position:fixed; z-index:40; display:flex; gap:8px; padding:8px; background:rgba(var(--iro-sumi-c,20,18,15),.92);
  border:1px solid rgba(var(--iro-washi-0-c,255,243,223),.45); border-radius:8px; }
#snd-pop[hidden] { display:none !important; }
#snd-pop .side-btn { width:64px; min-height:56px; position:relative; }
#snd-pop .side-btn .x { position:absolute; inset:0; width:100%; height:100%; display:none; padding:12px; box-sizing:border-box; }
#snd-pop .side-btn.muted .x { display:block; }
html.k1438 body:has(#pause:not([hidden])) .march-skip { visibility:hidden !important; }
${ATO ? `/* 負傷・負けの札の間は「ホーム」「止める」を隠す。札が消えれば戻る */
html body:has(dialog.battle-retry) :is(#tc-home,#tc-pause,#side-home,#side-pause) { visibility:hidden !important; pointer-events:none !important; }` : ''}
`;

// K1860（aimi 12/30 の Y10〜Y12・Y26。パソコンも同じ・aimi はパソコンで遊ぶ）：戦の左上の釦を［止める］一つにし、途中保存・音・視点は止めた札の中へ（ホームは札の
//   「ホームへ戻る」が前から在る）。任務の札の下地は 38% だと野に溶けるので濃くする。右上の地図の印は hud_jk.js。?k1860=0 で前
const K1860 = typeof location === 'undefined' || !/[?&]k1860=0(&|$)/.test(location.search);
const K1860CSS = `
html.k1860 :is(#tc-view,#tc-sound,#tc-aud,#tc-home,#side-sound,#side-aud,#side-home){ display:none !important; }
#pause .k1860-row{ display:grid; grid-template-columns:1fr 1fr; gap:10px 8px; width:100%; }
#pause .k1860-row > .btn{ min-width:0 !important; width:100% !important; min-height:44px; margin:0 !important; padding:0 2px !important; letter-spacing:0 !important; }
html:not(.k1891) #pause .k1860-row > .btn:first-child, #pause .k1860-row > .btn:first-child:nth-last-child(odd), html:not(.k1891) #pause .k1860-row > .btn:last-child:nth-child(even){ grid-column:1 / -1; }
html.k1860:root body #hud#hud#hud#hud#hud#hud#hud #h-prog#h-prog#h-prog#h-prog#h-prog{ background:rgba(14,12,10,.84) !important; }
`;
// K1886 乙③（aimi 12/30 の試し遊び）：パソコンはマウスが視点に取られ、左上の四つは押せないのに釦に見えた。出さず、途中保存と音は Esc の札へ（ホームは札に前から在る）。?k1886=0 で前
const K1886S = typeof location === 'undefined' || !/[?&]k1886=0(&|$)/.test(location.search);
// 止めた札が組まれた時だけ働く（毎コマの仕事は無し）。押すと元の釦を押す（手は元のまま一つ）。指の端末では元の釦の id が tc-* に変わるので、物で持つ
// K1891 丙14（aimi 12/30）：音量と字の大きさの入口が戦の中に無かった。止めた札の音の並びに［設定］を一つ（四つなら二列二段で、札の高さは増えない）。既定は切（kaito 12/20「設定とかいらない」・長 12/31）。?k1891=1 で出る
const K1891 = typeof location !== 'undefined' && /[?&]k1891=1(&|$)/.test(location.search);
function k1860Pause(save, aud, openSet) {
  const pause = document.getElementById('pause');
  if (!pause) return;
  const add = () => {
    const col = pause.querySelector('.pmenu > .btns'), after = col?.querySelector('#pm-resume');
    if (!after || col.querySelector('.k1860-row') || (K1891 && col.closest('.pm-quick'))) return;   // 設定の一枚には並べない
    const made2 = [];
    const btn2 = (text, press) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn k1860-btn'; b.textContent = text;
      b.addEventListener('click', () => press(b)); made2.push(b);
    };
    // 保存は書けたかを元の釦の金の縁（k1269-saved）で見てから字を変える（書けない場面で「保存した」と出さない）
    btn2('途中保存', (b) => { save.click(); setTimeout(() => { b.textContent = save.classList.contains('k1269-saved') ? '保存した' : 'この場面は保存できない'; }, 600); });
    const audText = () => (S.bgmOn !== false || S.seOn !== false ? '音を切る' : '音を入れる');
    btn2(audText(), (b) => { aud.click(); b.textContent = audText(); });
    const view = document.getElementById('tc-view');
    if (view) btn2('視点変更', () => { after.click(); setTimeout(() => view.click(), 120); });   // 視点の釦は戦が動いている時だけ効くので、再開してから押す
    if (K1891) { document.documentElement.classList.add('k1891'); btn2('設定', openSet); }
    const row = document.createElement('div'); row.className = 'k1860-row'; row.append(...made2); after.after(row);
  };
  new MutationObserver(add).observe(pause, { childList: true, subtree: true });
}

let made = false;

export function setupSideButtons({ game, setPause }) {
  if (made) return;
  made = true;
  const st = document.createElement('style');
  st.id = 'side-ctl-css'; st.textContent = CSS;
  document.head.appendChild(st);
  if (K1886S) {
    const s3 = document.createElement('style'); s3.id = 'k1886-css'; s3.textContent = 'html:not(.touch) body #side-ctl{display:none !important}'; document.head.appendChild(s3);
  }
  if (K1860) {
    const s2 = document.createElement('style'); s2.id = 'k1860-css'; s2.textContent = K1860CSS; document.head.appendChild(s2);
  }

  const box = document.createElement('div');
  box.id = 'side-ctl'; box.hidden = true;
  const btn = (id, label, icon, text) => {
    const b = document.createElement('button');
    b.type = 'button'; b.id = id; b.className = 'side-btn';
    b.setAttribute('aria-label', label);
    b.innerHTML = `${icon}<span>${text}</span>`;
    // 戦の操作（左の押し・指の動き）へ押しを渡さない。
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    return b;
  };
  // 12/11 kaito_play_1211 の2「保存ボタンを押すと何ができるのか一回目は分からない。保存は何回もしたい（上書き更新）」：
  //   字を「途中保存」に、押すたびに今の段を上書きし、押した時に何が出来るか（次に出陣する時、この段から続けられる）を一度だけ短く出す（?k1211_2=0 で前）
  const K1211_2 = !/[?&]k1211_2=0/.test(location.search);
  const sound = btn('side-sound', K1211_2 ? '今の段を保存する（何度でも上書き。次の出陣でこの段から続けられる）' : '戦を止めずに保存する', ICON_SAVE, K1211_2 ? '途中保存' : '保存');
  const aud = btn('side-aud', '音の入り切り', ICON_ON, '音');
  const pause = btn('side-pause', '一時停止', ICON_PAUSE, '止める');
  const gear = btn('side-set', '設定を開く', ICON_SET, '設定');
  box.append(sound, aud, pause, gear);
  // 12/18 遊んだ人の声⑤「ホームへ戻るボタンが無い」：止めるの札の奥にしか無かった。左の釦の並びに「ホーム」を足し、押すと確かめの札（取り消せない操作なので）を出す（play_voice_1218.js・?v1218=0 で前）
  const home = V1218 ? btn('side-home', 'ホームへ戻る（確かめの札が出る）', ICON_HOME, 'ホーム') : null;
  if (home) box.append(home);
  document.body.appendChild(box);
  if (K1860 || K1886S) k1860Pause(sound, aud, () => setPause(true, { settings: true, user: true }));
  // 音の小札：曲と、曲のほか（鉄砲・兵の声・環境の音・台詞の声）を別々に入り切りする。押すたびに覚える
  const pop = document.createElement('div');
  pop.id = 'snd-pop'; pop.hidden = true;
  pop.addEventListener('pointerdown', (e) => e.stopPropagation());
  const tog = (key, label, icon, text) => {
    const b = btn('snd-' + key, label, icon, text);
    b.insertAdjacentHTML('beforeend', `<svg class="x" viewBox="0 0 20 20" aria-hidden="true">${CROSS}</svg>`);
    b.addEventListener('click', () => {
      S[key] = S[key] === false;
      saveSettings(); setVolume(S.volume); window.dispatchEvent(new Event('risshin-sound'));
      if (key === 'seOn' && !S.seOn) { try { window.speechSynthesis?.cancel(); } catch (e) { /* 声の無い端末 */ } }
      paintAud();
    });
    return b;
  };
  const tBgm = tog('bgmOn', '曲を入り切り', ICON_NOTE, '曲');
  const tSe = tog('seOn', '鉄砲や声の音を入り切り', ICON_GUN, '鉄砲・声');
  pop.append(tBgm, tSe);
  document.body.appendChild(pop);
  const paintAud = () => {
    const bOn = S.bgmOn !== false, eOn = S.seOn !== false;
    tBgm.classList.toggle('muted', !bOn); tSe.classList.toggle('muted', !eOn);
    tBgm.setAttribute('aria-pressed', String(bOn)); tSe.setAttribute('aria-pressed', String(eOn));
    const allOff = !bOn && !eOn;
    aud.innerHTML = `${allOff ? ICON_OFF : ICON_ON}<span>音</span>`;
    aud.classList.toggle('muted', !bOn || !eOn);
  };
  const placePop = () => {
    const r = aud.getBoundingClientRect();
    pop.style.left = Math.round(r.left) + 'px'; pop.style.top = Math.round(r.bottom + 8) + 'px';
  };
  // K1438：音は小札を開かず一つの入り切り＝main の K1220UI の手をそのまま使う（?k1220ui=0 の時だけ前の小札）
  // 12/20 kaito「残すのは戦の中の音の入/切の釦一つ」：押すたびに曲と鉄砲・声を一緒に入り切りする（小札は開かない）
  if (K1220UI) aud.addEventListener('click', () => {
    const on = !(S.bgmOn !== false || S.seOn !== false); S.bgmOn = on; S.seOn = on;
    saveSettings(); setVolume(S.volume); window.dispatchEvent(new Event('risshin-sound'));
    if (!on) { try { window.speechSynthesis?.cancel(); } catch (e) { /* 声の無い端末 */ } }
    paintAud(); aud.setAttribute('aria-pressed', String(on));
  });
  else aud.addEventListener('click', () => { pop.hidden = !pop.hidden; if (!pop.hidden) placePop(); });
  document.addEventListener('pointerdown', (e) => { if (!pop.hidden && e.target !== aud && !aud.contains(e.target)) pop.hidden = true; });
  paintAud();

  const battleOn = () => {
    const b = game.battle;
    return !!b && !b.ended && !game.paused && !document.getElementById('hud')?.hidden;
  };
  let savedT = 0;
  const paint = () => {
    sound.innerHTML = `${ICON_SAVE}<span>${savedT ? (K1211_2 ? '上書きした' : '保存済') : (K1211_2 ? '途中保存' : '保存')}</span>`;
    sound.classList.toggle('k1269-saved', !!savedT);   // K1269：字を外した時も、保存した事は金の縁で分かる
    sound.classList.toggle('muted', false);
  };
  sound.addEventListener('click', () => {
    const b = game.battle;
    if (!b || b.over || b.ended || b.def.town || !resumable(b)) { if (K1211_2 && b && !b.over && !b.ended) b.hud?.flash?.('この場面は保存できない', 'dim'); return; }
    let wrote = false;
    try { wrote = writeCheckpoint(b); } catch (e) { return; }
    const told = (ok) => {
      if (!ok) { clearTimeout(savedT); savedT = 0; paint(); b.hud?.flash?.(cpLine(), 'dim'); return; }
      if (K1211_2) b.hud?.flash?.(game.savedHelpShown ? '上書きして保存した' : '保存した。次にこの戦へ出陣すると、この段から続けられる（何度でも上書きできる）', 'gold');
      game.savedHelpShown = true;
      clearTimeout(savedT); savedT = setTimeout(() => { savedT = 0; paint(); }, 1500); paint();
    };
    // IndexedDB に書けたかを読んで確かめてから知らせる（?manpai=0・書かなかった時は前のまま、すぐ）
    const check = wrote ? checkpointStored(readCheckpoint()) : null;
    if (check) check.then((ok) => { if (game.battle === b) told(ok); }); else told(true);
  });
  pause.addEventListener('click', () => {
    const b = game.battle;
    if (b && !b.ended && (!b.over || b.withdrawal) && !game.paused) setPause(true);
  });
  if (home) home.addEventListener('click', () => {
    const b = game.battle;
    if (!b || b.ended || (b.over && !b.withdrawal) || game.paused) return;
    setPause(true, { settings: true });
    document.getElementById('pm-title')?.click();   // 設定の一枚の「ホームへ戻る」と同じ確かめの札
  });
  // 戦を止めて、設定の一枚を開く（screens.js の battleSettings）
  gear.addEventListener('click', () => {
    const b = game.battle;
    if (b && !b.ended && (!b.over || b.withdrawal) && !game.paused) setPause(true, { settings: true });
  });
  paint();

  // 四分の一秒ごとに、出すか・どこに置くかだけを見る。
  let lastVol = S.volume;
  let k1269css = null, k1269sa = null, k1269vw = '', k1269ps = null, was1438 = false;
  setInterval(() => {
    k1862Tick(game);
    const on = battleOn();
    const hud = document.getElementById('hud');
    const quiet = !!hud && /\bphoto\b/.test(hud.className);   // 11/8 critic60 長島（五2）：終わりの間も「止める」「視点」と並べて消さない（釦が出たり消えたりしない）
    const touch = document.documentElement.classList.contains('touch');
    // 町と稽古は、手ほどきがこの釦を押せと言うので前のまま
    document.documentElement.classList.toggle('k1860', K1860 && !game.battle?.def.town && !game.battle?.def.dojo);
    const view = touch ? document.getElementById('tc-view') : null;
    const tc = document.getElementById('tc');
    const three = k1438On(game.battle) || k1443On(game.battle);
    if (three !== was1438) {
      was1438 = three; if (three) pop.hidden = true;
      aud.style.order = three ? '1' : '';   // PC の並びは［止める］が左、［音］がその横
      document.documentElement.classList.toggle('k1438', three);
    }
    const seen = three || document.documentElement.classList.contains('k1860') ? document.getElementById('tc-pause') : view;   // K1438 は視点の釦を隠すので、止めるの釦で指の段を見分ける
    const touchRow = !!view && !!tc && !tc.hidden && seen.offsetParent !== null;
    const bigmap = !!document.getElementById('bigmap') && !document.getElementById('bigmap').hidden;
    // 指の端末は音と設定を視点の釦の隣へ。パソコンは三つを左の真ん中へ。
    if (touchRow) {
      if (K1269 && !k1269css) { k1269css = document.createElement('style'); k1269css.textContent = K1269CSS; document.head.appendChild(k1269css); document.documentElement.classList.add('k1269'); }
      if (sound.parentNode !== document.body) { document.body.append(sound, aud, gear); sound.id = 'tc-sound'; aud.id = 'tc-aud'; gear.id = 'tc-set'; if (home) { document.body.append(home); home.id = 'tc-home'; } }
      // 12/23 K1269 の時は一列の置き場（下）だけを書く。前は 0.25秒ごとに前の場所へ置いて高さを読み、また一列へ戻していて、そのたびに画面全体を並べ直していた
      const r = K1269 ? null : view.getBoundingClientRect();
      const low = document.documentElement.classList.contains('tc-low');
      // 携帯の横：上の一段の右は章の帯なので、止めるの下に二段目として並べる。広い画面：視点の下へ縦に。
      const p = K1269 ? null : (low && document.getElementById('tc-pause')?.getBoundingClientRect()) || r;
      // 12/18 メイン（指の端末・縦の並び）：二行の「途中保存」は視点の釦より高く（61px）、決まった高さで積むと下の「音」に 5px 重なった。
      //   縦に積む時は、一つ上の釦の本当の下の端から 8px 空ける（?g1218=0 で前）
      let below = r ? r.bottom : 0;
      if (K1220UI) gear.hidden = true;
      [sound, aud, gear, home].filter((e) => e && !(K1220UI && e === gear)).forEach((el, i) => {
        if (r) {
        el.style.left = (low ? p.left + i * (r.width + 8) : r.left) + 'px';
        el.style.top = (low ? p.bottom + 8 : G1218 ? below + 8 : r.bottom + 8 + i * (r.height + 8)) + 'px';
        if (!low && G1218) below = below + 8 + Math.max(r.height, el.offsetHeight || 0);
        el.style.width = r.width + 'px'; el.style.minHeight = r.height + 'px';
        }
        el.hidden = !on || quiet || bigmap || !!game.battle?.over || three && el !== aud;   // 戦の後は出さない（owner-3 11/15 志賀）
      });
      if (K1269) {   // 左上の一番上に一列（隠れている釦は詰める）
        if (!k1269sa) { k1269sa = document.createElement('div'); k1269sa.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) 0 0 env(safe-area-inset-left,0px)'; document.body.appendChild(k1269sa); }
        const vw = innerWidth + 'x' + innerHeight + ':' + (performance.now() / 5000 | 0);   // 切り欠きの余白は、画面の大きさが変わった時と五秒ごとにだけ読み直す（左右を逆に持ち替えた時のため）
        if (k1269vw !== vw || !k1269ps) { const cs = getComputedStyle(k1269sa); k1269ps = { paddingTop: cs.paddingTop, paddingLeft: cs.paddingLeft }; k1269vw = vw; }
        const ps = k1269ps, top = (parseFloat(ps.paddingTop) || 0) + 6;
        let x = (parseFloat(ps.paddingLeft) || 0) + 12;
        for (const el of [document.getElementById('tc-pause'), view, sound, aud, gear, home]) {
          if (!el || el.hidden || el.style.display === 'none') continue;
          const L = x + 'px', T = top + 'px';
          if (el.style.left !== L) el.style.left = L;
          if (el.style.top !== T) el.style.top = T;
          x += 50;
        }
      }
      box.hidden = true;
    } else {
      if (sound.parentNode !== box) { box.prepend(sound, aud); box.append(gear); sound.id = 'side-sound'; aud.id = 'side-aud'; gear.id = 'side-set'; sound.style.cssText = ''; aud.style.cssText = ''; gear.style.cssText = ''; aud.style.order = three ? '1' : ''; if (home) { box.append(home); home.id = 'side-home'; home.style.cssText = ''; } }
      aud.hidden = false; sound.hidden = three; gear.hidden = three || K1220UI; if (home) home.hidden = three;
      // 指の端末で戦が終わった後（視点の釦の段が消えた後）は、左の三つを出さない。終わりの札の上へずれて重なった（志賀の写真 owner-3 11/15）。保存も止めるも終わりの後は効かない。
      box.hidden = !on || quiet || (touch && !!game.battle?.over);
      if (!box.hidden) {
        const anc = [document.getElementById('jk-prog'), document.getElementById('jk-chap')].find((e) => e && e.offsetParent !== null);
        const ar = anc ? anc.getBoundingClientRect() : null;
        if (ar && ar.height > 0) { box.style.left = Math.round(ar.left) + 'px'; box.style.top = Math.round(ar.bottom + 8) + 'px'; }
        else { box.style.left = ''; box.style.top = ''; }
        if (K1269 && touch) {   // K1269：指の端末は左上の一番上へ、字を外した 44px の釦で
          if (!k1269css) { k1269css = document.createElement('style'); k1269css.textContent = K1269CSS; document.head.appendChild(k1269css); document.documentElement.classList.add('k1269'); }
          box.style.left = 'max(12px, calc(env(safe-area-inset-left, 0px) + 8px))'; box.style.top = 'calc(env(safe-area-inset-top, 0px) + 6px)';
        }
      }
    }
    if (lastVol !== S.volume) { lastVol = S.volume; paint(); }
    // 釦が隠れたら小札も閉じる。開いている間は釦の横へ付いて回る
    if (!pop.hidden) { if (aud.hidden || aud.offsetParent === null) pop.hidden = true; else placePop(); }
  }, 250);
}
