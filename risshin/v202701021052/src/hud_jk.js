// 戦の画面の新しい札（kaito 11/1 昼の手本・docs/kaito_play_1101.md の J・K・L・M）
//   左上：章の名前（家紋付きの墨の帯）と章の戦の並び ／ その下に「戦の進行」の札（目標の段・進行率・目標までの歩数）
//   右上：四角い小さな地図（北の印 N・川・道・森・敵の赤い点・味方の青い点・自分の青い矢印・今の目標の赤いひし形・城）
//   左下：自分の顔（ゲームの中の自分の姿を胸から上で撮った絵）と HP（緑）・疲れ（金の四つの区切り）
//   右下：突く・守るの丸い金の縁のボタン（touch.js の丸に絵を付ける）
// 目標の中身と進みは stages.js（war_progress.js から読む）。ここは見せ方だけ。毎コマ new しない。
import { K1828 } from './f95_hero.js';
const K1756KAO = !(typeof location !== 'undefined' && /[?&]k1756kao=0(&|$)/.test(location.search));
import { K1496, drawYa, IRO } from './k1495_iro.js';
import { K1226M, K1226M_STAT, K1226M_U, K1226M_R, k1226mIs, k1226mPush } from './k1226m.js';   // K1226m：右上の地図に名のある武将の印と名（既定で入・?k1226m=0 で前）
import { isEn, tr as i18nTr } from './i18n.js';   // 12/09 F15 K516：英語の時は地図の北の字を N に
import { F63UI } from './mission_pin_target.js';
import { onBattleExit } from './f63_leak.js';
const NORTH_JA_EN = () => (isEn() ? 'N' : '北');
import { mapCastles, drawCastleIcon } from './map_castle.js';
import { mapPeers, drawPeerArrow, drawPeerEdge } from './coop_map_marks.js';   // 12/18 二人プレイの相手の印
import * as THREE from 'three';
import { missionTarget } from './mission_pin.js';
import { chapterRows, stageRows, stagePercent, SVG, goalIcon } from './war_progress.js';
import { goalTarget } from './goals5.js';
import { sitesOf, drawCastleMark } from './map_sites.js';
import { BATTLES, scenarioKey } from './state.js';
import { ENEMY_MON } from './hud_common.js';
import { VIEW } from './viewport.js';   // 11/17 K365：innerWidth を毎コマ読まない（札を書き換えた後の配置のやり直しを避ける）
import { calmPhase } from './battle_sight.js';   // 12/23 K696：携帯の右上の地図も、静かな段（本能寺の茶会など）は敵の印を出さない

const MAP_STEP = 0.25;        // 地図の描き直しの間（秒）
const RANGE = 70;             // 地図の半径（歩）
const WIDE_RANGE = 170;       // 広い戦場の戦（def.wideMap・束F）の地図の半径（歩）
const FAR_BINS = 16;          // 地図の外の軍勢を数える向きの数（K324）
const BG_N = 160;             // 地形の下絵の升目
const FACE = 96;              // 顔の絵の大きさ
const PORTRAIT_LAYER = 29;    // 顔の絵を撮る間だけ、本人と光を入れる層
let st = null;

export const SPEAR = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path d="M10 40L36 14" stroke="#e9d9a8" stroke-width="3" stroke-linecap="round"/><path d="M33 9l8-2-2 8-5 3-4-4z" fill="#f3ead6" stroke="#8a6d2c" stroke-width="1"/><path d="M28 18l4 4" stroke="#b8913f" stroke-width="3"/></svg>');
// 11/18 夜50-49（K298）：鉄砲・弓・刀を持つ時も右下の大きな釦が槍の絵のままだった（字は「構える」）。持つ武器の絵にする（字に頼らない）
export const GUN_ICO = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path d="M6 30l30-14 4 2-28 15z" fill="#e9d9a8" stroke="#8a6d2c" stroke-width="1"/><path d="M12 30l-4 9 6 1 4-9z" fill="#b8913f" stroke="#8a6d2c" stroke-width="1"/><path d="M36 16l6-3" stroke="#f3ead6" stroke-width="3" stroke-linecap="round"/><path d="M20 27l2 5" stroke="#3a2f22" stroke-width="2"/></svg>');
export const BOW_ICO = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path d="M14 6c14 6 14 30 0 36" fill="none" stroke="#e9d9a8" stroke-width="3" stroke-linecap="round"/><path d="M14 6v36" stroke="#b8913f" stroke-width="1.4"/><path d="M10 24h30" stroke="#f3ead6" stroke-width="2.4" stroke-linecap="round"/><path d="M40 24l-5-3v6z" fill="#f3ead6"/></svg>');
export const SWORD_ICO = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path d="M14 36C24 24 32 14 40 7c-3 9-11 19-22 31z" fill="#f3ead6" stroke="#8a6d2c" stroke-width="1"/><path d="M11 33l6 6" stroke="#b8913f" stroke-width="3.4" stroke-linecap="round"/><path d="M8 42l5-5" stroke="#e9d9a8" stroke-width="4" stroke-linecap="round"/></svg>');
const SHIELD = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path d="M24 6l14 5v12c0 9-6 15-14 19-8-4-14-10-14-19V11z" fill="#3a2f22" stroke="#e9d9a8" stroke-width="2.4" stroke-linejoin="round"/><path d="M24 11v26M15 20h18" stroke="#b8913f" stroke-width="2"/></svg>');

const CSS = `
#hud #jk-chap, #hud #jk-prog, #hud #jk-map, #hud #jk-vit { font-family:var(--iro-ji,) "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif; color:var(--iro-washi,#f3ead6); }
#hud #jk-chap { position:absolute; left:calc(16px + env(safe-area-inset-left, 0px)); top:calc(12px + env(safe-area-inset-top, 0px)); display:flex; align-items:center; gap:10px; pointer-events:none; max-width:calc(100% - 260px); }
#hud #jk-chap .jk-band { display:flex; align-items:center; gap:6px; padding:3px 14px 3px 6px; background:linear-gradient(90deg, rgba(var(--iro-sumi-0-c,10,8,6),.92) 0%, rgba(var(--iro-sumi-c,20,16,12),.86) 70%, rgba(var(--iro-sumi-c,20,16,12),0) 100%); border-left:3px solid var(--iro-kin,#b8913f); font-size:15px; letter-spacing:.08em; white-space:nowrap; text-shadow:0 1px 2px #000; }
#hud #jk-chap .jk-band i { display:inline-flex; width:20px; height:20px; color:var(--iro-kin-2,#d9b45a); }
#hud #jk-chap .jk-band i svg { width:100%; height:100%; }
#hud #jk-chap ol { list-style:none; display:flex; align-items:center; margin:0; padding:0; }
#hud #jk-chap li { display:flex; align-items:center; font-size:12px; color:var(--iro-washi-2,#cfc4ad); white-space:nowrap; text-shadow:0 1px 2px #000,0 0 3px #000; }
#hud #jk-chap li + li::before { content:""; width:14px; height:2px; margin:0 4px; background:var(--iro-kin-4,#8a7340); }
#hud #jk-chap li b { display:inline-block; width:10px; height:10px; margin-right:4px; border-radius:50%; border:2px solid var(--iro-kin-4,#8a7340); background:var(--iro-sumi,#1a1610); box-sizing:border-box; }
#hud #jk-chap li.done b { background:var(--iro-kin-2,#d9b45a); border-color:var(--iro-kin-2,#d9b45a); }
#hud #jk-chap li.now b { width:12px; height:12px; background:var(--iro-shu,#e0392b); border-color:var(--iro-shu-1,#ffb3a8); box-shadow:0 0 6px var(--iro-shu-2,#ff3b2a); }
#hud #jk-chap li.now { color:var(--iro-washi-0,#fff); font-weight:700; }
#hud #jk-prog { position:absolute; left:calc(16px + env(safe-area-inset-left, 0px)); top:calc(52px + env(safe-area-inset-top, 0px)); box-sizing:border-box; width:236px; padding:8px 10px 8px; background:rgba(var(--iro-sumi-0-c,14,11,8),.84); border:1px solid var(--iro-kin,#b8913f); box-shadow:inset 0 0 0 2px rgba(var(--iro-sumi-0-c,14,11,8),.9), inset 0 0 0 3px rgba(var(--iro-kin-c,184,145,63),.35), 0 2px 8px rgba(0,0,0,.5); cursor:pointer; pointer-events:auto; }
#hud #jk-prog:focus-visible { outline:3px solid var(--iro-kin-1,#fff3ba); outline-offset:2px; }
#hud #jk-prog h5 { margin:0 0 4px; padding-bottom:3px; border-bottom:1px solid rgba(var(--iro-kin-c,184,145,63),.5); font-size:15px; letter-spacing:.14em; color:var(--iro-washi,#f3e2b4); font-weight:700; }
#hud #jk-prog ul { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:2px; }
#hud #jk-prog li { display:grid; grid-template-columns:16px 1fr; align-items:center; gap:6px; font-size:13px; line-height:1.35; color:var(--iro-washi,#e8dfcc); }
#hud #jk-prog li i { width:14px; height:14px; color:var(--iro-kin-2,#d9b45a); }
#hud #jk-prog li i svg { width:100%; height:100%; display:block; }
#hud #jk-prog li.now { color:var(--iro-washi-0,#fff); font-weight:700; font-size:15px; }
#hud #jk-prog li.now i { color:var(--iro-shu-2,#ff4a36); filter:drop-shadow(0 0 4px rgba(var(--iro-shu-2-c,255,60,40),.9)); }
#hud #jk-prog li.lock { color:var(--iro-washi-4,#9d9484); }
#hud #jk-prog li.lock i { color:var(--iro-washi-5,#8a8274); }
#hud #jk-prog li.open { color:var(--iro-washi,#e8dfcc); }
#hud #jk-prog li.open i { color:var(--iro-washi,#f3ead6); }
#hud #jk-prog li.done span { color:var(--iro-washi-2,#cfc4ad); }
#hud #jk-prog .jk-rate { display:flex; align-items:center; gap:6px; margin-top:6px; font-size:12px; color:var(--iro-washi,#f3e2b4); font-variant-numeric:tabular-nums; white-space:nowrap; }
#hud #jk-prog .jk-rate i { flex:1; height:6px; background:var(--iro-sumi-4,#3a3226); border:1px solid var(--iro-sumi-5,#6b5a33); }
#hud #jk-prog .jk-rate b { display:block; height:100%; width:0; background:linear-gradient(90deg,var(--iro-kin-4,#a8822f),var(--iro-kin-2,#f0cf6a)); transition:width .4s; }
#hud #jk-prog .jk-dist { margin-top:4px; font-size:13px; color:var(--iro-kin-1,#fff3ba); font-variant-numeric:tabular-nums; }
#hud #jk-prog .jk-dist[hidden] { display:none; }
#hud #jk-prog.jk-flash { animation:jk-flash .9s ease-out 1; }
@keyframes jk-flash { 0% { border-color:var(--iro-kin-1,#fff3ba); box-shadow:0 0 0 2px var(--iro-kin-2,#f0cf6a), 0 0 18px var(--iro-kin-2,#f0cf6a); } 100% { } }
body.rm #hud #jk-prog.jk-flash { animation:none; }
@media (prefers-reduced-motion:reduce) { #hud #jk-prog.jk-flash { animation:none; } #hud #jk-prog .jk-rate b { transition:none; } }
/* K365 クラウド（刀根坂 874×402）：敵の▼が右上の地図の上に重なって地図が読めなかった。地図を▼より上の層に */
/* K1916 乙：パソコンの操作の一覧（本文20px・見出し22px・幅七割）・止めた札（18px 以上）・大きい地図（高さいっぱい）。?k1916=0 で前 */
@media (min-width:1100px){
html:not(.touch):not(.k1916off) body #screen .wrap:has(#help-close){zoom:1 !important;width:70vw !important;max-width:70vw !important;padding-top:0 !important;padding-bottom:0 !important;margin-top:auto;margin-bottom:auto}
html:not(.touch):not(.k1916off) body #screen .wrap:has(#help-close) :is(.keys,.keys *,.note,li,summary,.btn){font-size:20px !important}
html:not(.touch):not(.k1916off) body #screen .wrap:has(#help-close) .keys>div{white-space:nowrap;min-height:0 !important;padding-top:2px !important;padding-bottom:2px !important}
html:not(.touch):not(.k1916off) body #screen .wrap:has(#help-close) :is(h1,.eyebrow){font-size:22px !important;margin:4px 0 0 !important}
html:not(.touch):not(.k1916off) body #screen .wrap:has(#help-close)>div:not([class]){height:4px !important}
html:not(.touch):not(.k1916off) body #screen .wrap:has(#help-close) :is(p,ul){margin-top:2px !important;margin-bottom:2px !important}
html:not(.touch):not(.k1916off) body #screen .wrap:has(#help-close) li{margin:0 !important;padding-top:0 !important;padding-bottom:0 !important;min-height:0 !important;line-height:1.5}
html:not(.touch):not(.k1916off) body #screen .wrap:has(#help-close) :is(summary,.btn){min-height:44px !important;margin:0 !important}
}
@media (min-width:1100px){html:not(.touch):not(.k1916off) body #screen .wrap:has(#help-close) .keys{display:grid !important;grid-template-columns:1fr 1fr !important;width:100% !important;max-width:none !important;row-gap:6px !important}}
@media (min-width:1100px){
html:not(.touch):not(.k1916off) body #pause#pause :is([class*="wp-"], [class*="wp-"] span, [class*="wp-"] em, [class*="wp-"] div, [class*="wp-"] p, [class*="wp-"] b, .k1488-leg span, summary, summary.note, label.note, .btn, a.btn){font-size:18px !important}
html:not(.touch):not(.k1916off) body #pause#pause .wp-b{gap:6px !important}
html:not(.touch):not(.k1916off) body #pause#pause .wp-th{width:44px !important;min-width:44px !important}
html:not(.touch):not(.k1916off) body #pause#pause .wp-body{grid-template-columns:max-content minmax(0,1fr) !important}
html:not(.touch):not(.k1916off) body #pause#pause .wp-bn{white-space:nowrap}
html:not(.touch):not(.k1916off) body #pause#pause .wp-b em{padding-left:3px !important;padding-right:3px !important;min-width:0 !important;white-space:nowrap;flex:none}
html:not(.touch):not(.k1916off) body #pause#pause .pmenu{width:min(1240px,94vw) !important;max-width:min(1240px,94vw) !important;grid-template-columns:260px minmax(0,1fr) !important}
html:not(.touch):not(.k1916off) body #pause#pause .pmenu>.wp{width:auto !important;max-width:none !important}
}
@media (min-width:1100px){html:not(.touch):not(.k1916off) body #hud#hud#hud #bigmap#bigmap{width:min(calc(100vh - 32px), calc(100vw - 100px)) !important;height:min(calc(100vh - 32px), calc(100vw - 100px)) !important;left:calc((100vw - min(calc(100vh - 32px), calc(100vw - 100px)) - 60px) / 2) !important;top:16px !important;bottom:auto !important;right:auto !important;margin:0 !important}}
/* K1916 乙：パソコンは顔と命の棒が小さい */
@media (min-width:1100px) and (min-height:600px) { html:not(.touch):not(.k1916off) body #hud#hud #jk-vit { zoom:1.35; } }
#hud #jk-map { z-index:3; position:absolute; right:calc(16px + env(safe-area-inset-right, 0px)); top:calc(12px + env(safe-area-inset-top, 0px)); width:172px; height:172px; box-sizing:border-box; border:2px solid var(--iro-kin,#b8913f); box-shadow:0 0 0 1px var(--iro-sumi-0,#0e0b08), 0 2px 8px rgba(0,0,0,.55); background:var(--iro-sumi,#1a1610); cursor:pointer; pointer-events:auto; }
#hud #jk-map:focus-visible { outline:3px solid var(--iro-kin-1,#fff3ba); outline-offset:2px; }
/* 11/17 クラウド k365-cloud-42（八尾若江 act bot：長押しの作業札を押した指の下に右上の地図）：作業札が出ている間は地図を指で押せなくし、指を札へ通す */
#hud:has(:is(#mission-goal.fire-action, #prompt.work-action):not([hidden])) #jk-map { pointer-events:none; }
#hud #jk-vit { position:absolute; left:calc(16px + env(safe-area-inset-left, 0px)); bottom:calc(12px + env(safe-area-inset-bottom, 0px)); display:flex; align-items:center; gap:8px; padding:4px 10px 4px 4px; background:rgba(var(--iro-sumi-0-c,14,11,8),.8); border:1px solid var(--iro-kin,#b8913f); pointer-events:none; }
#hud #jk-vit canvas { width:56px; height:56px; display:block; border:3px solid var(--iro-kin,#dcb24f); box-shadow:inset 0 0 0 1px #000, 0 0 0 1px #000, 0 0 7px rgba(var(--iro-kin-2-c,240,207,106),.6); background:var(--iro-sumi-3,#2a241b); }
#hud #jk-vit .jk-bars { display:flex; flex-direction:column; gap:5px; width:236px; }
/* 顔の横は名だけ。肩書きを省き、携帯でも読める字にする。 */
#hud #jk-vit .jk-name { font-size:max(20px, calc(20px * var(--text-scale, 1))); line-height:1.3; color:var(--iro-washi,#f3ead6); font-weight:700; text-shadow:0 1px 2px #000; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
#hud #jk-vit .jk-row { display:grid; grid-template-columns:6em 1fr; align-items:center; gap:8px; font-size:max(18px, calc(18px * var(--text-scale, 1))); line-height:1.3; color:var(--iro-washi-0,#fff); font-weight:700; text-shadow:0 1px 2px #000; }
#hud #jk-vit .jk-hp i { height:10px; background:var(--iro-sumi-0,#050505); border:1px solid var(--iro-kin,#dcb24f); box-shadow:0 0 0 1px #000, 0 0 4px rgba(var(--iro-kin-2-c,240,207,106),.45); display:block; }
#hud #jk-vit .jk-hp b { display:block; height:100%; width:100%; background:linear-gradient(var(--iro-moegi-2,#5fd06a),var(--iro-moegi,#2f9a3e)); }
#hud #jk-vit .jk-hp.low b { background:linear-gradient(var(--iro-kin-2,#e4c24a),var(--iro-kin,#b08a1e)); }
#hud #jk-vit .jk-hp.crit b { background:linear-gradient(var(--iro-shu-2,#f05a46),var(--iro-shu-4,#a8261a)); }
#hud #jk-vit .jk-sta i { display:grid; grid-template-columns:repeat(4,1fr); gap:3px; height:8px; }
#hud #jk-vit .jk-sta s { display:block; height:100%; background:var(--iro-sumi-3,#2a241b); border:1px solid var(--iro-sumi-5,#6b5a33); box-sizing:border-box; position:relative; overflow:hidden; text-decoration:none; }
#hud #jk-vit .jk-sta s b { position:absolute; left:0; top:0; bottom:0; width:100%; background:linear-gradient(var(--iro-kin-2,#f0cf6a),var(--iro-kin,#b8913f)); }
#hud #jk-vit .jk-sta.out s { border-color:var(--iro-shu-4,#a8261a); }
/* 休むと戻る案内（kaito 11/2 Q「何もしないと疲れが取れる、という案内は左下にたまに出してよい。HP も何もしなければ少しずつ戻る」） */
#hud #jk-vit .jk-rest { position:absolute; left:0; bottom:calc(100% + 6px); display:flex; align-items:center; gap:6px; padding:4px 10px; background:rgba(var(--iro-sumi-0-c,14,11,8),.86); border:1px solid var(--iro-kin,#b8913f); font-size:14px; line-height:1.3; color:var(--iro-washi,#f3ead6); white-space:nowrap; text-shadow:0 1px 2px #000; opacity:0; transition:opacity .5s; }
#hud #jk-vit .jk-rest.on { opacity:1; }
#hud #jk-vit .jk-rest svg { width:18px; height:18px; flex:none; }
#hud #jk-vit .jk-row.regen i { box-shadow:0 0 6px rgba(var(--iro-kin-2-c,240,207,106),.9); }
#hud #jk-vit .jk-hp.regen i { box-shadow:0 0 6px rgba(var(--iro-moegi-2-c,95,208,106),.9); }
body.rm #hud #jk-vit .jk-rest { transition:none; }
#hud :is(#jk-chap,#jk-prog,#jk-map,#jk-vit)[hidden] { display:none !important; }
html:root body #hud:has(#jk-prog:not([hidden])) #h-prog.goal-mode { display:none !important; }
body:has(#pause:not([hidden])) #hud :is(#jk-chap,#jk-prog,#jk-map,#jk-vit) { visibility:hidden; }
/* 11/18 クラウドな（河田 act bot：長押しの作業札を押した指の下に右上の地図）：作業札が出ている間は地図が指を受けず、下の作業札へ届く */
body #hud:is(:has(#mission-goal.fire-action:not([hidden])),:has(#prompt button[data-work]:not([hidden]))) #jk-map { pointer-events:none; }  /* 11/18 グ三（越前 act bot 94秒：#prompt の作業釦にも同じ） */
#hud.photo :is(#jk-chap,#jk-prog,#jk-map,#jk-vit), #hud.ending :is(#jk-chap,#jk-prog,#jk-map), #hud:has(#bigmap:not([hidden])) :is(#jk-prog,#jk-map,#jk-chap) { display:none !important; }
/* 前の札は畳む（任務の一行・小さな丸い地図・左下の体力の束）。号令の釦は地図の下に残す。 */
html:root body #hud#hud.jk.prog-on #h-prog#h-prog, html:root body #hud#hud.jk.jk:not(.prog-on) #h-prog#h-prog { top:calc(196px + env(safe-area-inset-top, 0px)) !important; background:none !important; border:0 !important; padding:0 !important; animation:none !important; }
html:root body #hud#hud.jk #h-prog#h-prog > :is(.pg-st,.pg-next,.pg-dots,.pg-time,.pg-context) { display:none !important; }
/* 戦の進行の札が無い戦（豊臣編など）：任務の一行が右上の小さな地図の下に潜って切れていた（11/2 1.6.5 の店の写真）。地図の下へ下げる */
html:root body #hud#hud.jk-map-on:not(.jk) #h-prog#h-prog { top:calc(196px + env(safe-area-inset-top, 0px)) !important; }
/* 両軍の人数の棒（hud_army.js の #tugbar）が左上の章の帯と同じ高さで重なっていた（11/2 1.6.5 の店の写真）。章の帯の下へ */
html:root body #hud.jk #tugbar { top:calc(48px + env(safe-area-inset-top, 0px)) !important; }
/* 「戦の進行」の札が出ている時は、右上の「目標」の札（hud_goals.js）を重ねて出さない（同じ目標が二つ並んで見えた。J を正にする） */
html:root body #hud#hud.jk.prog-on:has(#jk-prog:not([hidden])) #h-prog#h-prog.goal-mode { display:none !important; }
html:root body #hud#hud.jk-map-on :is(#minimap#minimap,#fieldmap#fieldmap,#maphint#maphint) { display:none !important; }
html:root body #hud#hud.jk-vit-on .bl { display:none !important; }
/* 11/8 critic60 有岡（五1・五6）：始まりの札の下に古い「気力・士気」の棒が出て、札を閉じると「命・疲れ」に替わった。札の間も古い棒は出さない */
html:root body #hud#hud:has(#intro:not([hidden])) .bl { display:none !important; }
/* 左の地図は要らない（kaito 11/2 Q「右上の地図があるから」）。戦の終わりの後も出さない */
html:root body #hud#hud.q-nomap :is(#minimap#minimap,#fieldmap#fieldmap,#maphint#maphint) { display:none !important; }
html:root body #hud#hud.jk.jk.prog-on:has(#jk-prog) #battle-notices:not(.choosing):not(.pg-x) { left:auto !important; right:calc(16px + env(safe-area-inset-right, 0px)) !important; top:calc(196px + env(safe-area-inset-top, 0px)) !important; bottom:auto !important; width:min(300px, 34vw) !important; max-width:34vw !important; max-height:calc(100% - 330px) !important; }
/* 両軍の人数の棒は章の帯の下へ（章の戦の並びが長いと帯が真ん中まで延びて棒に重なる）。 */
html:root body #hud:has(#jk-chap:not([hidden])) #tugbar { top:calc(42px + env(safe-area-inset-top, 0px)); width:min(320px, 32vw); }
@media (min-height:700px) and (min-width:1100px) { html:root body #hud:has(#jk-chap:not([hidden])) #tugbar { top:calc(52px + env(safe-area-inset-top, 0px)); } }
/* 触る端末：左上の止める・地図・視点の釦を避ける。 */
html.touch #hud #jk-chap { top:calc(12px + env(safe-area-inset-top, 0px)); left:calc(max(16px, env(safe-area-inset-left, 0px) + 12px) + 64px); }
html.touch #hud #jk-prog { left:calc(max(16px, env(safe-area-inset-left, 0px) + 12px) + 64px); }
html.touch.tc-low #hud #jk-chap { left:calc(max(16px, env(safe-area-inset-left, 0px) + 12px) + 172px); top:calc(10px + env(safe-area-inset-top, 0px)); max-width:calc(100% - 172px - 140px); }
html.touch.tc-low #hud #jk-prog { left:calc(max(16px, env(safe-area-inset-left, 0px) + 12px)); top:calc(62px + env(safe-area-inset-top, 0px)); }
html.inframe.touch.tc-low #hud #jk-prog { top:calc(122px + env(safe-area-inset-top, 0px)); }
@media (max-height:500px) {
 #hud #jk-chap .jk-band { font-size:13px; padding:2px 10px 2px 4px; }
 #hud #jk-chap li { font-size:12px; }
 #hud #jk-chap li:not(.now) span { display:none; }
 #hud #jk-prog { width:192px; padding:5px 8px 6px; }
 #hud #jk-prog h5 { font-size:13px; margin-bottom:2px; }
 #hud #jk-prog li { font-size:12px; line-height:1.3; }
 #hud #jk-prog li.now { font-size:13px; }
 #hud #jk-prog .jk-rate { margin-top:3px; }
 #hud #jk-prog .jk-dist { margin-top:2px; font-size:12px; }
 #hud #jk-map { width:104px; height:104px; top:calc(8px + env(safe-area-inset-top, 0px)); right:calc(8px + env(safe-area-inset-right, 0px)); }
 #hud #jk-vit { bottom:calc(8px + env(safe-area-inset-bottom, 0px)); padding:3px 8px 3px 3px; }
 #hud #jk-vit .jk-name { font-size:max(22px, calc(22px * var(--text-scale, 1))); }
 #hud #jk-vit .jk-row { font-size:max(20px, calc(20px * var(--text-scale, 1))); }
 #hud #jk-vit canvas { width:44px; height:44px; }
 #hud #jk-vit .jk-bars { width:236px; max-width:calc(100vw - 104px); gap:4px; }
 html:root body #hud#hud.jk.prog-on #h-prog#h-prog, html:root body #hud#hud.jk.jk:not(.prog-on) #h-prog#h-prog, html:root body #hud#hud.jk.jk.prog-on:has(#jk-prog) #battle-notices:not(.choosing):not(.pg-x) { top:calc(120px + env(safe-area-inset-top, 0px)) !important; }
 html:root body #hud#hud.jk.jk.prog-on:has(#jk-prog) #battle-notices:not(.choosing):not(.pg-x) { max-height:calc(100% - 240px) !important; }
 html:root body #hud#hud.jk-map-on:not(.jk) #h-prog#h-prog { top:calc(120px + env(safe-area-inset-top, 0px)) !important; }
 html:root body #hud.jk #tugbar { top:calc(38px + env(safe-area-inset-top, 0px)) !important; }
}
@media (min-height:700px) and (min-width:1100px) {
 #hud #jk-chap .jk-band { font-size:17px; }
 #hud #jk-chap li { font-size:14px; }
 #hud #jk-prog { width:290px; top:calc(58px + env(safe-area-inset-top, 0px)); }
 #hud #jk-prog h5 { font-size:17px; }
 #hud #jk-prog li { font-size:15px; }
 #hud #jk-prog li.now { font-size:17px; }
 #hud #jk-prog .jk-rate, #hud #jk-prog .jk-dist { font-size:14px; }
 #hud #jk-map { width:208px; height:208px; }
 #hud #jk-vit canvas { width:72px; height:72px; }
 #hud #jk-vit .jk-bars { width:260px; gap:7px; }
 #hud #jk-vit .jk-hp i { height:12px; }
 #hud #jk-vit .jk-sta i { height:10px; }
 html:root body #hud#hud.jk.prog-on #h-prog#h-prog, html:root body #hud#hud.jk.jk:not(.prog-on) #h-prog#h-prog, html:root body #hud#hud.jk.jk.prog-on:has(#jk-prog) #battle-notices:not(.choosing):not(.pg-x) { top:calc(236px + env(safe-area-inset-top, 0px)) !important; }
 html:root body #hud#hud.jk-map-on:not(.jk) #h-prog#h-prog { top:calc(236px + env(safe-area-inset-top, 0px)) !important; }
 html:root body #hud.jk #tugbar { top:calc(56px + env(safe-area-inset-top, 0px)) !important; }
}
/* 突く・守る（M）：丸い金の縁に槍と盾の絵、下に字。 */
html.touch body #tc .tb:is([data-b=atk],[data-b=guard]) { border-radius:50% !important; border:3px solid var(--iro-kin,#c9a24a) !important; box-shadow:0 0 0 2px rgba(var(--iro-sumi-0-c,14,11,8),.85), inset 0 0 0 2px rgba(var(--iro-sumi-0-c,14,11,8),.7), 0 3px 10px rgba(0,0,0,.5) !important; background:radial-gradient(circle at 50% 38%, rgba(var(--iro-sumi-4-c,64,52,36),.92), rgba(var(--iro-sumi-0-c,16,12,9),.92) 70%) !important; color:var(--iro-washi,#f3ead6) !important; font-family:var(--iro-ji,) "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif; display:flex !important; flex-direction:column; align-items:center; justify-content:flex-end; padding-bottom:8%; box-sizing:border-box; }
html.touch body #tc .tb:is([data-b=atk],[data-b=guard])::before { content:""; position:absolute; left:50%; top:14%; width:46%; height:46%; transform:translateX(-50%); background:var(--jk-ico) center/contain no-repeat; pointer-events:none; }
html.touch body #tc .tb[data-b=atk] { --jk-ico:url("${SPEAR}"); }
html.touch body #tc .tb[data-b=atk].w-gun { --jk-ico:url("${GUN_ICO}"); }
html.touch body #tc .tb[data-b=atk].w-bow { --jk-ico:url("${BOW_ICO}"); }
html.touch body #tc .tb[data-b=atk].w-sword { --jk-ico:url("${SWORD_ICO}"); }
html.touch body #tc .tb[data-b=guard] { --jk-ico:url("${SHIELD}"); }
html:root body #tc .tb:is([data-b=atk],[data-b=guard]) .name { position:absolute !important; left:0 !important; right:0 !important; top:auto !important; bottom:11% !important; max-width:none !important; margin:0 auto; padding:0 !important; background:none !important; font-size:15px !important; font-weight:700 !important; line-height:1.2 !important; letter-spacing:.1em; text-align:center; text-shadow:0 1px 2px #000; }
html:root body #tc .tb:is([data-b=atk],[data-b=guard]) .name::before { content:none !important; }
html.touch body #tc .tb:is([data-b=atk],[data-b=guard]) small { display:none !important; }
/* 12/17 kaito「守るは外そう」：上の丸の形の display:flex !important が [hidden] に勝ち、隠したはずの［守る］が戦の画面に出ていた。隠した丸は必ず隠す */
html.touch body #tc .tb:is([data-b=atk],[data-b=guard])[hidden] { display:none !important; }
html.touch body #tc .tb:is([data-b=atk],[data-b=guard]).on { border-color:var(--iro-kin-1,#fff3ba) !important; background:radial-gradient(circle at 50% 38%, rgba(var(--iro-kin-4-c,120,92,40),.95), rgba(var(--iro-sumi-2-c,30,22,12),.95) 70%) !important; }
html.touch body #tc .tb[data-b=guard].jk-tired { border-color:var(--iro-shu-4,#a8261a) !important; }
/* 11/9 kaito（夜）：小地図は全ステージで出さない → 11/15 kaito（K315・K324）「右上に前のような地図を出し、遠くにも軍勢がいると分かる」で全部の戦に戻した */
/* 11/15 kaito K315：def.mapBack の戦（天王寺）は右上の地図を戻す。写真・終わり・大きな地図・止めた間は出さない */
html:root body #hud#hud#hud#hud:is(.map-back,.map-corner):not(.photo):not(.ending):not(:has(#bigmap:not([hidden]))) #jk-map:not([hidden]) { display:block !important; }
/* 11/16 MacBook天王寺-広さ（K315「右上に前のような地図」・bot で #h-prog と #jk-map の重なり 200 回）：def.mapBack の戦は地図を右上の角に据え、
   任務と両軍の数の札（#h-prog）はその左に並べる（前の写真の形）。札の丈を測って地図を下へずらす事をしないので、札が伸びても重ならない */
html:root body #hud#hud#hud#hud:is(.map-back,.map-corner) #jk-map#jk-map { top:calc(12px + env(safe-area-inset-top, 0px)) !important; }
/* 札を左へ寄せた分、天王寺の使番の声（#center-call・b_k15 の 30vw〜62vw）を左へ寄せて札と重ねない */
html:root body #hud#hud#hud#hud.map-back #center-call#center-call { left:22vw !important; width:28vw !important; }
html:root body #hud#hud#hud#hud:is(.map-back,.map-corner) #h-prog#h-prog#h-prog { right:calc(16px + 172px + 10px + env(safe-area-inset-right, 0px)) !important; max-width:min(340px, calc(100vw - 172px - 300px)) !important; }
@media (max-height:500px) {
 html:root body #hud#hud#hud#hud:is(.map-back,.map-corner) #jk-map#jk-map { top:calc(8px + env(safe-area-inset-top, 0px)) !important; }
 html:root body #hud#hud#hud#hud:is(.map-back,.map-corner) #h-prog#h-prog#h-prog { right:calc(8px + 104px + 8px + env(safe-area-inset-right, 0px)) !important; max-width:min(320px, calc(100vw - 104px - 300px)) !important; }
}
@media (min-height:700px) and (min-width:1100px) {
 html:root body #hud#hud#hud#hud:is(.map-back,.map-corner) #h-prog#h-prog#h-prog { right:calc(16px + 208px + 12px + env(safe-area-inset-right, 0px)) !important; max-width:min(380px, calc(100vw - 208px - 400px)) !important; }
}
/* 11/15 束F（K324・wide_field.js）：広い戦場の戦（def.wideMap）も同じく戻す（:has は hz-has の置き換えで崩れるので使わない） */
html:root body #hud#hud#hud#hud.wide-map:not(.photo):not(.ending) #jk-map:not([hidden]) { display:block !important; }
/* 11/9 見た目の確かめ：左下の命の札は幅の三割まで・名の字は小さめ（874×402 で 320px・37% だった）。#h-prog より下の層に置いて重ねない */
html:root body #hud#hud #jk-vit { max-width:30vw; box-sizing:border-box; z-index:1; }
html:root body #hud#hud #jk-vit canvas { width:44px; height:44px; }
html:root body #hud#hud #jk-vit .jk-bars { width:clamp(96px, 17vw, 150px); max-width:none; gap:3px; }
html:root body #hud#hud #jk-vit .jk-name { font-size:max(14px, calc(15px * var(--text-scale, 1))); }
html:root body #hud#hud #jk-vit .jk-row { font-size:max(12px, calc(13px * var(--text-scale, 1))); grid-template-columns:2.6em 1fr; gap:6px; }
/* 11/14 K105（kaito 11/4「左下の『体力 元気』の字は要らない」・字は一切使わない）：棒の見出しの字は画面に出さない。命は続きの棒、疲れは四つ区切りの棒の形で分かる（読み上げは aria-label のまま） */
html:root body #hud#hud #jk-vit .jk-row { grid-template-columns:1fr; }
html:root body #hud#hud #jk-vit .jk-row > span { display:none; }
`;

function build(root) {
  const style = document.createElement('style');
  style.id = 'jk-style';
  style.textContent = CSS; if (/[?&]k1916=0(&|$)/.test(globalThis.location?.search || '')) document.documentElement.classList.add('k1916off');
  document.head.appendChild(style);
  const chap = document.createElement('div');
  chap.id = 'jk-chap';
  chap.innerHTML = '<div class="jk-band"><span></span></div>';   // 左上は今の戦の名前だけ（kaito 11/2 P。章の名前・章の並び・家紋の印は出さない）
  const prog = document.createElement('div');
  prog.id = 'jk-prog';
  prog.setAttribute('role', 'button'); prog.tabIndex = 0;
  prog.setAttribute('aria-label', '目標。押すと合戦の進行を開く');
  prog.innerHTML = '<h5>目標</h5><ul></ul>';
  const open = (e) => { e.preventDefault(); e.stopPropagation(); window.__game?.openPause?.(); };
  prog.addEventListener('click', open);
  prog.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') open(e); });
  const map = document.createElement('canvas');
  map.id = 'jk-map';
  map.setAttribute('role', 'button'); map.tabIndex = 0;
  map.setAttribute('aria-label', '小さな地図。押すと大きな地図を開く');
  const big = (e) => { e.preventDefault(); e.stopPropagation(); window.__game?.toggleBigMap?.(); };
  map.addEventListener('click', big);
  map.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') big(e); });
  for (const el of [prog, map]) {
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    el.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
  }
  const vit = document.createElement('div');
  vit.id = 'jk-vit';
  vit.innerHTML = `<canvas width="${FACE}" height="${FACE}" aria-hidden="true"></canvas><div class="jk-bars"><div class="jk-name"></div><div class="jk-row jk-hp" role="img"><span>体力</span><i><b></b></i></div><div class="jk-row jk-sta" role="img"><span>疲れ</span><i><s><b></b></s><s><b></b></s><s><b></b></s><s><b></b></s></i></div></div>`;
  for (const el of [chap, prog, map, vit]) root.appendChild(el);
  return {
    root, chap, prog, map, vit, style,
    mapG: map.getContext('2d'), face: vit.querySelector('canvas'), faceG: vit.querySelector('canvas').getContext('2d'),
    band: chap.querySelector('.jk-band span'), line: chap.querySelector('ol'),
    list: prog.querySelector('ul'), rateT: prog.querySelector('.jk-rate span'), rateB: prog.querySelector('.jk-rate b'), dist: prog.querySelector('.jk-dist'),
    lastHp: 0, lastSta: 0, regenT: 0,
    nameEl: vit.querySelector('.jk-name'), hp: vit.querySelector('.jk-hp'), hpB: vit.querySelector('.jk-hp b'), sta: vit.querySelector('.jk-sta'), staB: [...vit.querySelectorAll('.jk-sta s b')],
    rt: null, mapT: 0, bg: null, cache: {}, faceAt: 0, faceOk: false, target: null, targetAt: 0, stageKey: '',
  };
}

const put = (s, k, v, f) => { if (s.cache[k] !== v) { s.cache[k] = v; f(v); } };

// 地形の下絵（戦ごとに一度）。高さの陰・川や田の水・道・森（groves）
function buildTerrain(rt) {
  const w = rt.world;
  const half = w?.half || 200;
  const N = BG_N, step = half * 2 / N;
  const cv = document.createElement('canvas'); cv.width = cv.height = N;
  const g = cv.getContext('2d');
  const img = g.createImageData(N, N), d = img.data;
  const H = new Float32Array((N + 1) * (N + 1));
  let lo = Infinity, hi = -Infinity;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    let h = 0;
    try { h = w.heightAt(-half + i * step, -half + j * step); } catch (e) { h = 0; }
    if (!Number.isFinite(h)) h = 0;
    H[j * (N + 1) + i] = h; if (h < lo) lo = h; if (h > hi) hi = h;
  }
  const span = Math.max(1, hi - lo);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = H[j * (N + 1) + i], b = H[j * (N + 1) + i + 1], c = H[(j + 1) * (N + 1) + i];
    const shade = Math.max(0.55, Math.min(1.25, 1 + ((a - b) * 0.8 + (a - c) * 0.6) / step * 0.9));
    const e = (a - lo) / span;
    let r = 70 + e * 50, gg = 84 + e * 34, bb = 48 + e * 22;
    const x = -half + (i + 0.5) * step, z = -half + (j + 0.5) * step;
    let water = false, road = false;
    try { water = (w.waterDepthAt ? w.waterDepthAt(x, z) > 0.05 : false) || !!w.inWaterAt?.(x, z); } catch (err) { water = false; }
    if (!water) try { road = !!w.onRoad?.(x, z); } catch (err) { road = false; }
    if (water) { r = 58; gg = 104; bb = 138; }
    else if (road) { r = 168; gg = 146; bb = 102; }
    else { r *= shade; gg *= shade; bb *= shade; }
    const k = (j * N + i) * 4;
    d[k] = r; d[k + 1] = gg; d[k + 2] = bb; d[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // 森：濃い緑の丸
  const toPx = (v) => (v + half) / step;
  g.fillStyle = 'rgba(26,48,24,.82)';
  for (const gr of rt.def.groves || []) {
    if (!Number.isFinite(gr.x) || !Number.isFinite(gr.z)) continue;
    g.beginPath(); g.arc(toPx(gr.x), toPx(gr.z), Math.max(1.5, (gr.r || 10) / step), 0, Math.PI * 2); g.fill();
  }
  return { cv, half, step };
}

// 今の段の相手（段の文に名のある武将）を探す。無ければ行き先のピン
function findTarget(s, rt, line) {
  if (s.target && s.target.alive && !s.target.gone && rt.t < s.targetAt) return s.target;
  s.targetAt = rt.t + 1.5; s.target = null;
  if (!line) return null;
  const me = rt.player.u.team;
  for (const u of rt.army.units) {
    if (!u.alive || u.gone || u.team === me || !u.name || u.name.length < 2) continue;
    if (line.includes(u.name)) { s.target = u; break; }
  }
  return s.target;
}

// 任務の手引きが今つけている印（守る人・行き先）の点。▼も任務の行き先も無い段で、地図だけは行き先を示す（11/18 K315 墨俣の運ぶ人の護衛）
function guideMarkPoint(rt) {
  const m = rt.missionGuide?.marker;
  if (!m) return null;
  const person = typeof m.guidePerson === 'function' ? m.guidePerson() : m.guidePerson;
  if (person?.alive && !person.gone) return person.pos;
  const p = typeof m.pos === 'function' ? m.pos() : null;
  return p && Number.isFinite(p.x) && Number.isFinite(p.z) ? p : null;
}

const NO_ARMIES = [];
const K696JK = (() => { try { return new URLSearchParams(location.search).get('k696jk') !== '0'; } catch (e) { return true; } })();
// 12/30 K1226s（kaito 12/26「地図には赤い点が群がっているのに、行っても敵がいない」天王寺の任務2）：赤い点は前から本物の兵の居場所だが、砦を囲む赤い塊（mapBlobs）は
//   寄せ手が居なくなった所にも残っていた（描かずの流し 200 秒：本人の 45m 内の塊 26 回のうち 14 回は 20m 内に敵 0）。塊の中と縁から十mに本物の敵が一人でも居る時だけ描く。?k1226s=0 で前
const K1226S = typeof location === 'undefined' || !/[?&]k1226s=0(&|$)/.test(location.search);
function foeIn(US, r, team) {
  const R2 = (Math.max(r.w || 10, r.d || 10) / 2 + 10) ** 2;
  for (let i = 0; i < US.length; i++) { const u = US[i]; if (u.alive && !u.gone && u.team !== team && u.team < 2 && !u.civ && !u.isStruct && !u.noTarget && (u.pos.x - r.x) ** 2 + (u.pos.z - r.z) ** 2 < R2) return true; }
  return false;
}
// K1860 の Y10：携帯の右上の地図（約56px）は印が重なって読めないので、自分・行き先・一番近い敵の固まりの三つだけにする（大きくしない）。
//   詳しい物は押して開く大きい地図にある。?k1860=0 で前
const K1860_MAP = typeof location === 'undefined' || !/[?&]k1860=0(&|$)/.test(location.search);
function k1860Foe(rt, P, team) {
  let best = null, bd = 1e18;
  for (let i = 0, US = rt.army.units; i < US.length; i++) {
    const u = US[i];
    if (!u.alive || u.gone || u.civ || u.isStruct || u.noTarget || u.fleeing || u.team === team || u.team > 1) continue;
    const d = (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2;
    if (d < bd) { bd = d; best = u; }
  }
  return best ? best.pos : null;
}
function drawMap(s, rt, goal, stg) {
  const cv = s.map, g = s.mapG;
  const css = Math.round(cv.clientWidth) || 104;
  const px = Math.min(2, window.devicePixelRatio || 1) * css | 0;
  if (cv.width !== px) cv.width = cv.height = px;
  const u1 = px / css, R = px / 2, P = rt.player.u.pos;
  // def.mapRange：戦ごとの地図の半径（天王寺 K315「遠くにも軍勢がいると分かる」）。広い戦場の戦（def.wideMap・束F）は 170 歩。無ければ 70 歩
  //   K341⑤（K324・K338 広さと右上の地図を全戦へ）：半径の無い戦は、歩ける枠（moveLim）の半分を半径に（70〜170 歩）。広い戦場ほど遠くの軍勢が地図に入る
  const RG = rt.def.mapRange || (rt.def.wideMap ? WIDE_RANGE : Math.max(RANGE, Math.min(WIDE_RANGE, ((rt.world?.def || rt.def).moveLim || 176) * 0.5))), k = R / RG;
  // 11/18 K358（iMac の検品・高遠「小さな地図の右半分が黒い」）：本人が戦場の端にいる時は、地図の中心を歩ける枠の内へ寄せ、
  //   枠の外（暗く塗る所）が半分を占めないようにする。寄せるのは半径の半分まで（本人の印は地図の中に残る）
  const me = { x: P.x, z: P.z };
  {
    const wd = rt.world?.def || rt.def, L = wd.moveLim || 176, pb = wd.playerBoundsAt?.(rt) || wd.playerBounds;
    const x0 = Math.max(-L, pb ? pb.minX : -L), x1 = Math.min(L, pb ? pb.maxX : L);
    const z0 = Math.max(-L, pb ? pb.minZ : -L, wd.fieldNorth ?? -L), z1 = Math.min(L, pb ? pb.maxZ : L);
    const pull = (v, lo, hi) => { const want = hi - lo > RG * 2 ? Math.max(lo + RG, Math.min(hi - RG, v)) : (lo + hi) / 2; return v + Math.max(-RG * 0.5, Math.min(RG * 0.5, want - v)); };
    me.x = pull(P.x, x0, x1); me.z = pull(P.z, z0, z1);
  }
  const mx = (x) => R + (x - me.x) * k, my = (z) => R + (z - me.z) * k;
  g.fillStyle = '#1a1610'; g.fillRect(0, 0, px, px);
  const bg = s.bg;
  if (bg) {
    const sx = (me.x - RG + bg.half) / bg.step, sy = (me.z - RG + bg.half) / bg.step, sw = RG * 2 / bg.step;
    g.imageSmoothingEnabled = true;
    try { g.drawImage(bg.cv, sx, sy, sw, sw, 0, 0, px, px); } catch (e) { /* 外れても下地のまま */ }
  }
  // K341⑤ 戦場の外の際：自分が歩ける枠（moveLim の四角と、その時の playerBounds の重なり）の外を暗く塗る。字は出さない
  {
    const wd = rt.world?.def || rt.def, L = wd.moveLim || 176, pb = wd.playerBoundsAt?.(rt) || wd.playerBounds;
    const x0 = Math.max(-L, pb ? pb.minX : -L), x1 = Math.min(L, pb ? pb.maxX : L);
    const z0 = Math.max(-L, pb ? pb.minZ : -L, wd.fieldNorth ?? -L), z1 = Math.min(L, pb ? pb.maxZ : L);
    const ax = mx(x0), bx = mx(x1), ay = my(z0), by = my(z1);
    if (ax > 0 || ay > 0 || bx < px || by < px) {
      g.fillStyle = 'rgba(6,5,4,.62)';
      g.beginPath(); g.rect(0, 0, px, px); g.rect(ax, ay, bx - ax, by - ay); g.fill('evenodd');
      g.strokeStyle = 'rgba(243,234,214,.5)'; g.lineWidth = 1.2 * u1; g.strokeRect(ax, ay, bx - ax, by - ay);
    }
  }
  // 城・砦・寺：小さな城の形の印（rt.sites と def.castle。目標の城は少し大きく金の縁）
  {
    const list = sitesOf(rt);
    const c = rt.def.castle;
    if (c && Number.isFinite(c.x) && Number.isFinite(c.z) && !list.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < 30)) list.push({ k: 'castle', x: c.x, z: c.z });
    let best = null, bd = 45;
    if (goal) for (const o of list) { const d = Math.hypot(o.x - goal.x, o.z - goal.z); if (d < bd) { bd = d; best = o; } }
    // 地図の外では、いちばん近い一つだけを縁に出す（行く先の向きの手がかり）
    let rim = null, rd = 450;
    for (const o of list) { const d = Math.hypot(o.x - me.x, o.z - me.z); if (d < rd) { rd = d; rim = o; } }
    // 12/05 クラウド 戸次川（写真 30秒）：鏡城と下の陣の印が縁の「北」の印に重なり、二つの城の形も互いに重なって読めなかった。
    //   北の印に掛かる城の印はその下へずらし、先に置いた印と重なる（目標でない）印は置かない
    const na0 = rt.def.mapNorth || 0, nr0 = R - 13 * u1;
    const nbx = na0 ? R + Math.sin(na0) * nr0 : 12 * u1, nby = na0 ? R - Math.cos(na0) * nr0 : 13 * u1;
    const put = [];
    for (const o of list) {
      const isGoal = o === best, h = (isGoal ? 11 : 7.5) * u1;
      let x = mx(o.x), y = my(o.z);
      if (x < -h || y < -h || x > px + h || y > px + h) {
        if (!isGoal && o !== rim) continue;
        // 目標の城が地図の外なら、その向きの縁に寄せる
        const dx = x - R, dy = y - R, L = Math.hypot(dx, dy) || 1, lim = R - h * 1.4;
        x = R + dx / L * lim; y = R + dy / L * lim;
      }
      if (Math.abs(x - nbx) < 9 * u1 + h && Math.abs(y - nby) < 9 * u1 + h) y = nby + 9 * u1 + h + 2 * u1;
      if (!isGoal && put.some((q) => Math.abs(q[0] - x) < h * 1.6 && Math.abs(q[1] - y) < h * 1.6)) continue;
      put.push([x, y]);
      drawCastleMark(g, x, y, h, isGoal ? '#fff3ba' : '#f3ead6', '#14120f', 1.5 * u1);
    }
  }
  // 桶狭間は頭上と同じ赤い▼、味方は青い丸。色だけで所属を覚えさせない。
  const raid = rt.def.missionStyle === 'raid';
  // 12/23 K696（kaito 11/26「何で茶会中に敵がマップに映ってる」）：大きな地図（hud_map.js）と同じく、静かな段は敵の点・塊・縁の帯・先手の旗・討つ相手を描かない（?k696jk=0 で前）
  const calm = K696JK && calmPhase(rt);
  const team = rt.player.u.team, dot = 1.8 * u1;
  const few = K1860_MAP && css < 80;
  const far = s.far || (s.far = new Uint16Array(FAR_BINS * 2)); far.fill(0);
  for (let pass = 0; !few && pass < (calm ? 1 : 2); pass++) {
    g.fillStyle = pass ? '#ff4636' : '#4ea6ff';
    g.beginPath();
    // 12/01 K738：毎コマ二度回る兵の巡りの for…of を番号で読む（同じ順・同じ値・入れ物を作らない）
    for (let ui = 0, US = rt.army.units; ui < US.length; ui++) {
      const u = US[ui];
      if (!u.alive || u.gone || u.isPlayer || u.civ || u.isStruct || u.noTarget || u.team > 1 || u.type === 'dummy' || u.type === 'porter') continue;
      if ((u.team !== team) !== !!pass) continue;
      const x = mx(u.pos.x), y = my(u.pos.z);
      if (x < 0 || y < 0 || x > px || y > px) {
        // 地図の外：向きだけ数える（K324 遠くにも軍勢がいると分かる）
        const a = Math.atan2(y - R, x - R);
        far[pass * FAR_BINS + ((Math.floor((a + Math.PI) / (Math.PI * 2) * FAR_BINS) % FAR_BINS + FAR_BINS) % FAR_BINS)]++;
        continue;
      }
      if (raid && pass) {
        g.moveTo(x - dot * 1.4, y - dot); g.lineTo(x + dot * 1.4, y - dot); g.lineTo(x, y + dot * 1.5); g.closePath();
      } else { g.moveTo(x + dot, y); g.arc(x, y, dot, 0, Math.PI * 2); }
    }
    g.fill();
  }
  // 11/21 ③（司令塔「関ヶ原の遠景の大軍が画面に写るのに小さな地図に出ない」）：遠景の軽い大軍（addDistantArmy の塊）も、
  //   大きな地図（hud_map.js）と同じく敵は赤・味方は青の淡い塊で出す。塊の位置を読むだけ（形も兵も作らない）。地図の外の塊は縁の帯に数える
  {
    const W = rt.world, sides = rt.def.sides || {};
    for (let ai = 0, AS = (!few && W?.armies) || NO_ARMIES; ai < AS.length; ai++) {
      const A = AS[ai];
      if (!A.mesh || !A.mesh.visible || A.rout || A.hidden || !A.off) continue;
      const n = (A.n || 0) - (A.took || 0);
      if (n < 6) continue;
      const e = A.mesh.matrixWorld.elements, ox = A.cx + A.off.x, oz = A.cz + A.off.z;
      const wx = e[0] * ox + e[8] * oz + e[12], wz = e[2] * ox + e[10] * oz + e[14];
      const at = A.team !== undefined ? A.team : sides.b && A.mon === sides.b.mon ? 1 : sides.a && A.mon === sides.a.mon ? 0 : ENEMY_MON.has(A.mon) ? 1 : 0;
      const pass = (at !== 0) !== (team !== 0) ? 1 : 0, x = mx(wx), y = my(wz);
      if (calm && pass) continue;
      if (x < 0 || y < 0 || x > px || y > px) {
        const a = Math.atan2(y - R, x - R);
        far[pass * FAR_BINS + ((Math.floor((a + Math.PI) / (Math.PI * 2) * FAR_BINS) % FAR_BINS + FAR_BINS) % FAR_BINS)] += n;
        continue;
      }
      // 広がりは塊の並ぶ広さ（hw0・hd0＝作った時の幅と奥行きの半分）。携帯は人数を間引くので、数からは見積もらない
      const hw = A.hw0 || Math.sqrt(n * 1.5 * 3) / 2, hd = A.hd0 || hw / 3;
      g.save(); g.translate(x, y); g.rotate(-(A.facing || 0));
      g.globalAlpha = .55; g.fillStyle = pass ? '#ff4636' : '#4ea6ff';
      g.beginPath(); g.ellipse(0, 0, Math.max(2.5 * u1, hw * k), Math.max(2 * u1, hd * k), 0, 0, Math.PI * 2); g.fill();
      g.restore(); g.globalAlpha = 1;
    }
  }
  // 地図の外の軍勢：その向きの縁に、人数に応じた長さの薄い帯（味方は青・敵は赤）。四人から
  for (let pass = 0; !few && pass < 2; pass++) {
    for (let i = 0; i < FAR_BINS; i++) {
      const n = far[pass * FAR_BINS + i];
      if (n < 4) continue;
      const a = (i + .5) / FAR_BINS * Math.PI * 2 - Math.PI, c = Math.cos(a), sn = Math.sin(a);
      const t = Math.min(R / Math.abs(c || 1e-6), R / Math.abs(sn || 1e-6)) - 3.5 * u1;
      const x = R + c * t, y = R + sn * t, len = Math.min(16, 5 + Math.sqrt(n) * 1.6) * u1;
      const along = Math.abs(c) * R > Math.abs(sn) * R ? [0, 1] : [1, 0];
      g.globalAlpha = .75; g.lineCap = 'round';
      g.strokeStyle = '#14120f'; g.lineWidth = 5 * u1;
      g.beginPath(); g.moveTo(x - along[0] * len / 2, y - along[1] * len / 2); g.lineTo(x + along[0] * len / 2, y + along[1] * len / 2); g.stroke();
      g.strokeStyle = pass ? '#ff4636' : '#4ea6ff'; g.lineWidth = 3 * u1; g.stroke();
      g.globalAlpha = 1; g.lineCap = 'butt';
    }
  }
  // 縁に寄せる（地図の外にいる相手も、その向きが分かるように）
  const lim = 9 * u1;
  const edge = (p) => [Math.max(lim, Math.min(px - lim, mx(p.x))), Math.max(lim, Math.min(px - lim, my(p.z)))];
  // 束F：布陣の表の備（wide_field.js の行）。本物が立つ前から、敵は赤・味方は青の淡い塊で描く。地図の外の備は縁に小さく寄せて向きを示す
  const wrows = !few && rt.def.wideMap && rt.flags.wide?.rows;
  if (wrows) for (const r of wrows) {
    if (r.spent || r.g) continue;
    const foe = r.team !== team;
    if (calm && foe) continue;
    let x = mx(r.x), y = my(r.z), out = x < 0 || y < 0 || x > px || y > px;
    if (out) [x, y] = edge(r);
    const rw = out ? 2.6 * u1 : Math.max(3 * u1, r.w * k * 0.5), rd = out ? 2.6 * u1 : Math.max(2 * u1, r.d * k * 0.5);
    g.globalAlpha = out ? 0.75 : 0.55; g.fillStyle = foe ? '#ff4636' : '#4ea6ff';
    g.beginPath(); g.ellipse(x, y, rw, rd, -(r.facing || 0), 0, Math.PI * 2); g.fill();
    g.globalAlpha = 1;
  }
  // 11/16 MacBook天王寺-広さ（K315「遠くにも軍勢がいると分かり、行けばいる」）：布陣の表で まだ立てずに取ってある備（fujin_place の lazy・天王寺）も、
  //   同じ淡い塊で描く（近づけば本物が立つ）。地図の外は縁に小さく寄せて向きを示す
  const pend = !few && rt.flags._fjPend;
  if (pend && pend.length) for (const r of pend) {
    const foe = r.side !== team;
    if (calm && foe) continue;
    let x = mx(r.x), y = my(r.z), out = x < 0 || y < 0 || x > px || y > px;
    if (out) [x, y] = edge(r);
    const rw = out ? 2.4 * u1 : Math.max(3 * u1, (r.w || 10) * k * 0.5), rd = out ? 2.4 * u1 : Math.max(2.4 * u1, (r.d || 10) * k * 0.6);
    g.globalAlpha = out ? 0.7 : 0.55; g.fillStyle = foe ? '#ff4636' : '#4ea6ff';
    g.beginPath(); g.ellipse(x, y, rw, rd, -(r.facing || 0), 0, Math.PI * 2); g.fill();
    g.globalAlpha = 1;
  }
  // 11/17 クラウド K365（K361 天王寺砦「右上の地図で見ても砦が全然囲われていない・あとどれだけ待てばよいか」）：
  //   戦の側が足す淡い塊（rt.flags.mapBlobs：{ x, z, w, d, side, facing, off }）。人の形の無い囲み（幟の林）と、近づく後詰を同じ塊で描く
  const blobs = !few && rt.flags.mapBlobs;
  if (blobs) for (const r of blobs) {
    if (r.off) continue;
    const foe = r.side !== team;
    if (calm && foe) continue;
    if (foe && K1226S && !foeIn(rt.army.units, r, team)) continue;
    let x = mx(r.x), y = my(r.z), out = x < 0 || y < 0 || x > px || y > px;
    if (out) [x, y] = edge(r);
    const rw = out ? 3.2 * u1 : Math.max(3 * u1, (r.w || 10) * k * 0.5), rd = out ? 3.2 * u1 : Math.max(2.4 * u1, (r.d || 10) * k * 0.5);
    g.globalAlpha = out ? 0.85 : 0.5; g.fillStyle = foe ? '#ff4636' : '#4ea6ff';
    g.beginPath(); g.ellipse(x, y, rw, rd, -(r.facing || 0), 0, Math.PI * 2); g.fill();
    g.globalAlpha = 1;
  }
  // 敵の先手（名に先手・先鋒・先陣のある隊）：赤い小旗（kaito 11/2 P）
  //   12/05 クラウド 戸次川（写真 30・175秒）：先手の組が幾つもある戦（島津の先手）は、縁に寄せた小旗が同じ所に二〜四本重なって
  //   束に見え読めなかった。先に立てた旗から旗一本分（十二画素）内の旗は立てない（一か所に一本）
  const vanAt = [];
  for (const gr of (!few && rt.army.groups) || []) {
    if (calm || gr.team === team || gr.team > 1 || !/先手|先鋒|先陣/.test(gr.name || '')) continue;
    let n = 0, cx = 0, cz = 0;
    for (const u of gr.units) if (u.alive && !u.gone && !u.fleeing) { n++; cx += u.pos.x; cz += u.pos.z; }
    if (n < 2) continue;
    const [x, y] = edge({ x: cx / n, z: cz / n }), h = 8 * u1;
    if (vanAt.some((q) => Math.abs(q[0] - x) < 12 * u1 && Math.abs(q[1] - y) < 12 * u1)) continue;
    vanAt.push([x, y]);
    g.lineWidth = 1.6 * u1; g.strokeStyle = '#14120f';
    g.beginPath(); g.moveTo(x - h * .5, y + h); g.lineTo(x - h * .5, y - h); g.stroke();
    g.beginPath(); g.moveTo(x - h * .5, y - h); g.lineTo(x + h, y - h * .45); g.lineTo(x - h * .5, y + h * .1); g.closePath();
    g.fillStyle = '#ff4636'; g.fill(); g.lineWidth = 1.2 * u1; g.strokeStyle = '#fff3ba'; g.stroke();
  }
  // 討つ相手（まだ済んでいない目標の字に名のある敵将）：金の縁の赤い丸。頭上の名前と同じ相手
  if (rt.t >= (s.foesAt || 0)) {
    s.foesAt = rt.t + 1.5;
    const want = (stg?.rows || []).filter((r) => r.state !== 'done' && /討|首/.test(r.text)).map((r) => r.text).join('|');
    s.foes = want ? rt.army.units.filter((u) => u.alive && !u.gone && u.team !== team && u.name && u.name.length >= 2 && want.includes(u.name)) : [];
  }
  if (few && !calm) {
    const f = k1860Foe(rt, P, team);
    if (f) { const [x, y] = edge(f); g.beginPath(); g.arc(x, y, 6 * u1, 0, Math.PI * 2); g.fillStyle = '#ff4636'; g.fill(); g.lineWidth = 2 * u1; g.strokeStyle = '#14120f'; g.stroke(); }
  }
  for (const u of calm || few ? [] : s.foes || []) {
    if (!u.alive || u.gone) continue;
    const [x, y] = edge(u.pos), r = 5.5 * u1;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = '#e0261a'; g.fill(); g.lineWidth = 2.4 * u1; g.strokeStyle = '#f0cf6a'; g.stroke();
    g.beginPath(); g.arc(x, y, r * .38, 0, Math.PI * 2); g.fillStyle = '#fff3ba'; g.fill();
  }
  // 桶狭間の行き先は景色と同じ穴のあるピン。敵の赤い印と分ける。
  // ほかの戦は本流の赤いひし形を保つ（遠い時は縁に）。
  if (goal) {
    let x = mx(goal.x), y = my(goal.z);
    x = Math.max(lim, Math.min(px - lim, x)); y = Math.max(lim, Math.min(px - lim, y));
    const h = 7 * u1;
    g.beginPath();
    if (raid) {
      g.moveTo(x, y + h); g.bezierCurveTo(x - h * 1.6, y - h * .4, x - h, y - h * 1.5, x, y - h * 1.5);
      g.bezierCurveTo(x + h, y - h * 1.5, x + h * 1.6, y - h * .4, x, y + h);
    } else { g.moveTo(x, y - h); g.lineTo(x + h * .75, y); g.lineTo(x, y + h); g.lineTo(x - h * .75, y); }
    g.closePath();
    g.fillStyle = raid ? '#f0cf6a' : '#e0261a'; g.fill(); g.lineWidth = 1.6 * u1; g.strokeStyle = raid ? '#14120f' : '#fff3ba'; g.stroke();
    if (raid) { g.beginPath(); g.arc(x, y - h * .6, h * .32, 0, Math.PI * 2); g.fillStyle = '#14120f'; g.fill(); }
  }
  // 12/08 城の居場所（def.mapCastles・map_castle.js）：城の形。遠ければ縁へ（kaito 12/04「地図に長篠城」）
  { const cs = !few && mapCastles(rt); if (cs) for (const c of cs) {
    let x = mx(c.x), y = my(c.z);
    const dx = x - R, dy = y - R, lim = R - 9 * u1, d = Math.max(Math.abs(dx), Math.abs(dy));
    if (d > lim) { x = R + dx / d * lim; y = R + dy / d * lim; }
    drawCastleIcon(g, x, y, 6.5 * u1);
  } }
  // 12/27 kaito2 K1226m（kaito「著名な武将が右上の地図のどこにいるか印と名前で」・既定で入・?k1226m=0 で前・docs/specs/k2_2_1227.md）：
  //   名のある武将を本人から近い順に六人まで。味方は金の菱形・敵は赤い四角（色だけに頼らない）、地図の外は縁へ寄せて小さく。名は重ならない三つまで。
  //   稲生・桶狭間の教えの地図と静かな段の敵は今のまま。兵の輪を一度読むだけ・入れ物は使い回し
  if (K1226M && rt.def.missionStyle !== 'lesson' && !raid) {
    const U = K1226M_U, RC = K1226M_R; let n = 0, nm = 0;
    for (let ui = 0, US = rt.army.units; ui < US.length; ui++) {
      const u = US[ui];
      if (!k1226mIs(u) || u.team > 1 || u.civ) continue;
      if (u.team !== team && (calm || (u.group && u.group.ambush))) continue;
      const dx = u.pos.x - P.x, dz = u.pos.z - P.z;
      n = k1226mPush(n, u, dx * dx + dz * dz);
    }
    g.save(); g.font = `700 ${12 * u1}px serif`; g.textBaseline = 'middle'; g.lineJoin = 'round';
    K1226M_STAT.draws++; K1226M_STAT.marks = n; K1226M_STAT.rim = 0;
    { const na = rt.def.mapNorth || 0, nr = R - 13 * u1, bx = na ? R + Math.sin(na) * nr : 12 * u1, by = na ? R - Math.cos(na) * nr : 13 * u1, ax = mx(P.x), ay = my(P.z), a = 6 * u1, b = 9 * u1; RC[0] = bx - b; RC[1] = by - b; RC[2] = bx + b; RC[3] = by + b; RC[4] = ax - a; RC[5] = ay - a; RC[6] = ax + a; RC[7] = ay + a;
      const gx = goal ? Math.max(lim, Math.min(px - lim, mx(goal.x))) : -99, gy = goal ? Math.max(lim, Math.min(px - lim, my(goal.z))) : -99; RC[8] = gx - a; RC[9] = gy - b; RC[10] = gx + a; RC[11] = gy + b; }   // 行き先の印
    for (let i = 0; i < n; i++) {
      const u = U[i]; U[i] = null;
      const ally = u.team === team, x0 = mx(u.pos.x), y0 = my(u.pos.z), x = Math.max(lim, Math.min(px - lim, x0)), y = Math.max(lim, Math.min(px - lim, y0)), out = x !== x0 || y !== y0;
      if (out) K1226M_STAT.rim++;
      const r = (out ? 3.6 : 4.8) * u1;
      g.beginPath();
      if (ally) { g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); }
      else g.rect(x - r * .82, y - r * .82, r * 1.64, r * 1.64);
      g.fillStyle = ally ? '#f0cf6a' : '#e0261a'; g.fill(); g.lineWidth = 1.5 * u1; g.strokeStyle = ally ? '#14120f' : '#fff3ba'; g.stroke();
      if (nm >= 3 || css < 110 && document.documentElement.classList.contains('k1825')) continue;   // K1825：小さい地図には名を書かない（12px 未満になり印を隠す）。印は残し、名は地図を押した大きな地図で見る
      // 名：印の右・左・下・上の順に、先に置いた名・本人の矢印・北の字・行き先の印（RC の頭の三つ）と重ならず地図に収まる所へ。どこも空かなければ置かない
      const label = isEn() ? i18nTr(u.name) || u.name : u.name, w = g.measureText(label).width, h = 7 * u1, gap = r + 2 * u1;
      let lx = 0, ly = 0, hit = true;
      for (let c = 0; c < 4 && hit; c++) {
        lx = c === 0 ? x + gap : c === 1 ? x - gap - w : Math.max(2 * u1, Math.min(px - 2 * u1 - w, x - w / 2)); ly = c === 2 ? y + gap + h : c === 3 ? y - gap - h : Math.max(8 * u1, Math.min(px - 8 * u1, y));
        hit = lx < 2 * u1 || lx + w > px - 2 * u1 || ly - h < u1 || ly + h > px - u1;
        for (let q = 0; q < nm + 3 && !hit; q++) hit = lx < RC[q * 4 + 2] + u1 && lx + w > RC[q * 4] - u1 && ly - h < RC[q * 4 + 3] && ly + h > RC[q * 4 + 1];
      }
      if (hit) continue;
      { const o = (nm + 3) * 4; RC[o] = lx; RC[o + 1] = ly - h; RC[o + 2] = lx + w; RC[o + 3] = ly + h; } nm++;
      g.textAlign = 'left'; g.lineWidth = 3 * u1; g.strokeStyle = 'rgba(14,11,8,.9)'; g.strokeText(label, lx, ly);
      g.fillStyle = ally ? '#fff3df' : '#ffc2b6'; g.fillText(label, lx, ly);
    }
    K1226M_STAT.names = nm;
    g.restore();
  }
  // 12/18 二人プレイ（kaito「ほかの遊び手の位置が右上の地図に」）：味方の遊び手は橙の矢印と短い名前。地図の外なら縁に向きの三角（coop_map_marks.js）。自分の矢印より先に描き、重なる時は自分を上に
  { const pe = mapPeers(rt); if (pe) for (const q of pe) {
    const x = mx(q.x), y = my(q.z), dx = x - R, dy = y - R, lim = R - 9 * u1, d = Math.max(Math.abs(dx), Math.abs(dy));
    if (d > lim) drawPeerEdge(g, R + dx / d * lim, R + dy / d * lim, Math.atan2(dx, -dy), 6.5 * u1, u1);
    else drawPeerArrow(g, x, y, Math.PI - (q.heading || 0), 7.5 * u1, u1, q.name);
  } }
  // 桶狭間の自分は白い矢じり。他の戦は青い矢印（向きは体の向き）。
  const hd = rt.player.u.heading ?? rt.player.yaw ?? 0;
  const sz = 8 * u1;
  if (K1496) drawYa(g, mx(P.x), my(P.z), Math.PI - hd, sz * 2.5, raid ? IRO.washi : IRO.aiHi, IRO.sumi, 9); else {
  g.save(); g.translate(mx(P.x), my(P.z)); g.rotate(Math.PI - hd);
  g.beginPath(); g.moveTo(0, -sz); g.lineTo(sz * .7, sz * .75); g.lineTo(0, sz * .3); g.lineTo(-sz * .7, sz * .75); g.closePath();
  g.lineWidth = 2 * u1; g.strokeStyle = '#0d1a2a'; g.stroke(); g.fillStyle = raid ? '#fff3df' : '#58b4ff'; g.fill();
  g.restore(); }
  // 北の印「北」（北＝-z を上に固定。英字は画面に出さない）
  //   def.mapNorth：戦の野の奥（-z）が北でない時、北の向き（上から時計回りの角）。印は縁のその向きに置き、赤い先をそちらへ向ける（稲生は奥が南東）
  const na = rt.def.mapNorth || 0, nr = R - 13 * u1;
  const nx = na ? R + Math.sin(na) * nr : 12 * u1, ny = na ? R - Math.cos(na) * nr : 13 * u1;
  g.fillStyle = 'rgba(14,11,8,.75)'; g.beginPath(); g.arc(nx, ny, 9 * u1, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#f3ead6'; g.font = `700 ${11 * u1}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(NORTH_JA_EN(), nx, ny + 1 * u1);
  g.save(); g.translate(nx, ny); g.rotate(na);
  g.beginPath(); g.moveTo(0, -13 * u1); g.lineTo(3 * u1, -8 * u1); g.lineTo(-3 * u1, -8 * u1); g.closePath(); g.fillStyle = '#e0261a'; g.fill();
  g.restore();
  // 金の細い内縁
  g.strokeStyle = 'rgba(232,194,90,.45)'; g.lineWidth = 1 * u1; g.strokeRect(2 * u1, 2 * u1, px - 4 * u1, px - 4 * u1);
}

// 顔：ゲームの中の自分の姿を、甲冑ごと胸から上で撮る（戦の始めと、ときどき撮り直す）
const _headV = new THREE.Vector3();
// 空や霧だけの単色画像を、本人の顔として保存・再利用しない。
function hasPortraitBody(pixels) {
  let body = 0, low = 255, high = 0, detail = 0;
  for (let i = 0; i < pixels.length; i += 16) {
    const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
    if (pixels[i + 3] < 128 || (r > 245 && g < 10 && b > 245)) continue;
    body++;
    const light = (r + g + b) / 3;
    low = Math.min(low, light); high = Math.max(high, light);
    // 空や霧にも全体の明暗差はある。隣り合う所に顔・具足の細部があるかも見る。
    // 保存済みの空色の顔絵にも同じ判定を通し、誤った絵を固定しない。
    const j = i + 16;
    if ((i / 4) % FACE < FACE - 4 && pixels[j + 3] >= 128 &&
        !(pixels[j] > 245 && pixels[j + 1] < 10 && pixels[j + 2] > 245) &&
        Math.max(Math.abs(r - pixels[j]), Math.abs(g - pixels[j + 1]), Math.abs(b - pixels[j + 2])) >= 32) detail++;
  }
  return body >= pixels.length / 54 && high - low >= 24 && detail >= 12;
}
// 11/18 K365（クラウド12）：撮った顔の読み戻し（readPixels）は GPU がそのコマまでの絵を描き終えるまで待つ。桶狭間の開戦九秒に
//   一コマ 1.7 秒（この箱）止まった。読み戻しは GPU の中の入れ物（PBO）へ頼んで印（fence）を置き、済んだ後のコマで受け取る。
//   撮る絵・判定は同じで、顔の札に出るのが一〜数コマ遅れるだけ。返り値 'wait' は「受け取り待ち」
function portraitPbo(s, gl) {
  if (window.__apx?.syncface || typeof gl.fenceSync !== 'function' || typeof gl.getBufferSubData !== 'function') return null;
  if (!s.facePbo) { try { s.facePbo = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, s.facePbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, FACE * FACE * 4, gl.STREAM_READ); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); } catch (e) { s.facePbo = null; } }
  return s.facePbo;
}
// 描いたコマの数（main.js の描く輪が一コマに一つ数える。無ければ three の描いた回数）
const portraitFrame = () => window.__gpuOnly?.frame ?? window.__renderer?.info?.render?.frame ?? 0;
function receivePortrait(s, gl) {
  const P = s.facePend;
  let done = false;
  try { done = gl.getSyncParameter(P.fence, gl.SYNC_STATUS) === gl.SIGNALED; } catch (e) { done = true; }
  // 印が返らない機械でも、二十コマ（描いたコマの数。札の更新はコマの間に何度も回るので数えない）過ぎたら今までどおり待って読む
  const f = portraitFrame();
  if (!done && f - P.f0 < 20) return 'wait';
  // 12/05 F20：受け取り（印が済んだ時も・二十コマ過ぎも）は、待ってよいコマ（__gpuOnly.may）まで延ばす（戦の更新の途中で描き終わりを待たない）。?apx の faceany で前の通り
  if (!window.__apx?.faceany && window.__gpuOnly?.may && !window.__gpuOnly.may() && f - P.f0 < 600) return 'wait';
  s.facePend = null;
  try { gl.deleteSync(P.fence); } catch (e) { /* 消せなくても読む */ }
  if (gl.isContextLost()) return false;
  try { gl.bindBuffer(gl.PIXEL_PACK_BUFFER, s.facePbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, s.facePx); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); } catch (e) { return false; }
  return finishPortrait(s);
}
const F41PORT = () => (typeof location !== 'undefined' && /[?&]f41portrait=1\b/.test(location.search)) || !!(typeof window !== 'undefined' && window.__apx?.f41portrait);
function capturePortrait(s, rt) {
  const R = window.__renderer, p = rt.player, u = p?.u;
  if (s.facePend && R) return receivePortrait(s, R.getContext());
  if (!R || window.__norender || !rt.scene || !u?.pos || !u.alive) return false;
  if ((p.fpK || 0) > 0.3) return false;
  // 本人の甲冑の姿（骨の人）が出来て見えている時だけ撮る（作りかけの間に撮ると、周りの兵だけが写った）
  const hm = u.human;
  if (!hm || !hm.root.visible || !hm.root.parent || hm.root.parent.visible === false || !hm.poseReady) return false;
  // 11/1 実機（本能寺 0.89秒・比叡山 1.79秒の引っ掛かり）：別の絵の板（RenderTarget）へ描くと、three は画面と違う描き方
  //   （色の整え無し・直の色）を材質ごとに組み直し、写った物の数だけ同期で待っていた（iPhone の真似で一回 6 秒）。
  //   画面の左下の隅へ画面と同じ描き方で描いて読み、そのコマの本の描画で上書きする。描き方は画面の物を使い回す。
  const G = window.__game;
  // 11/18 K365 cloud-32（k16_secret の写真で左下の顔が空のまま）：止め・地図・写真・布陣の間を『撮りそこね』に数えると、四回で
  //   この戦は撮らなくなり、waitForPortrait の戦では顔が終わりまで空だった。その間は数えずに次のコマで撮り直す（'wait'）
  if (G && (G.paused || G.mapOpen || G.photo || G.deployment)) return 'wait';
  const gl = R.getContext && R.getContext();
  if (!gl || R.getRenderTarget()) return false;
  if (!s.faceCam) {
    s.faceCam = new THREE.PerspectiveCamera(30, 1, 0.6, 40);   // 手前 0.6m より近い物（隣の兵の槍の柄・旗竿）は写さない
    s.faceVp = new THREE.Vector4(); s.faceSc = new THREE.Vector4();
    s.facePx = new Uint8Array(FACE * FACE * 4);
    s.faceImg = s.faceG.createImageData(FACE, FACE);
  }
  // 12/13 F41（d15 の重さ・?f41portrait＝既定は切）：本人の顔を撮る描き（一回 20〜30ms）を、戦の一歩が既に重いコマ（このコマの更新が 12ms 超え）に重ねず、
  //   次の空いたコマへ送る（六十コマ待っても空かなければ撮る）。撮る的・角度・層は同じ。乱数を引く所（faceCam を作る所）は上で済ませてから送るので、引く時は切と同じ
  if (F41PORT() && (s.f41w = (s.f41w || 0) + 1) <= 60 && rt._f41u0 && performance.now() - rt._f41u0 > 12) return 'wait';
  s.f41w = 0;
  const h = u.heading ?? p.yaw ?? 0, fx = Math.sin(h), fz = Math.cos(h);
  // 頭の高さは人の形の「頭の差し口」から読む（馬上の決め打ち 2.5 では頭の上の空と槍だけが写り、顔の札が黒く見えた・11/1 鳥取）
  // 11/13 K124 根来寺：頭の差し口が無い体（背の差し口だけ）では馬上を 2.5m と決め打ちし、頭の 0.6m 上の空を撮って影絵のままだった。背の差し口から頭を読む（立ち 1.16→頭 1.52）
  if (s.headOf !== u.mesh) { s.headOf = u.mesh; s.headSock = u.mesh?.getObjectByName?.('sock:Head') || null; s.spineSock = s.headSock ? null : u.mesh?.getObjectByName?.('sock:Spine2') || null; }
  let headY = u.pos.y + (p.mounted ? 2.5 : 1.52);
  if (s.headSock) { s.headSock.getWorldPosition(_headV); if (Math.abs(_headV.y - u.pos.y - 1.9) < 1.6) headY = _headV.y + 0.1; }
  else if (s.spineSock) { s.spineSock.getWorldPosition(_headV); if (Math.abs(_headV.y - u.pos.y - 1.5) < 1.2) headY = _headV.y + 0.36; }
  // 11/19 クラウド13（姉川の馬上の始まり：差し口は背の物しか無く、決め打ちの高さで籠手と腕だけが写り、四回しくじって描いた顔になった）：
  //   骨の人の頭の骨（mixamorigHead）があれば、その高さと場所を正として撮る
  if (s.headBoneOf !== hm) { s.headBoneOf = hm; s.headBone = null; hm.root.traverse((c) => { if (!s.headBone && c.skeleton) s.headBone = c.skeleton.bones.find((bn) => bn.name === 'mixamorigHead') || null; }); }
  let hx = u.pos.x, hz = u.pos.z;
  if (s.headBone) { s.headBone.getWorldPosition(_headV); if (Math.abs(_headV.y - u.pos.y - 1.9) < 1.6 && Math.hypot(_headV.x - hx, _headV.z - hz) < 1.2) { headY = _headV.y + 0.1; hx = _headV.x; hz = _headV.z; } }
  const cam = s.faceCam;
  // 11/2 夕 kaito「左下の自分の顔の絵（足軽）が変。素直な足軽の顔（甲冑ごと）に」：前の人・槍・旗・笠の鍔の陰が写り込み、
  //   顔が隠れていた。本人の体だけ（と光）を別の層（PORTRAIT_LAYER）に入れて撮り、笠の鍔の下から顔が見える高さ・やや斜めの正面から胸まで
  cam.position.set(hx + fx * 1.25 - fz * 0.35, headY - 0.06, hz + fz * 1.25 + fx * 0.35);
  cam.lookAt(hx, headY - 0.16, hz);
  cam.updateMatrixWorld();
  const marked = [];
  const mark = (o) => o && o.traverse((c) => { if (!c.layers.isEnabled(PORTRAIT_LAYER)) { c.layers.enable(PORTRAIT_LAYER); marked.push(c); } });
  mark(u.human?.root); mark(u.mesh);
  if (!s.faceLights || s.faceLightsScene !== rt.scene) { s.faceLights = []; s.faceLightsScene = rt.scene; rt.scene.traverse((c) => { if (c.isLight) s.faceLights.push(c); }); }
  for (const l of s.faceLights) mark(l);
  cam.layers.set(PORTRAIT_LAYER);
  // 背の指物の竿が顔の前を縦に横切るので、撮る間だけ外す
  const offs = [u.flag, u.human?.parts?.pole, u.standardFlag, u.horse].filter((o) => o && o.visible);
  for (const o of offs) o.visible = false;
  const vp = R.getViewport(s.faceVp), sc = R.getScissor(s.faceSc), scOn = R.getScissorTest();
  const side = Math.ceil(FACE / (R.getPixelRatio() || 1)) + 1;
  // 空の濃淡を本人の体と誤認しないよう、顔だけを判別用の単色背景に撮る。
  const background = rt.scene.background, clearAlpha = R.getClearAlpha();
  if (!s.faceClearColor) s.faceClearColor = new THREE.Color();
  R.getClearColor(s.faceClearColor);
  // 11/19 クラウド13（姉川の始まり：日を背にした向きで撮ると顔が逆光の影になった）：撮る間だけ空の回り光（半球・環境の光）を強め、顔の前を明るくする。
  //   光の数は変えない（材質の組み直しを起こさない）。強さは撮った後に戻す
  // 日が顔の前から当たる時は 1.6 倍、横から背へ回るほど強め、真後ろの逆光で 3 倍
  let sunFront = 0.5;
  for (const l of s.faceLights) if (l.isDirectionalLight && l.visible) { const dx = l.position.x - l.target.position.x, dz = l.position.z - l.target.position.z, dl = Math.hypot(dx, dz) || 1; sunFront = (dx * fx + dz * fz) / dl; break; }
  const fillK = 1.6 + (1 - sunFront) * 0.7;
  const fill = []; for (const l of s.faceLights) if ((l.isHemisphereLight || l.isAmbientLight) && l.visible) { fill.push([l, l.intensity]); l.intensity = Math.max(l.intensity * fillK, 0.6 + (1 - sunFront) * 0.6); }   // 回り光の元が弱い戦（姉川 0.47）も、逆光ほど下限を上げる
  try {
    rt.scene.background = null; R.setClearColor(0xff00ff, 1);
    R.setViewport(0, 0, side, side); R.setScissor(0, 0, side, side); R.setScissorTest(true);
    R.clear();
    // 12/09 F21：顔の描きは本人の層だけを写す。場面の描く前の手（兵のまとめ・旗・馬。battle.js）を飛ばす印（?f21face=0 で前の通り）
    globalThis.__f21face = !/[?&]f21face=0/.test(location.search);
    try { R.render(rt.scene, cam); } finally { globalThis.__f21face = false; }
    const pbo = portraitPbo(s, gl);
    if (pbo) {
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo); gl.readPixels(0, 0, FACE, FACE, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      s.facePend = { fence: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), f0: portraitFrame() }; gl.flush();
    } else gl.readPixels(0, 0, FACE, FACE, gl.RGBA, gl.UNSIGNED_BYTE, s.facePx);
  } catch (e) { s.facePend = null; return false; }
  finally { for (const [l, i] of fill) l.intensity = i; rt.scene.background = background; R.setClearColor(s.faceClearColor, clearAlpha); R.setViewport(vp); R.setScissor(sc); R.setScissorTest(scOn); for (const c of marked) c.layers.disable(PORTRAIT_LAYER); for (const o of offs) o.visible = true; }
  if (s.facePend) return 'wait';
  return finishPortrait(s);
}
function finishPortrait(s) {
  const src = s.facePx, dst = s.faceImg.data;
  let sum = 0, bodySum = 0, bodyN = 0;
  for (let y = 0; y < FACE; y++) {
    const a = (FACE - 1 - y) * FACE * 4, b = y * FACE * 4;
    for (let i = 0; i < FACE * 4; i += 4) {
      // 画面と同じ仕上げ（色の整え・sRGB）を通った絵なので、そのまま写す
      // 11/13 K124：縁の画素に判別用の紫が混ざり、顔の周りに紫の線が出た。紫の分を色から引き、その分だけ透かす
      const r = src[a + i], gg = src[a + i + 1], bl = src[a + i + 2], m = Math.min(r, bl) - gg;
      if (m > 40) { const k = Math.min(1, m / 245); dst[b + i] = Math.max(0, r - m); dst[b + i + 1] = gg; dst[b + i + 2] = Math.max(0, bl - m); dst[b + i + 3] = k > 0.9 ? 0 : Math.round(255 * (1 - k)); }
      else { dst[b + i] = r; dst[b + i + 1] = gg; dst[b + i + 2] = bl; dst[b + i + 3] = 255; }
      sum += src[a + i + 1];
      if (m <= 40) { bodySum += (r + gg + bl) / 3; bodyN++; }
    }
  }
  if (sum < FACE * FACE * 4) return false;   // 真っ暗（まだ描けていない）
  // 本人の人の形がまだ出来ていないと、空の色だけの灰の四角が写り、四十秒そのままだった（金ヶ崎・越前一向一揆）。
  //   空は単色にして除き、実際に描かれた本人の画素だけを数える
  // 11/8 critic60（姉川 36・田野 29・小田原 17）：白地に面頬だけ・黒い影の侍が撮れて、そのまま残った。体の写る画素が三割に満たなければ撮り直す
  if (!hasPortraitBody(src)) return false;
  // 夜の山の寺（大滝寺）は顔が黒い四角になった：暗い絵は平均が70ほどになるまで明るくする（三倍まで）
  /* 11/18 owner-1 森部（雨の暗い光）：背の紫まで平均に入れていたので、黒い甲冑の体が明るくされず黒い影のままだった。体の画素だけで平均を取る */
  const mean = bodyN ? bodySum / bodyN : sum / (FACE * FACE);
  // 12/05 10:50 UTC クラウド sune 持ち主（夜の豊川・232秒 iPhone 高 932×430 の写真の目）：夜の色（lookDark）の戦で体の平均が二十ほど、
  //   三・五倍に上げても顔の無い青灰のざらついた影になった（顔の枠が汚れて見えた）。三・五倍でも九十に届かない暗さ（二十六より下）は撮りそこねとし、描いた顔のまま（四回で止む）
  if (mean < 26) return false;
  if (mean < 75) { const k = Math.min(3.5, 90 / Math.max(1, mean)); for (let i = 0; i < dst.length; i += 4) { dst[i] = Math.min(255, dst[i] * k); dst[i + 1] = Math.min(255, dst[i + 1] * k); dst[i + 2] = Math.min(255, dst[i + 2] * k); } }
  s.faceG.putImageData(s.faceImg, 0, 0);
  return true;
}

function drawFaceFallback(s) {
  if (s.ashi) { drawFaceAshi(s); return; }   // K1828：足軽の段は陣笠の顔
  // 11/13 K124：撮れるまでの顔を黒い人影にしない。主人公（黒漆に朱の威）の兜と顔を明るく描く
  const g = s.faceG, n = FACE;
  const grd = g.createLinearGradient(0, 0, 0, n); grd.addColorStop(0, '#5a4a36'); grd.addColorStop(1, '#2a2118');
  g.fillStyle = grd; g.fillRect(0, 0, n, n);
  // 胴（黒漆）と朱の威糸
  g.fillStyle = '#1d1a17'; g.beginPath(); g.ellipse(n / 2, n * 1.02, n * 0.42, n * 0.34, 0, Math.PI, 0); g.fill();
  g.strokeStyle = '#b8322a'; g.lineWidth = Math.max(1, n * 0.025);
  for (let k = 0; k < 4; k++) { const y = n * (0.78 + k * 0.055); g.beginPath(); g.moveTo(n * 0.2, y); g.lineTo(n * 0.8, y); g.stroke(); }
  // 顔（肌）
  const sk = g.createRadialGradient(n * 0.46, n * 0.5, n * 0.03, n / 2, n * 0.54, n * 0.2);
  sk.addColorStop(0, '#d9a77c'); sk.addColorStop(1, '#9c6a46');
  g.fillStyle = sk; g.beginPath(); g.ellipse(n / 2, n * 0.55, n * 0.15, n * 0.18, 0, 0, Math.PI * 2); g.fill();
  // 目・眉・口
  g.fillStyle = '#20150e';
  g.fillRect(n * 0.41, n * 0.52, n * 0.06, n * 0.018); g.fillRect(n * 0.53, n * 0.52, n * 0.06, n * 0.018);
  g.fillRect(n * 0.40, n * 0.485, n * 0.08, n * 0.014); g.fillRect(n * 0.52, n * 0.485, n * 0.08, n * 0.014);
  g.fillRect(n * 0.46, n * 0.64, n * 0.08, n * 0.012);
  // 兜の鉢（黒漆）と吹返し・前立て
  g.fillStyle = '#16130f'; g.beginPath(); g.ellipse(n / 2, n * 0.44, n * 0.22, n * 0.16, 0, Math.PI, 0); g.fill();
  g.fillRect(n * 0.26, n * 0.43, n * 0.48, n * 0.035);
  g.beginPath(); g.moveTo(n * 0.28, n * 0.44); g.lineTo(n * 0.18, n * 0.6); g.lineTo(n * 0.3, n * 0.58); g.fill();
  g.beginPath(); g.moveTo(n * 0.72, n * 0.44); g.lineTo(n * 0.82, n * 0.6); g.lineTo(n * 0.7, n * 0.58); g.fill();
  g.strokeStyle = '#c8a24a'; g.lineWidth = Math.max(1, n * 0.03);
  g.beginPath(); g.moveTo(n * 0.5, n * 0.3); g.lineTo(n * 0.38, n * 0.14); g.moveTo(n * 0.5, n * 0.3); g.lineTo(n * 0.62, n * 0.14); g.stroke();
}

// K1828（kaito 12/29「桶狭間の時点では弥五郎は足軽であるべき」）：撮れるまでの顔の絵も、足軽の段は黒漆の陣笠と桶側胴
function drawFaceAshi(s) {
  const g = s.faceG, n = FACE, E = (x, y, a, b, c0 = 0, c1 = Math.PI * 2) => { g.beginPath(); g.ellipse(n * x, n * y, n * a, n * b, 0, c0, c1); g.fill(); };
  const grd = g.createLinearGradient(0, 0, 0, n); grd.addColorStop(0, '#5a4a36'); grd.addColorStop(1, '#2a2118');
  g.fillStyle = grd; g.fillRect(0, 0, n, n);
  g.fillStyle = '#4a4030'; E(0.5, 1.04, 0.42, 0.34, Math.PI, 0);   // 小袖の肩
  g.fillStyle = '#1d1b18'; g.fillRect(n * 0.27, n * 0.84, n * 0.46, n * 0.16);   // 桶側胴
  g.fillRect(n * 0.3, n * 0.74, n * 0.07, n * 0.12); g.fillRect(n * 0.63, n * 0.74, n * 0.07, n * 0.12);
  const sk = g.createRadialGradient(n * 0.46, n * 0.54, n * 0.03, n / 2, n * 0.57, n * 0.2);
  sk.addColorStop(0, '#d9a77c'); sk.addColorStop(1, '#9c6a46');
  g.fillStyle = sk; g.fillRect(n * 0.44, n * 0.68, n * 0.12, n * 0.12); E(0.5, 0.56, 0.15, 0.18);
  g.fillStyle = '#20150e';
  for (const x of [0.40, 0.52]) { g.fillRect(n * x, n * 0.5, n * 0.08, n * 0.014); g.fillRect(n * (x + 0.01), n * 0.535, n * 0.06, n * 0.018); }
  g.fillRect(n * 0.46, n * 0.655, n * 0.08, n * 0.012);
  if (s.zohyo) {   // K1836：雑兵は笠なし・乱れた黒い髪
    g.fillStyle = '#17120e'; E(0.5, 0.45, 0.17, 0.13, Math.PI, 0); g.fillRect(n * 0.33, n * 0.44, n * 0.05, n * 0.12); g.fillRect(n * 0.62, n * 0.44, n * 0.05, n * 0.12);
    g.beginPath(); g.moveTo(n * 0.36, n * 0.44); for (const [x, y] of [[0.40, 0.50], [0.44, 0.45], [0.48, 0.51], [0.53, 0.45], [0.57, 0.50], [0.61, 0.44]]) g.lineTo(n * x, n * y); g.lineTo(n * 0.64, n * 0.40); g.lineTo(n * 0.36, n * 0.40); g.fill();   // 12/29：手本に鉢巻は無い → 額へ垂れる前髪
    return;
  }
  g.strokeStyle = '#cfc4a8'; g.lineWidth = Math.max(1, n * 0.018);   // 顎の紐
  g.beginPath(); g.moveTo(n * 0.35, n * 0.46); g.lineTo(n * 0.45, n * 0.74); g.lineTo(n * 0.55, n * 0.74); g.lineTo(n * 0.65, n * 0.46); g.stroke();
  g.fillStyle = '#23201c'; g.beginPath(); g.moveTo(n * 0.5, n * 0.17); g.quadraticCurveTo(n * 0.7, n * 0.32, n * 0.9, n * 0.45); g.quadraticCurveTo(n * 0.5, n * 0.53, n * 0.1, n * 0.45); g.quadraticCurveTo(n * 0.3, n * 0.32, n * 0.5, n * 0.17); g.fill();   // 陣笠
  g.strokeStyle = '#6a6256'; g.lineWidth = Math.max(1, n * 0.014); g.beginPath(); g.moveTo(n * 0.46, n * 0.23); g.quadraticCurveTo(n * 0.33, n * 0.34, n * 0.2, n * 0.42); g.stroke();
}

const battleName = (rt) => String(BATTLES[rt.index]?.name || rt.def.title || rt.def.name || '');

// 戦を出た時に、終えた戦（rt）と敵の兵の控えを手放す（11/8 docs/crash_1108.md）
// 地形の下絵は戦の支度の終わりに先に描いておく（最初のコマで描くと一コマ 0.1 秒ほど止まった。姉川 11/19 K374）
const PRE_BG = { rt: null, bg: null };
export function jkPrepare(rt) {
  if (!rt?.world || rt.def?.town || rt.def?.dojo || rt.def?.missionStyle === 'raid') return;
  try { PRE_BG.bg = buildTerrain(rt); PRE_BG.rt = rt; } catch (e) { PRE_BG.rt = PRE_BG.bg = null; }
}
// K1840：大名が作った兜をかぶっている時の顔の鍵。兜を変えたら前の兜の顔の絵は捨てる（端末に溜めない）
function kabutoFace(look) {
  const sig = look?.myKb?.sig; if (!sig) return '';
  try { for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k?.startsWith('jkFace4:') && k.includes(':kb.') && !k.endsWith(':kb.' + sig)) localStorage.removeItem(k); } } catch (e) { /* 消せなくても撮る */ }
  return ':kb.' + sig;
}
export function jkRelease() { PRE_BG.rt = PRE_BG.bg = null; if (st) { st.facePend = null; st.rt = null; st.cache = {}; st.target = null; st.foes = null; st.bg = null; st.headOf = st.headSock = st.spineSock = null; st.headBoneOf = st.headBone = null; st.mapGoal = null; } }   // 11/22 b_osaka（K564）：骨の人の頭（headBoneOf の u）も前の戦を握っていた／K481 cloud-28：頭の Mesh（headOf）を残すと前の戦の兵→本人→軍が丸ごと残った
onBattleExit(jkRelease); onBattleExit(() => { if (st) { st.faceLights = null; st.faceLightsScene = null; } });   // 顔の照らしの控えも戦の場面と灯りを掴んでいた（次の戦で場面が替われば拾い直す）   // 12/19 F63（?f63leak=1）：jkRelease はどこからも呼ばれておらず、PRE_BG と st が前の戦を掴んでいた。戦の片付けで呼ぶ（次の戦では s.rt が替わり全部作り直す）
const K1228Q = typeof location === 'undefined' || !/[?&]k1228q=0(&|$)/.test(location.search);   // 12/30 クラウドし K1228HUD：空振りの探しを半秒に一度
const K4MM = () => !/[?&]k4mm=0/.test(globalThis.location?.search || '');
export function jkState() { return st; }
export function jkTick(rt, root, dt) {
  if (!root || !rt?.player?.u || !rt.army) return;
  const def = rt.def;
  // 桶狭間は既存の任務一行・命の棒・行き先のピンを使う。
  // 段の札を使わない時も、旧任務を隠す指定や四角い地図を残さない。
  // 11/8 critic60 桶狭間③：左下の名前・顔・命・疲れは他の戦と同じに出す（物差し「出す字：名前・命と疲れ」）。段の札と地図だけ外す
  const raid = def.missionStyle === 'raid';
  const town = !!def.town;
  const stg = !town && !def.dojo && !raid ? stageRows(rt) : null;
  if (!st) { if (town) return; st = build(root); }
  for (const el of [st.chap, st.prog, st.map, st.vit]) if (el.parentNode !== root) root.appendChild(el);
  const s = st;
  if (s.rt !== rt) {
    s.rt = rt; s.cache = {}; s.bg = null; s.mapT = 0; s.faceAt = 1.2; s.faceOk = false; s.facePend = null; s.faceMiss = 0; s.target = null; s.targetAt = 0; s.stageKey = ''; s.foesAt = 0; s.foes = null;
    // 左下の顔は変えない（五6・11/6 共通の係）：一度撮れた顔を身分ごとに覚え、次の戦は始めからその顔を出す（黒い影から替わらない）
    // K653⑧（kaito 11/25「左下の自分の絵がよく変わる。固定する」）：前は身分（rank）ごとに覚え、出世のたび・覚えの無い身分の戦で撮り直して絵が替わった。
    //   筋書き（家）と大名かどうかごとに、本人の姿を一度だけ撮って控え、以後の戦はずっとその絵を出す
    s.faceKey = 'jkFace4:' + scenarioKey() + ':' + (rt.G?.lord ? 'lord' : 'p') + ((s.ashi = K1828 && rt.player.u.look?.f95g <= 1 && ((s.zohyo = rt.player.u.look?.hat === 'hachimaki') || rt.player.u.look?.hat === 'jingasa')) ? (s.zohyo ? ':zohyo' : ':ashi') : '') + kabutoFace(rt.player.u.look);   // K1828：足軽の段の顔は別に覚える（出世したら一度だけ替わる） K1840：自分で作った兜の顔は別に覚える
    let kept = null;
    try { kept = localStorage.getItem(s.faceKey); } catch (e) { kept = null; }
    drawFaceFallback(s);
    if (s.ashi) { kept = null; s.faceOk = true; }   // K1834（12/29 重さの関所・稲葉山の描く回数 +19% の根）：足軽の段の顔は描いた絵（drawFaceAshi）で決まり。下で s.faceOk を立て、場面を描き直して撮る（capturePortrait）を通さない
    // 11/7 共通（五6・43戦で51件）：覚えた顔の無い戦は、黒い人影を出して後で本人の絵に替えていた。撮れるまで顔の枠を出さず、撮れた絵だけを一度出す
    // 11/8 critic60（五6）：撮れるまで枠が空だった（野田福島）。覚えた顔の無い戦は始めから終わりまで影の顔のまま（撮った絵は次の戦から出す）
    // 森部は影を出さず、撮れた本人の顔を一度だけ表示する。
    const waitForPortrait = def.missionStyle === 'ford' || def.waitForPortrait;
    s.face.style.visibility = waitForPortrait && !kept && !(s.ashi && K1756KAO) ? 'hidden' : '';   // 12/30 K1756-89（志賀の顔の枠が空）：足軽の段は上の一行で撮るのをやめたので、撮れるまで隠す印（waitForPortrait）の戦では終わりまで空だった。描いた陣笠の絵は隠さない。?k1756kao=0 で前
    s.faceKeep = false;   // 11/12 kaito（K218）：撮れた本人の顔をその場で出す（影絵のまま戦の終わりまで、をやめる）
    if (kept) {
      s.faceOk = true;
      const img = new Image(), forRt = rt;
      const retry = () => {
        if (s.rt !== forRt) return;
        s.faceOk = false; s.faceKeep = !waitForPortrait;
        s.face.style.visibility = waitForPortrait ? 'hidden' : '';
        try { localStorage.removeItem(s.faceKey); } catch (e) { /* 保存できなくても撮り直す */ }
      };
      img.onload = () => {
        if (s.rt !== forRt) return;
        const cv = document.createElement('canvas'); cv.width = cv.height = FACE;
        const g = cv.getContext('2d');
        try {
          g.drawImage(img, 0, 0, FACE, FACE);
          if (!hasPortraitBody(g.getImageData(0, 0, FACE, FACE).data)) { retry(); return; }
          s.faceG.clearRect(0, 0, FACE, FACE); s.faceG.drawImage(cv, 0, 0); s.face.style.visibility = '';
        } catch (e) { retry(); }
      };
      img.onerror = retry;
      img.src = kept;
    }
  }
  const over = !!rt.over;
  // 任務一行を進行欄用の設定で隠さず、小地図を使わない戦の両方の指定も守る。
  const progOn = !!stg && !def.missionSingleLine && !over;
  // K324（kaito 11/15「天王寺の件を全戦へ」・K315「右上に前のような地図を出し、遠くにも軍勢がいると分かり、行けばいる」）：
  //   戦ごとの noMiniMap・noFieldMap・桶狭間の raid も見ず、全部の戦で右上の地図を出す
  const mapOn = !town && !def.dojo && !over;
  const vitOn = !town;
  root.classList.toggle('jk', progOn);
  root.classList.toggle('jk-map-on', mapOn);
  // kaito 11/15 K315「右上に前のような地図を出し、遠くにも軍勢がいると分かる」：def.mapBack の戦は、11/9 の「小地図は出さない」を外して右上の地図を戻す
  root.classList.toggle('map-back', mapOn && !!def.mapBack);
  // 12/09 クラウドさ（おかしい所 根4・okashii_1000 の272・304・706・930 ほか）：右上の地図を札の丈で測って下・左へ動かすと、段ごとに跳ね、札と人数に重なった。
  //   全部の戦で地図を右上の角に据え、任務と人数の札をその左に並べる（天王寺の mapBack と同じ形・測らない）。?k4mm=0 で前の測る置き方
  const corner = mapOn && (!!def.mapBack || K4MM());
  root.classList.toggle('map-corner', corner && !def.mapBack);
  // 束F（K315 kaito 11/15「右上に前のような地図を出し、遠くにも軍勢がいると分かり、行けばいる」）：11/9 に全戦で消した小地図を、広い戦場の戦（def.wideMap）だけ戻す。
  //   右上の両軍の数と任務の札の下に置く（重ねない）。一秒に一度だけ測る
  const wideMap = mapOn && !!def.wideMap;
  root.classList.toggle('wide-map', wideMap);
  if (wideMap && !corner && !(s.wideTopT > rt.t)) {
    s.wideTopT = rt.t + 1;
    const hp = document.getElementById('h-prog'), r = hp && hp.offsetParent ? hp.getBoundingClientRect() : null;
    const top = Math.round(r && r.bottom > 0 && r.right > VIEW.w * 0.6 ? r.bottom + 8 : 12);
    // 11/18 cloud-05（cloud-19：高遠の開戦で地図が札の左の中ほどへずれて重なる）：下の K341 が札の左へ並べた時（right を書いた時）は、
    //   ここで top だけ札の下へ書き戻さない（二つが一秒ごとに取り合い、844×390 で地図が画面の真ん中・行き先のピンの上に出た）
    if (s.wideTop !== top && !s.map.style.right) { s.wideTop = top; s.map.style.top = top + 'px'; }
  }
  root.classList.toggle('jk-vit-on', vitOn);
  root.classList.toggle('q-nomap', !town && !def.dojo);
  s.prog.hidden = true;   // 11/1 Simple：右上の「目標」と同じ字の二重なので札は出さない（目標の位置は下で計算し続ける）
  s.map.hidden = !mapOn; s.vit.hidden = !vitOn;
  // 章の帯と並び
  // 左上は今の戦の名前だけ（kaito 11/2 P「章の名前と章の戦の並びは要らない」）
  const ch = progOn ? chapterRows(rt) : null;
  const bname = !town && !def.dojo && !over ? (ch?.rows.find((r) => r.state === 'now')?.name || battleName(rt)) : '';
  // 戦名は出陣前だけ。遊ぶ間は地図・命・行動の三枚に収める。
  s.chap.hidden = !bname || !rt.hud?.introWaiting;
  if (bname) {
    put(s, 'band', bname, (v) => { s.band.textContent = v; });
    // 章の並びの ol は作らなくなった（11/2 P）。無い時に止まらない
    if (s.line) { put(s, 'line', '', () => { s.line.innerHTML = ''; }); s.line.hidden = true; }
  }
  // 戦の進行の札
  let goal = null;
  if (progOn) {
    // 通常は今の段を含む三つ。河田など、並びを残す戦は定義の表示件数に従う。
    const allRows = stg.rows, nowI = Math.max(0, allRows.findIndex((r) => r.state === 'now'));
    const visibleRows = Math.max(1, Math.min(5, Math.floor(def.goalsVisibleRows || 3)));
    const from = Math.max(0, Math.min(nowI - 1, allRows.length - visibleRows)), shownRows = allRows.slice(from, from + visibleRows);
    put(s, 'rows', shownRows.map((r) => r.state + r.text).join('|'), () => {
      s.list.innerHTML = shownRows.map((r) => `<li class="${r.state}" aria-label="${r.state === 'done' ? '済み：' : 'まだ：'}${r.text}"><i>${goalIcon(r.state)}</i><span>${r.text}</span></li>`).join('');
    });
    const key = stg.rows.map((r) => r.state[0]).join('');
    if (s.stageKey && s.stageKey !== key && !document.body.classList.contains('rm')) {
      s.prog.classList.remove('jk-flash'); void s.prog.offsetWidth; s.prog.classList.add('jk-flash');
    }
    s.stageKey = key;
    const line = stg.rows[stg.i]?.text || '';
    const unit = /討|首/.test(line) ? findTarget(s, rt, line) : null;
    goal = unit?.alive ? unit.pos : missionTarget(rt);
    if (goal && !(Number.isFinite(goal.x) && Number.isFinite(goal.z))) goal = null;
  }
  // 小さな地図
  if (mapOn) {
    if (!progOn) goal = missionTarget(rt);
    goal = rt.hud?.goalSignPoint || rt.hud?.actionGuideUnit?.pos || goalTarget(rt) || goal || guideMarkPoint(rt);   // 11/18 K315：金の▼と同じ点を先に。▼を出さない段（守る人の輪など）も任務の印の所を地図に示す
    // （元の並び）目標5つの今の相手（地面の矢印・頭上の▼と同じ物。kaito 11/2 Q）
    s.mapT -= dt || 0;
    // 12/05 クラウド八尾の持ち主（中学生 bot 874×402・325秒）：段が変わって任務札が伸びた時、次の測りまで地図が札に重なった。札の丈が変わったらその場で置き直す
    //   毎コマ丈を読むと組み直しを強いるので、丈の変わりは ResizeObserver で受ける
    // 12/30 クラウドし K1228HUD：札が無い戦（町・稽古・作る前）は毎コマ root.querySelector で探し直していた（F63 の控えは ?try=1 の端末だけ・関ヶ原 描かず 240 秒で JS の 0.34%）。前に見つけた札がまだ付いていればそれを使い、見つからない間は半秒に一度だけ探す（?k1228q=0 で前）
    { const pg = (F63UI || K1228Q) && s.pgEl && s.pgEl.isConnected && s.pgEl.parentNode && root.contains(s.pgEl) && s.pgEl.id === 'h-prog' ? s.pgEl : K1228Q && !s.pgEl && s.pgMiss > rt.t && s.pgMiss - rt.t <= .5 ? null : root.querySelector('#h-prog'); if (K1228Q && !pg && !(s.pgMiss > rt.t && s.pgMiss - rt.t <= .5)) s.pgMiss = rt.t + .5; if (pg !== s.pgEl && typeof ResizeObserver !== 'undefined') { s.pgRO?.disconnect(); s.pgEl = pg; if (pg) { s.pgRO ||= new ResizeObserver(() => { s.mapT = 0; }); s.pgRO.observe(pg); } } }
    if (s.mapT <= 0 && !s.map.hidden) {
      s.mapT = MAP_STEP;
      // K324：右上の任務と両軍の数の札（#h-prog）のすぐ下に置く。札の丈は戦で違うので測る。画面の六割より下になる時は出さない
      // def.mapBack の戦（天王寺）は地図を右上の角に据え、札を左に並べる（CSS）。測って下げない
      if (corner) { if (s.map.style.top) s.map.style.top = ''; if (s.map.style.right) s.map.style.right = ''; if (s.map.style.visibility) s.map.style.visibility = ''; } else {
      const pr = root.querySelector('#h-prog'), rb = root.getBoundingClientRect();
      const r = pr && !pr.hidden ? pr.getBoundingClientRect() : null;
      const top = r && r.height > 0 ? Math.round(r.bottom - rb.top + 8) : null;
      const size = s.map.offsetHeight || 104;
      // K341⑤（11/16 iMac n-map）：札が三行ほどに伸びて下に置くと六割を越える時（岩村城 874×402 で地図が消えていた）は、札の左に並べる。左の釦の列に届く時だけ出さない
      // 11/18 cloud-05：札の丈が段ごとに一行ほど変わると、下と左を行き来した（874×402）。十六の余りを取り、境目の近くでは左に並べる
      const low = top != null && top + size + 16 > rb.height * 0.62;
      const side = low && r ? Math.round(rb.right - r.left + 8) : null, sideOk = side != null && rb.width - side - size > rb.width * 0.3;
      if (sideOk) { s.map.style.top = Math.round(r.top - rb.top) + 'px'; s.map.style.right = side + 'px'; }
      else { if (top != null) s.map.style.top = top + 'px'; if (s.map.style.right) s.map.style.right = ''; }
      s.map.style.visibility = low && !sideOk ? 'hidden' : '';
      }
      if (!s.bg && rt.world) { try { s.bg = (PRE_BG.rt === rt && PRE_BG.bg) || buildTerrain(rt); PRE_BG.rt = PRE_BG.bg = null; } catch (e) { s.bg = { cv: document.createElement('canvas'), half: 200, step: 400 / BG_N }; } }
      s.mapGoal = goal && Number.isFinite(goal.x) ? goal : null;   // 確かめの道具（pin_map_all.mjs）が読む
      drawMap(s, rt, s.mapGoal, stg);
    }
  }
  // HP と疲れ
  if (vitOn) {
    const u = rt.player.u, p = rt.player;
    const G0 = rt.G || window.__game?.G;
    s.nameEl.hidden = false;
    put(s, 'name', (G0 && G0.name) || u.name || '', (v) => { s.nameEl.textContent = v; });
    const hp =Math.max(0, Math.min(1, (u.hp || 0) / (u.maxHp || 1)));
    const hpP = Math.round(hp * 200) / 2;
    put(s, 'hp', hpP, (v) => {
      s.hpB.style.width = v + '%';
      // 緑一色にしない（kaito 11/1 K218）：減るほど緑→黄→赤へ少しずつ色が移る
      const h = Math.round(Math.max(0, Math.min(1, (v - 10) / 85)) * 112);
      s.hpB.style.background = `linear-gradient(hsl(${h},68%,60%),hsl(${h},66%,34%))`;
      s.hp.classList.toggle('low', v <= 50 && v > 25); s.hp.classList.toggle('crit', v <= 25);
      const remaining = u.alive && u.hp > 0 ? Math.max(1, Math.floor(v)) : 0;
      s.hp.querySelector('span').textContent = '体力';
      s.hp.setAttribute('aria-label', `体力 残り${remaining}パーセント`);
    });
    const sta = Math.max(0, Math.min(1, (p.sta ?? 100) / (p.maxSta || 100)));
    const staP = Math.round(sta * 100);
    put(s, 'sta', staP, (v) => {
      for (let k = 0; k < 4; k++) s.staB[k].style.width = Math.max(0, Math.min(1, v / 25 - k)) * 100 + '%';
      s.sta.classList.toggle('out', v <= 2);
      s.sta.querySelector('span').textContent = '疲れ';
      s.sta.setAttribute('aria-label', `疲れの棒 残り${v}パーセント`);
    });
    // 戻っている間は棒が光る。弱っていて敵から離れている時、案内の字は出さない
    s.regenT -= dt || 0;
    if (s.regenT <= 0) {
      s.regenT = 0.5;
      s.hp.classList.toggle('regen', hp < 0.999 && hp > s.lastHp + 0.001);
      s.sta.classList.toggle('regen', sta < 0.999 && sta > s.lastSta + 0.004);
      s.lastHp = hp; s.lastSta = sta;
    }
    // 12/19 クラウド F63（?f63ui=1・既定は切）：上の任務の札と、この守りの釦を毎コマ探し直していた。前に見つけた物がまだ同じ所に付いている間はそれを使う（外れた・替わった時は前の通り探す）
    // 12/30 クラウドし K1228HUD：守りの釦の無い端末（パソコン・釦を消した戦）は毎コマ document.querySelector で探し直していた。前に見つけた釦がまだ #tc に付いていればそれを使い、見つからない間は半秒に一度だけ探す（?k1228q=0 で前）
    const gbHit = (F63UI || K1228Q) && s.gbEl && s.gbEl.isConnected && s.gbEl.dataset.b === 'guard' && s.gbEl.closest('#tc');
    const gb = gbHit ? s.gbEl : K1228Q && !s.gbEl && s.gbMiss > rt.t && s.gbMiss - rt.t <= .5 ? null : (s.gbEl = document.querySelector('#tc .tb[data-b=guard]'));
    if (K1228Q && !gbHit && !gb && !(s.gbMiss > rt.t && s.gbMiss - rt.t <= .5)) s.gbMiss = rt.t + .5;
    if (gb) gb.classList.toggle('jk-tired', staP <= 2);
    // 11/3 kaito「顔の絵が途中で変わる（馬や耳が写る）」：撮り直すと馬上・兜の替わりで別の絵になった。戦の間ずっと同じ絵にするため、一度撮れたら撮り直さない（馬上の間は降りるまで待つ。三十秒たったら馬上でも撮る）
    if (!s.faceOk && rt.t >= s.faceAt) {
      // 11/13 K124 根来寺「左下の顔が黒い影」：馬上の始まりは三十秒撮らず影絵のままだった。撮る間は馬（u.horse）を隠し、頭の高さは頭の差し口から読むので馬上でもすぐ撮る
      if (rt.player.u.downed || !rt.player.u.alive) s.faceAt = rt.t + 2; // 11/8 critic60（五6）：倒れている間に撮ると「倒れた兵の絵」になる。立つまで待つ
      else {
        // 11/8 critic60 高遠（五6・九6）：始めての戦では戦の間ずっと黒い影だった。始まりの札が出ている間（左下はまだ見えない）は半秒ごとに撮り、
        //   札の間に撮れた顔は始めから出す。札を閉じた後に撮れた顔だけ、この戦の間は影のまま（途中で替えない）
        const hidden = !!rt.hud?.introWaiting;
        // 11/12 天王寺岡山の重いコマ（CPU4倍で 0.8〜1.4 秒が十回）：撮れない戦では二秒ごとに場面を描き直して読み戻し（GPU の待ち）を戦の終わりまで続けていた。
        //   札を閉じた後にしくじるたび間を倍に（2→4→8…30秒）し、四回しくじったらこの戦では撮らない（影の顔のまま）
        const got = capturePortrait(s, rt);
        if (got === 'wait') return;   // 撮った絵の受け取り待ち（次のコマで受け取る）
        s.faceOk = got;
        if (!s.faceOk && !hidden) s.faceMiss = (s.faceMiss || 0) + 1;
        s.faceAt = rt.t + (hidden ? 0.5 : (s.faceMiss || 0) >= 4 ? 1e9 : Math.min(30, 2 * 2 ** Math.max(0, (s.faceMiss || 0) - 1)));
        if (s.faceOk) try { localStorage.setItem(s.faceKey, s.face.toDataURL('image/jpeg', 0.86)); } catch (e) { /* 覚えられなくても戦は続ける */ }
        if (s.faceOk && (def.missionStyle === 'ford' || def.waitForPortrait)) s.face.style.visibility = '';
        /* 11/18 owner-1 森部（ford）の写真：四回撮りそこねると顔を隠したまま終わりまで空だった。あきらめた時は描いた顔を出す */
        // 11/19 クラウド k365-cloud-07（越前30秒 874×402 を四回撮って二回、左下の顔の枠が空のまま）：撮りそこねると次は 2・4・8・16 秒後で、
        //   四回しくじるまで三十秒あまり枠が空だった。札を閉じた後に一度しくじったら描いた顔を先に出し、撮れたらその場で本人の顔に替える（K218）
        if (!s.faceOk && !hidden && (s.faceMiss || 0) >= 1 && s.face.style.visibility === 'hidden') { drawFaceFallback(s); s.face.style.visibility = ''; }
        if (s.faceOk && s.faceKeep && !hidden) drawFaceFallback(s);   // この戦の間は顔を替えない
        // テスターA の A18（12/25）：撮り直しが続いて 20秒より後に撮れた時は、戦の途中で顔が替わった。この戦は描いた顔のまま、撮れた絵は次の戦から（?try=1・?k1444a18=0 で前）
        else if (s.faceOk && !hidden && rt.t > 20 && !(def.missionStyle === 'ford' || def.waitForPortrait) && !(globalThis.__k71off ? globalThis.__k71off('k1444a18') : true)) drawFaceFallback(s);
      }
    }
  }
}
