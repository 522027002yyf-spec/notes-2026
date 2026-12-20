'use strict';
const $ = (s, root=document) => root.querySelector(s);
const sheet = $('#sheet');
const esc = s => String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const glyphs = {
  veil:'<path d="M3 3l18 18M4 8a22 22 0 0 0-2 4s3.7 7 10 7c1.6 0 3-.4 4.2-1M8.2 5.8A10 10 0 0 1 12 5c6.3 0 10 7 10 7a20 20 0 0 1-2.5 3.5M9.8 10a3 3 0 0 0 4.2 4"/>',
  more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  atlas:'<path d="M12 6c-2-2-7-3-10-2v15q5-1.5 10 1 5-2.5 10-1V4q-6-1-10 2v14"/><path d="M15.5 9.8q1.4-1 3.2-1m-3.2 4q1.4-1 3.2-1M5 9q2-.1 3.5 1M5 12q2-.1 3.5 1"/>',
  tune:'<path d="M3 7h3m6 0h9M3 17h9m6 0h3"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>',
  spark:'<path d="M11 4q.8 8 8 9-7 1-8 9-1-8-8-9 7-.8 8-9ZM19 2v6m-3-3h6"/>',
  ban:'<circle cx="12" cy="12" r="9"/><path d="m6 6 12 12"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  left:'<path d="m15 6-6 6 6 6"/>', right:'<path d="m9 6 6 6-6 6"/>', down:'<path d="m6 9 6 6 6-6"/>',
  x:'<path d="M6 6l12 12M6 18 18 6"/>', add:'<path d="M12 5v14M5 12h14"/>',
  closeLock:'<rect x="4.5" y="10" width="15" height="12" rx="3"/><path d="M8 10V7a4 4 0 1 1 8 0v3M12 15v2"/>',
  shield:'<path d="M12 2 3.8 5v6c0 5.6 3.9 9.2 8.2 11 4.3-1.8 8.2-5.4 8.2-11V5z"/><path d="m8.6 12 2.2 2.2 4.8-5"/>',
  book:'<rect x="8" y="4" width="13" height="17" rx="2.8" transform="rotate(10 14 12)"/><path d="M6 18c-1.4.3-2.5-.4-2.7-2L1.7 5a2 2 0 0 1 1.8-2.3L10 2m4.7 7 .6 1.7 1.6.8-1.8.7-1 1.6-.5-1.9-1.5-.9 1.7-.5z"/>',
  heart:'<path d="M20.6 5.7a5.6 5.6 0 0 0-8.6.6 5.6 5.6 0 0 0-8.6-.6C-2 11.7 8 18.7 12 21c4-2.3 14-9.3 8.6-15.3Z"/>',
  cal:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2"/>',
  dice:'<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1" /><circle cx="16" cy="16" r="1"/><circle cx="12" cy="12" r="1"/>',
  check:'<path d="m5 12 4 4L19 6"/>', hand:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
  pause:'<path d="M8 5v14m8-14v14" stroke-width="3"/>', stop:'<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>'
};
const icon=(name,size=20,fill=false)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${glyphs[name]}</svg>`;
const btn=(id,label,cls='primary',more='')=>`<button type="button" id="${id}" class="${cls}" ${more}>${label}</button>`;
const bind=(id,fn)=>{const el=document.getElementById(id); if(el)el.onclick=fn;};
const listen=(selector,fn,root=sheet)=>root.querySelectorAll(selector).forEach(el=>el.onclick=()=>fn(el));
const blurb = t=>`<p class="muted">${t}</p>`;
const group = (...items)=>`<div class="row">${items.join('')}</div>`;
const section = (title,body)=>`<h3>${title}</h3>${body}`;
const field=(label,id,value='',type='text',extra='')=>`<label>${label}<input id="${id}" type="${type}" value="${esc(value)}" autocomplete="off" ${extra}></label>`;
const area=(label,id,value='',max=1000,hint='')=>`<label>${label}<textarea id="${id}" rows="3" maxlength="${max}" placeholder="${hint}" autocomplete="off">${esc(value)}</textarea></label>`;
const val=id=>document.getElementById(id)?.value.trim()||'';
const option=(v,text,selected)=>`<option value="${v}" ${selected?'selected':''}>${text}</option>`;
const select=(id,opts)=>`<span class="select"><select id="${id}">${opts}</select>${icon('down',16)}</span>`;
const tiny=(id,title,symbol)=>btn(id,icon(symbol,23),'tiny',`aria-label="${title}"`);
let afterClose=null, backupUrl=null, privateResume=null, toastTimer;
function toast(text) {
  clearTimeout(toastTimer);
  const t=$('#status');
  (sheet.open?sheet:document.body).append(t);
  t.textContent=text;
  t.classList.add('on');
  toastTimer=setTimeout(()=>t.classList.remove('on'),3300);
}
let onLeave=null;
function beforeChange(){
  if ($('#reader').open) closeReader();
  const cleanup=onLeave;
  onLeave=null;
  cleanup?.();
  privateResume=null;
  if(backupUrl){ URL.revokeObjectURL(backupUrl); backupUrl=null; }
  const t=$('#status');
  t.classList.remove('on');
  document.body.append(t);
}
function closePanel() {
  beforeChange();
  afterClose=null;
  sheet.close();
  sheet.replaceChildren();
  document.body.classList.remove('modal');
}
function panel(title,html,footer='',back=null,exit=closePanel) {
  beforeChange();
  afterClose=exit;
  sheet.innerHTML=`<header class="sheet-head">${back?tiny('back','返回','left'):''}<h2 id="sheet-title" tabindex="-1">${esc(title)}</h2>${tiny('curtain','一键遮挡','veil')}${exit?tiny('close','关闭','x'):''}</header>
    <div class="scroll">${html}</div>${footer?`<div class="foot">${footer}</div>`:''}`;
  bind('curtain',coverNow);bind('back',back);bind('close',exit);
  if(!sheet.open){document.body.classList.add('modal');sheet.showModal();}
  $('#sheet-title').focus({preventScroll:true});
}
sheet.oncancel=e=>{e.preventDefault();afterClose?.();};
function ask(title,msg,label,yes,no) {
  panel(title,`<p>${msg}</p>`,group(btn('no','先保留','soft'),btn('yes',label,'danger')),null,no);
  bind('no',no);bind('yes',yes);
}
function refreshLocal(){
  closePanel();readLocal();renderCalendar();toast('另一页更改了记录，已重新读取。');
}
let shown=today().slice(0,7);
const weekdays='一二三四五六日';
const dateText=k=>`${+k.slice(0,4)}年${+k.slice(5,7)}月${+k.slice(8)}日`;
const monthText=k=>`${+k.slice(0,4)}年 ${+k.slice(5,7)}月`;
const markers={plain:'<i class="dot plain"></i>',locked:icon('closeLock',13),history:'<i class="dot filled"></i>'};
const labels={plain:'普通预约',locked:'已锁定',history:'历史'};
const category=r=>r.type==='history'?'history':r.plan?'locked':'plain';
const statusMark=key=>`<span class="mark ${key}">${markers[key]}${labels[key]}</span>`;
function renderCalendar() {
  const base=readDay(shown+'-01');
  const offset=(base.getDay()+6)%7;
  const last=new Date(base); last.setMonth(last.getMonth()+1,0);
  const count=Math.ceil((last.getDate()+offset)/7)*7;
  const dateMap=new Map();
  for(const r of db.records){
    if(!dateMap.has(r.date)) dateMap.set(r.date,new Set());
    dateMap.get(r.date).add(category(r));
  }
  const now=today();
  let cells='';
  for(let i=0;i<count;i++){
    const date=new Date(base);date.setDate(1-offset+i);
    const k=dayKey(date), active=k===now, out=!k.startsWith(shown);
    if(!validDay(k)){cells+='<span></span>';continue;}
    const marks=Object.keys(markers).filter(m=>dateMap.get(k)?.has(m));
    cells+=`<button class="day ${out?'other':''} ${active?'current':''}" data-date="${k}" aria-label="${dateText(k)} ${marks.map(m=>labels[m]).join(' ')}" ${active?'aria-current="date"':''}>
      <span>${date.getDate()}</span><small>${marks.map(m=>markers[m]).join('')}</small></button>`;
  }
  const cal=$('#calendar');
  cal.innerHTML=`<div class="cal-head">${btn('jump',monthText(shown)+icon('down',16),'month')}
    <div class="switch">${tiny('prev','上个月','left')}${btn('today','今天','today')}${tiny('next','下个月','right')}</div></div>
    <div class="week">${[...weekdays].map(d=>`<span>${d}</span>`).join('')}</div>
    <div class="days">${cells}</div>
    <div class="legend">${Object.keys(markers).map(statusMark).join('')}</div>`;
  function step(n){const d=new Date(base);d.setMonth(d.getMonth()+n);const k=dayKey(d);if(validDay(k)){shown=k.slice(0,7);renderCalendar();}}
  bind('prev',()=>step(-1));bind('next',()=>step(1));
  bind('today',()=>{shown=today().slice(0,7);renderCalendar();});
  bind('jump',jump);
  listen('[data-date]',b=>openDay(b.dataset.date),cal);
}
function jump(){
  panel('跳到指定月份',group(field('年份','year',shown.slice(0,4),'text','inputmode="numeric" maxlength="4"'),'<label>月份'+select('month',Array.from({length:12},(_,i)=>option(pad(i+1),(i+1)+' 月',i+1===+shown.slice(5))).join(''))+'</label>'),btn('go','查看日历'));
  bind('go',()=>{const k=val('year').padStart(4,'0')+'-'+val('month');if(!validDay(k+'-01'))return toast('请输入 1 到 9999 之间的年份');shown=k;closePanel();renderCalendar();});
}
const heading = r=> r.theme||r.plan?.title||(r.type==='history'?'一起度过的一天':'两个人的约定');
function openDay(k) {
  shown=k.slice(0,7);renderCalendar();
  const rows=db.records.filter(r=>r.date===k).sort((a,b)=>(a.time||'99').localeCompare(b.time||'99'));
  const add=k>=today()?btn('new','添加预约'):''; 
  const log=k<=today()?btn('past','补记历史',add?'soft':'primary'):'';
  const summary=rows.map(r=>`<button class="entry" data-id="${r.id}"><span><span class="meta">${statusMark(category(r))}${r.time?esc(r.time):''}${r.type==='booking'&&r.date<today()?' · 已过期':''}</span><strong>${esc(heading(r))}</strong>${r.theme&&r.plan?`<small>${esc(r.plan.title)}</small>`:''}</span>${icon('right')}</button>`).join('');
  panel(dateText(k),summary||`<div class="blank">${icon('cal',36)}<h3>${k<today()?'这天还没有记录':'这天还没有安排'}</h3>${blurb(k<today()?'可以补上一段已经发生的回忆。':'先约个时间，也可以现在就选好玩法。')}</div>`,group(log,add));
  bind('new',()=>edit(null,k,'booking'));bind('past',()=>edit(null,k,'history'));
  listen('[data-id]',b=>detail(record(b.dataset.id)));
}
const consent='锁定的是玩法。开始前再问问彼此，随时都可以暂停或结束。';
function detail(r){
  const past=r.type==='history', locked=!!r.plan;
  const back=()=>openDay(r.date);
  const expired=!past&&r.date<today();
  const actions=past?btn('edit','编辑历史'):group(btn('edit',expired?'重新安排':'改期或改备注','soft'),btn('happened','记为已发生'));
  panel(heading(r),`<div class="meta">${statusMark(category(r))}${dateText(r.date)} ${esc(r.time)}</div>
    ${r.note?`<p class="words">${esc(r.note)}</p>`:''}
    ${expired?blurb('这条预约已过期，仍保留在预约里。'):''}
    ${locked?(r.plan.kind==='night'?planView(r.plan):cardView(r.plan)):past?'':blurb('还没选玩法。现在就可以一起挑选，依次确认后锁定。')}
    ${!past&&locked?blurb(consent):''}
    ${btn('delete',past?'删除历史':'取消预约','text dangerText')}`,
    (!past?btn('play',locked?'打开已锁定玩法':'选择玩法',locked?'warm':'primary'):'')+actions,back);
  if(r.plan?.kind==='night')bindStoryLinks(r.plan.poses);
  bind('edit',()=>edit(r,r.date,r.type));
  bind('happened',()=>edit(r,r.date>today()?today():r.date,'history'));
  bind('play',()=>locked?openPlan(r):edit(r,r.date,'booking',true));
  if(locked&&r.plan.kind!=='night')bindStar(r.plan);
  bind('delete',()=>ask(past?'删除这段历史？':'取消这条预约？',past?'删除后无法撤销。':'这条预约会被删除，不会写入历史。',past?'确认删除':'确认取消',()=>{
    if(save({...db,records:db.records.filter(v=>v.id!==r.id)})) {openDay(r.date);toast(past?'历史已删除':'已取消，未写入历史');}
  },()=>detail(r)));
}
function edit(orig,k,type,choosing=false,draft=null,fromPlay=false){
  const history=type==='history', converting=history&&orig?.type==='booking';
  const obj=draft||{id:orig?.id||newId(),type,date:k,time:orig?.time||'',theme:orig?.theme||'',note:orig?.note||'',plan:orig?.plan||null};
  const locked=!!obj.plan;
  const back=()=>fromPlay?closePanel():orig?detail(orig):openDay(k);
  const title=fromPlay?'留一句回忆':converting?'记为已发生':history?(orig?'编辑历史':'补记历史'):(orig?'编辑预约':'添加预约');
  const more=history?'max="'+today()+'"':'min="'+today()+'"';
  const optional=!history&&!locked;
  function form(){
    panel(title,
      group(field(history?'实际发生日期':'预约日期','date',obj.date,'date',more),field('时间（选填）','time',obj.time,'time'))+
      field('主题（选填）','theme',obj.theme,'text','maxlength="60" placeholder="比如，周五的电影夜"')+
      area(history?'回忆 / 备注（选填）':'备注（选填）','note',obj.note,1000,history?'想记住什么？':'写点小期待…')+
      (locked?`<div class="notice">${icon(history?'book':'closeLock')}${esc(obj.plan.title)} · ${obj.plan.minutes} 分钟</div>`:'')+
      (optional?section('现在选好玩法',blurb('先看完整安排，两个人依次确认后锁定。')+group(btn('randomD',icon('dice')+'随机抽取','warm'),btn('pick','一起挑选','soft'))):'')+
      (converting?blurb('保存后，这条预约会移到实际发生日期的历史中。'):''),
      btn('store',history?'保存历史':locked?'保存改动':orig?'保存预约':'保存普通预约'),back);
    function collect(){
      const date=val('date'), time=val('time');
      if(!validDay(date)||!validTime(time))return toast('请检查日期或时间');
      if(history?date>today():date<today())return toast(history?'实际日期不能晚于今天':'请预约今天或未来日期');
      Object.assign(obj,{date,time,theme:val('theme'),note:val('note')});
      return true;
    }
    bind('store',()=>{
      if(!collect())return;
      if(saveRecord(obj,!!orig)){openDay(obj.date);toast(history?'已保存到历史':locked?'改动已保存，玩法保持锁定':'已保存普通预约');}
    });
    const choose=kind=>{if(collect())setup(kind,{draft:obj,orig,back:form});};
    bind('randomD',()=>choose('dice'));bind('pick',()=>choose('pick'));
  }
  if(choosing&&optional&&obj.date>=today())setup('dice',{draft:obj,orig,back:form});
  else form();
}
renderCalendar();
for(const [id,name] of [['cover','veil'],['more','more'],['atlas','atlas'],['prefs','tune'],['privacy','shield']]){
  const nav=['atlas','prefs'].includes(id);
  $('#'+id).insertAdjacentHTML('afterbegin',icon(name,nav?24:id==='privacy'?17:22));
  if(nav)$('#'+id).insertAdjacentHTML('beforeend',icon('right',17));
}
bind('privacy',privacy);
bind('dice',()=>setup('dice'));bind('prefs',()=>preferenceHome());
bind('atlas',()=>atlas());bind('more',settings);bind('cover',coverNow);
const veil=$('#veil');
let veilTimer;
function coverNow(){
  if(veil.open)return;
  const paint=()=>{
    const d=new Date();
    $('#unveil time').textContent=pad(d.getHours())+':'+pad(d.getMinutes());
    $('#unveil span').textContent=(d.getMonth()+1)+' 月 '+d.getDate()+' 日　星期'+weekdays[(d.getDay()+6)%7];
  };
  if ($('#reader').open) {
    pauseReading();
    if(privateResume)closeReader();
  }
  privateResume?.();
  paint();
  veilTimer=setInterval(paint,10000);
  document.title='时钟';
  veil.showModal();
}
veil.oncancel=e=>e.preventDefault();
veil.onkeydown=e=>{if(e.key==='Escape')e.preventDefault();};
bind('unveil',()=>{clearInterval(veilTimer);veil.close();document.title='今晚怎么玩';});
function settings(){
  panel('更多设置',[
    ['shield','privacy2','隐私与备份'],['add','create','自定义前戏'],['heart','stored','自定义牌与旧收藏'],['veil','screen','一键遮挡']
  ].map(([i,id,label])=>btn(id,`<span>${icon(i)} ${label}</span>${icon('right')}`,'entry')).join('')+blurb('点首页或弹窗右上的遮挡图标，屏幕会显示时钟。轻点时钟回到原页面。遮挡不等于密码锁。'));
  bind('privacy2',privacy);bind('create',()=>makeCard('自定义'));bind('stored',()=>library('自定义'));bind('screen',coverNow);
}
let lastDay=today();
function syncPage() {
  if(readable||damaged){try{if(localStorage.getItem(KEY)!==raw)refreshLocal();}catch{readLocal();}}
  if(today()!==lastDay){if(shown===lastDay.slice(0,7))shown=today().slice(0,7);lastDay=today();renderCalendar();}
}
window.addEventListener('pageshow',syncPage);
window.addEventListener('storage',e=>{if(e.key===KEY||e.key===null)syncPage();});
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden) syncPage();
  else if(sheet.open || $('#reader').open)coverNow();
});
setInterval(()=>{if(!document.hidden&&lastDay!==today())syncPage();},30000);

function privacy(){
  panel('隐私与备份',`<div class="notice">${icon('shield',24)}仅保存在当前浏览器</div>
    <p>预约、历史、自定义牌、图鉴收藏和排除项，以及你主动保存的共同偏好都在本机，网页没有加密这些本机记录。使用这台设备并能打开此网页的人可能看到它们。</p>
    <p><b>清除 Safari 网站数据、使用无痕浏览或更换设备，都可能丢失记录。</b>请定期把加密备份存到「我的 iPhone」。</p>
    ${blurb('打开私有站时需要联网验证身份和加载页面。玩法与记录只在浏览器里处理，不上传或同步。不保存各自的私选或临时抽取。')}
    ${blurb('备份文件用密码加密。导入会替换当前浏览器的全部记录，建议先导出一份。')}`,
    group(btn('restore','导入备份','soft'),btn('export','加密导出')));
  bind('export',()=>backup(true));bind('restore',()=>backup(false));
}
function backup(out) {
  if (!readable && (out || !damaged)) return toast('无法读取本机记录，已暂停此操作。');
  if(!globalThis.crypto?.subtle) return toast('请在支持 Web Crypto 的 HTTPS 页面中使用备份。');
  const pwd=field('备份密码','pwd','','password','maxlength="256"');
  panel(out?'加密导出':'导入备份',out?
    blurb('请用至少 10 个字符的独立长密码。密码丢失后无法找回备份内容。')+pwd+field('再次输入密码','again','','password','maxlength="256"'):
    '<label>选择备份文件<input type="file" id="file"></label>'+pwd+blurb('只在本机解密。验证成功后，还需要确认替换。'),
    btn('process',out?'生成加密备份':'解密并检查'),privacy);
  bind('process',async()=>{
    const password=$('#pwd').value, file=$('#file')?.files[0], button=$('#process');
    if(!out&&!file)return toast('请先选择备份文件');
    if(!password.trim()||(out&&password.trim().length<10))return toast(out?'密码至少需要 10 个字符':'请输入备份密码');
    if(out&&password!==$('#again').value)return toast('两次密码不一致');
    button.disabled=true;button.textContent='处理中…';
    try{
      const result=out?await encryptBackup(db,password):validate(await decryptBackup(file,password));
      if(!button.isConnected)return;
      if(out){
        panel('加密备份已生成',blurb('点下方按钮下载文件，妥善保管备份和密码。请在「文件」中确认下载完成。'),
          `<a class="primary" id="download" download="together-${today()}.tngt">下载加密备份</a>`,privacy);
        backupUrl=URL.createObjectURL(result);
        $('#download').href=backupUrl;
      }else{
        ask('替换本机数据？','备份已经通过验证。继续将替换当前的日历、共同偏好、图鉴设置、收藏和自定义牌，无法撤销。','确认替换',()=>{
          if(save(result,true)){closePanel();renderCalendar();toast('已恢复备份');}
        },privacy);
      }
    } catch(e){
      if(!button.isConnected)return;
      button.disabled=false;button.textContent=out?'生成加密备份':'解密并检查';
      toast(out?'无法导出，请检查浏览器或储存空间。':(e.message?.match(/[\u4e00-\u9fa5]/)?e.message:'解密失败，原有数据未改动。'));
    }
  });
}
const meta=c=>`${c.kind==='story'?'剧本':'任务'} · ${c.mood} · ${c.minutes} 分钟`;
function cardView(c,star=true) {
  return `<article class="card ${c.kind}"><div class="meta">${meta(c)}</div>
    ${star&&deck().some(x=>x.id===c.id)?btn('star',icon('heart',23,favorite(c)),'tiny','aria-label="收藏这张牌" aria-pressed="'+favorite(c)+'"'):''}
    <h3>${esc(c.title)}</h3><b>${esc(c.first)}</b>
    <p class="words">${esc(c.body)}</p>${c.kind==='story'&&star?blurb('开始后，两人轮流查看各自的台词和小目标。'):''}</article>`;
}
function bindStar(c) {
  bind('star',()=>{
    const favorites=favorite(c)?db.favorites.filter(id=>id!==c.id):[...db.favorites,c.id];
    if(save({...db,favorites})){
      $('#star').setAttribute('aria-pressed',favorite(c));
      $('#star').innerHTML=icon('heart',23,favorite(c));
      toast(favorite(c)?'已加入收藏夹':'已取消收藏');
    }
  });
}
function library(mode='自定义'){
  const list=mode==='收藏'?deck().filter(favorite):db.custom;
  const tabs=['自定义','收藏'].map(t=>btn('tab'+t,t,'chip',`data-mode="${t}" aria-pressed="${mode===t}"`));
  panel('自定义牌与旧收藏',group(...tabs)+blurb('自定义互动会列在双方前戏偏好中。旧版收藏和剧本仅供回看。')+
    (list.length?list.map(c=>`<button class="entry" data-cid="${c.id}"><span><strong>${esc(c.title)}</strong><small>${meta(c)}</small></span>${icon('right')}</button>`).join(''):blurb('这里暂时没有牌。')),btn('newCard',icon('add')+'自定义前戏'),settings);
  listen('[data-mode]',b=>library(b.dataset.mode));
  bind('newCard',()=>makeCard(mode));
  listen('[data-cid]',b=>{
    const c=list.find(x=>x.id===b.dataset.cid);
    function show(){
      panel('查看内容',cardView(c),customId(c.id)?btn('removeCard','删除自定义牌','danger'):'',()=>library(mode));
      bindStar(c);
      bind('removeCard',()=>ask('删除这张自定义牌？','这张牌会从可选范围和收藏中移除。已锁定的预约和历史保留原样。','确认删除',()=>{
        const next={...db,custom:db.custom.filter(x=>x.id!==c.id),favorites:db.favorites.filter(id=>id!==c.id)};
        if(next.shared){next.shared={...db.shared};delete next.shared[c.id];}
        if(save(next))library(mode);
      },show));
    }
    show();
  });
}
function makeCard(mode){
  panel('自定义前戏',field('名称','title','','text','maxlength="40"')+
    field('谁先','first','','text','maxlength="60" placeholder="例如，跟随方先"')+
    area('动作与约定','body','',430)+blurb('只有双方私选时都同意的动作，才可能出现在安排里。'),btn('saveCard','保存'),()=>library(mode));
  bind('saveCard',()=>{
    const c={id:newId(),kind:'dice',title:val('title'),mood:'暧昧',minutes:5,first:val('first'),body:val('body')};
    if(!isCard(c))return toast('请填完所有内容');
    if(save({...db,custom:[...db.custom,c]}))library('自定义');
  });
}
