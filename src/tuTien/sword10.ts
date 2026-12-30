import * as T from 'three'
export function mount(el:HTMLCanvasElement,part:number,soul:boolean){
 const renderer=new T.WebGLRenderer({canvas:el,antialias:true,alpha:true})
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-5,5,3,-3,.1,50)
 cam.position.z=12
 const key=new T.DirectionalLight(0xffe5ad,3)
 scene.add(key,new T.HemisphereLight(0xaaccff,0x362013,1))
 const sword=new T.Group()
 scene.add(sword)
 const steel=new T.MeshStandardMaterial({color:0x9eb5c3,roughness:.32,metalness:.36,flatShading:true})
 const brass=new T.MeshStandardMaterial({color:0xd09c48,roughness:.47})
 const cord=new T.MeshStandardMaterial({color:0x9a3024})
 function piece(x:number,w:number,h:number,m:T.Material){
 const mesh=new T.Mesh(new T.BoxGeometry(w,h,.29),m)
 mesh.position.x=x;sword.add(mesh)
 }
 piece(-3.1,2,.37,cord);piece(-2.04,.25,2,brass);piece(-4.12,.34,.66,brass)
 for(let i=0;i<8;i++)piece(-3.9+i*.23,.052,.43,brass)
 const edge=new T.Shape()
 edge.moveTo(-2,-.45);edge.lineTo(3.5,-.34);edge.lineTo(4.55,0);edge.lineTo(3.5,.34);edge.lineTo(-2,.45)
 const blade=new T.Mesh(new T.ExtrudeGeometry(edge,{depth:.18,bevelSegments:1,bevelThickness:.07,bevelSize:.07}),steel)
 sword.add(blade)
 const seam=new T.MeshBasicMaterial({color:0x192a39})
 const x=[-3.1,1,-2.04][part]
 for(let i=0;i<7;i++){
 const cut=new T.Mesh(new T.BoxGeometry(.035,.11,.06),seam)
 cut.position.set(x+.035*(i%2),i*.07-.2,part===1?.25:.158)
 cut.rotation.z=i%2?.55:-.55;sword.add(cut)
 }
 return {draw(angle:number,light:number,lit:boolean){
 renderer.setSize(900,540,false)
 sword.rotation.set(angle*.017,0,.31)
 key.position.set(1,light/10,3)
 seam.color.set(lit?(soul?0x6bfff4:0xff8547):0x293644)
 renderer.render(scene,cam)
 },dispose(){sword.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()});for(const m of [steel,brass,cord,seam])m.dispose();renderer.dispose()}}
}
