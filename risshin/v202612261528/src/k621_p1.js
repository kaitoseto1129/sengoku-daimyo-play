// K621 P1（kaito 11/21 音の要件書 docs/kaito_sound_1121.md）の残り三つの決まりごと。何も import しない（node の試しがそのまま読む）。
//   ①矢が地面に落ちる音（?k621ya=0 で前）②手当ての場の音（治療所：水・布・息・短いうめき・手当てする者の一言。?k621te=0 で前）
//   ③四将（信長・家康・信玄・謙信）の専用の声（?k621sho=0 で前）。
//   音の元は足さない：①②の水と布は audio.js の合成、うめきと一言と下知は今ある録り（asset_voice*.js）。
const flag = (name) => !(typeof location !== 'undefined' && new RegExp('[?&]' + name + '=0(&|$)').test(location.search));
export const K621YA = flag('k621ya'), K621TE = flag('k621te'), K621SHO = flag('k621sho');

// ① 鳴らす音の名。土（projectile_cover の type 'dust'）に落ちた矢だけ「トッ・サッ」。木は今の thunk、ほか（弾など）は今の hit
export function impactSound(type, arrow) {
  if (type === 'wood') return 'thunk';
  return K621YA && arrow && type === 'dust' ? 'arrowGround' : 'hit';
}

// 静かな段（本能寺の前夜・夜明けの静けさ K445、霧の対陣など）。この間は手当ての音も四将の下知の声も出さない
export const quietStage = (f) => !!(f && (f.beforeWar || f.hush || f.quiet || f.k15stage === 'zenya' || f.k15stage === 'shizuka'));

// ② 手当ての場：布→水→布→息かうめき の順に、間をあけて一つずつ
export const TEATE_GAP = 3.2;      // 秒
export const TEATE_AFTER = 9;      // 立て直しの段で布を巻いた後に続ける秒
export const TEATE_WORD = '傷を縛りまする。ご無理なさいますな';   // 今ある録り（話し手＝人足）。戦に一度
const teateState = (rt) => rt._k621te || (rt._k621te = { next: 0, until: 0, n: 0, said: false });
const teateHushed = (rt) => !K621TE || !rt || rt.over || !rt.def || rt.def.town || rt.def.dojo || !rt.player?.u?.alive || quietStage(rt.flags);
// 布を巻いた時（treatWounds が通った時）
export function teateStart(rt) {
  if (teateHushed(rt)) return;
  teateState(rt).until = rt.t + TEATE_AFTER;
}
// 毎コマ呼んでよい。atPost＝退き場で手当てを受けている。鳴らした音の名を返す（鳴らさなければ null）
export function teateTick(rt, atPost, sfx) {
  const S = rt?._k621te;
  if (!atPost && !(S && rt.t < S.until)) return null;
  if (teateHushed(rt)) return null;
  const s = S || teateState(rt);
  if (rt.t < s.next) return null;
  s.next = rt.t + TEATE_GAP;
  const step = s.n++ % 4;
  if (step === 1) {
    // 手当てする者の一言（録りがまだ読めていなければ、次の回にもう一度）
    if (!s.said && rt.warSpeech?.line('人足', TEATE_WORD, rt.player.u)) s.said = true;
    sfx('teateMizu', 0.8); return 'teateMizu';
  }
  if (step === 3) {
    if (rt.warSpeech?.hurt?.(rt.player.u.pos)) return 'hurt';   // 短いうめき（今ある傷の声の録り）
    sfx('hurtGasp', 0.7); return 'hurtGasp';
  }
  sfx('teateNuno', 0.8); return 'teateNuno';
}

// ③ 四将。声は今ある兵の短い声の録り（asset_voice.js の四声）から一人ずつ割り当てる（本人のために録った声ではない）。
//   voice＝asset_voice.js の話し手の番号（0 玄野・1 剣崎・2 雀松・3 麒ヶ島か玄野の地声）、rate＝高さ
export const SHOGUN = {
  nobunaga: { re: /(信長)(公)?$/, voice: 1, rate: 0.96 },
  ieyasu: { re: /(家康)(公)?$/, voice: 2, rate: 0.93 },
  shingen: { re: /(信玄|晴信)(公)?$/, voice: 0, rate: 0.84 },
  kenshin: { re: /(謙信|政虎|輝虎)(公)?$/, voice: 3, rate: 0.9 },
};
export const SHOGUN_GAP = 8;    // 同じ将の下知の声は八秒あける
export const SHOGUN_FAR = 70;   // これより遠くへは生の声を届けない（要件書：遠くは旗・使番・法螺）
export function shogunOf(speaker) {
  const s = String(speaker || '').replace(/（.*?）/g, '');
  for (const k in SHOGUN) if (SHOGUN[k].re.test(s)) return k;
  return null;
}
// 録りの無い台詞は、台詞の中に同じ下知の言葉がある時だけ、その言葉を声にする（違う言葉は言わせない）
const COMMAND = /(かかれ|掛かれ|退くな|退け|進め|押せ|続け)(え|い)?(?=[！!。、　\s]|$)/;
export function shogunWord(text) {
  const m = COMMAND.exec(String(text || ''));
  if (!m) return null;
  return (m[1] === '掛かれ' ? 'かかれ' : m[1]) + '！';
}
