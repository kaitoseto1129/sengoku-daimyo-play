// K1820k（1/02 クラウド O2・?k1820t2=1 の時だけ main.js が読む・既定は切）：始まりの一分に描く描き方の表（k1360_prog_list.js）に印が在るのに、支度の場に同じ印の物が居ない物の見本を作る。
//   作るのは見本の入れ物だけ（場に足さない・描かない）。形と絵は今ある物を指し、材質は戦の中で本当に使う物そのもの（同じ元なら同じ一つが返る）を使う。紙 docs/specs/k1820_kaisuu_1229.md 続き十七
import * as THREE from 'three';
import { K697T, k697ZWant, k697ZKind, k697ZMaterial } from './k697_body.js';
import { zaTint } from './humans_runtime.js';
import { kaoWrap } from './k705_kao.js';
import { stdMudMat } from './battle.js';
import { vgProgramSample } from './props.js';
import { nearFlagMat } from './humans_lifecycle.js';
import { standIn } from './compile_wait.js';
import { groundFlagVariant, fadedVariant } from './army_ground.js';
// 立って戦う小袖の男（門徒・町衆・人夫）の体：近くへ来た人だけが着るので、支度の時に遠いと見本が無い。素の体と、名の無い人の顔の包みの二つ
export function bodySamples(b) {
  const out = [];
  try { body(b, out); } catch (e) { /* 作れなければ前のとおり、映った時に組む */ }
  try { near(b, out); } catch (e) { /* 同じ */ }
  try { mud(b, out); } catch (e) { /* 同じ */ }
  return out;
}
// 近くへ来た兵の背の指物は細かな布（humans_lifecycle.js nearFlagMat・元の材質ごとに一つ）に替わる。今の指物の描き方ごとに一つ（四つまで）
function near(b, out) {
  const seen = new Set();
  for (const u of b.army.units) {
    const f = u.flag, m0 = f?.isMesh && f.material; if (!m0?.isMaterial || seen.size >= 4) continue;
    const m = m0.nearFlagBase?.isMaterial ? m0.nearFlagBase : m0, k = m.customProgramCacheKey() + !!m.map + m.side + m.transparent; if (seen.has(k)) continue; seen.add(k);
    const n = nearFlagMat(m); if (n !== m) out.push(standIn(f, n));
  }
}
// 倒れた隊旗の布は泥の写し（battle.js stdMudMat・元の材質ごとに一つ）に替わる。今立っている隊旗の描き方ごとに一つ（四つまで）
function mud(b, out) {
  const seen = new Set();
  for (const g of b.army.groups) for (const s of g.stds || []) {
    const c = s.userData?.std?.cloth, m = c?.isMesh && !Array.isArray(c.material) && c.material; if (!m || seen.size >= 4) continue;
    const k = m.customProgramCacheKey() + !!m.map + m.side; if (seen.has(k)) continue; seen.add(k);
    const f = stdMudMat(m); out.push(standIn(c, f));
    // 1/02 O1：地に落ちた隊旗は「地に伏せた布」になり、しばらくして薄れる写し（透ける）へ替わる。薄れ始めた瞬間に組んでいた（天王寺 33 秒ほか）
    const d = groundFlagVariant(m); if (d?.isMaterial) out.push(standIn(c, fadedVariant(d)));
    const q = vgProgramSample(f, c.geometry); if (q) out.push(new THREE.InstancedMesh(q.g, q.m, 1));   // 幟の束へ入る時の描き方
  }
}
function body(b, out) {
  if (!K697T.ready || !K697T.lod || !K697T.names) return;
  const u = b.army.units.find((x) => { try { return x.look && !x.gone && !x.name && k697ZWant(x, x.look) && k697ZKind(x, x.look) === K697T; } catch (e) { return false; } });
  if (!u) return;
  const bones = K697T.names.map((n) => { const q = new THREE.Bone(); q.name = n; return q; });
  const one = () => { const m = new THREE.SkinnedMesh(K697T.lod[0], k697ZMaterial(zaTint(u, u.look))); m.skeleton = new THREE.Skeleton(bones, K697T.inv); m.receiveShadow = true; return m; };
  out.push(one());
  const f = one(); if (kaoWrap(f, u.id, true)) out.push(f);
}
