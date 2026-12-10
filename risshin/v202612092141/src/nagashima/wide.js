// 12/09 クラウドか K834（kaito 12/08「全ての合戦場を広く」）：長島の広げ方（墨俣 sunomata/wide.js・稲葉山と同じ型）。
//   長島城・願証寺と寺内町・屋長島・中江の城と堀・堤の砦・岸の柵・三本の川筋と細い堤・舟着場は、任務の持ち場と案内に付くので座標は一つも変えない。
//   地面の端だけを 180→230 へ外へ伸ばし（格子の数も 144→184 で一目 2.5m のまま＝堤と柵際の土塁を粗くしない）、動ける端を 176→226 に。
//   川筋（z −30 と z −134 の東西の帯）はもとから ±240 まで通っているので新しい端まで届く。輪中の外の田だけ新しい端まで伸ばす。
//   布陣の表（FUJIN.nagashima）は織田の岸の後ろの二列だけを箱（x ±60・z ≦60）の外へ 1.6 倍で押し出し、一揆の門徒の塊は島の在所のそばのまま。
//   木と草の数は広げた面積の分だけ増やし、輪中の濃さを変えない。?k824=0 か ?k824=nagashima で前
import { wideOf, wideBox } from '../field_wide.js';
export const NK = wideOf('nagashima');
export const NB = wideBox(NK, { x0: -60, x1: 60, z0: -200, z1: 60 });
export const NB_HALF = NK === 1 ? 180 : 230;
export const NB_SEG = NK === 1 ? undefined : Math.round(NB_HALF * 2 / 2.5);
export const NB_LIM = NK === 1 ? undefined : NB_HALF - 4;
export const NB_AREA = (NB_HALF / 180) ** 2;
