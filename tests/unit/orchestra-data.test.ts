import {test,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {parseRows,neighbors} from '../../src/tuTien/orchestraCatalog'
import {anatomy,permits,syncSocial} from '../../src/tuTien/giangHo'
const root='public/orchestra/'
const release=JSON.parse(readFileSync(root+'manifest.json','utf8')).release
const read=(f:string)=>readFileSync(root+(f==='manifest.json'||!release?'':'releases/'+release+'/')+f,'utf8')
test('manifest and references',()=>{
 const m=JSON.parse(read('manifest.json'))
 const rows=Object.fromEntries(Object.keys(m.counts).map(k=>[k,parseRows(read(k+'.jsonl'),m.counts[k])]))
 const ids=new Set(rows.realms.map(x=>x.id))
 for(const x of rows.realm_comparisons)expect(ids.has(x.left_id!)&&ids.has(x.right_id!)).toBe(true)
 for(const x of rows.connections)expect(neighbors(x.mechanics!.facts.from_id,rows.connections)).toContain(x)
 for(const r of m.routes)expect(JSON.parse(read(r.id+'.json')).nodes.length).toBe(r.nodes)
})
test('body gate & refusal',()=>{
 const s={species_form:'beast_wild',anatomy_is_cub:true,anatomy_has_hands:false,anatomy_can_read:false,pacts_refused:true,consent_human:true,consent_beast:true}
 for(const k of ['sword','sign','count_silver','read','speak','master_pact'])expect(permits(s,k)).toBe(false)
 expect(anatomy(s).mature).toBe(false)
 expect(anatomy({...s,anatomy_is_cub:false}).mature).toBe(false)
})
test('crew co-ownership, liabilities and succession',()=>{
 const s:Record<string,any>={debt_ledger:{crew_unpaid_wages_silver:24,guild_fine_silver:0},crew_unpaid_wages_silver:8,winch_crew_ownership:true,pc_alive:false,non_heir_succession:true,merchant_bank_silver:14,ledger_paper_profit:18}
 syncSocial(s)
 expect(s.enterprise.cash).toBe(14)
 expect(s.debts[0].principal).toBe(8)
 expect(s.debts[0].succession).toBe('outsider')
 expect(permits(s,'dispatch')).toBe(false)
})
