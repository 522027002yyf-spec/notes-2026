// 框架种子数据：真实已知项（2026-12-23）。部署后由 Worker API + D1 提供。
window.SITE_DATA = {
  events: [
    {date:"2026-12-25", time:"19:00", title:"兼职班", side:"4小时", icon:"▦"},
    {date:"2026-12-27", time:"19:00", title:"兼职班", side:"4小时", icon:"▦"},
    {date:"2026-12-28", time:"19:00", title:"兼职班", side:"4小时", icon:"▦"},
    {date:"2026-12-29", time:"18:00", title:"兼职班", side:"5小时", icon:"▦"},
    {date:"2027-01-05", time:"02:00", title:"回国 · 羽田→上海", side:"9C8516", icon:"✈"},
    {date:"2027-01-13", time:"01:10", title:"返日 · 上海→羽田", side:"MM876", icon:"✈"},
    {date:"2027-01-15", time:"", title:"恢复上班", side:"", icon:"▦"},
    {date:"2027-01-18", time:"10:00", title:"理财研究启动", side:"", icon:"¥"}
  ],
  daily: [
    {time:"13:20", title:"语校上课", side:"", icon:"▤", weekdays:[1,2,3,4,5]},
    {time:"09:00", title:"眼药三种", side:"3种", icon:"✎", weekdays:[0,1,2,3,4,5,6]},
    {time:"13:00", title:"眼药蓝+绿", side:"2种", icon:"✎", weekdays:[0,1,2,3,4,5,6]},
    {time:"18:00", title:"眼药三种", side:"3种", icon:"✎", weekdays:[0,1,2,3,4,5,6]}
  ],
  reminders: [
    {title:"给奶奶选电加热背心", side:"12月28–30日前下单", icon:"▦"},
    {title:"店长请假回复", side:"待确认", icon:"✉"},
    {title:"广发卡还款", side:"2月2日起提醒", icon:"▭"}
  ],
  ledger: {income:71647, expense:113705, wage:54747, wageNote:"已上9班 · 还剩4班"},
  todos: [
    {title:"给奶奶选电加热背心（先定白天穿/睡觉穿）", done:false},
    {title:"周末兼职打电话（鹤三和 / TRIAL GO）", done:false},
    {title:"iPad 影子跟读证书信任+录音试一次", done:false}
  ],
  wishPlace:{name:"高円寺一带", sub:"周末活动雷达里挑"},
  wishBuy:{name:"折叠键盘 BOW HB318D", sub:"1月回国京东买"}
};
