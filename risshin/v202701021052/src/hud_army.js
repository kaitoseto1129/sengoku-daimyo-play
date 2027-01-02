import { famousPerson } from "./battle_welcome.js";
import { S } from "./settings.js";
import { $, setStyle, esc, setHtml, setText, ENEMY_MON } from "./hud_common.js";
import { helpSeen, firstHelp } from "./first_help.js";
import { FL } from "./floors.js";
import { simpleControls } from "./simple_controls.js";
import { CAPTURE, GATE_STATE } from "./nawabari.js";
import { sightRef, numberHint, sightScreenUnit, sightArmyMesh } from "./battle_sight.js";
import { VIEW } from "./viewport.js";
import { drawMon } from "./textures.js";
import { isEn, tr } from "./i18n.js";
import { updateTeamCards, clearTeamCards } from "./battle_cards.js";
import { K1514, k1514Show, k1514Off } from "./k1514_gauge.js";
const CNT1212_OFF = typeof location !== 'undefined' && /[?&]k1212cnt=0(&|$)/.test(location.search);
const K519 = !/[?&]k519=0(&|$)/.test(globalThis.location?.search || "");
const K1219FK_OFF = /[?&]k1219fk=0(&|$)/.test(globalThis.location?.search || "");
const K1212FR = !/[?&]k1212fr=0(&|$)/.test(globalThis.location?.search || "");   // 12/12 全戦の物差し④：同じ任務の間は敵の数の札を増やさない
// 12/27 文句表の束15（両軍の数の減り方・docs/specs/monku15_kazu_1227.md）：札の数を出す一か所で、①討死を積み上げで数える（新手が立つと減った分が戻って数が止まっていた）
//   ②戦が終わるまで敵の数を 0 にしない（0→15 と戻る）③勝ち負けが決まった後は増やさない ④一度に大きく落とさず数え下げる。?try=1 か ?mk1227q=1 の陰（?mk1227q=0 で前）
const KSEEN = new WeakSet();
const MK15 = (() => { try { const q = globalThis.location?.search || ''; if (/[?&]mk1227q=0(&|$)/.test(q)) return false; if (/[?&]mk1227q=1(&|$)/.test(q)) return true; return true; } catch (e) { return false; } })();   // 12/31 K1756-43：直しは 12/27 から main に在るのに、既定の表（index.html）へ移す行が三度ぶつかって一度も皆に出ていなかった。ここで既定を入に（?mk1227q=0 で前）
// 12/29 K1756-43（文句表 1-5-3「戦っていない間に数が勝手に減る」24戦・紙 docs/specs/k1756_m1_1229.md）：見えない所の備が崩れると、本人の周りで誰も戦っていないのに一分で数千人が落ちた（姉川 90 秒で 6,300 人）。
//   本人の十m 内に敵が居ない間は、札の数を一秒に総勢の千五百分の一（三人より小さくはしない）までで数え下げ、残りは斬り合いの間に一秒 四百分の一で追いつく。戦の数（def.force）は触らない。?k1756n=0 で前
const K1756N = !/[?&]k1756n=0(&|$)/.test(globalThis.location?.search || "");
const K1886_BAR = !/[?&]k1886=0(&|$)/.test(globalThis.location?.search || "");
const K1756P = !/[?&]k1756p=0(&|$)/.test(globalThis.location?.search || "");
// 12/31 K1756-43（「討ってもほとんど減らない」高遠 152 人倒れて 3,000→2,848・志賀 0.5%）：始まりの人数（史料）はそのまま、減り方だけを戦の進みに合わせる。
//   一人倒れるたびに、場に残る兵の一人分を総勢の見立てから引く（引ける幅は敵 35%・味方 20% まで。戦の式の方が少なければそちら）。討死の史実の数ではない。?k1756s=0 で前
const K1756S = /[?&]k1756s=0(&|$)/.test(globalThis.location?.search || "") ? 0 : 1;
const K792 = !/[?&]k792=0(&|$)/.test(globalThis.location?.search || "");   // おかしい所 792：場面替え・援軍で数が大きく増える時、一度に跳ばさず数え上げる   // おかしい所 519：両軍の人数の札を、援軍のほかは増やさない
// 11/17 owner-3（物差し④）：毎コマ同じ部品を querySelector で探していた（比叡山で4秒に83ms）。一度探して覚え、外れた・作り直された時だけ探し直す。見た目は変えない
const qsCache = new WeakMap();
function qs1(root, sel) {
  if (!root) return null;
  let m = qsCache.get(root); if (!m) qsCache.set(root, m = new Map());
  let e = m.get(sel);
  if (!e || !e.isConnected || !root.contains(e)) { e = root.querySelector(sel); m.set(sel, e); }
  return e;
}


// 札の数の上限＝初めの数 − 討たれた積み上げ（＋はっきりした加勢）
function utareta(M, raw, k, live, haba) {
  if (M.cap == null) { M.cap = raw + k; M.low = raw; M.so = raw; M.f = 0; M.k = k; }
  const up = raw - M.low;
  if (up > Math.max(20, raw * 0.03)) { M.cap += up; M.so += up; M.low = raw; } else if (raw < M.low) M.low = raw;
  M.cap = Math.min(M.cap, M.low + k);   // 戦の式が止まった後（稲生 430 のまま 70 人倒れる）も、そこからの討死は引く
  if (k > M.k) { M.f += (1 - M.f) * (k - M.k) / (k - M.k + live + 120); M.k = k; }   // 新手が立っても戻さず、倒れるたびに必ず進む。120＝敵の少ない間に幅を使い切らない下駄（木津川口で 3,120 のまま止まった）
  return Math.max(0, Math.min(raw, M.cap - k, M.so * (1 - K1756S * haba * M.f)));
}
// 場に立つ数 c より少ない札の数 n：前に出した数 s が c の七割以上ならそれより上げず、割っていれば c へ。勝ち負けの後は上げず、立っている数で止める
const yuka = (n, c, s, done) => done ? Math.max(n, Math.min(s, c)) : s >= c * 0.7 ? Math.min(s, c) : c;

export class HudArmy {


  // 小地図・部隊札・手ほどきは画質によらず一コマ一仕事。「高」の道しるべは毎コマ動かす。
  // 待っている仕事は期限を戻さず、次のコマへ持ち越す。順に選んで取り残さない。
  // 体力・任務・危険の印と、兵の動きや当たりの更新はこの待ち順に入れない。
  periodicReady(dt) {
    this.mmT = (this.mmT || 0) - dt;
    this.unitsT = (this.unitsT || 0) - dt;
    this.firstHelpT = (this.firstHelpT || 0) - dt;
    this.peopleT = (this.peopleT || 0) - dt;
    this._armyT = (this._armyT || 0) - dt;
    const units = this.rt.army.units;
    // K1886 乙（12/30）：次の戦の始まり（時の止まった進軍の間）は帯の番が回らず、上の帯に前の戦の兵の数が残った（姉川の後の関ヶ原で 25000 対 13000）。
    //   戦が替わったコマに一度だけ数え直す。?k1886=0 で前
    if (K1886_BAR && this.barRt !== this.rt && this.root) { this.barRt = this.rt; this._armyT = 0; this.periodicNext = 4; }   // 帯の番を先頭へ（名の支度の次のコマ＝一コマに一つの決まりのまま）
    // 増援・戦の切り替えはそのコマに拾い、札の登場を遅らせない。
    if (this.peopleRt !== this.rt || this.peopleUnits !== units || this.peopleCount !== units.length) return 16 | 8;
    const due = (this.mmT <= 0 ? 1 : 0) | (this.unitsT <= 0 ? 2 : 0) |
      (this.firstHelpT <= 0 ? 4 : 0) | (this.peopleT <= 0 ? 16 : 0) | (this._armyT <= 0 ? 32 : 0) |
      (!this.rt._terrainHints && this.rt.world && typeof this.rt.world.heightAt === 'function' ? 64 : 0);
    const start = this.periodicNext || 0;
    for (let i = 0; i < 6; i++) {
      const job = (start + i) % 6, bit = job < 3 ? 1 << job : 1 << (job + 1);
      if (!(due & bit)) continue;
      this.periodicNext = (job + 1) % 6;
      return bit | 8;
    }
    return 8;
  }


  // 名乗りは全兵を残し、敵将の札の候補は画面内だけ五回／秒で集める。
  preparePeople(rt) {
    this.peopleRt = rt; this.peopleUnits = rt.army.units; this.peopleCount = rt.army.units.length;
    this.peopleT = 0.2;
    const people = this.peopleCandidates || (this.peopleCandidates = []);
    const bosses = this.bossCandidates || (this.bossCandidates = []);
    const offscreen = this.bossOffscreen || (this.bossOffscreen = []);
    const names = this.peopleNames || (this.peopleNames = new Map());
    people.length = 0; bosses.length = 0; offscreen.length = 0;
    for (const unit of rt.army.units) {
      if (unit.name) {
        if (!names.has(unit.name)) names.set(unit.name, famousPerson(unit.name));
        if (names.get(unit.name)) people.push(unit);
      }
      if (unit.type === 'busho' || unit.type === 'samurai' && unit.name) {
        if (unit.offscreen) offscreen.push(unit); else bosses.push(unit);
      }
    }
  }


  // 初めて使える遊びの一言。既存の札を使い、半秒に一度だけ見る。
  newPlayHelp(rt, it) {
    if (!S.hints || rt.over || rt.ended || !rt.player.u.alive || rt.def.town || rt.tut || rt.tutPause || this.hintCur || this.tutCur ||
      !$('intro').hidden || !$('choice').hidden || this.bannerT > 0 || this.bigmap || !this.notices.room(10)) return;
    let id = '';
    if (it && /梯子.*登/.test(it.label) && !helpSeen('ladder')) id = 'ladder';
    else if (it && /旗/.test(it.label) && !helpSeen('flag')) id = 'flag';
    else if (!helpSeen('order')) {
      for (const o of rt.objectives) if (!o.state && (o.kind === 'order' || /下知/.test(o.text))) { id = 'order'; break; }
    }
    if (!id && rt.player.canRide && !helpSeen('ride')) id = 'ride';
    if (!id && rt.player.weapon === 'gun' && !helpSeen('gun')) id = 'gun';
    const pos = rt.player.u.pos;
    if (!id && !helpSeen('ladder')) {
      for (const l of FL.ladders) if (l.hp > 0 && l.placed !== false && (l.team == null || l.team === rt.player.u.team) &&
        Math.abs(pos.y - l.y0) < 3 && Math.hypot(l.x - pos.x, l.z - pos.z) < 8) { id = 'ladder'; break; }
    }
    if (!id && !helpSeen('flag')) {
      for (const g of rt.army.groups) if (g.team === rt.player.u.team && g.count > 0 && g.stds && g.stds.length) {
        const st = g.stds[0];
        const carrier = st.userData.carrier;
        const at = carrier && carrier.alive ? carrier.pos : st.parent === rt.scene ? st.position : null;
        if (at && st.visible && Math.hypot(at.x - pos.x, at.z - pos.z) < 25) { id = 'flag'; break; }
      }
    }
    if (!id && S.hudMinimap !== false && !this.root.classList.contains('novice') && !helpSeen('map')) id = 'map';
    if (id) this.playHelp(id);
  }


  playHelp(id) {
    if (simpleControls(this.rt) && ['map', 'ride', 'gun'].includes(id)) return false;
    if (!S.hints || this.hintCur || this.tutCur || !$('intro').hidden || !$('choice').hidden || this.bannerT > 0 ||
      this.bigmap || this.root.hidden || this.root.classList.contains('photo') || !this.notices.room(10)) return false;
    return firstHelp(id, (text) => {
      this.hint(text, '', 6500);
      this.notices.sync();
      if (this.notices.visible('tutorial')) return true;
      clearTimeout(this.hintTimer); this.hintCur = null; this.drawCard();
      return false;
    });
  }


  // 両軍の兵力と陣太鼓時計、年月日
  // 束32：制圧の札（主要地点だけ。曲輪・大手門・搦手門・主な櫓。多くて6つ）。画面の端に一列の短い札。
  // 変わった時だけ6秒強く見せ、普段は薄く。rt.nawabari（K）が無い戦は何も出さない
  updateSiegeCards(rt) {
    const K = rt.nawabari;
    if (!K || !K.kuruwa || rt.over || rt.ended || rt.def.noSiegeCards) { if (this._scEl) { this._scEl.hidden = true; setStyle(this._scEl, 'display', 'none'); } return; }
    if (!this._scEl) {
      const d = document.createElement('div');
      d.id = 'siegecards';
      d.style.cssText = 'position:fixed;right:calc(10px + env(safe-area-inset-right,0px));top:calc(84px + env(safe-area-inset-top,0px));z-index:12;display:flex;flex-direction:column;gap:6px;pointer-events:none;max-width:150px;';
      document.body.appendChild(d);
      this._scEl = d; this._scState = new Map();
    }
    const CAP_WORD = { [CAPTURE.FRIEND]: '味方', [CAPTURE.ENEMY]: '敵', [CAPTURE.CONTESTED]: '交戦中', [CAPTURE.EMPTY]: '空き' };
    const GATE_WORD = { [GATE_STATE.OPEN]: '開', [GATE_STATE.BROKEN]: '破れ', [GATE_STATE.CLOSED]: '閉', [GATE_STATE.BARRED]: '閂' };
    const items = [];
    for (const ku of Object.values(K.kuruwa)) { const b = ku._box; const p = b && { x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 }; items.push({ id: `k_${ku.id}`, name: ku.name, word: p && sightRef(rt, ku, p) ? CAP_WORD[ku.captureState] || '' : '様子不明', pri: ku.kind === 'hon' ? 0 : 2 }); }
    for (const gt of Object.values(K.gates || {})) if (gt.role) items.push({ id: `g_${gt.id}`, name: gt.name, word: gt.at && sightRef(rt, gt, gt.at) ? GATE_WORD[gt.state] || '' : '様子不明', pri: 1 });
    items.sort((a, b) => a.pri - b.pri);
    const top = this.siegeTop || (this.siegeTop = []); top.length = 0;
    let unknownCount = 0;
    for (let i = 0; i < Math.min(3, items.length); i++) {
      const it = items[i];
      if (it.word === '様子不明') unknownCount++; else top.push(it);
    }
    if (unknownCount) {
      const unknown = this.siegeUnknown || (this.siegeUnknown = { id: 'unknown', name: '', word: '様子不明' });
      unknown.name = `未見${unknownCount}か所`; top.push(unknown);
    }
    const now = rt.t || 0, rm = S.reduceMotion;
    this._scEl.hidden = !top.length; setStyle(this._scEl, 'display', top.length ? 'flex' : 'none');
    // 任務の札（#objectives）の下から並べる（札が長くなっても重ならないように）
    { const ob = document.getElementById('objectives'), r = ob && !ob.hidden ? ob.getBoundingClientRect() : null; const mm = document.getElementById('minimap'), mr = mm && mm.offsetParent ? mm.getBoundingClientRect() : null; const lowH = VIEW.h <= 500 && mr && mr.height > 0;
      // 低い画面（携帯横）：小地図の下に並べると下の操作の帯（狙い・回避）に重なるので、小地図の左に並べる（10/2 稲葉山）
      const bot = lowH ? Math.max(r && r.height > 0 ? r.bottom + 6 : 0, mr.top) : Math.max(r && r.height > 0 ? r.bottom : 0, mr && mr.height > 0 ? mr.bottom : 0) + 6; const want = Math.max(84, Math.round(bot)); const right = lowH ? Math.round(VIEW.w - mr.left + 8) : 10;
      if (this._scTop !== want) { this._scTop = want; setStyle(this._scEl, 'top', want + 'px'); }
      if (this._scRight !== right) { this._scRight = right; this._scEl.style.right = right + 'px'; } }
    const low = VIEW.h <= 500;   // 低い画面は、変わった札だけ（常に並べると小地図・丸釦に掛かる）
    let html = '';
    for (const it of top) {
      const prev = this._scState.get(it.id);
      if (!prev || prev.word !== it.word) this._scState.set(it.id, { word: it.word, t: now });
      const rec = this._scState.get(it.id);
      const strong = now - rec.t < 6;
      if (low && !strong) continue;
      const bg = it.word === '味方' ? 'rgba(74,122,99,.9)' : it.word === '敵' ? 'rgba(178,51,31,.9)' : it.word === '交戦中' ? 'rgba(194,150,30,.9)' : 'rgba(60,56,48,.75)';
      html += `<div style="padding:4px 6px;font-size:12px;line-height:1.4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--iro-washi-0,#fff5ea);background:${bg};opacity:1;border-radius:3px;${rm ? '' : 'transition:opacity .4s;'}">${esc(it.name)}${it.word === '味方' ? '' : '　' + esc(it.word)}</div>`;
    }
    setHtml(this._scEl, html);
  }


  // 画面の上の一本の綱引きの棒（テストプレイの声 10/24「優勢か劣勢か分からない」）。
  //   味方の色が左から、敵の色が右から。初めの人数に対する残りの割合で押し合い、数字は両端に小さく。
  //   任務や接敵の案内中は畳み、開戦直後と戦況の危険時だけ補う。
  updateTug(rt) {
    let tb = this.tugEl;
    if (K1514 && !rt.def.armyNumbers) { if (tb) tb.hidden = true; return; }   // K1514：上のゲージ（k1514_gauge.js）に置き換える
    // 上に急に出て消える兵力の棒は出さない（kaito 11/3 AP4）。両軍の人数は別の所に常にある
    if (!rt.def.forceBarAlways) { if (tb) tb.hidden = true; return; }
    // 稲生は所属の分からない裸の数字を出さず、戦場の兵と敵の▼で見せる。
    //   ただし def.forceBar の戦（稲生の 700 対 1700）は、字の無い兵の絵の棒で開戦と節目にだけ見せる。
    if (rt.def.missionStyle === 'lesson' && !rt.def.forceBar) { if (tb) tb.hidden = true; return; }
    const f = rt.def.force?.(rt);
    if (!tb) {
      if (!f || !rt.def.sides) return;
      tb = this.tugEl = document.createElement('div');
      tb.id = 'tugbar'; tb.setAttribute('aria-hidden', 'true');
      tb.innerHTML = '<canvas class="mon a" width="44" height="44" hidden></canvas><small class="na"></small><div class="bar"><i class="a"></i><i class="b"></i><s></s></div><small class="nb"></small><canvas class="mon b" width="44" height="44" hidden></canvas>';
      // 11/17 クラウド K365（全戦の画面の決まりの見回り）：844×390 では上の真ん中の棒が右上の地図（#jk-map）の下にもぐった（一宮）。狭い画面で地図が出ている間は、左の止める・視点の右から地図の手前までに収める
      const st = document.createElement('style');
      st.textContent = `#tugbar{position:absolute;left:50%;top:calc(6px + env(safe-area-inset-top,0px));transform:translateX(-50%);width:min(340px,36vw);display:flex;align-items:center;gap:6px;pointer-events:none;z-index:6}
#tugbar[hidden]{display:none}
@media (max-width:860px){#hud:has(#jk-map:not([hidden])) #tugbar{left:calc(128px + env(safe-area-inset-left,0px));transform:none;width:min(280px,calc(50vw - 150px))}}
#tugbar .mon{width:24px;height:24px;flex:none;background:var(--iro-kin-2,#f2d27a);border:2px solid var(--iro-sumi,#14120f);border-radius:50%}
#tugbar .mon[hidden]{display:none}#tugbar .mon.b{border:3px solid var(--iro-shu-2,#e14d36)}
#tugbar .bar{position:relative;flex:1;height:12px;border-radius:6px;overflow:hidden;background:var(--iro-sumi-5,#5d5b57);box-shadow:0 0 0 2px var(--iro-sumi,#14120f),0 1px 4px rgba(0,0,0,.6)}
#tugbar .bar i{position:absolute;top:0;bottom:0}
#tugbar .bar i.a{left:0;background:linear-gradient(var(--iro-kin-2,#f2d27a),var(--iro-kin,#c99a2e))}
#tugbar .bar i.b{right:0;background:linear-gradient(var(--iro-shu-2,#ff6a50),var(--iro-shu,#b8281a))}
#tugbar.forces .bar{height:18px}
#tugbar.forces .bar i:after{content:'';position:absolute;inset:0;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='18' viewBox='0 0 12 18'%3E%3Cpath fill='%2314120f' d='M2 6L5 2L8 6ZM3 7H7V10H8V14H6V17H5V14H4V17H3V11H2V8H3Z'/%3E%3Cpath stroke='%2314120f' d='M10 1V17'/%3E%3C/svg%3E") repeat-x center}
#tugbar .bar s{position:absolute;top:-2px;bottom:-2px;width:3px;margin-left:-1.5px;background:var(--iro-washi-0,#fff8e6);box-shadow:0 0 0 1px var(--iro-sumi,#14120f)}
#tugbar:not(.still) .bar i,#tugbar:not(.still) .bar s{transition:width .8s ease-out,left .8s ease-out}
#tugbar small{font-size:12px;line-height:1;font-weight:700;color:var(--iro-washi-0,#fff8e6);text-shadow:0 1px 2px #000,0 0 3px #000;min-width:28px;font-variant-numeric:tabular-nums}
#tugbar small.na{text-align:right;color:var(--iro-kin-2,#f6dc8e)}#tugbar small.nb{color:var(--iro-shu-1,#ffb4a2)}
#hud.photo #tugbar,#hud.ending #tugbar,body:has(#pause:not([hidden])) #tugbar,#hud:has(#bigmap:not([hidden])) #tugbar{display:none}`;
      tb.appendChild(st);
      (this.root || document.body).appendChild(tb);
      this.tugKey = '';
    }
    const guided = !!rt.missionGuide?.marker || this.missionEnemyShown;
    const needed = rt.t < 4 || rt.t < (rt.missionDangerUntil || 0) || rt.t < (rt.flags?.forceShowUntil || 0);
    const off = !f || (!rt.def.forceBarAlways && (guided || !needed)) || this.introWaiting || !!rt.choice || !!rt.def.town || !!rt.def.dojo;
    tb.hidden = off;
    if (off) return;
    // 11/18 クラウド k365-cloud-13（全戦の写真・一宮城 874×402：上の真ん中の数の棒が右上の小地図に重なった）：
    //   右上の両軍の数の札と小地図に重なる時は出さない（両軍の数は右上の札に常にある）
    if (!(this.tugOverT > performance.now())) {
      this.tugOverT = performance.now() + 1000;
      const r = tb.getBoundingClientRect();
      this.tugOver = r.width > 0 && [...document.querySelectorAll('#armybar, #minimap, .minimap, #h-map')].some((el) => {
        if (!el || el.hidden || el.offsetParent === null) return false;
        const q = el.getBoundingClientRect();
        return q.width > 0 && r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top;
      });
    }
    if (this.tugOver) { tb.hidden = true; return; }
    // 稲生は七百対千七百の兵力差を、そのまま棒の長さにする。
    // 数の棒は真ん中で区切り、左半分＝味方の最初の人数、右半分＝敵の最初の人数を100%に。減った分はグレー（十八の2・二十一の1）
    const [ra, rb] = forceRatio(rt, f);
    const share = 50;
    const oke = rt.def.missionStyle === 'raid', inou = rt.def.missionStyle === 'lesson';
    const picture = oke || inou;
    const separateForces = picture || rt.def.missionStyle === 'ford';
    // 既存の帯の中だけに兵を並べ、命や時間の棒と見分けられるようにする。
    tb.classList.toggle('forces', picture);
    // 戦場の旗と同じ紋を、既存の兵力の棒の両端に描く。字の軍名や総兵数は足さない。
    // 紋は戦が替わった時だけ描き、毎コマ描き直さない。
    if (this.tugMonBattle !== rt.def) {
      this.tugMonBattle = rt.def;
      for (const side of ['a', 'b']) {
        const canvas = tb.querySelector(`canvas.${side}`);
        canvas.hidden = !separateForces;
        if (separateForces) {
          const ctx = canvas.getContext('2d');
          ctx.clearRect(0, 0, 44, 44);
          ctx.save(); ctx.translate(0, -8);
          drawMon(ctx, rt.def.sides[side].mon, 44, 88);
          ctx.restore();
          // 敵の棒と頭上の印を、同じ赤い▼で結び付ける。
          if (inou && side === 'b') {
            ctx.beginPath(); ctx.moveTo(12, 31); ctx.lineTo(32, 31); ctx.lineTo(22, 42); ctx.closePath();
            ctx.fillStyle = '#ff634d'; ctx.strokeStyle = '#32140d'; ctx.lineWidth = 2;
            ctx.fill(); ctx.stroke();
          }
        }
      }
    }
    const key = `${rt.def.key}|${ra.toFixed(3)}|${rb.toFixed(3)}|${Math.round(f.a)}|${Math.round(f.b)}|${f.a0}|${f.b0}|${!!f.provisional}`;
    if (key === this.tugKey) return;
    this.tugKey = key;
    tb.classList.toggle('still', !!S.reduceMotion);
    // 稲生・桶狭間・森部は初めの大きい軍を基準に、両軍の残りを別々に減らす。
    // 同じ割合だけ減った時も棒が縮み、史実の全軍と紛らわしい裸の数字は出さない。
    qs1(tb, 'i.a').style.width = (ra * (separateForces ? 48 : 50)).toFixed(1) + '%';
    qs1(tb, 'i.b').style.width = (rb * (separateForces ? 48 : 50)).toFixed(1) + '%';
    qs1(tb, 's').hidden = separateForces;
    qs1(tb, 's').style.left = share.toFixed(1) + '%';
    qs1(tb, '.na').hidden = qs1(tb, '.nb').hidden = separateForces;
    // 史料に総勢がない戦では、遊びの仮置きを史実の確定人数として見せない。
    // K360（11/17 検品：三木・雑賀・越前大滝寺で人数に「仮」の字）：字は出さない（kaito 10/23「字は人数と名前だけ」）。仮の数は f.provisional で持つだけ
    const prefix = '';
    qs1(tb, '.na').textContent = separateForces ? '' : prefix + Math.max(0, Math.round(f.a)).toLocaleString('ja-JP');
    qs1(tb, '.nb').textContent = separateForces ? '' : prefix + Math.max(0, Math.round(f.b)).toLocaleString('ja-JP');
  }


  updateArmy(rt) {
    const sides = rt.def.sides;
    const ab = $('armybar');
    this.updateTug(rt);
    if (K1514 && this.k1514Rt !== rt) { this.k1514Rt = rt; k1514Off(); }
    // 両軍の今の兵の数の棒は全戦で常に出す（kaito 九3・BU「関ヶ原で棒が出ていない」）。hideArmyPeek は町・道場だけに効かせる
    // K358：戦の無い段（noArmyBar）は両軍の数の棒を出さない（rt.flags.noArmyBar は戦の途中から：強右衛門を送り出した後など）
    if (!sides || rt.def.noArmyBar || rt.flags?.noArmyBar || rt.def.hideArmyPeek && (rt.def.town || rt.def.dojo)) { ab.hidden = true; if (K1514) k1514Off(); clearTeamCards(); this.armyScan = null; this._armyT = 0.5; return; }
    // 数えかけの値は表示しない。入れ物は次の集計でも使い回す。
    let work = this.armyScan;
    if (!work) work = this.armyScan = { rt: null, units: null, active: false, stage: 0, i: 0, a: 0, b: 0, part: 0, n: 0, left: 0 };
    if (!work.active || work.rt !== rt || work.units !== rt.army.units) {
      work.rt = rt; work.units = rt.army.units; work.active = true;
      work.stage = work.i = work.a = work.b = work.part = work.n = 0;
    }
    // 他の定期仕事と同じ待ち順で続ける。遠景も束の中まで地点数で分ける。
    this._armyT = 0;
    // 兵の数の定め（force）のある戦は、目に入る兵を数え終わるのを待たずに棒を出す（兵の多い姉川などで、数え終わるまで何秒も棒が出なかった。11/6 BU）
    // 11/21 K580 オンライン（k365-cloud-18）：def.armyNumbers(rt) → [自分の側, 相手の側] がある戦は、目に入る兵でなく名目の数（4武将×1,000）を出す
    const named = rt.def.armyNumbers?.(rt);
    if (!named && !rt.def.force && !this.countArmyStep(rt, work)) return;
    work.active = false;
    // 遅い端末でも完了直後に集計し直し続けない。
    this._armyT = 0.5;
    // K317 オンラインの西の席（敵方の客）は、自分の側を左に（数と紋を入れ替える）
    const flip = rt.net?.myTeam === 1;
    const wa = named ? named[0] : work.a, wb = named ? named[1] : work.b;
    let a = flip ? wb : wa, b = flip ? wa : wb;
    // 12/12 物差し4（all_battles_friend_rules_1212・稲生「敵の数が30から160〜250に戻った」）：敵の側の数は一度減ったら戻さない（開戦20秒の後）。?k1212cnt=0 で前の通り
    if (!CNT1212_OFF && !rt.net) {
      if (this._cntRt !== rt) { this._cntRt = rt; this._cntA = this._cntB = Infinity; }
      if ((rt.t || 0) > 20) { if (flip) a = this._cntA = Math.min(this._cntA, a); else b = this._cntB = Math.min(this._cntB, b); }
    }
    if (!rt.armyInit) {
      rt.armyInit = { a: 0, b: 0 };
    }
    rt.armyInit.a = Math.max(rt.armyInit.a, a);
    rt.armyInit.b = Math.max(rt.armyInit.b, b);
    // 経過の札は段の切り替えでも戻さず、新しい戦の初めだけ零にする。
    const t = this.armyClock = Math.max(this.armyClock || 0, Math.floor(rt.t));
    const clock = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
    // 11/13 K151（kaito 11/7 夜「自分の組の生き残りの数」）：組の生きている数／組の全員
    let sqA = 0; const sqN = rt.squad?.length || 0;
    if (sqN) for (const s of rt.squad) if (s.alive) sqA++;
    // 11/17 K358（桶狭間の写真）：組を足し直すたびに倒れた者も数え、「組5/69」と全員の数が増え続けた。全員は戦の初めの組の数（生きている数が越えればその数）
    if (this._sqRt !== rt) { this._sqRt = rt; this._sq0 = sqN; }
    if (!this._sq0 && sqN) this._sq0 = sqN;
    const sqAll = Math.max(this._sq0 || 0, sqA);
    const sqTxt = sqN ? `組${sqA}/${sqAll}` : '';
    const key = `${a}|${b}|${clock}|${rt.flags.ek || 0}|${rt.flags.ak || 0}|${sqTxt}`;
    this.lastA = a; this.lastB = b;
    if (key === this.armyKey) return;
    const first = !this.armyKey;
    this.armyKey = key;
    ab.hidden = false;
    if (rt.def.teamCards === true && !rt.def.armyNumbers) updateTeamCards(rt); else clearTeamCards();   // 12/07 kaito「下の福島正則の隊30とか、いらない」：全戦で出さない（戦が teamCards: true を書いた時だけ）   // K639 ⑥：名のある味方の隊の札（諸大名戦は match_hud が出す）
    if (first) {
      // 11/8 critic60（九3・十二1「関ヶ原・長久手で数の棒が一度も出ない」）：携帯・斬り合い・行き先の札の間に畳む決まりが多く残っていた。
      //   両軍の数は画面に出す五つの一つ。戦の間（写真・終わり・止め・大きな地図の時を除く）は必ず出す
      if (!document.getElementById('armybar-keep')) {
        const st = document.createElement('style'); st.id = 'armybar-keep';
        st.textContent = 'html:root body #hud#hud#hud:not(.town):not(.photo):not(.ending):not(:has(#bigmap:not([hidden]))) #armybar#armybar:not([hidden]){display:grid!important;visibility:visible!important;opacity:1!important}';
        document.head.appendChild(st);
      }
      // 数字が何を数えるか分かるよう、両軍の人数に短い名前を添える。
      // 両軍の数の棒は一本につなぎ、真ん中を空けない。味方は左から、敵の分は右から赤で（十四1・BV kaito 11/6）
      ab.innerHTML = `<div class="side a"><div class="nm"><canvas width="44" height="44" data-m="${(flip ? sides.b : sides.a).mon}"></canvas><span class="n"></span><small id="ab-a"></small></div></div>
        <div class="clock"><span id="ab-c"></span><small>経過</small></div>
        <div class="side b"><div class="nm"><small id="ab-b"></small><span class="n"></span><canvas width="44" height="44" data-m="${(flip ? sides.a : sides.b).mon}"></canvas></div></div>
        <div class="gauge one"><b id="ab-ga"></b><b id="ab-gb"></b></div>`;
      ab.querySelectorAll('canvas[data-m]').forEach((c) => { const g = c.getContext('2d'); g.save(); g.translate(0, -8); drawMon(g, c.dataset.m, 44, 88); g.restore();
        if (c.closest('.side.b')) { g.strokeStyle = '#d0281c'; g.lineWidth = 4; g.strokeRect(2, 2, 40, 40); } });
      $('dateline').textContent = rt.def.date ? rt.def.date(rt) : '';
      this.fitDate();
    }
    this.lastA = a; this.lastB = b;
    // 総勢・残数・兵力比は武者の目には分からない。目に入る兵の気配だけ。
    // 残りの人数は数で（kaito 10/23 稲生 21）。戦の定義に force があれば両軍の残り、無ければ目に入る兵の数。
    const f0r = rt.netForce || (rt.netForceOut = this.liveForce(rt, rt.def.force?.(rt)) || this.countedForce(rt)),   // K836：二人の時、客は招いた側の数を出す（net_coop の snap の fc）
      f0q = K792 ? this.riseEase(rt, K1212FR && !flip ? this.foeNoRise(rt, f0r) : f0r) : f0r, f0 = MK15 && !rt.net ? this.heriEase(rt, f0q) : f0q, fmt = (n) => `${Math.max(0, Math.round(n)).toLocaleString('ja-JP')}人`;
    const f = flip && f0 ? { ...f0, a: f0.b, b: f0.a, a0: f0.b0, b0: f0.a0 } : f0;
    // 勝った後の振り返りの地図（replay_map.js）も、右上に出したこの数を覚えて出す（別の元で出すと数が食い違う）
    rt.hudForce = f || null;   // K1843：軍配の図（sonae_men.js）も、画面に出したこの数を読む
    const RL = f && rt.replayLog;
    if (RL) { const h = RL.hud || (RL.hud = [0, 0]); h[0] = f.a; h[1] = f.b; }
    // 棒・減った分の帯・減少の知らせは、左右それぞれの初期人数を100%として揃える。
    const [ra, rb] = f ? forceRatio(rt, f) : [0, 0];
    const ga = ra * 100, gb = rb * 100;
    setText($('ab-a'), sqTxt); setText($('ab-b'), '');
    $('ab-a').setAttribute('aria-label', sqN ? `自分の組 生き残り${sqA}人（${sqAll}人のうち）` : '');
    // 両軍の今の兵の数を数で（九3・十二1「三万対八千が読めない」11/6 共通の係）。史料に総勢の無い戦は「仮」を頭に
    const num = (n) => Math.max(0, Math.round(n)).toLocaleString('ja-JP');   // K360：「仮」の字は出さない
    // 11/21 cloud-08（K516）：英語の画面に「味方 39,940人／敵 49,880人」が日本語のまま残った（bot の英語の通し・山崎・小田原）
    setText(qs1(ab, '.side.a .n'), f ? (isEn() ? `Allies ${num(f.a)}` : `味方 ${num(f.a)}人`) : ''); setText(qs1(ab, '.side.b .n'), f ? (isEn() ? `Enemy ${num(f.b)}` : `敵 ${num(f.b)}人`) : '');
    // テスターA の A21（12/25）：人数が戦の途中で黙って増えた（稲葉山 12,611→14,806）。増えた側の数に▲を四秒付けて、加勢と分かる絵に（字は足さない）。?try=1・?k1444a21=0 で前
    if (f && !(globalThis.__k71off ? globalThis.__k71off('k1444a21') : true)) {
      if (!document.getElementById('a21-css')) { const c = document.createElement('style'); c.id = 'a21-css'; c.textContent = '#armybar .side .n.a21up{white-space:nowrap}#armybar .side .n.a21up::after{content:"▲";color:#ffd35a;margin-left:2px;font-size:.65em;vertical-align:top;text-shadow:0 0 6px #000}'; document.head.appendChild(c); }
      const U = this.up21 && this.up21.rt === rt ? this.up21 : (this.up21 = { rt, a: f.a, b: f.b, ta: -9, tb: -9 });
      if (f.a - U.a > Math.max(20, U.a * 0.03)) U.ta = rt.t; if (f.b - U.b > Math.max(20, U.b * 0.03)) U.tb = rt.t;
      U.a = f.a; U.b = f.b;
      qs1(ab, '.side.a .n').classList.toggle('a21up', rt.t > 20 && rt.t - U.ta < 4); qs1(ab, '.side.b .n').classList.toggle('a21up', rt.t > 20 && rt.t - U.tb < 4);
    }
    const countLabel = f?.provisional ? '仮の兵数' : '残り';
    // K516（11/21 cloud-25）：英語の時は両軍の棒の読み上げ名も英語に（全戦の ?lang=en の関所で『〇〇 残りN人』が全部の戦に残った）
    const sideLbl = (nm, n) => isEn() ? (f ? `${tr(nm)}: ${f.provisional ? 'about ' : ''}${Math.max(0, Math.round(n)).toLocaleString('en-US')} left` : tr(nm)) : (f ? `${nm} ${countLabel}${fmt(n)}` : nm);
    $('ab-a').parentElement.setAttribute('aria-label', sideLbl(sides.a.name, f?.a));
    $('ab-b').parentElement.setAttribute('aria-label', sideLbl(sides.b.name, f?.b));
    const pa = f ? ga : a ? 50 : 0, pb = f ? gb : b ? 50 : 0;
    $('ab-ga').parentElement.hidden = !f;
    $('ab-gb').parentElement.hidden = !f;
    // 一本の棒を真ん中で区切り、左半分は味方の最初の人数、右半分は敵の最初の人数を100%に。減った分だけその半分がグレー（十八の2・二十一の1）
    if (f) { $('ab-ga').style.width = (ra * 50).toFixed(1) + '%'; $('ab-gb').style.width = (rb * 50).toFixed(1) + '%'; }
    this.armyPct = { a: pa, b: pb };
    const lp = this.armyPeekAt || (this.armyPeekAt = { a: pa, b: pb });
    if (Math.abs(lp.a - pa) >= 4 || Math.abs(lp.b - pb) >= 4) { this.armyPeekAt = { a: pa, b: pb }; this.peekArmy(4); }
    if (K1514) { if (f && !rt.def.armyNumbers) k1514Show(this.root, ab, f.a, f.b, ra, rb, S.reduceMotion, rt); else k1514Off(); }
    setText($('ab-c'), clock);
    if (t % 5 === 0 && rt.def.date) { const d = rt.def.date(rt); if ($('dateline').textContent !== d) { $('dateline').textContent = d; this.fitDate(); } }
  }


  // 戦の定義の数（def.force）を戦場の討死と合わせる（共通の係 11/6「数が一つも減らない」「目の前に敵がいるのに 0」）。
  //   定めの数より、戦場で倒れた兵の数だけは必ず減らし、戦場に生きた兵がいる間は 0 にしない。入れ物は使い回す
  liveForce(rt, f) {
    if (!f) return f;
    // 戦側で討死を数えた残数には、退去・援軍による画面内の増減を重ねない。
    // K498（11/20 kaito 賤ヶ岳「敵はまだいるのに柴田勢が 0」）：討死で引き切って 0 になっても、戦場に生きた兵がいる間は本物の兵の数を出す
    //   （小牧・長久手・雑賀も一人を二十〜四十人に見立てて引く。0 の時だけ数えるので、ふだんの重さは変わらない）
    if (f.casualtiesCounted) {
      if (f.a > 0 && f.b > 0) return f;
      const c = this.countedForce(rt);
      if (!c || !((f.a <= 0 && c.a > 0) || (f.b <= 0 && c.b > 0))) return f;
      return { ...f, a: f.a > 0 ? f.a : c.a, b: f.b > 0 ? f.b : c.b };
    }
    const c = this.countedForce(rt);
    const L = this.liveF && this.liveF.rt === rt ? this.liveF : (this.liveF = { rt, a: 0, b: 0, a0: 0, b0: 0, provisional: false });
    const ca = c ? c.a : 0, cb = c ? c.b : 0;
    let da = c ? Math.max(0, c.a0 - c.a - (c.sa || 0)) : 0, db = c ? Math.max(0, c.b0 - c.b - (c.sb || 0)) : 0;
    // 束15 ①：「見た中の一番多い数 − 今の数」は新手が立つと 0 へ戻る。討たれた者（army_combat の kill が killedAt を書く）を積み上げた数を下回らせない
    if (c && (c.ka || c.kb)) { da = Math.max(da, c.ka || 0); db = Math.max(db, c.kb || 0); }   // ka・kb は旗（MK15）が入の時だけ countedForce が積む
    L.a0 = f.a0 || f.a; L.b0 = f.b0 || f.b; L.provisional = !!f.provisional;
    // 12/10 クラウドわ（おかしい所 519 設楽原「味方の数が戦の最中に 37,802→37,980 と増える」）：減った分（da）は目に入る兵の数え（a0 は見た中の一番多い数）から引くので、
    //   討たれた後に組の足し・新手・遅れて立つ兵が来ると減った分が戻り、札の数が増えていた。戦の定めた数（f.a・f.b）が増えた時（援軍）のほかは、前に出した数より増やさない（?k519=0 で前）
    let na = Math.min(f.a, L.a0 - da), nb = Math.min(f.b, L.b0 - db);
    if (K519 && L.shown) { if (!(f.a > L.fa)) na = Math.min(na, L.na); if (!(f.b > L.fb)) nb = Math.min(nb, L.nb); }
    L.fa = f.a; L.fb = f.b; L.na = na; L.nb = nb; L.shown = true;
    L.a = Math.max(ca, na);
    L.b = Math.max(cb, nb);
    return L;
  }


  // 12/10 クラウドす（おかしい所 792 本能寺「本能寺から二条御所へ移った所で味方が 4→497 に急に増える。数が飛び、場所が変わった事が分からない」）：
  //   場面替え（別の守備隊へ）や援軍で数が一度に大きく増える時、札の数を跳ばさず、幕が明けてから数秒かけて数え上げ、棒も満ちていく（加わった軍勢と分かるように）。
  //   減る時と小さな増え・戦の始まりは今まで通りそのまま。幕が暗い間（rt.scene が見えない間）は前の数のまま待つ。入れ物は使い回す（?k792=0 で前）
  // 12/12 JPjoy t71（全戦の物差し④・稲生の友達「敵の数が30から160〜250に戻った」）：同じ任務の間は敵の数の札を増やさない。
  //   増えてよいのは任務の札が替わってから二十秒の内（その任務の相手が出て来る間）だけ。減るのはいつもそのまま。入れ物は使い回す（?k1212fr=0 で前）
  foeNoRise(rt, f) {
    if (!f || !(f.b >= 0)) return f;
    const E = this.foeNR && this.foeNR.rt === rt ? this.foeNR : (this.foeNR = { rt, mk: null, mt: 0, cap: Infinity, out: {} });
    let mk = null; const os = rt.objectives;
    // 12/19 クラウド 田野の持ち主：続きの段（b_depth の 'dp' の任務）は一つ目の任務の札が同じまま下の行だけ替わる＝段が替わっても『同じ任務』と見て、
    //   新しい段の組が立っても数が上がらず「敵 1人」のまま二十人と斬り合っていた → 'dp' の行も鍵に入れ、段が替わった時は二十秒だけ上げてよい（?k1219fk=0 で前）
    if (os) for (let i = 0; i < os.length; i++) { const o = os[i]; if (o.kind === 'main' && !o.state) { if (mk == null) { mk = o.text; if (K1219FK_OFF) break; } else if (o.id === 'dp') { mk += '／' + o.text; break; } } }
    E.raw = f.b;   // 直す前の数（道具 friend_rules_probe.js が前後を比べる）
    if (mk !== E.mk) { E.mk = mk; E.mt = rt.t || 0; }
    if ((rt.t || 0) - E.mt < 20 || !(E.cap < Infinity)) { E.cap = f.b; return f; }
    if (f.b <= E.cap) { E.cap = f.b; return f; }
    const o = E.out;
    for (const k in o) delete o[k];
    Object.assign(o, f); o.b = E.cap;
    return o;
  }

  // 12/27 束15 ②③④（riseEase の裏返し）：札へ出す直前の一か所。入れ物は使い回す。減り方・増え方の中身（史実の数）は戦の def.force のまま
  //   ②戦が続く間は敵の数を 0 にしない（直前の数で三十秒まで保つ。稲生・田野「0人の直後に 15人」）
  //   ③勝ち負けが決まった後・締めの間は両軍とも増やさない（箕作「勝ったのに敵が 1,471→2,620」）
  //   ④一度に大きく落ちる時は跳ばさず、数秒で数え下げる（稲生「1,270→410 が一瞬」。小さな減りはそのまま）
  heriEase(rt, f) {
    if (!f) return f;
    const now = rt.t || 0;
    const E = this.heriE && this.heriE.rt === rt ? this.heriE : (this.heriE = { rt, a: f.a, b: f.b, t: now, z: -1, out: {} });
    const dt = Math.max(0, Math.min(2, now - E.t)); E.t = now;
    const done = !!(rt.over || rt.ended || rt.flags?.ending);
    const quiet = K1756N && !done && !(rt.army?.crowdWork?.foe10 > 0) && !(rt.player?.inCombatT > 0);
    const step = (s, n, n0) => {
      if (!(n < s)) return done ? Math.min(s, n) : n;
      if (quiet) return Math.max(n, s - Math.max(K1756P ? 1 : 3, K1756P ? Math.min((n0 || s) / 1500, s * 0.0025) : (n0 || s) / 1500) * dt);
      const gap = s - n;
      if (gap <= Math.max(12, s * 0.04) || done) return n;
      return Math.max(n, s - (K1756N ? Math.max(gap * 0.02, (n0 || s) / 400) : Math.max(gap * 0.15, (n0 || s) / 60)) * dt);   // 静かな間に溜めた差も、斬り合いが始まった途端に跳ばさない
    };
    let nb = f.b;
    if (!done && !(nb >= 0.5) && E.b >= 0.5) { if (E.z < 0) E.z = now; if (now - E.z < 30) nb = E.b; } else E.z = -1;
    // 12/30 K1756-43（文句「討ってもほとんど減らない」・墨俣 340 人倒れて 2,318→2,262）：遠くの備の補いや、段の外で止まる戦の式が討った分を打ち消していた。
    //   はっきりした加勢（3% か 20 人より多い増え）のほかは、討たれた数を積み上げた分だけ必ず引く。?k1756p=0 で前
    let na = f.a;
    if (K1756P) {
      if (f.casualtiesCounted) this.countedForce(rt);
      const C = this.countedF && this.countedF.rt === rt ? this.countedF : null;
      if (C) { if (!f.honmonoA) na = utareta(E.ca || (E.ca = {}), na, C.ka, C.an, 0.2); nb = utareta(E.cb || (E.cb = {}), nb, C.kb, C.bn, 0.35); }
    }
    // 12/30 K1756-43（田野「敵 1人」のまま六十人と斬り合う・小谷）：札の敵が、いま場に立つ敵より少ない所まで減っていた（田野 860 秒のうち 473 秒）。
    //   場に立つ数（countedForce）の七割を割った時だけその数へ上げ、それより上では増やさない（味方も同じ・稲生「味方 0人」）。?k1756p=0 で前
    if (K1756P) {
      const C = this.countedF && this.countedF.rt === rt ? this.countedF : null;
      if (C) { if (!f.honmonoA && na < C.an) { na = yuka(na, C.an, E.a, done); if (na > E.a) E.a = na; } if (nb < C.bn) { nb = yuka(nb, C.bn, E.b, done); if (nb > E.b) E.b = nb; } }
    }
    const a = step(E.a, na, f.a0), b = step(E.b, nb, f.b0);
    E.a = a; E.b = b;
    if (a === f.a && b === f.b) return f;
    const o = E.out;
    for (const k in o) delete o[k];
    Object.assign(o, f); o.a = Math.round(a); o.b = Math.round(b);   // 数え下げの途中の小数を、振り返りの地図・棒へ漏らさない
    return o;
  }

  riseEase(rt, f) {
    if (!f) return f;
    const E = this.riseE && this.riseE.rt === rt ? this.riseE : (this.riseE = { rt, a: f.a, b: f.b, out: {} });
    const dark = rt.scene && rt.scene.visible === false;
    const step = (s, n) => {
      if (!(n > s)) return n;
      if (n - s < Math.max(12, s * 0.12)) return n;   // 小さな増えはそのまま
      if (dark) return s;
      return Math.min(n, s + Math.max(Math.ceil((n - s) * 0.4), Math.ceil(n / 40)));
    };
    E.a = step(E.a, f.a); E.b = step(E.b, f.b);
    if (E.a === f.a && E.b === f.b) return f;
    const o = E.out;
    for (const k in o) delete o[k];
    Object.assign(o, f); o.a = E.a; o.b = E.b;
    return o;
  }

  // 戦の定義に兵の数（def.force）が無い戦は、戦場の兵を両軍で数えて棒にする（初めの数を満ちとする）。入れ物は使い回す
  countedForce(rt) {
    const me = rt.player?.u?.team ?? 0;
    let a = 0, b = 0, an = 0, bn = 0;   // an・bn＝的にしない兵も入れた、目に見える兵（札の下限に使う）
    const KF = MK15 ? (this.countedF && this.countedF.rt === rt ? this.countedF : (this.countedF = { rt, a: 0, b: 0, a0: 0, b0: 0, ka: 0, kb: 0 })) : null;
    for (const u of rt.army?.units || []) {
      // 退く兵・討ち取りの的にしない名のある将（勝頼・松田の旗本など）も、戦場に立っている間は数える（critic60 tano 5・t09 5「目の前に敵がいるのに 0」）
      if (u && u.noTarget && !u.name && u.alive && !u.gone && !u.dying && !u.isPlayer && !u.civ && !u.isStruct && u.type !== 'dummy' && u.type !== 'porter' && u.team <= 1) { if (u.team === me) an++; else bn++; }
      if (!u || u.isPlayer || u.civ || u.isStruct || (u.noTarget && !u.name) || u.type === 'dummy' || u.type === 'porter' || u.team > 1) continue;
      if (!u.alive || u.gone || u.dying) { if (MK15 && u.killedAt != null && !KSEEN.has(u)) { KSEEN.add(u); if (KF && KF.rt === rt) { if (u.team === me) KF.ka++; else KF.kb++; } } continue; }
      if (u.team === me) a++; else b++;
    }
    const F = this.countedF && this.countedF.rt === rt ? this.countedF : (this.countedF = { rt, a: 0, b: 0, a0: 0, b0: 0, ka: 0, kb: 0 });
    // 無傷で遠景へ退かせた兵（units.despawn の _shrunk）は討たれていないので、減った数に入れない（森部 5,020→1,220 の訳・11/21）
    const sh = rt.army?._shedN; let sa = 0, sb = 0;
    if (sh) for (const t in sh) { if (+t === me) sa += sh[t]; else if (+t <= 1) sb += sh[t]; }
    F.a0 = Math.max(F.a0, a + sa); F.b0 = Math.max(F.b0, b + sb);
    F.an = a + an; F.bn = b + bn;
    // 物差し 12/12 問4（敵の数は戻らない）：def.foeNoRise を立てた戦は、段ごとの新手で敵の残りが増えて見えないよう、一度減った数を保つ（0 の間に新手が立てば実数）
    if (rt.def.foeNoRise) { if (F.bMin > 0 && b > F.bMin) b = F.bMin; F.bMin = b; }
    F.a = a; F.b = b; F.sa = sa; F.sb = sb;
    return a + b > 0 ? F : null;
  }


  // 見通しだけを分割する。兵の判断・攻撃・描く人数には触れない。
  countArmyStep(rt, work) {
    const sides = rt.def.sides;
    if (work.stage === 0) {
      const end = Math.min(work.i + 24, rt.army.units.length);
      for (; work.i < end; work.i++) {
        const u = rt.army.units[work.i];
        if (u.isPlayer || u.type === 'dummy' || u.type === 'porter' || u.noTarget) continue;
        if (!u.alive || u.gone) continue;
        // 背後や画面外でも、三十メートル以内の実兵は近くの気配に含める。
        const dx = u.pos.x - rt.player.u.pos.x, dz = u.pos.z - rt.player.u.pos.z;
        const nearby = dx * dx + dz * dz <= 30 * 30;
        if (nearby || sightScreenUnit(rt, u)) { if (u.team === 0) work.a++; else work.b++; }
      }
      if (work.i < rt.army.units.length) return false;
      work.stage = 1; work.i = 0;
      return false;
    }
    // 体・後詰め・幟を合わせて一度に24地点まで。数えかけの備えも持ち越す。
    work.left = 24;
    if (work.stage === 1) {
      const armies = rt.world.armies;
      while (work.i < (armies?.length || 0)) {
        const A = armies[work.i];
        if (A.mesh?.visible) {
          if (!this.countArmyParts(rt, work, A.body, null, A.host?.meshes[0], A.parts?.banners, A.host?.meshes[2], A.U, false)) return false;
          const team = A.team ?? (A.mon === sides.b.mon ? 1 : A.mon === sides.a.mon ? 0 : ENEMY_MON.has(A.mon) ? 1 : 0);
          if (team === 0) work.a += work.n; else work.b += work.n;
        }
        work.i++; work.part = work.n = 0;
        if (work.left <= 0) return false;
      }
      work.stage = 2; work.i = 0;
    }
    const clashes = rt.world.clashes;
    while (work.i < (clashes?.length || 0) * 2) {
      const i = work.i % 2, C = clashes[Math.floor(work.i / 2)], D = i ? C.B : C.A;
      if (C.blocks && C.mesh?.visible && D?.alive && D.P && D.meshes && !D.P.hidden) {   // 形を後で作る乱戦（P・meshes が未だ無い）は数えない
        if (!this.countArmyParts(rt, work, D.meshes.bodyN, D.meshes.bodyF, D.host?.g.children[0], D.meshes.banners, D.host?.g.children[2], D.U, true, D.host?.U)) return false;
        if ((D.P.team ?? i) === 0) work.a += work.n; else work.b += work.n;
      }
      work.i++; work.part = work.n = 0;
      if (work.left <= 0) return false;
    }
    return true;
  }


  countArmyParts(rt, work, near, far, host, banners, hostBanners, U, clash, hostU = U) {
    while (work.part < 5) {
      // 体が見えなかった時だけ幟を見る。部品の配列を毎回作らない。
      if (work.part >= 3 && work.n) return true;
      const part = work.part;
      const mesh = part === 0 ? near : part === 1 ? far : part === 2 ? host : part === 3 ? banners : hostBanners;
      const n = sightArmyMesh(rt, mesh, part === 2 || part === 4 ? hostU : U, clash && part !== 2 && part !== 4, work);
      if (n < 0) return false;
      work.n += n; work.part++;
    }
    return true;
  }


  // 兵力の帯を t 秒だけ出す（形勢が変わった・大きく減った）
  peekArmy(t = 4) { this.armyPeekT = Math.max(this.armyPeekT || 0, t); }


  // 右上の日付が、兵力の帯（敵の名前）に重なる時は、帯の下まで一段下げる
  fitDate() {
    const d = $('dateline'), ab = $('armybar');
    if (!d || !ab) return;
    if (!this.fitDateOn) { this.fitDateOn = true; addEventListener('resize', () => this.fitDate()); document.fonts?.ready.then(() => this.fitDate()); }
    d.style.marginTop = '';
    if (ab.hidden || !d.offsetParent) return;
    const r = d.getBoundingClientRect(), q = ab.getBoundingClientRect();
    if (r.width && r.left < q.right + 8 && r.top < q.bottom && r.bottom > q.top) d.style.marginTop = `${Math.ceil(q.bottom - r.top + 4)}px`;
  }


  // 兵力の帯：減った分を白く残し、1秒ほど待ってから追いつかせる（一斉射撃でどれだけ減ったか見える）
  updateArmyGhost(dt) {
    const P = this.armyPct;
    if (!P) return;
    const G = this.armyGhost = this.armyGhost || { a: P.a, b: P.b, wa: 0, wb: 0 };
    for (let i = 0; i < 2; i++) {
      const k = i ? 'b' : 'a', w = 'w' + k;
      if (P[k] >= G[k]) { G[k] = P[k]; G[w] = 0; } else {
        G[w] += dt;
        if (G[w] > 1) G[k] = Math.max(P[k], G[k] - dt * 12);
      }
      const el = $('ab-s' + k);
      if (el) setStyle(el, 'width', G[k] + '%');
    }
  }
}

// 両軍それぞれの、最初の人数に対する今の割合（0〜1）。戦が最初の数（a0・b0）を出さない時は、見た中で一番多かった数を最初とする
function forceRatio(rt, f) {
  const m = rt.force0 || (rt.force0 = { a: 0, b: 0 });
  m.a = Math.max(m.a, f.a0 || 0, f.a || 0); m.b = Math.max(m.b, f.b0 || 0, f.b || 0);
  const r = (n, n0) => Math.max(0, Math.min(1, Math.max(0, n) / Math.max(1, n0)));
  return [r(f.a, m.a), r(f.b, m.b)];
}
