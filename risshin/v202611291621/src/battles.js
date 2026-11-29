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
import { depthStart, depthTick, depthOn } from './b_depth.js';
import * as DP from './b_depth.js';
// 長篠編の戦は一つずつ別のファイル（中身がまだなら null）
import { nagashinojo } from './b_nagashinojo.js';
import { tobinosu } from './b_tobinosu.js';
import { suwahara } from './b_suwahara.js';
import { anegawa } from './b_anegawa.js';
import { sekigahara, clash } from './b_sekigahara.js';
import { sanadamaru } from './b_osaka.js';
import { sune } from './b_sune.js';
import { kanegasaki } from './b_kanegasaki.js';
import { domyoji } from './b_domyoji.js';
import { hieizan } from './b_hieizan.js';
// 織田家編で足した戦（一つの戦を一つのファイルに）
import { inabayama, customFlag } from './b_inabayama.js';
import { mitsukuri } from './b_mitsukuri.js';
import { nodafukushima } from './b_nodafukushima.js';
const odani = {};
import { nagashima } from './b_nagashima.js';
import { takato } from './b_takato.js';
import { honnoji } from './b_honnoji.js';
import { shiga } from './b_shiga.js';
import { tonezaka } from './b_tonezaka.js';
import { tennoji } from './b_tennoji.js';
import { shigisan } from './b_shigisan.js';
import { arioka } from './b_arioka.js';
import { miki } from './b_miki.js';
import { tedorigawa } from './b_tedorigawa.js';
import { iga } from './b_iga.js';
import { echizen } from './b_echizen.js';
import { kizugawa } from './b_kizugawa.js';
import { saika } from './b_saika.js';
import { tano } from './b_tano.js';
import { mikatagahara } from './b_mikatagahara.js';
import { tottori } from './b_tottori.js';
import { iwamura } from './b_iwamura.js';
import { okawachi } from './b_okawachi.js';
// 攻城 MVP（docs/siege-plan.md F2）：別の id で登録し、ODA_LINE には入れない（lord.js の「信長で遊ぶ」一覧から入る）
import { kinome } from './b_kinome.js';
// 攻城 C7・C9（docs/siege-plan.md）：高遠城の縄張り版。今の takato（b_takato.js）は残し、別の id で登録
import { takato_siege } from './b_takato_siege.js';
// 山岳戦 MVP（docs/siege-plan.md M5）：同じく別の id（今の hieizan は残したまま）。lord.js の一覧から入る
const hiei_mtn = {};
// 山の広げ（docs/siege-plan.md 7-9・mountain-spec 32）：越前一向一揆の山の寺（夜襲と霧）。lord.js の一覧から入る
import { echizen_ikko } from './b_echizen_ikko.js';
import { mvp_yasen } from './b_mvp_yasen.js';
import { mvp_shiro } from './b_mvp_shiro.js';
import { mvp_toride } from './b_mvp_toride.js';
import { b_mvp_rojo as mvp_rojo } from './b_mvp_rojo.js';
// 役目ごとに分けたファイル
import { okehazama } from './b_okehazama.js';
import { moribe } from './b_moribe.js';
import { installJindate } from './army_jindate.js';
import { inou } from './b_inou.js';
import { inou_spec } from './b_inou_spec.js';
import { inou_1109 } from './b_inou_1109.js';
import { sunomata } from './b_sunomata.js';
import { shitaragahara } from './b_shitaragahara.js';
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
export { buildBobosaku } from './b_sunomata.js';
export { dojo } from './b_dojo.js';


// 筋書きごとの戦。BATTLE_DEFS は、いま遊んでいる筋書きの中身に入れ替わる（state.js の BATTLES と同じ並び）
const DEF_BY_ID = { inou: inou_1109, inou_spec, inou_old: inou, okehazama, moribe, sunomata, shitaragahara };
for (const [id, d] of Object.entries({ inabayama, mitsukuri, nodafukushima, odani, nagashima, takato, honnoji, shiga, tonezaka, tennoji, shigisan, arioka, miki, tedorigawa, iga, echizen, kizugawa, saika, tano, mikatagahara, tottori, iwamura, okawachi })) if (d) DEF_BY_ID[id] = d;
for (const [id, d] of Object.entries({ nagashinojo, tobinosu, suwahara, anegawa, sekigahara, sanadamaru, sune, kanegasaki, domyoji, hieizan })) if (d) DEF_BY_ID[id] = d;
for (const [id, d] of Object.entries({ kinome, hiei_mtn, takato_siege, echizen_ikko })) if (d) DEF_BY_ID[id] = d;
if (mvp_yasen) DEF_BY_ID.mvp_yasen = mvp_yasen;   // 戦闘システムの試し（筋書き system_mvp）
if (mvp_shiro) DEF_BY_ID.mvp_shiro = mvp_shiro;   // 束11：MVP 城攻めテスト（筋書き system_mvp）
if (mvp_toride) DEF_BY_ID.mvp_toride = mvp_toride;   // 束14：MVP 砦テスト（筋書き system_mvp）
if (mvp_rojo) DEF_BY_ID.mvp_rojo = mvp_rojo;      // 束17：籠城の 3D の出来事の試し（筋書き system_mvp）
// MVP の後 7-1（docs/siege-plan.md）：織田家編（ODA_LINE）の echizen・takato・hieizan は、
// 砦・城・山の縄張り版（kinome・takato_siege・hiei_mtn）で遊ばせる。古い b_echizen.js・b_takato.js・
// b_hieizan.js は消さず、_old の id で残す（lord.js の一覧は echizen・takato・hieizan の札に中身を移し、
// kinome・takato_siege・hiei_mtn の id は登録だけ残す＝bot の --only=kinome 等のため）。
// 同じ def を二つの id に出すと .key の取り合いになるので、ODA_LINE 側だけ中身を写した別の object にする。
DEF_BY_ID.echizen_old = echizen; DEF_BY_ID.takato_old = takato;
// 写しは getter をそのまま写す（{ ...d } だと getter が読み込みの時の値で固まる）
const copyDef = (d) => Object.defineProperties({}, Object.getOwnPropertyDescriptors(d));
// 越前専用の足場・操作案内も使う。別登録の木ノ芽峠へは重ねない。
DEF_BY_ID.echizen = copyDef(echizen); DEF_BY_ID.takato = copyDef(takato_siege); DEF_BY_ID.hieizan = copyDef(hiei_mtn);
// 比叡山の旧登録も山岳版へ。架空の豪盛戦・門の自動破壊・梯子の瞬間移動へ戻さない。
DEF_BY_ID.hieizan_old = copyDef(hiei_mtn);
// 豊臣編は出陣の時に file から読む。それまでは空の札を置く（小谷と同じ）
for (const e of LATER_LINES) DEF_BY_ID[e.id] ||= {};
addOdaHistory(DEF_BY_ID);
installJindate(DEF_BY_ID);   // 野戦の陣立て（先陣・二陣・本陣の備。army_jindate.js）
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
const prefetchLater = () => { const ids = allLater ? [...LATER_BY_ID.keys()] : BATTLES.map((b) => b.id).filter((id) => LATER_BY_ID.has(id)); __toyoReadyP = Promise.all(ids.map((id) => loadLater(LATER_BY_ID.get(id)))); };
onScenario(prefetchLater);
export function whenToyoReady() { return new Promise((r) => { const t = () => (__toyoReadyP ? __toyoReadyP.then(r, r) : setTimeout(t, 50)); t(); }); }
// 読めた戦の def を id で返す（出陣の札の目的を右上の目標の一つ目と同じ言い方にする。11/19 k365-cloud-48）
export const defById = (id) => DEF_BY_ID[id];

const lazyHistory = new Set();
// 標高を使って曲輪や平場を初期化する戦は、標高の支度が済んでから定義を開く。
export async function loadBattleDefinition(id) {
  if (LATER_BY_ID.has(id)) await loadLater(LATER_BY_ID.get(id));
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
}
