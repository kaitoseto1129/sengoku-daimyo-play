// 名のある武将の具足を戦の年で替える（出所は docs/bushou_look_1102.md）。
// 伝来品が作られた年より前の戦では、その品の立物・胴を着せない。形は今ある立物と胴の作りを使い回す（新しい形・材質は作らない）。
import { KACCHU } from './kacchu_data.js';

// [名, この年より前なら, 重ねる値]
const ERA = [
  // 歯朶具足（久能山東照宮）は関ヶ原（1600）以後。前の水牛脇立・朱の面頬は徳川美術館の熊毛植黒糸威具足を手本とする復元案。
  // docs/generals_look_1108/徳川家康.md。若い頃へ歯朶具足の素懸威・三段錣を持ち込まない。
  ['徳川家康', 1600, { crest: 'bull', plateDo: null, doStyle: 'hotoke', menpo: 0x9c2e21, sodeStyle: undefined, shikoroStyle: undefined, shikoroRows: undefined }],
];
const cache = new Map();
// 年の無い場（オンラインの戦・登用の札）で着せる、その人が一目で分かる一領の年（K586・docs/k586_armor_roster.md）。
// 筋書きの戦は年があるので、これまでどおり年で分ける。
const TOYO_YEAR = { 真田昌幸: 1600, 長宗我部元親: 1590, 大谷吉継: 1600 };   // 11/27 cloud-26（K586 S 20人の一枚）：吉継は立物が無く誰か分からなかった→関ヶ原の浅葱頭巾の姿（敦賀市立博物館の容斎屏風に寄せた既存の作り）  // K586 11/21 元親も登用・オンラインでは伝元親所用の突盔五枚胴に（クラウドさ）
// 年の無い場で、立物の伝えが無く S の中で誰か分からない人に、旗と同じ家紋の前立だけを据える（K586 11/22 クラウドか・復元案）。筋書きの戦は立物なしのまま。
const TOYO_LOOK = { 柴田勝家: { crest: 'shibata_kari' }, 武田勝頼: { crest: 'takeda_bishi' },
  // K586 家の型（11/27 cloud-26・docs/evidence_now/k586_s20/）：同じ家の N・R・SR を並べると前立なしの黒茶の具足が並び、誰か分からなかった人。
  //   所用の兜は確かめられない人ばかりなので、当世に広い形（online_look.js と同じ決め：鍬形に日輪・鳥毛・角・山鳥・三日月）から、同じ家の中で重ならない形を一つずつ（年の無い場だけ・筋書きの戦は変えない）
  佐久間信盛: { crest: 'kuwa_sun' }, 佐々成政: { crest: 'feather' }, 木下藤吉郎: { crest: 'horn' }, 金森長近: { crest: 'bull' }, 馬場信春: { crest: 'moon' },
  // K586 家の型の残り（11/27 cloud-08・18 の振り・docs/evidence_now/k586_house_08/）：上杉・徳川・毛利・島津の N・R・SR を八人ずつ並べ、
  //   前立が見えない人・同じ家で同じ形が並ぶ人に、26 と同じ当世に広い形から家の中で重ならない一つを（年の無い場だけ・筋書きの戦は変えない）
  //   山鳥（細川の尾羽）は正面から一本の細い線にしか見えない（18「金森の山鳥が細くて弱い」）ので、据えていた金森・色部・吉川広家は牛の角に（細川の山鳥の形は筋書きの戦のまま）
  斎藤朝信: { crest: 'feather' }, 色部勝長: { crest: 'bull' }, 直江景綱: { crest: 'kuwa_sun' },
  榊原康政: { crest: 'kuwa_sun' }, 酒井忠次: { crest: 'feather' }, 大久保忠世: { crest: 'moon' }, 平岩親吉: { crest: 'bull' }, 渡辺守綱: { crest: 'sun' },
  口羽通良: { crest: 'mori_kuwa_ken' }, 熊谷信直: { crest: 'horn' }, 児玉就忠: { crest: 'feather' }, 吉川広家: { crest: 'bull' },
  伊集院忠棟: { crest: 'shimazu_kuwa_ken' }, 島津忠恒: { crest: 'feather' },
};
// K718④ 顔の年：同じ人の顔を戦の年で分ける（units_data.js の GENERALS[名|若]・[名|老]）。具足・兜は同じ物（KACCHU も同じ物を指す）
const ERA_FACE = { 伊達政宗: (y) => y && y <= 1586 ? '伊達政宗|若' : y >= 1610 ? '伊達政宗|老' : '伊達政宗' };
// 12/31 別名の重なりを一人にまとめる（reports/busho_kacchu_1231.md）：戦の定義が別名で書いた人は、顔・具足・3D の具足（busho3d.js の鍵）を本名の一人に寄せる。?bcd=0 で前
const FACE_ALIAS = typeof location !== 'undefined' && /[?&]bcd=0(&|$)/.test(location.search) ? {} :
  { 藤吉郎: '木下藤吉郎', 新納大膳亮: '新納忠元', 安田作兵衛: '安田国継', 黒田孝高: '黒田官兵衛', 蒲生賦秀: '蒲生氏郷', 前田利光: '前田利常' };
export const eraFace = (name, year) => { const n = FACE_ALIAS[name] || name; return ERA_FACE[n] ? ERA_FACE[n](year) : n; };
export function eraKacchu(name, year) {
  if (!year && name && TOYO_LOOK[name] && KACCHU[name]) {
    const key = name + '|登用';
    if (!cache.has(key)) cache.set(key, { ...KACCHU[name], ...TOYO_LOOK[name] });
    return cache.get(key);
  }
  if (!year && name) year = TOYO_YEAR[name] || 0;
  if (!name || !year) return null;
  // 土佐神社の伝元親所用・黒漆突盔形兜と紺糸威胴取五枚胴による略復元。
  // 豊臣期だけで使い、織田編の姿は保つ。出所と補完：docs/generals_look_1108/長宗我部元親.md。
  if (name === '長宗我部元親' && year >= 1585 && year <= 1599 && KACCHU[name]) {
    const key = name + '|伝突盔五枚胴';
    if (!cache.has(key)) cache.set(key, { ...KACCHU[name],
      bowl: 'toppai', crest: 'chosokabe_katabami', hat: 'kabuto', hatFix: 1,  // K586 11/21 七つ片喰の前立（復元案・named_kacchu.js）
      armor: 0x1c1a1a, helm: 0x1c1a1a, lac: 'kuro', fuki: 'kuro',
      lace: 0x232c40, odo: 0x232c40, shikoroLace: 0x232c40, preserveLace: true,
      doStyle: 'okegawa', doOpening: 'gomai', plateDo: null,
      sodeStyle: 'kebiki', shikoroStyle: 'kebiki',
      kusazuriColor: 0x1c1a1a, kusazuriBands: Array(5).fill(0x232c40),
      menpo: 0, menpoScan: null, haori: 0, noHaori: true, horo: 0, fur: 0,
      mon: 'chosokabe', flag: 'chosokabe', uma: null,
      shinodare: false, fukigaeshiBadge: false, ref: '',
    });
    return cache.get(key);
  }
  // 林原美術館の伝恒興所用・黒塗黒糸威桶側胴具足。三戦の着用は未確認。
  // 山崎・小牧・長久手だけで使い、織田編の共通表・専用指定は保つ。
  // 出所と省略箇所：docs/generals_look_1108/池田恒興.md。
  if (name === '池田恒興' && year >= 1582 && year <= 1584 && KACCHU[name]) {
    const key = name + '|伝黒糸桶側';
    if (!cache.has(key)) cache.set(key, { ...KACCHU[name],
      bowl: 'zunari', crest: 'none', hat: 'kabuto', hatFix: 1,
      armor: 0x1c1a1a, helm: 0x1c1a1a, lac: 'kuro', fuki: 'kuro',
      lace: 0x1c1a1a, odo: 0x1c1a1a, shikoroLace: 0x1c1a1a,
      doStyle: 'okegawa', doOpening: 'nimai', plateDo: null,
      sodeStyle: 'sugake', shikoroStyle: 'sugake', shikoroRows: 5, fukigaeshiRows: 1,
      kusazuriCount: 7, kusazuriLaceRows: 5, kusazuriColor: 0x1c1a1a,
      kusazuriBands: Array(5).fill(0x1c1a1a),
      haori: 0, noHaori: true, menpo: 0, menpoScan: null, horo: 0, fur: 0,
      mon: 'ageha', flag: 'ageha', uma: null,
      shinodare: false, fukigaeshiBadge: false, ref: '',
    });
    return cache.get(key);
  }
  // 草野本家の伝秀長所用・金小札紫糸威二枚胴具足。所用の確定品ではない。
  // 兜内の札の天正十五年から採用し、それ以前は黒漆の当世具足で補う。
  // 織田編の共通表・専用指定は保つ。出所と補完：docs/generals_look_1108/豊臣秀長.md。
  if ((name === '羽柴秀長' || name === '豊臣秀長') && year >= 1582 && year <= 1591 && KACCHU[name]) {
    const late = year >= 1587, key = name + (late ? '|金小札紫糸' : '|羽柴期黒漆');
    const armor = late ? 0xb99a4d : 0x1c1a1a, lace = late ? 0x5a3a6a : 0x9a7a3a;
    if (!cache.has(key)) cache.set(key, { ...KACCHU[name],
      bowl: 'suji', crest: 'none', hat: 'kabuto', hatFix: 1,
      armor, helm: 0x1c1a1a, lac: 'kuro', fuki: 'kuro',
      lace, odo: lace, shikoroLace: lace, preserveLace: true,
      doStyle: late ? 'kebiki' : 'sugake', plateDo: null, doOpening: 'nimai',
      doKebiki: late, doSugake: !late, honkozane: late, goldKozane: late,
      kozaneFinish: late ? 'gold' : undefined,
      sodeStyle: late ? 'kebiki' : 'sugake', shikoroStyle: late ? 'kebiki' : 'sugake',
      kusazuriColor: armor, kusazuriBands: Array(5).fill(lace), kusazuriLaceRows: 5,
      menpo: 0, menpoScan: null, haori: 0, noHaori: true, fur: 0, horo: 0,
      mon: 'none', flag: 'sashi:toyotomi:#1d1b18:#d8c690', uma: null,
      shinodare: false, fukigaeshiBadge: false, ref: '',
    });
    return cache.get(key);
  }
  // 伝官兵衛所用の白檀塗合子形兜と福岡市博物館の黒糸威五枚胴。
  // 豊臣期だけに適用し、織田編と小田原の交渉時の小袖姿は従来のまま。
  // 出所・補完範囲：docs/generals_look_1108/黒田官兵衛.md。
  if (name === '黒田官兵衛' && year >= 1582 && year <= 1590 && KACCHU[name]) {
    const early = year < 1587, key = name + (early ? '|中白永楽' : '|中白');
    if (!cache.has(key)) cache.set(key, { ...KACCHU[name],
      bowl: 'zunari', crest: 'kanbei_gousu', hat: 'kabuto', hatFix: 1,
      armor: 0x151312, helm: 0x151312, lac: 'kuro', fuki: 'kuro',
      lace: 0x1a1a1a, odo: 0x1a1a1a, shikoroLace: 0x1a1a1a,
      doStyle: 'sugake', doSugake: true, doOpening: 'gomai', plateDo: null,
      sodeStyle: 'sugake', shikoroStyle: 'sugake', shikoroRows: 3,
      kusazuriColor: 0x151312, kusazuriBands: Array(5).fill(0x1a1a1a),
      menpo: 0x151312, menpoStyle: 'hanbo', menpoScan: null,
      haori: 0, noHaori: true, horo: 0, fur: 0,
      flag: early ? '官兵衛の中白永楽' : '官兵衛の中白', uma: 'whiteFukinuki',
      shinodare: false, fukigaeshiBadge: false, ref: '',
    });
    return cache.get(key);
  }
  // 山崎・賤ヶ岳の清秀。本人所用は未確認。土居家伝来の桃山期以来の型による復元案。
  // 宇和島市の解説にある黒漆桃形・白糸素懸の二枚胴を借り、後補の前立は移さない。
  // 織田編の従来指定は保つ。出所と補完：docs/generals_look_1108/中川清秀.md。
  if (name === '中川清秀' && (year === 1582 || year === 1583) && KACCHU[name]) {
    const key = name + '|山崎賤ヶ岳';
    if (!cache.has(key)) cache.set(key, { ...KACCHU[name],
      bowl: 'momonari', crest: 'none', hat: 'kabuto', hatFix: 1,
      armor: 0x1c1a1a, helm: 0x1c1a1a, lac: 'kuro', fuki: 'kuro',
      lace: 0xd8d0bc, odo: 0xd8d0bc, shikoroLace: 0xd8d0bc,
      doStyle: 'sugake', doSugake: true, doOpening: 'nimai', plateDo: null,
      sodeStyle: 'sugake', shikoroStyle: 'sugake',
      kusazuriColor: 0x1c1a1a, kusazuriBands: Array(5).fill(0xd8d0bc),
      menpo: 0, menpoScan: null, haori: 0, noHaori: true, fur: 0, horo: 0,
      mon: 'none', flag: 'sashi:字中川:#ece6d6:#201f1c', uma: null,
      shinodare: false, fukigaeshiBadge: false, ref: '',
    });
    return cache.get(key);
  }
  // 小牧・長久手の長可：赤穂大石神社の伝所用「首無しの胴」を手本にした復元案。
  // 黒糸威伊予札二枚胴の伝承を既存の札胴で略復元。失われた兜の立物は補わない。
  // 頭形鉢・袖・錣・草摺は森家伝来品による補完。織田編の表と姿は保つ。
  // 出所と未確認部分：docs/generals_look_1108/森長可.md。
  if (name === '森長可' && year === 1584 && KACCHU[name]) {
    const key = name + '|小牧長久手黒糸威';
    if (!cache.has(key)) cache.set(key, { ...KACCHU[name],
      bowl: 'zunari', crest: 'none', hat: 'kabuto', hatFix: 1,
      armor: 0x1c1a1a, helm: 0x1c1a1a, lac: 'kuro', fuki: 'kuro',
      lace: 0x1c1a1a, odo: 0x1c1a1a, shikoroLace: 0x1c1a1a,
      doStyle: 'sugake', doSugake: true, doOpening: 'nimai', plateDo: null,
      sodeStyle: 'sugake', shikoroStyle: 'sugake',
      kusazuriCount: 7, kusazuriLaceRows: 5, kusazuriColor: 0x1c1a1a,
      kusazuriBands: Array(5).fill(0x1c1a1a),
      // 11/9 Wikipedia「森長可」：鎧の上に白装束を羽織って出馬し、討死の後に小姓がその白装束で首を包んだ（『長久手合戦記』）。白の陣羽織で略す。
      menpo: 0, menpoScan: null, haori: 0xe4dfd2, horo: 0, fur: 0,
      mon: 'tsuru', flag: 'tsuru', uma: null,
      shinodare: false, fukigaeshiBadge: false, ref: '',
    });
    return cache.get(key);
  }
  // 鳶ヶ巣山・設楽原（1575）と小牧（1584）の忠次：致道博物館蔵・朱塗黒糸威二枚胴具足を参考とする復元。
  // 館の解説は長篠での着用を推す（確定ではない）。小牧の当日の着用は未確認。姉川・三方ヶ原は共通表を保つ。
  // 出所：docs/generals_look_1108/酒井忠次.md。
  if (name === '酒井忠次' && year >= 1575 && year <= 1584 && KACCHU[name]) {
    const key = name + '|朱塗具足';
    if (!cache.has(key)) cache.set(key, { ...KACCHU[name],
      bowl: 'zunari', crest: 'sakai_shika', hat: 'kabuto', hatFix: 1,
      armor: 0x8e1f16, helm: 0x8e1f16, lac: 'shu', fuki: 'lac', preserveShu: true,
      lace: 0x1c1a1a, odo: 0x1c1a1a, doStyle: 'kebiki', doKebiki: true,
      doOpening: 'nimai', plateDo: null,
      // 袖も黒糸の毛引威（帯を指定しないと汎用の色々威＝白と紅の縞になる）。
      sodeStyle: 'kebiki', sodeLaceBands: [[Infinity, 0x1c1a1a]], shikoroStyle: 'kebiki', shikoroLace: 0x1c1a1a,
      kusazuriColor: 0x8e1f16, kusazuriBands: Array(5).fill(0x1c1a1a), kusazuriLaceRows: 5,
      suneateColor: 0x8e1f16, shinodare: false,
      menpo: 0, menpoScan: null, haori: 0, noHaori: true, horo: 0, fur: 0,
      mon: 'katabami', flag: 'katabami', uma: null, ref: '',
    });
    return cache.get(key);
  }
  // 山崎・賤ヶ岳の右近。南蛮文化館の伝所用兜を手本にした復元で、当日の着用は未確認。
  // 胴と縹の素懸威は従来の復元を保つ。織田編へ遡らせない。出所：docs/generals_look_1108/高山右近.md。
  if (name === '高山右近' && (year === 1582 || year === 1583) && KACCHU[name]) {
    const key = name + '|山崎賤ヶ岳';
    if (!cache.has(key)) cache.set(key, { ...KACCHU[name],
      bowl: 'namban', crest: 'ukon_nanayo', hat: 'kabuto', hatFix: 1,
      helm: 0x474239, lac: 'natural', fuki: 'lac',
      shinodare: false, fukigaeshiBadge: false,
      menpo: 0, menpoScan: null, haori: 0, noHaori: true, horo: 0, fur: 0,
      mon: 'ukon_nanayo', flag: 'sashi:ukon_nanayo:#ece6d6:#201f1c', uma: null, ref: '',
    });
    return cache.get(key);
  }
  // 伏見の元忠：精忠神社の椎実形兜と大阪城天守閣の伝所用二枚胴を合わせた復元。
  // 鉢は既存の突盔形で近似。紋と旗は鳥居家伝来の鶴丸による補完。織田編へ遡らせない。
  // 出所・不明部分：docs/generals_look_1108/鳥居元忠.md。
  if (name === '鳥居元忠' && year === 1600 && KACCHU[name]) {
    const key = name + '|伏見';
    if (!cache.has(key)) cache.set(key, { ...KACCHU[name],
      bowl: 'toppai', crest: 'none', hat: 'kabuto', hatFix: 1,
      armor: 0x1c1a1a, helm: 0x2e2420, lac: 'sabi', fuki: 'kuro',
      lace: 0x232c40, odo: 0x232c40, shikoroLace: 0x232c40,
      doStyle: 'sugake', doSugake: true, doOpening: 'nimai', plateDo: null,
      sodeStyle: 'sugake', shikoroStyle: 'sugake',
      menpo: 0, menpoScan: null, haori: 0, noHaori: true, fur: 0, horo: 0,
      // 11/19 K365 クラウド38：紋と指物を本陣の幟（白地に黒の鳥居）と揃える。鳥居氏の家紋は鳥居笹、寛政重修諸家譜の紋は「鳥居」（Wikipedia「鳥居氏」）。
      //   前の鶴丸は江戸期の鳥居忠英の具足からの推しで、元忠の頃の物と言えない
      mon: 'torii', flag: 'sashi:torii:#ece6d6:#201f1c', uma: null,
      sujiPlates: 0, shinodare: false, fukigaeshiBadge: false,
      preserveLace: true, toriiFushimi: true, ref: '',
    });
    return cache.get(key);
  }
  // 大坂の赤備え・鹿角を八王子城などへ遡らせない。上田の官途名の別指定はそのまま。
  // 所用品を特定できないため黒漆の桶側二枚胴で復元。出所：docs/generals_look_1108/真田信繁.md。
  if (name === '真田信繁' && year >= 1590 && KACCHU[name]) {
    const late = year >= 1614, key = name + (late ? '|大坂' : '|大坂以前');
    if (!cache.has(key)) cache.set(key, { ...KACCHU[name],
      bowl: 'zunari', crest: late ? 'sanada_rokumon' : 'none', hat: 'kabuto', hatFix: 1,
      armor: late ? 0x8e1f16 : 0x1c1a1a, helm: late ? 0x8e1f16 : 0x1c1a1a,
      lac: late ? 'shu' : 'kuro', fuki: late ? 'lac' : 'kuro',
      doStyle: 'okegawa', doOpening: 'nimai', plateDo: null,
      kusazuriColor: late ? 0x8e1f16 : 0x1c1a1a, suneateColor: late ? 0x8e1f16 : 0x1c1a1a,
      menpo: late ? 0x8e1f16 : 0, haori: 0, noHaori: true,
      preserveLace: late, flag: late ? 'sashi:無地:#9a2a20:#9a2a20' : 'sanada', uma: null,
    });
    return cache.get(key);
  }
  // 岐阜県博物館館報第二号・出品三十三、住吉神社蔵の伝秀政所用・堀家伝来胴丸。
  // 豊臣編だけ金小札・浅葱糸威へ寄せる。各戦の着用は未確認。織田編の指定は保つ。
  // 鉢は従来の桃形による復元。立物・面頬・陣羽織は補わない。出所：docs/generals_look_1108/堀秀政.md。
  if (name === '堀秀政' && year >= 1582 && KACCHU[name]) {
    const key = name + '|金小札浅葱胴丸';
    if (!cache.has(key)) cache.set(key, { ...KACCHU[name],
      bowl: 'momonari', crest: 'none', hat: 'kabuto', hatFix: 1,
      armor: 0xb99a4d, helm: 0x1c1a1a, lac: 'kuro', fuki: 'kuro',
      lace: 0x67a6ad, odo: 0x67a6ad, preserveLace: true,
      doStyle: 'kebiki', doKebiki: true, plateDo: null,
      domaru: true, doOpening: 'right', honkozane: true, goldKozane: true,
      kusazuriColor: 0xb99a4d, kusazuriBands: Array(5).fill(0x67a6ad),
      shikoroStyle: 'kebiki', shikoroLace: 0x67a6ad,
      menpo: 0, menpoScan: null, haori: 0, horo: 0, fur: 0,
      mon: 'hori', flag: 'hori', uma: null, ref: '',
    });
    return cache.get(key);
  }
  // 東博の所用二領。小牧・長久手は黒糸威二枚胴による復元、上田は一六〇〇年拝領の南蛮胴。
  // 当日の着用は未確認。織田編へ戻さない。出所：docs/generals_look_1108/榊原康政.md。
  if (name === '榊原康政' && year >= 1584 && KACCHU[name]) {
    const late = year >= 1600, key = name + (late ? '|南蛮胴' : '|黒糸二枚胴');
    if (!cache.has(key)) cache.set(key, { ...KACCHU[name],
      bowl: late ? 'namban' : 'suji', sujiPlates: late ? 0 : 62,
      crest: late ? 'feather' : 'sankoken', hat: 'kabuto', hatFix: 1,
      armor: late ? 0x474239 : 0x1c1a1a, helm: late ? 0x474239 : 0x1c1a1a,
      lac: late ? 'natural' : 'kuro', fuki: 'kuro', shinodare: false, fukigaeshiBadge: false,
      lace: late ? 0x232c40 : 0x1c1a1a, odo: late ? 0x232c40 : 0x1c1a1a, preserveLace: true,
      doStyle: late ? 'hotoke' : 'sugake', plateDo: late ? 'nanban' : null, doOpening: 'nimai',
      sodeStyle: 'sugake', shikoroStyle: 'sugake', shikoroRows: 5,
      kusazuriCount: 7, kusazuriLaceRows: 5,
      kusazuriBands: Array(5).fill(late ? 0x232c40 : 0x1c1a1a),
      menpo: late ? 0x1c1a1a : 0, menpoStyle: 'hanbo', menpoScan: null,
      haori: 0, horo: 0, fur: late ? 0xe4dfcc : 0, kumage: false,
      mon: late ? 'none' : 'genjiguruma', flag: '榊原の日輪無', uma: 'sakakibara_kikyo', ref: '',
    });
    return cache.get(key);
  }
  // 真田宝物館の伝昌幸所用・昇梯子具足による復元。織田編の表へは戻さない。
  // 江戸期の修理色と当初の推定を区別する。出所：docs/generals_look_1108/真田昌幸.md。
  if (name === '真田昌幸' && year >= 1590 && KACCHU[name]) {
    const key = name + '|昇梯子';
    if (!cache.has(key)) cache.set(key, { ...KACCHU[name],
      bowl: 'toppai', crest: 'masayuki_tensho', hat: 'kabuto', hatFix: 1,
      armor: 0x1c1a1a, helm: 0x1c1a1a, lac: 'kuro', fuki: 'kuro',
      lace: 0x8a6a3a, odo: 0x8a6a3a, preserveLace: true,
      doStyle: 'hotoke', plateDo: 'hotoke', doOpening: 'nimai', ladderMon: true,
      shikoroStyle: 'kebiki', shikoroRows: 5, sodeStyle: 'kebiki',
      kusazuriCount: 7, kusazuriLaceRows: 4,
      menpo: 0x9c2e21, menpoStyle: 'hanbo', menpoScan: null,
      haori: 0, horo: 0, fur: 0, mon: 'sanada', flag: 'sanada', uma: null, ref: '',
    });
    return cache.get(key);
  }
  // 所用具足は未確認。関ヶ原だけ敦賀市立博物館蔵の容斎屏風に寄せる（後世の描写）。
  // 忍城・小田原へ頭巾姿を持ち込まない。出所：docs/generals_look_1108/大谷吉継.md。
  if (name === '大谷吉継' && year >= 1582 && KACCHU[name]) {
    const late = year >= 1600, key = name + (late ? '|浅葱頭巾' : '|当世具足');
    if (!cache.has(key)) cache.set(key, { ...KACCHU[name],
      bowl: 'zunari', crest: 'none', hat: late ? 'kato' : 'kabuto', hatFix: 1,
      armor: 0x1c1a1a, helm: 0x1c1a1a, lac: 'kuro', fuki: 'kuro',
      lace: 0x1c1a1a, odo: 0x1c1a1a, preserveLace: true,
      doStyle: 'okegawa', plateDo: null, haori: 0, horo: 0,
      menpo: late ? 0x9c2e21 : 0, menpoStyle: 'hanbo', menpoScan: null,
      mon: 'none', flag: 'otani', ref: '',
      // 小袖と裹頭の既存部品を共用。袈裟・剃髪・兜・胴鎧は付けない。
      ...(late ? { sohei: 1, soheiV: 9, kosode: 1, monk: 0, tier: 0,
        cloth: 0xe6e0d0, kosodeCol: 0xe6e0d0, kato: 0x78aeb8,
        kesa: 0, kote: 0, sode: false, haramaki: false, tenugui: false, trim: 0, left: null } : {}),
    });
    return cache.get(key);
  }
  // 12/04 kaito（長篠）「1575 の秀吉が豊臣の甲冑と旗」：本能寺（1582）より前は織田家の部将の羽柴筑前守。
  //   豊臣の馬藺後立・銀の具足・桐を着せない。小谷の夜攻め（ODANI_KACCHU）と同じ、筋兜・立物なし・黒漆の当世具足の復元。
  // kaito_play_1211 二十六：桶狭間（1560）の前田又左衛門が後の金小札の具足で金ぴかだった。本能寺より前は秀吉の若い頃と同じ、黒漆・立物なしの織田の部将の姿（?b3era=0 は busho3d 側）
  if ((name === '羽柴秀吉' || name === '豊臣秀吉' || name === '前田利家') && year < 1582 && KACCHU[name]) {
    const key = name + '|織田の部将';
    if (!cache.has(key)) cache.set(key, { ...KACCHU[name],
      bowl: 'suji', crest: 'none', hat: 'kabuto', hatFix: 1, armor: 0x2a2420, helm: 0x2a2420,
      lace: 0x7a5a2a, odo: 0x7a5a2a, preserveLace: true, plateDo: null, doOpening: '',
      haori: 0x6a4a1c, horo: 0, menpo: 0, fur: 0, kumage: false, haidateGold: false,
      mon: 'none', ref: '',
    });
    return cache.get(key);
  }
  // 秀吉だけ、織田編の後から分ける。出所と復元の範囲は docs/generals_look_1108/羽柴秀吉.md。
  // 銀伊予札の具足は天正十八年の政宗拝領品。以前の戦での着用は断定しない。
  if ((name === '羽柴秀吉' || name === '豊臣秀吉') && year >= 1582 && KACCHU[name]) {
    const late = year >= 1590, key = name + (late ? '|銀伊予札' : '|羽柴期');
    if (!cache.has(key)) cache.set(key, { ...KACCHU[name],
      bowl: late ? 'zunari' : 'suji', crest: 'none', hat: 'kabuto', hatFix: 1,
      armor: late ? 0xb8b7ae : 0x22201c, helm: 0x16120f,
      lace: 0xe4dfcc, odo: 0xe4dfcc, preserveLace: true, doStyle: late ? 'kebiki' : 'sugake',
      plateDo: null, doOpening: late ? 'right' : '',
      fur: late ? 0x171512 : 0, kumage: late, shinodare: false,
      haori: 0, horo: 0, menpo: late ? 0xa62b1d : 0, menpoStyle: 'hanbo',
      cloth: late ? 0x8e2b24 : 0x2b2622, haidateGold: false,
      mon: late ? 'toyotomi' : 'none', ref: '',
    });
    return cache.get(key);
  }
  // 小牧・長久手と関ヶ原の忠勝。現存所用具足による復元（当日の着用は未確認）。
  // docs/generals_look_1108/本多忠勝.md。織田編の共通表は変えない。
  if (name === '本多忠勝' && year >= 1582 && KACCHU[name]) {
    const key = name + '|所用具足';
    if (!cache.has(key)) cache.set(key, { ...KACCHU[name],
      bowl: 'suji', sujiPlates: 12, shinodare: false, fukigaeshiBadge: false,
      crest: 'honda_shikami', hat: 'kabuto', hatFix: 1,
      doStyle: 'sugake', doOpening: 'nimai', plateDo: null,
      lace: 0x1c1a1a, odo: 0x1c1a1a, preserveLace: true,
      sodeStyle: 'sugake', shikoroStyle: 'sugake', shikoroRows: 4,
      shikoroLace: 0x1c1a1a, menpo: 0x45372d, menpoStyle: 'hanbo',
      haori: 0, juzu: true, juzuGold: true,
    });
    return cache.get(key);
  }
  for (const [n, y, v] of ERA) {
    if (n !== name || year >= y || !KACCHU[n]) continue;
    const key = n + '|' + y;
    if (!cache.has(key)) cache.set(key, { ...KACCHU[n], ...v });
    return cache.get(key);
  }
  return null;
}
