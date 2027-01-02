// 12/25 K1225SZ（kakari_1225 ②の卅四）：その戦で死んでいない名のある将は、命が尽きる一太刀を受けても「討ち死に」にせず、手傷を負って歩いて退く。
//   hist_survive.js の手傷の道は、討てる印（mustLive:false）の将と敵の本陣の将（oTaisho）を通らないので、出所を確かめた戦と名だけをここに並べる
//   （一覧と出所は docs/status/jpjoy/shinazu.md）。
//   任務の進み方は討った時と同じ：同じ一太刀で隊の数が一人減り、士気の下がりも同じ。退く者は画面に映る間は消さない。?k1225sz=0 で全部前
import { moraleDeath } from './army_morale.js';
import { goalsKill } from './goals5.js';
import { namedKill } from './victory_flow.js';
import { showUchijini } from './battle_uchijini.js';
import { noteHeard } from './notice_source.js';

export const SHIRIZOKU_ON = !(typeof location !== 'undefined' && /[?&]k1225sz=0(&|$)/.test(location.search));

export const SHIRIZOKU = {
  // 任務で当たる将（light_battle の mustLive:false）
  e01_soma: ['相馬義胤'], e05_suriagehara: ['蘆名義広'], e09_matsukawa: ['本庄繁長'], e11_kogamori: ['大内定綱'], e14_shiroishi: ['登坂勝乃', '甘粕景継'],
  i02_azukizaka1: ['下方貞清', '織田信秀'], i04_azukizaka2: ['織田信光', '織田信秀'], i05_anjo: ['織田信広'],
  i06_fukaya: ['柴田勝家'], i13_hikuma: ['飯尾連龍'], i14_satta: ['葛山氏元', '武田信玄'], i15_kakegawa: ['酒井忠次', '徳川家康'],
  // 敵の本陣の将（布陣の備の頭）
  d01_kawanakajima: ['上杉政虎', '本庄繁長'], d03_mimasetoge: ['北条氏照'], d08_noda: ['菅沼定盈'], d12_takatenjin2: ['徳川家康'],
  d13_toriitoge: ['木曽義昌'], d15_tenmokuzan: ['滝川一益'], u01_fuse: ['武田晴信'], u02_saigawa: ['武田晴信'], u03_uenohara: ['武田晴信'],
  u04_odawara: ['北条氏康'], u05_hachimanbara: ['武田信玄'], u06_ikunoyama: ['北条氏康', '北条氏照'], u07_shiozaki: ['武田信玄'], u09_honjo: ['本庄繁長'],
  u12_tedorigawa: ['柴田勝家'], u13_otate: ['上杉景虎', '上杉憲政'], u15_hasedo: ['最上義光'], e03_hitotoribashi: ['佐竹義重'], e04_koriyama: ['佐竹義重'],
  h01_kawagoe: ['上杉憲政'], h02_odawara_k: ['長尾景虎', '上杉憲政'], h04_odawara_t: ['武田信玄'], h05_mimase: ['武田信玄'], h06_kanna: ['滝川一益'],
  h07_wakamiko: ['徳川家康'], h08_hachioji: ['前田利家'], h09_hachigata: ['前田利家'], h10_odawara_h: ['豊臣秀吉', '徳川家康'], h13_usui: ['上杉輝虎'],
  h14_numajiri: ['佐竹義重'], h15_yamanaka: ['豊臣秀次', '徳川家康'], c13_hiketa: ['仙石秀久'],
};

// この倒しを「手傷で退く」に替える戦と将か
export function shirizokuWho(army, t) {
  if (!SHIRIZOKU_ON || !t || t.team !== 1 || !t.name || t.isPlayer || t.isTaisho || t.isSub || t.civ || t.dupOf || t.dying || t.type === 'dummy') return false;
  const list = SHIRIZOKU[army.world?.def?.battleId];
  return !!list && list.includes(String(t.name).replace(/^.* /, ''));
}

// army_combat.kill の中で、倒れる直前に呼ぶ。退かせたら true（討ち死にの道は通らない）
export function shirizokuKill(army, t, src) {
  if (!shirizokuWho(army, t)) return false;
  const g = t.group, lead = !!g && t === g.leader, head = lead || !!g && t === g.units.find((u) => u.alive);
  if (army.duel && t === army.duel.foe) army.duelEnd(false, '');
  // 隊の士気の下がりは討たれた時と同じ（army_combat.kill と同じ数）。任務の「敵を退ける」が前と同じ所で付くように
  if (g) {
    g.morale -= (100 / Math.max(6, g.initial + (g.reserveCount || 0))) * 0.85;
    if (lead) {
      g.morale -= 30;
      if (army.hooks.onLeaderKilled) army.hooks.onLeaderKilled(g, src);
      for (const o of g.units) if (o !== t && o.alive && Math.random() < 0.45) o.confused = 4 + Math.random() * 4;
    }
    if (!g.isPlayerSquad && !g.noRout && !g.civ && head) g.morale = Math.min(g.morale, 15);
  }
  if (t.type === 'busho') {
    const seen = new Set();
    army.forNear(t.pos.x, t.pos.z, 30, (o) => { if (o.team === t.team && o.group) seen.add(o.group); });
    for (const og of seen) og.morale -= 6;
    for (const og of army.groups) {
      if (!og.count || og.team !== t.team || og.civ || og === g || og.noRout) continue;
      const c = og.center();
      if (Math.hypot(c.x - t.pos.x, c.z - t.pos.z) <= 60) og.morale = Math.max(0, og.morale - 6);
    }
  }
  moraleDeath(army, t);
  t.woundOut = null; t.onWound = null; t.confused = 0; t.backUntil = 0; t.moveTo = null; t.cover = null;
  t.hp = Math.max(t.hp, t.maxHp * 0.2); if (t.wounds) t.wounds.bleed = 0;
  // 同じ名の兵が後からもう一度立たないように、討たれた将と同じく覚える（units.js）
  (army._slain || (army._slain = new Set())).add(t.team + '|' + String(t.name).replace(/^.* /, ''));
  if (!army.k153Leave(t)) return false;
  (army._shirizoku || (army._shirizoku = new Set())).add(t);   // 画面に映る間は消さない（units.js leaveField）・「討ち取ったり」を出さない（victory_flow.js）
  if (army.hooks.onShirizoku) army.hooks.onShirizoku(t, src);
  return true;
}

// 画面の知らせと、討った時と同じ任務の付き方（battle.js の onShirizoku）
export function shirizokuTell(rt, v, k) {
  if (rt.over) return;
  goalsKill(rt, v, k);
  namedKill(rt, v);
  if (k?.isPlayer) rt.stats.kills++;
  const text = `${v.name} 手負いで退く`;
  showUchijini(rt, text);
  noteHeard(rt, text);
  if (rt.def.onKill) rt.def.onKill(rt, v, k);
}
