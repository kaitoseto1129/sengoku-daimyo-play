import { testQueryOk } from './platform.js';
import { TIER, ANDROID, IPAD } from './device_tier.js';
import { isEn } from './i18n.js';
// 設定（このブラウザに保存）
const KEY = 'sengoku-risshin-settings-v1';
const HINT_KEY = 'sengoku-risshin-hints-v1';

// 変更できるキー割り当て（操作名 → 既定のキー）
export const BIND_DEFAULTS = {
  forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD',
  run: 'ShiftLeft', use: 'KeyE',
  rally: 'KeyF', command: 'Tab', map: 'KeyM', log: 'KeyL', skip: 'Enter', photo: 'KeyP', hud: 'KeyU', mapzoom: 'KeyB',
  follow: 'KeyZ', hold: 'KeyX', attack: 'KeyC', retreat: 'KeyN', shoulder: 'KeyT', mount: 'KeyR',
  view: 'KeyV',
};
export const BIND_LABELS = {
  forward: '前へ', back: '後ろへ', left: '左へ', right: '右へ', run: '走る', use: '話す・取る',
  rally: '鼓舞', command: '部隊指揮（長押しで号令の輪）', map: '戦場の地図', log: '会話の記録', skip: '行軍・待ちを飛ばす', photo: '写真方式', hud: '画面の表示を消す・出す', mapzoom: '小地図の広さ', follow: '号令：ついて来い', hold: '号令：待て', attack: '号令：突撃', retreat: '号令：退け', shoulder: '肩越しの切替', mount: '馬に乗る・降りる（遠ければ口笛）', view: '視点の切替（三人称・一人称）',
};

const DEFAULTS = {
  sens: 1,            // 視点感度
  padSens: 1,         // 右の棒感度
  invertY: false,     // 上下反転
  smooth: false,      // マウスの平滑化
  autoCam: false,     // 移動中にカメラが背後へ回る
  camRange: 'mid',    // 三人称の距離：near / mid / far
  view: 'third',      // 戦の視点：third（三人称）/ first（一人称）。V で切り替えると覚える
  fov: 48,            // 視野角
  volume: 0.8,        // 全体の音量
  volSfx: 1,          // 効果音
  volAmb: 1,          // 環境音
  volVoice: 1,        // 戦いの声の音量
  volMusic: 0.7,      // 楽の音
  bgmOn: true,        // 戦の画面の音の釦：曲（kaito 12/06）
  seOn: true,         // 戦の画面の音の釦：曲のほかの音（鉄砲・兵の声・環境の音・台詞の声）
  townMusic: true,    // 城下の楽の音
  townWalk: typeof navigator !== 'undefined' && /iPhone/.test(navigator.userAgent) ? 'cards' : 'walk', // 初めての城下は携帯で軽く。切り替えは設定から
  subBg: true,        // 字幕の下地
  hudContrast: false, // HUDのコントラストを上げる
  hudAutoFade: true,  // 平時はHUDを薄く
  floatMerit: true,   // 戦功を討った場所にも浮かべる
  fpsCap: 0,          // 描画の上限（0＝上限なし）
  drawDist: 1,        // 描画距離（霧の遠さ）
  slot: 0,            // 使っている保存の枠
  enemyMark: false,   // 敵の頭上に常に小さな印（11/18：読む所が無く効かなかったので設定の画面から外した。保存の鍵だけ残す）
  toastLevel: 'all',  // 戦功の通知：all / important
  crosshair: 'dot',   // 照準の形：dot / cross / none
  mapNorth: false,    // ミニマップを北が上に固定
  battleVoice: 'all', // 戦いの声：off / all
  voice: 'off',       // 城下の読み上げの旧設定：off / major / all
  voiceRate: 1.05,    // 読み上げの速さ
  fontBody: 'gothic', // 本文の字：gothic / mincho
  minimapOff1023: false, // 小地図を既定で消した印（一度だけ）
  hudMinimap: false, hudCompass: true, hudArmy: true, hudSquad: true, hudBottom: true, hudObjectives: true,
  quality: 'high',    // 画質は「高」だけ
  qualityAuto: false, // 自動で画質を下げない（保存の鍵は残す）
  qualityMeasured: false, // 初めての実測が済んだか
  lowMem: false,      // 携帯で重さに落ちた後の軽い作り（近くの本物の兵を減らす。10/19）
  heatFloor: 0,       // 軽く遊ぶ段（0〜3）。熱の段をここから始める。iPhone で落ちた後の札で選ぶ（10/21）
  runToggle: false,   // 走りを切替式にする
  aimAssist: true,    // 照準補助
  shake: true,        // 画面の揺れ
  brightness: 1,      // 画面の明るさ（0.7〜1.4。描く時の露出に掛けるだけ）
  flagMotion: false,  // 旗・幟・指物のなびき（戻す時は有効にして再読込）
  groundMarks: false, // 血・足跡・踏み荒らしを地面へ残す
  simpleMaterials: true, // 鉄・布・革の光を軽くする（再読込で反映）
  skyMotion: false,   // 空の雲を動かす
  skyBirds: false,    // 空の鳥（再読込で反映）
  lightSpatialAudio: true, // 位置のある音を六席にし、遠音をまとめる（再読込で反映）
  blood: 'on',        // 血の見せ方：on / low / off
  hudMode: 'normal',  // 画面の札の量：min / normal / full
  freeMoney: false,   // 開発用の試しだけで有効にする（保存しない）
  reduceMotion: false,// 動きを減らす
  sendMetrics: true,  // 遊びの記録を送る（作り手の改善のため。個人は特定しない）
  reduceGuidance: false, // 任務の矢印・端の印・迷った時の台詞を消す
  colorAssist: false, // 色覚配慮
  uiScale: 'm',       // 全画面の字の大きさ s / m / l
  subSize: 'm',       // 字幕の大きさ s / m / l
  hints: true,        // ヒント表示
  showFps: false,     // FPS表示
  vibrate: true,      // ゲームパッドの振動
  // 指の端末の操作（touch.js が読む）
  touchSwap: false,   // 左右の入れ替え（丸を左下、歩く棒を右に）
  touchSize: 'm',     // 丸の大きさ s / m / l
  touchAlpha: 1,      // 丸の濃さ（0.35〜1）
  touchSens: 1,       // 指でなぞる見回しの感度
  radialTime: 'slow', // 号令の輪を開いている間の時の流れ：slow（ゆっくり）/ run（流れたまま）
  binds: { ...BIND_DEFAULTS },
};

function read(k) { try { const s = localStorage.getItem(k); return s ? JSON.parse(s) : null; } catch (e) { return null; } }

const stored = read(KEY);
const saved0 = {};
if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
  for (const key of Object.keys(DEFAULTS)) if (Object.hasOwn(stored, key)) saved0[key] = stored[key];
}
// 三人称のカメラは勝手に回さない（kaito 九7・11/5 BR）。前に「視点が背後へ回る」を入れた保存も、既定（回らない）に戻す
delete saved0.autoCam;
// 設定だけを整える。進行の保存には触れない。
const RANGES = {
  sens: [0.3, 2.5], padSens: [0.3, 2.5], touchSens: [0.4, 2.5], fov: [40, 54],   // 11/18 クラウド（設定の効き目）：描く側（main.js）が 54 で止めるので、帯も 54 まで（55〜85 は動かしても何も変わらなかった）
  volume: [0, 1], volSfx: [0, 1], volAmb: [0, 1], volMusic: [0, 1],
  voiceRate: [0.7, 1.5], drawDist: [0.6, 1.4], touchAlpha: [0.35, 1], slot: [0, 2], heatFloor: [0, 3],
};
const CHOICES = {
  camRange: ['near', 'mid', 'far'], view: ['third', 'first'], townWalk: ['walk', 'cards'], toastLevel: ['all', 'important'],
  crosshair: ['dot', 'cross', 'none'], battleVoice: ['off', 'all'], voice: ['off', 'major', 'all'], fontBody: ['gothic', 'mincho'],
  quality: ['high'], blood: ['on', 'low', 'off'], hudMode: ['min', 'normal', 'full'],
  uiScale: ['s', 'm', 'l'], subSize: ['s', 'm', 'l'], touchSize: ['s', 'm', 'l'],
  radialTime: ['slow', 'run'], fpsCap: [0, 30, 60, 120, 144],
};
for (const [key, fallback] of Object.entries(DEFAULTS)) {
  if (key === 'binds' || saved0[key] === undefined) continue;
  const value = saved0[key];
  if (RANGES[key]) {
    const [lo, hi] = RANGES[key];
    saved0[key] = typeof value === 'number' && Number.isFinite(value) ? Math.min(hi, Math.max(lo, value)) : fallback;
    if (key === 'slot' || key === 'heatFloor') saved0[key] = Math.round(saved0[key]);
  } else if (CHOICES[key]) {
    if (!CHOICES[key].includes(value)) saved0[key] = fallback;
  } else if (typeof fallback === 'boolean' && typeof value !== 'boolean') saved0[key] = fallback;
}
// 携帯の初回は札の量・描画の上限・距離を合わせる。画質は「高」のまま。
// 古い端末の目安は画面の短辺と処理の並列数。前に選んだ距離があればそのまま。
try {
  if (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches) {
    const phone = Math.min(screen.width, screen.height) < 600;
    DEFAULTS.hudMode = 'min'; DEFAULTS.fpsCap = phone ? 30 : 60;
    if (phone) {
      const modest = screen.width && Math.min(screen.width, screen.height) <= 375 || (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4);
      DEFAULTS.drawDist = modest ? 0.6 : 0.72;
    }
  }
} catch (e) { /* 判れなければ既定のまま */ }
// 右上の小地図は既定で出さない（kaito 10/23 稲生 2）。設定で出した人はそのまま。前の既定のままの保存も一度だけ消す。
if (!saved0.minimapOff1023) { saved0.hudMinimap = false; saved0.minimapOff1023 = true; }
// 12/20 kaito「設定とかカスタマイズとかいらない」（UI-B）：遊ぶ人に選ばせる設定は全部外し、値は今の既定で固定する。
//   残すのは戦の中の音の入/切（bgmOn・seOn）と、選びでない内の印（保存の枠・落ちた後の軽さ・測りの済み・記録を送らない選び）だけ。?k1220ui=0 で前
export const K1220UI = typeof location === 'undefined' || !/[?&]k1220ui=0/.test(location.search);
if (K1220UI) { const KEEP = new Set(['slot', 'bgmOn', 'seOn', 'qualityMeasured', 'lowMem', 'heatFloor', 'minimapOff1023', 'sendMetrics']); for (const k of Object.keys(saved0)) if (!KEEP.has(k)) delete saved0[k]; }
export const S = Object.assign({}, DEFAULTS, saved0);
// 10/24 kaito：旗・幟・指物・布のなびきは全戦で止める（保存された値でも戻さない）
Object.defineProperty(S, 'flagMotion', { get: () => false, set: () => {}, enumerable: true });
// 10/24 kaito：空の雲の動きと鳥も止める（空は止まった絵で）
for (const k of ['skyMotion', 'skyBirds']) Object.defineProperty(S, k, { get: () => false, set: () => {}, enumerable: true });
// 記憶のきつい機械：iPhone（GPU process が約 600MB・WebContent が 2048MB で切られる）。
//   実機の確かめで iPad に同じ作りをさせる時は -autoplay tight,戦,… か ?tight=1（10/20）
export const MEM_TIGHT = typeof navigator !== 'undefined' && (/iPhone/.test(navigator.userAgent) || IPAD || TIER.weak
  || (typeof window !== 'undefined' && (/\btight\b/.test(String(window.__autoplay || '')) || /[?&]tight=1/.test(location.search))));
// Steam・Q3：パソコン（マウスの機械で、携帯・タブレットでない）。遠くの軍勢（絵だけの軽い兵）を多くする。本物の兵の上限は変えない。携帯・iPad は今のまま
export const PC_WIDE = typeof navigator !== 'undefined' && !MEM_TIGHT && !/Android|iPhone|iPad|Mobile/.test(navigator.userAgent) && !(typeof navigator.maxTouchPoints === 'number' && navigator.maxTouchPoints > 1)
  && typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches && !/[?&]pcwide=0/.test(location.search);
// 計算の軽い作り：iPhone と Android。Android の高性能タブレット（Xiaomi Pad 8 など）は記憶は足りるが、JS の速さはパソコンの半分ほどで
//   乱戦がずっとカクカクした（Lancers 10/26）。兵の密度を保ち、iPhone と同じ骨の人数上限と「考えと骨と小さな置き物のコマ分け」を使う。
//   ?lean=0 で切って比べる（Android だけ。iPhone は MEM_TIGHT のまま）。
export let CPU_LEAN = MEM_TIGHT || (ANDROID &&
  !(typeof location !== 'undefined' && /[?&]lean=0/.test(location.search)));
// 測りの道具だけが使う（同じ戦の同じ場面で、軽い作りの有り無しを切り替えて比べる）
export function setCpuLeanForTest(on) { CPU_LEAN = !!on || MEM_TIGHT; }
// 試しの印で iPhone の作りにした大きな画面（iPad）：描く画素も iPhone（874×402 の 1.25 倍＝約 55 万画素）に合わせる（的の大きさを同じにして測る）
export const MEM_TIGHT_TEST = MEM_TIGHT && !/iPhone/.test(navigator.userAgent);
// 古い保存の使い放題は引き継がない。開発時だけ ?freeMoney=1、または S.freeMoney = true で試す。
// 開発中に設定を保存しても、次の通常起動には持ち越さない。
// 住所の字が効くのは手元の開発の頁（http/https の localhost・127.0.0.1・[::1]）だけ。アプリは手元の名に見えても効かせない
//   （iOS・PC は app://game、Android は appassets.androidplatform.net。包みが localhost を使う形に変わっても、橋の有る所では切る）
const devHost = () => /^https?:$/.test(location.protocol) && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)
  && !(typeof window !== 'undefined' && (window.__iosApp || window.__androidApp || window.AndroidIap || window.Capacitor || window.webkit?.messageHandlers?.iap));
Object.defineProperty(S, 'freeMoney', {
  value: typeof location !== 'undefined' && devHost() && testQueryOk() && new URLSearchParams(location.search).get('freeMoney') === '1',
  writable: true, enumerable: false,
});
// 画質は「高」だけ（kaito 10/12・10/14 念押し「画質は高いしか選択肢にない」）。自動で下げる道・手で選ぶ道の書き込みは受けない
Object.defineProperty(S, 'quality', { get: () => 'high', set() {}, enumerable: true });
Object.defineProperty(S, 'qualityAuto', { get: () => false, set() {}, enumerable: true });
S.binds = Object.fromEntries(Object.keys(BIND_DEFAULTS).map((act) => [act, saved0.binds?.[act] ?? BIND_DEFAULTS[act]]));
// 戻る・説明の鍵は専用。壊れた割り当てで動けなくなるのを防ぐ。
export const bindReserved = (code) => ['Escape', 'KeyH', 'F1', 'BracketLeft', 'BracketRight', 'AltLeft', 'AltRight'].includes(code) || /^Digit[0-9]$/.test(code);
const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD'];
export const validBind = (code, act) => !(act === 'mount' && MOVE_KEYS.includes(code)) && typeof code === 'string' && /^(Key[A-Z]|Digit[0-9]|Arrow(Up|Down|Left|Right)|Shift(Left|Right)|Control(Left|Right)|Alt(Left|Right)|Space|Tab|Enter|Backspace|Delete|Insert|Home|End|PageUp|PageDown|BracketLeft|BracketRight|Comma|Period|Slash|Semicolon|Quote|Backquote|Minus|Equal|Numpad([0-9]|Add|Subtract|Multiply|Divide|Decimal|Enter)|F([2-9]|1[0-2])|Meta(Left|Right)|CapsLock|NumLock|ScrollLock|Pause|PrintScreen|ContextMenu|Backslash|IntlBackslash|IntlYen|IntlRo)$/.test(code) && !bindReserved(code);
// 前の保存では「退け」が V だった。V は視点の切替になったので、「退け」を新しい既定へ移す
if (saved0.binds && !saved0.binds.view && S.binds.retreat === 'KeyV') S.binds.retreat = BIND_DEFAULTS.retreat;
// 馬の操作と移動を入れ替えた昔の設定は、移動を元へ戻す。
for (const act of ['mount']) {
  if (!MOVE_KEYS.includes(S.binds[act])) continue;
  const move = ['forward', 'back', 'left', 'right'].find((key) => BIND_DEFAULTS[key] === S.binds[act]);
  if (S.binds[move] === BIND_DEFAULTS[act]) S.binds[move] = BIND_DEFAULTS[move];
  S.binds[act] = BIND_DEFAULTS[act];
}
// 使える割り当てを先に保ち、壊れた所だけ空いたキーへ戻す。
const usedBinds = new Set(), repairBinds = [];
for (const act of Object.keys(BIND_DEFAULTS)) {
  const code = S.binds[act];
  if (validBind(code, act) && !usedBinds.has(code)) usedBinds.add(code);
  else repairBinds.push(act);
}
for (const act of repairBinds) {
  const code = [BIND_DEFAULTS[act], ...Object.values(BIND_DEFAULTS)].find((key) => validBind(key, act) && !usedBinds.has(key));
  S.binds[act] = code; usedBinds.add(code);
}
S.volVoice = typeof S.volVoice === 'number' && Number.isFinite(S.volVoice) ? Math.max(0, Math.min(1, S.volVoice)) : 1;
// 古い演出も S.reduceMotion を読むので、OS の設定をここで合わせる。
// 保存するのは遊ぶ人が選んだ値だけ。OS の設定は保存に混ぜない。
const motionMedia = typeof matchMedia !== 'undefined' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
let motionChoice = !!S.reduceMotion;
export const motionPreference = () => motionChoice;
// OS の設定（matchMedia.matches）は毎コマ何百回も読まれるので、変わった時だけ写す（10/20 重さ）。
let motionMediaOn = !!motionMedia?.matches;
export const reduceMotion = () => motionChoice || motionMediaOn;
function syncMotion() {
  motionMediaOn = !!motionMedia?.matches;
  if (typeof document !== 'undefined') document.body?.classList.toggle('rm', reduceMotion());
}
Object.defineProperty(S, 'reduceMotion', {
  enumerable: true,
  get: reduceMotion,
  set(value) { motionChoice = !!value; syncMotion(); },
});
if (motionMedia?.addEventListener) motionMedia.addEventListener('change', syncMotion);
else if (motionMedia?.addListener) motionMedia.addListener(syncMotion);
syncMotion();
// 読み込み・設定変更の時だけ反映する。毎コマの処理は増やさない。
function syncTextSize() {
  if (typeof document === 'undefined') return;
  const size = ['s', 'm', 'l'].includes(S.uiScale) ? S.uiScale : 'm';
  document.documentElement.dataset.textSize = size;
  document.documentElement.style.setProperty('--text-scale', { s: 0.9, m: 1, l: 1.2 }[size]);
}
syncTextSize();
// 音の釦の倍率（0 か 1）
export const BGM = () => (S.bgmOn === false ? 0 : 1);
export const SE = () => (S.seOn === false ? 0 : 1);
export function saveSettings() {
  syncTextSize();
  try { localStorage.setItem(KEY, JSON.stringify({ ...S, reduceMotion: motionChoice })); return true; }
  catch (e) { return false; }
}
export function resetSettings() {
  const slot = S.slot;
  Object.assign(S, DEFAULTS, { slot, binds: { ...BIND_DEFAULTS } });
  try {
    if (matchMedia('(pointer: coarse)').matches) {
      const phone = Math.min(screen.width, screen.height) < 600;
      S.hudMode = 'min'; S.fpsCap = phone ? 30 : 60;
      if (phone) S.drawDist = 0.72;
    }
  } catch (e) { /* 端末が分からなければ共通の値 */ }
  return saveSettings();
}

// 押されたキーを、既定のキー名に読み替える（ゲーム内部は既定のキー名で判定する）
export function canonical(code) {
  for (const act in BIND_DEFAULTS) {
    if (S.binds[act] === code) return BIND_DEFAULTS[act];
  }
  // 割り当て先として使われた既定キーは、元の意味では効かない
  for (const act in BIND_DEFAULTS) {
    if (BIND_DEFAULTS[act] === code && S.binds[act] !== code) return null;
  }
  if (code === 'ShiftRight' && S.binds.run === 'ShiftLeft') return 'ShiftLeft';
  return code;
}
// 表示だけ日本語にする。操作の判定や保存するキー名は変えない。
// 片仮名をやめ、鍵盤の字か、ふつうの日本語で（kaito 10/23 稲生 26）
const KEY_LABELS = {
  ShiftLeft: '左シフト', ShiftRight: '右シフト', ControlLeft: '左コントロール', ControlRight: '右コントロール',
  AltLeft: '左オルト', AltRight: '右オルト', MetaLeft: '左⌘', MetaRight: '右⌘',
  Space: '空白', Tab: 'タブ', Enter: 'エンター（改行）', Escape: 'エスケープ' ,
  ArrowUp: '上矢印', ArrowDown: '下矢印', ArrowLeft: '左矢印', ArrowRight: '右矢印',
  Backspace: '後ろを消す', Delete: '削除', Insert: '挿入', Home: '先頭', End: '末尾',
  PageUp: '前の頁', PageDown: '次の頁', CapsLock: '大文字固定', NumLock: '数字固定',
  ScrollLock: '送り固定', Pause: '中断', PrintScreen: '画面の写し', ContextMenu: 'メニュー',
  BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'",
  Comma: ',', Period: '.', Slash: '/', Backslash: '\\', IntlBackslash: '\\',
  IntlRo: 'ろ', IntlYen: '¥', Backquote: '`', Minus: '-', Equal: '=',
  NumpadAdd: '数字欄の+', NumpadSubtract: '数字欄の-', NumpadMultiply: '数字欄の*',
  NumpadDivide: '数字欄の/', NumpadDecimal: '数字欄の.', NumpadEnter: '数字欄の決定',
};
// 鍵盤に書かれた文字を、日本語で読める名前にする。かなのない鍵盤でも探せる。
const LETTER_NAMES = ['えー', 'びー', 'しー', 'でぃー', 'いー', 'えふ', 'じー', 'えいち', 'あい', 'じぇー', 'けー', 'える', 'えむ', 'えぬ', 'おー', 'ぴー', 'きゅー', 'あーる', 'えす', 'てぃー', 'ゆー', 'ぶい', 'だぶりゅー', 'えっくす', 'わい', 'ぜっと'];
// 英字を出さず、鍵盤の文字を日本語の読みで示す。割り当ての変更にも従う。
for (let i = 0; i < LETTER_NAMES.length; i++) KEY_LABELS['Key' + String.fromCharCode(65 + i)] = LETTER_NAMES[i];
// かなと英字の読みを混ぜず、かなのない鍵盤でも同じ呼び名にする。
for (let i = 0; i < 10; i++) { KEY_LABELS['Digit' + i] = String(i); KEY_LABELS['Numpad' + i] = '数字欄の' + i; }
for (let i = 1; i <= 24; i++) KEY_LABELS['F' + i] = '機能' + i;
// K516 英語の時は鍵盤の字をそのまま出す（『だぶりゅー』でなく W。クラウド suwahara の持ち主 11/21）
const EN_KEY = { ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift', ControlLeft: 'Left Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Left Alt', AltRight: 'Right Alt', Space: 'Space', Enter: 'Enter', Tab: 'Tab', Escape: 'Esc', Backspace: 'Backspace', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right' };
function enKey(code) { const m = /^(?:Key|Digit)(.)$/.exec(code); if (m) return m[1]; if (/^Numpad\d$/.test(code)) return 'Num ' + code.slice(6); if (/^F\d+$/.test(code)) return code; return EN_KEY[code] || code.replace(/([a-z])([A-Z])/g, '$1 $2'); }
// K1490（kaito 12/25）：「だぶりゅー」「いー」の読みの字でなく、鍵盤に書いてある字（W・E・Esc）を出す。?k1490=0 で前の読み
export const K1490_KEY = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1490') : true);
export function keyLabel(code) {
  if (!code) return isEn() ? 'Unassigned' : '割り当てなし';
  if (isEn()) return enKey(code);
  if (K1490_KEY) { const m = /^Key([A-Z])$/.exec(code); if (m) return m[1]; if (code === 'Escape' || /^F\d+$/.test(code)) return code === 'Escape' ? 'Esc' : code; }
  return KEY_LABELS[code] || '割り当てた釦';
}
export function K(act) { return keyLabel(S.binds[act]); }

const savedHints = read(HINT_KEY);
const seen = new Set(Array.isArray(savedHints) ? savedHints.filter((id) => typeof id === 'string') : []);
export function hintSeen(id) { return seen.has(id); }
let hintSaveWarned = false;
export function markHint(id) { seen.add(id); try { localStorage.setItem(HINT_KEY, JSON.stringify([...seen])); return true; } catch (e) { if (!hintSaveWarned) { hintSaveWarned = true; window.dispatchEvent(new Event('risshin-hint-save-failed')); } return false; } }
export function resetHints() { seen.clear(); try { localStorage.removeItem(HINT_KEY); return true; } catch (e) { return false; } }

export const QUALITY = {
  low: { pixelRatio: 1, shadows: false, shadowMap: 1024, tufts: 0.35, trees: 0.5, shadowDist: 0 },
  mid: { pixelRatio: 1, shadows: true, shadowMap: 1024, tufts: 0.5, trees: 0.65, shadowDist: 14 },
  high: { pixelRatio: 1.25, shadows: true, shadowMap: 1024, tufts: 0.6, trees: 0.7, shadowDist: 16, bloom: true },   // 木と草むらは少し減らす（一コマの三角と描く回数の目標。10/14）
};

export const DIFFICULTY = {
  easy: { name: '易', taken: 0.6, regen: 8, attackers: 2, aim: 0.7, perma: false, note: '受ける傷が少ない。退いて手当ては二回まで' },
  normal: { name: '普通', taken: 1, regen: 5, attackers: 3, aim: 0.45, perma: false, note: '重傷を負うと後送される。傷は城下へ戻れば癒える' },
  hard: { name: '難', taken: 1.3, regen: 3, attackers: 4, aim: 0.3, perma: true, note: '重傷はそのまま討死。やり直しはきかない' },
};

// 12/25 左右の入れ替え（touchSwap）の時の置き場の直し（名と命の札を右下へ・指の教えの目を丸の上へ・歩く棒の輪を任務の札の下へ）。入れ替え切の時は何も変わらない。?hidari=0 で前
export const HIDARI = typeof location === 'undefined' || !/[?&]hidari=0(&|$)/.test(location.search);

// 12/25 kasanari（切にもある画面の重なり）：字幕を釦の間へ寄せる・再開の札の二秒は丸い矢印を引っ込める・行き先の印を左上の音とホームの釦の下へ。重なる時だけ。?kasanari=0 で前
export const KASANARI = typeof location === 'undefined' || !/[?&]kasanari=0(&|$)/.test(location.search);
// 12/26 戦の後の画面の直し（docs/status/jpjoy/ato_gamen_2.md）：負傷の札の間の釦・止まった札・一時停止と結果の札の切れ・英語の抜け・試しの戦の断り。?ato=0 で前のまま
export const ATO = typeof location === 'undefined' || !/[?&]ato=0(&|$)/.test(location.search);
