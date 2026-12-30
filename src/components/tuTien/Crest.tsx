import type {CultivationPathId} from '../../tuTien/types';

const emblems:Record<CultivationPathId,string>={
  phap_tu:'M50 20 68 73 22 40 78 40 32 73Z M50 20 78 40 68 73 32 73 22 40Z',
  kiem_tu:'M50 17 44 30 45 64H55L56 30Z M50 28V62 M32 59Q50 70 68 59M50 65V78M46 79H54 M28 54L38 32 M72 54L62 32',
  the_tu:'M50 19Q60 27 72 29L69 54Q65 68 50 79 35 68 31 54L28 29Q40 27 50 19Z M50 31V67 M38 39L50 47 62 39 M39 52L50 60 61 52',
  ma_tu:'M50 18C46 33 31 45 31 56A19 19 0 0 0 69 56Q67 42 50 18Z M50 43Q32 64 50 69 68 64 50 43 M22 36L32 42M78 36L68 42',
  co_tu:'M50 37C14 1 16 61 41 53 13 72 45 85 50 56 55 85 87 72 59 53 84 61 86 1 50 37Z M50 37V58M50 37Q47 22 38 20M50 37Q53 22 62 20',
  quy_tu:'M30 38H70L65 66H35Z M24 38L50 24 76 38 M50 17V24 M36 70H64 M50 70V81 M51 43C35 61 62 70 51 43Z',
  dan_phu_tu:'M33 37H67L62 43C83 70 56 70 50 70S17 70 38 43Z M32 47Q14 38 28 56M68 47Q86 38 72 56 M39 70L35 77M61 70L65 77 M40 30Q46 24 41 19M52 30Q58 24 53 19M42 53H58',
  ngu_thu_tu:'M24 22 45 36H55L76 22 70 54 50 76 30 54Z M33 45L44 50M67 45L56 50 M46 62H54L50 66Z M50 34V47'
};
export function Crest({path,progress=1}:{path?:CultivationPathId;progress?:number}){
  return <svg viewBox="0 0 100 100" className="ink-crest" aria-hidden="true" fill="none" stroke="currentColor" strokeLinejoin="round" strokeLinecap="round">
    <circle cx="50" cy="50" r="45" opacity=".32"/>
    <circle cx="50" cy="50" r="45" strokeWidth="3" transform="rotate(-90 50 50)" pathLength="100" strokeDasharray={Math.min(100,progress*100)+' 100'}/>
    <circle cx="50" cy="50" r="39" strokeDasharray="1 5" opacity=".65"/>
    <path strokeWidth="2.6" d={path?emblems[path]:'M20 64 38 35 47 50 58 25 80 64Z M38 35L33 45 40 43 44 46 M58 25L52 39 61 37 67 44 M32 71H68'}/>
  </svg>
}
