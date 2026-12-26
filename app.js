(function(){
'use strict';
var $=function(s){return document.querySelector(s)};
var KEY='o3_state_v2',OLDKEY='o3a1_state_v1',WKEY='o3_words_v2';
var mem={},storageOK=true;
function lsGet(k){try{return localStorage.getItem(k)}catch(e){storageOK=false;return mem[k]||null}}
function lsSet(k,v){try{localStorage.setItem(k,v)}catch(e){storageOK=false;mem[k]=v}}
function lsDel(k){try{localStorage.removeItem(k)}catch(e){storageOK=false;delete mem[k]}}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function reEsc(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}
var PHBASE=10000,IDBASE=20000;
var APP='UpYourEnglish';

/* ---------- data ---------- */
var EMBED_W=JSON.parse(document.getElementById('words-data').textContent);
var EMBED_P=JSON.parse(document.getElementById('phrases-data').textContent);
var EMBED_I=JSON.parse(document.getElementById('idioms-data').textContent);
var EMBED_T=JSON.parse(document.getElementById('tenses-data').textContent);
var EXIPA={};try{EXIPA=JSON.parse(document.getElementById('exipa-data').textContent)||{}}catch(_e){EXIPA={}}
var FORM={};try{var _fe=document.getElementById('formulas-data');if(_fe)FORM=JSON.parse(_fe.textContent)||{}}catch(_e){FORM={}}
var W=[],P=[],I=[],T=EMBED_T,byId={},S=null;
function loadData(){
  var arr=null;
  try{var raw=lsGet(WKEY);if(raw)arr=JSON.parse(raw)}catch(e){}
  if(!Array.isArray(arr)||!arr.length)arr=EMBED_W;
  W=[];P=[];I=[];byId={};
  var eById={},eByW={};
  EMBED_W.forEach(function(e){eById[e.id]=e;eByW[String(e.w).toLowerCase()+'|'+(e.sense||'')]=e});
  if(arr.length>20000)arr=arr.slice(0,20000);
  arr.forEach(function(x,i){
    if(!x||!x.w||!x.ru)return;
    var b=(arr!==EMBED_W)?(eById[x.id]&&String(eById[x.id].w).toLowerCase()===String(x.w).toLowerCase()?eById[x.id]:eByW[String(x.w).toLowerCase()+'|'+(x.sense||'')]):null;
    var ex=Array.isArray(x.ex)&&x.ex.length?x.ex:(b&&Array.isArray(b.ex)?b.ex:[]);
    var cap=function(v,n){return String(v==null?'':v).slice(0,n)};
    ex=ex.slice(0,6).map(function(pr){return Array.isArray(pr)?pr.slice(0,2).map(function(v){return cap(v,300)}):['','']});
    var o={t:'w',id:(typeof x.id==='number'&&isFinite(x.id))?x.id:((b&&b.id)||i+1),w:cap(x.w,80),sense:cap(x.sense,60),ipa:cap(x.ipa||(b&&b.ipa),100),ru:cap(x.ru,300),pos:cap(x.pos||(b&&b.pos),30),lvl:cap(x.lvl||(b&&b.lvl),12).replace(/[^A-Za-z0-9 .+\-]/g,''),ex:ex,o:+(x.o||(b&&b.o))||0};
    W.push(o);byId[o.id]=o;
  });
  EMBED_P.forEach(function(x,i){var o={t:'e',id:PHBASE+i+1,en:x.en,ru:x.ru,ipa:x.ipa||'',cat:x.cat||'',ex:Array.isArray(x.ex)?x.ex:[]};P.push(o);byId[o.id]=o});
  EMBED_I.forEach(function(x,i){var o={t:'i',id:IDBASE+i+1,en:x.en,ru:x.ru,ipa:x.ipa||'',cat:x.cat||'',ex:x.ex||[]};I.push(o);byId[o.id]=o});
}
function enOf(it){return it.t==='w'?it.w:it.en}
function defaults(){return {v:3,status:{},known:{},srs:{},mastered:{},first:{},sk:{},rc:{},hist:{},day:null,queue:[],selected:[],mode:'new',rq:[],goal:7,fav:{},rare:{},audioPerDay:3,dailyCount:25,phrasesPerDay:5,idiomsPerDay:3,goalShown:false,voice:null,theme:'',audio:[],lastStudy:null,total:0,undo:[]}}
function dayKey(d){d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function addDays(k,n){var p=k.split('-');return dayKey(new Date(+p[0],+p[1]-1,+p[2]+n))}
function save(){lsSet(KEY,JSON.stringify(S))}
function sanitize(){
  ['status','known','srs','mastered','first','sk','rc','hist','fav','rare','sp','rb'].forEach(function(k){if(!S[k]||typeof S[k]!=='object'||Array.isArray(S[k]))S[k]={}});
  S.dailyCount=Math.max(5,Math.min(500,parseInt(S.dailyCount,10)||25));
  S.phrasesPerDay=Math.max(0,Math.min(20,isNaN(parseInt(S.phrasesPerDay,10))?5:parseInt(S.phrasesPerDay,10)));
  S.idiomsPerDay=Math.max(0,Math.min(10,isNaN(parseInt(S.idiomsPerDay,10))?3:parseInt(S.idiomsPerDay,10)));
  S.goal=Math.max(1,Math.min(30,parseInt(S.goal,10)||7));
  S.audioPerDay=Math.max(0,Math.min(20,isNaN(parseInt(S.audioPerDay,10))?3:parseInt(S.audioPerDay,10)));
  ['queue','selected','rq','undo','audio'].forEach(function(k){if(!Array.isArray(S[k]))S[k]=[]});
  S.queue=S.queue.filter(function(id){return byId[id]});
  S.rq=S.rq.filter(function(id){return byId[id]});
  S.audio=S.audio.filter(function(id){return byId[id]});
  S.total=Math.max(0,parseInt(S.total,10)||0);
  if(typeof S.theme!=='string'||!/^[a-z0-9_-]{0,20}$/.test(S.theme))S.theme='';
  var DK=/^\d{4}-\d{2}-\d{2}$/;
  Object.keys(S.hist).forEach(function(k){var r=S.hist[k];if(!DK.test(k)||!r||typeof r!=='object'||Array.isArray(r)){delete S.hist[k];return}
    ['n','k','r','m','s','pl','pr','ps'].forEach(function(f){r[f]=Array.isArray(r[f])?r[f].map(Number).filter(isFinite).slice(0,5000):[]});
    r.c=Math.max(0,parseInt(r.c,10)||0);r.g=Math.max(1,Math.min(30,parseInt(r.g,10)||S.goal||7))});
  Object.keys(S.sp).forEach(function(k){var a=S.sp[k];if(!DK.test(k)||!Array.isArray(a)){delete S.sp[k];return}
    S.sp[k]=a.slice(0,500).filter(function(x){return x&&typeof x==='object'&&'wips'.indexOf(x.t)>-1&&x.t.length===1}).map(function(x){var sc=parseInt(x.s,10);return {t:x.t,k:String(x.k||'').slice(0,200),s:(sc>=1&&sc<=5)?sc:null,sw:x.sw===1||x.sw===0?x.sw:undefined}})});
  Object.keys(S.rb).forEach(function(k){var v=parseInt(S.rb[k],10);if(!/^[a-z_]{1,20}$/.test(k)||!(v>=0&&v<=5))delete S.rb[k];else S.rb[k]=v});
  var t=dayKey();
  Object.keys(S.srs).forEach(function(id){if(!S.first[id])S.first[id]=t});
  Object.keys(S.status).forEach(function(id){if(!S.first[id])S.first[id]=t});
}
function loadState(){
  var s=null;try{s=JSON.parse(lsGet(KEY)||'null')}catch(e){}
  if(!s){
    var old=null;try{old=JSON.parse(lsGet(OLDKEY)||'null')}catch(e){}
    if(old&&old.status){
      var map={};W.forEach(function(w){if(w.o)map[w.o]=w.id});
      s=defaults();
      Object.keys(old.status).forEach(function(k){if(map[k])s.status[map[k]]=old.status[k]});
      Object.keys(old.srs||{}).forEach(function(k){if(map[k])s.srs[map[k]]=old.srs[k]});
      s.dailyCount=old.dailyCount||25;
    }
  }
  S=Object.assign(defaults(),s||{});sanitize();
}

/* ---------- history ---------- */
function rec(k){
  k=k||dayKey();
  if(!S.hist[k])S.hist[k]={n:[],k:[],r:[],m:[],s:[],pl:[],pr:[],ps:[],c:0,g:S.goal};
  return S.hist[k];
}
function add(a,id){if(a.indexOf(id)<0)a.push(id)}
function todayN(){var r=S.hist[dayKey()];return r?r.n.length:0}

/* ---------- selection / srs ---------- */
var RARE_F=3;            /* отмеченные чёрным сердечком попадаются в 3 раза реже */
function rareSkip(id){return !!S.rare[id]&&Math.random()>=1/RARE_F}
var OFF=[1,3,7,14,20];     /* дни от первого появления слова: 1, 3, 7, 14, 20 */
var MASTER_EVERY=30;       /* после полного выучивания слово возвращается раз в 30 дней */
function schedDue(id,st){
  var f=S.first[id]||dayKey(),d=addDays(f,OFF[Math.min(st,OFF.length-1)]),min=addDays(dayKey(),1);
  return d<min?min:d;
}
function setSrs(id,st){S.srs[id]={st:st,due:schedDue(id,st)}}
function master(id,r,isP){
  if(!S.mastered[id]){S.mastered[id]=dayKey();if(!isP)add(r.m,id)}
  S.srs[id]={st:5,due:addDays(dayKey(),MASTER_EVERY)};
}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}
function pickFrom(list,n,exclude){
  var ex={};(exclude||[]).forEach(function(i){ex[i]=1});
  var learning=[],fresh=[];
  list.forEach(function(w){if(ex[w.id]||rareSkip(w.id))return;var st=S.status[w.id];if(st==='l')return;(st==='p'?learning:fresh).push(w.id)});
  learning=shuffle(learning);fresh=shuffle(fresh);
  var take=learning.slice(0,Math.floor(n/3));
  var rest=learning.slice(take.length);
  var out=take.concat(fresh.slice(0,n-take.length));
  if(out.length<n)out=out.concat(rest.slice(0,n-out.length));
  return shuffle(out);
}
function dueList(list){
  var t=dayKey();
  return list.filter(function(w){return S.status[w.id]==='l'&&S.srs[w.id]&&S.srs[w.id].due<=t&&!rareSkip(w.id)})
    .sort(function(a,b){return S.srs[a.id].due<S.srs[b.id].due?-1:1}).map(function(w){return w.id});
}
function migrateSrs(){W.concat(P,I).forEach(function(w){if(S.status[w.id]==='l'&&!S.srs[w.id]){if(!S.first[w.id])S.first[w.id]=dayKey();setSrs(w.id,S.known[w.id]?1:0)}})}
function buildQueue(){
  migrateSrs();
  var dw=dueList(W).slice(0,Math.floor(S.dailyCount*0.3));
  var nw=pickFrom(W,S.dailyCount-dw.length,dw);
  var qp=[],qi=[];
  if(S.phrasesPerDay>0){
    var dp=dueList(P).slice(0,Math.max(1,Math.floor(S.phrasesPerDay*0.4)));
    qp=dp.concat(pickFrom(P,S.phrasesPerDay-dp.length,dp));
  }
  if(S.idiomsPerDay>0){
    var di=dueList(I).slice(0,Math.max(1,Math.floor(S.idiomsPerDay*0.4)));
    qi=di.concat(pickFrom(I,S.idiomsPerDay-di.length,di));
  }
  var q=shuffle(nw.concat(dw,qp,qi));
  S.audio=shuffle(q).slice(0,S.audioPerDay);   /* карточки «на слух»: число настраивается в меню */
  return q;
}
function ensureDay(){
  var t=dayKey();
  if(S.day!==t){
    S.day=t;S.goalShown=false;S.mode='new';S.undo=[];S.rq=[];
    S.queue=buildQueue();S.selected=S.queue.slice();rec();tok++;save();
  }else if(!S.queue.length&&S.mode==='new'&&!(S.hist[t]&&S.hist[t].s.length+S.hist[t].ps.length)){
    S.queue=buildQueue();S.selected=S.queue.slice();tok++;save();
  }
}
function curQ(){return S.mode==='review'?S.rq:S.queue}
function countStatus(list,st){var n=0;list.forEach(function(w){if(S.status[w.id]===st)n++});return n}

/* ---------- speech ---------- */
function allVoices(){try{return 'speechSynthesis' in window?(speechSynthesis.getVoices()||[]):[]}catch(e){return []}}
function enVoices(){return allVoices().filter(function(v){return /^en([-_]|$)/i.test(v.lang)})}
var PREF=['Daniel','Kate','Serena','Oliver','Arthur','Martha','Stephanie','Libby','Sonia','Ryan','Samantha','Karen','Moira','Tessa','Rishi'];
function vscore(v){
  var s=/en[-_]GB/i.test(v.lang)?0:(/en[-_](AU|IE|ZA|IN)/i.test(v.lang)?200:400);
  var pi=PREF.length;PREF.forEach(function(p,i){if(v.name.indexOf(p)>-1&&i<pi)pi=i});
  return s+pi;
}
function topVoices(){
  var vs=enVoices().slice().sort(function(a,b){return vscore(a)-vscore(b)});
  var out=[],seen={};
  vs.forEach(function(v){var key=v.name.replace(/\s*\(.*?\)\s*/g,'').toLowerCase();if(!seen[key]&&out.length<4){seen[key]=1;out.push(v)}});
  return out;
}
function chosenVoice(){
  var vs=allVoices();
  if(S&&S.voice){for(var i=0;i<vs.length;i++)if(vs[i].voiceURI===S.voice)return vs[i]}
  var t=topVoices();return t[0]||null;
}
if('speechSynthesis' in window){try{speechSynthesis.getVoices();speechSynthesis.onvoiceschanged=function(){if(currentTab==='menu')renderMenu()}}catch(e){}}
var SAY={'CD':'C D','DVD':'D V D','TV':'T V','OK':'okay','a, an':'a'};
var spTok=0;
function speakSys(text,btn,voice){
  spTok++;
  if(!('speechSynthesis' in window)||typeof SpeechSynthesisUtterance==='undefined'){toast('Озвучка недоступна в этом браузере');return}
  try{
    speechSynthesis.cancel();
    var u=new SpeechSynthesisUtterance(SAY[text]||text);
    var v=voice||chosenVoice();
    u.lang=v?v.lang:'en-GB';if(v)u.voice=v;u.rate=0.9;
    if(btn){btn.classList.add('on');u.onend=u.onerror=function(){btn.classList.remove('on')};setTimeout(function(){btn.classList.remove('on')},5000)}
    speechSynthesis.speak(u);
  }catch(e){toast('Не удалось воспроизвести звук')}
}
var AUDIO_VOICES=[{id:'aria',name:'Aria',desc:'женский · США'},{id:'sonia',name:'Sonia',desc:'женский · Британия'},{id:'guy',name:'Guy',desc:'мужской · США'},{id:'ryan',name:'Ryan',desc:'мужской · Британия'}];
var PREVIEW='Hello! How are you today?';
var AM=null,curAudio=null,curBtn=null;
function loadManifest(){
  try{fetch('audio/manifest.json').then(function(r){return r.ok?r.json():null}).then(function(j){if(j)AM=j}).catch(function(){})}catch(e){}
}
function stopAudio(){
  if(curAudio){try{curAudio.pause()}catch(e){}curAudio=null}
  if(curBtn){curBtn.classList.remove('on');curBtn=null}
  try{if('speechSynthesis' in window)speechSynthesis.cancel()}catch(e){}
}
function speak(text,btn,voice){
  var vid=typeof voice==='string'?voice:((S&&S.avoice)||'aria');
  var sysVoice=(voice&&typeof voice==='object')?voice:null;
  var id=AM&&AM[text];
  if(!id||sysVoice){if(!AM)loadManifest();stopAudio();speakSys(text,btn,sysVoice);return}
  stopAudio();
  var a=new Audio('audio/'+vid+'/'+id+'.mp3'),failed=false;
  curAudio=a;curBtn=btn||null;
  function off(){if(btn)btn.classList.remove('on')}
  function fallback(er){if(failed||curAudio!==a||(er&&er.name==='AbortError'))return;failed=true;off();if(curAudio===a){curAudio=null;curBtn=null}speakSys(text,btn,null)}
  a.onended=function(){off();if(curAudio===a){curAudio=null;curBtn=null}};
  a.onerror=fallback;
  if(btn)btn.classList.add('on');
  var p=a.play();
  if(p&&p.catch)p.catch(fallback);
  setTimeout(off,8000);
}
loadManifest();

/* ---------- helpers ---------- */
var toastT=null;
function toast(m){var t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(function(){t.classList.remove('show')},2300)}
var POS={'indefinite article':'артикль','definite article':'артикль','infinitive marker':'частица','auxiliary v.':'вспом. гл.','modal v.':'мод. глагол','number':'числит.','noun.':'сущ.','n.':'сущ.','v.':'глагол','adj.':'прил.','adv.':'нареч.','prep.':'предлог','conj.':'союз','pron.':'местоим.','det.':'опред.','exclam.':'межд.'};
function posRu(p){return String(p||'').replace(/(indefinite article|definite article|infinitive marker|auxiliary v\.|modal v\.|number|noun\.|n\.|v\.|adj\.|adv\.|prep\.|conj\.|pron\.|det\.|exclam\.)/g,function(m){return POS[m]||m})}
function findMatch(sentence,word){
  var base=String(word).split(',')[0].trim(),toks=base.split(/\s+/),cands=[],m;
  if(toks.length>1){
    var parts=toks.map(function(t,i){
      var l=t.toLowerCase();
      if(/^(someone|something|somebody|sb|sth|someone's|one's|your|my)$/.test(l))return "[\\w']+";
      if(i===0&&t.length>3)return reEsc(t.slice(0,-1))+'\\w*';
      return reEsc(t);
    });
    cands.push('\\b'+parts.join("\\s+"));
  }
  if(base.length<=3)cands.push('\\b'+reEsc(base)+'s?\\b');
  else{cands.push('\\b'+reEsc(base)+'\\w*');cands.push('\\b'+reEsc(base.slice(0,-1))+'\\w*')}
  for(var i=0;i<cands.length;i++){try{m=new RegExp(cands[i],'i').exec(sentence);if(m)return m}catch(e){}}
  return null;
}
function boldWord(sentence,word){
  var m=findMatch(sentence,word);
  if(!m)return esc(sentence);
  return esc(sentence.slice(0,m.index))+'<b>'+esc(m[0])+'</b>'+esc(sentence.slice(m.index+m[0].length));
}
function plural(n,a,b,c){var m=n%100,d=n%10;if(m>10&&m<20)return c;if(d===1)return a;if(d>=2&&d<=4)return b;return c}
var XSVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
var UNDOSVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/></svg>';
var TURT='<svg viewBox="0 0 32 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 16.5C5.5 10.4 10 6 16 6s10.5 4.4 10.5 10.5z"/><circle cx="28.2" cy="13.6" r="2.7"/><path d="M26.3 15.6l-.4 1"/><path d="M9.5 16.5v3.3M22 16.5v3.3M5.5 16.8L2.4 18"/><path d="M16 6.3v10.2M11 8.4l2 8M21 8.4l-2 8"/></svg>';
var PLAY='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M7 4.5v15l12-7.5z"/></svg>';
var CHEV='<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
var HEART='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-4.35-9.5-9C.7 8.3 2.4 4.5 6 4.5c2.1 0 3.6 1.1 6 3.5 2.4-2.4 3.9-3.5 6-3.5 3.6 0 5.3 3.8 3.5 7.5C19 16.65 12 21 12 21z"/></svg>';
function heartsHtml(key){
  key=String(key);
  return '<button class="hrt rare'+(S.rare[key]?' on':'')+'" data-h="rare" data-k="'+esc(key)+'" aria-label="Редкие: показывать реже">'+HEART+'</button>'+
         '<button class="hrt fav'+(S.fav[key]?' on':'')+'" data-h="fav" data-k="'+esc(key)+'" aria-label="Любимые">'+HEART+'</button>';
}
function toggleMark(key,kind){
  var other=kind==='fav'?'rare':'fav';
  if(S[kind][key]){delete S[kind][key]}
  else{S[kind][key]=dayKey();delete S[other][key];toast(kind==='fav'?'Добавлено в «Любимые»':(key.indexOf(':')>-1?'Добавлено в «Редкие»':'Будет попадаться реже · «Редкие»'))}
  save();
  Array.prototype.forEach.call(document.querySelectorAll('[data-h][data-k]'),function(b){
    if(b.getAttribute('data-k')!==key)return;
    b.classList.toggle('on',!!S[b.getAttribute('data-h')][key]);
  });
}
function chevBtn(s){return FORM[s]?'<button class="xf" data-f="1" aria-label="Формула предложения" aria-expanded="false">'+CHEV+'</button>':'<span class="xf ph"></span>'}
function fmBlock(s){var f=FORM[s];return f?'<div class="fm" hidden><div class="fe">'+esc(f[0])+'</div><div class="fr">'+esc(f[1])+'</div></div>':''}
function toggleFormula(btn){
  var box=btn.closest('.exw,.dx'),fm=box&&box.querySelector('.fm');if(!fm)return;
  var open=fm.hidden;fm.hidden=!open;btn.classList.toggle('open',open);btn.setAttribute('aria-expanded',open?'true':'false');
}
function ipaTxt(s){return s?'/'+s.replace(/^\/|\/$/g,'')+'/':''}

/* ---------- themes ---------- */
var THEMES=[
 {id:'',name:'Классика (авто)',bg:'#eeeef4',card:'#ffffff',acc:'#6c7fe6'},
 {id:'lavender',name:'Лаванда',bg:'#ecebf7',card:'#fdfcff',acc:'#7b6cf0'},
 {id:'mint',name:'Мята',bg:'#e3f3ec',card:'#fbfffd',acc:'#3fa987'},
 {id:'peach',name:'Персик',bg:'#fbebe2',card:'#fffaf6',acc:'#e57f5a'},
 {id:'sky',name:'Небо',bg:'#e3eff9',card:'#fbfdff',acc:'#4a8fd8'},
 {id:'lemon',name:'Лимон',bg:'#f7f4d9',card:'#fffef5',acc:'#c0a020'},
 {id:'rose',name:'Роза',bg:'#f9e7ee',card:'#fffafc',acc:'#d6628a'},
 {id:'pistachio',name:'Фисташка',bg:'#e9f2dc',card:'#fcfff7',acc:'#78a83c'},
 {id:'lilac',name:'Сирень',bg:'#efe6f6',card:'#fdfaff',acc:'#a265c4'},
 {id:'sand',name:'Песок',bg:'#f2eadf',card:'#fffdf8',acc:'#b08657'},
 {id:'foam',name:'Морская пена',bg:'#e1f1f1',card:'#fafefe',acc:'#2f9ea3'},
 {id:'dark',name:'Тёмная',bg:'#14141b',card:'#1f1f2a',acc:'#8c9cff'},
 {id:'indigo',name:'Индиго',bg:'#c9cdef',card:'#eef0fb',acc:'#4a55c8'},
 {id:'ocean',name:'Океан',bg:'#bcd7ea',card:'#eaf4fb',acc:'#2a73b0'},
 {id:'jade',name:'Нефрит',bg:'#bddccd',card:'#ebf6f0',acc:'#23805f'},
 {id:'clay',name:'Глина',bg:'#e5c9b8',card:'#f8ece4',acc:'#b5573a'},
 {id:'berry',name:'Ягода',bg:'#e3bfd0',card:'#f8e8ef',acc:'#a8325f'},
 {id:'olive',name:'Олива',bg:'#d2d8b0',card:'#f1f4e0',acc:'#6b7d22'},
 {id:'dusk',name:'Сумерки',bg:'#2b2f4a',card:'#383d5e',acc:'#9aa8ff',dk:1},
 {id:'forest',name:'Лес',bg:'#22332c',card:'#2e443a',acc:'#6fd0a0',dk:1},
 {id:'plum',name:'Слива',bg:'#3a2a43',card:'#4a3656',acc:'#d29cf0',dk:1},
 {id:'cocoa',name:'Какао',bg:'#3a2e2a',card:'#4b3d37',acc:'#e0a070',dk:1}
];
function applyTheme(){
  var r=document.documentElement;
  if(S&&S.theme)r.setAttribute('data-theme',S.theme);else r.removeAttribute('data-theme');
  var th=THEMES.filter(function(t){return t.id===(S&&S.theme||'')})[0]||THEMES[0];
  var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',th.bg);
}

/* ---------- learn page ---------- */
var tok=0,shownTok=-1,dir=0,revealed=false,alvl=0,lock=false,currentTab='learn';
function renderStats(){
  var q=curQ(),n=todayN(),r=rec();
  if(S.mode==='review'){
    $('#stats').textContent='Повторено '+(r.r.length+r.pr.length)+' · осталось '+q.length;
    $('#dashes').innerHTML='';$('#dashes').className='dashes';
  }else{
    $('#stats').textContent='Выучено '+n+'/'+S.goal+' · в очереди '+q.length;
    var h='';for(var i=0;i<S.goal;i++)h+='<i class="'+(i<n?'on':'')+'"></i>';
    $('#dashes').innerHTML=h;$('#dashes').className='dashes'+(n>=S.goal?' full':'');
  }
  $('#title').textContent=S.mode==='review'?'Повторение':APP;
  $('#btnUndo').disabled=!S.undo.length;
  $('#warn').hidden=storageOK;
}
function zoneLabels(it,st){
  var ob=it.t==='w'?'это слово':(it.t==='i'?'эту идиому':'эту фразу');
  if(st==='l')return ['Помню<br>'+ob,'Забыл(а)<br>'+ob];
  if(st==='p')return ['Выучил(а)<br>'+ob,'Ещё<br>повторить'];
  if(it.t==='w')return ['Я уже знаю<br>это слово','Начать учить<br>это слово'];
  return ['Я знаю<br>'+ob,'Начать учить<br>'+ob];
}
function topicShort(c){return String(c||'').replace(/^Про\s+/,'')}
function renderCard(){
  var q=curQ();
  if(!q.length){showDone();return}
  $('#done').hidden=true;$('#card').hidden=false;
  var it=byId[q[0]],st=S.status[it.id],isW=it.t==='w',en=enOf(it);
  if(shownTok!==tok){
    stopAudio();spTok++;
    dir=S.audio.indexOf(it.id)>=0?2:(Math.random()<0.5?0:1);
    revealed=false;alvl=0;shownTok=tok;
  }
  $('#chk').className=st==='p'?'on':'';
  $('#tagTxt').textContent=st==='p'?'Нужно повторить':(st==='l'?'Повторение':(isW?'Новое слово':(it.t==='i'?'Новая идиома':'Новая фраза')));
  var cat;
  if(dir===2)cat='Аудио: послушай и вспомни';
  else if(isW)cat=(posRu(it.pos)?posRu(it.pos)+', ':'')+'Oxford 3000 - '+it.lvl+(it.sense?' · '+it.sense:'');
  else cat=(it.t==='i'?'Идиома · ':'Фраза · ')+(it.t==='i'?topicShort(it.cat):it.cat);
  $('#cat').textContent=cat;
  var main=$('#word'),ipa=$('#ipa'),play=$('#btnPlay'),mainText,cls='word',showPlay=true,speakMain=false;
  ipa.textContent='';
  if(dir===0){
    mainText=en;speakMain=true;
    ipa.textContent=isW&&it.ipa?ipaTxt(it.ipa):'';
    if((!isW&&en.length>22)||(isW&&en.length>13))cls+=' sm';
  }else if(dir===1){
    mainText=it.ru;showPlay=false;
    if(mainText.length>16)cls+=' sm';
  }else{
    if(alvl===0){mainText='?';cls+=' q';speakMain=true}
    else{mainText=en;speakMain=true;ipa.textContent=it.ipa?ipaTxt(it.ipa):'';if(en.length>22||(isW&&en.length>13))cls+=' sm'}
  }
  main.className=cls;main.textContent=mainText;
  if(speakMain)main.setAttribute('data-speak',en);else main.removeAttribute('data-speak');
  play.hidden=!showPlay;$('#hboxMain').hidden=!showPlay;$('#hrowMain').innerHTML=showPlay?heartsHtml(it.id):'';play.setAttribute('data-say',en);
  var zl=zoneLabels(it,st);$('#zKnow').innerHTML=zl[0];$('#zLearn').innerHTML=zl[1];
  var cardEl=$('#card');cardEl.style.transition='none';cardEl.style.transform='none';cardEl.style.opacity='1';resetZones();
  $('#cbody').scrollTop=0;
  updateReveal();
}
function updateReveal(){
  var done=(dir===2)?alvl>=2:revealed;
  $('#btnShow').querySelector('span').textContent=(dir===2)?(alvl===0?'Показать слово':'Показать перевод'):'Показать ответ';
  if(done){showAnswer()}else{$('#front').hidden=false;$('#back').hidden=true}
  if($('#front').hidden&&$('#back').hidden)$('#front').hidden=false;
}
function exHtml(it){
  var h='',base=enOf(it);
  (it.ex||[]).forEach(function(e,i){
    h+='<div class="exw"><div class="ex">'+chevBtn(e[0])+'<div class="t"><span data-speak="'+esc(e[0])+'">'+boldWord(e[0],base)+'</span>'+(EXIPA[e[0]]?'<span class="xi">/'+esc(EXIPA[e[0]])+'/</span>':'')+'<span class="tr">'+esc(e[1]||'')+'</span></div>'+
       '<div class="hbox xh"><div class="hrow">'+heartsHtml(it.id+':'+i)+'</div><button class="xp" data-say="'+esc(e[0])+'" aria-label="Произнести пример">'+PLAY+'</button></div></div>'+fmBlock(e[0])+'</div>';
  });
  return h;
}
function arow(text,ipa,sm,hkey){
  return '<div class="arow"><div><div class="aw'+(sm?' sm':'')+'" data-speak="'+esc(text)+'">'+esc(text)+'</div>'+(ipa?'<div class="ipa">'+esc(ipaTxt(ipa))+'</div>':'')+'</div><div class="hbox">'+(hkey?'<div class="hrow">'+heartsHtml(hkey)+'</div>':'')+'<button class="play" data-say="'+esc(text)+'" aria-label="Произнести">'+PLAY+'</button></div></div>';
}
function showAnswer(){
  var q=curQ();if(!q.length)return;
  var it=byId[q[0]],isW=it.t==='w',en=enOf(it),h='',ru='<div class="ru">'+esc(it.ru)+'</div>';
  if(dir===2)h=ru+exHtml(it);
  else if(isW)h=(dir===0)?ru+exHtml(it):arow(en,it.ipa,en.length>13,String(it.id))+exHtml(it);
  else h=(dir===0)?ru+arow(en,it.ipa,true)+exHtml(it):arow(en,it.ipa,true,String(it.id))+exHtml(it);
  $('#back').innerHTML=h;
  $('#front').hidden=true;$('#back').hidden=false;
}
function onShow(){
  if(!curQ().length)return;
  if(dir===2){
    if(alvl>=2)return;
    alvl++;
    if(alvl===1)renderCard();else updateReveal();
  }else{
    if(revealed)return;
    revealed=true;showAnswer();
  }
}
function showDone(){
  $('#card').hidden=true;var d=$('#done');d.hidden=false;
  var n=todayN(),tot=countStatus(W,'l'),h='';
  if(S.mode==='review'){
    h='<h2>Повторение закончено</h2><p>Слов, фраз и идиом в этой подборке повторено.</p><button class="big" data-a="morerev">Ещё повторение</button><button class="big alt" data-a="tonew">К новым словам</button>';
  }else{
    var left=0;W.forEach(function(w){if(S.status[w.id]!=='l'&&S.queue.indexOf(w.id)<0)left++});
    h='<h2>'+(n>=S.goal?'Норма выполнена!':'Подборка пройдена')+'</h2><p>Выучено новых слов сегодня: '+n+'. Всего слов выучено или известно: '+tot+' из '+W.length+'.</p>';
    if(left>0)h+='<button class="big" data-a="batch">Ещё '+Math.min(S.dailyCount,left)+' слов</button>';
    var leftP=0;P.concat(I).forEach(function(w){if(S.status[w.id]!=='l')leftP++});
    if(leftP>0)h+='<button class="big alt" data-a="batchp">Ещё фразы и идиомы</button>';
    h+='<button class="big alt" data-a="torev">Повторить выученное</button>';
  }
  d.innerHTML=h;
}
function render(){
  try{renderStats()}catch(e){}
  try{renderCard()}catch(e){
    try{$('#front').hidden=false;$('#back').hidden=true;$('#btnShow').hidden=false}catch(_){}
    toast('Ошибка отрисовки карточки, пролистни дальше')
  }
  try{var c=$('#card');if(c&&!c.hidden){void c.offsetHeight;c.style.willChange='auto'}}catch(e){}
}

/* ---------- actions ---------- */
function act(kind){
  var q=curQ();if(!q.length)return;
  var id=q[0],it=byId[id],isP=it.t!=='w',st=S.status[id],t=dayKey(),r=rec(t);
  var snap={mode:S.mode,id:id,day:t,prev:st===undefined?null:st,kn:S.known[id]?1:0,sr:S.srs[id]?{st:S.srs[id].st,due:S.srs[id].due}:null,ms:S.mastered[id]||null,fi:S.first[id]||null,sk:S.sk[id]||0,rc:S.rc[id]||0,au:S.audio.slice(),q:q.slice(),rec:JSON.stringify(r),gs:S.goalShown,tot:S.total};
  S.undo.push(snap);if(S.undo.length>20)S.undo.shift();
  q.shift();
  if(!S.first[id])S.first[id]=t;
  S.audio=S.audio.filter(function(x){return x!==id});
  var sSet=isP?r.ps:r.s,rSet=isP?r.pr:r.r,lSet=isP?r.pl:r.n,requeue=false;
  add(sSet,id);
  if(kind==='know'){
    S.sk[id]=(S.sk[id]||0)+1;
    if(st===undefined){
      S.status[id]='l';
      if(isP)add(r.pl,id);else{S.known[id]=1;add(r.k,id)}
      setSrs(id,0);
    }else if(st==='p'){
      S.status[id]='l';delete S.known[id];add(rSet,id);add(lSet,id);setSrs(id,0);
    }else{
      add(rSet,id);
      var cur=S.srs[id]?S.srs[id].st:0;
      if(cur>=5)S.srs[id]={st:5,due:addDays(t,MASTER_EVERY)};
      else{var ns=cur+1;if(ns>=5)master(id,r,isP);else setSrs(id,ns)}
    }
    if(S.sk[id]>=3&&S.status[id]==='l')master(id,r,isP);   /* 3 свайпа влево подряд = выучено сразу */
  }else{
    S.sk[id]=0;S.rc[id]=(S.rc[id]||0)+1;
    if(st==='l'){add(rSet,id);delete S.srs[id];delete S.known[id];S.status[id]='p';S.first[id]=t}
    else if(st==='p'){add(rSet,id)}
    else{S.status[id]='p'}
    requeue=(S.mode==='new');
  }
  if(requeue){var idx=Math.min(q.length,4+Math.floor(Math.random()*3));q.splice(idx,0,id)}
  r.c=(r.c||0)+1;S.total=(S.total||0)+1;S.lastStudy=new Date().toISOString();
  var reached=false;
  if(S.mode==='new'&&!S.goalShown&&r.n.length>=S.goal){S.goalShown=true;reached=true}
  if(S.mode==='new'&&!S.queue.length&&r.n.length<S.goal){
    var more=pickFrom(W,S.dailyCount,S.queue);
    if(more.length){S.queue=S.queue.concat(more);S.selected=S.selected.concat(more);toast('Цель дня ещё не набрана: добавил новые слова')}
  }
  tok++;save();render();
  if(reached)openGoal();
}
function undo(){
  if(!S.undo.length)return;
  var s=S.undo.pop();
  if(s.mode!==S.mode){S.undo=[];return}
  var id=s.id;
  if(s.prev===null)delete S.status[id];else S.status[id]=s.prev;
  if(s.kn)S.known[id]=1;else delete S.known[id];
  if(s.sr)S.srs[id]=s.sr;else delete S.srs[id];
  if(s.ms)S.mastered[id]=s.ms;else delete S.mastered[id];
  if(s.fi)S.first[id]=s.fi;else delete S.first[id];
  S.sk[id]=s.sk;S.rc[id]=s.rc;S.audio=s.au;
  if(S.mode==='review')S.rq=s.q;else S.queue=s.q;
  S.hist[s.day]=JSON.parse(s.rec);S.goalShown=s.gs;S.total=s.tot;
  tok++;save();render();toast('Действие отменено');
}

/* ---------- swipe ---------- */
var card=$('#card'),zK=$('#zKnow'),zL=$('#zLearn'),drag=null;
function TH(){return Math.min(110,window.innerWidth*0.26)}
function resetZones(){zK.style.background='';zK.style.color='';zL.style.background='';zL.style.color=''}
function paint(dx){
  card.style.transform='translateX('+dx+'px) rotate('+(dx/24)+'deg)';
  var p=Math.min(1,Math.abs(dx)/TH());
  if(dx<-16){zK.style.background='rgba(95,199,136,'+(0.45+0.55*p)+')';zK.style.color='#fff';zL.style.background='';zL.style.color=''}
  else if(dx>16){zL.style.background='rgba(224,96,90,'+(0.45+0.55*p)+')';zL.style.color='#fff';zK.style.background='';zK.style.color=''}
  else resetZones();
}
function fly(kind){
  if(lock)return;lock=true;
  var d=kind==='know'?-1:1;
  if(kind==='know'){zK.style.background='var(--green)';zK.style.color='#fff'}else{zL.style.background='var(--red)';zL.style.color='#fff'}
  card.style.transition='transform .24s ease-in,opacity .24s ease-in';
  card.style.transform='translateX('+(d*window.innerWidth*1.1)+'px) rotate('+(d*16)+'deg)';
  card.style.opacity='0.2';
  setTimeout(function(){lock=false;act(kind)},230);
}
function snapBack(){card.style.transition='transform .22s ease-out';card.style.transform='none';resetZones()}
card.addEventListener('pointerdown',function(e){
  if(lock||e.target.closest('.play,.xp,.dots,.zone,.hrt,.xf'))return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,moved:false};
});
card.addEventListener('pointermove',function(e){
  if(!drag||e.pointerId!==drag.id)return;
  var dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moved){
    if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.3){drag.moved=true;try{card.setPointerCapture(e.pointerId)}catch(_){}card.style.transition='none'}
    else if(Math.abs(dy)>12){drag=null;return}
    else return;
  }
  drag.dx=dx;paint(dx);
});
function endDrag(e,cancel){
  if(!drag||(e&&e.pointerId!==drag.id))return;
  var d=drag;drag=null;
  if(d.moved){if(!cancel&&Math.abs(d.dx)>TH())fly(d.dx<0?'know':'learn');else snapBack()}
}
card.addEventListener('pointerup',function(e){endDrag(e,false)});
card.addEventListener('pointercancel',function(e){endDrag(e,true)});
zK.addEventListener('click',function(){fly('know')});
zL.addEventListener('click',function(){fly('learn')});
$('#btnShow').addEventListener('click',onShow);
$('#btnUndo').addEventListener('click',undo);
document.addEventListener('click',function(e){
  if(e.target.closest('#veil'))return;
  var hb=e.target.closest('[data-h]');
  if(hb){toggleMark(hb.getAttribute('data-k'),hb.getAttribute('data-h'));return}
  var fb=e.target.closest('[data-f]');
  if(fb){toggleFormula(fb);return}
  var b=e.target.closest('[data-say]');
  if(b){speak(b.getAttribute('data-say'),b);return}
  var s=e.target.closest('[data-speak]');
  if(s){speak(s.getAttribute('data-speak'),null)}
});
$('#btnDots').addEventListener('click',function(){
  if(!curQ().length)return;
  openSheet('<h3>Карточка</h3><p class="sub">Действия с текущей карточкой.</p><button class="btn" data-s="skip">Отложить в конец очереди</button><button class="btn" data-s="close">Закрыть</button>');
});
$('#done').addEventListener('click',function(e){
  var b=e.target.closest('[data-a]');if(!b)return;var a=b.getAttribute('data-a');
  if(a==='batch'){var add2=pickFrom(W,S.dailyCount,S.queue);if(!add2.length){toast('Новых слов не осталось');return}S.queue=S.queue.concat(add2);S.selected=S.selected.concat(add2);tok++;save();render()}
  if(a==='batchp'){var ap=pickFrom(P.concat(I),Math.max(5,S.phrasesPerDay+S.idiomsPerDay),S.queue);if(!ap.length){toast('Новых фраз не осталось');return}S.queue=S.queue.concat(ap);tok++;save();render()}
  if(a==='torev')setMode('review');
  if(a==='morerev'){S.rq=reviewPool();if(!S.rq.length){toast('Нет выученного для повторения');return}tok++;save();render()}
  if(a==='tonew')setMode('new');
});
function reviewPool(){
  var t=dayKey(),r=rec(t),ex={};r.n.concat(r.pl).forEach(function(i){ex[i]=1});
  var ids=W.concat(P,I).filter(function(w){return S.status[w.id]==='l'&&!ex[w.id]&&!rareSkip(w.id)}).map(function(w){return w.id});
  var due=shuffle(ids.filter(function(i){return S.srs[i]&&S.srs[i].due<=t}));
  var rest=shuffle(ids.filter(function(i){return !(S.srs[i]&&S.srs[i].due<=t)}));
  return due.concat(rest).slice(0,S.dailyCount);
}
function setMode(m){
  if(m==='review'){var rq=reviewPool();if(!rq.length){toast('Пока нет выученного для повторения');return}S.rq=rq;S.mode='review'}
  else S.mode='new';
  S.undo=[];tok++;save();closeSheet();showTab('learn');render();
}

/* ---------- sheets ---------- */
var veil=$('#veil');
function openSheet(html,mid){veil.innerHTML='<div class="panel'+(mid?' mid':'')+'">'+html+'</div>';veil.hidden=false}
function closeSheet(){veil.hidden=true;veil.innerHTML=''}
function openGoal(){openSheet('<h3>Дневная норма выполнена!</h3><p class="sub">Выучено новых слов сегодня: '+todayN()+' (цель '+S.goal+'). Можно остановиться или продолжить.</p><button class="btn pri" data-s="close">Продолжить</button>',true)}
function openGoalEdit(){
  openSheet('<h3>Цель на день</h3><p class="sub">Сколько новых слов выучить за день: от 1 до 30.</p><div class="mrow"><span>Слов в день</span><div class="step"><button data-s="gminus">−</button><b>'+S.goal+'</b><button data-s="gplus">+</button></div></div><button class="btn" data-s="close">Готово</button>',true);
}
function openBackup(){
  openSheet('<h3>Резервная копия</h3><p class="sub">Прогресс хранится только в этом браузере и может пропасть, если Safari почистит данные. «Показать» выводит текст копии: скопируй его и сохрани, например, в Заметки. Чтобы восстановить, вставь текст в поле и нажми «Загрузить». Вставляй только копию, которую сделал сам: чужой текст может быть опасен.</p><textarea id="bk" placeholder="Здесь появится текст копии или вставь сюда свою копию" spellcheck="false" autocapitalize="off" autocorrect="off"></textarea><div class="cols"><button class="btn" data-s="bkshow">Показать</button><button class="btn" data-s="bkcopy">Скопировать</button></div><button class="btn pri" data-s="bkload">Загрузить из поля</button><button class="btn" data-s="close">Закрыть</button>');
}
function openWords(){
  openSheet('<h3>Свой список слов</h3><p class="sub">Вставь JSON-массив слов: [{"id":1,"w":"word","ipa":"wɜːrd","ru":"слово","pos":"n.","lvl":"A1","ex":[["Example.","Пример."]]}]. Нужны поля w и ru. Прогресс привязан к id слова.</p><textarea id="wj" placeholder="[ ... ]" spellcheck="false" autocapitalize="off" autocorrect="off"></textarea><button class="btn pri" data-s="wload">Применить список</button><button class="btn" data-s="wreset">Вернуть встроенный список</button><button class="btn" data-s="close">Закрыть</button>');
}
function validate(){
  var rep={words:W.length,levels:{},missing:{ipa:0,ru:0,pos:0,ex:0},fewEx:0,dups:[],phrases:P.length,pmissing:{ipa:0,ru:0},pdups:[],idioms:I.length,imissing:{ipa:0,ru:0,ex:0},idups:[],tenses:T.length};
  var seen={};
  W.forEach(function(w){
    rep.levels[w.lvl]=(rep.levels[w.lvl]||0)+1;
    if(!w.ipa)rep.missing.ipa++;if(!w.ru)rep.missing.ru++;if(!w.pos)rep.missing.pos++;if(!w.ex||!w.ex.length)rep.missing.ex++;
    if(w.ex&&w.ex.length<2)rep.fewEx++;
    var k=[w.w.toLowerCase(),w.sense,w.pos].join('|');if(seen[k])rep.dups.push(w.w);seen[k]=1;
  });
  var ps={};P.forEach(function(p){if(!p.ipa)rep.pmissing.ipa++;if(!p.ru)rep.pmissing.ru++;var k=p.en.toLowerCase();if(ps[k])rep.pdups.push(p.en);ps[k]=1});
  var is={};I.forEach(function(p){if(!p.ipa)rep.imissing.ipa++;if(!p.ru)rep.imissing.ru++;if(!p.ex||p.ex.length<2)rep.imissing.ex++;var k=p.en.toLowerCase();if(is[k])rep.idups.push(p.en);is[k]=1});
  return rep;
}
function openReport(){
  var r=validate(),lv=Object.keys(r.levels).sort().map(function(k){return esc(k)+': '+r.levels[k]}).join(', ');
  openSheet('<h3>О данных</h3><p class="sub">Проверка встроенных списков.</p>'+
   '<div class="mrow"><span>Слов Oxford 3000</span><b>'+r.words+'</b></div><div class="mrow"><span>По уровням</span><b>'+lv+'</b></div>'+
   '<div class="mrow"><span>Без IPA / перевода / части речи / примера</span><b>'+r.missing.ipa+' / '+r.missing.ru+' / '+r.missing.pos+' / '+r.missing.ex+'</b></div>'+
   '<div class="mrow"><span>Слов с одним примером</span><b>'+r.fewEx+'</b></div>'+
   '<div class="mrow"><span>Дубли слов</span><b>'+r.dups.length+'</b></div>'+
   '<div class="mrow"><span>Фраз (разговорник)</span><b>'+r.phrases+'</b></div>'+
   '<div class="mrow"><span>Фраз без IPA / перевода</span><b>'+r.pmissing.ipa+' / '+r.pmissing.ru+'</b></div>'+
   '<div class="mrow"><span>Идиом</span><b>'+r.idioms+'</b></div>'+
   '<div class="mrow"><span>Идиом без IPA / перевода / 2 примеров</span><b>'+r.imissing.ipa+' / '+r.imissing.ru+' / '+r.imissing.ex+'</b></div>'+
   '<div class="mrow"><span>Дубли фраз / идиом</span><b>'+r.pdups.length+' / '+r.idups.length+'</b></div>'+
   '<div class="mrow"><span>Времён в справочнике</span><b>'+r.tenses+'</b></div>'+
   '<button class="btn" data-s="close">Закрыть</button>');
}
function openAbout(){
  openSheet('<h3>О программе</h3>'+
   '<p class="sub"><b>UpYourEnglish</b> помогает учить английский карточками: слова Oxford 3000, повседневные фразы, идиомы и времена, с озвучкой и тренировкой на слух.</p>'+
   '<h4>Что значит название</h4>'+
   '<p class="sub">Up: вверх, подними, прокачай. Your: твой, свой. English: английский. Итог: «Подними свой английский» или «Прокачай свой английский».</p>'+
   '<h4>Скрытая шутка в названии</h4>'+
   '<p class="sub">В английском есть устойчивое сленговое выражение «Up yours!». Оно грубоватое: по смыслу близко к «Выкуси!», «Фиг тебе!» и даже жёстче, как «Пошёл ты». Так что название можно прочитать и как дерзкий ответ тем, кто говорит, что английский тебе не по силам.</p>'+
   '<h4>Приватность</h4>'+
   '<p class="sub">Твой прогресс хранится только в этом браузере на этом устройстве. Приложение не собирает и не пересылает твои данные автору. Распознавание речи делает сам браузер: в Safari звук обрабатывает Apple, в Chrome Google, приложение запись не получает. Раздел «Диалог», если он включён, отправляет твои сообщения сервису Groq через твой собственный ключ. Не показывай свой ключ другим и не вставляй в приложение чужие резервные копии.</p>'+
   '<h4>В приложении</h4>'+
   '<p class="sub">Слов: '+W.length+', фраз: '+P.length+', идиом: '+I.length+', времён: '+T.length+'.</p>'+
   '<button class="btn" data-s="close">Закрыть</button>');
}
var resetArmed=false;
veil.addEventListener('click',function(e){
  if(e.target===veil){closeSheet();return}
  var b=e.target.closest('[data-s]');if(!b)return;var a=b.getAttribute('data-s');
  if(a!=='reset')resetArmed=false;
  if(a==='close')closeSheet();
  else if(a==='skip'){var q=curQ();if(q.length>1){q.push(q.shift());tok++;save();closeSheet();render()}else{closeSheet();toast('Это последняя карточка')}}
  else if(a==='gminus'||a==='gplus'){S.goal=Math.max(1,Math.min(30,S.goal+(a==='gplus'?1:-1)));rec().g=S.goal;save();openGoalEdit();renderStats();if(currentTab==='stats')renderStatsPage()}
  else if(a==='bkshow'){var o=Object.assign({},S,{undo:[]});$('#bk').value=JSON.stringify(o);$('#bk').focus();$('#bk').select()}
  else if(a==='bkcopy'){
    var t=$('#bk');if(!t.value){t.value=JSON.stringify(Object.assign({},S,{undo:[]}))}
    t.focus();t.select();try{t.setSelectionRange(0,t.value.length)}catch(_){}
    var ok=false;try{ok=document.execCommand('copy')}catch(_){}
    if(!ok&&navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t.value).then(function(){toast('Скопировано')},function(){toast('Выдели текст и скопируй вручную')})}
    else toast(ok?'Скопировано':'Выдели текст и скопируй вручную');
  }
  else if(a==='bkload'){
    if($('#bk').value.length>5000000){toast('Копия слишком большая');return}
    try{var obj=JSON.parse($('#bk').value);if(!obj||typeof obj.status!=='object')throw new Error('bad');
      S=Object.assign(defaults(),obj,{undo:[]});sanitize();save();applyTheme();tok++;ensureDay();closeSheet();render();toast('Прогресс загружен')}
    catch(err){toast('Не получилось прочитать копию')}
  }
  else if(a==='wload'){
    if($('#wj').value.length>3000000){toast('Список слишком большой');return}
    try{var arr=JSON.parse($('#wj').value);if(!Array.isArray(arr)||!arr.length)throw new Error('bad');
      if(!arr.filter(function(x){return x&&x.w&&x.ru}).length)throw new Error('bad');
      lsSet(WKEY,JSON.stringify(arr));loadData();sanitize();S.queue=buildQueue();S.selected=S.queue.slice();S.mode='new';S.undo=[];tok++;save();closeSheet();render();toast('Загружено слов: '+W.length)}
    catch(err){toast('Неверный формат JSON')}
  }
  else if(a==='wreset'){lsDel(WKEY);loadData();sanitize();S.queue=buildQueue();S.selected=S.queue.slice();S.mode='new';S.undo=[];tok++;save();closeSheet();render();toast('Встроенный список возвращён')}
  else if(a==='reset'){
    if(!resetArmed){resetArmed=true;b.textContent='Точно сбросить? Нажми ещё раз';return}
    lsDel(KEY);S=defaults();sanitize();applyTheme();tok++;ensureDay();closeSheet();render();renderMenu();toast('Прогресс сброшен');
  }
});

/* ---------- tabs ---------- */
function showTab(t){
  if(typeof spAbort==='function')spAbort();
  if(typeof dgAbort==='function')dgAbort();
  currentTab=t;
  $('#pgLearn').hidden=t!=='learn';$('#pgDict').hidden=t!=='dict';$('#pgStats').hidden=t!=='stats';$('#pgSpeak').hidden=t!=='speak';$('#pgMenu').hidden=t!=='menu';
  Array.prototype.forEach.call(document.querySelectorAll('.tab'),function(b){b.classList.toggle('on',b.getAttribute('data-tab')===(t==='stats'?'menu':t))});
  syncWide(t);if(t==='dict')renderDict();
  if(t==='stats')renderStatsPage();
  if(t==='menu')renderMenu();
  if(t==='speak')renderSpeak();
  if(t==='learn')render();
}
$('#tabs').addEventListener('click',function(e){var b=e.target.closest('.tab');if(b)showTab(b.getAttribute('data-tab'))});

/* ---------- dictionaries ---------- */
var dictSec='learned',dictQ='',dictLimit=40,dictStart=0,dictCur=null,dictShown=0;


/* ---------- обучение (уроки) ---------- */
var LESSONS=[];try{LESSONS=JSON.parse(document.getElementById('lessons-data').textContent)}catch(e){}
function hl(s){return esc(s).replace(/\[([^\]]+)\]/g,'<b class="hl">$1</b>')}
function lLine(l){l=String(l);return l.indexOf('> ')===0?'<div class="lsch">'+hl(l.slice(2))+'</div>':'<p class="lp">'+hl(l)+'</p>'}
function lNote(s){return String(s).split('\n').map(function(x){return x.indexOf('> ')===0?'<div class="lsch">'+hl(x.slice(2))+'</div>':'<p class="lnote">'+hl(x)+'</p>'}).join('')}
function plainSp(s){return String(s).replace(/[\[\]]/g,'')}
function lEx(en,ru){return '<div class="le"><div class="len" data-speak="'+esc(plainSp(en))+'">'+hl(en)+'</div><div class="lru">'+esc(ru)+'</div></div>'}
function lCell(c){
  var p=String(c).split('\n');
  if(p.length>1)return '<span class="len" data-speak="'+esc(plainSp(p[0]))+'">'+hl(p[0])+'</span><i>'+esc(p[1])+'</i>';
  return hl(c);
}
function lTable(b){
  var h='<table class="lt">';
  if(!b.nohead){
    h+='<thead>';
    (b.head||[]).forEach(function(r,ri){h+='<tr>'+r.map(function(c){return '<th>'+esc(c)+'</th>'}).join('')+'</tr>'});
    h+='</thead>';
  }
  h+='<tbody>';
  b.rows.forEach(function(r,ri){
    var mu=(b.muted||[]).indexOf(ri)>-1;
    h+='<tr'+(mu?' class="muted"':'')+'>'+r.map(function(c,ci){return '<td'+(ci===0&&b.first!==false?' class="lab"':'')+'>'+lCell(c)+'</td>'}).join('')+'</tr>';
  });
  return h+'</tbody></table>';
}
function lForms(b){
  var h='';
  ['wide','narrow'].forEach(function(k){
    var g=b[k];
    h+='<div class="'+(k==='wide'?'fw':'fn')+'"><table class="ft"><tbody>';
    g.rows.forEach(function(r){
      h+='<tr><td class="lab">'+esc(r.t)+'</td>'+r.cells.map(function(c){return '<td><div>'+hl(c[0])+'</div>'+(c[1]?'<div>'+hl(c[1])+'</div>':'')+'</td>'}).join('')+'</tr>';
    });
    h+='</tbody></table></div>';
  });
  (b.notes||[]).forEach(function(n){h+=lNote(n)});
  return h;
}
function lBlock(b){
  var h='<div class="lsec">';
  if(b.h)h+='<h4>'+esc(b.h)+'</h4>';
  if(b.k==='text'){
    if(b.num){h+='<ol class="lol">'+b.lines.map(function(l){return '<li>'+hl(l)+'</li>'}).join('')+'</ol>'}
    else b.lines.forEach(function(l){h+=lLine(l)});
  }else if(b.k==='when'){
    b.items.forEach(function(it,i){
      h+='<div class="lw"><div class="lwt"><u>'+(i+1)+'.</u>'+hl(it.t)+'</div>'+it.ex.map(function(e){return lEx(e[0],e[1])}).join('')+'</div>';
    });
  }else if(b.k==='markers'){
    h+='<div class="lmk">'+b.rows.map(function(r){return '<div class="lm" data-speak="'+esc(plainSp(r[0]))+'"><b>'+esc(r[0])+'</b> <span>'+esc(r[1])+'</span></div>'}).join('')+'</div>';
  }else if(b.k==='pairs'){
    h+='<div class="lgrid">'+b.rows.map(function(r){return lEx(r[0],r[1])}).join('')+'</div>';
    if(b.note)h+=lNote(b.note);
  }else if(b.k==='dots'){
    h+='<table class="ld"><tbody>'+b.rows.map(function(r){return '<tr><td>'+esc(r[0])+'</td><td>'+hl(r[1])+'</td></tr>'}).join('')+'</tbody></table>';
  }else if(b.k==='cols'){
    (b.pre||[]).forEach(function(l){h+='<p class="lp">'+hl(l)+'</p>'});
    h+='<div class="lcols">'+b.rows.map(function(r){return '<div>'+hl(r)+'</div>'}).join('')+'</div>';
  }else if(b.k==='table'){h+=lTable(b)}
  else if(b.k==='forms'){h+=lForms(b)}
  return h+'</div>';
}
function lessonHtml(L){
  var h='<details class="ln"><summary><span class="lnb">'+esc(L.n)+'</span><span class="lnt"><b>'+esc(L.title)+'</b><i>'+esc(L.ru)+'</i></span></summary><div class="lnsub">'+esc(L.sub)+'</div>';
  L.blocks.forEach(function(b){h+=lBlock(b)});
  return h+'</details>';
}
function learnHtml(){
  var h='<p class="note">Здесь правила, а не карточки: как строить предложения и когда какое время. Сначала фундамент (0A-0D), потом 5 главных времён, в конце практика. Нажми на урок, чтобы открыть, а на английское предложение, чтобы его услышать.</p>';
  LESSONS.forEach(function(l){h+='<div class="panelc dtn">'+lessonHtml(l)+'</div>'});
  return h;
}
function syncWide(t){var a=document.getElementById('app');if(a)a.classList.toggle('wide',(t||'dict')==='dict'&&(dictSec==='learn'||dictSec==='irr'))}

/* ---------- неправильные глаголы ---------- */
var IRR=[];try{IRR=JSON.parse(document.getElementById('irregular-data').textContent)}catch(e){}
var IRR_N=IRR.reduce(function(a,g){return a+g.rows.length},0);
function irrForm(w,ipa){
  var ws=String(w).split(' / '),ps=String(ipa).split(' ');
  return '<div class="irf">'+ws.map(function(x){return '<b data-speak="'+esc(x)+'">'+esc(x)+'</b>'}).join('')+'<i>'+esc(ipa)+'</i></div>';
}
function irrHtml(){
  var h='<p class="note">Неправильные глаголы, три формы: V1 (начальная), V2 (прошедшее простое), V3 (причастие, для Perfect). Разложены по группам по написанию, внутри группы от самых частых к редким. Нажми на слово, чтобы услышать его. Всего: '+IRR_N+'.</p>';
  IRR.forEach(function(g){
    h+='<div class="panelc dtn"><details class="ln" open><summary><span class="lnb">'+esc(g.code)+'</span><span class="lnt"><b>'+esc(g.title)+'</b><i>'+g.rows.length+' '+(g.rows.length===1?'глагол':(g.rows.length<5?'глагола':'глаголов'))+'</i></span></summary>';
    if(g.note)h+='<p class="irn">'+esc(g.note)+'</p>';
    h+='<div class="irh"><span>#</span><span>V1</span><span>V2</span><span>V3</span><span class="irt">ПЕРЕВОД</span></div>';
    g.rows.forEach(function(r,i){
      h+='<div class="ir"><span class="irk">'+(i+1)+'</span>'+irrForm(r[0],r[1])+irrForm(r[2],r[3])+irrForm(r[4],r[5])+'<span class="irt">'+esc(r[6])+'</span></div>';
    });
    h+='</details></div>';
  });
  return h;
}
var DSEC=[['learned','Выученные'],['unseen','Не пройденные'],['hard','Трудные'],['fav','Любимые'],['rare','Редкие'],['idioms','Идиомы'],['phrases','Фразы'],['irr','Неправильные глаголы'],['tenses','Времена'],['learn','Обучение'],['rules','Правила']];
function markedItems(kind){
  var m=S[kind]||{},seen={},out=[];
  Object.keys(m).forEach(function(k){var id=parseInt(k,10);if(byId[id]&&!seen[id]){seen[id]=1;out.push(byId[id])}});
  return out.sort(function(a,b){return a.id-b.id});
}
function dictList(sec){
  if(sec==='fav'||sec==='rare')return markedItems(sec);
  if(sec==='learned')return W.filter(function(w){return S.status[w.id]==='l'});
  if(sec==='unseen')return W.filter(function(w){return !S.status[w.id]&&!S.first[w.id]});
  if(sec==='hard')return W.filter(function(w){return S.status[w.id]!=='l'&&(S.rc[w.id]||0)>=3});
  if(sec==='idioms')return I;
  if(sec==='phrases')return P;
  return [];
}
function marker(it){
  var st=S.status[it.id];
  if(S.mastered[it.id])return '<span class="mk g">выучено полностью</span>';
  if(st==='l')return S.known[it.id]?'<span class="mk">знал(а)</span>':'<span class="mk">выучено</span>';
  if(st==='p')return '<span class="mk o">учу</span>';
  return '';
}
function dxHtml(e,base,key){
  return '<div class="dx"><div class="dxr">'+chevBtn(e[0])+'<div class="dxt"><span data-speak="'+esc(e[0])+'">'+boldWord(e[0],base)+'</span><i>'+esc(e[1]||'')+'</i></div>'+(key?'<div class="hrow">'+heartsHtml(key)+'</div>':'')+'</div>'+fmBlock(e[0])+'</div>';
}
function markedEntryHtml(it,kind){
  var en=enOf(it),isW=it.t==='w',mainOn=!!S[kind][it.id];
  var h='<div class="de"><div class="dh"><b class="dw" data-speak="'+esc(en)+'">'+esc(en)+'</b>'+(isW&&it.pos?'<span class="dpos">'+esc(posRu(it.pos))+(it.sense?' · '+esc(it.sense):'')+'</span>':'')+'<div class="hrow">'+heartsHtml(it.id)+'</div><button class="xp" data-say="'+esc(en)+'" aria-label="Произнести">'+PLAY+'</button></div>';
  if(it.ipa)h+='<div class="dipa">'+esc(ipaTxt(it.ipa))+'</div>';
  h+='<div class="dr">'+esc(it.ru)+'</div>';
  (it.ex||[]).forEach(function(e,i){
    if(mainOn||S[kind][it.id+':'+i])h+=dxHtml(e,en,it.id+':'+i);
  });
  return h+'</div>';
}
function entryHtml(it,showMk){
  var en=enOf(it),isW=it.t==='w';
  var h='<div class="de"><div class="dh"><b class="dw" data-speak="'+esc(en)+'">'+esc(en)+'</b>'+(isW&&it.pos?'<span class="dpos">'+esc(posRu(it.pos))+(it.sense?' · '+esc(it.sense):'')+'</span>':'')+'<button class="xp" data-say="'+esc(en)+'" aria-label="Произнести">'+PLAY+'</button></div>';
  if(it.ipa)h+='<div class="dipa">'+esc(ipaTxt(it.ipa))+'</div>';
  h+='<div class="dr">'+esc(it.ru)+(showMk?marker(it):'')+'</div>';
  (it.ex||[]).forEach(function(e){h+=dxHtml(e,en,null)});
  return h+'</div>';
}
function tenseHtml(t,open){
  var tag={main:'Главное',less:'Реже',rare:'Почти не нужно'}[t.imp];
  var h='<details class="tn" '+(open?'open':'')+'><summary><span class="tg '+t.group+'">'+esc(t.name)+'</span><span class="tb '+t.imp+'">'+tag+'</span></summary>';
  h+='<div class="tf"><b>'+esc(t.formula)+'</b><span>'+esc(t.use)+'</span></div>';
  t.ex.forEach(function(e,i){h+='<div class="dx"><div class="dxr">'+chevBtn(e[0])+'<div class="dxt"><span data-speak="'+esc(e[0])+'"><u>'+(i+1)+'.</u> '+esc(e[0])+'</span><i>'+esc(e[1])+'</i></div></div>'+fmBlock(e[0])+'</div>'});
  return h+'</details>';
}
function dnorm(s){return String(s||'').toLowerCase().replace(/ё/g,'е')}
function dstart(t,v){var i=t.indexOf(v);while(i>-1){if(i===0||!/[a-zа-я0-9]/.test(t.charAt(i-1)))return true;i=t.indexOf(v,i+1)}return false}
/* поиск: слово, перевод, примеры (по-английски и по-русски); русские формы слов («собаки» найдёт «собака») */
function dictFind(list,q){
  var n=dnorm(q).trim(),vs=[n],out=[];
  if(/[а-я]/.test(n)&&n.length>=5)vs.push(n.slice(0,n.length>=7?-2:-1));
  list.forEach(function(it,ix){
    var en=dnorm(enOf(it)),ru=dnorm(it.ru),sc=0;
    vs.forEach(function(v){
      if(en.indexOf(v)===0)sc=Math.max(sc,4);
      else if(en.indexOf(v)>-1||dstart(ru,v))sc=Math.max(sc,3);
    });
    if(!sc&&n.length>=3){
      var ex=it.ex||[];
      for(var k=0;k<ex.length&&!sc;k++){
        var a=dnorm(ex[k][0]),b=dnorm(ex[k][1]);
        vs.forEach(function(v){if(dstart(a,v)||dstart(b,v))sc=1});
      }
    }
    if(sc)out.push([sc,ix,it]);
  });
  out.sort(function(a,b){return b[0]-a[0]||a[1]-b[1]});
  return out.map(function(x){return x[2]});
}
function renderDict(){syncWide('dict');dictCur=null;
  var el=$('#pgDict'),keepTop=el.scrollTop,h='<div class="bar"><h1>Словари</h1></div>'+cheatHtml()+'<div class="chips">';
  DSEC.forEach(function(s){
    var n=s[0]==='tenses'?T.length:s[0]==='learn'?LESSONS.length:s[0]==='irr'?IRR_N:s[0]==='rules'?RULES_N:dictList(s[0]).length;
    h+='<button class="chip'+(dictSec===s[0]?' on':'')+'" data-d="'+s[0]+'">'+s[1]+' <b>'+n+'</b></button>';
  });
  h+='</div>';
  if(dictSec==='learn'){h+=learnHtml()}else if(dictSec==='irr'){h+=irrHtml()}else if(dictSec==='rules'){h+=rulesHtml()}else if(dictSec==='tenses'){
    h+='<div class="panelc" style="margin-top:8px"><div class="note" style="color:var(--ink)"><b>Главные 5 времён</b> нужно довести до автоматизма: Present Simple, Present Continuous, Past Simple, Future Simple, Present Perfect. Present Simple и Present Continuous вместе дают, ориентировочно, около половины всей разговорной речи (это приблизительная оценка, а не точная цифра). Past Continuous и Present Perfect Continuous используются реже. Остальные пять времён в обычной речи звучат редко. Нажми на название времени, чтобы открыть примеры.</div></div>';
    T.forEach(function(t){h+='<div class="panelc dtn">'+tenseHtml(t,t.imp==='main')+'</div>'});
  }else{
    h+='<div class="dsw"><input class="dsearch" id="dq" type="search" placeholder="Поиск: слово, перевод или пример" value="'+esc(dictQ)+'" autocomplete="off" autocapitalize="off" spellcheck="false">'+(dictQ?'<button class="dsx" id="dqx" type="button" aria-label="Очистить">×</button>':'')+'</div>';
    var list=dictList(dictSec),q=dictQ.trim().toLowerCase();
    if(q)list=dictFind(list,q);
    if(!list.length){
      var msgs={fav:'Здесь будет всё, что отмечено красным сердечком: слова, фразы, идиомы и примеры. Чтобы убрать, нажми на красное сердечко ещё раз.',rare:'Здесь будет всё, что отмечено чёрным сердечком. Такие слова попадаются реже. Чтобы вернуть обычную частоту, нажми на чёрное сердечко ещё раз.',learned:'Пока нет выученных слов. Они появятся здесь, когда ты свайпнешь слово влево.',unseen:'Все слова уже встречались.',hard:'Трудных слов пока нет. Сюда попадают слова, которые ты свайпнул вправо не меньше 3 раз и ещё не выучил.'};
      h+='<div class="note" style="padding:14px 6px">'+(q?'Ничего не найдено.':(msgs[dictSec]||'Пусто.'))+'</div>';
    }else{
      if(dictStart>=list.length)dictStart=Math.max(0,list.length-dictLimit);
      var shown=list.slice(dictStart,dictStart+dictLimit),last='';
      dictCur={n:list.length,list:list};dictShown=shown.length;
      if(dictStart>0)h+='<button class="btn" data-d="prev">Показать предыдущие ('+dictStart+')</button>';
      shown.forEach(function(it){
        if(dictSec==='fav'||dictSec==='rare'){h+=markedEntryHtml(it,dictSec);return}
        if(it.cat&&it.cat!==last){last=it.cat;h+='<div class="dcat">'+esc(it.cat)+'</div>'}
        h+=entryHtml(it,dictSec!=='idioms'&&dictSec!=='phrases'||true);
      });
      if(list.length>dictStart+shown.length)h+='<button class="btn" data-d="more">Показать ещё ('+(list.length-dictStart-shown.length)+')</button>';
    }
  }
  el.innerHTML=h;el.scrollTop=keepTop;
  var inp=$('#dq');if(inp&&dictFocus){inp.focus();try{inp.setSelectionRange(inp.value.length,inp.value.length)}catch(_){}}
}
var dictFocus=false;
(function(){
  var el=$('#pgDict'),sc=document.createElement('div'),th=document.createElement('div'),bub=document.createElement('div'),hideT=null,drag=false,win=false,pend=0,off=0;
  sc.className='fsc';th.className='fscth';bub.className='fbub';sc.appendChild(th);document.body.appendChild(sc);document.body.appendChild(bub);
  /* длинные списки (больше 80) листаем окном: пока тянешь, рисуется только пузырь, список открывается на отпускание */
  function isWin(){return !!dictCur&&dictCur.n>80}
  function glob(){
    var max=el.scrollHeight-el.clientHeight,fr=max>0?Math.min(1,Math.max(0,el.scrollTop/max)):0;
    return isWin()?Math.min(1,(dictStart+fr*dictShown)/dictCur.n):fr;
  }
  function place(f){
    if(f==null){if(el.scrollHeight-el.clientHeight<=0&&!isWin())return;f=glob()}
    th.style.transform='translateY('+(f*(sc.clientHeight-th.offsetHeight))+'px)';
  }
  function later(){clearTimeout(hideT);hideT=setTimeout(function(){if(!drag)sc.classList.remove('fon')},1300)}
  function show(){
    if(el.hidden||drag)return;
    if(el.scrollHeight-el.clientHeight<=0)return;
    sc.classList.add('fon');place();later();
  }
  el.addEventListener('scroll',show,{passive:true});
  function frac(y){
    var r=sc.getBoundingClientRect();
    return Math.min(1,Math.max(0,(y-off-r.top-th.offsetHeight/2)/Math.max(1,r.height-th.offsetHeight)));
  }
  function setY(y){
    var f=frac(y);
    if(win){
      var n=dictCur.n,it,lab,r=sc.getBoundingClientRect();pend=Math.min(n-1,Math.floor(f*n));it=dictCur.list[pend];
      lab=it?(it.cat?it.cat:(function(){var w=enOf(it)||'';return w.charAt(0).toUpperCase()+'  '+w})()):'';
      bub.textContent=lab.length>26?lab.slice(0,25)+'…':lab;
      bub.style.top=(r.top+f*(r.height-th.offsetHeight)+th.offsetHeight/2)+'px';
      place(f);
    }else{
      el.scrollTop=f*(el.scrollHeight-el.clientHeight);place();
    }
  }
  sc.addEventListener('pointerdown',function(e){
    if(!sc.classList.contains('fon'))return;
    e.preventDefault();drag=true;win=isWin();sc.classList.add('fdrag');try{sc.setPointerCapture(e.pointerId)}catch(_){}
    var tr=th.getBoundingClientRect();off=(e.clientY>=tr.top-8&&e.clientY<=tr.bottom+8)?(e.clientY-(tr.top+tr.height/2)):0;
    if(win)bub.classList.add('on');
    setY(e.clientY);
  });
  sc.addEventListener('pointermove',function(e){if(drag){e.preventDefault();setY(e.clientY)}});
  function end(commit){
    if(!drag)return;drag=false;sc.classList.remove('fdrag');bub.classList.remove('on');
    if(win&&commit){
      dictStart=pend;dictLimit=40;dictFocus=false;renderDict();
      var f1=el.querySelector('.dcat,.de');
      if(f1)el.scrollTop=Math.max(0,f1.getBoundingClientRect().top-el.getBoundingClientRect().top+el.scrollTop-10);
    }
    win=false;place();later();
  }
  sc.addEventListener('pointerup',function(){end(true)});sc.addEventListener('pointercancel',function(){end(false)});
})();
$('#pgDict').addEventListener('click',function(e){
  if(e.target.closest('#dqx')){dictQ='';dictLimit=40;dictStart=0;dictFocus=true;renderDict();return}
  var b=e.target.closest('[data-d]');if(!b)return;var a=b.getAttribute('data-d');
  if(a==='more'){dictLimit+=40;dictFocus=false;renderDict();return}
  if(a==='prev'){var pg=$('#pgDict'),oh=pg.scrollHeight,ot=pg.scrollTop,ad=Math.min(40,dictStart);dictStart-=ad;dictLimit+=ad;dictFocus=false;renderDict();pg.scrollTop=ot+(pg.scrollHeight-oh);return}
  dictSec=a;dictQ='';dictLimit=40;dictStart=0;dictFocus=false;renderDict();$('#pgDict').scrollTop=0;
});
$('#pgDict').addEventListener('input',function(e){
  if(e.target.id==='dq'){dictQ=e.target.value;dictLimit=40;dictStart=0;dictFocus=true;renderDict()}
});

/* ---------- statistics ---------- */
var statPeriod=7;
var MONC=['Янв','Фев','Мар','Апр','Май','Июн','Июл','Авг','Сен','Окт','Ноя','Дек'];
function lastDays(n){var out=[],d=new Date();d.setHours(12,0,0,0);for(var i=n-1;i>=0;i--){var x=new Date(d);x.setDate(d.getDate()-i);out.push(dayKey(x))}return out}
function fmtDay(k){var p=k.split('-');return +p[2]+' '+MONC[+p[1]-1]}
function uni(days,f){var s={};days.forEach(function(k){var r=S.hist[k];if(r&&r[f])r[f].forEach(function(id){s[id]=1})});return Object.keys(s).length}
function goalMet(k){var r=S.hist[k];return !!r&&r.n.length>=(r.g||S.goal)}
function streaks(){
  var t=dayKey(),cur=0,k=goalMet(t)?t:addDays(t,-1);
  while(goalMet(k)){cur++;k=addDays(k,-1)}
  var keys=Object.keys(S.hist).filter(goalMet).sort(),best=0,run=0,prev=null;
  keys.forEach(function(d){run=(prev&&addDays(prev,1)===d)?run+1:1;if(run>best)best=run;prev=d});
  return {cur:cur,best:Math.max(best,cur)};
}
function weekHtml(){
  var d=new Date();d.setHours(12,0,0,0);var wd=(d.getDay()+6)%7,mon=new Date(d);mon.setDate(d.getDate()-wd);
  var names=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'],t=dayKey(),h='<div class="week"><div class="wline"></div>';
  for(var i=0;i<7;i++){
    var x=new Date(mon);x.setDate(mon.getDate()+i);var k=dayKey(x),r=S.hist[k];
    var c=k===t?'t':(goalMet(k)?'g':(r&&(r.s.length+r.ps.length)?'s':''));
    h+='<div class="wd '+c+'">'+names[i]+'</div>';
  }
  return h+'</div>';
}
function ringSvg(n,goal){
  var segs=Math.min(goal,24),cx=38,cy=38,R=30,gap=0.16,h='';
  var filled=goal>24?Math.round(Math.min(n,goal)/goal*segs):Math.min(n,segs);
  for(var i=0;i<segs;i++){
    var a0=-Math.PI/2+i*2*Math.PI/segs+gap/2,a1=-Math.PI/2+(i+1)*2*Math.PI/segs-gap/2;
    var x0=cx+R*Math.cos(a0),y0=cy+R*Math.sin(a0),x1=cx+R*Math.cos(a1),y1=cy+R*Math.sin(a1);
    h+='<path d="M'+x0.toFixed(2)+' '+y0.toFixed(2)+' A'+R+' '+R+' 0 0 1 '+x1.toFixed(2)+' '+y1.toFixed(2)+'" fill="none" stroke="'+(i<filled?(n>=goal?'var(--green)':'var(--accent)'):'var(--line)')+'" stroke-width="6" stroke-linecap="round"/>';
  }
  return '<svg viewBox="0 0 76 76">'+h+'</svg>';
}
function niceStep(max){var c=[1,2,5,10,20,25,50,100,200,250,500,1000,2000];for(var i=0;i<c.length;i++)if(max/c[i]<=5)return c[i];return 5000}
function buildBars(p){
  var bars=[],days;
  if(p==='all'){
    var keys=Object.keys(S.hist).sort();
    var now=new Date(),endM=now.getFullYear()*12+now.getMonth();
    var startM=keys.length?(+keys[0].slice(0,4))*12+(+keys[0].slice(5,7)-1):endM;
    startM=Math.min(startM,endM-5);
    for(var m=startM;m<=endM;m++){
      var y=Math.floor(m/12),mo=m%12,pre=y+'-'+String(mo+1).padStart(2,'0'),ds=keys.filter(function(k){return k.indexOf(pre)===0});
      bars.push({label:MONC[mo]+(mo===0?' '+y:''),k:uni(ds,'k'),n:uni(ds,'n'),r:uni(ds,'r'),m:uni(ds,'m'),mon:false});
    }
    return bars;
  }
  days=lastDays(p);
  days.forEach(function(k){var r=S.hist[k]||{};var d=new Date(+k.slice(0,4),+k.slice(5,7)-1,+k.slice(8,10),12);
    bars.push({label:fmtDay(k),k:(r.k||[]).length,n:(r.n||[]).length,r:(r.r||[]).length,m:(r.m||[]).length,mon:d.getDay()===1})});
  return bars;
}
function chartSvg(bars,p,w){
  var H=290,L=36,B=26,T0=12,R=6,inner=w-L-R,max=1;
  bars.forEach(function(b){max=Math.max(max,b.k+b.n+b.r+b.m)});
  var step=niceStep(max),top=Math.ceil(max/step)*step;
  function Y(v){return T0+(H-T0-B)*(1-v/top)}
  var slot=inner/bars.length,bw=Math.min(40,slot*0.7),g='';
  for(var v=0;v<=top;v+=step){g+='<line x1="'+L+'" x2="'+(w-R)+'" y1="'+Y(v)+'" y2="'+Y(v)+'" stroke="var(--line)" stroke-width="1"/><text x="'+(L-6)+'" y="'+(Y(v)+4)+'" text-anchor="end" font-size="12" fill="var(--mute)">'+v+'</text>'}
  var every=p===7?1:(p===30?5:(p===90?14:1));
  bars.forEach(function(b,i){
    var cx=L+(i+0.5)*slot,x=cx-bw/2,acc=0;
    if(p!=='all'&&(p===7||b.mon))g+='<line x1="'+cx+'" x2="'+cx+'" y1="'+T0+'" y2="'+(H-B)+'" stroke="var(--mute)" stroke-width="1" stroke-dasharray="3 3" opacity=".5"/>';
    [['k','var(--gray)'],['n','var(--pink)'],['r','var(--orange)'],['m','var(--green)']].forEach(function(s){
      var val=b[s[0]];if(!val)return;
      var y1=Y(acc),y2=Y(acc+val),hh=Math.max(1,y1-y2);
      g+='<rect x="'+x.toFixed(1)+'" y="'+y2.toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+hh.toFixed(1)+'" rx="'+Math.min(5,bw/4).toFixed(1)+'" fill="'+s[1]+'"/>';
      if(hh>=15&&bw>=20)g+='<text x="'+cx.toFixed(1)+'" y="'+(y2+hh/2+4).toFixed(1)+'" text-anchor="middle" font-size="12" fill="#fff">'+val+'</text>';
      acc+=val;
    });
    if(i%every===0||(p==='all'&&i%2===0&&bars.length>6))g+='<text x="'+cx.toFixed(1)+'" y="'+(H-8)+'" text-anchor="middle" font-size="12" fill="var(--ink)">'+b.label+'</text>';
  });
  return '<svg viewBox="0 0 '+w+' '+H+'" role="img" aria-label="График">'+g+'</svg>';
}
function renderStatsPage0(){
  var el=$('#pgStats'),r=rec(),st=streaks(),n=r.n.length;
  var allDays=Object.keys(S.hist),per=statPeriod==='all'?allDays:lastDays(statPeriod);
  var pl=statPeriod==='all'?'Всё время':(statPeriod+' дней');
  var w=Math.max(300,Math.min(500,(el.clientWidth||360)-60));
  var learnedWords=countStatus(W,'l'),learning=countStatus(W,'p'),mastered=Object.keys(S.mastered).filter(function(id){return byId[id]&&byId[id].t==='w'}).length;
  var h='<div class="bar"><h1>Прогресс</h1></div>';
  h+='<div class="panelc" style="margin-top:4px">'+weekHtml()+
    '<div class="two"><div class="mini"><div class="a">Вы учите слова</div><div class="b"><b>'+st.cur+'</b> '+plural(st.cur,'день','дня','дней')+' подряд</div></div><div class="mini"><div class="a">Рекорд</div><div class="b"><b>'+st.best+'</b> '+plural(st.best,'день','дня','дней')+' подряд</div></div></div>'+
    '<div class="ring">'+ringSvg(n,S.goal)+'<div><div class="t1">Выучено сегодня</div><div class="t2">'+n+'<small>/'+S.goal+'</small> <button class="ed" data-st="goal" aria-label="Изменить цель"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.500 3.500a2.100 2.100 0 013 3L7 19l-4 1 1-4z"/></svg></button></div></div></div></div>';
  h+='<div class="panelc"><h3>Сегодня</h3>'+
    '<div class="trow"><span>Слов изучено (просмотрено)</span><b>'+r.s.length+'</b></div>'+
    '<div class="trow"><span>Слов повторено</span><b>'+r.r.length+'</b></div>'+
    '<div class="trow"><span>Выучено новых слов</span><b>'+r.n.length+'</b></div>'+
    '<div class="trow"><span>Уже известных слов</span><b>'+r.k.length+'</b></div>'+
    '<div class="trow"><span>Фраз и идиом изучено / выучено</span><b>'+r.ps.length+' / '+r.pl.length+'</b></div>'+
    '<div class="trow"><span>Ответов за день</span><b>'+(r.c||0)+'</b></div></div>';
  var lab={7:'7 дней',30:'30 дней',90:'90 дней','all':'Всё время'};
  h+='<div class="panelc"><div class="seg4">'+[7,30,90,'all'].map(function(p){return '<button data-st="p'+p+'" class="'+(statPeriod===p?'on':'')+'">'+lab[p]+'</button>'}).join('')+'</div>'+
    '<div class="chartbox">'+chartSvg(buildBars(statPeriod),statPeriod,w)+'</div>'+
    '<div class="cur">Изучается сейчас: '+learning+' '+plural(learning,'новое слово','новых слова','новых слов')+'</div>'+
    '<div class="legend"><div class="lrow h"><span class="n">Всего</span><span class="n">'+(statPeriod==='all'?'Всё время':pl)+'</span><span></span><span></span></div>'+
    [['n','Выучено новых слов','var(--pink)'],['r','Повторено (уникальных)','var(--orange)'],['m','Полностью выучено','var(--green)'],['k','Уже известные','var(--gray)']].map(function(x){
      return '<div class="lrow"><span class="n">'+uni(allDays,x[0])+'</span><span class="n">'+uni(per,x[0])+'</span><i style="background:'+x[2]+'"></i><span>'+x[1]+'</span></div>';
    }).join('')+'</div>';
  if(statPeriod!=='all'){
    var act=per.filter(function(k){var x=S.hist[k];return x&&(x.c||0)>0}).length,gm=per.filter(goalMet).length;
    h+='<div class="note">Дней с занятиями: '+act+' из '+per.length+' · цель выполнена: '+gm+' '+plural(gm,'день','дня','дней')+'</div>';
  }
  h+='<div class="note">Столбики показывают разные категории: слово может попасть и в «выучено», и в «повторено». «Полностью выучено»: слово прошло все 5 повторов (в дни 1, 3, 7, 14 и 20 от первого появления) или получило 3 свайпа влево подряд.</div></div>';
  var pS=uni(per,'ps'),pL=uni(per,'pl'),pR=uni(per,'pr');
  h+='<div class="panelc"><h3>Фразы и идиомы</h3>'+
    '<div class="trow"><span>Изучено (уникальных)</span><b>'+uni(allDays,'ps')+' · '+pl+': '+pS+'</b></div>'+
    '<div class="trow"><span>Выучено</span><b>'+uni(allDays,'pl')+' · '+pl+': '+pL+'</b></div>'+
    '<div class="trow"><span>Повторено</span><b>'+uni(allDays,'pr')+' · '+pl+': '+pR+'</b></div>'+
    '<div class="trow"><span>Выучено сейчас</span><b>'+countStatus(P.concat(I),'l')+' из '+(P.length+I.length)+'</b></div></div>';
  var pct=W.length?Math.round(learnedWords/W.length*1000)/10:0;
  h+='<div class="panelc"><h3>Oxford 3000</h3><div class="trow"><span>Выучено или известно</span><b>'+learnedWords+' из '+W.length+' ('+pct+'%)</b></div><div class="pbar"><i style="width:'+Math.min(100,pct)+'%"></i></div>'+
    '<div class="trow"><span>Полностью выучено</span><b>'+mastered+'</b></div>'+
    '<div class="trow"><span>Дней с занятиями за всё время</span><b>'+allDays.filter(function(k){return (S.hist[k].c||0)>0}).length+'</b></div>'+
    '<div class="trow"><span>Всего ответов</span><b>'+esc(S.total||0)+'</b></div>'+
    '<div class="trow"><span>Последнее занятие</span><b>'+(S.lastStudy?fmtDay(dayKey(new Date(S.lastStudy))):'—')+'</b></div></div>';
  el.innerHTML=h;
}
$('#pgStats').addEventListener('click',function(e){
  var b=e.target.closest('[data-st]');if(!b)return;var a=b.getAttribute('data-st');
  if(a==='goal'){openGoalEdit();return}
  if(a.charAt(0)==='p'){var v=a.slice(1);statPeriod=v==='all'?'all':+v;renderStatsPage()}
});

/* ---------- menu page ---------- */
function renderMenu(){
  var el=$('#pgMenu');
  var h='<div class="bar"><h1>Меню</h1></div><div class="panelc" style="margin-top:4px"><button class="btn" data-m="openstats">Прогресс</button></div>';
  h+='<div class="panelc" style="margin-top:4px"><h3>Оформление</h3><div class="note">Цвета приложения. Выбери то, что не режет глаза.</div><div class="chips one sws">';
  var curT=null;
  THEMES.forEach(function(t){
    var on=(S.theme||'')===t.id;if(on)curT=t;
    h+='<button class="sw'+(on?' on':'')+'" data-m="theme" data-id="'+t.id+'" aria-label="'+t.name+'" style="background:'+t.bg+'"><i style="background:'+t.acc+'"></i></button>';
  });
  h+='</div><div class="note" id="thName">Тема: '+(curT?curT.name:'по умолчанию')+'</div></div>';
  h+='<div class="panelc"><h3>Голос озвучки</h3><div class="note">Выбери голос и нажми ▶, чтобы послушать. Выбор действует для слов, примеров и фраз. Нужен интернет; если файла нет или связи нет, читает голос устройства.</div>';
  AUDIO_VOICES.forEach(function(v){
    var on=(S.avoice||'aria')===v.id;
    h+='<div class="vrow"><div class="vn"><b>'+v.name+'</b><span>'+v.desc+'</span></div><button class="vp" data-m="avplay" data-id="'+v.id+'" aria-label="Прослушать">'+PLAY+'</button><button class="vs'+(on?' on':'')+'" data-m="avpick" data-id="'+v.id+'">'+(on?'Выбран':'Выбрать')+'</button></div>';
  });
  h+='</div>';
  h+='<div class="panelc"><h3>Режим</h3><div class="seg"><button data-m="mnew" class="'+(S.mode==='new'?'on':'')+'">Новые слова</button><button data-m="mrev" class="'+(S.mode==='review'?'on':'')+'">Повторение</button></div>'+
    '<div class="mrow" style="margin-top:8px"><span>Слов в подборке на день</span><div class="step"><button data-m="wm">−</button><input class="ninp" type="number" inputmode="numeric" min="5" max="500" step="1" value="'+S.dailyCount+'" data-m="wset" aria-label="Слов в подборке на день"><button data-m="wp">+</button></div></div>'+
    '<div class="mrow"><span>Фраз в подборке на день</span><div class="step"><button data-m="pm">−</button><b>'+S.phrasesPerDay+'</b><button data-m="pp">+</button></div></div>'+
    '<div class="mrow"><span>Идиом в подборке на день</span><div class="step"><button data-m="im">−</button><b>'+S.idiomsPerDay+'</b><button data-m="ip">+</button></div></div>'+
    '<div class="mrow"><span>Карточек со знаком «?» (на слух)</span><div class="step"><button data-m="am">−</button><b>'+S.audioPerDay+'</b><button data-m="ap">+</button></div></div>'+
    '<div class="note">Подборка меняется со следующего дня. Слов от 5 (число можно ввести вручную), фраз от 0 до 20, идиом от 0 до 10. Карточки со знаком «?» приходят «на слух»: сначала только звук. Их число от 0 до 20 (по умолчанию 3), меняется сразу.</div></div>';
  h+='<div class="note" style="margin:10px 4px 6px">Прогресс хранится только в этом браузере и на этом устройстве. Если очистить данные сайта или открыть приложение в другом браузере, он пропадёт. Раз в несколько дней делай «Резервную копию прогресса».</div>';
  h+='<div class="panelc"><h3>Данные</h3><button class="btn" data-m="backup">Резервная копия прогресса</button><button class="btn" data-m="words">Заменить список слов</button><button class="btn" data-m="report">О данных (проверка списков)</button><button class="btn" data-m="about">О программе</button><button class="btn dng" data-m="reset">Сбросить прогресс</button></div>';
  el.innerHTML=h;
  var swo=el.querySelector('.sw.on');if(swo){var swc=swo.parentElement;swc.scrollLeft+=swo.getBoundingClientRect().left-swc.getBoundingClientRect().left-(swc.clientWidth-swo.offsetWidth)/2}
}
$('#pgMenu').addEventListener('change',function(e){
  if(e.target.id==='vsel'&&e.target.value){S.voice=e.target.value;save();renderMenu();speak('Hello! How are you today?',null)}
});
$('#pgMenu').addEventListener('click',function(e){
  var b=e.target.closest('[data-m]');if(!b)return;var a=b.getAttribute('data-m'),tv=topVoices();
  if(a==='theme'){S.theme=b.getAttribute('data-id')||'';save();applyTheme();renderMenu();return}
  if(a==='avplay'){speak(PREVIEW,b,b.getAttribute('data-id'));return}
  if(a==='avpick'){S.avoice=b.getAttribute('data-id');save();renderMenu();speak(PREVIEW,null,S.avoice);return}
  if(a==='vplay'){speak('Hello! How are you today? This is how I sound.',b,tv[+b.getAttribute('data-i')])}
  else if(a==='vpick'){var v=tv[+b.getAttribute('data-i')];if(v){S.voice=v.voiceURI;save();renderMenu();speak('Hello! I will read your words.',null,v)}}
  else if(a==='vrefresh'){try{speechSynthesis.getVoices()}catch(_){}setTimeout(renderMenu,400);toast('Список обновлён')}
  else if(a==='mnew')setMode('new');
  else if(a==='mrev')setMode('review');
  else if(a==='wm'||a==='wp'){S.dailyCount=Math.max(5,Math.min(500,S.dailyCount+(a==='wp'?1:-1)));save();renderMenu()}
  else if(a==='pm'||a==='pp'){S.phrasesPerDay=Math.max(0,Math.min(20,S.phrasesPerDay+(a==='pp'?1:-1)));save();renderMenu()}
  else if(a==='am'||a==='ap'){S.audioPerDay=Math.max(0,Math.min(20,S.audioPerDay+(a==='ap'?1:-1)));S.audio=shuffle(S.queue).slice(0,S.audioPerDay);save();renderMenu()}
  else if(a==='im'||a==='ip'){S.idiomsPerDay=Math.max(0,Math.min(10,S.idiomsPerDay+(a==='ip'?1:-1)));save();renderMenu()}
  else if(a==='openstats')showTab('stats');else if(a==='backup')openBackup();
  else if(a==='words')openWords();
  else if(a==='report')openReport();
  else if(a==='about')openAbout();
  else if(a==='reset'){openSheet('<h3>Сбросить прогресс?</h3><p class="sub">Будут удалены выученные слова, фразы и вся статистика. Это нельзя отменить. Сначала можно сделать резервную копию.</p><button class="btn dng" data-s="reset">Сбросить</button><button class="btn" data-s="close">Отмена</button>',true)}
});


document.addEventListener('change',function(e){
  var el=e.target;
  if(!el||!el.matches||!el.matches('input[data-m="wset"]'))return;
  var v=parseInt(el.value,10);
  if(isNaN(v)||v<5){v=5;toast('Минимум 5 слов')}
  if(v>500){v=500;toast('Максимум 500 слов')}
  S.dailyCount=v;save();renderMenu();
});
document.addEventListener('keydown',function(e){
  if(e.key==='Enter'&&e.target&&e.target.matches&&e.target.matches('input[data-m="wset"]'))e.target.blur();
});
/* ---------- init ---------- */
loadData();loadState();applyTheme();ensureDay();render();
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){navigator.serviceWorker.register('sw.js').catch(function(){})}
document.addEventListener('visibilitychange',function(){
  if(document.visibilityState==='visible'){var t=dayKey();if(S.day!==t){ensureDay();render();if(currentTab==='stats')renderStatsPage()}}else save();
});

/* ---------- говорить ---------- */
var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
function audioMode(m){try{if(navigator.audioSession)navigator.audioSession.type=m}catch(e){}}
function micErr(e){
  var c=e&&e.error;
  if(c==='not-allowed'||c==='service-not-allowed')toast('Нет доступа к микрофону. В браузере Telegram он обычно закрыт: открой приложение в Safari (⋯ → Открыть в Safari). В Safari: Настройки → Safari → Микрофон → Разрешить');
  else if(c==='no-speech')toast('Не услышал речь. Говори сразу после нажатия и ближе к микрофону');
  else if(c==='audio-capture')toast('Микрофон занят другим звуком или приложением. Нажми ещё раз');
  else if(c==='network')toast('Распознаванию речи нужен интернет. Проверь связь');
  else if(c&&c!=='aborted')toast('Ошибка микрофона: '+c);
}
var SPT={w:'Слова',i:'Идиомы',p:'Фразы',s:'Предложения'};
var MICSVG='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 14a3.5 3.5 0 003.5-3.5v-5a3.5 3.5 0 00-7 0v5A3.5 3.5 0 0012 14zm6-3.5a1 1 0 00-2 0 4 4 0 01-8 0 1 1 0 00-2 0 6 6 0 005 5.9V19H8.500a1 1 0 000 2h7a1 1 0 000-2H13v-2.600a6 6 0 005-5.900z"/></svg>';
var sp={mode:'set',q:[],cur:null,n0:0,rec:null,on:false,t30:null,tdel:null,tfb:null,alts:[],res:null,ent:null};
function spCfg(){var c=S.spc||(S.spc={w:5,i:2,p:2,s:3});['w','i','p','s'].forEach(function(k){var v=parseInt(c[k],10);c[k]=isNaN(v)?0:Math.max(0,Math.min(30,v))});return c}
function spRnd(a,n){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),x=a[i];a[i]=a[j];a[j]=x}return a.slice(0,n)}
function spPool(t){
  if(t==='w')return W.map(function(x){return {t:'w',k:String(x.w).split(',')[0].replace(/\(.*?\)/g,'').trim(),ipa:x.ipa,ru:x.ru}}).filter(function(x){return x.k});
  if(t==='i')return I.map(function(x){return {t:'i',k:x.en,ipa:x.ipa,ru:x.ru}});
  if(t==='p')return P.map(function(x){return {t:'p',k:x.en,ipa:x.ipa,ru:x.ru}});
  var a=[];W.forEach(function(x){(x.ex||[]).slice(0,1).forEach(function(e){a.push({t:'s',k:e[0],ipa:EXIPA[e[0]]||'',ru:e[1]||''})})});return a;
}
function spStart0(){
  var c=spCfg(),q=[];['w','i','p','s'].forEach(function(t){q=q.concat(spRnd(spPool(t),c[t]))});
  if(!q.length){toast('Выбери хотя бы одно задание');return}
  sp.q=spRnd(q,q.length);sp.n0=sp.q.length;sp.cur=sp.q[0];sp.res=null;sp.ent=null;sp.mode='run';sp.hist=[];sp.xc=false;save();renderSpeak();
}
var CON={"i'm":"i am","you're":"you are","he's":"he is","she's":"she is","it's":"it is","we're":"we are","they're":"they are","i've":"i have","i'll":"i will","i'd":"i would","don't":"do not","doesn't":"does not","didn't":"did not","can't":"can not","cannot":"can not","won't":"will not","isn't":"is not","aren't":"are not","wasn't":"was not","weren't":"were not","haven't":"have not","hasn't":"has not","let's":"let us","that's":"that is","there's":"there is","what's":"what is","couldn't":"could not","wouldn't":"would not","shouldn't":"should not","gonna":"going to","wanna":"want to"};
function spNorm(t){t=String(t).toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9'\s-]/g,' ').replace(/-/g,' ');return t.split(/\s+/).filter(Boolean).map(function(w){return CON[w]||w}).join(' ').split(' ').filter(Boolean)}
function spLev(a,b){var m=a.length,n=b.length,d=[],i,j;for(i=0;i<=m;i++){d[i]=[i]}for(j=1;j<=n;j++)d[0][j]=j;for(i=1;i<=m;i++)for(j=1;j<=n;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[m][n]}
function spHits(a,b){var m=a.length,n=b.length,d=[],i,j,hit=[];for(i=0;i<=m;i++){d[i]=[];for(j=0;j<=n;j++)d[i][j]=0}
  for(i=1;i<=m;i++)for(j=1;j<=n;j++)d[i][j]=a[i-1]===b[j-1]?d[i-1][j-1]+1:Math.max(d[i-1][j],d[i][j-1]);
  i=m;j=n;while(i>0&&j>0){if(a[i-1]===b[j-1]){hit[i-1]=1;i--;j--}else if(d[i-1][j]>=d[i][j-1])i--;else j--}return hit}
function spScore(exp,alts){
  var a=spNorm(exp),best=null;
  alts.forEach(function(al){
    var txt=al.t,b=spNorm(txt),hit=spHits(a,b),k=0;
    if(a.length===1&&!hit[0]&&a[0].length>=4&&b.some(function(w){return spLev(a[0],w)<=1}))k=.7;
    else hit.forEach(function(x){if(x)k++;});
    var r=k>=1&&a.length===1?(hit[0]?1:k):k/a.length;
    if(k===.7)r=.7;
    var cand={r:r,hit:hit,txt:txt,c:al.c,extra:Math.max(0,b.length-k),a:a};
    if(!best||cand.r>best.r||(cand.r===best.r&&cand.c>best.c))best=cand;
  });
  if(!best)return {s:1,r:0,hit:[],txt:'',a:a};
  var s;if(best.r>=.999)s=((best.c>0&&best.c<.75)||best.extra>Math.max(1,a.length*.5))?4:5;else if(best.r>=.66)s=3;else if(best.r>=.34)s=2;else s=1;
  if(!best.txt.trim())s=1;best.s=s;return best;
}
function spRecord(score){spPrune();var d=dayKey();if(!S.sp[d])S.sp[d]=[];var e={t:sp.cur.t,k:sp.cur.k,s:score};S.sp[d].push(e);save();return e}
function spPaint(){
  var b=$('#spMic'),st=$('#spSt');if(!b)return;
  b.classList.toggle('on',sp.on);b.classList.toggle('pend',!!sp.tdel);
  if(st)st.textContent=sp.tdel?'Включаю микрофон…':(sp.on?'Слушаю… нажми ещё раз, когда закончишь':(sp.res?'Нажми, чтобы попробовать ещё раз':'Нажми и говори'));
}
function spMicToggle(){
  if(!SR){toast('Здесь нет распознавания речи. Открой в Safari или Chrome');return}
  if(sp.on||sp.tdel){spStop();return}
  try{stopAudio()}catch(x){}sp.res=null;sp.tdel=setTimeout(function(){sp.tdel=null;spPaint()},500);spStart1();
}
function spStart1(){
  audioMode('play-and-record');var r=new SR();r.lang='en-US';r.interimResults=true;r.continuous=true;r.maxAlternatives=5;
  sp.alts=[];sp.tmp='';sp.merr=0;sp.rec=r;
  r.onresult=function(e){for(var i=e.resultIndex;i<e.results.length;i++){if(e.results[i].isFinal){var a=[];for(var j=0;j<e.results[i].length;j++)a.push({t:e.results[i][j].transcript,c:e.results[i][j].confidence||0});sp.alts.push(a)}}var ls=e.results[e.results.length-1];sp.tmp=(ls&&!ls.isFinal)?ls[0].transcript:''};
  r.onerror=function(e){sp.merr=1;micErr(e)};
  r.onend=function(){spEnded(r)};
  try{r.start();sp.on=true}catch(x){sp.on=false;sp.rec=null;toast('Микрофон не запустился')}
  clearTimeout(sp.t30);sp.t30=setTimeout(function(){toast('Микрофон выключен: прошло 30 секунд');spStop()},30000);
  spPaint();
}
function spStop(){
  clearTimeout(sp.t30);clearTimeout(sp.tdel);var wasPending=!!sp.tdel;sp.tdel=null;sp.on=false;
  if(sp.rec){try{sp.rec.stop()}catch(x){}clearTimeout(sp.tfb);var r=sp.rec;sp.tfb=setTimeout(function(){if(sp.rec===r)spEnded(r)},2500)}
  spPaint();
}
function spAbort(){
  clearTimeout(sp.t30);clearTimeout(sp.tdel);clearTimeout(sp.tfb);sp.tdel=null;sp.on=false;
  var r=sp.rec;sp.rec=null;if(r){r.onend=null;r.onresult=null;r.onerror=null;try{r.abort()}catch(x){}}
  spPaint();
}
function spEnded(r){
  if(sp.rec!==r)return;clearTimeout(sp.tfb);clearTimeout(sp.t30);sp.rec=null;sp.on=false;audioMode('playback');
  if(!sp.cur)return;
  var alts=[];if(sp.alts.length){for(var j=0;j<5;j++){var t='',c=0,n=0;sp.alts.forEach(function(a){var x=a[j]||a[0];t+=(t?' ':'')+x.t;c+=x.c;n++});alts.push({t:t,c:n?c/n:0})}sp.alts.forEach(function(a){a.forEach(function(x){alts.push({t:x.t,c:x.c})})});if(sp.tmp)alts.push({t:sp.tmp,c:0})}
  if(!alts.length&&sp.tmp)alts=[{t:sp.tmp,c:0}];var res=spScore(sp.cur.k,alts);sp.res=res;sp.ent=spRecord(res.s);renderSpeak();
}
var SPL={5:'Отлично, всё понятно',4:'Хорошо, понятно',3:'Понятно частично',2:'Много неверных слов',1:'Не разобрал'};
function spResHtml(){
  var r=sp.res;if(!r)return '';
  var ws=sp.cur.k.split(/\s+/),a=r.a,h='';
  var words=a.length===ws.length?ws:a;
  words.forEach(function(w,i){h+='<span class="'+(r.hit[i]?'ok':'no')+'">'+esc(w)+'</span> '});
  return '<div class="spres"><div class="spsc s'+r.s+'">'+r.s+'<small>/5</small></div><div class="spsl">'+SPL[r.s]+'</div><div class="spw">'+h+'</div><div class="sph"><b>UpYourEnglish:</b> '+(r.txt?'я услышал «'+esc(r.txt)+'»':'я ничего не услышал, попробуй ещё раз')+'</div>'+(sp.cur.ipa?'<div class="ipa">'+esc(ipaTxt(sp.cur.ipa))+'</div>':'')+'</div>';
}
function spAct(ok){
  spAbort();if(!sp.cur)return;
  var made=!sp.ent,e=sp.ent||spRecord(null);
  (sp.hist||(sp.hist=[])).push({q:sp.q.slice(),res:sp.res,e:e,made:made,d:dayKey()});
  e.sw=ok?1:0;
  if(!ok)sp.q.push(sp.cur);sp.q.shift();sp.cur=sp.q[0]||null;sp.res=null;sp.ent=null;
  if(!sp.cur)sp.mode='end';save();renderSpeak();
}
function spUndo(){
  var h=(sp.hist||[]).pop();if(!h)return;spAbort();
  var d=S.sp[h.d]||[];
  if(h.made){var k=d.lastIndexOf(h.e);if(k>-1)d.splice(k,1)}else delete h.e.sw;
  sp.q=h.q;sp.cur=sp.q[0]||null;sp.res=h.res;sp.ent=h.made?null:h.e;sp.mode='run';sp.xc=false;save();renderSpeak();
}
function renderSpeak(){
  var el=$('#pgSpeak'),c=spCfg(),h='<div class="bar"><h1>Говорить</h1></div>'+dgTabs();
  if(sp.tab==='listen'){el.innerHTML=h+lsHtml();return}
  if(sp.tab==='chat'){el.innerHTML=h+dgHtml();dgPaint();return}
  if(sp.mode==='run'&&sp.cur){
    var t=sp.cur.k;
    h+='<div class="spcard" id="spCard"><div class="sptop"><button class="xp" data-sp="exit" aria-label="Выйти">'+XSVG+'</button><span class="cnt">Осталось: '+sp.q.length+'</span><span style="flex:1"></span><button class="xp" data-sp="undo" aria-label="Отменить последнее"'+((sp.hist&&sp.hist.length)?'':' disabled')+'>'+UNDOSVG+'</button><button class="xp" data-sp="ref" aria-label="Послушать эталон">'+PLAY+'</button></div>'+
      (sp.xc?'<div class="spxc">Выйти из заданий? Осталось: '+sp.q.length+'. Что уже сделано, сохранится.<div class="spzs"><button class="spz r" data-sp="xyes">Выйти</button><button class="spz g" data-sp="xno">Остаться</button></div></div>':'')+
      '<div class="sptext'+(t.length>22?' sm':'')+'">'+esc(t)+'</div>'+
      (sp.res?spResHtml():'')+
      '<div class="spmicw"><button class="spmic" id="spMic" data-sp="mic" aria-label="Микрофон">'+MICSVG+'</button><div class="spst" id="spSt"></div></div>'+
      '<div class="spzs"><button class="spz r" data-sp="no">Повторить позже</button><button class="spz g" data-sp="yes">Запомнил</button></div></div>'+
      '<div class="note" style="text-align:center;margin-top:10px">Можно свайпнуть карточку: вправо запомнил, влево повторить позже. Микрофон включается и выключается только твоим нажатием (самовыключение через 30 секунд).</div>';
    el.innerHTML=h;spPaint();return;
  }
  if(sp.mode==='end'){
    var d=S.sp[dayKey()]||[],sc=d.filter(function(x){return x.s});
    h+='<div class="panelc" style="margin-top:8px"><h3>Готово</h3><div class="note">Заданий выполнено: '+sp.n0+'. Средний балл за сегодня: '+(sc.length?(sc.reduce(function(a,x){return a+x.s},0)/sc.length).toFixed(1):'—')+'. Подробности в «Меню → Прогресс».</div><button class="btn" data-sp="again">Ещё раз</button></div>';
    el.innerHTML=h;return;
  }
  h+='<div class="panelc" style="margin-top:8px"><h3>Что говорим сегодня</h3><div class="note">Задания берутся случайно из всех словарей. Задай, сколько чего нужно (от 0 до 30).</div>';
  ['w','i','p','s'].forEach(function(k){h+='<div class="mrow"><span>'+SPT[k]+'</span><div class="step"><button data-sp="m-'+k+'">−</button><b>'+c[k]+'</b><button data-sp="p-'+k+'">+</button></div></div>'});
  h+='<button class="btn" data-sp="go">Начать</button>';
  if(!SR)h+='<div class="note">В этом браузере нет распознавания речи. Открой приложение в Safari (iPhone) или Chrome. Во встроенном браузере Telegram микрофон обычно не работает.</div>';
  h+='</div>';el.innerHTML=h;
}
$('#pgSpeak').addEventListener('click',function(e){
  var b=e.target.closest('[data-sp]');if(!b)return;var a=b.getAttribute('data-sp'),c=spCfg();
  if(a==='mic')spMicToggle();
  else if(a==='ref'&&sp.cur)speak(sp.cur.k,b);
  else if(a==='yes')spAct(true);else if(a==='no')spAct(false);
  else if(a==='undo')spUndo();
  else if(a==='exit'){sp.xc=true;renderSpeak()}
  else if(a==='xno'){sp.xc=false;renderSpeak()}
  else if(a==='xyes'){spAbort();sp.xc=false;sp.q=[];sp.cur=null;sp.res=null;sp.ent=null;sp.hist=[];sp.mode='set';save();renderSpeak()}
  else if(a==='go')spStart0();
  else if(a==='again'){sp.mode='set';renderSpeak()}
  else if(a.charAt(1)==='-'){var k=a.charAt(2),d=a.charAt(0)==='m'?-1:1;c[k]=Math.max(0,Math.min(30,c[k]+d));save();renderSpeak()}
});
(function(){var el=$('#pgSpeak'),x0=null,dx=0;
  el.addEventListener('pointerdown',function(e){var c=e.target.closest('#spCard');if(!c||e.target.closest('button'))return;x0=e.clientX;dx=0});
  el.addEventListener('pointermove',function(e){if(x0===null)return;dx=e.clientX-x0;var c=$('#spCard');if(c)c.style.transform='translateX('+dx+'px) rotate('+dx/40+'deg)'});
  function up(){if(x0===null)return;var c=$('#spCard');x0=null;if(Math.abs(dx)>90)spAct(dx>0);else if(c)c.style.transform='';dx=0}
  el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
})();
document.addEventListener('visibilitychange',function(){if(document.hidden)spAbort()});
window.addEventListener('pagehide',spAbort);
/* статистика речи (внутри «Прогресс») */
function weekStartKey(){var t=new Date(),wd=(t.getDay()+6)%7;t.setDate(t.getDate()-wd);return dayKey(t)}
function spPrune(){var m=weekStartKey(),ch=false;Object.keys(S.sp||{}).forEach(function(k){if(k<m){delete S.sp[k];ch=true}});if(ch)save()}
function spAvgOf(a){var s=0,n=0;a.forEach(function(x){if(x.s){s+=x.s;n++}});return n?s/n:0}
function spStatsHtml(){
  spPrune();var d0=S.sp||{},days=Object.keys(d0).sort().reverse(),h='<div class="panelc"><h3>Говорить</h3>';
  if(!days.length)return h+'<div class="note">Пока пусто. Задания из раздела «Говорить» появятся здесь.</div></div>';
  var all=[];days.forEach(function(d){all=all.concat(d0[d])});
  h+='<div class="note">За эту неделю (пн–вс): '+all.filter(function(x){return x.s}).length+' оценок, средний балл '+spAvgOf(all).toFixed(1)+'. Нажми на день, чтобы увидеть слова. Каждый понедельник статистика обнуляется, вернуть её нельзя.</div>';
  days.slice(0,14).forEach(function(d){
    var a=d0[d],line=[];
    ['w','i','p','s'].forEach(function(t){var x=a.filter(function(z){return z.t===t});if(x.length)line.push(SPT[t]+' '+spAvgOf(x).toFixed(1)+' ('+x.length+')')});
    var srt=a.filter(function(x){return x.s}).sort(function(p,q){return q.s-p.s});
    h+='<div class="spd" data-sp="day"><b>'+esc(d.slice(8)+'.'+d.slice(5,7)+'.'+d.slice(0,4))+'</b>'+line.join(' · ')+'</div><div hidden>';
    srt.forEach(function(x){h+='<div class="spi"><span>'+esc(x.k)+'</span><b class="s'+esc(x.s)+'">'+esc(x.s)+'</b></div>'});
    h+='</div>';
  });
  return h+'</div>';
}
function renderStatsPage(){
  renderStatsPage0();var el=$('#pgStats');
  el.insertAdjacentHTML('afterbegin','<button class="btn" data-sp="back" style="margin:4px 0 8px">← Меню</button>');
  el.insertAdjacentHTML('beforeend',spStatsHtml());
}
$('#pgStats').addEventListener('click',function(e){
  var b=e.target.closest('[data-sp]');if(!b)return;var a=b.getAttribute('data-sp');
  if(a==='back')showTab('menu');
  else if(a==='day'){var n=b.nextElementSibling;if(n)n.hidden=!n.hidden}
});


/* ---------- правила ---------- */
var RULES={groups:[]};try{RULES=JSON.parse(document.getElementById('rules-data').textContent)}catch(e){}
var RULES_N=RULES.groups.reduce(function(a,g){return a+g.topics.length},0);
var RT={};
function rBest(id){var v=S.rb&&S.rb[id];return v==null?'':' · тест: '+v+' из 5'}
function rTopic(id){var r=null;RULES.groups.forEach(function(g){g.topics.forEach(function(t){if(t.id===id)r=t})});return r}
function rTestHtml(T){
  var h='<div class="lsec"><h4>Тест по теме</h4><div class="rsum">Правильно: 0 из '+T.test.length+'</div>';
  T.test.forEach(function(q,qi){
    h+='<div class="rq"><div class="rqh"><u>'+(qi+1)+'.</u>'+esc(q.q)+'</div><div class="rgrid">'+q.o.map(function(o,oi){return '<button class="ro" data-rq="'+T.id+':'+qi+':'+oi+'">'+esc(o)+'</button>'}).join('')+'</div><div class="rx" hidden></div></div>';
  });
  return h+'<button class="btn" data-rq="'+T.id+':retry" hidden>Пройти заново</button></div>';
}
function rTopicHtml(T,i){
  var h='<details class="ln"><summary><span class="lnb">'+(i+1)+'</span><span class="lnt"><b>'+esc(T.title)+'</b><i data-rbest="'+T.id+'">'+esc(T.level)+esc(rBest(T.id))+'</i></span></summary>';
  T.blocks.forEach(function(b){
    if(b.k==='goto')h+='<div class="lsec"><button class="btn" data-d="'+b.sec+'">'+esc(b.label)+'</button></div>';
    else if(b.k==='tenses')h+='<div class="lsec"><h4>'+esc(b.h)+'</h4>'+cheatTable()+'</div>';
    else h+=lBlock(b);
  });
  h+=rTestHtml(T);
  if(T.faq&&T.faq.length)h+=lBlock({h:'Частые вопросы',k:'text',lines:T.faq});
  return h+'</details>';
}
function rulesHtml(){
  var h='<p class="note">Правила с примерами и мини-тестом в конце каждой темы. Нажми на тему, чтобы открыть, а на английское предложение, чтобы его услышать.</p>';
  RULES.groups.forEach(function(g){
    h+='<div class="dcat">'+esc(g.title)+'</div>';
    g.topics.forEach(function(t,i){h+='<div class="panelc dtn">'+rTopicHtml(t,i)+'</div>'});
  });
  return h;
}
$('#pgDict').addEventListener('click',function(e){
  var b=e.target.closest('[data-rq]');if(!b)return;
  var p=b.getAttribute('data-rq').split(':'),id=p[0],T=rTopic(id);if(!T)return;
  var root=b.closest('.lsec'),sum=root.querySelector('.rsum');
  if(p[1]==='retry'){
    RT[id]={};
    Array.prototype.forEach.call(root.querySelectorAll('.ro'),function(x){x.disabled=false;x.className='ro'});
    Array.prototype.forEach.call(root.querySelectorAll('.rx'),function(x){x.hidden=true});
    b.hidden=true;sum.textContent='Правильно: 0 из '+T.test.length;return;
  }
  var qi=+p[1],oi=+p[2],st=RT[id]||(RT[id]={});if(st[qi]!=null)return;st[qi]=oi;
  var q=T.test[qi],card=b.closest('.rq'),ok=oi===q.a;
  Array.prototype.forEach.call(card.querySelectorAll('.ro'),function(x,k){x.disabled=true;if(k===q.a)x.classList.add('ok');else if(k===oi)x.classList.add('no')});
  var rx=card.querySelector('.rx');rx.hidden=false;rx.className='rx '+(ok?'g':'r');
  rx.textContent=(ok?'✓ Верно. ':'✗ Неверно. Правильный ответ: '+q.o[q.a]+'. ')+q.e;
  var right=0,done=0;T.test.forEach(function(x,k){if(st[k]!=null){done++;if(st[k]===x.a)right++}});
  sum.textContent='Правильно: '+right+' из '+T.test.length;
  if(done===T.test.length){
    root.querySelector('[data-rq$=":retry"]').hidden=false;
    if(!S.rb)S.rb={};if(S.rb[id]==null||right>S.rb[id])S.rb[id]=right;save();
    var bi=document.querySelector('[data-rbest="'+id+'"]');if(bi)bi.textContent=T.level+rBest(id);
  }
});


/* ---------- шпаргалка по временам ---------- */
var CHEAT=[["Present Simple", "V / V-s", "I work every day."], ["Present Continuous", "am/is/are + V-ing", "I am working now."], ["Present Perfect", "have/has + V3", "I have worked."], ["Present Perfect Continuous", "have/has been + V-ing", "I have been working."], ["Past Simple", "V2 (V-ed)", "I worked yesterday."], ["Past Continuous", "was/were + V-ing", "I was working at 5."], ["Past Perfect", "had + V3", "I had worked before he came."], ["Past Perfect Continuous", "had been + V-ing", "I had been working for an hour."], ["Future Simple", "will + V", "I will work tomorrow."], ["Future Continuous", "will be + V-ing", "I will be working at 5."], ["Future Perfect", "will have + V3", "I will have worked by 5."], ["Future Perfect Continuous", "will have been + V-ing", "I will have been working for 3 hours."]];
var cheatOpen=false;
function cheatTable(){
  var h='<div class="ctw"><table class="ctb"><tr><th>Время</th><th>Формула</th><th>Пример</th></tr>';
  CHEAT.forEach(function(r,i){h+='<tr><td class="g'+Math.floor(i/4)+'">'+esc(r[0])+'</td><td>'+esc(r[1])+'</td><td data-speak="'+esc(r[2])+'">'+esc(r[2])+'</td></tr>'});
  return h+'</table></div><div class="note">Цвет = группа: <b class="gcol g0">Present</b>, <b class="gcol g1">Past</b>, <b class="gcol g2">Future</b>. Для старта достаточно 5–6 самых частых времён.</div>';
}
function cheatHtml(){return '<button class="btn cheatb'+(cheatOpen?' on':'')+'" data-ch="1">Шпаргалка: времена</button>'+(cheatOpen?'<div class="panelc">'+cheatTable()+'</div>':'')}
$('#pgDict').addEventListener('click',function(e){var b=e.target.closest('[data-ch]');if(!b)return;cheatOpen=!cheatOpen;renderDict()});


/* ---------- диалог с собеседником (Groq, ключ пользователя) ---------- */
sp.tab='tasks';
var DGS={free:['Свободный','Friendly small talk. Ask about their day, hobbies and plans.'],cafe:['Кафе','You are a barista in a café and the learner is a customer ordering.'],air:['Аэропорт','You are an airport check-in agent and the learner is a passenger.'],job:['Собеседование','You are an interviewer for a junior job and the learner is the candidate.'],meet:['Знакомство','You just met the learner at a party; make small talk.'],shop:['Магазин','You are a shop assistant and the learner is a customer.'],hobby:['Хобби','Casual small talk about hobbies and free time. Ask what the learner likes to do and why. Keep the topic very basic and everyday.'],day:['Мой день','Casual small talk about the learner\'s daily routine: morning, work or study, evening. Keep the topic very basic and everyday.'],family:['Семья и друзья','Casual small talk about family and friends: who they are, what they like to do together. Keep the topic very basic and everyday.'],food:['Еда','Casual small talk about food: favourite meals, cooking, what the learner eats during the day. Keep the topic very basic and everyday.'],weekend:['Выходные','Casual small talk about weekends and plans: what the learner did or will do on days off. Keep the topic very basic and everyday.']};
function dgGet(k){try{return localStorage.getItem(k)||''}catch(e){return ''}}
function dgSet(k,v){try{if(v)localStorage.setItem(k,v);else localStorage.removeItem(k)}catch(e){}}
var dg={m:[],busy:false,sc:'free',pers:dgGet('uye_pers')||'emma',auto:dgGet('uye_auto')!=='0',showKeys:false,lv:dgGet('uye_lv')||'A2',tts:dgGet('uye_tts')!=='0',rec:null,on:false,t30:null,tdel:null,tfb:null,txt:'',sum:'',err:''};
var DGT=[['ps','Present Simple'],['pc','Present Continuous'],['pas','Past Simple'],['pac','Past Continuous'],['pp','Present Perfect'],['fs','Future Simple (will / going to)'],['ppc','Present Perfect Continuous'],['pap','Past Perfect'],['papc','Past Perfect Continuous'],['fc','Future Continuous'],['fp','Future Perfect'],['fpc','Future Perfect Continuous'],['th','There is / There are']];
dg.mode=(function(v){return (v==='tenses'||v==='quiz')?v:'chat'})(dgGet('uye_dmode'));
dg.tn=(function(){var a=[];try{a=JSON.parse(dgGet('uye_tn')||'[]')}catch(e){}a=DGT.map(function(t){return t[0]}).filter(function(k){return Array.isArray(a)&&a.indexOf(k)>-1});return a.length?a:['ps']})();
dg.so=false;
var ISTOUCH=false;try{ISTOUCH=matchMedia('(pointer:coarse)').matches||/iPhone|iPad|Android/i.test(navigator.userAgent)}catch(e){}
dg.hide=dgGet('uye_hide')==='1';dg.live=dgGet('uye_live')==='1';dg.kb=ISTOUCH&&dgGet('uye_mic')!=='app';dg.rev={};
var DGA1=' LEVEL A1 RULES: use only the 500 most common English words and the simple present tense (to be, can, like, have, want). Every sentence has at most 8 words and one short idea. Ask only very easy concrete questions about name, food, family, home, daily routine, likes and dislikes. No idioms, phrasal verbs, slang, passive voice, past-tense or hypothetical questions, and no questions about opinions or plans.';
var PROV={groq:{n:'Groq',kk:'uye_k_groq',mk:'uye_m_groq',hint:'console.groq.com/keys'}};
var PERS={emma:{n:'Emma',d:'Британка: спокойно, медленно, простыми словами',v:'Kore',p:'You are Emma, a patient British English teacher in her thirties. Speak slowly and clearly with simple words. Use British vocabulary and spelling (flat, holiday, lovely).'},
 jake:{n:'Jake',d:'Американец: быстро, по-простому, со сленгом',v:'Puck',p:'You are Jake, a relaxed American in his twenties. Speak at a quick, casual pace with contractions, everyday slang and phrasal verbs, but stay understandable.'},
 mia:{n:'Mia',d:'Австралийка: расслабленно и дружелюбно',v:'Aoede',p:'You are Mia, a laid-back Australian. Be warm and easygoing and use a few Australian expressions (no worries, reckon, arvo) but not too many.'},
 oliver:{n:'Oliver',d:'Британец: вежливо и формально',v:'Charon',p:'You are Oliver, a polite and formal British professional. Use precise, courteous phrasing and slightly longer sentences within the learner level.'}};
function dgPm(p){var m=dgGet(PROV[p].mk);if(p==='groq'){var L=DGMODELS.groq;return (m&&L.indexOf(m)>-1)?m:L[0]}return m}
function dgPk(p){return dgGet(PROV[p].kk)}
function dgHave(){return Object.keys(PROV).filter(function(p){return !!dgPk(p)})}
function dgCur(){var c=dgGet('uye_prov'),h=dgHave();return (c&&h.indexOf(c)>-1)?c:(h[0]||'groq')}
function dgXhr(url,opt){return new Promise(function(res,rej){var x=new XMLHttpRequest();x.open((opt&&opt.method)||'GET',url);var h=(opt&&opt.headers)||{};Object.keys(h).forEach(function(k){x.setRequestHeader(k,h[k])});
  x.onload=function(){res({ok:x.status>=200&&x.status<300,status:x.status,json:function(){try{return Promise.resolve(JSON.parse(x.responseText))}catch(e){return Promise.reject(e)}}})};
  x.onerror=function(){rej(new TypeError('XHR: Load failed'))};x.send((opt&&opt.body)||null)})}
function dgCall(url,opt){return fetch(url,opt).catch(function(e){if(e&&e.name==='TypeError')return dgXhr(url,opt);throw e}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error((j&&j.error&&j.error.message)||('Ошибка '+r.status));return j},function(){throw new Error('Ошибка '+r.status)})})}
function dgGen(sys,contents,json,prov,tmp){
  prov=prov||dgCur();
  var msgs=[{role:'system',content:sys+' Never call any tools or functions: answer directly in text.'}].concat(contents.map(function(c){return {role:c.role==='model'?'assistant':'user',content:c.parts[0].text}}));
  var mdl=dgPm(prov);
  function ask(big,n){
    n=n||0;
    var body={model:mdl,messages:msgs,temperature:(tmp!=null?tmp:(dg.m.length?.7:1))};
    if(/gpt-oss/i.test(mdl)){body.max_completion_tokens=big?4000:1800;body.reasoning_effort='low'}
    else body.max_tokens=big?1400:700;
    if(/qwen3/i.test(mdl))body.reasoning_effort='none';
    return dgCall('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+dgPk(prov)},body:JSON.stringify(body)}).then(function(j){
      var ch=j&&j.choices&&j.choices[0],m=ch&&ch.message;
      var t=String((m&&m.content)||'').replace(/<think>[\s\S]*?<\/think>/g,'').trim();
      if(!t&&!big)return ask(true,n);
      if(!t)throw new Error('Пустой ответ модели '+mdl+' (finish_reason: '+((ch&&ch.finish_reason)||'нет')+')');
      return t;
    }).catch(function(e){
      if(n<2&&/tool choice|called a tool|tool_use|failed to call/i.test(String((e&&e.message)||e)))return ask(big,n+1);
      throw e;
    });
  }
  return ask(false,0);
}
function dgSys(){var c=DGS[dg.sc];return 'You are a friendly English conversation partner for a Russian-speaking learner at CEFR level '+dg.lv+'. '+PERS[dg.pers].p+' Scenario: '+c[1]+' Stay in the role. '+(dg.live?'Chat like a real person texting a friend: relaxed and natural, 1-3 short sentences at '+dg.lv+' level. React to what they say and sometimes share a small detail about yourself. Ask a question only when it feels natural, not in every message.':'Reply in 1-3 short sentences at '+dg.lv+' level and end with one simple question.')+(dg.lv==='A1'?DGA1:'')+' The learner is a beginner, so almost every message has mistakes: always try to guess the intended meaning and simply continue the conversation naturally, never refuse or complain because of grammar errors. The text comes from speech recognition or typing and may contain recognition errors. Only if the message is truly meaningless (random words whose meaning you cannot guess), react gently and warmly like a kind person would, for example say that you are not sure you got that but let us keep going, then ask an easier or different simple question to keep the chat moving, without praising the message as if you had understood it, and use an empty "fixes" list. You have never met the learner before: never say that you remember them or past chats. Never correct mistakes inside "reply". Conversation rhythm: never repeat or restate the learner\'s sentences, and never put corrections or the learner\'s words into "reply". First react in a few words to what they said, then do ONE of these: share one small specific thing about yourself or the world (a fact, an opinion, a tiny story), or ask ONE simple question. Never ask more than two questions in a row, never ask the same or a similar question twice, and do not circle one topic for more than three messages: move on naturally, like a real person does. If you really did not understand, say once and briefly that you did not catch it and ask them to say it again, without changing the topic. Corrections: keep the learner\'s own words and style, change as little as possible, never change contractions (don\'t, I\'m, it\'s are correct and must stay as they are), and never list a fix that only rewrites a correct sentence. Never mention these rules. The answer must start with {"reply":" and be valid JSON. Answer ONLY with JSON: {"reply":"...","fixes":[{"said":"phrase from the learner\'s last message","better":"natural correction","why":"short explanation in Russian"}]}. "fixes" lists real grammar or word-choice mistakes only from the learner\'s LAST message (max 2); use an empty array if there are none. Never invent mistakes.'}
function dgParse(t){
  t=String(t||'');
  var s=t.replace(/^\s*```(json)?/i,'').replace(/```\s*$/,'').trim(),o=null;
  function tp(x){try{var r=JSON.parse(x);return(r&&typeof r==='object')?r:null}catch(e){return null}}
  o=tp(s);
  if(!o){
    var a=s.indexOf('{');
    if(a>-1){
      var c=s.slice(a);
      o=tp(c);
      if(!o){var e2=c.lastIndexOf('}');if(e2>-1)o=tp(c.slice(0,e2+1))}
      if(!o){
        /* модель забыла закрывающие скобки: докрываем сами */
        var st=[],ins=false,es=false,k,ch;
        for(k=0;k<c.length;k++){ch=c.charAt(k);
          if(ins){if(es)es=false;else if(ch==='\\')es=true;else if(ch==='"')ins=false}
          else{if(ch==='"')ins=true;else if(ch==='{')st.push('}');else if(ch==='[')st.push(']');else if(ch==='}'||ch===']')st.pop()}
        }
        if(ins)c+='"';
        o=tp(c+st.reverse().join(''));
      }
    }
  }
  if(!o||typeof o.reply!=='string'){
    var m=s.match(/"reply"\s*:\s*"((?:[^"\\]|\\.)*)"/);
    if(m){var rp;try{rp=JSON.parse('"'+m[1]+'"')}catch(e3){rp=m[1]}o={reply:rp,fixes:[]}}
  }
  if(!o||typeof o.reply!=='string'){
    var tl=s.match(/^([\s\S]*?)"\s*,\s*"fixes"\s*:/);
    if(tl){var o2=tp('{"reply":"'+s);o=(o2&&typeof o2.reply==='string')?o2:{reply:tl[1].replace(/^\{?\s*"reply"\s*:\s*"/,''),fixes:[]}}
  }
  if(!o||typeof o.reply!=='string')return {reply:t.trim(),fixes:[]};
  return {reply:o.reply,fixes:Array.isArray(o.fixes)?o.fixes.slice(0,2):[]};
}
var DGOPEN=['Open by remarking on the time of day and ask how the learner feels.','Open with a friendly hello and ask what the learner did today.','Open by saying you are glad to chat, then ask one easy question about their week.','Open with something small and fun that fits the scenario.','Open with an original greeting (not "How are you") and one easy question that fits the scenario.','Open by sharing one tiny thing about yourself in your role, then ask the learner about it.'];
function dgFirst(){
  var prev=[];try{prev=JSON.parse(dgGet('uye_open')||'[]')}catch(e){}
  return 'Start the conversation. '+DGOPEN[Math.floor(Math.random()*DGOPEN.length)]+' Use fresh wording every time.'+(prev.length?' Do NOT begin like any of these earlier openings: '+prev.join(' | ')+'.':'');
}
function dgRememberOpen(t){var prev=[];try{prev=JSON.parse(dgGet('uye_open')||'[]')}catch(e){}prev.push(String(t).slice(0,45));dgSet('uye_open',JSON.stringify(prev.slice(-6)))}
function dgHint(){
  var a=dg.m.filter(function(m){return m.r==='a'}),l2=a.slice(-2);
  if(l2.length===2&&l2.every(function(m){return /\?/.test(m.t)}))return 'In this reply do NOT ask any question: react briefly and share one small specific fact, opinion or story detail about yourself.';
  if(a.length>=3&&a.length%4===3)return 'Move naturally to a new, related everyday topic, like a real person would, instead of staying on the current one.';
  return '';
}
function dgContents(){var c=[{role:'user',parts:[{text:dg.seed||'Start the conversation.'}]}];dg.m.forEach(function(m){c.push({role:m.r==='u'?'user':'model',parts:[{text:m.t}]})});
  var h=dgHint(),l=dg.m[dg.m.length-1];if(h&&l&&l.r==='u')c[c.length-1].parts[0].text+='\n\n(Rule for this reply, do not mention it: '+h+')';
  return c}
function dgNorm(x){return String(x||'').toLowerCase().replace(/[’‘]/g,"'").replace(/n't\b/g,' not').replace(/'m\b/g,' am').replace(/'re\b/g,' are').replace(/'ll\b/g,' will').replace(/'ve\b/g,' have').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim()}
function dgErr(e){var m=String(e&&e.message||e);if(/quota|exhaust|429|rate/i.test(m))return 'Лимит запросов, подожди минуту и повтори.';if(/API key|key not valid|permission|403|401|invalid_api_key/i.test(m))return 'Ключ не принят: '+m;if(/Failed to fetch|NetworkError|Load failed|network/i.test(m))return 'Запрос не прошёл ('+m+'). Это не всегда значит, что нет интернета: запрос могла заблокировать сеть, регион или браузер.';return 'Ошибка: '+m}
function dgSend(txt,tried){
  if(dg.busy)return;
  if(txt)dg.m.push({r:'u',t:String(txt).replace(/[’‘]/g,"'")});
  if(!dg.m.length)dg.seed=dgFirst();
  dg.busy=true;dg.err='';dgPaint();
  var cur=dgCur();
  dgGen(dgSys(),dgContents(),true,cur).then(function(t){
    var o=dgParse(t);if(!o.reply)throw new Error('Пустой ответ');
    var last=dg.m[dg.m.length-1];o.fixes=o.fixes.filter(function(f){return f&&f.said&&f.better&&dgNorm(f.said)!==dgNorm(f.better)});if(last&&last.r==='u')last.fix=o.fixes;
    dg.m.push({r:'a',t:o.reply});if(dg.m.length===1)dgRememberOpen(o.reply);dg.busy=false;dgPaint();dgSay(o.reply,dg.m.length-1);
  }).catch(function(e){
    var msg=dgErr(e);tried=(tried||[]).concat([cur]);
    if(dg.auto&&/Лимит/.test(msg)){var nx=dgHave().filter(function(p){return tried.indexOf(p)<0})[0];
      if(nx){dgSet('uye_prov',nx);toast(PROV[cur].n+' на лимите, переключаюсь на '+PROV[nx].n);dg.busy=false;dgSend('',tried);return}}
    dg.busy=false;dg.err=msg+' ('+PROV[cur].n+')';dgPaint();
  });
}
function dgSummary(){
  var l=dg.m[dg.m.length-1];if(dg.busy||dg.m.length<3||!l||l.r!=='a'){toast('Сначала поговори хотя бы пару реплик');return}
  dg.busy=true;dg.sum='';dgPaint();
  var c=dgContents();c.push({role:'user',parts:[{text:'Stop the role-play. In Russian, briefly list up to 3 main mistakes I made in this conversation (my phrase, the better version, why) and 3 useful English phrases from it with Russian translation. Plain text, no markdown.'}]});
  dgGen('You are a kind English tutor for a Russian-speaking learner.',c,false).then(function(t){dg.sum=t.trim();dg.busy=false;dgPaint()}).catch(function(e){dg.busy=false;dg.err=dgErr(e);dgPaint()});
}
var DGSIL='data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
function dgUnlock(){try{if(!dg.au)dg.au=new Audio();dg.au.src=DGSIL;var p=dg.au.play();if(p&&p.catch)p.catch(function(){})}catch(e){}
  try{if(dg.tts&&'speechSynthesis' in window&&typeof SpeechSynthesisUtterance!=='undefined'){var z=new SpeechSynthesisUtterance(' ');z.volume=0;speechSynthesis.speak(z)}}catch(e){}}
/* ---- голоса: у каждого провайдера свой, при поломке голос iPhone ---- */
var DGCV={groq:{def:'hannah',list:['hannah','diana','autumn','austin','daniel','troy']}};
var DGSYSDEF={groq:'Evan'};
var DGMODELS={groq:['openai/gpt-oss-20b','openai/gpt-oss-120b','qwen/qwen3.8-27b']};
var SELST='margin-top:8px;width:100%;padding:10px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);font-size:15px';
var DGKEYS={Samantha:/Samantha|Саманта/i,Evan:/Evan|Эван/i,Nicky:/Nikki|Nicky|Никки|Ники/i,Nathan:/Nathan|Нейтан|Нэйтан|Натан/i,Daniel:/Daniel|Дэниел|Дэниэл|Даниэль/i};
var PERSYS={emma:['Samantha','Nicky','Daniel'],jake:['Evan','Nathan','Daniel','Samantha'],mia:['Nicky','Samantha','Daniel'],oliver:['Daniel','Nathan','Evan','Samantha']};
var DGLAB={Samantha:'Samantha',Evan:'Evan',Nicky:'Nikki',Nathan:'Nathan',Daniel:'Daniel'};
var PERSCV={groq:{emma:'hannah',jake:'austin',mia:'diana',oliver:'daniel'}};
function dgCv(p){var v=dgGet('uye_cv_'+p);return (v&&DGCV[p].list.indexOf(v)>-1)?v:((PERSCV[p]&&PERSCV[p][dg.pers])||DGCV[p].def)}
function dgVmLabel(){return dgGet('uye_vm')==='sys'?'Голос: iPhone':'Голос: '+PROV[dgCur()].n}
function dgTtsNote(m,ok){var e=$('#dgTe');if(!e)return;e.textContent=m||'';e.style.color=ok?'var(--mute)':'var(--red)';e.style.fontSize=ok?'11px':''}
function dgModelSel(p){
  var L=DGMODELS[p];if(!L)return '';var c=dgPm(p)||L[0];if(L.indexOf(c)<0)L=[c].concat(L);
  return '<div class="note">Модель '+PROV[p].n+'</div><select id="dgGm" style="'+SELST+'">'+L.map(function(m){return '<option value="'+esc(m)+'"'+(m===c?' selected':'')+'>'+esc(m)+'</option>'}).join('')+'</select>';
}
function dgVkey(v){var s=v.voiceURI+' '+v.name;for(var k in DGKEYS)if(DGKEYS[k].test(s))return k;return ''}
function dgQual(v){var s=v.voiceURI+' '+v.name;return /premium|высш/i.test(s)?2:(/enhanced|улучш/i.test(s)?1:0)}
function dgSysVoices(){
  var all=enVoices(),by={},order=[];
  all.forEach(function(v,idx){
    var k=dgVkey(v);if(!k||!/^en[-_](US|GB)/i.test(v.lang))return;
    var s=dgQual(v)*1000+idx;
    if(!by[k]){by[k]={v:v,s:s};order.push(k)}else if(s>by[k].s)by[k]={v:v,s:s};
  });
  return order.map(function(k){return by[k].v});
}
function dgFindVoice(key){
  var best=null,bs=-1;
  dgSysVoices().forEach(function(v){if(dgVkey(v)!==key)return;var s=dgQual(v)+(/en[-_]US/i.test(v.lang)?.5:0);if(s>bs){bs=s;best=v}});
  return best;
}
function dgAutoSys(){
  var order=(PERSYS[dg.pers]||[]).concat([DGSYSDEF[dgCur()],'Samantha','Evan','Nicky','Nathan','Daniel']);
  for(var i=0;i<order.length;i++){var v=dgFindVoice(order[i]);if(v)return v}
  return dgSysVoices()[0]||null;
}
function dgPickSys(){
  var sv=dgGet('uye_sv');
  if(sv){var vs=dgSysVoices();for(var i=0;i<vs.length;i++)if(vs[i].voiceURI===sv)return vs[i]}
  return dgAutoSys();
}
function dgVname(v){return (DGLAB[dgVkey(v)]||v.name)+' · '+v.lang}
function dgFillSv(){
  var s=$('#dgSv');if(!s)return;
  var vs=dgSysVoices(),sig=vs.map(function(v){return v.voiceURI+v.name}).join(',')+'|'+dg.pers+'|'+dgGet('uye_sv');
  if(s.getAttribute('data-sig')===sig)return;s.setAttribute('data-sig',sig);
  var cur=dgGet('uye_sv'),a=dgAutoSys();
  var h='<option value="">'+(a?'Голос iPhone: авто ('+DGLAB[dgVkey(a)]+')':'Голос iPhone: нет доступных')+'</option>';
  vs.forEach(function(v){h+='<option value="'+esc(v.voiceURI)+'"'+(v.voiceURI===cur?' selected':'')+'>'+esc(dgVname(v))+'</option>'});
  s.innerHTML=h;
  var have=vs.map(dgVkey),miss=Object.keys(DGLAB).filter(function(k){return have.indexOf(k)<0}).map(function(k){return DGLAB[k]});
  var m=$('#dgMiss');if(m)m.textContent=miss.length?('Safari не отдаёт сайту голоса: '+miss.join(', ')+'. Доступны: '+(have.length?have.map(function(k){return DGLAB[k]}).join(', '):'нет')+'.'):'';
}
function dgVoicesReady(cb){
  if(allVoices().length){cb();return}
  var done=false;function fin(){if(done)return;done=true;try{speechSynthesis.removeEventListener('voiceschanged',fin)}catch(e){}cb()}
  try{speechSynthesis.addEventListener('voiceschanged',fin)}catch(e){}
  setTimeout(fin,1200);
}
var dgU=null;
function dgSpeakSys(t,rate){
  var my=++spTok;
  audioMode('playback');
  if(!('speechSynthesis' in window)||typeof SpeechSynthesisUtterance==='undefined'){toast('Озвучка недоступна в этом браузере');return}
  dgVoicesReady(function(){
    if(my!==spTok)return;
    try{
      speechSynthesis.cancel();
      setTimeout(function(){
        if(my!==spTok)return;
        try{
          var z=new SpeechSynthesisUtterance(' ');z.volume=0;speechSynthesis.speak(z);
          var u=new SpeechSynthesisUtterance(t),v=dgPickSys();
          u.lang=v?v.lang:'en-US';if(v)u.voice=v;u.rate=Math.max(0.1,0.95*(rate||1));dgU=u;var vi=$('#dgVi');if(vi)vi.textContent=v?('Говорит: '+dgVname(v)+' ['+v.voiceURI+']'):'Говорит голос по умолчанию';
          u.onend=function(){dgU=null};
          u.onerror=function(ev){dgU=null;var te=$('#dgTe');if(te){te.style.color='var(--red)';te.style.fontSize='';te.textContent+=' | Голос iPhone: ошибка '+((ev&&ev.error)||'?')}};
          speechSynthesis.speak(u);
          setTimeout(function(){try{if(speechSynthesis.paused)speechSynthesis.resume()}catch(e){}},300);
        }catch(e){toast('Не удалось воспроизвести звук')}
      },200);
    }catch(e){toast('Не удалось воспроизвести звук')}
  });
}
function dgBlob(url,opt,type){
  return fetch(url,opt).then(function(r){
    try{var rr=r.headers.get('x-ratelimit-remaining-requests');if(rr!==null)dg.rl=rr}catch(e){}
    if(!r.ok)return r.text().then(function(x){var m='Ошибка '+r.status;try{var j=JSON.parse(x);m=(j.error&&(j.error.message||j.error))||m}catch(e){}throw new Error(String(m))});
    return r.blob().then(function(b){return new Blob([b],{type:type})});
  });
}
function dgChunks(t,n){
  var s=t.match(/[^.!?]+[.!?]*\s*/g)||[t],out=[],cur='';
  s.forEach(function(x){if(cur&&(cur+x).length>n){out.push(cur.trim());cur=x}else cur+=x});
  if(cur.trim())out.push(cur.trim());return out;
}
function dgCloud(p,text,voice){
  return Promise.all(dgChunks(text,180).map(function(c){return dgBlob('https://api.groq.com/openai/v1/audio/speech',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+dgPk('groq')},body:JSON.stringify({model:'canopylabs/orpheus-v1-english',voice:voice,input:c,response_format:'wav'})},'audio/wav')}));
}
function dgHush(){
  dg.pl=null;spTok++;
  try{if(window.speechSynthesis)speechSynthesis.cancel()}catch(e){}
  if(dg.au){try{dg.au.onended=null;dg.au.pause()}catch(e){}}
}
function dgSil(){
  if(dgSil.u)return dgSil.u;
  var n=10800,b=new ArrayBuffer(44+n),v=new DataView(b),w=function(o,x){for(var k=0;k<x.length;k++)v.setUint8(o+k,x.charCodeAt(k))};
  w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,24000,true);v.setUint32(28,24000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);w(36,'data');v.setUint32(40,n,true);
  for(var k=0;k<n;k++)v.setUint8(44+k,128);
  dgSil.u=URL.createObjectURL(new Blob([b],{type:'audio/wav'}));return dgSil.u;
}
function dgPlayList(urls,rate){
  rate=rate||1;
  if(!dg.au)dg.au=new Audio();var a=dg.au,i=0,list=[dgSil()].concat(urls);dg.pl=urls;audioMode('playback');a.volume=1;a.muted=false;
  function nxt(){if(dg.pl!==urls||i>=list.length)return;a.src=list[i++];a.defaultPlaybackRate=rate;a.playbackRate=rate;var p=a.play();if(p&&p.catch)p.catch(function(er){if(er&&er.name==='AbortError')return;dgTtsNote('Звук не запустился: '+((er&&er.name)||'ошибка')+((er&&er.message)?' ('+String(er.message).slice(0,90)+')':''));toast('Нажми на фразу собеседника, чтобы услышать её')})}
  a.onerror=function(){if(String(a.src).indexOf('blob:')!==0)return;dgTtsNote('Файл звука не открылся (код '+((a.error&&a.error.code)||'?')+')')};
  a.onended=nxt;nxt();
}
var dgAC={},dgTu={k:'',n:0};
document.addEventListener('pointerdown',function(){dgUnlock()},{once:true,passive:true});
function dgSlow(t,i,force){
  dgTu.n=(dgTu.k===t)?(dgTu.n%2)+1:1;dgTu.k=t;
  var r=dgTu.n===1?0.7:0.5;toast('Медленнее: ×'+r);
  var o=dg.tts;if(force)dg.tts=true;dgSay(t,i,r);dg.tts=o;
}
function dgSay(t,i,rate){
  if(!dg.tts)return;
  if(rate==null)dgTu.k='';
  dgHush();
  var p=dgCur(),m=(i!=null)?dg.m[i]:null;
  if(dgVm()==='sys'){dgSpeakSys(t,rate);return}
  if(!dgPk(p)){dgTtsNote('Для голоса Groq нужен ключ Groq. Выбери «Только голос устройства» или добавь ключ.');return}
  var cv=dgCv(p),vk=p+':'+cv,my=spTok;
  var ck=vk+'|'+t;
  if(m&&m.urls&&m.vk===vk){dgPlayList(m.urls,rate);return}
  if(dgAC[ck]){dgPlayList(dgAC[ck],rate);return}
  dgCloud(p,t,cv).then(function(bs){
    if(my!==spTok)return;
    var us=bs.map(function(b){return URL.createObjectURL(b)}),kb=Math.round(bs.reduce(function(x,b){return x+b.size},0)/1024);
    if(m){m.urls=us;m.vk=vk}if(Object.keys(dgAC).length>60)dgAC={};dgAC[ck]=us;dgPlayList(us,rate);dgTtsNote('Звук Groq получен: '+bs.length+' шт., '+kb+' КБ'+((kb<2)?' (файл пустой!)':'')+(dg.rl?'. Осталось запросов голоса на сегодня: '+dg.rl:''),kb>=2);
  }).catch(function(e){
    if(my!==spTok)return;
    var q=String(e&&e.message||e);
    toast('Голос Groq не ответил, говорю голосом устройства');dgSpeakSys(t,rate);
    dgTtsNote(/per day|TPD|RPD/i.test(q)?'Дневной лимит голоса Groq исчерпан. Выбери «Только голос устройства».':/terms|accept/i.test(q)?'Groq просит принять условия модели голоса: открой console.groq.com/playground?model=canopylabs/orpheus-v1-english и нажми Accept.':('Голос Groq не сработал: '+q.slice(0,140)));
  });
}
function dgVoiceSel(p){
  if(dgVm()==='cloud'){
    var ex=dgGet('uye_cv_'+p),has=!!(ex&&DGCV[p].list.indexOf(ex)>-1),def=(PERSCV[p]&&PERSCV[p][dg.pers])||DGCV[p].def;
    return '<select id="dgGv" style="'+SELST+'"><option value=""'+(has?'':' selected')+'>Голос '+PERS[dg.pers].n+' (по умолчанию: '+def+')</option>'+DGCV[p].list.map(function(v){return '<option value="'+v+'"'+(has&&ex===v?' selected':'')+'>Голос '+PROV[p].n+': '+v+'</option>'}).join('')+'</select>';
  }
  return '<select id="dgSv" style="'+SELST+'"><option value="">Голос iPhone: авто</option></select><div class="note" id="dgMiss"></div><div class="note" id="dgVi"></div>';
}
function dgCheckP(p){
  var inp=$('#dgK-'+p),c=$('#dgC-'+p),k=((inp||{}).value||'').trim();if(!k){toast('Вставь ключ '+PROV[p].n);return}
  if(c)c.textContent='Проверяю…';
  dgCall('https://api.groq.com/openai/v1/models',{headers:{'Authorization':'Bearer '+k}}).then(function(j){
    var ids=(j.data||[]).map(function(x){return x.id}).filter(function(i){return !/whisper|tts|guard|orpheus|playai|embed|distil/i.test(i)});
    var m=DGMODELS.groq.filter(function(x){return ids.indexOf(x)>-1})[0]||DGMODELS.groq[0];
    dgSet(PROV[p].kk,k);dgSet(PROV[p].mk,m);dgSet('uye_dev','1');dgSet('uye_prov',p);
    toast(PROV[p].n+': ключ работает. Модель: '+m);dg.showKeys=false;renderSpeak();
  }).catch(function(e){if(c)c.textContent='Не получилось: '+dgErr(e)});
}
/* микрофон диалога: только по нажатию, 0,5 с на включение, 30 с максимум */
function dgMic(){
  if(dg.kb){var ki=$('#dgIn');if(ki){ki.focus();if(!dg.kbHint){dg.kbHint=1;toast('Нажми на микрофон на клавиатуре и говори по-английски')}}return}
  if(!SR){toast('Здесь нет распознавания речи. Открой в Safari или Chrome');return}
  if(dg.on||dg.tdel){dgStop();return}
  dgHush();if(dg.au){try{dg.au.removeAttribute('src');dg.au.load()}catch(x){}}
  dg.tdel=setTimeout(function(){dg.tdel=null;dgPaint()},500);dgStart();
}
function dgStart(){audioMode('play-and-record');
  var r=new SR();r.lang='en-US';r.interimResults=true;r.continuous=true;r.maxAlternatives=1;dg.txt='';dg.tmp='';dg.merr=0;dg.rec=r;
  r.onresult=function(e){var fin='',tmp='';for(var i=0;i<e.results.length;i++){var x=e.results[i];if(x.isFinal)fin+=(fin?' ':'')+x[0].transcript.trim();else tmp+=x[0].transcript}dg.txt=fin;dg.tmp=tmp.trim()};
  r.onerror=function(e){dg.merr=1;micErr(e)};
  r.onend=function(){dgEnded(r)};
  try{r.start();dg.on=true}catch(x){dg.on=false;dg.rec=null;toast('Микрофон не запустился')}
  clearTimeout(dg.t30);dg.t30=setTimeout(function(){toast('Микрофон выключен: прошло 30 секунд');dgStop()},30000);dgPaint();
}
function dgStop(){
  clearTimeout(dg.t30);clearTimeout(dg.tdel);dg.tdel=null;dg.on=false;
  if(dg.rec){var r=dg.rec;try{r.stop()}catch(x){}clearTimeout(dg.tfb);dg.tfb=setTimeout(function(){if(dg.rec===r)dgEnded(r)},2500)}
  dgPaint();
}
function dgAbort(){
  clearTimeout(dg.t30);clearTimeout(dg.tdel);clearTimeout(dg.tfb);dg.tdel=null;dg.on=false;
  var r=dg.rec;dg.rec=null;if(r){r.onend=null;r.onresult=null;r.onerror=null;try{r.abort()}catch(x){}}
  dgHush();
  dgPaint();
}
function dgEnded(r){
  if(dg.rec!==r)return;clearTimeout(dg.tfb);clearTimeout(dg.t30);dg.rec=null;dg.on=false;
  try{r.onend=null;r.onresult=null;r.onerror=null;r.abort()}catch(x){}
  audioMode('playback');var i=$('#dgIn'),t=((dg.txt||'')+' '+(dg.tmp||'')).trim();if(i&&t)i.value=(i.value?i.value+' ':'')+t;else if(!t&&!dg.merr)toast('Ничего не услышал. Нажми ещё раз и говори сразу');dgPaint();
}
function dgTabs(){var c=sp.tab==='chat',l=sp.tab==='listen';return '<div class="chips" style="margin:6px 0 4px"><button class="chip'+(c||l?'':' on')+'" data-dg="tab-tasks">Задания</button><button class="chip'+(c?' on':'')+'" data-dg="tab-chat">Диалог</button><button class="chip'+(l?' on':'')+'" data-dg="tab-listen">Слушать</button></div>'}
var BBCURL='https://www.bbc.co.uk/learningenglish/english/features/real-easy-english';
function lsHtml(){
  return '<div class="panelc" style="margin-top:8px">'+
  '<div style="display:flex;gap:12px;align-items:center"><div style="font-size:28px" aria-hidden="true">🎧</div><div><h3 style="margin:0">Real Easy English</h3><div class="note" style="margin:2px 0 0">BBC Learning English</div></div></div>'+
  '<div class="note" style="margin-top:10px">Английский на слух</div>'+
  '<p style="margin:6px 0">Слушай подкасты на английском, знакомься с живой речью и расширяй словарный запас.</p>'+
  '<div class="note" style="margin-top:10px"><b>Внешний образовательный ресурс</b><br>Подкасты размещены на официальном сайте BBC Learning English. При нажатии на кнопку ты перейдёшь на сайт BBC в браузере.</div>'+
  '<a class="btn" href="'+BBCURL+'" target="_blank" rel="noopener noreferrer" style="display:block;text-align:center;text-decoration:none;margin-top:12px;color:var(--ink);font-weight:600;padding:14px 12px">Перейти к подкастам ↗</a>'+
  '<div class="note" style="text-align:center;margin-top:6px">Открывается внешний сайт BBC Learning English</div></div>'+
  '<div class="panelc" style="margin-top:10px"><h3>Информация об авторских правах</h3>'+
  '<div class="note"><p>BBC Learning English — независимый внешний образовательный ресурс.</p>'+
  '<p>Наше приложение предоставляет ссылку на официальный сайт BBC Learning English для удобства пользователей, изучающих английский язык.</p>'+
  '<p>Все подкасты, аудиозаписи и сопутствующие материалы принадлежат BBC и соответствующим правообладателям. Материалы не копируются, не хранятся и не распространяются через наше приложение.</p>'+
  '<p>При нажатии на ссылку пользователь переходит на официальный сайт BBC Learning English, где прослушивает оригинальные материалы.</p>'+
  '<p>Наше приложение не аффилировано с BBC, не спонсируется и не одобрено BBC. Упоминание BBC и размещение ссылки не означают наличия партнёрских отношений.</p>'+
  '<p>Все права на материалы сохраняются за их правообладателями.</p></div></div>';
}
function dgMsgsHtml(){
  var h='';
  dg.m.forEach(function(m,i){
    if(m.r==='u'){h+='<div class="dgm u">'+esc(m.t)+'</div>';
      if(m.fix&&m.fix.length)h+='<details class="dgfix"><summary>Подсказка ('+m.fix.length+')</summary>'+m.fix.map(function(f){return '<div><s>'+esc(f.said||'')+'</s> → <b>'+esc(f.better||'')+'</b><br><span>'+esc(f.why||'')+'</span></div>'}).join('')+'</details>'}
    else{
      var bt='<span class="dgb"><button class="rp tt" data-dg="slow" data-i="'+i+'" aria-label="Медленнее">'+TURT+'</button><button class="rp" data-dg="say" data-i="'+i+'" aria-label="Повторить голосом">'+PLAY+'</button></span>';
      if(dg.hide)h+='<div class="dgm a hid" data-dg="rev" data-i="'+i+'">'+(dg.rev[i]?'<span class="dgt">'+esc(m.t)+'</span>':'<span class="dgt dim">Текст скрыт, коснитесь чтобы прочитать</span>')+bt+'</div>';
      else h+='<div class="dgm a hid" data-dg="say" data-i="'+i+'"><span class="dgt">'+esc(m.t)+'</span>'+bt+'</div>';
    }
  });
  if(dg.busy)h+='<div class="dgm a dim">…</div>';
  if(dg.err)h+='<div class="note" style="color:var(--red)">'+esc(dg.err)+'</div><button class="btn" data-dg="retry">Повторить</button>';
  if(!dg.m.length&&!dg.busy&&!dg.err)h+='<button class="btn" data-dg="start">Начать диалог</button>';
  if(dg.sum)h+='<div class="panelc"><h3>Итог разговора</h3><div class="dgsum">'+esc(dg.sum)+'</div></div>';
  return h;
}
var dgTaps=0,dgCT=0,dgCL=0;
function dgOpen(){var d=dgGet('uye_dev');return d==='1'||(d===''&&dgHave().length>0)}
function dgKeysHtml(){
  var h='';
  Object.keys(PROV).forEach(function(p){var Q=PROV[p],has=!!dgPk(p);
    h+='<div class="panelc"><h3>'+Q.n+(has?' ✓':'')+'</h3><div class="note">'+(has?'Ключ сохранён. Модель: '+esc(dgPm(p))+'.':'Бесплатный ключ: '+Q.hint+'. Вставь его ниже.')+'</div><input id="dgK-'+p+'" type="password" placeholder="Вставь ключ '+Q.n+'" autocomplete="off"><button class="btn" data-dg="savekey-'+p+'">Сохранить и проверить</button>'+(has?'<button class="btn" data-dg="delkey-'+p+'" style="margin-top:8px">Удалить ключ</button>':'')+'<div class="note" id="dgC-'+p+'"></div></div>'});
  return h;
}
function dgWarn(){return dgGet('uye_warn')?'':'<div class="panelc" style="margin-top:8px"><h3>Перед началом</h3><div class="note">Твои сообщения в диалоге отправляются сервису Groq через твой ключ. Ключ хранится только в этом браузере: не вставляй его на чужих устройствах и не показывай другим. Удалить ключ можно в «+ ключи».</div><button class="btn pri" data-dg="warnok">Понятно</button></div>'}
/* ---------- вопросы по временам ---------- */
var dq={qs:[],busy:false,err:'',mr:null,mi:-1,sr:null,si:-1};
function dqWords(){
  var all=dgGet('uye_qsrc')==='all',out=[],seen={},t=dayKey();
  if(all)return W.filter(function(w){return S.status[w.id]==='l'});
  var r=S.hist[t]||{},ids=(r.k||[]).concat((r.r||[]).filter(function(id){return S.status[id]==='l'&&S.first[id]===t}));
  ids.forEach(function(id){var w=byId[id];if(w&&w.t==='w'&&!seen[id]){seen[id]=1;out.push(w)}});
  return out;
}
function dqTn(){return dg.tn.map(function(k){for(var i=0;i<DGT.length;i++)if(DGT[i][0]===k)return DGT[i][1]}).join(', ')}
function dqJson(t){var m=String(t).match(/\{[\s\S]*\}/);if(!m)throw new Error('Ответ не в том формате, повтори');return JSON.parse(m[0])}
var DQTOP=['morning routine','food and cooking','family','friends and weekend','work or study','shopping','travel and transport','home and neighbours','health and sport','weather and seasons','hobbies and free time','phone and TV','holidays and birthdays','city and places','clothes','plans for tomorrow','last weekend','school and childhood'];
var DQSH={ps:'Pres. Simp',pc:'Pres. Cont',pas:'Past Simp',pac:'Past Cont',pp:'Pres. Perf',fs:'Fut. Simp',ppc:'Pres. Perf. Cont',pap:'Past Perf',papc:'Past Perf. Cont',fc:'Fut. Cont',fp:'Fut. Perf',fpc:'Fut. Perf. Cont',th:'There is/are'};
function dqGuess(en){
  var w=String(en).toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z' ]/g,' ').split(/\s+/).filter(Boolean),AUX=['do','does','did','will','have','has','had','is','are','am','was','were'],k=-1,i;
  for(i=0;i<Math.min(w.length,5);i++)if(AUX.indexOf(w[i])>-1){k=i;break}
  if(k<0)return '';
  var x=w[k],r=w.slice(k+1),NOING=/^(morning|evening|anything|something|nothing|everything|thing|building|ceiling|king|ring|spring|string|bring|sing|wing|swing)$/;
  var ing=r.some(function(t){return t.length>4&&/ing$/.test(t)&&!NOING.test(t)&&t!=='going'}),been=r.indexOf('been')>-1;
  if(x==='did')return 'pas';
  if(x==='do'||x==='does')return 'ps';
  if(x==='will'){if(been&&ing)return 'fpc';if(r.indexOf('be')>-1&&ing)return 'fc';var h=r.indexOf('have');if(h>-1&&r[h+1]&&(/ed$/.test(r[h+1])||r[h+1]==='been'))return 'fp';return 'fs'}
  if(x==='have'||x==='has')return (been&&ing)?'ppc':'pp';
  if(x==='had')return (been&&ing)?'papc':'pap';
  if(x==='was'||x==='were')return ing?'pac':'pas';
  if(r[0]==='there')return 'th';
  if(r.indexOf('going')>-1&&r.indexOf('to')>r.indexOf('going'))return 'fs';
  return ing?'pc':'ps';
}
function dqGen(retry){
  retry=retry===true;if(dq.busy)return;var ws=dqWords();if(ws.length<5)return;
  var pick=shuffle(ws).slice(0,12),cur=dgCur(),prev=[];try{prev=JSON.parse(dgGet('uye_qprev')||'[]')}catch(e){}
  var tops=shuffle(DQTOP.slice()).slice(0,6).join(', ');
  var sys='You write 10 questions that a friend would really ask in a casual everyday chat, for a Russian-speaking learner of English (A1-A2). Natural spoken English: home, food, work day, family, friends, hobbies, weekend, weather, shopping, plans. Difficulty: mostly A1 with a few A2; each question 4 to 10 words, simple common words, no idioms, nothing abstract or rare; only the last two questions may be slightly harder. Never strange, poetic, philosophical or formal. Test each question: would a normal person really ask it, and is there an obvious simple answer? If not, write another one. Build the questions AROUND the word list: at least 7 of the 10 questions must contain one listed word (any form: plural, -ing, -ed), at most one listed word per question. If a word truly cannot go into a natural everyday question, skip it and take another word. Never twist a question to fit a word. Bad: \"Does he have a strong soul when he reads poetry?\", \"Does she pull the chair out for the customer?\". Good: \"What do you usually eat for breakfast?\", \"Does your friend live near you?\". Use ONLY these tenses: '+dqTn()+'. A question in any other tense is a mistake (for example, a question with Did is Past Simple, so use it only if Past Simple is listed). If several are given, mix them and make the needed tense clear from time words. For There is / There are, ask questions that need that structure. Vary subjects (you, he, she, they). No IT topics. "ru" is an EXACT Russian translation of the question: same meaning, same tense, nothing added or dropped, correct natural Russian, each word in the sense it has here (a class "monitor" is "староста", not "монитор"). Re-read it as a native Russian speaker before answering. Always address the learner as "ты", never "вы" (a question about "they" uses "они"). \"t\" is the tense of the question, one of: Pres. Simp, Pres. Cont, Pres. Perf, Pres. Perf. Cont, Past Simp, Past Cont, Past Perf, Past Perf. Cont, Fut. Simp, Fut. Cont, Fut. Perf, Fut. Perf. Cont, There is/are. Return ONLY JSON: {\"q\":[{\"en\":\"question\",\"ru\":\"перевод\",\"t\":\"Pres. Simp\"}]}';
  dq.busy=true;dq.err='';dq.qs=[];dqPaint();
  dgGen(sys,[{role:'user',parts:[{text:'Words: '+pick.map(function(w){return w.w+(w.sense?' ('+w.sense+')':'')}).join(', ')+'. Topics for this batch (spread the questions over them): '+tops+'. Random seed: '+Math.random().toString(36).slice(2,8)+(prev.length?'. Do NOT repeat or rephrase any of these earlier questions: '+prev.slice(-30).join(' | '):'')}]}],true,cur,1).then(function(t){
    var q=(dqJson(t).q||[]).filter(function(x){return x&&x.en}).slice(0,10);
    q=q.filter(function(x){var g=dqGuess(x.en);if(!g)return true;if(dg.tn.indexOf(g)<0)return false;x.t=DQSH[g];return true});
    if(q.length<6&&!retry){dq.busy=false;dqGen(true);return}
    if(!q.length)throw new Error('Не получилось подобрать вопросы в выбранных временах, нажми ещё раз');
    var stems=pick.map(function(w){return String(w.w).split(',')[0].trim().toLowerCase().replace(/\s*\(.*$/,'')}).filter(function(x){return x.length>1}).map(function(x){return x.length>4?x.slice(0,x.length-1):x});
    var used=q.filter(function(x){var e=String(x.en).toLowerCase();return stems.some(function(st){return e.indexOf(st)>-1})}).length;
    if(used<4&&!retry){dq.busy=false;dqGen(true);return}
    try{dgSet('uye_qprev',JSON.stringify(prev.concat(q.map(function(x){return String(x.en)})).slice(-40)))}catch(e){}
    dq.qs=q.map(function(x){return {en:String(x.en),ru:String(x.ru||''),t:String(x.t||''),a:'',res:null,show:false,st:'',busy:false}});
    dq.busy=false;dqPaint();
  }).catch(function(e){dq.busy=false;dq.err=dgErr(e)+' ('+PROV[cur].n+')';dqPaint()});
}
function dqCap(s){s=String(s||'').replace(/\s+/g,' ').trim();if(!s)return '';return (s.charAt(0).toUpperCase()+s.slice(1)).replace(/\bi\b/g,'I')}
function dqMark(a,fix){
  if(!fix)return '';
  var norm=function(w){return w.toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9']/g,'')};
  var x=a.split(/\s+/).map(norm).filter(Boolean),f=fix.split(/\s+/),y=f.map(norm),n=x.length,m=y.length,i,j,L=[];
  for(i=n;i>=0;i--){L[i]=[];for(j=m;j>=0;j--)L[i][j]=(i===n||j===m)?0:x[i]===y[j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1])}
  var out=[],gone=[];i=0;j=0;
  while(j<m){
    if(i<n&&x[i]===y[j]){out.push(esc(f[j]));i++;j++;gone=[];continue}
    if(i<n&&L[i+1][j]>=L[i][j+1]){gone.push(x[i]);i++;continue}
    var w=f[j],p=w.match(/^([^A-Za-z0-9']*)(.*?)([^A-Za-z0-9'’]*)$/),core=p[2],low=norm(core),cut=0;
    for(var k=0;k<gone.length;k++){var g=gone[k];if(g.length>1&&low.length>g.length&&low.indexOf(g)===0){cut=g.length;gone.splice(k,1);break}}
    out.push(core?esc(p[1]+core.slice(0,cut))+'<b>'+esc(core.slice(cut))+'</b>'+esc(p[3]):esc(w));
    j++;
  }
  return out.join(' ');
}
function dqChk(i){
  var q=dq.qs[i];if(!q||q.busy)return;var a=(q.a||'').trim();
  if(!a){q.st='Сначала ответь';dqPaint();return}
  var cur=dgCur();q.busy=true;q.res=null;q.st='';dqPaint();
  var voice=q.src==='voice';
  var sys='You are a friendly English coach for a Russian-speaking beginner. You get a question and the learner answer. Judge only the LOGIC and grammar of the answer as a natural reply to the question: does it answer what was asked (who, what, which tense), articles, verb endings, word order, plurals. A short answer like "Yes." or "Yes, she is." is fully correct. The learner does NOT have to use any particular word. '+(voice?'The answer was SPOKEN and transcribed: completely ignore capital letters and punctuation and never mention them. If speech recognition may have dropped a small word (article, ending), treat it as a soft hint, not a mistake. ':'The answer was TYPED: capital letters and punctuation are never a mistake; you may mention them only as a tiny tip inside the hint. ')+'The question was written for these tenses: '+dqTn()+'. Address the learner as "ты", never "вы". Return ONLY JSON: {"ok":true,"good":"","note":"","fix":"","ru":"","changes":[{"from":"","to":"","why":""}],"remember":[{"en":"","ru":""}],"alts":[{"en":"","ru":""}]}. All Russian text is for a beginner: short, exact, correct Russian. Every "ru" is an exact translation of its English. "alts" = 2 or 3 of YOUR OWN natural correct answers to the question, each with "ru", none equal to the learner answer or to "fix". If the answer is fine: ok=true, fill only "alts". If it needs fixing: ok=false. "good" = the part of the learner answer that is already right, copied exactly (empty if none), "note" = a few Russian words about it, e.g. "правильный краткий ответ". "fix" = the learner OWN answer corrected: keep their meaning (a "no" stays a "no") and their words where possible. "ru" = translation of "fix". "changes" = each correction: "from" learner fragment, "to" corrected fragment, "why" short Russian explanation. "remember" = 1 to 3 items: a useful English phrase in "en" with its translation in "ru"; for a grammar rule leave "en" empty and write the rule in Russian only in "ru". Example: answer "Yes, he does. He plays on Saturday to club" -> good "Yes, he does", fix "Yes, he does. He plays at the club on Saturdays.", changes [{"from":"to club","to":"at the club","why":"в клубе"},{"from":"on Saturday","to":"on Saturdays","why":"по субботам, регулярно"}]. Never use the words ошибка, неверно, неправильно.';
  dgGen(sys,[{role:'user',parts:[{text:'Question: '+q.en+'\nAnswer: '+a}]}],true,cur).then(function(t){
    var j=dqJson(t),S1=function(x){return String(x||'').trim()},norm=function(x){return S1(x).toLowerCase().replace(/[^a-z0-9]/g,'')};
    var list=function(v,k){return (Array.isArray(v)?v:[]).filter(function(x){return x&&S1(x[k])}).slice(0,3)};
    var cap1=function(x){x=S1(x);return x?x.charAt(0).toUpperCase()+x.slice(1):''},
        ty=function(x){return cap1(x).replace(/(^|[^А-Яа-яЁё])([Ии]спользу|[Зз]апомн|[Оо]брат|[Пп]осмотр|[Сс]каж|[Пп]омн)(йте|ите)(?![А-Яа-яЁё])/g,function(m0,p,b,e){return p+b+(e==='йте'?'й':'и')}).replace(/(^|[^А-Яа-яЁё])([Вв])ы(?![А-Яа-яЁё])/g,function(m0,p,c){return p+(c==='В'?'Ты':'ты')})},
        capL=function(v,k,f){return v.map(function(x){var o={};for(var p in x)o[p]=x[p];o[k]=f(x[k]);return o})};
    var fix=j.ok?'':dqCap(S1(j.fix)),good=S1(j.good);
    var al=capL(list(j.alts,'en'),'en',dqCap).map(function(x){x.ru=cap1(x.ru);return x}).filter(function(x){return norm(x.en)!==norm(a)&&norm(x.en)!==norm(fix)});
    q.res={ok:!!j.ok,good:!j.ok&&good&&norm(a).indexOf(norm(good))>-1?good:'',note:ty(j.note),fix:dqMark(a,fix),ru:cap1(j.ru),ch:j.ok?[]:capL(list(j.changes,'to'),'why',ty),rem:j.ok?[]:capL(list(j.remember,'ru'),'ru',ty),alts:al};q.busy=false;dqPaint();
  }).catch(function(e){q.busy=false;q.st=dgErr(e);dqPaint()});
}
function dqStop(){try{if(dq.sr)dq.sr.stop()}catch(e){}try{if(dq.mr&&dq.mr.state==='recording')dq.mr.stop()}catch(e){}}
function dqMic(i){
  var q=dq.qs[i];if(!q)return;
  if(dq.sr&&dq.si===i){dqStop();return}
  dqStop();
  if(!SR){q.st='Микрофон не поддерживается, используй Whisper или клавиатуру';dqPaint();return}
  audioMode('play-and-record');
  var on=true,tm=0,r=null,base=(q.a||'').trim();
  var fin=function(){on=false;clearTimeout(tm);if(q.st.indexOf('Слушаю')===0)q.st='';try{if(r)r.stop()}catch(e){}};
  var arm=function(){clearTimeout(tm);tm=setTimeout(function(){q.st='Микрофон выключился: 30 секунд тишины';fin()},30000)};
  var go=function(){
    r=new SR();r.lang='en-US';r.interimResults=true;r.continuous=true;dq.sr={stop:fin};dq.si=i;
    r.onresult=function(e){
      var s='';for(var k=0;k<e.results.length;k++)s+=e.results[k][0].transcript+' ';
      q.a=dqCap((base?base+' ':'')+s);q.src='voice';
      var el=document.querySelector('[data-qin="'+i+'"]');if(el)el.value=q.a;arm();
    };
    r.onerror=function(e){if(e&&(e.error==='not-allowed'||e.error==='service-not-allowed')){q.st='Нет доступа к микрофону';on=false}};
    r.onend=function(){
      if(on){base=(q.a||'').trim();setTimeout(function(){if(!on)return;try{go()}catch(x){on=false;dq.sr=null;dqPaint()}},120)}
      else{dq.sr=null;clearTimeout(tm);dqPaint()}
    };
    try{r.start()}catch(e){on=false;dq.sr=null}
  };
  q.st='Слушаю… нажми ещё раз, когда закончишь';arm();go();dqPaint();
}
function dqWh(i){
  var q=dq.qs[i];if(!q)return;
  if(dq.mr&&dq.mi===i&&dq.mr.state==='recording'){dq.mr.stop();return}
  dqStop();var key=dgPk('groq');
  if(!key){q.st='Для Whisper нужен ключ Groq';dqPaint();return}
  if(!(navigator.mediaDevices&&window.MediaRecorder)){q.st='Запись не поддерживается здесь';dqPaint();return}
  audioMode('play-and-record');
  navigator.mediaDevices.getUserMedia({audio:true}).then(function(s){
    var mt=(MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported('audio/mp4'))?'audio/mp4':'';
    var r=mt?new MediaRecorder(s,{mimeType:mt}):new MediaRecorder(s),ch=[],tm=0;dq.mr=r;dq.mi=i;
    r.ondataavailable=function(e){if(e.data&&e.data.size)ch.push(e.data)};
    r.onstop=function(){
      clearTimeout(tm);s.getTracks().forEach(function(t){t.stop()});dq.mr=null;
      var ty=r.mimeType||mt||'audio/webm',fd=new FormData();
      fd.append('file',new Blob(ch,{type:ty}),'a.'+(/mp4/.test(ty)?'m4a':'webm'));
      fd.append('model','whisper-large-v3-turbo');fd.append('language','en');fd.append('temperature','0');
      fd.append('prompt','A short casual answer by an English learner. Write exactly what was said, including grammar mistakes.');
      q.st='Распознаю…';dqPaint();
      dgCall('https://api.groq.com/openai/v1/audio/transcriptions',{method:'POST',headers:{'Authorization':'Bearer '+key},body:fd}).then(function(j){
        var tx=String((j&&j.text)||'').trim();if(tx){q.a=dqCap((q.a?q.a+' ':'')+tx);q.src='voice';q.st=''}else q.st='Ничего не услышал, попробуй ещё раз';dqPaint();
      }).catch(function(e){q.st=dgErr(e);dqPaint()});
    };
    r.start();tm=setTimeout(function(){if(r.state==='recording')r.stop()},30000);
    q.st='Пишу… нажми Whisper ещё раз, когда закончишь';dqPaint();
  }).catch(function(){q.st='Нет доступа к микрофону';dqPaint()});
}
function dqResHtml(rs){
  var pair=function(x){return '<div class="dqf"><b>'+esc(x.en)+'</b>'+(x.ru?'<div class="dqtr">'+esc(x.ru)+'</div>':'')+'</div>'};
  var sec=function(t){return '<div class="dqa">'+t+'</div>'};
  var h='<div class="dqr '+(rs.ok?'ok':'bad')+'">';
  if(rs.ok)h+='<b>Верно</b>';
  else{
    h+='<b>'+(rs.good?esc(rs.good)+' — '+esc(rs.note||'это правильно'):'Давай подправим')+'</b>';
    if(rs.fix)h+=sec('Лучше сказать:')+'<div class="dqfix">'+rs.fix+'</div>'+(rs.ru?'<div class="dqtr">'+esc(rs.ru)+'</div>':'');
    if(rs.ch.length)h+=sec('Что исправили:')+rs.ch.map(function(c){return '<div class="dqf">'+(c.from?'<code>'+esc(c.from)+'</code> → ':'+ ')+'<code>'+esc(c.to)+'</code>'+(c.why?' — '+esc(c.why):'')+'</div>'}).join('');
    if(rs.rem.length)h+=sec('Запомни:')+rs.rem.map(function(x){var rule=!x.en||/^(use|remember|don't forget|always|never)\b/i.test(x.en);return '<div class="dqf">'+(rule?esc(x.ru):'<code>'+esc(x.en)+'</code> — '+esc(x.ru))+'</div>'}).join('');
  }
  if(rs.alts.length)h+=sec('Можно ещё так:')+rs.alts.map(pair).join('');
  return h+'</div>';
}
function dqListHtml(){
  var h='';
  if(dq.busy)h+='<div class="note" style="text-align:center">Составляю вопросы…</div>';
  if(dq.err)h+='<div class="note" style="color:var(--red)">'+esc(dq.err)+'</div>';
  dq.qs.forEach(function(q,i){
    var wh=dq.mr&&dq.mi===i&&dq.mr.state==='recording',mc=dq.sr&&dq.si===i;
    h+='<div class="dqi"><div class="dqh"><span class="irk">'+(i+1)+'</span><div class="dqt" data-dq="tr-'+i+'">'+esc(q.en)+(q.t?' <span class="dqtn">('+esc(q.t)+')</span>':'')+'</div><button class="spmic sm tt" data-dq="slow-'+i+'" aria-label="Медленнее">'+TURT+'</button><button class="spmic sm" data-dq="say-'+i+'" aria-label="Озвучить">'+PLAY+'</button></div>';
    if(q.show)h+='<div class="note dqru">'+esc(q.ru)+'</div>';
    h+='<div class="dgbar"><input class="dqin" data-qin="'+i+'" maxlength="300" lang="en" autocomplete="off" placeholder="Ответ по-английски" value="'+esc(q.a)+'"><button class="spmic sm'+(mc?' on':'')+'" data-dq="mic-'+i+'" aria-label="Микрофон">'+MICSVG+'</button></div>';
    h+='<div class="dgrow"><button class="btn" data-dq="wh-'+i+'">'+(wh?'Стоп':'Whisper')+'</button><button class="btn" data-dq="chk-'+i+'"'+(q.busy?' disabled':'')+'>'+(q.busy?'Проверяю…':'Проверить')+'</button></div>';
    if(q.st)h+='<div class="note">'+esc(q.st)+'</div>';
    if(q.res)h+=dqResHtml(q.res);
    h+='</div>';
  });
  return h;
}
function dqPaint(){var l=$('#dqList');if(l)l.innerHTML=dqListHtml()}
function dqHtml(cur){
  var all=dgGet('uye_qsrc')==='all',n=dqWords().length;
  var ex='<div class="dgl">Слова для вопросов</div><div class="chips" style="flex-wrap:wrap;overflow:visible"><button class="chip'+(all?'':' on')+'" data-dq="src-today">Выучены сегодня</button><button class="chip'+(all?' on':'')+'" data-dq="src-all">Все выученные</button></div>';
  var h=dgSetHtml(cur,ex);
  if(n<5)h+='<div class="panelc"><div class="note">'+(all?'В выученных':'Сегодня выучено')+' слов: '+n+'. Выучи ещё '+(5-n)+', и появятся 10 вопросов с этими словами.</div></div>';
  else h+='<button class="btn" data-dq="gen" style="margin-top:8px">Получить 10 вопросов</button><div class="note" style="text-align:center">'+(all?'Слов в выученных':'Выучено сегодня')+': '+n+'</div>';
  return h+'<div id="dqList">'+dqListHtml()+'</div>';
}
$('#pgSpeak').addEventListener('click',function(e){
  var b=e.target.closest('[data-dq]');if(!b)return;var a=b.getAttribute('data-dq'),m=a.match(/^(\w+)-(\d+)$/);
  if(a==='gen'){dgUnlock();dqGen();return}
  if(a==='src-today'||a==='src-all'){dgSet('uye_qsrc',a.slice(4));dq.qs=[];renderSpeak();return}
  if(!m)return;var i=+m[2],k=m[1],q=dq.qs[i];if(!q)return;
  if(k==='tr'){q.show=!q.show;dqPaint()}
  else if(k==='say'){dgUnlock();var t=dg.tts;dg.tts=true;dgSay(q.en);dg.tts=t}
  else if(k==='slow'){dgUnlock();dgSlow(q.en,null,true)}
  else if(k==='mic')dqMic(i);
  else if(k==='wh')dqWh(i);
  else if(k==='chk')dqChk(i);
});
$('#pgSpeak').addEventListener('input',function(e){var t=e.target;if(t&&t.getAttribute&&t.getAttribute('data-qin')!==null){var q=dq.qs[+t.getAttribute('data-qin')];if(q){q.a=t.value;q.src='typed'}}});
function dgVm(){return dgGet('uye_vm')==='cloud'?'cloud':'sys'}
function dgTnChips(){
  var h='<div class="note">Времена (можно выбрать несколько)</div><div class="chips" style="flex-wrap:wrap;overflow:visible">';
  DGT.forEach(function(t){h+='<button class="chip'+(dg.tn.indexOf(t[0])>-1?' on':'')+'" data-dg="tn-'+t[0]+'">'+t[1]+'</button>'});
  return h+'</div>';
}
function dgSetHtml(cur,extra){
  var h='<button class="btn" data-dg="set" style="margin-top:4px">Настройки '+(dg.so?'▴':'▾')+'</button>';
  if(!dg.so)return h;
  var vm=dgVm(),L=function(t){return '<div class="dgl">'+t+'</div>'},C='<div class="chips" style="flex-wrap:wrap;overflow:visible">';
  h+='<div class="panelc dgset">';
  if(extra)h+=extra;
  else{
    h+=L('Уровень')+C;['A1','A2','B1','B2'].forEach(function(k){h+='<button class="chip'+(dg.lv===k?' on':'')+'" data-dg="lv-'+k+'">'+k+'</button>'});
    h+='</div>'+L('Собеседник')+C;Object.keys(PERS).forEach(function(k){h+='<button class="chip'+(dg.pers===k?' on':'')+'" data-dg="pe-'+k+'">'+PERS[k].n+'</button>'});
    h+='</div>';
  }
  h+=L('Голос')+C+'<button class="chip'+(vm==='sys'?' on':'')+'" data-dg="vm-sys">Только голос устройства</button><button class="chip'+(vm==='cloud'?' on':'')+'" data-dg="vm-cloud">Только Groq</button></div>'+dgVoiceSel(cur);
  if(!extra){
    h+=L('Режим')+C+'<button class="chip'+(dg.hide?' on':'')+'" data-dg="hide">На слух</button><button class="chip'+(dg.live?' on':'')+'" data-dg="live">Живой чат</button>'+(ISTOUCH?'<button class="chip'+(dg.kb?' on':'')+'" data-dg="micm">Микрофон: клавиатура</button>':'')+'</div>';
  }
  h+=L('Нейросеть')+C;dgHave().forEach(function(p){h+='<button class="chip'+(cur===p?' on':'')+'" data-dg="pv-'+p+'">'+PROV[p].n+'</button>'});
  h+='<button class="chip" data-dg="keys">+ ключи</button>'+(dgHave().length>1?'<button class="chip'+(dg.auto?' on':'')+'" data-dg="auto">Автопереключение</button>':'')+'</div>'+dgModelSel(cur);
  return h+'</div>';
}
function dgHtml(){
  if(!dgOpen())return '<div class="panelc" style="margin-top:8px;text-align:center"><h3 data-dg="dev">Диалог</h3><div class="note">Этот раздел в разработке.</div></div>';
  if(!dgHave().length||dg.showKeys)return dgWarn()+'<div class="panelc" style="margin-top:8px"><h3>Собеседники</h3><div class="note">Нужен бесплатный ключ Groq (console.groq.com/keys). Ключ хранится только в этом браузере, а сообщения уходят сервису Groq.</div>'+(dgHave().length?'<button class="btn" data-dg="keysclose">Назад к диалогу</button>':'')+'</div>'+dgKeysHtml();
  var cur=dgCur(),h='<div id="dgRoot">'+dgWarn()+'<div class="chips" style="margin-top:8px"><button class="chip'+(dg.mode==='chat'?' on':'')+'" data-dg="md-chat">Диалог</button><button class="chip'+(dg.mode==='tenses'?' on':'')+'" data-dg="md-tenses">По временам</button><button class="chip'+(dg.mode==='quiz'?' on':'')+'" data-dg="md-quiz">10 вопросов</button></div>';
  if(dg.mode==='quiz')return h+dgTnChips()+dqHtml(cur)+'</div>';
  if(dg.mode==='tenses')h+=dgTnChips();
  else{h+='<div class="note">Тема</div><div class="chips" style="flex-wrap:wrap;overflow:visible">';Object.keys(DGS).forEach(function(k){h+='<button class="chip'+(dg.sc===k?' on':'')+'" data-dg="sc-'+k+'">'+DGS[k][0]+'</button>'});h+='</div>'}
  h+=dgSetHtml(cur);
  var st=dg.m.length||dg.busy;
  h+='<div id="dgMsgs"></div><div class="note" id="dgTe" style="color:var(--red)"></div><div id="dgLow"'+(st?'':' style="display:none"')+'><div class="dgbar"><input id="dgIn" maxlength="600" lang="en" placeholder="'+(dg.kb?'Напиши или продиктуй клавиатурой':'Напиши или скажи по-английски')+'" autocomplete="off"><button class="spmic sm" id="dgMic" data-dg="mic" aria-label="Микрофон">'+MICSVG+'</button><button class="spmic sm" id="dgSend" data-dg="send" aria-label="Отправить"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button></div><div class="spst" id="dgSt" style="text-align:center"></div><div class="dgrow"><button class="btn" data-dg="new">Новый диалог</button><button class="btn" data-dg="sum">Итог</button><button class="btn" data-dg="tts">Озвучка: '+(dg.tts?'вкл':'выкл')+'</button></div></div></div>';
  return h;
}
function dgPaint(){
  if(!$('#dgRoot'))return;
  var lw=$('#dgLow');if(lw)lw.style.display=(dg.m.length||dg.busy)?'':'none';
  var m=$('#dgMsgs');if(m)m.innerHTML=dgMsgsHtml();
  var b=$('#dgMic');if(b){b.classList.toggle('on',dg.on);b.classList.toggle('pend',!!dg.tdel)}
  var st=$('#dgSt');if(st)st.textContent=dg.busy?'Собеседник печатает…':(dg.tdel?'Включаю микрофон…':(dg.on?'Слушаю… нажми ещё раз, когда закончишь':''));
  var sb=$('#dgSend');if(sb)sb.disabled=dg.busy;
  var cu=dgCur();Array.prototype.forEach.call(document.querySelectorAll('[data-dg^="pv-"]'),function(x){x.classList.toggle('on',x.getAttribute('data-dg')==='pv-'+cu)});
  dgFillSv();
  var pg=$('#pgSpeak');if(pg&&dg.m.length)pg.scrollTop=pg.scrollHeight;
}
$('#pgSpeak').addEventListener('click',function(e){
  var b=e.target.closest('[data-dg]');if(!b)return;var a=b.getAttribute('data-dg');
  if(a==='start'||a==='send'||a==='retry'||a==='say'||a==='slow')dgUnlock();
  if(a==='dev'){dgTaps++;if(dgTaps>=7){dgSet('uye_dev','1');dgTaps=0;renderSpeak()}}
  else if(a==='tab-chat'&&sp.tab==='chat'&&dgOpen()){
    var nw=Date.now();dgCT=(nw-dgCL<2000)?dgCT+1:1;dgCL=nw;
    if(dgCT>=7){dgCT=0;dgAbort();dgSet('uye_dev','0');renderSpeak();toast('Раздел спрятан')}
  }
  else if(a==='tab-chat'||a==='tab-tasks'||a==='tab-listen'){dgAbort();spAbort();sp.tab=a==='tab-chat'?'chat':(a==='tab-listen'?'listen':'tasks');renderSpeak()}
  else if(a.indexOf('savekey-')===0)dgCheckP(a.slice(8));
  else if(a.indexOf('delkey-')===0){var pp=a.slice(7);if(PROV[pp]&&confirm('Удалить ключ '+PROV[pp].n+' из этого браузера? Потом его можно вставить заново.')){dgAbort();dgSet(PROV[pp].kk,'');dgSet(PROV[pp].mk,'');if(dgGet('uye_prov')===pp)dgSet('uye_prov','');dg.m=[];dg.sum='';dg.err='';renderSpeak();toast('Ключ удалён')}}
  else if(a==='keys'){dg.showKeys=true;renderSpeak()}
  else if(a==='keysclose'){dg.showKeys=false;renderSpeak()}
  else if(a.indexOf('pv-')===0){dgSet('uye_prov',a.slice(3));dg.err='';renderSpeak()}
  else if(a.indexOf('pe-')===0){if(dg.m.length){toast('Сначала нажми «Новый диалог»');return}dg.pers=a.slice(3);dgSet('uye_pers',dg.pers);Object.keys(PROV).forEach(function(q){dgSet('uye_cv_'+q,'')});dgSet('uye_sv','');renderSpeak()}
  else if(a==='auto'){dg.auto=!dg.auto;dgSet('uye_auto',dg.auto?'1':'0');b.classList.toggle('on',dg.auto)}
  else if(a==='set'){dg.so=!dg.so;renderSpeak()}
  else if(a.indexOf('md-')===0){if(dg.m.length){toast('Сначала нажми «Новый диалог»');return}var mm=a.slice(3);dg.mode=(mm==='tenses'||mm==='quiz')?mm:'chat';dgSet('uye_dmode',dg.mode);renderSpeak()}
  else if(a.indexOf('tn-')===0){if(dg.m.length){toast('Сначала нажми «Новый диалог»');return}var tid=a.slice(3),ts=dg.tn.slice(),ti=ts.indexOf(tid);if(ti>-1){if(ts.length>1)ts.splice(ti,1)}else ts.push(tid);dg.tn=DGT.map(function(t){return t[0]}).filter(function(k){return ts.indexOf(k)>-1});dgSet('uye_tn',JSON.stringify(dg.tn));renderSpeak()}
  else if(a==='mic')dgMic();
  else if(a==='warnok'){dgSet('uye_warn','1');renderSpeak()}
  else if(a==='hide'){dg.hide=!dg.hide;dgSet('uye_hide',dg.hide?'1':'0');b.classList.toggle('on',dg.hide);dgPaint()}
  else if(a==='live'){dg.live=!dg.live;dgSet('uye_live',dg.live?'1':'0');b.classList.toggle('on',dg.live);toast(dg.live?'Живой чат: собеседник отвечает как человек':'Обычный диалог')}
  else if(a==='micm'){dg.kb=!dg.kb;dgSet('uye_mic',dg.kb?'kb':'app');b.classList.toggle('on',dg.kb);var di=$('#dgIn');if(di)di.placeholder=dg.kb?'Напиши или продиктуй клавиатурой':'Напиши или скажи по-английски'}
  else if(a==='rev'){var ri=+b.getAttribute('data-i');dg.rev[ri]=!dg.rev[ri];dgPaint()}
  else if(a==='send'){var i=$('#dgIn'),t=i?i.value.trim():'';if(!t){toast('Сначала напиши или скажи фразу');return}if(dg.busy)return;i.value='';dgSend(t)}
  else if(a==='start'||a==='retry')dgSend('');
  else if(a==='new'){dgAbort();dg.m=[];dg.rev={};dg.sum='';dg.err='';renderSpeak()}
  else if(a==='sum')dgSummary();
  else if(a==='tts'){dg.tts=!dg.tts;dgSet('uye_tts',dg.tts?'1':'0');if(!dg.tts){dgHush()}b.textContent='Озвучка: '+(dg.tts?'вкл':'выкл')}
  else if(a==='say'){var ix=+b.getAttribute('data-i'),m=dg.m[ix];if(m)dgSay(m.t,ix)}
  else if(a==='slow'){var ix2=+b.getAttribute('data-i'),m2=dg.m[ix2];if(m2)dgSlow(m2.t,ix2)}
  else if(a==='vm-sys'||a==='vm-cloud'){dgSet('uye_vm',a.slice(3));renderSpeak()}
  else if(a.indexOf('sc-')===0||a.indexOf('lv-')===0){
    if(dg.m.length){toast('Сначала нажми «Новый диалог»');return}
    if(a.charAt(0)==='s')dg.sc=a.slice(3);else{dg.lv=a.slice(3);dgSet('uye_lv',dg.lv)}
    renderSpeak();
  }
});
$('#pgSpeak').addEventListener('keydown',function(e){
  if(e.key==='Enter'&&e.target&&e.target.id==='dgIn'){e.preventDefault();dgUnlock();var t=e.target.value.trim();if(t&&!dg.busy){e.target.value='';dgSend(t)}}
});
$('#pgSpeak').addEventListener('change',function(e){
  var t=e.target;if(!t)return;
  if(t.id==='dgGv'){dgSet('uye_cv_'+dgCur(),t.value);dgUnlock();dgSay(PREVIEW,null)}
  else if(t.id==='dgSv'){dgSet('uye_sv',t.value);dgSpeakSys(PREVIEW)}
  else if(t.id==='dgGm'){dgSet(PROV[dgCur()].mk,t.value);toast('Модель: '+t.value)}
});
try{if('speechSynthesis' in window)speechSynthesis.addEventListener('voiceschanged',dgFillSv)}catch(e){}
/* старый ключ OpenRouter больше не нужен */
dgSet('uye_k_or','');dgSet('uye_m_or','');
/* ключи Gemini и ChatGPT больше не нужны: стираем из браузера */
['uye_gk','uye_gm','uye_k_oai','uye_m_oai','uye_cv_gem','uye_cv_oai'].forEach(function(k){dgSet(k,'')});
document.addEventListener('visibilitychange',function(){if(document.hidden)dgAbort()});
/* строки с кнопками листаются мышью: перетаскиванием и колесом */
(function(){
  var drag=null,sup=false;
  document.addEventListener('pointerdown',function(e){
    if(e.pointerType!=='mouse'||e.button!==0)return;
    var c=e.target.closest&&e.target.closest('.chips');
    if(!c||c.scrollWidth<=c.clientWidth+2)return;
    drag={c:c,x:e.clientX,l:c.scrollLeft,m:false};
  });
  window.addEventListener('pointermove',function(e){
    if(!drag)return;var dx=e.clientX-drag.x;
    if(!drag.m&&Math.abs(dx)>5)drag.m=true;
    if(drag.m){drag.c.scrollLeft=drag.l-dx;e.preventDefault()}
  });
  window.addEventListener('pointerup',function(){if(drag&&drag.m){sup=true;setTimeout(function(){sup=false},0)}drag=null});
  document.addEventListener('click',function(e){if(sup){e.stopPropagation();e.preventDefault()}},true);
  document.addEventListener('wheel',function(e){
    var c=e.target.closest&&e.target.closest('.chips');
    if(!c||c.scrollWidth<=c.clientWidth+2||Math.abs(e.deltaY)<=Math.abs(e.deltaX))return;
    var mx=c.scrollWidth-c.clientWidth;
    if((e.deltaY>0&&c.scrollLeft>=mx-1)||(e.deltaY<0&&c.scrollLeft<=0))return;
    c.scrollLeft+=e.deltaY;e.preventDefault();
  },{passive:false});
})();
window.addEventListener('pagehide',dgAbort);

})();
