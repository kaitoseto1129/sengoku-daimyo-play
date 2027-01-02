// 本物の曲（K322 大河の曲・自作。管弦楽は VSCO-2 CE（CC0）の生の音、琴と笛の息は合成。出所は docs/CREDITS.md）と法螺貝（freesound・CC0）。
// 重く荘厳・哀愁の七曲。題・地図・戦の前・合戦（静かな層と激しい層）・勝ち・負けで分ける。譜面は prototype/tools/bgm_taiga/score.py。
// 場面の曲を輪で回し、替わりは重ねて切り替える。戦の中は静かな層と激しい層を同時に回し、戦の熱さで混ぜる（二つは同じ長さ・同じ拍）。
// 読み込みは曲が要る時まで遅らせる（m4a・72kbps）。読めなければ play が false を返し、audio.js は自作の曲に戻る。
const URLS = {
  title: 'taiga_title.m4a', sanga: 'taiga_map.m4a', pre: 'taiga_pre.m4a',
  warLow: 'taiga_war_low.m4a', warHigh: 'taiga_war_high.m4a', gaika: 'taiga_victory.m4a', aika: 'taiga_defeat.m4a',
  // K299 場面ごとの曲（11/14 kaito「ホーム・稽古場・各ステージで曲を変える」）。譜面は prototype/tools/bgm_taiga/score_scenes.py
  honjin: 'taiga_honjin.m4a', dojo: 'taiga_dojo.m4a', shusse: 'taiga_promote.m4a',
  // K710 11/26：戦以外（題・ホーム・地図・本陣・稽古場・出世・話）は平和な昔の日本の曲（箏・尺八）。大河風の曲は戦の中だけ。譜面は score_peace.py
  peaceHome: 'peace_home.m4a', peaceMap: 'peace_map.m4a', peaceCalm: 'peace_calm.m4a', peaceRise: 'peace_rise.m4a',
};
// 戦の性格（music_war.js の tuneOf：1 渡河・若い戦／2 暗い・悲しい／3 城攻め・籠城／4 勇ましい決戦）ごとの三曲。0（野の合戦）は上の pre・warLow・warHigh
for (const t of [1, 2, 3, 4]) { URLS['pre' + t] = `taiga_t${t}_pre.m4a`; URLS['warLow' + t] = `taiga_t${t}_low.m4a`; URLS['warHigh' + t] = `taiga_t${t}_high.m4a`; }
// K1909（aimi 12/31「自作の4曲を入れる」）：12/28 の自作の曲（K1743・docs/bgm_taiga_1228）を、大きな決戦の山場・負け・勝ちに。
//   題の曲だけは入れない（題とホームは K710 の平和な曲のまま）。関ヶ原と真田丸は kaito がほめた曲のまま（K128・K266）。?k1909=0 で前
//   一つの耳（mono）で焼いたので、解いた大きさは前の二つの耳の曲より小さい（山場は三層 → 静かな層＋この一本）
const K1909 = typeof location === 'undefined' || !/[?&]k1909=0(&|$)/.test(location.search || '');
const KESSEN = new Set(['okehazama', 'i10_okehazama', 'anegawa', 'shitaragahara', 'd11_shitaragahara', 'd07_mikatagahara', 't01_yamazaki', 't02_shizugatake', 't03b_nagakute', 'k15_tennoji', 'k15_tennoji_okayama', 'd01_kawanakajima', 'u05_hachimanbara']);
URLS.kessen = 'kassen_ranjin.m4a';
// K1914（aimi 12/31「1-11まで、たたかいにあう場面に挿入してほしい」）：使ってよいと原文で確かめた曲だけを、上の決戦でない戦の山場に。曲を足す時は YAMA に一行
//   剣戟（PeriTune「Kengeki」・CC BY 4.0・作者名の表記が要る→題の「作り」と docs/CREDITS.md）＝野の斬り合い。?k1914=0 で前
const K1914 = typeof location === 'undefined' || !/[?&]k1914=0(&|$)/.test(location.search || '');
//   漢太鼓（BGMer・商用とゲーム可・表記は任意。規約により人の手で落とした物）＝城攻め・籠城（tuneOf 3）の山場
URLS.kengeki = 'kengeki_peritune.m4a'; URLS.kandaiko = 'kandaiko_bgmer.m4a';
const YAMA = new Map();
if (K1909) for (const id of KESSEN) YAMA.set(id, 'kessen');
if (K1914) for (const id of ['inou', 'moribe', 'mikatagahara', 'tedorigawa', 'tano', 'nodafukushima', 't03_komaki', 't06_hetsugi', 'k04_kuisegawa', 'k10_shigino', 'k12_kashii', 'k14_yao_wakae', 'e03_hitotoribashi', 'e05_suriagehara', 'u02_saigawa', 's02_mimikawa', 'm11_arita']) YAMA.set(id, 'kengeki');
// K1939（aimi 1/1「他に無料で使えるもの探して、引っ張ってきて自由に使っていいよ」）：PeriTune の 2026 年 2 月以前の曲（CC BY 4.0・https://peritune.com/about/ を 1/1 に原文で確かめた＝ゲーム・アプリ・商用可、加工自由）から二本。
//   和風の戦の曲「EpicBattle_J」（2021-09-16・aimi の選んだ 11 本の①）＝野の戦（性格 0・1）の山場。情熱的な和風の管弦「Amenoshita3」（2020-08-13）＝追い詰められる戦・焼き討ち（性格 2）の山場。
//   上の表（決戦・剣戟）に在る戦と、勇ましい主題の戦（性格 4＝関ヶ原・真田丸・天王寺など kaito がほめた曲）は替えない。曲を替える時は下の一行。?k1939=0 で前
const K1939 = typeof location === 'undefined' || !/[?&]k1939=0(&|$)/.test(location.search || '');
if (K1939) { URLS.epicj = 'epicbattle_j_peritune.m4a'; URLS.amenoshita = 'amenoshita3_peritune.m4a'; }
// K1939 続き（1/2・aimi の選んだ 11 本の ⑥⑤）：原文を 1/2 に読んだ二本。「打ち入り」ゲコの音楽室（https://geko-musicroom.com/riyoukiyaku/ ＝商用・個人とも可・ゲーム向けの店）＝城攻めの半分（漢太鼓 73 戦を割る）。
//   「関ケ原」マタタヴィレコード（https://matatavi-rcd.com/terms ＝ゲームの BGM 可・切り取りと輪は可・速さは変えない）＝野の戦のうち性格 0。性格 1 は EpicBattle_J のまま。?k0102kyoku=0 で前
const K0102KYOKU = typeof location === 'undefined' || !/[?&]k0102kyoku=0(&|$)/.test(location.search || '');
if (K0102KYOKU) { URLS.uchiiri = 'uchiiri_geko.m4a'; URLS.sekimata = 'sekigahara_matatavi.m4a'; }
const kisu = (id) => { let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % 2 === 1; };   // 城攻めを名で半分に割る（戦ごとにいつも同じ曲）
const YAMAKYOKU = new Set(['kessen', 'kengeki', 'kandaiko', 'epicj', 'amenoshita', 'uchiiri', 'sekimata']);
const yamaOf = (bkey, tune) => (bkey ? YAMA.get(bkey.slice(2)) || (K1914 && tune === 3 ? (K0102KYOKU && kisu(bkey.slice(2)) ? 'uchiiri' : 'kandaiko') : null) || (K1939 ? (tune === 2 ? 'amenoshita' : tune === 0 ? (K0102KYOKU ? 'sekimata' : 'epicj') : tune === 1 ? 'epicj' : null) : null) : null);   // その戦の山場の一本
if (K1909) { URLS.aika = 'aika_chiriyuku.m4a'; URLS.gaika = 'gaika_risshin.m4a'; }
// 曲ごとの大きさ合わせ（どれも約 -15 LUFS で焼いた。前の曲と同じ大きさに上げる）
const NORM = { kessen: 1.75, kengeki: 1.12, kandaiko: 0.73, title: 1.35, sanga: 1.35, pre: 1.4, warLow: 1.3, warHigh: 1.3, gaika: 1.3, aika: 1.35, honjin: 1.4, dojo: 1.3, shusse: 1.3, peaceHome: 1.3, peaceMap: 1.3, peaceCalm: 1.3, peaceRise: 1.3 };
for (const t of [1, 2, 3, 4]) { NORM['pre' + t] = t === 2 ? 1.45 : 1.4; NORM['warLow' + t] = 1.3; NORM['warHigh' + t] = 1.3; }
// 曲の本当の長さ（秒・譜面の小節×拍）。AAC は終わりに 10〜20ms の無音を足すので、輪はここで切る（継ぎ目の途切れ・カチッを無くす。K299 11/18）
const LOOP = { title: 80, sanga: 64, pre: 48, warLow: 60, warHigh: 60, gaika: 49.6552, aika: 53.3333, honjin: 40, dojo: 36.9231, shusse: 37.5, peaceHome: 68.5714, peaceMap: 58.1818, peaceCalm: 67.2, peaceRise: 54.1935 };
LOOP.kessen = 90; LOOP.kengeki = 98.909; LOOP.kandaiko = 83.028; LOOP.epicj = 91.2; LOOP.amenoshita = 120; NORM.epicj = 1.17; NORM.amenoshita = 1.15; LOOP.uchiiri = 74.83; LOOP.sekimata = 104; NORM.uchiiri = 0.81; NORM.sekimata = 1.04; if (K1909) { LOOP.aika = 90; LOOP.gaika = 59; NORM.aika = 1.5; NORM.gaika = 1.45; }   // 曲全体の聞こえの大きさを前の曲にそろえた（決戦の曲は前半が静かなので少し上げた）
// 1/02 kaito2 T8 曲の大きさを揃える：後から足した 8 曲は鳴る大きさが -14.4〜-16.7 LUFS で、前の曲（約 -12.6）より 2〜4dB 小さかった（tools/oto_kyoku.mjs で測った）。?oto0102=1 で入（既定は切・耳で聞いてから）
if (typeof location !== 'undefined' && /[?&]oto0102=1(&|$)/.test(location.search || '')) {
  Object.assign(NORM, { kengeki: 1.45, kandaiko: 1.15, epicj: 1.51, amenoshita: 1.48, uchiiri: 1.30, sekimata: 1.27 });
  if (K1909) Object.assign(NORM, { aika: 2.14, gaika: 1.95 });
}
const T_LEN = { 1: [34.2857, 35.5556], 2: [48, 48], 3: [40, 41.7391], 4: [32.7273, 34.2857] };   // [静か, 押し合い・山場]
for (const t of [1, 2, 3, 4]) { LOOP['pre' + t] = T_LEN[t][0]; LOOP['warLow' + t] = LOOP['warHigh' + t] = T_LEN[t][1]; }
// 場面 → { 曲: 混ぜ具合 }。合戦の三段は同じ二曲の混ぜ方だけが違う（頭がそろったまま移る）
const SCENES = {
  // 城下（town）は本物の曲を当てず、9月の自作の四季の曲（music_sep.js）を鳴らす
  title: { peaceHome: 1 }, promote: { peaceRise: 1 },
  map: { peaceMap: 1 }, honjin: { peaceCalm: 1 }, dojo: { peaceCalm: 1 },
  victory: { gaika: 1 }, defeat: { aika: 1 },
  prebattle: { pre: 1 },
  battle: { warLow: 1, warHigh: 0.5 },
  climax: { warLow: 0.55, warHigh: 1 },
  tension: { warLow: 0.5, warHigh: 0.85 },
};
// K299 戦ごとの節（kaito 11/14「各ステージ（戦）で曲を変える」）：押し合い・山場の二曲と同じ拍・同じ長さの、その戦だけの旋律を一本重ねる。
// 譜面は prototype/tools/bgm_taiga/score_battles.py（taiga_b_<戦の id>.m4a・32kbps）。無い戦・読めない時はこの層だけ抜いて鳴らす
// [節の重み, ほかの層に掛ける数]。節を足しても全体の大きさが変わらないように測って決めた（5戦の平均で ±0.1dB・docs/evidence_cloud_1118/K299/loudness.md）
const BATTLE_MIX = { battle: [0.75, 0.86], climax: [0.55, 0.92], tension: [0.5, 0.92] };
export const REAL_WAR = new Set(['prebattle', 'battle', 'climax', 'tension']);
// K564 二本目（F44 12/11）：?k564am=0 で前（場面の替わりで使わない曲をその場で手放さない・戦ごとの節を戦の曲の前でも先に読む）
const K564A = typeof location === 'undefined' || !/[?&]k564am=0(&|$)/.test(location.search);
// 入りの強さ（11/19 司令塔「突撃・勝ち・負けの入りを一段」）：勝ちは前の戦の曲を早く引いて0.9秒で立ち上げ、負けは1.8秒で沈むように入る（前は全部2.5秒で、頭の一打が埋もれていた）
//   出世（11/19）は頭の一打（-19dB）を、稽古場は頭の太鼓（-15.6dB、次の0.5秒は -21.6dB）を埋めないよう素早く入る。本陣は頭から満ちた曲なので少し早める。題と山河（地図）は静かに始まる曲なので今のまま2.5秒
const ENTRY = { victory: [0.9, 1.2], defeat: [1.8, 1.6], promote: [2, 2], dojo: [2, 2], honjin: [2, 2], title: [2, 2], map: [2, 2], prebattle: [2, 2] };   // K710：戦の出入り・戦以外の場面の替わりは約2秒で重ねる   // [入り, 前の曲の引き]

import { MEM_GB } from './device_tier.js';
// 12/14 kaito「ゲームがスタートしない」（1.11 稲生・桶狭間の 0 分目の落ち）：記憶 4GB 以下の端末は、解いた曲を一つの耳（mono）・低い刻み（3GB 24kHz・4GB 32kHz）に
//   縮めて持つ（48kHz の二つの耳の 1/4〜1/3。稲生の 40 秒で 53〜104MB → 15〜35MB）。曲・混ぜ方・輪の切れ目（秒）は同じ。?bgmlo=0 で前・?bgmlo=1 で 8GB でも縮める
const BGM_LO = typeof location !== 'undefined' && /[?&]bgmlo=0(&|$)/.test(location.search) ? 0
  : typeof location !== 'undefined' && /[?&]bgmlo=1(&|$)/.test(location.search) ? 24000
  : MEM_GB != null && MEM_GB <= 3 ? 24000 : MEM_GB != null && MEM_GB <= 4 ? 32000 : 0;
function shrinkPcm(ctx, b) {
  if (!BGM_LO || !b || b.sampleRate <= BGM_LO) return b;
  const n = b.numberOfChannels, len = b.length, step = b.sampleRate / BGM_LO, m = Math.floor(len / step);
  let o; try { o = ctx.createBuffer(1, m, BGM_LO); } catch (e) { return b; }
  const d = o.getChannelData(0), ch = []; for (let c = 0; c < n; c++) ch.push(b.getChannelData(c));
  const k = 1 / n;
  for (let i = 0; i < m; i++) {
    // 刻みの間を均して取る（線の補いより折り返しの濁りが少ない・軽い）
    const a = Math.floor(i * step), z = Math.min(len, Math.floor((i + 1) * step));
    let s = 0; for (let c = 0; c < n; c++) { const x = ch[c]; for (let j = a; j < z; j++) s += x[j]; }
    d[i] = s * k / Math.max(1, z - a);
  }
  return o;
}

// t1225 kyoku：後から読めなかった時に控えの曲へ渡したら、鳴らし続けていた前の場面の曲を引く（前は輪のまま残り、控えと重なった）。?k1225kj=0 で前
const K1225KJ = !/[?&]k1225kj=0(&|$)/.test(globalThis.location?.search || '');

// onFail(name, o)：曲を読めなかった時に呼ぶ（K360① 11/17 kaito「BGM が消えた」：読み込みが後から失敗すると何も鳴らないまま止まっていた。audio.js が9月の自作の曲へ戻す）
export function createRealBgm(ctx, dest, onFail = null) {
  const out = ctx.createGain(); out.connect(dest);
  const base = (f) => new URL('../assets/bgm/' + f, import.meta.url).href;
  const bufs = {}, loading = {}, failed = new Set(), live = {};
  // K564 二本目（F44 12/11）：斬り合いの間（押し合い・山場）は静かな曲（pre・解いて 11〜16.5MB）が鳴っていない。引いてから 45秒たったら手放し、
  //   静かに戻る七秒の溜めの頭（audio.js の preload）で読み直す。鳴る曲・混ぜ方・替わりの時刻は同じ
  const PRE_IDLE = 45000; let preOffAt = 0, preWantUntil = 0;
  const fading = new Set();   // 引いている最中の曲（K564 の数え用：bufs から外れても、止まるまでは解いた入れ物を握っている）
  let cur = null, token = 0, tune = 0, bkey = null;
  const kessenOn = (name) => { const k = name === 'climax' ? yamaOf(bkey, tune) : null; return k && !failed.has(k) ? k : null; };   // その戦の山場の一本（無ければ null＝いつもの三層）
  // 戦の場面の混ぜ方を、今の戦の性格の曲に読み替える（pre → pre2 など）。押し合い・山場には戦ごとの節を足す
  const mixOf = (name) => {
    const m = SCENES[name];
    if (!m || !REAL_WAR.has(name)) return m;
    if (kessenOn(name)) return { [kessenOn(name)]: 1, ['warLow' + (tune || '')]: 0 };   // 大きな決戦の山場：静かな層は音を絞って回し続け、戻る時にすぐ鳴らす
    const bm = bkey && BATTLE_MIX[name] && !failed.has(bkey) ? BATTLE_MIX[name] : null;
    const o = {}; for (const k of Object.keys(m)) o[tune ? k + tune : k] = m[k] * (bm ? bm[1] : 1);
    if (bm) o[bkey] = bm[0];
    return o;
  };

  function load(k, file = URLS[k]) {
    if (bufs[k]) return Promise.resolve(bufs[k]);
    if (failed.has(k)) return Promise.reject(new Error(k));
    return loading[k] ||= fetch(base(file)).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      // 解けない時は呼び返しと断った約束の両方を返す端末がある。約束の断りも受ける（二度目の ng は何もしない）
      .then((a) => new Promise((ok, ng) => ctx.decodeAudioData(a, (b) => ok(shrinkPcm(ctx, b)), ng)?.catch?.(ng)))
      .then((b) => { delete loading[k]; return (bufs[k] = b); })   // 読み終えたら約束を手放す（trim で外した後に読み直せるように・古い buffer を握らない）
      .catch((e) => { failed.add(k); delete loading[k]; throw e; });
  }
  function ramp(g, v, tc) {
    const t = ctx.currentTime;
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.setTargetAtTime(v, t, Math.max(0.05, tc));
  }
  function start(k, tc) {
    if (live[k]) return live[k];
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = bufs[k]; src.loop = true; g.gain.value = 0;
    const len = LOOP[k] ?? (k.startsWith('b_') ? (tune ? T_LEN[tune][1] : LOOP.warLow) : 0);   // 戦ごとの節は押し合いの曲と同じ長さ
    if (len && len < src.buffer.duration && len > src.buffer.duration - 0.1) { src.loopStart = 0; src.loopEnd = len; }
    src.connect(g); g.connect(out);
    // 同じ長さの層が鳴っていれば、その頭に合わせて途中から入る（戦ごとの節が後から重なっても拍がずれない）
    const d = src.loopEnd || src.buffer.duration, mate = Object.values(live).find((l) => Math.abs((l.src.loopEnd || l.src.buffer.duration) - d) < 0.05);
    const off = mate ? (ctx.currentTime - mate.t0) % d : 0;
    src.start(0, off);
    return (live[k] = { src, g, t0: ctx.currentTime - off });
  }
  function drop(k, fade) {
    const l = live[k]; if (!l) return;
    delete live[k]; fading.add(l);
    if (K564A && /^pre\d?$/.test(k)) { preOffAt = performance.now(); setTimeout(trim, PRE_IDLE + 500); }
    ramp(l.g, 0, fade / 3);
    setTimeout(() => { try { l.src.stop(); l.src.disconnect(); l.g.disconnect(); } catch (e) { /* 止まり済み */ } fading.delete(l); trim(); }, fade * 1000 + 400);
  }
  // 読んだ曲を持ちすぎない（K374 11/18：一曲を戻すと 35〜80秒×2ch×4バイト＝12〜28MB。戦ごとの節と性格の曲を全部持つと
  //   長く遊ぶほど数百MBになり、携帯で落ちる元になる）。鳴っている曲と、今の戦の三曲（静か・押し合い・山場）と節だけ残す。外した曲は要る時に読み直す（ファイルは手元の HTTP の控えから）
  function trim() {
    const keep = new Set([...Object.keys(live), ...Object.keys(mixOf(cur) || {})]);   // 読み込み中の場面の曲も外さない
    const now = performance.now(), preIdle = K564A && cur !== 'prebattle' && now - preOffAt > PRE_IDLE && now > preWantUntil;
    if (cur && REAL_WAR.has(cur) && !kessenOn(cur)) for (const b of ['pre', 'warLow', 'warHigh']) if (b !== 'pre' || !preIdle) keep.add(tune ? b + tune : b);   // 戦の曲でない時（戦を出た後）は戦の三曲を持たない（K643 音）
    if (bkey && !kessenOn(cur) && (!cur || REAL_WAR.has(cur) || window.__apx?.oldbgmwin)) keep.add(bkey);   // 勝ち・負けの曲に替わった後は戦ごとの節も持たない（K564 12/2・要れば読み直す）
    for (const k of Object.keys(bufs)) if (!keep.has(k) && !loading[k]) delete bufs[k];
  }

  // 中からの替わり（性格・節）で鳴らし始められなかった時は、呼び元が戻り値を見ないので、ここで控えの曲へ戻す知らせを出す
  function replay() {
    const name = cur, o = { fadeIn: 2 };
    if (!api.play(name, o) && cur === null) { try { onFail?.(name, o); } catch (e) { /* 戻せなければ無音 */ } }
  }

  const api = {
    // 曲を替える。頼めた（読んでいる最中も含む）なら true、この場面に本物の曲が無い・読めない時は false
    play(name, o = {}) {
      const mix = mixOf(name);
      if (!mix) return false;
      const keys = Object.keys(mix);
      if (keys.some((k) => failed.has(k) && k !== bkey)) return false;
      const fade = o.fadeIn ?? ENTRY[name]?.[0] ?? (REAL_WAR.has(name) && cur && REAL_WAR.has(cur) ? 3 : 2.5);
      const my = ++token; cur = name;
      const apply = () => {
        if (my !== token) return;
        for (const k of Object.keys(live)) if (!(k in mix)) drop(k, o.fadeOut ?? ENTRY[name]?.[1] ?? 2.5);
        for (const k of Object.keys(mix)) { const l = start(k); ramp(l.g, mix[k] * NORM[k], fade / 3); }
        if (K564A) trim();   // 鳴っていない前の場面の曲と鳴らし終えた法螺貝（解いて 24MB＋6MB）を、次の曲が入ったその場で手放す（前は戦の曲の性格が替わる時にたまたま手放していた）
      };
      // 鳴らし始められない（音源が作れない・始められない）時は、途中まで始めた層も引いて false（控えの曲と二重に鳴らさない）
      const applied = () => {
        try { apply(); return true; } catch (e) {
          cur = null;
          for (const k of Object.keys(live)) drop(k, 0.3);
          return false;
        }
      };
      // 控えの曲を頼めた時だけ引く（受け手が無い・投げた時は、前の曲を残して無音にしない）。引く長さは audio.js が戻り値で控えへ戻す道（real.stop）と同じ
      const fallBack = () => { try { if (!onFail) return; onFail(name, o); if (K1225KJ) for (const k of Object.keys(live)) drop(k, o.fadeOut ?? 1.5); } catch (e) { /* 戻せなければ前のまま */ } };
      const need = keys.filter((k) => !bufs[k]);
      // 別の戦の曲（性格や節が替わった）が読み込みの間も鳴り続けないよう、戦の曲どうしの替わりで新しい曲を待つ時は、今の戦の曲に無い層を先に引く（11/18：新しい戦の始めに前の戦の静かな曲が1.5秒ほど鳴っていた）
      //   同じ戦の中の替わり（静か→押し合い）は、読み終えるまで今の曲を鳴らし続ける（11/19：突撃で押し合いへ上げた時、読み込みの間が無音になっていた）
      const other = (k) => YAMAKYOKU.has(k) ? yamaOf(bkey, tune) !== k : (k.startsWith('b_') ? k !== bkey : (k.match(/^(?:pre|warLow|warHigh)(\d?)$/) || [])[1] !== (tune ? String(tune) : ''));
      if (need.length && REAL_WAR.has(name)) for (const k of Object.keys(live)) if (!(k in mix) && /^(pre|warLow|warHigh|b_|kessen|kengeki|kandaiko)/.test(k) && other(k)) drop(k, 1.2);
      // K564 12/2（クラウドさ）：実機（clear32 11/30）の山崎・小牧長久手二は、勝ちの曲（taiga_victory）を読みに行った0.1秒後に落ちた。
      //   戦の曲（静か・押し合い・山場・節＝解いた入れ物で一曲 15〜25MB）を鳴らしたまま勝ち・負けの曲を解くと、記憶の一番高い戦の終わりに約20MB 足していた。
      //   戦を出る替わりで新しい曲を読む時は、先に戦の曲を素早く引いて手放し（drop の後の trim）、それから読む。?apx の oldbgmwin で前の通り
      const leaveWar = need.length && !REAL_WAR.has(name) && Object.keys(live).some((k) => /^(pre|warLow|warHigh|b_|kessen|kengeki|kandaiko)/.test(k)) && !window.__apx?.oldbgmwin;
      if (leaveWar) for (const k of Object.keys(live)) if (!(k in mix)) drop(k, 0.6);
      // K1909：決戦の曲と替わる時は、引く曲を先に手放してから読む（重ねて解くと記憶の山が 17MB 高くなる・K564）。その間は静かな層だけが鳴る
      const kSwap = !leaveWar && need.length && REAL_WAR.has(name) && (kessenOn(name) || !!live.kessen || !!live.kengeki || !!live.kandaiko) && Object.keys(live).some((k) => !(k in mix));
      if (kSwap) {
        for (const k of Object.keys(live)) if (!(k in mix)) drop(k, 1.2);
        const low = 'warLow' + (tune || ''); if (live[low]) ramp(live[low].g, NORM[low], 0.4);
      }
      if (!need.length) return applied();
      else if (kSwap) setTimeout(() => { if (my === token) loadAll(); }, 1700);
      else if (leaveWar) setTimeout(() => { if (my === token) loadAll(); }, 1100);
      else loadAll();
      function loadAll() { Promise.all(keys.map((k) => (k === bkey ? load(k).catch(() => { delete mix[k]; }) : load(k)))).then(() => { if (!applied()) fallBack(); }).catch(() => { if (my === token) { if (Object.keys(mix).some((k) => YAMAKYOKU.has(k) && failed.has(k)) && api.play(name, o)) return; cur = null; fallBack(); } }); }   // 決戦の曲だけ読めない時は、いつもの山場の三層へ
      return true;
    },
    // 戦を出る時（K643 音）：鳴っていない・読み込み中でない曲の解いた入れ物を全部手放し、戦ごとの節の札も外す。要る時は読み直す
    release() {
      bkey = null;
      for (const k of Object.keys(bufs)) if (!live[k] && !loading[k]) delete bufs[k];
    },
    stop(fade = 2) {
      token++; cur = null;
      for (const k of Object.keys(live)) drop(k, fade);
    },
    now: () => cur,
    // 戦ごとの曲（0〜4）。戦の曲が鳴っている間に替われば、その場で替える
    setTune(t) {
      t = (t | 0) % 5; if (t === tune) return;
      tune = t;
      if (cur && REAL_WAR.has(cur)) replay();
      trim();
    },
    tune: () => tune,
    // 戦ごとの節（K299）。戦の id を渡す。次の play から重なる（setTune の後に呼ぶと同じ時に替わる）
    setBattle(id) {
      const k = id && /^[a-z0-9_]+$/.test(id) ? 'b_' + id : null;
      // K564 二本目：支度の間（戦の曲が鳴る前）に先に決めた時は節を読まず、戦が組めた時の同じ呼び出しで読む（前の場面の曲と重ねて解かない）
      const early = K564A && !(cur && REAL_WAR.has(cur));
      if (k === bkey) { if (k && !early && !bufs[k] && !loading[k] && !failed.has(k)) load(k).catch(() => {}); return; }
      if (k && !URLS[k]) { URLS[k] = `taiga_b_${id}.m4a`; NORM[k] = 1.3; }
      bkey = k;
      if (k && !early) load(k).catch(() => {});   // 戦の前（静かな曲の間）に読んでおき、押し合いの頭で待たせない
      if (cur && REAL_WAR.has(cur)) replay();
      trim();
    },
    battle: () => bkey,
    // 今の場面で鳴っている曲の札（確かめ用）
    tracks: () => Object.entries(mixOf(cur) || {}).map(([k, v]) => URLS[k] + (v === 1 ? '' : '×' + +v.toFixed(2))),
    stats: () => ({ now: cur, tune, live: Object.keys(live), loaded: Object.keys(bufs), failed: [...failed] }),
    // K564 確かめ用：解いて持っている曲の大きさ（バイト）と秒
    memBytes: () => { const all = new Set(Object.values(bufs)); for (const l of Object.values(live)) all.add(l.src.buffer); for (const l of fading) all.add(l.src.buffer); let n = 0, s = 0; for (const b of all) if (b) { n += b.length * b.numberOfChannels * 4; s += b.duration; } return { bytes: n, sec: Math.round(s), count: all.size, loading: Object.keys(loading).length, keys: Object.keys(bufs).join(',') + '|' + Object.keys(live).join(',') + '|' + fading.size }; },
    // 法螺貝：戦の始まり。一度鳴らせば二十秒は鳴らさない
    horn(vol = 0.7, delay = 0.4) {
      const now = performance.now();
      if (this._hornAt && now - this._hornAt < 20000) return;
      this._hornAt = now;
      load('horagai', 'horagai_ohrwurm.m4a').then((b) => {
        const s = ctx.createBufferSource(), g = ctx.createGain();
        s.buffer = b; g.gain.value = vol; s.connect(g); g.connect(out); s.start(ctx.currentTime + delay);
      }).catch(() => {});
    },
    // 突撃の押し（11/19）：曲全体を k 倍に素早く上げ、sec 秒後にゆっくり戻す。重ねて呼んでも k 倍より上がらない
    //   delay 秒あとから上げる（下知の鬨の間は audio.js が曲を下げるので、その明けに合わせる）
    swell(k = 1.45, sec = 3, delay = 0) {
      const t = ctx.currentTime;
      out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t);
      out.gain.setTargetAtTime(k, t + delay, delay ? 0.2 : 0.08); out.gain.setTargetAtTime(1, t + delay + sec, 1.2);
    },
    // 曲が鳴る前に取っておく（本陣へ入る時などに）
    preload(name) { if (name === 'prebattle') { preWantUntil = performance.now() + 20000; setTimeout(trim, 20500); } for (const k of Object.keys(mixOf(name) || {})) load(k).catch(() => {}); },
  };
  return api;
}
