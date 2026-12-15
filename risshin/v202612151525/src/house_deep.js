// ======================================================================
// 四家の編（毛利・島津・長宗我部・伊達 各十五戦）を織田・徳川編の濃さに（kaito 12/14「織田・豊臣・徳川以外も、濃い戦になってる？ if 含めて」）
//   測ると：四家の戦の布陣の表は一戦 6〜10 行・兵の数の合計 2400〜3200（名のある将はほぼ無し）。織田・徳川の濃い戦は 13〜35 行・7600〜12600（姉川・関ヶ原・桶狭間）。
//   ここは各戦の布陣図（docs/fujin/<戦>.md・prototype/tools/fujin_sat_<家>.py）と史料の両軍の名のある備を、表の行として足す（fujin_layout.js の末で deepHouses が FUJIN へ）。
//     ・前の線の両軍の備は向き合って置き、近づけば打ち合う（blkF＝noEngage を外す）。何か所もぶつかる（K781「見渡した左右にも布陣図どおりの軍勢」）
//     ・奥の後備え・総大将の旗本は far/tLazy（携帯は 140m に寄った時に本物で立つ。それまでは同じ場所に軽い描き＝K794 fujin_light.js）
//     ・塊（blocks）の頭に名のある将（lead）。行けば、その将が馬に乗って備の頭にいる
//   座標は戦場の座標（広げた後・段の at と同じ物差し）。本人の道・段の湧き所から 45 以上離す（K798 本人の道の 55m 内に備は置かない）。
//   戦の中の分（本陣の陣幕・水軍の舟・名のある備の脇の掛け合い）は house_deep_rt.js（戦のファイルの deep(id, S)）。
//   ?deep=0 で足さない（見比べ用）
// ======================================================================
import { wideOf } from './field_wide.js';
const S = Math.PI;
// 向き：0＝+z（南）を向く。字で書けるように
const FA = { N: S, S: 0, E: S / 2, W: -S / 2, NE: S * 0.75, NW: -S * 0.75, SE: S / 4, SW: -S / 4 };
const OFF = () => typeof location !== 'undefined' && /[?&]deep=0(&|$)/.test(location.search);

// 一行：[key, 名, 側(0 味方・1 敵), x, z, 塊の数, 向き, 旗, 列の名, 頭の将（名か名の並び）, { far, wait, count, cav, moves }]
//   far：奥で待つ（far/tLazy・寄れば立つ）／wait：持ち場で待つ（noEngage）／既定は前の線＝寄る敵と打ち合う
export function deepHouses(FUJIN, blk, blkF) {
  if (OFF()) return;
  for (const [id, D] of Object.entries(DEEP)) {
    if (!D.rows?.length) continue;
    const T = FUJIN[id] || (FUJIN[id] = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [] });
    const k = T.__wide ? 1 : 1 / wideOf(id);   // 足す行は戦場の座標（広げた後）で書く。まだ倍をかけていない表は、末の wideFujin() がかける分を先に割っておく
    const have = new Set(T.rows.map((r) => r.key));
    for (const a of D.rows) {
      const [key, name, side, x, z, nb, face, flag, row, lead, o = {}] = a;
      if (have.has(key)) continue;
      const f = typeof face === 'string' ? FA[face] : face;
      const ex = { ...(o.far ? { far: true, tLazy: true } : {}), ...(o.count ? { count: o.count } : {}), ...(o.cav ? { cav: o.cav, cavKeep: true } : {}), ...(o.moves ? { moves: o.moves } : {}), ...(o.tN ? { tN: o.tN } : {}) };
      const r = (o.far || o.wait ? blk : blkF)(key, name, side, x * k, z * k, nb, f, flag, row, ex);
      const L = lead ? (Array.isArray(lead) ? lead : [lead]) : [];
      L.forEach((nm, i) => { if (r.blocks[i]) { r.blocks[i].lead = nm; r.blocks[i].leadOnce = true; } });
      T.rows.push(r);
      have.add(key);
    }
  }
}

// ---------------------------------------------------------------------
// 戦ごとの表。honjin：[{ x, z, mon, uma?, w?, d?, n? }]・fleet：[{ x, z, n, dir（ラジアン・列の向き）, gap, mon, len, rot }]・
//   talk：[{ near（行の key か [x, z]）, r?, step?（この段の番号から）, lines: [[話す人, 台詞, 秒], …] }]
// ---------------------------------------------------------------------
import { MORI } from './house_deep_mori.js';
import { SHIMAZU } from './house_deep_shimazu.js';
import { CHOSOKABE } from './house_deep_chosokabe.js';
import { DATE } from './house_deep_date.js';
export const DEEP = { ...MORI, ...SHIMAZU, ...CHOSOKABE, ...DATE };
