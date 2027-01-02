// 記憶の少ない端末（iPhone 11 ＝ A13 以前・RAM 3〜4GB）を見分ける（10/23 Lancers：iPhone 11 の Safari で四つの戦とも落ちた）。
//   iPhone の Safari と WKWebView は GPU の名を「Apple GPU」としか返さないので、画面の大きさと画素の倍率で当てる。
//   ・倍率 2 の iPhone（XR・11・SE 2/3・8 以前）・短辺 375 以下（X・XS・11 Pro・12/13 mini）・414×896 の倍率 3（XS Max・11 Pro Max）は弱い。
//   ・393×852・402×874・428×926・430×932・440×956 は強い（今のまま）。
//   ・iPad は 768×1024 の倍率 2（無印 5〜9 世代・mini 4/5・Air 2）を弱いとする。
//   ・deviceMemory が 4GB 以下なら弱い（Chrome の 8GB は上限値なので高性能端末も含む）。
//   ・GPU が Mali・Adreno 6xx 以下と 700〜729（Xperia 10 VII の 710 など中の下）・PowerVR、Windows の Intel UHD/Iris も弱い。
//   ・戦の途中で頁が読み直された（落ちた）機械も、次から弱いとする（risshin-weak）。
//   試し：?weak=1 で弱い作り・?weak=0 で強い作りに決める。
const q = typeof location !== 'undefined' ? location.search : '';
function detect() {
  if (/[?&]weak=1/.test(q)) return 'url';
  if (/[?&]weak=0/.test(q)) return '';
  // 実機の試し：-autoplay x_weak,… は落ちた後の弱い作りで遊ぶ（前の日の実機の数と同じ条件で比べる）
  if (typeof window !== 'undefined' && /\bx_weak\b/.test(String(window.__autoplay || ''))) return 'url';
  // 実機の試し：-autoplay x_fresh,… は前に落ちた印を消して、初めての人と同じ作りで遊ぶ
  try { if (typeof window !== 'undefined' && /\bx_fresh\b/.test(String(window.__autoplay || ''))) localStorage.removeItem('risshin-weak'); } catch (e) { /* 保存が無ければそのまま */ }
  try { if (localStorage.getItem('risshin-weak') === '1') return 'crashed'; } catch (e) { /* 保存が無くても見分ける */ }
  if (typeof navigator === 'undefined' || typeof screen === 'undefined') return '';
  const ua = navigator.userAgent || '';
  const s = Math.min(screen.width, screen.height), l = Math.max(screen.width, screen.height), r = Math.round(window.devicePixelRatio || 1);
  if (/iPhone|iPod/.test(ua)) {
    if (r <= 2) return 'iphone-2x';
    if (s <= 375) return 'iphone-small';
    if (s === 414 && l === 896) return 'iphone-xsmax';
    // 390×844 は iPhone 12・13（RAM 4GB）を含む。12 で稲生の耐える段に落ちた（Lancers 10/24）。14・16e も同じ画面なので弱い作りに入る。
    if (s === 390 && l === 844) return 'iphone-390';
    return '';
  }
  const iPad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (iPad) return s <= 768 && l <= 1024 ? 'ipad-old' : '';
  if (navigator.deviceMemory && navigator.deviceMemory <= 4) return 'mem' + navigator.deviceMemory;
  return '';
}
// 1.7.1（11/9 mini 実機：iPad Pro M4 で桶狭間・天王寺岡山が支度中に記憶切れ signal 9）：iPad は UA が Macintosh を名乗り、
//   iPhone の軽い作り（MEM_TIGHT）に入らず、パソコンと同じ重さで読み込んでいた。iPad を見分けて軽い作りに入れる（settings.js）
export const IPAD = typeof navigator !== 'undefined' && (/iPad/.test(navigator.userAgent || '') || (/Macintosh/.test(navigator.userAgent || '') && navigator.maxTouchPoints > 1));
const why = detect();
export const TIER = { weak: !!why, why };
// 11/20 App Store ★3「合戦の最中に落ちる」（iPhone 12 級＝記憶 4GB は WebContent が約 1.4GB で落ちる）：端末の記憶（GB）で数の予算を決める。
//   iOS のアプリは物理の記憶を渡す（window.__iosMemGB か ?mem=）。無ければ navigator.deviceMemory、iPhone は画面の大きさで推す。
//   画質（解像度・材質・影の質）は「高」のまま変えず、本物の兵の上限・骨入りの人数・兵の影を落とす距離だけを詰める。?mem=8 で予算なしに戻して比べる。
function memGB() {
  const m = /[?&]mem=(\d+(?:\.\d+)?)/.exec(q); if (m) return +m[1];
  if (typeof window !== 'undefined' && +window.__iosMemGB > 0) return +window.__iosMemGB;
  if (typeof navigator === 'undefined' || typeof screen === 'undefined') return null;
  if (navigator.deviceMemory) return navigator.deviceMemory >= 8 ? null : navigator.deviceMemory;   // Chrome の 8 は上限値
  if (!/iPhone|iPod/.test(navigator.userAgent || '')) return null;
  const s = Math.min(screen.width, screen.height), l = Math.max(screen.width, screen.height), r = Math.round(window.devicePixelRatio || 1);
  if (r <= 2) return 3;                         // XR・11・SE・8 以前
  if (s <= 375 || s === 414 || s === 390) return 4;   // X・XS・12/13 mini・XS Max・11 Pro Max・12/13/14（14 は 6GB だが同じ画面なので低い方へ）
  if (s === 428 || s === 393) return 6;         // 12/13 Pro Max・14 Plus・15
  return 8;
}
// 12/06 1.11 落ち（iPhone 16 Pro＝8GB でも WebContent は約 2.06GB で jetsam。8GB は予算なし＝本物の兵 250）：一度でも戦の途中で落ちた
//   Apple の端末（iPhone・iPad・アプリ）は、次から 6GB の予算（本物の兵 225・骨入り 16）、二度落ちたら 4GB の予算（205・12）で遊ぶ。
//   画質は「高」のまま。?mem= で決めた時と、実機の試しの -autoplay x_fresh（初めての人と同じ作り）は今まで通り。
function crashCapGB(gb) {
  if (/[?&]mem=/.test(q) || /[?&]weak=0/.test(q)) return gb;
  if (typeof window === 'undefined' || /\bx_fresh\b/.test(String(window.__autoplay || ''))) return gb;
  const apple = +window.__iosMemGB > 0 || IPAD || (typeof navigator !== 'undefined' && /iPhone|iPod/.test(navigator.userAgent || ''));
  if (!apple) return gb;
  let n = 0, weak = false;
  try { n = Number(localStorage.getItem('risshin-crashcount')) || 0; weak = localStorage.getItem('risshin-weak') === '1'; } catch (e) { /* 読めなければそのまま */ }
  // 落ちた直後の開き直し（アプリの ?crashed・Web の戦の途中の印）は、数を足す main.js より先にここが走るので、この回の落ちも数える
  if (/[?&]crashed/.test(q)) n++;
  try { if (sessionStorage.getItem('risshin-inbattle') === '1') weak = true; } catch (e) { /* 読めなければそのまま */ }
  const cap = n >= 2 ? 4 : n >= 1 || weak ? 6 : null;
  return cap == null ? gb : Math.min(gb ?? 8, cap);
}
export const MEM_GB = crashCapGB(memGB());
// real：本物の兵の合計の上限・skin：骨入りの人の枠・bones：毎コマ骨を動かす人数・shadowDist：兵の影を落とす距離（m）。null は今まで通り
export const MEM_BUDGET = MEM_GB == null || MEM_GB > 6 ? { real: null, skin: null, bones: null, shadowDist: null }
  : MEM_GB <= 3 ? { real: 180, skin: 10, bones: 28, shadowDist: 8 }
  : MEM_GB <= 4 ? { real: 205, skin: 12, bones: 32, shadowDist: 10 }
  : { real: 225, skin: 16, bones: 40, shadowDist: 12 };
// 12/20 kaito「250の時と150の時の差を見たい」：?realcap=150 で全部の戦の本物の兵の上限を一度に下げる（比べの写真・測り用。既定は無し＝今のまま）
// 12/21 kaito「一旦150にしてみるか」（K1270）：既定を全部の戦・全部の機械で 150 に。?realcap=250（250 以上）で前の数（戦ごとの上限のまま）に戻す
const REALCAP_M = typeof location !== 'undefined' ? /[?&]realcap=(\d+)/.exec(location.search) : null;
export let REALCAP_Q = REALCAP_M ? (+REALCAP_M[1] >= 250 ? null : +REALCAP_M[1] || null) : 150;
const MEM_REAL0 = MEM_BUDGET.real;   // 記憶の予算だけで決まる上限（K1270 の 150 を掛ける前。null は 250）
if (REALCAP_Q) MEM_BUDGET.real = Math.min(MEM_BUDGET.real ?? Infinity, REALCAP_Q);
// 12/27 根の直し②二段目（?root1227=1 の時だけ・?rootbody=0 で切・docs/specs/root_soldiers_1227.md）：上限は「体の数」。画面の外で体を預けた兵（heichou_army.js rbStep）の分だけ
//   兵の数の上限を上げる（体のある兵は 150 のまま）。天井は記憶の予算（3GB 180・4GB 205・6GB 225・ほか 250）。皆が通る一か所＝この REALCAP_Q（units.js spawnSteps と戦ごとの空け）と
//   MEM_BUDGET.real（realCapOf・tedoMemCap）。import した側は生きた束ね（live binding）で今の値を読む。既定（旗なし）は rootCapExtra が空で、値は一度も変わらない
export let rootCapExtra = () => {};
if (REALCAP_Q && typeof location !== 'undefined' && /[?&](root1227|hshiya)=1(&|$)/.test(location.search) && !/[?&]rootbody=0(&|$)/.test(location.search)) {   // 01/02 案 B（?hshiya=1・heichou_army.js hsStep）：視界へ被せた行の兵の分だけ上限を上げる口も同じ
  const base = REALCAP_Q, ceil = Math.min(+(/[?&]rootceil=(\d+)/.exec(location.search) || [])[1] || 250, MEM_REAL0 ?? 250);   // ?rootceil=200 で天井を下げて重さを比べる
  if (ceil > base) rootCapExtra = (n, rw) => { const e = Math.max(0, Math.min(n | 0, ceil - base + (ceil >= 250 ? Math.min(rw | 0, 100) : 0)));   /* 四段目：考えを休ませた歩く遠い兵（heichou_army.js rwStep）の分だけ天井を上げる（記憶の予算で天井が低い端末は上げない） */ rootCapExtra.rw = Math.max(0, e - Math.max(0, Math.min(n | 0, ceil - base))); REALCAP_Q = base + e; MEM_BUDGET.real = base + e; return e; }; rootCapExtra.base = base; rootCapExtra.ceil = ceil;   // 三段目：体の数の上限（heichou_army.js の溢れの預けが読む）
  // 12/28 kaito2 T1（docs/specs/kazu_t1_1228.md 手B・?root1227=1&rootload=1 の時だけ・既定は切）：戦のファイルは読み込みの時に MEM_BUDGET.real・REALCAP_Q を一度だけ読んで上限を決める（天王寺の realCap ほか）。
  //   その時の値が 150 のままだと、後で上限を上げてもその戦だけ 150 に固まる。読み込みの間は天井を見せる（戦が始まる時に rootCapExtra が 150＋預けた数へ付け直す）
  //   既定に入れない訳：設楽原の近づく試しで見せの兵が一人消えた（8 本中 4 本）。?f88sync=1 を足した 4 本は 0＝あちらが既定になってから
  if (ceil > base && /[?&]rootload=1(&|$)/.test(location.search)) { REALCAP_Q = ceil; MEM_BUDGET.real = ceil; }
}
// 戦の本物の兵の上限（def.realCap・既定 250）に記憶の予算を掛ける。筋書きの兵（台本の寄せ・名のある将）はこの外で、詰まるのは厚みの埋め（depth_*・布陣の後の備）だけ
// 12/25 ストレスの試し（tools/k1472_stress.mjs）：?stresscap=N で全部の戦の本物の兵の上限を N に（上限の二倍＝500 で落ちないかを見る。既定は無し）
const STRESSCAP = typeof location !== 'undefined' ? +(/[?&]stresscap=(\d+)/.exec(location.search) || [])[1] || 0 : 0;
export const realCapOf = STRESSCAP ? () => STRESSCAP : (def) => Math.min(def?.realCap ?? 250, MEM_BUDGET.real ?? Infinity);
// GPU の名でも見る（WebGL ができた後に一度だけ。iPhone は名が出ないので変わらない）
export function noteGL(gl) {
  if (TIER.weak || /[?&]weak=0/.test(q) || !gl) return;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '');
    const windowsIntel = typeof navigator !== 'undefined' && /Windows/i.test(navigator.userAgent || '') && /Intel.*(?:UHD|Iris)/i.test(name);
    const modernMali = /(?:Mali.*G(?:7[12]\d|9\d\d)|Immortalis)/i.test(name);
    if (/Adreno\s*(?:\(TM\)\s*)?(?:[0-6]\d\d|7[0-2]\d)\b|PowerVR/i.test(name) || /Mali/i.test(name) && !modernMali || windowsIntel || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 8192) { TIER.weak = true; TIER.why = 'gpu:' + name.slice(0, 40); }
  } catch (e) { /* 判らなければ強いまま */ }
}
// 戦の途中の印。戦の外へ出る前に頁が読み直されたら、落ちたと見なして次から弱い作りに。
// 12/04 youken E1：起きた時に印が残っていた（戦の途中で頁が落ちた）かを main.js へ渡す（Web でも同じ戦の段の始めから続ける）
export const RELOADED_IN_BATTLE = (() => { try { return typeof sessionStorage !== 'undefined' && sessionStorage.getItem('risshin-inbattle') === '1'; } catch (e) { return false; } })();
try {
  if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('risshin-inbattle') === '1' && !/[?&]weak=0/.test(q)) {
    localStorage.setItem('risshin-weak', '1'); TIER.weak = true; TIER.why ||= 'reloaded';
  }
} catch (e) { /* 保存できなければ見ない */ }
export function markInBattle(on) {
  try { if (on) sessionStorage.setItem('risshin-inbattle', '1'); else sessionStorage.removeItem('risshin-inbattle'); } catch (e) { /* 保存できなければ見ない */ }
}
export function markCrashed() { TIER.weak = true; TIER.why ||= 'crashed'; try { localStorage.setItem('risshin-weak', '1'); } catch (e) { /* 保存できなければ今回だけ */ } }
// 11/20 App Store ★3「戦の最中に落ちる」（iPhone12・WebContent 約1.4GB で落ちる）：記憶の予算の倍率（1＝そのまま）。
//   4GB 以下の iPhone（12・13・11・SE・mini）は軽い兵・敵の後詰めの数の上限を 0.75 倍に、落ちた記録が二回以上ある端末は 0.6 倍に。
//   画質・見た目の設定は下げない（数の上限だけ。本物の兵・骨入りの人数は戦ごとの定義のまま）
export function memBudgetScale() {
  let n = 0; try { n = Number(localStorage.getItem('risshin-crashcount')) || 0; } catch (e) { /* 数えられなければ 0 */ }
  if (n >= 2) return 0.6;
  return /^(iphone-|mem|crashed)/.test(TIER.why || '') ? 0.75 : 1;
}
// 弱い端末の絵の一辺の上限（2048 の絵を 1024 へ。three が送る時に縮める）
export const WEAK_TEX_MAX = 1024;

// Android（携帯・タブレット）。大きなタブレットの Chrome は既定で「パソコン版サイト」を開き、名乗りが Linux のパソコンになる
//   （10/26 Lancers：Xiaomi Pad 8 がパソコンの作りで描いて、乱戦がずっとカクカク）。Linux でも指で触る画面なら Android とみなす。
//   試し：?android=0 で前の見分け（名乗りだけ）に戻す。
export const ANDROID = typeof navigator !== 'undefined' && !/[?&]android=0/.test(q) && (/Android/i.test(navigator.userAgent || '') ||
  /Linux/.test(navigator.userAgent || '') && !/CrOS/.test(navigator.userAgent || '') && navigator.maxTouchPoints > 0 &&
  typeof matchMedia !== 'undefined' && matchMedia('(any-pointer: coarse)').matches);
// 倍率だけでなく面積と長辺も制限する。端末の画素倍率を掛け直さない。
export function battleDrawRatio(w, h, tight, heat) {
  // 11/13 K073 実機（天王寺）：解像度を落とし影を切ると 46→34ms（26.9fps）。重い戦（def.world.drawLow）だけ .7/.6、ほかは今まで通り .85/.75
  if (typeof window !== 'undefined' && window.__apx?.pr) return window.__apx.pr;   // 自動計測専用 x_pr60：描く倍率を決め打ち（実機の前後比べ）
  const low = typeof window !== 'undefined' && !!window.__drawLow;
  // 12/10 試し遊びの人（iPhone の写真で人も地面も粗い点々）：iPhone（画面の倍率3）で .85 は画面の三・五倍に引き伸ばし、
  //   切り抜きの縁（髪・草・甲冑の糸）の点々がそのまま大きく見えた。熱くない間の重くない戦は 1.0 に上げる（熱の段・重い戦は今まで通り）。?k1210pr=0 で前
  const sharp = !(typeof location !== 'undefined' && /[?&]k1210pr=0\b/.test(location.search));
  const base = tight ? (low ? (heat >= 1 ? .6 : .7) : (heat >= 1 ? .75 : sharp ? 1 : .85)) : 1;
  // iPad も大きな Android と同じく、描く画素を約 58 万に収める（11/9 iPad の記憶切れ）
  return ANDROID || IPAD ? Math.min(base, .85, 1280 / Math.max(w, h), Math.sqrt(576000 / (w * h))) : base;
}

// 12/24 K1433：上限の席の配り直し（units.js・k1433_seki.js）を使う戦。各戦3回の比べで安定して上がった姉川だけ（ほかは振れの内か下がった）
// 12/31 Kaito（天王寺の関所 ✕58・司令塔の決め「三つ目の手」・docs/specs/tennoji_166_1230.md）：軽い型の戦（light_battle.js が rt.army._k1231mix を立てる）だけ、
//   寄せの敵を増やし（foeMul 1.7→2.4）、その分だけ味方の席を上限の五割五分までにする（K1433 の席の配り直し＝味方は生まれる時に削って眠りの覚えへ・遠い味方を眠らせて近い敵を起こす）。
//   本物の兵の上限 150 は変えない。量りの旗 ?k1231mix=1 の時だけ（既定は前のまま）・?k1231mixr=<割合> で味方の席を替える（量り）
export const K1231MIX_R = typeof location !== 'undefined' ? +((/[?&]k1231mixr=([0-9.]+)/.exec(location.search) || [])[1] || 0.55) : 0.55;
export const K1231MIX = typeof location !== 'undefined' && /[?&]k1231mix=1(&|$)/.test(location.search);   // 既定は切（携帯の真似で交互に測り fps 14.2→12.4・六組とも重い＝重さの帳を通らない）
export const K1433_SEKI_IDS = new Set(['anegawa', 'iwamura', 'okawachi', 'k01_fushimi', 'k06_sekigahara', 'sekigahara']);   // 12/25 直し4：伏見（PC）は味方が上限150の大半を占め寄せ手が二人ずつになっていた   // 12/25：敵が少ない戦の比べ（8戦×旗あり3回・なし2回）で敵が増えた3戦だけ。長島・設楽原は下がるので入れない
// 01/01 iMac JPjoy 四十本目（docs/specs/k0101_mikata_seki_0101.md）：味方の取り分＝本物の兵の上限の内、敵の組が使える席は上限の七割まで（残り三割は味方の席）。
//   森部・桶狭間は上限 150 に張り付いた後、討たれた味方の席を敵の立て口が先に埋め、味方の後詰（depth_reserve.js の味方の側＝足した後も上限の内）が一度も立たなかった。
//   皆が通る一か所＝units.js spawnSteps の席の数え（K1433 の味方六割の逆）と realFree(team)。描かずで前後を数えた戦だけ入れる・?k0101seki=0 で前
export const K0101_ALLY_SEAT_IDS = new Set(['moribe', 'okehazama']);
export const K0101_ALLY_SEAT = 0.3;
