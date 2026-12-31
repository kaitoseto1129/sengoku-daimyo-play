// 勝った瞬間・敵将を討った瞬間（テストプレイの声 10/24「戦闘終了があっけない。勝利の実感がほしい」）
//   鬨の声と太鼓・短い止まり・味方の勝ち鬨・大きな筆文字を一度だけ。カメラは空でなく自分と味方を映す。
import { sfx } from './audio.js';
import { reduceMotion } from './settings.js';
import { VIEW } from './viewport.js';   // 11/17 K365：innerWidth を毎コマ読まない（札を書き換えた後の配置のやり直しを避ける）
import { F12SHI, shiGate } from './f12_shi.js';   // 12/27 K1725

let styleDone = false;
function ensureStyle() {
  if (styleDone) return;
  styleDone = true;
  const st = document.createElement('style');
  st.textContent = `.vic-word{position:fixed;left:50%;top:40%;transform:translate(-50%,-50%) scale(1.3);opacity:0;pointer-events:none;z-index:40;
font-family:var(--iro-ji,) "Hiragino Mincho ProN","Yu Mincho",serif;font-weight:900;color:var(--iro-washi-0,#fbf3dc);white-space:nowrap;letter-spacing:.06em;
text-shadow:0 3px 0 var(--iro-sumi,#14120f),0 0 18px rgba(0,0,0,.9),0 0 46px rgba(var(--iro-shu-5-c,120,10,0),.6);-webkit-text-stroke:2px var(--iro-sumi,#14120f);
transition:opacity .35s ease-out,transform .55s cubic-bezier(.2,.9,.3,1.15)}
.vic-word.on{opacity:1;transform:translate(-50%,-50%) scale(1)}
.vic-word.big{font-size:min(36vh,200px);line-height:1}
/* 11/8 critic60 刀根坂（五6）：名の長い将で右上の目標の札に重なった。幅を画面の七割までにし、目標の札より下へ */
.vic-word.kill{font-size:min(17vh,96px,6.2vw);line-height:1.1;top:50%}
/* 12/05 F42 K516：英語の長い一行（Hojo squad leader Daito slain!）が iPhone 横で画面の外へ出た。幅を画面の七割強（出る時の拡大1.3倍でも収まる）までにして折り返す（日本語の短い字は今まで通り一行） */
.vic-word.kill{width:max-content;max-width:72vw;white-space:normal;text-align:center}
.vic-word.introduction{width:30vw;max-width:30vw;top:18%;font-size:min(5.5vw,46px);line-height:1.1;text-align:center;letter-spacing:.04em;transform:translate(-50%,-50%);transition:opacity .35s ease-out;-webkit-text-stroke:1px var(--iro-sumi,#14120f)}
.vic-word.still{transition:none}`;
  document.head.appendChild(st);
}

// 大きな筆文字を一度だけ出して引く（大きな出来事の見出し。字はこれだけ）。
export function brushWord(rt, text, { big = false, introduction = false, hold = 2.2 } = {}) {
  if (F12SHI && rt && !shiGate(rt, text)) return;   // 12/27 K1725：同じ名の死の知らせは一度だけ（f12_shi.js）
  ensureStyle();
  const e = document.createElement('div');
  e.className = 'vic-word ' + (introduction ? 'introduction' : big ? 'big' : 'kill') + (reduceMotion() ? ' still' : '');
  e.setAttribute('aria-hidden', 'true');
  e.textContent = text;
  document.body.appendChild(e);
  // 登場名は上の空いた所へ。本人の姿と、人数・任務・命の札を避ける。
  let frame = 0;
  const columns = [.5, .34, .66], empty = [];
  const place = () => {
    if (introduction && e.isConnected) {
      const w = VIEW.w * .3, h = e.offsetHeight || 50;
      const rects = rt.hud?.hudRects?.() || empty;
      const person = rt.flags.hayaU && rt.hud?.measurePersonFrame?.(rt.flags.hayaU, rt);
      let best = Infinity, bx = VIEW.w / 2, by = VIEW.h * .18;
      for (let y = h / 2 + 8; y <= VIEW.h * .32; y += 8) for (const fraction of columns) {
        const x = VIEW.w * fraction;
        let overlap = Math.abs(x - VIEW.w / 2) * .001;
        for (let i = 0; i <= rects.length; i++) {
          const r = i === rects.length ? person : rects[i];
          if (!r) continue;
          overlap += Math.max(0, Math.min(x + w / 2 + 8, r.right) - Math.max(x - w / 2 - 8, r.left)) *
            Math.max(0, Math.min(y + h / 2 + 8, r.bottom) - Math.max(y - h / 2 - 8, r.top));
        }
        if (overlap < best) { best = overlap; bx = x; by = y; }
      }
      e.style.left = `${bx}px`; e.style.top = `${by}px`;
      // 空きがない間は重ねず、同じ一度の登場時間内で空きを待つ。
      e.style.visibility = best < 1 ? 'visible' : 'hidden';
      if (e.isConnected) frame = requestAnimationFrame(place);
    }
  };
  requestAnimationFrame(() => requestAnimationFrame(() => { place(); e.classList.add('on'); }));
  const t1 = setTimeout(() => e.classList.remove('on'), hold * 1000);
  const t2 = setTimeout(() => { cancelAnimationFrame(frame); e.remove(); }, hold * 1000 + 600);
  rt.cleanupTasks?.add(() => { clearTimeout(t1); clearTimeout(t2); cancelAnimationFrame(frame); e.remove(); });
}

// kaito_play_1211 の24（12/11 kaito「『討ち取ったり』と『討死』が同時に正面に出て重なる」）：
//   本人が討たれた・重傷の見出しが出る時は、出ている討取りの筆の字をその場で消す（全戦共通・?k1211_24=0 で前）。
export const K1211_24 = !(typeof location !== 'undefined' && location.search.includes('k1211_24=0'));
export function clearKillWords(rt) {
  if (!K1211_24 || typeof document === 'undefined') return;
  for (const e of document.querySelectorAll('.vic-word.kill')) e.remove();
  if (rt?.flags) { rt.flags.killWordUntil = 0; rt.flags.killWordRealUntil = 0; }
}

// 勝った瞬間は狙いと演出だけ外す（向きは変えない）。
export function faceAllies(rt) {
  const P = rt.player;
  // 向きは勝手に変えない（kaito 11/2 T：カメラは自分で回した時だけ変える）
  P.lock = null; P.cine = null; P.camShot = null;
}

// 勝った瞬間。title：「勝」か「〇〇 討ち取ったり」。結果の画面へは呼び手が finish で 2〜3 秒後に送る。
export const K717Q = !(typeof location !== 'undefined' && /[?&]k717q=0(&|$)/.test(location.search));
export function quietWinOf(rt) { return !!(K717Q && rt?.def?.quietWin); }
export function victoryMoment(rt, title = '勝利') {
  if (rt.flags.victoryShown) return;
  rt.flags.victoryShown = true;
  // K717③（12/23 クラウドさ）：岩屋城・天目山のように「勝ち鬨を上げない」戦（def.quietWin）は、鬨の太鼓・槍を掲げる輪・えいえいの声を出さない（勝ちの曲も audio.js afterBattle で止める）。?k717q=0 で前
  const qw = quietWinOf(rt);
  if (!qw) sfx('kachidoki', 1);
  faceAllies(rt);
  rt.vicHoldUntil = rt.t + 4; // この間は見上げない（player.js が pitch を抑える）
  if (!reduceMotion() && rt.game) rt.game.slowmo = Math.max(rt.game.slowmo || 0, 0.45);
  if (!qw) rt.army.celebrate(rt.player.u.team);
  const pos = rt.player.u.pos;
  if (!qw) for (const t of [0.5, 1.7]) rt.after(t, () => { rt.warSpeech?.crowd('eiei', pos, 0.9); rt.warVoices?.play('eiei', pos, 0.9); });
  if (title === '勝') title = '勝利';
  // 「討ち取ったり」の字が出ている間は、引くのを待ってから出す
  const wait = Math.max(0, (rt.flags.killWordUntil || 0) - rt.t);
  // 「勝利」の字は結果前の札（victory_card.js）が出すので、ここでは重ねない（kaito 11/3 BD：二重に見える）
  if (title === '勝利' || title === '合戦に勝利') return;
  // 戦の題（def.victoryTitle）は金の勝ちの札（victory_card.js）が同じ字で出す。筆の字を重ねると二重に見えた（比叡山「比叡山 制圧」owner-3 11/15）
  if (rt.def?.victoryTitle && title === rt.def.victoryTitle) return;
  const show = () => brushWord(rt, title, { big: title.length <= 2, hold: 2.4 });
  if (wait > 0) rt.after(wait, show); else show();
}
