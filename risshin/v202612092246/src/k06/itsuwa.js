// ======================================================================
// 関ヶ原の逸話（kaito 12/09「本の濃さは特別ミッションにしなくていい。家康が苛立って旗本の指物を切った場面が、
//   本陣の近くに居合わせた時に演出として起きれば『わかってるな』となる」）
//   出所：docs/books/tairan_sekigahara_06.md 第38話（家康本陣の逸話）・docs/books/sekigahara_neta.md。
//   任務にしない。字の説明も出さない。本人が家康のそばに居合わせた時だけ一度起きる：
//   旗本の一人が勢い込んで床几の前へ駆け込む→家康が立って抜き打ちに斬りつけ→その者の背の指物が切れて地に落ちる
//   →一言の叱り→少しして詫びの一言。周りの旗本は膝をつく。?k06itsu=0 で前（起きない）。
// 入れ方：b_k06_sekigahara.js の update で tick(rt, dt, F.ieyasuU, F.ieyasu) を毎コマ。
// ======================================================================
import * as THREE from 'three';
import { dismountNow } from '../cavalry_tactics.js';
const OFF = typeof location !== 'undefined' && /[?&]k06itsu=0(&|$)/.test(location.search);
const NEAR = 30;      // 本人が家康からこの内に居合わせた時
const FOE_R = 28;     // 家康の周りに敵がいる間は起こさない（島津の退き口の最中など）

const alive = (u) => u && u.alive && !u.gone;

function pickPage(g, lord) {
  let best = null, bd = 14;
  for (const u of g?.units || []) {
    if (u === lord || !alive(u) || u.isPlayer || u.mounted || !u.flag || !u.flag.visible) continue;
    const d = Math.hypot(u.pos.x - lord.pos.x, u.pos.z - lord.pos.z);
    if (d > 2.5 && d < bd) { bd = d; best = u; }
  }
  return best;
}

// 背の指物を地に落とす（lethal_story の旗を捨てる形と同じ：形と布は使い回し、竿の根から倒す）
function dropSashi(rt, S, u) {
  const f = u.flag;
  if (!f) return;
  const m = f.clone();
  m.matrixAutoUpdate = true;
  const h = rt.world.heightAt(u.pos.x, u.pos.z);
  const hd = (u.heading || 0) + Math.PI;   // 斬られて後ろへ落ちる
  m.position.set(u.pos.x + Math.sin(hd) * 0.7, h + 0.12, u.pos.z + Math.cos(hd) * 0.7);
  m.scale.copy(f.scale);
  rt.scene.add(m);
  f.visible = false;
  u._lsNoFlag = true;
  const dh = rt.world.heightAt(m.position.x, m.position.z - 4) - h;
  S.fall = { m, u, t: 0, yaw: (u.heading || 0) + Math.PI / 2, end: Math.max(-2.3, Math.min(-0.9, Math.atan2(-4, dh))) };
  m.rotation.set(0, S.fall.yaw, 0);
}

export function tick(rt, dt, lord, g) {
  if (OFF || rt.over) return;
  const F = rt.flags;
  const S = F.itsuwa || (F.itsuwa = { ph: 0 });
  if (S.fall) {
    const L = S.fall;
    if (L.u.flag && L.u.flag.visible) L.u.flag.visible = false;
    if (L.t < 1) { L.t = Math.min(1, L.t + dt / 0.9); L.m.rotation.set(L.t * L.t * L.end, L.yaw, 0); }
  }
  if (S.ph === 9) return;
  if (!alive(lord) || !rt.player?.u) return;
  const P = rt.player.u.pos;
  if (S.ph === 0) {
    // 戦が膠着して家康が床几から立った後（⑥〜）か、陣場野へ本陣が進んだ後だけ
    if (!((F.step ?? 0) >= 6 || F.jinba) || F.honjinMoving && !F.jinba) return;
    if (F.kubi || F.kubiT || F.ending || (F.step ?? 0) >= 12) return;   // 首実検（startKubi・⑫）と重ねない
    if ((S.chk = (S.chk || 0) - dt) > 0) return;
    S.chk = 0.5;
    if (Math.hypot(P.x - lord.pos.x, P.z - lord.pos.z) > NEAR) return;
    let foe = false;
    rt.army.forNear(lord.pos.x, lord.pos.z, FOE_R, (u) => { if (!foe && u.alive && u.team !== lord.team && !u.civ) foe = true; });
    if (foe) return;
    const page = pickPage(g, lord);
    if (!page) return;
    S.page = page; S.from = { x: page.pos.x, z: page.pos.z }; S.t = 0; S.ph = 1;
    const a = Math.atan2(lord.pos.x - page.pos.x, lord.pos.z - page.pos.z);
    S.to = { x: lord.pos.x - Math.sin(a) * 1.7, z: lord.pos.z - Math.cos(a) * 1.7 };
    page.heading = a;
    return;
  }
  const page = S.page;
  S.t += dt;
  if (!alive(page)) { S.ph = 9; lord._itsuSwing = false; return; }
  if (S.ph === 1) {
    // 旗本が勢い込んで床几の前へ駆け込む（0.9秒）
    const k = Math.min(1, S.t / 0.9);
    page.pos.x = S.from.x + (S.to.x - S.from.x) * k;
    page.pos.z = S.from.z + (S.to.z - S.from.z) * k;
    page.pos.y = rt.world.heightAt(page.pos.x, page.pos.z);
    page.moving = 1;
    if (k >= 1) {
      S.ph = 2; S.t = 0; page.moving = 0;
      // 家康が立ち、その者へ向いて抜き打ち
      lord._itsuSwing = true; lord._crouch = false;
      lord.heading = Math.atan2(page.pos.x - lord.pos.x, page.pos.z - lord.pos.z);
      try { rt.army.startSwing(lord, 'slash', null); } catch (e) { /* 振りが無くても続く */ }
      rt.say('徳川家康', '馬鹿者！　本陣へ駆け込むとは何事か！', 2.6);
    }
    return;
  }
  if (S.ph === 2) {
    // 床几の総大将は戦の思案から外れて振りの時が進まない事がある。ここで進める
    const sw = lord.swing;
    if (sw && sw.t < S.t) sw.t = S.t;
    if (S.t >= 0.35 && !S.cut) { S.cut = true; dropSashi(rt, S, page); page._crouch = true; page.moving = 0; }
    if (S.t >= 1.6) {
      S.ph = 3; S.t = 0; lord._itsuSwing = false;
      // 周りの旗本は膝をつく
      for (const u of g?.units || []) if (u !== lord && alive(u) && Math.hypot(u.pos.x - lord.pos.x, u.pos.z - lord.pos.z) < 12) u._crouch = true;
    }
    return;
  }
  if (S.ph === 3 && S.t >= 4.5) {
    S.ph = 9;
    rt.say('徳川家康', '……許せ。若い頃の悪い癖が出た', 3);
    rt.after(5, () => { for (const u of g?.units || []) if (u !== lord && alive(u)) u._crouch = false; });
  }
}

// ----------------------------------------------------------------------
// 平塚為広の最期（関原軍記大成 巻二十六・docs/books/sekigahara_neta.md 場面4）：
//   寝返りで大谷勢が崩れる時、傷を負った為広は畔に腰かけて息をつく。小川家の樫井庄兵衛が「平塚殿とお見受けした。一槍参らん」と
//   声をかけると立ち上がり「いざ来れ」と突き合い、突き伏せられる際に十文字槍を投げ出して「汝が重宝にせよ」と首を授けた。
//   本人が為広から 45m の内に居合わせた時だけ、討ち死にをこの形で見せる（居合わせなければ前のまま、その場で討ち死に）。?k06itsu=0 で前。
// 入れ方：otaniFall で為広を討つ前に startHira(rt, u, foes) が true なら討たずに任せる。update で tickHira(rt, dt) を毎コマ。
// ----------------------------------------------------------------------
const HIRA_NEAR = 45;

export function startHira(rt, u, foes) {
  if (OFF || !alive(u) || !rt.player?.u) return false;
  const F = rt.flags;
  if (F.hiraItsu) return false;
  const P = rt.player.u.pos;
  if (Math.hypot(P.x - u.pos.x, P.z - u.pos.z) > HIRA_NEAR) return false;
  // 声をかける者：寝返った隊（小川・脇坂・小早川）の侍か足軽で為広に一番近い者（35m 内）
  let att = null, bd = 35;
  for (const g of foes) for (const o of g?.units || []) {
    if (!alive(o) || o.isPlayer || o.mounted || o.team === u.team) continue;
    const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
    if (d < bd) { bd = d; att = o; }
  }
  if (!att) return false;
  u.invuln = true; u.noTarget = true; u.target = null; u.atk = null; u.swing = null;
  if (!u.mounted) u._crouch = true;   // 畔に腰かけて息をつく
  const a = Math.atan2(u.pos.x - att.pos.x, u.pos.z - att.pos.z);
  F.hiraItsu = { ph: 1, t: 0, u, att, seat: { x: u.pos.x, y: u.pos.y, z: u.pos.z }, from: { x: att.pos.x, z: att.pos.z },
    to: { x: u.pos.x - Math.sin(a) * 2.2, z: u.pos.z - Math.cos(a) * 2.2 }, walk: Math.min(3, Math.max(0.8, bd / 5)) };
  return true;
}

function hiraDie(rt, S) {
  const u = S.u;
  S.ph = 9;
  if (!alive(u)) return;
  u.invuln = false; u.noTarget = false; u._crouch = false; u.mustLive = false; u.hp = 0;
  const A = rt.army, src = alive(S.att) ? S.att : null;
  // 樫井の槍が本当に突き伏せた一突き（K708 の本物の当たりの道として倒す）。樫井が居ない時は前のまま共通の倒しに任せる
  if (src) A._k708R = (A._k708R || 0) + 1;
  try { A.kill(u, src); } catch (e) { /* 討てなくても戦は続く */ } finally { if (src) A._k708R--; }
}

export function tickHira(rt, dt) {
  const S = rt.flags.hiraItsu;
  if (!S || S.ph === 9) return;
  const u = S.u, att = S.att;
  S.t += dt;
  if (!alive(u)) { S.ph = 9; return; }
  // 為広は崩れた隊と逃げず、その場に残る
  u.pos.x = S.seat.x; u.pos.y = S.seat.y; u.pos.z = S.seat.z; u.moving = 0; u.target = null; u.atk = null;
  if (!alive(att) || S.t > 12) { hiraDie(rt, S); return; }
  att.target = null; att.atk = null; att.moveTo = null;
  if (S.ph === 1) {
    // 樫井が歩み寄る
    const k = Math.min(1, S.t / S.walk);
    att.pos.x = S.from.x + (S.to.x - S.from.x) * k;
    att.pos.z = S.from.z + (S.to.z - S.from.z) * k;
    att.pos.y = rt.world.heightAt(att.pos.x, att.pos.z);
    att.heading = Math.atan2(u.pos.x - att.pos.x, u.pos.z - att.pos.z);
    att.moving = 1;
    if (k >= 1) {
      S.ph = 2; S.t = 0; att.moving = 0;
      rt.say('樫井庄兵衛', '平塚殿とお見受けした。一槍参らん！', 2.8);
    }
    return;
  }
  att.pos.x = S.to.x; att.pos.z = S.to.z; att.moving = 0;
  att.heading = Math.atan2(u.pos.x - att.pos.x, u.pos.z - att.pos.z);
  if (S.ph === 2 && S.t >= 2.4) {
    // 立ち上がって向き直る
    S.ph = 3; S.t = 0; u._crouch = false;
    u.heading = Math.atan2(att.pos.x - u.pos.x, att.pos.z - u.pos.z);
    rt.say('平塚為広', 'いざ来れ！', 2);
    return;
  }
  if (S.ph === 3) {
    u.heading = Math.atan2(att.pos.x - u.pos.x, att.pos.z - u.pos.z);
    if (S.t >= 0.6 && !S.sw1) { S.sw1 = true; try { rt.army.startSwing(u, 'thrust', null); } catch (e) { /* 振りが無くても続く */ } }
    if (S.t >= 1.4 && !S.sw2) { S.sw2 = true; try { rt.army.startSwing(att, 'thrust', null); } catch (e) { /* 同上 */ } }
    if (S.t >= 1.9) {
      // 突き伏せられる際に十文字槍を投げ出して首を授ける
      rt.say('平塚為広', '……この十文字、汝が重宝にせよ', 3);
      hiraDie(rt, S);
    }
  }
}

// ----------------------------------------------------------------------
// 井伊直政の落馬（関原軍記大成 巻二十七・docs/books/sekigahara_neta.md 場面5）：島津を追った直政は一騎で高みへ駆け、
//   腰に種子島を付けて待つ島津の兵に撃たれた（柏田源太の一発が腕に当たる）。義弘「前に来るは大将ぞ、撃ち落とせ」。
//   前は使番の一言と遠くの斉射の音だけで、直政は馬上のままだった→島津の鉄砲の兵が直政へ向いて火を吹き、直政が本当に鞍から落ちて伏せ、
//   起き上がって徒歩で下知を続ける（不死身のまま・空き馬へ乗り直すのは共通の K715 に任せる）。?k06naomasa=0 で前。
// 入れ方：b_k06_sekigahara.js の M12（⑪の五十五秒後）で naomasaFall(rt, F.ii, [F.shima, ...]) を呼ぶ。
// ----------------------------------------------------------------------
const NAO_OFF = OFF || typeof location !== 'undefined' && /[?&]k06naomasa=0(&|$)/.test(location.search);

export function naomasaFall(rt, iiG, shimaGs) {
  if (NAO_OFF) return null;
  const A = rt.army;
  const u = (iiG?.units || []).find((o) => o.name === '井伊直政' && alive(o)) || A.units.find((o) => o.name === '井伊直政' && alive(o));
  if (!u || !u.mounted || !u.horse || !A.pullOff) return null;
  // 撃ち手：直政に一番近い島津の鉄砲の兵（100m 内）。居なければ島津の誰か（遠ければ撃ち手無しで音だけ）
  let sh = null, bd = 100;
  for (const g of shimaGs) for (const o of g?.units || []) {
    if (!alive(o) || o.mounted || o.team === u.team) continue;
    const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) - (o.type === 'gun' ? 20 : 0);
    if (d < bd) { bd = d; sh = o; }
  }
  if (sh) {
    sh.heading = Math.atan2(u.pos.x - sh.pos.x, u.pos.z - sh.pos.z);
    const fx = Math.sin(sh.heading), fz = Math.cos(sh.heading), y = sh.pos.y + 1.46;
    const mx = sh.pos.x + fx * 1.3, mz = sh.pos.z + fz * 1.3;
    try { A.flash(mx, y, mz, 1); A.smoke(mx, y, mz, fx, fz, 1.35); } catch (e) { /* 煙が無くても続く */ }
    sh.fireT = 0.45; sh.gunShotAt = A.time;
  }
  A.play('gun', sh ? sh.pos : u.pos, 1.6);
  // 腕を撃たれ、鞍から落ちる（命は減らさない：不死身の総大将格。落ちる時の削りで尽きないよう一度満たす）
  const hp0 = u.hp; u.hp = Math.max(u.hp, u.maxHp || 200);
  try { A.burst(u.pos.x, u.pos.y + 2.1, u.pos.z, 4, 'blood', 0, 0, u.pos.y); } catch (e) { /* 同上 */ }
  A.pullOff(u, sh, true);
  u.hp = Math.max(hp0 * 0.7, u.hp);
  u.target = null; u.atk = null;
  return u;
}

// ----------------------------------------------------------------------
// 小早川の下山の一斉射撃（関原軍記大成 巻二十六・docs/books/sekigahara_neta.md 場面3・見せ場3）：
//   秀秋は貝を吹かせ旗を立て直し、松尾山を下りながら鉄砲六百挺を雨のように撃ち、鬨を作った。
//   前は旗が動き「寝返り」の札が出るだけで、山の上の一万五千は黙って歩いていた。
//   寝返りが決まった時に一度だけ：法螺貝→隊の先の者の筒先から大谷の方へ白煙の幕を三度→鬨。字は足さない。?k06koba=0 で前。
// 入れ方：b_k06_sekigahara.js の flip で寝返りが決まった所から kobaVolley(rt, F.kobaG, 大谷の陣)。
// ----------------------------------------------------------------------
const KOBA_OFF = typeof location !== 'undefined' && /[?&]k06koba=0(&|$)/.test(location.search);
export function kobaVolley(rt, g, aim) {
  if (KOBA_OFF || !g || !g.units || !aim) return;
  const F = rt.flags;
  if (F._kobaVolley) return;
  F._kobaVolley = true;
  const c = g.center();
  try { rt.army.play('horagai', { x: c.x, z: c.z }, 1.0); } catch (e) { /* 音が無くても続く */ }
  const fire = (k) => {
    if (F.ending || !g.units) return;
    // 大谷の陣に近い順に先の者（鉄砲の者を先に）から十八人：その者の筒先から大谷の方へ
    const d2 = (u) => (u.pos.x - aim.x) ** 2 + (u.pos.z - aim.z) ** 2;
    const live = g.units.filter((u) => alive(u) && u.type !== 'busho');
    live.sort((a, b) => (a.type === 'gun' ? 0 : 1) - (b.type === 'gun' ? 0 : 1) || d2(a) - d2(b));
    const front = live.slice(0, 18);
    if (!front.length) return;
    let sx = 0, sz = 0;
    for (const u of front) {
      const dx = aim.x - u.pos.x, dz = aim.z - u.pos.z, L = Math.hypot(dx, dz) || 1;
      // 一斉に撃つが、一人ずつ少しずらして筒先の煙を一枚の幕にする
      const x = u.pos.x + dx / L * 1.2 + (k - 1) * 0.3, z = u.pos.z + dz / L * 1.2;
      try { rt.army.smoke(x, rt.world.heightAt(x, z) + 1.5, z, dx / L, dz / L, 1); } catch (e) { /* 煙が無くても続く */ }
      sx += x; sz += z;
    }
    try { rt.army.play('volley', { x: sx / front.length, z: sz / front.length }, 1.0); } catch (e) { /* 同上 */ }
  };
  rt.after(1.6, () => fire(0));
  rt.after(3.4, () => fire(1));
  rt.after(5.0, () => fire(2));
  rt.after(6.2, () => { if (!F.ending) { const q = g.center(); try { rt.army.play('toki', { x: q.x, z: q.z }, 1.0); } catch (e) { /* 同上 */ } } });
}

// ----------------------------------------------------------------------
// 大谷吉継の最期（関原軍記大成 巻二十六・docs/books/sekigahara_neta.md 場面4・見せ場5）：
//   湯浅五助が走り帰って「裏切りあり。戸田殿・平塚殿は討たれ給う」と泣いて告げる。吉継は近習に金子を与え「この金を路銭にして散れ」、
//   五助に「介錯して首を敵に渡すな」と言って腹を切る。首は田の中に埋められ、五助は再び敵中に入って藤堂の手に討たれた。
//   前は使番の三言と、吉継がその場で倒れるだけだった。本人が吉継から 60m の内に居合わせた時だけ、輿の前でこの形に見せる
//   （居合わせなければ前のまま）。字の説明は足さない。?k06otani=0 で前。
// 入れ方：otaniFall で吉継を討つ前に startOtani(rt, 吉継, 本陣の隊, 寝返った隊と藤堂) が true なら討たずに任せる。update で tickOtani(rt, dt)。
// ----------------------------------------------------------------------
const OTA_OFF = OFF || typeof location !== 'undefined' && /[?&]k06otani=0(&|$)/.test(location.search);
const OTA_NEAR = 60;
let MOUND = null;

export function startOtani(rt, u, hq, foes) {
  if (OTA_OFF || !alive(u) || !rt.player?.u) return false;
  const F = rt.flags;
  if (F.otaItsu) return false;
  const P = rt.player.u.pos;
  if (Math.hypot(P.x - u.pos.x, P.z - u.pos.z) > OTA_NEAR) return false;
  // 五助：本陣の侍で吉継に一番近い者（徒）
  let gs = null, bd = 40;
  for (const o of hq?.units || []) {
    if (o === u || !alive(o) || o.isPlayer || o.mounted || o.type === 'busho') continue;
    const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
    if (d < bd) { bd = d; gs = o; }
  }
  if (!gs) return false;
  const hd = u.heading || 0, fx = Math.sin(hd), fz = Math.cos(hd);
  // 走り帰る形：吉継の前 14m から駆けて来て、輿の前 1.6m に膝をつく
  const from = bd < 8 ? { x: u.pos.x + fx * 14 + fz * 3, z: u.pos.z + fz * 14 - fx * 3 } : { x: gs.pos.x, z: gs.pos.z };
  for (const o of [u, gs]) { o.invuln = true; o.noTarget = true; o.target = null; o.atk = null; o.swing = null; o.bind = null; o.mustLive = true; }
  F.otaItsu = { ph: 1, t: 0, T: 0, u, gs, foes, hq, seat: { x: u.pos.x, y: u.pos.y, z: u.pos.z }, hd, from,
    kneel: { x: u.pos.x + fx * 1.6, z: u.pos.z + fz * 1.6 },
    back: { x: u.pos.x - fx * 0.9 + fz * 0.7, z: u.pos.z - fz * 0.9 - fx * 0.7 },
    grave: { x: u.pos.x - fx * 5 - fz * 3, z: u.pos.z - fz * 5 + fx * 3 } };
  gs.pos.x = from.x; gs.pos.z = from.z; gs.pos.y = rt.world.heightAt(from.x, from.z);
  // 二人を崩れる本陣の隊から抜き、崩れない小さな組へ移す（崩れた隊の兵は背を向けて逃げ、画面の外で外される）
  try {
    const A = rt.army, H = A.addGroup({ team: u.team, name: '大谷吉継の最期', order: 'hold', morale: 100, noRout: true, anchor: { x: u.pos.x, z: u.pos.z } });
    H.stay = true; H.noFrontline = true;
    for (const q of [u, gs]) {
      const g = q.group;
      if (g && g !== H) { const i = g.units.indexOf(q); if (i >= 0) g.units.splice(i, 1); g._cntF = -1; if (g.leader === q) g.leader = null; }
      q.group = H; H.units.push(q); q.fleeing = false; q.routIn = undefined;
    }
    H.leader = u; H._cntF = -1;
  } catch (e) { /* 移せなくても続く */ }
  return true;
}

function walkTo(rt, o, a, b, k) {
  o.pos.x = a.x + (b.x - a.x) * k; o.pos.z = a.z + (b.z - a.z) * k; o.pos.y = rt.world.heightAt(o.pos.x, o.pos.z);
  if (k < 1) o.heading = Math.atan2(b.x - a.x, b.z - a.z);
  o.moving = k < 1 ? 1 : 0;
}

function addMound(rt, at) {
  try {
    if (!MOUND) MOUND = { g: new THREE.SphereGeometry(0.42, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), m: new THREE.MeshLambertMaterial({ color: 0x4a3a28 }) };
    const m = new THREE.Mesh(MOUND.g, MOUND.m);
    m.position.set(at.x, rt.world.heightAt(at.x, at.z) - 0.04, at.z); m.scale.set(1.3, 0.38, 0.9);
    rt.scene.add(m);
  } catch (e) { /* 盛り土が無くても続く */ }
}

function gosukeDie(rt, S, src) {
  const o = S.gs;
  S.ph = 9;
  if (!alive(o)) return;
  o.invuln = false; o.noTarget = false; o._crouch = false; o.mustLive = false; o.hp = 0;
  const A = rt.army;
  if (src) A._k708R = (A._k708R || 0) + 1;
  try { A.kill(o, src || null); } catch (e) { /* 討てなくても戦は続く */ } finally { if (src) A._k708R--; }
}

export function tickOtani(rt, dt) {
  const S = rt.flags.otaItsu;
  if (!S || S.ph === 9) return;
  const u = S.u, o = S.gs;
  S.t += dt; S.T += dt;
  if (!alive(o) || S.T > 40) { if (alive(u)) { u.invuln = false; u.mustLive = false; u.hp = 0; try { rt.army.kill(u, null); } catch (e) { /* 同上 */ } } S.ph = 9; return; }
  // 吉継は輿の床に座ったまま
  if (alive(u)) { u.pos.x = S.seat.x; u.pos.y = S.seat.y; u.pos.z = S.seat.z; u.moving = 0; u.target = null; u.atk = null; u._crouch = true; u.heading = S.hd; u.fleeing = false; u.routIn = undefined; }
  o.target = null; o.atk = null; o.moveTo = null; o.fleeing = false; o.routIn = undefined;
  if (S.ph === 1) {
    // 五助が走り帰る
    const d = Math.hypot(S.kneel.x - S.from.x, S.kneel.z - S.from.z), k = Math.min(1, S.t / Math.max(0.6, d / 5.5));
    walkTo(rt, o, S.from, S.kneel, k);
    if (k >= 1) {
      S.ph = 2; S.t = 0; o._crouch = true; o.heading = S.hd + Math.PI;
      rt.say('湯浅五助', '殿！　裏切りにござる。戸田殿・平塚殿、討たれ給う！', 3);
    }
    return;
  }
  if (S.ph === 2) {
    walkTo(rt, o, S.kneel, S.kneel, 1); o._crouch = true; o.heading = S.hd + Math.PI;
    if (S.t >= 3.2 && !S.s1) { S.s1 = true; rt.say('大谷吉継', '金吾、人面獣心なり……。三年の内に祟りをなさん', 3.2); }
    if (S.t >= 6.6 && !S.s2) {
      S.s2 = true; rt.say('大谷吉継', 'この金を路銭にして、皆散れ', 2.8);
      // 近習は散る（崩れた本陣の侍を吉継から外へ走らせる）
      for (const q of S.hq?.units || []) if (q !== u && q !== o && alive(q) && !q.isPlayer) {
        q.noTarget = true; q.target = null; q.atk = null; q.fleeing = true;
        const a = Math.atan2(q.pos.x - S.seat.x, q.pos.z - S.seat.z) + (Math.random() - 0.5);
        q.moveTo = { x: S.seat.x + Math.sin(a) * 60, z: S.seat.z + Math.cos(a) * 60 };
      }
    }
    if (S.t >= 9.8) {
      S.ph = 3; S.t = 0; o._crouch = false;
      rt.say('大谷吉継', '五助、介錯せよ。首を敵に渡すな', 3);
    }
    return;
  }
  if (S.ph === 3) {
    // 五助が吉継の左後ろへ回り、太刀を振り下ろす
    const k = Math.min(1, S.t / 1.2);
    walkTo(rt, o, S.kneel, S.back, k);
    if (k >= 1) o.heading = Math.atan2(S.seat.x - o.pos.x, S.seat.z - o.pos.z);
    if (S.t >= 3.0 && !S.sw) { S.sw = true; try { rt.army.startSwing(o, 'slash', null); } catch (e) { /* 振りが無くても続く */ } }
    if (S.t >= 3.45) {
      S.ph = 4; S.t = 0;
      if (alive(u)) { u.invuln = false; u.mustLive = false; u.onWound = null; u.hp = 0; try { rt.army.kill(u, null); } catch (e) { /* 同上 */ } }
    }
    return;
  }
  if (S.ph === 4) {
    // 首を羽織に包んで田へ運び、埋める
    if (S.t < 1.0) { walkTo(rt, o, S.back, S.back, 1); o._crouch = true; return; }
    const k = Math.min(1, (S.t - 1.0) / 1.6);
    walkTo(rt, o, S.back, S.grave, k);
    if (k >= 1 && !S.dig) { S.dig = S.t; o._crouch = true; }
    if (S.dig && S.t - S.dig >= 2.6 && !S.md) { S.md = true; addMound(rt, { x: S.grave.x + Math.sin(o.heading) * 0.8, z: S.grave.z + Math.cos(o.heading) * 0.8 }); }
    if (S.dig && S.t - S.dig >= 3.4) {
      o._crouch = false; S.ph = 5; S.t = 0;
      // 敵中へ：寝返った隊か藤堂の手で一番近い者
      let en = null, bd = 90;
      for (const g of S.foes) for (const q of g?.units || []) {
        if (!alive(q) || q.isPlayer || q.mounted || q.team === o.team) continue;
        const d = Math.hypot(q.pos.x - o.pos.x, q.pos.z - o.pos.z);
        if (d < bd) { bd = d; en = q; }
      }
      S.en = en; S.from5 = { x: o.pos.x, z: o.pos.z };
      rt.say('湯浅五助', '殿の御首、誰にも渡さぬ。いざ、最期の働きぞ！', 3);
    }
    return;
  }
  if (S.ph === 5) {
    const en = S.en;
    if (!alive(en)) { if (S.t > 8) gosukeDie(rt, S, null); return; }
    en.target = null; en.atk = null; en.moveTo = null;
    const a = Math.atan2(en.pos.x - S.from5.x, en.pos.z - S.from5.z);
    const to = { x: en.pos.x - Math.sin(a) * 1.9, z: en.pos.z - Math.cos(a) * 1.9 };
    const d = Math.hypot(to.x - S.from5.x, to.z - S.from5.z);
    const k = Math.min(1, S.t / Math.max(0.6, d / 5.5));
    walkTo(rt, o, S.from5, to, k);
    if (k < 1) return;
    S.at = S.at ?? S.t;
    o.heading = Math.atan2(en.pos.x - o.pos.x, en.pos.z - o.pos.z);
    en.heading = Math.atan2(o.pos.x - en.pos.x, o.pos.z - en.pos.z);
    if (S.t - S.at >= 0.3 && !S.g1) { S.g1 = true; try { rt.army.startSwing(o, 'slash', null); } catch (e) { /* 同上 */ } }
    if (S.t - S.at >= 1.3 && !S.g2) { S.g2 = true; try { rt.army.startSwing(en, 'thrust', null); } catch (e) { /* 同上 */ } }
    if (S.t - S.at >= 1.8) gosukeDie(rt, S, en);
  }
}

// ----------------------------------------------------------------------
// 後藤又兵衛と大橋掃部の突き合い（関原軍記大成 巻二十五・docs/books/sekigahara_neta.md 場面1）：
//   黒田家の後藤又兵衛が石田方の大橋掃部（黒糸の鎧に十文字の槍）と突き合って首を取った。
//   ⑩ 笹尾山の柵の前で、本人が黒田の手と左近の隊の間（45m 内）に居合わせた時だけ一度：
//   左近の隊から一人が前へ出て名乗り→黒田の手から一人が受けて出る→両軍の間で槍を二度合わせ→掃部が突き伏せられる。
//   周りの兵はその二人を狙わない（突き合いの間だけ）。字の説明は出さず、名乗りの台詞だけ。?k06goto=0 で前（起きない）。
// 入れ方：b_k06_sekigahara.js の update で tickGoto(rt, dt, F.kuroG, F.sakonG) を毎コマ。
// ----------------------------------------------------------------------
const GOTO_OFF = OFF || typeof location !== 'undefined' && /[?&]k06goto=0(&|$)/.test(location.search);
const GOTO_NEAR = 45;

function pickDuel(g, foeC) {
  let best = null, bd = 1e9;
  for (const u of g?.units || []) {
    if (!alive(u) || u.isPlayer || u.mounted || u.type === 'busho' || u.type === 'gun' || u.fleeing || u.woundOut) continue;
    const d = Math.hypot(u.pos.x - foeC.x, u.pos.z - foeC.z) - (u.type === 'samurai' ? 15 : 0);
    if (d < bd) { bd = d; best = u; }
  }
  return best;
}
function hold(u, on) {
  u.noTarget = on; u.invuln = on;
  if (on) { u.target = null; u.atk = null; u.moveTo = null; u.watch = null; u.bind = null; }
}
function lerpTo(rt, u, fr, to, k) {
  k = Math.max(0, Math.min(1, k));
  u.pos.x = fr.x + (to.x - fr.x) * k; u.pos.z = fr.z + (to.z - fr.z) * k;
  u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z);
  u.heading = Math.atan2(to.x - fr.x, to.z - fr.z);
  u.moving = k < 1 ? 1 : 0;
  return k >= 1;
}

export function tickGoto(rt, dt, kuroG, sakonG) {
  if (GOTO_OFF || rt.over) return;
  const F = rt.flags;
  const S = F.gotoItsu || (F.gotoItsu = { ph: 0 });
  if (S.ph === 9) return;
  if (S.ph === 0) {
    if ((F.step ?? 0) !== 10 || F.ending || !rt.player?.u) return;
    if ((S.chk = (S.chk || 0) - dt) > 0) return;
    S.chk = 0.5;
    if (!kuroG?.units || !sakonG?.units || rt.t - (F.s10t ?? rt.t) < 18) return;   // 左近が打って出て、両軍が向き合ってから
    const kc = kuroG.center(), sc = sakonG.center();
    const gap = Math.hypot(kc.x - sc.x, kc.z - sc.z);
    if (gap > 80 || gap < 6) return;
    const P = rt.player.u.pos, mid = { x: (kc.x + sc.x) / 2, z: (kc.z + sc.z) / 2 };
    if (Math.hypot(P.x - mid.x, P.z - mid.z) > GOTO_NEAR) return;
    const ohashi = pickDuel(sakonG, kc), goto = pickDuel(kuroG, sc);
    if (!ohashi || !goto) return;
    const d = Math.hypot(ohashi.pos.x - goto.pos.x, ohashi.pos.z - goto.pos.z);
    if (d > 75) return;
    hold(ohashi, true); hold(goto, true);
    // 二人の間の真ん中で、2.2m を空けて向き合う
    const m = { x: (ohashi.pos.x + goto.pos.x) / 2, z: (ohashi.pos.z + goto.pos.z) / 2 };
    const a = Math.atan2(goto.pos.x - ohashi.pos.x, goto.pos.z - ohashi.pos.z);
    S.oTo = { x: m.x - Math.sin(a) * 1.1, z: m.z - Math.cos(a) * 1.1 };
    S.gTo = { x: m.x + Math.sin(a) * 1.1, z: m.z + Math.cos(a) * 1.1 };
    S.o = ohashi; S.g = goto; S.ph = 1; S.t = 0;
    S.oFr = { x: ohashi.pos.x, z: ohashi.pos.z }; S.gFr = { x: goto.pos.x, z: goto.pos.z };
    S.oDur = Math.max(1, Math.hypot(S.oTo.x - S.oFr.x, S.oTo.z - S.oFr.z) / 3.4);
    S.gDur = Math.max(1, Math.hypot(S.gTo.x - S.gFr.x, S.gTo.z - S.gFr.z) / 3.8);
    rt.say('大橋掃部', '石田治部が家人、大橋掃部！　黒田の者、出合え！', 3);
    return;
  }
  const o = S.o, g = S.g;
  S.t += dt;
  if (!alive(o) || !alive(g) || F.ending || S.t > 20) { S.ph = 9; if (alive(o)) hold(o, false); if (alive(g)) hold(g, false); return; }
  for (const u of [o, g]) { u.target = null; u.atk = null; u.moveTo = null; }
  if (S.ph === 1) {
    // 掃部が先に出て待ち、又兵衛が受けて歩み出る（隊の動きに引き戻されないよう、出た所からの道のりで置く）
    const oIn = lerpTo(rt, o, S.oFr, S.oTo, S.t / S.oDur);
    if (S.t >= 1.6 && !S.said) { S.said = true; rt.say('後藤又兵衛', '黒田が家中、後藤又兵衛！　相手いたす！', 2.8); }
    const gIn = S.t >= 1.6 ? lerpTo(rt, g, S.gFr, S.gTo, (S.t - 1.6) / S.gDur) : (g.moving = 0, false);
    if (oIn && gIn) { S.ph = 2; S.t = 0; }
    return;
  }
  o.pos.x = S.oTo.x; o.pos.z = S.oTo.z; g.pos.x = S.gTo.x; g.pos.z = S.gTo.z; o.moving = 0; g.moving = 0;
  o.heading = Math.atan2(g.pos.x - o.pos.x, g.pos.z - o.pos.z);
  g.heading = Math.atan2(o.pos.x - g.pos.x, o.pos.z - g.pos.z);
  if (S.ph === 2) {
    // 槍を二度合わせる（掃部→又兵衛→掃部→又兵衛の止め）
    const beats = [[0.4, o], [1.1, g], [1.9, o], [2.7, g]];
    S.b = S.b || 0;
    while (S.b < beats.length && S.t >= beats[S.b][0]) {
      try { rt.army.startSwing(beats[S.b][1], 'thrust', null); } catch (e) { /* 振りが無くても続く */ }
      try { rt.army.play('clash', beats[S.b][1].pos, 0.8); } catch (e) { /* 音が無くても続く */ }
      S.b++;
    }
    if (S.t >= 3.1) {
      S.ph = 9;
      hold(o, false); o.mustLive = false; o.officerSaved = true; o.hp = 0;   // 組頭でも近習に救わせず倒れる
      const A = rt.army;
      A._k708R = (A._k708R || 0) + 1;   // 又兵衛の槍の本当の一突きとして倒す（K708 の道）
      try { A.kill(o, g); } catch (e) { /* 討てなくても戦は続く */ } finally { A._k708R--; }
      rt.after(3, () => { if (alive(g)) hold(g, false); });   // 首を取る間は打たせない
      rt.say('後藤又兵衛', '大橋掃部、後藤又兵衛が討ち取った！', 2.8);
    }
  }
}

// ----------------------------------------------------------------------
// 家康の首実検（kaito 12/09「終わりに家康の首実検で締める」・docs/status/renraku.md）：
//   ⑫ 十五分の流れの締め。前は台詞だけで、床几の前に何も起きなかった。
//   家康の床几の前にむしろを敷き、首桶を二つ並べて置く。旗本の一人が三つ目の首桶を両手に抱えて脇から歩み出て、
//   むしろの前で膝をつき、桶を置く。周りの旗本は膝をつく。首そのものは見せない（桶の蓋は閉じたまま）。
//   台詞は b_k06_sekigahara.js のまま（大谷刑部の首の問い・藤堂高刑の答え）。?k06kubi=0 で前（台詞だけ）。
// 入れ方：⑫ の首実検の始めで startKubi(rt, F.ieyasuU, F.ieyasu, 幕の口の外) が true なら台詞を四秒遅らせる。update で tickKubi(rt, dt) を毎コマ。
// ----------------------------------------------------------------------
const KUBI_OFF = OFF || typeof location !== 'undefined' && /[?&]k06kubi=0(&|$)/.test(location.search);
let OKE = null;

function okeParts() {
  if (OKE) return OKE;
  const wood = new THREE.MeshLambertMaterial({ color: 0x8a6a44 }), hoop = new THREE.MeshLambertMaterial({ color: 0x2e2418 });
  OKE = {
    body: new THREE.CylinderGeometry(0.2, 0.18, 0.4, 12), lid: new THREE.CylinderGeometry(0.215, 0.215, 0.035, 12),
    band: new THREE.CylinderGeometry(0.205, 0.205, 0.03, 12), knob: new THREE.BoxGeometry(0.2, 0.04, 0.05),
    mat: new THREE.BoxGeometry(2.4, 0.03, 1.3), wood, hoop, straw: new THREE.MeshLambertMaterial({ color: 0xb8a070 }),
  };
  return OKE;
}

// 首桶：木の桶に箍二本・蓋と蓋の手（四百の三角ほど）
function makeOke() {
  const P = okeParts(), g = new THREE.Group();
  const b = new THREE.Mesh(P.body, P.wood); b.position.y = 0.2; g.add(b);
  for (const y of [0.08, 0.32]) { const r = new THREE.Mesh(P.band, P.hoop); r.position.y = y; g.add(r); }
  const l = new THREE.Mesh(P.lid, P.wood); l.position.y = 0.418; g.add(l);
  const k = new THREE.Mesh(P.knob, P.hoop); k.position.y = 0.45; g.add(k);
  return g;
}

function putOke(rt, g, x, z, yaw) {
  g.position.set(x, rt.world.heightAt(x, z) + 0.03, z);
  g.rotation.set(0, yaw, 0);
}

export function startKubi(rt, lord, g, gate) {
  if (KUBI_OFF || !alive(lord) || rt.flags.kubi) return false;
  // 家康は幕の口（gate＝口の外の一点）へ向いて座る。運ぶ者は口から入って真っすぐ床几の前へ
  const hd = gate ? Math.atan2(gate.x - lord.pos.x, gate.z - lord.pos.z) : (lord.heading || 0), fx = Math.sin(hd), fz = Math.cos(hd);
  lord.heading = hd;
  // 運ぶ旗本：家康の周りの徒の侍で一番近い者（名のある将・騎馬・本人は除く）
  //   旗本の輪が離れていれば、家康の三十m 内の味方の徒（井伊・本多の手など）から
  let page = null, bd = 30;
  const near = [];
  for (const u of g?.units || []) near.push(u);
  try { rt.army.forNear(lord.pos.x, lord.pos.z, 30, (u) => { if (u.team === lord.team && u.group !== g) near.push(u); }); } catch (e) { /* 旗本だけで探す */ }
  const ok = (u) => u !== lord && alive(u) && !u.isPlayer && !u.mounted && u.type !== 'busho' && !u.civ && !u.fleeing;
  for (const u of near) {
    if (!ok(u)) continue;
    const d = Math.hypot(u.pos.x - lord.pos.x, u.pos.z - lord.pos.z);
    if (d > 2 && d < bd) { bd = d; page = u; }
  }
  const S0 = [];
  const S = rt.flags.kubi = { t: 0, ph: 1, page, hd,
    mat: { x: lord.pos.x + fx * 2.4, z: lord.pos.z + fz * 2.4 },
    kneel: { x: lord.pos.x + fx * 3.9, z: lord.pos.z + fz * 3.9 },
    from: gate ? { x: gate.x, z: gate.z } : { x: lord.pos.x + fx * 11, z: lord.pos.z + fz * 11 } };
  try {
    const P = okeParts();
    const mat = new THREE.Mesh(P.mat, P.straw);
    mat.position.set(S.mat.x, rt.world.heightAt(S.mat.x, S.mat.z) + 0.015, S.mat.z); mat.rotation.y = hd;
    rt.scene.add(mat);
    // 先に並べた二つ（むしろの左右）
    for (const s of [-0.75, 0.75]) {
      const o = makeOke(); putOke(rt, o, S.mat.x + fz * s, S.mat.z - fx * s, hd); rt.scene.add(o);
    }
    S.oke = makeOke(); rt.scene.add(S.oke);
  } catch (e) { /* 置き物が無くても台詞は進む */ }
  // 周りの旗本は膝をつく（運ぶ者は歩く）
  for (const u of near) if (u !== page && ok(u) && !u.target && (u.moving || 0) < 0.15 && Math.hypot(u.pos.x - lord.pos.x, u.pos.z - lord.pos.z) < 14) {
    u.atk = null; u.moveTo = null; u.moving = 0; u._crouch = true; u._kubiKneel = true; S0.push(u);
  }
  S.kneelers = S0;
  if (alive(page)) {
    page.invuln = true; page.noTarget = true; page.target = null; page.atk = null; page.swing = null;
    page.pos.x = S.from.x; page.pos.z = S.from.z; page.pos.y = rt.world.heightAt(S.from.x, S.from.z);
  }
  return true;
}

export function tickKubi(rt, dt) {
  const S = rt.flags.kubi;
  if (!S || S.ph === 9) return;
  S.t += dt;
  const L = rt.flags.ieyasuU;
  if (alive(L) && !L._itsuSwing) L.heading = S.hd;   // 家康は首桶へ向いたまま
  const o = S.page;
  // 膝をついた旗本を立たせない（hold の隊でも思案で立つ事がある）
  if ((S.kc = (S.kc || 0) - dt) <= 0) {
    S.kc = 0.5;
    for (const u of S.kneelers || []) if (alive(u) && !u.target && !u.fleeing && (u.moving || 0) < 0.15) u._crouch = true;
  }
  if (!alive(o)) {
    if (o && S.grip && o.ramGrip === S.grip) o.ramGrip = null;
    // 運ぶ者がいなければ桶はむしろの真ん中に置いたまま
    if (S.oke && S.ph === 1) putOke(rt, S.oke, S.mat.x, S.mat.z, S.hd);
    S.ph = 9; return;
  }
  o.target = null; o.atk = null; o.moveTo = null; o.swing = null; o.fleeing = false;
  if (S.ph === 1) {
    // 首桶を胸の前に抱えて、脇から歩み出る（ゆっくり・一歩ずつ）
    const d = Math.hypot(S.kneel.x - S.from.x, S.kneel.z - S.from.z), k = Math.min(1, S.t / Math.max(1, d / 2.4));
    walkTo(rt, o, S.from, S.kneel, k);
    if (S.oke) {
      const h = o.heading || 0, sx = Math.sin(h), cz = Math.cos(h), bx = o.pos.x + sx * 0.4, bz = o.pos.z + cz * 0.4, by = o.pos.y + 0.82;
      S.oke.position.set(bx, by, bz);
      S.oke.rotation.set(0, h, 0);
      // 両手で桶の胴の左右を抱える（腕の当て方は破城槌・陣太鼓と同じ ramGrip。得物は運ぶ間だけ隠す）
      const G = S.grip || (S.grip = { u: o, right: new THREE.Vector3(), left: new THREE.Vector3(), visible: o.wpn ? o.wpn.visible : true });
      G.right.set(bx - cz * 0.2, by + 0.2, bz + sx * 0.2); G.left.set(bx + cz * 0.2, by + 0.2, bz - sx * 0.2);
      if (!o.ramGrip) o.ramGrip = G;
      if (o.ramGrip === G && o.wpn) o.wpn.visible = false;
    }
    if (k >= 1) {
      S.ph = 2; S.t = 0; o._crouch = true; o.heading = S.hd + Math.PI;
      if (S.grip && o.ramGrip === S.grip) { o.ramGrip = null; if (o.wpn) o.wpn.visible = S.grip.visible; }
      if (S.oke) putOke(rt, S.oke, S.mat.x, S.mat.z, S.hd);
      rt.say('旗本', '御首、これへ', 2);
    }
    return;
  }
  // 膝をついたまま、締めまで動かない
  walkTo(rt, o, S.kneel, S.kneel, 1); o._crouch = true; o.heading = S.hd + Math.PI;
  if (S.t > 60) S.ph = 9;
}

// ----------------------------------------------------------------------
// 戸田勝成（重政）の最期（関原軍記大成 巻二十六・docs/books/sekigahara_neta.md 場面4）：
//   重政は槍を落とし、中間が拾って「御槍を参らせん」と差し出す。日頃は面が悪く憎いと刀さえ差させなかった中間に
//   「すまなんだ」と抜身の太刀を投げ与えて槍と取り替えた。のち津田長門守と馬を下りて尋常に勝負し、槍で突き倒される。
//   首を取る際、郎党の山崎源太郎を睨んで「将の首を取るには法がある。覚悟したか」。
//   前は大谷勢の崩れと一緒にその場で消えるだけだった→本人が勝成から 45m の内に居合わせた時だけ、この形で見せる
//   （居合わせなければ前のまま）。任務にしない・字の説明は足さない。?k06toda=0 で前。
// 入れ方：otaniFall で勝成を討つ前に startToda(rt, u, foes) が true なら討たずに任せる。update で tickToda(rt, dt) を毎コマ。
// ----------------------------------------------------------------------
const TODA_OFF = OFF || typeof location !== 'undefined' && /[?&]k06toda=0(&|$)/.test(location.search);
const TODA_NEAR = 45;

function standStill(o) { o.target = null; o.atk = null; o.moveTo = null; o.bind = null; o.fleeing = false; o.routIn = undefined; }

export function startToda(rt, u, foes) {
  if (TODA_OFF || !alive(u) || !rt.player?.u) return false;
  const F = rt.flags;
  if (F.todaItsu) return false;
  const P = rt.player.u.pos;
  if (Math.hypot(P.x - u.pos.x, P.z - u.pos.z) > TODA_NEAR) return false;
  // 津田長門守と山崎源太郎：寝返った隊・藤堂の徒の者で勝成に近い二人（45m 内）
  const cand = [];
  for (const g of foes) for (const o of g?.units || []) {
    if (!alive(o) || o.isPlayer || o.mounted || o.team === u.team) continue;
    const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
    if (d < 45) cand.push([d - (o.type === 'samurai' || o.type === 'busho' ? 6 : 0), o]);
  }
  cand.sort((a, b) => a[0] - b[0]);
  const tsu = cand[0]?.[1], yam = cand[1]?.[1] || null;
  if (!tsu) return false;
  // 中間：勝成の隊の足軽で一番近い者（25m 内）。居なければ槍の受け渡しは飛ばす
  let chu = null, bd = 25;
  for (const o of u.group?.units || []) {
    if (o === u || !alive(o) || o.isPlayer || o.mounted || o.type === 'busho') continue;
    const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) - (o.type === 'ashigaru' ? 5 : 0);
    if (d < bd) { bd = d; chu = o; }
  }
  const hd = Math.atan2(tsu.pos.x - u.pos.x, tsu.pos.z - u.pos.z), fx = Math.sin(hd), fz = Math.cos(hd);
  const mine = chu ? [u, chu] : [u];
  for (const o of mine) { o.invuln = true; o.noTarget = true; o.mustLive = true; o.swing = null; standStill(o); }
  for (const o of [tsu, yam]) if (o) { o._todaInv = o.invuln; o.invuln = true; o.noTarget = true; o.swing = null; standStill(o); }
  F.todaItsu = { ph: chu ? 1 : 3, t: 0, T: 0, u, chu, tsu, yam, hd,
    seat: { x: u.pos.x, z: u.pos.z },
    chuFrom: chu ? { x: chu.pos.x, z: chu.pos.z } : null,
    chuTo: { x: u.pos.x + fx * 1.3 - fz * 1.1, z: u.pos.z + fz * 1.3 + fx * 1.1 },
    tsuFrom: { x: tsu.pos.x, z: tsu.pos.z }, tsuTo: { x: u.pos.x + fx * 2.2, z: u.pos.z + fz * 2.2 },
    yamFrom: yam ? { x: yam.pos.x, z: yam.pos.z } : null, yamTo: { x: u.pos.x + fx * 1.4 + fz * 1.2, z: u.pos.z + fz * 1.4 - fx * 1.2 } };
  // 勝成と中間を崩れる隊から抜き、崩れない小さな組へ移す（startOtani と同じ）
  try {
    const A = rt.army, H = A.addGroup({ team: u.team, name: '戸田勝成の最期', order: 'hold', morale: 100, noRout: true, anchor: { x: u.pos.x, z: u.pos.z } });
    H.stay = true; H.noFrontline = true;
    for (const q of mine) {
      const g = q.group;
      if (g && g !== H) { const i = g.units.indexOf(q); if (i >= 0) g.units.splice(i, 1); g._cntF = -1; if (g.leader === q) g.leader = null; }
      q.group = H; H.units.push(q);
    }
    H.leader = u; H._cntF = -1;
  } catch (e) { /* 移せなくても続く */ }
  return true;
}

function todaEnd(rt, S, src) {
  S.ph = 9;
  for (const o of [S.tsu, S.yam]) if (o && o.alive) { o.invuln = !!o._todaInv; o.noTarget = false; o._crouch = false; }
  if (alive(S.chu)) { S.chu.invuln = false; S.chu.noTarget = false; S.chu.mustLive = false; S.chu._crouch = false; }
  const u = S.u;
  if (!alive(u)) return;
  u.invuln = false; u.noTarget = false; u._crouch = false; u.mustLive = false; u.hp = 0;
  u.officerSaved = true;   // 近習が救って起こす道（officerStand）へ回さず、ここで倒れる
  const A = rt.army, s = alive(src) ? src : null;
  if (s) A._k708R = (A._k708R || 0) + 1;   // 津田の槍が本当に突き伏せた一突き（K708 の本物の当たりの道）
  try { A.kill(u, s); } catch (e) { /* 討てなくても戦は続く */ } finally { if (s) A._k708R--; }
}

export function tickToda(rt, dt) {
  const S = rt.flags.todaItsu;
  if (!S || S.ph === 9) return;
  const u = S.u, tsu = S.tsu, chu = S.chu, yam = S.yam;
  S.t += dt; S.T += dt;
  if (!alive(u)) { todaEnd(rt, S, null); return; }
  if (!alive(tsu) || S.T > 34) { todaEnd(rt, S, alive(tsu) ? tsu : null); return; }
  // 勝成は崩れた隊と逃げず、その場に残る
  u.pos.x = S.seat.x; u.pos.z = S.seat.z; u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z); u.moving = 0; standStill(u);
  for (const o of [tsu, yam, chu]) if (alive(o)) standStill(o);
  const face = (o, t) => { o.heading = Math.atan2(t.pos.x - o.pos.x, t.pos.z - o.pos.z); };
  const hold = (o, at) => { o.pos.x = at.x; o.pos.z = at.z; o.pos.y = rt.world.heightAt(at.x, at.z); o.moving = 0; };
  // 津田と山崎は出番まで元の所で待つ（ほかの敵へ寄らない）
  if (S.ph < 4) hold(tsu, S.tsuFrom);
  if (yam && S.ph < 7) hold(yam, S.yamFrom);
  if (S.ph <= 2 && !alive(chu)) { S.ph = 3; S.t = 0; }
  if (S.ph === 7 && !alive(yam)) { S.ph = 8; S.t = 0; rt.say('戸田勝成', '将の首を取るには法がある。覚悟したか', 3.2); }
  if (S.ph === 1) {
    // 中間が落ちた槍を拾って駆け寄る
    const k = Math.min(1, S.t / 1.6);
    walkTo(rt, chu, S.chuFrom, S.chuTo, k);
    if (k >= 1) { S.ph = 2; S.t = 0; face(chu, u); face(u, chu); rt.say('戸田の中間', '殿、御槍を参らせん！', 2.6); }
    return;
  }
  if (S.ph === 2) {
    if (alive(chu)) { hold(chu, S.chuTo); face(chu, u); }
    face(u, chu || tsu);
    if (S.t >= 2.6) {
      S.ph = 3; S.t = 0;
      rt.say('戸田勝成', '日頃は面が憎いと刀も差させなんだが……用に立つ者よ。すまなんだ、この太刀を取れ', 3.6);
      if (alive(chu)) chu._crouch = true;   // 太刀を押しいただいて膝をつく
    }
    return;
  }
  if (alive(chu)) { hold(chu, S.chuTo); face(chu, u); }
  if (S.ph === 3) {
    face(u, tsu);
    if (S.t >= 3.8) {
      // 馬を下りて尋常に勝負
      if (u.mounted) { try { dismountNow(rt.army, u); } catch (e) { /* 下りられなくても続く */ } }
      S.ph = 4; S.t = 0;
    }
    return;
  }
  if (S.ph === 4) {
    const k = Math.min(1, S.t / 2);
    walkTo(rt, tsu, S.tsuFrom, S.tsuTo, k);
    face(u, tsu);
    if (k >= 1) { S.ph = 5; S.t = 0; face(tsu, u); rt.say('津田長門守', '戸田殿とお見受けいたす。馬を下りて、尋常に勝負！', 3); }
    return;
  }
  hold(tsu, S.tsuTo); face(tsu, u);
  if (S.ph === 5) {
    face(u, tsu);
    if (S.t >= 2.8 && !S.ou) { S.ou = true; rt.say('戸田勝成', '応！', 1.6); }
    if (S.t >= 3.4) { S.ph = 6; S.t = 0; }
    return;
  }
  if (S.ph === 6) {
    face(u, tsu);
    const sw = (o, k, at) => { if (S.t >= at && !S[k]) { S[k] = true; try { rt.army.startSwing(o, 'thrust', null); } catch (e) { /* 振りが無くても続く */ } } };
    sw(u, 's1', 0.5); sw(tsu, 's2', 1.3); sw(u, 's3', 2.1); sw(tsu, 's4', 2.9);
    if (S.t >= 3.4) {
      // 突き倒される（膝をつく）
      S.ph = 7; S.t = 0; u._crouch = true;
      try { rt.army.burst(u.pos.x, u.pos.y + 1.2, u.pos.z, 3, 'blood', 0, 0, u.pos.y); } catch (e) { /* 同上 */ }
      if (!yam) { rt.say('戸田勝成', '将の首を取るには法がある。覚悟したか', 3.2); S.ph = 8; }
    }
    return;
  }
  if (S.ph === 7) {
    u._crouch = true;
    const k = Math.min(1, S.t / 1.6);
    walkTo(rt, yam, S.yamFrom, S.yamTo, k);
    if (k >= 1) { S.ph = 8; S.t = 0; face(yam, u); face(u, yam); rt.say('戸田勝成', '将の首を取るには法がある。覚悟したか', 3.2); }
    return;
  }
  if (S.ph === 8) {
    u._crouch = true;
    if (alive(yam)) { hold(yam, S.yamTo); face(yam, u); face(u, yam); }
    if (S.t >= 3.4) todaEnd(rt, S, tsu);
  }
}
