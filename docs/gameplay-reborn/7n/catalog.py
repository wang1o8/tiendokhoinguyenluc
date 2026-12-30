from pathlib import Path as P
import json,csv,collections as C
def read(p):return json.loads(P(p).read_text(encoding='utf-8-sig'))
def lines(p):return [json.loads(l) for l in p.read_text(encoding='utf-8-sig').splitlines() if l.strip()]
base=P('story_pipeline/inbox/orchestra/v4')
manifest=read('public/orchestra/manifest.json')
pub=P('public/orchestra/releases')/manifest['release']
exp=read('src/tuTien/expedition.json')
actors=read('src/tuTien/encounters.json')
ids={x['id'] for k in ('gear','towns','realms') for x in exp[k]}|{x['id'] for x in actors['records']}
rows=[];data=[]
def add(p,i,state,reason): rows.append([str(p),i,state,reason])
def key(d):return d.get('id') or '|'.join(str(d.get(k,'')) for k in ['left_id','right_id','scenario'])
extras=dict(zip(['rec_mbtm_cao_duoc_xoa_bop_va_dau_thuyen','rec_pntt_chan_nguyen_dan','rec_pntt_hang_tran_dan_sat_dan','rec_pntt_phap_bao_mac_giao_khoi_loi','rec_pntt_truc_co_dan_loan_tinh_hai','rec_pntt_tu_linh_dan_luyen_khi_tan','rec_pntt_tu_linh_hoan','rec_pntt_bo_thien_dan_va_dinh_linh_dan','rec_pntt_bich_diem_tuu_hon_don','rec_tn_thanh_van_va_quy_nguyen_dan','rec_kl_phuoc_yeu_tac_va_am_khi_phu','rec_ccn_ngon_nhi_vo_tin_va_khi_luc','rcp_nnvh_sieu_cap_tich_coc_va_tri_huyen_dan_tim','rcp_nnvh_tam_tuc_nghich_ha_dan','rcp_sm_tinh_luyen_linh_dich_loi_hoa'],
['mbtm_duoc_lieu_ha_ngan','pntt_hoang_tinh_chi','pntt_tuyet_linh_thuy_thien_hoa_dich','pntt_thiet_tinh','pntt_noi_dan_huyet_tuyen_giao','pntt_that_tinh_thao_seed','pntt_nghe_thuong_thao','pntt_cuu_khuc_linh_sam_va_linh_nhu','pntt_am_minh_thu_tinh_tram_thuy','tn_cuc_quang_tien_ngoc_luan_hoi','kl_tien_te_than_tien_va_phu_chi','ccn_da_cuoc_va_xa_loi_co','nnvh_vinh_da_tan','nnvh_tu_diep_thao_va_thong_thien_ha_thuy','sm_tam_trung_tuyet_dia']))
for p in sorted([*base.glob('atlas/*.jsonl'),*base.glob('codex/*.jsonl')]):
 n=p.stem
 source={key(d):d for d in lines(p)}
 active={key(d):d for d in lines(pub/p.name)}
 for i in sorted(source.keys()|active.keys()):
  if i not in active and n not in ('recipes','resources','battlefields','ancient_sites','creatures','factions'):add(p,i,'Chưa dùng','Không có trong release');continue
  d=active.get(i) or source[i];a=d.get('mechanics',{}).get('facts',{})
  reason='Tra cứu'
  if i in ids:reason='expedition hoặc fieldwork'
  if n=='connections' and any(x['name']==d['name'] for x in exp['edges']):reason='Thương lộ theo tên'
  if n in ('ancient_sites','battlefields','resources','recipes') or i not in active:
   reason='frontier · '+n
   inputs=a.get('inputs',[])
   if i in extras:
    reason+=' · định mức thiết kế'
    inputs=[dict(id='res_'+extras[i],qty=2)]
   output=(a.get('outputs') or [{}])[0] if n=='recipes' and i not in extras else {}
   data.append(dict(id=i,name=d['name'],kind=n,site=a.get('location_id') or '',inputs=[dict(id=x['id'],qty=int(x['qty'])) for x in inputs],output=output.get('id',i) if isinstance(output,dict) else i,links=[x['target_id'] for x in d.get('relations',[]) if 'target_id' in x],custom=i in extras,mortal=bool(a.get('mortal_only'))))
  add(p,i,'Một phần',reason+(' · bổ sung V4' if i not in active else ' · bản phát hành khác nguồn' if source.get(i)!=d else ''))
for p in sorted([*base.glob('routes/*.json'),*P('story_pipeline/runtime-routes').glob('*.json')]):
 d=read(p);live=read(pub/p.name) if (pub/p.name).exists() else {}
 for k in ['nodes','endings','subendings','actors']:
  for j,x in enumerate(d.get(k,[])):
   i=next((v for name,v in x.items() if name=='id' or name.endswith('_id')),str(j)) if isinstance(x,dict) else x
   used=x in live.get(k,[])
   add(p,i,'Đã nối' if used and k=='nodes' else 'Một phần' if used else 'Chưa xác nhận' if live else 'Chưa dùng',k+' · '+('Khởi hành' if used else 'khác hoặc thiếu trong release'))
for p in sorted(base.glob('catalogs/*bskt.json')):
 for x in read(p)['entries']:
  add(p,x['id'],'Một phần' if x['id'] in str(read(pub/'bskt-hooks.json')) else 'Chưa xác nhận','bskt-hooks')
events={e['id'] for p in read('public/story/manifest.json')['packs'] for e in read('public'+p)['events']}
for p in base.glob('candidates/*.json'):
 for e in read(p)['events']:add(p,e['id'],'Đã nối' if e['id'] in events else 'Chưa dùng','manifest PATHS')
p=base/'art/manifest.json'
for k in ['verified','unverified_or_excluded']:
 for j,x in enumerate(read(p)[k]):
  add(p,x.get('file') or x.get('zip_path') or str(j),'Chưa xác nhận',k+' · chưa xác nhận hiển thị')
p=base/'bible/routes_by_work.json'
for x in read(p)['routes']:add(p,x['route_id'],'Chưa xác nhận','Đường tu nguồn, chưa kiểm chứng ánh xạ')
p=base/'bible/links.json'
for k,v in read(p).items():
 if isinstance(v,(list,dict)):add(p,k,'Chưa xác nhận','Đồ thị biên tập')
p=base/'catalogs/v3_bskt_id_map.json'
for k,v in read(p).items():
 if k.endswith('_map'):
  for x in v:add(p,x.get('catalog_id') or str(x)[:80],'Một phần' if x.get('catalog_id') in ids else 'Chưa xác nhận',k+' · đối chiếu riêng với hooks')
with P(__file__).with_name('files.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f);w.writerow(['source','records','scope'])
 counts=C.Counter(x[0] for x in rows)
 for p in sorted(base.rglob('*')):
  if p.is_file():w.writerow([p,counts[str(p)],'Theo bảng coverage' if counts[str(p)] else 'Nguồn phụ, chưa xác nhận runtime'])
with P(__file__).with_name('coverage.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f);w.writerow(['source','id','status','evidence']);w.writerows(rows)
print(C.Counter(x[2] for x in rows),C.Counter(d['kind'] for d in data))
assert len(data)==175
P('src/tuTien/frontier.json').write_text(json.dumps(data,ensure_ascii=False,indent=1),encoding='utf8')
