// もしも編 十五戦目「大坂夏の陣、秀頼の出馬」（慶長二十年〔1615〕五月七日・もしも）。軽い型（light_battle.js）・K664・docs/chapter_if.md の頭の 15
//   史実：秀頼は桜門まで出たが、戦場には立たなかった。天王寺・岡山の決戦は真田信繁・毛利勝永の奮戦の末に豊臣方が敗れ、大坂城は落ちた。
//   もしも：秀頼が城に留まらず、千成瓢箪の馬印を掲げて天王寺口へ出る。総大将の姿を見た豊臣方は奮い立ち、史実より強い総攻めになる。
//   自分：真田の足軽（kaito の筋書き・側を入れ替え）。勝ち負けは決めつけない（もしもの戦は遊びで決まる）。
//   作り直さず徳川編 k15（b_k15_tennoji_okayama.js）の戦場（world・四天王寺と茶臼山の目印・家康の本陣の幕と馬印・幟）を使い回す
//   （番外 x15 真田と同じ k15Scenery）。持ち場は k15 の座標（茶臼山・天王寺口の先手・越前勢・二陣・本陣）のまま。
//   段は docs/requirements/大坂夏の陣、秀頼の出馬（もしも）_15分設計.md の十任務の数と長さに、kaito の筋書きの六つの出来事
//   （茶臼山で待つ→毛利と呼応して本多忠朝を押し返す→秀頼の馬印→松平忠直を突き崩す→家康の馬印へ→井伊・藤堂を防いで最後の突撃）を当てた。
//   旅の紙 docs/journey/if15_osaka.md。
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { uS, uA, uG, busho } from './light_battle.js';
import { ifLight as lightBattle } from './if_kosa.js';   // kaito 12/14 もしも編の濃さ（共通の手）
import { allyGroup } from './bhelp.js';
import { dress } from './b_k_help.js';
import { sfx } from './audio.js';
import { isEn, addEn } from './i18n.js';
import { foe, wave, fightS, holdS, moveS, restS, boss } from './house_steps.js';
import k15, { k15Scenery } from './b_k15_tennoji_okayama.js';
import { BATTLE_ASSETS } from './asset_manifest.js';

BATTLE_ASSETS.if15_osaka = BATTLE_ASSETS.k15_tennoji_okayama;

// ---- 場所（k15 の座標。北が −z＝大坂城・南が +z＝家康の本陣） ----
const CHAUSU = { x: -102, z: 10 };     // 茶臼山（真田の陣）の南の肩
const FRONT = { x: -50, z: 32 };       // 天王寺口の先手（本多忠朝・小笠原秀政）の前
const SHITENNO = { x: -46, z: -14 };   // 四天王寺の南門の前（毛利勝永・秀頼の馬印が出る所）
const ECHI = { x: -96, z: 46 };        // 茶臼山の正面の越前勢（松平忠直）
const NIJIN = { x: -44, z: 80 };       // 二陣（榊原康勝）
const HONF = { x: -50, z: 140 };       // 家康の本陣の前
const HON = { x: -40, z: 158 };        // 家康の本陣の幕の口
const SANADA = { flag: 'sanada', armor: 0x8e1f16 };
const TOYO = { flag: 'toyotomi', armor: 0x2a2620 };
const TOKU = { flag: 'tokugawa', armor: 0x22201e };
const II = { flag: 'ii', armor: 0x8e1f16 };
// K781（見渡した左右にも布陣図どおりの軍勢が見え、戦っている事）：本人の段の場から六十m より遠くに、軽い大軍の合戦（world.addClash・寄れば本物に替わる・波で押す）を置く。
//   関ヶ原のもしも if13 の ifClash と同じ形。本物の兵の上限は共通の入れ替えの枠のまま
const sideClash = (rt, o, A, B) => {
  try {
    const c = rt.world.addClash?.({ rt, play: (k, p, v) => rt.army.play(k, p, v), smoke: (x, y, z, fx, fz) => rt.army.smoke(x, y, z, fx, fz),
      gap0: 26, noRout: true, surge: { k: 'B', every: 45, count: 160, flank: 0.3 }, ...o,
      A: { team: 0, faction: A.flag, ...A }, B: { team: 1, faction: B.flag, ...B } });
    c?.go?.();
    return c;
  } catch (e) { console.warn('sideClash', e); return null; }
};
const dr = (list, look) => list.map((e) => ({ ...e, o: { ...look, ...(e.o || {}) } }));

if (isEn()) addEn([
  ['大坂夏の陣、秀頼の出馬', 'Osaka Summer Campaign: Hideyori Rides Out'], ['摂津国 天王寺（もしも）', 'Tennoji, Settsu (What if)'],
  ['茶臼山の赤備え', 'The red army on Chausuyama'], ['真田の陣で、徳川の動きを待つ', 'Waiting in the Sanada camp for the Tokugawa to move'],
  ['茶臼山の肩で、越前の物見を払え', 'On the shoulder of Chausuyama, drive off the Echizen scouts'],
  ['毛利勝永と呼応し、本多忠朝の手を押し返せ', 'Together with Mori Katsunaga, push back Honda Tadatomo\'s men'],
  ['小笠原秀政の手を崩せ', 'Break Ogasawara Hidemasa\'s men'],
  ['秀頼公、出馬', 'Lord Hideyori rides out'], ['大坂城の門が開き、千成瓢箪の馬印が戦場へ', 'The castle gate opens and the gourd standard enters the field'],
  ['茶臼山の正面へ戻れ。越前勢へ懸かる', 'Back to the front of Chausuyama. We charge the Echizen army'],
  ['真田勢と共に、松平忠直の陣を突き崩せ', 'With the Sanada, break through Matsudaira Tadanao\'s camp'],
  ['越前の二の手を押し破れ', 'Break through the second Echizen line'],
  ['家康の馬印を目当てに、二陣を突き抜けよ', 'Aim for Ieyasu\'s standard and break through the second line'],
  ['秀頼公へ回り込む井伊・藤堂を防げ', 'Stop the Ii and Todo men circling toward Lord Hideyori'],
  ['家康の本陣へ、最後の突撃に加われ', 'Join the last charge on Ieyasu\'s headquarters'],
  ['家康、戦場を離れる', 'Ieyasu leaves the field'], ['金扇の馬印が南へ退き、徳川方は和を求める', 'The golden fan withdraws south and the Tokugawa seek terms'],
]);

export const if15_osaka = lightBattle({
  id: 'if15_osaka',
  date: '慶長二十年（1615）五月七日　昼　摂津国 天王寺（もしも）',
  intro: '秀頼は城に留まらなかった。千成瓢箪の馬印が、天王寺口へ出る。あなたは真田の足軽。茶臼山で、その時を待つ。',
  history: '史実では、秀頼は桜門まで出たが、戦場には立たなかった。もしも秀頼が馬印を掲げて天王寺口へ出ていたら。総大将の姿を見た豊臣方は奮い立つ。勝ち負けは遊びで決まる。',
  sides: { a: { name: '豊臣方', mon: 'toyotomi', faction: 'toyotomi' }, b: { name: '徳川方', mon: 'tokugawa', faction: 'tokugawa' } },
  force: { a: 55000, b: 150000, la: 0.05, lb: 0.03 },
  allyLook: SANADA, foeLook: TOKU,
  allyDmg: 0.4,
  minutes: 13,
  playerTaken: 0.35,
  restHp: 0.8,
  stepLimit: 110,
  noMarch: true,
  spawn: { x: CHAUSU.x, z: CHAUSU.z, heading: 0 },   // 南（徳川の陣）を向く
  world: { seed: 1615, time: 'day' },   // 下で k15 の world に置き換える
  sayu: {
    first: /本多|小笠原|越前|松平|榊原|井伊|藤堂|旗本/,
    still: (name) => /徳川家康|豊臣秀頼|七手組/.test(name),
  },
  allies: [
    { name: '真田信繁の旗本', at: { x: CHAUSU.x - 10, z: CHAUSU.z - 6 }, list: [busho('真田信繁'), uS(3), uA(10)] },
    { name: '真田の鉄砲衆', at: { x: CHAUSU.x + 10, z: CHAUSU.z - 4 }, list: [uS(1), uG(8)] },
    { name: '毛利勝永の手', at: { x: SHITENNO.x, z: SHITENNO.z + 8 }, flag: 'mori', list: [busho('毛利勝永'), uS(3), uA(10)] },
  ],
  steps: [
    // M01 茶臼山の布陣（出来事①）
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('茶臼山の赤備え', '真田の陣で、徳川の動きを待つ')), dur: 12, heal: 0, say: [
      ['真田信繁', '慌てて撃つな。秀頼公の出馬を待つ。それまで、ここは動かぬ', 3.6],
      ['組頭', '南の野は、見渡す限り葵の旗じゃ。十五万と聞く', 3.2]] },
    holdS(CHAUSU, '茶臼山', '茶臼山の肩で、越前の物見を払え', '越前の物見', '越前勢の鉄砲が麓へ寄る',
      [['見張り', '越前の物見が畦を登る！', 3]],
      [wave(4, '組頭', '槍で落とせ！', [foe('越前の物見', CHAUSU.x + 6, CHAUSU.z + 30, dr([uS(1), uA(10)], TOKU))]),
        wave(32, '見張り', 'もう一手来る！', [foe('越前の鉄砲の手', CHAUSU.x - 8, CHAUSU.z + 32, dr([uS(1), uA(10)], TOKU))])],
      { dur: 65, limit: 105, reward: '茶臼山の肩で越前の物見を払った' }),
    // M02 毛利と呼応して本多忠朝を押し返す（出来事②）
    // 12/08 act bot：段が早く済み（本人の段は 387 秒で終わり、残りは共通の逆寄せ）「13分で12人・相手が少ない」→ 一つの打ち合いを、波の三つ来る持ち場の段と大将の段に
    moveS(FRONT, '天王寺口', '毛利勝永と呼応し、天王寺口へ寄せよ', [['真田信繁', '毛利殿が撃ち始めた！　天王寺口へ寄せよ', 3.2]], { r: 14, max: 100 }),
    holdS(FRONT, '天王寺口', '毛利勝永と呼応し、本多忠朝の手を押し返せ', '天王寺口', '毛利勝永が本多忠朝を撃つ',
      [['毛利勝永', '本多の先手を崩せ！　真田殿と挟め！', 3.2]],
      [wave(4, '本多の侍', '真田を通すな！', [foe('本多忠朝の先手', FRONT.x + 4, FRONT.z + 18, dr([uS(2), uA(14)], { flag: 'honda', armor: 0x22201e }))]),
        wave(30, '見張り', '小笠原の旗じゃ！', [foe('小笠原秀政の手', FRONT.x + 20, FRONT.z + 16, dr([uS(2), uA(12)], TOKU))]),
        wave(56, '組頭', '本多の二の手！　踏みとどまれ', [foe('本多の二の手', FRONT.x - 10, FRONT.z + 20, dr([uS(2), uA(12)], { flag: 'honda', armor: 0x22201e }))])],
      { dur: 85, limit: 115, reward: '本多忠朝の寄せを押し返した' }),
    fightS({ x: FRONT.x + 6, z: FRONT.z + 10 }, '本多忠朝の旗本を崩せ', '本多忠朝', '忠朝が自ら槍を取る',
      [['本多忠朝', '冬の陣の汚名、ここで雪ぐ！　退くな！', 3.4]],
      [foe('本多忠朝の旗本', FRONT.x + 8, FRONT.z + 22, dr([boss('本多忠朝'), uS(3), uA(12)], { flag: 'honda', armor: 0x22201e }))],
      { later: [wave(30, '見張り', '小笠原の旗本も来る！', [foe('小笠原の旗本', FRONT.x + 22, FRONT.z + 24, dr([boss('小笠原秀政'), uS(2), uA(10)], TOKU))])], limit: 115, reward: '本多忠朝の旗本を崩した' }),
    // M03 秀頼の出馬（出来事③・IF の分かれ目）
    { kind: 'rest', dur: 14, heal: 0.35, fn: (r) => {
      r.after(1, () => r.banner('秀頼公、出馬', '大坂城の門が開き、千成瓢箪の馬印が戦場へ'));
      try { sfx('horagai', 1); } catch (e) { /* なし */ }
      const F = r.flags;
      if (!F.if15Hide) {
        try {
          F.if15Hide = allyGroup(r, { name: '豊臣秀頼と七手組', flag: 'toyotomi', anchor: { x: SHITENNO.x + 4, z: SHITENNO.z - 6 }, facing: 0, fullStrength: true, noRout: true, aggro: 6, morale: 100, dmgMult: 0.4, fixed: true, noAI: true, order: 'hold' },
            dress([busho('豊臣秀頼'), uS(4), uA(8)], TOYO));
        } catch (e) { console.warn('if15 秀頼', e); }
      }
    }, say: [
      ['見張り', '城の門が開いた……千成瓢箪じゃ！　秀頼公が出られた！', 3.6],
      ['真田信繁', '時は来た。総大将が見ておられる。懸かれ！', 3.4]] },
    // M04 松平忠直勢を突き崩す（出来事④）
    // 12/08 act bot：寄せの中の鉄砲だけの組（間合いを取って下がる）と駆け抜ける騎馬を本人が追い、段の場から西や北へ百m 余り離れて「持ち場の務め」で負けた（三本に二本）
    //   → この戦の寄せは槍と侍の組にした（数は同じか多め）
    moveS(ECHI, '越前勢の前', '茶臼山の正面へ戻れ。越前勢へ懸かる', [['組頭', '越前の一万五千じゃ。正面から破る', 3]], { r: 14, max: 100 }),
    fightS(ECHI, '真田勢と共に、松平忠直の陣を突き崩せ', '越前勢', '真田の赤備えが越前勢へ突っ込む',
      [['真田信繁', '越前を破れば、本陣まで遮る物はない！', 3.4]],
      [foe('松平忠直の先手', ECHI.x + 6, ECHI.z + 12, dr([boss('越前の侍大将'), uS(2), uA(12)], TOKU))],
      { later: [wave(30, '越前の侍', '囲め！　真田を囲め！', [foe('越前の横の手', ECHI.x - 10, ECHI.z + 16, dr([uS(2), uA(9)], TOKU))])], limit: 115, reward: '松平忠直の先手を突き崩した' }),
    holdS({ x: ECHI.x + 6, z: ECHI.z + 10 }, '越前勢の中', '越前勢の押し返しを受け止めよ', '越前の押し返し', '一万五千が三方から寄せる',
      [['組頭', '囲まれるな！　真田の旗の周りへ寄れ', 3.2]],
      [wave(4, '越前の侍', '赤備えを囲め！', [foe('越前の左の手', ECHI.x - 16, ECHI.z + 26, dr([uS(2), uA(12)], TOKU))]),
        wave(32, '見張り', '右からも来る！', [foe('越前の右の手', ECHI.x + 26, ECHI.z + 22, dr([uS(2), uA(12)], TOKU))]),
        wave(58, '組頭', '後ろからも来る！', [foe('越前の後ろの手', ECHI.x + 4, ECHI.z + 30, dr([uS(2), uA(10)], TOKU))])],
      { dur: 85, limit: 115, reward: '越前勢の押し返しを受け止めた' }),
    fightS({ x: ECHI.x + 14, z: ECHI.z + 16 }, '越前の二の手を押し破れ', '越前の二の手', '忠直の旗本が踏みとどまる',
      [['組頭', '旗本が出た！　押し破れ', 3]],
      [foe('越前の二の手', ECHI.x + 20, ECHI.z + 26, dr([uS(3), uA(12)], TOKU))],
      { limit: 110, reward: '越前の二の手を押し破った' }),
    restS([['真田信繁', '越前は崩れた。南へ。家康の馬印じゃ', 3.2]], 0.4),
    // M05 家康の馬印を目当てに前進（出来事⑤）
    fightS(NIJIN, '家康の馬印を目当てに、二陣を突き抜けよ', '二陣', '榊原康勝の二陣が揺れる',
      [['見張り', '徳川の陣が乱れておる！　金扇が見えるぞ！', 3.4]],
      [foe('榊原康勝の二陣', NIJIN.x + 4, NIJIN.z + 12, dr([boss('榊原の侍大将'), uS(3), uA(14)], TOKU))],
      { later: [wave(30, '見張り', '水野の手が横から！', [foe('水野勝成の手', NIJIN.x - 18, NIJIN.z + 16, dr([uS(2), uA(12)], TOKU))])], limit: 115, reward: '二陣を突き抜けた' }),
    // M06 井伊・藤堂を防ぐ（出来事⑥の前半）
    // 12/08 act bot 二本目（744秒・負け）：二陣の残りと水野の手を追って北（z 56〜100）へ離れ、本陣の前の持ち場（z 140）に居られず
    //   「持ち場の務めを果たせず」になった → 守りの前に本陣の前へ寄る段を挟む（着いてから守りが始まる）
    moveS(HONF, '本陣の前', '金扇の馬印の前へ寄れ。秀頼公の横を固める', [['毛利勝永', '本陣の前へ寄れ！　井伊と藤堂が回り込むぞ', 3.2]], { r: 12, max: 100 }),
    holdS(HONF, '本陣の前', '秀頼公へ回り込む井伊・藤堂を防げ', '回り込む手', '井伊と藤堂が秀頼の馬印へ向かう',
      [['毛利勝永', '井伊と藤堂が横へ回る！　秀頼公へ行かせるな', 3.4]],
      [wave(4, '井伊の侍', '豊臣の馬印を突け！', [foe('井伊直孝の赤備え', HONF.x + 26, HONF.z - 14, dr([uS(3), uA(10)], II))]),
        wave(32, '藤堂の侍', '西から回れ！', [foe('藤堂高虎の手', HONF.x - 26, HONF.z - 12, dr([uS(2), uA(12)], { flag: 'todo', armor: 0x2a2622 }))]),
        wave(58, '見張り', '伊達の手も来る！', [foe('伊達政宗の手', HONF.x + 20, HONF.z + 10, dr([uS(2), uA(10)], { flag: 'date', armor: 0x1e1e22 }))])],
      { dur: 85, limit: 115, reward: '井伊・藤堂の回り込みを防いだ' }),
    // M07 最後の突撃（出来事⑥）
    fightS(HON, '家康の本陣へ、最後の突撃に加われ', '最後の突撃', '真田・毛利が一度に本陣へ',
      [['真田信繁', '内府の首はそこじゃ！　懸かれ！', 3.4], ['家康の旗本', '馬印を守れ！', 3]],
      [foe('家康の旗本', HON.x + 2, HON.z + 10, dr([boss('旗本の侍大将'), uS(3), uA(12)], TOKU))],
      { later: [wave(30, '見張り', '旗本の新手！', [foe('旗本の新手', HON.x + 14, HON.z + 14, dr([uS(2), uA(10)], TOKU))])], limit: 120, reward: '家康の本陣へ突っ込んだ' }),
  ],
  win: {
    banner: '家康、戦場を離れる', sub: '金扇の馬印が南へ退き、徳川方は和を求める', award: '秀頼の出馬の日に、家康の本陣まで突き進んだ',
    say: [['真田信繁', '内府は退いた。……秀頼公、見ておられましたか', 3.6],
      ['組頭', '千成瓢箪の下で戦えた。それだけで、来た甲斐があった', 3.2]],
  },
});
// 12/08 act bot（四本に一本）：二陣の段に入っても、本人が越前勢の残り（前の段の寄せ）と茶臼山の前で斬り合い続け、二陣（62m 先）へ行けずに
//   「持ち場の務めを果たせず」で負けた → 段が進んだら、済んだ段の寄せの残りを崩して南へ退かせる（台詞の「越前は崩れた」と同じ）。数・強さは変えない
const IF15_ROUT = [[1, /越前の物見|越前の鉄砲の手/], [4, /本多|小笠原/], [8, /越前|忠直/], [9, /榊原|水野/]];   // [済んだ段の番（F.step）, 寄せの組の名]
{ const u0 = if15_osaka.update; if15_osaka.update = function (rt, dt) {
  u0?.call(this, rt, dt);
  const F = rt.flags, n = F.step || 0;
  if ((F._if15R = (F._if15R || 0) - dt) > 0 || F.ending) return;
  F._if15R = 1;
  for (const [k, re] of IF15_ROUT) {
    if (n < k) continue;
    for (const g of rt.army?.groups || []) {
      if (g.team === 0 || !g.count || g.routed || !re.test(g.name || '')) continue;
      g.routed = true; g.morale = 0; g.order = 'retreat'; g.aggro = 0;
      for (const u of g.units) if (u.alive) { u.fleeing = true; u.target = null; u.atk = null; u.bind = null; }
    }
  }
}; }
// 徳川編の天王寺の地面・道・田・林をそのまま使う（getter も写すため descriptor ごと）。景色（本陣の幕・馬印・幟・四天王寺と茶臼山の目印）は k15Scenery
if15_osaka.world = Object.defineProperties({}, Object.getOwnPropertyDescriptors(k15.world));
// 逃げる先も入れ替える（番外 x15 と同じ：徳川方 team 1 は南・豊臣方 team 0 は城の北）。12/08 act bot：元のまま（徳川方が北へ逃げる）だと、
//   本陣の前の守りの段で崩れた徳川の兵が茶臼山の方へ走り、本人がそれを追って持ち場（z 140）から z 20〜50 まで離れ、二本に一本負けた
if15_osaka.world.fleeOut = (x, z, team) => (team === 1 ? z > 240 : z < -200);
// 12/08：天王寺の陣立ての表（def.depth）を側を入れ替えて写すと、本物の兵の山は 69→192 に増えたが、家康の本陣のまわりの徳川の備（depth_real の本物）に
//   本人が引かれて本陣の前の持ち場を離れ、act bot が 730 秒で倒れた → この戦は表を写さない（本物の兵は段の寄せと左右の合戦だけ）
if15_osaka.moshimo = true;
{ const s0 = if15_osaka.setup; if15_osaka.setup = function (rt) { try { k15Scenery(rt); } catch (e) { console.warn('if15 景色', e); } s0.call(this, rt); }; }
// K781：東の岡山口（大野治房の手と前田・秀忠の手）と、天王寺口の東の野で、左右にも組み合う軍勢を
{ const s1 = if15_osaka.setup; if15_osaka.setup = function (rt) {
  s1.call(this, rt);
  sideClash(rt, { x: 40, z: 40, facing: 0, w: 56, seed: 1501 }, { flag: 'toyotomi', armor: 0x2a2620, count: 600, guns: true }, { flag: 'maeda', armor: 0x22201e, count: 900, guns: true });
  sideClash(rt, { x: 40, z: 130, facing: 0, w: 54, seed: 1502 }, { flag: 'toyotomi', armor: 0x2a2620, count: 520 }, { flag: 'tokugawa', armor: 0x22201e, count: 820, bows: true });
}; }
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名（もしも編の見直し）
addMeisho(if15_osaka, [['茶臼山', CHAUSU], ['四天王寺', SHITENNO], ['家康の本陣', HON]]);
export default if15_osaka;
// 12/14 23 UTC クラウドか（重さ・か 22 UTC 厳島の隆景と同じ型）：休みの段の fn で出す豊臣秀頼（七手組）は段の list に無く、支度で温まっていなかった
//   →出る時と同じ指定（味方・豊臣・TOYO・busho の既定）で def.namedLater に並べ、支度で作り置く（army_reserve.js warmNamedLater）。姿・数・出る刻は同じ。?k1214hy=0 で前
if (!(typeof location !== 'undefined' && /[?&]k1214hy=0(&|$)/.test(location.search))) { if15_osaka.namedLater = [{ type: 'busho', team: 0, faction: 'toyotomi', o: { ...TOYO, ...busho('豊臣秀頼').o } }];
  // 同じ測り（_wa_lkey 描かず iPhone 見なし 330秒）：布陣の列の将（depth_reserve.js realFromLight・_fjLeader）が出る一コマで 伊達政宗 28〜32ms（1.7秒）・片倉重長 14〜16・榊原康勝 15〜18・内藤忠興 13〜14（3秒まで）・明石全登 25（197秒）・大野治長 22（235秒）
  //   →天王寺 k15 と同じく出る時と同じ指定（家・{ name, _fjLeader }）で並べて作り置く（この戦は徳川が敵＝team 1）
  const FL = (team, faction, name) => ({ team, faction, type: 'busho', o: { name, _fjLeader: true } });
  if15_osaka.namedLater.push(...['伊達政宗', '片倉重長', '榊原康勝', '内藤忠興'].map((nm) => FL(1, 'tokugawa', nm)), FL(0, 'toyotomi', '明石全登'), FL(0, 'toyotomi', '大野治長'));
  if15_osaka.namedKeepMax = 8; }
