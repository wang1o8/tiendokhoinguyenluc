import type {Life} from './orchestra'

export type Exhibit={slot:number,word:string,date:string,title:string,body:string}
export const exhibits:Record<string,Exhibit>={
 thread:{slot:0,word:'Tạ Miên',date:'Sáng nước rút',title:'Lời phu đò',body:'“Chỉ đỏ mắc ngay đường khâu. Cả bến ai vá bằng chỉ ấy ngoài chị Miên? Xin ông gạch tên con tôi khỏi sổ phu.”'},
 duty:{slot:0,word:'Bùi Tự',date:'Canh hai',title:'Thẻ trực',body:'Chìa duy nhất giao Bùi Tự. Vết ngón cái chẻ đôi trên sáp trùng dấu tay ở mép trang sửa.'},
 tracing:{slot:2,word:'Đổi hai họ',date:'Sáng nước rút',title:'Giấy dập',body:'Áp giấy lên lưng tờ sổ, miết than. Dưới Lục và Tạ nổi lên hai rãnh bút cũ, Hạ và Văn. Số miệng ăn vẫn là sáu.'},
 tide:{slot:1,word:'Đêm lũ năm −19',date:'Canh ba',title:'Vệt phù sa',body:'Cát nằm trên nét sửa, mực còn ướt đã xòe chân theo dòng. Sổ đo nước chỉ ghi một lần nước vào trạm, đêm lũ năm −19.'},
 ferry:{slot:1,word:'Sáng nước rút',date:'Chuyến đầu',title:'Lời chủ thuyền',body:'“Tôi thấy Miên phơi sổ lúc gà gáy. Mực loang thế kia, hẳn vừa viết! Đừng giữ thuyền, cá tôi ươn cả rồi.”'},
 receipt:{slot:0,word:'Bùi Tự',date:'Trước khi khóa trạm',title:'Biên lai giấy',body:'Bùi Tự lĩnh hai dải giấy dó. Nét móc chữ Tự cứa thủng giấy, vừa khít vết móc cuối dòng sửa trong sổ.'},
 bell:{slot:1,word:'Đêm lũ năm −19',date:'Hạ huyền · năm −19',title:'Lời Tạ Miên',body:'“Ba hồi kẻng vỡ đê. Tôi đưa chỉ qua song, người trong trạm bảo còn một họ nữa. Trời sáng tôi mới được vào lấy sổ. Đừng đọc tên bọn nhỏ.”'},
 slips:{slot:2,word:'Đổi hai họ',date:'Sau hồi kẻng cuối',title:'Hai cuống gạo',body:'Xé theo răng giấy, cuống Hạ khớp phiếu Lục, cuống Văn khớp phiếu Tạ. Cùng một dấu kho, cùng sáu khẩu.'},
 seal:{slot:2,word:'Giả ấn kho',date:'Phiên chợ sau lũ',title:'Lời quản kho',body:'“Ấn của ta có bao giờ thiếu góc?” Phùng Khiêm úp vội mặt đồng xuống. Dưới chân ghế có một mảnh đồng vừa vỡ.'}
}
export const chains=[['duty','tide','tracing'],['receipt','bell','slips']]
export type RecordLayers={truth:string,public:string,memory:Record<string,string>,original:string,proof:string[],review?:'hide'|'publish'}
export type Draft={found:string[],slots:string[]}
export function assess(cards:Record<string,Exhibit>,paths:string[][],draft:Draft){
 const {found,slots}=draft
 if(slots.length!==3||!slots.every((id,i)=>found.includes(id)&&Object.hasOwn(cards,id)&&cards[id].slot===i))throw Error('Thiếu chứng cứ')
 return paths.some(path=>path.every(id=>found.includes(id)))&&slots.every((id,i)=>paths.some(path=>path[i]===id))
}
export const emptyDraft=():Draft=>({found:[],slots:['','','']})
export function edit(l:Life){
 const a=structuredClone(l)
 delete a.transition
 a.revision=(l.revision??0)+1
 return a
}
export function examine(l:Life,id:string,place=false){
 if(l.id!=='bskt_y0_mortal_03'||l.verdict!=null||!Object.hasOwn(exhibits,id))throw Error('Hồ sơ đã khóa')
 const a=edit(l),d=a.draft??=emptyDraft()
 if(place){
 if(!d.found.includes(id))throw Error('Chưa xem vật chứng')
 d.slots[exhibits[id].slot]=id
 }else d.found=[...new Set([...d.found,id])]
 return a
}
export function conclude(l:Life){
 if(l.id!=='bskt_y0_mortal_03'||l.verdict!=null||!l.draft)throw Error('Hồ sơ đã khóa')
 const a=edit(l),d=l.draft
 const match=chains.some(path=>path.every(id=>d.found.includes(id)))
 const correct=assess(exhibits,chains,d)
 if(!match&&d.slots.every((id,i)=>chains.some(path=>path[i]===id)))throw Error('Cần đối chiếu đủ một bộ')
 a.verdict=correct
 const original=d.slots.map(id=>exhibits[id].word).join(' · ')
 a.layers={truth:'Bùi Tự đổi Hạ, Văn thành Lục, Tạ đêm lũ năm −19 để sáu người thoát phu.',original,public:original,proof:[...d.slots],memory:{
 'Tạ Miên':'Ta chỉ đưa chỉ qua song. Con bé nhà họ Hạ còn ngủ dưới gầm phản.',
 'A Lục':correct?'Ông giữ sổ giấu được tên ta.':'Họ dán cáo thị khen nhà ngươi. Nhà ta phải nhổ cọc đò trong đêm.'}}
 a.s.registry_evidence=correct
 a.history.push({year:a.s.abs_year,text:'Án đóng son · '+original+'\n'+d.slots.map(id=>exhibits[id].title).join(' / ')+'\n'+a.layers.memory['A Lục'],tags:[]})
 return a
}
export function pending(l:Life){
 return !!l.layers&&!l.layers.review&&!l.s.pc_alive&&l.s.player_relation!=='outsider'&&l.id.startsWith('bskt_postdeath_')&&l.id!=='bskt_postdeath_entry'
}
export function review(l:Life,decision:'hide'|'publish'){
 if(!pending(l))throw Error('Không có quyền mở gia phả')
 const a=edit(l),h=a.layers!
 h.review=decision
 h.memory['Hậu duệ']='Ta tháo chỉ. Nửa dấu tay còn lại nằm dưới nút thắt, khớp thẻ trực của Bùi Tự.'
 if(decision==='publish'){
 h.public=h.truth+' Huyện đòi truy thu cả hai nhà.'
 a.s.a_luc_surname_known=true
 a.s.registry_evidence=true
 }else h.public+=' · Niêm kín tên gốc. Sáu suất phu để trống.'
 a.history.push({year:a.s.abs_year,text:h.memory['Hậu duệ']+'\n'+h.public,tags:[]})
 return a
}
export const trades=[
 ['Kinh thương','Gom chỗ trên ba ghe muối, bán lại cho lái gạo.','ngo_tinh',12],
 ['Quyền lực thế tục','Chuộc ghế trưởng bến, đóng dấu miễn sưu lên thẻ đò.','khi_van',-6],
 ['Điều tra','Thuê người rập từng trang sổ dưới đèn dầu.','than_thuc',-2],
 ['Y thuật','Đổi một mùa trực y quán lấy tiền công và bài thuốc của A Lục.','the_chat',5],
 ['Độc thuật','So hai chén trà trên men bạc, giữ chén đổi màu làm tang vật.','than_phap',-3],
 ['Nuôi hậu duệ','Gửi con học chữ ở nhà thầy đồ, tập đọc sổ nợ.','can_co',-8],
 ['Thế lực tu tiên','Mua nợ của đoàn phu, buộc Lữ Thanh chừa lối xuống kho.','than_thuc',-15]
] as const
export function work(l:Life,i:number){
 const job=trades[i]
 if(!job||l.s.talent_id!=='no_spirit_root'||l.s.trade!=null||!l.s.pc_alive||!l.id.startsWith('bskt_')||l.s.pc_age<16||l.s.silver+job[3]<0)throw Error('Chưa thể lập nghiệp')
 const a=edit(l),s=a.s
 s.trade=i;s.silver+=job[3];s.stats??={}
 s.stats[job[2]]=(s.stats[job[2]]??0)+3
 a.history.push({year:s.abs_year,text:job[1],tags:[]})
 return a
}

export const heirlooms=[
 ['Ba tờ vận đơn','Chở thóc giống qua bãi cạn','Bán suất ghe để chuộc nhà'],
 ['Dấu trưởng bến','Mở trạm cho dân tản cư','Miễn sưu cho con cháu'],
 ['Bản dập sổ đò','Chứng minh đất công bị lấn','Đòi lại nền nhà cũ'],
 ['Hòm kim A Lục','Mở y quán bên cầu','Đón người nhà về dưỡng bệnh'],
 ['Chén bạc xỉn màu','Chặn lô rượu độc trước phiên chợ','Đổi tang vật lấy giấy thông hành cho nhà'],
 ['Tập chữ của con','Mở lớp ở đình bến','Chép gia phả và tìm người thất lạc'],
 ['Khế nợ đoàn phu','Ép Lữ Thanh nhả kho thóc','Đòi nàng hộ tống gia quyến qua núi']
]
export function bequest(l:Life,to:'port'|'family'){
 if(l.s.pc_alive||l.s.player_relation!=='descendant'||!l.id.startsWith('bskt_postdeath_descendant_')||!heirlooms[l.s.trade]||l.s.bequest||pending(l))throw Error('Không thể nhận di vật')
 const a=edit(l),item=heirlooms[l.s.trade]
 a.s.bequest=to
 a.history.push({year:a.s.abs_year,text:item[0]+' · '+item[to==='port'?1:2],tags:[]})
 return a
}
export function lastPage(l:Life){
 const s=l.s
 const port:Record<string,string>={
 port_thriving_refuge_hamlet:'Chưa sáng đã nghe ba tiếng gọi đò. Sáu mái nhà mới lên đèn trên doi đất cũ.',
 port_silted_memorial:'Bùn lấp đến bậc cuối. Khách qua đường đặt một nắm gạo lên bia.',
 port_sealed_by_county:'Hai thanh tre bắt chéo chắn cầu. Mưa làm dấu son trên giấy niêm chảy thành một vệt dài.',
 port_rogue_cultivator_outpost:'Lữ Thanh treo chuông đồng trên kho cũ. Từ mai đò phải trình thẻ.',
 port_pre_shift_unfinished:'Chiếc cọc đóng dở vẫn nghiêng trong nước.'}
 const family:Record<string,string>={
 restored_debt_paid:'Tờ biên lai đã đóng dấu thu đủ. A Lục viết chữ Hạ lên cổng.',
 hidden_reunited:'Đủ sáu chiếc bát quanh mâm. Ngoài cổng vẫn treo tấm biển mang họ mượn.',
 anonymous_shelter_kept:'Trong nhà, sáu chiếc bát úp dưới tên mượn.',
 surname_restored_with_tax_burden:'A Lục lấy tay áo lau chữ Hạ. Dưới tờ khai sinh là trát đòi thuế.',
 lineage_scattered_lost_contact:'Thư gửi đi ba trấn. Cả ba lần người đưa thư đều mang về.',
 celibate_silent_extinction:'Không còn ai đến thay bấc đèn nhà thờ.'}
 return [port[s.ending_port],family[s.ending_family],s.ending_legacy==='praised_false_hero'?'Trên bia, tên người ký án được thếp vàng. Dưới chân bia, một chiếc thúng chỉ không ai nhận.':s.ending_legacy==='exposed_false_hero'?'Thợ đá hỏi có đục tên tổ tiên không. Ngươi đặt mũi đục vào tay ông.':''].join(' ')
}
