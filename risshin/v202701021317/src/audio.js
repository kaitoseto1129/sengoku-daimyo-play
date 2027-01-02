// WebAudio で合成する効果音（音源ファイルなし）
import { S, MEM_TIGHT, BGM, SE } from './settings.js';
import { createMusic } from './music_sep.js'; // 11/4 kaito「9月のやつ気に入ってた」：曲は9月の自作の和の曲に戻す
import { tuneOf } from './music_war.js';
// 戦の曲（kaito 11/9「戦と戦以外で曲を分ける。戦ごとに合う曲」）：戦の三段（prebattle・battle・climax）だけ music.js の戦の曲（music_war.js）で鳴らし、
// ほかの場面は今の曲（music_sep.js・9月の曲）のまま。11/9 徳川C：前は audio.js が music_sep.js しか作らず、戦の曲が鳴らないうえ setWarTune・setWarStage が落ちていた
import { createMusic as createWarMusic } from './music.js';
const WAR_CUE = new Set(['prebattle', 'battle', 'climax']);
let warEng = null;
import { createRealBgm, REAL_WAR } from './bgm_real.js';
import { createSoundPath, sampleSoundPath } from './audio_path.js';
import { fieldState } from './world_fields.js';
import { takePosition, releasePosition, positionStats } from './audio_positions.js';
import { holdOAC } from './oac_hold.js';
import { k0101On } from './k1223_winmem.js';   // 1/1：記憶の細い端末は勝ちの曲を戦の片付けの後に読む

// 音の釣り合いはここで決める。小さい優先度から譲り、危険と下知の枠を残す。
// 音源は効果音24・曲32・使い回す環境音16まで（合わせて72）。
const MIX = {
  hard: 72, sources: 24, events: 24, ambient: 16,
  environment: 0.6, music: 0.75, hoofRumble: 0.55,
  speech: { ambient: 0.16, music: 0.15, background: 0.18, command: 0.5, danger: 0.8 },   // 音の釣り合い（11/17）：合戦の曲の山場で声が曲の上に4dB未満の戦が6つあったので曲を 0.2→0.15
  command: { ambient: 0.38, music: 0.45, background: 0.35, seconds: 6.5 },
  danger: { ambient: 0.45, music: 0.55, background: 0.45, seconds: 0.7 },
};
const MIX_KIND = {
  background: { gain: 0.65, priority: 0, cap: 24 },
  battle: { gain: 0.85, priority: 1, cap: 24 },
  soldier: { gain: 0.7, priority: 0, cap: 24 },
  gun: { gain: 0.9, priority: 1, cap: 24, events: 8 },   // K639 ④（kaito 11/22「鉄砲の音が小さい」）：0.7→0.9
  bullet: { gain: 1, priority: 3, cap: MIX.sources, events: 4 },
  horse: { gain: 0.65, priority: 0, cap: 24 },
  command: { gain: 1, priority: 2, cap: 40 },
  notice: { gain: 0.9, priority: 2, cap: 40 },
  danger: { gain: 1, priority: 3, cap: MIX.sources },
  feedback: { gain: 1, priority: 2, cap: 40, events: 3 },
  playerGun: { gain: 1, priority: 3, cap: MIX.sources, events: 2 },
};
// K749 31章 音の優先順位（大きいほど残す）：①直近の危険 ②任務・使番・将の台詞 ③近くの打ち合い ④鉄砲 ⑤近くの傷の声 ⑥騎馬 ⑦中ほど ⑧遠く ⑨環境
//   上限を超えた時、低い順から止める・省く（mixed と room）。?k749=0 で前の強さだけの比べに戻る
for (const [k, r] of Object.entries({ danger: 10, bullet: 10, playerGun: 9, command: 9, notice: 9, feedback: 8, battle: 7, gun: 6, soldier: 5, horse: 4, background: 2 })) MIX_KIND[k].rank = r;
// 雑賀の下知に結び付いた声は、普段の掛け声と別枠。既存の合成音を使い回す。
const SAIKA_RELAYS = { saika_advance: 'soldier_advance', saika_retreat: 'soldier_retreat', saika_stop: 'soldier_stop', saika_toki: 'squadToki' };
const SAIKA_ENEMY_CALLS = { saika_enemy_toki: 'squadEnemyShout', saika_enemy_call: 'soldier_enemy', saika_gun_ready: 'soldier_gunReady' };
const COMMAND_SOUNDS = new Set(['kaburaya', 'horagai', 'taiko', 'sig_susume', 'sig_hike', 'sig_tomare', 'sig_atsumare', 'sig_hajime', 'sig_kakari', 'sig_nobiki', 'sig_kakari_taiko', 'sig_nobiki_taiko', 'sig_hora', 'sig_atsume', 'sig_fire', 'sig_enemyToki', 'sig_toki', 'sig_eiei', 'kane', 'jindaiko', 'bell', 'bellRapid', 'fukusho', 'okReply', 'tokiOrder', 'eshoutOrder', 'retreatOrder', 'sig_saika_tomare', 'sig_saika_nobiki', 'sig_kakomi']);
const DANGER_SOUNDS = new Set(['whiz', 'heart', 'woundPulse', 'parry', 'block', 'guard', 'projectileCall']);
const NOTICE_SOUNDS = new Set(['ui', 'obj', 'merit', 'neg', 'victory', 'promote', 'back', 'deny', 'messenger', 'gateCollapse', 'gateBreak', 'gateBreakWood', 'commanderKilled', 'reinforcement']);
const SOLDIER_SOUNDS = new Set(['jinchuWhisper', 'cry', 'shout', 'toki', 'eiei', 'eshout', 'umeki', 'soldierBreath', 'far', 'siegeDistant', 'unitBreak', 'okToki', 'tedo_toki', 'squadToki', 'squadEnemyShout']);
// 下知の別名も声として扱い、戦や呼び出し元によって山のこだまが戻らないようにする。
const VOICE_ORDERS = new Set(['tokiOrder', 'eshoutOrder', 'retreatOrder', 'fukusho']);
// 日本語の肉声と確認できない兵声は、効果音・遠景・出来事からも鳴らさない。
const MUTED_VOICES = new Set(['jinchuWhisper', 'cry', 'shout', 'toki', 'eiei', 'eshout', 'umeki', 'far', 'himei', 'fukusho', 'ou', 'roar']);
// 10/27：日本語の肉声で作った鬨（ElevenLabs の日本語の声を重ねた「えい、えい、おう」「おおーっ」）は、録音が読めた時だけ鳴らす
const JA_CROWD = new Set(['toki', 'eiei', 'ou']);
let syntheticSound = false;
const mutedVoice = (name) => {
  if (syntheticSound && (JA_CROWD.has(name) || name === 'eshout' || name === 'soldier_retreat' || name === 'jinchuWhisper')) return false;
  return name.startsWith('soldier_') || MUTED_VOICES.has(name) && !(JA_CROWD.has(name) && REAL[name]);
};
// 自分の馬の一完歩ごとの蹄・馬具の音。入口の間引き（同じ音は1.2秒に一度・三回で休み）を受けず、足並みのまま鳴る
const FOOT_SOUNDS = new Set(['hoofWalk', 'hoofTrot', 'hoofCanter', 'hoofGallop', 'tack']);
const HORSE_SOUNDS = new Set(['hoofWalk', 'hoofTrot', 'hoofCanter', 'hoofGallop', 'tack', 'gallop', 'gallopWet', 'hooves', 'hoovesWet', 'hoovesWalkWet', 'hoovesWade', 'hoovesWadeQuick', 'hoofBeat', 'neigh', 'snort', 'tramp']);
const GUN_SOUNDS = new Set(['playerGun', 'gun', 'gunEcho', 'gunValleyTail', 'volley', 'volleySmall', 'gunScatter', 'bulletHit', 'bulletArmor', 'crack', 'gunWet', 'saika_gun']);
function soundKind(name) {
  if (name === 'whiz') return MIX_KIND.bullet;
  if (busOverride === ambBus && ambBus) return MIX_KIND.background;
  if (name === 'playerCut' || name === 'playerKill' || name === 'playerArmor' || name === 'gateMallet') return MIX_KIND.feedback;
  // 本人の鉄砲は台詞・下知の間も沈めない（11/7 鴫野）
  if (name === 'playerGun') return MIX_KIND.playerGun;
  if (DANGER_SOUNDS.has(name)) return MIX_KIND.danger;
  if (COMMAND_SOUNDS.has(name) || SAIKA_RELAYS[name]) return MIX_KIND.command;
  // 雑賀の「構え」は射撃直前の知らせ。乱戦の普段の声に枠を奪われないようにする。
  // 音量・十四秒の間隔・一人分の合成音はそのまま使う。
  if (name === 'saika_gun_ready') return MIX_KIND.notice;
  if (NOTICE_SOUNDS.has(name)) return MIX_KIND.notice;
  if (name.startsWith('soldier_') || name.startsWith('okCall_') || SOLDIER_SOUNDS.has(name) || SAIKA_ENEMY_CALLS[name]) return MIX_KIND.soldier;
  if (HORSE_SOUNDS.has(name)) return MIX_KIND.horse;
  if (GUN_SOUNDS.has(name)) return MIX_KIND.gun;
  return MIX_KIND.battle;
}
// 出口の音量だけを動かす。24組の出口を使い回し、毎コマは作らない。
const mixSlots = Array.from({ length: MIX.events }, () => ({ node: null, wet: null, muted: false, until: 0, kind: MIX_KIND.background, name: '', group: '', strength: 1 }));
let mixCurrent = null, speechUntil = 0, commandUntil = 0, dangerUntil = 0;
function mixLevel(kind, now = ctx.currentTime) {
  let k = kind.gain;
  if (kind === MIX_KIND.soldier) k *= S.battleVoice === 'off' ? 0 : S.volVoice;
  if (now < speechUntil) k *= kind.priority >= 3 ? MIX.speech.danger : kind.priority >= 2 ? MIX.speech.command : MIX.speech.background;
  if (kind.priority < 2) {
    if (now < commandUntil) k *= MIX.command.background;
    if (now < dangerUntil) k *= MIX.danger.background;
  }
  return k;
}
function refreshMix() {
  const now = ctx.currentTime;
  const speechEnd = Math.max(now, speechUntil), commandEnd = Math.max(now, commandUntil), dangerEnd = Math.max(now, dangerUntil);
  const first = Math.min(speechEnd, commandEnd, dangerEnd), last = Math.max(speechEnd, commandEnd, dangerEnd);
  const middle = speechEnd + commandEnd + dangerEnd - first - last;
  for (const slot of mixSlots) {
    if (!slot.node || slot.muted || slot.until <= now) continue;
    for (let i = 0; i < 2; i++) {
      const g = (i ? slot.wet : slot.node).gain;
      g.cancelScheduledValues(now); g.setValueAtTime(g.value, now);
      g.setTargetAtTime(mixLevel(slot.kind), now, 0.025);
      // 期限ごとに戻す。毎コマの見張りや予約用の配列は作らない。
      for (let j = 0; j < 3; j++) {
        const t = j === 0 ? first : j === 1 ? middle : last;
        if (t > now) g.setTargetAtTime(mixLevel(slot.kind, t), t, 0.25);
      }
    }
  }
}
function focusMix(kind, sec) {
  if (!ctx) return;
  const now = ctx.currentTime;
  // 11/21 cloud-28（③の音の大きさ：関ヶ原は合図が続き、曲が八割の間 0.45 に下げられたまま約十dB 小さかった）：
  //   号令の下げが続けて来た時（前の下げの終わりから四秒内）は、曲を 0.7 までしか下げない。初めの一つは今まで通り深く下げる
  const chained = kind === 'command' && commandUntil > now - 4;
  if (kind === 'speech') speechUntil = Math.max(speechUntil, now + sec);
  else if (kind === 'command') commandUntil = Math.max(commandUntil, now + sec);
  else dangerUntil = Math.max(dangerUntil, now + sec);
  const policy = MIX[kind];
  if (chained && musicDuck?._d && !(speechUntil > now)) musicDuck._d.k = Math.max(musicDuck._d.k, 0.7);
  pump([[ambDuck, policy.ambient], [musicDuck, chained ? 0.7 : policy.music]], sec);
  refreshMix();
}
function mixed(kind, fn, name = '', policy = null, group = '', vol = 1) {
  if (mixCurrent) return fn(); // 一つの音の中の重ね音は同じ出口と優先度にそろえる
  live();
  const now = ctx.currentTime;
  let slot = null;
  const strength = soundStrength(vol);
  const cap = kind.priority < 2 ? MIX.events - 8 : kind.priority === 2 ? MIX.events - 4 : MIX.events;
  for (;;) {
    let count = 0, same = 0, named = 0;
    for (const v of mixSlots) {
      if (v.until > now) {
        count++; if (v.kind === kind) same++;
        if (name && (v.name === name || group && v.group === group)) named++;
      } else if (!slot) slot = v;
    }
    const sameFull = same >= (kind.events ?? MIX.events), namedFull = policy && named >= policy.cap;
    if (slot && count < cap && !sameFull && !namedFull) break;
    let weak = null;
    for (const v of mixSlots) {
      if (v.until <= now) continue;
      // K749：自分より順位の低い音は（近くても）譲らせる。同じ順位は今まで通り弱い遠い音から
      if (K749 && !sameFull && !namedFull && v.kind.rank < kind.rank) { if (!weak || v.kind.rank < weak.kind.rank || v.kind.rank === weak.kind.rank && v.strength < weak.strength) weak = v; continue; }
      if (K749 && !sameFull && !namedFull && v.kind.rank > kind.rank) continue;
      if (!v.yieldable || v.strength >= strength) continue;
      if (K749 && weak && weak.kind.rank < kind.rank) continue;
      if (sameFull && v.kind !== kind) continue;
      if (namedFull && v.name !== name && (!group || v.group !== group)) continue;
      if (!weak || v.strength < weak.strength) weak = v;
    }
    if (!weak) { dropped++; return; }
    if (K749 && weak.kind.rank < kind.rank) k749Stat.rankDrop++;
    for (let i = ends.length - 1; i >= 0; i--) if (ends[i] && ends[i].sound.slot === weak) releaseSound(ends[i].sound, true);
    weak.until = 0; weak.node.disconnect(); weak.wet.disconnect(); slot = weak;
  }
  if (!slot.node) { slot.node = ctx.createGain(); slot.wet = ctx.createGain(); }
  else { slot.node.disconnect(); slot.wet.disconnect(); }
  const prev = out;
  if (revIn) slot.wet.connect(revIn);
  slot.strength = strength;
  slot.yieldable = curD > 18 || strength < 0.15 || kind === MIX_KIND.background;
  slot.node.connect(dest()); slot.muted = false; slot.kind = kind; slot.name = name; slot.group = group; slot.until = now + 0.1;
  slot.node.gain.cancelScheduledValues(now); slot.node.gain.setValueAtTime(mixLevel(kind), now);
  slot.wet.gain.cancelScheduledValues(now); slot.wet.gain.setValueAtTime(mixLevel(kind), now);
  out = slot.node; mixCurrent = slot;
  refreshMix();
  try { fn(); } finally {
    out = prev; mixCurrent = null;
    if (!ends.some(v => v.sound.slot === slot)) {
      slot.until = 0; slot.node.disconnect(); slot.wet.disconnect();
    }
  }
}

let ctx = null;
let master = null;
let comp = null;
let noiseBuf = null;
let rainNode = null;
let crowdNode = null;
let windNode = null;
let riverNode = null;
let marchNode = null;
let kettleNode = null;
const eveSt = { kind: null, nextT: 0, alarms: 0 };
let cicadaNode = null, frogT = 2, flapT = 1, rainLow = null;
let chirpT = 3;
let heartT = 0;
let sfxBus = null, ambBus = null, musicBus = null;
let sfxDuck = null, ambDuck = null, musicDuck = null; // 混ぜの引き下げ（音量の設定は各 Bus のまま。こちらは一時の下げだけ）
let irBuf = null;
let droneT = 0, beatT = 0, beatN = 0;
let townTimer = null;
let bidWant = null; // 戦の id（K299 戦ごとの節）
let real = null; // 本物の曲（bgm_real.js）。あれば場面の曲はこちらが鳴らし、自作の曲は読めない時の控え
let music = null, musicWant = null; // 楽の音（music.js）と、音が出せる前に頼まれた曲
// 1/02 雲S1（kaito の耳で聞き比べる試し・?kyoku6=1・既定は切）：合戦の曲（battle・climax）の間だけ曲を 6dB 下げる。箱の数では曲の中央が効果音より 6〜13dB 大きい（docs/specs/k2_t8_0102.md 二）
const KYOKU6 = /[?&]kyoku6=1(&|$)/.test(globalThis.location?.search || '');
let kyokuSen = null;
let audioDucked = false;
let interiorAmbient = null;
let muffle = null, deafUntil = 0, woundMuffleT = 0;

let audioWarned = false, audioPending = null, audioNeedsGesture = false;
// 裏から戻った時は、次の手動操作で再開する。予約した合図は音の時計と一緒に休む。
// 11/18 クラウド（iPhone の箱の点検）：iOS の WebKit は touchstart・pointerdown では音を許さず、指を離した時（touchend・pointerup・click）に許す。両方で試す
for (const type of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(type, (e) => {
  if (ctx && !document.hidden && !audioDucked && !e.repeat && (audioNeedsGesture || ctx.state !== 'running')) initAudio();
}, { capture: true, passive: true });
function audioUnavailable() {
  if (audioWarned || S.volume <= 0) return;
  audioWarned = true; window.dispatchEvent(new Event('音が使えない'));
}
function syncAudioState() {
  if (!ctx || audioPending) return;
  const suspend = audioDucked || document.hidden || audioNeedsGesture;
  if ((suspend && ctx.state === 'suspended') || (!suspend && ctx.state === 'running')) return;
  let failed = false;
  audioPending = Promise.resolve().then(() => suspend ? ctx.suspend() : ctx.resume()).then(() => { if (!suspend && ctx.state !== 'running') { failed = true; audioNeedsGesture = true; audioUnavailable(); } }).catch(() => { failed = true; audioUnavailable(); }).finally(() => {
    audioPending = null;
    if (!failed && suspend !== (audioDucked || document.hidden || audioNeedsGesture)) syncAudioState();
  });
}
export function initAudio() {
  audioNeedsGesture = false;
  if (ctx) { syncAudioState(); return audioPending; }
  if (window.__apx?.noaudio) return;   // 自動計測専用 x_noaudio：音を作らない（落ちの切り分け）
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch (e) { audioUnavailable(); return; }
  master = ctx.createGain();
  master.gain.value = audioDucked ? 0 : 0.7 * S.volume;
  // 590：たくさん重なっても割れないよう、最後に圧縮器を通す
  comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.25;
  master.connect(comp); comp.connect(ctx.destination);
  // 効果音・環境音・楽の音で音量を分ける
  sfxBus = ctx.createGain(); sfxBus.gain.value = S.volSfx * SE();
  // 耳の遠のき：すぐ近くで鉄砲が鳴ると、しばらく戦の音がこもる（deafen）。ふだんは素通し
  muffle = ctx.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = 20000; muffle.Q.value = 0.4;
  sfxDuck = ctx.createGain(); ambDuck = ctx.createGain(); musicDuck = ctx.createGain();
  sfxBus.connect(muffle); muffle.connect(sfxDuck); sfxDuck.connect(master);
  ambBus = ctx.createGain(); ambBus.gain.value = S.volAmb * MIX.environment * SE(); interiorAmbient = ctx.createBiquadFilter(); interiorAmbient.type = 'lowpass'; interiorAmbient.frequency.value = soundInterior ? 950 : 20000;
  ambBus.connect(interiorAmbient); interiorAmbient.connect(ambDuck); ambDuck.connect(master);
  musicBus = ctx.createGain(); musicBus.gain.value = S.volMusic * MIX.music * BGM(); if (KYOKU6) { kyokuSen = ctx.createGain(); musicBus.connect(kyokuSen); kyokuSen.connect(musicDuck); } else musicBus.connect(musicDuck); musicDuck.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // 楽の音：同時に鳴る数を、効果音の見張りにも数えさせる
  music = createMusic(ctx, musicBus, {
    mark: (delay, dur, w) => { const n = ctx.currentTime * 1000 + delay * 1000; mIv.push([n, n + dur * 1000 + 60, w]); live(); },
    pressure: () => { live(); return ends.length * 2; },
  });
  // 大河の曲（K322・kaito 11/15「bgm は大河ドラマみたいなやつに」）。読めない時・曲の無い場面は9月の自作の曲（music_sep.js）が鳴る
  try { if (window.__apx?.nobgm) throw 0; real = createRealBgm(ctx, musicBus, (n, o) => { if (musicWant == null && music) synthMusic(n, o); }); } catch (e) { real = null; }
  try { warEng = createWarMusic(ctx, musicBus, {
    mark: (delay, dur, w) => { const n = ctx.currentTime * 1000 + delay * 1000; mIv.push([n, n + dur * 1000 + 60, w]); live(); },
    pressure: () => { live(); return ends.length * 2; },
  }); } catch (e) { warEng = null; }
  if (tuneWant != null && warEng) warEng.setTune(tuneOf(tuneWant));
  if (tuneWant != null && real) { real.setBattle(bidWant); real.setTune(tuneOf(tuneWant)); }
  if (musicWant) { const [n, o] = musicWant; musicWant = null; playMusic(n, o); }
  // 残響：野の広がり。耳の遠のき（muffle）の前に入れて、こもる時は残響も一緒にこもる
  try {
    irBuf = makeIR();
    const rev = ctx.createConvolver(); rev.buffer = irBuf;
    const rOut = ctx.createGain(); rOut.gain.value = 0.42;
    revIn = ctx.createGain(); revIn.connect(rev); rev.connect(rOut); rOut.connect(muffle);
  } catch (e) { revIn = null; }
  // 本物らしい音の元を、少し後から一つずつ焼く
  if (!window.__apx?.nosfxreal) setTimeout(() => { loadReal().finally(bakeAll); }, 400);   // __apx.nosfxreal・nobgm：確かめ用（録音の効果音と焼き・大河の曲を止めて記憶を比べる）
  syncAudioState();
  return audioPending;
}

// ---------------- 楽の音（曲） ----------------
// playMusic('title') のように呼ぶ。名前：title・town・prebattle・battle・climax・victory・defeat・promote・map
// o：{ season：'春'|'夏'|'秋'|'冬'（town）, then：一度きりの曲のあとに続ける曲, delay：秒, fadeIn, fadeOut }
// 同じ曲をもう一度呼んでも頭からにはならない（季節などの設定だけ変わる）。null で止める
// 12/18 束20（K411・K445 本能寺「何も無いのに太鼓が鳴る」）：出陣の時（main.js startBattle）に鳴らした法螺の二・二秒後の陣太鼓が、
//   前夜の章から静かに始まる戦（quietOpen：battle.js が曲を止める）でも遅れて茶席の始めに鳴っていた。曲を止めた時は、待っている陣太鼓も鳴らさない。?k1218pd=0 で前
const K1218PD = typeof location === 'undefined' || !/[?&]k1218pd=0(&|$)/.test(location.search);
let preDrumGen = 0;
const K1225KJ = !/[?&]k1225kj=0(&|$)/.test(globalThis.location?.search || '');   // ?k1225kj=0 で前（bgm_real.js と同じ旗）
export function playMusic(name, o = {}) {
  if (!WAR_CUE.has(name)) warMusic.hotSum = 0;
  if (name === 'prebattle' || !WAR_CUE.has(name)) warMusic.hotT = 0;   // 乱戦の溜めは戦ごと・静かに戻るたびに空にする（前の戦の溜めで次の戦がすぐ山場になっていた）
  if (name === 'town' && !S.townMusic) name = null;
  if (!music) { musicWant = name ? [name, o] : null; return; }
  if (!name) { if (K1218PD) preDrumGen++; stopMusic(o.fadeOut ?? 2); return; }
  if (kyokuSen) kyokuSen.gain.setTargetAtTime(name === 'battle' || name === 'climax' ? 0.5 : 1, ctx.currentTime, 0.4);
  const warBefore = !!(real && REAL_WAR.has(real.now()));
  if (real && real.play(name, o)) {
    music.stop(0.7);
    if (K1225KJ && warEng) warEng.stop(0.7);   // t1225 kyoku：読めなくて戦の控え（music.js）を鳴らした後に本物の曲へ戻る時、控えが残って重なっていた
    // 戦の三段の切り替え（熱さの見張り）は今の仕組みのまま。鳴らすのは本物の曲だけ
    if (REAL_WAR.has(name)) {
      playWarMusic(name, o); warMusic.real = true;
      // 戦の始まり：法螺貝と太鼓
      if (name === 'prebattle' && !warBefore && S.volMusic > 0) { real.horn(0.75, 0.5); const g = preDrumGen; setTimeout(() => { if (g !== preDrumGen) return; sfx('taiko', 0.9); setTimeout(() => { if (g === preDrumGen) sfx('taiko', 1); }, 1700); }, 2200); }
    } else stopWarMusic(o.fadeOut ?? 1);
    return;
  }
  if (real) real.stop(o.fadeOut ?? 1.5);
  synthMusic(name, o);
}
// 9月の自作の曲で鳴らす（本物の曲が無い場面と、本物の曲を読めなかった時）
function synthMusic(name, o = {}) {
  // 戦も9月の曲で鳴らす（WAR_SCORES の短い節は使わない）
  stopWarMusic(o.fadeOut ?? 1);
  // 稽古場・本陣は9月の曲に無いので、music.js の dojo・honjin で鳴らす（K299）
  if (warEng && (WAR_CUE.has(name) || name === 'dojo' || name === 'honjin')) { music.stop(o.fadeOut ?? 1.5); warEng.play(name, o); }
  else { if (warEng) warEng.stop(o.fadeOut ?? 1.5); music.play(name, o); }
  // 戦の始まる前に陣太鼓（kaito BU）。曲は替えず、上に重ねて一度だけ打つ
  if (name === 'prebattle' && S.volMusic > 0) jinDaiko();
}
// 陣太鼓：ゆっくり三つ、詰めて二つ、締めに三つ打ち。支度の間と開戦で二度鳴らさない（一分に一度まで）
let jinDaikoAt = -1e9;
const JIN_DAIKO = [[0, .8], [1.6, .8], [3.2, .85], [4.4, .75], [5.0, .9], [6.2, .8], [6.55, .85], [6.9, 1]];
function jinDaiko() {
  if (eveHush) return;
  const now = performance.now();
  if (!ctx || now - jinDaikoAt < 60000) return;
  jinDaikoAt = now;
  for (const [t, v] of JIN_DAIKO) drum(v, t + .3, .4);
}
export function stopMusic(fade = 2) { musicWant = null; stopWarMusic(fade); if (real) real.stop(fade); if (music) music.stop(fade); if (warEng) warEng.stop(fade); }
// 楽の音の厚み。戦の節は ambience から静か・寄せ・激しいを選ぶ。
// 戦の曲の段（天王寺の BGM 五段階など）と、戦ごとの曲の形。tuneKey は戦の名
export function setWarStage(n) { if (warEng) warEng.setStage(n); }
// bid：戦の id。その戦だけの節（bgm_real.js の setBattle・K299）を重ねる
// K564 二本目（F44 12/11）：戦を組む前（支度の札の間）に、これからの戦の曲の性格と節を先に決める。戦が組めた後の setWarTune（battle.js）と同じ鍵なら読み直しは起きない
export function preWarTune(id) { if (K564A && id) setWarTune(id, id); }
export function setWarTune(key, bid = key) { warMusic.hotSum = 0; warMusic.hotT = 0; tuneWant = key; bidWant = bid; if (warEng) warEng.setTune(tuneOf(key)); if (real) { real.setBattle(bid); real.setTune(tuneOf(key)); } }
let tuneWant = null;
export function setMusicIntensity(x) { if (music) music.setIntensity(x); if (warEng) warEng.setIntensity(x); }
export function musicNow() { return warMusic.name || (real && real.now()) || (warEng && warEng.now()) || (music ? music.now() : (musicWant ? musicWant[0] : null)); }

// 戦の短い節。太鼓・笛・琵琶を主にし、節の後には長い休みを置く。
// 譜面：[秒、楽器（0＝太鼓・1＝笛・2＝法螺・3＝琵琶）、高さ、長さ、強さ]。
// 10/24 kaito「戦の BGM：控えめな太鼓と笛」：法螺（2）は外し、太鼓の拍を絶やさず笛の短い節を重ねる。
//   始めは静か（prebattle）・乱戦で少し強く（battle → climax）・勝った時は太鼓の締め（victory）。「楽の音」で消せる。
const WAR_SCORES = {
  prebattle: { span: 8, notes: [[0, 0, 68, 0.6, 0.035], [2, 0, 68, 0.5, 0.025], [4, 0, 68, 0.6, 0.035], [4.5, 1, 587.3, 1.4, 0.011], [6, 0, 68, 0.5, 0.025], [6.4, 1, 523.3, 1.2, 0.009]] },
  battle: { span: 6.4, notes: [[0, 0, 76, 0.5, 0.055], [0.8, 0, 76, 0.4, 0.04], [1.6, 0, 76, 0.5, 0.055], [1.9, 0, 76, 0.35, 0.035], [2.4, 1, 587.3, 0.7, 0.015], [3.2, 0, 76, 0.5, 0.055], [3.2, 1, 523.3, 0.5, 0.013], [3.8, 1, 440, 0.9, 0.014], [4, 0, 76, 0.4, 0.04], [4.8, 0, 76, 0.5, 0.055], [5.1, 0, 76, 0.35, 0.035], [5.4, 1, 392, 0.8, 0.012]] },
  climax: { span: 4.8, notes: [[0, 0, 80, 0.45, 0.075], [0.4, 0, 80, 0.35, 0.045], [0.8, 0, 80, 0.45, 0.07], [1, 0, 80, 0.3, 0.045], [1.2, 1, 587.3, 0.5, 0.018], [1.6, 0, 80, 0.45, 0.075], [1.8, 1, 698.5, 0.45, 0.016], [2, 0, 80, 0.35, 0.045], [2.4, 0, 80, 0.45, 0.07], [2.4, 1, 784, 0.7, 0.018], [2.6, 0, 80, 0.3, 0.045], [3.2, 0, 80, 0.45, 0.075], [3.4, 1, 659.3, 0.5, 0.016], [3.6, 0, 80, 0.35, 0.045], [4, 0, 68, 0.6, 0.08], [4, 1, 587.3, 0.7, 0.016]] },
  victory: { span: 4, once: true, notes: [[0, 0, 76, 0.5, 0.07], [0.5, 0, 76, 0.5, 0.07], [1, 0, 76, 0.5, 0.07], [1.35, 0, 76, 0.4, 0.06], [1.6, 0, 76, 0.4, 0.06], [1.8, 0, 76, 0.35, 0.06], [1.95, 0, 76, 0.35, 0.06], [2.1, 0, 76, 0.35, 0.065], [2.4, 0, 60, 1.2, 0.1], [2.4, 1, 587.3, 1.4, 0.016]] },
  // 敵の大将が現れる時：低い太鼓の鼓動と、細く張った笛（稲生の林美作守など）。musicTension で数秒だけ。
  tension: { span: 2.4, notes: [[0, 0, 56, 0.7, 0.085], [0, 1, 293.7, 2.2, 0.011], [0.3, 0, 56, 0.45, 0.05], [1.2, 0, 56, 0.7, 0.085], [1.2, 1, 277.2, 1.1, 0.011], [1.5, 0, 56, 0.45, 0.05], [2, 3, 110, 0.4, 0.03]] },
  defeat: { span: 6, once: true, notes: [[0, 0, 58, 0.8, 0.055], [1, 1, 587.3, 0.8, 0.015], [2, 1, 440, 0.9, 0.014], [3.2, 0, 52, 1, 0.05]] },
};
const warMusic = { name: null, bus: null, timer: null, next: 0, index: 0, change: null, hold: 0, accentUntil: 0 };
let warBiwaWave = null, warFluteWave = null;
function stopWarMusic(fade = 1) {
  if (warMusic.timer !== null) clearInterval(warMusic.timer);
  warMusic.timer = null; warMusic.name = null; warMusic.change = null; warMusic.hold = 0; warMusic.accentUntil = 0;
  if (warMusic.bus) {
    const g = warMusic.bus.gain, now = ctx.currentTime;
    g.cancelScheduledValues(now); g.setValueAtTime(g.value, now);
    g.setTargetAtTime(0, now, Math.max(0.02, fade / 3));
  }
}
function playWarMusic(name, o) {
  if (warMusic.name === name && !o.restart) return;
  const first = !warMusic.name;
  stopWarMusic(o.fadeOut ?? 0.6);
  // 出口は全段で使い回す。曲の音量と、台詞・下知の時の引き下げに従う。
  if (!warMusic.bus) { warMusic.bus = ctx.createGain(); warMusic.bus.gain.value = 0; warMusic.bus.connect(musicBus); }
  const now = ctx.currentTime, delay = o.delay ?? (first && name === 'prebattle' ? 6 : 0.8);
  warMusic.real = false; warMusic.name = name; warMusic.index = 0; warMusic.next = now + Math.max(0.2, delay);
  warMusic.bus.gain.setTargetAtTime(1, warMusic.next, Math.max(0.05, (o.fadeIn ?? 0.8) / 3));
  warMusic.timer = setInterval(warMusicTick, 120);
}
function warMusicTick() {
  if (!warMusic.name || ctx.state !== 'running') return;
  const score = WAR_SCORES[warMusic.name], now = ctx.currentTime;
  // 裏に回っていた間の拍をまとめて鳴らさない。
  if (warMusic.next + score.span < now) { warMusic.next = now + 0.2; warMusic.index = 0; }
  while (warMusic.index < score.notes.length) {
    const note = score.notes[warMusic.index], t = warMusic.next + note[0];
    if (t > now + 0.15) return;
    warMusic.index++;
    if (!warMusic.real && t >= now - 0.12 && S.volume > 0 && S.volMusic > 0) warNote(note, Math.max(now, t));
  }
  if (score.once) { clearInterval(warMusic.timer); warMusic.timer = null; return; }
  warMusic.next += score.span; warMusic.index = 0;
}
function warNote(note, t) {
  const kind = note[1], f = note[2], dur = note[3], vol = note[4];
  const count = kind === 2 ? 1 : 2;
  // 戦の効果音に枠を譲る。音源を作るのは、節の音を鳴らす時だけ。
  if (live() + count > HARD || !room(count, vol) || ends.length > 24) return;
  const src = ctx.createOscillator(), g = ctx.createGain();
  src.type = kind === 2 ? 'triangle' : 'sine';
  // 波の形は一度だけ作る。琵琶は高い倍音と短い撥、笛は柔らかな倍音と息。
  if (kind === 3) {
    warBiwaWave ||= ctx.createPeriodicWave(new Float32Array(9), new Float32Array([0, 1, .48, .3, .22, .14, .1, .06, .04]));
    src.setPeriodicWave(warBiwaWave);
  } else if (kind === 1) {
    warFluteWave ||= ctx.createPeriodicWave(new Float32Array(5), new Float32Array([0, 1, .08, .16, .03]));
    src.setPeriodicWave(warFluteWave);
  }
  src.frequency.setValueAtTime(kind === 0 ? f * 1.6 : f * 0.985, t);
  src.frequency.exponentialRampToValueAtTime(kind === 0 ? f * 0.65 : f, t + (kind === 0 ? dur : 0.12));
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + (kind === 3 ? 0.003 : kind === 0 ? 0.008 : 0.09));
  if (kind === 3) g.gain.exponentialRampToValueAtTime(vol * 0.18, t + Math.min(0.14, dur / 2));
  if (kind === 1) for (let at = 0.16; at < dur; at += 0.04) src.frequency.linearRampToValueAtTime(f * (1 + 0.004 * Math.sin(at * 31)), t + at);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(g); g.connect(warMusic.bus); src.start(t); src.stop(t + dur + 0.03);
  mark(t - ctx.currentTime + dur + 0.03, [src], [g], vol);
  if (kind !== 2) {
    const prev = out; out = warMusic.bus;
    try {
      if (kind === 0) noise(0.08, 'lowpass', 520, 0.5, vol * 0.25, t - ctx.currentTime);
      else if (kind === 3) noise(0.025, 'bandpass', 1800, 1.4, vol * 0.3, t - ctx.currentTime);
      else noise(dur, 'bandpass', f * 2, 1.2, vol * 0.08, t - ctx.currentTime);
    } finally { out = prev; }
  }
}
// 上がる時は二秒、下がる時は七秒待ち、境目で曲を行き来させない。
// 討ち取りの瞬間だけ、許可済みの太鼓を一打重ねる。音源数の上限も既存のまま。
// 敵の大将の登場：sec 秒だけ張り詰めた節にし、その後は戦の熱さに合わせて戻す。
export function musicTension(sec = 10) {
  if (!ctx || !music || quiet || S.volume <= 0 || S.volMusic <= 0) return;
  warMusic.tenseUntil = ctx.currentTime + sec;
  playMusic('tension');
}
// 突撃の下知（11/19 司令塔「突撃の入りを一段」）：本物の曲でも押しを掛ける（前は本物の曲の時に何もせず返っていた）。
//   戦の前の静かな曲なら、待たずに押し合いの曲へ上げる
const CHARGE_CUE = new Set(['sig_kakari', 'sig_kakari_taiko', 'sig_toki', 'tokiOrder']);
export function musicAccent() {
  if (!ctx || !warMusic.name || WAR_SCORES[warMusic.name].once || quiet || S.volume <= 0 || S.volMusic <= 0) return;
  const now = ctx.currentTime;
  if (warMusic.accentUntil - now > 2.5) return;
  warMusic.accentUntil = now + 3;
  if (warMusic.real) { if (real) real.swell(1.45, 3.5, 1.4); if (warMusic.name === 'prebattle') playMusic('battle', { fadeIn: 1 }); return; }
  warMusic.bus.gain.setTargetAtTime(1.7, now, .08);
  warNote(WAR_SCORES.climax.notes[0], now);
}
function warMusicMood(dt, o) {
  const name = warMusic.name;
  if (!name || WAR_SCORES[name].once || quiet || o.aftermath) return;
  if (name === 'tension' && ctx.currentTime < (warMusic.tenseUntil || 0)) return;
  const heat = Math.max(o.heat || 0, crowdLv);
  const rush = Math.max(o.march || 0, scene.approach || 0);
  const accent = ctx.currentTime < warMusic.accentUntil;
  warMusic.bus.gain.setTargetAtTime(accent ? 1.7 : 1 + .45 * Math.max(heat, o.climax ? 1 : 0), ctx.currentTime, accent ? .08 : 1.2);
  let target = name;
  // 山場の曲（K299 11/18）：斬り合いが始まるとすぐ山場に上がり、戦の大半が山場のままだった（測り＝桶狭間 28秒・樫井 25秒から最後まで）。
  // 山場は「名のある武将と向き合う（o.climax）」か「激しい斬り合いが40秒続いた」時だけにして、普段の斬り合いは押し合いの曲（熱さで音量は上がる）で鳴らす
  // 乱戦の溜め：熱い間は貯まり、途切れても半分の速さでしか減らない（11/18 全戦の照らしで、途切れ途切れの乱戦の姉川・長島・三方ヶ原が140秒たっても山場に上がらなかった）
  // 長島（11/18）：15秒の乱戦と35秒の間が繰り返す戦は、減りが半分の速さだと一回ごとに0近くへ戻り、一度も山場に来なかった。減りを四分の一・敷居を30秒に
  warMusic.hotT = Math.max(0, (warMusic.hotT || 0) + (heat > 0.75 ? dt : -dt * 0.25));
  warMusic.hotSum = (warMusic.hotSum || 0) + (heat > 0.75 ? dt : 0);   // 戦の始めからの乱戦の合計（減らない）。合計45秒を越えたら、次の激しい斬り合いで山場へ
  if (o.climax || warMusic.hotT > 30 || warMusic.hotSum > 45 && heat > 0.85) target = 'climax';
  else if (name === 'climax' && heat > 0.6) target = 'climax';
  else if (heat > 0.25 || rush > 0.2) target = 'battle';
  else if (name === 'battle' && (heat > 0.12 || rush > 0.1)) target = 'battle';
  else target = 'prebattle';
  if (target === name) { warMusic.change = null; warMusic.hold = 0; return; }
  if (warMusic.change !== target) { warMusic.change = target; warMusic.hold = 0; if (K564A && target === 'prebattle' && warMusic.real && real) real.preload('prebattle'); }   // K564 二本目：静かに戻る溜めの頭で、手放していた静かな曲を読み直しておく
  warMusic.hold += dt;
  const rising = target === 'climax' || name === 'tension' || (target === 'battle' && name === 'prebattle');
  if (warMusic.hold >= (rising ? 2 : 7)) playMusic(target);
}

export function setVolume(v) {
  if (!master) return;
  if (v > 0) void bakeAll();
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setTargetAtTime(audioDucked ? 0 : 0.7 * Math.max(0, Math.min(1, v)), ctx.currentTime, 0.05);
  sfxBus.gain.cancelScheduledValues(ctx.currentTime);
  ambBus.gain.cancelScheduledValues(ctx.currentTime);
  musicBus.gain.cancelScheduledValues(ctx.currentTime);
  sfxBus.gain.setTargetAtTime(S.volSfx * SE(), ctx.currentTime, 0.05);
  ambBus.gain.setTargetAtTime(S.volAmb * MIX.environment * SE(), ctx.currentTime, 0.05);
  musicBus.gain.setTargetAtTime(S.volMusic * MIX.music * BGM(), ctx.currentTime, 0.05);
}
// ウィンドウが裏に回ったら音を落とす
export function duck(on) { audioDucked = !!on; if (on) audioNeedsGesture = true; if (master) { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setValueAtTime(on ? 0 : 0.7 * S.volume, ctx.currentTime); if (!on && S.volume > 0) void bakeAll(); } syncAudioState(); }
// 混ぜの一時の引き下げ：[[node, 下げた倍率], …] を sec 秒。重なった時は深い方・長い方を守る
function pump(sets, sec) {
  if (!ctx) return;
  const now = ctx.currentTime;
  for (const [n, k0] of sets) {
    if (!n || k0 >= 1) continue;
    const st = n._d || (n._d = { u: 0, k: 1 });
    const k = now < st.u ? Math.min(k0, st.k) : k0;
    st.k = k; st.u = Math.max(st.u, now + sec);
    n.gain.cancelScheduledValues(now); n.gain.setValueAtTime(n.gain.value, now);
    n.gain.setTargetAtTime(k, now, 0.05); n.gain.setTargetAtTime(1, st.u, 0.45);
  }
}
// 主の台詞：言っている間、戦のざわめき・曲・効果音を少し下げて、声を前に出す
export function speaking(sec = 2.5) { focusMix('speech', Math.max(0.5, Math.min(30, sec))); }

// 下知が替わる戦で使う。古い合図の予約打ちと残響の入口だけを静める。
// 音源が終わるまでは出口を再利用せず、後の太鼓が新しい下知へ漏れるのを防ぐ。
export function replaceBattleSignal() {
  // 新しい下知は、直前の城方の合図と同じ音でも必ず入口を通す。
  // 出口だけ静めると、退き太鼓の直後の味方の退却まで間引かれて無音になる。
  for (const name in requestTimes) if (name.startsWith('sig_')) delete requestTimes[name];
  for (const name in soundRuns) if (name.startsWith('sig_')) {
    const run = soundRuns[name]; run.count = 0; run.last = -Infinity; run.rest = 0;
  }
  for (const name in soundTimes) if (name.startsWith('sig_')) delete soundTimes[name];
  if (!ctx) return;
  const now = ctx.currentTime;
  for (const slot of mixSlots) {
    if (!slot.node || slot.until <= now || slot.muted || !slot.name.startsWith('sig_')) continue;
    slot.muted = true;
    for (let i = 0; i < 2; i++) {
      const g = (i ? slot.wet : slot.node).gain;
      g.cancelScheduledValues(now); g.setValueAtTime(g.value, now);
      g.setTargetAtTime(0, now, 0.015);
    }
  }
}

// ---------------- 590：同時に鳴る音の数の見張り ----------------
// 鳴り終わる時刻を覚えておき、上限を超えそうなら弱い音から鳴らさない
const CAP = MIX.sources;      // 新しい効果音を鳴らし始めてよい数
const HARD = MIX.hard;     // 曲と環境の輪に残した枠も含めた上限
let ends = [];
let mIv = []; // 楽の音の予約：[始まり, 終わり, 重さ]（performance.now の時刻）
let peak = 0, sourcePeak = 0, dropped = 0;
// 環境の短い音は予約も含め16音まで。使い回す風・川などの輪は種類ごとに一つ。
const AMB_CAP = MIX.ambient;
function ambLive() {
  let n = 0;
  for (const v of ends) if (v.sound.ambient) n++;
  return n;
}
function live() {
  cleanSpatial();
  const n = ctx ? ctx.currentTime * 1000 : 0;
  for (let i = ends.length - 1; i >= 0; i--) if (ends[i] && ends[i].end <= n) releaseSound(ends[i].sound, true);
  let m = 0;
  if (mIv.length) { for (let i = mIv.length - 1; i >= 0; i--) if (mIv[i][1] <= n) mIv.splice(i, 1); for (const v of mIv) if (v[0] <= n) m += v[2]; }
  const k = ends.length + m; if (k > peak) peak = k;
  return k;
}
// 距離と入口の音量で比べる。近くの普通の音は、枠を譲る候補にしない。
function soundStrength(vol) {
  return Math.max(0, vol) / (1 + curD * 0.08);
}
function weakestSound(strength) {
  let weak = null;
  // K749 31章：鳴らそうとする音より順位の低い音から先に止める
  const rank = K749 ? (mixCurrent ? mixCurrent.kind.rank : busOverride === ambBus && ambBus ? 2 : 7) : 0;
  if (K749) for (const v of ends) { const sound = v.sound; if (sound.rank < rank && (!weak || sound.rank < weak.rank || sound.rank === weak.rank && sound.strength < weak.strength)) weak = sound; }
  if (weak) return weak;
  for (const v of ends) {
    const sound = v.sound;
    if (!sound.yieldable || sound.strength >= strength) continue;
    if (!weak || sound.strength < weak.strength) weak = sound;
  }
  return weak;
}
function releaseSound(sound, stop = false) {
  if (sound.done) return;
  sound.done = true;
  for (const src of sound.sources) {
    src.onended = null;
    if (stop) { try { src.stop(); } catch (e) { /* 既に終了 */ } }
    src.disconnect();
  }
  for (const node of sound.nodes) { node.disconnect(); poolBack(node); }
  for (let i = ends.length - 1; i >= 0; i--) if (ends[i].sound === sound) ends.splice(i, 1);
  const slot = sound.slot;
  if (slot && slot !== mixCurrent && !ends.some(v => v.sound.slot === slot)) {
    slot.until = 0; slot.node.disconnect(); slot.wet.disconnect();
  }
  cleanSpatial();
}
// 音源と、その音だけが使う節点を組で持つ。変調用の音源も上限に数える。
function mark(dur, sources, nodes, vol = 1) {
  const now = ctx.currentTime * 1000, end = now + dur * 1000 + 60;
  const strength = mixCurrent ? mixCurrent.strength : soundStrength(vol);
  const sound = { sources, nodes, slot: mixCurrent, position: currentPosition, strength, rank: mixCurrent ? mixCurrent.kind.rank : busOverride === ambBus && ambBus ? 2 : 7,
    ambient: busOverride === ambBus && !!ambBus,
    yieldable: curD > 18 || strength < 0.15 || busOverride === ambBus, done: false, remaining: sources.length };
  for (const src of sources) {
    ends.push({ end, sound });
    src.onended = () => { if (--sound.remaining === 0) releaseSound(sound); };
  }
  if (mixCurrent) mixCurrent.until = Math.max(mixCurrent.until, ctx.currentTime + dur + curLag + 0.1);
  spatialUntil = Math.max(spatialUntil, ctx.currentTime + dur);
  sourcePeak = Math.max(sourcePeak, ends.length);
  if (ends.length > peak) peak = ends.length;
}
function room(k = 1, vol = 1) {
  live();
  const ambient = busOverride === ambBus && ambBus;
  const cap = Math.min(MIX.sources, ambient ? AMB_CAP : mixCurrent ? mixCurrent.kind.cap : CAP);
  const strength = mixCurrent ? mixCurrent.strength : soundStrength(vol);
  while (ends.length + k > cap) {
    const weak = weakestSound(strength);
    if (!weak) { dropped++; return false; }
    releaseSound(weak, true);
  }
  if (ambient && ambLive() + k > AMB_CAP) { dropped++; return false; }
  return true;
}
// 音の大きさの釣り合いの確かめ（描かず）：効果音・環境音・曲・全体の出口に聞き耳を一度だけ挿し、今の大きさ（dBFS の RMS と峰）を返す。
// 呼ぶまでは何も作らない（遊びの重さは変わらない）。
let meters = null;
function meterOf(node) { const a = ctx.createAnalyser(); a.fftSize = 2048; node.connect(a); return { a, buf: new Float32Array(2048) }; }
function meterRead(m) { m.a.getFloatTimeDomainData(m.buf); let s = 0, pk = 0; for (const v of m.buf) { s += v * v; const x = Math.abs(v); if (x > pk) pk = x; } const db = (x) => x > 1e-6 ? Math.round(20 * Math.log10(x) * 10) / 10 : -120; return { rms: db(Math.sqrt(s / m.buf.length)), peak: db(pk) }; }
export function mixMeter() {
  if (!ctx || !sfxDuck) return null;
  meters ||= { sfx: meterOf(sfxDuck), amb: meterOf(ambDuck), music: meterOf(musicDuck), out: meterOf(comp) };
  const o = {}; for (const k in meters) o[k] = meterRead(meters[k]);
  const now = ctx.currentTime;   // 描かずの確かめ用：今の下げ（曲の出口の倍率）と、何で下げているか
  o.duck = { music: +musicDuck.gain.value.toFixed(2), speech: speechUntil > now, command: commandUntil > now, danger: dangerUntil > now, master: master ? +master.gain.value.toFixed(2) : 1 };
  return o;
}
// K564 確かめ用：音の記憶（WebAudio の音の束は JS の山の外。iPhone では頁の記憶に数わる）。バイト
export function audioMemStats() {
  const sz = (b) => b ? b.length * b.numberOfChannels * 4 : 0;
  let bank = 0, bankN = 0, realB = 0, realN = 0, b64 = 0;
  for (const k in BANK) for (const b of BANK[k] || []) { bank += sz(b); bankN++; }
  for (const k in REAL) for (const b of REAL[k] || []) { realB += sz(b); realN++; }
  for (const k in REAL_B64) for (const s of REAL_B64[k] || []) b64 += (s.length || 0) * 2;
  const top = []; for (const k in BANK) { let n = 0; for (const b of BANK[k] || []) n += sz(b); top.push(['bank:' + k, n]); } for (const k in REAL) { let n = 0; for (const b of REAL[k] || []) n += sz(b); top.push(['real:' + k, n]); }
  top.sort((a, b) => b[1] - a[1]);
  return { bank, bankN, real: realB, realN, b64, bgm: real?.memBytes?.() || null, noise: sz(noiseBuf), ir: sz(irBuf), sr: ctx ? ctx.sampleRate : 0, top: top.slice(0, 12), all: top.map(([k, n]) => k + ' ' + Math.round(n / 1024)) };
}
export function audioStats() { return { live: ctx ? live() : 0, peak, sourceLive: ends.length, sourcePeak, dropped, cap: CAP, hard: HARD, sourceCap: MIX.sources, eventCap: MIX.events, ambient: ambLive(), ambientCap: AMB_CAP, positions: positionStats(), baked: Object.keys(BANK).length + '/' + RECIPES.length, music: music ? music.stats() : null, real: real ? real.stats() : null, pool: { ...poolStat }, k749: { toki: { ...k749Stat.toki }, far: { ...k749Stat.far }, rankDrop: k749Stat.rankDrop } }; }
// 鳴らさなかった時に返す空の入れ物（呼んだ側が周波数を動かしても困らないように）
const NOP = { setTargetAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, setValueAtTime() {} };
const STUB = { frequency: NOP, gain: NOP };
function full(vol = 1) { return !room(1, vol); }
// 間隔は秒、同時数は音源の数ではなく一回分の音の組。静かな戦→激しい戦の順。
// 名前のない音にも種別の決まりを当てる。予約中の尾音も同時数に含める。
const SOUND_RULES = {
  battle: { gap: 0.16, hotGap: 0.09, cap: 3 },
  soldier: { gap: 7, hotGap: 4, cap: 1, group: 'voices' },
  background: { gap: 2, hotGap: 1.2, cap: 2 },
  horse: { gap: 0.35, hotGap: 0.2, cap: 2 },
  // 蹄の長い音を続けて重ねず、乾いた足音と水音の間にも休みを入れる。
  hooves: { gap: 3.6, hotGap: 3.2, cap: 1, group: 'hoofSteps' },
  hoovesWet: { gap: 3.6, hotGap: 3.2, cap: 1, group: 'hoofSteps' },
  hoovesWalkWet: { gap: 3.6, hotGap: 3.2, cap: 1, group: 'hoofSteps' },
  hoovesWade: { gap: 3.6, hotGap: 3.2, cap: 1, group: 'hoofSteps' },
  hoovesWadeQuick: { gap: 3.6, hotGap: 3.2, cap: 1, group: 'hoofSteps' },
  gallop: { gap: 4.5, hotGap: 4, cap: 1, group: 'hoofSteps' },
  gallopWet: { gap: 4.5, hotGap: 4, cap: 1, group: 'hoofSteps' },
  hoofWalk: { gap: 0.5, hotGap: 0.5, cap: 6 }, hoofTrot: { gap: 0.2, hotGap: 0.2, cap: 6 }, hoofCanter: { gap: 0.25, hotGap: 0.25, cap: 6 }, hoofGallop: { gap: 0.2, hotGap: 0.2, cap: 6 },
  tack: { gap: 0.3, hotGap: 0.3, cap: 3 },
  gun: { gap: 0.12, hotGap: 0.06, cap: 3 },
  playerGun: { gap: 0.1, hotGap: 0.1, cap: 2 },
  // 雑賀は実際の一挺ずつ。同時に撃った筒も三発までは通す。
  // 三回後の休止と同時三音の上限で抑え、大斉射の音源は足さない。
  saika_gun: { gap: 0, hotGap: 0, cap: 3 },
  // 川岸で拾った足踏みと込め矢の動作。入口でも同じ間隔を使う。
  saika_wade: { gap: .55, hotGap: .55, cap: 1 },
  // 背後の実際に歩く兵。本人の足音と入口を分け、乾いた岸と泥でも一音ずつ。
  saika_rear_step: { gap: .55, hotGap: .55, cap: 1, group: 'saikaRearStep' },
  saika_rear_wet: { gap: .55, hotGap: .55, cap: 1, group: 'saikaRearStep' },
  saika_gun_ram: { gap: .8, hotGap: .8, cap: 1 },
  gunRam: { gap: .8, hotGap: .8, cap: 1 },
  command: { gap: 8, hotGap: 6, cap: 1 },
  // 雑賀の退きも段が替わる下知。東岸へ引いた直後の後陣への下知を落とさない。
  // 鳴っている法螺と太鼓は一組までとし、前の合図の最中には重ねない。
  sig_saika_nobiki: { gap: 2, hotGap: 2, cap: 1 },
  // 雑賀の停止は段が替わる下知。六秒の竹束確認後にも、二つ打ちを省かない。
  sig_saika_tomare: { gap: 2, hotGap: 2, cap: 1 },
  // 法螺・鉦の後の復唱を、直前の敵襲の声で落とさない。復唱どうしは重ねない。
  saika_advance: { gap: 2, hotGap: 2, cap: 1, group: 'saikaRelay' },
  saika_retreat: { gap: 2, hotGap: 2, cap: 1, group: 'saikaRelay' },
  saika_stop: { gap: 2, hotGap: 2, cap: 1, group: 'saikaRelay' },
  // 渡河の鬨も下知の取り次ぎ。直前の悲鳴・射撃の掛け声で一度きりの声を消さない。
  saika_toki: { gap: 2, hotGap: 2, cap: 1, group: 'saikaRelay' },
  // 見つけた敵の一度きりの声を、普段の悲鳴や掛け声の間隔で落とさない。
  // 味方の下知とは枠を分け、川上・川下の知らせどうしは八秒あける。
  saika_enemy_toki: { gap: 8, hotGap: 8, cap: 1, group: 'saikaEnemy' },
  saika_enemy_call: { gap: 8, hotGap: 8, cap: 1, group: 'saikaEnemy' },
  // 構えの短い一声。敵襲の鬨や普段の兵の声とは別に、一度だけ通す。
  saika_gun_ready: { gap: 14, hotGap: 14, cap: 1, group: 'saikaGunOrder' },
  // 下知に結び付いた両軍の鬨。普段の掛け声と席を分け、味方の返しは五秒、敵の寄せは八秒休む。
  tokiOrder: { gap: 5, hotGap: 5, cap: 1 },
  eshoutOrder: { gap: 8, hotGap: 8, cap: 1 },
  // 組頭の退けは普段の掛け声・うめきと席を分ける。音源は既存の一人声を使う。
  retreatOrder: { gap: 30, hotGap: 30, cap: 1 },
  notice: { gap: 0.12, hotGap: 0.12, cap: 2 },
  danger: { gap: 0.14, hotGap: 0.1, cap: 2 },
  feedback: { gap: 0.12, hotGap: 0.12, cap: 2 },
  gateMallet: { gap: 0.55, hotGap: 0.55, cap: 2 },
  heart: { gap: 0.8, hotGap: 0.8, cap: 1 },
  woundPulse: { gap: 2.8, hotGap: 2.8, cap: 1 },
  shaftContact: { gap: 2.4, hotGap: 1.5, cap: 1 },
  kozane: { gap: 1.8, hotGap: 1.2, cap: 1, gain: 0.6, group: 'armor' },
  armorRustle: { gap: 3.5, hotGap: 2, cap: 1, gain: 0.3, group: 'armor' },
  farClash: { gap: 6, hotGap: 3, cap: 1, minHeat: 0.3, gain: 0.5 },
  kin: { gap: 0.4, hotGap: 0.22, cap: 2 },
  clash: { gap: 0.45, hotGap: 0.25, cap: 2 },
  nearClash: { gap: 0.35, hotGap: 0.2, cap: 2 },
  bodyFall: { gap: 0.55, hotGap: 0.3, cap: 2 },
  bodyLand: { gap: 0.55, hotGap: 0.3, cap: 2 },
  stepScrape: { gap: 0.5, hotGap: 0.5, cap: 1 },
  stepWoodScrape: { gap: 0.5, hotGap: 0.5, cap: 1 },
  stepWaterScrape: { gap: 0.5, hotGap: 0.5, cap: 1 },
  // 土への接地と同じ時計を使い、岸際で音の組数を増やさない。
  bodyWater: { gap: 0.55, hotGap: 0.3, cap: 2, group: 'bodyLand' },
  taiko: { gap: 8, hotGap: 6, cap: 1 },
  horagai: { gap: 14, hotGap: 10, cap: 1 },
  farDrum: { gap: 18, hotGap: 12, cap: 1, minHeat: 0.15, group: 'farSignals' },
  farHorn: { gap: 24, hotGap: 18, cap: 1, minHeat: 0.15, group: 'farSignals' },
  far: { gap: 14, hotGap: 9, cap: 1, group: 'voices' },
  siegeDistant: { gap: 16, hotGap: 10, cap: 1, group: 'voices' },
};
// 出来事は一組ずつ。声を連打せず、既存の効果音の上限にも従う。
Object.assign(SOUND_RULES, {
  gateBreak: { gap: 8, hotGap: 8, cap: 1 },
  gateCollapse: { gap: 8, hotGap: 8, cap: 1 },
  gateBreakWood: { gap: 8, hotGap: 8, cap: 1 },
  unitBreak: { gap: 10, hotGap: 8, cap: 1, group: 'voices' },
  commanderKilled: { gap: 8, hotGap: 8, cap: 1 },
  reinforcement: { gap: 12, hotGap: 10, cap: 1 },
  fireSpread: { gap: 6, hotGap: 4, cap: 1 },
  houseCollapse: { gap: 4, hotGap: 4, cap: 1 },
  // K635③：兵の傷の息（声でなく息だけ）は一つずつ、槍衾の柄の音は一隊ずつ
  hurtGasp: { gap: 0.9, hotGap: 0.6, cap: 1, group: 'hurt' },
  yariBrace: { gap: 3, hotGap: 2, cap: 1 },
  // K621 P1①②
  arrowGround: { gap: 0.5, hotGap: 0.4, cap: 2 },
  teateNuno: { gap: 2, hotGap: 2, cap: 1 },
  teateMizu: { gap: 2, hotGap: 2, cap: 1 },
  // K782 受入6（?try=1）：突いた槍を抜く音。本人の突きが入った時だけ
  yariPull: { gap: 0.5, hotGap: 0.5, cap: 1 },
});
const soundTimes = Object.create(null);
for (const name of Object.keys(MIX_KIND)) MIX_KIND[name].rule = SOUND_RULES[name];
function limitedSound(name, fn, vol = 1) {
  const kind = soundKind(name), background = kind === MIX_KIND.background;
  const policy = SOUND_RULES[name] || (name.startsWith('soldier_') || SOLDIER_SOUNDS.has(name) ? SOUND_RULES.soldier : kind.rule) || SOUND_RULES.danger;
  const heat = quiet ? 0 : Math.max(0, Math.min(1, heatLv));
  if (background && (quiet || heat < (policy.minHeat || 0)) && policy.minHeat) return;
  const key = (background ? 'amb:' : '') + name, group = policy.group ? (background ? 'amb:' : '') + policy.group : '';
  const now = ctx.currentTime, gap = policy.gap + (policy.hotGap - policy.gap) * heat;
  const last = soundTimes[key] ?? -Infinity, lastGroup = group ? soundTimes[group] ?? -Infinity : -Infinity;
  if (now - last < gap || group && now - lastGroup < (policy.group === 'voices' ? 4 - heat * 2 : gap)) { dropped++; return; }
  mixed(kind, () => {
    soundTimes[key] = now;
    if (group) soundTimes[group] = now;
    fn(policy.gain ?? 1, kind);
  }, key, policy, group, vol);
}

// 効果音の出口（左右の定位を付けられる）
let out = null;
let busOverride = null;
function dest() { return out || busOverride || sfxBus || master; }
function onBus(bus, fn) { busOverride = bus; try { fn(); } finally { busOverride = null; } }
// 耳の遠のき（k は 0〜1）：すぐ近くの一斉射撃・自分の鉄砲で、戦の音が一瞬こもり、細い耳鳴りが残って、二、三秒で戻る
// 楽の音と環境音はそのまま（効果音だけ）。続けて鳴っても重ねすぎない
export function deafen(k = 0.5) {
  if (!ctx || !muffle || S.volume <= 0 || S.volSfx <= 0 || audioDucked || document.hidden || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  if (!room() || now < deafUntil - 1.2) return;
  k = Math.max(0.1, Math.min(1, k));
  const f = muffle.frequency;
  f.cancelScheduledValues(now);
  f.setValueAtTime(Math.max(f.value, 300), now);
  f.exponentialRampToValueAtTime(Math.max(350, 2400 * (1 - k) + 350), now + 0.03);
  f.setTargetAtTime(20000, now + 0.25 + k * 0.6, 0.55 + k * 0.5);
  deafUntil = now + 1.5 + k * 1.5;
  // 耳鳴り（高く細い音が、ゆっくり消える）
  const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 3600 + Math.random() * 700;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.012 * k, now + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, now + 1.6 + k * 1.6);
  o.connect(g); g.connect(sfxDuck); o.start(now); o.stop(now + 3.4); mark(3.4, [o], [g], k);
}

// 倒れた時：戦場の音がゆっくり遠のく（高い音から消えていく）。次の戦の始め（silence）で元に戻す
export function fadeAway(sec = 3) {
  if (!ctx || !muffle) return;
  const now = ctx.currentTime;
  muffle.frequency.cancelScheduledValues(now);
  muffle.frequency.setValueAtTime(Math.max(muffle.frequency.value, 400), now);
  muffle.frequency.exponentialRampToValueAtTime(380, now + sec);
  deafUntil = now + 99;
}

// 映画の「無音の間」：大事な瞬間（名乗り・大将の討死）の間だけ、曲を遠くに沈め、戦場の音だけにする
export function hush(sec = 2.5) {
  if (!ctx || !musicBus) return;
  const now = ctx.currentTime;
  musicBus.gain.cancelScheduledValues(now);
  musicBus.gain.setTargetAtTime(S.volMusic * 0.12 * BGM(), now, 0.25);
  musicBus.gain.setTargetAtTime(S.volMusic * MIX.music * BGM(), now + sec, 1.2);
}

// 静まりの間（docs/direction/inou.md 8章「大音声の一瞬：音を一度止めて、信長の声だけ」）：曲・環境の音・戦の効果音を sec 秒だけ深く沈める。
// 人の声（war_voice.js）は別の出口なので残り、その一声だけが聞こえる。sec が過ぎれば元へ戻る
export function stillMoment(sec = 2.5, k = 0.06) {
  if (!ctx) return;
  pump([[sfxDuck, k], [ambDuck, k], [musicDuck, k]], Math.max(0.5, Math.min(8, sec)));
}

// 次の withPan の音の出どころまでの遠さ（m）。遠い音は、音の速さ（毎秒 343m）の分だけ遅れて届き、高い音が削れてこもる
// （鉄砲の煙が見えてから「どん」が来る。battle.js の panAt が army.play の音ごとに決める）
let farD = 0, farBack = 0, farPriority = 1, currentPosition = null;
const farPath = createSoundPath();
const spatialGroups = [];
function cleanSpatial(all = false) {
  if (!ctx) return;
  for (const slot of spatialGroups) if (!slot.busy && slot.connected && (all || slot.until <= ctx.currentTime)) {
    for (const n of slot.nodes) n.disconnect();
    clearTimeout(slot.timer); slot.timer = null;
    slot.connected = false; slot.until = 0;
    releasePosition(slot);
  }
}
function spatialCleanupLater(slot) {
  clearTimeout(slot.timer);
  slot.timer = setTimeout(() => {
    cleanSpatial();
    if (slot.connected) spatialCleanupLater(slot);
  }, Math.max(50, (slot.until - ctx.currentTime) * 1000 + 20));
}
let hrtfN = 0;
const HRTF_MAX = 3;
function spatialSlot(kind) {
  cleanSpatial();
  let count = 0;
  for (const slot of spatialGroups) if (slot.kind === kind) { count++; if (!slot.connected && !slot.busy) { slot.busy = true; slot.nodes.length = 0; return slot; } }
  if (count >= 24) { dropped++; return null; }
  const slot = { kind, nodes: [], busy: true, connected: false, until: 0 };
  slot.stopPosition = () => {
    for (let i = ends.length - 1; i >= 0; i--) if (ends[i]?.sound.position === slot) releaseSound(ends[i].sound, true);
    for (const node of slot.nodes) node.disconnect();
    clearTimeout(slot.timer); slot.timer = null; slot.until = 0; slot.connected = false;
  };
  spatialGroups.push(slot); return slot;
}
// back：その音が後ろ（0 前〜1 真後ろ）。後ろの音は耳の形で高い音が少しこもる（背後の危なさが耳で分かる）
let soundInterior = null;
// 戸口を跨いだ音だけ壁越しにこもる。部屋の中の足音や打ち合いは明瞭。
export function setInteriorSound(building) {
  if (building === soundInterior) return;
  soundInterior = building;
  if (ctx && interiorAmbient) interiorAmbient.frequency.setTargetAtTime(building ? 950 : 20000, ctx.currentTime, .15);
}
function soundInside(p, I) {
  if (!p || !I) return false;
  const dx = p.x - I.x, dz = p.z - I.z, x = dx * I.c - dz * I.s, z = dx * I.s + dz * I.c;
  for (const lv of I.levels) if (Math.abs(x) < lv.w / 2 && Math.abs(z) < lv.d / 2 && (p.y == null || (p.y >= lv.y - .6 && p.y <= lv.y + lv.h))) return true;
  return false;
}
// 合図の札も、実際の再生と同じ軽量化・尾根・風・館の壁で聞き取りを判定する。
export function sampleBattleSoundPath(world, source, listener, wind, path, distance = 0) {
  // 軽い遠音も札と同じ距離帯で判定し、音だけ先に届く食い違いを防ぐ。
  if (S.lightSpatialAudio) sampleSoundPath(null, null, null, null, path, distance > 40 ? 70 : distance);
  else sampleSoundPath(world, source, listener, wind, path, distance);
  if (soundInterior && source && !soundInside(source, soundInterior)) {
    path.gain *= .38; path.cutoff = Math.min(950, path.cutoff);
    path.echoGain = 0;
  }
  return path;
}
// 人の声の音か（声には山のこだまを付けず、残響もごく少し。10/27 tarapon「エコーが効きすぎ」）
let farVoice = false;
export function farNext(d, back = 0, source = null, listener = null, world = null, wind = null, name = '') {
  farD = Math.max(0, d || 0); farBack = back;
  farVoice = SOLDIER_SOUNDS.has(name) || JA_CROWD.has(name) || VOICE_ORDERS.has(name) || name.startsWith('okCall_') || name.startsWith('soldier_') || name.startsWith('sig_');
  farPriority = DANGER_SOUNDS.has(name) ? 4 : COMMAND_SOUNDS.has(name) || name === 'playerCut' || name === 'playerArmor' || farD < 8 && (name === 'hit' || name === 'thunk' || name === 'yoroi') ? 3 : HORSE_SOUNDS.has(name) ? 2 : 1;
  sampleBattleSoundPath(world, source, listener, wind, farPath, farD);
  return farPath.delay;
}
const farSoundTimes = new Float64Array(3);
export function withPan(pan, fn) {
  const priority = farPriority; farPriority = 1;
  if (S.lightSpatialAudio && farD > 40) pan = 0;
  const d = farD, bk = farBack, delay = farPath.delay, gain = farPath.gain;
  const cutoff = farPath.cutoff, echoDelay = farVoice ? 0 : farPath.echoDelay, echoGain = farVoice ? 0 : farPath.echoGain;
  const voiceFar = farVoice;
  farD = 0; farBack = 0; farVoice = false; sampleSoundPath(null, null, null, null, farPath);
  if (S.lightSpatialAudio && d > 40 && priority < 3) {
    const band = d > 160 ? 2 : d > 80 ? 1 : 0, now = performance.now();
    if (now - farSoundTimes[band] < 120) return;
    farSoundTimes[band] = now;
  }
  const far = ctx && (d > 0 || bk > 0.3 || cutoff < 2000);
  const pd = curD, pf = inFar, pl = curLag, prev = out, end = spatialUntil; curD = d; curLag = 0;
  if (!ctx || (((!ctx.createStereoPanner && !ctx.createPanner) || !pan) && !far)) { try { fn(); } finally { curD = pd; curLag = pl; } return; }
  const slot = spatialSlot('direction');
  if (!slot) { curD = pd; curLag = pl; return; }
  if (!takePosition(slot, priority, d, 4 + delay + echoDelay, slot.stopPosition)) {
    slot.busy = false; curD = pd; curLag = pl; return;
  }
  const nodes = slot.nodes;
  let last = sfxBus || master;
  // 11/13 kaito「立体音響をやってみて」：左右だけの StereoPanner を、頭の形で前後左右が聞き分けられる HRTF の PannerNode へ（AirPods で後ろの蹄・横の銃声が分かる）。
  //   距離の小ささは上の gain が付けているので、Panner は向きだけ（rolloff 0）。位置のある音は六席までなので、軽い作りの設定（既定）でも HRTF にする。
  // 11/23 K643（kaito「完璧な落ちない物を出して」・iPhone の桶狭間の落ち）：HRTF は一つ約7MB の下ごしらえを持ち、音の通り道（最大24）ごとに作って残していた。
  //   携帯（MEM_TIGHT）は HRTF を三つまでにし、四つ目からの通り道は左右の振り分け（StereoPanner）で鳴らす（近い・大事な音から先に席を取る）
  if (pan && ctx.createPanner && (slot.hrtf || !MEM_TIGHT || hrtfN < HRTF_MAX)) {
    if (!slot.hrtf) hrtfN++;
    const p = slot.hrtf || (slot.hrtf = Object.assign(ctx.createPanner(), { panningModel: 'HRTF', distanceModel: 'inverse', refDistance: 1, rolloffFactor: 0 }));
    const x = Math.max(-1, Math.min(1, pan)), z = bk > 0.3 ? Math.sqrt(Math.max(0, 1 - x * x)) : -Math.sqrt(Math.max(0, 1 - x * x));   // 聞き手は原点で -z を向く。後ろ（bk）は +z
    if (p.positionX) { p.positionX.value = x; p.positionY.value = 0; p.positionZ.value = z; } else p.setPosition(x, 0, z);
    p.connect(last); last = p; nodes.push(p);
  } else if (pan && ctx.createStereoPanner) {
    const p = slot.pan || (slot.pan = ctx.createStereoPanner());
    p.pan.value = Math.max(-1, Math.min(1, pan));
    p.connect(last); last = p; nodes.push(p);
  }
  let lag = 0;
  if (far) {
    const lp = slot.lp || (slot.lp = ctx.createBiquadFilter()); lp.type = 'lowpass'; lp.Q.value = 0.5;
    lp.frequency.value = Math.max(220, Math.min(cutoff, bk > 0.3 ? 9000 - bk * 5500 : 20000));
    lp.connect(last); last = lp; nodes.push(lp);
    lag = delay;
    // 山の斜面がある時だけ低い返りを足す。左右は直の音とそろえる。
    if (echoGain > 0) {
      if (!slot.ed || slot.echoCap < echoDelay + 0.1) { slot.echoCap = Math.max(1, echoDelay + 0.1); slot.ed = ctx.createDelay(slot.echoCap); }
      const ed = slot.ed; ed.delayTime.value = echoDelay;
      const eg = slot.eg || (slot.eg = ctx.createGain()); eg.gain.value = echoGain;
      const ef = slot.ef || (slot.ef = ctx.createBiquadFilter()); ef.type = 'lowpass'; ef.frequency.value = Math.min(900, cutoff);
      lp.connect(ed); ed.connect(ef); ef.connect(eg); eg.connect(nodes[0] && (nodes[0].pan || nodes[0].panningModel) ? nodes[0] : sfxBus || master);
      nodes.push(ed, eg, ef);
    }
    if (revIn && d > (voiceFar ? 40 : 18)) {
      const wg = slot.wg || (slot.wg = ctx.createGain()); wg.gain.value = voiceFar ? 0.012 : 0.025 + echoGain * 0.7;
      lp.connect(wg); wg.connect(revIn); nodes.push(wg);
    }
    const attenuation = slot.attenuation || (slot.attenuation = ctx.createGain()); attenuation.gain.value = gain;
    attenuation.connect(last); last = attenuation; nodes.push(attenuation);
    if (delay > 0) {
      if (!slot.dl || slot.delayCap < delay + 0.1) { slot.delayCap = Math.max(1, delay + 0.1); slot.dl = ctx.createDelay(slot.delayCap); }
      const dl = slot.dl; dl.delayTime.value = delay;
      dl.connect(last); last = dl; nodes.push(dl);
    }
    lag += echoDelay;

  }
  slot.connected = true;
  out = last; inFar = far; curLag = lag; spatialUntil = ctx.currentTime;
  let keep = 3.2;
  const previousPosition = currentPosition; currentPosition = slot;
  try { fn(); } finally {
    currentPosition = previousPosition;
    keep = Math.max(keep, spatialUntil - ctx.currentTime + 0.15);
    out = prev; curD = pd; inFar = pf; curLag = pl; spatialUntil = Math.max(end, spatialUntil);
    slot.until = ctx.currentTime + keep + lag; slot.busy = false;
    if (ends.some(v => v.sound.position === slot)) {
      spatialCleanupLater(slot);
      takePosition(slot, priority, d, keep + lag, slot.stopPosition);
    } else { slot.stopPosition(); releasePosition(slot); }
  }
}
// 遠くの音：高い音を削ってこもらせる（withPan の内でも使える）
function through(freq, fn, keep = 4) {
  const slot = spatialSlot('muffle'); if (!slot) return;
  const lp = slot.lp || (slot.lp = ctx.createBiquadFilter()); lp.type = 'lowpass'; lp.frequency.value = freq; lp.Q.value = 0.5;
  slot.nodes.push(lp); slot.connected = true;
  const prev = out, end = spatialUntil; spatialUntil = ctx.currentTime;
  lp.connect(prev || busOverride || sfxBus || master);
  out = lp;
  try { fn(); } finally {
    out = prev; slot.until = Math.max(ctx.currentTime + keep, spatialUntil + curLag + 0.15);
    spatialUntil = Math.max(end, spatialUntil); slot.busy = false; spatialCleanupLater(slot);
  }
}

// K749 33章 Pool：一発ごとの音量（Gain）とこもり（Biquad）の節は、鳴り終わったら返して使い回す（毎回作って捨てない）。
//   AudioBufferSourceNode と Oscillator は WebAudio の決まりで一度しか鳴らせないので、そこだけは一発ごと。返す時に予約の変化を消す
const gainPool = [], filterPool = [];
export const poolStat = { made: 0, reused: 0, kept: 0 };
function pooledGain() { const g = K749 && gainPool.pop(); if (g) { poolStat.reused++; g.gain.cancelScheduledValues(0); g.gain.value = 1; return g; } poolStat.made++; const n = ctx.createGain(); if (K749) n.__pool = gainPool; return n; }
function pooledFilter() { const f = K749 && filterPool.pop(); if (f) { poolStat.reused++; f.frequency.cancelScheduledValues(0); f.Q.cancelScheduledValues(0); f.gain.value = 0; return f; } poolStat.made++; const n = ctx.createBiquadFilter(); if (K749) n.__pool = filterPool; return n; }
function poolBack(node) { const P = node.__pool; if (P && P.length < 64) { P.push(node); poolStat.kept = gainPool.length + filterPool.length; } }
function noise(dur, type, freq, q, vol, t0 = 0) {
  if (full(vol)) return STUB;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const f = pooledFilter();
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = pooledGain();
  const t = ctx.currentTime + t0;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f); f.connect(g); g.connect(dest());
  src.start(t, Math.random()); src.stop(t + dur + 0.05);
  mark(t0 + dur + 0.05, [src], [f, g], vol);
  return f;
}

function tone(type, f0, f1, dur, vol, t0 = 0) {
  if (full(vol)) return STUB;
  const o = ctx.createOscillator();
  o.type = type;
  const t = ctx.currentTime + t0;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  const g = pooledGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(dest());
  o.start(t); o.stop(t + dur + 0.05);
  mark(t0 + dur + 0.05, [o], [g], vol);
  return o;
}

// ---------------- 音の蔵：本物らしい音の元を、はじめに一度だけ焼いておく ----------------
// OfflineAudioContext で組んだ音を一本の音（AudioBuffer）に焼き、鳴らす時は BufferSource と Gain だけで済ませる（軽い）
// 一つの音に幾通りか焼いて、鳴らすたびに選び、高さも少し揺らす（同じ音の繰り返しに聞こえないように）
// 焼けるまで（はじめの一、二秒）と、焼けない古い端末では、sfx の中の合成の音がそのまま鳴る
const BANK = {};
const bankLast = Object.create(null);
let revIn = null;              // 残響（野の広がり・山のこだま）への送り口
let curD = 0, inFar = false, curLag = 0, spatialUntil = 0;   // 音の遠さ・遅れと、向きを付けた音が終わる時刻
// 本物の録音（asset_sfx.js。freesound の CC0 と ElevenLabs の鬨）。有る音は合成より先に使う
const REAL = {};
// 録音の大きさを合成の音に寄せる倍率。300Hz〜6kHz を通した山の 0.3 秒の強さの比（合成÷録音）を 0.6 乗した（10/27 に測った）。
// 鉄砲と刃は録音の方が芯が張って聞こえるので、比のままにはせず少し大きく残す
const REAL_LEVEL = { gunNear: 0.37, gunFar: 0.32, volley: 0.37, volleyFar: 0.51, gunScatter: 0.31, gunScatterFar: 0.34, clash: 0.63, parry: 0.65, hit: 0.58, neigh: 1.2, gallop: 0.71, hooves: 0.59, hora: 0.6, bonsho: 1, eiei: 1, toki: 1.19, ou: 1.25, taiko: 0.7 };
// 火の繰り返し（約9秒）は、火の出る戦で初めて要る時にだけ解く（火の無い戦で記憶を使わない）
// K564 二本目（F44）：雨・豪雨・川の輪と梵鐘も、要る戦で初めて解く（前は開戦で全部解き、雨も川も無い戦でも約6MB を持っていた）。?k564am=0 で前
const K564A = typeof location === 'undefined' || !/[?&]k564am=0(&|$)/.test(location.search);
const REAL_LAZY = new Set(K564A ? ['fire', 'fireRoar', 'rain', 'rainHeavy', 'river', 'bonsho'] : ['fire', 'fireRoar']), REAL_B64 = {}, REAL_LAZY_SRC = {};
let realLoading = null;
async function decodeReal(k, list) {
  const bufs = [];
  for (const b64 of list) {
    if (!ctx) return;
    const bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const buf = await new Promise((ok) => { try { const r = ctx.decodeAudioData(bytes.buffer, ok, () => ok(null)); if (r && r.catch) r.catch(() => ok(null)); } catch (e) { ok(null); } });
    if (buf) bufs.push(trimHead(buf, REAL_LEVEL[k] ?? 1));
  }
  // K564 二本目：合成の音でそろえる戦（syntheticSound）では録音を使わないので、解いても持たない（戻った時に読み直す）
  if (K564A && syntheticSound) { realDropped = true; return; }
  if (bufs.length) REAL[k] = bufs;
}
let realDropped = false;
function dropReal() {
  for (const k of Object.keys(REAL)) delete REAL[k];
  for (const k of Object.keys(REAL_LAZY_SRC)) { REAL_B64[k] = REAL_LAZY_SRC[k]; delete REAL_LAZY_SRC[k]; }
  realDropped = true;
}
function loadReal() {
  if (realLoading) return realLoading;
  realLoading = import('./asset_reader.js').then(({ readSfx }) => readSfx()).then(async (m) => {   // K675：素材の元の文を頁に残さない
    let sfxSrc = m.SFX;
    // 12/18 買った 344 Audio「Medieval Battle」の斬り合い5・馬のいななき1・鬨の群衆2を、今の録音の列に足す（種類を増やして同じ音の繰り返しを減らす）。?mb344=0 で前
    if (typeof location === 'undefined' || !/[?&]mb344=0(&|$)/.test(location.search)) { try { const { MB344 } = await import('./asset_mb344.js'); sfxSrc = { ...m.SFX }; for (const k of Object.keys(MB344)) sfxSrc[k] = [...(sfxSrc[k] || []), ...MB344[k]]; } catch (e) { /* 足せなければ今のまま */ } }
    // 12/25 買った 344 Audio「Historical Weapons Vol. 1」の刀の打ち合い9・刃の擦れ4・刺さる音5と、Articulated Sounds「Historical Firearms」の先込めの銃の一発7（近く4・遠く3）を今の録音の列に足す。声は入れない。?sfx1225=1 で入（既定は切）
    if (typeof location !== 'undefined' && /[?&]sfx1225=1(&|$)/.test(location.search)) { try { const { HW1225 } = await import('./asset_hw1225.js'); sfxSrc = { ...sfxSrc }; for (const k of Object.keys(HW1225)) sfxSrc[k] = [...(sfxSrc[k] || []), ...HW1225[k]]; } catch (e) { /* 足せなければ今のまま */ } }
    // JP106 上位8（T8）：足音・風切り・倒れ・木・小札・鞘・戸・板・火蓋・布・雷・崩れを CC0 の録音に（出所は docs/CREDITS.md）。?jp106oto=1 で入（既定は切）
    if (typeof location !== 'undefined' && /[?&]jp106oto=1(&|$)/.test(location.search)) { try { const { SFX_T8, LEVEL_T8 } = await import('./asset_sfx_t8.js'); sfxSrc = { ...sfxSrc, ...SFX_T8 }; Object.assign(REAL_LEVEL, LEVEL_T8); REAL_LAZY.add('thunder').add('crash'); } catch (e) { /* 足せなければ今のまま */ } }
    for (const [k, list] of Object.entries(sfxSrc)) {
      if (REAL_LAZY.has(k)) { REAL_B64[k] = list; continue; }
      if (K564A && syntheticSound) { realDropped = true; continue; }   // 合成の戦では解かない（一度に大きく解く所を省く）
      await decodeReal(k, list);
    }
  }).catch(() => { /* 録音が読めない時は合成のまま */ });
  return realLoading;
}
function needReal(k) {
  const list = REAL_B64[k];
  if (!list) return;
  REAL_LAZY_SRC[k] = list;
  delete REAL_B64[k];
  decodeReal(k, list).catch(() => {});
}
// 頭の無音（AAC の前置き）を詰め、大きさをそろえる
function trimHead(buf, k) {
  const d = buf.getChannelData(0);
  let a = 0; const lim = Math.min(d.length, Math.round(buf.sampleRate * 0.25));
  while (a < lim && Math.abs(d[a]) < 0.003) a++;
  const nb = ctx.createBuffer(1, d.length - a, buf.sampleRate), o = nb.getChannelData(0);
  for (let i = 0; i < o.length; i++) o[i] = d[i + a] * k;
  return nb;
}
const has = (k) => !!((!syntheticSound && REAL[k]?.length) || BANK[k]?.length);
// 焼いた音を鳴らす。o：{ t0 遅れ, wet 残響へ送る量, jit 高さの揺らぎ, rate, to 出口 }。鳴らせば true
function play(k, vol, o = {}) {
  if (mutedVoice(k)) return false;
  if (K564A && !REAL[k] && REAL_B64[k] && ctx) needReal(k);   // 要る時に初めて解く（解けるまでは焼いた音か合成で鳴る）
  if (!ctx || !has(k) || full(vol)) return false;
  const b = (!syntheticSound && REAL[k]) || BANK[k];
  let variant = o.variant === undefined ? (Math.random() * b.length) | 0 : o.variant % b.length;
  if (o.variant === undefined && b.length > 1 && variant === bankLast[k]) variant = (variant + 1 + ((Math.random() * (b.length - 1)) | 0)) % b.length;
  bankLast[k] = variant;
  const buf = b[variant];
  const t0 = o.t0 || 0, t = ctx.currentTime + t0;
  const r = o.rate || 1 + (Math.random() - 0.5) * (o.jit ?? 0.08);
  const s = ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = r;
  const g = pooledGain(); g.gain.value = vol * (0.86 + Math.random() * 0.28);
  s.connect(g); g.connect(o.to || dest());
  // 近い音は、そのまま残響へも送る（遠い音は withPan が遅れの後で送る）
  let w = null;
  if (o.wet && revIn && !inFar) { w = pooledGain(); w.gain.value = o.wet; g.connect(w); w.connect(mixCurrent ? mixCurrent.wet : revIn); }
  s.start(t);
  mark(t0 + buf.duration / r, [s], w ? [g, w] : [g], vol);
  return true;
}
// 残響の響き（野戦の広がり）：早い返り（柵・木・地面）のあとに、だんだん高い音が削れる長い尾
function makeIR() {
  const sr = ctx.sampleRate, len = Math.floor(sr * 2.3);
  const b = ctx.createBuffer(2, len, sr);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      lp += (Math.random() * 2 - 1 - lp) * (0.8 - 0.72 * Math.min(1, t / 0.9));
      d[i] = lp * Math.exp(-t * 3.2) * Math.min(1, t / 0.015);
    }
    for (const [ms, a] of [[19, 0.45], [37, 0.32], [61, 0.26], [98, 0.2], [151, 0.14], [230, 0.09]]) {
      const j = Math.floor(sr * (ms + c * 5 + Math.random() * 7) / 1000);
      d[j] += a * (Math.random() < 0.5 ? -1 : 1);
    }
    // 林と山の遅い返り：0.3〜0.9 秒に、こもった小さな返りがばらばらと
    for (let k = 0; k < 6; k++) {
      const j0 = Math.floor(sr * (0.3 + Math.random() * 0.6)), n = Math.floor(sr * 0.08), a = 0.05 + Math.random() * 0.05;
      let q = 0;
      for (let i = 0; i < n && j0 + i < len; i++) { q += (Math.random() * 2 - 1 - q) * 0.08; d[j0 + i] += q * a * 6 * Math.exp(-i / (n * 0.35)); }
    }
  }
  return b;
}

// --- 焼き場（OfflineAudioContext の中で組む道具） ---
let OC = null, OD = null;
const R = () => Math.random();
function envG(g, t, a, dur, att = 0.001) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(a, t + att);
  g.gain.exponentialRampToValueAtTime(0.0001, t + att + dur);
}
// 雑音の一打ち（返すのは濾波器。周波数を動かせる）
function bN(t, dur, type, f, q, a, att = 0.001, to = OD) {
  const s = OC.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const fl = OC.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  const g = OC.createGain(); envG(g, t, a, dur, att);
  s.connect(fl); fl.connect(g); g.connect(to);
  s.start(t, R() * 1.8); s.stop(t + att + dur + 0.02);
  return fl;
}
// 音叉のような一音（f0 から f1 へ）
function bT(type, t, f0, f1, dur, a, att = 0.001, to = OD) {
  const o = OC.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + att + dur);
  const g = OC.createGain(); envG(g, t, a, dur, att);
  o.connect(g); g.connect(to);
  o.start(t); o.stop(t + att + dur + 0.02);
  return o;
}
// 金物・木の響き：倍音が整数倍でない音を重ねる（打ち合う鉄・槍の柄）
function ring(t, f, ratios, amps, decs, a) {
  for (let i = 0; i < ratios.length; i++) bT('sine', t, f * ratios[i] * (1 + (R() - 0.5) * 0.01), f * ratios[i], decs[i], a * amps[i], 0.0005);
}
const steel = (t, f, a, len = 1) => ring(t, f, [1, 1.51, 2.43, 3.6, 4.93, 6.4], [1, 0.7, 0.55, 0.4, 0.28, 0.18], [0.9, 0.62, 0.42, 0.3, 0.2, 0.13].map((d) => d * len), a);
const shaft = (t, f, a) => ring(t, f, [1, 2.76, 5.4], [1, 0.5, 0.25], [0.1, 0.05, 0.03], a);
// 蹄の一打ち：土を打つ重さ・蹄の硬さ・跳ねる土（wet なら泥水）
function hoofAt(t, a, wet = false) {
  bN(t, 0.06, 'lowpass', 220 + R() * 140, 1, a);
  bT('sine', t, 120, 55, 0.07, a * 0.6);
  bN(t + 0.002, 0.012, 'bandpass', 1300 + R() * 700, 2, a * 0.4);
  bN(t + 0.01, 0.1, 'highpass', 2600, 0.7, a * 0.1, 0.005);
  if (wet) bN(t + 0.015, 0.16, 'bandpass', 900 + R() * 500, 1.5, a * 0.5, 0.006);
}
// 一人の声（大勢の鬨の声を焼く時に使う）：口の形は「お」から vow2 へ
function bVoice(t, f0, len, a, vow2 = 'o', vow1 = 'o') {
  const o = OC.createOscillator(); o.type = 'sawtooth';
  o.frequency.setValueAtTime(f0 * 0.9, t);
  o.frequency.linearRampToValueAtTime(f0 * 1.12, t + len * 0.35);
  o.frequency.linearRampToValueAtTime(f0 * 0.88, t + len);
  const v = OC.createOscillator(); v.frequency.value = 4.5 + R() * 2.5;
  const vg = OC.createGain(); vg.gain.value = f0 * 0.03; v.connect(vg); vg.connect(o.frequency);
  // 揺れ（喉の震えのむら）：ゆっくりの揺らぎを重ねて、機械のまっすぐな高さを崩す
  const j = OC.createOscillator(); j.frequency.value = 1.1 + R() * 2.2;
  const jg = OC.createGain(); jg.gain.value = f0 * (0.02 + R() * 0.02); j.connect(jg); jg.connect(o.frequency);
  const fm = 0.9 + R() * 0.2;
  const f1 = OC.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 5; f1.frequency.value = VOW[vow1][0] * fm;
  const f2 = OC.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 7; f2.frequency.value = VOW[vow1][1] * fm;
  // 叫ぶ息のかすれ：雑音も同じ口の形に通す
  const ns = OC.createBufferSource(); ns.buffer = noiseBuf; ns.loop = true;
  const ng = OC.createGain(); ng.gain.value = 0.35 + R() * 0.4; ns.connect(ng); ng.connect(f1); ng.connect(f2);
  if (vow2 !== vow1) { f1.frequency.setTargetAtTime(VOW[vow2][0] * fm, t + len * 0.5, 0.05); f2.frequency.setTargetAtTime(VOW[vow2][1] * fm, t + len * 0.5, 0.05); }
  const g2 = OC.createGain(); g2.gain.value = 0.5;
  const e = OC.createGain();
  e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(a, t + 0.12 + R() * 0.25);
  e.gain.setValueAtTime(a, t + len * 0.7); e.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(f1); o.connect(f2); f2.connect(g2); f1.connect(e); g2.connect(e); e.connect(OD);
  o.start(t); v.start(t); j.start(t); ns.start(t, R() * 1.5);
  for (const n of [o, v, j, ns]) n.stop(t + len + 0.05);
}
// 宣伝映像用。遊びで使う焼き方を一音だけ借り、実時間の音の蔵は変えない。
export async function renderPromoSound(name, sr = 48000) {
  // 門の二音は emitSfx と同じ周波数・長さで、焼き場の道具へ渡す。
  const gateSounds = {
    gateBash: ['gateBash', .7, 1, () => {
      bN(0, .24, 'lowpass', 340, .9, .7); bT('sine', 0, 85, 40, .28, .5);
      bN(.05, .3, 'bandpass', 700, 1.6, .18);
      for (let i = 0; i < 2; i++) bN(.12 + i * .09, .1, 'lowpass', 260, 1, .12);
    }],
    crash: ['crash', 1.6, 1, () => {
      bN(0, .06, 'highpass', 1800, .7, .5);
      for (let i = 0; i < 4; i++) bN(.02 + i * (.03 + R() * .03), .05, 'bandpass', 1200 + R() * 1400, 2, .3 - i * .05);
      bT('sine', 0, 90, 28, .6, .6); bN(.08, .7, 'lowpass', 380, .7, .55);
    }],
  };
  const recipe = RECIPES.find(r => r[0] === name) || gateSounds[name];
  if (!recipe) throw new Error('宣伝用の音が見つかりません');
  const oc = holdOAC(new OfflineAudioContext(1, Math.ceil(sr * recipe[1]), sr));
  const prevOC = OC, prevOD = OD, prevNoise = noiseBuf;
  OC = oc; OD = oc.destination; noiseBuf = oc.createBuffer(1, sr * 2, sr);
  const noise = noiseBuf.getChannelData(0);
  for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 2 - 1;
  try { recipe[3](0); } finally { OC = prevOC; OD = prevOD; noiseBuf = prevNoise; }
  return oc.startRendering();
}
// 一通り焼く（n 通り）。焼けた音は山を 0.9 にそろえる
function bake(k, dur, n, build, opt = {}) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const jobs = [];
  for (let i = 0; i < n; i++) {
    const sr = opt.sampleRate || ctx.sampleRate;
    const oc = holdOAC(new OAC(1, Math.ceil(sr * dur), sr));
    OC = oc; OD = oc.destination;
    try { build(i); } finally { OC = null; OD = null; }
    jobs.push(new Promise((res) => { oc.oncomplete = (e) => res(e.renderedBuffer); const p = oc.startRendering(); if (p && p.then) p.then(res); }).then((buf) => {
      const d = buf.getChannelData(0); let m = 0;
      for (let j = 0; j < d.length; j++) { const x = Math.abs(d[j]); if (x > m) m = x; }
      if (m > 0) { const s = 0.9 / m; for (let j = 0; j < d.length; j++) d[j] *= s; }
      // 繰り返して流す音：終わりの x 秒を頭に重ねて継ぎ目を消す（長さは x 秒短くなる）
      if (opt.loop) {
        const x = Math.floor(buf.sampleRate * opt.loop), L = d.length - x;
        const nb = ctx.createBuffer(1, L, buf.sampleRate), o = nb.getChannelData(0);
        for (let j = 0; j < L; j++) o[j] = d[j];
        for (let j = 0; j < x; j++) { const u = j / x; o[j] = d[j] * Math.sin(u * Math.PI / 2) + d[L + j] * Math.cos(u * Math.PI / 2); }
        return nb;
      }
      return buf;
    }));
  }
  return Promise.all(jobs).then((b) => { BANK[k] = b; });
}
// 焼く物の表。[名, 長さ(秒), 幾通り, 組み方]
const RECIPES = [
  // 志賀の台詞・札を伴う鬨だけを合成。各一枚を使い回し、通常の兵声は増やさない。
  ['sig_toki', 3.2, 1, () => commandCrowd('sig_toki', 1, true), { sampleRate: 16000 }],
  ['sig_eiei', 3.2, 1, () => commandCrowd('sig_eiei', 1, true), { sampleRate: 16000 }],
  // 鉄砲（近く）：乾いた破裂 → 胴に来る低い衝撃 → 煙のように尾を引く轟き。近くの柵や林から短い返り
  ['gunNear', 2.4, 4, () => {
    bN(0, 0.012, 'highpass', 2200 + R() * 800, 0.7, 1, 0.0004);
    bN(0.001, 0.08 + R() * 0.03, 'lowpass', 3000 + R() * 800, 0.7, 0.85, 0.0006);
    bT('sine', 0, 105 + R() * 20, 36, 0.32, 0.9, 0.002);
    bN(0.004, 0.45, 'lowpass', 380 + R() * 120, 0.6, 0.55, 0.004);
    bN(0.05, 1.5, 'lowpass', 200 + R() * 60, 0.5, 0.2, 0.06);
    bN(0.08 + R() * 0.06, 0.22, 'lowpass', 1300, 0.6, 0.16, 0.004);
    // 山と林からの返り：少し遅れて、こもった「どん」が二度
    const e = 0.45 + R() * 0.4;
    bN(e, 0.45, 'lowpass', 480 + R() * 150, 0.6, 0.13, 0.02);
    bN(e + 0.3 + R() * 0.35, 0.55, 'lowpass', 340, 0.6, 0.07, 0.04);
  }],
  // 近くの込め矢。一打ちを焼いて使い回し、擦れと木の当たりを一音源に収める。
  ['gunRam', .24, 2, () => {
    bN(0, .1, 'bandpass', 850, 1.2, .5, .005);
    bT('triangle', .07, 420, 270, .07, .25, .003);
  }],
  // 鉄砲（遠く）：尖りが消え、こもった「どおん」が野に転がって長く残る
  ['gunFar', 3, 2, () => {
    bN(0, 0.25, 'lowpass', 650 + R() * 150, 0.6, 0.9, 0.007);
    bT('sine', 0, 72, 32, 0.6, 0.8, 0.01);
    for (let j = 0; j < 5; j++) bN(0.12 + j * 0.34 + R() * 0.2, 0.9, 'lowpass', 240 + R() * 120, 0.6, 0.38 * (1 - j / 6), 0.07);
  }],
  // 少人数の斉射。先に鳴る単発へ三発を添え、四挺ほどの乾いた破裂と山の返りにする。
  // 一本に合成しておき、大きな斉射と同じく再生時の音源を増やさない。
  ['volleySmall', 2.4, 2, () => {
    for (let j = 0; j < 3; j++) {
      const t = j * 0.035 + R() * 0.025;
      bN(t, 0.012, 'highpass', 2400, 0.7, 0.55, 0.0004);
      bN(t, 0.1, 'lowpass', 2800, 0.7, 0.5, 0.001);
      bT('sine', t, 100 + R() * 15, 36, 0.32, 0.35, 0.002);
    }
    bN(0.12, 1.5, 'lowpass', 300, 0.6, 0.2, 0.04);
    bN(0.5 + R() * 0.3, 0.55, 'lowpass', 450, 0.6, 0.12, 0.02);
  }],
  // 一斉射（近く）：十四挺がほぼ揃って破裂し、一つの大きな轟きになって残る
  ['volley', 4.4, 3, () => {
    for (let j = 0; j < 14; j++) {
      const t = Math.pow(R(), 1.4) * 0.12, a = 0.55 + R() * 0.45;
      bN(t, 0.01, 'highpass', 2200 + R() * 900, 0.7, a, 0.0004);
      bN(t, 0.08, 'lowpass', 2600 + R() * 800, 0.7, 0.75 * a, 0.0006);
      bT('sine', t, 95 + R() * 25, 36, 0.35, 0.45 * a, 0.002);
    }
    bN(0.02, 0.7, 'lowpass', 420, 0.6, 0.8, 0.02);
    bN(0.1, 3.2, 'lowpass', 230, 0.5, 0.5, 0.15);
    // 向こうの山へ当たって返る一斉射の轟き（ばらけて、こもって）
    for (let j = 0; j < 5; j++) bN(1.0 + R() * 0.9, 0.7, 'lowpass', 300 + R() * 200, 0.6, 0.12 + R() * 0.08, 0.05);
  }],
  // 一斉射（遠く）：遠雷のような、こもった轟きの連なり
  ['volleyFar', 4, 2, () => {
    for (let j = 0; j < 14; j++) { const t = Math.pow(R(), 1.3) * 0.16; bN(t, 0.3, 'lowpass', 550 + R() * 250, 0.6, 0.45 + R() * 0.4, 0.008); }
    bT('sine', 0.05, 70, 30, 0.9, 0.7, 0.02);
    for (let j = 0; j < 6; j++) bN(0.3 + j * 0.45 + R() * 0.2, 1.1, 'lowpass', 220 + R() * 100, 0.6, 0.45 * (1 - j / 7), 0.1);
  }],
  // ばらばらの射撃：間の空いた五発を一本に焼き、鳴らす時の音源を増やさない
  ['gunScatter', 3.2, 2, () => {
    for (let j = 0; j < 5; j++) {
      const t = j * 0.29 + R() * 0.16, a = 0.5 + R() * 0.3;
      bN(t, 0.014, 'highpass', 2400, 0.7, a, 0.0004);
      bN(t, 0.12, 'lowpass', 2800, 0.7, a, 0.001);
      bT('sine', t, 95 + R() * 20, 36, 0.32, a * 0.6, 0.002);
      bN(t + 0.04, 1.3, 'lowpass', 300, 0.6, a * 0.25, 0.04);
    }
  }],
  ['gunScatterFar', 3.4, 2, () => {
    for (let j = 0; j < 5; j++) {
      const t = j * 0.29 + R() * 0.16;
      bN(t, 0.28, 'lowpass', 650, 0.6, 0.65, 0.008);
      bT('sine', t, 70, 32, 0.5, 0.45, 0.01);
      bN(t + 0.1, 1.7, 'lowpass', 260, 0.6, 0.22, 0.06);
    }
  }],
  // 弾が耳の横を抜ける：短い空気の裂けと、急に低くなって遠ざかる唸り
  ['whiz', 0.3, 3, () => {
    bN(0, 0.009, 'highpass', 4200, 0.7, 0.65, 0.0003);
    bT('sine', 0.004, 2500 + R() * 500, 650, 0.2, 0.08, 0.001);
    const f = bN(0.004, 0.22, 'bandpass', 3900, 3, 0.35, 0.002);
    f.frequency.exponentialRampToValueAtTime(850, 0.22);
  }],
  // 鉛玉の当たり：体や土は鈍く短く、甲冑は潰れた当たりに細い金の鳴り
  ['bulletHit', 0.4, 3, () => {
    bN(0, 0.018, 'bandpass', 1200 + R() * 500, 0.8, 0.8, 0.0005);
    bT('sine', 0.001, 170 + R() * 30, 55, 0.12, 0.65, 0.001);
    bN(0.005, 0.17, 'lowpass', 650, 0.8, 0.4, 0.003);
  }],
  ['bulletArmor', 0.65, 2, () => {
    bN(0, 0.012, 'bandpass', 2700, 0.8, 0.8, 0.0004);
    bT('sine', 0, 180, 60, 0.1, 0.45, 0.001);
    steel(0.002, 1900 + R() * 700, 0.24, 0.4);
  }],
  // 槍の柄だけが当たる乾いた木の芯。鋼の長い響きとは音域と長さを分ける。
  ['shaftContact', 0.4, 3, () => {
    shaft(0, 280 + R() * 130, 0.6);
    bN(0, 0.025, 'bandpass', 1100 + R() * 400, 0.8, 0.45);
    bN(0.02, 0.12, 'bandpass', 800, 0.7, 0.12, 0.008);
  }],
  // 刀と刀：鋭い当たり → 二本の鋼の鳴り（うなりのある澄んだ響き）→ 擦れ
  ['clash', 1, 6, () => {
    const f = 1300 + R() * 800;
    bN(0, 0.006, 'highpass', 3200, 0.7, 1, 0.0003);
    bN(0.001, 0.05, 'bandpass', 4200 + R() * 1500, 1.2, 0.5, 0.0005);
    steel(0, f, 0.2, 0.9 + R() * 0.4);
    steel(0.002, f * (1.07 + R() * 0.1), 0.14, 0.7);
    bN(0.004, 0.12, 'highpass', 5000, 0.7, 0.08, 0.002);
  }],
  // 槍の穂と刃・柄が噛み合う：木の詰まった当たりに短い鉄の鳴りと、擦り抜ける音
  ['yari', 0.7, 4, () => {
    bN(0, 0.012, 'bandpass', 2000 + R() * 800, 1.2, 0.7, 0.0004);
    shaft(0, 230 + R() * 150, 0.45);
    steel(0.003, 1500 + R() * 900, 0.1, 0.45 + R() * 0.3);
    const sc = bN(0.02, 0.14 + R() * 0.1, 'bandpass', 2400, 2.5, 0.18, 0.01); sc.frequency.exponentialRampToValueAtTime(4800 + R() * 1500, 0.2);
  }],
  // 受け流し：刃が滑って長く鳴る
  ['parry', 1.6, 2, () => {
    const f = 1500 + R() * 600;
    bN(0, 0.006, 'highpass', 3500, 0.7, 0.9, 0.0003);
    const sl = bN(0.004, 0.18, 'bandpass', 3000, 3, 0.35, 0.01); sl.frequency.exponentialRampToValueAtTime(6500, 0.19);
    steel(0, f, 0.24, 1.7);
    steel(0.003, f * 1.13, 0.12, 1.2);
  }],
  // 刃の澄んだ鳴り（高く細い）
  ['kin', 1.1, 3, () => { bN(0, 0.005, 'highpass', 4200, 0.8, 0.8, 0.0003); steel(0, 2100 + R() * 400, 0.25, 1); }],
  // 槍の柄で受ける：木の乾いた当たりに、穂先の小さな鉄の音
  ['block', 0.5, 3, () => {
    bN(0, 0.015, 'bandpass', 1700 + R() * 500, 1.2, 0.6, 0.0004);
    shaft(0, 280 + R() * 120, 0.5);
    bN(0, 0.05, 'lowpass', 520, 0.8, 0.35);
    steel(0.004, 1800 + R() * 600, 0.05, 0.35);
  }],
  // 木：槍の柄どうし・木の盾や柵を打つ「かん」「こん」
  ['wood', 0.4, 3, () => {
    bN(0, 0.015, 'bandpass', 1800 + R() * 600, 1.2, 0.55, 0.0004);
    shaft(0, 250 + R() * 160, 0.6);
    bN(0, 0.06, 'lowpass', 520 + R() * 200, 0.8, 0.45);
  }],
  // 甲冑を打つ：漆の小札がばらばらと鳴り、鈍い当たりと小さな金物の響き
  ['yoroi', 0.5, 3, () => {
    bN(0, 0.07, 'lowpass', 520, 0.8, 0.55);
    for (let j = 0; j < 9; j++) bN(R() * 0.09, 0.014, 'bandpass', 2400 + R() * 2600, 4, 0.2 + R() * 0.25, 0.0005);
    steel(0.002, 850 + R() * 300, 0.08, 0.2);
  }],
  // 小札の擦れ（歩く・構える）
  ['kozane', 0.35, 3, () => { for (let j = 0; j < 7; j++) bN(j * 0.022 + R() * 0.015, 0.02, 'bandpass', 2800 + R() * 2000, 5, 0.3 + R() * 0.4, 0.0005); bN(0, 0.12, 'bandpass', 1200, 1.5, 0.2); }],
  // 小さな金物の当たり
  ['clank', 0.3, 3, () => { bN(0, 0.004, 'highpass', 3500, 0.8, 0.5, 0.0003); steel(0, 2600 + R() * 1200, 0.2, 0.25); }],
  // 体に入る一撃：鈍い肉と布の音
  // 奇数：突き（布が裂けて、湿った短い音）。偶数：打ち（重い当たり）。三つ目ごとに具足の小札も鳴る
  ['hit', 0.45, 6, (i) => {
    const p = 0.85 + R() * 0.3;
    if (i % 2) {
      bN(0, 0.035, 'highpass', 2600 * p, 0.8, 0.35, 0.001);
      bN(0.004, 0.08, 'bandpass', 700 * p, 1.6, 0.7, 0.002);
      bT('sine', 0.004, 120 * p, 60, 0.1, 0.45, 0.002);
    } else {
      bN(0, 0.09, 'lowpass', 850 * p, 0.8, 0.8, 0.001);
      bT('sine', 0, 140 * p, 55, 0.14, 0.6, 0.002);
      bN(0.004, 0.05, 'bandpass', 1500 * p, 1, 0.25, 0.001);
    }
    if (i % 3 === 0) for (let j = 0; j < 4; j++) bN(0.01 + R() * 0.05, 0.014, 'bandpass', 2600 + R() * 2200, 4, 0.12 + R() * 0.1, 0.0005);
  }],
  // 一頭の馬が駆ける：タ・タ・タン の三つ打ちを四度
  ['hooves', 1.6, 2, () => { for (let s = 0; s < 4; s++) { const b = s * (0.34 + R() * 0.04); hoofAt(b, 0.8); hoofAt(b + 0.07, 0.62); hoofAt(b + 0.15, 0.95); } }],
  ['hoovesWet', 1.6, 2, () => { for (let s = 0; s < 4; s++) { const b = s * 0.36; hoofAt(b, 0.75, true); hoofAt(b + 0.07, 0.6, true); hoofAt(b + 0.15, 0.9, true); } }],
  // ぬかるみの並足は、等間隔の四拍。退く馬を駆け足に聞こえさせない。
  ['hoovesWalkWet', 1.6, 2, () => { for (let s = 0; s < 4; s++) hoofAt(s * 0.32, s % 2 ? 0.6 : 0.75, true); }],
  // 浅瀬は硬い蹄の打音を鳴らさず、四脚が水を押して引き抜く四拍を一度焼いて使い回す。
  ['hoovesWade', 1.6, 1, () => {
    for (let i = 0; i < 4; i++) {
      const t = i * 0.32, a = i % 2 ? 0.6 : 0.75;
      bN(t, 0.2, 'bandpass', 1100 + R() * 300, 1.2, a * 0.4, 0.015);
      bN(t + 0.03, 0.28, 'lowpass', 380, 0.8, a * 0.3, 0.03);
    }
  }],
  // 騎馬の群れ：幾頭もの駆け足がずれて重なり、地が鳴る
  ['gallop', 2.4, 2, () => {
    for (let h = 0; h < 6; h++) {
      const p = 0.33 + R() * 0.07, a = 0.4 + R() * 0.4;
      for (let b = R() * p; b < 2.05; b += p) { hoofAt(b, a); hoofAt(b + 0.07, a * 0.75); hoofAt(b + 0.15, a); }
    }
    bN(0, 2.2, 'lowpass', 120, 0.6, 0.6, 0.2);
  }],
  // 雨の川原の群れ。泥を蹴る蹄を一度合成し、斉走でも乾いた土音へ戻さない。
  ['gallopWet', 2.4, 1, () => {
    for (let h = 0; h < 6; h++) {
      const p = 0.33 + R() * 0.07, a = 0.4 + R() * 0.4;
      for (let b = R() * p; b < 2.05; b += p) { hoofAt(b, a, true); hoofAt(b + 0.07, a * 0.75, true); hoofAt(b + 0.15, a, true); }
    }
    bN(0, 2.2, 'lowpass', 120, 0.6, 0.6, 0.2);
  }],
  // 嘶き：震えながら高く上がり、段々に下がって、鼻を鳴らす
  ['neigh', 1.7, 3, (i) => {
    const p = [0.94, 1.12, 1.02][i] * (0.97 + R() * 0.06), t = 0.01;
    const o = OC.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(480 * p, t);
    o.frequency.linearRampToValueAtTime(1180 * p, t + 0.16);
    o.frequency.linearRampToValueAtTime(1020 * p, t + 0.42);
    o.frequency.linearRampToValueAtTime(800 * p, t + 0.78);
    o.frequency.linearRampToValueAtTime(520 * p, t + 1.1);
    o.frequency.linearRampToValueAtTime(400 * p, t + 1.28);
    const l = OC.createOscillator(); l.frequency.setValueAtTime(24, t); l.frequency.linearRampToValueAtTime(10, t + 1.2);
    const lg = OC.createGain(); lg.gain.setValueAtTime(110, t); lg.gain.linearRampToValueAtTime(40, t + 1.2); l.connect(lg); lg.connect(o.frequency);
    const e = OC.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(1, t + 0.05); e.gain.setValueAtTime(0.85, t + 0.75); e.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
    for (const [f, q, a] of [[1100, 1.4, 1], [2400, 3, 0.5], [3600, 4, 0.25]]) { const bp = OC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; const g = OC.createGain(); g.gain.value = a; o.connect(bp); bp.connect(g); g.connect(e); }
    const br = bN(t, 1.25, 'bandpass', 2000, 0.8, 0.12, 0.05, e);
    br.Q.value = 0.8;
    e.connect(OD);
    o.start(t); l.start(t); o.stop(t + 1.35); l.stop(t + 1.35);
    bN(1.33, 0.18, 'bandpass', 700, 1.2, 0.35, 0.01); bN(1.46, 0.12, 'lowpass', 420, 0.7, 0.25, 0.01);
  }],
  // 鼻息：鼻の穴が震える「ぶるるっ」と、息の抜け（吸う息が付く時と付かない時）
  ['snort', 0.9, 4, (i) => {
    const len = 0.28 + R() * 0.28;
    const s = OC.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const bp = OC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 480 + R() * 260; bp.Q.value = 1.3;
    const am = OC.createGain(); am.gain.value = 0.55;
    const l = OC.createOscillator(); l.frequency.value = 20 + R() * 16; const lg = OC.createGain(); lg.gain.value = 0.45; l.connect(lg); lg.connect(am.gain);
    const e = OC.createGain(); envG(e, 0.01, 1, len, 0.02);
    s.connect(bp); bp.connect(am); am.connect(e); e.connect(OD);
    s.start(0, R() * 1.5); l.start(0); s.stop(len + 0.08); l.stop(len + 0.08);
    bN(0.01, len * 0.8, 'highpass', 1800, 0.7, 0.18, 0.01);
    if (i % 2) bN(len + 0.08, 0.22 + R() * 0.1, 'bandpass', 1000 + R() * 400, 0.9, 0.3, 0.05);
  }],
  // 陣太鼓：皮の張った低い胴鳴り（高さが下がる）・皮を打つ音・胴の響き
  ['taiko', 1.4, 3, () => {
    bT('sine', 0, 108 + R() * 12, 46, 0.55, 1, 0.002);
    bT('sine', 0, 172 + R() * 15, 80, 0.25, 0.35, 0.002);
    bN(0, 0.03, 'lowpass', 1200, 0.8, 0.45, 0.0006);
    bN(0, 0.6, 'lowpass', 160, 0.7, 0.35, 0.004);
  }],
  // 大太鼓（陣太鼓の胴の大きいもの）：腹へ響く低い胴鳴り、撥の当たり、長く唸る胴の尾
  ['otaiko', 1.9, 3, () => {
    bT('sine', 0, 78 + R() * 8, 34, 1.3, 1, 0.003);
    bT('sine', 0, 124 + R() * 10, 58, 0.6, 0.4, 0.002);
    bT('triangle', 0, 236 + R() * 20, 150, 0.12, 0.18, 0.001);
    bN(0, 0.025, 'lowpass', 1500, 0.8, 0.5, 0.0005);
    bN(0, 1.1, 'lowpass', 120, 0.7, 0.45, 0.006);
  }],
  // 進みは吹き上げ、退きは吹き下ろす。低速再生だけでは進みの節が残るため別々に焼く。
  // 初めに二通りずつ作り、戦の最中は焼いた音を使い回す。
  ...[false, true].map(retreat => [retreat ? 'horaRetreat' : 'hora', 3, 2, (i) => {
    const t = 0.02, f = retreat ? (i ? 164 : 156) : (i ? 196 : 185);
    const o = OC.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(retreat ? f : f * 0.72, t); o.frequency.exponentialRampToValueAtTime(retreat ? f * 0.92 : f, t + 0.32);
    o.frequency.linearRampToValueAtTime(retreat ? f * 0.84 : f, t + 1.7); o.frequency.linearRampToValueAtTime(retreat ? f * 0.78 : f * 1.04, t + 2.0); o.frequency.linearRampToValueAtTime(retreat ? f * 0.7 : f * 0.9, t + 2.6);
    const o2 = OC.createOscillator(); o2.type = 'square'; o2.frequency.value = f * 2.003; const g2 = OC.createGain(); g2.gain.value = 0.18; o2.connect(g2);
    // 退きの倍音も主音に沿って下げ、一定の高音が尾に残らないようにする。
    if (retreat) {
      o2.frequency.exponentialRampToValueAtTime(f * 2.003 * 0.92, t + 0.32);
      o2.frequency.linearRampToValueAtTime(f * 2.003 * 0.84, t + 1.7);
      o2.frequency.linearRampToValueAtTime(f * 2.003 * 0.78, t + 2.0);
      o2.frequency.linearRampToValueAtTime(f * 2.003 * 0.7, t + 2.6);
    }
    const l = OC.createOscillator(); l.frequency.value = 5.5; const lg = OC.createGain(); lg.gain.value = 3; l.connect(lg); lg.connect(o.frequency);
    const lp = OC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1300; lp.Q.value = 1.2;
    const fo = OC.createBiquadFilter(); fo.type = 'peaking'; fo.frequency.value = 650; fo.Q.value = 1.5; fo.gain.value = 9;
    const e = OC.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(1, t + 0.28); e.gain.setValueAtTime(0.95, t + 1.95); e.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);
    const tr = OC.createOscillator(); tr.frequency.value = 5.5; const tg = OC.createGain(); tg.gain.value = 0.1; tr.connect(tg); tg.connect(e.gain);
    o.connect(lp); g2.connect(lp); lp.connect(fo); fo.connect(e); e.connect(OD);
    bN(t, 2.6, 'bandpass', 900, 2, 0.08, 0.2);
    for (const n of [o, o2, l, tr]) { n.start(t); n.stop(t + 2.85); }
  }]),
  // 退きの法螺は専用に焼く。進みの音を遅くするだけでは、吹き始めが上がってしまう。
  ['hora_hiki', 3.2, 2, () => {
    const f = 156 + R() * 6;
    const lp = OC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; lp.Q.value = 1.2; lp.connect(OD);
    bT('sawtooth', 0.02, f, f * 0.72, 2.85, 0.45, 0.28, lp);
    bT('sine', 0.02, f * 2.003, f * 1.44, 2.85, 0.18, 0.28);
    bN(0.02, 2.8, 'bandpass', 650, 2, 0.05, 0.2);
  }],
  // 大軍の鬨の声：二十余人の「おおおー」がずれて重なる
  ['toki', 3.2, 2, () => {
    for (let j = 0; j < 22; j++) bVoice(R() * 0.35, 100 + R() * 70, 2.2 + R() * 0.6, 0.12 + R() * 0.06);
    const f = bN(0.1, 2.6, 'bandpass', 560, 1.3, 0.25, 0.3); f.frequency.exponentialRampToValueAtTime(380, 2.7);
  }],
  // 「えい、えい」に応える皆の「おう！」
  ['ou', 1.3, 1, () => { for (let j = 0; j < 16; j++) bVoice(R() * 0.12, 120 + R() * 70, 0.8 + R() * 0.2, 0.14, 'u'); bN(0, 0.9, 'bandpass', 600, 1.2, 0.2, 0.05); }],
  // 合戦のざわめき（繰り返して流す六秒）：幾十人の喚き・叫び・鬨が絶えずずれて重なり、打ち合いが混じる。野の残響ごと焼く
  ['roar', 7, 2, () => {
    const dry = OC.createGain(); dry.connect(OD);
    if (irBuf) { const cv = OC.createConvolver(); cv.buffer = irBuf; const wg = OC.createGain(); wg.gain.value = 0.5; dry.connect(cv); cv.connect(wg); wg.connect(OD); }
    OD = dry;
    const V = 'aoeoau';
    for (let j = 0; j < 44; j++) bVoice(R() * 6.9, 95 + R() * 115, 0.45 + R() * 1.5, 0.05 + R() * 0.07, V[(R() * 6) | 0], V[(R() * 6) | 0]);
    for (let j = 0; j < 26; j++) { const t = R() * 6.9; if (R() < 0.5) steel(t, 1100 + R() * 1400, 0.012 + R() * 0.02, 0.35); else shaft(t, 220 + R() * 200, 0.04 + R() * 0.05); }
    // 揉み合う足と体の低いうねり（一定の強さで流す）
    const s = OC.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const lp = OC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 170; lp.Q.value = 0.6;
    const g = OC.createGain(); g.gain.value = 0.3; s.connect(lp); lp.connect(g); g.connect(dry); s.start(0); s.stop(7);
  }, { loop: 1 }],
  // 大軍の足音の地鳴り（繰り返して流す四秒）：数えきれない足音と、小札の擦れ
  ['army', 4, 1, () => {
    const s = OC.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const lp = OC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 110; lp.Q.value = 0.6;
    const g = OC.createGain(); g.gain.value = 0.35; s.connect(lp); lp.connect(g); g.connect(OD); s.start(0); s.stop(4);
    for (let j = 0; j < 220; j++) bN(R() * 3.85, 0.07, 'lowpass', 150 + R() * 220, 0.8, 0.12 + R() * 0.2);
    for (let j = 0; j < 50; j++) bN(R() * 3.95, 0.02, 'bandpass', 2600 + R() * 2200, 5, 0.04 + R() * 0.05, 0.0005);
  }],
];
// 大河内の合図専用。「おお」の鬨と「おう」の返事。無作為な環境の声には戻さない。
for (const [name, source] of [['okToki', 'toki'], ['okReply', 'ou']]) {
  const recipe = RECIPES.find((r) => r[0] === source);
  RECIPES.push([name, recipe[1], 1, recipe[3], { sampleRate: 16000 }]);
}
// 一つずつ順に焼く（一度に全部組まない。遊びの頭を重くしない）
let bakeNext = 0, bakeRunning = false;
async function bakeAll() {
  if (!ctx || bakeRunning || audioDucked || S.volume <= 0 || !(window.OfflineAudioContext || window.webkitOfflineAudioContext)) return;
  bakeRunning = true;
  try {
    while (bakeNext < RECIPES.length && S.volume > 0 && !audioDucked) {
      const [k, dur, n, fn, opt] = RECIPES[bakeNext++];
      if (mutedVoice(k)) continue; // 鳴らさない声を焼かず、携帯の負荷とメモリも減らす。
      if (BANK[k] || (!syntheticSound && REAL[k])) continue; // 焼いた音は使い回す。
      try { await bake(k, dur, n, fn, opt); } catch (e) { /* 焼けない音は合成のまま */ }
      await new Promise((r) => setTimeout(r, 30));
    }
  } finally { bakeRunning = false; }
}
// 環境の繰り返し音（雑音）を、焼いた音に差し替える
function swapLoop(n, k) {
  const s = ctx.createBufferSource(); s.buffer = BANK[k][0]; s.loop = true;
  s.connect(n.f); s.start();
  n.src.onended = null;
  try { n.src.stop(); } catch (e) { /* もう止まっている */ }
  n.src.disconnect(); n.src = s; n.baked = true;
  s.onended = () => { s.disconnect(); n.f.disconnect(); n.g.disconnect(); };
}
// 太鼓の一打ち（焼けていなければ合成）
function drum(vol, t0 = 0, wet = 0.3) { if (eveHush) { eveStat.blocked++; return; } if (!play('taiko', 0.85 * vol, { t0, wet, jit: 0.04 })) { tone('sine', 95, 42, 0.7, 0.9 * vol, t0); noise(0.05, 'lowpass', 900, 1, 0.3 * vol, t0); } }

// 同じ音は入口で最低1.2秒あける。長い音の既存の間隔もそのまま使う。
// 描かない計測にも同じ制限を当て、通った要求だけ観測する。
let soundObserver = null;
let observerClock = null;
const requestTimes = Object.create(null);
function admitSound(name, vol) {
  if (vol < 0.02) return false;
  const now = observerClock ? observerClock() : ctx ? ctx.currentTime : performance.now() / 1000;
  // 足並みの音は1.2秒の間引きを受けない。ただし速回し（描かない流し）では音を作らず、同じ音は0.12秒あける（流しが音の節で埋まって止まった。10/7）
  if (FOOT_SOUNDS.has(name)) { if (window.__norender || (requestTimes[name] ?? -Infinity) > now - 0.12) return false; requestTimes[name] = now; if (soundObserver) soundObserver(name, vol); return true; }
  // 遊び手の命中音は一打ごとに返す。連続命中でも三回で消さず、既存の同時発音上限は守る。
  if (name === 'playerCut' || name === 'playerKill' || name === 'playerArmor' || name === 'playerGun') {
    if ((requestTimes[name] ?? -Infinity) > now - 0.12) return false;
    requestTimes[name] = now;
    if (soundObserver) soundObserver(name, vol);
    return true;
  }
  const last = requestTimes[name] ?? -Infinity;
  // 雑賀で動作に合わせて拾った音は、入口の一律1.2秒で落とさない。
  // 三回で休む決まりと出口の音数上限は残し、射撃の処理には触れない。
  const gap = name === 'saika_gun' || name === 'saika_wade' || name === 'saika_gun_ram' ||
    name === 'saika_rear_step' || name === 'saika_rear_wet'
    ? SOUND_RULES[name].gap : name === 'gun' ? 0.4 : 1.2;   // 鉄砲は撃った数だけ聞こえるように（11/7 全戦）
  // 掛矢は操作で確定した一打ごとの音。〇・六秒の打撃を抜かず、連打の上限は残す。
  const mallet = name === 'gateMallet';
  if (now >= last && now - last < (mallet ? 0.55 : gap)) { dropped++; return false; }
  if (!mallet && !soundRunOk(name, observerClock ? now : soundClock)) { dropped++; return false; }
  requestTimes[name] = now;
  if (soundObserver) soundObserver(name, vol);
  return true;
}
// 同じ効果音は三回までで息継ぎを入れる。
// 戦の時計で数えるので、消音中や描かない計測でも同じ間引きになる。
let soundClock = 0;
const soundRuns = Object.create(null);
function soundRunOk(name, now) {
  const run = soundRuns[name] || (soundRuns[name] = { count: 0, last: -Infinity, rest: 0 });
  if (now < run.last) { run.count = 0; run.last = -Infinity; run.rest = 0; }
  if (now < run.rest) return false;
  // 入口で1.2秒あけた音も連なりとして数え、三秒静まるまで休む。
  // 鉄砲は五発まで続け、休みも一秒半（戦場で撃ち合う音が途切れない。11/7 全戦）
  const gun = name === 'gun', most = gun ? 5 : 3, rest = gun ? 1.5 : 3;
  if (now - run.last >= rest) run.count = 0;
  if (run.count >= most) { run.rest = run.last + rest; return false; }
  run.count++; run.last = now;
  return true;
}
export function setSoundObserver(observer, clock = null) {
  const previous = soundObserver;
  soundObserver = observer;
  observerClock = clock;
  for (const name of Object.keys(requestTimes)) delete requestTimes[name];
  for (const name in soundRuns) { const run = soundRuns[name]; run.count = 0; run.last = -Infinity; run.rest = 0; }
  return previous;
}
// 11/20 K445 本能寺：前夜（茶会・能・寝所）は戦の太鼓・合図の太鼓・陣太鼓を一切鳴らさず、能の囃子（nohFue・kotsuzumi・otsuzumi）だけ
let eveHush = false;
const EVE_DRUMS = /^(taiko|otaiko|jindaiko|farDrum|kachidoki|victory|promote|season|kyushi|commanderKilled|siegeDistant|sig_|bellRapid)/;
export const eveStat = { blocked: 0, sounded: 0 };   // 描かずの確かめ用：前夜に止めた太鼓の数／前夜に鳴ってしまった太鼓の数（0 のはず）
export function setEveHush(on) { eveHush = !!on; }
// K699（11/26）：戦が起きていない静かな段（calmPhase）は、鬨・喚声・鉄砲・法螺も鳴らさない（朝の急報 dawnAlarm の九秒だけ通す）
let calmOn = false, calmAlarmUntil = 0;
const CALM_WAR = /^(toki|eiei|eshout|shout|far|ou|roar|cry|okToki|tedo_toki|squadToki|squadEnemyShout|squadEnemy|tokiOrder|eshoutOrder|horagai|hora|kaburaya|reinforcement|gunNear|gunFar|gunEcho|gunValleyTail|volley|gunScatter|bulletHit|bulletArmor|crack|gunWet|saika_|soldier_|clash|himei)|^(playerGun|gun)$/;
export function setCalmSound(on) { calmOn = !!on; }
export const calmStat = { blocked: 0, byName: {} };
let lastUiAt = 0;
// 12/16 音の照らし：押しても鳴らない釦（138の click に対し sfx('ui') は一部）を、押した後に音が無ければ小さな押し音で補う（鳴らした釦は二重にしない）
document.addEventListener('click', (e) => {
  const b = e.target && e.target.closest && e.target.closest('button, [role=button], [role=tab]');
  if (!b || b.disabled || b.dataset.nosound != null) return;
  if (performance.now() - lastUiAt < 160) return;
  try { sfx('ui', 0.8); } catch (err) { /* 音が無くても */ }
}, { passive: true });
// 12/27 音を一か所で位置つきに（docs/specs/heichou_1226.md 6・10）：sfx(name, vol, at)。at＝{x,z}（兵・帳の位置）を渡した時だけ、
//   今の戦の panAt・volumeAt（battle.js）で向きと遠さをつけて鳴らす。at の無い 93 ファイルの呼び出しは今のまま。?sfxat=0 で前
const SFX_AT = typeof location === 'undefined' || !/[?&]sfxat=0(&|$)/.test(location.search);
export function sfx(name, vol = 1, at = null) {
  if (at && SFX_AT && Number.isFinite(at.x) && Number.isFinite(at.z)) {
    const rt = globalThis.__game?.battle;
    if (rt && rt.panAt && rt.volumeAt && rt.camera) { const was = rt.sndName; rt.sndName = name; try { const v = vol * rt.volumeAt(at); if (v < 0.02) return; withPan(rt.panAt(at), () => sfx(name, v)); } finally { rt.sndName = was; } return; }
  }
  const sourced = sourcedDrum; sourcedDrum = false;
  if (name === 'ui' || name === 'click') lastUiAt = performance.now();
  if (eveHush && EVE_DRUMS.test(name)) { eveStat.blocked++; return; }
  if (calmOn && CALM_WAR.test(name) && performance.now() > calmAlarmUntil) { calmStat.blocked++; calmStat.byName[name] = (calmStat.byName[name] || 0) + 1; return; }
  // K749 9章：鬨は場面の時だけ（戦の間ずっと鳴らさない）。下知・門の破れ・新手は場面を開く
  if (K749) { if (TOKI_CUE.test(name)) tokiMoment(5); else if (TOKI_NAMES.test(name) && !tokiOk()) { k749Stat.toki.block++; return; } }
  if (GUN_SOUNDS.has(name) && ctx) field.gunAt = ctx.currentTime;
  if ((name === 'gun' || name === 'saika_gun') && scene.rainLv > 0.35) name = 'gunWet';
  if (name === 'gallop' && (scene.rainLv > 0.35 || (scene.wet || 0) > 0.45)) name = 'gallopWet';
  // K749 重さ：鳴らさないと決めた声（日本語の肉声の無い叫び・喚き）は、入口で捨てる（前は混ぜの席を取ってから捨てていた。大軍で一戦に数百回）
  if (K749 && mutedVoice(name) && !SAIKA_RELAYS[name] && !SAIKA_ENEMY_CALLS[name] && !(scene.locatedBattleVoices && (name === 'sig_toki' || name === 'sig_eiei')) && name !== 'retreatOrder' && name !== 'sig_fire') { k749Stat.mutedSkip = (k749Stat.mutedSkip || 0) + 1; return; }
  if (!admitSound(name, vol)) return;
  if (CHARGE_CUE.has(name) && vol >= 0.5) musicAccent();
  if (!ctx || audioDucked || document.hidden || ctx.state !== 'running' || vol < 0.02) return;
  tallySound(name, sourced);
  limitedSound(name, (gain, kind) => {
    // 突撃の下知は曲を2秒だけ下げて鬨を聞かせ、その後は曲を押し上げる（musicAccent・11/19。前は6.5秒下げたままで、押しが打ち消されていた）
    if (kind === MIX_KIND.command) focusMix('command', CHARGE_CUE.has(name) ? 2 : MIX.command.seconds);
    else if (kind === MIX_KIND.danger || kind === MIX_KIND.bullet) focusMix('danger', MIX.danger.seconds);
    // K635③（音の要件書「一斉射＝一瞬ほかを下げる」）：大きな一斉射は、戦のざわめきと曲だけを半秒下げる（効果音の口は下げず、一斉射そのものは沈めない）
    else if ((name === 'volley' || name === 'saika_gun') && vol >= 0.35) pump([[ambDuck, 0.5], [musicDuck, 0.6]], 0.5);
    emitSfx(name, vol * gain);
  }, vol);
}
// 組み方だけ一度作り、焼いてある木・太鼓・声の音源を使い回す。音源の蔵は増やさない。
const EVENT_LAYERS = {
  // 門板が裂けて倒れる音だけ。総懸かりに返す鬨は、戦の下知に任せる。
  gateCollapse: [['wood', 0.5, { t0: 0, rate: 0.7, wet: 0.12 }], ['wood', 0.3, { t0: 0.16, rate: 1.2 }]],
  gateBreak: [['wood', 0.5, { t0: 0, rate: 0.7, wet: 0.12 }], ['wood', 0.3, { t0: 0.16, rate: 1.2 }], ['toki', 0.14, { t0: 0.35, rate: 1, wet: 0.03 }]],
  // 木戸の破壊だけを伝える。鬨は戦の下知と任務札に結び付いた時に鳴らす。
  gateBreakWood: [['wood', 0.5, { t0: 0, rate: 0.7, wet: 0.12 }], ['wood', 0.3, { t0: 0.16, rate: 1.2 }]],
  unitBreak: [['cry', 0.06, { t0: 0, rate: 0.9 }], ['cry', 0.045, { t0: 0.24, rate: 1.18 }], ['umeki', 0.04, { t0: 0.5, rate: 1.08, wet: 0.04 }]],
  commanderKilled: [['taiko', 0.55, { t0: 0, rate: 0.85, wet: 0.2 }], ['ou', 0.15, { t0: 0.22, rate: 0.8, wet: 0.03 }]],
  reinforcement: [['hora', 0.12, { t0: 0, rate: 1, wet: 0.2 }], ['toki', 0.12, { t0: 0.5, rate: 1.05, wet: 0.03 }]],
  fireSpread: [['wood', 0.16, { t0: 0, rate: 1.8 }], ['wood', 0.1, { t0: 0.18, rate: 1.4 }]],
  // 焼けた梁の折れと屋根の落下。合成済みの木の音を使い回し、鬨や太鼓は足さない。
  houseCollapse: [['wood', 0.4, { t0: 0, rate: 1.3, wet: 0.12 }], ['wood', 0.5, { t0: 0.23, rate: 0.65, wet: 0.15 }], ['wood', 0.2, { t0: 0.52, rate: 1.7, wet: 0.08 }]],
};
function eventSound(name, vol) {
  const layers = EVENT_LAYERS[name];
  // 音源がまだ焼けない時も短い既存音で知らせる。繰り返す環境音源は作らない。
  if (!layers.every((layer) => has(layer[0]))) {
    if (name === 'gateCollapse') {
      noise(0.3, 'lowpass', 700, 1, vol * 0.3);
      tone('sine', 110, 55, 0.24, vol * 0.2);
      noise(0.25, 'bandpass', 1200, 0.8, vol * 0.15, 0.16);
    }
    else if (name === 'gateBreak') { emitSfx('wood', vol); emitSfx('shout', vol * 0.6); }
    else if (name === 'gateBreakWood') emitSfx('wood', vol);
    else if (name === 'unitBreak') through(1100, () => emitSfx('cry', vol * 0.6));
    else if (name === 'commanderKilled') { drum(vol * 0.55); emitSfx('far', vol * 0.5); }
    else if (name === 'reinforcement') { horagai(vol * 0.3); emitSfx('shout', vol * 0.5); }
    else if (name === 'houseCollapse') {
      noise(0.18, 'highpass', 900, 0.7, vol * 0.16);
      noise(0.65, 'lowpass', 480, 0.8, vol * 0.24, 0.2);
      tone('sine', 85, 35, 0.4, vol * 0.12, 0.23);
    }
    else noise(0.4, 'lowpass', 650, 0.7, vol * 0.18);
    return;
  }
  const emit = () => { for (const layer of layers) play(layer[0], vol * layer[1], layer[2]); };
  if (name === 'unitBreak') through(1100, emit);
  else emit();
}
const OTO0102N = typeof location !== 'undefined' && /[?&]oto0102n=1(&|$)/.test(location.search);
function emitSfx(name, vol) {
  if (mutedVoice(name) && !SAIKA_RELAYS[name] && !SAIKA_ENEMY_CALLS[name]) return;
  name = SAIKA_RELAYS[name] || SAIKA_ENEMY_CALLS[name] || name;
  // 人の声は、小さく聞こえる（遠い）ほどこもらせる
  const muf = 900 + 4200 * Math.min(1, vol);
  // 札に結んだ鬨は下知の枠で通す。周囲の叫びによる間引き・減音を受けず、
  // 突撃は三人、勝鬨は六人を確かめている。二十二人分の鬨・十六人分の
  // 返事へ置き換えず、その人数で合成する。元の人声の音量は保つ。
  if (scene.locatedBattleVoices && (name === 'sig_toki' || name === 'sig_eiei')) {
    const victory = name === 'sig_eiei';
    through(muf, () => companyCrowd(victory ? 'eiei' : 'toki', victory ? 6 : 3,
      vol * MIX_KIND.soldier.gain, victory ? 1.4 : 3.0, 1, false));
    return;
  }
  // 戦固有の『放て』だけは、札とそろう既存の一人分の合成声を使う。
  if (name === 'sig_fire') { name = 'soldier_fire'; vol *= MIX_KIND.soldier.gain; }
  if (name === 'retreatOrder') name = 'soldier_retreat';
  if (name.startsWith('soldier_') || name.startsWith('okCall_')) {
    const key = name.slice(name.startsWith('okCall_') ? 7 : 8), call = SOLDIER_CALLS[key];

    if (!call) return;
    // 直前の話者と、この用向きで前に話した者の両方を避ける。
    let style = Math.floor(Math.random() * 3);
    while (style === lastSoldierStyle || style === soldierStyles[key]) style = (style + 1) % 3;
    lastSoldierStyle = style; soldierStyles[key] = style;
    through(muf, () => {
      // 一人分の声を焼いて使い回す。焼けない端末では、既存の短い合成を使う。
      if (!play(name, 0.075 * vol, { variant: style, jit: 0.04 })) voice(call[style], { ...SOLDIER_VOICES[style], vol: 0.055 * vol });
    });
    return;
  }
  // 鬨と復唱は脚本の聞き取り時間内に収める。焼く前も短い合成声を返す。
  if (name === 'okToki' || name === 'okReply') {
    through(muf, () => {
      if (!play(name, 0.2 * vol, { wet: 0.16, jit: 0 }))
        voice(name === 'okToki' ? [['o', 2.6, 1]] : [['o', 0.7, 1], ['u', 0.2, 0.85]],
          { f0: 125, vol: 0.055 * vol, rasp: 0.4 });
    });
    return;
  }
  switch (name) {
    case 'gateCollapse':
    case 'gateBreak':
    case 'unitBreak':
    case 'commanderKilled':
    case 'reinforcement':
    case 'houseCollapse':
    case 'gateBreakWood':
    case 'fireSpread': eventSound(name, vol); break;
    case 'gunWet': through(3600, () => emitSfx('gun', vol * 0.9)); break;
    case 'jinchuWhisper': through(850, () => voice([['u', 0.22, 0.5], ['a', 0.18, 0.35], ['u', 0.25, 0.3]], { f0: 105, vol: 0.018 * vol, rasp: 0.65 })); break;
    case 'thrust': { if (play('swing', 0.4 * vol, { rate: 1.25, jit: 0.16 })) break; const f = noise(0.16, 'bandpass', 900, 1.2, 0.35 * vol); f.frequency.exponentialRampToValueAtTime(2400, ctx.currentTime + 0.14); break; }
    case 'swing': { if (play('swing', 0.4 * vol, { jit: 0.18 })) break; const f = noise(0.24, 'bandpass', 600, 1.0, 0.35 * vol); f.frequency.exponentialRampToValueAtTime(2000, ctx.currentTime + 0.2); break; }
    case 'cough': { for (let i = 0; i < 2; i++) { const f = noise(0.1, 'bandpass', 700 + i * 150, 1.4, 0.3 * vol); f.frequency.exponentialRampToValueAtTime(380, ctx.currentTime + 0.1); } tone('sawtooth', 140, 90, 0.14, 0.12 * vol); break; }
    case 'hit': if (play('hit', 0.55 * vol, { wet: 0.05 })) break; noise(0.12, 'lowpass', 1400, 0.8, 0.5 * vol); tone('sine', 150, 60, 0.12, 0.35 * vol); break;
    // 自分の刃が入った時は短い芯を前へ。空振りの風切りとは別の音。
    case 'spearPull':   // K782 39章：突いた槍を抜く（当たりの0.2秒後に、肉と布から引き抜く擦れと柄の戻り）
      noise(0.16, 'bandpass', 900, 1.2, 0.12 * vol, 0.2);
      noise(0.1, 'lowpass', 1300, 0.7, 0.08 * vol, 0.24);
      tone('sine', 140, 90, 0.08, 0.06 * vol, 0.26);
      break;
    case 'playerCut':
      if (!play('hit', 0.62 * vol, { wet: 0.025, jit: 0.1 })) { noise(0.07, 'lowpass', 1600, 0.8, 0.45 * vol); tone('sine', 170, 65, 0.11, 0.3 * vol); }
      noise(0.045, 'bandpass', 1800 + Math.random() * 300, 0.8, 0.1 * vol);
      tone('sine', 125, 48, 0.1, 0.22 * vol); // 芯に当たる短い低音
      break;
    // K1398（12/25）：本人が討ち取った一打。前は playerCut 1.5倍・thud・slash を重ねていたが、当たりの普通の playerCut が先に鳴って 0.12 秒の間引きで捨てられ、
    //   thud・slash は戦場の皆と同じ 1.2 秒の間引きで抜けていた。間引きを受けない一つの音にまとめる：刃の抜け→肉の深い芯→腹に響く低音→体の落ちる重み。戦のざわめきと曲を一瞬だけ引く
    case 'playerKill':
      pump([[ambDuck, 0.45], [musicDuck, 0.6]], 0.35);
      noise(0.1, 'highpass', 2600, 1, 0.24 * vol);
      play('hit', 0.85 * vol, { wet: 0.03, jit: 0.08, rate: 0.82 });
      noise(0.14, 'lowpass', 950, 0.8, 0.5 * vol, 0.015);
      tone('sine', 120, 40, 0.26, 0.55 * vol, 0.01);
      noise(0.2, 'lowpass', 300, 0.8, 0.42 * vol, 0.3); tone('sine', 88, 42, 0.2, 0.3 * vol, 0.3);
      break;
    case 'playerArmor': if (!play('yoroi', 0.3 * vol, { wet: 0.04, jit: 0.1 })) { noise(0.04, 'bandpass', 2600, 2, 0.25 * vol); tone('triangle', 1350, 1000, 0.12, 0.08 * vol); } break;
    // 水面を胴で押す低い音と、短い飛沫。接地音と同じ枠で鳴らす。
    case 'bodyWater':
      noise(0.22, 'lowpass', 720, 0.7, 0.24 * vol);
      noise(0.16, 'bandpass', 1600, 0.8, 0.12 * vol, 0.025);
      tone('sine', 90, 38, 0.2, 0.12 * vol);
      break;
    // 足もとへ崩れる重み。落城の合図の fall とは分ける。
    case 'bodyFall':
    case 'bodyLand':
    case 'bodyWater': {
      // 接地を見て呼ぶ音には、倒れ始めからの待ち時間を重ねない。
      const delay = name === 'bodyFall' ? 0.25 : 0;
      if (name === 'bodyWater') {
        // 胴が水を押す短い広がり。足の水音より低く、乾いた衝撃音を残さない。
        const f = noise(0.24, 'bandpass', 1100, 0.8, 0.22 * vol);
        f.frequency.exponentialRampToValueAtTime(420, ctx.currentTime + 0.22);
        tone('sine', 85, 38, 0.18, 0.12 * vol);
      } else if (!play('bodyFall', 0.35 * vol, { t0: delay, jit: 0.12 })) {
        noise(0.16, 'lowpass', 550, 0.7, 0.22 * vol, delay);
        tone('sine', 105, 42, 0.18, 0.2 * vol, delay);
      }
      const rustle = Math.max(0, delay - 0.05);
      if (!play('kozane', 0.035 * vol, { t0: rustle, wet: 0.02 })) noise(0.08, 'bandpass', 1900, 1.2, 0.04 * vol, rustle);
      break;
    }
    case 'armorRustle': if (!play('kozane', 0.08 * vol, { jit: 0.12 })) { noise(0.07, 'bandpass', 1800 + Math.random() * 500, 1.2, 0.06 * vol); noise(0.09, 'lowpass', 900, 0.8, 0.025 * vol); } break;
    case 'farClash': through(1000, () => { if (!play('clash', 0.08 * vol, { wet: 0.08, jit: 0.12 })) { tone('triangle', 1250, 800, 0.13, 0.025 * vol); noise(0.04, 'bandpass', 1500, 1.5, 0.035 * vol); } }); break;
    case 'nearClash': if (!play('kin', 0.28 * vol, { wet: 0.08, jit: 0.12 })) { noise(0.025, 'highpass', 3200, 0.7, 0.22 * vol); tone('sine', 2100 + Math.random() * 170, 2000, 0.3, 0.06 * vol); tone('triangle', 3300, 3050, 0.15, 0.025 * vol); } break;
    case 'shaftContact': if (!play('shaftContact', 0.16 * vol, { wet: 0.04, jit: 0.16 })) { tone('triangle', 310 + Math.random() * 100, 180, 0.09, 0.06 * vol); noise(0.035, 'bandpass', 1200 + Math.random() * 400, 0.8, 0.09 * vol); } break;
    case 'woundPulse': {
      // 一打撃につき短い二拍。低音だけにせず携帯でも分かる芯を足す。
      deafen(0.18 + Math.min(1, vol) * 0.3);
      const f = 135 + Math.random() * 18, gap = 0.17 + Math.random() * 0.05;
      tone('sine', f, 75, 0.14, 0.12 * vol);
      tone('triangle', f * 1.5, 105, 0.09, 0.025 * vol);
      tone('sine', f * 0.9, 70, 0.16, 0.085 * vol, gap);
      break;
    }
    case 'farDrum': drum(0.18 * vol, 0, 0.6); if (heatLv > 0.6) drum(0.12 * vol, 0.38 + Math.random() * 0.24, 0.6); break;
    case 'farHorn': horagai(0.2 * vol); break;
    case 'clash': if (Math.random() < 0.3 && play('yari', 0.32 * vol, { wet: 0.15, jit: 0.1 })) break; if (play('clash', 0.3 * vol, { wet: 0.18, jit: 0.1 })) break; tone('square', 1900, 1500, 0.1, 0.07 * vol); tone('square', 2750, 2300, 0.14, 0.05 * vol); noise(0.08, 'highpass', 3000, 0.7, 0.2 * vol); break;
    case 'block': if (play('block', 0.32 * vol, { wet: 0.12 })) break; tone('triangle', 900, 700, 0.12, 0.2 * vol); noise(0.06, 'bandpass', 2500, 2, 0.25 * vol); break;
    case 'parry': if (play('parry', 0.32 * vol, { wet: 0.22 })) break; tone('square', 2600, 2400, 0.25, 0.09 * vol); tone('triangle', 1300, 1250, 0.35, 0.15 * vol); noise(0.05, 'highpass', 4000, 1, 0.3 * vol); break;
    case 'arrow': { const f = noise(0.3, 'bandpass', 3000, 3, 0.2 * vol); f.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.3); tone('sine', 1800, 600, 0.22, 0.035 * vol, 0.005); break; }   // ヒュン：風切りに細い笛の音を重ねる（BV 11/6）
    // 矢の雨：空を切る音が幾重にも重なり、高い音から低い音へ下りて落ちてくる
    // 矢の雨を放った時：数十の矢が一度に空を切る「ブワッ」（広い帯の息が膨らんで抜ける）
    // 鏑矢：普通の矢の短い風切りと違う、長く抜ける笛の合図。一度だけ鳴らす。
    case 'kaburaya': {
      const f = noise(1.15, 'bandpass', 1600, 7, 0.14 * vol);
      f.frequency.exponentialRampToValueAtTime(850, ctx.currentTime + 1.1);
      tone('sine', 1450, 780, 1.1, 0.07 * vol);
      break;
    }
    case 'arrowLaunch': { const f = noise(0.7, 'bandpass', 900, 0.8, 0.22 * vol); f.frequency.exponentialRampToValueAtTime(2600, ctx.currentTime + 0.35); noise(0.45, 'lowpass', 400, 0.7, 0.14 * vol, 0.02); break; }
    case 'arrowRain': for (let i = 0; i < 6; i++) { const t0 = i * 0.12 + Math.random() * 0.08, f = noise(1.0 + Math.random() * 0.3, 'bandpass', 3400 - i * 180, 2.2, 0.1 * vol, t0); f.frequency.exponentialRampToValueAtTime(700 + i * 60, ctx.currentTime + t0 + 1.1); } break;
    // 掛矢も既存の合成した木の音を使い回す。
    case 'gateMallet':
    case 'wood': if (play('wood', 0.5 * vol, { wet: 0.12 })) break; noise(0.2, 'lowpass', 500, 1, 0.5 * vol); tone('sine', 110, 70, 0.18, 0.3 * vol); break;
    // 川底の杭抜き：縄と木がきしみ、抜けた後に水がこぼれる。短い一回分だけ合成する。
    case 'stakePull':
      tone('sawtooth', 170, 95, 0.3, 0.035 * vol);
      noise(0.24, 'bandpass', 650, 1.8, 0.13 * vol);
      noise(0.4, 'lowpass', 1500, 0.7, 0.22 * vol, 0.2);
      noise(0.18, 'bandpass', 2400, 0.8, 0.08 * vol, 0.35);
      break;
    // 城69：門を打つ木の音（掛矢・破城槌）。'wood' より重く低く、当たった後に二度ほど響き足が続く
    case 'gateBash': {
      noise(0.24, 'lowpass', 340, 0.9, 0.7 * vol); tone('sine', 85, 40, 0.28, 0.5 * vol);
      noise(0.3, 'bandpass', 700, 1.6, 0.18 * vol, 0.05);
      for (let i = 0; i < 2; i++) noise(0.1, 'lowpass', 260, 1, 0.12 * vol, 0.12 + i * 0.09);
      break;
    }
    // 門・柵が壊れる：木の裂ける鋭い音 → 太い梁の折れる低い響き → 地を揺らす重さ → 破片の散らばる音
    case 'crash': {
      if (play('crash', 0.7 * vol, { wet: 0.15, jit: 0.1 })) break;
      noise(0.06, 'highpass', 1800, 0.7, 0.5 * vol);
      for (let i = 0; i < 4; i++) noise(0.05, 'bandpass', 1200 + Math.random() * 1400, 2, (0.3 - i * 0.05) * vol, 0.02 + i * (0.03 + Math.random() * 0.03));
      noise(0.45, 'lowpass', 420, 0.9, 0.75 * vol, 0.03); tone('sine', 70, 32, 0.6, 0.6 * vol, 0.03);
      noise(1.4, 'lowpass', 160, 0.6, 0.35 * vol, 0.1);
      for (let i = 0; i < 7; i++) noise(0.04, 'bandpass', 900 + Math.random() * 2200, 3, (0.05 + Math.random() * 0.06) * vol, 0.35 + Math.random() * 0.9);
      break;
    }
    // 破られた扉が地に倒れる：低く重い一打と、跳ね返りの小さな一打
    case 'doorSlam': {
      if (play('doorSlam', 0.4 * vol, { wet: 0.2, jit: 0.06 })) break;
      noise(0.3, 'lowpass', 260, 0.9, 0.8 * vol); tone('sine', 58, 30, 0.5, 0.7 * vol);
      noise(0.12, 'lowpass', 340, 1, 0.25 * vol, 0.2); tone('sine', 75, 40, 0.15, 0.2 * vol, 0.2);
      noise(1.6, 'lowpass', 140, 0.6, 0.25 * vol, 0.05);
      break;
    }
    case 'taiko': drum(vol); break;
    case 'ui': tone('sine', 660, 640, 0.08, 0.08 * vol); break;
    case 'obj': tone('sine', 520, 515, 0.2, 0.07 * vol); tone('sine', 780, 775, 0.3, 0.06 * vol, 0.12); break;
    case 'merit': tone('sine', 880, 870, 0.18, 0.06 * vol); tone('sine', 1320, 1310, 0.25, 0.04 * vol, 0.05); break;
    case 'neg': tone('triangle', 300, 220, 0.3, 0.12 * vol); break;
    // 画面の音の使い分け：back＝やめる・戻る（下がる二音）、deny＝足りない・押せない（低く短い二度打ち）
    case 'back': tone('sine', 520, 500, 0.07, 0.07 * vol); tone('sine', 390, 380, 0.1, 0.06 * vol, 0.06); break;
    case 'deny': tone('triangle', 180, 170, 0.07, 0.1 * vol); tone('triangle', 180, 165, 0.09, 0.09 * vol, 0.11); break;
    case 'saika_rear_step':
    case 'step': if (play('step', 0.3 * vol, { jit: 0.14 })) break; noise(0.07, 'lowpass', 420 + Math.random() * 200, 0.7, 0.16 * vol); break;
    case 'stepWood': if (play('stepWood', 0.25 * vol, { jit: 0.14 })) break; tone('triangle', 210, 95, .09, .08 * vol); noise(.07, 'lowpass', 800, 1, .12 * vol); tone('sawtooth', 145, 185, .16, .015 * vol, .025); break;
    case 'stepTatami': if (play('stepTatami', 0.2 * vol, { jit: 0.14 })) break; noise(.09, 'lowpass', 310, .7, .1 * vol); break;
    // K749 15章：地面ごとの足音。草＝ササッ（草を払う高い擦れと柔らかい着地）／雪＝ザクッ・キュッ（沈む低い潰れと短い軋み）／泥＝ズッ・ベチャと脚を抜く吸い付き
    case 'stepGrass': if (play('stepGrass', 0.25 * vol, { jit: 0.14 })) break; noise(0.05, 'lowpass', 360 + Math.random() * 120, 0.7, 0.1 * vol); noise(0.11, 'highpass', 2600 + Math.random() * 900, 0.6, 0.045 * vol, 0.015); break;
    case 'stepSnow': if (play('stepSnow', 0.25 * vol, { jit: 0.14 })) break; noise(0.12, 'bandpass', 1050 + Math.random() * 250, 1.4, 0.13 * vol); noise(0.05, 'bandpass', 1900 + Math.random() * 300, 4, 0.03 * vol, 0.07); break;
    case 'stepMud': noise(0.09, 'bandpass', 700 + Math.random() * 200, 1.6, 0.18 * vol); noise(0.16, 'lowpass', 300, 1.2, 0.08 * vol, 0.17); break;   // K749 重さ：ズッと脚を抜く吸い付きの二つだけ（低い唸りの二つは外した）
    case 'stepPath': if (play('step', 0.3 * vol, { jit: 0.14 })) break; noise(0.06, 'lowpass', 700 + Math.random() * 200, 0.9, 0.18 * vol); break;
    // 岩場で草鞋が擦れ、小石が短く転がる。音源ファイルを使わず、二つの雑音で作る。
    case 'stepRock': noise(0.12, 'bandpass', 1700, 0.8, 0.1 * vol); noise(0.045, 'highpass', 2600, 0.7, 0.07 * vol, 0.08); break;
    case 'stepSand': noise(0.09, 'bandpass', 1800 + Math.random() * 400, 0.8, 0.12 * vol); break;
    case 'saika_rear_wet':
    case 'stepWet': noise(0.08, 'bandpass', 900 + Math.random() * 300, 2, 0.18 * vol); tone('sine', 300, 180, 0.06, 0.03 * vol); break;
    // 濡れた土を草鞋で擦る音。着地の打音を足さず、短い雑音一つで済ませる。
    case 'stepScrape': noise(0.16, 'bandpass', 650 + Math.random() * 200, 0.8, 0.14 * vol); break;
    // 板へ擦れた草鞋。泥の湿った音や、踏み下ろす打音を重ねない。
    case 'stepWoodScrape': noise(0.16, 'bandpass', 1100 + Math.random() * 160, 0.7, 0.1 * vol); break;
    // 水の中で押された草鞋は、水を横へ払う擦れだけ。踏み込む低音を重ねない。
    case 'stepWaterScrape': {
      const f = noise(0.18, 'bandpass', 1200 + Math.random() * 300, 0.8, 0.14 * vol);
      f.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.16);
      break;
    }
    // 棹を水へ差し、舟を押して抜く。足音より長い水の擦れと、舷の低い軋み。
    case 'boatPole':
      noise(.3, 'bandpass', 650, .8, .12 * vol);
      tone('triangle', 125, 85, .22, .025 * vol, .12);
      noise(.22, 'lowpass', 1400, .7, .09 * vol, .42);
      break;
    // 583：倒れる声は短い「ぐあっ」
    // 叫びは六通り（「ぐあっ」「うおっ」「ぎゃっ」「うっ」「おおっ」「があ…」）から、直前と違うものを選ぶ
    case 'cry': {
      let k = Math.floor(Math.random() * CRIES.length);
      if (k === lastCry) k = (k + 1) % CRIES.length;
      lastCry = k;
      const [syl, f0, rasp] = CRIES[k];
      through(muf, () => { voice(syl, { f0: f0 + Math.random() * 40, vol: 0.05 * vol, rasp }); noise(0.3, 'bandpass', 480 + Math.random() * 120, 6, 0.04 * vol); });
      break;
    }
    // 戦に巻き込まれた里の者の悲鳴（女・子の高い「きゃあ」「ひいっ」を二、三人ずらして重ねる）
    case 'himei': through(Math.min(muf, 2600), () => {
      for (let i = 0; i < 2 + (Math.random() < 0.5 ? 1 : 0); i++) {
        const hi = Math.random() < 0.5;
        voice(hi ? [['i', 0.12, 1.1], ['a', 0.45, 1.25], ['a', 0.3, 0.9]] : [['i', 0.5, 1.2], ['i', 0.15, 0.8]], { f0: 330 + Math.random() * 160, vol: 0.026 * vol, rasp: 0.25, t0: i * (0.15 + Math.random() * 0.25) });
      }
    }); break;
    case 'slash': noise(0.1, 'highpass', 2600, 1, 0.3 * vol); tone('triangle', 3200, 2400, 0.12, 0.05 * vol); break;
    // 勝ち鬨：陣太鼓の三つ打ちと大太鼓の締め、皆の鬨の声（合成の法螺貝は入れない。10/24）
    case 'kachidoki': for (let i = 0; i < 3; i++) drum(0.95 * vol, i * 0.3, 0.3); if (!play('otaiko', 0.95 * vol, { t0: 1.05, wet: 0.45, jit: 0 })) drum(vol, 1.05, 0.5); crowd('toki', 6, vol * 0.85, 2.4); break;
    case 'victory': horagai(vol); for (let i = 0; i < 8; i++) drum(0.75 * vol, 0.6 + i * 0.16, 0.2); crowd('toki', 6, vol * 0.8, 2.2); break;
    // 鉄砲：近くは乾いた破裂と残響、150m より遠くはこもった轟き（遅れとこもりは withPan が足す）
    // 雑賀の小組は兵の側で大斉射へまとめず、同じ単発の合成音源を使い回す。
    // 音の間隔・同時数の上限は通常の鉄砲と同じにする。
    // 本人の火縄銃：頬のそばの乾いた破裂を芯にし、焼いた鉄砲の音を重ねる（焼けていない時も合成で必ず鳴る）
    case 'playerGun': {
      noise(0.012, 'highpass', 2600, 0.7, 0.55 * vol);
      tone('sine', 110, 38, 0.32, 0.5 * vol);
      if (!play('gunNear', 1.05 * vol, { wet: 0.3, jit: 0.05 })) {
        noise(0.12, 'lowpass', 3000, 0.7, 0.9 * vol);
        noise(1.4, 'lowpass', 400, 0.6, 0.25 * vol, 0.05);
      }
      break;
    }
    case 'saika_gun':
    case 'gun': {
      const far = curD > 150;
      if (play(far ? 'gunFar' : 'gunNear', (far ? 0.85 : 0.95) * vol, { wet: far ? 0 : 0.35, jit: 0.1 })) break;
      if (!far) noise(0.014, 'highpass', 2200, 0.7, 0.5 * vol);
      noise(far ? 0.28 : 0.12, 'lowpass', far ? 650 : 2800, 0.7, 0.85 * vol);
      tone('sine', far ? 72 : 100, 36, 0.4, 0.55 * vol);
      noise(far ? 2.4 : 1.5, 'lowpass', far ? 240 : 380, 0.6, 0.22 * vol, 0.05);
      break;
    }
    // 城69：城内の鉄砲の響き（塀・石垣に挟まれた曲輪の中で撃った音。'gun' に、短い間隔のこだまを二つ足す）
    case 'gunEcho': {
      emitSfx('gun', vol);
      const echo = (t0, f, a) => { const n = noise(0.16, 'lowpass', f, 0.8, a * vol, t0); if (n && n.frequency) n.frequency.exponentialRampToValueAtTime(f * 0.6, ctx.currentTime + t0 + 0.14); };
      echo(0.06, 1500, 0.22); echo(0.13, 1000, 0.14);
      break;
    }
    // 谷の反響だけ。実兵の発砲音に重ね、架空の二発目や斉射は作らない。
    // 遅れと減衰は谷の広さの補完。共有の雑音から二つのこもった尾音を作る。
    case 'gunValleyTail': {
      noise(0.55, 'lowpass', 950, 0.6, 0.2 * vol, 0.18);
      noise(0.85, 'lowpass', 550, 0.5, 0.1 * vol, 0.42);
      break;
    }
    case 'volleySmall': {
      if (play('volleySmall', 0.85 * vol, { wet: curD > 150 ? 0 : 0.3, jit: 0.06 })) break;
      for (let i = 0; i < 3; i++) {
        const t0 = i * 0.035 + Math.random() * 0.025;
        noise(0.1, 'lowpass', curD > 150 ? 650 : 2800, 0.7, 0.45 * vol, t0);
        tone('sine', curD > 150 ? 70 : 100, 36, 0.32, 0.25 * vol, t0);
      }
      noise(1.5, 'lowpass', 300, 0.6, 0.2 * vol, 0.12);
      break;
    }
    // 揃った射撃と、間がばらけた射撃。焼ける前も一組九音以内に収める
    case 'volley':
    case 'gunScatter': {
      const far = curD > 150, scatter = name === 'gunScatter';
      const key = scatter ? (far ? 'gunScatterFar' : 'gunScatter') : (far ? 'volleyFar' : 'volley');
      if (play(key, (far ? 0.9 : 1) * vol, { wet: far ? 0 : 0.3, jit: 0.06 })) {
        // K749 18-3：一斉射撃を完全にそろえない。二十〜五十挺が少しずつずれて「ドドドドン」と続く（後の組ほど小さく）
        if (K749 && !scatter && !far && curD < 80) { play(key, 0.7 * vol, { t0: 0.09 + Math.random() * 0.1, wet: far ? 0 : 0.3, jit: 0.08 }); play(key, 0.45 * vol, { t0: 0.26 + Math.random() * 0.22, wet: far ? 0 : 0.35, jit: 0.1 }); }
        break;
      }
      for (let i = 0; i < 4; i++) {
        const t0 = scatter ? i * 0.29 + Math.random() * 0.16 : Math.random() * 0.12;
        noise(far ? 0.28 : 0.1, 'lowpass', far ? 650 : 2800, 0.7, 0.6 * vol, t0);
        tone('sine', far ? 70 : 100, 36, 0.35, 0.3 * vol, t0);
      }
      noise(2, 'lowpass', 280, 0.6, 0.35 * vol, scatter ? 0.3 : 0.05);
      break;
    }
    // 弓の斉射：弦の音が重なり、矢の風切りがまとまって飛ぶ
    case 'volleyBow': for (let i = 0; i < 7; i++) { const t0 = Math.random() * 0.3; tone('triangle', 380 + Math.random() * 90, 330, 0.12, 0.08 * vol, t0); noise(0.05, 'highpass', 2500, 1, 0.06 * vol, t0); } { const f = noise(0.8, 'bandpass', 2600, 1.5, 0.16 * vol, 0.12); f.frequency.exponentialRampToValueAtTime(900, ctx.currentTime + 0.9); } break;
    // 騎馬の群れ：蹄が地を打つ音が重なって地鳴りになる
    case 'gallop':
    case 'gallopWet': {
      if (play(name, 0.6 * vol, { wet: 0.12, jit: 0.1 })) break;
      // 音の合成が済む前も、同じ打音に泥の跳ねを添える。
      const muddy = name === 'gallopWet';
      for (let i = 0; i < 22; i++) {
        const t = i * 0.08 + Math.random() * 0.04, a = (0.2 + Math.random() * 0.15) * vol;
        noise(0.06, 'lowpass', 240 + Math.random() * 160, 1, a, t);
        if (muddy) noise(0.1, 'bandpass', 900 + Math.random() * 500, 1.5, a * 0.35, t + 0.015);
      }
      noise(1.2, 'lowpass', 110, 0.6, 0.35 * vol);
      break;
    }
    case 'click': tone('square', 1800, 1700, 0.03, 0.06 * vol); noise(0.05, 'highpass', 3000, 1, 0.08 * vol); break;
    // 湿った火縄の不発：火挟みの小さな当たりと、消える火の短い息。銃声は足さない。
    case 'wetMatch':
      noise(0.025, 'bandpass', 1900, 2, 0.07 * vol);
      tone('sine', 760, 610, 0.045, 0.025 * vol);
      noise(0.22, 'bandpass', 2400, 0.7, 0.09 * vol, 0.06);
      break;
    case 'tick': tone('square', 2400, 2300, 0.04, 0.03 * vol); break;
    // 585：駆け足は三拍（後ろ足・後ろ足・前足）に土の響き
    case 'hooves': if ((scene.wet || 0) > 0.45 && play('hoovesWet', 0.32 * vol, { wet: 0.08, jit: 0.12 })) break; if (play('hooves', 0.32 * vol, { wet: 0.08, jit: 0.12 })) break; for (let i = 0; i < 4; i++) { const b = i * 0.36; for (const [dt, a] of [[0, 0.3], [0.07, 0.24], [0.15, 0.34]]) noise(0.05, 'lowpass', 260 + Math.random() * 120, 1.2, a * vol, b + dt + Math.random() * 0.01); } noise(1.3, 'lowpass', 140, 0.5, 0.08 * vol); break;
    // ぬかるみを駆ける蹄：土の響きに、泥を跳ね上げる湿った音が混じる
    case 'hoovesWet': if (play('hoovesWet', 0.32 * vol, { wet: 0.08, jit: 0.12 })) break; for (let i = 0; i < 4; i++) { const b = i * 0.36; for (const [dt, a] of [[0, 0.26], [0.07, 0.2], [0.15, 0.3]]) { noise(0.05, 'lowpass', 220 + Math.random() * 100, 1.2, a * vol, b + dt); noise(0.08, 'bandpass', 900 + Math.random() * 500, 2, a * 0.35 * vol, b + dt + 0.02); } } break;
    case 'hoovesWalkWet':
      if (play('hoovesWalkWet', 0.32 * vol, { wet: 0.08, jit: 0.06 })) break;
      for (let i = 0; i < 4; i++) {
        const t = i * 0.32, a = (i % 2 ? 0.2 : 0.26) * vol;
        noise(0.05, 'lowpass', 220, 1.2, a, t);
        noise(0.08, 'bandpass', 1000, 2, a * 0.35, t + 0.02);
      }
      break;
    case 'hoovesWade':
    case 'hoovesWadeQuick': {
      // 合成済みの同じ水音を速めて使い、音源や同時数は増やさない。
      const rate = name === 'hoovesWadeQuick' ? 1.7 : 1;
      if (play('hoovesWade', 0.32 * vol, { rate, wet: 0.08, jit: 0.04 })) break;
      for (let i = 0; i < 4; i++) {
        const t = i * 0.32 / rate, a = (i % 2 ? 0.6 : 0.75) * 0.32 * vol;
        noise(0.2 / rate, 'bandpass', 1200 * rate, 1.2, a * 0.4, t);
        noise(0.28 / rate, 'lowpass', 380 * rate, 0.8, a * 0.3, t + 0.03 / rate);
      }
      break;
    }
    case 'snort': if (play('snort', 0.16 * vol, { wet: 0.08, jit: 0.12 })) break; noise(0.18, 'bandpass', 700, 1.2, 0.12 * vol); noise(0.22, 'bandpass', 520, 1.2, 0.1 * vol, 0.22); break;
    case 'thunder': { if (play('thunder', 0.8 * vol, { jit: 0.08 })) break; const f = noise(2.8, 'lowpass', 180, 0.7, 0.9 * vol); f.frequency.exponentialRampToValueAtTime(60, ctx.currentTime + 2.6); noise(0.3, 'lowpass', 900, 0.8, 0.5 * vol); break; }
    // 浅瀬を歩く：水を蹴るしぶきと、脚にまとわる水の重い音
    case 'saika_wade':
    case 'wade': { const f = noise(0.22, 'bandpass', 1400 + Math.random() * 600, 1.2, 0.2 * vol); f.frequency.exponentialRampToValueAtTime(700, ctx.currentTime + 0.2); noise(0.3, 'lowpass', 380, 0.8, 0.14 * vol, 0.03); break; }
    // 焙烙の土器が割れる音と短い破裂。鉄砲の連射とは分ける。
    case 'houroku': noise(0.06, 'bandpass', 2300, 1.5, 0.3 * vol); noise(0.32, 'lowpass', 650, 0.8, 0.45 * vol, 0.025); tone('sine', 125, 45, 0.24, 0.25 * vol, 0.025); break;
    // 桶の水を掛けるしぶきに続き、火がしゅっと消える。
    case 'douse': noise(0.45, 'bandpass', 1000, 0.7, 0.22 * vol); noise(0.7, 'highpass', 2400, 0.7, 0.09 * vol, 0.15); break;
    // 刀を抜く鞘走り：鋼が鞘の口を擦る細い音が、高く伸びて止まる
    case 'saya': { if (play('saya', 0.2 * vol, { jit: 0.1 })) break; const f = noise(0.32, 'bandpass', 2600, 3, 0.1 * vol); f.frequency.exponentialRampToValueAtTime(5200, ctx.currentTime + 0.3); tone('sine', 3900, 4100, 0.25, 0.012 * vol, 0.28); break; }
    // 大勢が進んでくる足音：地を踏む鈍い音が重なり、具足がざわめく（遠くの隊の寄せを耳で知る）
    // K749 重さ：大勢の足音は焼いた地鳴り（army）が有ればそれを短く一つ（十四の部品→一つ）
    case 'tramp': if (K749 && play('army', 0.16 * vol, { rate: 1.12 + Math.random() * 0.1, jit: 0.04 })) break; for (let i = 0; i < 10; i++) noise(0.07, 'lowpass', 180 + Math.random() * 140, 0.9, (0.1 + Math.random() * 0.08) * vol, i * 0.09 + Math.random() * 0.05); noise(0.9, 'lowpass', 120, 0.6, 0.12 * vol); for (let i = 0; i < 3; i++) noise(0.03, 'bandpass', 3000 + Math.random() * 1400, 5, 0.02 * vol, 0.1 + i * 0.25); break;
    // 人が地に崩れ落ちる鈍い音と、具足の擦れ
    // 体が地に崩れる音：毎回少し違う（膝から崩れる二段・どさりと一度）。濡れた地面は泥を打つ湿った音、乾いた地面は草と土の擦れ。具足の小札が鳴る数も毎回違う
    // 自分の馬の一完歩：四つの蹄が重く地を打ち、胸に来る低い響き（駆けるほど重い。vol は速さ）
    // 自分の馬の一完歩（足並みに合わせた蹄）：並足＝四拍、速歩＝二拍、駆歩＝三拍、襲歩＝四拍の「パカラッ」。vol は速さ・荒れ具合
    case 'hoofWalk': case 'hoofTrot': case 'hoofCanter': case 'hoofGallop': {
      const wet = (scene.wet || 0) > 0.45, p = 0.92 + Math.random() * 0.16;
      const pat = name === 'hoofWalk' ? [[0, 0.5], [0.26, 0.38], [0.52, 0.5], [0.78, 0.38]]
        : name === 'hoofTrot' ? [[0, 0.7], [0.012, 0.45], [0.19, 0.7], [0.202, 0.45]]
        : name === 'hoofCanter' ? [[0, 0.65], [0.13, 0.7], [0.145, 0.5], [0.29, 0.85]]
        : [[0, 0.7], [0.075, 0.6], [0.16, 0.85], [0.235, 0.95]];
      const heavy = name === 'hoofGallop' ? 1.15 : name === 'hoofCanter' ? 1 : 0.8;
      for (const [t, a] of pat) {
        const d = t + Math.random() * 0.008, g = a * vol * heavy;
        noise(0.05, 'lowpass', (wet ? 240 : 320) * p, 1, 0.34 * g, d);          // 土を打つ鈍い響き
        tone('sine', 115 * p, 52, 0.07, 0.2 * g, d);
        if (wet) noise(0.12, 'bandpass', 800 * p, 1.4, 0.16 * g, d + 0.01);       // 泥を跳ねる
        else { noise(0.022, 'bandpass', (1500 + Math.random() * 500) * p, 2.4, 0.3 * g, d); noise(0.012, 'highpass', 3200, 0.7, 0.07 * g, d + 0.004); }   // 蹄鉄の硬い「かっ」
      }
      break;
    }
    // 馬具の音：鞍と革の軋み・轡と鐙の小さな金物の鳴り（歩みに合わせて、ごく小さく）
    case 'tack': {
      noise(0.09, 'bandpass', 700 + Math.random() * 400, 3, 0.05 * vol);
      for (let i = 0; i < 2; i++) tone('triangle', 2400 + Math.random() * 1400, 2100, 0.07, 0.025 * vol, i * 0.03 + Math.random() * 0.02);
      break;
    }
    case 'hoofBeat': {
      const wet = (scene.wet || 0) > 0.45, p = 0.9 + Math.random() * 0.2;
      for (const [t, a] of [[0, 0.7], [0.06, 0.55], [0.13, 0.9], [0.19, 0.75]]) noise(0.06, 'lowpass', (wet ? 220 : 300) * p, 1, a * 0.22 * vol, t + Math.random() * 0.01);
      tone('sine', 72 * p, 38, 0.22, 0.3 * vol, 0.12);
      if (!wet) noise(0.18, 'bandpass', 1500 * p, 0.8, 0.035 * vol, 0.14);
      break;
    }
    case 'thud': {
      if (play('bodyFall', 0.5 * vol, { rate: 0.82 + Math.random() * 0.1, wet: 0.04 })) break;
      const two = Math.random() < 0.4, wet = (scene.wet || 0) > 0.45, p = 0.85 + Math.random() * 0.3;
      if (two) { noise(0.12, 'lowpass', 300 * p, 0.8, 0.22 * vol); tone('sine', 110 * p, 60, 0.1, 0.1 * vol); }
      const t1 = two ? 0.16 + Math.random() * 0.1 : 0;
      noise(0.22, 'lowpass', 260 * p, 0.8, 0.4 * vol, t1); tone('sine', 90 * p, 45, 0.18, 0.2 * vol, t1);
      if (wet) { const f = noise(0.2, 'bandpass', 900 * p, 2.2, 0.16 * vol, t1 + 0.02); f.frequency.exponentialRampToValueAtTime(420, ctx.currentTime + t1 + 0.2); }
      else noise(0.3, 'bandpass', 1900 * p, 0.9, 0.05 * vol, t1 + 0.03);
      const nk = Math.floor(Math.random() * 5);
      for (let i = 0; i < nk; i++) noise(0.03, 'bandpass', 2600 + Math.random() * 1500, 5, 0.03 * vol, t1 + 0.04 + i * (0.02 + Math.random() * 0.03));
      break;
    }
    // 近い落雷の「バリッ」と裂ける音
    // 耳の横を抜ける弾：鋭い「ぱしっ」という空気の裂ける音と、ひゅんと下がって遠ざかる唸り
    case 'whiz': { if (play('whiz', 0.55 * vol, { jit: 0.1 })) break; noise(0.012, 'highpass', 4200, 0.7, 0.45 * vol); tone('sine', 2400 + Math.random() * 500, 700, 0.22, 0.05 * vol, 0.005); const f = noise(0.2, 'bandpass', 3800, 3, 0.2 * vol, 0.005); if (f.frequency) f.frequency.exponentialRampToValueAtTime(900, ctx.currentTime + 0.2); break; }
    case 'bulletHit':
    case 'bulletArmor': {
      if (play(name, 0.55 * vol, { wet: 0.04, jit: 0.12 })) break;
      const armor = name === 'bulletArmor';
      noise(0.018, 'bandpass', armor ? 2700 : 1400, 0.8, 0.45 * vol);
      tone('sine', 180, 55, 0.12, 0.3 * vol);
      if (armor) tone('triangle', 2300, 1900, 0.24, 0.08 * vol);
      else noise(0.17, 'lowpass', 650, 0.8, 0.2 * vol);
      break;
    }
    case 'crack': noise(0.05, 'highpass', 2200, 0.7, 0.55 * vol); noise(0.35, 'bandpass', 900, 0.8, 0.45 * vol, 0.02); noise(0.5, 'lowpass', 400, 0.6, 0.5 * vol, 0.08); break;
    case 'far': through(1100, () => { if (!play('toki', 0.2 * vol, { rate: 0.85 + Math.random() * 0.08, wet: 0.08 })) crowd('toki', 4, vol * 0.5, 1.3, 0.85); }); break;
    // 城69：遠くの鬨と太鼓（外郭の外・別の曲輪で戦っている気配。軍議・移動中の背景に薄く流す）
    case 'siegeDistant': through(900, () => { crowd('toki', 3, vol * 0.4, 1.1, 0.8); }); drum(0.35 * vol, 0.25, 0.5); break;
    case 'kill': tone('sine', 110, 60, 0.25, 0.25 * vol); noise(0.12, 'lowpass', 600, 1, 0.2 * vol); break;
    case 'clank': if (play('clank', 0.07 * vol, { wet: 0.1 })) break; noise(0.05, 'bandpass', 3200 + Math.random() * 800, 4, 0.05 * vol); break;
    // 581：鬨の声・えいえいおう（数で重ね、遠いほどこもる）
    // 鬨の声：焼いた大軍の声の上に、近くの二、三人の生の声を重ねる
    // 使番一人の「おーい」。大勢の鬨や進退の合図と聞き分ける。
    // 射撃の警告は一人が短く二声。使番の長い一声と聞き分け、危険の枠で鳴らす。
    case 'projectileCall':
      through(muf, () => voice([['o', 0.16, 1.15], ['i', 0.12, 1.05], [null, 0.1], ['o', 0.16, 1.15], ['i', 0.12, 1.05]], { f0: 170, vol: 0.065 * vol, rasp: 0.4 })); break;
    case 'messenger': through(muf, () => voice([['o', 0.32, 1.1], ['i', 0.28, 0.9]], { f0: 155, vol: 0.065 * vol, rasp: 0.4 })); break;
    // 下知と札に結び付く鬨は合図の枠。普段の掛け声の間引きで欠けず、下知が替われば止まる。
    // 城方は低く短い鬨。味方の長く返す鬨と聞き分け、既存の合成と音数の枠を使う。
    case 'sig_enemyToki': through(muf, () => companyCrowd('toki', 3, vol, 0.8, 0.9, false)); break;
    case 'shout': through(muf, () => { if (!play('toki', 0.14 * vol, { rate: 1.06 + Math.random() * 0.06, wet: 0.02 })) crowd('toki', 2, vol * 0.8); }); break;
    // 下知と札を伴う鬨は合図の枠へ。通常の叫びの間引きで消さず、合成済みの声を共用する。
    case 'sig_toki':
    case 'sig_eiei': through(muf, () => commandCrowd(name, vol)); break;
    case 'tokiOrder':
    case 'toki': through(muf, () => { if (!play('toki', 0.2 * vol, { wet: 0.03, jit: 0.1 })) crowd('toki', 3, vol); }); break;
    // 手取川は録音に頼らず「おおー」の鬨を合成する。焼いた一つの音を使い回す。
    case 'tedo_toki': through(muf, () => {
      if (!play('tedo_toki', vol, { wet: 0.03, jit: 0.06 })) tedoToki(vol);
    }); break;
    case 'eiei': through(muf, () => { if (!play('eiei', 0.3 * vol, { wet: 0.03, jit: 0.04 })) crowd('eiei', 6, vol); }); break;
    // 川岸の小組は大軍用の録音に置き換えず、三人までを合成する。
    case 'squadToki': through(muf, () => companyCrowd('toki', 3, vol, 1.6, 1, false)); break;
    // 582：号令の復唱
    case 'fukusho': through(muf, () => crowd('fukusho', 4, vol)); break;
    // 583：うめき声
    case 'umeki': through(Math.min(muf, 1400), () => voice([['u', 0.7, 1], ['o', 0.6, 0.85]], { f0: 90 + Math.random() * 25, vol: 0.03 * vol, rasp: 0.3, trem: 3 })); break;
    // 逃げる兵の短い吸気と呼気。負傷の呻きと分け、兵の声の同時数を共用する。
    // K635③（kaito 11/21 音の要件書「傷：軽 ッ！・中 息が荒く・重 息→うめき」）：兵の傷は声でなく息で（日本語と確かめていない合成の声は使わない 10/23）。
    //   vol 0.5〜2 が傷の深さ。軽＝鋭く吸う一息・中＝吸って吐く・重＝その後に荒い息が三つ
    case 'hurtGasp': through(Math.min(muf, 2200), () => {
      const k = Math.min(1.4, vol);
      noise(0.05, 'highpass', 2600 + Math.random() * 600, 0.8, 0.05 * k);
      if (vol > 0.8) noise(0.2, 'bandpass', 800 + Math.random() * 200, 1.6, 0.05 * k, 0.07);
      if (vol > 1.3) for (let i = 0; i < 3; i++) noise(0.18, 'bandpass', 600 + Math.random() * 150, 2, 0.035, 0.35 + i * (0.28 + Math.random() * 0.1));
    }); break;
    // K635③（要件書「槍衾を構える時は一斉に柄が擦れる＝音で槍が構えられたと分かる」）：木の柄がずれて当たる「コツ・カラ」を人数ぶん少しずつずらし、最後に一斉の「ザッ」
    // K782 受入6（要件書「槍を突いた後、抜く音まである」）：突きの「打ち」の少し後に、穂先が具足と肉を擦って抜ける「ズッ」と柄を引き戻す「コ」
    case 'yariPull': {
      const f = noise(0.13, 'bandpass', 1500 + Math.random() * 300, 1.5, 0.16 * vol, 0.2); f.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + 0.32);
      tone('triangle', 240, 170, 0.05, 0.05 * vol, 0.31);
      break;
    }
    case 'yariBrace': {
      // K749 16-2：槍衾は音の順で分かるように（号令は battle.js が声で）→ ①止まる「ザッ」②穂先を下ろす風③柄の擦れ「カララッ」④石突「ドン」
      if (K749) {
        const k = Math.min(1.2, vol);
        for (let i = 0; i < 4; i++) noise(0.06, 'lowpass', 380 + Math.random() * 160, 0.8, (0.08 + Math.random() * 0.03) * k, 0.3 + Math.random() * 0.09);
        noise(0.3, 'bandpass', 700, 0.7, 0.05 * k, 0.55).frequency?.exponentialRampToValueAtTime?.(280, ctx.currentTime + 0.85);
        const n = Math.round(4 + k * 3);
        for (let i = 0; i < n; i++) { const t0 = 0.78 + Math.random() * 0.32; tone('triangle', 300 + Math.random() * 180, 160 + Math.random() * 40, 0.045, 0.06 * k, t0); if (i % 2 === 0) noise(0.05, 'bandpass', 1800 + Math.random() * 700, 1.2, 0.05 * k, t0 + 0.01); }
        for (let i = 0; i < 2; i++) { const t0 = 1.18 + i * 0.03 + Math.random() * 0.05; tone('sine', 78 + Math.random() * 14, 42, 0.2, 0.12 * k, t0); noise(0.08, 'lowpass', 220, 0.8, 0.08 * k, t0); }
        break;
      }
      const n = Math.round(4 + Math.min(1, vol) * 6);
      for (let i = 0; i < n; i++) {
        const t0 = Math.random() * 0.45;
        tone('triangle', 280 + Math.random() * 160, 170 + Math.random() * 40, 0.05, 0.05 * vol, t0);
        if (i % 2 === 0) noise(0.07, 'bandpass', 1700 + Math.random() * 700, 1.2, 0.045 * vol, t0 + 0.01);
      }
      noise(0.28, 'bandpass', 900, 0.9, 0.09 * vol, 0.42);
      break;
    }
    case 'soldierBreath':
      through(Math.min(muf, 1800), () => {
        noise(0.13, 'bandpass', 1100 + Math.random() * 240, 2.2, 0.025 * vol);
        noise(0.22, 'bandpass', 650 + Math.random() * 180, 1.4, 0.04 * vol, 0.18);
      });
      break;
    // 584：小札の擦れる音（細かい金具と革の音）
    case 'kozane': if (play('kozane', 0.1 * vol)) break; for (let i = 0; i < 5; i++) noise(0.03, 'bandpass', 3000 + Math.random() * 1600, 5, (0.03 + Math.random() * 0.03) * vol, i * 0.022 + Math.random() * 0.01); noise(0.12, 'bandpass', 1200, 1.5, 0.03 * vol); break;
    // 586：合図（遠くの音は army.play の音量で小さくなる）
    case 'kane': kane(vol, 0); break;
    // 寺の梵鐘：低く長く唸る青銅の響き。bellRapid は乱れ打ち（寺が危急を知らせる）
    case 'bell': bonsho(vol, 0); break;
    case 'bellRapid': for (let i = 0; i < 6; i++) bonsho(vol * (0.7 + Math.random() * 0.3), i * (0.55 + Math.random() * 0.25), 2.2); break;
    case 'jindaiko': jindaiko(vol, 0, 'susume'); break;
    case 'sig_susume': signal('susume', 0, vol); break;
    case 'sig_hike': signal('hike', 0, vol); break;
    case 'sig_tomare': signal('tomare', 0, vol); break;
    case 'sig_saika_tomare': signal('saika_tomare', 0, vol); break;
    case 'sig_atsumare': signal('atsumare', 0, vol); break;
    case 'sig_hajime': signal('hajime', 0, vol); break;
    case 'sig_kakari': signal('kakari', 0, vol); break;
    case 'sig_nobiki': signal('nobiki', 0, vol); break;
    case 'sig_saika_nobiki': signal('saika_nobiki', 0, vol); break;
    case 'sig_kakari_taiko': signal('kakari_taiko', 0, vol); break;
    case 'sig_nobiki_taiko': signal('nobiki_taiko', 0, vol); break;
    case 'sig_hora': signal('hora', 0, vol); break;
    case 'sig_atsume': signal('atsume', 0, vol); break;
    // 平蜘蛛の釜と天守が爆ぜる：腹を打つ破裂、裂ける木、崩れ落ちる瓦と梁の轟き
    case 'tenshuBlast': {
      noise(0.08, 'highpass', 1800, 0.7, 0.9 * vol); tone('sine', 70, 28, 1.6, 0.9 * vol);
      const f = noise(3.2, 'lowpass', 900, 0.6, 0.85 * vol, 0.03); f.frequency.exponentialRampToValueAtTime(70, ctx.currentTime + 3.1);
      for (let i = 0; i < 7; i++) noise(0.25, 'bandpass', 700 + Math.random() * 1600, 1.2, (0.25 + Math.random() * 0.2) * vol, 0.4 + i * (0.18 + Math.random() * 0.25));
      noise(2.4, 'lowpass', 260, 0.7, 0.5 * vol, 1.1); break;
    }
    case 'ack': { const f = noise(0.25, 'bandpass', 500, 3, 0.18 * vol); f.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.2); break; }
    case 'heart': tone('sine', 62, 40, 0.14, 0.5 * vol); tone('sine', 58, 38, 0.16, 0.4 * vol, 0.2); break;
    case 'horagai': horagai(vol); break;
    // 読経（11/18 田野の持ち主・journey ⑤「奥から読経の声」）：木魚の乾いた打ちに合わせ、低い男の声で南無阿弥陀仏を六つ唱える（約三秒）
    case 'dokyo': for (let i = 0; i < 6; i++) { const t = i * 0.46, f = i % 3 === 2 ? 112 : 120; tone('triangle', f, f * 0.985, 0.44, 0.05 * vol, t); tone('triangle', f * 0.75, f * 0.74, 0.44, 0.035 * vol, t + 0.02); tone('sine', 640, 560, 0.08, 0.06 * vol, t); noise(0.03, 'bandpass', 900, 4, 0.05 * vol, t); } break;
    // 弦音：離れの瞬間の、高く澄んで短く響く「ぴん」と、弓の胴の小さな鳴り
    case 'string': tone('sine', 1180, 1150, 0.28, 0.05 * vol); tone('sine', 2370, 2330, 0.14, 0.02 * vol); tone('triangle', 330, 300, 0.1, 0.05 * vol); noise(0.03, 'highpass', 3500, 1, 0.06 * vol); break;
    // 刃と刃が打ち合う：鋭い当たりと、鋼の尾を引く響き（倍音はずらして金らしく）
    case 'kin': if (play('kin', 0.22 * vol, { wet: 0.2 })) break; noise(0.03, 'highpass', 4200, 0.8, 0.28 * vol); tone('sine', 2140 + Math.random() * 120, 2120, 0.5, 0.05 * vol); tone('sine', 3460 + Math.random() * 150, 3430, 0.32, 0.035 * vol); tone('sine', 5230, 5200, 0.18, 0.02 * vol); break;
    // 甲冑に弾かれる：小札・鉄の板の乾いた「かっ」と、鎧が擦れる音
    case 'yoroi': if (play('yoroi', 0.24 * vol, { wet: 0.06 })) break; noise(0.04, 'bandpass', 2300 + Math.random() * 600, 3, 0.16 * vol); tone('square', 900 + Math.random() * 200, 700, 0.05, 0.025 * vol); for (let i = 0; i < 3; i++) noise(0.025, 'bandpass', 3200 + Math.random() * 1500, 5, 0.03 * vol, 0.03 + i * 0.02); break;
    // 火蓋を開く金具の短い「かちっ」。構えの予告で火薬を燃やさない。
    case 'gunCover': if (play('gunCover', 0.15 * vol, { jit: 0.1 })) break; noise(0.025, 'highpass', 2400, 1, 0.1 * vol); tone('triangle', 1800, 1250, 0.045, 0.035 * vol); break;
    // 込め矢と筒の擦れ、薬と弾を押し固める小さな木の当たり。一打ちだけで姿に合わせる。
    case 'saika_gun_ram':
    case 'gunRam':
      if (play('gunRam', .12 * vol, { wet: .03, jit: .02 })) break;
      noise(.1, 'bandpass', 850, 1.2, .07 * vol);
      tone('triangle', 420, 270, .07, .035 * vol, .07);
      break;
    // 松明の束への火移し。短い爆ぜと、藁へ燃え広がる息の音（着火時だけ）。
    case 'torchLight':
      noise(0.06, 'highpass', 2300, 0.8, 0.11 * vol);
      noise(0.65, 'bandpass', 850, 0.7, 0.2 * vol, 0.03);
      noise(0.035, 'bandpass', 1700, 1.2, 0.08 * vol, 0.22);
      break;
    // 火皿の口薬が燃える「しゅっ」
    case 'hizara': { const f = noise(0.12, 'bandpass', 2600, 1.2, 0.07 * vol); f.frequency.exponentialRampToValueAtTime(1500, ctx.currentTime + 0.12); break; }
    // 矢が板・柵に刺さる「とすっ」
    case 'thunk': if (play('thunk', 0.3 * vol, { jit: 0.1 })) break; noise(0.06, 'lowpass', 900, 1.5, 0.22 * vol); tone('sine', 240, 150, 0.08, 0.1 * vol); break;
    // K621 P1①② 矢が土に落ちる「トッ・サッ」／手当ての場の布と水（k621_p1.js）
    case 'arrowGround': noise(0.045, 'lowpass', 420, 0.9, 0.2 * vol); noise(0.09, 'highpass', 2600, 0.6, 0.05 * vol, 0.012); break;
    case 'teateNuno': if (play('teateNuno', 0.15 * vol, { jit: 0.1 })) break; noise(0.11, 'bandpass', 2400, 0.8, 0.07 * vol); noise(0.16, 'bandpass', 1500, 0.9, 0.05 * vol, 0.16); break;
    case 'teateMizu': noise(0.3, 'bandpass', 900, 1.4, 0.05 * vol); tone('sine', 900, 480, 0.07, 0.03 * vol, 0.08); tone('sine', 1150, 620, 0.06, 0.022 * vol, 0.24); break;
    case 'knock': if (play('knock', 0.4 * vol, { jit: 0.1 })) break; noise(0.09, 'lowpass', 700, 2, 0.35 * vol); tone('sine', 180, 120, 0.1, 0.2 * vol); break;
    // 城下：犬の吠え声（短く二度）と、夜回りの拍子木（乾いた高い木の音）
    case 'dog': for (const t0 of [0, 0.22]) { tone('sawtooth', 560, 340, 0.1, 0.05 * vol, t0); noise(0.08, 'bandpass', 1100, 2.5, 0.12 * vol, t0); } break;
    case 'hyoshigi': noise(0.04, 'highpass', 2600, 1, 0.3 * vol); tone('triangle', 1850, 1760, 0.12, 0.12 * vol); tone('sine', 920, 900, 0.1, 0.08 * vol); break;
    // 本能寺の前夜の能（honnoji/nou.js）：能管（息の混じる高い笛・ひしぎ）・小鼓の「ぽん」・大鼓の「かん」・掛け声・謡・静かな拍手
    case 'nohFue': { const hi = Math.random() < 0.35; noise(hi ? 0.7 : 1.4, 'bandpass', hi ? 3000 : 2100, 2.2, 0.05 * vol); tone('sine', hi ? 2300 : 1300 + Math.random() * 200, hi ? 2700 : 1500 + Math.random() * 250, hi ? 0.7 : 1.4, 0.035 * vol); tone('sine', hi ? 2350 : 1560, hi ? 2500 : 1620, hi ? 0.5 : 0.9, 0.012 * vol, 0.3); break; }
    case 'kotsuzumi': tone('sine', 420, 330, 0.32, 0.16 * vol); noise(0.03, 'bandpass', 1200, 1.5, 0.08 * vol); break;
    case 'otsuzumi': noise(0.04, 'highpass', 2400, 0.8, 0.28 * vol); tone('triangle', 1250, 950, 0.07, 0.1 * vol); break;
    case 'kakegoe': voice([['o', 0.1, 1], ['o', 0.45, 0.82]], { f0: 140 + Math.random() * 30, vol: 0.026 * vol, rasp: 0.45 }); break;
    case 'utai': voice([['o', 0.7, 1], ['a', 0.55, 0.96], ['o', 0.8, 0.92], ['u', 0.6, 0.9]], { f0: 112, vol: 0.02 * vol, rasp: 0.3 }); break;
    case 'clapSoft': for (let i = 0; i < 6; i++) noise(0.025, 'bandpass', 1400 + Math.random() * 500, 1, 0.07 * vol, i * 0.42 + Math.random() * 0.08); break;
    case 'hover': tone('sine', 900, 880, 0.04, 0.03 * vol); break;
    case 'guard': tone('triangle', 700, 600, 0.1, 0.15 * vol); noise(0.05, 'bandpass', 1800, 3, 0.15 * vol); break;
    case 'neigh': if (!play('neigh', 0.17 * vol, { wet: 0.2, jit: 0.1 })) neigh(vol); break;
    // 敵の鬨の声は敵方で少し違う：今川（駿河）は「えい、とう」と短く切る、斎藤（美濃）・浅井は「おおりゃ」と荒く、一揆・本願寺は「なむあみだぶつ」の唱え
    // 小組の敵襲は大軍用の群声へ渡さず、敵方の三人までの声を合成する。
    case 'squadEnemyShout': through(muf, () => companyCrowd('toki', 3, vol, 1.2, 0.88, false)); break;
    case 'eshoutOrder':
    case 'eshout': through(muf, () => foeShout(vol)); break;
    case 'koto': melody(KOTO, vol, pluck); break;
    case 'flute': melody(FLUTE, vol, flute); break;
    case 'promote': for (let i = 0; i < 3; i++) drum(0.85 * vol, i * 0.28); drum(1.1 * vol, 0.95, 0.4); break;
    // 599：日本地図の知らせ（季節の送り・落城・急使）
    case 'season': kane(0.35 * vol, 0); drum(0.55 * vol, 0.15); break;
    case 'fall': through(1500, () => horagai(0.5 * vol)); tone('sine', 80, 40, 0.8, 0.4 * vol, 0.3); break;
    case 'kyushi': sfx('hooves', 0.6 * vol); drum(0.65 * vol, 1.3); drum(0.65 * vol, 1.55); break;
    // 1/02 kaito2 T8 抜け：呼んでいるのに分岐が無く無音だった五つ（hora 11・volleyFar 7・wind 2・fire 1・otaiko 1 か所。tools/oto_nuke.mjs）。在る音へ繋ぐだけ。?oto0102n=1 で入（既定は切）
    default:
      if (!OTO0102N) break;
      if (name === 'hora') horagai(vol);
      else if (name === 'otaiko') bigDrum(vol);
      else if (name === 'volleyFar') play('volleyFar', 0.5 * vol, { wet: 0.2, jit: 0.06 });
      else if (name === 'fire') eventSound('fireSpread', vol);
      else if (name === 'wind') noise(1.8, 'lowpass', 380, 0.6, 0.12 * vol);
      break;
  }
}

// 討たれる叫びの六通り：[音の並び, 声の高さ, かすれ]
const CRIES = [
  [[['a', 0.28, 0.85]], 150, 0.5],
  [[['a', 0.16, 1.25]], 190, 0.6],
  [[['o', 0.12, 1], ['o', 0.3, 0.8]], 140, 0.5],
  [[['a', 0.45, 0.9], ['a', 0.2, 0.7]], 115, 0.7],
];
let lastCry = -1;
// 前進・発見・退却・停止・大将の討死・槍・射撃の構え・射撃・救援・逃走・押し・門・本陣。
// 今ある母音の合成で、短い言葉の拍を刻む。三人分の間と抑揚をあらかじめ用意する。
const SOLDIER_CALLS = {}, soldierStyles = {};
const SOLDIER_VOICES = [
  { f0: 115, vol: 0.055, rasp: 0.3, fm: 0.9 },
  { f0: 150, vol: 0.055, rasp: 0.48, fm: 1 },
  { f0: 185, vol: 0.055, rasp: 0.66, fm: 1.1 },
];
for (const [key, vowels] of Object.entries({
  advance: 'ae e uue', enemy: 'eia', retreat: 'ie', stop: 'oae', lordFall: 'ooa uaea',
  // 「構え」は頭の拍の後に間を置く。「放て」の短い三拍と分け、予告中に発射の声を出さない。
  spear: 'aio aaeo', gunReady: 'a ae', fire: 'aae', help: 'aueo', flee: 'ieo',
  // 雨中の不発の声も既存の合成を保つ。
  misfire: 'iaaa uea ueu',
  push: 'oe oe', strike: 'ei', gate: 'oo aue', headquarters: 'oi e',
  // 打ち込みの短い息も三人分を焼いて使い回す。号令や敵発見の声とは分ける。
  exert: 'u', cut: 'ea',
})) {
  SOLDIER_CALLS[key] = [0, 1, 2].map((style) => Array.from(vowels, (v, i) =>
    v === ' ' ? [null, 0.12 + style * 0.06] : [v, 0.09 + (i === vowels.length - 1 ? 0.13 : 0) + style * 0.025, 1 + (i % 2 ? -0.1 : 0.12) * (style % 2 ? -1 : 1)]));
  soldierStyles[key] = -1;
  const call = SOLDIER_CALLS[key], dur = call[2].reduce((t, syl) => t + syl[1], 0) + 0.4;
  // 声は一万六千で足りる。一度に一用向きだけ焼き、携帯でも蔵を小さくする。
  RECIPES.push(['soldier_' + key, dur, 3, (style) => voice(call[style], { ...SOLDIER_VOICES[style], bake: true }), { sampleRate: 16000 }]);
  if (key === 'misfire' || key === 'spear')
    RECIPES.push(['okCall_' + key, dur, 3, (style) => voice(call[style], { ...SOLDIER_VOICES[style], bake: true }), { sampleRate: 16000 }]);
}
let lastSoldierStyle = -1;
// ---------------- 581：人の声の合成 ----------------
// 声帯の音（鋸歯）を、口の形の響き（母音の二つの山）に通す
const VOW = { a: [750, 1200], i: [300, 2300], u: [350, 1300], e: [480, 1850], o: [470, 820] };
// syl：[[母音 か null（間）, 長さ, 高さの倍率], …]　o：{ f0, vol, t0, rasp, trem }
function voice(syl, o) {
  if (!o.bake && !room(o.trem ? 5 : 4, o.vol)) return;
  const ac = o.bake ? OC : ctx;
  const t0 = ac.currentTime + (o.t0 || 0);
  const f0 = o.f0, fm = o.fm || 1 + (Math.random() - 0.5) * 0.12;
  const src = ac.createOscillator(); src.type = 'sawtooth'; src.frequency.value = f0;
  const vib = ac.createOscillator(); vib.frequency.value = 4.6 + Math.random() * 2.4;
  const vg = ac.createGain(); vg.gain.value = f0 * (0.015 + Math.random() * 0.02); vib.connect(vg); vg.connect(src.frequency);
  // 揺れのむら：遅い揺らぎを重ね、高さがまっすぐにならないように（機械の声っぽさを消す）
  const jit = ac.createOscillator(); jit.type = 'triangle'; jit.frequency.value = 1.2 + Math.random() * 2.5;
  const jg = ac.createGain(); jg.gain.value = f0 * (0.015 + Math.random() * 0.02); jit.connect(jg); jg.connect(src.frequency);
  const first = VOW[(syl.find((s) => s[0]) || ['a'])[0]];
  const f1 = ac.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 5; f1.frequency.value = first[0] * fm;
  const f2 = ac.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 7; f2.frequency.value = first[1] * fm;
  const g2 = ac.createGain(); g2.gain.value = 0.55;
  // 三つ目の口の響き（声の明るさ・張り）
  const f3 = ac.createBiquadFilter(); f3.type = 'bandpass'; f3.Q.value = 9; f3.frequency.value = 2500 * fm;
  const g3 = ac.createGain(); g3.gain.value = 0.22;
  const env = ac.createGain(); env.gain.value = 0.0001;
  src.connect(f1); src.connect(f2); src.connect(f3); f2.connect(g2); f3.connect(g3);
  f1.connect(env); g2.connect(env); g3.connect(env);
  // 息のかすれ：かすれの指定が無くても、少しの息は必ず混ぜる（生の喉らしく）
  const br = ac.createBufferSource(); br.buffer = noiseBuf;
  const bg = ac.createGain();
  { bg.gain.value = 0.12 + (o.rasp || 0) * 0.6; br.connect(bg); bg.connect(f1); bg.connect(f2); bg.connect(f3); }
  // 震え（うめき）
  let tr = null, tg = null;
  if (o.trem) { tr = ac.createOscillator(); tr.frequency.value = o.trem; tg = ac.createGain(); tg.gain.value = o.vol * 0.4; tr.connect(tg); tg.connect(env.gain); }
  env.connect(o.bake ? OD : dest());
  let t = t0;
  for (const [v, d, p = 1] of syl) {
    if (v) {
      const [a, b] = VOW[v];
      f1.frequency.setTargetAtTime(a * fm, t, 0.03); f2.frequency.setTargetAtTime(b * fm, t, 0.03);
      src.frequency.setTargetAtTime(f0 * p, t, 0.06);
      env.gain.setTargetAtTime(o.vol, t, 0.025);
      env.gain.setTargetAtTime(0.0001, t + d * 0.8, 0.06);
    }
    t += d;
  }
  // 言い終わりは息が抜けて高さが落ちる
  src.frequency.setTargetAtTime(f0 * 0.82, Math.max(t0, t - 0.12), 0.12);
  const end = t + 0.4;
  src.start(t0); vib.start(t0); jit.start(t0); src.stop(end); vib.stop(end); jit.stop(end);
  br.start(t0, Math.random()); br.stop(end);
  if (tr) { tr.start(t0); tr.stop(end); }
  if (o.bake) return;
  mark(end - ac.currentTime, tr ? [src, vib, jit, br, tr] : [src, vib, jit, br],
    tr ? [vg, jg, f1, f2, f3, g2, g3, env, bg, tg] : [vg, jg, f1, f2, f3, g2, g3, env, bg], o.vol);
}
// 大勢の声：一人ずつ高さと出だしをずらして重ね、多い時は群れの息を足す
function companyCrowd(kind, n, vol, len = 1.4, pitch = 1, bakedReply = true) {
  // 通常の群声は止めたまま、人数を確かめた戦固有の合図だけを通す。
  if (!ctx || bakedReply) return;
  // 混んでいる時は声の数を減らす
  n = Math.max(1, Math.min(n, 6, Math.floor((CAP - live()) / 6)));
  const base = 0.045 * vol / Math.sqrt(n);
  const pf = () => (105 + Math.random() * 60) * pitch;
  if (kind === 'eiei') {
    // 大将「えい、えい」→ 皆「おう！」
    voice([['e', 0.3, 1.1], ['i', 0.12, 1.2], [null, 0.28], ['e', 0.3, 1.1], ['i', 0.12, 1.2]], { f0: 165 * pitch, vol: base * 1.8, rasp: 0.4 });
    // 合成済みの群声が鳴れば、それだけで応える。個別の声を重ねて返事を二重にしない。
    // 人数を確かめた合図と、合成済みの音を使えない時は、その人数で群声を作る。
    if (!bakedReply || !play('ou', 0.2 * vol, { t0: 1.25, wet: 0.03, rate: pitch })) {
      for (let i = 0; i < n; i++) voice([['o', 0.5, 1.15], ['u', 0.35, 1]], { f0: pf() * 1.2, vol: base, rasp: 0.5, t0: 1.25 + Math.random() * 0.12 });
    }
    noise(0.9, 'bandpass', 600 * pitch, 1.2, 0.05 * vol * Math.min(1, n / 4), 1.25);
  } else if (kind === 'fukusho') {
    // 号令を受けて、組の者が口々に「おう」「はっ」
    for (let i = 0; i < n; i++) {
      // 「おう」「はっ」「応っ」「しょうち」（短い母音の並びで）。一人ずつ違う返事
      const r = Math.random();
      const s = r < 0.35 ? [['o', 0.28, 1.1], ['u', 0.14, 1]] : r < 0.55 ? [['a', 0.2, 1.15]] : r < 0.75 ? [['o', 0.1, 1.2], ['o', 0.22, 1.05]] : r < 0.9 ? [['o', 0.12, 1], ['o', 0.1, 1.08], ['i', 0.14, 1.12]] : [['e', 0.12, 1.1], ['i', 0.2, 1.2]];
      voice(s, { f0: pf() * 1.1, vol: base * 1.2, rasp: 0.4, t0: 0.12 + i * 0.07 + Math.random() * 0.12 });
    }
  } else {
    // 鬨の声：「おおおー」と上がって下がる大きな声のうねり
    for (let i = 0; i < n; i++) voice([['o', len * 0.55, 1.1], ['o', len * 0.45, 0.92]], { f0: pf() * 1.15, vol: base, rasp: 0.6, t0: Math.random() * 0.2 });
    const f = noise(len + 0.3, 'bandpass', 520 * pitch, 1.3, 0.08 * vol * Math.min(1, n / 4), 0.05);
    f.frequency.exponentialRampToValueAtTime(380 * pitch, ctx.currentTime + len);
  }
}

const CALL_OU = [['o', 1.1, 1], ['o', 0.5, 0.85]];
function crowd(kind, count, vol, t0 = 0) {
  if (!syntheticSound) return;
  // 蔵が焼けるまでは二人だけの「おう」。毎回大勢の声帯を組まない。
  for (let i = 0; i < Math.min(2, count); i++) {
    voice(CALL_OU, { f0: 105 + i * 35, vol: 0.045 * vol, t0: t0 + i * 0.12, rasp: 0.25 });
  }
}
function foeShout(vol) {
  if (!syntheticSound) return;
  if (!play('toki', 0.2 * vol, { rate: 0.88, wet: 0.03, jit: 0.04 })) crowd('toki', 2, vol);
}

// 合図の鬨は録音の有無に左右されず、同じ母音の並びで台詞と札に応える。
const COMMAND_TOKI = [['o', 1.8, 1], ['o', 0.5, 0.85]];
const COMMAND_EIEI = [['e', 0.25, 1], ['i', 0.18, 1.08], [null, 0.3],
  ['e', 0.25, 1], ['i', 0.18, 1.08], [null, 0.3], ['o', 0.6, 1.1], ['u', 0.35, 0.9]];
function commandCrowd(kind, vol, baking = false) {
  if (!baking && play(kind, 0.25 * vol, { wet: 0.03, jit: 0.03 })) return;
  const syllables = kind === 'sig_eiei' ? COMMAND_EIEI : COMMAND_TOKI;
  // 焼ける前も三人・十二音源まで。焼いた後は一音源で群声を鳴らす。
  const count = baking ? 6 : 3;
  for (let i = 0; i < count; i++) voice(syllables, {
    f0: 105 + i * 13, vol: 0.035 * vol, t0: i * 0.035, rasp: 0.35, bake: baking,
  });
}
// 手取川の鬨は短い「おおー」を二人ずらす。合図の後だけ鳴り、毎コマは作らない。
const TEDO_TOKI = [['o', 0.35, 0.9], ['o', 0.85, 1.08], ['o', 0.35, 0.85]];
function tedoToki(vol, bake = false) {
  for (let i = 0; i < 2; i++) voice(TEDO_TOKI, {
    f0: 115 + i * 32, fm: 0.94 + i * 0.1, vol: 0.065 * vol,
    rasp: 0.35, t0: i * 0.14, bake,
  });
}
RECIPES.push(['tedo_toki', 2.2, 1, () => tedoToki(1, true), { sampleRate: 16000 }]);


// ---------------- 586：合図 ----------------
// 陣鉦：金物の響き（倍音が整数倍でない）
function kane(vol, t0) {
  if (!ctx) return;
  // 志賀の退きは法螺・太鼓に続けて鉦四つを予約する。
  // 一打五音源のままでは計三十音源となり、二十四の上限で後半が欠ける。
  // 倍音と打撃を一枚に合成して使い回す。初回だけ作り、一打一音源にする。
  if (!has('jinKane')) {
    const rate = 16000, buffer = ctx.createBuffer(1, Math.ceil(rate * 1.62), rate);
    const data = buffer.getChannelData(0);
    for (const [ratio, amp, dur] of [[1, 1, 1.6], [2.76, 0.5, 1], [5.4, 0.3, 0.6], [8.9, 0.15, 0.35]]) {
      const level = 0.06 * amp, decay = Math.log(level / 0.0001);
      for (let i = 0; i < Math.ceil(rate * dur); i++) {
        const t = i / rate, attack = Math.min(1, t / 0.003);
        const phase = 2 * Math.PI * ratio * (620 * t - 4 * t * t / dur);
        data[i] += Math.sin(phase) * level * attack * Math.exp(-decay * t / dur);
      }
    }
    // 金物を叩いた瞬間の、短い高い雑音も同じ音源へ重ねる。
    let previous = 0;
    for (let i = 0; i < rate * 0.03; i++) {
      const white = Math.random() * 2 - 1, t = i / rate;
      data[i] += (white - previous) * 0.04 * Math.min(1, t / 0.001) * Math.exp(-7 * t / 0.03);
      previous = white;
    }
    BANK.jinKane = [buffer];
  }
  play('jinKane', vol, { t0, jit: 0 });
}
function bonsho(vol, t0, len = 6) {
  if (play('bonsho', (len < 6 ? 0.18 : 0.26) * vol, { t0, wet: 0.35, jit: 0.02 })) return;
  for (const [f, a, d] of [[82, 1, 1], [165, 0.55, 0.8], [221, 0.35, 0.6], [311, 0.25, 0.45], [452, 0.12, 0.3]]) tone('sine', f, f * 0.995, len * d, 0.09 * a * vol, t0);
  noise(0.05, 'lowpass', 700, 1, 0.12 * vol, t0);
}
// 大太鼓の一打ち（焼けていなければ太鼓で代える）
function bigDrum(vol, t0 = 0, wet = 0.35) { if (eveHush) { eveStat.blocked++; return; } if (!play('otaiko', 0.95 * vol, { t0, wet, jit: 0.03 })) drum(vol * 1.1, t0, wet); }
// 総懸かり：大太鼓が間を詰めながら連打へ移る（ドン……ドン…ドン・ドン・ドドドド）
function kakariDrum(vol, t0) {
  let t = 0, gap = 0.62;
  for (let i = 0; i < 22; i++) { bigDrum((0.7 + Math.min(0.35, i * 0.02)) * vol * (i % 2 ? 0.82 : 1), t0 + t); t += gap; gap = Math.max(0.15, gap * 0.88); }
  bigDrum(1.15 * vol, t0 + t + 0.1);
}
// 包囲の太鼓（K406「太鼓がどんどん鳴り出し、一気に迫って囲まれたと分かる」）：あちこちの太鼓が小さく遅れて重なり始め、
//   間を詰めて大きくなる（大太鼓と小太鼓を交互に、少しずらして四方から打つように聞かせる）。終わりに法螺貝を二つ重ねる
function kakomiDrum(vol, t0, dur) {
  let t = 0, gap = 1.25, i = 0;
  while (t < dur && i < 40) {
    const k = t / dur, v = vol * (0.22 + 0.78 * k * k);
    if (i % 3 === 1) drum(v * 0.75, t0 + t + 0.11, 0.5); else bigDrum(v * (i % 2 ? 0.85 : 1), t0 + t, 0.45);
    t += gap; gap = Math.max(0.14, gap * 0.84); i++;
  }
  horagai(vol, t0 + dur); horagai(vol * 0.8, t0 + dur + 0.7);
  for (let j = 0; j < 6; j++) bigDrum(vol * (1 - j * 0.06), t0 + dur + 0.2 + j * 0.16);
}
// 退き太鼓：間を大きく空けた二つ打ちを三度（ドン、ドン……）。早打ちの進み太鼓と取り違えない
function nobikiDrum(vol, t0, pairs = 3) { for (let i = 0; i < pairs; i++) { bigDrum(0.85 * vol, t0 + i * 1.9); bigDrum(0.6 * vol, t0 + i * 1.9 + 0.55); } }
// 退きの法螺：長く低く吹き下ろす（音の高さを下げ、尾を引く）
function hikiHora(vol, t0) { horagai(vol, t0, true); }
function jindaiko(vol, t0, kind) {
  // 進め：ドン・ドン・ドドン を二度。集まれ：ゆっくり三つ
  const pat = kind === 'susume' ? [0, 0.5, 0.9, 1.05, 1.8, 2.3, 2.7, 2.85] : [0, 1.1, 2.2];
  for (const b of pat) drum((b % 1 > 0.5 && kind === 'susume' ? 0.7 : 0.85) * vol, t0 + b);
}
// 戦固有の下知が変わった時だけ呼ぶ。前の太鼓の予約音を消し、新しい合図へ譲る。
// 出口は尾音が終わるまで保持し、鳴り待ちの音源へ別の音をつながない。
export function replaceSignal(stopToki = false) {
  if (ctx) {
    const now = ctx.currentTime;
    for (const slot of mixSlots) {
      // 止まれ・退けへ切り替わったら、すでに鳴り始めた突撃の鬨も収める。
      if (slot.until <= now || !(slot.name.startsWith('sig_') || stopToki && slot.name === 'toki')) continue;
      slot.muted = true;
      for (const node of [slot.node, slot.wet]) if (node) {
        node.gain.cancelScheduledValues(now);
        node.gain.setTargetAtTime(0, now, 0.03);
      }
      slot.name = '';
    }
  }
  // 同じ「止まれ」でも、次の持ち場の新しい命令は間引かない。
  for (const name of COMMAND_SOUNDS) if (name.startsWith('sig_')) {
    delete soundTimes[name]; delete requestTimes[name]; delete soundRuns[name];
  }
  if (stopToki) { delete soundTimes.toki; delete requestTimes.toki; delete soundRuns.toki; }
}

// kind：'susume'（進め＝太鼓の早打ちと法螺貝）・'hike'（退け＝鉦の乱打）・'atsumare'（集まれ＝法螺貝の長い二声）・'hajime'（始め＝法螺貝と太鼓三つ）
// 'tomare'（止まれ＝間を空けた鉦二つ。退けの乱打と区別する）
// dist：その合図の出どころまでの遠さ（m）。遠いほど遅れて、小さく、こもる
// drumDelay：総懸かりの太鼓を鳴らすまでの秒数。法螺を聞いてから動く戦では待ちを長くする。
// listenSeconds：札の下知と組の返事を聞く時間。遠音の経路の遅れも呼び側で含める。
export function signal(kind, dist = 0, vol = 1, drumDelay = 1.2, listenSeconds = 0) {
  if (eveHush) { eveStat.blocked++; return; }
  if (!mixCurrent && !admitSound('sig_' + kind, vol)) return;
  if (!ctx || audioDucked || document.hidden || ctx.state !== 'running' || vol < 0.02) return;
  const d = Math.max(0, dist);
  const dl = curD > 0 ? 0 : d / 343, v = vol / (1 + d / 80);
  // 稲葉山の札は早打ち・退き太鼓の余韻まで十秒伝える。
  // 合図の途中で環境音と曲を戻さず、最後の太鼓・鉦まで聞き分けられるようにする。
  const seconds = kind === 'kakomi' ? drumDelay + 5 : kind === 'kakari' || kind === 'nobiki' || kind === 'kakari_taiko' ? 10 : 7;
  const emit = () => {
    focusMix('command', Math.max(Math.max(MIX.command.seconds, seconds) + dl + curLag, listenSeconds));
    through(Math.max(700, 7000 / (1 + d / 60)), () => {
      if (kind === 'susume') { horagai(v * 0.8, dl); jindaiko(v, dl + 0.3, 'susume'); }
      else if (kind === 'kakari') { horagai(v * 0.9, dl); kakariDrum(v, dl + drumDelay); }
      // 雑賀の引き退きは、下知と札どおり法螺と退き太鼓だけ。停止に使う鉦を混ぜない。
      // 東岸で五秒整列すると停止へ移る。二つ打ちを二度、法螺と重ねて
      // 五秒以内に収め、次の鉦の下で退き太鼓が打ち続けないようにする。
      else if (kind === 'saika_nobiki') { hikiHora(v, dl); nobikiDrum(v, dl + 0.2, 2); }
      else if (kind === 'nobiki') { hikiHora(v, dl); nobikiDrum(v, dl + 1.6); hikiHora(v * 0.8, dl + 4.4); for (let i = 0; i < 4; i++) kane(v * 0.6, dl + 6.6 + i * 0.3); }
      // 手取川の札に合わせた太鼓だけの合図。既存の合成した大太鼓を使い回す。
      // 突撃の八秒後の鬨と、退いた先の八秒後の鉦までに打ち終える。
      else if (kind === 'kakari_taiko') kakariDrum(v, dl);
      // P3 包囲の合図（K406・encircle_signal.js）：遠い太鼓がぽつぽつ鳴り出し、間を詰め大きくなって、最後に法螺貝の二声。drumDelay が鳴り出しから法螺までの秒
      else if (kind === 'kakomi') kakomiDrum(v, dl, Math.max(2, drumDelay));
      else if (kind === 'nobiki_taiko') nobikiDrum(v, dl);
      else if (kind === 'hike') { for (let i = 0; i < 9; i++) kane(v, dl + i * 0.26 + (i % 3 === 2 ? 0.2 : 0)); }
      else if (kind === 'tomare' || kind === 'saika_tomare') { kane(v, dl); kane(v, dl + 0.55); }
      else if (kind === 'atsumare') { horagai(v, dl); horagai(v, dl + 3.0); }
      // 隊の合図（kaito 11/1）：法螺貝＝進め・陣太鼓＝退け・鉦＝集まれ。字を出さず、音だけで聞き分ける。
      else if (kind === 'hora') { horagai(v, dl); horagai(v * 0.85, dl + 2.6); }
      else if (kind === 'atsume') { for (let i = 0; i < 6; i++) kane(v * (i % 2 ? 0.75 : 0.95), dl + i * 0.62); }
      else { horagai(v, dl); jindaiko(v, dl + 2.4, 'atsumare'); }
    }, seconds + dl);
  };
  // sfx から来た合図はすでに一回分として数えている。直接の合図にも同じ間隔を当てる。
  if (mixCurrent) emit(); else limitedSound('sig_' + kind, emit);
}

// 尺八のような息の長い音
function breath(freq, vol) {
  if (full(vol)) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator(); o.type = 'sine';
  o.frequency.setValueAtTime(freq * 0.97, t); o.frequency.linearRampToValueAtTime(freq, t + 0.6);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.8); g.gain.setValueAtTime(vol, t + 2.2); g.gain.exponentialRampToValueAtTime(0.0005, t + 3.4);
  o.connect(g); g.connect(dest());
  o.start(t); o.stop(t + 3.5);
  mark(3.5, [o], [g], vol);
  noise(3, 'bandpass', freq * 3, 4, vol * 0.25);
}

// ---------------- 589：城下の楽の音と市の声 ----------------
let market = null;
// season：'春'|'夏'|'秋'|'冬'（渡さなければ前の季節のまま。はじめは春）
export function townMusic(on, season, inTown = on) {
  if (townTimer) { clearInterval(townTimer); townTimer = null; }
  if (ctx && !!market !== !!inTown) marketOn(inTown);
  if (season) townSeason = season;
  if (on) playMusic('town', { season: townSeason });
  else if (musicNow() === 'town' || musicNow() === 'honjin') stopMusic(2.5);
}
let townSeason = '春';
// 11/17 K170（kaito「GTA 並みに」）：町の音は、自分の周りの人の多さ・市の近さで大きさと呼び込みの数が変わる（town_crowd.js が 0〜1 で渡す）。
//   前は町のどこに居ても同じざわめきで、人込みに入っても静かな路地でも変わらなかった
let marketK = 0.5;
export function townNear(k) { marketK = Math.max(0, Math.min(1, k)); }
function marketOn(on) {
  if (market) { clearInterval(market.timer); market.node.g.gain.setTargetAtTime(0, ctx.currentTime, 0.4); const m = market; setTimeout(() => { try { m.node.src.stop(); } catch (e) { /* 止まっている */ } }, 2000); market = null; }
  if (!on || !ctx) return;
  // 遠いざわめき（人の声の高さの帯を、ゆっくり揺らす）
  const node = loop(650, 'bandpass', 1.4);
  node.g.gain.setTargetAtTime(0.035, ctx.currentTime, 1.5);
  let k = 0;
  const tick = () => {
    if (audioDucked || document.hidden || ctx.state !== 'running') return;
    k++;
    const now = ctx.currentTime;
    node.g.gain.setTargetAtTime((0.02 + Math.random() * 0.03) * (0.35 + marketK * 1.1), now, 1.2);
    node.f.frequency.setTargetAtTime(550 + Math.random() * 250, now, 1.5);
    onBus(ambBus, () => withPanAmb((Math.random() - 0.5) * 1.4, () => {
      const r = Math.random();
      // 人込みでは呼び込みが多く近い、静かな路地では下駄の音と遠い物音だけ
      if (r < 0.15 + marketK * 0.4) {
        // 呼び込み「いらっしゃい」「やすいよ」
        const calls = [[['i', 0.12, 1.1], ['a', 0.22, 1.25], ['a', 0.14, 1.1], ['i', 0.3, 0.95]], [['a', 0.16, 1.2], ['u', 0.12, 1.1], ['i', 0.14, 1.15], ['o', 0.4, 0.95]]];
        through(1800, () => voice(calls[Math.floor(Math.random() * 2)], { f0: 150 + Math.random() * 60, vol: 0.008 + marketK * 0.012, rasp: 0.2 }));
      } else if (r < 0.7) {
        // 下駄の音が通り過ぎる
        for (let i = 0; i < 6; i++) { const t0 = i * 0.32 + Math.random() * 0.03; noise(0.03, 'bandpass', 1500 + (i % 2) * 300, 3, 0.03, t0); tone('sine', 520 + (i % 2) * 60, 480, 0.04, 0.012, t0); }
      } else if (r < 0.8 && k % 4 === 0) {
        // 遠い寺の鐘
        for (const [f, a, d] of [[110, 1, 6], [236, 0.5, 4], [382, 0.25, 3]]) tone('sine', f, f * 0.995, d, 0.03 * a);
      } else {
        // 荷車のきしみ・木を打つ音
        for (let i = 0; i < 3; i++) noise(0.12, 'bandpass', 700 + Math.random() * 300, 6, 0.02, i * 0.4);
      }
    }));
  };
  market = { node, timer: setInterval(tick, 2600) };
}
function withPanAmb(pan, fn) {
  if (!ctx.createStereoPanner) { fn(); return; }
  const slot = spatialSlot('ambient'); if (!slot) return;
  const p = slot.pan || (slot.pan = ctx.createStereoPanner());
  p.pan.value = pan; p.connect(busOverride || ambBus); slot.nodes.push(p); slot.connected = true;
  const prev = out, end = spatialUntil; out = p; spatialUntil = ctx.currentTime;
  try { fn(); } finally {
    out = prev; slot.until = Math.max(ctx.currentTime + 0.1, spatialUntil + curLag + 0.15);
    spatialUntil = Math.max(end, spatialUntil); slot.busy = false; spatialCleanupLater(slot);
  }
}

// 585：馬の嘶き。震えながら高く上がり、段々に下がって鼻を鳴らす
function neigh(vol) {
  if (!room(3, vol)) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator(); o.type = 'sawtooth';
  o.frequency.setValueAtTime(520, t);
  o.frequency.linearRampToValueAtTime(1150, t + 0.18);
  o.frequency.linearRampToValueAtTime(980, t + 0.45);
  o.frequency.linearRampToValueAtTime(760, t + 0.8);
  o.frequency.linearRampToValueAtTime(430, t + 1.15);
  const lfo = ctx.createOscillator(); lfo.frequency.setValueAtTime(26, t); lfo.frequency.linearRampToValueAtTime(12, t + 1.1);
  const lg = ctx.createGain(); lg.gain.setValueAtTime(90, t); lg.gain.linearRampToValueAtTime(40, t + 1.1); lfo.connect(lg); lg.connect(o.frequency);
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 1.6;
  const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 2900; f2.Q.value = 3;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07 * vol, t + 0.06); g.gain.setValueAtTime(0.06 * vol, t + 0.7); g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
  const g2 = ctx.createGain(); g2.gain.value = 0.4;
  o.connect(f); o.connect(f2); f2.connect(g2); f.connect(g); g2.connect(g); g.connect(dest());
  o.start(t); lfo.start(t); o.stop(t + 1.25); lfo.stop(t + 1.25);
  mark(1.3, [o, lfo], [lg, f, f2, g, g2], vol);
  noise(0.2, 'bandpass', 650, 1.2, 0.08 * vol, 1.2);
}

// 琴（撥弦）と笛の短い旋律。音階は都節（みやこぶし）音階
const KOTO = [[0, 293.7], [0.28, 311.1], [0.56, 392], [0.84, 440], [1.4, 466.2], [1.68, 440], [2.1, 392], [2.8, 293.7]];
const FLUTE = [[0, 587.3], [0.45, 622.3], [0.9, 784], [1.6, 880], [2.4, 784]];
function melody(notes, vol, voiceFn) { for (const [t, f] of notes) voiceFn(f, t, vol); }
function pluck(freq, t0, vol) {
  if (!room(2, vol)) return;
  const t = ctx.currentTime + t0;
  const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = freq;
  const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * 2.01;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09 * vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0008, t + 1.3);
  const g2 = ctx.createGain(); g2.gain.value = 0.3;
  o.connect(g); o2.connect(g2); g2.connect(g); g.connect(dest());
  o.start(t); o2.start(t); o.stop(t + 1.4); o2.stop(t + 1.4);
  mark(t0 + 1.4, [o, o2], [g, g2], vol);
}
function flute(freq, t0, vol) {
  if (!room(3, vol)) return;
  const t = ctx.currentTime + t0;
  const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(freq * 0.98, t); o.frequency.linearRampToValueAtTime(freq, t + 0.12);
  const lfo = ctx.createOscillator(); lfo.frequency.value = 5; const lg = ctx.createGain(); lg.gain.value = freq * 0.006; lfo.connect(lg); lg.connect(o.frequency);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05 * vol, t + 0.1); g.gain.setValueAtTime(0.05 * vol, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.8);
  noise(0.7, 'bandpass', freq * 2, 3, 0.01 * vol, t0);
  o.connect(g); g.connect(dest());
  o.start(t); lfo.start(t); o.stop(t + 0.85); lfo.stop(t + 0.85);
  mark(t0 + 0.85, [o, lfo], [lg, g], vol);
}

function horagai(vol, t0 = 0, falling = false) {
  // 志賀の退きは、開戦の音を遅く再生せず、低く吹き下ろす別の合成にする。
  // 同じ長さ・音源数で、二声と退き太鼓・鉦、台詞と札の間を保つ。
  if (!falling && play('hora', 0.26 * vol, { t0, wet: 0.45, jit: 0.03, to: dest() })) return;
  if (!room(2, vol)) return;
  const t = ctx.currentTime + t0;
  const o = ctx.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(falling ? 164 : 150, t);
  o.frequency.linearRampToValueAtTime(falling ? 154 : 196, t + 0.35);
  o.frequency.linearRampToValueAtTime(falling ? 132 : 196, t + 1.6);
  o.frequency.linearRampToValueAtTime(falling ? 110 : 174, t + 2.4);
  const lfo = ctx.createOscillator(); lfo.frequency.value = 5.5;
  const lg = ctx.createGain(); lg.gain.value = falling ? 1.5 : 3;
  lfo.connect(lg); lg.connect(o.frequency);
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 850; f.Q.value = 2;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.22 * vol, t + 0.3);
  g.gain.setValueAtTime(0.22 * vol, t + 1.9);
  g.gain.exponentialRampToValueAtTime(0.001, t + 2.6);
  o.connect(f); f.connect(g); g.connect(dest());
  o.start(t); lfo.start(t); o.stop(t + 2.7); lfo.stop(t + 2.7);
  mark(t0 + 2.7, [o, lfo], [lg, f, g], vol);
}

// 環境の繰り返し音を本物の録音に差し替える。合成の雑音（同じ出口の音量）と同じ強さになる倍率を掛ける
// 合成の雑音と録音の強さの比を 0.8 乗した倍率（10/27 に測った）
const LOOP_LEVEL = { rain: 2.84, rainHeavy: 0.88, wind: 2.93, river: 2.74, fireRoar: 0.55, fire: 1.5 };
function realLoop(n, key, freq) {
  if (!n) return;
  // 前の場面の録音ループも、切り替え時に一度だけ元の合成雑音へ戻す。
  if (syntheticSound) {
    if (!n.real) return;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    s.connect(n.f); s.start();
    n.src.onended = null; n.src.stop(); n.src.disconnect(); n.src = s;
    n.f.type = n.type; n.f.Q.value = n.q; n.f.frequency.value = n.freq;
    n.realGain?.disconnect(); n.realGain = null;
    n.real = false; n.baked = false;
    s.onended = () => { s.disconnect(); n.f.disconnect(); n.g.disconnect(); };
    return;
  }
  if (n.real) return;
  if (!REAL[key]) { needReal(key); return; }
  const s = ctx.createBufferSource(); s.buffer = REAL[key][0]; s.loop = true;
  const g = ctx.createGain(); g.gain.value = LOOP_LEVEL[key];
  s.connect(g); g.connect(n.f); s.start(0, Math.random() * s.buffer.duration);
  n.realGain = g;
  n.src.onended = null; // 古い音源の停止で、使い回す濾波器と音量を切らない。
  try { n.src.stop(); } catch (e) { /* もう止まっている */ }
  n.src.disconnect(); n.src = s;
  n.f.type = 'lowpass'; n.f.Q.value = 0.5; n.f.frequency.value = freq;
  n.real = true; n.baked = true;
}
function loop(freq, type, q) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.value = 0;
  src.connect(f); f.connect(g); g.connect(ambBus || master);
  src.onended = () => { src.disconnect(); f.disconnect(); g.disconnect(); };
  src.start();
  return { src, g, f, freq, type, q };
}

export function setRain(level) {
  if (!ctx) return;
  if (!rainNode) rainNode = loop(2600, 'bandpass', 0.4);
  realLoop(rainNode, 'rain', 9000);
  rainNode.g.gain.setTargetAtTime(0.28 * level, ctx.currentTime, 0.8);
  // 豪雨は低い唸り（地面と木々を叩く轟き）が重なり、雨音の山も下がって太くなる
  if (level > 0.35 || rainLow) {
    if (!rainLow) rainLow = loop(420, 'lowpass', 0.6);
    realLoop(rainLow, 'rainHeavy', 6000);
    rainLow.g.gain.setTargetAtTime(0.2 * Math.max(0, level - 0.35), ctx.currentTime, 1.2);
    if (!rainNode.real) rainNode.f.frequency.setTargetAtTime(2600 - Math.max(0, level - 0.5) * 1400, ctx.currentTime, 1.5);
  }
  scene.rainLv = level;
}

// P1 戦の音の層（11/20）：battle_sound.js が半秒ごとに渡す、遠く（25〜420m）の本物の戦。
//   打ち合う兵の数とその向き・距離、遠目の合戦（addClash）、撃った鉄砲の数（八秒で薄れる）とその向き。
//   遠くの鬨・太鼓・打ち合い・一斉射は、これがある時だけ、その向きから、距離に応じてこもらせて鳴らす（出どころの無い太鼓を鳴らさない）。
const farReal = { fight: 0, dx: 0, dz: 0, dist: 0, clash: 0, clashDist: 0, clashDx: 0, clashDz: 0, guns: 0, gunDx: 0, gunDz: 0, gunDist: 0 };
export function setFarBattle(r) { Object.assign(farReal, r); }
// ---------------- K749（kaito 12/05 音の要件書 docs/kaito_sound_1205.md）：戦線ごとの遠い音・鬨の場面・曲の下げ ----------------
// ?k749=0 で前の鳴り方へ戻る（sound_front.js も何もしない）。
const K749 = typeof location === 'undefined' || !/[?&]k749=0(&|$)/.test(location.search);
export const k749On = () => K749;
// 確かめの録音（k749_sound_rec.js）だけが使う：音の最後の出口（遊びでは呼ばない）
export function audioOut() { return comp; }
export const k749Stat = { front: null, toki: { pass: 0, block: 0 }, far: {}, rankDrop: 0 };
// 鬨の場面（9章）：突撃の始まり・最初の接敵・敵の一線の崩れ・門の破れ・新手・下知への応え・勝ち鬨の間だけ鬨を許す
let tokiOkUntil = -1e9;
export function tokiMoment(sec = 6) { tokiOkUntil = Math.max(tokiOkUntil, performance.now() + sec * 1000); }
const TOKI_NAMES = /^(toki|far|ou|squadToki|tedo_toki|okToki|squadEnemyShout)$/;
function tokiOk() { return !K749 || performance.now() < tokiOkUntil; }
export function tokiAllowed() { const ok = tokiOk(); k749Stat.toki[ok ? 'pass' : 'block']++; return ok; }
// 下知（合図・突撃の号令・法螺）への応えの鬨は許す
const TOKI_CUE = /^(sig_|tokiOrder$|eshoutOrder$|horagai$|kaburaya$|reinforcement$|gateBreak$|commanderKilled$)/;
// 戦線の遠い音（21章）：dx・dz は聞き手からの向き、d は距離。鳴らした長さ（秒）を返す（鳴らさなければ 0）。
//   clash＝こもった打ち合い／roar＝遠い怒号（言葉にならない「オオオ…」）／panic＝崩れの乱れた叫び／tramp＝寄せる大勢の足／flee＝逃げる足／toki＝前列→後列へ広がる鬨
export function frontSound(kind, dx, dz, d, k = 1) {
  if (!ctx || !K749 || quiet || audioDucked || ctx.state !== 'running') return 0;
  if (kind === 'toki' && !tokiOk()) { k749Stat.toki.block++; return 0; }
  // 24-8：城内・本能寺の室内では大軍の怒号・足の地鳴りを使わない（打ち合いだけ壁越しに）
  if (soundInterior && kind !== 'clash') return 0;
  const pan = farPan(dx, dz), gain = farGain(d) * Math.max(0, Math.min(1.2, k)), cut = farMuffle(d);
  // 30m より先は言葉を聞かせない（22・32章）：声の層はさらに低くこもらせる
  const vcut = Math.min(cut, Math.max(260, 700 - d * 1.2));
  let dur = 0;
  onBus(ambBus, () => withPanAmb(pan, () => {
    if (kind === 'clash') through(cut, () => { const n = 2 + (Math.random() * 2 | 0); for (let i = 0; i < n; i++) play(Math.random() < 0.5 ? 'shaftContact' : 'clash', 0.09 * gain, { t0: i * (0.12 + Math.random() * 0.25), wet: 0.1, jit: 0.15 }); dur = 1.2; }, 3);
    else if (kind === 'roar') through(vcut, () => { if (play('ou', 0.16 * gain, { rate: 0.74 + Math.random() * 0.1, wet: 0.12 })) dur = 1.8; }, 4);
    else if (kind === 'panic') through(Math.min(1400, vcut * 1.6), () => { for (let i = 0; i < 2; i++) if (play('ou', 0.1 * gain, { t0: i * (0.25 + Math.random() * 0.4), rate: 1.12 + Math.random() * 0.2, wet: 0.06 })) dur = 1.5; play('army', 0.18 * gain, { rate: 1.15, jit: 0.05 }); }, 4);
    else if (kind === 'tramp' || kind === 'flee') through(kind === 'flee' ? Math.min(700, cut) : Math.min(500, cut), () => { if (play('army', (kind === 'flee' ? 0.3 : 0.24) * gain, { rate: kind === 'flee' ? 1.2 : 0.92, jit: 0.04 })) dur = 3.5; }, 5);
    else if (kind === 'toki') through(vcut * 1.5, () => {
      // 9章：全員を同時にしない。前列→中列→後列へ 0.1〜0.8秒ずつずらし、後ろほど小さく遠く
      const lag1 = 0.1 + Math.random() * 0.3, lag2 = lag1 + 0.15 + Math.random() * 0.35;
      if (play('toki', 0.16 * gain, { rate: 0.96 + Math.random() * 0.06, wet: 0.1 })) { play('toki', 0.11 * gain, { t0: lag1, rate: 0.93 + Math.random() * 0.05, wet: 0.14 }); play('ou', 0.08 * gain, { t0: lag2, rate: 0.88 + Math.random() * 0.05, wet: 0.18 }); dur = 3.5; k749Stat.toki.pass++; }
    }, 5);
  }));
  if (dur) { k749Stat.far[kind] = (k749Stat.far[kind] || 0) + 1; if (soundObserver) soundObserver('frontFar:' + kind, gain); tallySound('frontFar:' + kind); }
  return dur;
}
// 曲を一時下げる（25・26章）。k は倍率（0.1 でほぼ止める）。重なれば深い方・長い方
export function musicDip(k, sec) { if (!K749) return; pump([[musicDuck, k]], sec); if (soundObserver) soundObserver('musicDip:' + k, k); }
let farHeading = 0;
function farPan(dx, dz) { const d = Math.hypot(dx, dz) || 1; return Math.max(-0.95, Math.min(0.95, (-dx * Math.cos(farHeading) + dz * Math.sin(farHeading)) / d)); }
const farMuffle = (d) => Math.max(300, 1800 - d * 3.5);
const farGain = (d) => Math.max(0.2, 1 - d / 500);
function realBattleNow() { return nearbySound.fighting > 1 || farReal.fight > 2 || !!farReal.clash || (scene.approach || 0) > 0.12; }
// 鳴った音の数え（確かめ用・sound_census.mjs）。空の太鼓＝本物の戦が近くにも遠くにも無い時の陣の太鼓（下知の太鼓は除く）。
const EMPTY_DRUMS = new Set(['farDrum', 'otaiko', 'jindaiko']);
const tally = { names: {}, total: 0, emptyDrum: 0 };
export function soundTally(reset) { if (reset) { tally.names = {}; tally.total = 0; tally.emptyDrum = 0; } return tally; }
// 軍の出口（army.play）から位置つきで来る太鼓は、迫る備・寄せの波など目に見える隊が打つ物なので空に数えない。
let sourcedDrum = false;
export function markSourcedDrum() { sourcedDrum = true; }
function tallySound(name, sourced = false) { tally.names[name] = (tally.names[name] || 0) + 1; tally.total++; if (EMPTY_DRUMS.has(name) && !sourced && !realBattleNow()) tally.emptyDrum++; }
export function setCrowd(level) {
  if (!ctx) return;
  // 声に見立てた雑音のループは作らず、戦の強さだけを楽へ渡す。
  crowdLv = level;
  setMusicIntensity(Math.max(level, heatLv));
}
let heatLv = 0;
let crowdLv = 0, farTokiT = 6, farWarT = 12;
// ざわめきの繰り返し音を、焼いた合戦の声（二通りを左右に分け、速さを少しずらして重ねる）に差し替える
// 焼いた喚声の繰り返しと遠くの鬨は、戦の中で曲のように聞こえたので止める（kaito 9/30「変な BGM」）。元の合成のざわめきに戻す
const BAKED_CROWD = false;
function swapRoar(n) {
  const b = BANK.roar, srcs = [];
  n.src.onended = null;
  try { n.src.stop(); } catch (e) { /* もう止まっている */ }
  n.src.disconnect();
  for (let i = 0; i < 2; i++) {
    const s = ctx.createBufferSource(); s.buffer = b[i % b.length]; s.loop = true; s.playbackRate.value = i ? 1.035 : 0.97;
    let last = s;
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = i ? 0.55 : -0.55; s.connect(p); last = p; }
    last.connect(n.f); s.start(0, i ? b[0].duration * 0.5 : 0); srcs.push(s);
  }
  n.f.type = 'lowpass'; n.f.Q.value = 0.5; n.f.frequency.value = 700;
  n.src = { stop() { for (const s of srcs) s.stop(); }, disconnect() { for (const s of srcs) s.disconnect(); } };
  n.baked = true;
}

// ---------------- 587：場面の音（戦の定義から呼べる） ----------------
// river：川の近さ 0〜1、night：夜・夕（虫が鳴く）、wind：風の強さ 0〜1、birds：鳥を鳴かせるか
// fire：近くの火の近さ 0〜1、fireFar：遠くの大きな火 0〜1、hail：雹の強さ 0〜1（world.js が渡す）
const scene = { river: 0, night: false, cold: false, wind: 0, birds: true, rainLv: 0, fire: 0, fireFar: 0, hail: 0, noAmbientCalls: false, scriptedBattleVoices: false, syntheticBattleSound: false, syntheticSound: false, locatedBattleVoices: false };
let fireNode = null, crackNode = null, crackT = 0, hailT = 0;
// 迫る大軍と張り詰め（player.js の senseWar が渡す）
let hoofNode = null, hoofHerdT = 0, rumbleNode = null, tenseNode = null, foeDrumT = 3, foeShoutT = 8, clankT = 1, lastCrumble = 0;
export function setScene(o = {}) {
  Object.assign(scene, o);
  const nextSynthetic = !!(scene.syntheticSound || scene.syntheticBattleSound);
  if (syntheticSound === nextSynthetic) return;
  syntheticSound = nextSynthetic;
  // K564 二本目：合成の戦の間は録音の効果音（約14〜20MB）を手放し、録音の戦に戻ったら読み直す
  if (K564A) { if (syntheticSound) dropReal(); else if (realDropped && ctx) { realDropped = false; realLoading = null; void loadReal(); } }
  if (syntheticSound) {
    // 録音ループは次の環境音更新で、安全に合成音へ戻す。
    // 録音優先で飛ばした合成音も一度だけ焼き、以後は同じ蔵を使う。
    bakeNext = 0;
    if (ctx) void bakeAll();
  }
}

// 周囲の人数は戦の既存の近傍走査から受け取る。入れ物と音の出口は使い回す。
const nearbySound = { allies: 0, foes: 0, moving: 0, horses: 0, fighting: 0, density: 0, clashT: 1.5, callT: 7, horseT: 10 };
export function setNearbyBattleSound(allies, foes, moving, horses, fighting) {
  nearbySound.allies = allies; nearbySound.foes = foes;
  nearbySound.moving = Math.min(1, moving / 20);
  nearbySound.horses = horses; nearbySound.fighting = fighting;
}
function nearbyBattleLayers(dt, active, battleCalls, locatedVoices = false, positionedHorseCalls = false) {
  const n = nearbySound;
  const target = active ? Math.min(1, (n.allies + n.foes) / 28) : 0;
  n.density += (target - n.density) * Math.min(1, dt * 2);
  if (!active) return;
  // 両軍が実際に交戦中の時だけ、柄と鋼を短く重ねる。下知と本人の刃には既存の優先枠を残す。
  if (n.allies > 0 && n.foes > 0 && n.fighting > 1) {
    n.clashT -= dt;
    if (battleCalls) n.callT -= dt;
    if (n.clashT <= 0) {
      n.clashT = (1.7 + Math.random() * 2.8 + (1 - n.density) * 2) / FIELD_DENSE[field.stage];
      onBus(ambBus, () => withPanAmb((Math.random() * 2 - 1) * 0.7, () => sfx(Math.random() < 0.65 ? 'shaftContact' : 'nearClash', 0.18 + n.density * 0.35)));
    }
    if (!locatedVoices && n.callT <= 0 && battleCalls && !scene.scriptedBattleVoices) {
      n.callT = 9 + Math.random() * 13 + (1 - n.density) * 6;
      onBus(ambBus, () => withPanAmb((Math.random() * 2 - 1) * 0.8, () => through(1400 + Math.random() * 800, () => sfx(n.foes > n.allies ? 'eshout' : 'toki', 0.12 + n.density * 0.18))));
    }
  }
  if (!positionedHorseCalls && !locatedVoices && n.horses > 0 && !scene.scriptedBattleVoices) {
    n.horseT -= dt;
    if (n.horseT <= 0) {
      n.horseT = 12 + Math.random() * 17;
      onBus(ambBus, () => withPanAmb((Math.random() * 2 - 1) * 0.6, () => sfx('neigh', 0.2 + Math.min(0.25, n.horses * 0.025))));
    }
  }
}

// 足もとの環境を四分の三秒に一度だけ読む。入れ物と採る位置は使い回す。
const landSound = { world: null, t: 0, river: 0, lake: 0, paddy: 0, woods: 0.5, riverX: 0, riverZ: 0, riverDirection: false };
const riverSample = { x: 0, z: 0 };
const LAND_OFFSETS = [0, 0, -12, 0, 12, 0, 0, -12, 0, 12];
function streamSoundDistance(world, pos, st) {
  const pts = st.pts, x = pos.x, z = pos.z;
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    const px = a[0] + dx * t, pz = a[1] + dz * t;
    let distance = Math.max(0, Math.hypot(px - x, pz - z) - (st.w || 2));
    // 稲葉山では川の真上に近い山道も高い。岸までの横幅と水面との高さを分ける。
    // 既存の水面を読み、地形の採り直しは水面がまだ無い時だけ。入れ物は増やさない。
    if (st.soundHeight && distance < 35) {
      const steps = st.surfaceSteps?.[i], surface = st.surface;
      let level;
      if (surface && steps > 0) {
        const f = t * steps, step = Math.min(Math.floor(f), steps - 1);
        const j = (st.surfaceStarts[i] + step) * 3;
        level = surface[j + 2] + (surface[j + 5] - surface[j + 2]) * (f - step);
      } else {
        const length = Math.hypot(dx, dz) || 1;
        level = world.streamLevelAt(st, px, pz, -dz / length, dx / length);
      }
      distance = Math.hypot(distance, (pos.y ?? world.heightAt(x, z)) - level - (st.mesh?.position.y || 0));
    }
    if (distance < best) {
      best = distance; riverSample.x = px; riverSample.z = pz;
    }
  }
  return best;
}
function sampleLand(dt, world, pos) {
  landSound.t -= dt;
  if (landSound.world === world && landSound.t > 0) return;
  landSound.world = world; landSound.t = 0.75;
  const d = world.def, x = pos.x, z = pos.z;
  let river = 0, lake = 0, paddy = 0;
  landSound.riverDirection = false;
  if (d.streams) for (const st of d.streams) {
    // 本流と細い水路は同じ合成音の出口を使い、音量と岸から届く距離だけ分ける。
    if (st.pts) {
      const gain = Math.max(0, Math.min(1, st.soundGain ?? 1));
      const reach = Math.max(1, st.soundReach ?? 35);
      const shore = streamSoundDistance(world, pos, st);
      const strength = gain * Math.max(0, 1 - shore / reach);
      if (strength > river) {
        river = strength;
        landSound.riverX = riverSample.x; landSound.riverZ = riverSample.z;
        landSound.riverDirection = !!st.directionalSound;
      }
    }
  }
  // 大きな川は定義の水面の高さと両岸に合わせる。川があるだけで全域を鳴らさない。
  const w = d.water;
  // 湖は岸と水面から離れるほど静かにする。山上の城まで川音を響かせない。
  if (w?.sound === 'lake') {
    const bank = Math.max(0, w.x - x, x - (w.x2 ?? Infinity));
    lake = Math.max(0, 1 - Math.hypot(bank, Math.max(0, world.heightAt(x, z) - w.level)) / 40);
  }
  if (w && w.sound !== 'lake') for (let i = 0; i < LAND_OFFSETS.length; i += 2) {
    const px = x + LAND_OFFSETS[i], pz = z + LAND_OFFSETS[i + 1];
    if (px >= w.x && px <= (w.x2 ?? Infinity) && world.heightAt(px, pz) < (w.level ?? -99) + 0.3)
      river = Math.max(river, i === 0 ? 1 : 0.55);
  }
  // 箕作の実った稲田には水を張っていない。描画・足元と同じ田の状態で水音を選ぶ。
  if (d.paddy && (world.field || fieldState(d)).wet) for (let i = 0; i < LAND_OFFSETS.length; i += 2)
    paddy = Math.max(paddy, d.paddy(x + LAND_OFFSETS[i], z + LAND_OFFSETS[i + 1]) * (i === 0 ? 1 : 0.6));
  const density = d.treeDensity ? d.treeDensity(x, z) : 1;
  landSound.river = Math.max(0, Math.min(1, river));
  landSound.lake = lake;
  landSound.paddy = Math.max(0, Math.min(1, paddy));
  landSound.woods = Math.max(0, Math.min(1, ((d.trees ?? 520) / 520) * density * (d.clear && d.clear(x, z) ? 0.3 : 1)));
}

let gustT = 2, gustV = 1, kiteT = 20, insectT = 1, dripT = 0, stepT = 0, crowdT = 0;
let warT = 0, calmT = 0, quiet = false, crowT = 2, groanT = 4, hurtOn = 0, hurtOff = 0, pantT = 0, rustleT = 1, farClashT = 2, ughT = 5;
// 588：戦の後の静けさ（main.js などから明示して入れることもできる）
// 12/05 K564（桶狭間・比叡山・刀根坂・金ヶ崎の実機の落ちが、勝った直後の 0.1〜0.7 秒に固まっていた。端末に落ちの記録は残らない）：
//   アプリの時だけ、勝った後の足あとを記録に残し、どの段で落ちたかを次の流しで分かるようにする
export function winTrail(tag) {
  if (typeof window === 'undefined' || !window.webkit?.messageHandlers) return;
  for (const ms of [0, 200, 400, 600, 900, 1300, 2000, 3500, 6000]) setTimeout(() => {
    const m = window.__renderer?.info?.memory;
    console.warn(`[勝ち足あと] ${tag} +${ms} 形${m?.geometries ?? '-'} 絵${m?.textures ?? '-'} 札${['victory-card', 'ev-actions'].filter((id) => document.getElementById(id)).join(',') || '-'}${document.querySelector('.kj') ? ',首実検' : ''}`);
  }, ms);
}
export function afterBattle(on, won) {
  if (on && won) winTrail('勝ちの場面');
  quiet = !!on; calmT = 0; warT = 0;
  for (const name in soundRuns) { const run = soundRuns[name]; run.count = 0; run.last = -Infinity; run.rest = 0; }
  // K717③（12/23 クラウドさ）：勝ち鬨を上げない戦（def.quietWin・岩屋城・天目山）は勝ちの曲を鳴らさず、戦の曲を消して静けさだけ残す。?k717q=0 で前
  const qw = on && won && typeof window !== 'undefined' && window.__game?.battle?.def?.quietWin && !/[?&]k717q=0(&|$)/.test(location.search);
  if (qw) stopMusic(3);
  else if (on && won && k0101On()) stopMusic(0.6);   // 1/1：戦を持ったまま勝ちの曲（約19MB）を解かない。戦の曲だけ引き、勝ちの曲は main.js の endBattle が片付けの後に鳴らす
  else if (on && won != null) playMusic(won ? 'victory' : 'defeat', { delay: 0.8 });
  else if (on && WAR_SCORES[musicNow()]) stopMusic(1);
}

// 呼ぶ側は変えず、既存の出来事の輪を一度ずつ読む。見通しの判定は出来事側のまま。
const EVENT_SOUND_NAMES = {
  EVENT_GATE_BREAK: 'gateBreak', EVENT_UNIT_BREAK: 'unitBreak',
  EVENT_COMMANDER_KILLED: 'commanderKilled', EVENT_REINFORCEMENT: 'reinforcement',
  EVENT_FIRE_START: 'fireSpread',
};
let soundEvents = null, soundEventCount = 0;
function battleEventSounds(world) {
  const rt = window.__game?.battle;
  if (!world || rt?.world !== world) return;
  const events = rt.events;
  if (!events) return;
  if (events !== soundEvents) { soundEvents = events; soundEventCount = 0; }
  const end = events.count;
  const start = Math.max(soundEventCount, end - events.log.length);
  soundEventCount = end;
  if (rt.over || rt.aftermath || quiet || rt.flags.quiet || (rt.prelude && rt.prelude !== 'done')) return;
  for (let i = start; i < end; i++) {
    const e = events.log[i % events.log.length];
    const name = e.type === 'EVENT_GATE_BREAK' && world.def.gateBreakSound
      ? world.def.gateBreakSound : EVENT_SOUND_NAMES[e.type];
    if (!name || rt.t - e.t > 2) continue;
    // K749 25-4・26-2：大将の討死は曲をほぼ止める（八秒）。門の破れ・新手は鬨の場面
    if (name === 'commanderKilled') musicDip(0.12, 8);
    if (name === 'gateBreak' || name === 'reinforcement' || name === 'commanderKilled') tokiMoment(5);
    // 雑賀など下知を段取りで鳴らす戦では、加勢の出来事から別の法螺・鬨を足さない。
    // 出来事の記録と加勢そのものは残し、現場の合図と生きた兵の声に任せる。
    if (name === 'reinforcement' && (world.def.scriptedBattleSignals || world.def.scriptedBattleCries)) continue;
    // 固有の戦で音・台詞・札をそろえた出来事は、共通の音を重ねない。
    if (rt.def.manualEventSounds?.[e.type]) continue;
    // 手取川の合図と鬨は、生きた合図役・追手から戦の側が送る。
    // 増援の法螺、討死の太鼓、敗走の声を共通の知らせから重ねると、
    // 下知の待ち時間をすり抜け、札にない集合や突撃に聞こえてしまう。
    if (rt.def.scriptedBattleVoices &&
        (name === 'reinforcement' || name === 'commanderKilled' || name === 'unitBreak')) continue;
    // 位置と距離・左右は既存の軍の出口を通す。新しい兵や足音は足さない。
    rt.army.play(name, e, e.type === 'EVENT_GATE_BREAK' ? 0.65 : 0.8);
  }
}

// 風・鳥・太鼓・心音などの環境音（毎フレーム呼ぶ）
// o：{ heat, calm, rain, hurt }（ほかに march：近くを歩く兵の多さ 0〜1、river・night も渡せる）
// 戦場の段（K365 戦場の音）：静か・押し合い・崩れ。遠くの層（打ち合い・鬨・太鼓・一斉射ち・負傷の声）の濃さを段と人数で変える。
// 音の作り（焼いた音・枠・出口）は今のまま使い回し、鳴らす間だけを変える。数えた物は fieldSound() で読める（確かめ用）。
const FIELD_STAGES = ['静か', '押し合い', '崩れ'];
const field = { stage: 0, hold: 0, want: 0, gunAt: -1e9, volleyT: 9, cryT: 6, n: { clash: 0, war: 0, volley: 0, cry: 0 }, time: [0, 0, 0] };
// 段ごとの濃さ（間の倍率の逆）。静かは遠くの層をほぼ止め、崩れは打ち合いと負傷の声を詰める
const FIELD_DENSE = [0.35, 1, 1.45];
function fieldStageNow(dt, hot, active) {
  const n = nearbySound;
  let want = 0;
  if (active) {
    const crush = (scene.tense || 0) > 0.45 || (n.foes > n.allies * 1.8 && n.foes > 6 && n.fighting > 1) || ctx.currentTime - lastCrumble < 15;
    want = crush && hot > 0.2 ? 2 : hot > 0.28 || n.fighting > 2 ? 1 : 0;
  }
  // 上がる時は一秒半、下がる時は六秒続いてから替える（行き来させない）
  if (want !== field.stage) { if (field.want !== want) { field.want = want; field.hold = 0; } field.hold += dt; if (field.hold >= (want > field.stage ? 1.5 : 6)) { field.stage = want; field.hold = 0; } }
  else field.hold = 0;
  field.time[field.stage] += dt;
  return field.stage;
}
// 本能寺の前夜の音（cloud-28）：eveSound('tea')＝茶会の釜の湯・茶碗、'night'＝夜更けの虫と遠い犬、null で止める
export function fireSoundState() { return { fire: +scene.fire.toFixed(2), far: +scene.fireFar.toFixed(2), crack: !!crackNode, roar: !!fireNode }; }
export function eveSound(kind) { eveSt.kind = kind || null; eveSt.nextT = 0; }
export function eveSoundState() { return { kind: eveSt.kind, kettle: !!kettleNode, alarms: eveSt.alarms }; }
// 朝の急報（cloud-28）：寺の外で大勢の足音が近づき、具足が擦れ、馬がいななき、遠くで鬨が一度。鉄砲は台本の側で鳴らす
// 烏が二、三声。戦の後の静けさ（下の毎コマ）と、本能寺の夜明け前の出だし（honnoji/shizuka.js・RS0102-24）が同じ声を使う
export function crowCall() {
  if (!ctx) return;
  onBus(ambBus, () => withPanAmb((Math.random() - 0.5) * 1.6, () => through(2600, () => { const n = 2 + Math.floor(Math.random() * 2); for (let i = 0; i < n; i++) voice([['a', 0.26, 1]], { f0: 520 + Math.random() * 60, vol: 0.02, rasp: 0.9, t0: i * 0.42, fm: 1.3 }); })));
}
export function dawnAlarm(k = 1) {
  if (!ctx) return;
  eveSt.kind = null; eveSt.alarms++; calmAlarmUntil = performance.now() + 9000;
  for (let i = 0; i < 28; i++) { const t0 = i * 0.22 + Math.random() * 0.1, g = (0.01 + i * 0.0012) * k; noise(0.07, 'lowpass', 300 + Math.random() * 200, 0.8, g, t0); if (i % 3 === 0) noise(0.03, 'highpass', 3400, 1.2, g * 0.5, t0 + 0.05); }
  setTimeout(() => sfx('neigh', 0.35 * k), 2400);
  setTimeout(() => sfx('toki', 0.3 * k), 5200);   // 前夜の静けさ（eveHush）でも止まらない鬨（sig_ は止まる）
}
// K467 敵の大勢の寄せ（mass_charge.js の始まり）：遠くの敵の陣太鼓が早打ちで鳴り、鬨の声が三度、だんだん近く大きく迫る。
// 曲も張りつめた混ぜ方へ。二十秒に一度まで（続けて寄せても重ねない）。前夜（eveHush）は太鼓が鳴らない
let rushT = -99;
export function enemyRush(k = 1) {
  if (!ctx) return false;
  const now = ctx.currentTime; if (now - rushT < 20) return false; rushT = now;
  const v = Math.max(0.4, Math.min(1, k));
  for (let i = 0; i < 10; i++) drum((0.16 + i * 0.035) * v, i * 0.42, 0.55);
  [[0.9, 0.45], [2.6, 0.7], [4.3, 1]].forEach(([t, g]) => setTimeout(() => sfx('sig_enemyToki', g * v), t * 1000));
  musicTension(12);
  return true;
}
// K474 全戦を進軍から：進軍の段の始めに marchSound(true)、敵の陣の前で止まる・開戦で marchSound(false)。
// 始めに法螺貝を一度、歩く間は遠い陣太鼓の歩みの拍・兵の足音・具足の擦れ。o.k は大きさ（0.3〜1）、o.horn=false で法螺貝なし
const marchSt = { on: false, k: 0, drumT: 0, drumAt: 0, beats: 0 };
export function marchSound(on, o = {}) {
  if (on && !marchSt.on) { marchSt.drumT = 2.4; marchSt.drumAt = 0; marchSt.beats = 0; if (o.horn !== false) sfx('horagai', 0.55); }
  marchSt.on = !!on; marchSt.k = on ? Math.max(0.3, Math.min(1, o.k ?? 0.75)) : 0;
}
export function marchSoundState() { return { on: marchSt.on, k: marchSt.k, beats: marchSt.beats }; }
export function fieldSound() { return { stage: FIELD_STAGES[field.stage], counts: { ...field.n }, seconds: field.time.map((v) => Math.round(v)), gunAgo: ctx ? Math.round(ctx.currentTime - field.gunAt) : null }; }
export function ambience(dt, o, world = null, pos = null, wind = 1, heading = 0) {
  soundClock += dt;
  farHeading = heading;
  if (world) scene.rainLv = world.rainLevel || 0;
  battleEventSounds(world);
  heatLv = quiet || o.aftermath ? 0 : Math.min(1, Math.max(o.heat || 0, crowdLv));
  // 深手の知らせは小さく一秒まで。体力が境目を往復しても鳴り直さない。
  // 時計を音の再生から分け、消音中や描かない計測でも同じ長さにする。
  if (o.hurt) {
    hurtOff = 0; hurtOn += dt; heartT -= dt;
    if (heartT <= 0 && hurtOn < 1) {
      heartT = 1 - Math.max(0, Math.min(1, o.hurtK || 0)) * 0.2;
      sfx('heart', 0.18 * (1 - hurtOn));
    }
  } else {
    hurtOff += dt;
    if (hurtOff >= 8) { hurtOn = 0; heartT = 0; }
  }
  if (!ctx || audioDucked || document.hidden || ctx.state !== 'running') return;
  cleanSpatial();
  // 固有の下知・警告中は自動の呼び声と合図の時計を止める。
  const locatedVoices = !!world?.def.locatedBattleVoices;
  // 田野など実兵の音だけで描く戦（localBattleSound）は、架空の呼び声を足さない。
  const localBattleSound = !!world?.def.localBattleSound;
  const ambientWarCalls = !localBattleSound &&(!world || world.def.ambientWarCalls !== false) && !world?.def.scriptedBattleCries && !world?.def.scriptedWarCries;
  const battleCalls = !calmOn && o.battleCalls !== false && ambientWarCalls && !scene.scriptedBattleVoices;
  const campSignals = battleCalls && o.campSignals !== false;
  nearbyBattleLayers(dt, !quiet && !o.aftermath, battleCalls, locatedVoices, !!world?.def.positionedHorseCalls);
  const now = ctx.currentTime;
  if (world && pos) sampleLand(dt, world, pos);
  const local = !!(world && pos), woods = local ? landSound.woods : 0.5;
  // 下知で合図を出す戦では、環境音から別の合図を足さない。叫びや打ち合いは保つ。
  const ambientSignals = campSignals && !world?.def.scriptedSignals && (!world || world.def.ambientSignals !== false) && !world?.def.scriptedArmySignals && !scene.noAmbientCalls && !world?.def.scriptedBattleSignals;
  const night = local ? world.timeKey === 'dusk' || world.timeKey === 'night' : o.night ?? scene.night;
  const river = local ? landSound.river : o.river ?? scene.river, paddy = local ? landSound.paddy : 0;
  const riverRush = local ? Math.max(0, Math.min(1, world.def.riverRush || 0)) : 0;
  const sea = local ? Math.max(0, Math.min(1, world.def.seaSound || 0)) : 0;
  const lake = local ? landSound.lake : 0;
  const march = quiet || o.aftermath ? 0 : Math.max(o.march || 0, nearbySound.moving, marchSt.k), rain = local ? world.rainLevel || 0 : scene.rainLv || Number(o.rain) || 0;
  const hot = Math.min(1, Math.max(o.heat || 0, quiet || o.aftermath ? 0 : crowdLv));
  const fStage = fieldStageNow(dt, hot, !quiet && !o.aftermath), fK = FIELD_DENSE[fStage];
  const nature = Math.max(0, 1 - hot * 1.8) * Math.max(0, 1 - rain * 1.5);
  const cold = local ? !!world.def.snow : scene.cold;
  const windK = local ? (world.timeKey === 'storm' ? 1 : 0.3) * Math.max(0.3, Math.min(1.5, wind)) * (1 - woods * 0.35) : scene.wind;
  if (!windNode) windNode = loop(320, 'lowpass', 0.5);
  realLoop(windNode, 'wind', 2400);
  if (rainNode && scene.rainLv > 0) realLoop(rainNode, 'rain', 9000);
  // 587：風は強くなったり弱くなったり（突風）
  gustT -= dt;
  if (gustT <= 0) { gustT = 3 + Math.random() * 7; gustV = 0.5 + Math.random() * 0.5; windNode.f.frequency.setTargetAtTime(windNode.real ? 1200 + Math.random() * 2600 : 240 + Math.random() * 320, now, 2); }
  windNode.g.gain.setTargetAtTime((0.018 + rain * 0.03 + windK * 0.03) * gustV * (quiet ? 1.1 : 1), now, 1.2);   // kaito 9/30「風がうるさい」で半分より下に
  // 581：喧噪のうねり
  if (crowdNode) {
    if (BAKED_CROWD && !crowdNode.baked && has('roar')) swapRoar(crowdNode);
    crowdT -= dt;
    // 焼けたざわめき：激しいほど近く明るく（こもりが開き）、静かな時は遠く籠もる。強さは波のようにうねる
    if (crowdT <= 0 && crowdNode.baked) { crowdT = 0.8 + Math.random() * 1.4; crowdNode.f.frequency.setTargetAtTime((550 + crowdLv * crowdLv * 3200) * (0.8 + Math.random() * 0.4), now, 0.9); crowdNode.g.gain.setTargetAtTime(0.34 * crowdLv * (0.7 + Math.random() * 0.55), now, 0.6); }
    else if (crowdT <= 0) { crowdT = 0.6 + Math.random() * 0.9; crowdNode.f.frequency.setTargetAtTime(480 + nearbySound.density * 480 + Math.random() * 240, now, 0.6); crowdNode.g.gain.setTargetAtTime(0.13 * crowdLv * (0.65 + nearbySound.density * 0.55) * (0.7 + Math.random() * 0.6), now, 0.3); }
    // 戦場のどこかで上がる鬨の声のうねり：左右や遠くから、こもって響く（激しい時だけ）。
    // 下知で鬨を出す戦では、この経路からも出どころのない鬨を足さない。
    if (!locatedVoices && BAKED_CROWD && crowdLv > 0.4 && !quiet && !o.aftermath && battleCalls && has('toki')) {
      farTokiT -= dt;
      if (farTokiT <= 0 && tokiOk()) {
        farTokiT = 10 + Math.random() * 14 - crowdLv * 4;
        const pan = (Math.random() * 2 - 1) * 0.9, f = 600 + crowdLv * 1000 * Math.random();
        onBus(ambBus, () => withPanAmb(pan, () => through(f, () => play('toki', 0.1 + 0.12 * crowdLv, { rate: 0.8 + Math.random() * 0.14, wet: 0.1, t0: Math.random() * 0.3 }), 5)));
      }
    }
  }
  // 戦場の広さ：戦が熱い間、ずっと遠くの別の場から、陣太鼓の連打か鬨の声がときどき（20〜40 秒に一度・左右と奥から・深くこもらせる）。
  //   繰り返しの音にすると曲のように聞こえる（9/30）ので、一度ずつ・打つ数も間も毎回変える
  //   P1（11/20）：遠くで本物の兵が打ち合っている（または遠目の合戦がある）時だけ。向きはその戦の方、こもりと大きさは距離から、太鼓は大きな戦（四十人ほど）の時だけ。
  const farWarOn = farReal.fight > 2 || !!farReal.clash;
  // K635③（音の要件書「騎馬が近い＝遠くを下げ蹄を上げる」）：近くを騎馬の群れが駆ける間は、遠くの鬨・打ち合いを小さくする（蹄の地鳴りは上の通り hoofRumble で上がる）
  const hoofK = 1 - 0.6 * Math.min(1, scene.hoofRumble || 0);
  if (!locatedVoices && farWarOn && !quiet && !o.aftermath && battleCalls) {
    farWarT -= dt;
    if (farWarT <= 0) {
      // 夜討ちは暗がりから短い叫び。既存の音の枠を使い、太鼓の連打や声の重ねすぎを避ける。
      const nightBattle = local ? world.timeKey === 'night' : night;
      const many = Math.min(1, farReal.fight / 40 + (farReal.clash ? 0.5 : 0));
      farWarT = (nightBattle ? 16 + Math.random() * 14 : 25 + Math.random() * 22 - many * 12) / fK;
      field.n.war++;
      const byClash = farReal.fight <= 2, d = byClash ? farReal.clashDist : farReal.dist;
      const pan = farPan(byClash ? farReal.clashDx : farReal.dx, byClash ? farReal.clashDz : farReal.dz), k = (0.35 + many * 0.65) * farGain(d) * hoofK;
      onBus(ambBus, () => withPanAmb(pan, () => through(Math.max(300, 900 - d * 1.5), () => {
        if (world?.def.scriptedWarCries) { sfx('farClash', 0.6 * k); return; }
        if (nightBattle || !ambientSignals) {
          sfx('eshout', 0.3 * k);
          return;
        }
        const call = Math.random();
        if (!campSignals) sfx('far', 0.4 * k);
        else if (call < 0.45 && many >= 0.6) {
          sfx('farDrum', k);
        } else if (call < 0.8) sfx('far', 0.4 * k);
        else sfx('farHorn', k);
      }, 6)));
    }
  }
  // 川のせせらぎと、船べりへ寄せて引く波。雑音の出口は一つを使い回す。
  if (river > 0 || paddy > 0 || sea > 0 || lake > 0 || riverNode) {
    if (!riverNode) {
      riverNode = loop(1100, 'bandpass', 0.35);
      if (ctx.createStereoPanner) {
        riverNode.pan = ctx.createStereoPanner();
        riverNode.g.disconnect(); riverNode.g.connect(riverNode.pan); riverNode.pan.connect(ambBus || master);
      }
    }
    // 川の位置は環境の走査で求め、振り向きは同じ出口へ反映する。
    if (riverNode.pan) {
      const dx = local ? landSound.riverX - pos.x : 0, dz = local ? landSound.riverZ - pos.z : 0;
      const pan = local && landSound.riverDirection && !sea && !lake && !paddy
        ? (-dx * Math.cos(heading) + dz * Math.sin(heading)) / Math.max(1, Math.hypot(dx, dz)) * 0.8 : 0;
      riverNode.pan.pan.setTargetAtTime(pan, now, 0.2);
    }
    // 湖・海の寄せ波と増水の濁流は合成音。同じ出口を一度だけ戻して使い回す。
    const waves = world?.def.water?.sound === 'lake' || sea > 0 || lake > 0 || riverRush > 0;
    if (waves && riverNode.real) {
      const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      src.connect(riverNode.f); src.start();
      riverNode.src.onended = null;
      try { riverNode.src.stop(); } catch (e) { /* すでに止まった音 */ }
      riverNode.src.disconnect(); riverNode.src = src;
      riverNode.real = false; riverNode.baked = false;
      riverNode.f.type = 'bandpass'; riverNode.f.Q.value = 0.35;
      src.onended = () => { src.disconnect(); riverNode.f.disconnect(); riverNode.g.disconnect(); };
    }
    if (!waves) realLoop(riverNode, 'river', 7000);
    riverNode.g.gain.setTargetAtTime(((0.07 + riverRush * 0.035) * river + 0.018 * paddy + sea * (0.035 + 0.025 * Math.sin(now * 0.85)) + lake * (0.022 + 0.012 * Math.sin(now * 0.65))) * (1 - hot * 0.35), now, 1);
    if (!riverNode.real && Math.random() < dt * 2) riverNode.f.frequency.setTargetAtTime(sea > 0 || lake > 0 ? 450 + Math.random() * 300 : river > 0.1 ? (900 + Math.random() * 500) * (1 - riverRush * 0.65) : 600 + Math.random() * 200, now, 0.5);
  }
  // 587：雨粒が笠や地面を打つ音（強さに応じて、多すぎないように）
  if (rain > 0.2) {
    dripT -= dt;
    if (dripT <= 0) { dripT = 0.05 / rain + Math.random() * 0.1; onBus(ambBus, () => noise(0.02, 'highpass', 3500 + Math.random() * 3000, 1, 0.015 + Math.random() * 0.02)); }
  }
  // 火：近くの火はぱちぱちとはぜ、遠くの大きな火（燃える堂・町）は低く唸る
  const fireRoar = Math.max(scene.fire * 0.6, scene.fireFar);
  if (fireRoar > 0.02 || fireNode) {
    if (!fireNode) fireNode = loop(240, 'lowpass', 0.7);
    // 燃える建物の本物の唸り（録音が届くまでと合成の時は、低い雑音のまま）
    realLoop(fireNode, 'fireRoar', 3500);
    fireNode.g.gain.setTargetAtTime(0.09 * fireRoar * (0.8 + 0.2 * Math.sin(now * 1.7) * Math.sin(now * 0.63)), now, 0.6);
  }
  // 近くの火のはぜる音：録音があれば繰り返しで流し、無ければ一つずつ合成する
  if (scene.fire > 0.05 || crackNode) {
    if (!crackNode) crackNode = loop(1800, 'highpass', 0.8);
    realLoop(crackNode, 'fire', 9000);
    crackNode.g.gain.setTargetAtTime(crackNode.real ? 0.06 * scene.fire : 0, now, 0.5);
  }
  if (scene.fire > 0.05 && !crackNode?.real) {
    crackT -= dt;
    if (crackT <= 0) {
      crackT = 0.05 + Math.random() * 0.35 / (0.3 + scene.fire);
      const v = 0.02 + scene.fire * 0.05, n = Math.random() < 0.3 ? 2 : 1;
      onBus(ambBus, () => { for (let i = 0; i < n; i++) noise(0.012 + Math.random() * 0.02, 'highpass', 1800 + Math.random() * 2600, 0.8, v * (0.5 + Math.random()), i * 0.03); });
    }
  }
  // 迫る大軍：地鳴り（大勢の足音）が近づくほど厚く、甲冑の擦れがざわざわと重なり、敵の陣太鼓と鬨の声が向こうの方角から大きくなる
  const ap = scene.approach || 0, apPan = scene.approachPan || 0, apD = scene.approachDist || 80;
  if (ap > 0.02 || rumbleNode) {
    if (!rumbleNode) rumbleNode = loop(95, 'lowpass', 0.9);
    // 焼けた地鳴り（足音と小札）に差し替える。近いほど一つ一つの足音まで聞こえる
    if (!rumbleNode.baked && has('army')) swapLoop(rumbleNode, 'army');
    const bk = rumbleNode.baked;
    rumbleNode.g.gain.setTargetAtTime((bk ? 0.16 : 0.1) * ap, now, 1.2);
    rumbleNode.f.frequency.setTargetAtTime(bk ? 160 + ap * ap * 1600 : 80 + ap * 90, now, 1.5);
  }
  // 近くを駆ける騎馬の群れ：腹に来る低い地鳴りと、幾頭もの蹄の重なり（scene.hoofRumble 0〜1）
  const hr = scene.hoofRumble || 0;
  if (hr > 0.02 || hoofNode) {
    if (!hoofNode) hoofNode = loop(55, 'lowpass', 0.7);
    hoofNode.g.gain.setTargetAtTime(0.5 * MIX.hoofRumble * hr, now, 0.6);
    hoofNode.f.frequency.setTargetAtTime(45 + hr * 50, now, 0.8);
    if (hr > 0.3) {
      hoofHerdT -= dt;
      if (hoofHerdT <= 0) { hoofHerdT = 4.5 + Math.random() * 1.5; sfx('gallop', 0.25 + 0.75 * hr); }
    }
  }
  if (ap > 0.12) {
    clankT -= dt;
    if (clankT <= 0) {
      clankT = 2 + (1 - ap) * 2 + Math.random();
      onBus(ambBus, () => sfx('armorRustle', ap * 0.5));
    }
    if (ambientSignals) foeDrumT -= dt;
    if (ambientSignals && foeDrumT <= 0) {
      // 接近中にも長い休みを残す。遠景の太鼓と同じ枠で数える。
      foeDrumT = 14 + Math.random() * 10 - ap * 4;
      if (ambientSignals) onBus(ambBus, () => withPanAmb(apPan * 0.9, () => through(Math.max(500, 3000 - apD * 20), () => sfx('farDrum', 0.25 + ap * 0.5), 3)));
    }
    if (battleCalls) foeShoutT -= dt;
    if (!locatedVoices && battleCalls && foeShoutT <= 0) {
      foeShoutT = 12 + Math.random() * 8 - ap * 3;
      onBus(ambBus, () => withPanAmb(apPan * 0.9, () => through(Math.max(700, 4000 - apD * 25), () => sfx(!ambientWarCalls ? 'armorRustle' : 'eshout', 0.3 + ap * 0.5))));
    }
  }
  // 押されている時：低く張り詰めた弦のような唸りが下に敷かれ、曲も厚くなる
  const ten = scene.tense || 0;
  if (ten > 0.05 || tenseNode) {
    if (!tenseNode) {
      const o1 = ctx.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 55;
      const o2 = ctx.createOscillator(); o2.type = 'sawtooth'; o2.frequency.value = 55 * 1.498;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260; f.Q.value = 2;
      const g = ctx.createGain(); g.gain.value = 0;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 5.5; const lg = ctx.createGain(); lg.gain.value = 0; lfo.connect(lg); lg.connect(g.gain);
      o1.connect(f); o2.connect(f); f.connect(g); g.connect(musicBus || master); o1.start(); o2.start(); lfo.start();
      tenseNode = { g, f, lg };
    }
    tenseNode.g.gain.setTargetAtTime(0.03 * ten, now, 1.5);
    tenseNode.lg.gain.setTargetAtTime(0.012 * ten, now, 1.5);
    tenseNode.f.frequency.setTargetAtTime(220 + ten * 400, now, 2);
    if (music && ten > 0.3) setMusicIntensity(Math.min(1, Math.max(heatLv, crowdLv) + ten * 0.4));
  }
  // 味方が崩れかけた瞬間：後ろの本陣から法螺貝が鳴り、味方の叫びが上がる（二十五秒に一度まで）
  // 警告中の崩れを後から合図として返さない。信貴山の退却は固有の下知に任せる。
  if (!battleCalls || quiet || o.aftermath) scene.crumble = 0;
  if (scene.crumble && now - lastCrumble > 20) {
    lastCrumble = now; scene.crumble = 0;
    if (ambientSignals) onBus(ambBus, () => { withPanAmb(-apPan * 0.5, () => through(2600, () => sfx('farHorn', 1))); });
    if (!locatedVoices && battleCalls) sfx('shout', 0.9);
    sfx('umeki', 0.5);
  }
  // 雹：石まじりの雨が笠と具足を硬く叩く（かち、こつ）
  if (scene.hail > 0.02) {
    hailT -= dt;
    if (hailT <= 0) {
      hailT = 0.03 + Math.random() * 0.07 / scene.hail;
      const metal = Math.random() < 0.35;
      onBus(ambBus, () => {
        if (metal) tone('triangle', 2200 + Math.random() * 1600, 1900, 0.04, 0.012 * scene.hail);
        noise(0.018, 'bandpass', metal ? 4200 : 1500 + Math.random() * 1200, 2, (0.03 + Math.random() * 0.04) * scene.hail);
      });
    }
  }
  // 584：大勢が歩く地鳴りと、小札の擦れる音
  // 本能寺の前夜（eveSound）：茶会は釜の湯の「松風」（低い沸きの息）と、時おり茶碗の触れる音。夜更けは虫の声と、ごく遠い犬
  if (eveSt.kind === 'tea' || kettleNode) {
    if (!kettleNode) kettleNode = loop(820, 'bandpass', 1.1);
    const want = eveSt.kind === 'tea' ? 0.022 + 0.012 * Math.sin(now * 0.9) + 0.006 * Math.sin(now * 2.3) : 0;
    kettleNode.g.gain.setTargetAtTime(want, now, 0.4);
    if (eveSt.kind === 'tea' && now >= eveSt.nextT) { eveSt.nextT = now + 7 + Math.random() * 9; tone('sine', 2650 + Math.random() * 300, 2600, 0.18, 0.012); tone('triangle', 3900, 3850, 0.12, 0.006, 0.01); }
    if (!want && kettleNode.g.gain.value < 0.001) { try { kettleNode.src.stop(); } catch (e) {} kettleNode = null; }
  }
  if (eveSt.kind === 'night' && now >= eveSt.nextT) {
    eveSt.nextT = now + 0.55 + Math.random() * 0.5;
    const f = 4300 + Math.random() * 500;
    for (let i = 0; i < 3; i++) tone('sine', f, f * 1.02, 0.045, 0.007, i * 0.07);   // 鈴虫の「りり…」
    if (Math.random() < 0.025) for (const t0 of [0, 0.3]) noise(0.08, 'bandpass', 900, 2.5, 0.012, t0);   // ごく遠い犬
  }
  // K474 進軍の段：遠い陣太鼓が歩みの拍（ドン……ドン）を打ち、具足が足音ごとに鳴る
  if (marchSt.on && !quiet && !o.aftermath) {
    if (!marchSt.drumAt) marchSt.drumAt = now + marchSt.drumT;
    if (now >= marchSt.drumAt) { marchSt.drumAt = now + 4.4 + Math.random() * 0.4; marchSt.beats++; const v = 0.32 * marchSt.k; drum(v, 0, 0.45); drum(v * 0.8, 1.1, 0.45); }
  }
  if (march > 0 || marchNode) {
    if (!marchNode) marchNode = loop(110, 'lowpass', 0.8);
    if (!marchNode.baked && has('army')) { swapLoop(marchNode, 'army'); marchNode.f.frequency.value = 700; }
    marchNode.g.gain.setTargetAtTime((marchNode.baked ? 0.13 : 0.1) * march, now, 0.6);
    if (march > 0.05) {
      stepT -= dt;
      if (stepT <= 0) {
        stepT = 0.4 + (1 - march) * 0.4 + Math.random() * 0.25;
        // ぬかるみ・雨の後は、泥を踏む「ぐちゃ」という湿った足音に
        if (marchSt.on) onBus(ambBus, () => { for (let i = 0; i < 3; i++) noise(0.025, 'highpass', 3200 + Math.random() * 1800, 1.5, 0.012 * march, 0.03 + Math.random() * 0.2); });
        onBus(ambBus, () => { for (let i = 0; i < 2; i++) { if (o.wet) noise(0.09, 'bandpass', 700 + Math.random() * 400, 2.2, 0.035 * march, Math.random() * 0.12); else noise(0.06, 'lowpass', 350 + Math.random() * 200, 0.8, 0.035 * march, Math.random() * 0.12); } });
      }
    }
  }
  // 588：激しい戦のあと、しばらく静かなら「戦の後」の音に
  if (o.heat > 0.4) { warT += dt; calmT = 0; if (o.heat > 0.6) quiet = false; }
  else if (o.calm) { calmT += dt; if (warT > 20 && calmT > 6) { quiet = true; warT = 0; } }
  if (quiet) {
    crowT -= dt;
    if (crowT <= 0) {
      crowT = 5 + Math.random() * 9;
      // 烏の声「カア、カア」
      crowCall();
    }
    groanT -= dt;
    if (groanT <= 0) { groanT = 7 + Math.random() * 10; onBus(ambBus, () => withPanAmb((Math.random() - 0.5) * 1.6, () => sfx('umeki', 0.35))); }
  }
  // 平時は鳥の声（夜は虫）
  if (o.calm && nature > 0.2 && !quiet && !night && !cold && scene.birds) {
    chirpT -= dt;
    if (chirpT <= 0) {
      chirpT = (3 + Math.random() * 7) / (0.4 + woods) * (local && world.mood === 'morning' ? 0.65 : 1);
      const f0 = 2600 + Math.random() * 1200;
      onBus(ambBus, () => { for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i++) tone('sine', f0, f0 * 1.25, 0.07, 0.015 * nature, i * 0.11); });
    }
    // 587：鳶の「ピーヒョロロ」がときどき高く
    kiteT -= dt;
    if (kiteT <= 0) {
      kiteT = 30 + Math.random() * 35 + woods * 20;
      onBus(ambBus, () => { tone('sine', 1700, 2500, 0.45, 0.012); for (let i = 0; i < 3; i++) tone('sine', 2300 - i * 120, 1900 - i * 120, 0.16, 0.009, 0.55 + i * 0.18); });
    }
  }
  // 旗が風で鳴る：ばたばたと布が打つ音を、突風の強さで（o.flap 0〜1.5）
  if (o.flap > 0.05) {
    flapT -= dt;
    if (flapT <= 0) {
      flapT = 0.35 + Math.random() * 0.9 / (0.5 + o.flap);
      const v = Math.min(0.05, 0.015 + o.flap * 0.025), n = 2 + Math.floor(Math.random() * 3);
      onBus(ambBus, () => withPanAmb((Math.random() - 0.5) * 1.2, () => { for (let i = 0; i < n; i++) noise(0.045, 'bandpass', 420 + Math.random() * 380, 1.1, v * (1 - i * 0.18), i * (0.07 + Math.random() * 0.04)); }));
    }
  }
  // 夏の昼は蝉（静かな時ほどよく聞こえ、戦が激しいとかき消される）
  const semi = o.summer && !night && !cold && !quiet ? nature * woods : 0;
  if (semi > 0 || cicadaNode) {
    if (!cicadaNode) cicadaNode = loop(5200, 'bandpass', 3);
    cicadaNode.g.gain.setTargetAtTime(0.022 * semi * (0.7 + 0.3 * Math.sin(now * 0.7)), now, 0.8);
  }
  // 雨上がりは蛙（田や川のそば）
  if ((o.after || night) && nature > 0.4 && !cold && Math.max(river, paddy) > 0.25) {
    frogT -= dt;
    if (frogT <= 0) {
      frogT = 0.5 + Math.random() * 1.6;
      const f = 380 + Math.random() * 260, n = 2 + Math.floor(Math.random() * 3);
      onBus(ambBus, () => withPanAmb((Math.random() - 0.5) * 1.6, () => { for (let i = 0; i < n; i++) { noise(0.05, 'bandpass', f, 6, 0.03, i * 0.11); tone('triangle', f * 0.5, f * 0.45, 0.05, 0.006, i * 0.11); } }));
    }
  }
  if (night && !cold && nature > 0.4) {
    // 587：鈴虫のリーン、リーン
    insectT -= dt;
    if (insectT <= 0) {
      insectT = (1.2 + Math.random() * 2.4) / (0.5 + Math.max(woods, paddy));
      const f = 4100 + Math.random() * 500;
      onBus(ambBus, () => { for (let i = 0; i < 6; i++) tone('sine', f, f * 0.99, 0.035, 0.006 * nature, i * 0.045); });
    }
  }
  warMusicMood(dt, o);
  const cue = musicNow();
  if (music && !warMusic.name) setMusicIntensity(Math.max(heatLv, crowdLv));
  // 楽の音：平時は尺八のような長い息、戦いが激しくなるほど太鼓が重なる（戦の後は太鼓を止める）
  // 曲が鳴っている間は、曲に任せる
  if (!cue && !o.aftermath) onBus(musicBus, () => {
    if (o.calm) {
      droneT -= dt;
      if (droneT <= 0) {
        droneT = (quiet ? 12 : 6) + Math.random() * 5;
        const f0 = [293.7, 311.1, 392, 440][Math.floor(Math.random() * 4)] / 2;
        breath(f0, quiet ? 0.03 : 0.05);
      }
    }
    if (o.heat > 0.2 && !quiet) {
      beatT -= dt;
      if (beatT <= 0) {
        beatT = 6 + Math.random() * 4 - hot * 2;
        beatN++;
        tone('sine', 80, 40, 0.45, 0.045 + 0.04 * o.heat);
        if (o.heat > 0.65 && beatN % 2 === 0) tone('sine', 130, 70, 0.2, 0.025 * o.heat, 0.35);
      }
    }
  });
  // 深手の間は高い戦場の音が遠のく。銃声による一時の耳鳴りを上書きしない。
  if (muffle && now >= deafUntil && now >= woundMuffleT) {
    woundMuffleT = now + 0.25;
    const hk = o.hurt ? Math.max(0, Math.min(1, o.hurtK || 0)) : 0;
    muffle.frequency.setTargetAtTime(o.hurt ? 2600 - hk * 1800 : 20000, now, 0.3);
  }
  // 甲冑の擦れ：近くを歩く兵が多いほど・戦が激しいほど、小札と草摺が擦れ合う音が左右のあちこちから（一度に二、三枚ずつ）
  const rl = Math.max(march, nearbySound.density * (o.heat || 0));
  if (rl > 0.08 && !quiet) {
    rustleT -= dt;
    if (rustleT <= 0) {
      rustleT = 2 + (1 - rl) * 2 + Math.random() * 2;
      onBus(ambBus, () => withPanAmb((Math.random() * 2 - 1) * 0.8, () => sfx('armorRustle', rl)));
    }
  }
  // 遠くの打ち合い：激しい時は、左右や後ろの遠くでも槍の柄と刃の打ち合う音がこもって届く（戦場がこの周りだけではない）
  //   P1（11/20）：本物の打ち合い（近く・遠く・遠目の合戦）がある時だけ。遠くの兵が打ち合う時はその向きから、数が多いほど詰めて、距離でこもらせる。
  // 遠くの本物の兵が打ち合わなくても、遠目の合戦（addClash）が見える間はその方角から。
  const farFight = farReal.fight > 2 || !!farReal.clash;
  if ((hot > 0.3 || fStage >= 1 || farFight) && realBattleNow() && !quiet && !o.aftermath && !localBattleSound) {
    farClashT -= dt;
    if (farClashT <= 0) {
      const many = Math.min(1, farReal.fight / 30 + (farReal.clash ? 0.4 : 0));
      // 段と近くの人数で詰める（押し合い・崩れほど、まわりに兵が多いほど間が短い）
      farClashT = (3 + (1 - Math.max(hot, many)) * 4 + Math.random() * 3) / (fK * (0.8 + nearbySound.density * 0.4));
      field.n.clash++;
      const v = (0.4 + Math.max(hot, many) * 0.4 + (fStage === 2 ? 0.1 : 0)) * hoofK;
      // 近くが静かで遠くだけが打ち合う時は、その方角から。近くも打ち合う時は半分をまわりの左右から。
      if (farFight && (nearbySound.fighting <= 1 || Math.random() < 0.5)) {
        const byClash = farReal.fight <= 2, d = byClash ? farReal.clashDist : farReal.dist;
        const pan = farPan(byClash ? farReal.clashDx : farReal.dx, byClash ? farReal.clashDz : farReal.dz) + (Math.random() - 0.5) * 0.3;
        onBus(ambBus, () => withPanAmb(pan, () => through(farMuffle(d), () => sfx('farClash', v * farGain(d)), 3)));
      } else onBus(ambBus, () => withPanAmb(Math.random() * 2 - 1, () => sfx('farClash', v)));
    }
  }
  // 遠くの一斉射ち：この戦で鉄砲が鳴った（九十秒内）時だけ、押し合い・崩れの間に戦場の別の所から遠い斉射がこもって届く
  //   P1（11/20）：遠く（30m より先）で本物の鉄砲が撃たれている間だけ（八秒で薄れる数）。撃った方角から、撃つ数が多いほど詰めて、距離でこもらせる。
  if (farReal.guns > 2 && !quiet && !o.aftermath && !localBattleSound) {
    field.volleyT -= dt * fK * Math.min(2.5, 0.5 + farReal.guns / 8);
    if (field.volleyT <= 0) {
      field.volleyT = 16 + Math.random() * 16;
      field.n.volley++;
      const d = farReal.gunDist, pan = farPan(farReal.gunDx, farReal.gunDz);
      tallySound('volleyFar');
      onBus(ambBus, () => withPanAmb(pan, () => through(Math.max(500, 1400 - d * 2), () => play('volleyFar', (0.25 + 0.2 * Math.min(1, farReal.guns / 12)) * farGain(d), { jit: 0.08, rate: 0.9 + Math.random() * 0.15 }), 4)));
    }
  }
  // 負傷の声：押し合いでは時々、崩れでは詰めて、近くで打ち合う数が多いほど、こもった叫びと呻きが左右から
  if (fStage >= 1 && !quiet && !o.aftermath && battleCalls && !locatedVoices && !scene.scriptedBattleVoices) {
    field.cryT -= dt * fK * (0.6 + Math.min(1, nearbySound.fighting / 6) * 0.6);
    if (field.cryT <= 0) {
      field.cryT = 10 + Math.random() * 12;
      field.n.cry++;
      tallySound('cry');
      onBus(ambBus, () => withPanAmb((Math.random() * 2 - 1) * 0.9, () => through(1100 + Math.random() * 900, () => play(Math.random() < 0.55 ? 'cry' : 'umeki', 0.06 + 0.05 * hot, { rate: 0.85 + Math.random() * 0.3, wet: 0.08 }), 4)));
    }
  }
  // 深手の呻き：傷が深い時、ときどき歯を食いしばった低い声が漏れる
  if (o.hurt && (o.hurtK || 0) > 0.3) {
    ughT -= dt;
    if (ughT <= 0) {
      ughT = 6 + Math.random() * 7 - (o.hurtK || 0) * 3;
      const v = 0.03 + 0.04 * (o.hurtK || 0);
      onBus(ambBus, () => through(900, () => { tone('sawtooth', 128 + Math.random() * 20, 92, 0.34, v); noise(0.3, 'bandpass', 420, 2, v * 0.6); }, 3));
    }
  }
  // 自分の息：走り続けると息が上がり、気力が尽きかけると荒い息（o.pant は 0〜1）
  if (o.pant > 0.05) {
    pantT -= dt;
    if (pantT <= 0) {
      pantT = 0.62 - o.pant * 0.22 + Math.random() * 0.08;
      const v = 0.05 + o.pant * 0.09;
      // 吸う息は細く高く、吐く息は太く低く、ときどき喉が鳴る。一息ごとに少しずつ違う
      const fi = 1150 + Math.random() * 250, fo = 700 + Math.random() * 160;
      onBus(ambBus, () => {
        noise(0.14 + Math.random() * 0.05, 'bandpass', fi, 2.2, v * 0.6);
        noise(0.2 + Math.random() * 0.06, 'bandpass', fo, 1.4, v, 0.2);
        if (o.pant > 0.6 && Math.random() < 0.3) tone('sawtooth', 150 + Math.random() * 30, 120, 0.14, v * 0.25, 0.22);
      });
    }
  }
}

// 戦を出る時（K643 音・kaito「完璧な落ちない物」）：同じ頁で戦を続けても音の物が溜まらないよう、戦の間だけ要る物を手放す。
//   聞こえる音は変えない（次の戦・城下で要る時に作り直す。録音の効果音・焼いた音は城下でも使うので残す）。
//   ①解いた曲の入れ物（戦の三曲と戦ごとの節）②向きを付ける通り道（HRTF・StereoPanner・遅れ・残響の送り）の組を全部外す ③火の録音（要る戦だけ解く）を戻す
export function releaseBattleAudio() {
  if (real) real.release();
  if (!ctx) return;
  cleanSpatial(true);
  for (let i = spatialGroups.length - 1; i >= 0; i--) {
    const slot = spatialGroups[i];
    if (slot.busy || slot.connected) continue;
    for (const k of ['hrtf', 'pan', 'lp', 'ed', 'eg', 'ef', 'wg']) { const n = slot[k]; if (n) { try { n.disconnect(); } catch (e) { /* 外れ済み */ } slot[k] = null; } }
    spatialGroups.splice(i, 1);
  }
  hrtfN = spatialGroups.reduce((a, s) => a + (s.hrtf ? 1 : 0), 0);
  for (const k of Object.keys(REAL_LAZY_SRC)) { delete REAL[k]; REAL_B64[k] = REAL_LAZY_SRC[k]; delete REAL_LAZY_SRC[k]; }
}

export function silence() {
  marchSt.on = false; marchSt.k = 0;
  eveSt.kind = null;
  syntheticSound = false;
  soundEvents = null; soundEventCount = 0;
  hurtOn = 0; hurtOff = 0; heartT = 0;
  setNearbyBattleSound(0, 0, 0, 0, 0); nearbySound.density = 0;
  nearbySound.clashT = 1.5; nearbySound.callT = 7; nearbySound.horseT = 10;
  heatLv = 0;
  for (const name of Object.keys(soundTimes)) delete soundTimes[name];
  for (const name of Object.keys(requestTimes)) delete requestTimes[name];
  rustleT = 2; clankT = 3; farClashT = 4; foeDrumT = 12; foeShoutT = 10;
  farReal.fight = 0; farReal.clash = 0; farReal.guns = 0;
  field.stage = 0; field.want = 0; field.hold = 0; field.gunAt = -1e9; field.volleyT = 9; field.cryT = 6; field.n = { clash: 0, war: 0, volley: 0, cry: 0 }; field.time = [0, 0, 0];
  setInteriorSound(null);
  cleanSpatial(true);
  farNext(0);
  stopWarMusic(0.3);
  speechUntil = 0; commandUntil = 0; dangerUntil = 0;
  if (ctx) {
    while (ends.length) releaseSound(ends[0].sound, true);
    for (const slot of mixSlots) { slot.muted = true; if (slot.node) { slot.node.disconnect(); slot.wet.disconnect(); slot.node.gain.cancelScheduledValues(ctx.currentTime); slot.wet.gain.cancelScheduledValues(ctx.currentTime); slot.wet.gain.setValueAtTime(0, ctx.currentTime); } }
    for (const n of [ambDuck, musicDuck]) if (n) { n.gain.cancelScheduledValues(ctx.currentTime); n.gain.setValueAtTime(1, ctx.currentTime); n._d = null; }
  }
  if (muffle) { muffle.frequency.cancelScheduledValues(ctx.currentTime); muffle.frequency.setValueAtTime(20000, ctx.currentTime); deafUntil = 0; }
  setRain(0);
  setCrowd(0);
  if (crowdNode) crowdNode.g.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
  if (windNode) windNode.g.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
  for (const n of [kettleNode, riverNode, marchNode, cicadaNode, fireNode, crackNode, rumbleNode, tenseNode, hoofNode]) if (n) n.g.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
  Object.assign(scene, { river: 0, night: false, cold: false, wind: 0, birds: true, rainLv: 0, fire: 0, fireFar: 0, hail: 0, approach: 0, tense: 0, crumble: 0, hoofRumble: 0, noAmbientCalls: false, scriptedBattleVoices: false, syntheticBattleSound: false, syntheticSound: false, locatedBattleVoices: false });
  if (tenseNode) tenseNode.lg.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
  quiet = false; warT = 0; calmT = 0;
  landSound.world = null; landSound.t = 0;
  farWarT = 12 + Math.random() * 10; chirpT = 3; kiteT = 20; insectT = 1; frogT = 2;
}
