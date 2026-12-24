// K516 F83（12/23）：パソコン 1600×900 の英語で、戦を選ぶ地図（k1274_map.js）の釦・題と、14字で切った所の名の訳を足す（英語の時だけ読む表）
export default [
  ['試しの野：備の動きを見届けよ','Test field: watch the units move'], ['試しの城攻め：城を落とせ','Test castle siege: take the castle'], ['試しの砦攻め：砦を落とせ','Test fort assault: take the fort'],
  ['敵の陣へ火をかけ、竹束と兵糧の小屋を焼け','Set fire to the enemy camp and burn the bamboo bundles and provision huts'], ['城方の大将を討ち取る','Kill the castle’s commander'],
  ['討ち取り：', 'Kills: '], ['地図', 'Map'], ['一覧', 'List'], ['この戦を選ぶ', 'Choose this battle'], ['開き方を見る', 'See how to unlock'],
  ['日本地図で戦を選ぶ', 'Choose a battle on the map of Japan'], ['編を選ぶ', 'Choose a campaign'],
  ['信濃国 八幡原（第四次川中島', 'Shinano, Hachimanbara (4th Kawanakajima)'], ['信濃の八幡原（第四次川中島', 'Shinano, Hachimanbara (4th Kawanakajima)'],
  ['槍を揃えて進め！', 'Advance with spears level!'],
  ['美濃国 木曽川・岐阜（もしも', 'Mino, Kiso River & Gifu (what-if)'],
];

// ?f83en=1（既定切・英語の時だけ読み込まれる。12/23 に ?f83pc・?f83pk・?f83ip を一つに）：戦を選ぶ札の名・所の字が切れない・戦を選ぶ地図の丸い釦と天下の地図の旗が 44px 以上
try {
  if (typeof document !== 'undefined' && /[?&]f83en=1(&|$)/.test(location.search)) {
    const s = document.createElement('style');
    s.textContent = '.pk-pl{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;line-height:1.15;text-align:right;max-width:72%!important}'
      + '.pk-nm{-webkit-line-clamp:5!important}'
      + '@media (max-height:500px){html:root[lang="en"] body #hud#hud#hud#hud#hud#hud #h-prog#h-prog#h-prog#h-prog.goal-mode.goal-mode{max-width:min(300px,36vw)!important}}'
      + 'html[lang="en"]:not(.k1254wrap-off) body #hud#hud#hud#hud#hud#hud#hud #h-prog#h-prog#h-prog#h-prog.goal-mode.goal-mode .pg-goals li.now span{-webkit-line-clamp:3!important;line-clamp:3!important}'   // 任務の一行は三行まで（iPad・パソコンでも。既定は二行で切れる）   // 右上の任務の札（携帯）：英語は 27vw・上限240px → 36vw・上限300px・三行まで（?f64mis=1 と同じ。f83en だけでも効く）
      + '@media (orientation:portrait) and (min-width:700px){html:root[lang="en"] body #hud#hud#hud#hud#hud#hud #h-prog#h-prog#h-prog#h-prog{max-width:300px!important}html[lang="en"]:not(.k1254wrap-off) body #hud#hud#hud#hud#hud#hud#hud #h-prog#h-prog#h-prog#h-prog.goal-mode.goal-mode .pg-goals li.now span{-webkit-line-clamp:4!important;line-clamp:4!important}}'   // iPad 縦：右上の任務の札が左上の釦の列（ホーム）に被らない
      + '#k782sub{font-size:15px!important}'   // 戦の中の台詞の字幕（武将の声・知らせ）：字は 15px（右の釦に被らないよう幅は元のまま。二行に収めるのは英文を短くして）
      + 'html body #screen .eval.ev2 .rs-goals li span{-webkit-line-clamp:4!important;line-clamp:4!important}'   // 評定の札の『目標』の一行：英語は二行で切れる（14〜15px）ので四行まで
      + '#intro .card .sides em{font-size:max(12px,.85em)!important}'   // 始めの札の『vs』が 11.9px（12px 未満）
      + '.j3-ban.min{min-width:46px!important;min-height:46px!important}'
      + '@media (min-width:1000px){.k74-dot{width:44px!important;height:44px!important;min-height:44px!important}.k74-dot.on{width:48px!important;height:48px!important}}';   // 携帯は丸が重なるので 34px のまま（::after で押せる所は 46px）
    document.head.appendChild(s);
  }
} catch (e) { /* 無ければそのまま */ }

// 戦を選ぶ地図の国名（canvas に描く字は訳の表が届かない）：英語の時だけ k1274_map.js が globalThis.__f83ProvEn を引く
globalThis.__f83ProvEn = { 松前: 'Matsumae', 陸奥: 'Mutsu', 陸中: 'Rikuchu', 陸前: 'Rikuzen', 岩代: 'Iwashiro', 磐城: 'Iwaki', 羽後: 'Ugo', 羽前: 'Uzen', 常陸: 'Hitachi', 下野: 'Shimotsuke', 上野: 'Kozuke', 下総: 'Shimosa', 上総: 'Kazusa', 安房: 'Awa', 武蔵: 'Musashi', 相模: 'Sagami', 伊豆: 'Izu', 駿河: 'Suruga', 甲斐: 'Kai', 信濃: 'Shinano', 遠江: 'Totomi', 三河: 'Mikawa', 尾張: 'Owari', 美濃: 'Mino', 飛騨: 'Hida', 越中: 'Etchu', 能登: 'Noto', 加賀: 'Kaga', 越前: 'Echizen', 越後: 'Echigo', 佐渡: 'Sado', 若狭: 'Wakasa', 近江: 'Omi', 山城: 'Yamashiro', 丹波: 'Tanba', 丹後: 'Tango', 摂津: 'Settsu', 河内: 'Kawachi', 和泉: 'Izumi', 大和: 'Yamato', 伊賀: 'Iga', 伊勢: 'Ise', 志摩: 'Shima', 紀伊: 'Kii', 但馬: 'Tajima', 播磨: 'Harima', 因幡: 'Inaba', 伯耆: 'Hoki', 美作: 'Mimasaka', 備前: 'Bizen', 備中: 'Bitchu', 備後: 'Bingo', 出雲: 'Izumo', 石見: 'Iwami', 隠岐: 'Oki', 安芸: 'Aki', 周防: 'Suo', 長門: 'Nagato', 淡路: 'Awaji', 阿波: 'Awa', 讃岐: 'Sanuki', 伊予: 'Iyo', 土佐: 'Tosa', 豊前: 'Buzen', 豊後: 'Bungo', 筑前: 'Chikuzen', 筑後: 'Chikugo', 肥前: 'Hizen', 肥後: 'Higo', 日向: 'Hyuga', 大隅: 'Osumi', 薩摩: 'Satsuma', 壱岐: 'Iki', 対馬: 'Tsushima' };
