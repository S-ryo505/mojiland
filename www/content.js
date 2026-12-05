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
 {id:'g-glasses',k:'glasses',v:true,n:'めがね',ic:'👓'},{id:'d-yellow',k:'deco',v:'#ffc83a',n:'きいろの リボン'},{id:'ch-tie',k:'chest',v:'tie',n:'ネクタイ',ic:'👔'},
 {id:'h-phones',k:'hat',v:'phones',n:'ヘッドホン',ic:'🎧'},{id:'c-soda',k:'color',v:'#62c4ff',n:'みずいろ'},{id:'d-green',k:'deco',v:'#3fbf6a',n:'みどりの リボン'},
 {id:'h-tophat',k:'hat',v:'tophat',n:'シルクハット',ic:'🎩'},{id:'c-matcha',k:'color',v:'#8cbf55',n:'みどり'},{id:'d-purple',k:'deco',v:'#8a4dff',n:'むらさきの リボン'},
 {id:'c-black',k:'color',v:'#2a2522',n:'くろ'},{id:'c-choco',k:'color',v:'#5b2f1d',n:'チョコ'},{id:'c-vanilla',k:'color',v:'#fff1dc',n:'バニラ'}
];

const ANIMALS=[{n:'くまさん',e:'🐻'},{n:'うさぎさん',e:'🐰'},{n:'ねこさん',e:'🐱'},{n:'いぬさん',e:'🐶'},{n:'ぱんださん',e:'🐼'},{n:'ぺんぎんさん',e:'🐧'}];
const DCOLS=[{n:'ピンク',c:'#ff8fc7'},{n:'チョコ',c:'#6b3a22'},{n:'きいろ',c:'#ffcf2e'},{n:'みずいろ',c:'#62c4ff'},{n:'みどり',c:'#6ccf5a'}];
const KOBJ=[{n:'りんご',e:'🍎'},{n:'いちご',e:'🍓'},{n:'みかん',e:'🍊'},{n:'ぶどう',e:'🍇'},{n:'ドーナツ',e:'🍩'}];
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
 tile:i=>same(['えずかん！','もじさがし！','かずあそび！','なまえ！','おきがえ！','しかけ！'][i])
};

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
  for(let n=1;n<=10;n++){add(L.num(n));add(L.total(n));}
  ITEMS.forEach(it=>{add(L.giftGot(it));add(L.item(it));});
  return [...out];
}

const C={NAME,CHAN,CATS,ALL,NUM,KO,ITEMS,ANIMALS,DCOLS,KOBJ,KARA,L,kata,allLines};
root.CONTENT=C;
if(typeof module!=='undefined')module.exports=C;
})(typeof window!=='undefined'?window:globalThis);
