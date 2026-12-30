import * as T from 'three'
import {course} from './reborn'
import {type Plan,randomStream} from './procedural'
import type {State} from './stage'

export function floodView(plan:Plan){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false})
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(57,1,.1,85)
 const rand=randomStream(plan.seed)
 scene.background=new T.Color(0xc8ddd7)
 scene.fog=new T.FogExp2(0xabcacb,.041)
 scene.add(new T.HemisphereLight(0xfff6de,0x8eb1c3,2))
 const sun=new T.DirectionalLight(0xffdda0,2.4)
 sun.position.set(-7,11,-6);scene.add(sun)
 const cube=new T.BoxGeometry(),rock=new T.DodecahedronGeometry(),cone=new T.ConeGeometry(.55,1,7)
 const mat=new Map<number,T.MeshStandardMaterial>()
 function box(parent:T.Object3D,color:number,x:number,y:number,z:number,w:number,h:number,l:number,geo:T.BufferGeometry=cube){
 if(!mat.has(color))mat.set(color,new T.MeshStandardMaterial({color,flatShading:true}))
 const mesh=new T.Mesh(geo,mat.get(color))
 mesh.position.set(x,y,z);mesh.scale.set(w,h,l);parent.add(mesh);return mesh
 }
 function group(parent:T.Object3D=scene){const g=new T.Group();parent.add(g);return g}
 const water=new T.PlaneGeometry(18,84,24,112)
 water.rotateX(-Math.PI/2)
 const surface=box(scene,0x226980,0,0,-29,1,1,1,water)
 surface.frustumCulled=false
 const bank=group()
 for(const sign of [-1,1]){
 box(scene,0x324d54,sign*6,-.1,-24,3,1.1,72)
 box(scene,0x91ccc1,sign*1.5,.1,-23,.048,.025,63)
 for(let i=0;i<24;i++){
 const x=sign*(5.6+rand()*2),z=9-i*2.6
 box(bank,0x465463,x,.41,z,1.6,rand()*1.8+1,1.6,rock)
 if(i%3===0){
 box(bank,0x352b29,x,2,z,.32,5,.32)
 box(bank,0x173e3d,x,5,z,4,6,4,cone)
 }else if(i%4===0){
 box(bank,0xb8a580,x,1.8,z,2,3,2)
 box(bank,0x263844,x,4,z,4,2,4,cone)
 }
 }
 }
 const foam=Array.from({length:75},()=>box(scene,0xa4dfdb,rand()*9-4.5,.115,rand()*55-48,.045,.017,.3+rand()))
 const raft=group(),body=group(raft)
 for(let i=-3;i<=3;i++)box(raft,0xba7736,i*.27,0,0,.24,.24,2.6)
 for(const z of [-.8,.8])box(raft,0x663429,0,.12,z,2,.1,.13)
 box(body,0x292b43,0,.8,0,.68,1.25,.48)
 box(body,0x1c2436,0,1.65,0,.34,.4,.34,rock)
 box(body,0xe1b469,0,1.91,0,1.26,.48,1.26,cone)
 box(body,0xb52c26,.2,1.31,.6,.19,.09,1.1).rotation.x=.23
 const dock=group()
 box(dock,0x71604e,0,.1,0,11,.65,4)
 for(const x of [-3.8,3.8])box(dock,0x982f20,x,2.8,0,.4,6,.4)
 box(dock,0x9f3929,0,5.6,0,10,.5,.6)
 const rows=course(plan).map(([time,lane,kind,offset])=>{
 const g=group(),x=(lane-1)*3,f=((lane+offset)%3-1)*3
 if(kind===0){
 box(g,0x71371b,x,.48,0,2.7,.82,.69).rotation.z=.09
 for(const i of [-1,1])box(g,0xfac44c,x+i*.26,.95,0,.72,.12,.14).rotation.z=-i*.68
 }else if(kind===1){
 for(const i of [-1,1])box(g,0x542f1d,x+i*1.27,1.4,0,.19,3,.19)
 box(g,0xc13829,x,1.78,0,2.7,.78,.3)
 for(const i of [-1,1])box(g,0xffedcb,x+i*.25,1.76,.18,.68,.12,.1).rotation.z=i*.66
 }else{
 box(g,0x343445,x,1.35,0,2.7,3,2)
 box(g,0x152335,x,3.35,0,3.44,1.3,3.44,cone)
 for(const i of [-1,1])box(g,0xeb5941,x,1.6,1.04,1.69,.18,.12).rotation.z=i*.8
 }
 box(g,0xeaa74c,f,.38,0,1.4,.35,1.2)
 box(g,0x924526,f,.95,0,.58,1,.48)
 box(g,0xffd6a5,f,1.61,0,.35,.35,.35,rock)
 for(const i of [0,1])box(g,0xfff575,f,2.56,0,i?.28:1,i?1:.28,.18)
 return {g,time}
 })
 let width=0,height=0
 return {
 render(z:State,w:number,h:number){
 if(width!==w||height!==h){
 width=w;height=h
 renderer.setSize(w,h,false);cam.aspect=w/h;cam.fov=cam.aspect<.6?68:54;cam.updateProjectionMatrix()
 cam.position.set(0,cam.aspect<.6?8:6,cam.aspect<.6?12:9)
 cam.lookAt(0,0,-6)
 }
 const attr=water.attributes.position
 for(let i=0;i<attr.count;i++)attr.setY(i,.08*Math.sin(attr.getX(i)*3+z.t*5+attr.getZ(i)*1.6))
 attr.needsUpdate=true;water.computeVertexNormals()
 for(const {g,time} of rows){g.position.z=(z.t-time)*11;g.visible=g.position.z<3&&g.position.z> -49}
 bank.position.z=z.t*11%31.2
 foam.forEach((m,i)=>m.position.z=(i*3.74+z.t*11)%55-48)
 dock.position.z=(z.t-35)*11
 raft.position.set((z.l?z.k-1:0)*3,.25+.065*Math.sin(z.t*8),0)
 raft.rotation.z=.042*Math.sin(z.t*5)
 body.position.y=z.v>0?1.95*Math.sin(Math.PI*z.v/.75):0
 body.scale.y=z.v<0?.44:1
 renderer.render(scene,cam)
 return renderer.domElement
 },
 dispose(){for(const g of [cube,rock,cone,water])g.dispose();mat.forEach(m=>m.dispose());renderer.dispose()}
 }
}
