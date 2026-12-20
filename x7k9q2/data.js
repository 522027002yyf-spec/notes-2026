'use strict';
const KEY = 'tonight.private.v1';
const MOODS = ['逗趣','浪漫','暧昧'];
const LENGTHS = [5,10,20];
const pad = n => String(n).padStart(2, '0');
const dayKey = d => String(d.getFullYear()).padStart(4,'0')+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today = () => dayKey(new Date());
const readDay = key => new Date(key+'T12:00:00');
const validDay = s => typeof s === 'string' && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(s) && s>='0001-01-01' && dayKey(readDay(s)) === s;
const validTime = s => s==='' || (typeof s==='string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s));
const newId = () => 'u'+Array.from(crypto.getRandomValues(new Uint8Array(16)), n=>n.toString(16).padStart(2,'0')).join('');
const customId = s => typeof s==='string' && /^u[a-f0-9]{32}$/.test(s);
const validId = s => customId(s) || CARDS.some(c=>c.id===s);
const str = (s, max, required=false) => typeof s === 'string' && s.length<=max && (!required||s.trim().length>0);
const unique = list => new Set(list).size === list.length;
function isCard(c) {
  return c && validId(c.id) && str(c.title,40,true) && MOODS.includes(c.mood) && LENGTHS.includes(c.minutes)
    && str(c.first,60,true) && str(c.body,500,true)
    && (c.kind==='dice' || (c.kind==='story' && Array.isArray(c.roles) && c.roles.length===2
      && c.roles.every(r=>r && str(r.name,32,true) && str(r.line,250,true) && str(r.goal,250,true))));
}

const LEADS=[{id:'lm',title:'男方主导',body:'男方发出邀请，女方选择如何回应。',lead:'男方'},
             {id:'lf',title:'女方主导',body:'女方发出邀请，男方选择如何回应。',lead:'女方'}];
const TIMES=[10,15,20,25,30].map(m=>({id:'m'+m,title:m+' 分钟',minutes:m,body:''}));
const poseId=id=>POSES.some(p=>p.id===id);
const validList=list=>list===undefined||Array.isArray(list)&&list.every(poseId)&&unique(list);
function isNight(c) {
  const hasText=x=>x&&str(x.title,80,true)&&str(x.body,650,true)
    && (x.prose===undefined || str(x.prose,750,true));
  return c && c.kind==='night' && str(c.title,90,true) && ['男方','女方'].includes(c.lead)
    && TIMES.some(t=>t.minutes===c.minutes) && hasText(c.role) && ROLES.some(x=>x.id===c.role.id)
    && (c.prop===null || (hasText(c.prop)&&PROPS.some(x=>x.id===c.prop.id)))
    && Array.isArray(c.steps) && c.steps.length>0 && c.steps.length<=4
    && c.steps.every(x=>hasText(x)&&Number.isInteger(x.span)&&x.span>0 && (customId(x.id)||TOUCHES.some(t=>t.id===x.id)))
    && c.steps.reduce((n,x)=>n+x.span,0)===c.minutes && unique(c.steps.map(x=>x.id))
    && Array.isArray(c.poses) && c.poses.length>=1 && c.poses.length<=3 && c.poses.every(x=>hasText(x)&&poseId(x.id)
      && [1,2,3].includes(x.level)&&[1,2,3].includes(x.effort)&&['男方','女方','双方'].includes(x.lead)
      && (x.edition===undefined || STORY_TONES.includes(x.edition))
      && str(x.motion,320,true)&&str(x.group,30,true)) && unique(c.poses.map(x=>x.id));
}
function validOptions(d){
  if(!validList(d.stars)||!validList(d.excluded))return false;
  if(d.shared==null)return true;
  const valid=new Set([...TOUCHES,...ROLES,...POSES,...PROPS,...TIMES,...LEADS,...d.custom].map(x=>x.id));
  return typeof d.shared==='object'&&!Array.isArray(d.shared)&&Object.entries(d.shared).every(([key,v])=>valid.has(key)&&Number.isInteger(v)&&v>0&&v<=16);
}

// A booked plan is a complete snapshot, independent of the current card library.
function isRecord(r) {
  return r && customId(r.id) && validDay(r.date) && validTime(r.time)
    && str(r.theme,60) && str(r.note,1000) && ['booking','history'].includes(r.type)
    && (r.plan===null || isCard(r.plan) || isNight(r.plan));
}
function validate(d) {
  if (!d || d.version!==1 || !Array.isArray(d.records) || !Array.isArray(d.custom) || !Array.isArray(d.favorites)
    || !d.records.every(isRecord) || !unique(d.records.map(r=>r.id))
    || !d.custom.every(c=>isCard(c) && customId(c.id)) || !unique(d.custom.map(c=>c.id))
    || !d.favorites.every(validId) || !unique(d.favorites) || !validOptions(d)) throw Error('无法识别记录格式，原有数据未改动。');
  return d;
}
let db = {version:1, records:[], custom:[], favorites:[]}, raw = null, readable = true, damaged = false;
const deck = () => CARDS.concat(db.custom);
const favorite = c => db.favorites.includes(c.id);
const record = id => db.records.find(r=>r.id===id);
function readLocal() {
  damaged = false;
  try {
    raw = localStorage.getItem(KEY);
    if (raw!==null) {
      damaged = true;
      db = validate(JSON.parse(raw));
      damaged = false;
    }
    else db = {version:1, records:[], custom:[], favorites:[]};
    readable = true;
    document.querySelector('#warning').hidden=true;
  } catch {
    db = {version:1, records:[], custom:[], favorites:[]};
    readable = false;
    const el = document.querySelector('#warning');
    el.textContent=damaged?'本机记录格式异常。已暂停保存和导出，可在「隐私与备份」中导入有效备份。':'无法读取本机记录。为保护原数据，已暂停写入。请检查 Safari 储存权限或重新打开网页。';
    el.hidden=false;
  }
}
function save(next,restoring=false) {
  try {
    if (!readable && !(restoring && damaged)) throw Error('storage');
    if (localStorage.getItem(KEY)!==raw) {
      refreshLocal();
      return false;
    }
    const encoded = JSON.stringify(validate(next));
    localStorage.setItem(KEY,encoded);
    raw=encoded;
    db=next;
    readable=true;
    damaged=false;
    document.querySelector('#warning').hidden=true;
    return true;
  } catch {
    toast('保存失败，原记录未改动。请检查储存权限和剩余空间。');
    return false;
  }
}
function saveRecord(r, existing=false) {
  const old = record(r.id);
  if (existing!==!!old || (old?.plan && JSON.stringify(r.plan)!==JSON.stringify(old.plan))
    || (old?.type==='history' && r.type!=='history')) {
    toast('这条记录已经改变，请重新打开。');
    return false;
  }
  return save({...db,records:old?db.records.map(item=>item===old?r:item):[...db.records,r]});
}
readLocal();
