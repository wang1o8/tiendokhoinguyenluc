<!doctype html><html lang="vi"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>7I · Mạch truyện</title>
<style>body{margin:auto;max-width:1160px;background:#f7f3e7;color:#193e39;font:17px/1.55 Georgia,serif;padding:14px}header{border-bottom:2px solid}small,summary,label,button,select,input{font:15px/1.5 system-ui}button,select,input{background:#fffdf6;color:inherit;border:1px solid #b6b39e;padding:8px;border-radius:6px;margin:2px;max-width:100%;box-sizing:border-box}button{cursor:pointer;text-align:left}button:hover,button.active{background:#214940;color:white}main{display:grid;grid-template-columns:30% 1fr;gap:20px}nav{max-height:75vh;overflow:auto}nav button{width:97%}article,nav{min-width:0;overflow-wrap:anywhere}section,details{border-left:3px solid #b2904a;padding:10px;margin:12px 0;background:#fffcf4}strong{color:#a13721}summary{cursor:pointer}pre{white-space:pre-wrap;font-size:14px}h2{margin:8px 0}@media(max-width:680px){main{display:block}nav{max-height:23vh}body{padding:8px}}</style>
<header><b>HỒ SƠ 7I　/　PATHS</b>　<small>Đề xuất nhịp • Chưa áp dụng vào game</small><p>
<input id=q placeholder="Tên, ID, cờ, lời kể…" aria-label="Tìm"><select id=p aria-label="Đường tu"><option value="">Mọi đường tu</option></select><select id=f aria-label="Bộ lọc"><option>Tất cả</option><option>Hẹn thiếu cờ</option><option>Cờ chỉ từ nguồn</option><option>Liền cảnh</option><option>Đã đọc cặp</option><option>Chỉ nối qua cờ</option><option>EX</option><option>Trùng tên</option><option>Chain thiếu tiền đề</option></select> <small id=n></small></header>
<main><nav></nav><article></article></main>
<script>
const db=DATA_HERE,all=Object.values(db),$=s=>document.querySelector(s),nav=$('nav'),art=$('article'),q=$('#q'),p=$('#p'),f=$('#f')
function add(el,tag,str){let a=document.createElement(tag);a.textContent=str;el.append(a);return a}
for(let x of new Set(all.map(e=>e.path)))add(p,'option',x)
function go(el,id){if(id)add(el,'button',db[id].title+' ↗').onclick=()=>{location.hash=id}}
function show(id){
let e=db[id];if(!e)return
art.replaceChildren();art.scrollTop=0
add(art,'small',e.file+' · '+e.type+' · '+e.role);add(art,'h2',e.title);add(art,'small',id);add(art,'p',e.text)
add(art,'pre',JSON.stringify(e.trigger||{},null,2))
for(let a of new Set(e.back.map(([k,s])=>k+' '+s))){let [k,s]=a.split(' ');add(art,'small',k==='Trùng tên'?'Đối chiếu ':k+' từ ');go(art,s)}
e.choices.forEach((c,i)=>{let d=add(art,'details','');add(d,'summary',(i+1)+' · '+c.label);add(d,'pre',JSON.stringify(c,null,2))})
for(let [k,l] of e.links){let b=add(art,'section','')
if(k==='Hẹn'){add(b,'b',l.pace+' · '+l.delay+' · #'+l.choice+' '+l.result);add(b,'div',l.label);add(b,'p',l.log);if(l.note)add(b,'div',l.note);if(l.missing)add(b,'strong','Thiếu '+l.missing+(l.exclusive?' · Chỉ nguồn này cấp trong PATHS':''))}
else add(b,'div',l.flag?l.relation+' · '+l.flag:'Tên chung, chưa xác nhận quan hệ · '+l.names)
go(b,l.target)}
for(let a of nav.children)a.classList.toggle('active',a.dataset.id===id)}
const search=all.map(e=>JSON.stringify([e.id,e.title,e.text,e.trigger,e.choices]).toLowerCase())
function filter(){let v=q.value.trim().toLowerCase(),i=f.selectedIndex
let list=all.filter((e,j)=>(!p.value||e.path===p.value)&&search[j].includes(v)&&(!i||i===5&&e.role===f.value||i===6&&e.file.includes('_ex')||i===8&&e.type==='chain'&&e.role==='Không cần cảnh trước'||e.links.some(([k,l])=>[true,l.missing,l.exclusive,l.pace==='Liền cảnh',l.note,false,false,k==='Trùng tên'][i])))
nav.replaceChildren();$('#n').textContent=list.length+' cảnh'
for(let e of list){let a=add(nav,'button',e.title);a.dataset.id=e.id;a.onclick=()=>{location.hash=e.id;show(e.id)}}
art.replaceChildren();if(list.length)show((list.find(e=>e.id===location.hash.slice(1))||list[0]).id)}
q.oninput=p.onchange=f.onchange=filter;onhashchange=()=>show(location.hash.slice(1));filter()
</script></html>
