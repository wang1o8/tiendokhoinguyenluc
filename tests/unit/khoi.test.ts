import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {CULTIVATION_PATHS} from '../../src/tuTien/types';
import {drawRoot,lesson,invokePower} from '../../src/tuTien/lineage';
import {convertExternalPack} from '../../src/tuTien/packLoader';
import {createNewRun,reqMet,rollInitialStats} from '../../src/tuTien/engine';
const born=()=>createNewRun({name:'Thanh',gender:'female',mode:'custom',backgroundId:'son_thon',talentIds:[],...rollInitialStats('son_thon',[])});
describe('Khởi',()=>{
  it('starts without a lineage',()=>{
    const r=born();
    expect(r.pathId).toBeUndefined();
    expect(reqMet(r,{requirePaths:['phap_tu'],label:'Pháp'})).toBe(false);
    expect(r.root).toEqual(drawRoot(r.rngState));
  });
  it('locks abilities by realm and limits use to once per layer',()=>{
    const r=born(); r.spirit=100;
    expect(invokePower(r,3)).toBe(false);
    r.stage=3;
    const old=r.stats.can_co;
    expect(invokePower(r,3)).toBe(true);
    expect(invokePower(r,3)).toBe(false);
    expect(r.stats.can_co).toBe(old+1);
    r.subLayer++;
    expect(invokePower(r,3)).toBe(true);
  });
  for(const path of CULTIVATION_PATHS)it(path.name,()=>{
    const r=born(); r.pathId=path.id;r.stage=2;
    const t=lesson(r);
    expect(new Set(t.order).size).toBe(3);
    const urls:string[]=JSON.parse(readFileSync('public/story/manifest.json','utf8')).packs;
    const events=urls.filter(url=>url.includes('/paths/'+path.id+'/')).flatMap(url=>convertExternalPack(JSON.parse(readFileSync('public'+url,'utf8')),path.id));
    expect(events.length).toBeGreaterThan(0);
    expect(events.every(e=>e.requirePaths?.length)).toBe(true);
  });
});
