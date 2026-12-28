// 12/27 23:10 UTC クラウド 高遠の一時間の持ち主（22:22 の【未・大事】）：下の包み（k1224tkp・k1226kh・k1227rf・k1227hs ほか）は b_takato.js に書かれていたが、
//   織田家編で遊ぶ高遠（battles.js の takato）は b_takato_siege.js だけを読み、b_takato.js は takato_old と d14 の時しか読まれない。
//   描かずの探りで farSeparate は 780 秒で 0 回＝一つも効いていなかった。中身は変えずにここへ移し、b_takato_siege.js の終わりで一度だけ掛ける
//   （b_takato.js を読む時も同じ物に掛かったまま baseUpdate から通る・二重に掛けない・紙 docs/specs/takato_wrap_1227.md）
export function takatoWrapK1227(takato) {
  // 12/24 クラウド nan4（K582 の【未】「③④で本人の近くに城兵が出ない」・act bot --mobile 三本の位置の記録：③④で本人の十六〜二十四m に
  //   「武田の曲輪の備え」が十二〜十五人居るのに、大手 (93,0) への行き先のまま本人の横を素通りし、百六十秒で討 1・0・0、命は満ちたまま）：
  //   三の丸へ入ってから二の丸を取るまで、本人の三十五m 内の一組だけを二十秒ずつ本人へ向ける（有岡の ariPressPlayer と同じ手。命が半分を切れば戻し、七割まで向けない）。
  //   数・強さ・一太刀は同じ。?try=1 の時だけ・?k1224tkp=0 で前
  const K1224TKP = !(globalThis.__k71off ? globalThis.__k71off('k1224tkp') : true);
  if (K1224TKP) {
    const up1 = takato.update;
    const back = (e) => { const g = e.g; if (g.focus === e.me) g.focus = null; if (!g.routed && g.count) { g.order = e.order; g.dest = e.dest; g.path = e.path; g.seekRange = e.seek; g.anchor = e.anchor; g.stay = e.stay; } };
    takato.update = function (rt, dt) {
      const r = up1.call(this, rt, dt), F = rt.flags, me = rt.player?.u;
      if (!me?.alive || rt.t < (F._tkpAt || 0)) return r;
      F._tkpAt = rt.t + 1;
      const on = F.gates?.oteOuter?.opened && !F.niFell && !F.ending && me.pos.x < 88, e = F._tkpG;
      if (me.hp < me.maxHp * 0.5) F._tkpLow = true; else if (me.hp > me.maxHp * 0.7) F._tkpLow = false;
      if (e) {
        if (on && !F._tkpLow && !e.g.routed && rt.t < e.end && e.g.units.some((u) => u.alive && !u.gone && !u.fleeing)) return r;
        back(e); F._tkpG = null; F._tkpNext = rt.t + 5;
      }
      if (!on || F._tkpLow || rt.t < (F._tkpNext || 0)) return r;
      // 三十m 内に立って戦える城兵が三人もいない時（三の丸が空・四本に一本）だけ、七十m 先で立ち番のままの備えも呼ぶ
      let near = 0;
      for (const u of rt.army.units) if (u.alive && !u.gone && !u.fleeing && !u.civ && !u.isStruct && u.team !== me.team && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 30) near++;
      let best = null, bd = near < 3 ? 70 : 35;
      for (const g of rt.army.groups) {
        if (g.team === me.team || g.routed || g.noAI || g.civ || g.focus || g.order === 'retreat' || !/曲輪の備え|新手/.test(g.name || '')) continue;
        let n = 0, d = 1e9;
        for (const u of g.units) { if (!u.alive || u.gone || u.fleeing || u.type === 'gun' || u.type === 'bow') continue; n++; d = Math.min(d, Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z)); }
        if (n >= (near < 3 ? 2 : 3) && d < bd) { bd = d; best = g; }
      }
      if (best) {
        F._tkpG = { g: best, me, end: rt.t + (bd > 35 ? 40 : 20), order: best.order, stay: best.stay, dest: best.dest, path: best.path, seek: best.seekRange, anchor: best.anchor };
        best.focus = me; best.path = null; best.dest = null; best.order = 'attack'; best.stay = false; best.seekRange = Math.max(45, bd + 15); best.anchor = { x: me.pos.x, z: me.pos.z };
      }
      return r;
    };
  }
  // 12/26 23:55 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 2334 の 255秒★『武田の曲輪の備え b2 二』の足軽が (35,31) で、
  //   塀越しの行き先 (80,−2)＝大手門の内を前に move のまま二十秒・隊速0）：曲輪の脇の備えは持ち場を守る城兵（fujinWakeHold と同じ考え）。
  //   的が無いか逃げる者のまま十五秒一・五m も動けず、行き先との間に塀がある時は、その組をその場の持ち場で構えさせる（寄る敵とは打ち合う・人は足さない・?k1226kh=0 で前）
  if (!/[?&]k1226kh=0(&|$)/.test(globalThis.location?.search || '')) {
    const up2 = takato.update, KH = new WeakMap(), KH3 = !/[?&]k1227kh3=0(&|$)/.test(globalThis.location?.search || '');
    const NK = !/[?&]k1227nk=0(&|$)/.test(globalThis.location?.search || ''); const NK2 = !/[?&]k1227nk2=0(&|$)/.test(globalThis.location?.search || ''); const NK3 = !/[?&]k1227nk3=0(&|$)/.test(globalThis.location?.search || ''); const KD = !/[?&]k1227kd=0(&|$)/.test(globalThis.location?.search || '');
    takato.update = function (rt, dt) {
      const r = up2.call(this, rt, dt), F = rt.flags, me = rt.player?.u;
      if (!me || rt.over || rt.t < (F._tkKhAt || 0)) return r;
      F._tkKhAt = rt.t + 1;
      for (const g of rt.army.groups) {
        // 12/27 07:50 UTC（act bot --mobile 0703 の 285秒★『二の丸の備え』の侍が attack・塀越しの的36m のまま二十秒）：二の丸の備えも持ち場を守る城兵。
        //   攻めのまま十五秒三m も動けず、的が二十m より遠く塀を挟む時は、同じくその場の持ち場で構えさせる（寄る敵とは打ち合う・人は足さない・?k1227nk=0 で前）
        // 12/27 08:00 UTC（0753 の 253秒★『二の丸の備え（小山田昌行）』の侍は的無しで塀越しの行き先、『武田の曲輪の備え c2 一』の足軽は塀越しの的20m で attack のまま二十秒）：
        //   的無しなら行き先との間の塀で見る・曲輪の備えの attack も通す・的の遠さは十二m から（?k1227nk2=0 で前）
        const nk = NK && g.order === 'attack' && (NK2 ? /^(二の丸の備え|武田の曲輪の備え)/ : /^二の丸の備え/).test(g.name || '');
        // 12/27 10:35 UTC（act bot --mobile 1021・1021-2 の★ 二本続けて『武田の曲輪の備え b2 二』の足軽が (35,31) で move・塀越しの行き先 (78〜81,0) のまま二十秒）：
        //   組の行き先（g.dest）が空のまま兵ごとの行き先（moveTo・_farWant）だけで歩く時は、この見張りに入らなかった。兵の行き先でも同じく塀を見る（?k1227kd=0 で前）
        if (g.team === me.team || g.routed || g.noAI || g.focus || !nk && (g.order !== 'move' || !g.dest && !KD || !/^武田の曲輪の備え/.test(g.name || ''))) continue;
        for (const u of g.units) {
          if (!u.alive || u.gone || u.fleeing) continue;
          let q = KH.get(u); if (!q) KH.set(u, q = { x: u.pos.x, z: u.pos.z, t: rt.t });
          // 12/27 06:25 UTC（act bot --mobile 0621 の★『b2 一』の足軽が塀越しの (14,8) を前に move のまま二十秒・一・六m だけ揺れて数え直しになった）：揺れは三m まで数え直さない（?k1227kh3=0 で前）
          if (Math.hypot(u.pos.x - q.x, u.pos.z - q.z) > (KH3 ? 3 : 1.5)) { q.x = u.pos.x; q.z = u.pos.z; q.t = rt.t; continue; }
          if (rt.t - q.t < 15) continue;
          q.t = rt.t;
          const tg = u.target || u.atk?.target;
          if (nk) {
            // 12/27 08:20 UTC（0814 の 177秒★『武田の曲輪の備え c2 二』の足軽が的36m・塀の無い的なのに塀越しの行き先 (40,26) の柵に当たって二十秒）：的へは塀が無くても、行き先との間が塀なら同じく構える（?k1227nk3=0 で前）
            if (tg?.alive && !tg.fleeing) { const mt = NK3 && (u.moveTo || u._farWant); if (Math.hypot(tg.pos.x - u.pos.x, tg.pos.z - u.pos.z) < (NK2 ? 12 : 20) || !rt.army.wallBetween(u.pos, -1, tg.pos) && !(mt && rt.army.wallBetween(u.pos, -1, { x: mt.x, y: u.pos.y, z: mt.z }))) continue; }
            else { const mt = NK2 && (u.moveTo || u._farWant || g.dest); if (!mt || Math.hypot(mt.x - u.pos.x, mt.z - u.pos.z) < 2 || !rt.army.wallBetween(u.pos, -1, { x: mt.x, y: u.pos.y, z: mt.z })) continue; }
          } else {
          if (tg?.alive && !tg.fleeing) continue;
          const md = g.dest || KD && (u.moveTo || u._farWant);
          if (!md || !rt.army.wallBetween(u.pos, -1, { x: md.x, y: u.pos.y, z: md.z })) continue;
          }
          const c = g.center?.() || u.pos;
          g.order = 'hold'; g.dest = null; g.path = null; g.stay = true; g.anchor = { x: c.x, z: c.z };
          for (const v of g.units) if (v.alive && !v.fleeing) { v.moveTo = null; v.aiT = 0; if (nk && v.target && rt.army.wallBetween(v.pos, -1, v.target.pos)) v.target = null; }
          break;
        }
      }
      return r;
    };
  }
  // 12/27 06:10 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0547 の 129秒★：②の札のまま門へ退く城方の控えの小山田大学が path・行き先43m のまま
  //   本人の三・五m 内で六秒なにもしない＝道の上の触れ合いの斬り合い（k1224sf・k1226sr）の見張りが掛からない時が残っていた）：
  //   控えの誰かが本人の三・五m 内に二秒いて、組が道（path）のままなら、同じ道の斬り合い（_bridgeFight）に入れる。六m 離れれば道の続きへ戻る（人は足さない・字は足さない・?k1227rf=0 で前）
  if (!/[?&]k1227rf=0(&|$)/.test(globalThis.location?.search || '')) {
    const up3 = takato.update, RF2 = !/[?&]k1227rf2=0(&|$)/.test(globalThis.location?.search || ''), RF3 = !/[?&]k1227rf3=0(&|$)/.test(globalThis.location?.search || '');
    takato.update = function (rt, dt) {
      const r = up3.call(this, rt, dt), F = rt.flags, me = rt.player?.u, b = F.reserveDef;
      // 12/27 07:00 UTC（act bot --mobile 0650 の 111秒★ 同じ小山田大学が path・行き先18m のまま本人のそば六秒）：道の斬り合いの印（_bridgeFight）が立ったまま
      //   道順の続き（marchRoute）が path に戻すと、印が立っている間はこの見張りが掛からなかった。号令が path なら印の有無に関わらず数える（?k1227rf2=0 で前）
      if (!me?.alive || rt.over || F.ending || F.niFell || !b?._route || (b._bridgeFight && !RF2) || b._routeGate || b.real?.order !== 'path' || rt.t < (F._tkRfAt || 0)) return r;
      F._tkRfAt = rt.t + 0.5;
      // 12/27 08:35 UTC（act bot --mobile 0814 の 118秒★★ 同じ小山田大学が path・焦1 のまま本人のそば六秒）：的を持っていても、その的が四m より遠いか死んでいれば
      //   本人のそばで何もしていないのと同じ。的の無い者だけでなく、遠い的を持つ者も数える（?k1227rf3=0 で前）
      const near = b.real.units.some((u) => u.alive && !u.gone && !u.fleeing && !u.downed && !u.woundOut && (!u.target || RF3 && (!u.target.alive || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) > 4)) && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 3.5 && Math.abs(u.pos.y - me.pos.y) < 3);
      if (!near) { F._tkRfT = 0; return r; }
      if (!F._tkRfT) { F._tkRfT = rt.t; return r; }
      if (rt.t - F._tkRfT >= 2) { F._tkRfT = 0; b._bridgeFight = true; b.order({ id: 'assault', form: 'column' }); }
      return r;
    };
  }
  // 12/27 06:45 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0641 の 326秒★★『仁科盛信の旗本』7人が attack・行き先無のまま主殿の戸口 (-12,2) で
  //   六組重なる・qualityAbstract5・散らし17秒前＝散らしても寄り直す）：主殿の旗本と居所の侍は持ち場を守る組（noAI・fixed）で、遠くの考えの間引きの間は
  //   押し合いを通らず同じ的へ寄って一点に重なった。旗本と居所の軽い兵だけ、共通の遠い兵の重なり解き（farSeparate・0.25m ずつ・歩ける所だけ）を通す
  //   （人は足さない・字は足さない・持ち場と的は変えない・?k1227hs=0 で前）
  if (!/[?&]k1227hs=0(&|$)/.test(globalThis.location?.search || '')) {
    const up4 = takato.update, HS2 = !/[?&]k1227hs2=0(&|$)/.test(globalThis.location?.search || ''), HS3 = !/[?&]k1227hs3=0(&|$)/.test(globalThis.location?.search || '');
    const SH = !/[?&]k1227sh=0(&|$)/.test(globalThis.location?.search || ''); const ST = !/[?&]k1227st=0(&|$)/.test(globalThis.location?.search || ''); const ST2 = !/[?&]k1227st2=0(&|$)/.test(globalThis.location?.search || '');
    const SK = !/[?&]k1227sk=0(&|$)/.test(globalThis.location?.search || ''); const HS4 = /[?&]k1227hs4=1(&|$)/.test(globalThis.location?.search || '');   // 12/27 19:40：重さの関所（帳との照らし）が済むまで既定は切（?k1227hs4=1 で入）
    const HY = /[?&]k1227hy=1(&|$)/.test(globalThis.location?.search || '');   // 同じく既定は切（?k1227hy=1 で入）
    const HB = !/[?&]k1227hb=0(&|$)/.test(globalThis.location?.search || ''); const HB2 = !/[?&]k1227hb2=0(&|$)/.test(globalThis.location?.search || '');
    takato.update = function (rt, dt) {
      const r = up4.call(this, rt, dt), F = rt.flags;
      if (rt.over || !rt.army?.farSeparate || rt.t < (F._tkHsAt || 0)) return r;
      F._tkHsAt = rt.t + 0.35;
      for (const g of rt.army.groups) {
        // 12/27 07:45 UTC（act bot --mobile 0703-2 の 441秒★★『味方の新手』11人が hold・行き先13m のまま (-38,21) で二十一組重なる・qualityAbstract9）：
        //   hold の遠い兵は共通の重なり解き（army_move.js k1252sep）を通らない。味方の新手は城の守りでなく待ちの立ち番なので、共通の g._sepHold を立てて
        //   hold のまま 0.25m ずつ離す（天王寺・鴫野と同じ口・人は足さない・持ち場は変えない・?k1227sh=0 で前）
        if (SH && !g._sepHold && g.team === rt.player?.u?.team && /味方の新手/.test(g.name || '')) g._sepHold = true;
        // 12/27 07:05 UTC（act bot --mobile 0617 の 231秒★★『三の丸の鉄砲（塀の上）』6人が退き道の行き先1m のまま (15,4) で六組重なる・qualityAbstract5）：退く鉄砲も同じく通す（?k1227hs2=0 で前）
        // 12/27 08:50 UTC（act bot --mobile 0841 の 451秒★★『武田の曲輪の備え b1 二』14人が attack・行き先無のまま (36,−52) で十五組重なる・qualityAbstract14・散らし2秒前／
        //   0011 の 241秒 b2 二 も同じ）：曲輪の備えの攻めの遠い兵も押し合いを通らず同じ的へ寄って重なった。攻め（attack）の時だけ同じ重なり解きを通す（待つ時の持ち場は動かさない・?k1227hs3=0 で前）
        // 12/27 17:10 UTC（act bot --mobile 1659 の 612秒★★『武田の搦手の備え 1 二』16人が attack・行き先2m のまま (-92,−50) で十三組重なる・qualityAbstract14・散らし4秒前）：
        //   搦手の備えの攻めも曲輪の備えと同じ根（押し合いを通らず同じ的へ寄る）。同じ解きを通す（12/27 18:10 に高さの見張りを足して既定へ・?k1227hs4=0 で前）
        const kuruwaAtk = HS3 && g.order === 'attack' && (HS4 ? /^武田の(曲輪|搦手)の備え/ : /^武田の曲輪の備え/).test(g.name || '');
        // 12/27 10:30 UTC（act bot --mobile 1012-2 の 351秒★★『武田の曲輪の備え a2 二』19人が attack・行き先3m のまま (-15,50) で十四組重なる・散らし1秒前／
        //   1012 の 541秒★★『味方の新手』5人が hold のまま (20,-40) で三組重なる・散らし17秒前）：共通の重なり解きは歩みの速さ 0.3 より遅い者だけを離すが、
        //   塀や人に押し付いて歩けない者は速さだけ残って位置が動かず、解きから外れていた。一・五秒で〇・一五m も動かない者は止まっていると見て、速さを見ずに同じ解きを通す
        //   （0.25m ずつ・歩ける所だけ・人は足さない・持ち場と的は変えない・味方の新手も同じ・?k1227st=0 で前）
        // 12/27 10:45 UTC（act bot --mobile 1035 の 296秒★★『大手の後続（織田の後備え）』18人が attack・行き先5m のまま大手門の外 (82,−8) で十八組重なる・散らし3秒前）：
        //   攻める味方の組も、止まっている遠い兵だけ同じ解きを通す（?k1227st2=0 で前）
        const newRsv = ST && g.team === rt.player?.u?.team && (/味方の新手/.test(g.name || '') || ST2 && g.order === 'attack');
        if (!g.count || !kuruwaAtk && !newRsv && !(HS2 ? /^(仁科盛信の(旗本|居所)|三の丸の鉄砲)/ : /^仁科盛信の(旗本|居所)/).test(g.name || '')) continue;
        for (const v of g.units) {
          if (!v.alive || !v.qualityAbstract || v.isPlayer || v.downed || v.climb || v.perch || v.fleeing || v.swing) continue;
          let still = false;
          if (ST && (kuruwaAtk || newRsv)) {
            const k = v._tkStP || (v._tkStP = { x: v.pos.x, z: v.pos.z, t: rt.t });
            if (Math.hypot(v.pos.x - k.x, v.pos.z - k.z) > 0.15) { k.x = v.pos.x; k.z = v.pos.z; k.t = rt.t; } else still = rt.t - k.t >= 1.5;
            if (newRsv && !still) continue;   // 新手は止まっている者だけ（歩く者は共通の解きに任せる）
          }
          // 12/27 17:00 UTC（act bot --mobile 1649 の 421秒★★『味方の新手』11人が hold・行き先9m・持ち場11 のまま (7,29) で十八組重なる・散らし10秒前）：
          //   離してもずれを持たず（keep 無し）持ち場へ歩き戻って重なり直した。待つ新手だけ、離した分のずれ（1.2m まで・共通の _farSepO）を持ち場に足す（?k1227sk=0 で前・紙 docs/specs/takato_sk_1227.md）
          const kp = SK && newRsv && g.order === 'hold';
          // 12/27 18:10 UTC（17:38 の未の行）：共通の farSeparate は真っすぐ離す時だけ高さの差を見ず、崖の縁の搦手・曲輪の備えが 0.25m で坂の下へ落ちうる。
          //   攻める備えだけ、離した後に高さが 0.6m より変われば元の所へ戻す（離さないのと同じ＝前の通り・共通の部品は触らない・?k1227hy=0 で前・紙 docs/specs/takato_hy_1227.md）
          const yg = HY && kuruwaAtk, ox = v.pos.x, oy = v.pos.y, oz = v.pos.z;
          if (still && v.vel && Math.hypot(v.vel.x, v.vel.z) >= 0.3) { const vx = v.vel.x, vz = v.vel.z; v.vel.x = v.vel.z = 0; rt.army.farSeparate(v, kp); v.vel.x = vx; v.vel.z = vz; }
          else rt.army.farSeparate(v, kp);
          if (yg && Math.abs(v.pos.y - oy) > 0.6) { v.pos.x = ox; v.pos.y = oy; v.pos.z = oz; F._tkHyN = (F._tkHyN || 0) + 1; }
        }
      }
      // 12/27 07:55 UTC（act bot --mobile 0703-2 の 470秒★★『仁科盛信の旗本』の侍が押し合い〔押1〕・的無しのまま本人の三・五m 内で六秒・三度）：
      //   持ち場の旗本は押し合いで詰まると的を探し直さなかった。本人の三・五m 内に二秒的無しで居る旗本・居所の者は、五m 内の味方の兵を的にし、
      //   居なければ本人を狙う者が二人より少ない時だけ本人を的にする（強さはそのまま・人は足さない・字は足さない・?k1227hb=0 で前）
      const me = rt.player?.u;
      if (HB && me?.alive && !me.noTarget) {
        let onMe = -1;
        for (const g of rt.army.groups) {
          // 12/27 08:00 UTC（0753 の 612秒★★『塀の裏の城方の鉄砲衆』『櫓の鉄砲組』も押し合い〔押1〕・的無しで本人の二・八m に六秒）：待つ（hold）でない城方の組は皆同じく通す（?k1227hb2=0 で前）
          if (!g.count || g.team === me.team || g.civ || !(HB2 ? g.order !== 'hold' : /^仁科盛信の(旗本|居所)/.test(g.name || ''))) continue;
          for (const v of g.units) {
            if (!v.alive || v.noTarget || v.isStruct || v.reload || v.fleeing || v.downed || v.target || v.atk || Math.abs(v.pos.y - me.pos.y) > 3 || Math.hypot(v.pos.x - me.pos.x, v.pos.z - me.pos.z) > 3.5) { if (v) v._tkHbT = 0; continue; }
            if (!v._tkHbT) { v._tkHbT = rt.t; continue; }
            if (rt.t - v._tkHbT < 2) continue;
            v._tkHbT = 0;
            let tg = rt.army.nearestEnemy?.(v, 5, (o) => !o.isPlayer && !o.fleeing && !o.isStruct && !rt.army.wallBetween(v.pos, -1, o.pos));
            if (!tg) {
              if (onMe < 0) { onMe = 0; for (const o of rt.army.units) if (o.alive && o.target === me) onMe++; }
              if (onMe < 2) { tg = me; onMe++; }
            }
            if (tg) { v.target = tg; v.aiT = Math.min(v.aiT || 0, 0.3); }
          }
        }
      }
      return r;
    };
  }
}
