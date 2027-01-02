// 名乗りと勝ち名乗り。兵を増やさず、肉声は焼いた一人分を使い回す。
import { GENERALS } from './units_data.js';
import { hearName } from './battle_merit.js';
import { F12SHI } from './f12_shi.js';   // 12/27 K1725

const HOUSES = { oda: '織田', tokugawa: '徳川', takeda: '武田', akazonae: '武田', imagawa: '今川', saito: '斎藤', azai: '浅井', asakura: '朝倉', mori: '毛利', uesugi: '上杉', okudaira: '奥平', hojo: '北条', shimazu: '島津' };
// 名のない侍だけの仮の呼び名。実在の武将の名や所属を書き換えない。
const NAMES = ['源六', '平八', '彦七', '新八', '又六', '弥三郎', '喜助'];
function enabled(rt) { return !rt.over && !rt.def.town && !rt.def.dojo && !rt.flags.quiet; }
function samurai(u) { return u && !u.civ && !u.isStruct && !u.fleeing && !u.group?.routed && (u.type === 'samurai' || u.type === 'busho' || u.type === 'cavalry'); }
export function nameLine(rt, u) {
  let fallback = u.id % NAMES.length;
  if (NAMES[fallback] === rt.G.name) fallback = (fallback + 1) % NAMES.length;
  const name = u.isPlayer ? rt.G.name : u.name || NAMES[fallback];
  // 大名本人を自家の家来と呼ばない。連合軍の大将を別家の主とも決めつけない。
  if (u.isTaisho || GENERALS[name]?.lord) return `${name}なり！`;
  const house = HOUSES[u.group?.faction];
  return house ? `${house}が家来、${name}なり！` : `${name}なり！`;
}
export function cryCaption(rt, pos, text) {
  if (!enabled(rt) || !rt.player.u.alive || rt.distTo(pos) > 40 || (rt.soldierCallT ?? -99) + 8 > rt.t) return;
  // 兵の短い声と同じ時計。溜めず、その場で一行だけ出す。
  rt.soldierCallT = rt.t;
  rt.bark(text);
}
// 11/19 K365（敵将の見せ場）：本人へ自ら挑む敵の名のある将も、最初の一太刀の前に一度だけ名乗る（army_think の挑み）
const challenger = (rt, u, t) => u.name && u.type === 'busho' && t && t === rt.player.u && u.team !== t.team;
export function nameCry(rt, u, t) {
  // 乱戦では名乗らない。一騎打ちの相手と、本人へ挑む名のある将だけが名を告げる。
  if (!enabled(rt) || !samurai(u) || u.battleNamed || (rt.army.duel?.foe !== u && !challenger(rt, u, t))) return;
  u.battleNamed = true;
  u.nameUntil = rt.army.time + 1.8;
  u.announced = true;
  u.annT = rt.t;
  // 遠くで名乗った声は、近づいてから聞いたことにしない。
  if (u.team !== rt.player.u.team && rt.distTo(u.pos) <= 24 && !rt.army.wallBetween(rt.player.u.pos, rt.player.u.team, u.pos)) hearName(rt, u);
  const text = u.nanori ? u.nanori.split(/[！!]/, 1)[0].slice(0, 30) + '！' : nameLine(rt, u);
  // 焼いた名乗りの声がある名は、字幕と一緒にその声で（無ければ母音の合成）
  rt.warSpeech?.at(u.pos);
  if (!rt.warSpeech?.canName(text)) rt.warVoices.call('nanori', u.pos);
  cryCaption(rt, u.pos, text);
}
export function beforeMelee(rt, u, target) {
  if (!enabled(rt) || !samurai(u) || target.isStruct || target.civ) return true;
  if (rt.army.duel?.foe !== u && !challenger(rt, u, target)) return true;
  nameCry(rt, u, target);
  // 名乗る本人だけが構える。隊の命令・陣形や相手の攻撃は止めない。
  if (u.nameUntil > rt.army.time) { u.guarding = Math.max(u.guarding || 0, 0.2); return false; }
  return true;
}
// 12/27 kaito「討死と討ち取ったりが二つでる」（連絡帳 21:50・docs/specs/death_root_1227.md 三回目）：一人の死に知らせは一つ。死の知らせの道（見出し banner・知らせ bark・台詞 say・勝ち名乗り killCry）は皆ここを通る。
//   名のある者が倒れたら名を覚え（deathName）、その名の入った死の文が 10 秒内に二度目なら出さない。見出しはいつも通す（大きな出来事の主役）。?death1227=1 の陰
const D1227C = false;   // 12/27 四回目：死の知らせを止める手は F12 の ?f12shi（f12_shi.js・K1725）へ渡した（連絡帳 18:40）。ここは二重を数えるだけ（rt._deathDup）
const DEATH_RE = /討死|討ち死に|討たれ|討ち取/;
export function deathName(rt, v) { if (v?.name && !v.isPlayer) (rt._deathNames || (rt._deathNames = new Map())).set(v.name, rt.t); }
// 返り true＝この名の死はもう知らせた（出さない）。pass＝見出し（覚えるだけで止めない）
export function deathOnce(rt, text, pass = false) {
  if (!rt._deathNames || !DEATH_RE.test(text = String(text ?? ''))) return false;
  const S = rt._deathSaid || (rt._deathSaid = new Map()); let dup = false;
  for (const [nm, t0] of rt._deathNames) {
    if (rt.t - t0 > 30) { rt._deathNames.delete(nm); S.delete(nm); continue; }
    if (!text.includes(nm)) continue;
    if (S.has(nm) && rt.t - S.get(nm) < 10) { dup = true; if (!pass) { const k = D1227C ? '_deathCut' : '_deathDup'; rt[k] = (rt[k] || 0) + 1; } } else S.set(nm, rt.t);
  }
  return dup && !pass && D1227C;   // 旗なしは数えるだけ（rt._deathDup＝同じ名の死の知らせが 10 秒内に二度。me_gate の dd）
}
export function killCry(rt, victim, killer) {
  // 11/19 K365：名のある敵将を討った時も勝ち名乗り（総大将だけでなく）
  if (!(victim.isTaisho || victim.name && victim.type === 'busho') || victim.alive || victim.killAnnounced || !enabled(rt) || !killer?.alive || killer.isStruct || killer.civ || victim.civ || victim.isStruct || victim.team === killer.team || (killer.killCryT ?? -99) + 8 > rt.t) return;
  victim.killAnnounced = true;
  killer.killCryT = rt.t;
  rt.warSpeech?.at(killer.pos);
  if (!rt.warSpeech?.ready) rt.warVoices.call('utchi', killer.pos);
  if (victim.name) { const S = rt._deathSaid || (rt._deathSaid = new Map()); if (S.has(victim.name) && rt.t - S.get(victim.name) < 10) rt._deathDup = (rt._deathDup || 0) + 1; else S.set(victim.name, rt.t); }   // 数えるだけ（me_gate の dd）。止めるのは F12 の ?f12shi（K1725）
  // 12/27 K1725（?f12shi=1）：誰を討ったかを声に入れる（一人の死に知らせ一つ。f12_shi.js が同じ名の二つ目を止める）
  const say = () => cryCaption(rt, killer.pos, `${killer.isPlayer ? rt.G.name : killer.name || (killer.team === rt.player.u.team ? '味方の兵' : '敵の兵')}「${F12SHI && victim.name ? String(victim.name).replace(/^.*\s/, '') + '、' : ''}討ち取ったり！」`);
  //   旗の時は 1.2 秒待つ（戦ごとの見出し・筆の字「〇〇 討ち取ったり」を先に出し、出ていれば bark の口で止まる）
  if (F12SHI) rt.after(1.2, () => { if (!rt.over && killer.alive) say(); }, true); else say();
}
