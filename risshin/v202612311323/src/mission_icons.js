import { K1495, HAN_IN } from './k1495_iro.js';
// K1348（遊んだ人の声③・12/23）：任務を字でなく絵で見せる共通の部品。戦の前の一枚（pre_info.js）と、済んだ瞬間の大きな印（guide_1218.js）で同じ絵を使う。
//   任務の一行の字から絵を選ぶ（旗＝行く・槍＝戦う・兜＝名のある将を討つ・盾＝守る・炎＝火・門＝門や木戸）。字は出さない。?k1348=0 で前
import { SHUIN, shuin, SUMI1 } from './shuin.js';
export const K1348 = typeof location === 'undefined' || !/[?&]k1348=0(&|$)/.test(location.search);

export function missionKind(text) {
  const t = String(text || '');
  if (/(へ|まで|から|に)(退く|退け|戻る|戻れ|下がる|帰る)$/.test(t)) return 'go';
  if (/火を|火の|焼|篝|松明|放つ|放て/.test(t) && !/火を消|火消/.test(t)) return 'fire';
  if (/(門|木戸|柵|塀|扉)[^、。]{0,6}(破|打|倒|開|抜|壊)|掛矢/.test(t)) return 'gate';
  if (/(自分で討|を討つ|を討て|を討ち取|首を)/.test(t) && !/(兵|衆|勢|隊|敵|人|組|手|騎)を(自分で)?討/.test(t)) return 'boss';
  if (/守|防|止め|支え|受け|持ちこたえ|食い止|見送|消/.test(t) && !/守(り|兵)を(破|退|崩|討)/.test(t)) return 'guard';
  if (/討|破|崩|押し|追い|追う|退け(よ|る)|払|突|斬|槍|攻|撃|狩|奪|取る|取れ|倒/.test(t)) return 'fight';
  return 'go';
}
const L = 'stroke-linecap="round" stroke-linejoin="round"';
// 32 の升に描く。色は currentColor 一つ（下地に合わせる）
const P = {
  go: `<path d="M10 28V5" stroke="currentColor" stroke-width="3" ${L}/><path d="M11 6H25L21 11.500L25 17H11Z" fill="currentColor"/>`,
  fight: `<path d="M6 27L24 9M26 27L8 9" stroke="currentColor" stroke-width="2.600" ${L}/><path d="M21.500 8.500L28 4L23.500 10.500ZM10.500 8.500L4 4L8.500 10.500Z" fill="currentColor" stroke="currentColor" stroke-width="1.500" ${L}/>`,
  boss: `<path d="M8 21C8 12 11 8 16 8S24 12 24 21Z" fill="currentColor"/><path d="M14 9C10 8 7 5 6 2M18 9C22 8 25 5 26 2" fill="none" stroke="currentColor" stroke-width="2.600" ${L}/><path d="M5 23H27L29 29H3Z" fill="currentColor"/>`,
  guard: `<path d="M16 3L27 7V15C27 22 22 27 16 30C10 27 5 22 5 15V7Z" fill="currentColor"/>`,
  fire: `<path d="M17 2C18 8 25 11 25 20C25 26 21 30 16 30S7 26 7 20C7 16 9 14 11 11C11 14 12 15 14 16C14 11 14 6 17 2Z" fill="currentColor"/>`,
  gate: `<path d="M3 7H29M6 7V29M26 7V29" stroke="currentColor" stroke-width="3.400" ${L}/><path d="M10 12H15V29H10ZM17 12H22V29H17Z" fill="currentColor"/>`,
};
export const missionPath = (kind) => P[kind] || P.go;
const TICK = K1495 ? `<g transform="scale(.32)">${HAN_IN}</g>` : `<path d="M9 17L14 22L24 10" fill="none" stroke="currentColor" stroke-width="4.500" ${L}/>`;
export const missionSvg = (kind) => `<svg viewBox="0 0 32 32" aria-hidden="true">${P[kind] || P.go}</svg>`;
export const tickSvg = () => `<svg viewBox="0 0 32 32" aria-hidden="true">${TICK}</svg>`;

// 任務の丸の並び。done＝済んだか・fresh＝今済んだ丸（弾む）・now＝次の任務。並びの最後（勝ちの任務）だけ大きい
export function medalRow(list, { fresh = -1, now = -1 } = {}) {
  return list.map((m, i) => `<i class="mi${m.done ? ' done' : ''}${i === fresh ? ' fresh' : ''}${i === now ? ' now' : ''}${i === list.length - 1 ? ' last' : ''}">${m.done ? (SHUIN ? shuin(SUMI1) : tickSvg()) : missionSvg(missionKind(m.text))}</i>`).join('');
}
export const MEDAL_CSS = `
.mi-row { --mi:30px; display:flex; flex-wrap:wrap; align-items:center; gap:6px; }
.mi-row .mi { position:relative; display:inline-flex; align-items:center; justify-content:center; box-sizing:border-box; width:var(--mi); height:var(--mi); flex:none; border-radius:50%;
  color:var(--iro-washi,#f3e2b4); background:var(--iro-sumi-3,#2a241c); border:2px solid var(--iro-kin,#a98a4a); }
.mi-row .mi + .mi::before { content:''; position:absolute; right:100%; top:50%; width:6px; height:2px; margin-top:-1px; margin-right:2px; background:var(--iro-kin,#a98a4a); }
.mi-row .mi svg { width:62%; height:62%; display:block; }
.mi-row .mi.last { width:calc(var(--mi) * 1.3); height:calc(var(--mi) * 1.3); color:var(--iro-sumi,#14120f); background:var(--iro-kin,#d9b24f); border-color:var(--iro-kin-1,#fff3ba); }
.mi-row .mi.done { color:var(--iro-washi-0,#fff); background:var(--iro-moegi,#2f8a3c); border-color:var(--iro-moegi-1,#e4f2cb); }${SHUIN ? '\n.mi-row .mi.done { background:none; border-color:transparent; box-shadow:none; }\n.mi-row .mi.done svg { width:108%; height:108%; }' : ''}
.mi-row .mi.now { box-shadow:0 0 0 3px rgba(var(--iro-kin-1-c,255,243,186),.75); }
`;
