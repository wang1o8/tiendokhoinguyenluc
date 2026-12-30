import {it,expect} from 'vitest';
import {createNewRun,rollInitialStats,advanceSeason} from '../../src/tuTien/engine';
import {LOCATIONS} from '../../src/tuTien/data';
import {challenge,itinerary,marketPrice,occurrence,place,settleChallenge,tick} from '../../src/tuTien/world';
const born=()=>createNewRun({name:'A',gender:'female',mode:'custom',backgroundId:'son_thon',talentIds:[],...rollInitialStats('son_thon',[])});

it('connects every town by reversible roads and respects stage gates',()=>{
  const r=born();
  for(const node of LOCATIONS){
    for(const neighbor of node.connections)expect(place(neighbor).connections).toContain(node.id);
    if(node.minStage>r.stage)expect(itinerary(r,node.id,'fly')).toBeNull();
    if(node.id!==r.locationId)expect(itinerary({...r,stage:9},node.id)).toBeTruthy();
  }
});
it('simulates the same history during seclusion and seasonal play',()=>{
  const r=born(),b=structuredClone(r);
  advanceSeason(r,104);
  for(let i=0;i<104;i++)advanceSeason(b);
  expect(r.atlas).toEqual(b.atlas);
  expect(r.atlas?.reports).toHaveLength(36);
});
it('restores round two and pays only once',()=>{
  const r=born(),e=occurrence(r);
  r.locationId=e.location;
  expect(settleChallenge(r,e.id,0,20,0)).toBeTruthy();
  advanceSeason(r);
  const b=structuredClone(r);
  expect(challenge(b,1).dc).toBe(e.dc-1);
  expect(settleChallenge(b,e.id,0,20,0)).toBeTruthy();
  expect(marketPrice(b,100)).toBe(90);
  expect(settleChallenge(b,e.id,0,20,0)).toBeUndefined();
  advanceSeason(b,8-tick(b));
  expect(occurrence(b).dc).toBe(9);
  expect(b.atlas?.reports.filter(x=>x.location===e.location)).toHaveLength(1);
});
it('closes unfinished events, including stale saved choices',()=>{
  const r=born(),e=occurrence(r);
  r.locationId=e.location;
  advanceSeason(r,6-tick(r));
  settleChallenge(r,e.id,1,1,50);
  advanceSeason(r,2);
  expect(marketPrice(r,100)).toBe(110);
  r.locationId=occurrence(r).location;
  expect(settleChallenge(r,e.id,1,20,0)).toBeUndefined();
  advanceSeason(r,7);
  expect(challenge(r,0).enabled).toBe(false);
});
