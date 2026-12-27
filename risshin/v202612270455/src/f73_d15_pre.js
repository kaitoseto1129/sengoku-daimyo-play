import { idMark, idRestore, Group } from './units_group.js';
import { f21Mark, f21Restore } from './units.js';
// 12/25 クラウド F73（?f73d15=1 の中・既定は切）：d15 天目山の途中から出る兵の姿の初めての作り（形・旗）を、支度の札の裏（battle.js warmStep）で
//   下の f73PreRun（F41 の f41PreRun と同じく見本を一人ずつ作って捨てる・乱数と番号と数えを戻す。束の姿は作らない）で先に済ませる。表は _f19_hikkakari.mjs の ADDLOG ADDO ADDMS=3 で
//   d15 を 30 秒まで流して書き出した物（4.1 秒の武田の侍 120ms・20.1 秒の滝川益重の先手の足軽 73ms・21.1 秒の追手の先駆けの騎馬 119ms ほか）
export const F73_D15_PRE = {
  d15_tenmokuzan: [
    { team: 0, faction: 'takeda', list: [{ type: 'samurai', armor: 1841690, lace: 14209212, flag: 'takeda', mon: 'takeda' }] },
    { team: 1, faction: 'oda', list: [{ type: 'samurai', flag: 'oda', armor: 2762274 }, { type: 'ashigaru', flag: 'oda', armor: 2762274, flagScale: 2.1 }, { type: 'ashigaru', flag: 'oda', armor: 2762274 }, { type: 'cavalry', flag: 'oda', armor: 2762274 }] },
    { team: 0, faction: 'takeda', list: [{ type: 'samurai', flag: 'takeda', armor: 3025446 }] },
    { team: 0, faction: 'takeda', list: [{ type: 'samurai', flag: 'none', armor: 5253924 }, { type: 'ashigaru', flag: 'none', armor: 5253924 }, { type: 'gun', flag: 'none', armor: 5253924 }] },
  ],
  // 12/26 F73：d15 の外の重い戦（d11・d14・e09・k06・稲葉山）を全部の旗・?f41pre 入りで 90 秒まで流し、まだ 3ms を越えた初めての作り（_f19_hikkakari ADDLOG ADDO ADDMS=3・名の無い兵）を
  //   表にして先作りを試した。効いたのは e09 だけ（3ms 越えの作りの計 193→97ms）。d11・d14・k06・稲葉山は兵ごとに顔と衣の違う形を作るので見本一人では温まらず、入れていない
  e09_matsukawa: [{"team": 0, "faction": "date", "list": [{"type": "samurai", "armor": 1448219, "lace": 2305088, "flag": "date_hinomaru", "mon": "date"}]}, {"team": 1, "faction": "ashina", "list": [{"type": "cavalry", "armor": 2372154, "flag": "ashina"}, {"type": "ashigaru", "armor": 2372154, "flag": "ashina"}, {"type": "bow", "armor": 2372154, "flag": "ashina"}, {"type": "samurai", "armor": 2372154, "flag": "ashina"}, {"type": "ashigaru", "armor": 2372154, "flag": "ashina", "flagScale": 1.9}, {"type": "ashigaru", "armor": 2372154, "flag": "ashina", "flagScale": 2.1}, {"type": "gun", "armor": 2372154, "flag": "ashina"}]}],
};
// 戦の鍵（def.key）か戦の id（world の battleId）で引く
export function f73PreRows(rt) { const d = rt?.def || {}; return F73_D15_PRE[d.key] || F73_D15_PRE[d.id] || F73_D15_PRE[rt?.world?.def?.battleId] || null; }
// f41PreRun と同じ（乱数・番号・札の乱数・Army の数えと列を戻す）。ただし束の姿の先作り（vatPreLook）はしない：
//   束の姿が先に出来ると、戦の中で湧いた兵が先に束へ載り、骨の人の動きの割り振りが替わって立ち姿の時計（u.idl.t）がずれ、
//   それを兵の向き・間が読んで答えが変わった（d15 534 歩＝26.75 秒・兵 11 の向き）。形と旗の先作りだけにする
export function f73PreRun(rt, rows) {
  const A = rt?.army; if (!A || !rows) return 0;
  const R = Math.random, id0 = idMark(), f0 = f21Mark(); let x = 0x5f41e1;
  const keep = { kN: A._kishaN, born: A._born ? A._born.length : -1, q: A._f21q ? A._f21q.length : -1, rs: A._reslain, bmT: A._bmT, bmMs: A._bmMs };
  Math.random = () => ((x = (Math.imul(x, 1103515245) + 12345) >>> 0) / 4294967296);
  const made = [];
  try {
    for (const r of rows) {
      const g = new Group({ team: r.team, faction: r.faction, name: '', order: 'hold', anchor: { x: 0, z: 0 }, facing: 0, morale: 100 });
      for (const o of r.list) { try { made.push(A.addUnit(g, { ...o, x: 0, z: 0 })); } catch (e) { /* 戦の中で作る */ } }
    }
  } finally {
    for (const u of made) { try { A.scene.remove(u.mesh); const j = A.units.indexOf(u); if (j >= 0) A.units.splice(j, 1); Object.assign(u, { gone: true, alive: false }); } catch (e) { /* */ } }
    idRestore(id0); f21Restore(f0); Math.random = R;
    A._kishaN = keep.kN; A._reslain = keep.rs; A._bmT = keep.bmT; A._bmMs = keep.bmMs;
    if (keep.born < 0) delete A._born; else if (A._born) A._born.length = keep.born;
    if (keep.q < 0) delete A._f21q; else if (A._f21q) A._f21q.length = keep.q;
  }
  return made.length;
}
