// K1703（あいみ 12/27「動画の尺が短すぎるのと、ただ繰り返してるだけになってるから何個かバリエーションを多く作って」）：
//   読み込みの画面の左の動画。始めの 12 秒（戦の名・布陣・assets/shoukai）の後に、続きの六場面 53 秒（assets/shoukai2/<id>.mp4）へ移り、そのまま流す：
//   0 行軍 1 川沿い（川の無い戦は道） 2 城の上から寄る 3 陣と幟 4 夕方の両軍 5 敵の側から。順は戦ごとに替わる。撮る道具は tools/k1703_mov.mjs。
//   重さ：動画は目を止めて撮ってあり小さい（一戦 約 0.19MB・640×360）。寄り・流しは transform だけ（合成で動く＝支度で主の糸が止まっても進む）。始めの動画が映ってから低い優先で読む。
//   読めない・間に合わない時は始めの 12 秒を繰り返す（前と同じ）。?k1703=0 で前
import { BMOV } from './k1703_mov_list.js';
const K1703 = typeof location === 'undefined' || !/[?&]k1703=0(&|$)/.test(location.search);
const TBL = [[0, 3, 1, 2, 5, 4], [2, 0, 3, 5, 4, 1], [1, 2, 0, 4, 3, 5], [3, 0, 2, 4, 5, 1], [0, 2, 1, 5, 3, 4], [2, 1, 3, 0, 4, 5], [1, 3, 5, 2, 0, 4], [3, 1, 2, 0, 4, 5]];
export const JUN = (id) => { let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return TBL[h % TBL.length]; };
// 場面ごとの目の動き [始め, 終わり]＝[倍率, 横%, 縦%]
const ME = [[[1.24, 0, -3], [1.03, 0, 0]], [[1.17, 7, -2], [1.17, -7, -2]], [[1, 0, 0], [1.32, 0, -2]], [[1.17, -7, 1], [1.17, 7, -2]], [[1.03, 0, 0], [1.2, 0, -4]], [[1.26, 0, -5], [1.02, 0, 0]]];
const T = ([s, x, y]) => `translate(${x}%,${y}%) scale(${s})`;
// v＝始めの動画（映っている video.mv99）。root＝読み込みの札（消えたら手放す）
export async function tsuzuki(v, root, id) {
  if (!K1703 || !BMOV.has(id)) return;
  let u = '', w = null, n = null;
  const drop = () => { if (n) { n.pause(); n.removeAttribute('src'); n.load(); n = null; } w?.remove(); w = null; if (u) URL.revokeObjectURL(u); u = ''; };
  try {
    if (v.paused || v.readyState < 3) await new Promise((r) => v.addEventListener('playing', r, { once: true }));
    if (!root.isConnected) return; const t0 = performance.now() - v.currentTime * 1000;
    const r = await fetch(new URL(`../assets/shoukai2/${id}.mp4`, import.meta.url), { priority: 'low' }); if (!r.ok) return;
    const B = new Blob([await r.arrayBuffer()], { type: 'video/mp4' }); if (!root.isConnected) return;
    u = URL.createObjectURL(B); w = document.createElement('div'); w.className = 'mv99'; w.style.cssText = 'overflow:hidden;background:#f1e6c9;transition:opacity .25s'; w.setAttribute('aria-hidden', 'true');
    n = document.createElement('video'); n.muted = n.defaultMuted = n.loop = n.playsInline = true; n.setAttribute('playsinline', ''); n.setAttribute('muted', ''); n.disablePictureInPicture = true; n.disableRemotePlayback = true; n.tabIndex = -1; n.preload = 'auto';
    n.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;will-change:transform'; n.src = u; w.appendChild(n); v.after(w); n.load();
    n.addEventListener('error', () => { drop(); v.play().catch(() => {}); v.style.visibility = ''; }, { once: true });
    const chk = setInterval(() => { if (!root.isConnected) { clearInterval(chk); drop(); } }, 1000);
    // 始めの動画が雲で閉じる所で移る。支度で止まってその 0.5 秒を逃した時は、次に気づいた所ですぐ移る（続きは紙の色から溶けて始まるので、途中からでもつながる）。
    // 続きの支度（readyState）は待たない：iPhone は play() を呼ぶまで先を読まない事がある。流れ始めてから見せ、だめなら始めの動画のまま一秒後にまた試す
    let yobi = 0; const go = () => {
      if (!n || !root.isConnected || yobi || (v.currentTime < 11.45 && performance.now() - t0 < 12300)) return;
      yobi = 1;
      n.play().then(() => {
        if (!n) return; v.removeEventListener('timeupdate', go); w.classList.add('on'); v.pause(); setTimeout(() => { v.style.visibility = 'hidden'; }, 400);
        const J = JUN(id), K = J.flatMap((m, i) => [{ transform: T(ME[m][0]), offset: i / 6 }, { transform: T(ME[m][1]), offset: (i + 1) / 6 }]), o = { duration: n.duration * 1000, iterations: Infinity }, e = 1 / n.duration;
        // 場面のつなぎ：動画は直につながっている（溶ける絵を焼き込むと容量が倍になる）。画面の側で紙の色へ溶かして次へ移る
        const F = J.flatMap((_, i) => [[i / 6, 0], [i / 6 + 0.17 * e, 0], [i / 6 + 0.55 * e, 1], [(i + 1) / 6 - 0.55 * e, 1], [(i + 1) / 6 - 0.1 * e, 0], [(i + 1) / 6, 0]]).map(([offset, opacity]) => ({ offset: Math.min(1, offset), opacity }));
        const AN = [n.animate(K, o), n.animate(F, o)];
        const awase = () => { if (!n) return; const d = n.duration * 1000, t = n.currentTime * 1000; for (const a of AN) if (Math.abs(((a.currentTime || 0) % d) - t) > 120) a.currentTime = t; }; awase(); n.addEventListener('timeupdate', awase);
      }).catch(() => { setTimeout(() => { yobi = 0; }, 1000); });
    };
    v.addEventListener('timeupdate', go);
  } catch (e) { drop(); }
}
