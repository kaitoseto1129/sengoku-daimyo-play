// 名所の札（kaito 12/15「名所が分かるように」・豊臣編と徳川編）：軍配の地図（gunbai.js の def.mapNotes）に、その戦の名所の名を出す。
//   位置は各戦のファイルが既に持つ置き場の定め（城・山・川・砦・寺）をそのまま使う。新しい形は足さない（重くしない）。
export function meisho(list) {
  const out = [];
  for (const [text, p] of list) if (text && p && Number.isFinite(p.x) && Number.isFinite(p.z)) out.push({ text, pos: { x: p.x, z: p.z } });
  return () => out;
}
// 戦のファイルの末に一行：def に名所を付ける（戦が自分で mapNotes を持つ時は触らない）
export function addMeisho(def, list) { if (def && !def.mapNotes) def.mapNotes = meisho(list); }
