// 布陣の表（fujin_table.js）を戦場につなぐ口（11/14 束A・K292）。表を読むのはここだけ。
//   fujinLook(id)：その戦の備ごとの旗（家の旗の鍵）を、隊の名に入る大将の名で引く札にする（units.js の addGroup・addUnit が使う）。
//   fujinForce(id)：両軍の総勢（図鑑の数、無ければ備の兵の足し算）。味方は織田・徳川の側。
//   織田の戦の六つ（稲生・桶狭間・稲葉山・姉川・三方ヶ原・設楽原）と豊臣の戦。天王寺は fujin_layout.js（係一）の受け持ちなので入れない。
import { FUJIN_TABLE } from './fujin_table.js';
import { BATTLE_BUSHOU } from './bushou_roster.js';

// 12/27 文句表の束5（旗と紋・39 件 22 戦。docs/specs/monku_taba5_hata_1227.md）：隊の名が苗字だけ（「明智の先手」「森の備の鉄砲」「滝川の後ろの手」「柴田の槍衆」）の備は、
//   名のまるごとで引く札に掛からず、主家の旗（黄地の永楽銭）に落ちていた（織田家編 28 戦・40 秒目の味方の幟 3,052 本のうち 841 本が、将の名の付く備なのに主家の旗）。
//   その戦に出る武将（名簿 bushou_roster.js の BATTLE_BUSHOU）の苗字で始まる隊の名も、その人の旗で引く。苗字＝名の終わりの二字（諱）を除いた頭。
//   同じ苗字で旗の違う人が同じ戦に居る時・主家の旗の人（信長・信忠・1582 より前の羽柴）は引かない（主家のまま）。旗の絵・兵の数・並びは変えない。?try=1 の陰（?mk1227e=0 で前）
// 12/29 kaito2：皆の既定へ（旗なしの頁で 田野・比叡山・姉川・高遠・手取川の「味方の主家の旗」329→161 本・旗の種の数は増えない）。?mk1227e=0 で前。index.html の MK の一行は列の別の枝と同じ行でぶつかるのでここで
const MK1227E = typeof globalThis.__k71off === 'function' && !/[?&]mk1227e=0(&|$)/.test(globalThis.location?.search || '');
const personFlag = (G, nm) => { const v = G[nm]; if (!v) return null; const f = ownFlag(G, nm) || (typeof v.mon === 'string' ? v.mon : null); return f && f !== 'none' && f !== 'oda' && f !== 'eiraku' ? f : null; };
// 大名の家の苗字は家の表（faction）の旗で足りる。苗字だけで引くと別の家に当たる（尾張の毛利長秀→中国の毛利）ので、名簿に居ない時は引かない
const DAIMYO = /^(織田|毛利|武田|上杉|北条|徳川|松平|豊臣|羽柴|木下|島津|伊達|長宗我部|今川|斎藤|浅井|朝倉|三好|六角|足利|大友|真田)$/;
export function surnameLook(id, G = {}, on = MK1227E) {
  if (!on || !id) return null;
  const add = (M, nm) => { if (nm.length < 3 || nm.includes('|')) return; const s = nm.slice(0, -2); if (!s || s === '織田') return; (M.get(s) || M.set(s, new Set()).get(s)).add(personFlag(G, nm)); };
  // 一：その戦の名簿に居る人。同じ苗字の一族（佐久間信盛・信栄）は旗のある人の旗を。旗の違う二人が居る苗字は引かない
  const H = new Map(); for (const nm of BATTLE_BUSHOU[id] || []) add(H, nm);
  // 二：名簿に居ない将（天王寺の丹羽・滝川・設楽原の柴田＝戦の定義が備を置いている）は、名のある武将の表で自分の旗を持つ人の苗字の旗が一つに決まる時だけ。一字の苗字（森・堀・原）は「森の中」「堀の内」に当たるので名簿に居る戦だけ
  const A = new Map(); for (const nm of Object.keys(G)) if (typeof G[nm]?.flag === 'string') add(A, nm);   // 自分の旗（flag）を持つ人だけ。紋だけの人は主家の紋の事が多い（柴田康忠＝徳川・柴田宗朝＝伊達）
  const M = new Map();
  for (const [s, fs] of H) { const f = [...fs].filter(Boolean); M.set(s, f.length === 1 ? f[0] : null); }
  for (const [s, fs] of A) { if (M.has(s) || s.length < 2 || DAIMYO.test(s)) continue; const f = [...fs].filter(Boolean); if (f.length === 1) M.set(s, f[0]); }
  const L = [...M].filter(([, f]) => f).sort((x, y) => y[0].length - x[0].length);
  if (!L.length) return null;
  const tail = /^(の|勢|隊|衆|方|ら|と|・)/;
  return (name) => {
    for (const [s, f] of L) { const i = name.startsWith(s) ? 0 : name.indexOf('・' + s) + 1; if ((i || name.startsWith(s)) && tail.test(name.slice(i + s.length))) return f; }
    return null;
  };
}

export const FUJIN_ON = new Set(['inou', 'okehazama', 'inabayama', 'anegawa', 'mikatagahara', 'shitaragahara',
  // 豊臣の戦（11/14）：旗だけ（両軍の数は戦の元のまま）
  't01_yamazaki', 't02_shizugatake', 't03_komaki', 't03b_nagakute', 't04a_sengokubori', 't04_negoro', 't04b_ota', 't05_ichinomiya',
  't06_hetsugi', 't07_ganjaku', 't08_nejirozaka', 't09_yamanaka', 't10_oshi', 't11_hachioji', 't12_odawara']);
const ALLY = /織田|徳川|信長/;
// 家の大将の旗：表の家の旗より、その人の旗（units_data の GENERALS。柴田の雁金・丹羽の筋違い・佐久間の紋…）を先に
//   家康の厭離穢土（onri）は本陣の旗なので、兵には家の旗（葵）を
const ownFlag = (G, nm) => { const f = G[nm]?.flag; return typeof f === 'string' && f && !f.startsWith('sashi') && f !== 'onri' ? f : null; };
export const namesOf = (r) => String(r.taisho || '').replace(/（[^）]*）|\([^)]*\)/g, '').split(/[・、,]/).map((s) => s.trim().replace(/ほか$|ら$/, '')).filter((s) => s.length >= 3 && !/^[―—-]|名は伝わらない|門徒|旗本|赤備え/.test(s));   // 「旗本」だけの名で 徳川の旗本に武田の旗が付いた

export function fujinLook(id, GENERALS = {}) {   // GENERALS：units_data.js の名のある武将（three を読まずに試せるよう 呼ぶ側が渡す）
  const T = FUJIN_ON.has(id) && FUJIN_TABLE[id]; if (!T) return id ? generalsLook(GENERALS, surnameLook(id, GENERALS)) : null;
  const myo = surnameLook(id, GENERALS);
  const full = [], sur = [];
  for (const s of T.sides) for (const r of s.rows) for (const nm of namesOf(r)) {
    const flag = ownFlag(GENERALS, nm) || r.mon; if (!flag) continue;
    full.push([nm, flag]);
    if (nm.length >= 4) sur.push([nm.slice(0, 2), flag]);
  }
  if (!full.length) return null;
  // 隊の名（「佐久間信盛の手」「内藤昌豊隊」「馬場隊」）から旗を引く。名のまるごとを先に、無ければ苗字で始まる名
  return (name) => {
    if (!name) return null;
    for (const [nm, f] of full) if (name.includes(nm)) return f;
    for (const [s, f] of sur) if (name.startsWith(s)) return f;
    return myo ? myo(name) : null;
  };
}

// 12/27 束5 の二：将の名の無い味方の組（「物見櫓の守り」「木戸を破る組」「先に退く足軽」）は、本人の上官（戦の並びの boss：志賀＝森可成・刀根坂＝柴田勝家・雑賀＝堀秀政）の手の者。
//   上官に自分の旗がある時だけ、その旗に（主家の永楽銭は信長の馬廻の印。文句表「森可成の備にいるのに永楽銭ばかり」「柴田の手のはずの自分の周りが永楽銭」）。
//   信長・信忠の直の手（織田・本陣・旗本・馬廻…）と、名のある武将の名を含む組は替えない。上官に旗の無い戦（木下藤吉郎・河尻秀隆）は前のまま。
const NOT_BOSS = /織田|信長|信忠|信雄|信孝|信治|本陣|旗本|馬廻|廻番|近習|小姓|行軍|使番|遠く|囲み|人足|陣夫|小者|奉行|衆$|勢$|徳川|松平|浅井|三人衆/;
export function bossLook(G = {}, boss = '', on = MK1227E) {
  const nm = on && String(boss || '').replace(/^.*\s/, ''); if (!nm) return null;
  const f = personFlag(G, nm); if (!f || f === 'toyotomi') return null;   // 1582 より前の羽柴は主家の旗（kaito 12/04）＝替えない
  const names = Object.keys(G).filter((k) => k.length >= 3 && !k.includes('|'));
  return (name) => (!name || NOT_BOSS.test(name) || names.some((k) => name.includes(k)) ? null : f);
}

// 11/19 K365 クラウド k365-cloud-38（全戦の隊の旗を docs/fujin の表と照らした：表を引かない戦では、柴田・佐久間・前田・滝川・堀・筒井・明智・森・羽柴の隊が
//   主家の木瓜のまま立っていた。表の家は誤りも混じる（別所→毛利・毛利長秀→中国の毛利など）ので、表を引かない戦は人ごとの旗（GENERALS の flag、無ければ紋）だけで引く。
//   陣の並べ方（blockForm・noboriBand）は変えない（generalsOnly）。旗の指定の無い兵・家の旗の兵だけが替わる（units.js addUnit）
function generalsLook(G, myo = null) {
  const full = [];
  for (const nm of Object.keys(G)) { if (nm.length < 3) continue; const v = G[nm]; const f = ownFlag(G, nm) || (typeof v?.mon === 'string' && v.mon !== 'oda' && v.mon !== 'eiraku' ? v.mon : null); if (f) full.push([nm, f]); }
  if (!full.length) return null;
  const look = (name) => { if (!name) return null; for (const [nm, f] of full) if (name.includes(nm)) return f; return myo ? myo(name) : null; };
  look.generalsOnly = true;
  return look;
}

export function fujinForce(id) {
  const T = FUJIN_TABLE[id]; if (!T) return null;
  let a = 0, b = 0;
  if (T.zukan && T.zukan.length) for (const z of T.zukan) { if (ALLY.test(z.side)) a += z.n; else b += z.n; }
  else for (const s of T.sides) { const n = s.rows.reduce((t, r) => t + (r.n || 0), 0); if (ALLY.test(s.side)) a += n; else b += n; }
  return a && b ? { a, b } : null;
}

// 大将の名で その備の兵の数（表の n）。名の伝わらない備・数の無い備は null（戦の元の数のまま）
export function fujinHei(id, name) {
  const T = FUJIN_TABLE[id]; if (!T || !name || /名は伝わらない/.test(name)) return null;
  for (const s of T.sides) for (const r of s.rows) if (r.n && String(r.taisho || '').replace(/（[^）]*）/g, '') === name) return r.n;
  return null;
}
