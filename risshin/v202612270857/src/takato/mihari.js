// 高遠の兵の見張り（止まった兵を行き先へ・戦場の端・塀越しの的を放す・台地の外へ落ちた城兵を持ち場へ・切岸の重なりをほどく）。
// 12/12 クラウド 高遠の一時間の持ち主：b_takato.js の takato.update にあったが、織田編の高遠（battles.js の takato＝b_takato_siege.js）では
//   b_takato.js が読み込まれず効いていなかった（flags.tkEdgeAt が0のまま）。中身は変えずにここへ移し、両方から呼ぶ（同じコマに二度は回さない）。
import { localClear } from '../army_local_way.js';
import { TAKATO_PLAN } from '../castles/takato.js';
import { inFrameSpot } from '../spawn_sight.js';
// 12/25 21:55 UTC クラウド 高遠の一時間の持ち主（kaito 12/25 全アカウントの一番の禁止「映っている兵が消える」）：端の外へ逃げた者を外すのは、画面の枠の外か霧の奥（高遠は二百五十m 超）の時だけ。
//   映っている間は戻さず逃げ続けさせ、枠を出た所で外す（units.js の despawn の画面の内の見立ては九十m までなので、その先の映る者をここで守る・?k1225fv=0 で前）
const TK_FV = !/[?&]k1225fv=0(&|$)/.test(globalThis.location?.search || '');
const tkSeen = (rt, u) => TK_FV && inFrameSpot(rt, u.pos.x, u.pos.z, 2);
// 12/23 クラウド 高遠の一時間の持ち主：曲輪の塀の口（門の札を持たない口。二の丸の西の口 (-17,−8) など）
const TK_GAPS = (TAKATO_PLAN.kuruwa || []).flatMap((k) => (k.gapAt || []).map(([x, z]) => ({ x, z })));
const GP = !/[?&]k1223gp=0(&|$)/.test(globalThis.location?.search || '');
const NT = !/[?&]k1212nt=0(&|$)/.test(globalThis.location?.search || '');
const FW = !/[?&]k1212fw=0(&|$)/.test(globalThis.location?.search || '');
const KW = !/[?&]k1223kw=0(&|$)/.test(globalThis.location?.search || '');
const NI = !/[?&]k1212ni=0(&|$)/.test(globalThis.location?.search || '');
// 12/23 22:45 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 2238 の 356秒★★『味方の新手』9人が attack・行き先45m・間引き8のまま大手門の北 (84,-16) で十六組重なる・散らしの五秒後）：
//   共通の味方の新手（depth_reserve）は見張りの名に無く、塀の向こう（三の丸の内）の行き先へまっすぐ歩いて門の北の塀際に詰まっていた → 門の北の塀際の戻し（門前の道 (85,0) へ）だけに入れる（?k1223rv=0 で前）
const RV = !/[?&]k1223rv=0(&|$)/.test(globalThis.location?.search || '');
const RE = !/[?&]k1224re=0(&|$)/.test(globalThis.location?.search || '');
const BN = !/[?&]k1224bn=0(&|$)/.test(globalThis.location?.search || '');   // 12/24：切岸の帯の馬の者の置き直しの本人との間を三十m に
const NG = !/[?&]k1224ng=0(&|$)/.test(globalThis.location?.search || '');   // 12/24：城方の軽い動きの兵が動く塀越しの行き先を前に止まる時の塀の口
const GT = !/[?&]k1224gt=0(&|$)/.test(globalThis.location?.search || '');
const TW = !/[?&]k1224tw=0(&|$)/.test(globalThis.location?.search || '');   // 12/24：逆寄せの馬の者が塀越しの行き先を前に止まる時（画面の外）
const SH = !/[?&]k1223sh=0(&|$)/.test(globalThis.location?.search || '');
// 12/23 23:40 UTC 同じ持ち主（act bot --mobile 2258 の 799秒★★『味方の新手』11人が搦手の西 (-123,12) で六組重なる）：
//   搦手の西の切岸の帯（x −140〜−90）に居る味方の新手は、門の北の戻しの後に、搦手の備えと同じ画面の外の重なりほどき（渦・少しずつ進める）にも入れる（人は足さない・?k1223rw=0 で前）
const RW = !/[?&]k1223rw=0(&|$)/.test(globalThis.location?.search || '');
// 12/23 23:50 UTC 同じ持ち主（act bot --mobile 2342 の 526秒★★ 城方の『新手』11人が hold・行き先5m・間引き10のまま (-60,29) で八組重なる・散らしの三秒後。
//   本人から三十m 内の見える所なので画面の外の要移しが効かない）：待ちの城方の新手は、本人の近くでも要を同じ段に収まる所へ移す手だけ使う（置き直さない・歩いて離れる・?k1223sn=0 で前）
const SN = !/[?&]k1223sn=0(&|$)/.test(globalThis.location?.search || '');
const PF = !/[?&]k1212pf=0(&|$)/.test(globalThis.location?.search || '');
const FE = !/[?&]k1219fe=0(&|$)/.test(globalThis.location?.search || '');
const EF = !/[?&]k1219ef=0(&|$)/.test(globalThis.location?.search || '');   // 12/19：端の外の兵を毎コマ戻す
const EG = !/[?&]k1219eg=0(&|$)/.test(globalThis.location?.search || '');
const GL = !/[?&]k1224gl=0(&|$)/.test(globalThis.location?.search || '');   // 12/24：味方の軽い動きの兵も曲輪の塀の口へ
const HS = !/[?&]k1224hs=0(&|$)/.test(globalThis.location?.search || '');
const NA = !/[?&]k1226na=0(&|$)/.test(globalThis.location?.search || '');   // 12/26：味方の軽い動きの兵も、動く塀越しの行き先を前に八秒止まれば曲輪の塀の口へ
const NH = HS && !/[?&]k1226nh=0(&|$)/.test(globalThis.location?.search || '');   // 12/26：味方の重い動きの兵が動く塀越しの行き先を前に八秒止まれば門か塀の口へ
const ND = !/[?&]k1226nd=0(&|$)/.test(globalThis.location?.search || '');   // 12/26：味方の兵の口回しは四m までの回り道を許す
const HK = HS &&!/[?&]k1226hk=0(&|$)/.test(globalThis.location?.search || '');   // 12/26：敵の軽い動きの兵が動く近い行き先を前に二十秒止まる時（画面の外）   // 12/24：味方の重い動きの兵が塀の無い行き先を前に止まる時の一歩
const BH = !/[?&]k1224bh=0(&|$)/.test(globalThis.location?.search || '');   // 12/24：味方の馬の将が行き先を前に止まる時の一歩
const BW = !/[?&]k1224bw=0(&|$)/.test(globalThis.location?.search || '');   // 12/24：同じ馬の将が切岸の帯で一歩も出せない時（画面の外）
const LV = !/[?&]k1226lv=0(&|$)/.test(globalThis.location?.search || '');   // 12/26：行き先と段の違う切岸の下で止まった間引きの兵（画面の外だけ）
// 12/26 21:05 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 2045 の 488秒★ 2回『西の織田信忠の旗本』の侍二人が attack のまま西の切岸の帯 (-119,12) で
//   二m 先の逃げる城兵（同じ帯で止まった搦手の備え）を的に、塀の無い四十三m 先の行き先 (-76,6)〈切岸の上〉を前に隊速0で二十秒）：搦手の備えと同じ根（段の違う行き先）。
//   信忠の旗本の名の無い侍・足軽も、下の段違いの置き直し（画面の外・本人から三十m 外だけ）に入れる（武将・名のある者・馬の者は動かさない・人は足さない・?k1226nb=0 で前）
const NB = LV && !/[?&]k1226nb=0(&|$)/.test(globalThis.location?.search || '');
const KJ = !/[?&]k1224kj=0(&|$)/.test(globalThis.location?.search || '');
// 12/26 04:50 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0441 の 515秒★ 2回・03:25 の【未】③：味方の森長可（馬）が三の丸の東 (33,5) で
//   塀越しの行き先 (7,−19) を前に詰1 のまま二十秒。馬の見張りは塀越しを画面の外の置き直しにしか回さず、画面の内・本人の近くでは何もしなかった）：
//   味方の馬の者が八秒で一m も近づかず行き先との間に塀があれば、開いた門の口か曲輪の塀の口のうち塀を挟まず行けて行き先へ近づく口へ歩かせ、
//   口に着いたら行き先の側へ通す（八秒ごと・置き直さない・人は足さない・?k1226bg=0 で前）
const BG = !/[?&]k1226bg=0(&|$)/.test(globalThis.location?.search || '');   // 12/24：味方の馬の者が塀越しの行き先を前に止まる時（画面の外）
const KS = !/[?&]k1224kw=0(&|$)/.test(globalThis.location?.search || '');
// 12/25 21 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 2040 の 720秒★ 味方の新手の足軽（軽い動き・詰1）が (-27,24) で塀の無い行き先 (-40,−7) を前に速0 のまま二十秒。
//   本人は百七十m 先なのに、五秒ごとの一歩脇（FS）が毎回先を見つけて continue し、歩けないまま下の画面の外の置き直し（KS）へ届かなかった）：
//   二十秒近づけず画面の外で本人から五十m・行き先が本人から三十m より遠い時は、一歩脇を飛ばして置き直しへ回す（人は足さない・減らさない・?k1225fk=0 で前）
const FK = !/[?&]k1225fk=0(&|$)/.test(globalThis.location?.search || '');   // 12/24：軽い動きの兵が切岸の帯で一歩も出せない時（画面の外）
// 12/26 02:50 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0241 の 581秒★『取って返す新手』の足軽（軽い動き・画面の外）が三の丸の北の段の外 (10,−58) で
//   塀越しの行き先 (-54,2) を前に速0 のまま二十秒。一歩脇が十秒ごとに三〜五m 寄せて近さの数えを戻し、二十秒の置き直しへ届かなかった）：
//   画面の外で本人から五十m・行き先が本人から三十m より遠い敵の軽い動きの兵は、行き先との間に塀があれば一歩脇を出さず置き直しへ回す。置く先も画面の枠の外だけ（?k1226ws=0 で前）
const WS = !/[?&]k1226ws=0(&|$)/.test(globalThis.location?.search || '');
const FS = !/[?&]k1223fs=0(&|$)/.test(globalThis.location?.search || '');   // 12/23：軽い動きの兵が本人の近くで近づけない時の一歩脇   // 12/19：城方の兵も塀越しの行き先を開いた門の口へ

export function tkMihari(rt) {
  const F = rt.flags;
  if (!rt.player?.u || F._tkMhT === rt.t) return;
  F._tkMhT = rt.t;
  // 12/24 09時 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0826-2 の 603秒★ 5回「HUD の札どうしが重なる」：行き先の札 .gs-tag と小さな地図 #jk-map・874×402）：
  //   信貴山・真田丸と同じ手で、札が地図に掛かる間だけ札を隠す（ピンの▼は残す・半秒に一度・逆寄せの間も回る・?k1224gt=0 で前）
  if (GT && typeof document !== 'undefined' && !(F._tkGtAt > rt.t)) {
    F._tkGtAt = rt.t + 0.5;
    const tag = document.querySelector('#goal-sign .gs-tag'), map = document.getElementById('jk-map');
    if (tag) {
      let hit = false;
      if (map && map.offsetParent !== null) {
        tag.style.visibility = '';
        const a = tag.getBoundingClientRect(), m = map.getBoundingClientRect();
        hit = a.width > 0 && m.width > 0 && a.left < m.right && a.right > m.left && a.top < m.bottom && a.bottom > m.top;
      }
      tag.style.visibility = hit ? 'hidden' : '';
    }
  }
  // 12/05 07:50 クラウド 高遠の一時間の持ち主（act bot --mobile 0728 の 468秒★『大手の第二陣（団忠正の手）』・0728-3 の 413秒★★『大手の寄せ手の後ろ b2 二』が
  //   空堀の内の縁 (80,−23) で行き先 (81,−3) を前に二十秒。縁の見張りが半歩ずらすたびに止まりの数えが零へ戻り、八秒の置き直しへ届かなかった）：
  //   名の無い兵の、行き先（間引きの持ち場・moveTo）への近さを一秒ごとに見て、十秒で一m も近づかず、兵も行き先も画面の外（本人から六十m・五十m 外）なら、
  //   行き先の輪の歩ける所へ置く（組の名を問わない・人は足さない・減らさない）
  if (!(F.tkProgAt > rt.t) && rt.player?.u) {
    F.tkProgAt = rt.t + 1;
    const mp = rt.player.u.pos;
    let kq = F.tkProgK || 0;
    // 12/24 03:00 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 2350 の 697秒★ 西の織田信忠（馬）が搦手の西の切岸 (-113,−7) で二十一m 先の行き先を前に二十秒・
    //   2342 の 803秒★ 河尻秀隆（馬）が (-21,−5) で塀の無い行き先を前に二十秒）：下の見張りは名のある者・馬の者を外すので、味方の馬の将だけ別に見る。
    //   十二秒で一m も近づかず、行き先との間に塀が無ければ、歩けて段差の無い三〜五m 先のうち行き先へ一番近い所へ一度歩かせる（六秒ごと・置き直さない・?k1224bh=0 で前）
    const BHM = BH ? (F.tkBhM || (F.tkBhM = new WeakMap())) : null;
    // 12/24 06:10 UTC 同じ持ち主（act bot --mobile 0601 の★『西の織田信忠の旗本』の馬の侍（名無し）が (-99,−12) で塀の無い行き先 (-91,2) を前に二十秒＝下の見張りは馬の者を外す）：
    //   味方の馬の者は将でなくても同じく見る（組ごとに馬の者を全部・?k1224bm=0 で前は将一人）
    const BM = !/[?&]k1224bm=0(&|$)/.test(globalThis.location?.search || '');
    const BF = !/[?&]k1224bf=0(&|$)/.test(globalThis.location?.search || '');
    if (BH) for (const g of rt.army.groups) for (const u of (BM && g.team === rt.player.u.team ? g.units.filter((v) => v.mounted && v.alive && !v.isPlayer) : [g.units?.find?.((v) => v.isGeneral && v.mounted && v.alive)])) {
      if (!u || !u.alive || u.gone || !u.mounted || u.isPlayer || u.team !== rt.player.u.team || u.swing || u.atk || u.fleeing) { if (u) BHM.delete(u); continue; }
      // 12/24 06:45 UTC 同じ持ち主（act bot --mobile 0604 の★ 小笠原信嶺の馬の侍（軽い動き・態[遠止]）が (64,15) で行き先 (37,7) を前に二十秒＝
      //   行き先が moveTo でなく持ち場（_farWant）なのでこの見張りに入らなかった）：持ち場へ歩く馬の者も見る。一歩は口（_tkGate の pass・runnerWay が追う）で渡す（?k1224bf=0 で前）
      const fwG = BF && !u.moveTo && (u.qualityAbstract || u.farSim) && u._farWant && Number.isFinite(u._farWant.x) ? u._farWant : null;
      if (fwG && u._tkGate?.pass && (rt.t > u._tkGate.t || Math.hypot(u._tkGate.a.x - u.pos.x, u._tkGate.a.z - u.pos.z) < 1.5)) u._tkGate = null;
      if (u._tkBhG) {
        const q = u._tkBhG;
        if (rt.t > q.t) u._tkBhG = null;
        else if (Math.hypot(q.a.x - u.pos.x, q.a.z - u.pos.z) < 3) { u.moveTo = { x: q.b.x, z: q.b.z }; u.aiT = Math.max(u.aiT || 0, 4); u.jamT = 0; u.jammed = false; u._tkBhG = null; BHM.delete(u); continue; }
        else { if (!u.moveTo || Math.hypot(u.moveTo.x - q.a.x, u.moveTo.z - q.a.z) > 1) { u.moveTo = { x: q.a.x, z: q.a.z }; } u.aiT = Math.max(u.aiT || 0, 2); continue; }
      }
      const goal = u.moveTo || fwG;
      if (!goal || !Number.isFinite(goal.x) || (u.target?.pos && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 8)) { BHM.delete(u); continue; }
      if (fwG && u._tkGate) continue;
      const d = Math.hypot(goal.x - u.pos.x, goal.z - u.pos.z), b0 = BHM.get(u);
      if (d < 4 || !b0 || Math.abs(b0.gx - goal.x) + Math.abs(b0.gz - goal.z) > 4 || d < b0.d - 1) { if (d < 4) BHM.delete(u); else BHM.set(u, { d, n: 0, gx: goal.x, gz: goal.z }); continue; }
      if (++b0.n < 12) continue;
      // 12/24 17:55 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1738 の 822秒★ 味方の河尻秀隆（馬・大手の後詰）が搦手の西 (-111,−21) で
      //   塀越しの行き先 (-34,−17) を前に二十秒＝塀越しは一歩も置き直しも外していた）：塀越しでも十八秒近づけず画面の外で本人から離れていれば、下の置き直しへ回す（?k1224kj=0 で前）
      const wb = !!rt.army.wallBetween?.(u.pos, -1, { x: goal.x, y: u.pos.y, z: goal.z });
      if (BG && wb && !fwG && b0.n >= 8 && b0.n % 8 === 0) {
        let gb = null, gs = 1e9;
        const tryA = (a, b) => {
          const da = Math.hypot(a.x - u.pos.x, a.z - u.pos.z), db = Math.hypot(b.x - goal.x, b.z - goal.z);
          if (da < 2 || da > 80 || db >= d || da + db >= gs || rt.army.wallBetween?.(u.pos, -1, { x: a.x, y: u.pos.y, z: a.z })) return;
          gs = da + db; gb = { a, b };
        };
        for (const gt of Object.values(F.gates || {})) if (gt?.opened && gt.inner && gt.outer) { tryA(gt.outer, gt.inner); tryA(gt.inner, gt.outer); }
        for (const a of TK_GAPS) {
          const gx = goal.x - a.x, gz = goal.z - a.z, gl = Math.hypot(gx, gz) || 1;
          tryA(a, { x: a.x + gx / gl * 4, z: a.z + gz / gl * 4 });
        }
        if (gb) { u._tkBhG = { a: { x: gb.a.x, z: gb.a.z }, b: { x: gb.b.x, z: gb.b.z }, t: rt.t + 40 }; u.moveTo = { x: gb.a.x, z: gb.a.z }; u.target = null; u.aiT = Math.max(u.aiT || 0, 2); u.jamT = 0; u.jammed = false; BHM.delete(u); continue; }
      }
      if (wb ? !(KJ && BW && b0.n >= 18) : b0.n % 6) continue;
      let best = null, bs = d;
      if (!wb) for (let k = 0; k < 12; k++) {
        const a2 = k * Math.PI / 6, r = 3 + (k % 3), x = u.pos.x + Math.cos(a2) * r, z = u.pos.z + Math.sin(a2) * r;
        if (rt.world.walkable?.(x, z) === false) continue;
        const y = rt.world.heightAt?.(x, z) ?? u.pos.y;
        if (Math.abs(y - u.pos.y) > 1.2 || rt.army.wallBetween?.(u.pos, -1, { x, y, z }) || !localClear(rt.army, u.pos, { x, y: u.pos.y, z }, true)) continue;
        const s2 = Math.hypot(goal.x - x, goal.z - z);
        if (s2 < bs) { bs = s2; best = { x, z }; }
      }
      if (best && fwG) { u._tkGate = { a: best, b: best, t: rt.t + 6, pass: true }; u.jamT = 0; u.jammed = false; b0.d = d + 2; }
      else if (best) { u.moveTo = best; u.aiT = Math.max(u.aiT || 0, 4); u.jamT = 0; u.jammed = false; b0.gx = best.x; b0.gz = best.z; b0.d = 0; }
      // 12/24 06:05 UTC 同じ持ち主（act bot --mobile 0539 の 636秒★ 西の織田信忠（馬・態[外]）が搦手の西の切岸の帯 (-101,11) で塀の無い二十五m 先の行き先 (-78,1) を前に二十秒）：
      //   切岸の帯の上では三〜五m 先がみな段差一m 二より大きく、一歩の先が見つからなかった。画面の外で本人から五十m より遠い時だけ、
      //   行き先の輪の歩ける所（行き先と段差一m 二内・塀を挟まない）へ置く（人は足さない・名のある将は消さない・?k1224bw=0 で前）
      // 12/24 10:15 UTC 同じ持ち主（act bot --mobile 1001 の 728秒★ 西の織田信忠（馬・態[外]）が逆寄せの間 (-111,−14) で塀の無い二十二m 先の行き先 (-92,−2) を前に二十秒。
      //   逆寄せの本人が西へ寄り五十m 内だった）：画面の外なら本人から三十m・行き先が本人から二十m より遠い時も置く（?k1224bn=0 で前の五十m・三十m）
      else if (BW && b0.n >= 18 && u.offscreen && Math.hypot(u.pos.x - mp.x, u.pos.z - mp.z) >= (BN ? 30 : 50) && Math.hypot(goal.x - mp.x, goal.z - mp.z) >= (BN ? 20 : 30)) {
        const gy = rt.world.heightAt?.(goal.x, goal.z) ?? u.pos.y;
        for (let k = 0; k < 12; k++) {
          const a2 = k * 2.4, r = 1.5 + k * 0.4, x = goal.x + Math.cos(a2) * r, z = goal.z + Math.sin(a2) * r;
          if (rt.world.walkable?.(x, z) === false) continue;
          const y = rt.world.heightAt?.(x, z) ?? gy;
          if (Math.abs(y - gy) > 1.2 || rt.army.wallBetween?.({ x: goal.x, y: gy, z: goal.z }, -1, { x, y, z })) continue;
          u.pos.x = x; u.pos.z = z; u.pos.y = y; u.warpedOnce = true; u._cpx = x; u._cpz = z; u.moveTo = null; u.jamT = 0; u.jammed = false; BHM.delete(u); break;
        }
      }
    }
    // 12/24 08:50 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0826-2 の 566秒★★ 3回・07:10 の【未】④：逆寄せ『取って返す新手』の馬の侍大将が
    //   搦手の西の切岸の帯 (-115,12)・(-93,25) で塀越しの行き先 (-52,11) を前に二十秒。上の馬の見張りは味方だけ・塀越しは外すので入らなかった）：
    //   逆寄せの馬の者が十八秒で一m も近づかず、兵が画面の外で本人から五十m・行き先が本人から二十m より遠い時だけ、行き先の輪の歩ける所へ置く
    //   （人は足さない・減らさない・名のある将は消さない・?k1224tw=0 で前）
    if (TW) {
      const TWM = F.tkTwM || (F.tkTwM = new WeakMap());
      for (const g of rt.army.groups) {
        if (g.name !== '取って返す新手' || g.team === rt.player.u.team || !g.count) continue;
        for (const u of g.units) {
          if (!u.alive || u.gone || !u.mounted || u.swing || u.atk || u.fleeing || !u.moveTo || !Number.isFinite(u.moveTo.x)) { TWM.delete(u); continue; }
          const goal = u.moveTo, d = Math.hypot(goal.x - u.pos.x, goal.z - u.pos.z), b0 = TWM.get(u);
          if (d < 4 || !b0 || Math.abs(b0.gx - goal.x) + Math.abs(b0.gz - goal.z) > 4 || d < b0.d - 1) { if (d < 4) TWM.delete(u); else TWM.set(u, { d, n: 0, gx: goal.x, gz: goal.z }); continue; }
          if (++b0.n < 18 || !u.offscreen || Math.hypot(u.pos.x - mp.x, u.pos.z - mp.z) < 50 || Math.hypot(goal.x - mp.x, goal.z - mp.z) < 20) continue;
          const gy = rt.world.heightAt?.(goal.x, goal.z) ?? u.pos.y;
          for (let k = 0; k < 12; k++) {
            const a2 = k * 2.4, r = 1.5 + k * 0.4, x = goal.x + Math.cos(a2) * r, z = goal.z + Math.sin(a2) * r;
            if (rt.world.walkable?.(x, z) === false || Math.hypot(x - mp.x, z - mp.z) < 20) continue;
            const y = rt.world.heightAt?.(x, z) ?? gy;
            if (Math.abs(y - gy) > 1.2 || rt.army.wallBetween?.({ x: goal.x, y: gy, z: goal.z }, -1, { x, y, z })) continue;
            u.pos.x = x; u.pos.z = z; u.pos.y = y; u.warpedOnce = true; u._cpx = x; u._cpz = z; u.jamT = 0; u.jammed = false; TWM.delete(u); break;
          }
        }
      }
    }
    for (const u of rt.army.units) {
      // 12/05 14:55 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1447・1447-3 の★「兵が一息で飛んだ」：手負いを運ぶ兵（dragging）をここで行き先の輪へ置くと、
      //   運びの手（army_anim.js moveAid）が次のコマで手負いの横へ戻し、十〜五十m を行き来した）：運ぶ兵は置き直さない
      if (!u.alive || u.gone || u.isPlayer || u.isGeneral || u.isOfficer || u.name || u.mounted || u.isStruct || u.civ || u.perch || u.climb || u.fleeing || u.swing || u.downed || u.dragging || !u.group) { if (u) u._tkPg = null; continue; }
      const goal = u._farWant || u.moveTo;   // 要（g.anchor）は隊の真ん中なので使わない（持ち場に立つ兵を一点へ寄せない）
      if (!goal || !Number.isFinite(goal.x)) { u._tkPg = null; u._tkGate = null; continue; }
      const d = Math.hypot(goal.x - u.pos.x, goal.z - u.pos.z);
      if (d < 3 || (u.target?.pos && !u.target.fleeing && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < (u.reach || 2.8) + 6)) { u._tkPg = null; u._tkGate = null; continue; }
      // 門の手前に着いた兵は、そのまま門の向こうへ通す
      const ge = u._tkGate;
      //   12/05 08:40 追い：軽い動き（qualityAbstract）の兵は moveTo でなく持ち場（_farWant）へ歩くので、b_takato_siege.js の moveWay が _tkGate.a を返す。
      //   口に着いたら門の向こう（b）を次の a にして、b に着いたら外す
      if (ge && Math.hypot(ge.a.x - u.pos.x, ge.a.z - u.pos.z) < 2.5) {
        if (ge.pass) { u._tkGate = null; u._tkPg = null; continue; }
        u.moveTo = { x: ge.b.x, z: ge.b.z }; u.target = null; u.aiT = Math.max(u.aiT || 0, 4); u._tkPg = null;
        u._tkGate = u.qualityAbstract || u.farSim ? { a: ge.b, b: ge.b, t: rt.t + 15, pass: true } : null; continue;
      }
      if (ge && rt.t > ge.t) u._tkGate = null;
      // 12/24 03:40 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0303 の 443秒★：名の無い『大手の後続（織田の後備え）』の侍（重い動き・組は path）が
      //   (-31,−5) で塀の無い行き先 (-38,−7) を前に二十秒。重い動きの兵は上の口回し（塀がある時だけ）にも軽い動きの一歩にも入らず、本人から六十m 内なので置き直しも効かない）：
      //   十二秒近づけない味方の重い動きの兵は、行き先との間に塀が無ければ、歩けて塀と段差を挟まない三〜五m 先のうち行き先へ一番近い所へ一度歩かせる（六秒ごと・置き直さない・?k1224hs=0 で前）
      //   （組が歩くと行き先も動き、上の近さの数えが戻るので、ここは兵の足（十二秒で一m も動かないか）で数える。0329 の 474秒★ 森長可の先手の侍が (-32,−3) で行き先四m 先・隊速1.6 のまま二十秒）
      const hm = HS ? (F.tkHsM || (F.tkHsM = new WeakMap())) : null, h0 = hm?.get(u);
      if (HS && (!h0 || Math.hypot(h0.x - u.pos.x, h0.z - u.pos.z) > 1)) hm.set(u, { x: u.pos.x, z: u.pos.z, n: 0 });
      else if (HS) h0.n++;
      if (HS && h0 && u.team === rt.player.u.team && !u.qualityAbstract && !u.farSim && !u._tkGate && h0.n >= 12 && h0.n % 6 === 0 && !rt.army.wallBetween?.(u.pos, -1, { x: goal.x, y: u.pos.y, z: goal.z })) {
        let best = null, bs = d;
        for (let k = 0; k < 12; k++) {
          const a = k * Math.PI / 6 + (u.id || 0) * 0.7, r = 3 + (k % 3), x = u.pos.x + Math.cos(a) * r, z = u.pos.z + Math.sin(a) * r;
          if (rt.world.walkable?.(x, z) === false) continue;
          const y = rt.world.heightAt?.(x, z) ?? u.pos.y;
          if (Math.abs(y - u.pos.y) > 1.2 || rt.army.wallBetween?.(u.pos, -1, { x, y, z }) || !localClear(rt.army, u.pos, { x, y: u.pos.y, z }, true)) continue;
          const s = Math.hypot(goal.x - x, goal.z - z);
          if (s < bs) { bs = s; best = { x, z }; }
        }
        if (best) { u._tkGate = { a: best, b: { x: goal.x, z: goal.z }, t: rt.t + 8 }; u.moveTo = { x: best.x, z: best.z }; u.target = null; u.aiT = Math.max(u.aiT || 0, 3); u.jamT = 0; u.jammed = false; u._tkPg = null; hm.delete(u); continue; }
      }
      // 12/24 09:45 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0937 の 332秒★『二の丸の備え（小山田昌行）』の侍（軽い動き）が (-32,−3) で
      //   塀越しの行き先 (5,0)＝本人へ寄る持ち場を前に二十秒。本人が動くので行き先が四m 以上動き、下の近さの数え（pg）が毎回戻って口回しに入らない）：
      //   城方の軽い動きの兵が八秒一m も動かず、行き先との間に塀があれば、曲輪の塀の口のうち塀を挟まず行けて行き先へ近づく口へ歩かせ、
      //   口に着いたら行き先の側へ四m 通す（八秒ごと・置き直さない・人は足さない・?k1224ng=0 で前）
      // 12/26 08:45 UTC 追い（act bot --mobile 0551 の 170秒★ 味方『大手の寄せ手の脇 北 二』の足軽（軽い動き・画面の外）が北の段の外 (61,−59) で
      //   塀越しの行き先 (31,−45) を前に速0＝組が歩いて行き先が動き、下の pg の口回し（味方の軽い動き GL）が六秒に届かなかった）：この兵の足の数えを味方にも（?k1226na=0 で前）
      if (NG && h0 && (u.team !== rt.player.u.team || NA) && (u.qualityAbstract || u.farSim) && !u._tkGate && h0.n >= 8 && h0.n % 8 === 0 &&
          rt.army.wallBetween?.(u.pos, -1, { x: goal.x, y: u.pos.y, z: goal.z })) {
        let gb = null, gs = 1e9;
        for (const a of TK_GAPS) {
          const da = Math.hypot(a.x - u.pos.x, a.z - u.pos.z), db = Math.hypot(a.x - goal.x, a.z - goal.z);
          // 12/26 12:45 UTC 追い（act bot --mobile 1227 の 637秒★ 味方の新手の足軽（軽い動き・画面の外）が南曲輪と法幢院曲輪の間の帯 (-50,52) で
          //   塀越しの行き先 (-61,7) を前に速0：帯から出る南曲輪の口 (-43,50.5) は行き先から兵より一m 遠く、『口が行き先へ近い』の決まりで外れていた）：
          //   味方の兵は、口が行き先から兵より四m 遠くまでは回り道として許す（?k1226nd=0 で前）
          if (da < 2 || da > 50 || db >= d + (ND && u.team === rt.player.u.team ? 4 : 0) || da + db >= gs) continue;
          if (rt.army.wallBetween?.(u.pos, -1, { x: a.x, y: u.pos.y, z: a.z })) continue;
          gs = da + db; gb = a;
        }
        if (gb) {
          const gx = goal.x - gb.x, gz = goal.z - gb.z, gl = Math.hypot(gx, gz) || 1;
          u._tkGate = { a: { x: gb.x, z: gb.z }, b: { x: gb.x + gx / gl * 4, z: gb.z + gz / gl * 4 }, t: rt.t + 30 };
          u.jamT = 0; u.jammed = false; u._tkPg = null; continue;
        }
      }
      // 12/26 12:40 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1221 の 748秒★ 味方の新手の足軽（重い動き・attack・近い敵『取って返す新手』flee）が
      //   (-18,−5) で塀越しの行き先 (-44,0) を前に二十秒。逃げる的を追うので行き先が四m 以上動き、下の近さの数え（pg）の門回しが六秒に届かず、
      //   兵の足で数える口回し（NG）は軽い動きの兵だけだった）：味方の重い動きの兵も、八秒一m も動かず行き先との間に塀があれば、
      //   開いた門の口か曲輪の塀の口のうち塀を挟まず行けて行き先へ近づく口へ歩かせる（八秒ごと・置き直さない・人は足さない・?k1226nh=0 で前）
      if (NH && h0 && u.team === rt.player.u.team && !u.qualityAbstract && !u.farSim && !u._tkGate && h0.n >= 8 && h0.n % 8 === 0 &&
          rt.army.wallBetween?.(u.pos, -1, { x: goal.x, y: u.pos.y, z: goal.z })) {
        let best = null, bs = 1e9;
        for (const gt of Object.values(F.gates || {})) {
          if (!gt?.opened || !gt.inner || !gt.outer) continue;
          for (const [a, b] of [[gt.outer, gt.inner], [gt.inner, gt.outer]]) {
            const da = Math.hypot(a.x - u.pos.x, a.z - u.pos.z), db = Math.hypot(b.x - goal.x, b.z - goal.z);
            if (da > 70 || db >= d || da + db >= bs || rt.army.wallBetween?.(u.pos, -1, { x: a.x, y: u.pos.y, z: a.z })) continue;
            bs = da + db; best = { a, b };
          }
        }
        for (const a of TK_GAPS) {
          const da = Math.hypot(a.x - u.pos.x, a.z - u.pos.z), db = Math.hypot(a.x - goal.x, a.z - goal.z);
          if (da < 2 || da > 70 || db >= d || da + db >= bs) continue;
          if (rt.army.wallBetween?.(u.pos, -1, { x: a.x, y: u.pos.y, z: a.z })) continue;
          const gx = goal.x - a.x, gz = goal.z - a.z, gl = Math.hypot(gx, gz) || 1;
          bs = da + db; best = { a: { x: a.x, z: a.z }, b: { x: a.x + gx / gl * 4, z: a.z + gz / gl * 4 } };
        }
        if (best) {
          u._tkGate = { a: best.a, b: best.b, t: rt.t + 30 }; u.moveTo = { x: best.a.x, z: best.a.z }; u.target = null; u.aiT = Math.max(u.aiT || 0, 4);
          u.jamT = 0; u.jammed = false; u._tkPg = null; hm.delete(u); continue;
        }
      }
      // 12/26 06 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0539-2 の 529秒★『取って返す新手』の足軽（軽い動き・速0）が三の丸の北の段の縁 (15,−57) で
      //   塀の無い三m 先の行き先 (15,−60) を前に二十秒。組が歩く（隊速3.8）ので行き先が動き、下の近さの数え（pg）が毎回戻って二十秒の置き直しへ届かなかった）：
      //   敵の軽い動きの兵が二十秒一m も動かず（兵の足で数える）、兵が画面の外で本人から五十m・行き先が本人から三十m より遠い時だけ、
      //   行き先の輪の歩ける所（行き先と段差一m 二内・塀を挟まない・画面の枠の外）へ置く（五秒ごと・人は足さない・減らさない・?k1226hk=0 で前）
      //   06:00 追い（0551-2 の 733秒★★ 3回：同じ組の足軽が同じ段の縁 (7,−57) で塀越しの行き先十四〜三十一m を前に二十秒・態は「外」の札無し）：
      //   行き先の近さは問わず、画面の外は u.offscreen でなく画面の枠（inFrameSpot）で見る
      if (HK && h0 && u.team !== rt.player.u.team && (u.qualityAbstract || u.farSim) && h0.n >= 20 && h0.n % 5 === 0 &&
          Math.hypot(u.pos.x - mp.x, u.pos.z - mp.z) >= 50 && Math.hypot(goal.x - mp.x, goal.z - mp.z) >= 30 && !inFrameSpot(rt, u.pos.x, u.pos.z, 2)) {
        const gy = rt.world.heightAt?.(goal.x, goal.z) ?? u.pos.y;
        for (let k = 0; k < 12; k++) {
          const a2 = k * 2.4 + (u.id || 0) * 0.7, r = 1.5 + k * 0.4, x = goal.x + Math.cos(a2) * r, z = goal.z + Math.sin(a2) * r;
          if (rt.world.walkable?.(x, z) === false) continue;
          const y = rt.world.heightAt?.(x, z) ?? gy;
          if (Math.abs(y - gy) > 1.2 || rt.army.wallBetween?.({ x: goal.x, y: gy, z: goal.z }, -1, { x, y, z }) || inFrameSpot(rt, x, z, 2)) continue;
          u.pos.x = x; u.pos.z = z; u.pos.y = y; u.warpedOnce = true; u._cpx = x; u._cpz = z; u.jamT = 0; u.jammed = false; u._tkPg = null; hm.delete(u); break;
        }
        if (!hm.has(u)) continue;
      }
      const pg = u._tkPg;
      if (!pg || Math.abs(pg.gx - goal.x) + Math.abs(pg.gz - goal.z) > 4 || d < pg.d - 1) { u._tkPg = { d, n: 0, gx: goal.x, gz: goal.z }; continue; }
      ++pg.n;
      // 12/05 08:05 追い（act bot 0740 の 406秒★★ 4回：味方の侍二人が二の丸の南 (-22,34) で、塀の向こうの行き先 (-41,−4)・(-52,17) へ塀に押し当たったまま二十秒。
      //   本人のそばでも起きる）：六秒近づけず、行き先との間に塀があれば、開いた門のうち歩いて行ける口へ向かわせ、口に着いたら門の向こうへ通す（置き直さない）
      // 12/19 21:45 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 2134-2 の 177秒★★ 3回：城方の『武田の曲輪の備え b2 二』の足軽が (34,29) で塀越しの行き先 (81,−2) へ move のまま二十秒・
      //   2128 の 329秒★ 小山田昌行が (-37,0) で塀越しの行き先 (4,−6)）：塀越しの行き先を開いた門の口へ回す手を、城方の兵にも（口と道は同じ・?k1219eg=0 で前）
      if (pg.n === 6 && !u._tkGate && (EG || u.team === rt.player.u.team) && rt.army.wallBetween?.(u.pos, -1, { x: goal.x, y: u.pos.y, z: goal.z })) {
        let best = null, bs = 1e9;
        for (const gt of Object.values(F.gates || {})) {
          if (!gt?.opened || !gt.inner || !gt.outer) continue;
          for (const [a, b] of [[gt.outer, gt.inner], [gt.inner, gt.outer]]) {
            const da = Math.hypot(a.x - u.pos.x, a.z - u.pos.z), db = Math.hypot(b.x - goal.x, b.z - goal.z);
            if (da > 70 || db >= d || rt.army.wallBetween?.(u.pos, -1, { x: a.x, y: u.pos.y, z: a.z })) continue;
            if (da + db < bs) { bs = da + db; best = { a, b }; }
          }
        }
        if (best) { u._tkGate = { a: best.a, b: best.b, t: rt.t + 40 }; u.moveTo = { x: best.a.x, z: best.a.z }; u.target = null; u.aiT = Math.max(u.aiT || 0, 4); u._tkPg = null; continue; }
        // 12/23 01:50 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0127 の 647秒★★ 3回：逆寄せの間『大手の後続（織田の後備え）』の侍が二の丸の西の塀の内 (-16,32) で、
        //   塀の向こうの本丸の行き先 (-49,5) を前に二十秒。本丸の門の外の口へも二の丸の西の塀が挟まり、門の札の無い二の丸の西の口 (-17,−8) は探す口に入っていなかった）：
        //   開いた門の口が見つからない時は、曲輪の塀の口のうち塀を挟まず行けて行き先へ近づく口へ向かわせ、口に着いたら行き先の側へ四m 通す（置き直さない・?k1223gp=0 で前）
        //   （軽い動きの兵は持ち場へ歩くので口を追えない・城方は前の通り＝0136 の 395秒★ 仁科の旗本の侍が口 (-17,−8) の十五m 手前で止まった。味方の重い動きの兵だけ）
        // 12/24 03:55 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0341 の 474秒★：味方の新手の足軽（軽い動き）が二の丸の内 (-32,29) で塀越しの行き先 (-53,0) を前に二十秒。
        //   軽い動きの兵も moveWay が _tkGate.a を追う（12/23 の一歩脇で通った）ので、味方なら軽い動きの兵も曲輪の塀の口へ回す（?k1224gl=0 で前）
        if (GP && u.team === rt.player.u.team && (GL || !u.qualityAbstract && !u.farSim)) {
          let gb = null, gs = 1e9;
          for (const a of TK_GAPS) {
            const da = Math.hypot(a.x - u.pos.x, a.z - u.pos.z), db = Math.hypot(a.x - goal.x, a.z - goal.z);
            if (da < 2 || da > 70 || db >= d || da + db >= gs) continue;
            if (rt.army.wallBetween?.(u.pos, -1, { x: a.x, y: u.pos.y, z: a.z })) continue;
            gs = da + db; gb = a;
          }
          if (gb) {
            const gx = goal.x - gb.x, gz = goal.z - gb.z, gl = Math.hypot(gx, gz) || 1;
            const b = { x: gb.x + gx / gl * 4, z: gb.z + gz / gl * 4 };
            u._tkGate = { a: { x: gb.x, z: gb.z }, b, t: rt.t + 40 }; u.moveTo = { x: gb.x, z: gb.z }; u.target = null; u.aiT = Math.max(u.aiT || 0, 4); u._tkPg = null; continue;
          }
        }
      }
      if (pg.n < 10) continue;
      // 12/23 20:30 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 2012 の 675秒★★ 3回：逆寄せの間、味方の新手の侍（軽い動き・考えを間引いた兵）が
      //   (-17,−44) で塀の無い行き先 (-40,−5) を前に速0・遠止無しのまま二十秒。軽い動きの兵は moveTo の脇ずらしを聞かず、本人から六十m 内なので下の置き直しも効かない）：
      //   十秒近づけない軽い動きの兵は、歩けて塀を挟まない三〜五m 先のうち行き先へ一番近い所を口（_tkGate の pass）にして一度歩かせる（五秒ごと・置き直さない・?k1223fs=0 で前）
      if (FS && (u.qualityAbstract || u.farSim) && !u._tkGate && pg.n % 5 === 0) {
        let best = null, bs = 1e9;
        const farOk = u.offscreen && Math.hypot(u.pos.x - mp.x, u.pos.z - mp.z) >= 50 && Math.hypot(goal.x - mp.x, goal.z - mp.z) >= 30;
        const farKs = FK && KS && pg.n >= 20 && farOk;
        const wsSkip = WS && KS && farOk && u.team !== rt.player.u.team && rt.army.wallBetween?.(u.pos, -1, { x: goal.x, y: u.pos.y, z: goal.z });
        if (!farKs && !wsSkip) for (let k = 0; k < 12; k++) {
          const a = k * Math.PI / 6 + (u.id || 0) * 0.7, r = 3 + (k % 3), x = u.pos.x + Math.cos(a) * r, z = u.pos.z + Math.sin(a) * r;
          if (rt.world.walkable?.(x, z) === false) continue;
          const y = rt.world.heightAt?.(x, z) ?? u.pos.y;
          if (Math.abs(y - u.pos.y) > 1.5 || rt.army.wallBetween?.(u.pos, -1, { x, y, z }) || !localClear(rt.army, u.pos, { x, y: u.pos.y, z }, true)) continue;
          const s = Math.hypot(goal.x - x, goal.z - z);
          if (s < bs) { bs = s; best = { x, z }; }
        }
        if (best) { u._tkGate = { a: best, b: best, t: rt.t + 8, pass: true }; u.jamT = 0; u.jammed = false; continue; }
        // 12/24 09:40 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0839-2 の★★ 6回・08:50 の【未】②：『武田の搦手の備え 2 一』の足軽（軽い動き）が
        //   搦手の西の切岸の帯で塀の無い行き先 (-118,−5) を前に二十秒。帯の上では三〜五m 先がみな段差一m 五より大きく一歩の先が無く、下の置き直しも二m 刻みで段差に掛かった）：
        //   一歩の先が無いまま二十秒、兵が画面の外で本人から五十m・行き先が本人から三十m より遠い時だけ、行き先の輪の歩ける所（行き先と段差一m 二内・塀を挟まない）へ置く
        //   （馬の将の 06:05 の手と同じ・人は足さない・減らさない・?k1224kw=0 で前）
        if (KS && !best && pg.n >= 20 && u.offscreen && Math.hypot(u.pos.x - mp.x, u.pos.z - mp.z) >= 50 && Math.hypot(goal.x - mp.x, goal.z - mp.z) >= 30) {
          const gy = rt.world.heightAt?.(goal.x, goal.z) ?? u.pos.y;
          for (let k = 0; k < 12; k++) {
            const a2 = k * 2.4 + (u.id || 0) * 0.7, r = 1.5 + k * 0.4, x = goal.x + Math.cos(a2) * r, z = goal.z + Math.sin(a2) * r;
            if (rt.world.walkable?.(x, z) === false) continue;
            const y = rt.world.heightAt?.(x, z) ?? gy;
            if (Math.abs(y - gy) > 1.2 || rt.army.wallBetween?.({ x: goal.x, y: gy, z: goal.z }, -1, { x, y, z })) continue;
            if (WS && inFrameSpot(rt, x, z, 2)) continue;
            u.pos.x = x; u.pos.z = z; u.pos.y = y; u.warpedOnce = true; u._cpx = x; u._cpz = z; u.jamT = 0; u.jammed = false; u._tkPg = null; break;
          }
          continue;
        }
      }
      if (Math.hypot(u.pos.x - mp.x, u.pos.z - mp.z) < 60 || Math.hypot(goal.x - mp.x, goal.z - mp.z) < 50) continue;
      for (let t = 0; t < 16; t++, kq++) {
        const r = 1.1 * Math.sqrt(kq % 8 + .5), a = kq * 2.4;
        let x = goal.x + Math.cos(a) * r, z = goal.z + Math.sin(a) * r;
        const dx = x - u.pos.x, dz = z - u.pos.z, step = Math.hypot(dx, dz);
        if (step > 2) { x = u.pos.x + dx * 2 / step; z = u.pos.z + dz * 2 / step; }
        if (rt.world.walkable?.(x, z) === false || !localClear(rt.army, u.pos, { x, y: u.pos.y, z }, true)) continue;
        const y = rt.world.heightAt?.(x, z) ?? u.pos.y;
        if (Math.abs(y - u.pos.y) > 1.5) continue;
        if (u.target && rt.army.wallBetween?.({ x, y, z }, -1, u.target.pos)) u.target = null;
        u.pos.x = x; u.pos.z = z; u.pos.y = y; u.warpedOnce = true; u._cpx = u.pos.x; u._cpz = u.pos.z; u.jamT = 0; u.jammed = false; u._tkPg = null; u._tkKs = null; kq++; break;
      }
    }
    F.tkProgK = kq % 1000;
  }
  // 11/18 09:40 持ち主（act bot 540秒『兵が戦場の外に出た』味方の足軽・鉄砲 (178,80)＝民の逃げ道の東の端 (174,76) の先へ押された）：
  //   一秒に一度、戦場の端（moveLim）の五歩内へ戻す（小田原と同じ手。人は足さない・減らさない）
  // 12/19 12 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1129 の 485秒★★ 22回『兵が戦場の外に出た』敵の足軽 (-218,30)→(-217,30)：
  //   一コマに一m 近く動く兵が端の十五m 外へ出て、一秒に一度の端の戻しまで二十コマほど外に居た。出所は描かずの探り二本で出ず）：
  //   端の外の兵だけ、毎コマ端の五歩内へ戻す（比べるだけなので軽い・人は足さない・減らさない・?k1219ef=0 で前）
  //   逃げる者は同じ持ち主の 11:51 の直し（FE：戻さず戦場から外す）に合わせ、毎コマでも外す方へ回す
  if (EF && F.tkEdgeAt > rt.t) {
    const L = (rt.world?.def?.moveLim || 176) - 5, L0 = L + 5.4;
    let fe = null;
    for (const u of rt.army.units) {
      if (!u.alive || u.gone || !u.pos || u.isPlayer || (Math.abs(u.pos.x) <= L0 && Math.abs(u.pos.z) <= L0)) continue;
      if (FE && u.fleeing && !u.isStruct && !u.civ && u.type !== 'busho') { (fe || (fe = [])).push(u); continue; }
      u.pos.x = Math.max(-L, Math.min(L, u.pos.x)); u.pos.z = Math.max(-L, Math.min(L, u.pos.z)); u.warpedOnce = true; u._cpx = u.pos.x; u._cpz = u.pos.z;
    }
    if (fe) for (const u of fe) if (u.alive && !u.gone && !tkSeen(rt, u)) rt.army.despawn(u);
  }
  if (!(F.tkEdgeAt > rt.t)) {
    F.tkEdgeAt = rt.t + 1;
    const L = (rt.world?.def?.moveLim || 176) - 5;
    for (const u of rt.army.units) {
      if (!u.alive || u.gone || !u.pos || u.isPlayer) continue;
      const x = Math.max(-L, Math.min(L, u.pos.x)), z = Math.max(-L, Math.min(L, u.pos.z));
      // 12/19 11:50 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1134 の 385秒★★ 22回『兵が戦場の外に出た』(-205,31)・端の見張り 441〜494秒：
      //   逃げる『武田の曲輪の備え a』『搦手の備え 3』が行き先 (212,−5)・(−212,18) へ走り、この戻しで 198 に据え直され、units.js の leaveField（端 202.5 で外す）に
      //   届かないまま一秒ごとに端の外へ出ては戻された）：逃げる者が端の外へ出たら、戻さず戦場から外す（名のある武将は外さない・画面の内の者は units.js の despawn が画面の外へ走らせてから外す・?k1219fe=0 で前）
      if (FE && (x !== u.pos.x || z !== u.pos.z) && u.fleeing && !u.isStruct && !u.civ && u.type !== 'busho') { (F._tkFeOut || (F._tkFeOut = [])).push(u); continue; }
      if (x !== u.pos.x || z !== u.pos.z) { u.pos.x = x; u.pos.z = z; u.warpedOnce = true; u._cpx = u.pos.x; u._cpz = u.pos.z; }
      // 12/12 08:20 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0706 の 543秒★：味方の足軽が続きの段『裏門の落人』の逃げる武田方を
      //   塀越しに的にしたまま (-33,−25) で二十秒動かない・2回）：味方の兵が逃げる的を持ったまま四秒動かず、的との間に塀があれば的を放す
      //   （一秒に一度・止まった兵だけ塀を測るので軽い。人は足さない・減らさない・置き直さない）
      //   0804 の 98秒★（味方の足軽が (97,−4) で塀越し二十一m の諏訪の備えを的に、塀の無い五m 先の行き先を前に二十秒）：逃げない的でも、
      //   刃の届く所より六m 遠い的なら同じく放す（鉄砲・弓は塀越しに撃つので外す）
      // 12/12 13:55 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1344 の 326秒★『味方の新手』の侍が (38,−52) で塀越しの逃げる b1 二を的に、
      //   塀の無い行き先 (41,−22) を前に二十秒）：放した的をすぐ拾い直して四秒ごとに同じ止まりを繰り返していた → 放した的は十秒拾い直させない（?k1212nt=0 で前）
      if (NT && u._tkNoTg && rt.t < u._tkNoTgT && u.target === u._tkNoTg) { u.target = null; u._tkFw = null; continue; }
      const tg = u.target;
      // 12/19 14:30 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1422 の 717秒★『取って返す新手』の足軽が (-17,−44) で塀越し三十九m の味方の新手を的に、
      //   行き先 (-65,2) を前に二十秒・態[軽外]）：逆寄せの新手（敵）も、味方と同じく塀越しの遠い的を四秒持ったまま動かなければ放す（?k1219wt=0 で前）
      // 12/19 23:55 UTC クラウド 高遠の一時間の持ち主（21:58 の【未】③『大手の寄せ手の脇 北 二』の足軽が (42,−47) で塀越しの b1 を的に二十秒★：
      //   的が六m 内だと放さなかった）：塀越しの的は近くても、四秒動かず間に塀があれば放す（塀は止まった兵だけ測るので軽い・?k1219nw=0 で前）
      const NW = !/[?&]k1219nw=0(&|$)/.test(globalThis.location?.search || '');
      const WT = u.team !== rt.player.u.team && u.group?.name === '取って返す新手' && !/[?&]k1219wt=0(&|$)/.test(globalThis.location?.search || '');
      if ((u.team !== rt.player.u.team && !WT) || !tg?.pos || u.swing || u.atk || u.fleeing || u.type === 'gun' || u.type === 'bow' ||
          !(tg.fleeing || NW || Math.hypot(tg.pos.x - u.pos.x, tg.pos.z - u.pos.z) > (u.reach || 2.8) + 6)) { u._tkFw = null; continue; }
      const w0 = u._tkFw;
      u._tkFw = { x: u.pos.x, z: u.pos.z, n: w0 && Math.hypot(u.pos.x - w0.x, u.pos.z - w0.z) < 0.3 ? w0.n + 1 : 0 };
      if (u._tkFw.n >= 4 && rt.army.wallBetween?.(u.pos, -1, tg.pos)) {
        if (NT) { u._tkNoTg = tg; u._tkNoTgT = rt.t + 10; }
        u.target = null; u.aiT = 0; u.jamT = 0; u.jammed = false; u._tkFw = null;
      }
    }
    if (F._tkFeOut?.length) { for (const u of F._tkFeOut) if (u.alive && !u.gone && !tkSeen(rt, u)) rt.army.despawn(u); F._tkFeOut.length = 0; }
    // 11/28 22:50 クラウド 高遠の一時間の持ち主（K582 act bot --mobile 186秒★★『武田の曲輪の備え c2 一』5人が hold・行き先無で (101,116)＝南の切岸の下の
    //   川原に重なる。持ち場は台地の内 (80,55)）：台地（z −60〜82）に持ち場のある曲輪の備えの兵が、狙い無しで台地の外へ落ちていたら、
    //   兵も持ち場も本人から六十m より遠い時だけ（画面の外）持ち場の輪へ戻す（人は足さない・減らさない。切岸は歩けないので歩いては戻れない）
    const mp = rt.player.u.pos;
    for (const g of rt.army.groups) {
      // 23:10 追い（act bot 231秒★★『大手の寄せ手の脇 北 一』6人が北の切岸の下 (137,-91) に重なる・持ち場は (130,-45)）：大手の寄せ手の脇も同じく戻す
      // 11/29 10:00 クラウド 高遠の一時間の持ち主（act bot --mobile 0947 の★★『大手の寄せ手の後ろ b5』の足軽が台地の南の外 (5,120) で行き先 (79,23) を前に二十秒）：寄せ手の後ろも同じく戻す
      if (!g.count || g.routed || !/^(武田の曲輪の備え ([abc][12]|南の奥)|大手の寄せ手の(脇 [北南]|後ろ))/.test(g.name || '')) continue;
      const hx = g._tkHome?.x ?? g.anchor?.x, hz = g._tkHome?.z ?? g.anchor?.z;
      // 12/05 09:05 クラウド 高遠の一時間の持ち主（act bot 0852-2 の 794秒★★『武田の曲輪の備え 南の奥 一』11人が hold・行き先無のまま
      //   置き場 (-70,145) から南へずれ、戦場の端 (-83,171) で端の戻しに押さえられて二十一組重なる）：台地の外に持ち場のある備え（南の奥）は、
      //   戦場の端の八m 内まで出た兵だけ、同じく画面の外の時に持ち場の輪へ戻す
      if (!Number.isFinite(hx) || !Number.isFinite(hz)) continue;
      const offPlat = hz < -58 || hz > 78;
      if (offPlat && !/南の奥/.test(g.name || '')) continue;
      g._tkHome ||= { x: hx, z: hz };
      const hy = PF ? rt.world.heightAt?.(hx, hz) : null;
      if (Math.hypot(hx - mp.x, hz - mp.z) < 60) continue;   // 本人の近くへ急に兵を出さない（持ち場も画面の外の時だけ）
      let k = 0;
      for (const u of g.units) {
        if (!u.alive || u.gone || u.target || u.atk || u.fleeing || u.dragging) continue;
        if (offPlat ? Math.max(Math.abs(u.pos.x), Math.abs(u.pos.z)) < L - 8 : (u.pos.z >= -60 && u.pos.z <= 82)) continue;
        // 12/12 20 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1959 の 60秒★★ 8回・2007 の跡：『大手の寄せ手の脇 北 一／二』の足軽が北の縁 (81,−62〜−66) を
        //   まだ台地の上の高さで歩いているのに「台地の外へ落ちた」と見られ、六十m 東の持ち場 (144,−42) へ置き直され、歩いて戻ってまた置かれる輪）：
        //   台地の上の持ち場の組は、持ち場より四m 以上低い（切岸の下へ本当に落ちた）兵だけ戻す（?k1212pf=0 で前）
        if (!offPlat && PF && hy != null && u.pos.y > hy - 4) continue;
        if (Math.hypot(u.pos.x - mp.x, u.pos.z - mp.z) < 60) continue;
        for (let t = 0; t < 12; t++, k++) {
          const r = 1.4 * Math.sqrt(k + .5), a2 = k * 2.4, x = hx + Math.cos(a2) * r, z = hz + Math.sin(a2) * r;
          if (rt.world.walkable?.(x, z) === false) continue;
          u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt?.(x, z) ?? u.pos.y; u.moveTo = null; u.warpedOnce = true; u._cpx = u.pos.x; u._cpz = u.pos.z; k++; break;
        }
      }
    }
    // 11/28 23:40 クラウド 高遠の一時間の持ち主（K582 act bot --mobile 2326 の 436秒★★『武田の搦手の備え 2 二』5人が move・行き先9m のまま (-119,-13) に3組重なる。
    //   足跡で地面を測ると、搦手の西 (x −135〜−95) は z −10〜−5 と z 5 が歩けない切岸の帯で、考えを間引いた兵（qualityAbstract）はまっすぐ行き先へ歩いて帯の縁に詰まる）：
    //   搦手の備えの間引かれた兵が、行き先から三m より遠いまま四秒動かなければ、兵も行き先も本人から六十m より遠い時だけ（画面の外）行き先の輪へ置く（人は足さない・減らさない）
    // 11/29 07:50 クラウド 高遠の一時間の持ち主（06:02 の【未】★★：『大手の寄せ手の後ろ b0/b2』の足軽が大手の空堀の内の縁 (80,−23) で行き先 (81,−2) を前に
    //   遠くの軽い動き（qualityAbstract）のまま二十秒止まる。0528-3・0553-2 の二回とも同じ所）：大手の寄せ手の後ろの組も、搦手と同じ見張り（画面の外だけ）に入れる
    let kk = 0;
    // 段違いの置き直し（下の 12/25 23:20 の注）。味方の新手は門の北の戻しの枝でも使う
    const lvPut = (u, g, mtW, rvG) => {
      if (!(LV && u._tkKs && u._tkKs.n >= 4 && (u.qualityAbstract || u.farSim) && (rvG || /^武田の(搦手|曲輪)の備え/.test(g.name || '') ||
      (NB && /^西の織田信忠の旗本/.test(g.name || '') && !(u.isOfficer || u.isGeneral || u.name || u.mounted || u.isPlayer))))) return false;
      const lg = mtW || g.anchor, ly = lg && (rt.world.heightAt?.(lg.x, lg.z) ?? u.pos.y);
      if (!lg || Math.abs(ly - u.pos.y) <= 5 || Math.hypot(u.pos.x - mp.x, u.pos.z - mp.z) < 30 || inFrameSpot(rt, u.pos.x, u.pos.z, 2)) return false;
      for (let t = 0; t < 24; t++, kk++) {
        const r = 1.3 * Math.sqrt(kk % 16 + .5), a2 = kk * 2.4, x = lg.x + Math.cos(a2) * r, z = lg.z + Math.sin(a2) * r, y = rt.world.heightAt?.(x, z) ?? ly;
        if (rt.world.walkable?.(x, z) === false || Math.abs(y - ly) > 1 || Math.hypot(x - mp.x, z - mp.z) < 30 || inFrameSpot(rt, x, z, 2) ||
            rt.army.wallBetween?.({ x: lg.x, y: ly, z: lg.z }, -1, { x, y, z }) || g.units.some((v) => v !== u && v.alive && Math.hypot(v.pos.x - x, v.pos.z - z) < 0.8)) continue;
        if (u.target && !u.target.fleeing && rt.army.wallBetween?.(u.pos, -1, u.target.pos)) u.target = null;
        u.pos.x = x; u.pos.z = z; u.pos.y = y; u.moveTo = null; u.jamT = 0; u.jammed = false; u.warpedOnce = true; u._cpx = x; u._cpz = z; u._tkKs = null; kk++;
        return true;
      }
      return false;
    };
    for (const g of rt.army.groups) {
      // 11/29 09:45 クラウド 高遠の一時間の持ち主（act bot --mobile 0929-2 の283秒★★：本人の組『東の大手先手（森長可）』の名の無い侍・足軽も、
      //   同じ空堀の内の縁 (80,−23) で逃げる城兵を的に隊速0のまま二十秒）：大手先手も同じ見張り（画面の外・本人から六十m 外だけ）に入れる。武将・名のある者・馬の者は動かさない
      const oteV = /^東の大手先手/.test(g.name || '');
      // 信忠の搦手の後ろも西の切岸で重なるため、同じ画面外の見張りに入れる。
      const nobutadaRear = /^信忠の搦手の後ろ/.test(g.name || '');
      // 12/05 04:45 クラウド 高遠の一時間の持ち主（act bot --mobile 0432 の 449秒★★ 3回：『大手の寄せ手の脇 南 一』の足軽が (-28,25) で
      //   塀の向こう三十五〜四十六m の仁科盛信の旗本を的に、行き先 (-44,1) を前に隊速0のまま二十秒）：大手の寄せ手の脇も同じ見張りに入れる
      //   0458 の 481秒★★（『武田の曲輪の備え 南の奥 二』10人が hold・行き先3m のまま (-67,115) で7組重なる）：南の奥の備えも重なりをほどく見張りに入れる
      //   12/05 06:50 追い（act bot 0635 の 592秒★★『武田の曲輪の備え a3 二』10人が hold のまま (-44,117) で15組重なる）：曲輪の備えは全部同じ見張りに
      // 12/05 05:50 追い（act bot 0542 の 454秒★：『小笠原信嶺』の侍二人も同じ空堀の内の縁 (80,−23) に重なり二十秒）：小笠原の組も大手先手と同じ見張りに
      const ogasa = /^小笠原信嶺/.test(g.name || '');
      // 12/05 07:05 追い（act bot 0644 の★：『織田信忠』本人が態[外]・詰1 のまま (-124,0) で五十四m 先の行き先 (-70,-1) を前に二十秒）：信忠の旗本も同じ見張りに（本人から六十m 外だけ置き直す）
      // 12/12 17:55 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1720 の 226秒★★・1739 の 96秒★★『二の丸の備え（小山田昌行）』14〜15人が
      //   attack・間引きのまま (-31,0)・(-3,3) で一点に重なる。行き先 11〜25m・散らしの〇〜四秒後に重なり直す）：二の丸の備えも同じ見張りに入れる
      //   （画面の外の兵だけ。塀越しの遠い的は放して持ち場へ歩かせ、重なりは渦にほどく・人は足さない・減らさない・?k1212ni=0 で前）
      const niG = NI && /^二の丸の備え（小山田/.test(g.name || '');
      const rvG = RV && g.team === rt.player?.u?.team && /^味方の新手/.test(g.name || '');
      // 12/23 23:20 UTC 同じ持ち主（act bot --mobile 2258 の 799秒★★・2305 の 683秒★★『味方の新手』6〜11人が move・行き先1m のまま西の切岸の帯 (-120,-13)・(-123,12) で六組重なる・散らしの十秒後）：
      //   着いた味方の新手の持ち場の並びが切岸の帯にかかり縁の一点へ寄る＝搦手の備えと同じ根。西の帯（x<-95）で着いた（行き先六m 内・行き先無し）move の組は、
      //   搦手の備えと同じく全員（四分の三より多く）が同じ段に収まる近くの要へ移して待たせる（人は足さない・?k1223rw=0 で前）
      const rwG = RW && rvG && (g.order === 'move' || g.order === 'hold') && !g.focus && g.anchor && g.anchor.x < -95 &&
        (!g.dest || Math.hypot(g.dest.x - g.anchor.x, g.dest.z - g.anchor.z) < 6);
      // 12/23 23:00 UTC 同じ持ち主（act bot --mobile 2248 の 421秒★★ 城方の『新手』11人が hold・行き先4m・間引き10のまま本丸の北 (-40,23) で十六組重なる・散らしの四秒後）：
      //   待ちの城方の新手も、画面の外で重なり直す時は曲輪の備えと同じく全員（四分の三より多く）が同じ段に収まる近くの要へ移して待たせる（人は足さない・?k1223sh=0 で前）
      const shG = SH && g.team !== rt.player?.u?.team && /^新手/.test(g.name || '') && g.order === 'hold' && !g.focus;
      if (!g.count || g.routed || !(oteV || nobutadaRear || ogasa || niG || rvG || shG || /^((武田の|西の)搦手の備え|武田の曲輪の備え|大手の寄せ手の(後ろ|脇 [北南])|西の織田信忠の旗本)/.test(g.name || ''))) continue;
      // 12/05 04:50 クラウド 高遠の一時間の持ち主（act bot --mobile 0441 の 597秒★★『武田の搦手の備え 2 一』が待ちの二十秒の後に attack へ戻され、
      //   要が切岸の縁 (-100,8) へ引き戻されて重なり直した）：一度見つけた同じ段の要を覚え、的の無い攻めに戻されたら、本人から六十m 外の時だけ要と待ちへ戻す
      if (g._tkSafeA && g.order === 'attack' && !g.focus && /^武田の搦手の備え/.test(g.name || '') && g.anchor &&
          Math.hypot(g.anchor.x - g._tkSafeA.x, g.anchor.z - g._tkSafeA.z) > 4 && Math.hypot(g._tkSafeA.x - mp.x, g._tkSafeA.z - mp.z) >= 60 &&
          !g.units.some((v) => v.alive && (v.swing || (v.target?.pos && !v.target.fleeing && Math.hypot(v.target.pos.x - v.pos.x, v.target.pos.z - v.pos.z) < 12)))) {
        g.anchor.x = g._tkSafeA.x; g.anchor.z = g._tkSafeA.z; g._slotFit = null; g.order = 'hold'; g.dest = null; g.path = null;
        g.aggro = Math.max(g.aggro || 0, 20); for (const v of g.units) v._farWant = null;
      }
      for (const u of g.units) {
        if ((oteV || nobutadaRear || ogasa) && (u.isOfficer || u.isGeneral || u.name || u.mounted || u.isPlayer)) continue;
        // 11/29 08:32 クラウド 高遠の一時間の持ち主（08:05 の【未】★★『大手の寄せ手の後ろ b5』が大手の内 (72,9) で塀の向こう四十m の的を持ったまま重なって二十秒）：
        //   的が刃の届く所より六m 遠く、斬りかかってもいない兵は、重なりをほどく見張りに入れる（的は持ったまま。行き先への置き直しは的の無い兵だけ）
        const tgFar = !!u.target && !u.swing && Math.hypot((u.target.pos?.x ?? u.pos.x) - u.pos.x, (u.target.pos?.z ?? u.pos.z) - u.pos.z) > (u.reach || 2.8) + 6;
        // 12/05 05:35 クラウド 高遠の一時間の持ち主（act bot 0527 の 436秒★：『大手の寄せ手の後ろ a2』の足軽が態[外]＝画面の外の本物の動き（間引きでない）のまま
        //   大手門の北 (87,−11) で塀越しの行き先 (54,5) を前に二十秒）：画面の外の兵（offscreen）も同じ見張りに入れる
        if (!u.alive || u.gone || (u.target && !tgFar && !u.target.fleeing) || u.atk || u.fleeing || u.dragging || u.climb || u.perch || !(u.qualityAbstract || u.farSim || u.offscreen)) { if (u) u._tkKs = null; continue; }
        const mt = u.moveTo, s0 = u._tkKs;
        u._tkKs = { x: u.pos.x, z: u.pos.z, n: s0 && Math.hypot(u.pos.x - s0.x, u.pos.z - s0.z) < 0.3 ? s0.n + 1 : 0 };
        //   同じ回の『信忠の搦手の後ろ 1』（態[軽]・詰1）が (-78,−13) で塀越し三十m の櫓の城兵を的に、塀の無い十二m 先の行き先を前に二十秒）：
        //   塀越しの遠い的を持ったまま四秒止まり、行き先へは塀が無い時は、的を放して行き先へ歩かせる（置き直さないので本人の近くでも使える）
        // 12/12 17:45 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1733 の 154秒★『大手の寄せ手の脇 北 二』の足軽が態[外]のまま (89,21) で
        //   塀の上の鉄砲を的に、塀の無い行き先 (87,55) を前に二十秒）：行き先が moveTo でなく持ち場（_farWant）の兵もこの見張りに入れる（?k1212fw=0 で前）
        const mtW = mt || (FW && u._farWant && Number.isFinite(u._farWant.x) ? u._farWant : null);
        if (rvG && !rwG) {   // 味方の新手は門の北の塀際の戻しだけ（西の帯で着いた組は下の要移しへ）
          const rw = mtW || g.anchor;
          if (u._tkKs.n >= 4 && u.pos.x >= 82 && u.pos.x <= 90 && u.pos.z >= -18 && u.pos.z < -5 && rw && rt.army.wallBetween(u.pos, -1, { x: rw.x, y: u.pos.y, z: rw.z })) {
            const way = { x: 85, y: u.pos.y, z: 0 };
            if (localClear(rt.army, u.pos, way, true)) {
              if (u.target?.fleeing || tgFar && rt.army.wallBetween(u.pos, -1, u.target.pos)) u.target = null;
              u.moveTo = { x: way.x, z: way.z }; u.aiT = 0; u._tkKs = null;
            }
          // 12/24 07:05 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0650-2 の 391秒★★『味方の新手』11人が attack・行き先5m・間引き9のまま
          //   大手門の内 (80,-12) で二十一組重なる・散らしの一秒後＝本人の六十m 内なので渦ほどきの置き直しが効かず、上の塀際の戻しも x82 より西で入らない）：
          //   大手門の内外（x74〜92・z-20〜0）で同じ組の者と半歩内に四秒重なった者は、歩けて塀と段差を挟まない一・五〜三m 先の空いた所のうち
          //   行き先へ一番近い所へ一歩歩かせる（置き直さない・人は足さない・軽い動きの兵は口 _tkGate の pass で渡す・?k1224re=0 で前）
          } else if (RE && u._tkKs.n >= 4 && !u._tkGate && u.pos.x >= 74 && u.pos.x <= 92 && u.pos.z >= -20 && u.pos.z < 0 &&
            g.units.some((v) => v !== u && v.alive && Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z) < 0.8 && Math.abs(v.pos.y - u.pos.y) < 1.5)) {
            let best = null, bs = Infinity;
            for (let k = 0; k < 12; k++) {
              const a2 = k * Math.PI / 6 + (kk++ % 7) * 0.3, r = 1.5 + (k % 3) * 0.75, x = u.pos.x + Math.cos(a2) * r, z = u.pos.z + Math.sin(a2) * r;
              if (rt.world.walkable?.(x, z) === false) continue;
              const y = rt.world.heightAt?.(x, z) ?? u.pos.y;
              if (Math.abs(y - u.pos.y) > 1.2 || rt.army.wallBetween?.(u.pos, -1, { x, y, z }) || g.units.some((v) => v !== u && v.alive && Math.hypot(v.pos.x - x, v.pos.z - z) < 0.8)) continue;
              const s2 = rw ? Math.hypot(rw.x - x, rw.z - z) : 0;
              if (s2 < bs) { bs = s2; best = { x, z }; }
            }
            if (best) {
              if (u.qualityAbstract || u.farSim) u._tkGate = { a: best, b: best, t: rt.t + 6, pass: true };
              else { u.moveTo = best; u.aiT = Math.max(u.aiT || 0, 3); }
              u.jamT = 0; u.jammed = false; u._tkKs = null;
            }
          }
          //   12/25 23:30 追い（act bot 2308・2319-2 の 366・602秒★★『味方の新手』が台地の北の縁 (78,−56)・(47,−46) で重なる）：西の帯の外の味方の新手も段違いの置き直しへ
          if (u._tkKs && lvPut(u, g, mtW, rvG)) continue;
          if (!(RW && u._tkKs && u.pos.x > -140 && u.pos.x < -90)) continue;
        }
        if (u._tkKs.n >= 4 && tgFar && mtW && Math.hypot(mtW.x - u.pos.x, mtW.z - u.pos.z) >= 3 &&
            rt.army.wallBetween?.(u.pos, -1, u.target.pos) && !rt.army.wallBetween?.(u.pos, -1, { x: mtW.x, y: u.pos.y, z: mtW.z })) {
          u.target = null; u.aiT = 2; u.jamT = 0; u.jammed = false; u._tkKs.n = 2;
          continue;
        }
        //   0532 の 558秒★（『東の大手先手』の侍が態[軽外]・詰1 のまま (-20,−3) で塀の無い三m 先の行き先を前に二十秒）：
        //   行き先が五m 内・塀無しで六秒止まったら、着いたと見なす（置き直さない）
        //   12/05 06:40 追い（act bot 0628 の 376秒★：『東の大手先手』の侍が態[軽外]・塀の無い六m 先の行き先 (33,10) を前に (33,4) で二十秒）：画面の外の兵は八m 内まで着いたと見なす
        if (u._tkKs.n >= 6 && mt && (!u.target?.alive || u.target.fleeing) && Math.hypot(mt.x - u.pos.x, mt.z - u.pos.z) < (u.offscreen || u.farSim ? 8 : 5) &&
            !rt.army.wallBetween?.(u.pos, -1, { x: mt.x, y: u.pos.y, z: mt.z })) {
          u.moveTo = null; u.target = null; u.jamT = 0; u.jammed = false; u._tkKs = null;
          continue;
        }
        // 大手門の内でも塀越しの敵を追って止まった後続は、道へ戻してから進む。
        if (u._tkKs.n >= 4 && /^大手の寄せ手の後ろ/.test(g.name || '') &&
            u.pos.x >= 68 && u.pos.x <= 76 && u.pos.z >= 5 && u.pos.z <= 14 &&
            tgFar && mt && rt.army.wallBetween(u.pos, -1, { x: mt.x, y: u.pos.y, z: mt.z })) {
          const way = { x: 70, y: u.pos.y, z: -4 };
          if (localClear(rt.army, u.pos, way, true)) {
            u.target = null; u.moveTo = { x: way.x, z: way.z }; u.aiT = 0; u._tkKs = null;
            continue;
          }
        }
        // 大手門の北で塀越しの行き先を追う後続は、門前の道へ戻してから進ませる。
        // 12/05 12:50 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1228・1236 の★『大手の寄せ手の脇 北 一』(85,−10)・『脇 南 二』(86,9)・『後ろ a2 二』(82,9) が
        //   三の丸の内の行き先 (55〜74,3〜16) を塀越しに追って二十秒歩0）：脇の組と、門の南の塀際（z 5〜14）も同じ門前の道へ戻す
        if (u._tkKs.n >= 4 && /^大手の寄せ手の(後ろ|脇)/.test(g.name || '') &&
            u.pos.x >= 82 && u.pos.x <= 90 && (u.pos.z >= -16 && u.pos.z < -5 || u.pos.z > 5 && u.pos.z <= 14) &&
            mt && rt.army.wallBetween(u.pos, -1, { x: mt.x, y: u.pos.y, z: mt.z })) {
          const way = { x: 85, y: u.pos.y, z: 0 };
          if (localClear(rt.army, u.pos, way, true)) {
            if (u.target?.fleeing || tgFar && rt.army.wallBetween(u.pos, -1, u.target.pos)) u.target = null;
            u.moveTo = { x: way.x, z: way.z }; u.aiT = 0; u._tkKs = null;
            continue;
          }
        }
        // 二の丸の南の切岸では、塀越しの敵を追わず歩ける岸に沿って道へ戻る。
        // 12/05 06:40 クラウド 高遠の一時間の持ち主（06:00 の残り★『大手の寄せ手の脇 南 二』が同じ切岸 (17,38) で詰まる）：脇の組も同じ戻しに入れる
        if (u._tkKs.n >= 4 && (oteV || /^大手の寄せ手の(後ろ|脇 南)/.test(g.name || '')) &&
            u.pos.x >= 12 && u.pos.x <= 22 && u.pos.z >= 30 && u.pos.z <= 45 && (tgFar || !u.target || u.target.fleeing)) {
          const way = { x: u.pos.x, y: u.pos.y, z: u.pos.z - 3 };
          if (localClear(rt.army, u.pos, way, true)) {
            u.target = null; u.moveTo = { x: way.x, z: way.z }; u.aiT = 0; u._tkKs = null;
            continue;
          }
        }
        // 大手の空堀の内縁では、遠い敵を追う兵が切岸を横切ろうとして止まる。
        // 近くで見える兵も、同じ高さの歩ける岸に沿って少しずつ門の方へ戻す。
        // 大手先手も空堀の北側で門への道を前に止まることがある。
        const bankGoal = mt || g.anchor;
        // 12/05 12:10 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1156・1156-2 の★『大手の寄せ手の脇 北 一／二』の足軽が同じ縁 (80,−23) で
        //   塀越しの諏訪の備え・逃げる小山田の控えを的に四十八〜八十五秒歩0）：脇 北の組と、逃げる的を持つ兵も同じ戻しに入れる
        if (u._tkKs.n >= 4 && (oteV || ogasa || /^大手の寄せ手の(後ろ|脇 北)/.test(g.name || '')) &&
            u.pos.x >= 76 && u.pos.x <= 82 && u.pos.z >= -58 && u.pos.z <= -19 &&
            (tgFar || u.target?.fleeing || (!u.target && bankGoal && Math.hypot(bankGoal.x - u.pos.x, bankGoal.z - u.pos.z) >= 3))) {
          // 切岸の西縁でも止まるので、行き先のある東側への一歩も試す。
          for (let k = 0; k < 3; k++) {
            const x = u.pos.x + (k === 0 ? 0.6 : k === 2 ? -0.6 : 0), z = u.pos.z + (k === 0 ? 0 : -0.6);
            const y = rt.world.heightAt?.(x, z) ?? u.pos.y;
            if (rt.world.walkable?.(x, z) === false || Math.abs(y - u.pos.y) >= 0.5 ||
                rt.army.wallBetween?.(u.pos, -1, { x, y, z })) continue;
            u.pos.x = x; u.pos.z = z; u.pos.y = y; u._tkKs = null; break;
          }
          //   0535 の 529秒★・0542 の 454秒★（同じ縁で一歩も出せず二十秒）：八秒止まり、兵が本人から六十m より遠ければ、行き先の輪の歩ける所へ置く
          if (u._tkKs && u._tkKs.n >= 8 && bankGoal && Math.hypot(u.pos.x - mp.x, u.pos.z - mp.z) >= 60 && Math.hypot(bankGoal.x - mp.x, bankGoal.z - mp.z) >= 45) {
            for (let t = 0; t < 16; t++, kk++) {
              const r = 1.3 * Math.sqrt(kk % 12 + .5), a2 = kk * 2.4, x = bankGoal.x + Math.cos(a2) * r, z = bankGoal.z + Math.sin(a2) * r;
              if (rt.world.walkable?.(x, z) === false) continue;
              if (u.target && !u.target.fleeing && rt.army.wallBetween?.(u.pos, -1, u.target.pos)) u.target = null;
              u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt?.(x, z) ?? u.pos.y; u.warpedOnce = true; u._cpx = u.pos.x; u._cpz = u.pos.z; u._tkKs = null; kk++; break;
            }
          }
        }
        if (!u._tkKs) continue;
        // 12/25 23:20 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 2302・2302-2 の 577・718秒★★『武田の搦手の備え 1 一／二』14〜19人が attack・間引きのまま
        //   搦手の西の切岸の下 (-120,−12〜−25)・高さ七m で十〜二十八組重なる・散らしの一〜八秒後。持ち場は切岸の上 (-85,−9)・高さ三十六m＝組が二つの段に割れ、
        //   下の段の者はまっすぐ持ち場へ歩いて二十八m の切岸の縁の一点に寄る。同じ段に収まる要も見つからず、ほどいても重なり直していた）：
        //   行き先と五m より高さの違う段で四秒止まった間引きの兵は、兵の所も置く先も画面の枠の外（霧の奥を含む）で本人から三十m 外の時だけ、
        //   行き先の段の歩ける所（行き先の輪）へ置く（人は足さない・減らさない・映っている者は動かさない・?k1226lv=0 で前）
        if (lvPut(u, g, mtW, rvG)) continue;
        // 12/05 09:00 クラウド 高遠の一時間の持ち主（act bot 0838 の 642秒★★『信忠の搦手の後ろ 1 二』7人が落城の後に西の切岸の帯 (-110,−11) で
        //   散らしの五秒後に重なり直す・本人から五十二m で下の見張りに入らない）：本人から三十〜六十m の画面の外では、置き直さず要を移す手だけ使う。
        //   信忠の搦手の後ろは落城の後（攻めの筋書きの済んだ後）だけ要を移す
        const pd = Math.hypot(u.pos.x - mp.x, u.pos.z - mp.z), midOff = pd >= 30 && pd < 60 && u.offscreen;
        const nearA = SN && shG && pd < 60 && !midOff;
        if (u._tkKs.n < 4 || (pd < 60 && !midOff && !nearA)) continue;
        // 12/23 21:00 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 2047 の 236秒★★『武田の曲輪の備え b2 二』20人が attack・行き先無・持ち場20のまま (45,30) で十一組重なる・散らしの十一秒後・本人から四十二m の画面の外）：
        //   曲輪の備えも持ち場の並びが切岸・塀にかかると散らしても重なり直すので、搦手の備えと同じく全員（四分の三より多く）が同じ段に収まる近くの要へ移して待たせる（人は足さない・?k1223kw=0 で前）
        const anchorG = (KW ? /^武田の(搦手|曲輪)の備え/ : /^武田の搦手の備え/).test(g.name || '') || nobutadaRear && (rt.over || F.ending) || shG || rwG;
        //   23:50 追い（直した後の 2338-2 の 441秒★★：同じ組が行き先0m のまま (-119,-14) に重なる＝持ち場の並びが切岸の帯にかかり、縁の一点へ寄る）：
        //   同じ組の者と半歩内に重なって四秒動かない時も、今いる段（高さ差一m半内）の歩ける所へ渦の形に離して置き、その場で待たせる
        //   12/05 04:45 追い：塀の向こうの遠い的を持ったまま四秒止まった者も（的は持ったまま）、行き先が画面の外で歩ける所なら行き先の輪へ置く
        //   0444 の 706秒★★（『大手の寄せ手の後ろ a3』が (-20,-3) で塀の向こう三十八m の櫓の鉄砲組を的に、塀の無い行き先 (-39,22) を前に二十秒）：的との間の塀でも同じ
        const wallTg = tgFar && mt && (!!rt.army.wallBetween?.(u.pos, -1, { x: mt.x, y: u.pos.y, z: mt.z }) || !!rt.army.wallBetween?.(u.pos, -1, u.target.pos));
        const far = (!u.target || wallTg) && mt && Math.hypot(mt.x - u.pos.x, mt.z - u.pos.z) >= 3 && Math.hypot(mt.x - mp.x, mt.z - mp.z) >= 60 && rt.world.walkable?.(mt.x, mt.z) !== false;
        const stk = (!far || midOff || nearA) && g.units.some((v) => v !== u && v.alive && Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z) < 0.8 && Math.abs(v.pos.y - u.pos.y) < 1.5);
        if (!far && !stk || (midOff || nearA) && !(stk && anchorG)) continue;
        // 搦手の攻めの備えは、散らしても切岸上の持ち場へ戻って重なり直す。
        // 交戦相手のいない遠い組だけ、全員の持ち場が同じ段に収まる近くの場所へ要を移す。
        //   12/05 06:40 追い（act bot 0628 の 551秒★★『武田の搦手の備え 1 二』が hold・行き先無のまま (-119,-13) で散らしの七秒後に重なり直す）：待ちの組も同じく要を移す
        //   12/23 21:10 追い（2101 の 281秒★★『武田の曲輪の備え b1 一』19人が move・行き先無のまま (31,-44) で十一組重なる・散らしの〇秒後）：行き先の無い move の曲輪の備えも同じ
        if (stk && anchorG && (g.order === 'attack' || g.order === 'hold' || KW && g.order === 'move' && !g.dest && /^武田の曲輪の備え/.test(g.name || '') || rwG && g.order === 'move') && (!g.focus || nobutadaRear) && !(g._tkAnchorT > rt.t)) {
          g._tkAnchorT = rt.t + 5;
          const ax = g.anchor.x, az = g.anchor.z, y = u.pos.y;
          const slot = g._tkSafeSlot || (g._tkSafeSlot = { x: 0, z: 0 });
          g._fittingSlots = true;
          // 12/23 19:00 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1849 の 723秒★★『武田の搦手の備え 1 一』12人が attack・行き先無のまま (-110,-39) で十六組重なる・散らしの二秒後）：
          //   組が十二人に膨らむと持ち場の並びが広く、八十の候補のどれも全員の持ち場が同じ段に収まらず、待ちへ移れないまま攻めの持ち場へ戻って重なり直した。
          //   全員が収まる要が無い時は、四分の三より多くが収まる要のうち一番多い所で待たせる（収まらない者は今の見張りの渦ほどきのまま・人は足さない・?k1223sf=0 で前）
          const SF = !/[?&]k1223sf=0(&|$)/.test(globalThis.location?.search || ''); let sfB = null, sfN = 0;
          for (let j = 0; j < 80; j++) {
            const a = j * Math.PI / 4, r = (Math.floor(j / 8) + 1) * 4;
            const x = u.pos.x + Math.cos(a) * r, z = u.pos.z + Math.sin(a) * r;
            if (Math.hypot(x - mp.x, z - mp.z) < (nearA ? 0 : midOff ? 30 : 60) || rt.world.walkable?.(x, z) === false ||
                Math.abs((rt.world.heightAt?.(x, z) ?? y) - y) > 1 || rt.army.wallBetween?.(u.pos, -1, { x, y, z })) continue;
            g.anchor.x = x; g.anchor.z = z;
            let sfOk = 0, sfAll = 0;
            const sfOne = (v) => {
              if (!v.alive || v.fleeing || v.woundOut) return true;
              g.slotPos(v.slot, g.initial, slot);
              if (rt.world.walkable?.(slot.x, slot.z) === false ||
                Math.abs((rt.world.heightAt?.(slot.x, slot.z) ?? y) - y) >= 1 ||
                rt.army.wallBetween?.({ x, y, z }, -1, { x: slot.x, y, z: slot.z })) return false;
              // 12/05 05:45 クラウド 高遠の一時間の持ち主（act bot 0535 の 617秒★★ 3回：要を移して hold にした『武田の搦手の備え 2 一』5人が
              //   (-99,8) に4組重なり直す＝間引いた兵はまっすぐ持ち場へ歩くので、兵と持ち場の間に歩けない切岸の帯があると縁に詰まる）：
              //   兵の今いる所から持ち場までの一m ごとが歩けて段の差も無い要だけ選ぶ
              const L = Math.hypot(slot.x - v.pos.x, slot.z - v.pos.z);
              for (let q = 1; q < L; q++) {
                const sx = v.pos.x + (slot.x - v.pos.x) * q / L, sz = v.pos.z + (slot.z - v.pos.z) * q / L;
                if (rt.world.walkable?.(sx, sz) === false || Math.abs((rt.world.heightAt?.(sx, sz) ?? y) - y) >= 1.2) return false;
              }
              return true;
            };
            const safe = SF ? (() => { let all = true; for (const v of g.units) { if (!v.alive || v.fleeing || v.woundOut) continue; sfAll++; if (sfOne(v)) sfOk++; else all = false; } return all; })() : g.units.every(sfOne);
            if (SF && !safe && sfAll && sfOk > sfAll * 0.75 && sfOk > sfN) { sfN = sfOk; sfB = { x, z }; }
            // 12/05 クラウド 高遠の持ち主（act bot 0332 の 426・451秒★★：要を移しても attack の的なしのまま要が切岸の縁へ引き戻され、九〜十一秒で重なり直した）：
            //   同じ段に収まる要が見つかったら、その場の待ち（hold）にして要を留める（近づく寄せ手とは aggro で斬り合う・人は足さない）
            if (safe) { g._tkSafeA = { x, z }; g._tkAnchorT = rt.t + 20; g._slotFit = null; g.order = 'hold'; g.dest = null; g.path = null; g.aggro = Math.max(g.aggro || 0, 20); for (const v of g.units) v._farWant = null; break; }
            g.anchor.x = ax; g.anchor.z = az;
            if (j === 79 && sfB) { g.anchor.x = sfB.x; g.anchor.z = sfB.z; g._tkSafeA = sfB; g._tkAnchorT = rt.t + 20; g._slotFit = null; g.order = 'hold'; g.dest = null; g.path = null; g.aggro = Math.max(g.aggro || 0, 20); for (const v of g.units) v._farWant = null; }
          }
          g._fittingSlots = false;
        }
        if (midOff || nearA) continue;   // 本人の六十m 内では置き直さない
        const cx = far ? mt.x : u.pos.x, cz = far ? mt.z : u.pos.z, y0 = u.pos.y;
        for (let t = 0; t < 16; t++, kk++) {
          const r = 1.3 * Math.sqrt(kk % 12 + .5), a2 = kk * 2.4;
          let x = cx + Math.cos(a2) * r, z = cz + Math.sin(a2) * r;
          // 遠い行き先へ一息に飛ばさず、通れる範囲を少しずつ進む。
          if (far) {
            const dx = x - u.pos.x, dz = z - u.pos.z, d = Math.hypot(dx, dz);
            if (d > 2) { x = u.pos.x + dx * 2 / d; z = u.pos.z + dz * 2 / d; }
          }
          if (rt.world.walkable?.(x, z) === false || Math.abs((rt.world.heightAt?.(x, z) ?? y0) - y0) > 1.5 ||
              rt.army.wallBetween?.(u.pos, -1, { x, y: y0, z }) || (!far && g.units.some((v) => v !== u && v.alive && Math.hypot(v.pos.x - x, v.pos.z - z) < 0.8))) continue;
          if (!far) { u.moveTo = null; if (g.order === 'move' && !u.target) { g.order = 'hold'; g.anchor = { x: cx, z: cz }; } }
          u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt?.(x, z) ?? u.pos.y; u.warpedOnce = true; u._cpx = u.pos.x; u._cpz = u.pos.z; u._tkKs = null; kk++; break;
        }
      }
    }
  }
}
