// ======================================================================
// town_inn.js … K599（12/18 Kaito）宿：休む・朝まで待つ・夕まで待つ・飯・噂（docs/town_gta_1121.md「宿を P0 で入れるように」）。
// 宿の建物と戸口は town3d.js の今の物（doors.inn）をそのまま使う。形は作らない。刻は town_air.js の setPhase で進める
// （本当の時間を待たせない）。銭が足りなければ断られる。?k599inn=0 で前の通り（宿は看板だけ）。
// ======================================================================
// 刻を進める setPhase と刻の名 PH_NAME は town3d.js から渡す（three を読まずに確かめられるように）

export const K599INN = !(typeof location !== 'undefined' && /[?&]k599inn=0/.test(location.search));
// 夜（刻3）は店を閉める（全部の店が二十四時間は要件書の禁止）。宿・酒場・番所だけ開ける。?k599inn=0 で前
export const nightShut = (rt) => K599INN && !!(rt.flags.air && rt.flags.air.ph >= 3);

const MESHI = ['麦飯と汁、それに干し魚。戦の前はこれが一番', '今夜は大根の煮付けがありますぞ', '握り飯を包んでおきました。明日の道中にどうぞ'];

export function innSetup(rt, o = {}) {
  if (!K599INN || !o.door) return;
  const G = rt.G, pl = rt.player, door = o.door, rumors = o.rumors || [], setPhase = o.setPhase, PH_NAME = o.PH_NAME || ['朝', '昼', '夕刻', '夜'];
  if (!setPhase) return;
  let readyAt = 0, ri = 0;
  const pay = (mon) => {
    const coins = Math.max(0, Math.round((G.kan || 0) * 1000));
    if (coins < mon) { rt.say('宿の主', `お代は${mon}文。あと${mon - coins}文足りませぬ`, 3); return false; }
    G.kan = (coins - mon) / 1000;
    return true;
  };
  const rest = (to, mon, line) => {
    const A = rt.flags.air;
    if (!A || rt.choice || rt.flags.heat || rt.t < readyAt) return;
    readyAt = rt.t + 8;
    if (!pay(mon)) return;
    if (pl.breath != null) pl.breath = pl.maxBreath || 100;
    if (pl.u && pl.u.maxHp) pl.u.hp = pl.u.maxHp;
    const rm = rumors.length && Math.random() < 0.6 ? `　噂では……${rumors[(ri++) % rumors.length]}` : '';
    rt.say('宿の主', `${mon}文いただきました。${MESHI[(ri++) % MESHI.length]}${rm}`, 5);
    setPhase(rt, to, true);
    rt.hud && rt.hud.flash && rt.hud.flash(`宿で${line}。傷と息が戻った`);
  };
  // 朝と昼は「夕まで休む」、夕と夜は「朝まで泊まる」。同じ戸口に一つずつだけ出す
  let a = null, b = null;
  rt.addInteract('inn-stay', () => {
    const A = rt.flags.air;
    return A && A.ph >= 2 ? door : null;
  }, '泊まる　宿で朝まで（20文）', () => rest(0, 20, '朝まで泊まった'), { r: 2.6 });
  rt.addInteract('inn-rest', () => {
    const A = rt.flags.air;
    if (!A || A.ph >= 2) return null;
    if (b) b.label = `休む　宿で${PH_NAME[2]}まで（10文）`;
    return door;
  }, '休む　宿で夕刻まで（10文）', () => rest(2, 10, '夕刻まで休んだ'), { r: 2.6 });
  a = rt.interacts && rt.interacts.find((it) => it.id === 'inn-stay');
  b = rt.interacts && rt.interacts.find((it) => it.id === 'inn-rest');
  return { a, b };
}
