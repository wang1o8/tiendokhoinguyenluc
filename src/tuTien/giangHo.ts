type State=Record<string,any>
export function anatomy(s:State){
 const wild=s.species_form==='beast_wild'||s.species_form==='adult_beast'||s.species_form==='cub'
 const cub=!!s.anatomy_is_cub||s.species_form==='cub'
 const senses:Record<string,string>={burrowing:'Rung động trong đất',aquatic:'Dòng chảy dưới nước',migratory_bird:'Luồng gió trên đường di cư'}
 return {wild,cub,sense:senses[s.beast_body_type],read:!cub&&s.anatomy_can_read!==false,
 speak:!cub&&s.anatomy_can_speak!==false,hands:!cub&&s.anatomy_has_hands!==false,
 mature:!cub&&!wild,body:cub?'Con non':wild?'Thú thân':s.species_form==='transformed_late'?'Hóa hình':'Người'}
}
export function permits(s:State,action:string){
 const a=anatomy(s)
 switch(action){
 case 'read':return a.read
 case 'speak':return a.speak
 case 'count_silver':case 'sign':return a.read&&a.hands
 case 'sword':return a.hands
 case 'master_pact':return !s.pacts_refused&&!!s.consent_beast&&!!s.consent_human
 case 'dispatch':return !s.winch_crew_ownership||s.crew_vote===true
 default:return true
 }
}
export function syncSocial(s:State,changed:State={}){
 if(s.a_luc_debt_silver!=null){
 s.debts=[{debtor_id:'npc_bskt_a_luc',creditor_id:'y_quan',principal:Math.max(0,s.a_luc_debt_silver),status:s.a_luc_debt_silver>0?'open':'paid',due_abs_year:null,interest_or_penalty:null,guarantor_id:null,moral_bond_note:'Biên lai y quán'}]
 }
 if(!s.debt_ledger||Array.isArray(s.debt_ledger))return
 // Authored snapshots take precedence over a simultaneous delta.
 if(changed.debt_ledger)Object.assign(s,changed.debt_ledger)
 const d=s.debt_ledger
 for(const k of Object.keys(d))if(k in s)d[k]=s[k]
 const beast=s.perspective_id==='yeu_thu'
 if(beast){
 s.pack={route:s.echo_migration_route,cubs_alive:s.surv_con_non,inherited:s.migration_legacy_kept}
 s.pact=s.conditional_truce?'Đình chiến bình đẳng':s.pacts_refused?'Từ chối nhận chủ':'Tự do'
 if(s.memoryless_rebirth)s.previous_name=null
 }
 const crew=!!s.winch_crew_ownership
 s.enterprise={owner:s.echo_boat_ownership,stop_right:crew?'Thợ tời và thuyền viên':'Thương hội',cash:s.merchant_bank_silver,
 book_profit:s.ledger_paper_profit,unpaid:s.crew_unpaid_wages_silver,bankrupt:s.bankrupt_flag,
 successor:s.non_heir_succession?'Người ngoài':null,spouse_left:s.spouse_capital_withdrawn}
 s.debts=['crew_unpaid_wages_silver','guild_fine_silver'].map((k,i)=>({
 creditor_id:i?'guild':'crew',debtor_id:'merchant',principal:i?0:Math.max(0,d[k]),interest_or_penalty:i?Math.max(0,d[k]):0,
 due_abs_year:null,guarantor_id:d.martial_guarantee_silver>0?'martial_hall':null,
 moral_bond_note:i?'Phạt chậm chuyến':'Tiền công thuyền viên',status:d[k]>0?'open':'paid',
 succession:!s.pc_alive?(s.non_heir_succession?'outsider':'estate'):null}))
 s.martial_role=s.tieu_ho_estranged?'Đồ đệ rời môn':s.tieu_ho_cleared?'Đồ đệ được minh oan':'Võ đường'
 s.retired=s.pc_age>=60||!!s.permanent_injury
}
export function socialNotes(s:State){
 if(!s.enterprise)return []
 const a=anatomy(s),e=s.enterprise
 if(s.perspective_id==='yeu_thu')return [a.body,a.sense,s.pact,s.pack?.route,s.pack?.inherited?'Bầy giữ được lối di cư':'',s.memoryless_rebirth?'Không còn ký ức đời trước':'']
 if(s.perspective_id==='vo_su')return [s.echo_martial_hall_name,s.tuoi_nghe+' năm trong nghề',s.martial_role,s.retired?'Đã lui khỏi võ đài':'',s.martial_guarantee_silver+' lượng bảo lãnh']
 return ['Tiền quầy '+e.cash,'Lãi sổ '+e.book_profit,'Nợ lương '+e.unpaid,'Tiền phạt '+s.guild_fine_silver,'Quyền dừng chuyến · '+e.stop_right,e.bankrupt?'Vỡ nợ':'',e.spouse_left?'Phối ngẫu đã rút vốn':'',e.successor]
}
