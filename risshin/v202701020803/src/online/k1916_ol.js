// K1916（aimi 12/31「ui全部今日中に改善して」・docs/specs/ui_1231.md の 7）：登用・詳細・軍団・対戦・友達の見え方だけを一か所で直す。
//   パソコンは字と札を画面に合わせて大きく、携帯は余白を詰めて大事な物を先に見せる。率・値段・買う流れは触らない。?k1916o=0 で前
export const K1916O = !/[?&]k1916o=0(&|$)/.test(globalThis.location?.search || '');
const PC = '@media (min-width:1200px) and (min-height:640px)', SP = '@media (max-height:500px)';
const Q = 'html.ol16';
const CSS = `
/* 諸大名と戦う：家を選ぶ前は画面いっぱいに三つずつ。選んだ後は左に寄せる */
${Q} .tz-pane.era .tz-grid{flex:1 1 100%!important;grid-template-columns:repeat(3,1fr);grid-auto-rows:1fr;gap:10px;padding-bottom:12px}
${Q} .tz-pane.era .tz-col{display:none}
${Q} .tz-pane.era .tz-h{gap:16px;padding:8px 18px}
${Q} .tz-h .m canvas{width:34px!important;height:34px!important}
${Q} .tz-pane.era .tz-h .m canvas{width:clamp(48px,6vw,96px)!important;height:clamp(48px,6vw,96px)!important}
${Q} .tz-pane.era .tz-h b{font-size:clamp(20px,2vw,32px)}
${Q} .tz-pane.era .tz-h small{font-size:clamp(14px,1.3vw,21px)}
${Q} .tz-top .tz-b[aria-label]{white-space:nowrap;flex:none}
${Q} .tz.k1702 .tz-top .tz-b[aria-label]{font-size:20px}
${Q} .tz-g,${Q} .tz-mp,${Q} .tk-c i{font-size:12px}
/* 布陣：左の釦を一行に・置いた者の札を薄くしない・まだ残していない布陣帳の釦は薄くせず点線の枠で */
${Q} .fj-side .fj-b{white-space:nowrap;padding:0 1px;font-size:12px!important;letter-spacing:0}
${Q} .fj-card .kh{white-space:nowrap;letter-spacing:-.03em}
${Q} .fj-li.placed{opacity:1}
${Q} .fj-bk .fj-b{opacity:1!important}${Q} .fj-bk .fj-b[style*="opacity: 0.6"]{border-style:dashed}
/* 待合：緑の釦の字を読みやすく（白との比 3.4→5 余り） */
${Q} #lobby .rd:not([aria-pressed=true]),${Q} #lobby .st.ok{background:#217a35}${Q} #lobby-inv button[data-k=go]{background:#217a35!important;border-color:#217a35!important}
/* 敵を決める・称号 */
${Q} .tk-cards[data-k=foe]:empty{display:none}
${Q} .tk-c i{font-size:12px}
${Q} .nt-row small{font-size:13px}${Q} .nt-list{display:grid;grid-template-columns:repeat(3,1fr)}
/* 交換所：釦の字を一行に */
${Q} .koukan .kk-grid{grid-template-columns:repeat(auto-fill,minmax(230px,1fr))}
${Q} .koukan .kk-get{white-space:nowrap;padding:4px}
${Q} .hz-k7 .mn,${Q} .k7 .hd .btn.mn{font-size:30px;line-height:1}
${SP}{
${Q} .koukan>.kk-note,${Q} .koukan .kk-scroll>.kk-h:first-child{display:none}
${Q} .koukan .kk-fw{display:flex;gap:8px}
${Q} .koukan .kk-fw .kk-fs:first-child{flex:1 1 0;min-width:0}
${Q} .koukan .kk-fw .kk-fs:last-child{flex:none}
${Q} .koukan .kk-fw .kk-f{padding:0 10px}
${Q} .koukan .kk-bd{height:88px}${Q} .koukan .kk-card>[data-busho-art]{display:none!important}
${Q} .k55 .own5{display:none}
}
${PC}{
${Q} .tz-top{min-height:72px}
${Q} .tz-top h2{font-size:30px}
${Q} .tz-top .tz-b{min-height:56px;padding:0 22px;font-size:20px}
${Q} .tz-pane:not(.era) .tz-h{gap:14px;padding:8px 16px}
${Q} .tz-pane:not(.era) .tz-grid{grid-template-columns:1fr 1fr;grid-auto-rows:1fr;flex-basis:36%!important}
${Q} .tz-pane:not(.era) .tz-h b{font-size:22px}${Q} .tz-pane:not(.era) .tz-h small{font-size:16px}
${Q} .tz-pane:not(.era) .tz-h .m canvas{width:52px!important;height:52px!important}
${Q} .tz-pane .tz-col{zoom:1.4}
${Q} .tz .mc-strip span{font-size:20px!important}
${Q} .fj-b{min-height:52px;font-size:17px!important}
${Q} .fj-side .fj-b{width:104px;font-size:18px!important}
${Q} .fj-det{width:250px;font-size:18px;padding:12px 14px}${Q} .fj-det b{font-size:22px}${Q} .fj-det div{font-size:17px!important}
${Q} .fj-bk{width:250px!important;gap:8px!important}
${Q} .fj-card{transform:scale(1.35)}${Q} .fj-card.lift{transform:scale(1.5) translateY(-5px)}${Q} .fujin2.many .fj-card{transform:scale(1.1)}
${Q} .fj-li{min-height:62px;padding:4px 14px 4px 5px;gap:9px;font-size:18px}${Q} .fj-li small{font-size:16px}${Q} .fj-li .fc{width:50px;height:50px}
${Q} .fj-ti b{font-size:23px!important}${Q} .fj-ti small,${Q} .fj-ti2{font-size:17px!important}
${Q} .fj-tip{font-size:17px}
${Q} .tyd-r{gap:16px}
${Q} .tyd-nm{font-size:46px}${Q} .tyd-rk{font-size:34px}${Q} .tyd-hs{font-size:22px}${Q} .tyd-hs canvas{width:40px;height:40px}
${Q} .tyd-arm{font-size:22px;padding:6px 18px}${Q} .tyd-arm b{font-size:28px}
${Q} .tyd-tabs{gap:10px}${Q} .tyd-tabs button{min-height:60px;font-size:22px}
${Q} .tyd-body{font-size:22px}${Q} .tyd-st{gap:20px 18px}${Q} .tyd-st .bar{height:16px;border-radius:8px}
${Q} .tyd-bt span{font-size:19px;padding:4px 14px}
${Q} .tyd-unit{font-size:20px;padding:8px 16px}${Q} .tyd-unit b{font-size:26px}
${Q} .tyd-foot button{min-height:58px;min-width:220px;font-size:20px}
${Q} .toyo .ty-ov>h2{font-size:28px}${Q} .toyo .ty-ov>.ty-scroll{zoom:1.6}
${Q} .koukan .kk-top h1{font-size:28px}${Q} .koukan .kk-chip{font-size:20px;padding:10px 20px}
${Q} .koukan .kk-note{font-size:17px}${Q} .koukan .kk-h{font-size:21px}${Q} .koukan .kk-f{min-height:52px;font-size:18px}
${Q} .koukan .kk-bd{height:150px}${Q} .koukan .kk-card b{font-size:22px}
${Q} .tk-wrap{zoom:1.4}
${Q} .nt-top h2{font-size:30px}${Q} .nt-top .nt-x{min-width:60px;min-height:56px;font-size:24px}${Q} .nt-top .nt-n{font-size:20px}
${Q} .nt-list{grid-auto-rows:1fr;gap:14px;flex:1;align-content:stretch}${Q} .nt-h{padding:18px 22px;gap:12px}${Q} .nt-h b{font-size:27px}${Q} .nt-row{font-size:20px}${Q} .nt-row small{font-size:18px}
${Q} .olh{padding-inline:40px}${Q} .olh .ol-top h2{font-size:32px}${Q} .olh .ol-back{min-width:60px;min-height:56px;font-size:26px}
${Q} .olh .ol-houses{max-height:none;margin-block:14px}${Q} .olh .ol-house{gap:26px}${Q} .olh .ol-house b{font-size:30px}
${Q} .olh .ol-house canvas{width:170px!important;height:170px!important}${Q} .olh .ol-go{min-height:64px;min-width:300px;font-size:25px}
${Q} .mt-end>div{zoom:1.45}
${Q} #lobby .head{font-size:20px}${Q} #lobby .head b{font-size:25px}${Q} #lobby .cnt span{font-size:19px}${Q} #lobby .cnt .pk2 select{font-size:22px;min-height:56px;min-width:120px}
${Q} #lobby .code{font-size:30px;min-height:60px}${Q} #lobby .bk{min-width:60px;min-height:60px;border-radius:30px}${Q} #lobby .mode,${Q} #lobby .mode.pk select{font-size:21px;min-height:56px}
${Q} #lobby .seat .nm{font-size:26px}${Q} #lobby .seat .role{font-size:20px}${Q} #lobby .seat .st{font-size:20px;min-height:42px;padding:0 20px}
${Q} #lobby .seat.empty .ad{font-size:28px}${Q} #lobby .seat.empty small{font-size:20px}${Q} #lobby .seat .no,${Q} #lobby .seat.empty .tk{font-size:22px}
${Q} #lobby .ev{font-size:20px;min-height:58px}${Q} #lobby .rd{min-width:300px;min-height:70px;font-size:27px}
${Q} #tomo-card{zoom:1.45}
}
`;
if (K1916O && typeof document !== 'undefined' && !document.getElementById('k1916-ol')) {
  document.documentElement.classList.add('ol16');
  const s = document.createElement('style'); s.id = 'k1916-ol'; s.textContent = CSS; document.head.appendChild(s);
}
