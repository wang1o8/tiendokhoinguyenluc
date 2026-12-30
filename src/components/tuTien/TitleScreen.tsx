import {ContentOptions} from './ContentSettings';
import w from '../../../public/story/text/FirstJourney.json';
import words from '../../../public/story/text/TitleScreen.json';
import {NavGlyph} from './Roadmap';
import {Crest} from './Crest';
import { ENDINGS } from '../../tuTien/data';
import type { MetaProgress } from '../../tuTien/types';

interface TitleScreenProps {
  meta: MetaProgress;
  hasActiveRun: boolean;
  resume?:string;
  muted: boolean;
  onContinue: () => void;
  onStartCreate: () => void;
  onOpenArchive: () => void;
  onOpenReincarnation: () => void;
  onToggleMute: () => void;
}

export function TitleScreen({
  meta,
  hasActiveRun,
  resume,
  muted,
  onContinue,
  onStartCreate,
  onOpenArchive,
  onOpenReincarnation,
  onToggleMute,
}: TitleScreenProps) {
  return (
    <div className="tm-title" data-testid="screen-title">
      <div className="title-scroll">
      <div className="tm-title-art">
        <svg className="title-mountains" viewBox="0 0 240 62" aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round">
        <circle cx="120" cy="29" r="25" strokeDasharray="1 3"/>
        <path d="M4 54H60L90 32L102 36L120 10L152 44L167 32L193 54H236 M55 58L93 46L104 49L120 10L125 35L137 44L120 39L111 51L153 56L167 41L186 58 M90 32L85 44L61 54 M124 58H176"/>
        <path d="M46 28q8 0 12 6q3-7 11-9 M153 15q5 1 8 5q4-7 10-6"/>
      </svg>
        <div className="tm-title-sub">{words.t001}</div>
        <h1 className="tm-title-main">{words.t002}<span className="red-stamp" aria-hidden="true">{w.seal}</span></h1>
        <div className="tm-title-eng">{words.t003}</div>
      </div>

      <div className="tm-title-actions">
        {hasActiveRun && (
          <button type="button" className="tm-cta-btn tm-cta-cinnabar" onClick={onContinue}>
            {words.t004}<small className="resume-note">{resume}</small>
          </button>
        )}
        <button type="button" className="tm-cta-btn" data-testid="btn-new-journey" onClick={onStartCreate}>
          {words.t005}
        </button>

        <div className="tm-title-row">
          <button type="button" className="tm-tile-btn" onClick={onOpenArchive}>
            <NavGlyph id="skills"/>
            <span>{words.t006}</span>
            <small>{meta.endings.length}/{ENDINGS.length} {words.t007}</small>
          </button>
          <button type="button" className="tm-tile-btn" onClick={onOpenReincarnation}>
            <Crest/>
            <span>{words.t008}</span>
            <small>{meta.legacy} {words.t009}</small>
          </button>
          <button type="button" className="tm-tile-btn" onClick={onToggleMute}>
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.6"><path d="M3 9H7L12 5V19L7 15H3Z"/><path d={muted?'M16 9L22 15M16 15L22 9':'M16 8Q19 12 16 16 M19 5Q25 12 19 19'}/></svg>
            <span>{words.t010}</span>
            <small>{muted ? words.t011 : words.t012}</small>
          </button>
        </div>

        <ContentOptions/>
        {meta.openedGates.length > 0 && (
          <div style={{ fontSize: '0.7rem', color: 'var(--tm-jade-soft)', marginTop: 4 }}>
            {words.t013} {meta.openedGates.map((g) => (g === 'nghich' ? words.t014 : words.t015)).join(' · ')}
          </div>
        )}
      </div>
      </div>
    </div>
  );
}

