/* Words, items and every line the donut says.
   Shared by the app (window.CONTENT) and the build step that turns each line into a voice file (node: require).
   Each line is [shown in the bubble, spoken]. Spoken text uses katakana for single letters,
   so は and へ are read as letters, not as particles. */
(function(root){
const NAME=(root.APP_NAME||'').trim();
const CHAN=NAME?NAME+'ちゃん':'きみ';

const CATS=[
 {k:'animal',icon:'🐶',name:'どうぶつ',words:[['いぬ','🐶','わんわん'],['ねこ','🐱','にゃーん'],['うさぎ','🐰','ぴょんぴょん'],['うし','🐮','もー'],['かえる','🐸','けろけろ'],['ひよこ','🐤','ぴよぴよ'],['らいおん','🦁','がおー'],['さる','🐵','うっきー']]},
 {k:'food',icon:'🍎',name:'たべもの',words:[['りんご','🍎','しゃりしゃり'],['いちご','🍓','あまーい'],['みかん','🍊','すっぱい'],['すいか','🍉','つめたい'],['もも','🍑','ふわふわ'],['おにぎり','🍙','もぐもぐ'],['たまご','🥚','ころころ'],['にんじん','🥕','ぽりぽり']]},
 {k:'ride',icon:'🚗',name:'のりもの',words:[['くるま','🚗','ぶーぶー'],['ひこうき','✈️','びゅーん'],['ふね','🚢','ぼー'],['ろけっと','🚀','ごごご'],['とらっく','🚚','がたごと'],['へりこぷたー','🚁','ばたばた'],['たくしー','🚕','ぷっぷー'],['しょうぼうしゃ','🚒','うーかんかん']]},
 {k:'home',icon:'🏠',name:'おうち',words:[['いす','🪑','すわろう'],['ほん','📖','よもうね'],['くつ','👟','はこうね'],['かさ','☂️','あめの ひ'],['とけい','⏰','ちくたく'],['はさみ','✂️','ちょきちょき'],['めがね','👓','よく みえる'],['かぎ','🔑','かちゃっ']]}
];
CATS.forEach(c=>c.words=c.words.map(([w,e,s])=>({w,e,s})));
const ALL=CATS.flatMap(c=>c.words);
const NUM=['','いち','に','さん','よん','ご','ろく','なな','はち','きゅう','じゅう'];
const KO=['','いっこ','にこ','さんこ','よんこ','ごこ','ろっこ','ななこ','はっこ','きゅうこ','じゅっこ'];
const kata=s=>s.replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+0x60));

const ITEMS=[
 {id:'c-red',k:'color',v:'#e93325',n:'あか'},{id:'h-none',k:'hat',v:'',n:'ぼうし なし',ic:'🙂'},{id:'ch-none',k:'chest',v:'',n:'むね なし',ic:'🙂'},
 {id:'ch-bowtie',k:'chest',v:'bowtie',n:'ちょうネクタイ',ic:'🦋'},{id:'h-nightcap',k:'hat',v:'nightcap',n:'ナイトキャップ',ic:'🌙'},{id:'d-blue',k:'deco',v:'#2f45e0',n:'あおい リボン'},
 {id:'h-ribbon',k:'hat',v:'ribbon',n:'リボン',ic:'🎀'},{id:'c-pink',k:'color',v:'#ff5f86',n:'ピンク'},{id:'ch-medal',k:'chest',v:'medal',n:'メダル',ic:'🏅'},
 {id:'h-flower',k:'hat',v:'flower',n:'おはな',ic:'🌸'},{id:'c-yellow',k:'color',v:'#ffcf2e',n:'きいろ'},{id:'h-crown',k:'hat',v:'crown',n:'おうかん',ic:'👑'},
 {id:'c-purple',k:'color',v:'#8a3df0',n:'むらさき'},{id:'ch-ribbon',k:'chest',v:'ribbon',n:'むねの リボン',ic:'🎀'},{id:'d-pink',k:'deco',v:'#ff7aa8',n:'ピンクの リボン'},
 {id:'h-jester',k:'hat',v:'jester',n:'ピエロぼうし',ic:'🎪'},{id:'c-orange',k:'color',v:'#ff8a1f',n:'オレンジ'},{id:'h-beret',k:'hat',v:'beret',n:'ベレーぼう',ic:'🎨'},
 {id:'g-glasses',k:'glasses',v:'round',n:'めがね',ic:'👓'},{id:'d-yellow',k:'deco',v:'#ffc83a',n:'きいろの リボン'},{id:'ch-tie',k:'chest',v:'tie',n:'ネクタイ',ic:'👔'},
 {id:'h-phones',k:'hat',v:'phones',n:'ヘッドホン',ic:'🎧'},{id:'c-soda',k:'color',v:'#62c4ff',n:'みずいろ'},{id:'d-green',k:'deco',v:'#3fbf6a',n:'みどりの リボン'},
 {id:'h-tophat',k:'hat',v:'tophat',n:'シルクハット',ic:'🎩'},{id:'c-matcha',k:'color',v:'#8cbf55',n:'みどり'},{id:'d-purple',k:'deco',v:'#8a4dff',n:'むらさきの リボン'},
 {id:'c-black',k:'color',v:'#2a2522',n:'くろ'},{id:'c-choco',k:'color',v:'#5b2f1d',n:'チョコ'},{id:'c-vanilla',k:'color',v:'#fff1dc',n:'バニラ'}
 // added in v1.6 (given out in this order after the ones above)
 ,{id:'h-usamimi',k:'hat',v:'usamimi',n:'うさみみ',ic:'🐰'},{id:'hd-wand',k:'hold',v:'wand',n:'ほしの ステッキ',ic:'🪄'},{id:'t-sprinkles',k:'topping',v:'sprinkles',n:'カラースプレー',ic:'🎊'},
 {id:'sh-pink',k:'shoes',v:'#ff6fb5',n:'ピンクの くつ'},{id:'c-mint',k:'color',v:'#7fe0c8',n:'ミント'},{id:'g-sun',k:'glasses',v:'sun',n:'サングラス',ic:'🕶️'},
 {id:'ch-necklace',k:'chest',v:'necklace',n:'しんじゅの ネックレス',ic:'📿'},{id:'h-tiara',k:'hat',v:'tiara',n:'ティアラ',ic:'👸'},{id:'hd-balloon',k:'hold',v:'balloon',n:'ふうせん',ic:'🎈'},
 {id:'d-red',k:'deco',v:'#e93325',n:'あかい リボン'},{id:'gl-yellow',k:'gloves',v:'#ffcf2e',n:'きいろの てぶくろ'},{id:'t-stars',k:'topping',v:'stars',n:'ほしの トッピング',ic:'✨'},
 {id:'h-nekomimi',k:'hat',v:'nekomimi',n:'ねこみみ',ic:'🐱'},{id:'c-lavender',k:'color',v:'#b9a3ff',n:'ラベンダー'},{id:'hd-icecream',k:'hold',v:'icecream',n:'アイスクリーム',ic:'🍦'},
 {id:'ch-scarf',k:'chest',v:'scarf',n:'マフラー',ic:'🧣'},{id:'g-heart',k:'glasses',v:'heart',n:'ハートの めがね',ic:'💗'},{id:'sh-yellow',k:'shoes',v:'#ffcf2e',n:'きいろの くつ'},
 {id:'h-witch',k:'hat',v:'witch',n:'まほうつかいの ぼうし',ic:'🧙'},{id:'t-hearts',k:'topping',v:'hearts',n:'ハートの トッピング',ic:'💕'},{id:'hd-lollipop',k:'hold',v:'lollipop',n:'ぺろぺろキャンディ',ic:'🍭'},
 {id:'c-strawberry',k:'color',v:'#ffb3c7',n:'いちごミルク'},{id:'d-orange',k:'deco',v:'#ff8a1f',n:'オレンジの リボン'},{id:'h-kumamimi',k:'hat',v:'kumamimi',n:'くまみみ',ic:'🐻'},
 {id:'ch-heart',k:'chest',v:'heart',n:'ハートの ペンダント',ic:'💖'},{id:'gl-pink',k:'gloves',v:'#ff8fc7',n:'ピンクの てぶくろ'},{id:'hd-sunflower',k:'hold',v:'sunflower',n:'ひまわり',ic:'🌻'},
 {id:'sh-blue',k:'shoes',v:'#3f8cff',n:'あおい くつ'},{id:'t-choco',k:'topping',v:'choco',n:'チョコがけ',ic:'🍫'},{id:'h-straw',k:'hat',v:'straw',n:'むぎわらぼうし',ic:'👒'},
 {id:'g-star',k:'glasses',v:'star',n:'ほしの めがね',ic:'⭐'},{id:'c-melon',k:'color',v:'#b6e35b',n:'メロン'},{id:'hd-umbrella',k:'hold',v:'umbrella',n:'ピンクの かさ',ic:'☂️'},
 {id:'ch-badge',k:'chest',v:'badge',n:'ほしの バッジ',ic:'🌟'},{id:'d-sky',k:'deco',v:'#62c4ff',n:'みずいろの リボン'},{id:'h-cap',k:'hat',v:'cap',n:'キャップ',ic:'🧢'},
 {id:'sh-red',k:'shoes',v:'#e93325',n:'あかい くつ'},{id:'t-white',k:'topping',v:'white',n:'ホワイトチョコ',ic:'🤍'},{id:'hd-mic',k:'hold',v:'mic',n:'マイク',ic:'🎤'},
 {id:'c-blueberry',k:'color',v:'#3b3f9e',n:'ブルーベリー'},{id:'gl-sky',k:'gloves',v:'#8fdcff',n:'みずいろの てぶくろ'},{id:'h-santa',k:'hat',v:'santa',n:'サンタさんの ぼうし',ic:'🎅'},
 {id:'ch-corsage',k:'chest',v:'corsage',n:'おはなの コサージュ',ic:'🌷'},{id:'t-sugar',k:'topping',v:'sugar',n:'こなざとう',ic:'❄️'},{id:'sh-black',k:'shoes',v:'#2a2522',n:'くろい くつ'},
 {id:'hd-bag',k:'hold',v:'bag',n:'かばん',ic:'👜'},{id:'c-caramel',k:'color',v:'#d08a3b',n:'キャラメル'},{id:'d-white',k:'deco',v:'#ffffff',n:'しろい リボン'},
 {id:'h-unicorn',k:'hat',v:'unicorn',n:'ユニコーンの つの',ic:'🦄'},{id:'sh-gold',k:'shoes',v:'#f2c230',n:'きんいろの くつ'},{id:'c-gold',k:'color',v:'#e8b923',n:'きんいろ'},
 {id:'gl-purple',k:'gloves',v:'#a06bff',n:'むらさきの てぶくろ'},{id:'h-chef',k:'hat',v:'chef',n:'コックさんの ぼうし',ic:'👨‍🍳'},{id:'d-black',k:'deco',v:'#2a2522',n:'くろい リボン'},
 {id:'c-silver',k:'color',v:'#c9ccd3',n:'ぎんいろ'},{id:'d-gold',k:'deco',v:'#f2c230',n:'きんいろの リボン'},{id:'sh-purple',k:'shoes',v:'#a06bff',n:'むらさきの くつ'},
 // the "nothing" choices for the new places (given from the start)
 {id:'g-none',k:'glasses',v:'',n:'めがね なし',ic:'🙂'},{id:'hd-none',k:'hold',v:'',n:'てぶら',ic:'✋'},{id:'t-none',k:'topping',v:'',n:'トッピング なし',ic:'🍩'},
 {id:'sh-white',k:'shoes',v:'#fbf9f4',n:'しろい くつ'},{id:'gl-white',k:'gloves',v:'#fbf9f4',n:'しろい てぶくろ'}
];

const ANIMALS=[{n:'くまさん',e:'🐻'},{n:'うさぎさん',e:'🐰'},{n:'ねこさん',e:'🐱'},{n:'いぬさん',e:'🐶'},{n:'ぱんださん',e:'🐼'},{n:'ぺんぎんさん',e:'🐧'}];
const DCOLS=[{n:'ピンク',c:'#ff8fc7'},{n:'チョコ',c:'#6b3a22'},{n:'きいろ',c:'#ffcf2e'},{n:'みずいろ',c:'#62c4ff'},{n:'みどり',c:'#6ccf5a'}];
const KOBJ=[{n:'りんご',e:'🍎'},{n:'いちご',e:'🍓'},{n:'みかん',e:'🍊'},{n:'ぶどう',e:'🍇'},{n:'ドーナツ',e:'🍩'}];
const WTABS=[['hat','ぼうし','🎩'],['glasses','めがね','👓'],['chest','むね','🎀'],['hold','もちもの','🎈'],['color','からだの いろ','🎨'],['topping','トッピング','🍩'],['deco','リボンの いろ','🎀'],['shoes','くつ','👟'],['gloves','てぶくろ','🧤']];
const MNAMES={zukan:'えずかん',moji:'もじさがし',balloon:'ふうせん',kazu:'かずあそび',shop:'おみせ',name:'なまえ',trace:'なぞる'};
const KARA=['ドミノ','ジグザグ','エレベーター','ふりこ','シーソー'];
const same=s=>[s,s];
const L={
 greet:()=>same(`${CHAN}、あそぼ！`),
 homeAsk:()=>same(`${CHAN}、なにして あそぶ？`),
 catIntro:c=>same(`${c.name}だよ。えを タッチしてね。`),
 word:w=>same(`${w.w}！ ${w.s}！`),
 firstOf:w=>[`「${w.w[0]}」の ${w.w[0]}！`,`${kata(w.w[0])}の ${kata(w.w[0])}！`],
 letter:c=>[c,kata(c)],
 pickPic:w=>same(`${w.w}は どーれだ？`),
 pickLetter:w=>[`${w.w}の「${w.w[0]}」は どーれだ？`,`${w.w}の ${kata(w.w[0])}は どーれだ？`],
 praise:i=>same(['やったー！','すごーい！','せいかい！','よくできたね！'][i]),
 oops:()=>same('あれれ？ こっちかな？'),
 kazuAsk:()=>same('ドーナツ いくつ あるかな？ タッチして かぞえてね。'),
 num:n=>[String(n),NUM[n]+'！'],
 total:n=>same(`ぜんぶで ${KO[n]}！`),
 nameIntro:()=>same(`${CHAN}の なまえだよ。タッチしてみて。`),
 nameDone:()=>[`${[...NAME].join('・')}！ ${CHAN}！`,`${NAME}！ ${CHAN}！`],
 nameRead:()=>same(`${CHAN}！`),
 karaIntro:i=>same(`しかけが できたよ！ きょうは「${KARA[i]}」！ あかい ボタンを おしてね。`),
 karaCue:k=>same({go:'いけー！',up:'のぼるよ〜！',down:'おりるよ〜！',boom:'どっかーん！',jump:'ぴょーん！',dom:'ドミノが ぜんぶ たおれた！'}[k]),
 karaDone:()=>[`チーン！ ${CHAN}、すごーい！`,`ちーん！ ${CHAN}、すごーい！`],
 giftIntro:()=>same(`${CHAN}に プレゼント！ タッチして あけてね。`),
 giftGot:it=>same(`${it.n}だよ！ にあう？`),
 wardAsk:()=>same('どれに きがえる？'),
 item:it=>same(it.n+'！'),
 locked:()=>same('まだ ないしょ。しかけを うごかすと もらえるよ。'),
 sleep:()=>same(`${CHAN}、たくさん あそんだね。ふぁ〜、ねむくなっちゃった。また あしたね。`),
 test:()=>same(`${CHAN}、いっしょに あそぼ！`),
 balloonAsk:w=>[`「${w.w[0]}」の ふうせんを わってね！`,`${kata(w.w[0])}の ふうせんを わってね！`],
 balloonDone:()=>same('ぜんぶ わったね！ すごーい！'),
 hmm:()=>same('あれれ？'),
 shopHello:a=>same(`${a.n}が きたよ！`),
 shopOrder:(col,n)=>same(`${col.n}の ドーナツを ${KO[n]} ください！`),
 shopWrong:col=>same(`それは ちがう いろ だよ。${col.n}を さがしてね。`),
 kazuIntro:o=>same(`${o.n}を ぜんぶ かごに いれてね！`),
 kazuOnly:o=>same(`${o.n}だけ かごに いれてね！`),
 kazuWrong:o=>same(`それは ${o.n}じゃ ないよ。`),
 dragHint:()=>same('ゆびで つまんで、かごまで はこんでね。'),
 kazuQ:()=>same('かごに いくつ はいったかな？'),
 kazuRetry:()=>same('いっしょに かぞえて みよう！'),
 shopThanks:a=>same(`${a.n}、ありがとう！ だって。`),
 isLetter:c=>[`それは「${c}」だよ。`,`それは ${kata(c)} だよ。`],
 runIntro:()=>same('タッチすると ジャンプ！ なまえの もじを あつめてね。'),
 runFind:c=>[`「${c}」を とってね！`,`${kata(c)}を とってね！`],
 shopA:(col,n)=>same(`${col.n}を ${KO[n]}と、`),
 shopB:(col,n)=>same(`${col.n}を ${KO[n]} ください！`),
 shopFull:col=>same(`${col.n}は もう いっぱい だよ。`),
 wardTab:i=>same(WTABS[i][1]+'！'),
 traceIntro:(w,c)=>[`${w}の 「${c}」を かこう！`,`${w}の ${kata(c)}を かこう！`],
 traceWatch:()=>same('みててね。こう かくよ。'),
 traceGo:()=>same('みどりの まるから なぞってね！'),
 traceNext:()=>same('つぎは ここから！'),
 traceOff:()=>same('みどりの まるから はじめてね。'),
 traceFree:()=>same('こんどは じぶんで かいてみよう！'),
 traceCheer:i=>same(['そうそう！','いいかんじ！','じょうず！','その ちょうし！'][i]),
 traceDone:(w,c)=>[`${w}の 「${c}」！ かけたね！`,`${w}の ${kata(c)}！ かけたね！`],
 missionStart:()=>same('きょうの おやくそくは これ！ ほしの ついた ところで あそぼう！'),
 missionLeft:n=>same(`おやくそく あと ${['','ひとつ','ふたつ','みっつ','よっつ','いつつ','むっつ','ななつ'][n]}！`),
 missionNext:k=>same(`つぎは ${MNAMES[k]}を やろう！`),
 missionClear:k=>same(`${MNAMES[k]} クリア！`),
 missionDoneSpot:k=>same(`${MNAMES[k]}は もう クリアしたよ！`),
 missionLater:()=>same('それは おやくそくが ぜんぶ おわってからね。'),
 missionAll:()=>same(`${CHAN}、きょうの おやくそく ぜんぶ できたね！ すごーい！`),
 missionFinale:()=>same('さいごに しかけを うごかそう！'),
 sleepCarry:()=>same(`${CHAN}、たくさん あそんだね。つづきは また あとでね。おやすみ。`),
 freeNow:()=>same('あとは すきな ものを やっていいよ！'),
 tile:i=>same(['えずかん！','もじさがし！','かずあそび！','なまえ！','おきがえ！','しかけ！'][i])
};

// letters to trace: the child's name first, then the first letter of each picture word
function traceList(){
  const out=[];if(NAME)[...new Set(NAME)].forEach(c=>{if(/[ぁ-ゖ]/.test(c))out.push({c,w:NAME,e:'🌟'});});
  ALL.forEach(w=>out.push({c:w.w[0],w:w.w,e:w.e}));return out;}
// every spoken line, for the build step
function allLines(){
  const out=new Set(),add=p=>out.add(p[1]);
  ['greet','homeAsk','oops','balloonDone','hmm','dragHint','kazuQ','kazuRetry','karaDone','nameIntro','giftIntro','wardAsk','locked','sleep','test'].forEach(k=>add(L[k]()));
  if(NAME){add(L.nameDone());add(L.nameRead());}
  CATS.forEach(c=>add(L.catIntro(c)));
  ALL.forEach(w=>{add(L.word(w));add(L.firstOf(w));add(L.pickPic(w));add(L.pickLetter(w));});
  new Set([...ALL.map(w=>w.w).join(''),...NAME]).forEach(c=>{if(/[ぁ-ゖ]/.test(c))add(L.letter(c));});
  for(let i=0;i<4;i++)add(L.praise(i));
  new Set(ALL.map(w=>w.w[0])).forEach(c=>add(L.balloonAsk({w:c})));
  ANIMALS.forEach(a=>{add(L.shopThanks(a));add(L.shopHello(a));});
  DCOLS.forEach(c=>{add(L.shopWrong(c));for(let n=1;n<=10;n++)add(L.shopOrder(c,n));});
  KOBJ.forEach(o=>{add(L.kazuIntro(o));add(L.kazuOnly(o));add(L.kazuWrong(o));});
  KARA.forEach((_,i)=>add(L.karaIntro(i)));['go','up','down','boom','jump','dom'].forEach(k=>add(L.karaCue(k)));
  for(let i=0;i<6;i++)add(L.tile(i));
  const letters=new Set([...ALL.map(w=>w.w).join(''),...NAME].filter(c=>/[ぁ-ゖ]/.test(c)));
  letters.forEach(c=>add(L.isLetter(c)));
  new Set([...NAME,...ALL.filter(w=>[...w.w].length===3).map(w=>w.w).join('')]).forEach(c=>{if(/[ぁ-ゖ]/.test(c))add(L.runFind(c));});
  add(L.runIntro());
  ['missionStart','missionLater','missionAll','missionFinale','sleepCarry','freeNow'].forEach(k=>add(L[k]()));
  for(let n=1;n<=7;n++)add(L.missionLeft(n));Object.keys(MNAMES).forEach(k=>{add(L.missionNext(k));add(L.missionClear(k));add(L.missionDoneSpot(k));});
  ['traceWatch','traceGo','traceNext','traceOff','traceFree'].forEach(k=>add(L[k]()));for(let i=0;i<4;i++)add(L.traceCheer(i));
  traceList().forEach(t=>{add(L.traceIntro(t.w,t.c));add(L.traceDone(t.w,t.c));});WTABS.forEach((_,i)=>add(L.wardTab(i)));
  DCOLS.forEach(c=>{add(L.shopFull(c));for(let n=1;n<=5;n++){add(L.shopA(c,n));add(L.shopB(c,n));}});
  for(let n=1;n<=10;n++){add(L.num(n));add(L.total(n));}
  ITEMS.forEach(it=>{add(L.giftGot(it));add(L.item(it));});
  return [...out];
}

const C={MNAMES,NAME,CHAN,CATS,ALL,NUM,KO,ITEMS,ANIMALS,DCOLS,KOBJ,KARA,WTABS,L,kata,allLines,traceList};
root.CONTENT=C;
if(typeof module!=='undefined')module.exports=C;
})(typeof window!=='undefined'?window:globalThis);
