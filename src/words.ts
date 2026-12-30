export function renderWords(pattern:string,...values:unknown[]){
  return pattern.replace(/\{(\d+)\}/g,(_,i)=>String(values[Number(i)]??''));
}
