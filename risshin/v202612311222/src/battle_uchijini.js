// 11/20 K401：名のある武将が討ち死にしたら、画面の真ん中に「〇〇 討ち死に」を出す（kaito が頼んだ字）。全戦共通。
// 戦の画面では hud.banner が出ない決まりなので、自前の一枚を #hud の上に置く。同じ文は八秒に一度。
let el = null;
const K1305U = typeof location === 'undefined' || !/[?&]k1305=0\b/.test(location.search);
const K1303 = typeof location === 'undefined' || !/[?&]k1303=0/.test(location.search);
// K1325⑨（12/25 樫井「淡輪重政 討ち死に」が同時に二つ）：真ん中の札が出ている間は、同じ将の頭上の亡骸の名札を出さない（field_signs.js）。
//   札が消えれば今まで通り頭上に出す（K353④）。画面の字は英語で訳し替わるので、名は別に覚える。?k1225fuda=0 で前
const K1225FUDA = !(typeof location !== 'undefined' && /[?&]k1225fuda=0(&|$)/.test(location.search));
let upName = '';
export const uchijiniUp = (u) => !!upName && (u.name === upName || u.name.includes('足軽 ') && u.name.replace(/足軽 /g, '') === upName);
export function showUchijini(rt, text) {
  if (K1225FUDA) upName = text.replace(/ 討ち死に$/, '');
  const root = document.getElementById('hud') || document.body;
  if (!el || !el.isConnected) {
    el = document.createElement('div');
    el.id = 'uchijini';
    el.setAttribute('aria-live', 'polite');
    // 11/20 クラウド k365-cloud-03（act bot 874×402：top 38% で右上の目標の札 #h-prog と行き先の札 .gs-tag に重なった）：
    //   真ん中のまま、右上の札の下・下の釦の上（高さの六割）へ下げ、横幅を画面の六割までに（字は同じ）
    el.style.cssText = 'position:fixed;left:50%;top:60%;transform:translate(-50%,-50%);z-index:60;pointer-events:none;max-width:60vw;overflow:hidden;text-overflow:ellipsis;'
      + 'padding:10px 28px;background:rgba(var(--iro-sumi-c,18,14,12),.82);border-top:2px solid var(--iro-shu,#b8402e);border-bottom:2px solid var(--iro-shu,#b8402e);'
      + 'color:var(--iro-washi,#f4ead6);font:700 clamp(17px, 5.2vh, 24px)/1.4 serif;letter-spacing:.12em;white-space:nowrap;opacity:0;transition:opacity .35s';
    root.appendChild(el);
  }
  el.textContent = text;
  // 11/21 木津川口の持ち主（act bot 874×402・245秒：高さ六割の札が行き先の札 .gs-tag に重なった）：
  //   六割・七割四分・四割六分の順に、行き先の札・目標の札に重ならない高さを選ぶ（どれも重なれば六割のまま）
  try {
    let pick = 60;
    for (const top of [60, 74, 46]) {
      el.style.top = top + '%';
      const a = el.getBoundingClientRect();
      if (a.height <= 0) break;
      let hit = false;
      for (const sel of K1303 ? ['.gs-tag', '#h-prog', '#mission-goal:not([hidden])'] : ['.gs-tag', '#h-prog']) {   // K1303（桶狭間の act bot 874×402：真ん中の札が行き先のピンに重なった）：ピンも避ける
        for (const t of document.querySelectorAll(sel)) {
          const b = t.getBoundingClientRect();
          if (b.width > 0 && b.height > 0 && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) { hit = true; break; }
        }
        if (hit) break;
      }
      if (!hit) { pick = top; break; }
    }
    el.style.top = pick + '%';
  } catch (e) { el.style.top = '60%'; }
  el.style.opacity = '1'; el.classList.add('on');
  clearTimeout(el._t);
  // 11/21 根白坂の持ち主（中学生 bot 874×402・176秒 ★★★ 四回：札を置いた後に、敵へ付いて動く行き先の札 .gs-tag が札の上へ入って来た。
  //   同じ 116秒：関所の済みの印 #cp-clear とも重なった。札の印は作り直されるので一つずつ隠しても効かなかった）：
  //   札を出している四秒半は #hud に印を付け、行き先の札と関所の印を隠す（札の高さは動かさない・字は同じ）
  if (!document.getElementById('uchijini-css')) {
    const st = document.createElement('style'); st.id = 'uchijini-css';
    st.textContent = 'html:root body #hud.uj-on #goal-sign .gs-tag, html:root body #hud.uj-on #cp-clear, html:root body.uj-on #mission-goal { visibility:hidden !important; }';
    document.head.appendChild(st);
  }
  root.classList.add('uj-on');
  // K1305（桶狭間 act bot 12/22 0242 の367秒：札を置いた後に、敵へ付いて動く行き先のピンが札の上へ入って来た）：札の四秒半はピンも隠す（?k1305=0 で前）
  if (K1305U) document.body.classList.add('uj-on');
  if (!window.__keepUchijini) el._t = setTimeout(() => { upName = ''; el.style.opacity = '0'; el.classList.remove('on'); setTimeout(() => { if (el.style.opacity === '0') { root.classList.remove('uj-on'); document.body.classList.remove('uj-on'); if (K5LEAK) el.textContent = ''; } }, 400); }, 4500);
}
// 12/09 クラウドか（おかしい所 1000 の「漏れ」：146・184・214・…・976 の37件「始まりの札に前の戦の『〇〇 討ち死に』が残る」）：
//   札の一枚は頁に一つで戦をまたいで使い回す。戦の終わり際に出た札は、消える前に次の戦が始まると字が残り、消えた後も字は札の中に残っていた。
//   戦を片付ける時（Battle.dispose）に札を消して字を空にし、消えた後も字を空にする（?k5leak=0 で前）。
const K5LEAK = typeof location === 'undefined' || !/[?&]k5leak=0(&|$)/.test(location.search);
export function hideUchijini() {
  upName = '';
  if (!K5LEAK || !el) return;
  clearTimeout(el._t);
  el.style.opacity = '0'; el.classList.remove('on'); el.textContent = '';
  (document.getElementById('hud') || document.body).classList.remove('uj-on');
  document.body.classList.remove('uj-on');   // K1457：札を途中で消した時も行き先のピンを戻す（body の印だけ残り、次の札まで隠れたままだった）
}
