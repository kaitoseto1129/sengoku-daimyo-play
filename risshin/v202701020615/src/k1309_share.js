// K1309（kaito 12/22「リール動画をリツイートしたり、友達にアプリをシェアしてくれたら特典がある」）
//   毎日の陣触れ（k1308_login.js）の札の下に［友に広める］。端末の共有（LINE・インスタ・X など）で、遊びの在り処と立身のリール（@senngokurisshin）を送る。
//   送り終えたら一日一度だけ銭 500。送った便りには ?ref=自分の ID を付け、その便りから初めて来た人には初めの贈り物（銭 1,000・上質な槍）。
//   紹介した側への贈り物（来た人の数で）は、オンラインの箱の係が受け口を作るまで、来た人の数を端末に覚えるだけ。?k1309=0 で前
import { ITEMS, save } from './state.js';
import { K1444EN, tr } from './i18n.js';
import { grant } from './manpai.js';   // 廿九⑭ 書けなければ渡さない（?manpai=0 で前）
export const K1309 = typeof location === 'undefined' || !/[?&]k1309=0/.test(location.search);
const KEY = 'risshin_share_v1', REF = 'risshin_ref_v1';
const WEB = 'https://kaitoseto1129.github.io/sengoku-daimyo-play/risshin/', APP = 'https://apps.apple.com/jp/app/id6816750198', IG = 'https://www.instagram.com/senngokurisshin/';
const today = (t = new Date()) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
const rd = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
const wr = (k, o) => { try { localStorage.setItem(k, JSON.stringify(o)); return true; } catch (e) { return false; } };
const myId = () => { try { return localStorage.getItem('risshin-tomo-name') || ''; } catch (e) { return ''; } };
export const sharedToday = () => rd(KEY).last === today();
// 押した手の中で呼ぶ（iPhone の共有は押した直後でないと開かない）。'shared'・'copied'・''
export async function shareGame() {
  const id = myId(), url = `${WEB}${id ? `?ref=${encodeURIComponent(id)}` : ''}`;
  const text = K1444EN ? `From foot soldier to ruler of Japan. Step into a samurai battlefield in Sengoku Risshin 3D.\niPhone: ${APP}\nBattle reels: ${IG}` : `足軽から天下へ。戦国の合戦に入り込む「戦国立身3D」\niPhone：${APP}\n合戦のリール：${IG}`;
  try { if (navigator.share) { await navigator.share({ title: K1444EN ? 'Sengoku Risshin 3D' : '戦国立身3D', text, url }); return 'shared'; } } catch (e) { if (e && e.name === 'AbortError') return ''; }
  try { await navigator.clipboard.writeText(`${text}\n${url}`); return 'copied'; } catch (e) { return ''; }
}
// 送れたら一日一度の銭。書けなければ渡さず null
export function shareReward(G) {
  const o = rd(KEY); if (o.last === today()) return '';
  if (!grant(G, [KEY], () => wr(KEY, { last: today(), n: (o.n || 0) + 1 }), () => { G.kan = (G.kan || 0) + 0.5; }, save)) return null;
  return K1444EN ? '500 coins' : '銭 500';
}
// 便りの ?ref= から初めて来た人：初めの贈り物を一度だけ（筋書きの保存が出来てから渡す）
export function refArrive() {
  if (!K1309) return;
  try { const m = /[?&]ref=([^&]+)/.exec(location.search); if (m && !rd(REF).from) wr(REF, { from: decodeURIComponent(m[1]).slice(0, 40), t: today(), given: false }); } catch (e) { /* 無ければ何もしない */ }
}
export function refGift(G) {
  const r = rd(REF); if (!K1309 || !r.from || r.given || !G || r.from === myId()) return '';
  r.given = true;
  let s = K1444EN ? '1,000 coins' : '銭 1,000';
  const give = () => { G.kan = (G.kan || 0) + 1;
  if (!G.owned.includes('spear1')) { G.owned.push('spear1'); if ((ITEMS.spear1.mult || 0) > (ITEMS[G.equip.weapon]?.mult || 0)) G.equip.weapon = 'spear1'; s += K1444EN ? ', ' + tr(ITEMS.spear1.name) : '・' + ITEMS.spear1.name; }
  };
  return grant(G, [REF], () => wr(REF, r), give, save) ? s : '';
}
refArrive();
