'use strict';
// Available only from an existing first-edition booking.
function legacyReady(c,r) {
  panel('现在都想玩吗？',cardView(c)+blurb(consent)+
    (r&&r.date!==today()?blurb('原预约在 '+dateText(r.date)+'，此处开始不会更改那条预约。'):''),
    btn('begin','两人都愿意，开始')+btn('later','先不玩','text'),null,r?()=>detail(r):closePanel);
  bindStar(c);
  bind('later',r?()=>detail(r):closePanel);
  bind('begin',()=>legacySession(c,r));
}
function legacySession(c,r){
  const controls=group(btn('pause',icon('pause')+'暂停','soft'),btn('stop',icon('stop')+'结束','danger'));
  function actions(resume){
    bind('pause',()=>pause(resume));bind('stop',end);
    privateResume=()=>pause(resume);
  }
  function pause(resume){
    panel('已暂停',`<div class="blank">${icon('pause',40)}<h3>慢慢来，先歇一会儿</h3>${blurb('只有两个人都想继续时，再回到玩法。')}</div>`,btn('continue','都愿意，继续')+btn('stop','结束','danger'),null,end);
    bind('continue',resume);bind('stop',end);
  }
  function role(i){
    const data=c.roles[i];
    function pass(){
      handoff(i+1,'只看自己的角色，记下开场台词和小目标。','查看我的角色',show,end,controls);
      actions(pass);
    }
    function show(){
      panel(who(i+1)+'的角色',`<article class="card story"><div class="meta">${esc(c.title)} · ${c.minutes} 分钟</div><h3>${esc(data.name)}</h3><b>开场台词</b><p class="words">${esc(data.line)}</p><b>我的小目标</b><p class="words">${esc(data.goal)}</p></article>`,
        btn('hide',i===0?'隐藏并交给第二位':'隐藏角色，一起开场')+controls,null,end);
      bind('hide',()=>i===0?role(1):play());
      actions(pass);
    }
    pass();
  }
  function play(){
    panel(c.kind==='story'?'小剧场进行中':'一起玩吧',cardView(c,false)+blurb(c.kind==='story'?'第一位先开场，忘词也可以即兴发挥。':'分不出先后时，先拿手机的人开始。'),
      (c.kind==='story'?btn('reread','轮流再看角色卡','lav'):'')+controls,null,end);
    bind('reread',()=>role(0));actions(play);
  }
  function end(){
    panel('这次到这里',`<div class="blank">${icon('heart',38)}<h3>${r?'原预约保持不变':'没有自动保存记录'}</h3>${blurb('愿意的话，可以在日历中留下一句回忆。')}</div>`,
      btn('finish','结束并返回')+btn('remember',r?'记为已发生':'留一句回忆','soft'));
    bind('finish',closePanel);
    bind('remember',()=>r?edit(r,today(),'history'):edit(null,today(),'history',false,{id:newId(),date:today(),time:'',type:'history',theme:'',note:'',plan:c},true));
  }
  if(c.kind==='story')role(0);else play();
}
