export type P=[number,number]
export const tau=Math.PI*2,gold='#ffd58a',jade='#76ebcd',red='#ff7256',ink='#10272f',white='#fff6db'
export const polar=(a:number,r:number):P=>[180+r*Math.cos(a),180+r*Math.sin(a)]
export const dist=(a:P,b:P)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export const clamp=(v:number,l=0,h=360)=>Math.min(h,Math.max(l,v))
export function fresh(s:number){return {seed:undefined as number|undefined,level:0,order:undefined as number[]|undefined,s,t:0,x:180,y:180,v:0,h:0,k:0,n:0,l:0,score:0,miss:0,done:0,msg:'',pts:[] as P[],a:[] as number[],echo:[] as number[][]}}
export type State=ReturnType<typeof fresh>
export type Input={p:P,down:boolean,start:boolean,end:boolean,origin:P,arrow:number}
export type Scene=(b:Brush,z:State,u:Input,d:number)=>void
export class Brush{
 sprite(i:number,p:P,w:number,h=w,angle=0){
 const c=this.c
 c.save();c.translate(...p);c.rotate(angle);c.scale(w/100,h/100)
 const poly=(pts:P[],color:string)=>this.path(pts,color,1,true)
 if(i===0){
 this.dot([0,0],26,'#bf3d23');this.dot([0,0],20,gold);this.dot([0,-4],11,white)
 for(const side of [-1,1])poly([[0,32],[side*41,-6],[side*30,25]],red)
 }else if(i===1){
 for(let x=-35;x<=35;x+=14)this.path([[x,-42],[x,42]],'#be853c',11)
 for(const y of [-23,23])this.path([[-42,y],[42,y]],ink,4)
 }else if(i===2||i===3){
 this.path([[-44,0],[44,0]],i===2?'#ae592e':red,i===2?38:12)
 for(const x of [-40,40])this.path([[x,-23],[x,25]],gold,6)
 }else if(i===4||i===6||i===7){
 this.dot([0,0],44,i===6?'#9e582c':ink)
 for(let j=0;j<6;j++)this.dot([0,0],39-j*5,i===4?'#a1efff':gold,3,j,j+4)
 if(i===7)this.dot([0,0],27,jade)
 }else if(i===5||i===10){
 poly([[0,-50],[10,-31],[6,22],[-6,22],[-10,-31]],i===5?white:red)
 this.path([[-18,21],[18,21]],gold,6);this.path([[0,24],[0,45]],gold,7)
 }else if(i===8){
 this.dot([0,4],37,white)
 for(const x of [-1,1]){
 poly([[x*10,-20],[x*38,-44],[x*33,0]],white)
 this.path([[x*8,6],[x*17,8],[x*24,4]],ink,2)
 }
 poly([[-5,14],[5,14],[0,20]],ink)
 }else if(i===9){
 poly([[-46,19],[-29,-33],[10,-45],[38,-14],[45,33],[-16,41]],'#637582')
 poly([[-46,19],[-29,-33],[10,-45],[-5,-14]],'#abc5be')
 }else{
 this.dot([0,-28],12,ink);poly([[0,-24],[-34,36],[9,29],[38,38],[13,-13]],ink)
 this.path([[-22,18],[37,-30]],white,3)
 }
 c.restore()
 }
 constructor(public c:CanvasRenderingContext2D,public fx:(p:P,color:string,hz?:number)=>void){}
 path(points:P[],color:string,w=2,fill=false){
 const c=this.c;c.beginPath();for(const p of points)c.lineTo(...p)
 c.lineWidth=w;c.strokeStyle=color;c.fillStyle=color;if(fill)c.fill();else c.stroke()
 }
 dot(p:P,r:number,color:string,w=0,a=0,end=tau){
 const c=this.c;c.beginPath();c.arc(...p,Math.max(.1,r),a,end);c.fillStyle=c.strokeStyle=color
 if(w){c.lineWidth=w;c.stroke()}else c.fill()
 }
 text(p:P,str:string,color=white,size=15){
 const c=this.c;c.fillStyle=color;c.font='bold '+size+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(str,...p,340)
 }
 glow(p:P,r:number,color:string){
 const c=this.c,g=c.createRadialGradient(...p,0,...p,r);g.addColorStop(0,color);g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(p[0]-r,p[1]-r,r*2,r*2)
 }
 body(){
 this.dot([180,113],41,'#fff9d885',1)
 this.path([[180,119],[144,143],[120,200],[88,224],[96,247],[148,255],[218,255],[264,247],[272,224],[240,200],[216,143]],ink,1,true)
 for(const i of [-1,1]){
 this.path([[180+12*i,131],[180+36*i,147],[180+59*i,202],[180+22*i,218],[180,208]],'#417271',2)
 this.path([[180+18*i,139],[180-11*i,179],[180-13*i,201]],gold,2)
 this.path([[180+43*i,216],[180+73*i,225],[180+57*i,237],[180-16*i,242]],'#417271',3)
 }
 this.dot([180,109],22,ink);this.dot([180,84],10,ink);this.path([[163,90],[203,84]],gold,2)
 for(const x of [-1,1])this.path([[180+14*x,146],[180+37*x,201],[178,214]],gold,2)
 }
 stroke(a:P[]){for(let i=1;i<a.length;i++)this.path([a[i-1],a[i]],ink,clamp(10-dist(a[i-1],a[i])*.4,2,9))}
}
export const center:P=[180,180]
export function finish(z:State,ok:boolean,msg:string,q=1){z.done=ok?q:-1;z.msg=msg}
