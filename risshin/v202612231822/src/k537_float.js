// K537（kaito 11/20 姉川「川で人が死んだら、川を血で染める。自分の周りの死体は残し、川に浮かせる（遠くの死体は残さなくてよい）」）【全戦】
//   膝より深い水（0.35m より深い）で倒れた者は、川床に寝かせると水の下に消える（姉川は K522 で川床の下へ沈めていた）。
//   本人のまわり（45m の内）で倒れた者だけ、胴が水面にわずかに出る高さ（水面の 14cm 下・背と頭が水から出る）を床にして寝かせる＝浮いた亡骸。
//   板床の亡骸と同じ道（death.floor・corpseFloorY）を使うので、毎コマの仕事も形も増えない。同時に浮かせるのは 10 体まで（それより多い・遠い者は今まで通り）。
//   川の血は今の共通の作り（army_fx.js stain の水の濁り・bloodInRiver）のまま。?k537=0 で前
const ON = !(typeof location !== 'undefined' && /[?&]k537=0\b/.test(location.search));
const NEAR = 45, MAXN = 10, DEEP = 0.35;

export function k537Float(army, t) {
  if (!ON || !t || !t.death || t.death.floor || t.mounted || t.isStruct || t.isPlayer || t.type === 'dummy' || !t.pos) return false;
  const W = army.world;
  if (!W?.waterDepthAt) return false;
  const P = army.playerUnit?.pos;
  if (!P || (t.pos.x - P.x) ** 2 + (t.pos.z - P.z) ** 2 > NEAR * NEAR) return false;
  const bed = W.heightAt(t.pos.x, t.pos.z), depth = W.waterDepthAt(t.pos.x, t.pos.z, bed);
  if (!(depth > DEEP)) return false;
  const L = army._k537 || (army._k537 = []);
  for (let i = L.length - 1; i >= 0; i--) if (L[i].gone || !L[i].mesh?.parent) L.splice(i, 1);
  if (L.length >= MAXN) return false;
  const y = bed + depth - 0.14;
  t.pos.y = y; t.corpseFloorY = y; t.death.floor = true; t.death.roll = null; t.k537 = true;
  L.push(t);
  return true;
}
