export const pathOf=(m?:Manifest)=>m?.release?'/orchestra/releases/'+m.release+'/':'/orchestra/'
export type Manifest={release?:string,routes:{id:string,title:string,faces:string[],version:string,nodes:number}[],counts:Record<string,number>}
export type Entry={id:string,name:string,description?:string|Record<string,string>,aliases?:string[],mechanics?:{facts:any,design:any},facts?:any,design?:any,previous_ids?:string[],next_ids?:string[],left_id?:string,right_id?:string,scenario?:string,verdict?:string,decisive_rule?:string,assumptions?:any}
async function load(path:string){
 const res=await fetch('/orchestra/'+path,{cache:'no-cache'})
 if(!res.ok)throw Error('Không tải được '+path)
 return res.text()
}
export async function index():Promise<Manifest>{
 const data=JSON.parse(await load('manifest.json'))
 if(!Array.isArray(data.routes)||!data.counts)throw Error('Thiếu danh mục')
 return data
}
export function parseRows(raw:string,count:number){
 const rows:Entry[]=raw.replace(/^\uFEFF/,'').split(/\r?\n/).filter(x=>x.trim()).map(x=>JSON.parse(x))
 if(rows.length!==count)throw Error('Số mục không khớp danh mục. Hãy nạp lại.')
 return rows
}
export async function catalog(k:string,m:Manifest){
 if(!Object.hasOwn(m.counts,k)||!/^\w+$/.test(k))throw Error('Nhóm không hợp lệ')
 return parseRows(await load((m.release?'releases/'+m.release+'/':'')+k+'.jsonl'),m.counts[k])
}
export function neighbors(id:string,edges:Entry[]){
 return edges.filter(x=>{const f=x.mechanics?.facts;return f?.from_id===id||(f?.direction==='bidirectional'&&f.to_id===id)})
}

