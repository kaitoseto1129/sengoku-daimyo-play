// 部隊（butai.js）：攻城・砦・山岳戦の RTS 指揮で使う「部隊」の土台。
// docs/siege-plan.md 2 章・6 章 S1。ほかの筋（rts.js・gunbai.js など）は、この形を触らず
// makeButai と B.order・B.stat だけを使う（筋 B の持ち場。ほかのファイルは直さない）。
//
// 部隊は名目の兵数（nominal）を持ち、見た目は二つの形を行き来する：
//   ・本物（real）：rt.army の Group（今までの Unit・戦い）。討たれると名目が減る
//   ・軽い（light）：world.addDistantArmy の大軍（数だけで押し合う）。近く・戦っている部隊だけ本物にする
// 本物の兵の合計は BUTAI_REAL_CAP（235）まで。切り替えは light.take/give で同じ場所の兵を入れ替えるだけなので、
// 兵が消えたり増えたりしない（名目の数はいつも real.count + lightCount() に等しい）。

import { MEM_BUDGET } from './device_tier.js';
export const BUTAI_REAL_CAP = Math.min(235, MEM_BUDGET.real ?? 235);   // 11/20 記憶の予算（device_tier.js）

// 部隊の兵科 → 軽い大軍（addDistantArmy）の種類
const LIGHT_KIND = { ashigaru: 'spear', samurai: 'spear', busho: 'spear', cavalry: 'cavalry', gun: 'gun', bow: 'bow' };
const MIX_KEYS = ['ashigaru', 'samurai', 'gun', 'bow', 'cavalry'];

// o.mix（{ ashigaru, samurai, gun, bow, cavalry } の割合）を足して 1 になる形に。無い・空なら null（今までどおり一つの兵種）
function normMix(m) {
  if (!m) return null;
  let t = 0;
  for (const k of MIX_KEYS) t += Math.max(0, m[k] || 0);
  if (t <= 0) return null;
  const o = {};
  for (const k of MIX_KEYS) o[k] = Math.max(0, m[k] || 0) / t;
  return o;
}

function realTotal(rt) {
  let n = 0;
  for (const b of rt.butai || []) if (b.real) n += b.real.count;
  for (const g of rt.army?.groups || []) if (g._ownerB) n += g.count;   // 11/21 K590②：部隊から分けた騎馬の塊（online/army4k.js）も本物の枠に数える
  return n + (rt.__perchReal || 0);   // 櫓の上の守り（perch.js）の本物も枠に数える
}

// 11/21 K590②（cloud-32・オンライン 4,000 vs 4,000）：戦が rt.butaiRealCap を決めていれば、その数を部隊の本物の合計の上限に（オンラインの試合だけ。筋書きの戦は 235 のまま）。
//   一人ずつ考える本物は今まで通り units.js の REALCAP（高 250）までで、あふれた者は farSim（GPU 任せの軽い扱い）。霧の手前に見せかけの兵を出さず、近くの大軍を本物の人形で見せる（flat_rule.js）
const realCapB = (rt) => rt.butaiRealCap ?? BUTAI_REAL_CAP;
// 12/12 クラウドし（重さ・全戦・kaito 12/12「ぬるぬる」）：本物の兵を備の外の片付け（fujin_place.js freeRoom → depth_reserve.js pruneFar・real_focus.js の眠らせ）が
//   外すと、備は 1.2 秒後にまた作り直し、片付けがまた外す輪になっていた（稲葉山：大手の備・東の尾根道の備の本物 4 人ずつを 420 秒に 2,768 人作っては外す＝
//   兵を作る手間 2.8 秒・一コマ最大 40 人）。外から無傷で外された時は 20 秒は作り直さない（自分の shrinkReal で外した兵は数えない）。?bkoff=0 で前
const GROW_Q = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;   // 携帯（touch.js の isTouch と同じ見分け）
const BKOFF = !(typeof location !== 'undefined' && /[?&]bkoff=0\b/.test(location.search));
const OWN_SHRINK = new WeakSet(), EXT_SEEN = new WeakSet();   // 兵に新しい字を足さない（兵の形 UnitShape を割らない）

let nextId = 1;

const K1225SH = typeof location === 'undefined' || !/[?&]k1225gh=0(&|$)/.test(location.search);
export class Butai {
  constructor(rt, o = {}) {
    this.rt = rt;
    this.id = nextId++;
    this.name = o.name || '';
    this.general = o.general || null;
    this.kind = o.kind || 'ashigaru';
    this.mix = normMix(o.mix);     // 本物の兵種を割合で混ぜる（備。sonae.js）。無ければ kind 一つ
    this.nearReal = o.nearReal ?? 60;   // 近い・戦っている時の本物の数（備は 40）
    this.farReal = o.farReal ?? 12;     // 遠い時の本物の数
    this.sonae = null;             // 備（sonae.js）が包む時、その備。外から状態を読む
    this.taishoU = null;           // 侍大将の本物（u.keep。shrinkReal で戻さない）
    this._clashAt = -99;           // lightClash で最後に当たった時（備の「交戦中」）
    this.team = o.team ?? 0;
    this.faction = o.faction || (this.team === 0 ? 'oda' : 'takeda');
    this.armor = o.armor || 0;
    this.flag = o.flag || this.faction;
    this.generalHorse = !!o.generalHorse;   // 11/16 K338：名のある将を馬に乗せる
    this.look = o.look || null;    // 兵の見た目の上書き（鉢巻・僧兵など。o に混ぜる）
    this.nominal = Math.max(1, Math.round(o.nominal || 100));
    this.lost = 0;                 // 討ち減らされた数（名目 - lost = 今いる数）
    this.morale = o.morale ?? 100;   // 撤退中の部隊など初めから士気が低い備は o.morale で渡す（既定は今までどおり100）
    this.fatigue = o.fatigue ?? 0;   // 0〜1（既定は今までどおり0）
    this.pos = { x: (o.at && o.at.x) || 0, z: (o.at && o.at.z) || 0 };
    this.facing = o.facing || 0;
    this.route = o.route || null;  // [{x,z}, …]（castle_plan.js の道。今は持つだけ）
    this.routeIdx = 0;
    this.cmd = { id: 'hold', to: null, target: null, form: 'line' };
    this.real = null;              // 本物の Group（rt.army）
    this.light = null;             // 軽い大軍（world.addDistantArmy の戻り値）
    this.state = 'light';
    this._swT = 0;
    this._prevRealAlive = 0;
    // 軽い兵は道を譲って地図の端を越すことがある。本物へ替える前に置き場を確かめる。
    this._canSpawn = (x, z) => {
      const W = this.rt.world, lim = (W.def.moveLim || 176) - 1;
      return Math.abs(x) <= lim && Math.abs(z) <= lim && W.walkable(x, z);
    };
    this.maxReal = o.maxReal ?? null;   // 本物にしてよい数の上限（null なら今まで通り 近い時 60・遠い時 12）
    this.noSwitch = !!o.noSwitch;       // true なら本物⇄軽いを自分で切り替えない（adoptGroup で組を預けた部隊）
    this.wantReal = o.wantReal ?? null; // 束28：juten.js の重点が目指す本物の数（数か null。null なら今まで通り）

    this.lightPeople = o.lightPeople || null;   // 11/21 K590②：軽い大軍の並び（人ごとの置き場・兵種）を作る関数（オンライン：pvp_army.js army4kPeople）。無ければ今まで通り
    this.lightWidth = o.lightWidth; this.lightDepth = o.lightDepth; // 山道などの備えの幅・奥行き。指定がなければ従来どおり。
    this._spawnLight();
    const cap = Math.max(0, realCapB(rt) - realTotal(rt));
    const want = Math.max(0, Math.min(o.real ?? Math.min(this.nominal, 40), this.nominal, cap));
    if (want > 0) this.growReal(want);
  }

  // ---- 数 ----
  aliveNominal() { return Math.max(0, this.nominal - this.lost); }
  realCount() { return this.real ? this.real.count : 0; }
  lightCount() {
    if (!this.light) return 0;
    const A = this.light.army;
    return Math.max(0, (A.n || 0) - (A.took || 0));
  }

  // ---- 軽い（全員ぶんの土台）を置く ----
  _spawnLight() {
    const n = this.aliveNominal();
    if (n <= 0) { this.light = null; return; }
    this.light = this.rt.world.addDistantArmy({
      x: this.pos.x, z: this.pos.z,
      w: this.lightWidth ?? Math.max(8, Math.min(46, Math.sqrt(n) * 3)), d: this.lightDepth ?? 8,
      count: n, facing: this.facing, armor: this.armor || 0x2a2622, flag: this.flag,
      seed: this.id * 97 + 3, kind: this.mix ? 'mixed' : (LIGHT_KIND[this.kind] || 'mixed'), host: false,
      ...(this.lightPeople ? { people: this.lightPeople(this) } : {}),
    });
    this.light.army.butai = true; this.light.army.butaiRef = this;   // butaiRef：depth_real.js が本物を自分で出す備（realMax）を見分ける   // world.shyTick：近づかれても消さず、下がって間を取るだけ
  }

  // ---- 本物⇄軽いの切り替え（235 の枠を守る。同じ場所の兵を入れ替えるだけで数は変わらない） ----
  // 画面の外か、カメラから 90m より遠い所なら true を返す関数（カメラが無い・戦の始まりの幕の間は null＝今まで通り）
  _hiddenFromCam(R = 90) {
    const rt = this.rt, cam = rt.camera;
    if (!cam || !cam.position || !rt.world || (rt.t || 0) < 2) return null;
    if (rt.flags && rt.flags.match && rt.flags.match.curtain) return null;
    const V = (this._v3 ||= new cam.position.constructor()), cx = cam.position.x, cz = cam.position.z, R2 = R * R;
    cam.updateMatrixWorld?.();
    return (x, z) => {
      const dx = x - cx, dz = z - cz;
      if (dx * dx + dz * dz >= R2) return true;
      V.set(x, rt.world.heightAt ? rt.world.heightAt(x, z) + 1 : 1, z).project(cam);
      return !(V.z < 1 && Math.abs(V.x) < 1.1 && Math.abs(V.y) < 1.1);
    };
  }
  growReal(k) {
    const rt = this.rt;
    k = Math.max(0, Math.min(Math.round(k), this.aliveNominal() - this.realCount()));
    if (k <= 0) return 0;
    const room = realCapB(rt) - realTotal(rt);
    k = Math.min(k, Math.max(0, room));
    if (k <= 0) return 0;
    // 崩れて逃げた本物の組へは足さない（足した兵もすぐ逃げて消え、名目が勝手に減り続ける）。
    // 皆いなくなっていれば、新しい組として出し直す。まだ逃げている者がいる間は待つ
    if (this.real && (this.real.routed || this.real.order === 'flee')) {
      if (this.real.count) return 0;
      this.real.butai = null; this.real = null; this._named = false;
    }
    // K285 の noFake の戦は軽い兵が空の入れ物（army.empty）なので、軽い兵から替えずに隊の広さの中へ本物を出す（替えられずに一人も出ない、を防ぐ）
    const light = this.light && !this.light.army?.empty ? this.light : null;
    // 11/22 K629 ⑫（kaito「兵が急に湧く」）：替えは、カメラの画面の内で 90m 内の兵にはしない（画面の外か遠くの兵だけ替える）。
    //   見える所で軽い兵が本物に替わる瞬間が「湧く」に見える。替えられなかった兵は軽いまま残り、次（1.2 秒後）に画面の外へ出てから替わる
    const hidden = this._hiddenFromCam();
    let pts = light ? light.take(this.pos.x, this.pos.z, k, 1e9, null, hidden ? (x, z) => this._canSpawn(x, z) && hidden(x, z) : this._canSpawn) : [];
    // 場外の軽い兵を出してから引き戻さない。替えられる兵だけを同じ場所に出す。
    if (light) { k = pts.length; if (!k) return 0; }
    const need = k - pts.length;
    // 11/20 クラウド（④湧き出し・箕作の坂の守り：軽い兵の無い戦で、斬り合いで減った分の継ぎ足しが本人の十五〜二十 m で一人ずつ現れていた）：
    //   戦が始まった後（二秒より後）、本人が六十二 m 内にいる間に出す本物は、本人から遠い側の六十六 m 先で出して持ち場へ歩かせる。そこが歩けなければ今は足さない
    let cx = this.pos.x, cz = this.pos.z;
    const PU = rt.player?.u;
    if (!light && need > 0 && (rt.t || 0) > 2 && PU?.alive) {
      const dx = this.pos.x - PU.pos.x, dz = this.pos.z - PU.pos.z, d = Math.hypot(dx, dz);
      if (d < 62) {
        const L = d || 1, ux = d > 0.5 ? dx / L : -Math.sin(this.facing), uz = d > 0.5 ? dz / L : -Math.cos(this.facing);
        let ok = false;
        for (const a of [0, 0.5, -0.5, 1, -1]) {
          const c = Math.cos(a), sn = Math.sin(a), vx = ux * c - uz * sn, vz = ux * sn + uz * c;
          const qx = PU.pos.x + vx * 66, qz = PU.pos.z + vz * 66;
          if (this._canSpawn(qx, qz) && Math.hypot(qx - this.pos.x, qz - this.pos.z) < 70 && !rt.army.wallBetween?.({ x: qx, z: qz }, -1, this.pos)) { cx = qx; cz = qz; ok = true; break; }
        }
        if (!ok) return 0;
      }
    }
    const spr = Math.max(3, Math.sqrt(need) * 1.6);   // 11/17 軽い兵が無い時、三m四方に九人も出すと0.5mより近く重なって止まる。人数に応じて広げる
    const sw = this.light && !light ? (this.lightWidth ?? 12) : spr, sd = this.light && !light ? (this.lightDepth ?? 6) : spr;
    const fx = Math.sin(this.facing), fz = Math.cos(this.facing);
    // 11/18 夜50-23（箕作 act bot：丹羽の東の仕寄りの本物が戦場の端の外 (165,-221)〜(165,-244) に出て、端へ一息に23〜46m 引き戻された）：
    //   軽い兵が無い戦（noFake）で隊の広さの中へ出す所も、端の内・歩ける所だけにする（五回試して駄目なら隊の要へ寄せる）
    for (let i = 0; i < need; i++) {
      let x = cx, z = cz;
      for (let tr = 0; tr < 5; tr++) {
        const a = (Math.random() - 0.5) * sw, b = (Math.random() - 0.5) * sd, qx = cx + a * fz + b * fx, qz = cz - a * fx + b * fz;
        if (this._canSpawn(qx, qz)) { x = qx; z = qz; break; }
      }
      if (!this._canSpawn(x, z)) { const L = (rt.world.def.moveLim || 176) - 4; x = Math.max(-L, Math.min(L, x)); z = Math.max(-L, Math.min(L, z)); }
      pts.push({ x, z, yaw: this.facing, i: -1 });
    }
    if (!this.real) {
      this.real = rt.army.addGroup({
        team: this.team, faction: this.faction, name: this.name, order: 'hold', formation: 'line',
        anchor: { x: this.pos.x, z: this.pos.z }, facing: this.facing, morale: this.morale,
      });
      this.real.butai = this;
      if (this.powK) { this.real.dmgMult = (this.real.dmgMult || 1) * this.powK; this.real.defMult = (this.real.defMult || 1) * (this.guardK || 1); }   // オンラインの武将の能力（online/bushou_power.js）
      if (this.holdStay) this.real.stay = true;   // 11/17 本物は遅れて出来るので、戦の定義が付けた「持ち場に留める」をここで渡す
      // 出したての本物の組は、ここまでの下知（assault・attack 等）を知らず常に 'hold' で始まる。
      // 下知を出した時に本物がまだ居なかった隊（遠くで軽いまま号令を受けた）が、本物に替わっても
      // 'hold' のまま・g.assault も付かずに立ち尽くす（確かめで見つけた「道があるのに20秒動かない兵」）。
      // 今の下知（this.cmd）をここで本物の組にも掛け直す
      this.order(this.cmd);
    }
    // 将の名は部隊の一人だけに付ける（全員に付くと皆が名のある武将になる）
    // mix がある時は、今の本物の兵種の数と割合の差がいちばん大きい兵種から順に出す（侍大将は busho）
    let cnt = null;
    if (this.mix) { cnt = {}; for (const u of this.real.units) if (u.alive) cnt[u.type] = (cnt[u.type] || 0) + 1; }
    let tot = cnt ? this.real.count : 0;
    const pickType = () => {
      if (!this.mix) return this.kind;
      let best = 'ashigaru', bd = -1e9;
      for (const k of MIX_KEYS) { const d = this.mix[k] * (tot + 1) - (cnt[k] || 0); if (this.mix[k] > 0 && d > bd) { bd = d; best = k; } }
      cnt[best] = (cnt[best] || 0) + 1; tot++;
      return best;
    };
    let gi = -1;
    const list = pts.map((p, i) => {
      const named = i === 0 && this.general && !this._named;
      if (named) gi = i;
      return {
        type: named && this.mix ? 'busho' : pickType(), n: 1,
        o: { ...(this.look || {}), ...(named && this.generalHorse ? { horse: true } : {}), x: p.x, z: p.z, heading: p.yaw ?? this.facing, armor: named ? undefined : this.armor ? shadeSoldier(this.armor, i) : undefined, flag: this.flag, name: named ? this.general : undefined },
      };
    });
    if (this.general && list.length) this._named = true;
    const made = rt.army.spawn(this.real, list);
    // K1538 一揆の得物は units.js spawnSteps の一か所で（look.ikkiEmono が o に入る・12/31 17 UTC クラウドさ）
    made.forEach((u, i) => { u._btIn = true; if (this.light && pts[i] && pts[i].i >= 0) u.wkFrom = { A: this.light, i: pts[i].i }; });   // _btIn：遠くの軽い備が本物に替わる兵（spawn_hide は端から歩かせない・12/15）
    // 侍大将は本物から外さない（遠くでも軽い兵へ戻さない）。備（mix）は旗持ちも
    if (gi >= 0 && made[gi]) { made[gi].keep = true; this.taishoU = made[gi]; }
    if (this.mix) for (const u of made) if (u.banner) u.keep = true;
    if (!this.real.leader) {
      const lead = this.real.units.find((u) => u.type === 'busho') || this.real.units.find((u) => u.type === 'samurai');
      if (lead) this.real.leader = lead;
    }
    this.state = 'real';
    this._prevRealAlive = this.real.count;
    return made.length;
  }

  shrinkReal(k) {
    if (!this.real) return 0;
    const P = this.rt.player && this.rt.player.u;
    // 11/18 夜50-47 K210：生きている名のある将の供回り（officerGuard）は軽い兵へ戻さない。将は残る（keep）ので、戻すと
    //   lord_retinue.js が半秒後にまた足し、稲葉山で 120 秒に約430人を作っては戻していた
    const alive = this.real.units.filter((u) => u.alive && !u.isPlayer && !u.keep && !(u.officerGuard && u.officerGuard.alive && !u.officerGuard.gone));
    // 12/25 mi-d K153/K285（kaito「映っている兵が消えるのは一度でも不可」）：画面に映っている本物（霧の手前・150m 内）は軽い兵へ戻さない。画面の外へ出てから戻す。?k1225gh=0 で前
    //   今は模擬合戦（対戦）だけ。筋書きの戦は姉川の重さの帳が +18% と出たので、筋書きの近づく試しを通す時に入れる
    if (K1225SH && this.rt.flags && this.rt.flags.match) { const hid = this._hiddenFromCam(Math.min(150, (this.rt.world?.scene?.fog?.far || 200) * 0.75)); if (hid) for (let i = alive.length - 1; i >= 0; i--) if (!hid(alive[i].pos.x, alive[i].pos.z)) alive.splice(i, 1); }
    k = Math.min(Math.round(k), alive.length);
    if (k <= 0) return 0;
    // 自分から遠い者から軽いへ戻す（近くの戦いは崩さない）
    alive.sort((a, b) => {
      const da = P ? Math.hypot(a.pos.x - P.pos.x, a.pos.z - P.pos.z) : 0;
      const db = P ? Math.hypot(b.pos.x - P.pos.x, b.pos.z - P.pos.z) : 0;
      // K708 に足す：鉄砲・弓の備は、その兵種の者を最後まで本物に残す（遠い備の本物が槍と侍だけになり、一斉射で本物の弾・矢が一つも飛ばなかった）
      const ka = (this.kind === 'gun' || this.kind === 'bow') && a.type === this.kind ? 1 : 0, kb = (this.kind === 'gun' || this.kind === 'bow') && b.type === this.kind ? 1 : 0;
      if (ka !== kb) return ka - kb;
      return db - da;
    });
    let n = 0;
    for (let i = 0; i < k; i++) {
      const u = alive[i];
      if (u.wkFrom && u.wkFrom.A === this.light && u.wkFrom.A.give) u.wkFrom.A.give(u.wkFrom.i);
      OWN_SHRINK.add(u);
      this.rt.army.despawn(u);
      n++;
    }
    if (!this.real.count) this.state = this.light ? 'light' : 'gone';
    this._prevRealAlive = this.real.count;
    return n;
  }

  // ---- 軽い部隊どうしの数の戦い（正面で押し合う二つの部隊を、毎コマ少しずつ減らす） ----
  static lightClash(a, b, dt, k = 1) {
    if (!a || !b) return;
    const an = a.aliveNominal(), bn = b.aliveNominal();
    if (an <= 0 || bn <= 0) return;
    const ra = Math.max(0.15, (a.morale / 100) * (1 - a.fatigue * 0.4));
    const rb = Math.max(0.15, (b.morale / 100) * (1 - b.fatigue * 0.4));
    // powK・guardK：オンラインの武将の能力（online/bushou_power.js・11/21）。筋書きの戦では付かないので1のまま
    const pa = ra * Math.sqrt(an) * (a.powK || 1), pb = rb * Math.sqrt(bn) * (b.powK || 1);
    const rate = 0.6 * k * dt;
    const da = Math.min(an, rate * (pb / (pa + pb)) * an * 0.08);
    const db = Math.min(bn, rate * (pa / (pa + pb)) * bn * 0.08);
    a.lost = Math.min(a.nominal, a.lost + da); b.lost = Math.min(b.nominal, b.lost + db);
    // 千人の備が十人失うのと、十人の組が一人失うのを同じ損にしない。
    const ma = 85 * da / a.nominal / (a.guardK || 1), mb = 85 * db / b.nominal / (b.guardK || 1);
    a.morale = Math.max(5, a.morale - ma); b.morale = Math.max(5, b.morale - mb);
    if (a.real && a.real.count) a.real.morale = Math.max(5, a.real.morale - ma);
    if (b.real && b.real.count) b.real.morale = Math.max(5, b.real.morale - mb);
    a._clashAt = b._clashAt = a.rt.t || 0;
  }

  // ---- 下知 ----
  order(cmd) {
    this.cmd = { id: cmd.id, to: cmd.to || null, target: cmd.target || null, form: cmd.form || this.cmd.form };
    const g = this.real, L = this.light;
    const id = cmd.id;
    if (id === 'move' || id === 'charge') {
      const to = cmd.to;
      if (to) {
        const face = Math.atan2(to.x - this.pos.x, to.z - this.pos.z);
        if (g) {
          g.dest = { x: to.x, z: to.z }; g.facing = face;
          // 持ち場の隊（g.siegeAI。siege_ai.js の下知）は ai.js の頭を持たない（F4）。
          // 'attack' のままだと dest が使われず、出撃の下知のまま道の途中で動かなくなる
          // （確かめで見つけた「行き先があるのに20秒動かない兵」）。'move' の歩みで寄せ、着いたら 'attack' にする
          if (id === 'charge' && g.siegeAI) {
            g.order = 'move'; g.speed = Math.max(g.speed || 3, 3.4);
            g.onArrive = (gg) => { gg.order = 'attack'; gg.aggro = Math.max(gg.aggro || 0, 8); gg.seekRange = Math.max(gg.seekRange || 0, 45); };
          } else {
            g.order = id === 'charge' ? 'attack' : 'move';
            g.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { x: to.x, z: to.z }; };
            // 11/21 K590②（cloud-32・司令塔：模擬合戦で8隊が持ち場に戻ったまま）：'attack' は dest を使わず、兵は持ち場（anchor）へ戻っていた。
            //   オンラインの隊（this.pvp）だけ、かかれの行き先へ持ち場ごと移す（筋書きの戦の隊は今まで通り）
            if (id === 'charge' && this.pvp) { g.anchor = { x: to.x, z: to.z }; g.stay = false; }
            // 11/21 cloud-26（online_pvp：本人の「此処へ」が斬り合いの所から動かなかった）：オンラインの隊は、動けの行き先へも持ち場ごと移す（持ち場が元のままだと兵が元へ引かれ、取り付いた敵から離れなかった）
            if (id === 'move' && this.pvp) { g.anchor = { x: to.x, z: to.z }; g.stay = false; }
          }
        }
        // オンラインの隊（this.pvp）の軽い大軍は本物の歩み（3.4m/秒）で進める（既定の 1.3m/秒では 80m に一分かかり、命令の後も止まって見えた・48）
        if (L) L.moveTo(to.x, to.z, this.pvp ? Math.max(0.5, Math.hypot(to.x - this.pos.x, to.z - this.pos.z) / (id === 'charge' ? 4.5 : 3.4)) : undefined, { charge: id === 'charge' });
      }
    } else if (id === 'attack') {
      if (g) { g.order = 'attack'; g.aggro = Math.max(g.aggro || 0, 8); g.seekRange = Math.max(g.seekRange || 0, 45); }
      // 11/21 K590②：オンラインの隊は、行き先（相手の備の居所）があれば持ち場ごとそこへ寄せる（軽い大軍も同じ所へ）
      if (this.pvp && cmd.to) { if (g) { g.anchor = { x: cmd.to.x, z: cmd.to.z }; g.dest = null; g.stay = false; } if (L) L.moveTo(cmd.to.x, cmd.to.z, undefined, { charge: true }); }
    } else if (id === 'assault') {
      // 塀・門ごしで敵に届かない（wallBetween）間、立ち尽くさず門・柵を打ちに掛かる（army_think.js の g.assault 任せ）
      if (g) { g.order = 'assault'; g.aggro = Math.max(g.aggro || 0, 8); g.seekRange = Math.max(g.seekRange || 0, 45); g.assault = this.assault || null; }
    } else if (id === 'hold') {
      if (g) { g.order = 'hold'; g.dest = null; g.anchor = { x: this.pos.x, z: this.pos.z }; }
      if (L) L.halt();
    } else if (id === 'retreat') {
      const to = cmd.to;
      if (g) { g.order = 'move'; g.dest = to || { x: this.pos.x, z: this.pos.z }; g.speed = Math.max(g.speed || 3, 3.2); }
      if (L) { if (to) L.moveTo(to.x, to.z, undefined, { back: true }); else L.retreat(12); }
    }
    if (cmd.form) this.setForm(cmd.form);
  }
  setForm(f) {
    if (this.real) this.real.formation = f;
    this.cmd.form = f;
  }

  // ---- 毎コマ ----
  update(dt) {
    const rt = this.rt;
    if (this.real && this.real.count) {
      const aliveN = this.real.count;
      let diedNow = Math.max(0, this._prevRealAlive - aliveN);
      // K587（12/02 kaito2 毎時・南12北2）：オンラインの隊は、本物どうしの斬り合いの討ちを名目へ meleeK 倍だけ数える（本人の討ち・弾・矢は一人＝一人）。
      //   本物は本人の近くの隊に多く配られ、本物の斬り合いは軽い押し合い（lightClash）より名目を多く削るので、本人の側の前の隊だけ強くなっていた（両軍同じ決まり）
      if (this.meleeK != null && this.real._meleeDead) { const m = Math.min(this.real._meleeDead, diedNow); diedNow -= m * (1 - this.meleeK); this.real._meleeDead = 0; }
      this.lost = Math.min(this.nominal, this.lost + diedNow);
      this._prevRealAlive = aliveN;
      // K587（12/05 iMac・50戦で南32北16）：オンラインの隊の本物の士気は、名目の減りに応じた上限を超えない（軽い押し合い lightClash の下げと同じ 85×減り÷名目。両軍同じ決まり）
      if (this.pvp && this.nominal) { const cap = Math.max(5, 100 - 85 * this.lost / this.nominal / (this.guardK || 1)); if (this.real.morale > cap) this.real.morale = cap; }
      this.morale = this.real.morale;
      const c = this.real.center();
      this.pos.x = c.x; this.pos.z = c.z; this.facing = this.real.facing;
      // 11/21 cloud-37（48 の見つけ・オンラインの隊）：本物がいる間、軽い大軍が本物の真ん中から 8m より離れたら寄せる
      //   （軽い大軍だけ行き先に先に着き、本物が尽きた時・本物を出し直した時に部隊の居所が二十 m 跳んだ）
      if (this.pvp && this.light && this.light.army && this.light.army.off) {
        const A = this.light.army, gp = A.mesh ? A.mesh.position : { x: 0, z: 0 };
        const lx = gp.x + (A.cx || 0) + A.off.x, lz = gp.z + (A.cz || 0) + A.off.z, dd = Math.hypot(c.x - lx, c.z - lz);
        if (dd > 8) { const k = Math.min(1, (dd - 8) / dd + dt * 2); A.tw = null; A.off.x += (c.x - lx) * k; A.off.z += (c.z - lz) * k; }
      }
    } else if (this.real) {
      this._prevRealAlive = 0;
    }
    // 11/21 cloud-37（K580 二人の対戦の位置のずれ・48 の見つけ「将の体の無い遠い備が命令の後 50秒動かず −174 へ飛ぶ」）：
    //   本物の兵がいない間は、軽い大軍の今の中心を部隊の居所にする（前は居所が古いまま＝送る位置も比べる位置も止まり、本物を出した時に軽い大軍の所へ飛んだ）
    if (!(this.real && this.real.count) && this.light && this.light.army && this.light.army.off) { const A = this.light.army, gp = A.mesh ? A.mesh.position : { x: 0, z: 0 }; this.pos.x = gp.x + (A.cx || 0) + A.off.x; this.pos.z = gp.z + (A.cz || 0) + A.off.z; }

    // 疲れ：move/attack/charge の間は増え、hold で休めば戻る
    const busy = this.cmd.id === 'move' || this.cmd.id === 'attack' || this.cmd.id === 'charge' || this.cmd.id === 'assault';
    this.fatigue = Math.max(0, Math.min(1, this.fatigue + dt * (busy ? 1 / 70 : -1 / 35)));

    this._autoSwitch(dt);
  }

  // 235 の枠の中で、戦っている・自分の近くの部隊を優先して本物にする
  _autoSwitch(dt) {
    this._swT -= dt;
    if (this._swT > 0) return;
    this._swT = 1.2;
    if (this.noSwitch || this.aliveNominal() <= 0) return;
    const near = this._isNear();
    // 備の本物の数：近い時は nearReal、遠い時は farReal。戦が maxReal を決めていれば、それを上限に
    const cap = this.maxReal ?? Infinity;
    // 束28：wantReal（数か null）があれば、juten.js の重点がそれを目指す。null なら今のまま
    const want = this.wantReal != null
      ? Math.min(this.aliveNominal(), this.wantReal, cap)
      : Math.min(this.aliveNominal(), near ? Math.min(this.nearReal, cap) : Math.min(this.farReal, cap));
    const have = this.realCount();
    if (BKOFF && this.real) {
      let ext = 0;
      for (const u of this.real.units) if (u.gone && u._shrunk && !OWN_SHRINK.has(u) && !EXT_SEEN.has(u)) { EXT_SEEN.add(u); ext++; }
      if (ext) this._extT = this.rt.t || 0;
    }
    if (want > have && !(BKOFF && this._extT != null && (this.rt.t || 0) - this._extT < 20)) {
      const room = realCapB(this.rt) - realTotal(this.rt);
      let k = Math.min(6, want - have, room);
      // 12/12 クラウドし（重さ・全戦共通・kaito 12/12「ぬるぬる」）：携帯は一コマに作る本物を一つの備の二人まで・残りは 0.1 秒後に続けて作る
      //   （稲葉山 32秒 六人を一コマで組み 61ms・越前一向の ikGrow と同じ道を全戦の既定に。出る人数と場所は同じ・揃うのが一秒ほど延びるだけ）。?apx k1212bg0 で前
      if (k > 0 && GROW_Q && (this.rt.t || 0) > 0 && !(typeof window !== 'undefined' && window.__apx?.k1212bg0)) {
        if (this.rt._bGrowT === this.rt.t) { this._swT = 0.1; k = 0; }
        else { if (k > 2) { k = 2; this._swT = 0.1; } this.rt._bGrowT = this.rt.t; }
      }
      if (k > 0) this.growReal(k);
    } else if (have > want) {
      this.shrinkReal(Math.min(6, have - want));
    }
  }
  _isNear() {
    const busy = this.cmd.id === 'attack' || this.cmd.id === 'charge' || this.cmd.id === 'assault';
    const P = this.rt.player && this.rt.player.u;
    if (!P || !P.alive) return busy;
    return busy || Math.hypot(this.pos.x - P.pos.x, this.pos.z - P.pos.z) < 70;
  }

  stat() {
    return {
      name: this.name, 兵力: this.aliveNominal(), 士気: Math.round(this.morale), 疲れ: Math.round(this.fatigue * 100),
      状態: this.state, 本物: this.realCount(), 軽い: this.lightCount(),
      ...(this.ammoPct != null ? { 弾: this.ammoPct } : {}), ...(this.cavState ? { 騎馬: this.cavState } : {}),   // K603：鉄砲の弾%・騎馬の状態（online/army4k.js）
    };
  }
}

export function makeButai(rt, o) {
  rt.butai = rt.butai || [];
  const b = new Butai(rt, o);
  rt.butai.push(b);
  return b;
}

// 今ある組（enemyGroup などで作った、兵の種類が混じった組）を、部隊の本物として預ける。
// 部隊の軽い大軍から同じ数を隠すので「名目＝本物＋軽い」は崩れない。預けた部隊は自分で本物を増やさない（noSwitch）
export function adoptGroup(b, g) {
  if (!b || !g) return b;
  b.real = g; g.butai = b;
  b.state = 'real'; b.noSwitch = true;
  b._prevRealAlive = g.count;
  if (b.light && g.count) b.light.take(b.pos.x, b.pos.z, g.count);
  return b;
}

// 軽い部隊どうしの数の戦い（正面で当てた二つの部隊を毎コマ少しずつ減らす）
export function lightClash(a, b, dt, k = 1) { Butai.lightClash(a, b, dt, k); }

// 毎コマ、全部の部隊を進める（戦の定義の update から呼ぶ）
export function butaiTick(rt, dt) {
  for (const b of rt.butai || []) b.update(dt);
}

// K629 ⑦：隊の足軽の具足を一人ごとにごくわずか（±8% の明るさ）に変える（家の色は残す）
function shadeSoldier(hex, i) {
  const k = [1, 0.94, 1.06, 0.97, 1.03, 0.92][i % 6], f = (sh) => Math.max(0, Math.min(255, Math.round(((hex >> sh) & 255) * k)));
  return (f(16) << 16) | (f(8) << 8) | f(0);
}
