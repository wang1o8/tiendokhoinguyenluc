import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
const report={}
for(const file of readdirSync('public/orchestra').filter(x=>x.endsWith('.jsonl'))){
 const rows=readFileSync('public/orchestra/'+file,'utf8').trim().split(/\r?\n/).map(x=>JSON.parse(x))
 report[file]={rows:rows.length,unique:new Set(rows.map(x=>x.id).filter(Boolean)).size}
 if(file==='treasures.jsonl'&&!rows.some(x=>x.id==='trs_bltt_nghiep_hoa_kiem'&&x.kind==='weapon'))throw Error('Thiếu hồ sơ kiếm')
}
report.catalogs=readdirSync('story_pipeline/inbox/orchestra/v4/catalogs')
writeFileSync('docs/gameplay-reborn/10/catalog.json',JSON.stringify(report,null,2))
