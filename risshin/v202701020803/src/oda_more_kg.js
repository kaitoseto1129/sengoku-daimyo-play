// K674（11/26 クラウドせ・一戦10任務）：金ヶ崎の退き口に、退き口へ着いた後の史実の続きの段を足す（tokugawa_more.js の moreSteps）。
//   史実：元亀元年（1570）四月、浅井の離反で信長は金ヶ崎から若狭の道を朽木越えで京へ退いた。木下・明智・池田らの殿は
//   敦賀から関峠・佐柿（国吉城の粟屋勝久が織田方で守った）・熊川を経て退き、朝倉の追手と道筋の地侍の落ち武者狩りを受けた
//   （『信長公記』巻三 A・『朝倉始末記』B・美浜町の国吉城の解説 C。道筋の細かな戦いは推）。
//   字は任務の一行と台詞だけ。退きの元の仕組み（退き口の待ち・追手の波・負けの決着）は続きの段の間は止める。
import { moreSteps, S, A, G, B } from './tokugawa_more.js';
import { inViewSpot } from './spawn_sight.js';

const C = (n) => ({ type: 'cavalry', n });
// 12/03 クラウドわ（K582 一戦の長さ）：act bot --mobile 1074秒・Web 版 1201秒。本筋は約744秒で退き口に着き、続きの六戦が五十秒の上限まで
//   延びて約330秒足されていた→一つ三十秒まで・後の手は十四秒で（設楽原・越前一向と同じ型。段の数は K674 のまま）
const F = (title, sub, obj, who, said, foes, t2, said2, foes2) => ({ fight: { title, sub, obj, say: [[who, said]], foes, limit: 30,
  later: t2 ? [{ t: Math.min(t2, 14), say: said2, foes: foes2 || [] }] : [] } });

const KG_MORE = { faction: 'asakura', flag: 'asakura', rows: [
  { dur: 4, rest: [['木下藤吉郎', '朝倉はまだ追って来る。道を守り、国吉城まで退くぞ！']] },
  F('若狭への道の口', '道の口へ追いすがる朝倉の先手', '若狭への道の口で朝倉の先手を討て', '朝倉の侍', '織田の殿を逃がすな。道の口で押し包め！',
    [{ name: '朝倉の先手', list: [S(2), A(10)] }], 30, ['織田の侍', '後ろから新手が来る！'], [{ name: '朝倉の二の手', list: [S(1), A(7)], dir: 0.6 }]),
  F('道を断つ騎馬', '先回りする朝倉の馬', '道の先で槍を揃え、朝倉の騎馬を止めよ', '朝倉の騎馬武者', '先へ回れ！　織田の退き道を塞げ！',
    [{ name: '朝倉の騎馬', list: [S(1), A(4), C(4)], dir: -0.5 }], 30, ['足軽', '槍を揃えよ。馬の足を止めるのじゃ！'], [{ name: '騎馬の後の足軽', list: [A(7)], dir: -0.2 }]),
  F('関峠の落ち武者狩り', '峠の林に潜む地侍', '関峠の林で、落ち武者を狙う地侍を払え', '地侍', '負けて退く兵じゃ。具足も刀も剥いでしまえ！',
    [{ name: '峠の地侍', list: [A(9), B(3)], dir: 0.9 }], 28, ['織田の侍', '反対の林からも出た！'], [{ name: '林の地侍', list: [A(7)], dir: -0.9 }]),
  { dur: 5, rest: [['明智光秀', '国吉城の粟屋殿は味方じゃ。麓まで退き、手負いを預けよう']] },
  F('国吉の麓', '城の麓へ寄せる朝倉の後詰', '国吉城の麓で朝倉の後詰を押し返せ', '朝倉の侍', '国吉の城ごと、織田の殿を押し潰せ！',
    [{ name: '朝倉の後詰', list: [S(2), A(10), G(2)] }], 32, ['粟屋の侍', '城から鉄砲を撃ち掛ける。今のうちに押せ！'], [{ name: '麓の朝倉勢', list: [S(1), A(7)], dir: 0.5 }]),
  F('熊川の宿の鉄砲', '宿の家並みに潜む鉄砲', '熊川の宿で、家の陰の朝倉の鉄砲組を討て', '朝倉の鉄砲頭', '家の陰から撃て。一人でも多く倒せ！',
    [{ name: '宿の鉄砲組', list: [S(1), A(4), G(5)], dir: -0.3 }], 32, ['織田の侍', '散って寄れ。固まると狙われるぞ'], [{ name: '宿の槍組', list: [A(7)], dir: 0.4 }]),
  F('朽木谷の入口', '最後の追手', '朽木谷の入口で朝倉の旗本の追撃を止めよ', '朝倉の侍大将', 'ここで逃がせば、織田はまた来る。かかれ！',
    [{ name: '朝倉の旗本', list: [S(3), A(9)] }], 30, ['木下藤吉郎', '最後の追手じゃ！　ここで止め、京へ退くぞ！'], [{ name: '旗本の後の組', list: [A(7)], dir: -0.6 }]),
], en: [
  ['朝倉はまだ追って来る。道を守り、国吉城まで退くぞ！', 'We reached the escape road. But the Asakura still pursue. We guard the road all the way to Kuniyoshi Castle.'],
  ['若狭への道の口', 'Mouth of the Wakasa road'], ['道の口へ追いすがる朝倉の先手', 'The Asakura van closes on the road'],
  ['若狭への道の口で朝倉の先手を討て', 'Cut down the Asakura van pressing at the mouth of the Wakasa road'],
  ['織田の殿を逃がすな。道の口で押し包め！', 'Do not let the Oda rearguard escape. Surround them at the road!'], ['朝倉の先手', 'Asakura van'],
  ['後ろから新手が来る！', 'The next wave is coming from behind!'], ['朝倉の二の手', 'Asakura second wave'],
  ['道を断つ騎馬', 'Riders cutting the road'], ['先回りする朝倉の馬', 'Asakura horse riding ahead'],
  ['道の先で槍を揃え、朝倉の騎馬を止めよ', 'Level spears and stop the Asakura riders circling ahead on the road'],
  ['先へ回れ！　織田の退き道を塞げ！', 'Ride ahead. Cut off their retreat!'], ['朝倉の騎馬', 'Asakura riders'],
  ['槍を揃えよ。馬の足を止めるのじゃ！', 'Level spears. Stop the horses!'], ['騎馬の後の足軽', 'Foot behind the riders'],
  ['関峠の落ち武者狩り', 'Fugitive hunters at Seki Pass'], ['峠の林に潜む地侍', 'Local men hiding in the pass woods'],
  ['関峠の林で、落ち武者を狙う地侍を払え', 'Drive off the local men hunting fugitives from the woods of Seki Pass'],
  ['負けて退く兵じゃ。具足も刀も剥いでしまえ！', 'Beaten men on the run. Strip their armor and swords!'], ['峠の地侍', 'Pass locals'],
  ['反対の林からも出た！', 'More from the woods on the other side!'], ['林の地侍', 'Locals in the woods'],
  ['国吉城の粟屋殿は味方じゃ。麓まで退き、手負いを預けよう', 'Lord Awaya at Kuniyoshi Castle is with us. Reach the foot of the castle and we can leave the wounded there.'],
  ['国吉の麓', 'Foot of Kuniyoshi'], ['城の麓へ寄せる朝倉の後詰', 'Asakura reinforcements close on the castle foot'],
  ['国吉城の麓で朝倉の後詰を押し返せ', 'Push back the Asakura reinforcements closing on Kuniyoshi Castle'],
  ['国吉の城ごと、織田の殿を押し潰せ！', 'Crush the Oda rearguard, castle and all!'], ['朝倉の後詰', 'Asakura reinforcements'],
  ['城から鉄砲を撃ち掛ける。今のうちに押せ！', 'The castle is firing on them. Push now!'], ['麓の朝倉勢', 'Asakura at the foot'],
  ['熊川の宿の鉄砲', 'Guns at Kumagawa post town'], ['宿の家並みに潜む鉄砲', 'Guns hidden among the houses'],
  ['熊川の宿で、家の陰の朝倉の鉄砲組を討て', 'Break the Asakura gunners firing from the houses of Kumagawa'],
  ['家の陰から撃て。一人でも多く倒せ！', 'Fire from behind the houses. Drop as many as you can!'], ['宿の鉄砲組', 'Post town gunners'],
  ['散って寄れ。固まると狙われるぞ', 'Spread out as you close. Bunch up and they will pick us off.'], ['宿の槍組', 'Post town spearmen'],
  ['朽木谷の入口', 'Entrance to Kutsuki Valley'], ['最後の追手', 'The last pursuers'],
  ['朽木谷の入口で朝倉の旗本の追撃を止めよ', 'Stop the last Asakura guard pursuing at the entrance to Kutsuki Valley'],
  ['ここで逃がせば、織田はまた来る。かかれ！', 'Let them go now and the Oda will be back. Attack!'], ['朝倉の旗本', 'Asakura guard'],
  ['最後の追手じゃ！　ここで止め、京へ退くぞ！', 'These are the last pursuers. Stop them and we all go home to Kyoto!'], ['旗本の後の組', 'Squads behind the guard'],
] };

// 12/03 クラウドわ（K582）：上限を三十秒にしても一段目が九十四秒（新手が三十〜九十歩先の敵の兵の所から歩いて来て k712Grace で上限が効かない）
//   → 出所を本人から二十八〜四十四歩の歩ける所に・初めの組は本人を狙う・新手を湧かせない（三木・越前一向と同じ）
// 12/31 クラウド aimi（道案内の抜け探し）：終いの段の旗本が退き口の西の山の中 (-97,124) に湧き、四人が段の終わりまで動けず、本人も山肌 (-85,152) で三十秒止まった
//   → 出所は、本人まで真っすぐ歩ける所だけにする（二m ごとに見る）。既定は切・?k1756kf=1 で入
const KGF = /[?&]k1756kf=1(&|$)/.test(globalThis.location?.search || '');
const lineOk = (W, P, q) => {
  const n = Math.ceil(Math.hypot(q.x - P.x, q.z - P.z) / 2);
  for (let i = 1; i <= n; i++) if (W?.walkable?.(P.x + (q.x - P.x) * i / n, P.z + (q.z - P.z) * i / n) === false) return false;
  return true;
};
const KR = [[8, 22], [-10, 60], [-26, 104], [-54, 150], [-70, 176]];   // 退き道（b_kanegasaki.js の ROAD の南の半分）
const roadX = (z) => { for (let i = 0; i < KR.length - 1; i++) if (z <= KR[i + 1][1]) return KR[i][0] + (KR[i + 1][0] - KR[i][0]) * (z - KR[i][1]) / (KR[i + 1][1] - KR[i][1]); return KR[4][0]; };
function kgFrom(rt, P0, d) {
  const P = rt.player?.u?.alive ? rt.player.u.pos : P0, W = rt.world, A = rt.army;
  for (const da of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.75, -1.75, 2.1, -2.1, 2.6, -2.6, Math.PI]) {
    for (const r of [32, 28, 38, 44]) {
      const q = { x: P.x + Math.sin(d + da) * r, z: P.z + Math.cos(d + da) * r };
      if (W?.walkable && W.walkable(q.x, q.z) === false) continue;
      if ((W?.waterDepthAt?.(q.x, q.z) || 0) > 0.3) continue;
      if (W?.slopeTan && W.slopeTan(q.x, q.z) > 0.7) continue;
      if (A?.wallBetween && A.wallBetween(P, -1, q)) continue;
      if (W?.heightAt && Math.abs(W.heightAt(q.x, q.z) - W.heightAt(P.x, P.z)) > 5) continue;
      if (KGF && !lineOk(W, P, q)) continue;
      return q;
    }
  }
  return { x: P.x + Math.sin(d) * 40, z: P.z + Math.cos(d) * 40 };
}
KG_MORE.fromAt = kgFrom;
// 見えない所の探し（tokugawa_more の hideFrom0）は歩いて届くかを見ないので、届かない所が返ったら、退き道の上の見えない所（本人から二十八〜六十m）へ置き直す
if (KGF) KG_MORE.clampFrom = (rt, p) => {
  const P = rt.player?.u?.pos, W = rt.world;
  if (!P || !W?.walkable || lineOk(W, P, p)) return p;
  for (const see of [false, true]) for (const k of [-30, -38, -46, 30, -56, 38, 46]) {
    const z = P.z + k, x = roadX(z), d = Math.hypot(x - P.x, k);
    if (d > 70 || W.walkable(x, z) === false || !lineOk(W, P, { x, z })) continue;
    if (!see && inViewSpot(rt, x, z, 14)) continue;
    return { x, z };
  }
  return p;
};
KG_MORE.noRefill = true;
for (const r of KG_MORE.rows) if (r.fight) r.fight.foes[0].hunt = true;

// 続きの段の間は、元の退きの仕組み（退き口の待ちの負け・追手の波・旗の数え）を止める。段が尽きたら元の win が締める
export function kgMore(def) {
  const up0 = def.update, lose0 = def.lose;
  def.update = function (rt, dt) { if (rt.flags.k652m === 'on') return; return up0 ? up0.call(this, rt, dt) : undefined; };
  def.lose = function (rt, ...a) { if (rt.flags.k652m === 'on') return; return lose0.call(this, rt, ...a); };
  def.pacingCap = (def.pacingCap || 1080) + 100 * KG_MORE.rows.filter((r) => r.fight).length;
  moreSteps(def, KG_MORE);
}
