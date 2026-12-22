// 12/11 K727（クラウド F20）：進軍の序（march_prologue.js・12/08）が入ってから、支度の下稽古は「出発の所」のまわりだけを先に整えていた。
//   序が終わる（着く・右の印で飛ばす）と本人は「配置の所」に立ち、そこで初めて見える兵・将・馬の束の入れ物（BatchedMesh 一つ 3〜4MB）・絵・描き方が
//   開戦の一瞬（戦の時計 0〜1 秒）にまとめて作られ、GPU へ送られていた（稲葉山：開戦 3 秒の内に新しい形 約 24MB・絵 33 枚・描き方 10 本）。
//   量った結果（docs/status/f20_k727_open.md）：この下稽古で開戦 3 秒の内の描き方の組み立ては 10→3〜5 本・新しい絵は 29〜33→20〜24 枚に減る。
//   人の束の入れ物（約 19〜24MB）は、近い兵が骨の人に替わってから出来る物で、この下稽古では先に作れていない（残り）。
//   読み込みの札の内で、配置の所に立った時の見え方を一コマずつ先に下稽古して、開戦の一瞬に重ならないようにする。
//   本人・カメラは一コマごとに元へ戻す（戦の時計・台詞・段取り・カメラの追いは進めない）。作る物は開戦で作られる物と同じ（見た目は変えない）。?f20pw=0 で前の通り
import { updateHumans } from './humans.js';

// 12/11 夜：既定は切に戻した（?f20pw=1 の試しの札だけ）。手取川を入切 三回ずつ量ると、入で開戦 3 秒の新しい絵が 48〜62 → 96〜113 枚に増え、
//   RSS の山も 2,757〜2,817 → 3,016〜3,217MB に上がった（下稽古で先に作った武将の絵が、出発の所へ戻ると手放され、開戦でもう一度・前より多く作られる）。
//   稲葉山の得（描き方 10→3〜5 本）より害が大きい。数は docs/status/f20_k727_open.md
const DEFAULT_ON = false;
const Q = typeof location !== 'undefined' ? location.search : '';
const OFF = /[?&]f20pw=0(&|$)/.test(Q) || !DEFAULT_ON && !/[?&]f20pw=1(&|$)/.test(Q);
const HUMANS = /[?&]f20pwh=1(&|$)/.test(Q);
export const PROWARM = { ran: 0, passes: 0, ms: 0, pools: 0, log: [] };
const DT = 1 / 600;
const poolsOf = (scene) => { let n = 0; for (const o of scene.children) if (o.name === 'humanBatch') n++; return n; };

export async function proWarm(b, camera, draw, gap, HSTAT) {
  const P = b?._prologue, u = b?.player?.u, W = b?.world, A = b?.army;
  if (OFF || !P || P.done || !P.to || !u || !u.alive || !W || !A || !b.frustum || !b.projView) return 0;
  if (!(Math.hypot(P.to.x - u.pos.x, P.to.z - u.pos.z) > 20)) return 0;
  const t0 = performance.now(), h = P.toH || 0, x = P.to.x, z = P.to.z, y = W.heightAt(x, z);
  const sp = u.pos.clone(), sm = u.mesh ? u.mesh.position.clone() : null, cp = camera.position.clone(), cq = camera.quaternion.clone(), nt = u.noTarget;
  const view = () => { camera.updateMatrixWorld(); b.projView.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); b.frustum.setFromProjectionMatrix(b.projView); };
  const back = () => {
    u.pos.copy(sp); if (sm && u.mesh) u.mesh.position.copy(sm); u.noTarget = nt; if (u._rvP) u._rvP[0] = u._rvP[1] = NaN;
    camera.position.copy(cp); camera.quaternion.copy(cq); view();
  };
  const p0 = poolsOf(b.scene); PROWARM.log.length = 0;
  let n = 0, still = 0, last = p0;
  for (; n < 12; n++) {
    if (!await gap()) break;
    if (b._prologue !== P || P.done || P.started) break;
    try {
      u.pos.set(x, y, z); u.noTarget = true;   // 下稽古の間、敵は本人を狙わない
      camera.position.set(x - Math.sin(h) * 5.5, y + 3.2, z - Math.cos(h) * 5.5); camera.lookAt(x, y + 1.4, z); view();
      A.update(DT, u.pos, camera.position, b.frustum);
      W.update(DT, u.pos);
      // 12/11 夜：骨の人はここで作らない（updateHumans を呼ばない）。配置の所で先に作った武将の骨の人と絵は、出発の所へ戻すと枠の外になって手放され、
      //   開戦でもう一度・前より多く作られた（手取川：新しい絵 48〜62→96〜113 枚・RSS +200〜400MB）。兵の束・馬・景色の描き方と絵だけを先に済ませる。?f20pwh=1 で骨の人も作る前の形
      if (HUMANS) updateHumans(b, DT);
      b.scene.traverse((o) => { if (o.material) W.prepareFireMaterial(o); });
      draw();
    } finally { back(); }
    const pn = poolsOf(b.scene); still = pn === last ? still + 1 : 0; last = pn;
    PROWARM.log.push(pn + ':' + (HSTAT ? HSTAT.formWant | 0 : -1));
    if (n >= 7 && still >= 5 && !(HSTAT && HSTAT.formWant > 0)) { n++; break; }
  }
  PROWARM.ran++; PROWARM.passes = n; PROWARM.pools = last - p0; PROWARM.ms = Math.round(performance.now() - t0);
  return { n, pools: last - p0, ms: PROWARM.ms };
}
