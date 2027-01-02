// 距離で判断と姿を省くのは iPhone だけ。パソコンは一人ずつ戦わせる。
import { k708Melee } from './k708_real_death.js';
import { MEM_TIGHT } from './settings.js';
// K708 に足す：遠くの押し合いで刃を打ち込む間合い（一秒・前列一人あたり）。前の間引きの〇・〇九を、本物の一太刀の数として〇・二二に（当たらなければ倒れない）
const F12CAMD_Q = typeof location !== 'undefined' && /[?&]f12camd=1(&|$)/.test(location.search);
// 12/26 kaito2 毎時（K265・army_groups.js の slotInto と同じ根）：二つの引数で包んだ g.slotPos は入れ物に書かない→返った席を写す。?try=1 の裏・?k1226sp=0 で前
const K1226SP = typeof location !== 'undefined' && /[?&]try=1(&|$)/.test(location.search) && !/[?&]k1226sp=0(&|$)/.test(location.search);
const slotInto = (g, i, n, p) => { const r = g.slotPos(i, n, p); if (K1226SP && r && r !== p) { p.x = r.x; p.z = r.z; } return p; };
// 12/27 軽くする28案の1「組ごとに考える」（kaito「全部やろう」・docs/specs/gouri_light_1227.md の 1 の下に数）：
//   足軽は組頭の号令で組ごとに動く。前からある組の代表の考えの写し（下の qualityThink・段1＝12〜28m だけ）を、段0（12m 内）と段2 の名無しの徒の兵にも広げる。
//   斬り合い中・十五m 内に敵・名のある者・騎馬・自分の組・門破り（assault）は今まで通り一人ずつ考える。パソコン（段なし）は前のまま。?root1227=1 で入（既定 切＝前と同じ）
const ROOT1227 = typeof location !== 'undefined' && /[?&]root1227=1(&|$)/.test(location.search);
// 軽くする28案の2「前の列だけ斬り合う」（12/27 一の組・docs/specs/gouri_light_1227.md の 2 の下・?root1227=1 の陰・?gouri2=0 でこの案だけ切）
const GOURI2 = ROOT1227 && !/[?&]gouri2=0(&|$)/.test(location.search);
const K708Q = typeof location !== 'undefined' && /[?&]k708v=0\b/.test(location.search) ? 0.09 : 0.22;
export function qualityHero(u) {
  return !!(u.isPlayer || u.name || u.isSub || u.type === 'busho');
}
export function qualityTier(previous, distance) {
  // 11/13 司令塔 K073（携帯 33ms）：近い段（骨入りに近い細かい姿）は 12〜24m まで。24m より先は中くらいの姿（段2）。目の前（12m 内）の甲冑は細かいまま
  if (previous == null) return distance <= 12 ? 0 : distance <= 24 ? 1 : 2;
  if (distance <= 12) return 0;
  if (distance > 28) return 2;
  if (previous === 0) return distance > 14 ? 1 : 0;
  if (previous === 2) return distance <= 24 ? 1 : 2;
  return 1;
}
const OLD_HERO = typeof location !== 'undefined' && location.search.includes('oldhero');   // 前後の比べ用
// 12/19 クラウド suwahara の持ち主：門破り専任の組（g.assault.gateOnly）の兵は携帯でも考えを省かない（K1219GQ・?k1219gq=0 で前）
const K1219GQ = !(typeof location !== 'undefined' && /[?&]k1219gq=0/.test(location.search));
function special(u) {
  return (OLD_HERO ? qualityHero(u) : u.isPlayer || u.name || u.type === 'busho') || u.isStandard || u.stdHeld || u.isStruct || u.type === 'dummy' ||
    // 11/21 クラウド 道明寺の持ち主（K564）：行軍の列（march_open.js・全戦の飾りの列）の noTarget は狙われないための印で、近い枠と遠くの間引きから外す訳ではない。
    //   外したままだと道明寺で列の十八人が戦の終わりまで骨入り（段0・1）に残り、骨入りが枠16の倍の40人になっていた
    // 11/21 クラウド 設楽原の持ち主（K564）：qIdle の兵（寄せの前に遠くで控える備・討たれず狙われず撃たない）は invuln・noTarget でも遠ければ考えを省く。
    //   設楽原の控えの武田 93人が戦の半ばまで全員一人ずつ考えていた。押し合いの損耗には数えない（下の qualityWork・損耗の輪で外す）
    u.type === 'porter' || u.invuln && !u.qIdle || u.mustLive || u.onWound || u.noTarget && !u.group?.marchDeco && !u.qIdle || u.climb || u.perch ||
    u.naka || u.dragging || u.downed || u.woundOut || u.rearWound || u.escort || u.jinchu || u.loopWall;
}
// 接点も共通の升目から探す。同距離なら従来の隊内の後ろの兵を選ぶ。
function qualityContact(bu, contact) {
  const au = contact.unit;
  if (bu.group !== contact.group || !bu.alive || !bu.qualityAbstract || bu.fleeing ||
      Math.abs(au.pos.y - bu.pos.y) > 1.8) return;
  const gap = (au.pos.x - bu.pos.x) ** 2 + (au.pos.z - bu.pos.z) ** 2;
  if (gap > contact.best || gap === contact.best && contact.a === au &&
      bu.qualityMemberOrder < contact.b.qualityMemberOrder) return;
  contact.best = gap; contact.a = au; contact.b = bu;
}
// 写真で40と16を同じ場面に並べるため、ページの window.__nearSkin で一時的に替えられる（何もしなければ16）
// 11/17 n-atsumi（K365 測り）：?nearskin=N でも替えられる（前後の比べ用。遊ぶ人の画面では使わない）
const NEAR_Q = typeof location !== 'undefined' ? +(location.search.match(/[?&]nearskin=(\d+)/)?.[1] || 0) : 0;
const nearSkin = () => (typeof window !== 'undefined' && window.__nearSkin) || NEAR_Q || 16;
// K675 Sanae：前は兵の輪の中で u を掴む閉包を作っていたので、輪の一周ごと（兵ごと・毎コマ）に閉じ込めの入れ物が JSC の山に生まれていた。
//   近くの敵の見張りは u を ctx で受ける作り置きの手に（答えは同じ）
const BY_QDIST = (a, b) => a.qualityDistance - b.qualityDistance;
const FOE_NEAR = (e, u) => { if (e.alive && e.team !== u.team && !e.fleeing && !e.isStruct && !e.civ) u._fn = true; };
// 同時に現れた兵の敵探索が〇・六秒ごとに重ならないよう、番号で三十二の時刻に分ける。
// 初回はその場で調べ、次回までの待ちは従来の〇・六秒以下。長い停止の後も位相を戻す。
const nextFoeScan = (u, time) => time + 0.6 - ((time + (u.id & 31) * (0.6 / 32)) % 0.6);
// 12/01 K738（6章の手3）：毎コマの巡りは for…of でなく番号で読む（入れ物を作らない・同じ順・同じ値）
export function prepareQuality(army, focus, cam, frustum, dt) {
  army.scanN = (army.scanN | 0) + (MEM_TIGHT ? 3 : 2);   // 12/11 改修08：下の全兵の巡りの数（units.js の scanN に足す）
  { const c = cam || focus; army._tfX = c.x; army._tfZ = c.z; }   // 12/25 K1344：遠い兵の据え直し（army_groups.js tidyFar）が据える先の遠さを測るカメラの置き場
  for (let _a = army.groups, _k = 0, g; _k < _a.length && (g = _a[_k], true); _k++) { g.qualityFar = MEM_TIGHT; if (!MEM_TIGHT) g.qualityCombat = false; }
  for (let _a = army.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) {
    // 11/21 K564（箕作の兵1800人で一コマ3ms）：Math.hypot は遅いので平方根で同じ距離を出す
    const fdx = u.pos.x - focus.x, fdz = u.pos.z - focus.z;
    u.focusD = Math.sqrt(fdx * fdx + fdz * fdz);
    if (cam) { const cdx = u.pos.x - cam.x, cdz = u.pos.z - cam.z; u.camD = Math.sqrt(cdx * cdx + cdz * cdz); } else u.camD = u.focusD;
    const distance = F12CAMD_Q ? u.focusD : Math.min(u.focusD, u.camD);   // 12/25 F12 ?f12camd（確かめの道具だけ）：細かさの段をカメラでなく本人からの近さだけで
    u.qualityDistance = distance;
    u.qualityWasOffscreen = u.offscreen;
    // 12/02 K210 kaito2 毎時二：special(u)（二十余りの字を読む）を兵ごとに一コマ二〜三度呼んでいた。下の三つの輪の間は印が変わらないので一度だけ読む（答えは同じ）
    u._qSp = special(u);
    // 11/14 K073・K287：携帯は 名のある将でも 本人から 70m より先は 細かい骨入り（段0）にしない（布陣図の将の名を付けた備が 四十人ほど増え 三角形 128万・描画 641 に跳ねた）。本人・近くの将は段0のまま
    // 11/17 n-atsumi（K365 携帯の重さ・手取川で骨入りの人が 名のある将40＋自分の組30 で枠16を大きく越え、骨入りの描く数90・影88）：
    //   名のある将の細かい姿は本人から 40m 内（前は 70m）。より先はほかの兵と同じ距離の決まり。自分の組（isSub）は下の近い順の枠で数える
    u.qualityTier = MEM_TIGHT ? (OLD_HERO ? (qualityHero(u) ? (u.isPlayer || distance < 70 ? 0 : 1) : qualityTier(u.qualityTier, distance)) : u.isPlayer || (u.name || u.type === 'busho') && distance < 40 ? 0 : qualityTier(u.qualityTier, distance)) : null;
    if (frustum) {
      army.tmpSphere.center.set(u.pos.x, u.pos.y + 1, u.pos.z);
      army.tmpSphere.radius = Math.max(u.mounted ? 6 : 3.4, (u.wpn?.userData.spec?.L || 0) + 1);
      u.offscreen = F12CAMD_Q ? false : !frustum.intersectsSphere(army.tmpSphere);   // 12/25 F12 ?f12camd（確かめの道具だけ）：画面の外かどうかを戦に入れない（全員を画面の中と見る）
    } else u.offscreen = false;
  }
  // 11/13 司令塔 K073：骨入りの近い人（段0・1）は、携帯では近い順に 40 体まで。それより外は段2（骨無しの束）へ回す（実機の骨入りの描画が約82体だった）
  // 11/16 owner-3（物差し④・司令塔の決め）：骨入りの近い人の枠を 40→NEAR_SKIN（16）へ。外は焼いた動きの絵（crowd_vat.js）の束。
  if (MEM_TIGHT && army.units.length > nearSkin()) {
    const cand = army._qCap || (army._qCap = []); cand.length = 0;
    for (let _a = army.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) if (u.alive && u.qualityTier !== 2 && !u._qSp) cand.push(u);
    if (cand.length > nearSkin()) {
      if (typeof window !== 'undefined' && window.__apx?.qcapsort) {
        cand.sort(BY_QDIST);
        for (let i = nearSkin(); i < cand.length; i++) if (cand[i].qualityDistance > 8) cand[i].qualityTier = 2;
      } else {
        // 12/11 改修09 t45：近い順の sort をやめ、決まった枠（近い K 人）を一度の巡りで選ぶ。同じ距離は前の並び（先の者）を残す＝安定な sort と同じ答え
        const K = nearSkin(), top = army._qTop || (army._qTop = []), stamp = army._qTopS = (army._qTopS | 0) + 1;
        top.length = 0;
        let worst = -1, worstD = -1;
        for (let i = 0; i < cand.length; i++) {
          const u = cand[i], d = u.qualityDistance;
          if (top.length < K) { top.push(i); if (d >= worstD) { worstD = d; worst = top.length - 1; } continue; }
          if (!(d < worstD)) continue;
          top[worst] = i;
          worstD = -1;
          for (let j = 0; j < K; j++) { const dj = cand[top[j]].qualityDistance; if (dj > worstD || dj === worstD && top[j] > top[worst]) { worstD = dj; worst = j; } }
        }
        for (let j = 0; j < top.length; j++) cand[top[j]]._qTopAt = stamp;
        for (let i = 0; i < cand.length; i++) if (cand[i]._qTopAt !== stamp && cand[i].qualityDistance > 8) cand[i].qualityTier = 2;
      }
    }
  }
  for (let _a = army.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) {
    const distance = u.qualityDistance;
    // 近接の相手が近景に残る間は、背後の敵も同じ当たり計算で戦う。
    // 11/21 クラウド kaito2（K564 根白坂のパソコン：兵5174で一コマ9ms）：近い相手・十五m 内の敵の確かめは携帯（MEM_TIGHT）の qualityAbstract にだけ効く。
    //   パソコンは qualityAbstract が常に偽なので、兵ごとの距離の計算を省く（動きは同じ）
    const closeTarget = MEM_TIGHT && u.target?.pos && u.target.alive && (qualityHero(u.target) || u.target.qualityTier === 0) &&
      Math.hypot(u.pos.x - u.target.pos.x, u.pos.z - u.target.pos.z) < 14;
    const wasAbstract = u.qualityAbstract;
    // 11/13 K074（kaito「構えの兵が敵の前で突っ立つ・15m 内は斬り合う」）：敵が 15m 内にいる兵は、遠くても考えを省かず 普通に戦う（斬り合いの絵になる）。0.6 秒に一度だけ調べる
    let foeNear = false;
    if (MEM_TIGHT && u.alive && u.qualityTier === 2 && distance < 45 && !u._qSp) {   // 本人から 45m 内だけ（遠くの斬り合いは考えを省いたまま＝実機の重さ 26ms の増え分を抑える）
      if (!(u._fnT > army.time)) { u._fnT = nextFoeScan(u, army.time); u._fn = false; army.forNear(u.pos.x, u.pos.z, 15, FOE_NEAR, u); }
      foeNear = !!u._fn;
    } else if (MEM_TIGHT && u.alive && u.qualityTier === 2 && u.group?.k708ContactAt > army.time - 2 && !u._qSp) {
      // K708（kaito 11/26「決まった数を間引く倒し方をやめて」）：遠くでも敵と触れ合う組の、敵の四m 内に立つ者だけは考えを省かず本当に斬り合う（倒れるのは本物の当たりだけ）
      if (!(u._fnT > army.time)) { u._fnT = nextFoeScan(u, army.time); u._fn = false; army.forNear(u.pos.x, u.pos.z, 4, FOE_NEAR, u); }
      foeNear = !!u._fn;
    }
    // 12/04 クラウドわ K113（野田・福島 act bot --mobile：自分の組の六人が骨入りの枠 16 から外れて考えを省かれ、詰め陣の幕の内 (47,38.5) に戦の終わりまで一点に重なった）：
    //   自分の組（isPlayerSquad）は姿は枠どおり軽くしても、考えと歩みは省かない（幕・柵の口を探す近い兵の歩みで付いて来る）
    // 12/19 クラウド suwahara の持ち主（act bot --mobile 0833・0836 の4戦中3戦が門の段のまま日暮れ）：携帯で本人が門から遠いと、門破りの組の兵が考えを省かれ（11人中8人）、
    //   門の狙い（army_think の gateOnly の道）を持たず土橋の上と空堀の底で立ち、一の門の傷が百八十九秒から止まった（描かず UA=iphone・本人を陣の前に置いた試し）。
    //   門破り専任の組（十人前後）だけは考えを省かない（姿の段は枠どおり・重さは考えの分だけ）。高天神・本能寺・真田丸・仙石堀・山中の門破りの組にも同じに効く
    const gateWork = K1219GQ && u.group?.order === 'assault' && u.group.assault?.gateOnly && !u.mounted;
    // 12/31 K1689：持ち場の槍列へ呼ばれて歩く者（frontline_density.js gatherTick・多くて十六人）は考えと歩みを省かない（省くと呼んでも動かない）
    const gathering = u.frontlineStep?.gather && u.frontlineStep.until > army.time;
    u.qualityAbstract = !!(MEM_TIGHT && u.alive && !u._qSp && !gathering && !closeTarget && !foeNear && !u.group?.isPlayerSquad && !gateWork &&
      (u.qualityTier === 2 || (F12CAMD_Q ? false : u.offscreen) && distance > 14));   // 12/25 F12 ?f12camd：画面の外かどうかで考えを省かない
    if (wasAbstract && !u.qualityAbstract) {
      u.aiT = 0; u.detailNextAt = 0; u.detailSenseAt = 0; u.qualityMoveDt = 0;
      u.vel.x = u.vel.z = 0; u.motionDt = 0; u.motionFrame = 0;
    }
    if (u.alive && u.group && u.qualityTier !== 2) u.group.qualityFar = false;
  }
  if (!MEM_TIGHT) { army.qualityDt = 0; return; }
  // 全員の段を決めてから古い攻撃を外す。相手の段の判定を巡回順に左右させない。
  for (let _a = army.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) if (u.qualityAbstract) {
    u.target = null; u.atk = null; u.swing = null; u.bind = null;
    u.hit = null; u.contactStopT = 0;
  }
  // 部隊の損耗は毎秒約1.7回。双方の人数を先に集めてから同時に計上する。
  army.qualityDt = (army.qualityDt || 0) + dt;
  if (army.qualityDt < 0.6) return;
  const elapsed = army.qualityDt; army.qualityDt = 0;
  for (let _a = army.groups, _k = 0, g; _k < _a.length && (g = _a[_k], true); _k++) {
    g.qualityCombat = false;
    const q = g.qualityWork || (g.qualityWork = { n: 0, x: 0, z: 0, y: 0, x0: 0, x1: 0, z0: 0, z1: 0, loss: 0, source: null, members: [] });
    q.n = q.x = q.z = q.y = q.loss = 0; q.source = null; q.members.length = 0;
    q.x0 = q.z0 = Infinity; q.x1 = q.z1 = -Infinity;
    for (let _a = g.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) {
      if (!u.alive || !u.qualityAbstract || u.fleeing || g.routed || u.qIdle && (u.invuln || u.noTarget)) continue;
      u.qualityMemberOrder = q.members.length;
      q.members.push(u); q.n++; q.x += u.pos.x; q.z += u.pos.z; q.y += u.pos.y; q.source = u;
      q.x0 = Math.min(q.x0, u.pos.x); q.x1 = Math.max(q.x1, u.pos.x);
      q.z0 = Math.min(q.z0, u.pos.z); q.z1 = Math.max(q.z1, u.pos.z);
    }
    if (q.n) { q.x /= q.n; q.z /= q.n; q.y /= q.n; }
  }
  for (let i = 0; i < army.groups.length; i++) {
    const a = army.groups[i], p = a.qualityWork;
    if (!p.n || a.hidden || a.civ) continue;
    for (let j = i + 1; j < army.groups.length; j++) {
      const b = army.groups[j], q = b.qualityWork;
      if (!q.n || b.team === a.team || b.hidden || b.civ || Math.abs(p.y - q.y) > 1.8) continue;
      const dx = Math.max(0, p.x0 - q.x1, q.x0 - p.x1), dz = Math.max(0, p.z0 - q.z1, q.z0 - p.z1);
      if (dx * dx + dz * dz > 25) continue;
      // 広がった隊同士の囲みだけで接敵扱いにしない。部隊の接点を一つだけ求める。
      const contact = army.qualityContact || (army.qualityContact = { a: null, b: null, unit: null, group: null, best: 25 });
      contact.a = contact.b = null; contact.group = b; contact.best = 25;
      for (let _a = p.members, _k = 0, au; _k < _a.length && (au = _a[_k], true); _k++) {
        contact.unit = au;
        army.forNear(au.pos.x, au.pos.z, Math.sqrt(contact.best), qualityContact, contact);
      }
      const contactA = contact.a, contactB = contact.b;
      if (!contactA || army.wallBetween(contactA.pos, -1, contactB.pos)) continue;
      a.qualityCombat = b.qualityCombat = true;
      a.k708ContactAt = b.k708ContactAt = army.time;
      // 接する前列の数・士気・兵種で押し合いの損耗を決める。個々の振りと当たりは作らない。
      const front = Math.min(p.n, q.n, Math.max(1, Math.sqrt(Math.min(p.n, q.n))));
      p.loss += front * elapsed * K708Q * (0.5 + b.morale / 100) * (q.source.mounted ? 1.5 : 1);
      q.loss += front * elapsed * K708Q * (0.5 + a.morale / 100) * (p.source.mounted ? 1.5 : 1);
      p.foe = contactB; q.foe = contactA;
    }
  }
  for (let _a = army.groups, _k = 0, g; _k < _a.length && (g = _a[_k], true); _k++) {
    const q = g.qualityWork;
    g.qualityLoss = Math.min(K708Q > 0.09 ? 14 : 8, (g.qualityLoss || 0) + q.loss);   // K708 に足す：届く敵を待つ打ち込みの溜めを八→十四
    if (!q.loss) continue;
    for (let _a = g.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) {
      if (g.qualityLoss < 1) break;
      if (!u.alive || !u.qualityAbstract || u.fleeing || special(u) || u.qIdle && (u.invuln || u.noTarget)) continue;
      // 11/19 クラウド今福の持ち主：noQualityLoss の兵（控えの組）は遠くの押し合いの損耗で消さない。損耗はその兵が受けた事にして減らす（印を付けた戦だけが変わる）
      if (u.noQualityLoss) { g.qualityLoss--; continue; }
      // K708（kaito 11/26「決まった数を間引く倒し方をやめて」）：届く所の本物の敵が本当に一太刀入れ、当たった時だけ倒れる。
      //   打って当たらなければ（受けた・かわした）損耗は一つ使ったことにして次へ（同じ兵へ何度も打ち込んで倒すまで続けない）。
      //   刃の届く敵がまだいない兵は飛ばして次の兵へ（損耗は取っておき、寄った時に使う。溜まりすぎないよう組ごとに八まで）
      // K708 に足す（kaito「その分もっと」）：打って倒れなかった（受けた・かわした・浅手）一合は損耗を三分の一だけ使う＝届く敵は倒れるまで三合ほど打ち込み続ける（本物の当たりで倒れる数を前の間引きの数へ戻す）
      const r708 = k708Melee(army, u, q.foe);
      if (r708 === 2) g.qualityLoss--; else if (r708 === 1) g.qualityLoss -= 0.34;
    }
  }
}

export function qualityThink(army, u, immediate = false) {
  // 代表の索敵と共有結果の保存を同じ予算内で行う。予約直後の古い狙いを保存しない。
  if (army.budgetThinking && !immediate) { army.thinkWork.add(u, true); return; }
  const kumi1 = ROOT1227 && u.qualityTier != null && u.qualityTier !== 1 && !u.isSub && !u.group.isPlayerSquad && u.group.order !== 'assault';
  if (u.qualityTier !== 1 && !kumi1 || special(u) || u.fleeing || u.group.routed || u.mounted) {
    army.thinkNow(u); return;
  }
  const g = u.group;
  // 案2：斬り合うのは前の列だけ。後ろの列（名無しの徒・槍刀・自分は打っても打たれてもいない・七m 内に敵がいない）は、
  //   相手探しと当たりの計算を毎回（毎秒 20 回）せず、自分の前の答え（相手・行き先）のまま 0.25 秒進む（毎秒 4 回）。
  //   相手が倒れた・号令が替わった・打たれた時はその場で考え直す。立ち尽くさない（K074）よう、行き先は自分の答えのまま（寄せは止めない）。
  if (GOURI2 && u.qualityTier != null && !u.isSub && !g.isPlayerSquad && g.order !== 'assault' && u.type !== 'gun' && u.type !== 'bow' &&
      !u.atk && !u.swing && !u.bind && !u.hit && !(u.stagger > 0)) {
    if (u.g2At > army.time && u.g2Sig === g.signalSerial && u.g2Order === g.order && (!u.target || u.target.alive && !u.target.gone)) return;
    u.g2At = 0;
    if ((u.target?.alive || army.nearestEnemy(u, 15, (o) => !o.fleeing && !o.isStruct)) && !army.nearestEnemy(u, 7)) {
      army.thinkNow(u);
      if (!u.atk && !u.swing && !u.bind) { u.g2At = army.time + 0.25; u.g2Sig = g.signalSerial; u.g2Order = g.order; }
      return;
    }
  }
  const decisions = g.qualityDecisions || (g.qualityDecisions = new Map());
  let q = decisions.get(u.type);
  if (!q) { q = { at: 0, target: null, dx: 0, dz: 0, moving: false, slot: { x: 0, z: 0 } }; decisions.set(u.type, q); }
  // 交戦中は各兵が自分の位置から相手・前後列・槍の間合いを選ぶ。
  // 代表の相手と移動差分を写すと、一人へ向きがそろい、隣の敵を押さえなくなる。
  // 非交戦時の行軍だけは従来どおり判断を共有する。
  if (u.target?.alive || q.target?.alive || u.atk || u.swing || u.bind || u.hit) {
    // ここは判断予算の実行中。再予約すると、呼び元の完了処理で予約が消えてしまう。
    army.thinkNow(u); return;
  }
  // 代表の答えを写すと、代表が後ろの列で敵が見えない時に、目の前の敵を前に組の全員が立ち尽くす（K074 11/13 クラウドわ：天王寺で持ち場の槍の前列が1〜12m の敵を前に20秒動かず）。
  //   15m の内に敵が居る兵は自分で考える（持ち場の者が斬り合いに出る間合い＝army_think の 15m）（寄せて行く途中の兵は上で自分で考えている）。
  if (army.nearestEnemy(u, 15, (o) => !o.fleeing && !o.isStruct)) { army.thinkNow(u); return; }
  if (q.at <= army.time || q.order !== g.order || q.signal !== g.signalSerial || q.target && !q.target.alive) {
    // 兵種ごとの代表だけが索敵する。移動先は各自の持ち場へ同じ差分を渡す。
    army.thinkNow(u);
    const slot = g.slotPos(u.slot, g.initial, q.slot);
    q.target = u.target; q.moving = !!u.moveTo;
    q.dx = u.moveTo ? u.moveTo.x - slot.x : 0; q.dz = u.moveTo ? u.moveTo.z - slot.z : 0;
    q.at = army.time + 0.2; q.order = g.order; q.signal = g.signalSerial;
    return;
  }
  u.target = q.target; u.watch = null;
  if (q.moving) {
    const point = u.qualityPoint || (u.qualityPoint = { x: 0, z: 0 });
    slotInto(g, u.slot, g.initial, point); point.x += q.dx; point.z += q.dz; u.moveTo = point;
  } else u.moveTo = null;
}
