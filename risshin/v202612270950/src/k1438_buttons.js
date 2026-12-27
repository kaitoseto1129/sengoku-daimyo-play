// K1438（kaito 12/24「残りも全部終わらせて」・K1238 の推し docs/simple_bench_1220.md 10章）：戦の中の釦を三つに。
//   残すのは左下の棒・右下の［突く］・左上の小さな［止める］と［音］。途中保存は消す（段が進むたびと二十秒ごとの自動の保存 checkpointTick がある）。
//   設定・ホームは止めた札の中（札にやり直すは足さない。K648）。視点は三人称に固定。槍と刀の持ち替えは［突く］を上になぞる手だけ（11/3「勝手に持ち替えない」を守り、自動にしない）。合図は任務で要る間だけ。
//   ?try=1 の端末だけ・?k1438=0 で前。町・道場・オンラインの戦は前のまま。
export const k1438Flag = () => !(globalThis.__k71off ? globalThis.__k71off('k1438') : true);
export function k1438On(b) {
  const d = b?.def;
  return !!d && !d.town && !d.dojo && !d.pvpNet && !d.onlineQuit && k1438Flag();
}
// K1443（kaito の写真 k1551 の左上に四つ）：手ほどき・稽古場（道場の戦。町と陣中は除く）も左上は［止める］と［音］だけ。
//   視点の教えと左下の得物の並びは残す（稽古で使う）。?try=1 の端末だけ・?k1443=0 で前。
export function k1443On(b) {
  const d = b?.def;
  return !!d && !!d.dojo && !d.town && !(globalThis.__k71off ? globalThis.__k71off('k1443') : true);
}
// 指の端末の手ほどきには視点の段が無い（V の段は PC だけ）ので、そこは視点の釦も隠して三人称に固定する。
export const k1443View = (b) => !!globalThis.document?.documentElement.classList.contains('touch') && k1443On(b);
// ［突く］を上へ 40px なぞると次の得物へ（一回の指で一度だけ）
export function k1438Swipe(el, input, game) {
  let id = null, y0 = 0;
  el.addEventListener('pointerdown', (e) => { id = e.pointerId; y0 = e.clientY; });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id || y0 - e.clientY < 40 || !k1438On(game.battle)) return;
    id = null;
    input.edge.add('WeaponNext');
  });
  const end = (e) => { if (e.pointerId === id) id = null; };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}
