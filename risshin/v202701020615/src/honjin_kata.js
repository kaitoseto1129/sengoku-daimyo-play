// 武将の二つの型（kaito 12/30 K1979「前線に出る武将と本陣でどっしり座って待つ武将とわけていいと思う」・全戦の共通の部品）
//   本陣の型＝両軍の総大将（taisho.js の T.a・T.b）。敵が間近にいない間は、本陣の持ち場で床几に腰を下ろす（_crouch＝全戦で使う座りの形）。
//     敵が十四m の内へ来た・自分の組が動く・逃げる・手傷で退く時は、立ち上がる。座っている間も討たれ方・硬さ・旗本の厚みは taisho.js のまま。
//   前線の型＝そのほかの名のある武将（先手・侍大将）。今まで通り隊と一緒に出て斬り合う（lone_general.js が隊の中へ戻す）。ここでは何もしない。
//   手本：docs/specs/honjin_denrei_heitan_senkou_shiryou_1230.md の H1・H2（家康は桃配山の床几で戦の成り行きを見た）と、関ヶ原の床几の総大将（b_k06_sekigahara.js の SEAT）。
//   戦ごとに前線へ出す総大将（桶狭間の信長のように自ら駆ける者）は def.taishoKata = { a: 'zensen' } か、def.taisho の a・b に zensen: true。
//   兵の数・出し入れ・形・材質には触らない（座る形は前からある _crouch だけ）。毎コマの仕事は大将二人の印を見るだけで、敵の探しは半秒に一度。
//   馬上の総大将は、敵が間近にいない時が三秒続いたら馬を下りて座る（cavalry_tactics.js の dismountNow＝下りた馬はその場に残る。前からある下馬の部品）。
//     桶狭間の信長は自ら駆けた（史実）ので前線の型（ZENSEN）。?k1979b=0 で下馬だけ前（馬上のまま）。
//   ?k1979=0 で前（座らない）。
import { dismountNow } from './cavalry_tactics.js';
import { HONJIN_SHIJITSU } from './honjin_shijitsu.js';
const NOGEBA = typeof location !== 'undefined' && /[?&]k1979b=0(&|$)/.test(location.search);
const GEBA_T = 3;         // 静かな時がこれだけ続いたら下馬
// 自ら駆ける・退きながら戦う総大将（戦の id：側）。出所は docs/specs/shijitsu/<戦>.md（12/30 雲J が「本陣」の節に照らした）
//   桶狭間＝信長が中島から攻め上る・刀根坂＝信長が馬廻だけで先に立って追う（tonezaka.md 25 行）・金ヶ崎＝木下は殿（kanegasaki.md 34 行）・
//   三方ヶ原＝家康は城を出て追い、旗本まで切り込んで退く（mikatagahara.md 40・51 行）・手取川＝柴田は夜に退く（tedorigawa.md 47 行）
//   12/30 全戦の本陣を史実と照らした表（honjin_shijitsu.js・一戦一行）の zensen から作る（前の五戦＋天王寺の信長＝足軽に交じって下知・tennoji.md 90・111 行＋高遠の信忠＝自ら塀の上へ・takato.md 61・79 行）。
//   12/31：武田編・上杉編の30戦を足した。zensen は 'a'・'b'・'ab'（両方）。d07 三方ヶ原の家康＝b・d14 高遠の仁科と信忠＝ab（docs/specs/shijitsu/d14_takato.md）。
const ZENSEN = Object.fromEntries(Object.entries(HONJIN_SHIJITSU).filter(([, r]) => r.zensen).map(([k, r]) => [k, r.zensen]));
const OFF = typeof location !== 'undefined' && /[?&]k1979=0(&|$)/.test(location.search);
const NEAR = 14;          // この内に敵がいれば立つ
const SCAN = 0.5;         // 敵を探す間（秒）
const OWN_SEAT = new Set(['k06_sekigahara', 'honnoji']);   // 自前の床几（関ヶ原）・本能寺は上様が小姓と動く

// 武将の型：'honjin'（総大将・本陣で座る）か 'zensen'（隊と前へ出る）。布陣の役で割り振る時もここを通す
export function bushoKata(rt, u) {
  if (!u || u.type !== 'busho') return null;
  const k = u.isTaisho;
  if (k !== 'a' && k !== 'b') return 'zensen';
  const want = rt?.def?.taishoKata?.[k] || (String(ZENSEN[rt?.def?.key || rt?.def?.id] || '').includes(k) ? 'zensen' : null);
  const e = rt?.taisho?.[k];
  if (want === 'zensen' || e?.zensen) return 'zensen';
  return 'honjin';
}

function foeNear(rt, u) {
  const us = rt.army?.units; if (!us) return false;
  const x = u.pos.x, z = u.pos.z, r2 = NEAR * NEAR;
  for (let i = 0, n = us.length; i < n; i++) {
    const o = us[i];
    if (!o.alive || o.gone || o.team === u.team || o.civ || o.isStruct) continue;
    const dx = o.pos.x - x, dz = o.pos.z - z;
    if (dx * dx + dz * dz < r2) return true;
  }
  return false;
}

function stand(e, u) { if (e._k1979Seat) { e._k1979Seat = false; if (u) u._crouch = false; } }

function sideTick(rt, e, dt) {
  const u = e && e.state === 'on' ? e.u : null;
  if (!u) return;
  if (!u.alive || u.gone) { e._k1979Seat = false; return; }
  const g = u.group;
  const busy = u.isPlayer || u.fleeing || u.downed || u.woundOut || u._k06Seat || e.keep || e.def || e.fleeing || e.abandoned ||
    (g && (g.routed || g.order === 'move' || g.order === 'retreat' || g.order === 'flee')) || bushoKata(rt, u) !== 'honjin';
  if (busy) { stand(e, u); return; }
  if ((e._k1979T = (e._k1979T || 0) - dt) <= 0) { e._k1979T = SCAN; e._k1979Foe = foeNear(rt, u); }
  if (e._k1979Foe || u.atk || u.swing || (u.moving || 0) > 0.1) { stand(e, u); e._k1979Calm = 0; return; }
  if (u.mounted) {
    if (NOGEBA || !rt.army?.setMounted) return;
    if ((e._k1979Calm = (e._k1979Calm || 0) + dt) < GEBA_T) return;
    dismountNow(rt.army, u);
    if (u.mounted) return;
  }
  // 他の仕掛けが先に座らせている大将（台本の床几）は、ここで立たせない
  if (!e._k1979Seat && u._crouch) return;
  e._k1979Seat = true; u._crouch = true;
}

// taisho.js の taishoTick から毎コマ
export function honjinKataTick(rt, dt) {
  if (OFF || !rt?.taisho || rt.def?.dojo || rt.def?.town) return;
  if (OWN_SEAT.has(rt.def?.key || rt.def?.id)) return;
  const T = rt.taisho;
  sideTick(rt, T.a, dt || 0);
  sideTick(rt, T.b, dt || 0);
}
