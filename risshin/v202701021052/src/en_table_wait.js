// 12/27 F75（?f75en=2・既定切）：戦の英語の表（i18n_ で始まる表の module）を、戦のコードの動的な読み込みの行から読み取り、着くまで待つ。
//   戦のコードは『頭で表を読み始め、着いたら addEn』と待たない（82 戦）ので、最初の札が表より 0.16〜0.21 秒先に描かれて日本語が一瞬出る（墨俣）。
//   battles.js の loadBattleDefinition と、main.js が別の道で読む 3 戦（森部・桶狭間・稲生）が、同じこの一つの関数を通る。待った ms は window.__f75enMs。
export const F75EN2 = typeof location !== 'undefined' && /[?&]f75en=2(&|$)/.test(location.search);
export async function f75EnWaitFile(id, file) {
  const t0 = performance.now();
  try {
    const src = await (await fetch(new URL(file, import.meta.url))).text();
    const tabs = [...new Set([...src.matchAll(/import\('\.\/(i18n_[A-Za-z0-9_]+\.js)'\)/g)].map((m) => m[1]))];
    await Promise.all(tabs.map((t) => import('./' + t).catch(() => null)));
    await new Promise((r) => setTimeout(r, 0));   // 戦のコード側の .then(addEn) が先に走る（同じ module を先に待ち始めた）ので、一息おいて訳し直しを済ませる
    (window.__f75enMs ||= []).push([id, tabs.length, Math.round(performance.now() - t0)]);
  } catch (e) { /* 読めなければ今まで通り（待たない） */ }
}
