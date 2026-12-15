const play='<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M4 3Q4 1.4 5.5 2.1L17 9Q18.4 10 17 11L5.5 17.9Q4 18.6 4 17Z"/></svg>';
const detail='<svg viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" fill="none" aria-hidden="true"><rect x="3" y="2" width="14" height="16" rx="2"/><path d="M7 6H13M7 10H13M7 14H10"/></svg>';
const $=s=>document.querySelector(s),dialog=$("dialog"),content=$("#content");
function buttons(i){return '<div class="controls"><button class="play" data-video="'+i+'" aria-label="'+data[i].name+' 教學影片">'+play+'教學影片</button><button data-details="'+i+'" aria-label="'+data[i].name+' 詳解">'+detail+'詳解</button></div>'}

const lessons = {};
const labels='一 二 三 四 五 六 七 八 九 十 十一 十二 十三'.split(' ');
const pages=Array.from(document.querySelectorAll('.pages a'),a=>Number(a.hash.slice(5)));
const bookTitle=document.title;
function escapeMarkup(s){return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}
function safeFields(v){
 if(Array.isArray(v))return v.map(safeFields);
 if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,safeFields(x)]));
 return typeof v==='string'?escapeMarkup(v):v;
}
let activePage=0, data=[];
function group(g,wide){
  const label=g.label, desc=g.sub;
  const first=data[g.items[0]];
  const layout=(wide?' wide':'')+(g.items.length===1?' single':'')+(g.items.some(i=>data[i].w>225)?' longline':'');
  const heading=g.head?'<img width="'+g.hw+'" src="'+g.head+'" alt="'+first.instruction+'">':'';
  const list=g.items.map(i=>{
    const u=data[i];
    return '<div class="row"><img width="'+u.w+'" src="'+u.q+'" alt="'+u.problem+'">'+buttons(i)+'</div>';
  }).join('');
  return '<article class="'+layout+'"><div class="top"><h3>'+label+'</h3><span>'+desc+'</span></div>'+heading+list+'</article>';
}
const link=n=>'#page'+n;
function render(page){
  if(activePage!==page)return;
  const book=lessons[page];
  data=safeFields(book.units);
  document.title=book.title+'｜'+bookTitle+'・第 '+page+' 頁';
  $('.page').textContent='講義第 '+page+' 頁';
  $('h1').textContent=book.title;
  $('.hero p').textContent=book.tip;
  $('#lessons').innerHTML=safeFields(book.sections).map(s=>{
    const label=s.pp?'配合課本 P.'+s.pp:'';
    const table=s.table?'<img class="originalTable" src="'+s.table+'" alt="原題表格，請依下列各欄的 x 值代入兩個代數式">':''
    if(s.table)delete s.groups[0].head
    const cards=s.groups.map(g=>group(g,s.groups.length===1)).join('');
    return '<section><div class="section"><b>熟練'+labels[s.no-1]+'</b><h2>'+s.title+'</h2><small>'+label+'</small><button data-drill="'+(s.no-1)+'" aria-label="熟練'+labels[s.no-1]+' 類題練習">類題練習 <span aria-hidden="true">↻</span></button></div>'+table+'<div class="grid">'+cards+'</div></section>';
  }).join('');
  $('#lessons').setAttribute('aria-busy','false');
  const turn=(n,title)=> !pages.includes(n) ? '<a aria-disabled="true">'+title+'</a>' : '<a href="'+link(n)+'">'+title+'</a>';
  $('#pager').innerHTML=turn(pages[pages.indexOf(page)-1],'‹ 上一頁')+'<strong>第 '+page+' 頁 · '+data.length+' 題</strong>'+turn(pages[pages.indexOf(page)+1],'下一頁 ›');
  $('footer').textContent=bookTitle+'　／　'+page;
  window.scrollTo(0,0);
}
function navigate(){
  if(dialog.open)dialog.close();
  const page=pages.find(n=>link(n)===location.hash)??pages[0];
  activePage=page;
  document.querySelectorAll('.pages a').forEach(a=>{
    if(a.hash===link(page))a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  if(lessons[page])return render(page);
  $('#lessons').setAttribute('aria-busy','true');
  $('#lessons').textContent='正在開啟第 '+page+' 頁…';
  const script=document.createElement('script');
  script.src='work/solutions/page'+page+'.js';
  script.onload=()=>render(page);
  script.onerror=()=>{if(activePage===page)$('#lessons').textContent='找不到本頁的題目，請確認 work 資料夾與首頁放在一起。'};
  document.head.appendChild(script);
}
function move(s){
 if(!s.cue)return '';
 const right=s.cue.includes('→'),parts=s.cue.split(right?'→':'←');
 const color=(v,green)=>green?'<b>'+v+'</b>':v;
 return '<div class="move">'+color(parts[0],!right)+(right?' → ':' ← ')+color(parts[1],right)+'</div>';
}
function formula(s){if(s.parts)return s.parts.map((x,n)=>'<img width="225" src="'+x+'" alt="'+s.alt+'（'+(n+1)+'）">').join('');return '<img src="'+s.img+'" width="'+s.width+'" alt="'+s.alt+'">'}
function show(i,movie){
 const u=data[i];dialog.classList.toggle('movie',movie);
 $("#dialogtitle").textContent=lessons[activePage].units[i].name+'｜'+(movie?'教學影片':'詳解');
 if(movie){
 content.innerHTML='<video playsinline aria-label="'+u.name+' 教學影片"></video><div class="transport"><button id="pause">播放</button><input id="seek" aria-label="播放進度" type="range" min="0" max="100" step="0.1" value="0"><span id="elapsed"></span><button id="full">全螢幕</button></div><div class="jump"><button id="prev">上一步</button><span></span><button id="next">下一步</button></div><div id="caption" aria-live="polite"></div>';
 const v=$('video');
 v.onerror=()=>{if(v.hasAttribute('src')) $('#caption').classList.add('failure'); if(v.hasAttribute('src')) $('#caption').textContent='無法播放影片，請確認網頁與 work 資料夾放在一起。'};
 v.src=u.video;
 let j=-1,lastReveal=false;
 let lastState=false;const pause=$('#pause'),seekbar=$('#seek'),elapsed=$('#elapsed'),full=$('#full');
 const fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
 function togglePlay(){if(v.paused){v.play().catch(()=>{})}else v.pause()}
 pause.onclick=togglePlay;v.onclick=togglePlay;
 v.onplay=()=>pause.textContent='暫停';v.onpause=()=>pause.textContent=v.ended?'重播':'播放';
 v.onended=()=>pause.textContent='重播';
 seekbar.max=u.duration;seekbar.oninput=()=>{v.currentTime=+seekbar.value;update()};
 if(!document.fullscreenEnabled&&!v.webkitEnterFullscreen)full.hidden=true;
 full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.fullscreenEnabled)await content.requestFullscreen();else v.webkitEnterFullscreen()}catch(e){if(v.webkitEnterFullscreen)v.webkitEnterFullscreen()}};
 content.onfullscreenchange=()=>{full.textContent=document.fullscreenElement?'退出':'全螢幕'};
 
 function update(){seekbar.value=v.currentTime;elapsed.textContent=fmt(v.currentTime)+' / '+fmt(u.duration);const n=Math.max(0,u.steps.filter(s=>v.currentTime+0.025>=s.start).length-1);
 const base=u.steps[n],shown=v.currentTime+.025>=base.reveal;
 const partial=(base.extra||[]).filter(step=>step.start<=v.currentTime+.025).pop();
 const s=shown?base:(partial||base),revealed=shown||!!partial;
 if(n===j&&lastReveal===s && lastState===revealed)return;
 j=n;lastReveal=s;lastState=revealed;$('#prev').disabled=j===0;$('#next').disabled=j===u.steps.length-1;
 $('.jump span').textContent=(j+1)+' / '+u.steps.length+'　'+(revealed?s.title:'想一想');
 $('#caption').innerHTML=revealed?formula(s)+move(s)+'<p>'+s.desc+'</p>':'<p class="focus">'+s.prompt+'</p>'}
 function seek(d){if(!u.steps[j+d])return;v.currentTime=u.steps[j+d].start+0.02;update();v.play().catch(()=>{})}
 $('#prev').onclick=()=>seek(-1);$('#next').onclick=()=>seek(1);
 v.ontimeupdate=update;v.onseeked=update;update();v.play().catch(()=>{});
 }else{
 content.innerHTML='<div class="origin"><img width="'+u.ow+'" src="'+u.orig+'" alt="'+u.instruction+u.problem+'"></div>'+(u.inverse?inverseExample():u.translation?wordMap(u):u.steps.map((s,j)=>'<div class="step"><span class="num">'+(j+1)+'</span><div><h3>'+s.title+'</h3>'+formula(s)+move(s)+'<p>'+s.desc+'</p></div></div>').join(''))
 }
 dialog.showModal();dialog.scrollTop=0
}

$('#lessons').addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!b)return;
 if(b.hasAttribute('data-video'))show(+b.dataset.video,true);
 if(b.hasAttribute('data-details'))show(+b.dataset.details,false);
});
window.addEventListener('hashchange',navigate);
navigate();
$('.close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
dialog.onclose=()=>{if(dialog.open)return;content.onfullscreenchange=null;const v=$('video');if(v){v.ontimeupdate=v.onseeked=v.onerror=null;v.pause();v.removeAttribute('src');v.load()}content.replaceChildren()};


// 每個熟練單元共用一個入口；一輪涵蓋組內所有小題的練習重點。
const drill=(()=>{
 const pick=a=>a[Math.floor(Math.random()*a.length)]
 const mix=a=>{for(let i=a.length-1;i;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
 function make(task,answer,reason,...errors){
 const opts=mix([{value:answer,ok:true},...errors.map(([value,why])=>({value,why}))])
 return {task,answer,reason,opts}
 }
 function generate(t){
 const d=pick([3,4,5,6,7]),n=pick([2,3,4,5,6]),k=pick([7,8,9,10,11]),p=pick([20,30,40,50,60,80])
 const rev='你把除數和被除數交換了。先寫要分的總量，再除以每份的量。'
 const mul='乘法用來求總量。已知總量，想一想裡面有幾份。'
 switch(t){
 case 0:case 1:{
 const up=t===0,s=up?'+':'−',v=up?'x':'y'
 return make('哥哥比小安大 '+d+' 歲。'+(up?'小安今年 x 歲，哥哥今年幾歲？':'哥哥今年 y 歲，小安今年幾歲？'),v+' '+s+' '+d,up?'從小安的年齡加上年齡差，就得到哥哥的年齡。':'從哥哥的年齡減掉年齡差，就得到小安的年齡。',
 [v+(up?' − ':' + ')+d,up?'要找比較大的人，年齡應該增加。':'要找比較小的人，年齡應該減少。'],[d+v,'差幾歲表示相差的量，並不是幾倍。'],[v+' ÷ '+d,'題目給的是年齡差，沒有把年齡平均分成幾份。'])}
 case 2:case 3:return t===2?make('一本筆記本 '+p+' 元，買 x 本要付幾元？',p+'x','一本 '+p+' 元，買 x 本就有 x 份 '+p+' 元，兩者相乘。',['x + '+p,'本數與元不能直接相加，想想買兩本要付幾份錢。'],['x ÷ '+p,'要找的是總價，已經知道買幾本了。'],[p+' ÷ x','這樣會把一本的價錢平分，買越多反而越便宜。']):
 make('一張票 '+p+' 元，小安用 y 元剛好買了幾張？','y ÷ '+p,'總價 ÷ 單價就是張數。每 '+p+' 元可以買一張。',[p+' ÷ y',rev],[p+'y',mul],['y − '+p,'減一次票價只會得到買一張後剩下的錢。'])
 case 4:{
 let r=pick([1.2,1.5,2.3,2.6,3.2])
 return make('簡記　y × (−'+r+')','−'+r+'y','把負號連同數字放到字母前面，省略乘號。',[r+'y','負號也是係數的一部分，不能省略。'],['y − '+r,'括號裡的負號屬於數字，原本的運算是乘法。'],['−'+(r*10)+'y','沒有乘以 10，小數點的位置要保留。'])}
 case 5:return make('簡記　'+Array(d).fill('a').join(' + '),d+'a','一共有 '+d+' 個 a 相加，寫成 '+d+' × a。',['a<sup>'+d+'</sup>','次方表示連乘。再看一次字母之間的運算符號。'],[(d-1)+'a','你可能只數了加號。第一個 a 也算一份。'],['a + '+d,'這裡每一份都是 a，沒有另外加上一個常數。'])
 case 6:case 8:{
 let v=t===6?'x':'a'
 return make('簡記　'+v+' × '+n+' + '+k,n+v+' + '+k,'先處理乘法。把 '+n+' 放到 '+v+' 前面，常數 '+k+' 保持不變。',[(n+k)+v,'只有第一項有字母，不能和常數合併。'],[k+v+' + '+n,'要看誰和字母相乘，不能把加號後面的數拿來當係數。'],[n+v+' + '+(n*k),'原式沒有括號，乘法沒有乘到後面的常數。'])}
 case 7:return make('簡記　y × (−'+(n*d)+') ÷ '+d,'−'+n+'y','先算 −'+(n*d)+' ÷ '+d+' = −'+n+'，保留 y。',[n+'y','負數除以正數仍是負數。'],['−'+(n*d)+'y','還漏了最後的除法。'],['−'+(n*d*d)+'y','最後是除以 '+d+'，不要算成乘法。'])
 case 9:{
 const [a,b]=pick([[2,3],[3,4],[3,5],[4,5],[5,6],[2,5]])
 return make('簡記　x ÷ (−'+a+'/'+b+') × (−'+a+')',b+'x','先乘倒數 −'+b+'/'+a+'，再乘 −'+a+'。負負得正，約掉 '+a+'，剩下 '+b+'x。',['−'+b+'x','有兩個負的因數。相乘時請再檢查符號。'],[a*a+'x/'+b,'你可能直接乘了原分數，除以分數要先改成乘以倒數。'],[a*b+'x','乘倒數之後仍有分母，別忘了約分。'])}
 case 10:{
 const name=['正方形','正五邊形','正六邊形'][n%3],m=n%3+4
 return make(name+'的周長是 x 公分，一條邊長幾公分？','x ÷ '+m,name+'的 '+m+' 條邊等長，把周長平均分成 '+m+' 份。',[m+'x',mul],[m+' ÷ x',rev],['x − '+m,'邊數表示要分成幾份，不能從周長扣掉邊數。'])}
 case 11:return make('每小時行駛 '+p+' 公里，行駛 x 小時的路程是幾公里？',p+'x','每小時走 '+p+' 公里，走 x 小時有 x 份，路程等於速度乘以時間。',['x + '+p,'速度和時間的單位不同，不能相加。'],['x ÷ '+p,'時間越長，應該累積越多份每小時的路程。'],[p+' ÷ x','把速度除以時間會使結果隨時間增加而變小。'])
 case 12:return make('一個二位數的十位是 x，個位是 x − '+d+'，這個數怎麼表示？','10x + (x − '+d+')','十位代表 x 個十，個位的值直接加上去。',['x + (x − '+d+')','十位上的 x 代表 x 個十，要乘以 10。'],['10(x − '+d+') + x','你把十位和個位交換了。乘以 10 的是十位。'],['10x + (x + '+d+')','個位比十位小，要檢查括號裡的符號。'])
 case 13:return make('甲數除以 x，商是 '+k+'，餘數是 '+n+'。甲數是多少？（x > '+n+'）',k+'x + '+n,'被除數 = 除數 × 商 + 餘數。先算 '+k+' 組 x，再加回 '+n+'。',[k+'x','只算出整除的部分，還有餘數沒放回去。'],[k+'x − '+n,'餘數也是原來的一部分，應該加回。'],[n+'x + '+k,'商代表組數，餘數是剩下的量。兩者的位置顛倒了。'])
 }}

// 熟練四至十三。選項與計算錯誤一起洗牌。
function more(t){
 const n=pick([2,3,4,5]),k=pick([6,7,8,9]),d=pick([2,3,4]),v=pick(['x','y'])
 const num=x=>String(x).replace('-','−')
 const poly=(a,b=0,l=v)=>(a===0?'':(a===1?'':a===-1?'−':num(a))+l)+(b===0?'':a===0?num(b):(b<0?' − ':' + ')+Math.abs(b))
 const sign='負數乘正數得負數，請重新檢查符號。',same='字母項和常數要分開合併。',both='括號前面的數也要乘到第二項。'
 const q=(task,a,why,b,e,c,f,h,j)=>({...make(task,String(a),why,[String(b),e],[String(c),f],[String(h),j]),lines:trace(t,n,k,d,v)})
 switch(t){
 case 14:return q('當 x = −'+k+'，求 x + '+n+' 的值。',num(n-k),'把 x 換成 −'+k+'，再往右走 '+n+' 格。',k+n,'代入時要保留負號。',num(-k-n),'加正數要往右走。',k-n,'負數的絕對值比較大，答案應為負。')
 case 15:return q('當 x = −'+n+'，求 −2x − '+k+' 的值。',num(2*n-k),'先算 −2 × (−'+n+') = '+2*n+'，再減 '+k+'。',num(-2*n-k),'負數乘負數得正數。',2*n+k,'最後要減去常數。',2*n,'漏掉了最後的減法。')
 case 16:{let x=5*n,r=9*n;return q('華氏溫度為攝氏溫度的 9/5 倍再加 32。攝氏 '+x+' 度是華氏幾度？',r+32,'代入攝氏溫度，先乘得 '+r+'，再加 32。',r,'還要加上 32。',x+32,'攝氏溫度要先乘以 9/5。',x*9+32,'乘以 9 之後還要除以 5。')}
 case 17:{let c=100*n;return q('成本 '+c+' 元，加五成定價後打八折，售價幾元？',120*n,'先乘 1.5 得到定價 '+150*n+' 元，再乘 0.8。',80*n,'八折要用定價計算，不能直接用成本。',150*n,'這是定價，還沒打折。',30*n,'算到的是折掉的兩成，實付八成。')}
 case 18:return q('化簡　−'+n+' × '+k+v,poly(-n*k),'係數相乘，保留 '+v+'。',poly(n*k),sign,poly(k-n),'這是乘法，不能把係數相加。',poly(-n*k)+'²','只有一個因數含字母，不會變成平方。')
 case 19:return q('化簡　'+2*n+v+' ÷ (−2/3)',poly(-3*n),'改乘 −3/2，分母 2 與 '+2*n+' 約分。',poly(3*n),sign,poly(-6*n),'乘倒數後仍須除以 2。',poly(-n),'倒數的分子 3 也要乘進去。')
 case 20:return q('化簡　'+k+v+' + (−'+n+v+')',poly(k-n),'加負數就是減，係數為 '+k+' − '+n+'。',poly(k+n),'加負數要改成減法。',poly(n-k),'減法順序反了。',poly(k-n)+'²','同類項相加減，字母次方不變。')
 case 21:return q('化簡　'+ink('{'+n+'/5}'+v+'+{'+(10-n)+'/5}'+v),'2'+v,'提出共同的字母，分母保留 5，分子相加得 10。',v,'同分母相加時，分母不能相加。','10'+v,'不要遺漏分母 5。','2'+v+'²','同類項相加只合併係數。')
 case 22:return q('化簡　'+k+v+' + '+n+' − '+n+v+' − '+k,poly(k-n,n-k),'係數為 '+k+' − '+n+'，常數為 '+n+' − '+k+'。',poly(k+n,n-k),'移動同類項時要帶著前面的負號。',poly(k-n,k-n),'常數的減法順序反了。','0',same)
 case 23:return q('化簡　'+n+v+' − (−'+k+v+') + '+d,poly(n+k,d),'減負數等於加正數，再合併字母項。',poly(n-k,d),'減去負數時兩個負號抵消。',poly(n+k+d),same,poly(n+k,-d),'括號外的常數不用變號。')
 case 24:case 25:{let a=t===24?n:-n;return q('去括號　−('+poly(a,-k)+')',poly(-a,k),'括號外的負號代表負一，兩項都要變號。',poly(-a,-k),'第二項負數也要變號。',poly(a,k),'第一項也要乘以負一。',poly(a,-k),'括號前的負號不能直接省略。')}
 case 26:case 27:{let a=t===26?d:-d;return q('展開　'+num(a)+'('+poly(n,-k)+')',poly(a*n,-a*k),'把 '+num(a)+' 分別乘 '+n+v+' 和 −'+k+'。',poly(a*n,-k),both,poly(a*n,a*k),'括號內第二項是負數，請帶著負號相乘。',poly(n,-a*k),'第一項也要乘以括號外的數。')}
 case 28:return q('化簡　'+k+v+' − '+n+'('+v+' − 2)',poly(k-n,2*n),'先把 −'+n+' 乘進去，得到 −'+n+v+' + '+2*n+'，再合併。',poly(k-n,-2*n),'負數乘負數得正數。',poly(k+n,2*n),'乘進去的是負數，第一項要減。',poly(k-n,-2),both)
 case 29:return q('化簡　'+n+'('+v+' + 2) + '+k+v,poly(n+k,2*n),'先分配，再把 '+n+v+' 和 '+k+v+' 相加。',poly(n+k,2),both,poly(n,2*n),'不要漏了括號外最後一項。',poly(n+k+2*n),same)
 case 30:return q('化簡　('+2*n+v+' + '+2*k+') ÷ 2',poly(n,k),'括號內的每一項都要除以 2。',poly(n,2*k),'常數也要除以 2。',poly(2*n,k),'第一項也要除以 2。',poly(4*n,4*k),'除以 2 是乘以二分之一。')
 case 31:return q('化簡　'+k+v+' + [−'+n+v+' − ('+v+' − 2)]',poly(k-n-1,2),'先將小括號改成 −'+v+' + 2，再合併係數。',poly(k-n-1,-2),'小括號前的減號也要作用在 −2 上。',poly(k-n+1,2),'小括號內第一項要變負。',poly(k+n-1,2),'中括號前是加號，要保留第一項的負號。')
 case 32:return q('三個連續偶數中最小的是 '+v+'，求三數和。','3'+v+' + 6','列出 '+v+'、'+v+' + 2、'+v+' + 4，相加得到三份字母與常數 6。','3'+v+' + 3','相鄰偶數相差 2。','3'+v,'最小的數已知，後兩數都比它大。',v+' + 4','這是最大的偶數，還要求三數之和。')
 case 33:return q('每天用去 x + '+k+' 元，連續 '+n+' 天共用多少元？',poly(n,n*k,'x'),'每天的金額要整體乘以 '+n+'。',poly(n,k,'x'),both,poly(1,n*k,'x'),'每天都有一份 x。',poly(n,n+k,'x'),'每天都有相同的常數費用，要用乘法。')
 case 34:return q('梯形上底 x + '+n+'、下底 x + '+k+'、高 4，求面積。',poly(4,2*(n+k),'x'),'兩底和為 2x + '+(n+k)+'，乘高再除以 2，等於整體乘 2。',poly(8,4*(n+k),'x'),'乘高後還要除以二。',poly(2,n+k,'x'),'目前只算了兩底和。',poly(4,n+k,'x'),both)
 case 36:return q('化簡　'+k+'('+v+' − 2) − '+n+'('+v+' − 1)',poly(k-n,n-2*k),'先分配第一組，再把第二組前的負數乘進去。負數乘負數得正數。',poly(k-n,-n-2*k),'負數乘負一，乘積應為正。',poly(k+n,n-2*k),'第二組的係數要帶著前面的減號。',poly(k-n,n-2),'第一組的常數也要乘以括號外的數。')
 case 37:{
 const f=(a,b=6)=>ink('{'+v+'-'+a+'/'+b+'}')
 return q('化簡　'+ink('{'+v+'-'+k+'/2}-{'+v+'-'+n+'/3}'),f(3*k-2*n),'分母的最小公倍數是 6。先分別擴分，再合併分子。負二乘負數得正數。',f(3*k+2*n),'第二組的負數也要乘以負二。',f(3*k-2*n,5),'通分要找最小公倍數，不能相加兩個分母。',f(k-n),'擴分時，分子的每一項都要乘到。')}
 case 35:return q('梯形四邊為 x、x + 2、'+k+'、'+k+'，周長是多少？',poly(2,2*k+2,'x'),'四邊相加，兩個 x 合併，常數加起來是 '+(2*k+2)+'。',poly(2,k+2,'x'),'兩條腰都要算進去。',poly(2,2*k,'x'),'第二條邊還有常數 2。',poly(1,2*k+2,'x'),'兩條底都含有 x。')
 }
}


 const groups=[[0,1,2,3],[4,5,6,7,8,9],[10,11,12,13],[14,15],[16,17],[18,19],[20,21],[22,23],[24,25],[26,27],[28,29,36],[30,31,37],[32,33,34,35]],bags=groups.map(()=>[]),last=[],previous=[]
 function next(g){
 if(!bags[g].length){bags[g]=mix([...groups[g]]);if(bags[g].at(-1)===last[g])bags[g].reverse()}
 const id=bags[g].pop();last[g]=id
 let q
 for(let i=0;i<30;i++){
  q=id<14?generate(id):more(id)
  if(q.task!==previous[g])break
 }
 previous[g]=q.task
 return q
 }
 function open(g){
 let index=0
 dialog.classList.remove('movie')
 $('#dialogtitle').textContent='熟練'+(labels[g])+'｜類題練習'
 function showNext(){
 const q=next(g)
 content.innerHTML='<section class="quiz"><div class="qtop"><b>第 '+(++index)+' 題</b>四選一 · 單選</div><div class="qeq">'+q.task+'</div><div class="opts">'+q.opts.map((o,i)=>'<button><b>'+'ABCD'[i]+'</b><span>'+o.value+'</span></button>').join('')+'</div><div class="reply" role="status"></div><div class="qfoot"><button class="explain">看解題步驟</button><button class="another">再出一題 ↻</button></div></section>'
 const opts=[...content.querySelectorAll('.opts button')],reply=$('.reply')
 function reveal(win){
 opts.forEach((b,i)=>{b.disabled=true;if(q.opts[i].ok)b.classList.add('right')})
 $('.explain').hidden=true
 reply.className='reply solution'
 reply.innerHTML='<strong>'+(win?'答對了！':'正確答案為 ')+q.answer+'</strong><p>'+q.reason+'</p>'
 if(q.lines?.length){
 reply.insertAdjacentHTML('beforeend','<div class="working">'+q.lines.map(x=>'<div>'+ink(x)+'</div>').join('')+'<div>＝ '+q.answer+'</div></div>')
 arrows(reply)
 }
 reply.scrollIntoView({block:'nearest'})
 }
 opts.forEach((b,i)=>b.onclick=()=>{
 let o=q.opts[i];if(o.ok)return reveal(true)
 b.classList.add('wrong')
 reply.className='reply retry';reply.innerHTML='<strong>再想一想 · 選項 '+'ABCD'[i]+'</strong><p>'+o.why+'</p><small>可以改選其他答案。</small>'
 reply.scrollIntoView({block:'nearest'})
 })
 $('.explain').onclick=()=>reveal(false)
 $('.another').onclick=showNext
 dialog.scrollTop=0
 if(dialog.open)opts[0].focus({preventScroll:true})
 }
 showNext();dialog.showModal()
 }
 return {open,next,generate,more}
})()
$('#lessons').addEventListener('click',e=>{
 const b=e.target.closest('[data-drill]')
 if(b)drill.open(Number(b.dataset.drill))
})

function wordMap(u){
 const words=['媽媽','比','小妍','大','23 歲'],terms=['媽媽','=','<i>x</i>','+','23']
 return '<section class="wordmap"><h3>一對一翻譯法</h3><div class="pairs">'+words.map((w,j)=>'<div>'+w+'<span>↓</span><b>'+terms[j]+'</b></div>').join('')+'</div>'+words.map((w,j)=>'<div class="why"><b>'+w+' → '+terms[j]+'</b><span>'+u.steps[j].desc+'</span></div>').join('')+'<div class="translated">媽媽 = <i>x</i> + 23<p>所以空格填入 <strong><i>x</i> + 23</strong>。</p></div></section>'
}

function inverseExample(){
 const pair=(a,b)=>'<div>'+a+'<span>↓</span><b>'+b+'</b></div>'
 return '<section class="wordmap inverse"><h3>① 一對一翻譯法</h3><div class="pairs">'+
 pair('媽媽','<i>y</i>')+pair('比','=')+pair('小妍','小妍')+pair('大','+')+pair('23 歲','23')+
 '</div><p>媽媽今年是 <i>y</i> 歲。要求的是小妍的年齡，所以「小妍」先保留不變。</p>'+
 '<h3>② 用數字看懂逆運算</h3>'+
 '<div class="why"><b>50 = 某數 + 20</b><span>某數加上 20，才得到 50。</span></div>'+
 '<div class="why"><b>某數 = 50 <em>− 20</em></b><span>要找回原來的數，就從 50 減去剛才加上的 20。</span></div>'+
 '<div class="why"><b>某數 = 30</b><span>檢查一下，30 + 20 = 50。</span></div>'+
 '<h3>③ 對照原題，照同樣的方式倒推</h3><div class="pairs">'+
 pair('50','<i>y</i>')+pair('=','=')+pair('某數','小妍')+pair('+','+')+pair('20','23')+
 '</div><p>小妍的年齡加上 23，得到媽媽的年齡 <i>y</i>。倒過來，就從 <i>y</i> 減去 23。</p>'+
 '<div class="translated">小妍 = <i>y</i> − 23<p>所以空格填入 <strong><i>y</i> − 23</strong>。</p></div></section>'
}

function ink(x){
return '<span class="mathline">'+x.replaceAll('-','−').replace(/\{([^{}\/]+)\/([^{}]+)\}/g,'<span class="frac"><span>$1</span><span>$2</span></span>').replace(/@([^;@]+);([^;@]+);([^@]+)@/g,'<span class="arc"><span class="fac">$1</span>(<span class="one">$2</span><span class="two">$3</span>)</span>').replace(/~([^~]+)~/g,'<span class="one">$1</span>').replace(/\^([^^]+)\^/g,'<span class="two">$1</span>')+'</span>'}
function arrows(box){
for(const el of box.querySelectorAll('.arc')){
el.querySelector('svg')?.remove()
const r=el.getBoundingClientRect(),f=parseFloat(getComputedStyle(el).fontSize)
if(!r.width)continue
function pos(c){let b=el.querySelector(c).getBoundingClientRect();return [b.left-r.left+b.width/2,b.top-r.top+f*.08]}
let [x,y]=pos('.fac'),svg=''
for(let j of [1,0]){
let [a,b]=pos(j?'.two':'.one'),h=j?-.19*f:.55*f,color=j?'#b54208':'#0062bd'
let s=x+(j?-.09:.09)*f
svg+='<path fill="none" stroke="'+color+'" stroke-width="'+f*.06+'" d="M'+s+' '+y+' C'+s+' '+h+' '+a+' '+h+' '+a+' '+(b-.19*f)+'"/><path fill="'+color+'" d="M'+a+' '+b+' l'+(-.13*f)+' '+(-.28*f)+' h'+(.26*f)+'Z"/>'
}
el.insertAdjacentHTML('beforeend','<svg aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%;overflow:visible" viewBox="0 0 '+r.width+' '+r.height+'">'+svg+'</svg>')
}}

function trace(t,n,k,d,v){
const m=n+v,b=k+v
switch(t){
case 16:return ['y={9/5}×'+5*n+'+32','y='+9*n+'+32']
case 20:return ['('+k+'-'+n+')'+v]
case 21:return ['({'+n+'/5}+{'+(10-n)+'/5})'+v,'{10/5}'+v]
case 22:return ['('+k+'-'+n+')'+v+'+('+n+'-'+k+')']
case 23:return ['('+n+'+'+k+')'+v+'+'+d]
case 24:case 25:return ['@(-1);'+(t===24?'':'-')+m+';-'+k+'@']
case 26:case 27:return ['@'+(t===26?d:-d)+';'+m+';-'+k+'@']
case 28:return [b+'@-'+n+';'+v+';-2@',b+'-'+m+'+'+2*n,'('+k+'-'+n+')'+v+'+'+2*n]
case 29:return ['@'+n+';'+v+';+2@+'+b,m+'+'+2*n+'+'+b,'('+n+'+'+k+')'+v+'+'+2*n]
case 30:return ['@{1/2};'+2*n+v+';+'+2*k+'@']
case 31:return [b+'+[-'+m+'@-;'+v+';-2@]',b+'+[-'+m+'-'+v+'+2]','('+k+'-'+n+'-1)'+v+'+2']
case 33:return ['@'+n+';x;+'+k+'@']
case 34:return ['(x+'+n+'+x+'+k+')×4÷2','@2;2x;+'+(n+k)+'@']
case 36:return ['@'+k+';'+v+';-2@-'+n+'('+v+'-1)',b+'-'+2*k+'@-'+n+';'+v+';-1@',b+'-'+2*k+'-'+m+'+'+n,'('+k+'-'+n+')'+v+'+(-'+2*k+'+'+n+')']
case 37:return ['[2,3]=6','{3('+v+'-'+k+')/6}-{2('+v+'-'+n+')/6}','{@3;'+v+';-'+k+'@-2('+v+'-'+n+')/6}','{3'+v+'-'+3*k+'@-2;'+v+';-'+n+'@/6}','{3'+v+'-'+3*k+'-2'+v+'+'+2*n+'/6}']
default:return []
}}

