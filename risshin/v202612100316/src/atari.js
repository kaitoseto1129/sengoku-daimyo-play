// ======================================================================
// 当たり（renraku 12/09 kaito「誰々が誰と戦うとかあるよね　それも全戦でちゃんとカバーして。例えば黒田と細川は石田隊、福島と宇喜多がちゃんと戦ってるとか」）
//   戦ごとの「誰が誰とぶつかったか」（史料・布陣図。docs/fujin/<戦>.md の「当たり」の段）を表 ATARI に持ち、全戦共通で
//   ① 斬り合いに出た組（号令 attack）は、表の相手の組が 140m 内にいれば、その組の兵を的（g.focus）にして寄る（ほかの備へ流れない・真ん中で混ざらない）
//   ② 遠い持ち場で構える組（fujin_leash.js の留め）は、表の相手の組の方へ構える（atariFoeNear）
//   目の前 3.5m の敵には今まで通り応戦する（army_think の focus の決まり）。筋書きが的を指した組・自分の組・退く組は触らない。
//   表の無い戦は何もしない。兵の数・強さは変えない。止める：?atari=0（全戦の前）
// ======================================================================
export const ATARI_ON = typeof location === 'undefined' || !/[?&]atari=0(&|$)/.test(location.search);

// 一行＝[東（または攻め手）の名の型, 西（または守り手）の名の型]。組の名・布陣の表の行の名・列の名で照らす。両向き（西の組は東の組を相手に取る）
export const ATARI = {
  // 関ヶ原（関原軍記大成・布陣図。docs/fujin/k06_sekigahara.md「当たり」）
  k06_sekigahara: [
    [/黒田|細川|加藤|竹中|田中|生駒/, /石田|島左近|蒲生|織田信高/],
    [/福島|可児/, /宇喜多|明石/],
    [/井伊|松平/, /宇喜多|明石|島津/],
    [/本多/, /島津|宇喜多/],
    [/藤堂|京極/, /大谷|平塚|戸田|木下/],
    [/寺沢|織田長益|織田有楽|古田|筒井/, /小西/],
    [/小早川|脇坂|朽木|小川|赤座|松尾山/, /大谷|平塚|戸田|木下/],
    [/浅野|池田|山内|有馬/, /毛利|吉川|長宗我部|長束|安国寺/],
  ],
  // 姉川（信長公記 巻三：東の野村＝織田と浅井、西の三田村＝徳川と朝倉の二正面。稲葉・氏家・安藤は浅井の横を突く。docs/fujin/anegawa.md「当たり」）
  anegawa: [
    [/坂井|池田|柴田|森|佐久間|木下|滝川|信長|織田の|織田 /, /浅井|磯野|阿閉|新庄|遠藤|長政/],
    [/稲葉|氏家|安藤/, /浅井|磯野|阿閉|新庄|遠藤|長政/],
    [/徳川|酒井|本多|石川|榊原|家康|丹羽/, /朝倉|前波|景健/],
  ],
  // 山崎（太閤記・通説：山崎の町の前で高山・中川と斎藤・阿閉・伊勢、淀川沿いで池田・加藤と津田、天王山で秀長・黒田と松田・並河。docs/fujin/t01_yamazaki.md「当たり」）
  t01_yamazaki: [
    [/高山|中川|堀秀政/, /斎藤|阿閉|伊勢|御牧/],
    [/池田|加藤/, /津田/],
    [/秀長|黒田/, /松田|並河/],
  ],
  // 賤ヶ岳（太閤記・通説：大岩山で中川と佐久間盛政、賤ヶ岳で桑山・丹羽と佐久間、秀吉の追い討ちは佐久間・拝郷・柴田の殿の毛受へ。docs/fujin/t02_shizugatake.md「当たり」）
  t02_shizugatake: [
    [/中川/, /佐久間|拝郷/],
    [/桑山|丹羽/, /佐久間|拝郷/],
    [/羽柴|秀吉/, /佐久間|拝郷|柴田|毛受/],
  ],
  // 長久手（長久手合戦記・通説：白山林で水野・丹羽・大須賀・榊原が三好信吉を突き、檜ヶ根で堀秀政が大須賀・榊原を返す。
  //   長久手の本戦は井伊直政の赤備えと森長可、家康・信雄の旗本と池田恒興・元助。docs/fujin/t03b_nagakute.md「当たり」）
  t03b_nagakute: [
    [/水野|丹羽|大須賀|榊原/, /三好|信吉/],
    [/大須賀|榊原/, /堀/],
    [/井伊|本多/, /森/],
    [/徳川|家康|信雄|永井/, /池田/],
  ],
  // 戸次川（豊薩軍記・長元記：仙石が渡って伊集院の先手を追い、伏せの新納と鈴木、家久の本隊が長宗我部信親と十河存保（讃岐勢）を囲む。
  //   戸次統常（大友）も渡って家久・豊久に討たれる。
  //   島津豊久の伏せと家久の本隊は元親・仙石の旗本へ。docs/fujin/t06_hetsugi.md「当たり」）
  t06_hetsugi: [
    [/仙石/, /伊集院|家久/],
    [/長宗我部信親|十河|讃岐/, /新納|鈴木|家久/],
    [/長宗我部元親/, /豊久|家久/],
    [/戸次|大友/, /伊集院|島津の鉄砲|家久|豊久/],
  ],
  // 道明寺（大坂御陣覚書・通説：小松山の後藤又兵衛を水野・本多・松平忠明・伊達（片倉・奥田・松倉）が囲む。
  //   遅れて来た薄田は誉田で水野・本多へ、真田・明石・毛利は誉田で伊達・片倉と当たる。docs/fujin/domyoji.md・k13_domyoji.md「当たり」）
  domyoji: [
    [/後藤|山田|古沢|山川/, /水野|本多|松平忠明|片倉|伊達|奥田|松倉/],
    [/薄田/, /水野|本多|松平忠明/],
    [/真田|明石|毛利/, /片倉|伊達|松平忠輝/],
  ],
  // 天王寺・岡山（大坂御陣覚書・通説：天王寺口は毛利勝永が一の列の本多忠朝・秋田・浅野長重・真田信吉と三の列の小笠原・榊原・諏訪・保科を破り、
  //   越前の松平忠直は毛利と真田の間へ出て両方と当たり、真田信繁は越前を抜けて家康の本陣へ。篠山の東の御宿政友は越前勢・岡山口の一の列と当たる。明石全登は西の端を下って伊達・松平忠輝・水野の手と当たる。
  //   岡山口は大野治房が前田・本多康紀・片桐の一の列を押し、井伊・藤堂・細川の二の列と七手組が当たり、秀忠の旗本まで迫る。docs/fujin/k15_tennoji_okayama.md「当たり」）
  //   真田信吉（徳川方）と真田の組は同じ字を持つが、味方同士は相手に取らない（atariIsFoe の team）。
  k15_tennoji_okayama: [
    [/本多忠朝|秋田|浅野長重|真田信吉|小笠原|榊原|諏訪|保科|手勢|徳川の新手|松平忠直|越前/, /毛利|木村宗明|後藤の残兵|浅井井頼/],
    [/松平忠直|越前|西尾/, /真田|大谷吉治|御宿/],
    [/大御所|家康|旗本の二の備|徳川頼宣|本陣の脇/, /真田/],
    [/伊達|片倉|松平忠輝|越後|水野|本多忠政|浅野長晟/, /明石/],
    [/前田|本多康紀|片桐/, /大野治房|新宮|御宿/],
    [/井伊|藤堂|細川/, /大野治房|七手組|速水|青木/],
    [/秀忠/, /大野治房/],
  ],
  // 長篠・設楽原（信長公記 巻八・通説：北の丸山で佐久間と馬場、大宮前で柴田・羽柴・丹羽・滝川の柵と真田兄弟・土屋、
  //   柳田前で柵の内の鉄砲（佐々・前田・野々村・福富・塙）と内藤・原・甘利・小幡・逍遥軒、南の竹広で徳川（大久保・本多・榊原）と山県・典厩。docs/fujin/shitaragahara.md「当たり」）
  shitaragahara: [
    [/佐久間|丸山/, /馬場|一条|穴山/],
    [/柴田|羽柴|丹羽|滝川|槍組|信忠/, /真田|土屋|馬場/],
    [/佐々|前田|野々村|福富|塙|鉄砲|滝川/, /内藤|原昌胤|甘利|小幡|武田信廉|逍遥軒|米倉|三枝/],
    [/大久保|本多|榊原|家康|松平信康/, /山県|三科|広瀬|武田信豊|典厩|小幡/],
  ],
  // 真田丸（大坂御陣覚書・通説：前田の先手（山崎長徳・本多政重）が篠山と真田丸へ、井伊・松平忠直は八丁目口と真田丸の西、
  //   藤堂・伊達は谷町口の木村・長宗我部・後藤の前。docs/fujin/k11_sanadamaru.md「当たり」）
  k11_sanadamaru: [
    [/前田|山崎|本多政重|竹束/, /真田|伊木|大助|篠山|塀の内|小櫓|二の構え|西の土塁/],
    [/井伊|松平忠直|越前|寺沢|松倉/, /真田|長宗我部|木村|後藤|西の土塁/],
    [/藤堂|伊達/, /明石|後藤|木村|長宗我部/],
  ],
  // 稲葉山（信長公記 首巻・持ち場は推定：木下・蜂須賀は西の裏道から二の丸・本丸の龍興へ、柴田・丹羽・滝川は大手の日根野、
  //   森・坂井は大手と東の尾根、池田は東の尾根の長井、三人衆は西の裏道と腰曲輪、佐久間と町を抜ける大手・裏手の手は町の番。docs/fujin/inabayama.md「当たり」）
  inabayama: [
    [/木下|藤吉郎|蜂須賀/, /西の裏道|龍興|本丸の旗本|近習|二の丸/],
    [/柴田|丹羽|織田の槍組|滝川/, /日根野|大手|入口曲輪|七曲り/],
    [/森可成|坂井/, /日根野|大手|長井/],
    [/池田/, /長井|東の尾根/],
    [/稲葉|氏家|安藤|美濃三人衆|西美濃/, /西の裏道|腰曲輪|二の丸/],
    [/佐久間|柴田|丹羽|木下|藤吉郎/, /町の番|通りを守る/],   // 初めの日の井口の町の放火は大手・裏手の手も町の番と当たる
  ],
};
ATARI.k13_domyoji = ATARI.domyoji;
ATARI.d11_shitaragahara = ATARI.shitaragahara;
ATARI.sanadamaru = ATARI.k11_sanadamaru;

const tableOf = (rt) => { const id = rt.def && (rt.def.key || rt.def.id); return id && ATARI[id] || null; };
const textOf = (g) => { if (g._atTx === undefined) { const r = g._fjR; g._atTx = [g.name, r && r.name, r && r.row, r && r.lead].filter(Boolean).join(' '); } return g._atTx; };
// その組の相手の型の並び（無ければ null）。組ごとに一度だけ作る
export function atariFoes(rt, g) {
  if (g._atFo !== undefined && g._atFoT === rt) return g._atFo;
  const T = tableOf(rt); let out = null;
  if (T) { const tx = textOf(g); for (const [a, b] of T) { if (a.test(tx)) (out ||= []).push(b); else if (b.test(tx)) (out ||= []).push(a); } }
  g._atFo = out; g._atFoT = rt;
  return out;
}
export const atariIsFoe = (rt, g, o) => { const L = atariFoes(rt, g); if (!L || !o || o.team === g.team) return false; const tx = textOf(o); return L.some((re) => re.test(tx)); };

const live = (g) => g && g.units && !g.routed && !g.civ && g.team !== undefined && g.team <= 1 && g.count > 0;
function centerOf(g) {
  let x = 0, z = 0, n = 0; for (const u of g.units) if (u.alive && !u.gone && !u.fleeing) { x += u.pos.x; z += u.pos.z; n++; }
  return n > 1 ? { x: x / n, z: z / n, n } : null;
}
// 点 h から R m 内で一番近い、g の表の相手の組（{ g, c, d }）
export function atariFoeNear(rt, g, h, R) {
  if (!ATARI_ON || !atariFoes(rt, g)) return null;
  let best = null, bd = R;
  for (const o of rt.army.groups) {
    if (!live(o) || o.team === g.team || !atariIsFoe(rt, g, o)) continue;
    const c = centerOf(o); if (!c) continue;
    const d = Math.hypot(c.x - h.x, c.z - h.z); if (d < bd) { bd = d; best = { g: o, c, d }; }
  }
  return best;
}

const R_SEEK = 140;
export function atariTick(rt, dt) {
  if (!ATARI_ON || !tableOf(rt)) return;
  const F = rt.flags;
  if ((F._atT = (F._atT || 0) - dt) > 0) return;
  F._atT = 1;
  for (const g of rt.army.groups) {
    if (!live(g) || g.isPlayerSquad || g.noAI || g.scriptWatch || g.focusOnly) continue;
    if (g.focus && g.focus !== g._atU) continue;   // 筋書きが的を指した組は触らない
    const mine = g.focus && g.focus === g._atU;
    if (g.order !== 'attack' || g.marching || !atariFoes(rt, g)) { if (mine) { g.focus = null; g._atU = null; } continue; }
    const c = centerOf(g); if (!c) continue;
    const f = atariFoeNear(rt, g, c, R_SEEK);
    if (!f) { if (mine) { g.focus = null; g._atU = null; } continue; }
    // 的：相手の組の兵のうち、こちらの組の真ん中に一番近い者（一秒ごとに選び直す）
    let tu = null, td = Infinity;
    for (const u of f.g.units) { if (!u.alive || u.gone || u.fleeing || u.noTarget || u.opened) continue; const d = Math.hypot(u.pos.x - c.x, u.pos.z - c.z); if (d < td) { td = d; tu = u; } }
    if (!tu) continue;
    g.focus = g._atU = tu;
  }
}
