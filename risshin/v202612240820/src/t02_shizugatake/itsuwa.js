// ======================================================================
// 賤ヶ岳の逸話（renraku 12/09 kaito「本の濃さは特別ミッションにしなくていい。その場に居合わせた時に演出として起きれば『わかってるな』となる」）
//   出所：docs/books/src_shizugatake.md（『賤嶽合戦記』改定史籍集覧 第十三冊）の「ゲームに入れる見せ場」5：
//     秀吉の旗本が「引き取る敵を撃て、手柄を立てよ、小姓ども法度を許す」と叫び、七本槍が駆けつける。石川兵助が七人より早く一番に槍を合わせて討死した。
//   任務にしない。字の説明も出さない。本人がその場に居合わせた時だけ一度起きる。?k_hyosuke=0 で前（起きない）。
//   段⑪（大岩山の北で佐久間の備を押し返す・phase 3.5）か段⑬（柴田の先手・phase 4）で、本人が小姓衆の 45m 内・佐久間の兵の 40m 内に居れば：
//     秀吉「小姓ども、今日ばかりは抜け駆けの法度を許す」→ 小姓衆の脇から石川兵助が一人駆け出し、一番に佐久間の兵へ槍を入れる（名乗り）
//     → 手負いのまま斬り合い、本物の刃で討たれる → 福島「兵助が討たれた…後れを取るな」・加藤「兵助の槍、無駄にはせぬ」。
//   兵助は本物の兵（狙われる・斬り合う）。討てるのは敵の刃だけで、筋書きから直に倒さない（K708）。十八秒で討たれねばそのまま小姓衆に加わる。
// 入れ方：b_t02_shizugatake.js の update で tick(rt, dt, { yari: F.yari, saku: [F.saku, F.mori], HASHIBA })。
// ======================================================================
import { allyGroup } from '../bhelp.js';

const OFF = typeof location !== 'undefined' && /[?&]k_hyosuke=0(&|$)/.test(location.search);
const KOSHO_NEAR = 45;   // 小姓衆から本人がこの内
const FOE_NEAR = 40;     // 佐久間の兵から本人がこの内
const alive = (u) => u && u.alive && !u.gone && !u.fleeing;
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function nearestFoe(groups, p) {
  let best = null, bd = 1e9;
  for (const g of groups) for (const u of g?.units || []) {
    if (!alive(u) || u.noTarget || u.civ || u.isStruct) continue;
    const d = d2(u.pos, p);
    if (d < bd) { bd = d; best = u; }
  }
  return best ? { u: best, d: bd } : null;
}

function start(rt, F, ctx) {
  const P = rt.player.u.pos;
  const kosho = (ctx.yari?.units || []).filter((u) => alive(u) && u.name && d2(u.pos, P) < KOSHO_NEAR);
  if (!kosho.length) return;
  const foe = nearestFoe(ctx.saku, P);
  if (!foe || foe.d > FOE_NEAR) return;
  // 兵助は本人に一番近い小姓の脇（敵へ向かって一歩前）から駆け出す
  kosho.sort((a, b) => d2(a.pos, P) - d2(b.pos, P));
  const k = kosho[0], fx = foe.u.pos.x - k.pos.x, fz = foe.u.pos.z - k.pos.z, fl = Math.hypot(fx, fz) || 1;
  const at = { x: k.pos.x + fx / fl * 2 + fz / fl * 2.2, z: k.pos.z + fz / fl * 2 - fx / fl * 2.2 };
  F.szHyo = { t: 0, ph: 1, at, foe: foe.u, g: null, u: null };
  rt.say('羽柴秀吉', '小姓ども、今日ばかりは抜け駆けの法度を許す！　手柄をせよ！', 3.2);
}

// 12/24 07 UTC クラウド 賤ヶ岳の持ち主（act bot --mobile 0726：十八秒で討たれなかった兵助が、駆け出した所 (106,175) に attack のまま独りで据わり、
//   526〜794秒の終わりまで『着いて待つ・行き先無し』の止まりに毎回出ていた＝「そのまま小姓衆に加わる」が書いてあるだけで、持ち場は駆け出した所のままだった）：
//   生き残った兵助の持ち場を二秒ごとに小姓衆（七本槍の組）の真ん中の脇へ移し、小姓衆と一緒に歩いて斬り合う。?sz1224hy=0 で前
const SZ1224HY = typeof location === 'undefined' || !/[?&]sz1224hy=0(&|$)/.test(location.search);
function followKosho(rt, S, ctx) {
  if (!SZ1224HY || !S.live || !S.g || !alive(S.u) || (S._fT || 0) > rt.t) return;
  S._fT = rt.t + 2;
  const c = ctx.yari?.count && ctx.yari.center ? ctx.yari.center() : null;
  if (!c) return;
  S.g.anchor = { x: c.x + 2.5, z: c.z + 1.5 };
  // 持ち場に縛らず、小姓衆の傍の敵へ自分から槍を入れに行く（0738：小姓衆の脇に移れても attack のまま『着いて待つ』で据わった）
  if (S.g.fixed) { S.g.fixed = false; S.g.aggro = 40; S.g.seekRange = 46; }
  if (d2(S.u.pos, S.g.anchor) > 6 && !S.u.atk) S.u.moveTo = { x: S.g.anchor.x, z: S.g.anchor.z };
}

function tickHyo(rt, dt, F, ctx) {
  const S = F.szHyo;
  if (S && S.ph === 9) { followKosho(rt, S, ctx); return; }
  if (!S) return;
  S.t += dt;
  if (S.ph === 1 && S.t >= 1.6) {
    S.ph = 2;
    try {
      S.g = allyGroup(rt, { name: '石川兵助', fixed: true, anchor: { ...S.at }, fullStrength: true, noMap: true, order: 'attack', aggro: 30, seekRange: 34, speed: 5.2, noRout: true },
        [{ type: 'samurai', n: 1, o: { name: '石川兵助', flag: ctx.HASHIBA, mustLive: false, invuln: false } }]);
      S.u = S.g.units.find((u) => u.name === '石川兵助') || S.g.units[0];
    } catch (e) { S.ph = 9; return; }
    if (!S.u) { S.ph = 9; return; }
    if (!alive(S.foe)) S.foe = nearestFoe(ctx.saku, S.u.pos)?.u || null;
    S.g.focus = S.foe;   // focus は兵（隊ではない）
    S.u.mustLive = false; S.u.invuln = false; S.u.noTarget = false;
    // 一番に駆けて手負いのまま斬り合う（本物の刃で討たれる。筋書きから直に倒さない）
    if (S.u.maxHp) S.u.hp = Math.min(S.u.hp, S.u.maxHp * 0.3);
  }
  if (S.ph >= 2 && S.ph < 5 && S.u) {
    const u = S.u;
    if (S.ph === 2 && alive(u)) {
      // 一番に敵へ駆ける：近い佐久間の兵へ向かう（斬り合いが始まれば斬り合いに任せる）
      if (!alive(S.foe)) S.foe = nearestFoe(ctx.saku, u.pos)?.u || null;
      if (S.foe && S.g.focus !== S.foe) S.g.focus = S.foe;
      if (S.foe && !u.atk && d2(u.pos, S.foe.pos) > 2.2) u.moveTo = { x: S.foe.pos.x, z: S.foe.pos.z };
      if (S.t >= 2.6) { S.ph = 3; rt.say('石川兵助', '石川兵助一光、一番槍つかまつる！', 2.6); }
    } else if (S.ph === 3 && alive(u) && S.foe && !u.atk && d2(u.pos, S.foe.pos) > 2.2 && alive(S.foe)) {
      u.moveTo = { x: S.foe.pos.x, z: S.foe.pos.z };
    }
    if (!u.alive || u.gone) {
      S.ph = 5; S.dt = S.t;
      rt.say('福島正則', '兵助が討たれた……！　兵助に後れを取るな、槍を入れよ！', 3);
    } else if (S.t > 18) {
      S.ph = 5; S.dt = S.t; S.live = true;
      rt.say('福島正則', '兵助に先を越されたわ！　皆、続け！', 2.6);
    }
  }
  if (S.ph === 5 && S.t - S.dt >= 3.4) {
    S.ph = 9;
    if (!S.live) rt.say('加藤清正', '兵助の槍、無駄にはせぬ！', 2.4);
  }
}

export function tick(rt, dt, ctx) {
  if (OFF || !rt.player?.u || rt.over || rt.flags.ending) return;
  const F = rt.flags;
  const on = F.phase === 3.5 || F.phase === 4;   // 段⑪で佐久間が早く崩れた時は、段⑬の佐久間の退きと柴田の先手へ（合戦記の「引き取る敵を撃て」）
  if (!on && !(F.szHyo && (F.szHyo.ph !== 9 || F.szHyo.live))) return;
  if (on && !F.szHyo && (F._szHyoT || 0) <= rt.t) { F._szHyoT = rt.t + 0.5; start(rt, F, ctx); }
  tickHyo(rt, dt, F, ctx);
}
