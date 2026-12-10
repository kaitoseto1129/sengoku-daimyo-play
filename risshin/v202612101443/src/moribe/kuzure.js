// ======================================================================
// 森部 未の刻：崩れ（docs/direction/moribe.md 2章・6章「未の刻 崩れ」・renraku 12/09 kaito「森部も詳細に」）
//   甫庵・濃州志略：崩れた斎藤勢は「青柳まで追ひ詰め」【軍】＝北の墨俣だけでなく、西の大垣の方（青柳）へも逃げた。
//   両将が討たれて殿が残る時（b_moribe.js の F.pursuit）に、殿でない備のうち西寄りの物を西（−x・少し北）へ崩す。
//   源八「追え。深追いはするな」。西の在所（在所の屋敷・小屋敷）に火が付き、黒い煙が雨の中を風下へ横に流れる【推：放火は史】。
//   煙は全戦共通の風（WIND_STATE）に流れるので、ここでは火を付けるだけ。?k_kuzure=0 で前の作り。
// ======================================================================
const OFF = /[?&]k_kuzure=0/.test(globalThis.location?.search || '');
// 在所の二軒（b_moribe.js の建物の表と同じ置き場・大きさ）
const ZAISHO = [
  { x: -126, z: 10, w: 6, d: 6.26, rot: .3, h: 2.7, at: 7 },
  { x: -142, z: 34, w: 5, d: 6.26, rot: -.2, h: 2.7, at: 15 },
];
const WEST = { x: -0.93, z: -0.37 };   // 青柳は森部の西 7.7km（北は −z）

const live = (u) => u && u.alive && !u.gone && !u.woundOut;
function center(g) {
  let x = 0, z = 0, n = 0;
  for (const u of g.units) if (live(u)) { x += u.pos.x; z += u.pos.z; n++; }
  return n ? { x: x / n, z: z / n, n } : null;
}

export function start(rt, say) {
  const F = rt.flags;
  if (OFF || F.kuzure) return;
  const v = (F.kuzure = { t: rt.t, west: [], fires: [] });
  // 殿でない、まだ兵の残る備。西寄りの半分ほどを青柳の方へ（一つも無ければ一番西の一つ）。
  const cand = [];
  for (const g of F.opposition || []) {
    if (!g || F.shingari?.includes(g)) continue;
    const c = center(g);
    if (c) cand.push({ g, c });
  }
  cand.sort((a, b) => a.c.x - b.c.x);
  const n = Math.max(cand.length ? 1 : 0, Math.floor(cand.length / 2));
  for (let i = 0; i < n; i++) {
    const { g } = cand[i];
    g.fleeDir = { x: WEST.x, z: WEST.z }; g.fleeSet = true;
    v.west.push(g);
  }
  rt.after(9, () => {
    if (rt.over || F.ending) return;
    say?.(v.west.length ? '追え。深追いはするな。青柳へ散る者は捨て置け、殿を崩せ' : '追え。深追いはするな、殿を崩せ', 4);
  });
  for (const h of ZAISHO) rt.after(h.at, () => {
    if (rt.over || !rt.world?.addBlaze) return;
    v.fires.push(rt.world.addBlaze(h.x, h.z, { w: h.w, d: h.d, h: h.h, rot: h.rot, n: 2 }));
    if (v.fires.length === 1) {
      const p = rt.player?.u?.pos;
      if (p && Math.hypot(p.x - h.x, p.z - h.z) < 170) rt.after(1.5, () => { if (!rt.over && !F.ending) rt.say('足軽', '西の在所に火が！　煙が横に流れておる', 3); });
    }
  });
}

export function tick(rt) {
  const F = rt.flags;
  if (OFF || F.kuzure || !F.pursuit) return;
  start(rt, F.m15?.C?.orderSpeech && ((t, d) => F.m15.C.orderSpeech(rt, t, d)));
}
