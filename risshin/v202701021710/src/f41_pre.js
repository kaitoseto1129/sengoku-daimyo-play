// 12/25 F41（K727 重さ・?f41pre=1・既定は切）：開戦すぐ（0〜2.5 秒）に途中から出る兵の姿の初めての作り（形・旗・束の姿）を、支度の札の裏（battle.js warmStep）で
//   同じ指定の見本を一人ずつ作って捨てて先に済ませる（d07 の ?f41d07=2 と同じ型を表で全戦へ）。表は _f19_hikkakari.mjs の ADDLOG ADDO で開戦の作りを書き出した物。
//   見本を作る間は戦の流れに効く物を全部戻す：乱数（Math.random）・兵の番号（idMark）・札の乱数（units.js f21S）・Army が addUnit で進める数えと列
//   （_kishaN＝騎射の六騎に一騎・_born＝生まれた兵の列・_f21q＝形の後回しの列・_reslain＝同じ名の数え・_bmT/_bmMs＝一コマの作りの時間）。
//   隊は Army.addGroup を通さず（隊の列・数えに入れない）、兵は場から外し・兵の列から抜き・gone にする（despawn は使わない＝退く者の隊へ移る道がある）
import { idMark, idRestore, Group } from './units_group.js';
import { vatPreLook } from './crowd_vat.js';
import { f21Mark, f21Restore } from './units.js';

export const F41PRE = typeof location !== 'undefined' && /[?&]f41pre=1(&|$)/.test(location.search);

const AK = (o) => ({ flag: 'akazonae', ...o });
export const F41_PRE = {
  k06_sekigahara: [
    { team: 0, faction: 'tokugawa', list: [{ type: 'ashigaru', armor: 2501169 }, { type: 'samurai', armor: 2501169 }, { type: 'samurai', armor: 4865584 }, { type: 'ashigaru', armor: 4865584 }, { type: 'ashigaru', armor: 4862498 }, { type: 'samurai', armor: 4862498 }] },
    { team: 1, faction: 'toyotomi', list: [{ type: 'samurai', armor: 1841690, horse: true }] },
  ],
  // d07：78 秒の段（base.crash）で出る赤備え（弓・騎馬・侍・足軽＝?f41d07=2 の見本と同じ）と、同じ一コマの徳川方の足軽（武田の旗）。20 秒の酒井の組頭は ?f11d07nl の作り置き
  d07_mikatagahara: [
    { team: 0, faction: 'akazonae', list: [AK({ type: 'bow' }), AK({ type: 'bow' }), ...Array.from({ length: 4 }, () => AK({ type: 'cavalry' })), ...Array.from({ length: 7 }, () => AK({ type: 'samurai' })), ...Array.from({ length: 10 }, () => AK({ type: 'ashigaru' }))] },
    { team: 1, faction: 'tokugawa', list: [{ type: 'ashigaru', flag: 'takeda' }] },
  ],
  // e09：開戦 0.1〜0.3 秒に「塀の裏の城方の鉄砲衆」（家なし・team 1）の鉄砲と弓を一人 6〜25ms で作っていた。d14・d15 は開戦 3 秒に 4ms 越えの作りが無い（表は要らない）
  e09_matsukawa: [
    { team: 1, faction: undefined, list: [{ type: 'gun' }, { type: 'gun' }, { type: 'bow' }] },
  ],
  d11_shitaragahara: [
    { team: 1, faction: 'oda', list: [{ type: 'gun' }, { type: 'samurai', armor: 1446671 }, { type: 'ashigaru', armor: 1446671 }, { type: 'samurai', armor: 4862498 }] },
    { team: 0, faction: 'takeda', list: [{ type: 'samurai', armor: 2759192, horse: true }, { type: 'samurai', armor: 2759192 }, { type: 'samurai', flag: 'sanada', ashiTaisho: 1 }, { type: 'ashigaru', flag: 'sanada', tatake: true }] },
    { team: 0, faction: 'akazonae', list: [AK({ type: 'samurai', ashiTaisho: 1 }), AK({ type: 'ashigaru', tatake: true }), AK({ type: 'gun' })] },
  ],
};

// 1/01 一コマの山（?k0101y=0 で前・既定で入）：途中の段で出る陣の兵の色（旗・縅）の初めての作りを、同じ仕組みで読み込みの裏に済ませる
export const K0101_PRE = {
  // 小田原「陣を回る」の段（t12_odawara/junkai.js）：前田・上杉・長宗我部の陣の侍と足軽
  t12_odawara: [
    { team: 0, faction: 'oda', list: ['maeda', 'uesugi', 'chosokabe'].flatMap((flag) => [{ type: 'samurai', flag }, { type: 'ashigaru', flag }]) },
  ],
};

export function f41PreRun(rt, rows) {
  const A = rt?.army; if (!A || !rows) return 0;
  const R = Math.random, id0 = idMark(), f0 = f21Mark(); let x = 0x5f41e1;
  const keep = { kN: A._kishaN, born: A._born ? A._born.length : -1, q: A._f21q ? A._f21q.length : -1, rs: A._reslain, bmT: A._bmT, bmMs: A._bmMs };
  Math.random = () => ((x = (Math.imul(x, 1103515245) + 12345) >>> 0) / 4294967296);
  const made = [];
  try {
    for (const r of rows) {
      const g = new Group({ team: r.team, faction: r.faction, name: '', order: 'hold', anchor: { x: 0, z: 0 }, facing: 0, morale: 100 });
      for (const o of r.list) { try { const u = A.addUnit(g, { ...o, x: 0, z: 0 }); made.push(u); vatPreLook(u); } catch (e) { /* 戦の中で作る */ } }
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
