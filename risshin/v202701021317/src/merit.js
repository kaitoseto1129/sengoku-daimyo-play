// 手柄の点（kaito 10/29）：自分で討った雑兵一人1点・名のある侍や武将一人3点・敵の大将を討つかミッション達成で20点（一度だけ）。
// 点は戦をまたいで G.tegara に貯まり、点で位が上がる。位は今の身分（state.js の RANKS の番号 G.rank）にも写す（その戦の上限 ceil まで）。
// 織田家編の全戦（kaito 10/30「各戦のミッション＝スコア設定しっかり全ステージ」）。ミッション達成＝stages.js の最後の段を果たす（tracker.main）。
// state.js から読むので、ここから state.js は読まない（輪にしない）。
export const TEGARA_ON = new Set(['inou', 'okehazama', 'moribe', 'sunomata', 'inabayama', 'mitsukuri', 'okawachi', 'kanegasaki', 'anegawa',
  'nodafukushima', 'shiga', 'hieizan', 'mikatagahara', 'tonezaka', 'odani', 'nagashima', 'shitaragahara', 'echizen', 'echizen_ikko', 'iwamura',
  'tennoji', 'saika', 'tedorigawa', 'shigisan', 'kizugawa', 'miki', 'arioka', 'iga', 'tottori', 'takato', 'tano', 'honnoji',
  // 11/17 第二章・第三章にも手柄の点（前は点が入らず、豊臣編・徳川編の三十二戦のあいだ位が動かなかった）
  't01_yamazaki', 't02_shizugatake', 't03_komaki', 't03b_nagakute', 't04a_sengokubori', 't04_negoro', 't04b_ota', 't05_ichinomiya', 't06_hetsugi',
  't07_ganjaku', 't08_nejirozaka', 't09_yamanaka', 't10_oshi', 't11_hachioji', 't12_odawara',
  'k01_fushimi', 'k02_kawada', 'k03_gifu', 'k04_kuisegawa', 'k05_ueda', 'k06_sekigahara', 'k07_sawayama', 'k08_osaka_kizu', 'k09_imafuku',
  'k10_shigino', 'k11_sanadamaru', 'k12_kashii', 'k13_domyoji', 'k14_yao_wakae', 'k15_tennoji_okayama', 'k16_secret', 'k17_shuumaku',
  // 11/21 cloud-41（章の通し chapter_walk）：武田編・上杉編にも手柄の点（無いと位が動かず、通しの本人が十五戦とも組の無い足軽のまま）
  'd01_kawanakajima', 'd02_minowa', 'd03_mimasetoge', 'd04_kanbara', 'd05_hanazawa', 'd06_futamata', 'd07_mikatagahara', 'd08_noda', 'd09_takatenjin1',
  'd10_nagashinojo', 'd11_shitaragahara', 'd12_takatenjin2', 'd13_toriitoge', 'd14_takato', 'd15_tenmokuzan',
  'u01_fuse', 'u02_saigawa', 'u03_uenohara', 'u04_odawara', 'u05_hachimanbara', 'u06_ikunoyama', 'u07_shiozaki', 'u08_usui', 'u09_honjo', 'u10_shiritarezaka',
  'u11_nanao', 'u12_tedorigawa', 'u13_otate', 'u14_shibata', 'u15_hasedo']);
// 敵の大将（討てば 20 点。rt.taisho に本人がいる戦はそちらでも数える）。taisho.js の表と同じ名（state.js を読む輪を作らないよう写しで持つ）
const BOSS = { inou: '林美作守', okehazama: '今川義元', moribe: '長井甲斐守', sunomata: '稲田弾正', mitsukuri: '吉田出雲守', okawachi: '北畠具教',
  kanegasaki: '朝倉景健', anegawa: '浅井長政', nodafukushima: '三好長逸', shiga: '朝倉義景', hieizan: '正覚院豪盛', mikatagahara: '武田信玄',
  tonezaka: '朝倉義景', odani: '浅井長政', nagashima: '下間頼旦', shitaragahara: '武田勝頼', echizen: '西光寺真敬', iwamura: '秋山虎繁',
  tennoji: '下間頼廉', saika: '鈴木孫一', tedorigawa: '上杉謙信', shigisan: '松永久秀', miki: '別所長治', iga: '百地丹波', takato: '仁科盛信',
  tano: '武田勝頼', honnoji: '明智光秀' };

// 位の段：pt はそこへ上がる点、rank はその位に当てる RANKS の番号
//   位は六つだけ（kaito 11/6 BW・物差し十五の1）：雑兵（鉢巻）・足軽（陣笠）・足軽大将（丸い兜）・侍大将（立派な鎧）・武将（9月の甲冑）・大名。
//   前の八段（足軽・足軽組頭・徒士・侍・侍大将・部将・家老・城主）の点はそのまま読み替える：足軽→雑兵、組頭→足軽、徒士と侍→足軽大将、侍大将→侍大将、部将と家老→武将、城主→大名（どの点でも段は下がらない）
export const TEGARA_LADDER = [
  { name: '雑兵', pt: 0, rank: 0 },
  { name: '足軽', pt: 30, rank: 2 },
  // 11/17 出世の釣り合い（docs/evidence_cloud_1118/rank_pace.md）：仕様 docs/rank_interlude_retry_spec_1108.md の「組頭は墨俣から・侍大将は姉川の後・武将は設楽原の後」と kaito 11/18「大名は豊臣編の途中」に、
  //   act bot の一戦の手柄の中央値（約35点）で届くよう点を上げた（前は 90・320・520・1200 で、侍大将の翌戦に武将・織田の28戦目で大名、のち三十余戦は動かなかった）
  { name: '足軽大将', pt: 200, rank: 3 },
  { name: '侍大将', pt: 450, rank: 4 },
  { name: '武将', pt: 830, rank: 4 },
  { name: '大名', pt: 1150, rank: 4, cap: 5 },   // cap：身分の上限（ceil）で比べる段。織田編の上限 4 では大名にしない（kaito 11/18「大名は豊臣編の途中」）。豊臣・徳川編の上限は 5
];
export const tegaraStep = (pt) => { let i = 0; while (i + 1 < TEGARA_LADDER.length && pt >= TEGARA_LADDER[i + 1].pt) i++; return i; };
export const tegaraTitle = (pt) => TEGARA_LADDER[tegaraStep(pt)].name;
// 前の保存（点を持たない）は、今の身分に当たる段の点から始める（位が下がって見えないように）
export function tegaraSeed(G) {
  if (G.tegara != null) return G.tegara;
  const i = TEGARA_LADDER.findIndex((l) => l.rank >= (G.rank || 0));
  return i <= 0 ? 0 : TEGARA_LADDER[i].pt;
}

const on = (rt) => rt && !rt.def.dojo && !rt.def.town && TEGARA_ON.has(rt.def.key);

// battle.js の onKill（自分が討った時）から
export function tegaraKill(rt, v) {
  if (!on(rt) || v.civ || v.isStruct || v.type === 'dummy') return;
  const t = rt.tracker.tegara || (rt.tracker.tegara = { zako: 0, named: 0, boss: false });
  const isBoss = rt.taisho?.b?.u === v || (v.type === 'busho' && v.name && BOSS[rt.def.key] && v.name.includes(BOSS[rt.def.key]));
  if (isBoss) t.boss = true;
  else if (v.type === 'busho' || (v.type === 'samurai' && v.name)) t.named++;
  else t.zako++;
}

// state.js の settle から。この戦の点を足し、位の前後を返す（手柄の点を使わない戦は null）
// 11/9 戦間の仕様（docs/rank_interlude_retry_spec_1108.md）：位の名はその戦で届く身分の上限（RANK_CEIL）を越えない。
//   前は手柄の点だけで上がり、桶狭間の後に「足軽大将」へ取り立てる場面が出るのに、組は 0 人のままだった
export const capStep = (ceil) => { let i = 0; while (i + 1 < TEGARA_LADDER.length && (TEGARA_LADDER[i + 1].cap ?? TEGARA_LADDER[i + 1].rank) <= Math.max(2, ceil)) i++; return i; };
export function tegaraSettle(G, tr, id, ceil = 99, prevCeil = ceil) {
  if (!TEGARA_ON.has(id)) return null;
  const t = tr.tegara || { zako: 0, named: 0, boss: false };
  const big = t.boss || tr.main === true ? 20 : 0;
  const pts = t.zako + t.named * 3 + big;
  const before = tegaraSeed(G);
  G.tegara = before + pts;
  // 一度でも戦に出た者は足軽から（state.js の ladderStep と同じ。前の足軽の保存を雑兵に下げない）。この戦の後は必ず足軽以上
  const fought = (G.history || []).some(Boolean) ? 1 : 0;
  const cap = capStep(ceil);
  // 前の戦の後に見せた位（G.tegaraShown）から一段ずつ。無ければ点から（前の保存）
  const s0 = Number.isInteger(G.tegaraShown) ? Math.max(fought, G.tegaraShown) : Math.min(capStep(prevCeil), cap, Math.max(fought, tegaraStep(before))), s1 = Math.max(1, s0, Math.min(cap, s0 + 1, tegaraStep(G.tegara)));   // s0 より下げない（前の保存で上限より上の位でも下がらない）   // 一つの戦で上がるのは一段まで（侍大将を飛ばして武将にしない）
  G.tegaraShown = s1;
  const next = TEGARA_LADDER[s1 + 1];
  return { zako: t.zako, named: t.named, big, pts, before, after: G.tegara, stepBefore: s0, stepAfter: s1,
    titleBefore: TEGARA_LADDER[s0].name, titleAfter: TEGARA_LADDER[s1].name, rank: TEGARA_LADDER[tegaraStep(G.tegara)].rank,
    from: TEGARA_LADDER[s1].pt, to: next ? next.pt : null };
}

// 戦の後の画面の一段：点の内訳（印と数）と、位の段（点の棒）。説明の字は出さない
// K1886 甲4・甲5・甲14（12/30 長の決め）：次の位は見せた位から数える・点が足りている時は分母を出さない・上がった時は位の姿の絵。?k1886r=0 で前
const K1886R = !/[?&]k1886r=0(&|$)/.test(globalThis.location?.search || '');
// K1886 甲4・甲5：「次の位」の決めはここ一か所（昇進の札・城下・ホーム・位の表が同じ物を呼ぶ。?k1886r=0 で前）
//   miseruStep＝次を数える元の位（見せた位。前は点の位との高い方）。tsugi＝次の位・あと何点・足りたか
export function miseruStep(G, ladder) {
  const l = Math.min(TEGARA_LADDER.length - 1, ladder);
  return K1886R ? l : Math.max(tegaraStep(tegaraSeed(G)), l);
}
export const tariru = (pts, to) => K1886R && to != null && pts >= to;
export function tsugi(step, pts) {
  const now = TEGARA_LADDER[step], nx = TEGARA_LADDER[step + 1] || null;
  return { now, nx, need: nx ? Math.max(0, nx.pt - pts) : 0, enough: !!nx && tariru(pts, nx.pt) };
}
const TG_PIC = [0, 0, 2, 3, 4, 5];
export function tegaraHtml(tg) {
  if (!tg) return '';
  const k = tg.to ? Math.max(0, Math.min(1, (tg.after - tg.from) / (tg.to - tg.from))) : 1;
  const k0 = tg.to && tg.stepBefore === tg.stepAfter ? Math.max(0, Math.min(1, (tg.before - tg.from) / (tg.to - tg.from))) : 0;
  const chip = (cls, n, p) => n ? `<span class="tg-c ${cls}"><i aria-hidden="true"></i>×${n}<small>+${p}</small></span>` : '';
  const steps = TEGARA_LADDER.map((l, i) => `<span class="tg-s${i < tg.stepAfter ? ' done' : ''}${i === tg.stepAfter ? ' now' : ''}${i > tg.stepBefore && i <= tg.stepAfter ? ' up' : ''}" title="${l.name}"></span>`).join('');
  return `<style>.tg{margin:8px 0;padding:8px 10px;border:1px solid rgba(var(--iro-kin-c,194,162,90),.5);border-radius:6px;background:rgba(var(--iro-sumi-c,20,18,15),.35)}
.tg-r{display:flex;flex-wrap:wrap;align-items:center;gap:10px;font-size:16px}
.tg-c{display:inline-flex;align-items:center;gap:4px}.tg-c small{font-size:12px;opacity:.8}
.tg-c i{display:inline-block;width:12px;height:12px;background:var(--iro-washi-3,#c9b48a);border-radius:50%}
.tg-c.n i{background:var(--iro-kin,#c2a25a);border-radius:2px;transform:rotate(45deg)}
.tg-c.b i{width:16px;height:16px;background:var(--iro-kin-2,#e8c04a);clip-path:polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)}
.tg-p{margin-left:auto;font-size:22px;font-weight:700;color:var(--iro-kin-2,#f0d890)}
.tg-l{display:flex;align-items:center;gap:8px;margin-top:8px}
.tg-l b{font-size:18px;white-space:nowrap}.tg-l b.up{color:var(--iro-kin-2,#f0d890)}
.tg-bar{flex:1;height:8px;border-radius:4px;background:rgba(var(--iro-washi-0-c,255,255,255),.12);overflow:hidden;position:relative}
.tg-bar i{position:absolute;left:0;top:0;bottom:0;background:var(--iro-kin,#c2a25a)}.tg-bar i.old{background:var(--iro-kin-4,#8a7650)}
.tg-st{display:flex;gap:4px;margin-top:6px}.tg-s{width:14px;height:6px;border-radius:2px;background:rgba(var(--iro-washi-0-c,255,255,255),.15)}
.tg-s.done{background:var(--iro-kin-4,#8a7650)}.tg-s.now{background:var(--iro-kin,#c2a25a)}.tg-s.up{background:var(--iro-kin-2,#f0d890);box-shadow:0 0 4px var(--iro-kin-2,#f0d890)}</style>
<div class="tg" role="group" aria-label="手柄 ${tg.pts}点 ${tg.titleAfter}">
<div class="tg-r">${chip('z', tg.zako, tg.zako)}${chip('n', tg.named, tg.named * 3)}${tg.big ? chip('b', 1, tg.big) : ''}<span class="tg-p">+${tg.pts}</span></div>
<div class="tg-l">${tg.stepAfter > tg.stepBefore ? `<b>${tg.titleBefore}</b><span aria-hidden="true">→</span><b class="up">${tg.titleAfter}</b>` : `<b>${tg.titleAfter}</b>`}
<span class="tg-bar"><i style="width:${(k * 100).toFixed(1)}%"></i><i class="old" style="width:${(k0 * 100).toFixed(1)}%"></i></span><small>${tg.after}${tg.to && !tariru(tg.after, tg.to) ? `／${tg.to}` : ''}</small></div>
<div class="tg-st">${steps}</div>${K1886R && tg.stepAfter > tg.stepBefore ? `<img alt="" decoding="async" src="${new URL(`../assets/home/k1449_me${TG_PIC[tg.stepAfter] ?? 0}.webp`, import.meta.url).href}" onerror="this.remove()" style="display:block;margin:6px auto 0;height:150px;max-width:100%;object-fit:contain">` : ''}</div>`;
}
