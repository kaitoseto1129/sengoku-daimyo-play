// k06/kuroda_yoko.js … 関ヶ原 ⑩ 黒田の鉄砲衆の横撃ち（12/10 クラウドわ・renraku 12/09 kaito「黒田の鉄砲が側面へ回り、竹中重門と左近を撃つ」）
// 前は「左近じゃ！放てっ！」の台詞と鉄砲の音だけで、撃つ兵が画面に居なかった（黒田長政の「鉄砲は横の丘へ回してある」も絵が無かった）。
// ⑩の始まりに、黒田の鉄砲衆（菅六之助の手）が竹中重門の案内で柵の北の脇の丘へ回り込む。着いたら込めたまま待ち、
// sakonShoot の時に横から一斉に放ち、その後も左近の隊の横腹を撃ち続ける。
// 出所：『黒田家譜』（菅六之助らの鉄砲で左近が手負い）・大乱関ヶ原6巻 第36話（竹中重門の領内の間道から黒田が横を突く）。
// 数は鉄砲八・形と強さは今の兵のまま。?k06yoko=0 で前（音だけ）。
export const ON = !/[?&]k06yoko=0(&|$)/.test(globalThis.location?.search || '');

const live = (g) => g && g.count > 0 && !g.routed;

// o = { ally(rt,name,at,list,lk,o), KUR, front: SAKON_FRONT, fenceX }
export function start(rt, F, o) {
  if (!ON || F.yokoG) return;
  const W = rt.world;
  const ok = (q) => W?.walkable?.(q.x, q.z) !== false;
  // 丘の持ち場：左近の打って出る野の北の脇（柵の東・柵から二十m 余り）
  let hill = { x: Math.max(o.fenceX + 18, o.front.x + 4), z: o.front.z - 28 };
  if (!ok(hill)) hill = { x: o.front.x + 10, z: o.front.z - 22 };
  if (!ok(hill)) return;
  // 黒田の手の後ろ（東北）から間道を回って来る
  let from = { x: hill.x + 34, z: hill.z - 18 };
  if (!ok(from)) from = { x: hill.x + 30, z: hill.z };
  const g = o.ally(rt, '黒田の鉄砲衆', from, [{ type: 'gun', n: 8 }], o.KUR, { order: 'move', aggro: 0, seekRange: 0, width: 12, noAI: true, historicalOrders: true });
  if (!g) return;
  g.fire = false;            // 回り込む間は撃たない（筋書き）
  g.noFrontline = true; g._fjMoving = true;   // 共通の繋ぎ（fujin_leash）に持ち場へ戻させない
  g.dest = { ...hill }; g.arriveRadius = 4;
  g.onArrive = (q) => {
    if (!live(q)) return;
    q.onArrive = null; q.order = 'hold'; q.anchor = { ...hill }; q.stay = true;
    q.holdFire = true;     // 込めたまま「放て」を待つ
    q.facing = Math.atan2(o.front.x - hill.x, o.front.z - hill.z);
    F.yokoAt = rt.t;
    if (!F.ending && !F.sakonShot) rt.say('竹中重門', 'この尾根の間道より、左近の横腹が見えまする。ここで待たれよ', 3.4);
  };
  F.yokoG = g; F.yokoHill = hill;
  // 竹中重門も案内に付いて丘へ（鉄砲の後ろ）
  const tk = F.takenaka;
  if (live(tk)) {
    const at = { x: hill.x + 7, z: hill.z - 5 };
    tk._fjMoving = true; tk.order = 'move'; tk.dest = at; tk.arriveRadius = 4;
    tk.onArrive = (q) => { if (!live(q)) return; q.onArrive = null; q.order = 'hold'; q.anchor = { ...at }; };
  }
  rt.after(5, () => { if (!F.ending && live(g) && !F.yokoAt) rt.say('菅六之助', '竹中殿の案内じゃ。間道を回って左近の横へ出るぞ', 3); });
}

// sakonShoot の時：横の丘から一斉に放つ。撃てる組が無ければ false（前の音だけの撃ち）
export function shoot(rt, F) {
  const g = F.yokoG;
  if (!ON || !live(g)) return false;
  const foes = [F.sakonG, F.sakonGun].filter(live).flatMap((s) => s.units.filter((u) => u.alive && !u.gone));
  const lead = F.sakonG?.leader;
  for (const u of g.units) {
    if (!u.alive || u.gone) continue;
    let best = lead?.alive && !lead.gone ? lead : null, bd = best ? Math.hypot(best.pos.x - u.pos.x, best.pos.z - u.pos.z) : 1e9;
    if (bd > 70) { best = null; bd = 70; for (const f of foes) { const d = Math.hypot(f.pos.x - u.pos.x, f.pos.z - u.pos.z); if (d < bd) { bd = d; best = f; } } }
    if (best) { u.target = best; u.aiT = 0; }
  }
  g.holdFire = true;   // 次のコマで外す＝army_groups が「放て」（vCall）と見て揃えて撃つ
  rt.after(0.05, () => {
    if (!live(g)) return;
    g.holdFire = false; g.fire = true; g.aggro = 30; g.seekRange = 70;
    // 左近の隊が鉄砲の届く外（45m）へ退いていれば、横から寄せて撃ち続ける（柵の東の野の内）
    const s = live(F.sakonG) ? F.sakonG : live(F.sakonGun) ? F.sakonGun : null;
    // 12/12 クラウド k06：隊そのものを狙いにすると army_think の targetPoint が pos 無しで落ちた（描かずの足跡 653秒）。隊の一人を狙う
    if (s) { const c = s.center(), m = g.center(); if (Math.hypot(c.x - m.x, c.z - m.z) > 45) { g.stay = false; g.noAI = false; g.historicalOrders = false; g.order = 'attack'; g.focus = s.units.find((u) => u.alive && !u.gone && !u.fleeing) || null; } }
  });
  rt.army.play('volley', g.center(), 1.4);
  return true;
}
