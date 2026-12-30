import {readContent,type ContentTag} from '../../tuTien/contentSettings'
import {useEffect,useState} from 'react'
import {createPortal} from 'react-dom'
import {catalog,index,neighbors,type Entry,type Manifest} from '../../tuTien/orchestraCatalog'
import './chronicles.css'
const labels:Record<string,string>={methods:'Công pháp',creatures:'Sinh vật',resources:'Tài nguyên',treasures:'Bảo vật',recipes:'Công thức',places:'Địa danh',connections:'Tuyến đường',factions:'Thế lực',ancient_sites:'Di tích',battlefields:'Chiến trường',realms:'Cảnh giới',realm_comparisons:'Đối chiếu cảnh giới'}
const fold=(s:string)=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d')
function prose(x:unknown):string{
 if(x==null||typeof x==='boolean')return ''
 if(typeof x==='object')return Object.values(x).map(prose).filter(Boolean).join(' · ')
 return String(x)
}
function Shelf({close}:{close:()=>void}){
 const [m,manifest]=useState<Manifest>(),[k,group]=useState('methods'),[q,query]=useState(''),[err,error]=useState('')
 const [data,rows]=useState<Entry[]>([]),[extra,related]=useState<Entry[]>([]),[pick,select]=useState('')
 useEffect(()=>{index().then(manifest).catch(e=>error(e.message))},[])
 useEffect(()=>{
 if(!m)return
 let active=true
 rows([]);related([]);error('')
 const pair=({places:'connections',connections:'places',realm_comparisons:'realms',realms:'realm_comparisons'} as Record<string,string>)[k]
 Promise.all([catalog(k,m),pair?catalog(pair,m):Promise.resolve([])]).then(([a,b])=>{if(active){rows(a.filter(x=>{
 const f=x.mechanics?.facts
 if(k==='battlefields'&&Array.isArray(f?.content_tags)&&f.content_tags.some((tag:ContentTag)=>!readContent()[tag]))return false
 return true
 }));related(b)}}).catch(e=>{if(active)error(e.message)})
 return ()=>{active=false}
 },[k,m])
 function jump(key:string,id=''){group(key);query('');select(id)}
 const name=(id?:string)=>extra.find(x=>x.id===id)?.name||data.find(x=>x.id===id)?.name||id
 const title=(x:Entry)=>x.name||name(x.left_id)+' / '+name(x.right_id)+' · '+x.scenario?.replaceAll('_',' ')
 const hits=data.filter(x=>fold([title(x),x.id,...(x.aliases??[])].join(' ')).includes(fold(q)))
 const item=hits.find(x=>(x.id||title(x))===pick)??hits[0]
 const facts=item?.mechanics?.facts??item?.facts
 const concealed=typeof item?.description==='object'
 const visibleFacts=concealed?undefined:k==='ancient_sites'?facts?.rumors:facts
 return <div className="chron shelf" role="dialog" aria-label="Vạn vật chí"><main>
 <header><button onClick={close}>‹ Trở lại</button><small>VẠN VẬT CHÍ　/　V3 · V4</small></header>
 {err&&<p role="alert">{err}</p>}
 {m&&<><select aria-label="Danh mục" value={k} onChange={e=>jump(e.target.value)}>{Object.keys(labels).filter(x=>m.counts[x]).map(x=><option key={x} value={x}>{labels[x]} · {m.counts[x]}</option>)}</select>
 <input type="search" placeholder="Tìm tên, bí danh hoặc mã…" aria-label="Tra cứu" value={q} onChange={e=>{query(e.target.value);select('')}}/>
 <select aria-label="Kết quả" value={item?item.id||title(item):''} onChange={e=>select(e.target.value)}>{hits.map((x,i)=><option key={i} value={x.id||title(x)}>{title(x)}</option>)}</select>
 {item?<article><small>{labels[k]}　/　{hits.length} kết quả</small><h2>{title(item)}</h2>
 <p>{typeof item.description==='object'?prose(item.description.first_sight):item.description||item.verdict}</p>
 {k==='places'&&neighbors(item.id,extra).map(x=><button key={x.id} onClick={()=>jump('connections',x.id)}>{x.name} →</button>)}
 {k==='connections'&&[facts.from_id,facts.to_id].map((id,i)=><button key={i} onClick={()=>jump('places',id)}>{i?'Đến':'Từ'} · {name(id)}</button>)}
 {k==='realms'&&<>
 {[...(item.previous_ids??[]),...(item.next_ids??[])].filter(id=>data.some(x=>x.id===id)).map(id=><button key={id} onClick={()=>jump(k,id)}>Chuyển cảnh giới · {name(id)}</button>)}
 {extra.filter(x=>[x.left_id,x.right_id].includes(item.id)).map((x,i)=><button key={i} onClick={()=>jump('realm_comparisons',title(x))}>{title(x)} →</button>)}</>}
 <p>{prose(item.decisive_rule||visibleFacts)}</p>
 {!concealed&&<details><summary>Điều kiện và cơ chế</summary><p>{prose(item.assumptions??item.design??item.mechanics?.design)}</p></details>}
 </article>:<p>{data.length?'Không tìm thấy':'Đang đọc…'}</p>}</>}
 </main></div>
}
export function Compendium(){
 const [shown,show]=useState(false)
 return <><button type="button" onClick={()=>show(true)}>Vạn vật chí</button>{shown&&createPortal(<Shelf close={()=>show(false)}/>,document.body)}</>
}

