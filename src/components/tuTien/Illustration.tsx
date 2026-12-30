import {useId} from 'react';
import type {PlayerRun} from '../../tuTien/types';
import w from '../../../public/story/text/Duel.json';
import kin from '../../../public/story/text/Kin.json';

export function Illustration({id,kind}:{id:string;kind:string}){
 const seed=[...id].reduce((a,v)=>(a*31+v.charCodeAt(0))>>>0,0);
 const color=['#6cd5c8','#9fc5e7','#da8774','#be98ee','#edc871','#8cc696'][seed%6];
 const uid=useId();
 const sword=<g transform="rotate(38 48 48)"><path d="M44 62V22L48 7 53 22V62" fill="#d7f5ed"/><path d="M48 10V64M34 62Q48 69 62 62M48 66V85" strokeWidth="4"/><path d="M48 84Q58 87 68 78" stroke="#ee7860"/></g>;
 const leaf=<path d="M47 72Q8 70 20 32Q51 42 47 72ZM47 52Q43 20 74 18Q74 45 47 52ZM50 66Q61 46 82 47Q74 71 50 66ZM44 81L53 39"/>;
 const fan=<g>{[0,1,2,3,4].map(n=><path key={n} d="M48 77L34 25 48 13 61 25Z" transform={'rotate('+(n-2)*24+' 48 77)'}/>)}</g>;
 const motif=kind==='sect'?<g><path d="M9 70L35 22 49 46 69 17 89 70" opacity=".45"/>{[0,1,2].map(n=><g key={n} transform={'translate(0 '+n*14+')'}><path d="M31 41V26H65V41"/><path d="M19 23Q38 25 48 9Q59 24 77 23L66 29H30Z"/></g>)}<path d="M17 76H79M27 82H68M44 68V55H53V68" fill="#e5c377"/></g>:
 kind==='skill'?<g transform="rotate(-12 48 48)"><path d="M25 18H72V79H25Z" fill="#263535"/><path d="M32 19V78M58 25H66V49H58Z" fill="#e4d4ac"/><g transform="translate(18 31) scale(.49)">{id.includes('kiem')?sword:id.includes('xuan')?leaf:fan}</g>{[26,40,54,68].map(y=><path d={'M21 '+y+'h12'} key={y}/>)}</g>:
 kind==='armor'?<path d="M18 27L36 17L48 32 60 17 78 27 89 49 71 55 65 41 65 61 74 79 22 79 31 61 31 41 24 55 7 49Z M35 18L60 53 M61 18L35 55 M31 55H66V62H31Z"/>:
 kind==='accessory'?<g><path d="M30 12Q48 61 67 12M48 63V86M42 83L48 65 55 83"/><circle cx="48" cy="49" r="21"/><circle cx="48" cy="49" r="9" fill="#193231"/></g>:
 kind==='pill'?<g><path d="M38 16H58L56 33Q84 49 67 76Q48 83 29 76Q12 49 40 33Z"/><path d="M36 15H60V26H36Z M25 50H71V66H25Z" fill="#65372e"/><circle cx="48" cy="58" r="7"/><circle cx="74" cy="74" r="9"/></g>:
 id.includes('ky')&&kind==='artifact'?<path d="M29 84L38 8 36 17Q60 10 82 32L71 65Q58 45 33 53 M47 31L59 46 65 33Z"/>:
 id.includes('dinh')?<path d="M18 39H78Q75 68 63 66L68 82H59L54 67H40L33 82H24L30 63Q20 60 18 39M12 33H84M24 29Q48 4 72 29ZM36 46L48 58 61 46"/>:
 id.includes('chuyen')?<path d="M13 43L60 22 84 39 37 62Z M13 43V56L37 75V62M37 75L84 51V39"/>:
 id.includes('loi_si')?fan:kind==='weapon'?sword:leaf;
 return <svg viewBox="0 0 96 96" className="illustration" aria-hidden="true">
 <defs><radialGradient id={uid}><stop stopColor={color} stopOpacity=".6"/><stop offset="1" stopColor="#102322"/></radialGradient></defs>
 <rect x="2" y="2" width="92" height="92" rx="14" fill={'url(#'+uid+')'} stroke={color}/>
 <circle cx="48" cy="48" r="39" stroke={color} strokeDasharray="12 5 2 5" fill="none" opacity=".5"/>
 <g fill={color} fillOpacity=".6" stroke="#fce4aa" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">{motif}</g></svg>
}

export function FamilyTree({r}:{r:PlayerRun}){
 const k=r.kin;
 const people=[...(k?.history.lives??[]),{name:r.name,parent:k?.parent,age:r.age,partner:k?.partner===undefined?undefined:kin.names[k.partner],child:k?.child}];
 function branch(i:number):React.ReactNode{
   const p=people[i],child=people.findIndex((l,j)=>j>i&&l.parent===i);
   return <section key={i}><div className="pair">
    <div className={'person '+(i===people.length-1?'now':'')}><b>{p.name}</b><br/>{p.age} {kin.age}</div>
    {p.partner&&<><i>♥</i><div className="person">{p.partner}</div></>}
    </div>
    {p.child&&<><span className="stem"/>{child>=0?branch(child):<div className="person">{p.child.name} · {kin.born} {p.child.birth}</div>}</>}
   </section>
 }
 return <div className="family-tree" aria-label={w.family}>{people.map((p,i)=>p.parent===undefined?branch(i):null)}</div>
}
