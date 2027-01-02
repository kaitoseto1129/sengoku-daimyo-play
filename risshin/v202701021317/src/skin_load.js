// 肌の絵（若い・中年・老い の三枚）を一枚ずつ読む（12/31 iMac JPjoy・連絡帳 12/31 22:56）。
//   前は Promise.all で三枚を一度に待ったので、一枚の読み損ね（携帯の電波・置き場の欠け）で骨の入った人の支度が丸ごと止まり、
//   具足の無い素体が戦じゅう出た。一枚ずつ一度だけ読み直し、それでも駄目なら読めた隣の肌を代わりに使う。三枚とも駄目な時だけ前と同じく止める。?k1231hada=0 で前
const OFF = typeof location !== 'undefined' && /[?&]k1231hada=0(&|$)/.test(location.search);
const WAIT = 600;   // 読み直すまでの間（ミリ秒）。三枚とも読めた時は一度も待たない
export async function loadSkins(load, urls, { off = OFF, wait = WAIT } = {}) {
  if (off) return Promise.all(urls.map((u) => load(u)));
  let last = null;
  const got = await Promise.all(urls.map((u) => load(u)
    .catch(() => new Promise((r) => setTimeout(r, wait)).then(() => load(u)))
    .catch((e) => { last = e; return null; })));
  if (!got.some(Boolean)) throw last || new Error('肌の絵が一枚も読めない');
  if (last) console.warn('肌の絵が一部読めず、読めた肌で代えました', urls.filter((_, i) => !got[i]));
  // 年の近い肌から：若い→中年→老い、中年→老い→若い、老い→中年→若い
  return got.map((t, i) => t || [i + 1, i - 1, i + 2, i - 2].map((k) => got[k]).find(Boolean));
}
