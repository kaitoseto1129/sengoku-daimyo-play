// K749 27・28章：声の束（asset_voice.js の兵の言葉）に札を付ける。録音を足さずに、言葉から決まりで
//   SpeakerType（役）・Emotion（気持ち）・BattleState（戦況の段）・DistanceClass（聞かせる距離）・Priority・Cooldown（秒）・Subtitle（字幕に出す重さ）を返す。
//   war_speech の bark が冷め時間に使い、同じ言葉を短い間に繰り返さない（27-2：近くで20〜30秒）。
const RULES = [
  // [言葉の型, 役, 気持ち, 段, 優先, 冷め秒, 字幕]
  // K782 8章：大将（全体の大事な下知）・侍大将（部隊の戦術）
  [/全軍|本陣を移|追撃は無用|まだ動くな|ここで敵を受け|退き口を守/, 'TAISHO', 'COMMAND', 'APPROACH', 'HIGH', 60, true],
  [/左翼を|右翼を|槍衾を作|後詰を|押し込め/, 'SAMURAI_DAISHO', 'COMMAND', 'CHARGE', 'HIGH', 40, true],
  [/崩れました|退いております|崩れましたぞ|陥落|討死|討たれ/, 'TSUKAIBAN', 'REPORT', 'COLLAPSE', 'HIGH', 45, true],
  [/後ろ|横へ|脇へ|左右|囲まれ|四方|取り籠め|騎馬が来|馬蹄|伏兵|矢が来|矢じゃ|矢の雨|鉄砲.*(狙|構え|火蓋)|筒先|火縄/, 'ASHIGARU', 'ALERT', 'APPROACH', 'HIGH', 60, false],
  [/敵じゃ|敵が来た/, 'ASHIGARU', 'ALERT', 'ALERT', 'MID', 30, false],
  [/構えよ|穂先|揃えよ|腰を落とせ|まだ撃つな|引き付け/, 'KUMIGASHIRA', 'COMMAND', 'APPROACH', 'HIGH', 25, false],
  [/かかれ|掛かれ|突っ込め|押せ|進め|続け|突け|放て|撃て|前へ/, 'KUMIGASHIRA', 'COMMAND', 'CHARGE', 'MID', 20, false],
  [/退け|下がれ|引け|戻れ|逃げろ|固まって|置いて行くな|担げ/, 'KUMIGASHIRA', 'RETREAT', 'ROUT', 'HIGH', 25, false],
  [/崩れる|押されて|持たぬ|持ちこたえ|だめじゃ|潰され|数が/, 'ASHIGARU', 'FEAR', 'COLLAPSE', 'MID', 30, false],
  [/敵が崩れ|総崩れ|背を見せ|浮き足|深入り|追え/, 'KUMIGASHIRA', 'PURSUIT', 'ROUT', 'MID', 30, false],
  [/勝ち戦|勝った|生き残|ようやった|勝鬨/, 'ASHIGARU', 'RELIEF', 'AFTERMATH', 'MID', 60, false],
  [/震え|母|国へ|死にとうない|南無/, 'ASHIGARU_YOUNG', 'FEAR', 'CALM', 'LOW', 90, false],
  [/なり！$|が家来/, 'SAMURAI', 'NANORI', 'HEAVY', 'MID', 40, false],
  [/討ち取|首|仕留め/, 'SAMURAI', 'TRIUMPH', 'HEAVY', 'MID', 20, false],
];
const cache = new Map();
export function voiceTag(text) {
  const t = String(text || '');
  if (cache.has(t)) return cache.get(t);
  let tag = { speaker: 'ASHIGARU', emotion: 'COMBAT', state: 'HEAVY', distance: 'NEAR', priority: 'LOW', cooldown: 25, subtitle: false, text: t };
  for (const [re, speaker, emotion, state, priority, cooldown, subtitle] of RULES) if (re.test(t)) { tag = { speaker, emotion, state, distance: priority === 'HIGH' ? 'MID' : 'NEAR', priority, cooldown, subtitle, text: t }; break; }
  cache.set(t, tag);
  return tag;
}
// 確かめ用：声の束の全部の言葉に付けた札の数え（役・気持ちごと）
export function voiceTagCensus(lines) {
  const n = {};
  for (const [text] of lines || []) { const g = voiceTag(text); const k = g.speaker + '/' + g.emotion; n[k] = (n[k] || 0) + 1; }
  return n;
}
