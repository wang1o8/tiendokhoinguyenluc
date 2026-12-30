import {type State, type Brush, type P,tau,gold,jade,red,white,ink,clamp} from './stage'

export const guides=[
 ['Kéo nối','Mộc → Hỏa → Thổ → Kim → Thủy → Mộc. Thả từ 3 viên, nối 6 để tăng thưởng.'],
 ['Vuốt','Mỗi lần vuốt sẽ trượt tới vật chắn. Gom cả hai châu vàng rồi về cửa ở góc phải dưới.'],
 ['Nhấn giữ','Giữ để nâng vòng, thả để hạ. Bao lấy đốm trắng đủ 3 giây trước khi hết giờ.'],
 ['Âm dương','Chạm Âm khi hạt đen vào cung đen, Dương khi hạt trắng vào cung trắng. Thu sen từ nhịp 3.'],
 ['Vẽ một nét','Nhớ đường bút qua các điểm ẩn trong 2 giây. Khi nét mẫu tan, kéo từ chấm son để vẽ lại.'],
 ['Xoay khiên','Kéo quanh người đón 4 tia. Sét tím vòng ra sau. Gặp sét vàng, giữ tay đến lúc chạm.'],
 ['Chuyên tu',''],
 ['Thả sóng','Giữ rồi thả phía trên đèn để đẩy về bến dưới. Cứ 3 đèn kết thành 1 mảnh.'],
 ['Tôi phôi','Vuốt lửa vào lõi tới 90° để đúc Kiếm. Kéo nước từ rìa giữ đủ cánh và ít nhất 40° để có Sen.'],
 ['Vượt lũ','Vuốt ngang đổi làn, lên để nhảy, xuống để cúi. Gom 3 dấu + và trụ 35 giây.'],
 ['Đánh theo dấu','Vuốt qua vạch xanh, chạm bia đỏ, gạt theo mũi tên vàng. Trúng 6 lần trước khi hụt 3.'],
 ['Vung kiếm','Vuốt xuyên 6 bóng đỏ. Nhấc tay rồi chạm nơi khác để né đường kiếm vọng lại sau 2 giây.']
]
export function gauge(id:number,z:State,path:string){
 const goal=[z.a.length/6,z.a.length/2,z.h/3,z.n/6,z.t<2?z.t/2:z.score,z.score/4,
 path==='kiem_tu'?z.t/(4+z.s*1.27):z.score/4,z.score/3,z.h/90,z.score/3,z.score/6,z.n/6][id]
 const limit=[0,0,18,0,0,0,10,32,18,35,0,18][id]
 return {ratio:z.done>0?1:clamp(goal,0,1),left:limit?Math.max(0,Math.ceil(limit-z.t)):null}
}
// One cached landscape per mounted game, in logical coordinates.
export function landscape(b:Brush,id:number,path:string){
 const c=b.c
 const top=['#105451','#20353b','#53928a','#353a71','#f4d58b','#483968','#184946','#101835','#531f18','#487a87','#934e2c','#323555'][id]
 const sky=c.createLinearGradient(0,0,0,360)
 sky.addColorStop(0,top);sky.addColorStop(1,'#05151e')
 c.fillStyle=sky;c.fillRect(0,0,360,360)
 let seed=98+id
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 if([0,2,3,5,6,10,11].includes(id)){
  b.glow([268,66],96,'#ffe6a5');b.dot([268,66],33,'#fff2ca')
  for(let j=0;j<4;j++){
   const pts:P[]=[[0,360]]
   for(let i=0;i<=90;i++){
    const y=108+46*j+34*Math.sin(i*.13+j*4)+17*Math.cos(i*.23+j*2)+rand()*10
    pts.push([4*i,y])
   }
   b.path([...pts,[360,360]],['#37556688','#224353bb','#142e3bee','#091c27'][j],1,true)
  }
  for(let i=0;i<44;i++){
   const x=rand()*360,y=rand()*120+118
   b.path([[x,y],[x+rand()*87,y-1]],'#fff5ca22',rand()*3)
  }
 }
 if(id===10||id===6&&path==='kiem_tu'){
  for(const side of [0,360])for(let i=0;i<4;i++){
   const x=side+(side?-1:1)*rand()*56
   b.path([[x,360],[x+20,0]],'#102822',6)
   for(let j=0;j<6;j++){
    const y=54*j+rand()*20,X=x+(360-y)/18
    b.path([[X-4,y],[X+4,y]],'#8aa772',2)
    for(let k=0;k<3;k++){
     const dx=(side?-1:1)*(12+rand()*36)
     b.path([[X,y],[X+dx*.5,y-14],[X+dx,y+k*12-27],[X+dx*.4,y-8]],'#44765a',1,true)
    }
   }
  }
 }
 if(id===7||id===9){
  for(let i=0;i<240;i++){
   const x=rand()*360,y=rand()*360
   b.path([[x,y],[x+rand()*34,y-1]],i%4?'#9ecac623':'#84c0bb42',rand()*2)
  }
  for(const side of [0,360])for(let i=0;i<45;i++){
   const x=side+rand()*14*(side?-1:1),y=rand()*360
   b.path([[x,y],[x+rand()*20-10,y-34],[x+5,y]],'#122e31',1,true)
  }
 }
 for(let i=0;i<5500;i++)b.dot([360*rand(),360*rand()],rand()*.9,i%2?'#fff3c224':'#00000020')
}
export function waterLight(b:Brush,p:P,t:number){
 const [x,y]=p
 b.glow(p,28,gold)
 for(let j=1;j<7;j++){
  const a=x+Math.sin(t*4+j)*3
  b.path([[a-8+j,y+8+j*3],[a+8-j,y+8+j*3]],'#ffac4e99',1.5)
 }
 for(const sign of [-1,1])b.path([[x,y+6],[x+sign*14,y-5],[x+sign*10,y+5],[x,y+9]],'#fb784d',1,true)
 b.path([[x-4,y],[x,y-12+Math.sin(t*6)*2],[x+4,y],[x,y+4]],white,1,true)
}
export function target(b:Brush,p:P,t:number,color=jade){
 b.dot(p,24+2*Math.sin(t*5),color,1.5)
 for(let i=0;i<4;i++)b.dot(p,29,color,3,t+i*tau/4,t+i*tau/4+.39)
}
export function balance(b:Brush,tilt:number){
 b.path([[100,18],[260,18]],ink,14)
 b.path([[104,18],[256,18]],red,5)
 b.path([[134,18],[226,18]],jade,5)
 b.dot([180+clamp(tilt,-5,5)*15,18],7,white)
}
