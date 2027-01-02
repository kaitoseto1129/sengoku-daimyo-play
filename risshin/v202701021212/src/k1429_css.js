// K1429：天下の地図の見た目（札・釦・凡例・城主の札）。japan.js の injectStyle の後に入れる
export const CSS1429 = `
#screen .k29:not(.j3) .jp-tools .btn { line-height: 1.2; align-content: center; align-items: center; padding-top: 0; padding-bottom: 0; }
.k29 .jp-map { background: var(--iro-ai-5,#123a5c); }
.k29 .jp-map::after { box-shadow: inset 0 0 0 1px rgba(0,0,0,.6), inset 0 0 90px rgba(var(--iro-sumi-0-c,4,12,22),.5); }
#screen .k29:not(.j3) .jp-tools .btn { background: linear-gradient(var(--iro-sumi-3,#2b241a), var(--iro-sumi,#14110c)); color: var(--iro-washi,#f3e6c8); border: 1px solid var(--iro-kin-4,#8f7440); box-shadow: 0 2px 6px rgba(0,0,0,.45), inset 0 1px 0 rgba(var(--iro-kin-1-c,255,236,190),.16); font-weight: 700; }
#screen .k29:not(.j3) .jp-tools .btn:hover, #screen .k29:not(.j3) .jp-tools .btn[aria-expanded="true"] { background: linear-gradient(var(--iro-kin-5,#6a4a17), var(--iro-sumi-3,#35240c)); color: var(--iro-kin-1,#fff3cf); }
.k29:not(.j3) .jp-season, .k29:not(.j3) .jp-moves, .k29:not(.j3) .jp-legend, .k29:not(.j3) .jp-hint { background: rgba(var(--iro-sumi-c,20,17,12),.84); color: var(--iro-washi,#f3ead6); box-shadow: 0 0 0 1px rgba(var(--iro-kin-c,201,162,74),.55), 0 3px 12px rgba(0,0,0,.45); }
.k29:not(.j3) .jp-moves > small { color: var(--iro-kin-2,#d8c08a); }
.k29:not(.j3) .jp-moves li em { border-color: var(--iro-washi-4,#a58d5c); } .k29:not(.j3) .jp-moves li.th em { color: var(--iro-shu-1,#ffb09a); border-color: var(--iro-shu-1,#ffb09a); }
.k29:not(.j3) .jp-season b { box-shadow: 0 0 0 2px var(--iro-kin,#c9a24a); }
.k29:not(.j3) .jp-legend .lg:is(.yama,.hira,.toride) { width: 26px; height: 22px; border: 0; border-radius: 0; background: url(assets/map3d/kuni/castles.webp) no-repeat; background-size: 416% auto; vertical-align: -6px; }
.k29:not(.j3) .jp-legend .lg.hira { background-position: 33.3% 50%; } .k29:not(.j3) .jp-legend .lg.yama { background-position: 66.7% 50%; } .k29:not(.j3) .jp-legend .lg.toride { background-position: 100% 50%; }
.k29:not(.j3) .jp-legend .lg.hq { border-color: var(--iro-kin-2,#ffd772); background: var(--iro-kin-5,#7a5a18); } .k29:not(.j3) .jp-legend .lg.tgt { border-color: var(--iro-shu-2,#ff5238); }
.k29:not(.j3) .jp-legend .lgd { color: var(--iro-kin-2,#ffd45e); } .k29:not(.j3) .jp-legend .lgr { border-top-color: var(--iro-kin-2,#e9d6a4); } .k29:not(.j3) .jp-legend .lgr.front { border-top-color: var(--iro-shu-2,#ff5238); }
#screen .k29:not(.j3) .jp-season b { display: grid; place-items: center; line-height: 1; color: var(--iro-kin-1,#fff3cf); }
.k29:not(.j3) .jp-legend span { white-space: nowrap; }
#screen .k29:not(.j3) .jp-legend b.lgd { display: inline; width: auto; height: auto; }
#screen .k29:not(.j3) .jp-tools.open { background: rgba(var(--iro-sumi-c,20,17,12),.88); box-shadow: 0 0 0 1px rgba(var(--iro-kin-c,201,162,74),.5); }
/* 顔：肖像の顔の所を大きく切り出す */
.k29 .jp-face.k29f { display: block; background: var(--iro-sumi,#15110d) 47% 11%/178% auto no-repeat; box-shadow: 0 0 0 1px var(--iro-kin,#c9a24a), 0 2px 6px rgba(0,0,0,.5); }
.k29 .jp-rsb img.jp-face[src*="portrait/"] { object-position: 50% 6%; transform: scale(1.7); transform-origin: 48% 16%; clip-path: inset(6.6% 21.4% 34.6% 19.8%); box-shadow: none; }
#screen .k29 .j3-clan img, #screen .k29 .j3-bust img, .k29 .jp-lords img { object-fit: cover; object-position: 50% 7%; }
/* 城主の札：大きな肖像・名・年・四つの力 */
.k29l { display: block; isolation: isolate; position: relative; width: 100%; margin: 10px 0 8px; padding: 0; text-align: left; color: var(--iro-washi-0,#f7efdc); background: var(--iro-sumi,#14100b); border: 2px solid var(--iro-kin,#c9a24a); box-shadow: 0 0 0 1px var(--iro-sumi-2,#2a1d0c), 0 0 0 4px rgba(var(--iro-kin-c,201,162,74),.22), 0 6px 18px rgba(0,0,0,.55); cursor: pointer; font-family: var(--ui); overflow: hidden; }
.k29l:hover { border-color: var(--iro-kin-1,#ffdc7c); }
.k29l .ph { display: block; height: 236px; background: var(--iro-sumi,#15110d) 50% 7%/112% auto no-repeat; }
.k29l .ph.alt { background-size: 150% auto; background-position: 47% 9%; }
.k29l .ph::after { content: ''; position: absolute; inset: 0 0 auto; height: 236px; background: linear-gradient(transparent 46%, rgba(var(--iro-sumi-0-c,16,12,8),.55) 68%, var(--iro-sumi,#14100b) 99%), linear-gradient(90deg, rgba(var(--iro-sumi-0-c,16,12,8),.35), transparent 30%); }
.k29l .mn { position: absolute; z-index: 1; left: 10px; top: 10px; padding: 3px 10px 4px; font: 700 13px/1.3 var(--display); letter-spacing: .16em; color: var(--iro-sumi-2,#2a1a06); background: linear-gradient(var(--iro-kin-1,#ffe9ae), var(--iro-kin,#c9a24a)); box-shadow: 0 1px 4px rgba(0,0,0,.6); }
.k29l .nm { position: absolute; z-index: 1; left: 12px; right: 12px; top: 166px; height: 62px; display: flex; flex-direction: column; justify-content: flex-end; text-shadow: 0 2px 3px #000, 0 0 12px rgba(0,0,0,.8); }
.k29l .nm em { font: 500 13px/1.4 var(--ui); font-style: normal; color: var(--iro-washi,#ecd9a6); }
.k29l .nm b { font: 800 30px/1.15 var(--display); letter-spacing: .08em; color: var(--iro-washi-0,#fff6df); white-space: nowrap; }
.k29l .ab { display: grid; grid-template-columns: repeat(4, 1fr); border-top: 1px solid rgba(var(--iro-kin-c,201,162,74),.6); background: linear-gradient(var(--iro-sumi-2,#211a11), var(--iro-sumi,#15110b)); }
.k29l .ab span { display: grid; justify-items: center; gap: 1px; padding: 7px 4px 8px; border-left: 1px solid rgba(var(--iro-kin-c,201,162,74),.28); font-size: 12px; color: var(--iro-washi-3,#cdbb90); }
.k29l .ab span:first-child { border-left: 0; }
.k29l .ab b { font: 800 23px/1 var(--display); color: var(--iro-washi-0,#f7efdc); font-variant-numeric: tabular-nums; }
.k29l .ab b.hi { color: var(--iro-kin-2,#ffd45e); }
.k29l .ab i { display: block; width: 78%; height: 4px; margin-top: 3px; background: linear-gradient(90deg, var(--iro-kin-2,#e0b552) var(--v), rgba(var(--iro-washi-c,236,228,210),.14) var(--v)); }
.k29k { display: grid; gap: 6px; margin: 8px 0 6px; }
.k29k > small { font-size: 12px; letter-spacing: .14em; color: var(--iro-kin-2,#d8c08a); }
.k29k button { display: grid; grid-template-columns: 56px 1fr; gap: 10px; align-items: center; padding: 4px 8px 4px 4px; min-height: 64px; text-align: left; color: var(--iro-washi-0,#f7efdc); background: rgba(var(--iro-washi-c,236,228,210),.05); border: 1px solid rgba(var(--iro-kin-c,201,162,74),.45); cursor: pointer; font-family: var(--ui); }
.k29k button:hover { border-color: var(--iro-kin-1,#ffdc7c); }
.k29k .jp-face { width: 56px; height: 56px; }
.k29k b { display: block; font: 700 17px/1.3 var(--display); letter-spacing: .05em; }
.k29k small { font-size: 13px; color: var(--iro-washi-3,#cdbb90); } .k29k small i { font-style: normal; color: var(--iro-washi-0,#f7efdc); font-weight: 700; margin: 0 6px 0 2px; }
.k29 .jp-bdh .jp-face.huge { width: 104px; height: 132px; background-size: 150% auto; background-position: 47% 8%; } .k29 .jp-bdh { grid-template-columns: 104px 1fr auto; }
.k29 .jp-face.big { width: 72px; height: 72px; } .k29 .jp-hyo-head { grid-template-columns: 72px 1fr; }
@media (max-height: 500px) { .k29l .ph, .k29l .ph::after { height: 190px; } .k29l .nm { top: 122px; } .k29l .nm b { font-size: 26px; } }
`;
// K1428（kaito 12/24「武将たちの顔が真っ暗なのが良くない」）：内政の地図の肖像の顔を明るく。621 枚の顔の明るさ（0〜255）は中央 106。
//   特に暗い三枚（相馬義胤 35・宇喜多直家 50・堀秀村 68）はさらに上げる。絵は変えない。?k1428=0 で前
const FACE = (id, v) => `.k29 .k29l .ph[style*="/${id}.webp"], .k29 .jp-face.k29f[style*="/${id}.webp"], .k29 img[src*="portrait/${id}.webp"] { filter: brightness(${v}); }`;
export const CSS1428 = `
.k29 .k29l .ph, .k29 .jp-face.k29f, .k29 img[src*="portrait/"] { filter: brightness(1.38) contrast(.95); }
${FACE('soma_yoshitane', 2.6)}
${FACE('naoie_ukita', 2.1)}
${FACE('hori_hidemura', 1.8)}
`;
