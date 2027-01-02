// 根の直し②（12/27・docs/specs/root_soldiers_1227.md）：兵の出し入れの一か所・視界の所だけ本物 150 人を全戦へ。
//   ?root1227=1 の時だけ（既定は何もしない）。この旗で兵の帳（?heichou=1・heichou.js）も入る。
//   ここは数えと配りだけ（Three.js の物を作らない・毎コマ new しない）。口は heichou_army.js・fujin_place.js・units.js・idle_park.js・army_morale.js の一行ずつ。
export const ROOT1227 = typeof location !== 'undefined' && /[?&]root1227=1(&|$)/.test(location.search);
export const ROOT_VIEW = 150;   // 視界の本物の目当て（heichou_1226.md）
const ROW_MIN = 20, ROW_MAX = 48, ROW_FAR = 24;   // 一行に配る塊（今の決め打ち 20 を下限に・一度に立てる山を作らない上限）
// 数えの置き場（道具 root1227_probe.js が読む）：viewReal＝今の視界の本物・viewSum/viewN＝平らし用・kept＝映っていて外すのを止めた回数・
//   flagForced＝戦が flag:null と書いた兵へ足した指物・flagSide＝家の旗が無く側の紋で足した数・rowsBoost＝枠を配って厚く立てた行の延べ・freed＝枠を空ける為に外へ頼んだ数
// 二段目（体と兵を分ける）：bodiless＝今 体を預けている兵・bodilessMax＝その山・stripN/backN＝預けた/返した延べ・capExtra＝上限へ足す数（device_tier.js が読む）
export const ROOT_STAT = { bodiless: 0, bodilessMax: 0, stripN: 0, backN: 0, lateN: 0, capExtra: 0, bodyNow: 0, bodySum: 0, bodyN: 0, bodyMax: 0, viewReal: 0, viewSum: 0, viewN: 0, viewMax: 0, kept: 0, flagForced: 0, flagSide: 0, rowsBoost: 0, freed: 0, whyRv0: 0, whyFar: 0, whyNear: 0, whyNr: 0, whyCap: 0, fitSeen: 0, lidN: 0, lidShutN: 0, lidWait: 0, lidMed: 0, lidP95: 0 };
if (ROOT1227 && typeof window !== 'undefined') window.__root1227 = ROOT_STAT;

// 視界の本物の数え：カメラの視界（frustum）の内・カメラから 80m の内・生きて外されていない本物の体。半秒に一度（heichou_army.js heichouStep）
let _vT = -9;
export function rootView(A, cam, frustum, sph) {
  const t = A.time || 0; if (t - _vT < 0.5 && t >= _vT) return ROOT_STAT.viewReal;
  _vT = t;
  const U = A.units; let n = 0;
  for (let i = 0; i < U.length; i++) {
    const u = U[i]; if (!u.alive || u.gone || u.isPlayer || !u.mesh || u._rb || u.isStruct || u.type === 'dummy') continue;
    const p = u.pos, dx = p.x - cam.x, dz = p.z - cam.z; if (dx * dx + dz * dz > 6400) continue;
    if (frustum) { sph.center.set(p.x, (p.y || 0) + 0.9, p.z); if (!frustum.intersectsSphere(sph)) continue; } else if (u.offscreen) continue;
    n++;
  }
  const S = ROOT_STAT; S.viewReal = n; S.viewSum += n; S.viewN++; if (n > S.viewMax) S.viewMax = n;
  return n;
}

// 蓋（12/28 kaito2 T10・司令塔の決め・docs/specs/t10_futa_1228.md・?root1227=1 の時だけ・?rootlid=0 で切）：
//   一コマの時（前の一歩からの実の時間）を見て、線を越えている間は、帳の行を本物へ「厚く上げる」のを待たせる。待たせるだけ＝映っている本物・立っている兵には一切触らない
//   （預け・返し・外しは変えない。上限の数は、閉じている間は今の値から増やさないだけで下げない＝heichou_army.js rbStep の末。支度の見込みの 100 人も蓋がある時は 0 から。
//   本人の 50m 内の行は前の決め打ちの人数で今まで通り立つ＝着いた所は空にならない）。
//   線：真ん中 33ms・95% 50ms（iPhone 画質「高」30fps）。越えたら閉じ、真ん中 30ms・95% 45ms の内へ戻って二秒たてば開く。?rootms=N で真ん中の線を N ms に（95% は 1.5 倍）＝箱で同じ比の線を試す口
const LIDQ = typeof location !== 'undefined' ? location.search : '', LID = ROOT1227 && !/[?&]rootlid=0(&|$)/.test(LIDQ);
const LID_MS = +(/[?&]rootms=(\d+(?:\.\d+)?)/.exec(LIDQ) || [])[1] || 33, LID_P95 = LID_MS * 1.5;
const _lr = new Float32Array(90), _ls = new Float32Array(90); let _ln = 0, _li = 0, _lt = 0, _lc = 0, _lok = 0, lidShut = LID;   // 始めは閉じている＝今までの 150 人で始め、時に余裕があると分かってから上げる
export const ROOT_LID = LID;
export function rootLidTick(now) {   // heichou_army.js heichouStep が一コマに一度呼ぶ
  if (!LID) return;
  const d = now - _lt; _lt = now; if (!(d > 0) || d > 4000) return;   // 裏へ回った・止めていた間は数えない
  _lr[_li] = d; _li = (_li + 1) % 90; if (_ln < 90) _ln++;
  if (lidShut) ROOT_STAT.lidShutN++; ROOT_STAT.lidN++;
  if (_ln < 30 || ++_lc < 15) return; _lc = 0;   // 十五コマに一度だけ並べ直す（入れ物は使い回し）
  _ls.set(_lr); const a = _ls.subarray(0, _ln).sort(), m = a[_ln >> 1], p = a[Math.min(_ln - 1, Math.floor(_ln * 0.95))];
  ROOT_STAT.lidMed = m; ROOT_STAT.lidP95 = p;
  if (m > LID_MS || p > LID_P95) { lidShut = true; _lok = 0; }
  else if (lidShut && m <= LID_MS * 0.91 && p <= LID_P95 * 0.9) { if (!_lok) _lok = now; else if (now - _lok > 2000) { lidShut = false; _lok = 0; } } else _lok = 0;
}
export const rootLidShut = () => lidShut;
export function rootLidReset() { _ln = _li = _lc = _lok = 0; _lt = 0; lidShut = LID; }   // 戦の始め（帳を作る時）：前の戦の重さを持ち越さない

// 残り枠の配り（fujin_place.js placeRows の一か所が呼ぶ）：これから本物で立つ帳の行の塊の人数。
//   近い行（本人の 90m 内・帳の出す枠 r._hView）は 150 − 今の視界の本物 の残り枠から 48 人まで、遠い行（携帯 140m まで）は 24 人まで。
//   行の名目の人数（count）は越えない。20 人に満たない時は 0＝今までの決め打ち（5〜20 人）のまま。行は本人が近づいた順に立つので、枠は近い順に配られる
export function rootRowN(count, near) {
  if (lidShut) { ROOT_STAT.lidWait++; return 0; }   // 蓋が閉じている間は厚く上げない（今までの決め打ちのまま）
  const c = Math.round(count || 0); if (c < ROW_MIN) return 0;
  const left = Math.max(ROW_MIN, ROOT_VIEW - ROOT_STAT.viewReal);
  const n = Math.min(c, near ? Math.min(ROW_MAX, left) : ROW_FAR);
  return n >= ROW_MIN ? n : 0;
}

// 九回目（12/27 21 時台 UTC）：厚い行が「上限」で立たない根＝上限（150＋預けた兵）と全部の本物の比べは「体のある兵 ≤ 130−配る人数」と同じで、体は溢れの預けが 150 に保つので必ず落ちていた。
//   視界の行（RV）だけ、体と考えを別に数えて通す（fujin_place.js placeRows 240 行の一か所が呼ぶ）：
//   ①体：預けられない体（映っている・本人の 9m 内）＋配る人数 ≤ 体の上限（150）。越えた分の体は溢れの預け（heichou_army.js rbStep）が映っていない遠い順に預ける＝映っている兵には触らない
//   ②考え：体を預けた兵＋配る人数 ≤ 天井−体の上限（100）＋休ませた兵（100 まで）＝立てた後も 全部の本物 ≤ 上限（今までの刈り込みは動かない）
//   一度通したら 1.5 秒は次を通さない（体の数えは 0.25 秒ごと・塊は一コマ二人ずつ立つので、数えが追い付くまで待つ）。?rootfit=1 の時だけ（?root1227=1 の中でも既定は切）
const RFIT = ROOT1227 && /[?&]rootfit=1(&|$)/.test(location.search);   // 既定は切（志賀の三回の流しで 消え 1 が一度出た・視野の本物は揺れの内＝次の回が消えの出所を分けてから入れる）
export function rootFit(rt, live, RV) {
  if (!RFIT) return false;
  const S = ROOT_STAT, b = S.capBase | 0; if (!b) return false;
  const t = rt.t || 0, f = rt.flags; if (t - (f._rootFitT ?? -9) < 1.5 && t >= (f._rootFitT ?? -9)) return false;
  if (S.bodyNow - (S.bodyFree | 0) + RV > b) { S.fitBody = (S.fitBody || 0) + 1; return false; }
  if (live - S.bodyNow + RV > (S.capCeil | 0) - b + ((S.capCeil | 0) >= 250 ? Math.min(S.rwNow | 0, 100) : 0)) { S.fitThink = (S.fitThink || 0) + 1; return false; }
  f._rootFitT = t; rootFit.t = t; S.fitN = (S.fitN || 0) + 1; return true;
}
