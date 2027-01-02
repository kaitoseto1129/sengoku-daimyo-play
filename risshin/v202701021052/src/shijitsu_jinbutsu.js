// 武将の名簿の生年の足し（司令塔 12/30・K1977 の続き「全戦の武将を史実と照らす」）。紙：docs/specs/shijitsu/<戦>.md の「人物」の節
// ?jinbutsu=1 の時だけ、名簿（bushou_roster.js の ROSTER）で生年が空（null）の人に足す（既定は切）。在る生年は書き換えない。
// 顔の年（kao_nenrei.js の nenreiAge・?kaonen=1）はこの生年で「その戦の年 − 生年」を出すので、空のままだと 32 歳の顔になる。
// 出所：a＝武将の表（generals_data.js の BUSHO。「戦国大名」の通説の生年）　b＝通説（『国史大辞典』・各自治体の人物紹介で多く見る年。説が割れる人は入れない）
export const JINBUTSU_ON = (() => { try { return typeof location !== 'undefined' && /[?&]jinbutsu=1(&|$)/.test(location.search); } catch (e) { return false; } })();

export const SHIJITSU_BORN = {
  // b：通説
  宮部継潤: [1528, 'b'], 井伊直盛: [1526, 'b'], 夏目吉信: [1518, 'b'], 本多忠真: [1531, 'b'], 土屋昌次: [1544, 'b'],
  塙団右衛門: [1567, 'b'], 村上元吉: [1553, 'b'], 間宮康俊: [1518, 'b'],
  斎藤利治: [1541, 'b'],   // 天文十年頃（道三の末子。確定ではない）
};
// 同じ名の別人：[この年から, 生年]。島津家久は義久の弟（1547〜1587）と、のちの島津家久（忠恒・1576 生まれ。1602 年に家督）
const HOMONYM = { 島津家久: [[1588, 1576]] };
const homonym = (name, y) => { for (const [from, b] of HOMONYM[name] || []) if (y && y >= from) return b; return null; };

// 名簿に無い武将（ほかの編）の生年：武将の表（BUSHO）→ K703 の表 → 通説の足し。顔の年（kao_nenrei.js）が使う。旗が切なら null
let BUSHO_ = null, K703_ = null;
export function setBornTables(BUSHO, K703_ROWS) { BUSHO_ = BUSHO; K703_ = K703_ROWS ? Object.fromEntries(K703_ROWS.map((r) => [r[1], r[8]])) : null; }
export function bornAny(name, roster, y = 0) {
  if (!JINBUTSU_ON || !name) return null;
  return homonym(name, y) || roster?.born || BUSHO_?.[name]?.[1] || K703_?.[name] || SHIJITSU_BORN[name]?.[0] || null;
}

// 名簿の一人に生年を足す（空の時だけ）。武将の表（BUSHO）は呼ぶ側から渡す（読み込みの輪を作らない）
export function fillBorn(p, BUSHO) {
  if (!JINBUTSU_ON || !p || p.born) return false;
  const s = SHIJITSU_BORN[p.name]?.[0] ?? BUSHO?.[p.name]?.[1];
  if (!s) return false;
  p.born = s; p.bornSrc = SHIJITSU_BORN[p.name] ? 'b' : 'a';
  return true;
}

// 12/31 伊達編・島津編の照らし（docs/specs/shijitsu/<戦>.md の「違い」）。?jinbutsu=1 の時だけ（既定は切＝前の字）
// 名の誤り（その名はどの戦でも誤り）：須賀川城（1589）の城兵の頭「二階堂行親」は天正十七年の須賀川の二階堂家に見当たらず、守りは家老の須田盛秀（須賀川市の解説・『伊達治家記録』）
export const SHIJITSU_NAME = { 二階堂行親: '須田盛秀' };
export const jinName = (n) => (JINBUTSU_ON && SHIJITSU_NAME[n]) || n;
// 戦の定義の字の日付の誤り：[戦, 前, 後]。岩剣城は九月十二〜十三日に上陸して囲み、十月二〜三日に落ちた（姶良市・鹿児島の解説）
// 郡山合戦（e04）は連合 約四千・伊達 約六百（戦国ヒストリー・郡山城の比定地の解説・郡山城の項の三つで揃う）。台詞の「敵は三万」も四千に
const SHIJITSU_TEXT = [['s09_iwatsurugi', '天文二十三年（1554）八月', '天文二十三年（1554）九月'], ['e04_koriyama', '殿、敵は三万。', '殿、敵は四千。']];
// 右上の両軍の人数の元（S.force の a・b だけ。損害の割合 la・lb はそのまま）
const SHIJITSU_FORCE = { e04_koriyama: { a: 600, b: 4000 } };
// 字は日付・語り・段の台詞（say）の中の文字列だけ。関数の中の字（見出しの banner など）は触らない
function repl(v, a, b, d = 0) {
  if (typeof v === 'string') return v.split(a).join(b);
  if (d > 6 || !v || typeof v !== 'object') return v;
  if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) v[i] = repl(v[i], a, b, d + 1); return v; }
  for (const k of Object.keys(v)) if (typeof v[k] !== 'function') v[k] = repl(v[k], a, b, d + 1);
  return v;
}
export function shijitsuDef(S) {
  if (!JINBUTSU_ON || !S) return S;
  for (const [id, a, b] of SHIJITSU_TEXT) if (S.id === id) {
    for (const k of ['date', 'history', 'intro']) if (typeof S[k] === 'string') S[k] = S[k].split(a).join(b);
    for (const st of S.steps || []) if (st && st.say) st.say = repl(st.say, a, b);
  }
  if (SHIJITSU_FORCE[S.id] && S.force) S.force = { ...S.force, ...SHIJITSU_FORCE[S.id] };
  return S;
}
// 城下の時（townWhen）：小浜・宮森（e02）は輝宗の最期（粟之巣・十月八日）の後の戦で、戦の語りも十月。岩剣城は九月
const SHIJITSU_WHEN = { e02_kobama: '天正十三年　十月', s09_iwatsurugi: '天文二十三年　九月' };
export const jinWhen = (b) => (JINBUTSU_ON && b && SHIJITSU_WHEN[b.id]) || b?.townWhen;
