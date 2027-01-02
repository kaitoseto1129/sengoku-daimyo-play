// 進行データ・戦功計算・昇進判定（docs/mvp-requirements.md の数値に準拠）
import { S } from './settings.js';
import { tegaraSettle, tegaraStep } from './merit.js';
import { rankDisp } from './mibun.js';   // K1977 ?mibun=1
import { TOYOTOMI_LINE } from './toyotomi_line.js';
import { TAKEDA_LINE } from './takeda_line.js';
import { TOKUGAWA_LINE } from './tokugawa_line.js';
import { UESUGI_LINE } from './uesugi_line.js';
import { DATE_LINE } from './date_line.js';   // H3 伊達家編
import { SHIMAZU_LINE } from './shimazu_line.js';   // H3 島津家編（11/24）
import { MORI_LINE } from './mori_line.js';   // H3 毛利家編（11/24）
import { IMAGAWA_LINE } from './imagawa_line.js';   // H3 今川家編（11/24）
import { CHOSOKABE_LINE } from './chosokabe_line.js';   // H3 長宗我部家編（11/24）
import { HOJO_LINE } from './hojo_line.js';   // H3・H8 北条家編（11/24）
import { IF_LINE } from './if_line.js';   // もしも編（K664）

// 詳細版 §16 の目安
// roku：毎戦の禄（貫）。tomo：連れて行ける供の数（組とは別。足軽は中間一人だけ、身分が上がると増える）
export const RANKS = [
  // 位の名は六つの位（merit.js の TEGARA_LADDER）に読み替える（kaito 11/6 BW）。番号（保存の G.rank）と数はそのまま
  { name: '雑兵', min: 0, squad: 0, roku: 1, tomo: 1 },
  { name: '足軽', min: 80, squad: 5, roku: 1.5, tomo: 2 },
  { name: '足軽', min: 130, squad: 15, roku: 2.5, tomo: 3 },
  { name: '足軽大将', min: 220, squad: 20, roku: 3.5, tomo: 4 },
  { name: '侍大将', min: 350, squad: 30, roku: 5, tomo: 5 },
];

// ---------------- 銭 ----------------
// 所持金 G.kan は貫の数（一貫＝千文。端の文は小数で持つ）。画面では「3貫250文」のように書く
export function zeni(kan) {
  const m = Math.round((kan || 0) * 1000);
  const neg = m < 0 ? '−' : '';
  const a = Math.abs(m), k = Math.floor(a / 1000), r = a % 1000;
  return neg + (k && r ? `${k}貫${r}文` : k ? `${k}貫` : `${r}文`);
}
// 銭を足し引きする（文の単位でそろえて、小数の端数を残さない）
export function addKan(G, v) { G.kan = Math.round(((G.kan || 0) + v) * 1000) / 1000; return G.kan; }

// 供（ともの者）：戦で自分のすぐ後ろについて戦う家来。雇う時に hire、戦ごとに wage の給金（貫）
// type は戦場の兵の種類（units.js）。討たれたら名簿から消える。minRank：この身分から雇える（足軽は中間だけ）
export const TOMO = {
  yarimochi: { name: '槍持ち', type: 'ashigaru', hire: 3, wage: 0.5, minRank: 1, note: '主の替えの槍を担いで付き従い、槍で戦う。安く雇える' },
  wakato: { name: '若党', type: 'samurai', hire: 8, wage: 1.2, minRank: 2, note: '腕の立つ侍の若者。刀と槍で主を守り、斬り合いに強い' },
  teppo: { name: '鉄砲足軽', type: 'gun', hire: 12, wage: 1.5, minRank: 2, note: '自前の火縄銃で、主の後ろから敵を撃つ。込め直しは遅い' },
  chugen: { name: '中間', type: 'porter', hire: 2, wage: 0.3, note: '荷を担いで付き従う。戦の合間に主の傷を手当てし、分捕りを多く持ち帰る' },
};
const TOMO_NAMES = ['与平', '五助', '三太', '喜八', '孫六', '弥吉', '勘六', '市助', '甚八', '仁助', '八十吉', '千代松', '権助', '太吉', '久六', '松蔵', '亥之助', '小助'];
export function newTomo(G, kind) {
  // 討たれた供（G.tomoDead）の名は使わない
  // 11/19 クラウド17（織田家編の通し：本人が甚八の時、供にも甚八が付き、墨俣で「自分と同じ名の者が戦場にいる」★★★）：本人の名も使わない
  const used = new Set((G.tomo || []).map((t) => t.name).concat((G.roster || []).map((r) => r.name), G.tomoDead || [], G.name ? [G.name] : []));
  const free = TOMO_NAMES.filter((n) => !used.has(n));
  const pool = free.length ? free : TOMO_NAMES;
  return { id: Math.random().toString(36).slice(2, 8), kind, name: pool[Math.floor(Math.random() * pool.length)], battles: 0, kills: 0, alive: true };
}
// 名のある配下の役目（kaito 11/11 要件20）：三戦を生き延び三人を討った供は組頭に上がる（中間は四戦で使番に）。保存の形は触らず t の印だけ
const TOMO_ROLE = { yarimochi: '槍組頭', teppo: '鉄砲組頭', wakato: '騎馬組頭', chugen: '使番' };
export function tomoPromote(t) {
  if (!t || t.kumigashira) return !!(t && t.kumigashira);
  const b = t.battles || 0;
  if (t.kind === 'chugen' ? b >= 4 : b >= 3 && (t.kills || 0) >= 3) t.kumigashira = true;
  return !!t.kumigashira;
}
export function tomoRoleName(t) { return t && t.kumigashira ? TOMO_ROLE[t.kind] || '組頭' : ((TOMO[t && t.kind] || {}).name || ''); }
export function tomoAlive(G) { return (G.tomo || []).filter((t) => t.alive); }
export function tomoCap(G) { return (RANKS[G.rank] || RANKS[0]).tomo || 2; }
// 出世の道：六つの位（kaito 11/6 BW「雑兵→足軽→足軽大将→侍大将→武将→大名」。戦に出る兵の型も同じ六つの姿）
// ranks：この段にあたる身分（RANKS の番号）。手柄の点を持つ保存は点の段（merit.js）をそのまま使う
export const LADDER = [
  { id: 'zohyo', name: '雑兵', ranks: [0], cmd: '0人', can: ['槍で戦う', '荷運び', '首級を取る'],
    gear: ['鉢巻', '粗末な具足', '数打の槍'] },
  { id: 'ashigaru', name: '足軽', ranks: [1, 2], cmd: '5〜15人', can: ['槍・弓・鉄砲で戦う', '組を率いる'],
    gear: ['陣笠', '桶側胴', '槍・弓・鉄砲'] },
  { id: 'ashigarutaisho', name: '足軽大将', ranks: [3], cmd: '20〜60人', can: ['足軽の組を率いる', '騎乗（馬屋が開く）'],
    gear: ['丸い兜', '侍の当世具足', '腰の刀', '馬'] },
  { id: 'samuraitaisho', name: '侍大将', ranks: [4], cmd: '80〜300人', can: ['槍隊・弓隊・鉄砲隊・騎馬隊', '別働隊と伏兵'],
    gear: ['前立の兜', '立派な当世具足', '采配', '馬'] },
  { id: 'busho', name: '武将', ranks: [], cmd: '300〜2000人', can: ['幾つもの隊を動かす', '軍議に加わる', '城攻め・城の守り'],
    gear: ['名の残る将の甲冑', '軍配', '飾りの馬'] },
  { id: 'daimyo', name: '大名', ranks: [], cmd: '一国の兵', can: ['領地と城', '家臣団', '外交'],
    gear: ['金縁の甲冑', '馬印', '白馬'] },
];
// 馬屋の馬（足軽大将から）。hp・breath は倍率、speed は駆け足の倍率
// grade：問屋での格（駄馬・並の馬・駿馬）。乗れるのは足軽大将からだが、買っておくことはできる。月影は足軽大将になると賜る
export const HORSES = {
  daba: { name: '駄馬', kind: '栗毛', grade: '駄馬', coat: 0x6a4a30, hp: 0.8, breath: 0.9, speed: 0.88, cost: 8, note: '荷駄を引いていた小柄な馬。遅く打たれ弱いが、安い' },
  tsukikage: { name: '月影', kind: '栗毛', grade: '並の馬', coat: 0x5a3a24, hp: 1, breath: 1, speed: 1, cost: 0, note: '癖のない馬。はじめて乗るならこれ' },
  hayate: { name: '疾風', kind: '鹿毛', grade: '駿馬', coat: 0x6e4220, hp: 0.85, breath: 1.35, speed: 1.06, cost: 35, note: '息が長く、少し速い。打たれ弱い' },
  iwane: { name: '岩根', kind: '黒鹿毛', grade: '駿馬', coat: 0x2a1d14, hp: 1.35, breath: 0.85, speed: 0.95, cost: 38, note: '打たれ強く、槍衾にも怯みにくい。息は短い' },
  // 戦で分捕って持ち帰った馬（買えない。戦の終わりに持ち帰ると馬屋に並ぶ。どこの誰の馬かは G.horseBonds.bundori.from）
  bundori: { name: '分捕り馬', kind: '青毛', coat: 0x17130f, hp: 1.15, breath: 1.1, speed: 1.02, cost: 0, spoil: true, note: '戦で分捕った敵の馬。戦場の音に慣れていて、体力も息もある' },
};
// いま乗る馬（まだ持っていなければ月影）
export function myHorse(G) {
  const h = G.horse || { id: 'tsukikage', bond: 0 };
  const H = HORSES[h.id] || HORSES.tsukikage;
  const bond = Math.min(5, h.bond || 0);
  return { ...H, id: h.id, name: h.name || H.name, bond, hpMul: H.hp * (1 + bond * 0.04), breathMul: H.breath * (1 + bond * 0.04) };
}

// 身分から段へ
export function ladderStep(G) {
  if (G && G.trialStep != null) return Math.min(LADDER.length - 1, G.trialStep);
  // 手柄の点を持つ保存は、点の位（六つ）がそのまま段
  //   一度でも戦に出た者は足軽から（前の「足軽」の保存が、点が少ないだけで雑兵に下がらないように。雑兵は初陣の前だけ）
  const fought = G && (G.history || []).some(Boolean) ? 1 : 0;
  // 戦の後に見せた位（merit.js の G.tegaraShown：身分の上限と一戦一段で止めた位）を先に使う
  if (G && Number.isInteger(G.tegaraShown)) return Math.max(fought, Math.min(LADDER.length - 1, G.tegaraShown));
  if (G && G.tegara != null) return Math.max(fought, Math.min(LADDER.length - 1, tegaraStep(G.tegara)));
  const r = G ? G.rank : 0;
  const i = LADDER.findIndex((l) => l.ranks.includes(r));
  return Math.max(fought, i < 0 ? 0 : i);
}
// 画面に出す身分の名（試しのときは試している段の名）
export function rankLabel(G) { if (G.lordTitle) return G.lordTitle; return LADDER[ladderStep(G)].name; }
// 馬に乗れるか（史実の騎乗身分に合わせ、足軽大将候補から。徒士の足軽・組頭はまだ乗れない）
export function canRide(G) {
  if (G && G.trialStep != null) return G.trialStep >= 2;
  return ladderStep(G) >= 2 || (G && G.rank >= 3);
}


// ---------------- 織田家編の戦の並び ----------------
// 織田家が戦ってきた戦を年の順に並べる一か所の表。新しい戦（src/b_*.js）ができたら、年の順の所に一行足す
// （battles.js が中身を持たない戦は、自動で並びから外れる。足しておいても遊べるようになるまで出ない）
// ceil：この戦の後に届く身分の上限（RANKS の番号。足軽0・組頭候補1・組頭2・足軽大将候補3・足軽大将4）。戦が増えたら、ここの数だけで上がり方を整える
// town：この戦の前にいる城下。boss：この戦の上役（精算の一言・昇進の言葉）。rel：その上役の人間関係の鍵
// pre：桶狭間より前の戦（尾張統一戦）。新しく始めた保存（G.owari）だけが並びに入れる。前からの保存は番号がずれないよう外す
export const ODA_LINE = [
  { id: 'inou', name: '稲生の戦い', cap: 220, year: '弘治二年（1556）八月二十四日', place: '尾張国 稲生', ceil: 0, town: '清洲', boss: '組頭 源八', rel: 'genpachi', pre: true },
  { id: 'okehazama', name: '桶狭間の戦い', cap: 270, year: '永禄三年（1560）五月十九日', place: '尾張国 桶狭間', ceil: 0, town: '清洲', boss: '組頭 源八', rel: 'genpachi' },
  { id: 'moribe', name: '森部の戦い', cap: 280, year: '永禄四年（1561）五月', place: '美濃国 森部', ceil: 1, town: '清洲', boss: '組頭 源八', rel: 'genpachi' },
  { id: 'sunomata', name: '墨俣築城防衛', cap: 320, year: '永禄九年（1566）九月', place: '美濃国 墨俣', ceil: 3, town: '小牧山', boss: '普請奉行 木下藤吉郎', rel: 'tokichiro' },
  { id: 'inabayama', name: '稲葉山城の戦い', cap: 240, year: '永禄十年（1567）八月', place: '美濃国 稲葉山城', ceil: 3, town: '小牧山', boss: '木下藤吉郎', rel: 'tokichiro' },
  { id: 'mitsukuri', name: '箕作城の戦い', cap: 240, year: '永禄十一年（1568）九月十二日', place: '近江国 箕作城', ceil: 3, town: '岐阜', boss: '木下藤吉郎', rel: 'tokichiro' },
  { id: 'okawachi', name: '大河内城の戦い', cap: 240, year: '永禄十二年（1569）九月八日', place: '伊勢国 大河内城', ceil: 3, town: '岐阜', boss: '丹羽長秀', rel: 'tokichiro' },
  { id: 'kanegasaki', name: '金ヶ崎の退き口', cap: 210, year: '元亀元年（1570）四月二十八日', place: '越前国 金ヶ崎', ceil: 3, town: '岐阜', boss: '木下藤吉郎', rel: 'tokichiro' },
  { id: 'anegawa', name: '姉川の戦い', cap: 290, year: '元亀元年（1570）六月二十八日', place: '近江国 姉川', ceil: 4, town: '岐阜', boss: '森可成', rel: 'mori' },
  { id: 'nodafukushima', name: '野田・福島の戦い', cap: 240, year: '元亀元年（1570）九月十二日', place: '摂津国 野田・福島', ceil: 4, town: '岐阜', boss: '前田利家', rel: 'toshiie' },
  { id: 'shiga', name: '志賀の陣・宇佐山城', cap: 240, year: '元亀元年（1570）九月十六日〜二十四日', place: '近江国 坂本・宇佐山城', ceil: 4, town: '岐阜', boss: '森可成', rel: 'mori' },
  { id: 'hieizan', name: '比叡山攻め', cap: 240, year: '元亀二年（1571）九月十二日', place: '近江国 比叡山 延暦寺', ceil: 4, town: '岐阜', boss: '明智光秀', rel: 'akechi' },
  { id: 'mikatagahara', name: '三方ヶ原の戦い', cap: 250, year: '元亀三年（1572）十二月二十二日', place: '遠江国 三方ヶ原', ceil: 4, town: '岐阜', boss: '平手汎秀', rel: 'nobutada' },
  { id: 'tonezaka', name: '刀根坂の戦い', cap: 250, year: '天正元年（1573）八月十三日', place: '越前国 刀根坂', ceil: 4, town: '岐阜', boss: '柴田勝家', rel: 'shibata' },
  { id: 'odani', name: '小谷城の戦い', cap: 250, year: '天正元年（1573）八月', place: '近江国 小谷城', ceil: 4, town: '岐阜', boss: '羽柴秀吉', rel: 'tokichiro' },
  { id: 'nagashima', name: '長島一向一揆', cap: 250, year: '天正二年（1574）九月', place: '伊勢国 長島', ceil: 4, town: '岐阜', boss: '柴田勝家', rel: 'shibata' },
  { id: 'shitaragahara', name: '長篠・設楽原の戦い', cap: 310, year: '天正三年（1575）五月二十一日', place: '三河国 設楽原', ceil: 4, town: '岐阜', boss: '鉄砲奉行 前田利家', rel: 'toshiie' },
  { id: 'echizen', name: '越前一向一揆・木ノ芽峠', cap: 250, year: '天正三年（1575）八月十五日', place: '越前国 木ノ芽峠', ceil: 4, town: '岐阜', boss: '丹羽長秀', rel: 'niwa' },
  { id: 'echizen_ikko', name: '越前・大滝寺の山狩り（伝承）', cap: 290, year: '天正三年（1575）八月', place: '越前国 大滝寺', ceil: 4, town: '岐阜', boss: '滝川一益', rel: 'nobutada' },
  { id: 'iwamura', name: '岩村城の戦い・水晶山', cap: 250, year: '天正三年（1575）十一月十日', place: '美濃国 岩村城', ceil: 4, town: '岐阜', boss: '河尻秀隆', rel: 'nobutada' },
  { id: 'tennoji', name: '天王寺の戦い', cap: 250, year: '天正四年（1576）五月七日', place: '摂津国 天王寺', ceil: 4, town: '安土', boss: '佐久間信盛', rel: 'akechi' },
  { id: 'saika', name: '雑賀攻め・小雑賀川', cap: 250, year: '天正五年（1577）二月', place: '紀伊国 小雑賀川', ceil: 4, town: '安土', boss: '堀秀政', rel: 'nobutada' },
  { id: 'tedorigawa', name: '手取川の戦い', cap: 250, year: '天正五年（1577）九月二十三日', place: '加賀国 手取川', ceil: 4, town: '安土', boss: '柴田勝家', rel: 'shibata', winWord: '手取川を渡り、生還', victoryCaption: '上杉が手取川を制した。柴田勢は南へ退いた' },
  { id: 'shigisan', name: '信貴山城の戦い', cap: 260, year: '天正五年（1577）十月十日', place: '大和国 信貴山城', ceil: 4, town: '安土', boss: '筒井順慶', rel: 'nobutada' },
  { id: 'kizugawa', name: '第二次木津川口の戦い', cap: 260, year: '天正六年（1578）十一月六日', place: '摂津国 木津川口の沖', ceil: 4, town: '安土', boss: '九鬼嘉隆', rel: 'nobutada' },
  { id: 'miki', name: '三木城・大村の合戦', cap: 260, year: '天正七年（1579）九月十日', place: '播磨国 三木', ceil: 4, town: '安土', boss: '羽柴秀吉', rel: 'tokichiro' },
  { id: 'arioka', name: '有岡城の戦い', cap: 260, year: '天正七年（1579）十月十五日', place: '摂津国 有岡城', ceil: 4, town: '安土', boss: '滝川一益', rel: 'tokichiro' },
  { id: 'iga', name: '天正伊賀の乱・比自山城', cap: 260, year: '天正九年（1581）九月', place: '伊賀国 比自山城', ceil: 4, town: '安土', boss: '丹羽長秀', rel: 'nobutada' },
  { id: 'tottori', name: '鳥取城の戦い', cap: 260, year: '天正九年（1581）九月〜十月', place: '因幡国 鳥取城', ceil: 4, town: '安土', boss: '羽柴秀吉', rel: 'tokichiro' },
  { id: 'takato', name: '高遠城の戦い', cap: 260, year: '天正十年（1582）三月二日', place: '信濃国 高遠城', ceil: 4, town: '安土', boss: '森長可', rel: 'nagayoshi' },
  { id: 'tano', name: '田野の戦い・天目山', cap: 260, year: '天正十年（1582）三月十一日', place: '甲斐国 田野', ceil: 4, town: '安土', boss: '滝川一益', rel: 'nobutada' },
  { id: 'honnoji', name: '本能寺の変', cap: 260, year: '天正十年（1582）六月二日', place: '山城国 京 本能寺', ceil: 4, town: '安土', boss: '織田信忠', rel: 'nobutada', winWord: '本能寺、落去', victoryCaption: '織田信長 死去　二条御所 落去　織田信忠 死去　急報伝達 成功' },   // 11/18 要件書51：「勝利」と呼ばない
];

// 筋書き（時代）。いま題の画面に出すのは織田家編だけ（SCENARIO_PICK）。ほかの筋書きは、前の保存の続きと、ほかの遊び方のために残す
export const SCENARIOS = {
  oda: {
    name: '織田家編', year: '永禄三年（1560）〜', faction: 'oda', mon: 'oda', town: '清洲城下',
    blurb: '織田家の足軽として、尾張の稲生の野から始める。織田家が戦ってきた戦を一つずつ越え、足軽大将へ',
    battles: ODA_LINE,
    ceil: ODA_LINE.map((b) => b.ceil),
  },
  nagashino: {
    name: '長篠編', year: '天正三年（1575）', faction: 'tokugawa', mon: 'tokugawa', town: '岡崎城下',
    blurb: '徳川家の足軽として、設楽原の馬防柵の内に立つ。武田の騎馬が寄せてくる',
    ceil: [1, 1, 2, 3, 4],
    // 作り終えた戦だけを並べる（未完成の戦は ready: false で外す）
    battles: [
      { id: 'nagashinojo', name: '長篠城籠城', cap: 160, year: '天正三年（1575）五月十四日', place: '三河国 長篠城' },
      { id: 'sune', name: '鳥居強右衛門の脱出', cap: 150, year: '天正三年（1575）五月十四日 夜', place: '三河国 長篠 豊川' },
      { id: 'tobinosu', name: '鳶ヶ巣山砦夜襲', cap: 180, year: '天正三年（1575）五月二十一日 夜明け', place: '三河国 鳶ヶ巣山' },
      { id: 'shitaragahara', name: '長篠・設楽原の戦い', cap: 270, year: '天正三年（1575）五月二十一日', place: '三河国 設楽原' },
      { id: 'suwahara', name: '諏訪原城攻め', cap: 230, year: '天正三年（1575）八月', place: '遠江国 諏訪原城' },
    ],
  },
  okehazama: {
    name: '桶狭間編', year: '永禄三年（1560）', faction: 'oda', mon: 'oda', town: '清洲城下',
    blurb: '織田家の足軽として、桶狭間の雨の中から出世を始める（以前からの三戦）',
    ceil: [1, 2, 4],
    battles: [
      { id: 'okehazama', name: '桶狭間の戦い', cap: 230, year: '永禄三年（1560）五月十九日', place: '尾張国 桶狭間' },
      { id: 'moribe', name: '森部の戦い', cap: 240, year: '永禄四年（1561）五月', place: '美濃国 森部' },
      { id: 'sunomata', name: '墨俣築城防衛', cap: 280, year: '永禄九年（1566）九月', place: '美濃国 墨俣' },
    ],
  },
  // 四つの筋書きのうち、長篠のほかの三つ（戦国大名の同じ筋書きにそろえる）。今は幕開けの一戦ずつ
  nobunaga_hoi: {
    name: '信長包囲網', year: '元亀元年（1570）', faction: 'oda', mon: 'oda', town: '岐阜城下',
    blurb: '織田家の足軽として、金ヶ崎の退き口から始まる。姉川、そして比叡山へ',
    ceil: [1, 2, 3],
    battles: [
      { id: 'kanegasaki', name: '金ヶ崎の退き口', cap: 170, year: '元亀元年（1570）四月二十八日', place: '越前国 金ヶ崎' },
      { id: 'anegawa', name: '姉川の戦い', cap: 250, year: '元亀元年（1570）六月二十八日', place: '近江国 姉川' },
      { id: 'hieizan', name: '比叡山攻め', cap: 200, year: '元亀二年（1571）九月十二日', place: '近江国 比叡山 延暦寺' },
    ],
  },
  sekigahara: {
    name: '関ヶ原', year: '慶長五年（1600）', faction: 'tokugawa', mon: 'tokugawa', town: '江戸城下',
    blurb: '東軍の足軽として、朝霧の関ヶ原に立つ。松尾山の小早川はまだ動かない',
    ceil: [1],
    battles: [
      { id: 'sekigahara', name: '関ヶ原の戦い', cap: 200, year: '慶長五年（1600）九月十五日', place: '美濃国 関ヶ原' },
    ],
  },
  osaka: {
    name: '大坂の陣', year: '慶長十九年（1614）', faction: 'tokugawa', mon: 'tokugawa', town: '伏見城下',
    blurb: '徳川方の足軽として、大坂城の南に突き出た出丸――真田丸へ寄せる',
    ceil: [1, 2],
    battles: [
      { id: 'sanadamaru', name: '真田丸の戦い', cap: 200, year: '慶長十九年（1614）十二月四日', place: '摂津国 大坂 真田丸' },
      { id: 'domyoji', name: '道明寺の戦い', cap: 210, year: '慶長二十年（1615）五月六日', place: '河内国 道明寺' },
    ],
  },
  // 攻城戦 MVP（docs/siege-plan.md F2）。題の画面には出さず、lord.js の「信長で遊ぶ」一覧から入る
  siege_mvp: {
    name: '攻城 MVP', year: '天正三年（1575）', faction: 'oda', mon: 'oda', town: '岐阜城下',
    blurb: '明智光秀の手として、木ノ芽峠の一揆の砦へ攻め上る',
    ceil: [4],
    battles: [
      { id: 'kinome', name: '木ノ芽峠の砦攻め', cap: 300, year: '天正三年（1575）八月', place: '越前国 木ノ芽峠' },
      { id: 'hiei_mtn', name: '比叡山攻め（縄張り版）', cap: 260, year: '元亀二年（1571）九月十二日', place: '近江国 比叡山 延暦寺' },
      { id: 'takato_siege', name: '高遠城攻め（縄張り版）', cap: 320, year: '天正十年（1582）三月二日', place: '信濃国 高遠城' },
      { id: 'echizen_ikko', name: '越前一向一揆の山の寺攻め', cap: 290, year: '天正三年（1575）八月', place: '越前国 大滝寺' },
    ],
  },
  // 戦闘システムの試し（docs/battle-system-plan.md 3 章）。題の画面・SCENARIO_ORDER・lord.js の一覧には出さない（tools/mvp/*.js が newGame で直に入る）
  system_mvp: {
    name: '戦の試し', year: '天正三年（1575）', faction: 'oda', mon: 'oda', town: '岐阜城下',
    blurb: '備・侍大将・士気・後詰の動きを確かめる試しの野',
    ceil: [4],
    battles: [
      { id: 'mvp_yasen', name: '試しの野（備の動き）', cap: 250, year: '天正三年（1575）', place: '試しの野' },
      { id: 'mvp_shiro', name: '試しの城攻め（備の動き）', cap: 250, year: '天正三年（1575）', place: '試しの城' },
      { id: 'mvp_toride', name: '試しの砦攻め（備の動き）', cap: 250, year: '天正三年（1575）', place: '試しの砦' },
      { id: 'mvp_rojo', name: '試しの出来事（籠城）', cap: 150, year: '天正三年（1575）', place: '試しの城' },
    ],
  },
  // 第二章「豊臣編」（kaito 11/1・docs/chapter2_toyotomi.md）。並びは toyotomi_line.js。題の画面（SCENARIO_PICK）へ出すのは取り込みの後
  toyotomi: {
    name: '豊臣編', year: '天正十年（1582）〜', faction: 'toyotomi', mon: 'toyotomi',   // 11/17 kaito K360③：豊臣編で自分の組と味方の旗が永楽銭（織田）になっていた
    town: '大坂城下',
    blurb: '本能寺の後、羽柴秀吉に付いて天下統一まで戦う',
    battles: TOYOTOMI_LINE.map((b) => ({ cap: 240, place: '', ...b, year: typeof b.year === 'number' ? `${b.year}年` : b.year })),
    // 11/18 kaito「大名は豊臣編の途中」：山崎〜長久手の四戦は上限 4（武将まで）、紀州（千石堀）から上限 5（大名まで。merit.js の cap）
    ceil: TOYOTOMI_LINE.map((b, i) => (i < 4 ? 4 : 5)),
  },
  // 第三章「徳川編」（kaito 11/1・docs/chapter3_tokugawa.md）。並びは tokugawa_line.js。題の画面（SCENARIO_PICK）へは戦が揃うまで出さない
  tokugawa: {
    name: '徳川編', year: '慶長五年（1600）〜', faction: 'tokugawa', mon: 'tokugawa',   // 11/17 kaito K360③：徳川編で自分の組と味方の旗が永楽銭（織田）になっていた
    town: '江戸城下',
    blurb: '豊臣の世が崩れ、徳川に付いて関ヶ原から大坂の陣まで戦う',
    battles: TOKUGAWA_LINE.map((b) => ({ cap: 240, place: '', ...b, year: typeof b.year === 'number' ? `${b.year}年` : b.year })),
    ceil: TOKUGAWA_LINE.map(() => 5),   // 11/18 徳川編は上限 5（大名まで）
  },
  // 武田編（K563・docs/chapter_takeda.md）。並びは takeda_line.js。題の画面（SCENARIO_PICK）へは数戦そろってから出す
  takeda: {
    name: '武田編', year: '永禄三年（1560）〜', faction: 'takeda', mon: 'takeda',
    town: '甲府',
    blurb: '武田の足軽として、川中島から天目山まで戦う',
    battles: TAKEDA_LINE.map((b) => ({ cap: 240, place: '', ...b, year: typeof b.year === 'number' ? `${b.year}年` : b.year })),
    ceil: TAKEDA_LINE.map(() => 5),
  },
  // 上杉編（K563・12月頭・docs/chapter_uesugi.md）。並びは uesugi_line.js（軽い型 light_battle.js）。題の画面（SCENARIO_PICK）へは戦が揃うまで出さない
  uesugi: {
    name: '上杉編', year: '天文二十二年（1553）〜', faction: 'uesugi', mon: 'uesugi',
    town: '春日山城下',
    blurb: '長尾景虎（上杉謙信）に付き、川中島から関東・北陸へ戦う',
    battles: UESUGI_LINE.map((b) => ({ cap: 240, place: '', ...b, year: typeof b.year === 'number' ? `${b.year}年` : b.year })),
    ceil: UESUGI_LINE.map(() => 4),
  },
  // 伊達家編「若き独眼竜」（H3・K637・docs/house_date.md）。並びは date_line.js（軽い型）。題の画面（SCENARIO_PICK）へは戦が揃うまで出さない
  date: {
    name: '伊達編', year: '天正九年（1581）〜', faction: 'date', mon: 'date',
    town: '米沢城下',
    blurb: '若い伊達政宗の馬印に付き、奥州の戦を駆ける',
    battles: DATE_LINE.map((b) => ({ cap: 240, place: '', ...b, year: typeof b.year === 'number' ? `${b.year}年` : b.year })),
    ceil: DATE_LINE.map(() => 4),
  },
  // 島津家編（H3・K637・docs/house_shimazu.md）。並びは shimazu_line.js（軽い型 light_battle.js）。題の画面（SCENARIO_PICK）へは戦が揃うまで出さない
  shimazu: {
    name: '島津家編', year: '元亀三年（1572）〜', faction: 'shimazu', mon: 'shimazu',
    town: '内城城下',
    blurb: '薩摩の島津の足軽として、木崎原から関ヶ原の退き口まで戦う',
    battles: SHIMAZU_LINE.map((b) => ({ cap: 240, place: '', ...b, year: typeof b.year === 'number' ? `${b.year}年` : b.year })),
    ceil: SHIMAZU_LINE.map(() => 5),
  },
  // H3 毛利家編「海と調略」（K637・docs/house_mori.md）。並びは mori_line.js（軽い型）。題の画面（SCENARIO_PICK）へは数戦そろってから出す
  mori: {
    name: '毛利家編', year: '弘治元年（1555）〜', faction: 'mori', mon: 'mori',
    town: '吉田郡山城下',
    blurb: '安芸の国人・毛利元就の足軽として、厳島から中国の覇へ戦う',
    battles: MORI_LINE.map((b) => ({ cap: 240, place: '', ...b, year: typeof b.year === 'number' ? `${b.year}年` : b.year })),
    ceil: MORI_LINE.map(() => 4),
  },
  // H3・H8 北条家編「籠城と支城の網」（K637・docs/house_hojo.md）。並びは hojo_line.js（軽い型）。仕組み「狼煙の網」は戦の中（b_h02_odawara_k.js）
  hojo: {
    name: '北条家編', year: '永禄四年（1561）〜', faction: 'hojo', mon: 'hojo',
    town: '小田原城下',
    blurb: '相模の足軽として、北条の城と支城の網を守り抜く',
    battles: HOJO_LINE.map((b) => ({ cap: 240, place: '', ...b, year: typeof b.year === 'number' ? `${b.year}年` : b.year })),
    ceil: HOJO_LINE.map(() => 4),
  },
  // H3 今川家編「大軍の綻び」（K637・docs/house_imagawa.md）。並びは imagawa_line.js（軽い型）。最初の一戦は桶狭間（今川の側）
  imagawa: {
    name: '今川家編', year: '天文五年（1536）〜', faction: 'imagawa', mon: 'imagawa',
    town: '駿府城下',
    blurb: '駿河の今川義元の足軽として、大軍の列を束ねて尾張へ進む',
    battles: IMAGAWA_LINE.map((b) => ({ cap: 240, place: '', ...b, year: typeof b.year === 'number' ? `${b.year}年` : b.year })),
    ceil: IMAGAWA_LINE.map(() => 4),
  },
  // H3 長宗我部家編「一領具足」（K637・docs/house_chosokabe.md）。並びは chosokabe_line.js（軽い型）。一戦目は中富川（呼び集め）、前後は岡豊の城下
  chosokabe: {
    name: '長宗我部家編', year: '永禄三年（1560）〜', faction: 'chosokabe', mon: 'chosokabe',
    town: '岡豊城下',
    blurb: '土佐の一領具足として、元親の槍に付いて四国を駆ける',
    battles: CHOSOKABE_LINE.map((b) => ({ cap: 240, place: '', ...b, year: typeof b.year === 'number' ? `${b.year}年` : b.year })),
    ceil: CHOSOKABE_LINE.map(() => 4),
  },
  // もしも編（K664・K671・docs/chapter_if.md）。並びは if_line.js。題の画面（SCENARIO_PICK）へは落ち0の通しと実機の動画が揃ってから出す（K576）
  moshimo: {
    name: 'もしも編', year: '天正三年（1575）〜', faction: 'oda', mon: 'oda',
    town: '岐阜城下',
    blurb: '史実と違う「もしも」の戦。長篠で徳川が旗を返したら',
    battles: IF_LINE.map((b) => ({ cap: 240, place: '', ...b, year: typeof b.year === 'number' ? `${b.year}年` : b.year })),
    ceil: IF_LINE.map(() => 4),
  },
};
// SCENARIO_PICK：題の画面で「新しく始める」時に選べる筋書き（いまは織田家編だけ。一つなら選ぶ歩は飛ばす）
// SCENARIO_ORDER：前からある筋書き（前の保存の続き・侍大将で出陣・図鑑・テストプレイで使う。題の画面の選択には出さない）
export const SCENARIO_PICK = ['oda', 'toyotomi', 'mori', 'shimazu', 'date', 'imagawa', 'chosokabe', 'hojo', 'takeda', 'uesugi'];   // 11/24 Sanae：長宗我部（中富川の一戦）も家紋で並べる   // H3（11/24）：毛利・島津・伊達を家選びへ（家紋つき。購入の品は無く鍵なし）
export const SCENARIO_ORDER = ['nagashino', 'nobunaga_hoi', 'sekigahara', 'osaka', 'okehazama', 'siege_mvp', 'toyotomi'];

// 各戦の後に到達できる身分の上限。BATTLES と RANK_CEIL は、いま遊んでいる筋書きの中身に入れ替わる（同じ配列のまま中身だけ）
export const RANK_CEIL = [];
export const BATTLES = [];
let scnKey = null;
export function scenario() { return SCENARIOS[scnKey || 'okehazama']; }
export function scenarioKey() { return scnKey || 'okehazama'; }
export function setScenario(k) {
  if (!SCENARIOS[k]) k = 'okehazama';
  if (k === scnKey) return;
  scnKey = k;
  const sc = SCENARIOS[k];
  const bs = sc.battles.filter((b) => READY.has(b.id) && (preOn || !b.pre));
  BATTLES.splice(0, BATTLES.length, ...bs);
  // 身分の上限：戦ごとに ceil を持つ筋書き（織田家編）はその数。無ければ、並んだ戦の数に合わせて後ろの段から使う（最後の戦のあとで足軽大将に届くように）
  if (bs.every((b) => b.ceil != null)) RANK_CEIL.splice(0, RANK_CEIL.length, ...bs.map((b) => b.ceil));
  else RANK_CEIL.splice(0, RANK_CEIL.length, ...sc.ceil.slice(sc.ceil.length - bs.length));
  for (const f of scnListeners) f(k);
}
const scnListeners = [];
// 尾張統一戦（ODA_LINE の pre）を並びに入れるか。遊ぶ保存が替わる時に usePre(G) で合わせる
let preOn = true;
export function usePre(g) {
  const on = !g || !!g.owari || (g.scenario || 'okehazama') !== 'oda';
  if (on === preOn) return;
  preOn = on;
  if (scnKey) { const k = scnKey; scnKey = null; setScenario(k); }
}
// その保存の戦の並び（前からの織田家編の保存は、尾張統一戦を除く）
export function lineOf(g) {
  const sc = SCENARIOS[(g && g.scenario) || 'okehazama'] || SCENARIOS.okehazama;
  return sc.battles === ODA_LINE && !(g && g.owari) ? ODA_LINE.filter((b) => !b.pre) : sc.battles;
}
// 遊べる戦（battles.js が中身を持つもの）
const READY = new Set();
// その筋書きに遊べる戦が一つでもあるか（無い筋書きはタイトルに出さない）
export function scenarioReady(k) { return !!SCENARIOS[k] && SCENARIOS[k].battles.some((b) => READY.has(b.id)); }
export function markReady(ids) { for (const id of ids) READY.add(id); if (scnKey) { const k = scnKey; scnKey = null; setScenario(k); } }
export function onScenario(f) { scnListeners.push(f); if (scnKey) f(scnKey); }
setScenario('okehazama');

export const ITEMS = {
  spear0: { slot: 'weapon', name: '数打の槍', note: '足軽に貸し与えられる数打ちの槍。穂は短く、柄は竹を束ねた物', mult: 1.0, reach: 0 },
  spear1: { slot: 'weapon', name: '上質な槍', note: '鍛えのよい穂先で、突くと深く通る（威力 +20%）', mult: 1.2, reach: 0, cost: 12 },
  spear2: { slot: 'weapon', name: '大身槍', note: '穂先が一尺を超える重い槍。一突きは重いが、突いた後の戻りが遅い（威力 +35%・間合い +0.3・突きの間 2割長い）', mult: 1.35, reach: 0.3, cd: 1.2, cost: 22 },
  spear3: { slot: 'weapon', name: '長柄槍', note: '三間を超える長柄。敵より先に届くが、懐に入られると扱えない。組で並べて槍衾にすると真価（間合い +0.8・威力 +10%）', mult: 1.1, reach: 0.8, cd: 1.1, close: 0.45, cost: 18 },
  spear4: { slot: 'weapon', name: '十文字槍', note: '穂の根元の両脇に鎌刃を張り出した槍。突きは素槍と同じ。後ろへ押しながら突けば鎌で引っかけて引き倒し（騎馬武者も鞍から崩す）、横へ押しながら突けば鎌で二人をまとめて薙ぐ（威力 +15%・間合い +0.1）', mult: 1.15, reach: 0.1, cd: 1.05, cost: 26, jumonji: true },
  spear5: { slot: 'weapon', name: '短槍', note: '柄を詰めた手槍。突きの戻りが速く、乱戦で扱いやすい（突きの間 15%短い・威力 −5%）', mult: 0.95, reach: 0, cd: 0.85, cost: 9 },   // K598 問屋（乱戦向き）
  hat0: { slot: 'hat', name: '陣笠', note: '竹と紙を漆で固めた笠。日と雨を避けるだけの物（守り 0%）', def: 0, look: 'jingasa' },
  hat1: { slot: 'hat', name: '塗り陣笠', note: '漆を厚く塗り重ねた笠。浅い斬りなら滑らせる（守り 4%）', def: 0.04, look: 'jingasa_n' },
  hat2: { slot: 'hat', name: '頭形兜', note: '鉄の板を打ち合わせた兜。頭への一撃を受け止める（守り 10%）', def: 0.10, look: 'kabuto', cost: 14 },
  hat3: { slot: 'hat', name: '前立付き兜', note: '頭形兜に金の前立。遠くからでも組の者が主を見つけられる（守り 12%）', def: 0.12, look: 'kabuto_m', cost: 30, minRank: 2 },
  body0: { slot: 'body', name: '簡素な胴具足', note: '革と薄い鉄の簡素な胴。守りは薄いが軽く、走っても息が上がりにくい（守り 0%・気力の減り −15%）', def: 0, look: 0 },
  body1: { slot: 'body', name: '胴丸', note: '体に巻く胴丸。脇まで小札が覆い、槍の突きを滑らせる（守り 15%）', def: 0.15, look: 1, cost: 16 },
  body2: { slot: 'body', name: '桶側胴', note: '鉄板を桶のように綴じた朱威の胴。鉄砲玉も止めるが重く、走ると息が上がる（守り 25%・気力の減り +3割）', def: 0.25, look: 2, cost: 28, minRank: 2 },
  kote: { slot: 'arm', name: '籠手', note: '鎖と鉄の板を縫い付けた袖。腕への斬りを防ぐ（守り 8%）', def: 0.08, cost: 8 },
  haidate: { slot: 'thigh', name: '佩楯', note: '腿を覆う前掛けの小札。低い突きから腿を守る（守り 5%）', def: 0.05, cost: 6 },
  suneate: { slot: 'shin', name: '脛当', note: '脛を覆う鉄の板。足元を払う槍を受ける（守り 4%）', def: 0.04, cost: 5 },
  katana: { slot: 'side', name: '打刀', note: '数字キー2で持ち替え。速い斬撃、構えて左で突き。受け流しやすい', cost: 10 },
  haori: { slot: 'coat', name: '陣羽織', note: '具足の上に羽織る陣羽織。組の者が主の姿を見て奮い立つ（組の士気 +5）', cost: 18, minRank: 2 },
  // 飛び道具（持っていれば戦の中で持ち替える。数字キー3・4）
  teppo: { slot: 'gun', name: '火縄銃', note: '数字キー3で持ち替え。攻撃の釦を押し続けて狙い、離して撃つ。撃った後は自動で弾を込める。雨では火縄が湿る', cost: 30 },
  yumi: { slot: 'bow', name: '弓', note: '数字キー4で持ち替え。左を押して引き絞り、離して射る。遠くへは山なりに飛ぶ', cost: 8 },
};

// 昇進時に下賜される装備（要件 §4）
export const GRANTS = {
  1: ['hat1', 'spear1'],
  2: ['hat2', 'body1', 'katana'],
  4: ['hat3'],
};

// 部下の名前
const GIVEN = ['太郎左', '与作', '権六', '源太', '孫七', '又八', '甚兵衛', '勘助', '彦三', '小平次', '久蔵', '藤八', '平助', '吉蔵', '伝七', '新六', '市兵衛', '長吉', '佐吉', '茂助', '半蔵', '喜三郎', '惣次', '留吉', '善六', '兵太', '弥助', '六郎', '清蔵', '亀吉'];
// 12/27 束2：名が 30 では組 20 の半分が討たれると今の戦の討死の名を引き直すので、名を 20 足す（?mk1227a の時だけ。英語は i18n_en_f15_1212.js・i18n_en_castles_f11.js）
export const GIVEN_MORE = ['藤次', '五平', '嘉兵衛', '庄八', '伊助', '万吉', '次郎作', '猪之助', '鶴松', '七蔵', '角兵衛', '与次', '文七', '熊蔵', '源七', '千吉', '由蔵', '左平次', '金六', '太兵衛'];
export function recruitName(G) {
  const used = new Set((G.roster || []).map((r) => r.name));
  const MK = typeof globalThis.__k71off === 'function' && !globalThis.__k71off('mk1227a') || typeof location !== 'undefined' && /[?&]k1756c4=1/.test(location.search);
  const free = (MK ? GIVEN.concat(GIVEN_MORE) : GIVEN).filter((n) => !used.has(n));
  // 12/27 文句表の束2（12 戦 14 件「新規配属に、討死したばかりの名がまた並ぶ」）：名簿は補う前に討死の者を落とすので、討死の名がそのまま引けた。
  //   討死したことの無い名を先に、無ければ一番昔に討死した名から引く（名の数 30 に組 20 で足りない時も、今の戦の討死の名は最後）。?try=1 の陰（?mk1227a=0 で前）
  if (MK && free.length) {
    const fl = G.fallen || [], when = (n) => fl.lastIndexOf(n);   // -1＝討死したことが無い
    const best = Math.min(...free.map(when));
    const fresh = free.filter((n) => when(n) === best);
    return fresh[Math.floor(Math.random() * fresh.length)];
  }
  const pool = free.length ? free : GIVEN;
  return pool[Math.floor(Math.random() * pool.length)];
}
export function newRecruit(G, kind = 'spear') {
  return { id: Math.random().toString(36).slice(2, 8), name: recruitName(G), kind, battles: 0, kills: 0, alive: true };
}
// 名簿を組の人数に合わせる（足りなければ新しい足軽を加える）
export function fillRoster(G, spearN, bowN) {
  G.roster = (G.roster || []).filter((r) => r.alive);
  const added = [];
  const need = (kind, n) => {
    const have = G.roster.filter((r) => r.kind === kind).length;
    for (let i = have; i < n; i++) { const r = newRecruit(G, kind); G.roster.push(r); added.push(r); }
  };
  need('spear', spearN);
  need('bow', bowN);
  return added;
}

export const TITLES = {
  firstBlood: { name: '初陣の功', note: '初めて敵を討ち取った' },
  parry10: { name: '受けの名人', note: '一つの戦で10回受け流した' },
  noHead: { name: '下知を守る者', note: '桶狭間で一つも首を取らずに勝った' },
  allAlive: { name: '一人も死なせず', note: '部下を一人も失わずに戦を終えた' },
  flank2: { name: '横槍の名手', note: '一つの戦で側面攻撃を2回決めた' },
  busho: { name: '大将首', note: '敵の武将を自ら討ち取った' },
  rescue: { name: '恩人', note: '囲まれた味方を救った' },
  perfect: { name: '鉄壁', note: '墨俣で柵を一本も破らせなかった' },
  combo: { name: '三段突き', note: '連続突きの三撃目を20回当てた（通算）' },
  veteran: { name: '古参を率いる', note: '三つの戦を生き抜いた部下がいる' },
  noViolation: { name: '忠勤', note: '最後の戦まで、一度も命令違反をしなかった' },
  taisho: { name: '足軽大将', note: '足軽大将に上り詰めた' },
  drill: { name: '稽古熱心', note: '桶狭間の手ほどきをすべて終えた' },
};

export function newGame(name, difficulty = 'normal', scn = 'oda') {
  return {
    v: 2,
    scenario: scn,
    ...(scn === 'oda' ? { owari: 1 } : {}),
    tomo: [],
    slot: S.slot,
    journal: [],
    difficulty,
    roster: [],
    titles: [],
    life: { parries: 0, thirds: 0, violations: 0, kills: 0 },
    name: name || '弥五郎',
    rank: 0,
    merit: 0,
    superior: 50,
    kan: 0,
    stats: { spear: 1, vit: 1, lead: 1 },
    owned: ['spear0', 'hat0', 'body0'],
    equip: { weapon: 'spear0', hat: 'hat0', body: 'body0', arm: null, thigh: null, shin: null, coat: null },
    aijirushi: null,
    battle: 0,
    injured: false,
    actions: 2,
    rel: {
      genpachi: { trust: 50, like: 50 },
      yashichi: { trust: 50, like: 55 },
      osawa: { trust: 45, like: 50 },
      tokichiro: { trust: 40, like: 50 },
      okudaira: { trust: 45, like: 50 },
      sakai: { trust: 40, like: 50 },
      okubo: { trust: 45, like: 50 },
    },
    talked: {},
    history: [],
    feedback: null,
  };
}

// 古い保存データに新しい項目を補う
export function migrate(G) {
  if (!G) return G;
  G.difficulty = G.difficulty || 'normal';
  G.roster = G.roster || [];
  G.titles = G.titles || [];
  G.life = Object.assign({ parries: 0, thirds: 0, violations: 0, kills: 0 }, G.life || {});
  G.equip = Object.assign({ arm: null, thigh: null, shin: null, coat: null }, G.equip || {});
  G.best = G.best || [];
  G.journal = G.journal || [];
  // 筋書きを持たない古い保存は桶狭間編
  G.scenario = G.scenario || 'okehazama';
  // 長篠編の上官との仲（古い保存にも足しておく）
  G.rel = G.rel || {};
  for (const k of ['genpachi', 'yashichi', 'osawa', 'tokichiro', 'okudaira', 'sakai', 'okubo']) G.rel[k] = G.rel[k] || { trust: 45, like: 50 };
  if (G.slot === undefined) G.slot = 0;
  G.v = 2;
  return G;
}

export function hasItem(G, id) { return G.owned.includes(id); }

export function equipDef(G) {
  let d = 0;
  for (const k of ['hat', 'body', 'arm', 'thigh', 'shin']) if (G.equip[k]) d += ITEMS[G.equip[k]].def || 0;
  return d;
}

// 保存の枠は三つ（一つ目は以前の保存と同じ場所）
const SAVE_KEY = 'sengoku-risshin-save-v1';
const slotKey = (i) => (i ? `${SAVE_KEY}-s${i}` : SAVE_KEY);
export function save(G) {
  if (!G || G.practice) return;   // 保存する物が無い時は何もしない
  try {
    const k = slotKey(G.slot ?? S.slot);
    // 前の保存を一つ写しておく（壊れたときに戻せるように）
    const prev = localStorage.getItem(k);
    if (prev) localStorage.setItem(k + '-bak', prev);
    localStorage.setItem(k, JSON.stringify(G));
  } catch (e) { /* 保存できない環境 */ }
}
export function load(i = S.slot) {
  let s = null;
  try { s = localStorage.getItem(slotKey(i)); } catch (e) { return null; }
  if (!s) return null;
  try { return migrate(JSON.parse(s)); } catch (e) {
    // 読めなければ一つ前の写しから戻す
    try { const b = localStorage.getItem(slotKey(i) + '-bak'); return b ? migrate(JSON.parse(b)) : null; } catch (e2) { return null; }
  }
}
export function loadAll() { return [0, 1, 2].map((i) => load(i)); }
export function clearSave(i = S.slot) { try { localStorage.removeItem(slotKey(i)); localStorage.removeItem(slotKey(i) + '-bak'); } catch (e) { /* noop */ } }

// ---------------- 戦功 ----------------
export class MeritTracker {
  constructor(battleIndex) {
    this.battle = BATTLES[battleIndex];
    this.c = { ashigaru: 0, samurai: 0, heads: 0, subKills: 0, flank: 0, rescue: 0, denrei: 0, flag: 0, point: 0, capture: 0 };
    this.busho = [];
    this.side = [];
    // 特別戦功は一つの戦に幾つも入る（t.special = {...} で足す。同じ名の物は置き換える。808）
    this.specials = [];
    this.main = null;
    this.violations = [];
    this.pursuits = 0;
    this.boldWins = 0;   // 下知に背いたうえで大きな働き（敵将・敵旗・拠点）を上げた数（要件17）
    this.subsInit = 0;
    this.subsAlive = 0;
  }

  set special(v) {
    if (!v) { this.specials = []; return; }
    const i = this.specials.findIndex((x) => x.label === v.label);
    if (i >= 0) this.specials[i] = v; else this.specials.push(v);
  }
  get special() { return this.specials[this.specials.length - 1] || null; }

  lines() {
    const L = [];
    const c = this.c;
    if (c.ashigaru) {
      const n = c.ashigaru;
      const pts = Math.min(n, 10) * 2 + Math.max(0, Math.min(n, 30) - 10);
      L.push({ label: '敵足軽撃破', detail: `${n}人${n > 30 ? '（上限）' : n > 10 ? '（逓減）' : ''}`, pts });
    }
    if (c.samurai) L.push({ label: '敵侍撃破', detail: `${c.samurai}人${c.samurai > 6 ? '（上限）' : ''}`, pts: Math.min(c.samurai, 6) * 5 });
    for (const b of this.busho) L.push({ label: '敵武将撃破', detail: b, pts: 30 });
    if (c.heads) L.push({ label: '首級獲得', detail: `${c.heads}${c.heads > 2 ? '（上限）' : ''}`, pts: Math.min(c.heads, 2) * 10 });
    if (c.denrei) L.push({ label: '伝令成功', detail: '', pts: 15 * c.denrei });
    if (c.rescue) L.push({ label: '味方救援', detail: '', pts: 20 * c.rescue });
    if (c.point) L.push({ label: '指示地点の確保', detail: '', pts: 15 });
    if (c.capture) L.push({ label: '拠点制圧', detail: '', pts: 30 * c.capture });
    if (c.flag) L.push({ label: '敵旗奪取', detail: '', pts: 15 * c.flag });
    for (const sp of this.specials) L.push({ label: sp.label, detail: '特別戦功', pts: sp.pts, sp: true });
    for (const s of this.side) L.push({ label: '副任務達成', detail: s, pts: 20 });
    if (this.main === true) L.push({ label: '任務達成', detail: '', pts: 50 });
    // 歴史の負け戦（金ヶ崎・三方ヶ原・天王寺・本能寺など）は、負けても生きて退き、組を連れ帰った事を重く数える（専門家3 combat.md 4章）
    if (this.main === false) L.push({ label: '任務失敗', detail: this.histLoss ? '歴史の負け戦' : '', pts: this.histLoss ? -10 : -30 });
    if (this.histLoss && this.retreatOk && this.finalized) L.push({ label: '退きの成功', detail: '負け戦から生きて戻った', pts: 40 });
    if (c.subKills) L.push({ label: '部下の撃破', detail: `${c.subKills}人（2人ごとに+1）`, pts: Math.min(20, Math.floor(c.subKills / 2)) });
    if (c.flank) L.push({ label: '側面攻撃成功', detail: `${c.flank}回${c.flank > 2 ? '（上限）' : ''}`, pts: Math.min(c.flank, 2) * 25 });
    // 部下生存率は戦の終了時にのみ計上する
    if (this.subsInit > 0 && this.finalized) {
      const r = this.subsAlive / this.subsInit;
      const pct = `${this.subsAlive}/${this.subsInit}人（${Math.round(r * 100)}%）`;
      const k = this.histLoss ? 2 : 1;
      if (r >= 0.8) L.push({ label: '部下生存率', detail: pct, pts: 30 * k });
      else if (r >= 0.6) L.push({ label: '部下生存率', detail: pct, pts: 15 * k });
      else if (r < 0.5) L.push({ label: '部下生存率50%未満', detail: pct, pts: -20 });
      else L.push({ label: '部下生存率', detail: pct, pts: 0 });
    }
    for (const v of this.violations) L.push({ label: '命令違反', detail: v, pts: -15 });
    for (let i = 0; i < this.pursuits; i++) L.push({ label: '勝手な追撃', detail: '', pts: -10 });
    // 軍令違反でも、背いた先で大きな働きを上げれば抜け駆けの功名として大きく数える（要件17。すぐ負けにはしない）
    for (let i = 0; i < (this.boldWins || 0); i++) L.push({ label: '抜け駆けの功名', detail: '下知に背いたが大きな働きを上げた', pts: 30 });
    // 下知を一度も破らずに務めを果たした（戦の終わりにだけ）
    if (this.finalized && this.main === true && !this.violations.length && !this.pursuits) L.push({ label: '下知を守り通した', detail: '命令違反・勝手な追撃なし', pts: 10 });
    for (const l of L) { l.cat = meritCat(l); if (l.label === '敵武将撃破' || l.sp) l.big = true; }
    return L;
  }

  raw() { return this.lines().reduce((a, l) => a + l.pts, 0); }
  total() { return Math.max(0, Math.min(this.battle.cap, this.raw())); }

  superiorDelta() {
    let d = 0;
    if (this.main === true) d += 10;
    if (this.main === false) d -= 15;
    d += 5 * (this.side.length + this.c.denrei + this.c.rescue);
    d -= 10 * this.violations.length;
    d -= 5 * this.pursuits;
    d += 15 * (this.boldWins || 0);
    // K1756-76（b2）：一戦で 50→100 と倍になった（脇の手柄の数に上限が無い）。目標を全部果たした戦でなければ一戦の上がりは 25 まで。?k1756b2=0 で前
    if (!this.allGoals && !/[?&]k1756b2=0(&|$)/.test(globalThis.location?.search || '')) d = Math.min(d, 25);
    return d;
  }
}

// 戦功の四つの区分：武（自ら戦う）・任（任務）・将（組の指揮）・忠（下知を守る）
export const MERIT_CATS = ['武', '任', '将', '忠'];
const CAT_OF = {
  敵足軽撃破: '武', 敵侍撃破: '武', 敵武将撃破: '武', 首級獲得: '武',
  伝令成功: '任', 味方救援: '任', 指示地点の確保: '任', 拠点制圧: '任', 敵旗奪取: '任', 副任務達成: '任', 任務達成: '任', 任務失敗: '任',
  部下の撃破: '将', 側面攻撃成功: '将', 部下生存率: '将', 部下生存率50未満: '将', 退きの成功: '将',
  命令違反: '忠', 勝手な追撃: '忠', 追い討ち: '武', 抜け駆けの功名: '武', 下知を守り通した: '忠', 敵前逃亡: '忠',
};
export function meritCat(l) { return CAT_OF[l.label] || CAT_OF[String(l.label).replace('%', '')] || '任'; }

// その戦の上官（人間関係の鍵）。戦の表に rel があればそれ（織田家編）
const BOSS_REL = { nagashino: ['okudaira', 'sakai', 'okubo', 'okubo'], okehazama: ['genpachi', 'osawa', 'tokichiro'] };
// 人間関係の値を補う（古い保存には尊敬・警戒が無いので、無ければ作る）
export function relOf(G, k) {
  G.rel = G.rel || {};
  const R = G.rel[k] = G.rel[k] || { trust: 45, like: 50 };
  if (R.respect == null) R.respect = 40;
  if (R.wary == null) R.wary = 15;
  return R;
}

export function verdictFor(total) {
  if (total >= 150) return '「比類なき働きである」';
  if (total >= 110) return '「目覚ましい働きである」';
  if (total >= 80) return '「よう働いた」';
  return '「今一歩であった」';
}

const UNLOCKS = {
  1: '小隊指揮（5人）・合印の旗',
  2: '15人の組・弓隊の編入・陣形・打刀・頭形兜',
  3: '20人の組',
  4: '30人を率いる足軽大将・前立付き兜・馬屋（次の段階）',
};

// 褒美の銭の内訳（貫）。label・detail・kan の行を返す
export function payLines(G, tr, total, rank = G.rank) {
  const L = [];
  const c = tr.c;
  const r3 = (v) => Math.round(v * 1000) / 1000;
  L.push({ label: '恩賞', detail: `戦功${total}`, kan: r3(total * 0.06) });
  if (tr.main === true) L.push({ label: '任務の褒美', detail: '', kan: 2 });
  const kill = Math.min(c.ashigaru || 0, 20) * 0.1 + Math.min(c.samurai || 0, 6) * 0.4 + tr.busho.length * 3;
  if (kill) L.push({ label: '討ち取り', detail: `足軽${c.ashigaru || 0}・侍${c.samurai || 0}${tr.busho.length ? `・武将${tr.busho.length}` : ''}`, kan: r3(kill) });
  let spoil = (c.heads || 0) * 1 + (c.flag || 0) * 1.5 + (c.capture || 0) * 2;
  const chugen = tomoAlive(G).some((t) => t.kind === 'chugen');
  if (chugen) spoil = spoil * 1.3 + 0.3;
  if (spoil) L.push({ label: '分捕り', detail: chugen ? '中間が荷を担いで持ち帰った分も' : '首・旗・拠点', kan: r3(spoil) });
  L.push({ label: '禄', detail: `${(RANKS[rank] || RANKS[0]).name}の扶持`, kan: (RANKS[rank] || RANKS[0]).roku || 1 });
  const T = tomoAlive(G);
  const wage = T.reduce((a, t) => a + ((TOMO[t.kind] || {}).wage || 0), 0);
  if (wage) L.push({ label: '供の給金', detail: `${T.length}人`, kan: r3(-wage) });
  return L;
}

// 評定の区切り（戦功の上限に対する割合）。任務を果たせなければ丙
export const GRADE_CUT = [['甲上', 0.85], ['甲', 0.65], ['乙', 0.45]];

export function settle(G, tr, battleIndex) {
  const lines = tr.lines();
  const raw = tr.raw();
  const total = tr.total();
  const before = { rank: G.rank, merit: G.merit, superior: G.superior };
  G.merit += total;
  G.superior = Math.max(0, Math.min(100, G.superior + tr.superiorDelta()));
  // 褒美の銭：戦功・任務・討ち取り・分捕りと、身分の禄。供の給金はここから払う（数戦で馬や鉄砲一挺に手が届くくらい）
  const pay = payLines(G, tr, total, before.rank);
  const reward = Math.round(pay.reduce((a, l) => a + l.kan, 0) * 1000) / 1000;
  addKan(G, reward);
  const unpaid = G.kan < 0;
  if (unpaid) G.kan = 0;

  let promoted = false;
  let reason = '';
  const ceil = RANK_CEIL[battleIndex] ?? RANKS.length - 1;
  const next = RANKS[G.rank + 1];
  // 手柄の点（merit.js）を使う戦は、点で位を決める（今の戦功・上官の評価の条件は使わない）
  const tg = tegaraSettle(G, tr, BATTLES[battleIndex]?.id, ceil, battleIndex > 0 ? RANK_CEIL[battleIndex - 1] ?? ceil : 0);
  if (tg) {
    promoted = tg.stepAfter > tg.stepBefore;
    if (tg.rank > G.rank && G.rank < ceil) G.rank = Math.min(tg.rank, ceil);
    // 初めて組を預かる戦（森部）は、位の名が変わらなくても召し出しの場面を出す（仕様「五人の者を預ける」）
    if (before.rank === 0 && G.rank >= 1 && RANKS[G.rank].squad > 0) promoted = true;
  } else if (next && G.rank < ceil) {
    if (G.merit < next.min) reason = `累計戦功が${next.min}に届かず`;
    else if (G.superior < 50) reason = '上官の評価が足りぬ';
    else if (tr.main !== true) reason = '任務を果たせなかった';
    else if (tr.violations.length > 2) reason = '命令違反が多すぎる';
    else {
      // 織田家編は戦が多いので、一つの戦で上がるのは一段まで（足軽から一気に足軽大将へ飛ばない）
      const maxUp = scenarioKey() === 'oda' ? 1 : 9;
      for (let k = 0; k < maxUp && G.rank < ceil && RANKS[G.rank + 1] && G.merit >= RANKS[G.rank + 1].min; k++) { G.rank += 1; promoted = true; }
      // 六つの位に読み替えて名が変わらない上がり（足軽の中の組の大きさだけ）は、取り立ての場面を出さない
      if (promoted && RANKS[before.rank].name === RANKS[G.rank].name) promoted = false;
    }
  }
  const granted = [];
  const unlocks = [];
  for (let r = before.rank + 1; r <= G.rank; r++) {
    if (UNLOCKS[r]) unlocks.push(UNLOCKS[r]);
    for (const id of GRANTS[r] || []) {
      if (!G.owned.includes(id)) { G.owned.push(id); granted.push(id); }
      const it = ITEMS[id];
      if (it.slot === 'hat' || it.slot === 'body' || it.slot === 'weapon') {
        const cur = ITEMS[G.equip[it.slot]];
        if ((it.def || it.mult || 0) > (cur.def || cur.mult || 0)) G.equip[it.slot] = id;
      }
    }
  }
  let recommend = '';
  const after = RANKS[G.rank + 1];
  if (!tg && after && G.merit >= after.min - 60) recommend = `次の戦の働き次第で${after.name}に推挙しよう`;

  const result = {
    battleIndex, battle: tr.battle.name, lines, raw, total, cap: tr.battle.cap, capped: raw > tr.battle.cap,
    verdict: verdictFor(total), reward, pay, unpaid, kanAfter: G.kan, rokuAfter: (RANKS[G.rank] || RANKS[0]).roku, promoted, reason, recommend, granted,
    rankBefore: before.rank, rankAfter: G.rank, meritAfter: G.merit, superiorBefore: before.superior, superiorAfter: G.superior,
    unlock: unlocks.join(' ／ '), mainDone: tr.main === true, tegara: tg,
    // K1977（?mibun=1）：十五人の組を持つ足軽（RANKS の番号 2）は「組頭」と出す（mibun.js rankDisp・名だけ。番号と数は同じ）
    rankNameBefore: rankDisp(tg?.titleBefore, before.rank), rankNameAfter: rankDisp(tg?.titleAfter, G.rank),
  };
  // 評定：戦功の上限に対する割合と任務の成否で、甲上・甲・乙・丙
  const ratio = total / tr.battle.cap;
  let grade = tr.main !== true ? '丙' : (GRADE_CUT.find(([, k]) => ratio >= k) || ['丙'])[0];
  // 戦固有の大手柄は、帰還の成否や本人の負傷によらず最低の評定を保つ。
  const gradeOrder = ['丙', '乙', '甲', '甲上'];
  if (gradeOrder.indexOf(tr.minimumGrade) > gradeOrder.indexOf(grade)) grade = tr.minimumGrade;
  result.grade = grade;
  G.grades = G.grades || [];
  const order = ['丙', '乙', '甲', '甲上'];
  if (!G.grades[battleIndex] || order.indexOf(grade) > order.indexOf(G.grades[battleIndex])) G.grades[battleIndex] = grade;
  G.history[battleIndex] = { battle: tr.battle.name, total, rankAfter: G.rank, promoted, grade };
  // 区分ごとの小計
  result.cats = {};
  for (const c of MERIT_CATS) {
    const ls = lines.filter((l) => l.cat === c);
    result.cats[c] = { pts: ls.reduce((a, l) => a + l.pts, 0), plus: ls.filter((l) => l.pts > 0).reduce((a, l) => a + l.pts, 0), minus: ls.filter((l) => l.pts < 0).reduce((a, l) => a + l.pts, 0), n: ls.length };
  }
  // この戦の上官との仲：働きで尊敬、下知破りで警戒と信頼が動く
  const bk = (BATTLES[battleIndex] && BATTLES[battleIndex].rel) || (BOSS_REL[scenarioKey()] || [])[battleIndex];
  result.relChange = [];
  if (bk) {
    const R = relOf(G, bk);
    const d = { respect: { 甲上: 8, 甲: 5, 乙: 2, 丙: -3 }[grade] + (tr.busho.length ? 5 : 0), wary: 0, trust: 0 };
    d.wary = tr.violations.length * 10 + tr.pursuits * 5 - (tr.violations.length || tr.pursuits ? 0 : 3);
    d.trust = -5 * tr.violations.length + 4 * (tr.c.rescue + tr.c.denrei);
    for (const k of ['respect', 'wary', 'trust']) {
      const b0 = R[k];
      R[k] = Math.max(0, Math.min(100, R[k] + d[k]));
      d[k] = R[k] - b0;
    }
    result.relChange.push({ k: bk, d, after: { ...R } });
  }
  return result;
}
