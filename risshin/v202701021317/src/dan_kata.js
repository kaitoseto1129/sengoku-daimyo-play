// K1848 段の型の表（12/30 司令塔「戦ごとに文を書かない。段の型の表を一つ作り、戦の表から札を作る」・紙 docs/specs/k1848_dan_kata_1230.md）
//   b_depth.js の段（kind: move・fight・hold）が札を出す三か所だけがここを通る。型ごとに「場所（label か title）＋する事の一語」を作る。
//   十八字に収まらない時・場所の名が無い時は null を返し、前の字（o.obj）のまま。判定・bot・英語の表は元のまま。
//   ?k1848kata=1 の時だけ（既定は切。aimi の札の部品 K1848 と目で比べてから既定を決める）
const ON = typeof location !== 'undefined' && /[?&]k1848kata=1(&|$)/.test(location.search);
const MAX = 18;

// 型の表：見分け・する事の一語。ピンは今のまま（C.at）・進みは今のまま（goal_count.js）
export const DAN_KATA = {
  yoseru: { kind: 'move', verb: (p) => `${p}へ進め` },
  utsu: { kind: 'fight', verb: (p, name) => `${name}を討て` },        // 的の組に名の有る将が居る
  oshikaesu: { kind: 'fight', verb: (p, name) => name ? `${p}で${name}を破れ` : `${p}の敵を破れ` },
  mamoru: { kind: 'hold', verb: (p) => `${p}を守れ` },
  sukuu: { kind: 'hold', verb: (p) => `${p}を助けよ` },            // 元の字が「助け・救・加勢」を言う守りの段（「黒田勢を助けよ」を「守れ」にしない）
};

const bushoOf = (g) => (g?.units || []).find((u) => u?.type === 'busho' && u.name);

export function danKata(kind, o, C) {
  if (kind === 'move') return 'yoseru';
  if (kind === 'hold') return /(助けよ|救え|加勢せよ|助けに行け)$/.test(typeof o?.obj === 'string' ? o.obj : '') ? 'sukuu' : 'mamoru';
  if (kind === 'fight') return bushoOf(C?.groups?.[0]) ? 'utsu' : 'oshikaesu';
  return null;
}

// 札の字。null なら前の字のまま
export function kataFuda(kind, o, C) {
  if (!ON || !o) return null;
  const k = danKata(kind, o, C); if (!k) return null;
  const place = String(o.label || o.title || '').replace(/[　 ]+/g, '').replace(/(から|まで|で|に|へ|を|の|は|より)$/, '');   // 「長浜の浜道で」→「長浜の浜道」（「でを守れ」にしない）
  if (!place || /[、。,]/.test(place)) return null;   // 名に読点の入る label（「雪の街道で、」の類）は使わない
  const g = C?.groups?.[0], name = String((k === 'utsu' ? bushoOf(g)?.name : g?.name) || '').replace(/^.* /, '').replace(/[　 ]+/g, '');
  if (k === 'utsu' && !name) return null;
  const t = DAN_KATA[k].verb(place, name);
  return t.length <= MAX ? t : null;
}

// 段の型の表の外の戦（ninmu10_words.js の字の表を通る 185 戦）も、札が十八字を超える時は、終わりの一節（場所と下知）だけを出す。
//   行き先はピンが示す。「次の下知に備えよ」「確認せよ」の類の曖昧な一節になる時と、八字より短い・十八字より長い時は前の字のまま。?k1848kata=1 の時だけ
const VAGUE = /下知に備え|確認せよ|持ち場を確かめ|待て$|備えよ$|控えよ$/;
// hud.update から毎コマ呼ばれるので、前と同じ字なら前の答えを返す（毎コマ配列を作らない・K1845 の一）
let lastIn = null, lastOut = null;
export function kataMijikaku(t) {
  if (!ON || typeof t !== 'string' || t.length <= MAX) return t;
  if (t === lastIn) return lastOut;
  const p = t.split(/[、。]/).map((x) => x.trim()).filter(Boolean), last = p[p.length - 1] || '';
  // 前の一節が「〜を、」で終わる時は、終わりの一節に的が無い（「上杉の車懸りを、本陣の前で受け止めよ」→「本陣の前で受け止めよ」は誰をが消える）ので替えない
  const prev = p[p.length - 2] || '';
  lastIn = t;
  lastOut = last.length >= 8 && last.length <= MAX && /[えよれけせてろめべ]$/.test(last) && !VAGUE.test(last) && /[をにへ]/.test(last) && !/を$/.test(prev) ? last : t;
  return lastOut;
}
