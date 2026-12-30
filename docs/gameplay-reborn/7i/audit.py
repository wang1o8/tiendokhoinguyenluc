from pathlib import Path
import json,re,collections as C,csv,hashlib
dest=Path(__file__).resolve().parent
root=dest.parents[2]/'public/story/packs/paths'
files=sorted(root.rglob('*.json'))
es={}
hashes={}
for p in files:
 hashes[p.name]=hashlib.sha256(p.read_bytes()).hexdigest()
 for e in json.loads(p.read_text(encoding='utf-8-sig'))['events']:
  assert e['id'] not in es
  es[e['id']]=dict(e,path=p.parent.name,file=p.name)
out=[(s,i,k,o) for s,e in es.items() for i,c in enumerate(e['choices'],1) for k,o in c.items() if k.startswith('on_') and o]
def tr(s):return es[s].get('trigger',{})
def req(s):return set(tr(s).get('require_flags',[]))
def flags(o,key='add_flags'):return set(o.get('effects',{}).get(key,[]))
def write(name,rows):
 with (dest/(name+'.csv')).open('w',encoding='utf-8-sig',newline='') as f:
  w=csv.DictWriter(f,fieldnames=list(rows[0]))
  w.writeheader()
  w.writerows(rows)
def join(x):return ' | '.join(sorted(x))
notes={}
def mark(s,t,mode,reason):notes[s,t]=(mode,reason)
mark('pham_ch0381_anh_ly_thuy_loi','pham_ch0383_bich_thuy_phan_sat','Liền cảnh','Trưởng lão đuổi sát tới đảo cả khi thất bại.')
mark('pham_ch1249_tinh_hoa_hien_the','pham_ch1250_thu_phuc_tinh_hoa','Liền cảnh','Ngựa bạc vừa sập bẫy băng, xử lý khi còn trong lồng.')
mark('pham_ntex1_018_mang_nhen_nhan_dien','pham_ntex1_019_vuot_han_hap_thu','Liền cảnh','Vòng tím còn nổi trên xác Ma Chu ở Hắc Mộc. Kể cả nhánh thất bại đã hạ nhện.')
mark('pham_ch1201_c3_mo_diet_sinh_huyet_nhuc','pham_ch1201_c3_dao_hoa_chu_hoang','Liền cảnh','Ba người mai phục ngay trong đường hầm vừa vượt qua.')
mark('pham_ch1834_chay_dua_thuong_du','pham_ch1845_luyen_co_kien_tri','Liền cảnh','Đang vật lộn ở thượng du, giữ cùng lượt vượt sông.')
mark('pham_quy_ex1_c2_tu_duong_hong_y','pham_quy_ex1_c2_huyet_khe_hong_y','Chủ động','Nhổ bảy đinh xong cho phép ở lại lập khế với Hồng Y.')
mark('pham_kt_ex1_012_tang_mot_diet_hon','pham_kt_ex1_013_tang_hai_pha_tran','Chủ động','Giữ mốc tầng một, cho lên tầng hoặc rời tháp.')
mark('pham_kt_ex1_013_tang_hai_pha_tran','pham_kt_ex1_014_tang_ba_kiem_quyet','Chủ động','Đã phá trận tầng hai, quay lại tháp mới lên tầng ba.')
mark('pham_ntex1_001_tiem_thu_cuoi_hem','pham_ntex1_002_cot_binh_thuc_tinh','Chờ đêm','Mang xương về quán trọ, chờ đêm tại Gia Nguyên.')
mark('pham_ntex1_002_cot_binh_thuc_tinh','pham_ntex1_003_canh_gioi_boi_duc','Chủ động','Trở lại tiệm sau khi Cốt Binh thức tỉnh.')
mark('pham_ntex1_003_canh_gioi_boi_duc','pham_ntex1_004_ac_khach_dap_quan','Theo kết quả','Khách đạp cửa khi thú ra ở Gia Nguyên. Nếu ngất nửa ngày thì chờ tỉnh và xét lại nơi chốn.')
mark('pham_ma_tu_ch0110_uong_mau_ken_ken','pham_ma_tu_ch0113_thieu_nien_bon_chuong','Chờ năm','Cảnh sau kể đã sống trong hang suốt một năm. Ghi mốc năm khi vào hang và đợi đủ một năm.')
mark('pham_ma_tu_ch0012_truy_sat_doi_huong','pham_ma_tu_ch0023_leu_da_ta_man','Chờ bối cảnh','Thoát truy sát rồi mới tới chợ đêm.')
mark('pham_ch0054_dung_nham_dia_tam','pham_ch0099_cot_thu_yeu_tuong','Chờ bối cảnh','Rời dung nham, tới lửa trại trong rừng mới phục kích.')
mark('pham_ch0745_tim_co_ngoc_sinh_menh','pham_ch0757_thon_tu_thuy_tinh_thu','Chờ bối cảnh','Lên đường rồi mới gặp xoáy nước ngoài biển.')
mark('pham_ch0965_ba_ngan_dau_chan_mau','pham_ch0970_hon_don_thay_chan_nguyen','Chờ điều kiện','Đối chiếu nhánh vào sách với cờ mở cổ tích cung.')
mark('pham_dan_ch0794_danh_thien_cong_phu','pham_dan_ch0798_cuu_bach_hao_chu_gia','Chờ bối cảnh','Biết chỗ Chu gia rồi mới tới giải vây. Mười hơi thở tính từ lúc tới nơi.')

prod=C.defaultdict(set)
incoming=C.defaultdict(set)
links=[]; deps=[];rows=[];pairs=set()
for s,i,k,o in out:
 for f in flags(o):prod[f].add(s)
for s,i,k,o in out:
 c=es[s]['choices'][i-1]
 q=o.get('queue_event') or {}
 t=o.get('next_event') or q.get('id')
 if not t:continue
 assert t in es and not (q and o.get('next_event'))
 pairs.add((s,t));incoming[t].add(s)
 known=(req(s)|set(c.get('require_flags',[]))|flags(o))-flags(o,'remove_flags')
 missing=req(t)-known
 exclusive={f for f in missing if prod[f]=={s} and (tr(s).get('once') or es[s]['type']!='threshold')}
 forbid=known&set(tr(t).get('forbid_flags',[]))
 mode,note=notes.get((s,t),('Chờ điều kiện' if missing or forbid else 'Giãn nhịp',''))
 links.append(dict(source=s,target=t,choice=i,label=c['label'],result=k,log=o.get('log',''),delay=q.get('delay_turns','mặc định' if q else 'next'),missing=join(missing),exclusive=join(exclusive),forbidden=join(forbid),pace=mode,note=note))
assert notes.keys()<=pairs
for s,e in es.items():
 for kind,ff in [('mở',req(s)),('chặn',tr(s).get('forbid_flags',[]))]+[('lựa chọn '+str(i),c.get('require_flags',[])) for i,c in enumerate(e['choices'],1)]:
  for f in sorted(ff):
   for a in sorted(prod[f]) or ['']:
    deps.append(dict(source=a,target=s,flag=f,relation=kind))
 role='Có hẹn' if incoming[s] else 'Chỉ nối qua cờ' if req(s) else 'Không cần cảnh trước'
 rows.append(dict(id=s,title=e['title'],path=e['path'],file=e['file'],type=e['type'],role=role,parents=join(incoming[s]),requires=join(req(s)),trigger=json.dumps(tr(s),ensure_ascii=False)))
# Rare shared phrases. No direction inferred.
index=C.defaultdict(set)
names=C.defaultdict(set)
for s,e in es.items():
 for txt in [e['title'],e['text']]+[v.get('log','') for c in e['choices'] for k,v in c.items() if k.startswith('on_') and v]:
  tokens=re.findall(r'\w+',txt)
  for j in range(len(tokens)-2):
   if all(x.istitle() for x in tokens[j:j+3]):names[e['path'],' '.join(tokens[j:j+3])].add(s)
  words=re.findall(r'\w+',txt.lower())
  for j in range(len(words)-3):index[e['path'],' '.join(words[j:j+4])].add(s)
matches=C.defaultdict(set)
for (_,phrase),ids in index.items():
 if len(ids)!=2:continue
 a,b=sorted(ids)
 if (a,b) in pairs or (b,a) in pairs:continue
 matches[a,b].add(phrase)
shared=C.defaultdict(set)
for (_,name),ids in names.items():
 if 2<=len(ids)<=4:
  for a in ids:
   for b in ids:
    if a<b and (a,b) not in pairs and (b,a) not in pairs:shared[a,b].add(name)
hints=[dict(source=a,target=b,names=join(v),phrases=join(matches[a,b])) for (a,b),v in sorted(shared.items())]
for name,data in [('events',rows),('links',links),('flags',deps),('hints',hints)]:write(name,data)
stats=dict(files=len(files),events=len(es),ex=sum('_ex' in e['file'] for e in es.values()),outcomes=len(out),links=len(links),pairs=len(pairs),targets=sum(bool(x) for x in incoming.values()),roles=C.Counter(r['role'] for r in rows),delay=C.Counter(str(l['delay']) for l in links),flags=len(deps),hints=len(hints),fast=sum(l['pace']=='Liền cảnh' for l in links),reviewed=len(notes))
for field in ['exclusive','missing','forbidden']:
 stats[field]=sum(bool(l[field]) for l in links)
 stats[field+'Pairs']=len({(l['source'],l['target']) for l in links if l[field]})
print(json.dumps(stats,ensure_ascii=False))
(dest/'audit.json').write_text(json.dumps(dict(stats=stats,sha256=hashes),indent=2,ensure_ascii=False),encoding='utf8')

for r in rows:
 e=es[r['id']]
 e['role']=r['role']
 e['links']=[]
 e['back']=[]
for kind,group in [('Hẹn',links),('Cờ',deps),('Trùng tên',hints)]:
 for l in group:
  s,t=l['source'],l['target']
  if s:es[s]['links'].append([kind,l])
  es[t]['back'].append([kind,s])
html=(dest/'viewer.tpl').read_text(encoding='utf-8-sig')
(dest/'index.html').write_text(html.replace('DATA_HERE',json.dumps(es,ensure_ascii=False).replace('</','<\\/')),encoding='utf8')

