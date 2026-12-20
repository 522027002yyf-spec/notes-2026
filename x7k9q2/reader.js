'use strict';
// Preload every local strip in the same order. No resource request identifies a tap or draw.
const episodeIds=Object.keys(STORIES);
const strips=new Map(episodeIds.map(id=>{
  const img=new Image();
  img.decoding='async';
  img.src='art/'+id+'.webp';
  return [id,img];
}));
const artPath=id=>strips.get(id).src;
const reader=$('#reader');
const qReader=selector=>reader.querySelector(selector);
const eachReader=(s,fn)=>reader.querySelectorAll(s).forEach(fn);
const setPressed=(element,on)=>element.setAttribute('aria-pressed',String(on));
const readerGlyph={
  play:'<path d="M6 4.5c0-1 1-1.4 1.8-.9l12 7.5a1.1 1.1 0 0 1 0 1.8l-12 7.5c-.8.5-1.8.1-1.8-.9Z" fill="currentColor" stroke="none"/>',
  zoom:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>',
  shrink:'<path d="M9 4v5H4m11-5v5h5m0 6h-5v5M4 15h5v5"/>',
  shuffle:'<path d="M3 6h2.5c5.8 0 10 12 15 12M18 15l3 3-3 3M3 18h2.5c1.9 0 3.3-1.3 4.4-3M14 9c1.5-2 2.6-3 5-3h2M18 3l3 3-3 3"/>',
  frame:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16m6-16v16"/>'
};
const rIcon=(name,size=19)=>readerGlyph[name]?`<svg viewBox="0 0 24 24" aria-hidden="true" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">${readerGlyph[name]}</svg>`:icon(name,size);
const rButton=(action,label,attrs='')=>`<button type="button" data-do="${action}" ${attrs}>${label}</button>`;
const imageFrame=(id,i,alt='')=>`<span class="frame" data-frame="${i}"><img src="${artPath(id)}" alt="${esc(alt)}" draggable="false"></span>`;
const DUR=4400;
let book=null;

function openReader(id='p01',snapshot=null) {
  if(reader.open || veil.open || !episodeIds.includes(id))return;
  book={id,snapshot,group:'全部',catalog:false,tone:0,frame:0,single:false,diagram:false,zoom:false,shuffle:false,
    timer:null,paused:false,started:0,delay:DUR,origin:0};
  // In an actual plan expose only the text that both readers review, even after restore.
  const locked=!!snapshot;
  reader.innerHTML=`<div class="readerTop">
    <div class="bookBrand"><img src="${$('.mast img').src}" width="29" height="29" alt="">今晚怎么玩</div>
    <span class="bookName">${locked?'本组分镜':'韩漫图鉴'} · 18+</span>
    ${rButton('cover',icon('veil',21),'aria-label="一键遮挡"')}
    ${rButton('exit',icon('x',22),`aria-label="${sheet.open?'返回上一页':'回到首页'}"`)}
    </div>
    <div class="bookScroll">
    <div class="bookWrap">
      ${locked?'':`<nav class="chapters" aria-label="选择场景">
        ${rButton('catalog',icon('atlas',18)+'目录','aria-expanded="false" aria-controls="contents"')}
        ${rButton('prev',icon('left',18),'aria-label="上一篇"')}
        ${rButton('index','','aria-label="选择章节"')}
        ${rButton('next',icon('right',18),'aria-label="下一篇"')}
        ${rButton('draw',rIcon('shuffle',18),'aria-label="随机换一篇" title="随机换一篇"')}
      </nav>
      <div id="contents" hidden>
        <div class="bookFilters" role="group" aria-label="按分类翻阅">${['全部',...new Set(POSES.map(p=>p.group))].map(g=>rButton('filter',g,`data-group="${g}"`)).join('')}</div>
        <div class="bookList"></div>
      </div>`}
      <div class="reading">
        <div class="reel">
          <div class="still">
            ${rButton('zoom',rIcon('zoom',21),'aria-label="放大画面"')}
            <div id="mainFrame"></div>
          </div>
          <div class="filmTools">
            ${rButton('play','')}
            <span class="frameCount"></span>
            <div class="meter" aria-hidden="true"><i></i><i></i><i></i></div>
            ${rButton('diagram',icon('atlas',17)+'动作简图','aria-pressed="false"')}
          </div>
          <div class="shots" role="group" aria-label="点选分镜"></div>
          <div class="diagramKey" hidden></div>
        </div>
        <article class="manuscript">
          <div class="chapterHead"><h2 id="chapter-title" tabindex="-1"></h2><small></small></div>
          <div class="voices" role="group" aria-label="阅读选项">
            ${locked?'<small>本次安排'+(snapshot.edition?' · '+esc(snapshot.edition):'原文')+'</small>':STORY_TONES.map((t,n)=>rButton('tone',t,`data-tone="${n}"`)).join('')+
              rButton('shuffle',rIcon('shuffle',17)+'随机','aria-label="随机切换直白或挑逗"')}
            ${rButton('mode','')}
          </div>
          <div class="novel" aria-live="polite" aria-atomic="false"></div>
          <div class="readStep">${rButton('follow','下一格')}</div>
          <div class="bookEnd"><div>${icon('shield',16)}<span>两人都愿意再继续，随时可以停。</span></div>
          ${rButton(locked?'exit':'next',locked?'返回安排':'下一篇'+icon('right',16))}</div>
        </article>
      </div>
    </div></div>`;
  reader.classList.toggle('bound',locked);
  document.body.classList.add('readingNow');
  loadChapter();
  reader.showModal();
  qReader('#chapter-title').focus({preventScroll:true});
}
function paintCatalog(){
  const list=POSES.filter(p=>book.group==='全部'||book.group===p.group);
  eachReader('[data-do=filter]',b=>setPressed(b,b.dataset.group===book.group));
  qReader('.bookList').innerHTML=list.map(p=>{
    const c=STORIES[p.id];
    return rButton('chapter',imageFrame(p.id,1)+
      `<strong>${c.name}</strong><small>${p.title} · ${p.group}</small>`,
      `data-id="${p.id}" aria-pressed="${p.id===book.id}"`);
  }).join('');
}
function toggleCatalog(show){
  if(book.snapshot)return;
  pauseReading();
  book.catalog=show;
  const btn=qReader('[data-do=catalog]');
  btn.setAttribute('aria-expanded',String(show));
  btn.innerHTML=show?icon('left',16)+'返回':icon('atlas',18)+'目录';
  qReader('.reading').hidden=show;
  qReader('#contents').hidden=!show;
  if(show) {
    paintCatalog();
    btn.focus({preventScroll:true});
  }else qReader('.bookList').replaceChildren();
  qReader('.bookScroll').scrollTop=0;
}
function loadChapter() {
  const {id,snapshot}=book,c=STORIES[id];
  const entry=snapshot||POSES.find(p=>p.id===id);
  if(!snapshot){
    qReader('[data-do=index]').innerHTML=`<em>${id.slice(1)} / ${episodeIds.length}</em><span>${c.name}</span>`;
  }
  qReader('#chapter-title').textContent=snapshot?entry.title:c.title;
  if(snapshot)qReader('.chapterHead small').textContent=entry.lead+'带动';
  qReader('.shots').innerHTML=c.beats.map((beat,i)=>rButton('shot',
    imageFrame(id,i)+`<span class="shotTitle"><i>0${i+1}</i>${beat}</span>`,`data-index="${i}"`)).join('');
  qReader('.diagramKey').innerHTML=poseLegend+`<p>${esc(entry.body)}</p><p>${esc(entry.motion)}</p>`;
  qReader('#mainFrame').innerHTML=imageFrame(id,0)+drawPose(entry);
  updateZoomLabel();
  qReader('.bookScroll').scrollTop=0;
  showDiagram(false);
  renderText();
  paintStill();
}
function renderText(){
  const {id,snapshot,tone,single}=book;
  if(!snapshot){
    const speaker=STORIES[id].voices?.[tone]||(id==='p15'?'他':'她');
    qReader('.chapterHead small').textContent=speaker+'先开口';
  }
  const [line,...parts]=snapshot?snapshot.prose.split('\n'):STORIES[id].versions[tone];
  eachReader('[data-do=tone]',b=>setPressed(b,Number(b.dataset.tone)===tone));
  if(!snapshot)setPressed(qReader('[data-do=shuffle]'),book.shuffle);
  const toggle=qReader('[data-do=mode]');
  toggle.innerHTML=(single?icon('atlas',17):rIcon('frame',17))+(single?'读全文':'分格读');
  setPressed(toggle,single);
  qReader('.novel').innerHTML=`<blockquote>${esc(line)}</blockquote>`+parts.map((p,i)=>
    `<p data-part="${i}"><i aria-hidden="true">0${i+1}</i>${esc(p)}</p>`).join('');
  highlightPart();
}
function highlightPart(){
  const forward=qReader('[data-do=follow]');
  forward.hidden=!book.single;
  forward.innerHTML=(book.frame===2?'回到首格':'下一格')+icon('right',16);
  eachReader('[data-part]',(p,i)=>{
    p.hidden=book.single&&book.frame!==i;
    p.classList.toggle('at',book.frame===i);
  });
}
function paintStill(){
  const {frame:i,id}=book;
  const art=qReader('#mainFrame .frame');
  art.dataset.frame=i;
  $('img',art).alt=book.zoom && portrait.matches ? STORIES[id].alt.join('') : STORIES[id].alt[i];
  eachReader('[data-do=shot]',(b,j)=>setPressed(b,i===j));
  qReader('.frameCount').textContent=(i+1)+' / 3';
  eachReader('.meter i',(el,j)=>el.classList.toggle('lit',j<=i));
  highlightPart();
  playLabel();
}
function showDiagram(on) {
  if(on)pauseReading();
  book.diagram=on;
  qReader('#mainFrame .picture').hidden=!on;
  qReader('#mainFrame .frame').hidden=on;
  qReader('.shots').hidden=on;
  qReader('.diagramKey').hidden=!on;
  qReader('[data-do=zoom]').hidden=on;
  const b=qReader('[data-do=diagram]');
  setPressed(b,on);
  b.innerHTML=icon('atlas',17)+(on?'返回韩漫':'动作简图');
  qReader('.frameCount').hidden=qReader('.meter').hidden=qReader('[data-do=play]').hidden=on;
  qReader('.reel').classList.toggle('isDiagram',on);
}
function zoomReading(on){
  if(on)book.origin=qReader('.bookScroll').scrollTop;
  book.zoom=on;
  reader.classList.toggle('wide',on);
  updateZoomLabel();
  if(!on)qReader('.bookScroll').scrollTop=book.origin;
}
const portrait=matchMedia('(orientation:portrait)');
portrait.addEventListener('change',()=>{if(book)updateZoomLabel();});
function updateZoomLabel(){
  const on=book.zoom;
  const desc=STORIES[book.id].alt;
  qReader('#mainFrame img').alt=on&&portrait.matches?desc.join(''):desc[book.frame];
  const zoom=qReader('[data-do=zoom]');
  zoom.innerHTML=rIcon(on?'shrink':'zoom',21);
  zoom.setAttribute('aria-label',on?'退出大图':portrait.matches?'看整页分镜':'放大画面');
}
function playLabel(){
  const b=qReader('[data-do=play]');
  const active=book.timer!==null;
  const label=active?'暂停播放':book.paused?'继续播放':book.frame===2?'重播分镜':'播放分镜';
  b.innerHTML=rIcon(active?'pause':'play',17)+label;
  setPressed(b,active);
}
function pauseReading(reset=false){
  if(!book)return;
  if(book.timer!==null){
    clearTimeout(book.timer);
    book.timer=null;
    book.paused=true;
    book.delay=Math.max(0,book.delay-(performance.now()-book.started));
  }
  if(reset){book.paused=false;book.delay=DUR;}
  playLabel();
}
function togglePlay(){
  if(book.timer!==null)return pauseReading();
  if(!book.paused&&book.frame===2)book.frame=0;
  book.paused=false;
  const next=()=>{
    book.started=performance.now();
    book.timer=setTimeout(()=>{
      book.timer=null;
      book.delay=DUR;
      ++book.frame;
      if(book.frame<2)next();
      else paintStill();
    },book.delay);
    paintStill();
  };
  next();
}
function closeReader(){
  if(!book)return;
  pauseReading(true);
  reader.close();
  reader.classList.remove('bound','wide');
  reader.replaceChildren();
  document.body.classList.remove('readingNow');
  book=null;
}
function switchFrame(frame){
  pauseReading(true);
  if(book.diagram)showDiagram(false);
  book.frame=frame;
  paintStill();
}
reader.addEventListener('click',event=>{
  const b=event.target.closest('button[data-do]');
  if(!b||!book||veil.open)return;
  const {do:action,id,tone,index}=b.dataset;
  switch(action){
    case 'catalog':
    case 'index': return toggleCatalog(!book.catalog);
    case 'filter':
      book.group=b.dataset.group;
      paintCatalog();
      return;
    case 'exit': return closeReader();
    case 'cover': return coverNow();
    case 'zoom': return zoomReading(!book.zoom);
    case 'diagram': return showDiagram(!book.diagram);
    case 'play': return togglePlay();
    case 'shot':
      book.single=true;
      switchFrame(Number(index));
      return renderText();
    case 'mode':
      pauseReading();
      book.single=!book.single;
      return renderText();
    case 'tone':
      pauseReading();
      book.tone=Number(tone);
      book.shuffle=false;
      return renderText();
    case 'shuffle':
      pauseReading();
      if(book.shuffle){book.shuffle=false;return renderText();}
      book.tone=book.tone===2?lottery(2):1-book.tone;
      book.shuffle=true;
      return renderText();
    case 'follow': {
      switchFrame((book.frame+1)%3);
      qReader('.bookScroll').scrollTop=0;
      return;
    }
    case 'draw':
    case 'prev':
    case 'next':
    case 'chapter':
      if(book.snapshot)return;
      pauseReading(true);
      if(book.catalog)toggleCatalog(false);
      const offset=action==='draw'?1+lottery(episodeIds.length-1):action==='prev'?-1:1;
      book.id=id||episodeIds[(episodeIds.indexOf(book.id)+offset+episodeIds.length)%episodeIds.length];
      book.frame=0;
      if(book.shuffle)book.tone=lottery(2);
      loadChapter();
      if(action==='chapter'||b.closest('.bookEnd'))qReader('#chapter-title').focus({preventScroll:true});
      return;
  }
});
function leaveReader(event){
  event.preventDefault();
  if(book?.catalog && event.cancelable)toggleCatalog(false);
  else if(book?.zoom && event.cancelable)zoomReading(false);
  else closeReader();
}
reader.addEventListener('cancel',leaveReader);
reader.addEventListener('close',()=>{if(!reader.open && book)closeReader();});
reader.addEventListener('keydown',event=>{
  if(!book||veil.open||event.altKey||event.metaKey||event.ctrlKey)return;
  if(event.key==='Escape')return leaveReader(event);
  if(book.catalog)return;
  if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
    event.preventDefault();
    switchFrame((book.frame+(event.key==='ArrowRight'?1:2))%3);
  }
});
$('#stories').insertAdjacentHTML('afterbegin',rIcon('frame',18));
bind('stories',()=>openReader());
// Bind the actual reviewed objects, never parse display strings or reload their prose.
function bindStoryLinks(poses=null) {
  listen('[data-episode]',link=>{
    const id=link.dataset.episode;
    if(!poses)return openReader(id);
    const snapshot=poses.find(p=>p.id===id);
    if(snapshot?.prose)openReader(id,snapshot);
  });
}
