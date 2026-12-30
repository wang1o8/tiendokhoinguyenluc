import words from '../../public/story/text/practice.json';
import type {PlayerRun} from './types';
import {lesson} from './lineage';

export function exercise(r:PlayerRun,m:number[]){
  const t=lesson(r),seed=(r.rngState>>>0)+r.year+r.subLayer;
  const sum=m.reduce((a,b)=>a+b,0);
  const count=(i:number)=>m.filter(x=>x===i).length;
  const task=(help:string,keys:string[],state:string,done:boolean,ok:boolean)=>({help,keys,state,done,ok});
  switch(r.pathId){
    case 'phap_tu':{
      const n=seed%5;
      return task(words.t001+t.tiles[n]+words.t002,t.tiles,
        words.t003+t.tiles[n],m.length===3,m.every((x,i)=>x===(n+[1,2,3][i])%5));
    }
    case 'the_tu':{
      const force=2*count(0)+5*count(1),fatigue=m.reduce((v,i)=>Math.max(0,v+[2,4,-3][i]),0);
      const goal=9+seed%5;
      return task(words.t004,[words.t005,words.t006,words.t007],
        words.t008+force+'/'+goal+words.t009+Math.max(0,fatigue)+'/8',force>=goal||fatigue>8||m.length===6,force>=goal&&fatigue<=8);
    }
    case 'ma_tu':{
      const target=8+seed%7;
      return task(words.t010, [words.t011,words.t012,words.t013],
        words.t014+(m.length+2*sum)+'/'+target+words.t015+count(2)*2,m.length+2*sum>=target||m.length===4,m.length+2*sum===target&&count(2)<=2);
    }
    case 'co_tu':{
      const goal=[3,5,6][seed%3],value=m.reduce((s,i)=>s^(i+1),0);
      return task(words.t016,['001','010','011','100','101','110'],
        words.t017+goal.toString(2).padStart(3,'0')+words.t018+value.toString(2).padStart(3,'0'),m.length===2,value===goal);
    }
    case 'quy_tu':{
      const start=[3,7,14,9,5][seed%5];
      const lamps=m.reduce((s,i)=>s^[3,7,14,12][i],start);
      return task(words.t019,['I','II','III','IV'],
        [0,1,2,3].map(i=>lamps&(1<<i)?'◉':'○').join('　'),lamps===0||m.length===4,lamps===0);
    }
    case 'dan_phu_tu':{
      const heat=30+count(0)*15+count(1)*25-count(2)*10,goal=60+seed%5*5;
      return task(words.t020,[words.t021,words.t022,words.t023,words.t024],
        heat+'° / '+goal+'°',m.includes(3)||heat>100||m.length===7,heat===goal&&m.includes(3));
    }
    case 'ngu_thu_tu':{
      const mood=[words.t025,words.t026,words.t027];
      const cue=(i:number)=>(seed+2*i+Math.floor(i/2))%3;
      return task(words.t028,[words.t029,words.t030,words.t031],
        words.t032+mood[cue(m.length)],m.length===5,m.filter((x,i)=>x===cue(i)).length>=4);
    }
    default:return task(words.t033+t.order.map(i=>t.tiles[i]).join(' → ')+'.',t.tiles,words.t034+m.length+'/'+t.order.length,m.length===t.order.length,m.every((v,i)=>v===t.order[i]));
  }
}

