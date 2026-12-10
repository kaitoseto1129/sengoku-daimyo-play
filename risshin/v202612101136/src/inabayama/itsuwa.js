// ======================================================================
// 稲葉山の逸話（renraku 12/09 kaito「本の濃さは特別ミッションにしなくていい。その場に居合わせた時に演出として起きれば『わかってるな』となる」）
//   出所：docs/books/nobunaga_shinobi_01.md 53・66 行目（竹中半兵衛は十六人〔二十人足らず〕の手勢で、病の弟の見舞いと見せて
//         主の龍興がいる稲葉山城を中から乗っ取った。「一度は二十人足らずに取られた城」）と
//         docs/books/nobunaga_shinobi_02.md 第26話（秀吉が半兵衛を口説き、半兵衛は秀吉の与力になる）。
//   任務にしない。字の説明も出さない。本人が本丸の段（step 4）で本丸の 34m 内に上がり、藤吉郎が 20m 内に居る時だけ一度起きる。
//   斬り合いの最中（7m 内に敵）は起こさない。?k_hanbe=0 で前（起きない）。
//   町の段の始めに組頭が「三年前、十数人で乗っ取った」と言う（K494）。ここはその答えを主殿の前で回収する（同じ事を繰り返さない）。
//   起きる事：藤吉郎が足を止めて主殿を見上げ、半兵衛が歩いた庭だと語る → 近くの木下の足軽も主殿を見上げて驚く
//            → 藤吉郎「あの知恵、いずれ貰い受けたい」（第26話の伏線）。十一秒で元の歩みへ戻す。
// 入れ方：b_inabayama.js の update で tick(rt, dt, { HON })（k15Hon.tick の隣）。
// ======================================================================
import { isEn, addEn } from '../i18n.js';

const OFF = typeof location !== 'undefined' && /[?&]k_hanbe=0(&|$)/.test(location.search);
const HON_NEAR = 34;    // 本丸の真ん中から本人がこの内
const KINO_NEAR = 20;   // 藤吉郎から本人がこの内
const LEN = 11;         // 演出の長さ（秒）
const alive = (u) => u && u.alive && !u.gone && !u.dying && !u.downed && !u.woundOut && !u.evacuatedWound;

const L1 = '着いたぞ。ここが主殿じゃ。半兵衛は病の弟の見舞いの顔で、この庭を歩いたのよ';
const L2 = 'たった十六人で、ここを……。わしらは一万を超えて、ようやく登ってきたのに';
const L3 = '力では一万、知恵では十六人。……あの男、いずれ織田に貰い受けたいものよ';
if (isEn()) addEn([
  [L1, 'Here it is, the main hall. Hanbei walked this very yard pretending to visit his sick brother.'],
  [L2, 'Only sixteen men, all the way here... We are over ten thousand and barely made the climb.'],
  [L3, 'Ten thousand by force, sixteen by wit... One day I want that man for the Oda.'],
]);

function foeNear(rt, P, r) {
  let f = false;
  rt.army.forNear(P.x, P.z, r, (o) => { if (!f && o.alive && !o.gone && o.team !== rt.player.u.team && !o.civ && !o.fleeing) f = true; });
  return f;
}

function start(rt, F, C) {
  const k = F.kinoU, P = rt.player?.u;
  if (!alive(k) || !P || !alive(P)) return;
  if (Math.hypot(P.pos.x - C.HON.x, P.pos.z - C.HON.z) > HON_NEAR) return;
  if (Math.hypot(P.pos.x - k.pos.x, P.pos.z - k.pos.z) > KINO_NEAR) return;
  if (k.atk || foeNear(rt, P.pos, 7) || foeNear(rt, k.pos, 6)) return;
  F.inabaHanbe = { t: 0, ph: 1, k, look: [] };
}

// 主殿の方へ向く（歩みを止めるのは藤吉郎だけ。足軽は向きだけ）
const faceHon = (u, C) => { u.heading = Math.atan2(C.HON.x - u.pos.x, C.HON.z - u.pos.z); };

function step(rt, dt, F, C) {
  const S = F.inabaHanbe;
  if (!S || S.ph === 9) return;
  S.t += dt;
  const k = S.k;
  if (!alive(k) || F.ending || rt.over || S.t > LEN + 2) { S.ph = 9; return; }
  if (k.atk || foeNear(rt, k.pos, 5)) {
    // 敵が寄ったら語りを打ち切り、斬り合いに任せる
    S.ph = 9; return;
  }
  if (S.t < LEN) { k.moveTo = null; k.moving = 0; faceHon(k, C); }
  for (const u of S.look) if (alive(u) && !u.atk && !u.moveTo) faceHon(u, C);
  if (S.ph === 1 && S.t >= 0.5) {
    S.ph = 2;
    rt.say('木下藤吉郎', L1, 3.6);
  } else if (S.ph === 2 && S.t >= 4.2) {
    S.ph = 3;
    // 近くの木下の足軽が主殿を見上げる
    const P = rt.player.u.pos;
    S.look = (F.kino?.units || []).filter((u) => u !== k && alive(u) && !u.atk && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 16).slice(0, 6);
    rt.say('足軽', L2, 3.2);
  } else if (S.ph === 3 && S.t >= 7.6) {
    S.ph = 4;
    rt.say('木下藤吉郎', L3, 3.4);
  } else if (S.ph === 4 && S.t >= LEN) {
    S.ph = 9;
  }
}

export function tick(rt, dt, C) {
  if (OFF || !rt.player?.u || rt.ended || rt.aftermath) return;
  const F = rt.flags;
  if (F.step === 4 && !F.sig && !F.inabaHanbe && (F._inabaHanbeT || 0) <= rt.t) { F._inabaHanbeT = rt.t + 0.5; start(rt, F, C); }
  step(rt, dt, F, C);
}
