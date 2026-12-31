// K1862（aimi 12/30「たたかいの画面、文字が多すぎて見づらい。シンプルかつ必須な情報は入れて。ここを押してみる、を追加してシンプルに」）：
//   出陣前の札でいつも見えるのは 戦の名・動画・目当て一つ・家紋と兵の数・［戦いを始める］。ほかは［くわしく］で今の札を開く。?k1862=0 で前
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// 目当ての一行は任務の表の字から選ぶ（作らない・18字まで）。並びの後ろから見て、最初の「討つ・守る」の段（aimi：最後に果たす物）。退く段は目当てにしない。
//   敵の総大将の名がある時はその名から切り出す。討つ・守るの段が無い戦は、後ろの言い切りの段
const ACT = /(討|守|止め|防|凌|しのぐ|破|崩|落|攻|抜|奪|返|突破|倒|斬)/;
export function goalLine(steps, foe) {
  let other = '';
  for (let i = (steps || []).length - 1; i >= 0; i--) {
    const all = String(steps[i]).replace(/。$/, '');   // 一文が 18 字以内の段は切らない（「味方と守れ」のような切れ端を出さない）
    if (!(foe && all.includes(foe)) && all.length <= 18 && ACT.test(all) && /([うくぐすつぬぶむるよれえせめげべね]|討て|立て)$/.test(all) && !/(退く|戻る|退け|引き上げ(る|よ)?|帰る)$/.test(all)) return all;
    const cl = String(steps[i]).split(/[、。]/).filter(Boolean);
    for (let j = cl.length - 1; j >= 0; j--) {
      const c = cl[j];
      if (/(退く|戻る|退け|引き上げ(る|よ)?|帰る)$/.test(c)) continue;
      const k = foe ? c.indexOf(foe) : -1;
      let s = k >= 0 ? c.slice(k) : c;
      for (const sep of ['から', 'で', 'へ']) { if (s.length <= 18) break; const at = s.indexOf(sep); if (at >= 0 && s.length - at - sep.length >= 5) s = s.slice(at + sep.length); }
      if (s.length > 18 || s.length < 4 || !/([うくぐすつぬぶむるよれえせめげべね]|討て|立て)$/.test(s)) continue;   // 言い切りの形だけ
      if (ACT.test(s)) return s;
      other ||= s;
    }
  }
  return other;
}
// 兵の資料（battle_detail_data.js）の無い戦は、戦の中の上の棒と同じ数（各 b_*.js の force() の始めの値と sides の家紋）。木ノ芽峠と試しの戦は数が無いので空
const FORCE = {
  domyoji: [23000, 12000, 'tokugawa', 'toyotomi'], hiei_mtn: [30000, 4000, 'oda', 'hikyaku'], nagashinojo: [500, 15000, 'okudaira', 'takeda'],
  sanadamaru: [30000, 5000, 'tokugawa', 'sanada'], sekigahara: [78000, 84000, 'tokugawa', 'ishida'], sune: [500, 15000, 'okudaira', 'takeda'],
  k16_secret: [87420, 143650, 'maru', 'tokugawa'], suwahara: [10000, 1000, 'tokugawa', 'takeda'], takato_siege: [30000, 3000, 'oda', 'takeda'], tobinosu: [4000, 1000, 'katabami', 'takeda'],
};
// 兵の数は数だけ（家や城兵などの言葉と括弧は［くわしく］で見られる）。数の無い物は元の字
export const countOnly = (c) => { const n = String(c || '').replace(/（.*?）/g, '').match(/[0-9][0-9,]*(〜[0-9][0-9,]*)?/g); return n ? n.join('＋') : String(c || ''); };

export async function fill62(card, id, steps) {
  const g = card.querySelector('.k62g'), v = card.querySelector('.k62v'); if (!g || !v) return;
  const [{ detailOf }, { versusHtml, monImg }] = await Promise.all([import('./battle_detail.js'), import('./battle_mon.js')]);
  const d = await detailOf(id); if (!card.isConnected) return;
  g.textContent = goalLine(steps, d?.s?.[1]?.k);
  // 三行に折れる時は、二行に収まるまで字を戻す（下限 18px）。文節で切ると三行になる時は字の並びで切る
  g.style.removeProperty('font-size'); g.style.wordBreak = '';
  const lines = () => g.getBoundingClientRect().height / parseFloat(getComputedStyle(g).lineHeight);
  for (let z = parseFloat(getComputedStyle(g).fontSize); lines() > 2.5 && z > 18; ) g.style.setProperty('font-size', `${--z}px`, 'important');
  if (lines() > 2.5) g.style.wordBreak = 'normal';
  const f = d?.s?.some((x) => /[0-9]/.test(x.c)) ? null : FORCE[id];   // 資料に数の無い戦も戦の中の数
  // 紋の絵の無い家は、前の札と同じく家の名の小さな札
  const mons = f ? [monImg(f[2]), monImg(f[3])] : versusHtml(id).match(/<img[^>]*>|<b>[^<]*<\/b>/g) || [];
  const num = d?.s && !f ? d.s.map((x) => countOnly(x.c)) : f ? [f[0], f[1]].map((n) => n.toLocaleString('en-US')) : ['', ''];
  if (mons.length === 2 || num[0]) v.innerHTML = [0, 1].map((k) => `<span class="k62s">${(mons[k] || '').replace(/^<b>/, '<i>').replace(/<\/b>$/, '</i>')}<b>${esc(num[k])}</b></span>`).join('<em>対</em>');
}
