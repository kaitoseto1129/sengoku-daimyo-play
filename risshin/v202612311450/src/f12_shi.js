// 12/27 K1725（kaito「討死と討ち取ったりが二つでる」・12/29 から既定は入・?f12shi=0 で前）：名のある将一人の死に、知らせは一つだけ。
//   死の知らせは三つの口から出ていた：戦ごとの見出し（rt.banner「松井宗信 討ち取ったり」）・皆の見出し（battle.js onKill の「〇〇 討ち死に」）・
//   声と知らせの一行（rt.bark：killCry の「討ち取ったり！」・senkyo の「敵将〇〇、討死」）。互いを知らず、桶狭間の松井宗信は同じ秒に二つ出た（tools/f12_shi_probe.mjs）。
//   見出しと一行が画面へ出る直前（battle.js banner・bark）と皆の見出しをここへ通し、同じ名の死の知らせは戦の中で一度だけ出す（先に出た物が残る）。
//   皆の見出しは 1.2 秒待ってから出す（戦ごとの見出しは討った時か 0.6 秒後に出るので、そちらを残す）
const qs = typeof location !== 'undefined' ? location.search : '';
export const F12SHI = !/[?&]f12shi=0(&|$)/.test(qs);   /* 12/29 kaito2 毎時二：既定を入（?f12shi=0 で前） */
const DEATH = /討ち取|討取|討死|討ち死|討たれ|首を挙|果て/;
const bare = (n) => String(n || '').trim().replace(/^.*\s/, '');
// 討たれた名を覚える（onKill の始め。知らせより先）
export function shiDead(rt, name) {
  const n = bare(name); if (n.length >= 2) (rt._f12shiDead ||= new Set()).add(n);
}
// 画面へ出す直前に呼ぶ。出してよければ true（出した事として覚える）・同じ名の死の知らせが出ていれば false
//   name を渡さない時は、文の中の討たれた名を拾う。名の分からない死の文は覚えるだけで止めない
export function shiGate(rt, text, name) {
  const s = String(text || '');
  if (!DEATH.test(s)) return true;
  const said = rt._f12shiSaid ||= new Set(), log = rt._f12shiLog ||= [];
  const names = name ? [bare(name)] : [...(rt._f12shiDead || [])].filter((n) => s.includes(n));
  for (const n of names) if (said.has(n) || log.some((x) => x.includes(n))) return false;
  for (const n of names) said.add(n);
  log.push(s); if (log.length > 40) log.shift();
  return true;
}
