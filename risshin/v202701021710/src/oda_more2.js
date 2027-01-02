// K674（11/26 Sanae・一戦10任務）：織田家編の後半（設楽原〜本能寺）に、勝った後の史実の続きの段を足す。oda_more.js と同じ仕組み（tokugawa_more.js の moreSteps）。
//   字は任務の一行と台詞だけ。表の字は「日本語|English」。fight = [題, 副題, 任務, 敵の名, [誰, 台詞], [遅れて来る誰, 台詞, 敵の名], 兵の数[侍,足軽,鉄砲,弓], 向き]
import { born as sgRoadBorn, NARABI as SG_NARABI, remake as sgRemake } from './shigisan/tsuzuki.js';
import { MORE as M0 } from './tokugawa_more.js';
import { moreSteps, S, A, G, B } from './tokugawa_more.js';
import { seenSpot } from './spawn_sight.js';
const K1211_TD_OFF = typeof location !== 'undefined' && /[?&]k1211td=0(&|$)/.test(location.search);
const sp = (s) => s.split('|');
export function mkSpec(faction, items, lim) {   // lim：段の上限の秒（無ければ共通の百秒）
  const rows = [], en = [];
  const add = (s) => { const [j, e] = sp(s); en.push([j, e]); return j; };
  for (const it of items) {
    if (it.r) { rows.push({ rest: [[it.r[0], add(it.r[1])]] }); continue; }
    const [t, s, o, foe, say, lat, n, dir] = it.f;
    const mkL = (k) => [S(k[0] || 0), A(k[1] || 0), G(k[2] || 0), B(k[3] || 0)].filter((q) => q.n > 0);
    rows.push({ fight: { title: add(t), sub: add(s), obj: add(o), say: [[say[0], add(say[1])]], ...(lim ? { limit: lim } : {}),
      foes: [{ name: add(foe), list: mkL(n), ...(dir ? { dir } : {}) }],
      later: [{ t: 30, ...(it.clear ? { whenClear: true } : {}), ...(it.waitFew != null ? { waitFew: it.waitFew, waitMax: it.waitMax } : {}), say: [lat[0], add(lat[1])], foes: [{ name: add(lat[2]), list: mkL([0, Math.max(6, n[1] - 2), 0, 0]), dir: (dir || 0) + 0.7 }] }] } });
  }
  return { faction, flag: faction, rows, en };
}
// 田野の続きの段の出所：屋敷・柵の塀の向こうや歩けない所に出ると、寄せが塀に止まって来ない（11/28 act bot ★★★17回）。
//   向きを左右へ振り、距離 34〜58m で「歩ける・本人との間に塀や柵が無い」所を選ぶ。無ければ元の foeFrom と同じ 40m 先
const K1213TR_OFF = /[?&]k1213tr=0(&|$)/.test(globalThis.location?.search || '');
const K0102TE_OFF = /[?&]k0102te=0(&|$)/.test(globalThis.location?.search || '');
function fineWay(W, P, q) {
  const n = Math.max(2, Math.ceil(Math.hypot(q.x - P.x, q.z - P.z) / 2));
  for (let i = 1; i < n; i++) { const x = P.x + (q.x - P.x) * i / n, z = P.z + (q.z - P.z) * i / n;
    if (W.walkable?.(x, z) === false || (W.waterDepthAt?.(x, z) || 0) > 0.3) return false; }
  return true;
}
const K1213TF_OFF = /[?&]k1213tf=0(&|$)/.test(globalThis.location?.search || '');
function tanoFrom(rt, P, d, rs = [44, 36, 52, 58, 34], unseen = false, fine = false) {   // fine：本人との間を二m 置きに見る（田野だけ）   // rs：試す距離の順（雑賀は近い順）・unseen：画面に見えている所は選ばず、無ければ null
  const A = rt.army, W = rt.world;
  for (const da of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.75, -1.75, 2.1, -2.1, 2.6, -2.6, Math.PI]) {
    for (const r of rs) {
      const q = { x: P.x + Math.sin(d + da) * r, z: P.z + Math.cos(d + da) * r };
      if (W?.walkable && W.walkable(q.x, q.z) === false) continue;
      if ((W?.waterDepthAt?.(q.x, q.z) || 0) > 0.3) continue;
      if (W?.slopeTan && W.slopeTan(q.x, q.z) > 0.7) continue;
      if (A?.wallBetween && A.wallBetween(P, -1, q)) continue;
      // 11/28 クラウド 田野の持ち主：川岸の秋山勢が (136,35) に出て、本人 (100,35) との間の急な岸で二十秒止まった（act bot ★★12回）→ 間も歩けて段差の小さい所だけ
      if (W?.heightAt && Math.abs(W.heightAt(q.x, q.z) - W.heightAt(P.x, P.z)) > 5) continue;
      if (W && !pathOk(W, P, q.x, q.z)) continue;
      // 12/13 01:15 UTC クラウド 田野の持ち主（act bot --mobile 0104 ★★四回：後の寄せ『川向こうの鉄砲組』が (72,31) の川向こうに湧き、行き先 (100,0) へ二十秒動かず）
      //   ＝pathOk は四分の一ごと（十m 余り置き）で、日川の細い流れと岸の切岸をまたいでいた→田野だけ二m 置きに歩けるか・深い水かを見る（?k1213tr=0 で前）
      if (fine && W && !K1213TR_OFF && !fineWay(W, P, q)) continue;
      // 01/02 15:40 UTC クラウド 田野の持ち主（act bot 1232-2・1247-2・1323 二本・1328 の五本：庭の近習の段の『崖の弓衆』『庭の近習』が屋敷の東の縁の外 (145〜173, -18〜42) に立ち、
      //   本人は西の口 (109,0) で五十〜百秒待った。東の縁は柵の外の歩けない斜面の際で、口は西の一つ）→ 田野（fine）だけ東の縁より東（x>142）を出所に選ばない（?k0102te=0 で前・docs/specs/tano_0102te.md）
      if (fine && !K0102TE_OFF && q.x > 142) continue;
      if (unseen && seenSpot(rt, q.x, q.z, 8)) continue;
      return q;
    }
  }
  if (unseen) return null;
  if (fine && !K0102TE_OFF) return { x: Math.min(140, P.x + Math.sin(d) * 40), z: P.z + Math.cos(d) * 40 };
  return { x: P.x + Math.sin(d) * 40, z: P.z + Math.cos(d) * 40 };
}
const K1226TC = !/[?&]k1226tc=0(&|$)/.test(globalThis.location?.search || '');
const MORE2 = {
  // 設楽原（1575/5/21）：武田の総崩れの後、内藤・土屋・馬場の備が勝頼の退きを支え、鳶ヶ巣山の陣も落ちた
  shitaragahara: mkSpec('takeda', [
    // 12/05 クラウド 設楽原の持ち主：本戦で討死した内藤昌豊（殿）と土屋昌次（破れ目）が、続きの段でまた名乗って出ていた（死者が生き返る）。
    //   その二段（川筋の殿・丸山の殿）を外す。act bot --mobile 853秒のうち続きの段が約二百十秒→一戦を4〜7分へ近づける
    // 12/05 17:50 NY クラウド matomo（K340）：この台詞の時に内藤・土屋がまだ生きていて、後から「土屋昌次 討ち死に」「内藤昌豊 討ち死に」が出た（描いた act bot 422秒・描かず 内死502）→ 名を言わない
    { r: ['織田信忠', '武田が崩れた。だが砦と街道に、まだ武田勢が残るぞ|The Takeda line has broken, but Takeda men still hold the forts and the road.'] },
    // 12/26 18:55 UTC クラウド 設楽原の持ち主（act bot --mobile 1842 の 794秒 倒れ・hf 875秒・s3 1730 の 822秒も同じ段）：落人の十三人が残る内に
    //   十四秒目（下の k1211sh の later[0].t）に『砦の殿』八人が重ねて湧き、本人の三m に十四人・十二m 後ろから鉄砲で、三十秒に命 110→0。落人は「道を開け」と逃げる者で、
    //   河窪の郎党の殿は落人が抜けた後に続いた＝殿は落人を三人まで崩した後に寄せる（waitFew 3・待つのは十二秒まで＝遅くとも二十六秒目・b_depth.js 佐和山と同じ。
    //   崩し切れば刻を待たずに出す whenClear も）。数・強さは同じ。?k1226tc=0 で前
    { ...(K1226TC ? { clear: true, waitFew: 3, waitMax: 12 } : {}), f: ['鳶ヶ巣山の落人|Tobigasuyama fugitives', '長篠城を囲んだ武田の砦が崩れる|The Takeda forts around Nagashino fall', '鳶ヶ巣山から落ちる武田方を止めよ|Stop the Takeda men fleeing Tobigasuyama',
      '砦の落人|Fort fugitives', ['河窪信実の郎党', '砦は落ちた。せめて道を開け！|The fort has fallen. At least clear a way!'], ['足軽', '後ろから追って来る！|They are chasing from behind!', '砦の殿|Fort rearguard'], [1, 10, 2, 0], -0.5] },
    { f: ['信濃街道の追い|Pursuit on the Shinano road', '馬場の殿を破った後の追い討ち|Pursuit after breaking the Baba rearguard', '信濃街道を退く武田の殿を追い散らせ|Scatter the Takeda rearguard retreating along the Shinano road',
      '街道の殿|Road rearguard', ['武田の侍', '一人でも多く国へ帰せ！|Get as many home as we can!'], ['織田の侍', '馬が出た。槍を揃えよ！|Horsemen! Level your spears!', '街道の馬武者|Mounted men on the road'], [3, 10, 0, 0], 0.2] },
  ], 45),   // 12/03 クラウドわ（K582 一戦の長さ）：元の戦が九〜十三分かかり、続きの四段が百秒の上限まで延びて act bot --mobile 953・1218秒・Web 版 1127秒と1300秒で終わらず→一つ四十五秒まで（越前一向と同じ）
  // 木ノ芽峠（1575/8）：観音丸を落とした後、一揆勢は峠の奥の道と鉢伏の方に逃れ、府中へ向かう道で抗った
  echizen: { key: 'fuchuDone', ...mkSpec('ikko', [
    { r: ['明智光秀', '殿は崩れた。だが峠の奥へ、一揆勢が逃げ込むぞ|The rearguard is broken. But the ikki are fleeing deeper into the pass.'] },
    { f: ['峠の奥の道|Road beyond the pass', '観音丸から落ちる一揆勢|Ikki fleeing from Kannonmaru', '峠の奥の道を塞ぐ一揆勢を討て|Cut down the ikki blocking the road beyond the pass',
      '峠の一揆勢|Pass ikki', ['一揆の僧', '南無阿弥陀仏。ここで踏み止まれ！|Namu Amida Butsu. Stand firm here!'], ['織田の侍', '木の間からも来る！|More from between the trees!', '木の間の一揆勢|Ikki in the trees'], [1, 10, 2, 0]] },
    { f: ['鉢伏の落人|Hachibuse fugitives', '鉢伏の山道へ逃れる門徒|Followers flee up the Hachibuse trail', '鉢伏の山道へ逃れる一揆の殿を討て|Cut down the ikki rearguard fleeing up the Hachibuse trail',
      '山道の殿|Trail rearguard', ['一揆の侍', '山へ入れば追手は来れぬ。ここを守れ！|Once in the mountains they cannot follow. Hold here!'], ['足軽', '岩の上から落として来る！|They are dropping rocks from above!', '岩の上の一揆|Ikki on the rocks'], [0, 10, 3, 0], -0.5] },
    { f: ['府中への道|The road to Fuchu', '府中へ向かう追い討ち|Pursuit toward Fuchu', '府中へ退く一揆勢の後ろを追い散らせ|Scatter the ikki rear falling back toward Fuchu',
      '府中の一揆勢|Fuchu ikki', ['一揆の侍', '府中の町を盾にせよ！|Use the town of Fuchu as a shield!'], ['織田の侍', '右の畦から鉄砲じゃ！|Guns from the right-hand banks!', '畦の鉄砲組|Bank gunners'], [2, 10, 4, 0], 0.3] },
  ]) },
  // 大滝寺（伝承）：山狩りの後、残党は谷の奥と滝の近くに逃れた
  echizen_ikko: mkSpec('ikko', [
    { r: ['織田の侍', '本堂は押さえた。だが谷筋の奥にまだ残党が潜む|The main hall is ours. But holdouts still lurk deeper in the valley.'] },
    { f: ['谷奥の残党|Valley holdouts', '谷の奥に逃れた一揆|Ikki who fled deep into the valley', '谷の奥に潜む一揆の残党を討て|Cut down the ikki holdouts hiding deep in the valley',
      '谷奥の一揆|Valley ikki', ['一揆の者', '仏の道じゃ。降りはせぬ！|It is the Buddha\'s way. We will not give up!'], ['足軽', '岩陰から出た！|They came out from behind the rocks!', '岩陰の一揆|Ikki behind rocks'], [0, 10, 0, 3]] },
    { f: ['滝の前の殿|Rearguard by the falls', '滝へ向かう道の残党|Holdouts on the road to the falls', '滝の前で踏み止まる一揆の殿を討て|Cut down the ikki rearguard standing before the falls',
      '滝の前の一揆|Falls ikki', ['一揆の僧', '滝の上は聖地。ここは通さぬ！|The falls are holy ground. You do not pass!'], ['織田の侍', '水際から回り込んで来る！|They are circling along the water!', '水際の一揆|Shoreline ikki'], [1, 9, 0, 0], 0.6] },
    { f: ['山道の逃げ手|Fugitives on the mountain path', '山を越えて逃げる者|Those fleeing over the mountain', '山道を逃げる一揆の首魁の組を追い止めよ|Catch up with the ikki leaders\' group fleeing by the mountain path',
      '山道の首魁組|Leaders\' group', ['一揆の侍', '山を越えれば加賀じゃ。走れ！|Over the mountain is Kaga. Run!'], ['足軽', '弓が来るぞ！|Arrows incoming!', '山道の弓衆|Trail archers'], [1, 8, 0, 4], -0.4] },
  ], 45),   // 11/28 クラウド 越前一向の持ち主（K582 一戦の長さ）：元の六段で約五分半かかり、続きの三段が六十〜八十秒ずつで 620〜700秒→一つ四十五秒まで
  // 岩村城（1575/11）：開城の後、武田の残兵は山道を退き、秋山の郎党が城の麓で抗った
  iwamura: mkSpec('takeda', [
    { r: ['織田信忠', '降伏の申し出は受けた。だが麓の道には、抗う兵がおる|The castle is open. But Takeda men still refuse to leave the road below.'] },
    { f: ['麓の殿|Rearguard at the foot', '秋山の郎党が城下の道で抗う|Akiyama\'s retainers resist on the road below', '城下の道で抗う秋山の郎党を討て|Cut down Akiyama\'s retainers resisting on the town road',
      '秋山の郎党|Akiyama retainers', ['秋山の郎党', '殿の御首は渡さぬ！|You will not take our lord\'s head!'], ['織田の侍', '塀の陰から来る！|They come from behind the wall!', '塀の武田勢|Takeda men at the wall'], [2, 9, 3, 0]] },
    { f: ['山道の追い|Pursuit on the mountain road', '信濃へ退く武田の残兵|Takeda stragglers retreating to Shinano', '山道を信濃へ退く武田の残兵を追い散らせ|Scatter the Takeda stragglers retreating to Shinano by the mountain road',
      '山道の残兵|Road stragglers', ['武田の侍', '信濃へ戻れ。後ろは構うな！|Back to Shinano. Ignore what is behind!'], ['足軽', 'この先に伏兵じゃ！|They are lying in wait ahead!', '山道の伏兵|Trail ambushers'], [1, 10, 2, 0], 0.4] },
  ]),
  // 雑賀（1577/2）：退いた後、雑賀の鉄砲衆は川の東岸と社家の方から追って、織田の殿を悩ませた
  saika: mkSpec('saika', [
    { r: ['佐久間信盛', '雑賀は鉄砲を撃ち掛けて追うて来る。退く殿を守れ|The Saika are chasing with gunfire. Cover the retreating rear.'] },
    { f: ['川べりの追い|Riverside pursuit', '雑賀の鉄砲が岸から追う|Saika guns follow along the bank', '岸から撃つ雑賀の鉄砲組を討て|Cut down the Saika gunners firing from the bank',
      '岸の鉄砲組|Bank gunners', ['雑賀の者', '織田を川に追い落とせ！|Drive the Oda into the river!'], ['織田の侍', '右の竹藪から来る！|They come from the bamboo thicket!', '藪の雑賀衆|Saika in the thicket'], [0, 6, 8, 0]] },
    { f: ['社家の辻|The shrine crossroads', '社家の者が辻で道を塞ぐ|Shrine retainers block the crossroads', '辻で道を塞ぐ雑賀の社家衆を押し返せ|Push back the Saika shrine men blocking the crossroads',
      '社家衆|Shrine men', ['雑賀の者', '土地を踏み荒らすな。ここは我らの国じゃ！|Do not trample our land. This is our country!'], ['足軽', '槍が来た！|Spears!', '社家の槍組|Shrine spearmen'], [2, 9, 3, 0], 0.5] },
    { f: ['東岸の最後の寄せ|Last charge on the east bank', '退き太鼓の後も追う雑賀|The Saika pursue even after the drums', '東岸まで追って来る雑賀の最後の組を止めよ|Stop the last Saika squad pursuing to the east bank',
      '東岸の雑賀組|East bank Saika', ['雑賀の者', '一人も帰すな！|Do not let one return!'], ['織田の侍', '伏せよ！　鉄砲に狙われるぞ！|Get down. We are targeted!', '堤の鉄砲組|Embankment gunners'], [1, 6, 8, 0], -0.4] },
  ]),
  // 手取川（1577/9）：渡河を守った後、上杉の追手は川の北から続き、織田勢は加賀の方から抜けて退いた
  //   12/05 クラウド 手取川の持ち主（描かずの足跡）：先の組を討った後、三十秒の新手まで本人の六十歩内に敵が無い空きが十八秒→ clear で先の組が崩れたら新手を早める
  tedorigawa: mkSpec('uesugi', [
    { r: ['柴田勝家', '謙信の追手はまだ来る。河原で時を稼げ|Kenshin\'s pursuers keep coming. Buy time on the riverbed.'] },
    { clear: true, f: ['河原の追手|Riverbed pursuit', '浅瀬を越えた上杉の先手|The Uesugi vanguard across the shallows', '浅瀬を越えて来る上杉の先手を河原で止めよ|Stop the Uesugi vanguard that crossed the shallows on the riverbed',
      '上杉の先手|Uesugi vanguard', ['上杉の侍', '毘沙門天の御加護ぞ。押せ！|Bishamonten protects us. Push!'], ['織田の侍', '馬が回り込む！|Horsemen are circling!', '上杉の騎馬|Uesugi cavalry'], [3, 10, 0, 0]] },
    { clear: true, f: ['松の根の殿|Pine-root rearguard', '退く道の松林で追手を迎える|Meeting pursuers in the pines on the retreat road', '松林で追う上杉の鉄砲組を討て|Cut down the Uesugi gunners pursuing in the pines',
      '松林の鉄砲組|Pine grove gunners', ['上杉の侍', '一人も加賀から出すな！|Let none leave Kaga!'], ['足軽', '松の陰から撃つ！|Firing from behind the pines!', '松の陰の組|Pine cover squad'], [1, 8, 5, 0], 0.5] },
    { clear: true, f: ['湊への退き口|Retreat toward the harbor', '舟を求めて退く織田勢の後ろ|The Oda rear falling back toward boats', '退き口を追う上杉の最後の組を討ち払え|Drive off the last Uesugi squad chasing the retreat',
      '上杉の追手|Uesugi pursuers', ['上杉の侍', '川に追い込め！|Drive them into the river!'], ['織田の侍', '右の岸からも！|From the right bank too!', '岸の上杉勢|Bank Uesugi'], [2, 10, 0, 0], -0.4] },
  ]),
  // 信貴山城（1577/10）：本丸へ攻め入った後、松永勢は天守下の曲輪と北の尾根で抗った
  shigisan: mkSpec('matsunaga', [
    { r: ['松永久秀の郎党', '本丸は燃えて落ちる。だが曲輪にまだ主の家来がおる|The keep burns. But the lord\'s retainers remain in the enclosures.'] },
    { f: ['天守下の曲輪|Enclosure under the keep', '燃える天守の下の守り|Defenders below the burning keep', '天守下の曲輪を守る松永の家来を討て|Cut down Matsunaga retainers guarding the enclosure under the keep',
      '曲輪の家来|Enclosure retainers', ['松永の侍', '殿のお供をする。ここで死ぬのじゃ！|We follow our lord. We die here!'], ['織田の侍', '火の陰から来る！|They come out of the flames!', '火の陰の家来|Retainers in the smoke'], [2, 11, 0, 0]] },
    { f: ['北尾根の道|North ridge path', '北の尾根を落ちる者|Those fleeing by the north ridge', '北尾根の道を落ちる松永勢を止めよ|Stop the Matsunaga men fleeing along the north ridge',
      '尾根の落人|Ridge fugitives', ['松永の侍', '大和へ抜けよ。次の機を待つのじゃ！|Break out to Yamato. Wait for another chance!'], ['足軽', '岩の上から来る！|From the rocks above!', '岩の上の松永勢|Matsunaga on rocks'], [1, 8, 3, 0], -0.5] },
    { f: ['土橋の殿|Earth bridge rearguard', '土橋を守る最後の備|The last unit at the earth bridge', '土橋を守る松永の殿を討ち破れ|Break the Matsunaga rearguard at the earth bridge',
      '土橋の殿|Bridge rearguard', ['松永の侍', '橋を落とすまで、一歩も退くな！|Not one step back until the bridge is down!'], ['織田の侍', '鉄砲が下から！|Guns from below!', '土橋の鉄砲組|Bridge gunners'], [2, 8, 4, 0], 0.4] },
    { f: ['屋敷の内|Inside the residence', '松永屋敷に立てこもる家来|Retainers barricaded in the residence', '松永屋敷に立てこもる家来を討て|Cut down the retainers barricaded in the Matsunaga residence',
      '屋敷の家来|Residence retainers', ['松永の家来', '茶器とともに死ぬ。入れさせるな！|We die with the tea wares. Let none in!'], ['足軽', '縁の下からも出た！|They came from under the veranda!', '縁の下の組|Veranda squad'], [2, 8, 2, 0], 0.7] },
    { f: ['麓への落人|Fugitives toward the foot', '麓の寺へ落ちる者|Those escaping to the temple below', '麓の寺へ落ちる松永勢を追い止めよ|Stop the Matsunaga men fleeing to the temple below',
      '麓の落人|Foot fugitives', ['松永の侍', '寺の門を閉めよ！|Shut the temple gate!'], ['織田の侍', '門の上から弓じゃ！|Arrows from above the gate!', '門の弓衆|Gate archers'], [1, 8, 0, 4], -0.8] },
  ]),
  // 木津川口（1578/11）：大船で敵船を退けた後、毛利の小早が接舷して斬り込み、焼き船が寄せた
  kizugawa: mkSpec('mori', [
    { r: ['九鬼嘉隆', '大将船は退いた。だが小舟が舷に取り付くぞ|The flagship has withdrawn. But small boats are grappling alongside.'] },
    { f: ['舷の斬り込み|Boarding at the rail', '毛利の小早が接舷する|Mori fast boats come alongside', '舷に斬り込む毛利の水夫を討て|Cut down the Mori sailors boarding at the rail',
      '接舷の毛利勢|Boarding Mori men', ['毛利の侍', '大船に乗り移れ。火を掛けよ！|Board the great ship. Set it afire!'], ['織田の侍', '船尾からも上がって来る！|They are climbing up astern too!', '船尾の毛利勢|Stern Mori men'], [1, 10, 2, 0]] },
    { f: ['焼き船の寄せ|Fire boats closing', '燃える小舟が大船へ寄る|Burning boats close on the great ship', '焼き船から上がる毛利の決死の組を討て|Cut down the Mori forlorn squad coming off the fire boats',
      '焼き船の決死組|Fire-boat squad', ['毛利の侍', '焼き討ちは我らの役目。引くな！|Fire is our task. Do not turn back!'], ['足軽', '火矢が来る！|Fire arrows!', '小舟の弓衆|Boat archers'], [1, 8, 0, 4], 0.6] },
  ]),
  // 三木城（1579/9）：大村で勝った後、別所の兵は三木の町の口へ落ち、搦手から出た別の組が荷駄を狙った
  miki: mkSpec('bessho', [
    { r: ['羽柴秀吉', '甚太夫は討たれた。まだ城から敵が出てくるぞ|Jindayu is dead. But more men still sally from the castle gate.'] },
    { f: ['荷駄の護り|Guarding the supply train', '搦手から出た別所勢が荷駄を狙う|Bessho men from the rear gate target the train', '荷駄を狙う別所の組を討て|Cut down the Bessho squad aiming at the supply train',
      '荷駄狙いの別所勢|Bessho raiders', ['別所の侍', '兵糧を奪え。城は飢えておる！|Seize the grain. The castle is starving!'], ['織田の侍', '畦から回り込む！|They circle along the paddy banks!', '畦の別所勢|Bessho on the banks'], [2, 9, 2, 0]] },
    { f: ['町の口の殿|Rearguard at the town gate', '三木の町口へ退く別所勢|Bessho falling back to the town gate', '三木の町口へ退く別所の殿を止めよ|Catch the Bessho rearguard falling back to the town gate',
      '町口の殿|Gate rearguard', ['別所の侍', '城門が閉じるまで持ち堪えよ！|Hold until the gate shuts!'], ['足軽', '塀の上から弓だ！|Arrows from the wall!', '塀の弓衆|Wall archers'], [1, 8, 2, 3], 0.3] },
    { f: ['兵糧の橋|The grain bridge', '橋を渡して兵糧を入れようとする組|A group trying to bring grain across the bridge', '橋で、兵糧を運ぶ別所勢を討て|Cut down the Bessho party carrying grain across the bridge',
      '兵糧の運び手|Grain carriers', ['別所の侍', '橋さえ渡れば城は持つ！|If we cross the bridge, the castle lives!'], ['織田の侍', '槍の列が出た！|A spear line!', '橋の槍組|Bridge spearmen'], [1, 10, 0, 0], -0.5] },
    { f: ['夜の討ち入り|Night sally', '日が落ちてから出る別所勢|Bessho sally after dark', '夜の陣前で、討って出た別所勢を押し返せ|Push back the Bessho sally in front of the camp at night',
      '夜討ちの別所勢|Night-raiding Bessho', ['別所の侍', '篝を消せ。闇に紛れて斬れ！|Put out the fires. Strike in the dark!'], ['足軽', '後ろからも来た！|They are coming from behind too!', '後ろの別所勢|Bessho from behind'], [2, 9, 0, 0], 0.9] },
  ]),
  // 鳥取（1581/10）：兵糧攻めの終わりに、飢えた城兵は川岸の柵と城の木戸から打って出た
  tottori: mkSpec('mori', [
    { r: ['羽柴秀吉', '城は飢えておる。必ず最後の一撃を狙うて出るぞ|The castle is starving. They will make one last sally.'] },
    { f: ['柵の前の討ち入り|Sally at the palisade', '飢えた城兵が柵へ寄せる|Starving garrison rushes the palisade', '柵へ寄せる城兵の最後の組を討て|Cut down the garrison\'s last squad rushing the palisade',
      '城兵の決死組|Desperate garrison', ['吉川の侍', '飢えて死ぬより、斬って死ぬ！|Better to die fighting than starve!'], ['織田の侍', '右の木戸からも来る！|More from the right gate!', '木戸の城兵|Gate garrison'], [1, 10, 2, 0]] },
    { f: ['川岸の殿|Riverside rearguard', '千代川の岸で糧を求める者|Those seeking food at the Sendai riverbank', '千代川の岸へ出た城兵の組を追い返せ|Drive back the garrison squad that came out to the riverbank',
      '岸の城兵|Bank garrison', ['吉川の侍', '舟があれば、まだ助かる！|If we find a boat there is hope!'], ['足軽', '弓が来る！|Arrows!', '岸の弓衆|Bank archers'], [1, 8, 0, 4], -0.5] },
  ]),
  // 高遠城（1582/3/2）：城門を破った後、武田の守兵は二の丸の曲輪と本丸の櫓から最後に抗った
  takato: mkSpec('takeda', [
    { r: ['織田信忠', '門は破れた。だが曲輪の奥に、まだ仁科の兵がおる|The gate is broken. But Nishina\'s men remain deep in the enclosures.'] },
    { f: ['二の丸の曲輪|Ninomaru enclosure', '二の丸に踏み止まる城兵|The garrison holding the second enclosure', '二の丸の曲輪に踏み止まる城兵を討て|Cut down the garrison holding the second enclosure',
      '二の丸の城兵|Ninomaru garrison', ['仁科の侍', '五郎様の城ぞ。一歩も退くな！|This is Lord Goro\'s castle. Not one step back!'], ['織田の侍', '櫓から撃つ！|Firing from the tower!', '櫓の鉄砲組|Tower gunners'], [2, 9, 3, 0]] },
    { f: ['女たちの薙刀|Women with naginata', '城の女衆も薙刀を取る|Even the women of the castle take up naginata', '薙刀を取って寄せる城の者を退けよ|Drive back the castle folk charging with naginata',
      '薙刀の城の者|Naginata defenders', ['城の女', '主の御恩を、この手で返す！|We repay our lord with these hands!'], ['足軽', '横から槍だ！|Spears from the side!', '横の槍組|Flank spearmen'], [0, 8, 0, 0], 0.5] },
    { f: ['本丸の櫓|Keep tower', '本丸の櫓に籠もる最後の組|The last squad in the keep tower', '本丸の櫓に籠もる城兵を討て|Cut down the garrison holed up in the keep tower',
      '櫓の城兵|Tower garrison', ['仁科盛信', '腹を切る間を稼げ。通すな！|Buy me time to die with honor. Let none pass!'], ['織田の侍', '火を掛けよ！|Set it afire!', '本丸の旗本|Keep guards'], [3, 8, 2, 0], 0.2] },
    { f: ['裏門の落人|Fugitives at the back gate', '裏の門から落ちる者|Those escaping by the back gate', '裏の門から落ちる武田方を止めよ|Stop the Takeda men escaping through the back gate',
      '裏門の落人|Back gate fugitives', ['武田の侍', '信濃を捨てて、甲斐へ戻れ！|Abandon Shinano. Return to Kai!'], ['足軽', '後ろの組が槍を構えた！|The rear squad has leveled spears!', '裏門の殿|Back gate rearguard'], [1, 8, 0, 0], -0.8] },
  ], 45),   // 11/26 クラウドす（K674・K658）：元の六段で約十分かかるので、続きの四段は一つ四十五秒まで（act bot 1073秒）
  // 田野（1582/3/11）：柵を押さえた後、勝頼の近習は屋敷の庭と崖道で最後まで戦った
  //   11/28 クラウド 田野の持ち主（K658）：信勝の近習・大龍寺麟岳・小原兄弟の三段を土屋の前に足した（『信長公記』巻十五・『甲陽軍鑑』）。
  //   寄せの出所は tanoFrom（屋敷の塀の向こうに出て 20 秒止まる★★★を無くす）
  // 段を作った時の位置からでは、後の段で本人が離れた後も遠い塀の向こうを出所に選んでしまう。
  // 12/13 01:10 UTC クラウド 田野の持ち主（act bot --mobile 0045 の756秒 倒れ：秋山の段で命十六まで削られ退いた本人の周り三十m 余りに、次の段の側近の組十八人が湧いて囲んだ）
  //   → 本人の命が三割より下の時だけ、寄せの出所を遠い順（五十二・四十四・五十八m…）から選び、息を継ぐ間を残す（数・任務は同じ・?k1213tf=0 で前）
  tano: { fromAt: (rt, P, d) => { const u = rt.player?.u, low = !K1213TF_OFF && u?.alive && u.hp < u.maxHp * 0.3;
    return tanoFrom(rt, rt.flags.tanoOut || (u?.alive ? u.pos : P), d, low ? [52, 44, 58, 36, 34] : [34, 28, 24, 36, 44, 52, 58], false, true); }, ...mkSpec('takeda', [
    { r: ['滝川一益', '柵は破れた。だが屋敷の庭に、まだ近習が残っておる|The palisade is breached. But retainers remain in the residence garden.'] },
    { f: ['屋敷の庭|The residence garden', '屋敷の庭で踏み止まる近習|Retainers holding the residence garden', '屋敷の庭で踏み止まる近習を討て|Cut down the retainers holding the residence garden',
      '庭の近習|Garden retainers', ['武田の近習', '御屋形の御最期を汚させぬ！|We will not let our lord\'s end be desecrated!'], ['織田の侍', '崖の上から弓だ！|Arrows from the cliff!', '崖の弓衆|Cliff archers'], [3, 10, 0, 3]] },
    { f: ['崖道の殿|Cliff path rearguard', '山へ続く崖の道の殿|The rearguard on the cliff path', '崖道を塞ぐ武田の殿を討ち破れ|Break the Takeda rearguard blocking the cliff path',
      '崖道の殿|Cliff rearguard', ['武田の侍', '道は狭い。一人ずつ斬れ！|The path is narrow. Cut them one by one!'], ['足軽', '上から石が！|Rocks from above!', '崖の上の組|Cliff squad'], [2, 10, 0, 0], 0.4] },
    { f: ['橋の袂|Foot of the bridge', '橋を守る武田の兵|The Takeda men guarding the bridge', '橋の袂を守る武田の兵を討て|Cut down the Takeda men guarding the foot of the bridge',
      '橋の守り|Bridge guards', ['武田の侍', '橋を渡すな！|Do not let them cross!'], ['織田の侍', '川向こうから鉄砲！|Guns from across the river!', '川向こうの鉄砲組|Guns across the river'], [2, 10, 3, 0], -0.5] },
    { f: ['山の逃げ手|Fugitives in the hills', '山へ落ちる者の最後の組|The last group escaping into the hills', '山へ落ちる武田方の最後の組を追い止めよ|Stop the last Takeda group escaping into the hills',
      '山の逃げ手|Hill fugitives', ['武田の侍', '山の奥まで走れ！|Run deep into the mountains!'], ['足軽', '藪から出た！|They came out of the brush!', '藪の武田勢|Takeda in the brush'], [1, 10, 0, 0], 0.8] },
    { f: ['若殿の近習|The young lord\'s pages', '十六の信勝が太刀を取る|Nobuyuki, sixteen, takes up his sword', '信勝を守って斬って出る近習を討て|Cut down the pages who sally to guard Nobuyuki',
      '信勝の近習|Nobukatsu\'s pages', ['武田信勝', '武田の家の終わりを、見苦しゅうはせぬ！|The end of the Takeda house shall not be shameful!'], ['織田の侍', '若殿の旗本が回り込んだ！|The young lord\'s guards have circled round!', '信勝の旗本|Nobukatsu\'s guards'], [3, 9, 0, 0], -0.3] },
    { f: ['麟岳和尚|Abbot Ringaku', '大龍寺の僧が太刀を取って打って出る|The Dairyuji monk takes a sword and sallies', '太刀を取った麟岳和尚と供の者を退けよ|Drive back Abbot Ringaku and his followers with swords',
      '麟岳の供|Ringaku\'s followers', ['大龍寺麟岳', '経を読むだけが僧の勤めではない！|Reading sutras is not a monk\'s only duty!'], ['足軽', '寺の方からも来る！|More from the temple!', '寺の者|Temple men'], [1, 10, 0, 0], 0.5] },
    { f: ['小原の兄弟|The Ohara brothers', '小原継忠の兄弟が谷を塞ぐ|The Ohara brothers block the valley', '谷を塞ぐ小原の兄弟の組を破れ|Break the Ohara brothers\' squad blocking the valley',
      '小原の組|Ohara squad', ['小原継忠', '兄弟そろって、ここで果てようぞ！|Brothers together, we end it here!'], ['織田の侍', '弓を揃えて来た！|They have archers in line!', '小原の弓衆|Ohara archers'], [2, 10, 0, 3], -0.8] },
    { f: ['秋山の組|Akiyama squad', '秋山摂津守が谷川の岸で槍を揃える|Akiyama, Lord of Settsu, levels spears on the stream bank', '谷川の岸で槍を揃える秋山摂津守の組を崩せ|Break Akiyama\'s spearmen on the stream bank',
      '秋山の槍組|Akiyama spears', ['秋山摂津守', '槍を揃えよ。一度に突け！|Level spears. Thrust together!'], ['足軽', '川を渡って横から来る！|They are crossing the stream to our flank!', '川岸の秋山勢|Akiyama men on the bank'], [2, 11, 0, 0], 0.9] },
    { f: ['跡部と長坂|Atobe and Nagasaka', '御屋形の側近が最後の組を出す|The lord\'s close advisers send out the last squad', '跡部勝資と長坂釣閑の組を討て|Cut down the squad of Atobe Katsusuke and Nagasaka Chokan',
      '側近の組|Advisers\' squad', ['跡部勝資', '我らが御屋形を誤らせたのなら、ここで詫びる！|If we led our lord astray, we atone for it here!'], ['織田の侍', '鉄砲を持ち出した！|They have brought out guns!', '側近の鉄砲組|Advisers\' gunners'], [3, 9, 2, 0], -0.2] },
    { f: ['土屋の殿|Tsuchiya rearguard', '最期まで残る土屋の兵|Tsuchiya\'s men who remain to the end', '最後まで残る土屋昌恒の兵を討て|Cut down Tsuchiya Masatsune\'s men who remain to the end',
      // 12/28 16:05 UTC クラウド 田野の持ち主（K1756-94 文句表 codex 15「『土屋昌恒 討ち取ったり』が3分すぎに出たのに、7分すぎに土屋の段が出る」）：
      //   土屋昌恒本人は⑤の屋敷の守り（b_tano.js 土屋昌恒の衆）で討つ。続きの最後の段の声は土屋の兵に替え、討たれた者に喋らせない（人数・湧き・任務の字は同じ）
      '土屋の兵|Tsuchiya men', ['武田の侍', '御屋形様の御最期まで、ここは一歩も通さぬ！|Until our lord\'s final moment, not one step past here!'], ['織田の侍', '強いぞ。囲め！|He is strong. Surround him!', '土屋の旗本|Tsuchiya guards'], [3, 8, 0, 0], 0.2] },
  ], 60) },
  // 本能寺（1582/6/2）：使者を送った後、二条御所の方では信忠が明智勢と戦った。裏の通りで追手が掛かる
  // 12/05 持ち主 クラウド（act bot 0710：使者に託した後の四段が「上様は御殿に入られた」「二条御所の木戸」「近衛屋敷の屋根から御所の内を」
  //   「打って出た信忠の近習と共に」と言い、本人は京の外れ・信長と信忠は自害の後で、信忠の手は木戸を抜けた所で片付けてあり話が逆に戻っていた）：
  //   段の中身は同じまま、言葉を今いる京の外れの事に合わせる。明智勢は変の後、京の町に残った織田の者を探して討った（落人狩り）。
  //   町屋に宿を取っていた馬廻は寺へ駆け付けられず、町で明智勢と斬り合った（『信長公記』巻十五 A：町の宿の衆が二条へ駆け入った）
  honnoji: mkSpec('akechi', [
    { r: ['織田の侍', '知らせは託した。だが明智の落人狩りが外れの木戸まで来た|The message is passed on. But Akechi men hunting survivors have reached the edge of town.'] },
    { f: ['木戸の追手|Pursuers at the town gate', '明智の組が外れの木戸を破りに来る|Akechi squads come to break the town gate', '木戸を破りに来た明智の追手を討て|Cut down the Akechi pursuers breaking the town gate',
      '木戸の明智勢|Gate Akechi', ['明智の侍', '織田の者を一人も逃すな！|Let no Oda man escape!'], ['足軽', '塀を越えて来る！|They are coming over the wall!', '塀越しの明智勢|Akechi over the wall'], [2, 10, 4, 0]] },
    { f: ['使者の道|The messenger\'s road', '西へ走る使者を追う明智勢|Akechi men chase the messenger riding west', '使者を追う明智の先手を押し返せ|Push back the Akechi vanguard chasing the messenger',
      '追いの明智勢|Chasing Akechi', ['明智の侍', '使者を討て。西へ知らせを通すな！|Kill the messenger. Let no word reach the west!'], ['織田の侍', '鉄砲が来る！|Guns!', '辻の鉄砲組|Crossroads gunners'], [2, 10, 4, 0], 0.4] },
    // 11/26 クラウドか（K674 今8→10）：明智勢は隣の近衛前久の屋敷の屋根に上がり、御所の内へ弓・鉄砲を撃ち込んだ。信忠の近習は門を開けて打って出た（『信長公記』巻十五 A）。
    //   段の上限は四つとも四十五秒（act bot 1478秒＝K658 の十五分を超えるので、足した二段で長くしない）
    //   12/05：この二段は京の外れで遊ぶので、屋根の鉄砲は町屋の屋根・打って出るのは町の宿の馬廻に言い替えた（上の訳）
    { f: ['町屋の屋根|The townhouse roofs', '町屋の屋根から撃ち込む明智勢|Akechi men fire from the townhouse roofs', '町屋の屋根から撃ち込む明智の鉄砲組を払え|Clear the Akechi gunners firing from the townhouse roofs',
      '屋根の鉄砲組|Roof gunners', ['明智の鉄砲頭', '屋根の上から通りを狙え！|From the roof, aim down the street!'], ['織田の侍', '弓も来る。塀の陰を伝え！|Arrows too. Keep to the wall!', '屋根の弓組|Roof archers'], [1, 6, 5, 2], -0.4] },
    { f: ['町宿の馬廻|The lodged horse guards', '町に宿を取っていた馬廻が駆け付ける|Horse guards lodged in town rush in', '駆け付けた町宿の馬廻と共に、辻の明智勢を押し返せ|With the horse guards, push back the Akechi at the crossroads',
      '辻の明智勢|Crossroads Akechi', ['明智の侍', '町に潜む織田の者も討ち漏らすな！|Miss none of the Oda men hiding in town!'], ['町宿の馬廻', '上様の仇じゃ。一歩も退くな！|For our late lord. Not one step back!', '辻の二の手|Second wave at the crossroads'], [3, 10, 2, 0], 0.2] },
  ], 45),
  // 大河内（1569/8〜10）：南の鹿垣で兵糧を断った後の囲み。九月八日の西の搦手の雨の夜討ち（稲葉・池田・丹羽が鉄砲を使えず退いた）、
  //   滝川一益の田畠の薙ぎ捨て、多気の方からの荷の差し入れ、和睦を嫌う城の侍の打って出（『信長公記』巻二 A・11/26 クラウドか K674 今5→10）。
  //   段の口は win でなく peace（和睦）。和睦の印が全部立った時だけ続きの段へ入り、段が尽きたら元の和睦へ。段の上限は六十秒
  okawachi: { ...mkSpec('kitabatake', [
    { r: ['滝川一益', '城は飢え始めた。夜になれば、米を取りに打って出て来ようぞ|The castle has begun to starve. When night falls, they will sally for rice.'] },
    { f: ['米を取りに出る城兵|Garrison sallying for rice', '鹿垣を破りに来る北畠の組|Kitabatake squads come to break the stake fence', '鹿垣を破りに来た城兵を押し返せ|Push back the garrison coming to break the stake fence',
      '打って出た城兵|Sallying garrison', ['北畠の侍', '鹿垣を破れ。米を城へ入れよ！|Break the fence. Get the rice into the castle!'], ['織田の侍', '脇の藪からも来る！|More from the brush on the flank!', '藪の北畠勢|Kitabatake in the brush'], [1, 6, 0, 1]] },
    { f: ['雨の夜討ち|The rainy night raid', '西の搦手の夜討ちが雨で崩れる|The night raid on the west gate collapses in the rain', '雨で鉄砲が使えぬ。退く夜討ちの味方を追う城兵を止めよ|The rain has soaked the guns. Stop the garrison chasing our raiders',
      '追って来る城兵|Pursuing garrison', ['北畠の侍', '火縄は濡れておる。槍で討ち取れ！|Their matches are wet. Take them with spears!'], ['足軽', '後ろからも追って来る！|They chase from behind too!', '搦手の追手|Pursuers from the back gate'], [2, 6, 0, 0], 0.6] },
    { f: ['田畠の薙ぎ捨て|Cutting down the fields', '滝川の組が城の周りの稲を刈る|Takigawa\'s men cut the rice around the castle', '稲を刈る味方を、出て来た城兵から守れ|Guard our men cutting the rice from the garrison',
      '田の北畠勢|Kitabatake in the paddies', ['北畠の侍', '稲を刈らせるな。城の命じゃ！|Do not let them take the rice. It is the castle\'s life!'], ['織田の侍', '畦の向こうに弓が並んだ！|Archers along the far ridge!', '畦の弓組|Ridge archers'], [1, 5, 0, 2], -0.5] },
    { f: ['多気からの荷|Supplies from Taki', '国司の里から城へ荷を運ぶ地侍|Local samurai carry supplies from the lord\'s home to the castle', '多気の方から城へ荷を運ぶ地侍を止めよ|Stop the local samurai carrying supplies from Taki to the castle',
      '荷の守り|Supply guards', ['北畠の地侍', '御所様に米を届けるのじゃ！|We bring rice to our lord!'], ['織田の侍', '荷の後ろに鉄砲が付いておる！|Guns are following the carts!', '荷の鉄砲組|Cart gunners'], [1, 5, 2, 0], 0.3] },
    { f: ['和睦を嫌う者|Those who refuse peace', '和睦の話の夜、城の侍が木戸から打って出る|On the night of the peace talks, castle samurai sally from the gate', '和睦を嫌って打って出た北畠の侍を討て|Cut down the Kitabatake samurai who sallied to refuse the peace',
      '木戸の北畠勢|Gate Kitabatake', ['北畠の侍', '織田の子を主と仰ぐくらいなら、ここで死ぬ！|Rather die here than serve an Oda child!'], ['織田の侍', '囲め。和睦の使いに近づけるな！|Surround them. Keep them from the envoys!', '木戸の二の手|Second wave from the gate'], [2, 6, 0, 0], 0.2] },
  ], 60), key: 'peace',
    // 囲みの段の四百秒の打ち切り（F.blockForce）が続きの段を飛ばさないよう、入った所で立てておく
    onStart: (rt) => { rt.flags.blockForce = true; },
    // 寄せの出所：既定（残る敵兵の立つ所）だと城の塀の内に湧いて出て来られず、東の野だと滝川の囲みの中に湧いて味方に討たれ、段が全部時切れた（act bot 11/26）。
    //   城の木戸の方（北西）から鹿垣の口へ、二十歩の所で寄せる
    dir: Math.atan2(0 - 34, -60 - 26), fromAt: (rt, P, d) => ({ x: P.x + Math.sin(d) * 20, z: P.z + Math.cos(d) * 20 }),
    // 和睦（peace）が通る時だけ続きの段へ（途中の保存から続けた時の印の扱いは peace と同じ）
    only: (rt) => { const F = rt.flags, rs = rt.resumedFrom || 0; return !!(F.blockHeld && rt.player.u.alive && (F.coverReached || rs >= 2) && (F.gateReached || rs >= 2) && (F.pushHeld || rs >= 3) && (F.campReached || rs >= 4)); } },
};
// 手取川の続きでは、渡河後の追手を際限なく補充せず、出た二組を退ければ次へ進む。
// 出所は現在の主人公から歩ける岸に選び、水や障害物の向こうで足止めしない。
MORE2.tedorigawa.noRefill = true;
// 12/05 06:45 UTC クラウド 設楽原の持ち主（K582 一戦の長さ）：act bot --mobile 0626・0631 で馬場の討死（640・591秒）の後、続きの二段が二つとも四十五秒の上限まで続き
//   九十三〜九十九秒（全体 733・690秒）→ 大河内と同じく一つ三十秒・後の寄せ十四秒目・湧き直し無し・刻が来たら残りは崩れて逃げて済み。数・強さ・任務・台詞は同じ
// 12/11 クラウドわ（kaito_play_1211 の16・17「自分は何もしていないのに任務が済む」）：上の三十秒で済む型（刻が来たら勝ち・残りは逃げる）は K582（4〜7分）の物で、
//   K804 で物差しが無くなった（act bot --mobile 0149：鳶ヶ巣山・信濃街道・取って返す新手の三段が三十秒ずつ勝手に済んでいた）→ 刻で勝ちにせず、
//   初めの組は本人へ寄せ、本人が討つか場を保った時だけ済む（比叡山・刀根坂 6a37d09f68 と同じ・?k1211sh=0 で前）
if (/[?&]k1211sh=0/.test(globalThis.location?.search || '')) {
  for (const r of MORE2.shitaragahara.rows) if (r.fight) { r.fight.limit = 30; r.fight.later[0].t = 14; }
  Object.assign(MORE2.shitaragahara, { noRefill: true, timeoutWin: true, timeoutFlee: true });
} else {
  for (const r of MORE2.shitaragahara.rows) if (r.fight) { r.fight.later[0].t = 14; r.fight.foes[0].hunt = true; }
  MORE2.shitaragahara.noRefill = true;
}
// 12/25 16:30 UTC クラウド 設楽原の持ち主（act bot --mobile 1612-2 POSLOG：続きの段『鳶ヶ巣山から落ちる武田方を止めよ』の落人が本人 (118,15) から四百m 余り先の (514,297) に出て、
//   四十五秒の上限まで本人へ届かず、本人は一太刀も合わせないまま段が過ぎた。次の『信濃街道を退く武田の殿』も (303,104) で同じ＝本人がやらずに段が進む（kaito 12/06・K1497）。
//   手取川と同じく、寄せは本人の今の所から四十〜六十m の画面に見えない所を先に選ぶ（見えない所が無ければ三十六〜五十八m）。数・強さ・台詞・上限は同じ。?k1225tb=0 で前
if (!/[?&]k1225tb=0(&|$)/.test(globalThis.location?.search || '')) MORE2.shitaragahara.fromAt = (rt, P, d) => { const Q = rt.player?.u?.alive ? rt.player.u.pos : P;
  return tanoFrom(rt, Q, d, [52, 44, 58, 40], true) || tanoFrom(rt, Q, d, [36, 44, 52, 58]); };
// 12/25 17:05 UTC クラウド 設楽原の持ち主（K1497・act bot --mobile 1648 三本のうち二本で『鳶ヶ巣山から落ちる武田方を止めよ』が本人の討ち0のまま、
//   味方が十人討ち本人は組の近くに居ただけで済み〔済〕の印も出た）：本人が一人討つまでは近くに居た秒を数えず（nearKill）、刻切れを五十五秒まで延ばし（killFirst）、
//   一人も討たずに刻切れで過ぎた段は〔済〕の印を出さない（timeoutNoMark）。数・強さ・台詞・寄せの所は同じ。?k1225snk=0 で前
if (!/[?&]k1225snk=0(&|$)/.test(globalThis.location?.search || '')) Object.assign(MORE2.shitaragahara, { nearKill: true, killFirst: 55, timeoutNoMark: true });
// 12/26 18:20 UTC クラウド 設楽原の一時間の持ち主（act bot --mobile 1803・今の main：続きの段『鳶ヶ巣山から落ちる武田方を止めよ』で本人の組は尽き（0/9）、
//   八十m 内に味方の組が無く、本人一人が落人十三人と後の砦の殿に囲まれ 741〜752秒に倒れて〔失〕）：鳶ヶ巣山を落としたのは酒井忠次の別手（史実）なので、
//   その手を援け（spec.aid）として画面の外に組み、本人の脇へ歩かせる（b_depth.js aidNow。敵の数・強さ・台詞・寄せの所・nearKill は同じ）。?k1226sa=0 で前
if (!/[?&]k1226sa=0(&|$)/.test(globalThis.location?.search || '')) Object.assign(MORE2.shitaragahara, { aid: { name: '酒井忠次の手', faction: 'tokugawa', flag: 'sakai', list: [S(1), A(4)] } });
// 12/25 19:45 UTC クラウド 設楽原の持ち主（act bot --mobile 1701-3：『信濃街道を退く武田の殿』が寄せて来てすぐ崩れて四百m 先へ逃げ、本人は追い付けず五十五秒の刻切れで段が過ぎた＝本人がやらずに段が進む・K1497）：
//   千石堀・一宮と同じく、続きの段の初めの組は出て四十秒は崩れず（noRout 40）、後から来る組も本人へ向ける（hunt）。数・強さ・台詞・寄せの所は同じ。?k1225sd=0 で前
if (!/[?&]k1225sd=0(&|$)/.test(globalThis.location?.search || '')) for (const r of MORE2.shitaragahara.rows) if (r.fight) { r.fight.foes[0].noRout = 40; for (const w of r.fight.later || []) for (const q of w.foes || []) q.hunt = true; }
// 12/11 kaito 紙15「目の前に敵が急に湧く」（描かずの通し 533秒：退き口の最後の組が本人の十五〜二十九歩に一度に現れた）：手取川の続きの段の新手は、
//   画面に見えない所（遠い方から）を先に選ぶ。どこも見えていれば前の選び方。?k1211td=0 で前
MORE2.tedorigawa.fromAt = (rt, P, d) => { const Q = rt.player?.u?.alive ? rt.player.u.pos : P;
  return (!K1211_TD_OFF && tanoFrom(rt, Q, d, [52, 44, 58, 36], true)) || tanoFrom(rt, Q, d, [36, 44, 28, 52, 58]); };
// 大河内の続きの段は雨の夜で斬り合いが遅く、act bot が四十五秒で一段も討ち切れなかった（11/26）→ 上限六十秒・寄せを軽く・後の寄せは二十秒で足軽四人
for (const r of MORE2.okawachi.rows) if (r.fight) { r.fight.later[0].t = 20; r.fight.later[0].foes[0].list = [A(4)]; r.fight.foes[0].hunt = true; r.fight.later[0].foes[0].hunt = true; }   // 囲みの味方と先に組み合わず、鹿垣の本人へ寄せる
// 12/03 クラウドか（K582 一戦の長さ）：Web 版 act bot 986秒・--mobile 870秒のうち、続きの五段が五つとも六十秒の上限まで続き（543→870秒）
//   → 稲葉山・信貴山と同じく一つ三十秒・後の寄せ十四秒目・湧き直し無し・刻が来たら残りは崩れて逃げて済み（timeoutWin・timeoutFlee。木戸の北畠勢が段の後に一点に重なった★★ 844秒も消す）
for (const r of MORE2.okawachi.rows) if (r.fight) { r.fight.limit = 30; r.fight.later[0].t = 14; }
Object.assign(MORE2.okawachi, { noRefill: true, timeoutWin: true, timeoutFlee: true });
// 越前の続きの段（峠の奥・鉢伏・府中の道）は、敵が味方の群れと先に組み合い、三段とも百秒の上限で切れた（act bot 11/26 1908・討ち24）→ 本人を狙わせ上限六十秒
//   峠は道の両脇が崖で、横（dir ±0.5）から出た組は斜面に止まり四十歩より寄らなかった → 三段とも峠道の側（向き0）から寄せる
for (const r of MORE2.echizen.rows) if (r.fight) { r.fight.limit = 60; r.fight.foes[0].hunt = true; r.fight.foes[0].dir = 0; r.fight.later[0].t = 20; r.fight.later[0].foes[0].hunt = true; r.fight.later[0].foes[0].dir = 0.2; }
// 信貴山の続きの段（天守下・北尾根・土橋・屋敷・麓）は、山の斜面の横から出た組が味方の群れと先に組み合い、五段とも百秒の上限で切れた（act bot 11/28 1224秒・討25）→ 越前と同じく本人を狙わせ上限六十秒・後の寄せは二十秒
// 11/28 07:27 act bot：天守下の曲輪の段の湧き直し（新手の曲輪の家来・十一人）が、段の場から四十歩先の塀・切岸の向こうに出て attack のまま一点に重なった★★（809・895秒）
//   → 信貴山の続きの段は湧き直しを出さない（寄せた組と後の寄せを崩せば済む。樫井と同じ）
MORE2.shigisan.noRefill = true;
// 11/28 07:35 act bot：天守下の曲輪の段の主の組（曲輪の家来・十一人）は本人を狙わず、本人が離れると段の場の一点に attack のまま重なった★★（733秒 50,-66・討11）
//   → 天守下の主の組だけ鉄砲を槍に替えて本人を狙わせる（鉄砲の組に狙わせると段の後も撃ち続けた 11/28 1042秒・の訳で他の段は今のまま）
{ const r0 = MORE2.shigisan.rows.find((r) => r.fight); r0.fight.foes[0].hunt = true; }
// 11/28 09:40 クラウド 信貴山の持ち主（K582 一戦4〜7分）：五段とも六十秒の上限まで続き 756〜934秒（act bot 携帯 0929）→ 雑賀と同じく上限を四十五秒に
// 11/28 16:30 クラウド 信貴山の持ち主（K582 4〜7分）：act bot 携帯 1626 で五段とも四十五秒の上限まで続き（547→773秒）全体773秒 → 後の寄せ（二十秒）から十五秒斬り合える三十五秒に
for (const r of MORE2.shigisan.rows) if (r.fight) { r.fight.limit = 35; r.fight.later[0].t = 20; r.fight.later[0].foes[0].hunt = true; }   // 鉄砲・弓を含む主の組まで本人を狙わせると、段の後も撃ち続けて倒れた（11/28 1042秒）→ 本人を狙うのは後の足軽の組だけ
// 11/29 03:40 UTC クラウド 信貴山の持ち主（K582 4〜7分・03:08 の行の次の一手）：続きの五段を二十六秒に詰めると、前の段の残りの組（土橋の殿・屋敷の家来）が
//   次の段に重なって本人が倒れた（0254・0257）→ 刻が来たら残りは退いて済み（timeoutWin・上田／有岡と同じ。b_depth が残りの組の狙いを解き本人から百歩離す）にして、
//   上限を田野と同じ二十六秒・後の寄せ十秒目に。史実でも落城の後の残兵は散って落ちた。数・強さ・任務・台詞は同じ
//   11/29 04:00 同：戻した。act bot 携帯 0351 の622秒に、刻切れで退く『尾根の落人』九人が本人から百歩先の行き先へ歩けず (50,-70) で一点に重なった★★
//   （timeoutWin の退きは noAI の move で、山の上では行き先が崖の向こうになる）。次の一手：退く組は fleeing（逃げの向き）にして消えるまで走らせる
// 11/29 05:50 UTC 同：次の一手を入れた＝timeoutWin に timeoutFlee を足し、刻切れの残りの組は歩いて退かず崩れて逃げる（b_depth.js）。上限二十六秒・後の寄せ十秒目
MORE2.shigisan.timeoutWin = true; MORE2.shigisan.timeoutFlee = true;
for (const r of MORE2.shigisan.rows) if (r.fight) { r.fight.limit = 26; r.fight.later[0].t = 10; }
// 12/05 07:30 UTC クラウド 信貴山の持ち主（K582 4〜7分）：南口の後の続きの五段が二十六秒ずつで百三十秒（0642・0645）→ 田野・越前と同じく上限二十秒・後の寄せ二秒目（刻切れは崩れて逃げて済み）
for (const r of MORE2.shigisan.rows) if (r.fight) { r.fight.limit = 20; r.fight.later[0].t = 2; }
// 12/25 07:40 UTC クラウド 信貴山の持ち主（K1497）：二十秒の刻切れで本人が斬り合う前に三段が進んだ（act bot 0637）→ 本人がその段で一人討つまでは刻切れを五十八秒まで延ばす（tokugawa_more.js killFirst・?k1225kf=0 で前）
MORE2.shigisan.killFirst = 58;
// 12/29 K1756-90：続きの三段の寄せが城の外の斜面に組まれ本丸へ入れなかった → 本丸への道の上に組む（訳は shigisan/tsuzuki.js）。?k1756sg=0 で前
if (!/[?&]k1756sg=0(&|$)/.test(globalThis.location?.search || '')) MORE2.shigisan.foeBorn = sgRoadBorn;
// 12/26 03時 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 0241・0247 の二本が 504秒・559秒〔失〕「持ち場の務めを果たせず」：続きの段の寄せが本人から百m 先に出て
//   行軍（K1225FM・k712March）する間は、上限の刻切れが行軍の猶予（b_depth.js k712Grace・出て六十秒）で待たされ、段の六十秒を越えて刻切れ＝K780 の負けに落ちた）：
//   上限は行軍の猶予で延ばさない（雑賀と同じ hardLimit）。討0 のまま刻切れで済んだ段は〔済〕を出さず札を黙って外す（越前・雑賀と同じ timeoutNoMark）。?k1226hl=0 で前
if (!/[?&]k1226hl=0(&|$)/.test(globalThis.location?.search || '')) Object.assign(MORE2.shigisan, { hardLimit: true, timeoutNoMark: true });
// 12/05 16:50 UTC クラウド 信貴山の持ち主（K582 4〜7分）：act bot 携帯 描かず 1626 の3本（504・562・689秒）で、本丸の段の後の火の後が百五十秒（続きの五段×二十秒と前後の間）。
//   五段のうち北尾根の道・麓の寺の二つは落ちる者を追う段で、布陣図（docs/fujin/shigisan.md）の備ではなく、北尾根の曲輪は段4で既に取っている
//   → 布陣図にある天守下・土橋の殿・松永屋敷の三段だけにする（二段四十秒ほど縮む。残す段の数・強さ・台詞は同じ）
MORE2.shigisan.rows = MORE2.shigisan.rows.filter((r) => !r.fight || !/^(北尾根の道|麓への落人)$/.test(r.fight.title));
// 12/31 K1756-90 の残り：三段とも「家来を討て」の似た並びだった → 本丸で討つ／西の尾根道の角を守る／帯道を下って攻める に分ける（訳は shigisan/tsuzuki.js・?k1756sn=0 で前）
if (SG_NARABI) {
  const R = MORE2.shigisan.rows.filter((r) => r.fight).map((r) => r.fight), en = MORE2.shigisan.en, put = (f, k, ja, e) => { f[k] = ja; en.push([ja, e]); };
  put(R[1], 'title', '尾根道の角', 'Bend of the ridge road'); put(R[1], 'sub', '松永の殿が西の尾根道を登って来る', "Matsunaga's rearguard climbs the west ridge road");
  put(R[1], 'obj', '西の尾根道の角に立ち、登って来る松永の殿を本丸へ入れるな', "Stand at the bend of the west ridge road and keep Matsunaga's rearguard out of the main enclosure");
  R[1].say = [['松永の侍', '本丸へ戻れ！　殿の側で死ぬのじゃ！', 3.5]]; en.push(['本丸へ戻れ！　殿の側で死ぬのじゃ！', 'Back to the main enclosure! We die beside our lord!']);
  put(R[2], 'title', '帯道の追い討ち', 'Pursuit down the terrace road'); put(R[2], 'sub', '松永屋敷の家来が帯道に残る', 'Retainers of the Matsunaga residence hold the terrace road');
  put(R[2], 'obj', '西の帯道を下り、松永屋敷の家来を攻め崩せ', 'Go down the west terrace road and break the retainers of the Matsunaga residence');
  MORE2.shigisan.remake = sgRemake;
}
// 12/28 12:50 UTC クラウド 信貴山の持ち主（台帳 11:15 の【未】①・act bot 携帯 描かず 1229 の633〜720秒：「屋敷の家来」の組が段の場 (0,-84) から七十七m 先の (-77,-106)、
//   前の回 1100 では「曲輪の家来」が天守下 (2,-118) に居て、本人は段の場で八十秒、二十五m 内の敵0）：fromAt は十八〜三十m・高さ四m 内を選ぶが、
//   K153 の見えない所の探し（hideFrom0）が七十六m まで・坂の上下まで広げて上書きしていた（鳥取 12/05 と同じ根）→ 鳥取と同じ hideLevel（見えない所も高さ四m 内・三十六m 内）と
//   見えたままの待ちを六秒までに（段の上限二十秒）。敵の数・任務・台詞・刻限は同じ。?k1228hl=0 で前
if (!/[?&]k1228hl=0(&|$)/.test(globalThis.location?.search || '')) Object.assign(MORE2.shigisan, { hideLevel: true, waitMax: 6 });
//   それでも出所が城の塀の向こう（90,-203 ほか）で本人まで届かず、五段とも六十秒で切れ討ち8（同 942秒）→ 本人から 14〜30 歩・向きに近い所のうち、歩けて高さの差が四歩より小さく、間に塀の無い所から出す
//   11/28 06:30 act bot：北尾根の段で出所 (31,-92) と本人 (23,-62) の間が歩けない急な斜面で、本人が寄れず止まった★★ → 間の四点も歩けて急でない所だけ
function pathOk(W, P, x, z) {
  for (const f of [0.25, 0.5, 0.75]) { const qx = P.x + (x - P.x) * f, qz = P.z + (z - P.z) * f;
    if (W.walkable?.(qx, qz) === false || (W.slopeTan && W.slopeTan(qx, qz) > 0.7)) return false; }
  return !(W.slopeTan && W.slopeTan(x, z) > 0.7);
}
MORE2.shigisan.fromAt = (rt, P, d, yAt) => { const W = rt.world, y0 = yAt ?? rt.player?.u?.pos?.y ?? W.heightAt(P.x, P.z);
  // 続きの段は二十六秒で退くため、届く場所を近い方から探して斬り合う時間を残す。
  for (let r = 18; r <= 30; r += 4) for (const da of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 1.9, -1.9, Math.PI]) {
    const x = P.x + Math.sin(d + da) * r, z = P.z + Math.cos(d + da) * r, h = W.heightAt(x, z);
    if (Math.abs(h - y0) < 4 && W.walkable?.(x, z, h) !== false && !rt.army.wallBetween?.({ x: P.x, y: y0, z: P.z }, -1, { x, y: h, z }) && pathOk(W, P, x, z)) return { x, z }; }
  // 12/24 19時 クラウド 信貴山の持ち主（act bot 携帯 1843 の353秒★「土橋の殿」が (-92,-131)→(-92,-138) へ一息で飛ぶ×3）：
  //   届く場所が無い時の十二歩先は歩けるかを見ずに置き、西の斜面（歩けない所）に出た兵が押し出しで七歩飛んだ。
  //   残りの手でも、歩けて高さの差六歩の内の所を近い方から選ぶ（無ければ本人の足元から四歩）。?k1224fb=0 で前
  if (!/[?&]k1224fb=0(&|$)/.test(globalThis.location?.search || '')) {
    for (let r = 8; r <= 40; r += 4) for (let k = 0; k < 12; k++) {
      const a = d + k * Math.PI / 6, x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r, h = W.heightAt(x, z);
      if (Math.abs(h - y0) < 6 && W.walkable?.(x, z, h) !== false && !(W.slopeTan && W.slopeTan(x, z) > 0.7)) return { x, z }; }
    return { x: P.x + Math.sin(d) * 4, z: P.z + Math.cos(d) * 4 };
  }
  return { x: P.x + Math.sin(d) * 12, z: P.z + Math.cos(d) * 12 }; };
// 雑賀の続きの段（川べり・社家の辻・東岸）は三段とも百秒の上限で切れ（610・710・810・910秒）、戦が十五分に延び、終わりに東岸の新手に倒れた（act bot 11/28 0418）
//   → 信貴山と同じく上限六十秒・後の寄せは二十秒で本人を狙うのは後の足軽の組だけ。出所は川の中・竹矢来の向こうを外す（tanoFrom）
// 11/28 08:40 クラウド 雑賀の持ち主（K582 一戦4〜7分）：三段とも六十秒の上限で切れ 683秒（act bot 携帯 0824）→ 上限を四十五秒に（天王寺の六十五秒に倣う）
// 11/28 18:40 UTC クラウド 雑賀の持ち主（K582 一戦4〜7分）：act bot 携帯 1825 で 603秒（元の五段 433秒＋続きの三段 170秒）→ 三木・信貴山と同じく上限三十五秒・後の寄せ十五秒に（任務・敵・台詞は同じ）
// 11/29 06:55 UTC クラウド 雑賀の持ち主（K582 一戦4〜7分）：堤の段を縮めた後もせっかち bot 0637 で500秒（続きの三段が三つとも三十五秒の上限まで）→ 上限三十秒・後の寄せ十二秒に（敵の数・強さ・任務は同じ）
for (const r of MORE2.saika.rows) if (r.fight) { r.fight.limit = 30; r.fight.later[0].t = 12; r.fight.later[0].foes[0].hunt = true; }
// 11/28 14:40 UTC クラウド 雑賀の持ち主（K582 一戦4〜7分）：act bot 携帯 1429 の2本（570・605秒）で続きの三段が三つとも四十五秒の上限で切れた（敵が三十四〜五十八m 先に出て、着いた頃に刻限）
//   → 雑賀だけ出所を本人から二十二〜三十六m の近い順に試す（敵の数・強さ・刻限は同じ。歩けない所・水・塀の向こうを外すのは同じ）
MORE2.saika.fromAt = (rt, P, d) => tanoFrom(rt, P, d, [24, 28, 22, 32, 36, 44]);
// 12/05 15:40 UTC クラウド 雑賀の持ち主（K582 一戦4〜7分）：act bot 1459 で続きの一段目が上限三十秒なのに八十二秒（十二秒目の後の寄せが百二十m 先から行軍し、着くまでの猶予で延びた）
//   → 上限は猶予で延ばさない（hardLimit）。刻が来たら残りは崩れて逃げて済み（信貴山・三木と同じ timeoutWin・timeoutFlee。敵の数・強さ・任務は同じ）
Object.assign(MORE2.saika, { hardLimit: true, timeoutWin: true, timeoutFlee: true });
// 12/25 11:55 UTC クラウド 雑賀の持ち主（K1497「達成の印が頻繁に出ると簡単すぎる」）：続きの三段は三十秒の刻切れで、本人が一人も討たずに〔済〕が三十秒ごとに三つ出ていた
//   → 信貴山と同じく本人がその段で一人討つまでは刻切れを五十八秒まで延ばし（killFirst・?k1225kf=0 で前）、それでも討たずに刻切れで済んだ段は〔済〕を出さず札を黙って外す（timeoutNoMark・?k1225tnm=0 で前）。敵の数・強さ・台詞は同じ
Object.assign(MORE2.saika, { killFirst: 58, timeoutNoMark: true });
// 12/27 08:30 UTC クラウド 雑賀の持ち主（K1497・act bot --mobile 0811「ちょっと簡単すぎるかも」）：続きの二段目『社家の辻』が十二秒で済んだ（十四人を味方が崩し、本人の刃は届かず）
//   → 天王寺・設楽原・真田丸と同じ共通の口：npcTake 0.35（続きの段の敵へ本人でない兵の刃を三割五分に）・nearKill（本人が一人討つまで近くに居た秒を数えない）。数・強さ・刻限・描く物は同じ・?k1227snt=0 で前
if (!/[?&]k1227snt=0(&|$)/.test(globalThis.location?.search || '')) Object.assign(MORE2.saika, { npcTake: 0.35, nearKill: true });
// 12/27 14:00 UTC クラウド 雑賀の持ち主（act bot --mobile 0914 の 672秒★★：続きの三段目『東岸まで追って来る雑賀の最後の組を止めよ』の印に着いて六秒、敵が二十m 内に来ない）：
//   この段の初めの組（侍1・足軽6・鉄砲8）だけ本人へ向けず（hunt 無し）、二十二〜三十六m 先に出た組が鉄砲の間合いに留まった＝「追って来る」組が追って来ない。
//   刃の者（侍・足軽の七人）だけ本人へ寄せ（hunt）、鉄砲八挺は今まで通り間合いから撃つ二つの組に分ける（鉄砲まで本人を狙わせると撃たれ続けた＝信貴山 11/28 の訳）。
//   数・強さ・出所・刻限・台詞は同じ。?k1227lh=0 で前
if (!/[?&]k1227lh=0(&|$)/.test(globalThis.location?.search || '')) {
  const r3 = MORE2.saika.rows.filter((r) => r.fight)[2]?.fight, q = r3?.foes?.[0];
  if (q && !q.hunt) { const blade = q.list.filter((e) => e.type !== 'gun'), gun = q.list.filter((e) => e.type === 'gun');
    if (blade.length && gun.length) r3.foes = [{ ...q, list: blade, hunt: true }, { ...q, list: gun }]; }
}
// 12/27 23:40 UTC クラウド 信貴山の持ち主（K1497・本人の当たりの少なさ）：act bot 携帯 描かず THREE_LOCAL 2332 の POSLOG で、続きの『土橋の殿』の段が
//   658→794秒（百三十六秒）続き本人の討ちは一人。主の組（侍2・足軽8・鉄砲4）は本人を狙わず二十〜二十五m 先 (35〜49,-72〜-91) で味方と組み合い、
//   本人は館の柵の回り道で寄れなかった（K1489 で段は本人の討ちでしか進まない）。屋敷の家来（鉄砲2）も同じ形。
//   → 雑賀 K1227LH と同じ一か所の分け方：信貴山の続きの段で主の組が本人を狙わない段は、刃の者だけ本人へ寄せ（hunt）、鉄砲は今まで通り間合いから撃つ組に分ける
//   （鉄砲まで本人に向けると段の後も撃ち続けた 11/28 1042秒の訳）。数・強さ・出所・刻限・台詞・兵の出し入れは同じ。?k1227sh=0 で前
//   23:50 同：屋敷の家来まで本人へ寄せると、塀の内の本人へ本丸の西の道を回って九十m 先 (-70,-149) へ歩き、段が百八十秒止まった（2345）→ 土橋の殿だけにする
if (!/[?&]k1227sh=0(&|$)/.test(globalThis.location?.search || '')) {
  for (const r of MORE2.shigisan.rows) { const f = r.fight, q = f?.foes?.[0];
    if (!q || q.hunt || !/^土橋の殿/.test(f.title)) continue;
    const blade = q.list.filter((e) => e.type !== 'gun'), gun = q.list.filter((e) => e.type === 'gun');
    f.foes = gun.length && blade.length ? [{ ...q, list: blade, hunt: true }, { ...q, list: gun }, ...f.foes.slice(1)] : [{ ...q, hunt: true }, ...f.foes.slice(1)]; }
}
// 12/27 23:55 UTC クラウド 信貴山の持ち主（同じ当たりの少なさの本当の根）：POSLOG（2348・2348-2）で、続きの段の敵が味方に討たれ尽くした・崩れて逃げた後も、
//   段は本人の討ち（K1489 の want）を待ち、本人の前に敵の居ない間が百三十〜二百秒続いた（天守下 619→806秒・土橋 380→578秒・e0/0〜2）。
//   → 天王寺・雑賀・真田丸と同じ共通の口：npcTake 0.35（続きの段の敵へ本人でない兵の刃を三割五分に）・nearKill。数・強さ・刻限・兵の出し入れ・描く物は同じ。?k1227snp=0 で前
if (!/[?&]k1227snp=0(&|$)/.test(globalThis.location?.search || '')) Object.assign(MORE2.shigisan, { npcTake: 0.35, nearKill: true });
// 11/28 11:40 クラウド 鳥取の持ち主（K582 一戦4〜7分）：続きの二段（柵の前・千代川の岸）が二つとも百秒の上限で切れ 621秒（act bot 携帯 1135・421→521→621秒）→ 雑賀と同じく上限四十五秒・後の寄せは二十秒で本人を狙う足軽の組だけ
// 11/29 02:45 UTC クラウド 鳥取の持ち主（K582 一戦4〜7分）：act bot・歴史好き（携帯 描かず 0235・0240）で続きの二段が二つとも四十五秒の上限まで続き 647・583秒
//   → 三木・雑賀と同じく上限三十五秒・後の寄せ十五秒、出所は本人から二十二〜三十六m の近い順（敵の数・任務・台詞は同じ）
for (const r of MORE2.tottori.rows) if (r.fight) { r.fight.limit = 35; r.fight.foes[0].hunt = true; r.fight.later[0].t = 15; r.fight.later[0].foes[0].hunt = true; }
// 12/05 03:55 UTC クラウド 鳥取の持ち主（K582・本物らしさ）：続きの二段は使いが木戸に着いた後に始まり、本人は久松山の城道（高さ九十〜百歩）にいる。
//   tanoFrom の近い順の候補が切岸と坂で全部外れ、四十歩先の最後の手が西の切岸の下（(-38,-66) 高さ0.7・本人との差九十歩）になっていた
//   → 決死組と岸の弓衆が崖の下で棒立ち、本人は崖の縁 (-24,-65) で五十秒止まり、二段とも三十五秒の上限で切れた（描かずの流し 450〜525秒・act bot 474→509→544秒）
//   → 本人の今の場所から十二〜五十六歩・高さの差四歩の内・歩けて水でなく塀の向こうでない所だけを選ぶ（間も歩ける所を先に）。敵の数・任務・台詞・刻限は同じ
MORE2.tottori.fromAt = (rt, P, d) => {
  const W = rt.world, A = rt.army, Q = rt.player?.u?.alive ? rt.player.u.pos : P, y0 = W.heightAt(Q.x, Q.z);
  for (const strict of [true, false]) for (const r of [24, 20, 28, 16, 32, 12, 40, 48, 56]) for (const da of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 1.9, -1.9, 2.5, -2.5, Math.PI]) {
    const x = Q.x + Math.sin(d + da) * r, z = Q.z + Math.cos(d + da) * r, h = W.heightAt(x, z);
    if (Math.abs(h - y0) >= 4 || W.walkable?.(x, z) === false || (W.waterDepthAt?.(x, z) || 0) > 0.3) continue;
    if (A?.wallBetween && A.wallBetween({ x: Q.x, y: y0, z: Q.z }, -1, { x, y: h, z })) continue;
    if (strict && !pathOk(W, Q, x, z)) continue;
    // 12/05 08:55 UTC クラウド 鳥取の持ち主（act bot --mobile 0842 の 582秒★★）：本人が城道の脇の急な斜面 (51,-67) に立つと、間の歩ける確かめ（strict）が全部外れ、
    //   緩い方が同じ高さの尾根の向こう (83,-69)（間に高さ百五の尾根・差十六）を選び、本人は斜面で詰まった → 緩い方でも、間の高さが両端の高さから五を越えて上下する所（尾根・谷越し）は外す
    if (!strict) { let ridge = false; for (let f = 0.125; f < 1; f += 0.125) { const hm = W.heightAt(Q.x + (x - Q.x) * f, Q.z + (z - Q.z) * f); if (Math.abs(hm - (y0 + (h - y0) * f)) > 5) { ridge = true; break; } } if (ridge) continue; }
    return { x, z };
  }
  return tanoFrom(rt, Q, d, [24, 28, 22, 32, 36, 44]);
};
// 12/05 06:05 UTC クラウド 鳥取の持ち主（K582・本物らしさ）：続きの二段は本人が使いの供で久松山の城道にいて、八歩内に味方が一人もいない。
//   決死組（侍一・足軽十・鉄砲二）・岸の城兵（侍一・足軽八・弓四）に一人で向かい、act bot は「孤立」で退き続けて段の討ち取り 0/17・0/15、二段とも三十五秒の上限で切れていた（描かずの跡 490〜555秒）。
//   使いの供には羽柴の手勢が付いていたので（開城の使いの護り）、段の場所へ羽柴の侍二・足軽八の組を本人の後ろ（城道の同じ高さ）から付ける。敵の数・任務・台詞・刻限は同じ
MORE2.tottori.aid = { name: '使いの供の羽柴勢', faction: 'oda', flag: 'kiri53', list: [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 5 }] };
// 12/05 07:05 UTC クラウド 鳥取の持ち主（K582 続きの段・06:05 の残り）：act bot 0632・0649・0657 の跡で決死組・岸の城兵が本人の四十六〜六十五m 先や十六m 上の切岸の上に出て、
//   段の討ち取り 0。fromAt は高さ四m 内を選ぶが、K153 の見えない所の探し（hideFrom0）が坂の上下・七十六〜九十m まで広げて上書きしていた
//   → 鳥取は見えない所も高さ四m 内・三十六m 内だけ（無ければ元の近い出所で、見えたら外れるまで待つ）。敵の数・任務・台詞・刻限は同じ
MORE2.tottori.hideLevel = true;
// 12/05 08:05 UTC クラウド 鳥取の持ち主（K582・K153 の待ちと三十五秒の段）：城道は細く、同じ高さの見えない所が無いと寄せは画面から外れるまで最長二十秒待つ（b_depth holdInView）。
//   三十五秒の段で二十秒待つと残り十五秒で湧き、act bot 0754 は続きの二段とも上限で切れ本人の討ち取り 0 → 鳥取は待ちを六秒まで（見えない所が見つかればそこから。他の戦は二十秒のまま）
MORE2.tottori.waitMax = 6;
// 12/19 05:45 UTC クラウド 越前一向の持ち主（act bot --mobile 描かず 0516 の三本とも、続きの三段（谷奥・滝の前・山道）と逆寄せで本人の四十m 内の味方が0〜1、
//   敵は十五m 内に十〜四十五人＝本人一人で一揆に囲まれ、bot は「孤立」で構えて退き続け、続きの段と逆寄せの討ちが0〜2）：山狩りの追手は滝川一益の手が付いて行く
//   （鳥取と同じ ctx.aid。侍二・足軽八が見えない所から本人の脇へ歩いて来る。敵の数・強さ・任務・刻限は同じ）。?k1219ia=0 で前
if (!/[?&]k1219ia=0(&|$)/.test(globalThis.location?.search || '')) MORE2.echizen_ikko.aid = { name: '滝川一益の手の追手', faction: 'oda', flag: 'takigawa', list: [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 8 }], aidKeep: 3 };
// 12/19 06:30 UTC クラウド 越前一向の持ち主（枝の act bot 0546 で援けが本人から百二十〜百九十七m の見えない所に生まれ、歩く間に八十m 先で重なって止まった）
//   → 鳥取と同じく出所を本人の後ろ（高さ四m 内・歩けて塀の向こうでない・十二〜五十六m の近い順）にする。?k1219ia=0 で前
if (MORE2.echizen_ikko.aid) MORE2.echizen_ikko.aidFrom = (rt) => { const u = rt.player?.u; return u?.alive ? MORE2.tottori.fromAt(rt, u.pos, (rt.player.yaw ?? 0) + Math.PI) : null; };
MORE2.tottori.aidFrom = (rt) => { const u = rt.player?.u; return u ? MORE2.tottori.fromAt(rt, u.pos, (rt.player.yaw ?? 0) + Math.PI) : null; };
// 11/29 03:40 UTC クラウド 第二次木津川口の持ち主（K582・本物らしさ）：続きの二段（舷の斬り込み・焼き船）の寄せが、本人の大船の甲板でなく
//   五十〜六十八m 先の海の底（高さ -1.1）に出て、討った代わりの新手は百二十m 先の海に出た（描かずの流し 540〜630秒）＝「舷に斬り込む」敵が甲板へ来ない。
//   → 出所を本人の大船の甲板（x -5.5〜5.5・z -13〜13・屋形 z 5.5〜12.5 を外した中央の筋）の、本人から一番遠い所にする。代わりの新手は湧かせない（組を崩せば済む）
{
  const KZ_DECK = [-10, -6, -2, 3];   // 甲板の中央の筋の z（屋形の前まで）
  let kzN = 0;
  MORE2.kizugawa.noRefill = true;
  // K153（12/05 司令塔「木津川口は小早から甲板へ乗り移る動きで出す形を入れてよい」）：続きの段の毛利の組は甲板の上に湧かせず、
  //   沖の小早（殿の一艘・launch の rear）を漕ぎ寄せさせ、乗り口の板を渡って甲板へ斬り込ませる（戦の作りの乗り移りをそのまま使う）。
  //   舟が出せない時（沖の小早が尽きた・数の上限）は今まで通り甲板の出所に立てる。?k153m=0 で前
  MORE2.kizugawa.spawnVia = (rt) => {
    if (typeof location !== 'undefined' && /[?&]k153m=0\b/.test(location.search)) return null;
    const D = rt.def; if (!D || typeof D.launch !== 'function') return null;
    const b = D.launch(rt, 'w', null, true) || D.launch(rt, 's', null, true);
    // 12/05 19:35 UTC クラウド 木津川口の持ち主（act bot 1652〜1657：続きの段の討ち取り 3〜5・★「斬り合う相手が少なくて退屈」）：
    //   一段に寄せる小早が一艘（乗り手八人）だけで、五十秒の段の内に甲板で斬り合えるのが数人だった。史実も小早が群がって接舷した
    //   ので、西の乗り口と同時に南の艫の口へも殿の小早をもう一艘寄せる（段の数えは西の組。南の組も甲板へ斬り込む）。?k153m2=0 で前
    // 12/12 17:55 UTC クラウド 木津川口の持ち主（全アカウント最優先・引っかかり）：一艘の乗り手八人の作りが一コマ約十三ms（14:50 の surge と同じ）。
    //   西と南の二艘を同じコマで作ると約二十六ms＋段の始めの台詞と札が重なる→南の一艘は〇・二秒ずらす（舟の数・乗り口・人数は同じ・?k1212kzv=0 で前）
    const lateS = !(typeof location !== 'undefined' && /[?&]k1212kzv=0\b/.test(location.search)) && typeof rt.after === 'function';
    if (b && b.from === 'w' && !(typeof location !== 'undefined' && /[?&]k153m2=0\b/.test(location.search))) {
      const goS = () => { try { if (!rt.over && !rt.flags.ending) D.launch(rt, 's', null, true); } catch (e) { /* そのまま */ } };
      if (lateS) rt.after(0.2, goS); else goS();
    }
    return b?.group || null;
  };
  MORE2.kizugawa.fromAt = (rt, P) => {
    const far = KZ_DECK.map((z) => ({ x: 0, z })).filter((q) => Math.hypot(q.x - P.x, q.z - P.z) >= 7)
      .sort((a, b) => Math.hypot(b.x - P.x, b.z - P.z) - Math.hypot(a.x - P.x, a.z - P.z));
    // P が甲板の外（小早の上など）なら元の出所
    if (!far.length || Math.abs(P.x) > 6 || Math.abs(P.z) > 14) return { x: P.x, z: P.z - 8 };
    return far[(kzN++) % Math.min(2, far.length)];
  };
  // 12/05 05:50 UTC クラウド 第二次木津川口の持ち主（K652「全部の戦を十分ぐらいに」）：act bot 描かず --mobile 0544 で兵糧船の段の後の続きの二段と余韻が
  //   557〜747秒（百九十秒）・一戦 728〜782秒。越前・三木と同じく、段の上限を百→五十秒・刻が来たら残りは小早へ逃げて済み（失敗にしない。敵・任務・台詞は同じ）
  Object.assign(MORE2.kizugawa, { timeoutWin: true, timeoutFlee: true });
  for (const r of MORE2.kizugawa.rows) if (r.fight) r.fight.limit = 50;
}
// 三木の続きの段（荷駄・町口・橋・夜討ち）は、町口と夜討ちが百秒の上限で切れ、町口では行き先へ歩けず（塀の向こう）、戦が724秒に延びた（act bot 携帯 11/28 0514）
//   → 雑賀と同じく上限六十秒・後の寄せは二十秒で本人を狙う足軽の組だけ。出所は塀・柵の向こうと歩けない所を外す（tanoFrom）
// 11/28 11:40 クラウド 三木の持ち主（K582 一戦4〜7分）：四段とも六十秒の上限で切れ 651秒（act bot 携帯 1117・元の段は408秒で済）→ 雑賀と同じく上限を四十五秒に（任務・敵・台詞は同じ）
// 11/28 16:50 クラウド 三木の持ち主（K582 一戦の長さ：描かずの通し 639秒・四段とも四十五秒の上限まで続いた）→ 上限を三十五秒・後の寄せを十五秒に（任務・敵・台詞は同じ）
// 11/28 18:40 クラウド 三木の持ち主（K582 一戦の長さ：act bot 携帯 3本で四段のうち六つが 71〜80秒）：十五秒に出す後の寄せは K712 で 120m 先から歩き、
//   着くまで＋着いて二十五秒は上限（b_depth の k712Grace）が効かず段が倍に延びた→ 後の寄せを段の始め（二秒）に出し、初めの組と同じ頃に着かせる（敵の数・向き・台詞は同じ）
// 11/28 19:40 クラウド 三木の持ち主（K582 一戦の長さ：act bot --mobile 描かず DENLOG で ④夜の討ち入りが 64秒＝31秒目に二組を崩した所で新手（refill）が
//   120m 先から出て、k712Grace で上限三十五秒が効かず延びた）→ 三木の続きの段は新手を湧かせない（樫井と同じ noRefill。初めの組と二秒の後の寄せは同じ）
// 12/05 12:40 UTC クラウド 三木の持ち主（K582 一戦の長さ：act bot --mobile 3本で続きの段が 150〜212秒・五つとも三十五秒の上限まで続き、刻切れの残りの組が次の段へ持ち越した）
//   → 信貴山・越前・木津川口と同じく、刻が来たら残りは崩れて逃げて済み（timeoutWin・timeoutFlee）・上限三十五→二十八秒（任務・敵・台詞は同じ）
// 各段の持ち場をその時の本人の位置にし、遠い寄せの行軍で刻限が延び続けないようにする。
Object.assign(MORE2.miki, { timeoutWin: true, timeoutFlee: true, followPlayer: true, hardLimit: true });
// 12/27 22:10 UTC クラウド 三木の一時間の持ち主：討ち減らして済んだ段の残り（崩れかけの町口の殿など）も次の段へ持ち越さず崩して逃がす（b_depth の wonFlee・?k1227wf=0 で前）
MORE2.miki.wonFlee = true;
// 12/28 K1756-80（文句表 三木：「夜の陣前で押し返せ」が朝の白い日ざしの中で始まる）：続きの段は大村の後＝setTime('morning') の後なので、
//   最後の段の字から「夜」を外し、朝の陣前の討って出に合わせる（敵・数・上限・台詞の人は同じ）。?k1756o1=1 の時だけ（12/29 K1794 で既定で入にしたが、重さの帳 三木の 95% が二組で +13% の ✕ のため三木の分は既定で切のまま）
// 12/30 クラウド b3：字の差し替えだけなので既定は入（?k1756b3=0 で前）
if (!/[?&]k1756b3=0(&|$)/.test(globalThis.location?.search || '')) {
  const r = MORE2.miki.rows.find((q) => q.fight?.title === '夜の討ち入り'), f = r?.fight;
  if (f) {
    const T = [['陣前の討って出', 'Sally before the camp'], ['城の口から討って出る別所勢', 'Bessho men sallying from the castle gate'],
      ['陣の前で、討って出た別所勢を押し返せ', 'Push back the Bessho sally in front of the camp'], ['陣の柵を倒せ。斬り込め！', 'Pull down their palisade. Cut in!']];
    f.title = T[0][0]; f.sub = T[1][0]; f.obj = T[2][0]; f.say = [[f.say[0][0], T[3][0]]];
    if (f.foes?.[0]) { f.foes[0].name = '討って出た別所勢'; T.push(['討って出た別所勢', 'Bessho sally party']); }
    MORE2.miki.en.push(...T);
  }
}
// 12/05 18:45 UTC クラウド 三木の持ち主（K582 一戦の長さ：act bot --mobile POSLOG 510秒＝続きの四段が 39・25・28・30秒でみな上限まで続き、kiga〜end が百七十秒）
//   → 上限二十八→二十秒（任務・敵・台詞・後の寄せの二秒は同じ。刻が来たら残りは崩れて逃げる）
for (const r of MORE2.miki.rows) if (r.fight) { r.fight.limit = 50; r.fight.later[0].t = 2; r.fight.later[0].foes[0].hunt = true; r.fight.noRefill = true; }
// 12/19 22:05 UTC クラウド 三木の一時間の持ち主（act bot --mobile 2149 の 602秒〔失〕K780：夜の討ち入りの段で本人は持ち場 (-51,-21) に立ったまま矢を受け、
//   初めの夜討ちの組が本人へ来ず「持ち場の務めを果たせず」）：夜の討ち入りの初めの組も本人へ寄せる（討って出た組なので筋どおり・数・強さ・上限は同じ・?k1219ny=0 で前）
if (!(typeof location !== 'undefined' && /[?&]k1219ny=0\b/.test(location.search || ''))) { const rs = MORE2.miki.rows.filter((r) => r.fight); const f = rs[rs.length - 1]?.fight.foes[0]; if (f) f.hunt = true; }
// 11/28 22:35 クラウド 越前一向の持ち主（K582 一戦の長さ）：上限四十五秒にしても続きの三段が六十〜八十六秒（三木と同じく新手が遠くから出て k712Grace で上限が効かない）→ 新手を湧かせず、後の寄せは十秒目に本人へ向ける
for (const r of MORE2.echizen_ikko.rows) if (r.fight) { r.fight.later[0].t = 10; r.fight.later[0].foes[0].hunt = true; r.fight.noRefill = true; }
// 11/28 10:40 クラウド 三木の持ち主（K582・act bot --mobile 716秒 kiga★★）：町口の殿が美嚢川の北 (-32,-10) に出て、本人 (-35,-33) が川の歩けない帯（幅二m）の手前で二十五秒止まった。
//   tanoFrom の間の調べは四分の一ごと（九m 置き）で細い川の帯をまたいでいた→三木だけ、本人との間を一m 置きに見て、歩けない所・深い水をまたぐ出所を外す
function mikiClear(W, P, q) {
  const n = Math.ceil(Math.hypot(q.x - P.x, q.z - P.z));
  for (let i = 1; i < n; i++) { const x = P.x + (q.x - P.x) * i / n, z = P.z + (q.z - P.z) * i / n;
    if (W.walkable?.(x, z) === false || (W.waterDepthAt?.(x, z) || 0) > 0.45) return false; }
  return true;
}
MORE2.miki.fromAt = (rt, P, d) => {
  const W = rt.world;
  // 候補ごとに道を調べる。田野の探索を向きごとに呼ぶと同じ候補を繰り返し、
  // 川をまたぐ最初の候補ばかり選んで、通れる別の距離を見落としていた。
  for (const da of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.75, -1.75, 2.1, -2.1, 2.6, -2.6, Math.PI]) for (const r of [44, 36, 52, 58, 34]) {
    const q = { x: P.x + Math.sin(d + da) * r, z: P.z + Math.cos(d + da) * r };
    if (W?.walkable?.(q.x, q.z) === false || (W?.waterDepthAt?.(q.x, q.z) || 0) > 0.3 || (W?.slopeTan?.(q.x, q.z) || 0) > 0.7) continue;
    if (rt.army?.wallBetween?.(P, -1, q)) continue;
    if (W?.heightAt && Math.abs(W.heightAt(q.x, q.z) - W.heightAt(P.x, P.z)) > 5) continue;
    if (W && (!pathOk(W, P, q.x, q.z) || !mikiClear(W, P, q))) continue;
    return q;
  }
  return tanoFrom(rt, P, d);
};
// 12/28 00:55 UTC クラウド 三木の一時間の持ち主（act bot --mobile 描かず POSLOG 0038：続きの四段とも段の組が共通の K712 で本人の百〜百二十m 先に立ち、
//   歩いて二十五m 内へ来るまで二十九〜四十九秒＝上限五十秒の段で本人は「持ち場」のピン〔自分の足元〕に敵0 のまま三十〜四十秒立ち、着いて十秒余りで刻切れ）：
//   三木の続きの段の寄せは、同じ向きの三十四〜五十八m の「画面に映らない・歩ける・川も塀もまたがない」所に組み、そこから本人へ歩かせる（田野の foeBorn と同じ手・popOk）。
//   選べない時は前の通り（K712 の百二十m 先）。兵の数・強さ・刻・任務は同じ。?k1228mb=0 で前
if (!/[?&]k1228mb=0(&|$)/.test(globalThis.location?.search || '')) MORE2.miki.foeBorn = (rt, f) => {
  const u = rt.player?.u; if (!f || !u?.alive) return null;
  const P = u.pos, W = rt.world, d = Math.atan2(f.x - P.x, f.z - P.z);
  for (const da of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4]) for (const r of [44, 52, 36, 58]) {
    const q = { x: P.x + Math.sin(d + da) * r, z: P.z + Math.cos(d + da) * r };
    if (W?.walkable?.(q.x, q.z) === false || (W?.waterDepthAt?.(q.x, q.z) || 0) > 0.3 || (W?.slopeTan?.(q.x, q.z) || 0) > 0.7) continue;
    if (rt.army?.wallBetween?.(P, -1, q)) continue;
    if (W?.heightAt && Math.abs(W.heightAt(q.x, q.z) - W.heightAt(P.x, P.z)) > 5) continue;
    if (W && (!pathOk(W, P, q.x, q.z) || !mikiClear(W, P, q))) continue;
    if (seenSpot(rt, q.x, q.z, 8)) continue;
    return q;
  }
  return null;
};
// 岩村の続きの段（麓の殿・山道の追い）は、後の寄せが山の斜面の向こうに出て本人まで来ず、秋山の郎党の段で六十五秒敵が一人も居ない間ができ、
//   戦が九百秒の時切れになる回があった（11/28 K582 岩村の持ち主・描かずの流し）→ 信貴山と同じく上限六十秒・後の寄せは二十秒で本人を狙い、出所は高さの差の小さい歩ける所
for (const r of MORE2.iwamura.rows) if (r.fight) { r.fight.limit = 60; r.fight.later[0].t = 20; r.fight.later[0].foes[0].hunt = true; }
// 11/28 22:50 UTC クラウド岩村の持ち主（K582）：後の寄せ（塀の武田勢・新手の秋山の郎党）が続きの段の始めの所の近く (-126,72)・(-129,60) に出て、
//   動いた本人 (-131,6) まで歩けず二十秒止まった・重なった（act bot 2124-2・2230-2）→ 岩村だけ、出所は湧く時の今の本人の所から測る（数・向き・刻限は同じ）
MORE2.iwamura.fromAt = (rt, P, d) => MORE2.shigisan.fromAt(rt, rt.player?.u?.alive ? rt.player.u.pos : P, d);
// 12/05 クラウド岩村の持ち主：使者を送り届けた後の続きの段（麓の殿・台詞「麓の道に、退かぬ武田の兵がおる」）が柵の内の信忠の本陣で始まり、
//   秋山の郎党・塀の武田勢・山道の残兵が織田の陣の中 (−29,37)・(27,11) に湧いて斬り合った（act bot 携帯 0723 の 600〜663秒・討14→27）。
//   降伏を受けた陣の中に敵が現れるのは辻褄が合わない → 段の場所を柵の口の外の麓の道（九十九折りの一つ目の折れの手前）にし、
//   本人がそこから二十五m より遠い間は、出所もその道から（高さもその道で）測る。敵は城の方（麓）の側から来る
MORE2.iwamura.placeAt = (rt) => (rt.flags.iwKaijo?.ok ? { x: 8, z: -17 } : null);
MORE2.iwamura.toward = { x: 0, z: -90 };
// 見えない所の選び（K153 hideFrom0）は本人の周りを回して出所を選び直し、柵の内 (−42,30)・(−36,24) に戻した（act bot 0731 の二本）。
//   使者の後は、柵より内（z −14 より北）に選ばれた出所を、麓の道の一つ目の折れ (20,−34)（段の場所から二十m 下・柵の口から見下ろす坂の陰）へ戻す
MORE2.iwamura.clampFrom = (rt, p) => (rt.flags.iwKaijo?.ok && p.z > -14 ? { x: 20, z: -34 } : p);
{ const near = MORE2.iwamura.fromAt;
  MORE2.iwamura.fromAt = (rt, P, d) => { const u = rt.player?.u;
    if (!rt.flags.iwKaijo?.ok || !u?.alive || Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 25) return near(rt, P, d);
    return MORE2.shigisan.fromAt(rt, P, d, rt.world.heightAt(P.x, P.z)); }; }
// 11/29 00:35 UTC クラウド岩村の持ち主（K582・K564）：act bot 0030 の 642秒★★ 山道の追いの段で『新手の秋山の郎党』十人が行き先無しの attack のまま (-127,32) で一点に重なった
//   → 信貴山・三木と同じく、岩村の続きの段は新手を湧かせない（初めの組と二十秒の後の寄せを崩せば済む。敵・任務・台詞は同じ）
MORE2.iwamura.noRefill = true;
// 12/24 10:50 UTC クラウド岩村の持ち主（act bot --mobile 描かず 1034・1034-2・1040 の三本が続きの段『城下の道で抗う秋山の郎党を討て』で〔失〕）：
//   POSLOG（scratchpad px.js）で、段の場所 (8,−17) の下の道 (16,−42) に組まれるはずの秋山の郎党が、本人が柵の内 (2,13) に居ると画面に見える所として
//   共通の隠し（spawn_hide）で百二十m 東 (126,14) へ移され、さらに東 (135,51) へ歩き、追った本人は六十秒の上限で『持ち場の務めを果たせず』負けた（通った 1040-2 は (16,−42) に組まれた）。
//   使者を送った後の続きの段の寄せは、選んだ道の上（柵より下の坂の陰・clampFrom の内）に組み、共通の隠しに掛けない（b_depth の ctx.foeBorn＝popOk）。?k1224iw5=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1224iw5=0(&|$)/.test(location.search))) MORE2.iwamura.foeBorn = (rt, f) => (rt.flags.iwKaijo?.ok && f ? { x: f.x, z: f.z } : null);
// 12/26 06:45 UTC クラウド岩村の持ち主（K1497「達成の印が頻繁に出ると簡単すぎる」：act bot --mobile 描かず 0626・0626-2・0627 の三本とも、続きの二段
//   『城下の道で抗う秋山の郎党を討て』23〜47秒・『山道を信濃へ退く武田の残兵を追い散らせ』25〜40秒で〔済〕が二つ続いて出た）：二段を一つの段にまとめ、
//   秋山の郎党と塀の武田勢を崩した後に、山道の残兵と伏兵が続けて寄せる（敵の数・強さ・台詞・出所は同じ。間の休みと印を一つ減らし、上限は二段分の百十秒）。?k1226iw9=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1226iw9=0(&|$)/.test(location.search))) {
  const R = MORE2.iwamura.rows, fs = R.filter((r) => r.fight);
  if (fs.length === 2) {
    const [a, b] = [fs[0].fight, fs[1].fight];
    a.limit = 110; a.max = 110;
    a.later.push({ t: 45, whenClear: true, say: b.say[0], foes: b.foes.map((q) => ({ ...q, hunt: true })) });
    for (const w of b.later) a.later.push({ ...w, t: w.t + 45 });
    R.splice(R.indexOf(fs[1]), 1);
    while (R.length && R[R.length - 1].rest) R.pop();
  }
}
// 越前一向（大滝寺）の続きの段（谷奥・滝の前・山道）は三段とも百秒の上限で切れ（484・584・684・784秒）、戦が十三分に延びた（act bot 携帯 11/28 0613・討23）
//   → 岩村と同じく上限六十秒・後の寄せは二十秒で本人を狙う足軽の組だけ。出所は山の斜面を外し、高さの差の小さい歩ける近い所
// 11/28 23:15 クラウド 越前一向の持ち主（K582 一戦の長さ）：この行が上の 22:35 の行より後に読まれ、後の寄せを二十秒に戻し上限も六十秒のままだった
//   → 上限四十五秒・後の寄せは十秒目に本人へ・新手を湧かせない、をここで決める（任務・敵の数・台詞は同じ）
for (const r of MORE2.echizen_ikko.rows) if (r.fight) { r.fight.limit = 45; r.fight.later[0].t = 10; r.fight.later[0].foes[0].hunt = true; r.fight.noRefill = true; }
MORE2.echizen_ikko.fromAt = MORE2.shigisan.fromAt;
// 12/25 19:45 UTC クラウド 越前一向の持ち主（act bot --mobile 描かず 1932 の 602〜651秒・1937）：奥の院の続きの段（谷奥・滝の前・山道の弓衆）の寄せが、
//   共通の隠し（spawn_hide）で寺の南の後詰の群れ (11,−41)・(−30,−24) から出され、谷の奥 (7,87) に居る本人の百三十m 後ろから歩いて来て、本人は五十秒待つだけだった。
//   本人の三十六〜六十m 内で、画面の枠の外（霧の奥も可）・歩けて高さの差六m 内・間に塀の無い所を、段の場所の向きから近い順に探し、そこに組んで共通の隠しに掛けない。
//   見つからなければ前と同じ（共通の隠し）。画面に映る所には決して立てない。?k1225ikfb=0 で前
if (!/[?&]k1225ikfb=0(&|$)/.test(globalThis.location?.search || '')) MORE2.echizen_ikko.foeBorn = (rt, f) => {
  const u = rt.player?.u, W = rt.world;
  if (!u?.alive || !f || !W?.heightAt || !rt.camera) return null;
  const P = u.pos, y0 = P.y ?? W.heightAt(P.x, P.z), d = Math.atan2(f.x - P.x, f.z - P.z);
  // 谷の奥は狭く坂が多い（1946：六段のうち三段が高さ六m の内に置き場が無く前の形へ落ちた）→ 二度目は高さ十m・七十二m まで広げる
  for (const [dh, rs] of [[6, [40, 48, 36, 56, 60]], [10, [44, 52, 64, 72]]]) for (const r of rs) for (const da of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 2.8, -2.8, Math.PI]) {
    const x = P.x + Math.sin(d + da) * r, z = P.z + Math.cos(d + da) * r, h = W.heightAt(x, z);
    if (Math.abs(h - y0) > dh || W.walkable?.(x, z, h) === false || (W.waterDepthAt?.(x, z) || 0) > 0.3) continue;
    if (seenSpot(rt, x, z, 8)) continue;   // 画面の枠の内・霧の手前（三十六m より遠いので建物の陰の見立ては使わない）
    if (!pathOk(W, P, x, z) || rt.army.wallBetween?.({ x: P.x, y: y0, z: P.z }, -1, { x, y: h, z })) continue;
    return { x, z };
  }
  return null;
};
// 11/29 03:30 UTC クラウド 越前の一時間の持ち主（K582 一戦4〜7分）：act bot 描かず --mobile 0311 の3本（663・668・640秒・達成・問題0）で、元の段は388〜411秒で済むのに
//   続きの三段（峠の奥・鉢伏・府中の道）が六十〜百十七秒ずつ（上限六十秒・後の寄せ二十秒・新手が遠くから出て k712Grace で上限が効かない）
//   → 越前一向・三木と同じく上限三十五秒・後の寄せは十秒目に本人へ・新手を湧かせない（敵の数・向き・任務・台詞は同じ）
for (const r of MORE2.echizen.rows) if (r.fight) { r.fight.limit = 35; r.fight.later[0].t = 10; r.fight.later[0].foes[0].hunt = true; r.fight.noRefill = true; }
// 12/05 04:50 UTC クラウド 越前の一時間の持ち主（K582 一戦4〜7分：act bot 描かず --mobile 0410・0413・0416・0434＝556・480・493・490秒。位置の記録 0434＝主郭 341秒・峠道の殿 370〜395秒・続きの三段 395〜490秒）
//   → 田野・信貴山と同じく、刻が来たら残りは崩れて逃げて済み（timeoutWin・timeoutFlee。失敗にはしない）・上限三十五→二十五秒・後の寄せを二秒目に本人へ（敵・任務・台詞は同じ）
Object.assign(MORE2.echizen, { timeoutWin: true, timeoutFlee: true });
for (const r of MORE2.echizen.rows) if (r.fight) { r.fight.limit = 25; r.fight.later[0].t = 2; }
// 12/05 08:50 UTC クラウド 越前の一時間の持ち主（act bot 0841 の位置の記録：続きの段の敵が本人より九十〜百m 高い尾根の斜面 (29,-344 y234・本人 y134) に出て坂を下り、
//   本人（と bot）は登れずに本道を西へ六十m 回り込み、段の二十五秒の大半で二十五m 内の敵0）→ 越前一向と同じく、出所は本人と高さ四m 内の歩ける近い所（敵・任務・台詞は同じ）
MORE2.echizen.fromAt = MORE2.shigisan.fromAt;
// 12/25 22:45 UTC クラウド 越前の一時間の持ち主（K1497・act bot --mobile 1923・1931・1937・2233：続きの三段『峠の奥の道』『鉢伏の山道』『府中への道』が三本とも
//   二十五秒の刻切れ（timeoutWin）で済み、本人の段の討ちは 0〜1。刻を十五秒延ばし組を本人へ向けても討0 のまま〔済〕が三つ並んだ）
//   → 雑賀・信貴山と同じく、本人がその段で一人討つまでは刻切れを四十五秒まで延ばし（killFirst）、それでも討たずに刻切れで済んだ段は〔済〕を出さず札を黙って外す（timeoutNoMark）。敵の数・強さ・台詞は同じ・?k1225kf=0・?k1225tnm=0 で前
Object.assign(MORE2.echizen, { killFirst: 45, timeoutNoMark: true });
// 11/28 23:00 クラウド 高遠の一時間の持ち主（K582 act bot --mobile 637秒★★『薙刀の城の者』5人が北の切岸の下 (-75,-91) に出て、二百二十五m 先の行き先へ
//   歩けずに重なった）：出所を岩村と同じく、本人の今の所から高さの差が小さく、歩けて塀の無い近い所にする（敵の数・強さ・刻限は同じ）
MORE2.takato.fromAt = MORE2.iwamura.fromAt;
// 12/19 14 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1146 の 698秒★★ 22回『兵が戦場の外に出た』敵の侍 (-209,-14)・(-215,2)＝逆寄せの頃）：
//   出所は本人から十二〜三十m 先を選ぶだけで戦場の端を見ず、本人が端の近くに居ると『取って返す新手』・続きの段の組が端の外に組まれていた
//   → 出所を動ける端（moveLim）の八m 内へ寄せる（敵の数・強さ・向きは同じ・?k1219fc=0 で前）
if (!/[?&]k1219fc=0(&|$)/.test(globalThis.location?.search || '')) { const f0 = MORE2.takato.fromAt;
  MORE2.takato.fromAt = (rt, P, d, y) => { const q = f0(rt, P, d, y); if (!q) return q; const L = (rt.world?.def?.moveLim || 176) - 8;
    return { ...q, x: Math.max(-L, Math.min(L, q.x)), z: Math.max(-L, Math.min(L, q.z)) }; }; }
// 11/29 07:45 UTC クラウド 高遠の一時間の持ち主（K582・一戦4〜7分）：act bot --mobile 描かず 0730 の706秒倒れ＝勝った後の続きの段『本丸の櫓』で、
//   櫓の城兵・後の寄せ・二の丸の備えが湧き直し続け、本人が「味方の後ろ」の印に立ったまま三十秒に百十の傷（元の段の達成は六百秒前後で、続きの四段が四十五秒ずつ）
//   → 越前・三木と同じく上限三十五秒・後の寄せは十秒目に本人へ・新手を湧かせない（敵の数・向き・任務・台詞は同じ）
// 07:55 追い（直した後の act bot 0744 の3本＝518・600秒達成と522秒倒れ。倒れは続きの一段目『二の丸の曲輪』で、立て直しで命を満たした直後の百十が
//   三十六秒で尽きた。後の寄せが十秒目に本人へ重なり、城兵の一太刀が十一）→ 高遠だけ、後の寄せは二十秒目・続きの段の城兵の刃は二割二分から一割八分へ（数・向き・任務・台詞は同じ）
for (const r of MORE2.takato.rows) if (r.fight) { r.fight.limit = 35; r.fight.later[0].t = 20; r.fight.later[0].foes[0].hunt = true; r.fight.noRefill = true; }
MORE2.takato.dmg = 0.18;
// 12/05 08:55 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0829-2 の 640秒★★：続きの段『本丸の櫓』で本人が本丸の西 (-59,0) から、
//   画面の外を選ぶ K153 の出所が切岸と搦手の塀の外 (-115,−1)＝五十六m 先に組を立て、行き先へ進めなかった）→ 鳥取と同じく高さの差四m 内・三十六m 内だけを選ぶ
MORE2.takato.hideLevel = true;
// 続きの各段は、その段を始めた本人の位置を持ち場にする。前の段で移動しても、敵と目標が古い場所に残らない。
MORE2.takato.followPlayer = true;
// 12/05 09:45 UTC クラウド 高遠の一時間の持ち主（K582 一戦4〜7分：08:50〜09:09 の act bot --mobile 描かず 783・712・778・851・867秒。
//   元の六段で四百五十〜六百秒、続きの四段が三十五秒いっぱいずつ）→ 越前と同じく、刻が来たら残りは崩れて逃げて済み（timeoutWin・timeoutFlee。失敗にはしない）・
//   上限三十五→二十五秒（敵の数・向き・任務・台詞は同じ。後の寄せの二十秒目は高遠の倒れ直しのまま）
Object.assign(MORE2.takato, { timeoutWin: true, timeoutFlee: true });
for (const r of MORE2.takato.rows) if (r.fight) r.fight.limit = 18;   // 12/05 11:50 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1129＝543秒・続きの四段が二十秒ずつ八十秒）：二十五→十八秒・後の寄せは十二秒目
for (const r of MORE2.takato.rows) if (r.fight) r.fight.later[0].t = 12;
// 11/30 クラウド kaito2 毎時二（K439 本能寺「敵が際限なく来て終わらない」）：act bot --mobile 描かず 1550 で、裏門を落ちた後の続きの四段（944〜1171秒・227秒）が
//   段ごとに新手が湧き直して四十五秒いっぱい続いた → 高遠・三木と同じく上限三十秒・後の寄せは十秒目に本人へ・新手を湧かせない（敵・任務・台詞は同じ）
for (const r of MORE2.honnoji.rows) if (r.fight) { r.fight.limit = 30; r.fight.later[0].t = 10; r.fight.later[0].foes[0].hunt = true; r.fight.noRefill = true; }
// 遠くから歩く寄せの猶予で各段が際限なく延びないよう、刻限を守る。未達の判定はそのまま残す。
MORE2.honnoji.hardLimit = true;
MORE2.honnoji.needAct = MORE2.echizen_ikko.needAct = true;   // saigo9：最後の段は本人が何かするまで刻限で勝ちにしない（tokugawa_more.js needAct）
Object.assign(M0, MORE2);
export { MORE2 };
// ready：元の win が「勝った時だけ」呼ばれない戦（途中の確かめを元の win 側でする戦）は、その確かめが通る時だけ続きの段へ入る
// 続きの段の間は、元の戦の update が「もう終わった」状態の持ち物を読んで落ちても、戦を止めない（田野：flowTick が C.at を読む）
const guardUpdate = (def) => {
  const t0 = def.taskDetail;   // 札の補足も、続きの段の間は元の持ち物が無くても落とさない（手取川）
  if (t0) def.taskDetail = function (rt, ...a) { if (rt.flags.k652m !== 'on') return t0.call(this, rt, ...a); try { return t0.call(this, rt, ...a); } catch (e) { return a[1] || ''; } };
  const u0 = def.update; if (!u0) return; def.update = function (rt, dt) { if (rt.flags.k652m !== 'on') return u0.call(this, rt, dt); try { return u0.call(this, rt, dt); } catch (e) { return undefined; } }; };
const capUp = (def, id) => {
  guardUpdate(def); def.pacingCap = (def.pacingCap || 1080) + 100 * MORE2[id].rows.filter((r) => r.fight).length; };   // 足した段の分だけ、共通の十八分の打ち切りを延ばす（battle_pacing.js）
export function odaMore2(def, id, ready) {
  capUp(def, id);
  const w0 = def.win;
  moreSteps(def, MORE2[id]);
  const w1 = def.win;
  if (!ready) return;
  def.win = function (rt, ...a) {
    const k = rt.flags.k652m;
    if (!k && !ready(rt, ...a)) return w0.call(this, rt, ...a);
    return w1.call(this, rt, ...a);
  };
}
// 勝ちを win でなく end(rt, won) で締める戦（三木）：won の時だけ続きの段へ入り、段が尽きたら元の end(rt, true) を呼ぶ
export function odaMoreEnd(def, id, ready) {
  capUp(def, id);
  const e0 = def.end, hadWin = def.win;
  def.win = function (rt) { return e0.call(this, rt, true); };
  moreSteps(def, MORE2[id]);
  const w1 = def.win;
  def.win = w1;
  def.end = function (rt, won, ...a) {
    const k = rt.flags.k652m;
    if (won && k === 'on') return;
    if (won && !k && ready(rt)) return w1.call(this, rt);
    return e0.call(this, rt, won, ...a);
  };
}
// 勝ちを win でなく別の口（大河内は peace）で締める戦：spec.key の口に続きの段を足すだけ
//   大河内は大将（本陣）が遠く、段の任務が使番で運ばれ、四十五秒の段が先に切れて任務が一度も出なかった（act bot 11/26）→ 続きの段の間は使番を通さず、その場で札にする
export function odaMoreKey(def, id) {
  capUp(def, id); moreSteps(def, MORE2[id]);
  const u1 = def.update;
  def.update = function (rt, dt) {
    if (rt.flags.k652m !== 'on' || !rt._issuingOrders) return u1.call(this, rt, dt);
    rt._issuingOrders = false;
    try { return u1.call(this, rt, dt); } finally { rt._issuingOrders = true; }
  };
}
// 11/28 23:00 クラウド 田野の持ち主（K582 一戦の長さ：act bot --mobile 描かず 3本 687・835・909秒＝元の段 203秒の後、続きの十段が一つ 60〜77秒ずつ続いた）
//   → 三木と同じく、続きの段の上限を三十五秒・後の寄せを段の始め（二秒）に本人へ・新手を湧かせない（任務・敵・台詞は同じ）
// 11/28 23:45 クラウド 田野の持ち主（K582 一戦の長さ：上の後も act bot 3本 459・461・485秒＝七分を少し超える。続きの段は一つ十一〜三十五秒）
//   → 上限を三十五秒から二十六秒へ（任務・敵・台詞・寄せは同じ）
// 二十六秒では敵が残っていても段が失敗で終わる。戦って退ける時間を確保し、詰まった時の刻限は残す。
// 12/05 03:55 UTC クラウド 田野の持ち主（K582 一戦の長さ：act bot --mobile 描かず 2本 643・759秒＝続きの十段が上限九十秒で一つ四十〜九十秒）
//   → 信貴山・大河内と同じく、刻が来たら残りは崩れて逃げて済み（timeoutWin・timeoutFlee。失敗にはしない）にし、上限を二十五秒へ（任務・敵・台詞・寄せは同じ）
// 続きの各段の持ち場は、その段を始めた本人の位置にする。最初の場所のままだと、敵を追って戦った後に持ち場から離れたと判定される。
// 12/12 11:30 UTC クラウド 田野の持ち主（K804 kaito 12/07「15分くらいでいい」で K582 の4〜7分は撤廃・k780_jikan の表で田野は「短」6.5〜7分）：
//   上の二十五秒の上限は K582 の物。田野の終わりは父子の最期を見届ける筋書きの締めで、共通の逆寄せ（k780_jikan）は通らない（b_tano.js が done にする）。
//   → 続きの十段の上限を六十秒（mkSpec の元の値）・後の寄せは段の始め二秒でなく十四秒目に（設楽原 12/11 と同じ）。段が済むのは本人が討つか場を保った時だけ（K780 depthDid）は前の通り。
//   敵の数・強さ・任務・台詞は同じ（一度に出る兵は増やさない＝重さは同じ）。?k1212tn=0 で前
const K1212TN_OFF = /[?&]k1212tn=0(&|$)/.test(globalThis.location?.search || '');
Object.assign(MORE2.tano, { timeoutWin: true, timeoutFlee: true, followPlayer: true });
const K1212TE_OFF = /[?&]k1212te=0(&|$)/.test(globalThis.location?.search || '');
const K1212TG_OFF = /[?&]k1212tg=0(&|$)/.test(globalThis.location?.search || '');
// 12/12 12:55 UTC クラウド 田野の持ち主（台帳 9925「崖道の殿」の〔失〕・act bot POSLOG 1237）：本人が屋敷の平場（勝頼の居所の前 (133,-6)）に居るまま続きの段が始まると、
//   段の場所（followPlayer）が家と柵の内になり、外に湧いた殿の組は柵に当たって来ず、本人からは家越しで印へ寄れず、六十秒切れの〔失〕。
//   → 庭の近習の段の後は、本人が屋敷の平場に居れば段の場所と寄せの起点を西の口の外の谷道 (100,0) にする（寄せは谷道から口へ来る）。?k1212tg=0 で前
MORE2.tano.followAt = (rt, f) => { const p = rt.player?.u?.pos, F = rt.flags; F.tanoOut = null;
  if (K1212TG_OFF || !p || !/崖道|橋の袂|山の逃げ手|若殿|麟岳|小原|秋山|土屋/.test(f?.title || '') || !(p.x >= 104 && p.x <= 144 && p.z >= -14 && p.z <= 16)) return null;
  return (F.tanoOut = { x: 100, z: 0 }); };
// 12/26 04:10 UTC クラウド 田野の持ち主（台帳 03:20 の行・act bot 0300 の680秒〔失〕『最後まで残る土屋昌恒の兵を討て』）：POSLOG で秋山の槍組・土屋の兵の組が
//   屋敷の北の縁の下の谷川の岸 (94〜135,-30) を西へ歩き、縁（z-16〜-24 は歩けない斜面）の上の本人 (109,-14) へ寄れず、本人の討ちが二百五十秒増えなかった。
//   岩村 12/24・越前一向 12/25 と同じ根＝tanoFrom の選んだ出所が画面に映ると共通の隠し（spawn_hide）が組を東の陣へ移し、縁の下を歩かせていた。
//   → 続きの段の寄せは、同じ起点から画面に映らない「歩ける・塀も斜面もまたがない」出所を選べればそこに組み、共通の隠しに掛けない（popOk）。
//   選べない時は前の通り（隠しに任せる）。兵の数・強さ・湧く数・出し入れは同じ。?k1226tfb=0 で前
if (!/[?&]k1226tfb=0(&|$)/.test(globalThis.location?.search || '')) MORE2.tano.foeBorn = (rt, f) => {
  const u = rt.player?.u; if (!f || !u?.alive) return null;
  const P = rt.flags.tanoOut || u.pos, d = Math.atan2(f.x - P.x, f.z - P.z);
  // 01/02 15:55 UTC（k0102te）：段の「残り」（b_depth.js task89More）は出所を tanoFrom を通さず段の場所から三十四〜六十m に選ぶので、東の縁の外 (156,42) にも立った → 東の縁より東は使わない
  const east = !K0102TE_OFF && f.x > 142;
  if (!east && !seenSpot(rt, f.x, f.z, 8)) return { x: f.x, z: f.z };
  const q = tanoFrom(rt, P, d, [36, 44, 52, 58, 34, 28], true, true) || (east ? tanoFrom(rt, P, d, [36, 44, 28, 52, 58], false, true) : null);
  return q ? { x: q.x, z: q.z } : null;
};

for (const r of MORE2.tano.rows) if (r.fight) {
  r.fight.limit = K1212TN_OFF ? 25 : 60; r.fight.later[0].t = 2; r.fight.later[0].foes[0].hunt = true; r.fight.noRefill = true;
  // 12/12 11:40 UTC：新手の湧き直しを戻す形も試した＝act bot 442・858秒達成・342秒〔失〕。858秒の回は百二十m 先に湧いた新手が遠くで一点に重なり（橋の守り★★）・二十秒止まった（崖道の殿★）ので取りやめ
  // 遠くの主力が味方と戦い続け、九十秒の刻限まで残った段は、本人にも寄せる。
  if (/山の逃げ手|小原の組|秋山の槍組|土屋の兵/.test(r.fight.foes[0].name)) r.fight.foes[0].hunt = true;
  // 12/12 23:10 UTC クラウド 田野の持ち主（台帳 22:05 の照らし：関所 T=600 で続きの段（224秒〜）の百m の内の敵が 3〜9・敵が少ない 96〜100%）：
  //   新府から落ちた一行は侍のほか中間・小者の槍が付いて来ていた（谷道の段と同じ tanoChugen の考え）→ 続きの各段に、その組に付く中間の槍十人を横（向き＋0.6）に一組足す。
  //   本人へは寄せず（hunt 無し）その場で寄る者と斬り合う。一度に立つ兵は十人増えるだけ。?k1212te=0 で前
  //   23:25 同じ持ち主：庭の近習の段にも足し組を十四人にする形も試した＝act bot 3本中 倒れ1（小原の組で足軽の傷 268）・〔失〕1・関所 点51 で取りやめ
  if (!K1212TE_OFF && r.fight.foes[0].name !== '庭の近習') r.fight.foes.push({ name: r.fight.foes[0].name, list: [A(10)], dir: (r.fight.foes[0].dir || 0) + 0.6 });
  // 12/12 11:20 UTC（上の直しの act bot 3本目 1117：崖道の殿の段で本人が勝頼の居所 (135,-6) の前に立ったまま、崖の殿の組が味方と組み合って本人へ来ず、
  //   六十秒切れで〔失〕）→ 初めの組も全段で本人へ寄せる（設楽原 12/11 と同じ）・後の寄せは八秒目
  //   → 初めの組を全部寄せる形（後の寄せ八秒目）は act bot 3本中2本が崖道・小原の段で〔失〕だったので取りやめ、後の寄せを元の二秒目に戻す（上限六十秒だけ残す）
}
