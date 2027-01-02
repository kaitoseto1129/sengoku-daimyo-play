import { distToPolyline } from './world.js';
import { palisade, stumps, jinmaku, nobori, hut, lumber, yagura, campfire, scaffold, kabukimon, tawara, bobosaku, umatsunagi, kobune, hasa, koshi, umaFollow, kagaribi, sakamogi, takataba } from './props.js';
import { flagTexture } from './textures.js';
import { RANKS, BATTLES, onScenario, markReady, scenarioKey } from './state.js';
import { sfx } from './audio.js';
import { moraleWord } from './hud.js';
import { gauss, enemyGroup, allyGroup, nm, centerOf, unitPos } from './bhelp.js';
import { isTouch } from './touch.js';
import { K } from './settings.js';
import { hush } from './audio.js';
import { isEn } from './i18n.js';
import { depthStart, depthTick, depthOn } from './b_depth.js';
import * as DP from './b_depth.js';
// 役目ごとに分けたファイル
import { installJindate } from './army_jindate.js';
import { addOdaHistory } from './oda_history.js';
import { TOYOTOMI_LINE } from './toyotomi_line.js';
import { TOKUGAWA_LINE } from './tokugawa_line.js';
import { TAKEDA_LINE } from './takeda_line.js';   // 武田編（K563）
import { UESUGI_LINE } from './uesugi_line.js';   // K563 上杉編（軽い型）
import { DATE_LINE } from './date_line.js';   // H3 伊達家編（軽い型）
import { SHIMAZU_LINE } from './shimazu_line.js';   // H3 島津家編（軽い型）
import { MORI_LINE } from './mori_line.js';   // H3 毛利家編（軽い型）
import { IMAGAWA_LINE } from './imagawa_line.js';   // H3 今川家編（軽い型）
import { CHOSOKABE_LINE } from './chosokabe_line.js';   // H3 長宗我部家編（軽い型・11/24）
import { HOJO_LINE } from './hojo_line.js';   // H3・H8 北条家編（軽い型）
import { IF_LINE } from './if_line.js';   // もしも編（K664）
// 豊臣編・徳川編の戦は同じ形（id と file の並び）。出陣の時に file から読む
const LATER_LINES = [...TOYOTOMI_LINE, ...TOKUGAWA_LINE, ...TAKEDA_LINE, ...UESUGI_LINE, ...DATE_LINE, ...SHIMAZU_LINE, ...MORI_LINE, ...IMAGAWA_LINE, ...CHOSOKABE_LINE, ...HOJO_LINE, ...IF_LINE];
export { dojo } from './b_dojo.js';


// K733（11/30 クラウド Sanae）：前は織田家編・長篠編などの戦の定義（b_*.js 約310本・16.8MB）を、一戦目（稲生・桶狭間・森部の外）で全部読み、
//   その元の字（ExternalString 約22MB）と組んだ物を頁の終わりまで持っていた（iPhone の記憶の山の元の一つ・戦を続けるほど走ったコードも重なる）。
//   今は id と「どのファイルのどの名か」だけを並べ、出陣の時に loadBattleDefinition がその戦のファイルだけを読む（中身・陣立て・史実の注は前と同じ）。
//   [ファイル, 名, 写し] 写し＝同じ def を二つの id に出す時は、手を加える前の写しを別の object にする（{ ...d } でなく getter ごと。.key の取り合いを避ける）
const LAZY = {
  inou: ['./b_inou_1109.js', 'inou_1109'], inou_spec: ['./b_inou_spec.js', 'inou_spec'], inou_old: ['./b_inou.js', 'inou'],
  okehazama: ['./b_okehazama.js', 'okehazama'], moribe: ['./b_moribe.js', 'moribe'], sunomata: ['./b_sunomata.js', 'sunomata'], shitaragahara: ['./b_shitaragahara.js', 'shitaragahara'],
  // 織田家編で足した戦（一つの戦を一つのファイルに）
  inabayama: ['./b_inabayama.js', 'inabayama'], mitsukuri: ['./b_mitsukuri.js', 'mitsukuri'], nodafukushima: ['./b_nodafukushima.js', 'nodafukushima'], nagashima: ['./b_nagashima.js', 'nagashima'],
  honnoji: ['./b_honnoji.js', 'honnoji'], shiga: ['./b_shiga.js', 'shiga'], tonezaka: ['./b_tonezaka.js', 'tonezaka'], tennoji: ['./b_tennoji.js', 'tennoji'], shigisan: ['./b_shigisan.js', 'shigisan'],
  arioka: ['./b_arioka.js', 'arioka'], miki: ['./b_miki.js', 'miki'], tedorigawa: ['./b_tedorigawa.js', 'tedorigawa'], iga: ['./b_iga.js', 'iga'], kizugawa: ['./b_kizugawa.js', 'kizugawa'],
  saika: ['./b_saika.js', 'saika'], tano: ['./b_tano.js', 'tano'], mikatagahara: ['./b_mikatagahara.js', 'mikatagahara'], tottori: ['./b_tottori.js', 'tottori'], iwamura: ['./b_iwamura.js', 'iwamura'], okawachi: ['./b_okawachi.js', 'okawachi'],
  // 長篠編の戦は一つずつ別のファイル
  nagashinojo: ['./b_nagashinojo.js', 'nagashinojo'], tobinosu: ['./b_tobinosu.js', 'tobinosu'], suwahara: ['./b_suwahara.js', 'suwahara'], anegawa: ['./b_anegawa.js', 'anegawa'],
  sekigahara: ['./b_sekigahara.js', 'sekigahara'], sanadamaru: ['./b_osaka.js', 'sanadamaru'], sune: ['./b_sune.js', 'sune'], kanegasaki: ['./b_kanegasaki.js', 'kanegasaki'], domyoji: ['./b_domyoji.js', 'domyoji'],
  // 攻城 MVP（docs/siege-plan.md F2）：別の id で登録し、ODA_LINE には入れない（lord.js の「信長で遊ぶ」一覧から入る）
  kinome: ['./b_kinome.js', 'kinome'],
  // 攻城 C7・C9：高遠城の縄張り版（別の id）。山の広げ（mountain-spec 32）：越前一向一揆の山の寺
  takato_siege: ['./b_takato_siege.js', 'takato_siege'], echizen_ikko: ['./b_echizen_ikko.js', 'echizen_ikko'],
  mvp_yasen: ['./b_mvp_yasen.js', 'mvp_yasen'],   // 戦闘システムの試し（筋書き system_mvp）
  mvp_shiro: ['./b_mvp_shiro.js', 'mvp_shiro'],   // 束11：MVP 城攻めテスト
  mvp_toride: ['./b_mvp_toride.js', 'mvp_toride'],   // 束14：MVP 砦テスト
  mvp_rojo: ['./b_mvp_rojo.js', 'b_mvp_rojo'],   // 束17：籠城の 3D の出来事の試し
  // MVP の後 7-1（docs/siege-plan.md）：織田家編の echizen・takato は砦・城の縄張り版（kinome・takato_siege）で遊ばせる。
  //   古い b_echizen.js・b_takato.js は消さず、_old の id で残す。ODA_LINE 側だけ中身を写した別の object にする（越前は古い越前の写し。専用の足場・操作案内も使う）
  echizen_old: ['./b_echizen.js', 'echizen'], takato_old: ['./b_takato.js', 'takato'],
  echizen: ['./b_echizen.js', 'echizen', 1], takato: ['./b_takato_siege.js', 'takato_siege', 1],
};
// 写しは getter をそのまま写す（{ ...d } だと getter が読み込みの時の値で固まる）
const copyDef = (d) => Object.defineProperties({}, Object.getOwnPropertyDescriptors(d));
// 筋書きごとの戦。BATTLE_DEFS は、いま遊んでいる筋書きの中身に入れ替わる（state.js の BATTLES と同じ並び）。読む前の戦は空の札（豊臣編・小谷と同じ）
const DEF_BY_ID = {};
for (const id of Object.keys(LAZY)) DEF_BY_ID[id] = {};
// 山岳戦 MVP（docs/siege-plan.md M5）・小谷：出陣の時に読む（loadBattleDefinition）。比叡山の旧登録も山岳版へ
DEF_BY_ID.odani = {}; DEF_BY_ID.hiei_mtn = {}; DEF_BY_ID.hieizan = {}; DEF_BY_ID.hieizan_old = {};
// 手を加える前の写し（同じファイルの def を _old と写しの二つの id に出す時、陣立てを足す前の姿から写す）
const pristine = new Map();
const lazyLoad = new Map();
const loadLazy = (id) => {
  if (!lazyLoad.has(id)) {
    const [file, name, copy] = LAZY[id];
    lazyLoad.set(id, import(file).then((m) => {
      const d0 = m[name];
      if (!d0) return;
      if (!pristine.has(d0)) pristine.set(d0, copyDef(d0));
      const d = copy ? copyDef(pristine.get(d0)) : d0;
      DEF_BY_ID[id] = d; d.key = id;
      if (!d.__odaHist) { d.__odaHist = true; addOdaHistory({ [id]: d }); }
      installJindate({ [id]: d });   // 野戦の陣立て（先陣・二陣・本陣の備。army_jindate.js）
    }).catch((e) => { lazyLoad.delete(id); throw e; }));
  }
  return lazyLoad.get(id);
};
// 豊臣編は出陣の時に file から読む。それまでは空の札を置く（小谷と同じ）
for (const e of LATER_LINES) DEF_BY_ID[e.id] ||= {};
// 豊臣編（toyotomi_line.js）の戦は、出陣の時に file から読む。それまでは空の札だけ置く（小谷と同じ）
for (const [id, d] of Object.entries(DEF_BY_ID)) d.key = id;
export const BATTLE_DEFS = [];
onScenario(() => BATTLE_DEFS.splice(0, BATTLE_DEFS.length, ...BATTLES.map((b) => DEF_BY_ID[b.id])));
markReady(Object.keys(DEF_BY_ID));
// 豊臣編（toyotomi_line.js）の戦は、各戦のファイルを裏で読み、読めた物から並びへ出す（始める時は loadBattleDefinition が待つ）
var __toyoReadyP;   // 読み終わる前に読まれても TDZ にしない（whenToyoReady）
// K727（11/28 クラウド kaito2）：前は始めに豊臣・徳川・武田・上杉ほか全部の編の戦のファイル（稲葉山を遊ぶだけで JS 1169本・48MB）を裏で読み、
//   WebKit がその元の字と組んだ物をずっと持っていた（iPhone の記憶の山の元の一つ）。今の筋書きの戦だけを先に読み、ほかは出陣の時に loadBattleDefinition が読む
const LATER_BY_ID = new Map(LATER_LINES.map((b) => [b.id, b]));
const toyoLoad = new Map();
const loadLater = (b) => { if (!toyoLoad.has(b.id)) toyoLoad.set(b.id, import(b.file).then((m) => {
  const d = m[b.id] || m.default;
  if (!d) return;
  DEF_BY_ID[b.id] = d; d.key = b.id; installJindate({ [b.id]: d }); markReady([b.id]);
}).catch((e) => console.warn('豊臣編の戦を読めず', b.id, e))); return toyoLoad.get(b.id); };
// 豊臣編の戦が全部並びに出た時（並びの番号で戦を指す前に待つ。autoplay・読み込み直しの続き）＝今の筋書きの戦が読めた時
const allLater = typeof location !== 'undefined' && /[?&]alllines\b/.test(location.search);   // ?alllines：前と同じく全部の編を先に読む（比べる時だけ）
// 12/11 改修15（docs/specs/perf_audit_1211.md 19章）：筋書きを選んだ時に、その編の全部の戦（豊臣編なら十五戦）をまとめて import しない（ES の模様は読んだら頁の間ずっと残る）。
//   並び（READY）は main.js が id で先に出す。読むのは出陣する戦（loadBattleDefinition）と、ホームで選んだ次の一戦（main.js の battlePrefetch）だけ。?alllines で前の通り全部
const prefetchLater = () => { const ids = allLater ? [...LATER_BY_ID.keys()] : []; __toyoReadyP = Promise.all(ids.map((id) => loadLater(LATER_BY_ID.get(id)))); };
onScenario(prefetchLater);
export function whenToyoReady() { return new Promise((r) => { const t = () => (__toyoReadyP ? __toyoReadyP.then(r, r) : setTimeout(t, 50)); t(); }); }
// 読めた戦の def を id で返す（出陣の札の目的を右上の目標の一つ目と同じ言い方にする。11/19 k365-cloud-48）
export const defById = (id) => DEF_BY_ID[id];

const lazyHistory = new Set();
// 12/27 F75（?f75en=2・既定切）：戦の英語の表（i18n_ で始まる表の module）は 82 戦が『戦のコードの頭で動的に読み始め、着いたら addEn』と待たずに読み、最初の札が表より 0.16〜0.21 秒先に描かれて日本語が一瞬出る（墨俣）。
//   戦を開く共通のこの口で、英語の時だけ、戦のコードの中の表の動的な読み込みの行を読み取り、その表が着くのを待ってから先へ進む（戦ごとの手直し無し。待った ms は window.__f75enMs）。?f75en=1 は i18n.js の『隠す』（控え）
const F75EN2 = typeof location !== 'undefined' && /[?&]f75en=2(&|$)/.test(location.search);
async function f75EnWait(id) {
  if (!F75EN2 || !isEn()) return;
  const file = (LAZY[id] && LAZY[id][0]) || LATER_BY_ID.get(id)?.file || `./b_${id}.js`;
  try { await (await import('./en_table_wait.js')).f75EnWaitFile(id, file); } catch (e) { /* 待てなくても今まで通り */ }
}
// 標高を使って曲輪や平場を初期化する戦は、標高の支度が済んでから定義を開く。
export async function loadBattleDefinition(id) {
  // 12/25 ?fune3d=1（K1974 12/30 から九鬼の大船の形は既定で読む・?k1974=0 で読まない）：船の出る戦は、Blender の船の形（fune3d.js）を読んでから定義を開く（船を置く時に間に合うように。既定は読まない）
  if (typeof location !== 'undefined' && (/[?&]fune3d=1(&|$)/.test(location.search) || !/[?&]k1974=0(&|$)/.test(location.search)) && /kizu|korea/.test(id)) { try { await (await import('./fune3d.js')).fune3dLoad(); } catch (e) { /* 読めなければ今の船の形 */ } }
  if (LATER_BY_ID.has(id)) await loadLater(LATER_BY_ID.get(id));
  if (LAZY[id]) await loadLazy(id);
  if (id === 'odani' && !lazyHistory.has(id)) DEF_BY_ID.odani = (await import('./b_odani.js')).odani;
  const toyo = LATER_LINES.find((b) => b.id === id);
  if (toyo && !lazyHistory.has(id)) { const m = await import(toyo.file); DEF_BY_ID[id] = m[id] || m.default; installJindate({ [id]: DEF_BY_ID[id] }); lazyHistory.add(id); }
  if (['hieizan', 'hieizan_old', 'hiei_mtn'].includes(id) && !lazyHistory.has(id)) {
    const { hiei_mtn: def } = await import('./b_hiei_mtn.js');
    DEF_BY_ID[id] = copyDef(def);
  }
  if (['odani', 'hieizan', 'hieizan_old', 'hiei_mtn'].includes(id) && !lazyHistory.has(id)) {
    addOdaHistory({ [id]: DEF_BY_ID[id] }); lazyHistory.add(id);
  }
  DEF_BY_ID[id].key = id;
  BATTLE_DEFS.splice(0, BATTLE_DEFS.length, ...BATTLES.map((b) => DEF_BY_ID[b.id]));
  await f75EnWait(id);
}
