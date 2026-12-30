import {MediaOptions} from './Presentation';
import { useState, useRef } from 'react';
import words from '../../../public/story/text/ContentSettings.json';
import { readContent, setContent } from '../../tuTien/contentSettings';
import './content.css';

export function ContentOptions({compact=false}:{compact?:boolean}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [options, update] = useState(readContent);
  return <>
    <button type="button" className={compact?'tm-icon-btn':'content-open'} title={words.title} aria-label={words.title}
      onClick={()=>{update(readContent()); dialog.current?.showModal();}}>
      ⚙{!compact && ' '+words.title}
    </button>
    <dialog ref={dialog} className="content-options" aria-label={words.title}>
      <h2>{words.title}</h2>
      {(['catastrophe','mature','gore'] as const).map(k=><label key={k}>
        <span><strong>{words[k]}</strong><small>{words[k+'Desc' as 'catastropheDesc'|'matureDesc'|'goreDesc']}</small></span>
        <input type="checkbox" role="switch" checked={options[k]} onChange={e=>{
          const next={...options,[k]:e.target.checked};setContent(next);update(next);
        }}/>
      </label>)}
      <p>{words.note}</p>
      <MediaOptions/>
      <button type="button" onClick={()=>dialog.current?.close()}>{words.done}</button>
    </dialog>
  </>;
}
