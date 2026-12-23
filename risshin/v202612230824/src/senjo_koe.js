// ======================================================================
// 戦場の武将の声（kaito 12/09「戦場の武将からセリフが出るように」②）
//   名のある将（敵味方とも）が斬り合いに入った時、本人がその将の 32m 内にいれば、
//   その将が自分の一言を叫ぶ（史実・軍記の逸話から。出所 docs/books/sekigahara_neta.md＝関原軍記大成）。
//   一人の将は一戦に二度まで（当たった時・隊が半ば崩れた時）。叫びは十二秒に一度まで。字の説明・選ぶ画面は足さない
//   （台詞は rt.say の門をそのまま通す）。関ヶ原で作り、戦を足す時は ON_IDS に足す。?senkoe=0 で前・=all で全戦（場の一言）。
// 入れ方：battle.js の update で毎コマ tick(rt, dt)。
// ======================================================================
const OFF = typeof location !== 'undefined' && /[?&]senkoe=0(&|$)/.test(location.search);
const ALL = typeof location !== 'undefined' && /[?&]senkoe=all(&|$)/.test(location.search);
export const ON_IDS = new Set(['k06_sekigahara']);
const HEAR = 32;      // 本人がこの内にいれば聞こえる
const FIGHT = 12;     // 将のまわりにこの内の敵がいれば「当たった」
const GAP = 12;       // 叫びの間（秒）

// [当たった時, 隊が半ば崩れた時]
const LINES = {
  // 西軍
  '石田三成': ['狼煙を上げよ！　南宮山にも松尾山にも、今こそ内府の旗本へかかれと伝えよ！', '……なぜ動かぬ。毛利も、小早川も'],
  '島左近': ['かかれ、かかれぇっ！　黒田の旗を柵へ寄せるな！', '左近はまだ倒れぬぞ！　者ども、押し返せ！'],
  '宇喜多秀家': ['福島を討て！　太閤の御恩を忘れた者に後れを取るな！', '金吾め……あの裏切り者だけは許さぬ！'],
  '明石全登': ['宇喜多の槍は一万七千、押し返せ！', '殿を落とせ！　ここは全登が支える！'],
  '大谷吉継': ['今日、秀秋を討ち取らねば骨髄に徹して口惜しい。旗本を目がけて斬り入れ！', '五助、この首は敵に渡すな。皆は金子を路銭にして散れ'],
  '平塚為広': ['刑部さまの陣へは一歩も寄せさせぬ！　平塚の十文字を見よ！', 'この槍、汝が重宝にせよ！　いざ来れ！'],
  '戸田勝成': ['戸田の槍、ここにあり！', '槍は落とした……ええい、太刀で参る！'],
  '木下頼継': ['父上の陣を守れ！　小早川を通すな！', '退くな、大谷の名を汚すな！'],
  '大谷吉治': ['父上の陣を守れ！　小早川を通すな！', '大谷の旗が見えぬ……ここで討ち死にじゃ！'],
  '小西行長': ['島津殿はまだ動かぬか……ならば小西だけでも当たる！', '崩れるな！　平壌の戦を思い出せ！'],
  '島津義弘': ['島津は島津の戦をする。陣へ寄る者だけを討て！', '前に来るは大将ぞ、撃ち落とせ！　敵の真ん中を抜けて退く！'],
  '島津豊久': ['叔父上を落とせ！　ここは豊久が支える！', '豊久はここまでじゃ……叔父上、薩摩へお帰りあれ！'],
  '長寿院盛淳': ['我こそ兵庫入道なり！　最期の合戦ぞ！', '千騎が一騎になるとも、殿を薩摩へ帰せ！'],
  // 東軍
  '黒田長政': ['十五人の者、わしの側を離れるな！　首は捨てよ、石田の旗だけを見よ！', '左近め、まだ倒れぬか……押せ、押せ！'],
  '細川忠興': ['与一郎、興秋、遅れるな！　細川の槍を見せよ！', '石田の首はわしが挙げる！　玉の仇じゃ！'],
  '福島正則': ['福島の者ども、ここで退けば末代までの恥ぞ！', 'まだまだ！　福島の槍、退きはせぬぞ！'],
  '井伊直政': ['赤備え、続け！　徳川の先手は井伊じゃ！', '島津を逃がすな！　追え、追えっ！'],
  '松平忠吉': ['舅殿に続け！　徳川の名を汚すな！', '島津を追う！　者ども、遅れるな！'],
  '本多忠勝': ['蜻蛉切の前に立つ者は無いか！', '慌てるな。槍を揃えて押し包め'],
  '藤堂高虎': ['大谷の陣の横を突け！　脇坂らはもうじき動く！', '湯浅五助か……名ある者じゃ、首を取れ！'],
  '京極高知': ['藤堂殿に遅れるな！　大谷へ当たれ！', '大谷の陣が揺れておる、押せ！'],
  '小早川秀秋': ['大谷の陣へ、かかれ！　貝を吹け、旗を立てよ！', '……もう戻れぬ。押せ、押し切れ！'],
  '脇坂安治': ['大谷の陣へ、槍を返せ！', '刑部殿……許されよ！'],
  '加藤嘉明': ['賤ヶ岳の槍、錆びてはおらぬぞ！', '石田の陣へ詰めよ！'],
  '金森長近': ['年寄りの槍を侮るな！', 'まだ馬には乗れるわ！　続け！'],
  '可児才蔵': ['笹の才蔵じゃ！　首には笹を咥えさせておけ！', 'まだ首が足らぬ！'],
};
// 場の一言（名の表に無い将・ほかの戦）
const PLAIN = ['者ども、かかれぇっ！', '我に続け！　槍を揃えよ！', '退くな、押し返せ！', '一歩も引くな！　ここが死に場所ぞ！'];
const PLAIN_LOW = ['崩れるな！　固まれ！', 'まだじゃ、まだ負けてはおらぬ！', '旗を立て直せ！　集まれ！'];

const alive = (u) => u && u.alive && !u.gone;
const on = (rt) => !OFF && (ALL || ON_IDS.has(rt?.def?.key || rt?.def?.id));
const short = (n) => String(n || '').replace(/^.* /, '');

function lineFor(S, u, low) {
  const L = LINES[short(u.name)];
  if (L) return L[low ? 1 : 0];
  if (!ALL) return null;   // 関ヶ原では表の将だけ叫ぶ（名の無い将は既存の場の声に任せる）
  const A = low ? PLAIN_LOW : PLAIN;
  return A[(S.n++) % A.length];
}

function groupLow(u) {
  const g = u.group;
  if (!g || !g.units || !g.units.length) return false;
  const n0 = g.initial || g._senkoeN0 || (g._senkoeN0 = g.units.length);
  let a = 0;
  for (const m of g.units) if (alive(m)) a++;
  return a <= n0 * 0.5;
}

// 本当に斬り合っている（敵が通りがかっただけでは叫ばない）：将か、その隊の二人以上が打ちかかっている
function engaged(u) {
  if (u.atk || u.swing) return true;
  const g = u.group;
  if (!g || !g.units) return false;
  let f = 0;
  for (const m of g.units) if (m.alive && (m.atk || m.swing)) { if (++f >= 2) return true; }
  return false;
}

export function tick(rt, dt) {
  if (!on(rt) || rt.over || !rt.army || !rt.player?.u || rt.def?.town || rt.def?.dojo || rt.tut) return;
  const S = rt._senkoe || (rt._senkoe = { said: new Map(), next: 30, chk: 0, n: 0 });
  const P = rt.player.u;
  if (!alive(P) || (rt.t || 0) < S.next) return;
  if ((S.chk -= dt) > 0) return;
  S.chk = 0.5;
  let best = null, bd = HEAR, bLow = false;
  rt.army.forNear(P.pos.x, P.pos.z, HEAR, (u) => {
    if (u.isPlayer || u.type !== 'busho' || !u.name || !alive(u)) return;
    if (u.civ || u.isTomo || u.noTalk || u.woundOut || u.group?.hidden) return;
    const k = S.said.get(u) || 0;
    if (k >= 2) return;
    const low = groupLow(u);
    if (k === 1 && !low) return;      // 二度目は隊が半ば崩れてから
    const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
    if (d >= bd) return;
    if (!engaged(u)) return;
    let foe = false;
    rt.army.forNear(u.pos.x, u.pos.z, FIGHT, (o) => { if (!foe && o.alive && o.team !== u.team && !o.civ && !o.fleeing) foe = true; });
    if (!foe) return;
    bd = d; best = u; bLow = k === 1 || (low && !u.fleeing);
  });
  if (!best) return;
  const k = S.said.get(best) || 0;
  const line = lineFor(S, best, bLow);
  S.said.set(best, bLow ? 2 : k + 1);
  if (!line) return;
  S.next = (rt.t || 0) + GAP;
  rt.say(short(best.name), line, 3.2);
}
