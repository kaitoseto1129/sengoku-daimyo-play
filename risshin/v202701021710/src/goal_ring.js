// ======================================================================
// K473（kaito 11/20 夕「行き先の地面に白い丸。着いたら丸が消えて、その任務は済み」・全戦）：
//   行き先の▼（goal_sign.js が hud.goalSignPoint に置く一点）が場所を指す間、その地面に白い丸を敷く。
//   本人が丸に入ったら丸を消し、P4 チェックポイントと同じ「済」の印と音（checkpoint_chain.js の cpCue）を一度出す。
//   同じ行き先は一度着いたら戦の間は敷き直さない（斬り合いで離れても出し直さない＝goal_sign の着いた場所と同じ決まり）。
//   人・敵を指す間（▼が頭上）と、地面のピンを自分で描く戦（goalSignGroundPin）は敷かない。形と材質は一つを使い回す。
// ======================================================================
import * as THREE from 'three';
import { groundAt } from './floors.js';
import { cpCue } from './checkpoint_chain.js';

let ring = null, ringRt = null;
const reached = new WeakMap();

function ensureRing() {
  if (!ring) {
    const g = new THREE.RingGeometry(0.88, 1, 64); g.rotateX(-Math.PI / 2);
    const m = new THREE.MeshBasicMaterial({ color: 0xe8dcc0, transparent: true, opacity: 0.32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false });
    ring = new THREE.Mesh(g, m); ring.name = 'goal-ring'; ring.renderOrder = 3; ring.frustumCulled = false;
    ring.userData.noShadow = true; ring.castShadow = ring.receiveShadow = false;
  }
  return ring;
}
// 12/12 F20（?f20comp・既定で入）：丸の描き方は戦の初めて丸を敷くコマ（開戦 1秒）で組まれていた（4〜115ms）。支度の見本（battle_programs.js）に同じ形と材質の写しを渡す
export function goalRingProgramSample() {
  const r = ensureRing(), s = new THREE.Mesh(r.geometry, r.material);
  s.renderOrder = 3; s.frustumCulled = false; s.castShadow = s.receiveShadow = false;
  return s;
}
function make(rt) {
  ensureRing();
  if (ringRt !== rt || ring.parent !== rt.scene) { ring.removeFromParent(); rt.scene.add(ring); ringRt = rt; }
  return ring;
}

// 1/02 クラウド 手取川の持ち主（⑥写真 owari_0928：終わりの札『手取川を渡り、生還』の上に、南の退き口の旗の白い丸の弧が残った）：
//   決着の見出しで hud が 'ending' を立てると行き先の札（markerEls）は皆隠れるのに、地面の丸だけが残り、finish の後は丸を消すコマが来ないまま結果の札の下に写った。
//   集合の輪（mission_pin.js drawJoinGround）と同じく 'ending' の間は丸も敷かない。?k0102gr=0 で前
const K0102GR = typeof location === 'undefined' || !/[?&]k0102gr=0(&|$)/.test(location.search);
export function goalRingTick(rt) {
  const hud = rt?.hud, t = hud?.goalSignPoint, u = rt?.player?.u;
  const off = !t || !u || !rt.scene || t.unit || t.enemy || t.via || !Number.isFinite(t.x) || !Number.isFinite(t.z) || rt.def?.goalSignGroundPin || rt.def?.goalRingOff ||
    (K0102GR && hud?.root?.classList?.contains('ending')) || rt.over || !u.alive || hud?.introWaiting || hud?.bigmap || rt.player.camShot || rt.player.cine;
  if (off) { if (ring && ringRt === rt) ring.visible = false; return; }
  let st = reached.get(rt); if (!st) { st = { done: new Set(), shown: new Set(), x: NaN, z: NaN, still: 0, t: rt.t }; reached.set(rt, st); }
  // 動く行き先（列の後ろ・追う味方の将など）は丸を敷かない：同じ所に一秒とどまった一点だけ（毎コマ「済」が鳴るのを防ぐ）
  const dt = Math.max(0, rt.t - st.t); st.t = rt.t;
  if (Math.hypot(t.x - st.x, t.z - st.z) > 0.5) { st.x = t.x; st.z = t.z; st.still = 0; } else st.still += dt;
  const R = make(rt);
  if (st.still < 1) { R.visible = false; return; }
  const key = t.arrivalId != null ? `id:${t.arrivalId}` : `${t.label || ''}:${Math.round(t.x)}:${Math.round(t.z)}`;
  const r = Math.max(3, Math.min(12, t.r ?? t.hideDistance ?? 6));
  if (st.done.has(key)) { R.visible = false; return; }
  if (Math.hypot(u.pos.x - t.x, u.pos.z - t.z) < r) {
    st.done.add(key); R.visible = false;
    // 戦の側へ知らせる口（cloud-03 の頼み・K473）：着いた行き先 t と鍵を渡す。戦はここで rt.objDone などを呼ぶ
    try { rt.def?.goalRingDone?.(rt, t, key); } catch (e) { /* 戦の側の誤りで丸の処理を止めない */ }
    // 丸を見せた後に入った時だけ「済」の印と音（始めから中に立っていた行き先は黙って済ませる）。
    //   段の連なり（checkpoint_chain の cpStart）を使う戦は、その部品が自分で印と音を出す（二度鳴らさない）
    if (st.shown.has(key) && !rt.flags?.cp && !rt.def?.goalRingNoCue) cpCue(rt, t);   // goalRingNoCue：印を任務の果てだけに出す戦（真田丸 徳川編 K1497）
    return;
  }
  st.shown.add(key);
  const y = t.y ?? groundAt(rt.world, t.x, t.z, u.pos.y);
  const y0 = Number.isFinite(y) ? y : u.pos.y;
  R.position.set(t.x, y0 + 0.12, t.z);
  // 12/05 クラウド 田野の持ち主（田野 ⑥写真 段2「白い半透けの帯」の出所）：形を r 倍に伸ばすと輪の幅も r の一割二分（十二歩で1.4m）になり、
  //   丸でなく地面を横切る白い帯に見えた。幅は細い線（大きくて0.5m）に保ち、外の縁の半径だけを r にする（r が替わった時だけ頂点を直す）
  // 12/05 11:40 クラウド 道明寺の持ち主（⑥写真 140秒 owner1205_1120_140s：小松山の斜面で行き先の丸が平らな一枚のまま、
  //   上り側は土に沈み下り側は宙に浮いて、白い弧が二本 地面を横切って見えた）：丸の点ごとに、その下の地面の高さへ沿わせる
  //   （行き先か r が替わった時だけ・点は百三十。t.y を自分で持つ行き先＝床の上などは平らのまま）
  // 12/05 12:50 クラウド 田野の持ち主（act bot 1230 の山場の写真：段2で半径十二歩の丸＝二十四m が携帯の横の画面に収まらず、
  //   外から寄ると丸でなく画面を横切る白い帯に見えた。前の直しで幅を細くしても残った）：見せる丸の半径は七歩まで（画面に丸ごと収まる）。
  //   着いた判定の r は替えない（戦の流れと bot の数はそのまま。丸の外の縁の少し手前で消えて「済」になる）
  const rv = Math.min(r, 4);   // 12/10 JPjoy t8（試し遊び「地面の白い円が景色を壊す」）：細く淡く小さく
  const key2 = `${rv}|${t.x}|${t.z}|${y0}|${t.y != null}`;
  if (R.userData.k !== key2) {
    const r = rv, P = R.geometry.attributes.position, w = Math.min(r * 0.05, 0.16), drape = t.y == null && rt.world?.heightAt;
    for (let i = 0; i < P.count; i++) {
      const a = (i % 65) * Math.PI * 2 / 64, rad = i < 65 ? r - w : r, px = Math.cos(a) * rad, pz = -Math.sin(a) * rad;
      let py = 0;
      if (drape) { const gy = groundAt(rt.world, t.x + px, t.z + pz, y0); if (Number.isFinite(gy)) py = gy - y0; }
      P.setXYZ(i, px, py, pz);
    }
    P.needsUpdate = true; R.geometry.computeBoundingSphere(); R.userData.r = r; R.userData.k = key2;
  }
  R.scale.set(1, 1, 1);
  R.visible = true;
}

// 戦の片付けで呼ぶ：閉じた戦（ringRt）を掴んだまま残さない。出た後も Battle が丸ごと一つ残っていた（11/21 K564 sune の mem-retain）
export function goalRingRelease(rt) {
  if (ringRt !== rt) return;
  ring?.removeFromParent(); ringRt = null;
}
