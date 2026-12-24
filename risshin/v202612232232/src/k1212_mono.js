// 12/12 全戦の物差し（docs/specs/all_battles_friend_rules_1212.md）の問い1「任務は一戦に3〜6つ・同じ任務が二度出ない」の共通の部品。
//   戦の定義に missionGroups: [[正規表現, '任務の名'], ...] を書くと、細かい段の札（主の任務）を、その名の一つの任務にまとめて出す。
//   段の判定・ピン・敵の動きは変えない（札の字と id だけ）。合わない字（討死・失敗の札など）はそのまま出す。
//   「あと24秒」のような数え札は、任務の下の進みの字（progress）に移す。?k1212mono=0 で前。
export const K1212MONO = typeof location === 'undefined' || !/[?&]k1212mono=0/.test(location.search);

export function monoGroup(groups, text) {
  if (!K1212MONO || !groups || typeof text !== 'string') return null;
  for (let i = 0; i < groups.length; i++) if (groups[i][0].test(text)) return { gid: 'mono' + i, title: groups[i][1], i };
  return null;
}

// 段の札の中の数え（あと〇秒・〇/〇人）を進みの字にする
export function monoCount(text) {
  const s = /あと\s*(\d+)\s*秒/.exec(text);
  if (s) return `あと${s[1]}秒`;
  const n = /(\d+)\s*[/／]\s*(\d+)/.exec(text);
  return n ? `${n[1]}/${n[2]}` : '';
}

// 右上の一行（def.missionHeading）も同じ任務の名へ。頭の丸数字はまとめた任務の番号に付け直す
export function monoHeading(groups, fn) {
  return (rt) => {
    const h = fn(rt);
    if (!K1212MONO || typeof h !== 'string' || !h) return h;
    const num = /^[\u2460-\u2473]/.test(h), g = monoGroup(groups, h.replace(/^[\u2460-\u2473]\s*/, ''));
    return g ? (num ? String.fromCharCode(0x2460 + g.i) : '') + g.title : h;
  };
}
