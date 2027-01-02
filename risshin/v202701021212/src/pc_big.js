// UI（長 12/31「パソコンで間延びしている所」）：横 1400・縦 800 以上でマウスの画面は、携帯向けの大きさのまま小さく中央に寄る所を大きくする。
//   大きさと置き場だけ（形と字は同じ・題の画面は触らない）。?pc1600=0 で前。
if (typeof document !== 'undefined' && !/[?&]pc1600=0(&|$)/.test(location.search)) {
  const s = document.createElement('style'); s.id = 'pc1600-css';
  // 設定：字と行を大きく・列を広げる（下の切れていた行も見える）。心得：三枚の札を 1.45 倍。地図：右の欄を 1.2 倍
  s.textContent = '@media (min-width:1400px) and (min-height:800px) and (not (pointer:coarse)){'
    + 'html body #screen .wrap.st-screen{max-width:1180px;zoom:1.15;height:calc((100dvh - var(--st-top,62px) - env(safe-area-inset-bottom,0px)) / 1.15)}'
    + 'html body .k51.kk .cards,html body .k51.kk h2,html body .k51.kk .bt,html body .k74 .k74-top > *{zoom:var(--pc-k,1)}'
    + 'html body #screen .jp.j3 #jp-side{zoom:1.2}'
    + '}';
  document.head.appendChild(s);
  // 画面の幅（と高さ）で決まる倍率：携帯 844 と同じくらいの割合に見える大きさ。心得の札・戦の地図の上の釦と戦の名が使う（1600×900 で 1.45）
  const fit = () => { const k = matchMedia('(min-width:1400px) and (min-height:800px) and (not (pointer:coarse))').matches ? Math.round(Math.min(1.75, innerWidth / 1100, innerHeight / 620) * 100) / 100 : 1; globalThis.__pcK = k; document.documentElement.style.setProperty('--pc-k', k); };
  fit(); addEventListener('resize', fit);
}
