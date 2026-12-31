// K1843：大名の城攻めの英語
export default [
  ['城攻め', 'Sieges'], ['この城を攻める', 'Attack this castle'], ['殿の城になった', 'This castle is now yours'],
  ['有利', 'Favorable'], ['五分', 'Even'], ['不利', 'Unfavorable'], ['山城', 'Mountain castle'], ['平城', 'Plains castle'], ['砦', 'Fort'], ['家老', 'Chief retainer'],
  ['軍配は殿の手に。門は門破りの組が打ちまする', 'The army is yours to command, my lord. The ram crew will take the gate'],
  ['寄せ場まで', 'To the staging ground'], ['者ども、殿に続け！　竹束を押し立てて寄せよ！', 'Follow our lord! Bamboo shields up, advance!'],
  ['堀に道が通りました。殿、軍配を！', 'The moat is bridged. Your command, my lord!'], ['本丸にござる！　城将は御殿に！', 'The inner keep! Their commander is in the palace!'],
  ['殿、日が傾いてまいりました。日暮れまでに落とさねば', 'My lord, the sun is sinking. We must take it before dusk'],
  ['日が暮れ、兵を退いた', 'Night fell and the army withdrew'], ['殿、今日はここまでにござる。兵を退きましょう', 'No more today, my lord. Let us withdraw'],
  ['寄せ手の大将か！　相手にとって不足なし。参る！', 'So you lead them! A worthy foe. Have at you!'], ['打って出た城兵', 'Sallying garrison'],
  ['殿、西より城兵が打って出ましたぞ！', 'My lord, the garrison sallies from the west!'], ['殿、東より城兵が打って出ましたぞ！', 'My lord, the garrison sallies from the east!'],
  [/^殿！　(.+?)、手勢を率いて参陣つかまつった！$/, (m, t) => `My lord! ${t(m[1])} is here with his men!`],
  [/^殿、(.+?)にござる。籠るは(.+?)の兵、およそ([\d,]+)$/, (m, t) => `My lord, ${t(m[1])}. About ${m[3]} men of ${t(m[2])} hold it`],
  [/^(.+?)、落ちましたぞ！　今日より殿の城にござる！$/, (m, t) => `${t(m[1])} has fallen! It is yours from today, my lord!`],
  [/^(.+?)、破れましたぞ！　次は(.+?)にござる$/, (m, t) => `${t(m[1])} is broken! Next, ${t(m[2])}`],
  [/^(?:【?寄せ場】?›【?門】?›【?本丸】?　)寄せ場まで進み、軍勢を寄せる$/, () => 'Lead the army to the staging ground'],
  [/^(?:【?寄せ場】?›【?門】?›【?本丸】?　)(.+?)を破れ(（軍配で門へ進め、自分は先頭で斬れ）)?$/, (m, t) => `Break ${t(m[1])}${m[2] ? ' (command the army forward, fight at the front)' : ''}`],
  [/^(?:【?寄せ場】?›【?門】?›【?本丸】?　)本丸へ押し込み、御殿の城将を討つ$/, () => 'Storm the inner keep and slay the commander'],
];
