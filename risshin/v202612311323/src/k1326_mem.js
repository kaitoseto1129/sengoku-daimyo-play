// 12/23 kaito2 落ちる戦②（K1326 佐和山 段8・K1327 手取川＝戦の十分過ぎに WebContent が落ちる）：戦が始まった後の「持ちっぱなし」の片付け。
//   調べ（prototype/tools/_k2_churn.mjs・_k2_live.mjs・_k2_who.mjs、iPhone 横の見なし・佐和山）：
//   - 戦の中で作っては捨てる大きな配列は 200 秒で約 40MB（10 秒ごと 0.2〜5MB・段3 の 130 秒台も 2.9MB）＝伸びの元は作り捨てでない。
//   - 天井の元は、戦の間ずっと生きている外の入れ物（ArrayBuffer）約 250MB。JSC は生きている量に比べて次の大きな GC までの余りを取るので、持ちっぱなしを減らした分の倍ほど山が下がる。
//   - 持ち主を作った所で分けると、一度も描かれない絵の束（bin_assets の fetch 26MB）・支度だけで使う使い回しの配列（props.js KS 3MB）が、誰も読まないのに残っていた。
//   ここでは戦が始まって 15 秒たった時と、その後 30 秒ごとに、①読んでから 20 秒送られていないファイルの絵の中身を手放す（要る時は読み直す口つき・bin_assets.js dropIdleFileTextures）
//   ②城の束を組む使い回しの配列を返す（props.js kitScratchFree）。描く物・GPU の中身は変えない。量り：window.__k1326mem。?k1326mem=0 で前
import { dropIdleFileTextures } from './bin_assets.js';
import { kitScratchFree } from './props.js';
import { F72LEAK } from './f72_rows.js';
const ON = typeof location === 'undefined' || !/[?&]k1326mem=0(&|$)/.test(location.search);
// 12/27 立身 4・5番（1.14 有岡・本能寺 signal 9・?r45idle=1 の時だけ・既定は前のまま）：一度目の片付けを開戦 15 秒から 1 秒へ早め、読んでから 8 秒送られていない絵も手放す。
//   量り（描く道・本能寺・開戦 15 秒・GC 後）：外の入れ物 308MB のうち、場に出ない具足の絵（kacchu2 の雑兵・武将・大将・足軽の col・nrm・orm・msk、K2.tex）が約 25MB、
//   一度も送られずに残っていた。実機は開戦 10 秒前後で落ちるので、15 秒目の一度目の片付けに間に合っていなかった。後で出番が来た絵は今と同じ「平均の色の段で一度描き、裏で読み直す」
//   12/27 19時 立身 4・5番：既定を入へ（関所の列で有岡・本能寺を流して決める・?r45idle=0 で前の 15 秒・20 秒）
const R45IDLE = typeof location !== 'undefined' && !/[?&]r45idle=0(&|$)/.test(location.search);
const FIRST_T = R45IDLE ? 1 : 15, MIN_AGE = R45IDLE ? 8000 : 20000;
export const K1326MEM = { on: ON, runs: 0, texMB: 0, kitMB: 0, err: 0, r45: R45IDLE };
if (typeof window !== 'undefined') {
  window.__k1326mem = K1326MEM;
  let lastB = null, nextT = FIRST_T, lastAt = 0;
  const tick = () => {
    const b = window.__game && window.__game.battle, R = window.__renderer;
    if (!b || b.ended || !b.army || !R || !R.properties) { lastB = null; return; }
    // 12/23 クラウド F72（K727・?f72leak=1 の時だけ）：控えを弱い参照にし、戦を出た後〜次の時計（3 秒）の間、前の戦を丸ごと掴まない（次の戦の読み込みの山と重なっていた）
    if (b !== (F72LEAK ? lastB?.deref() : lastB)) { lastB = F72LEAK ? new WeakRef(b) : b; nextT = FIRST_T; lastAt = 0; }
    // r45idle：一度目は読み込みの札が消えて（人の支度 primeHumans・絵の送りの後）1 秒（壁の時計。始めの札や間で b.t が進まない間も）
    if (R45IDLE && nextT === FIRST_T) { if (document.getElementById('loading')?.hidden === false) return; if (!lastAt) lastAt = performance.now(); if (performance.now() - lastAt < 1000) return; lastAt = 0; nextT = Math.max(b.t || 0, FIRST_T) + 30; }
    else { if (!(b.t >= nextT)) return; nextT = b.t + 30; }
    try {
      const P = R.properties;
      K1326MEM.texMB = +(K1326MEM.texMB + dropIdleFileTextures((t) => !!P.get(t).__webglTexture, MIN_AGE) / 1048576).toFixed(1);
      K1326MEM.kitMB = +(K1326MEM.kitMB + kitScratchFree() / 1048576).toFixed(1);
      K1326MEM.runs++;
    } catch (e) { K1326MEM.err++; }
  };
  if (ON) setInterval(tick, R45IDLE ? 1000 : 3000);
  // 12/28 立身 4・5番（1.14 有岡・本能寺 signal 9・?r45faceup=1 の時だけ・既定は切）：顔の絵（humans_face_materials.js の headMats）は詰めた ASTC の中身を
  //   GPU へ送るまで JS に持つ（送った直後に astcDropWhenDone が手放す）。本能寺は名将の顔（1024）が遠くて描かれず、開戦 10 秒 14.3MB・60 秒 25.3MB が送られずに
  //   JS に残っていた（道具 _r45_srcwho.mjs）。詰め終えた顔の絵を 3 秒ごとに先に送り（three の initTexture）、今の手放しの道に乗せる。絵・画質・兵は変えない。
  //   量り：window.__r45faceup（送った数・MB）。GPU 側へ移すだけで総量は同じ（その顔が後で描かれる時と同じ量）
  if (ON && /[?&]r45faceup=1(&|$)/.test(location.search)) {
    const FU = window.__r45faceup = { n: 0, mb: 0, err: 0 };
    let HM = null;
    import('./humans_face_materials.js').then((m) => { HM = m.headMats; }).catch(() => { FU.err++; });
    const send = (R, P, t) => {
      if (!t || !t.isTexture || !t.isCompressedTexture) return;
      const u = t.userData || {};
      if (u.astcBusy || u.astcAgain || u.astcDropped || !t.mipmaps || !t.mipmaps[0] || !t.mipmaps[0].data) return;
      if (P.get(t).__webglTexture) return;
      let by = 0; for (const mm of t.mipmaps) by += mm && mm.data ? mm.data.byteLength : 0;
      R.initTexture(t); FU.n++; FU.mb = +(FU.mb + by / 1048576).toFixed(1);
    };
    setInterval(() => {
      const b = window.__game && window.__game.battle, R = window.__renderer;
      if (!HM || !b || b.ended || !R || !R.properties || !R.initTexture) return;
      if (document.getElementById('loading')?.hidden === false) return;
      try { const P = R.properties; for (const mat of HM.values()) { if (!mat) continue; for (const k in mat) { const v = mat[k]; if (v && v.isTexture) send(R, P, v); } } } catch (e) { FU.err++; }
    }, 3000);
  }
  // 12/28 立身 4・5番（?r45texup=1 の時だけ・既定は切）：r45faceup の残り（_r45_srcwho.mjs・本能寺 開戦 20 秒で送っていない中身 9.9MB のうち、
  //   描き終えて元の canvas を縮めた甲冑の絵二枚＝units_model.js patchKozane の MAT.map・ATLAS_N 各 2.7MB）。場の兵が K2 の具足の戦では送られず、中身が唯一の写しとして JS に残る。
  //   詰め終えて送っていない物だけを initTexture で先に送り、送った直後に中身を手放す（astcDropWhenDone・顔の絵と同じ道）。絵・画質・兵は変えない。量り：window.__r45texup
  if (ON && /[?&]r45texup=1(&|$)/.test(location.search)) {
    const TU = window.__r45texup = { n: 0, mb: 0, err: 0 };
    let ST = null, DROP = null;
    let ALL = null;
    Promise.all([import('./units_model.js'), import('./astc_rt.js')]).then(([u, a]) => { ST = u.r45staticTex; DROP = a.astcDropWhenDone; ALL = a.R45TEX_ALL; }).catch(() => { TU.err++; });
    setInterval(() => {
      const b = window.__game && window.__game.battle, R = window.__renderer;
      if (!ST || !DROP || !ALL || !b || b.ended || !R || !R.properties || !R.initTexture) return;
      if (document.getElementById('loading')?.hidden === false) return;
      try {
        const P = R.properties;
        const S0 = ST(), L = S0.slice();
        for (let i = ALL.length - 1; i >= 0; i--) { const t = ALL[i].deref(); if (!t || t.userData.astcDropped || t.userData.astcKeptDrop) { ALL[i] = ALL[ALL.length - 1]; ALL.pop(); } else if (!L.includes(t)) L.push(t); }
        for (const t of L) {
          if (!t || !t.isTexture || !t.isCompressedTexture) continue;
          const u = t.userData || {};
          // 写真の絵（GLB の色の絵）・元の canvas を持つ絵：送れば three の onUpdate で K455 keptDropNow が中身を手放す（元の画像は残る＝描き直しも今のまま）
          if ((u.astcImg || u.astcCanvas) && !u.astcBusy && !u.astcAgain && !u.astcReady && !u.astcKeptDrop && t.mipmaps && t.mipmaps[0] && t.mipmaps[0].data && !P.get(t).__webglTexture) {
            let by = 0; for (const mm of t.mipmaps) by += mm && mm.data ? mm.data.byteLength : 0;
            R.initTexture(t);
            if (u.astcKeptDrop) { TU.k = (TU.k || 0) + 1; TU.mb = +(TU.mb + by / 1048576).toFixed(1); }
            continue;
          }
          // 元の canvas を縮めた絵は中身が唯一の写し：写される事の無いと確かめた甲冑の絵二枚（S0）だけ（写しは中身の無い絵になる＝F63 の写しの穴）
          if (!S0.includes(t) || !u.astcStatic || u.astcBusy || u.astcAgain || u.astcDropped || u.astcCanvas || !t.mipmaps || !t.mipmaps[0] || !t.mipmaps[0].data || !t.image || t.image.getContext) continue;
          // 元の canvas を縮めた絵は needsUpdate でも convert を通らないので、裏で詰めて返った印（astcReady）が残ったままになる（中身は既に入れ替え済み）。外して手放しの道へ
          if (u.astcReady) u.astcReady = false;
          let by = 0; for (const mm of t.mipmaps) by += mm && mm.data ? mm.data.byteLength : 0;
          if (!P.get(t).__webglTexture) R.initTexture(t);
          DROP(t, true);
          if (u.astcDropped) { TU.n++; TU.mb = +(TU.mb + by / 1048576).toFixed(1); }
        }
      } catch (e) { TU.err++; }
    }, 3000);
  }
  // 12/28 立身 4・5番（1.14 有岡・本能寺 signal 9・?r45k697face=1 の時だけ・既定は切）：支度（humans_prepare.js faceJobs）は名のある将と本人の顔の絵（1024・ASTC 1.33MB）を
  //   全員の分先に描くが、3D の具足の形（k697・kaoWrap で顔は形の中）で人になった将は描いた顔の絵を使わない。本能寺 開戦 10 秒＝本人と近くの 6 将が k697 で顔なし・
  //   顔の絵は場で 4 枚だけ使い、名の顔 8 枚 10.6MB が一度も送られず JS に残っていた（道具 _r45_facewho.mjs・_r45_faceuse.mjs）。
  //   5 秒ごとに、同じ顔の鍵の兵が全員「人になって k697」で、絵がまだ送られていない名の顔（'player'・'g:'）だけを手放す（headMats と hatMats の写しを消して dispose）。
  //   人になっていない兵（後詰・遠く）や k697 でない人が一人でもいる顔は残す。後で要れば scanFace が今の道（一コマ一枚・facePending）で描き直す。量り：window.__r45k697face
  if (ON && (/[?&]r45k697face=1(&|$)/.test(location.search) || !/[?&]t2kioku=0(&|$)/.test(location.search))) {   // 12/29 K1794 kaito「普段にも入れて」：既定で入（?t2kioku=0 で前）
    const KF = window.__r45k697face = { n: 0, mb: 0, err: 0, keep: 0 };
    let HM = null, HAT = null, K6 = null, HG = null;
    Promise.all([import('./humans_face_materials.js'), import('./humans_face_geometry.js'), import('./humans_prepare.js')]).then(([m, g, p]) => { HM = m.headMats; HAT = g.hatMats; HG = g.headGeos; K6 = p.r45k6; }).catch(() => { KF.err++; });
    const texOf = (m) => [m.map, m.roughnessMap].filter((t) => t && t.isTexture);   // 凹凸の絵（normalMap）は皆で使う一枚なので触らない
    setInterval(() => {
      const b = window.__game && window.__game.battle, R = window.__renderer;
      if (!HM || !HAT || !K6 || !b || b.ended || !b.army || !R || !R.properties) return;
      if (document.getElementById('loading')?.hidden === false) return;
      try {
        const P = R.properties, need = new Set(), k6 = new Set(), crowdNeed = new Set();
        for (const u of [...(b.army.units || []), ...(b.army.reserveUnits || [])]) {
          const L = u && u.look; if (!L || u.type === 'dummy') continue;
          const key = L.hero ? 'player' : (typeof L.face === 'string' && L.face.startsWith('g:') ? L.face : null);
          // 二段目（12/28）：まだ人になっていない将も、人になれば k697 の形になる者（r45k6＝humans_prepare.js の同じ判じ）は手放す側へ
          const kk = L.hero ? !!(u.human && u.human.k697 && !u.human.parts?.face) : K6(u, L);
          if (!key) { if (!kk) crowdNeed.add((L.skin || 0) + (L.monk ? '|m' : '')); continue; }   // 名の無い兵：形の中に顔が無い者の肌と僧の組だけ残す
          if (kk) k6.add(key); else need.add(key);
        }
        for (const [key] of HM) { const mm = /^c\d+\|(.+)$/.exec(key); if (mm && !crowdNeed.has(mm[1])) k6.add(key); }   // 名の無い兵の顔（c型|肌）：使う兵が一人もいない組
        for (const key of k6) {
          if (need.has(key)) continue;
          // 12/29 三段目：同じ鍵の頭の形（headGeos・一つ 0.4MB・CPU だけの元の形）も手放す（顔を持つ人がいないので送られていない。要れば headGeo が作り直す）
          if (HG && HG.has(key) && !(typeof location !== 'undefined' && /[?&]r45hgkeep=1(&|$)/.test(location.search))) { HG.delete(key); KF.hg = (KF.hg || 0) + 1; }
          const m = HM.get(key); if (!m) continue;
          const ts = texOf(m); if (!ts.length || ts.some((t) => P.get(t).__webglTexture || t.userData?.astcBusy)) { KF.keep++; continue; }
          let by = 0; for (const t of ts) if (t.mipmaps) for (const mm of t.mipmaps) by += mm && mm.data ? mm.data.byteLength : 0;
          const pre = m.uuid + '|';
          for (const [hk, hm] of HAT) if (hk.startsWith(pre)) { HAT.delete(hk); hm.dispose(); }
          HM.delete(key); m.dispose();
          for (const t of ts) { t.dispose(); t.mipmaps = []; }
          KF.n++; KF.mb = +(KF.mb + by / 1048576).toFixed(1); (KF.keys = KF.keys || {})[key] = (KF.keys[key] || 0) + 1;
        }
      } catch (e) { KF.err++; }
    }, 5000);
  }
}
