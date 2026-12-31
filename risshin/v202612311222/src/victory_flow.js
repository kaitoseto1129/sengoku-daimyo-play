// 名のある将を討った時・勝った時・勝利の画面の「保存しました」（全戦共通の部品）
//   討ったら大きく「〇〇 討ち取ったり」・目標の札に印・残りがあれば「残り：〇〇」。最後の目標は止まらず「勝利」へ。
import { K1495, HAN } from './k1495_iro.js';
import { brushWord, K1211_24 } from './victory_moment.js';
import { isEn, tr } from './i18n.js';
import { F12SHI, shiGate } from './f12_shi.js';   // 12/27 K1725
import { replayMark } from './replay_3d.js';

const nameOf = (u) => String(u.name || '').replace(/\s+/g, '');

// 討たれた名のある将（敵側）か
function isNamedFoe(rt, v) {
  return !!v.name && !v.civ && !v.isStruct && v.team !== rt.player.u.team && (v.type === 'busho' || v.type === 'samurai') && v.type !== 'dummy';
}

// 札の文が、その将の名を含むか（「林美作守」の札は「林美作守を討て」に合う）
function mentions(text, name) {
  const t = String(text || '').replace(/\s+/g, '');
  return !!name && t.includes(name);
}

export function namedKill(rt, v) {
  if (rt.over || rt.def.dojo || rt.def.town || !isNamedFoe(rt, v)) return;
  const done = (rt.flags.namedDown ||= new Set());
  const name = nameOf(v);
  if (done.has(name)) return;
  done.add(name);
  replayMark(rt, 6, v.pos);   // 勝った後の 3D の見返しの山場（replay_3d.js・Q7）
  // 札へ印：その将を挙げた札を済みにする
  // 到着や隊の撃退も必要な戦は、戦固有の判定に完了を任せる。
  if (rt.def.namedKillCompletesObjectives !== false) {
    // 12/25 09:40 UTC クラウド 越前一向の持ち主（act bot --mobile 0906：終の逆寄せの一波目の侍大将を討つと、この名の合う札の印が逆寄せの札「〜の侍大将を討て」を
    //   549秒で〔済〕にし、その後の五つの波（新しい侍大将つき）の二百七十秒、右上は済んだ札のまま＝★「任務札が長く変わらないのに何も起きない」）：
    //   逆寄せ（k780_jikan.js）の札は波が全部済む時（finishHold）だけ済にする（全戦共通）。?k1225kj=0 で前
    const kjKeep = !/[?&]k1225kj=0\b/.test(globalThis.location?.search || '') && rt._k780j && !rt._k780j.done;
    for (const o of rt.objectives.slice()) if (!o.state && mentions(o.text, name) && !(kjKeep && o.id === 'k780j')) rt.objDone(o.id);
  }
  // 残り：まだ札に挙がっていて生きている敵の名のある将
  const open = rt.objectives.filter((o) => !o.state && o.kind === 'main');
  const left = [];
  for (const u of rt.army.units) {
    if (!u.alive || u === v || !isNamedFoe(rt, u)) continue;
    const n = nameOf(u);
    if (!left.includes(u.name) && open.some((o) => mentions(o.text, n))) left.push(u.name);
  }
  // 戦の定義が名を伏せる役の侍は、討取りでも実名の将として呼ばわらない。
  // 任務と討取りの記録は上で済ませ、ほかの戦の表示は指定がない限り保つ。
  //   K179：頭上の名札だけを伏せる戦（桶狭間など）は hideKillWord で字を出せる（hideKillWord が無い戦は今までどおり hideNameTag に従う）
  if (rt.army._shirizoku?.has(v)) return;   // K1225SZ：手傷で退いた将には「討ち取ったり」を出さない（札の済みは上で付ける）
  if (rt.def.hideKillWord ? rt.def.hideKillWord(v, rt) : rt.def.hideNameTag?.(v, rt)) return;
  // kaito_play_1211 の24：本人がもう討たれている・終わりの見出しの間は、討取りの筆の字を出さない（「討死」と重ねない・?k1211_24=0 で前）
  if (K1211_24 && (!rt.player.u.alive || rt.flags.ending)) return;
  if (F12SHI && isEn() && !shiGate(rt, `${v.name} 討ち取ったり`, v.name)) return;   // 12/27 K1725：英語の「slain!」は名が英字で門の名と合わないので、日本語の名で通す（同じ名の死は一度）
  rt.flags.killWordUntil = rt.t + 2.1;
  rt.flags.killWordRealUntil = performance.now() + 2300;   // 勝利の札（victory_card.js）はこの字が消えてから出す
  // K516：英語の時は名を引いて「〇〇 slain!」（設楽原の ?lang=en の通しで『原昌胤 討ち取ったり』が日本語のまま残った・クラウド 設楽原の持ち主 11/21）
  brushWord(rt, isEn() ? `${tr(String(v.name).trim())} slain!` : `${v.name} 討ち取ったり`, { hold: 1.5 });
  // 11/8 「残り：〇〇」の字は出さない（画面の字は名前・人数・目標だけ）。left は集めるだけで使わない
  void left;
}

let styleDone = false;
// 勝利の画面に出す、保存した印と短い字
export function mountSaved(parent, ok = true) {
  if (!parent) return;
  if (!styleDone) {
    styleDone = true;
    const st = document.createElement('style');
    st.textContent = `.vf-saved{display:flex;align-items:center;justify-content:center;gap:8px;margin:6px auto 0;min-height:24px;color:var(--iro-washi,#f1e6c4);font:600 13px var(--iro-ji,) "Hiragino Mincho ProN","Yu Mincho",serif;letter-spacing:.08em}
.vf-saved svg{width:18px;height:18px;flex:none}`;
    document.head.appendChild(st);
  }
  const e = document.createElement('div');
  e.className = 'vf-saved';
  e.setAttribute('role', 'status');
  // 失敗の時にチェック印を出さない（k365-cloud-48）：三角の警め印と朱の字に替える
  e.innerHTML = ok ? K1495 ? `${HAN}<span>保存しました</span>` : `<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.5" fill="none" stroke="var(--iro-kin-2,#d9b45a)" stroke-width="1.5"/><path d="M5.5 10.5l3 3 6-7" fill="none" stroke="var(--iro-kin-2,#d9b45a)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>保存しました</span>`
    : `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.2L18.6 17.4H1.4Z" fill="none" stroke="var(--iro-shu-1,#f0a080)" stroke-width="1.6" stroke-linejoin="round"/><path d="M10 7.5v4.6" stroke="var(--iro-shu-1,#f0a080)" stroke-width="2" stroke-linecap="round"/><circle cx="10" cy="14.6" r="1.1" fill="var(--iro-shu-1,#f0a080)"/></svg><span style="color:var(--iro-shu-1,#f6c2a8)">保存できませんでした</span>`;
  parent.appendChild(e);
}
