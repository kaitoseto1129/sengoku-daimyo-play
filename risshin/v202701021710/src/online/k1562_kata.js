// 12/26 K1562（kaito「ai武将使わずにドライブから引っ張ってきて武将入れ込んで」）：登用の画面の武将の絵を、ゲームの 3D の武将（bin/b3_*・ドライブの四人は b3_*_r）を撮った絵にする
//   絵は assets/gacha/busho/<形>.webp（胸から上）と <形>_z.webp（膝から上）。撮り直しは tools/k1562_raw.mjs（表は tools/k1562_kata.json）。形の無い武将は同じ家・身分に近い形。?k1562=0 で前（武者絵）
//   お市の方と寿桂尼は、当てられる女の形が無いので家紋の札
export const K1562 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1562') : true);
const KATA = {
  akashi_h: 'akashi_takenori',
  baba_h: 'nobuharu masanobu_k nobukimi oba_toramasa nobukado sanada_masateru yokota_takamatsu saegusa_moritomo oyamada_toramitsu obata_nobusada ogasawara_nagatoki ogasawara_sadayoshi',
  chosokabe_r: 'chosokabe_morichika kira_chikasada kono_michinao sue_harukata fukudome_chikamasa hiyama_chikaoki ike_yorikazu kennyo_honganji ito_yoshisuke tsuno_katsuoki motoyama_chikashige',
  fujitaka_h: 'hosokawa_fujitaka',
  fukushima_r: 'masanori_fukushima asai_hisamasa kaiho_tsunachika mitamura_kunisada imamura_ujinao onogi_hidetoshi taya_akimasa nomura_naotaka',
  hideaki_h: 'hideaki',
  hideie_h: 'ujiyasu tsunashige_hojo ujinao_hojo katagiri_katsumoto hojo_ujitsuna hojo_ujinori ukita_hideie toyotomi_hideyori hachisuka_iemasa kinoshita_iesada tanaka_yoshimasa hojo_genan daidoji_masashige hojo_tamemasa hojo_ujitaka yamakado_yasusada hojo_ujihide yamakado_sadakatsu mamiya_yasutoshi kimura_shigekore',
  hideyoshi: 'tokichiro hidenaga_toyotomi toyotomi_hidetsugu asano_nagamasa nakamura_kazuuji ikoma_chikamasa kuki_yoshitaka kato_mitsuyasu aoki_kazunori',
  hiroie_h: 'takamoto nobunao hiroie terumoto muneharu sadatoshi hoida_motokiyo amano_takashige sugihara_morishige ichikawa_tsuneyoshi kokushi_mototsuke kikkawa_tsuneie watanabe_nagashi mori_okimoto yoshimi_masayori',
  hori_h: 'hidemasa',
  hosokawa_r: 'nanbu_nobunao ashina_moriuji narita_ujinaga arima_harunobu hosokawa_tadaoki rokkaku_yoshikata nanbu_harumasa',
  ieyasu: 'tadatsugu sadamitsu kagekatsu yoshikiyo toyomori kiyonaga honda_masazumi naoe_nobutsuna okubo_tadasuke matsudaira_ietada okubo_tadataka ishikawa_ienari asakura_takakage asakura_kagetaka asakura_kagenori yamazaki_yoshiie uozumi_kagekata torii_kagechika takumi_kagetane uesugi_norimasa oguni_sanenori ajisaka_nagazane sanponji_sadanaga takagi_kiyohide uemura_ujiaki shibata_yasutada kitajo_kagehiro honda_hirotaka abe_masakatsu shitara_sadamichi',
  ieyasu81_h: 'tadayo chikayoshi hanzo suneemon matsudaira_tadayoshi ii_naotaka toda_tadatsugu itakura_katsushige sakai_masachika ishikawa_harushige honda_masashige',
  ieyasu_kinda_h: 'ieyasu',
  kagetsuna_h: 'kagetsuna_date tsunamoto_oniniwa terumune_date shigezane_rusu yoshiaki_mogami shiraishi_munezane katakura_shigenaga ishikawa_akimitsu hasekura_tsunenaga endo_mototsugu goto_nobuyasu koyanagawa_morimune',
  kanbei: 'kanbei',
  katsuyori_h: 'masatoyo katsuyori nobutsuna masatsuna norishige torasada kansuke takeda_yoshinobu kiso_yoshimasa tada_mitsuyori obata_toramori nagasaka_mitsukata sone_masatada hajikano_masahisa hoshina_masatoshi komai_kohakusai obata_masamori',
  kuroda_r: 'nagamasa_kuroda otomo_yoshimune takahashi_joun shiga_chikatsugu ono_shigeyuki saeki_koreyori saito_shigezane tahara_chikahiro takahashi_akitane matsura_takanobu',
  magoichi_h: 'magoichi_saika hisahide_matsunaga yuki_harutomo satomi_yoshitaka amago_haruhisa hachisuka_masakatsu ashikaga_yoshiaki kitabatake_tomonori onodera_terumichi satomi_yoshihiro yamana_toyokuni hatakeyama_takamasa',
  masamune: 'masamune',
  masanori: 'shigezane_date date_tanemune oniniwa_yoshinao date_hidemune hojo_soun watari_shigemune date_sanemoto koori_kagenaga yashiro_kageyori nakajima_munemoto shibata_munetomo ashina_moritaka',
  matabei_h: 'takanobu_ryuzoji naoshige_nabeshima sogo_kazumasa goto_matabei yamauchi_kazutoyo saito_michitoshi takekoshi_naomitsu nagai_morihiro hibino_kiyozane takenaka_shigemoto adachi_rokubei kishi_nobuchika soma_akitane kakizaki_suehiro sogo_masayasu hotta_doku satake_yoshinobu',
  mitsuhide_h: 'mitsuhide',
  mitsunari: 'mitsunari_ishida hirano_nagayasu kasuya_takenori masuda_nagamori nagatsuka_masaie sengoku_hidehisa hitotsuyanagi_naosue terasawa_hirotaka mori_hidekane maeno_nagayasu toda_katsutaka susukida_kanesuke banna_naoyuki',
  motochika_h: 'motochika kosokabe_chikayasu chosokabe_kunichika tani_tadasumi yoshida_takayori yoshida_shigeyasu tsuno_chikatada motoyama_shigetoki',
  motonari: 'motonari michiyoshi naritada munekatsu takeyoshi hiroyoshi motonaga motoyasu kikkawa_mototsune amago_tsunehisa',
  nagamasa: 'narimasa nagachika_k masanao muneshige ujimasa_hojo ujiteru_hojo kotaro_fuma date_harimune asai_nagamasa oda_nobuhide nakagawa_kiyohide hanawa_naomasa oda_nagamasu isono_kazumasa atsuji_sadayuki asai_masazumi anyoji_ujihide dodo_kuranosuke hori_hidemura toyama_tsunakage tominaga_naokatsu tame_mototada harada_munetoki kokubu_morishige hamada_kagetaka miyoshi_masayasu iwanari_tomomichi bessho_nagaharu urakami_munekage kunohe_masazane ota_ujisuke itabeoka_kosetsusai watari_motomune manpukumaru ouchi_sadatsuna mimura_motochika tamura_kiyoaki nikaido_moriyoshi hatakeyama_yoshitsugu nasu_sukeharu',
  naomasa: 'naomasa',
  niwa_h: 'nagahide mori_nagamasa akizuki_tanezane miyoshi_yoshikata tsutsui_junkei ouchi_yoshitaka sakuma_morimasa fuwa_mitsuharu hirate_masahide oda_nobukane tsuda_nobusumi mori_yoshikatsu oda_nobuhiro oda_nobumitsu miyoshi_nagayasu oda_ujiharu amago_katsuhisa ryuzoji_iekane sagara_yoshihi maeda_toshimasu shibata_katsutoyo hayashi_hidesada sadakatsu gamo_katahide ando_morinari sugaya_nagayori',
  nobuchika_h: 'nobuchika kagawa_chikakazu hisatake_chikanobu hisatake_chikanao nakajima_shigekatsu yamada_motoyoshi kira_chikazane aki_kunitora ichijo_kanesada kuwana_yoshinari nakajima_kanosuke',
  nobumasa_h: 'yasumasa mototada nobumasa katsunari nobuyasu_m tokugawa_hidetada asakura_yoshikage asakura_kagetake asakura_soteki matsudaira_yasutada torii_tadayoshi doi_toshikatsu sakai_shigetada asakura_toshikage asakura_kagetaka2 asakura_kageyuki magara_naozumi matsudaira_hirotada sakai_tadanao',
  nobunaga_h: 'nobunaga',
  // K1910 1/01：信長の白い南蛮具足の一枚を家中の十人（林秀貞・竹中半兵衛ほか）が借り、真っ白に見えていた。同じ家中の色のある二枚（丹羽・佐久間）へ分けた
  nobushige: 'sanada_nobuyuki sanada_nobuyoshi tokita_takanaga takanashi_naiki mochizuki_rokuro unno_rokuro miyoshi_seikai sanada_yukimasa kawahara_takamasa',
  nobushige_h: 'nobushige yazawa_yoritsuna sanada_nobumasa oyamada_shigemasa uderu_morikiyo kanbara_shigeharu yokotani_yukishige kirigakure_saizo ideura_masasuke',
  nobutada_h: 'oda_nobutada okabe_motonobu matsui_munenobu miura_yoshinari ii_naomori iio_tsuratatsu ihara_tadatane yui_masanobu kuno_munenaga',
  nobutoyo_h: 'kageie kagemochi katsunaga torashige masatane nobutatsu kagetsuna_n fujisuke shigeie munenobu takeda_nobutora uesugi_kagetora hara_torataka kawada_nagachika honjo_sanenori yamaura_kunikiyo yasuda_akimoto suwa_yorishige',
  nobutsuna_h: 'masayuki sanada_nobutsuna yazawa_yoriyasu sanada_nobumasa_k kawahara_tsunaie sarutobi_sasuke anayama_kosuke kimura_tsunanari kambara_yukishige',
  sakon: 'sakon',
  sakon_h: 'kenshin tomonobu shigenaga takahiro kagechika nagao_tamekage higuchi_kanetoyo jojo_masashige kakizaki_haruie arakawa_nagazane yoshie_kagesuke nagao_kagenobu nagao_harukage',
  sakuma_h: 'iehisa nobumori tadamune_i ittetsu kakken masatoshi morizumi tokitaka tadanaga oda_nobukatsu nagayoshi_miyoshi oda_nobuyuki hattori_kazutada yanada_masatsuna miyabe_keijun nonomura_masanari hishijima_kunisada hirata_masumune hineno_hirosuke saito_toshimitsu akechi_mitsuyasu nagai_nagahiro sato_tadayoshi niwa_ujikatsu takigawa_katsutoshi kabayama_yoshihisa kiire_suehisa kimotsuki_yoshikane hidetaka saito_toshiharu manmi_shigemoto yabe_iesada hanbei_takenaka',
  shibata_h: 'katsuie',
  shingen_h: 'shingen',
  tadakatsu: 'tadakatsu',
  takakage_h: 'motoharu takakage ekei takaie motozumi mori_motonori mori_hidemoto kodama_narikata shishido_mototsugu inoue_motokane mori_motoaki mori_hiromoto kurushima_michifusa shinji_takayoshi',
  takatora: 'naoie_ukita tsugaru_tamenobu soma_yoshitane nagano_narimasa ota_sukemasa yamanaka_shikanosuke shimotsuma_rairen',
  takatora_h: 'todo_takatora',
  takigawa_h: 'kazumasu',
  tosei_h: 'kanetsugu nagahide_y moritsuna yoritaka masakage_n yataro kazumasa tadachika masanobu_h hideyasu masanari oda_nobutaka sakai_ietada suda_mitsuchika hojo_ujikuni matsuda_norihide akai_naomasa endo_naotsune yoshishige_satake ando_chikasue araki_murashige mori_katsunaga kimura_shigenari honda_shigetsugu yagyu_munenori suganuma_sadamitsu amano_yasukage naito_nobunari ujiie_bokuzen mori_ranmaru hasegawa_hidekazu asai_sukemasa amenomori_kiyosada higuchi_naofusa asai_inosane okuma_tomohide takenomata_yoshitsuna hojo_tsunataka kasahara_yasukatsu hatano_hideharu ikoma_iienaga oda_nobukiyo matsudaira_kiyoyasu mizuno_tadamasa shimizu_yasuhide kyogoku_takayoshi hojo_ujitada hojo_ujifusa kajiwara_kagemune uesugi_sadazane osuka_yasutaka kasai_harunobu sano_munatsuna chiba_kunitane oyama_hidetsuna',
  toshiie: 'toshiie',
  tsuneoki_h: 'tsuneoki',
  ujisato: 'ujisato',
  ukon: 'otomo_sorin takayama_ukon usuki_akinobu tsunokuma_sekishu yoshihiro_shigenobu tokito_tsurasada yufu_koreyoshi komono_masutoki ichimanda_akizane shiga_doki munakata_ujisada',
  yamagata_h: 'masakage nobushige_t torayasu nobukata sanada_yukitaka atobe_katsusuke asari_nobutane',
  yoshiaki: 'kiyomasa kato_yoshiaki wakisaka_yasuharu maeda_gen_i horio_yoshiharu asano_yoshinaga toyotomi_hidekatsu kuwayama_shigeharu ono_harunaga',
  yoshihiro: 'yoshihisa tadasuke tadakata arinobu mochihisa shimazu_takahisa shimazu_tadachika kimotsuki_kanetsugu honda_chikasada shirahama_shigemasa shimazu_hisayasu honda_chikayasu',
  yoshihiro_h: 'yoshihiro toshihisa tadamune toyohisa tadatsune tokihisa tadakura tadamasa shimazu_tadayoshi shimazu_yoshitora machida_hisamasu ijuin_tadaaki hongo_tadasuke nejime_shigenaga kamata_masachika',
  yoshimoto: 'bekki_akitsura asahina_yasuyoshi sekiguchi_ujizumi sena_ujitoshi udono_nagamochi iio_noritsura yoshihiro_akimasa yoshioka_akioki tawara_chikakata takita_shigechika otomo_yoshiaki omura_sumitada',
  yoshimoto_h: 'imagawa_yoshimoto imagawa_ujizane taigen_sessai asahina_yasutomo okabe_masatsuna imagawa_ujichika yamaguchi_norisugu',
  yoshinari_h: 'yoshinari magara_naotaka saito_dosan saito_yoshitatsu saito_tatsuoki asakura_sadakage asakura_kagetsune maenami_yoshitsugu tomita_nagashige kawai_yoshimune toki_yorinari endo_morikazu inada_danjo saito_magoshiro saito_kihei kanemaki_yoshinobu inaba_sadamichi',
  yoshitsugu: 'yoshitsugu_otani',
  yukinaga_h: 'konishi_yukinaga',
};
const OF = new Map(Object.entries(KATA).flatMap(([k, v]) => v.split(' ').map((id) => [id, k])));
const DIR = new URL('../../assets/gacha/busho/', import.meta.url).href;
// 12/28（あいみ「これ参考にして3人描いて取り入れて」）：謙信・景家・兼続は、送られた古い絵から起こした絵（tools/ekaki/k1228_ekaki.js・出所 docs/CREDITS.md）。?k1228e=0 で前（3D の武将の絵）
const EKAKI = typeof location === 'undefined' || /[?&]k1228e=0(&|$)/.test(location.search) ? {} : { kenshin: 'kenshin_e', kageie: 'kageie_e', kanetsugu: 'kanetsugu_e' };
export const isEkaki = (id) => !!EKAKI[id];
// 丙16（K1886・12/30）：佐久間・信玄・勝頼の三領（46人が使う）は、胴の金襴の菱の格子が金網に見えた→手本の地紋に塗り替えて撮り直した絵（tools/b3_kinran.py・busho3d.js と同じ旗）。?k1886kin=0 で前
const KIN = typeof location !== 'undefined' && /[?&]k1886kin=0(&|$)/.test(location.search) ? new Set() : new Set(['sakuma_h', 'shingen_h', 'katsuyori_h']);
// K1886（12/30）：陣羽織の四領（30人が使う）は、Blender で仕立て直した形（src/k1886_jinbaori.js と同じ旗）で撮り直した絵。?k1886jin=0 で前
const JIN = typeof location !== 'undefined' && /[?&]k1886jin=0(&|$)/.test(location.search) ? new Set() : new Set(['hideaki_h', 'takigawa_h', 'katsuyori_h', 'ieyasu81_h']);
export const bushoSrc = (id, zen) => (EKAKI[id] ? `${DIR}${EKAKI[id]}${zen ? '_z' : ''}.webp` : OF.has(id) ? `${DIR}${OF.get(id)}${JIN.has(OF.get(id)) ? '_j' : KIN.has(OF.get(id)) ? '_k' : ''}${zen ? '_z' : ''}.webp` : '');
