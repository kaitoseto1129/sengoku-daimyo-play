// K1555（kaito 12/26「ガチャをこれらを参考にして欲しい」・手本 docs/kaito_refs_all/k1555_gacha_tehon01〜11_1226.webp）：武将登用ガチャの見た目
//   本画面＝箔の地と光の筋・大きな武者絵を墨のしぶきに置く・筆の名の帯と家紋・格・「あと○回でSSR確定」の帯・1回／10回の札の形の釦。
//   釦を押すと確認の札（閉じる／登用）。引くと墨と金の光で武将が出て（SSR 金・SR 銅・R と N は薄墨の地）、十人の結果は札が扇に並ぶ。
//   作りだけを手本にした（他社の絵・字・ロゴは入れない）。地と墨の絵は tools/k1555_art.py で焼いた assets/gacha/*.webp。動くのは transform と opacity だけ。
//   ?try=1 の裏・?k1555=0 で前の画面
import { dressSkip } from '../k1686_skip.js';   // K1686 飛ばす釦の共通の部品
import { portraits, portraitSrc } from './portrait_art.js';
import { K1562, bushoSrc, isEkaki } from './k1562_kata.js';
import { HOUSE_NAME } from './bushou_online.js';
import { isEn, addEn } from '../i18n.js';
import { K1554 as K1554_, k1554Css, k1554Back } from './k1554_back.js';

export const K1555 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1555') : true);
export const K1554 = K1554_ || (K1555 && !/[?&]k1554=0(&|$)/.test(location.search));   // 頼み⑧：この画面の大きい［＜ 戻る］は K1555 と一緒に出す（?k1554=0 で前の ×）
const A = (f) => new URL(`../../assets/gacha/${f}`, import.meta.url).href;
const FONT = new URL('../../assets/fonts/yuji_boku_toyo.woff2', import.meta.url).href;   // Yuji Boku（SIL OFL 1.1）から武将の名と釦の字だけ
const RC = { SSR: '#f0b430', SR: '#e07a30', R: '#7aa8e0', N: '#a8a090' };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const L = (ja, en) => (isEn() ? en : ja);
const yen = (n) => Number(n || 0).toLocaleString('ja-JP');
const still = () => { try { return matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) { return false; } };
export const houseOf = (b) => { const h = HOUSE_NAME[b.house] || ''; return !h || /家$/.test(h) ? h : `${h}家`; };
if (isEn()) addEn([['前の武将', 'Previous general'], ['次の武将', 'Next general'], ['演出を飛ばす', 'Skip'], ['確認', 'Confirm'], ['詳細', 'Details']]);

const CSS = `
@font-face{font-family:"Risshin Toyo";src:url("${FONT}") format("woff2");font-display:swap;unicode-range:U+2E80-9FFF,U+F900-FAFF,U+FF00-FFEF}
.toyo.k55{--fude:"Risshin Toyo","Noto Serif JP","Hiragino Mincho ProN",serif;--pl:max(16px,env(safe-area-inset-left,0px));--pr:max(16px,env(safe-area-inset-right,0px));background:#b88a2c url("${A('kin.webp')}") center/cover no-repeat!important;color:#1c1206}
.toyo.k55>.ty-top{position:relative;z-index:4;margin:calc(-1*max(8px,env(safe-area-inset-top,0px))) calc(-1*var(--pr)) 0 calc(-1*var(--pl));padding:max(4px,env(safe-area-inset-top,0px)) var(--pr) 4px var(--pl);background:linear-gradient(90deg,#120c08f5,#24160cf0 60%,#120c08d8);border-bottom:2px solid #e8c25a;box-shadow:0 3px 14px #0007;color:#f1e9d6}
.k55>.ty-top h1{font-family:var(--fude);font-weight:400;font-size:clamp(20px,2vw,30px);letter-spacing:.08em;color:#f6dc92;white-space:nowrap}
.k55>.ty-top .ty-focus{margin:0;flex-wrap:nowrap;order:0;gap:8px;flex:none}
.k55>.ty-top .ty-focus button{white-space:nowrap;background:#0006;border:1px solid #8a7350;color:#f1e9d6;padding:2px 14px}
.k55>.ty-top{gap:8px}@media (max-height:460px){.k55>.ty-top .ty-focus button{padding:2px 8px;font-size:13px;letter-spacing:0}.k55>.ty-top h1{font-size:18px;letter-spacing:0}}
.k55>.ty-top .ty-focus button.on{background:linear-gradient(#f8e39c,#c8942e);border-color:#fff0bd;color:#231204;font-weight:700}
.k55 .g5{position:absolute;inset:0;z-index:1;overflow:hidden}
.k55 .ray5{position:absolute;left:-12vw;top:-30vh;width:80vw;height:150vh;pointer-events:none;background:repeating-linear-gradient(64deg,#fff6 0 1.2vw,#fff0 4.5vw 7vw,#fff3 8.5vw 9vw,#fff0 13vw 16vw);-webkit-mask:linear-gradient(118deg,#000,#0000 62%);mask:linear-gradient(118deg,#000,#0000 62%)}
@media (prefers-reduced-motion:no-preference){.k55 .ray5{animation:k55ray 6s ease-in-out infinite alternate}@keyframes k55ray{from{opacity:.45;transform:translateX(-1.5vw)}to{opacity:1;transform:translateX(2vw)}}}
.k55 .sumi5{position:absolute;pointer-events:none;background:center/100% 100% no-repeat}
.k55 .hero5{position:absolute;left:calc(var(--pl) + 1vw);bottom:0;width:min(39vw,82vh);top:36px;-webkit-mask:url("${A('fuchi.webp')}") center/100% 100% no-repeat;mask:url("${A('fuchi.webp')}") center/100% 100% no-repeat;background:#15100c center 0/cover no-repeat}
.k55 .cap5{position:absolute;left:calc(var(--pl) - 6px);bottom:max(10px,env(safe-area-inset-bottom,0px));width:min(47vw,100vh);z-index:3}
.k55 .rk5{display:block;font:900 clamp(34px,5vw,74px)/.9 "Times New Roman","Noto Serif JP",serif;letter-spacing:-.02em;margin:0 0 -.06em 14px;color:var(--rc);background:linear-gradient(#fffbe0 8%,var(--rc) 48%,#8a4a08 58%,#ffe9a0 92%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 1.5px 0 #1c0f04) drop-shadow(1px 0 0 #1c0f04) drop-shadow(-1px 0 0 #1c0f04) drop-shadow(0 0 3px #1c0f04aa)}
.k55 .cap5.r-N .rk5,.k55 .cap5.r-R .rk5,.k55r .r-N .rk5,.k55r .r-R .rk5,.k55r.r-N .rk5,.k55r.r-R .rk5{background-image:linear-gradient(#fff 8%,var(--rc) 48%,#3a4a5e 58%,#e8eef6 92%)}
.obi5{position:relative;display:flex;align-items:center;gap:clamp(8px,1.2vw,20px);height:clamp(66px,9.6vw,150px);padding:0 14% 0 16px;background:url("${A('obi.webp')}") center/100% 100% no-repeat;color:#fff}
.obi5 canvas{flex:none;width:clamp(38px,5vw,78px);height:clamp(38px,5vw,78px);background:#f4ecd8;border-radius:50%;padding:3px}
.obi5 .nm5{min-width:0;font-family:var(--fude);font-size:clamp(30px,4.5vw,70px);line-height:1;white-space:nowrap;letter-spacing:.02em;color:#fbe7a8;background:linear-gradient(#fffdf0 12%,#f3d06a 55%,#c08a24);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}
.obi5 .nm5.long{font-size:clamp(24px,3.5vw,54px)}
.obi5 .nm5 small{display:block;font:700 clamp(12px,1.05vw,17px)/1.3 "Noto Serif JP","Hiragino Mincho ProN",serif;letter-spacing:.14em;color:#f1e3bd;-webkit-text-fill-color:#f1e3bd;margin-bottom:.1em}.obi5 .nm5 small{width:max-content;padding:0 .6em 0 .7em;margin-left:-.2em;background:#140d08e0;border-radius:2px}.obi5>*{translate:0 -6%}
.toyo.k55 .nav5{position:absolute;z-index:4;top:42%;width:48px;height:64px;padding:0;border:0;background:none;font:400 46px/60px serif;color:#fff;text-shadow:0 0 3px #1c0f04,0 0 8px #1c0f04,0 2px 0 #1c0f04}
.k55 .nav5.p{left:calc(var(--pl) - 12px)}.k55 .nav5.n{left:calc(var(--pl) + min(39vw,82vh) - 26px)}
.k55 .side5{position:absolute;z-index:3;left:calc(var(--pl) + max(47vw,min(47vw,100vh)));right:var(--pr);top:calc(62px + env(safe-area-inset-top,0px));bottom:max(8px,env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;justify-content:space-between;gap:6px;overflow:auto;padding-left:6px}
.k55 .side5>*{flex:none}@media (min-height:700px){.k55 .side5{justify-content:center;gap:min(3.6vh,40px)}.k55 .f5 button{width:clamp(120px,11vw,190px)!important}.k55 .f5 span{font-size:16px!important}.own5{font-size:16px!important;margin-top:12px!important}.k55>.ty-top button{font-size:18px}.k55 .sub5{font-size:19px!important}.k55 .pit5{min-height:92px}.k55 .pit5 b{font-size:32px}.k55 .pit5 small{font-size:18px}}
.ttl5{font-family:var(--fude);font-weight:400;font-size:clamp(38px,6vw,96px);line-height:1;margin:0;white-space:nowrap;color:#170d05;text-shadow:0 0 2px #fff3c4,0 0 6px #fff3c4,0 0 18px #ffe9a0}
.ttl5.long{font-size:clamp(28px,4vw,66px)}
.sub5{display:inline-block;font-size:clamp(13px,1.15vw,18px);line-height:1.4;font-weight:700;margin:2px 0 0;padding:0 10px 0 6px;color:#2a1808;background:linear-gradient(90deg,#fff3ccd9 80%,#fff3cc00)}.sub5 span{font-weight:400;margin-left:.8em}
.toyo.k55 .f5{display:flex;gap:10px;align-items:flex-end}
.toyo.k55 .f5 button{position:relative;width:clamp(50px,9vw,150px);aspect-ratio:5/6;padding:0;border:2px solid var(--rc);border-radius:3px;background:#15100c center 8%/170% no-repeat;box-shadow:0 0 0 1px #2a1606,0 2px 6px #0006;overflow:hidden}
.k55 .f5 button.on{box-shadow:0 0 0 2px #fff6cc,0 0 0 4px #7a1c10}
.k55 .f5 span{position:absolute;left:0;right:0;bottom:0;padding:7px 1px 1px;font-size:12px;line-height:1.25;color:#fff;background:linear-gradient(#0000,#000d);white-space:nowrap;text-align:center}
.pit5{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:clamp(38px,4.4vw,70px);margin-right:calc(-1*var(--pr));padding:3px var(--pr) 3px 12px;color:#f6ecd2;text-align:center;background:repeating-linear-gradient(60deg,#0000 0 11px,#ffffff0b 11px 12px),repeating-linear-gradient(-60deg,#0000 0 11px,#ffffff0b 11px 12px),linear-gradient(90deg,#16202a00,#16202af5 9%,#22303cf5 60%,#16202af5)}
.pit5 b{font-size:clamp(17px,1.7vw,28px);line-height:1.25;font-weight:700;letter-spacing:.04em}.pit5 b i{font-style:normal;font-size:1.3em;color:#ffd968;margin:0 .08em}
.pit5 small{font-size:clamp(12px,1vw,16px);color:#e6d6ac}
.btn5{display:flex;gap:clamp(10px,1.4vw,24px)}.btn5.four{display:grid;grid-template-columns:1fr 1fr;gap:8px 12px}
.toyo .p5,.k55r .p5{position:relative;flex:1;min-width:0;min-height:clamp(62px,6.6vw,108px);padding:7px 26px;border:0;border-radius:0;background:none;color:#241305;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;cursor:pointer;filter:drop-shadow(0 3px 4px #0007)}
.toyo .btn5.four .p5{min-height:54px;padding:4px 20px}
.p5::before,.p5::after{content:"";position:absolute;inset:0;z-index:-1;--c:13px;clip-path:polygon(var(--c) 0,calc(100% - var(--c)) 0,calc(100% - var(--c)) 7px,calc(100% - 7px) var(--c),100% 50%,calc(100% - 7px) calc(100% - var(--c)),calc(100% - var(--c)) calc(100% - 7px),calc(100% - var(--c)) 100%,var(--c) 100%,var(--c) calc(100% - 7px),7px calc(100% - var(--c)),0 50%,7px var(--c),var(--c) 7px)}
.toyo .p5{isolation:isolate}.p5::before{background:linear-gradient(#fff6c8,#c08a24 30%,#6a4308 52%,#f0cc6a 76%,#8a5a10)}
.p5::after{inset:4px 5px;background:linear-gradient(#fffef6,#f0e4c4 55%,#d9c592)}
.p5.go::after{background:linear-gradient(#fff6b4,#f3cf4e 50%,#d29a1e)}.p5.up::after{background:linear-gradient(#e8604a,#b02a1a 50%,#7c150c)}.p5.up{color:#fff6dc}
.p5:active{transform:translateY(2px)}.p5:disabled{opacity:.5;cursor:default}
.p5 b{font-family:var(--fude);font-weight:400;font-size:clamp(23px,2.5vw,42px);line-height:1;white-space:nowrap}
.btn5.four .p5 b{font-size:clamp(18px,1.9vw,30px)}
.p5 span{display:flex;align-items:center;justify-content:center;gap:7px;min-width:min(74%,220px);padding:1px 10px;font-size:clamp(13px,1.15vw,19px);line-height:1.35;color:#fff3d4;background:#1c1206c9;border-radius:2px;white-space:nowrap}
.fuda5{display:inline-block;position:relative;width:13px;height:21px;flex:none;transform:rotate(14deg);background:linear-gradient(135deg,#fffbe8,#e2cc92);border:1px solid #8a6420;box-shadow:-3px 1px 0 -1px #cdb478,0 1px 2px #000a}.fuda5::after{content:"";position:absolute;left:3px;top:6px;width:5px;height:5px;border-radius:50%;background:#b0281a}
.toyo.k55 .lk5{display:flex;gap:8px}.toyo.k55 .lk5 button,.toyo.k55 .fd5{flex:1;min-width:0;min-height:44px;padding:2px 4px;font-size:clamp(13px,1.2vw,18px);font-weight:700;white-space:nowrap;color:#2a1808;background:linear-gradient(#fffdf4,#e9dcb8);border:2px solid #8a6420;box-shadow:0 0 0 1px #f6e2a0 inset,0 2px 4px #0005;border-radius:3px}
.toyo.k55 .fd5{position:absolute;right:4%;top:-8px;min-width:64px;z-index:2}
.own5{font-size:12px;text-align:right;color:#2a1808;margin:0}
.toyo.k55 .tk5{display:flex;gap:8px;flex-wrap:wrap}.toyo.k55 .tk5 button{flex:1;min-height:44px;padding:2px 10px;background:#7a1c10;color:#fff3d4;border:2px solid #f3d68a;font-weight:700}
.toyo.k55 .ty-ov{color:#f1e9d6;padding:max(8px,env(safe-area-inset-top,0px)) var(--pr) max(8px,env(safe-area-inset-bottom,0px)) var(--pl)}
.dg5{font:900 .92em/1 "Times New Roman","Noto Serif JP",serif;font-style:normal;margin-right:.04em}
/* 確認の札 */
.cf5{position:absolute;inset:0;z-index:20;display:grid;place-items:center;background:#0b0806b8;padding:10px;animation:k55in .16s ease-out both}
.cf5 .bx{width:clamp(min(560px,94vw),46vw,780px);color:#2a1808;text-align:center}
.cf5 .pn{position:relative;margin-top:20px;padding:34px 22px 16px;background:radial-gradient(ellipse at 50% 0,#fffaf0,#efe3c6 70%,#dfcfa6);border:2px solid #8a6420;box-shadow:0 0 0 1px #fff3c4 inset,0 10px 30px #000a;border-radius:8px}
.cf5 h2{position:absolute;left:14%;right:14%;top:-20px;margin:0;height:42px;font:400 24px/40px var(--fude);letter-spacing:.3em;text-indent:.3em;color:#ffeeb8!important;background:linear-gradient(90deg,#4a0f08,#8a2214 50%,#4a0f08);border:2px solid #e8c25a;clip-path:polygon(14px 0,calc(100% - 14px) 0,100% 50%,calc(100% - 14px) 100%,14px 100%,0 50%)}
.cf5 p{margin:0 0 10px;font-size:18px;line-height:1.5;font-weight:700}
.cf5 .it{display:flex;align-items:center;justify-content:center;gap:18px;padding:9px 14px;background:#8a784a2e;font-size:16px}.cf5 .it .fuda5{width:26px;height:42px}.cf5 .it .fuda5::after{left:7px;top:13px;width:10px;height:10px}
.cf5 .it b{font-size:22px}.cf5 .it em{font-style:normal;color:#a3200f;font-weight:700;font-size:20px}
.cf5 .nt{font-size:13px;font-weight:400;margin:8px 0 0;color:#4a3418}
.cf5 .ln{display:flex;gap:8px;justify-content:center;margin-top:8px}.toyo .cf5 .ln button{min-height:44px;padding:2px 14px;background:#fff8;border:1px solid #8a6420;font-size:14px}
.cf5 .bt{display:flex;gap:22px;justify-content:center;margin-top:12px}.toyo .cf5 .bt .p5{flex:0 1 200px;min-height:58px}
@keyframes k55in{from{opacity:0}}
/* 十人の結果：札の扇 */
.toyo.k55 .res5{position:absolute;inset:0;z-index:6;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:max(8px,env(safe-area-inset-top,0px)) var(--pr) max(10px,env(safe-area-inset-bottom,0px)) var(--pl);background:radial-gradient(ellipse at 50% 45%,#3a220a66,#140b05e8 78%),url("${A('kin.webp')}") center/cover;color:#f6ecd2;overflow:hidden}
.res5 h2{margin:0;font:400 clamp(24px,2.8vw,44px)/1.2 var(--fude);color:#ffe9a8;text-shadow:0 2px 6px #000}
.res5 h2 small{font:700 15px/1 "Noto Serif JP",serif;margin-left:14px;color:#fff3d4}
.fan5{--w:min(38vh,15.5vw);display:flex;justify-content:center;align-items:flex-start;width:100%;padding:1vh 0 5vh}
.toyo .fan5 button{position:relative;flex:none;width:var(--w);aspect-ratio:2/3;padding:0;margin-left:min(10px,calc((100vw - 90px - var(--w))/(var(--n) - 1) - var(--w)));rotate:calc(var(--i)*2.1deg);translate:0 calc(var(--i)*var(--i)*.42vh);border:3px solid var(--rc);border-radius:7px;background:#15100c center 0/cover no-repeat;box-shadow:0 0 0 1px #1c0f04,-6px 6px 16px #000a;overflow:hidden;text-align:left}
.toyo .fan5 button:first-child{margin-left:0}
.toyo .fan5 .r-SSR{border-width:4px;box-shadow:0 0 0 1px #5a3a10,0 0 30px 6px #ffd968cc}.toyo .fan5 .r-SR{box-shadow:0 0 0 1px #3a1606,0 0 16px 2px #f08a3aaa}
.fan5 button::after{content:"";position:absolute;inset:0;background:linear-gradient(#0000 60%,#0b0604f2 90%);z-index:0}
.fan5 .g{position:absolute;left:5px;top:3px;z-index:2;font:900 clamp(17px,1.9vw,30px)/1 "Times New Roman",serif;color:var(--rc);text-shadow:0 0 3px #000,0 1px 0 #000,1px 0 0 #000,-1px 0 0 #000}
.fan5 .nw{position:absolute;left:4px;top:clamp(26px,2.9vw,44px);z-index:2;width:24px;height:24px;font:700 14px/22px serif;text-align:center;border-radius:50%;background:#b0200e;color:#fff;border:1px solid #f3d68a}
.fan5 .n{position:absolute;left:5px;right:2px;bottom:5px;z-index:2;font-family:var(--fude);font-size:clamp(14px,1.55vw,25px);line-height:1.1;color:#fff6dc;white-space:nowrap;text-shadow:0 1px 3px #000}
.fan5 .du{position:absolute;left:5px;bottom:clamp(24px,2.5vw,46px);z-index:2;font-size:clamp(12px,1.05vw,17px);line-height:1.3;color:#ffe08a;white-space:nowrap;text-shadow:0 1px 2px #000,0 0 3px #000}
@media (prefers-reduced-motion:no-preference){.fan5 button{animation:k55deal .42s cubic-bezier(.2,1.1,.4,1) calc((var(--i) + var(--n)/2)*55ms) both}@keyframes k55deal{from{opacity:0;transform:translateY(46vh) scale(.7)}}}
.toyo.k55 .ft5{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;width:100%}.toyo.k55 .ft5 .p5{flex:0 1 230px;min-height:54px;padding:5px 18px}.toyo.k55 .ft5 .p5 b{font-size:clamp(17px,1.7vw,27px)}.toyo.k55 .ft5 .p5 span{font-size:12px}
/* 一人の結果 */
.toyo.k55 .one5{position:absolute;inset:0;z-index:6;background:#b88a2c center/cover no-repeat;overflow:hidden}
.one5 .rt{position:absolute;z-index:3;right:var(--pr);left:calc(var(--pl) + 52vw);top:max(14px,env(safe-area-inset-top,0px));bottom:max(12px,env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;justify-content:center;gap:clamp(8px,2vh,22px)}
.one5 .rt h2{margin:0;font:400 clamp(27px,3.3vw,54px)/1.2 var(--fude);color:#170d05!important;text-shadow:0 0 8px #fff3c4}
.one5 .rt p{margin:0;font-size:clamp(15px,1.25vw,20px);line-height:1.5;color:#231204;background:#fff6dcb8;padding:5px 12px}
.toyo.k55 .one5 .ft5{justify-content:flex-start}.toyo.k55 .one5 .ft5 .p5{flex:1 1 40%}
.toyo.k55 .one5 .hero5{top:0;width:min(46vw,96vh)}
.bk5{position:absolute;z-index:8;left:var(--pl);top:max(8px,env(safe-area-inset-top,0px))}
/* 引いた時の演出 */
.k55r{--fude:"Risshin Toyo","Noto Serif JP","Hiragino Mincho ProN",serif;--pl:max(16px,env(safe-area-inset-left,0px));position:fixed;inset:0;z-index:9800;overflow:hidden;background:#0a0604;cursor:pointer;color:#fff;font:15px/1.4 "Noto Serif JP","Hiragino Mincho ProN",serif;user-select:none;-webkit-user-select:none}
.k55r *{box-sizing:border-box}.k55r .st{position:absolute;inset:0}
.k55r .gd{position:absolute;inset:-3%;background:center/cover no-repeat}
.k55r .ry{position:absolute;left:50%;top:42%;width:190vmax;height:190vmax;margin:-95vmax 0 0 -95vmax;background:repeating-conic-gradient(#fff0 0 6deg,#fff8d077 9deg 10deg,#fff0 13deg 20deg);-webkit-mask:radial-gradient(circle,#000 6%,#0000 52%);mask:radial-gradient(circle,#000 6%,#0000 52%)}
.k55r .sm{position:absolute;background:center/100% 100% no-repeat}
.k55r .s1{left:50%;top:50%;width:150vh;height:112vh;margin:-58vh 0 0 -75vh}.k55r .s2{right:-6vw;top:-14vh;width:84vh;height:66vh}.k55r .s3{left:-8vw;bottom:-16vh;width:76vh;height:60vh;rotate:160deg}
.k55r .pc{position:absolute;left:50%;top:0;bottom:0;width:min(72vh,60vw);margin-left:calc(min(72vh,60vw)/-2);background:#15100c center 0/cover no-repeat;-webkit-mask:url("${A('fuchi.webp')}") center/100% 100% no-repeat;mask:url("${A('fuchi.webp')}") center/100% 100% no-repeat}
.k55r .cp{position:absolute;left:max(4vw,env(safe-area-inset-left,0px));bottom:max(5vh,env(safe-area-inset-bottom,0px));width:min(62vw,120vh)}
.k55r .rk5{display:block;font:900 clamp(52px,9vw,130px)/.86 "Times New Roman",serif;letter-spacing:-.02em;margin-left:16px;width:max-content;color:var(--rc);background:linear-gradient(#fffbe0 8%,var(--rc) 48%,#8a4a08 58%,#ffe9a0 92%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 3px 0 #1c0f04) drop-shadow(0 0 2px #1c0f04)}
.k55r .obi5{height:clamp(84px,12vw,190px);transform-origin:0 50%}.k55r .obi5 .nm5{font-size:clamp(40px,6.4vw,100px)}.k55r .obi5 .nm5.long{font-size:clamp(30px,4.6vw,72px)}.k55r .obi5 canvas{width:clamp(46px,6vw,92px);height:clamp(46px,6vw,92px)}
.k55r .nw{position:absolute;right:6%;top:-10px;width:54px;height:54px;border-radius:50%;background:#b0200e;border:2px solid #f3d68a;font:400 30px/50px var(--fude);text-align:center;box-shadow:0 0 14px #ff6a3a}
.k55r .fl{position:absolute;left:50%;top:50%;width:var(--s);height:calc(var(--s)*.7);background:linear-gradient(135deg,#fffbe0,#f0b430)}
.k55r .wh{position:absolute;inset:0;background:#fff8dc;pointer-events:none;opacity:0}
.k55r .pre{position:absolute;inset:0;background:#0a0604}.k55r .pre i{position:absolute;left:0;right:0;top:50%;height:3px;margin-top:-1px;background:linear-gradient(90deg,#fff0,#ffe9a0 30%,#fff 50%,#ffe9a0 70%,#fff0);box-shadow:0 0 24px 5px #f0b430}
.k55r .sk{position:absolute;z-index:5;right:max(14px,env(safe-area-inset-right,0px));top:max(12px,env(safe-area-inset-top,0px));min-width:64px;height:48px;border:2px solid #f3d68a;border-radius:6px;background:#120c08d9;color:#ffe9a8;font:700 20px/1 serif;cursor:pointer}
.k55r .ct{position:absolute;z-index:5;right:calc(max(14px,env(safe-area-inset-right,0px)) + 76px);top:calc(max(12px,env(safe-area-inset-top,0px)) + 12px);font:700 17px/24px serif;color:#fff;text-shadow:0 0 4px #000,0 1px 3px #000}
.k55r .gd{animation:k5gd calc(var(--t) + .5s) ease-out var(--d) both}.k55r .ry{animation:k5ry 9s linear both}.k55r .s1{animation:k5s1 .34s cubic-bezier(.1,.9,.3,1) var(--d) both}.k55r .s2{animation:k5s1 .3s cubic-bezier(.1,.9,.3,1) calc(var(--d) + .12s) both}.k55r .s3{animation:k5s1 .3s cubic-bezier(.1,.9,.3,1) calc(var(--d) + .2s) both}
.k55r .pc{animation:k5pc .46s cubic-bezier(.15,.9,.3,1) calc(var(--d) + .1s) both}.k55r .rk5{animation:k5rk .3s cubic-bezier(.2,1.4,.4,1) calc(var(--d) + .46s) both}.k55r .obi5{animation:k5ob .26s ease-out calc(var(--d) + .34s) both}.k55r .obi5>*{animation:k55in .24s ease-out calc(var(--d) + .5s) both}.k55r .nw{animation:k5rk .3s cubic-bezier(.2,1.6,.4,1) calc(var(--d) + .75s) both}
.k55r .wh{animation:k5wh .42s ease-out var(--d) both}.k55r .pre{animation:k5pre .01s linear var(--d) forwards}.k55r .pre i{animation:k5li var(--d) cubic-bezier(.6,0,.9,.4) both}.k55r .fl{animation:k5fl var(--q) cubic-bezier(.1,.7,.4,1) calc(var(--d) + var(--e)) both}
@keyframes k5gd{from{transform:scale(1.09)}to{transform:none}}@keyframes k5ry{from{transform:none}to{transform:rotate(26deg)}}@keyframes k5s1{from{opacity:0;transform:scale(.18) rotate(-14deg)}}@keyframes k5pc{from{opacity:0;transform:scale(1.32)}}@keyframes k5rk{from{opacity:0;transform:scale(2.6)}}@keyframes k5ob{from{opacity:0;transform:scaleX(.04)}}@keyframes k5wh{from{opacity:.95}to{opacity:0}}@keyframes k5pre{to{opacity:0;visibility:hidden}}@keyframes k5li{0%{opacity:0;transform:scaleX(0)}70%{opacity:1;transform:scaleX(1) scaleY(1)}100%{transform:scaleX(1) scaleY(26)}}
@keyframes k5fl{from{opacity:1;transform:translate(0,0) rotate(0)}70%{opacity:1}to{opacity:0;transform:translate(var(--x),var(--y)) rotate(var(--a))}}
@media (prefers-reduced-motion:reduce){.k55r *{animation-duration:.01s!important;animation-delay:0s!important}.k55r .fl,.k55r .pre,.k55r .wh{display:none}}
@media (max-height:500px){.k55 .nx5{display:none}.k55 .cap5{bottom:2px}.cf5 .pn{padding:28px 18px 10px}.cf5 p{margin-bottom:6px;font-size:16px}.cf5 .bt{margin-top:8px}.k55 .hero5{top:30px}.ttl5{font-size:44px}.ttl5.long{font-size:32px}.toyo.k55 .f5 button{width:47px}.toyo .side5 .p5{min-height:56px;padding:4px 22px}.toyo .btn5.four .p5{min-height:48px}.k55 .side5{gap:3px;top:calc(62px + env(safe-area-inset-top,0px));bottom:max(4px,env(safe-area-inset-bottom,0px))}.own5{font-size:12px;line-height:1.3}.own5 .us5{display:none}.side5:has(.tk5) .own5{display:none}.k55 .f5 span{display:none}.k55 .side5 .p5 span{padding:0 10px}}
/* 12/26 K1562：3D の武将の絵は地が透き通し。縁の形で切らず、金の地の上に立たせる */
.k55 .hero5.b3d,.k55r .pc.b3d{background-color:transparent;background-position:50% 100%;background-size:contain;-webkit-mask:linear-gradient(#000 80%,#0000);mask:linear-gradient(#000 80%,#0000)}
.k55r .pc.b3d{width:min(100vh,90vw);margin-left:calc(min(100vh,90vw)/-2);background-size:auto 134%;background-position:50% 0}.toyo.k55 .one5 .hero5.b3d{background-size:auto 122%;background-position:50% 0}
.k55 .f5 button.b3d{background-size:150%,100%;background-position:50% 12%,0 0}
.k55 .fan5 button.b3d{background-size:cover;background-position:50% 0}
`;
// K1855（aimi 12/30「新のマークが小さすぎて見えないから、大きくして」「詳細も大きく」）：出た時の「新」・十人の札の「新」・武将の絵の横の［詳細］を画面の幅に合わせて大きく。?k1855=0 で前
const CSS55 = typeof location !== 'undefined' && /[?&]k1855=0(&|$)/.test(location.search) ? '' : `
.k55r .nw{--z:clamp(84px,9.4vw,170px);right:1%;top:auto;bottom:calc(100% - clamp(84px,12vw,190px)*.5);width:var(--z);height:var(--z);display:grid;place-items:center;border-width:4px;font-size:calc(var(--z)*.6);line-height:1;box-shadow:0 0 0 2px #1c0f04,0 0 26px #ff6a3a}
.fan5 .nw{--z:clamp(34px,3.7vw,64px);width:var(--z);height:var(--z);display:grid;place-items:center;font-size:calc(var(--z)*.6);line-height:1;border-width:2px;box-shadow:0 1px 5px #000a}
.toyo.k55 .fd5{top:auto;right:2%;bottom:calc(100% - 34px);width:auto;min-width:clamp(104px,9.6vw,176px);min-height:clamp(52px,4.7vw,84px);font-size:clamp(22px,2.1vw,38px);letter-spacing:.12em;text-indent:.12em}
`;
function css() { if (!document.getElementById('k1555-css')) { const s = document.createElement('style'); s.id = 'k1555-css'; s.textContent = CSS + CSS55; document.head.appendChild(s); } }

// ---------------- 絵 ----------------
const monSrc = async (b) => { const C = await import('../bushou_card_art.js'), c = document.createElement('canvas'); c.width = c.height = 220; if (!C.drawCardMon(c, b.name, '#1c1206')) return ''; const o = document.createElement('canvas'); o.width = 480; o.height = 720; o.getContext('2d').drawImage(c, 90, 190, 300, 300); return o.toDataURL('image/png'); };
export const srcOf = async (b, zen) => {
  if (K1562) return bushoSrc(b.id, zen) || monSrc(b).catch(() => '');   // 12/26 K1562：3D の武将を撮った絵（地は透き通し）
  try { if ((await portraits()).has(b.id)) return portraitSrc(b.id); } catch (e) { /* 次へ */ }
  try { const M = await import('../busho_portrait.js'); return (await Promise.race([M.portrait(b.name), new Promise((r) => setTimeout(r, 1500))])) || ''; } catch (e) { return ''; }
};
const bg = (n, s) => { if (!n || !s) return; if (K1562) n.classList.add('b3d'); n.style.backgroundImage = `url("${s}")${K1562 && n.tagName === 'BUTTON' ? ',radial-gradient(circle at 50% 30%,#f3d98e,#a9782a 75%)' : ''}`; };
const pic = (b) => `data-k5p="${esc(b.id)}|${esc(b.name)}"`;
const fill = (root) => {
  for (const n of root.querySelectorAll('[data-k5p]')) { const [id, name] = n.dataset.k5p.split('|'); n.removeAttribute('data-k5p'); srcOf({ id, name }, !!n.closest('.one5') || (isEkaki(id) && n.classList.contains('hero5'))).then((s) => bg(n, s)); }
  const cs = [...root.querySelectorAll('canvas[data-k5m]')]; if (!cs.length) return;
  import('../bushou_card_art.js').then((C) => { for (const c of cs) { try { if (!C.drawCardMon(c, c.dataset.k5m, '#1c1206')) c.remove(); } catch (e) { c.remove(); } } }).catch(() => cs.forEach((c) => c.remove()));
};
const wait = (src) => new Promise((r) => { if (!src) return r(); const im = new Image(); im.onload = () => (im.decode ? im.decode().catch(() => {}).then(r) : r()); im.onerror = r; im.src = src; });
const GD = { SSR: 'kin.webp', SR: 'dou.webp', R: 'washi.webp', N: 'washi.webp' };
let warmed = null;
export function warm() { css(); try { document.fonts?.load?.('20px "Risshin Toyo"', '登用'); } catch (e) { /* 字は後で替わる */ } return warmed || (warmed = Promise.all(['kin.webp', 'sumi1.webp', 'sumi2.webp', 'obi.webp', 'fuchi.webp', 'dou.webp', 'washi.webp'].map((f) => wait(A(f))))); }

const long = (s, n = 5) => (String(s).length >= n || isEn() ? ' long' : '');
const nameBand = (b, small = '') => `<div class="obi5"><canvas width="128" height="128" data-k5m="${esc(b.name)}" aria-hidden="true"></canvas><div class="nm5${long(b.name)}">${small ? `<small>${small}</small>` : ''}<span>${esc(b.name)}</span></div>`;
const dg = (s) => String(s).replace(/[×\d]+/g, '<i class="dg5">$&</i>');   // 筆の字の「1」は「7」に見えるので、数だけ明朝
const plate = (a, big, small, cls = '', attr = '') => `<button type="button" class="p5 ${cls}" data-a="${a}" ${attr}><b>${dg(big)}</b>${small ? `<span>${small}</span>` : ''}</button>`;
const FUDA = '<i class="fuda5" aria-hidden="true"></i>';

// ---------------- 本画面 ----------------
//   c：{ web, st, banner, pick（目当て。無ければ null）, face（目当てが無い時に見せる武将）, faces, focus（押して替えられる id）, pity:{ n, label }, pickLeft, rate, tiers, tks, hensei, koukan, armpick, out }
export function home(el, c) {
  css(); el.classList.add('k55');
  const b = c.pick || c.face, top = el.querySelector('.ty-top'), tabs = el.querySelector(':scope>.ty-focus'), main = el.querySelector('.ty-main');
  if (!b || !main) return false;
  if (top && tabs) { const x = top.querySelector('h1'); x ? x.after(tabs) : top.prepend(tabs); }
  const f = c.focus, fi = f.indexOf(b.id), at = (d) => f[(fi + d + f.length) % f.length];
  const ttl = c.banner.name && c.pick ? L(c.banner.name, c.banner.en || c.banner.name) : L('武将登用', 'Recruiting'), un = c.banner.until?.label;
  const nav = f.length > 1 ? `<button type="button" class="nav5 p" data-a="focus" data-id="${esc(at(-1))}" aria-label="前の武将">‹</button><button type="button" class="nav5 n" data-a="focus" data-id="${esc(at(1))}" aria-label="次の武将">›</button>` : '';
  const pit = c.pity ? L(`${c.web ? '' : '有料の登用 '}あと<i>${c.pity.n}</i>回で${esc(c.pity.label)}`, `${esc(c.pity.en)} in <i>${c.pity.n}</i>${c.web ? '' : ' paid'}`) : '';
  const sub = [c.pick && c.rate ? L(`${esc(b.name)} 出る率 ${c.rate}（一人ごと）`, `Target rate ${c.rate} each`) : '', c.pick && c.pickLeft ? L(`あと${c.pickLeft}回で確定`, `guaranteed in ${c.pickLeft}`) : ''].filter(Boolean).join('・');
  const btns = c.web
    ? `<div class="btn5">${plate('wone', L('1回', '×1'), `${FUDA}${L('1枚・無料', 'Free')}`, '', `aria-label="${L('1回登用する', 'Recruit once')}"`)}${plate('wten', L('10回', '×10'), `${FUDA}${L('10枚・無料', 'Free')}`, 'go', `aria-label="${L('10回登用する', 'Recruit 10 times')}"`)}</div>`
    : `<div class="btn5${c.tiers.length > 1 ? ' four' : ''}">${plate('free', L('無料 1回', 'Free ×1'), `${FUDA}${L(`今日の残り ${c.st.free}回`, `${c.st.free} left today`)}`, 'go', c.st.free > 0 ? '' : 'disabled')}${c.tiers.map((t) => plate('tier', esc(t.name), `${L('小判', 'Koban')} ${yen(t.cost)}`, t.id === 'tokusen' ? 'up' : '', `data-id="${esc(t.id)}"`)).join('')}</div>`;
  const g = document.createElement('div'); g.className = 'g5';
  g.innerHTML = `<div class="ray5"></div><div class="sumi5" style="background-image:url('${A('sumi1.webp')}');left:-6vw;top:2vh;width:57vw;height:104vh"></div>
    <div class="hero5" ${pic(b)} role="img" aria-label="${esc(b.name)}"></div>${nav}
    <div class="cap5 r-${b.rank}" style="--rc:${RC[b.rank]}"><b class="rk5">${esc(b.rank)}</b>${nameBand(b, `<span>${esc(houseOf(b))}</span>`)}<button type="button" class="fd5" data-a="fdetail" aria-label="詳細を見る">詳細</button></div></div>
    <div class="side5"><div><h2 class="ttl5${long(ttl, 6)}">${esc(ttl)}</h2><p class="sub5">${un ? `<b>${esc(un)}</b>` : ''}<span class="nx5">${c.banner.next ? esc(L(c.banner.next, c.banner.nextEn || c.banner.next)) : ''}</span></p></div>
      ${c.faces.length > 1 ? `<div class="f5">${c.faces.map((x) => `<button type="button" ${f.includes(x.id) ? `data-a="focus" data-id="${esc(x.id)}"` : `data-a="k5d" data-id="${esc(x.id)}"`} class="${x.id === b.id ? 'on' : ''}" style="--rc:${RC[x.rank]}" ${pic(x)} aria-label="${esc(x.rank)} ${esc(x.name)}"><span>${esc(x.name)}</span></button>`).join('')}</div>` : ''}
      <div class="pit5">${pit ? `<b>${pit}</b>` : ''}${sub ? `<small>${sub}</small>` : ''}</div>
      ${c.tks.length ? `<div class="tk5">${c.tks.map(([k, n, m]) => `<button type="button" data-a="tk" data-k="${k}">${L(`${esc(n)} ${m}枚を使う`, `Use ticket (${m})`)}</button>`).join('')}</div>` : ''}
      ${btns}
      <div><div class="lk5"><button type="button" data-a="rates">提供割合</button><button type="button" data-a="hist">登用履歴</button>${c.armpick ? '<button type="button" data-a="armpick">兵種・家登用</button>' : ''}${c.hensei ? '<button type="button" data-a="hensei">軍団編成</button>' : ''}${c.koukan ? '<button type="button" data-a="koukan">交換所</button>' : ''}</div>
      <p class="own5"><span class="us5">登用した武将はオンライン対戦で使用します　</span><span>持っている武将 ${Object.keys(c.st.owned).length}人・武将印 ${c.st.seals}</span></p></div></div>`;
  main.replaceWith(g); fill(g); warm();
  return true;
}

// ---------------- 確認の札 ----------------
//   o：{ text, item（札の横の字）, note, links:[[data-a, 字]], go(), link(a) }。閉じる＝何も起きない
export function confirm(el, o) {
  css(); el.querySelector('.cf5')?.remove();
  const d = document.createElement('div'); d.className = 'cf5'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', L('確認', 'Confirm'));
  d.innerHTML = `<div class="bx"><div class="pn"><h2>${L('確認', 'Confirm')}</h2><p>${o.text}</p><div class="it">${FUDA}${o.item}</div>${o.note ? `<p class="nt">${o.note}</p>` : ''}${(o.links || []).length ? `<div class="ln">${o.links.map(([a, t]) => `<button type="button" data-c="${a}">${t}</button>`).join('')}</div>` : ''}</div>
    <div class="bt"><button type="button" class="p5" data-c="no"><b>${L('閉じる', 'Close')}</b></button><button type="button" class="p5 go" data-c="go"><b>${L('登用', 'Recruit')}</b></button></div></div>`;
  let did = false;
  d.onclick = (e) => { e.stopPropagation(); const b = e.target.closest('[data-c]'); if (!b && e.target !== d) return; if (did) return; did = true; const a = b ? b.dataset.c : 'no'; d.remove(); if (a === 'go') o.go(); else if (a !== 'no') o.link?.(a); };
  el.appendChild(d); d.querySelector('[data-c="go"]').focus?.({ preventScroll: true });
}

// ---------------- 引いた時の演出 ----------------
const SEC = { SSR: 4.0, SR: 2.7, R: 1.7, N: 1.4 }, PRE = { SSR: .72, SR: .3, R: 0, N: 0 };
//   list：武将の並び。isNew(b)。押すと次へ・［▶▶］で終わりまで飛ばす。終わると解く
export async function reveal(list, { isNew = () => false } = {}) {
  css(); const srcs = await Promise.race([Promise.all(list.map((b) => srcOf(b, true))), new Promise((r) => setTimeout(() => r(null), 3000))]) || list.map(() => '');
  await Promise.race([Promise.all([warm(), wait(srcs[0])]), new Promise((r) => setTimeout(r, 2500))]);
  const N = list.length, quiet = still(), au = await import('../audio.js').catch(() => null);
  const el = document.createElement('div'); el.className = 'k55r'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', L('登用の演出', 'Recruiting'));
  el.innerHTML = `<div class="st"></div>${N > 1 ? '<span class="ct"></span>' : ''}<button type="button" class="sk" aria-label="演出を飛ばす">▶▶</button>`;
  document.body.appendChild(el);
  const st = el.querySelector('.st'), ct = el.querySelector('.ct'); let skip = false, next = null;
  dressSkip(el.querySelector('.sk'));
  el.onclick = (e) => { if (e.target.closest('.sk')) skip = true; next?.(skip); };
  for (let i = 0; i < N && !skip; i++) {
    const b = list[i], rk = RC[b.rank] ? b.rank : 'N', pre = quiet ? 0 : PRE[rk], sec = (SEC[rk] + (N > 1 ? 0 : .6)) * (quiet ? .6 : 1);
    if (i) await Promise.race([wait(srcs[i]), new Promise((r) => setTimeout(r, 1200))]);
    wait(srcs[i + 1]);   // 次の一人の絵を先に解いておく
    const nf = quiet ? 0 : rk === 'SSR' ? 26 : rk === 'SR' ? 12 : 0; let fl = '';
    for (let k = 0; k < nf; k++) { const a = Math.random() * 6.283, r = 40 + Math.random() * 50; fl += `<i class="fl" style="--s:${(5 + Math.random() * 11).toFixed(0)}px;--x:${(Math.cos(a) * r * 1.4).toFixed(1)}vmin;--y:${(Math.sin(a) * r).toFixed(1)}vmin;--a:${(Math.random() * 900 - 450) | 0}deg;--q:${(1 + Math.random() * 1.6).toFixed(2)}s;--e:${(Math.random() * .25).toFixed(2)}s"></i>`; }
    const s = document.createElement('div'); s.className = `st r-${rk}`; s.style.cssText = `--rc:${RC[rk]};--d:${pre}s;--t:${sec}s`;
    s.innerHTML = `<div class="gd" style="background-image:url('${A(GD[rk])}')"></div>${rk === 'SSR' || rk === 'SR' ? '<div class="ry"></div>' : ''}<div class="sm s1" style="background-image:url('${A('sumi1.webp')}')"></div>${rk === 'SSR' || rk === 'SR' ? `<div class="sm s2" style="background-image:url('${A('sumi2.webp')}')"></div>` : ''}${rk === 'SSR' ? `<div class="sm s3" style="background-image:url('${A('sumi2.webp')}')"></div>` : ''}
      <div class="pc"></div>${fl}<div class="cp"><b class="rk5">${esc(rk)}</b>${nameBand(b, `<span>${esc(houseOf(b))}</span>`)}${isNew(b) ? `<span class="nw">${L('新', 'N')}</span>` : ''}</div></div>${rk === 'N' || rk === 'R' ? '' : '<div class="wh"></div>'}${pre ? '<div class="pre"><i></i></div>' : ''}`;
    bg(s.querySelector('.pc'), srcs[i]); fill(s); st.replaceChildren(s); if (ct) ct.textContent = `${i + 1}/${N}`;
    const T = [];
    T.push(setTimeout(() => { try { au?.sfx?.('otaiko', rk === 'SSR' ? .95 : rk === 'SR' ? .7 : .35); navigator.vibrate?.(rk === 'SSR' ? [60, 40, 120] : rk === 'SR' ? 50 : 15); } catch (e) { /* 音の無い端末 */ } }, pre * 1000));
    const t0 = performance.now();
    await new Promise((r) => { next = (all) => { if (all || performance.now() - t0 > (pre + .35) * 1000) r(); }; T.push(setTimeout(r, (pre + sec) * 1000)); });
    next = null; T.forEach(clearTimeout);
  }
  return () => { el.style.transition = 'opacity .22s'; el.style.opacity = '0'; el.style.pointerEvents = 'none'; setTimeout(() => el.remove(), 240); };   // 結果の画面を敷いてから外す（間に前の画面が見えない）
}

// ---------------- 結果 ----------------
//   foot：[{ a, big, small, cls }]（toyo_screen.js の done がその時に要る釦だけ渡す）
const back5 = () => (K1554 ? (k1554Css(), `<div class="bk5">${k1554Back('data-a="back"')}</div>`) : '');   // K1554 の大きい［＜ 戻る］を結果の左上にも
const feet = (f) => `<div class="ft5">${f.filter((x) => !(K1554 && x.a === 'back')).map((x) => plate(x.a, x.big, x.small || '', x.cls || '')).join('')}</div>`;
export function resultFan(el, results, { got = [], foot = [] } = {}) {
  css(); el.classList.add('k55'); const n = results.length, nNew = results.filter((r) => !r.dup).length;
  el.innerHTML = `<div class="res5">${back5()}<h2><span>${dg(L(`${n}人を登用しました`, `${n} generals recruited`))}</span><small>${L(`新しい武将 ${nNew}人`, `${nNew} new`)}${got.length ? `・${got.map((g) => esc(g.label)).join('・')}` : ''}</small></h2>
    <div class="fan5" style="--n:${n}">${results.map((r, i) => { const b = r.b; return `<button type="button" class="r-${b.rank}" data-a="rd" data-i="${i}" style="--i:${i - (n - 1) / 2};--rc:${RC[b.rank]}" ${pic(b)} aria-label="${esc(b.rank)} ${esc(b.name)}"><span class="g">${esc(b.rank)}</span>${r.dup ? `<span class="du">${L(`武将印<br>+${r.seal | 0}`, `Seals +${r.seal | 0}`)}</span>` : `<span class="nw">${L('新', 'N')}</span>`}<span class="n">${esc(b.name)}</span></button>`; }).join('')}</div>${feet(foot)}</div>`;
  fill(el);
}
export function resultOne(el, r, { got = [], foot = [], info = '' } = {}) {
  css(); el.classList.add('k55'); const b = r.b;
  el.innerHTML = `<div class="one5" style="background-image:url('${A(GD[b.rank] || GD.N)}')">${back5()}<div class="ray5"></div><div class="sumi5" style="background-image:url('${A('sumi1.webp')}');left:-4vw;top:-2vh;width:64vw;height:106vh"></div>
    <div class="hero5" ${pic(b)} role="img" aria-label="${esc(b.name)}"></div>
    <div class="cap5 r-${b.rank}" style="--rc:${RC[b.rank]}"><b class="rk5">${esc(b.rank)}</b>${nameBand(b, `<span>${esc(houseOf(b))}</span>`)}<button type="button" class="fd5" data-a="detail" aria-label="詳細を見る">詳細</button></div></div>
    <div class="rt"><h2>${esc(b.name)}を登用しました</h2><p id="ty-info">${esc(info)}</p>${r.dup ? `<p role="status">${L(`持っている武将なので、武将印 ${r.seal | 0} に変えました（交換所で使えます）`, `Already owned: turned into ${r.seal | 0} seals`)}</p>` : ''}${got.length ? `<p>${L(`${got.map((g) => esc(g.label)).join('・')}が届いた`, got.map((g) => esc(g.label)).join(', '))}</p>` : ''}${feet(foot)}</div></div>`;
  fill(el);
}
