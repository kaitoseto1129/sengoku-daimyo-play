import * as THREE from 'three';
// 12/23 F85（1.11「槍が手から浮く」三本目・パソコン 1600×900 と iPad 1180×820・?f85te=1 で入・既定は切）：
//   ?f44bow・?f24yari・?f58sao・?f66std を重ねても、描いた姿で手のひらと得物（槍・刀・薙刀・弓・鉄砲）の柄が 0.1〜0.29m 離れるコマが残った
//   （姉川 0 秒の歩く槍足軽 0.27m・小谷 2.3 秒 0.27m／0 秒 0.15m。tools/_f85_te.mjs）。元は「骨を動かし終えた後に得物の束（u.hand）が置き直され、
//   その後で骨を動かさないまま描かれる」コマ：開戦の始めの数コマで、骨の人を見せた所（幕の内の下稽古・F18 の作り直し）の骨は units.js が
//   束を置き直す前に動いていて、F12 の寄せ（humans_animate.js の終わり）も束を置き直す前の値で済んでいた（寄せの印 f12on=0・束は自動の行列のまま）。
//   描く直前（units.js の束ねの前・行列が新しくなった後）に、今の骨の手（＝描く姿）で F12 と同じ測りをもう一度して、離れていれば束の行列だけを寄せる。
//   形・色・大きさ・兵の体・束の位置の値・当たりは変えない。寄せは一コマ限り：次のコマの初めに、行列が書き直されていなければ取り消す（自動から止めた時は自動へ・ほかの留めの行列なら足した量を引く）
export const F85_TE = typeof location !== 'undefined' && /[?&]f85te=1(&|$)/.test(location.search);
const _P = new THREE.Vector3(), _M = new THREE.Vector3(), _A = new THREE.Vector3(), _D = new THREE.Vector3(), _G = new THREE.Vector3();
// 仲間を引きずる間（u.dragging）は、F24 の ?f24yari と同じく得物を拳へ寄せる（F24 は humans_animate.js の F12 の寄せを引く間も効かせた・F24YARI_D）。
//   ?f24yari の無い時は前のまま外す（道明寺 52 秒の侍の刀が束ごと 0.85m 離れた・iPhone 932×430）
const F24D = typeof location !== 'undefined' && /[?&]f24yari=1(&|$)/.test(location.search);
// 兵ごとの前のコマの寄せ（兵の形 UnitShape に字を足さないよう、弱い表に持つ）
export const F85M = new WeakMap();
export const F85_STAT = { n: 0, fix: 0, ms: 0, calls: 0 };
export function f85TeDraw(army) {
  if (!F85_TE || !army || (typeof window !== 'undefined' && window.__f85off)) return;
  const t0 = performance.now(); F85_STAT.calls++;
  const U = army.units;
  for (let i = 0, n = U.length; i < n; i++) {
    const u = U[i], h = u.human, hd = u.hand, wp = u.wpn;
    // 前のコマの寄せは、誰もその行列を書き直していなければ、このコマの初めに取り消す（寄せは一コマ限り・後に残さない）。
    //   印は骨の人でなく兵（u）に持つ：骨の人が焼いた動きへ替わって離れても戻す（12/24 F24 の知らせ：印を骨の人に持った版は、替わった兵の束が止めた行列のまま残り、
    //   iPhone の騎馬の槍 29〜118cm・徒歩の家臣 22〜25cm の浮きを新しく作った）
    const m = F85M.get(u); if (m) { F85M.delete(u); const e = hd && hd.matrix.elements;
      if (hd && !hd.matrixAutoUpdate && e[12] === m[0] && e[13] === m[1] && e[14] === m[2]) {
        if (m[3]) { hd.matrixAutoUpdate = true; if (h && h.mtMat) h.mtMat = false; } else { e[12] -= m[4]; e[13] -= m[5]; e[14] -= m[6]; }
        hd.matrixWorldNeedsUpdate = true; hd.updateMatrixWorld(true); } }
    if (!h || !h.bones || !h.root || !h.drove || h.poseHidden || h.root.visible === false) continue;
    if (!hd || !wp || !hd.parent || wp.parent !== hd && wp.parent?.parent !== hd || wp.visible === false || !u.alive || u.dying || u.dragging && !F24D || u.ramGrip || h.cmdHid) continue;
    if (u.isPlayer && (u.fpk || 0) > 0.5) continue;
    // 12/24 F24 の知らせ（iPhone 874×402 の 6 戦・作り直す量り）：馬上の騎馬（行列を下げる留め・鞍の入れ物の上の骨）と名のある家臣（keepForm・握りの置き場 gset）は、
    //   寄せると手の置き場から 23〜84cm 外れて数えられた。この二つは寄せない（骨を動かす所の F12・F11・F44 の合わせのまま）
    if (u.mounted || u.name && !u.isPlayer) continue;   // 本人の組でも名の無い兵は寄せる（金ヶ崎 45 秒・パソコンの組の槍足軽 17・26cm）
    const w = u.wpnKind || u.lookWeapon, std = w === 'none' && !!(wp.userData && wp.userData.standard);   // 馬印・手持ちの幟（竿は得物の縦の軸・右手）も同じく（姉川・箕作 28 秒の幟 0.21m）
    if (w !== 'spear' && w !== 'sword' && w !== 'gun' && w !== 'bow' && w !== 'naginata' && !std) continue;
    if (!h.root.parent) continue;
    const B = h.bones, sd = w === 'bow' ? 'Left' : 'Right', Hb = B[sd + 'Hand'], Mb = B[sd + 'HandMiddle1']; if (!Hb) continue;
    F85_STAT.n++; h.f85g = 0;
    // 描く直前は場面の行列が今のコマで作り直された後なので、親を辿って作り直さずにそのまま読む（軽く）
    _P.setFromMatrixPosition(Hb.matrixWorld); if (Mb) _P.lerp(_M.setFromMatrixPosition(Mb.matrixWorld), 0.8);
    // 槍は柄そのもの（得物の縦の芯＝ z）で測る：振り・突きで柄を短く持つ（army_anim の握りの繰り込み）と、得物は束の中で前後・斜めにずれ、束の芯で測ると 0.04m でも
    //   柄は拳から 0.2m 離れて描かれた（岩村 32.8 秒の敵の突き）。幟は竿の縦の軸（y）、ほかは束の芯（F12 と同じ）
    const sp = w === 'spear', e = (std || sp ? wp : hd).matrixWorld.elements; _A.set(e[12], e[13], e[14]); if (std) _D.set(e[4], e[5], e[6]).normalize(); else _D.set(e[8], e[9], e[10]).normalize();
    _G.copy(_P).sub(_A); if (w !== 'sword') _G.addScaledVector(_D, -_G.dot(_D));
    const gap = _G.length(); h.f85g = gap;   // 寄せる前の離れ（tools/_f85_te.mjs が描いた後の離れと並べて数える）
    // 上限は腕の届く 1.6m（F12 の 0.9m より広く。iPad 越前 16 秒の侍の刀が束ごと 0.905m 離れ、F12 の寄せの外で浮いた）
    if (!(gap > 0.07 && gap < 1.6)) continue;
    _G.multiplyScalar((gap - 0.04) / gap);
    if (std || sp) _A.setFromMatrixPosition(hd.matrixWorld);
    _D.copy(_A).add(_G); hd.parent.worldToLocal(_D); hd.parent.worldToLocal(_A); _D.sub(_A);
    // 寄せる前の束の出所（数えの道具・写真が読む）：auto＝units.js の置き方のまま／hold＝留め（F11・F18・F24 の gripHold が骨を動かした時の行列を写した）／held＝ほかの止めた行列（F12 の寄せ・馬上の下げ）
    h.f85src = hd.matrixAutoUpdate ? 'auto' : h.gripM && h.gripM.equals(hd.matrix) ? 'hold' : 'held';
    // 自動の行列を止めたのが自分の時だけ、次のコマに自動へ戻す（ほかの留め〔馬上の下げ・F12・gripHold〕の行列は、その持ち主が次に書くまで寄せたまま）
    const wasAuto = hd.matrixAutoUpdate; if (wasAuto) { hd.updateMatrix(); hd.matrixAutoUpdate = false; h.mtMat = true; }
    (h.f85d || (h.f85d = new THREE.Vector3())).copy(_D);   // 寄せた量（写真の道具が同じコマの寄せる前を描く）
    const me = hd.matrix.elements; me[12] += _D.x; me[13] += _D.y; me[14] += _D.z;
    F85M.set(u, [me[12], me[13], me[14], wasAuto ? 1 : 0, _D.x, _D.y, _D.z]);   // 次のコマの初めに取り消す（自動へ戻す／足した量を引く）
    hd.matrixWorldNeedsUpdate = true; hd.updateMatrixWorld(true);
    F85_STAT.fix++;
  }
  F85_STAT.ms += performance.now() - t0;
}
