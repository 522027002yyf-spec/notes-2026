'use strict';
const who=n=>n===1?'男方':'女方';
const isStar=p=>!!db.stars?.includes(p.id);
const excluded=p=>!!db.excluded?.includes(p.id);
const includedPoses=()=>POSES.filter(p=>!excluded(p));
const allTouches=()=>TOUCHES.concat(db.custom.filter(c=>c.kind==='dice').map(c=>({
  id:c.id,group:'自定义',title:c.title,body:c.first+'。'+c.body,sm:false
})));
const poseLegend='<div class="key"><span>男方</span><span>女方</span></div>';
const difficulty=p=>['','入门','进阶','挑战'][p.level]+' · '+['','低','中','高'][p.effort]+'体力';
const drawPose=p=>`<div class="picture" role="img" aria-label="${esc(p.title+'。'+p.body)}">${poseArt(p)}</div>`;
function readingText(prose,label,expanded=false) {
  if(!prose)return '';
  const [line,...paragraphs]=prose.split('\n');
  return `<details class="prose" ${expanded?'open':''}><summary>${label}</summary>
    <div class="passage"><blockquote class="opening">${esc(line)}</blockquote>${paragraphs.map(part=>`<p>${esc(part)}</p>`).join('')}</div></details>`;
}
function poseView(p,expanded=false,browsing=false){
  const prose=browsing?poseProse(p.id):p.prose;
  // Before V4 the 28 plain cards carried only two paragraphs and no edition.
  const comic=prose&&(browsing||p.edition)&&prose.split('\n').length===4&&STORIES[p.id];
  const art=comic?`<button type="button" class="storyLink" data-episode="${p.id}" aria-label="看${esc(comic.title)}韩漫分镜">
      <span class="frame picture" data-frame="1"><img src="${artPath(p.id)}" alt="${esc(comic.alt[1])}"></span>
      <strong>${icon('atlas',18)} 看韩漫分镜 ${icon('right',16)}</strong></button>` : drawPose(p)+poseLegend;
  return `<article class="poseView">${art}
    <h3>${esc(p.title)}</h3><div class="meta">${esc(p.group)} · ${difficulty(p)} · ${esc(p.lead)}带动</div>
    <p>${esc(p.body)}</p><p class="motion">${esc(p.motion)}</p>
    ${readingText(prose,p.edition?'读动作细节 · '+esc(p.edition):'读动作细节',expanded)}</article>`;
}
function atlas(filter='全部',sort='全部',offset=0){
  const list=POSES.filter(p=>filter==='全部'||(filter==='收藏'&&isStar(p))||(filter==='已排除'&&excluded(p))||filter===p.group)
    .filter(p=>sort==='全部'||sort===p.lead||sort==='省力'&&p.effort===1||sort==='高难度'&&p.level===3);
  const categories=['全部','收藏','已排除',...new Set(POSES.map(p=>p.group))];
  panel('体位图鉴',
    group('<label>分类'+select('filter',categories.map(k=>option(k,k,k===filter)).join(''))+'</label>',
      '<label>动作与体力'+select('sort',['全部','男方','女方','双方','省力','高难度'].map(k=>option(k,['男方','女方','双方'].includes(k)?k+'带动':k,k===sort)).join(''))+'</label>')+
    poseLegend+`<div class="catalog">${list.map(p=>`<button data-pose="${p.id}" class="tile ${excluded(p)?'banned':''}">
      ${drawPose(p)}<b>${esc(p.title)}</b><small>${excluded(p)?'已排除':difficulty(p)}</small>${isStar(p)?icon('heart',17,true):''}</button>`).join('')}</div>`+
    (list.length?'':blurb('这里暂时没有体位，试试其他分类。'))+blurb('点体位看韩漫、动作细节，或收藏、排除。两人都能看见这些标记。排除后不参与新抽取，已锁定的内容保持原样。'));
  const scroll=$('.scroll');scroll.scrollTop=offset;
  for(const key of ['#filter','#sort'])$(key).onchange=()=>atlas(val('filter'),val('sort'));
  listen('[data-pose]',b=>{
    const p=list.find(v=>v.id===b.dataset.pose),top=scroll.scrollTop;
    function display(at=0){
      panel(p.title,poseView(p,true,true)+blurb('收藏不会自动加入偏好。排除项不再参与新安排。'),
        group(btn('star',icon('heart',20,isStar(p))+(isStar(p)?'已收藏':'收藏'),'warm'),btn('exclude',icon('ban')+(excluded(p)?'恢复可选':'排除'),'soft')),()=>atlas(filter,sort,top));
      const toggle=key=>{
        const ids=db[key]||[],has=ids.includes(p.id);
        const updated={...db,[key]:has?ids.filter(x=>x!==p.id):[...ids,p.id]};
        if(save(updated))display($('.scroll').scrollTop);
      };
      $('.scroll').scrollTop=at;
      bindStoryLinks();
      bind('star',()=>toggle('stars'));bind('exclude',()=>toggle('excluded'));
    }
    display();
  });
}
function handoff(n,desc,label,go,exit=closePanel,footer=''){
  panel('轮到'+who(n),`<div class="blank">${icon('hand',42)}<h3>请把手机交给${who(n)}</h3>${blurb(desc)}</div>`,
    btn('reveal',label)+footer,null,exit);
  bind('reveal',go);
}
function setup(mode='dice',booking=null){
  const state={mode,booking};
  preferenceHome(state);
}
function preferenceHome(state=null){
  const ctx=state||{mode:'dice',booking:null,settings:true};
  const back=ctx.booking?.back||closePanel;
  const intro=ctx.booking?`<div class="notice">${icon('cal')}${dateText(ctx.booking.draft.date)} ${esc(ctx.booking.draft.time)}</div>`:'';
  panel(ctx.settings?'双方偏好':ctx.mode==='pick'?'一起挑选':'今晚怎么玩',
    intro+`<div class="overview"><b>${ctx.settings?'一部手机，两人轮流选':'先看全部安排，再一起确认'}</b>
    <p>主导方和角色、前戏动作与时长、1–3 组体位。道具可选。</p></div>`+
    blurb('只使用双方都选中的项目。没有交集就不抽。个人选择不保存，双方可以另外保存共同范围。')+
    (db.shared?`<div class="notice">${icon('check')}本机已保存共同偏好</div>`+btn('forget','清除共同偏好','text dangerText'):'')+
    blurb('进行时可随时暂停或结束。约定的角色和指令只在双方当下都愿意时有效。'),
    (db.shared?btn('reuse','使用共同偏好'):'')+btn('start',db.shared?'两人重新私选':'开始双人私选',db.shared?'soft':'primary'),
    ctx.booking?back:null,back);
  bind('forget',()=>ask('清除共同偏好？','清除后需要重新私选，已有预约和收藏不变。','确认清除',()=>{
    const {shared,...next}=db;
    if(save(next))preferenceHome(ctx);
  },()=>preferenceHome(ctx)));
  bind('reuse',()=>matched(ctx,db.shared,true));
  bind('start',()=>pickPrivate(ctx,1));
}
const categories=['主导','角色','前戏','体位','道具'];
const ratingLabels=['不要','愿试','接受','喜欢'];
const requiredParts=()=>[LEADS,TIMES,ROLES,allTouches(),includedPoses()];
const available=weights=>requiredParts().every(list=>list.some(x=>weights[x.id]>0));
const baseChoices=()=>[...LEADS,...TIMES,...ROLES.filter(x=>['日常','浪漫'].includes(x.group)),
  ...TOUCHES.filter(x=>['亲吻','抚触'].includes(x.group)),...includedPoses().filter(p=>p.level===1)];
function pickPrivate(ctx,n,first=null){
  const rates=Object.create(null);
  const reentry=()=>handoff(n,'请单独查看。选完后会隐藏你的选择。','我是'+who(n)+'，开始选择',()=>draw(),ctx.booking?.back||closePanel);
  let tab=0,sub='';
  function draw(offset=0){
    const lists=[LEADS,ROLES,allTouches(),includedPoses(),PROPS],list=lists[tab];
    const tabs=categories.map((v,i)=>btn('tab'+i,v,'chip',`data-tab="${i}" aria-pressed="${i===tab}"`));
    const sections=[...new Set(list.map(x=>x.group).filter(Boolean))];
    const options=['全部',...sections];
    if(tab===3)options.push('收藏');
    const shown=list.filter(x=>!sub||sub==='全部'||sub===x.group||sub==='收藏'&&isStar(x));
    const item=x=>`<article class="rating">
      ${tab===3?drawPose(x):''}<b>${esc(x.title)}</b>
      ${tab===3?`<small>${difficulty(x)} · ${x.lead}带动</small>`:''}
      ${x.body?`<p>${esc(x.body)}</p>`:''}
      <div class="scale" role="group" aria-label="${esc(x.title)}">${ratingLabels.map((label,index)=>`<button data-rate="${x.id}" data-level="${index}" aria-label="${esc(x.title)} · ${label}" aria-pressed="${rates[x.id]===index}">${label}</button>`).join('')}</div></article>`;
    let body=blurb('未选或「不要」都不会入选。「喜欢」提高抽中机会。');
    if(!tab){
      body+=`<div class="preset">${btn('basic',icon('spark')+'选入基础组合','warm')}
        <small>任一方主导，10–30 分钟。包括日常与浪漫角色、亲吻与抚触、入门体位。只补未选项，随时可改。</small></div>`+
        section('谁主导？下方还可选前戏时长',LEADS.map(item).join(''))+
        '<h3 id="timeChoice">接受的前戏时长</h3>'+TIMES.map(item).join('');
    }else{
      if(tab===4)body+=blurb('可整页跳过。只选择手边已有、愿意用的道具。');
      if(tab===3)body+=poseLegend;
      if(sections.length)body+='<label>筛选'+select('part',options.map(k=>option(k,k==='轻度支配'?'SM · 轻度支配':k,k===(sub||'全部'))).join(''))+'</label>';
      if(sub==='轻度支配')body+=blurb('只在事先约定的范围内发出指令。说「停」或示意停止时，立即停止。');
      body+=shown.map(item).join('')||blurb('这里暂无可选项目。');
    }
    const need=()=>requiredParts().findIndex(a=>!a.some(x=>rates[x.id]>0));
    const complete=available(rates);
    const endLabel=n===1?'隐藏并交给女方':'完成私选，查看结果';
    panel(who(n)+'私选',body,
      (complete?btn('done',endLabel):btn('nextPart',tab<4?'下一项 · '+categories[tab+1]:'完成选择'))+
      btn('none','本次都不选','text'),
      null,ctx.booking?.back||closePanel);
    $('.sheet-head').insertAdjacentHTML('afterend',`<div class="prefnav">${tabs.join('')}</div>`);
    privateResume=reentry;
    $('.scroll').scrollTop=offset;
    listen('[data-tab]',b=>{tab=+b.dataset.tab;sub='';draw();});
    if($('#part'))$('#part').onchange=()=>{sub=val('part');draw();};
    bind('basic',()=>{
      for(const x of baseChoices())if(rates[x.id]===undefined)rates[x.id]=2;
      draw();toast('基础组合已选入，可在上方各项调整。');
    });
    listen('[data-rate]',b=>{
      const id=b.dataset.rate, level=+b.dataset.level;
      if(rates[id]===level)delete rates[id];else rates[id]=level;
      const offset=$('.scroll').scrollTop;
      if(complete!==available(rates)){draw(offset);return;}
      b.parentNode.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',rates[id]===+el.dataset.level));
    });
    const next=()=>{tab=(tab+1)%5;sub='';draw();};
    bind('nextPart',()=>{
      const i=need();
      if(i===-1)return finish();
      const target=[0,0,1,2,3][i];
      if(tab<target)return next();
      tab=target;sub='';draw();
      if(i===1)$('#timeChoice').scrollIntoView({block:'start'});
      toast(['请先选主导方式','还没选前戏时长','还没选角色','还没选前戏动作','还没选可用体位'][i]+'，也可以整轮不选。');
    });
    bind('done',finish);
    bind('none',()=>{for(const id of Object.keys(rates))delete rates[id];finish();});
    function finish(){
      if(n===1)return pickPrivate(ctx,2,rates);
      const shared={};
      for(const [id,v] of Object.entries(rates)){
        if(v>0&&first[id]>0)shared[id]=[0,1,2,4][v]*[0,1,2,4][first[id]];
      }
      for(const map of [first,rates])for(const id of Object.keys(map))delete map[id];
      matched(ctx,shared,false);
    }
  }
  reentry();
}
function matched(ctx,weights,saved){
  const back=ctx.booking?.back||closePanel;
  if(!available(weights)){
    panel('这次先不抽',`<div class="blank">${icon('heart',40)}<h3>没有完整的共同组合</h3>${blurb('主导、时长、角色、前戏和可用体位都需要有交集。可以重新选，也可以到这里。')}</div>`,
      btn('retry','重新私选')+btn('later',ctx.booking?'回到预约':'先休息','soft'),null,back);
    bind('retry',()=>pickPrivate(ctx,1));bind('later',back);return;
  }
  const choice=(id,label,desc)=>`<label class="toggle"><span>${label}<small>${desc}</small></span><input type="checkbox" id="${id}"></label>`;
  const hasStories=includedPoses().some(p=>weights[p.id]>0 && STORIES[p.id]);
  const voices=STORY_TONES.map((name,i)=>option(i,name)).join('')+option('mix','随机选直白或挑逗');
  panel('共同偏好已就绪',`<div class="notice">${icon('check')}只使用两个人都接受的项目</div>`+
    '<label>角色风格'+select('mood',['不限','日常','浪漫','扮演','轻度支配'].map(m=>option(m,m==='轻度支配'?'SM · 轻度支配':m)).join(''))+'</label>'+
    (hasStories?'<label>韩漫语气'+select('edition',voices)+'</label><small>两人都愿意听指令，再选「命令」。</small>':'')+
    choice('onlyStars','只从收藏体位中选','已排除的体位始终不会入选。')+
    choice('allowProp','可抽取道具','没选中共同道具时，照常生成无道具安排。')+
    (!saved?choice('keep','在此浏览器记住共同偏好','只保存交集和合并权重，不保存各自的选择。'):'')+
    blurb('前戏从共同接受的时长中随机抽取。体位随机 1–3 组，不重复。'),
    btn('roll',ctx.mode==='pick'?'一起挑选':'抽取完整安排')+btn('switchMode',ctx.mode==='pick'?'改为随机抽取':'改为一起挑选','soft')+
    (ctx.settings&&!saved?btn('saveOnly','只保存共同偏好','text'):''),null,back);
  function proceed(manual){
    const filter=c=>weights[c.id]>0;
    const options={
      edition:val('edition'),leads:LEADS.filter(filter),times:TIMES.filter(filter),
      roles:ROLES.filter(x=>filter(x)&&(val('mood')==='不限'||x.group===val('mood'))),
      touches:allTouches().filter(filter),
      poses:includedPoses().filter(p=>filter(p)&&(!$('#onlyStars').checked||isStar(p))),
      props:$('#allowProp').checked?PROPS.filter(filter):[]
    };
    if(!options.roles.length||!options.poses.length)return toast('没有符合筛选的共同组合，请放宽筛选。');
    if($('#keep')?.checked&&!save({...db,shared:weights}))return;
    if(manual)manualPlan(options,weights,ctx);
    else preview(makePlan(options,weights),ctx,1);
  }
  bind('roll',()=>proceed(ctx.mode==='pick'));
  bind('switchMode',()=>proceed(ctx.mode!=='pick'));
  bind('saveOnly',()=>{if(save({...db,shared:weights})){closePanel();toast('已保存共同偏好');}});
}
