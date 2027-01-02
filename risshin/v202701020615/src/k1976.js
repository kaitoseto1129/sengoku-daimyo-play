// K1976（kaito 12/30「陣形・部隊編成・野戦を徹底的に調べて入れて」）の旗。既定は切。?k1976=1 で入る。
//   調べの紙：docs/specs/jinkei_hensei_yasen_shiryou_1230.md の「五　ずれる所」の 1・4・6・7。
//   ① 寄せ：全部の戦で「かかれ」まで歩みで寄せる（kakare.js。史実は隊列を崩さず歩いて寄せ、間近で懸かる）。歩みは人の歩き 1.4m/秒。
//   ② 崩れ：隊列の整い（army_morale.js の integrity：横・後ろの敵・隣の崩れ・頭の死）が 35 を切った組は、士気に関わらず、
//      頭が討たれていれば兵が六割、頭が生きていても四割を切れば崩れる（史実は損より横・後ろ・大将・隣の崩れで崩れる）。
//      整いが保たれている組は今のまま（士気22未満・二割・頭の死＝K645①）。旗の無い今は、崩れた組の九割が兵 0 で崩れていた（12/30 姉川の数え）。
// 重さ：読むのは旗の一度だけ。毎コマの仕事・new・描く物は足さない（kakare の半秒ごとの判断と、崩れの判断の比べを一つ足すだけ）。
export const K1976 = typeof location !== 'undefined' && /[?&]k1976=1(&|$)/.test(location.search);
// 測り分け用（12/30）：?k76ring=0 で旗本の円だけ、?k76oshi=0 で二番の押し出しだけを切る（どれが斬り合いを減らすかを分ける）
const _q = typeof location !== 'undefined' ? location.search : '';
const RING = !/[?&]k76ring=0(&|$)/.test(_q), OSHI = !/[?&]k76oshi=0(&|$)/.test(_q);

// ③ 二番備の押し出し（紙の五の6・3-3：長篠の武田は一番〜五番の備が入れ替わり懸かった『信長公記』）。
//   組が崩れた時に一度だけ呼ぶ（毎コマでない）。同じ側で、崩れた組の後ろ（逃げる向き）10〜90m・横 45m の内に控える（hold の）組のうち
//   一番近い一つを、崩れた所へ進ませ、着いたら持ち場をそこへ移して懸からせる。総大将の組・旗本と馬廻（guard・名）・動かない組（stay）・自分の組・供・町人は動かさない。
//   12/30 の数え：姉川・設楽原の hold の組の大半は fixed・stay（布陣図の持ち場で待つ備）で、fixed を除く版・stay を除く版は一度も効かなかった。
//   布陣図の備（g._fjR）は stay でも選び、fujin_place.js が起こした塊を前へ出す時と同じ印（_fjGo）で押し出す（持ち場へ引き戻されない）。
export function nibanOshidashi(army, g, c, f) {
  if (!K1976 || !OSHI || g.isPlayerSquad || g.civ) return null;
  // 後ろ＝逃げる向き（army_groups.js が崩れの時に決める g.fleeDir：敵の重心から離れ、総大将の方）。組の向き（facing）は斬り合う相手へ回るので使わない
  const bx = g.fleeDir ? g.fleeDir.x : -f.x, bz = g.fleeDir ? g.fleeDir.z : -f.z;
  let best = null, bd = Infinity;
  for (let i = 0, GS = army.groups; i < GS.length; i++) {
    const o = GS[i];
    if (o === g || o.team !== g.team || o.routed || o.civ || o.isPlayerSquad || o.isTomo || o.stay && !o._fjR || o._fjHid || o.guard || o.noRun || o.order !== 'hold' || (o.count || 0) < 4 || /旗本|馬廻/.test(o.name || '')) continue;
    if (o.units.some((u) => u.alive && u.isTaisho)) continue;
    const oc = o.center(o._k76C || (o._k76C = {}));
    const dx = oc.x - c.x, dz = oc.z - c.z, along = dx * bx + dz * bz, side = Math.abs(dx * bz - dz * bx);
    if (along < 10 || along > 90 || side > 45) continue;
    const d = Math.hypot(dx, dz);
    if (d < bd) { bd = d; best = o; }
  }
  if (!best) return null;
  if (best._fjR) { best._fjGo = true; best._k466A = false; best.stay = false; best.fixed = false; best.keepMoveOrder = false; }   // 布陣図の備（fujin_place.js）は、起こした塊を前へ出す時と同じ印（_fjGo＝以後持ち場へ戻さない）
  best.order = 'move'; best.dest = { x: c.x, z: c.z }; best.path = null; best.march = false; best.focus = null;
  const ax = c.x, az = c.z;
  best.onArrive = (q) => { if (q.anchor) { q.anchor.x = ax; q.anchor.z = az; } q.order = 'attack'; };   // 持ち場（fixed の組の据え所）も押し出した所へ移す
  best._k76Oshi = army.time;
  return best;
}

// ④ 旗本の円陣（紙の五の7・桶狭間『信長公記』首巻「三百騎計り真丸になつて」義元を囲んで退いた）。
//   総大将（isTaisho）の居る組が、隊列の整い（integrity）50 を切ったら、将を要にした円陣（units_group.js の formation 'ring'＝供回りと同じ並び）に組み替える。
//   整いが 75 に戻ったら元の並びへ。騎馬の組・自分の組・崩れた組・動いている組（move・path・retreat）は替えない。判断は組ごとに半秒に一度。
export function hatamotoEnmaru(army, g) {
  if (!K1976 || !RING || g.isPlayerSquad || g.routed || g.cav || g.civ) return;
  if (g._k76RingAt > army.time) return;
  g._k76RingAt = army.time + 0.5;
  // 総大将は組の頭（g.leader）でない事が多い（12/30 桶狭間の数え：頭が総大将の組は 0）。組の中を一度探して持つ
  // 12/30 二度目：桶狭間の義元のように大将の定め（isTaisho）の無い戦がある。battle.js が全戦で付ける本陣の印（g._kind === 'honjin'＝名のある武将の組）で、
  //   控えて動かない（order 'hold'）組も見る。探すのは5秒に一度（見つからない組を毎回探さない）
  if (g._k76T === undefined || g._k76T && !g._k76T.alive || g._k76T === null && army.time > (g._k76Tat || 0)) {
    g._k76T = null; g._k76Tat = army.time + 5;
    for (let i = 0, U = g.units; i < U.length; i++) if (U[i].alive && U[i].isTaisho) { g._k76T = U[i]; break; }
    if (!g._k76T && g._kind === 'honjin' && g.order === 'hold') for (let i = 0, U = g.units; i < U.length; i++) if (U[i].alive && U[i].name && !U[i].isSub && U[i].type === 'busho') { g._k76T = U[i]; break; }
  }
  if (!g._k76T) return;
  const integ = g.integrity ?? 100;
  if (g.formation !== 'ring' && integ < 50 && g.order !== 'move' && g.order !== 'path' && g.order !== 'retreat' && (g.count || 0) >= 4) {
    g._k76Form = g.formation; g.formation = 'ring'; g._fitAt = 0;
  } else if (g._k76Form !== undefined && g.formation === 'ring' && integ > 75) {
    g.formation = g._k76Form; g._k76Form = undefined; g._fitAt = 0;
  }
}
