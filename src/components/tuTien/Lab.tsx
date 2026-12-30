import {titles as fairTitles} from '../../tuTien/fair'
import {tiers} from '../../tuTien/arcade/procedural'
import {useEffect,useRef,useState} from 'react'
import {inLab,useTuTienStore,tuTienStore as store,type JournalSubMode} from '../../tuTien/store'
import {getAllEvents,rollInitialStats} from '../../tuTien/engine'
import {CULTIVATION_PATHS,type BottomTabId} from '../../tuTien/types'
import {styles,titles} from '../../tuTien/martial'
import {names} from '../../tuTien/nghe'
import './lab.css'

const tabs:Record<BottomTabId,string>={journal:'Nhật ký · Bến sông',bag:'Hành trang',skills:'Công pháp',artifacts:'Pháp bảo',sect:'Tông môn',reputation:'Danh tiếng',world:'Thiên hạ'}
const modes:Record<JournalSubMode,string>={menu:'Khởi hành',seclude:'Tĩnh tọa · Trận đồ',craft:'Xưởng chế tác',market:'Chợ',pets:'Linh thú'}
const query=new URLSearchParams(location.search)
const current=CULTIVATION_PATHS.find(p=>p.id===query.get('dao'))??CULTIVATION_PATHS[0]
const variant=[0,1,2].find(i=>String(i)===query.get('variant'))??0
const tier=titles.findIndex((_,i)=>String(i)===query.get('tier'))
function launch(target:string){
 const [kind,value]=target.split(/:(.*)/)
 const id=Number(value)
 const event=kind==='event'?getAllEvents().find(e=>e.id===value):undefined
 if(kind==='event'&&!event)return false
 
 store.startNewRun({name:'Thử chiêu',gender:'female',mode:'custom',backgroundId:'son_thon',talentIds:[],pathId:current.id,...rollInitialStats('son_thon',[])})
 store.prepareLab(current.id,900+variant,kind==='break',event?.id)
 if(kind==='art'&&[...names,...fairTitles][id])store.beginArt(id,query.get('free')==='1',variant,Number(query.get('woodLevel')??0),Number(query.get('woodSeed')??900+variant))
 if(kind==='fight'&&styles[id])store.rain(id,Math.max(0,tier))
 if(kind==='tab'&&Object.hasOwn(tabs,value))store.setTab(value as BottomTabId)
 if(kind==='mode'&&Object.hasOwn(modes,value))store.setSubMode(value as JournalSubMode)
 if(kind==='break')store.setSubMode('seclude')
 return true
}
export function Lab(){
 const {ui}=useTuTienStore()
 const ref=useRef<HTMLDialogElement>(null)
 function show(){
  document.querySelector<HTMLButtonElement>('.arc9 header button:not(:disabled),.wood9 header button:not(:disabled)')?.click()
  ref.current?.showModal()
 }
 const [dao,path]=useState(current.id),[v,pick]=useState(variant),[level,choose]=useState(tier<0?1:tier)
 const [wood,change]=useState(Number(query.get('woodLevel')??0))
 const [seed,roll]=useState(query.get('woodSeed')??String(crypto.getRandomValues(new Uint32Array(1))[0]))
 const [free,toggle]=useState(query.get('free')==='1')
 const [search,filter]=useState('')
 const [error,fail]=useState('')
 useEffect(()=>{
  const key=(e:KeyboardEvent)=>{
   if(e.key==='F3'){
    e.preventDefault();e.stopImmediatePropagation()
    if(!e.repeat){const d=ref.current;if(d?.open)d.close();else show()}
   }else if(ref.current?.open)e.stopPropagation()
  }
  window.addEventListener('keydown',key,true)
  return ()=>window.removeEventListener('keydown',key,true)
 },[])
 useEffect(()=>{
  if(!inLab)return
  const url=new URL(location.href),target=url.searchParams.get('try')
  if(!target||target.startsWith('event:')&&!ui.loadedPackEvents)return
  url.searchParams.delete('try');history.replaceState(null,'',url)
  if(!launch(target)){fail('Chưa tải được sự kiện này. Hãy chọn lại.');ref.current?.showModal()}
 },[ui.loadedPackEvents])
 const link=(key:string,name:string)=>{
  const url=new URL(location.href)
  url.search=new URLSearchParams({f3:'1',try:key,dao,woodSeed:seed,woodLevel:String(wood),variant:String(v),tier:String(level),free:free?'1':'0'}).toString()
  return <a key={key} href={url.href} target={inLab?'_self':'_blank'} rel="noopener" onClick={()=>ref.current?.close()}>{name}</a>
 }
 const q=search.trim().toLocaleLowerCase('vi')
 const events=q?getAllEvents().filter(e=>(e.title+' '+e.id).toLocaleLowerCase('vi').includes(q)).slice(0,20):[]
 return <>
 <button className="f3key" onClick={show}>{inLab?'F3 · THỬ':'F3'}</button>
 <dialog ref={ref} className="lab3" aria-label="Thử nhanh">
 <header><strong>F3 · Thử nhanh</strong><button onClick={()=>ref.current?.close()}>Đóng</button></header>
 <p>{inLab?'Đang ở bản thử. Chọn bài mới sẽ thay nhân vật thử. Đóng thẻ để về bản chính.':'Mở trong thẻ riêng với nhân vật thử, 50.000 linh thạch và 8 mảnh di vật. Không ghi vào hành trình chính.'}</p>
 {error&&<p>{error}</p>}
 <label>Đạo lộ <select value={dao} onChange={e=>path(e.target.value as typeof dao)}>{CULTIVATION_PATHS.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
 <h3>Bách nghệ</h3>
 <label>Biến thể <select value={v} onChange={e=>pick(+e.target.value)}>{[0,1,2].map(i=><option key={i} value={i}>{i+1}</option>)}</select></label>
 <label><input type="checkbox" checked={free} onChange={e=>toggle(e.target.checked)}/> Luyện không thưởng</label>
 <details><summary>Độ khó và seed · {tiers[wood]} · seed {seed}</summary>
 <select aria-label="Cấp Bách nghệ" value={wood} onChange={e=>change(+e.target.value)}>{tiers.map((t,i)=><option key={i} value={i}>{t}</option>)}</select>
 <input aria-label="Seed Bách nghệ" inputMode="numeric" style={{width:'9em'}} value={seed} onChange={e=>roll(e.target.value.replace(/[^0-9]/g,'').slice(0,10))}/>
 <button onClick={()=>roll(String(crypto.getRandomValues(new Uint32Array(1))[0]))}>Đổi seed</button></details>
 <section>{[...names,...fairTitles].map((n,i)=>link('art:'+i,n))}</section>
 <h3>Võ đạo · Bến mưa</h3>
 <select aria-label="Thế trận thử" value={level} onChange={e=>choose(+e.target.value)}>{titles.map((t,i)=><option key={i} value={i}>{t}</option>)}</select>
 <section>{styles.map((n,i)=>link('fight:'+i,n))}</section>
 <h3>Hành trình</h3>
 <section>{Object.entries(tabs).map(([k,n])=>link('tab:'+k,n))}{Object.entries(modes).map(([k,n])=>link('mode:'+k,n))}{link('break','Đầy tu vi · Phá cảnh')}</section>
 <h3>Sự kiện · {ui.loadedPackEvents>0?ui.loadedPackEvents+' cảnh ngoài đã tải':ui.loadedPackEvents?'Lỗi tải gói':'Đang tải gói'}</h3>
 <p>Mở trực tiếp để thử lời thoại, bỏ qua điều kiện xuất hiện. Hiện tối đa 20 kết quả.</p>
 <input type="search" placeholder="Tên cảnh hoặc ID" value={search} onChange={e=>filter(e.target.value)}/>
 <section>{events.map(e=>link('event:'+e.id,e.title+' · '+e.id))}</section>
 {q&&!events.length&&'Chưa tìm thấy cảnh.'}
 </dialog></>
}
