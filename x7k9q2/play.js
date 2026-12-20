'use strict';
const lottery=n=>Math.floor(crypto.getRandomValues(new Uint32Array(1))[0]/4294967296*n);
// Weighted sampling without replacement. Only IDs with positive joint weights
// reach this point. The size of a small pool limits the number of distinct poses.
function sample(items,weights,count=1){
  const bag=items.slice(),out=[];
  while(out.length<count&&bag.length){
    let n=lottery(bag.reduce((a,c)=>a+weights[c.id],0));
    const i=bag.findIndex(c=>(n-=weights[c.id])<0);
    out.push(bag.splice(i,1)[0]);
  }
  return out;
}
function makePlan(pool,w,manual=null){
  const lead=manual?.lead||sample(pool.leads,w)[0].lead;
  const role=manual?.role||sample(pool.roles,w)[0];
  const prop=manual?manual.prop:sample(pool.props,w)[0]||null;
  const minutes=sample(pool.times,w)[0].minutes;
  const touches=manual?.touches||sample(pool.touches,w,minutes<=10?2:minutes<=20?3:4);
  const poses=manual?.poses||sample(pool.poses,w,1+lottery(Math.min(pool.poses.length,3)));
  const count=touches.length;
  const steps=touches.map((t,i)=>({...t,span:Math.floor(minutes/count)+(i<minutes%count?1:0)}));
  // Freeze the text both people reviewed. Reopening a plan never re-reads the library.
  return {kind:'night',lead,title:role.title,role:{...role,prose:ROLE_OPENINGS[role.id]},minutes,prop,
    steps:steps.map(t=>customId(t.id)?t:{...t,prose:touchProse(t.id,lead)}),
    poses:poses.map(p=>{
      if(!STORIES[p.id])return {...p,prose:poseProse(p.id)};
      const tone=pool.edition==='mix'?lottery(2):Number(pool.edition||0);
      return {...p,edition:STORY_TONES[tone],prose:poseProse(p.id,tone)};
    })};
}
function manualPlan(pool,w,ctx){
  const dropdown=(id,label,items,empty=false)=>`<label>${label}${select(id,(empty?option('','不用道具',true):'')+
    items.map(x=>option(x.id,esc(x.title))).join(''))}</label>`;
  const pick=(items,type)=>items.map(x=>`<button class="pick" data-${type}="${x.id}" aria-pressed="false"><span>
    ${type==='posechoice'?drawPose(x):''}<strong>${esc(x.title)}</strong><small>${esc(x.body)}</small></span><i>${icon('check',17)}</i></button>`).join('');
  panel('一起挑选',blurb('只列出共同同意的项目。按点选顺序安排，前戏时长在双方接受的范围中随机抽取。')+
    dropdown('lead','由谁主导',pool.leads)+dropdown('role','角色配对',pool.roles)+
    (pool.props.length?dropdown('prop','可选道具',pool.props,true):'')+
    section('前戏 · 选 1–4 项',pick(pool.touches,'touchchoice'))+
    section('体位 · 选 1–3 组',poseLegend+pick(pool.poses,'posechoice')),
    btn('assemble','查看完整安排'),()=>matched(ctx,w,db.shared===w),ctx.booking?.back||closePanel);
  const chosen={touchchoice:[],posechoice:[]};
  for(const [key,limit] of [['touchchoice',4],['posechoice',3]]){
    listen('[data-'+key+']',b=>{
      const a=chosen[key],id=b.dataset[key],i=a.indexOf(id);
      if(i>=0)a.splice(i,1);
      else if(a.length>=limit)return toast('这项最多选 '+limit+' 个');
      else a.push(id);
      sheet.querySelectorAll('[data-'+key+']').forEach(el=>{
        const rank=a.indexOf(el.dataset[key]);
        el.setAttribute('aria-pressed',rank>=0);$('i',el).textContent=rank>=0?rank+1:'';
      });
    });
  }
  bind('assemble',()=>{
    if(!chosen.touchchoice.length||!chosen.posechoice.length)return toast('请至少各选一个前戏动作和体位。');
    const manual={
      lead:pool.leads.find(v=>v.id===val('lead')).lead,role:pool.roles.find(v=>v.id===val('role')),
      prop:pool.props.find(v=>v.id===val('prop'))||null,
      poses:chosen.posechoice.map(id=>pool.poses.find(x=>x.id===id)),
      touches:chosen.touchchoice.map(id=>pool.touches.find(x=>x.id===id))
    };
    preview(makePlan(pool,w,manual),ctx,1);
  });
}
function identities(c){
  const other=c.lead==='男方'?'女方':'男方';
  const [lead,follow]=c.role.title.split(' × ');
  return `<div class="identity"><div><small>${esc(c.lead)}主导</small><strong>${esc(lead)}</strong></div><span>×</span><div><small>${other}跟随</small><strong>${esc(follow)}</strong></div></div>
    <p>${esc(c.role.body)}</p>${c.role.prose?`<blockquote class="opening">${esc(c.role.prose)}</blockquote>`:''}`;
}
function planView(c){
  return `<div class="plan">
    <div class="plate">${identities(c)}<p class="prop">${c.prop?'可选道具 · '+esc(c.prop.title)+'<br>'+esc(c.prop.body):'本次不用道具'}</p></div>
    <h3>前戏 · ${c.minutes} 分钟</h3><p class="muted">故事只供参考，动作按双方的选择来。每段都能休息或跳过。</p>
    <ol class="sequence">${c.steps.map(t=>`<li><b>${esc(t.title)}</b><span>${t.span} 分钟</span><p>${esc(t.body)}</p>${readingText(t.prose,'看前戏细节')}</li>`).join('')}</ol>
    <h3>正式阶段 · ${c.poses.length} 组体位</h3>
    ${c.poses.map(p=>poseView(p)).join('')}
    ${blurb('主导方负责发出邀请。每组体位另外标出由谁带动动作。倒计时结束后，两人都愿意再继续。')}
    </div>`;
}
function preview(c,ctx,n){
  const {booking}=ctx,skip=booking?.back||closePanel;
  const when=booking?dateText(booking.draft.date)+' '+esc(booking.draft.time):'本次试玩，不自动保存';
  const label=n===1?'男方确认，交给女方':booking?'女方确认并锁定':'女方确认';
  panel(who(n)+'确认全部安排',
    `<div class="planTitle">${when}<b>${c.lead}主导 · 前戏 ${c.minutes} 分钟 · ${c.poses.length} 组体位</b>
      <div class="outline"><span>角色</span><div>${esc(c.role.title)}</div>
      <span>前戏</span><div>${c.steps.map(t=>esc(t.title)).join('、')}</div>
      <span>体位</span><div>${c.poses.map(p=>esc(p.title)).join('、')}</div>
      <span>道具</span><div>${esc(c.prop?.title||'不用')}</div></div></div>`+
    planView(c)+blurb(booking?'双方确认后立即锁定，不能重抽。可改期或取消。':consent),
    btn('confirm',label)+btn('decline',booking?'先不锁定，回预约':'这次不玩','text'),null,skip);
  bindStoryLinks(c.poses);
  bind('decline',skip);
  bind('confirm',()=>{
    if(n===1)return handoff(2,'请看完整份安排，愿意再确认。','我是女方，查看全部安排',()=>preview(c,ctx,2),skip);
    if(!booking)return ready(c,null);
    if(booking.draft.date<today()){skip();toast('日期已过，请重新安排。');return;}
    const next={...booking.draft,plan:c};
    if(saveRecord(next,!!booking.orig)){
      shown=next.date.slice(0,7);renderCalendar();detail(next);toast('预约和全部安排已锁定');
    }
  });
}
function openPlan(r){if(r.plan.kind==='night')ready(r.plan,r);else legacyReady(r.plan,r);}
function ready(c,r){
  const exit=r?()=>detail(r):closePanel;
  panel('现在都愿意吗？',`<div class="notice">${icon('clock')}前戏倒计时 ${c.minutes} 分钟</div>`+
    blurb('可以随时说停、暂停计时或结束。计时只控制网页能否进入下一阶段，到点也不会自动开始。退出或刷新会重置倒计时。')+
    (r&&r.date!==today()?blurb('预约日期是 '+dateText(r.date)+'，现在开始不会改动原预约。'):'')+planView(c),
    btn('begin','双方愿意，开始前戏')+btn('later','先不玩','text'),null,exit);
  bindStoryLinks(c.poses);
  bind('later',exit);
  bind('begin',()=>session(c,r));
}
function session(c,r){
  const total=c.minutes*60000;
  let remaining=total,position=-1;
  const controls=group(btn('pause',icon('pause')+'暂停','soft'),btn('stop',icon('stop')+'结束','danger'));
  function actions(){
    bind('pause',pause);bind('stop',end);
    privateResume=pause;
  }
  function pause(){
    panel('已暂停',`<div class="blank">${icon('pause',38)}<h3>先停一会儿</h3>${blurb('两人都愿意时，再从这里继续。')}</div>`,
      btn('continue','都愿意，继续')+btn('stop','结束','danger'),null,end);
    bind('continue',()=>position<0?foreplay():stage());
    bind('stop',end);
  }
  function foreplay(){
    panel('前戏进行中',
      `<div class="timer"><svg aria-hidden="true" viewBox="0 0 168 168"><circle cx="84" cy="84" r="77"/><circle id="ring" cx="84" cy="84" r="77" pathLength="100" stroke-dasharray="100 100" transform="rotate(-90 84 84)"/></svg>
        <div><small>剩余时间</small><b id="left"></b></div></div>
        <div id="currentStep" aria-live="polite"></div>
        <div class="plate">${identities(c)}${c.prop?`<p class="prop">${esc(c.prop.title)} · 可不用<br>${esc(c.prop.body)}</p>`:''}</div>`,
      btn('advance','倒计时结束后才能继续','primary','disabled')+controls,null,end);
    const start=performance.now(),initial=remaining;
    let previous=-1;
    function tick(){
      remaining=Math.max(0,initial-(performance.now()-start));
      const seconds=Math.ceil(remaining/1000);
      $('#left').textContent=pad(Math.floor(seconds/60))+':'+pad(seconds%60);
      $('#ring').setAttribute('stroke-dashoffset',100*(1-remaining/total));
      let cumulative=0;
      const step=c.steps.findIndex(t=>{cumulative+=t.span*60000;return total-remaining<cumulative;});
      if(remaining<=0){
        if(!$('#advance').disabled)return;
        $('#currentStep').innerHTML='<h3>前戏时间已到</h3><p>现在都想继续吗？也可以直接结束。</p>';
        $('#advance').disabled=false;
        $('#advance').textContent='双方愿意，进入第 1 组';
      }else if(step!==previous){
        previous=step;
        const x=c.steps[step];
        $('#currentStep').innerHTML=`<small>动作 ${step+1} / ${c.steps.length} · ${x.span} 分钟</small><h3>${esc(x.title)}</h3><p>${esc(x.body)}</p>${readingText(x.prose,'看前戏细节',true)}`;
        if(step>0) $('.scroll').scrollTop=0;
      }
    }
    tick();
    const interval=setInterval(tick,250);
    onLeave=()=>{clearInterval(interval);remaining=Math.max(0,initial-(performance.now()-start));};
    bind('advance',()=>{if(remaining>0)return;position=0;stage();});
    actions();
  }
  function stage(){
    if(remaining>0)return foreplay();
    const last=position===c.poses.length-1;
    panel('体位 '+(position+1)+' / '+c.poses.length,poseView(c.poses[position],true)+blurb('任何一方想停，就停下来。'),
      (last?'':btn('advance','双方愿意，进入下一组'))+controls,null,end);
    bindStoryLinks([c.poses[position]]);
    bind('advance',()=>{if(!last){position++;stage();}});
    actions();
  }
  function end(){
    panel('这次到这里',`<div class="blank">${icon('heart',38)}<h3>${r?'原预约保持不变':'没有自动保存记录'}</h3>${blurb('愿意的话，可以在日历中留下一句回忆。')}</div>`,
      btn('finish','结束并返回')+btn('remember',r?'记为已发生':'留一句回忆','soft'));
    bind('finish',closePanel);
    bind('remember',()=>r?edit(r,today(),'history'):edit(null,today(),'history',false,{id:newId(),date:today(),time:'',type:'history',theme:'',note:'',plan:c},true));
  }
  foreplay();
}
