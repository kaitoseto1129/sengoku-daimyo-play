// 兵種（TYPES）・名のある武将（GENERALS）・肌の色・家ごとの見た目（FACTION）
// （units.js から分けた。中身は元のまま。外の係は今までどおり units.js から import してよい）
import * as THREE from 'three';
import { BUSHO } from './generals_data.js';
import { KACCHU } from './kacchu_data.js';
import { rosterOf, rosterFaceShape, rosterAge, rosterCoat } from './bushou_roster.js';

// ---------------- 兵種 ----------------
// 重い具足ほど遅い：腹巻の足軽は走って約4.3m/秒、当世具足の侍は約4.2、重い大鎧の武将は約4.0（army_move.js の上限は run×1.05）
export const TYPES = {
  ashigaru: { hp: 30, dmg: 8, reach: 3.4, cd: 1.7, windup: 0.5, speed: 2.4, run: 4.3, weapon: 'spear', hat: 'jingasa' },
  bow: { hp: 24, dmg: 9, reach: 1.6, cd: 2.6, windup: 0.5, speed: 2.4, run: 4.3, weapon: 'bow', hat: 'jingasa', range: 90 },
  samurai: { hp: 75, dmg: 13, reach: 1.75, cd: 1.4, windup: 0.45, speed: 2.4, run: 4.2, weapon: 'sword', hat: 'kabuto' },
  // 鉄砲の range は「届く」上限（史実の目安100m）。よく当たるのは50m前後まで（army_ranged.js の fireGun で遠いほど当たりにくく・弱く）
  gun: { hp: 26, dmg: 42, reach: 1.6, cd: 25, windup: 1.3, speed: 2.3, run: 4.2, weapon: 'gun', hat: 'jingasa', range: 150 },   // 12/15 kaito「鉄砲の飛距離を増やして」：百→百五十（撃ち始めは百〜百五十m・当たるのは五十〜百m・二百m の外はほぼ当たらない。docs/teppo_real_1215.md）
  cavalry: { hp: 110, dmg: 16, reach: 2.7, cd: 1.6, windup: 0.3, speed: 3.6, run: 8.5, weapon: 'spear', hat: 'kabuto' },
  busho: { hp: 190, dmg: 18, reach: 1.85, cd: 1.3, windup: 0.45, speed: 2.3, run: 4.0, weapon: 'sword', hat: 'kabuto_m' },
  dummy: { hp: 99999, dmg: 0, reach: 0.1, cd: 99, windup: 1, speed: 0, run: 0, weapon: 'none', hat: 'none' },
  porter: { hp: 26, dmg: 2, reach: 1.4, cd: 2.2, windup: 0.5, speed: 2.0, run: 3.4, weapon: 'none', hat: 'hachimaki' },
  player: { hp: 100, dmg: 14, reach: 2.8, cd: 0.5, windup: 0.12, speed: 3.8, run: 6.6, weapon: 'spear', hat: 'jingasa' },
};

// 12/31 K1858（docs/specs/kacchu_buki_shiryou_1230.md 四の 1・既定は切）：?sjyari=1 で、名の無い侍の既定の得物を持槍に（史実：侍の主な得物は持槍、刀は控え）。
//   届く長さは本能寺の槍の兵（b_honnoji.js 2219 行）と同じ 2.8m。形は今ある槍（units_model.js SPEARS）のまま＝形も色も触らない。戦の定義で weapon を書いた侍はそのまま
if (typeof location !== 'undefined' && /[?&]sjyari=1(&|$)/.test(location.search)) { TYPES.samurai.weapon = 'spear'; TYPES.samurai.reach = Math.min(2.8, Math.max(1.8, +(/[?&]sjyarir=([\d.]+)/.exec(location.search)?.[1] || 2.8))); }   // 1/02：?sjyarir=2.3 で届く長さの間の値を試す（?sjyari=1 と一緒の時だけ）

// 実在の武将の見た目（docs/nagashino-scenarios.md）。名前の最後の語で引く（「足軽大将 大沢勘兵衛」→「大沢勘兵衛」）
export const GENERALS = {
  // horo：母衣の色（0 は着けない。母衣は母衣衆と、史実で着けた武将だけ。前田利家は赤母衣衆の筆頭）
  // face：顔の形（w 幅・jaw えら・chin 顎先・cheek 頬骨・gaunt 頬のこけ・brow 眉の張り・nose 鼻・nw 鼻の幅・eye 目の細さ・t 年と髭の模様・hair 髪の色・age 年・esp 目の間隔・beard 髭：mus 口髭の量・musW 幅・musH 厚み・droop 端の垂れ・goat 顎髭・goatW 顎髭の幅・side 頬の髭・stub 無精髭）
  // 天正三年（1575）の年：家康 32・勝頼 29・山県 46・馬場 60・内藤 53・真田信綱 38・大久保 43・酒井 48・奥平 20
  '山県昌景': { armor: 0x8e1f16, lace: 0xb8342a, hat: 'kabuto_r', haori: 0x7a1a12, horo: 0, menpo: 0x6e5e50, menpoStyle: 'hanbo', mon: 'takeda', haoriMonCol: 0xe6dfcf, skin: 0x9c7453,
    face: { w: 1.06, jaw: 1.35, chin: 0.8, cheek: 1.3, gaunt: 0.5, brow: 1.4, nose: 0.8, nw: 1.3, eye: 1.25, t: 5, hair: 0x1e1812, browT: 1.4, age: 46, esp: 0.94, beard: { mus: 1, musW: 1.05, musH: 1.2, droop: 0.5, goat: 0.85, goatW: 1.1, side: 0.6, stub: 1.3 } } },
  '馬場信春': { armor: 0x1c1a1a, lace: 0x2a3a5a, hat: 'kabuto_w', haori: 0x2e3a52, horo: 0, mon: 'takeda', skin: 0xa87f5c,
    face: { w: 0.96, jaw: 0.9, chin: 1.0, cheek: 1.4, gaunt: 1.2, brow: 1.3, nose: 1.1, nw: 1.0, eye: 1.3, t: 7, hair: 0x9a948a, browT: 1.2, age: 60, esp: 1.04, beard: { mus: 0.75, musW: 0.95, droop: 0.7, goat: 0.8, goatW: 0.8, side: 0.35, stub: 0.9 } } },
  '内藤昌豊': { armor: 0x1c1a1a, lace: 0x2e4468, hat: 'kabuto_m', haori: 0, horo: 0, mon: 'none', skin: 0xa87f5c,
    face: { w: 1.02, jaw: 1.1, chin: 0.9, cheek: 1.2, gaunt: 0.8, brow: 1.2, nose: 1.0, nw: 1.1, eye: 1.2, t: 6, hair: 0x4a4640, age: 53, esp: 1.0, beard: { mus: 0.7, musW: 0.9, droop: 0.5, goat: 0.6, goatW: 0.9, side: 0.15, stub: 0.9 } } },
  '真田信綱': { armor: 0x1c1a1a, lace: 0x9a2e20, hat: 'kabuto_f', haori: 0x3a2622, horo: 0, mon: 'takeda', skin: 0xb08664,
    face: { w: 0.97, jaw: 1.0, chin: 1.1, cheek: 1.15, gaunt: 0.7, brow: 1.15, nose: 1.1, nw: 0.95, eye: 1.05, t: 4, hair: 0x15110d, age: 38, esp: 1.02, beard: { mus: 0.55, musW: 0.8, musH: 0.8, droop: 0.3, goat: 0.35, goatW: 0.7, side: 0, stub: 0.8 } } },
  // lord: true は「大名・名将」（戦場の後ろで指図し、自分から斬り合いに出ない。army_think.js の isLord で使う）
  '武田勝頼': { armor: 0x1c1a1a, lace: 0x9a2e20, hat: 'kabuto_m', haori: 0x1f2a44, horo: 0, mon: 'takeda', haoriMonCol: 0xc9a24a, skin: 0xc09a74, lord: true,
    face: { w: 0.95, jaw: 0.85, chin: 1.1, cheek: 1.0, gaunt: 0.6, brow: 1.0, nose: 1.15, nw: 0.95, eye: 1.0, t: 3, hair: 0x15110d, age: 29, esp: 1.05, beard: { mus: 0.18, musW: 0.6, musH: 0.6, droop: 0.2, goat: 0, side: 0, stub: 0.5 } } },
  '徳川家康': { armor: 0x151312, lace: 0x2a2a2a, hat: 'kabuto_shida', haori: 0x5a4632, horo: 0, mon: 'tokugawa', haoriMonCol: 0xe6dfcf, skin: 0xb88e6a, lord: true,
    face: { w: 1.1, jaw: 1.25, chin: 0.85, cheek: 0.9, gaunt: -0.3, brow: 1.1, nose: 0.9, nw: 1.2, eye: 1.2, t: 3, hair: 0x15110d, age: 32, esp: 0.97, beard: { mus: 0.35, musW: 0.7, musH: 0.7, droop: 0.35, goat: 0.3, goatW: 0.6, side: 0, stub: 0.6 } } },
  '大久保忠世': { armor: 0x24221f, lace: 0x2e3a52, hat: 'kabuto_m', haori: 0x2e3a52, mon: 'okubo', skin: 0xa87f5c,
    face: { w: 1.0, jaw: 1.15, chin: 0.9, cheek: 1.2, gaunt: 0.6, brow: 1.2, nose: 0.95, nw: 1.1, eye: 1.1, t: 4, hair: 0x1e1812, age: 43, esp: 1.0, beard: { mus: 0.65, musW: 0.9, droop: 0.45, goat: 0.5, goatW: 0.85, side: 0.25, stub: 1 } } },
  '酒井忠次': { armor: 0x24221f, lace: 0x5a4630, hat: 'kabuto_w', haori: 0x3a2e24, mon: 'katabami', skin: 0xa87f5c,
    face: { w: 1.03, jaw: 1.05, chin: 1.0, cheek: 1.3, gaunt: 0.8, brow: 1.3, nose: 1.05, nw: 1.05, eye: 1.2, t: 6, hair: 0x3a3632, age: 48, esp: 1.03, beard: { mus: 0.6, musW: 0.85, droop: 0.55, goat: 0.7, goatW: 0.75, side: 0.1, stub: 0.8 } } },
  '奥平信昌': { armor: 0x24221f, lace: 0x4a3a2a, hat: 'kabuto_m', haori: 0x2a2622, mon: 'okudaira', skin: 0xc09a74,
    face: { w: 0.95, jaw: 0.8, chin: 1.0, cheek: 1.0, gaunt: 0.5, brow: 0.95, nose: 1.0, nw: 1.0, eye: 1.0, t: 0, hair: 0x15110d, age: 20, esp: 1.02, beard: { mus: 0.05, musW: 0.5, musH: 0.5, goat: 0, side: 0, stub: 0.35 } } },
  // 鳥居強右衛門（長篠城の足軽。囲みを抜けて岡崎へ後詰を頼みに走った）
  '鳥居強右衛門': { armor: 0x2a2622, lace: 0x4a3a2a, hat: 'none', haori: 0x3a2e24, mon: 'none', skin: 0x9c7453,
    face: { w: 1.0, jaw: 1.1, chin: 0.9, cheek: 1.1, gaunt: 0.5, brow: 1.1, nose: 1.0, nw: 1.05, eye: 1.05, t: 2, hair: 0x15110d, age: 30, esp: 1.0, beard: { mus: 0.35, musW: 0.7, musH: 0.6, droop: 0.25, goat: 0.2, goatW: 0.55, side: 0, stub: 0.7 } } },
  // ほかの戦で味方・敵に出る武将（年はその戦の頃）。mon: 'none' は家紋を描かない（絵のない家）
  // hatFix：戦の定義の hat より、ここの兜を先にする（井伊の天衝・真田の鹿角など、その人と分かる兜）
  '織田信長': { armor: 0x1c1a1a, lace: 0x3c5a8a, hat: 'kabuto_m', haori: 0x7a1d14, horo: 0, mon: 'oda', haoriMonCol: 0xc9a24a, skin: 0xb88e6a, tack: 0x2a2a30,
    face: { w: 0.94, jaw: 0.85, chin: 1.15, cheek: 1.05, gaunt: 0.8, brow: 1.15, nose: 1.15, nw: 0.9, eye: 1.2, t: 3, hair: 0x15110d, age: 26, esp: 1.0, beard: { mus: 0.5, musW: 0.95, musH: 0.45, droop: 0.15, goat: 0.12, goatW: 0.4, side: 0, stub: 0.3 } } },
  // 中川金右衛門：共通の補完顔を使わず、本人の顔を持たせる。顔と装束は見分けるための復元案。
  '中川金右衛門': { ...KACCHU['中川金右衛門'], horo: 0, skin: 0x9c7453,
    face: { w: 1.06, jaw: 1.2, chin: 0.9, cheek: 1.25, gaunt: 0.65, brow: 1.3, nose: 0.95, nw: 1.15, eye: 1.2, t: 4, hair: 0x15110d, esp: 0.97, beard: { mus: 0.65, musW: 0.9, musH: 0.7, droop: 0.35, goat: 0.4, goatW: 0.7, side: 0.15, stub: 0.6 } } },
  // 今川義元（永禄三年 41）：黒漆の胴に赤の威し、赤地錦の直垂（陣羽織の代わり）。公家風のふくよかな顔
  '今川義元': { armor: 0x221816, lace: 0x9a2e20, hat: 'kabuto_m', haori: 0x8a2418, horo: 0, mon: 'imagawa', haoriMonCol: 0xc9a24a, skin: 0xc4a07c, tack: 0x6a1c14,
    face: { w: 1.12, jaw: 1.2, chin: 0.9, cheek: 1.1, gaunt: 0.2, brow: 0.9, nose: 1.0, nw: 1.1, eye: 1.0, t: 3, hair: 0x15110d, age: 41, esp: 1.02, beard: { mus: 0.5, musW: 0.9, musH: 0.5, droop: 0.2, goat: 0.3, goatW: 0.5, side: 0, stub: 0.2 } } },
  // 織田家編の上役と、敵の侍大将（顔は兵と同じ作りで、兜・甲冑・陣羽織で見分ける。家紋は隊の家のまま）
  '柴田勝家': { armor: 0x1c1a1a, lace: 0x5a2a1c, hat: 'kabuto_g', haori: 0x3a2a1a, horo: 0, mon: 'kari', flag: 'kari', haoriMonCol: 0xe6dfcf, cmd: 'bold', skin: 0xa87f5c, tack: 0x2a2420, lord: true,
    face: { w: 1.1, jaw: 1.35, chin: 0.9, cheek: 1.3, gaunt: 0.3, brow: 1.45, nose: 0.95, nw: 1.25, eye: 1.3, t: 7, hair: 0x2a2622, age: 48, esp: 0.96, beard: { mus: 1, musW: 1.1, musH: 1.1, droop: 0.6, goat: 0.9, goatW: 1.1, side: 0.8, stub: 1.3 } } },
  // 11/8 critic60 姉川 35：前立の平らな日輪の円盤と、青い縞の厚紙に見える紺の威をやめ、鍬形の兜と焦げ茶の威に
  '森可成': { armor: 0x24221f, lace: 0x4a3426, hat: 'kabuto_m', haori: 0x2e2a26, horo: 0, mon: 'tsuru', haoriMonCol: 0xe6dfcf, cmd: 'bold', skin: 0xa87f5c, tack: 0x2a2a38,
    face: { w: 1.0, jaw: 1.1, chin: 1.0, cheek: 1.2, gaunt: 0.7, brow: 1.25, nose: 1.05, nw: 1.05, eye: 1.2, t: 5, hair: 0x2a2622, age: 47, beard: { mus: 0.75, musW: 0.95, droop: 0.5, goat: 0.6, side: 0.4, stub: 1.0 } } },
  '大沢勘兵衛': { armor: 0x2a2420, lace: 0x3c5a8a, hat: 'kabuto_b', haori: 0x4a3a22, horo: 0, skin: 0x9c7453,
    face: { w: 1.05, jaw: 1.2, chin: 0.9, cheek: 1.15, gaunt: 0.4, brow: 1.3, nose: 0.9, nw: 1.2, eye: 1.25, t: 5, hair: 0x15110d, age: 40, beard: { mus: 0.8, musW: 1, droop: 0.5, goat: 0.5, side: 0.5, stub: 1.1 } } },
  '磯野員昌': { armor: 0x2a1c18, lace: 0x7a5a2a, hat: 'kabuto_t', haori: 0x5a3a1a, horo: 0, skin: 0x9c7453, tack: 0x4a2a1c,
    face: { w: 1.08, jaw: 1.25, chin: 0.95, cheek: 1.2, gaunt: 0.4, brow: 1.35, nose: 1.0, nw: 1.2, eye: 1.3, t: 4, hair: 0x15110d, age: 47, beard: { mus: 0.85, musW: 1.05, droop: 0.4, goat: 0.5, side: 0.3, stub: 1.0 } } },
  '遠藤直経': { armor: 0x1c1a1a, lace: 0x232c40, hat: 'kabuto', haori: 0, horo: 0, skin: 0xa87f5c,
    face: { w: 0.95, jaw: 1.0, chin: 1.1, cheek: 1.3, gaunt: 1.1, brow: 1.2, nose: 1.1, nw: 0.95, eye: 1.3, t: 3, hair: 0x15110d, age: 34, beard: { mus: 0.5, musW: 0.8, droop: 0.3, goat: 0.2, side: 0, stub: 0.8 } } },
  '朝倉景健': { armor: 0x24221f, lace: 0x3a5a3a, hat: 'kabuto_w', haori: 0x3a4a2a, horo: 0, skin: 0xb88e6a, tack: 0x2a3a2a,
    face: { w: 1.02, jaw: 0.9, chin: 1.0, cheek: 1.0, gaunt: 0.3, brow: 1.0, nose: 1.0, nw: 1.05, eye: 1.05, t: 3, hair: 0x15110d, age: 34, beard: { mus: 0.4, musW: 0.8, musH: 0.5, droop: 0.2, goat: 0.2, side: 0, stub: 0.4 } } },
  '日比野下野守': { armor: 0x22241e, lace: 0x6b6a4a, hat: 'kabuto_f', haori: 0x3a4632, horo: 0, skin: 0xa87f5c,
    face: { w: 1.04, jaw: 1.15, chin: 0.9, cheek: 1.2, gaunt: 0.6, brow: 1.3, nose: 0.95, nw: 1.15, eye: 1.25, t: 6, hair: 0x4a4640, age: 50, beard: { mus: 0.7, musW: 0.95, droop: 0.6, goat: 0.6, side: 0.2, stub: 1.0 } } },
  '長井甲斐守': { armor: 0x22241e, lace: 0x5a5a3a, hat: 'kabuto_m', haori: 0x4a3a22, horo: 0, skin: 0x9c7453,
    face: { w: 0.98, jaw: 1.05, chin: 1.0, cheek: 1.25, gaunt: 0.9, brow: 1.2, nose: 1.05, nw: 1.0, eye: 1.2, t: 4, hair: 0x2a2622, age: 42, beard: { mus: 0.6, musW: 0.85, droop: 0.45, goat: 0.4, side: 0.1, stub: 0.9 } } },
  '木下藤吉郎': { armor: 0x2a2420, lace: 0x7a5a2a, hat: 'kabuto_bari', haori: 0x6a4a1c, horo: 0, mon: 'none', skin: 0x9c7453, tack: 0x5a4020,
    face: { w: 0.9, jaw: 0.8, chin: 1.2, cheek: 1.35, gaunt: 1.2, brow: 1.1, nose: 1.0, nw: 1.05, eye: 1.25, t: 1, hair: 0x1e1812, age: 24, esp: 1.06, beard: { mus: 0.2, musW: 0.6, musH: 0.6, droop: 0.2, goat: 0.1, goatW: 0.5, side: 0, stub: 0.25 } } },
  '明智光秀': { armor: 0x1c1a1a, lace: 0x2e3a52, hat: 'kabuto_w', haori: 0x3a3a52, horo: 0, mon: 'akechi', skin: 0xb88e6a, tack: 0x2a2a38, lord: true,
    face: { w: 0.95, jaw: 0.9, chin: 1.05, cheek: 1.1, gaunt: 0.7, brow: 1.1, nose: 1.1, nw: 0.95, eye: 1.1, t: 3, hair: 0x2a2622, age: 44, beard: { mus: 0.4, musW: 0.8, musH: 0.7, droop: 0.3, goat: 0.2, goatW: 0.6, side: 0, stub: 0.5 } } },
  '水野勝成': { armor: 0x24221f, lace: 0x5a2a1c, hat: 'kabuto_m', haori: 0x3a2a1a, horo: 0, mon: 'mizuno', skin: 0x8e6446, tack: 0x4a2a1c,
    face: { w: 1.08, jaw: 1.3, chin: 0.85, cheek: 1.3, gaunt: 0.4, brow: 1.4, nose: 0.9, nw: 1.25, eye: 1.3, t: 5, hair: 0x4a4640, age: 51, beard: { mus: 0.9, musW: 1.05, droop: 0.6, goat: 0.8, side: 0.6, stub: 1.2 } } },
  '本多忠政': { armor: 0x151312, lace: 0x2a2a2a, hat: 'kabuto_shika', haori: 0x2a2a2a, horo: 0, mon: 'honda', skin: 0xa87f5c, tack: 0x1a1816,
    face: { w: 1.02, jaw: 1.1, chin: 0.95, cheek: 1.15, gaunt: 0.5, brow: 1.2, nose: 1.0, nw: 1.1, eye: 1.15, t: 4, hair: 0x15110d } },
  '本多忠勝': { armor: 0x151312, lace: 0x24211e, hat: 'kabuto_shika', hatFix: 1, haori: 0x2a2a2a, horo: 0, mon: 'honda', skin: 0x9c7453, tack: 0x1a1816,
    face: { w: 1.06, jaw: 1.25, chin: 0.9, cheek: 1.2, gaunt: 0.3, brow: 1.35, nose: 0.95, nw: 1.2, eye: 1.25, t: 4, hair: 0x15110d, age: 52, esp: 0.97, beard: { mus: 0.8, musW: 1, droop: 0.5, goat: 0.6, side: 0.45, stub: 1.1 } } },
  '戸田勝成': { armor: 0x24221f, lace: 0x4a4a2a, hat: 'kabuto_m', haori: 0x3a3a2a, horo: 0, mon: 'none', skin: 0xa87f5c,
    face: { w: 1.0, jaw: 1.05, chin: 1.0, cheek: 1.2, gaunt: 0.8, brow: 1.2, nose: 1.05, nw: 1.0, eye: 1.2, t: 6, hair: 0x5a5650 } },
  '井伊直政': { armor: 0xa52b1c, lace: 0x1c1a1a, hat: 'kabuto', hatFix: 1, haori: 0, horo: 0, mon: 'ii', haoriMonCol: 0xc9a24a, skin: 0xc09a74, tack: 0x8e2218,
    face: { w: 0.93, jaw: 0.85, chin: 1.1, cheek: 1.0, gaunt: 0.5, brow: 1.05, nose: 1.1, nw: 0.92, eye: 1.05, t: 1, hair: 0x15110d, age: 39, beard: { mus: 0.15, musW: 0.6, musH: 0.6, goat: 0, side: 0, stub: 0.4 } } },
  '真田信繁': { armor: 0x8e1f16, lace: 0x232c40, hat: 'kabuto_sanada', hatFix: 1, haori: 0, horo: 0, mon: 'sanada', haoriMonCol: 0xc9a24a, skin: 0xa87f5c, tack: 0x8e2218,
    face: { w: 0.97, jaw: 1.0, chin: 1.05, cheek: 1.25, gaunt: 1.0, brow: 1.15, nose: 1.05, nw: 1.0, eye: 1.15, t: 4, hair: 0x3a3632, age: 48, beard: { mus: 0.55, musW: 0.85, droop: 0.4, goat: 0.75, goatW: 0.7, side: 0.1, stub: 0.8 } } },
  '前田利家': { armor: 0x1c1a1a, lace: 0x9a7a3a, hat: 'kabuto_namazu', hatFix: 1, haori: 0x2a2622, horo: 0x9e2a1e, mon: 'maeda', cmd: 'bold', haoriMonCol: 0xe6dfcf, skin: 0xa87f5c, tack: 0x2a2420,
    face: { w: 0.98, jaw: 1.05, chin: 1.05, cheek: 1.15, gaunt: 0.6, brow: 1.2, nose: 1.1, nw: 1.0, eye: 1.1, t: 4, hair: 0x2a2622, age: 23, beard: { mus: 0.35, musW: 0.8, musH: 0.7, droop: 0.3, goat: 0.15, side: 0, stub: 0.5 } } },
  // 織田方の宿老・部将（夜の計画 A1）：兜の立物・威の色・陣羽織の色を人ごとに変え、顔も人ごとに（のっぺりした同じ顔にしない）
  '羽柴秀吉': { armor: 0x2a2420, lace: 0x9a7a3a, hat: 'kabuto_bari', hatFix: 1, haori: 0x8a5a1c, horo: 0, mon: 'toyotomi', cmd: 'lively', haoriMonCol: 0xe6dfcf, skin: 0x9c7453, tack: 0x6a4a1c,
    face: { w: 0.9, jaw: 0.8, chin: 1.2, cheek: 1.4, gaunt: 1.3, brow: 1.1, nose: 1.0, nw: 1.05, eye: 1.25, t: 4, hair: 0x2a2622, age: 43, esp: 1.06, beard: { mus: 0.45, musW: 0.7, musH: 0.6, droop: 0.3, goat: 0.25, goatW: 0.5, side: 0, stub: 0.5 } } },
  '丹羽長秀': { armor: 0x1c1b1a, lace: 0x3a3026, hat: 'kabuto_w', haori: 0x242220, horo: 0, mon: 'sujikai', flag: 'sujikai', cmd: 'calm', haoriMonCol: 0xe6dfcf, skin: 0xb08664, tack: 0x2a2622,
    face: { w: 1.0, jaw: 1.0, chin: 1.05, cheek: 1.05, gaunt: 0.5, brow: 1.0, nose: 1.05, nw: 1.0, eye: 1.05, t: 3, hair: 0x15110d, age: 40, beard: { mus: 0.35, musW: 0.75, musH: 0.6, droop: 0.2, goat: 0.1, side: 0, stub: 0.4 } } },
  // 具足の表と家紋を揃える。「紋なし」だと近い兜・陣羽織だけ紋が消える。
  // 丸の内に三引両：https://www.city.gifu.lg.jp/kankoubunka/kankou/1013050/1005149/1017450/1017465/1020525.html
  // 当日の指物・陣羽織への使用と配色は復元。固有の馬印は補わない。
  '佐久間信盛': { armor: 0x2a2420, lace: 0x5a4630, hat: 'kabuto_g', haori: 0x4a3a22, horo: 0, mon: 'sakuma', flag: 'sakuma', skin: 0xa87f5c, tack: 0x3a2a1c,
    face: { w: 1.1, jaw: 1.2, chin: 0.9, cheek: 1.0, gaunt: 0.1, brow: 1.0, nose: 0.95, nw: 1.15, eye: 1.1, t: 6, hair: 0x4a4640, age: 49, beard: { mus: 0.7, musW: 0.95, droop: 0.6, goat: 0.6, goatW: 0.8, side: 0.2, stub: 0.9 } } },
  '滝川一益': { armor: 0x1c1a1a, lace: 0x6a6a6a, hat: 'kabuto_f', haori: 0x2a2a32, horo: 0, mon: 'takigawa', flag: 'takigawa', cmd: 'calm', haoriMonCol: 0xe6dfcf, skin: 0x9c7453, tack: 0x2a2a30,
    face: { w: 0.96, jaw: 1.05, chin: 1.0, cheek: 1.3, gaunt: 1.1, brow: 1.3, nose: 1.1, nw: 1.0, eye: 1.3, t: 5, hair: 0x2a2622, age: 50, beard: { mus: 0.6, musW: 0.9, droop: 0.5, goat: 0.4, side: 0.3, stub: 1.0 } } },
  '織田信忠': { armor: 0x1c1a1a, lace: 0x4a2422, hat: 'kabuto_s', haori: 0x3e1a16,   // 11/8 critic60 高遠（四3・九6）：会話の顔の絵が橙の具足に青い紐に見えた。威は暗い紅、陣羽織は深い蘇芳に
    horo: 0, mon: 'oda', haoriMonCol: 0xc9a24a, skin: 0xc09a74, tack: 0x2a2a30,
    face: { w: 0.93, jaw: 0.85, chin: 1.1, cheek: 1.0, gaunt: 0.6, brow: 1.1, nose: 1.15, nw: 0.92, eye: 1.15, t: 1, hair: 0x15110d, age: 22, beard: { mus: 0.15, musW: 0.6, musH: 0.5, goat: 0, side: 0, stub: 0.35 } } },
  '蜂須賀正勝': { armor: 0x2a1c18, lace: 0x7a2a1c, hat: 'kabuto_m', haori: 0x3a2a1a, horo: 0, mon: 'hachisuka', flag: 'hachisuka', haoriMonCol: 0xe6dfcf, skin: 0x8e6446, tack: 0x4a2a1c,
    face: { w: 1.06, jaw: 1.3, chin: 0.85, cheek: 1.25, gaunt: 0.5, brow: 1.35, nose: 0.9, nw: 1.2, eye: 1.3, t: 7, hair: 0x3a3632, age: 52, beard: { mus: 0.9, musW: 1.05, droop: 0.6, goat: 0.8, side: 0.7, stub: 1.3 } } },
  '筒井順慶': { armor: 0x24221f, lace: 0x2a3346, hat: 'kabuto_w', haori: 0x26272c, horo: 0, mon: 'umebachi', haoriMonCol: 0xe6dfcf, skin: 0xb88e6a, tack: 0x2a2622,
    face: { w: 1.0, jaw: 0.95, chin: 1.0, cheek: 1.0, gaunt: 0.4, brow: 0.95, nose: 1.0, nw: 1.05, eye: 1.0, t: 1, hair: 0x15110d, age: 28, beard: { mus: 0.1, musW: 0.5, goat: 0, side: 0, stub: 0.3 } } },
  '河尻秀隆': { armor: 0x1c1a1a, lace: 0x2a2a2a, hat: 'kabuto_m', haori: 0x2a2622, horo: 0x2a2a2a, mon: 'none', skin: 0xa87f5c, tack: 0x2a2420,
    face: { w: 1.0, jaw: 1.1, chin: 0.95, cheek: 1.2, gaunt: 0.8, brow: 1.2, nose: 1.0, nw: 1.05, eye: 1.2, t: 6, hair: 0x4a4640, age: 55, beard: { mus: 0.65, musW: 0.9, droop: 0.55, goat: 0.55, side: 0.2, stub: 0.9 } } },
  '池田恒興': { armor: 0x24221f, lace: 0x2e3a52, hat: 'kabuto_b', haori: 0x2e3a52, horo: 0, mon: 'ageha', haoriMonCol: 0xe6dfcf, skin: 0xa87f5c, tack: 0x2a2a38,
    face: { w: 1.04, jaw: 1.1, chin: 0.95, cheek: 1.1, gaunt: 0.4, brow: 1.15, nose: 0.95, nw: 1.1, eye: 1.1, t: 4, hair: 0x15110d, age: 38, beard: { mus: 0.55, musW: 0.9, droop: 0.4, goat: 0.4, side: 0.1, stub: 0.7 } } },
  '佐々成政': { armor: 0x1c1a1a, lace: 0x9a2e20, hat: 'kabuto_g', haori: 0x2a2a2a, horo: 0x1a1a1a, mon: 'shuro', haoriMonCol: 0xe6dfcf, cmd: 'bold', skin: 0xa87f5c, tack: 0x2a2420,
    face: { w: 0.97, jaw: 1.05, chin: 1.0, cheek: 1.25, gaunt: 0.9, brow: 1.3, nose: 1.05, nw: 1.0, eye: 1.25, t: 4, hair: 0x15110d, age: 38, beard: { mus: 0.6, musW: 0.9, droop: 0.45, goat: 0.3, side: 0, stub: 0.8 } } },
  '黒田官兵衛': { armor: 0x151312, lace: 0x3a3a3a, hat: 'kabuto_m', haori: 0x2a2a2a, horo: 0, mon: 'kuroda', haoriMonCol: 0xe6dfcf, skin: 0xb08664, tack: 0x2a2a2a,
    face: { w: 0.95, jaw: 0.9, chin: 1.1, cheek: 1.15, gaunt: 0.9, brow: 1.1, nose: 1.1, nw: 0.95, eye: 1.2, t: 3, hair: 0x15110d, age: 33, beard: { mus: 0.4, musW: 0.75, musH: 0.6, droop: 0.25, goat: 0.2, side: 0, stub: 0.5 } } },
  // 敵方の武将（夜の計画 A1）：織田方と同じ作り込み。家ごとの威の色・陣羽織・兜の立物と、人ごとの顔
  '斎藤龍興': { armor: 0x22241e, lace: 0x6a5a8a, hat: 'kabuto_w', haori: 0x4a3a5a, horo: 0, mon: 'saito', haoriMonCol: 0xe6dfcf, skin: 0xc09a74, tack: 0x3a2a4a, lord: true,
    face: { w: 0.94, jaw: 0.85, chin: 1.05, cheek: 0.95, gaunt: 0.4, brow: 0.95, nose: 1.05, nw: 0.95, eye: 1.0, t: 0, hair: 0x15110d, age: 20, beard: { mus: 0.05, musW: 0.5, goat: 0, side: 0, stub: 0.25 } } },
  '稲葉良通': { armor: 0x24221f, lace: 0x3a5a3a, hat: 'kabuto_m', haori: 0x3a4632, horo: 0, mon: 'inaba', haoriMonCol: 0xe6dfcf, skin: 0xa87f5c, tack: 0x2a3a2a,
    face: { w: 1.02, jaw: 1.15, chin: 0.95, cheek: 1.25, gaunt: 0.8, brow: 1.3, nose: 1.0, nw: 1.1, eye: 1.25, t: 6, hair: 0x4a4640, age: 52, beard: { mus: 0.7, musW: 0.95, droop: 0.6, goat: 0.65, side: 0.3, stub: 1.0 } } },
  '山崎吉家': { armor: 0x24221f, lace: 0x3a5a3a, hat: 'kabuto_f', haori: 0x3a4a2a, horo: 0, mon: 'asakura', haoriMonCol: 0xe6dfcf, skin: 0xa87f5c, tack: 0x2a3a2a,
    face: { w: 1.04, jaw: 1.2, chin: 0.9, cheek: 1.2, gaunt: 0.6, brow: 1.3, nose: 0.95, nw: 1.15, eye: 1.25, t: 5, hair: 0x2a2622, age: 45, beard: { mus: 0.8, musW: 1, droop: 0.5, goat: 0.6, side: 0.5, stub: 1.1 } } },
  '松井宗信': { armor: 0x221816, lace: 0x9a2e20, hat: 'kabuto_w', haori: 0x6a2418, horo: 0, mon: 'imagawa', haoriMonCol: 0xc9a24a, skin: 0xa87f5c, tack: 0x6a1c14,
    face: { w: 1.0, jaw: 1.1, chin: 0.95, cheek: 1.2, gaunt: 0.7, brow: 1.25, nose: 1.0, nw: 1.05, eye: 1.2, t: 4, hair: 0x15110d, age: 40, beard: { mus: 0.65, musW: 0.9, droop: 0.45, goat: 0.45, side: 0.1, stub: 0.9 } } },
  '仁科盛信': { armor: 0x3a2622, lace: 0x9a2e20, hat: 'kabuto_f', haori: 0x2a2622, horo: 0, mon: 'takeda', haoriMonCol: 0xe6dfcf, skin: 0xb08664, tack: 0x5a1c14,
    face: { w: 0.95, jaw: 0.95, chin: 1.1, cheek: 1.15, gaunt: 0.8, brow: 1.15, nose: 1.1, nw: 0.95, eye: 1.15, t: 1, hair: 0x15110d, age: 26, beard: { mus: 0.2, musW: 0.6, musH: 0.6, goat: 0.05, side: 0, stub: 0.5 } } },
  '今福浄閑': { armor: 0x2a2420, lace: 0x7a2a1c, hat: 'kabuto_m', haori: 0x3a2a1a, horo: 0, mon: 'takeda', haoriMonCol: 0xe6dfcf, skin: 0x9c7453, tack: 0x4a2a1c,
    face: { w: 1.0, jaw: 1.05, chin: 0.95, cheek: 1.35, gaunt: 1.1, brow: 1.2, nose: 1.0, nw: 1.05, eye: 1.3, t: 7, hair: 0x9a948a, age: 62, beard: { mus: 0.75, musW: 0.9, droop: 0.7, goat: 0.8, side: 0.5, stub: 1.0 } } },
  '土屋昌続': { armor: 0x3a2622, lace: 0x9a2e20, hat: 'kabuto_m', haori: 0x3a2622, horo: 0, mon: 'takeda', haoriMonCol: 0xe6dfcf, skin: 0xa87f5c, tack: 0x5a1c14,
    face: { w: 0.97, jaw: 1.0, chin: 1.05, cheek: 1.15, gaunt: 0.7, brow: 1.2, nose: 1.05, nw: 1.0, eye: 1.15, t: 3, hair: 0x15110d, age: 31, beard: { mus: 0.45, musW: 0.8, musH: 0.6, droop: 0.25, goat: 0.2, side: 0, stub: 0.6 } } },
  '土屋昌恒': { armor: 0x3a2622, lace: 0x9a2e20, hat: 'kabuto_b', haori: 0x2a2622, horo: 0, mon: 'takeda', haoriMonCol: 0xe6dfcf, skin: 0xb08664, tack: 0x5a1c14,
    face: { w: 0.95, jaw: 0.95, chin: 1.1, cheek: 1.2, gaunt: 0.9, brow: 1.15, nose: 1.1, nw: 0.95, eye: 1.2, t: 1, hair: 0x15110d, age: 27, beard: { mus: 0.25, musW: 0.6, goat: 0.05, side: 0, stub: 0.6 } } },
  '河窪信実': { armor: 0x2a2420, lace: 0x9a2e20, hat: 'kabuto_w', haori: 0x3a2a22, horo: 0, mon: 'takeda', haoriMonCol: 0xe6dfcf, skin: 0xa87f5c, tack: 0x5a1c14,
    face: { w: 1.02, jaw: 1.1, chin: 0.95, cheek: 1.2, gaunt: 0.6, brow: 1.25, nose: 1.0, nw: 1.1, eye: 1.2, t: 5, hair: 0x2a2622, age: 45, beard: { mus: 0.8, musW: 1, droop: 0.5, goat: 0.6, side: 0.4, stub: 1.0 } } },
  '島津義弘': { armor: 0x1c1a1a, lace: 0x2a2a2a, hat: 'kabuto_m', haori: 0x2a2a2a, horo: 0, mon: 'shimazu', haoriMonCol: 0xe6dfcf, skin: 0x8e6446, tack: 0x2a2420,
    face: { w: 1.05, jaw: 1.2, chin: 0.9, cheek: 1.4, gaunt: 1.1, brow: 1.4, nose: 1.0, nw: 1.15, eye: 1.35, t: 7, hair: 0x9a948a, age: 66, esp: 0.97, beard: { mus: 0.85, musW: 1.0, droop: 0.7, goat: 0.9, goatW: 0.9, side: 0.6, stub: 1.1 } } },
  '島津豊久': { armor: 0x1c1a1a, lace: 0x2a2a2a, hat: 'kabuto_b', haori: 0x2a2a2a, horo: 0, mon: 'shimazu', haoriMonCol: 0xe6dfcf, skin: 0x9c7453, tack: 0x2a2420,
    face: { w: 0.97, jaw: 1.05, chin: 1.05, cheek: 1.2, gaunt: 0.7, brow: 1.2, nose: 1.05, nw: 1.0, eye: 1.2, t: 3, hair: 0x15110d, age: 31, beard: { mus: 0.5, musW: 0.85, droop: 0.3, goat: 0.25, side: 0, stub: 0.7 } } },
  '伊集院久宣': { armor: 0x2a2622, lace: 0x4a3a2a, hat: 'kabuto_m', haori: 0x2a2a2a, horo: 0, mon: 'shimazu', haoriMonCol: 0xe6dfcf, skin: 0x93694a, tack: 0x2a2420,
    face: { w: 1.02, jaw: 1.12, chin: 0.98, cheek: 1.3, gaunt: 0.95, brow: 1.3, nose: 1.05, nw: 1.05, eye: 1.25, t: 5, hair: 0x4a4640, age: 52, beard: { mus: 0.7, musW: 0.9, droop: 0.5, goat: 0.4, side: 0.2, stub: 0.9 } } },
  '平塚為広': { armor: 0x24221f, lace: 0x5a5a3a, hat: 'kabuto_m', haori: 0x3a3a2a, horo: 0, mon: 'none', skin: 0xa87f5c,
    face: { w: 1.0, jaw: 1.1, chin: 0.95, cheek: 1.25, gaunt: 0.9, brow: 1.25, nose: 1.0, nw: 1.05, eye: 1.25, t: 6, hair: 0x4a4640, age: 50, beard: { mus: 0.7, musW: 0.9, droop: 0.55, goat: 0.6, side: 0.2, stub: 0.9 } } },
  '薄田兼相': { armor: 0x2a1c18, lace: 0x7a5a2a, hat: 'kabuto_g', haori: 0x5a3a1a, horo: 0, mon: 'toyotomi', haoriMonCol: 0xe6dfcf, skin: 0x9c7453, tack: 0x4a2a1c,
    face: { w: 1.1, jaw: 1.3, chin: 0.9, cheek: 1.2, gaunt: 0.3, brow: 1.4, nose: 0.95, nw: 1.25, eye: 1.3, t: 5, hair: 0x15110d, age: 40, beard: { mus: 0.9, musW: 1.1, droop: 0.5, goat: 0.7, side: 0.7, stub: 1.2 } } },
  // 敵方の侍大将（名の無い者も、家の色の甲冑・陣羽織と人ごとの顔で。並の侍と同じ顔にしない）
  '今川方の侍大将': { armor: 0x221816, lace: 0x9a2e20, hat: 'kabuto_w', haori: 0x7a2418, horo: 0, mon: 'imagawa', haoriMonCol: 0xc9a24a, skin: 0xa87f5c, tack: 0x6a1c14,
    face: { w: 1.04, jaw: 1.15, chin: 0.95, cheek: 1.2, gaunt: 0.5, brow: 1.3, nose: 0.95, nw: 1.15, eye: 1.25, t: 5, hair: 0x1e1812, age: 44, beard: { mus: 0.8, musW: 1, droop: 0.55, goat: 0.55, side: 0.35, stub: 1.1 } } },
  '稲田弾正': { armor: 0x22241e, lace: 0x6a5a8a, hat: 'kabuto_f', haori: 0x3a3048, horo: 0, mon: 'saito', haoriMonCol: 0xe6dfcf, skin: 0x9c7453, tack: 0x3a2a4a,
    face: { w: 1.06, jaw: 1.25, chin: 0.9, cheek: 1.3, gaunt: 0.7, brow: 1.4, nose: 0.9, nw: 1.2, eye: 1.3, t: 7, hair: 0x2a2622, age: 46, esp: 0.97, beard: { mus: 0.9, musW: 1.05, droop: 0.6, goat: 0.75, side: 0.6, stub: 1.3 } } },
  '浅井の殿の侍大将': { armor: 0x2e2a26, lace: 0x3c5a48, hat: 'kabuto_m', haori: 0x3a4a3a, horo: 0, mon: 'azai', haoriMonCol: 0xe6dfcf, skin: 0xa87f5c, tack: 0x2a3a30,
    face: { w: 0.98, jaw: 1.1, chin: 1.0, cheek: 1.3, gaunt: 1.0, brow: 1.25, nose: 1.05, nw: 1.0, eye: 1.25, t: 4, hair: 0x2a2622, age: 38, beard: { mus: 0.6, musW: 0.9, droop: 0.4, goat: 0.35, side: 0.15, stub: 1.1 } } },
  '朝倉の侍大将': { armor: 0x33291f, lace: 0x7a5a2a, hat: 'kabuto_w', haori: 0x4a3a1a, horo: 0, mon: 'asakura', haoriMonCol: 0xe6dfcf, skin: 0xb08664, tack: 0x4a3a1c,
    face: { w: 1.08, jaw: 1.2, chin: 0.9, cheek: 1.1, gaunt: 0.2, brow: 1.2, nose: 0.95, nw: 1.2, eye: 1.15, t: 6, hair: 0x4a4640, age: 51, beard: { mus: 0.75, musW: 0.95, droop: 0.65, goat: 0.6, goatW: 0.9, side: 0.25, stub: 0.9 } } },
  '吉田出雲守': { armor: 0x24221f, lace: 0x5a4630, hat: 'kabuto_m', haori: 0x3a2e24, horo: 0, mon: 'none', skin: 0xa87f5c, tack: 0x3a2a1c,
    face: { w: 1.0, jaw: 1.05, chin: 1.0, cheek: 1.25, gaunt: 0.9, brow: 1.2, nose: 1.1, nw: 1.0, eye: 1.2, t: 6, hair: 0x5a5650, age: 55, beard: { mus: 0.65, musW: 0.85, droop: 0.7, goat: 0.7, goatW: 0.7, side: 0.1, stub: 0.9 } } },
  '後藤又兵衛': { armor: 0x1c1a1a, lace: 0x34302a, hat: 'kabuto', haori: 0, horo: 0, mon: 'none', flag: 'toyotomi', haoriMonCol: 0xe6dfcf, skin: 0x8e6446, tack: 0x3a2018,
    face: { w: 1.08, jaw: 1.3, chin: 0.9, cheek: 1.35, gaunt: 0.8, brow: 1.45, nose: 0.95, nw: 1.25, eye: 1.3, t: 7, hair: 0x6a665e, age: 55, esp: 0.96, beard: { mus: 1, musW: 1.1, musH: 1.1, droop: 0.6, goat: 0.9, goatW: 1.05, side: 0.8, stub: 1.3 } } },
  // 三つ盛亀甲に花菱。具足・得物の表と同じ紋を、近い兜・陣羽織と指物にも使う。
  // 当日の装いは復元案：https://blog.livedoor.jp/jidai2005/archives/57811288.html
  '堀秀政': { armor: 0x1c1a1a, lace: 0x2e3a4a, hat: 'kabuto_m', haori: 0x2e3a4a, horo: 0, mon: 'hori', flag: 'hori', skin: 0xb88e6a, tack: 0x2a2a38,
    face: { w: 0.95, jaw: 0.9, chin: 1.1, cheek: 1.05, gaunt: 0.6, brow: 1.05, nose: 1.1, nw: 0.95, eye: 1.1, t: 1, hair: 0x15110d, age: 24, beard: { mus: 0.2, musW: 0.6, musH: 0.6, goat: 0.05, side: 0, stub: 0.45 } } },
  '村井貞勝': { armor: 0x24221f, lace: 0x4a4a4a, hat: 'kabuto_w', haori: 0x3a3a32, horo: 0, mon: 'none', skin: 0xb08664, tack: 0x2a2a2a,
    face: { w: 0.98, jaw: 0.95, chin: 1.05, cheek: 1.2, gaunt: 1.1, brow: 1.1, nose: 1.1, nw: 1.0, eye: 1.2, t: 6, hair: 0x9a948a, age: 62, beard: { mus: 0.5, musW: 0.8, droop: 0.6, goat: 0.55, goatW: 0.6, side: 0, stub: 0.7 } } },
};
// 各戦に史実でいた名のある武将（段3「量を増やす」）：兜・威・陣羽織・顔を人ごとに。年はその戦の頃
//   顔は [幅, えら, 頬骨, 眉の張り, 鼻, 目の細さ] と、髭の濃さ（0〜1）から作る（年で髪・皺・頬のこけが変わる）
// 名から決まる 0〜1（年と肌の揺らぎ）
function nameAge(nm) { let h = 7; for (const ch of nm) h = (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0; return (h % 1000) / 1000; }
// 名簿から作る顔の肌（SKIN_TONES と同じ幅。宣言順のため別に置く）
const SKIN_TONES_N = [0xb58c68, 0xa87f5c, 0xc09a74, 0x9c7453, 0x8e6446, 0xb08664];
function famFace(age, [w, jaw, cheek, brow, nose, eye], b, hair) {
  const cl = (v, a, c) => Math.max(a, Math.min(c, v));
  return { w, jaw, chin: +cl(2.05 - jaw, 0.8, 1.15).toFixed(2), cheek, gaunt: +(age >= 55 ? 1.1 : age >= 45 ? 0.75 : age >= 30 ? 0.5 : 0.25).toFixed(2), brow, nose, nw: +cl(2.1 - nose, 0.85, 1.3).toFixed(2), eye,
    t: cl(Math.round((age - 18) / 6), 0, 7), hair: hair ?? (age >= 58 ? 0x8a847a : age >= 50 ? 0x4a4640 : age >= 40 ? 0x1e1812 : 0x15110d), age, esp: +(1 + (1 - w) * 0.3).toFixed(2),
    beard: { mus: b, musW: +(0.55 + b * 0.45).toFixed(2), musH: +(0.55 + b * 0.55).toFixed(2), droop: +(0.2 + b * 0.4).toFixed(2), goat: +(b * 0.8).toFixed(2), goatW: +(0.6 + b * 0.35).toFixed(2), side: b > 0.75 ? 0.3 : 0, stub: +(0.35 + b * 0.6).toFixed(2) } };
}
// [名, 胴, 威, 兜, 陣羽織, 家紋, 肌, 年, 顔の形, 髭, ほか]
for (const [nm, armor, lace, hat, haori, mon, skin, age, shape, b, x] of [
  // 桶狭間（永禄三年）
  ['服部小平太', 0x24221f, 0x3c5a8a, 'kabuto_m', 0x3a2a22, 'none', 0xa87f5c, 26, [1.0, 1.05, 1.1, 1.15, 1.0, 1.05], 0.35],
  ['毛利新介', 0x2a2420, 0x7a2a1c, 'kabuto_b', 0x2a2622, 'none', 0x9c7453, 28, [1.04, 1.2, 1.2, 1.25, 0.95, 1.15], 0.5, { cmd: 'bold' }],
  ['井伊直盛', 0x2a2420, 0x9a2e20, 'kabuto_w', 0x5a1c14, 'ii', 0xb08664, 34, [0.97, 0.95, 1.05, 1.05, 1.1, 1.0], 0.4],
  ['由比正信', 0x221816, 0x9a2e20, 'kabuto_f', 0x6a2418, 'imagawa', 0xa87f5c, 46, [1.02, 1.1, 1.25, 1.2, 1.0, 1.2], 0.7],
  // 森部（永禄四年）
  ['足立六兵衛', 0x22241e, 0x6a5a8a, 'kabuto_g', 0x3a3048, 'saito', 0x8e6446, 40, [1.08, 1.35, 1.3, 1.4, 0.9, 1.25], 0.95, { cmd: 'bold' }],
  // 墨俣・稲葉山（永禄九〜十年）
  ['前野長康', 0x2a2420, 0x5a4630, 'kabuto_m', 0x4a3a22, 'none', 0x9c7453, 38, [1.0, 1.1, 1.15, 1.1, 1.05, 1.1], 0.55],
  ['日根野弘就', 0x22241e, 0x5a4a6a, 'kabuto_w', 0x3a3048, 'saito', 0xa87f5c, 48, [0.98, 1.0, 1.3, 1.3, 1.1, 1.25], 0.6],
  ['長井道利', 0x22241e, 0x5a5a3a, 'kabuto_m', 0x3a3a2a, 'saito', 0xb08664, 55, [0.95, 0.9, 1.35, 1.2, 1.15, 1.3], 0.7],
  // 箕作・大河内（永禄十一〜十二年）
  ['建部秀明', 0x24221f, 0x3a5a3a, 'kabuto_f', 0x2e3a2a, 'none', 0xa87f5c, 35, [1.02, 1.05, 1.1, 1.1, 1.0, 1.05], 0.45],
  ['北畠具教', 0x1c1a1a, 0x7a2a5a, 'kabuto_w', 0x4a2a4a, 'none', 0xc09a74, 41, [0.96, 0.9, 1.05, 1.15, 1.15, 1.1], 0.5, { cmd: 'calm' }],
  ['日置大膳', 0x2a2420, 0x6a4a2a, 'kabuto_g', 0x3a2a1a, 'none', 0x8e6446, 45, [1.08, 1.3, 1.25, 1.35, 0.9, 1.2], 0.85],
  // 金ヶ崎・姉川（元亀元年）
  ['池田勝正', 0x24221f, 0x2e3a52, 'kabuto_m', 0x2a2a3a, 'none', 0xb08664, 31, [0.98, 1.0, 1.05, 1.05, 1.05, 1.0], 0.3],
  ['朝倉景鏡', 0x24221f, 0x3a5a3a, 'kabuto_f', 0x3a4a2a, 'asakura', 0xb88e6a, 45, [1.0, 0.95, 1.2, 1.1, 1.1, 1.15], 0.45],
  ['坂井政尚', 0x2a2420, 0x5a2a1c, 'kabuto_g', 0x3a2a1a, 'none', 0x9c7453, 47, [1.05, 1.2, 1.25, 1.3, 0.95, 1.2], 0.75],
  ['稲葉一鉄', 0x2a2420, 0x5a4a2a, 'kabuto_w', 0x3a3022, 'inaba', 0x9c7453, 55, [1.0, 1.05, 1.3, 1.25, 1.05, 1.2], 0.7],
  // 野田・福島・志賀（元亀元年）
  ['三好長逸', 0x24221f, 0x2a4a5a, 'kabuto_w', 0x2a3a4a, 'none', 0xb88e6a, 54, [1.0, 0.95, 1.3, 1.15, 1.1, 1.3], 0.6],
  ['岩成友通', 0x24221f, 0x2a4a5a, 'kabuto_m', 0x2a3a4a, 'none', 0x9c7453, 52, [1.0, 1.05, 1.2, 1.2, 1.05, 1.15], 0.55],
  ['下間頼廉', 0x1c1a1a, 0x2e4468, 'kabuto', 0, 'none', 0xb08664, 34, [1.02, 1.1, 1.1, 1.2, 1.0, 1.1], 0.2],
  ['織田信治', 0x1c1a1a, 0x3c5a8a, 'kabuto_s', 0x5a1a14, 'oda', 0xc09a74, 25, [0.95, 0.85, 1.0, 1.0, 1.15, 1.0], 0.15, { haoriMonCol: 0xc9a24a }],
  ['各務元正', 0x24221f, 0x2e3a52, 'kabuto_m', 0x2a2a3a, 'tsuru', 0xa87f5c, 32, [1.03, 1.15, 1.15, 1.2, 1.0, 1.1], 0.5, { haoriMonCol: 0xe6dfcf }],
  ['浅井長政', 0x1c1a1a, 0x3c5a48, 'kabuto_w', 0x2a3a30, 'azai', 0xc09a74, 25, [1.02, 0.95, 1.0, 1.05, 1.1, 1.0], 0.2, { haoriMonCol: 0xe6dfcf, lord: true }],
  // 比叡山（元亀二年）
  ['正覚院豪盛', 0x2a2420, 0x5a4a3a, 'kabuto_m', 0x3a3430, 'none', 0xa87f5c, 55, [1.06, 1.2, 1.3, 1.35, 1.0, 1.3], 0, { hair: 0x4a4640 }],
  // 三方ヶ原（元亀三年）
  ['平手汎秀', 0x24221f, 0x9a7a3a, 'kabuto_b', 0x5a3a1a, 'none', 0xc09a74, 20, [0.95, 0.8, 0.95, 0.95, 1.05, 1.0], 0],
  ['小山田信茂', 0x3a2622, 0x9a2e20, 'kabuto_m', 0x3a2a22, 'takeda', 0xa87f5c, 33, [1.0, 1.05, 1.15, 1.15, 1.05, 1.1], 0.45, { haoriMonCol: 0xe6dfcf }],
  // 藤孝の戦当時の紋は未確認。後世の九曜をそのまま当てず、無紋とする。
  ['細川藤孝', 0x24221f, 0x2e3a52, 'kabuto_m', 0x3a3a52, 'none', 0xb08664, 42, [1.0, 1.0, 1.05, 1.1, 1.05, 1.0], 0.35],
  // 刀根坂・小谷（天正元年）
  ['河合吉統', 0x24221f, 0x3a5a3a, 'kabuto_m', 0x2e3a2a, 'asakura', 0xa87f5c, 50, [1.0, 1.05, 1.25, 1.2, 1.05, 1.2], 0.65],
  ['浅井久政', 0x2e2a26, 0x3c5a48, 'kabuto_w', 0x3a3a30, 'azai', 0xb88e6a, 47, [1.04, 0.95, 1.1, 1.05, 1.1, 1.15], 0.55, { haoriMonCol: 0xe6dfcf }],
  ['赤尾清綱', 0x2a2420, 0x7a2a1c, 'kabuto_f', 0x3a2a22, 'azai', 0x9c7453, 59, [0.97, 1.1, 1.35, 1.3, 1.1, 1.3], 0.8],
  ['竹中重治', 0x1c1a1a, 0x3a3a3a, 'kabuto_m', 0x2a2a2a, 'none', 0xc4a07c, 29, [0.92, 0.8, 0.95, 0.95, 1.1, 1.0], 0.05, { cmd: 'calm' }],
  ['藤掛永勝', 0x2a2420, 0x4a3a2a, 'kabuto_m', 0x3a2e24, 'azai', 0x9c7453, 38, [1.0, 1.05, 1.15, 1.15, 1.0, 1.1], 0.5],
  // 長島・越前・岩村（天正二〜三年）
  // 公記巻七で北畠茶筅に従い船で参陣する鳥屋野尾。諱・年齢・容貌は断定せず共通部品で復元。
  ['鳥屋野尾', 0x1c1a1a, 0x5a4630, 'kabuto_m', 0, 'none', 0xa87f5c, 40, [1, 1, 1, 1, 1, 1], 0.3],
  // 公記巻七の田丸。諱・年齢・容貌は未詳で、顔は共通部品による復元。
  ['田丸', 0x1c1a1a, 0x5a4630, 'kabuto_m', 0, 'none', 0xa87f5c, 40, [1, 1, 1, 1, 1, 1], 0.3],
  // 公記巻七で北畠茶筅に従い大船で参陣する三将。諱・年齢・容貌は未詳で共通部品による復元。
  ['大東', 0x1c1a1a, 0x5a4630, 'kabuto_m', 0, 'none', 0xa87f5c, 40, [1, 1, 1, 1, 1, 1], 0.3],
  ['小作', 0x1c1a1a, 0x5a4630, 'kabuto_m', 0, 'none', 0xa87f5c, 40, [1, 1, 1, 1, 1, 1], 0.3],
  ['坂奈井', 0x1c1a1a, 0x5a4630, 'kabuto_m', 0, 'none', 0xa87f5c, 40, [1, 1, 1, 1, 1, 1], 0.3],
  // 公記巻七の安宅船の将。水野下野守とは分け、諱・年齢・容貌は断定せず共通部品で復元する。
  ['水野監物', 0x1c1a1a, 0x5a4630, 'kabuto_m', 0, 'none', 0xa87f5c, 40, [1, 1, 1, 1, 1, 1], 0.3],
  // 公記巻七の一江口御伴衆。通称を使い、年齢・容貌は共通部品による復元とする。
  ['津田半左衛門', 0x1c1a1a, 0x5a4630, 'kabuto_m', 0, 'none', 0xa87f5c, 40, [1, 1, 1, 1, 1, 1], 0.3],
  ['津田又十郎', 0x1c1a1a, 0x5a4630, 'kabuto_m', 0, 'none', 0xa87f5c, 40, [1, 1, 1, 1, 1, 1], 0.3],
  ['津田市介', 0x1c1a1a, 0x5a4630, 'kabuto_m', 0, 'none', 0xa87f5c, 40, [1, 1, 1, 1, 1, 1], 0.3],
  // 公記巻七の一江口御伴衆・篠橋攻め衆。諱・年齢・容貌は未詳で、共通部品による復元。
  ['津田孫十郎', 0x1c1a1a, 0x5a4630, 'kabuto_m', 0, 'none', 0xa87f5c, 40, [1, 1, 1, 1, 1, 1], 0.3],
  // 公記巻七の一江口御伴衆。諱・年齢・容貌は断定せず、共通部品で復元する。
  ['市橋伝左衛門', 0x1c1a1a, 0x5a4630, 'kabuto_m', 0, 'none', 0xa87f5c, 40, [1, 1, 1, 1, 1, 1], 0.3],
  ['塚本小大膳', 0x1c1a1a, 0x5a4630, 'kabuto_m', 0, 'none', 0xa87f5c, 40, [1, 1, 1, 1, 1, 1], 0.3],
  // 公記巻七の一江口御伴衆。通称を用い、年齢・容貌は共通の侍の部品による復元。
  ['関小十郎衛門', 0x1c1a1a, 0x5a4630, 'kabuto_m', 0, 'none', 0xa87f5c, 40, [1, 1, 1, 1, 1, 1], 0.3],
  // 公記巻七の篠橋攻め衆。諱・年齢・容貌は断定せず、共通の侍の部品による復元。
  ['津田大隅守', 0x1c1a1a, 0x5a4630, 'kabuto_m', 0, 'none', 0xa87f5c, 40, [1, 1, 1, 1, 1, 1], 0.3],
  ['横井雅楽助', 0x1c1a1a, 0x5a4630, 'kabuto_m', 0, 'none', 0xa87f5c, 40, [1, 1, 1, 1, 1, 1], 0.3],
  // 公記巻七の一江口御伴衆。諱・年齢・容貌は断定せず、共通の侍の部品による復元。
  ['簗田左衛門太郎', 0x1c1a1a, 0x5a4630, 'kabuto_m', 0, 'none', 0xa87f5c, 40, [1, 1, 1, 1, 1, 1], 0.3],
  // 公記巻七の一江口御伴衆・長谷川與次。諱・年齢・容貌は断定せず共通部品で復元。
  // 別名簿の長谷川橋介の顔・南蛮兜・月の立物を流用しない。
  ['長谷川與次', 0x1c1a1a, 0x5a4630, 'kabuto_m', 0, 'none', 0xa87f5c, 40, [1, 1, 1, 1, 1, 1], 0.3],
  // 公記巻七の一江口御伴衆。諱・年齢・容貌は未詳で、既存の侍の部品による復元。
  ['山田三左衛門', 0x1c1a1a, 0x5a4630, 'kabuto_m', 0, 'none', 0xa87f5c, 40, [1, 1, 1, 1, 1, 1], 0.3],
  ['和田新介', 0x1c1a1a, 0x5a4630, 'kabuto_m', 0, 'none', 0xa87f5c, 40, [1, 1, 1, 1, 1, 1], 0.3],
  // 公記巻七の一江口御伴衆。諱・年齢・容貌は未詳で、共通部品による復元。
  ['中島豊後守', 0x1c1a1a, 0x5a4630, 'kabuto_m', 0, 'none', 0xa87f5c, 40, [1, 1, 1, 1, 1, 1], 0.3],
  // 公記巻七の賀鳥口の稲葉右京助。年齢・容貌は未詳で共通の侍の部品による復元。
  ['稲葉右京助', 0x1c1a1a, 0x5a4630, 'kabuto_m', 0, 'none', 0xa87f5c, 40, [1, 1, 1, 1, 1, 1], 0.3],
  // 長島の神部三七（信孝）は数え十七。顔と体格は共通部品での復元で、壮年の顔を流用しない。
  ['織田信孝', 0x1c1a1a, 0x3c5a8a, 'kabuto_m', 0, 'oda', 0xc4a07c, 16, [0.97, 0.9, 1, 1, 1, 1], 0],
  // 公記巻七の不破彦三。年齢・顔・体格は未詳で、共通の侍の部品による復元。
  ['不破彦三', 0x1c1a1a, 0x3c5a8a, 'kabuto_m', 0, 'oda', 0xa87f5c, 40, [1, 1, 1, 1, 1, 1], 0.3],
  // 公記の通称で示す。年齢・顔・体格は未詳で、当世の侍の復元案。
  ['浅井新八', 0x1c1a1a, 0x5a4630, 'kabuto_m', 0x2e3a42, 'oda', 0xa87f5c, 40, [1, 1, 1, 1, 1, 1], 0.3],
  // 公記巻七の飯沼勘平。年齢・顔・体格は未詳で、浅井新八と同じ復元の部品を共用する。
  ['飯沼勘平', 0x1c1a1a, 0x5a4630, 'kabuto_m', 0, 'oda', 0xa87f5c, 40, [1, 1, 1, 1, 1, 1], 0.3],
  // 公記巻七の早尾口先陣。諱・年齢・容貌は断定せず、共通の侍の部品で復元する。
  ['丸毛兵庫', 0x1c1a1a, 0x5a4630, 'kabuto_m', 0, 'none', 0xa87f5c, 40, [1, 1, 1, 1, 1, 1], 0.3],
  ['丸毛三郎兵衛', 0x1c1a1a, 0x5a4630, 'kabuto_m', 0, 'none', 0xa87f5c, 40, [1, 1, 1, 1, 1, 1], 0.3],
  ['下間頼旦', 0x2a2420, 0x5a4a3a, 'kabuto_m', 0x3a3430, 'none', 0xa87f5c, 42, [1.05, 1.15, 1.2, 1.2, 1.0, 1.15], 0.3],
  ['織田信広', 0x1c1a1a, 0x3c5a8a, 'kabuto_s', 0x6a1a14, 'oda', 0xb08664, 46, [1.02, 1.0, 1.15, 1.1, 1.1, 1.15], 0.55, { haoriMonCol: 0xc9a24a }],
  // 大滝寺の衆徒の大将（伝承・名は不明）：同じ天正三年の越前で一揆を率いた坊官（下間頼照）を手本に、黒い具足の上に白い法衣（袈裟）を羽織る僧形の将に推した（11/18 夜50-06）
  ['衆徒の大将', 0x2a2420, 0x6a5a40, 'kabuto_w', 0xd6cfbe, 'none', 0xa87f5c, 50, [1.02, 1.1, 1.25, 1.2, 1.05, 1.2], 0.5],
  ['下間頼照', 0x2a2420, 0x4a3a2a, 'kabuto_w', 0x3a3430, 'none', 0xb08664, 57, [0.98, 0.95, 1.3, 1.25, 1.15, 1.3], 0.4],
  ['杉浦玄任', 0x2a2420, 0x5a3a2a, 'kabuto_f', 0x3a2a1a, 'none', 0x9c7453, 50, [1.06, 1.25, 1.25, 1.3, 0.95, 1.2], 0.75],
  // 千石堀城（天正十三年 紀州征伐）の根来の将。肖像も具足も伝わらないので、同じ時代の根来の行人（僧兵）の姿＝黒い腹巻の上に白い法衣を羽織る僧形を、
  //   越前の衆徒の大将（下間頼照）と同じ型で推した（12/05 クラウド 紀州の持ち主・bot「名のある将なのに並の侍と同じ」）。杉之坊は津田監物の家で鉄砲の頭
  ['杉坊の頭', 0x1e1b18, 0x4a3a2a, 'kabuto_w', 0xd2cab6, 'none', 0x9c7453, 44, [1.04, 1.15, 1.25, 1.25, 1.0, 1.2], 0.6],
  ['大谷左大仁', 0x1e1b18, 0x6a2a1c, 'kabuto_f', 0xdcd4c2, 'none', 0xa87f5c, 52, [1.02, 1.05, 1.3, 1.25, 1.1, 1.25], 0.55, { cmd: 'bold' }],
  ['毛利長秀', 0x24221f, 0x2e3a52, 'kabuto_m', 0x2a2a3a, 'none', 0xa87f5c, 34, [1.0, 1.05, 1.1, 1.1, 1.0, 1.05], 0.4],
  ['秋山虎繁', 0x2a2420, 0x9a2e20, 'kabuto_g', 0x4a2a1c, 'takeda', 0x9c7453, 48, [1.06, 1.3, 1.3, 1.35, 0.9, 1.25], 0.85, { cmd: 'bold', haoriMonCol: 0xe6dfcf }],
  ['座光寺為清', 0x3a2622, 0x7a2a1c, 'kabuto_m', 0x3a2a22, 'takeda', 0xa87f5c, 40, [1.0, 1.05, 1.15, 1.15, 1.05, 1.1], 0.5],
  // 雑賀・手取川・信貴山（天正五年）
  ['土橋守重', 0x151312, 0x3a3a3a, 'kabuto_m', 0x2a2a2a, 'none', 0x8e6446, 45, [1.05, 1.2, 1.2, 1.25, 1.0, 1.2], 0.7],
  ['柿崎景家', 0x1c1a1a, 0x2a3a5a, 'kabuto_g', 0x2a2a3a, 'none', 0x9c7453, 64, [1.04, 1.25, 1.4, 1.4, 1.0, 1.35], 0.9, { cmd: 'bold' }],
  ['河田長親', 0x1c1a1a, 0x2a3a5a, 'kabuto_m', 0x2a2a3a, 'none', 0xc09a74, 34, [0.96, 0.9, 1.05, 1.05, 1.1, 1.05], 0.3],
  ['松永久通', 0x24221f, 0x6a3a1a, 'kabuto_w', 0x4a2a1a, 'none', 0xb88e6a, 34, [1.0, 0.95, 1.05, 1.1, 1.1, 1.05], 0.35],
  ['海老名友清', 0x24221f, 0x5a3a2a, 'kabuto_m', 0x3a2a1a, 'none', 0xa87f5c, 45, [1.04, 1.15, 1.2, 1.2, 1.0, 1.15], 0.6],
  // 木津川口・三木・有岡（天正六〜七年）
  ['九鬼嘉隆', 0x1c1a1a, 0x2a3a5a, 'kabuto_m', 0x1f2a44, 'none', 0x8e6446, 36, [1.06, 1.25, 1.2, 1.3, 0.95, 1.15], 0.6, { cmd: 'bold' }],
  ['村上元吉', 0x24221f, 0x6a2a1a, 'kabuto_f', 0x3a2a1a, 'none', 0x9c7453, 25, [1.0, 1.05, 1.05, 1.1, 1.0, 1.05], 0.25],
  ['乃美宗勝', 0x24221f, 0x4a3a2a, 'kabuto_w', 0x2a2622, 'none', 0x8e6446, 51, [1.02, 1.15, 1.3, 1.25, 1.0, 1.25], 0.7],
  ['児玉就英', 0x24221f, 0x3a4a3a, 'kabuto_m', 0x2e3a2a, 'none', 0xa87f5c, 34, [0.98, 1.0, 1.1, 1.1, 1.05, 1.05], 0.4],
  ['谷衛好', 0x24221f, 0x4a4a2a, 'kabuto_m', 0x3a3a2a, 'none', 0xa87f5c, 50, [1.0, 1.1, 1.25, 1.2, 1.05, 1.2], 0.65],
  ['別所吉親', 0x2a2420, 0x5a2a1c, 'kabuto_g', 0x3a2a1a, 'none', 0x9c7453, 45, [1.05, 1.2, 1.2, 1.3, 0.95, 1.2], 0.7, { cmd: 'bold' }],
  ['生石治家', 0x24221f, 0x3a4a3a, 'kabuto_f', 0x2e3a2a, 'none', 0xa87f5c, 40, [1.0, 1.05, 1.15, 1.15, 1.05, 1.1], 0.5],
  ['池田知正', 0x24221f, 0x2e3a52, 'kabuto_m', 0x2a2a3a, 'none', 0xc09a74, 24, [0.97, 0.9, 1.0, 1.0, 1.1, 1.0], 0.15],
  ['渡辺勘大夫', 0x2a2420, 0x5a4630, 'kabuto_w', 0x3a2e24, 'none', 0x9c7453, 40, [1.04, 1.15, 1.15, 1.2, 1.0, 1.15], 0.6],
  ['栗山善助', 0x24221f, 0x2a2a2a, 'kabuto_m', 0x2a2a2a, 'kuroda', 0x9c7453, 29, [1.0, 1.1, 1.1, 1.15, 1.0, 1.1], 0.4],
  // 伊賀・鳥取・高遠・田野（天正九〜十年）
  ['蒲生氏郷', 0x1c1a1a, 0x2a2a2a, 'kabuto_b', 0x3a2a4a, 'none', 0xc09a74, 25, [0.96, 0.9, 1.0, 1.05, 1.1, 1.0], 0.15],
  ['百地丹波', 0x2a2622, 0x3a3a3a, 'kabuto_m', 0x2a2a2a, 'none', 0x8e6446, 50, [0.96, 1.05, 1.35, 1.3, 1.1, 1.35], 0.5],
  ['滝野吉政', 0x2a2622, 0x4a3a2a, 'kabuto_w', 0x2a2622, 'none', 0x9c7453, 40, [1.0, 1.1, 1.15, 1.15, 1.0, 1.15], 0.45],
  ['奈佐日本之介', 0x24221f, 0x2a3a5a, 'kabuto_f', 0x1f2a44, 'none', 0x8e6446, 40, [1.06, 1.25, 1.2, 1.3, 0.95, 1.15], 0.8, { cmd: 'bold' }],
  ['森下道誉', 0x24221f, 0x4a3a2a, 'kabuto_m', 0x3a2e24, 'none', 0xa87f5c, 55, [0.98, 1.0, 1.3, 1.2, 1.1, 1.3], 0.55],
  ['森長可', 0x1c1a1a, 0x2a2a2a, 'kabuto_s', 0x1a1a1a, 'tsuru', 0xb08664, 24, [1.02, 1.1, 1.05, 1.25, 1.0, 1.1], 0.2, { cmd: 'bold', haoriMonCol: 0xe6dfcf }],
  ['団忠正', 0x24221f, 0x3c5a8a, 'kabuto_m', 0x2a2a3a, 'none', 0xb88e6a, 26, [0.98, 0.95, 1.0, 1.05, 1.05, 1.0], 0.2],
  ['小山田昌行', 0x3a2622, 0x9a2e20, 'kabuto_m', 0x3a2a22, 'takeda', 0xa87f5c, 42, [1.02, 1.1, 1.2, 1.2, 1.0, 1.15], 0.6, { haoriMonCol: 0xe6dfcf }],
  ['諏訪勝右衛門', 0x2a2420, 0x7a2a1c, 'kabuto_w', 0x3a2a22, 'takeda', 0x9c7453, 40, [1.0, 1.05, 1.15, 1.15, 1.05, 1.1], 0.5],
  ['武田信勝', 0x1c1a1a, 0xa8281c, 'kabuto_m', 0x1f2a44, 'takeda', 0xc4a07c, 15, [0.92, 0.75, 0.9, 0.9, 1.05, 0.95], 0, { haoriMonCol: 0xc9a24a }],
  ['小宮山友晴', 0x3a2622, 0x7a2a1c, 'kabuto_m', 0x2a2622, 'takeda', 0xa87f5c, 40, [1.02, 1.15, 1.2, 1.25, 1.0, 1.15], 0.6],
  // 本能寺（天正十年六月）
  // 11/21 K365：森の三兄弟の紋を織田の木瓜から森家の鶴丸に、金森長則を無紋から金森の裏梅鉢に（家の紋。docs/evidence_now/kamon_1120）
  ['斎藤利三', 0x1c1a1a, 0x2e3a52, 'kabuto_g', 0x2a2a3a, 'akechi', 0xa87f5c, 48, [1.04, 1.2, 1.3, 1.35, 0.95, 1.25], 0.7, { cmd: 'bold' }],
  ['森蘭丸', 0x24221f, 0x3c5a8a, 'none', 0x2a2622, 'tsuru', 0xc4a07c, 17, [0.94, 0.82, 0.95, 0.95, 1.1, 1.0], 0, { haoriMonCol: 0xc9a24a }],
  ['森坊丸', 0x24221f, 0x3c5a8a, 'none', 0x2a2622, 'tsuru', 0xc4a07c, 16, [0.93, 0.8, 0.93, 0.93, 1.1, 1.0], 0, { haoriMonCol: 0xc9a24a }],
  ['森力丸', 0x24221f, 0x3c5a8a, 'none', 0x2a2622, 'tsuru', 0xc4a07c, 15, [0.92, 0.78, 0.92, 0.92, 1.1, 1.0], 0, { haoriMonCol: 0xc9a24a }],
  ['明智秀満', 0x1c1a1a, 0x3a3a52, 'kabuto_w', 0x2e3a4a, 'akechi', 0xb88e6a, 46, [0.98, 0.95, 1.15, 1.15, 1.1, 1.15], 0.45, { cmd: 'calm' }],
  ['安田国継', 0x24221f, 0x4a4a5a, 'kabuto_m', 0x2a2a32, 'akechi', 0x9c7453, 33, [1.04, 1.2, 1.15, 1.25, 1.0, 1.1], 0.55],
  ['安田作兵衛', 0x24221f, 0x4a4a5a, 'kabuto_m', 0x2a2a32, 'akechi', 0x9c7453, 33, [1.04, 1.2, 1.15, 1.25, 1.0, 1.1], 0.55],   // 安田国継の通り名（寺では作兵衛で名乗る）
  // 11/19 持ち主 クラウド（歴史好き bot「名のある武将なのに、顔も装束も並の侍と同じ」×5）：明智の一門衆と寺・御所の近習を人ごとに。
  //   年は出所の確かな人だけ史料の頃（光忠・茂朝は四十代・藤田行政は年長の家老）。小倉松寿・湯浅甚介は寝所から出た小姓・馬廻なので兜無し。
  //   金森長則（長近の嫡男）は二条御所で討死、若い。顔と年の組み合わせは推した物（docs/fujin/honnoji.md の備の並びはそのまま）。
  ['明智光忠', 0x1c1a1a, 0x2e3a5a, 'kabuto_w', 0x283448, 'akechi', 0xb08664, 42, [1.0, 1.05, 1.15, 1.2, 1.05, 1.1], 0.5, { cmd: 'bold' }],
  ['藤田伝五', 0x221e1c, 0x3a3a4a, 'kabuto_m', 0x2a2a32, 'akechi', 0x9c7453, 54, [1.02, 1.15, 1.3, 1.25, 1.0, 1.3], 0.75, { cmd: 'calm' }],
  ['溝尾茂朝', 0x24221f, 0x34405a, 'kabuto_m', 0x2a3040, 'akechi', 0xa87f5c, 44, [0.98, 1.0, 1.2, 1.15, 1.1, 1.15], 0.55],
  ['小倉松寿', 0x24221f, 0x3c5a8a, 'none', 0x34302a, 'oda', 0xc09a74, 19, [0.95, 0.85, 0.96, 0.98, 1.05, 1.0], 0, { haoriMonCol: 0xc9a24a }],
  ['湯浅直宗', 0x24221f, 0x4a4a3a, 'none', 0x3a3428, 'oda', 0x9c7453, 32, [1.03, 1.15, 1.1, 1.2, 1.0, 1.1], 0.45],
  ['金森長則', 0x1c1a1a, 0x5a4a2a, 'kabuto_m', 0x3a3022, 'kanamori', 0xc4a07c, 22, [0.96, 0.9, 1.0, 1.05, 1.1, 1.0], 0.1],
  // 本陣にいる敵の大将（陣の大将も、その人の顔と装束で）
  ['鈴木孫一', 0x151312, 0x2a2a2a, 'kabuto_f', 0x1a1a1a, 'none', 0x8e6446, 40, [1.04, 1.2, 1.2, 1.3, 0.95, 1.2], 0.7, { cmd: 'bold' }],
  ['荒木久左衛門', 0x24221f, 0x2e3a52, 'kabuto_m', 0x2a2a3a, 'none', 0xc09a74, 24, [0.97, 0.9, 1.0, 1.0, 1.1, 1.0], 0.15],
  ['六角義賢', 0x1c1a1a, 0x3a5a3a, 'kabuto_w', 0x2e3a2a, 'none', 0xb88e6a, 47, [1.02, 1.0, 1.2, 1.15, 1.1, 1.2], 0.6, { cmd: 'calm' }],
  ['朝倉義景', 0x1c1a1a, 0x3a5a3a, 'kabuto_w', 0x3a4a2a, 'asakura', 0xc4a07c, 37, [1.06, 0.9, 1.0, 1.0, 1.1, 1.05], 0.3, { cmd: 'calm', haoriMonCol: 0xe6dfcf, lord: true }],
  ['本願寺顕如', 0x2a2420, 0x6a2a5a, 'kabuto_m', 0x4a2a4a, 'none', 0xc4a07c, 33, [1.04, 0.95, 1.0, 1.05, 1.05, 1.05], 0, { cmd: 'calm', hair: 0x2a2622, lord: true }],
  ['松永久秀', 0x1c1a1a, 0x6a3a1a, 'kabuto_w', 0x4a2a1a, 'none', 0xb08664, 67, [0.95, 0.9, 1.4, 1.3, 1.2, 1.35], 0.6, { cmd: 'calm', lord: true }],
  ['武田信玄', 0x3a2622, 0xa8281c, 'kabuto_suwa', 0x7a1a12, 'takeda', 0xb08664, 51, [1.1, 1.2, 1.1, 1.3, 1.0, 1.2], 0.95, { cmd: 'calm', haoriMonCol: 0xc9a24a, lord: true }],
  ['上杉謙信', 0x1c1a1a, 0x703d78, 'kabuto', 0x9e241b, 'none', 0xb88e6a, 47, [1.02, 1.05, 1.2, 1.25, 1.1, 1.2], 0.4, { cmd: 'calm', lord: true, hatFix: 1 }],
  ['吉川経家', 0x24221f, 0x3a4a3a, 'kabuto_m', 0x2e3a2a, 'none', 0xb08664, 34, [0.98, 1.0, 1.1, 1.15, 1.05, 1.1], 0.4, { cmd: 'calm' }],
  ['別所長治', 0x24221f, 0x5a2a1c, 'kabuto_w', 0x3a2a1a, 'none', 0xc09a74, 22, [0.96, 0.85, 0.95, 1.0, 1.1, 1.0], 0.05],
  ['羽柴秀長', 0x2a2420, 0x9a7a3a, 'kabuto_m', 0x6a4a1c, 'toyotomi', 0x9c7453, 39, [1.02, 1.0, 1.1, 1.05, 1.0, 1.05], 0.35, { cmd: 'calm', haoriMonCol: 0xe6dfcf }],
  ['織田信雄', 0x1c1a1a, 0x3c5a8a, 'kabuto_s', 0x5a1a14, 'oda', 0xc4a07c, 23, [0.97, 0.85, 0.95, 0.95, 1.1, 1.0], 0.1, { haoriMonCol: 0xc9a24a }],
  ['荒木村重', 0x24221f, 0x2e3a52, 'kabuto_g', 0x2a2a3a, 'none', 0xa87f5c, 44, [1.08, 1.2, 1.2, 1.25, 1.0, 1.15], 0.6],
]) {
  if (GENERALS[nm]) continue;
  const { hair, ...rest } = x || {};
  GENERALS[nm] = { armor, lace, hat, haori, horo: 0, mon, skin, ...rest, face: famFace(age, shape, b, hair) };
}
// 地図の城主・城代と、史実の参戦表の人も同じ具足の入口を使う。
// 能力と既存の顔は保ち、未登録の人だけ名簿の生年・髭から顔を作る。
// 姉川の頃の秀吉（木下秀吉）は、若い頃の木下藤吉郎と同じ顔と姿。
if (GENERALS['木下藤吉郎'] && !GENERALS['木下秀吉']) GENERALS['木下秀吉'] = GENERALS['木下藤吉郎'];
// 根白坂の名乗りでも義弘本人の顔と、同じ復元具足を使う。
GENERALS['島津義珍'] = GENERALS['島津義弘'];
// K717（11/26 kaito 島津編「第1戦の若い義弘と第15戦の老いた義弘の見た目を変える」）：名を「島津 義弘」（間に空白）と書くと、名の前の語を外して引く規則で '義弘' の顔（十九の若さ・黒髪・薄い髭）になる。書かない時の '島津義弘' は今まで通り老いた顔
{ const o = GENERALS['島津義弘']; GENERALS['義弘'] = { ...o, face: { ...o.face, gaunt: 0.25, t: 0, hair: 0x15110d, age: 19, beard: { mus: 0.18, musW: 0.7, droop: 0.2, goat: 0, goatW: 0.6, side: 0, stub: 0.45 } } }; }
for (const [nm, armor] of Object.entries(KACCHU)) {
  if (!GENERALS[nm]) {
    // 顔の形は名で揺らす（同じ顔の使い回しに見せない。10/31 bushou_core）。年は名簿の生年と出る戦の年から、無ければ「戦国大名」の生年
    const data = BUSHO[nm], rAge = rosterAge(nm, data?.[1]);
    const age = rAge ?? (data?.[1] ? Math.max(18, Math.min(70, 1575 - data[1])) : 30 + Math.round(nameAge(nm) * 20));
    const f = rosterFaceShape(nm, age);
    const beard = data ? Math.min(1, Number((data[8] || 'k1').slice(1)) / 3 * 0.7 + f.beard * 0.3) : f.beard;
    const skin = SKIN_TONES_N[Math.floor(nameAge(nm + '肌') * SKIN_TONES_N.length)];
    GENERALS[nm] = { skin, horo: 0, face: famFace(age, f.shape, beard) };
  }
  Object.assign(GENERALS[nm], armor);
}
// K1926（12/31・長の頼み「足した人の顔が皆同じ造り」）：会話に並ぶ人のうち八人は、名簿に無い人の年を 1575 年で数えていたので十五歳の仮の顔だった
//   （大野治長・治房・毛利勝永・長宗我部盛親・木村重成・明石全登ほか。1615 年は 22〜46 歳）。年を戦の年に直し、輪郭・肌・髭・眉を今ある顔の値の中で一人ずつ分ける。
//   own：名の揺らぎ（humans_face_materials.js nameStyle）で上書きしない・hada：肌の明るさと色み。図鑑の手がかり（zukan_people.js）に合わせた見分けの造形で、実際の容貌の再現ではない。?k1926kao=0 で前
if (typeof location === 'undefined' || !/[?&]k1926kao=0(&|$)/.test(location.search)) {
  const B = (mus, musW, musH, droop, goat, goatW, side, stub) => ({ mus, musW, musH, droop, goat, goatW, side, stub });
  // [年, 幅, えら, 顎, 頬骨, こけ, 眉, 鼻, 鼻幅, 眉の太さ, 眉の傾き, 髪, 肌, 髭]
  for (const [nm, age, w, jaw, chin, cheek, gaunt, brow, nose, nw, browT, browSlope, hair, hada, beard] of [
    ['大野治長', 46, 1.12, 0.8, 0.9, 0.9, 0, 0.9, 0.9, 1.1, 0.9, -0.1, 0x2a2622, [1.08, 1.0, 0.94], B(0.85, 0.75, 0.6, 0.15, 0, 0.6, 0, 0.4)],
    ['真田信繁', 48, 0.88, 0.95, 1.4, 1.5, 1.2, 1.2, 1.2, 0.95, 1.1, 0.06, 0x3a3632, [0.94, 0.84, 0.74], B(0.75, 0.85, 0.7, 0.5, 0.95, 0.7, 0.1, 0.9)],
    ['後藤又兵衛', 55, 1.1, 1.6, 1.2, 1.4, 0.8, 1.5, 0.95, 1.3, 1.7, 0.08, 0x6a665e, [0.86, 0.74, 0.62], B(1, 1.1, 1.3, 0.8, 1, 1.2, 0.9, 1.3)],
    ['毛利勝永', 37, 0.9, 1.35, 1.25, 1.2, 0.5, 1.3, 1.05, 1.05, 1.6, 0.12, 0x15110d, [0.98, 0.86, 0.76], B(0.75, 0.9, 0.6, 0.12, 0, 0.6, 0, 1.1)],
    ['長宗我部盛親', 40, 1.14, 1.7, 1.0, 1.2, 0.2, 1.4, 1.0, 1.3, 1.7, -0.02, 0x15110d, [0.84, 0.7, 0.58], B(1, 1, 1.1, 0.5, 1, 1.15, 0.35, 1.25)],
    ['木村重成', 22, 0.86, 0.6, 1.1, 0.9, 0, 0.8, 1.25, 0.8, 0.7, 0.02, 0x15110d, [1.16, 1.06, 0.98], B(0, 0.5, 0.5, 0.2, 0, 0.5, 0, 0.05)],
    ['大野治房', 41, 1.04, 1.4, 0.85, 1.1, 0.3, 1.3, 0.9, 1.25, 1.5, 0.1, 0x15110d, [0.92, 0.8, 0.7], B(0.45, 0.7, 0.6, 0.2, 0.9, 1.0, 0.5, 1.2)],
    ['明石全登', 47, 0.9, 0.85, 1.5, 1.3, 0.9, 1.0, 1.25, 0.85, 0.9, -0.08, 0x4a4640, [1.02, 0.93, 0.84], B(0.7, 0.7, 0.6, 0.6, 0.9, 0.55, 0, 0.6)],
    ['前田利家', 36, 0.96, 1.15, 1.2, 1.25, 0.5, 1.2, 1.15, 1.0, 1.2, 0.09, 0x2a2622, [1.0, 0.88, 0.78], B(0.9, 0.95, 0.75, 0.05, 0.25, 0.5, 0, 0.9)],
  ]) if (GENERALS[nm]) GENERALS[nm].face = { ...GENERALS[nm].face, age, t: age >= 55 ? 7 : age >= 45 ? 5 : age >= 35 ? 3 : 0, w, jaw, chin, cheek, gaunt, brow, nose, nw, browT, browSlope, hair, hada, beard, own: 1 };
}
// 戸次川の新納大膳亮は新納忠元（大膳亮）。名簿の顔を同じ人として使う（名の並び違いで並の侍にしない）。
if (GENERALS['新納忠元'] && !GENERALS['新納大膳亮']) GENERALS['新納大膳亮'] = GENERALS['新納忠元'];
// 名簿の人の馬の毛色（units_model.js の COATS の名）。分からない人は名で決める（在来馬の出やすさの幅）
for (const nm of Object.keys(GENERALS)) if (rosterOf(nm) && !GENERALS[nm].coat) GENERALS[nm].coat = rosterCoat(nm);
// 馬具の色（名のある武将）：家の色。書いていない武将は、陣羽織・威の色から
for (const [nm, g] of Object.entries(GENERALS)) {
  if (!g.tack) g.tack = ({ '山県昌景': 0x8e2218, '武田勝頼': 0xa8281c, '徳川家康': 0x2a2420, '大久保忠世': 0x262c3a, '酒井忠次': 0x3a2a1c, '奥平信昌': 0x2a2420 })[nm] ?? new THREE.Color(g.lace).multiplyScalar(0.8).getHex();
}
// K718④（11/26 kaito 伊達編「少年の政宗（相馬）→老いた政宗（道明寺）の見た目の変化」）：前は政宗の顔が名簿の年の中ほどが取れず、どの戦でも十五の顔に
//   口髭と顎鬚が付いていた。戦の年で顔を三つに分ける（kacchu_era.js の eraFace）。具足・兜・馬・旗は同じ物を写し、顔の年と髭と髪だけを替える。
//   若（天正十三年まで・十七〜十八）＝髭の無い細い頬の少年。壮（摺上原〜関ヶ原・二十一〜三十三）＝細い口髭。老（大坂の陣・四十八）＝こけた頬・胡麻塩の髪・口髭と顎鬚。
//   肖像（仙台市博物館の政宗像は晩年の口髭と顎鬚）に寄せた見分けの造形で、実際の容貌の再現ではない。
{ const o = GENERALS['伊達政宗'], F = o.face;
  GENERALS['伊達政宗'] = { ...o, face: { ...F, age: 27, t: 3, gaunt: 0.4, beard: { mus: 0.55, musW: 0.85, musH: 0.75, droop: 0.3, goat: 0.12, goatW: 0.6, side: 0, stub: 0.75 } } };
  GENERALS['伊達政宗|若'] = { ...o, face: { ...F, age: 17, t: 0, gaunt: 0.1, cheek: 1.12, jaw: 0.9, hair: 0x15110d, beard: { mus: 0, musW: 0.5, musH: 0.5, droop: 0.2, goat: 0, goatW: 0.5, side: 0, stub: 0.3 } } };
  GENERALS['伊達政宗|老'] = { ...o, face: { ...F, age: 48, t: 6, gaunt: 0.85, cheek: 1.34, hair: 0x4a4640, beard: { mus: 0.85, musW: 0.95, musH: 1.0, droop: 0.55, goat: 0.7, goatW: 0.85, side: 0.25, stub: 1.05 } } };
  KACCHU['伊達政宗|若'] = KACCHU['伊達政宗|老'] = KACCHU['伊達政宗']; }
// 12/08 kaito 12/04「長篠（1575）の羽柴秀吉が豊臣の甲冑と旗」：本能寺より前の秀吉は織田家の部将・羽柴筑前守。紋と旗は主家の織田木瓜（units.js が戦の年 1582 より前で引く）
if (GENERALS['羽柴秀吉']) GENERALS['羽柴秀吉|若'] = { ...GENERALS['羽柴秀吉'], mon: 'oda', flag: 'oda', haori: 0x5a3a1c };
// 肌の色：色白・ふつう・日焼け・よく焼けた
export const SKIN_TONES = [0xb58c68, 0xa87f5c, 0xc09a74, 0x9c7453, 0x8e6446, 0xb08664];

// cloth：足軽の鎧下と袴の色の幅（六通り）・busho：侍大将の甲冑・haori：陣羽織
// 赤備え以外の具足は黒漆・鉄錆を基調にする。威糸と衣の幅は遊び用で、家中全員の揃いとはしない
// 家ごとの兵の強さ（命と打撃の倍率）。尾張・今川・六角は弱兵、武田・上杉・島津・一向衆は強兵と言われた（kaito 11/7）。
// 名のある将・主人公・城壁などには掛けない。
// 11/17 kaito（K353②）「島津はめちゃくちゃ強いイメージ。武田・島津・上杉（徳川も）の兵は攻撃力が強い・体力がめっちゃある感じに。織田兵はちょっと弱くていい」
//   名の無い兵の命と打つ力に掛ける（units.js spawn）。前の値：oda 0.92・shimazu 1.15・uesugi 1.15・tokugawa 1.05・takeda 1.12・akazonae 1.15
export const HOUSE_POWER = {
  oda: 0.85, imagawa: 0.92, nobukatsu: 0.88, rokkaku: 0.9, saito: 1.0, mori: 1.0, azai: 1.0, asakura: 0.95,
  shimazu: 1.45, uesugi: 1.4, honganji: 1.08, ikko: 1.08, tokugawa: 1.2, takeda: 1.3, akazonae: 1.45,
  akechi: 1.25,   // 11/17 kaito（K352・本能寺）「敵は甲冑で守りが強い・味方は甲冑が無い・敵がすぐ壊滅する」：本能寺の act bot が明智勢を百九十人討った
};
export const FACTION = {
  oda: { armor: 0x24221f, lace: 0x5a4630, lace2: 0x4a3a2a, lace3: 0x5a4a3a, flag: 'oda',
    cloth: [0x1f1e1f, 0x33302a, 0x33302a, 0x2b2622, 0x3a3024, 0x2e2a26], busho: 0x1c1a1a, haori: 0x6b1f18 },
  imagawa: { armor: 0x4e2922, lace: 0x9a3828, lace2: 0x607b3c, lace3: 0x8a4a30, hatColor: 0x6a3226, flag: 'imagawa',
    cloth: [0x3e2620, 0x3a3a26, 0x4a2c22, 0x34382a, 0x3a2e24, 0x2b2622], busho: 0x2e1c18, haori: 0x7a2a1c },
  // 稲生の信勝方（柴田・林）。同じ織田の家中なので、具足は織田に近く、威しを茶に寄せて見分ける。色は推定
  nobukatsu: { armor: 0x2e2a24, lace: 0x6a4428, lace2: 0x5a3a24, lace3: 0x4a3a2a, flag: 'kari',
    cloth: [0x2b2622, 0x3a2e24, 0x34302a, 0x2e2a26, 0x3c3428, 0x2a2622], busho: 0x1c1a1a, haori: 0x4a3420 },
  // 箕作の六角衆。色は推定。今川の所属と紋を借りない。
  rokkaku: { armor: 0x33291f, lace: 0x5a4630, lace2: 0x3a5a3a, lace3: 0x4a3a2a, flag: 'rokkaku',
    cloth: [0x3a2e24, 0x2b2622, 0x34342e, 0x3a2e24, 0x3c3428, 0x2e3228], busho: 0x24221f, haori: 0x3a2e24 },
  // 所属を色だけに頼らせないための形の違い。揃いの装備は遊び用の補い。
  // 織田の筒胴・首布に対し、斎藤は袖付きの胴・首布なし・細長い撫子の指物。
  saito: { armor: 0x35382c, lace: 0x6b6a4a, lace2: 0x5a5a3a, lace3: 0x7a6a4a, flag: 'saito', doStyle: 'sugake', sode: true, kasaDrape: false, flagShape: 1,
    cloth: [0x34342e, 0x3a2e24, 0x2e3228, 0x2b2622, 0x3c3428, 0x3a2e24], busho: 0x22241e, haori: 0x3a4632 },
  mori: { armor: 0x2c3330, lace: 0x4a6a62, lace2: 0x3a5a52, lace3: 0x6a5a3a, flag: 'mori',
    cloth: [0x2e2a26, 0x3a3228, 0x2e2e26, 0x2b2622, 0x34382c, 0x2e2a26], busho: 0x1e2624, haori: 0x4a3a2a },
  azai: { armor: 0x2e2a26, lace: 0x3c5a48, lace2: 0x5a4630, lace3: 0x4a3a2a, flag: 'azai',
    cloth: [0x2b2622, 0x3a2e24, 0x3a2e24, 0x34342e, 0x2e3228, 0x3c3428], busho: 0x1c1a1a, haori: 0x3a4a3a },
  asakura: { armor: 0x33291f, lace: 0x7a5a2a, lace2: 0x3a5a3a, lace3: 0x4a3a2a, flag: 'asakura',
    cloth: [0x3a2e24, 0x2b2622, 0x34342e, 0x3a2e24, 0x3c3428, 0x2e3228], busho: 0x24221f, haori: 0x4a3a1a },
  // 島津（丸に十字。豊臣編の戸次川・根白坂）：黒い具足に黒と茶の威
  shimazu: { armor: 0x1c1a1a, lace: 0x2a2a2a, lace2: 0x4a3a2a, lace3: 0x3a2e24, flag: 'shimazu',
    cloth: [0x2b2622, 0x2e2a26, 0x3a2e24, 0x2b2622, 0x34342e, 0x2e2a26], busho: 0x1c1a1a, haori: 0x2a2a2a },
  // 伊達家編（H3・11/24）：伊達は黒漆の具足（仙台市博物館の黒漆五枚胴の家風＝C）に紺の威、竪三引両。蘆名は茶の小札に萌黄の威（推）、丸に三つ引両
  date: { armor: 0x1c1a18, lace: 0x2a3450, lace2: 0x24304a, lace3: 0x3a2e24, flag: 'date',
    cloth: [0x22242a, 0x2b2622, 0x2e2a26, 0x24262c, 0x34342e, 0x2b2622], busho: 0x161616, haori: 0x2a3450 },
  ashina: { armor: 0x4a3a2c, lace: 0x5a6a3a, lace2: 0x4a5a30, lace3: 0x4a3a2a, flag: 'ashina',
    cloth: [0x3a2e24, 0x34342e, 0x3c3428, 0x2b2622, 0x3a2e24, 0x2e3228], busho: 0x2a2622, haori: 0x4a5a30 },
  // 長宗我部家編（H3・11/24 Sanae）：一領具足＝田から来た半農半兵。煤けた茶の具足に褪せた紺と柿渋の威（推・南国市の解説 C の一領具足像）、七つ片喰。三好は茶の小札に萌黄（推）、三階菱に五つ釘抜
  chosokabe: { armor: 0x2a2622, lace: 0x2e3a4e, lace2: 0x6a4a2e, lace3: 0x3a2e24, flag: 'chosokabe',
    cloth: [0x3a2e24, 0x2b2622, 0x34342e, 0x4a3a2a, 0x2e2a26, 0x3c3428], busho: 0x1e1c1a, haori: 0x2e3a4e },
  miyoshi: { armor: 0x3a3226, lace: 0x5a6a3a, lace2: 0x4a3a2a, lace3: 0x4a4a3a, flag: 'miyoshi',
    cloth: [0x3a2e24, 0x34342e, 0x2e3228, 0x2b2622, 0x3c3428, 0x3a2e24], busho: 0x24221f, haori: 0x4a5a30 },
  uesugi: { armor: 0x24221f, lace: 0x4a3a2a, lace2: 0x5a4630, lace3: 0x4a4a3a, flag: 'uesugi',
    cloth: [0x3a2e24, 0x2b2622, 0x34342e, 0x3a2e24, 0x2b2622, 0x2e2a26], busho: 0x1c1a1a, haori: 0x4a3a2a },
  honganji: { armor: 0x3a342c, lace: 0x5a5040, lace2: 0x4a3a2a, lace3: 0x4a3a2a, flag: 'sagarifuji',
    cloth: [0x4a4236, 0x3a342c, 0x2b2622, 0x34342e, 0x3a2e24, 0x3a2e24], busho: 0x2a2622, haori: 0x4a4236 },
  ikko: { armor: 0x3a342c, lace: 0x5a5040, lace2: 0x4a3a2a, lace3: 0x4a3a2a, flag: 'namu',
    cloth: [0x4a4236, 0x3a342c, 0x2b2622, 0x34342e, 0x3a2e24, 0x3a2e24], busho: 0x2a2622, haori: 0x4a4236 },
  // 長篠：徳川は黒い小札に茶と紺の威し、武田は赤みの小札に朱の威し、山県の赤備えは全身朱
  tokugawa: { armor: 0x24221f, lace: 0x5a4630, lace2: 0x4a3a2a, lace3: 0x4a3a2a, flag: 'tokugawa',
    cloth: [0x3a2e24, 0x2b2622, 0x2e2a26, 0x3a2e24, 0x2b2622, 0x34342e], busho: 0x1c1a1a, haori: 0x6a5424 },
  takeda: { armor: 0x502b24, lace: 0xb33b29, lace2: 0x9a2e20, lace3: 0x7a2a1c, hat: 'jingasa_n', hatColor: 0x6a281e, flag: 'takeda',
    cloth: [0x3a2622, 0x2b2622, 0x442a22, 0x34342e, 0x3a2e24, 0x3a2e24], busho: 0x2a1a18, haori: 0x7a1c14 },
  akazonae: { armor: 0x8e1f16, lace: 0xb8342a, lace2: 0xa02a20, lace3: 0x7a1e16, hat: 'jingasa_n', hatColor: 0x8e1f16, flag: 'akazonae',
    cloth: [0x4a1e18, 0x3a2220, 0x552218, 0x3a2622, 0x4a1e18, 0x2b2622], busho: 0x8e1f16, haori: 0x8e1f16 },
};
// 11/3 kaito AV5「豊臣・徳川の戦に織田の旗の敵が出る」：表に無い家（豊臣・石田・宇喜多・真田・井伊…）は織田に落ちていた。
//   具足は黒の揃い（徳川と同じ）に、旗だけその家の紋。真田・井伊は史実の赤備え
for (const k of ['toyotomi', 'ishida', 'ukita', 'konishi', 'otani', 'kobayakawa', 'chosokabe', 'hojo', 'satake', 'date', 'maeda', 'todo', 'kuroda', 'hosokawa', 'fukushima', 'honda', 'sakai', 'ikeda', 'kato', 'hachisuka', 'asano', 'gamo', 'mogami', 'sengoku', 'miyabe', 'kikkawa', 'echizen', 'matsudaira'])
  if (!FACTION[k]) FACTION[k] = { ...FACTION.tokugawa, flag: k };
for (const k of ['sanada', 'ii']) if (!FACTION[k]) FACTION[k] = { ...FACTION.akazonae, flag: k };
// 11/17 kaito K360③「戦が始まった瞬間に織田の旗が倒れる。そもそもなぜ織田の旗が出るのか分からない」：
//   表に無い家（明智・北畠・三好・松永・雑賀・別所・荒木・伊賀・延暦寺…）は、隊旗・指物・旗本の旗が織田（永楽銭）に落ちていた。
//   紋の絵がある家はその紋、無い家は紋無しの無地の旗にする（織田の旗にはしない）。寺と一揆の衆の具足は一向宗と同じ。
for (const k of ['akechi', 'kitabatake', 'miyoshi', 'narita', 'matsunaga', 'bessho', 'araki', 'akizuki', 'enemy'])
  if (!FACTION[k]) FACTION[k] = { ...FACTION.tokugawa, flag: k };
for (const k of ['saika', 'iga', 'enryakuji', 'yatagarasu']) if (!FACTION[k]) FACTION[k] = { ...FACTION.ikko, flag: k };
