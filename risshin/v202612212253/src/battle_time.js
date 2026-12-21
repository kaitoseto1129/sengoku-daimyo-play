import { mixGrade } from './grade.js';
// 12/17 クラウドか（重さ全戦共通・稲葉山〔実機 Safari 10.6fps〕）：日の時計は毎コマ時刻をわずかに進め、色（霧・空・日・半球光・格付け）を毎コマ少しずつ
//   変えていた（霧の色で一コマ 6e-5 ほど＝目に見えない差）。three は値が前と同じ時だけ送りを省くので、毎コマ全部のシェーダへ霧の色・白の釣り合い・
//   光の色を送り直していた（稲葉山で一コマ uniform3f 約 280 回のうち約 150）→色を決める時刻だけ 0.02 時（遊びで約半秒）の段に丸める
//   （一段の色の差は 3e-4 ほどで 8 ビットの一目盛より小さい・日の向きはこれまでどおり毎コマ・?k1217dc=0 で前）
const K1217DC = !/[?&]k1217dc=0/.test(globalThis.location?.search || '');

// 要件の時間帯を数分の戦へ縮める。秒数や細かな時刻は史実の断定ではなく、移ろいの目安。
// 夜討ち・日をまたぐ包囲・独自の夜明けは、戦の定義の段取りを保つ。
const HOURS = {
  okehazama: { day: [12, 13, 150], storm: [13, 14, 90], after: [14, 15, 180] },
  // 当日付信長書状の巳刻を採る。公記の卯刻とは異なり、十時は換算の目安。
  // 書状翻刻：福井県立図書館公開「姉川合戦の事に関する史料的考察」二十一頁。
  // https://www.library-archives.pref.fukui.lg.jp/tosyo/file/614648.pdf
  // 終了時刻と各段の長さは遊び用の補い。追撃へ移っても光は連続して変える。
  // 湖北の北緯約三十五度半、旧暦六月末（太陽暦八月上旬）の赤緯約十六度。
  // 時刻は真太陽時の目安。天気や当日の厳密な観測値を再現するものではない。
  // 11/6（critic60・二2）：信長公記の「卯の刻」の当たりから朝の低い日で始める（書状の巳刻は押し合いの山場の頃として朝のうちに収める）。
  anegawa: { day: [6.5, 10, 300], afternoon: [10, 12.5, 120], solar: [35.43, 16] },
  // 公記の夜明けから未の刻までの戦い。追撃は未の刻以後として縮める。
  shitaragahara: { day: [6, 14, 320], afternoon: [14, 16, 180] },
  sekigahara: { day: [8, 14, 420] },
  // 信長公記巻十一の辰刻から午刻。晴れ具合と四分への縮め方は推定。
  kizugawa: { day: [8, 12, 240] },
  // 墨俣の昼→夕暮れは伝承をもとにした守りの場面。史実の開戦時刻とは扱わない。
  sunomata: { day: [12, 14, 120], afternoon: [14, 16, 150], dusk: [16, 17.8, 180] },
  // 箕作は申の刻から夜へ。夜への切替と松明は戦の台本が受け持つ。
  // 10/30 vis_f：申の刻の始め（十五時）から。西日の明るい間を少し長くし、開戦の画面を暗く沈めない。
  mitsukuri: { day: [15, 17, 90], dusk: [17, 18, 90] },
  // 鴫野：慶長十九年十一月二十六日（太陽暦1615年1月上旬）の夜明けに柵へ取り付き、昼過ぎまで堤で押し合った（docs/journey/k10_shigino.md）。
  // 冬至すぎの低い日（赤緯 約−22.6度・大坂 北緯34.7度）。六分ほどで朝七時から昼一時へ移す。時刻は移ろいの目安。
  k10_shigino: { day: [7, 13, 360], solar: [34.69, -22.6] },
};
const COLORS = ['sky', 'fog', 'sun', 'hemiSky', 'hemiGround', 'top', 'glow'];
const VALUES = ['sunI', 'hemiI', 'glowK', 'cover', 'cloudDark', 'vis', 'cloud'];

export class BattleTime {
  static supports(key) { return !!HOURS[key]; }
  constructor(world, key) {
    this.world = world;
    this.hours = HOURS[key];
    // 季節を指定した戦だけ、緯度と赤緯の三角比を開戦時に用意して使い回す。
    const solar = this.hours.solar, rad = Math.PI / 180;
    this.solar = solar ? {
      sinLat: Math.sin(solar[0] * rad), cosLat: Math.cos(solar[0] * rad),
      sinDec: Math.sin(solar[1] * rad), cosDec: Math.cos(solar[1] * rad),
    } : null;
    this.hour = this.hours.day[0];
    this.elapsed = 0;
    this.total = 0;
    this.eveningEnd = key === 'sunomata';
    this.key = world.timeKey;
    // 色・方向・山の作業用の入れ物は開戦時に一度だけ作る。
    this.morning = world.lookOf('morning');
    this.noon = world.lookOf('noon');
    this.dusk = world.lookOf('dusk');
    this.look = world.currentLook();
    this.mountA = this.look.sky.clone();
    this.mountB = this.look.sky.clone();
    this.tick(0);
  }
  tick(dt) {
    const W = this.world;
    if (this.key !== W.timeKey) { this.key = W.timeKey; this.elapsed = 0; }
    const stage = this.hours[this.key];
    if (!stage) return;
    if (!this.stopped) {
      this.elapsed += dt;
      this.total += dt;
      let target = stage[0] + (stage[1] - stage[0]) * Math.min(1, this.elapsed / stage[2]);
      // 普請が長引いても、七分の守りの締切では日が暮れる。
      if (this.eveningEnd) target = Math.max(target, 12 + 5.8 * Math.min(1, this.total / 420));
      // 待ちを飛ばしても日を瞬間移動させず、同じ時間帯へ戻っても逆行しない。
      this.hour += Math.min(Math.max(0, target - this.hour), dt * 0.04);
    }
    const h = this.hour, L = this.look, hc = K1217DC ? Math.round(h * 50) / 50 : h;
    if (this.key === 'day' || this.key === 'afternoon' || this.key === 'dusk') {
      const a = hc < 12 ? this.morning : this.noon;
      const b = hc < 12 ? this.noon : this.dusk;
      const k = hc < 12 ? Math.max(0, Math.min(1, (hc - 6) / 6)) : Math.max(0, Math.min(1, (hc - 14) / 4));
      const s = k * k * (3 - 2 * k);
      for (let i = 0; i < COLORS.length; i++) { const p = COLORS[i]; L[p].copy(a[p]).lerp(b[p], s); }
      for (let i = 0; i < VALUES.length; i++) { const p = VALUES[i]; L[p] = a[p] + (b[p] - a[p]) * s; }
      for (let i = 0; i < L.mount.length; i++) L.mount[i] = this.mountA.set(a.mount[i]).lerp(this.mountB.set(b.mount[i]), s).getHex();
      mixGrade(L.grade, a.grade, b.grade, s);
      W.applyLook(L);
    }
    // 東から昇り、南を通って西へ沈む。朝夕は低く、昼は高いので影の長さも変わる。
    // 地図の東を＋横、北を－奥行きとする。雨雲が変わっても日の位置は変えない。
    const angle = (h - 6) * Math.PI / 12;
    if (this.solar) {
      // 太陽の水平座標。夏は正午の高度が増し、影が北へ短く伸びる。
      // https://gml.noaa.gov/grad/solcalc/solareqns.PDF
      const s = this.solar, meridian = Math.sin(angle);
      L.sunDir.set(s.cosDec * Math.cos(angle),
        Math.max(0.015, s.sinLat * s.sinDec + s.cosLat * s.cosDec * meridian),
        s.sinLat * s.cosDec * meridian - s.cosLat * s.sinDec).normalize();
    } else {
      L.sunDir.set(Math.cos(angle), Math.max(0.015, Math.sin(angle) * 0.85), Math.sin(angle) * 0.45).normalize();
    }
    W.sunOffset.copy(L.sunDir).multiplyScalar(120);
    W.skyMat.uniforms.sunDir.value.copy(L.sunDir);
    this.mist = Math.max(0, Math.min(1, (10 - h) / 4));
  }
  get label() { return this.hour < 10 ? '朝' : this.hour < 13 ? '昼' : this.hour < 16 ? '昼下がり' : '夕暮れ'; }
}
