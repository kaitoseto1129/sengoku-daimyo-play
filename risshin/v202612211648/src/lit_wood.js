import * as THREE from 'three';
// 12/05 クラウド F10（1.11 黒い三角・設楽原の逆茂木から）：杭・竿・竹・柵の横木などの細い木の材質。
//   MeshLambertMaterial は空の光（scene.environment の照り返し）を受けないので、陰に入ると真っ黒な三角・棒に見えた。
//   周りの柵・建物と同じく空の光を受ける Standard にする（色・形・数・描く回数は同じ）。?k111sakamogi=0 で前（Lambert）
export const LIT_WOOD_OFF = typeof location !== 'undefined' && /[?&]k111sakamogi=0/.test(location.search);
export function litWood(opts) {
  return LIT_WOOD_OFF ? new THREE.MeshLambertMaterial(opts) : new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, ...opts });
}
