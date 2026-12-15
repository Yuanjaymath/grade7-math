const play='<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M4 3Q4 1.4 5.5 2.1L17 9Q18.4 10 17 11L5.5 17.9Q4 18.6 4 17Z"/></svg>';
const detail='<svg viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" fill="none" aria-hidden="true"><rect x="3" y="2" width="14" height="16" rx="2"/><path d="M7 6H13M7 10H13M7 14H10"/></svg>';
const $=s=>document.querySelector(s),dialog=$("dialog"),content=$("#content");
function buttons(i){return '<div class="controls"><button class="play" data-video="'+i+'" aria-label="'+data[i].name+' 解題影片">'+play+'解題影片</button><button data-details="'+i+'" aria-label="'+data[i].name+' 詳解">'+detail+'詳解</button></div>'}

const lessons = {};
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
    return '<div class="row" data-question="'+u.problem+'"><img width="'+u.w+'" src="'+u.q+'" alt="'+u.problem+'">'+buttons(i)+'</div>';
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
    const cards=s.groups.map(g=>group(g,s.groups.length===1)).join('');
    return '<section><div class="section"><b>'+s.no+'</b><h2>'+s.title+'</h2><small>'+label+'</small></div><div class="grid">'+cards+'</div></section>';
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
 $("#dialogtitle").textContent=lessons[activePage].units[i].name+'｜'+(movie?'解題影片':'詳解');
 if(movie){
 content.innerHTML='<video playsinline aria-label="'+u.name+' 解題影片"></video><div class="transport"><button id="pause">播放</button><input id="seek" aria-label="播放進度" type="range" min="0" max="100" step="0.1" value="0"><span id="elapsed"></span><button id="full">全螢幕</button></div><div class="jump"><button id="prev">上一步</button><span></span><button id="next">下一步</button></div><div id="caption" aria-live="polite"></div>';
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
 
 function update(){seekbar.value=v.currentTime;elapsed.textContent=fmt(v.currentTime)+' / '+fmt(u.duration);const n=Math.max(0,u.timeline.filter(s=>v.currentTime+0.025>=s.start).length-1);
 const base=u.timeline[n],shown=v.currentTime+.025>=base.reveal;
 const partial=(base.extra||[]).filter(step=>step.start<=v.currentTime+.025).pop();
 const s=shown?base:(partial||base),revealed=shown||!!partial;
 if(n===j&&lastReveal===s && lastState===revealed)return;
 j=n;lastReveal=s;lastState=revealed;$('#prev').disabled=j===0;$('#next').disabled=j===u.timeline.length-1;
 $('.jump span').textContent=(j+1)+' / '+u.timeline.length+'　'+(revealed?s.title:'想一想');
 $('#caption').innerHTML=revealed?(s.img?formula(s):'')+'<p>'+s.desc+'</p>':'<p class="focus">'+s.prompt+'</p>'}
 function seek(d){if(!u.timeline[j+d])return;v.currentTime=u.timeline[j+d].start+0.02;update();v.play().catch(()=>{})}
 $('#prev').onclick=()=>seek(-1);$('#next').onclick=()=>seek(1);
 v.ontimeupdate=update;v.onseeked=update;update();v.play().catch(()=>{});
 }else{
 const names=lessons[activePage].phases,s=u.steps,k=u.k;
 const row=t=>'<div class="calc"><strong>'+t.title+'</strong>'+formula(t)+'<p>'+t.desc+'</p></div>';
 const compare='<div class="compare"><div><b>等號左邊</b><p>'+u.left+'</p><em>'+u.lhs+'</em></div><div><b>等號右邊</b><p>'+u.right+'</p><em>'+u.rhs+'</em></div></div>';
 const phases=[[()=>'<p>'+u.read+'</p>'],[()=>row(s[0])],
 [...s.slice(1,k).map(t=>()=>row(t)),()=>compare,()=>row(s[k])],
 s.slice(k+1,-1).map(t=>()=>row(t)),[()=>row(s.at(-1))+'<p class="answer">答　'+u.answer+'</p>']];
 const origin='<div class="origin" data-question="'+u.problem+'"><img width="'+u.ow+'" src="'+u.orig+'" alt="'+u.problem+'"></div>';
 let n=0,m=0;
 function part(i,count){
 const a=phases[i];
 return '<section class="phase"><h3><span>'+ (i+1)+'</span>'+names[i]+'</h3>'+
 (i===2?'<p>列方程式，就是用兩種不同的方法描述同一件事，再用等號把兩種說法連起來。</p>':'')+
 (i===3?'<div class="given">原方程式　'+u.lhs+' = '+u.rhs+'</div>':'')+
 a.slice(0,count).map(fn=>fn()).join('')+
 (i===2&&count===a.length-1?'<p class="wonder">'+s[k].prompt+'</p>':'')+'</section>';
 }
 content.innerHTML=origin+phases.map((a,i)=>part(i,a.length)).join("");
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
