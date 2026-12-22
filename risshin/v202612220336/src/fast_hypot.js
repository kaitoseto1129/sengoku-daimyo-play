// 12/12 クラウドわ（K365 重さ・全戦共通）：Math.hypot を、二つ・三つの数の時は Math.sqrt(x*x+y*y(+z*z)) で答える。
//   元：コードに Math.hypot が一万か所余りある（兵・人・馬・印・地図・霞ほか）。Chrome（V8）は Math.hypot を中へ組み込めず、
//   呼ぶ度に外の作りへ出て答えの数の箱を作る（関ヶ原 iPhone 横の真似 40〜100 秒で hypot の作り捨て 29KB/歩・二つの数の速さの試しで sqrt の六倍遅い）。
//   置き換えは小さな JS の関数なので、呼ぶ所の中へ組み込まれ箱も作らない。答えはほぼ同じ（最後の一桁が違う事がある程度。大き過ぎる数・無限と NaN の混ざりは元へ回さない）。
//   引数が二つ・三つの時だけ置き換え、一つ・四つの時は元の Math.hypot。iPhone（JavaScriptCore）も同じ置き換え。?k1212hy=0 で前（元の Math.hypot のまま）。
//   一番先に読む（main.js の頭）。Math.hypot を先に変数へ取っておく所は無い（12/12 grep）。
const ON = !(typeof location !== 'undefined' && /[?&]k1212hy=0/.test(location.search));
if (ON && !Math.hypot.__fast) {
  const H = Math.hypot;
  // arguments は使わない（組み込まれない時に呼ぶ度に入れ物を作る＝試しで 92KB/歩 に増えた）。y が無い（一つの数・二つ目が undefined）時と、
  //   四つの時は元へ。五つ以上の呼びはコードに無い（12/12 grep：広げて渡すのは二つの配列だけ）
  const fast = function hypot(x, y, z, w) {
    return w !== undefined ? H(x, y, z, w) : y === undefined ? H(x) : z === undefined ? Math.sqrt(x * x + y * y) : Math.sqrt(x * x + y * y + z * z);
  };
  fast.__fast = true;
  Math.hypot = fast;
}
