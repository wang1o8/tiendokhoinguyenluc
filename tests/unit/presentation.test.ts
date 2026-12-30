import {it,expect} from 'vitest';
import {combatCrit} from '../../src/tuTien/balance';
import {preferences,scene} from '../../src/tuTien/presentation';
import type {UiState} from '../../src/tuTien/store';

it('retains natural 1 and 20 at both extremes',()=>{
  expect(combatCrit({die:1,fraction:0},50)).toBe(false);
  expect(combatCrit({die:20,fraction:.97},0)).toBe(true);
});
it('uses the advertised overall crit rate, including natural 20',()=>{
  for(const pct of [5,8,18,30,50,75]){
    let n=0;
    for(let i=0;i<18000;i++){
      const fraction=(i+.5)/18000;
      if(combatCrit({die:Math.floor(fraction*20)+1,fraction},pct))n++;
    }
    expect(n/180).toBe(Math.min(pct,50));
  }
});
it('selects ambience by visible tab even with a stale submenu',()=>{
 const ui={screen:'play',tab:'journal',subMode:'craft'} as UiState;
 expect(scene(ui,null)[1]).toBe('Amb_liandan_loop');
 expect(scene({...ui,tab:'world'},null)[1]).toBe('Amb_mijin_loop');
});
it('clamps invalid media settings',()=>{
 localStorage.setItem('khoi.media.v1',JSON.stringify({music:-1,effects:102,motion:'yes'}));
 expect(preferences()).toEqual({music:0,effects:100,motion:false});
 localStorage.removeItem('khoi.media.v1');
});
