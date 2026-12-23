const D = window.SITE_DATA;
const $ = id => document.getElementById(id);
const fmt = n => "¥" + n.toLocaleString("ja-JP");
const iso = d => d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0") + "-" + String(d.getDate()).padStart(2,"0");
const today = new Date(); today.setHours(0,0,0,0);
let selected = new Date(today);

$("todayLabel").textContent = `${today.getMonth()+1}月${today.getDate()}日 星期${"日一二三四五六"[today.getDay()]} · 中野`;

// 一周日历条（周一起）
function renderWeek(){
  const monday = new Date(today); monday.setDate(today.getDate() - ((today.getDay()+6)%7));
  $("weekStrip").innerHTML = "";
  for(let i=0;i<7;i++){
    const d = new Date(monday); d.setDate(monday.getDate()+i);
    const b = document.createElement("button");
    if(iso(d)===iso(selected)) b.classList.add("sel");
    if(D.events.some(e=>e.date===iso(d))) b.classList.add("has");
    b.innerHTML = `<div class="wd${i===6?" sun":""}">周${"一二三四五六日"[i]}</div><div class="dn">${d.getDate()}</div><div class="dot"></div>`;
    b.onclick = () => { selected = d; renderWeek(); renderDay(); };
    $("weekStrip").appendChild(b);
  }
}
function row(time, icon, title, side, amber){
  return `<li class="row">${time?`<span class="row-time">${time}</span>`:""}<span class="row-icon${amber?" amber":""}">${icon}</span><span class="row-main">${title}</span>${side?`<span class="row-side">${side}</span>`:""}</li>`;
}
function renderDay(){
  const isToday = iso(selected)===iso(today);
  $("dayTitle").textContent = isToday ? "今天" : `${selected.getMonth()+1}月${selected.getDate()}日`;
  const items = [
    ...D.daily.filter(x=>x.weekdays.includes(selected.getDay())),
    ...D.events.filter(e=>e.date===iso(selected))
  ].sort((a,b)=>(a.time||"99").localeCompare(b.time||"99"));
  $("dayEvents").innerHTML = items.length ? items.map(x=>row(x.time,x.icon,x.title,x.side)).join("")
    : `<li class="row"><span class="row-main" style="color:var(--muted)">这天没有安排</span></li>`;
}
$("reminders").innerHTML = D.reminders.map(r=>row("",r.icon,r.title,r.side,true)).join("");
const bal = D.ledger.income - D.ledger.expense;
$("balanceNum").textContent = (bal<0?"-":"") + fmt(Math.abs(bal));
$("balanceSub").textContent = `收入${fmt(D.ledger.income)} 支出${fmt(D.ledger.expense)}`;
$("wageNum").textContent = fmt(D.ledger.wage);
$("wageSub").textContent = D.ledger.wageNote;
$("wishPlace").textContent = D.wishPlace.name; $("wishPlaceSub").textContent = D.wishPlace.sub;
$("wishBuy").textContent = D.wishBuy.name; $("wishBuySub").textContent = D.wishBuy.sub;
$("upcoming").innerHTML = D.events.filter(e=>e.date>=iso(today)).slice(0,3)
  .map(e=>row(e.date.slice(5).replace("-","/")+" "+e.time, e.icon, e.title, e.side)).join("");
$("allEvents").innerHTML = D.events.map(e=>row(e.date.slice(5).replace("-","/")+" "+e.time, e.icon, e.title, e.side)).join("");
$("ledgerRows").innerHTML =
  row("","¥","12月收入",fmt(D.ledger.income)) +
  row("","¥","12月支出",fmt(D.ledger.expense)) +
  row("","¥","12月结余",(bal<0?"-":"")+fmt(Math.abs(bal))) +
  row("","▦","严12月工资（已上9班）",fmt(D.ledger.wage));

// 待办（本地保存，部署后进数据库）
let todos = JSON.parse(localStorage.getItem("couple_todos") || "null") || D.todos;
function renderTodos(){
  const html = todos.map((t,i)=>`<li class="row${t.done?" done":""}"><button class="todo-check" data-i="${i}">${t.done?"✓":""}</button><span class="row-main">${t.title}</span></li>`).join("");
  $("todos").innerHTML = html; $("allTodos").innerHTML = html;
  document.querySelectorAll(".todo-check").forEach(b=>b.onclick=()=>{
    todos[+b.dataset.i].done = !todos[+b.dataset.i].done;
    localStorage.setItem("couple_todos", JSON.stringify(todos)); renderTodos();
  });
}
$("addTodo").onclick = () => {
  const t = prompt("加一条待办"); if(!t) return;
  todos.push({title:t, done:false});
  localStorage.setItem("couple_todos", JSON.stringify(todos)); renderTodos();
};

// 底部导航
document.querySelectorAll("#tabbar button").forEach(b=>b.onclick=()=>{
  document.querySelectorAll("#tabbar button").forEach(x=>x.classList.toggle("active",x===b));
  ["today","list","cal","ledger","more"].forEach(v=>$("view-"+v).classList.toggle("hidden",v!==b.dataset.view));
  window.scrollTo(0,0);
});

renderWeek(); renderDay(); renderTodos();
