import {expect,test} from 'vitest';
import {allowsContent,setContent,readContent} from '../../src/tuTien/contentSettings';
import {convertExternalPack} from '../../src/tuTien/packLoader';
import sample from '../../story_pipeline/v2/examples/linh_gioi.json';
test('independent content switches, combined tags, age and legacy packs',()=>{
  for(let i=0;i<8;i++){
    const enabled={catastrophe:!!(i&1),mature:!!(i&2),gore:!!(i&4)};
    setContent(enabled);
    expect(readContent()).toEqual(enabled);
    expect(allowsContent(undefined,10)).toBe(true);
    expect(allowsContent(['gore'],25)).toBe(enabled.gore);
    expect(allowsContent(['mature'],17)).toBe(false);
    expect(allowsContent(['mature'],18)).toBe(enabled.mature);
    expect(allowsContent(['catastrophe'],25)).toBe(enabled.catastrophe);
    expect(allowsContent(['catastrophe','gore','mature'],20)).toBe(i===7);
  }
  setContent({catastrophe:false,mature:false,gore:false});
});
test('pack loader retains trigger labels',()=>{
  const pack=JSON.parse(JSON.stringify(sample));
  pack.events[0].trigger.content_tags=['gore','catastrophe'];
  expect(convertExternalPack(pack)[0].contentTags).toEqual(['gore','catastrophe']);
});
