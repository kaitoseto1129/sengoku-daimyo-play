// 史実に合わせた天気と、戦の途中の移ろい（kaito 11/1「天気と時刻」）。
// 雨・霧・夕暮れの見え方と遊びへの効き（鉄砲の湿り・ぬかるみの足・見通し）は既存の作り
// （world_update・weather_gameplay・terrain_tags）がそのまま受ける。ここは「いつ・どれだけ」だけを決める。
// 天気の筋書きを自前で持つ戦（桶狭間の豪雨・森部・木目峠・大河内・手取川・刀根坂）はここに書かない。
//   mist：朝霧・川霧（一分ほどで晴れていく）
//   wet：前夜の雨で湿った土（0〜1。足が重く、土煙が立たない）
//   rain：[[秒, 雨の強さ 0〜1], …] 戦の途中で雨を強める・弱める（強い雨は火縄を湿らせる）
//   dusk：その秒で日が傾き、六十秒かけて夕暮れへ
const PLAN = {
  // 関ヶ原：前夜からの雨で野は泥、朝は濃い霧で敵味方が見えなかった。
  sekigahara: { mist: true, wet: 0.6 },
  // 設楽原：梅雨どきで前夜も雨。土は湿るが、当日の雨は無い（鉄砲は撃てる）。
  shitaragahara: { wet: 0.45 },
  // 姉川：夜明けの川霧の中で始まった。
  anegawa: { mist: true },
  // 小谷：嵐は八月十二日夜の大嶽の時（信長公記）。二十七日夜の晴雨は史料に無いので降らせない（雨で火縄が湿ると、
  //   登る間ずっと鉄砲が来る城攻めにならない。kaito BR）。月の半ばの嵐の後で土だけ湿る。
  odani: { wet: 0.3 },
  // 金ヶ崎は戦の定義の薄曇りを保つ。当日の時刻は未詳で、百五十秒で夕暮れへ飛ばさない。
  // 道明寺：朝の濃霧で後詰が遅れた。
  domyoji: { mist: true },
  //   overcast：曇りの日（一面の薄雲・柔らかい影・雲の影なし）。開戦の札の「曇」と空を合わせる（11/7 共通の係）
  // 稲生：前日の大雨の後の薄雲（札も「曇」）。田はぬかるむ。
  inou: { overcast: true, wet: 0.45 },
};

// K1895（aimi 12/31「天気や、季節によって変わる風景を取り入れて。桜や雨」）：天気の筋書きを持たない戦に、季節の小雨を一度だけ通す。
//   花の雨（三月）・梅雨（五・六月）・秋の時雨（九・十月）。戦の名から決めるので、同じ戦はいつも同じ天気。強さは 0.27 まで＝火縄を湿らせない・足音も矢も前のまま（遊びの難しさを変えない）。
//   史料で晴れ・霧と分かる戦、雪の戦、戦が自分で雨や空を替える戦では降らせない。?k1895=0・?k1895ame=0 で前、?k1895ame=1 で必ず
const AMEQ = typeof location === 'undefined' ? '' : location.search || '';
const AME_OFF = /[?&]k1895(ame)?=0(&|$)/.test(AMEQ), AME_ON = /[?&]k1895ame=1(&|$)/.test(AMEQ);
const HARE = /nagashino|shitaragahara|sekigahara|okehazama|honnoji|online|dojo|hiei|shigisan|^iga$|hachimanbara|kawanakajima|tedorigawa|^e06_odawara$/;   // 火攻め・川中島の霧・自前の雨の戦も外す。214 戦のうち 20 戦で降る（12/31 数え）
//   晴れ・霧・豪雨と分かっている戦、御殿の中、対戦と稽古
export function seasonRain(id, d) {
  if (AME_OFF || !d || !id || PLAN[id] || HARE.test(id) || d.snow || d.mist || d.hail || d.lightning || d.kisetsuTown || d.noKisetsu || d.dojo) return null;
  let h = 7; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  const m = d.kisetsuM, every = m === 5 || m === 6 ? 2 : m === 3 || m === 9 || m === 10 ? 3 : 0;
  if (!AME_ON && !(every && h % every === 0)) return null;
  return AME_ON ? { at: 3, dur: 600, k: 0.27 } : { at: 90 + (h >>> 4) % 150, dur: 130 + (h >>> 8) % 90, k: 0.2 + ((h >>> 12) % 8) / 100 };
}
function seasonRainTick(rt, id) {
  const W = rt.world; if (!W || rt.over) return;
  let S = rt._kame; if (S === undefined) S = rt._kame = seasonRain(id, W.def);
  if (!S || S.end) return;
  const t = rt.t - S.at; if (t < 0) return;
  if (S.set !== undefined ? W.targetRain !== S.set : W.targetRain > 0 || W.timeKey === 'storm' || W.timeKey === 'night') { S.end = true; W.kisetsuAme = W.kisetsuNure = false; return; }   // 戦の筋書きが天気を握ったら手を引く
  W.kisetsuAme = W.kisetsuNure = true;
  const v = S.k * Math.min(1, Math.max(0, t / 25)) * Math.min(1, Math.max(0, (S.dur - t) / 25));
  if (t >= S.dur) { S.set = 0; W.setRainTarget(0); if (W.rainLevel < 0.02) { S.end = true; W.kisetsuAme = false; } return; }
  S.set = v; W.setRainTarget(v);
}

export function weatherPlanOf(id) { return PLAN[id] || null; }

// 世界を作る前に、戦の定義の写し（wdef）へ霧と湿りを入れる。定義の元は書き換えない。
export function weatherPlanWorld(id, wdef) {
  const p = PLAN[id];
  if (!p) return wdef;
  if (p.mist && wdef.mist == null) wdef.mist = true;
  if (p.wet && wdef.wetStart == null) wdef.wetStart = p.wet;
  if (p.overcast && wdef.overcast == null) wdef.overcast = true;
  return wdef;
}

// 毎コマ呼ぶ。決着後や筋書きが天気を握る戦では何もしない。
export function weatherPlanTick(rt, id) {
  const p = PLAN[id];
  if (!p) seasonRainTick(rt, id);
  if (!p || rt.over || !rt.world) return;
  const W = rt.world, st = rt._wplan || (rt._wplan = { i: 0, dusk: false, said: false });
  if (p.rain) {
    while (st.i < p.rain.length && rt.t >= p.rain[st.i][0]) {
      const want = p.rain[st.i][1];
      W.setRainTarget(want);
      // 雨が強まった時に一度だけ、近くの味方が火縄を気にする（台詞は一度きり）。
      if (want >= 0.5 && !st.said && rt.t > 5) { st.said = true; rt.after(4, () => { if (!rt.over) rt.bark('雨が強い。火縄を濡らすな'); }); }
      st.i++;
    }
  }
  if (p.dusk && !st.dusk && rt.t >= p.dusk && W.timeKey === 'day') { st.dusk = true; W.setTime('dusk'); }
}
